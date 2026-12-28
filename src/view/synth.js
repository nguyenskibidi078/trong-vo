// Xưởng làm tiếng: dựng sẵn mọi tiếng động thành mẫu, chạy ở luồng riêng lúc tải nên không làm khựng hình.
// Không đụng tới trình duyệt, nên kiểm thử được bằng Node. Mốc cutscene khớp CUT trong cutkit.js, độ dài chiêu khớp data.js
export const SR = 44100;
const TAU = 2 * Math.PI, { min, max, abs, exp, sin, cos, tan, tanh, floor, sqrt } = Math, LP = 0, BP = 1, HP = 2;
let seed = 7; const rnd = (a = 0, b = 1) => { let t = (seed = (seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return a + ((b - a) * ((t ^ (t >>> 14)) >>> 0)) / 4294967296; };
const HISS = (() => { let a = 0, b = 0, c = 0; return Float32Array.from({ length: SR * 2 }, () => { const w = rnd(-1, 1); a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; return (a + b + c + w * 0.1848) * 0.2 + w * 0.42; }); })(), A = (sec) => new Float32Array(Math.ceil(sec * SR)), STEP = 64;

// ---------- Viên gạch: mỗi hàm trả về một mảng mẫu ----------
// pts [[giây, trị]…]; geo: đi theo tỉ lệ, hợp với cao độ
const path = (pts, geo) => (t) => { let i = 0; while (i < pts.length - 2 && t > pts[i + 1][0]) i++; const [a, x] = pts[i], [b, y] = pts[i + 1] ?? pts[i], k = b > a ? min(1, max(0, (t - a) / (b - a))) : 1; return geo ? x * (y / x) ** k : x + (y - x) * k; };
const mix = (sec, ...parts) => { const d = A(sec); for (const [at, v, x] of parts) { const o = floor(at * SR), n = min(x.length, d.length - o); for (let i = 0; i < n; i++) d[o + i] += x[i] * v; } return d; };
const noise = (sec) => { const d = A(sec); let p = floor(rnd(0, HISS.length)); for (let i = 0; i < d.length; i++) d[i] = HISS[p++ % HISS.length]; return d; };
const shape = (x, env) => { const E = path(env); let v = E(0); for (let i = 0; i < x.length; i += STEP) { const g = E((i + STEP) / SR), k = (g - v) / STEP; for (let j = i; j < min(x.length, i + STEP); j++) x[j] *= v += k; v = g; } return x; };
function sift(x, f, q = 0.8, type = BP) { // bộ lọc trượt được theo thời gian
  const F = path(f, true), k = 1 / q; let a = 0, b = 0;
  for (let i = 0; i < x.length; i += STEP) {
    const g = tan((Math.PI * min(F(i / SR), 19000)) / SR), h = 1 / (1 + g * (g + k));
    for (let j = i; j < min(x.length, i + STEP); j++) { const u = x[j], bp = h * (a + g * (u - b)), lp = b + g * bp; a = 2 * bp - a; b = 2 * lp - b; x[j] = type === LP ? lp : type === BP ? bp * k : u - k * bp - lp; }
  } return x;
}
const gust = (env, f, q, type) => shape(sift(noise(env.at(-1)[0]), f, q, type), env); // gió, nước, bụi
const drive = (x, k) => { const n = tanh(k); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * k) / n; return x; }; // bão hoà: thêm bồi âm để loa điện thoại vẫn nghe được tiếng trầm
const thump = (f0, f1, drop, tau, sec = tau * 6) => { const d = A(sec); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += (f1 + (f0 - f1) * exp(-t / drop)) / SR; d[i] = sin(TAU * p) * exp(-t / tau) * min(1, t / 0.0008); } return d; };
const glide = (env, f, saw = 0) => { const F = path(f, true), d = A(env.at(-1)[0]); let p = rnd(), w = 0; for (let i = 0; i < d.length; i++) { if (i % STEP === 0) w = F(i / SR) / SR; p += w; const u = p - floor(p); d[i] = saw ? 2 * u - 1 : sin(TAU * u); } return shape(d, env); };
// Vật rắn ngân: [tỉ lệ cao độ, độ to, giây tắt, giây dậy lên]
function ring(f, modes, sec) {
  const d = A(sec); for (const [r, v, tau, up = 0.0006] of modes) {
    const w = (TAU * f * r) / SR; if (f * r > 18000) continue; const c = cos(w), s = sin(w), g = exp(-1 / (tau * SR)), h = exp(-1 / (up * SR)), p = rnd(0, TAU), n1 = min(d.length, floor(tau * 9 * SR)); let x = cos(p) * v, y = sin(p) * v, a = 1;
    for (let i = 0; i < n1; i++) { d[i] += y * (1 - (a = a > 1e-9 ? a * h : 0)); const n = (x * c - y * s) * g; y = (x * s + y * c) * g; x = n; }
  } return d;
}
const scatter = (sec, n, fn, bunch = 1) => mix(sec, ...Array.from({ length: n }, () => { const u = rnd(); return [sec * 0.94 * u ** bunch, rnd(0.15, 1) ** 2 * (1 - 0.75 * u), fn(u)]; }));
const between = (a, b) => a * (b / a) ** rnd();
const drop = (f) => { const damp = f / 23 + 0.0014 * f ** 1.5, sec = min(0.1, 4.2 / damp); return shape(glide([[0, 1], [sec, 1]], [[0, f], [sec, f * rnd(1.15, 1.7)]]), [[0, 0], [0.0012, 1], [sec * 0.3, 0.42], [sec, 0]]); }; // bọt nước: ngân lên cao dần rồi tắt
const drops = (sec, n, lo, hi, bunch) => scatter(sec, n, () => drop(between(lo, hi)), bunch);
const chips = (sec, n, lo, hi, tau, bunch) => scatter(sec, n, () => ring(between(lo, hi), [[1, 1, tau], [1.83, 0.5, tau * 0.6]], tau * 5), bunch); // sỏi, tia lửa, vụn vàng
const rough = (x, hz, deep = 1) => { let v = 1, g = 1; for (let i = 0; i < x.length; i++) { if (i % floor(SR / hz) === 0) g = 1 - deep * rnd(); v += (g - v) * 0.02; x[i] *= v; } return x; }; // sần, như lông bút miết trên giấy
const spin = (x, hz, deep = 0.7) => { const F = path(hz); let p = 0; for (let i = 0; i < x.length; i++) { p += F(i / SR) / SR; x[i] *= 1 - deep * (0.5 + 0.5 * cos(TAU * p)); } return x; };
const flip = (x) => x.reverse();
function pluck(f, sec = 1.1, bright = 0.55) { // dây đàn tranh
  const d = A(sec), n = SR / f - 0.5, N = Math.ceil(n), z = Float32Array.from({ length: N }, () => rnd(-1, 1)); let q = 0, y = 0; for (let i = 0; i < N; i++) z[i] = q += (z[i] - q) * bright; for (let i = N - 1, c = floor(N * 0.14); i >= c; i--) z[i] -= 0.85 * z[i - c];
  for (let i = 0, p = 0; i < d.length; i++) { const v = z[p] + (z[(p + 1) % N] - z[p]) * (N - n); d[i] = v; z[p] = 0.498 * (v + y); y = v; p = (p + 1) % N; } return shape(d, [[0, 1], [sec * 0.8, 0.5], [sec, 0]]);
}

