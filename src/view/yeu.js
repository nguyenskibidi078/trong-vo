// Ba yêu quái của phim Trảm Tam Yêu: Ngư Tinh, Hồ Tinh, Mộc Tinh (nặn ở art/fx/yeu.py). Da sơn mài khắc nét, bị kiếm nung chẻ đôi rồi vỡ tung thành mảnh, tất cả làm trong shader
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';
import { NONG } from './heroes.js';

export const LUA = NONG.replace('uniform float uNhiet,uXam;', ''); // màu sắt nung theo độ nóng
// Gói: 4 byte độ dài, đầu mục JSON, rồi từng cột: vị trí, (dọc thân, góc, bán kính), hướng mặt, (loại, khe, sáng trong, mã mảnh), chỉ số
export function moYeu(raw) {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), { v, t, lo, hi, c } = H, b = raw.slice(4 + n).buffer; let at = 0;
  const cot = (T, k, m) => { const q = new T(b, at, v * k), o = new Float32Array(v * k); at += q.byteLength; for (let j = 0; j < k; j++) for (let i = 0; i < v; i++) o[i * k + j] = m(q[j * v + i], j); return o; };
  const g = new THREE.BufferGeometry(), P = cot(Uint16Array, 3, (x, j) => lo[j] + (x / 65535) * (hi[j] - lo[j])), D = cot(Int16Array, 3, (x, j) => x / (j ? 2048 : 256)), N = cot(Int8Array, 3, (x) => x / 127), E = cot(Uint8Array, 4, (x, j) => (j === 3 ? x : j ? x / 255 : Math.round(x / 50))), M = new Float32Array(v * 3);
  for (let i = 0; i < v; i++) M.set(c[E[i * 4 + 3]] ?? c[0], i * 3);
  for (const [k, a, s] of [['position', P, 3], ['aD', D, 3], ['normal', N, 3], ['aE', E, 4], ['aM', M, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(at, at + t * 6)), 1)); return { geo: g, cao: hi[1] };
}

