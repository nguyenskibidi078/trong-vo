import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';
import { sew } from './beasts.js';

// Thiên thể của Hố Đen, dựng bằng code. Bốn hành tinh cùng một cỡ là 1, trăng khuyết bán kính 2,1
const KIND = { sun: 0, lava: 1, jade: 2, shell: 3, gold: 4, moon: 5, halo: 6, worm: 7, orbit: 8, shock: 9, corona: 10, cloud: 11 }, TAU = Math.PI * 2;
const ball = () => new THREE.SphereGeometry(1, 40, 26), quad = () => new THREE.PlaneGeometry(2, 2), flat = (a, b) => new THREE.RingGeometry(a, b, 96, 1).rotateX(-Math.PI / 2);
const MAKE = {
  sun: ball, lava: ball, jade: ball, shell: ball, gold: ball, halo: () => flat(1.3, 2.15), orbit: () => flat(0.972, 1), shock: () => flat(0.02, 1), corona: quad, cloud: quad,
  // Trăng khuyết: mặt cắt là hình thấu kính nên hai mép đều sắc
  moon: () => sew(20, 72, 0, (u, v) => { const a = (v - 0.5) * 4.5, w = 0.6 * Math.sin(Math.PI * v) ** 0.75, s = Math.sin(u * TAU), r = 1.5 + Math.cos(u * TAU) * w; return [Math.sin(a) * r, Math.cos(a) * r, s * Math.abs(s) ** 0.5 * w * 0.5]; }),
  worm: () => new THREE.CylinderGeometry(1, 1, 1, 44, 30, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), // dài 1 theo +z, bán kính tính trong shader
};
const GEO = {}, geo = (k) => (GEO[k] ??= MAKE[k]()), SOLID = new Set(['sun', 'lava', 'jade', 'shell', 'gold', 'moon']);

