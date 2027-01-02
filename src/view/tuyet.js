// Chiêu của bộ Bạch Hồ: một hình xuyên suốt là bông tuyết pha lê sáu cánh. Nhát chém là lưỡi băng răng nhũ, trúng ai thì bông tuyết nở ngay trên người rồi vỡ, đòn nặng kết băng cả mặt sân và đâm gai. suong.js vẫn lo chỗ đứng và nhịp
import * as THREE from 'three';
import { C, FACE, HEAD, PI, PRE, S, STEAM, V, clamp, ease, mesh, rnd } from './chung.js';
import { CUT_GEO, crescent } from './slash.js';
import { createSuong } from './suong.js';
import { duoi as duoiGoc } from './hon.js';
import { den, van } from './luc.js';
import { anTron, hang, moc, vong } from './moc.js';
import { khac } from './nhuom.js';
import { LITE } from './prefs.js';

// ---------- Gai băng ----------
// Lăng trụ sáu cạnh vát nhọn lệch, cao 1, chân rộng 1. aT: x dọc thân, y cạnh số mấy
const GAI = (() => { const p = [], t = [], v = (r, y, i, l = 0) => { const a = i / 6 * 2 * PI; return [S(a) * r + l, y, C(a) * r]; }, tri = (a, b, c, k) => { for (const q of [a, b, c]) { p.push(...q); t.push(q[1], k); } }, L = [[0.86, 0, 0], [1, 0.34, 0.02], [0.72, 0.70, 0.08]], D = [0.20, 1, 0];
  for (let i = 0; i < 6; i++) { const j = i + 1; for (let k = 0; k < 2; k++) { const [r, y, l] = L[k], [s, z, m] = L[k + 1], a = v(r, y, i, l), b = v(r, y, j, l), c = v(s, z, i, m), d = v(s, z, j, m); tri(a, b, c, i); tri(b, d, c, i); } const [s, z, m] = L[2]; tri(v(s, z, i, m), v(s, z, j, m), D, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 2)); return g; })();
const GA_V = 'attribute vec2 aT; varying vec3 vW,vP; varying vec2 vT; varying float vI; void main(){ vT=aT; vP=position; mat4 m=modelMatrix; vI=0.;\n#ifdef USE_INSTANCING\nm=m*instanceMatrix; vI=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);\n#endif\nvec4 w=m*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
// Băng: lõi sẫm xanh, mặt vát hắt trời, vệt nứt trắng bên trong nhìn lệch theo góc mắt, đầu nhọn phủ tuyết
export const MAU_BANG = /* glsl */`vec3 mauBang(vec3 P,vec3 W,vec3 N,vec3 V,float cao,float ruc){ float nv=max(dot(N,V),0.),fr=pow(1.-nv,2.2); vec3 q=P*vec3(2.2,3.6,2.2)-V*.45; float n=vn(q.xy*2.+q.z*3.1),m=vn(q.zy*4.3+q.x*2.),nut=smoothstep(.06,.0,abs(n-.5))*.8+smoothstep(.04,.0,abs(m-.5))*.45; vec3 c=mix(vec3(.018,.085,.26),vec3(.16,.52,.95),.18+.55*n*cao+.3*fr); c=shine(c,.10,.10,.95,N,V,1.,.5)*.85+c*.30; c+=vec3(.65,.90,1.1)*nut*(.16+.5*ruc); c=mix(c,vec3(.80,.90,1.)*(uSkyC*.45+uKeyC*.20*max(dot(N,uL),0.)+.20),smoothstep(.35,.75,N.y+.25*(m-.5))*.75); return c+vec3(.20,.62,1.25)*(fr*.45+ruc*(.25+.5*nut)); }
`;
const GA_F = HEAD + MAU_BANG + /* glsl */`uniform float uGan; varying vec3 vW,vP; varying vec2 vT; varying float vI; void main(){ if(vW.y<.01-uGan||tan1(gl_FragCoord.xy)>smoothstep(1.,3.,distance(vW,cameraPosition)+uGan)) discard; float n=fbm3(vW.xz*3.+vW.y*2.7+vI*9.),left=uFade-n*.92; if(left<0.) discard; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 c=mauBang(vP+vI*7.,vW,N,V,vT.x,uQ); if(uFoe>.5) c=mix(c,PINK*(.30+.9*dot(c,vec3(.35))),.62); c=mix(uFoe>.5?PINK:vec3(.7,1.5,2.2),c,smoothstep(0.,.09,left+step(1.,uFade))); gl_FragColor=vec4(c*(1.-.25*uDark),1.); }`;
export const khoiBang = (geo, foe) => { const m = mesh(geo, GA_V, GA_F, { side: THREE.DoubleSide }, { uGan: { value: 0 } }, 0); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };
export const gaiGeo = GAI;
const nhieuGai = (n, foe = false) => { const m = new THREE.InstancedMesh(GAI, khoiBang(GAI, foe).material, n); m.frustumCulled = false; m.userData.nguyen = true; return m; };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), tru = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3(), o3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler();
const buiGai = (_, n) => { const m = nhieuGai(n); m.dat = (i, x, y, z, dx, dz, r, h) => { q5.setFromAxisAngle(tru, i * 2.4); q4.setFromUnitVectors(tru, d3.set(dx, 1, dz).normalize()).multiply(q5); m.setMatrixAt(i, m4.compose(o3.set(x, y, z), q4, s3.set(r * 1.7, Math.max(0.001, h), r * 1.7))); m.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) m.dat(i, 0, -50, 0, 0, 0, 0.001, 0.001); return m; };

