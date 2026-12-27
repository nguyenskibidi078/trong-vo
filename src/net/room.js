// Phòng hai người. PeerJS chỉ giúp hai trình duyệt tìm thấy nhau, sau đó hai máy nói chuyện thẳng qua WebRTC.
const LIB = new URL('../../node_modules/peerjs/dist/peerjs.min.js', import.meta.url).href, NAME = 'trong-vo-';
let lib; const load = () => (lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); }));
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

const WHY = { 'peer-unavailable': 'Phòng này không còn. Hãy xin bạn của bạn link mới.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ chơi online. Hãy dùng Chrome hoặc Edge bản mới.', path: 'Mạng của một trong hai bên chặn nối thẳng. Hãy thử mạng khác, wifi ở nhà thường vào được.' };
const why = (e) => WHY[e?.type] ?? 'Không tới được máy chủ ghép phòng. Kiểm tra mạng rồi thử lại.';

// on.link(): đã nối. on.msg(gói). on.gone(): bạn kia rời. on.fail(lời báo): phòng hỏng hẳn
export function openRoom(code, host, on) {
  let peer = null, conn = null, dead = false, timer = 0, beat = 0; const R = { host, code, ping: 80, send(p) { if (conn?.open) conn.send(p); }, close() { dead = true; clearTimeout(timer); clearInterval(beat); peer?.destroy(); } };
  const fail = (t) => { if (dead) return; R.close(); on.fail(t); };
  function take(c) {
    conn = c; const pings = [];
    c.on('open', () => { clearTimeout(timer); if (dead || conn !== c) return; clearInterval(beat); const ask = () => c.open && c.send({ p: performance.now() }); ask(); beat = setInterval(ask, 1000); on.link(); });
    c.on('data', (d) => {
      if (dead || conn !== c || !d || typeof d !== 'object') return;
      if (d.p !== undefined) c.send({ q: d.p }); else if (d.q !== undefined) { pings.push(performance.now() - d.q); if (pings.length > 5) pings.shift(); R.ping = [...pings].sort((a, b) => a - b)[pings.length >> 1] || 80; }
      else if (d.full) fail('Phòng này đã đủ hai người.'); else on.msg(d);
    });
    const off = () => { if (dead || conn !== c) return; conn = null; clearInterval(beat); on.gone(); }; c.on('close', off); c.on('error', off);
  }
  load().then(() => {
    if (dead) return; peer = host ? new Peer(NAME + code) : new Peer();
    peer.on('open', () => { if (host) on.open?.(); else if (!conn) { take(peer.connect(NAME + code, { serialization: 'json', reliable: false })); timer = setTimeout(() => fail(WHY.path), 20000); } });
    if (host) peer.on('connection', (c) => { if (conn) c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 1000); }); else take(c); });
    peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); }); // đứt với máy chủ ghép phòng không làm đứt trận đang đánh
    peer.on('error', (e) => { if (conn?.open || (host && e.type === 'network')) return; fail(why(e)); });
  }, () => fail(why()));
  return R;
}
