import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';

export const STYLE = { thuy: 0, hoa: 1, ho: 2, 'giong+': 3, son: 4, giong: 5, loi: 6, cao: 7, ly: 8, lac: 9 }; // giong+: Thánh Gióng lúc cưỡi ngựa cháy

const VERT = /* glsl */`
uniform float uA; uniform vec2 uS; uniform int uK; varying vec2 vT; varying float vF;
void main(){ vT=uv; vF=1.;
  if(uK==1){ float c=cos(uA),s=sin(uA); vec2 p=position.xy*uS; gl_Position=projectionMatrix*(viewMatrix*modelMatrix*vec4(0.,0.,0.,1.)+vec4(c*p.x-s*p.y,s*p.x+c*p.y,.7,0.)); return; } // kéo 0,7 m về phía máy quay để không chìm vào thân người
  vec4 w=modelMatrix*vec4(position,1.); vF=uK==2?smoothstep(3.,8.,distance(w.xyz,cameraPosition)):smoothstep(.5,2.6,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }`; // sát ống kính thì mờ đi, khỏi che màn hình; vết rách luôn bắt đầu ngay trước máy quay nên mờ từ xa hơn
const FRAG = NOISE + /* glsl */`
uniform float uTime,uQ,uFade,uFoe,uSeed,uFly,uStyle; uniform int uK; varying vec2 vT; varying float vF;
vec3 hot(){ return uFoe>.5?vec3(2.3,.34,1.0):uStyle<.5?vec3(.20,1.75,1.55):uStyle<1.5?vec3(2.7,.15,.06):uStyle<2.5?vec3(2.4,.78,.14):uStyle<3.5?vec3(2.6,.98,.12):uStyle<4.5?vec3(1.15,1.75,.38):uStyle<5.5?vec3(.62,1.20,2.1):uStyle<6.5?vec3(.42,.92,2.9):uStyle<7.5?vec3(2.5,1.15,.24):uStyle>8.5?vec3(2.9,.62,.06):vec3(.62,.70,1.70); }
void main(){
  float u=vT.x,v=vT.y; vec3 c=vec3(0.); float a=0.;
  if(uK==0){ // lưỡi chém: u theo đường quét, v từ lưng ra mép
    float fly=step(.5,uFly),head=mix(uQ*1.15,1.,fly),age=head-u; if(age<0.) discard;
    float lead=mix(smoothstep(0.,.04,age),1.,fly),back=mix(exp(-age*1.5),1.,fly),flow=mix(uQ*1.3,uTime*2.6,fly);
    float st=fbm3(vec2(u*2.6-flow+uSeed,v*15.+uSeed*5.)),fi=vn(vec2(u*5.-flow*1.7+uSeed,v*64.)),tip=smoothstep(0.,.18,u)*smoothstep(1.,.86,u)*lead;
    float eat=(1.-uFade)*1.3+(1.-back)*.24,seen=smoothstep(1.,.955,v);
    float body=smoothstep(eat,eat+.26,st*.70+v*.62+fi*.12)*smoothstep(0.,.22,v)*tip*seen, live=smoothstep(eat-.35,eat,.62+.3*st)*tip;
    float rim=exp(-abs(v-.88)*16.)*live*seen, core=smoothstep(.055,.012,abs(v-.90))*live;
    if(uStyle<.5){ float s=smoothstep(.42,.72,st+.18*fi); c=mix(vec3(.001,.055,.066),vec3(.05,.95,.86),s*v)*body; c+=vec3(1.5,.86,.26)*step(.66,vn(vec2(u*44.-flow*4.,v*26.)))*smoothstep(.45,.8,v)*body*.8; a=body*.80; }
    else if(uStyle<1.5){ float dry=smoothstep(.26,.50,st*.8+fi*.30+v*.20-(1.-back)*.25); a=body*dry; c=vec3(.010,.011,.017)*a; c+=hot()*.62*smoothstep(.50,.74,fbm3(vec2(u*3.1-flow+uSeed*3.,v*23.)))*smoothstep(.25,.85,v)*a; float pap=smoothstep(.93,.965,v)*step(.30,vn(vec2(u*34.,uSeed)))*live*seen; c=mix(c,vec3(.95,.91,.82),pap); a=max(a,pap); rim*=mix(.5,.8,uFoe); core*=smoothstep(.25,.5,vn(vec2(u*20.+uSeed,3.))); }
    else if(uStyle>7.5&&uStyle<8.5){ float w3=smoothstep(.16,.05,abs(fract((v-.90)*3.4+.5)-.5)*(1.4-.4*v))*step(.12,v); body*=w3; rim=rim*.6+w3*.35*live*seen*v; float s=smoothstep(.36,.70,st+.2*fi); c=mix(vec3(.10,.06,.26),vec3(.34,.62,.80),s*v)*body; a=body*.80; } // ba vuốt cào song song
    else if(uStyle>8.5){ float h=v*v*.9+.35*(st-.4)+.15*fi; c=mix(vec3(.05,.008,.004),mix(vec3(1.9,.16,.01),vec3(3.0,1.5,.35),smoothstep(.55,.95,h)),smoothstep(.15,.7,h))*body; a=body*.85; } // sắt nung
    else if(uStyle>4.5){ float s=smoothstep(.40,.72,st+.2*fi); c=mix(vec3(.014,.024,.050),vec3(.26,.50,.86),s*v)*body; c+=vec3(1.5,.52,.08)*step(.72,vn(vec2(u*46.-flow*5.,v*24.)))*smoothstep(.5,.85,v)*body; a=body*.74; } // gió xanh theo mũi giáo
    else if(uStyle>3.5){ float r=smoothstep(.36,.62,st),v0=vn(vec2(u*30.-flow*2.,v*9.)); c=mix(vec3(.022,.034,.020),vec3(.36,.36,.29),r*v)*body; c+=vec3(.16,.46,.08)*smoothstep(.55,.8,fi)*v*body; c=mix(c,vec3(.012),smoothstep(.62,.70,v0)*.6*body); a=body*.90; } // đất đá bật theo lưỡi rìu
    else if(uStyle>2.5){ float f=smoothstep(.34,.74,st+.22*fi); c=mix(vec3(.018,.020,.026),vec3(.13,.14,.17),fi)*body; c+=mix(vec3(1.5,.13,.01),vec3(3.0,1.35,.22),f*v)*smoothstep(.30,.95,v+.45*(f-.5))*f*body; a=body*.86; } // lưỡi sắt nung kéo lửa
    else { float neb=smoothstep(.40,.75,st); c=mix(vec3(.006,.002,.016),vec3(.26,.05,.46),neb*v)*body; vec2 g=vec2(u*60.,v*13.),i=floor(g); c+=vec3(1.5,1.4,1.7)*step(.86,h21(i+uSeed))*smoothstep(.20,.0,length(fract(g)-.5))*body; c+=vec3(2.4,.62,.10)*smoothstep(.45,.86,v)*smoothstep(.40,.8,st+fi*.2)*body; a=body*.93; }
    vec3 H=hot(); c+=H*rim*.7*(1.-core); c=mix(c,mix(H,vec3(2.3,2.2,2.0),uFoe>.5?.35:uStyle>.5&&uStyle<1.5?.0:uStyle>7.5&&uStyle<8.5?.22:.7),core); a=max(a,max(core,rim*.5));
  } else if(uK==1){ // tia chém ngang người: mảnh, dài, loé lên rồi khép lại
    float x=abs(u-.5)*2.,y=abs(v-.5)*2.,w=(1.-x*x)*(1.-uQ*uQ); float d=y/max(w,.001); vec3 H=hot();
    if(uStyle>.5&&uStyle<1.5&&uFoe<.5){ a=smoothstep(1.,.75,d+.25*vn(vec2(u*18.+uSeed,v*8.))); c=mix(vec3(.01),vec3(.95,.91,.83),smoothstep(.62,.82,d))*a; c+=H*smoothstep(.20,.0,d)*a; }
    else { a=smoothstep(1.,.15,d); c=mix(H,vec3(2.6,2.5,2.3),smoothstep(.45,.15,d))*a; }
  } else if(uK==2){ // vết rạch không gian: mở ra, thấy sao bên trong, rồi khép
    float open=pow(sin(3.14159*clamp(pow(uQ,.55),0.,1.)),.7)*pow(max(sin(3.14159*u),0.),.45)*.72; float d=abs(v-.5+(vn(vec2(u*16.+uSeed,1.))-.5)*.20)*2.; float in1=smoothstep(open,open-.07,d);
    vec2 g=vec2(u*34.,v*7.),i=floor(g); c=vec3(.005,.002,.014)*in1+vec3(1.8,1.6,2.2)*step(.70,h21(i+uSeed))*smoothstep(.25,.0,length(fract(g)-.5))*in1; c+=hot()*(exp(-abs(d-open)*30.)*.85+exp(-abs(d-open)*7.)*.05)*step(.02,open); a=in1*.97;
  } else { // vết chém hằn trên mặt sân: nóng rồi nguội dần
    float w=pow(max(sin(3.14159*pow(u,.8)),0.),.6)*.42; float d=abs(v-.5+(fbm3(vec2(u*9.+uSeed,2.))-.44)*.30)*2.; float in1=smoothstep(w,w-.10,d),cool=exp(-uQ*8.); a=in1*.9*smoothstep(1.,.985,u); c=mix(vec3(.006),vec3(.012),v)*a;
    c+=hot()*(exp(-abs(d-w*.8)*17.)*.38+in1*.32*vn(vec2(u*26.,v*9.)))*cool*step(.03,w); if(uStyle>.5&&uStyle<1.5) c+=vec3(.85,.80,.70)*smoothstep(.10,.03,abs(d-w-.04))*.5*in1; }
  gl_FragColor=vec4(c,a)*min(1.,uFade*3.)*vF; }`;

