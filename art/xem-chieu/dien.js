// Diễn chiêu của cả năm tướng bằng luật thật của trận đấu, máy quay, dáng người và cú khựng hình chép đúng main.js, để bản cũ và bản mới chỉ khác nhau ở hình
import * as THREE from 'three';
import { OPT, U } from '../../src/view/glsl.js';
import { buildEffects, heading, mounted } from '../../src/view/effects.js';
import { compose, createFlow, fade, lasts, solve, stride } from '../../src/view/moves.js';
import { createLife } from '../../src/view/motion.js';
import { createShade, tint } from '../../src/view/light.js';
import { createMatch, idle, step } from '../../src/sim/match.js';
import { doll, mountUp } from '../../src/sim/skills.js';
import { KITS, RULES, TICK, kitOf, tone } from '../../src/sim/data.js';
import { CANH } from '../../src/view/canh.js';
import { BO, goc, mac, sap } from '../../src/view/trangphuc.js';

const PI = Math.PI, DT = 1 / 60, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), tap = (k, ...at) => (t) => ({ [k]: at.includes(t) }), hold = (k, a, b) => (t) => ({ [k]: t >= a && t < b });
// d: đứng cách nhau, end: số nhịp của một lượt, off: địch đứng lệch sang bên cho chiêu chạy hết đường, aim: 'thẳng' là ngắm thẳng về trước
const ATK = { d: 3.2, end: 150, keys: hold('atk', 10, 100) };
const PHIM = { d: 9, end: 170, keys: tap('f', 12), film: 1 }; // chiêu cuối trúng người thì vào đoạn phim
const RUN = { fwd: 1, yaw: -PI / 2 }; // chạy thẳng sang ngang
export const ACT = {
  thuy: { atk: ATK, z: { d: 11, end: 105, keys: tap('z', 12) }, x: { d: 9, end: 165, keys: hold('x', 12, 46) }, c: { d: 7, end: 110, keys: tap('c', 12) }, v: { d: 9, end: 190, keys: tap('v', 12) }, f: { d: 15, off: 7.5, straight: 1, end: 150, keys: tap('f', 12) }, phim: PHIM },
  hoa: { atk: ATK, z: { d: 11, end: 150, keys: tap('z', 12) }, x: { d: 8, end: 230, keys: tap('x', 12) }, c: { d: 9, end: 140, keys: tap('c', 12, 62) }, v: { d: 10, end: 190, keys: tap('v', 12, 96) }, f: { d: 12, off: 4.5, look: 0.35, end: 190, keys: tap('f', 12), aims: () => [0, 8] }, phim: PHIM },
  ho: { atk: ATK, z: { d: 6, end: 165, keys: tap('z', 12) }, x: { d: 9, end: 170, keys: hold('x', 12, 100) }, c: { d: 8, end: 170, keys: tap('c', 12, 84) }, v: { d: 7, end: 290, keys: tap('v', 12) }, f: { d: 15, off: 9, straight: 1, end: 300, keys: tap('f', 12) }, phim: PHIM },
  giong: { atk: ATK, z: { d: 7.6, end: 100, keys: tap('z', 12) }, x: { d: 10, end: 200, keys: tap('x', 12, 110) }, c: { d: 4, end: 120, keys: tap('c', 12) }, v: { d: 10, end: 200, keys: tap('v', 12) }, phim: { ...PHIM, d: 8 } },
  'giong+': { atk: { ...ATK, d: 4.4 }, z: { d: 6, end: 130, keys: tap('z', 12) }, x: { d: 8, end: 130, keys: tap('x', 12) }, c: { d: 10, end: 110, keys: tap('c', 12) }, v: { d: 8, end: 180, keys: tap('v', 12) }, f: { d: 16, off: 8, straight: 1, end: 130, keys: tap('f', 12), last: 1 }, phim: { ...PHIM, last: 1 } },
  // Tướng mới có thêm màn riêng cho từng lối kết hợp. foe: địch bấm gì, aims: ngắm lệch khỏi địch [sang ngang, tới trước] mấy mét, mark: địch đang mang mấy ấn, now: vào thẳng phim, look: máy quay đứng lệch bao nhiêu để không ai che ai
  loi: { atk: { ...ATK, d: 3.6 }, z: { d: 10, look: 0.4, end: 115, keys: tap('z', 12) }, x: { d: 8, look: 0.4, end: 130, keys: tap('x', 12) }, zx: { d: 7.5, look: 0.5, end: 190, keys: (t) => ({ x: t === 12, z: t === 74 }), aims: (t) => (t < 60 ? [2.6, 6] : null) }, c: { d: 7, look: 0.5, end: 110, keys: tap('c', 12) }, cx: { d: 8, look: -0.5, end: 170, keys: (t) => ({ x: t === 12, c: t === 66 }), aims: () => [6, 3.5] },
    v: { d: 7, look: 0.5, end: 190, keys: tap('v', 12) }, v5: { d: 7, look: 0.5, end: 190, keys: tap('v', 12), mark: 5 }, f: { d: 9, off: -7, look: 0.45, end: 190, keys: tap('f', 12), foe: () => RUN, film: 1 }, ne: { d: 9, off: -7, look: 0.45, end: 190, keys: tap('f', 12), foe: (t) => ({ ...RUN, dash: t === 80 }) }, phim: { ...PHIM, now: 1, skip: 1 } },
  cao: { atk: { d: 7.5, look: 0.45, end: 210, keys: (t) => ({ atk: t % 3 === 0 && t < 150 }) }, z: { d: 9, look: 0.45, end: 190, keys: (t) => ({ z: t >= 12 }) }, x: { d: 9, look: 0.5, end: 290, keys: tap('x', 12), aims: (t) => (t < 60 ? [1.6, 2.6] : null), foe: (t) => ({ side: t > 60 ? (Math.floor(t / 55) % 2 ? 1 : -1) : 0 }) }, xz: { d: 8, look: 0.5, end: 300, keys: tap('x', 12), aims: (t) => (t < 60 ? [0, 3.2] : null), foe: (t) => ({ fwd: t > 66 && t < 88 ? 1 : 0, atk: t > 94 && t % 3 === 0 }) }, c: { d: 3.4, look: 0.7, end: 130, keys: tap('c', 12) },
    v: { d: 7.5, look: 0.45, end: 230, keys: tap('v', 12) }, f: { d: 9, off: -6, look: 0.4, end: 190, keys: tap('f', 12), foe: () => RUN, film: 1 }, ne: { d: 9, off: -6, look: 0.4, end: 190, keys: tap('f', 12), foe: (t) => ({ ...RUN, dash: t === 64 }) }, phim: { ...PHIM, now: 1, skip: 1 } },
  ly: { atk: { ...ATK, d: 2.6, look: 0.7 }, z: { d: 5, look: 0.6, end: 170, keys: (t) => ({ z: t === 12 || t === 42 || t === 72 }) }, x: { d: 8, look: 0.45, end: 190, keys: tap('x', 12) }, xz: { d: 7, look: 0.6, end: 210, keys: (t) => ({ x: t === 12, fwd: t > 50 && t < 74 ? 1 : 0, z: t === 78 || t === 106 }) }, c: { d: 4.4, look: 0.7, end: 220, keys: tap('c', 12), foe: () => ({ atk: false }) }, cz: { d: 4.4, look: 0.7, end: 200, keys: (t) => ({ c: t === 12, z: t === 40 || t === 66 || t === 92 }) }, cn: { d: 4.4, look: 0.7, end: 190, keys: tap('c', 12), foe: (t) => ({ fwd: t > 70 ? -1 : 0 }) },
    v: { d: 2.8, look: 0.7, end: 170, keys: tap('v', 12) }, f: { d: 2.4, look: 0.7, end: 190, keys: tap('f', 34), foe: tap('atk', 14), film: 1 }, fv: { d: 7, look: 0.5, end: 260, keys: tap('f', 72), foe: tap('v', 14), film: 1 }, ne: { d: 5, look: 0.6, end: 90, keys: (t) => ({ f: t % 20 === 10 }) }, phim: { ...PHIM, now: 1, skip: 1 } },
  son: { atk: ATK, z: { d: 11, end: 120, keys: tap('z', 12) }, x: { d: 7, end: 200, keys: tap('x', 12) }, c: { d: 8, end: 130, keys: tap('c', 12) }, v: { d: 9, end: 220, keys: tap('v', 12) }, f: { d: 9, end: 200, keys: tap('f', 12) }, phim: PHIM },
};
for (const k in ACT) if (!k.endsWith('+')) for (const r of ['vao', 'mung']) ACT[k][r] = { d: 9, end: 170, keys: () => ({}), now: 1, reel: r, film: 1 }; // màn ra sân và màn kết liễu
Object.assign(ACT, { 'thuy-long': ACT.thuy, 'son-lua': ACT.son, 'giong-nga': ACT.giong, 'giong-nga+': ACT['giong+'], 'ho-nguyet': ACT.ho, 'hoa-diep': ACT.hoa, 'loi-trong': ACT.loi, 'cao-quy': ACT.cao, 'ly-bach': ACT.ly }); // trang phục: cùng luật, chỉ khác hình và tiếng
for (const k in BO) if (BO[k].luoi) { ACT[k] ??= ACT[BO[k].cua]; if (ACT[BO[k].cua + '+']) ACT[k + '+'] ??= ACT[BO[k].cua + '+']; }
const POSE = { thuyz: ['castA', 'castB', 'castC'], thuyx: ['stir'], thuyc: ['surf'], thuyv: ['plunge'], thuyf: ['heave'], hoaz: ['unroll'], hoax: ['flick'], hoac: ['rise'], hoav: ['paint'], hoaf: ['stroke'], hoz: ['reap'], hox: ['gape'], hoc: ['slip', 'grasp'], hov: ['eclipse'], hof: ['push'], giongz: ['stabC'], giongx: ['rally'], giongc: ['wheel'], giongv: ['hurl'], giongf: ['ignite'], 'giong+z': ['sweepR', 'sweepL', 'sweepV'], 'giong+x': ['breathe'], 'giong+c': ['bound'], 'giong+v': ['wrench'], 'giong+f': ['release'], sonz: ['loose'], sonx: ['prise'], sonc: ['canter'], sonv: ['stamp'], sonf: ['uplift'], loiz: ['smite'], loix: ['summon'], loic: ['bolt', 'bolt'], loiv: ['storm'], loif: ['skyfall'], caoz: ['spray'], caox: ['toss'], caoc: ['vault'], caov: ['loft'], caof: ['oracle'], lyz: ['lungeA', 'lungeB', 'lungeC'], lyx: ['charm'], lyc: ['wrest'], lyv: ['tails'], lyf: ['howl'] };
const CHAIN = { thuy: ['flowR', 'flowL', 'flowS', 'flowV'], hoa: ['brushR', 'brushL', 'brushS', 'brushV'], ho: ['voidR', 'voidL', 'voidS', 'voidV'], giong: ['stabA', 'buttL', 'reapG', 'pound'], 'giong+': ['sweepR', 'sweepL', 'sweepR', 'sweepV'], son: ['hewR', 'hewL', 'hewS', 'hewV'], loi: ['maulR', 'maulL', 'whirl', 'smash'], cao: ['snapA', 'snapB', 'snapA', 'brace'], ly: ['rakeR', 'rakeL', 'twist', 'rend'] };
const STAY = { canter: 0.5, bolt: 0.2, skyfall: 0.5 };
const QUAKE = { whale: 0.7, slam: 1.25, stomp: 0.95, wheel: 0.6, stake: 0.8, trample: 0.6, rout: 1.25, thresh: 1.25, cage: 1.1, crane: 0.6, doll: 0.5, ink: 1, stroke: 0.9, gulp: 0.7, spit: 0.8, crush: 0.9, eclipse: 1.3, wall: 0.8, crumble: 0.5, ram: 1.2, stomp3: 0.9, rod: 0.8, zap: 0.7, cloud: 1.15, heaven: 1.35, tower: 0.4, fold: 0.05, topple: 0.8, rain: 0.3, volley: 1.2, fling: 1.1 };
const SPOT = { toi: { at: [0, 12], bias: [0, -999, -999] }, sang: { at: [-13, -7.5], bias: [-4, 8, -999] }, sao: { at: [13, -7.5], bias: [-4, -999, 8] } };

