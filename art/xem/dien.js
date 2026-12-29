// Hai bản của một tướng cùng diễn một trò trên sân thật. Cách tính chân, đà, choáng chép đúng main.js để so cho công bằng
import * as THREE from 'three';
import { U } from '../../src/view/glsl.js';
import { compose, createFlow, fade, lasts, solve, stride } from '../../src/view/moves.js';
import { createLife } from '../../src/view/motion.js';
import { createShade, tint } from '../../src/view/light.js';
import { RULES } from '../../src/sim/data.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// đòn thường và dáng tung chiêu của từng tướng, lấy theo CHAIN và POSE trong main.js
const COMBO = { thuy: ['cutR', 'cutL', 'spin', 'cutV'], hoa: ['inkR', 'inkL', 'spin', 'cutV'], ho: ['cutR', 'cutL', 'spin', 'cleave'], giong: ['stabA', 'cutL', 'spin', 'cutV'], son: ['cutR', 'cutL', 'spin', 'cleave'] };
const SKILL = { thuy: ['stir', 'heave', 'cutR', 'cutL', 'cutV'], hoa: ['flick', 'paint', 'rise', 'stroke'], ho: ['reap', 'gape', 'eclipse', 'push'], giong: ['stabC', 'rally', 'wheel', 'hurl'], son: ['loose', 'heave', 'cleave', 'uplift'] };
const WIND = { heave: 0.5, stir: 0.3, paint: 0.7, gape: 0.7, eclipse: 0.4, stroke: 0.5, push: 0.5, uplift: 0.5, wheel: 0.2, rally: 0.25, hurl: 0.3, reap: 0.2, loose: 0.2, cleave: 0.25, flick: 0.15, stabC: 0.15 };
export const HEFT = { thuy: 1, hoa: 0.9, ho: 1.12, giong: 1, son: 1.16 }; // tướng nặng thì đà trễ hơn
export const ACTS = { auto: 'Tự diễn', idle: 'Đứng', run: 'Chạy', jump: 'Nhảy', dash: 'Né', hit: 'Đánh', skill: 'Chiêu', hurt: 'Trúng đòn' };
const TOUR = [['idle', 2.6], ['run', 3.6], ['hit', 2.7], ['idle', 0.9], ['jump', 1.7], ['dash', 1.1], ['skill', 3.2], ['hurt', 1.5], ['idle', 1.2]];
const PATH = 9, MID = new THREE.Vector3(0, 0, 14); // chạy vòng tròn trong miền sơn mài

