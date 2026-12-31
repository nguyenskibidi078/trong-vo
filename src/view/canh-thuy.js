// Thủy Tinh ngoài trận. Ra sân: mặt trống hoá mặt nước, dưới nước có bóng người lộn ngược đang bước tới mà bên trên không có ai; máy quay lật nửa vòng thì cái bóng mới là người thật.
// Ăn mừng: ngửa bàn tay trái cho nước dâng, kẻ thua nổi lềnh bềnh, cá voi lượn dưới chân. Năm nào nước cũng dâng, chỉ khác là lần này thắng
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, ss } from './phim.js';
import { NOISE, U } from './glsl.js';
import { LIT, lit } from './light.js';
import { stride } from './moves.js';

// ---------- Mặt nước ----------
// Lỗ: khoét mặt sân, vẽ đáy nước và đẩy độ sâu ra xa, nên thứ đặt dưới sân hiện ra trong vũng nước. Màng: lớp mặt phủ lên trên, có gợn, soi trời
const PH = /* glsl */`uniform vec3 uTam; uniform float uRong,uTime; float mep(vec2 p){ vec2 q=p-uTam.xz; float a=atan(q.y,q.x),r=length(q); return uRong-r-min(uRong*.22,1.6)*(fbm3(vec2(a*1.3+4.,r*.22)+uTime*.12)-.35); }`;
const MAT_V = 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=cameraPosition.y<w.y?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w; }'; // máy quay phản chiếu của sàn nằm dưới đất, khỏi vẽ vào gương
const LO_F = `precision highp float; varying vec3 vW; ${NOISE}${PH} uniform sampler2D uPat; void main(){ if(mep(vW.xz)<0.||length(vW.xz)>30.) discard; vec3 d=normalize(vW-cameraPosition); d.y-=.12; float t=-6.5/min(d.y,-.05); vec2 p=vW.xz+d.xz*t; float fog=exp(-t*.115);
  vec3 g=texture2D(uPat,p/60.+.5+vec2(vn(p*.7+uTime*.5)-.5,vn(p*.7+9.-uTime*.4)-.5)*.004).rgb; float ca=pow(1.-abs(vn(p*.9+vec2(uTime*.5,vn(p*.6-uTime*.3)*2.))*2.-1.),6.);
  vec3 c=mix(vec3(.0015,.012,.018),vec3(.006,.060,.070),fog); c+=(vec3(.10,.42,.40)*g.r+vec3(.02,.10,.10)*g.g)*fog*1.1+vec3(.04,.30,.30)*ca*fog; gl_FragColor=vec4(c,1.); gl_FragDepth=.99996; }`;
const MANG_F = `precision highp float; varying vec3 vW; ${NOISE}${LIT}${PH} uniform vec4 uGon[8]; uniform vec3 uFeet[2]; uniform float uYen;
void main(){ vec2 p=vW.xz; float e=mep(p); if(e<0.||length(p)>30.) discard; vec3 V=normalize(cameraPosition-vW); float D=distance(cameraPosition,vW),near=exp(-D*.035); vec2 s=(vec2(vn(p*1.3+uTime*vec2(.5,.2)),vn(p*1.3+7.-uTime*vec2(.3,.45)))-.5)*.10*uYen+(vec2(vn(p*4.1-uTime*.9),vn(p*4.1+3.+uTime*.8))-.5)*.07*uYen*near; float li=0.;
  for(int i=0;i<8;i++) if(uGon[i].w>0.){ vec2 q=p-uGon[i].xy; float r=length(q)+1e-3,a=uTime-uGon[i].z,h=r-a*2.1,w=uGon[i].w*exp(-a*1.15)*exp(-abs(h)*(1.7-min(a,.8)))*smoothstep(0.,.08,a); s+=q/r*w*cos(h*8.)*.42; li+=w*max(0.,cos(h*8.)); }
  vec3 N=normalize(vec3(s.x,1.,s.y)); float nv=clamp(dot(N,V),0.,1.),fr=.035+.965*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 c=min(soi(R,.16),vec3(1.1))*fr*1.1+uKeyC*pow(max(dot(R,uL),0.),260.)*.14; float al=mix(.20,.96,fr); c+=vec3(.004,.050,.055)*(1.-fr)*.9; c+=vec3(.30,.75,.78)*li*.16;
  float n=vn(p*5.+uTime*.7)*.6+vn(p*13.-uTime)*.4,fo=smoothstep(.34,.0,e)*smoothstep(.30,.62,n)+smoothstep(.07,.0,e); for(int i=0;i<2;i++){ float r=length(p-uFeet[i].xz); fo+=.35*smoothstep(.62,.20,r+.25*(n-.5))*smoothstep(.45,.75,n)*step(uFeet[i].y,.9); }
  fo=clamp(fo,0.,1.); c=mix(c,vec3(.62,.86,.88)*(uSkyC*.5+uKeyC*.16)*(.6+.6*n),fo*.85); al=max(al,fo*.85); gl_FragColor=vec4(c*mix(1.,1.,al),al); }`;
