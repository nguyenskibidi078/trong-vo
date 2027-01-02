import { ICE } from './relay.js';
import { decode, encode } from './roll.js';

// Phòng hai người. PeerJS chỉ giúp hai trình duyệt tìm thấy nhau, sau đó hai máy nói chuyện thẳng qua WebRTC.
const LIB = './node_modules/peerjs/dist/peerjs.min.js', NAME = 'trong-vo-';
let lib; export const load = () => (lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); }));
// Mã chỉ gồm số để đọc qua điện thoại được và bộ gõ tiếng Việt không làm sai
export const newCode = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
export const findCode = (t) => /(?:^|phong=)(\d{6})$/.exec(t.replace(/[\s.-]/g, ''))?.[1] ?? null; // nhận cả mã gõ tay lẫn nguyên cái link dán vào

// Link mời. Tạo phòng trên máy đang làm game thì địa chỉ là localhost, máy khác mở không ra, nên trỏ về bản công khai
export const linkTo = (code, at) => `${/^(localhost|127\.0\.0\.1)$/.test(at.hostname) ? 'https://nguyenskibidi078.github.io/trong-vo/' : at.origin + at.pathname}#phong=${code}`;

const WHY = { 'peer-unavailable': 'Không thấy phòng này. Kiểm tra lại mã, hoặc xin bạn của bạn mã mới.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ chơi online. Hãy dùng Chrome hoặc Edge bản mới.', path: 'Đã thấy phòng nhưng mạng của một trong hai bên chặn nối thẳng, hay gặp ở 4G và 5G. Hãy đổi sang wifi rồi thử lại.' };
const why = (e) => WHY[e?.type] ?? 'Không tới được máy chủ ghép phòng. Kiểm tra mạng rồi thử lại.';

// Báo khi máy đổi mạng hoặc có mạng lại. Trả về hàm để thôi nghe
export function doiMang(fn) { const c = globalThis.navigator?.connection, at = globalThis.addEventListener ? globalThis : null; let was = c?.type; const doi = () => { if (c.type !== was) { was = c.type; fn(); } }; at?.addEventListener('online', fn); c?.addEventListener?.('change', doi); return () => { at?.removeEventListener('online', fn); c?.removeEventListener?.('change', doi); }; }

