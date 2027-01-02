// Thân người thật khoác lên bộ khớp cũ: một lưới liền có xương, da, giáp, tóc và áo. Khớp cũ (vai, khuỷu, gối, chỗ cầm vũ khí) vẫn do moves.js điều khiển, tệp này chỉ dựa vào đó để đặt xương thật,
// rồi thêm những thứ khớp cũ không có: xương sống cong, xương đòn nhún, cổ tay, ngón nắm cán, mũi chân, giáp vai và váy né chân, tóc và lụa đuổi theo người
import * as THREE from 'three';
import { shared } from './glsl.js';

const V3 = (a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------- Tải ----------
export async function inflate(buf) { return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
// Tệp lưới: phần đầu là JSON, sau đó từng cột số đã trừ dồn. Mảnh đối xứng chỉ lưu nửa trái, nửa phải soi gương lúc nạp
export function unpack(raw) {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))); let at = 4 + n;
  const plane = (count, bytes) => { const out = new Int32Array(count); for (let b = 0; b < bytes; b++) for (let i = 0; i < count; i++) out[i] |= raw[at++] << (8 * b); const m = (1 << (8 * bytes)) - 1; let s = 0; for (let i = 0; i < count; i++) out[i] = s = (s + out[i]) & m; return out; };
  const { v, t, mv, mt } = H, P = [0, 1, 2].map(() => plane(v, 2)), O = [0, 1].map(() => plane(v, 1)), T = [0, 1].map(() => plane(v, 2)), J = [0, 1, 2, 3].map(() => raw.subarray(at, (at += v))), W = [0, 1, 2, 3].map(() => raw.subarray(at, (at += v))), I = plane(t * 3, 2);
  const N = v + mv, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), uv = new Uint16Array(N * 2), si = new Uint8Array(N * 4), sw = new Uint8Array(N * 4), idx = new (N > 65535 ? Uint32Array : Uint16Array)((t + mt) * 3);
  const swap = H.bones.map((b) => { const o = b.endsWith('L') ? b.slice(0, -1) + 'R' : b.endsWith('R') ? b.slice(0, -1) + 'L' : b, k = H.bones.indexOf(o); return k < 0 ? H.bones.indexOf(b) : k; });
  for (let i = 0; i < v; i++) {
    for (let c = 0; c < 3; c++) pos[i * 3 + c] = H.lo[c] + (P[c][i] / 65535) * (H.hi[c] - H.lo[c]);
    let x = ((O[0][i] << 24) >> 24) / 127, y = ((O[1][i] << 24) >> 24) / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = 127 / Math.hypot(x, y, z); nor[i * 4] = x * l; nor[i * 4 + 1] = y * l; nor[i * 4 + 2] = z * l;
    uv[i * 2] = T[0][i]; uv[i * 2 + 1] = T[1][i]; for (let k = 0; k < 4; k++) { si[i * 4 + k] = J[k][i]; sw[i * 4 + k] = W[k][i]; }
  }
  for (let i = 0; i < mv; i++) { const o = v + i; for (let c = 0; c < 3; c++) { pos[o * 3 + c] = pos[i * 3 + c] * (c ? 1 : -1); nor[o * 4 + c] = nor[i * 4 + c] * (c ? 1 : -1); } uv[o * 2] = uv[i * 2]; uv[o * 2 + 1] = uv[i * 2 + 1]; for (let k = 0; k < 4; k++) { si[o * 4 + k] = swap[si[i * 4 + k]]; sw[o * 4 + k] = sw[i * 4 + k]; } }
  idx.set(I); for (let i = 0; i < mt * 3; i += 3) { idx[t * 3 + i] = I[i] + v; idx[t * 3 + i + 1] = I[i + 2] + v; idx[t * 3 + i + 2] = I[i + 1] + v; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return { geo: g, bones: H.bones, rest: H.rest, extra: H.extra, palm: H.palm, chains: H.chains };
}
export function texture(image, srgb, aniso = 4) { const t = new THREE.Texture(image); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; }

