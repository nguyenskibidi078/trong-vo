// Họa Sư ngoài trận. Ra sân: nét mực tự vẽ ra một người nằm bẹp trên giấy, bức vẽ bóc mình khỏi mặt sân mà đứng dậy, nhìn ngang chỉ mỏng như tờ giấy, rồi mới phồng lên thành người thật.
// Ăn mừng: làm ngược lại với kẻ thua. Cuộn tranh trải ra dưới lưng, người bẹp xuống thành hình vẽ, đóng một dấu son rồi cuộn lại
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, lin, mix, out, reel, ss } from './phim.js';
import { NOISE, U } from './glsl.js';
import { INK } from './chung.js';
import { LIT, lit } from './light.js';
import { cat } from './vet.js';

// Người chỉ còn là hình trên giấy: bỏ các mảnh rời như áo choàng, vành sáng, vì chúng không biết bẹp hay cuộn theo
export const lot = (F, tru) => { const L = []; F.root.traverse((o) => { if (o.isMesh && o !== F.mesh && o.visible && !tru?.(o)) L.push(o); }); return (on) => { for (const o of L) o.visible = !on; }; };

const VE = 0.92, BOC = 1.02, DUNG = 1.62, NO = 1.88, VAO = 3.0, MONG = 0.018;
export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, a = V(), b = V(), c = V(), IN = fx.KIND.INK; let hide = null;
  C.every(0, VE, (dt, t) => { const y = 1.95 * (1 - lin(0.04, VE, t)); fx.emit(2, IN, { at: C.arr(-y, (Math.random() - 0.5) * 0.9, 0.1), box: 0.12, v: [0, 1.6, 0], speed: [0.4, 2], up: true, life: [0.25, 0.5], size: [0.03, 0.11], g: 9 }); }); // mực bắn lên ngay chỗ nét bút đang chạy
  C.every(BOC, DUNG, () => fx.emit(2, IN, { at: C.arr(-0.3, (Math.random() - 0.5) * 0.6, 0.4 + Math.random()), box: 0.1, v: [0, -1, 0], speed: [0, 0.6], life: [0.3, 0.6], size: [0.03, 0.09], g: 8 }));
  C.cue(NO, () => { const p = C.arr(0, 0, 1.0); fx.emit(60, IN, { at: p, box: 0.3, v: [0, 2, 0], speed: [2, 7], life: [0.35, 0.8], size: [0.05, 0.22], g: 11 }); art.puff(4, INK, { at: p, box: 0.35, speed: [1, 3.4], life: [0.4, 0.8], size: [0.6, 1.2], grow: 1.6, hot: 0 }); fx.kit('hoa').models.mark(3, 1.7, C.xyz(0), 2.2, false); });
  return {
    tune: 'hoa:vao',
    start() { C.E.copy(C.A); hide = lot(C.hero); },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(1, 1, 0.01); hide(t < VE); const len = lin(BOC, DUNG, t), up = ss(0, 1, len) ** 1.4 + 0.05 * bump(0.86, 1, len), day = out(lin(NO, NO + 0.16, t), 3), beo = 1 + 0.22 * bump(NO + 0.03, NO + 0.3, t);
      cat(F, 0, -1, 0, t < VE ? mix(-1.98, 0.06, lin(0.04, VE, t)) : 99); // vẽ từ chóp nón xuống tới gót
      C.put(F, C.at(a, 0, 0, 0.03 * (1 - up)), 0.14 * S(lin(DUNG, NO, t) * 14) * (1 - lin(DUNG, NO, t)), -PI / 2 * (1 - up)); F.root.scale.set(beo, 1, t < NO ? MONG : mix(MONG, beo, day));
      const POSE = { gx: -0.52, gy: 0.40, gz: 0.1, az: -90, el: 66, ro: 0, ok: 0, ox: 0.40, oy: 0.06, oz: 0.02, tp: 0, tw: 0, hw: 0, hy: 0, np: 0, lx: 0.15, lz: 0, rx: -0.15, rz: 0 }; // dáng dẹt: tay chân dang trong một mặt phẳng cho ra hình vẽ
      C.play(F, {}, [[0, POSE], [NO, POSE], [NO + 0.16, { hy: -0.16, tp: 16, np: 10, gx: -0.44, gy: 0.3, gz: 0.3, az: 60, el: 10, ox: 0.46, oy: 0.3, oz: 0.1, lx: 0.26, rx: -0.26 }], [2.28, { gx: -0.30, gy: 0.52, gz: 0.40, az: 96, el: 14, ox: 0.2, oy: 0.3, oz: 0.34, tp: 2, np: 2 }], [2.62, { rest: 1, gx: -0.36, gy: 0.0, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.26, oy: 0.1, oz: 0.2, hw: 0, tw: 0, tp: -2, np: 5 }]], t);
      const w = lin(0.7, DUNG, t), e = ss(0, 1, w), g = lin(NO - 0.05, VAO, t); // từ trên cao vòng xuống ngang hông, đúng lúc hình vẽ chỉ còn là một nét dọc
      if (t < NO - 0.05) { const an = mix(0, 1.565, e); C.lens(cam, C.at(b, -0.3 * (1 - e) + K(an) * 1.7, S(an) * 3.3, mix(2.75, 1.12, e)), C.at(c, mix(-0.95, 0, e), 0, mix(0, 1.0, e)), mix(44, 40, e), mix(-0.06, 0, e)); }
      else { const an = mix(1.565, 0.42, out(g, 2.6)), R = mix(3.3, 3.0, g); C.lens(cam, C.at(b, K(an) * R, S(an) * R, mix(1.12, 1.0, g)), C.at(c, 0, 0.05, mix(1.0, 1.17, g)), mix(40, 42, g), 0, 0.10 * Math.exp(-Math.max(0, t - NO) * 9)); }
      post.uDrain.value = 0.85 * (1 - ss(NO, NO + 0.35, t)); C.smear(cam, post, C.at(b, 0, 0, 1), 0.05 * bump(NO, NO + 0.25, t));
    },
    end() { hide?.(false); cat(C.hero); },
  };
});

