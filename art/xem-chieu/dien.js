// Diễn chiêu của Thủy Tinh bằng luật thật của trận đấu, máy quay và cú khựng hình chép đúng main.js, để bản cũ và bản mới chỉ khác nhau ở hình
import * as THREE from 'three';
import { OPT, U } from '../../src/view/glsl.js';
import { buildEffects } from '../../src/view/effects.js';
import { compose, createFlow, fade, lasts, solve } from '../../src/view/moves.js';
import { createLife } from '../../src/view/motion.js';
import { createShade, tint } from '../../src/view/light.js';
import { createMatch, idle, step } from '../../src/sim/match.js';
import { KITS } from '../../src/sim/data.js';

const PI = Math.PI, DT = 1 / 60, K = KITS.thuy, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const NAME = { all: 'Tất cả', atk: 'Đánh', z: 'Kiếm Ngư', x: 'Bạch Tuộc', c: 'Cá Mập', v: 'Cá Voi', f: 'Dâng Nước' }, FULL = { atk: 'Đánh thường', z: K.z.name, x: K.x.name, c: K.c.name, v: K.v.name, f: K.f.name };
// d: đứng cách nhau, keys: phím ở mỗi nhịp, end: số nhịp của một lượt, off: địch đứng lệch sang bên cho sóng chạy hết đường
const ACT = {
  atk: { d: 3.2, end: 150, keys: (t) => ({ atk: t > 10 && t < 100 }) }, z: { d: 11, end: 105, keys: (t) => ({ z: t === 12 }) }, x: { d: 9, end: 165, keys: (t) => ({ x: t >= 12 && t < 46 }) },
  c: { d: 7, end: 110, keys: (t) => ({ c: t === 12 }) }, v: { d: 9, end: 190, keys: (t) => ({ v: t === 12 }) }, f: { d: 15, off: 7.5, end: 150, keys: (t) => ({ f: t === 12 }) },
};
const POSE = { z: ['cutR', 'cutL', 'cutV'], x: ['stir'], c: ['surf'], v: ['plunge'], f: ['heave'] }, CHAIN = ['cutR', 'cutL', 'spin', 'cutV'], WIND = { z: 0.14, x: 0.3, c: 0.05, v: 0.2, f: 0.4 };
const SPOT = { toi: { at: [0, 12], bias: [0, -999, -999] }, sang: { at: [-13, -7.5], bias: [-4, 8, -999] } };

