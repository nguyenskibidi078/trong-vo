// Các tướng bản mới: thân, giáp, vũ khí là một lưới liền có xương; áo choàng, lửa, hố đen vẫn vẽ bằng shader của bản cũ
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';
import { LIT, lit, tint } from './light.js';
import { rig } from './flesh.js';
import { VAI, khoacVai } from './vai.js';
import { STARS, cape, eclipse } from './figures.js';
import { hoaDiemSon, nguyetMau, tranhDongHo, treNga, trongSam, ruaVang, bachHo } from './aobo.js';

const G = () => new THREE.Group(), joint = (p, x, y, z) => { const g = G(); g.position.set(x, y, z); p.add(g); return g; };
// Bộ khớp trống, cùng tên và cùng cỡ với bản cũ trong figures.js nên moves.js, cutscene và chiêu dùng lại được hết
function joints(S) {
  const root = G(), body = joint(root, 0, S.hip, 0), hips = joint(body, 0, 0, 0), torso = joint(hips, 0, 0, 0), head = joint(torso, 0, S.neck, 0);
  const arm = (sx) => { const sh = joint(torso, sx * S.shoulder, S.shoulderY, 0); return [sh, joint(sh, 0, -S.upper, 0)]; }, leg = (sx) => { const th = joint(hips, sx * 0.105, -0.02, 0), kn = joint(th, 0, -S.thigh, 0); return [th, kn, joint(kn, 0, -S.shin, 0)]; };
  const [aL, eL] = arm(1), [aR, eR] = arm(-1), [lL, kL, fL] = leg(1), [lR, kR, fR] = leg(-1), hold = joint(eR, 0, -S.fore - 0.06, 0); return { root, body, hips, torso, head, aL, eL, aR, eR, lL, kL, fL, lR, kR, fR, hold, hipY: S.hip, size: S };
}

