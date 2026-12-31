// Thánh Gióng ngoài trận. Ra sân: đứa bé ba tuổi ngồi giữa bảy cái nong đã ăn sạch cơm, vươn vai ba lần, mỗi lần lớn vọt một khúc; máy quay đứng yên ngang tầm mắt đứa bé nên lần cuối chỉ còn thấy đầu gối.
// Ăn mừng: đánh xong thì đi, không chờ thưởng. Ngựa sắt bước lên không trung như lên dốc, vó in lửa lại giữa trời
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { DUST, FIRE, SMOKE } from './chung.js';
import { NOISE, U } from './glsl.js';
import { LIT, lit } from './light.js';

const LON = [0.86, 1.28, 1.74], CAO = [0.36, 0.60, 0.82, 1], GIAO = 2.36, VAO = 3.2, YEN = 1.17 / 1.2;
// ---------- Nong tre ----------
const NONG_V = 'varying vec3 vN,vP,vW; void main(){ vec4 p=instanceMatrix*vec4(position,1.); vP=position; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vec4 w=modelMatrix*p; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const NONG_F = `precision highp float; varying vec3 vN,vP,vW; uniform float uTime; ${NOISE}${LIT} void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float r=length(vP.xz),vanh=smoothstep(.455,.47,r); vec2 g=vP.xz*26.; float o=mod(floor(g.x)+floor(g.y),2.); vec2 f=abs(fract(g)-.5); float dan=o>.5?f.x:f.y,ke=max(f.x,f.y);
  vec3 b=mix(vec3(.50,.35,.15),vec3(.30,.19,.075),smoothstep(.10,.5,dan))*(.8+.35*vn(g*.5)); b*=1.-.6*smoothstep(.40,.5,ke); b=mix(b,vec3(.34,.20,.08)*(.7+.5*vn(vec2(atan(vP.z,vP.x)*30.,vP.y*60.))),vanh); float com=smoothstep(.80,.86,vn(vP.xz*70.))*step(r,.40)*step(0.,vP.y+.1); b=mix(b,vec3(.86,.83,.74),com*.9); // còn sót vài hạt cơm
  vec3 c=shine(b,.75,0.,mix(.55,1.,smoothstep(.1,.45,r)),N,V,shadeOf(vW+N*.02,2.),.3); gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;
const nong = (n) => { const g = new THREE.LatheGeometry([[0.001, 0.012], [0.30, 0.012], [0.42, 0.022], [0.462, 0.06], [0.468, 0.088], [0.492, 0.088], [0.492, 0.045], [0.44, 0], [0.001, -0.002]].map(([x, y]) => new THREE.Vector2(x, y)), 36), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: lit({}), vertexShader: NONG_V, fragmentShader: NONG_F }), n); m.frustumCulled = false; return m; };
const CHO = [[-0.25, -0.78, 0, 0.1], [-0.30, -0.80, 0.075, -0.1], [-0.20, -0.74, 0.15, 0.16], [-0.75, 0.62, 0, 0], [-0.70, 0.66, 0.08, 0.2], [0.35, 0.86, 0, -0.05], [-0.95, -0.05, 0.42, 1.25]]; // [trước, ngang, cao, nghiêng]: hai chồng và một cái dựng đứng tựa vào nhau

