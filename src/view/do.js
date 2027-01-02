// Block nhìn thế nào: dáng đỡ của từng tướng, mặt trống hiện ra trước người, và cú gạt perfect. Tách riêng để sửa dáng đòn không đụng tới
import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { RULES } from '../sim/data.js';

// ---------- Dáng đỡ ----------
// Ai cũng đỡ bằng chính vũ khí của mình, số đo như trong moves.js. LOW: chân xuống tấn, vai rụt sau vũ khí
const LOW = { hy: -0.2, hz: -0.06, hp: 4, hw: -16, tp: 12, tw: 8, np: -4, lx: 0.2, lz: 0.4, rx: -0.24, rz: -0.38, rp: 14 };
const GUARD = {
  thuy: { ...LOW, gx: -0.36, gy: 0.5, gz: 0.4, az: 88, el: 12, ro: 90, os: -0.6, ok: 1 }, // đao nằm ngang như mạn thuyền
  hoa: { ...LOW, hy: -0.12, tp: 4, gx: -0.2, gy: 0.3, gz: 0.42, az: 70, el: 62, ro: 0, os: -0.4, ok: 1 }, // bút dựng chéo
  ho: { ...LOW, hw: -26, gx: -0.34, gy: 0.34, gz: 0.4, az: 74, el: 40, ro: 0, ok: 0, ox: 0.16, oy: 0.56, oz: 0.52 }, // kiếm chếch, tay không xoè ra đẩy
  giong: { ...LOW, hy: -0.24, gx: -0.16, gy: 0.36, gz: 0.42, az: 84, el: 68, ro: 90, os: -0.44, ok: 1 }, // giáo dựng như cột
  'giong+': { tp: 6, gx: -0.36, gy: 0.5, gz: 0.44, az: 76, el: 24, ro: 45 }, // bó tre chắn ngang cổ ngựa
  son: { ...LOW, hy: -0.22, gx: -0.16, gy: -0.02, gz: 0.4, az: 60, el: 74, ro: 0, os: 0.3, ok: 1 }, // lưỡi rìu che mặt
  loi: { ...LOW, hy: -0.26, gx: -0.4, gy: 0.46, gz: 0.4, az: 86, el: 22, ro: 90, os: -0.4, ok: 1 }, // cán búa ngang ngực
  cao: { ...LOW, gx: -0.24, gy: 0.36, gz: 0.4, az: 62, el: 52, ro: 0, os: -0.44, ok: 1 }, // cánh nỏ xoè làm khiên
  lac: { ...LOW, hw: -20, gx: -0.30, gy: 0.44, gz: 0.44, az: 82, el: 34, ro: 0, os: -0.3, ok: 1 }, // kiếm gác chéo, tay trái đỡ sống kiếm
  ly: { ...LOW, hy: -0.28, tp: 20, gx: 0.1, gy: 0.52, gz: 0.4, ok: 0, ox: -0.1, oy: 0.56, oz: 0.38 }, // hai vuốt bắt chéo
};
// g: { k: đã giơ lên tới đâu, hit: vừa bị nện, ok: vừa perfect }, run: đang đi nhanh cỡ nào (đi thì chân bước theo dáng đi)
export function braced(P, id, g, run, blend) {
  const S = { ...P, ...GUARD[id] }, h = g.hit ?? 0, o = g.ok ?? 0; S.gz -= 0.12 * h; S.oz -= 0.1 * h; S.hz -= 0.1 * h; S.tp -= 12 * h; // bị nện thì dồn người ra sau
  S.gz += 0.12 * o; S.gy += 0.2 * o; S.oz += 0.12 * o; S.oy += 0.16 * o; S.tp += 6 * o; S.tw -= 26 * o; S.el += 24 * o; S.hz += 0.08 * o; // perfect thì hất tung ra
  return blend(P, S, g.k, g.k * (1 - Math.min(1, run * 2.2)));
}

