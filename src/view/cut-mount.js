import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fabled } from './legend.js';
import { pose } from './moves.js';
import { V, buildBurst, lin, ss } from './cutkit.js';

// Núi Cao Bấy Nhiêu: bổ rìu cho núi mọc vây lấy địch, ngọn dưới chân đội địch lên cao dần giữa rừng núi, rồi cả một trái núi khác bị lật úp giáng xuống
export const RISE = { strike: 0.34, ring: 0.5, lift: 0.86, hang: 2, drop: 2.74, far: 3.24, out: 3.6, end: 4.4 };
const HIGH = 34, SEE = [[-19, -6, 9, 33], [-30, 20, 14, 44], [-44, -30, 17, 52], [16, 26, 12, 30], [30, -22, 13, 40], [44, 12, 18, 55], [4, -38, 14, 36], [-8, 46, 16, 48], [62, -48, 22, 66], [-70, 6, 24, 72], [22, 64, 20, 58], [-52, 58, 22, 62], [70, 40, 24, 60], [-24, -66, 22, 64]]; // [dọc, ngang, bán kính, cao]

const GRIT = NOISE + /* glsl */`
  varying vec4 vR; varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float r=max(abs(p.x)+.4*abs(p.y),abs(p.y))*2.; if(r>.8) discard; vec3 c=vR.y<.55?mix(vec3(.10,.10,.095),vec3(.46,.44,.38),vR.w):vR.y<.90?mix(vec3(.30,.26,.20),vec3(.62,.57,.47),vR.w):vec3(.10,.15,.05); gl_FragColor=vec4(c,smoothstep(0.,.25,vA)); }`;

