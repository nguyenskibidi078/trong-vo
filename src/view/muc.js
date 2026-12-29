// Họa Sư: mực thật. Vũng mực ướt loang trên sân, vành mực bắn lên bóng loáng, nét bút khô, hổ hạc rồng nặn trong Blender rồi tô như tranh (art/fx/thu.py)
import * as THREE from 'three';
import { NOISE, U } from './glsl.js';
import { C, HEAD, INK as MUC, PI, PRE, QUAD, S, STEAM, STRIP, V, clamp, ease, mesh, rnd } from './chung.js';
import { BENDS } from './ink.js';
import { KITS, RULES, TICK } from '../sim/data.js';
import { across } from '../sim/skills.js';

// ---------- Vũng mực ----------
const VUNG_V = `uniform float uR; varying vec2 vP; varying vec3 vW; void main(){ vP=position.xz*1.25; vec4 w=modelMatrix*vec4(position.x*uR*1.25,position.y,position.z*uR*1.25,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const VUNG_F = HEAD + /* glsl */`uniform sampler2D tN; uniform float uR; uniform int uK; varying vec2 vP; varying vec3 vW;
vec4 nz(vec2 p){ vec2 q=abs(fract(p*.5)*2.-1.); return texture2D(tN,vec2(.502+q.x*.496,.504+q.y*.492)); } // góc nhiễu của tấm nền, soi gương để lặp khít
void main(){ if(length(vW.xz)>30.2) discard; float r=length(vP),a=atan(vP.y,vP.x),sd=uSeed*1.7; vec4 n=nz(vP*.55+sd),m=nz(vP*1.6+sd*2.); float g=1.-pow(1.-clamp(uT*(uK==1?5.:3.4),0.,1.),2.4); float lobe=.70+.34*vn(vec2(cos(a),sin(a))*1.9+sd)+.16*(vn(vec2(a*6.,sd))-.5);
  if(uK==1){ float ray=pow(vn(vec2(a*5.5,sd)),2.)*1.35+pow(vn(vec2(a*13.,sd+3.)),4.)*.9; lobe=.42+.75*ray; } // tia mực bắn
  float e=lobe*g-r+(n.r-.5)*.20+(m.g-.5)*.07; float body=smoothstep(-.012,.030,e),bleed=smoothstep(-.16,.02,e)*.32*smoothstep(.2,.8,m.r+.2); vec2 q=vP*4.5+sd,i=floor(q); float dot1=smoothstep(.30,.20,length(fract(q)-.5-.35*(h22(i)-.5))/(.25+.75*h21(i+3.)))*step(.70,h21(i+sd))*step(r,g*1.12)*step(lobe*g,r);
  float al=max(max(body*.965,bleed),dot1*.95)*uFade; if(al<.01) discard; float dry=smoothstep(.15,.9,uQ); vec3 V=normalize(cameraPosition-vW),N=normalize(vec3((n.g-.5)*.5+(m.b-.5)*.35-.9*vP.x/max(r,.05)*exp(-max(e,0.)*26.),1.,(n.b-.5)*.5+(m.r-.5)*.35-.9*vP.y/max(r,.05)*exp(-max(e,0.)*26.)));
  vec3 c=vec3(.0075,.0085,.013)+vec3(.030,.034,.045)*m.g*dry; float wet=body*(1.-.75*dry); c+=soi(reflect(-V,N),.10)*(.022+.20*pow(1.-clamp(dot(N,V),0.,1.),4.))*wet; c+=uKeyC*pow(max(dot(N,normalize(uL+V)),0.),90.)*.9*wet; if(uFoe>.5) c+=PINK*smoothstep(.10,.0,abs(e-.03))*.55*(1.-dry); else c+=vec3(.62,.05,.022)*smoothstep(.07,.0,abs(e-.09))*smoothstep(.45,.75,m.g)*.55;
  gl_FragColor=vec4(c*al,al); }`;

// ---------- Vành mực bắn lên ----------
const VANH = new THREE.PlaneGeometry(1, 1, 144, 12).translate(0.5, 0.5, 0);
const VANH_V = NOISE + /* glsl */`uniform float uQ,uR,uH,uLine,uSeed; varying vec2 vK; varying vec3 vW,vN,vU; varying float vL,vV,vSp;
void main(){ float u=position.x,v=position.y; vec2 c=vec2(cos(u*6.2832),sin(u*6.2832)); vV=v; vK=uLine>.5?vec2(u*uR*.55,uSeed):c*max(uR,1.2)*.55+uSeed*3.; vL=uLine>.5?clamp(uQ*1.8-u*.8,0.,1.):uQ; float t1=vn(vK*1.5),t2=vn(vK*3.1+4.),sp=.30+.70*t1*t1+.42*t2*t2,up=(1.-pow(1.-min(vL*3.4,1.),3.))*(1.-smoothstep(.36,1.,vL)),q=1.-pow(1.-vL,2.6),lean=v*v*uH*(.30+.75*vL)*(.5+sp); vSp=sp;
  vec3 p=uLine>.5?vec3(.35+1.4*q+lean,0.,u*uR):vec3(c*(uR*(.30+.62*q)+lean*.8),0.).xzy; p.y=pow(v,.82)*uH*sp*up; p+=vec3(vn(vK*4.+v*3.)-.5,0.,vn(vK*4.+v*3.+9.)-.5)*.34*v; vec3 o=uLine>.5?vec3(1.,0.,0.):vec3(c.x,0.,c.y); vN=mat3(modelMatrix)*normalize(vec3(0.,1.,0.)*(.15+.9*v)-o*(1.-.55*v)); vU=mat3(modelMatrix)*(uLine>.5?vec3(0.,0.,1.):vec3(-c.y,0.,c.x)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
// Kẹp v, l: sát ống kính, khử răng cưa lấy giá trị ngoài tam giác, exp() của số đó loé trắng cả màn hình
const VANH_F = HEAD + /* glsl */`varying vec2 vK; varying vec3 vW,vN,vU; varying float vL,vV,vSp;
float hz(vec2 k,float v){ return vn(vec2(k.x*6.+k.y*5.,v*1.1-uTime*.9+k.y*2.))*.62+vn(vec2(k.x*15.-k.y*13.,v*2.6-uTime*1.7))*.38; }
void main(){ float v=clamp(vV,0.,1.),l=clamp(vL,0.,1.); float h0=hz(vK,v),hu=hz(vK+vec2(.03,.03),v),hv=hz(vK,v+.05); float d=(.95-v)*1.15+.95*(h0-.46)*(.35+v)-smoothstep(.34,1.,l)*1.6*(.25+.75*vn(vK*4.+v*5.))-1.1*smoothstep(6.5,2.6,distance(vW,cameraPosition)); // mép trên rách thành sợi rồi thành giọt
  if(d<0.||l<=.001||length(vW.xz)>30.8) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; N=normalize(N-normalize(vU)*(hu-h0)*7.5+vec3(0.,1.,0.)*(h0-hv)*2.6);
  vec3 c=vec3(.0065,.0075,.012); float fr=1.-clamp(dot(N,V),0.,1.); c+=soi(reflect(-V,N),.10)*(.030+.26*fr*fr*fr); c+=uKeyC*pow(max(dot(N,normalize(uL+V)),0.),110.)*.75; float thin=smoothstep(.16,.0,d); c+=(uFoe>.5?PINK*.10:vec3(.05,.055,.075))*thin; // chỗ mỏng ánh sáng lọt qua
  c+=(uFoe>.5?PINK*1.1:vec3(1.5,.10,.035))*exp(-v*7.)*exp(-l*3.)*.6; gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;

// ---------- Nét bút trên sân ----------
const NET_V = `uniform vec2 uR; varying vec2 vP; varying vec3 vW; void main(){ vP=vec2(position.x*2.,position.z); vec4 w=modelMatrix*vec4(position.x*uR.x,position.y,position.z*uR.y,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const NET_F = HEAD + /* glsl */`uniform sampler2D tV; uniform vec2 uR; uniform float uSon; varying vec2 vP; varying vec3 vW;
void main(){ if(length(vW.xz)>30.2) discard; float x=vP.x,y=vP.y,rg=vn(vec2(y*uR.y*.8,uSeed)),rg2=vn(vec2(y*uR.y*3.1,uSeed+5.)); x+=(rg-.5)*.16; float ends=smoothstep(0.,.02+.05*rg2,y)*smoothstep(1.,.80-.12*rg2,y+.25*abs(x)*abs(x)); float v=.24+.66*(1.-abs(x)); if(abs(x)>1.) discard; vec2 q=vec2(y*uR.y/11.+uSeed,(clamp(v,.03,.93))/5.); vec4 d=textureGrad(tV,q,dFdx(vP.yx)*vec2(uR.y/11.,.13),dFdy(vP.yx)*vec2(uR.y/11.,.13));
  float on=smoothstep(uQ,uQ-.03,y+.02*(rg2-.5)); float dryN=vn(vec2(y*uR.y*1.4+uSeed,x*26.)),al=max(d.a,smoothstep(.62,.30,abs(x)+.25*(rg-.5))*smoothstep(.10,.32,dryN+.35*(1.-abs(x))))*ends*on*uFade; if(al<.01) discard;
  vec3 V=normalize(cameraPosition-vW),N=normalize(vec3((d.x-.5)*1.4,1.,(d.y-.5)*1.4)); vec3 c; if(uSon>.5){ c=(uFoe>.5?PINK*.95:vec3(1.05,.085,.030))*(.6+.6*d.b); al*=.80; } else { c=vec3(.0075,.0085,.013); float wet=smoothstep(1.2,.0,uT); c+=soi(reflect(-V,N),.12)*(.04+.34*pow(1.-clamp(dot(N,V),0.,1.),4.))*(.35+.65*wet)*d.b; c+=uKeyC*pow(max(dot(N,normalize(uL+V)),0.),70.)*.8*wet; c+=(uFoe>.5?PINK:vec3(1.4,.10,.035))*smoothstep(.72,.98,abs(x)+.2*(rg-.5))*exp(-uT*1.6)*.8; }
  gl_FragColor=vec4(c*al,al); }`;

// ---------- Thân rồng: ống có vảy uốn theo đường đầu rồng đã bay, bờm lửa dọc sống lưng ----------
const THAN = (() => { const p = [], t = [], m = [], idx = []; const sew = (nu, nv, k) => { const o = p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(i / nu, j / nv, 0); t.push(i / nu, j / nv); m.push(k); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } }; sew(12, 170, 0); sew(4, 240, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(m, 1)); g.setIndex(idx); return g; })();
const THAN_V = NOISE + /* glsl */`uniform float uTime,uT,uN; uniform vec3 uPath[${BENDS}]; attribute float aM; varying vec3 vW,vN,vU,vS; varying vec2 vT; varying float vM,vX;
vec3 way(float s){ float x=clamp(s,0.,1.)*(uN-1.); int i=int(min(floor(x),uN-2.)),e=int(uN)-1; float f=x-float(i); vec3 a=uPath[max(i-1,0)],b=uPath[i],c=uPath[i+1],d=uPath[min(i+2,e)]; vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f); float k=.16*smoothstep(0.,2.,x)*smoothstep(uN-1.,uN-4.,x); return p+vec3(sin(x*1.5-uT*7.),1.5*sin(x*1.15-uT*6.+1.),cos(x*1.7-uT*7.))*k; }
void main(){ float s=position.y,x=s*(uN-1.); vT=uv; vM=aM; vX=x; vec3 c=way(s),T=normalize(way(s+.006)-way(s-.006)+vec3(1e-5,0.,0.)),B=normalize(cross(vec3(0.,1.,0.),T)+vec3(0.,0.,1e-5)),N=cross(T,B),p,n; float w=.44*smoothstep(-.3,7.,x)*(1.-.24*smoothstep(uN-5.,uN-1.,x))+.02;
  if(aM>.5){ float j=fract(x*1.35),h=.20+.62*pow(1.-j,1.3)*smoothstep(0.,6.,x); p=c+N*(w*.80+position.x*h)-T*position.x*(.30+.16*sin(uTime*9.+x*2.))+B*sin(uTime*8.+x*1.7+position.x*2.)*.10*position.x; n=B; } else { float a=position.x*6.2832; n=N*cos(a)+B*sin(a); p=c+n*w*vec3(1.); vU=mat3(modelMatrix)*(-N*sin(a)+B*cos(a)); }
  vS=mat3(modelMatrix)*T; vN=mat3(modelMatrix)*n; vec4 w4=modelMatrix*vec4(p,1.); vW=w4.xyz; gl_Position=projectionMatrix*viewMatrix*w4; }`;
const THAN_F = HEAD + /* glsl */`uniform sampler2D tV; uniform float uEye; varying vec3 vW,vN,vU,vS; varying vec2 vT; varying float vM,vX;
void main(){ if(tan1(gl_FragCoord.xy)>smoothstep(1.,3.2,distance(vW,cameraPosition))) discard; float n1=fbm3(vec2(vX*2.1,vT.x*5.)+uSeed),left=uFade-n1*1.1; if(left<0.) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN),c; if(dot(N,V)<0.) N=-N; float gr=vn(vW.xy*31.+vW.z*17.);
  if(vM>.5){ float st=.5+.5*sin(vT.x*7.+vX*17.+2.*n1),e=vT.x; if(e>.985-.5*vn(vec2(vX*9.,3.))*smoothstep(.4,1.,e)) discard; vec3 b=mix(vec3(.36,.018,.010),vec3(.98,.075,.028),st*.6+.4*n1); b=mix(b,vec3(1.05,.55,.14),smoothstep(.55,.98,e+.15*st)); c=shine(b,.6,0.,1.,N,V,1.,.4); c=mix(c,vec3(.010,.011,.016),smoothstep(.22,.02,e)*.85); }
  else { vec3 d=texture2D(tV,vec2(vT.x+.5,vX*1.35*.5)).rgb; N=normalize(N+normalize(vU)*(d.x-.5)*1.5+normalize(vS)*(d.y-.5)*1.5); float nl=dot(N,uL)*.5+.5+.16*(gr-.5),dk=d.b,w1=smoothstep(.62,.40,nl),fr=pow(1.-clamp(dot(N,V),0.,1.),2.8); vec3 pap=vec3(.86,.78,.63)*(uSkyC*.36+uKeyC*.24); pap*=mix(1.,.45,w1); vec3 ink=vec3(.009,.010,.015)+vec3(.085,.095,.12)*smoothstep(.55,.95,nl)*(.5+gr)+uKeyC*.14*pow(max(dot(N,normalize(uL+V)),0.),30.); c=mix(pap,ink,dk); c+=(uFoe>.5?PINK*.95:vec3(.95,.86,.70)*.7)*fr*mix(.2+uFoe*.6,1.,dk);
    float gap=1.-smoothstep(.25,.80,d.b); c=mix(c,fire(.55+.5*gr),uEye*gap*.9); }
  c=mix(c,fire(.55+.55*n1),uEye*uEye*smoothstep(.62,.30,n1+.25*sin(vX*2.+uTime*30.))); c=mix(vec3(.010,.011,.016),c,smoothstep(0.,.10,left+step(1.,uFade))); gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;

export function createMuc(P, T) {
  const art = T.art(), { temp, set, emit, ring, KIND } = T, { INK, EMBER, FLICK, FOAM } = KIND, { puff, blast, rubble, slabs, scar, loe, thu, cut } = art, WHITE = [1.3, 1.2, 1.05], CUTE = [2.3, 0.75, 1.3], RED = [2.6, 0.5, 0.12];
  const blot = (p, r, life, foe, k = 0) => { if ((p.y ?? 0) > 0.6) return; const m = mesh(QUAD, VUNG_V, VUNG_F, PRE, { tN: { value: art.A.tex.nen }, uR: { value: r }, uK: { value: k } }, 2); set(m, 'uFoe', foe ? 1 : 0); m.position.set(p.x, 0.053, p.z); m.rotation.y = rnd(6.3); return temp(m, life, (_, q) => { set(m, 'uT', q * life); set(m, 'uQ', q); set(m, 'uFade', 1 - ease((q - 0.55) / 0.45)); }); };
  // Vành mực bắn: cùng tham số với tường mực cũ
  const crown = (p, r, h, life, foe, { yaw, delay = 0 } = {}) => { for (const s of yaw === undefined ? [1] : [1, -1]) { const m = mesh(VANH, VANH_V, VANH_F, { side: THREE.DoubleSide }, { uR: { value: r }, uH: { value: h * (foe ? 0.62 : 1) }, uLine: { value: yaw === undefined ? 0 : 1 } }, 0); set(m, 'uFoe', foe ? 1 : 0); m.position.set(p.x, p.y ?? 0, p.z); m.rotation.y = yaw ?? 0; m.scale.x = s; temp(m, life, (_, k) => set(m, 'uQ', k), { delay }); } };
  const net = (p, dx, dz, len, w, foe, son = 0) => { const m = mesh(STRIP, NET_V, NET_F, PRE, { tV: { value: art.A.tex.dai }, uR: { value: new THREE.Vector2(w, len) }, uSon: { value: son } }, 2); set(m, 'uFoe', foe ? 1 : 0); set(m, 'uQ', 1.1); m.position.set(p.x, son ? 0.075 : 0.062, p.z); m.rotation.y = Math.atan2(dx, dz); return m; };
  const drops = (n, at, v, pow = 1, o = {}) => emit(n, INK, { at, box: 0.5, v, speed: [1, 6 * pow], life: [0.4, 1], size: [0.07, 0.26 + 0.08 * pow], g: 14, ...o }), cloud = (n, at, o = {}) => puff(n, MUC, { at, box: 0.5, speed: [0.5, 2.5], life: [0.5, 1.1], size: [0.7, 1.4], grow: 1.3, hot: 0, ...o });
  const serpent = ({ foe }) => { const m = mesh(THAN, THAN_V, THAN_F, { side: THREE.DoubleSide }, { uPath: { value: Array.from({ length: BENDS }, () => V()) }, uN: { value: 2 }, uEye: { value: 0 }, tV: { value: P.vay } }, 0); set(m, 'uFoe', foe ? 1 : 0); return m; };
  const zone = {
    // Nét bút sắp chém: một nét son mảnh quệt sẵn trên sân, đậm và nở dần tới lúc chém
    stroke: (q, foe) => { const g = new THREE.Group(), w = q.delay / TICK, m = net({ x: -q.sx * q.l, z: -q.sz * q.l }, q.sx, q.sz, q.l * 2, q.r * 2, foe, 1); g.add(m); return { g, up: (t) => { const k = clamp(t / w); m.material.uniforms.uR.value.x = q.r * 2.2 * (0.30 + 0.70 * k); set(m, 'uFade', (foe ? 0.95 : 0.7) * (0.45 + 0.55 * k)); m.visible = t < w; } }; },
  };
  return {
    zone, models: { tiger: (o) => thu(P, 'tiger', o), crane: (o) => thu(P, 'crane', o), head: (o) => thu(P, 'head', o), serpent, wall: (p, r, h, life, foe, o) => crown(p, r, h, life * 1.15, foe, o), mark: (k, r, p, life, foe) => blot(p, r, life * 1.2, foe, k === 6 ? 1 : 0) },
    warm: () => [serpent({}), thu(P, 'tiger'), mesh(QUAD, VUNG_V, VUNG_F, PRE, { tN: { value: art.A.tex.nen }, uR: { value: 1 }, uK: { value: 0 } }, 2), mesh(VANH, VANH_V, VANH_F, { side: THREE.DoubleSide }, { uR: { value: 1 }, uH: { value: 1 }, uLine: { value: 0 } })],
    // Đang gồng Nhất Bút: nét son chạy theo tâm ngắm cho tới lúc khoá hướng
    wind({ f, a, key, foe, W, put, dt }) { if (key !== 'hoaf' || !a.a || !a.b) return false; const K = KITS.hoa.f, q = across(f, a.a, a.b), k = clamp(a.t / RULES.ult.wind), L = K.long * (0.3 + 0.7 * k), o = W ?? put(net({ x: 0, z: 0 }, 0, 1, 1, 1, foe, 1)); o.material.uniforms.uR.value.set(K.half * 0.9, L * 2); o.rotation.y = Math.atan2(q.sx, q.sz); o.position.set(q.x - q.sx * L, 0.075, q.z - q.sz * L); set(o, 'uFade', (foe ? 0.85 : 0.6) * (0.4 + 0.6 * k)); if (dt > 0) emit(4, INK, { at: [f.x, f.y + 1.3, f.z], inward: 2.6, life: [0.2, 0.4], size: [0.06, 0.2] }); return true; },
    on(e, m, foe, now, lean) {
      const f = m.f[e.by], yaw = f.yaw + PI, dx = S(yaw), dz = C(yaw), q = { x: e.x, y: 0, z: e.z };
      if (e.t === 'slash') { const s = e.n === 3 ? 0 : e.n === 1 ? 1 : -1; drops(10, [e.x + dx * 2, e.y + 1.2, e.z + dz * 2], [dx * 5 - dz * 7 * s, 1.5, dz * 5 + dx * 7 * s], 1, { box: 0.3 }); if (e.n === 3 && e.y < 0.4) { const p = { x: e.x + dx * 2.5, y: 0, z: e.z + dz * 2.5 }; crown(p, 1.5, 1.5, 0.55, foe); blot(p, 1.7, 2.6, foe); } return false; }
      if (e.t === 'fire' && e.key === 'x') { cloud(9, [e.x, e.y + 1, e.z], { foe }); drops(26, [e.x, e.y + 1, e.z], [0, 2, 0], 1); blot(q, 1.8, 2.4, foe, 1); return true; }
      if (e.t === 'fire' && e.key === 'c') { cloud(5, [e.x, e.y + 0.8, e.z], { foe }); blot(q, 1.6, 2.2, foe, 1); return false; }
      if (e.t === 'dash') { cloud(5, [e.x, e.y + 0.8, e.z], { size: [0.5, 1], life: [0.3, 0.6], foe }); return true; }
      if (e.t !== 'land') return false;
      if (e.kind === 'ink') { // điểm mắt: mực nổ dọc cả thân rồng
        const s = m.shots.find((z) => z.kind === 'dragon' && z.by === e.by), L = s?.p ?? [e.x, e.y, e.z], n = L.length / 3, hop = Math.max(3, Math.ceil(n / 7)); lean[e.by] = 1.4;
        for (let i = 0, j = 0; i < n; i += hop, j++) { const a = { x: L[i * 3], y: L[i * 3 + 1], z: L[i * 3 + 2] }, w = { x: a.x, y: 0, z: a.z }; if (Math.hypot(a.x - f.x, a.z - f.z) < 2.6) continue; loe(a.x, a.y, a.z, 3, foe ? CUTE : RED, 0.2); crown(w, e.r * 1.2, 3.2, 0.8, foe); blot(w, e.r * 1.05, 3.2, foe, j % 2); puff(1, MUC, { at: [a.x, 0, a.z], box: 0, speed: 0, life: 0.95, size: e.r * 1.6, grow: 0.15, sheet: 'no', spin: 0, foe, hot: 0, raw: true }); cloud(3, [a.x, a.y, a.z], { speed: [2, 5], foe }); drops(22, [a.x, a.y, a.z], [0, 5, 0], 1.5, { box: 0.8 }); emit(9, EMBER, { at: [a.x, a.y, a.z], box: 0.6, speed: [2, 9], life: [0.25, 0.6], size: [0.05, 0.15], g: 3 }); if (j % 3 === 0) { ring(a.x, a.z, 1.4); scar('hoa', w, 2.4, 3.2, { foe }); } } return true; }
      if (e.kind === 'stroke') { // một nét chém đôi sân: nét mực lớn quệt chạy, hai bờ mực dựng lên, lưỡi mực nối nhau
        const s = m.zones.find((z) => z.kind === 'stroke' && z.by === e.by), X = s?.sx ?? 0, Z = s?.sz ?? 1, l = s?.l ?? 12, half = KITS.hoa.f.half, a0 = { x: e.x - X * l, y: 0, z: e.z - Z * l }; lean[e.by] = 1.3; const n = net(a0, X, Z, l * 2, half * 2.3, foe); temp(n, 3.8, (_, k) => { set(n, 'uQ', Math.min(1.1, k * 3.8 * 7)); set(n, 'uT', k * 3.8); set(n, 'uFade', 1 - ease((k - 0.55) / 0.45)); }); crown(a0, l * 2, 4.6, 1.15, foe, { yaw: Math.atan2(X, Z) });
        for (let i = 0, d = -l; d <= l; i++, d += l / 4) { const a = { x: e.x + X * d, y: 0, z: e.z + Z * d }; if (Math.hypot(a.x, a.z) > RULES.radius + 1) continue; cut('hoa', foe, a, Math.atan2(X, Z), { r: 4.8, tilt: PI / 2 + (i % 2 ? 0.25 : -0.25), geo: 'wide', y: 1.8, life: 0.6, sweep: 0.28, delay: i * 0.02, echo: false }); drops(16, [a.x, 1, a.z], [X * 10, 4, Z * 10], 1.4, { box: 1.6 }); cloud(1.6, [a.x, 1.2, a.z], { v: [X * 6, 1, Z * 6], box: 1.4, foe }); } scar('hoa', q, 3.6, 3, { foe }); ring(e.x, e.z, 1.2); return true; }
      if (e.kind === 'crane') { lean[e.by] = -0.3; loe(e.x, 0.9, e.z, 1.7, foe ? CUTE : [0.8, 0.72, 0.6], 0.14); crown(q, e.r, 2.5, 0.75, foe); blot(q, e.r * 0.95, 3, foe, 1); blast(q, e.r * 0.8, MUC, { foe, ringN: 7, hot: 0 }); cut('hoa', foe, e, yaw, { r: e.r + 0.7, tilt: -0.2, flip: -1, geo: 'ring', y: 0.9, life: 0.5, sweep: 0.36 }); drops(46, [e.x, 0.3, e.z], [0, 7, 0], 1.4, { box: 0.8, up: true }); emit(30, FOAM, { at: [e.x, 1.4, e.z], box: 0.8, v: [0, 3, 0], speed: [1, 5], life: [0.6, 1.3], size: [0.08, 0.22], g: 3 }); slabs(q, e.r * 0.7, { n: 7 }); rubble(10, q, 1); ring(e.x, e.z, 1.1); return true; }
      if (e.kind === 'doll') { lean[e.by] = -0.5; loe(e.x, 1.2, e.z, 1.8, foe ? CUTE : [0.8, 0.72, 0.6], 0.14); crown(q, e.r, 3.1, 0.8, foe); blot(q, e.r * 1.05, 3.4, foe); blast(q, e.r * 0.95, MUC, { foe, ringN: 10, hot: 0 }); cloud(8, [e.x, 1.4, e.z], { speed: [2, 6], foe }); drops(70, [e.x, 1.1, e.z], [0, 4, 0], 1.7, { box: 0.4 }); ring(e.x, e.z, 0.9); return true; }
      return false;
    },
  };
}
