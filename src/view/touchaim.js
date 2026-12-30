// Cách điều khiển bằng ngón tay, tách khỏi phần hình để kiểm tra được. Không đụng tới luật đấu: chỉ quyết định bấm phím nào và ngắm vào đâu
import { KITS, RULES, TICK, tone } from '../sim/data.js';

const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Cần gạt chốt về tám hướng, vì trận online chỉ gửi đi các hướng của phím WASD. Trả về [tiến, ngang]
export function stick(dx, dy, dead) {
  if (Math.hypot(dx, dy) < dead) return [0, 0]; const a = (Math.round(Math.atan2(dx, -dy) / (PI / 4)) * PI) / 4;
  return [Math.round(Math.cos(a)) + 0, Math.round(Math.sin(a)) + 0];
}
// Nút gần ngón tay nhất, cho chạm lệch ra ngoài mép một chút
export function nearest(list, x, y, slack = 1.3) {
  let best = null, bd = slack; for (const b of list) { const d = Math.hypot(x - b.x, y - b.y) / b.r; if (b.r > 0 && d <= bd) { bd = d; best = b.k; } } return best;
}
// Độ kéo khỏi nút, dài tối đa 1. Kéo chưa ra khỏi vùng chết thì là chạm
export function drag(dx, dy, dead, full) { const l = Math.hypot(dx, dy); if (l < dead) return null; const k = 1 / Math.max(l, full); return { x: dx * k, y: dy * k }; }

// Vùng báo của từng chiêu. line: bắn thẳng, spot: thả xuống đất, bar: vệt chắn ngang ở chỗ ngắm, cone: quạt trước mặt, hop: dịch chuyển, self: quanh người
// hold true: giữ nút là giữ chiêu. hold 'steer': bấm là ra chiêu, kéo để dẫn, thả tay ra là bấm lần nữa
const line = (k, half) => ({ kind: 'line', len: k.range ?? k.dist, half }), spot = (k) => ({ kind: 'spot', len: k.range, r: k.r }), T = KITS.thuy, H = KITS.hoa, O = KITS.ho, G = KITS.giong, B = G.ride, N = KITS.son, Y = KITS.loi, A = KITS.cao, L = KITS.ly;
export const SHAPES = {
  thuy: { z: line(T.z, T.z.r), x: { ...spot(T.x), hold: true }, c: line(T.c, 1.6), v: spot(T.v), f: line(T.f, T.f.half) },
  hoa: { z: { kind: 'cone', len: 12, cos: 0.5 }, x: { kind: 'hop', len: H.x.range, half: 0.6 }, c: { kind: 'spot', len: H.c.range, r: H.c.r }, v: { kind: 'spot', len: 22, r: H.v.r, hold: 'steer' }, f: { kind: 'bar', len: H.f.range, half: H.f.long, wide: H.f.half } },
  ho: { z: { kind: 'self', r: O.z.far }, x: { kind: 'cone', len: O.x.range, cos: O.x.cos, hold: true }, c: { kind: 'hop', len: O.c.dist, half: 0.6 }, v: { kind: 'self', r: O.v.r }, f: { kind: 'line', len: 13, half: O.f.r } },
  giong: { z: line(G.z, G.z.wide), x: { kind: 'hop', len: G.x.range, half: G.x.r }, c: { kind: 'line', len: (G.c.speed * G.c.time) / TICK, half: 1.7 }, v: line(G.v, G.v.r), f: { kind: 'self', r: 2.4 } },
  'giong+': { z: { kind: 'cone', len: B.z.range, cos: B.z.cos }, x: { kind: 'cone', len: B.x.range, cos: B.x.cos }, c: { kind: 'spot', len: B.c.dist, r: B.c.r }, v: spot(B.v), f: line(B.f, B.f.r) },
  loi: { z: line(Y.z, Y.z.r), x: spot(Y.x), c: { kind: 'line', len: Y.c.dist, half: 1.7 }, v: spot(Y.v), f: spot(Y.f) },
  ly: { z: line(L.z, L.z.r), x: { kind: 'line', len: L.x.range, half: 0.6 }, c: { kind: 'hop', len: L.c.dist, half: L.c.r }, v: { kind: 'self', r: L.v.r }, f: { kind: 'line', len: L.f.range, half: L.f.r } },
  cao: { z: { kind: 'line', len: 22, half: 0.6, hold: true }, x: spot(A.x), c: { kind: 'line', len: 14, half: 0.5 }, v: spot(A.v), f: { kind: 'cone', len: A.f.range, cos: A.f.cos } },
  son: { z: { kind: 'line', len: 20, half: N.z.r }, x: { kind: 'bar', len: N.x.range, half: N.x.half, wide: N.x.thick / 2 }, c: { kind: 'line', len: (N.c.speed * N.c.time) / TICK, half: 1.7 }, v: { kind: 'spot', len: N.v.range, r: 3 }, f: spot(N.f) },
};
export const PLACED = { spot: true, bar: true }; // hai kiểu này chọn một chỗ dưới đất, còn lại là chọn hướng

