// Chiêu của bộ Rùa Vàng: chỗ nào của Cao Lỗ thường là vòng ốc thì ở đây là mai rùa lục giác, khe rực ngọc. Mặt sân hóa mai rùa dưới mỗi đòn nặng, phiến mai trồi lên rồi văng ra, tháp nỏ thành rùa vàng đội nỏ. no.js vẫn lo chỗ đứng và nhịp
import * as THREE from 'three';
import { C, HEAD, PI, PRE, S, V, clamp, ease, mesh, rnd } from './chung.js';
import { createNo } from './no.js';
import { den, van } from './luc.js';
import { anTron, hang, moc, vong } from './moc.js';
import { khac } from './nhuom.js';
import { LITE } from './prefs.js';

// Ô lục giác cạnh 1: x tới mép (0 ở mép), y số riêng của ô, zw toạ độ trong ô
export const LUC = 'vec4 luc(vec2 p){ const vec2 r=vec2(1.7320508,3.); vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5,g=dot(a,a)<dot(b,b)?a:b; return vec4(.8660254-max(abs(g.x),abs(g.x)*.5+abs(g.y)*.8660254),h21(floor((p-g)*4.+.5)),g); }\nconst vec3 NGOC=vec3(.07,1.35,.92),VANG=vec3(1.9,1.15,.34);\n';

