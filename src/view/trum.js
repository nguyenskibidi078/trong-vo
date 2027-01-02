// Hang trùm: mọi phần nhìn thấy và nghe thấy của Chằn Tinh trong chế độ đấu trùm. main.js chỉ gọi vào đây, luật nằm ở sim/trum.js
import * as THREE from 'three';
import { TICK } from '../sim/data.js';
import { BOSS, MOVES, boss, nearest, parts } from '../sim/trum.js';
import { OPT, U } from './glsl.js';
import { inflate, texture, unpack } from './flesh.js';
import { image, pull } from './assets.js';
import { BIG, chanTinh } from './heroes.js';
import { compose, createFlow, solve } from './moves.js';
import { createTran } from './tran.js';
import { createMarks } from './san-trum.js';
import { sweep } from './quet.js';
import { den, song, toi, van } from './luc.js';
import { DUST, FIRE, STEAM, V } from './chung.js';
import { LITE } from './prefs.js';

const PI = Math.PI, DT = 1 / TICK, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
const CLIP = { bo: ['chBo'], quet: ['chQuet', 'chQuetL'], giam: ['chGiam'], lien: ['chBo', 'chQuetL', 'chBo'] }, DOC = V(0.42, 0.72, 0.10), HOT = [2.6, 1.05, 0.22], DOCH = [0.9, 2.2, 0.25]; // DOC: màu khói độc, HOT: lửa đồng, DOCH: ánh nọc

// Đòn của luật đang ở nhịp nào thì dáng ở đúng chỗ ấy, nên máy quay chậm, mạng trễ hay tua lại thì chùy vẫn giáng đúng lúc trúng
export function clip(f, t) {
  t = Math.max(0, t); // vẽ giữa hai nhịp thì nhịp đầu của đòn có lúc âm
  const A = f.act; if (f.fall) { const u = (BOSS.poise.fall - f.fall) / BOSS.poise.fall, q = BOSS.poise.fall - f.fall; return { key: 'chGuc', sw: q < 14 ? (q / 14) * 0.06 + 1e-4 : f.fall < 20 ? mix(0.92, 1, 1 - f.fall / 20) : mix(0.06, 0.9, u), a: f.fall < 20 ? f.fall / 20 : 1 }; }
  if (!A) return null; const X = MOVES[A.key], at = (q) => Math.round(q.at * A.slow);
  if (CLIP[A.key]) { let j = X.beats.findIndex((q) => t < at(q)); const last = j < 0; if (last) j = X.beats.length - 1; const T = at(X.beats[j]), prev = j ? at(X.beats[j - 1]) : 0, key = CLIP[A.key][j]; if (last) { const u = (t - T) / Math.max(20, X.rest * 0.62 + 14); return { key, sw: clamp(u * 0.9 + 0.1, 0.1, 1), a: 1 - ss(0.72, 1, u) }; }
    const gap = T - prev, q = t - prev; if (j && q < gap * 0.34) return { key: CLIP[A.key][j - 1], sw: 0.1 + 0.42 * (q / (gap * 0.34)), a: 1 }; const u = j ? (q - gap * 0.34) / (gap * 0.66) : q / gap; return u > 0.93 ? { key, sw: ((u - 0.93) / 0.07) * 0.1 + 1e-4, a: 1 } : { key, wu: clamp(u * 1.35), sw: 0, h: (q * DT), a: 1 }; } // chùy bắt đầu vung trước lúc trúng một nhúm nhịp
  if (A.key === 'nhay') { const wind = Math.round(X.wind * A.slow); if (t <= wind) return { key: 'chNhay', wu: clamp((t / wind) * 1.3), sw: 0, h: t * DT, a: 1 }; const u = (t - wind) / ((A.land ?? wind + 48) - wind); return u < 1 ? { key: 'chNhay', sw: mix(0.06, 0.56, u), a: 1 } : { key: 'chNhay', sw: clamp(0.56 + ((t - A.land) / X.rest) * 0.44), a: 1 - ss(0.6, 1, (t - A.land) / X.rest) }; }
  if (A.key === 'huc') { const w = A.wind ?? 51; if (A.stop) { const q = Math.max(0, t - A.stop); return { key: 'chGuc', sw: q < 10 ? (q / 10) * 0.06 + 1e-4 : mix(0.06, 1, q / X.daze), a: 1 - ss(0.75, 1, q / X.daze) }; } return t <= w ? { key: 'chHuc', wu: clamp((t / w) * 1.3), sw: 0, h: t * DT, a: 1 } : { key: 'chHuc', sw: clamp((t - w) / 90, 1e-3, 0.95), a: 1, run: 1 }; }
  if (A.key === 'phun') { const w = A.wind ?? 42; return t <= w ? { key: 'chPhun', wu: clamp((t / w) * 1.3), sw: 0, h: t * DT, a: 1 } : { key: 'chPhun', sw: clamp((t - w) / (X.life + 16), 1e-3, 1), a: 1 - ss(X.life, X.life + 24, t - w) }; }
  if (A.key === 'gam') return t < X.blow - 6 ? { key: 'chGam', wu: clamp(t / 26), sw: 0, h: t * DT, a: 1 } : { key: 'chGam', sw: clamp(0.06 + ((t - X.blow + 6) / (X.time - X.blow)) * 0.9, 1e-3, 1), a: 1 - ss(0.9, 1, t / X.time) };
  if (A.key === 'hoa') return t < 44 ? { key: 'chGuc', sw: mix(1e-3, 0.5, t / 44), a: 1 } : { key: 'chGam', wu: 1, sw: clamp(0.02 + ((t - 44) / 90) * 0.6, 1e-3, 0.66), a: 1 };
  return null;
}