// Đổi độ kéo (theo màn hình) ra một chỗ hoặc một hướng trên sân, chốt lại lúc thả tay
export function plan(f, s, v, yaw) {
  const l = Math.hypot(v.x, v.y) || 1, S = Math.sin(yaw), C = Math.cos(yaw), dx = (v.x * C + v.y * S) / l, dz = (-v.x * S + v.y * C) / l, len = Math.min(1, l) * s.len;
  return PLACED[s.kind] ? { spot: true, x: f.x + dx * len, z: f.z + dz * len } : { dx, dz, len: s.kind === 'hop' ? len : 0 };
}
// Điểm ngắm đưa vào trận. Bắn thẳng thì lấy độ cao của địch, vì kéo ngón tay không chỉ được cao thấp
export function point(q, f, e) {
  if (q.spot) return { x: q.x, y: 0, z: q.z };
  const l = q.len || Math.max(4, Math.hypot(e.x - f.x, e.z - f.z)), x = f.x + q.dx * l, z = f.z + q.dz * l;
  return { x, y: q.len && Math.hypot(x - e.x, z - e.z) > 1.2 ? f.y + 1.2 : e.y + 0.9, z };
}

// Chạm: ngắm vào thân địch, nhưng là chỗ họ đứng cách đây LATE nhịp, chậm như mắt và tay người ngắm chuột. Bám tức thời thì cùng tay nghề mà người chạm thắng người ngắm chuột gần chín trên mười trận (đo ở test/level.test.js)
export const LATE = 18;
const body = (e) => ({ x: e.x, y: e.y + 0.9, z: e.z });

// Nhớ hướng đã kéo cho tới khi chiêu đó tung xong, vì chiêu nào cũng có vài nhịp lấy đà sau lúc bấm
const WAIT = RULES.buffer + 4; // nhịp: quá chừng này mà chiêu chưa ra thì là bấm hụt
export function createAimer() {
  let lock = {}, last = null, wait = 0, was = null, past = [];
  return {
    reset() { lock = {}; last = was = null; wait = 0; past = []; },
    // Chỗ sẽ nhắm nếu chạm chiêu này. Đánh thường và cú chém xuyên người thì bám ngay, vì đứng sát nhau mà lệch một nhịp là hụt vô lý. Cao Lỗ đánh thường là bắn tên từ xa nên vẫn chậm như chiêu
    spot(f, e, key) { return past.length && (key ? SHAPES[tone(f)][key].kind !== 'hop' : f.id === 'cao') ? past[0] : body(e); },
    cast(key, q = null) { lock[key] = q; last = key; wait = WAIT; },
    // live: đang giữ nút mà chiêu đã bắt đầu (Vòi Bạch Tuộc, Miệng Vực, dẫn rồng), thì ngắm theo ngón tay ngay lúc này
    at(f, e, live = null) {
      past.push(body(e)); if (past.length > LATE + 1) past.shift();
      const now = f.act && f.act.key !== 'atk' ? f.act.key : null; if (was && was !== now) { delete lock[was]; if (last === was) wait = 0; } was = now;
      const key = now ?? (wait > 0 ? last : null); if (wait > 0 && --wait === 0 && last !== now) delete lock[last];
      const q = (live?.key === key && live?.plan) || (key && lock[key]); return q ? point(q, f, e) : this.spot(f, e, key);
    },
  };
}

// Máy quay bám địch: xoay dần cho địch vào giữa màn hình. Máy quay đứng lệch hẳn sang phải để người và vũ khí của mình không che địch, nên phải xoay bù chừng ấy
export const SIDE = 1.25;
export function track(yaw, p, e, dt) {
  const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d < 0.3) return yaw;
  const off = wrap(Math.atan2(-dx, -dz) + Math.min(0.4, Math.asin(Math.min(1, SIDE / d))) - yaw), top = dt * 5.5; // đứng sát nhau thì hướng tới địch đổi rất nhanh, nên xoay chậm lại
  return yaw + clamp(off * (1 - Math.exp(-dt * 7 * clamp(d / 3, 0.3, 1))), -top, top);
}