export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, M = fx.kit('giong').models, tre = [0, 1, 2].map(() => close(M.clump({ foe: false }))), N = nong(CHO.length), a = V(), b = V(), c = V(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler();
  LON.forEach((t, i) => C.cue(t, () => { const p = { x: C.A.x, y: 0, z: C.A.z }, k = 0.6 + 0.5 * i; art.blast(p, 0.9 + 0.8 * i, DUST, { ringN: 6 + 4 * i }); art.rubble(6 + 8 * i, p, k, { size: [0.04, 0.12 + 0.08 * i] }); if (i) art.slabs(p, 1 + 0.9 * i, { n: 5 + 4 * i, high: 0.6 + 0.3 * i, life: 2 }); if (i === 2) { art.scar('giong', p, 3, 3.4); art.puff(5, FIRE, { at: [p.x, 0.5, p.z], box: 0.5, v: [0, 3, 0], life: [0.3, 0.6], size: [0.6, 1.2], g: -2 }); } fx.emit(8 + 14 * i, fx.KIND.EMBER, { at: [p.x, 0.5, p.z], box: 0.5, v: [0, 2.5, 0], speed: [0.5, 3 + 2 * i], up: true, life: [0.4, 1], size: [0.03, 0.12], g: 2 }); }));
  C.cue(GIAO, () => { C.hero.root.updateWorldMatrix(true, true); C.hero.hold.getWorldPosition(a); fx.emit(26, fx.KIND.SPARK, { at: a.toArray(), box: 0.3, speed: [1, 6], life: [0.15, 0.4], size: [0.3, 0.9], g: 5 }); art.loe(a.x, a.y, a.z, 1.4, [2.6, 1.3, 0.45], 0.14); });
  return {
    props: [N, ...tre], tune: 'giong:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(0, 1, 0.01); F.form(0, t < GIAO); F.cloakU.uSpeed.value = 1.5; const n = LON.filter((q) => t >= q).length, u = n ? t - LON[n - 1] : 0, s0 = CAO[Math.max(0, n - 1)], s1 = CAO[n], k = n ? 1 - Math.exp(-u * 13) * K(u * 17) : 1, s = mix(s0, s1, k); F.jade.uniforms.uGlow.value = n ? 0.5 * n * Math.exp(-u * 3.2) : 0;
      const NGOI = { hy: -0.60, hz: -0.1, tp: 20, np: 6, lx: 0.20, lz: 0.40, rx: -0.20, rz: 0.36, ox: 0.16, oy: 0.12, oz: 0.42, gx: -0.16, gy: 0.12, gz: 0.40, ok: 0 }, VUON = { hy: -0.02, tp: -14, np: -22, ox: 0.44, oy: 1.02, oz: 0.02, gx: -0.44, gy: 1.02, gz: 0.02, az: 0, el: 80, ok: 0, lx: 0.2, rx: -0.2, lp: 22, rp: 22 };
      C.put(F, C.A, 0); F.root.scale.setScalar(s); C.play(F, {}, [[0, NGOI], [0.40, { ...NGOI, np: -8, tp: 14 }], [LON[0] - 0.06, { ...NGOI, hy: -0.5, tp: 26, np: 0 }], [LON[0] + 0.22, VUON], [LON[1] - 0.10, { ...VUON, hy: -0.30, tp: 20, np: 10, ox: 0.4, oy: 0.3, oz: 0.3, gx: -0.4, gy: 0.3, gz: 0.3, lp: 0, rp: 0 }], [LON[1] + 0.2, VUON], [LON[2] - 0.12, { ...VUON, hy: -0.36, tp: 26, np: 12, ox: 0.42, oy: 0.24, oz: 0.3, gx: -0.42, gy: 0.24, gz: 0.3, lp: 0, rp: 0 }], [LON[2] + 0.2, VUON], [GIAO - 0.06, { hy: -0.06, tp: 0, np: 4, ox: 0.4, oy: 0.2, oz: 0.2, gx: -0.48, gy: 0.5, gz: 0.24, az: 0, el: 86, ok: 0, lx: 0.24, rx: -0.24 }], [GIAO + 0.12, { hy: -0.12, tp: 8, np: 6, ox: 0.4, oy: 0.1, oz: 0.16, gx: -0.46, gy: 0.18, gz: 0.2, az: 0, el: 87, ro: 90, ok: 0, lx: 0.25, rx: -0.25 }], [2.8, { rest: 1, gx: -0.44, gy: 0.2, gz: 0.16, az: 0, el: 87, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.12, lx: 0.22, lz: 0.08, rx: -0.22, rz: -0.06, tp: -2, np: -2 }]], t);
      N.visible = t < 2.7; CHO.forEach(([x, z, y, w], i) => { const g = Math.max(0, t - LON[1] - 0.02 * i), l = Math.hypot(x, z) || 1, fly = g > 0, T = Math.min(g, 1.05 + 0.1 * (i % 3)), h = y + (3.2 + 0.7 * (i % 4)) * T - 5.6 * T * T, j = fly ? 0 : LON.slice(0, 1).reduce((v, q) => v + (t > q ? 0.10 * Math.exp(-(t - q) * 7) * Math.abs(S((t - q) * 22)) : 0), 0); C.at(a, x + (x / l) * 3.4 * T, z + (z / l) * 3.4 * T, Math.max(0.02, h + j)); e0.set(w + (fly ? 5 * T * (i % 2 ? 1 : -1) : 0), C.face + i, fly ? 4 * T : 0.05 * i); m4.compose(a, q0.setFromEuler(e0), b.setScalar(i === 6 ? 1.15 : 1)); N.setMatrixAt(i, m4); }); N.instanceMatrix.needsUpdate = true;
      tre.forEach((m, i) => { m.visible = true; C.at(m.position, [-3.4, -4.4, -3.8][i], [-2.6, 0.3, 2.9][i]); m.rotation.set(0, i * 2, 0.04 * S(t * 2 + i)); m.scale.setScalar([1.0, 1.15, 0.95][i]); set(m, 'uFade', 1); });
      if (t < 2.02) { const g = n === 3 ? out(lin(LON[2] + 0.1, 2.02, t), 2) : 0; C.lens(cam, C.at(b, 2.35 - 0.12 * t, 0.42, 0.50), C.at(c, 0, 0, mix(mix(0.40, 0.62, ss(LON[0], LON[1], t)), 1.55, g)), mix(44, 58, g), 0.03, n ? 0.10 * n * Math.exp(-u * 9) : 0); }
      else { const q = out(lin(2.02, VAO, t), 2.6); C.lens(cam, C.at(b, mix(2.2, 3.5, q), mix(0.45, 1.25, q), mix(0.42, 0.62, q)), C.at(c, 0, 0, mix(1.55, 1.14, q)), mix(58, 42, q), mix(0.03, 0, q), 0.12 * Math.exp(-Math.max(0, t - GIAO) * 12) * (t > GIAO)); }
    },
    end() { C.hero.form(0); },
  };
});