export function matNuoc(C) {
  const u = lit({ uTam: { value: V() }, uRong: { value: 0 }, uPat: C.pat, uFeet: U.uFeet, uYen: { value: 1 }, uGon: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } }), geo = new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2); let i = 0;
  const lo = new THREE.Mesh(geo, new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, uniforms: u, vertexShader: MAT_V, fragmentShader: LO_F })), mang = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: MAT_V, fragmentShader: MANG_F }));
  for (const m of [lo, mang]) m.frustumCulled = false; lo.renderOrder = -10; mang.renderOrder = 1; // lỗ vẽ ngay sau sân, trước mọi thứ khác
  return { lo, mang, u, on(p, r, y = 0.02) { lo.visible = mang.visible = r > 0.02; u.uTam.value.copy(p); u.uRong.value = r; mang.position.y = y; lo.position.y = 0.012; }, gon(x, z, w = 1) { u.uGon.value[i++ % 8].set(x, z, U.uTime.value, w); }, lang() { u.uGon.value.forEach((q) => q.set(0, 0, 0, 0)); } };
}

// ---------- Ra sân ----------
const LAT = 1.22, TROI = 1.72, VAO = 3.1, DI = 1.75; // LAT: máy quay bắt đầu lật, TROI: người thật trồi lên, DI: m/s lúc đi dưới nước
export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx } = C, k = fx.kit('thuy'), nuoc = matNuoc(C), a = V(), b = V(), c = V(), RUN = 0.42, step = (t) => (Math.min(t, 1.12) * DI * 2 * PI) / stride(RUN), x0 = -1.12 * DI; let foot = 0;
  C.cue(TROI, () => { const p = { x: C.A.x, y: 0, z: C.A.z }; k.tung('vanh', p, 0.26, { rate: 1.9 }); for (const [x, z, s] of [[-3.0, 0, 1.0], [-3.4, -2.2, 0.7], [-3.4, 2.2, 0.7]]) k.tung('cot', C.xyz(x, z), s, { rate: 1.4 }); k.giot(70, [p.x, 0.5, p.z], [0, 8, 0], 1.5, { box: 0.6, up: true, life: [0.5, 1.1], size: [0.05, 0.17] }); k.mist(12, [p.x, 0.5, p.z], { box: 0.9 }); nuoc.gon(p.x, p.z, 2.4); });
  C.every(TROI, VAO - 0.35, (dt, t) => { const e = Math.exp(-(t - TROI) * 1.9); for (const s of [-1, 1]) if (Math.random() < e) k.giot(2, C.arr(-0.05, s * (0.25 + 0.25 * Math.random()), 0.7 + 0.95 * Math.random()), C.dir(0.2, s * 0.4, -0.6), 0.35, { box: 0.12, speed: [0.1, 0.7], life: [0.3, 0.6], size: [0.025, 0.07] }); }); // nước chảy khỏi vai giáp
  C.cue(2.12, () => { for (let i = 0; i < 9; i++) { const w = -1.3 + i * 0.32; k.giot(6, C.arr(K(w) * 1.7, S(w) * 1.7, 1.0), C.dir(K(w) * 5 - S(w) * 4, S(w) * 5 + K(w) * 4, 1.6), 0.8, { box: 0.15, life: [0.3, 0.6], size: [0.04, 0.12] }); } nuoc.gon(C.xyz(1.1).x, C.xyz(1.1).z, 1.5); });
  return {
    props: [nuoc.lo, nuoc.mang], tune: 'thuy:vao',
    start() { foot = 0; nuoc.lang(); C.E.copy(C.A); }, // mọi chỗ trong màn này tính từ chân Thủy Tinh
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(0, 1, 0.01); F.cloakU.uLift.value = 0; F.cloakU.uSway.value = 0; C.dark(0.30 * (1 - ss(TROI, VAO, t)));
      nuoc.on(C.A, 11 * out(t / 0.7, 2) * (1 - ss(2.35, VAO - 0.05, t) ** 1.5), 0.02);
      if (t < TROI) {
        const go = Math.min(t, 1.12), x = x0 + go * DI, n = Math.floor(step(t) / PI), stop = ss(0.98, 1.14, t), g = lin(LAT, TROI, t);
        if (n !== foot && t < 1.14) { foot = n; const p = C.xyz(x + 0.25, n % 2 ? 0.1 : -0.1); nuoc.gon(p.x, p.z, 1.15); }
        C.put(F, C.at(a, x, 0, -0.03), PI, PI); F.cloakU.uSpeed.value = 2.2 * (1 - stop); C.act(F, { run: RUN * (1 - stop), walk: step(t), dir: [0, 1], rest: stop }); if (F.jade) F.jade.uniforms.uGlow.value = 0.9;
        const e = ss(0, 1, g); C.lens(cam, C.at(b, mix(2.7, 2.45, ss(0, LAT, t)) - 0.15 * e, mix(1.7, 0.8, ss(0, TROI, t)), mix(1.05, 0.72, ss(0, LAT, t)) - 0.3 * e), C.at(c, mix(x * 0.85, 0, e), 0, mix(-0.70, -1.0, ss(0.2, TROI, t))), mix(48, 50, e), PI * e);
        post.uFlood.value = 1.12 * ss(0.62, 1, g); post.uClear.value = 0.55;
      } else {
        const q = t - TROI, up = out(q / 0.34, 2); C.put(F, C.at(a, 0, 0, mix(-1.15, 0, up)), 0.12); F.cloakU.uSpeed.value = mix(7, 1.5, ss(0, 0.8, q)); F.cloakU.uLift.value = 0.8 * (1 - ss(0, 0.7, q)); if (F.jade) F.jade.uniforms.uGlow.value = 1.5 * Math.exp(-q * 2.4);
        C.play(F, {}, [[TROI, { hy: -0.34, tp: 34, np: 26, gx: -0.42, gy: 0.3, gz: -0.2, az: -150, el: -12, ro: 160, ok: 1 }], [2.02, { hy: -0.2, hw: -34, tp: 4, tw: -34, np: 4, gx: -0.44, gy: 0.5, gz: -0.1, az: -140, el: 30, ro: 20, ok: 1 }], [2.2, { hy: -0.16, hw: 22, tp: 14, tw: 30, np: 0, gx: 0.16, gy: 0.16, gz: 0.36, az: 88, el: -12, ro: 20, ok: 1, lz: 0.42, rz: -0.38 }], [2.5, { hy: -0.14, hw: 20, tp: 12, tw: 30, gx: 0.18, gy: 0.2, gz: 0.3, az: 96, el: -10, ro: 20, ok: 1, lz: 0.4, rz: -0.36 }], [2.85, {}]], t);
        const w = q / (VAO - TROI); C.lens(cam, C.at(b, mix(3.5, 3.0, out(w, 2)), mix(-1.25, -1.0, w), mix(0.42, 0.66, w)), C.at(c, 0, 0.12, mix(1.02, 1.22, ss(0, 0.4, w))), mix(47, 42, out(w, 2)), -0.03 * (1 - w), 0.16 * Math.exp(-q * 7));
        post.uFlood.value = 1.12 * (1 - out(q / 0.42, 2)); post.uClear.value = 0.8;
      }
    },
  };
});

