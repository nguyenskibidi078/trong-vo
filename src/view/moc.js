// Vật mọc từ dưới sân lên theo đòn của người mặc trang phục (măng tre, liềm trăng, cọc đồng...), và vòng ấn sáng dưới chân. Mỗi bộ chỉ đưa vào cái hình của mình
import * as THREE from 'three';
import { C, HEAD, PI, PRE, QUAD, S, ease, mesh, rnd } from './chung.js';
import { LITE } from './prefs.js';

// Hai hàng dọc đường đòn, chĩa theo hướng đòn
export const hang = (p, dx, dz, n, { from = 0, step = 1, side = 0.6, h = 1.6, t = 0.03, wob = 0.3 } = {}) => Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1, r = from + step * i, w = side * rnd(0.7, 1.2); return { x: p.x + dx * r - dz * s * w, z: p.z + dz * r + dx * s * w, dx: dx * 0.45 - dz * s * wob, dz: dz * 0.45 + dx * s * wob, h: h * rnd(1.05, 1.6), r: rnd(0.10, 0.155), t: t * i }; });
// Một vòng quanh chỗ va, ngả ra ngoài
export const vong = (p, n, r, h, { nga = 0.55, t = 0, rr = 0.10, lech = 0 } = {}) => Array.from({ length: n }, (_, i) => { const a = (i + rnd(-0.2, 0.2)) / n * 2 * PI + lech, q = r * rnd(0.9, 1.1); return { x: p.x + S(a) * q, z: p.z + C(a) * q, dx: S(a) * nga, dz: C(a) * nga, h: h * rnd(0.9, 1.45), r: rr * rnd(1.1, 1.6), t: t + 0.006 * i }; });
// L: [{ x, z, dx, dz (ngả), h, r, t (mọc sau mấy giây) }]. bui(kind, n) trả về bản vẽ gộp có dat(i, x, y, z, dx, dz, r, h); khi(q) chạy đúng lúc một cái nhô lên
export const moc = (T, bui, kind0, khi) => (foe, L, { life = 1.5, kind = kind0 } = {}) => {
  L = L.filter((q) => Math.hypot(q.x, q.z) < 30); if (!L.length) return; if (LITE && L.length > 8) L = L.filter((_, i) => i % 3 !== 2); const m = bui(kind, L.length), k0 = foe ? 0.62 : 1; T.set(m, 'uFoe', foe ? 1 : 0); let n = 0;
  return T.temp(m, life, (_, k) => { const t = k * life; let hot = 0; L.forEach((q, i) => { const u = t - (q.t ?? 0), up = u <= 0 ? 0 : ease(u / 0.10) * (1 + 0.20 * Math.exp(-u * 9) * S(Math.max(0, u - 0.05) * 30)), dn = ease((t - life + 0.35) / 0.35); m.dat(i, q.x, -0.25 * q.h * dn, q.z, q.dx ?? 0, q.dz ?? 0, (q.r ?? 0.10) * (0.6 + 0.4 * Math.min(1, up)), q.h * k0 * up); hot = Math.max(hot, u > 0 ? Math.exp(-u * 4) : 0); }); while (n < L.length && t > (L[n].t ?? 0)) khi?.(L[n++]); T.set(m, 'uQ', hot); T.set(m, 'uFade', 1 - ease((t - life + 0.45) / 0.45)); });
};
// Vòng ấn: ảnh tròn của bộ hiện dưới đất. mau: [tối, sáng, mép]
const AN_V = 'varying vec2 vT; varying vec3 vW; void main(){ vT=position.xz*.5+.5; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const AN_F = HEAD + 'uniform sampler2D tD; uniform vec3 uA,uB,uC; varying vec2 vT; varying vec3 vW; void main(){ vec2 p=vT-.5; float r=length(p)*2.; if(r>1.||length(vW.xz)>30.2) discard; vec4 d=texture2D(tD,vT); float l=dot(d.rgb,vec3(.4,.5,.1)),q=smoothstep(uQ+.02,uQ-.12,r); vec3 h=mix(uA,uB,l*l*1.6); if(uFoe>.5) h=mix(h,PINK,.6); float a=d.a*q; h+=uC*smoothstep(.10,.0,abs(r-uQ))*(1.-uT); gl_FragColor=vec4(h*a*uFade*(.35+.65*(1.-uT)*(1.-uT)),a*uFade*.5); }';
const QU_F = HEAD + 'uniform sampler2D tD; uniform vec3 uB; varying vec2 vT; void main(){ vec4 d=texture2D(tD,vT); float r=length(vT-.5)*2.; if(r>1.) discard; vec3 h=d.rgb*1.1+uB*exp(-abs(r-.62)*9.)*.36; float a=d.a*step(.22,r); gl_FragColor=vec4((h*a+uB*exp(-r*2.6)*.25)*uFade,a*uFade*.8); }';
export const anTron = (T, tron, mau) => {
  const u = () => ({ tD: { value: tron }, uA: { value: new THREE.Vector3(...mau[0]) }, uB: { value: new THREE.Vector3(...mau[1]) }, uC: { value: new THREE.Vector3(...mau[2]) } }), mau0 = () => { const m = mesh(QUAD, AN_V, AN_F, PRE, u(), 2); m.userData.nguyen = true; return m; };
  return { mau: mau0,
    an(foe, p, r, life = 1.3) { if ((p.y ?? 0) > 0.6) return; const m = mau0(); T.set(m, 'uFoe', foe ? 1 : 0); m.position.set(p.x, 0.066, p.z); m.scale.setScalar(r); const a0 = rnd(6.3); return T.temp(m, life, (o, k) => { o.rotation.y = a0 + k * life * 1.1; T.set(m, 'uQ', ease(k * life / 0.2) * 1.1); T.set(m, 'uT', k); T.set(m, 'uFade', 1 - ease((k - 0.5) / 0.5)); }); },
    quang() { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: { ...mesh(QUAD, AN_V, AN_F).material.uniforms, ...u() }, vertexShader: 'varying vec2 vT; void main(){ vT=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: QU_F })); m.frustumCulled = false; m.renderOrder = -1; m.userData.nguyen = true; return m; } }; // dựng đứng làm hào quang trong phim
};