// ---------- Cuộn tranh ----------
// Tờ tranh nằm trên sân, dài theo trục nhìn. uMo: đã trải tới đâu, uVe: mực loang tới đâu, uAn: dấu son. Ống cuộn chạy ở đầu mép
const DAI = 3.5, RONG = 2.2, X0 = 0.92;
const TR_V = 'varying vec2 vT; varying vec3 vW; void main(){ vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const LUA_VAI = `vec3 gam(vec2 p){ vec2 g=p*vec2(9.,9.); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float r=length(f),k=smoothstep(.06,.02,abs(r-.33))+smoothstep(.13,.09,r); vec3 c=mix(vec3(.20,.022,.018),vec3(.42,.24,.07),k*.75); return c*(.82+.36*vn(p*vec2(240.,16.))); }`;
const TR_F = `precision highp float; varying vec2 vT; varying vec3 vW; uniform float uTime,uMo,uVe,uAn; ${NOISE}${LIT}${LUA_VAI}
void main(){ float y=vT.y*${DAI.toFixed(2)},x=(vT.x-.5)*${RONG.toFixed(2)}; if(y>uMo) discard; float mx=${(RONG / 2 - 0.2).toFixed(3)}-abs(x),my=min(y-.30,${(DAI - 0.42).toFixed(2)}-y),e=min(mx,my); vec3 c;
  if(e<0.) c=e>-.022?vec3(.52,.33,.10):gam(vec2(x,y)); else { vec2 p=vec2(x,y); float n=fbm3(p*3.),h=vn(p*vec2(90.,90.)); c=vec3(.80,.755,.655)*(.94+.05*h+.05*n);
    float lo=uVe*3.4-distance(p,vec2(0.,1.5))+.5*(n-.5); // núi mờ phía sau, bụi trúc bên cạnh, loang dần ra từ người
    float a1=.55+.55*vn(vec2(x*2.2+3.,1.))+.25*vn(vec2(x*6.,4.)),d1=(y-1.65)-a1; float nui=smoothstep(.02,-.01,d1)*smoothstep(-.75,.0,d1)*.55; float a2=.15+.6*vn(vec2(x*3.1+9.,2.)),d2=(y-1.45)-a2; nui=max(nui,smoothstep(.02,-.01,d2)*smoothstep(-.5,.0,d2)*.38); float muc=nui*(.6+.6*n);
    for(int i=0;i<3;i++){ float fi=float(i),cx=.52+.10*fi+.05*sin(y*1.7+fi),dx=abs(x-cx); float dot_=step(.03,abs(fract(y*1.9+fi*.37)-.5)-.0); muc=max(muc,smoothstep(.016,.006,dx)*dot_*.85*step(y,2.6-.3*fi)); vec2 q=vec2(x-cx,mod(y+fi*.27,.42)-.21); float s=sign(q.x),u=abs(q.x)/.24; muc=max(muc,step(u,1.)*smoothstep(.030*sin(3.14*u)+.002,.0,abs(q.y+.30*u*u-.07*s*u))*.8); }
    muc*=smoothstep(0.,.5,lo); c=mix(c,vec3(.035,.036,.045),clamp(muc,0.,1.)); float wet=smoothstep(.10,.0,abs(distance(vec2(p.x*1.25,p.y),vec2(0.,1.75))-.95-.12*n))*.16*uVe; c*=1.-wet;
    vec2 s=p-vec2(-.60,.66); s=mat2(.995,-.10,.10,.995)*s; float b=max(abs(s.x),abs(s.y)); if(uAn>0.&&b<.19){ float r=length(s),a=atan(s.y,s.x),net=1.; float sao=step(r,.060+.045*pow(abs(cos(a*4.)),6.)); net=1.-sao; net*=1.-smoothstep(.009,.004,abs(r-.128)); net*=step(b,.180); net*=smoothstep(.12,.34,vn(s*70.)+.25*vn(s*19.)); c=mix(c,vec3(.62,.045,.028),net*.94*uAn); } }
  float gan=uMo-y; c*=mix(.45,1.,smoothstep(0.,.22,gan)); vec3 N=normalize(vec3(.10*(vn(vW.xz*3.)-.5),1.,.10*(vn(vW.zx*3.+4.)-.5))); float sh=shadeOf(vW+vec3(0.,.02,0.),3.); c*=uSkyC*.62+uMidC*.10+uKeyC*max(dot(N,uL),0.)*.26*mix(.35,1.,sh); gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;
const ONG_V = 'varying vec3 vN,vP,vW; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const ONG_F = `precision highp float; varying vec3 vN,vP,vW; uniform float uTime,uGo,uLan; ${NOISE}${LIT}${LUA_VAI} void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); vec3 b=uGo>.5?mix(vec3(.10,.035,.018),vec3(.55,.34,.12),step(1.02,abs(vP.y)*1.0)):gam(vec2(vP.y*${(RONG / 2).toFixed(2)},atan(vP.z,vP.x)*.16+uLan)); vec3 c=shine(b,uGo>.5?.35:.72,uGo>.5?.25:0.,1.,N,V,1.,.3); gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;
function tranh() {
  const u = lit({ uMo: { value: 0 }, uVe: { value: 0 }, uAn: { value: 0 } }), to = new THREE.Mesh(new THREE.PlaneGeometry(RONG, DAI).rotateX(-PI / 2).translate(0, 0, -DAI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: TR_V, fragmentShader: TR_F })), lan = { value: 0 };
  const mk = (go, geo) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: lit({ uGo: { value: go }, uLan: lan }), vertexShader: ONG_V, fragmentShader: ONG_F })); m.frustumCulled = false; return m; }, ong = new THREE.Group(), vai = mk(0, new THREE.CylinderGeometry(1, 1, 2, 28, 1, true)), go = mk(1, new THREE.CylinderGeometry(1, 1, 2.24, 18)); to.frustumCulled = false; ong.add(vai, go); ong.rotation.order = 'YXZ';
  return { to, ong, u, // mo: đã trải bao nhiêu mét kể từ mép gần; phần chưa trải nằm trong ống cuộn
    dat(C, mo) { u.uMo.value = mo; const r = 0.052 + 0.075 * Math.sqrt(Math.max(0, 1 - mo / DAI)); C.at(to.position, X0, 0, 0.022); to.rotation.y = C.face + PI; C.at(ong.position, X0 + mo, 0, r + 0.015); ong.rotation.set(0, C.face, PI / 2); vai.scale.set(r, RONG / 2, r); go.scale.set(0.036, RONG / 2, 0.036); lan.value = mo; vai.rotation.y = -mo / 0.1; return r; } };
}

