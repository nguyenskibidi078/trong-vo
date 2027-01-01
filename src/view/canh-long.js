// Long Vương ngoài trận. Ra sân: rồng nước phá mặt trống vọt lên, cuộn quanh chỗ trống rồi chúi vào giữa, tan ra thành người; sau lưng còn một vòng rồng làm hào quang.
// Kết liễu: rồng trồi lên quấn kẻ thua treo lơ lửng, cúi đầu xuống bên vai chủ, chầu viên ngọc trên tay
import * as THREE from 'three';
import { PI, S, K, V, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { U } from './glsl.js';
import { matNuoc } from './canh-thuy.js';

const CHAU = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 } }, vertexShader: 'varying float vF; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vF=max(dot(normalize(normalMatrix*normal),normalize(-p.xyz)),0.); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float uK; varying float vF; void main(){ gl_FragColor=vec4((vec3(.25,1.1,1.4)*pow(max(vF,1e-3),2.5)+vec3(1.5,1.7,1.7)*pow(max(vF,1e-3),16.))*uK,1.); }' })); m.renderOrder = 7; return m; };
const di = (...P) => { const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); return (u, p) => c.getPoint(clamp(u), p); };

// ---------- Ra sân ----------
const CHUI = 1.62, HIEN = 1.80, VAO = 3.1; // CHUI: rồng lao vào giữa, HIEN: người hiện ra. VAO phải bằng màn ra sân của Thủy Tinh thường
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('thuy-long'), nuoc = matNuoc(C), a = V(), b = V(), c = V(), dia = k.tron(false, 3.4); let u = 0, vong = 0;
  // Đường vọt: từ dưới nước phía xa, lên cao, xoắn hai vòng quanh chỗ người sắp đứng rồi bổ thẳng xuống
  const xoan = (e, p) => { if (e < 0) return C.at(p, -2.6 + e * 2, 1.6, -0.4 + e * 9); const q = e * 2.1 * 2 * PI + 2.6, R = mix(3.1, 1.0, ss(0.1, 0.95, e)), y = e < 0.74 ? mix(-0.4, 4.3, ss(0, 0.74, e)) : mix(4.3, -2.6, ((e - 0.74) / 0.26) ** 1.5); return C.at(p, K(q) * R, S(q) * R, y); };
  const rong = k.rong(false, { w: 2.5, len: 15, phim: true, way: (s, t, p) => xoan(u - s * 0.66, p) }), hao = k.rong(false, { w: 1.5, len: 11.2, phim: true, plane: true, way: (s, t, p) => { const q = vong - s * 2 * PI * 0.93, R = 1.62; return C.at(p, -1.15 + 0.08 * S(q * 3), K(q) * R, 1.52 + S(q) * R); } });
  rong.material.uniforms.uLow.value = -0.35;
  C.cue(0.10, () => { const p = C.at(V(), -2.6, 1.6); nuoc.gon(p.x, p.z, 2.4); k.tung('cot', p, 1.25, { rate: 1.2 }); k.tung('vanh', p, 0.8, { rate: 1.3 }); k.giot(60, [p.x, 0.4, p.z], [0, 9, 0], 1.6, { box: 0.8, up: true, life: [0.5, 1.2], size: [0.05, 0.2] }); });
  C.every(0.15, CHUI, () => { const P = rong.material.uniforms.uP.value, p = P[1 + Math.floor(Math.random() * 11)]; if (p.y > 0.3) { k.giot(2, [p.x, p.y, p.z], [0, -0.5, 0], 0.8, { box: 0.4, life: [0.4, 0.8], size: [0.03, 0.11] }); k.vang(1, [p.x, p.y, p.z], [0, 0.5, 0], { box: 0.5 }); } });
  C.cue(HIEN - 0.05, () => { const p = { x: C.A.x, y: 0, z: C.A.z }; nuoc.gon(p.x, p.z, 2.6); k.tung('vanh', p, 0.42, { rate: 2.6 }); k.giot(90, [p.x, 0.5, p.z], [0, 8, 0], 1.8, { box: 0.6, up: true, life: [0.5, 1.1], size: [0.05, 0.18] }); k.vang(60, [p.x, 0.6, p.z], [0, 8, 0], { box: 0.8, speed: [2, 8] }); k.ngoc(30, [p.x, 0.9, p.z], 9); art.loe(p.x, 1.0, p.z, 2.4, [0.9, 1.9, 2.1], 0.16); });
  C.cue(2.18, () => { k.vang(24, C.arr(1.2, 0, 0.7), C.dir(4, 0, 3)); nuoc.gon(C.xyz(1.1).x, C.xyz(1.1).z, 1.6); });
  return {
    props: [nuoc.lo, nuoc.mang, dia, rong, hao], tune: 'thuy-long:vao',
    start() { nuoc.lang(); C.E.copy(C.A); hao.material.uniforms.uUp.value.copy(C.f); u = vong = 0; },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(0, 1, 0.01); F.cloakU.uSway.value = 0; C.dark(0.42 * (1 - 0.6 * ss(HIEN, VAO, t))); nuoc.on(C.A, 11 * out(t / 0.5, 2) * (1 - ss(2.45, VAO - 0.05, t) ** 1.5), 0.02);
      dia.visible = true; dia.position.set(C.A.x, 0.09, C.A.z); dia.rotation.y = -t * 0.55; set(dia, 'uQ', ss(0.1, 1.5, t)); set(dia, 'uHot', 0.45 + 1.2 * Math.exp(-Math.abs(t - HIEN) * 5)); set(dia, 'uFade', 1 - ss(VAO - 0.35, VAO, t));
      if (t < HIEN) {
        u = mix(-0.02, 1.0, t < CHUI ? 0.80 * ss(-0.35, CHUI + 0.1, t) / ss(-0.35, CHUI + 0.1, CHUI) : mix(0.80, 1, lin(CHUI, HIEN, t))) + 0.10 * lin(CHUI, HIEN, t); rong.visible = true; set(rong, 'uHot', 0.4 + 1.4 * lin(CHUI, HIEN, t)); F.root.visible = false;
        const q = lin(0, HIEN, t), g = -0.55 + 0.85 * q; C.lens(cam, C.at(b, K(g) * mix(7.4, 6.0, q), S(g) * mix(7.4, 6.0, q), mix(0.55, 1.1, q)), C.at(c, 0, 0, mix(1.3, 2.7, ss(0.1, 0.7, q)) - 1.3 * ss(0.85, 1, q)), mix(56, 60, q), 0.05 * (1 - q), 0.25 * Math.exp(-t * 4)); C.flash(post, 0.5 * ss(HIEN - 0.08, HIEN, t));
      } else {
        const q = t - HIEN, w = q / (VAO - HIEN); C.put(F, C.A, 0.10); F.cloakU.uSpeed.value = mix(8, 1.5, ss(0, 0.9, q)); F.cloakU.uLift.value = 1.1 * (1 - ss(0, 0.9, q)); if (F.jade) F.jade.uniforms.uGlow.value = 1.3 * Math.exp(-q * 2.6);
        vong = 1.2 + q * 2.4 + 2.5 * (1 - Math.exp(-q * 3)); hao.visible = true; set(hao, 'uFade', ss(0.02, 0.45, q) * (1 - ss(VAO - 0.32, VAO - 0.02, t))); set(hao, 'uHot', 0.25);
        C.play(F, {}, [[HIEN, { hy: -0.36, tp: 36, np: 30, gx: -0.42, gy: 0.3, gz: -0.2, az: -150, el: -12, ro: 160, ok: 1 }], [2.06, { hy: -0.2, hw: -34, tp: 4, tw: -34, np: 4, gx: -0.44, gy: 0.5, gz: -0.1, az: -140, el: 30, ro: 20, ok: 1 }], [2.24, { hy: -0.16, hw: 22, tp: 14, tw: 30, np: 0, gx: 0.16, gy: 0.16, gz: 0.36, az: 88, el: -12, ro: 20, ok: 1, lz: 0.42, rz: -0.38 }], [2.58, { hy: -0.14, hw: 20, tp: 12, tw: 30, gx: 0.18, gy: 0.2, gz: 0.3, az: 96, el: -10, ro: 20, ok: 1, lz: 0.4, rz: -0.36 }], [2.9, {}]], t);
        C.lens(cam, C.at(b, mix(4.9, 4.3, out(w, 2)), mix(-1.1, -0.7, w), mix(0.40, 0.75, w)), C.at(c, 0, 0.05, mix(1.25, 1.42, ss(0, 0.4, w))), mix(50, 45, out(w, 2)), -0.03 * (1 - w), 0.18 * Math.exp(-q * 7)); C.flash(post, 0.5 * (1 - lin(0, 0.14, q)));
      }
    },
    end() { rong.visible = hao.visible = dia.visible = false; },
  };
});