const VERT = NOISE + /* glsl */`
uniform float uTime,uQ,uR; uniform int uK; varying vec3 vW,vN,vO; varying vec2 vT;
void main(){ vec3 p=position; vO=position; vT=uv;
  if(uK==0) p*=1.+.10*(vn(p.xy*5.+uTime*4.+p.z*4.)-.5)*(1.+2.*uQ);
  if(uK==7){ float z=position.z,open=smoothstep(0.,.16,uQ)*(1.-smoothstep(.5,1.,uQ)); p.xy*=uR*open*(.20+.80*pow(abs(2.*z-1.),2.4))*(1.+.05*sin(z*30.-uTime*30.)); }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal);
  if(uK>=10){ float s=length(modelMatrix[0].xyz); gl_Position=projectionMatrix*(viewMatrix*modelMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*s,0.,0.)); return; }
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`
uniform float uTime,uQ,uFoe,uFade,uSeed,uLen; uniform vec3 uL,uC; uniform int uK; varying vec3 vW,vN,vO; varying vec2 vT;
const vec3 GOLD=vec3(1.45,.84,.26),EMBER=vec3(2.6,.95,.24),DUSK=vec3(.42,.14,.85),FOE=vec3(1.75,.30,.78);
void main(){
  vec3 V=normalize(cameraPosition-vW),N=normalize(vN),c=vec3(0.); float a=1.;
  if(uK<=5){ // vật rắn: sát ống kính thì tan ra, không che màn hình
    if(h21(floor(gl_FragCoord.xy))>smoothstep(uK==0?3.:1.2,uK==0?6.:3.4,distance(vW,cameraPosition))*uFade) discard; if(dot(N,V)<0.) N=-N;
    float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,3.); vec3 Lc=normalize(uC-vW); float lit=.10+.45*max(dot(N,uL),0.)+1.15*max(dot(N,Lc),0.)*step(.01,dot(uC,uC)); vec2 q=vO.xy*1.7+vO.z*1.3+uSeed; // sáng từ lõi hố đen hắt ra
    if(uK==0){ // mặt trời: hạt sôi, vết đen, nóng dần thành trắng xanh
      vec3 v=voro(q*3.2+vec2(uTime*.5,fbm3(q*2.+uTime)*1.4)); float g=fbm3(q*4.-uTime*1.3); c=mix(vec3(1.0,.13,.01),vec3(1.9,.95,.22),smoothstep(.02,.32,v.y)*.7+g*.5)*(.50+.55*nv); c=mix(c,vec3(.35,.05,.01),smoothstep(.62,.72,vn(q*1.6+4.))*.7*(1.-uQ)); c=mix(c,vec3(1.25,1.5,2.),uQ*uQ*(.55+.45*g)); c+=(uFoe>.5?FOE*1.3:EMBER*.7)*fr; }
    else if(uK==1){ vec3 v=voro(q*2.3+fbm3(q*3.)*.5); c=mix(vec3(.035,.018,.018),vec3(.13,.045,.03),v.z)*(.5+lit)+vec3(3.,.85,.12)*smoothstep(.10,.0,v.y)*(.7+.5*sin(uTime*5.+v.z*20.)); }
    else if(uK==2){ float y=vO.y*3.1+.55*fbm3(vec2(vO.x*2.+vO.z*2.+uTime*.35,vO.y*5.)),b=fract(y); c=mix(vec3(.01,.16,.18),vec3(.10,.80,.68),smoothstep(.15,.85,vn(vec2(y*2.6,3.))))*lit; c=mix(c,vec3(.90,.72,.40)*lit,smoothstep(.10,.03,abs(b-.5))*.8); vec2 s=vec2(vO.x-.45,(vO.y+.30)*1.8); c=mix(c,vec3(.85,.10,.04)*lit,smoothstep(.30,.24,length(s))*step(0.,vO.z)); }
    else if(uK==3){ vec3 v=voro(q*2.1),e=voro(q*9.); float rim=smoothstep(.10,.0,abs(v.x-.32)); c=vec3(.80,.72,.56)*(.55+.5*e.z)*smoothstep(-.02,.08,e.y)*lit*(1.-.55*smoothstep(.32,.18,v.x))+vec3(.4,.33,.22)*rim*lit; } // khảm vỏ trứng, lỗ chỗ miệng hố
    else if(uK==4){ float y=vO.y*4.+.3*vn(vO.xz*3.+uTime*.3); c=mix(vec3(.36,.13,.02),GOLD,smoothstep(.2,.8,vn(vec2(y*2.,7.))))*lit; c+=GOLD*pow(max(dot(reflect(-V,N),uL),0.),18.)*.7; }
    else { // trăng: mặt bạc lỗ chỗ, viền khắc vàng, mép ngoài cháy
      float e=cos(vT.x*6.2832); vec3 v=voro(vO.xy*2.2+uSeed),w=voro(vO.xy*5.+uSeed); float pit=max(smoothstep(.34,.22,v.x)*step(.45,v.z),.7*smoothstep(.30,.18,w.x)*step(.5,w.z)),lip=smoothstep(.06,.0,abs(v.x-.34))*step(.45,v.z);
      c=mix(vec3(.62,.60,.66),vec3(.30,.27,.36),fbm3(vO.xy*1.3+uSeed))*(.30+lit)*(1.-.62*pit)+vec3(.5,.45,.4)*lip*lit; c=mix(c,GOLD*(.35+lit),smoothstep(.05,.02,abs(e+.55))); float hot=smoothstep(.55,.98,e); c=mix(c,uFoe>.5?vec3(3.,.6,1.5):vec3(3.4,1.3,.32),hot); }
    if(uK>0) c+=(uFoe>.5?FOE:mix(DUSK,EMBER*.6,clamp(dot(N,uL)+.3,0.,1.)))*fr*(uK==5?.8:1.1);
    gl_FragColor=vec4(c,1.); return; }
  float r=length(vO.xz),an=atan(vO.z,vO.x);
  if(uK==6){ float b=vn(vec2(r*22.,uSeed)),k=smoothstep(1.3,1.36,r)*smoothstep(2.15,2.05,r)*step(.10,abs(r-1.80)); a=k*(.35+.6*b); c=mix(vec3(.75,.36,.09),vec3(1.15,.82,.42),b)*a; }
  else if(uK==7){ // lỗ sâu: tấm lưới không thời gian cuộn thành ống, sao trôi bên trong
    float z=vO.z,u=vT.x*26.,l=z*uLen*1.5-uTime*7.,g=max(smoothstep(.13,.03,abs(fract(u)-.5)),smoothstep(.13,.03,abs(fract(l)-.5))),m=pow(abs(2.*z-1.),5.); vec2 q=vec2(vT.x*70.,z*uLen*5.-uTime*14.),i=floor(q);
    c=vec3(.006,.004,.022)+mix(DUSK*1.4,EMBER,m)*g*(.35+.9*m)+vec3(1.6,1.5,2.)*step(.88,h21(i))*smoothstep(.3,.0,length(fract(q)-.5)); c+=(uFoe>.5?FOE*1.3:EMBER)*smoothstep(.955,1.,abs(2.*z-1.))*1.6; a=.80*(1.-smoothstep(.6,1.,uQ)*.5); c*=a; }
  else if(uK==8){ float d=mod(an+6.2832,6.2832); a=exp(-d*1.15); c=(uFoe>.5?FOE:mix(DUSK,EMBER,a))*(a*1.5+.10); a*=.25; } // vệt sáng kéo sau hành tinh
  else if(uK==9){ float w=uQ,k=exp(-abs(r-w)*(r<w?5.:46.))*(.55+.8*vn(vec2(an*16.,uSeed))),in1=step(r,w); c=mix(vec3(1.8,1.5,1.3),uFoe>.5?FOE:EMBER,smoothstep(0.,.45,uQ))*k*.85+DUSK*in1*.16*smoothstep(0.,w,r)*vn(vec2(an*9.,r*6.)); a=k*.3; float f=1.-smoothstep(.55,1.,uQ); c*=f; a*=f; }
  else if(uK==10){ // tán lửa mười bốn tia, đúng số tia của mặt trời trên trống đồng
    vec2 p=vT*2.-1.; r=length(p); an=atan(p.y,p.x)+uTime*.25; float ray=pow(abs(cos(an*7.)),mix(9.,3.,uQ))*(.75+.25*sin(uTime*13.+floor(an*2.2282)*2.)); float k=exp(-max(r-.30,0.)*8.)*.32+ray*exp(-max(r-.30,0.)*5.)*.50; c=mix(uFoe>.5?vec3(1.8,.42,.80):vec3(1.9,.62,.12),vec3(.9,1.2,2.),uQ*uQ)*k*smoothstep(1.,.7,r); a=k*.25*smoothstep(1.,.7,r); }
  else { vec2 p=vT*2.-1.; r=length(p); float n=fbm(p*2.2+uSeed+uQ*.6),k=smoothstep(1.,.15,r+.75*(n-.45))*smoothstep(.0,.10,uQ)*(1.-uQ)*(1.-uQ); c=mix(DUSK*1.2,uFoe>.5?FOE:vec3(1.9,.62,.18),smoothstep(.40,.72,n))*k*.42; a=k*.22; } // tàn dư siêu tân tinh
  gl_FragColor=vec4(c,a)*uFade; }`;

export function celestial(kind, { foe = false, len = 1, r = 1 } = {}) {
  const solid = SOLID.has(kind), m = new THREE.Mesh(geo(kind), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, ...(solid ? {} : { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
    uniforms: shared({ uK: { value: KIND[kind] }, uQ: { value: 0 }, uFoe: { value: foe ? 1 : 0 }, uFade: { value: 1 }, uSeed: { value: Math.random() * 9 }, uC: { value: new THREE.Vector3() }, uLen: { value: len }, uR: { value: r } }) }));
  m.frustumCulled = false; m.renderOrder = solid ? 0 : 4; return m;
}