// ---------- Ăn mừng ----------
const PHI = 0.62, LEN = 5.2, SZ = 1.25;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, M = fx.kit('giong').models, ngua = close(M.iron({ foe: false, hot: 0.28 })), a = V(), b = V(), c = V(), d = V(), H = V(), P = V(), tam = V(); ngua.rotation.order = 'YXZ'; let vo = 0;
  // Đường lên trời: xoắn ốc quanh chỗ kẻ thua nằm, càng đi càng cao
  const duong = (o, t) => { const u = Math.max(0, t - PHI), g = u < 3.2 ? u : 3.2 + (1 - Math.exp(-(u - 3.2) * 0.8)) / 0.8, w = -2.3 + 0.88 * g, r = 4.3 + 0.35 * g; return o.copy(tam).addScaledVector(C.f, K(w) * r).addScaledVector(C.r, S(w) * r).setY(0.36 * g * g * 1.05 / (1 + 0.12 * g)); };
  return {
    props: [ngua], tune: 'giong:mung',
    start() { C.E.copy(C.A); vo = 0; tam.copy(C.foe.root.position).setY(0); const l = Math.hypot(tam.x, tam.z); if (l > 21) tam.multiplyScalar(21 / l); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, u = Math.max(0, t - PHI), run = ss(0, 0.5, u) * (1 - 0.6 * ss(3.2, 4.6, u)), rear = 0.75 * bump(0, PHI + 0.1, t); C.land(0, t, 0.6); C.dark(0.12); F.form(0); F.cloakU.uSpeed.value = 4 * run; F.cloakU.uLift.value = 0.5 * run; post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      duong(a, t); duong(b, t + 0.05); d.copy(b).sub(a); if (d.lengthSq() < 1e-6) duong(b, PHI + 0.05), d.copy(b).sub(duong(c, PHI)); const yaw = Math.atan2(d.x, d.z), doc = Math.atan2(d.y, Math.hypot(d.x, d.z)), buoc = u * 9.5 * Math.min(1, 0.4 + run), nhun = 0.09 * Math.abs(S(buoc * 0.5)) * run, len = rear + doc * 0.9;
      ngua.visible = true; ngua.position.copy(a); ngua.position.y += nhun + Math.max(0, S(rear)) * 0.85 * SZ; ngua.rotation.set(-len, yaw, -0.10 * run); ngua.scale.setScalar(SZ); set(ngua, 'uT', buoc); set(ngua, 'uQ', clamp(rear * 1.2)); set(ngua, 'uHot', 0.28); set(ngua, 'uFade', 1); ngua.updateMatrixWorld(true);
      const vay = ss(2.6, 3.3, u); C.put(F, ngua.localToWorld(c.set(0, YEN, 0)), yaw - C.face, -len); C.play(F, { seat: true, run: run * 0.6, walk: buoc }, vay > 0 ? [[PHI + 2.6, {}], [PHI + 3.2, { gx: -0.42, gy: 0.98, gz: 0.1, az: 0, el: 82, ok: 0, nw: -74, np: 6, tw: -30 }]] : [[0, {}]], t); // ngoái lại, giơ giáo chào một cái
      if (C.dt > 0 && u > 0.1) { const n = Math.floor(buoc / (PI / 2)); if (n !== vo) { vo = n; const s = n % 2 ? 0.28 : -0.28, x = a.x + K(yaw) * s, z = a.z - S(yaw) * s, y = Math.max(0.05, a.y - 0.05); if (a.y < 0.25) { art.puff(2, DUST, { at: [x, 0.2, z], box: 0.2, speed: [0.6, 2], up: true, life: [0.4, 0.8], size: [0.5, 0.9] }); art.rubble(3, { x, y: 0, z }, 0.7, { size: [0.04, 0.12] }); } else { art.puff(2, FIRE, { at: [x, y, z], box: 0.08, speed: [0, 0.25], life: [1.3, 2.4], size: [0.32, 0.5], grow: 0.5, g: -0.10, drag: 3 }); art.loe(x, y, z, 1.0, [2.4, 1.0, 0.25], 0.2); } fx.emit(5, fx.KIND.EMBER, { at: [x, y, z], box: 0.15, speed: [0.3, 2], life: [0.5, 1.2], size: [0.03, 0.10], g: 1.5 }); } if (Math.random() < 0.4) { ngua.localToWorld(H.set(0, 1.75, 1.35)); art.puff(1, SMOKE, { at: H.toArray(), box: 0.1, v: [d.x * 6, 0.6, d.z * 6], life: [0.3, 0.6], size: [0.2, 0.45], hot: 0.7 }); } }
      C.put(L, H.copy(tam).setY(0.18), PI + 0.6, -1.52); C.play(L, { limp: 0.8 }, [[1.6, { np: 0 }], [2.4, { np: -20 }]], t); // kẻ thua ngước nhìn theo
      if (t < PHI + 0.35) { const q = lin(0, PHI + 0.35, t); b.copy(a).sub(tam).setY(0).normalize(); H.set(S(yaw), 0, K(yaw)); c.copy(a).addScaledVector(H, 0.9 + 0.5 * q).addScaledVector(b, 4.3).setY(1.05); C.lens(cam, V().copy(c), b.copy(ngua.position).setY(1.75 + 0.5 * rear), mix(48, 50, q), 0.04, 0.05); }
      else { const q = ss(0, 1, lin(PHI + 0.35, 4.4, t)); b.copy(tam).addScaledVector(C.f, mix(-0.6, -1.7, q)).addScaledVector(C.r, mix(1.7, 1.3, q)).setY(mix(0.42, 0.5, q)); c.copy(ngua.position); c.y += 1.3; const g = ss(2.5, 4.3, t); H.copy(a).sub(tam).setY(0).normalize(); d.normalize(); // bám lên sau lưng: thấy người ngoái lại, dưới kia là mặt trống nhỏ dần
        P.copy(a).addScaledVector(H, -3.6).addScaledVector(d, -2.6); P.y = a.y + 3.3; b.lerp(P, g); P.copy(a).addScaledVector(d, 0.35); P.y = a.y + 2.15 + Math.max(0, S(len)) * 0.85 * SZ; c.lerp(P, g); C.lens(cam, V().copy(b), V().copy(c), mix(62, 44, ss(0.3, 1, q)), 0.05 * (1 - q), 0.02); }
    },
    end() { C.hero.form(0); },
  };
});

