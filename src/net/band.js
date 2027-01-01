// Một trận đấu trùm cho hai tới bốn máy. Cách làm giống roll.js: máy nào cũng tự tính cả trận và chỉ gửi phím bấm.
// Khác ở chỗ chủ phòng là người giữ sổ: phím của ai cũng qua chủ phòng, ai trễ quá thì chủ phòng ghi thay để cả đội khỏi phải đứng chờ một người.
import { KITS, RULES } from '../sim/data.js';
import { BOSS, MOVES, createRaid } from '../sim/trum.js';
import { step } from '../sim/match.js';
import { NONE, clean, get, num, pack, put, read, trim } from './roll.js';

export const VER = [...JSON.stringify([1, RULES, KITS, BOSS, MOVES])].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
const AHEAD = 30, GRACE = 24, KEEP = 240, SYNC = 60, NEAR = 20, LEFT = 512, PART = 12000; // AHEAD: khách được đoán trước chừng này nhịp, GRACE: chủ phòng chờ phím của một người chừng này nhịp rồi ghi thay, PART: trạng thái dài quá thì cắt khúc mà gửi
const SURE = new Set(['down', 'raise', 'left', 'topple', 'slain', 'round', 'done']);
const sum = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };
const list = (q) => [(Number(q?.[0]) | 0) & 1023, ...clean([0, ...(Array.isArray(q) ? q.slice(1) : [])]).slice(1)]; // như clean nhưng giữ thêm bit bỏ trận
const input = (q) => ({ ...read(q), left: !!(q[0] & LEFT) });
const calm = (q) => [0, q[1], q[2], q[3], q[4], q[5], q[6]]; // ghi thay: vẫn đi hướng cũ nhưng buông hết nút

// Gói phím: đầu gói 17 byte, 4 byte cho mỗi người (đã có phím của họ tới đâu), rồi từng đoạn phím
export function encode({ g, w, n, d, x, a, r }) {
  const v = new DataView(new ArrayBuffer(17 + a.length * 4 + r.reduce((k, [, , q]) => k + 6 + q.length * 10, 0))); v.setUint8(0, 84); v.setUint16(1, g); v.setUint8(3, w); v.setUint32(4, n); v.setFloat32(8, d); v.setUint16(12, x); v.setUint8(14, a.length); v.setUint8(15, r.length); let o = 17;
  for (const k of a) { v.setUint32(o, k); o += 4; } for (const [p, k, q] of r) { v.setUint8(o, p); v.setUint32(o + 1, k); v.setUint8(o + 5, q.length); o += 6; for (const c of q) { put(v, o, c); o += 10; } } return v.buffer;
}
export function decode(b) {
  try {
    const v = new DataView(b); if (v.getUint8(0) !== 84) return null; const a = [], r = []; let o = 17; for (let i = 0; i < v.getUint8(14); i++, o += 4) a.push(v.getUint32(o));
    for (let i = 0; i < v.getUint8(15); i++) { const p = v.getUint8(o), k = v.getUint32(o + 1), c = v.getUint8(o + 5), q = []; o += 6; for (let j = 0; j < c; j++, o += 10) q.push(get(v, o)); r.push([p, k, q]); }
    return { g: v.getUint16(1), w: v.getUint8(3), n: v.getUint32(4), d: v.getFloat32(8), x: v.getUint16(12), a, r };
  } catch { return null; }
}