export function createLair({ scene, fx, stage, shade, sound, cam, hud }) {
  let man = null, tran = null, going = null, M = null, pain = 0, trail = null, gone = 0, t0 = 0, mode = null, seen = '', drip = 0; const marks = createMarks(scene), a = V(), b3 = V(), c3 = V(), from = V(), see = V();
  const art = () => fx.art(), K = fx.KIND;
  // ---------- Tải ----------
  async function fetchOne(n) { const [raw, color, bump, stuff] = await Promise.all([pull(`trum/${n}.bin`), image(`trum/${n}-mau.webp`), image(`trum/${n}-noi.webp`, LITE ? 512 : 0), image(`trum/${n}-chat.webp`)]); return [unpack(await inflate(raw)), { color: texture(color, true), bump: texture(bump), stuff: texture(stuff) }]; }
  const load = () => (going ??= (async () => {
    const [A, B] = await Promise.all([fetchOne('chan'), fetchOne('tran')]); man = chanTinh(...A); man.root.scale.setScalar(BIG); man.root.userData.shade = { half: 5.2 }; man.root.position.y = -99; tran = createTran(...B); scene.add(man.root, tran.root); // dựng chìm dưới sân cho máy vẽ thử, kẻo lộ ở màn chính
    const pack = stage.pack(marks.warm()); await stage.compile(scene); await stage.compile(pack); await stage.taste(pack); shade.draw([man.root, tran.root]); await new Promise((ok) => setTimeout(ok, 120)); man.root.visible = tran.root.visible = false; return true;
  })().catch((e) => { going = null; throw e; }));
  const reset = () => { man.root.scale.setScalar(BIG); M = { fig: man, walk: 0, run: 0, flow: createFlow(), px: 0, py: 0, pz: 0, ox: 0, oy: 0, oz: 0, face: null, clip: '', hurt: 0, g: null }; pain = gone = t0 = drip = 0; mode = null; seen = ''; trail?.hide(); marks.clear(); man.rig?.reset(); return M; };

  // ---------- Hình ----------
  function animate(f, back, dt, now, freeze) {
    const k = Math.hypot(f.x - M.px, f.z - M.pz) > 4 ? 0 : back, x = f.x + (M.px - f.x) * k + M.ox, y = f.y + (M.py - f.y) * k + M.oy, z = f.z + (M.pz - f.z) * k + M.oz, q = Math.exp(-dt * 14); M.ox *= q; M.oy *= q; M.oz *= q; pain *= Math.exp(-dt * 9);
    const A = f.act, t = A ? A.t - back : 0, sunk = A?.key === 'hoa' ? ss(70, MOVES.hoa.sink, t) : 0, snake = f.snake && !(A?.key === 'hoa'); man.root.visible = !snake && sunk < 1 && !gone; tran.root.visible = snake && gone < 1;
    if (snake) { tran.update(f, back, dt, now, pain); trail?.hide(); M.fig = tran; return; }
    M.fig = man; const r = man.root, v = Math.hypot(f.vx, f.vz), run = A?.key === 'huc' && A.t > (A.wind ?? 1e9) && !A.stop ? 1 : clamp(v / 5) * 0.75, goal = A || f.fall ? 0 : run, want = f.yaw + PI; M.run += ((A?.key === 'huc' && run ? 1 : goal) - M.run) * (1 - Math.exp(-dt * 9)); M.face ??= want; let d = want - M.face; d = Math.atan2(Math.sin(d), Math.cos(d)); M.face += d * (1 - Math.exp(-dt * 14));
    const step = Math.floor(M.walk / PI); M.walk += dt * (A?.key === 'huc' ? MOVES.huc.speed : v) * 1.15; if (M.run > 0.2 && Math.floor(M.walk / PI) !== step) { sound('ch_buoc', x, z, 0.5 + 0.5 * M.run); M.jolt = 0.22 + 0.25 * M.run; art()?.puff(2, DUST, { at: [x, 0.3, z], box: 1.1, speed: [0.5, 2], size: [0.8, 1.6], life: [0.4, 0.8] }); }
    r.position.set(x, y - 7 * sunk, z); if ((freeze || sunk > 0) && !OPT.calm) { const w = freeze ? 0.05 : 0.07; r.position.x += Math.sin(now * 180) * w; r.position.z += Math.cos(now * 163) * w; } r.rotation.set(0, M.face, 0);
    const C = clip(f, t), name = C ? C.key + (C.sw > 0 ? '+' : '') : ''; if (name !== M.clip) { M.flow.cut(C?.sw > 0 ? 30 : 11); M.clip = name; M.gt = 0; } M.gt = (M.gt ?? 0) + dt; M.g = C && C.sw > 0 && /Bo|Quet/.test(C.key) ? { go: true, t: M.gt } : null;
    const p = { walk: M.walk, run: C && !C.run ? 0 : M.run, dir: [0, 1], air: 0, vy: 0, act: C, hurt: pain * 0.25, limp: 0, guard: null }; solve(man, M.flow.step(compose(man, p, now), dt));
    const G = man.jade?.uniforms.uGlow; if (G) G.value += ((f.stage > 1 ? 0.5 : 0) + (A?.key === 'gam' || sunk > 0 || A?.key === 'hoa' ? 1 : 0) + pain * 0.6 - G.value) * (1 - Math.exp(-dt * 6)); trail = sweep(trail, M, 'chan', false, dt, scene);
  }
  // Những thứ tuôn ra liên tục: nọc độc, bụi lúc húc, khí độc trên vũng
  function stream(m, f, dt) {
    const A = f.act, G = art(); if (dt <= 0) return; drip += dt; const fx_ = -Math.sin(f.yaw), fz = -Math.cos(f.yaw); for (const q of m.f) if (q.film) fx.emit(3, K.GOLD, { at: [q.x, 0.3, q.z], box: 0.7, v: [0, 3.2, 0], speed: [0.2, 0.8], life: [0.5, 1], size: [0.05, 0.16], g: -2 }); // đồng đội đang xem phim chiêu cuối của họ: cột vàng bốc quanh người const fx_ = -Math.sin(f.yaw), fz = -Math.cos(f.yaw);
    if (A?.key === 'phun' && !f.fall) { const w = A.wind ?? 1e9, out = A.t > w && A.t < w + MOVES.phun.life; if (f.snake) a.copy(tran.mouth); else man.head.getWorldPosition(a).add(b3.set(fx_ * 0.9, -0.2, fz * 0.9)); const R = MOVES.phun.range; if (out) { b3.set(f.x + fx_ * R * 0.72, 0.5, f.z + fz * R * 0.72).sub(a).normalize(); const n = LITE ? 2 : 4; G?.puff(n, STEAM, { at: [a.x, a.y, a.z], box: 0.2, v: [b3.x * 17, b3.y * 17, b3.z * 17], speed: [0.5, 3.4], life: [0.45, 0.8], size: [0.6, 1.0], grow: 3.2, drag: 1.1, tint: DOC, hot: 0 }); fx.emit(7, K.MOSS, { at: [a.x, a.y, a.z], box: 0.15, v: [b3.x * 26, b3.y * 22, b3.z * 26], speed: [1, 5], life: [0.35, 0.6], size: [0.4, 1.1], g: 9 }); if (Math.random() < 0.2) den(a.x + b3.x * 4, 1.4, a.z + b3.z * 4, 8, DOCH.map((c) => c * 0.5), 0.2); } else if (A.t <= w) fx.emit(3, K.MOSS, { at: [a.x, a.y, a.z], inward: 2.4, life: [0.2, 0.4], size: [0.2, 0.6] }); }
    if (A?.key === 'huc' && A.t > (A.wind ?? 1e9) && !A.stop) { G?.puff(3, DUST, { at: [f.x - fx_ * 1.4, 0.5, f.z - fz * 1.4], box: 1, v: [-fx_ * 3, 1, -fz * 3], size: [1, 2], life: [0.5, 1] }); G?.rubble(2, { x: f.x, y: 0, z: f.z }, 1.1, { box: 1.3 }); M.jolt = Math.max(M.jolt ?? 0, 0.3); }
    if (A?.key === 'hoa' || (A?.key === 'lan' && !f.away) || (A?.key === 'siet' && A.t < 34)) { G?.rubble(2, { x: f.x, y: 0, z: f.z }, 1, { box: 1.8 }); if (Math.random() < 0.5) G?.puff(1, DUST, { at: [f.x, 0.4, f.z], box: 1.6, size: [1, 2] }); }
    if (A?.key === 'lan' && f.away && A.spot && A.t < A.land) { G?.rubble(2, { x: A.spot.x, y: 0, z: A.spot.z }, 0.7, { box: 1.6 }); if (drip > 0.09) { drip = 0; G?.slabs({ x: A.spot.x, y: 0, z: A.spot.z }, 1.5, { n: 3, life: 0.7 }); } M.jolt = Math.max(M.jolt ?? 0, 0.1); }
    if (A?.key === 'siet' && A.close) { const t = A.t - MOVES.siet.sink - A.rise; if (t < A.close && Math.random() < 0.7) { const q = parts(f), o = q[Math.floor(Math.random() * q.length)]; if (o) G?.puff(1, DUST, { at: [o.x, 0.3, o.z], size: [0.7, 1.4], life: [0.5, 0.9] }); } }
    if (A?.key === 'quat' && A.t > A.wind && !A.pause) for (const r of [6, 11, 15]) if (Math.random() < 0.6) G?.puff(1, DUST, { at: [f.x + Math.cos(A.th) * r, 0.3, f.z + Math.sin(A.th) * r], size: [0.6, 1.3], life: [0.4, 0.8] });
    for (const q of m.haz) if (q.kind === 'pool' && Math.random() < 0.10) G?.puff(1, STEAM, { at: [q.x + rnd(-1.4, 1.4), 0.3, q.z + rnd(-1.4, 1.4)], box: 0.2, v: [0, 0.8, 0], speed: [0, 0.3], life: [0.7, 1.2], size: [0.5, 0.9], grow: 1.4, tint: DOC, hot: 0 });
  }
  const burst = (p, r, { hot = HOT, slabs = 10, big = 1 } = {}) => { const G = art(); if (!G) { fx.flash(p.x, 1, p.z, 2 * big); fx.ring(p.x, p.z, 1); return; } G.blast(p, r, DUST, { ringN: 9 }); G.slabs(p, r, { n: slabs, life: 2.6, high: 1.3 * big }); G.rubble(14 * big, p, 1.25 * big); G.scar('son', p, r, 4, { hot: [0.9, 0.34, 0.06] }); G.loe(p.x, 0.9, p.z, 1.6 * big, hot, 0.18); song(p.x, 1, p.z, r * 1.5, 0.7 * big); van(p.x, p.z, r * 2.6, [1.5, 0.75, 0.2]); };
  const quake = (k) => { M.jolt = Math.max(M.jolt ?? 0, k); };

  // ---------- Sự kiện ----------
  // Trả về true là đã vẽ và phát tiếng xong, main.js khỏi làm gì thêm
  function on(e, m, ME) {
    const f = boss(m), G = art(), mine = e.by === ME;
    if (e.t === 'hit' && e.to === m.big) { pain = Math.max(pain, e.dmg >= 90 ? 1 : e.dmg >= 25 ? 0.6 : 0.3); return false; }
    if (e.by !== m.big) { // chuyện của tướng
      if (e.t === 'cut') return !mine && (sound('blaze', e.x ?? f.x, e.z ?? f.z, 0.5), true);
      if (e.t === 'ult') { const big = V(e.x, 0, e.z); burst(big, 4.4, { slabs: 14, big: 1.5 }); toi(0.5, 0.6); den(e.x, 3, e.z, 22, [3.4, 2.4, 1.2], 0.5); song(e.x, 2, e.z, 9, 1.2, 0.5); fx.ring(e.x, e.z, 1.6); sound('slam', e.x, e.z, 1); sound('ch_dau', e.x, e.z, 1); pain = 1.5; quake(1.3); hud.say(mine ? 'Trúng chiêu cuối!' : '', mine ? 0.9 : 0); return true; }
      if (e.t === 'down') { sound('down', e.x, e.z, 1); G?.puff(6, DUST, { at: [e.x, 0.4, e.z], size: [0.7, 1.4] }); hud.say(mine ? (m.big > 1 ? 'Bạn ngã rồi, chờ đồng đội cứu' : 'Bạn ngã rồi') : 'Đồng đội ngã, lại gần để cứu', 2); return true; }
      if (e.t === 'raise' || e.t === 'heal') { fx.emit(40, K.GOLD, { at: [e.x, (e.y ?? 0) + 0.6, e.z], box: 0.5, v: [0, 3, 0], speed: [0.5, 2.5], life: [0.5, 1.1], size: [0.05, 0.16], g: -2 }); den(e.x, 1.4, e.z, 7, [0.7, 2.2, 1.6], 0.5); if (e.t === 'raise') { sound('up', e.x, e.z, 1); if (mine) hud.say('Đứng dậy!', 1); } return true; }
      if (e.t === 'mount') { fx.ring(e.x, e.z, 1.6); G?.blast({ x: e.x, y: 0, z: e.z }, 2.6, FIRE); G?.loe(e.x, 1.4, e.z, 2.2, [3, 1.2, 0.25], 0.3); sound('blaze', e.x, e.z, 1); return true; }
      return e.t === 'left';
    }
    if (e.t === 'hit') { if (e.red && e.to === ME && m.f[ME].prev.block) hud.say('Vệt đỏ không Block được, phải né', 1.6); const big = e.dmg >= 60, at = [e.x, e.y, e.z], l = Math.hypot(e.x - f.x, e.z - f.z) || 1, v = [((e.x - f.x) / l) * 9, 3, ((e.z - f.z) / l) * 9]; if (!e.block && e.dmg > 0) { fx.flash(...at, big ? 2.4 : 1.2); fx.emit(big ? 40 : 14, K.SPARK, { at, box: 0.25, v, speed: [2, 10], life: [0.2, 0.5], size: [0.5, 1.5], g: 10 }); G?.loe(...at, big ? 1.3 : 0.7, HOT, 0.14); if (big) { G?.rubble(8, { x: e.x, y: 0, z: e.z }, 1); song(...at, 3, 0.6, 0.3); fx.ring(e.x, e.z, 0.9); } } return false; }
    if (e.t === 'boss') { const key = e.key; sound({ gam: 'ch_gam', hoa: 'ch_hoa', lan: 'ch_lan', siet: 'ch_lan', troi: 'ch_rit', phun: 'ch_khoe', mo: 'ch_rit', quat: 'ch_rit', nhay: 'ch_gu', huc: 'ch_gu2' }[key] ?? (f.snake ? 'ch_rit' : 'ch_gu'), f.x, f.z, 1); if (key === 'gam') hud.say('Chằn Tinh nổi điên!', 1.6); if (key === 'hoa') hud.say('Chằn Tinh hiện nguyên hình!', 2.4); return true; }
    if (e.t === 'slam') {
      const p = { x: e.x, y: 0, z: e.z }, k = e.key; quake(k === 'quet' ? 0.5 : k === 'nhay' || k === 'giam' ? 1.15 : 0.9); sound(f.snake ? 'ch_mo' : k === 'quet' ? 'ch_quet' : k === 'giam' || k === 'nhay' ? 'ch_giam' : 'ch_bo', e.x, e.z, 1);
      if (k === 'quet') { G?.cut('giong+', false, { x: f.x, y: 0, z: f.z }, f.yaw + PI, { r: 7.4, geo: 'wide', flip: e.n ? 1 : -1, tilt: 0.12, y: 1.5, life: 0.4, sweep: 0.3 }); G?.puff(8, DUST, { at: [f.x + e.sx * 5, 0.5, f.z + e.sz * 5], box: 2.6, v: [e.sx * 3, 1, e.sz * 3], size: [1, 2.2] }); G?.rubble(8, { x: f.x + e.sx * 5, y: 0, z: f.z + e.sz * 5 }, 1, { box: 2.5 }); song(f.x + e.sx * 4, 1.2, f.z + e.sz * 4, 5, 0.5); return true; }
      burst(p, k === 'nhay' ? MOVES.nhay.disc : k === 'giam' ? 4.2 : 2.9, { slabs: k === 'nhay' ? 16 : 9, big: k === 'nhay' ? 1.5 : 1.1 }); if (k !== 'giam' && k !== 'nhay') { const q = MOVES[k].beats[e.n].lane[0]; G?.rip('son', { x: f.x + e.sx, y: 0, z: f.z + e.sz }, e.sx, e.sz, q, 1.5, 3.6, 0, { hot: [1.1, 0.42, 0.08] }); } return true;
    }
    if (e.t === 'shard') { G?.slabs({ x: e.x, y: 0, z: e.z }, 1.6, { n: 8, life: 1.3, high: 2.6 }); G?.rubble(12, { x: e.x, y: 0, z: e.z }, 1.3); G?.loe(e.x, 0.8, e.z, 1.1, HOT, 0.14); sound('crumble', e.x, e.z, 0.7); return true; }
    if (e.t === 'ram') { burst({ x: f.x + e.sx * 1.6, y: 0, z: f.z + e.sz * 1.6 }, 3.6, { slabs: 14, big: 1.4 }); quake(1.2); sound('ch_giam', f.x, f.z, 1); sound('ram', f.x, f.z, 0.8); return true; }
    if (e.t === 'roar') { song(f.x, 3.4, f.z, 16, 1.5, 0.7); van(f.x, f.z, 30, [2.2, 0.5, 0.12], 1.4); fx.ring(f.x, f.z, 1.8); toi(0.55, 0.9); den(f.x, 4, f.z, 24, [3, 0.7, 0.15], 0.9); G?.blast({ x: f.x, y: 0, z: f.z }, 5, DUST, { ringN: 16 }); G?.slabs({ x: f.x, y: 0, z: f.z }, 6, { n: 16, life: 2.4 }); quake(1.4); return true; }
    if (e.t === 'spit') { sound('ch_phun', f.x, f.z, 1); return true; }
    if (e.t === 'sink') { burst({ x: f.x, y: 0, z: f.z }, 3.4, { slabs: 14, big: 1.1 }); quake(0.8); return true; }
    if (e.t === 'rise') { burst({ x: f.x, y: 0, z: f.z }, 4.6, { slabs: 18, big: 1.7 }); G?.rubble(40, { x: f.x, y: 0, z: f.z }, 1.9); quake(1.4); sound('ch_giam', f.x, f.z, 1); sound('ch_rit', f.x, f.z, 1); return true; }
    if (e.t === 'coil') { quake(0.7); sound('ch_lan', e.x, e.z, 1); return true; }
    if (e.t === 'lash') { sound('ch_quet', f.x, f.z, 0.9); return true; }
    if (e.t === 'crush') { burst({ x: e.x, y: 0, z: e.z }, e.r + 1, { slabs: 16, big: 1.5 }); quake(1.3); sound('ch_bo', e.x, e.z, 1); return true; }
    if (e.t === 'topple') { quake(1.2); toi(0.4, 0.5); G?.blast({ x: f.x, y: 0, z: f.z }, 4, DUST); G?.slabs({ x: f.x, y: 0, z: f.z }, 3.4, { n: 12 }); sound('ch_guc', f.x, f.z, 1); hud.say('Trùm gục, đánh mạnh vào!', 1.8); return true; }
    if (e.t === 'getup') { sound('ch_gu', f.x, f.z, 0.9); return true; }
    if (e.t === 'slain') return true;
    return e.t !== 'hit' && e.t !== 'break' && e.t !== 'dent';
  }

  // ---------- Máy quay ----------
  const title = (on) => { const box = document.getElementById('ten'); if (!box) return; if (on) { box.style.setProperty('--c', 'var(--chan)'); box.children[0].textContent = BOSS.name; box.children[1].textContent = 'Mãng xà tu luyện nghìn năm'; box.className = 'dich'; } box.hidden = !on; };
  return {
    load, get ready() { return !!tran; }, reset, get M() { return M; }, get man() { return man; }, on, marks,
    hide() { tran?.vai.xong(); if (man) man.root.visible = tran.root.visible = false; trail?.hide(); marks.clear(); title(false); },
    shadow: () => (tran.root.visible ? tran.root : man.root),
    // Phim chiêu cuối: giao trùm ra đóng vai địch, hết phim thì trả lại khổ thật
    vai(m) { const s = boss(m).snake; marks.clear(); trail?.hide(); man.root.visible = !s; tran.root.visible = s; pain = 0; return s ? tran.vai : man; },
    hetPhim(m) { tran.vai.xong(); const f = boss(m), to = f.away ? null : f.snake ? tran : man; if (to) to.root.visible = true; man.root.scale.setScalar(BIG); man.root.rotation.set(0, 0, 0); M.flow.reset(); M.clip = ''; M.face = null; M.run = 0; man.rig?.reset(); this.sink(m); },
    // Đánh đông người: đòn đã giáng từ lúc phim bắt đầu, hết phim thì cho thấy trùm còn đang chấn động
    am(m) { const f = boss(m); if (f.away || f.hp <= 0) return; burst({ x: f.x, y: 0, z: f.z }, 4.4, { slabs: 14, big: 1.5 }); den(f.x, 3, f.z, 22, [3.4, 2.4, 1.2], 0.5); pain = 1.5; quake(1); sound('slam', f.x, f.z, 1); },
    // Rung sân do trùm gây ra, main.js cộng vào độ rung của máy quay
    jolt() { const k = M?.jolt ?? 0; if (M) M.jolt = 0; return k; },
    frame(m, back, dt, now, freeze, ME) { const f = boss(m); animate(f, back, freeze ? 0 : dt, now, freeze); marks.draw(m, back, dt, ME, stage.plain); stream(m, f, freeze ? 0 : dt); },
    sink(m) { M.px = m.f[m.big].x; M.py = m.f[m.big].y; M.pz = m.f[m.big].z; },
    // Màn chính: đứng thở ở phía đối thủ, nhỏ lại cho vừa khung
    stand(on, x, z, yaw, now) { man.root.visible = on; if (!on) return; tran.root.visible = false; man.root.scale.setScalar(1.55); man.root.position.set(x, 0, z); man.root.rotation.set(0, yaw, 0); solve(man, compose(man, { walk: 0, run: 0, air: 0 }, now)); },
    // Chỗ trên thân trùm mà máy tự ngắm và máy quay bám theo
    target(m, f) { const b = boss(m); if (b.away) return b.act?.spot ? { x: b.act.spot.x, y: 0, z: b.act.spot.z, vx: 0, vz: 0, id: 'chan' } : b; const q = nearest(m, f.x, f.y, f.z), p = q.x > 1e3 ? { x: b.act?.x ?? b.x, z: b.act?.z ?? b.z } : q; return { x: mix(p.x, b.x, 0.25), y: 0, z: mix(p.z, b.z, 0.25), vx: b.vx, vz: b.vz, id: 'chan' }; },
    // Tâm ngắm đang chỉ vào thân trùm thì trả về quãng đường từ máy quay tới đó
    ray(m, O, D) { let best = 1e9; for (const q of parts(boss(m))) { const ox = O.x - q.x, oz = O.z - q.z, A = D.x * D.x + D.z * D.z, B = ox * D.x + oz * D.z, C = ox * ox + oz * oz - q.r * q.r, d = B * B - A * C; if (A < 1e-6 || d < 0) continue; const t = (-B - Math.sqrt(d)) / A, y = O.y + D.y * t; if (t > 0 && y > q.y - 0.2 && y < q.y + q.h + (boss(m).snake ? 2.5 : 0.4)) best = Math.min(best, t); } return best; },
    // Màn ra sân: trùm từ trên trời giáng xuống, gầm một tiếng. at: số giây đã qua
    vao(m, men, ME, at, now, dt, post) {
      const f = boss(m), T = 0.95, me = m.f[ME]; if (mode !== 'vao') { mode = 'vao'; seen = ''; }
      const fall = clamp(at / T), h = at < T ? 26 * (1 - fall * fall) : 0, r = man.root; r.visible = true; tran.root.visible = false; r.position.set(f.x, h, f.z); r.rotation.set(0, f.yaw + PI, 0);
      const C = at < T ? { key: 'chNhay', sw: 0.3, a: 1 } : at < 2.0 ? { key: 'chNhay', sw: clamp(0.56 + (at - T) * 0.25, 0, 0.8), a: 1 } : at < 2.3 ? { key: 'chGam', wu: clamp((at - 2.0) / 0.3), sw: 0, h: at - 2, a: 1 } : { key: 'chGam', sw: clamp(0.05 + (at - 2.3) * 0.42, 0, 0.72), a: 1 }; const name = C.key + (C.sw > 0); if (name !== M.clip) { M.clip = name; M.flow.cut(14); }
      solve(man, M.flow.step(compose(man, { walk: 0, run: 0, air: 0, act: C }, now), dt)); if (man.jade?.uniforms.uGlow) man.jade.uniforms.uGlow.value = ss(2.2, 2.6, at);
      if (at >= T && seen === '') { seen = 'dap'; burst({ x: f.x, y: 0, z: f.z }, 6, { slabs: 20, big: 2 }); fx.ring(f.x, f.z, 1.8); quake(1.6); sound('ch_giam', f.x, f.z, 1); } if (at >= 2.34 && seen === 'dap') { seen = 'gam'; sound('ch_gam', f.x, f.z, 1); song(f.x, 4, f.z, 14, 1.4, 0.7); van(f.x, f.z, 30, [2.2, 0.5, 0.12], 1.4); title(true); } M.jolt = Math.max((M.jolt ?? 0) * Math.exp(-dt * 5), at > 2.34 && at < 3.3 ? 0.35 : 0);
      a.set(me.x - f.x, 0, me.z - f.z).normalize(); b3.set(-a.z, 0, a.x); const w = ss(1.5, 2.5, at), d = mix(8.6, 6.2, w); cam.position.set(f.x, 0, f.z).addScaledVector(a, d).addScaledVector(b3, mix(-3.4, -1.6, w)).setY(mix(0.9, 1.5, w)); c3.set(f.x, mix(Math.min(15, h + 2.4), 4.3, w), f.z); const s = OPT.calm ? 0 : (M.jolt ?? 0) * 0.16; cam.position.x += Math.sin(now * 91) * s; cam.position.y += Math.sin(now * 77) * s; cam.up.set(0, 1, 0); cam.lookAt(c3); cam.fov = mix(64, 50, w); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); post.uBars.value = 1; M.jolt = s ? M.jolt : 0;
    },
    endShow() { mode = null; title(false); M.clip = ''; M.face = null; },
    // Trùm chết: trôi chậm, gào lên rồi tan vào mặt trống. Trả về nhịp thời gian
    get pace() { return mode === 'ha' ? (t0 < 1.3 ? 0.22 : 1) : 1; }, get ending() { return mode === 'ha'; },
    slain(m) { mode = 'ha'; t0 = 0; from.copy(cam.position); cam.getWorldDirection(see).multiplyScalar(8).add(cam.position); const f = boss(m); sound('ch_chet', f.x, f.z, 1); pain = 2; burst({ x: f.x, y: 0, z: f.z }, 6, { slabs: 18, big: 1.8 }); toi(0.7, 1.2); den(f.x, 4, f.z, 26, [3.4, 1.6, 0.4], 1); },
    chay(m, ME, dt, now, post) { // dt: giây thật
      t0 += dt; const f = boss(m), me = m.f[ME], k = ss(0, 0.28, t0), q = { ...f, act: t0 < 1.3 ? { key: 'mo', t: 8 + 14 * t0, slow: 9, set: [], id: 0 } : null, fall: t0 < 1.3 ? 0 : Math.max(BOSS.poise.fall * 0.5, BOSS.poise.fall - (t0 - 1.3) * 60), away: false }; gone = ss(3.1, 4.5, t0); pain = Math.min(1, Math.max(pain, 0.16 * (1 - ss(2.6, 3.2, t0))));
      if (f.snake) { tran.root.visible = gone < 1; tran.update(q, 0, dt * (t0 < 1.3 ? 0.5 : 1), now, pain, 6 * gone * gone); }
      if (t0 > 1.55 && seen !== 'sap') { seen = 'sap'; burst({ x: f.x - Math.sin(f.yaw) * 5, y: 0, z: f.z - Math.cos(f.yaw) * 5 }, 4.6, { slabs: 16, big: 1.6 }); quake(1.3); sound('ch_guc', f.x, f.z, 1); } if (t0 > 2.6 && gone < 0.95 && dt > 0) { const u = Math.random() * 7; fx.emit(LITE ? 8 : 16, K.EMBER, { at: [f.x - Math.sin(f.yaw) * u, 1.6, f.z - Math.cos(f.yaw) * u], box: 1, v: [0, 4, 0], speed: [0.5, 3], life: [0.6, 1.5], size: [0.08, 0.3], g: -3 }); fx.emit(5, K.GOLD, { at: [f.x - Math.sin(f.yaw) * u, 1.6, f.z - Math.cos(f.yaw) * u], box: 1.4, v: [0, 3, 0], speed: [0.5, 3], life: [0.8, 1.6], size: [0.05, 0.16], g: -1 }); }
      if (t0 > 3.3 && seen === 'sap') { seen = 'sap'; den(f.x, 2, f.z, 16, [2.6, 1.7, 0.6], 0.3); }
      const wx = -Math.sin(f.yaw), wz = -Math.cos(f.yaw), side = (me.x - f.x) * -wz + (me.z - f.z) * wx < 0 ? -1 : 1, an = side * (1.25 - t0 * 0.13), R = mix(11.5, 13, ss(0, 4, t0)), fx0 = wx * Math.cos(an) - wz * Math.sin(an), fz0 = wz * Math.cos(an) + wx * Math.sin(an); // đứng ngang hông trùm để thấy cả người nó đổ xuống
      c3.set(f.x + wx * 2 + fx0 * R, mix(1.7, 4.2, ss(1.3, 4, t0)), f.z + wz * 2 + fz0 * R); cam.position.lerpVectors(from, c3, k); c3.set(f.x + wx * 2.4, mix(f.snake ? 4.6 : 3, 1.8, ss(1.3, 2, t0)), f.z + wz * 2.4); c3.lerpVectors(see, c3, k); const s = OPT.calm ? 0 : (M.jolt ?? 0) * 0.16; M.jolt = (M.jolt ?? 0) * Math.exp(-dt * 5); cam.position.y += Math.sin(now * 77) * s; cam.up.set(0, 1, 0); cam.lookAt(c3); cam.fov = mix(62, 52, k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); post.uBars.value = k; marks.draw(m, 0, dt, ME, stage.plain);
    },
  };
}
