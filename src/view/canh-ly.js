// Hồ Ly Tinh ngoài trận. Ra sân: người đẹp cầm đốm lửa đi trong sương dưới trăng, nhưng cái bóng hắt lên màn sương phía sau lại là con cáo, chín cái đuôi từ từ xoè ra.
// Ăn mừng: rút hồn kẻ thua thành đốm lửa, thổi tắt như thổi đèn đi ngủ; trong tối chín đốm lửa hồ lần lượt thắp lên sau lưng nàng, xoè thành chín đuôi
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { STEAM } from './chung.js';
import { lua } from './hon.js';
import { stride } from './moves.js';
import { NOISE, U, shared } from './glsl.js';

const SUONG = V(0.52, 0.62, 0.68), DUNG = 1.12, XOE = 1.30, BOP = 2.30, VAO = 3.2;
// Màn sương có trăng đứng sau. uTr: tâm trăng trên màn (mét), uMo: độ tỏ
const MAN_V = 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const MAN_F = `precision highp float; varying vec2 vP; uniform float uTime,uMo; uniform vec2 uTr; ${NOISE} void main(){ float n=fbm(vP*vec2(.16,.30)+vec2(uTime*.10,0.)),m=fbm3(vP*vec2(.42,.75)-vec2(uTime*.16,1.)); vec2 q=vP-uTr; float r=length(q)/3.4; float s=n*.65+m*.35;
  vec3 c=mix(vec3(.012,.026,.040),vec3(.070,.140,.165),smoothstep(-1.,7.,vP.y+3.*(n-.5))); float da=.80+.26*vn(q*1.5+4.)+.12*vn(q*4.); vec3 tr=vec3(.92,.98,.86)*da; float dia=smoothstep(1.01,.985,r); c+=vec3(.20,.38,.40)*(exp(-max(r-1.,0.)*1.8)*.75+exp(-max(r-1.,0.)*.5)*.25); c=mix(c,tr,dia*(1.-.55*smoothstep(.42,.72,s)*smoothstep(1.4,-.8,q.y/3.4))); c=mix(c,vec3(.16,.26,.29),smoothstep(.46,.75,s)*.42*smoothstep(8.,0.,vP.y)); gl_FragColor=vec4(c*uMo,1.); }`;
const man = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 26).translate(0, 12.6, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared({ uMo: { value: 1 }, uTr: { value: new THREE.Vector2(0, 4.2) } }), vertexShader: MAN_V, fragmentShader: MAN_F })); m.frustumCulled = false; m.renderOrder = -5; return m; };
const khoi = (art, n, at, o = {}) => art.puff(n, STEAM, { at, tint: SUONG, box: 0.6, speed: [0.1, 0.6], life: [1.2, 2.2], size: [1.0, 2.0], grow: 0.8, ...o });

