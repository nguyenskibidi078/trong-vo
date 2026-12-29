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

// Áo choàng nước của bản đầu: Thuận thích tấm này hơn nên giữ nguyên dòng chảy, vân vàng, gấu bọt rách và cách bay; chỉ lùi ra sau cho vừa lưng giáp
function cloak(torso) {
  const cg = new THREE.PlaneGeometry(1, 1, 22, 30).translate(0, -0.5, 0);
  const cloakU = shared({ uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 } });
  const m = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: cloakU,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime,uSpeed,uLift,uSway; varying vec2 vT; varying vec3 vW,vN;
      vec3 f(vec2 u){ float v=max(1.-u.y,0.), x=(u.x-.5); float wd=mix(.52,1.42,pow(v,.8)); float t=uTime;
        float bil=uSpeed*.10+uLift*.12; float wav=(sin(v*7.-t*(3.4+uSpeed*.5)+x*3.)*.055+sin(v*13.-t*5.+x*9.)*.022)*v*(1.+uSpeed*.14);
        float fold=sin(x*21.+sin(v*3.+t)*.8)*.040*smoothstep(.05,.5,v);
        return vec3(x*wd+uSway*v*v,-v*(1.40-uSpeed*.035-uLift*.35),-.168-(1.-pow(abs(x)*2.,2.))*.07-v*v*(.20+bil*1.1)-v*bil*.5+wav+fold); }
      void main(){ vT=uv; vec3 p=f(uv),a=f(uv+vec2(.012,0.))-p,b=p-f(uv-vec2(0.,.012)); vN=normalize(mat3(modelMatrix)*cross(a,b)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uDark,uInk; uniform vec3 uL; varying vec2 vT; varying vec3 vW,vN;
      void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; float v=1.-vT.y;
        float flow=fbm(vec2(vT.x*7.+fbm3(vec2(vT.x*4.,v*3.-uTime*.7))*1.6,v*2.6-uTime*.95));
        float ln=abs(fract(flow*7.)-.5); float gold=smoothstep(.10,.0,.5-ln)*smoothstep(.1,.55,v);
        float edge=.90+.10*vn(vec2(vT.x*13.,uTime*1.4))-.14*vn(vec2(vT.x*31.,uTime*2.1)); float a=smoothstep(edge,edge-.05,v);
        float foam=smoothstep(edge-.13,edge-.01,v)*step(.42,vn(vec2(vT.x*46.,v*40.-uTime*5.)));
        float fr=pow(clamp(1.-dot(N,V),0.,1.),2.5), sp=pow(max(dot(reflect(-V,N),uL),0.),34.);
        float lit=.35+.9*max(dot(N,uL),0.); vec3 c=mix(vec3(.001,.022,.028),vec3(.02,.30,.28),smoothstep(.25,.8,flow)*lit+fr*.55);
        c+=vec3(1.05,.62,.2)*gold*.60+vec3(1.4,1.05,.6)*foam*.8+vec3(1.5,1.7,1.4)*sp;
        c=mix(c,vec3(1.1,.66,.22),smoothstep(.022,.008,min(min(vT.x,1.-vT.x),v*1.2)));
        c=mix(c*(1.-.3*uDark),vec3(.03),uInk); gl_FragColor=vec4(c,a*(.80+.2*fr)); }` }));
  m.position.set(0, 0.585, 0); m.renderOrder = 3; m.frustumCulled = false; m.userData.noShade = true; torso.add(m); return cloakU;
}

// body: kết quả unpack(), map: { color, bump, stuff }
export function thuyTinhMoi(body, map) {
  const J = joints({ hip: 1.0, neck: 0.63, shoulder: 0.235, shoulderY: 0.53, upper: 0.31, fore: 0.27, thigh: 0.47, shin: 0.46 }), mat = skinMat(map), R = rig(J, body, body.extra), mesh = new THREE.SkinnedMesh(body.geo, mat); mesh.frustumCulled = false; J.body.add(mesh); mesh.bind(R.skel, new THREE.Matrix4());
  const T = shared().uTime; return { ...J, drape: (P) => R.drive(P, T.value), cloakU: cloak(J.torso), jade: mat, mesh, rig: R, eyes: [], grip: [-0.4, 0.62], name: 'thuy' };
}
