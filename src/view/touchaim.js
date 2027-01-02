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
const line = (k, half) => ({ kind: 'line', len: k.range ?? k.dist, half }), spot = (k) => ({ kind: 'spot', len: k.range, r: k.r }), T = KITS.thuy, H = KITS.hoa, O = KITS.ho, G = KITS.giong, B = G.ride, N = KITS.son, Y = KITS.loi, A = KITS.cao, L = KITS.ly, R = KITS.lac;
export const SHAPES = {
  thuy: { z: line(T.z, T.z.r), x: { ...spot(T.x), hold: true }, c: line(T.c, 1.6), v: spot(T.v), f: line(T.f, T.f.half) },
  hoa: { z: { kind: 'cone', len: 12, cos: 0.5 }, x: { kind: 'hop', len: H.x.range, half: 0.6 }, c: { kind: 'spot', len: H.c.range, r: H.c.r }, v: { kind: 'spot', len: 22, r: H.v.r, hold: 'steer' }, f: { kind: 'bar', len: H.f.range, half: H.f.long, wide: H.f.half } },
  ho: { z: { kind: 'self', r: O.z.far }, x: { kind: 'cone', len: O.x.range, cos: O.x.cos, hold: true }, c: { kind: 'hop', len: O.c.dist, half: 0.6 }, v: { kind: 'self', r: O.v.r }, f: { kind: 'line', len: 13, half: O.f.r } },
  giong: { z: line(G.z, G.z.wide), x: { kind: 'hop', len: G.x.range, half: G.x.r }, c: { kind: 'line', len: (G.c.speed * G.c.time) / TICK, half: 1.7 }, v: line(G.v, G.v.r), f: { kind: 'self', r: 2.4 } },
  'giong+': { z: { kind: 'cone', len: B.z.range, cos: B.z.cos }, x: { kind: 'cone', len: B.x.range, cos: B.x.cos }, c: { kind: 'spot', len: B.c.dist, r: B.c.r }, v: spot(B.v), f: line(B.f, B.f.r) },
  loi: { z: line(Y.z, Y.z.r), x: spot(Y.x), c: { kind: 'line', len: Y.c.dist, half: 1.7 }, v: spot(Y.v), f: spot(Y.f) },
  ly: { z: line(L.z, L.z.r), x: { kind: 'line', len: L.x.range, half: 0.6 }, c: { kind: 'hop', len: L.c.dist, half: L.c.r }, v: { kind: 'self', r: L.v.r }, f: { kind: 'self', r: 1 } },
  lac: { z: { kind: 'cone', len: R.z.long, cos: Math.cos(R.z.fan + 0.1) }, x: { kind: 'line', len: R.x.range, half: 0.6 }, c: line(R.c, R.c.r), v: { kind: 'cone', len: R.v.range, cos: R.v.cos, hold: true }, f: line(R.f, R.f.r) },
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

// Chạm: bắn ra giữa màn hình, người chơi phải tự xoay cho tâm vào địch. Ngón tay không tinh bằng chuột nên tâm lệch chút ít vẫn tính là trúng, và khỏi lo cao thấp: HO là khoảng lệch ngang cho phép, mét, nới dần theo khoảng cách.
// Chỉ kéo về đúng chỗ địch đang đứng chứ không đoán hộ hướng chạy, nên địch đang chạy thì vẫn phải tự đón đầu: nhìn chếch ra trước mặt nó là ra ngoài khoảng HO, chiêu đi thẳng theo tâm
export const HO = [0.6, 0.03];
const body = (e) => ({ x: e.x, y: e.y + 0.9, z: e.z });
// Tia giữa màn hình: gốc x z, hướng dx dz, far: chỗ tia chạm đất, to: địch to hơn người thì nới thêm chừng này
export function sees(ray, q) { const ax = q.x - ray.x, az = q.z - ray.z, l = ax * ray.dx + az * ray.dz; return l > 0 && Math.abs(ax * ray.dz - az * ray.dx) < HO[0] + HO[1] * l + (ray.to ?? 0); }

// Nhớ hướng đã kéo cho tới khi chiêu đó tung xong, vì chiêu nào cũng có vài nhịp lấy đà sau lúc bấm
const WAIT = RULES.buffer + 4; // nhịp: quá chừng này mà chiêu chưa ra thì là bấm hụt
export function createAimer() {
  let lock = {}, last = null, wait = 0, was = null;
  return {
    reset() { lock = {}; last = was = null; wait = 0; },
    // Chỗ sẽ nhắm nếu chạm chiêu này. Địch ngoài tâm thì cứ thẳng tâm mà ra
    spot(f, e, key, ray) {
      if (sees(ray, e)) return body(e); const s = key && SHAPES[tone(f)][key];
      if (PLACED[s?.kind]) return ray.far; const l = Math.max(12 + (f.x - ray.x) * ray.dx + (f.z - ray.z) * ray.dz, Math.hypot(ray.far.x - ray.x, ray.far.z - ray.z)); /* máy quay đứng lệch một bên, nên lấy điểm xa như bên chuột thì hướng bắn mới khớp với hướng nhìn */ return { x: ray.x + ray.dx * l, y: f.y + 1.2, z: ray.z + ray.dz * l };
    },
    cast(key, q = null) { lock[key] = q; last = key; wait = WAIT; },
    // live: đang giữ nút mà chiêu đã bắt đầu (Vòi Bạch Tuộc, Miệng Vực, dẫn rồng), thì ngắm theo ngón tay ngay lúc này
    at(f, e, ray, live = null) {
      const now = f.act && f.act.key !== 'atk' ? f.act.key : null; if (was && was !== now) { delete lock[was]; if (last === was) wait = 0; } was = now;
      const key = now ?? (wait > 0 ? last : null); if (wait > 0 && --wait === 0 && last !== now) delete lock[last];
      const q = (live?.key === key && live?.plan) || (key && lock[key]); return q ? point(q, f, e) : this.spot(f, e, key, ray);
    },
  };
}

// Máy quay đứng lệch hẳn sang phải để người và vũ khí của mình không che tâm ngắm
export const SIDE = 1.25;
