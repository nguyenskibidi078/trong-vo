import { KITS, RULES } from '../sim/data.js';
import { createMatch, step } from '../sim/match.js';

// Hai máy cùng chạy một trận và chỉ gửi phím bấm cho nhau. Phím của bạn kia đến trễ thì đoán là họ vẫn giữ phím cũ, tới nơi mà khác thì tua lại nhịp đó và tính lại.
export const MAX = 24; // số nhịp được phép đoán trước, hết thì đứng chờ mạng. 0,4 giây: sóng chớp một cái thì trận vẫn chạy
const KEEP = 240, SYNC = 60, KEYS = ['jump', 'dash', 'atk', 'z', 'x', 'c', 'v', 'f', 'block'], NONE = [0, 0, 0, 0, 0, 1, 0], GRID = 2 ** 20, TAU = Math.PI * 2;
// Những việc không rút lại được chỉ báo khi đã chắc cả hai máy cùng thấy. Còn lại, kể cả trúng đòn, báo ngay để tay thấy liền
const SURE = new Set(['clash', 'cut', 'round', 'done']), NEAR = 20; // NEAR: tính lại mà việc cũ xê dịch trong chừng này nhịp thì vẫn là việc đó, không phát lần hai
// Số nhịp giữ phím của mình lại trước khi dùng. Mạng gần thì không giữ, mạng xa hay chập chờn thì giữ một chút, nhiều nhất 6 nhịp, để người kia đỡ bị giật. rung: gói tin đến sớm muộn lệch nhau mấy mili giây
export const holdFor = (ping, rung = 0) => Math.min(6, Math.max(0, Math.round((ping + Math.min(120, rung)) / 50) - 1));
export const VER = [...JSON.stringify([8, RULES, KITS])].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
export const sum = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };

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
// Một đoạn phím liền nhau: nhịp đầu ghi đủ, các nhịp sau chỉ ghi chỗ khác nhịp trước, vì thường chỉ nhích góc ngắm một chút. Byte đầu mỗi nhịp: bit 0 đổi nút hay hướng đi, bit 1-2 góc quay (không đổi, một byte, hai byte), bit 3-4 điểm ngắm, bit 5-7 giống hệt thêm mấy nhịp
const ints = (q) => [q[0], (q[1] + 1) * 3 + q[2] + 1, Math.round(q[3] * YAW), ...[4, 5, 6].map((c) => Math.round(q[c] * AIM))], nho = (x) => x >= -128 && x < 128;
export function dongGoi(list) {
  const B = []; if (!list.length) return B; const w16 = (x) => B.push((x >> 8) & 255, x & 255), head = new DataView(new ArrayBuffer(10)); put(head, 0, list[0]); B.push(...new Uint8Array(head.buffer)); let p = ints(list[0]), last = -1;
  for (let i = 1; i < list.length; i++) {
    const q = ints(list[i]), nut = q[0] !== p[0] || q[1] !== p[1], y = q[2] - p[2], A = [3, 4, 5].map((c) => q[c] - p[c]), ky = !y ? 0 : nho(y) ? 1 : 2, ka = !A.some(Boolean) ? 0 : A.every(nho) ? 1 : 2; p = q;
    if (!nut && !ky && !ka) { if (last >= 0 && B[last] >> 5 < 7) { B[last] += 32; continue; } last = B.length; B.push(0); continue; }
    last = B.length; B.push(+nut | (ky << 1) | (ka << 3)); if (nut) B.push(q[0] & 255, (q[0] >> 8) * 9 + q[1]); if (ky === 1) B.push(y & 255); else if (ky) w16(q[2]); if (ka === 1) B.push(...A.map((x) => x & 255)); else if (ka) for (const c of [3, 4, 5]) w16(q[c]);
  }
  return B;
}
// Mở count nhịp từ byte o. Trả về [danh sách, byte kế tiếp]
export function moGoi(v, o, count) {
  const L = []; if (!count) return [L, o]; const first = get(v, o); o += 10; L.push(first); let p = ints(first);
  const out = () => [p[0], Math.floor(p[1] / 3) - 1, (p[1] % 3) - 1, p[2] / YAW, p[3] / AIM, p[4] / AIM, p[5] / AIM];
  while (L.length < count) {
    const c = v.getUint8(o++); p = [...p]; if (c & 1) { const w = v.getUint8(o + 1); p[0] = v.getUint8(o) + Math.floor(w / 9) * 256; p[1] = w % 9; o += 2; }
    const ky = (c >> 1) & 3, ka = (c >> 3) & 3; if (ky === 1) p[2] += v.getInt8(o++); else if (ky) { p[2] = v.getInt16(o); o += 2; } if (ka === 1) for (let k = 0; k < 3; k++) p[3 + k] += v.getInt8(o++); else if (ka) for (let k = 0; k < 3; k++, o += 2) p[3 + k] = v.getInt16(o);
    for (let n = c >> 5; n >= 0 && L.length < count; n--) L.push(out());
  }
  return [L, o];
}
// Gói phím dạng nhị phân: đầu gói 19 byte rồi tới đoạn phím
export function encode(g, { n, k, i, a, d }) {
  const B = dongGoi(i), v = new DataView(new ArrayBuffer(19 + B.length)); v.setUint16(0, g); v.setUint32(2, n); v.setUint32(6, k); v.setUint32(10, a); v.setFloat32(14, d); v.setUint8(18, i.length); new Uint8Array(v.buffer).set(B, 19); return v.buffer;
}
export function decode(b) {
  if (!(b instanceof ArrayBuffer) || b.byteLength < 19) return null; const v = new DataView(b);
  try { const [i, o] = moGoi(v, 19, v.getUint8(18)); return o === b.byteLength ? { g: v.getUint16(0), n: v.getUint32(2), k: v.getUint32(6), a: v.getUint32(10), d: v.getFloat32(14), i } : null; } catch { return null; }
}