export function buildRise(scene) {
  const F = RISE, u = shared({ uAge: { value: 0 } }), burst = buildBurst(GRIT), rock = (kind = 'rock') => { const o = fabled(kind); o.visible = false; scene.add(o); return o; };
  const ring = rock('range'), pillar = rock(), fall = rock(), far = SEE.map((_, i) => { const o = rock(); o.rotation.y = i * 1.7; return o; }), path = Array.from({ length: 6 }, (_, i) => { const o = rock(); o.rotation.y = i * 2.1; return o; }); fall.rotation.x = Math.PI;
  // Đá tảng văng theo đường ném xiên, chạm sân thì nằm lại
  const g = new THREE.InstancedBufferGeometry(), N = 230, R = new Float32Array(N * 4).map(() => Math.random()); g.setAttribute('position', new THREE.IcosahedronGeometry(1, 0).attributes.position); g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = N;
  const slabs = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u,
    vertexShader: /* glsl */`
      uniform float uAge; attribute vec4 aR; varying vec3 vW,vO; varying float vS;
      void main(){ float a=aR.x*6.2832,s=.10+.62*aR.y*aR.y*aR.y,vy=6.+15.*aR.z,T=min(uAge,(vy+sqrt(vy*vy+60.))/22.),k=T; vec3 c=vec3(cos(a),0.,sin(a))*(1.6+(3.+13.*aR.w)*k); c.y=max(s*.5,1.5+vy*k-11.*k*k); vec3 q=position*vec3(1.,.55+.4*aR.z,.75)*s*smoothstep(1.7,1.1,uAge+.4*aR.x),ax=normalize(aR.xyz-.45); float n=k*(4.+9.*aR.w); q=q*cos(n)+cross(ax,q)*sin(n)+ax*dot(ax,q)*(1.-cos(n)); vO=position; vS=aR.w; vec4 w=modelMatrix*vec4(c+q,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform vec3 uL; varying vec3 vW,vO; varying float vS; void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float nl=max(dot(N,uL),0.),n=fbm3(vO.xy*2.4+vO.z*1.7+vS*9.); vec3 v=voro(vO.xy*1.7+vO.z); vec3 c=mix(vec3(.12,.12,.115),vec3(.60,.57,.49),n)*(.60+1.0*nl); c*=.55+.6*smoothstep(.0,.16,v.y); c=mix(c,vec3(.10,.15,.05)*(.4+nl),smoothstep(.55,.85,N.y+.4*(n-.5))*.6); gl_FragColor=vec4(c,1.); }` }));
  slabs.frustumCulled = false; slabs.visible = false; scene.add(slabs, burst.m); const all = [ring, pillar, fall, ...far, ...path];

  let hero, enemy, face = 0; const E = V(), f = V(), r = V(), a = V(), b = V(), perch = V(), hero0 = V(), bias0 = V(), goal = V(0, 130, 0), set = (o, k, v) => { o.material.uniforms[k].value = v; };
  const at = (out, x, side, y) => out.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y), age = (x) => { burst.uniforms.uAge.value = u.uAge.value = x; burst.m.visible = x < 3.4; slabs.visible = x < 1.7; };
  const grow = (o, w, h) => { o.visible = h > 0.02; o.scale.set(w, Math.max(h, 0.01), w); };

  return {
    dress(art, k) { // núi đá nặn sẵn, da đá và rêu thật
      const unit = [k.geo.nui0, k.geo.nui1].map((q) => { const o = q.clone(), p = o.attributes.position; let t = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > p.getY(t)) t = i; const x = p.getX(t), y = p.getY(t), z = p.getZ(t); for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i) / y), w = 0.92 - 0.50 * h ** 2.4, g = h ** 1.6; p.setXYZ(i, (p.getX(i) - x * g) * w, h, (p.getZ(i) - z * g) * w); } return o; }) /* kéo ngọn về giữa và vuốt nhọn để có chỗ đứng trên đỉnh */, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
      const wear = (o, geo, grain, near = 0.6) => { const n = art.nui(geo, false, { near }); n.material.uniforms.uGrain.value = grain; n.material.uniforms.uCool.value = 0.8; o.geometry = geo; o.material = n.material; };
      const rim = mergeGeometries(Array.from({ length: 22 }, (_, i) => { const a = i * Math.PI / 11, out = i % 2, R = out ? 1.16 : 0.94, w = out ? 0.24 : 0.32, h = (out ? 0.42 : 0.78) + 0.32 * Math.abs(Math.sin(i * 7.3)); return unit[i % 2].clone().applyMatrix4(M.compose(V(Math.cos(a) * R, 0, Math.sin(a) * R), Q.setFromAxisAngle(Y, i * 2.4), V(w, h, w))); }));
      wear(ring, rim, 1); wear(pillar, unit[1], 0.42, 0.3); wear(fall, unit[0], 0.16, 0.3); far.forEach((o, i) => wear(o, unit[i % 2], 0.14)); path.forEach((o, i) => wear(o, unit[i % 2], 1)); const t = art.stoneGeo; if (t) { g.setAttribute('position', t.attributes.position); g.setIndex(t.index); }
    },
    setPx(px) { burst.uniforms.uPx.value = px; },
    start(h, e) {
      hero = h; enemy = e; E.copy(e.root.position).setY(0); hero0.copy(h.root.position); bias0.copy(U.uBias.value); f.copy(E).sub(hero0).setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x); face = Math.atan2(f.x, f.z); burst.m.position.copy(E); slabs.position.copy(E);
      at(ring.position, 0, 0, 0); at(pillar.position, 0, 0, 0); at(fall.position, 0, 0, 0); far.forEach((o, i) => at(o.position, SEE[i][0], SEE[i][1], -1)); path.forEach((o, i) => at(o.position, -5.4 + i * 0.85, (i % 2 ? 1 : -1) * 0.35, 0));
    },
    update(t, cam, post) {
      const T = U.uTime.value, jolt = OPT.calm ? 0 : 1, lit = t >= F.out, x = Math.max(0, t - F.out), up = lin(F.lift, F.hang, t), hang = lin(F.hang, F.drop, t), down = lin(F.drop, F.far, t), crush = lin(F.far, F.out, t), shake = (k) => jolt * k * (Math.sin(t * 97) + Math.sin(t * 61 + 2)) * 0.5;
      U.uBias.value.lerpVectors(bias0, goal, ss(0, 0.45, t)); U.uDark.value = lit ? 0.35 * (1 - ss(F.out, 4.2, t)) : 0.55 * ss(F.hang, F.drop, t) * (crush ? 0.4 : 1);
      U.uRing.value.forEach((q, i) => { const g = lit ? x - i * 0.08 : t - F.strike - i * 0.1; const o = lit ? E : at(b, -5.6, 0, 0); q.set(o.x, o.z, Math.max(0, g) * (lit ? 34 : 22), g > 0 ? (lit ? 2.6 : 1.7) * Math.exp(-g * 2.7) : 0); });

      // Núi: dãy nhỏ chạy tới chân địch, vòng vây, cột núi đội địch, rừng núi chung quanh, trái núi lật úp
      const H = lit ? 0 : crush ? HIGH * (1 - crush ** 1.5) : HIGH * (0.03 * ss(F.ring, F.lift, t) + 0.97 * ss(0, 1, up ** 1.15)), top = lit ? 0 : H * 0.985, far0 = !lit && t >= F.lift - 0.1;
      path.forEach((o, i) => { const k = ss(0, 0.14, t - F.strike - i * 0.035); grow(o, 1.1, lit || t > F.hang ? 0 : k * (1.3 + 0.35 * i)); set(o, 'uHot', 1.2 * Math.exp(-(t - F.strike) * 3)); });
      { const k = ss(0, 0.2, t - F.ring); if (lit) { grow(ring, 9, 2.6 * (1 - ss(4.0, F.end, t))); ring.position.y = -0.3; set(ring, 'uHot', 1.6 * Math.exp(-x * 2)); } else { grow(ring, 4.8, t > F.hang ? 0 : k * 3.6 * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, k)))); ring.position.y = 0; set(ring, 'uHot', 1.1 * Math.exp(-(t - F.ring) * 2)); } }
      grow(pillar, 3.6 + 5.4 * up, lit ? 0 : H); set(pillar, 'uHot', 0.9); far.forEach((o, i) => { const k = ss(0, 0.62, t - F.lift - 0.055 * i); grow(o, SEE[i][2] * (0.6 + 0.4 * k), far0 && !(crush && SEE[i][0] > 8) ? k * SEE[i][3] : 0); set(o, 'uHot', 0.7 * (1 - k)); set(o, 'uMist', 1); });
      const Y = t < F.drop ? HIGH + 46 - 39 * ss(0, 0.9, hang) + Math.sin(t * 40) * 0.12 * jolt : t < F.far ? HIGH + 7 - 6.6 * down ** 1.7 : (HIGH + 0.4) * (1 - crush ** 1.5); grow(fall, 30, lit || t < F.hang ? 0 : 40); fall.position.y = Y + 40; set(fall, 'uHot', 1.1 + 0.6 * hang);

      // Sơn Tinh: bổ rìu, rồi đứng trên ngọn bên cạnh nhấc trái núi lên quá đầu và giáng xuống
      const atop = t >= F.hang && t < F.far, high = !lit && t >= F.hang; if (lit) at(perch, -3.6, -1.2, 0.02); else if (high) at(perch, SEE[0][0], SEE[0][1], SEE[0][3] * 0.985 - 1); else at(perch, -6.6, 0, 0); hero.root.position.copy(perch); hero.root.rotation.set(0, high ? Math.atan2(E.x - perch.x, E.z - perch.z) : face, 0); hero.root.visible = t < F.lift + 0.3 || atop || lit;
      hero.cloakU.uSpeed.value = 3; hero.cloakU.uLift.value = 0.3 + 0.5 * ss(F.strike, 0.6, t) * (1 - ss(3.9, F.end, t)); hero.jade.uniforms.uGlow.value = 0.9 * ss(0.05, 0.4, t) * (1 - ss(3.8, F.end, t));
      pose(hero, { act: high ? { key: 'uplift', wu: 1, sw: 0.18 * ss(0, 0.5, hang) + 0.1 * hang, a: 1 } : lit ? { key: 'cleave', wu: 1, sw: 0.3, a: 1 - ss(3.95, F.end, t) } : { key: 'cleave', wu: ss(0, 0.24, t), sw: Math.min(0.32, Math.max(0, t - F.strike + 0.1)), a: 1 } }, T);

      // Địch: kẹt giữa vòng núi, bị đội lên, nhìn trái núi úp xuống, rồi nằm giữa đống đá
      if (lit) { const k = lin(0, 0.36, x); at(enemy.root.position, 0.4 * k, 0, 0.2 + 1.2 * Math.sin(Math.PI * k) * (1 - k)); enemy.root.rotation.set(-1.52, face + Math.PI + 0.3 * k, 0, 'YXZ'); pose(enemy, { limp: 1 - 0.45 * k }, T); enemy.root.visible = true; }
      else { const j = up > 0 && up < 1 ? shake(0.05) : 0; at(enemy.root.position, j, j, top - 0.1 * ss(0, 0.2, up)); enemy.root.rotation.set(-0.25 * ss(0.5, 0.9, t) - 0.25 * hang, face + Math.PI, 0.12 * ss(0.9, 1.4, t), 'YXZ'); pose(enemy, { hurt: 0.7 * ss(F.ring, 0.75, t), limp: 0.35 * ss(F.lift, 1.4, t) }, T); enemy.root.visible = crush < 0.05; }

      cam.up.set(0, 1, 0); let tilt = 0;
      if (t < F.ring) { const k = ss(0, F.ring, t), j = shake(0.3 * Math.exp(-Math.max(0, t - F.strike) * 9) * +(t > F.strike)); at(cam.position, -9.6 + 1.2 * k, -2.7, 0.85 + 0.3 * k); at(a, -4.6 + 2 * k, 0.3, 1.75 - 0.5 * k); a.y += j; cam.lookAt(a); cam.fov = 60; }
      else if (t < F.lift) { const k = lin(F.ring, F.lift, t); at(cam.position, -5 + 1.6 * k, 5.4, 6 + 1.6 * k); at(a, -0.3, 0, 0.9 + 0.8 * k); a.y += shake(0.22 * (1 - k)); cam.lookAt(a); cam.fov = 62; }
      else if (t < F.hang) { const q = -2.2 + 2.9 * up, d = 7.4 + 9.6 * up; at(cam.position, Math.sin(q) * d, -Math.cos(q) * d * -1, top + 3.4 + 2.2 * up); at(a, 0, 0, top + 0.9 - 2.2 * up); a.x += shake(0.10); a.y += shake(0.10); cam.lookAt(a); cam.fov = 60 + 8 * up; tilt = 0.10 * Math.sin(up * 5); }
      else if (t < F.drop) { a.copy(E).sub(perch).setY(0).normalize(); cam.position.copy(perch).addScaledVector(a, -5.6 + 0.5 * hang); cam.position.x -= a.z * 1.5; cam.position.z += a.x * 1.5; cam.position.y += 0.5; b.copy(perch).addScaledVector(a, 12); b.y += 7 + 1.2 * hang; b.y += shake(0.12); cam.lookAt(b); cam.fov = 68; }
      else if (t < F.far) { at(cam.position, 3 - 0.5 * down, 2.4, top + 0.5); at(a, -0.6, 0, top + 1.9 + 1.2 * (1 - down)); a.x += shake(0.06 + 0.16 * down); a.y += shake(0.06 + 0.2 * down); cam.lookAt(a); cam.fov = 80; tilt = 0.12; }
      else if (!lit) { at(cam.position, 64 - 6 * crush, 26, 13); at(a, 0, 0, 34 - 18 * crush); a.y += shake(1.2 * crush); cam.lookAt(a); cam.fov = 64; }
      else { const q = ss(F.out, F.end, t); at(cam.position, 6.2 + 0.8 * q, 4.2 + 0.5 * q, 1.5 + 1.7 * q); at(a, -0.8, -0.2, 1.5 - 0.3 * q); const j = jolt * Math.exp(-x * 6); a.y += Math.sin(t * 80) * j * 0.55; a.x += Math.sin(t * 67) * j * 0.4; cam.lookAt(a); cam.fov = 58 + 15 * Math.exp(-x * 8) * jolt; }
      cam.rotateZ(tilt * jolt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();

      post.uBars.value = ss(0, 0.18, t) * (1 - ss(4.05, F.end, t)); post.uBlack.value = t < F.far ? ss(F.far - 0.07, F.far - 0.01, t) : 0;
      at(b, t < F.ring ? -5.4 : 0, 0, t < F.ring ? 0.6 : lit ? 1 : top + 1).project(cam); const smear = lit ? 0.32 * Math.exp(-x * 7) : t < F.ring ? 0.14 * Math.exp(-(t - F.strike) * 10) * +(t > F.strike) : t < F.lift ? 0.10 * Math.exp(-(t - F.ring) * 9) : t < F.hang ? 0.035 * Math.sin(Math.PI * up) : 0.05 * down; post.uHit.value.set(b.x / 2 + 0.5, b.y / 2 + 0.5, b.z < 1 && jolt ? smear : 0, jolt && t >= F.strike && t < F.strike + 0.05 ? 1 : 0);
      post.uFlash.value = !lit ? 0 : OPT.calm ? 0.3 * (1 - lin(0, 0.6, x)) : Math.exp(-x * 8) * (1 - lin(0.35, 0.7, x));
      age(lit ? x : 9);
      return scene;
    },
    end() { for (const o of all) o.visible = false; slabs.visible = burst.m.visible = false; U.uDark.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); hero.jade.uniforms.uGlow.value = 0; hero.root.visible = enemy.root.visible = true; hero.root.position.copy(hero0); },
    after(x) { age(x); }, // đá vụn rơi nốt
  };
}
