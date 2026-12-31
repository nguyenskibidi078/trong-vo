// Hố Đen ngoài trận. Ra sân: người xưa kể nhật thực là gấu ăn mặt trời. Mặt trời bị cắn ba miếng thì hết, còn trơ vành lửa; máy quay lùi lại mới biết cái vành ấy chính là đầu của gã.
// Ăn mừng: gã giơ một cánh tay. Kẻ thua bò trốn, bị kéo sấp bụng, mười ngón cào sân, bấu lại được một nhịp rồi bị giật bổng, vặn người mà chui vào lòng bàn tay
import * as THREE from 'three';
import { PI, S, K, V, backdrop, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { NEBULA } from './chung.js';
import { NOISE, U, shared } from './glsl.js';
import { hut } from './vet.js';
import { lot } from './canh-hoa.js';

const CAN = [0.42, 0.74, 1.04], KIN = 1.12, LO = 1.62, NAM = 2.42, VAO = 3.1, HR = 0.155 * 1.16, GOC = 0.30; // GOC: bán kính mặt trời trên màn hình (radian), khớp với cái đầu lúc máy quay còn dí sát
const TROI = { uD: { value: V(0, 0, 1) }, uCan: { value: V() }, uKin: { value: 0 }, uTat: { value: 0 } };
// uCan: ba miếng cắn đã há tới đâu. Mép mỗi miếng có vết răng
const TROI_F = /* glsl */`uniform vec3 uD,uCan; uniform float uKin,uTat;
float can(vec2 p,vec2 c,float r,float k,float s){ vec2 q=p-c; float a=atan(q.y,q.x); return length(q)-r*k*(1.-.13*abs(sin(a*6.+s))-.02*sin(a*3.+s)); }
vec4 paint(vec3 d,vec2 s){ vec3 X=normalize(cross(uD,vec3(0.,1.,0.))),Y=cross(X,uD); float an=acos(clamp(dot(d,uD),-1.,1.)); vec2 p=normalize(vec2(dot(d,X),dot(d,Y))+1e-6)*an/${GOC.toFixed(2)}; float r=length(p),a=atan(p.y,p.x),y=max(r-1.,0.);
  float gr=vn(p*5.+uTime*.35)*.55+vn(p*13.-uTime*.5)*.45,mu=sqrt(max(1.-r*r,0.)); vec3 mat=mix(vec3(.95,.22,.03),vec3(1.30,.86,.34),mu*.7+.55*(gr-.40)); float e=9.; e=min(e,uCan.x>0.?can(p,vec2(.98,.42),.74,uCan.x,0.):9.); e=min(e,uCan.y>0.?can(p,vec2(-.30,-.80),.86,uCan.y,2.):9.); e=min(e,uCan.z>0.?can(p,vec2(-.10,.20),1.36,uCan.z,4.):9.);
  float an_=smoothstep(.012,-.012,e),con=(1.-an_)*smoothstep(1.004,.988,r); float day=mix(1.-.30*uCan.x-.34*uCan.y-.36*uCan.z,0.,uKin);
  vec3 c=vec3(.006,.004,.012)+vec3(1.0,.34,.08)*(exp(-y*2.6)*.50+exp(-y*.7)*.10)*max(day,0.)*(.8+.3*vn(vec2(a*6.,y*2.-uTime*.7)))*(1.-smoothstep(1.,.99,r)); c+=vec3(.045,.02,.09)*fbm3(d.xy*3.+d.z*2.)*(1.-day);
  c=mix(c,mat,con); c+=vec3(2.6,.7,.10)*smoothstep(.05,.0,abs(e))*smoothstep(1.,.985,r)*(1.-an_)*.8; c=mix(c,vec3(.002),an_*smoothstep(1.02,.99,r)); // mép vừa cắn còn cháy đỏ
  float st=vn(vec2(a/6.2832*256.,y*1.6-uTime*1.1))*.55+vn(vec2(a/6.2832*64.+5.,y*.7-uTime*.5))*.55,tia=pow(abs(cos(a*7.+uTime*.1)),mix(3.,16.,clamp(y*.7,0.,1.))); vec3 am=mix(vec3(1.7,1.05,.48),mix(vec3(1.7,.42,.07),vec3(.42,.05,.20),smoothstep(.6,2.4,y)),smoothstep(0.,.8,y));
  c+=am*(exp(-y*3.)*(.3+1.1*st)+tia*exp(-y*1.1)*(.2+.9*st))*uKin*step(1.,r)+vec3(2.2,1.5,.8)*exp(-abs(r-1.)*60.)*uKin*(.6+.7*st); return vec4(c*(1.-uTat),1.); }`;
const NEN = { hw: 0, tw: 0, tp: 2, hy: -0.02, gx: -0.42, gy: 0.02, gz: 0.10, az: -150, el: -40, ok: 0, lx: 0.22, lz: 0.05, rx: -0.22, rz: -0.03 };

export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, troi = backdrop(TROI_F, TROI), a = V(), b = V(), c = V(), H = V(), P = V(), star = fx.KIND.STAR;
  C.every(LO + 0.35, NAM, () => { const w = Math.random() * 6.3, r = 1.2 + 2.6 * Math.random(); fx.emit(2, star, { at: [P.x + S(w) * r, P.y + (Math.random() - 0.4) * 1.6, P.z + K(w) * r], box: 0.1, v: [-S(w) * r * 2.6, (0 - 0.2), -K(w) * r * 2.6], speed: 0, life: [0.25, 0.38], size: [0.05, 0.14], g: 0 }); }); // ánh sáng quanh gã bị hút về lòng tay
  C.cue(NAM, () => { art.loe(P.x, P.y, P.z, 1.5, [2.3, 1.2, 0.42], 0.14); fx.emit(26, star, { at: P.toArray(), speed: [2, 6], life: [0.25, 0.6], size: [0.05, 0.16], g: 0 }); art.puff(3, NEBULA, { at: P.toArray(), box: 0.1, speed: [0.5, 1.5], life: [0.4, 0.8], size: [0.4, 0.8], hot: 0.6 }); });
  return {
    props: [troi], tune: 'ho:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, T = U.uTime.value; C.foe.root.visible = false; C.land(2, 1, 0.01); F.cloakU.uSpeed.value = 1.2; F.cloakU.uLift.value = 0.2;
      C.put(F, C.A, 0); C.play(F, {}, [[0, NEN], [LO + 0.3, NEN], [2.1, { ...NEN, ox: 0.18, oy: 0.5, oz: 0.52, np: 0, tp: 0 }], [NAM - 0.06, { ...NEN, ox: 0.18, oy: 0.52, oz: 0.52, np: 4, tp: 2 }], [NAM + 0.05, { ...NEN, ox: 0.16, oy: 0.44, oz: 0.40, np: 12, tp: 8 }], [2.8, { ...NEN, ox: 0.30, oy: 0.08, oz: 0.16, np: 6, tp: 4 }]], t); C.palm(F, P, 0.14, 0.04, 70); F.head.localToWorld(H.set(0, 0.24, 0));
      if (t < LO) { // còn ở trên trời: mặt trời bị ăn
        C.bare(true); C.up = 500; troi.visible = true; F.root.visible = false; const go = CAN.map((q) => 1.0 * out(lin(q, q + 0.11, t), 2) + 0.0); TROI.uCan.value.set(...go); TROI.uKin.value = ss(KIN, KIN + 0.2, t); TROI.uTat.value = 0; TROI.uD.value.copy(C.f).negate(); const j = CAN.reduce((s, q) => s + (t > q ? Math.exp(-(t - q) * 14) : 0), 0);
        C.lens(cam, C.at(b, 6, 0, 1.6), C.at(c, 0, 0, 1.6), mix(56, 50, ss(0, KIN, t)), 0.02 * S(t * 2), 0.30 * j); C.flash(post, 0.9 * ss(LO - 0.10, LO, t) ** 2); post.uClear.value = 0.3;
      } else { // vành lửa ấy là đầu của gã
        const q = lin(LO, 2.5, t), g = 1 - (1 - q) ** 3, d = mix(HR / Math.tan(GOC) * 0.9, 3.3, g), w = 0.32 * g; C.dark(mix(0.95, 0.15, ss(0.2, 1, q)) + 0.5 * bump(2.2, NAM + 0.1, t));
        a.copy(H).addScaledVector(C.f, K(w) * d).addScaledVector(C.r, S(w) * d); a.y = mix(H.y, 1.2, g); C.lens(cam, V().copy(a), b.copy(H).setY(mix(H.y, 1.32, g)), mix(50, 44, g), 0, 0.14 * Math.exp(-Math.max(0, t - NAM) * 12) * (t > NAM)); C.flash(post, 0.8 * (1 - lin(LO, LO + 0.12, t))); C.lenses.push([H.clone(), 0.7 * g + 0.2]);
      }
    },
  };
});

