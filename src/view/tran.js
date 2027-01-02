// Con trăn của Chằn Tinh lúc hiện nguyên hình. Đầu là lưới nặn trong Blender (assets/trum/tran.*), thân là một ống uốn theo đường cong do đây tính mỗi khung hình
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { LIT, lit, tint } from './light.js';
import { skinMat } from './heroes.js';
import { LITE } from './prefs.js';
import { BOSS, MOVES, ringR, stretch } from '../sim/trum.js';

const PI = Math.PI, TAU = PI * 2, N = 22, V = () => new THREE.Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const NECK = 0.163; // bán kính khúc cổ của lưới đầu, để nối khít với ống thân

// Ống thân kèm hàng gai sống lưng. aO: lệch khỏi trục theo (N, B) tính bằng lần bán kính, và theo T tính bằng mét; aM: 0 da, 1 gai
function tube(rings, sides, gai) {
  const P = [], O = [], D = [], M = [], I = []; const v = (u, o, d, m) => { P.push(u, 0, 0); O.push(...o); D.push(...d); M.push(m); return M.length - 1; };
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const a = (j / sides) * TAU - PI, c = Math.cos(a), s = Math.sin(a), y = c < 0 ? c * 0.9 : c; v(i / rings, [y, s, 0], [c, s, 0], a / PI); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  for (let i = 0; i < gai; i++) { const u = (i + 0.5) / gai, w = 0.17, n = 0.55 + 0.12 * (i % 2); for (const s of [1, -1]) { const a = v(u, [0.9, 0, 0.55], [0.3, s, 0.3], 2), b = v(u, [0.9, 0, -0.5], [0.3, s, -0.1], 2), c = v(u, [0.9, s * w, 0], [0.2, s, 0], 2), t = v(u, [1 + n, 0, -0.75], [0.4, s, 0], 3); I.push(...(s > 0 ? [a, c, t, c, b, t] : [c, a, t, b, c, t])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 1)); g.setIndex(I); return g;
}
const CURVE = /* glsl */`uniform vec4 uP[${N}],uN[${N}];
void ong(float u,out vec3 c,out vec3 t,out vec3 n,out float r,out float s){ float x=clamp(u,0.,1.)*float(${N - 1}); int i=int(min(floor(x),float(${N - 2}))); float f=x-float(i); vec4 a=uP[max(i-1,0)],b=uP[i],d=uP[i+1],e=uP[min(i+2,${N - 1})]; if(i==0) a=2.*b-d; if(i==${N - 2}) e=2.*d-b;
  vec4 k=.5*(2.*b+(d-a)*f+(2.*a-5.*b+4.*d-e)*f*f+(3.*b-a-3.*d+e)*f*f*f); c=k.xyz; r=max(k.w,.01); t=normalize(.5*((d-a)+2.*(2.*a-5.*b+4.*d-e)*f+3.*(3.*b-a-3.*d+e)*f*f).xyz+vec3(0.,1e-5,0.)); vec4 m=mix(uN[i],uN[i+1],f); s=m.w; n=normalize(m.xyz-t*dot(m.xyz,t)); }`;
const THAN_V = `${CURVE} attribute vec3 aO,aD; attribute float aM; varying vec3 vW,vN,vT; varying vec3 vS; varying float vR; void main(){ vec3 c,t,n; float r,s; ong(position.x,c,t,n,r,s); vec3 b=cross(t,n); vec3 w=c+(n*aO.x+b*aO.y)*r+t*aO.z*min(r,1.); vW=w; vN=normalize(n*aD.x+b*aD.y+t*aD.z); vT=t; vS=vec3(aM,s+aO.z*min(r,1.),0.); vR=r; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const THAN_F = /* glsl */`precision highp float; uniform float uTime,uDau,uSan; varying vec3 vW,vN,vT,vS; varying float vR;
${NOISE}${LIT}
void main(){ if(vW.y<uSan) discard; vec3 n=normalize(vN),V=normalize(cameraPosition-vW),T=normalize(vT),B=cross(T,n); vec3 base; float ro=.46,me=.1,ao=1.; vec3 N=n;
  if(vS.x>1.5){ float h=vS.x-2.; base=mix(vec3(.030,.042,.020),vec3(.50,.38,.14),smoothstep(.1,1.,h)); ro=.4; ao=.5+.5*h; }
  else { float a=vS.x*3.14159,s=vS.y; float bung=smoothstep(.66,.74,abs(vS.x)+.02*vn(vec2(s*3.,1.)));
    // vảy nhỏ xếp lệch hàng, mỗi vảy một mặt cong nghiêng về đuôi
    vec2 q=vec2(vS.x*11.,s*3.1); float hang=floor(q.y); q.x+=.5*mod(hang,2.); vec2 o=floor(q),l=fract(q)-.5; float rim=max(abs(l.x)*1.15,l.y*.9+.18+abs(l.x)*.45),k=h21(mod(o,vec2(22.,997.)));
    float net=smoothstep(.40,.52,rim); vec3 nb=B*l.x*.95+T*(l.y-.1)*.75;
    // gấm trăn: ô trám lớn viền vàng, lưới đen
    vec2 g=vec2(vS.x*2.5,s*.52); g=vec2(g.x+g.y,g.x-g.y)+.07*vec2(vn(vec2(s*1.3,a*2.)),vn(vec2(a*2.+5.,s*1.1))); vec2 gl=abs(fract(g)-.5); float e=.5-max(gl.x,gl.y),id=h21(mod(floor(g),vec2(64.)));
    base=mix(vec3(.022,.036,.016),vec3(.115,.130,.040),.35+.5*k*.6+.25*id); base=mix(base,vec3(.185,.155,.048),smoothstep(.24,.40,e)*.6); base=mix(base,vec3(.60,.38,.07),smoothstep(.17,.11,e)*smoothstep(.02,.06,e)*.9); base=mix(base,vec3(.006,.009,.007),smoothstep(.055,.02,e)*.96); base*=(.72+.56*k)*(1.-.55*net);
    if(bung>0.){ float y=s*1.9,f=abs(fract(y)-.5)*2.,bar=smoothstep(.80,.96,f); vec3 pale=mix(vec3(.42,.30,.13),vec3(.74,.62,.36),vn(vec2(a*2.,s*.8))); base=mix(base,pale*(1.-.6*bar),bung); nb=mix(nb,T*(fract(y)-.5)*.5,bung); }
    N=normalize(n-nb*.62); ao=1.-.35*net*(1.-bung); ro+=.16*k; }
  ao*=mix(.35,1.,smoothstep(-.2,1.2,vW.y)); float sh=shadeOf(vW+n*.05,2.4); vec3 c=shine(base,ro,me,ao,N,V,sh,.28);
  float fr=pow(1.-max(dot(N,V),0.),3.2)*smoothstep(-.35,.6,dot(N,normalize(vec3(-uL.x,.55,-uL.z)))); c+=uRimC*fr*(.25+base*2.2)*.9; c+=vec3(1.6,.18,.04)*uDau*(.25+fr); c+=hat(vW,base,ro,me,N,V,.12);
  c=mix(c*(1.-.35*uDark),vec3(.012,.013,.018),uInk); gl_FragColor=vec4(c,1.); }`;

const quartic = (P, u, out) => { const w = 1 - u, c = [w ** 4, 4 * w ** 3 * u, 6 * w * w * u * u, 4 * w * u ** 3, u ** 4]; out.set(0, 0, 0); P.forEach((p, i) => { out.x += p[0] * c[i]; out.y += p[1] * c[i]; }); return out; };
// Dáng thân trên: năm điểm điều khiển (ra trước, lên cao), cuối cùng là đầu. nhin: đầu cúi bao nhiêu rad
const DANG = {
  ngoc: { p: [[0, -3.4], [0.3, 2.6], [-3.4, 3.6], [-1.7, 7.6], [2.7, 5.2]], nhin: 0.38 },
  nga: { p: [[0, -3.4], [0.2, 2.6], [-4.2, 3.2], [-3.8, 8.6], [0.4, 6.9]], nhin: 0.25 },
  mo: { p: [[0, -3.4], [0.2, 3.4], [2.4, 5.2], [5.6, 3.4], [8.2, 1.15]], nhin: 0.42 },
  phun: { p: [[0, -3.4], [0.2, 2.6], [-2.4, 4.4], [0.4, 7.0], [3.4, 4.4]], nhin: 0.62 },
  guc: { p: [[0, -3.4], [0.4, 2.2], [1.6, 2.6], [3.6, 1.4], [5.4, 0.75]], nhin: 0.05 },
  vot: { p: [[0, -3.4], [0, 1], [0, 4], [0.1, 6.4], [0.3, 8.6]], nhin: -1.35 },
  chim: { p: [[0, -9], [0, -8], [0, -7], [0, -6], [0, -5]], nhin: -1.3 },
};

export function createTran(body, map) {
  const root = new THREE.Group(), geo = tube(LITE ? 96 : 150, LITE ? 12 : 16, LITE ? 40 : 56), mk = () => { const u = lit({ uP: { value: Array.from({ length: N }, () => new THREE.Vector4(0, -9, 0, 1)) }, uN: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 1, 0)) }, uDau: { value: 0 }, uSan: { value: -0.35 } }), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: THAN_V, fragmentShader: THAN_F, side: THREE.DoubleSide })); m.frustumCulled = false; root.add(m); return m; };
  const than = mk(), duoi = mk(); duoi.visible = false; than.onBeforeRender = () => tint(root.userData.x ?? 0, root.userData.z ?? 0);
  // Đầu: hàm dưới xoay quanh khớp dưới tai ngay trong shader, khỏi cần bộ xương
  const jaw = body.bones.indexOf('jaw'), J = body.extra.jaw[0], U = { uHa: { value: 0 }, uKhop: { value: new THREE.Vector3(...J) }, uDau: than.material.uniforms.uDau }, mat = skinMat(map, {}, U);
  mat.vertexShader = mat.vertexShader.replace('void main(){', `attribute vec4 skinIndex; uniform float uHa; uniform vec3 uKhop; void main(){ float ha=abs(skinIndex.x-${jaw}.)<.5?uHa:0.,hc=cos(ha),hs=sin(ha);`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed-=uKhop; transformed.yz=vec2(transformed.y*hc-transformed.z*hs,transformed.y*hs+transformed.z*hc); transformed+=uKhop; objectNormal.yz=vec2(objectNormal.y*hc-objectNormal.z*hs,objectNormal.y*hs+objectNormal.z*hc);');
  mat.fragmentShader = mat.fragmentShader.replace('uniform float uGlow,uTime;', 'uniform float uGlow,uTime,uDau;').replace('c+=hat(', 'c+=vec3(1.6,.18,.04)*uDau*(.25+rim); c+=hat(');
  const dau = new THREE.Mesh(body.geo, mat); dau.matrixAutoUpdate = false; dau.frustumCulled = false; root.add(dau); dau.onBeforeRender = () => tint(root.userData.x ?? 0, root.userData.z ?? 0);
  // Thân uốn trong shader nên bóng đổ phải vẽ bằng đúng shader ấy, không dùng chung tấm đo sâu của người được
  const skins = [than, duoi, dau].map((o) => [o, o.material, new THREE.ShaderMaterial({ uniforms: o.material.uniforms, vertexShader: o.material.vertexShader, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', defines: o.material.defines, colorWrite: false, side: THREE.DoubleSide })]), shade = (root.userData.shade = { half: 9, at: V(), swap: (on) => { for (const [o, a, b] of skins) o.material = on ? b : a; } });
  const co = V().set(0, body.extra.co[0][1], body.extra.co[0][2] - 0.02), P = Array.from({ length: N }, V), a = V(), T = V(), n = V(), last = V(), x = V(), m4 = new THREE.Matrix4(), W = {}, mouth = V(), look = V(); let ha = 0, wob = 0, swing = 0, sink = 0; // sink: chìm xuống dưới sân mấy mét
  // Đặt đường cong vào một ống: khung N đi song song dọc thân cho da khỏi xoắn. up: hướng lưng ở đầu đường
  const put = (m, R, up) => {
    const u = m.material.uniforms; let s = 0; last.copy(up); for (let i = 0; i < N; i++) { T.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); n.copy(last).addScaledVector(T, -last.dot(T)); if (n.lengthSq() < 1e-4) n.set(T.y, -T.x, 0.01); n.normalize(); last.copy(n); u.uP.value[i].set(P[i].x, P[i].y - sink, P[i].z, R(i / (N - 1))); u.uN.value[i].set(n.x, n.y, n.z, s); if (i < N - 1) s += P[i].distanceTo(P[i + 1]); }
  };
  const lerpP = (k) => { let sum = 0; const p = [0, 1, 2, 3, 4].map(() => [0, 0]); let nhin = 0; for (const d in k) { sum += k[d]; } for (const d in k) { const w = k[d] / sum; nhin += DANG[d].nhin * w; DANG[d].p.forEach((q, i) => { p[i][0] += q[0] * w; p[i][1] += q[1] * w; }); } return { p, nhin }; };
  // Đóng phim chiêu cuối: phim đặt root như đặt một người, mặt hướng +z, ở đây uốn thân quanh chỗ ấy. Đứng thì cuộn ngóc đầu, mềm oặt (limp) thì nằm thành hình chữ S dọc trục người
  function mouthAt() { // đặt đầu nối vào cuối ống, mặt quay theo look
    const e = than.material.uniforms.uP.value[N - 1], g = than.material.uniforms.uN.value[N - 1], s = e.w / NECK; n.set(g.x, g.y, g.z); T.copy(look); if (Math.abs(T.y) < 0.95) n.set(0, 1, 0); n.addScaledVector(T, -n.dot(T)).normalize(); x.crossVectors(n, T); m4.makeBasis(x, n, T); dau.matrix.copy(m4).scale(a.set(s, s, s)); dau.matrix.setPosition(0, 0, 0); a.copy(co).applyMatrix4(dau.matrix); dau.matrix.setPosition(e.x - a.x, e.y - a.y, e.z - a.z); dau.matrixWorldNeedsUpdate = true; mouth.set(0, co.y - 0.02, co.z + 0.72).applyMatrix4(dau.matrix);
  }
  const q3 = V(), m5 = new THREE.Matrix4();
  let nho = null; const chot = () => nho && dang(...nho); // phim có khi đổi cỡ sau khi tạo dáng, nên uốn lại lần cuối trước lúc vẽ
  function dang(p, now) {
    nho = [p, now]; root.updateMatrixWorld(true); const k = ss(0, 1, p.limp ?? 0), hurt = p.hurt ?? 0, hit = p.act ? ss(0, 1, (p.act.sw ?? 0) * 2.2) : 0, big = root.scale.y; sink = 0; than.material.uniforms.uSan.value = -1e4; // phim có cảnh dưới nước, trên trời, không có mặt trống để cắt thân
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), w = u * 5.6 + now * 2.2, sd = Math.sin(w) * 0.16 * (1 - 0.5 * u); // đứng: đuôi cuộn một vòng trên đất rồi ngóc lên thành cổ chữ S
      const c = Math.min(1, u / 0.52), th = c * TAU * 1.08, R = 1.02 - 0.34 * c, e = ss(0.50, 1, u), h = ss(0.46, 0.94, u); a.set(Math.sin(th) * R * (1 - e) + sd * e, 0.30 + 2.35 * h + 0.10 * Math.sin(now * 2 + u * 4) * h, -Math.cos(th) * R * (1 - e) + e * (-0.5 * Math.sin(PI * e) + 0.95 * ss(0.72, 1, u) - 1.15 * hurt * h + 1.5 * hit * h));
      a.y -= 0.75 * hit * ss(0.7, 1, u); const v = (u - 0.5) * 3.3; q3.set(0.92 * Math.sin(u * 8.6 + now * 1.3) * (1 - 0.35 * u), 0.95 + v, 0.20 * Math.sin(u * 5 + now * 1.9)); P[i].copy(a).lerp(q3, k).applyMatrix4(root.matrixWorld);
    }
    put(than, (u) => 0.40 * big * (0.18 + 0.82 * ss(0, 0.30, u)) * (1 - 0.16 * ss(0.8, 1, u)), a.set(0, 1, 0)); duoi.visible = false;
    look.copy(P[N - 1]).sub(P[N - 4]).normalize(); a.set(0, -0.12 - 0.5 * hurt * -1, 1).transformDirection(root.matrixWorld); look.lerp(a, 1 - k).normalize(); mouthAt(); m5.copy(root.matrixWorld).invert(); dau.matrix.premultiply(m5); dau.matrixWorldNeedsUpdate = true; U.uHa.value = 0.62 * Math.max(0.25, hurt, hit, 0.5 * k); U.uDau.value = 0.1 * hurt;
    a.copy(P[N >> 1]); root.userData.x = a.x; root.userData.z = a.z; shade.at.set(a.x, 0, a.z); shade.half = 5;
  }
  const vai = { root, name: 'tran', vai: 1, day: 0.3, dang, chot, xong() { nho = null; than.material.uniforms.uSan.value = -0.35; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(1); root.updateMatrixWorld(true); } };
  return {
    root, mouth, vai, than, dau, duoi, mesh: dau, warm: () => [than, dau],
    // b: trùm trong luật, back: phần nhịp còn thiếu, dau: 0 tới 1 đang đau
    update(b, back, dt, now, pain = 0, lo = 0) { sink = lo;
      const A = b.act, t = A ? A.t - back : 0, [fx, fz] = [-Math.sin(b.yaw), -Math.cos(b.yaw)], K = { ngoc: 1 }; let open = 0.12 + 0.05 * Math.sin(now * 2.1), deep = 0; root.userData.x = b.x; root.userData.z = b.z;
      const S0 = stretch(b), S1 = back > 0 && A ? stretch({ ...b, fall: b.fall ? b.fall + 1 : 0, act: { ...A, t: A.t - 1 } }) : S0, k = mix(S0.k, S1.k, back), nga = mix(S0.back, S1.back, back), ring = A?.key === 'siet' && t >= MOVES.siet.sink + A.rise * 0.35;
      if (A?.key === 'mo') { K.mo = k * 4; K.nga = nga * 2 * (1 - k); K.ngoc = (1 - k) * (1 - 0.8 * nga) + 1e-3; open = Math.max(open, nga * 0.9, k > 0.15 && k < 0.98 ? 1.15 : k >= 0.98 ? 0.35 : 0); }
      if (b.fall) { K.guc = 4; K.ngoc = 0.05; open = 0.7; }
      const want = (key, on, r) => { W[key] = mix(W[key] ?? 0, on ? 1 : 0, 1 - Math.exp(-dt * r)); return W[key]; };
      const spit = want('phun', A?.key === 'phun' && !b.fall, 7), down = want('guc', !!b.fall, 9); if (spit > 0.01) { K.phun = spit * 3; if (A?.key === 'phun') open = Math.max(open, A.t > A.wind ? 1.2 : 0.3 + 0.5 * clamp(t / (A.wind || 40))); } if (!b.fall && down > 0.01) K.guc = down * 2;
      if (A?.key === 'lan') { const M = MOVES.lan; if (t < M.sink) { const q = ss(0, 1, t / M.sink); K.chim = q * q * 9; K.vot = 0; } else if (t < (A.land ?? 1e9)) K.chim = 99; else { const q = (t - A.land) / 60; K.chim = 6 * (1 - ss(0, 0.14, q)) ** 2; K.vot = 5 * (1 - ss(0.25, 0.8, q)); open = Math.max(open, 1.2 * (1 - ss(0.3, 0.7, q))); } }
      if (A?.key === 'troi') { const q = t / MOVES.troi.time; K.chim = 8 * (1 - ss(0, 0.45, q)) ** 2; K.vot = 3 * ss(0, 0.3, q) * (1 - ss(0.45, 1, q)); open = Math.max(open, 1.1 * ss(0.35, 0.55, q) * (1 - ss(0.8, 1, q))); }
      if (A?.key === 'siet') { const M = MOVES.siet; if (t < M.sink) K.chim = ss(0, 1, t / M.sink) ** 2 * 9; else K.chim = 99; }
      if (A?.key === 'quat') open = Math.max(open, 0.6);
      wob += dt * (1.2 + 1.5 * spit); const calm = 1 - clamp(k + (b.fall ? 1 : 0)), sway = 0.55 * calm * Math.sin(wob), { p, nhin } = lerpP(K), girth = 1.12;
      if (!ring) {
        for (let i = 0; i < N; i++) { const u = i / (N - 1); quartic(p, u, a); const sd = sway * Math.sin(u * 4.2 + wob * 0.6) * u + pain * 0.25 * Math.sin(now * 60 + u * 9); P[i].set(b.x + fx * a.x - fz * sd, a.y + 0.12 * Math.sin(wob * 1.7 + u * 5) * u * calm, b.z + fz * a.x + fx * sd); }
        put(than, (u) => girth * (0.94 + 0.22 * Math.sin(PI * clamp(u * 1.25)) - 0.14 * ss(0.8, 1, u)), a.set(-fx, 0, -fz)); look.set(fx * Math.cos(nhin), -Math.sin(nhin), fz * Math.cos(nhin)); mouthAt();
      } else { // quây thành vòng: đuôi cắm xuống mặt trống, thân nằm sát sân, đầu ngóc lên nhìn vào trong
        const M = MOVES.siet, R = ringR({ ...A, t }), up = ss(0.35, 1, (t - M.sink) / A.rise), f0 = (A.id % 7) * 0.9, done = t > M.sink + A.rise + A.close;
        for (let i = 0; i < N; i++) { const u = i / (N - 1), f = f0 + u * TAU * 1.03, head = ss(0.90, 1, u), tail = ss(0.08, 0, u), r = R * (1 - 0.0 * head) - 2.1 * head + 0.25 * Math.sin(u * 40 + now * 5) * (1 - head) * 0.6; P[i].set(A.x + Math.cos(f) * r, mix(-2.6, 0.72 + (done ? 0.3 : 2.9) * head - 3 * tail, up), A.z + Math.sin(f) * r); }
        put(than, (u) => 1.05 * (0.35 + 0.65 * ss(0, 0.12, u)), a.set(0, 1, 0)); const e = P[N - 1]; look.set(A.x - e.x, -e.y * 0.55, A.z - e.z).normalize(); if (done) look.y = -0.1; open = done ? 0.6 : 0.5 + 0.4 * Math.sin(now * 9) ** 2; mouthAt(); root.userData.x = A.x; root.userData.z = A.z;
      }
      shade.at.set(root.userData.x, 0, root.userData.z); shade.half = ring ? ringR({ ...A, t }) + 2 : A?.key === 'quat' ? 13 : 8;
      // đuôi quật: bám đúng góc của luật, khúc ngoài trễ lại như roi
      duoi.visible = A?.key === 'quat' && (!!A.turn || A.t > 0); swing = duoi.visible ? swing : 0;
      if (duoi.visible) { const M = MOVES.quat, go = A.t > A.wind && !A.pause && A.turn !== 2, th = A.th - (go ? A.way * (M.speed / A.slow / 60) * back : 0), rise = ss(0.25, 1, t / (A.wind || 48)) * (A.turn === 2 ? 1 - ss(0, 1, t % 60 / 30) * 0 : 1); swing = mix(swing, go ? A.way : 0, 1 - Math.exp(-dt * 8)); for (let i = 0; i < N; i++) { const u = i / (N - 1), r = 1.2 + (M.len - 0.8) * u, f = th - swing * 0.24 * u * u * u + (go ? 0 : 0.05 * Math.sin(now * 6 + u * 7)); P[i].set(b.x + Math.cos(f) * r, mix(-2.2, 0.50 - 2.6 * ss(0.12, 0, u) - 0.28 * u + (go ? 0 : 1.3 * Math.sin(u * 2.6) * (1 - rise * 0.5)), rise), b.z + Math.sin(f) * r); } put(duoi, (u) => mix(0.95, 0.10, u ** 1.3), a.set(0, 1, 0)); }
      ha = mix(ha, open, 1 - Math.exp(-dt * (open > ha ? 22 : 10))); U.uHa.value = ha * 0.62; U.uDau.value = pain * 0.5;
    },
  };
}
