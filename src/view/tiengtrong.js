// Tiếng gõ trống ở màn hình tải. Kho tiếng thật (synth.js) còn chưa về, nên tự dựng bằng vài nốt dao động cho nhẹ. Trình duyệt chỉ cho kêu sau khi người chơi chạm hay bấm phím
let ctx, out, hiss;
const env = (t, v, sec) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + sec); g.connect(out); return g; };
const tone = (t, f0, f1, v, sec, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(sec, 0.09)); o.connect(env(t, v, sec)); o.start(t); o.stop(t + sec); };
const rasp = (t, f, q, v, sec, at = 0) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t, v, sec)); s.start(t, at); s.stop(t + sec); };
function make() {
  if (ctx) return true; const A = globalThis.AudioContext; if (!A) return false;
  try { ctx = new A({ latencyHint: 'interactive' }); } catch { return false; }
  const press = ctx.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 6; press.connect(ctx.destination); out = ctx.createGain(); out.gain.value = 0.3; out.connect(press); // bộ nén tự bù thêm chừng 8 dB nên để nhỏ
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true;
}
export const drum = {
  wake() { if (make() && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); },
  // rim: gõ vào vành thì "cắc", vào lòng thì "tùng". d: 0 ở tâm tới 1 ở mép, càng ra ngoài càng cao
  beat(rim, d) {
    if (!make() || ctx.state === 'closed') return; const t = ctx.currentTime + 0.002, k = (1 + d * 0.35) * (0.98 + Math.random() * 0.04);
    if (rim) { tone(t, 1180 * k, 1010 * k, 0.34, 0.07, 'triangle'); tone(t, 1790 * k, 1720 * k, 0.16, 0.05); rasp(t, 3200, 1.2, 0.3, 0.04, Math.random() * 0.8); return; }
    tone(t, 210 * k, 92 * k, 0.95, 0.5); tone(t, 330 * k, 158 * k, 0.42, 0.26, 'triangle'); rasp(t, 900, 0.8, 0.5, 0.05, Math.random() * 0.8); // da trống: loa điện thoại không kêu nổi tiếng quá trầm nên có thêm bồi âm
    for (const [m, v, s] of [[2.76, 0.07, 0.9], [5.4, 0.035, 0.6]]) tone(t, 196 * m * k, 195 * m * k, v, s); // đồng ngân
  },
  // Chỉ kêu nếu người chơi đã gõ, tức là trình duyệt đã cho kêu. Kêu xong thì trả loa cho game
  smash() {
    if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.01; tone(t, 170, 46, 1, 0.9); tone(t, 260, 90, 0.5, 0.5, 'triangle'); rasp(t, 700, 0.5, 0.8, 0.5);
    for (let i = 0; i < 9; i++) { const u = t + 0.05 + Math.random() * 0.5; rasp(u, 1800 + Math.random() * 3500, 5, 0.22, 0.07, Math.random() * 0.8); tone(u, 600 + Math.random() * 1500, 580, 0.05, 0.25); }
    setTimeout(() => ctx.close().catch(() => {}), 1800);
  },
};
