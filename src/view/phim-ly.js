// Đêm Hồ Tây: trăng lên trên hồ sương, chín đốm lửa hồ lần lượt sáng quanh Hồ Ly Tinh. Chín bóng cáo chạy vòng quanh địch, cáo chín đuôi khổng lồ dậy lên trước vầng trăng rồi bổ xuống, ba nhát vuốt xé toang màn đêm
import * as THREE from 'three';
import { K, PI, S, V, backdrop, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { STEAM } from './chung.js';
import { NOISE, shared } from './glsl.js';
import { duoi, lua, san, vuot } from './hon.js';

const FACE = 0.90, RING = 1.40, RISE = 2.02, LEAP = 2.62, RIP = 2.74, HIT = 3.12, LAST = 3.50, LEN = 4.2, AWAY = -17, BIG = 17;
// Tiếng của phim: [giây, tên tiếng, to nhỏ, trái phải, nhanh chậm], rồi quãng phải im phăng phắc, rồi độ dài
export const SCORE = { 'ly+': [[[0, 'lyf', 1, 0, 0.9], [0.1, 'mist', 0.5, 0, 0.7], ...Array.from({ length: 9 }, (_, i) => [0.16 + i * 0.07, 'wisp', 0.6, (i - 4) * 0.12, 0.8 + i * 0.07]), [FACE, 'ready_ly', 1], [RING, 'lyc', 0.8, -0.3], [RING + 0.2, 'lyc', 0.8, 0.3, 1.15], [RING + 0.4, 'lyc', 0.7, 0, 1.3], [RISE, 'howl', 1], [LEAP, 'big_ly', 1, 0, 0.7], [RIP, 'lyz', 1, -0.3, 0.8], [RIP + 0.09, 'lyz', 1, 0.3, 0.9], [RIP + 0.18, 'lyz', 1, 0, 0.7], [HIT, 'mist', 1], [HIT, 'heavy_ly', 0.9], [HIT + 0.02, 'trong', 0.9, 0, 0.7]], [LEAP + 0.06, RIP], LEN] };

const W = { uDir: { value: V(0, 0, 1) }, uMid: { value: V() }, uLit: { value: 0 }, uRed: { value: 0 }, uMoonK: { value: 1 }, uSon: { value: 0 } };
const TRANG = /* glsl */`uniform vec3 uDir; uniform float uLit,uRed,uMoonK,uSon; vec3 trang(){ return normalize(-uDir+vec3(0.,.30,0.)); }`;
// Trời đêm vẽ mực: trăng to thấp sát mặt hồ, núi mực ba lớp, sương vắt ngang. uRed 1: màn đêm đỏ sẫm lúc bị vuốt xé
const SKY_F = /* glsl */`${TRANG}
vec4 paint(vec3 d,vec2 s){ float a=goc(d),y=d.y; if(uRed>.5){ float n=fbm(s*2.2+uTime*.2),r=length(s*vec2(1.,.7)); return vec4(mix(vec3(.05,.055,.12),vec3(.004,.004,.012),smoothstep(.1,1.2,r+(n-.5)*.6)),1.); }
  float n=fbm(vec2(a*2.,y*5.)+vec2(uTime*.03,0.)); vec3 c=mix(vec3(.070,.085,.17),vec3(.012,.014,.040),smoothstep(.0,.75,y+(n-.5)*.3)); vec3 m=trang(); float r=acos(clamp(dot(d,m),-1.,1.))/(.30*uMoonK); vec3 u=normalize(cross(vec3(0.,1.,0.),m)),v=cross(m,u); vec2 q=vec2(dot(d,u),dot(d,v))/(.30*uMoonK);
  float disc=smoothstep(1.,.975,r),sp=fbm(q*2.3+3.7); c+=vec3(.42,.50,.72)*exp(-max(r-1.,0.)*1.7)*.42*(1.-disc); c=mix(c,mix(vec3(.96,.93,.84),vec3(.78,.085,.045),uSon)*(1.-.34*smoothstep(.45,.75,sp))*(.92+.08*r),disc); c+=vec3(.50,.05,.03)*uSon*exp(-max(r-1.,0.)*1.3)*.4*(1.-disc); vec2 sg=vec2(a*60.,y*60.),si=floor(sg); float st=step(.985,h21(si))*smoothstep(.16,.03,length(fract(sg)-.5-.5*(vec2(h21(si+3.),h21(si+7.))-.5)))*smoothstep(.15,.4,y)*(1.-disc)*(.5+.5*sin(uTime*5.+a*70.)); c+=vec3(.7,.8,1.)*st*.7;
  float cl=smoothstep(.52,.72,fbm(vec2(a*3.4-uTime*.05,y*13.)))*smoothstep(.04,.14,y)*smoothstep(.55,.25,y); c=mix(c,vec3(.12,.14,.25),cl*.62);
  for(int i=0;i<3;i++){ float f=float(i),h=.045+(.15-.045*f)*pow(fbm(vec2(a*(2.1+f*1.3)+f*7.,f*3.)),1.3); float in1=smoothstep(h+.003,h-.003,y),e=smoothstep(.0,h,y); c=mix(c,mix(vec3(.20,.24,.36),mix(vec3(.085,.10,.18),vec3(.012,.014,.030),f*.5),e),in1*(.72+.14*f)); }
  c=mix(c,vec3(.26,.31,.45),exp(-abs(y-.005)*24.)*(.45+.4*n)); c+=vec3(.05,.42,.42)*uLit*exp(-abs(y)*9.)*.25; return vec4(c,1.); }`;
const LAKE_V = /* glsl */`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const LAKE_F = /* glsl */`precision highp float; ${NOISE} uniform float uTime; uniform vec3 uMid; ${TRANG} varying vec3 vW;
void main(){ vec3 d=vW-cameraPosition; float D=length(d); d/=D; vec2 g=vW.xz; float s=1./(1.+D*.05),n=vn(g*.55+uTime*.5)-.5,m=vn(g*1.7-uTime*.8)-.5,l=vn(g*vec2(4.6,4.6)+uTime)-.5; vec3 N=normalize(vec3((n*.20+m*.13+l*.05)*s,1.,(m*.18-n*.15-l*.05)*s)),R=reflect(d,N); R.y=abs(R.y); vec3 t=trang(); float r=acos(clamp(dot(R,t),-1.,1.))/.30; vec3 c=mix(vec3(.085,.10,.18),vec3(.010,.013,.034),smoothstep(0.,.7,R.y)); c=mix(c,mix(vec3(.78,.77,.72),vec3(.62,.07,.04),uSon),smoothstep(1.05,.85,r)*.80); c+=vec3(.36,.44,.66)*exp(-max(r-1.,0.)*2.2)*.30;
  vec2 p=g-uMid.xz; float q=length(p),w=smoothstep(.30,.0,abs(fract(q*.33-uTime*.55)-.5))*exp(-q*.10); c+=vec3(.10,.95,.92)*uLit*(exp(-q*.34)*.40+w*.16); float f=smoothstep(.35,.85,fbm3(g*.09+vec2(uTime*.12,0.))); c=mix(c,vec3(.24,.29,.42),f*(1.-exp(-D*.028))*.75); gl_FragColor=vec4(mix(c,vec3(.25,.30,.44),1.-exp(-max(D-30.,0.)*.016)),1.); }`;

// Kho cáo chưa tải xong thì chín bóng cáo và cáo khổng lồ là lửa hồ, còn lại y nguyên
export const buildLake = (o) => reel({ ...o, len: LEN }, (C) => {
  const { art, fx } = C, kit = fx.kit?.('ly'), sky = backdrop(SKY_F, W), lake = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: shared(W), vertexShader: LAKE_V, fragmentShader: LAKE_F })); lake.frustumCulled = false;
  const fires = Array.from({ length: 9 }, () => lua(1, false)), fox = (k) => { const m = kit ? close(kit.fox(false, k)) : lua(1, false); m.rotation.order = 'YXZ'; m.frustumCulled = false; return m; }, pack = Array.from({ length: 9 }, () => fox(1)), giant = fox(0), tails = Array.from({ length: 9 }, (_, i) => duoi(1, 0.105, false, 0, 0)), rips = Array.from({ length: 3 }, () => vuot(1, false)), aim = san(1, 7, false);
  const a = V(), b = V(), c = V(), H = V(), tint = V(0.62, 0.70, 0.80), cold = V(0.34, 0.41, 0.58), fog = (n, at, v, q = {}) => art?.puff(n, STEAM, { at, v, tint, ...q });
  const CALM = { hy: 0, hw: 0, tp: 2, tw: 0, np: 4, gx: -0.30, gy: 0.05, gz: 0.24, ok: 0, ox: 0.30, oy: 0.05, oz: 0.24, lx: 0.08, lz: 0.10, rx: -0.08, rz: -0.06 }, OPEN = { ...CALM, tp: -10, np: -12, gx: -0.56, gy: 0.62, gz: 0.16, ox: 0.56, oy: 0.62, oz: 0.16 }, MASK = { ...CALM, tp: 14, np: 12, gx: -0.12, gy: 0.70, gz: 0.40, ox: 0.44, oy: 0.10, oz: 0.20 }, BARE = { ...CALM, hy: -0.12, tp: 22, np: -8, gx: -0.46, gy: 0.52, gz: 0.42, ox: 0.46, oy: 0.46, oz: 0.44, lx: 0.22, rx: -0.22 }, LOW = { hy: -0.42, hw: -30, tp: 34, tw: -14, np: -14, gx: -0.52, gy: 0.30, gz: -0.30, ok: 0, ox: 0.10, oy: -0.10, oz: 0.52, lx: 0.24, lz: 0.52, rx: -0.28, rz: -0.52, rp: 30 };
  const glare = (k) => { if (C.hero.jade?.uniforms?.uGlow) C.hero.jade.uniforms.uGlow.value = k; }, beast = (m, y, s, q, fade = 1) => { m.visible = fade > 0; m.scale.setScalar(kit ? s : s * 0.8); if (kit) { set(m, 'uT', q); set(m, 'uFade', fade); } else { m.position.y += s * 0.7; set(m, 'uFade', fade); } };

  C.every(0, RISE, () => { const w = Math.random() * 6.3, r = 6 + Math.random() * 10; fog(1, C.now < RING ? C.arr(AWAY + S(w) * r, K(w) * r, 0.4) : C.arr(S(w) * r * 0.7, K(w) * r * 0.7, 0.4), C.dir(0, 1.4, 0.1), { tint: cold, box: 1, speed: 0.3, drag: 0, life: [0.7, 1.3], size: [2.4, 4.6], grow: 0.5, raw: true }); });
  C.cue(HIT, () => { const e = { x: C.E.x, y: 0, z: C.E.z }; if (!art) return; art.loe(e.x, 1.4, e.z, 2.2, [0.5, 1.4, 1.35], 0.14); art.blast(e, 3.4, STEAM, { ringN: 0, tint: cold }); for (let i = 0; i < 20; i++) { const w = i * 0.314; fog(1, [e.x + S(w) * 1.6, 0.4, e.z + K(w) * 1.6], [S(w) * 15, 1.2, K(w) * 15], { box: 0.2, speed: 0.5, life: [0.6, 1.2], size: [1.1, 2.1], grow: 1.5, drag: 2.3, tint: cold }); } art.scar('ly', e, 5.4, 4, { hot: [0.25, 1.2, 1.2] }); art.rubble(34, e, 1.7); art.slabs(e, 3.8, { n: 14, life: 3 }); kit?.wave(e.x, e.z, 9, false, 0.7); });

  return {
    props: [sky, lake, giant, ...pack, ...fires, ...tails, ...rips, aim], tune: 'ly+',
    start() { W.uDir.value.copy(C.f); for (const m of tails) { m.material.uniforms.uX.value.copy(C.r); m.material.uniforms.uY.value.set(0, 1, 0); } aim.position.copy(C.E); },
    end() { glare(0); },
    update(t, cam, post) {
      const hero = C.hero, foe = C.foe; C.land(1, t, 0.25); W.uLit.value = 0; W.uRed.value = W.uSon.value = 0; W.uMoonK.value = 1; glare(0);
      if (t < RIP) {
        C.bare(true); C.up = 500; sky.visible = lake.visible = true; C.at(lake.position, 0, 0, 0); C.dark(0.30); C.at(W.uMid.value, AWAY, 0, 0);
        if (t < RING) { // Hồ Ly Tinh đứng trên mặt nước trước vầng trăng, chín đốm lửa sáng dần thành hình cánh quạt
          foe.root.visible = false; C.put(hero, C.at(H, AWAY, 0, 0.02), 0); const near = t >= FACE; W.uLit.value = ss(0.15, 0.8, t);
          fires.forEach((m, i) => { const k = ss(0.14 + i * 0.07, 0.30 + i * 0.07, t), w = (i - 4) / 4 * 1.32, r = near ? 1.75 : 2.3; m.visible = k > 0; C.at(m.position, AWAY - (near ? 0.9 : 0.5), S(w) * r * 1.15, 0.85 + K(w) * r * (near ? 0.95 : 0.8) + 0.10 * S(t * 5 + i)); m.scale.setScalar((near ? 0.30 : 0.55) * k * (1 + 0.8 * bump(0.14 + i * 0.07, 0.36 + i * 0.07, t))); set(m, 'uQ', 0); set(m, 'uFade', near ? 0.7 : 1); });
          if (!near) { const q = t / FACE; W.uMoonK.value = 1.12; C.play(hero, {}, [[0, CALM], [0.45, CALM], [FACE, OPEN]], t); C.lens(cam, C.at(b, AWAY + mix(15, 9.2, ss(0, 1, q)), mix(-2.6, -0.5, ss(0, 1, q)), mix(0.45, 0.85, q)), C.at(c, AWAY, 0, mix(2.3, 2.2, q)), mix(46, 43, q), mix(0.05, 0, q), 0.03); post.uBlack.value = 1 - ss(0, 0.16, t); }
          else { const q = lin(FACE, RING, t); glare(0.4 + 2.4 * ss(0.35, 0.7, q)); C.play(hero, {}, [[FACE, MASK], [FACE + 0.16, MASK], [FACE + 0.34, BARE], [RING, BARE]], t); C.lens(cam, C.at(b, AWAY + mix(2.7, 1.9, ss(0, 1, q)), mix(0.55, 0.12, q), 1.42), C.at(c, AWAY, 0, 1.55), mix(44, 38, q), mix(-0.12, 0.05, q), 0.04 + 0.25 * bump(0.5, 0.8, q)); C.flash(post, 0.35 * (1 - ss(FACE, FACE + 0.08, t))); }
        } else if (t < RISE) { // địch đứng giữa hồ, chín bóng cáo chạy vòng quanh mỗi lúc một nhanh
          const q = lin(RING, RISE, t); hero.root.visible = false; C.at(W.uMid.value, 0, 0, 0); W.uLit.value = 0.5 + 0.7 * q; C.put(foe, C.at(a, 0, 0, 0.02), PI + 1.2 * S(q * 5)); C.play(foe, {}, [[RING, { np: 0 }], [RISE, { hy: -0.12, tp: 10, ox: 0.3, oy: 0.5, oz: 0.3 }]], t);
          pack.forEach((m, i) => { const w = i * 0.698 + 7.5 * q + 4.5 * q * q, r = mix(8.5, 4.6, ss(0, 1, q)), y = 0.25 * Math.abs(S(t * 13 + i)); C.at(m.position, S(w) * r, K(w) * r, y); C.at(a, S(w + 0.1) * r, K(w + 0.1) * r, y).sub(m.position); m.rotation.set(0.10 * S(t * 13 + i), Math.atan2(a.x, a.z), 0); beast(m, y, 1.5, t * 26 + i * 1.7, ss(0, 0.2, q)); });
          const w = mix(-0.5, 0.75, q), d = mix(10.5, 8.6, q); C.lens(cam, C.at(b, K(w) * d, S(w) * d, mix(1.0, 3.6, ss(0, 1, q))), C.at(c, 0, 0, 1.15), mix(50, 56, q), mix(0.08, -0.10, q), 0.06 + 0.2 * q); C.flash(post, 0.5 * (1 - ss(RING, RING + 0.08, t)));
        } else { // cáo khổng lồ dậy lên trước vầng trăng, cúi nhìn, rồi vồ thẳng xuống
          const q = lin(RISE, LEAP, t), up = out(lin(0, 0.85, q), 2.4), go = lin(LEAP - 0.10, RIP, t) ** 2; hero.root.visible = false; W.uMoonK.value = 1.95; W.uSon.value = 1; W.uLit.value = 0.6 * up; C.at(W.uMid.value, -30, 0, 0); C.put(foe, C.at(a, 0, 0.9, 0.02), PI); C.play(foe, {}, [[RISE, { np: -6 }], [LEAP, { np: -30, tp: -16, hz: -0.1, hy: -0.08, ox: 0.3, oy: 0.86, oz: 0.3 }]], t);
          tails.forEach((m, i) => { const w = (i - 4) / 4, k = ss(0.10 + 0.03 * Math.abs(i - 4), 0.75 + 0.03 * Math.abs(i - 4), q); m.visible = k > 0.02 && go < 0.7; C.at(m.position, -35, 0.8 * w, mix(-8, 8.5, up)); m.scale.setScalar(19 * k); m.material.uniforms.uA.value.set(PI / 2 - w * 1.35 - 0.05 * S(t * 4 + i), PI / 2 - w * 1.45 + 0.10 * S(t * 4 + i)); set(m, 'uQ', 0.8); set(m, 'uFade', 1); });
          C.at(giant.position, mix(-31, -5, go), -4.6 * (1 - go), mix(-20, -5.4, up) + 9 * S(PI * Math.min(go, 0.6)) - 4 * go); giant.rotation.set(mix(0.0, 0.06, up) + 0.45 * go, C.face - 0.34 * up * (1 - go), 0.03 * S(t * 3)); beast(giant, 0, BIG, 2 + t * 1.4); if (kit) set(giant, 'uQ', 0.35 + 0.65 * go);
          fires.forEach((m, i) => { const w = (i - 4) / 4 * 1.5, s = ss(0.02 * i, 0.3 + 0.02 * i, q); m.visible = go < 0.5; C.at(m.position, -24, S(w) * 15.5, 1 + K(w) * 13 * s); m.scale.setScalar(1.3 * s); set(m, 'uQ', 0); set(m, 'uFade', 0.8); });
          C.lens(cam, C.at(b, mix(4.6, 5.4, q), -0.9, mix(0.55, 0.75, q)), C.at(c, -10, 0, mix(3.0, 4.6, up)), mix(56, 62, q) + 10 * go, mix(-0.05, 0.04, q), 0.25 * bump(0, 0.6, q) + 1.2 * go); if (go > 0) C.smear(cam, post, giant.position, 0.10 * go); C.flash(post, 0.4 * (1 - ss(RISE, RISE + 0.08, t)) + 0.9 * ss(0.8, 1, go));
        }
      } else if (t < HIT) { // màn đêm đứng yên, ba nhát vuốt xé ngang
        C.bare(true); C.up = 500; sky.visible = true; W.uRed.value = 1; hero.root.visible = false; C.dark(0.75); const x = t - RIP, n = Math.min(2, Math.floor(x / 0.09)), k = Math.exp(-(x - n * 0.09) * 16); C.put(foe, C.at(a, 0.25 * n, 0, 0.12 * n), PI + 0.5 * (n - 1), -0.12 * n); C.act(foe, { hurt: 1 });
        rips.forEach((m, i) => { const u = (x - i * 0.09) / 0.34; m.visible = u > 0 && u < 1; C.at(m.position, -1.2, [-0.3, 0.35, 0][i], 1.25); m.scale.setScalar([2.0, 2.2, 2.7][i]); m.material.uniforms.uA.value = [0.55, -0.60, 0.04][i]; set(m, 'uQ', clamp(u)); set(m, 'uFade', 0.6); });
        C.lens(cam, C.at(b, -5.2 + 0.5 * x, 0, 1.25), C.at(c, 0, 0, 1.2), 52, [0.10, -0.10, 0.0][n], 0.9 * k); C.flash(post, 0.22 * k * (x < 0.27) + 0.8 * ss(HIT - 0.04, HIT, t));
      } else { // xé xong thì trời sáng lại: địch bị quật xuống mặt trống, sương toả ra
        const x = t - HIT; aim.visible = true; set(aim, 'uQ', 1); set(aim, 'uFade', 0.8 * (1 - ss(HIT, HIT + 0.4, t)));
        if (t < LAST) { const h = Math.exp(-x * 8), m = C.mine ? 1 : -1, q = lin(HIT, LAST, t); hero.root.visible = false; C.dark(0.75 - 0.45 * q); C.put(foe, C.at(a, 0, 0, 1.5 * S(PI * lin(0, 0.38, x))), PI + 2.4 * q, -1.52 * ss(0, 0.2, x), 0.4); C.act(foe, { limp: 1 }); C.ring(C.E.x, C.E.z, x, 32); C.lens(cam, C.at(b, 5.6 + 1.6 * out(lin(0, 0.38, x)), 4.2 * m, mix(3.2, 5.4, out(q, 2))), C.at(c, 0, 0, 0.8), 62, 0.12 * m * (1 - q), 1.1 * h); C.smear(cam, post, C.E, 0.13 * h); C.flash(post, 0.7 * Math.exp(-x * 20)); }
        else { const w = lin(LAST, 4.0, t), j = lin(LAST - 0.02, LAST + 0.15, t), l = ss(LAST, LEN - 0.1, t); C.put(hero, C.at(a, -C.dist, 0, 2.6 * (1 - j) ** 2)); C.play(hero, {}, [[LAST, LOW], [LAST + 0.26, { ...LOW, hy: -0.38 }], [LEN - 0.1, {}]], t); C.put(foe, C.at(a, 0, 0, 0.18), PI + 2.4 * (1 - l), -1.52, 0.4 * (1 - l)); C.act(foe, { limp: 0.7 }); glare(1.6 * (1 - w)); C.lens(cam, ...C.duo(cam, w, { back: 3, side: 1.35, h: 1.3 }), 0, 0.22 * Math.exp(-(t - LAST) * 8)); C.home(cam, ss(3.85, LEN, t)); }
      }
    },
  };
});
