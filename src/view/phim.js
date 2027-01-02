// Bàn đạo diễn cho đoạn phim chiêu cuối bản mới: chỗ đứng theo trục người đánh và người trúng, mốc hiệu ứng, diễn xuất, phông nền, ống kính
import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { compose, pose, solve } from './moves.js';
import { REACH } from './chase.js';
import { V, lin, ss } from './cutkit.js';

export { V, lin, ss };
export const S = Math.sin, K = Math.cos, PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n, bump = (a, b, t) => S(PI * lin(a, b, t));
export const set = (o, k, v) => { o.material.uniforms[k].value = v; };
// Trong phim máy quay sát mặt nên bỏ phần tan dần khi lại gần; swap: thay thêm vài đoạn shader
export function close(m, ...swaps) {
  const o = m.material; let f = o.fragmentShader.replaceAll('tan1(gl_FragCoord.xy)>', '-1.>'), v = o.vertexShader; const u = {};
  for (const [a, b, extra] of swaps) { if (f.includes(a)) f = f.replace(a, b); else if (v.includes(a)) v = v.replace(a, b); else throw new Error('không thấy đoạn shader: ' + a.slice(0, 40)); Object.assign(u, extra); }
  m.material = new THREE.ShaderMaterial({ defines: o.defines, transparent: o.transparent, depthWrite: o.depthWrite, side: o.side, blending: o.blending, blendSrc: o.blendSrc, blendDst: o.blendDst, uniforms: { ...o.uniforms, ...u }, vertexShader: v, fragmentShader: f }); m.frustumCulled = false; return m;
}
const HUONG = { value: V(0, 0, 1) }; // hướng từ người đánh sang người trúng. goc(d): góc quanh trục đứng tính theo hướng ấy, để mép nối của phông luôn nằm ngoài khung hình
// Phông kín màn hình, tô theo hướng nhìn nên máy quay xoay thì phông trôi theo. frag viết hàm vec4 paint(vec3 d, vec2 s): d hướng nhìn, s toạ độ màn hình
export function backdrop(frag, extra = {}, order = -10) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, uniforms: shared({ uAsp: { value: 2 }, uInv: { value: new THREE.Matrix4() }, uFeet: U.uFeet, uHuong: HUONG, ...extra }),
    vertexShader: 'uniform mat4 uInv; varying vec3 vD; varying vec2 vS; void main(){ vS=position.xy; vec4 a=uInv*vec4(position.xy,1.,1.); vD=a.xyz/a.w-cameraPosition; gl_Position=vec4(position.xy,.99999,1.); }',
    fragmentShader: `precision highp float; uniform float uTime,uAsp; varying vec3 vD; varying vec2 vS; uniform vec3 uHuong; float goc(vec3 d){ return atan(dot(d,uHuong),dot(d,cross(vec3(0.,1.,0.),uHuong))); } ${NOISE}\n${frag}\nvoid main(){ vec4 c=paint(normalize(vD),vS); gl_FragColor=vec4(c.rgb,1.); }` }));
  m.frustumCulled = false; m.renderOrder = order; m.visible = false; m.userData.fit = (cam) => { m.material.uniforms.uAsp.value = cam.aspect; m.material.uniforms.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); }; return m;
}