// ---------- Kết liễu ----------
const LEN = 5.0;
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('thuy-long'), nuoc = matNuoc(C), a = V(), b = V(), c = V(), dia = k.tron(false, 5.2), chau = CHAU(), TREO = [-2.5, 2.35, 2.75]; let u = 0, song = 0, duong = null; // TREO: chỗ kẻ thua bị quấn treo
  const rong = k.rong(false, { w: 3.0, len: 25, phim: true, way: (s, t, p) => { duong(u - s * 0.93, p); p.y += 0.16 * S(song * 1.6 - s * 9) * (1 - s) + 0.22 * S(song * 1.1) * Math.max(0, 1 - s * 6); return p; } });
  C.cue(0.30, () => { const p = C.at(V(), -5.2, 4.2); nuoc.gon(p.x, p.z, 2.6); k.tung('vanh', p, 0.8, { rate: 1.2 }); k.mist(10, [p.x, 0.6, p.z], { box: 1.4, size: [1, 2.2] }); });
  C.every(0.3, 2.2, () => { const P = rong.material.uniforms.uP.value, p = P[1 + Math.floor(Math.random() * 11)]; if (p.y > 0.5) { k.giot(3, [p.x, p.y, p.z], [0, -0.5, 0], 1, { box: 0.5, life: [0.5, 1], size: [0.04, 0.14] }); k.vang(1, [p.x, p.y, p.z], [0, 0.5, 0], { box: 0.5 }); } });
  C.cue(2.35, () => { const p = C.arr(1.2, -1.7, 2.1); k.ngoc(16, p, 5); art.loe(...C.arr(0.5, 0.4, 1.5), 1.2, [0.8, 1.9, 2.1], 0.2); });
  C.every(1.2, 99, (dt) => { if (Math.random() < dt * 9) k.vang(1, C.arr(-1 + 4 * (Math.random() - 0.5), 7 * (Math.random() - 0.5), 0.2), [0, 2.2, 0], { speed: [0.2, 1], life: [1, 2], g: -0.4 }); if (Math.random() < dt * 2) nuoc.gon(C.A.x + 6 * (Math.random() - 0.5), C.A.z + 6 * (Math.random() - 0.5), 0.6); });
  return {
    props: [nuoc.lo, nuoc.mang, dia, rong, chau], tune: 'thuy-long:mung',
    start() {
      nuoc.lang(); const l = Math.hypot(C.A.x, C.A.z); if (l > 19) C.A.multiplyScalar(19 / l); C.E.copy(C.A); u = 0; const Y = (x, s, y) => C.at(V(), x, s, y), [tx, ts, ty] = TREO, L = []; for (let i = 0; i <= 9; i++) { const g = -2.2 + i * 0.80, r = mix(0.86, 0.66, i / 9); L.push(Y(tx + K(g) * r, ts + S(g) * r, ty - 1.02 + i * 0.07)); } // hơn một vòng quấn quanh kẻ thua
      duong = di(Y(-5.6, 6.0, -9), Y(-5.2, 5.0, -3.5), Y(-4.0, 3.8, 0.6), ...L, Y(-3.4, 1.2, 5.4), Y(-3.6, -0.9, 5.7), Y(-2.9, -2.9, 4.7), Y(-1.2, -3.2, 3.5), Y(0.5, -2.5, 2.75), Y(1.55, -1.75, 2.25));
    },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value; song = T; C.dark(0.45); nuoc.on(C.A, 24 * ss(0, 1.6, t) ** 1.3, 0.02); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      dia.visible = true; dia.position.set(C.A.x, 0.10, C.A.z); dia.rotation.y = -t * 0.3; set(dia, 'uQ', ss(0.5, 2.4, t)); set(dia, 'uHot', 0.3 + 0.5 * ss(1.5, 2.6, t)); set(dia, 'uFade', 0.9);
      u = mix(0.10, 1, ss(0.15, 2.45, t) * 0.55 + 0.45 * out(lin(0.15, 2.45, t), 2)); rong.visible = true; set(rong, 'uHot', 0.25 + 0.5 * Math.exp(-Math.abs(t - 2.4) * 3));
      C.put(F, C.A, 0.10); F.cloakU.uSpeed.value = 2.2; F.cloakU.uLift.value = 0.25 + 0.1 * S(T * 0.8); F.cloakU.uSway.value = 0.12 * S(T * 0.6); if (F.jade) F.jade.uniforms.uGlow.value = 0.9 * ss(0.4, 2.2, t);
      C.play(F, { rest: 1 }, [[0, { np: 6, ox: 0.3, oy: 0.0, oz: 0.1 }], [0.6, { np: 10, ox: 0.26, oy: 0.02, oz: 0.42, tp: 4 }], [2.2, { np: -4, tp: -6, hw: -6, ox: 0.30, oy: 0.60, oz: 0.44 }], [3.0, { np: -6, nw: 4, tp: -6, hw: -6, ox: 0.33, oy: 0.56, oz: 0.42 }]], t); C.palm(F, c, 0.10, 0.17, 150); chau.visible = t > 0.8; chau.position.copy(c); chau.scale.setScalar(0.115 * ss(0.8, 2.0, t) * (1 + 0.05 * S(T * 5))); chau.material.uniforms.uK.value = 1.1 + 0.3 * S(T * 4);
      const nang = ss(0.55, 1.7, t); C.put(L, C.at(a, mix(-2.1, TREO[0], nang), mix(1.7, TREO[1], nang), mix(0.2, TREO[2] - 0.32, nang) + 0.06 * S(T * 1.5)), 0.5 + 0.1 * S(T * 0.8), mix(-1.2, -0.12, nang), 0.14 * S(T * 1.1)); C.act(L, { limp: 1 }); L.cloakU && (L.cloakU.uSpeed.value = 0.6);
      const q = ss(0.2, 2.6, t), g = 0.02 * Math.max(0, t - 2.6); C.lens(cam, C.at(b, mix(3.3, 6.5, q) + g * 2, mix(0.9, -0.15, q), mix(0.75, 0.80, q)), C.at(c, 0, 0.10 * q, mix(1.35, 2.22, q)), mix(42, 56, q), 0.04 * (1 - q), 0.16 * Math.exp(-Math.abs(t - 0.35) * 6));
    },
  };
});