// ---------- Ăn mừng ----------
// Vệt mười ngón tay cào trên sân: tấm dài 1 đặt từ chỗ bấu tới chỗ tay đang bám, uDai: dài bao nhiêu mét
const CAO_V = 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const CAO_F = `precision highp float; uniform float uDai,uTime; varying vec2 vP; ${NOISE} void main(){ float z=vP.y*uDai,d=9.,s=0.; for(int i=0;i<4;i++){ float f=float(i)-1.5,x=vP.x-f*.21+.05*sin(z*3.+f*2.)+.04*(vn(vec2(z*2.4,f*7.))-.5),w=.055*(1.-.22*abs(f))*(.6+.6*vn(vec2(z*2.2,f*3.)))*smoothstep(0.,.10,z)*smoothstep(uDai+.01,uDai-.05,z-.06*abs(f)); if(w>.004){ d=min(d,abs(x)/w); s=max(s,w); } }
  float r=smoothstep(1.,.6,d),v=smoothstep(1.9,1.05,d)*(1.-r); if(r+v<.02) discard; gl_FragColor=vec4(mix(vec3(1.5,.62,.20)*(.35+.8*vn(vec2(vP.x*14.,z*2.6))),vec3(.004,.003,.010),r/(r+v)),(r+v*.8)); }`;