// make(C) trả về { props, start, update(t, cam, post), end }. C: chỗ đứng, mốc, diễn xuất và ống kính
export function reel({ scene, base, fx, len }, make) {
  const E = V(), A = V(), f = V(), r = V(), a = V(), b = V(), bias0 = V(), goal = V(), moon0 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), cues = [], ONE = V(1, 1, 1), lenses = []; let last = -1, now = 0, order0 = null, cam0 = V();
  const C = {
    scene, fx, lenses, art: fx.art(), floor: base.find((o) => o.material.uniforms?.uPat), pat: base.find((o) => o.material.uniforms?.uPat)?.material.uniforms.uPat, now: 0, E, A, f, r, hero: null, foe: null, mine: true, face: 0, dist: 6, dt: 0, len, jolt: 1, up: 0, rings: U.uRing.value,
    at: (o, x, side = 0, y = 0) => o.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y + C.up), xyz: (x, side = 0, y = 0) => { const p = C.at(V(), x, side, y); return p; }, arr: (x, side = 0, y = 0) => C.xyz(x, side, y).toArray(), dir: (x, side = 0, y = 0) => [f.x * x + r.x * side, y, f.z * x + r.z * side],
    cue: (t, fn) => cues.push({ t, fn }), every: (t0, t1, fn) => cues.push({ t: t0, end: t1, fn }),
    put(F, p, yaw = 0, pitch = 0, roll = 0) { F.root.position.copy(p); F.root.rotation.set(pitch, C.face + yaw, roll, 'YXZ'); F.root.visible = true; if (F.vai && (pitch || C.noi)) { const k = C.k - 1; F.root.position.addScaledVector(b.set(0, 1, 0).applyEuler(F.root.rotation), -0.95 * k * (C.noi ? 1 : Math.min(1, Math.abs(S(pitch)) * 1.5))).y += (0.24 * k + (F.day ?? 0)) * Math.abs(S(pitch)); } }, // yaw 0 là nhìn về phía người trúng. Địch to (trùm) mà ngả người thì giữ giữa thân ở đúng chỗ phim đã tính, gót chân tự lùi ra. noi: đang lơ lửng, không có đất để đứng
    act: (F, p) => pose(F, p, U.uTime.value),
    // Diễn theo mốc: frames = [[giây, { số đo dáng }]...], thiếu số nào thì lấy của dáng nền p
    play(F, p, frames, t) { if (F.dang) return pose(F, p, U.uTime.value); const P = compose(F, p, U.uTime.value); let i = 0; while (i < frames.length - 1 && t >= frames[i + 1][0]) i++; const [t0, x] = frames[i], n = frames[i + 1], k = n ? ss(0, 1, lin(t0, n[0], t)) : 0, y = n?.[1] ?? x; for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) P[key] = mix(x[key] ?? P[key], y[key] ?? P[key], k); solve(F, P); },
    // Điểm giữa lòng bàn tay trong thế giới: ra trước cổ tay ahead mét, nhấc lên lift mét. roll: xoay bàn tay quanh trục cẳng tay (độ), để ngửa lòng bàn tay
    palm(F, o, ahead = 0.12, lift = 0, roll = 0, s = 'L') {
      const B = F.rig.B, names = Object.keys(B), h = B['hand' + s]; a.copy(h.p).sub(B['fore' + s].p).normalize(); if (roll) { q0.setFromAxisAngle(a, THREE.MathUtils.degToRad(roll)); for (const n of ['hand', 'fiA', 'fiB', 'thA', 'thB']) { const g = B[n + s], m = F.rig.skel.bones[names.indexOf(n + s)].matrix; b.copy(g.p).sub(h.p).applyQuaternion(q0).add(h.p); q1.copy(q0).multiply(g.d); m.compose(b, q1, ONE); } }
      F.root.updateWorldMatrix(true, true); return F.body.localToWorld(o.copy(h.p).addScaledVector(a, ahead).setY(o.y + lift));
    },
    bare(on) { for (const o of base) o.visible = !on; },
    dark: (v) => { U.uDark.value = v; }, land: (k, t, d = 0.35) => { goal.set(0, 0, 0).setComponent(k, 130); U.uBias.value.lerpVectors(bias0, goal, ss(0, d, t)); },
    shake: (k, t = now) => C.jolt * k * (S(t * 97) + S(t * 61 + 2)) * 0.5,
    lens(cam, p, look, fov, roll = 0, jolt = 0) { cam.up.set(0, 1, 0); cam.position.copy(p); a.copy(look); if (jolt) { cam.position.y += C.shake(jolt); a.x += C.shake(jolt, now + 3); a.y += C.shake(jolt, now + 7); } cam.lookAt(a); if (roll) cam.rotateZ(roll * C.jolt); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); },
    // Cảnh chót: đứng sau người của mình nhìn sang người kia, ở đúng chỗ thật của hai người. Càng xa nhau ống kính càng dài. side < 0 là lệch trái
    duo(cam, k, { back = 3.4, side = 1.5, h = 1.5, fov = 0 } = {}) { const N = C.mine ? A : E, F = C.mine ? E : A, s = C.mine ? 1 : -1; a.copy(F).sub(N).setY(0); const d = Math.max(a.length(), 0.1); a.normalize(); const len1 = clamp(THREE.MathUtils.radToDeg(2 * Math.atan(3.1 / (d + back))), 20, 56) + fov, far = back * clamp(40 / len1, 1, 1.7); b.set(-a.z, 0, a.x); cam0.copy(N).addScaledVector(a, -far).addScaledVector(b, side * s).setY(h); a.copy(N).lerp(F, 0.75).setY(1.25 - 0.25 * k); return [cam0, a, len1]; },
    // Trả ống kính về đúng chỗ máy quay trong trận, để hết phim thì liền vào trận
    home(cam, k) { if (k <= 0) return; const N = C.mine ? A : E, F = C.mine ? E : A; b.copy(F).sub(N).setY(0).normalize(); const p = cam0.copy(cam.position), fov = cam.fov; q0.copy(cam.quaternion); const cp = K(0.16), x = N.x - b.z * 0.75, z = N.z + b.x * 0.75; a.set(x, 1.65, z).addScaledVector(b, -cp * REACH); a.y += S(0.16) * REACH; cam.position.lerpVectors(p, a, k); M.lookAt(a, cam0.copy(a).addScaledVector(b, 9).setY(a.y - S(0.16) * 9.1), V(0, 1, 0)); q1.setFromRotationMatrix(M); cam.quaternion.copy(q0).slerp(q1, k); cam.fov = mix(fov, 62, k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); },
    ring(x, z, w, s = 34, d = 2.8) { U.uRing.value.forEach((q, i) => { const g = w - i * 0.09; q.set(x, z, Math.max(0, g) * s, g > 0 ? 2.2 * Math.exp(-g * d) : 0); }); },
    smear(cam, post, p, k) { a.copy(p).project(cam); post.uHit.value.set(a.x / 2 + 0.5, a.y / 2 + 0.5, a.z < 1 && C.jolt ? k / Math.max(1, Math.abs(a.x), Math.abs(a.y)) ** 2 : 0, 0); }, flash: (post, k) => { post.uFlash.value = OPT.calm ? 0.25 * k : k; },
  };
  const X = make(C), props = X.props ?? [], voi = X.bo && fx.voi ? (g) => fx.voi(X.bo, g) : (g) => g(); // bo: phim của trang phục, khói lửa trong phim lấy màu của bộ ấy
  props.forEach((o) => { o.visible = false; scene.add(o); });
  return {
    props, lenses, deep: X.deep, tune: X.tune, setPx(px) { X.px?.(px); },
    start(h, e, mine = true) {
      C.hero = h; C.foe = e; C.mine = mine; C.jolt = OPT.calm ? 0 : 1; E.copy(e.root.position).setY(0); A.copy(h.root.position).setY(0); bias0.copy(U.uBias.value); moon0.copy(U.uMoon.value); f.copy(E).sub(A); C.dist = f.length(); if (C.dist < 0.1) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x); C.face = Math.atan2(f.x, f.z); HUONG.value.copy(f); last = -1e-6; order0 = base.map((o) => o.renderOrder); base.forEach((o) => { o.renderOrder = -20; }); X.start?.();
    },
    update(t, cam, post) {
      const from = last; C.now = now = t; C.dt = clamp(t - from, 0, 0.1); last = t; for (const k of ['uFlood', 'uClear', 'uUnder', 'uTeal', 'uBlack', 'uDrain', 'uFlash', 'uStroke', 'uNeg', 'uTear']) post[k].value = 0; post.uHit.value.set(0.5, 0.5, 0, 0); U.uInk.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); U.uDark.value = 0; C.bare(false); C.up = lenses.length = 0; C.noi = false; C.hero.root.scale.setScalar(1); C.k = C.foe.vai ? C.foe.vai * (X.nho ?? 1) : 1; C.foe.root.scale.setScalar(C.k); props.forEach((o) => { o.visible = false; });
      post.uBars.value = ss(0, 0.16, t) * (1 - ss(len - 0.34, len, t)); const sc = voi(() => X.update(t, cam, post)); C.foe.chot?.();
      for (const q of cues) if (q.end ? t >= q.t && t < q.end && C.dt > 0 : from < q.t && t >= q.t && t - q.t < 0.2) voi(() => q.fn(C.dt, t)); // tua nhanh lúc vẽ thử thì bỏ qua các mốc đã lỡ
      props.forEach((o) => o.visible && o.userData.fit?.(cam)); return sc ?? scene;
    },
    end() { X.end?.(); props.forEach((o) => { o.visible = false; }); C.bare(false); base.forEach((o, i) => { o.renderOrder = order0?.[i] ?? 0; }); U.uDark.value = U.uInk.value = 0; U.uMoon.value.copy(moon0); U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); for (const F of [C.hero, C.foe]) { F.root.visible = true; F.root.scale.setScalar(1); if (F.root.parent !== scene) scene.add(F.root); } C.hero.root.position.copy(A); const g = C.hero.jade?.uniforms?.uGlow; if (g) g.value = 0; },
    after() {}, // đá, khói, giọt nước rơi nốt là do bộ hiệu ứng của trận
  };
}
