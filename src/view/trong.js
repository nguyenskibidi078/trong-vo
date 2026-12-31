// Mặt trống trời: đúng hoa văn mặt trống đồng của sân, khắc bằng sét. Treo trên cao thì là mặt trống sắp bị giáng, đóng xuống sân thì là dấu nung còn rực
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';

const QUAD = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const VERT = `varying vec2 vP; varying vec3 vW; void main(){ vP=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`uniform sampler2D uPat; uniform float uTime,uQ,uHit,uFade,uFoe,uSpan,uSeed; uniform int uK; varying vec2 vP; varying vec3 vW;
vec3 lam(float h){ vec3 a=uFoe>.5?vec3(.30,.02,.34):vec3(.16,.05,.62),b=uFoe>.5?vec3(1.6,.22,.80):vec3(.10,.50,2.1),d=uFoe>.5?vec3(2.4,1.5,2.1):vec3(1.5,2.3,3.1); return h<.5?mix(a,b,h*2.):mix(b,d,h*2.-1.); }
mat2 xoay(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
void main(){ float r=length(vP); if(r>1.) discard; if(uK==1&&length(vW.xz)>30.2) discard; float a=atan(vP.y,vP.x),px=fwidth(r);
  // mỗi vành hoa văn tự quay một chiều, vành trong quay nhanh hơn
  float v=r<.30?0.:r<.436?1.:r<.80?2.:3.,sp=uK==1?0.:(mod(v,2.)<.5?1.:-1.)*(.9-.2*v)*(1.+3.*uQ*uQ); vec2 q=xoay(uTime*sp*.35+v*1.3)*vP*uSpan; float pat=textureGrad(uPat,.5+.5*q,dFdx(vP)*uSpan*.35,dFdy(vP)*uSpan*.35).r;
  float vien=0.; for(int i=0;i<4;i++){ float R=i==0?.30:i==1?.436:i==2?.80:.985; vien=max(vien,smoothstep(.012+px,.004,abs(r-R))); }
  float line=max(smoothstep(.18,.62,pat),vien),n=fbm3(vP*5.+uSeed+uTime*.4); vec3 c; float al;
  if(uK==0){ // treo trên trời: vành ngoài sáng trước, lửa điện dồn dần vào ngôi sao giữa mặt trống
    float on=smoothstep(1.06-uQ*1.1,1.0-uQ*1.1+.16,r+.06),star=smoothstep(.17,.0,r)*uQ*uQ; float fl=.8+.2*sin(uTime*40.+r*30.); c=vec3(.006,.008,.026)*(1.-line)+lam(.30+.22*on+.12*uHit)*line*(.18+.72*on*fl+.40*uHit)+lam(.7)*star*(.7+.6*uHit); c+=lam(.18)*smoothstep(.72,1.,r)*(.25+.6*n)*(.4+uQ); al=(.62+.30*line)*smoothstep(1.,.985,r); }
  else { // nung xuống sân: loang từ tâm ra, nguội từ trắng xanh qua chàm rồi tắt từng mảng
    float w=clamp(uHit,0.,1.),on=smoothstep(w+.02,w-.05,r),front=exp(-abs(r-w)*26.)*step(w,.995); float heat=clamp(1.-uQ*(1.25+.7*n),0.,1.),tan=smoothstep(uQ*1.1-.15,uQ*1.1+.05,n+.25); c=lam(.08+.62*heat*heat)*line*on*tan*(.12+1.05*heat)+lam(.6)*front*.9*(1.-uQ); al=(.42*(1.-uQ)*on*(1.-.5*line)+line*on*tan*.65); c+=lam(.05)*on*(1.-uQ)*.10; }
  gl_FragColor=vec4(c,al)*uFade; }`;
// k 0: treo trên trời, 1: nung xuống sân. span 0,55: lấy từ ngôi sao ra tới vành chim Lạc, các vành quay ở trên khớp đúng số này
export function trong(k, r, foe, span = 0.55) {
  const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG, uniforms: shared({ uK: { value: k }, uQ: { value: 0 }, uHit: { value: 0 }, uFade: { value: 1 }, uFoe: { value: foe ? 1 : 0 }, uSpan: { value: span }, uSeed: { value: Math.random() * 9 } }) }));
  m.scale.setScalar(r); m.renderOrder = k ? 2 : 4; m.frustumCulled = false; if (k) m.position.y = 0.058; return m;
}
// Chim Lạc bằng sét: cắt đúng một con chim trên vành ngoài mặt trống, gập cánh hình chữ V cho nhìn từ sau lưng vẫn ra dáng chim. Mũi hướng +z
const CANH = new THREE.PlaneGeometry(2, 2, 16, 6).rotateX(-Math.PI / 2);
const CHIM_V = `uniform float uTime,uQ; varying vec2 vB; varying vec3 vW; void main(){ vB=vec2(position.z*1.08,position.x*.70); vec3 p=vec3(position.x,abs(position.x)*(.50+.22*sin(uTime*26.))*(1.-uQ*.5),position.z*1.35); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const CHIM_F = NOISE + /* glsl */`uniform sampler2D uPat; uniform float uTime,uQ,uFade,uFoe,uSeed; varying vec2 vB; varying vec3 vW;
float net(vec2 b){ return texture2D(uPat,vec2(.5-.064*b.x,.861+.064*b.y)).r; }
void main(){ float m=smoothstep(.25,.6,net(vB))*step(abs(vB.y),.67)*step(abs(vB.x),1.07)*smoothstep(.95,.70,abs(vB.y)+.25*max(vB.x,0.)),n=fbm3(vB*4.+vec2(-uTime*5.,uSeed)); if(m<.02||n<uQ*1.1-.1) discard; vec2 e=vec2(.05,0.); float ed=1.-min(min(net(vB+e),net(vB-e)),min(net(vB+e.yx),net(vB-e.yx))); vec3 lo=uFoe>.5?vec3(.55,.03,.45):vec3(.07,.12,.95),hi=uFoe>.5?vec3(2.4,.75,1.6):vec3(.40,1.25,3.1),wh=vec3(2.4,2.8,3.3);
  float soi=smoothstep(.56,.72,vn(vec2(vB.x*3.-uTime*14.,vB.y*9.+uSeed)*1.6)); vec3 c=lo*(.45+.7*n)+hi*(smoothstep(.2,.8,ed)*.5+soi*.35)+wh*soi*smoothstep(.2,.9,ed)*.3; float f=uFade*smoothstep(1.,3.2,distance(vW,cameraPosition)); gl_FragColor=vec4(c*m*f,m*.72*f); }`;
export function chim(foe) { const m = new THREE.Mesh(CANH, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: CHIM_V, fragmentShader: CHIM_F, uniforms: shared({ uQ: { value: 0 }, uFade: { value: 1 }, uFoe: { value: foe ? 1 : 0 }, uSeed: { value: Math.random() * 9 } }) })); m.frustumCulled = false; m.renderOrder = 6; return m; }
