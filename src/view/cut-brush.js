import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { mat } from './figures.js';
import { pose } from './moves.js';
import { ARC, CUT_GEO, blade, surge } from './slash.js';
import { GEO, decal, glow } from './effects.js';
import { CUT, V, buildBurst, lin, ss, strip } from './cutkit.js';

// Nhất Bút: mực cả sân bị hút lên trời, cây bút khổng lồ giáng xuống, một nét chém đôi mặt trời và núi, im lặng, trang giấy rách, ấn son trời giáng
const TIP = 1.08, FLAT = 1.22, STROKE = 1.27, HUSH = 1.56, RIP = 1.94, TORN = 2.46, STAMP = CUT.out, GAP = 5.2, BIG = 17, SEAL = 11;

// Trang giấy kín màn hình phía sau nhân vật: mặt trời son, núi mực nhiều lớp, một vệt đất dưới chân
const SHEET = NOISE + /* glsl */`
  uniform float uAsp; varying vec2 vT;
  void main(){ vec2 q=vec2((vT.x-.5)*uAsp,vT.y-.5); vec3 c=vec3(.86,.815,.725)*(.965+.07*fbm(q*3.))+(vn(q*190.)-.5)*.018+(vn(q*vec2(14.,260.))-.5)*.022; c*=1.-.10*smoothstep(.35,.75,fbm(q*1.3+9.));
    vec2 s=q-vec2(.10,.075); float r=length(s)+.010*(vn(q*22.)-.5)+.006*(vn(q*70.)-.5),n=fbm(q*5.+2.); c=mix(c,mix(vec3(.62,.022,.012),vec3(1.05,.060,.024),n),smoothstep(.362,.350,r)*smoothstep(.16,.34,n+.35*smoothstep(.36,.1,r)+.12));
    for(int i=0;i<3;i++){ float k=float(i),top=-.055-.085*k+(.30-.05*k)*(fbm(vec2(q.x*(1.5+.8*k)+k*7.+1.6,k*3.))-.42)+.02*(vn(vec2(q.x*26.,k))-.5),d=top-q.y; if(d>0.) c=mix(c,mix(mix(vec3(.36,.345,.32),vec3(.11,.11,.12),k*.5),vec3(.80,.755,.67),smoothstep(-.02,.17+.05*k,d+.05*(fbm3(q*vec2(9.,22.)+k*5.)-.5))),.94); } // chân núi tan vào sương
    float g=abs(q.y+.325+.006*sin(q.x*9.)); c=mix(c,vec3(.014,.015,.021),smoothstep(.016,.006,g+.012*vn(q*vec2(6.,150.)))*smoothstep(.22,.5,fbm3(q*vec2(3.,90.))+.25)); gl_FragColor=vec4(c,1.); }`;
// Giọt mực bắn, lẫn giọt son
const DROP = /* glsl */`
  varying vec4 vR; varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float a=atan(p.y,p.x); if(length(p)*2.>.70+.14*sin(a*3.+vR.x*40.)+.12*sin(a*5.+vR.y*40.)) discard;
    gl_FragColor=vec4(vR.y<.24?vec3(1.1,.05,.02):vec3(.012,.013,.02),smoothstep(0.,.25,vA)); }`;

