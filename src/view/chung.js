// Vật liệu dùng chung cho hiệu ứng dựng sẵn của bốn tướng: khói lửa theo tờ khung hình, đá văng khối thật, mặt sân nứt, dải chém, đá và thú đã nặn trong Blender (art/fx)
import * as THREE from 'three';
import { NOISE, OPT, U, SAC, INMAU } from './glsl.js';
import { LIT, lit } from './light.js';
import { CUT_GEO } from './slash.js';
import { den } from './luc.js';
import { LITE } from './prefs.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const PRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const PINK = 'vec3(1.75,.30,.78)';

// Mở gói: vị trí 12 bit, rồi tuỳ lưới có uv (u), hướng mặt (n), khớp (j), bóng khe (a)
export function unpackKit(raw) {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), geo = {};
  for (const [k, { v, t, lo, hi, at: from, a }] of Object.entries(H.luoi)) {
    let at = 4 + n + from; const plane = (count, bytes) => { const out = new Int32Array(count); for (let b = 0; b < bytes; b++) for (let i = 0; i < count; i++) out[i] |= raw[at++] << (8 * b); const m = (1 << (8 * bytes)) - 1; let s = 0; for (let i = 0; i < count; i++) out[i] = s = (s + out[i]) & m; return out; };
    const g = new THREE.BufferGeometry(), P = [0, 1, 2].map(() => plane(v, 2)), pos = new Float32Array(v * 3); for (let i = 0; i < v; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = lo[c] + (P[c][i] / 4095) * (hi[c] - lo[c]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (a.includes('u')) { const T = [0, 1].map(() => plane(v, 2)), uv = new Uint16Array(v * 2); for (let i = 0; i < v; i++) { uv[i * 2] = Math.round(T[0][i] * 65535 / 4095); uv[i * 2 + 1] = Math.round(T[1][i] * 65535 / 4095); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); }
    if (a.includes('n')) { const O = [0, 1].map(() => plane(v, 1)), nor = new Int8Array(v * 4), s8 = (x) => (x > 127 ? x - 256 : x) / 127; for (let i = 0; i < v; i++) { let x = s8(O[0][i]), y = s8(O[1][i]); const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (q >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); nor[i * 4] = Math.round(x / l * 127); nor[i * 4 + 1] = Math.round(y / l * 127); nor[i * 4 + 2] = Math.round(z / l * 127); } g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); }
    if (a.includes('j')) { const J = [0, 1, 2, 3].map(() => plane(v, 1)), j = new Uint8Array(v * 4); for (let i = 0; i < v; i++) for (let c = 0; c < 4; c++) j[i * 4 + c] = J[c][i]; g.setAttribute('aJ', new THREE.BufferAttribute(j, 4)); }
    if (a.includes('a')) { const o = plane(v, 1), q = new Uint8Array(v * 4); for (let i = 0; i < v; i++) q[i * 4] = o[i]; g.setAttribute('aO', new THREE.BufferAttribute(q, 4, true)); }
    g.setIndex(new THREE.BufferAttribute(Uint16Array.from(plane(t * 3, 2)), 1)); geo[k] = g;
  }
  return { ...H, geo };
}

const TAN = 'float tan1(vec2 p){ p=floor(p); return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }\n';
export const HEAD = `precision highp float; uniform float uTime,uT,uQ,uFade,uSeed,uFoe; ${NOISE}${LIT}${TAN}
const vec3 PINK=${PINK};
vec3 fire(float h){ return mix(mix(vec3(.10,.012,.004),vec3(1.7,.20,.018),smoothstep(.0,.42,h)),mix(vec3(3.1,1.05,.14),vec3(3.5,2.6,1.2),smoothstep(.72,1.05,h)),smoothstep(.36,.78,h)); }
`;
export const uni = (o) => lit({ uT: { value: 0 }, uQ: { value: 0 }, uFade: { value: 1 }, uFoe: { value: 0 }, uSeed: { value: Math.random() * 9 }, ...o });
export const QUAD = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), STRIP = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), FACE = new THREE.PlaneGeometry(2, 2);
export const mesh = (geo, vert, frag, o, u, order = 0) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...o, uniforms: uni(u), vertexShader: vert, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = order; return m; };

// ---------- Khói, bụi, lửa ----------
export const DUST = 0, SMOKE = 1, FIRE = 2, INK = 3, NEBULA = 4, STEAM = 5, SHEET = { cuon: 0, no: 1, luoi: 2 };
const MAY_V = /* glsl */`uniform float uTime; uniform vec4 uCell[3]; uniform vec3 uSizeC[3],uL; uniform vec4 uLit[4]; uniform vec3 uLitC[4]; varying vec3 vHat; attribute vec4 aP,aV,aK,aG; attribute vec4 aC; varying vec2 vT; varying vec4 vS,vC; varying vec3 vLt; varying float vY,vNear,vL,vHeat;
void main(){ float t=uTime-aP.w,l=t/aV.w; if(t<0.||l>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  int k=int(aG.w+.5); float st=aK.y; vec3 p=aP.xyz+aV.xyz*(1.-exp(-aG.z*t))/aG.z; p.y-=.5*aG.x*t*t; float grow=aK.w,s=aK.x*(1.+grow*(1.-pow(1.-l,2.2))); if(k==0) p.y=max(p.y,s*.18);
  vec3 sz=uSizeC[k]; float an=k==0?(aK.z-.5)*1.3+aG.y*t:aG.y,flip=fract(aK.z*7.)<.5?-1.:1.; vec2 q=position.xy; vec2 o=k==0?q*.5*s:vec2(q.x*.5*sz.x/sz.y,q.y*.5+.5)*s; if(k==2){ o.x*=1.15+.75*aK.z; }
  float c=cos(an),n=sin(an); o=vec2(c*o.x-n*o.y,n*o.x+c*o.y); vec4 m=viewMatrix*vec4(p,1.); vec3 up=vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]); if(k>0){ vec3 u=normalize(mix(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2])*0.+vec3(0.,1.,0.),.35)); m.xyz+=vec3(1.,0.,0.)*o.x+u*o.y; } else m.xy+=o;
  vY=(p+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*o.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*o.y).y; vNear=smoothstep(.9,3.4,-m.z); vT=vec2(q.x*flip,q.y)*.5+.5; vL=l; vS=vec4(float(k),st,aK.z,k==2?fract(t/sz.z+aK.z)*uCell[2].w:min(l*.97+.015,.985)*uCell[k].w); vC=aC; vHeat=aG.w<0.?0.:1.; vHat=vec3(0.); for(int i=0;i<4;i++){ if(uLit[i].w<=0.) break; vec3 d=uLit[i].xyz-p; float r=uLit[i].w*uLit[i].w,z=dot(d,d); if(z<r) vHat+=uLitC[i]*(1.-z/r)*(1.-z/r)/(1.+z*.25); } vHat/=1.+1.4*max(vHat.r,max(vHat.g,vHat.b)); // đèn chớp rọi vào khói, tính một lần cho mỗi cụm; nén lại để khói còn thấy khối chứ không cháy trắng
  vec3 Lv=(viewMatrix*vec4(uL,0.)).xyz; vLt=vec3((Lv.x*c+Lv.y*n)*flip,-Lv.x*n+Lv.y*c,Lv.z); gl_Position=projectionMatrix*m; float z=m.z+s*(k==1?.34:.16); vec4 e=projectionMatrix*vec4(m.xy,min(z,-.15),1.); gl_Position.z=e.z/e.w*gl_Position.w; }`;