// ---------- Nhạc cụ và chất liệu ----------
const skin = (f = 74, tau = 0.3, sec = 1.1) => drive(mix(sec, [0, 0.7, thump(f * 3.2, f, 0.024, tau, sec)], [0, 0.42, ring(f * 1.15, [[1.59, 1, tau * 0.6], [2.14, 0.8, tau * 0.45], [2.65, 0.7, tau * 0.36], [3.5, 0.6, tau * 0.24], [4.6, 0.45, tau * 0.16]], sec)], [0, 1.7, gust([[0, 0], [0.001, 1], [0.06, 0]], [[0, 1300], [0.06, 360]], 0.8)], [0, 0.3, gust([[0, 1], [0.007, 0]], [[0, 3800]], 0.7, HP)]), 2.2); // trống cái
const crowd = (modes) => modes.flatMap(([r, a, t, up]) => [[r, a, t, up], [r * rnd(1.003, 1.011), a * 0.6, t * 0.9, up], [r * rnd(1.06, 1.24), a * rnd(0.1, 0.34), t * rnd(0.35, 0.7), up]]);
const BRONZE = [[1, 1, 1], [1.008, 0.7, 0.9], [1.52, 0.6, 0.8], [2.03, 0.6, 0.66], [2.044, 0.4, 0.6], [2.74, 0.42, 0.5], [3.38, 0.32, 0.38], [4.21, 0.24, 0.28], [5.43, 0.16, 0.2], [6.9, 0.1, 0.13], [8.7, 0.07, 0.08]];
const bronze = (f = 118, tau = 0.8, sec = 1.5) => mix(sec, [0, 0.4, ring(f, crowd(BRONZE.map(([r, v, t]) => [r, v, t * tau])), sec)], [0, 0.5, gust([[0, 1], [0.014, 0]], [[0, 1500]], 0.7)]); // trống đồng
const gong = (f = 196, tau = 1.5, sec = 2.2) => mix(sec, [0, 0.3, ring(f, crowd([[1, 0.8, tau, 0.004], [1.98, 0.7, tau * 0.8, 0.012], [2.62, 0.55, tau * 0.7, 0.03], [3.1, 0.5, tau * 0.6, 0.05], [4.06, 0.45, tau * 0.5, 0.08], [5.2, 0.36, tau * 0.42, 0.1], [6.7, 0.26, tau * 0.34, 0.11], [8.3, 0.18, tau * 0.28, 0.12], [10.4, 0.1, tau * 0.2, 0.12]]), sec)], [0, 0.3, gust([[0, 1], [0.02, 0]], [[0, 700]], 0.7)]); // chiêng: nở ra rồi mới tắt
const mo = (f = 720, v = 1) => mix(0.16, [0, v, ring(f, [[1, 1, 0.03], [1.72, 0.45, 0.018], [2.9, 0.2, 0.009]], 0.16)], [0, 0.3 * v, gust([[0, 1], [0.004, 0]], [[0, 4000]], 0.7)]); // mõ gỗ
const steel = (f, tau = 0.16, sec = tau * 5) => ring(f, [[1, 0.7, tau], [1.004, 0.5, tau], [2.76, 0.6, tau * 0.7], [5.4, 0.4, tau * 0.4], [8.93, 0.2, tau * 0.22]], sec);
const jade = (f, tau = 0.5, sec = 1.2) => ring(f, [[1, 0.8, tau], [1.003, 0.5, tau], [2.32, 0.35, tau * 0.5], [4.25, 0.18, tau * 0.25]], sec);
const koto = (f, sec) => { const x = mix(sec, [0, 0.7, pluck(f, sec)], [0.002, 0.45, pluck(f * 1.0025, sec, 0.4)], [0, 0.5, gust([[0, 1], [0.006, 0]], [[0, 2600]], 0.8)]); return mix(sec, [0, 0.6, x], [0, 0.9, sift(x.slice(), [[0, 340]], 2.4)], [0, 0.7, sift(x.slice(), [[0, 830]], 2.2)]); };
const GAMUT = [1, 9 / 8, 4 / 3, 3 / 2, 5 / 3, 2, 9 / 4, 8 / 3, 3], strings = (f, notes, gap, sec = 1.5) => mix(sec, ...notes.map((n, i) => [i * gap + rnd(0, 0.006), 0.55 + 0.45 * ((i + 1) / notes.length), koto(f * GAMUT[n], sec - i * gap)]));

// Nhát vung: gió dồn lên rồi hụt xuống, một dải rít mảnh ở trên, một thân trầm ở dưới. body: vũ khí nặng tới đâu
const slash = (sec, top, body = 0.4, edge = 0.5) => { const p = sec * 0.38, env = [[0, 0], [p * 0.45, 0.18], [p, 1], [p + sec * 0.16, 0.5], [sec, 0]]; return mix(sec, [0, 1, rough(gust(env, [[0, top * 0.16], [p, top], [sec, top * 0.2]], 1.1), 70, 0.6)], [0, edge * 1.6, gust(env, [[0, top * 0.5], [p, top * 2.3], [sec, top * 0.6]], 5)], [0, body * 2, gust([[0, 0], [p * 1.1, 1], [sec, 0]], [[0, 90], [p, 420], [sec, 110]], 1.1)]); };
// Cú va: tách, xé, giập, rồi thân trầm
const cut = (k = 1) => drive(mix(0.5, [0, 0.8, gust([[0, 1], [0.003, 0]], [[0, 3600]], 0.7, HP)], [0, 1.3 * k, gust([[0, 1], [0.02, 0.6], [0.08 * k, 0]], [[0, 6200], [0.08 * k, 1300]], 0.9)], [0.013, 1.1 * k, rough(gust([[0, 0], [0.002, 1], [0.05, 0.4], [0.2, 0]], [[0, 2600], [0.2, 380]], 0.7), 380)], [0, 0.5 * k, ring(205, [[1, 1, 0.05], [1.62, 0.8, 0.04], [2.37, 0.6, 0.03], [3.4, 0.4, 0.02]], 0.3)], [0.002, 1.5, rough(gust([[0, 1], [0.09, 0]], [[0, 1700], [0.09, 480]], 0.8), 620)], [0, 1 * k, gust([[0, 0], [0.002, 1], [0.05, 0]], [[0, 900], [0.05, 420]], 1.4)], [0, 0.62 * k, thump(320, 82, 0.018, 0.06)]), 2.1);
const blast = (sec, top = 5200, k = 1) => drive(mix(sec, [0, 1, gust([[0, 1], [0.003, 0]], [[0, 4200]], 0.7, HP)], [0, 1.5, gust([[0, 0], [0.004, 1], [sec * 0.18, 0.45], [sec, 0]], [[0, top], [sec * 0.3, 1100], [sec, 140]], 0.7, LP)], [0, 0.66 * k, thump(230, 46, 0.05, sec * 0.17, sec)], [0, 1.5, rough(gust([[0, 0], [0.002, 1], [0.16, 0]], [[0, 1200], [0.16, 420]], 0.8), 300)]), 2.6);
const rubble = (sec, n) => mix(sec, [0, 1, chips(sec, n, 240, 1500, 0.012, 1.7)], [0, 0.5, chips(sec, n >> 1, 1600, 5200, 0.006, 1.5)]);
const splash = (sec, n, top = 5200) => mix(sec, [0, 0.9, gust([[0, 0], [0.012, 1], [sec * 0.25, 0.4], [sec, 0]], [[0, top], [sec, 420]], 0.6, LP)], [0, 0.5, gust([[0, 0], [0.03, 1], [sec * 0.7, 0]], [[0, 5200], [sec, 3000]], 0.7, HP)], [0.01, 0.5, drops(sec - 0.01, n * 3, 650, 5200, 1.9)]);
const bristle = (sec, top = 3400) => rough(gust([[0, 0], [sec * 0.22, 1], [sec * 0.55, 0.6], [sec, 0]], [[0, 900], [sec * 0.4, top], [sec, 1300]], 0.9), 210, 0.95);
const ink = (sec, n) => mix(sec, [0, 0.8, drops(sec, n * 2, 190, 1100, 2.1)], [0, 1, gust([[0, 0], [0.008, 1], [0.05, 0.5], [0.2, 0]], [[0, 2100], [0.2, 260]], 1.6, LP)]);
const suck = (sec, top = 3200) => mix(sec, [0, 1, flip(gust([[0, 1], [sec * 0.2, 0.42], [sec * 0.55, 0.12], [sec, 0]], [[0, top], [sec, 130]], 1.6))], [0, 0.7, flip(thump(150, 46, sec * 0.3, sec * 0.3, sec))]); // mọi thứ bị hút vào rồi đứt phựt
const glass = (sec, n, up = 0.04) => ring(1, Array.from({ length: n }, () => [between(900, 6200), rnd(0.2, 1), rnd(0.25, 0.8) * sec * 0.4, up * rnd(0.3, 1.6)]), sec);
const murk = (env, f, cutoff) => drive(sift(mix(env.at(-1)[0], [0, 0.6, glide(env, f, 1)], [0, 0.6, glide(env, f.map(([t, v]) => [t, v * 1.013]), 1)], [0, 0.5, glide(env, f.map(([t, v]) => [t, v * 1.414]), 1)], [0, 0.7, glide(env, f.map(([t, v]) => [t, v / 2]))]), cutoff, 1.4, LP), 1.8); // tiếng gầm của khoảng không
function roar(sec, f, size = 1) { // cổ họng thuồng luồng: dây thanh rung, khàn, rồi ba khoang vang
  const env = [[0, 0], [0.05, 1], [sec * 0.4, 0.75], [sec * 0.7, 0.35], [sec, 0]], src = mix(sec, [0, 1, rough(glide(env, f, 1), 34, 0.75)], [0, 0.6, rough(glide(env, f.map(([t, v]) => [t, v * 0.502]), 1), 27, 0.6)], [0, 1.3, rough(gust(env, [[0, 1500]], 0.6), 42, 0.5)]);
  return drive(mix(sec, ...[[430, 250, 1.6], [980, 620, 1], [2500, 1900, 0.5]].map(([a, b, v]) => [0, v, sift(src.slice(), [[0, a / size], [sec * 0.3, (a * 1.25) / size], [sec, b / size]], 3.2)])), 2.6);
}
// Cá voi hát: tiếng luyến dài, trong, chỉ vài bồi âm. Vòi quất: bẹp, ướt, tắt nhanh
const song = (sec, f) => { const env = [[0, 0], [sec * 0.16, 1], [sec * 0.7, 0.75], [sec, 0]]; return mix(sec, ...[[1, 1], [2.01, 0.5], [3.02, 0.24], [4.05, 0.1]].map(([k, v]) => [0, v, spin(glide(env, f.map(([t, x]) => [t, x * k])), [[0, 5], [sec, 7]], 0.25)])); };
const slap = (f = 1500) => mix(0.3, [0, 1.6, gust([[0, 0], [0.002, 1], [0.04, 0.35], [0.15, 0]], [[0, f], [0.15, 260]], 0.8)], [0, 0.7, thump(170, 62, 0.02, 0.045, 0.3)], [0.02, 0.4, drops(0.25, 9, 260, 1300, 1)]);
const stone = (sec = 1.6) => mix(sec, [0, 1.1, blast(sec, 3400, 1.3)], [0, 0.5, bronze(82, 1, sec)], [0.03, 0.75, rubble(sec - 0.03, 60)]);