// ---------- Mặt trống che trước người ----------
// Khắc sao mười bốn cánh, vành răng cưa và vành chim bay theo mặt trống Đông Sơn. Chỉ có nét sáng, ruột để trống cho khỏi che địch; tay càng mỏi thì càng nứt vỡ
const HUE = { thuy: [0.18, 1.0, 0.92], hoa: [1.15, 1.05, 0.88], ho: [1.45, 0.62, 0.2], giong: [1.35, 0.95, 0.25], 'giong+': [1.6, 0.5, 0.12], son: [0.62, 1.2, 0.36], loi: [0.45, 0.85, 1.5], cao: [1.35, 0.48, 0.28], ly: [0.95, 0.62, 1.4], lac: [1.7, 0.42, 0.10] };
const VERT = /* glsl */`uniform float uHit; uniform vec2 uAt; varying vec2 vP; varying float vF;
void main(){ vP=position.xy; float r=length(vP),d=length(vP-uAt); vec3 p=vec3(position.xy,-.30*r*r-.20*exp(-uHit*9.)*exp(-d*d*5.)); vec4 m=modelViewMatrix*vec4(p,1.); vF=smoothstep(.5,2.2,-m.z); gl_Position=projectionMatrix*m; }`;
const FRAG = NOISE + /* glsl */`uniform float uTime,uK,uGrip,uHit,uOk,uSeed; uniform vec2 uAt; uniform vec3 uHue; varying vec2 vP; varying float vF;
float vach(float x,float w){ float a=fwidth(x)+1e-4; return smoothstep(w+a,w-a,abs(x)); }
void main(){ float r=length(vP); if(r>1.) discard; float a=atan(vP.y,vP.x)+uTime*.12*(1.-uOk),t=a/6.2832; vec3 G=vec3(1.45,.92,.30);
  float star=.15+.22*pow(abs(fract(t*14.)-.5)*2.,1.4),l=smoothstep(.02,-.02,r-star)*step(.07,r)+vach(r-.42,.007)+vach(r-.47,.005);
  float saw=abs(fract(t*48.)-.5)*2.; l+=step(.47,r)*step(r,.47+.055*saw)*.7+vach(r-.55,.006); // răng cưa
  float n=18.,g=fract(t*n)-.5,y=(r-.665)*9.; vec2 q=vec2(g*2.1,y); float bird=smoothstep(.10,.0,abs(q.y-.35*sin(q.x*3.1)*step(-.7,q.x))-.22*(1.-abs(q.x)))*step(abs(q.x),.95); l+=bird*.85+vach(r-.775,.006); // chim bay
  l+=step(.80,r)*step(r,.80+.06*(1.-saw))*.7+vach(r-.885,.012)*1.2+vach(r-.955,.018)*1.6; l=min(l,1.6);
  vec3 v=voro(vP*3.1+uSeed); float gone=step(v.z,uGrip*.72-.10)*(1.-uOk),ck=smoothstep(.075,.0,v.y)*smoothstep(.05,.45,uGrip)*(1.-uOk); // vỡ từng mảng theo sức đỡ còn lại
  float d=length(vP-uAt),w=uHit*3.4,wave=exp(-abs(d-w)*11.)*exp(-uHit*5.)*1.6,hot=exp(-uHit*8.)*exp(-d*d*4.)*1.5,sweep=.72+.28*sin(a*2.-uTime*3.);
  vec3 col=mix(G,uHue,.42),c=col*l*(.52*sweep+wave+hot)*(1.-gone)+col*(.035+.10*r*r*r)*(1.-gone)+mix(col,vec3(1.8,.35,.12),.5)*ck*.55+vec3(2.2,1.7,1.)*hot*.5;
  if(uOk>.0) c=(mix(G,vec3(1.7,1.4,.9),uOk*uOk)*l*.85+G*.30*exp(-abs(r-.94)*14.)+vec3(1.3,1.,.5)*exp(-r*r*16.)*uOk*uOk*uOk)*uOk;
  float al=uOk>.0?clamp(l*.55,0.,.8)*uOk:clamp(l*.60*(1.-gone)+.06+ck*.4,0.,.85); gl_FragColor=vec4(c,al)*uK*vF; }`;
const GEO = new THREE.PlaneGeometry(2, 2, 20, 20), V = () => new THREE.Vector3();
const disc = () => { const m = new THREE.Mesh(GEO, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG, uniforms: shared({ uK: { value: 0 }, uGrip: { value: 0 }, uHit: { value: 9 }, uOk: { value: 0 }, uSeed: { value: Math.random() * 9 }, uAt: { value: new THREE.Vector2() }, uHue: { value: V() } }) })); m.frustumCulled = false; m.renderOrder = 4; return m; };

