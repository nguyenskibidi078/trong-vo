// Dâng Nước của Long Vương: nước quanh người dựng thành rồng, biển đêm nứt ra cho con rồng lớn vươn qua vầng trăng, rồng cúi xuống nhìn kẻ địch, im một nhịp rồi đớp, ngậm bay lên trăng và lao xuống sân.
// Dài đúng bằng phim thường (RULES.cut) nên online không lệch nhịp
import * as THREE from 'three';
import { PI, S, K, V, backdrop, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { strip } from './cutkit.js';
import { U, shared } from './glsl.js';
import { BIEN, BIEN_F, BIEN_V, MUA_F, MUA_V, SKY, SKY_F } from './phim-thuy.js';

const TROI = 0.86, NHIN = 1.86, NIN = 2.56, DOP = 2.78, LAO = 3.62, SAP = 4.12, LEN = 5;
export const SCORE = { 'thuy-long+': [[[0, 'thuyf@thuy-long', 0.7], [0.30, 'thunder', 0.8, -0.3], [TROI, 'gam@thuy-long', 0.9, 0.2, 0.8], [TROI, 'slam', 0.5], [1.3, 'thunder', 0.5, 0.4, 1.2], [NHIN, 'thuyv@thuy-long', 0.6, -0.2, 0.7], [NHIN + 0.2, 'thunder', 0.6, 0.3], [DOP, 'gam@thuy-long', 1, 0, 1.1], [DOP + 0.03, 'bite', 0.9, 0, 0.8], [DOP + 0.05, 'thuyf@thuy-long', 0.7], [LAO, 'dive', 0.9, 0, 1.4], [SAP, 'slam@thuy-long'], [SAP, 'trong', 0.9], [SAP + 0.05, 'thuyx@thuy-long', 0.7]], [NIN, DOP], LEN] };
const di = (...P) => { const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); return (u, p) => c.getPoint(clamp(u), p); };