// Lưỡi khuyết bán kính 1, khum theo chiều cao để nhìn ngang vẫn thấy bề mặt
export function crescent(angle, thick, cup = 0.35, full = false) {
  const g = new THREE.PlaneGeometry(1, 1, 80, 8), p = g.attributes.position, t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = t.getX(i), v = t.getY(i), a = (0.5 - u) * angle, th = thick * (full ? 1 : Math.pow(Math.sin(Math.PI * u), 0.75)), r = 1 - th * (1 - v); p.setXYZ(i, Math.sin(a) * r, cup * th * (1 - v), Math.cos(a) * r); }
  return g;
}
export const CUT_GEO = {
  arc: crescent(2.9, 0.62, 0.2), wide: crescent(3.6, 0.6, 0.25), ring: crescent(6.1, 0.5, 0.5, true), fly: crescent(2.8, 0.72, 0.15),
  streak: new THREE.PlaneGeometry(2, 2), strip: new THREE.PlaneGeometry(1, 1, 60, 4).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, 0, 0.5),
};
export const ARC = 0, STREAK = 1, RIFT = 2, GASH = 3;

export function blade(geo, k, style, { foe = false, fly = false } = {}) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: shared({ uK: { value: k }, uStyle: { value: style }, uQ: { value: 0 }, uFade: { value: 1 }, uFoe: { value: foe ? 1 : 0 }, uFly: { value: fly ? 1 : 0 }, uSeed: { value: Math.random() * 9 }, uA: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) } }),
  }));
  m.frustumCulled = false; m.renderOrder = k === GASH ? 2 : 6; return m;
}

