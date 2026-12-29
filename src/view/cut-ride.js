import * as THREE from 'three';
import { OPT, U, shared } from './glsl.js';
import { fabled } from './legend.js';
import { pose } from './moves.js';
import { EMBERS, flames } from './cut-sky.js';
import { V, buildBurst, lin, ss } from './cutkit.js';

// Lên Ngựa Bốc Cháy: ngựa sắt phi tới bên người, bờm bắt lửa, giáo hoá bó tre trong lửa, Gióng nhảy phốc lên yên, ngựa chồm rồi nện vó. end khớp RULES.cut.mount
export const RIDE = { stop: 0.42, fire: 0.72, forge: 1.24, leap: 1.5, sit: 1.8, stomp: 2.16, end: 2.6 };
const SIZE = 1.2, SEAT = 1.17; // khớp cỡ ngựa và độ cao yên trong trận, hết cảnh thì hình nối liền

export function buildRide(scene) {
  const F = RIDE, u = shared({ uHeat: { value: 1 }, uRim: { value: -0.28 } }), horse = fabled('iron', { hot: 0 }), burst = buildBurst(EMBERS); let S = horse.material.uniforms; const dress = (art, k) => { const n = k.models.iron({ foe: false, hot: 0 }); horse.geometry = n.geometry; horse.material = n.material; S = n.material.uniforms; }; horse.visible = false; horse.scale.setScalar(SIZE); horse.rotation.order = 'YXZ';
  const whirl = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => { const s = i / 23; return new THREE.Vector2(1.1 + 2.4 * s ** 1.6, s * 5); }), 44), flames(u)); whirl.frustumCulled = false; whirl.visible = false; scene.add(horse, whirl, burst.m); // lốc lửa loe miệng quấn quanh người và ngựa
  let hero, face = 0; const H = V(), f = V(), r = V(), a = V(), b = V(), at = (out, x, side, y) => out.copy(H).addScaledVector(f, x).addScaledVector(r, side).setY(H.y + y), age = (x) => { burst.uniforms.uAge.value = x; burst.m.visible = x > 0 && x < 3.4; };
  return {
    dress,
    setPx(px) { burst.uniforms.uPx.value = px; },
    start(h, e) { hero = h; H.copy(h.root.position); f.copy(e.root.position).sub(H).setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x); face = Math.atan2(f.x, f.z); burst.m.position.copy(H); whirl.position.copy(H); },
    update(t, cam, post) {
      const T = U.uTime.value, jolt = OPT.calm ? 0 : 1, shake = (k) => jolt * k * (Math.sin(t * 97) + Math.sin(t * 61 + 2)) * 0.5, beside = t < F.leap ? 1.75 : 0, hot = ss(F.fire - 0.12, F.fire + 0.22, t), forged = ss(F.forge - 0.16, F.forge + 0.16, t), sat = lin(F.leap, F.sit, t), rear = ss(F.sit - 0.16, F.sit + 0.1, t) * (1 - lin(F.stomp - 0.16, F.stomp, t) ** 2), hit = t - F.stomp;
      U.uDark.value = 0.5 * ss(0, 0.4, t) * (1 - ss(F.stomp, F.end, t)); U.uRing.value.forEach((q, i) => { const g = (hit > 0 ? hit : t - F.fire) - i * 0.09; q.set(H.x, H.z, Math.max(0, g) * (hit > 0 ? 30 : 16), g > 0 ? (hit > 0 ? 2.6 : 1.4) * Math.exp(-g * 3) : 0); });

      // Ngựa: phi tới rồi ghì vó, bờm bắt lửa, chồm lên khi có người, nện vó xuống
      const run = 1 - (1 - lin(0, F.stop, t)) ** 1.6, neigh = Math.sin(Math.PI * lin(F.stop, 1.05, t)) * 0.34, lean = Math.max(rear * 0.8, t < F.leap ? neigh : 0);
      at(horse.position, -13 * (1 - run), beside, Math.sin(lean) * 0.85 * SIZE); horse.rotation.set(-lean, face, 0); horse.visible = true; S.uT.value = t < F.stop ? t * 24 : F.stop * 24 + (t - F.stop) * 1.5; S.uQ.value = Math.min(1, lean * 1.7); S.uHot.value = hot;

      // Gióng: chống giáo gọi lửa, giáp rực lên, giáo thành bó tre, rồi nhảy phốc lên yên
      hero.form(forged); hero.root.visible = true; hero.cloakU.uSpeed.value = 3; hero.cloakU.uLift.value = 0.4 + 0.6 * Math.sin(Math.PI * sat);
      if (t < F.leap) { at(hero.root.position, 0, 0, 0); hero.root.rotation.set(0, face, 0, 'YXZ'); pose(hero, { act: { key: 'ignite', wu: ss(0, 0.5, t), sw: t < 1.05 ? 0 : 0.02 + 0.5 * lin(1.05, F.leap, t), a: 1, h: 0.2 } }, T); }
      else { const k = ss(0, 1, sat); at(hero.root.position, -0.6 * (1 - k), -1.9 * (1 - k), SEAT * k + 1.5 * Math.sin(Math.PI * k) + Math.sin(lean) * 0.85); hero.root.rotation.set(-lean * 0.7, face, 0, 'YXZ'); pose(hero, sat < 1 ? { act: { key: 'bound', wu: 1, sw: 0.1 + 0.3 * sat, a: 1 } } : { seat: true, act: { key: 'sweepV', wu: 1, sw: hit > 0 ? 0.3 : 1e-4, a: hit > 0 ? 1 - ss(0.1, 0.4, hit) : 1 } }, T); }

      whirl.visible = t > F.forge - 0.2 && t < F.end; whirl.rotation.y = -t * 7; const w = t < F.leap ? 0.75 : 1.5 + 0.8 * lin(F.sit, F.end, t); whirl.scale.set(w, t < F.leap ? 0.62 : 0.9, w); u.uHeat.value = t < F.leap ? 0.8 * ss(F.forge - 0.2, F.forge, t) : 0.9 * (1 - ss(F.sit, F.stomp + 0.1, t));

      cam.up.set(0, 1, 0);
      if (t < 0.5) { const k = ss(0, 0.5, t); at(cam.position, 5.6 - 1.1 * k, -1.5, 0.55); at(a, -1.5, 0.75, 1.55); a.y += shake(0.10 * run); cam.lookAt(a); cam.fov = 58; }
      else if (t < 1.05) { const k = lin(0.5, 1.05, t); at(cam.position, 4.6 - 0.5 * k, 5.9 - 0.5 * k, 2 + 0.2 * k); horse.updateMatrixWorld(); horse.localToWorld(a.set(0, 1.95, 0.75)); a.y += shake(0.10 * hot); cam.lookAt(a); cam.fov = 40; }
      else if (t < F.leap) { const k = lin(1.05, F.leap, t); at(cam.position, 3.3 - 0.4 * k, -1.35, 0.75 + 0.2 * k); at(a, 0, 0.15, 1.55 + 0.25 * k); a.x += shake(0.05); cam.lookAt(a); cam.fov = 50; }
      else if (t < 2.02) { const k = lin(F.leap, 2.02, t); at(cam.position, 5.4 - 0.7 * k, -5.6 + 0.8 * k, 0.6 + 0.3 * k); at(a, 0.2, 0, 1.9 + 0.7 * k); a.y += shake(0.08); cam.lookAt(a); cam.fov = 56; }
      else { const k = ss(2.02, F.end, t), j = hit > 0 ? jolt * Math.exp(-hit * 8) : 0; at(cam.position, -5.4 - 1.2 * k, 2.6 - 1.1 * k, 0.9 + 1.9 * k); at(a, 2.5, 0.3, 2.2 - 0.3 * k); a.y += Math.sin(t * 80) * j * 0.4; cam.lookAt(a); cam.fov = 55 + 10 * j; }
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();

      post.uBars.value = ss(0, 0.14, t) * (1 - ss(2.3, F.end, t)); const wink = (c, q) => Math.exp(-(((t - c) / q) ** 2)); post.uFlash.value = (OPT.calm ? 0.1 : 0.25) * (wink(F.fire, 0.045) + wink(F.forge, 0.05)) + (hit > 0 ? (OPT.calm ? 0.1 : 0.25) * Math.exp(-hit * 12) : 0); post.uBlack.value = 0;
      at(b, 0, 0, 0.6).project(cam); post.uHit.value.set(b.x / 2 + 0.5, b.y / 2 + 0.5, b.z < 1 && jolt && hit > 0 ? 0.2 * Math.exp(-hit * 8) : 0, 0); age(hit > 0 ? hit : t - F.fire);
      return scene;
    },
    end() { horse.visible = whirl.visible = burst.m.visible = false; U.uDark.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); hero.root.position.copy(H); hero.root.rotation.set(0, 0, 0); },
    after: (x) => age(x - 0.36), // cutkit tính từ 0,8 giây, tàn lửa ở đây mới bay được 0,44
  };
}
