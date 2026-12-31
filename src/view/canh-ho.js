// Hố Đen ngoài trận. Ra sân: người xưa kể nhật thực là gấu ăn mặt trời. Mặt trời bị cắn ba miếng thì hết, còn trơ vành lửa; máy quay lùi lại mới biết cái vành ấy chính là đầu của gã.
// Ăn mừng: gã chỉ cúi đầu xuống, kẻ thua bị vặn từ chân lên như vắt khăn, dài ra, quấn quanh cái đầu rồi mất hút; vành lửa phình lên một nhịp rồi lặng
import { PI, S, K, V, backdrop, bump, clamp, lin, mix, out, reel, ss } from './phim.js';
import { NEBULA } from './chung.js';
import { U } from './glsl.js';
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
const HIT = 0.5, NUOT = 2.62, CAT = 1.72, LEN = 5.1, GOT = 1.4, DAU = 1.16;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, a = V(), b = V(), c = V(), H = V(), truc = V(), doc = V(), star = fx.KIND.STAR; let cau = null, giau = null;
  C.every(HIT, NUOT - 0.2, () => fx.emit(1.2, star, { at: H.toArray(), inward: 1.6, life: [0.3, 0.55], size: [0.02, 0.07] }));
  C.cue(NUOT, () => art.loe(H.x, H.y, H.z, 1.5, [2.4, 1.25, 0.42], 0.22));
  return {
    tune: 'ho:mung', start() { C.E.copy(C.A); cau = C.hero.head.children.find((g) => g.children[0]?.geometry?.parameters?.radius === 0.155); giau = null; },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, k = lin(HIT + 0.45, NUOT, t), an = k ** 1.7, nhac = ss(HIT - 0.15, 1.25, t), no = bump(NUOT - 0.10, NUOT + 0.55, t), lang = ss(NUOT + 0.1, NUOT + 0.9, t); C.land(2, t, 0.6); C.dark(0.25 + 0.15 * ss(HIT, 1.4, t) * (1 - lang)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); F.cloakU.uSpeed.value = 1; F.cloakU.uLift.value = 0.15 + 0.05 * S(T) + 0.25 * no;
      // Gã không động tay, chỉ cúi đầu xuống; nuốt xong thì ngửa lên rồi đứng im
      C.put(F, C.A, 0); C.play(F, {}, [[0, { ...NEN, np: 10 }], [HIT, { ...NEN, np: 24, tp: 8 }], [NUOT - 0.15, { ...NEN, np: 14, tp: 8, hy: -0.04 }], [NUOT + 0.12, { ...NEN, np: -16, tp: -8 }], [NUOT + 1.0, { ...NEN, np: 2, tp: -3 }]], t); F.head.localToWorld(H.set(0, 0.24, 0)); if (cau) cau.scale.setScalar(DAU * (1 + 0.10 * k * (t < NUOT) + 0.62 * no)); C.lenses.push([H.clone(), 0.7 + 0.4 * k * (1 - lang) + 0.8 * no]);
      // Kẻ thua: bị nhấc khỏi sân, chân chĩa về phía gã; giáp vặn từ chân lên như vắt khăn, rồi cả người dài ra, quấn quanh cái đầu và mảnh dần
      const ng = -1.52 + 0.12 * nhac; C.put(L, C.at(a, GOT, 0, mix(0.18, 1.12, nhac)), PI, ng); if (L.rig) L.rig.hide.hold = false;
      C.play(L, { limp: 1 - 0.85 * nhac }, [[0, {}], [1.05, { fly: 1, ox: 0.34, oy: 0.92, oz: 0.10, gx: -0.34, gy: 0.90, gz: 0.10, az: 0, el: 80, lx: 0.14, rx: -0.14, lz: 0.02, rz: 0.1, lp: 40, rp: 40, np: -26, tp: -8 }]], t); doc.copy(C.f).multiplyScalar(-S(ng)).setY(K(ng)).normalize(); truc.copy(C.f).multiplyScalar(0.34).addScaledVector(C.r, 0.12).setY(1).normalize();
      if (!hut(L, H, an, { truc, vong: 7.2, goc: L.root.position, doc, xoan: 1.45 * ss(HIT + 0.2, 1.95, t) })) { L.root.position.lerp(H, an); L.root.scale.setScalar(Math.max(0.001, 1 - an)); } giau ??= lot(L, (q) => q.material.uniforms === L.cloakU); giau(t > HIT); L.root.visible = t < NUOT;
      if (t < CAT) { const q = ss(0, 1, lin(0, CAT, t)); C.lens(cam, C.at(b, mix(2.4, 2.1, q), mix(4.1, 3.7, q), mix(0.95, 1.5, q)), C.at(c, mix(1.55, 1.62, q), 0, mix(0.90, 1.28, q)), mix(47, 50, q), 0.02, 0.04 * k); }
      else { const q = ss(0, 1, lin(CAT, NUOT, t)), w = out(lin(NUOT, 4.0, t), 2.4), r = mix(mix(2.75, 2.05, q), 3.1, w), v = mix(0.80, 0.12, w) + 0.04 * S(T * 0.4) * w; C.lens(cam, C.at(b, K(v) * r, S(v) * r, mix(2.0, 1.25, w)), C.at(c, 0.25 * (1 - q) * (1 - w), 0, mix(1.60, 1.28, w)), mix(50, 42, w), 0.05 * (1 - w), 0.05 * q * (1 - w) + 0.25 * Math.exp(-Math.max(0, t - NUOT) * 9) * (t > NUOT)); C.smear(cam, post, H, 0.04 * q * (t < NUOT)); }
    },
    end() { hut(C.foe); giau?.(false); cau?.scale.setScalar(DAU); },
  };
});

export const SCORE = {
  'ho:vao': [[[0, 'dread', 0.5, 0, 1.3], ...CAN.map((q, i) => [q, 'chomp', 0.8 + 0.1 * i, 0.3 - 0.3 * i, 1 - 0.12 * i]), [KIN, 'eclipse', 0.6], [LO, 'warp', 0.8, 0, 1.2], [2.1, 'suck', 0.7], [NAM, 'hox', 0.9], [NAM + 0.02, 'trong', 0.8, 0, 0.8]], [KIN + 0.32, LO - 0.04], VAO],
  'ho:mung': [[[0, 'muffle', 0.5], [HIT, 'suck', 0.8, 0, 0.8], [1.6, 'warp', 0.5, 0, 0.9], [NUOT - 0.25, 'gulp', 0.8, 0, 0.8], [NUOT, 'implode', 0.7], [3.55, 'trong', 0.7, 0, 0.7]], [NUOT + 0.35, 3.5], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Thêm một ngôi sao tắt', phim: { 'ho:vao': buildVao, 'ho:mung': buildMung }, ha(fx, v, d) {
  const A = fx.art(), h = [v.x, v.y + 1.1, v.z]; A.loe(...h, 1.4, [2.3, 1.2, 0.42], 0.2); fx.emit(70, fx.KIND.STAR, { at: h, box: 0.4, v: [d.x * 2, 0.6, d.z * 2], speed: [0.5, 4], life: [0.8, 1.6], size: [0.05, 0.2], g: 0 }); A.puff(9, NEBULA, { at: h, box: 0.4, v: [d.x * 3, 0.3, d.z * 3], speed: [0.5, 2.5], life: [0.9, 1.6], size: [0.6, 1.3], hot: 0.9 });
} };
