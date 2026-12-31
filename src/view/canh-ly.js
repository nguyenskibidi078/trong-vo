// Hồ Ly Tinh ngoài trận. Ra sân: người đẹp cầm đốm lửa đi trong sương dưới trăng, nhưng cái bóng hắt lên màn sương phía sau lại là con cáo, chín cái đuôi từ từ xoè ra.
// Ăn mừng: nàng hiện ra sau lưng, thọc tay vào lôi hồn. Hồn mang hình chính kẻ thua, níu lấy thân mình mà vẫn bị giật đứt; thân bạc phếch đổ sập, hồn chui vào miệng nàng, mắt và chín đuôi bừng sáng
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { STEAM } from './chung.js';
import { HUT, phai } from './vet.js';
import { lot } from './canh-hoa.js';
import { chi, hon, lua } from './hon.js';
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
// HIEN: nàng hiện ra sau lưng. THOC: bàn tay thọc vào lưng. LOI: bắt đầu lôi. DUT: hồn đứt khỏi thân. DO: thân đập xuống sân. HIT: hồn chui vào miệng. HET: nuốt xong, đuôi và mắt bừng lên
const HIEN = 0.34, THOC = 0.74, LOI = 0.98, DUT = 2.18, DO = 2.86, HIT = 2.88, HET = 3.80, LEN = 5.4, KHUNG = 0.10, THAN = 0.72;
// Hồn mang đúng hình người thua, tự có dáng riêng: mỗi khung cho lưới tạo dáng hồn, chép lại, rồi mới tạo dáng thân. Lúc hít thì cả hồn thuôn lại, chui đầu vào trước
const taoHon = (F) => { const o = hon(F.mesh, false), m = o.material, u = { uHut: { value: new THREE.Vector4(0, 0, 0, 0) }, uTruc: { value: new THREE.Vector4(0, 1, 0, 0) }, uGoc: { value: new THREE.Vector4(0, 0, 0, 0) }, uDoc: { value: V(0, 1, 0) } }; Object.assign(m.uniforms, u); m.vertexShader = m.vertexShader.replace('void main()', () => HUT + 'void main()').replace('vW=w.xyz;', 'if(uHut.w>0.) w.xyz=hut(w.xyz,vN2); vW=w.xyz;'); o.hut = u; return o; };
const mat = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xyz+=vec3(position.xy*vec2(.085,.030),.03); gl_Position=projectionMatrix*c; }', fragmentShader: 'uniform float uK; varying vec2 vP; void main(){ float r=length(vP*vec2(1.,1.)),g=pow(max(1.-r,0.),2.6),l=smoothstep(.30,.0,length(vP*vec2(2.4,1.)));  gl_FragColor=vec4((vec3(.15,1.2,1.15)*g+vec3(1.,1.8,1.7)*l)*uK,1.); }' })); m.frustumCulled = false; m.renderOrder = 9; return m; };
// Lưới tí hon không bao giờ hiện, chỉ để shader của hồn được dịch sẵn, tới lúc lôi hồn máy không khựng
const moi = () => { const g = new THREE.PlaneGeometry(0.01, 0.01), n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(0.25), 4)); return taoHon({ mesh: { geometry: g, skeleton: new THREE.Skeleton([new THREE.Bone()]) } }); };
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, a = V(), b = V(), c = V(), P = V(), MOI = V(), NGUC = V(), HN = V(), truc = V(), goc = V(), doc = V(), soi = chi(false), mt = [mat(), mat()], cache = new Map(); let hn = null, giau = null, dau = null;
  const LANH = [0.7, 1.9, 1.8], sao = (n, p, o2 = {}) => fx.emit(n, fx.KIND.STAR, { at: p.toArray(), box: 0.12, speed: [0.5, 3.5], life: [0.3, 0.8], size: [0.03, 0.11], g: -0.4, ...o2 });
  C.cue(HIEN, () => { for (let i = 0; i < 5; i++) khoi(art, 1, C.arr(-0.1, (i - 2) * 0.22, 0.3 + 0.3 * (i % 3)), { size: [0.4, 0.8], life: [0.4, 0.8], v: C.dir(-0.6, (i - 2) * 0.4, 0.4) }); });
  C.cue(THOC, () => { art.loe(NGUC.x, NGUC.y, NGUC.z, 0.9, LANH, 0.14); sao(26, NGUC, { v: C.dir(3.2, 0, 0.6) }); });
  C.every(LOI, DUT, () => { if (Math.random() < 0.8) sao(1, NGUC, { v: C.dir(-1.4, 0, 0.5), speed: [0, 0.8] }); });
  C.cue(DUT, () => { art.loe(NGUC.x, NGUC.y, NGUC.z, 1.7, LANH, 0.16); sao(44, NGUC, { speed: [1, 6], size: [0.04, 0.15] }); C.ring(C.A.x, C.A.z, 0.01); });
  C.cue(DO, () => { const p = C.xyz(THAN + 0.9); art.blast(p, 1.1, STEAM, { tint: SUONG, ringN: 10 }); for (let i = 0; i < 6; i++) khoi(art, 1, C.arr(THAN + 0.3 * i, (i % 2 ? 0.4 : -0.4), 0.12), { size: [0.4, 0.8], life: [0.6, 1.1], v: C.dir(0.3, i % 2 ? 1.4 : -1.4, 0.3) }); });
  C.every(HIT, HET, () => sao(1, HN, { speed: [0, 0.6], life: [0.2, 0.45], size: [0.02, 0.06] }));
  C.cue(HET + 0.12, () => { art.loe(MOI.x, MOI.y, MOI.z, 0.5, LANH, 0.14); });
  return {
    props: [soi, ...mt, moi()], tune: 'ly:mung',
    start() { C.E.copy(C.A); giau = null; dau = C.foe.head.children.find((g) => g.children[0]?.geometry?.parameters?.radius === 0.155); hn = null; if (C.foe.mesh && C.foe.live) { hn = cache.get(C.foe) ?? taoHon(C.foe); cache.set(C.foe, hn); C.scene.add(hn); hn.visible = false; } },
    update(t0, cam, post) {
      // hai nhịp khựng: lúc tay thọc vào và lúc giật đứt
      const nghi = (x, m, d) => (x < m ? 0 : x < m + d ? x - m : d * (1 - ss(m + d, m + d + 0.3, x))), t = t0 - nghi(t0, THOC, KHUNG * 0.8) - nghi(t0, DUT, KHUNG);
      const F = C.hero, L = C.foe, T = U.uTime.value, loi = ss(LOI, DUT, t), dut = t >= DUT, nga = lin(DUT + 0.06, DO, t), k = lin(HIT, HET, t), bung = ss(HET - 0.10, HET + 0.40, t); C.land(1, t, 0.5); C.dark(0.45 * ss(0.1, 0.7, t) - 0.10 * bung); post.uBlack.value = 0.46 * ss(0.1, 0.7, t) * (1 - ss(HET + 0.3, 5, t)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      // Nàng: rình sau vai, thọc tay, lấy cả thân mà lôi, giật ngược lên cao rồi kéo hồn xuống miệng
      const lui = -0.62 * ss(LOI, DUT, t) ** 1.2 - 0.16 * ss(DUT, DUT + 0.12, t), DAY = { hw: 24, tw: 14, tr: 0, gx: -0.34, gy: 0.02, gz: -0.06, ok: 0 };
      C.put(F, C.at(a, lui, mix(-0.40, -0.16, ss(THOC - 0.08, LOI, t)), 0), 0); F.root.visible = t >= HIEN; C.play(F, {}, [[HIEN, { ...DAY, hw: -20, tw: -18, np: 10, nw: 10, hy: -0.10, tp: 8, ox: 0.30, oy: 0.20, oz: -0.10, lz: 0.2, rz: -0.25 }], [THOC - 0.10, { ...DAY, hw: -34, tw: -26, np: 10, nw: 14, hy: -0.12, tp: 6, ox: 0.34, oy: 0.34, oz: -0.24, lz: 0.24, rz: -0.30 }], [THOC, { ...DAY, hw: 30, tw: 20, np: 6, nw: 6, hy: -0.16, tp: 20, ox: 0.12, oy: 0.36, oz: 0.66, lz: 0.40, rz: -0.40 }], [LOI, { ...DAY, hw: 26, tw: 16, np: 8, hy: -0.18, tp: 18, ox: 0.12, oy: 0.36, oz: 0.62, lz: 0.40, rz: -0.36 }], [LOI + 0.5, { ...DAY, hw: 0, tw: -6, np: 14, hy: -0.24, tp: -4, ox: 0.12, oy: 0.40, oz: 0.52, lz: 0.42, rz: -0.34 }], [DUT - 0.12, { ...DAY, hw: -10, tw: -14, np: 16, hy: -0.28, tp: -12, ox: 0.10, oy: 0.44, oz: 0.50, lz: 0.44, rz: -0.32 }], [DUT + 0.10, { ...DAY, hw: -26, tw: -20, np: -14, hy: -0.10, tp: -16, ox: 0.26, oy: 0.86, oz: 0.24, lz: 0.34, rz: -0.32 }], [HIT, { ...DAY, hw: -10, tw: -8, np: -14, hy: -0.06, tp: -10, ox: 0.36, oy: 0.52, oz: 0.42, lz: 0.26, rz: -0.24 }], [HET - 0.1, { ...DAY, hw: 0, tw: 0, np: -18, hy: -0.04, tp: -10, ox: 0.40, oy: 0.20, oz: 0.30, lz: 0.22, rz: -0.18 }], [HET + 0.18, { ...DAY, hw: 0, tw: 0, np: 16, hy: -0.12, tp: 14, ox: 0.14, oy: 0.34, oz: 0.34, lz: 0.22, rz: -0.18 }], [HET + 0.6, { ...DAY, hw: 0, tw: 0, np: -4, hy: -0.04, tp: -6, ox: 0.34, oy: 0.10, oz: 0.12, lz: 0.20, rz: -0.14 }], [4.9, { rest: 1, np: 8, tp: -2, nw: -6 }]], t); C.palm(F, P, 0.10, 0, 0); F.head.localToWorld(MOI.set(0, 0.07, 0.135)); phai(F, 0, bung);
      F.root.updateWorldMatrix(true, true); mt.forEach((m, i) => { m.visible = bung > 0.02 && t < 5.2; F.head.localToWorld(m.position.set(i ? 0.034 : -0.034, 0.118, 0.118)); m.material.uniforms.uK.value = 1.1 * bung * (0.9 + 0.1 * S(T * 23)); });

      // Hồn: tuột khỏi lưng, hai tay níu vai thân mình, chân đạp; đứt rồi thì bị xách lên giãy, cuối cùng chui đầu vào miệng nàng
      const coHon = hn && t >= LOI - 0.02 && t < HET; if (hn) { hn.visible = !!coHon; }
      if (coHon) {
        const gi = 1 + 0.8 * dut, qx = THAN - 0.06 + lui * 0.92 - 0.05 * S(t * 21) * loi, xach = ss(DUT, DUT + 0.14, t), ngh = mix(mix(0.05, 0.52, loi), -0.10, xach), lac = 0.16 * S(t * 13) * xach * (1 - k);
        const nt = ss(0, 0.45, loi), NIU = { bare: 1, fly: 1, hy: 0, tp: mix(-30, 22, nt), np: mix(-40, -10, nt) + 10 * S(t * 11), ok: 0, ox: mix(0.40, 0.20, nt) + 0.04 * S(t * 19), oy: mix(0.10, 0.44, nt), oz: mix(-0.40, 0.56, nt), gx: -mix(0.40, 0.20, nt), gy: mix(0.10, 0.42, nt) + 0.06 * S(t * 17), gz: mix(-0.40, 0.56, nt), az: 0, el: 20, lx: 0.14, lz: -0.06 + 0.22 * S(t * 12), rx: -0.14, rz: -0.06 - 0.22 * S(t * 12), lp: 30, rp: 30, tw: 12 * S(t * 9) * gi }, GIAY = { ...NIU, tp: -12, np: -30, ox: 0.30 + 0.20 * S(t * 16), oy: 0.62 + 0.3 * S(t * 14), oz: 0.30, gx: -0.30 - 0.20 * S(t * 15 + 1), gy: 0.60 + 0.3 * S(t * 13 + 2), gz: 0.30, lz: 0.30 * S(t * 15), rz: -0.30 * S(t * 15), tw: 18 * S(t * 10) }, X = {}; for (const key in NIU) X[key] = mix(NIU[key], GIAY[key], xach);
        // lúc bị xách: ngực hồn dính vào bàn tay nàng
        C.at(a, qx, 0, -0.20 + 0.08 * loi); if (xach > 0) { b.copy(P).addScaledVector(C.f, 0.10); b.y -= 1.62; a.lerp(b, xach); } const gan = ss(HIT - 0.22, HIT + 0.12, t); if (gan > 0) { b.copy(MOI).addScaledVector(C.f, 0.46 - 0.10 * k); b.y -= 1.66; a.lerp(b, gan); } C.put(L, a, 0, -ngh * 0.9, lac); C.play(L, { limp: 0 }, [[0, X]], t); L.root.updateMatrixWorld(true); hn.keep(L.root, C.face); hn.position.copy(L.root.position); hn.rotation.set(0, C.face, 0); hn.scale.setScalar(1);
        L.torso.localToWorld(HN.set(0, 0.40, 0)); hn.set('uFade', ss(LOI - 0.02, LOI + 0.12, t)); hn.set('uHit', 0.24 + 0.35 * bump(DUT - 0.04, DUT + 0.25, t0)); hn.set('uFoe', 0);
        const H = hn.hut; L.head.localToWorld(goc.set(0, 0.30, 0)); doc.set(0, -1, 0).transformDirection(L.root.matrixWorld); goc.addScaledVector(doc, -0.05); truc.copy(C.f); H.uHut.value.set(MOI.x, MOI.y, MOI.z, k > 0 ? Math.max(1e-4, 0.95 * k) : 0); H.uGoc.value.set(goc.x, goc.y, goc.z, 0.9 * ss(HIT, HET, t)); H.uDoc.value.copy(doc); H.uTruc.value.set(truc.x, truc.y, truc.z, 0.5);
      }
      // Thân: đứng loạng choạng, ưỡn ngực lên vì bị lôi từ sau lưng, hồn vừa đứt thì bạc phếch, khuỵu gối rồi đổ sấp về phía máy quay
      const DUNG = { bare: 1, hy: -0.12, tp: 26, np: 26, ox: 0.26, oy: -0.16, oz: 0.14, gx: -0.26, gy: -0.16, gz: 0.14, az: 0, el: -70, ok: 0, lx: 0.20, lz: 0.10, rx: -0.20, rz: -0.12 }, UON = { ...DUNG, hy: -0.10, hz: 0.10, tp: -34, np: -46, ox: 0.46, oy: 0.10, oz: -0.36, gx: -0.46, gy: 0.10, gz: -0.36, lz: 0.12, rz: -0.22, lp: 34 }, GOI = { ...DUNG, hy: -0.50, hz: 0, tp: 16, np: 34, ox: 0.30, oy: -0.30, oz: 0.04, gx: -0.30, gy: -0.30, gz: 0.04, lx: 0.16, lz: -0.34, rx: -0.16, rz: -0.40, lp: 60, rp: 60 }, SAP = { ...DUNG, fly: 1, hy: 0, tp: 0, np: 0, ox: 0.44, oy: 0.52, oz: 0.05, gx: -0.40, gy: -0.10, gz: 0.05, lx: 0.16, lz: 0, rx: -0.16, rz: 0, lp: 60, rp: 60 };
      const do1 = ss(0.42, 1, nga) ** 1.7, ng = 1.52 * do1, hw = mix(0, L.hipY - 0.50, ss(0.3, 0.55, nga)) * (nga < 1 ? 1 - do1 : 0); doc.copy(C.f).multiplyScalar(S(ng)).setY(K(ng)); C.at(a, THAN - 0.05 * loi * (1 - ss(0, 0.3, nga)) + 0.02 * S(t * 43) * bump(THOC, DUT, t), 0, 0); if (do1 > 0) { a.setY(mix(0, 0.13, do1)); a.addScaledVector(C.f, -0.40 * do1); } C.put(L, a, 0, ng, 0.03 * S(t * 3) * (t < THOC));
      C.play(L, { limp: 0 }, [[0, DUNG], [THOC, { ...DUNG, tp: 18 }], [THOC + 0.10, UON], [LOI + 0.4, { ...UON, tp: -30 + 5 * S(t * 23) }], [DUT, { ...UON, tp: -40, np: -56 }], [DUT + 0.08, { ...UON, tp: -20, np: -20 }], [DUT + 0.34, GOI], [DUT + 0.44, GOI], [DO, SAP]], t); phai(L, ss(DUT, DUT + 0.30, t) + 0.0); L.root.updateWorldMatrix(true, true); L.torso.localToWorld(NGUC.set(0, 0.36, -0.06)); if (dau) { giau ??= lot(L, (q) => q.material.uniforms === L.cloakU); dau.scale.setScalar(1.16 * (1 - 0.8 * ss(DUT, DUT + 0.3, t))); giau(t > DUT + 0.3); } // hồn của Hố Đen đi thì cái đầu cũng tắt
      soi.visible = coHon && t < DUT + 0.05; if (soi.visible) { const u = soi.material.uniforms; u.uA.value.copy(NGUC); u.uB.value.copy(HN); u.uHit.value = 0.6; soi.set('uFade', ss(LOI, LOI + 0.2, t)); soi.set('uQ', (t * 1.7) % 1); }

      if (t < LOI + 0.02) { const q = lin(0, LOI, t); C.lens(cam, C.at(b, mix(3.5, 3.0, q), mix(-0.50, -0.36, q), mix(1.30, 1.34, q)), C.at(c, 0.4, -0.12, mix(1.30, 1.36, q)), mix(38, 35, q), 0.03, 0.30 * Math.exp(-Math.max(0, t0 - THOC) * 9) * (t0 > THOC)); }
      else if (t < DUT + 0.16) { const q = lin(LOI, DUT, t); C.lens(cam, C.at(b, mix(0.60, 0.30, q), mix(-3.0, -2.75, q), mix(1.20, 1.10, q)), C.at(c, mix(0.32, 0.10, q), 0, mix(1.08, 1.14, q)), mix(46, 48, q), -0.03 - 0.04 * q, 0.03 + 0.05 * loi + 0.40 * Math.exp(-Math.max(0, t0 - DUT) * 10) * (t0 > DUT)); C.smear(cam, post, NGUC, 0.10 * Math.exp(-Math.max(0, t0 - DUT) * 12) * (t0 > DUT)); }
      else if (t < HIT + 0.05) { const q = lin(DUT + 0.16, HIT, t); C.lens(cam, C.at(b, mix(3.4, 3.6, q), mix(-1.9, -1.7, q), 0.50), C.at(c, 0.05, -0.05, mix(1.22, 1.30, q)), mix(42, 41, q), 0.04, 0.05 + 0.35 * Math.exp(-Math.max(0, t - DO) * 11) * (t > DO)); }
      else if (t < HET + 0.55) { const q = lin(HIT, HET + 0.5, t), x = MOI.x, z = MOI.z; c.copy(MOI).addScaledVector(C.f, mix(0.22, 0, ss(0.3, 0.9, q))).setY(MOI.y + mix(0.0, 0.04, q)); b.copy(c).addScaledVector(C.f, mix(0.55, 1.05, q)).addScaledVector(C.r, mix(-1.55, -0.55, q)); b.y += mix(-0.16, 0.0, q); C.lens(cam, b, c, mix(43, 34, q), 0.03, 0.03 * k * (1 - bung)); }
      else { const q = out(lin(HET + 0.55, 5.2, t), 2.2), g = 0.03 * Math.max(0, t - LEN) ** 0.8; C.lens(cam, C.at(b, mix(2.5, 2.8, q) + g, mix(-1.35, -1.75, q), mix(0.62, 0.55, q)), C.at(c, -0.15, 0.02, mix(1.02, 0.96, q)), 43, -0.02); }
    },
    end() { phai(C.foe); phai(C.hero); giau?.(false); dau?.scale.setScalar(1.16); if (hn) { hn.visible = false; hn.removeFromParent(); } },
  };
});