// ---------- Đặt xương ----------
// Mỗi xương giữ hai thứ: chỗ đứng p và phép xoay d từ dáng nghỉ sang dáng hiện tại, đều tính trong khung thân (gốc ở hông)
const bone = () => ({ p: new THREE.Vector3(), d: Q() });
const arc = (a, b, q = Q()) => q.setFromUnitVectors(a, b), mm = new THREE.Matrix4(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
// Khung của một đốt: -y chạy dọc theo đốt, +z gần hướng front nhất
const frame = (dir, front, q = Q()) => { by.copy(dir).negate().normalize(); bz.copy(front).addScaledVector(by, -front.dot(by)).normalize(); bx.crossVectors(by, bz); return q.setFromRotationMatrix(mm.makeBasis(bx, by, bz)); };

export function rig(J, body, extra = body.extra) {
  const HIP = J.size.hip, off = (p) => V3(p).setY(p[1] - HIP), R = Object.fromEntries(Object.entries(body.rest).map(([k, [a, b]]) => [k, { a: off(a), b: off(b), dir: V3(b).sub(V3(a)).normalize() }]));
  for (const [k, p] of Object.entries(extra)) R[k] = { a: off(p[0]), b: off(p[1]), dir: V3(p[1]).sub(V3(p[0])).normalize() };
  const B = Object.fromEntries(body.bones.map((n) => [n, bone()])), root = J.body, list = body.bones.map((n) => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; root.add(b); return b; }), inv = body.bones.map((n) => new THREE.Matrix4().makeTranslation(-R[n].a.x, -R[n].a.y - HIP, -R[n].a.z)); // lưới lưu theo gốc ở bàn chân
  const skel = new THREE.Skeleton(list, inv), one = V3([1, 1, 1]);
  const front = V3([0, 0, 1]), limbRest = (u, l) => { const d1 = R[u].dir, d2 = R[l].dir, fx = d2.clone().addScaledVector(d1, -d2.dot(d1)).normalize(); if (u.startsWith('thigh')) fx.copy(front); const a = frame(d1, fx), x = V3([1, 0, 0]).applyQuaternion(a), b = frame(d2, x.clone().cross(d2.clone().negate())); return { a: a.invert(), b: b.invert() }; };
  const RL = Object.fromEntries(['L', 'R'].map((s) => [s, { arm: limbRest('arm' + s, 'fore' + s), leg: limbRest('thigh' + s, 'shin' + s) }]));
  const palm = Object.fromEntries([['L', 1], ['R', -1]].map(([s, k]) => { const m = (v) => new THREE.Vector3(v[0] * k, v[1], v[2]), a = m(body.palm.a), f = m(body.palm.f), n = m(body.palm.n), g = m(body.palm.grip); g.y -= HIP; return [s, { a, f, n, g: g.sub(R['hand' + s].a), q: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, f, new THREE.Vector3().crossVectors(a, f))).invert(), side: 1 }]; }));
  // tay ngón: trục gập là trục ngang bàn tay, chiều gập về phía lòng bàn tay
  for (const s of ['L', 'R']) { const p = palm[s]; p.curl = Math.sign(p.f.clone().applyAxisAngle(p.a, 0.3).dot(p.n)); const th = R['thA' + s].dir; p.thAxis = p.f.clone(); p.thCurl = Math.sign(th.clone().applyAxisAngle(p.f, 0.3).dot(p.n)); }

  const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), q1 = Q(), q2 = Q(), q3 = Q(), qh = Q(), qt = Q(), qH = Q(), H = new THREE.Vector3(), Ps = new THREE.Vector3(), G = new THREE.Vector3(), E = new THREE.Vector3(), F = new THREE.Vector3(), W = new THREE.Vector3(), pole = new THREE.Vector3(), hq = Q(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), IDQ = Q();
  const put = (n, parent, d) => { const b = B[n], p = B[parent]; b.p.copy(R[n].a).sub(R[parent].a).applyQuaternion(p.d).add(p.p); if (d) b.d.copy(d); else b.d.copy(p.d); return b; };
  const world = (o, m) => { m.identity(); for (let x = o; x !== root; x = x.parent) { M2.compose(x.position, x.quaternion, x.scale); m.premultiply(M2); } return m; };
  const puff = new THREE.Vector3(), nil = new THREE.Vector3(), arms = ['hold', 'bam'].filter((n) => B[n]), hide = {}; let last = null, clk = 0; // hide: tên xương nào thì giấu mọi mảnh gắn vào đó

  // ----- Dây mềm: tóc, vạt áo, dải lụa -----
  const chains = [], E0 = new THREE.Vector3(), v0 = new THREE.Vector3(), d0 = Q(), wm = new THREE.Matrix4(), wi = new THREE.Matrix4(), old = new THREE.Vector3(), now = new THREE.Vector3();
  const chain = (parent, names, o) => { const pts = [...names.map((n) => R[n].a), R[names.at(-1)].b]; chains.push({ parent, names, pts, len: names.map((n, i) => pts[i].distanceTo(pts[i + 1])), x: names.map(() => new THREE.Vector3()), v: names.map(() => new THREE.Vector3()), d: names.map(() => new THREE.Vector3()), dv: names.map(() => new THREE.Vector3()), ...o }); };
  const has = (n) => R[n] && B[n];
  // Tướng mới tự khai dây mềm trong tệp; Thủy Tinh dùng bộ có sẵn
  if (body.chains) for (const { parent, names, ...o } of body.chains) chain(parent, names, o);
  else {
    if (has('hairA')) chain('head', ['hairA', 'hairB', 'hairC'], { stiff: [70, 34, 22], drag: 5.5, grav: 4, wall: 0.150 });
    for (const s of ['L', 'R']) if (has('hsA' + s)) chain('head', ['hsA' + s, 'hsB' + s], { stiff: [110, 60], drag: 7, grav: 3 });
    if (has('tabA')) chain('hips', ['tabA', 'tabB'], { stiff: [60, 26], drag: 6, grav: 7, leg: 1 });
    if (has('bakA')) chain('hips', ['bakA', 'bakB'], { stiff: [50, 22], drag: 5, grav: 7, leg: -1 });
    if (has('tufA')) chain('hold', ['tufA', 'tufB'], { stiff: [16, 10], drag: 3.5, grav: 9, hang: 1 });
    if (has('tailA')) chain('hips', ['tailA', 'tailB'], { stiff: [36, 16], drag: 4, grav: 8, leg: 1 });
  }
  for (const c of chains) if (c.out) { const p = c.pts[0], q = c.pts.at(-1); c.dir = new THREE.Vector3(p.x + q.x, 0, p.z + q.z).normalize(); } // vạt quanh hông: đùi đẩy ra theo hướng này
  function soft(dt) {
    J.root.updateMatrix(); root.updateMatrix(); wm.copy(J.root.matrix).multiply(root.matrix); wi.copy(wm).invert(); now.setFromMatrixPosition(wm); const cut = !last || now.distanceTo(old) > 1.6, fall = cut ? 0 : (now.y - old.y) * 0.6; old.copy(now); const scale = J.root.scale.x || 1;
    // Mỗi dây tính hai lần: sợi tự do (v0, d0) chỉ đuổi theo người, rồi mới tới chỗ thật sau khi đùi hay lưng đẩy (v, pd). Để cú đẩy lọt vào sợi tự do thì đốt dưới bị giật theo
    for (const c of chains) {
      const up = B[c.parent]; let pd = up.d; d0.copy(pd); v.copy(c.pts[0]).sub(R[c.parent].a).applyQuaternion(up.d).add(up.p); v0.copy(v);
      c.names.forEach((n, i) => {
        const b = B[n], L = c.len[i]; b.p.copy(v); u.copy(c.pts[i + 1]).sub(c.pts[i]).normalize(); w.copy(u).applyQuaternion(d0); if (c.hang) { w.set(0, -1, 0).transformDirection(wi); } if (c.wag) { w.x += c.wag * Math.sin(clk * 1.9 + c.ph - i * 1.1); w.y += c.wag * 0.6 * Math.sin(clk * 1.3 + c.ph * 1.7 - i); w.normalize(); } // w: hướng nghỉ theo cha, hoặc buông thẳng xuống đất
        F.copy(v0).addScaledVector(w, L).applyMatrix4(wm); const X = c.x[i], S = c.v[i]; // F: chỗ muốn tới, tính trong thế giới để người chạy thì tóc tụt lại
        if (cut || dt <= 0) { if (cut) { X.copy(F); S.set(0, 0, 0); } } else { X.y += fall; const n2 = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n2; for (let k = 0; k < n2; k++) { S.addScaledVector(G.copy(F).sub(X), c.stiff[i] * h * 2.4); S.y -= c.grav * h; S.multiplyScalar(Math.exp(-c.drag * h * 1.8)); X.addScaledVector(S, h); } }
        E0.copy(X).applyMatrix4(wi).sub(v0).normalize(); const lim = c.lim ?? (c.out ? 0.80 : 0.15), k = E0.dot(w); if (k < lim) { E0.addScaledVector(w, -k); if (E0.lengthSq() < 1e-6) E0.set(0, 0, -1); E0.normalize().multiplyScalar(Math.sqrt(1 - lim * lim)).addScaledVector(w, lim); } // rơi hay xoay gấp cũng không lật ngược
        E.copy(E0).multiplyScalar(L).add(v); if (c.leg) legs(E, c.leg, 0.105 - 0.02 * i); if (c.out) { u2.copy(c.dir).applyQuaternion(B.hips.d); for (let k = 0; k < 4 && spread(v, E, u2, c.r ?? 0.115, c.w ?? 0); k++) E.sub(v).setLength(L).add(v); } if (c.wall && i) { const back = c.wall; G.copy(E).sub(B.chest.p).applyQuaternion(q3.copy(B.chest.d).invert()); if (G.z > -back && G.y < 0.42) { G.z = -back; E.copy(G.applyQuaternion(B.chest.d)).add(B.chest.p); } } // tóc không xuyên lưng, vạt áo không xuyên chân
        if (c.leg || c.out || c.wall) day(c, i, L, cut, dt); E.sub(v).normalize(); if (c.hang || !c.wag) { u.applyQuaternion(pd); arc(u, E, q1); } else arc(w, E, q1); b.d.copy(q1).multiply(pd); pd = b.d; v.addScaledVector(E, L);
        d0.premultiply(arc(w, E0, q1)); v0.addScaledVector(E0, L); X.copy(v0).applyMatrix4(wm); // giữ đúng độ dài
      });
    }
  }
  // Đùi hất vạt áo, lưng chặn tóc: đẩy ra bằng lò xo gắt. Đẩy ngay trong một khung thì vạt nhảy cả gang tay, nhìn giật
  function day(c, i, L, cut, dt) {
    const D = c.d[i], S = c.dv[i]; F.copy(E0).multiplyScalar(L).add(v); E.sub(F); if (cut) { D.copy(E); S.set(0, 0, 0); } else if (dt > 0) { const n = Math.ceil(dt / 0.006), h = dt / n; for (let k = 0; k < n; k++) { S.addScaledVector(G.copy(E).sub(D), 1100 * h).multiplyScalar(Math.exp(-52 * h)); D.addScaledVector(S, h); } } E.copy(F).add(D);
  }
  const seg = [['thighL', 'shinL'], ['shinL', 'footL'], ['thighR', 'shinR'], ['shinR', 'footR']];
  function legs(p, side, r) { for (const [a, b] of seg) { const A = B[a].p, C = B[b].p, t = clamp(((p.x - A.x) * (C.x - A.x) + (p.y - A.y) * (C.y - A.y) + (p.z - A.z) * (C.z - A.z)) / (A.distanceToSquared(C) + 1e-6)), x = A.x + (C.x - A.x) * t, y = A.y + (C.y - A.y) * t, z = A.z + (C.z - A.z) * t, dx = p.x - x, dy = p.y - y, near = r * r * 1.6 - dx * dx - dy * dy * 0.5; if (near > 0) { const need = z + side * Math.sqrt(near); if (side > 0 ? p.z < need : p.z > need) p.z += (need - p.z) * ss(0, 0.8 * r * r, near); } } }

  const u2 = new THREE.Vector3(), NIB = [0.25, 0.5, 0.75, 1];
  // Vạt quanh hông: thử ba chỗ dọc theo vạt (gốc g, đuôi p), đùi hay gối chạm chỗ nào thì bật cả vạt ra theo hướng o. hw: nửa bề ngang vạt
  function spread(g, p, o, r, hw) {
    let push = 0; for (const f of NIB) { const X = g.x + (p.x - g.x) * f, Y = g.y + (p.y - g.y) * f, Z = g.z + (p.z - g.z) * f; for (const [a, b] of seg) {
      const A = B[a].p, C = B[b].p, t = clamp(((X - A.x) * (C.x - A.x) + (Y - A.y) * (C.y - A.y) + (Z - A.z) * (C.z - A.z)) / (A.distanceToSquared(C) + 1e-6)), x = X - A.x - (C.x - A.x) * t, y = Y - A.y - (C.y - A.y) * t, z = Z - A.z - (C.z - A.z) * t, d = x * o.x + y * o.y + z * o.z, l = Math.max(0, Math.abs(x * o.z - z * o.x) - hw), rr = b[0] === 's' ? r * (0.45 + 0.55 * Math.min(1, t * 2)) : r, side = rr * rr - l * l - y * y * 0.6; if (side > 0) push = Math.max(push, ((Math.sqrt(side) - d) / f) * ss(0, 0.55 * rr * rr, side)); } }
    if (push < 0.002) return false; p.addScaledVector(o, Math.min(push, 0.5)); return true;
  }

  // P: dáng của moves.js, để biết tay trái đang nắm cán hay buông, gót đang nhấc bao nhiêu
  function drive(P, t) {
    const dt = last === null ? 0 : clamp(t - last, 0, 0.05); clk = t;
    H.copy(J.hips.position); qh.copy(J.hips.quaternion); qt.copy(qh).multiply(J.torso.quaternion); qH.copy(qt).multiply(J.head.quaternion);
    const at = (n, q) => v.copy(R[n].a).applyQuaternion(q).add(H); // điểm gắn cứng vào hông hoặc ngực, vì khung ngực cũ cũng xoay quanh hông
    B.hips.d.copy(qh); B.hips.p.copy(at('hips', qh)); q1.copy(qh).slerp(qt, 0.52); B.spine.d.copy(q1); B.spine.p.copy(at('spine', qh)).lerp(w.copy(R.spine.a).applyQuaternion(qt).add(H), 0.42); B.chest.d.copy(qt); B.chest.p.copy(at('chest', qt)); B.neck.d.copy(qt).slerp(qH, 0.42); B.neck.p.copy(at('neck', qt));
    put('head', 'neck', qH);
    if (B.jaw) { // mặt: hàm há quanh khớp dưới tai, mày cau thì đầu trong chúc xuống, mí sụp quanh tròng mắt
      const j = clamp(P.jaw ?? 0, 0, 1.2), br = clamp(P.brow ?? 0, -1, 1.2), wink = Math.max(clamp(P.lid ?? 0), ss(0.93, 1, Math.sin(t * 0.9 + 1.7 * Math.sin(t * 0.37))) * (1 - j)); put('jaw', 'head', q3.copy(qH).multiply(q1.setFromAxisAngle(u.set(1, 0, 0), j * 25 * RAD)));
      for (const [s, sg] of [['L', 1], ['R', -1]]) { const b = put('brow' + s, 'head', q3.copy(qH).multiply(q1.setFromAxisAngle(u.set(0, 0, 1), sg * br * 12 * RAD))); b.p.add(w.set(-sg * 0.003 * br, -0.0075 * br, 0.002 * br).applyQuaternion(qH)); put('lid' + s, 'head', q3.copy(qH).multiply(q1.setFromAxisAngle(u.set(1, 0, 0), (wink * 40 - 7 * Math.max(0, br) * (1 - wink)) * RAD))); }
    }
    for (const [s, k] of [['L', 0], ['R', 1]]) {
      const sg = k ? -1 : 1, A = k ? J.aR : J.aL, el = k ? J.eR : J.eL, pm = palm[s], U0 = R['arm' + s].dir, rr = RL[s].arm;
      // vai: khớp cũ, cộng xương đòn nhấc theo tay
      Ps.set(sg * J.size.shoulder, J.size.shoulderY, 0).applyQuaternion(qt).add(H); q1.copy(qt).multiply(A.quaternion); E.set(0, -J.size.upper, 0).applyQuaternion(q1).add(Ps); pole.copy(E).sub(Ps);
      const lift = clamp((pole.dot(u.set(0, 1, 0).applyQuaternion(qt)) / J.size.upper + 0.62) / 1.5), fwd = pole.dot(u.set(0, 0, 1).applyQuaternion(qt)) / J.size.upper; q2.setFromAxisAngle(u.set(0, 0, 1), sg * (lift * 24 + 1.6 * (P.breath ?? 0)) * RAD).multiply(q3.setFromAxisAngle(u.set(0, 1, 0), -sg * fwd * 13 * RAD)); const cl = put('clav' + s, 'chest', q3.copy(qt).multiply(q2)); Ps.copy(R['arm' + s].a).sub(R['clav' + s].a).applyQuaternion(cl.d).add(cl.p);
      // bàn tay: tay phải luôn theo cán, tay trái theo cán khi P.ok
      const grip = k ? (P.bare ? 0 : 1) : clamp(P.ok ?? 0); world(J.hold, M); hq.setFromRotationMatrix(M); if (k) for (const n of arms) { B[n].p.setFromMatrixPosition(M); B[n].d.copy(hq); } // trục y của chỗ cầm là trục cán, lưỡi ở phía -y
      world(el, M); G.set(0, -J.size.fore - 0.06, 0).applyMatrix4(M); F.copy(G).sub(Ps).normalize(); w.setFromMatrixPosition(M); F.copy(G).sub(w).normalize(); // F: hướng cẳng tay
      const flex = bz.set(0, 0, 1).applyQuaternion(q3.copy(q1).multiply(el.quaternion)).clone(); // phía cẳng tay gập tới, cũng là phía ngón cái lúc cổ tay thẳng
      const rod = u.set(0, -1, 0).applyQuaternion(hq).clone(); const dotS = rod.dot(flex); if (Math.abs(dotS) > 0.22 || !pm.set) { pm.side = Math.abs(dotS) > 0.22 ? Math.sign(dotS) : 1; pm.set = true; } rod.multiplyScalar(pm.side);
      const perp = rod.clone().addScaledVector(F, -rod.dot(F)); if (perp.lengthSq() < 1e-3) perp.copy(flex); perp.normalize(); const th = Math.acos(clamp(rod.dot(perp), -1, 1)), a = th > 1e-3 ? rod.clone().lerp(perp, clamp((34 * RAD) / th)).normalize() : rod; // bàn tay nắm chéo cán được chừng 34 độ
      const f = F.clone().addScaledVector(a, -F.dot(a)).normalize(), qg = Q().setFromRotationMatrix(mm.makeBasis(a, f, bx.crossVectors(a, f))).multiply(pm.q); // xoay từ dáng nghỉ sang dáng nắm
      const qo = frame(F, flex).multiply(rr.b); // tay buông: bàn tay thẳng theo cẳng tay
      const hand = B['hand' + s]; hand.d.copy(qo).slerp(qg, grip); W.copy(G).sub(w.copy(pm.g).applyQuaternion(hand.d)); if (grip < 1) W.lerp(w.copy(G).addScaledVector(F, -0.075), 1 - grip);
      // gập lại tay hai đốt từ vai mới tới cổ tay mới
      const L1 = R['arm' + s].a.distanceTo(R['arm' + s].b), L2 = R['fore' + s].a.distanceTo(R['fore' + s].b); u.copy(W).sub(Ps); const D = clamp(u.length(), Math.abs(L1 - L2) + 0.02, (L1 + L2) * 0.9985); u.normalize(); pole.addScaledVector(u, -pole.dot(u)); if (pole.lengthSq() < 1e-5) pole.copy(flex).negate().addScaledVector(u, flex.dot(u)); pole.normalize();
      const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca); E.copy(Ps).addScaledVector(u, L1 * ca).addScaledVector(pole, L1 * sa); W.copy(Ps).addScaledVector(u, D);
      const d1 = w.copy(E).sub(Ps).normalize().clone(), d2 = v.copy(W).sub(E).normalize().clone(), fx = pole.clone().negate(); const qu = frame(d1, fx.addScaledVector(d1, -fx.dot(d1)).normalize()).multiply(rr.a), ql = frame(d2, pole.clone().multiplyScalar(-1).addScaledVector(u, 0.001)).multiply(rr.b);
      const arm = B['arm' + s], aT = B['armT' + s], fo = B['fore' + s], fT = B['foreT' + s]; arm.p.copy(Ps); arm.d.copy(qu); aT.p.copy(Ps); aT.d.copy(arc(w.copy(U0).applyQuaternion(qt), d1, q1)).multiply(qt).slerp(qu, 0.42);
      q2.copy(arc(w.copy(R['fore' + s].dir).applyQuaternion(hand.d), d2, q1)).multiply(hand.d); fo.p.copy(E); fo.d.copy(ql).slerp(q2, 0.22); fT.p.copy(E); fT.d.copy(ql).slerp(q2, 0.72); hand.p.copy(W);
      // ngón: nắm thì cuộn quanh cán, buông thì hơi khum
      const fi = k ? 0 : clamp(P.fi ?? 0, -1, 1) * (1 - grip), c1 = (18 + 50 * grip + (fi > 0 ? 52 : 34) * fi) * RAD * pm.curl, c2 = (24 + 62 * grip + (fi > 0 ? 62 : -14) * fi) * RAD * pm.curl; put('fiA' + s, 'hand' + s, q3.copy(hand.d).multiply(q1.setFromAxisAngle(pm.a, c1))); put('fiB' + s, 'fiA' + s, q3.copy(B['fiA' + s].d).multiply(q1.setFromAxisAngle(pm.a, c2)));
      put('thA' + s, 'hand' + s, q3.copy(hand.d).multiply(q1.setFromAxisAngle(pm.thAxis, (6 + 34 * grip) * RAD * pm.thCurl))); put('thB' + s, 'thA' + s, q3.copy(B['thA' + s].d).multiply(q1.setFromAxisAngle(pm.a, (10 + 38 * grip) * RAD * pm.curl)));
      // giáp vai: nhấc theo nửa đường xoay của cánh tay
      q1.copy(cl.d).invert(); q2.copy(q1).multiply(aT.d); const pa = B['pau' + s]; if (pa) { pa.p.copy(Ps).lerp(w.copy(R['pau' + s].a).sub(R['clav' + s].a).applyQuaternion(cl.d).add(cl.p), 0.4); pa.d.copy(cl.d).multiply(q3.identity().slerp(q2, 0.46)); }
      // chân
      const TH = k ? J.lR : J.lL, K = k ? J.kR : J.kL, AN = k ? J.fR : J.fL, rl = RL[s].leg, pitch = (k ? P.rp : P.lp) || 0; q1.copy(qh).multiply(TH.quaternion); const tb = B['thigh' + s]; tb.d.copy(q1).multiply(rl.a); tb.p.copy(v.set(sg * 0.105, -0.02, 0).applyQuaternion(qh).add(H)); q2.copy(q1).multiply(K.quaternion); put('shin' + s, 'thigh' + s, q3.copy(q2).multiply(rl.b)); q2.multiply(AN.quaternion); put('foot' + s, 'shin' + s, q2); put('toe' + s, 'foot' + s, q3.copy(q2).multiply(q1.setFromAxisAngle(u.set(1, 0, 0), -clamp(pitch, 0, 70) * 0.8 * RAD)));
      if (B['knee' + s]) { const kb = B['knee' + s]; kb.p.copy(B['shin' + s].p); kb.d.copy(tb.d).slerp(B['shin' + s].d, 0.5); kb.p.copy(R['knee' + s].a).sub(R['shin' + s].a).applyQuaternion(kb.d).add(B['shin' + s].p); }
      if (B['tas' + s]) { const tt = B['tas' + s]; q1.copy(qh).invert().multiply(tb.d); arc(u.copy(R['thigh' + s].dir), w.copy(R['thigh' + s].dir).applyQuaternion(q1).normalize(), q2); const up = clamp(w.y + 1, 0, 1); q3.identity().slerp(q2, 0.80); tt.d.copy(qh).multiply(q3).multiply(q1.setFromAxisAngle(u.set(0, 0, 1), sg * (4 + 26 * up) * RAD)); tt.p.copy(R['tas' + s].a).applyQuaternion(qh).add(H); }
    }
    soft(dt); last = t;
    const br = 1 + 0.010 * (P.breath ?? 0); body.bones.forEach((n, i) => { list[i].matrix.compose(B[n].p, B[n].d, hide[n] ? nil : n === 'chest' ? puff.set(br, 1, br * br) : one); });
  }
  return { skel, drive, B, R, hide, reset() { last = null; } };
}