// ---------- Ba giọng riêng: mỗi nhân vật một kiểu ra tiếng, không mượn của nhau ----------
// Thủy Tinh: ướt và trơn, cao độ luôn trượt
const glug = (f, sec = 0.16, up = 1.5) => { const env = [[0, 0], [0.005, 1], [sec * 0.5, 0.55], [sec, 0]], F = [[0, f], [sec * 0.4, f * up ** 0.3], [sec, f * up]]; return mix(sec, [0, 1, glide(env, F)], [0, 0.3, glide(env, F.map(([t, v]) => [t, v * 2.02]))]); }; // bọng nước lớn: ục. Vút lên quá gấp rưỡi là thành tiếng hoạt hình
const sunk = (f, tau = 0.3, sec = tau * 4) => spin(sift(ring(f, crowd([[1, 1, tau, 0.004], [2.03, 0.6, tau * 0.7, 0.006], [2.74, 0.4, tau * 0.5, 0.01], [4.2, 0.25, tau * 0.3, 0.01]]), sec), [[0, 3200], [sec, 700]], 0.8, LP), [[0, 5], [sec, 4]], 0.35); // chuông đồng dưới nước: đục và chao
const conch = (sec, f) => { // tù và ốc
  const env = [[0, 0], [0.08, 0.6], [sec * 0.45, 1], [sec * 0.8, 0.8], [sec, 0]], F = [[0, f * 0.8], [0.11, f], [sec * 0.8, f * 1.01], [sec, f * 0.93]], src = mix(sec, [0, 1, glide(env, F, 1)], [0, 0.6, glide(env, F.map(([t, v]) => [t, v * 1.005]), 1)]);
  return drive(mix(sec, [0, 0.8, sift(src.slice(), [[0, 240], [sec * 0.45, 1300], [sec, 340]], 1.3, LP)], [0, 0.9, sift(src, [[0, 480], [sec * 0.45, 720], [sec, 440]], 4)], [0, 0.3, gust(env, [[0, 1100]], 1.2)]), 1.6);
};
const fin = (sec, a, b) => gust([[0, 0], [sec * 0.35, 1], [sec, 0]], [[0, a], [sec * 0.4, b], [sec, a * 1.2]], 8); // vây xé nước: rít có cao độ
// Họa Sư: khô, gõ thành nhịp, không ngân
const wood = (f, tau, q = 6) => { const env = [[0, 0], [0.0008, 1], [tau, 0.36], [tau * 2.4, 0.09], [tau * 5, 0]]; return mix(tau * 5, [0, 2.2, gust(env, [[0, f]], q)], [0, 1.5, gust(env, [[0, f * 1.63]], q)], [0, 0.9, gust(env, [[0, f * 2.71]], q)]); }; // gỗ: tiếng va ồn lọt qua thân rỗng, không có nốt nào thuần nên không ra tiếng bíp
const clap = (f = 1300) => mix(0.12, [0, 1, wood(f * 0.75, 0.014, 9)], [0, 1, gust([[0, 1], [0.006, 0]], [[0, 3000], [0.006, 1200]], 0.7)]); // phách tre
const trung = (f, v = 1) => mix(0.24, [0, v, wood(f, 0.036, 11)], [0, 0.22 * v, ring(f, [[1, 1, 0.03]], 0.24)], [0, 0.8 * v, gust([[0, 1], [0.012, 0]], [[0, 1700], [0.012, 600]], 0.8)]); // ống tre rỗng
const tear = (sec, n = 300) => mix(sec, [0, 1.3, chips(sec, floor(sec * n * 1.6), 2200, 9000, 0.0016, 0.9)], [0, 1.1, rough(gust([[0, 0], [sec * 0.1, 1], [sec * 0.8, 0.7], [sec, 0]], [[0, 2600], [sec, 6200]], 1, HP), 190, 1)]); // xé giấy
const sao = (env, f) => mix(env.at(-1)[0], [0, 0.8, glide(env, f)], [0, 0.22, glide(env, f.map(([t, v]) => [t, v * 2]))], [0, 0.1, glide(env, f.map(([t, v]) => [t, v * 3]))], [0, 1.6, gust(env, f, 9)]); // sáo trúc, có hơi
const crane = (sec, f) => { const env = [[0, 0], [0.02, 1], [sec * 0.7, 0.85], [sec, 0]], src = spin(glide(env, [[0, f * 0.75], [sec * 0.25, f], [sec, f * 0.82]], 1), [[0, 34], [sec, 26]], 0.85); return drive(mix(sec, [0, 1, sift(src.slice(), [[0, 1150]], 3)], [0, 0.9, sift(src.slice(), [[0, 2350]], 4)], [0, 0.4, sift(src, [[0, 3900]], 4)]), 2); }; // hạc kêu: kèn rung trong cổ
const flap = (sec, f = 900) => gust([[0, 0], [sec * 0.3, 1], [sec, 0]], [[0, f * 0.25], [sec * 0.35, f], [sec, f * 0.2]], 0.9, LP);
// Hố Đen: trầm và rỗng, chiêng chạy ngược, giọng tụng, khoảng lặng. Cao độ chỉ sụt xuống, vút lên là thành súng laser
const choir = (env, f, open = 1) => { const n = env.at(-1)[0], src = mix(n, ...[[1, 1], [1.007, 0.8], [0.994, 0.8], [0.5, 0.9]].map(([k, v]) => [0, v, glide(env, f.map(([t, x]) => [t, x * k]), 1)])); return mix(n, [0, 1, sift(src.slice(), [[0, 420 * open]], 4)], [0, 0.7, sift(src.slice(), [[0, 790 * open]], 5)], [0, 0.22, sift(src, [[0, 2500]], 5)]); }; // giọng tụng trầm từ đáy vực. open lớn hơn 1 thì mở miệng ra
const star = (f, sec = 0.9) => ring(f, [[1, 1, sec * 0.2], [1.006, 0.6, sec * 0.18], [2.76, 0.3, sec * 0.1], [5.4, 0.12, sec * 0.05]], sec); // sao: tiếng thuỷ tinh đơn độc
const fall = (f0, f1, drop, tau, sec = tau * 5) => drive(thump(f0, f1, drop, tau, sec), 3.2); // sụt xuống đáy
const pass = (sec, f) => { const p = sec * 0.4, env = [[0, 0], [p, 1], [sec, 0]]; return mix(sec, [0, 0.6, drive(glide(env, [[0, f * 1.12], [p, f], [sec, f * 0.55]]), 1.8)], [0, 1.6, gust(env, [[0, 130], [p, 520], [sec, 110]], 1.4, LP)], [0, 3, rough(gust(env, [[0, 420], [p, 1150], [sec, 360]], 1.6), 120, 0.8)]); }; // khối đá nặng lướt ngang tai
const gulp = (f, sec) => flip(mix(sec, [0, 0.7, gong(f, sec * 0.5, sec)], [0, 1.3, gust([[0, 0], [0.018, 1], [sec * 0.3, 0.4], [sec, 0]], [[0, 1700], [sec, 160]], 0.9)], [0, 0.4, thump(96, 44, sec * 0.3, sec * 0.3, sec)])); // chiêng và gió chạy ngược: bị nuốt vào. Cắt cụt quá thì thành tiếng điện tử chập
const crack = (sec, k = 1) => mix(sec, [0, 1.6 * k, rough(gust([[0, 1], [sec * 0.3, 0.4], [sec, 0]], [[0, 2800], [sec, 520]], 0.8), 240)], [0, 1.1 * k, chips(sec, floor(sec * 60), 600, 2600, 0.009, 1.8)]); // đá đen nứt: phần loa điện thoại nghe được

