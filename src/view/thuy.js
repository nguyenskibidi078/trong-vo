// Thủy Tinh bản mới: thân, giáp, đao là một lưới liền có xương; áo choàng nước vẫn vẽ bằng shader
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';
import { LIT, lit } from './light.js';
import { rig } from './flesh.js';

const G = () => new THREE.Group(), joint = (p, x, y, z) => { const g = G(); g.position.set(x, y, z); p.add(g); return g; };
// Bộ khớp trống, cùng tên và cùng cỡ với bản cũ trong figures.js nên moves.js, cutscene và chiêu dùng lại được hết
function joints(S) {
  const root = G(), body = joint(root, 0, S.hip, 0), hips = joint(body, 0, 0, 0), torso = joint(hips, 0, 0, 0), head = joint(torso, 0, S.neck, 0);
  const arm = (sx) => { const sh = joint(torso, sx * S.shoulder, S.shoulderY, 0); return [sh, joint(sh, 0, -S.upper, 0)]; }, leg = (sx) => { const th = joint(hips, sx * 0.105, -0.02, 0), kn = joint(th, 0, -S.thigh, 0); return [th, kn, joint(kn, 0, -S.shin, 0)]; };
  const [aL, eL] = arm(1), [aR, eR] = arm(-1), [lL, kL, fL] = leg(1), [lR, kR, fR] = leg(-1), hold = joint(eR, 0, -S.fore - 0.06, 0); return { root, body, hips, torso, head, aL, eL, aR, eR, lL, kL, fL, lR, kR, fR, hold, hipY: S.hip, size: S };
}

export function skinMat(map) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: lit({ tC: { value: map.color }, tN: { value: map.bump }, tM: { value: map.stuff }, uGlow: { value: 0 } }),
    vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vW,vN; varying vec2 vT; void main(){ vT=uv; #include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`.replace('vT=uv; #include', 'vT=uv;\n#include'),
    fragmentShader: `uniform sampler2D tC,tN,tM; uniform float uGlow,uTime; varying vec3 vW,vN; varying vec2 vT;\n${LIT}` + /* glsl */`
      void main(){ vec3 V=normalize(cameraPosition-vW),n=normalize(vN); if(!gl_FrontFacing) n=-n;
        vec3 n3=texture2D(tN,vT).xyz,m=texture2D(tM,vT).xyz,base=texture2D(tC,vT).rgb; vec2 b=n3.xy*2.-1.;
        vec3 px=dFdx(vW),py=dFdy(vW); vec2 tx=dFdx(vT),ty=dFdy(vT); vec3 a=cross(n,px),e=cross(py,n),T=e*tx.x+a*ty.x,B=e*tx.y+a*ty.y; float d=max(dot(T,T),dot(B,B)); vec3 N=normalize(n+(T*b.x+B*b.y)*(d>0.?inversesqrt(d):0.)/max(sqrt(1.-min(dot(b,b),.9)),.3));
        float sh=shadeOf(vW+n*.026,2.4); vec3 c=shine(base,m.y,m.z,m.x,N,V,sh,.28);
        float rim=pow(1.-max(dot(N,V),0.),3.2)*smoothstep(-.35,.6,dot(N,normalize(vec3(-uL.x,.55,-uL.z)))); c+=uRimC*rim*(.18+.82*m.x)*(.25+base*2.2)*.9;
        c+=base*n3.z*(1.7+2.6*uGlow+.25*sin(uTime*2.2+vW.y*5.));
        c=mix(c*(1.-.35*uDark),vec3(.012,.013,.018),uInk); gl_FragColor=vec4(c,1.); }` });
}