// ---------- Bông tuyết kết trên sân ----------
// Sáu nhánh mọc dần từ giữa ra, nhánh con toè ở hai bên; quanh đó là sương giá
export const BONG = 'float bong(vec2 p,float moc){ float a=atan(p.y,p.x),r=length(p); a=abs(mod(a+.5236,1.0472)-.5236); vec2 q=r*vec2(cos(a),sin(a)); float d=q.x<moc?q.y-.014*(1.3-q.x):9.; for(int i=0;i<6;i++){ float c=.16+.135*float(i),l=(.30-.20*abs(float(i)/5.-.45))*smoothstep(c,c+.16,moc); vec2 e=q-vec2(c,0.); float u=dot(e,vec2(.5,.866)),v=abs(dot(e,vec2(.866,-.5))); if(u>-.01&&u<l) d=min(d,v-.011*(1.2-u/max(l,.01))); float u2=u-l*.55,w=abs(u2); if(u2>0.&&u<l) d=min(d,max(abs(v-u2*.9)-.007,0.)+.0); } d=min(d,abs(q.x-min(.13,moc))-.010); return d; }\n';
const BO_V = 'varying vec2 vP; varying vec3 vW; void main(){ vP=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', SAN = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
const BO_F = HEAD + BONG + /* glsl */`uniform float uNen; varying vec2 vP; varying vec3 vW; void main(){ if(length(vW.xz)>30.2) discard; float r=length(vP); if(r>1.) discard; float n=fbm3(vW.xz*1.6+uSeed),d=bong(vP*1.03,uQ),w=fwidth(d)+.004,l=smoothstep(w,-w,d),g=exp(-max(d,0.)*26.)*step(r,uQ+.1); float gia=smoothstep(uQ,uQ-.35,r+.35*(n-.5))*smoothstep(1.,.55,r); float van=smoothstep(.10,.0,abs(fract(n*7.+r*3.)-.5)),bang=uNen*smoothstep(uQ+.02,uQ-.05,r+.10*(n-.5))*smoothstep(1.,.90,r); float noi=exp(-max(uT-.0,0.)*3.); vec3 J=uFoe>.5?PINK:vec3(.30,.95,1.9),T=uFoe>.5?vec3(1.,.72,.86):vec3(.78,.92,1.05); vec3 ho=mix(vec3(.010,.035,.15),vec3(.05,.20,.50),clamp(.55*n+.5*van*n+.25*r,0.,1.)); if(uFoe>.5) ho=mix(ho,PINK*.25,.6); vec3 V=normalize(cameraPosition-vW); ho+=uSkyC*.30*pow(1.-max(V.y,0.),3.)+vec3(.55,.80,1.)*smoothstep(.05,.0,abs(n-.5))*.22; vec3 c=ho*bang*(1.-l)*.88+mix(J*.9,T,.45+.4*noi)*l*(.75+.35*noi)+J*g*(.10+.28*noi)+vec3(.10,.24,.46)*gia*(.30+.5*van)+J*smoothstep(.06,.0,abs(r-uQ))*(1.-uT)*.35*step(uQ,.99); float gan=smoothstep(1.,3.,distance(vW,cameraPosition)),a=max(max(l*.95,bang*.88),max(g*.35,gia*(.44+.22*van))); gl_FragColor=vec4(c,a)*uFade*gan; }`;
const matBong = (foe) => { const m = mesh(SAN, BO_V, BO_F, PRE, { uNen: { value: 0 } }, 1); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };

// ---------- Lưỡi băng ----------
// Nhát chém: mép trắng sắc, lưng mọc một hàng răng nhũ băng dài ngắn không đều, mỗi răng hai mặt vát một sáng một tối. Xong nhát thì vỡ dần từng răng
const LU_V = 'varying vec2 vT; varying vec3 vW; varying float vF; void main(){ vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vF=smoothstep(.5,2.6,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }';
const LU_F = HEAD + /* glsl */`uniform float uRang; varying vec2 vT; varying vec3 vW; varying float vF; void main(){
  float u=vT.x,day=1.-vT.y,age=uQ*1.18-u; if(age<0.||uFade<=0.) discard; float x=u*uRang,i=floor(x),f=fract(x)-.5,h=h21(vec2(i,uSeed)),dau=smoothstep(0.,.20,u)*smoothstep(1.,.80,u)*smoothstep(0.,.10,age);
  float L=mix(.45,1.,h)*(.25+.75*dau)*mix(.72,1.,uFade),t=day/L,s=min(1.-t,1.-abs(f)*2.-max(t-.30,0.)/.70)*dau; if(t<.30) s=min(1.,dau*3.)*(.5+.5*min(1.,(.30-t)*6.)+abs(f)*.0); if(s<=0.) discard;
  float vo=1.-uFade-.55*h; if(vo>.30) discard; float m=vn(vec2(u*26.+uSeed,day*9.)),mat=f>0.?1.:.0,ria=exp(-day*26.),song=exp(-abs(f)*22.)*smoothstep(1.,.2,t),nut=smoothstep(.05,.0,abs(vn(vec2(x*1.7+uSeed,day*7.))-.5));
  vec3 c=mix(vec3(.010,.045,.22),vec3(.07,.34,.95),clamp(mat*.55+.5*m-.15+.35*(1.-t),0.,1.)); c+=vec3(.25,.85,1.55)*(song*.75+nut*.35+.9*exp(-abs(t-.30)*16.)*.5)+vec3(1.25,1.45,1.6)*ria*1.25; c=mix(c,vec3(1.7,2.,2.2),smoothstep(.045,.02,day)); c=mix(c,vec3(.006,.022,.11),smoothstep(.16,.05,s)*step(.30,t)*.85);
  if(uFoe>.5) c=mix(c,PINK*(.25+.9*dot(c,vec3(.33))),.62); c+=vec3(.30,.50,.65)*smoothstep(.06,.30,vo); float a=smoothstep(0.,.05,s)*.96; gl_FragColor=vec4(c*a*(1.-.2*uDark),a)*vF; }`;
// Khum ngược với lưỡi thường: răng rủ xuống như nhũ băng dưới mái, nhìn từ sau lưng và hơi cao thì thấy trọn mặt răng
const LU_GEO = { arc: crescent(3.1, 0.7, -0.6), wide: crescent(3.8, 0.7, -0.5), ring: crescent(6.1, 0.5, -0.6, true), fly: crescent(2.9, 0.8, -0.3) };
const RANG = { arc: 15, wide: 19, ring: 30, fly: 13 };
const luoi = (geo, foe) => { const m = mesh(LU_GEO[geo] ?? CUT_GEO[geo] ?? geo, LU_V, LU_F, PRE, { uRang: { value: RANG[geo] ?? 15 } }, 6); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };

// ---------- Bông tuyết pha lê ----------
// Dựng giữa không trung, luôn quay mặt về máy quay. uMoc: mọc từ tâm ra, uQ: vỡ thành sáu cánh bay ra rồi tan
const PL_V = 'uniform float uA,uGan; varying vec2 vP; varying float vF; void main(){ vP=position.xy*1.12; vec3 o=modelMatrix[3].xyz; float s=length(modelMatrix[0].xyz),n=sin(uA),k=cos(uA); vec4 p=viewMatrix*vec4(o,1.); p.xy+=vec2(k*position.x-n*position.y,n*position.x+k*position.y)*s*1.12; p.z+=uGan; vF=smoothstep(.8,2.6,-p.z); gl_Position=projectionMatrix*p; }';
const PL_F = HEAD + BONG + /* glsl */`uniform float uMoc; varying vec2 vP; varying float vF; void main(){
  float a=atan(vP.y,vP.x),g=floor(a/1.0472+.5)*1.0472; vec2 h=vec2(cos(g),sin(g)),p=vP-h*uQ*uQ*.55; if(uQ>.01&&dot(p,h)<.0) discard; float r=length(p); if(r>1.02) discard;
  float d=bong(p,uMoc)-.020,w=fwidth(d)+.003,tam=(max(abs(p.x)*.866+abs(p.y)*.5,abs(p.y))-.15*min(1.,uMoc*3.)); d=min(d,tam); float n=vn(p*6.+uSeed); if(n<uQ*1.25-.25) discard;
  float ngoai=smoothstep(w,-w,d-.018),trong=smoothstep(w,-w,d); vec2 e=vec2(dFdx(d),dFdy(d)); float s=dot(e/max(length(e),1e-5),vec2(-.5,.86))*.5+.5,sau=smoothstep(0.,-.05,d);
  vec3 c=mix(vec3(.05,.30,.95),vec3(.45,1.05,1.65),s); c=mix(c,vec3(1.35,1.6,1.8),sau*(.35+.5*s)+.35*smoothstep(.25,.0,r)); c=mix(vec3(.008,.035,.17),c,trong); if(uFoe>.5) c=mix(c,PINK*(.25+.9*dot(c,vec3(.33))),.62);
  c+=vec3(.9,1.2,1.4)*exp(-abs(r-uMoc)*22.)*trong*step(uMoc,.99); float q=exp(-max(d,0.)*8.)*smoothstep(1.,.55,r)*(1.-uQ); vec3 kinh=uFoe>.5?PINK*.22:vec3(.02,.12,.42); gl_FragColor=vec4(mix(kinh*q*.55,c,ngoai)*(1.-.2*uDark),max(ngoai,q*.42))*uFade*vF; }`;
const phaLe = (r, foe) => { const m = mesh(FACE, PL_V, PL_F, PRE, { uA: { value: 0 }, uMoc: { value: 1 }, uGan: { value: 0.6 } }, 8); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.scale.setScalar(r); m.userData.nguyen = true; m.set = (k, v) => { if (m.material.uniforms[k]) m.material.uniforms[k].value = v; return m; }; return m; };

