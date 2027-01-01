import { KITS, RULES } from '../sim/data.js';
import { createMatch, step } from '../sim/match.js';

// Hai máy cùng chạy một trận và chỉ gửi phím bấm cho nhau. Phím của bạn kia đến trễ thì đoán là họ vẫn giữ phím cũ, tới nơi mà khác thì tua lại nhịp đó và tính lại.
export const MAX = 24; // số nhịp được phép đoán trước, hết thì đứng chờ mạng. 0,4 giây: sóng chớp một cái thì trận vẫn chạy
const KEEP = 240, SYNC = 60, KEYS = ['jump', 'dash', 'atk', 'z', 'x', 'c', 'v', 'f', 'block'], NONE = [0, 0, 0, 0, 0, 1, 0], GRID = 2 ** 20, TAU = Math.PI * 2;
// Những việc không rút lại được chỉ báo khi đã chắc cả hai máy cùng thấy. Còn lại, kể cả trúng đòn, báo ngay để tay thấy liền
const SURE = new Set(['clash', 'cut', 'round', 'done']), NEAR = 20; // NEAR: tính lại mà việc cũ xê dịch trong chừng này nhịp thì vẫn là việc đó, không phát lần hai
// Số nhịp giữ phím của mình lại trước khi dùng. Mạng gần thì không giữ, mạng xa thì giữ một chút, nhiều nhất 5 nhịp, để người kia đỡ bị giật
export const holdFor = (ping) => Math.min(5, Math.max(0, Math.round(ping / 50) - 1));
export const VER = [...JSON.stringify([7, RULES, KITS])].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

// Làm tròn sau mỗi nhịp, vì sin và atan2 của hai trình duyệt khác nhau có thể lệch ở số lẻ cuối. Cộng 0 để bỏ dấu của -0
function trim(o) { for (const k in o) { const v = o[k]; if (typeof v === 'number') o[k] = Math.round(v * GRID) / GRID + 0; else if (v && typeof v === 'object') trim(v); } return o; }
const num = (v, lim) => (Number.isFinite(v) ? Math.min(lim, Math.max(-lim, v)) : 0);
const pack = (i) => clean([KEYS.reduce((b, k, n) => b | (i[k] ? 1 << n : 0), 0), i.fwd, i.side, i.yaw - TAU * Math.round(i.yaw / TAU), i.aim?.x, i.aim?.y, i.aim?.z]);
// Phím từ máy kia là dữ liệu lạ, nên ép về đúng khuôn trước khi dùng. Góc và điểm ngắm làm tròn vừa hai byte, cả hai máy cùng dùng số đã tròn
const YAW = 1e4, AIM = 256, grain = (v, k) => Math.round(v * k) / k + 0;
const clean = (q) => (Array.isArray(q) ? [num(q[0], 511) & 511, Math.round(num(q[1], 1)), Math.round(num(q[2], 1)), grain(num(q[3], 3.2), YAW), grain(num(q[4], 99), AIM), grain(num(q[5], 99), AIM), grain(num(q[6], 99), AIM)] : NONE);
const read = (q) => ({ ...Object.fromEntries(KEYS.map((k, n) => [k, !!(q[0] & (1 << n))])), fwd: q[1], side: q[2], yaw: q[3], aim: { x: q[4], y: q[5], z: q[6] } });

// Một nhịp phím gói trong 10 byte
export function put(v, o, q) { v.setUint8(o, q[0] & 255); v.setUint8(o + 1, (q[0] >> 8) * 9 + (q[1] + 1) * 3 + q[2] + 1); for (let c = 0; c < 4; c++) v.setInt16(o + 2 + c * 2, Math.round(q[3 + c] * (c ? AIM : YAW))); }
export function get(v, o) { const w = v.getUint8(o + 1); return [v.getUint8(o) + Math.floor(w / 9) * 256, Math.floor((w % 9) / 3) - 1, (w % 3) - 1, ...[0, 1, 2, 3].map((x) => v.getInt16(o + 2 + x * 2) / (x ? AIM : YAW))]; }
// Gói phím dạng nhị phân, nhỏ hơn chữ khoảng năm lần: đầu gói 19 byte, mỗi nhịp 10 byte. Phím thứ chín (Block) nằm ké trong byte hướng đi
export function encode(g, { n, k, i, a, d }) {
  const v = new DataView(new ArrayBuffer(19 + i.length * 10)); v.setUint16(0, g); v.setUint32(2, n); v.setUint32(6, k); v.setUint32(10, a); v.setFloat32(14, d); v.setUint8(18, i.length);
  i.forEach((q, j) => put(v, 19 + j * 10, q)); return v.buffer;
}
export function decode(b) {
  if (!(b instanceof ArrayBuffer) || b.byteLength < 19) return null; const v = new DataView(b), c = v.getUint8(18); if (b.byteLength !== 19 + c * 10) return null;
  return { g: v.getUint16(0), n: v.getUint32(2), k: v.getUint32(6), a: v.getUint32(10), d: v.getFloat32(14), i: Array.from({ length: c }, (_, j) => get(v, 19 + j * 10)) };
}

