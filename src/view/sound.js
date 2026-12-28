import { CUT } from './cutkit.js';

// Mọi tiếng đều tổng hợp tại chỗ, không có file âm thanh
let ctx, out, noise;
export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8;
    const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}
let muted = false;
export const toggle = () => { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.8; return muted; };
export const quiet = () => muted;
export const hush = (on) => { if (ctx) on ? ctx.suspend() : ctx.resume(); };
const env = (t, pts) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); pts.forEach(([dt, v]) => g.gain.linearRampToValueAtTime(v, t + dt)); g.connect(out); return g; };
function tone(t, f0, f1, dur, vol, type = 'sine') { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(env(t, [[0.005, vol], [dur, 0.0001]])); o.start(t); o.stop(t + dur + 0.05); }
// Tiếng to dần rồi đứt phựt
function rise(t, f0, f1, dur, vol, type = 'sine') { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(env(t, [[dur * 0.5, vol * 0.25], [dur, vol], [dur + 0.02, 0.0001]])); o.start(t); o.stop(t + dur + 0.05); }
function hiss(t, pts, f, q, type = 'lowpass') { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q; f.forEach(([dt, v], i) => (i ? b.frequency.exponentialRampToValueAtTime(v, t + dt) : b.frequency.setValueAtTime(v, t))); s.connect(b).connect(env(t, pts)); s.start(t); s.stop(t + pts.at(-1)[0] + 0.05); }
function drum(t, v) { tone(t, 150, 52, 0.55, v); [311, 467, 702, 1043].forEach((f, i) => tone(t, f, f * 0.995, 0.5 - i * 0.07, v * 0.13 / (i + 1), 'triangle')); hiss(t, [[0.002, v * 0.4], [0.06, 0.0001]], [[0, 2600]], 0.7, 'bandpass'); }
const splash = (t, v, d = 0.4) => hiss(t, [[0.02, v], [d, 0.0001]], [[0, 3200], [d, 400]], 0.6);
const brush = (t, v, d = 0.22) => hiss(t, [[0.03, v], [d, 0.0001]], [[0, 900], [d, 5200]], 1.2, 'bandpass');
const boom = (t, v) => { tone(t, 90, 30, 0.7, v); hiss(t, [[0.004, v * 0.6], [0.5, 0.0001]], [[0, 1400], [0.5, 120]], 0.6); };
// Tiếng chém: gió rít lên rồi hụt xuống, thép ngân, và cú nện trầm ở dưới
const whoosh = (t, v, d = 0.2, top = 3600) => hiss(t, [[d * 0.35, v], [d, 0.0001]], [[0, 300], [d * 0.4, top], [d, 500]], 1.1, 'bandpass');
const steel = (t, v, f = 2600) => [1, 1.51, 2.27].forEach((k, i) => tone(t, f * k, f * k * 0.86, 0.22 - i * 0.05, v / (i + 1), 'triangle'));
const thud = (t, v, f = 170) => { tone(t, f, 38, 0.2, v); hiss(t, [[0.002, v * 0.9], [0.045, 0.0001]], [[0, 3000], [0.045, 700]], 0.6); };
const SFX = {
  thuyz: (t) => { whoosh(t, 0.55, 0.22, 4200); splash(t, 0.26, 0.24); steel(t + 0.02, 0.035, 3100); }, thuyx: (t) => { splash(t, 0.3, 0.9); tone(t, 90, 220, 0.8, 0.12); }, thuyc: (t) => { whoosh(t, 0.6, 0.45, 2600); splash(t, 0.45, 0.55); }, thuyv: (t) => { thud(t, 0.6); tone(t, 50, 95, 0.5, 0.45); }, thuyf: (t) => { splash(t, 0.6, 0.9); drum(t, 0.5); },
  hoaz: (t) => { whoosh(t, 0.75, 0.24, 2800); brush(t, 0.4, 0.26); thud(t + 0.02, 0.2, 110); }, hoax: (t) => { whoosh(t, 0.35, 0.18); brush(t, 0.22, 0.15); }, hoac: (t) => { brush(t, 0.3, 0.3); tone(t, 260, 90, 0.25, 0.12); }, hoav: (t) => { whoosh(t, 0.4, 0.3, 2000); tone(t, 1300, 200, 0.7, 0.1, 'triangle'); }, hoaf: (t) => { brush(t, 0.9, 0.35); drum(t, 0.5); },
  hoz: (t) => { whoosh(t, 0.9, 0.34, 1900); thud(t + 0.03, 0.75, 130); tone(t, 95, 40, 0.6, 0.5); steel(t + 0.03, 0.05, 1500); hiss(t, [[0.05, 0.3], [0.8, 0.0001]], [[0, 900], [0.8, 160]], 1); }, hox: (t) => tone(t, 48, 70, 1.4, 0.35), hoc: (t) => { whoosh(t, 0.6, 0.2, 5200); steel(t, 0.06, 3400); tone(t, 900, 90, 0.16, 0.22); tone(t + 0.1, 90, 520, 0.2, 0.14); }, hov: (t) => boom(t, 1), hof: (t) => { tone(t, 60, 34, 1.2, 0.6); drum(t, 0.5); },
  hovCast: (t) => { tone(t, 60, 420, 0.8, 0.14, 'sawtooth'); hiss(t, [[0.75, 0.3], [0.82, 0.0001]], [[0, 200], [0.8, 3000]], 2, 'bandpass'); },
  serpent: (t) => { splash(t, 0.8, 0.8); tone(t, 130, 45, 0.8, 0.5, 'sawtooth'); boom(t, 0.5); }, seal: (t) => { boom(t, 1); drum(t, 0.6); }, whirl: (t) => splash(t, 0.45, 0.4), lob: (t) => splash(t, 0.2, 0.18), emerge: (t) => { splash(t, 0.35, 0.3); brush(t, 0.25); },
  swing: (t) => whoosh(t, 0.42, 0.17, 3200 + Math.random() * 900), swingBig: (t) => { whoosh(t, 0.75, 0.3, 2300); thud(t + 0.05, 0.4, 110); }, slice: (t) => { whoosh(t, 0.35, 0.13, 5200); steel(t, 0.02, 3800); },
  nick: (t) => { whoosh(t, 0.25, 0.08, 5000); thud(t, 0.22, 220); }, hit: (t) => { thud(t, 0.75); steel(t, 0.05, 2300 + Math.random() * 500); whoosh(t, 0.35, 0.12, 5600); }, heavy: (t) => { thud(t, 1); drum(t, 0.8); boom(t, 0.75); steel(t, 0.09, 1700); whoosh(t + 0.02, 0.6, 0.35, 4200); }, cap: (t) => drum(t, 0.9),
  dash: (t) => brush(t, 0.18, 0.18), jump: (t) => brush(t, 0.07, 0.1), dodge: (t) => tone(t, 1500, 2300, 0.14, 0.08), fight: (t) => drum(t, 1), round: (t) => { drum(t, 1); drum(t + 0.22, 0.8); }, clash: (t) => { drum(t, 1.2); boom(t, 0.8); }, ready: (t) => { tone(t, 660, 990, 0.35, 0.1, 'triangle'); },
};
export function play(name, vol = 1) { if (!ctx || !SFX[name] || vol < 0.05) return; const main = out; out = ctx.createGain(); out.gain.value = vol; out.connect(main); const g = out; SFX[name](ctx.currentTime + 0.005); out = main; setTimeout(() => g.disconnect(), 3000); }