const MAY_F = `precision highp float; uniform float uTime; ${NOISE}${LIT}${SAC}${INMAU} uniform sampler2D tM; uniform vec4 uCell[3]; uniform float uCols[3]; varying vec2 vT; varying vec4 vS,vC; varying vec3 vLt,vHat; varying float vY,vNear,vL,vHeat;
const vec3 PINK=${PINK};
vec3 fire(float h){ return mix(mix(vec3(.10,.012,.004),vec3(1.7,.20,.018),smoothstep(.0,.42,h)),mix(vec3(3.1,1.05,.14),vec3(3.5,2.6,1.2),smoothstep(.72,1.05,h)),smoothstep(.36,.78,h)); }
vec4 cell(int k,float i){ vec4 q=uCell[k]; float n=uCols[k]; vec2 g=vec2(mod(i,n),floor(i/n)); vec2 p=clamp(vec2(vT.x,1.-vT.y),.006,.994); return textureGrad(tM,vec2((g.x+p.x)*q.x,q.z+(g.y+p.y)*q.y),dFdx(vT)*q.x,dFdy(vT)*q.y); }
void main(){ int k=int(vS.x+.5),st=int(vS.y+.5); float N=uCell[k].w,f=min(vS.w,N-.01),i=floor(f),b=f-i; vec4 A=cell(k,i),B=cell(k,k==2?mod(i+1.,N):min(i+1.,N-1.)); float a=mix(A.a,B.a,b); if(a<.015) discard; vec3 d=(A.rgb*A.a*(1.-b)+B.rgb*B.a*b)/max(a,.004);
  float li=clamp(.42+(d.r-.42)*vLt.y*1.5+(d.g-.42)*vLt.x*1.5+.16*vLt.z,0.,1.3),h=d.b,thin=1.-smoothstep(.0,.55,a); vec3 key=uKeyC*.30,amb=(uSkyC+uMidC*.6)*.42,c; a=smoothstep(.02,.92,a); if(k==1) a*=smoothstep(-.02,.16,vT.y);
  float out1=smoothstep(1.,k==2?.55:.72,vL)*smoothstep(0.,k==2?.22:.03,vL); bool foe=mod(vC.w,2.)>.5; float hu=floor(vC.w*.5+.01);
  if(st==0){ c=vC.rgb*(amb*(.55+.6*li)+key*li*li*1.35); a*=.80; }
  else if(st==1){ c=vec3(.050,.045,.046)*(amb*1.1+key*li*2.2)+vec3(.010); float g=smoothstep(.05,.75,h*(1.25-vL)); c=mix(c,sac(fire(h*1.15)*.85,hu),g*.9*step(.5,vC.r)); a*=.93; }
  else if(st==2){ float q=h*(k==2?1.25:1.35-.85*vL)+.10*(1.-thin); vec3 e=sac(fire(q),hu)*(foe?vec3(1.,.55,.95):vec3(1.)); float sm=smoothstep(.34,.10,q); c=mix(e*.80,vec3(.045,.036,.034)*(amb+key*li*1.6),sm); a*=mix(k==2?.42:.62,k==2?.18:.80,sm); c*=a>.0?1.:0.; if(k==2){ c=e*(.55+.5*d.r); a*=smoothstep(.02,.3,vT.y+.10)*1.25; } }
  else if(st==3){ float g=vn(vT*9.+vS.z*31.); a=smoothstep(.10,.62,a+.20*(g-.5)); c=vec3(.010,.011,.016)+vec3(.12,.125,.15)*pow(li,4.)*.55; c=mix(c,vec3(.86,.80,.70)*(.55+.45*li),smoothstep(.55,.95,thin)*.35*step(.5,vC.r)); if(abs(hu-7.)<.5) c=inMau(fract(vS.z*5.3))*(.42+.80*li)+vec3(.05); a*=.94; }
  else if(st==4){ vec3 v=mix(vec3(.012,.005,.040),vec3(.16,.045,.34),li*li),w=mix(vec3(.75,.14,.42),vec3(1.9,.70,.18),smoothstep(.35,.85,h)); c=v*(.45+.75*li)+w*smoothstep(.25,.85,h*(1.2-.9*vL))*.62; vec2 q=vT*26.+vS.z*50.,j=floor(q); c+=vec3(1.5,1.4,1.9)*step(.93,h21(j))*smoothstep(.22,.0,length(fract(q)-.5))*(.4+.6*thin); if(hu>.5){ float L=dot(c,vec3(.35,.4,.25)); c=mix(sac(fire(.12+L*1.3),hu)*(.30+.9*L),vec3(L*1.3),smoothstep(.5,1.4,L)*.6); } if(foe) c=mix(c,c.brg*vec3(1.3,.6,.9),.35); a*=.80; }
  else { c=vC.rgb*(amb*1.3+key*li*1.7); a*=.60; }
  if(foe&&st!=2) c+=PINK*smoothstep(.25,.95,thin)*.40;
  a*=out1*vNear*(k==0?smoothstep(-.06,.34,vY):1.); if(a<.008) discard; c*=1.-.35*uDark; if(st!=2) c+=vHat*(st==0||st==5?vC.rgb:vec3(.20))*(.12+1.1*li*li); gl_FragColor=vec4(c*a,a); if(st==2) gl_FragColor.a*=k==2?.55:.8; }`;

// ---------- Đá văng và phiến sân bật lên ----------
const TANG_V = /* glsl */`uniform float uTime; attribute vec4 aO,aP,aV,aS,aR,aC; varying vec3 vN,vW,vP; varying vec4 vC; varying vec2 vG; varying float vH;
mat3 turn(vec3 a,float r){ float c=cos(r),s=sin(r),t=1.-c; return mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c); }
void main(){ float t=uTime-aP.w,l=t/aV.w; if(t<0.||l>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 p=aP.xyz; vec3 ax=normalize(vec3(sin(aR.x*40.),cos(aR.x*70.),sin(aR.x*90.+1.))); mat3 M; float k=1.;
  if(aS.w<.5){ float g=22.,h=max(p.y-aS.y*.4,0.),vy=aV.y,t1=(vy+sqrt(vy*vy+2.*g*h))/g,v2=.30*max(g*t1-vy,0.),d2=2.*v2/g,u=min(t,t1),w=clamp(t-t1,0.,d2); p.xz+=aV.xz*(u*.92+w*.45); p.y=t<t1?p.y+vy*t-.5*g*t*t:aS.y*.4+v2*w-.5*g*w*w; M=turn(ax,aR.x*40.+aR.y*(u+w*.5)); k=smoothstep(0.,.05,t)*smoothstep(1.,.80,l); }
  else if(aS.w>1.5){ p.y+=aV.y*(l*l*.4+l*.6)+.05*sin(t*31.+aR.x*40.); p.xz+=aV.xz*l; M=turn(ax,aR.x*40.+aR.y*t); k=smoothstep(0.,.15,l)*smoothstep(1.,.86,l); } // sỏi bị điện nhấc bổng quanh người đang gồng
  else { float up=1.-pow(1.-clamp(t/.09,0.,1.),3.); up*=1.+.35*sin(clamp(t/.26,0.,1.)*3.1416); float dn=smoothstep(.62,1.,l); vec3 d=normalize(vec3(aV.x,0.,aV.z)+1e-4),e=vec3(d.z,0.,-d.x); M=turn(e,-aV.y*up*(1.-.5*dn))*turn(vec3(0.,1.,0.),aR.x*50.); p.y+=aS.y*(-1.05+up*aR.y)-dn*aS.y*(1.2+aR.y); }
  vec3 q=M*(position*aS.xyz*k); vP=position*aS.xyz; vN=M*normalize(normal/aS.xyz); vec4 w=vec4(p+q,1.); vW=w.xyz; vC=aC; vH=floor(aR.w*.1+.001); vG=vec2((aR.w-vH*10.)*exp(-t*2.6),aO.x); vT=normal; gl_Position=projectionMatrix*viewMatrix*w; }`.replace('varying vec2 vG;', 'varying vec2 vG; varying vec3 vT;');
const TANG_F = `precision highp float; uniform float uTime; varying float vH; ${NOISE}${LIT}${TAN}${SAC} uniform sampler2D tD; varying vec3 vN,vW,vP,vT; varying vec4 vC; varying vec2 vG;
void main(){ if(tan1(gl_FragCoord.xy)>smoothstep(.7,2.4,distance(vW,cameraPosition))||vW.y<-.02) discard; vec3 b=abs(vT),n=normalize(vN),V=normalize(cameraPosition-vW); vec2 q=b.y>b.x&&b.y>b.z?vP.xz:b.x>b.z?vP.zy:vP.xy; vec3 d=texture2D(tD,q*.75+vC.w).rgb; vec3 t=normalize(cross(n,vec3(.3,.9,.2))),u=cross(n,t); vec3 N=normalize(n+(t*(d.x-.5)+u*(d.y-.5))*1.3);
  vec3 c=shine(vC.rgb*(.35+1.1*d.b),.80,0.,.55+.45*d.b,N,V,1.,.25); c+=sac(vec3(2.6,.62,.08),vH)*vG.x*smoothstep(.42,.16,d.b); c*=1.-.35*uDark; c+=hat(vW,vC.rgb*(.35+1.1*d.b),.7,0.,N,V,.1); gl_FragColor=vec4(c,1.); }`;