// Cây bút dựng theo cỡ 1, đầu ngòi ở gốc toạ độ
export function buildPen() {
  const uniforms = shared({ uPress: { value: 0 } }), pen = new THREE.Group(), red = mat('red'), gold = mat('gold');
  const hair = [[0.001, 0], [0.012, 0.03], [0.05, 0.16], [0.115, 0.38], [0.155, 0.62], [0.15, 0.82], [0.11, 1.0], [0.085, 1.06]].map(([x, y]) => new THREE.Vector2(x, y));
  pen.add(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(hair).getPoints(60), 72), new THREE.ShaderMaterial({ uniforms,
    vertexShader: /* glsl */`uniform float uPress; varying vec3 vW,vO,vA; void main(){ vec3 p=position; vO=p; vA=normalize(mat3(modelMatrix)*vec3(0.,1.,0.)); float k=pow(clamp(1.-p.y/.62,0.,1.),1.6)*uPress; p.xz*=1.+k*3.4; p.y-=.24*uPress*smoothstep(0.,.62,p.y); p.y=max(p.y,.004); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform vec3 uL; varying vec3 vW,vO,vA; void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,V)<0.)N=-N; float a=atan(vO.z,vO.x);
        float s=vn(vec2(a*34.,vO.y*2.5))*.6+vn(vec2(a*90.,vO.y*5.))*.4; vec3 T=normalize(vA+N*(s-.5)*.55),H=normalize(uL+V); float th=dot(T,H),sp=pow(sqrt(max(1.-th*th,0.)),60.),wet=1.-smoothstep(.60,.86,vO.y+.12*(vn(vec2(a*9.,1.))-.5)); // tóc bút: sáng theo sợi, nửa dưới đẫm mực
        vec3 c=mix(vec3(.46,.40,.32)*(.35+.9*s)*(.35+max(dot(N,uL),0.)),vec3(.010,.011,.016),wet)+vec3(1.,.93,.82)*sp*(.05+.42*smoothstep(.45,.8,s))*(1.-.55*wet); gl_FragColor=vec4(c,1.); }` })));
  for (const [r0, r1, y, l, m] of [[0.095, 0.1, 1.12, 0.16, gold], [0.074, 0.088, 3.6, 4.8, red], [0.092, 0.092, 1.5, 0.05, gold], [0.092, 0.092, 2.6, 0.05, gold]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 40), m); o.position.y = y; pen.add(o); }
  pen.scale.setScalar(BIG); pen.visible = false; return { pen, press: uniforms.uPress };
}