export function createDo(scene, fx) {
  const face = [disc(), disc()], burst = [disc(), disc()], K = [0, 0], age = [9, 9], P = V(), D = V(); for (const m of [...face, ...burst]) scene.add(m); // để hiện sẵn cho tới hình đầu tiên, để shader được dịch lúc tải
  const u = (m, k, v) => { m.material.uniforms[k].value = v; };
  // Chỗ đặt mặt trống: trước ngực, quay mặt theo người
  const put = (m, f, at, far, size) => { const sx = -Math.sin(f.yaw), sz = -Math.cos(f.yaw); m.position.set(at.x + sx * far, at.y + 1.15, at.z + sz * far); m.lookAt(D.set(at.x + sx * 9, at.y + 1.15, at.z + sz * 9)); m.scale.setScalar(size); };
  return {
    // at: chỗ đứng đang vẽ của hai người. Buông thì tắt theo giờ thật, để lúc hạ gục quay chậm mặt trống không treo lơ lửng
    frame(m, id, at, dt, real) {
      m.f.forEach((f, i) => { if (!face[i]) { scene.add(face[i] = disc(), burst[i] = disc()); K[i] = 0; age[i] = 9; } const on = f.guard > 0 && m.phase === 'fight'; K[i] += ((on ? 1 : 0) - K[i]) * (1 - Math.exp(on ? -dt * 34 : -real * 16)); const o = face[i], b = burst[i]; o.visible = K[i] > 0.02;
        if (o.visible) { put(o, f, at[i], 0.95, (f.ride ? 1.5 : 1.12) * (0.7 + 0.3 * K[i])); u(o, 'uK', K[i]); u(o, 'uGrip', f.grip / RULES.block.fade); o.material.uniforms.uHit.value += dt; o.material.uniforms.uHue.value.set(...HUE[id(f)]); }
        b.visible = (age[i] += real) < 0.5; if (b.visible) { const k = age[i] / 0.5; b.scale.setScalar(1.1 + 2.3 * (1 - (1 - k) ** 3)); u(b, 'uOk', OPT.calm ? 0.45 * (1 - k) : 1 - k); u(b, 'uK', 1); } });
    },
    // Đỡ thường: vành trống rung, tia lửa bắn ngược về phía kẻ đánh. Perfect: cả mặt trống loé vàng rồi bung ra
    on(e, m) {
      const i = e.t === 'perfect' ? e.by : e.to ?? 1 - e.by, d = m.f[i], a = m.f[m.big ?? 1 - i], sx = -Math.sin(d.yaw), sz = -Math.cos(d.yaw), p = [d.x + sx * 0.95, d.y + 1.2, d.z + sz * 0.95], { SPARK, GOLD, SMOKE } = fx.KIND, far = Math.hypot(a.x - d.x, a.z - d.z) || 1, ux = (a.x - d.x) / far, uz = (a.z - d.z) / far;
      if (e.t === 'perfect') {
        age[i] = 0; put(burst[i], d, d, 1, 1.1); u(burst[i], 'uHit', 9); fx.flash(...p, 1.7); fx.ring(d.x, d.z, 2.2);
        fx.emit(46, SPARK, { at: p, box: 0.2, v: [ux * 9, 2, uz * 9], speed: [5, 17], life: [0.22, 0.6], size: [0.6, 2], g: 9 }); fx.emit(26, GOLD, { at: p, box: 0.5, v: [ux * 3, 2, uz * 3], speed: [2, 8], life: [0.5, 1.1], size: [0.06, 0.18], g: 7 });
        if (d.y < 0.4) fx.emit(12, SMOKE, { at: [d.x, 0.25, d.z], box: 0.5, speed: [2, 6], up: true, life: [0.4, 0.8], size: [0.6, 1.2], g: 0 }); return;
      }
      const o = face[i], big = e.dmg >= 25, hx = (Math.random() - 0.5) * 0.9, hy = (Math.random() - 0.3) * 0.7; u(o, 'uHit', 0); o.material.uniforms.uAt.value.set(hx, hy); const q = [p[0] - sz * hx, p[1] + hy, p[2] + sx * hx];
      fx.flash(...q, big ? 1.5 : 0.9); fx.emit(big ? 24 : 9, SPARK, { at: q, box: 0.12, v: [ux * 6, 2, uz * 6], speed: [2, big ? 10 : 6], life: [0.14, 0.4], size: [0.4, 1.3], g: 12 });
      if (big && d.y < 0.4) fx.emit(6, SMOKE, { at: [d.x, 0.2, d.z], box: 0.4, v: [-ux * 3, 0.5, -uz * 3], speed: [0.5, 2], life: [0.3, 0.7], size: [0.5, 1], g: 0 }); // chân trượt lùi
    },
    clear() { K.fill(0); age.fill(9); for (const m of [...face, ...burst]) m.visible = false; },
  };
}