export function createTuyet(P, A, T) {
  const art0 = T.art(), { temp, set, emit, KIND } = T, { STAR } = KIND, LANH = [0.28, 0.85, 1.75], sang = (foe, k = 1) => (foe ? [2.3, 0.75, 1.3] : LANH).map((c) => c * k), TRANG = V(0.86, 0.92, 1.0);
  // Đuôi quất: lông trắng, ngọn là lửa băng thay cho ngọn mực
  const duoi = (...q) => khac(duoiGoc(...q), ['c=mix(c,vec3(.018,.016,.032),k);', 'c*=1.25; c=mix(c,mix(vec3(.05,.38,1.05),vec3(.75,1.5,2.0),clamp((u-.72)*3.5+.5*(t2-.5),0.,1.)),k);']);
  // Cáo tuyết: lông trắng ngả xanh ở chỗ khuất, chóp lông và viền sáng lửa băng
  const thu = (p, k, o) => (k === 'bach' ? khac(art0.thu(p, k, o), ['gl_FragColor=', `{ float L=clamp(dot(c,vec3(.34,.40,.26)),0.,1.6),x=smoothstep(.10,.35,c.b-c.r); c=mix(mix(vec3(.32,.42,.64),vec3(.70,.80,.97),smoothstep(.0,.18,L)),vec3(1.,1.06,1.14),smoothstep(.18,.7,L)); c=mix(c,vec3(.25,.85,1.7),x*.75); if(uFoe>.5) c=mix(c,vec3(1.75,.30,.78),.35); }\ngl_FragColor=`]) : art0.thu(p, k, o));
  // Bông tuyết nở ngay sau lưng người trúng đòn, để không che mất họ: bung ra trong chớp mắt, đứng lại một nhịp cho mắt kịp nhìn, rồi vỡ làm sáu
  const no = (at, r, foe, a = rnd(6.3), life = 0.5, delay = 0) => { const m = phaLe(r, foe).set('uGan', -1.1); m.position.set(...at); const quay = rnd(-0.5, 0.5); return temp(m, life, (_, k) => { const e = 1 - (1 - clamp(k / 0.22)) ** 3; m.scale.setScalar(r * (0.55 + 0.45 * e + 0.12 * k)); m.set('uMoc', 0.25 + 0.77 * e); m.set('uA', a + quay * k); m.set('uQ', clamp((k - 0.52) / 0.48)); m.set('uFade', 1 - ease((k - 0.8) / 0.2)); }, { delay }); };
  const K = createSuong(P, T, { art: { thu }, duoi, lua: (r, foe) => phaLe(r * 0.62, foe).set('uA', rnd(6.3)), rake: (at, r, foe, a, life = 0.3, delay = 0) => { if (life === 0.42) return; no(at, r * 0.9, foe, a, life + 0.16, delay); }, nut: [0.25, 0.85, 1.9], loe: LANH, mist: V(0.62, 0.72, 0.88) });
  const AN = anTron(T, A.tron, [[0.05, 0.22, 0.62], [0.95, 1.25, 1.6], [0.4, 1.2, 2.4]]), { an, quang } = AN;
  const tuyet = (n, at, o = {}) => { emit(n, STAR, { at, speed: [1, 5], life: [0.6, 1.4], size: [0.05, 0.14], g: 3, ...o }); }, bui = (n, at, o = {}) => art0.puff(n, STEAM, { at, tint: TRANG, box: 0.3, speed: [0.5, 3], life: [0.5, 1.1], size: [0.5, 1.2], grow: 1.5, ...o });
  // nen: mặt băng sẫm dưới bông, để nét trắng nổi cả trên sân giấy
  const bong = (foe, p, r, { life = 1.8, delay = 0, nhanh = 0.42, nen = 0 } = {}) => { if ((p.y ?? 0) > 0.6) return; const m = matBong(foe); set(m, 'uNen', nen); m.position.set(p.x, 0.060, p.z); m.scale.setScalar(r); m.rotation.y = rnd(6.3); return temp(m, life, (_, k) => { set(m, 'uQ', 1.02 * (1 - (1 - clamp(k * life / nhanh)) ** 2.2)); set(m, 'uT', k); set(m, 'uFade', 1 - ease((k - 0.55) / 0.45)); }, { delay }); };
  const gai = moc(T, buiGai, 'gai', (q) => { art0.rubble(2, q, 0.6, { size: [0.04, 0.12], tint: V(0.45, 0.68, 0.92) }); tuyet(3, [q.x, 0.5, q.z], { v: [0, 3, 0] }); });
  // Mảnh băng vỡ văng ra, lăn trên sân rồi tan
  const vo = (foe, at, n, { v = [0, 3, 0], out = [2, 7], cao = [1, 6], r = [0.05, 0.15], life = 1.1, g = 16 } = {}) => { n = Math.ceil(n * (LITE ? 0.6 : 1)); const m = nhieuGai(n, foe), L = Array.from({ length: n }, () => { const a = rnd(2 * PI), s = rnd(...out); return { v: [v[0] + S(a) * s, v[1] + rnd(...cao), v[2] + C(a) * s], r: rnd(...r), x: rnd(6.3), y: rnd(6.3), q: rnd(5, 14), h: rnd(1.6, 3.4) }; }); set(m, 'uQ', 0.9);
    return temp(m, life, (_, k) => { const t = k * life; L.forEach((q, i) => { const b = q.v[1], t1 = (b + Math.sqrt(Math.max(0, b * b + 2 * g * Math.max(0, at[1] - 0.06)))) / g, u = Math.min(t, t1); o3.set(at[0] + q.v[0] * u, Math.max(0.05, at[1] + b * u - g * 0.5 * u * u), at[2] + q.v[2] * u); q4.setFromEuler(e3.set(q.x + u * q.q, q.y + u * q.q * 0.6, t >= t1 ? PI / 2 : 0)); m.setMatrixAt(i, m4.compose(o3, q4, s3.set(q.r, q.r * q.h, q.r))); }); m.instanceMatrix.needsUpdate = true; set(m, 'uQ', 0.9 * (1 - k)); set(m, 'uFade', 1 - ease((k - 0.6) / 0.4)); }); };
  // Cáo tuyết chạy: từ p theo hướng d, chạy dai mét trong life giây rồi tan
  const cao = (foe, p, d, dai, life, k = 1, { delay = 0, nhay = 0 } = {}) => { const o = K.fox(foe), y0 = Math.atan2(d[0], d[1]); o.rotation.y = y0; const s = (foe ? 0.85 : 1.15) * k; return temp(o, life, (_, q) => { const e = q ** 0.85, h = nhay * 4 * q * (1 - q) + 0.16 * Math.abs(S(q * life * 15)); o.position.set(p.x + d[0] * dai * e, (p.y ?? 0) + h, p.z + d[1] * dai * e); o.rotation.x = nhay ? -0.6 * C(q * PI) : 0.10 * S(q * life * 30); o.scale.setScalar(s * (0.75 + 0.25 * ease(q / 0.2))); set(o, 'uT', q * life * 2.6); set(o, 'uFade', ease(q / 0.12) * (1 - ease((q - 0.68) / 0.32)) * 0.95); }, { delay }); };
  const zone = { ...K.zone, soul: (q, foe) => { const Z = K.zone.soul(q, foe); bong(foe, q, 1.5, { life: 3.2, nhanh: 0.7 }); return Z; } };
  const ban = (foe, p, r, o) => bong(foe, p, r, { nen: 1, ...o }); // mặt băng sẫm khắc bông tuyết trắng, dùng trong chiêu
  return { ...K, zone, an, quang, luoi, bong, gai, vo, cao, tuyet, bui_: bui, hang, vong, sang, sac: 3, khoi: V(0.80, 0.88, 0.98), bui: V(0.84, 0.90, 0.97), da: V(0.50, 0.68, 0.88), than: 0.25, nut: [0.25, 0.85, 1.9], loe: LANH,
    nhuom: 'if(c.b>c.r*1.15||(c.g>c.r*1.1&&c.b>c.r*.9)){ float L=max(c.b,c.g); vec3 j=mix(vec3(.05,.20,.72),vec3(.28,.90,1.65),smoothstep(.15,1.1,L))*(.20+.70*L)*min(1.,L*5.); c=mix(j,vec3(.66,1.05,1.40)*L*.72,smoothstep(1.3,2.3,L)); } return c;',
    warm: () => [...K.warm(), khoiBang(GAI, false), nhieuGai(1), matBong(false), luoi('arc', false), phaLe(1, false), AN.mau()],
    on(e, m, foe, now, lean, id) {
      const f = m.f[e.by], yaw = f ? f.yaw + PI : 0, dx = S(yaw), dz = C(yaw), p = { x: e.x, y: e.y ?? 0, z: e.z }, thap = p.y < 0.4, at = [e.x, p.y + 0.9, e.z], r0 = K.on(e, m, foe, now, lean, id);
      if (e.t === 'slash') { tuyet(5, [e.x + dx * 1.6, p.y + 1.1, e.z + dz * 1.6], { v: [dx * 5, 1, dz * 5] }); if (e.n === 3 && thap) { const q = { x: e.x + dx * 2, z: e.z + dz * 2 }; ban(foe, q, 2, { life: 1 }); gai(foe, hang({ x: e.x + dx * 1.1, z: e.z + dz * 1.1 }, dx, dz, 6, { step: 0.42, side: 0.55, h: 0.95, wob: 0.5 }), { life: 0.9 }); } return r0; }
      if (e.t === 'hit' && e.dmg > 0 && !e.block) { const big = e.dmg >= 60, mid = e.dmg >= 30, v = [dx * 5, 1, dz * 5]; if (mid || big) vo(foe, [e.x, e.y, e.z], big ? 16 : 7, { v, r: big ? [0.06, 0.18] : [0.04, 0.10] }); tuyet(big ? 24 : mid ? 12 : 5, [e.x, e.y, e.z], { v: [dx * 3, 2, dz * 3] }); if (big) ban(foe, { x: e.x, y: p.y - 1, z: e.z }, 2.8, { life: 1.6 }); return r0; }
      if (e.t === 'dash') { tuyet(8, at); return r0; }
      if (e.t === 'fire') {
        if (e.key === 'z') { const a = f?.act?.flat ?? [dx, dz], n = e.n ?? 0, D = 5.6; if (thap) { gai(foe, hang({ x: e.x + a[0] * 1.4, z: e.z + a[1] * 1.4 }, a[0], a[1], 11 + 3 * n, { step: 0.44, side: 0.70, h: 1.1 + 0.3 * n, t: 0.012, wob: 0.7 }), { life: 1.1 }); ban(foe, { x: e.x + a[0] * D, z: e.z + a[1] * D }, 1.8 + 0.5 * n, { life: 1.4, delay: 0.1 }); } }
        else if (e.key === 'x') { if (thap) ban(foe, p, 2, { life: 1.1 }); tuyet(18, at, { v: [dx * 7, 1, dz * 7] }); }
        else if (e.key === 'c') { const a = [e.sx, e.sz]; for (const k of [1, -1]) cao(foe, { x: e.x - a[1] * k * 1.4, y: p.y, z: e.z + a[0] * k * 1.4 }, [a[0] + a[1] * k * 0.18, a[1] - a[0] * k * 0.18], 8.2, 0.6, 1, { nhay: 0.5 }); if (thap) { ban(foe, p, 2.6, { life: 1.2 }); gai(foe, vong(p, 6, 1.2, 0.9, { nga: 1 }), { life: 0.9 }); } tuyet(20, at, { v: [a[0] * 6, 1, a[1] * 6] }); }
        else if (e.key === 'v') { if (thap) ban(foe, p, 4, { life: 1.6 }); tuyet(24, at, { speed: [3, 8] }); }
        else if (e.key === 'f') { if (thap) { an(foe, p, 4.2, 1.8); ban(foe, p, 6, { life: 2.2 }); gai(foe, vong(p, 9, 2.1, 1.7, { nga: 0.8 }), { life: 1.4 }); } for (let i = 0; i < (LITE ? 5 : 9); i++) { const w = i * PI / 4.5 + 0.2; cao(foe, p, [S(w), C(w)], 5.5, 0.8, 0.9, { nhay: 0.6 }); } vo(foe, at, 18, {}); tuyet(50, at, { v: [0, 5, 0], speed: [2, 8] }); }
        return r0;
      }
      if (e.t === 'slice' && e.kind === 'tail') { const a = e.n * 2.3; if (thap && e.n % 2 === 0) gai(foe, [0, 1, 2].map((i) => { const w = a + i * 0.5; return { x: e.x + S(w) * e.r * 0.82, z: e.z + C(w) * e.r * 0.82, dx: S(w) * 0.7, dz: C(w) * 0.7, h: rnd(0.9, 1.4), r: 0.12, t: 0.03 * i }; }), { life: 0.8 }); tuyet(8, [e.x + S(a) * 2, p.y + 1, e.z + C(a) * 2], { v: [C(a) * 5, 1, -S(a) * 5] }); return r0; }
      if (e.t !== 'land') return r0;
      if (e.kind === 'soul') tuyet(20, [e.x, 1.2, e.z], { speed: [1, 4] });
      else if (e.kind === 'fling') { const q = { x: e.x - e.sx * 3.2, y: p.y, z: e.z - e.sz * 3.2 }; if (thap) { ban(foe, q, 4.2, { life: 2 }); gai(foe, [...vong(q, 8, 1.4, 2.1, { nga: 0.7 }), ...vong(q, 10, 2.6, 1.3, { t: 0.06, lech: 0.3, nga: 1 })], { life: 1.6 }); } vo(foe, [q.x, 0.6, q.z], 18, { cao: [3, 9], r: [0.07, 0.2] }); bui(3, [q.x, 0.4, q.z], { speed: [2, 6], up: true }); tuyet(40, [q.x, 0.8, q.z], { v: [0, 6, 0], speed: [2, 9] }); van(q.x, q.z, 12, sang(foe), 1.1); den(q.x, 1.5, q.z, 9, sang(foe), 0.5); }
      return r0;
    },
  };
}
