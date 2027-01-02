// Chiêu của bộ Trống Sấm: sét xanh thành sét vàng viền tím, cột đồng thành tháp ba trống, lưỡi rơi từ trời thành chày giã trống, và đòn nào chạm đất cũng dội ra những vành hoa văn trống đồng như nhìn thấy được tiếng trống. set.js vẫn lo chỗ đứng và nhịp
import * as THREE from 'three';
import { C, HEAD, PI, PRE, S, V, clamp, ease, mesh, rnd } from './chung.js';
import { createSet } from './set.js';
import { KITS, TICK } from '../sim/data.js';
import { den, van } from './luc.js';
import { anTron, hang, moc, vong } from './moc.js';

// ---------- Trống đồng có khối thật ----------
// aT: loại (0 tang, 1 mặt, 2 sét vàng, 3 cán), rồi toạ độ hoa văn. Mặt: -1..1; tang: mét quanh, 0..1 dọc
const TANG = [[1, 0], [1.05, -0.03], [1.04, -0.1], [0.96, -0.14], [1.01, -0.24], [0.98, -0.38], [0.74, -0.56], [0.72, -0.76], [0.94, -1]], DOI = [[1, 0], [1.05, -0.03], [1.04, -0.1], [0.96, -0.14], [1.01, -0.24], [0.98, -0.38], [0.8, -0.5], [0.98, -0.62], [1.01, -0.76], [0.96, -0.86], [1.04, -0.9], [1.05, -0.97], [1, -1]];
function khoi() {
  const p = [], t = [], idx = []; let n = 0; const M = new THREE.Matrix4(), v = new THREE.Vector3(), day = (x, y, z, ...q) => { v.set(x, y, z).applyMatrix4(M); p.push(v.x, v.y, v.z); t.push(...q); return n++; };
  const K = { dat: (x = 0, y = 0, z = 0, rz = 0, rx = 0) => { M.makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z); return K; },
    tang(R, H, L = TANG, m = 28) { const b = n; L.forEach(([r, y]) => { for (let i = 0; i <= m; i++) { const a = i / m * 2 * PI; day(S(a) * r * R, y * H, C(a) * r * R, 0, i / m * Math.round(6.28 * R / 0.11), -y); } }); for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < m; i++) { const q = b + j * (m + 1) + i; idx.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } return K; },
    mat(R, y = 0, m = 28, d = 1) { const b = n; day(0, y + 0.02 * d * R, 0, 1, 0, 0); for (let i = 0; i <= m; i++) { const a = i / m * 2 * PI; day(S(a) * R, y, C(a) * R, 1, S(a), C(a)); } for (let i = 1; i <= m; i++) idx.push(b, b + (d > 0 ? i : i + 1), b + (d > 0 ? i + 1 : i)); return K; },
    can(r, y0, y1, k = 3, m = 8) { const b = n; for (const y of [y0, y1]) for (let i = 0; i <= m; i++) { const a = i / m * 2 * PI; day(S(a) * r, y, C(a) * r, k, i / m, y); } for (let i = 0; i < m; i++) { const q = b + i; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } return K; },
    set(P, w) { const b = n, m = P.length - 1; P.forEach(([x, y], i) => { const k = w * (1 - i / m) + 0.004; for (const [u, z] of [[-1, 0], [0, 0.5], [1, 0], [0, -0.5]]) day(x + u * k, y, z * k, 2, i / m, u); }); for (let j = 0; j < m; j++) for (let i = 0; i < 4; i++) { const q = b + j * 4 + i, r = b + j * 4 + (i + 1) % 4; idx.push(q, r, q + 4, r, r + 4, q + 4); } return K; },
    xong() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; } }; return K;
}
const tia1 = (x, y, l, s = 1, w = 0.3) => [[x, y], [x + s * l * 0.16 * (w / 0.3), y + l * 0.42], [x - s * l * 0.10 * (w / 0.3), y + l * 0.54], [x + s * l * 0.05, y + l]];
export const GEO = {
  trong: khoi().tang(1, 1.7).mat(1).xong(), // bán kính 1, mặt ở y = 0
  doi: khoi().tang(1, 1.7, DOI).mat(1).dat(0, -1.7, 0, PI).mat(1).xong(), // hai mặt, gốc ở mặt trên
  cot: khoi().dat(0, 0.98).tang(0.66, 0.98).mat(0.66).dat(0, 1.78).tang(0.52, 0.8).mat(0.52).dat(0, 2.42).tang(0.40, 0.64).mat(0.40).dat().set(tia1(0, 2.4, 1.05), 0.11).set(tia1(0.2, 2.4, 0.5), 0.06).set(tia1(-0.2, 2.4, 0.5, -1), 0.06).xong(),
  chay: khoi().dat(0, 0.2).tang(1, 1.52, DOI).mat(1).dat(0, -1.32, 0, PI).mat(1).dat().can(0.15, 0.2, 4.6).can(0.24, 0.34, 0.5, 0, 12).can(0.22, 1.9, 2.04, 0, 12).can(0.22, 3.4, 3.54, 0, 12).set(tia1(0.55, 0.2, 1.15), 0.14).set(tia1(-0.55, 0.2, 1.15, -1), 0.14).dat(0, 0, 0, 0, 0).xong(),
  bua: khoi().dat(0.8, 0, 0, -PI / 2).tang(0.62, 1.6, DOI, 24).mat(0.62, 0, 24).dat(-0.8, 0, 0, PI / 2).mat(0.62, 0, 24).dat().can(0.07, 0.5, 2.2).xong(),
};
const MAT = `vec3 matT(vec2 q){ float r=length(q),a=atan(q.y,q.x)/6.28318,w=fwidth(r)+.004; vec3 f=abs(fract(a*vec3(14.,40.,22.))-.5)*2.; float s=.17+.30*pow(f.x,1.3),sao=smoothstep(w,-w,r-s),cong=smoothstep(w,-w,r-s-.07)*(1.-sao),n=0.; n=max(n,smoothstep(.012+w,.003,abs(r-.50))); n=max(n,smoothstep(.012+w,.003,abs(r-.545))); n=max(n,smoothstep(.014+w,.003,abs(r-.71))); n=max(n,smoothstep(.014+w,.003,abs(r-.87))); n=max(n,smoothstep(.018+w,.004,abs(r-.965)));
  n=max(n,smoothstep(.028+w,.010,abs(length(vec2(f.z*.5*.285*r/.63,r-.63))-.046))*step(.55,r)*step(r,.70)); n=max(n,smoothstep(w,-w,r-.74-.10*f.y)*step(.71,r)); return vec3(n,sao,cong); }
`;
const TR_V = 'attribute vec3 aT; varying vec3 vW,vN,vT,vP; void main(){ vT=aT; vP=position; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
// uAo 1: bóng vũ khí khổng lồ theo tay, uQ của nó là tan dần. uQ: sao giữa mặt cháy tới đâu, uHit: bao giây sau cú gõ (âm là chưa gõ), uGan 9: trong phim thì đứng gần cũng không mờ
const TR_F = HEAD + MAT + /* glsl */`uniform float uHit,uHot,uGan,uAo; varying vec3 vW,vN,vT,vP; void main(){ float far=distance(vW,cameraPosition); if(tan1(gl_FragCoord.xy)>smoothstep(1.2,3.6,far+uGan)) discard; float n1=fbm3(vP.xy*3.+vP.z*2.3+uSeed),left=uFade-uAo*uQ*1.1-n1*.95; if(left<0.) discard; vec3 N=normalize(vN),V=normalize(cameraPosition-vW),c; if(dot(N,V)<0.) N=-N; float fr=pow(1.-max(dot(N,V),0.),2.6),wv=0.; int k=int(vT.x+.5);
  if(k==2){ float u=abs(vT.z); c=mix(vec3(3.1,2.5,1.25),vec3(2.1,1.05,.24),smoothstep(.2,1.,u))*(.72+.28*h21(vec2(floor(uTime*18.),uSeed)))*(.75+.5*uQ); }
  else { float noi=0.,sao=0.,cong=0.; if(k==1){ vec3 m=matT(vT.yz); noi=m.x; sao=m.y; cong=m.z; float r=length(vT.yz); if(uHit>=0.) wv=exp(-abs(r-uHit*3.2)*9.)*exp(-uHit*2.6); }
    else if(k==0){ float v=vT.z,u=abs(fract(vT.y)-.5)*2.,w=fwidth(v)+.004; for(int i=0;i<6;i++){ float q=i==0?.13:i==1?.20:i==2?.30:i==3?.42:i==4?.80:.90; noi=max(noi,smoothstep(.010+w,.002,abs(v-q))); } noi=max(noi,smoothstep(w,-w,v-.21-.07*u)*step(.20,v)); noi=max(noi,smoothstep(.24,.12,abs(length(vec2(u*.5,(v-.36)/.11))-.34))*step(.30,v)*step(v,.42)); noi=max(noi,smoothstep(w,-w,v-.81-.07*u)*step(.80,v)); { float e=(v-.62-.03*(u-.5))/.016; cong=exp(-e*e); } if(uHit>=0.) wv=exp(-abs(v+.3-uHit*3.2)*7.)*exp(-uHit*2.6); }
    else noi=.35; vec3 b=mix(vec3(.115,.055,.020),vec3(.50,.26,.085),.35+.5*n1); b=mix(b,vec3(.035,.20,.185),smoothstep(.50,.72,n1)*.55*(1.-noi)); b=mix(b,vec3(1.,.72,.32),noi*.9); c=shine(b,.34,.72,.9,N,V,1.,.32); float cu=.35+.65*uQ+.8*wv; c=mix(c,mix(vec3(2.2,1.3,.34),vec3(3.3,2.8,1.7),smoothstep(.45,.0,length(vT.yz)))*(.45+.75*cu),sao); c=mix(c,vec3(.52,.17,1.9)*(.30+1.0*cu),cong*.9); c+=vec3(2.1,1.35,.45)*noi*(wv*1.6+.35*uHot*uHot)+vec3(.55,.18,1.7)*wv*.6; }
  c+=(uFoe>.5?PINK*.9:vec3(.50,.20,1.3)*.55)*fr; c=mix(uFoe>.5?PINK:vec3(2.3,1.5,.5),c,smoothstep(0.,.08,left+step(1.,uFade))); gl_FragColor=vec4(c*(1.-.25*uDark),1.); }`;