// ---------- Mặt sân nứt ----------
const NEN_V = `uniform vec2 uR; uniform int uK; varying vec2 vP; varying vec3 vW,vX,vZ; void main(){ vP=uK==0?position.xz:vec2(position.x*2.,position.z); vec4 w=modelMatrix*vec4(position.x*uR.x,position.y,position.z*uR.y,1.); vW=w.xyz; vX=normalize(modelMatrix[0].xyz); vZ=normalize(modelMatrix[2].xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const NEN_F = HEAD + /* glsl */`uniform sampler2D tN; uniform int uK; uniform vec3 uHot; uniform vec2 uR; varying vec2 vP; varying vec3 vW,vX,vZ;
void main(){ if(length(vW.xz)>30.2) discard; vec2 q=uK==0?vec2(vP.x*.5+.5,vP.y*.5+.5)*vec2(.5,1.):vec2(.5+vP.y*.5,(vP.x*.5+.5)*.5); vec4 d=texture2D(tN,q); float grow=clamp(uT*9.,0.,1.),far=uK==0?length(vP):vP.y; float on=smoothstep(grow+.02,grow-.16,far*.98); float ck=smoothstep(.10,.75,d.r)*on; if(uK==1&&(vP.y<.004||vP.y>.996)) discard;
  vec2 t=(uK==0?vec2(d.g,d.b):vec2(d.b,d.g))*2.-1.; vec3 w=vX*t.x+vZ*t.y; float sh=dot(w,vec3(uL.x,0.,uL.z))*1.6*on; vec3 dust=vec3(.42,.36,.29); float heat=uFade*exp(-uT*2.1);
  float a=max(ck*.93,clamp(-sh,0.,1.)*.55),l=clamp(sh,0.,1.)*(1.-ck); vec3 c=vec3(.004,.004,.006)*a+uKeyC*vec3(.50,.45,.38)*l*.16; a=max(a,l*.10); float pow1=d.a*on*(1.-ck)*exp(-uT*1.6)*.30; c+=dust*(uSkyC*.5+uKeyC*.16)*pow1; a=max(a,pow1);
  c+=uHot*ck*heat*(.65+.5*sin(uTime*11.+d.g*20.))+uHot*.10*d.a*on*heat; if(uFoe>.5) c+=PINK*ck*exp(-uT*4.)*.6; gl_FragColor=vec4(c,a)*uFade; }`;

// ---------- Dải chém ----------
// Hàng trong tấm: mực, đất đá, gió thép, lửa, vực thẳm. v từ đuôi (0) tới mép lưỡi (.9)
export const ROW = { hoa: 0, son: 1, giong: 2, 'giong+': 3, ho: 4, diep: 5 }; // diep: nét bút khô của Họa Sư nhưng in ba màu
const DAI_V = /* glsl */`varying vec2 vT; varying vec3 vW; varying float vF; void main(){ vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vF=smoothstep(1.6,4.8,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const DAI_F = HEAD + /* glsl */`uniform sampler2D tV; uniform float uFly,uRep; uniform int uRow; varying vec2 vT; varying vec3 vW; varying float vF;
void main(){ float u=vT.x,v=vT.y,head=mix(uQ*1.15,2.,uFly),age=head-u; if(age<0.) discard; float flow=mix(uQ*(uRow==3?.55:.25),uTime*1.2,uFly); float w=mix(pow(smoothstep(0.,uRow==0?.10:.32,age),.7),1.,uFly)*pow(smoothstep(0.,.26,u),.8)*pow(smoothstep(1.,.74,u),.8); v=.90+(v-.90)/max(w,.02); if(v<.01||v>.992) discard;
  vec2 q=vec2(u*uRep-flow+uSeed,((uRow==5?0.:float(uRow))+clamp(1.-(1.-v),.012,.988))/5.); vec2 dx=dFdx(vec2(u*uRep,v/5.)),dy=dFdy(vec2(u*uRep,v/5.)); vec4 d=textureGrad(tV,q,dx,dy); float eat=(1.-uFade),n=vn(vec2(u*uRep*30.+uSeed*9.,v*7.)); float a=d.a*smoothstep(eat*1.25-.22,eat*1.25+.10,.20+.72*v+.4*(n-.5)); if(a<.015) discard;
  vec3 V=normalize(cameraPosition-vW),g=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(g,V)<0.) g=-g; vec2 b=d.xy*2.-1.; vec3 N=normalize(g+normalize(cross(g,vec3(.2,1.,.1)))*b.x*1.2+vec3(0.,1.,0.)*b.y*.8); vec3 key=uKeyC*.30,amb=(uSkyC+uMidC*.6)*.42,c; float edge=exp(-abs(v-.905)*26.),al=a;
  if(uRow==0){ float wet=smoothstep(.45,.95,d.b); c=vec3(.009,.010,.015)+vec3(.13,.13,.15)*pow(max(dot(N,normalize(uL+V)),0.),14.)*1.6; float rim=smoothstep(.965,.985,v+.03*(n-.5)); c=mix(c,vec3(.90,.85,.74),rim*.9); c+=(uFoe>.5?PINK:vec3(1.5,.10,.035))*edge*.42*smoothstep(.35,.75,n); al=a*mix(.80,.97,wet); } // mực: chỗ ướt bóng, chỗ khô lộ thớ, mép viền giấy
  else if(uRow==5){ float w=v+.035*(vn(vec2(u*uRep*7.+uSeed,3.))-.5),li=.62+.5*max(dot(N,uL),0.); c=w>.955?vec3(.90,.83,.68):w>.70?vec3(.80,.045,.020):w>.44?vec3(1.02,.52,.055):vec3(.030,.27,.125); float k=min(min(abs(w-.955),abs(w-.70)),abs(w-.44)); c=mix(c*li,vec3(.014,.012,.015),smoothstep(.026,.014,k)+smoothstep(.055,.03,w)); if(uFoe>.5) c+=PINK*edge*.5; al=smoothstep(.10,.40,a)*.97; } // ba dải màu in, nét than ngăn giữa
  else if(uRow==1){ float st=step(.5,d.b); vec3 rock=mix(vec3(.20,.17,.13),vec3(.52,.47,.38),clamp(d.b*1.6-.8,0.,1.)); vec3 r=shine(rock,.8,0.,.9,N,V,1.,.3),s=vec3(.62,.52,.38)*(amb+key*(.4+.6*d.b)); c=mix(s,r,st); al=a*mix(.62,.98,st); c+=(uFoe>.5?PINK:vec3(.75,.95,.22))*edge*.34; } // đất đá
  else if(uRow==2){ vec3 st=mix(vec3(.13,.16,.21),vec3(.60,.70,.80),d.b*d.b); c=st*(amb*.9+key*(.5+.8*max(dot(N,uL),0.))); float ed=smoothstep(.84,.90,v)*smoothstep(.985,.93,v); c+=(uFoe>.5?vec3(1.9,.65,1.15):vec3(.62,.72,.86))*ed*.42; al=a*(.62+.30*ed); } // gió xé theo lưỡi thép
  else if(uRow==3){ float h=d.b*(1.15-.45*uQ)+.20*smoothstep(.6,.95,v); c=fire(h)*(uFoe>.5?vec3(1.,.5,.95):vec3(1.))*.80; float sm=smoothstep(.30,.08,h); c=mix(c,vec3(.03,.022,.02),sm); al=a*mix(.72,.45,sm); } // lửa
  else { vec3 nb=mix(vec3(.006,.002,.018),vec3(.17,.035,.36),smoothstep(.35,.85,d.b)); c=nb+mix(vec3(1.5,.32,.70),vec3(2.6,1.15,.34),smoothstep(.4,.9,v))*d.r*.62+vec3(1.7,1.6,2.1)*d.g*.9; c+=(uFoe>.5?PINK:vec3(2.3,.85,.22))*edge*.45; al=a*.92; } // vực thẳm: mây tối, sợi sáng, bụi sao
  al*=vF*smoothstep(0.,.10,uFade); c*=1.-.3*uDark; gl_FragColor=vec4(c*al,al); if(uRow==3) gl_FragColor.a*=.75; }`;

// ---------- Loé sáng mềm và quầng sáng hắt xuống sân ----------
const LOE_V = `uniform float uFlat; varying vec2 vT; void main(){ vT=position.xy+position.xz*uFlat*0.; vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; float s=length(modelMatrix[0].xyz); if(uFlat>.5){ vT=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(o+vec3(position.x,0.,-position.y)*s,1.); return; } vec4 m=viewMatrix*vec4(o,1.); m.xyz+=vec3(position.xy*s,s*.25); gl_Position=projectionMatrix*m; }`;
const LOE_F = HEAD + `uniform vec3 uHot; uniform float uFlat; varying vec2 vT; void main(){ float r=length(vT); float k=1.-uQ,g=exp(-r*r*(uFlat>.5?3.2:7.))*smoothstep(1.,.6,r); float core=uFlat>.5?0.:exp(-r*r*70.); vec3 c=uHot*(g*k*k*.52+core*k*1.1); gl_FragColor=vec4(c*uFade,0.); }`;

// ---------- Thú đã nặn: da, giáp, lông vẽ sẵn; chân, cánh, bờm, vòi cử động trong shader ----------
const LEG = 1, LOCK = 2, WING = 3, TAIL = 4, EAR = 5, TRUNK = 6;
const THU_V = NOISE + /* glsl */`uniform float uTime,uT,uQ,uSeed,uWave; uniform int uK; uniform vec4 uLeg[4]; uniform vec2 uWing; attribute vec4 aJ; varying vec3 vW,vP; varying vec2 vT; varying vec4 vJ; varying mat3 vM;
vec2 rot(vec2 q,float a){ float c=cos(a),s=sin(a); return vec2(q.x*c-q.y*s,q.x*s+q.y*c); }
void main(){ vec3 p=position; int k=int(aJ.x+.5); float i=aJ.y,wt=aJ.z/255.,v=aJ.w/255.; vT=uv; vP=position; vJ=vec4(aJ.x,i,wt,v); mat3 R=mat3(1.);
  if(k==${LEG}&&wt>.0){ vec4 g=uLeg[int(i+.5)]; float w=g.z+uT,fr=step(0.,g.y),big=uK==1?.5:1.,a=mix(.95*big*sin(w),fr>.5?-1.25:.95,uQ)*wt,b=mix(1.45*big*max(0.,sin(w+1.3)),fr>.5?1.9:.35,uQ)*smoothstep(.12,-.10,p.y-g.w)*wt; vec2 kn=vec2(g.w,g.y),h=g.xy; p.yz=rot(rot(p.yz-kn,b)+kn-h,a)+h; float c=cos(a+b),s=sin(a+b); R=mat3(1.,0.,0.,0.,c,s,0.,-s,c); }
  else if(k==${LOCK}){ p.x+=(sin(v*5.5-uTime*15.+i*1.9)*.16+sin(v*11.-uTime*22.+i)*.05)*v*uWave; p.y+=(sin(v*4.6-uTime*12.+i*2.7)*.17+.10*v)*v*uWave; }
  else if(k==${TAIL}){ p.y+=sin(uTime*18.+i)*.06*v; p.x+=sin(uTime*11.+i*1.3)*.05*v; }
  else if(k==${EAR}){ float f=sin(uTime*7.)*v; p.z+=.26*f; p.x+=sign(p.x)*.10*f; }
  else if(k==${WING}){ float s=sign(p.x),d=abs(p.x)-uWing.x,q=min(d,uWing.y),o=max(d-uWing.y,0.),f=uK==5?17.:26.,ph=uK==5?uT*f:uTime*f,a=(uK==5?.16:.35)+(uK==5?.78:.95)*sin(ph),b=a+(uK==5?.62:.7)*sin(ph-1.1),e=mix(a,b,smoothstep(uWing.y*.6,uWing.y*1.3,d))*s; p.x=s*(uWing.x+q*cos(a)+o*cos(b)); p.y+=q*sin(a)+o*sin(b); float c=cos(e),n=sin(e); R=mat3(c,n,0.,-n,c,0.,0.,0.,1.); }
  else if(k==${TRUNK}){ float s=v,ds=s/12.; vec2 q=vec2(0.); float th=0.; for(int j=0;j<=12;j++){ float x=(float(j)+.5)*ds; th=mix(1.42+.35*x-2.5*x*x*x,.35-3.3*x,uQ)+.16*sin(uTime*4.+x*4.)*x; if(j<12) q+=vec2(-sin(th),cos(th))*2.0*ds; } vec2 up=vec2(cos(th),sin(th)); vec3 o=p; p=vec3(o.x,vec2(2.36,2.02)+q+up*o.z); R=mat3(1.,0.,0.,0.,-sin(th),cos(th),0.,up.x,up.y); }
#ifdef MUC
  if(uK==4){ float c=.05*uQ; p.y-=c*p.z*p.z; float a=atan(2.*c*p.z),cs=cos(a),sn=sin(a); R=mat3(1.,0.,0.,0.,cs,sn,0.,-sn,cs); p.x+=.10*sin(p.z*1.3+uT*9.)*smoothstep(.6,-2.6,p.z); }
#endif
  vM=mat3(modelMatrix)*R; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const THU_F = HEAD + /* glsl */`uniform sampler2D tC,tN; uniform int uK; uniform vec3 uFeet[2]; uniform float uHot,uIron,uAlt,uEye,uSee; varying vec3 vW,vP; varying vec2 vT; varying vec4 vJ; varying mat3 vM;
void main(){ float D=distance(vW,cameraPosition); if(tan1(gl_FragCoord.xy)>smoothstep(uK==1?2.4:1.1,uK==1?5.:3.2,D)) discard;
  if(uSee>0.){ vec3 a=uFeet[0]-cameraPosition,b=uFeet[1]-cameraPosition,d=(dot(a,a)>dot(b,b)?a:b)+vec3(0.,1.05,0.),o=vW-cameraPosition; float k=clamp(dot(o,d)/dot(d,d),0.,1.),r=length((o-d*k)*vec3(1.,.8,1.)); if(k<.95&&tan1(gl_FragCoord.xy)<uSee*smoothstep(1.7*k+.1,.9*k,r)) discard; } // thứ đứng chắn trước mặt đối thủ thì khoét mờ quanh người đó
  float n1=fbm3(vP.zx*2.4+vP.y*1.7+uSeed),left=uFade-n1*1.1; if(left<0.) discard;
  vec4 t=texture2D(tC,vT); vec3 base=t.rgb,V=normalize(cameraPosition-vW),N=normalize(vM*(texture2D(tN,vT).xyz*2.-1.)); float nv=dot(N,V); if(nv<-.18) N=-N; nv=clamp(dot(N,V),0.,1.); float fr=pow(1.-nv,2.8); vec3 c;
#ifdef MUC
  // Tranh mực sống dậy: khối nặn thật nhưng sáng tối chia theo lớp mực loãng, có thớ giấy và nét viền
  float dk=t.a; if(uAlt>.5&&base.g>base.r*.55) dk=1.-dk; if(uK==4){ float ws=max(smoothstep(.50,-.05,vP.y)*.95,smoothstep(-.35,-1.6,vP.z)*.9)+smoothstep(.80,1.05,vP.y)*.35; dk=max(dk,smoothstep(.34,.72,ws*.75+(fbm3(vP.zy*5.+uSeed)-.5)*.9)); base*=vec3(.90,.84,.74); } float sat=smoothstep(.45,.75,(base.r-base.b)/max(base.r,.01)); float gr=vn(vW.xy*31.+vW.z*17.)*.5+vn(vP.zy*13.)*.5,nl=dot(N,uL)*.5+.5+.16*(gr-.5); float w1=smoothstep(.62,.50,nl),w2=smoothstep(.40,.26,nl);
  vec3 pap=base*(uSkyC*.36+uKeyC*.24)*1.06; pap=mix(pap,pap*vec3(.60,.62,.68),w1*.8*(1.-sat*.5)); pap=mix(pap,pap*vec3(.34,.36,.42),w2*.8); vec3 ink=vec3(.009,.010,.015)+vec3(.085,.095,.12)*smoothstep(.55,.95,nl)*(.5+gr)+uKeyC*.10*pow(max(dot(N,normalize(uL+V)),0.),26.);
  c=mix(pap,ink,dk); c=mix(c,vec3(.010,.011,.016),smoothstep(.34,.18,nv+.10*(gr-.5))*(1.-dk)*.9); vec3 rim=uFoe>.5?PINK*.95:mix(vec3(.95,.88,.74),vec3(1.3,.5,.2),.15)*.8; c+=rim*mix(fr,fr*fr,uFoe*(1.-dk))*mix(.16+uFoe*.6,1.,dk);
  if(uK==6){ vec2 e=vec2(abs(vP.x)-.225,length(vP.yz-vec2(.30,.52))); if(length(e)<.105&&base.r-base.b<.35&&abs(vP.x)>.15) c=mix(c*1.05,vec3(4.2,.42,.10),uEye*smoothstep(.10,.03,length(vP.yz-vec2(.31,.55)))); c=mix(c,vec3(3.2,.62,.12),uEye*uEye*smoothstep(.62,.30,n1+.2)*.6); }
  if(uK==4&&base.g>base.b*2.4&&base.g>.5) c=base*1.6;
  c=mix(vec3(.010,.011,.016),c,smoothstep(0.,.10,left+step(1.,uFade)));
#else
  float gold=smoothstep(.36,.48,base.g/max(base.r,.01))*smoothstep(.62,.40,base.b/max(base.r,.01))*smoothstep(.16,.32,base.r),hair=vJ.x>1.5&&vJ.x<2.5?1.:0.,g=t.a*uIron; float fe=uIron*(1.-hair)*(1.-smoothstep(.12,.30,base.r-base.b)); if(uIron<.5) gold*=step(vJ.x,2.5)*step(.5,1.-hair);
  if(uK==0&&uIron<.5&&hair<.5) base*=mix(vec3(.47,.44,.40),vec3(1.),smoothstep(.10,.35,base.r-base.b)); if(uK==1) base*=mix(.62,1.,smoothstep(.08,.25,base.r-base.b)); if(hair>.5) base*=.85; float ro=mix(mix(uK==1?.86:hair>.5?.85:.66,.40,fe),.30,gold),me=max(fe*.78,gold*.80);
  if(hair>.5&&uIron>.5&&uHot>.3&&vJ.y<20.){ float n=fbm3(vec2(vT.x*120.+vT.y*60.+vJ.y*3.7,vJ.w*4.2-uTime*5.)),q=.98-vJ.w*.92+1.75*(n-.46); if(q<.20) discard; c=fire(.12+q*.80)*(uFoe>.5?vec3(1.,.55,.95):vec3(1.))*.92; } // bờm cháy
  else { c=shine(base,ro,me,1.,N,V,1.,uK==1?.35:.25)*1.10; if(hair>.5) c=c*.80+base*uKeyC*.12*pow(max(1.-abs(dot(N,normalize(uL+V))-.72)*2.2,0.),3.); // lông bắt sáng thành dải
    if(uIron>.5){ float n=fbm3(vP.zy*5.-vec2(0.,uTime*1.8)),beat=.72+.28*sin(uTime*9.+vP.z*4.); c+=fire(.35+.55*n+.25*g)*smoothstep(.40,1.05,g*(.50+.8*n))*uHot*beat*.62; c+=vec3(.9,.16,.02)*uHot*.10*(1.-fe*.3); if(g>.92&&base.r>.8&&base.b<.2) c=mix(vec3(2.4,.8,.1),vec3(4.,2.,.5),uHot); }
    else if(t.a>.3) c+=(uFoe>.5?PINK*1.1:uK==7?vec3(.40,1.5,1.4):vec3(1.2,.95,.35))*smoothstep(.4,1.,t.a)*.55; }
  vec3 rm=uFoe>.5?PINK:uIron>.5?mix(vec3(.20,.34,.62),vec3(1.5,.45,.08),uHot):uK==7?vec3(.45,1.0,1.1):vec3(.85,.68,.36); c+=rm*fr*(uFoe>.5?.62:.24);
  c=mix(uIron>.5&&uHot>.3?vec3(2.9,.86,.12):uFoe>.5?PINK:uIron>.5?vec3(.42,.62,.95):uK==7?vec3(.5,1.6,1.5):vec3(1.3,1.0,.42),c,smoothstep(0.,.09,left+step(1.,uFade)));
#endif
  if(uLit[0].w>0.) c+=hat(vW,base,.5,uIron>.5?.6:.1,N,V,.12); c*=1.-.35*uDark; gl_FragColor=vec4(c,1.); }`;

// ---------- Núi đá ----------
const NUI_V = `attribute vec4 aO; varying vec3 vN,vW,vP,vG; varying float vA;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
  { float d=distance((modelMatrix*instanceMatrix[3]).xz,cameraPosition.xz); p.y*=mix(.22,1.,smoothstep(1.6,4.6,d)); } p=instanceMatrix*p; mat3 m=mat3(instanceMatrix); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); n=m*(n/s); vP=position*sqrt(s)+instanceMatrix[3].xyz*.37;
#else
  { vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); vP=position*s; n/=max(s*s,1e-4); }