// send(tới ai, gói, nhanh): chủ phòng gửi cho từng người, khách chỉ gửi cho chủ phòng (chỗ 0)
export function createBand(ids, level, seed, me, send, show = 0) {
  const m = trim(createRaid(ids, level, seed, show)), N = ids.length, host = me === 0, P = ids.map((_, i) => i), inp = P.map(() => new Map()), used = new Map(), snap = new Map(), evs = new Map(), shown = new Map(); let out = [], ghosts = [], top = -1;
  const got = P.map(() => 0), ack = P.map(() => P.map(() => 0)), mine = P.map(() => 0), fills = P.map(() => []), run = P.map(() => 0), gone = P.map(() => false); // ack[i][p]: máy i đã có phím của p tới đâu. fills: những nhịp chủ phòng đã ghi thay, run: đang ghi thay mấy nhịp liền
  let sure = 0, dirty = Infinity, sync = SYNC, sums = [], parts = [], asked = 0, fixes = 0, theirs = 0, beat = 0, pend = 0, need = 0; // pend: số nhịp ghi thay mình đã nhận, need: số chủ phòng đã ghi
  const last = (p) => inp[p].get(got[p] - 1) ?? NONE, guess = (p, t) => inp[p].get(t) ?? (t - got[p] > 20 ? calm(last(p)) : last(p));
  const floor = () => { let k = top + 1; for (const p of P) if (p !== me) k = Math.min(k, got[p]); return host ? k : Math.min(k, pend >= need ? got[me] : sure); }; // trước nhịp này thì phím của ai cũng chắc

  function sim() {
    const t = m.tick, q = P.map((p) => guess(p, t)); snap.set(t, JSON.stringify(m)); used.set(t, q.map(String)); step(m, q.map(input)); const E = m.events; m.events = []; trim(m); evs.set(t, E);
    const seen = []; shown.set(t, seen); for (const e of E) if (!SURE.has(e.t)) { const s = [e.t, e.by, e.key, e.n, e.kind, e.to].join(), g = ghosts.findIndex((q) => q.s === s && Math.abs(q.t - t) <= NEAR); seen.push(s); if (g < 0) out.push(e); else ghosts.splice(g, 1); }
  }
  function redo(t) { const end = m.tick; ghosts = ghosts.filter((q) => q.t > t - NEAR * 2); for (let u = t; u < end; u++) for (const s of shown.get(u) ?? []) ghosts.push({ t: u, s }); for (const k in m) delete m[k]; Object.assign(m, JSON.parse(snap.get(t))); while (m.tick < end) sim(); }
  const learn = (p, t, q) => { inp[p].set(t, q); if (t < m.tick && used.get(t)?.[p] !== String(q)) dirty = Math.min(dirty, t); };
  const slice = (p, from, to) => { const q = []; for (let t = Math.max(from, to - 60, 0); t < to; t++) { const c = inp[p].get(t); if (!c) break; q.push(c); } return [p, Math.max(from, to - 60, 0), q]; };
  const trust = (p, k, q) => { q.forEach((c, j) => { const t = k + j; if (t < got[p] || t > m.tick + 600 || inp[p].has(t)) return; learn(p, t, list(c)); }); while (inp[p].has(got[p])) got[p]++; };
  // Cứ bốn gói có một gói mang mọi phím chưa được báo nhận, còn lại chỉ mang vài nhịp cuối
  function post() {
    beat++; if (host && N > 2 && beat & 1) return; const all = !(beat & (host ? 6 : 3)); // đông người thì chủ phòng gửi 30 gói mỗi giây cho đỡ tốn đường truyền
    if (host) { for (const c of P) if (c !== me && !gone[c]) send(c, { w: 0, n: m.tick, d: mine[c], x: fills[c].length, a: got, r: P.filter((p) => p !== c).map((p) => { const end = p === me ? top + 1 : got[p]; return slice(p, all ? ack[c][p] : Math.max(ack[c][p], end - 8), end); }) }, true); return; }
    if (top - got[me] > 9 && beat & 1) return; send(0, { w: me, n: m.tick, d: mine[0], x: pend, a: got, r: [slice(me, all ? got[me] : Math.max(got[me], top - 7), top + 1)] }, true);
  }
  function give(c) {
    const t = Math.min(floor(), m.tick - 1, dirty); if (t < 0 || !snap.has(t)) return; const s = snap.get(t), k = Math.ceil(s.length / PART), again = fills[c].filter(([u]) => u >= t); // những nhịp ghi thay sau mốc này có thể đã rơi mất lúc đứt mạng, gửi lại hết
    for (let i = 0; i < k; i++) send(c, { s: s.slice(i * PART, (i + 1) * PART), i, k, n: t, f: fills[c].length - again.length, l: P.map((p) => inp[p].get(t - 1) ?? NONE) }); if (again.length) send(c, { fix: again });
  }
  // Nhận nguyên trạng thái từ chủ phòng: lệch nhau, hoặc vừa nối lại sau khi mất mạng
  function load(n, s, l, f) {
    let q; try { q = JSON.parse(s); } catch { return; } if (q.tick !== n || q.f?.length !== N + 1 || !q.f.every((x, i) => x.id === m.f[i].id)) return; asked = 0; fixes++; need = pend = f; const jump = !snap.has(n) || P.some((p) => p !== me && got[p] < n);
    if (!jump) { snap.set(n, s); redo(n); sure = Math.max(sure, n); return; }
    for (const M of [used, snap, evs, shown]) M.clear(); ghosts = []; for (const k in m) delete m[k]; Object.assign(m, q); for (const p of P) { for (const t of [...inp[p].keys()]) if (t < n) inp[p].delete(t); inp[p].set(n - 1, list(l[p])); got[p] = Math.max(got[p], n); while (inp[p].has(got[p])) got[p]++; } sure = n; sums = []; dirty = Infinity; top = Math.max(top, n - 1);
  }
  return {
    m, band: true, delay: 0, nudge: post, get fixes() { return fixes; }, get lag() { return m.tick - floor(); },
    get ready() { if (host) return true; let k = Infinity; for (const p of P) if (p !== me) k = Math.min(k, got[p]); return m.tick - k < AHEAD; },
    get pace() { if (host) return 1; const lead = (mine[0] - theirs) / 2; return Math.abs(lead) < 0.5 ? 1 : 1 - Math.min(0.12, Math.max(-0.25, lead * 0.03)); },
    take() { const E = out; out = []; return E; },
    // Người này rời trận: từ nhịp này trở đi phím của họ là bỏ trận
    drop(p) { if (host) gone[p] = true; }, back(p) { if (host && !gone[p]) give(p); }, // back: nối lại được thì cần nguyên trạng thái
    recv(p, from = 0) {
      if (!p || typeof p !== 'object') return;
      if (host) { if (p.want) return give(from); if (!Array.isArray(p.r) || gone[from]) return; for (const [w, k, q] of p.r) if (w === from) trust(from, k, q); (p.a ?? []).forEach((v, i) => { if (i < N) ack[from][i] = Math.max(ack[from][i], Math.min(v, (i === me ? top + 1 : got[i]))); }); mine[from] += (m.tick - num(p.n, 1e9) - mine[from]) * 0.1; return; }
      if (p.h !== undefined) { sums.push([p.n | 0, p.h]); return; }
      if (p.fix) { for (const [t, q] of p.fix) { learn(me, t, list(q)); pend++; } return; }
      if (typeof p.s === 'string') { if (p.i === 0) parts = []; parts[p.i] = p.s; if (parts.length === p.k && !parts.includes(undefined)) { load(p.n | 0, parts.join(''), p.l, p.f | 0); parts = []; } return; }
      if (!Array.isArray(p.r)) return; need = Math.max(need, p.x); for (const [w, k, q] of p.r) if (w !== me && w < N) trust(w, k, q); got[me] = Math.max(got[me], Math.min(p.a[me] ?? 0, top + 1)); mine[0] += (m.tick - p.n - mine[0]) * 0.1; theirs = num(p.d, 600);
      if (p.n - m.tick > 120 && !asked) { asked = 90; send(0, { want: 1 }); } // tụt lại quá xa thì xin nguyên trạng thái cho nhanh
    },
    settle() {
      if (host) for (const p of P) if (p !== me) { const add = []; while (m.tick - got[p] > (gone[p] ? 0 : GRACE) || (gone[p] && got[p] < m.tick)) { const t = got[p], q = inp[p].get(t) ?? (gone[p] ? [LEFT, 0, 0, ...NONE.slice(3)] : run[p] > 20 ? [0, 0, 0, ...last(p).slice(3)] : calm(last(p))); if (!inp[p].has(t)) { add.push([t, q]); run[p]++; } learn(p, t, q); got[p]++; while (inp[p].has(got[p])) { got[p]++; run[p] = 0; } } if (add.length) { fills[p].push(...add); if (!gone[p]) send(p, { fix: add }); } }
      if (dirty < m.tick) { if (snap.has(dirty)) redo(dirty); else if (!host && !asked) { asked = 90; send(0, { want: 1 }); } } dirty = Infinity; if (asked > 0) asked--;
      const k = Math.min(floor(), m.tick); for (; sure < k; sure++) out.push(...(evs.get(sure) ?? []).filter((e) => SURE.has(e.t)));
      if (host) while (sync < sure && snap.has(sync)) { const h = sum(snap.get(sync)); for (const c of P) if (c !== me && !gone[c]) send(c, { n: sync, h }); sync += SYNC; }
      while (!host && sums.length && sums[0][0] < sure) { const [n, h] = sums.shift(); if (snap.has(n) && sum(snap.get(n)) !== h && !asked) { asked = 90; send(0, { want: 1 }); } }
    },
    advance(now) { const q = pack(now), t = m.tick; while (top < t) inp[me].set(++top, q); if (host) got[me] = top + 1; sim(); const old = m.tick - KEEP; for (const M of [...inp, used, snap, evs, shown]) M.delete(old); post(); },
  };
}