// on.link(): đã nối. on.back(): vừa rớt mạng nay nối lại. on.msg(gói). on.gone(lost): bạn kia rời, lost là vì mất mạng. on.slow(): mạng yếu, đang thử lại. on.wait(): chưa thấy chủ phòng, đang gọi lại. on.fail(lời báo): phòng hỏng hẳn
const LOST = 3, GIVE = 20; // số giây im lặng thì coi là rớt mạng, và thì coi là họ đi hẳn
export function openRoom(code, host, on) {
  const token = newCode(); let peer = null, conn = null, fast = null, dead = false, opened = false, timer = 0, redo = 0, tries = 0, mate = null, quiet = 0; const born = performance.now(), pings = []; // mate: người đang ở trong phòng, quiet: số giây chưa nghe gì từ họ
  const R = { host, code, ping: 80, rung: 0, get mat() { return !!mate && quiet >= 2; }, send(p) { if (conn?.open) conn.send(p); },
    // Phím bấm đi đường riêng, rớt thì bỏ chứ không gửi lại, vì gói sau đã mang đủ. Đường đang nghẽn thì bỏ lượt để gói khỏi xếp hàng
    fast(g, p) { if (fast?.readyState !== 'open') R.send({ g, ...p }); else if (fast.bufferedAmount < 800) fast.send(encode(g, p)); else return false; }, close() { dead = true; calm(); clearInterval(beat); thoi(); peer?.destroy(); } }; // ping, rung: mili giây đi về và độ chập chờn của nó. mat: đang mất sóng, chưa nối lại được
  // Điện thoại đổi từ wifi sang 4G hay vừa có sóng lại: đường cũ chết rồi, nối lại ngay chứ không đợi đủ mấy giây im lặng
  const thoi = doiMang(() => { if (dead || !peer) return; gap = true; if (mate) quiet = Math.max(quiet, 1); if (peer.open) peer.disconnect(); }); let gap = false;
  const calm = () => { clearTimeout(timer); clearTimeout(redo); }; // timer: chủ phòng đã trả lời, chờ hai máy nối nhau. redo: hẹn gọi lại
  const fail = (t) => { if (dead) return; R.close(); on.fail(t); }, gone = (lost) => { const c = conn; mate = conn = fast = null; quiet = 0; c?.close(); on.gone(lost); }; R.drop = () => gone(true);
  // Điện thoại của chủ phòng ngủ khi họ sang app khác gửi link, mà máy chủ ghép phòng chỉ báo thiếu người một lần rồi thôi. Nên cứ 6 giây chưa nghe trả lời là gọi lại, đủ 12 lần mới chịu thua
  const dial = () => {
    clearTimeout(redo); if (dead || !peer.open) return; if (!mate && ++tries > 12) return fail(WHY['peer-unavailable']);
    const c = peer.connect(NAME + code, { serialization: 'json', reliable: false, metadata: token }); take(c); if (mate) return;
    redo = setTimeout(() => { if (c.peerConnection?.remoteDescription) timer ||= setTimeout(() => fail(WHY.path), 24000); else { c.close(); on.wait(); dial(); } }, 6000);
  };
  // Rớt mạng giữa chừng thì khách gọi lại, chủ phòng nhận ra họ nhờ token. Hai máy vẫn giữ nguyên trận nên nối được là đánh tiếp
  const beat = setInterval(() => {
    R.send({ p: performance.now() }); if (!mate || ++quiet < LOST) return; if (quiet > GIVE) return gone(true);
    if (!host && quiet % 5 === LOST) dial(); if (quiet % 10 === 9 && peer.open) peer.disconnect(); // gọi mãi không được thì có thể chính đường tới máy chủ ghép phòng đã chết ngầm
  }, 1000);
  function take(c) {
    c.on('open', () => {
      if (dead) return c.close(); const who = host ? c.metadata ?? c.peer : code, again = who === mate;
      if (mate && !again) { if (quiet < LOST) { c.send({ full: 1 }); setTimeout(() => c.close(), 1000); return; } gone(); if (dead) return; }
      const old = conn; calm(); mate = who; conn = c; quiet = 0; old?.close(); fast = null;
      try { fast = c.peerConnection.createDataChannel('phim', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); fast.binaryType = 'arraybuffer'; fast.onmessage = (e) => { const p = !dead && conn === c && decode(e.data); if (p) { quiet = 0; on.msg(p); } }; } catch { /* không mở được đường nhanh thì đi đường thường */ }
      if (again) on.back(); else on.link();
    });
    c.on('data', (d) => {
      if (dead || !d || typeof d !== 'object') return; if (d.full) return fail('Phòng này đã đủ hai người.'); if (conn !== c) return; quiet = 0;
      if (d.p !== undefined) c.send({ q: d.p }); else if (d.q !== undefined) { pings.push(performance.now() - d.q); if (pings.length > 7) pings.shift(); const L = [...pings].sort((a, b) => a - b); R.ping = L[L.length >> 1] || 80; R.rung = (L.at(-2) ?? L[0]) - L[0]; }
      else on.msg(d);
    });
    // Vừa nghe thấy nhau mà đường đóng thì là họ rời thật, im lặng một lúc rồi mới đóng thì là rớt mạng
    const off = () => { if (dead) return; if (conn === c) { conn = fast = null; if (quiet < LOST) gone(); } else if (!host && !mate) setTimeout(() => { if (!mate) dial(); }, 500); }; c.on('close', off); c.on('error', off);
  }
  const again = () => { if (performance.now() - born > 20000 && !opened) return fail(why()); on.slow(); setTimeout(() => { if (!dead && (!peer || peer.destroyed)) start(); }, 2000); };
  function start() {
    load().then(() => {
      if (dead) return; const o = { config: { iceServers: ICE } }, p = peer = host ? new Peer(NAME + code, o) : new Peer(undefined, o); // máy trung chuyển có sẵn của PeerJS đã chết
      p.on('open', () => { if (dead) return; if (host) { if (!mate) on.open(); } else if (gap || !conn?.open) dial(); opened = true; gap = false; });
      if (host) p.on('connection', take);
      p.on('disconnected', () => { setTimeout(() => { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); }, gap ? 300 : 2000); }); // đứt với máy chủ ghép phòng không làm đứt trận đang đánh
      p.on('error', (e) => {
        if (dead || mate) return; if (e.type === 'unavailable-id') { R.close(); return on.taken(); }
        if (e.type === 'peer-unavailable') return on.wait(); // dial tự gọi lại
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) again(); else if (!['disconnected', 'webrtc'].includes(e.type)) fail(why(e));
      });
    }, () => { if (!dead) again(); });
  }
  start(); return R;
}