#endif
  vG=normal; vA=aO.x; vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
const NUI_F = HEAD + /* glsl */`uniform sampler2D tD; uniform float uHot,uNear,uCrack,uGrain,uMist,uCool; varying vec3 vN,vW,vP,vG; varying float vA;
void main(){ vec3 vQ=vP*uGrain; if(tan1(gl_FragCoord.xy)>smoothstep(uNear,uNear*2.1+.6,distance(vW,cameraPosition))||vW.y<-.05) discard; float left=uFade<1.?uFade-fbm3(vQ.zx*1.4+vQ.y)*1.1:1.; if(left<0.) discard;
  vec3 n=normalize(vN),V=normalize(cameraPosition-vW);
#ifdef NHE
  // Máy yếu: đá mọc trong trận chỉ sống nửa giây nên lấy vân từ một mặt, bỏ rêu và các lớp nhiễu nhỏ
  vec3 g=abs(vG),d=texture2D(tD,(g.x>g.z?vQ.zy:vQ.xy)*.46).rgb; float hgt=d.b,ao=vA*(.45+.55*hgt),run=vn(vec2((vQ.x+vQ.z)*2.6,vQ.y*.35)); vec3 N=normalize(n+(g.x>g.z?vec3(0.,d.y-.5,d.x-.5):vec3(d.x-.5,d.y-.5,0.))*1.5),rock=mix(vec3(.205,.200,.190),vec3(.60,.565,.49),clamp(.25+hgt*.9,0.,1.))*(.72+.42*run)*(1.-.55*smoothstep(.36,.20,hgt)); rock=mix(rock,vec3(.10,.13,.045),smoothstep(.55,.85,N.y)*.8);
  vec3 c=shine(rock,.85,0.,ao,N,V,1.,.28)*mix(.38,1.08,vA)*mix(.55,1.,smoothstep(0.,.45,vW.y));
#else
  vec3 b=pow(abs(normalize(vG)),vec3(4.)); b/=b.x+b.y+b.z; vec3 q=vQ*.46; vec3 dx=texture2D(tD,q.zy).rgb,dy=texture2D(tD,q.xz).rgb,dz=texture2D(tD,q.xy).rgb; float hgt=dx.b*b.x+dy.b*b.y+dz.b*b.z; vec3 k=vec3(0.,dx.y-.5,dx.x-.5)*b.x+vec3(dy.x-.5,0.,dy.y-.5)*b.y+vec3(dz.x-.5,dz.y-.5,0.)*b.z; if(uCool>0.){ vec3 p=vP*.24,ex=texture2D(tD,p.zy+.3).rgb,ey=texture2D(tD,p.xz+.3).rgb,ez=texture2D(tD,p.xy+.3).rgb; hgt=hgt*.5+.5*(ex.b*b.x+ey.b*b.y+ez.b*b.z); k=k*.7+(vec3(0.,ex.y-.5,ex.x-.5)*b.x+vec3(ey.x-.5,0.,ey.y-.5)*b.y+vec3(ez.x-.5,ez.y-.5,0.)*b.z)*.8; } // núi lớn trong đoạn phim: thêm một lớp thớ đá nhỏ
  vec3 N=normalize(n+k*1.5);
  float big=fbm3(vQ.xz*.55+vQ.y*.4),run=vn(vec2((vQ.x+vQ.z)*2.6,vQ.y*.35)); vec3 rock=mix(vec3(.205,.200,.190),vec3(.60,.565,.49),clamp(.25+hgt*.9*(.5+big),0.,1.)); rock=mix(rock,vec3(.44,.31,.19),smoothstep(.52,.75,big)*.45); rock*=.72+.42*run; rock=mix(rock,dot(rock,vec3(.33))*vec3(.62,.84,.96),uCool); float cut_=smoothstep(.36,.20,hgt); rock*=1.-.55*cut_;
  float up=smoothstep(.42,.80,N.y+.45*(vn(vQ.xz*4.+vQ.y*3.)-.5)+.25*(1.-vA)),gr=vn(vQ.xz*17.)*.6+vn(vQ.xz*41.)*.4; vec3 moss=mix(vec3(.040,.062,.020),vec3(.185,.225,.070),gr)*(.7+.6*hgt); up=max(up,uCool*smoothstep(.50,.66,fbm3(vP.xz*.35+vP.y*.22+7.)+.16*N.y+.10*(gr-.5))*.9); rock=mix(rock,moss*mix(1.,.8,uCool),up*.92);
  float ao=vA*(.45+.55*hgt); vec3 c=shine(rock,mix(.82,.95,up),0.,ao,N,V,1.,.28)*mix(.38,1.08,vA)*mix(.55,1.,smoothstep(0.,.45,vW.y));
#endif
  float ck=smoothstep(.30,.12,hgt)*smoothstep(1.7,.0,vW.y-.8*uHot); c+=(uFoe>.5?PINK*1.3:vec3(1.35,.95,.28))*ck*uHot*.55; float br=uCrack>0.?smoothstep(.035,.0,voro(vP.xy*.9+vP.z*.6).y)*uCrack:0.; c=mix(c,vec3(.006),br*.9); c+=vec3(1.5,1.1,.3)*br*uHot*.5; // đỡ đạn thì nứt dần
  float fr=pow(1.-clamp(dot(N,V),0.,1.),3.); c+=(uFoe>.5?PINK*.75:vec3(.40,.42,.36)*.5)*fr; c=mix(uFoe>.5?PINK:vec3(1.2,1.,.5),c,smoothstep(0.,.08,left+step(1.,uFade))); c=mix(c,vec3(.86,.83,.76),uMist*(1.-exp(-max(distance(vW,cameraPosition)-12.,0.)*.016)*smoothstep(-2.,34.,vW.y))); c*=1.-.35*uDark; if(uLit[0].w>0.) c+=hat(vW,rock,.8,0.,N,V,.12); gl_FragColor=vec4(c,1.); }`;

