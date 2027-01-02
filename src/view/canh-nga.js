// Tre Ngà ngoài trận. Ra sân: một búp măng vàng khổng lồ đội mặt trống trồi lên, bẹ bung ra từng lớp như hoa nở, Gióng đứng trong lòng măng sáng rực.
// Kết liễu: tre mọc thành cái lồng nhấc kẻ thua lên khỏi sân, treo ở ngọn một cây tre uốn cong; Gióng ngồi vắt vẻo trên thân tre ấy giữa mưa lá
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { STEAM } from './chung.js';
import { NOISE, U } from './glsl.js';
import { LIT, lit } from './light.js';
import { rung } from './phim-nga.js';

// Bẹ măng: mười cánh cong ôm nhau thành búp, uMo từng lớp mở ra quanh gốc
const BE_V = 'attribute vec3 aB; uniform float uMo,uLon,uTime; varying vec3 vW,vN; varying vec2 vT; varying float vI; void main(){ float u=position.x,v=position.y,mo=clamp(uMo*1.6-aB.y*.5,0.,1.); mo=mo*mo*(3.-2.*mo); vT=vec2(u,v); vI=aB.z; float w=sin(3.1416*min(1.,pow(v,.62)*.93+.05))*(.62-.05*aB.y),r0=(.62+.10*aB.y)*sqrt(max(1.-pow(v,2.2),0.))*(1.-.25*v)+.02; float h=3.1*v*(1.-.08*aB.y); float a=mo*(1.25+.5*v)+mo*v*v*.9; float R=r0*cos(a*.25)+h*sin(a)*.62,Y=h*cos(a)-mo*v*.25; vec3 d=vec3(sin(aB.x),0.,cos(aB.x)),e=vec3(d.z,0.,-d.x); float s=(u-.5)*2.,cup=(1.-mo*.55)*s*s*w*w/max(R*1.6,.35); vec3 p=d*(R-cup)+e*s*w*(1.+.25*mo)+vec3(0.,Y,0.); p*=uLon; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }';
const BE_F = `precision highp float; varying vec3 vW; varying vec2 vT; varying float vI; uniform float uTime,uMo,uTan,uRuc; ${NOISE}${LIT} void main(){ float n=vn(vec2(vT.x*9.+vI*7.,vT.y*6.)); if(uTan*1.15-n-.15*vT.y>0.) discard; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float so=vn(vec2(vT.x*46.+vI*9.,vT.y*3.)),mep=smoothstep(.40,.5,abs(vT.x-.5)),dot_=step(0.,0.); vec3 b=mix(vec3(.20,.085,.016),vec3(.62,.37,.085),.15+.6*so+.3*vT.y); b=mix(b,vec3(.10,.36,.10),smoothstep(.55,1.,vT.y+.25*(so-.5))*.85); b=mix(b,vec3(1.,.90,.55),mep*.7); vec3 c=shine(b,.42,.15,1.,N,V,1.,.3); c+=vec3(1.5,1.25,.35)*(mep*.35+.35*smoothstep(.10,.0,abs(fract(vT.y*9.+so*.2)-.5)-.38))*(.10+.55*uRuc); c+=vec3(.9,.62,.14)*uRuc*pow(1.-vT.y,3.)*.5; c=mix(vec3(2.2,1.9,.6),c,smoothstep(0.,.12,n+.15*vT.y-uTan*1.15+step(uTan,0.))); gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;
const bup = () => { const p = [], b = [], idx = [], nu = 8, nv = 14, N = 11; let at = 0; for (let k = 0; k < N; k++) { const lop = k < 3 ? 0 : k < 7 ? 1 : 2, a = k * 2.399; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(i / nu, j / nv, 0); b.push(a, 2 - lop, (k * 0.37) % 1); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = at + j * (nu + 1) + i; idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } at += (nu + 1) * (nv + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: lit({ uMo: { value: 0 }, uLon: { value: 1 }, uTan: { value: 0 }, uRuc: { value: 0 } }), vertexShader: BE_V, fragmentShader: BE_F })); m.frustumCulled = false; return m; };

const TROI_ = 0.25, NO = 1.18, GIAO = 2.20, VAO = 3.2; // măng trồi, bẹ nở, chống giáo. VAO phải bằng màn ra sân của Thánh Gióng thường
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('giong-nga'), m = bup(), vong = k.quang(), a = V(), b = V(), c = V();
  C.cue(TROI_, () => { const p = C.xyz(0); art.slabs(p, 1.6, { n: 11, high: 1.2, life: 2.2 }); art.rubble(20, p, 1.1); k.la(20, [p.x, 0.5, p.z], [0, 5, 0]); });
  C.cue(NO, () => { const p = C.xyz(0); k.an(false, p, 4.6, 2.4); art.loe(p.x, 1.2, p.z, 2.6, [1.2, 1.1, 0.35], 0.2); k.la(90, [p.x, 1.4, p.z], [0, 6, 0], { box: 0.8, speed: [3, 9] }); k.mang(false, k.vong(p, 13, 2.5, 1.3, { nga: 0.6, t: 0.05 }).filter((q) => (q.x - p.x) * C.f.x + (q.z - p.z) * C.f.z < 0.9), { life: 1.9 }); });
  C.cue(GIAO, () => { const p = C.xyz(0.35, -0.5); art.slabs(p, 1.0, { n: 6 }); art.rubble(8, p, 0.8); k.la(26, [p.x, 0.4, p.z], [0, 5, 0]); art.loe(p.x, 0.3, p.z, 1.3, [1.8, 1.8, 0.5], 0.14); });
  C.every(NO, VAO, () => { const p = C.xyz(0); k.la(1, [p.x, 3.6, p.z], [0, -1, 0], { box: 2.2, speed: [0.3, 1.5], life: [1, 2], g: 0.8 }); });
  return {
    props: [m, vong], tune: 'giong-nga:vao', bo: 'giong-nga', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(0, 1, 0.01); C.dark(0.45 * (1 - 0.7 * ss(2.4, VAO, t))); F.form(0, t < GIAO - 0.3); F.cloakU.uSpeed.value = 1.5;
      const len = out(lin(TROI_, NO - 0.1, t), 2.2), mo = out(lin(NO, NO + 0.55, t), 2.4), tan = ss(2.2, 2.9, t); m.visible = t > TROI_ && tan < 1; C.at(m.position, 0, 0, mix(-3.4, -0.05, len)); m.rotation.y = C.face + 0.5 * len; set(m, 'uMo', mo); set(m, 'uLon', 1 + 0.05 * S(t * 26) * bump(0.9, NO, t)); set(m, 'uTan', tan); set(m, 'uRuc', ss(0.5, NO, t) * 1.1 * (1 - 0.7 * mo));
      F.root.visible = t > NO - 0.12; if (F.root.visible) { C.put(F, C.at(a, 0, 0, 0.0)); F.jade.uniforms.uGlow.value = 0.7 * Math.exp(-Math.max(0, t - NO) * 2); C.play(F, {}, [[NO - 0.1, { hy: -0.5, tp: 30, np: 26, lx: 0.2, lz: 0.3, rx: -0.2, rz: -0.25, ox: 0.2, oy: 0.3, oz: 0.3, gx: -0.2, gy: 0.3, gz: 0.3, ok: 0 }], [NO + 0.38, { hy: 0.0, tp: -16, np: -24, lx: 0.22, rx: -0.22, lz: 0.06, rz: -0.06, ox: 0.66, oy: 0.86, oz: 0.05, gx: -0.66, gy: 0.86, gz: 0.05, az: 0, el: 80, ok: 0 }], [GIAO - 0.18, { hy: 0.02, tp: -12, np: -4, lx: 0.24, rx: -0.24, ox: 0.5, oy: 0.3, oz: 0.2, gx: -0.40, gy: 1.05, gz: 0.16, az: 0, el: 88, ok: 0, rp: 10 }], [GIAO, { hy: -0.16, tp: 12, np: 2, lx: 0.30, rx: -0.30, lz: 0.10, rz: -0.12, ox: 0.5, oy: 0.06, oz: 0.16, gx: -0.50, gy: 0.20, gz: 0.30, az: 0, el: 88, ro: 90, ok: 0 }], [2.75, { rest: 1, gx: -0.44, gy: 0.2, gz: 0.16, az: 0, el: 87, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.12, lx: 0.22, lz: 0.08, rx: -0.22, rz: -0.06, tp: -2, np: -2 }]], t); }
      const hq = ss(NO + 0.1, NO + 0.5, t) * (1 - ss(2.5, 3.0, t)); vong.visible = hq > 0.01; if (vong.visible) { C.at(vong.position, -1.1, 0, 1.75); vong.lookAt(cam.position); vong.rotateZ(t * 0.9); vong.scale.setScalar(2.5 * (0.7 + 0.3 * hq)); set(vong, 'uFade', hq); }
      if (t < NO) { const q = lin(0, NO, t); C.lens(cam, C.at(b, mix(4.4, 4.9, q), mix(-1.1, -0.5, q), mix(0.35, 0.6, q)), C.at(c, 0, 0, mix(0.5, 1.55, ss(0.15, 1, q))), mix(46, 50, q), 0.05 * (1 - q), 0.05 + 0.12 * bump(TROI_, 0.9, t)); }
      else { const q = out(lin(NO, 2.9, t), 2); C.lens(cam, C.at(b, mix(4.2, 4.5, q), mix(-0.5, 0.75, q), mix(0.40, 0.62, q)), C.at(c, 0, 0, mix(1.45, 1.28, q)), mix(58, 44, q), 0, 0.4 * Math.exp(-(t - NO) * 7) + 0.3 * Math.exp(-Math.max(0, t - GIAO) * 10) * (t > GIAO)); C.flash(post, 0.4 * Math.exp(-(t - NO) * 12)); if (t > NO) C.ring(C.A.x, C.A.z, t - NO, 26); }
    },
    end() { C.hero.form(0); },
  };
});

// ---------- Kết liễu ----------
const CHAM = 0.42, LONG = 0.70, NHAC = 1.45, NHAY = 1.75, NGOI = 2.35, LEN = 5.2;
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('giong-nga'), cong = rung(1, 0), long = rung(9, 0), nen = rung(16, 1.2), vong = k.quang(), a = V(), b = V(), c = V(), R1 = 3.1, KU = 1 / R1;
  C.cue(CHAM, () => { const p = C.xyz(0.5); k.an(false, p, 5.5, 3); art.slabs(p, 1.4, { n: 8 }); art.rubble(14, p, 1); k.la(40, [p.x, 0.4, p.z], [0, 7, 0], { speed: [2, 8] }); });
  C.cue(NHAY, () => { const p = C.xyz(-0.2); k.la(20, [p.x, 0.4, p.z], [0, 4, 0]); });
  C.every(1.0, 99, (dt) => { if (Math.random() < dt * 26) k.la(1, C.arr(-0.6, 0, 6.2), [0, -1, 0], { box: 4.2, speed: [0.2, 1.2], life: [2, 3.6], g: 0.7, size: [0.14, 0.32] }); });
  return {
    props: [cong, long, nen, vong], tune: 'giong-nga:mung', bo: 'giong-nga', start() { const l = Math.hypot(C.A.x, C.A.z); if (l > 19) C.A.multiplyScalar(19 / l); C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, dua = 0.06 * S(T * 1.5) * ss(NGOI, NGOI + 0.6, t); C.land(0, t, 0.6); C.dark(0.3); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); F.form(0); F.cloakU.uSpeed.value = 1;
      // Cây tre cong: mọc ở phía sau bên trái, uốn vòm sang phải; người ngồi ở đỉnh vòm, lồng treo ở ngọn
      const moc = out(lin(CHAM + 0.1, NHAC, t), 2.2), vom = 1 + dua * 0.4, goc = C.at(a, -0.5, -3.1), s = 6.7 * moc; cong.visible = moc > 0; cong.dat(0, goc.x, -0.1, goc.z, 0, 0, 0.16, Math.max(0.01, s)); cong.material.uniforms.uUon.value.set(C.r.x, C.r.z, KU * vom); set(cong, 'uQ', Math.exp(-Math.max(0, t - CHAM) * 1.4));
      const diem = (q, u) => { const w = u * KU * vom; return C.at(q, -0.5, -3.1 + (1 - K(w)) / (KU * vom), -0.1 + S(w) / (KU * vom)); };
      nen.visible = t > 0.9; for (let i = 0; i < 16; i++) { const w = PI + (i - 7.5) * 0.24, r = 6.2 + 2.2 * ((i * 7) % 5) / 5, g = out(lin(0.9 + 0.04 * ((i * 5) % 16), 1.9 + 0.04 * ((i * 5) % 16), t), 2.4); C.at(b, K(w) * r, S(w) * r); nen.dat(i, b.x, -0.2, b.z, 0.05 * S(i), 0.05 * K(i), 0.13, Math.max(0.01, (5 + 3.2 * ((i * 3) % 7) / 7) * g)); }
      // Lồng: tám nan khum quanh người, treo lơ lửng dưới ngọn
      const nhac = ss(NHAC - 0.2, NGOI + 0.2, t), tip = diem(c, 6.7).clone(), X = mix(1.5, -0.5, nhac), gx = V(); C.at(gx, X, 1.35, 0); gx.lerp(V(tip.x, 0, tip.z), nhac); const gy = mix(0.02, tip.y - 2.25, nhac) + 0.05 * S(T * 1.5) * nhac, ng = out(lin(LONG, LONG + 0.4, t), 2.4); long.visible = ng > 0; for (let i = 0; i < 8; i++) { const w = i * 0.7854; long.dat(i, gx.x + S(w) * 0.62, gy, gx.z + K(w) * 0.62, -S(w) * 0.30, -K(w) * 0.30, 0.05, 2.15 * ng); } long.dat(8, gx.x, gy + 1.95, gx.z, 0, 0, 0.025, nhac > 0.9 ? 0.4 : 0.001);
      C.put(L, V(gx.x, gy + 0.22, gx.z), PI + 0.9 + 0.12 * S(T * 0.8) * nhac); C.play(L, { limp: 0.5 }, [[0, { hy: -0.66, tp: 46, np: 30, lz: 0.3, rz: 0.24, lx: 0.16, rx: -0.16 }]], t);
      const D = diem(V(), 4.35), hop = ss(0, 1, lin(NHAY, NGOI, t)), NG = { hy: -0.50, hz: 0.0, tp: -6, np: 0, lx: 0.16, lz: 0.40, ly: -0.02, rx: -0.12, rz: 0.34, gx: -0.30, gy: 0.34, gz: 0.16, az: 62, el: 28, ok: 0, ox: 0.44, oy: -0.08, oz: 0.0 }; C.at(a, 0).lerp(D.setY(D.y - 0.40), hop); a.y += 1.1 * S(PI * hop); C.put(F, a, 0.15 * hop); C.play(F, hop > 0 && hop < 1 ? { air: 1, vy: 2 } : {}, [[0, { rest: 1 }], [0.24, { hy: 0, tp: -12, np: -8, gx: -0.34, gy: 1.1, gz: 0.14, az: 0, el: 86, ok: 0, ox: 0.34, oy: 0.4, oz: 0.3, lx: 0.24, rx: -0.24 }], [CHAM, { np: 14, gx: -0.30, gy: 0.34, gz: 0.36, az: 0, el: 88, ok: 0, ox: 0.44, oy: 0.1, oz: -0.16, tp: 26, hy: -0.28, lx: 0.32, rx: -0.30, lz: 0.16, rz: -0.24 }], [1.3, { np: -20, gx: -0.40, gy: 0.4, gz: 0.2, az: 0, el: 88, ok: 0, ox: 0.5, oy: 0.3, oz: 0.2, tp: -4, hy: -0.04, lx: 0.24, rx: -0.24 }], [NHAY, { hy: -0.34, tp: 24, np: -14, lx: 0.24, rx: -0.24, gx: -0.4, gy: 0.3, gz: 0.1, az: 20, el: 70, ok: 0 }], [NGOI - 0.05, { ...NG, hy: -0.3 }], [NGOI + 0.15, { ...NG, hy: -0.56, tp: 8 }], [NGOI + 0.5, NG], [3.8, { ...NG, np: -6, nw: 16 }]], t);
      const hq = ss(NGOI, NGOI + 0.7, t); vong.visible = hq > 0.01; if (vong.visible) { diem(vong.position, 4.35).addScaledVector(C.f, -1.6); vong.position.y += 0.55; vong.lookAt(cam.position); vong.rotateZ(T * 0.35); vong.scale.setScalar(2.35 * (0.8 + 0.2 * hq)); set(vong, 'uFade', 0.85 * hq); }
      if (t < NHAC) { const q = lin(0, NHAC, t); C.lens(cam, C.at(b, mix(4.6, 5.2, q), mix(-1.8, -1.2, q), mix(0.5, 0.75, q)), C.at(c, mix(0.3, 0.6, q), mix(0.1, 0.1, q), mix(1.1, 1.2, q)), 52, 0.03, 0.35 * Math.exp(-Math.max(0, t - CHAM) * 7) * (t > CHAM)); }
      else { const q = ss(0, 1, lin(NHAC, 3.5, t)), w = 0.05 * S(T * 0.3); C.lens(cam, C.at(b, mix(5.2, 6.3, q), mix(-1.2, 0.1, q) + w * 6, mix(0.75, 1.35, q)), C.at(c, -0.2, mix(0.1, 0.25, q), mix(1.2, 2.45, q)), mix(54, 50, q), 0, 0.04); }
    },
    end() { C.hero.form(0); },
  };
});

export const SCORE = {
  'giong-nga:vao': [[[0.02, 'quake0@giong-nga', 0.8], [TROI_, 'moc@giong-nga', 0.9], [NO, 'no@giong-nga', 1], [NO + 0.02, 'trong', 0.9], [GIAO, 'stake@giong-nga', 0.7], [GIAO, 'trong', 0.9], [GIAO + 0.12, 'chuong@giong-nga', 0.8]], null, VAO],
  'giong-nga:mung': [[[CHAM, 'stake@giong-nga', 0.8], [CHAM, 'trong', 0.8], [LONG, 'moc@giong-nga', 0.9], [NHAC, 'vut@giong-nga', 0.5], [NGOI, 'bamboo@giong-nga', 0.5], [NGOI + 0.1, 'chuong@giong-nga', 0.8], [3.3, 'trong', 0.7], [3.8, 'trong', 0.8]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Tre già, măng mọc', phim: { 'giong-nga:vao': buildVao, 'giong-nga:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: tre đâm lên dọc hướng đòn
  const k = fx.kit('giong-nga'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.an(false, p, 4.4, 2.2); k.mang(false, [...k.hang({ x: v.x + d.x * 0.6, z: v.z + d.z * 0.6 }, d.x, d.z, 9, { step: 0.5, side: 0.9, h: 2.6 }), ...k.vong(p, 8, 1.6, 3.2, { rr: 0.12 })], { life: 2 }); k.la(120, [v.x, v.y + 1, v.z], [d.x * 6, 5, d.z * 6], { speed: [2, 9], life: [1, 2.2] });
} };