// Tường mực trồi khỏi mặt sân: toả thành vành tròn bán kính r, hoặc chạy dọc nhát chém dài r mét (line)
const WALL = new THREE.PlaneGeometry(1, 1, 200, 14).translate(0.5, 0.5, 0);
export function surge(r, h, { line = false, foe = false, heat = 1, clear = false } = {}) { // clear: tan ở sát máy quay để không trùm kín ống kính
  const m = new THREE.Mesh(WALL, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, alphaToCoverage: true, uniforms: shared({ uQ: { value: 0 }, uR: { value: r }, uH: { value: h }, uLine: { value: line ? 1 : 0 }, uFoe: { value: foe ? 1 : 0 }, uHeat: { value: heat }, uClear: { value: clear ? 1 : 0 }, uSeed: { value: Math.random() * 9 } }),
    vertexShader: NOISE + /* glsl */`
      uniform float uQ,uR,uH,uLine,uSeed; varying vec2 vK; varying vec3 vW; varying float vV,vL;
      void main(){ float u=position.x,v=position.y; vec2 c=vec2(cos(u*6.2832),sin(u*6.2832)); vV=v; vK=uLine>.5?vec2(u*uR*.5,uSeed):c*uR*.5+uSeed*3.; vL=uLine>.5?clamp(uQ*1.9-u*.9,0.,1.):uQ; // chạy dọc thì mực trồi lần lượt từ đầu tới cuối
        float sp=.28+.62*vn(vK)+.55*pow(vn(vK*2.7+4.),2.),up=(1.-pow(1.-min(vL*3.2,1.),3.))*(1.-smoothstep(.42,1.,vL)),lean=v*v*uH*.42*(.5+vL)*(.4+sp),q=1.-pow(1.-vL,2.4);
        vec3 p=uLine>.5?vec3(.4+1.6*q+lean,0.,u*uR):vec3(c*(uR*(.25+.75*q)+lean*.6),0.).xzy; p.y=v*uH*sp*up; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uFoe,uHeat,uClear; varying vec2 vK; varying vec3 vW; varying float vV,vL;
      void main(){ float d=.66+.34*vn(vK*5.)-vV+.42*(vn(vK*6.+vec2(vV*3.-uTime*1.3,vV*2.))-.5)-smoothstep(.5,1.,vL)*1.2*(.35+.65*vn(vK*4.+vV*5.))-uClear*1.3*smoothstep(8.,4.,distance(vW,cameraPosition)); if(d<0.||vL<=.001||length(vW.xz)>30.8) discard;
        vec3 c=vec3(.011,.012,.018)+vec3(.12,.125,.15)*pow(vn(vK*9.+vec2(0.,vV*.8)),5.)*smoothstep(.05,.8,vV); // sợi mực ướt bắt sáng
        c=mix(c,vec3(.93,.89,.80),smoothstep(.055,.02,d)*step(.32,vn(vK*11.+vV*4.))); c+=(uFoe>.5?vec3(2.3,.34,1.):vec3(2.7,.14,.05))*exp(-max(vV,0.)*6.)*exp(-max(vL,0.)*2.6)*uHeat; gl_FragColor=vec4(c,smoothstep(0.,.03,d)); }`,
  }));
  m.frustumCulled = false; return m;
}
