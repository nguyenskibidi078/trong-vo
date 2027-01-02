// Bạch Hồ ngoài trận. Ra sân: một con cáo tuyết băng qua bão tuyết chạy thẳng về phía ống kính, nhún mình nhảy, tuyết nổ ra và người đáp xuống; chín đuôi bật mở từng chiếc, chiếc nào cũng bén lửa băng.
// Kết liễu: nàng thổi nhẹ một hơi, băng bò từ chân lên khiến kẻ thua thành pho tượng; nàng đi vòng qua, búng ngón tay, băng vỡ tan và kẻ thua đổ xuống run cầm cập
import { K, PI, S, V, backdrop, bump, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { U } from './glsl.js';
import { hoa } from './nhuom.js';

const BUOC = [0.14, 0.42, 0.70], NHAY = 0.92, DAP = 1.32, MO = 1.62, VAO = 3.2; // VAO phải bằng màn ra sân của Hồ Ly Tinh thường
const RAP = { hy: -0.52, hw: -12, tp: 50, tw: -8, np: -26, gx: -0.50, gy: -0.10, gz: 0.30, ok: 0, ox: 0.24, oy: -0.34, oz: 0.50, lx: 0.24, lz: 0.58, rx: -0.30, rz: -0.48, rp: 30 }, DUNG = { rest: 1, tp: -4, np: 4, hw: 10, gx: -0.34, gy: 0.06, gz: 0.16, ok: 0, ox: 0.20, oy: 0.52, oz: 0.40, lx: 0.14, lz: 0.16, rx: -0.18, rz: -0.14 }, VUON = { hy: -0.06, tp: -14, np: -12, gx: -0.56, gy: 0.44, gz: 0.20, ok: 0, ox: 0.56, oy: 0.50, oz: 0.20, lx: 0.22, lz: 0.26, rx: -0.24, rz: -0.26 };
const DUOI = [4, 3, 5, 2, 6, 1, 7, 0, 8]; // đuôi giữa mở trước
const duoi = (F, on) => { if (F.rig) for (let i = 0; i < 9; i++) F.rig.hide['duA' + i] = F.rig.hide['duB' + i] = !on(i); };
// Bão tuyết bay ngang qua khung hình
const gio = (C, k, n = 3) => { for (let i = 0; i < n; i++) k.tuyet(1, C.arr(-7 + 11 * Math.random(), -5 + 10 * Math.random(), 0.3 + 3.4 * Math.random()), { v: C.dir(-1.5, 7, -0.8), speed: [0, 1.5], life: [0.6, 1.2], size: [0.05, 0.15], g: 1 }); };
// Đêm bão tuyết: trời xanh thẫm, rặng thông mờ, đồng tuyết trắng xanh. Người đáp xuống rồi cơn gió cuối mới cuốn nó đi, trả lại sân thật
const TAN = 2.62, DEM = `uniform vec3 uCamP; vec4 paint(vec3 d,vec2 s){ float az=atan(d.x,d.z),y=d.y; vec3 c=mix(vec3(.13,.22,.40),vec3(.018,.035,.095),smoothstep(-.02,.55,y)); c+=vec3(.05,.08,.15)*(fbm3(vec2(cos(az),sin(az))*3.+vec2(uTime*.5,y*4.))-.4);
  for(int i=0;i<2;i++){ float f=float(i),n=az*(26.-9.*f),j=floor(n),h=.05+.07*f+(.05+.05*f)*h21(vec2(j,f)),w=abs(fract(n)-.5)*2.,t=smoothstep(.0,.05,(1.-y/h)*(.85+.15*sin(y*(260.-90.*f)))-w); c=mix(c,mix(vec3(.10,.17,.32),vec3(.035,.065,.15),f),t*step(0.,y)*.9); }
  if(y<0.){ float D=uCamP.y/max(-y,.002); vec2 g=uCamP.xz+d.xz*D; float n=fbm3(g*.5),q=fbm3(g*vec2(1.9,.7)+4.); c=mix(mix(vec3(.13,.20,.38),vec3(.46,.58,.82),smoothstep(.25,.75,n*.6+q*.4)),vec3(.13,.22,.40),smoothstep(8.,45.,D)); }
  for(int i=0;i<3;i++){ float f=float(i),k=10.-2.5*f; vec2 q=vec2(az*k+uTime*(2.6+f),d.y*k+uTime*(1.4+.6*f)),j=floor(q); float h=h21(j+f*17.); c+=vec3(.60,.74,.95)*smoothstep(.11,.02,length((fract(q)-.5-.3*(vec2(h,h21(j+9.))-.5))*vec2(.55,1.)))*step(.45,h)*.65; }
  return vec4(c,1.); }`;
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('ly-bach'), cao = k.fox(false), dia = k.quang(), CP = { value: V() }, troi = backdrop(DEM, { uCamP: CP }), a = V(), b = V(), c = V(), xa = (t) => mix(-11, -2.6, lin(0, NHAY, t) ** 1.05); cao.rotation.order = 'YXZ';
  C.every(0, 2.4, () => gio(C, k, 3));
  BUOC.forEach((t0, i) => C.cue(t0, () => { const p = C.xyz(xa(t0)); k.bong(false, p, 1.5 + 0.3 * i, { life: 1.6 }); k.bui_(1, [p.x, 0.10, p.z], { size: [0.4, 0.7], life: [0.25, 0.45] }); k.tuyet(22, [p.x, 0.2, p.z], { v: [0, 3, 0] }); }));
  C.cue(NHAY, () => { const p = C.xyz(-2.6); k.gai(false, k.vong(p, 7, 1.1, 1.1, { nga: 0.9 }), { life: 1.6 }); k.bong(false, p, 2.4, { life: 1.6 }); k.tuyet(30, [p.x, 0.3, p.z], { v: [0, 4, 0], speed: [1, 5] }); });
  C.cue(DAP, () => { const p = C.xyz(0); k.an(false, p, 4, 1.8); k.bong(false, p, 6, { life: 1.9, nhanh: 0.5 }); k.gai(false, k.vong(p, 13, 2.5, 1.5, { nga: 0.9 }).filter((q) => (q.x - p.x) * C.f.x + (q.z - p.z) * C.f.z < 0.9), { life: 1.85 }); art.loe(p.x, 1.1, p.z, 1.4, [0.3, 0.8, 1.6], 0.12); k.bui_(2, [p.x, 0.2, p.z], { speed: [3, 7], size: [0.5, 0.9], life: [0.2, 0.4] }); k.vo(false, [p.x, 0.7, p.z], 14, { cao: [2, 7] }); k.tuyet(60, [p.x, 1, p.z], { v: [0, 5, 0], speed: [2, 9] }); });
  DUOI.forEach((i, n) => C.cue(MO + 0.065 * n, () => { const w = (i - 4) / 4 * 1.75, p = C.arr(-0.62, S(w) * 1.1, 1.0 + K(w) * 0.95); art.loe(...p, 0.5, [0.35, 1.0, 2.0], 0.1); k.tuyet(7, p, { speed: [1, 4] }); }));
  C.cue(TAN - 0.10, () => { for (let i = 0; i < 4; i++) k.bui_(1, C.arr(0.8 + 1.4 * Math.random(), -2.4 + 4.8 * Math.random(), 0.3 + 2 * Math.random()), { v: C.dir(-1, 9, 0.5), size: [0.9, 1.7], speed: [0, 1], life: [0.25, 0.45] }); k.tuyet(60, C.arr(1, -1.5, 1.2), { v: C.dir(-1, 9, 0), speed: [1, 5] }); });
  return {
    props: [troi, cao, dia], tune: 'ly-bach:vao', bo: 'ly-bach', start() { C.E.copy(C.A); }, end() { duoi(C.hero, () => true); },
    update(t, cam, post) {
      const F = C.hero, x = t - DAP, n = Math.floor((t - MO) / 0.065) + 1, nhay = lin(NHAY, DAP, t); C.foe.root.visible = false; C.land(1, 1, 0.01); C.dark(0); const bao = t < TAN; C.bare(bao); troi.visible = bao; C.up = 0;
      cao.visible = t < DAP + 0.03; const px = t < NHAY ? xa(t) : mix(-2.6, 0, nhay); C.at(cao.position, px, 0, t < NHAY ? 0.12 * Math.abs(S(t * 11)) : 2.1 * S(PI * nhay * 0.92)); cao.rotation.set(t < NHAY ? 0.08 * S(t * 22) : mix(-0.55, 0.75, nhay), C.face, 0); cao.scale.setScalar(1.5); set(cao, 'uT', t * 2.4); set(cao, 'uQ', 0); set(cao, 'uWave', 0.5); set(cao, 'uFade', ss(0, 0.12, t) * (1 - ss(DAP - 0.10, DAP + 0.02, t)));
      C.put(F, C.at(a, 0, 0, x < 0 ? 1.2 * (1 - lin(DAP - 0.10, DAP, t)) : 0), 0); F.root.visible = t > DAP - 0.07; duoi(F, (i) => t > DAP - 0.07 && DUOI.indexOf(i) < n); C.play(F, {}, [[0, RAP], [MO - 0.05, RAP], [MO + 0.34, { ...VUON }], [2.30, VUON], [2.72, DUNG]], t); F.root.scale.setScalar(1);
      const hq = ss(2.15, 2.4, t) * (1 - ss(2.8, 3.12, t)); dia.visible = hq > 0.01; if (dia.visible) { C.at(dia.position, -1.5, 0, 1.45); dia.lookAt(cam.position); dia.rotateZ(-t * 0.5); const z = 2.5 * (0.6 + 0.4 * hq); dia.scale.set(z, -z, z); set(dia, 'uFade', 0.55 * hq); }
      if (t < DAP - 0.02) { const q = lin(0, DAP, t); C.lens(cam, C.at(b, mix(3.0, 3.6, q), mix(-1.3, -0.7, q), mix(0.42, 0.55, q)), C.at(c, mix(-8, -0.5, ss(0, 0.9, q)), 0, mix(0.9, 1.7, ss(0.6, 0.95, q))), mix(38, 56, q), 0.05 * (1 - q), 0.05 + 0.10 * BUOC.reduce((s, q0) => s + (t > q0 ? Math.exp(-(t - q0) * 12) : 0), 0)); CP.value.copy(cam.position); C.flash(post, 0.28 * ss(DAP - 0.07, DAP - 0.02, t)); }
      else { const q = out(lin(DAP, 2.9, t), 2); C.lens(cam, C.at(b, mix(3.7, 3.9, q), mix(-0.6, 0.7, q), mix(0.35, 0.95, q)), C.at(c, 0, 0, mix(0.72, 1.22, q)), mix(60, 47, q), 0.03 * (1 - q), 0.4 * Math.exp(-Math.max(0, x) * 8)); C.flash(post, 0.28 * Math.exp(-Math.max(0, x) * 16) + 0.30 * bump(TAN - 0.12, TAN + 0.22, t)); CP.value.copy(cam.position); C.ring(C.A.x, C.A.z, x, 26); }
    },
  };
});

