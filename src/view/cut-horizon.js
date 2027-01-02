import * as THREE from 'three';
import { NOISE, OPT, SKY_HOLE, U, shared } from './glsl.js';
import { pose } from './moves.js';
import { CUT, V, buildBurst, lin, ss, strip } from './cutkit.js';

// Chân Trời Sự Kiện: sao kéo vệt về một điểm, hố đen trên trời tiến lại gần, sân vỡ bị hút lên, địch hoá sợi quấn quanh vành sáng, rồi nổ
const OPEN = 0.7, THREAD = 1.6, SINK = 2.28, DARK = 2.42, BLOW = CUT.out, NEAR = 7.4;
const TINT = { thuy: [0.15, 1.5, 1.35], hoa: [1.05, 1.0, 0.92], ho: [1.9, 0.62, 0.16], giong: [2.0, 1.1, 0.2], son: [0.6, 1.3, 0.3], loi: [0.45, 0.75, 2.0], cao: [2.0, 0.55, 0.12], ly: [0.2, 1.5, 1.6], lac: [2.2, 0.5, 0.06], chan: [0.9, 1.5, 0.2], tran: [0.9, 1.5, 0.2] };
const AXES = 'uniform vec3 uDir; vec3 A,X,Y; void axes(){ A=normalize(uDir); X=normalize(cross(A,vec3(0.,1.,0.))); Y=cross(X,A); }'; // A chỉ vào tâm hố đen

const DUST = NOISE + /* glsl */`
  uniform float uTime; varying vec4 vR; varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float r=length(p)*2.,x=min(abs(p.x),abs(p.y))*2.; if(r>1.) discard;
    float g=smoothstep(.5,.0,r)+smoothstep(.06,.0,x)*(1.-r)*.9; vec3 c=vR.y<.3?vec3(1.5,1.35,1.8):vR.y<.75?vec3(2.2,.95,.28):vec3(.55,.18,1.1); gl_FragColor=vec4(c*g*(.6+.6*sin(uTime*9.+vR.w*40.)),g*smoothstep(0.,.25,vA)); }`;