export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('ly'), nen = man(), den = lua(0.42, false), BONG = { uBong: { value: 0 }, uMat: { value: 0 } }, a = V(), b = V(), c = V(), P = V(), DI = 1.35, LECH = 3.3;
  const cao = close(k.fox(false), ['gl_FragColor=vec4(c,1.); }', 'float ria=pow(1.-abs(dot(normalize(vM[2]),normalize(cameraPosition-vW))),2.); c=mix(vec3(.008,.018,.028),vec3(.05,.12,.14),smoothstep(2.6,.2,vW.y))+vec3(.35,1.5,1.4)*smoothstep(.45,1.,t.a)*uMat+vec3(.10,.30,.32)*ria*.35; gl_FragColor=vec4(c*uBong,1.); }'], ['void main(){', 'uniform float uBong,uMat; void main(){', BONG]); cao.renderOrder = -4;
  C.cue(0.001, () => { for (let i = 0; i < 12; i++) khoi(art, 1, C.arr(-2 + (i % 4) * 1.1, -3 + i * 0.55, 0.3), { life: [1.6, 2.6] }); }); C.every(0, BOP, () => { if (Math.random() < 0.3) khoi(art, 1, C.arr(-3 + 4 * Math.random(), (Math.random() - 0.5) * 7, 0.2), { size: [0.8, 1.6] }); });
  C.cue(BOP, () => { fx.emit(30, fx.KIND.STAR, { at: P.toArray(), box: 0.08, speed: [1, 5], life: [0.3, 0.8], size: [0.05, 0.16], g: -1 }); art.loe(P.x, P.y, P.z, 1.7, [0.7, 1.9, 1.8], 0.18); for (let i = 0; i < 10; i++) { const w = i * 0.628; khoi(art, 1, C.arr(K(w) * 0.6, S(w) * 0.6, 0.6), { v: C.dir(K(w) * 5, S(w) * 5, 0.4), life: [0.5, 1], size: [0.8, 1.6], drag: 2 }); } });
  return {
    props: [nen, cao, den], tune: 'ly:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, T = U.uTime.value, tan = ss(BOP, BOP + 0.35, t), stop = ss(DUNG - 0.22, DUNG, t), go = Math.min(t, DUNG - 0.08), x = -(DUNG - 0.08 - go) * DI; C.foe.root.visible = false; C.land(1, 1, 0.01); C.dark(0.80 * (1 - 0.8 * tan));
      nen.visible = t < BOP + 0.3; C.at(nen.position, -11, 0, -0.4); nen.rotation.y = C.face; nen.material.uniforms.uTr.value.set(-LECH, 4.3); nen.material.uniforms.uMo.value = 1 - 0.999 * ss(BOP, BOP + 0.26, t);
      C.put(F, C.at(a, x), 0); if (t < DUNG) C.play(F, { run: 0.26 * (1 - stop), walk: go * DI * 2 * PI / stride(0.26), dir: [0, 1], rest: 1 }, [[0, { ox: 0.20, oy: 0.36, oz: 0.42, np: 8, tp: -2, nw: 14 }]], t); else C.play(F, {}, [[DUNG, { rest: 1, ox: 0.20, oy: 0.36, oz: 0.42, np: 8, nw: 14, tp: -2 }], [1.7, { rest: 1, ox: 0.18, oy: 0.44, oz: 0.42, np: 14, nw: -10, tr: 7, tp: 0 }], [BOP - 0.05, { rest: 1, ox: 0.16, oy: 0.46, oz: 0.42, np: 10, nw: -10, tr: 7 }], [BOP + 0.08, { hy: -0.16, tp: 14, np: 2, ox: 0.14, oy: 0.36, oz: 0.38, lx: 0.2, lz: 0.3, rx: -0.2, rz: -0.3 }], [2.75, { np: -4 }]], t); C.palm(F, P, 0.12, 0.13, 86);
      den.visible = t < BOP; den.position.copy(P); den.set('uFade', 0.62); den.scale.setScalar(0.24 * (1 + 0.05 * S(T * 9)) * ss(0, 0.2, t) * (1 - 0.5 * ss(BOP - 0.12, BOP, t))); den.set('uQ', 0);
      // cái bóng: lúc đầu trùng sau lưng nàng nên không ai để ý, tới khi nàng đứng lại thì chín đuôi xoè ra
      const xo = out(lin(XOE, 1.95, t), 2.2); cao.visible = t > XOE - 0.02 && t < BOP + 0.25; C.at(cao.position, -8.6, LECH * 0.86 + 0.2, 0.7 - 1.5 * (1 - xo)); cao.rotation.set(-0.05, C.face - PI / 2 + 0.25, 0); cao.scale.set(2.5, 2.5 * mix(0.7, 1, xo), 2.5); BONG.uMat.value = ss(1.88, 1.96, t) * (1 - 0.6 * bump(1.99, 2.06, t)); set(cao, 'uWave', 0.5); set(cao, 'uFade', 1); set(cao, 'uQ', 0); set(cao, 'uT', 0); BONG.uBong.value = 1 - 0.999 * ss(BOP, BOP + 0.25, t);
      if (t < BOP) { const q = ss(0, 1, lin(0, 2.0, t)); C.lens(cam, C.at(b, mix(3.0, 3.7, q), mix(0.5, -0.05, q), mix(1.0, 0.66, q)), C.at(c, 0, mix(0.2, 0.62, q), mix(1.12, 1.42, q)), mix(38, 48, q)); }
      else { const q = out(lin(BOP, 2.95, t), 2.4); C.lens(cam, C.at(b, mix(2.5, 3.3, q), mix(-1.0, -0.6, q), mix(0.55, 0.85, q)), C.at(c, 0, 0, mix(0.95, 1.05, q)), mix(50, 42, q), -0.05 * (1 - q), 0.18 * Math.exp(-(t - BOP) * 9)); }
      post.uDrain.value = 0.25 * (1 - tan);
    },
  };
});

