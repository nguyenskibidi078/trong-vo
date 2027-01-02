// Phòng đấu trùm: một chủ phòng nối với tối đa ba khách. Cùng cách giữ đường dây như room.js, chỉ khác là chủ phòng có nhiều dây.
import { ICE } from './relay.js';
import { decode, encode } from './band.js';
import { doiMang, load } from './room.js';

const NAME = 'trong-vo-trum-', LOST = 3, GIVE = 15; // im lặng mấy giây thì coi là rớt mạng, và thì coi là đi hẳn
// Mã bảy số, dài hơn mã phòng đấu hai người một số, nên gõ vào cùng một ô mà không lẫn
export const newCode = () => String(1000000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000000));
export const findCode = (t) => /(?:^|trum=)(\d{7})$/.exec(t.replace(/[\s.-]/g, ''))?.[1] ?? null;
export const linkTo = (code, at) => `${/^(localhost|127\.0\.0\.1)$/.test(at.hostname) ? 'https://nguyenskibidi078.github.io/trong-vo/' : at.origin + at.pathname}#trum=${code}`;
const WHY = { 'peer-unavailable': 'Không thấy phòng này. Kiểm tra lại mã, hoặc xin chủ phòng mã mới.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ chơi online. Hãy dùng Chrome hoặc Edge bản mới.', path: 'Đã thấy phòng nhưng mạng của một trong hai bên chặn nối thẳng, hay gặp ở 4G và 5G. Hãy đổi sang wifi rồi thử lại.' }, why = (e) => WHY[e?.type] ?? 'Không tới được máy chủ ghép phòng. Kiểm tra mạng rồi thử lại.';

// on: open, taken, link(k), back(k), msg(k, gói), gone(k, lost), wait, slow, fail(lời báo). k: khách gọi chủ phòng là 'chu', chủ phòng gọi khách bằng token của họ
export function openParty(code, host, most, on) {
  const token = newCode() + newCode(), mates = new Map(); let peer = null, dead = false, opened = false, timer = 0, redo = 0, tries = 0; const born = performance.now();
  const R = {
    host, code, ping: (k) => mates.get(k)?.ping ?? 80, send(k, p) { const c = mates.get(k)?.conn; if (c?.open) c.send(p); },
    fast(k, p) { const M = mates.get(k); if (M?.fast?.readyState !== 'open') R.send(k, p); else if (M.fast.bufferedAmount < 1600) M.fast.send(encode(p)); else return false; },
    get mat() { return [...mates.values()].some((M) => M.quiet >= 2); },
    close() { dead = true; clearTimeout(timer); clearTimeout(redo); clearInterval(beat); thoi(); peer?.destroy(); },
  };
  const thoi = doiMang(() => { if (dead || !peer) return; gap = true; if (peer.open) peer.disconnect(); }); let gap = false; // đổi mạng hay có sóng lại thì nối lại ngay, như room.js
  const fail = (t) => { if (!dead) { R.close(); on.fail(t); } }, gone = (k, lost) => { const M = mates.get(k); if (!M) return; mates.delete(k); M.conn?.close(); on.gone(k, lost); };
  const dial = () => {
    clearTimeout(redo); if (dead || !peer.open) return; const old = mates.has('chu'); if (!old && ++tries > 12) return fail(WHY['peer-unavailable']);
    const c = peer.connect(NAME + code, { serialization: 'json', reliable: true, metadata: token }); take(c); if (old) return;
    redo = setTimeout(() => { if (c.peerConnection?.remoteDescription) timer ||= setTimeout(() => fail(WHY.path), 24000); else { c.close(); on.wait(); dial(); } }, 6000);
  };
  const beat = setInterval(() => {
    for (const [k, M] of mates) { R.send(k, { p: performance.now() }); if (++M.quiet < LOST) continue; if (M.quiet > GIVE) { gone(k, true); continue; } if (!host && M.quiet % 5 === LOST) dial(); if (!host && M.quiet % 10 === 9 && peer.open) peer.disconnect(); }
  }, 1000);
  function take(c) {
    const k = host ? String(c.metadata ?? c.peer).slice(0, 40) : 'chu';
    c.on('open', () => {
      if (dead) return c.close(); const was = mates.get(k); if (!was && mates.size >= most) { c.send({ full: 1 }); setTimeout(() => c.close(), 1000); return; }
      clearTimeout(timer); clearTimeout(redo); timer = 0; const M = { conn: c, fast: null, quiet: 0, pings: [], ping: was?.ping ?? 80 }, old = was?.conn; mates.set(k, M); old?.close();
      try { const f = c.peerConnection.createDataChannel('phim', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); f.binaryType = 'arraybuffer'; f.onmessage = (e) => { const p = !dead && mates.get(k) === M && decode(e.data); if (p) { M.quiet = 0; on.msg(k, p); } }; M.fast = f; } catch { /* không mở được đường nhanh thì đi đường thường */ }
      if (was) on.back(k); else on.link(k);
    });
    c.on('data', (d) => {
      if (dead || !d || typeof d !== 'object') return; if (d.full) return fail('Phòng này đã đủ người.'); const M = mates.get(k); if (M?.conn !== c) return; M.quiet = 0;
      if (d.p !== undefined) c.send({ q: d.p }); else if (d.q !== undefined) { M.pings.push(performance.now() - d.q); if (M.pings.length > 5) M.pings.shift(); M.ping = [...M.pings].sort((a, b) => a - b)[M.pings.length >> 1] || 80; } else on.msg(k, d);
    });
    const off = () => { if (dead) return; const M = mates.get(k); if (M?.conn === c) { M.fast = null; if (M.quiet < LOST) gone(k); } else if (!host && !M) setTimeout(() => { if (!mates.has('chu')) dial(); }, 500); }; c.on('close', off); c.on('error', off);
  }
  const again = () => { if (performance.now() - born > 20000 && !opened) return fail(why()); on.slow(); setTimeout(() => { if (!dead && (!peer || peer.destroyed)) start(); }, 2000); };
  function start() {
    load().then(() => {
      if (dead) return; const o = { config: { iceServers: ICE } }, p = (peer = host ? new Peer(NAME + code, o) : new Peer(undefined, o));
      p.on('open', () => { if (dead) return; if (host) { if (!mates.size) on.open(); } else if (gap || !mates.get('chu')?.conn?.open) dial(); opened = true; gap = false; }); if (host) p.on('connection', take);
      p.on('disconnected', () => { setTimeout(() => { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); }, gap ? 300 : 2000); });
      p.on('error', (e) => {
        if (dead || mates.size) return; if (e.type === 'unavailable-id') { R.close(); return on.taken(); } if (e.type === 'peer-unavailable') return on.wait();
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) again(); else if (!['disconnected', 'webrtc'].includes(e.type)) fail(why(e));
      });
    }, () => { if (!dead) again(); });
  }
  start(); return R;
}