// figs: { cu: hình cũ, moi: hình mới, son: đối thủ }; water(T): bộ hiệu ứng nước mới
export function createShow(stage, figs, water) {
  const { scene, cam } = stage, shade = createShade(stage.renderer), look = new THREE.Vector3(), want = new THREE.Vector3(), order = Object.keys(ACT);
  const kits = { cu: buildSide(), moi: buildSide(water) }; for (const F of Object.values(figs)) { scene.add(F.root); F.root.visible = false; }
  function buildSide(make) { const g = new THREE.Group(); scene.add(g); const fx = buildEffects(g); return { g, fx, kit: make && fx.install('thuy', make) }; }
  const man = (fig, fresh) => ({ fig, g: null, flow: createFlow(), life: fresh ? createLife() : null, stun: 0, jerk: 0, air: 0, px: 0, py: 0, pz: 0, rise: 0 });
  const bodies = { cu: man(figs.cu), moi: man(figs.moi, true), son: man(figs.son) };
  let m = null, men = [], ver = 'moi', mode = 'both', want1 = 'all', skill = 'v', leg = order.indexOf('v'), role = 0, world = 'toi', slow = 1, t = 0, acc = 0, time = 2, freeze = 0, stop = 0, stopIn = 0, shake = 0, kick = 0, lift = 0, eyeY = 0, spin = 0, tip = 0, padTop = 0, padLow = 0, padRight = 0, turn = null;
  const wind = (M, key, wu) => { M.g = { key, wu, t: 0, go: false }; M.flow.cut(24); }, swing = (M, key) => { M.g = { key, wu: 0, t: 0, go: true }; M.flow.cut(42); };
  const foe = () => m.f[1 - role]; // role: Thủy Tinh là người chơi (0) hay là đối thủ (1)

  function begin() {
    const A = ACT[skill], S = SPOT[world], [x, z] = S.at; U.uBias.value.set(...S.bias); m = createMatch(role ? 'son' : 'thuy', role ? 'thuy' : 'son'); while (m.phase === 'ready') step(m, [idle(), idle()]);
    const off = A.off ?? 0; m.f.forEach((f, i) => Object.assign(f, { x: x + (i === role ? 0 : off), y: 0, z: z + (i ? -1 : 1) * A.d / 2, vx: 0, vy: 0, vz: 0, rage: 100, yaw: i ? PI : 0 }));
    for (const F of Object.values(figs)) F.root.visible = false; for (const k of ['cu', 'moi']) { kits[k].fx.clear(); kits[k].g.visible = k === ver; }
    men = [bodies[role ? 'son' : ver], bodies[role ? ver : 'son']]; men.forEach((M, i) => { M.fig.root.visible = true; Object.assign(M, { g: null, stun: 0, jerk: 0, air: 0, rise: 0, px: m.f[i].x, py: 0, pz: m.f[i].z }); });
    t = acc = freeze = stop = stopIn = shake = kick = lift = eyeY = 0; turn?.(ver, skill);
  }
  function next() { // xem cũ rồi tới mới, xong mới sang chiêu khác
    if (mode === 'both') { ver = ver === 'cu' ? 'moi' : 'cu'; if (ver === 'cu' && want1 === 'all') skill = order[++leg % order.length]; } else { ver = mode; if (want1 === 'all') skill = order[++leg % order.length]; } begin();
  }
  function tick(fx) {
    if (freeze > 0) { freeze--; return; } if (stopIn > 0 && --stopIn === 0) { freeze = stop; stop = 0; }
    m.f.forEach((f, i) => { men[i].px = f.x; men[i].py = f.y; men[i].pz = f.z; }); const inp = [idle(), idle()], a = m.f[role], b = foe(), aim = skill === 'f' ? { x: a.x, y: 0.9, z: a.z + (role ? 10 : -10) } : { x: b.x, y: b.y + 0.9, z: b.z };
    Object.assign(inp[role], ACT[skill].keys(t)); inp[0].yaw = 0; inp[1].yaw = PI; inp[role].aim = aim; inp[1 - role].aim = { x: a.x, y: a.y + 0.9, z: a.z }; step(m, inp); t++;
    for (const e of m.events) {
      if (e.t === 'cut') { t = 1e6; return; } fx.on(e, m, 0); const M = e.by != null ? men[e.by] : null;
      if (e.t === 'swing') wind(M, CHAIN[e.n], 0.07); else if (e.t === 'slash') swing(M, CHAIN[e.n]); else if (e.t === 'cast') wind(M, POSE[e.key][0], WIND[e.key]); else if (e.t === 'fire') { const P = POSE[e.key]; swing(M, P[(e.n ?? 0) % P.length]); if (e.by === 0) kick += { z: -1.2, x: -0.8, c: 5, v: -2.5, f: -4 }[e.key]; }
      else if (e.t === 'hit') { men[1 - e.by].jerk = 1; const big = e.dmg >= 90, mid = e.dmg >= 25; shake = Math.max(shake, big ? 0.95 : mid ? 0.34 : 0.12); stop = Math.max(stop, big ? 9 : e.dmg >= 40 ? 6 : mid ? 4 : 1); stopIn ||= 3; if (mid) kick += big ? -6 : -2; }
      else if (e.t === 'land') shake = Math.max(shake, { whale: 0.7, slam: 1.25 }[e.kind] ?? 0.45);
    }
  }
  function pose(M, f, back, dt) {
    const F = M.fig, r = F.root, to = (q, goal, rate) => q + (goal - q) * (1 - Math.exp(-dt * rate)), k = Math.hypot(f.x - M.px, f.y - M.py, f.z - M.pz) > 2 ? 0 : back;
    M.rise = to(M.rise, f.id === 'thuy' && f.act?.key === 'c' ? 0.6 : 0, 24); r.position.set(f.x + (M.px - f.x) * k, Math.max(0, f.y + (M.py - f.y) * k) + M.rise, f.z + (M.pz - f.z) * k); r.rotation.set(0, f.yaw + PI, 0, 'YXZ'); M.jerk *= Math.exp(-dt * 9); M.stun = to(M.stun, f.stun > 0 ? 1 : 0, f.stun > 0 ? 30 : 12); M.air = to(M.air, f.ground ? 0 : 1, f.ground ? 24 : 17);
    let a = null; if (M.g) { const G = M.g; G.t += dt; if (!G.go) a = { key: G.key, wu: clamp(G.t / G.wu), sw: 0, h: G.t }; else { const sw = clamp(G.t / lasts(G.key)); a = { key: G.key, wu: 1, sw: Math.max(sw, 1e-4), a: fade(G.key, sw) }; if (sw >= 1) M.g = null; } }
    const v = Math.hypot(f.vx, f.vz); if (F.cloakU) { F.cloakU.uSpeed.value = to(F.cloakU.uSpeed.value, Math.min(v, 14), 9); F.cloakU.uLift.value = M.air * clamp(0.5 - f.vy / 14, 0.2, 1); F.cloakU.uSway.value = to(F.cloakU.uSway.value, 0, 8); }
    const p = { walk: 0, run: 0, dir: [0, 1], air: M.air, vy: f.vy, land: 0, lean: 0, act: a, dash: null, hurt: M.stun * (0.72 + 0.28 * M.jerk) }, P = M.flow.step(compose(F, p, time), dt); solve(F, M.life ? M.life.step(P, p, dt, time) : P);
  }
  function follow(dt) {
    const p = men[0].fig.root.position, free = 1 - padTop - padLow, wide = cam.aspect * (1 - padRight) / free, thin = clamp((1.5 - wide) / 1.1), pitch = 0.23 + tip + 0.05 * thin, far = 5.2 + 4.2 * thin, side = 0.75 * (1 - thin), yaw = spin, cp = Math.cos(pitch), fx = -Math.sin(yaw), fz = -Math.cos(yaw); eyeY += (p.y - eyeY) * (1 - Math.exp(-dt * 16));
    look.set(p.x - fz * side, eyeY + 1.65, p.z + fx * side); want.set(look.x - fx * cp * far, Math.max(0.3, look.y + Math.sin(pitch) * far), look.z - fz * cp * far); look.x += fx * cp * 9; look.y -= Math.sin(pitch) * 9; look.z += fz * cp * 9; lift += ((m.f[1].force?.ride ? m.f[1].y * 0.62 : 0) - lift) * (1 - Math.exp(-dt * 9)); look.y += lift;
    shake *= Math.exp(-dt * 6.5); kick *= Math.exp(-dt * 11); const s = OPT.calm ? 0 : shake * 0.17; cam.position.copy(want); cam.position.x += Math.sin(time * 91) * s; cam.position.y += Math.sin(time * 77 + 1) * s; cam.lookAt(look); cam.rotateZ(Math.sin(time * 63) * s * 0.07);
    // Phần màn hình không bị nút che mới là khung hình của trận đấu
    const half = Math.tan(((62 + clamp(kick, -11, 9)) * PI) / 360) / free; cam.fov = (Math.atan(half) * 360) / PI; cam.setViewOffset(1000 * cam.aspect, 1000, 500 * cam.aspect * padRight, 500 * (padLow - padTop), 1000 * cam.aspect, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  return {
    kits, get ver() { return ver; }, get skill() { return skill; }, get age() { return t; }, onTurn(f) { turn = f; },
    pick(k) { want1 = k; if (k !== 'all') skill = k; if (mode === 'both') ver = 'cu'; begin(); }, show(k) { mode = k; ver = k === 'both' ? 'cu' : k; begin(); }, side(k) { role = +k; if (mode === 'both') ver = 'cu'; begin(); }, ground(k) { world = k; if (mode === 'both') ver = 'cu'; begin(); }, pace(k) { slow = k; },
    drag(dx, dy) { spin += dx; tip = clamp(tip + dy, -0.15, 0.7); }, pad(a, b, c) { padTop = a; padLow = b; padRight = c; }, start: begin,
    step(raw) {
      const dt = raw * slow, { fx } = kits[ver]; time += dt; U.uTime.value = time; acc = Math.min(acc + dt, 0.12); fx.look(0); while (acc >= DT) { acc -= DT; tick(fx); if (t > ACT[skill].end) return next(), this.step(0); }
      const back = freeze > 0 ? 0 : 1 - acc / DT, d = freeze > 0 ? 0 : dt; m.f.forEach((f, i) => { pose(men[i], f, back, d); U.uFeet.value[i].copy(men[i].fig.root.position); }); follow(dt); fx.sync(m, 0, back * DT, d, dt); stage.lens(fx.lenses);
    },
    // px: số điểm ảnh mỗi mét, khung hình thu vào phần trống nên phải tính theo góc nhìn vừa đổi
    render() { const r = men[0].fig.root.position; kits[ver].fx.setPx(stage.px()); tint(r.x, r.z); shade.draw(men.map((M) => M.fig.root)); stage.render(); },
  };
}