// ---------- Ăn mừng ----------
const RUT = 0.55, LEN_TAY = 1.35, THOI = 2.25, THAP = 2.75, NHIP = 0.13, LEN = 5.2, GOT = 1.5;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, hon = lua(0.5, false), duoi = Array.from({ length: 9 }, () => lua(0.5, false)), a = V(), b = V(), c = V(), P = V(), Q = V(), NGUC = V(), cho = (i, t, o) => { const w = mix(-1.28, 1.28, i / 8), r = 1.12 + 0.16 * K(w * 2) + 0.04 * S(t * 1.6 + i); return C.at(o, -0.42 - 0.12 * K(w), S(w) * r, 0.86 + K(w) * r * 1.02 + 0.04 * S(t * 2.1 + i * 1.3)); };
  C.every(RUT, LEN_TAY, () => fx.emit(2, fx.KIND.STAR, { at: Q.toArray(), box: 0.05, speed: [0, 0.4], life: [0.3, 0.7], size: [0.03, 0.10], g: -0.4 }));
  C.cue(THOI, () => { fx.emit(18, fx.KIND.STAR, { at: P.toArray(), box: 0.05, v: C.dir(2.4, 0, 0.6), speed: [0.2, 1.6], life: [0.4, 1], size: [0.03, 0.10], g: -0.4 }); khoi(art, 2, P.toArray(), { box: 0.05, v: C.dir(1.6, 0, 0.5), size: [0.2, 0.4], life: [0.5, 1], grow: 2 }); });
  for (let i = 0; i < 9; i++) C.cue(THAP + i * NHIP, () => { cho(i, U.uTime.value, b); art.loe(b.x, b.y, b.z, 1.0, [0.5, 1.5, 1.4], 0.16); fx.emit(5, fx.KIND.STAR, { at: b.toArray(), box: 0.08, speed: [0.3, 1.6], life: [0.3, 0.7], size: [0.03, 0.09], g: -0.6 }); });
  C.every(THAP, 99, () => { if (Math.random() < 0.18) khoi(art, 1, C.arr(-1.5 + 3 * Math.random(), (Math.random() - 0.5) * 5, 0.2), { size: [0.8, 1.5] }); });
  return {
    props: [hon, ...duoi], tune: 'ly:mung', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, toi = ss(THOI, THOI + 0.10, t), sang = ss(THAP, THAP + 9 * NHIP, t); C.land(1, t, 0.6); C.dark(0.35 * ss(0.2, 1.2, t) + 0.62 * toi - 0.22 * sang); post.uBlack.value = toi * mix(0.95, 0.42, ss(THAP - 0.05, THAP + 8 * NHIP, t)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      C.put(L, C.at(a, GOT, -1.25, 0.18), PI + 0.3, -1.52); C.act(L, { limp: 1 }); C.at(NGUC, GOT + 1.15, -1.0, 0.42);
      C.put(F, C.A, 0); const NHE = { rest: 1, tr: 5, hw: 10 }; C.play(F, {}, [[0, { ...NHE, np: 16, ox: 0.16, oy: 0.2, oz: 0.42 }], [RUT, { ...NHE, np: 20, tp: 12, ox: 0.12, oy: 0.16, oz: 0.52 }], [LEN_TAY, { ...NHE, np: 8, tp: -2, ox: 0.10, oy: 0.50, oz: 0.42 }], [1.85, { ...NHE, np: 6, tp: -4, nw: 6, ox: 0.08, oy: 0.52, oz: 0.38 }], [THOI - 0.05, { ...NHE, np: 12, tp: 6, ox: 0.06, oy: 0.52, oz: 0.42 }], [THOI + 0.3, { ...NHE, np: 10, tp: 4, ox: 0.08, oy: 0.50, oz: 0.42 }], [3.6, { ...NHE, np: 4, tp: -4, nw: -8, tr: 6, ox: 0.16, oy: 0.62, oz: 0.30 }]], t); C.palm(F, P, 0.12, 0.12, 86);
      const g = ss(0, 1, lin(RUT, LEN_TAY, t)); Q.copy(NGUC).lerp(P, g).setY(mix(NGUC.y, P.y, g) + 0.55 * S(PI * g)); hon.set('uFade', 0.62); hon.visible = t > RUT - 0.1 && t < THOI + 0.06; hon.position.copy(Q); hon.scale.setScalar(mix(0.40, 0.21, g) * ss(RUT - 0.1, RUT + 0.1, t) * (1 - 0.6 * bump(THOI - 0.12, THOI + 0.06, t))); hon.set('uQ', ss(THOI, THOI + 0.06, t));
      duoi.forEach((m, i) => { const u = t - THAP - i * NHIP; m.visible = u > 0; if (u <= 0) return; cho(i, T, m.position); m.set('uFade', 0.8); m.scale.setScalar(0.40 * (out(u / 0.14, 2) + 0.35 * Math.exp(-u * 9)) * (1 + 0.05 * S(T * 5 + i * 2))); m.set('uQ', 0); });
      if (t < 1.45) { const q = ss(0, 1, lin(0, 1.45, t)); C.lens(cam, C.at(b, mix(4.4, 2.2, q), mix(1.7, 0.85, q), mix(0.75, 1.25, q)), C.at(c, mix(1.2, 0.05, q), 0, mix(0.55, 1.42, q)), mix(44, 38, q), -0.03); }
      else if (t < THAP - 0.1) { const q = lin(1.45, THOI, t); C.lens(cam, C.at(b, mix(1.85, 1.65, q), mix(0.80, 0.70, q), 1.36), C.at(c, 0.05, 0.03, 1.46), mix(34, 31, q), -0.03); }
      else { const q = out(lin(THAP - 0.1, 4.6, t), 2.2), g2 = 0.03 * Math.max(0, t - LEN) ** 0.8; C.lens(cam, C.at(b, mix(3.6, 4.6, q) + g2, mix(0.1, 0.25, q), mix(1.0, 0.8, q)), C.at(c, 0, 0, mix(1.2, 1.18, q)), 42); }
    },
  };
});

