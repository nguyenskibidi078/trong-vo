// Nhất Bút: Họa Sư vung bút, nét mực quệt thành con rồng quấn kín trời giấy; ngòi bút chấm vào con mắt trắng thì rồng sống dậy, lao xuyên qua địch và tan lại thành đúng một nét mực
import * as THREE from 'three';
import { PI, S, V, backdrop, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { INK } from './chung.js';
import { buildPen } from './cut-brush.js';
import { BENDS } from './ink.js';
import { NOISE, U, shared } from './glsl.js';

const U_INK = (v) => { U.uInk.value = v; };

const DRAW = 0.62, EYE = 1.5, DOT = 1.7, WAKE = 1.92, DIVE = 2.02, SIDE = 2.24, OUT = 2.6, LEN = 3.4, BIG = 2.1, HEAD = 2.5;
// Tiếng của phim: [giây, tên tiếng, to nhỏ, trái phải, nhanh chậm], rồi quãng phải im phăng phắc, rồi độ dài
export const SCORE = { 'hoa+': [[[0, 'hoac', 0.7], [0.22, 'swoop', 0.8], [DRAW - 0.1, 'inkup', 1, -0.15, 0.98], [0.86, 'stroke', 0.45, -0.4], [1.12, 'stroke', 0.5, 0.4, 1.1], [DOT, 'dot', 0.9], [DOT, 'nib', 0.8], [WAKE - 0.04, 'eye', 1, 0, 1.25], [DIVE, 'hoav', 0.9], [SIDE, 'rip', 0.9], [OUT, 'ink'], [OUT, 'seal', 0.8], [OUT + 0.04, 'trong', 0.8]], [EYE + 0.02, DOT], LEN] };
const PAGE = { uFlat: { value: 0 }, uWipe: { value: 1 }, uFrom: { value: new THREE.Vector2() }, uSun: { value: V(0, 0.3, -1) }, uSunR: { value: 0.2 }, uRed: { value: 0 }, uCamP: { value: V() }, uSpot: { value: [V(), V()] } };
const PAPER = /* glsl */`uniform float uWipe,uSunR,uRed,uFlat; uniform vec2 uFrom; uniform vec3 uSun,uCamP,uSpot[2];
vec4 paint(vec3 d,vec2 s){ vec2 p0=(s-uFrom)*vec2(uAsp,1.); float rr=length(p0),wn=fbm(p0*2.6+3.)*.9+.18*vn(p0*17.),front=uWipe*(uAsp+1.6)-rr-wn+.35; if(front<0.) discard; // mực loang từ đầu bút, để lại trang giấy
  if(uFlat>.5) d=normalize(vec3(s.x*uAsp*.36+.4,s.y*.36+.13,1.)); float az=atan(d.x,d.z),el=d.y,sw=.5*smoothstep(2.2,3.1,abs(az)),wrap=-6.2832*sign(az); vec2 q=vec2(az*1.6,el*1.6); vec3 c=vec3(.86,.815,.725)*(.955+.09*fbm(q*3.))+(vn(s*vec2(230.*uAsp,230.))-.5)*.020+(vn(s*vec2(18.,300.))-.5)*.018; c*=1.-.12*smoothstep(.35,.8,fbm(q*1.1+9.));
  float sd=acos(clamp(dot(d,normalize(uSun)),-1.,1.)),n=fbm(q*6.+2.); sd+=.012*(vn(q*30.)-.5); c=mix(c,mix(vec3(.62,.022,.012),vec3(1.05,.060,.024),n),smoothstep(uSunR,uSunR-.014,sd)*smoothstep(.14,.34,n+.4*smoothstep(uSunR,uSunR*.3,sd)+.12));
  for(int i=0;i<3;i++){ float k=float(i),top=.20-.075*k+(.34-.06*k)*(mix(fbm(vec2(q.x*(1.1+.6*k)+k*7.+1.6,k*3.)),sw>.001?fbm(vec2((q.x+wrap*1.6)*(1.1+.6*k)+k*7.+1.6,k*3.)):0.,sw)-.46)+.012*(vn(vec2(q.x*30.,k))-.5),h=top-el; if(h>0.&&el>-.02) c=mix(c,mix(mix(vec3(.42,.40,.37),vec3(.16,.16,.17),k*.5),vec3(.80,.755,.67),smoothstep(-.02,.15+.04*k,h+.05*(fbm3(q*vec2(7.,18.)+k*5.)-.5))),.85); }
  if(el<0.){ vec2 g=uCamP.xz+d.xz*(uCamP.y/max(-el,.004)); float D=length(g-uCamP.xz),far=smoothstep(60.,8.,D); float w=fbm(g*.16+5.)+.35*fbm3(g*vec2(.5,1.7)); c=mix(vec3(.80,.755,.67),c*.985,far); c=mix(c,vec3(.36,.35,.34),smoothstep(.72,1.02,w)*.40*far); for(int i=0;i<2;i++) c=mix(c,vec3(.030,.030,.036),smoothstep(1.25,.15,length((g-uSpot[i].xz)*vec2(1.,1.))+.5*(vn(g*2.6)-.5))*.80*uSpot[i].y); }
  c=mix(c,c*vec3(1.05,.42,.34),uRed*(.55+.45*smoothstep(.2,1.,length(s)))); float e=smoothstep(.30,.0,front); c=mix(c,vec3(.010,.011,.016),smoothstep(.02,.10,front)*0.+e*(1.-step(1.,uWipe*.999))); c+=vec3(1.3,.07,.03)*smoothstep(.10,.0,abs(front-.30))*(1.-step(1.,uWipe*.999))*.8;
  return vec4(c,1.); }`;
// Đường rồng bay [dọc, ngang, cao]: quấn một vòng trời, dừng trước mặt địch, rồi lao thẳng qua người
const WAY = [[-5.4, 0.4, 1.3], [-7.6, 3.6, 3.2], [-5, 8, 5.6], [2, 10, 8.4], [8, 5.4, 10.4], [8.4, -3, 9.2], [3, -8, 7.4], [-4, -7.6, 8], [-8.5, -2.6, 10.4], [-9.6, 2, 9.4], [-7.4, 1.8, 6.6], [-3.7, 0.4, 5]], RUSH = [[-1.4, 0, 2.3], [0.6, 0, 1.15], [5, 0, 1.2], [12, 0, 1.7], [22, 0, 2.6], [36, 0, 4], [60, 0, 6]];
// Con mắt: tròng trắng như giấy, chấm son loang ra rồi xẻ thành đồng tử, sau cùng bốc lửa
const MAT_V = 'varying vec3 vP,vN,vW; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', MAT_F = `precision highp float; uniform float uTime,uQ,uHot; uniform vec3 uL; varying vec3 vP,vN,vW; ${NOISE}
void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN),p=normalize(vP); float nv=clamp(dot(N,V),0.,1.),a=atan(p.y,p.z),r=acos(clamp(p.x,-1.,1.)),n=vn(vec2(a*3.,r*4.))*.6+vn(vec2(a*9.,2.))*.4; vec3 c=vec3(.90,.85,.74)*(.40+.62*max(dot(N,uL)*.6+.4,0.))*(.93+.12*vn(vP.yz*90.)); c*=1.-.62*pow(1.-nv,2.2);
  float R=uQ*(.52+.20*(n-.5)*(1.-uHot)),in1=smoothstep(.03,-.03,r-R),edge=smoothstep(.10,.0,abs(r-R+.03))*in1; vec3 ink=vec3(1.05,.055,.02)*(.7+.5*n); float fib=vn(vec2(a*16.,r*3.-uTime*2.)); vec3 iris=mix(vec3(1.6,.20,.02),vec3(3.2,1.7,.35),smoothstep(.55,.08,r)*(.5+.7*fib)); vec3 d=mix(ink,iris,uHot); d=mix(d,vec3(.35,.01,.005),edge*.8);
  float slit=smoothstep(.10,.05,abs(p.z)*1.15+max(0.,abs(p.y)-.30)*.5)*uHot; d*=1.-slit; d+=vec3(2.6,.9,.15)*uHot*smoothstep(.05,.0,abs(abs(p.z)*1.15-.115))*step(abs(p.y),.36)*.5; c=mix(c,d,in1); c+=vec3(1.3,1.25,1.1)*smoothstep(.965,.985,dot(reflect(-V,N),normalize(uL+vec3(0.,.5,0.))))*.8; c+=vec3(1.4,.32,.05)*uHot*pow(1.-nv,1.6)*.8; gl_FragColor=vec4(c,1.); }`;
const LID_F = `precision highp float; uniform vec3 uL; varying vec3 vP,vN,vW; ${NOISE} void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 p=normalize(vP); float a=atan(p.z,p.x),r=acos(clamp(p.y,-1.,1.)),row=floor(r*9.),u=fract(a*4.4+.5*mod(row,2.)),v=fract(r*9.),sc=length(vec2((u-.5)*1.25,v-.15)); vec3 c=mix(vec3(.46,.40,.31),vec3(.10,.095,.10),smoothstep(.62,.80,sc))*(.35+.75*(dot(N,uL)*.5+.5))*(.8+.4*vn(p.xz*22.)); c=mix(c,vec3(.55,.035,.02),smoothstep(1.02,1.14,r)); c=mix(c,vec3(.012),smoothstep(.45,.10,abs(dot(N,V)))*.8); gl_FragColor=vec4(c,1.); }`;
const EYEBALL = [0.325, 0.31, 0.53], RAW = /* glsl */`if(sx>uCol){ float dry=vn(vec2(vX*1.1,vT.x*31.)),wet=smoothstep(1.,.0,(uDraw-sx)*9.); if(dry>.62+.5*wet+.25*vn(vec2(vX*.7,3.))) discard; c=mix(vec3(.010,.011,.016),vec3(.95,.06,.025),vM*.85)+vec3(.05)*dry*(1.-vM); } `;
export const buildInk = (o) => reel({ ...o, len: LEN }, (C) => {
  const { art, fx } = C, k = fx.kit('hoa'), sheet = backdrop(PAPER, PAGE), { pen, press } = buildPen(), D = { uDraw: { value: 1 }, uTail: { value: 0 }, uCol: { value: 1 }, uLen: { value: 1 } };
  const body = close(k.models.serpent({ foe: false }), ['void main(){ if(-1.>', 'uniform float uDraw,uTail,uCol,uLen; void main(){ float sx=vX/uLen,edge=vn(vec2(vX*3.,vT.x*9.)); if(sx>uDraw+.012*edge||sx<uTail-.03*edge) discard; if(-1.>', D], ['gl_FragColor=vec4(c*(1.-.35*uDark),1.);', RAW + 'gl_FragColor=vec4(c*(1.-.35*uDark),1.);']), head = close(k.models.head({ foe: false }));
  const eyeball = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.112, 36, 24), new THREE.ShaderMaterial({ uniforms: shared({ uQ: { value: 0 }, uHot: { value: 0 } }), vertexShader: MAT_V, fragmentShader: MAT_F })); m.position.set(s * 0.225, 0.302, 0.522); m.rotation.y = s > 0 ? -0.35 : PI + 0.35; head.add(m); return m; }), lids = [1, -1].flatMap((s) => [0, 1].map((low) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.121, 30, 14, 0, PI * 2, 0, 1.18), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared({}), vertexShader: MAT_V, fragmentShader: LID_F })); m.position.set(s * 0.219, 0.302, 0.516); m.rotation.order = 'YXZ'; m.userData = { s, low }; head.add(m); return m; }));
  const N = BENDS, path = body.material.uniforms.uPath.value, a = V(), b = V(), c = V(), H = V(), tip = V(); let fly, l0 = 1, l1 = 1, eyes, looks;
  body.scale.setScalar(BIG); set(body, 'uN', N); D.uLen.value = N - 1; pen.visible = false;
  // Thân rồng nằm trên đường bay, đầu ở mét thứ s
  const slide = (s) => { const T = fly.getLength(); for (let i = 0; i < N; i++) fly.getPointAt(clamp((s - l0 * (1 - i / (N - 1))) / T, 0, 1), path[i]).divideScalar(BIG); fly.getPointAt(clamp(s / T), head.position); fly.getTangentAt(clamp(s / T), a); head.up.set(0, 1, 0); head.lookAt(b.copy(a).multiplyScalar(5).add(head.position)); head.position.addScaledVector(a, 0.5); };
  const spots = () => { PAGE.uSpot.value[0].copy(C.hero.root.position).setY(1); PAGE.uSpot.value[1].copy(C.foe.root.position).setY(clamp(1 - C.foe.root.position.y / 3)); };
  const ink = (n, at, v, pow, q) => fx.emit(n, KIND_INK, { at, box: 0.4, v, speed: [1, 6 * pow], life: [0.4, 1], size: [0.06, 0.26 + 0.06 * pow], g: 14, ...q }), KIND_INK = fx.KIND.INK;

  C.cue(0.26, () => { const p = C.xyz(-5.2, 0, 0); art.cut('hoa', false, p, C.face, { r: 2.5, tilt: PI / 2 - 0.5, flip: -1, geo: 'wide', y: 1.2, life: 0.6, sweep: 0.34 }); ink(26, C.arr(-4.5, -0.6, 0.9), C.dir(0.5, 3.5, 6), 0.9, { size: [0.02, 0.09] }); art.puff(5, INK, { at: C.arr(-4.6, 0.2, 0.9), v: C.dir(1, 0.6, 2), size: [0.4, 0.9], life: [0.4, 0.8], hot: 0 }); });
  C.every(DRAW, EYE - 0.1, () => { const p = pen.position; ink(5, p.toArray(), [0, -1, 0], 0.9, { size: [0.1, 0.42] }); if (Math.random() < 0.35) art.puff(1, INK, { at: p.toArray(), size: [0.7, 1.5], life: [0.4, 0.7], hot: 0 }); });
  C.cue(DOT, () => ink(26, tip.toArray(), [0, 0.5, 0], 0.5, { size: [0.015, 0.06], g: 5, box: 0.05 }));
  C.every(DOT + 0.1, SIDE, () => { fx.emit(5, fx.KIND.EMBER, { at: head.position.toArray(), box: 1.6, speed: [1, 5], life: [0.2, 0.5], size: [0.05, 0.16], g: -1 }); });
  C.cue(OUT, () => { const e = { x: C.E.x, y: 0, z: C.E.z }; k.models.wall(e, 5.4, 2.7, 0.8, false); k.models.mark(3, 4.6, e, 3.4, false); k.models.mark(6, 3.4, e, 3.4, false); art.blast(e, 3.6, INK, { hot: 0, ringN: 12 }); art.slabs(e, 3, { n: 11 }); art.scar('hoa', e, 4.2, 3.6); art.rubble(18, e, 1.2); ink(120, [e.x, 1, e.z], [0, 9, 0], 2.4, { box: 1, up: true, life: [0.8, 1.7] }); fx.emit(30, fx.KIND.EMBER, { at: [e.x, 1, e.z], box: 0.8, speed: [2, 9], up: true, life: [0.4, 1], size: [0.05, 0.16], g: 4 }); art.loe(e.x, 1.2, e.z, 5, [2.6, 0.5, 0.12], 0.22); });

  return {
    props: [sheet, pen, body, head], tune: 'hoa+',
    start() {
      const G = [...WAY, ...RUSH].map((q) => C.xyz(...q)); fly = new THREE.CatmullRomCurve3(G, false, 'centripetal'); fly.arcLengthDivisions = 600; const L = fly.getLengths(600), i0 = (WAY.length - 1) / (G.length - 1); l0 = L[Math.round(600 * i0)]; l1 = L[Math.round(600 * WAY.length / (G.length - 1)) + 24]; C.at(H, -5.2);
      eyes = new THREE.CatmullRomCurve3([C.xyz(-9.4, -2.6, 0.9), C.xyz(-6.4, -6.6, 2.2), C.xyz(0.6, -6.2, 2), C.xyz(3.6, -2.7, 0.75)]); looks = new THREE.CatmullRomCurve3([C.xyz(-4.6, 1.2, 2.8), C.xyz(-1, 2, 6), C.xyz(0.4, 0, 6.6), C.xyz(-1.3, 0, 3.3)]);
    },
    update(t, cam, post) {
      const hero = C.hero, foe = C.foe, page = t < OUT; C.land(1, t, 0.3); hero.cloakU && (hero.cloakU.uSpeed.value = 2.4); if (!page) { // về sân: mực nổ, địch rơi xuống
        const u = lin(OUT, 3.1, t); C.put(hero, C.A); C.play(hero, {}, [[OUT, { tp: 14, np: 26 }], [2.95, { tp: 8, np: 22 }], [3.3, {}]], t); C.put(foe, C.at(a, 0, 0, 0.18 + 3.3 * (1 - u * u)), PI + 0.4 * u, -0.6 - 0.92 * u); C.act(foe, { limp: 1 - 0.45 * u });
        C.lens(cam, ...C.duo(cam, u, { back: 2.9, side: 1.25, h: 1.15 }), 0, 0.5 * Math.exp(-(t - OUT) * 7)); C.home(cam, ss(3.02, LEN, t)); C.ring(C.E.x, C.E.z, t - OUT); C.smear(cam, post, a.copy(C.E).setY(1.2), 0.10 * Math.exp(-(t - OUT) * 11)); C.flash(post, 0.06 * Math.exp(-(t - OUT) * 14)); return;
      }
      C.at(H, -5.2); sheet.visible = t > 0.24; PAGE.uWipe.value = 1.15 * ss(0.22, DRAW + 0.04, t) ** 1.3; PAGE.uRed.value = PAGE.uFlat.value = 0; PAGE.uSunR.value = 0.20; C.at(PAGE.uSun.value, 1, 0.9, 0.42).sub(C.E); C.bare(t > DRAW + 0.05);
      const drawn = ss(DRAW - 0.04, EYE - 0.14, t), side = t >= SIDE, s = l0 + (l1 - l0) * lin(DIVE, SIDE, t) ** 1.7 + (side ? 3.4 * lin(SIDE, SIDE + 0.07, t) + 42 * lin(SIDE + 0.07, OUT, t) ** 0.9 - 4 : 0); slide(s);
      body.visible = t > DRAW - 0.04; head.visible = t > EYE - 0.22; D.uDraw.value = drawn; D.uCol.value = side ? -1 : drawn * 1.35 - 0.35 + 0.4 * ss(EYE - 0.14, EYE, t); D.uTail.value = 0; head.scale.setScalar(HEAD * (0.3 + 0.7 * ss(EYE - 0.22, EYE - 0.04, t)) * (1 + 0.12 * bump(WAKE, SIDE, t))); set(head, 'uFade', side ? 1 : ss(EYE - 0.24, EYE - 0.02, t) + 1e-3); const eye = ss(DOT + 0.02, DOT + 0.12, t); set(head, 'uEye', side ? eye : 0.7 * ss(WAKE - 0.06, WAKE + 0.1, t)); { const w = 0.30 * (1 - ss(EYE - 0.1, EYE + 0.12, t)) + 0.62 * bump(DOT + 0.05, DOT + 0.17, t) - 0.24 * ss(DOT + 0.15, WAKE, t); lids.forEach((m) => { const { s, low } = m.userData; m.visible = !side; m.rotation.set(low ? PI + 0.30 - w * 0.55 : -0.18 + w, (s > 0 ? 1.15 : -1.15), s * -0.16); }); } eyeball.forEach((m) => { m.visible = !side; set(m, 'uQ', t < DOT ? 0 : 0.35 + 0.65 * out((t - DOT) / 0.14, 2)); set(m, 'uHot', ss(DOT + 0.09, WAKE - 0.04, t)); }); set(body, 'uEye', 0.8 * ss(DOT + 0.1, WAKE + 0.1, t)); set(body, 'uT', t * 0.6);

      if (t < DRAW) { // cận mặt dưới vành nón, bút quệt từ dưới lên
        const q = t / DRAW; C.put(hero, H); C.put(foe, C.E, PI); C.act(foe, { hurt: 0.5 }); C.play(hero, { act: { key: 'flick', wu: 1, sw: t < 0.2 ? 1e-4 : 0.34 * lin(0.2, DRAW, t), a: 1 } }, [[0, { np: 30, nw: 0 }], [0.05, { np: 28 }], [0.24, { np: -10 }], [0.5, { np: -16 }]], t);
        C.lens(cam, C.at(a, -5.2 + mix(1.5, 2.4, ss(0.3, 1, q)), mix(0.8, -0.45, ss(0, 1, q)), mix(1.28, 0.95, q)), C.at(b, -5.2, mix(-0.02, 0.1, q), mix(1.6, 1.62, q)), mix(24, 50, ss(0.25, 1, q)), -0.06 * q, 0.04 * bump(0.2, 0.5, t)); const p = C.at(c, -4.7, -0.5, 1).project(cam); PAGE.uFrom.value.set(p.x, p.y);
      } else if (t < EYE) { // cây bút khổng lồ quệt con rồng lên trời
        const q = lin(DRAW, EYE, t), e = ss(0, 1, q); C.put(hero, H); C.play(hero, { act: { key: 'paint', wu: 1, sw: 0, a: 1, h: t * 1.4 } }, [[DRAW, { np: -10 }], [1.1, { np: -26 }]], t); C.put(foe, C.E, PI); C.play(foe, { hurt: 0.55 }, [[DRAW, { np: -8 }], [1.1, { np: -38, hz: -0.16, tp: -20 }]], t);
        pen.visible = q < 0.9; pen.scale.setScalar(2.5); fly.getPointAt(clamp((drawn * l0) / fly.getLength()), pen.position); fly.getTangentAt(clamp((drawn * l0) / fly.getLength()), b); pen.quaternion.setFromUnitVectors(V(0, 1, 0), a.copy(b).multiplyScalar(-0.55).add(V(0, 1, 0)).normalize()); pen.position.y += 16 * ss(0.8, 0.9, q); press.value = 0.3;
        C.lens(cam, eyes.getPoint(e, a), looks.getPoint(e, b), mix(64, 58, e), 0.05 * S(q * 5));
      } else if (t < WAKE) { // chấm mắt
        const q = lin(EYE, WAKE, t), go = lin(EYE, DOT, t) ** 2.2, away = ss(DOT + 0.09, WAKE, t); head.updateMatrixWorld(true); head.localToWorld(tip.set(...EYEBALL)); hero.root.visible = foe.root.visible = false; body.visible = true;
        head.localToWorld(a.set(EYEBALL[0] + 1.2 - 0.12 * go, 0.40, 0.80)); head.localToWorld(b.set(0.2, 0.315, 0.55)); C.lens(cam, a, b, 19 + 9 * ss(DOT + 0.06, WAKE, t), -0.05, 0.03 * ss(DOT, DOT + 0.05, t));
        head.localToWorld(c.set(EYEBALL[0] + 0.62, 0.86, 0.62)).sub(tip).normalize(); pen.visible = true; pen.scale.setScalar(0.62); pen.quaternion.setFromUnitVectors(V(0, 1, 0), c); pen.position.copy(tip).addScaledVector(c, 1.1 * (1 - go) + 1.8 * away); press.value = 0.55 * bump(DOT - 0.02, DOT + 0.14, t);
        post.uNeg.value = C.jolt && t > DOT + 0.02 && t < DOT + 0.075 ? 1 : 0; PAGE.uRed.value = 0.8 * ss(DOT + 0.05, WAKE, t);
      } else if (!side) { // rồng lao vào mặt địch
        const q = lin(WAKE, SIDE, t); PAGE.uRed.value = 0.8; hero.root.visible = false; C.put(foe, C.E, PI); C.act(foe, { hurt: 1 }); const p = lin(DIVE, SIDE, t); C.lens(cam, C.at(a, 2.7 + 0.5 * p, -1.0, 0.85), C.at(b, -2.2, 0.1, mix(3.9, 1.9, p)), mix(56, 74, p), 0.08, 0.12 * p); C.smear(cam, post, head.position, 0.10 * p); body.visible = true;
      } else { // nhìn ngang trên trang giấy: con rồng chỉ còn là một nét mực đi xuyên qua người
        const q = lin(SIDE, OUT, t), d = 46, h = Math.max(7, 13 / cam.aspect); U_INK(1); head.visible = true; C.put(hero, C.at(a, -5.6)); C.play(hero, {}, [[SIDE, { np: 20, tp: 8 }], [OUT, { np: 26, tp: 12 }]], t); const h1 = lin(SIDE + 0.07, OUT, t); C.put(foe, C.at(a, 1.5 + 7.5 * out(h1, 2), 0, 2.6 * S(PI * 0.6 * h1)), PI, -0.2 - 1.7 * h1); C.act(foe, h1 ? { limp: 1 } : { hurt: 1 });
        C.lens(cam, C.at(a, 0.6 + 1.2 * q, -d, 2.6), C.at(b, 0.6 + 1.2 * q, 0, 2.6), THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / d)), 0, 0.10 * Math.exp(-q * 5)); PAGE.uRed.value = 0; PAGE.uFlat.value = 1; PAGE.uSun.value.set(0.27, 0.20, 1); PAGE.uSunR.value = 0.17; post.uNeg.value = C.jolt && t > SIDE + 0.03 && t < SIDE + 0.08 ? 1 : 0; post.uBlack.value = ss(OUT - 0.04, OUT - 0.005, t);
      }
      spots(); PAGE.uCamP.value.copy(cam.position);
    },
  };
});
