import { decode, encode } from './roll.js';

// Phòng hai người. PeerJS chỉ giúp hai trình duyệt tìm thấy nhau, sau đó hai máy nói chuyện thẳng qua WebRTC.
const LIB = './node_modules/peerjs/dist/peerjs.min.js', NAME = 'trong-vo-';
let lib; export const load = () => (lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); }));
// Mã chỉ gồm số để đọc qua điện thoại được và bộ gõ tiếng Việt không làm sai
export const newCode = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
export const findCode = (t) => /(?:^|phong=)(\d{6})$/.exec(t.replace(/[\s.-]/g, ''))?.[1] ?? null; // nhận cả mã gõ tay lẫn nguyên cái link dán vào

const WHY = { 'peer-unavailable': 'Không thấy phòng này. Kiểm tra lại mã, hoặc xin bạn của bạn mã mới.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ chơi online. Hãy dùng Chrome hoặc Edge bản mới.', path: 'Mạng của một trong hai bên chặn nối thẳng. Hãy thử mạng khác, wifi ở nhà thường vào được.' };
const why = (e) => WHY[e?.type] ?? 'Không tới được máy chủ ghép phòng. Kiểm tra mạng rồi thử lại.';

// on.link(): đã nối. on.back(): vừa rớt mạng nay nối lại. on.msg(gói). on.gone(lost): bạn kia rời, lost là vì mất mạng. on.slow(): mạng yếu, đang thử lại. on.fail(lời báo): phòng hỏng hẳn
const LOST = 3, GIVE = 20; // số giây im lặng thì coi là rớt mạng, và thì coi là họ đi hẳn
export function openRoom(code, host, on) {
  const token = newCode(); let peer = null, conn = null, fast = null, dead = false, opened = false, timer = 0, mate = null, quiet = 0; const born = performance.now(), pings = []; // mate: người đang ở trong phòng, quiet: số giây chưa nghe gì từ họ
  const R = { host, code, ping: 80, send(p) { if (conn?.open) conn.send(p); },
    // Phím bấm đi đường riêng, rớt thì bỏ chứ không gửi lại, vì gói sau đã mang đủ. Đường đang nghẽn thì bỏ lượt để gói khỏi xếp hàng
    fast(g, p) { if (fast?.readyState !== 'open') R.send({ g, ...p }); else if (fast.bufferedAmount < 800) fast.send(encode(g, p)); }, close() { dead = true; clearTimeout(timer); clearInterval(beat); peer?.destroy(); } };
  const fail = (t) => { if (dead) return; R.close(); on.fail(t); }, gone = (lost) => { const c = conn; mate = conn = fast = null; quiet = 0; c?.close(); on.gone(lost); }; R.drop = () => gone(true);
  const dial = () => { if (!dead && peer.open) take(peer.connect(NAME + code, { serialization: 'json', reliable: false, metadata: token })); };
  // Rớt mạng giữa chừng thì khách gọi lại, chủ phòng nhận ra họ nhờ token. Hai máy vẫn giữ nguyên trận nên nối được là đánh tiếp
  const beat = setInterval(() => {
    R.send({ p: performance.now() }); if (!mate || ++quiet < LOST) return; if (quiet > GIVE) return gone(true);
    if (!host && quiet % 5 === LOST) dial(); if (quiet % 10 === 9 && peer.open) peer.disconnect(); // gọi mãi không được thì có thể chính đường tới máy chủ ghép phòng đã chết ngầm
  }, 1000);
  function take(c) {
    c.on('open', () => {
      if (dead) return c.close(); const who = host ? c.metadata ?? c.peer : code, again = who === mate;
      if (mate && !again) { if (quiet < LOST) { c.send({ full: 1 }); setTimeout(() => c.close(), 1000); return; } gone(); if (dead) return; }
      const old = conn; clearTimeout(timer); mate = who; conn = c; quiet = 0; old?.close(); fast = null;
      try { fast = c.peerConnection.createDataChannel('phim', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); fast.binaryType = 'arraybuffer'; fast.onmessage = (e) => { const p = !dead && conn === c && decode(e.data); if (p) { quiet = 0; on.msg(p); } }; } catch { /* không mở được đường nhanh thì đi đường thường */ }
      if (again) on.back(); else on.link();
    });
    c.on('data', (d) => {
      if (dead || !d || typeof d !== 'object') return; if (d.full) return fail('Phòng này đã đủ hai người.'); if (conn !== c) return; quiet = 0;
      if (d.p !== undefined) c.send({ q: d.p }); else if (d.q !== undefined) { pings.push(performance.now() - d.q); if (pings.length > 5) pings.shift(); R.ping = [...pings].sort((a, b) => a - b)[pings.length >> 1] || 80; }
      else on.msg(d);
    });
    // Vừa nghe thấy nhau mà đường đóng thì là họ rời thật, im lặng một lúc rồi mới đóng thì là rớt mạng
    const off = () => { if (dead) return; if (conn === c) { conn = fast = null; if (quiet < LOST) gone(); } else if (!host && !mate) setTimeout(() => { if (!mate) dial(); }, 500); }; c.on('close', off); c.on('error', off);
  }
  const again = () => { if (performance.now() - born > 20000 && !opened) return fail(why()); on.slow(); setTimeout(() => { if (!dead && (!peer || peer.destroyed)) start(); }, 2000); };
  function start() {
    load().then(() => {
      if (dead) return; const p = peer = host ? new Peer(NAME + code) : new Peer();
      p.on('open', () => { if (dead) return; if (host) { if (!mate) on.open(); } else { if (!opened) timer = setTimeout(() => fail(WHY.path), 30000); if (!conn?.open) dial(); } opened = true; });
      if (host) p.on('connection', take);
      p.on('disconnected', () => { setTimeout(() => { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); }); // đứt với máy chủ ghép phòng không làm đứt trận đang đánh
      p.on('error', (e) => {
        if (dead || mate) return; if (e.type === 'unavailable-id') { R.close(); return on.taken(); }
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) again(); else if (!['disconnected', 'webrtc'].includes(e.type)) fail(why(e));
      });
    }, () => { if (!dead) again(); });
  }
  start(); return R;
}
