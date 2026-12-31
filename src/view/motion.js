// Lớp cử động đặt giữa compose() và solve(): giữ nguyên mọi dáng và nhịp của moves.js, chỉ thêm sức nặng của người thật.
// Hông đi trước, ngực và vũ khí đuổi theo rồi vượt đà một chút; đứng yên thì thở và dồn chân; trúng đòn thì đầu giật sau thân
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = (d) => d - 360 * Math.round(d / 360), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Lò xo: f nhịp mỗi giây, z độ tắt (dưới 1 thì vượt đà)
const LAG = { tp: [6.5, 0.55], tw: [7, 0.52], tr: [6, 0.55], np: [4.2, 0.6], nw: [4.2, 0.65], gx: [11, 0.7], gy: [11, 0.68], gz: [11, 0.7], az: [12, 0.62], el: [11, 0.6], ox: [7, 0.6], oy: [6.5, 0.55], oz: [7, 0.6] };
const noise = (t, k) => Math.sin(t * 0.73 + k * 2.1) * 0.6 + Math.sin(t * 1.31 + k * 5.3) * 0.4;

export function createLife(weight = 1) { // weight: tướng nặng thì chậm và trễ hơn
  let y = null, v = null, run0 = 0, push = 0, pushV = 0, hurt0 = 0, whip = 0, side = 1, calm = 0, breath = 0;
  return {
    reset() { y = v = null; whip = push = pushV = 0; },
    // p: đúng gói đã đưa cho compose()
    step(P0, p, dt, t) {
      const P = { ...P0 }, run = p.seat ? 0 : p.run ?? 0, air = p.seat ? 0 : p.air ?? 0, act = p.act, busy = act ? act.a ?? 1 : 0, [dx, dz] = p.dir ?? [0, 1], still = (1 - ss(0.05, 0.4, run)) * (1 - air) * (1 - busy) * (1 - (p.limp ?? 0)) * (1 - (p.hurt ?? 0));
      calm += (still - calm) * (1 - Math.exp(-dt * 6)); breath += dt * (1.35 + 1.9 * run + 0.9 * busy);
      // đứng thủ: dồn trọng tâm từ chân này sang chân kia, nhún rất nhẹ, mắt không đứng im
      const sway = Math.sin(t * 0.9), b = Math.sin(breath);
      P.hx += 0.028 * sway * calm; P.hr += 1.8 * sway * calm; P.tr -= 2.6 * sway * calm; P.hy -= (0.010 + 0.010 * Math.sin(t * 1.8 + 0.6)) * calm; P.tw += 3.2 * noise(t * 0.8, 1) * calm; P.nw += 7 * noise(t * 0.6, 2) * calm; P.np += 3 * noise(t * 0.7, 3) * calm; P.el += 2.6 * noise(t * 0.9, 4) * calm; P.az += 3 * noise(t * 0.7, 5) * calm; P.tp += 1.1 * b * (0.4 + 0.6 * calm);
      // chạy: hông lắc theo chân trụ, thân nhồi rõ hơn lúc tiếp đất, đầu giữ yên cho mắt nhìn địch
      if (run > 0.02 && !p.seat) { const ph = ((p.walk ?? 0) / TAU) * TAU, c = Math.cos(ph), s = Math.sin(ph), two = Math.cos(2 * ph - 1.1), k = run * (1 - 0.7 * busy) * (1 - air); P.hr += 4.2 * s * k * Math.abs(dz); P.tr -= 5.5 * s * k * Math.abs(dz); P.hy -= 0.024 * Math.max(0, two) * k; P.tp += 3.4 * two * k + 3 * k * dz; P.np -= 3.4 * two * k - 4 * k; P.hw += -4 * c * k * dz; P.tw += 5 * c * k * dz; P.ox += 0.02 * c * k; P.oz -= 0.07 * c * k; P.oy += 0.05 * Math.max(0, c) * k; P.lx -= 0.018 * k; P.rx += 0.018 * k; }
      // vừa bứt tốc thì đổ người tới, phanh lại thì ngả ra sau rồi mới đứng vững
      const acc = dt > 0 ? clamp((run - run0) / dt, -9, 9) : 0; run0 = run; pushV += (acc * 1.7 - push * 95 - pushV * 11) * dt * 3.2; push += pushV * dt; const lean = clamp(push * 60, -16, 16) * (1 - air); P.tp += lean * dz * 0.9; P.tr -= lean * dx * 0.7; P.hz -= 0.0030 * lean * dz; P.np -= lean * dz * 0.5;
      // nhảy: đang lên thì vươn, tới đỉnh thì co, rơi thì mở người đón đất
      if (air > 0.02) { const u = clamp((p.vy ?? 0) / 9, -1, 1), top = 1 - Math.abs(u); P.tp += (-7 * Math.max(0, u) + 8 * top) * air * (1 - busy); P.np += 9 * Math.max(0, -u) * air * (1 - busy); P.ly += 0.05 * top * air; P.ry += 0.05 * top * air; P.hw += 5 * Math.sin(t * 3) * air * (1 - busy) * 0.4; }
      // trúng đòn: thân bật trước, đầu văng theo sau
      const h = p.hurt ?? 0; if (h > hurt0 + 0.25) { whip = 1; side = -side; } hurt0 = Math.min(h, hurt0 + dt * 8); if (h < 0.05) hurt0 = 0; whip *= Math.exp(-dt * 6.5); if (whip > 0.01) { P.tp -= 15 * whip; P.tw += 16 * side * whip; P.tr += 9 * side * whip; P.hz -= 0.05 * whip; P.hy -= 0.05 * whip; P.np += 22 * whip * Math.cos((1 - whip) * 5); P.nw -= 14 * side * whip; }
      // kéo theo: mỗi phần đuổi theo dáng muốn tới bằng lò xo riêng
      if (!y || dt <= 0) { if (!y) { y = {}; v = {}; for (const k in LAG) { y[k] = P[k]; v[k] = 0; } } } else {
        const n = Math.max(1, Math.ceil(dt / 0.008)), d = dt / n, hot = act && act.sw > 0 && act.sw < 0.3 ? 1.7 : 1; // lúc lưỡi đang chém thì đuổi sát hơn để khớp chỗ trúng đòn
        for (const k in LAG) { let [f, z] = LAG[k]; f *= hot / weight; const w = f * TAU, ang = k === 'az'; for (let i = 0; i < n; i++) { const e = ang ? wrap(P[k] - y[k]) : P[k] - y[k]; v[k] += (e * w * w - 2 * z * w * v[k]) * d; y[k] += v[k] * d; } }
      }
      for (const k in LAG) P[k] = y[k];
      // mặt: lấy đà thì cau mày nghiến răng, ra đòn thì há miệng quát, đau thì nhăn; dáng nào tự đặt mặt mạnh hơn thì theo dáng đó
      const cry = act ? (act.sw > 0 ? Math.max(0, 1 - Math.abs(act.sw - 0.14) / 0.3) : 0.12 * ss(0, 1, act.wu ?? 0)) * busy : 0; P.jaw = Math.max(P.jaw ?? 0, cry * 0.8, 0.55 * h + 0.5 * whip, 0.16 * run * Math.max(0, b)); P.brow = clamp((P.brow ?? 0) + 0.9 * busy - 1.4 * h, -1, 1); P.lid = Math.max(P.lid ?? 0, 0.7 * whip);
      P.gust = clamp(v.tw / 620, -1.1, 1.1) * busy; P.flare = clamp((Math.abs(v.tw) + 1.6 * Math.abs(v.tp)) / 900, 0, 1) * busy; // áo quất theo đà vặn của ngực
      P.breath = b * (1 - 0.5 * busy); return P;
    },
  };
}