// Áo choàng nước: vai xếp nếp, gấu là sóng bọt, sọc sóng chảy xuống
function cloak(torso) {
  const u = { uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 } }, uni = lit(u), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 30, 26).translate(0, -0.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni,
    vertexShader: NOISE + /* glsl */`uniform float uTime,uSpeed,uLift,uSway; varying vec2 vT; varying vec3 vW,vN; varying float vF;
      vec3 f(vec2 u){ float v=max(1.-u.y,0.),x=(u.x-.5)*2.,t=uTime,ax=abs(x),run=uSpeed*.1; float wd=mix(.27,.62+.10*run,pow(v,.75)); float fold=cos(x*13.+.8*sin(v*2.6-t*(1.1+run)))*(.012+.040*smoothstep(.0,.6,v));
        float wave=(sin(v*5.2-t*(3.0+uSpeed*.45)+x*1.6)*.050+sin(v*10.-t*(4.4+uSpeed*.5)+x*4.)*.018)*v*(.6+run*1.5);
        float dn=v*(1.22-.10*run-uLift*.34)-.035*ax*ax*(1.-v)*2.; float bk=-.165-.060*(1.-x*x)*(1.-.4*v)-v*v*(.10+.55*run+uLift*.30)-v*.10; return vec3(x*wd*(1.-.04*cos(x*13.))+uSway*v*v,-dn,bk+fold+wave); }
      void main(){ vT=uv; vec3 p=f(uv),a=f(uv+vec2(.012,0.))-p,b=p-f(uv-vec2(0.,.014)); vF=cos((uv.x-.5)*26.); vN=normalize(mat3(modelMatrix)*cross(a,b)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + LIT + /* glsl */`uniform float uTime; varying vec2 vT; varying vec3 vW,vN; varying float vF;
      void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; float v=1.-vT.y,x=vT.x; float tail=.955-.05*abs(sin(x*15.7+.4*sin(uTime)))-.05*vn(vec2(x*23.,uTime*.8)); if(v>tail) discard;
        float flow=fbm3(vec2(x*17.+1.1*vn(vec2(x*5.,v*2.2-uTime*.5)),v*1.5-uTime*.42)); vec3 base=mix(vec3(.003,.045,.105),vec3(.008,.250,.330),smoothstep(.15,.95,flow*.7+.55*v)); float ao=.55+.45*smoothstep(-1.,.6,vF)*smoothstep(-.05,.18,v);
        float g=abs(fract(flow*4.)-.5),ln=smoothstep(.075,.015,g)*smoothstep(.25,.7,v)*.5; base=mix(base,vec3(.06,.60,.66),ln);
        float hem=tail-v,wv=hem-.085-.018*abs(sin(x*37.7)); base=mix(base,mix(vec3(.02,.30,.36),vec3(.40,.70,.70),smoothstep(.40,.62,vn(vec2(x*60.+v*30.,v*40.-uTime*1.2)))),smoothstep(.012,-.006,wv)); // gấu sóng
        float gd=smoothstep(.010,.004,abs(wv))+smoothstep(.012,.006,min(x,1.-x)); gd=min(gd,1.); base=mix(base,vec3(.78,.48,.17),gd); float foam=smoothstep(.030,.004,hem); base=mix(base,vec3(.34,.62,.66),foam);
        vec3 c=shine(base,mix(.38,.30,gd),gd*.9,ao,N,V,mix(1.,shadeOf(vW+N*.04,3.),.55),.45); c+=base*(foam*.04+ln*.18); float back=pow(max(dot(-V,uL),0.),2.); c+=base*uKeyC*back*.35; c+=uRimC*pow(1.-max(dot(N,V),0.),3.)*.14;
        c=mix(c*(1.-.35*uDark),vec3(.012,.013,.018),uInk); gl_FragColor=vec4(c,1.); }` }));
  m.position.set(0, 0.575, 0.0); m.frustumCulled = false; m.userData.noShade = true; torso.add(m); return u;
}

// body: kết quả unpack(), map: { color, bump, stuff }
export function thuyTinhMoi(body, map) {
  const J = joints({ hip: 1.0, neck: 0.63, shoulder: 0.235, shoulderY: 0.53, upper: 0.31, fore: 0.27, thigh: 0.47, shin: 0.46 }), mat = skinMat(map), R = rig(J, body, body.extra), mesh = new THREE.SkinnedMesh(body.geo, mat); mesh.frustumCulled = false; J.body.add(mesh); mesh.bind(R.skel, new THREE.Matrix4());
  const T = shared().uTime; return { ...J, drape: (P) => R.drive(P, T.value), cloakU: cloak(J.torso), jade: mat, mesh, rig: R, eyes: [], grip: [-0.4, 0.62], name: 'thuy' };
}