// ---------- Bộ đồ nghề ----------
const LEGS = { steed: [[1.36, 0.7, 0, 0.76], [1.4, -0.8, 2.7, 0.76], [1.36, 0.7, 0.55, 0.76], [1.4, -0.8, 3.25, 0.76]] }; LEGS.iron = LEGS.steed; LEGS.bach = [[0.48, 0.3, 0, 0.22], [0.48, 0.3, 0.6, 0.22], [0.5, -0.46, 2.7, 0.22], [0.5, -0.46, 3.3, 0.22]];
const KIND = { steed: 0, iron: 0, tusker: 1, cock: 2, giao: 3, cot: 3, riu: 3, ten: 3, thap: 3, gian: 3, thanh: 3, quy: 3, bach: 7, tiger: 4, crane: 5, head: 6 };
export function createChung(A, T) {
  const { scene, temp, set, lay, who: W = {} } = T, stone = [V(0.235, 0.135, 0.095), V(0.60, 0.555, 0.465), V(0.19, 0.165, 0.27)], tmp = V();
  // Màu đá bật lên theo miền sân đang đứng: sơn mài nâu đỏ, giấy xám ngà, đá đêm tím
  const NORM = [[0, 1], [-0.866, -0.5], [0.866, -0.5]], land = (x, z) => { let k = 0, b = -1e9; NORM.forEach(([a, c], i) => { const s = x * a + z * c + U.uBias.value.getComponent(i); if (s > b) { b = s; k = i; } }); return k; };
  const DIRT = [V(0.50, 0.42, 0.33), V(0.50, 0.46, 0.39), V(0.42, 0.38, 0.55)];
  // Bể thể hiện: ghi vòng tròn, chỉ gửi phần vừa đổi
  const pool = (geo, N, names, m, order) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const at = names.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); at[0].array.fill(-99); g.instanceCount = 1; m.geometry = g; m.renderOrder = order; m.visible = false; scene.add(m); let head = 0, top = 0, until = 0;
    return { m, put(rows, life) { const i = head; head = (head + 1) % N; top = Math.max(top, i + 1); g.instanceCount = top; rows.forEach((r, k) => { at[k].array.set(r, i * 4); at[k].addUpdateRange(i * 4, 4); at[k].needsUpdate = true; }); until = Math.max(until, U.uTime.value + life); m.visible = true; }, tick() { if (m.visible && U.uTime.value > until) { m.visible = false; head = top = 0; } }, clear() { until = head = top = 0; m.visible = false; } }; };
  const cells = [A.may.cuon, A.may.no, A.may.luoi], bufs = [];
  const may = pool(FACE, LITE ? 220 : 420, ['aP', 'aV', 'aK', 'aG', 'aC'], mesh(FACE, MAY_V, MAY_F, PRE, { tM: { value: A.tex.may }, uCell: { value: cells.map((c) => new THREE.Vector4(c.u, c.v, c.y, c.n)) }, uCols: { value: cells.map((c) => c.c) }, uSizeC: { value: cells.map((c) => V(c.wide, c.tall, c.T)) } }), 5);
  const tang = pool(A.geo.tang0, LITE ? 150 : 300, ['aP', 'aV', 'aS', 'aR', 'aC'], mesh(A.geo.tang0, TANG_V, TANG_F, { side: THREE.FrontSide }, { tD: { value: A.tex.da } }), 0);
  const few = () => (OPT.calm ? 0.6 : 1) * OPT.sparks, count = (n) => { const q = n * few() * (LITE ? 0.7 : 1); return Math.floor(q) + (Math.random() < q % 1 ? 1 : 0); };
  const R = (a) => (Array.isArray(a) ? a[0] + (a[1] - a[0]) * Math.random() : a);
  // Phun n cụm khói lửa. style: loại, at: tâm, box: độ rải, v: vận tốc chung, speed: toả đều, size: đường kính lúc đầu, grow: nở thêm mấy lần
  const puff = (n, style, { at, box = 0.3, v = [0, 0, 0], speed = [0.3, 1.5], up = false, life = [0.6, 1.2], size = [0.6, 1.2], grow = 1.2, g = 0, drag = 2.2, spin = 0.5, sheet = 'cuon', foe = false, tint, hot = 1, raw = false } = {}) => {
    n = raw ? n : count(n); if (style === SMOKE && W.k?.khoi) { style = STEAM; tint = W.k.khoi; } const c = tint ?? W.k?.bui ?? DIRT[land(at[0], at[2])], hue = (foe ? 1 : 0) + 2 * (W.k?.sac ?? 0);
    for (let i = 0; i < n; i++) { const a = rnd(2 * PI), y = up ? rnd() : rnd(-1, 1), q = Math.sqrt(1 - y * y), s = R(speed), L = R(life), b = () => (Math.random() - 0.5) * 2 * box; may.put([[at[0] + b(), Math.max(0.05, at[1] + b() * (sheet === 'cuon' ? 1 : 0)), at[2] + b(), U.uTime.value], [C(a) * q * s + v[0], y * s + v[1], S(a) * q * s + v[2], L], [R(size), style, rnd(), grow], [g, sheet === 'cuon' ? rnd(-spin, spin) : rnd(-spin, spin) * 0.3, drag, SHEET[sheet]], [style === SMOKE || style === INK ? hot : c.x, c.y, c.z, hue]], L); }
  };
  // Cú nổ sát đất: tờ nổ lớn dựng đứng cộng vành cụm toả ra
  const blast = (p, r, style, { foe = false, life = 0.95, tint, hot = 1, ringN = 9, high = 1 } = {}) => { if ((p.y ?? 0) > 1.2) return puff(6, style, { at: [p.x, p.y + 0.6, p.z], size: [r * 0.5, r * 0.9], speed: [1, 3], foe, tint, hot }); const y = p.y ?? 0; if (style !== NEBULA) puff(1, style, { at: [p.x, y, p.z], box: 0, speed: 0, life, size: r * 1.05 * high, grow: 0.12, sheet: 'no', spin: 0, foe, tint, hot, raw: true }); const n = count(ringN); for (let i = 0; i < n; i++) { const a = (i + rnd()) / n * 2 * PI, s = r * rnd(1.9, 2.8); puff(1, style, { at: [p.x + S(a) * r * 0.25, y + 0.25, p.z + C(a) * r * 0.25], box: 0.1, v: [S(a) * s, rnd(0.3, 1), C(a) * s], speed: 0, life: [0.55, 1.05], size: [r * 0.26, r * 0.42], grow: 1.5, drag: 2.6, foe, tint, hot, raw: true }); } };
  // Đá văng. pow: sức bật, v: hướng văng chung
  const rubble = (n, p, pow = 1, { v = [0, 0, 0], size = [0.10, 0.30], box = 0.6, up = [3.5, 8], out = [1.5, 6.5], glow = 0, tint } = {}) => { const c = tint ?? W.k?.da ?? stone[land(p.x, p.z)]; glow ||= W.k?.than ?? 0; glow += 10 * (W.k?.sac ?? 0); n = count(n); for (let i = 0; i < n; i++) { const a = rnd(2 * PI), o = R(out) * pow, s = R(size) * (0.7 + 0.3 * pow) * (Math.random() < 0.12 ? 1.7 : 1), L = rnd(1.1, 2.1), k = rnd(0.75, 1.2); tang.put([[p.x + rnd(-box, box), Math.max(0.12, (p.y ?? 0) + 0.15), p.z + rnd(-box, box), U.uTime.value], [S(a) * o + v[0], R(up) * Math.sqrt(pow) + v[1], C(a) * o + v[2], L], [s * rnd(0.8, 1.3), s * rnd(0.6, 1), s * rnd(0.8, 1.3), 0], [rnd(), rnd(6, 16) * (Math.random() < 0.5 ? -1 : 1), 0, glow], [c.x * k, c.y * k, c.z * k, rnd()]], L); } };
  // Sỏi đá nhấc lên khỏi mặt sân quanh p, bán kính r, cao h trong L giây
  const lift = (n, p, r, h = 1.6, L = 0.5, { glow = 0 } = {}) => { const c = W.k?.da ?? stone[land(p.x, p.z)]; glow ||= W.k?.than ?? 0; glow += 10 * (W.k?.sac ?? 0); n = count(n); for (let i = 0; i < n; i++) { const a = rnd(2 * PI), q = r * Math.sqrt(rnd(0.1, 1)), s = rnd(0.05, 0.17), k = rnd(0.75, 1.2); tang.put([[p.x + S(a) * q, 0.03, p.z + C(a) * q, U.uTime.value], [-S(a) * q * 0.3, h * rnd(0.5, 1.1), -C(a) * q * 0.3, L * rnd(0.7, 1.2)], [s * rnd(0.8, 1.3), s, s * rnd(0.8, 1.3), 2], [rnd(), rnd(3, 9), 0, glow], [c.x * k, c.y * k, c.z * k, rnd()]], L * 1.3); } };
  // Phiến sân bật lên quanh điểm va, nằm nghiêng rồi chìm xuống
  const slabs = (p, r, { n = 9, life = 2.2, high = 1, glow = 0, tint, from = 0.55 } = {}) => { if ((p.y ?? 0) > 0.4) return; const c = tint ?? W.k?.da ?? stone[land(p.x, p.z)]; glow ||= W.k?.than ?? 0; glow += 10 * (W.k?.sac ?? 0); n = Math.max(3, Math.round(n * (LITE ? 0.8 : 1))); for (let i = 0; i < n; i++) { const a = (i + rnd(0.7)) / n * 2 * PI, q = r * rnd(from, 1), s = r * rnd(0.16, 0.30), k = rnd(0.7, 1.05); if (Math.hypot(p.x + S(a) * q, p.z + C(a) * q) > 29.6) continue; tang.put([[p.x + S(a) * q, 0, p.z + C(a) * q, U.uTime.value + 0.03 * q / r], [S(a), rnd(0.35, 0.85), C(a), life * rnd(0.8, 1.1)], [s * rnd(0.8, 1.3), Math.min(0.42, s * 0.55) * high, s * rnd(0.7, 1.1), 1], [rnd(), rnd(0.35, 0.95), 0, glow], [c.x * k, c.y * k, c.z * k, rnd()]], life * 1.2); } };
  const HOTS = { son: [0.55, 0.40, 0.08], giong: [0.30, 0.17, 0.07], 'giong+': [2.4, 0.62, 0.08], hoa: [0.9, 0.05, 0.02], ho: [1.5, 0.45, 0.22], loi: [0.35, 0.95, 2.6], cao: [1.9, 0.62, 0.10], ly: [0.25, 1.2, 1.2], lac: [2.6, 0.5, 0.05] };
  const nen = (k, w, h, hot, foe) => { const m = mesh(k ? STRIP : QUAD, NEN_V, NEN_F, PRE, { tN: { value: A.tex.nen }, uK: { value: k }, uR: { value: new THREE.Vector2(w, h) }, uHot: { value: V(...hot) } }, 2); set(m, 'uFoe', foe ? 1 : 0); return m; };
  const scar = (id, p, r, life = 3.6, { foe = false, hot } = {}) => { if ((p.y ?? 0) > 0.6) return; const m = nen(0, r * 1.45, r * 1.45, hot ?? W.k?.nut ?? HOTS[id] ?? HOTS.son, foe); m.position.set(p.x, 0.052, p.z); m.rotation.y = rnd(6.3); temp(m, life, (_, k) => { set(m, 'uT', k * life); set(m, 'uFade', 1 - ease((k - 0.6) / 0.4)); }); };
  const rip = (id, p, dx, dz, len, w = 1.1, life = 3.2, delay = 0, { foe = false, hot } = {}) => { if ((p.y ?? 0) > 0.4) return; const m = nen(1, w * 1.5, len, hot ?? W.k?.nut ?? HOTS[id] ?? HOTS.son, foe); m.position.set(p.x, 0.055, p.z); m.rotation.y = Math.atan2(dx, dz); temp(m, life, (_, k) => { set(m, 'uT', k * life); set(m, 'uFade', 1 - ease((k - 0.6) / 0.4)); }, { delay }); };
  const REP = { arc: 0.55, wide: 0.7, ring: 1, fly: 0.5 };
  const dai = (geo, id, foe, { fly = false, rep } = {}) => { const m = mesh(CUT_GEO[geo] ?? geo, DAI_V, DAI_F, PRE, { tV: { value: A.tex.dai }, uFly: { value: fly ? 1 : 0 }, uRep: { value: rep ?? REP[geo] ?? 1 }, uRow: { value: ROW[W.k?.dai ?? id] ?? 0 } }, 6); set(m, 'uFoe', foe ? 1 : 0); return m; };
  // Một nhát chém: một lưỡi chính, một lớp mỏng chạy sau. Cùng tham số với bản cũ
  const cut = (id, foe, p, yaw, { r = 3, tilt = 0, flip = 1, geo = 'arc', life = 0.44, sweep = 0.32, pitch = 0, y = 1.35, follow, delay = 0, grow = 0.12, echo = true } = {}) => {
    const g = new THREE.Group(), L = []; for (let i = 0; i < (echo ? 2 : 1); i++) { const o = W.k?.luoi?.(geo, foe) ?? dai(geo, id, foe, { rep: REP[geo] * (i ? 1.35 : 1) }), q = r * (1 - i * 0.18); lay(o, yaw, tilt + i * 0.15 * flip, q, pitch); o.scale.set(flip * q, q, q); g.add(o); L.push(o); }
    temp(g, life, (_, k) => { const f = follow?.() ?? p; g.position.set(f.x, (f.y ?? 0) + y, f.z); g.rotation.y = yaw; g.scale.setScalar(1 + grow * k); L.forEach((o, i) => { set(o, 'uQ', 1 - (1 - clamp((k - i * 0.05) / sweep)) ** 2.2); set(o, 'uFade', (1 - ease((k - sweep - 0.04) / (0.96 - sweep))) * (i ? 0.7 : 1)); }); }, { delay }); return g;
  };
  // Loé sáng: quầng mềm trước máy quay, thêm một quầng hắt xuống sân nếu sát đất
  const loe = (x, y, z, s, hot = [2.6, 1.5, 0.6], life = 0.16) => { den(x, Math.max(0.7, y), z, 2.5 + s * 3.2, hot.map((c) => c * (0.35 + 0.16 * s)), life * 2.4); const k = OPT.calm ? 0.35 : 1, mk = (flat, q, h) => { const m = mesh(FACE, LOE_V, LOE_F, { ...PRE, depthTest: !flat ? true : true }, { uHot: { value: V(...hot) }, uFlat: { value: flat } }, flat ? 3 : 7); m.position.set(x, h, z); m.scale.setScalar(q); set(m, 'uFade', k * (flat ? 0.55 : 1)); temp(m, life * (flat ? 1.8 : 1), (_, e) => set(m, 'uQ', e)); }; const q = Math.min(s, 2.4 + (s - 2.4) * 0.45); mk(0, q * 0.8, y); if (y < 3.2) mk(1, q * 1.9, 0.07); };
  // Thú: cùng tên uniform với bản cũ (uT nhịp chạy, uQ dáng, uHot độ cháy, uFade tan) nên thay thẳng được
  const thu = (P, k, { foe = false, alt = 0, hot = 0, see = 0 } = {}) => { const ink = k === 'tiger' || k === 'crane' || k === 'head', m = new THREE.Mesh(P.geo[k], new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: ink ? { MUC: 1 } : {}, vertexShader: THU_V, fragmentShader: THU_F, uniforms: uni({ tC: { value: P.mau }, tN: { value: P.huong }, uK: { value: KIND[k] }, uHot: { value: hot }, uIron: { value: k === 'iron' ? 1 : 0 }, uAlt: { value: alt }, uSee: { value: see }, uFeet: U.uFeet, uEye: { value: 0 }, uWave: { value: 1 }, uWing: { value: k === 'crane' ? new THREE.Vector2(0.1, 0.8) : new THREE.Vector2(0.12, 0.55) }, uLeg: { value: (P.legs?.[k] ?? LEGS[k] ?? LEGS.steed).map((q) => new THREE.Vector4(...q)) } }) })); m.frustumCulled = false; set(m, 'uFoe', foe ? 1 : 0); return m; };
  const nui = (geo, foe, { n = 0, near = 1.1, nhe = false } = {}) => { const mt = new THREE.ShaderMaterial({ side: nhe && LITE ? THREE.FrontSide : THREE.DoubleSide, defines: nhe && LITE ? { NHE: 1 } : {}, vertexShader: NUI_V, fragmentShader: NUI_F, uniforms: uni({ tD: { value: A.tex.da }, uHot: { value: 0 }, uNear: { value: near }, uCrack: { value: 0 }, uGrain: { value: 1 }, uMist: { value: 0 }, uCool: { value: 0 } }) }), m = n ? new THREE.InstancedMesh(geo, mt, n) : new THREE.Mesh(geo, mt); m.frustumCulled = false; set(m, 'uFoe', foe ? 1 : 0); return m; };
  // Đổi hạt kiểu cũ sang chất liệu mới. Trả về true là đã vẽ xong
  const K = T.KIND, SOOT = { son: DUST, giong: DUST, 'giong+': SMOKE, hoa: INK, ho: NEBULA, thuy: STEAM, loi: DUST, cao: DUST, ly: STEAM, lac: SMOKE }, STEAMY = V(0.62, 0.80, 0.86), GLOW = { son: [1.9, 1.55, 0.7], giong: [1.7, 1.75, 1.9], 'giong+': [3.0, 1.25, 0.28], hoa: [1.35, 1.2, 1.0], ho: [2.5, 1.15, 0.6], thuy: [0.9, 1.7, 1.8], loi: [0.9, 1.6, 3.0], cao: [2.6, 1.5, 0.5], ly: [0.7, 1.9, 1.8], lac: [3.0, 0.95, 0.16] };
  const swap = (n, kind, o, who) => {
    if (o.inward) return false; const c = (q) => ({ at: o.at, box: o.box ?? 0.1, v: o.v ?? [0, 0, 0], speed: o.speed ?? [1, 4], up: o.up, foe: who.foe, ...q });
    if (kind === K.SMOKE || (kind === K.FOAM && (who.id === 'son' || who.id === 'giong'))) { const st = SOOT[who.id] ?? DUST, [a, b] = o.size ?? [0.5, 1]; puff(n * 0.42, st, c({ life: [o.life[0] * 0.9, o.life[1] * 1.15], size: [a * 0.95, b * 1.25], grow: 1.1, tint: st === STEAM ? STEAMY : undefined, hot: 0 })); return true; }
    if (kind === K.INK && who.id === 'hoa' && n >= 2 && (o.size?.[1] ?? 0) > 0.23) { puff(n * 0.09, INK, c({ v: (o.v ?? [0, 0, 0]).map((q) => q * 0.35), speed: [0.2, 1.4], life: [0.35, 0.8], size: [0.45, 1], grow: 1.5, hot: 0 })); return false; }
    if (kind === K.SHARD) { rubble(n * 0.5, { x: o.at[0], y: o.at[1] - 0.15, z: o.at[2] }, 1, { v: o.v ?? [0, 0, 0], out: [0, (o.speed?.[1] ?? 4) * 0.7], up: [0.5, 3], size: [o.size[0] * 0.9, o.size[1] * 0.75], box: o.box ?? 0.3, glow: who.id === 'giong+' ? 0.7 : 0 }); return true; }
    if (kind === K.MOSS) { puff(n * 0.16, DUST, c({ v: (o.v ?? [0, 0, 0]).map((q) => q * 0.6), life: [0.3, 0.6], size: [0.35, 0.8], grow: 1.4 })); rubble(n * 0.16, { x: o.at[0], y: o.at[1], z: o.at[2] }, 1, { v: (o.v ?? [0, 0, 0]).map((q) => q * 0.7), out: [0, 3], up: [0, 3], size: [0.05, 0.13], box: 0.3 }); return true; }
    if (kind === K.EMBER && (who.id === 'giong+' || who.id === 'giong') && (o.size?.[1] ?? 0) > 0.29) { puff(n * ((o.g ?? 0) < 0 ? 0.36 : 0.16), FIRE, c({ life: [o.life[0] * 0.8, o.life[1] * 0.8], size: [o.size[0] * 1.6, o.size[1] * 2.1], grow: 1.3, g: Math.min(o.g ?? 0, 0) * 0.4 })); T.raw(n * 0.55, kind, { ...o, size: [0.05, 0.16] }); return true; }
    if (kind === K.EMBER && !o.shrunk) { T.raw(n, kind, { ...o, size: [Math.min(o.size?.[0] ?? 0.05, 0.10), Math.min((o.size?.[1] ?? 0.14) * 0.8, 0.24)], shrunk: 1 }); return true; }
    if (kind === K.GOLD && !o.shrunk && n > 3) { T.raw(n * 0.35, kind, { ...o, shrunk: 1 }); return true; }
    if (kind === K.GUST && !o.shrunk) { T.raw(n * 0.22, kind, { ...o, size: [(o.size?.[0] ?? 0.5) * 0.6, (o.size?.[1] ?? 1.4) * 0.6], shrunk: 1 }); return true; }
    if (kind === K.SPARK && !o.shrunk) { T.raw(n * 0.5, kind, { ...o, size: [(o.size?.[0] ?? 0.5) * 0.7, (o.size?.[1] ?? 1.4) * 0.75], shrunk: 1 }); return true; }
    return false;
  };
  const flash = (x, y, z, s, who) => loe(x, y, z, s * 0.9, who.foe ? [2.3, 0.75, 1.3] : W.k?.loe ?? GLOW[who.id] ?? GLOW.son);
  // Trúng đòn: mỗi tướng bật ra đúng chất của mình
  const hit = (e, f, id, foe, lean) => {
    if (!SOOT[id] && SOOT[id] !== 0) return false; const big = e.dmg >= 90, mid = e.dmg >= 28, k = foe ? -1 : 1, an = -lean * k + (Math.random() - 0.5) * 0.25, l = Math.hypot(e.x - f.x, e.z - f.z) || 1, ux = (e.x - f.x) / l, uz = (e.z - f.z) / l, at = [e.x, e.y, e.z], p = { x: e.x, y: e.y, z: e.z }, w = big ? 1.7 : mid ? 1.1 : 0.7, v = [ux * 5 * w, 1.6, uz * 5 * w];
    T.streak(id, foe, e.x, e.y, e.z, an, big ? 3.4 : mid ? 2.2 : 1.3, big ? 0.18 : mid ? 0.11 : 0.07, big ? 0.24 : 0.15); loe(e.x, e.y, e.z, big ? 2.2 : mid ? 1.2 : 0.7, foe ? [2.3, 0.75, 1.3] : W.k?.loe ?? GLOW[id], big ? 0.2 : 0.12);
    puff(big ? 7 : mid ? 4 : 2, id === 'giong+' ? FIRE : SOOT[id], { at, v, box: 0.2, speed: [0.5, 2.5], life: [0.3, 0.7], size: [0.35 * w, 0.7 * w], grow: 1.6, foe, hot: 1 });
    if (id === 'son') rubble(big ? 14 : mid ? 7 : 3, p, w * 0.8, { v: v.map((q) => q * 0.8), box: 0.2, size: [0.06, 0.18], up: [1, 4], out: [0.5, 3] });
    else if (id === 'hoa') T.raw(big ? 44 : mid ? 22 : 9, K.INK, { at, box: 0.2, v: [ux * 8, 2.4, uz * 8], speed: [1, 6 * w], life: [0.3, 0.8], size: [0.07, 0.30], g: 14 });
    else if (id === 'ho') T.raw(big ? 26 : mid ? 12 : 5, K.STAR, { at, box: 0.1, v: [ux * 3, 0.5, uz * 3], speed: [1, 6 * w], life: [0.25, 0.7], size: [0.06, 0.22], g: 0 });
    else T.raw(big ? 26 : mid ? 13 : 6, K.SPARK, { at, box: 0.1, v: [ux * 6, 2, uz * 6], speed: [2, 8 * w], life: [0.15, 0.4], size: [0.3, 0.9], g: 12 });
    return true;
  };
  return { A, ROW, stoneGeo: (() => { const t = A.geo.tang0.clone(); t.computeBoundingSphere(); const k = 1 / t.boundingSphere.radius, c = t.boundingSphere.center; return t.translate(-c.x, -c.y, -c.z).scale(k, k, k); })(), swap, flash, hit, puff, blast, rubble, lift, slabs, scar, rip, cut, dai, loe, thu, nui, nen, land, stone, DIRT, count, tick() { may.tick(); tang.tick(); }, clear() { may.clear(); tang.clear(); }, moi: () => [nen(0, 1, 1, [1, 1, 1], false), dai('arc', 'son', false), mesh(FACE, LOE_V, LOE_F, { ...PRE, depthTest: true }, { uHot: { value: V() }, uFlat: { value: 0 } }, 7)], warm() { return [...[may.m, tang.m].map((m) => new THREE.Mesh(m.geometry, m.material)), ...this.moi()]; } };
}