// Nhất Bút: mực rít lên trời, cây bút khổng lồ gầm xuống, một nhát xé ngang, im hẳn, giấy rách, rồi ấn giáng
function playBrush() {
  if (!ctx) return; const t = ctx.currentTime + 0.02; drum(t, 0.8); hiss(t, [[0.45, 0.5], [0.8, 0.0001]], [[0, 260], [0.6, 4600]], 0.9, 'bandpass'); rise(t + 0.2, 38, 64, 0.64, 0.3);
  hiss(t + 0.8, [[0.26, 0.8], [0.29, 0.0001]], [[0, 3800], [0.28, 240]], 0.8, 'bandpass'); tone(t + 0.84, 260, 46, 0.26, 0.4); boom(t + 1.09, 0.9); splash(t + 1.09, 0.45, 0.14);
  whoosh(t + 1.27, 1.1, 0.26, 5600); brush(t + 1.28, 0.8, 0.24); steel(t + 1.32, 0.08, 1900); thud(t + 1.36, 0.7, 120);
  for (let i = 0; i < 26; i++) hiss(t + 1.95 + i * 0.015 + Math.random() * 0.02, [[0.002, 0.2 + Math.random() * 0.35], [0.02, 0.0001]], [[0, 1800 + Math.random() * 4200]], 1.5, 'bandpass');
  hiss(t + 1.95, [[0.08, 0.5], [0.5, 0.0001]], [[0, 900], [0.3, 3600], [0.5, 500]], 0.8, 'bandpass'); boom(t + 1.98, 0.6); hiss(t + 2.3, [[0.27, 0.6], [0.3, 0.0001]], [[0, 2600], [0.29, 200]], 0.8, 'bandpass');
  boom(t + CUT.out, 1); drum(t + CUT.out + 0.03, 0.8); thud(t + CUT.out, 0.4, 80); splash(t + CUT.out + 0.06, 0.4, 0.8); [311, 467, 702].forEach((f, i) => tone(t + CUT.out + 0.05, f, f * 0.99, 1 - i * 0.15, 0.09 / (i + 1), 'triangle'));
}
// Chân Trời Sự Kiện: tiếng nghẹt dần rồi tắt, còn một hơi trầm; sợi kéo căng rít lên, đứt, tối; rồi mọi tiếng ập về
function playHorizon() {
  if (!ctx) return; const t = ctx.currentTime + 0.02; [0.9, 0.5, 0.22].forEach((v, i) => drum(t + i * 0.22, v)); hiss(t, [[0.05, 0.55], [0.7, 0.0001]], [[0, 5200], [0.7, 60]], 0.7);
  rise(t + 0.8, 34, 48, 1.6, 0.35); rise(t + 1.5, 55, 520, 0.9, 0.22, 'sawtooth'); rise(t + 1.6, 160, 2300, 0.8, 0.16); hiss(t + 1.5, [[0.4, 0.12], [0.88, 0.7], [0.9, 0.0001]], [[0, 90], [0.88, 3800]], 1.6, 'bandpass');
  boom(t + CUT.out, 1); drum(t + CUT.out + 0.03, 0.7); thud(t + CUT.out, 0.4, 90); hiss(t + CUT.out, [[0.01, 0.7], [1.1, 0.0001]], [[0, 5200], [1.1, 130]], 0.5); for (let i = 0; i < 14; i++) tone(t + CUT.out + 0.05 + i * 0.05, 1300 + Math.random() * 2600, 900, 0.5, 0.04);
}
function playFlood(rate = 1) {
  if (!ctx) return; const t0 = ctx.currentTime + 0.02, at = (s) => t0 + s / rate, k = 1 / rate;
  drum(at(0), 0.8); drum(at(0.2), 0.8); drum(at(0.4), 1);
  hiss(at(0.5), [[0.5 * k, 0.35], [0.9 * k, 1.1], [1.0 * k, 0.05], [1.2 * k, 0.0001]], [[0, 140], [0.95 * k, 2400], [1.05 * k, 160]], 0.6);
  tone(at(0.6), 38, 62, 0.95 * k, 0.8, 'sine');
  tone(at(1.68), 58, 34, 0.5 * k, 0.9); tone(at(1.9), 46, 30, 0.4 * k, 0.7);
  hiss(at(CUT.jaw), [[0.3 * k, 0.25], [0.35 * k, 0.0001]], [[0, 90], [0.33 * k, 420]], 2);
  drum(at(CUT.slam), 1.3); hiss(at(CUT.slam), [[0.004, 0.9], [0.16, 0.0001]], [[0, 3600]], 0.5);
  for (let i = 0; i < 16; i++) tone(at(CUT.out) + i * 0.045 + Math.random() * 0.03, 1700 + Math.random() * 3200, 1500, 0.5, 0.05);
  hiss(at(CUT.out), [[0.05, 0.5], [0.9 * k, 0.0001]], [[0, 2600], [0.9 * k, 300]], 0.5);
}
export const CUTS = { thuy: playFlood, hoa: playBrush, ho: playHorizon };