// Màu sắt nung theo độ nóng k: đen, đỏ sẫm, đỏ cam, vàng, trắng
export const NONG = '\nuniform float uNhiet,uXam; vec3 nong(float k){ k=max(k,0.); return vec3(2.9,0.,0.)*smoothstep(.02,.55,k)+vec3(0.,1.55,0.)*smoothstep(.30,1.02,k)+vec3(0.,0.,1.15)*smoothstep(.72,1.35,k)+vec3(.05,.02,0.)*smoothstep(.02,.3,k); }\n';
// defs: HEAT giáp nung đỏ theo uGlow, NIGHT mảnh nào nhám bằng 0 thì nhìn xuyên ra trời sao, GHOST tan lấm tấm, INK tô kiểu nét mực
export function skinMat(map, defs = {}, more = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: defs, uniforms: lit({ tC: { value: map.color }, tN: { value: map.bump }, tM: { value: map.stuff }, uGlow: { value: 0 }, ...more }),
    vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vW,vN; varying vec2 vT; void main(){ vT=uv; #include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal+vec3(0.,1e-5,0.)); gl_Position=projectionMatrix*viewMatrix*w; }`.replace('vT=uv; #include', 'vT=uv;\n#include'),
    fragmentShader: `uniform sampler2D tC,tN,tM; uniform float uGlow,uTime; varying vec3 vW,vN; varying vec2 vT;\n${LIT}\n${NOISE}\n${defs.NIGHT ? STARS : ''}${defs.GHOST ? '\nuniform float uGhost;' : ''}${defs.NUNG ? NONG : ''}` + /* glsl */`
      void main(){
        #ifdef GHOST
        if(uGhost>0.&&h21(floor(gl_FragCoord.xy*.5))+.35*fbm3(vW.xy*3.+uTime)<uGhost) discard;
        #endif
        vec3 V=normalize(cameraPosition-vW),n=normalize(vN); if(!gl_FrontFacing) n=-n;
        vec3 n3=texture2D(tN,vT).xyz,m=texture2D(tM,vT).xyz,base=texture2D(tC,vT).rgb; vec2 b=n3.xy*2.-1.;
        vec3 px=dFdx(vW),py=dFdy(vW); vec2 tx=dFdx(vT),ty=dFdy(vT); vec3 a=cross(n,px),e=cross(py,n),T=e*tx.x+a*ty.x,B=e*tx.y+a*ty.y; float d=max(dot(T,T),dot(B,B)); vec3 N=normalize(n+(T*b.x+B*b.y)*(d>0.?inversesqrt(d):0.)/max(sqrt(1.-min(dot(b,b),.9)),.3));
        float sh=shadeOf(vW+n*.026,2.4); vec3 c=shine(base,m.y,m.z,m.x,N,V,sh,.28);
        float rim=pow(1.-max(dot(N,V),0.),3.2)*smoothstep(-.35,.6,dot(N,normalize(vec3(-uL.x,.55,-uL.z)))); c+=uRimC*rim*(.18+.82*m.x)*(.25+base*2.2)*.9*${defs.INK ? '.45' : '1.'};
        c+=base*n3.z*(1.7+2.6*uGlow+.25*sin(uTime*2.2+vW.y*5.));
        c+=hat(vW,base,m.y,m.z,N,V,.12)*mix(.5,1.,m.x);
        #ifdef NIGHT
        if(m.y<.07){ float nv=max(dot(n,V),0.); vec3 e=mix(vec3(.50,.20,1.25),vec3(2.7,1.05,.30),smoothstep(-.35,.55,dot(n,uL))); c=deep(vW)*(1.+uGlow*3.)+e*(pow(1.-nv,4.)*(1.3+uGlow*2.)+.035*uGlow); 
        #ifdef MAU
        float mu=dot(c,vec3(.4,.3,.3)); c=vec3(2.3,.20,.26)*mu+vec3(.030,.001,.004)+vec3(1.,.9,.9)*max(mu-.5,0.)*.6;
        #endif
        }
        #endif
        #ifdef INK
        { float w=fbm3(vec2(vT.x*30.,vT.y*30.)),k=smoothstep(.24,.62,(dot(N,uL)*.5+.5)*mix(.66,1.,sh)*(.55+.45*m.x)+(w-.5)*.15); vec3 t=uKeyC*.17+uSkyC*.42+uMidC*.10; t=mix(vec3(dot(t,vec3(.33))),t,.45); vec3 s=base*mix(vec3(.36,.37,.42),vec3(1.12),k)*t; // mảng mực loang thay cho bóng mượt
          float e=smoothstep(.40,.14,max(dot(n,V),0.)+(w-.5)*.22); s=mix(s,vec3(.02,.022,.03),e*.55*smoothstep(.03,.25,dot(base,vec3(.33)))); c=mix(c,s,.72); c+=uKeyC*.10*pow(max(dot(reflect(-V,N),uL),0.),26.)*smoothstep(.45,.2,m.y)*sh; }
        #endif
        #ifdef LONG
        { float di=pow(.5+.5*sin(vW.y*5.2-uTime*3.1+vW.x*1.3),8.),fr=pow(1.-max(dot(N,V),0.),2.2); c+=base*n3.z*(1.5+3.2*di); c+=vec3(.08,.85,1.2)*di*smoothstep(.25,.6,m.z)*(.10+.55*fr); c+=vec3(.25,.55,.95)*fr*m.z*.28*m.x; } // mạch nước sáng chạy từ chân lên đầu, lướt qua vảy
        #endif
        #ifdef LAVA
        { float w=fbm3(vec2(vW.x*3.+vW.z*2.3,vW.y*2.2-uTime*.42)),d=smoothstep(.30,.66,w); c+=base*n3.z*(-.75+1.9*d)+vec3(1.1,.10,.005)*n3.z*n3.z*.5*d; c+=vec3(.9,.16,.02)*pow(1.-max(dot(N,V),0.),3.)*smoothstep(.3,-.5,N.y)*.30*m.x; } // dung nham lúc sáng lúc thẫm theo dòng chảy, hắt đỏ từ dưới lên
        #endif
        #ifdef TRE
        { float di=pow(.5+.5*sin(vW.y*6.1-uTime*2.5+vW.x*1.7),6.),fr=pow(1.-max(dot(N,V),0.),2.4); c+=base*n3.z*(.3+2.3*di+1.3*uGlow); c+=vec3(.55,.95,.16)*di*fr*.35*m.x+vec3(1.1,.85,.22)*fr*uGlow*.5*(.5+.5*fbm3(vec2(vW.x*5.+vW.z*4.,vW.y*4.-uTime*2.4))); } // nhựa sáng chạy từ chân lên ngọn lá
        #endif
        #ifdef BACH
        { float w=vn(vec2(vW.x*5.+vW.z*4.,vW.y*5.-uTime*2.6)),xa=smoothstep(.02,.30,base.b-base.r),fr=pow(1.-max(dot(N,V),0.),2.6); c+=vec3(.10,.62,1.5)*n3.z*xa*(-.25+1.7*w*w); c+=vec3(.16,.42,.95)*fr*(.16+.5*xa); } // lửa băng bập bùng, viền người ánh xanh để không chìm vào nền giấy
        #endif
        #ifdef QUY
        { float w=vn(vec2(vW.x*3.+vW.z*3.,vW.y*3.))*2.,di=pow(.5+.5*sin(vW.y*4.2+w-uTime*2.4),5.),fr=pow(1.-max(dot(N,V),0.),2.4),ng=smoothstep(.0,.12,base.g-base.r); c+=base*n3.z*(-.15+2.1*di); c+=vec3(.06,1.0,.66)*n3.z*ng*(.10+.60*di); c+=mix(vec3(1.1,.72,.20),vec3(.25,1.,.75),di)*fr*m.x*.20; } // ngọc trong khe mai sáng lan dần như hơi thở
        #endif
        #ifdef NUNG
        { float mo=smoothstep(.06,.09,m.z)*smoothstep(.14,.11,m.z),sat=smoothstep(.31,.34,m.z)*smoothstep(.42,.39,m.z),e=n3.z; c-=base*e*(1.7+2.6*uGlow+.25*sin(uTime*2.2+vW.y*5.))*max(mo,sat); // hình xăm và lưỡi sắt: nguội thì tối, nóng tới đâu sáng tới đó
          float w=fbm3(vec2(vW.x*6.+vW.z*5.,vW.y*5.-uTime*1.7)),di=pow(.5+.5*sin(vW.y*7.+vW.x*4.-uTime*7.),3.),net=smoothstep(.42,.80,e); c+=(mix(vec3(1.25,.10,.012),vec3(2.3,.66,.09),clamp(di+.5*(w-.5),0.,1.))*net+vec3(.20,.014,.002)*(1.-net)*smoothstep(.05,.2,e))*uXam*mo; c+=vec3(.9,.13,.02)*uXam*mo*.35*pow(1.-max(dot(N,V),0.),2.); // chỉ nét vẽ sáng, lòng vảy giữ tối để còn đọc ra con rồng
          float k=uNhiet*1.45-(1.-e)*1.05+.16*(w-.5)*step(.01,uNhiet); c+=nong(k)*sat*(1.+.25*uNhiet); c=mix(c,nong(max(k,uNhiet*.85)),sat*smoothstep(.85,1.25,uNhiet)*.6); }
        #endif
        #ifdef SAM
        { float di=pow(.5+.5*sin(vW.y*5.4-uTime*6.2),7.),no=step(.80,h21(vec2(floor(uTime*16.),floor(vW.y*3.)))),fr=pow(1.-max(dot(N,V),0.),2.4); c+=base*n3.z*(-.25+1.9*di+1.1*no+1.5*uGlow); c+=vec3(.50,.20,1.5)*fr*m.x*(.16+.45*di+.4*uGlow); } // nhịp trống dồn từ dưới lên, thỉnh thoảng lóe như chớp
        #endif
        #ifdef DIEP
        { float k=smoothstep(.30,.42,(dot(N,uL)*.5+.5)*mix(.60,1.,sh)*(.55+.45*m.x)+.05*(fbm3(vT*60.)-.5)); vec3 t=uKeyC*.20+uSkyC*.44+uMidC*.10; t=mix(vec3(dot(t,vec3(.33))),t,.5); c=mix(c,base*mix(vec3(.52,.48,.56),vec3(1.16),k)*t,.80); // hai mảng sáng tối phẳng như in
          vec2 o=floor(vT*620.),g=h22(o); float sp=pow(max(0.,sin(g.x*6.28+dot(V,vec3(9.,7.,11.))*(2.+g.y*3.))),24.)*smoothstep(.16,.24,m.z)*smoothstep(.40,.25,m.z); c+=vec3(1.5,1.35,1.1)*sp*(.5+.5*sh); c+=vec3(.9,.75,.5)*pow(1.-max(dot(N,V),0.),4.)*.14; } // bột vỏ sò lấp lánh khi đổi góc nhìn
        #endif
        #ifdef HEAT
        float hot=uGlow*smoothstep(.25,.45,m.z),lock=uGlow*smoothstep(.07,.10,m.z)*smoothstep(.22,.18,m.z); vec2 q=vec2(vW.x+vW.z*.8,vW.y);
        if(hot>0.){ float w=fbm3(q*vec2(5.,3.2)-vec2(0.,uTime*1.1)),e=fbm3(q*vec2(13.,8.)-vec2(0.,uTime*2.2)); c=mix(c,c*vec3(1.5,.72,.5)+vec3(1.25,.17,.012)*smoothstep(.22,.78,w),hot); c+=vec3(2.6,.70,.09)*hot*(rim*.9+.55*smoothstep(.50,.80,e*.6+w*.5)); }
        if(lock>0.){ float w=fbm3(vec2(vT.x*90.,vT.y*30.-uTime*2.)); c=mix(c,mix(vec3(1.5,.16,.01),vec3(3.4,1.75,.42),smoothstep(.25,.72,w)),lock*.92); } // tóc cháy
        #endif
        c=mix(c*(1.-.35*uDark),vec3(.012,.013,.018),uInk); gl_FragColor=vec4(c,1.); }` });
}