// ---------- Bảng tiếng: [độ to dB, dựng, số bản khác nhau] ----------
// Đặt theo thứ tự cần dùng: tiếng bảng chọn trước, cutscene sau cùng
export const RECIPES = {
  tap: [-31, () => mo(760)], tick: [-25, () => mix(0.4, [0, 1, mo(520)], [0, 0.5, skin(150, 0.06, 0.4)])],
  pick_thuy: [-22, () => mix(1.6, [0, 1, sunk(294, 0.4, 1.5)], [0.14, 1, sunk(440, 0.4, 1.4)], [0, 0.8, splash(0.7, 20)], [0, 0.4, glug(120, 0.24)])],
  pick_hoa: [-21, () => mix(1.5, [0, 1.2, bristle(0.3, 3800)], [0, 0.8, clap(1200)], [0.12, 0.8, clap(900)], [0.12, 1.4, strings(147, [0, 2, 3, 5], 0.06, 1.3)])],
  pick_ho: [-20, () => mix(1.9, [0, 1, gulp(208, 0.42)], [0.42, 0.6, fall(150, 41, 0.06, 0.2, 0.9)], [0.42, 1.2, choir([[0, 0], [0.05, 1], [0.7, 0.5], [1.4, 0]], [[0, 98]], 1.2)], [0.42, 0.6, gong(208, 0.4, 1.2)])],
  open: [-15, () => mix(1.9, [0, 0.8, skin(78, 0.28, 1.4)], [0, 0.8, bronze(132, 0.9, 1.7)], [0.01, 1.6, rubble(0.8, 110)], [0.01, 1.2, cut(1.3)], [0, 1, gust([[0, 1], [0.05, 0.3], [0.16, 0]], [[0, 6000], [0.16, 1200]], 0.8)], [0.12, 0.55, rough(gust([[0, 0], [0.2, 1], [0.9, 0]], [[0, 260], [0.4, 520], [0.9, 180]], 1), 90)])],
  // Đánh thường
  swing_thuy: [-24, () => mix(0.38, [0, 1.6, fin(0.27, 800, 2600)], [0.05, 0.6, splash(0.3, 9, 4200)], [0.06, 0.15, glug(rnd(170, 230), 0.14)]), 3], swing_hoa: [-24, () => mix(0.3, [0, 1.2, bristle(0.2, 5200)], [0.075, 0.55, clap(rnd(1250, 1750))]), 3], swing_ho: [-22, () => mix(0.46, [0, 1, pass(0.42, rnd(88, 104))], [0.02, 0.35, gulp(rnd(200, 240), 0.2)]), 3],
  big_thuy: [-18, () => mix(0.9, [0, 1.4, fin(0.36, 520, 1900)], [0.1, 1.2, splash(0.7, 30)], [0.1, 0.45, glug(92, 0.26)], [0.1, 0.5, sunk(294, 0.18, 0.7)])], big_hoa: [-18, () => mix(0.6, [0, 1.4, bristle(0.3, 4600)], [0.03, 0.4, clap(1700)], [0.08, 0.5, clap(1450)], [0.13, 0.9, clap(1050)], [0.13, 0.7, skin(190, 0.07, 0.4)])], big_ho: [-17, () => mix(0.9, [0, 1, pass(0.55, 72)], [0.17, 0.8, fall(130, 40, 0.04, 0.12, 0.6)], [0.17, 0.7, gong(98, 0.2, 0.7)])],
  // Trúng đòn: lõi chung cho mọi người, cộng một lớp chất liệu của người đánh
    nick_thuy: [-23, () => mix(0.24, [0, 1, slap(2300)], [0.005, 0.7, drops(0.2, 9, 700, 2800, 1.4)]), 3],
  heavy_thuy: [-9.5, () => mix(1.7, [0, 1.3, slap(1900)], [0, 0.7, blast(0.9, 3000, 1.2)], [0, 1.4, splash(1.5, 80)], [0, 0.6, glug(56, 0.4)], [0, 0.9, sunk(147, 0.4, 1.5)]), 2],
  ready_thuy: [-14, () => mix(1.5, [0, 0.9, conch(1.45, 131)], [0.02, 0.5, conch(1.4, 196)], [0, 1.8, gust([[0, 0], [0.5, 1], [1.4, 0]], [[0, 500], [0.5, 4200], [1.4, 900]], 0.7, LP)], [0, 0.6, gust([[0, 0], [0.5, 1], [1.4, 0]], [[0, 3200]], 0.7, HP)], [0, 0.6, drops(1.3, 50, 500, 2400, 0.9)])],
  nick_hoa: [-23, () => mix(0.14, [0, 1, clap(rnd(1500, 2100))], [0.022, 0.6, clap(rnd(1100, 1400))]), 3],
  heavy_hoa: [-9.5, () => mix(1, [0, 1.5, clap(900)], [0, 1.2, trung(262)], [0.035, 1.2, clap(700)], [0.035, 1.1, trung(196)], [0.08, 1.4, clap(520)], [0.08, 1.2, ring(147, [[1, 1, 0.08], [2.7, 0.5, 0.035], [5.2, 0.3, 0.014]], 0.5)], [0, 1, skin(130, 0.09, 0.5)], [0.08, 1.2, skin(88, 0.16, 0.8)], [0, 0.6, tear(0.3)]), 2],
  ready_hoa: [-14, () => mix(1.4, ...Array.from({ length: 15 }, (_, i) => [0.5 * (1 - (1 - i / 15) ** 1.7), 0.5 + i * 0.05, clap(1050)]), [0, 1.2, bristle(0.52, 4200)], [0.5, 0.9, skin(120, 0.16, 0.7)], [0.5, 1.1, clap(700)], [0.5, 1.2, strings(110, [0, 3], 0.02, 0.9)])],
  nick_ho: [-22, () => mix(0.26, [0, 1, gong(rnd(330, 420), 0.05, 0.24)], [0, 0.5, thump(150, 60, 0.02, 0.035)], [0, 1, crack(0.08)]), 3],
  heavy_ho: [-9, () => mix(2, [0, 0.8, fall(230, 34, 0.09, 0.3, 1.5)], [0, 1.2, gong(73, 0.6, 1.9)], [0, 1.2, gong(208, 0.5, 1.4)], [0, 1.7, crack(0.42)], [0, 0.6, rubble(0.6, 26)], [0.03, 0.7, choir([[0, 0], [0.05, 1], [1.2, 0]], [[0, 73], [1.2, 55]], 1.15)]), 2],
  ready_ho: [-14, () => mix(1.6, ...[73.4, 77.8, 110, 147].map((f) => [0, 0.8, choir([[0, 0], [0.46, 1], [0.53, 0]], [[0, f]], 1.35)]), [0, 1, gulp(208, 0.53)], [0.54, 0.7, fall(120, 34, 0.05, 0.12, 0.6)], [0.54, 1, gong(147, 0.4, 1)])],
  cap: [-15, () => mix(1.5, [0, 1, bronze(156, 0.7, 1.4)], [0, 0.7, skin(92, 0.2, 0.8)])],
  hit_thuy: [-14.5, () => mix(0.55, [0, 1.3, slap(3000)], [0, 1.9, splash(0.45, 16, 7000)], [0.01, 0.8, sunk(rnd(330, 370), 0.12, 0.5)]), 3], hit_hoa: [-14.5, () => mix(0.45, [0, 1.4, clap(rnd(1350, 1550))], [0, 1.1, trung(rnd(330, 380))], [0.03, 1.1, clap(rnd(850, 1000))], [0.03, 0.9, trung(rnd(215, 245))], [0.03, 1.2, skin(rnd(120, 140), 0.07, 0.4)], [0.003, 0.4, tear(0.1)]), 3], hit_ho: [-14, () => mix(0.6, [0, 1, fall(210, 46, 0.035, 0.09, 0.45)], [0, 1.6, gong(rnd(190, 220), 0.14, 0.5)], [0, 1.1, crack(0.14)], [0.12, 0.7, gulp(294, 0.2)]), 3],
  // Đi lại
  step_thuy: [-35, () => mix(0.16, [0, 1, gust([[0, 0], [0.004, 1], [0.06, 0]], [[0, 1300], [0.06, 420]], 0.8)], [0.004, 0.5, glug(rnd(240, 330), 0.07, 1.9)], [0.01, 0.4, drops(0.13, 4, 900, 2600, 1.2)]), 4],
  step_hoa: [-36, () => mix(0.12, [0, 1, trung(rnd(290, 350))], [0, 0.6, bristle(0.07, 3600)]), 4],
  step_ho: [-34, () => mix(0.22, [0, 1, thump(120, 52, 0.014, 0.035, 0.2)], [0, 0.8, gong(rnd(240, 290), 0.035, 0.2)], [0, 0.7, gust([[0, 1], [0.012, 0]], [[0, 1400]], 0.8)]), 4],
    land: [-26, () => mix(0.4, [0, 0.6, thump(190, 70, 0.018, 0.05)], [0, 1.5, gust([[0, 0], [0.003, 1], [0.1, 0]], [[0, 1500], [0.1, 300]], 0.7)], [0, 0.14, bronze(150, 0.2, 0.4)]), 2],
  jump: [-30, () => mix(0.24, [0, 1, slash(0.22, 1300, 0.5, 0.15)]), 2], flip: [-27, () => mix(0.42, [0, 1, spin(slash(0.4, 1900, 0.4, 0.3), [[0, 7], [0.4, 9]], 0.6)])],
  dash_thuy: [-22, () => mix(0.5, [0, 1, fin(0.3, 420, 1500)], [0, 1.1, splash(0.46, 18)], [0, 0.35, glug(110, 0.24)]), 2], dash_hoa: [-22, () => mix(0.42, [0, 1.6, spin(gust([[0, 0], [0.06, 1], [0.34, 0]], [[0, 900], [0.1, 3000], [0.34, 1200]], 1), [[0, 34], [0.34, 20]], 0.95)], [0, 0.5, clap(1500)], [0.03, 0.8, tear(0.12)]), 2], dash_ho: [-21, () => mix(0.42, [0, 1, gulp(294, 0.17)], [0.17, 0.5, fall(140, 46, 0.03, 0.07, 0.24)], [0, 0.9, pass(0.32, 84)], [0.17, 0.5, crack(0.1)]), 2],
  dodge: [-22, () => mix(0.7, [0, 0.4, jade(1568, 0.22, 0.6)], [0.05, 0.3, jade(2352, 0.2, 0.6)], [0, 0.9, slash(0.24, 4200, 0.1, 0.7)])], break: [-20, () => mix(0.5, [0, 0.8, cut(0.6)], [0, 0.5, chips(0.3, 16, 900, 3800, 0.012, 1.8)], [0, 0.5, glide([[0, 1], [0.22, 0]], [[0, 420], [0.22, 120]])])],
  // Hiệp đấu
  fight: [-13, () => mix(2, [0, 1, skin(66, 0.36, 1.4)], [0.005, 0.7, gong(174, 1.2, 1.9)], [0, 0.5, slash(0.4, 2600, 0.6)])], round: [-13, () => mix(2.3, [0, 1, skin(66, 0.34, 1.2)], [0.22, 0.85, skin(66, 0.34, 1.2)], [0.44, 1.1, skin(58, 0.42, 1.5)], [0.44, 0.7, gong(147, 1.5, 1.85)])],
  up: [-19, () => strings(294, [0, 2, 3, 5, 7], 0.085, 1.8)], down: [-20, () => mix(1.8, [0, 1, strings(220, [5, 4, 2, 0], 0.15, 1.7)], [0.45, 0.5, bronze(98, 0.6, 1.2)])], full: [-17, () => mix(1.6, [0, 1, strings(392, [0, 2, 3, 5, 6, 8], 0.045, 1.4)], [0.18, 0.55, gong(294, 0.9, 1.35)], [0, 0.6, gust([[0, 0], [0.24, 1], [0.6, 0]], [[0, 400], [0.24, 3800], [0.6, 900]], 1.2)])],
  win: [-13, () => mix(3, ...[0, 0.13, 0.26, 0.36, 0.45, 0.53].map((t, i) => [t, 0.4 + i * 0.09, skin(80, 0.16, 0.6)]), [0.64, 1.1, skin(62, 0.42, 1.6)], [0.64, 0.8, gong(196, 1.6, 2.3)], [0.6, 0.8, strings(294, [0, 2, 3, 5, 7, 8], 0.08, 2.1)])], lose: [-15, () => mix(2.6, [0, 1, skin(52, 0.5, 1.8)], [0, 0.6, bronze(78, 1.2, 2.4)], [0.2, 0.7, strings(196, [5, 3, 1, 0], 0.24, 2.2)])],
  clash: [-10, () => mix(2, [0, 1, blast(1.5, 6400, 1.2)], [0, 0.6, gong(208, 1.2, 1.9)], [0, 0.35, steel(1300, 0.35)], [0.02, 0.5, chips(1, 40, 1800, 7000, 0.015, 1.8)])],
  // địch gồng chiêu cuối: phải nghe ra ngay
  suck: [-21, () => gulp(233, 0.26)],
  // Thủy Tinh: nước, ngọc, đồng
  thuyz: [-16.5, () => mix(0.75, [0, 1.8, fin(0.24, 900, 3600)], [0.03, 1.2, splash(0.6, 24, 7000)], [0, 0.8, sunk(587, 0.16, 0.65)], [0.03, 0.35, glug(130, 0.2)], [0.02, 0.3, thump(210, 74, 0.02, 0.06)]), 3],
  thuyx: [-18, () => mix(1.25, [0, 1.8, spin(gust([[0, 0], [0.18, 0.7], [1, 1], [1.15, 0]], [[0, 300], [1.1, 2100]], 1, LP), [[0, 2.5], [1.15, 8]], 0.75)], [0, 0.7, song(1.15, [[0, 82], [0.6, 98], [1.15, 87]])], ...[0.02, 0.36, 0.66, 0.9].map((t, i) => [t, 0.35, glug(58 + i * 8, 0.2, 1.25)]), [0, 0.35, drops(1.12, 50, 260, 1300, 0.8)])],
  slice_whirl: [-21, () => mix(0.32, [0, 1.3, slap(rnd(1300, 2300))], [0, 0.7, splash(0.3, 9, 5200)], [0.02, 0.3, glug(rnd(130, 180), 0.13)]), 3], whirl: [-13.5, () => mix(1.4, ...[0, 0.045, 0.1, 0.17].map((t) => [t, 1.1, slap(rnd(900, 1800))]), [0, 0.6, blast(0.6, 3200)], [0.05, 1.3, splash(1.3, 70)], [0.1, 0.6, glug(66, 0.4)], [0.05, 0.7, sunk(196, 0.3, 1.2)])],
  thuyc: [-15.5, () => mix(1.05, [0, 0.8, conch(0.5, 98)], [0, 1.3, gust([[0, 0], [0.09, 1], [0.42, 0.7], [0.95, 0]], [[0, 500], [0.2, 2600], [0.95, 380]], 0.7, LP)], [0.04, 1.2, splash(0.95, 50, 5600)], [0.2, 0.9, slap(2400)], [0.2, 0.5, glug(74, 0.26)])],
  thuyv: [-16, () => mix(0.95, [0, 0.8, song(0.52, [[0, 104], [0.52, 131]])], [0, 2, gust([[0, 0], [0.44, 1], [0.52, 0]], [[0, 200], [0.5, 2600]], 0.9, LP)], [0.04, 0.4, drops(0.46, 40, 400, 1800, 0.7)], [0, 0.8, sunk(147, 0.2, 0.6)], [0, 0.6, glide([[0, 0], [0.44, 1], [0.52, 0]], [[0, 40], [0.52, 62]])])],
  slam: [-8.5, () => mix(2, [0, 1.5, slap(1500)], [0, 0.85, blast(1.1, 2800, 1.4)], [0, 1.5, splash(1.8, 130)], [0.02, 0.9, song(1.2, [[0, 262], [0.3, 147], [1.2, 73]])], [0, 0.9, sunk(110, 0.5, 1.9)], [0.05, 0.6, glug(48, 0.5)])],
  whale: [-11, () => mix(1.8, [0, 1.1, song(1.35, [[0, 165], [0.3, 262], [0.8, 247], [1.35, 185]])], [0, 0.4, song(1.35, [[0, 110], [0.3, 175], [0.8, 165], [1.35, 123]])], [0, 0.7, blast(0.7, 3000, 1)], [0, 1.4, splash(1.5, 80)], [0, 0.4, glug(60, 0.36)])],
  thuyf: [-13, () => mix(1.7, [0, 0.6, conch(1.1, 147)], [0, 1.6, splash(1.6, 60, 6800)], [0, 1.5, gust([[0, 0], [0.12, 1], [0.9, 0.7], [1.6, 0]], [[0, 900], [0.3, 3600], [1.6, 400]], 0.7, LP)], [0.05, 1.2, gust([[0, 0], [0.2, 1], [1.4, 0]], [[0, 4200], [1.4, 2600]], 0.7, HP)], [0, 0.5, thump(120, 44, 0.05, 0.25, 1.2)])],
  // Họa Sư: lông bút, mực đặc, đàn tranh, đá
  hoaz: [-14, () => mix(1, [0, 1.3, roar(0.92, [[0, 96], [0.13, 168], [0.42, 138], [0.92, 58]], 1.3)], [0.01, 1.1, tear(0.17)], ...[0, 0.035, 0.07].map((t, i) => [t, 0.5, clap(1300 - i * 180)]), [0.06, 0.6, skin(150, 0.07, 0.4)]), 2],
  hoax: [-19, () => mix(0.4, [0, 2, bristle(0.24, 3800)], [0, 1.2, clap(1100)], [0.05, 1.1, clap(800)])], lob: [-14, () => mix(0.9, ...[2, 6, 0, 7, 3, 8, 1, 5, 4, 0, 6, 2].map((n, i) => [[0, 0.018, 0.05, 0.066, 0.11, 0.128, 0.175, 0.23, 0.25, 0.33, 0.37, 0.47][i], 1.4 - i * 0.08, trung(165 * GAMUT[n])]), ...Array.from({ length: 9 }, (_, i) => [i * 0.04, 0.9 - i * 0.07, clap(rnd(600, 1300))]), [0, 0.5, tear(0.12)], [0, 1, skin(120, 0.1, 0.5)])],
  hoac: [-16.5, () => mix(0.8, ...[0, 0.15, 0.3].map((t, i) => [t, 2.2 - i * 0.4, flap(0.15, 1900)]), [0.02, 0.35, sift(crane(0.3, 520), [[0, 1900]], 0.7, LP)], [0, 1, tear(0.14)], [0, 0.8, clap(900)], [0.04, 0.9, strings(147, [1, 2, 3, 5], 0.05, 0.7)])], emerge: [-13.5, () => mix(0.95, [0, 1.8, flap(0.2, 2400)], [0, 1.1, skin(130, 0.12, 0.5)], [0, 1, clap(900)], [0.07, 0.9, clap(1100)], [0.14, 0.9, clap(800)], [0.01, 1.3, strings(147, [8, 7, 5, 3, 2, 0], 0.03, 0.9)], [0, 1.4, tear(0.2)])],
  hoav: [-17, () => mix(1.1, ...[0, 0.18, 0.35, 0.51].flatMap((t, i) => [[t, 2.6, bristle(0.17, 2600 + i * 600)], [t, 0.6, koto(147 * GAMUT[[0, 2, 3, 5][i]], 0.5)], [t, 1, clap(1000)]]), [0.72, 1.4, clap(1500)], [0.77, 1.5, clap(1100)])],
  dragon: [-13, () => mix(1.05, [0, 1.1, roar(0.8, [[0, 98], [0.14, 176], [0.42, 150], [0.8, 66]], 1.6)], ...[[0, 92], [0.14, 92], [0.35, 92], [0.49, 92], [0.63, 92], [0.7, 92]].map(([t, f]) => [t, 0.9, skin(f, 0.09, 0.4)]), ...[0.07, 0.21, 0.28, 0.42, 0.56, 0.7].map((t) => [t, 0.6, clap(1000)]), ...[0, 0.28, 0.56].map((t) => [t, 0.16, glass(0.3, 14, 0.002)]))],
  seal: [-9.5, () => mix(1.4, [0, 1.5, clap(480)], [0, 1.2, ring(208, [[1, 1, 0.09], [1.7, 0.6, 0.055], [2.7, 0.5, 0.035], [5.2, 0.3, 0.014]], 0.7)], [0, 0.9, skin(78, 0.2, 0.8)], [0.004, 1.7, tear(0.26)], [0, 0.4, blast(0.3, 3400, 0.7)], ...[0.03, 0.07, 0.12, 0.18].map((t) => [t, 0.6, clap(rnd(700, 1500))]), [0.03, 0.8, strings(98, [0], 0, 1.2)])],
  hoaf: [-12.5, () => mix(1.5, [0, 1.4, strings(110, [8, 7, 6, 5, 4, 3, 2, 1, 0], 0.028, 1.4)], [0, 2, bristle(0.6, 4800)], [0.02, 1.1, tear(0.5, 200)], [0.25, 1, skin(84, 0.24, 1)], [0.25, 0.9, clap(700)])],
  // Hố Đen: đá nặng, hút vào, kính vỡ
  hoz: [-14, () => mix(1.25, [0, 1.3, spin(mix(1.2, [0, 1.6, gong(196, 0.5, 1.2)], [0, 2, gust([[0, 0], [0.05, 1], [1.18, 0]], [[0, 1100], [1.18, 380]], 1.3)], [0, 0.5, glide([[0, 0], [0.04, 1], [1.18, 0]], [[0, 92], [1.18, 58]])]), [[0, 6], [1.2, 4.2]], 0.72)], [0, 1.1, pass(0.46, 78)], [0, 0.6, crack(0.16)])],
  hox: [-18, () => mix(3, [0, 0.8, gulp(147, 0.3)], ...[0.08, 0.6, 1.08, 1.5, 1.86, 2.16, 2.4].flatMap((t, i) => [[t, 1.1, pass(0.44, [96, 72, 110, 82, 120, 90, 104][i])], [t + 0.12, 0.24, star([698, 523, 831, 587, 932, 659, 784][i], 0.8)]]), [0.04, 0.5, murk([[0, 0], [0.2, 0.7], [2.55, 1], [2.64, 0]], [[0, 49], [2.1, 49], [2.64, 34]], [[0, 260], [2.1, 260], [2.64, 700]])], [2.2, 0.9, gulp(110, 0.44)])],
  turn: [-19, () => gulp(196, 0.42)], catch: [-18, () => mix(0.6, [0, 1.3, gong(277, 0.14, 0.5)], [0, 0.6, fall(170, 52, 0.02, 0.06, 0.3)], [0, 0.8, crack(0.1)])],
  field: [-10, () => mix(1.5, ...[0, 0.04, 0.09, 0.15, 0.23].map((t, i) => [t, 1, stone(0.6)]), [0, 1.6, crack(0.5)], [0, 0.6, fall(220, 40, 0.08, 0.16, 0.8)], [0.02, 0.9, rubble(1.2, 90)], [0, 0.8, gong(147, 0.3, 1.1)])],
  slice_field: [-21, () => mix(0.55, [0, 0.5, star([523, 698, 831][floor(rnd(0, 3))], 0.5)], [0, 1, pass(0.3, 92)]), 3],
  hoc: [-14, () => mix(1.3, [0, 1.8, gust([[0, 0.3], [0.05, 1], [0.15, 0]], [[0, 2600], [0.15, 160]], 0.8)], [0, 0.8, fall(150, 40, 0.05, 0.05, 0.2)], [0.2, 1.2, gulp(98, 0.15)], [0.34, 0.9, fall(180, 44, 0.03, 0.09, 0.4)], [0.34, 1.4, gong(98, 0.34, 0.85)], [0.34, 1.9, crack(0.5)], [0.36, 0.7, choir([[0, 0], [0.04, 1], [0.8, 0]], [[0, 110], [0.8, 73]], 1.15)])],
  hovCast: [-17, () => mix(0.86, ...[55, 82.4, 110, 165, 220].map((f, i) => [0, 1 - i * 0.1, choir([[0, 0], [0.76, 1], [0.835, 0]], [[0, f], [0.83, f * 1.06]], 0.9 + i * 0.14)]), ...[0, 0.24, 0.44, 0.6, 0.72].map((t, i) => [t, 0.6 + i * 0.1, fall(100, 42, 0.03, 0.05, 0.2)]), [0.3, 0.7, gulp(73, 0.53)])],
  hov: [-16, () => mix(1.2, [0, 1.2, gong(98, 0.4, 1.1)], [0, 0.3, star(831, 0.9)], [0, 0.8, gust([[0, 0], [0.02, 1], [0.7, 0]], [[0, 3800], [0.7, 300]], 0.8, LP)])],
  nova: [-14, () => mix(1.05, ...[73.4, 110, 147, 220].map((f, i) => [0, 1 - i * 0.1, spin(choir([[0, 0], [0.08, 0.6], [0.86, 1], [0.93, 0]], [[0, f], [0.93, f * 1.12]], 1 + i * 0.12), [[0, 2.2 + i * 0.3], [0.93, 9 + i]], 0.85)]), [0, 1, rough(gust([[0, 0], [0.86, 1], [0.92, 0]], [[0, 260], [0.92, 2600]], 0.9, LP), 60, 0.7)])],
  burst: [-8.5, () => mix(2.6, [0, 1.3, fall(320, 24, 0.24, 0.5, 2.2)], [0, 1.1, blast(1.4, 7200, 1.4)], [0, 1.8, gong(55, 1, 2.5)], ...[110, 165, 220].map((f) => [0.02, 0.8, choir([[0, 0], [0.05, 1], [0.6, 0.6], [2, 0]], [[0, f], [2, f * 0.7]], 1.25)]), [0.03, 0.8, rubble(1.6, 70)], [0.05, 0.16, glass(2.2, 14, 0.02)])],
  hof: [-13, () => mix(1.8, [0, 0.7, fall(140, 40, 0.12, 0.26, 1.1)], ...[73.4, 77.8, 110, 147].map((f, i) => [0, 0.9, choir([[0, 0], [0.12, 1], [1.1, 0.7], [1.65, 0]], [[0, f * 1.12], [0.3, f], [1.65, f * 0.8]], 1.1)]), [0, 1.2, gong(73, 0.7, 1.7)], [0, 0.8, gust([[0, 0], [0.1, 1], [1.6, 0]], [[0, 1800], [1.6, 160]], 0.8, LP)])],
  // Cutscene Dâng Nước
  trong: [-13, () => skin(62, 0.4, 1.3)],
  crest: [-12, () => mix(1.9, [0.55, 0.45, song(0.9, [[0, 190], [0.4, 460], [0.9, 210]])], [0, 1.4, rough(gust([[0, 0], [0.75, 0.3], [1.22, 0.8], [1.42, 1], [1.5, 0.12], [1.8, 0]], [[0, 130], [0.75, 480], [1.44, 3400], [1.52, 150], [1.8, 120]], 0.7, LP), 70, 0.4)], [0.35, 0.6, gust([[0, 0], [1.05, 1], [1.13, 0]], [[0, 1800], [1.05, 4800]], 0.7, HP)], [0, 0.9, glide([[0, 0], [1.4, 1], [1.7, 0]], [[0, 34], [1.45, 70], [1.7, 40]])], [0.5, 0.5, drops(0.95, 80, 240, 1600, 0.6)])],
  deep: [-21, () => mix(1.9, [0, 1, gust([[0, 0], [0.1, 1], [1.7, 0.8], [1.85, 0]], [[0, 210], [1.8, 110]], 0.8, LP)], [0.1, 0.5, drops(1.6, 30, 120, 420, 1)], [0, 0.5, glide([[0, 0], [0.15, 1], [1.85, 0]], [[0, 46], [1.8, 34]])])],
  school: [-20, () => mix(1, [0, 1, spin(gust([[0, 0], [0.45, 1], [0.7, 0.8], [0.78, 0.2], [0.9, 0]], [[0, 700], [0.6, 1900], [0.72, 3200], [0.9, 600]], 0.9), [[0, 7], [0.7, 19]], 0.75)], [0.1, 0.4, drops(0.7, 40, 500, 2200, 0.8)])], eye: [-16, () => mix(0.7, [0, 1, roar(0.62, [[0, 46], [0.62, 38]], 1.7)], [0, 0.6, drive(thump(80, 40, 0.1, 0.2, 0.7), 2)])],
  jaw: [-13, () => mix(0.36, [0, 1, flip(roar(0.34, [[0, 150], [0.34, 58]], 1.1))], [0, 0.5, suck(0.34, 1800)])], bite: [-8.5, () => mix(1.5, [0, 1.2, cut(1.6)], [0, 1, blast(1.2, 5200, 1.4)], [0, 0.7, skin(54, 0.42, 1.4)], [0, 0.4, bronze(88, 1, 1.4)])], gold: [-18, () => mix(1.6, [0, 1, chips(1.4, 50, 1700, 6400, 0.09, 1.2)], [0, 0.7, gust([[0, 0], [0.05, 1], [1.3, 0]], [[0, 3000], [1.3, 280]], 0.6, LP)], [0, 0.4, drops(1.4, 40, 380, 1900, 1.2)])],
  // Cutscene Nhất Bút
  inkup: [-14, () => mix(0.86, [0, 1, spin(gust([[0, 0], [0.5, 0.8], [0.8, 1], [0.84, 0]], [[0, 260], [0.8, 4600]], 1), [[0, 3], [0.84, 11]], 0.5)], [0, 0.8, ink(0.8, 34)], ...Array.from({ length: 12 }, (_, i) => [0.8 * (1 - (1 - i / 12) ** 1.6), 0.5 + i * 0.05, clap(900 + i * 60)]), [0.1, 1.2, strings(147, [0, 1, 2, 3, 4, 5, 6, 7, 8], 0.075, 0.76)])], dive: [-13, () => mix(0.3, [0, 1.2, gust([[0, 0.1], [0.22, 1], [0.25, 0]], [[0, 4600], [0.25, 240]], 1)], [0, 1, glide([[0, 0.1], [0.22, 1], [0.25, 0]], [[0, 420], [0.25, 52]])])],
  swoop: [-14, () => mix(0.3, [0, 1.6, flap(0.27, 3200)], [0, 1, flip(tear(0.25))])],
  nib: [-9.5, () => mix(0.5, [0, 1.2, blast(0.5, 3400, 1.4)], [0, 1, ink(0.3, 18)], [0, 0.6, bristle(0.2)])], stroke: [-10.5, () => mix(0.32, [0, 1.5, slash(0.3, 4200, 1.2, 0.9)], [0, 1.4, bristle(0.3, 5200)], [0.1, 0.8, cut(1.2)])], rip: [-13, () => mix(0.66, [0, 1.4, tear(0.58, 500)], [0, 0.8, clap(700)], [0, 0.5, blast(0.4, 2200)])],
  // Cutscene Chân Trời Sự Kiện
  muffle: [-13, () => mix(0.8, [0, 1, gust([[0, 0], [0.04, 1], [0.7, 0.1], [0.75, 0]], [[0, 6200], [0.7, 60]], 0.8, LP)], [0, 1, skin(64, 0.3, 0.75)], [0.22, 0.5, sift(skin(64, 0.3, 0.5), [[0, 420]], 0.7, LP)], [0.44, 0.4, sift(skin(64, 0.3, 0.3), [[0, 160]], 0.7, LP)])],
  dread: [-13, () => mix(1.7, [0, 0.9, glide([[0, 0], [0.8, 0.5], [1.6, 1], [1.62, 0]], [[0, 32], [1.6, 50]])], ...[73.4, 77.8, 110, 147, 156].map((f, i) => [0, 0.9, choir([[0, 0], [0.9, 0.5], [1.58, 1], [1.62, 0]], [[0, f], [1.62, f * 1.12]], 1 + i * 0.08)]), [0.7, 0.8, gust([[0, 0], [0.5, 0.2], [0.9, 1], [0.92, 0]], [[0, 220], [0.9, 6000]], 2)], [0.7, 1, gulp(65, 0.92)])],
  blow: [-8, () => mix(2.6, [0, 1.3, fall(340, 22, 0.24, 0.55, 2.2)], [0, 1.1, blast(1.9, 9000, 1.5)], [0, 1.8, gong(49, 1.1, 2.5)], ...[98, 147, 196].map((f) => [0.02, 0.8, choir([[0, 0], [0.05, 1], [0.7, 0.6], [2.2, 0]], [[0, f], [2.2, f * 0.7]], 1.3)]), [0.04, 0.16, glass(1.9, 18, 0.03)], [0.05, 0.6, rubble(1.5, 60)])],
};