export const buildLong = (o) => reel({ ...o, len: LEN }, (C) => {
  const { art, fx } = C, k = fx.kit('thuy-long'), sky = backdrop(SKY_F, SKY), a = V(), b = V(), c = V(), P = V(), Hd = V();
  const bien = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 150, 150).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: shared(BIEN), vertexShader: BIEN_V, fragmentShader: BIEN_F })); bien.frustumCulled = false;
  const M = shared({ uDrop: { value: 0 }, uLen: { value: 0.6 }, uWide: { value: 0.006 }, uBox: { value: V(16, 12, 16) }, uTone: { value: V(0.2, 0.3, 0.34) } }), rain = strip(700, 1, { uniforms: M, vertexShader: MUA_V, fragmentShader: MUA_F });
  // con: rồng nhỏ quấn quanh người, to: con rồng lớn. Đường bơi đặt lại mỗi cảnh, mõm đi trước, thân nối theo
  let way = (s, t, p) => p.set(0, 0, 0); const con = k.rong(false, { w: 1.5, len: 9, phim: true, way: (s, t, p) => { const e = con.userData.e - s * 0.85, q = e * 9.5; return C.at(p, -6 + K(q) * (1.15 - 0.25 * e), S(q) * (1.15 - 0.25 * e), -0.5 + 3.6 * e); } }), to = k.rong(false, { w: 13, len: 64, phim: true, way: (s, t, p) => way(s, p) }), L = to.material.uniforms; con.userData.e = 0;
  const chau = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 } }, vertexShader: 'varying float vF; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vF=max(dot(normalize(normalMatrix*normal),normalize(-p.xyz)),0.); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float uK; varying float vF; void main(){ gl_FragColor=vec4((vec3(.35,1.5,1.9)*pow(max(vF,1e-3),2.5)+vec3(1.8,2.,2.)*pow(max(vF,1e-3),14.))*uK,1.); }' })); chau.renderOrder = 7;
  const curve = {}; let order = 0; const floor = C.floor;
  const bam = (u0, span, f) => { way = (s, p) => f(u0 - s * span, p); };
  const tia = (n, r, v) => { for (let i = 0; i < n; i++) { const p = L.uP.value[1 + Math.floor(Math.random() * 11)]; if (p.y > C.up + 1) k.giot(3, [p.x, p.y, p.z], v ?? [0, -1, 0], 1.6, { box: r, life: [0.6, 1.3], size: [0.10, 0.34], g: 9 }); } };

  C.cue(0.05, () => { k.wet({ x: C.at(a, -6).x, y: 0, z: a.z }, 4, 2.6); k.an(false, { x: a.x, y: 0, z: a.z }, 2.6, 1.6); });
  C.every(0.1, TROI, () => { k.vang(1, C.arr(-6 + Math.random() - 0.5, Math.random() - 0.5, 0.3), [0, 5, 0]); });
  C.cue(TROI + 0.02, () => { const p = C.at(V(), 24, -2, 0.5); k.tung('vanh', p, 2.6, { rate: 0.9 }); k.mist(16, p.toArray(), { box: 7, v: [0, 3, 0], size: [2.5, 5], life: [0.8, 1.5] }); });
  C.every(TROI, NHIN, () => tia(4, 2.4)); C.every(NHIN, NIN, () => tia(3, 1.0, [0, -2, 0]));
  C.cue(DOP + 0.06, () => { const e = C.at(V(), 0, 0, 0.6); k.tung('vanh', e, 2.6, { rate: 1.6 }); k.giot(130, e.toArray(), [0, 18, 0], 3, { box: 2, up: true, life: [0.8, 1.6], size: [0.1, 0.36], g: 13 }); k.ngoc(40, e.toArray(), 14); art.loe(e.x, e.y + 1, e.z, 4, [0.8, 2.0, 2.3], 0.2); });
  C.every(DOP, LAO, () => tia(4, 1.6, [0, 2, 0]));
  C.cue(SAP, () => { const e = { x: C.E.x, y: 0, z: C.E.z }; k.tung('vanh', e, 0.75, { rate: 1.6 }); k.wet(e, 7, 4); k.an(false, e, 6.4, 1.9, { hot: 1.3 }); for (let i = 0; i < 3; i++) k.vot(false, e, { h: 7.5, r: 1.7, w: 1.7, len: 6.5, life: 1.05, a0: i * 2.094, out: 1.3 }); art.loe(e.x, 1, e.z, 4, [1.5, 1.5, 1.0], 0.22); k.vang(90, [e.x, 0.6, e.z], [0, 11, 0], { box: 1.6, speed: [2, 9] }); k.giot(90, [e.x, 0.8, e.z], [0, 11, 0], 2.4, { box: 1.6, up: true, life: [0.7, 1.5], size: [0.09, 0.32] }); art.slabs(e, 3.4, { n: 9 }); art.rubble(12, e, 1.2); });

  return {
    props: [sky, bien, rain, con, to, chau], tune: 'thuy-long+',
    start() { order = floor?.renderOrder ?? 0; M.uDrop.value = 0;
      C.up = 500; const Y = (x, s, y) => C.at(V(), x, s, y); // các đường bơi, tính theo trục hai người
      curve.vuon = di(Y(30, 3, -46), Y(27, 1, -20), Y(24, -5, 0), Y(26, 9, 13), Y(38, 11, 24), Y(44, -6, 31), Y(33, -15, 27), Y(22, -4, 24), Y(15, 3, 21));
      curve.cui = di(Y(-34, -26, -30), Y(-33, -22, -10), Y(-28, -15, 8), Y(-20, -7, 16), Y(-12.5, -1.5, 15), Y(-9.2, 0, 9.5), Y(-6.2, 0, 5.0), Y(-2.6, 0, 2.7));
      curve.dop = di(Y(-40, -14, -10), Y(-28, 4, 10), Y(-16, 3, 17), Y(-7, 0.4, 9.5), Y(-3, 0, 4), Y(1.5, 0, 1.4), Y(7, 0, 5), Y(10, 1, 15), Y(9, 2, 30), Y(5, 0, 46), Y(-4, -4, 60));
      curve.lao = di(Y(2, 14, 30), Y(6, 10, 52), Y(5, 0, 62), Y(1, -5, 54), Y(-0.5, -2, 40), Y(0, 0, 24), Y(0, 0, 9), Y(0, 0, -8)); C.up = 0; },
    update(t, cam, post) {
      const hero = C.hero, foe = C.foe; C.land(0, t, 0.25); hero.cloakU.uSpeed.value = 3; hero.cloakU.uLift.value = 0.6; SKY.uUnder.value = SKY.uBolt.value = SKY.uGone.value = 0; SKY.uMoonR.value = 0.12; BIEN.uHoleR.value = 0; if (floor) floor.renderOrder = -5; L.uMu.value = 0; L.uHot.value = 0; L.uFade.value = 1;
      const wet = (x) => { rain.visible = true; M.uLen.value = 0.75; M.uWide.value = 0.0055; M.uTone.value.set(0.16, 0.25, 0.30); M.uDrop.value += C.dt * x; }, bolt = (t0, x, y, seed) => { const q = t - t0; if (q > 0 && q < 0.34) { SKY.uBolt.value = (q < 0.06 ? 1 : q < 0.10 ? 0.25 : 0.85 * Math.exp(-(q - 0.10) * 11)) * (C.jolt ? 1 : 0.4); C.at(SKY.uBoltD.value, x, y, 0).sub(C.E).setY(0).normalize(); SKY.uBoltS.value = seed; } }, night = (x, y, h) => { C.at(SKY.uMoonD.value, x, y, 0).sub(C.E).setY(0).normalize().setY(h).normalize(); };
      const sea = (x, side, r) => { C.bare(true); C.up = 500; sky.visible = bien.visible = true; C.at(bien.position, 0, 0, 0); BIEN.uHoleP.value.copy(C.at(b, x, side)); BIEN.uHoleR.value = r; L.uMu.value = 0.0052; };

      if (t < TROI) { // nước quanh chân dựng thành rồng, quấn lên người
        const q = t / TROI, e = ss(0.30, 1, q); sky.visible = true; night(-1, 0.42, 0.34); bolt(0.34, -1, -0.5, 1); C.dark(0.72); wet(0.9); C.put(hero, C.at(a, -6)); C.put(foe, C.E, PI); C.act(foe, {}); C.play(hero, { raise: ss(0.25, 0.9, q) }, [[0, { np: 14, nw: 0 }], [0.3, { np: 8 }], [0.62, { np: -12 }]], t); if (hero.jade) hero.jade.uniforms.uGlow.value = 1.4 * e;
        con.visible = true; con.userData.e = mix(0.05, 1.30, out(q, 1.6)); set(con, 'uHot', 0.6); hero.head.getWorldPosition(Hd); C.lens(cam, C.at(b, -6 + mix(1.9, 3.3, e), mix(0.7, 1.0, e), mix(1.35, 0.42, e)), c.copy(Hd).setY(Hd.y + mix(-0.12, 0.22, e)), mix(36, 52, e), mix(-0.05, 0.05, q), 0.05 * e); C.ring(C.xyz(-6).x, C.xyz(-6).z, Math.max(0, t - 0.2), 26); C.flash(post, 0.10 * SKY.uBolt.value + 0.35 * ss(TROI - 0.07, TROI, t));
      } else if (t < NHIN) { // biển đêm: rồng lớn vươn lên qua vầng trăng, người đứng trên sóng vẫy đao
        const q = lin(TROI, NHIN, t); sea(24, -5, 1.5 + 13 * q); night(1, 0.10, 0.34); SKY.uMoonR.value = 0.26; C.dark(0.45); wet(1.5); bolt(1.32, 1, -0.55, 3); to.visible = true; L.uLen.value = 92; L.uW.value = 15; bam(mix(0.36, 0.99, out(q, 1.5)), 0.72, curve.vuon); L.uHot.value = -0.5;
        C.put(hero, C.at(a, -6.2, 0, 1.15 + 0.25 * S(t * 2.4))); C.act(hero, { raise: 1 }); hero.cloakU.uLift.value = 1.2; foe.root.visible = false; C.lens(cam, C.at(b, -10.4 + 0.9 * q, 1.5, 1.5), C.at(c, 24, -1, mix(7, 15.5, ss(0, 0.8, q))), mix(50, 58, q), 0.03, 0.5 * Math.exp(-q * 5)); C.flash(post, 0.35 * (1 - lin(TROI, TROI + 0.1, t)) + 0.1 * SKY.uBolt.value);
      } else if (t < DOP) { // rồng cúi xuống sát mặt kẻ địch, ngọc trong miệng sáng dần; im một nhịp
        const q = lin(NHIN, NIN, t), z = lin(NIN, DOP, t); sea(-20, 0, 6); night(-0.05, -1, 0.30); SKY.uMoonR.value = 0.34; C.dark(0.45); wet(t < NIN ? 1.5 : 0.02); bolt(NHIN + 0.22, 0.7, -1, 5); to.visible = true; L.uLen.value = 78; L.uW.value = 11.5; bam(mix(0.90, 0.985, out(q, 2)) + 0.004 * S(t * 3) - 0.03 * z * z, 0.84, curve.cui); L.uHot.value = -1.25 + 0.2 * q + 0.9 * z;
        hero.root.visible = false; C.put(foe, C.at(a, 0.9, 0, 0.75), PI); C.play(foe, { hurt: 0.4 * q }, [[NHIN, { np: -6 }], [NIN, { np: -16, hz: -0.14, tp: -14 }]], t); C.lens(cam, C.at(b, -1.2 - 0.8 * q, 8.6 - 1.4 * q, 1.45), C.at(c, mix(-3.4, -2.9, q), 0, mix(4.6, 3.3, q)), mix(64, 56, q) - 6 * z, -0.03, 0.12 * q * (1 - z));
        to.uon(0); const h = L.uP.value[1], g = L.uP.value[2]; chau.visible = true; chau.position.copy(h).lerp(g, 0.42); chau.position.y -= 0.75; chau.scale.setScalar(0.2 + 0.3 * q + 0.9 * z); chau.material.uniforms.uK.value = 0.35 + 0.35 * q + 1.2 * z * z; C.flash(post, 0.1 * SKY.uBolt.value + 0.4 * ss(DOP - 0.05, DOP, t)); post.uTeal.value = 0;
      } else if (t < LAO) { // đớp rồi ngậm bay thẳng lên trăng
        const q = lin(DOP, LAO, t), u = mix(0.44, 0.93, q ** 0.82); sea(0, 0, 0.5 + 16 * q); night(0.05, 1, 0.62); SKY.uMoonR.value = 0.34; C.dark(0.4); wet(1.6); to.visible = true; L.uLen.value = 84; L.uW.value = 11.5; bam(u, 0.60, curve.dop); L.uHot.value = 0.1; hero.root.visible = false;
        curve.dop(u + 0.012, P); C.put(foe, P, 1.5 * q, -1.2, 0.6); C.act(foe, { limp: 1 }); foe.root.scale.setScalar(1.5); C.lens(cam, C.at(b, 5 - 3 * q, -13 - 17 * ss(0, 0.45, q), 2.0), C.at(c, 3, 0, mix(4, 21, ss(0.05, 0.8, q))), mix(66, 62, q), 0.10 * (1 - q), 0.55 * Math.exp(-q * 5)); C.flash(post, 0.4 * (1 - lin(DOP, DOP + 0.10, t)));
      } else if (t < SAP) { // quay đầu lao thẳng xuống
        const q = lin(LAO, SAP, t), u = mix(0.60, 0.98, q ** 1.25); C.bare(true); C.up = 500; sky.visible = true; night(0.30, -1, 1.15); SKY.uMoonR.value = 0.34; C.dark(0.4); wet(1.7); to.visible = true; L.uLen.value = 76; L.uW.value = 13; bam(u, 0.6, curve.lao); L.uHot.value = -1.1; L.uMu.value = 0.004; hero.root.visible = foe.root.visible = false;
        curve.lao(u, P); C.lens(cam, C.at(b, -7, 12.5, 1.2), c.copy(P).setY(Math.max(3, P.y + 1.5)), mix(58, 70, q * q), 0.08 * q, 0.2 + 0.5 * q); post.uFlood.value = 1.05 * ss(0.74, 1, q); C.flash(post, 0.5 * ss(0.9, 1, q));
      } else { // rồng vỡ thành lũ giữa sân, ba con rồng nước vọt lên rồi tan
        const x = t - SAP, w = lin(SAP, 4.7, t); sky.visible = t < 4.96; SKY.uGone.value = 1.1 * ss(4.40, 4.96, t); night(1, 0.3, 0.30); C.dark(0.70 * (1 - ss(4.5, 4.95, t))); if (floor && !sky.visible) floor.renderOrder = -20; C.put(hero, C.A); C.play(hero, { raise: 1 - ss(0.12, 0.5, x) }, [[SAP, { np: 4 }], [4.6, { np: 8 }], [4.95, {}]], t); const d = lin(0, 0.42, x); C.put(foe, C.at(a, 0.4 * d, 0, 0.18 + 2.6 * (1 - d * d)), PI + 1.4 * d, -0.6 - 0.92 * d); C.act(foe, { limp: 1 - 0.45 * d });
        C.lens(cam, ...C.duo(cam, w, { back: 3.0, side: 1.3, h: 1.2 }), 0, 0.5 * Math.exp(-x * 6)); C.home(cam, ss(4.58, LEN, t)); post.uFlood.value = 1.05 * (1 - out(x / 0.45, 2)); post.uClear.value = 0.9; wet(1.6); M.uTone.value.multiplyScalar(1 - ss(4.4, 4.75, t)); rain.visible = t < 4.75; C.ring(C.E.x, C.E.z, x, 30); C.smear(cam, post, C.at(b, 0, 0, 1), 0.08 * Math.exp(-x * 9)); C.flash(post, 0.4 * (1 - lin(0, 0.14, x)));
      }
    },
    end() { if (floor) floor.renderOrder = order; },
  };
});