// ---------- Ăn mừng ----------
const TRAI = 0.35, BEP = 1.12, AN = 2.18, CUON = 2.95, XONG = 3.95, LEN = 5.0, GOT = 1.95; // GOT: gót kẻ thua nằm cách Họa Sư bao xa
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, T = tranh(), a = V(), b = V(), c = V(), IN = fx.KIND.INK; let hide = null;
  C.cue(BEP, () => { for (let i = 0; i < 6; i++) fx.emit(12, IN, { at: C.arr(GOT + 0.2 + i * 0.28, 0, 0.1), box: 0.3, v: [0, 2.6, 0], speed: [1, 5], up: true, life: [0.3, 0.7], size: [0.04, 0.16], g: 12 }); art.puff(6, INK, { at: C.arr(GOT + 0.8, 0, 0.15), box: 0.7, speed: [0.8, 2.6], up: true, life: [0.35, 0.7], size: [0.5, 1], grow: 1.5, hot: 0 }); });
  C.cue(AN, () => { fx.emit(26, fx.KIND.GOLD, { at: C.arr(X0 + 0.66, 0.6, 0.1), box: 0.15, v: [0, 1.5, 0], speed: [0.6, 3], up: true, life: [0.3, 0.7], size: [0.03, 0.08], g: 8 }); });
  return {
    props: [T.to, T.ong], tune: 'hoa:mung',
    start() { C.E.copy(C.A); hide = null; const l = Math.hypot(C.A.x, C.A.z); if (l > 23) { C.A.multiplyScalar(23 / l); C.E.copy(C.A); } },
    update(t, cam, post) {
      const F = C.hero, L = C.foe; hide ??= lot(L); C.land(1, t, 0.6); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      const mo = DAI * out(lin(TRAI, BEP - 0.05, t), 1.8) * (1 - 0.985 * ss(0, 1, lin(CUON, XONG, t))), bep = lin(BEP - 0.05, BEP + 0.05, t); T.dat(C, mo); T.to.visible = T.ong.visible = t > TRAI - 0.15; T.u.uVe.value = ss(BEP, BEP + 0.95, t); T.u.uAn.value = t > AN ? 1 : 0;
      hide(bep > 0.5); L.root.visible = t < XONG; C.put(L, C.at(a, GOT, 0.05, mix(0.17, 0.036, bep)), PI + 0.03, mix(-1.52, -PI / 2, bep)); L.root.scale.set(1 + 0.05 * bep, 1, mix(1, 0.014, bep)); C.play(L, { limp: 0.7 * (1 - bep) }, [[0, { ox: 0.5, oy: 0.35, oz: 0.05, gx: -0.5, gy: 0.3, gz: 0.05, lx: 0.2, rx: -0.18, fly: 1 }]], 0); cat(L, 0, 1, 0, t > CUON ? X0 + mo - GOT : 99);
      C.put(F, C.A, 0); C.play(F, {}, [[0, { rest: 1, np: 12 }], [0.3, { gx: -0.36, gy: 0.02, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.2, oy: 0.12, oz: 0.42, np: 22, tp: 6 }], [BEP - 0.12, { gx: -0.36, gy: 0.02, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.14, oy: 0.62, oz: 0.46, np: 14, tp: -2 }], [BEP + 0.02, { gx: -0.36, gy: 0.02, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.16, oy: 0.02, oz: 0.5, np: 30, tp: 16 }], [1.75, { gx: -0.30, gy: 0.5, gz: 0.2, az: 30, el: 70, ok: 0, ox: 0.16, oy: 0.38, oz: 0.28, np: 26, tp: 2 }], [AN - 0.1, { gx: 0.02, gy: 0.62, gz: 0.40, az: 24, el: 82, ok: 0, ox: 0.26, oy: 0.2, oz: 0.1, np: 28, tp: 4 }], [AN, { gx: 0.10, gy: -0.02, gz: 0.52, az: 14, el: 78, ok: 0, ox: 0.3, oy: 0.2, oz: -0.04, np: 32, tp: 26, hy: -0.12 }], [AN + 0.3, { gx: 0.10, gy: -0.02, gz: 0.52, az: 14, el: 78, ok: 0, ox: 0.3, oy: 0.2, oz: -0.04, np: 30, tp: 24, hy: -0.12 }], [CUON, { gx: -0.36, gy: 0.02, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.2, oy: 0.3, oz: 0.40, np: 18, tp: 0 }], [XONG, { gx: -0.36, gy: 0.02, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.2, oy: -0.02, oz: 0.2, np: 14, tp: 0 }], [XONG + 0.5, { gx: -0.36, gy: 0.02, gz: -0.18, az: 172, el: 72, ok: 0, ox: 0.08, oy: 0.12, oz: 0.24, np: 4, tp: -3 }]], t);
      if (t < BEP + 0.1) { const q = lin(0, BEP + 0.1, t); C.lens(cam, C.at(b, mix(-1.5, -0.9, q), mix(1.7, 1.2, q), mix(1.5, 2.3, q)), C.at(c, mix(1.4, 2.2, q), 0, mix(0.7, 0.3, q)), mix(46, 50, q), 0, 0.12 * Math.exp(-Math.max(0, t - BEP) * 10) * (t > BEP)); }
      else if (t < CUON) { const q = lin(BEP + 0.1, CUON, t); C.lens(cam, C.at(b, mix(1.0, 1.5, q), 0, mix(4.2, 4.5, q)), C.at(c, mix(2.35, 2.45, q), 0, 0), 48, mix(0.10, -0.03, q), 0.10 * Math.exp(-Math.max(0, t - AN) * 12) * (t > AN)); }
      else { const q = out(lin(CUON, XONG + 0.3, t), 2.2), g = 0.02 * Math.max(0, t - LEN); C.lens(cam, C.at(b, mix(4.9, 3.5, q), mix(1.4, 1.0, q) + g, mix(0.8, 0.72, q)), C.at(c, mix(0.7, 0.35, q), 0, mix(0.5, 0.96, q)), mix(44, 40, q)); }
      C.dark(0.12);
    },
    end() { hide?.(false); cat(C.foe); },
  };
});