// Độ to gần với tai nghe: bớt phần quá trầm, lấy đoạn 60 ms to nhất
export function loud(x) { let l = 0, h = 0, e = 0, top = 0; const n = floor(SR * 0.06), c = 1 - exp((-TAU * 210) / SR), q = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { l += (x[i] - l) * c; h = x[i] - 0.88 * l; q[i] = h * h; e += q[i] - (i >= n ? q[i - n] : 0); if (e > top) top = e; } return 10 * Math.log10(top / n + 1e-12); }
function finish(x, db) { // về đúng độ to, chặn đỉnh cho khỏi vỡ tiếng, vuốt đuôi về không
  const g = 10 ** ((db - loud(x)) / 20), n = x.length, tail = min(n, floor(SR * 0.03)); let dc = 0, last = 0;
  for (let i = 0; i < n; i++) { const v = x[i] * g; dc = 0.9985 * (dc + v - last); last = v; const a = abs(dc); x[i] = a < 0.7 ? dc : (dc < 0 ? -1 : 1) * (0.7 + 0.28 * tanh((a - 0.7) / 0.28)); if (i > n - tail) x[i] *= (n - i) / tail; } return x;
}
export function render(name) { const [db, make, n = 1] = RECIPES[name]; seed = [...name].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7); return Array.from({ length: n }, () => finish(make(), db)); }
// Vang của sân trống giữa núi: vài tiếng dội sớm rồi một đuôi dài, phần cao tắt trước
export function hall(sec = 1.5) { seed = 99; return [0, 1].map(() => { const d = A(sec); let l = 0; for (let i = floor(0.014 * SR); i < d.length; i++) { const t = i / SR; l += (rnd(-1, 1) - l) * (0.12 + 0.6 * exp(-t * 3.4)); d[i] = l * exp(-t * 4.4) * 0.5; } for (let i = 0; i < 9; i++) d[floor(rnd(0.012, 0.11) * SR)] += rnd(-0.7, 0.7); let e = 0; for (const v of d) e += v * v; return d.map((v) => v / sqrt(e)); }); }

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) { postMessage(['hall', hall()]); for (const name in RECIPES) { const list = render(name); postMessage([name, list], list.map((x) => x.buffer)); } close(); }
