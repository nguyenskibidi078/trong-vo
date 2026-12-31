// Hồ Ly Tinh ngoài trận. Ra sân: người đẹp cầm đốm lửa đi trong sương dưới trăng, nhưng cái bóng hắt lên màn sương phía sau lại là con cáo, chín cái đuôi từ từ xoè ra.
// Ăn mừng: hồn kẻ thua chảy khỏi ngực thành dải sáng, vào hết trong miệng nàng; người kia bạc phếch, chín cái đuôi thì lần lượt sáng lên
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { STEAM } from './chung.js';
import { strip } from './cutkit.js';
import { phai } from './vet.js';
import { lot } from './canh-hoa.js';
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
// Dải hồn: mấy dải lụa sáng rút từ ngực kẻ thua, võng lên rồi chụm lại ở môi nàng. uDi: đầu dải đã tới đâu, uHet: đuôi dải đã rời ngực tới đâu
const DAI_V = `uniform vec3 uA,uB,uC; uniform float uTime,uDi,uHet; attribute vec4 aR; varying vec2 vT; varying float vK;
vec3 duong(float u){ vec3 p=mix(mix(uA,uC,u),mix(uC,uB,u),u); float g=sin(3.14159*u); vec3 d=normalize(uB-uA),s=normalize(cross(d,vec3(0.,1.,0.))),n=cross(s,d); float w=aR.x*6.283+u*(3.4+2.*aR.y)-uTime*2.2,r=(.02+.11*(1.-u)*(1.-u)+.07*g)*(.35+.65*aR.z); return p+(s*cos(w)+n*sin(w))*r; }
void main(){ float u=mix(uHet,uDi,position.y); vT=vec2(position.x,u); vK=aR.w; vec3 p=duong(u),t=normalize(duong(u+.01)-p),s=normalize(cross(t,cameraPosition-p)); float w=(.010+.075*aR.w*aR.w)*mix(1.25,.30,u)*(.6+.4*sin(u*9.+aR.x*20.-uTime*3.)); w*=smoothstep(0.,.06,uDi-u+.004)*smoothstep(-.004,.10,u-uHet+.02); gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.x*w,1.); }`;
const DAI_F = `precision highp float; uniform float uTime; varying vec2 vT; varying float vK; ${NOISE} void main(){ float a=1.-abs(vT.x),n=vn(vec2(vT.x*2.+vK*31.,vT.y*9.-uTime*3.4)); float l=pow(a,1.4)*(.35+.9*n); vec3 c=mix(vec3(.10,.95,.95),vec3(1.05,1.85,1.80),clamp(l*1.3,0.,1.)); gl_FragColor=vec4(c*l*(.30+.45*vK),1.); }`;
const RUT = 0.5, TOI = 1.05, HET = 2.45, CAN = 2.85, LEN = 4.8, GOT = 2.45;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx } = C, u = { uA: { value: V() }, uB: { value: V() }, uC: { value: V() }, uDi: { value: 0 }, uHet: { value: 0 } }, dai = strip(9, 48, { uniforms: shared(u), vertexShader: DAI_V, fragmentShader: DAI_F }), a = V(), b = V(), c = V(), MOI = V(), NGUC = V(); let giau = null, dau = null; dai.renderOrder = 6;
  C.every(RUT, HET, () => { if (Math.random() < 0.6) fx.emit(1, fx.KIND.STAR, { at: NGUC.toArray(), box: 0.18, v: [0, 0.8, 0], speed: [0, 0.4], life: [0.4, 0.8], size: [0.02, 0.07], g: -0.4 }); });
  return {
    props: [dai], tune: 'ly:mung', start() { C.E.copy(C.A); giau = null; dau = C.foe.head.children.find((g) => g.children[0]?.geometry?.parameters?.radius === 0.155); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, rut = ss(RUT, HET, t), nhac = ss(RUT - 0.1, 1.0, t) * (1 - ss(HET, HET + 0.16, t)), sang = lin(TOI, CAN + 0.35, t); C.land(1, t, 0.6); C.dark(0.55 * ss(0.2, 1.1, t) - 0.15 * ss(CAN, 4, t)); post.uBlack.value = 0.34 * ss(0.3, 1.1, t) * (1 - ss(CAN + 0.4, 4.2, t)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      // Kẻ thua: ngực bị kéo ưỡn lên khỏi mặt đất, tay chân buông thõng; hồn vừa hết thì rơi phịch xuống, bạc phếch
      C.put(L, C.at(a, GOT, 0.12, 0.18 + 0.12 * nhac + 0.012 * S(T * 23) * nhac), 0, -1.52 + 0.24 * nhac); C.play(L, { limp: 1 }, [[0, {}], [1.0, { tp: -30, np: -34 }], [HET, { tp: -30, np: -34 }], [HET + 0.2, { tp: 0, np: -8 }]], t); phai(L, rut); if (dau) { giau ??= lot(L, (q) => q.material.uniforms === L.cloakU); dau.scale.setScalar(1.16 * (1 - 0.8 * rut)); giau(t > HET); } // hồn của Hố Đen đi thì cái đầu cũng tắt
      L.root.updateWorldMatrix(true, true); L.torso.localToWorld(NGUC.set(0, 0.42, 0.14));
      const NHE = { rest: 1, tr: 4, hw: 8 }; C.put(F, C.A, 0); C.play(F, {}, [[0, { ...NHE, np: 14, ox: 0.16, oy: 0.1, oz: 0.36 }], [RUT, { ...NHE, np: 24, tp: 16, ox: 0.10, oy: 0.18, oz: 0.52 }], [TOI, { ...NHE, np: 18, tp: 14, ox: 0.06, oy: 0.44, oz: 0.44 }], [HET, { ...NHE, np: 4, tp: 4, ox: 0.06, oy: 0.50, oz: 0.40 }], [CAN, { ...NHE, np: -14, tp: -6, ox: 0.08, oy: 0.50, oz: 0.38 }], [3.3, { ...NHE, np: -12, tp: -6, ox: 0.16, oy: 0.36, oz: 0.34 }], [4.1, { ...NHE, np: 6, tp: -3, nw: -8, ox: 0.20, oy: 0.16, oz: 0.24 }]], t); F.head.localToWorld(MOI.set(0, 0.07, 0.135)); phai(F, 0, sang);
      dai.visible = t > RUT && t < CAN; u.uA.value.copy(NGUC); u.uB.value.copy(MOI); u.uC.value.copy(NGUC).lerp(MOI, 0.30).setY(MOI.y + 0.42); u.uDi.value = out(lin(RUT, TOI, t), 1.6); u.uHet.value = ss(HET - 0.12, CAN, t);
      if (t < 1.75) { const q = ss(0, 1, lin(0, 1.75, t)); C.lens(cam, C.at(b, mix(1.7, 1.25, q), mix(3.6, 3.0, q), mix(1.0, 1.15, q)), C.at(c, mix(0.95, 0.66, q), 0, mix(0.80, 0.98, q)), mix(46, 42, q), -0.02); }
      else if (t < CAN + 0.1) { const q = lin(1.75, CAN, t); C.lens(cam, C.at(b, mix(1.35, 1.2, q), mix(-1.0, -0.85, q), mix(1.42, 1.38, q)), C.at(c, 0, -0.04, mix(1.40, 1.42, q)), mix(44, 40, q), 0.03); }
      else { const q = out(lin(CAN + 0.1, 4.4, t), 2.2), g = 0.03 * Math.max(0, t - LEN) ** 0.8; C.lens(cam, C.at(b, mix(2.5, 2.9, q) + g, mix(2.0, 2.5, q) + g, mix(1.1, 1.0, q)), C.at(c, 0.35, 0.1, mix(1.0, 0.92, q)), 42); }
    },
    end() { phai(C.foe); phai(C.hero); giau?.(false); dau?.scale.setScalar(1.16); },
  };
});