// ---------- Phiến mai có khối ----------
// aT: x 0 giữa phiến tới 1 ở mép, y 0 mặt ngoài 1 mặt trong 2 cạnh, z số riêng. Phiến đơn bán kính 1, nằm trong mặt xy, mặt ngoài hướng +z
const GOC6 = Array.from({ length: 6 }, (_, i) => [S(i * PI / 3), C(i * PI / 3)]);
export function phien(L) { // L: danh sách ma trận, gộp thành một lưới
  const p = [], t = [], v = new THREE.Vector3(); L.forEach((M, k) => { const tri = (...q) => q.forEach(([x, y, z, a, b]) => { v.set(x, y, z).applyMatrix4(M); p.push(v.x, v.y, v.z); t.push(a, b, k * 0.37 % 1); });
    for (let i = 0; i < 6; i++) { const [a, b] = GOC6[i], [c, d] = GOC6[(i + 1) % 6], q = (x, y, s, z, u, w) => [x * s, y * s, z, u, w], A = q(a, b, 0.86, 0.12, 0.86, 0), B = q(c, d, 0.86, 0.12, 0.86, 0), E = q(a, b, 1, 0.02, 1, 0), F = q(c, d, 1, 0.02, 1, 0), G = q(a, b, 0.94, -0.08, 1, 1), H = q(c, d, 0.94, -0.08, 1, 1); tri([0, 0, 0.24, 0, 0], B, A); tri(A, B, F); tri(A, F, E); tri([a, b, 0.02, 1, 2], [c, d, 0.02, 1, 2], [c * 0.94, d * 0.94, -0.08, 1, 2]); tri([a, b, 0.02, 1, 2], [c * 0.94, d * 0.94, -0.08, 1, 2], [a * 0.94, b * 0.94, -0.08, 1, 2]); tri([0, 0, -0.02, 0, 1], G, H); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 3)); return g;
}
export const PHIEN = phien([new THREE.Matrix4()]);
const MA_V = 'attribute vec3 aT; varying vec3 vT,vW; void main(){ vT=aT; mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=m*instanceMatrix; vT.z=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);\n#endif\nvec4 w=m*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
// uQ: ngọc trong khe rực tới đâu
export const MAU_MAI = /* glsl */`vec3 mauMai(vec3 T,vec3 N,vec3 V,float ruc){ float r=1.-T.x,w=fwidth(T.x)*9.+.02,v=abs(fract(r*6.)-.5)*2.,ranh=smoothstep(.34+w,.34-w,v)*smoothstep(.9,.25,w)*step(.13,r),tia=vn(vec2(T.z*40.+r*2.,atan(N.x,N.z)*6.)),me=T.y>1.5?.22:smoothstep(.13,.06,r); vec3 b=mix(vec3(.30,.13,.022),vec3(.86,.50,.11),clamp(.30+.55*r+.25*(T.z-.5)+.2*tia,0.,1.)); b*=1.-.62*ranh; if(T.y>.5&&T.y<1.5) b*=.5; vec3 c=shine(b,.27,.82,.9,N,V,1.,.32); c=mix(c,NGOC*(.38+1.5*ruc),me*.9); c+=NGOC*ranh*ruc*(T.y<.5?.38:.06); return c; }
`;
const MA_F = HEAD + LUC + MAU_MAI + /* glsl */`uniform float uGan; varying vec3 vT,vW; void main(){ if(vW.y<.01-uGan||tan1(gl_FragCoord.xy)>smoothstep(1.0,3.0,distance(vW,cameraPosition)+uGan)) discard; float n=fbm3(vW.xz*3.+vW.y*2.7+vT.z*9.),left=uFade-n*.92; if(left<0.) discard; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 c=mauMai(vT,N,V,uQ); c+=NGOC*pow(1.-max(dot(N,V),0.),3.)*.35; if(uFoe>.5) c=mix(c,PINK*(.35+.9*dot(c,vec3(.4))),.62); c=mix(uFoe>.5?PINK:NGOC*1.9,c,smoothstep(0.,.09,left+step(1.,uFade))); gl_FragColor=vec4(c*(1.-.25*uDark),1.); }`;
export const veMai = (geo, foe) => { const m = mesh(geo, MA_V, MA_F, { side: THREE.DoubleSide }, { uGan: { value: 0 } }, 0); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };
export const nhieuMai = (n, foe = false) => { const m = new THREE.InstancedMesh(PHIEN, veMai(PHIEN, foe).material, n); m.frustumCulled = false; m.userData.nguyen = true; return m; };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), o3 = new THREE.Vector3(), s3 = new THREE.Vector3(), X3 = new THREE.Vector3(), Y3 = new THREE.Vector3(), Z3 = new THREE.Vector3(), e3 = new THREE.Euler();
const dung = (x, y, z, dx, dz, w, h, out = m4) => { Y3.set(dx, 1, dz).normalize(); Z3.set(dx || 1e-3, 0, dz || 1e-4); Z3.addScaledVector(Y3, -Z3.dot(Y3)).normalize(); X3.crossVectors(Y3, Z3); out.makeBasis(X3, Y3, Z3).scale(s3.set(w, h * 0.5, w)); return out.setPosition(x + Y3.x * h * 0.5, y + Y3.y * h * 0.5, z + Y3.z * h * 0.5); }; // phiến đứng chân ở mặt đất, mặt ngoài quay theo hướng ngả
const buiMai = (_, n) => { const m = nhieuMai(n); m.dat = (i, x, y, z, dx, dz, r, h) => { m.setMatrixAt(i, dung(x, y, z, dx, dz, r * 3.1, Math.max(0.001, h))); m.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) m.dat(i, 0, -50, 0, 0, 0, 0.001, 0.001); return m; };

// Rùa đội nỏ: cột mai xếp chồng trên lưng rùa. Cùng cỡ với tháp gỗ (mặt trên cao 1,12)
const COT = (() => { const L = [], M = (y, r, w) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-PI / 2, 0, w)).scale(new THREE.Vector3(r, r, 0.62)).setPosition(0, y, 0); [[0.46, 0.50], [0.60, 0.40], [0.74, 0.34], [0.88, 0.38], [1.03, 0.62]].forEach(([y, r], i) => L.push(M(y, r, i * PI / 6))); const g = phien(L), t = g.attributes.aT; for (let i = 0; i < t.count; i++) t.setX(i, t.getX(i) * 0.9); return g; })(); // kéo mép vào để cột là vàng, ngọc chỉ hở ở khe
// Thành của chiêu F: ba lớp phiến mai dựng quanh chân, chừa phía trước
const THANH = (() => { const L = []; [[0.98, 15, 0.62], [0.76, 11, 0.44], [0.56, 7, 0.28]].forEach(([r, n, h], k) => { for (let i = 0; i < n; i++) { const a = PI + ((i + 0.5) / n - 0.5) * 2 * (PI - 0.62), H = h * (1 - 0.35 * (i % 2)); L.push(dung(S(a) * r, -0.02, C(a) * r, S(a) * (0.5 - 0.1 * k), C(a) * (0.5 - 0.1 * k), 0.15, H, new THREE.Matrix4())); } }); return phien(L); })();