// Áo choàng nước của bản đầu: người dùng thích tấm này hơn nên giữ nguyên dòng chảy, vân vàng, gấu bọt rách và cách bay; chỉ lùi ra sau cho vừa lưng giáp
function cloak(torso) {
  const cg = new THREE.PlaneGeometry(1, 1, 22, 30).translate(0, -0.5, 0);
  const cloakU = shared({ uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 }, uRach: { value: 0 } });
  const m = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: cloakU,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime; varying vec2 vT; varying vec3 vW,vN; ${VAI}
      vec3 f(vec2 u){ float v=max(1.-u.y,0.), x=(u.x-.5); float wd=mix(.52,1.42,pow(v,.8)); float t=uTime;
        float bil=uBay.x*.10+uBay.y*.12; float wav=(sin(v*7.-t*3.4-uGio*.5+x*3.)*.055+sin(v*13.-t*5.+x*9.)*.022)*v*(1.+uBay.x*.14);
        float fold=sin(x*21.+sin(v*3.+t)*.8)*.040*smoothstep(.05,.5,v);
        return vai(v)+vec3(x*wd+uBay.z*v*v,-v*(1.40-uBay.x*.035-uBay.y*.35),-.168-(1.-pow(abs(x)*2.,2.))*.07-v*v*(.20+bil*1.1)-v*bil*.5+wav+fold); }
      void main(){ vT=uv; vec3 p=f(uv),a=f(uv+vec2(.012,0.))-p,b=p-f(uv-vec2(0.,.012)); vN=normalize(mat3(modelMatrix)*cross(a,b)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uDark,uInk,uRach; uniform vec3 uL; varying vec2 vT; varying vec3 vW,vN;
      void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; float v=1.-vT.y;
        float flow=fbm(vec2(vT.x*7.+fbm3(vec2(vT.x*4.,v*3.-uTime*.7))*1.6,v*2.6-uTime*.95));
        float ln=abs(fract(flow*7.)-.5); float gold=smoothstep(.10,.0,.5-ln)*smoothstep(.1,.55,v);
        float edge=.90-uRach*(.12+.62*pow(vn(vec2(vT.x*7.+3.,2.)),1.6)+.16*vn(vec2(vT.x*37.,5.)))+.10*vn(vec2(vT.x*13.,uTime*1.4))-.14*vn(vec2(vT.x*31.,uTime*2.1)); float a=smoothstep(edge,edge-.05,v);
        float foam=smoothstep(edge-.13,edge-.01,v)*step(.42,vn(vec2(vT.x*46.,v*40.-uTime*5.)));
        float fr=pow(clamp(1.-dot(N,V),0.,1.),2.5), sp=pow(max(dot(reflect(-V,N),uL),0.),34.);
        float lit=.35+.9*max(dot(N,uL),0.); vec3 c=mix(vec3(.001,.022,.028),vec3(.02,.30,.28),smoothstep(.25,.8,flow)*lit+fr*.55);
        c+=vec3(1.05,.62,.2)*gold*.60+vec3(1.4,1.05,.6)*foam*.8+vec3(1.5,1.7,1.4)*sp;
        c=mix(c,vec3(1.1,.66,.22),smoothstep(.022,.008,min(min(vT.x,1.-vT.x),v*1.2)));
        c=mix(c*(1.-.3*uDark),vec3(.03),uInk); gl_FragColor=vec4(c,a*(.80+.2*fr)); }` }));
  m.position.set(0, 0.585, 0); m.renderOrder = 3; m.frustumCulled = false; m.userData.noShade = true; torso.add(khoacVai(m)); return cloakU;
}

// Áo choàng của Long Vương: vẫn dáng bay và dòng chảy của áo choàng nước cũ, nhưng nước tự sáng, gân vàng rực hơn và có một con rồng bơi lượn trong áo
function longCloak(torso, dai) {
  const U_ = cloak(torso), m = torso.children.at(-1), S_ = m.material; S_.uniforms.tD = { value: dai };
  S_.vertexShader = S_.vertexShader.replace('mix(.52,1.42,pow(v,.8))', 'mix(.56,1.74,pow(v,.8))').replace('-v*(1.40-', '-v*(1.47-');
  S_.fragmentShader = S_.fragmentShader.replace('vec3(1.5,1.7,1.4)*sp', 'vec3(.7,.9,.8)*sp').replace('uniform float uTime', 'uniform sampler2D tD; uniform float uTime').replace('c=mix(c*(1.-.3*uDark)', `
        c=c*1.25+vec3(.02,.42,.62)*pow(smoothstep(.42,.80,flow)+1e-4,2.)*(.55+.45*v)+vec3(1.5,.90,.26)*gold*.55+vec3(.10,.9,1.15)*fr*.5;
        { float s=(v-.10)/.74,t=uTime*1.15,cx=.5+.20*sin(s*7.4-t*2.)*(.35+.65*s)+.05*sin(t*.7),sl=.20*7.4/.74*cos(s*7.4-t*2.)*(.35+.65*s); float w=(vT.x-cx)*mix(.56,1.74,pow(max(v,1e-4),.8))/1.47/sqrt(1.+sl*sl*1.0); // uốn tấm ảnh rồng thẳng theo đường lượn, đầu ở phía vai
          vec2 q=vec2(1.-s*.97-.015,.5+w*4.1); vec2 dx=vec2(dFdx(vT.y),0.)*1.3,dy=vec2(dFdy(vT.y),0.)*1.3; vec4 d=s>0.&&s<1.&&q.y>.02&&q.y<.98?textureGrad(tD,q,dx,dy):vec4(0.);
          float nhip=.75+.25*sin(uTime*2.+s*9.); c=mix(c,mix(d.rgb*1.5,vec3(2.0,1.18,.36)*(.35+1.1*dot(d.rgb,vec3(.4,.5,.1))),.72)*nhip,d.a*.92); c+=vec3(1.3,.75,.2)*exp(-abs(w)*17.)*step(0.,s)*step(s,1.)*.22; }
        c=mix(c*(1.-.3*uDark)`); S_.needsUpdate = true; return U_;
}

// body: kết quả unpack(), map: { color, bump, stuff }
export function figure(size, body, map, defs, more) {
  const J = joints(size), mat = skinMat(map, defs, more), R = rig(J, body), mesh = new THREE.SkinnedMesh(body.geo, mat); mesh.frustumCulled = false; J.body.add(mesh); mesh.bind(R.skel, new THREE.Matrix4());
  mesh.onBeforeRender = () => tint(J.root.position.x, J.root.position.z); // mỗi người nhận ánh sáng của miền mình đang đứng
  const T = shared().uTime; let luc = 0; const F = { ...J, drape(P) { const dt = Math.min(0.1, Math.max(0, T.value - luc)); luc = T.value; R.drive(P, luc); const g = F.cloakU?.uGust?.value, k = 1 - Math.exp(-dt * 15); if (g) { g.x += (-(P.gust ?? 0) - g.x) * k; g.y += ((P.flare ?? 0) - g.y) * k; } if (F.charged) mat.uniforms.uGlow.value += ((P.glow ?? 0) - mat.uniforms.uGlow.value) * (1 - Math.exp(-dt * 26)); }, jade: mat, mesh, rig: R, live: true }; return F;
}
export function thuyTinhMoi(body, map) {
  const F = figure({ hip: 1.0, neck: 0.63, shoulder: 0.235, shoulderY: 0.53, upper: 0.31, fore: 0.27, thigh: 0.47, shin: 0.46 }, body, map); return Object.assign(F, { cloakU: cloak(F.torso), grip: [-0.4, 0.62], name: 'thuy' });
}
// Trang phục Long Vương: cùng bộ khớp, cỡ người và chỗ nắm với Thủy Tinh
export function longVuongMoi(body, map) {
  const F = figure({ hip: 1.0, neck: 0.63, shoulder: 0.235, shoulderY: 0.53, upper: 0.31, fore: 0.27, thigh: 0.47, shin: 0.46 }, body, map, { LONG: 1 }); return Object.assign(F, { cloakU: longCloak(F.torso, map.dai), grip: [-0.4, 0.62], name: 'thuy', bo: 'thuy-long' });
}
// form(k): 0 là lúc đi bộ, 1 là lúc cưỡi ngựa cháy: giáp đỏ rực, tóc bốc lửa (tô ngay trong skinMat), lưng khoác lửa, giáo đổi thành bó tre. bare: tay không cầm gì
export function thanhGiongMoi(body, map) {
  const F = figure({ hip: 1.03, neck: 0.7, shoulder: 0.3, shoulderY: 0.56, upper: 0.32, fore: 0.28, thigh: 0.48, shin: 0.48 }, body, map, { HEAT: 1 }), cloakU = cape(F.torso, 0.6, 0.62, 1.15, 1.15, 2), flame = F.torso.children.at(-1); flame.userData.noShade = true;
  const form = (k, bare) => { F.rig.hide.hold = k >= 0.5 || !!bare; F.rig.hide.bam = k < 0.5 || !!bare; flame.visible = k >= 0.5; F.jade.uniforms.uGlow.value = k * 0.85; }; form(0);
  return Object.assign(F, { cloakU, form, grip: [-0.75, 0.62], name: 'giong' });
}
export function sonTinhMoi(body, map) {
  const F = figure({ hip: 1.0, neck: 0.68, shoulder: 0.285, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.47, shin: 0.46 }, body, map), cloakU = cape(F.torso, 0.6, 0.58, 1.42, 1.36, 1); F.torso.children.at(-1).userData.noShade = true; return Object.assign(F, { cloakU, grip: [-0.62, 0.42], name: 'son' });
}
// Thân nhìn xuyên ra trời sao; đầu hố đen, vành tia, vành thiên thạch và áo choàng trời đêm giữ của bản cũ
export function hoDenMoi(body, map) {
  const F = figure({ hip: 0.98, neck: 0.7, shoulder: 0.29, shoulderY: 0.55, upper: 0.32, fore: 0.3, thigh: 0.46, shin: 0.45 }, body, map, { NIGHT: 1 }), sky = eclipse(F), pose = F.drape; sky.cloak.userData.noShade = true;
  return Object.assign(F, { drape: (P) => { pose(P); sky.tick(); }, cloakU: sky.cloakU, grip: [0.13, 0.3], name: 'ho' });
}
// Viền nét bút: vỏ phình ra theo pháp tuyến, chỗ đậm chỗ thanh, chỉ vẽ mặt sau
export function stroke(w) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: shared(), vertexShader: `#include <common>\n#include <skinning_pars_vertex>\n${NOISE}\nvoid main(){
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
transformed+=normalize(normal)*${w.toFixed(4)}*(.15+1.5*vn(position.xy*8.+position.z*5.));
#include <skinning_vertex>
gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.); }`, fragmentShader: 'void main(){ gl_FragColor=vec4(.012,.013,.018,1.); }' });
}
// Họa Sư: tô mảng mực loang, viền nét bút; ghost(v) là lúc tàng hình, chính chủ vẫn thấy mình lấm tấm
export function hoaSuMoi(body, map) {
  const F = figure({ hip: 0.92, neck: 0.6, shoulder: 0.2, shoulderY: 0.5, upper: 0.29, fore: 0.25, thigh: 0.44, shin: 0.42 }, body, map, { INK: 1, GHOST: 1 }, { uGhost: { value: 0 } });
  const line = new THREE.SkinnedMesh(body.geo, stroke(0.0075)); line.frustumCulled = false; line.userData.noShade = true; F.mesh.parent.add(line); line.bind(F.mesh.skeleton, new THREE.Matrix4());
  return Object.assign(F, { breeze: 0, brush: F.hold, ghost: (v) => { F.jade.uniforms.uGhost.value = v; line.visible = v < 0.01; }, grip: [-1.1, 0.6], name: 'hoa' });
}
// Thiên Lôi: vai là hai mặt trống sấm, lưng khoác một dải mây giông thỉnh thoảng loé sét
export function thienLoiMoi(body, map) {
  const F = figure({ hip: 0.98, neck: 0.66, shoulder: 0.30, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.46, shin: 0.45 }, body, map), cloakU = cape(F.torso, 0.6, 0.62, 1.30, 1.18, 3); F.torso.children.at(-1).userData.noShade = true; return Object.assign(F, { cloakU, charged: true, grip: [-0.55, 0.5], name: 'loi' }); // charged: hình xăm sét cháy theo P.glow
}
// Cao Lỗ: mai Kim Quy và ống tên đã nằm trong lưới nên không khoác áo choàng
export const caoLoMoi = (body, map) => Object.assign(figure({ hip: 0.99, neck: 0.67, shoulder: 0.27, shoulderY: 0.53, upper: 0.305, fore: 0.275, thigh: 0.465, shin: 0.455 }, body, map), { grip: [-0.56, 0.18], name: 'cao' });
// Hồ Ly Tinh: hai vuốt gắn cứng trên cẳng tay nên hướng vũ khí luôn đi theo cẳng tay
export const hoLyMoi = (body, map) => Object.assign(figure({ hip: 0.95, neck: 0.62, shoulder: 0.205, shoulderY: 0.50, upper: 0.285, fore: 0.25, thigh: 0.455, shin: 0.435 }, body, map), { grip: [-0.05, 0.05], claw: true, name: 'ly', double: () => hoLyMoi(body, map) }); // double: bầy phân thân trong phim
// Lạc Long Quân: nửa người giáp vảy đồng, nửa người xăm rồng. nhiet: độ nóng của lưỡi kiếm, xam: hình xăm sáng tới đâu
export const lacLongQuanMoi = (body, map) => { const F = figure({ hip: 0.98, neck: 0.66, shoulder: 0.30, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.46, shin: 0.45 }, body, map, { NUNG: 1 }, { uNhiet: { value: 0.35 }, uXam: { value: 0 } }), u = F.jade.uniforms; return Object.assign(F, { grip: [-0.1, 0.16], nhiet: (v) => { u.uNhiet.value = v; }, xam: (v) => { u.uXam.value = v; }, name: 'lac' }); };
// Chằn Tinh: trùm, nặn theo khổ người rồi phóng to. Khớp và dáng dùng chung với tướng nên phim chiêu cuối cũng đánh nó được
export const BIG = 3.1;
export const chanTinh = (body, map) => Object.assign(figure({ hip: 0.86, neck: 0.64, shoulder: 0.4, shoulderY: 0.5, upper: 0.4, fore: 0.37, thigh: 0.37, shin: 0.37 }, body, map), { grip: [-0.2, 0.2], name: 'chan', vai: 1.75 }); // vai: đóng phim chiêu cuối thì to gấp mấy người. Phim quay cho địch cỡ người, to hơn nữa là tràn khung
export const HEFT = { thuy: 1, hoa: 0.9, ho: 1.12, giong: 1, son: 1.16, loi: 1.2, cao: 0.94, ly: 0.8, lac: 1.04 }; // tướng nặng thì đà trễ hơn
export const MOI = { thuy: thuyTinhMoi, giong: thanhGiongMoi, son: sonTinhMoi, ho: hoDenMoi, hoa: hoaSuMoi, loi: thienLoiMoi, cao: caoLoMoi, ly: hoLyMoi, lac: lacLongQuanMoi, 'thuy-long': longVuongMoi, 'son-lua': hoaDiemSon, 'giong-nga': treNga, 'ho-nguyet': nguyetMau, 'hoa-diep': tranhDongHo, 'loi-trong': trongSam, 'cao-quy': ruaVang, 'ly-bach': bachHo };
