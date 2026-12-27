import { KITS, RULES } from '../sim/data.js';
import { createMatch, step } from '../sim/match.js';

// Hai máy cùng chạy một trận và chỉ gửi phím bấm cho nhau. Phím của bạn kia đến trễ thì đoán là họ vẫn giữ phím cũ, tới nơi mà khác thì tua lại nhịp đó và tính lại.
export const MAX = 12; // số nhịp được phép đoán trước, hết thì đứng chờ mạng
const KEEP = 240, SYNC = 60, KEYS = ['jump', 'dash', 'atk', 'z', 'x', 'c', 'v', 'f'], NONE = [0, 0, 0, 0, 0, 1, 0], GRID = 2 ** 20;
// Những việc không rút lại được (trúng đòn, cutscene, hết hiệp) chỉ báo khi đã chắc cả hai máy cùng thấy
const SURE = new Set(['hit', 'dodge', 'break', 'clash', 'cut', 'round', 'done']);
export const VER = [...JSON.stringify([RULES, KITS])].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

// Làm tròn sau mỗi nhịp, vì sin và atan2 của hai trình duyệt khác nhau có thể lệch ở số lẻ cuối. Cộng 0 để bỏ dấu của -0
function trim(o) { for (const k in o) { const v = o[k]; if (typeof v === 'number') o[k] = Math.round(v * GRID) / GRID + 0; else if (v && typeof v === 'object') trim(v); } return o; }
const num = (v, lim) => (Number.isFinite(v) ? Math.min(lim, Math.max(-lim, v)) : 0);
const pack = (i) => clean([KEYS.reduce((b, k, n) => b | (i[k] ? 1 << n : 0), 0), i.fwd, i.side, i.yaw, i.aim?.x, i.aim?.y, i.aim?.z]);
// Phím từ máy kia là dữ liệu lạ, nên ép về đúng khuôn trước khi dùng
const clean = (q) => (Array.isArray(q) ? [num(q[0], 255) & 255, ...trim([num(q[1], 1), num(q[2], 1), num(q[3], 1e4), num(q[4], 99), num(q[5], 99), num(q[6], 99)])] : NONE);
const read = (q) => ({ ...Object.fromEntries(KEYS.map((k, n) => [k, !!(q[0] & (1 << n))])), fwd: q[1], side: q[2], yaw: q[3], aim: { x: q[4], y: q[5], z: q[6] } });

export function createRoll(a, b, me, send, delay = 3) {
  const m = trim(createMatch(a, b)), you = 1 - me, inp = [new Map(), new Map()], used = new Map(), snap = new Map(), evs = new Map(), shown = new Map(); let out = [];
  let got = 0, ack = 0, sure = 0, dirty = Infinity, sync = SYNC, truth = null, mine = 0, theirs = 0, fixes = 0; // got: đã có đủ phím của bạn kia tới trước nhịp này, sure: đã báo xong mọi việc trước nhịp này
  for (let t = 0; t < delay; t++) inp[me].set(t, NONE);

  function sim() {
    const t = m.tick, q = inp[you].get(t) ?? inp[you].get(got - 1) ?? NONE, pair = []; pair[me] = read(inp[me].get(t)); pair[you] = read(q);
    snap.set(t, JSON.stringify(m)); used.set(t, String(q)); step(m, pair); const E = m.events; m.events = []; trim(m); evs.set(t, E);
    const seen = shown.get(t) ?? new Set(), n = {}; shown.set(t, seen);
    for (const e of E) if (!SURE.has(e.t)) { let s = [e.t, e.by, e.key, e.n, e.kind].join(); s += '#' + (n[s] = (n[s] ?? 0) + 1); if (!seen.has(s)) { seen.add(s); out.push(e); } } // tính lại thì không phát lần hai
  }
  function redo(t) { const end = m.tick; Object.assign(m, JSON.parse(snap.get(t))); while (m.tick < end) sim(); }
  return {
    m, get ready() { return m.tick - got < MAX; }, get fixes() { return fixes; },
    get ping() { return Math.max(0, ((mine + theirs) * 1000) / 60); },
    get pace() { const lead = (mine - theirs) / 2; return lead > 0.5 ? 1 - Math.min(0.12, lead * 0.03) : 1; }, // máy chạy trước thì chậm lại một chút để chờ
    take() { const E = out; out = []; return E; },
    recv(p) {
      if (typeof p.s === 'string') { if (me === 1 && p.s.length < 1e5) truth = { n: p.n | 0, s: p.s }; return; }
      if (!Array.isArray(p.i) || p.i.length > 64) return; const k = p.k | 0;
      p.i.forEach((q, j) => { const t = k + j; if (t < got || t > m.tick + 600 || inp[you].has(t)) return; q = clean(q); inp[you].set(t, q); if (t < m.tick && used.get(t) !== String(q)) dirty = Math.min(dirty, t); });
      while (inp[you].has(got)) got++;
      ack = Math.max(ack, Math.min(p.a | 0, m.tick + delay)); mine += (m.tick - (p.n | 0) - mine) * 0.1; theirs = num(p.d, 600);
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
      inp[me].set(m.tick + delay, pack(input)); sim(); const old = m.tick - KEEP; for (const M of [...inp, used, snap, evs, shown]) M.delete(old);
      const top = m.tick + delay - 1, k = Math.max(ack, top - 11, 0), i = []; for (let t = k; t <= top; t++) i.push(inp[me].get(t)); // gửi kèm vài nhịp trước, rớt một gói cũng không phải chờ
      send({ n: m.tick, k, i, a: got, d: mine });
    },
  };
}
