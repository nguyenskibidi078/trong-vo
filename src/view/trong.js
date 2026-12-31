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