// ---------- Ăn mừng ----------
const LEN = 5.0, CAO = 1.75; // CAO: máy quay cất lên cao để thấy cá voi
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx } = C, k = fx.kit('thuy'), nuoc = matNuoc(C), a = V(), b = V(), c = V(), MUC = { value: 0 };
  const whale = close(k.beast('whale'), ['h21(floor(gl_FragCoord.xy))>smoothstep(uK>2?1.6:1.,uK>2?4.6:3.4,far)', 'false', {}], ['gl_FragColor=vec4(c,1.); }', 'c=mix(c,vec3(.003,.036,.044),1.-exp(-max(uMuc-vW.y,0.)*.07)); gl_FragColor=vec4(c,1.); }', { uMuc: MUC }], ['void main(){', 'uniform float uMuc; void main(){', {}]); whale.rotation.order = 'YXZ';
  C.cue(0.3, () => nuoc.gon(C.A.x, C.A.z, 2)); C.every(0.5, 99, (dt) => { if (Math.random() < dt * 1.1) { const w = Math.random() * 6.3, r = 1 + 5 * Math.random(); nuoc.gon(C.A.x + S(w) * r, C.A.z + K(w) * r, 0.5 + 0.4 * Math.random()); } if (Math.random() < dt * 1.6) nuoc.gon(C.foe.root.position.x, C.foe.root.position.z, 0.7); });
  return {
    props: [nuoc.lo, nuoc.mang, whale], tune: 'thuy:mung',
    start() { nuoc.lang(); const l = Math.hypot(C.A.x, C.A.z); if (l > 20) C.A.multiplyScalar(20 / l); C.E.copy(C.A); }, // đứng sát mép sân thì kéo cả hai vào trong cho đủ chỗ nước
    update(t, cam, post) {
      const F = C.hero, L = C.foe, y = 0.34 * ss(0.5, 2.3, t), T = U.uTime.value; MUC.value = y; C.dark(0.32); nuoc.on(C.A, 26 * ss(0.1, 2.1, t) ** 1.4, 0.02 + y); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      C.put(F, C.A, 0.10); F.cloakU.uSpeed.value = 1.8; F.cloakU.uLift.value = 0.12 + 0.1 * S(T * 0.8); F.cloakU.uSway.value = 0.1 * S(T * 0.6); if (F.jade) F.jade.uniforms.uGlow.value = 1.1 * ss(0.4, 1.6, t);
      C.play(F, { rest: 1 }, [[0, { np: 6, ox: 0.3, oy: 0.0, oz: 0.1 }], [0.45, { np: 10, ox: 0.26, oy: 0.02, oz: 0.42, tp: 4 }], [1.7, { np: -4, tp: -6, hw: -6, ox: 0.30, oy: 0.62, oz: 0.44 }], [2.6, { np: -2, nw: 8, tp: -5, hw: -6, ox: 0.34, oy: 0.56, oz: 0.42 }]], t); C.palm(F, c, 0.12, 0, 150);
      const noi = ss(0.7, 1.7, t), d = 0.10 * Math.max(0, t - 1); C.put(L, C.at(a, 2.6 + 1.1 * (1 - Math.exp(-d)), 0.9 + d * 0.4, 0.15 + Math.max(0, y - 0.13) + 0.025 * S(T * 1.7) * noi), 1.45 + 0.13 * Math.max(0, t - 0.8), -1.45 + 0.05 * S(T * 1.3) * noi, 0.06 * S(T * 1.1 + 1) * noi); C.play(L, { limp: 0.75 }, [[0, { lx: 0.16, ly: 0.02, lz: 0.05, lp: 30, rx: -0.13, ry: 0.04, rz: -0.02, rp: 34, fly: 1, tp: -8, ox: 0.62, oy: 0.4, oz: 0.02, gx: -0.6, gy: 0.36, gz: 0 }]], 0); L.cloakU && (L.cloakU.uSpeed.value = 0.5);
      // cá voi lượn vòng tròn dưới chân, vòng đầu chui ngang đúng lúc máy quay lên cao
      const w = PI / 2 + (t - 3.35) * 0.62, kx = -6.2 * S(w), kr = 2.8 * K(w); whale.visible = t > CAO - 0.4; whale.scale.setScalar(1.05); C.at(whale.position, 0.9 + 6.2 * K(w), -2.9 + 2.8 * S(w), -3.0 + 0.35 * S(w * 2)); whale.rotation.set(0.05 * S(w * 3), Math.atan2(C.f.x * kx + C.r.x * kr, C.f.z * kx + C.r.z * kr), -0.22); whale.material.uniforms.uT.value = t; whale.material.uniforms.uQ.value = 0.25 * S(t * 1.5);
      if (t < CAO) { const q = t / CAO; C.lens(cam, C.at(b, mix(5.7, 5.2, q), mix(0.7, 0.35, q), mix(0.62, 0.86, q) + y), C.at(c, 0.6, 0.22, mix(0.82, 1.0, q)), mix(38, 34, q)); }
      else { const q = out((t - CAO) / 2.6, 3), g = 0.9 + 0.35 * q + 0.03 * Math.max(0, t - LEN); C.lens(cam, C.at(b, 0.3 + K(g) * mix(3.9, 4.4, q), S(g) * mix(3.9, 4.4, q), mix(1.7, 5.0, q)), C.at(c, mix(0.3, 1.1, q), 0.25 * q, mix(1.0, -0.35, q)), mix(46, 56, q)); }
    },
  };
});