export const SCORE = {
  'ly:vao': [[[0, 'lyx', 0.35, -0.2, 0.7], [XOE, 'lyv', 0.6, 0, 0.8], [XOE + 0.1, 'howl', 0.35, 0.2, 1.1], [BOP, 'wisp', 1, 0, 0.7], [BOP, 'dash_ly', 0.8], [BOP + 0.04, 'trong', 0.8], [2.7, 'ready_ly', 0.8]], null, VAO],
  'ly:mung': [[[RUT, 'soul', 0.9], [TOI, 'lyx', 0.5, 0, 0.8], ...Array.from({ length: 9 }, (_, i) => [TOI + 0.12 + i * 0.215, 'wisp', 0.35, (i - 4) * 0.12, 0.72 + i * 0.09]), [HET + 0.12, 'trong', 0.5, 0, 0.9], [CAN + 0.25, 'trong', 0.7, 0, 0.7]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Ngủ ngon nhé', phim: { 'ly:vao': buildVao, 'ly:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('ly'), A = fx.art(); if (!k) return; const h = [v.x, v.y + 1.1, v.z]; k.wisp(h, [0, 1.3, 0], 0.5, false, 1.3); A.loe(...h, 1.2, [0.7, 1.9, 1.8], 0.18); fx.emit(22, fx.KIND.STAR, { at: h, box: 0.3, v: [d.x * 4, 1.5, d.z * 4], speed: [0.5, 4], life: [0.7, 1.5], size: [0.04, 0.16], g: 1 });
} };