const vetCao = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: shared({ uDai: { value: 1 } }), vertexShader: CAO_V, fragmentShader: CAO_F })); m.frustumCulled = false; m.renderOrder = 2; return m; };
// GIO: tay giơ lên, sân bắt đầu hút. BAM: nạn nhân bấu lại được. GIAT: bị giật bổng khỏi sân. NUOT: ngón tay cuối cùng khuất vào lòng tay
const GIO = 0.62, BAM = 1.52, GIAT = 2.24, HUT = 2.62, NUOT = 3.78, LEN = 5.4, DAU = 1.16, KHUNG = 0.09;
const BO = { bare: 1, fly: 0, hy: -0.52, tp: 68, np: -42, lx: 0.15, ly: 0.02, lz: -0.40, rx: -0.15, ry: 0.02, rz: -0.40, lp: 62, rp: 62, ok: 0, az: 0, el: 0 }, SAP = { bare: 1, fly: 1, hy: 0, tp: -20, np: -88, lx: 0.13, ly: 0, lz: -0.02, rx: -0.13, ry: 0, rz: 0.02, lp: 62, rp: 62, ok: 0, az: 0, el: 80 };
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, a = V(), b = V(), c = V(), H = V(), P = V(), Q = V(), hip = V(), truc = V(), doc = V(), star = fx.KIND.STAR, tay = [V(), V()], dau = [V(), V()], vet = [vetCao(), vetCao()];
  const lo = fx.kit('ho').models.hole({ foe: false }); close(lo.children[0], ['float near=smoothstep(0.,1.6,vD)*mix(.30,1.,smoothstep(1.5,7.,vD));', 'float near=1.;']); let cau = null, giau = null, bam = false;
  const bui = (p, n, o2 = {}) => { art.puff(n, NEBULA, { at: [p.x, 0.08, p.z], box: 0.08, v: C.dir(-1.2, 0, 0.5), speed: [0.2, 1], life: [0.35, 0.8], size: [0.12, 0.34], grow: 1.2, ...o2 }); art.rubble(n, { x: p.x, y: 0.05, z: p.z }, 0.4, { size: [0.015, 0.05], up: [0.4, 1.8], out: [0.2, 1], box: 0.06 }); };
  C.cue(GIO, () => { C.ring(C.A.x, C.A.z, 0.01); bui(tay[0], 2); bui(tay[1], 2); }); C.every(GIO, BAM, () => { if (Math.random() < 0.7) bui(tay[Math.random() < 0.5 ? 0 : 1], 1); }); C.cue(BAM, () => { bui(tay[0], 4); bui(tay[1], 4); art.slabs({ x: tay[0].x, y: 0, z: tay[0].z }, 0.5, { n: 4, life: 3 }); });
  C.cue(GIAT, () => { art.blast({ x: hip.x, y: 0, z: hip.z }, 0.8, NEBULA, { hot: 0.6, ringN: 9 }); art.rubble(16, { x: tay[0].x, y: 0.05, z: tay[0].z }, 0.8, { v: C.dir(-3, 0, 2), size: [0.03, 0.12] }); });
  C.every(GIO, NUOT - 0.1, (dt, t) => { const n = t < GIAT ? 1 : 2, x = 0.8 + 3.2 * Math.random(); fx.emit(n, star, { at: C.arr(x, (Math.random() - 0.5) * 1.8, 0.05 + 0.5 * Math.random()), v: C.dir(-3.2 - 2 * x, 0, 1.1), speed: [0, 0.4], life: [0.25, 0.5], size: [0.02, 0.07], g: 0 }); });
  C.cue(NUOT, () => { art.loe(P.x, P.y, P.z, 0.9, [2.4, 1.25, 0.42], 0.16); }); C.cue(NUOT + 0.42, () => art.loe(H.x, H.y, H.z, 1.5, [2.4, 1.25, 0.42], 0.22));
  return {
    props: [lo, ...vet], tune: 'ho:mung', start() { C.E.copy(C.A); cau = C.hero.head.children.find((g) => g.children[0]?.geometry?.parameters?.radius === 0.155); giau = null; bam = false; },
    update(t0, cam, post) {
      const t = t0 < GIAT ? t0 : t0 < GIAT + KHUNG ? GIAT : t0 - KHUNG * (1 - ss(GIAT + KHUNG, HUT, t0)); // khựng một nhịp đúng lúc bị giật
      const F = C.hero, L = C.foe, T = U.uTime.value, len = ss(GIO - 0.25, GIO, t), k = lin(HUT, NUOT, t), an = 0.95 * k * (1.4 - 0.4 * k), no = bump(NUOT + 0.36, NUOT + 1.0, t), lang = ss(NUOT + 0.5, NUOT + 1.2, t); C.land(2, t, 0.3); C.dark(0.2 + 0.2 * len * (1 - lang)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); F.cloakU.uSpeed.value = 1; F.cloakU.uLift.value = 0.12 + 0.05 * S(T) + 0.30 * len * (1 - lang) + 0.25 * no;
      // Gã đứng nguyên một chỗ, chỉ giơ một cánh tay; lúc giật thì co khuỷu về, nuốt xong mới nắm tay lại
      const CAO_TAY = { ...NEN, hw: 10, tw: 8, tp: -2, np: 10, ox: 0.36, oy: 0.86, oz: 0.34, lz: 0.16, rz: -0.14 }, XOE = { ...NEN, hw: 16, tw: 10, tp: 4, np: 8, ox: 0.10, oy: 0.50, oz: 0.62, lz: 0.20, rz: -0.18 }; C.put(F, C.A, 0); C.play(F, {}, [[0, { ...NEN, np: 14 }], [GIO - 0.26, { ...NEN, np: 12, ox: 0.30, oy: 0.04, oz: 0.16 }], [GIO, CAO_TAY], [BAM, { ...CAO_TAY, oz: 0.42 }], [GIAT - 0.14, { ...XOE, hw: 22, tw: 16, oz: 0.68, oy: 0.60, tp: 8 }], [GIAT + 0.12, { ...XOE, hw: -4, tw: -10, ox: 0.20, oy: 0.44, oz: 0.42, tp: -4 }], [HUT + 0.2, { ...XOE, ox: 0.14, oy: 0.48, oz: 0.56 }], [NUOT, { ...XOE, ox: 0.14, oy: 0.48, oz: 0.54 }], [NUOT + 0.4, { ...NEN, np: 12, ox: 0.16, oy: 0.34, oz: 0.30 }], [NUOT + 0.7, { ...NEN, np: -14, tp: -8, ox: 0.30, oy: 0.10, oz: 0.16 }], [NUOT + 1.4, { ...NEN, np: 2, tp: -3 }]], t);
      C.palm(F, P, 0.17, 0.02); F.head.localToWorld(H.set(0, 0.24, 0)); if (cau) cau.scale.setScalar(DAU * (1 + 0.5 * no)); C.lenses.push([H.clone(), 0.6 + 0.7 * no]);
      const mo = ss(GIO - 0.12, GIO + 0.1, t) * (1 - ss(NUOT + 0.02, NUOT + 0.2, t)); lo.visible = mo > 0.01; lo.position.copy(P); lo.scale.setScalar((mix(0.060, 0.098, ss(GIAT, HUT + 0.2, t)) + 0.008 * S(T * 31)) * mo / 0.155); lo.rotation.set(0.5, C.face, 0.2, 'YXZ'); set(lo.children[0], 'uFade', 1); set(lo.children[0], 'uQ', 0.6 * ss(GIAT, HUT, t)); if (mo > 0.01) C.lenses.push([P.clone(), (0.3 + 0.5 * k) * mo]);

      // Nạn nhân: bò bằng tay và gối, bị kéo sấp bụng, mười ngón cào sân, bấu lại được, nhổm dậy bò tiếp, rồi bị giật bổng
      const sap = ss(GIO, GIO + 0.16, t) * (1 - ss(BAM + 0.10, BAM + 0.34, t)) + ss(GIAT - 0.02, GIAT + 0.14, t), bay = ss(GIAT, HUT, t), w = (t < GIO ? t : t - BAM) * 11, bo = (1 - sap), run = 0.022 * S(t0 * 83) * (t > GIO) * (t < GIAT) * sap;
      const x = t < GIO ? mix(2.35, 2.80, t / GIO) : t < BAM ? mix(2.80, 1.72, ss(0, 1, lin(GIO, BAM, t)) ** 0.85) : t < GIAT ? 1.72 + 0.50 * ss(BAM + 0.16, GIAT, t) : mix(2.22, 1.95, bay), y = mix(mix(0.46, 0.15, Math.min(1, sap)), 1.30, bay), ng = mix(0, 1.50 + 0.06 * bay, Math.min(1, sap));
      doc.copy(C.f).multiplyScalar(S(ng)).setY(K(ng)).normalize(); C.at(hip, x, 0.04, y).addScaledVector(C.r, run); const hy = mix(BO.hy, 0, Math.min(1, sap)); C.put(L, a.copy(hip).addScaledVector(doc, -(L.hipY + hy)), 0.05 * S(t * 5) * bo, ng, 0.10 * S(t * 9) * bay * (1 - k)); if (L.rig) L.rig.hide.hold = true;
      const D = {}, tr = 0.5 + 0.5 * S(w), ph = 1 - tr, giay = bay * (1 - 0.6 * k); for (const key of Object.keys(BO)) D[key] = mix(BO[key], SAP[key], Math.min(1, sap));
      const voi = (v) => [mix(-0.40 + 0.16 * bump(0.25, 0.95, v), 1.04, Math.min(1, sap)), mix(0.46 + 0.36 * v, 0.12, Math.min(1, sap))], [ly, lz] = voi(tr), [ry, rz] = voi(ph); Object.assign(D, { ox: 0.24, oy: ly + 0.05 * S(t0 * 37) * sap * (1 - bay), oz: lz + 0.24 * S(t * 13) * giay, gx: -0.24, gy: ry + 0.05 * S(t0 * 41 + 1) * sap * (1 - bay), gz: rz - 0.24 * S(t * 13 + 1) * giay }); D.lz += 0.14 * (ph - 0.5) * 2 * bo + 0.22 * S(t * 15) * giay; D.rz += 0.14 * (tr - 0.5) * 2 * bo - 0.22 * S(t * 15) * giay; D.nw = 14 * S(t * 4.4) * (1 - bay); D.tw = 9 * S(w) * bo + 12 * S(t * 11) * giay;
      C.play(L, { limp: 0 }, [[0, D]], t); [0, 1].forEach((i) => { C.palm(L, tay[i], 0.10, 0, 0, i ? 'R' : 'L'); }); if (t >= GIO && !bam) { bam = true; tay.forEach((p, i) => dau[i].copy(p).setY(0)); }
      vet.forEach((m, i) => { if (!bam || t < GIO) return; const q = c.copy(dau[i]).sub(t < BAM ? tay[i] : m.userData.cuoi ?? tay[i]).setY(0); if (t < BAM) (m.userData.cuoi ??= V()).copy(tay[i]).setY(0); const d = q.length(); m.visible = d > 0.05; m.position.copy(dau[i]).setY(0.015); m.rotation.y = Math.atan2(-q.x, -q.z); m.scale.set(0.20, 1, Math.max(0.01, d)); set(m, 'uDai', Math.max(0.01, d)); });
      truc.copy(C.f).negate(); if (!hut(L, P, an, { truc, vong: 5, goc: L.root.position, doc, xoan: 1.5 * ss(HUT - 0.12, HUT + 0.75, t) })) { L.root.position.lerp(P, an); L.root.scale.setScalar(Math.max(0.001, 1 - an)); } giau ??= lot(L, (q) => q.material.uniforms === L.cloakU); giau(t > HUT - 0.1); L.root.visible = t < NUOT;

      if (t < 1.08) { const q = ss(0, 1, lin(0, 1.08, t)); C.lens(cam, C.at(b, mix(5.0, 4.9, q), mix(1.25, 1.15, q), mix(0.40, 0.32, q)), C.at(c, 2.0, 0.22, mix(0.80, 0.90, q)), mix(43, 41, q), -0.02, 0.10 * Math.exp(-Math.max(0, t - GIO) * 6) * (t > GIO)); }
      else if (t < GIAT) { const q = lin(1.08, GIAT, t), m = x + 0.55; C.lens(cam, C.at(b, m + 1.35, 1.75 - 0.15 * q, 0.42), C.at(c, m - 0.55, 0.02, mix(0.44, 0.52, q)), mix(46, 43, q), 0.03, 0.05 * sap + 0.10 * Math.exp(-Math.max(0, t - BAM) * 8) * (t > BAM)); }
      else if (t < NUOT + 0.30) { const q = ss(0, 1, lin(GIAT, NUOT, t)); C.lens(cam, C.at(b, mix(2.0, 1.15, q), mix(3.3, 1.75, q), mix(1.0, 1.42, q)), C.at(c, mix(1.75, 0.55, q), 0, mix(1.10, 1.48, q)), mix(50, 44, q), -0.04 + 0.05 * q, 0.35 * Math.exp(-(t0 - GIAT) * 7) + 0.05 * k + 0.16 * Math.exp(-Math.max(0, t - NUOT) * 12) * (t > NUOT)); C.smear(cam, post, P, 0.05 * bump(GIAT, GIAT + 0.4, t) + 0.04 * k); }
      else { const w2 = out(lin(NUOT + 0.30, 5.0, t), 2.4), v = mix(0.42, 0.14, w2) + 0.04 * S(T * 0.4) * w2, r = mix(2.4, 3.1, w2); C.lens(cam, C.at(b, K(v) * r, S(v) * r, mix(1.45, 1.22, w2)), C.at(c, 0, 0, mix(1.52, 1.28, w2)), mix(44, 42, w2), 0, 0.2 * Math.exp(-Math.max(0, t - NUOT - 0.42) * 9) * (t > NUOT + 0.42)); }
    },
    end() { hut(C.foe); giau?.(false); cau?.scale.setScalar(DAU); vet.forEach((m) => { m.userData.cuoi = null; }); },
  };
});

