import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { fabled } from './legend.js';
import { pose } from './moves.js';
import { V, buildBurst, lin, ss, strip } from './cutkit.js';

// Bay Về Trời: con ngựa cháy Gióng vừa thả húc địch bốc khỏi sân, phi thẳng lên trời, vọt qua vầng trăng trên biển mây rồi kéo cả địch lao xuống thành sao băng
export const SOAR = { catch: 0.52, climb: 0.8, crest: 2, dive: 2.7, fall: 3.18, out: 3.6, end: 4.4 };
const SEA = 65, TOP = 78, SIZE = 1.35;

export const EMBERS = NOISE + /* glsl */`
  varying vec4 vR; varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float r=length(p)*2.; if(r>1.||vR.z<.4) discard; vec3 c=vR.y<.24?vec3(.10,.09,.11):mix(vec3(1.9,.26,.03),vec3(3.,1.5,.34),vR.w); gl_FragColor=vec4(c,smoothstep(1.,.35,r)*smoothstep(0.,.25,vA)); }`;

// Chất lửa cho vỏ sao băng và lốc lửa lúc lên ngựa: v = 0 là gốc lửa, v = 1 là ngọn, uRim là độ sáng thêm ở mép
export const flames = (uniforms) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms,
  vertexShader: 'varying vec2 vT; varying vec3 vN,vW; void main(){ vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: NOISE + /* glsl */`
    uniform float uTime,uHeat,uRim; varying vec2 vT; varying vec3 vN,vW; void main(){ float v=vT.y,x=abs(vT.x-.5)*12.,n=fbm(vec2(x+.5*sin(v*6.-uTime*9.),v*5.-uTime*11.)),e=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))); float k=smoothstep(.36,.80,n+.42*(1.-v)-.42*v*v)*smoothstep(1.,.6,v)*(.30+uRim*e);
      gl_FragColor=vec4(mix(vec3(1.4,.14,.01),mix(vec3(2.8,.95,.14),vec3(3.2,2.5,1.3),smoothstep(.75,1.1,n+.4*(1.-v))),smoothstep(.1,.7,k))*k*uHeat,1.); }` });

export function buildSoar(scene) {
  const F = SOAR, u = shared({ uE: { value: V() }, uGap: { value: 0 }, uAx: { value: V(0, 1, 0) }, uC: { value: V() }, uFlow: { value: 0 }, uLen: { value: 6 }, uPow: { value: 0 }, uAsp: { value: 1 }, uHeat: { value: 1 }, uRim: { value: 0.9 } });
  // Biển mây sơn mài: sóng mây son then, viền đồng mức dát vàng. uGap là lỗ thủng sao băng khoét ra
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 150, 150).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u,
    vertexShader: NOISE + 'uniform float uTime; varying vec3 vW; varying float vH; void main(){ vec4 w=modelMatrix*vec4(position,1.); vec2 q=w.xz*.026; vH=fbm(q+fbm3(q*1.7+uTime*.03)*.9); w.y+=46.*(vH-.55); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`
      uniform float uGap; uniform vec3 uE,uMoon; varying vec3 vW; varying float vH;
      void main(){ float r=length(vW.xz-uE.xz)-9.*vn(vW.xz*.2); if(r<uGap) discard; vec3 V=cameraPosition-vW; float D=length(V),f=vH*11.,w=fwidth(f)*1.1,iso=abs(fract(f)-.5); vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(N.y<0.) N=-N;
        float mo=pow(max(dot(N,normalize(uMoon+vec3(0.,.35,0.))),0.),2.); vec3 c=mix(vec3(.030,.006,.006),vec3(.95,.20,.055),smoothstep(.38,.74,vH))*(.35+1.9*mo); c+=vec3(1.25,.70,.20)*smoothstep(.06+w,.06,.5-iso)*(.22+1.1*mo)*smoothstep(1.4,.3,w); c+=vec3(1.5,.62,.16)*exp(-max(r-uGap,0.)*.35)*step(.5,uGap)*1.6;
        c=mix(vec3(.16,.022,.010),c,exp(-D*.0045)); gl_FragColor=vec4(c,1.); }` }));
  sea.frustumCulled = false; sea.visible = false; u.uMoon = U.uMoon;
  // Vỏ lửa quanh sao băng, mũi ở gốc, đuôi về -z
  const shell = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 30 }, (_, i) => { const s = i / 29; return new THREE.Vector2(0.02 + 2.5 * Math.sqrt(s) * (1 - 0.25 * s), -s * 13); }), 44).rotateX(Math.PI / 2), flames(u));
  shell.frustumCulled = false; shell.visible = false;
  // Vệt gió chạy ngược theo trục uAx quanh uC
  const wind = strip(420, 1, { uniforms: u, vertexShader: /* glsl */`
      uniform vec3 uAx,uC; uniform float uFlow,uLen,uAsp; attribute vec4 aR; varying float vY,vK;
      void main(){ vec3 X=normalize(cross(uAx,vec3(.31,.2,.93))),Y=cross(uAx,X); float a=aR.x*6.2832,r=2.8+13.*sqrt(aR.y),z=(fract(aR.z-uFlow*(.6+.6*aR.w))-.5)*70.; vec3 c=uC+(X*cos(a)+Y*sin(a))*r+uAx*z; vY=position.y; vK=aR.w*smoothstep(35.,22.,abs(z)); vec4 A=projectionMatrix*viewMatrix*vec4(c,1.),B=projectionMatrix*viewMatrix*vec4(c+uAx*uLen*(.4+aR.w),1.);
        vec2 d=(B.xy/max(B.w,.1)-A.xy/max(A.w,.1))*vec2(uAsp,1.); d/=max(length(d),1e-5); vec4 q=position.y<.5?A:B; if(A.w<.3||B.w<.3) vK=0.; gl_Position=q+vec4(vec2(-d.y/uAsp,d.x)*position.x*.0022*q.w,0.,0.); }`,
    fragmentShader: 'uniform float uPow; varying float vY,vK; void main(){ gl_FragColor=vec4(vec3(2.2,1.0,.32)*sin(3.14159*vY)*vK*uPow,1.); }' });
  const horse = fabled('iron', { hot: 1 }), burst = buildBurst(EMBERS); horse.visible = false; horse.scale.setScalar(SIZE); horse.rotation.order = 'YXZ'; scene.add(sea, shell, wind, horse, burst.m);

  let hero, enemy, face = 0, cast = false; const E = V(), f = V(), r = V(), a = V(), b = V(), p = V(), hero0 = V(), moon0 = V(), bias0 = V(), goal = V(130, 0, 0); let S = horse.material.uniforms; const dress = (art, k) => { const n = k.models.iron({ foe: false, hot: 1 }); horse.geometry = n.geometry; horse.material = n.material; S = n.material.uniforms; };
  const at = (out, x, side, y) => out.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y), age = (x) => { burst.uniforms.uAge.value = x; burst.m.visible = x < 3.4; };
  // Đặt người theo chỗ [x, y, z] trên thân ngựa
  const seat = (o, x, y, z) => { horse.updateMatrixWorld(); o.root.position.copy(horse.localToWorld(b.set(x, y, z))); };

  return {
    dress,
    setPx(px) { burst.uniforms.uPx.value = px; },
    start(h, e) {
      hero = h; enemy = e; E.copy(e.root.position).setY(0); hero0.copy(h.root.position); bias0.copy(U.uBias.value); moon0.copy(U.uMoon.value); f.copy(E).sub(hero0).setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x); face = Math.atan2(f.x, f.z); cast = true;
      U.uMoon.value.copy(f).setY(0.17).normalize(); u.uE.value.copy(E); burst.m.position.copy(E); sea.position.copy(E).setY(SEA);
    },
    update(t, cam, post) {
      const T = U.uTime.value, jolt = OPT.calm ? 0 : 1, lit = t >= F.out, x = Math.max(0, t - F.out), up = lin(F.climb, F.crest, t), glide = lin(F.crest, F.dive, t), drop = lin(F.dive, F.out, t), moonlit = t >= F.crest && t < F.dive, high = t >= F.crest && t < F.fall;
      const shake = (k) => jolt * k * (Math.sin(t * 97) + Math.sin(t * 61 + 2)) * 0.5;
      U.uBias.value.lerpVectors(bias0, goal, ss(0, 0.45, t)); U.uDark.value = lit ? 0.45 * (1 - ss(F.out, 4.2, t)) : 0.4 * ss(0.2, 0.9, t) * (moonlit ? 0.4 : 1);
      U.uRing.value.forEach((q, i) => { const g = lit ? x - i * 0.08 : t - F.catch - i * 0.1; q.set(E.x, E.z, Math.max(0, g) * (lit ? 34 : 24), g > 0 ? (lit ? 2.8 : 1.6) * Math.exp(-g * 2.8) : 0); });

      // Ngựa: phi tới húc, chồm lên, bay vút, lướt qua trăng, cắm xuống
      let pitch = 0, yaw = face, spin = 0;
      if (t < F.climb) { const k = lin(0, F.catch, t), g = lin(F.catch, F.climb, t); at(horse.position, -15 + 12.2 * k ** 1.25 + 3.4 * g, 0, 2.2 * g * g); pitch = -1.0 * ss(0, 1, g); }
      else if (t < F.crest) { at(horse.position, 0.6 + 4 * up, 0, 2.2 + 74 * up ** 1.7); pitch = -1.0 - 0.38 * ss(0, 0.3, up); spin = 2.6 * ss(0, 1, up); }
      else if (t < F.dive) { at(horse.position, 0, 4.4 - 8.4 * glide, TOP + 2.4 * Math.sin(Math.PI * (0.15 + 0.75 * glide))); yaw = Math.atan2(-r.x, -r.z); pitch = -0.42 + 0.72 * glide; }
      else if (!lit) { const k = drop ** 1.5; at(horse.position, 0, 0, 1.2 + TOP * (1 - k)); pitch = 1.42; spin = 1.4 * drop; }
      else { const k = ss(F.out, 4.1, t); at(horse.position, -2.6 - 0.8 * k, -1.2, 1.5 * Math.sin(Math.PI * lin(0, 0.5, x)) * 0.6); pitch = -0.75 * ss(0.05, 0.35, x) * (1 - ss(0.5, 0.78, x)); }
      horse.rotation.set(pitch, yaw + spin, 0); horse.visible = true; S.uT.value = t * 17 * (moonlit ? 0.32 : 1); S.uQ.value = moonlit ? 0.75 : Math.min(1, Math.max(0, -pitch) * (lit ? 1.2 : 0.5)) + (drop && !lit ? 0.8 : 0); S.uFade.value = lit ? 1 - ss(4.0, F.end, t) : 1;
      if (lit) horse.position.y += Math.max(0, Math.sin(-pitch)) * 1.1;

      // Gióng đã xuống ngựa: chỉ hiện ở cảnh cuối, chống giáo đứng nhìn sao băng rơi
      hero.root.visible = lit; if (lit) { at(hero.root.position, -5.4, 1.9, 0); hero.root.rotation.set(0, face, 0, 'YXZ'); pose(hero, { act: { key: 'rally', wu: 1, sw: 0.3, a: 1 - ss(0.5, 0.8, x) } }, T); }

      // Địch: đứng chờ, bị húc văng lên đầu ngựa, chở lên trời, hất tung trước mặt trăng, rồi bị dìm xuống đất
      if (t < F.catch) { enemy.root.position.copy(E); enemy.root.rotation.set(0, face + Math.PI, 0, 'YXZ'); pose(enemy, { hurt: 0.5 * ss(0.2, F.catch, t) }, T); }
      else if (t < F.crest) { seat(enemy, 0, 1.35, 1.75); enemy.root.rotation.set(-0.95 - 0.35 * Math.sin(t * 9), yaw + spin + Math.PI, 0.25, 'YXZ'); pose(enemy, { limp: ss(F.catch, 0.75, t) }, T); }
      else if (t < F.dive) { at(enemy.root.position, 0, -1.2 - 3.4 * glide, TOP + 4 + 2.4 * Math.sin(Math.PI * (0.2 + 0.6 * glide))); enemy.root.rotation.set(-1.1 - 2.2 * glide, yaw + Math.PI, 0.4, 'YXZ'); pose(enemy, { limp: 1 }, T); }
      else if (!lit) { at(enemy.root.position, 0.2, 0.1, Math.max(0.2, horse.position.y - 4.1)); enemy.root.rotation.set(-1.45, face + Math.PI + spin, 0, 'YXZ'); pose(enemy, { limp: 1 }, T); }
      else { const k = lin(0, 0.42, x); at(enemy.root.position, 1.5 * k, 0.3 * k, 0.18 + 1.6 * Math.sin(Math.PI * k) * (1 - k)); enemy.root.rotation.set(-1.52, face + Math.PI + 0.5 * k, 0, 'YXZ'); pose(enemy, { limp: 1 - 0.45 * k }, T); }

      sea.visible = high; u.uGap.value = t < F.dive ? 0 : 46 * ss(F.dive + 0.02, F.dive + 0.34, t);
      shell.visible = !lit && (up > 0.02 || drop > 0) && !moonlit; if (shell.visible) { p.set(0, 0, 1).applyQuaternion(horse.quaternion); horse.localToWorld(b.set(0, 1.35, 2.5)); shell.position.copy(b).addScaledVector(p, drop ? 1.9 : -2.2); shell.quaternion.copy(horse.quaternion); const w = t > F.fall ? 1.9 : drop ? 1.25 : 0.8; shell.scale.set(w, w, t > F.fall ? 3.4 : 1.2); u.uHeat.value = drop ? 0.55 + 0.6 * drop : 0.34 * ss(0, 0.3, up); }

      cam.up.set(0, 1, 0); let tilt = 0;
      if (t < 0.3) { const k = ss(0, 0.3, t); at(cam.position, -9.4 + 4.6 * k, 5.2, 0.6 + 0.2 * k); cam.lookAt(at(a, -14 + 9 * k, 0, 1.75)); cam.fov = 60; }
      else if (t < F.climb) { const k = lin(0.3, F.climb, t), j = t > F.catch ? Math.exp(-(t - F.catch) * 9) * 0.5 : 0; at(cam.position, 1.6 + 2.6 * k, 4.4 - 0.6 * k, 0.8 + 0.3 * k); at(a, horse.visible && t > F.catch ? 0.2 : -1.8, 0, 1.5 + 2 * ss(F.catch, F.climb, t)); a.y += shake(j); a.x += shake(j); cam.lookAt(a); cam.fov = 60; }
      else if (t < F.crest) { const g = 0.6 + 1.5 * up; p.copy(horse.position); cam.position.set(p.x + Math.sin(g) * 5.4, p.y + 7.6 - 1.4 * up, p.z + Math.cos(g) * 5.4); a.copy(p).setY(p.y + 0.6); a.x += shake(0.10); a.z += shake(0.08); cam.lookAt(a); cam.fov = 64 + 10 * up; tilt = 0.25 * Math.sin(up * 4); }
      else if (moonlit) { at(cam.position, -25, 0.8 - 1.6 * glide, TOP - 0.6); cam.lookAt(at(a, 0, 0.8 - 1.6 * glide, TOP + 3.3)); cam.fov = 31 - 2 * glide; }
      else if (t < F.fall) { const k = lin(F.dive, F.fall, t); p.copy(horse.position); at(cam.position, -5.6 + 1.4 * k, 2.6 - 1.2 * k, p.y + 8.5 - 1.5 * k); at(a, 0.4, 0, p.y - 2.5); a.x += shake(0.2); a.z += shake(0.2); cam.lookAt(a); cam.fov = 62 + 16 * k; tilt = -0.35 * k; }
      else if (!lit) { const k = lin(F.fall, F.out, t); at(cam.position, 17 - 2 * k, 9, 1.6); at(a, 0, 0, 19 - 15.5 * k ** 1.4); a.x += shake(0.3 * k); a.y += shake(0.4 * k); cam.lookAt(a); cam.fov = 70; }
      else { const q = ss(F.out, F.end, t); at(cam.position, 5.8 + 0.7 * q, 4 + 0.4 * q, 0.95 + 1.3 * q); at(a, -0.9, -0.2, 1.7 - 0.2 * q); const j = jolt * Math.exp(-x * 6); a.y += Math.sin(t * 80) * j * 0.5; a.x += Math.sin(t * 67) * j * 0.35; cam.lookAt(a); cam.fov = 58 + 15 * Math.exp(-x * 8) * jolt; }
      cam.rotateZ(tilt * jolt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();

      wind.visible = (t > 0.05 && t < F.crest) || (t >= F.dive && t < F.fall); u.uAsp.value = cam.aspect; u.uC.value.copy(cam.position).lerp(horse.position, 0.5); if (t < F.catch) u.uAx.value.copy(f); else u.uAx.value.set(0, drop ? -1 : 1, 0).addScaledVector(f, 0.02).normalize(); u.uFlow.value = t * (drop ? 3.4 : 2.4); u.uLen.value = t < F.climb ? 3 : 8; u.uPow.value = t < F.climb ? 0.5 : 0.35 + 0.5 * (drop || up);

      post.uBars.value = ss(0, 0.18, t) * (1 - ss(4.05, F.end, t));
      const hitAt = t < F.crest ? at(b, 0.4, 0, 1.6) : lit ? at(b, 0, 0, 1) : b.copy(horse.position); if (t >= F.climb && t < F.crest) b.copy(horse.position); hitAt.project(cam);
      const smear = lit ? 0.32 * Math.exp(-x * 7) : t < F.climb ? 0.16 * Math.exp(-Math.max(0, t - F.catch) * 9) * +(t > F.catch) : moonlit ? 0 : 0.025 + 0.045 * (up || drop); post.uHit.value.set(b.x / 2 + 0.5, b.y / 2 + 0.5, b.z < 1 && jolt ? smear : 0, jolt && t >= F.catch && t < F.catch + 0.05 ? 1 : 0);
      const wink = (c, w) => Math.exp(-(((t - c) / w) ** 2)); post.uFlash.value = lit ? (OPT.calm ? 0.3 * (1 - lin(0, 0.6, x)) : Math.exp(-x * 8) * (1 - lin(0.35, 0.7, x))) : (OPT.calm ? 0.2 : 0.55) * wink(F.crest, 0.05); post.uBlack.value = 0;
      age(lit ? x : 9);
      return scene;
    },
    end() {
      sea.visible = shell.visible = wind.visible = horse.visible = burst.m.visible = false; if (cast) U.uMoon.value.copy(moon0); cast = false; U.uDark.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0));
      hero.root.visible = true; hero.root.position.copy(hero0); enemy.root.scale.setScalar(1);
    },
    after: age, // tàn lửa rơi nốt
  };
}