// figs(id, new): trả về hình người, kits: { tên tướng: (T) => bộ hiệu ứng }. Hình được dựng một lần rồi dùng lại
export function createShow(stage, figs, kits = {}, foeId = (id) => (id === 'son' ? 'thuy' : 'son'), cuts = null) {
  const { scene, cam } = stage, shade = createShade(stage.renderer), look = new THREE.Vector3(), want = new THREE.Vector3();
  const buildSide = (make) => { const g = new THREE.Group(); scene.add(g); const fx = buildEffects(g), kit = {}; for (const id in make) kit[id] = fx.install(id, make[id]); return { g, fx, kit }; };
  const sides = { cu: buildSide({}), moi: buildSide(kits) }, bodies = {};
  const fresh = () => ({ g: null, flow: createFlow(), stun: 0, jerk: 0, air: 0, px: 0, py: 0, pz: 0, rise: 0, face: null, pin: 0, gulp: 0, walk: 0, run: 0, dir: [0, 1], up: false });
  const body = (id, ver, slot) => { const k = `${id}/${ver}/${slot}`; if (!bodies[k]) { const fig = figs(id, ver === 'moi'); fig.root.visible = false; scene.add(fig.root); bodies[k] = { fig, life: ver === 'moi' && fig.mesh ? createLife() : null, ...fresh() }; } return bodies[k]; };
  let m = null, men = [], twin = null, ver = 'moi', mode = 'both', pickKey = 'all', hero = 'thuy', skill = 'v', leg = 0, role = 0, world = 'toi', slow = 1, t = 0, acc = 0, time = 2, freeze = 0, stop = 0, stopIn = 0, shake = 0, kick = 0, lift = 0, eyeY = 0, spin = 0, tip = 0, padTop = 0, padLow = 0, padRight = 0, turn = null, high = 0, log = null, film = null, close = false;
  const order = () => Object.keys(ACT[hero]).filter((k) => !ACT[hero][k].skip), idOf = () => goc(hero.replace('+', ''));
  const wind = (M, key, wu) => { M.g = { key, wu, t: 0, go: false }; M.flow.cut(24); }, swing = (M, key) => { M.g = { key, wu: 0, t: 0, go: true }; M.flow.cut(42); };

  const roll = (e, fx) => { fx.clear(); men.forEach((M) => { M.fig.root.scale.setScalar(1); M.fig.root.visible = true; M.g = null; }); const ao = mac(e.by, e.id), bo = e.reel && !CANH[ao] ? e.id : ao; film = { t: 0, len: e.reel ? CANH[bo][e.reel] : RULES.cut[e.id] / TICK, them: e.reel === 'mung' ? 1.6 : 0.5, id: e.id }; cuts.start(men[e.by].fig, men[1 - e.by].fig, e.reel ? `${bo}:${e.reel}` : bo, e.by === 0, ver === 'cu'); };
  const cutOff = () => { if (!film) return; cuts.end(); stage.clearPost(); film = null; cam.clearViewOffset(); };
  function begin() {
    cutOff();
    const A = ACT[hero][skill], S = SPOT[world], [x, z] = S.at, id = idOf(), foe = foeId(id), dang = hero.replace('+', ''); sap(role ? '' : dang !== id && dang, role ? dang !== id && dang : ''); U.uBias.value.set(...S.bias); m = createMatch(role ? foe : id, role ? id : foe); while (m.phase === 'ready') step(m, [idle(), idle()]); m.events.length = 0;
    m.f.forEach((f, i) => Object.assign(f, { x: x + (i === role ? 0 : A.off ?? 0), y: 0, z: z + (i ? -1 : 1) * A.d / 2, vx: 0, vy: 0, vz: 0, rage: 100, yaw: i ? PI : 0 })); if (hero.endsWith('+')) { mountUp(m.f[role]); if (A.last) m.f[role].ride = 60; } if (A.mark) Object.assign(m.f[1 - role], { mark: A.mark, markT: 999 });
    for (const k in bodies) bodies[k].fig.root.visible = false; for (const k of ['cu', 'moi']) { sides[k].fx.clear(); sides[k].g.visible = k === ver; }
    men = [body(role ? foe : dang, role ? 'moi' : ver, 0), body(role ? dang : foe, role ? ver : 'moi', 1)]; men.forEach((M, i) => { Object.assign(M, fresh(), { px: m.f[i].x, pz: m.f[i].z }); M.fig.root.visible = true; M.fig.root.scale.setScalar(1); M.fig.form?.(0); M.fig.ghost?.(0); });
    twin = id === 'hoa' && skill === 'x' ? Object.assign(body(id, ver, 2), fresh(), { id: 0 }) : null; t = acc = freeze = stop = stopIn = shake = kick = lift = eyeY = high = 0; turn?.(ver, skill);
  }
  function next() { // xem cũ rồi tới mới, xong mới sang chiêu khác
    const on = () => { if (pickKey === 'all') { const o = order(); skill = o[(o.indexOf(skill) + 1) % o.length]; } }; if (mode === 'both') { ver = ver === 'cu' ? 'moi' : 'cu'; if (ver === 'cu') on(); } else { ver = mode; on(); } leg++; begin();
  }
  function tick(fx) {
    if (freeze > 0) { freeze--; return; } if (stopIn > 0 && --stopIn === 0) { freeze = stop; stop = 0; }
    m.f.forEach((f, i) => { if (f.lag !== 2) { men[i].px = f.x; men[i].py = f.y; men[i].pz = f.z; } }); const A = ACT[hero][skill], inp = [idle(), idle()], a = m.f[role], b = m.f[1 - role], off = A.aims?.(t); if (A.now && t === 4) { const e = { t: 'cut', by: role, id: idOf(), reel: A.reel }; log?.(t, e); return roll(e, fx); } const aim = off ? { x: SPOT[world].at[0] + off[0], y: 0.9, z: SPOT[world].at[1] + (role ? -1 : 1) * (A.d / 2 - off[1]) } : A.straight ? { x: a.x, y: 0.9, z: a.z + (role ? 12 : -12) } : { x: b.x, y: b.y + 0.9, z: b.z };
    Object.assign(inp[role], A.keys(t)); inp[0].yaw = 0; inp[1].yaw = PI; inp[role].aim = aim; inp[1 - role].aim = { x: a.x, y: a.y + 0.9, z: a.z }; Object.assign(inp[1 - role], A.foe?.(t)); step(m, inp); t++;
    for (const e of m.events) {
      log?.(t, e); if (e.t === 'cut') { if (!ACT[hero][skill].film || !cuts) { t = 1e6; return; } return roll(e, fx); } fx.on(e, m, 0); const M = e.by != null ? men[e.by] : null, id = M && tone(m.f[e.by], e);
      if (e.t === 'swing') wind(M, CHAIN[id][e.n], 0.07); else if (e.t === 'slash') { swing(M, CHAIN[id][e.n]); if (e.n === 3) kick -= 1.5; }
      else if (e.t === 'cast') { const k = (e.up ? KITS.giong.ride : KITS[idOf()])[e.key]; if (id !== 'hoa' || e.key !== 'c') wind(M, POSE[id + e.key][0], Math.max(0.05, (k.wind ?? (e.key === 'f' ? RULES.ult.wind : 6)) * DT * 0.8)); }
      else if (e.t === 'fire') { const P = POSE[id + e.key]; if (id !== 'hoa' || !'cv'.includes(e.key)) swing(M, id === 'ho' && e.key === 'x' ? 'push' : P[(e.n ?? 0) % P.length]); if (e.by === 0) kick += { z: -1.2, x: -0.8, c: 5, v: -2.5, f: -4 }[e.key]; }
      else if (e.t === 'bolt') { if (e.by === 0) kick -= 0.35; shake = Math.max(shake, 0.1); } else if (e.t === 'dent') shake = Math.max(shake, 0.16);
      else if (e.t === 'break') { M.g = null; M.flow.cut(18); }
      else if (e.t === 'hit') { men[1 - e.by].jerk = 1; const big = e.dmg >= 90, mid = e.dmg >= 25; shake = Math.max(shake, big ? 0.95 : mid ? 0.34 : 0.12); stop = Math.max(stop, big ? 9 : e.dmg >= 40 ? 6 : mid ? 4 : 1); stopIn ||= 3; if (mid) kick += big ? -6 : -2; }
      else if (e.t === 'land') { if (e.kind === 'crane') swing(M, 'rise'); if (e.kind === 'gulp') swing(M, 'gape'); shake = Math.max(shake, QUAKE[e.kind] ?? 0.45); }
      else if (e.t === 'eye') { swing(M, 'paint'); if (e.by === 0) kick -= 2; } else if (e.t === 'dive') { if (e.by === 0) kick += 4; } else if (e.t === 'bounce' || e.t === 'block' || e.t === 'tip') shake = Math.max(shake, 0.3);
    }
  }
  function pose(M, f, i, back, dt) {
    if (f.lag) { back = f.lag === 1 ? 0.5 + back / 2 : back / 2; dt /= 2; }
    const F = M.fig, r = F.root, fx = sides[ver].fx, up = mounted(f), saddle = heading(f), to = (q, goal, rate) => q + (goal - q) * (1 - Math.exp(-dt * rate)), k = Math.hypot(f.x - M.px, f.y - M.py, f.z - M.pz) > 2 ? 0 : back, seat = i >= 0 ? fx.seat[i] : 0;
    r.position.set(f.x + (M.px - f.x) * k, Math.max(0, f.y + (M.py - f.y) * k), f.z + (M.pz - f.z) * k); r.position.y += M.rise = up && !M.up ? seat : to(M.rise, up || saddle !== null ? seat : f.id === 'thuy' && f.act?.key === 'c' ? 0.6 : 0, 24);
    const v = Math.hypot(f.vx, f.vz), busy = f.act || f.stun > 0 || M.g, face = saddle ?? (!busy && v > 1.5 ? Math.atan2(f.vx, f.vz) : f.yaw + PI); M.face ??= face; const d = Math.atan2(Math.sin(face - M.face), Math.cos(face - M.face)); M.face += d * (1 - Math.exp(-dt * (busy ? 26 : 13)));
    M.run = to(M.run, clamp(f.stun > 0 || (f.force && f.act) ? 0 : v / 7), M.g ? 5 : 11); if (f.ground) M.walk += (dt * v * 2 * PI) / stride(M.run); M.jerk *= Math.exp(-dt * 9); M.stun = to(M.stun, f.stun > 0 ? 1 : 0, f.stun > 0 ? 30 : 12); M.air = to(M.air, f.ground ? 0 : 1, f.ground ? 24 : 17);
    let a = null; if (M.g) { const G = M.g; G.t += dt; if (!G.go) { a = { key: G.key, wu: clamp(G.t / G.wu), sw: 0, h: G.t }; if (!f.act) { M.g = null; M.flow.cut(16); } } else { const sw = clamp(G.t / lasts(G.key)); a = { key: G.key, wu: 1, sw: Math.max(sw, 1e-4), a: fade(G.key, sw) }; if (sw >= 1) M.g = null; else if (f.act && sw > STAY[G.key]) G.t = STAY[G.key] * lasts(G.key); } }
    const eaten = f.force?.kind === 'maw'; M.gulp = to(M.gulp, eaten ? 1 : 0, eaten ? 12 : 26); r.scale.setScalar(1 - 0.94 * M.gulp); r.visible = !(f.act?.key === 'c' && (f.id === 'hoa' || (f.id === 'loi' && f.act.flat))) && !(f.hide > 0 && i === 1); F.ghost?.(f.hide > 0 ? 0.55 : 0); M.pin = to(M.pin, f.force?.ride && !eaten ? 0.35 + 1.1 * clamp(-f.vy / 12) : 0, 14); r.rotation.set(-M.pin, M.face, 0, 'YXZ'); r.position.y += 0.4 * M.pin;
    if (F.form) { F.form(up ? 1 : 0, up ? f.act?.key === 'v' : m.shots.some((s) => s.kind === 'spear' && s.by === i) || m.zones.some((q) => q.kind === 'stake' && q.by === i && q.t <= q.delay + KITS.giong.v.air)); if (up !== M.up) { M.up = up; M.flow = createFlow(); } } if (i >= 0) fx.riders[i] = M;
    if (F.cloakU) { F.cloakU.uSpeed.value = to(F.cloakU.uSpeed.value, Math.min(v, 14), 9); F.cloakU.uLift.value = M.air * clamp(0.5 - f.vy / 14, 0.2, 1); F.cloakU.uSway.value = to(F.cloakU.uSway.value, 0, 8); }
    const p = { seat: up || saddle !== null, walk: M.walk, run: up ? M.run : M.run * (1 - M.air), dir: M.dir, air: M.air, vy: f.vy, land: 0, lean: 0, act: a, dash: null, hurt: M.stun * (0.72 + 0.28 * M.jerk) }; if (saddle !== null && !up) p.seat = false; const P = M.flow.step(compose(F, p, time), dt); solve(F, M.life ? M.life.step(P, p, dt, time) : P);
  }
  function puppet(M, back, dt) { const q = m.phase === 'fight' && doll(m, role); if (!twin) return; if (!q) { twin.fig.root.visible = false; twin.id = 0; return; } if (twin.id !== q.id) { Object.assign(twin, fresh(), { id: q.id, walk: M.walk, face: M.face }); twin.fig.root.visible = true; } const v = Math.hypot(q.vx, q.vz); twin.px = q.x - q.vx * DT; twin.pz = q.z - q.vz * DT; if (q.t >= q.run && v < 1 && !twin.g) swing(twin, (twin.n = !twin.n) ? 'inkR' : 'inkL'); pose(twin, { id: 'hoa', x: q.x, y: 0, z: q.z, vx: q.vx, vy: 0, vz: q.vz, yaw: q.yaw, stun: 0, act: null, force: null, ground: true, ride: 0, hide: 0, hp: 1 }, -1, back, dt); }
  function follow(dt) {
    const p = men[0].fig.root.position, up = mounted(m.f[0]); high += ((up ? 1 : 0) - high) * (1 - Math.exp(-dt * 5)); const free = 1 - padTop - padLow, wide = cam.aspect * (1 - padRight) / free, thin = clamp((1.5 - wide) / 1.1), pitch = 0.23 + tip + 0.05 * thin + 0.13 * high, far = (5.2 + 4.2 * thin + 1.9 * high) * (close ? 0.6 : 1), side = (0.75 + 0.4 * high) * (1 - thin), yaw = spin + (ACT[hero][skill]?.look ?? 0), cp = Math.cos(pitch), fx = -Math.sin(yaw), fz = -Math.cos(yaw); eyeY += (p.y - (up ? men[0].rise : 0) - eyeY) * (1 - Math.exp(-dt * 16));
    look.set(p.x - fz * side, eyeY + 1.65 + 0.35 * high, p.z + fx * side); want.set(look.x - fx * cp * far, Math.max(0.3, look.y + Math.sin(pitch) * far), look.z - fz * cp * far); look.x += fx * cp * 9; look.y -= Math.sin(pitch) * 9; look.z += fz * cp * 9; lift += ((m.f[1].force?.ride ? m.f[1].y * 0.62 : 0) - lift) * (1 - Math.exp(-dt * 9)); look.y += lift;
    shake *= Math.exp(-dt * 6.5); kick *= Math.exp(-dt * 11); const s = OPT.calm ? 0 : shake * 0.17; cam.position.copy(want); cam.position.x += Math.sin(time * 91) * s; cam.position.y += Math.sin(time * 77 + 1) * s; cam.lookAt(look); cam.rotateZ(Math.sin(time * 63) * s * 0.07);
    // Phần màn hình không bị nút che mới là khung hình của trận đấu
    const half = Math.tan(((62 + clamp(kick, -11, 9)) * PI) / 360) / free; cam.fov = (Math.atan(half) * 360) / PI; cam.setViewOffset(1000 * cam.aspect, 1000, 500 * cam.aspect * padRight, 500 * (padLow - padTop), 1000 * cam.aspect, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  // Phim dựng cho màn ngang; trang này hay cầm dọc nên thu cho vừa bề ngang phần trống
  const WIDE = 2;
  function screen(dt, fx) {
    film.t += dt; const real = cam.aspect; if (film.t >= film.len + film.them) return next(); cam.clearViewOffset(); cam.aspect = WIDE; stage.main.scene = cuts.update(film.them > 1 ? film.t : Math.min(film.t, film.len), cam, stage.post) ?? scene; stage.post.uBars.value = 0; cam.aspect = real;
    const free = 1 - padTop - padLow, W = (real * (1 - padRight)) / free, half = (Math.tan((cam.fov * PI) / 360) * Math.max(1, WIDE / W)) / free; cam.fov = (Math.atan(half) * 360) / PI; cam.setViewOffset(1000 * real, 1000, 500 * real * padRight, 500 * (padLow - padTop), 1000 * real, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cuts.fit(cam);
    men.forEach((M, i) => U.uFeet.value[i].copy(M.fig.root.position)); fx.sync(m, 0, 0, dt, dt); stage.lens(cuts.lenses); cuts.setPx(stage.px());
  }
  const both = () => { if (mode === 'both') ver = 'cu'; begin(); };
  return {
    sides, body, quen(id) { for (const k in bodies) if (k.startsWith(id + '/')) { bodies[k].fig.root.removeFromParent(); bodies[k].fig.root.traverse((o) => o.skeleton?.dispose()); delete bodies[k]; } }, get ver() { return ver; }, get skill() { return skill; }, get hero() { return hero; }, get age() { return t; }, get match() { return m; }, onTurn(f) { turn = f; }, onEvent(f) { log = f; },
    who(h) { hero = h; if (!ACT[h][skill]) skill = 'z'; both(); }, pick(k) { pickKey = k; if (k !== 'all') skill = k; both(); }, show(k) { mode = k; ver = k === 'both' ? 'cu' : k; begin(); }, side(k) { role = +k; both(); }, ground(k) { world = k; both(); }, pace(k) { slow = k; },
    near(on) { close = on; }, // lại gần để soi động tác và nét mặt
    drag(dx, dy) { spin += dx; tip = clamp(tip + dy, -0.15, 0.7); }, pad(a, b, c) { padTop = a; padLow = b; padRight = c; }, start: begin,
    step(raw) {
      const dt = raw * slow, { fx } = sides[ver]; time += dt; U.uTime.value = time; if (film) return screen(dt, fx); acc = Math.min(acc + dt, 0.12); fx.look(spin); while (acc >= DT) { acc -= DT; tick(fx); if (film) return screen(0, fx); if (t > ACT[hero][skill].end) return next(), this.step(0); }
      const back = freeze > 0 ? 0 : 1 - acc / DT, d = freeze > 0 ? 0 : dt; m.f.forEach((f, i) => { pose(men[i], f, i, back, d); U.uFeet.value[i].copy(men[i].fig.root.position); }); puppet(men[role], back, d); follow(dt); fx.sync(m, 0, back * DT, d, dt); stage.lens(fx.lenses);
    },
    render() { const r = men[0].fig.root.position; sides[ver].fx.setPx(stage.px()); tint(r.x, r.z); shade.draw(men.map((M) => M.fig.root)); stage.render(); },
  };
}