const YEU_V = /* glsl */`${NOISE} uniform float uTime,uNo,uTach,uTruot,uHien,uRung,uCao; uniform vec3 uPhap,uDoc; uniform float uDay,uMe; attribute vec3 aD,aM; attribute vec4 aE; varying vec3 vW,vN,vP; varying vec4 vD,vE; varying float vCat,vVo;
mat3 xoay(vec3 a,float r){ float c=cos(r),s=sin(r),t=1.-c; return mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c); }
void main(){ vec3 p=position,n=normal; vP=p; vD=vec4(aD.x,cos(aD.y),sin(aD.y),aD.z); vE=aE; float live=(1.-step(.0001,uNo))*uRung; float h=p.y/uCao;
  p.x+=live*(sin(uTime*1.7+p.y*.35)*.35*h*h+step(2.5,aE.x)*sin(uTime*5.+aD.x*1.7+aM.x)*.22); p.z+=live*(sin(uTime*1.3+p.y*.3)*.5*h*h+step(2.5,aE.x)*cos(uTime*4.+aD.x*1.3)*.18);
  vCat=dot(uPhap,position)-uDay; vVo=0.;
  if(uNo>0.){ vec3 r=h33(vec3(aE.w*7.1,aE.w*3.3+1.,aE.w*1.7+uCao)),d=aM-vec3(0.,uCao*.42,0.); d=normalize(d+(r-.5)*5.); float q=max(uNo-.05*r.z,0.),v=mix(13.,46.,r.x*r.x),T=(1.-exp(-q*2.1))/2.1; mat3 R=xoay(normalize(r-.5+1e-3),q*(3.+11.*r.y)); float k=1.+.10*min(q*20.,1.)-.55*smoothstep(.5,1.5,q); p=aM+R*(p-aM)*k+d*v*T+vec3(0.,(5.+12.*r.y)*T-9.*q*q,0.); n=R*n; vVo=exp(-q*1.5); }
  if(uMe!=0.) p+=uMe*uPhap*uTach+uDoc*uTruot*max(uMe,0.);
  p.y-=(1.-uHien)*uCao*1.15; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
const YEU_F = /* glsl */`precision highp float; ${NOISE}${LUA} uniform float uTime,uNo,uMe,uNung,uMat,uSap,uTrang,uSan; uniform int uLoai; uniform vec3 uMau,uSau,uRoi; uniform vec4 uKiem; varying vec3 vW,vN,vP; varying vec4 vD,vE; varying float vCat,vVo;
float net(float x,float w){ float a=fwidth(x)*1.1; return smoothstep(w+a,w,abs(fract(x)-.5))*smoothstep(.55,.12,a); } // nét khắc, xa quá thì tự tan chứ không nhấp nháy
void main(){ if(uMe!=0.&&vCat*uMe<0.) discard; if(vW.y<uSan-.02||(uNo>0.&&h21(gl_FragCoord.xy)>smoothstep(5.,13.,distance(vW,cameraPosition)))) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN); bool sau=gl_FrontFacing,mong=vE.x>.5; float an=atan(vD.z,vD.y),r=max(vD.w,.05),s=vD.x,tho=vn(vP.xy*1.7+vP.z*1.3); vec3 c;
  if(sau&&!mong&&uMe!=0.){ float k=1.05+.5*(tho-.5)-.30*smoothstep(0.,5.,abs(vCat)); c=nong(k*max(uNung,vVo*.9))*(.25+.35*vn(vP.xz*3.+vP.y*3.)); gl_FragColor=vec4(c,1.); return; } // nhìn vào trong lòng: sắt đỏ
  if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.),fr=pow(1.-nv,3.),ao=.35+.65*vE.y; vec3 R=reflect(-V,N); float k=0.,g=0.; vec3 base,chi;
  if(uLoai==0){ vec2 q=vec2(an*r/.50,s/.62); float h=floor(q.y); q.x+=.5*mod(h,2.); vec2 f=vec2(fract(q.x)-.5,fract(q.y)); float d=length(f*vec2(1.,.9)-vec2(0.,.05)),a=fwidth(q.y); k=(smoothstep(.10,.03,abs(d-.50))+.6*smoothstep(.07,.02,abs(d-.33)))*step(f.y,.62)*smoothstep(.45,.15,a); base=mix(vec3(.004,.016,.018),vec3(.012,.085,.080),smoothstep(.55,.0,d)*(.4+.8*tho)); chi=vec3(1.05,.66,.20); g=.72; }
  else if(uLoai==1){ float w=an*r*2.6+1.2*vn(vec2(an*r*1.3,s*.55)),b=vn(vec2(an*r*9.,s*.8)); k=net(w+.35*b,.045)*smoothstep(.25,.6,vn(vec2(an*r*1.1,s*.9+3.))); base=mix(vec3(.42,.34,.26),vec3(1.0,.90,.72),.25+.75*b)*(.60+.40*tho); base=mix(base,vec3(.50,.045,.025),smoothstep(.72,.95,vP.y/16.+.25*b)*.5); chi=vec3(.50,.022,.012); g=-.9; } // lông khảm vỏ trứng, nét son
  else { float w=s*.20+1.6*vn(vec2(an*2.2,s*.24))+an*.9,b=vn(vec2(an*r*6.,s*.7)); k=net(w*2.4,.07); base=mix(vec3(.010,.006,.004),vec3(.085,.040,.016),b*(.3+.9*tho)); chi=vec3(1.0,.46,.10); g=.60; }
  k=min(k,1.); if(uLoai==1) base=mix(base,chi,k*.85); if(vE.x>.5&&vE.x<1.5){ base=mix(vec3(.16,.10,.05),vec3(.86,.78,.58),smoothstep(0.,1.2,abs(s))); k=0.; }
  if(vE.x>2.5&&vE.x<3.5){ float x=abs(fract(s*2.4)-.5); k=smoothstep(.10,.03,x)*.8; base=mix(uSau*.35,uMau*.30,tho); }
  vec3 L1=uRoi; float di=max(dot(N,L1),0.),tren=.5+.5*N.y; vec3 glo=mix(uSau,uMau,tho);
  c=base*ao*(vec3(.10,.085,.075)+(uLoai==1?1.5:1.)*vec3(.85,.70,.56)*di*uTrang+glo*.34*tren*uTrang); // trời hắt màu riêng của từng cõi
  c+=chi*k*max(g,0.)*(.22+1.1*pow(max(dot(R,normalize(vec3(.1,.7,.4))),0.),2.)+.9*fr)*ao;
  c+=(uLoai==1?.25:1.)*vec3(.75,.68,.60)*pow(max(dot(R,L1),0.),uLoai==2?14.:46.)*ao*uTrang*.55; c+=uMau*fr*(.20+.55*uTrang)*ao; // viền sáng tách khỏi nền
  { vec3 d=uKiem.xyz-vW; float q=dot(d,d),f=uKiem.w/(1.+q*.05); c+=(base+.03)*vec3(2.2,.38,.05)*f*max(dot(N,normalize(d))*.7+.3,0.)+vec3(2.2,.6,.1)*f*.25*pow(max(dot(R,normalize(d)),0.),18.); }
  c+=uMau*vE.z*uMat*(1.6+.5*sin(uTime*7.+vP.y)); if(vE.x>1.5&&vE.x<2.5) c=mix(vec3(.01),uMau*5.+vec3(1.1,.8,.3),uMat);
  c+=nong(uSap*(.12+.95*max(k,smoothstep(.55,.9,tho)*.8)))*uSap*.6; // sắp vỡ: lửa rỉ ra theo nét khắc
  if(uMe!=0.) c+=nong(1.15*exp(-abs(vCat)*6.)*uNung)*(.55+.3*tho)+nong(.42*exp(-abs(vCat)*1.5)*uNung)*.30;
  c+=nong(vVo*(.30+.5*k+.35*fr))*vVo*.45; gl_FragColor=vec4(c,1.); }`;
const LOAI = { ngu: [0, [0.10, 0.95, 0.72], [0.01, 0.10, 0.11]], ho: [1, [1.25, 0.30, 0.16], [0.16, 0.05, 0.05]], moc: [2, [1.50, 0.52, 0.06], [0.16, 0.045, 0.01]] };
const V3 = (a) => new THREE.Vector3(...a);
// Một con: bản liền, và hai nửa khi đã trúng kiếm. phap, day: mặt phẳng nhát chém trong toạ độ của nó; doc: hướng nửa trên trượt đi
export function yeu(id, kho, { phap, day, doc }) {
  const [loai, mau, sau] = LOAI[id], n = V3(phap).normalize(), grp = new THREE.Group(), u = { uNo: { value: 0 }, uTach: { value: 0 }, uTruot: { value: 0 }, uHien: { value: 1 }, uRung: { value: 1 }, uCao: { value: kho.cao }, uPhap: { value: n }, uDoc: { value: V3(doc).normalize() }, uDay: { value: day }, uNung: { value: 0 }, uMat: { value: 0 }, uSap: { value: 0 }, uTrang: { value: 0.5 }, uSan: { value: -99 }, uLoai: { value: loai }, uMau: { value: V3(mau) }, uSau: { value: V3(sau) }, uRoi: { value: V3([0, 1, 0]) }, uKiem: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const lam = (me) => { const m = new THREE.Mesh(kho.geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared({ ...u, uMe: { value: me } }), vertexShader: YEU_V, fragmentShader: YEU_F })); m.frustumCulled = false; return m; };
  const lien = lam(0), nua = [lam(1), lam(-1)]; grp.add(lien, ...nua);
  return { grp, u, warm: () => [lam(0)], che(da) { lien.visible = !da; nua.forEach((m) => { m.visible = da; }); } };
}