export function buildHorizon(scene) {
  const u = shared({ uDir: { value: V(0, 0, -1) }, uFlow: { value: 0 }, uRush: { value: 0 }, uEdge: { value: 0 }, uE: { value: V() }, uC: { value: V() }, uGo: { value: 0 }, uFrom: { value: V() }, uAt: { value: V() }, uR: { value: 1 }, uSpin: { value: 0 }, uTint: { value: V(1, 1, 1) }, uAsp: { value: 1 }, uFadeS: { value: 1 } });
  const stars = strip(1500, 1, { uniforms: u,
    vertexShader: AXES + /* glsl */`
      uniform float uFlow,uRush,uEdge; attribute vec4 aR; varying vec3 vC; varying float vY;
      void main(){ axes(); float q=fract(aR.w*7.+uFlow*(.5+aR.z)),t0=.12+2.0*sqrt(aR.x),th=t0*pow(1.-q,1.6)+.015,len=uRush*(.10+.42*aR.z)*(.3+q),t=th*(1.+len*position.y),ph=aR.y*6.2832;
        vec3 d=A*cos(t)+(X*cos(ph)+Y*sin(ph))*sin(t),s=Y*cos(ph)-X*sin(ph); vY=position.y; float w=.0008+.0016*aR.w*aR.w;
        vC=mix(vec3(.75,.88,1.5),vec3(1.7,.95,.5),step(.6,aR.z))*(.5+1.6*aR.w*aR.w)*smoothstep(0.,.2,q)*smoothstep(uEdge*1.05,uEdge*1.5+.01,th)*min(1.,uRush*3.); gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+(d+s*position.x*w)*300.,1.); }`,
    fragmentShader: 'varying vec3 vC; varying float vY; void main(){ gl_FragColor=vec4(vC*(1.-vY)*(1.-vY),1.); }' });
  // Thân địch hoá thành sợi, bay theo đường xoắn rồi quấn quanh vành photon
  const thread = strip(64, 110, { uniforms: u, depthTest: false,
    vertexShader: AXES + /* glsl */`
      uniform vec3 uFrom,uAt; uniform float uR,uSpin,uAsp; attribute vec4 aR; varying float vU,vH,vK;
      vec3 way(float h){ float ph=-1.9+(aR.x-.5)*.9+h*6.2,rho=uR*(1.02+.07*(aR.y-.35)+1.5*pow(max(1.-h,0.),2.)); vec3 o=uFrom+(X*(aR.x-.5)*.45+vec3(0.,1.7*(aR.z-.5),0.))*max(1.-h*2.,0.); return mix(o,uAt+(X*cos(ph)+Y*sin(ph))*rho,pow(smoothstep(0.,.62,h),1.5)); }
      void main(){ axes(); float h=clamp(uSpin*(1.35+.55*aR.z)-.10*aR.w-position.y*(.42+.35*aR.y),0.,2.); vU=position.y; vH=h; vK=aR.w; vec4 a=projectionMatrix*viewMatrix*vec4(way(h),1.),b=projectionMatrix*viewMatrix*vec4(way(h+.012),1.);
        vec2 d=(b.xy/b.w-a.xy/a.w)*vec2(uAsp,1.); d/=max(length(d),1e-5); gl_Position=a+vec4(vec2(-d.y/uAsp,d.x)*position.x*(.0011+.0026*aR.w*aR.w)*a.w,0.,0.); }`,
    fragmentShader: 'uniform vec3 uTint; uniform float uFadeS; varying float vU,vH,vK; void main(){ float a=sin(3.14159*min(vU*1.02,1.))*smoothstep(0.,.03,vH); vec3 c=mix(uTint,vec3(2.4,1.25,.55),smoothstep(.45,1.0,vH)); gl_FragColor=vec4(c*a*(.10+.55*vK)*uFadeS,1.); }' });
  // Mảnh sân bật lên rồi bị hút về tâm
  const rg = new THREE.InstancedBufferGeometry(), ico = new THREE.IcosahedronGeometry(1, 0); rg.setAttribute('position', ico.attributes.position); { const N = 420, r = new Float32Array(N * 4), p = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = Math.random() * 6.2832, d = 1.6 + 17 * Math.sqrt(Math.random()); p.set([Math.cos(a) * d, Math.sin(a) * d], i * 2); r.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); } rg.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); rg.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 2)); rg.instanceCount = N; }
  const rocks = new THREE.Mesh(rg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u,
    vertexShader: AXES + /* glsl */`
      uniform vec3 uE,uC; uniform float uGo; attribute vec4 aR; attribute vec2 aP; varying vec3 vW,vO;
      void main(){ axes(); float g=clamp(uGo*1.9-aR.x*.9,0.,1.); vec3 p0=uE+vec3(aP.x,-.35,aP.y),c=mix(p0+vec3(0.,4.*smoothstep(0.,.5,g)*(.4+aR.y),0.),uC,pow(g,3.2)); c+=(X*cos(aR.w*6.+g*5.)+Y*sin(aR.w*6.+g*5.))*sin(3.14159*g)*2.2*aR.z;
        vec3 q=position*vec3(1.,.45+.5*aR.z,.7+.5*aR.w)*(.10+.62*aR.y*aR.y*aR.y)*(1.-.5*g)*step(.001,g); vec3 k=normalize(aR.xyz-.45); float an=g*(4.+10.*aR.w); q=q*cos(an)+cross(k,q)*sin(an)+k*dot(k,q)*(1.-cos(an)); q+=A*dot(q,A)*3.*g*g; vO=position; vW=c+q; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: NOISE + /* glsl */`
      uniform vec3 uC,uL; varying vec3 vW,vO; void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; vec3 L=normalize(uC-vW); vec3 v=voro(vO.xy*2.2+vO.z);
        vec3 c=vec3(.016,.012,.024)*(.6+max(dot(N,uL),0.)*1.5)+vec3(1.5,.62,.20)*pow(max(dot(N,L),0.),1.5)*.55+vec3(1.3,.6,.22)*pow(1.-max(dot(N,V),0.),3.)*.6+vec3(2.6,.9,.2)*smoothstep(.06,.0,v.y)*.7; gl_FragColor=vec4(c,1.); }` }));
  rocks.frustumCulled = false; rocks.visible = false;
  const burst = buildBurst(DUST); scene.add(stars, thread, rocks, burst.m);

  let hero, enemy; const E = V(), H = V(), f = V(), r = V(), a = V(), b = V(), dir = V(), bias0 = V(), hero0 = V(), goal = V(0, 0, 130), UP = V(0, 1, 0);
  const at = (out, x, side, y) => out.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y);
  const calmSky = () => { U.uHole.value.set(...SKY_HOLE); U.uHoleR.value = 8.6; };
  const age = (x) => { burst.uniforms.uAge.value = x; burst.m.visible = x < 3.4; };

  return {
    setPx(px) { burst.uniforms.uPx.value = px; },
    start(h, e) {
      hero = h; enemy = e; E.copy(e.root.position).setY(0); hero0.copy(h.root.position); bias0.copy(U.uBias.value); f.copy(E).sub(hero0).setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x); at(H, -3.7, 0, 0);
      at(a, -5.9, -1.9, 0); dir.copy(E).sub(a).setY(0).normalize().multiplyScalar(Math.cos(0.27)).setY(Math.sin(0.27)); u.uDir.value.copy(dir); u.uE.value.copy(E); u.uC.value.copy(E).addScaledVector(dir, 34); u.uTint.value.set(...TINT[e.name]); burst.m.position.copy(E);
    },
    update(t, cam, post) {
      const T = U.uTime.value, k1 = lin(0, OPEN, t), pull = lin(THREAD, SINK, t), sink = lin(SINK, DARK, t), lit = t >= BLOW, x = Math.max(0, t - BLOW), jolt = OPT.calm ? 0 : 1;
      U.uBias.value.lerpVectors(bias0, goal, ss(0, 0.45, t)); U.uDark.value = lit ? 0.4 * (1 - ss(BLOW, 3.3, t)) : 0.45 * ss(0.2, 1.2, t);
      // hố đen: từ một điểm sáng tới choán nửa trời, rồi co sập lại
      if (lit) calmSky(); else { const D = t < SINK ? NEAR + 90 * Math.pow(1 - lin(OPEN - 0.1, THREAD, t), 3.4) - 1.6 * pull * pull : NEAR - 1.6 + 420 * Math.pow(sink, 2.2); U.uHole.value.set(dir.x, dir.y, dir.z, D); U.uHoleR.value = 8.6 - 4.9 * ss(1.0, 1.7, t); }
      const alpha = Math.asin(Math.min(0.95, 2.6 / U.uHole.value.w));
      U.uRing.value.forEach((q, i) => { const g = lit ? x - i * 0.1 : t - 0.75 - i * 0.28; lit ? q.set(E.x, E.z, Math.max(0, g) * 34, g > 0 ? 1.7 * Math.exp(-g * 2.6) : 0) : q.set(E.x, E.z, Math.max(0, 17 - g * 26), g > 0 && g < 0.62 ? 0.5 : 0); });

      hero.root.position.copy(H).setY(0.55 * ss(0.5, 1.1, t) * (1 - ss(2.9, 3.3, t))); hero.root.rotation.set(0, Math.atan2(f.x, f.z), 0); hero.cloakU.uSpeed.value = 3 + 3 * ss(OPEN, 1.2, t); hero.cloakU.uLift.value = ss(0.2, 0.9, t) * (1 - ss(2.8, 3.3, t)); hero.jade.uniforms.uGlow.value = 0.5 * ss(0.2, 0.8, t) * (1 - ss(2.7, 3.2, t));
      pose(hero, { act: { key: 'push', wu: ss(0.05, 0.4, t), sw: ss(OPEN - 0.05, OPEN + 0.35, t), a: 1 - ss(2.9, 3.3, t) }, air: 0.3 * ss(0.5, 1.1, t) * (1 - ss(2.8, 3.2, t)) }, T);

      // địch: bị nhấc lên, kéo dài về phía tâm, tan thành sợi; sau vụ nổ thì rơi xuống
      const lift = ss(1.05, THREAD, t), p = lin(THREAD, 2.02, t); enemy.root.visible = lit || t < 2.02; enemy.root.scale.setScalar(1);
      if (lit) { const w = lin(BLOW, 3.1, t); enemy.root.position.copy(E).setY(4.6 * (1 - w * w) + 0.2 * w); enemy.root.rotation.set(-0.35 - 1.17 * w, Math.atan2(-f.x, -f.z), 0, 'YXZ'); pose(enemy, { limp: 1 - 0.45 * w }, T); }
      else {
        enemy.root.rotation.set(-0.45 * lift, Math.atan2(-f.x, -f.z), 0.25 * lift, 'YXZ'); enemy.root.position.copy(E).setY(1.3 * lift); pose(enemy, { limp: ss(0.95, 1.4, t) }, T);
        if (p > 0) { const e = p * p; enemy.root.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(UP, dir), Math.min(1, p * 2.2)); enemy.root.position.addScaledVector(dir, 9 * e * p); enemy.root.scale.set(1 - 0.86 * p, 1 + 6 * e, 1 - 0.86 * p); }
      }

      // máy quay: vòng quanh hai người, dừng sau vai trái Hố Đen (bên phải có thanh kiếm che mất hố đen), rồi bị kéo theo và xoáy nghiêng
      cam.up.set(0, 1, 0); let roll = 0;
      if (t < OPEN) { const q = -0.35 + 1.55 * ss(0, OPEN + 0.12, t), R = 8.2 - 1.6 * k1; at(cam.position, -2.4 - Math.sin(q) * R, -Math.cos(q) * R, 2.5 - 1.2 * k1); cam.lookAt(at(a, -2.2 + 2.6 * k1, 0, 1.25 + 0.9 * k1)); cam.fov = 50; }
      else if (t < BLOW) {
        const q = ss(OPEN, THREAD, t), c = Math.pow(pull, 1.7), s = jolt * (0.012 * q + 0.05 * pull); at(cam.position, -6.3 + 0.9 * q + 6.2 * c, -1.95 + 0.1 * q + 1.5 * c, 1.0 - 0.3 * q + 2.6 * c); cam.position.x += Math.sin(t * 83) * s; cam.position.y += Math.sin(t * 71 + 1) * s;
        a.copy(cam.position).addScaledVector(dir, 20); a.y -= 2.6 * (1 - c); cam.lookAt(a); roll = 0.62 * c + 0.05 * Math.sin(t * 5) * q; cam.fov = 52 + 5 * q + 26 * c;
      } else { const q = ss(BLOW, CUT.end, t); at(cam.position, 5.6 + 0.9 * q, 3.7 + 0.6 * q, 1.2 + 1.6 * q); at(a, -0.6, 0, 2.1 - 0.9 * q); a.y += Math.sin(t * 80) * Math.exp(-x * 6) * 0.45 * jolt; a.x += Math.sin(t * 67) * Math.exp(-x * 6) * 0.3 * jolt; cam.lookAt(a); cam.fov = 56 + 14 * Math.exp(-x * 8) * jolt; }
      cam.rotateZ(roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld();

      u.uAsp.value = cam.aspect; u.uFlow.value = 0.25 * t + 1.1 * Math.pow(lin(0, DARK, t), 2.4) * 2; u.uRush.value = ss(0.08, 0.8, t) * (1 - sink); u.uEdge.value = alpha; stars.visible = !lit;
      rocks.visible = t > OPEN && t < DARK; u.uGo.value = lin(OPEN + 0.05, SINK, t);
      thread.visible = t > THREAD + 0.12 && t < DARK; u.uSpin.value = lin(THREAD + 0.12, SINK + 0.05, t); u.uFrom.value.copy(enemy.root.position); u.uFrom.value.y += 0.9 * (1 - p); u.uAt.value.copy(cam.position).addScaledVector(dir, 30); u.uR.value = 30 * Math.tan(Math.min(1.2, alpha)) * 1.02; u.uFadeS.value = 1 - sink;

      post.uBars.value = ss(0, 0.18, t) * (1 - ss(3.05, CUT.end, t)); post.uBlack.value = lit ? 0 : ss(DARK - 0.05, DARK + 0.02, t);
      b.copy(cam.position).addScaledVector(dir, 50); if (lit) at(b, 0, 0, 1.4); b.project(cam); const smear = lit ? 0.30 * Math.exp(-x * 7) : 0.03 * ss(0.15, 0.6, t) * (1 - ss(0.7, 1.0, t)) + 0.07 * pull * pull; post.uHit.value.set(b.x / 2 + 0.5, b.y / 2 + 0.5, b.z < 1 && jolt ? smear : 0, 0);
      post.uFlash.value = !lit ? 0 : OPT.calm ? 0.3 * (1 - lin(0, 0.6, x)) : Math.exp(-x * 8) * (1 - lin(0.35, 0.7, x)); age(lit ? x : 9);
      return scene;
    },
    end() {
      calmSky(); stars.visible = thread.visible = rocks.visible = burst.m.visible = false; enemy.root.visible = true; enemy.root.scale.setScalar(1);
      U.uDark.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); hero.jade.uniforms.uGlow.value = 0; hero.root.position.copy(hero0);
    },
    after(x) { age(x); }, // bụi sao rơi nốt
  };
}
