// Hố Đen ngoài trận. Ra sân: người xưa kể nhật thực là gấu ăn mặt trời. Mặt trời bị cắn ba miếng thì hết, còn trơ vành lửa; máy quay lùi lại mới biết cái vành ấy chính là đầu của gã.
// Ăn mừng: búng tay một cái, kẻ thua teo lại thành một hòn đá nữa bay trong vành thiên thạch quanh hông gã
import { PI, S, K, V, backdrop, bump, clamp, lin, mix, out, reel, ss } from './phim.js';
import { NEBULA } from './chung.js';
import { U } from './glsl.js';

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
const NHAC = 0.45, TEO = 1.05, VONG = 1.95, LEN = 5.0, BE = 0.25;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, a = V(), b = V(), c = V(), P = V(), H = V(), Q = V(), was = V(), star = fx.KIND.STAR;
  C.cue(NHAC, () => art.loe(P.x, P.y, P.z, 1.1, [2.3, 1.2, 0.42], 0.12)); C.cue(TEO, () => { art.loe(Q.x, Q.y, Q.z, 2.4, [1.4, 0.7, 2.2], 0.2); fx.emit(34, star, { at: Q.toArray(), box: 0.6, speed: [1, 5], life: [0.3, 0.8], size: [0.06, 0.2], g: 0 }); art.puff(5, NEBULA, { at: Q.toArray(), box: 0.4, speed: [0.5, 2], life: [0.5, 0.9], size: [0.6, 1.2], hot: 0.8 }); });
  C.every(TEO, 99, () => { if (Math.random() < 0.35) fx.emit(1, star, { at: Q.toArray(), box: 0.05, speed: [0, 0.2], life: [0.3, 0.7], size: [0.02, 0.06], g: 0 }); });
  return {
    tune: 'ho:mung', start() { C.E.copy(C.A); was.copy(C.foe.root.position).sub(C.A).setY(0); if (was.length() > 4) was.setLength(4); if (was.length() < 1.6) was.copy(C.f).multiplyScalar(1.8); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value; C.land(2, t, 0.6); F.cloakU.uSpeed.value = 1; F.cloakU.uLift.value = 0.15 + 0.05 * S(T); C.dark(0.25); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      const nhin = bump(3.0, 4.2, t); C.put(F, C.A, 0); C.play(F, {}, [[0, { ...NEN, np: 14 }], [NHAC - 0.08, { ...NEN, ox: 0.16, oy: 0.16, oz: 0.5, np: 16, tp: 8 }], [NHAC + 0.1, { ...NEN, ox: 0.14, oy: 0.58, oz: 0.54, np: 4, tp: 0 }], [TEO, { ...NEN, ox: 0.18, oy: 0.62, oz: 0.50, np: 2, tp: -2 }], [VONG, { ...NEN, ox: 0.36, oy: 0.30, oz: 0.30, np: 6, tp: 0 }], [2.7, { ...NEN, ox: 0.34, oy: 0.04, oz: 0.06, np: 2, tp: -3 }]], t); C.palm(F, P, 0.12, 0.03, 60); F.head.localToWorld(H.set(0, 0.24, 0)); if (nhin > 0) F.head.rotateX(0.45 * nhin);
      // Kẻ thua: nằm, bị nhấc lên, teo lại rồi rơi vào quỹ đạo nghiêng của vành đá
      const up = ss(NHAC, TEO, t), teo = lin(TEO - 0.05, VONG, t), s = mix(1, BE, 1 - (1 - teo) ** 2.4), w = 0.4 + 1.75 * Math.max(0, t - TEO), R = mix(2.3, 0.98, ss(0, 1, teo)), y0 = mix(0.18, 1.25, up); C.at(a, K(w) * R, S(w) * R, mix(1.35, 1.06 + 0.20 * S(w + 0.8), ss(0, 1, teo))); b.copy(C.A).add(was).setY(y0); a.lerp(b, 1 - ss(0, 0.45, teo)); Q.copy(a); const xoay = 2.6 * Math.max(0, t - NHAC);
      C.put(L, c.copy(a).setY(a.y - 0.9 * s * up), PI + xoay, mix(-1.52, -1.0 - 1.4 * Math.max(0, t - TEO), up), 0.5 * up); L.root.scale.setScalar(s); C.act(L, { limp: 1 });
      if (t < 1.35) { const q = lin(0, 1.35, t); C.lens(cam, C.at(b, mix(4.7, 4.2, q), mix(2.4, 1.9, q), mix(1.3, 1.5, q)), C.at(c, mix(0.9, 0.5, q), 0.1, mix(0.8, 1.15, q)), 46, 0.02, 0.1 * Math.exp(-Math.max(0, t - TEO) * 10) * (t > TEO)); }
      else { const q = out(lin(1.35, 3.0, t), 2.4), r = mix(3.6, 3.0, q) + 0.4 * ss(3.2, 5.2, t), v = mix(0.5, 0.28, q) + 0.05 * S(T * 0.4); C.lens(cam, C.at(b, K(v) * r, S(v) * r, mix(1.45, 1.22, q)), C.at(c, 0, 0, mix(1.15, 1.26, q)), mix(46, 42, q)); }
      C.lenses.push([H.clone(), 0.7]);
    },
  };
});

export const SCORE = {
  'ho:vao': [[[0, 'dread', 0.5, 0, 1.3], ...CAN.map((q, i) => [q, 'chomp', 0.8 + 0.1 * i, 0.3 - 0.3 * i, 1 - 0.12 * i]), [KIN, 'eclipse', 0.6], [LO, 'warp', 0.8, 0, 1.2], [2.1, 'suck', 0.7], [NAM, 'hox', 0.9], [NAM + 0.02, 'trong', 0.8, 0, 0.8]], [KIN + 0.32, LO - 0.04], VAO],
  'ho:mung': [[[0, 'muffle', 0.5], [NHAC, 'hoc', 0.7], [TEO, 'implode', 0.7], [TEO + 0.1, 'warp', 0.6, 0, 1.4], [VONG, 'turn', 0.8], [2.7, 'trong', 0.7, 0, 0.7]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Thêm một ngôi sao tắt', phim: { 'ho:vao': buildVao, 'ho:mung': buildMung }, ha(fx, v, d) {
  const A = fx.art(), h = [v.x, v.y + 1.1, v.z]; A.loe(...h, 1.4, [2.3, 1.2, 0.42], 0.2); fx.emit(70, fx.KIND.STAR, { at: h, box: 0.4, v: [d.x * 2, 0.6, d.z * 2], speed: [0.5, 4], life: [0.8, 1.6], size: [0.05, 0.2], g: 0 }); A.puff(9, NEBULA, { at: h, box: 0.4, v: [d.x * 3, 0.3, d.z * 3], speed: [0.5, 2.5], life: [0.9, 1.6], size: [0.6, 1.3], hot: 0.9 });
} };