export { NONE, clean, num, pack, read, trim };
export function createRoll(a, b, me, send, delay = 0, show = 0) {
  const m = trim(createMatch(a, b, show)), you = 1 - me, inp = [new Map(), new Map()], used = new Map(), snap = new Map(), evs = new Map(), shown = new Map(); let out = [], ghosts = [], top = -1; // ghosts: việc đã phát mà tính lại không còn thấy, top: nhịp cuối đã có phím của mình
  let got = 0, ack = 0, sure = 0, dirty = Infinity, sync = SYNC, truth = null, sums = [], mine = 0, theirs = 0, fixes = 0, beat = 0, quen = 0, nghen = 0, hoi = 0; // quen: thường thì bao nhiêu nhịp chưa được báo nhận, nghen: đường đang nghẽn, còn mấy lượt nữa phải gửi thưa, hoi: đã xin trạng thái chuẩn, chờ mấy nhịp nữa mới xin lại. got: đã có đủ phím của bạn kia tới trước nhịp này, sure: đã báo xong mọi việc trước nhịp này

  function sim() {
    const t = m.tick, q = inp[you].get(t) ?? inp[you].get(got - 1) ?? NONE, pair = []; pair[me] = read(inp[me].get(t)); pair[you] = read(q);
    snap.set(t, JSON.stringify(m)); used.set(t, String(q)); step(m, pair); const E = m.events; m.events = []; trim(m); evs.set(t, E);
    const seen = []; shown.set(t, seen);
    for (const e of E) if (!SURE.has(e.t)) { const s = [e.t, e.by, e.key, e.n, e.kind].join(), g = ghosts.findIndex((q) => q.s === s && Math.abs(q.t - t) <= NEAR); seen.push(s); if (g < 0) out.push(e); else ghosts.splice(g, 1); }
  }
  function redo(t) { const end = m.tick; ghosts = ghosts.filter((q) => q.t > t - NEAR * 2); for (let u = t; u < end; u++) for (const s of shown.get(u)) ghosts.push({ t: u, s }); Object.assign(m, JSON.parse(snap.get(t))); while (m.tick < end) sim(); }
  // Gói nào cũng mang lại mấy phím mới nhất, cứ bốn gói lại có một gói mang mọi phím mà máy kia chưa xác nhận, nên rớt gói thì không phải chờ gửi lại. Máy kia bỗng im thì gói nào cũng mang đủ, để vừa có sóng lại là chạy tiếp ngay.
  // Mạng xa thì gửi 30 gói mỗi giây thay vì 60. Đường hẹp bị ứ thì còn 15, không thì gói xếp hàng dài ra và trận đứng hẳn
  function post() {
    beat++; const xa = top - ack; if (ack && !quen) quen = xa; const im = quen > 0 && xa > quen + 8; if (ack) quen += (xa - quen) * (xa < quen ? 0.1 : 0.02); if (im && xa > quen * 1.6 + 10) nghen = Math.max(nghen, 30); if (nghen > 0) nghen--;
    if (beat % (nghen > 0 ? 4 : xa > 9 ? 2 : 1)) return; const k = Math.max(ack, top - (im || nghen > 0 || !(beat & 6) ? 59 : 9), 0), i = []; for (let t = k; t <= top; t++) i.push(inp[me].get(t)); if (send({ n: m.tick, k, i, a: got, d: mine }) === false) nghen = 90;
  }
  return {
    set delay(v) { delay = v; }, get delay() { return delay; }, nudge: post,
    m, get ready() { return m.tick - got < MAX; }, get yeu() { return nghen > 0 || m.tick - got > MAX * 0.7; }, get fixes() { return fixes; },
    get ping() { return Math.max(0, ((mine + theirs) * 1000) / 60); },
    get pace() { const lead = (mine - theirs) / 2; return lead > 0.5 ? 1 - Math.min(0.12, lead * 0.03) : 1; }, // máy chạy trước thì chậm lại một chút để chờ
    take() { const E = out; out = []; return E; },
    recv(p) {
      if (p.h !== undefined) { if (me === 1) sums.push([p.n | 0, p.h]); return; } if (p.want) { const t = sync - SYNC; if (me === 0 && snap.has(t)) send({ n: t, s: snap.get(t) }); return; }
      if (typeof p.s === 'string') { if (me === 1 && p.s.length < 1e5) truth = { n: p.n | 0, s: p.s }; return; }
      if (!Array.isArray(p.i) || p.i.length > 64) return; const k = p.k | 0;
      p.i.forEach((q, j) => { const t = k + j; if (t < got || t > m.tick + 600 || inp[you].has(t)) return; q = clean(q); inp[you].set(t, q); if (t < m.tick && used.get(t) !== String(q)) dirty = Math.min(dirty, t); });
      while (inp[you].has(got)) got++;
      ack = Math.max(ack, Math.min(p.a | 0, top + 1)); mine += (m.tick - (p.n | 0) - mine) * 0.1; theirs = num(p.d, 600);
    },
    // Sửa những nhịp đã đoán sai rồi báo những việc nay đã chắc
    settle() {
      if (dirty < m.tick) redo(dirty); dirty = Infinity;
      if (truth && truth.n <= got && truth.n < m.tick) { // lệch nhau thì theo trạng thái của chủ phòng
        const { n, s } = truth; truth = null;
        if (snap.has(n) && snap.get(n) !== s) { try { const q = JSON.parse(s); if (q.tick === n && q.f?.length === 2 && q.f.every((f, i) => f.id === m.f[i].id)) { snap.set(n, s); fixes++; redo(n); } } catch { /* gói hỏng thì bỏ */ } }
      }
      for (; sure < Math.min(got, m.tick); sure++) out.push(...evs.get(sure).filter((e) => SURE.has(e.t)));
      if (me === 0 && sync <= sure && sync < m.tick) { send({ n: sync, h: sum(snap.get(sync)) }); sync += SYNC; } // mỗi giây chủ phòng gửi một số tổng, khách thấy khác số của mình thì mới xin nguyên trạng thái
      if (hoi > 0) hoi--; while (sums.length && sums[0][0] <= sure && sums[0][0] < m.tick) { const [n, h] = sums.shift(); if (!hoi && snap.has(n) && sum(snap.get(n)) !== h) { hoi = 40; send({ want: 1 }); } }
    },
    advance(input) {
      const q = pack(input), t = m.tick + delay; while (top < t) inp[me].set(++top, q); sim(); const old = m.tick - KEEP; for (const M of [...inp, used, snap, evs, shown]) M.delete(old);
      post();
    },
  };
}