// ---------- Chiếc mai khổng lồ ghép từ hàng trăm phiến ----------
// Mỗi phiến một hướng trên mặt cầu, cạnh quay về phiến láng giềng. aI: x thứ tự bay về (dưới trước trên sau), y số riêng
const cauGeo = {}; export function cauMai(ti = 7, nua = false) {
  const key = ti + (nua ? 'n' : ''); const g = (cauGeo[key] ??= (() => { const q = new THREE.IcosahedronGeometry(1, ti).attributes.position, seen = new Map(); for (let i = 0; i < q.count; i++) { const k = [q.getX(i), q.getY(i), q.getZ(i)].map((v) => Math.round(v * 500)).join(); if (!seen.has(k)) seen.set(k, [q.getX(i), q.getY(i), q.getZ(i)]); }
    const D = [...seen.values()], N = D.length, L = D.filter((d) => !nua || d[1] > -0.06), P = [], U = [], I = []; for (const d of L) { let m = -2, e = null; for (const c of D) { const k = c[0] * d[0] + c[1] * d[1] + c[2] * d[2]; if (c !== d && k > m) { m = k; e = c; } } P.push(...d); const u = [0, 1, 2].map((i) => e[i] - d[i] * m), l = Math.hypot(...u); U.push(...u.map((v) => v / l)); const y = nua ? d[1] : d[1] * 0.5 + 0.5; I.push(clamp(y * 0.84 + rnd(0.16)) * 0.80, rnd()); }
    const o = new THREE.InstancedBufferGeometry(); for (const k in PHIEN.attributes) o.setAttribute(k, PHIEN.attributes[k]); o.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); o.setAttribute('aU', new THREE.InstancedBufferAttribute(new Float32Array(U), 3)); o.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(I), 2)); o.instanceCount = L.length; o.userData.co = Math.sqrt(4.837 / N); return o; })());
  const m = mesh(g, CAU_V, CAU_F, { side: THREE.DoubleSide }, { uKin: { value: 1 }, uMo: { value: 0 }, uVo: { value: 0 }, uPhong: { value: 0 }, uXa: { value: 40 }, uS: { value: g.userData.co * 0.985 } }, 0); m.userData.nguyen = true; return m;
}
// Bán kính 1, phóng bằng scale. uKin: đã khép tới đâu, uXa: bay từ bao xa về, uMo: các ô mở mắt nỏ, uPhong: phồng lên, uVo: nổ ra, uQ: khe rực
const CAU_V = 'precision highp float; uniform float uKin,uVo,uPhong,uXa,uS; attribute vec3 aT,aP,aU; attribute vec2 aI; varying vec3 vT,vW; varying vec2 vI; void main(){ float k=clamp((uKin*1.25-aI.x)*4.5,0.,1.),e=1.-pow(1.-k,3.); vT=vec3(aT.xy,aI.y); vI=aI; if(k<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } float w=(1.-e)*(3.+7.*aI.y)+uVo*(2.+9.*aI.y),c=cos(w),s=sin(w); vec3 Y=cross(aP,aU),n=aP*c+Y*s; Y=Y*c-aP*s; float xa=(1.-e)*uXa*(.5+aI.y)+uVo*(.8+1.6*aI.y)+uPhong; vec3 p=aP*(1.+xa)+aU*(1.-e)*uXa*.6+(aU*position.x+Y*position.y+n*position.z)*uS; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }';
const CAU_F = HEAD + LUC + MAU_MAI + /* glsl */`uniform float uMo; varying vec3 vT,vW; varying vec2 vI; void main(){ float left=uFade-vn(vW.xz*2.+vI.y*40.)*.95; if(left<0.) discard; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float nhay=.75+.25*sin(uTime*3.+vI.y*20.); vec3 c=mauMai(vT,N,V,uQ*nhay); float o=clamp((uMo*1.35-vI.y)*3.5,0.,1.)*.60; if(vT.y<1.5&&o>.02){ float r=vT.x/o; if(r<1.) c=mix(NGOC*(.16+1.1*exp(-r*r*6.))+vec3(1.1)*exp(-r*r*24.),vec3(.01,.03,.025),smoothstep(.62,.72,r)*(1.-smoothstep(.9,1.,r))); } c=mix(NGOC*1.9,c,smoothstep(0.,.08,left+step(1.,uFade))); gl_FragColor=vec4(c*(1.-.15*uDark),1.); }`;