export function buildBrush(scene, snap) {
  const stage = scene.children.filter((o) => o.isMesh && o.visible); // trời và sân: tắt khi trang giấy che kín, đỡ 7 ms mỗi khung
  const { pen, press } = buildPen(), burst = buildBurst(DROP), u = shared({ uGo: { value: 0 }, uAt: { value: V() }, uAsp: { value: 1 }, uGone: { value: 0 } });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthFunc: THREE.AlwaysDepth, vertexShader: 'varying vec2 vT; void main(){ vT=uv; gl_Position=vec4(position.xy,.99999,1.); }', fragmentShader: SHEET }));
  sheet.frustumCulled = false; sheet.renderOrder = 2; // sau trời và sân, trước nhân vật
  // Dải mực bị hút khỏi mặt sân, xoắn lên trời
  const ribbons = strip(150, 60, { uniforms: u, blending: THREE.NormalBlending,
    vertexShader: /* glsl */`
      uniform float uGo; uniform vec3 uAt; attribute vec4 aR; varying vec3 vC; varying float vU,vS,vH;
      vec3 way(float h){ float a=aR.x*6.2832+h*(2.4+2.2*aR.y),r=mix(3.+24.*sqrt(aR.z),2.5+7.*aR.w,pow(h,.75)); return uAt+vec3(cos(a)*r,58.*pow(h,1.45)+.05,sin(a)*r); }
      void main(){ float h=clamp(uGo*(1.35+.5*aR.y)-.22*aR.w-position.y*(.20+.25*aR.z),0.,1.); vec3 p=way(h),t=normalize(way(h+.01)-p),s=normalize(cross(t,cameraPosition-p)); vU=position.y; vS=position.x; vH=h;
        vC=vec3(aR.w,aR.x,step(.80,aR.y)); p+=s*position.x*(.05+.62*aR.w*aR.w)*sin(3.14159*min(position.y*1.06,1.))*(.6+1.6*h)*smoothstep(3.,11.,distance(p,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: NOISE + 'varying vec3 vC; varying float vU,vS,vH; void main(){ float d=smoothstep(.22,.46,fbm3(vec2(vU*5.+vC.y*40.,vS*4.+vC.x*9.))+.30*(1.-vU)-.12*vS*vS); gl_FragColor=vec4(mix(vec3(.011,.012,.018),vec3(1.5,.07,.03),vC.z),d*smoothstep(0.,.02,vH)*smoothstep(1.,.9,vH)); }' });
  // Xoáy mực trên trời, nơi cây bút chui ra
  const eddy = new THREE.Mesh(new THREE.CircleGeometry(95, 64).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + /* glsl */`
      uniform float uGo,uTime,uGone; varying vec2 vP; void main(){ float r=length(vP),R=88.*uGo+.01,l=log(r+3.),t=uTime*2.2; vec2 d=vP/max(r,.01); float a=l*2.1-t*.5; vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*d*(2.+r*.045);
        float n=fbm(q*1.6+vec2(l*2.,-l)),k=n+.55*smoothstep(R*.75,0.,r)-.75*smoothstep(R*.35,R,r); float ink=smoothstep(.36,.60,k); gl_FragColor=vec4(mix(vec3(.010,.011,.017),vec3(.95,.045,.02),smoothstep(.60,.66,fbm3(q*3.2+7.))*smoothstep(R,R*.4,r)*.8),ink*(1.-uGone)); }` }));
  const splash = surge(24, 17, { heat: 0.3 }), wallL = surge(50, 9.5, { line: true, heat: 0.8 }), wallR = surge(50, 9.5, { line: true, heat: 0.8 }), ringS = surge(25, 11), arc = blade(CUT_GEO.wide, ARC, 1), stone = glow(GEO.seal, 7, { solid: true, seed: 1.3 }), stamp = decal(2, SEAL * 1.12);
  wallR.scale.x = -1; stone.scale.setScalar(SEAL); arc.scale.setScalar(9); burst.m.scale.setScalar(1.7);
  const all = [sheet, ribbons, eddy, pen, splash, wallL, wallR, ringS, arc, stone, stamp, burst.m]; scene.add(...all); const hideAll = (bare = false) => { all.forEach((o) => (o.visible = false)); stage.forEach((o) => (o.visible = !bare)); }; hideAll();
  const set = (o, k, v) => { o.material.uniforms[k].value = v; };

  let hero, enemy, have = false, still = null; const E = V(), H = V(), f = V(), r = V(), a = V(), b = V(), bias0 = V(), hero0 = V(), goal = V(0, 130, 0);
  const at = (out, x, side, y) => out.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y);
  const layer = (F, n) => F.root.traverse((o) => { if (o.isGroup) o.renderOrder = n; });
  const swing = (wu, sw, k = 1) => pose(hero, { act: { key: 'cutV', wu, sw, a: k } }, U.uTime.value);
  const stand = () => { hero.root.position.copy(H); hero.root.rotation.set(0, Math.atan2(f.x, f.z), 0); enemy.root.position.copy(E); enemy.root.rotation.set(0, Math.atan2(-f.x, -f.z), 0); };
  // x là số giây từ lúc ấn giáng xuống
  const stamped = (x) => { const on = x > 0 && x < 3.4; stamp.visible = x > -0.35 && x < 3.4; set(stamp, 'uQ', x > 0 ? 2 : lin(-0.35, 0, x) * 0.99); set(stamp, 'uT', Math.max(0, x)); set(stamp, 'uFade', 1 - ss(2.3, 3.4, x)); ringS.visible = x > 0 && x < 1.25; set(ringS, 'uQ', lin(0, 1.25, x)); burst.uniforms.uAge.value = Math.max(0, x); burst.m.visible = on; };

  // Một cú máy liền: đứng thấp sau lưng Họa Sư, ngước theo mực bay lên, rồi theo cây bút giáng xuống đầu địch
  function sky(t, cam) {
    const up = ss(0.02, 0.5, t), fall = Math.pow(lin(0.84, TIP, t), 1.9), x = Math.max(0, t - TIP), shake = OPT.calm ? 0 : 0.02 * ss(0.1, 0.5, t) + 0.05 * fall + (x > 0 ? 0.35 * Math.exp(-x * 9) : 0);
    stand(); hero.root.position.setY(0.3 * up * (1 - fall)); swing(ss(0.05, 0.42, t), lin(TIP - 0.14, TIP + 0.02, t)); pose(enemy, { hurt: 0.7 * up, limp: 0.35 * fall }, U.uTime.value);
    ribbons.visible = eddy.visible = true; u.uGo.value = lin(0, 1.05, t); u.uGone.value = 0; pen.visible = t > 0.2; at(pen.position, 1.6, 0, (11 + 57 * Math.pow(1 - lin(0.2, 0.7, t), 1.7) + 6 * ss(0.66, 0.86, t)) * (1 - fall)); pen.rotation.set(0.16 * (1 - fall), 0.6 + t, 0.20 * (1 - 0.7 * fall)); // chui ra khỏi xoáy mực, ghì lại một nhịp rồi mới giáng press.value = ss(TIP, TIP + 0.1, t);
    splash.visible = x > 0; set(splash, 'uQ', Math.min(0.5, x * 2.6)); const pull = ss(0, 0.55, t);
    at(cam.position, -8.2 - 9.8 * pull, 2.4 + 1.4 * pull, 1.5 - 0.6 * pull); cam.position.x += Math.sin(t * 91) * shake; cam.position.y += Math.sin(t * 77 + 1) * shake * 0.6 + 0.1 * shake;
    at(a, 1.6, 0, 1.5 + 10.5 * ss(0.06, 0.55, t) - 4.5 * ss(0.84, TIP + 0.03, t)); cam.up.set(0, 1, 0); cam.lookAt(a); cam.rotateZ(0.05 * Math.sin(t * 4) * pull); cam.fov = 58 + 22 * pull - 10 * fall; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  // Hai bóng mực nhìn ngang trên trang giấy, ống kính dài nên cảnh dẹt hẳn
  function flat(t, cam) {
    const sw = ss(STROKE, STROKE + 0.13, t), k = Math.max(0, t - STROKE - 0.08), jolt = OPT.calm || !k ? 0 : Math.exp(-k * 13) * 0.22, d = 67, h = Math.max(5.5, 9.6 / cam.aspect);
    hideAll(true); sheet.visible = true; u.uAsp.value = cam.aspect; stand(); swing(1, 0.02 + 0.18 * sw); pose(enemy, { hurt: 0.8 * ss(STROKE + 0.08, STROKE + 0.18, t) }, U.uTime.value);
    at(cam.position, -GAP / 2 + Math.sin(t * 90) * jolt, d, 1.75 + Math.cos(t * 77) * jolt); a.copy(cam.position).addScaledVector(r, -d).setY(1.75); cam.up.set(0, 1, 0); cam.lookAt(a); cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / d)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  // Sau vết rách: tường mực chạy dọc cả sân, địch bị hất lên, rồi khối ấn lớn bằng toà nhà giáng xuống
  function world(t, cam) {
    const x = t - STAMP, w = lin(RIP - 0.04, STAMP + 0.1, t), q = 1 - Math.pow(1 - w, 2.2), z = ss(STAMP + 0.05, CUT.end, t), jolt = OPT.calm ? 0 : 0.25 * Math.exp(-(t - RIP) * 5) + (x > 0 ? 0.9 * Math.exp(-x * 6.5) : 0);
    hideAll(); U.uInk.value = 0; stand(); swing(1, 0.2, 1 - ss(2.95, 3.3, t));
    const c = lin(RIP, STAMP, t), down = x > 0; enemy.root.position.setY(down ? 0.2 : 11 * Math.sin(Math.PI * Math.min(1, 0.12 + c * 0.88)) + 0.2); enemy.root.rotation.set(-0.35 - 1.17 * c, Math.atan2(-f.x, -f.z), 0, 'YXZ'); pose(enemy, { limp: 1 - 0.45 * c }, U.uTime.value);
    const g = lin(RIP, RIP + 1.25, t); wallL.visible = wallR.visible = g < 1; set(wallL, 'uQ', g); set(wallR, 'uQ', g); arc.visible = t < RIP + 0.7; set(arc, 'uQ', 0.5 + 0.5 * lin(RIP, RIP + 0.2, t)); set(arc, 'uFade', 1 - ss(RIP + 0.2, RIP + 0.7, t));
    stamped(x); const k = lin(STAMP - 0.3, STAMP, t), gone = ss(STAMP + 0.16, STAMP + 0.62, t); stone.visible = k > 0 && gone < 1; stone.position.y = 85 * (1 - k * k) + 0.02; set(stone, 'uQ', gone * 1.15);
    U.uRing.value.forEach((v, i) => { const e = x - i * 0.09; v.set(E.x, E.z, Math.max(0, e) * 38, e > 0 ? 0.9 * Math.exp(-e * 3) : 0); });
    at(cam.position, -GAP / 2 + 7.2 * q + 1.6 * z, 13 + 12 * q - 16.5 * z, 1.9 + 9.6 * q - 7.4 * z); at(a, -GAP / 2 + 1.4 * q + 0.2 * z, 0, 1.75 + 3.4 * q - 4.5 * z); a.y += Math.sin(t * 80) * jolt; a.x += Math.sin(t * 67) * jolt; cam.up.set(0, 1, 0); cam.lookAt(a); cam.fov = 54 + 8 * q - 6 * z; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  return {
    setPx(px) { burst.uniforms.uPx.value = px * 1.5; },
    start(h, e) {
      hero = h; enemy = e; have = false; still = null; E.copy(e.root.position).setY(0); hero0.copy(h.root.position); bias0.copy(U.uBias.value); f.copy(E).sub(hero0).setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x); at(H, -GAP, 0, 0);
      layer(h, 5); layer(e, 5); const yaw = Math.atan2(f.x, f.z); burst.m.position.copy(E); at(u.uAt.value, 1.6, 0, 0); at(eddy.position, 1.6, 0, 60); at(splash.position, 1.6, 0, 0); ringS.position.copy(E); stamp.position.copy(E).setY(0.07); stone.position.copy(E); stamp.rotation.y = stone.rotation.y = yaw + 0.3;
      for (const w of [wallL, wallR]) { at(w.position, -GAP - 3, 0, 0); w.rotation.y = yaw; } at(arc.position, -1.5, 0, 1.5); arc.rotation.set(0.9, yaw, 0, 'YXZ');
    },
    update(t, cam, post) {
      if (t >= HUSH && t < RIP) U.uTime.value = still ??= U.uTime.value; else still = null; // im lặng: cả thế giới đứng hình
      const x = t - STAMP, page = t >= FLAT && t < RIP, calm = OPT.calm; U.uInk.value = page ? 1 : 0; U.uBias.value.lerpVectors(bias0, goal, ss(0, 0.42, t)); U.uRing.value.forEach((q) => q.set(0, 0, 0, 0));
      post.uBars.value = ss(0, 0.18, t) * (1 - ss(3.05, CUT.end, t)); post.uDrain.value = 0; post.uHit.value.set(0.5, 0.5, 0, 0); post.uBlack.value = t < FLAT ? ss(FLAT - 0.05, FLAT - 0.01, t) : 0; // vành mực nuốt cả ống kính rồi mới lật sang trang giấy
      if (t < FLAT) { sky(t, cam); post.uStroke.value = post.uTear.value = post.uNeg.value = 0; return scene; }
      if (t < HUSH || !have) {
        flat(Math.min(t, HUSH), cam); const p1 = at(a, -GAP + 0.4, 0, 3.25).project(cam), x1 = p1.x / 2 + 0.5, y1 = p1.y / 2 + 0.5, p2 = b.copy(E).setY(1.05).project(cam), k = (p2.y / 2 + 0.5 - y1) / (p2.x / 2 + 0.5 - x1); post.uCut.value.set(y1 - k * x1, k);
        if (t >= HUSH) { snap(); have = true; }
      }
      const torn = t >= TORN; post.uStroke.value = torn ? 0 : lin(STROKE + 0.03, STROKE + 0.17, t); post.uNeg.value = !calm && t > STROKE + 0.17 && t < STROKE + 0.26 ? 1 : 0; // một lần đảo âm bản đúng lúc nét chém đi hết trang
      post.uTear.value = t < HUSH || torn ? 0 : 1e-4 + (1 - 1e-4) * Math.pow(lin(RIP, TORN, t), 1.25);
      if (t >= HUSH) world(Math.max(t, RIP), cam);
      if (x > 0) { b.copy(E).setY(1.5).project(cam); post.uHit.value.set(b.x / 2 + 0.5, b.y / 2 + 0.5, calm ? 0 : 0.08 * Math.exp(-x * 9), 0); } post.uFlash.value = x > 0 ? (calm ? 0.03 : 0.10) * Math.exp(-x * 12) : 0;
      return scene;
    },
    end() { layer(hero, 0); layer(enemy, 0); U.uInk.value = 0; hideAll(); U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); hero.root.position.copy(hero0); },
    after: stamped, // dấu son nguội dần, mực rơi nốt
  };
}