export const SCORE = {
  'ly:vao': [[[0, 'lyx', 0.35, -0.2, 0.7], [XOE, 'lyv', 0.6, 0, 0.8], [XOE + 0.1, 'howl', 0.35, 0.2, 1.1], [BOP, 'wisp', 1, 0, 0.7], [BOP, 'dash_ly', 0.8], [BOP + 0.04, 'trong', 0.8], [2.7, 'ready_ly', 0.8]], null, VAO],
  'ly:mung': [[[RUT, 'soul', 0.9], [LEN_TAY, 'wisp', 0.6, 0, 0.8], [THOI, 'lyx', 0.6, 0, 1.4], ...Array.from({ length: 9 }, (_, i) => [THAP + i * NHIP, 'wisp', 0.7, (i - 4) * 0.12, 0.72 + i * 0.09]), [THAP + 9 * NHIP + 0.05, 'trong', 0.7, 0, 0.8]], [THOI + 0.32, THAP - 0.02], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Ngủ ngon nhé', phim: { 'ly:vao': buildVao, 'ly:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('ly'), A = fx.art(); if (!k) return; const h = [v.x, v.y + 1.1, v.z]; k.rake(h, 1.15, false, 0.6, 0.45); k.rake(h, 1.0, false, 1.9, 0.4, 0.14); A.loe(...h, 1.2, [0.7, 1.9, 1.8], 0.18); fx.emit(50, fx.KIND.STAR, { at: h, box: 0.3, v: [d.x * 4, 1.5, d.z * 4], speed: [0.5, 4], life: [0.7, 1.5], size: [0.04, 0.16], g: 1 }); for (let i = 0; i < 6; i++) { const w = i * 1.047; k.wisp(h, [S(w) * 2, 1.3, K(w) * 2], 0.42, false, 1.3); }
} };