// Tiếng: [giây, tên tiếng, to nhỏ, trái phải, nhanh chậm], quãng im, độ dài
export const SCORE = {
  'thuy:vao': [[[0, 'deep', 0.55, 0, 1.3], [0.22, 'step_thuy', 1, -0.3, 0.7], [0.62, 'step_thuy', 1, -0.1, 0.66], [1.02, 'step_thuy', 1, 0, 0.6], [LAT, 'crest', 0.5, 0, 1.5], [TROI - 0.03, 'slam', 0.6], [TROI, 'thuyx', 0.6], [2.08, 'big_thuy', 0.9], [2.12, 'trong', 0.8]], null, VAO],
  'thuy:mung': [[[0.1, 'crest', 0.7, 0, 0.8], [0.5, 'deep', 0.6], [CAO + 0.5, 'whale', 0.55, 0.2, 0.6], [2.4, 'trong', 0.7], [2.75, 'trong', 0.6]], null, LEN],
};
// ha: thêm gì vào khoảnh khắc thời gian đứng lại. v: chỗ kẻ thua, d: hướng đòn đánh tới
export default { vao: VAO, mung: LEN, cau: 'Nước lại dâng', phim: { 'thuy:vao': buildVao, 'thuy:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('thuy'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.tung('vanh', p, 0.46, { rate: 1.7 }); k.tung('cot', { x: v.x + d.x * 2.6, y: 0, z: v.z + d.z * 2.6 }, 0.45, { rate: 1.5 }); k.wet(p, 4, 3);
  k.giot(150, [v.x, v.y + 1, v.z], [d.x * 5, 4.5, d.z * 5], 1.9, { box: 0.9, life: [0.7, 1.4], size: [0.04, 0.20], g: 9 });
} };