export const SCORE = {
  'ly:vao': [[[0, 'lyx', 0.35, -0.2, 0.7], [XOE, 'lyv', 0.6, 0, 0.8], [XOE + 0.1, 'howl', 0.35, 0.2, 1.1], [BOP, 'wisp', 1, 0, 0.7], [BOP, 'dash_ly', 0.8], [BOP + 0.04, 'trong', 0.8], [2.7, 'ready_ly', 0.8]], null, VAO],
  'ly:mung': [[[0, 'muffle', 0.4], [HIEN, 'wisp', 0.6, 0, 0.7], [THOC, 'chop', 0.8], [THOC + 0.02, 'soul', 0.9], [LOI + 0.2, 'howl', 0.4, 0, 1.3], [DUT + 0.02, 'shatter', 0.5], [DUT + 0.03, 'trong', 0.8], [DO + 0.1, 'trong', 0.6, 0, 0.8], [HIT, 'lyx', 0.7, 0, 0.8], [HET, 'wisp', 0.9, 0, 0.7], [HET + 0.45, 'trong', 0.8, 0, 0.7]], [HET + 0.05, HET + 0.28], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Ngủ ngon nhé', phim: { 'ly:vao': buildVao, 'ly:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('ly'), A = fx.art(); if (!k) return; const h = [v.x, v.y + 1.1, v.z]; k.wisp(h, [0, 1.3, 0], 0.5, false, 1.3); A.loe(...h, 1.2, [0.7, 1.9, 1.8], 0.18); fx.emit(22, fx.KIND.STAR, { at: h, box: 0.3, v: [d.x * 4, 1.5, d.z * 4], speed: [0.5, 4], life: [0.7, 1.5], size: [0.04, 0.16], g: 1 });
} };