export const SCORE = {
  'giong:vao': [[[0.1, 'cock', 0.4, 0.5, 1.2], [LON[0], 'trong', 0.7, 0, 1.35], [LON[0], 'jump', 0.6, 0, 1.2], [LON[1], 'trong', 0.85, 0, 1.12], [LON[1], 'bounce', 0.6], [LON[2], 'trong', 1, 0, 0.85], [LON[2], 'stomp', 0.8], [GIAO, 'forge', 0.7, 0, 1.2], [GIAO + 0.12, 'ready_giong', 0.9]], null, VAO],
  'giong:mung': [[[0.02, 'neigh', 0.9], [PHI, 'trong', 0.8], [PHI + 0.1, 'charge', 0.7, 0, 0.9], [2.0, 'soar', 0.5, 0, 0.9], [PHI + 3.1, 'neigh', 0.5, 0.2, 1.05], [PHI + 3.2, 'trong', 0.6]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Giặc tan, ta về trời', phim: { 'giong:vao': buildVao, 'giong:mung': buildMung }, ha(fx, v, d) {
  const A = fx.art(), p = { x: v.x, y: 0, z: v.z }, h = [v.x, v.y + 1, v.z]; A.loe(...h, 1.6, [2.8, 1.3, 0.35], 0.2); A.puff(7, FIRE, { at: h, box: 0.3, v: [d.x * 5, 1.5, d.z * 5], speed: [0.5, 2.5], life: [0.6, 1.1], size: [0.6, 1.2], g: -1.5 }); fx.emit(70, fx.KIND.EMBER, { at: h, box: 0.4, v: [d.x * 6, 3, d.z * 6], speed: [1, 6], life: [0.8, 1.7], size: [0.04, 0.16], g: 3 }); A.slabs(p, 2, { n: 9, glow: 0.8 }); A.rubble(16, p, 1.1, { v: [d.x * 3, 0, d.z * 3], glow: 0.5 });
} };