// ---------- Vòng lục giác, thay cho vòng ốc: cùng tên uniform, cùng năm kiểu ----------
const SAN6 = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), DUNG6 = new THREE.PlaneGeometry(2, 2), LU_V = 'varying vec2 vP; varying vec3 vW; void main(){ vP=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const LU_F = HEAD + LUC + /* glsl */`uniform int uK; uniform float uR,uC; varying vec2 vP; varying vec3 vW; float lg(vec2 p){ p=abs(p); return max(p.x,p.x*.5+p.y*.8660254); }
void main(){ vec2 p=vec2(vP.x,-vP.y)*uR*1.06; if(uK>0&&length(vW.xz)>30.2) discard; float r=length(p),k=r/uR,e=.012+.006*uR; vec3 J=uFoe>.5?PINK:NGOC*1.25,G=uFoe>.5?vec3(2.4,1.1,1.7):VANG,c=vec3(0.); float al=0.,in1=smoothstep(uR+e,uR-e,r);
  if(uK==0){ float a=uTime*1.6; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p; float h=lg(q)/uR,s=uR*.27,w=.05; vec4 o=luc(q/s); float m=smoothstep(uQ*1.15,uQ*1.15-.25,h)*smoothstep((uQ-.45)*1.6-.2,(uQ-.45)*1.6+.15,h)*smoothstep(.80,.74,h),me=smoothstep(.16,.05,o.x),ri=smoothstep(w,w*.3,abs(h-.84*min(1.,uQ*1.6+.2)))+.6*smoothstep(w*.7,w*.2,abs(h-.72*min(1.,uQ*1.6+.2))); c=J*me*m+G*(.10+.25*step(.6,o.y))*m+mix(J,G,.5)*ri*1.2; al=max(me*m,min(ri,1.)); }
  else if(uK==1){ vec4 o=luc(p/.62); float rc=length(p-o.zw*.62)/uR,on=smoothstep(.0,.16,uQ-1.+rc+.06*o.y),me=smoothstep(.13,.04,o.x),rim=smoothstep(.10,.03,abs(r-uR+.08)); c=J*me*(.22+.75*on)+G*on*.16*(.5+o.y)+mix(J,vec3(2.),.25)*rim; al=max(max(me*.55,rim*.9),.10+.16*on)*in1; c*=in1; }
  else if(uK==2){ float u=atan(p.x,p.y)/6.28318+.5,on=smoothstep(uQ+.004,uQ-.004,u),l=smoothstep(.055,.02,abs(r-uR*.90)),o=smoothstep(.12,.03,luc(p/(uR*.16)).x)*step(r,uR*.80); c=mix(J,G,.45)*l*(.16+.84*on)+J*o*.16; al=max(l*(.62+.38*on),o*.12); }
  else if(uK==3){ float w=uR*uQ,f=1.-smoothstep(.3,1.,uQ),s=max(.34,uR*.075); vec4 o=luc(p/s); float rc=length(p-o.zw*s),d=w-rc,on=smoothstep(-.1*uR,.0,d)*exp(-max(d,0.)*2.6/(.25*uR)),me=smoothstep(.20,.06,o.x),l=exp(-abs(r-w)*(r<w?4.5:26.)); c=(J*me*1.5+G*.28*(.4+o.y))*on+mix(J,vec3(2.2),.4)*l*.8; c*=f*in1; al=max(l*.6,on*(.25+.6*me))*f*in1; }
  else { float cs=p.y/max(r,.01),on=smoothstep(uC-.004,uC+.004,cs),ed=smoothstep(.10,.02,abs(acos(clamp(cs,-1.,1.))-acos(uC))*r); vec4 o=luc(p/.8); float rc=length(p-o.zw*.8),run=exp(-abs(fract(rc*.16-uTime*1.5)-.5)*9.),me=smoothstep(.14,.05,o.x); c=J*on*me*(.18+.9*run)*(.4+uQ)+G*on*run*.12+mix(J,G,.5)*ed*step(r,uR)*(.4+.6*uQ); al=max(on*(.10+.4*me*run),ed*.8)*in1; c+=mix(J,vec3(2.),.3)*smoothstep(.14,.03,abs(r-uR+.1))*on*.8; c*=in1*smoothstep(.6,2.2,r); al*=smoothstep(.6,2.2,r); }
  if(uFoe>.5&&uK==1) c+=PINK*smoothstep(.14,.05,abs(r-uR+.1))*.6; if(al<.004&&dot(c,c)<1e-5) discard; gl_FragColor=vec4(c,min(al,1.))*uFade; }`;
export const vongLuc = (k, r, foe, cos = 0.9) => { const m = mesh(k ? SAN6 : DUNG6, LU_V, LU_F, PRE, { uK: { value: k }, uR: { value: r }, uC: { value: cos } }, k ? 2 : 7); m.scale.set(r * 1.06, k ? 1 : r * 1.06, k ? r * 1.06 : 1); m.set = (n, v) => { m.material.uniforms[n].value = v; return m; }; m.userData.nguyen = true; return m.set('uFoe', foe ? 1 : 0); };

// Mặt sân hóa mai rùa: từng ô sáng lên theo sóng rồi tắt dần, ô ngoài tắt sau
const LA_F = HEAD + LUC + /* glsl */`uniform float uR; varying vec2 vP; varying vec3 vW; void main(){ if(length(vW.xz)>30.2) discard; float s=max(.46,uR*.115); vec2 p=vP*uR; vec4 o=luc(p/s); float rc=length(p-o.zw*s); if(rc>uR-s*.7-o.y*uR*.16) discard; float d=uQ*uR*1.15-rc,t=max(d,0.)/uR; if(d<0.) discard; float len=smoothstep(0.,.10,t),chay=exp(-t*5.),tat=smoothstep(uT*1.3-.25,uT*1.3,.15+.75*o.y*.6+.5*rc/uR); float w=fwidth(o.x)+.01,me=smoothstep(.13+w,.05,o.x),r=o.x/.866,ranh=smoothstep(.34,.20,abs(fract(r*4.)-.5)*2.)*(1.-me),gan=smoothstep(1.2,3.6,distance(vW,cameraPosition));
  vec3 J=uFoe>.5?PINK:NGOC,G=uFoe>.5?vec3(.75,.16,.38):vec3(.80,.45,.10); vec3 c=G*(.16+.40*r+.25*o.y)*(1.-.6*ranh)*(.40+.55*chay)+J*me*(.34+1.0*chay)+J*ranh*chay*.3+vec3(1.1,1.5,1.1)*exp(-t*26.)*.45; float a=len*tat*uFade*gan; gl_FragColor=vec4(c*a,a*(.55+.35*me)); }`;
const LA_V = 'varying vec2 vP; varying vec3 vW; void main(){ vP=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const matLan = (foe, r) => { const m = mesh(SAN6, LA_V, LA_F, PRE, { uR: { value: r } }, 1); m.scale.setScalar(r); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };

export function createMai(P, A, T) {
  const art0 = T.art(), { temp, set, emit, KIND } = T, { STAR, SPARK, GOLD } = KIND, NGOC = [0.7, 2.3, 1.6], sang = (foe, k = 1) => (foe ? [2.3, 0.75, 1.3] : NGOC).map((c) => c * k);
  const thu = (p, k, o) => khac(art0.thu(p, k, o), ['vec4 t=texture2D(tC,vT); vec3 base=t.rgb', 'vec4 t=texture2D(tC,vT); float l0=dot(t.rgb,vec3(.5,.45,.05)),lac=smoothstep(3.2,5.5,t.r/max(t.g,.004)); t.rgb=mix(mix(vec3(.34,.17,.030),vec3(.72,.42,.085),smoothstep(.0,.08,l0)),vec3(1.15,.78,.30),smoothstep(.10,.42,l0)); t.rgb=mix(t.rgb,vec3(.03,.34,.27)*(.35+6.*l0),lac); vec3 base=t.rgb']); // gỗ, đồng, mai sẫm đều đúc lại bằng vàng, gỗ son thành gỗ ngọc
  const thap = (foe) => { const g = new THREE.Group(), r = thu(P, 'quy', { foe, see: 0.8 }), c = veMai(COT, foe); r.scale.setScalar(0.35); r.position.y = 0.06; set(c, 'uQ', 0.35); g.add(r, c); return g; };
  const thanh = (foe) => { const m = veMai(THANH, foe); set(m, 'uQ', 0.6); return m; };
  const K = createNo(P, T, { oc: vongLuc, nut: [0.10, 1.35, 0.92], loe: [1.6, 2.3, 1.2], lac: V(0.05, 0.30, 0.24), art: { thu: (p, k, o = {}) => (k === 'thap' ? thap(o.foe) : k === 'thanh' ? thanh(o.foe) : thu(p, k, o)) } });
  const AN = anTron(T, A.tron, [[0.03, 0.34, 0.26], [1.5, 1.05, 0.34], [0.3, 1.9, 1.3]]), { an, quang } = AN, sao = (n, at, o = {}) => emit(n, GOLD, { at, speed: [2, 8], life: [0.4, 1], size: [0.06, 0.17], g: 7, ...o });
  // Ô mai sáng lan trên mặt sân từ p ra bán kính r
  const lan = (foe, p, r, { life = 1.2, delay = 0, nhanh = 0.34 } = {}) => { if ((p.y ?? 0) > 0.6) return; const m = matLan(foe, r); m.position.set(p.x, 0.058, p.z); m.rotation.y = rnd(6.3); return temp(m, life, (_, k) => { set(m, 'uQ', 1 - (1 - clamp(k * life / nhanh)) ** 2); set(m, 'uT', clamp((k - 0.25) / 0.75)); }, { delay }); };
  const phienMoc = moc(T, buiMai, 'mai', (q) => { art0.rubble(2, q, 0.7, { size: [0.05, 0.16] }); sao(2, [q.x, 0.5, q.z], { v: [0, 4, 0], speed: [0, 2] }); });
  // Phiến mai bong ra, vừa bay vừa lật rồi rơi xuống sân
  const vang = (foe, at, n, { v = [0, 4, 0], out = [2, 6], cao = [2, 6], r = [0.10, 0.24], life = 1.1, g = 15 } = {}) => { n = Math.ceil(n * (LITE ? 0.6 : 1)); const m = nhieuMai(n, foe), L = Array.from({ length: n }, () => { const a = rnd(2 * PI), s = rnd(...out); return { v: [v[0] + S(a) * s, v[1] + rnd(...cao), v[2] + C(a) * s], r: rnd(...r), x: rnd(6.3), y: rnd(6.3), q: rnd(5, 14) }; }); set(m, 'uQ', 0.8);
    return temp(m, life, (_, k) => { const t = k * life; L.forEach((q, i) => { let y = at[1] + q.v[1] * t - g * 0.5 * t * t, u = t; if (y < 0.06) { const y0 = at[1], b = q.v[1]; u = (b + Math.sqrt(Math.max(0, b * b + 2 * g * Math.max(0, y0 - 0.06)))) / g; y = 0.06; } const nam = y <= 0.06; o3.set(at[0] + q.v[0] * u, y, at[2] + q.v[2] * u); q4.setFromEuler(nam ? e3.set(-PI / 2, 0, q.y) : e3.set(q.x + t * q.q, q.y + t * q.q * 0.6, 0)); m.setMatrixAt(i, m4.compose(o3, q4, s3.setScalar(q.r))); }); m.instanceMatrix.needsUpdate = true; set(m, 'uQ', 0.8 * (1 - k)); set(m, 'uFade', 1 - ease((k - 0.6) / 0.4)); }); };
  const zone = { ...K.zone, tower: (q, foe) => { const Z = K.zone.tower(q, foe); Z.g.children[1].children[0].rotation.y = Math.atan2(q.sx, q.sz); return Z; } };
  // Mũi tên nặng bay tới đâu để lại một vòng lục giác tới đó, như xuyên qua từng lớp mai
  const dem = (Z, s, foe, r, cach) => { const v = Math.hypot(s.vx, s.vy, s.vz) || 1, u = [s.vx / v, s.vy / v, s.vz / v]; let was = [s.x, s.y, s.z]; return { ...Z, trail: () => { Z.trail(); const c = T.now().shots.find((q) => q.id === s.id && q.by === s.by) ?? s; if (Math.hypot(c.x - was[0], c.y - was[1], c.z - was[2]) < cach) return; was = [c.x, c.y, c.z]; K.seal(was, u, r, foe, { life: 0.30 }); } }; };
  const shot = { dart: (s, foe) => (s.n === 3 ? dem(K.shot.dart(s, foe), s, foe, 0.55, 2.6) : K.shot.dart(s, foe)), arrow: (s, foe) => (s.key === 'z' && s.u > 0.5 ? dem(K.shot.arrow(s, foe), s, foe, 0.9 + 0.5 * s.u, 2.4) : K.shot.arrow(s, foe)) };
  return { ...K, zone, shot, an, quang, lan, mai: phienMoc, vang, hang, vong, sao, sang, sac: 8, khoi: V(0.50, 0.56, 0.44), bui: V(0.56, 0.47, 0.30), da: V(0.50, 0.33, 0.12), than: 0.35, nut: [0.10, 1.35, 0.92], loe: [1.6, 2.3, 1.2],
    nhuom: 'if(c.r>.02&&c.r>c.g*1.7&&c.b<c.g*1.5+.02){ float L=c.r,q=c.g/c.r; vec3 j=mix(vec3(.03,.46,.35),vec3(.42,1.25,.92),smoothstep(.5,2.4,L))*L*.85; c=mix(j,c,smoothstep(.34,.58,q)); } if(c.r>1.&&c.b<c.r*.8&&c.g>c.b) c=mix(c,vec3(.62,1.5,1.0)*min(c.r,1.9)*.8,smoothstep(1.1,2.3,c.r)); return c;',
    warm: () => [...K.warm(), veMai(COT, false), nhieuMai(1), vongLuc(0, 1, false), vongLuc(1, 1, false), matLan(false, 1), AN.mau()],
    on(e, m, foe, now, lean, id) {
      const f = m.f[e.by], yaw = f ? f.yaw + PI : 0, dx = S(yaw), dz = C(yaw), p = { x: e.x, y: e.y ?? 0, z: e.z }, thapd = p.y < 0.4, at = [e.x, p.y + 0.8, e.z], r0 = K.on(e, m, foe, now, lean, id);
      if (e.t === 'slash') { if (e.n === 3 && thapd) { lan(foe, p, 2.2, { life: 0.8 }); sao(8, at); } return r0; }
      if (e.t === 'hit' && e.dmg > 0 && !e.block) { const big = e.dmg >= 75, mid = e.dmg >= 34, l = f ? Math.hypot(e.x - f.x, e.z - f.z) || 1 : 1, u = f ? [(e.x - f.x) / l, (e.z - f.z) / l] : [0, 0]; if (mid || big) vang(foe, [e.x, e.y, e.z], big ? 14 : 6, { v: [u[0] * 5, 1, u[1] * 5] }); sao(big ? 30 : mid ? 12 : 4, [e.x, e.y, e.z], { v: [u[0] * 4, 3, u[1] * 4] }); if (big) lan(foe, { x: e.x, y: p.y - 1, z: e.z }, 3.6); return r0; }
      if (e.t === 'fire') {
        if (e.key === 'z' && e.n) { if (thapd) { lan(foe, p, 4.2, { life: 1.4 }); phienMoc(foe, hang({ x: e.x + dx * 1.6, z: e.z + dz * 1.6 }, dx, dz, 12, { step: 0.95, side: 1.25, h: 1.35, t: 0.016, wob: 0.75 }), { life: 1.2 }); } vang(foe, [e.x + dx, 1.4, e.z + dz], 9, { v: [-dx * 2, 2, -dz * 2] }); }
        else if (e.key === 'c') { if (thapd) { an(foe, p, 2.6, 1); lan(foe, p, 3.6); phienMoc(foe, vong(p, 7, 1.5, 1.4, { nga: 0.9 }), { life: 1 }); } vang(foe, at, 8, { v: [dx * 3, 2, dz * 3] }); }
        else if (e.key === 'v') { if (thapd) { an(foe, p, 2.6, 1.2); lan(foe, p, 3); } sao(24, [e.x, e.y + 2.4, e.z], { v: [0, 9, 0] }); }
        else if (e.key === 'f') { if (thapd) { an(foe, p, 4.6, 2); lan(foe, p, 7, { life: 1.8 }); } vang(foe, at, 16, { cao: [4, 9] }); sao(40, at, { v: [0, 8, 0] }); }
        return r0;
      }
      if (e.t === 'slice' && e.kind === 'rain+') { lan(foe, p, e.r * 1.35, { life: 1.9 }); an(foe, p, e.r * 0.8, 1.8); phienMoc(foe, [...vong(p, 8, 1.5, 2.3, { nga: 0.7 }), ...vong(p, 11, e.r * 0.72, 1.6, { t: 0.07, lech: 0.3, nga: 0.95 })], { life: 1.7 }); vang(foe, [e.x, 0.6, e.z], 18, { cao: [5, 11], out: [3, 8], r: [0.14, 0.34] }); sao(40, at, { v: [0, 9, 0], speed: [2, 9] }); van(p.x, p.z, 13, sang(foe), 1.2); return r0; }
      if (e.t !== 'land') return r0;
      if (e.kind === 'tower') { an(foe, p, 2.8, 1.5); lan(foe, p, 4.4, { life: 1.5 }); phienMoc(foe, vong(p, 8, 1.9, 1.2, { nga: 1 }), { life: 1.1 }); }
      else if (e.kind === 'topple') { lan(foe, p, 3.4); vang(foe, [e.x, 1.2, e.z], 20, { cao: [3, 8], out: [2, 7], r: [0.14, 0.36], life: 1.5 }); }
      else if (e.kind === 'volley') { lan(foe, p, 9, { life: 2 }); phienMoc(foe, hang({ x: e.x + dx * 2.4, z: e.z + dz * 2.4 }, dx, dz, 20, { step: 0.85, side: 2.2, h: 1.9, t: 0.012, wob: 0.8 }), { life: 1.7 }); vang(foe, [e.x + dx * 2, 1.4, e.z + dz * 2], 22, { v: [-dx * 2, 3, -dz * 2], out: [3, 9], r: [0.14, 0.34], life: 1.5 }); sao(60, [e.x + dx * 2, 1.4, e.z + dz * 2], { v: [dx * 14, 5, dz * 14], speed: [2, 9] }); van(p.x, p.z, 17, sang(foe), 1.5); den(p.x, 1.6, p.z, 12, sang(foe), 0.5); }
      return r0;
    },
  };
}