// ---------- Kết liễu ----------
const THOI = 0.62, KIN = 1.62, BUNG = 3.02, LEN = 5.3, GX = 1.9, QUA = 2.32, XOAY = 1; // THOI bắt đầu thổi, KIN đóng băng xong, BUNG búng tay
const BANG = 'float y=vG.y/1.75,n=vn(vec2(vG.x*9.+vG.z*7.,vG.y*9.)),m=smoothstep(0.,.10,uHoa*1.25-y-.16*(n-.5)),vien=smoothstep(.10,.0,abs(uHoa*1.25-y-.16*(n-.5)-.03)); float L=dot(c,vec3(.34,.40,.26)),nut=smoothstep(.05,.0,abs(vn(vec2(vG.x*6.+vG.z*5.,vG.y*6.)+3.)-.5)); vec3 b=mix(vec3(.05,.17,.42),vec3(.62,.88,1.12),clamp(L*1.15+.20*n,0.,1.))+vec3(.35,.60,.85)*nut*.55; return mix(c,b,m)+vec3(.35,1.0,1.7)*vien*step(.01,uHoa)*step(uHoa,.99);';
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('ly-bach'), a = V(), b = V(), c = V(), thap = (L, p) => L.map((q) => ((q.x - p.x) * C.r.x + (q.z - p.z) * C.r.z < 0.1 ? { ...q, h: q.h * 0.45 } : q)); // gai phía ống kính thấp để không che pho tượng
  C.every(0.1, LEN, () => gio(C, k, Math.random() < 0.5 ? 1 : 0));
  C.every(THOI, THOI + 0.55, () => { k.tuyet(3, C.arr(0.45, -0.02, 1.48), { v: C.dir(4.5, 0, -0.5), speed: [0, 1.2], life: [0.3, 0.6], size: [0.04, 0.10], g: 0 }); });
  C.cue(THOI + 0.30, () => { const p = C.xyz(GX); k.bong(false, p, 3, { life: 3, nhanh: 1.0 }); k.gai(false, thap(k.vong(p, 9, 0.9, 0.75, { nga: 0.7, rr: 0.09 }), p), { life: BUNG - THOI + 0.1 }); });
  C.cue(THOI + 0.75, () => { const p = C.xyz(GX); k.gai(false, thap(k.vong(p, 7, 0.6, 1.0, { nga: 0.35, rr: 0.09, lech: 0.4 }), p), { life: BUNG - THOI - 0.35 }); });
  C.cue(KIN, () => { const p = C.arr(GX, 0, 1.1); k.tuyet(30, p, { speed: [1, 4] }); art.loe(...p, 0.5, [0.2, 0.6, 1.2], 0.10); });
  C.cue(BUNG, () => { const p = C.xyz(GX), h = C.arr(GX, 0, 1.0); k.an(false, p, 2.8, 1.6); k.bong(false, p, 4.4, { life: 2 }); art.loe(...h, 1.2, [0.3, 0.8, 1.5], 0.10); k.vo(false, h, 44, { out: [2, 7], cao: [0, 6], r: [0.05, 0.16], life: 1.7 }); k.bui_(2, h, { speed: [2, 5], size: [0.4, 0.8], life: [0.2, 0.4] }); k.tuyet(60, h, { speed: [2, 8], v: [0, 2, 0] }); });
  return {
    props: [], tune: 'ly-bach:mung', bo: 'ly-bach', start() { C.E.copy(C.A); const l = Math.hypot(C.A.x, C.A.z); if (l > 23) { C.A.multiplyScalar(23 / l); C.E.copy(C.A); } }, end() { hoa(C.foe, 'bang', 0); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, x = t - BUNG, j = (d) => (x > 0 ? Math.exp(-x * d) : 0); C.land(1, t, 0.6); C.dark(0.34 * ss(0, 0.5, t)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      // Kẻ thua: gượng đứng chống đỡ, bị đóng băng giữa chừng, băng vỡ thì quỵ rồi co ro
      const DO = { hy: -0.16, tp: 10, np: -8, hw: 16, gx: -0.20, gy: 0.52, gz: 0.50, ok: 0, ox: 0.30, oy: 0.60, oz: 0.40, lx: 0.24, lz: 0.20, rx: -0.24, rz: -0.34, rp: 20 }, run = 0.018 * S(T * 46) * ss(0.5, 0.9, x), CO = { hy: -0.50, tp: 34, np: 24, gx: 0.10, gy: 0.16, gz: 0.26, ok: 0, ox: -0.10, oy: 0.20, oz: 0.24, lz: 0.26, rz: 0.1, lx: 0.14, rx: -0.14 }, dong = Math.min(t, KIN - 0.15);
      C.put(L, C.at(a, GX, run, 0), PI + run * 2); if (x < 0) C.play(L, {}, [[0, { ...DO, hy: -0.34, tp: 30, np: 20, gy: 0.2, oy: 0.2 }], [0.55, { ...DO, tp: 4 }], [1.2, { ...DO, tp: -4, np: -18, gy: 0.66, oy: 0.72 }], [KIN, { ...DO, tp: -6, np: -20, gy: 0.68, oy: 0.74 }]], dong); else C.play(L, {}, [[BUNG, { ...DO, tp: -6, np: -20, gy: 0.68, oy: 0.74 }], [BUNG + 0.34, { ...CO, tp: 20 }], [BUNG + 0.6, CO]], t); hoa(L, 'bang', x < 0 ? Math.max(0.001, lin(THOI + 0.28, KIN, t)) : 0, BANG);
      // Nàng: đưa tay lên môi thổi, lướt qua sau lưng pho tượng, rồi quay lưng lại mà búng tay
      const MOI = { rest: 1, tp: 8, np: 2, gx: -0.30, gy: 0.02, gz: 0.14, ok: 0, ox: 0.05, oy: 0.52, oz: 0.34 }, BUNGT = { rest: 1, tp: -6, np: -4, nw: 24, gx: -0.30, gy: 0.02, gz: 0.14, ok: 0, ox: 0.40, oy: 0.56, oz: 0.14 }, DI = { ox: 0.22, oy: 0.10, oz: 0.12 };
      if (t < KIN + 0.05) { C.put(F, C.A, 0); C.play(F, {}, [[0, { ...MOI, oy: 0.2, oz: 0.2 }], [THOI - 0.10, { ...MOI, tp: 2, np: -6 }], [THOI + 0.05, { ...MOI, tp: 12 }], [THOI + 0.55, { ...MOI, tp: 12 }], [KIN + 0.08, { ...MOI, ...DI, tp: 0 }]], t); }
      else if (t < QUA) { C.put(F, C.at(a, GX + mix(-1.7, 1.5, lin(KIN + 0.05, QUA, t)), 1.5), 0); C.play(F, { run: 0.24, walk: (t - KIN) * 6.5, dir: [0, 1], rest: 1 }, [[KIN, DI]], t); }
      else { const q = lin(QUA, QUA + 0.42, t), xoay = ss(QUA + 0.30, QUA + 0.60, t); C.put(F, C.at(a, GX + mix(1.45, 2.05, q), 0), PI / 2 * xoay * XOAY); if (q < 1) C.play(F, { run: 0.24, walk: (t - KIN) * 6.5, dir: [0, 1], rest: 1 }, [[KIN, DI]], t); else C.play(F, {}, [[QUA + 0.42, { ...BUNGT, oy: 0.2 }], [BUNG - 0.14, BUNGT], [BUNG, { ...BUNGT, oy: 0.60, ox: 0.46 }], [BUNG + 0.4, BUNGT], [3.9, { rest: 1, np: 2, nw: -14, tp: -4, gx: -0.34, gy: 0.06, gz: 0.1, ok: 0, ox: 0.24, oy: 0.40, oz: 0.34 }]], t); }
      if (t < THOI + 0.40) { const q = lin(0, THOI + 0.4, t); C.lens(cam, C.at(b, mix(1.35, 1.15, q), mix(-1.15, -0.95, q), mix(1.52, 1.50, q)), C.at(c, 0.10, 0, mix(1.48, 1.50, q)), mix(36, 32, q), 0.02); } // cận mặt lúc thổi
      else if (t < KIN + 0.05) { const q = lin(THOI + 0.40, KIN + 0.05, t); C.lens(cam, C.at(b, GX + mix(-1.5, -1.1, q), mix(-2.9, -2.6, q), mix(0.35, 1.0, q)), C.at(c, GX, 0, mix(0.55, 1.10, q)), mix(50, 46, q), -0.04, 0.02); }
      else if (t < QUA) { const q = lin(KIN + 0.05, QUA, t); C.lens(cam, C.at(b, GX + mix(-0.75, -0.45, q), mix(-1.55, -1.40, q), 1.50), C.at(c, GX + 0.05, 0.1, 1.42), mix(46, 43, q), 0.03, 0); } // cận pho tượng, nàng lướt qua phía sau
      else { const q = out(lin(QUA, 4.8, t), 2); C.lens(cam, C.at(b, GX + mix(1.3, 1.15, q), mix(-4.3, -3.9, q), mix(0.80, 0.95, q)), C.at(c, GX + 0.95, 0, mix(1.0, 0.95, q)), mix(48, 44, q), 0.02, 0.35 * j(8)); C.flash(post, 0.18 * j(14)); if (x > 0) C.ring(C.xyz(GX).x, C.xyz(GX).z, x, 24); }
    },
  };
});