export const trongDong = (ten, foe) => { const m = mesh(GEO[ten], TR_V, TR_F, { side: THREE.DoubleSide }, { uHit: { value: -1 }, uHot: { value: 0 }, uGan: { value: 0 }, uAo: { value: 0 } }, 0); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };

// ---------- Tiếng trống nhìn thấy được: vành hoa văn dựng đứng toả ra rồi chìm ----------
const VANH = new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), VA_V = 'varying vec2 vT; varying vec3 vW; void main(){ vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const VA_F = HEAD + /* glsl */`uniform float uN; varying vec2 vT; varying vec3 vW; void main(){ if(length(vW.xz)>30.2) discard; float v=vT.y,x=vT.x*uN,u=abs(fract(x)-.5)*2.,u2=abs(fract(x*3.)-.5)*2.,w=fwidth(v)+.01,k=0.; for(int i=0;i<4;i++){ float q=i==0?.04:i==1?.40:i==2?.66:.86; k=max(k,smoothstep(.022+w,.004,abs(v-q))); } k=max(k,smoothstep(.045+w,.008,abs(v-.06-.30*u))); k=max(k,smoothstep(w,-w,v-.02-.20*u)*.55); k=max(k,smoothstep(.20,.10,abs(length(vec2(u*.5,(v-.53)/.24))-.34))); k=max(k,smoothstep(.55,.35,u2)*step(.70,v)*step(v,.82)*.8);
  float tan=smoothstep(uT*1.15-.15,uT*1.15+.05,vn(vec2(x*1.7,v*4.)+uSeed)),gan=smoothstep(1.2,3.6,distance(vW,cameraPosition)),f=(1.-uT)*tan*uFade*gan*(1.-.45*v); vec3 g=uFoe>.5?vec3(1.7,.50,.95):vec3(2.0,.92,.16),t=uFoe>.5?vec3(.5,.05,.4):vec3(.24,.06,.80); vec3 c=(g*k*(.40+.60*(1.-uT))*(1.15-.55*v)+t*(.22+.50*exp(-v*4.)))*f; gl_FragColor=vec4(c,min(1.,(k*.55+.42)*f)); }`;
const vanhSong = (foe, r) => { const m = mesh(VANH, VA_V, VA_F, PRE, { uN: { value: Math.max(10, Math.round(r * 5)) } }, 4); m.material.uniforms.uFoe.value = foe ? 1 : 0; m.userData.nguyen = true; return m; };

// ---------- Cọc sét vàng đâm lên khỏi sân ----------
const COC = (() => { const g = khoi().set([[0, 0], [2.0, 0.42], [-1.1, 0.54], [0.5, 1]], 1).xong(); return g; })();
const CO_V = 'attribute vec3 aT; varying vec3 vW,vT; varying float vI; void main(){ vT=aT; vI=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71); vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const CO_F = HEAD + 'varying vec3 vW,vT; varying float vI; void main(){ if(vW.y<.02||tan1(gl_FragCoord.xy)>smoothstep(.9,2.8,distance(vW,cameraPosition))) discard; float n=fbm3(vec2(vT.y*6.+vI*40.,vT.z*2.)),left=uFade-n*.9; if(left<0.) discard; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float u=abs(vT.z),fl=.7+.3*h21(vec2(floor(uTime*20.),vI*90.)); vec3 c=shine(vec3(.95,.60,.18),.2,.7,.9,N,V,1.,.4)*.7+mix(vec3(2.6,2.0,.9),vec3(1.5,.62,.12),smoothstep(.1,.9,u))*(.22+1.1*uQ)*fl; c+=vec3(.55,.18,1.6)*pow(1.-max(dot(N,V),0.),2.)*.7; if(uFoe>.5) c=mix(c,PINK,.45); c=mix(uFoe>.5?PINK:vec3(2.,.9,3.),c,smoothstep(0.,.10,left+step(1.,uFade))); gl_FragColor=vec4(c,1.); }';
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), tru = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3(), o3 = new THREE.Vector3(), s3 = new THREE.Vector3();
const buiCoc = (_, n) => { const m = new THREE.InstancedMesh(COC, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: mesh(COC, CO_V, CO_F).material.uniforms, vertexShader: CO_V, fragmentShader: CO_F }), n); m.frustumCulled = false; m.userData.nguyen = true;
  m.dat = (i, x, y, z, dx, dz, r, h) => { q5.setFromAxisAngle(tru, i * 2.4); q4.setFromUnitVectors(tru, d3.set(dx, 1, dz).normalize()).multiply(q5); m.setMatrixAt(i, m4.compose(o3.set(x, y, z), q4, s3.set(r * 1.15, Math.max(0.001, h), r * 1.15))); m.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) m.dat(i, 0, -50, 0, 0, 0, 0.001, 0.001); return m; };

export function createSam(P, A, T) {
  const art0 = T.art(), { temp, set, emit, KIND } = T, { STAR, SPARK, GOLD } = KIND, VANG = [1.9, 1.25, 1.0], sang = (foe, k = 1) => (foe ? [2.3, 0.75, 1.3] : VANG).map((c) => c * k);
  const K = createSet(P, T, { storm: V(0.27, 0.20, 0.36), nut: [1.9, 0.95, 0.30], van: [1.5, 0.75, 1.5], hot: [1.7, 1.15, 1.5], luoi: (foe) => { const m = trongDong('bua', foe); set(m, 'uAo', 1); return m; }, cot: (o = {}) => trongDong('cot', o.foe), riu: (o = {}) => trongDong('chay', o.foe) });
  const AN = anTron(T, A.tron, [[0.17, 0.05, 0.36], [1.7, 1.1, 0.42], [1.6, 0.8, 2.0]]), { an, quang } = AN, sao = (n, at, o = {}) => emit(n, GOLD, { at, speed: [2, 8], life: [0.4, 1], size: [0.06, 0.17], g: 7, ...o });
  // Một tiếng trống: n vành nối nhau toả từ p tới bán kính r
  const nhip = (foe, p, r, { n = 2, h = 1, life = 0.62, delay = 0, cach = 0.11 } = {}) => { if ((p.y ?? 0) > 0.6) return; for (let i = 0; i < n; i++) { const m = vanhSong(foe, r), H = h * (foe ? 0.7 : 1) * (1 - 0.22 * i); m.position.set(p.x, 0.02, p.z); temp(m, life, (_, k) => { const q = r * (0.18 + 0.82 * (1 - (1 - k) ** 2.2)) * (1 - 0.14 * i); m.scale.set(q, H * (0.35 + 0.65 * ease(k / 0.2)) * (1 - 0.55 * k), q); set(m, 'uT', k); }, { delay: delay + cach * i }); } };
  const coc = moc(T, buiCoc, 'coc', (q) => { art0.rubble(2, q, 0.7, { size: [0.05, 0.16] }); sao(3, [q.x, 0.5, q.z], { v: [0, 5, 0], speed: [0, 2] }); });
  // Trống treo trên trời: mỗi nhịp nảy lên một cái, tới giờ thì nện xuống cùng lúc với sét
  const zone = { ...K.zone,
    rod: (q, foe) => { const Z = K.zone.rod(q, foe); Z.g.children[2].visible = false; return Z; }, // đã có tháp trống, bớt cái mặt trống vẽ bằng sét cho đỡ rối
    cloud: (q, foe) => { const Z = K.zone.cloud(q, foe), D = trongDong('doi', foe), w = q.delay / TICK, end = q.life / TICK, B = [0.30, 0.56, 0.76, 0.90], R = q.r * (foe ? 0.55 : 0.92), H = R * 1.25; Z.g.children[0].visible = Z.g.children[2].visible = false; Z.g.add(D); D.rotation.order = 'YXZ'; let b = -1, tb = -9;
      return { ...Z, up: (t) => { Z.up(t); const k = t / w, u = t - w, z = K.cur(q); let i = -1; while (i < 3 && k >= B[i + 1]) i++; if (i > b) { b = i; tb = t; nhip(foe, { x: z.x, z: z.z }, q.r * 0.9, { n: 1, h: 0.4, life: 0.4 }); } const roi = clamp((u + 0.13) / 0.13), y = 4.9 + H * 0.8, go = Math.exp(-(t - tb) * 8), s = R * ease(t / 0.3) * (1 + 0.07 * go); D.scale.set(s, s * 0.735, s); D.position.y = y + (H * 0.97 - y) * roi ** 2 + 0.3 * S((t - tb) * 22) * go - (u > 0 ? 0.25 * Math.exp(-u * 9) * C(u * 40) : 0); D.rotation.set(0.42 * (1 - roi), T.view(), 0);
        set(D, 'uHit', u < 0 ? t - tb : u); set(D, 'uQ', u < 0 ? clamp(k) : Math.exp(-u * 3)); set(D, 'uHot', u < 0 ? 0.3 * go : Math.exp(-u * 3)); set(D, 'uFade', 1 - ease((u - 0.05) / Math.max(0.2, end - w - 0.1))); } }; } };
  const shot = { ...K.shot, bolt: (s, foe) => { const Z = K.shot.bolt(s, foe); let was = null, n = 0; return { ...Z, trail: () => { Z.trail(); const c = T.now().shots.find((q) => q.id === s.id && q.by === s.by) ?? s, v = Math.hypot(c.vx, c.vz) || 1, dx = c.vx / v, dz = c.vz / v; if (was && Math.hypot(c.x - was[0], c.z - was[1]) < 1.9) return; if (was) { const i = n++ % 2 ? 1 : -1; if (n % 2) nhip(foe, c, 1.7, { n: 1, h: 0.55, life: 0.42 }); coc(foe, [{ x: c.x - dx * 0.8 - dz * i * 1.0, z: c.z - dz * 0.8 + dx * i * 1.0, dx: dx * 0.4 - dz * i * 0.6, dz: dz * 0.4 + dx * i * 0.6, h: rnd(1.2, 2), r: 0.13 }], { life: 1 }); } was = [c.x, c.z]; } }; } };
  return { ...K, zone, shot, an, quang, nhip, coc, hang, vong, sao, sang, trong: trongDong, sac: 4, khoi: V(0.40, 0.30, 0.50), bui: V(0.42, 0.33, 0.40), da: V(0.40, 0.27, 0.15), than: 0.35, nut: [1.9, 0.95, 0.30], loe: [2.0, 1.3, 0.9],
    nhuom: 'float L=max(c.r,max(c.g,c.b)); if(c.b>c.r*1.02&&c.b>.04){ c=mix(vec3(.56,.20,1.45)*L*.62,vec3(1.,.70,.26)*L*.78,smoothstep(1.0,2.5,L)); } return c;',
    warm: () => [...K.warm(), trongDong('trong'), vanhSong(false, 2), buiCoc('coc', 1), AN.mau()],
    on(e, m, foe, now, lean, id) {
      const f = m.f[e.by], yaw = f ? f.yaw + PI : 0, dx = S(yaw), dz = C(yaw), p = { x: e.x, y: e.y ?? 0, z: e.z }, thap = p.y < 0.4, at = [e.x, p.y + 0.8, e.z], r0 = K.on(e, m, foe, now, lean, id);
      if (e.t === 'slash') { sao(7, [e.x + dx * 2, e.y + 1.1, e.z + dz * 2], { v: [dx * 6, 1, dz * 6] }); if (e.n === 3 && thap) { const q = { x: e.x + dx * 2.6, z: e.z + dz * 2.6 }; an(foe, q, 2.3, 0.9); nhip(foe, q, 3.2, { h: 0.9 }); coc(foe, hang({ x: e.x + dx * 1.6, z: e.z + dz * 1.6 }, dx, dz, 7, { step: 0.44, side: 0.6, h: 1.4, wob: 0.6 }), { life: 1 }); } return r0; }
      if (e.t === 'hit' && e.dmg > 0 && !e.block) { const big = e.dmg >= 90, mid = e.dmg >= 40; sao(big ? 30 : mid ? 14 : 6, [e.x, e.y, e.z], { v: [0, 3, 0], speed: [2, big ? 11 : 7] }); return r0; }
      if (e.t === 'dash') { sao(8, at); return r0; }
      if (e.t === 'fire') {
        if (e.key === 'z') { const q = { x: e.x + dx * 1.7, z: e.z + dz * 1.7 }; if (thap) { an(foe, q, 3.1, 1.3); nhip(foe, q, 4.4, { n: 3, h: 1.2 }); coc(foe, vong(q, 7, 1.5, 1.7, { nga: 0.8 }), { life: 1.1 }); } sao(20, [q.x, 0.7, q.z], { v: [dx * 5, 6, dz * 5] }); }
        else if (e.key === 'c') { if (thap) { an(foe, p, 2.1, 0.8); nhip(foe, p, 2.8, { n: 2, h: 0.8 }); } const o = new THREE.Group(); let n = 0; temp(o, 1.2, () => { const g = now(); if (n++ < 3 || g.act?.key === 'c') return false; const q = { x: g.x, y: g.y, z: g.z }; if (g.y < 0.4) { an(foe, q, 2.8, 1.1); nhip(foe, q, 3.8, { n: 2, h: 1 }); coc(foe, vong(q, 7, 1.5, 1.5, { nga: 0.9 }), { life: 1 }); } return true; }); }
        else if (e.key === 'v') sao(18, [e.x, e.y + 2.4, e.z], { v: [dx * 4, 5, dz * 4] });
        else if (e.key === 'f') { if (thap) { an(foe, p, 5, 2); nhip(foe, p, 7, { n: 3, h: 1.6, life: 0.85 }); coc(foe, [...vong(p, 8, 1.7, 2.6, { nga: 0.5 }), ...vong(p, 10, 3.2, 1.8, { t: 0.07, lech: 0.3 })], { life: 1.7 }); } sao(50, at, { v: [0, 9, 0], speed: [2, 9] }); }
        return r0;
      }
      if (e.t !== 'land') return r0;
      if (e.kind === 'rod') { an(foe, p, 3.3, 1.6); nhip(foe, p, 5.2, { n: 3, h: 1.3, life: 0.75 }); coc(foe, vong(p, 9, 1.9, 1.9, { nga: 0.8 }), { life: 1.3 }); }
      else if (e.kind === 'zap') { nhip(foe, p, e.r, { n: 3, h: 1.1 }); an(foe, p, e.r * 0.75, 1); }
      else if (e.kind === 'cloud') { an(foe, p, 4.6, 2.2); nhip(foe, p, 7.5, { n: 4, h: 1.7, life: 0.9 }); coc(foe, [...vong(p, 9, 2.2, 2.7, { nga: 0.6 }), ...vong(p, 11, 3.5, 1.8, { t: 0.07, lech: 0.3, nga: 0.9 })], { life: 1.8 }); sao(40, at, { v: [0, 9, 0], speed: [2, 9] }); van(p.x, p.z, 15, sang(foe), 1.3); den(p.x, 1.6, p.z, 12, sang(foe), 0.6); }
      else if (e.kind === 'heaven') { an(foe, p, 7.5, 3); nhip(foe, p, 11, { n: 4, h: 2.3, life: 1.1, cach: 0.14 }); coc(foe, [...vong(p, 9, 2.6, 4, { nga: 0.5, rr: 0.14 }), ...vong(p, 13, 4.3, 2.8, { t: 0.07, lech: 0.3 }), ...vong(p, 15, 6.1, 1.8, { t: 0.14, nga: 0.9 })], { life: 2.3 }); sao(80, at, { v: [0, 12, 0], speed: [3, 12], life: [0.7, 1.6] }); emit(24, SPARK, { at, up: true, speed: [6, 20], life: [0.3, 0.7], size: [0.5, 1.5], g: 6 }); van(p.x, p.z, 19, sang(foe), 1.6); }
      return r0;
    },
  };
}