export const SCORE = {
  'ho:vao': [[[0, 'dread', 0.5, 0, 1.3], ...CAN.map((q, i) => [q, 'chomp', 0.8 + 0.1 * i, 0.3 - 0.3 * i, 1 - 0.12 * i]), [KIN, 'eclipse', 0.6], [LO, 'warp', 0.8, 0, 1.2], [2.1, 'suck', 0.7], [NAM, 'hox', 0.9], [NAM + 0.02, 'trong', 0.8, 0, 0.8]], [KIN + 0.32, LO - 0.04], VAO],
  'ho:mung': [[[0, 'muffle', 0.4], [GIO - 0.05, 'hoc', 0.6], [GIO, 'suck', 0.7, 0, 0.7], [GIO + 0.15, 'rake', 0.5, 0.1, 0.8], [BAM, 'chop', 0.5], [GIAT, 'implode', 0.6], [GIAT + 0.09, 'suck', 0.9], [HUT + 0.3, 'warp', 0.6, 0, 0.9], [NUOT - 0.1, 'gulp', 0.9, 0, 0.8], [NUOT + 0.42, 'trong', 0.8, 0, 0.7]], [NUOT + 0.12, NUOT + 0.40], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Thêm một ngôi sao tắt', phim: { 'ho:vao': buildVao, 'ho:mung': buildMung }, ha(fx, v, d) {
  const A = fx.art(), h = [v.x, v.y + 1.1, v.z]; A.loe(...h, 1.4, [2.3, 1.2, 0.42], 0.2); fx.emit(70, fx.KIND.STAR, { at: h, box: 0.4, v: [d.x * 2, 0.6, d.z * 2], speed: [0.5, 4], life: [0.8, 1.6], size: [0.05, 0.2], g: 0 }); A.puff(9, NEBULA, { at: h, box: 0.4, v: [d.x * 3, 0.3, d.z * 3], speed: [0.5, 2.5], life: [0.9, 1.6], size: [0.6, 1.3], hot: 0.9 });
} };