export const SCORE = {
  'ly-bach:vao': [[[0, 'gio@ly-bach', 0.9], ...BUOC.map((t, i) => [t, 'buoc@ly-bach', 0.6 + 0.15 * i, 0, 1 + 0.05 * i]), [NHAY, 'dash_ly', 0.9], [DAP, 'vobang@ly-bach', 1], [DAP, 'trong', 0.8, 0, 0.8], ...DUOI.map((_, n) => [MO + 0.065 * n, 'chuong@ly-bach', 0.45 + 0.05 * n, (n % 2 ? 0.3 : -0.3), 0.8 + 0.07 * n]), [2.3, 'howl', 0.5, 0, 1.1]], [DAP - 0.10, DAP - 0.01], VAO],
  'ly-bach:mung': [[[THOI, 'gio@ly-bach', 0.8, 0, 1.3], [THOI + 0.3, 'dong@ly-bach', 1], [KIN, 'chuong@ly-bach', 0.8, 0, 0.7], [BUNG, 'bung@ly-bach', 1], [BUNG + 0.02, 'vobang@ly-bach', 1], [BUNG + 0.5, 'step_ly', 0.8]], [BUNG - 0.5, BUNG - 0.02], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Lạnh quá phải không', phim: { 'ly-bach:vao': buildVao, 'ly-bach:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: bông tuyết kết dưới chân, gai băng mọc theo hướng đòn
  const k = fx.kit('ly-bach'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }, h = [v.x, v.y + 1.1, v.z]; k.an(false, p, 4, 2.4); k.bong(false, p, 6, { life: 2.4 }); k.gai(false, [...k.hang({ x: v.x + d.x * 0.7, z: v.z + d.z * 0.7 }, d.x, d.z, 9, { step: 0.5, side: 0.9, h: 1.5, wob: 0.8 }), ...k.vong(p, 7, 1.7, 1.2, { nga: 0.9 })], { life: 1.8 }); k.vo(false, h, 20, { v: [d.x * 7, 2, d.z * 7], life: 1.5 }); k.tuyet(60, h, { v: [d.x * 6, 4, d.z * 6], speed: [2, 8], life: [0.8, 1.6] });
} };
