import { decode, encode } from './roll.js';

// Phòng hai người. PeerJS chỉ giúp hai trình duyệt tìm thấy nhau, sau đó hai máy nói chuyện thẳng qua WebRTC.
const LIB = new URL('../../node_modules/peerjs/dist/peerjs.min.js', import.meta.url).href, NAME = 'trong-vo-';
let lib; const load = () => (lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); }));
// Mã chỉ gồm số để đọc qua điện thoại được và bộ gõ tiếng Việt không làm sai
export const newCode = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
export const findCode = (t) => /(?:^|phong=)(\d{6})$/.exec(t.replace(/[\s.-]/g, ''))?.[1] ?? null; // nhận cả mã gõ tay lẫn nguyên cái link dán vào

const WHY = { 'peer-unavailable': 'Không thấy phòng này. Kiểm tra lại mã, hoặc xin bạn của bạn mã mới.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ chơi online. Hãy dùng Chrome hoặc Edge bản mới.', path: 'Mạng của một trong hai bên chặn nối thẳng. Hãy thử mạng khác, wifi ở nhà thường vào được.' };
const why = (e) => WHY[e?.type] ?? 'Không tới được máy chủ ghép phòng. Kiểm tra mạng rồi thử lại.';

// on.link(): đã nối. on.msg(gói). on.gone(): bạn kia rời. on.fail(lời báo): phòng hỏng hẳn
export function openRoom(code, host, on) {
  let peer = null, conn = null, fast = null, dead = false, timer = 0, beat = 0; const R = { host, code, ping: 80, send(p) { if (conn?.open) conn.send(p); },
    // Phím bấm đi đường riêng, rớt thì bỏ chứ không gửi lại, vì gói sau đã mang đủ. Đường đang nghẽn thì bỏ lượt để gói khỏi xếp hàng
    fast(g, p) { if (fast?.readyState !== 'open') R.send({ g, ...p }); else if (fast.bufferedAmount < 4000) fast.send(encode(g, p)); }, close() { dead = true; clearTimeout(timer); clearInterval(beat); peer?.destroy(); } };
  const fail = (t) => { if (dead) return; R.close(); on.fail(t); };
  function take(c) {
    conn = c; const pings = [];
    c.on('open', () => { clearTimeout(timer); if (dead || conn !== c) return; clearInterval(beat); const ask = () => c.open && c.send({ p: performance.now() }); ask(); beat = setInterval(ask, 1000);
      fast = null; try { fast = c.peerConnection.createDataChannel('phim', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); fast.binaryType = 'arraybuffer'; fast.onmessage = (e) => { const p = !dead && conn === c && decode(e.data); if (p) on.msg(p); }; } catch { /* không mở được đường nhanh thì đi đường thường */ }
      on.link(); });
    c.on('data', (d) => {
      if (dead || conn !== c || !d || typeof d !== 'object') return;
      if (d.p !== undefined) c.send({ q: d.p }); else if (d.q !== undefined) { pings.push(performance.now() - d.q); if (pings.length > 5) pings.shift(); R.ping = [...pings].sort((a, b) => a - b)[pings.length >> 1] || 80; }
      else if (d.full) fail('Phòng này đã đủ hai người.'); else on.msg(d);
    });
    const off = () => { if (dead || conn !== c) return; conn = fast = null; clearInterval(beat); on.gone(); }; c.on('close', off); c.on('error', off);
  }
  load().then(() => {
    if (dead) return; peer = host ? new Peer(NAME + code) : new Peer();
    peer.on('open', () => { if (host) on.open?.(); else if (!conn) { take(peer.connect(NAME + code, { serialization: 'json', reliable: false })); timer = setTimeout(() => fail(WHY.path), 20000); } });
    if (host) peer.on('connection', (c) => { if (conn) c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 1000); }); else take(c); });
    peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); }); // đứt với máy chủ ghép phòng không làm đứt trận đang đánh
    peer.on('error', (e) => { if (conn?.open || (host && e.type === 'network')) return; if (e.type === 'unavailable-id') { dead = true; peer.destroy(); return on.taken(); } fail(why(e)); });
  }, () => fail(why()));
  return R;
}