export { NONE, clean, num, pack, read, trim };
export function createRoll(a, b, me, send, delay = 0, show = 0) {
  const m = trim(createMatch(a, b, show)), you = 1 - me, inp = [new Map(), new Map()], used = new Map(), snap = new Map(), evs = new Map(), shown = new Map(); let out = [], ghosts = [], top = -1; // ghosts: việc đã phát mà tính lại không còn thấy, top: nhịp cuối đã có phím của mình
  let got = 0, ack = 0, sure = 0, dirty = Infinity, sync = SYNC, truth = null, mine = 0, theirs = 0, fixes = 0, beat = 0; // got: đã có đủ phím của bạn kia tới trước nhịp này, sure: đã báo xong mọi việc trước nhịp này

  function sim() {
    const t = m.tick, q = inp[you].get(t) ?? inp[you].get(got - 1) ?? NONE, pair = []; pair[me] = read(inp[me].get(t)); pair[you] = read(q);
    snap.set(t, JSON.stringify(m)); used.set(t, String(q)); step(m, pair); const E = m.events; m.events = []; trim(m); evs.set(t, E);
    const seen = []; shown.set(t, seen);
    for (const e of E) if (!SURE.has(e.t)) { const s = [e.t, e.by, e.key, e.n, e.kind].join(), g = ghosts.findIndex((q) => q.s === s && Math.abs(q.t - t) <= NEAR); seen.push(s); if (g < 0) out.push(e); else ghosts.splice(g, 1); }
  }
  function redo(t) { const end = m.tick; ghosts = ghosts.filter((q) => q.t > t - NEAR * 2); for (let u = t; u < end; u++) for (const s of shown.get(u)) ghosts.push({ t: u, s }); Object.assign(m, JSON.parse(snap.get(t))); while (m.tick < end) sim(); }
  // Gói nào cũng mang lại 8 phím mới nhất, cứ bốn gói lại có một gói mang mọi phím mà máy kia chưa xác nhận, nên rớt gói thì không phải chờ gửi lại.
  // Mạng xa thì gửi 30 gói mỗi giây thay vì 60, để đường truyền hẹp không bị chính trận đấu làm nghẽn
  function post() { beat++; if (top - ack > 9 && beat & 1) return; const k = Math.max(ack, top - (beat & 6 ? 7 : 59), 0), i = []; for (let t = k; t <= top; t++) i.push(inp[me].get(t)); send({ n: m.tick, k, i, a: got, d: mine }); }
  return {
    set delay(v) { delay = v; }, get delay() { return delay; }, nudge: post,
    m, get ready() { return m.tick - got < MAX; }, get fixes() { return fixes; },
    get ping() { return Math.max(0, ((mine + theirs) * 1000) / 60); },
    get pace() { const lead = (mine - theirs) / 2; return lead > 0.5 ? 1 - Math.min(0.12, lead * 0.03) : 1; }, // máy chạy trước thì chậm lại một chút để chờ
    take() { const E = out; out = []; return E; },
    recv(p) {
      if (typeof p.s === 'string') { if (me === 1 && p.s.length < 1e5) truth = { n: p.n | 0, s: p.s }; return; }
      if (!Array.isArray(p.i) || p.i.length > 64) return; const k = p.k | 0;
      p.i.forEach((q, j) => { const t = k + j; if (t < got || t > m.tick + 600 || inp[you].has(t)) return; q = clean(q); inp[you].set(t, q); if (t < m.tick && used.get(t) !== String(q)) dirty = Math.min(dirty, t); });
      while (inp[you].has(got)) got++;
      ack = Math.max(ack, Math.min(p.a | 0, top + 1)); mine += (m.tick - (p.n | 0) - mine) * 0.1; theirs = num(p.d, 600);
    },
    // Sửa những nhịp đã đoán sai rồi báo những việc nay đã chắc
    settle() {
      if (dirty < m.tick) redo(dirty); dirty = Infinity;
      if (truth && truth.n <= got && truth.n < m.tick) { // chủ phòng gửi trạng thái chuẩn mỗi giây, lệch thì theo chủ phòng
        const { n, s } = truth; truth = null;
        if (snap.has(n) && snap.get(n) !== s) { try { const q = JSON.parse(s); if (q.tick === n && q.f?.length === 2 && q.f.every((f, i) => f.id === m.f[i].id)) { snap.set(n, s); fixes++; redo(n); } } catch { /* gói hỏng thì bỏ */ } }
      }
      for (; sure < Math.min(got, m.tick); sure++) out.push(...evs.get(sure).filter((e) => SURE.has(e.t)));
      if (me === 0 && sync <= sure && sync < m.tick) { send({ n: sync, s: snap.get(sync) }); sync += SYNC; }
    },
    advance(input) {
      const q = pack(input), t = m.tick + delay; while (top < t) inp[me].set(++top, q); sim(); const old = m.tick - KEEP; for (const M of [...inp, used, snap, evs, shown]) M.delete(old);
      post();
    },
  };
}