export const SCORE = {
  'thuy-long:vao': [[[0.02, 'thuyx@thuy-long', 0.8], [0.12, 'gam@thuy-long', 0.9, 0.2, 1.05], [0.9, 'crest', 0.5, -0.3, 1.3], [CHUI, 'thuyc@thuy-long', 0.7], [HIEN - 0.03, 'slam', 0.7], [HIEN, 'trong', 0.9], [2.12, 'big_thuy@thuy-long', 0.9], [2.18, 'trong', 0.7], [2.3, 'ngoc@thuy-long', 0.8]], null, VAO],
  'thuy-long:mung': [[[0.1, 'crest', 0.7, 0, 0.8], [0.30, 'thuyv@thuy-long', 0.7, 0.3], [0.7, 'deep', 0.6], [1.5, 'thuyx@thuy-long', 0.5, 0, 0.8], [2.35, 'gam@thuy-long', 1, -0.2, 0.85], [2.4, 'trong', 0.8], [2.45, 'ngoc@thuy-long', 0.9], [2.85, 'trong', 0.7], [3.3, 'trong', 0.8]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Bốn biển quy hàng', phim: { 'thuy-long:vao': buildVao, 'thuy-long:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: rồng nước xuyên qua người, tan thành vàng và ngọc
  const k = fx.kit('thuy-long'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.tung('vanh', p, 0.55, { rate: 1.7 }); k.wet(p, 4, 3); k.an(false, p, 3.4, 1.6, { hot: 1.2 }); k.xuyen(p, d); k.giot(110, [v.x, v.y + 1, v.z], [d.x * 5, 4.5, d.z * 5], 1.9, { box: 0.9, life: [0.7, 1.4], size: [0.04, 0.20], g: 9 }); k.vang(90, [v.x, v.y + 1, v.z], [d.x * 6, 4, d.z * 6], { speed: [2, 9], life: [0.8, 1.6] }); k.ngoc(30, [v.x, v.y + 1, v.z], 8);
} };