export const SCORE = {
  'hoa:vao': [[[0.02, 'inkup', 0.9], [0.05, 'stroke', 0.8, -0.2, 1.2], [0.42, 'stroke', 0.7, 0.2, 1.35], [BOC, 'rip', 0.6, 0, 0.8], [DUNG, 'swoop', 0.7, 0, 1.3], [NO, 'doll', 0.9], [NO, 'ink', 0.6, 0, 1.2], [2.24, 'swing_hoa', 0.8], [2.28, 'trong', 0.7]], null, VAO],
  'hoa:mung': [[[TRAI, 'swoop', 0.8], [BEP, 'ink', 0.8], [BEP + 0.1, 'inkrun', 0.5], [AN, 'seal', 1], [AN + 0.02, 'trong', 0.7], [CUON, 'rip', 0.35, 0, 0.6], [XONG, 'nib', 0.8], [XONG + 0.05, 'trong', 0.5, 0, 0.8]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Tranh vẽ xong rồi', phim: { 'hoa:vao': buildVao, 'hoa:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('hoa'), A = fx.art(); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.models.wall(p, 1.7, 1.5, 1.3, false, {}); k.models.mark(3, 3.2, p, 4, false); fx.emit(90, fx.KIND.INK, { at: [v.x, v.y + 1, v.z], box: 0.3, v: [d.x * 6, 3.5, d.z * 6], speed: [1, 6], life: [0.7, 1.4], size: [0.04, 0.20], g: 8 }); A.puff(5, INK, { at: [v.x, v.y + 1, v.z], v: [d.x * 3, 0.5, d.z * 3], speed: [0.5, 2], life: [0.8, 1.4], size: [0.6, 1.2], grow: 1.5, hot: 0 });
} };