export function createShow(stage, figs, id = 'thuy') { // figs: [bản đang chơi, bản mới]
  const { scene, cam } = stage, shade = createShade(stage.renderer), look = new THREE.Vector3(), want = new THREE.Vector3(), centre = new THREE.Vector3(), side = new THREE.Vector3(), n = new THREE.Vector3(), eye = new THREE.Vector3();
  let men = []; function cast(list, name) { for (const M of men) M.fig.root.visible = false; id = name; men = list.map((fig, i) => { if (!fig.root.parent) scene.add(fig.root); return { fig, i, x: 0, z: 0, walk: 0, run: 0, air: 0, vy: 0, y: 0, land: 0, dash: null, hurt: 0, jerk: 0, stun: 0, g: null, list: [], flow: createFlow(), life: i ? createLife(HEFT[id]) : null }; }); }
  cast(figs, id);
  let act = 'auto', rise = 0, burst = 0, leg = 0, left = 0, now = '', go = 0, speed = 0, turn = PI, gap = 0, t = 1, spin = 0, tip = 0, near = 0, nearTo = 0, view = 'both', first = true, start = true, padTop = 0, padLow = 0, padRight = 0;
  const swing = (M, key) => { M.g = { key, t: 0, wu: WIND[key] ?? 0.07, go: false }; M.flow.cut(24); };
  function begin(name) {
    now = name; go = name === 'run' ? 1 : 0; gap = 0; if (name === 'dash') burst = 0.2;
    for (const M of men) { M.list = []; if (name === 'hit') M.list = [...COMBO[id]]; if (name === 'skill') M.list = [...SKILL[id]]; if (name === 'jump' && M.y <= 0) { M.vy = RULES.jump; M.up = true; M.flow.cut(20); } if (name === 'dash') { M.dash = { t: 0 }; M.g = null; M.flow.cut(34); } if (name === 'hurt') { M.stun = 0.34; M.jerk = 1; M.g = null; M.flow.cut(30); } }
  }
  function direct(dt) {
    if (act === 'auto') { if ((left -= dt) <= 0) { const [k, s] = TOUR[leg++ % TOUR.length]; left = s; begin(k); } return; }
    if (['jump', 'dash', 'hit', 'skill', 'hurt'].includes(act) && men.every((M) => !M.g && !M.dash && !M.list.length && !M.up && M.stun <= 0) && (gap += dt) > (act === 'hurt' ? 0.8 : 0.55)) begin(act); // bấm một lần thì diễn lặp lại
  }
  function play(M, dt) {
    const F = M.fig, to = (q, goal, rate) => q + (goal - q) * (1 - Math.exp(-dt * rate)), rad = PATH + side.dot(n) * (M.i ? 1 : -1) * (view === 'both' ? 1 : 0), v = (speed * rad) / PATH;
    if (M.up) { M.vy -= RULES.gravity * dt; M.y += M.vy * dt; if (M.y <= 0) { M.land = clamp(-M.vy / 13); M.y = 0; M.up = false; M.flow.cut(26); } }
    M.land *= Math.exp(-dt * 8.5); M.air = to(M.air, M.up ? 1 : 0, M.up ? 17 : 24); if (M.dash && (M.dash.t += dt) > 0.36) M.dash = null; M.stun -= dt; const stun = M.stun > 0; M.hurt = to(M.hurt, stun ? 1 : 0, stun ? 30 : 12); M.jerk *= Math.exp(-dt * 9);
    M.run = to(M.run, clamp(stun || M.dash ? 0 : v / 7), M.g ? 5 : 11); if (!M.up) M.walk += (dt * v * 2 * PI) / stride(M.run);
    if (!M.g && M.list.length && !stun) swing(M, M.list.shift());
    let a = null; if (M.g) { const G = M.g; G.t += dt; if (!G.go) { a = { key: G.key, wu: clamp(G.t / G.wu), sw: 0, h: G.t }; if (G.t >= G.wu) { G.go = true; G.t = 0; M.flow.cut(42); } } else { const sw = clamp(G.t / lasts(G.key)); a = { key: G.key, wu: 1, sw: Math.max(sw, 1e-4), a: fade(G.key, sw) }; if (sw >= 1 || (M.list.length && sw > 0.7)) M.g = null; } }
    const r = F.root; r.position.set(centre.x, M.y, centre.z); if (view === 'both') r.position.addScaledVector(side, M.i ? 1 : -1); r.rotation.set(0, turn, 0, 'YXZ'); r.visible = view === 'both' || (view === 'new') === !!M.i;
    if (!r.visible) return;
    if (F.cloakU) { F.cloakU.uSpeed.value = to(F.cloakU.uSpeed.value, Math.min(v, 14), 9); F.cloakU.uLift.value = M.air * clamp(0.5 - M.vy / 14, 0.2, 1); F.cloakU.uSway.value = to(F.cloakU.uSway.value, 0, 8); }
    const p = { walk: M.walk, run: M.run * (1 - M.air), dir: [0, 1], air: M.air, vy: M.vy, land: M.land, lean: 0, act: a, dash: M.dash && { k: ease(M.dash.t / 0.045) * (1 - ease((M.dash.t - 0.2) / 0.16)), x: 0, z: 1 }, hurt: M.hurt * (0.72 + 0.28 * M.jerk) }, P = M.flow.step(compose(F, p, t), dt); solve(F, M.life ? M.life.step(P, p, dt, t) : P);
  }
  return {
    cast(list, name) { cast(list, name); left = 0; leg = 0; if (act !== 'auto') begin(act); }, get men() { return men; }, get act() { return act; }, get now() { return now; },
    choose(k) { act = k; left = 0; leg = 0; if (k !== 'auto') begin(k); }, see(k) { view = k; }, zoom(k) { nearTo = k; }, drag(dx, dy) { spin += dx; tip = clamp(tip + dy, -0.12, 0.75); }, pad(a, b, c = 0) { padTop = a; padLow = b; padRight = c; }, // phần màn hình bị chữ và nút che
    at(x, z) { MID.set(x, 0, z); first = start = true; },
    step(dt, jumpTo = false) {
      t += dt; U.uTime.value = t; direct(dt); speed += (go * 7 - speed) * (1 - Math.exp(-dt * (go ? 7 : 11))); if (burst > 0) { burst -= dt; speed = 30; } else if (speed > 7.5) speed = 5; turn += (speed / PATH) * dt; rise += (men[1].y * 0.82 - rise) * (1 - Math.exp(-dt * 14)); near += (nearTo - near) * (1 - Math.exp(-dt * 7)); if (jumpTo || first) near = nearTo; first = false;
      n.set(-Math.cos(turn), 0, Math.sin(turn)); centre.copy(MID).addScaledVector(n, PATH); // hướng chạy (sin, cos) vuông góc với n
      const q = ease(near), two = view === 'both', free = 1 - (padTop + padLow), yaw = turn + 0.42 * (1 - q) + (PI - 0.35) * q - spin, thin = clamp((1.15 - cam.aspect * (1 - padRight)) / 0.6); side.set(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(0.92 - 0.16 * thin);
      men.forEach((M) => play(M, dt));
      const fov = 34 + 28 * q, half = Math.tan((fov * PI) / 360), fit = (tall, wide) => Math.max(tall / (half * free), wide / (half * cam.aspect * (1 - padRight))), d = q < 0.01 ? fit(two ? 1.24 : 1.16, two ? 1.58 : 1.0) : (1 - q) * fit(two ? 1.24 : 1.16, two ? 1.58 : 1.0) + q * Math.max(4.6 / Math.sqrt(free), two ? 1.75 / (half * cam.aspect * (1 - padRight)) : 0), up = 0.07 + 0.16 * q + tip;
      if (jumpTo || start) eye.copy(centre); else eye.lerp(centre, 1 - Math.exp(-dt * 18)); start = false; look.copy(eye).setY(1.05 + 0.45 * q + rise); want.set(look.x + Math.sin(yaw) * Math.cos(up) * d, look.y + Math.sin(up) * d, look.z + Math.cos(yaw) * Math.cos(up) * d); cam.position.copy(want); cam.position.y = Math.max(0.25, cam.position.y); cam.fov = fov; cam.lookAt(look); cam.setViewOffset(1000 * cam.aspect, 1000, 500 * cam.aspect * padRight, 500 * (padLow - padTop), 1000 * cam.aspect, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    },
    render() {
      men.forEach((M, i) => { if (M.fig.root.visible) U.uFeet.value[i].copy(M.fig.root.position); else U.uFeet.value[i].set(99, 0, 0); }); tint(centre.x, centre.z); shade.draw(men.map((M) => M.fig.root)); stage.render();
    },
    // chỗ đặt nhãn, tính bằng phần của màn hình
    spot(i, out) { const r = men[i].fig.root; if (!r.visible) return null; n.copy(r.position).setY(0).project(cam); out.x = n.x / 2 + 0.5; out.y = 0.5 - n.y / 2; return out; },
  };
}
