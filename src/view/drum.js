import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { SKY, U, WORLD, shared } from './glsl.js';
import { TOUCH } from './device.js';
import { SHADE, L, HAT } from './light.js';
import { LITE } from './prefs.js';
import { RULES } from '../sim/data.js';
import { SAN, VET } from './vet.js';

export const R = RULES.radius;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Hoa văn trống Đông Sơn vẽ vào một ảnh: đỏ = nét nổi, lục = dải son, lam = vết nứt.
function drawPattern(size) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, size, size);
  c.translate(size / 2, size / 2); c.scale(size / 2, size / 2);
  c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  const RAISE = '#f00', BAND = '#0f0', CRACK = '#00f';

  const ring = (r, w = 0.0022, col = RAISE) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); };
  const band = (a, b) => ring((a + b) / 2, b - a, BAND);
  const around = (n, r, fn, off = 0) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(((i + off) / n) * Math.PI * 2); c.translate(0, -r); fn(i); c.restore(); } };
  const poly = (pts, col = RAISE) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const cut = (fn) => { c.globalCompositeOperation = 'multiply'; c.strokeStyle = c.fillStyle = '#0ff'; fn(); c.globalCompositeOperation = 'lighter'; };
  const line = (w, ...pts) => { c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

  const teeth = (a, b, n) => around(n, a, () => { const w = (Math.PI * a) / n * 0.92; poly([[-w, 0], [w, 0], [0, -(b - a)]]); });
  const eyes = (r, s, n) => around(n, r, () => {
    c.strokeStyle = RAISE; c.lineWidth = s * 0.16;
    c.beginPath(); c.arc(0, 0, s * 0.8, 0, 7); c.stroke();
    c.fillStyle = RAISE; c.beginPath(); c.arc(0, 0, s * 0.3, 0, 7); c.fill();
    line(s * 0.13, [s * 0.62, -s * 0.55], [(Math.PI * 2 * r) / n - s * 0.62, s * 0.55]);
  });

  // Chim Lạc bay ngược chiều kim đồng hồ
  const bird = (s) => {
    c.save(); c.scale(-s, -s);
    c.fillStyle = RAISE; c.beginPath();
    c.moveTo(1.02, -0.03); c.lineTo(0.55, 0.07); c.quadraticCurveTo(0.5, 0.17, 0.4, 0.17);
    c.quadraticCurveTo(0.15, 0.36, -0.12, 0.36); c.quadraticCurveTo(0.12, 0.24, 0.27, 0.1);
    c.lineTo(0.1, 0.09); c.lineTo(-0.4, 0.07); c.lineTo(-1.02, 0.28); c.lineTo(-0.95, 0.1); c.lineTo(-1.06, -0.02); c.lineTo(-0.92, -0.08);
    c.lineTo(-0.4, -0.07); c.lineTo(0.1, -0.1); c.quadraticCurveTo(0.35, -0.06, 0.45, 0.0); c.closePath(); c.fill();
    poly([[0.12, 0.13], [-0.1, 0.66], [-0.4, 0.6], [-0.3, 0.11]]);
    poly([[0.1, -0.14], [-0.14, -0.66], [-0.44, -0.6], [-0.3, -0.11]]);
    cut(() => {
      c.beginPath(); c.arc(0.44, 0.09, 0.032, 0, 7); c.fill();
      for (let k = 0; k < 3; k++) { line(0.022, [0.02 - k * 0.09, 0.2], [-0.17 - k * 0.08, 0.6]); line(0.022, [0.0 - k * 0.09, -0.2], [-0.2 - k * 0.08, -0.6]); }
      line(0.02, [-0.5, 0.03], [-1, 0.2]); line(0.02, [-0.5, 0], [-1, 0.06]); line(0.02, [-0.5, -0.03], [-0.94, -0.04]);
    });
    c.restore();
  };
  // Người đội mũ lông chim, cầm giáo
  const dancer = (s, spear) => {
    c.save(); c.scale(s, s); c.strokeStyle = RAISE;
    line(0.09, [-0.16, 0], [-0.05, -0.34], [0.02, -0.4]); line(0.09, [0.2, 0], [0.12, -0.2], [0.05, -0.4]);
    poly([[-0.17, -0.34], [0.2, -0.34], [0.1, -0.68], [-0.06, -0.68]]);
    line(0.065, [0.06, -0.63], [0.26, -0.52], [0.36, -0.7]); line(0.065, [-0.04, -0.63], [-0.24, -0.5], [-0.32, -0.64]);
    c.beginPath(); c.fillStyle = RAISE; c.arc(0.03, -0.77, 0.075, 0, 7); c.fill();
    for (let k = 0; k < 5; k++) line(0.035, [0, -0.82], [-0.3 + k * 0.13, -1.12 - Math.sin(k * 0.8) * 0.12]);
    if (spear) { line(0.03, [0.36, -0.1], [0.36, -1.2]); poly([[0.31, -1.18], [0.41, -1.18], [0.36, -1.36]]); }
    c.restore();
  };

  // Ngôi sao 14 cánh
  const star = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 0.044 : 0.155; star.push([Math.sin(a) * r, -Math.cos(a) * r]); }
  poly(star);
  around(14, 0.068, () => { c.strokeStyle = RAISE; for (let k = 0; k < 4; k++) { const y = -0.018 * k - 0.012, w = 0.004 + 0.0048 * k; line(0.0022, [-w, y - 0.012], [0, y], [w, y - 0.012]); } }, 0.5);
  [0.165, 0.171, 0.196, 0.202].forEach((r) => ring(r)); eyes(0.1835, 0.0095, 48);
  band(0.206, 0.236); teeth(0.208, 0.232, 72);
  [0.24, 0.246].forEach((r) => ring(r));
  around(28, 0.256, (i) => dancer(0.064, i % 2 === 0));
  [0.352, 0.358, 0.392, 0.398].forEach((r) => ring(r)); eyes(0.375, 0.013, 76);
  band(0.402, 0.432); teeth(0.404, 0.428, 120);
  ring(0.436); ring(0.442);
  around(20, 0.497, () => bird(0.066));
  [0.552, 0.558, 0.6, 0.606].forEach((r) => ring(r)); eyes(0.579, 0.016, 96);
  band(0.612, 0.638);
  around(16, 0.722, () => bird(0.128));
  around(16, 0.70, () => { c.strokeStyle = RAISE; line(0.004, [0, -0.05], [0, 0.04]); c.beginPath(); c.fillStyle = RAISE; c.arc(0, 0.048, 0.007, 0, 7); c.fill(); c.beginPath(); c.arc(0, -0.058, 0.007, 0, 7); c.fill(); }, 0.5);
  [0.806, 0.812, 0.856, 0.862].forEach((r) => ring(r)); eyes(0.834, 0.017, 132);
  band(0.868, 0.91); teeth(0.871, 0.905, 200);
  [0.916, 0.922].forEach((r) => ring(r, 0.003));
  around(300, 0.932, () => { c.strokeStyle = RAISE; line(0.0032, [0, 0], [0, -0.032]); });
  ring(0.974, 0.004); ring(0.988, 0.007);

  // Vết nứt toả từ ngôi sao
  c.strokeStyle = CRACK;
  const crackFrom = (x, y, a, len, w) => {
    const pts = [[x, y]];
    for (let d = 0; d < len; d += 0.03) {
      a += (rnd() - 0.5) * 0.75; x += Math.cos(a) * 0.03; y += Math.sin(a) * 0.03; pts.push([x, y]);
      if (w > 0.0025 && rnd() < 0.13) crackFrom(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.5), len * 0.3, w * 0.5);
    }
    c.strokeStyle = CRACK; line(w, ...pts);
  };
  for (let i = 0; i < 6; i++) crackFrom(Math.cos(i * 1.047 + 0.4) * 0.17, Math.sin(i * 1.047 + 0.4) * 0.17, i * 1.047 + 0.4, 0.85, 0.0042);
  return cv;
}

const VERT = /* glsl */`
varying vec3 vW,vN; varying vec2 vP;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vP=position.xz; gl_Position=projectionMatrix*viewMatrix*w; }`;

const FLOOR = (refl) => SAN.dau + /* glsl */`
        void main(){
          vec2 uv=vW.xz/${R}.*.5+.5,t=terr(vW.xz); vec2 e=vec2(1./2048.,0.);
          if(t.x==1.) uv+=(vec2(fbm3(vW.xz*2.6),fbm3(vW.xz*2.6+5.))-.45)*.0026;  // nét tay run
          vec3 pat=texture2D(uPat,uv).rgb;
          float hx=texture2D(uPat,uv+e.xy).r-texture2D(uPat,uv-e.xy).r, hz=texture2D(uPat,uv+e.yx).r-texture2D(uPat,uv-e.yx).r;
          vec3 V=normalize(cameraPosition-vW);
          vec3 N=normalize(vec3(-hx*.55+(vn(vW.xz*1.3)-.5)*.02,1.,-hz*.55+(vn(vW.xz*1.3+9.)-.5)*.02));
          ${SAN.truoc}
          ${refl}
          float sh=uShadeOn>.5?shadeOf(vW,2.6)*mix(1.,feetShadow(vW.xz),.35):feetShadow(vW.xz); vec3 col=surface(t,vW.xz,vW.xz,N,V,pat,refl*(1.-.8*max(nat,ranh)),sh);
          ${SAN.sau}
           for(int i=0;i<2;i++) if(uVan[i].w>0.){ float d=length(vW.xz-uVan[i].xy)-uVan[i].z; float g=d<0.?exp(d*.8):exp(-d*d*9.),ve=smoothstep(.15,.6,pat.r); col=mix(col,uVanC[i]*(ve*1.1+.07),min(1.,uVan[i].w*1.5)*g*(.35+.65*ve)); col+=uVanC[i]*uVan[i].w*exp(-d*d*9.)*.22; } if(uLit[0].w>0.) { vec3 l=hat(vW,t.x==1.?col*.16:col*.8+vec3(.018)+pat.r*.08,.5,.2,N,V,.2); col+=l/(1.+.45*max(l.r,max(l.g,l.b))); }
          gl_FragColor=vec4(airOf(col,t.x,length(cameraPosition-vW))*(1.-.0),1.);
        }`;

export function buildDrum(renderer, scene, mirror, detail = 4096) {
  const tex = new THREE.CanvasTexture(drawPattern(detail));
  tex.anisotropy = Math.min(TOUCH ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
  tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const uPat = U.uPat; uPat.value = tex;

  // Mặt trống. Máy tính phản chiếu thật, tức là vẽ cả cảnh thêm một lần. Cảnh nhẹ chỉ soi bầu trời đã tính sẵn
  const disc = new THREE.CircleGeometry(R, 160), floor = LITE ? new THREE.Mesh(disc, new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: WORLD + SKY + SHADE + HAT + 'uniform vec4 uVan[2]; uniform vec3 uVanC[2]; uniform sampler2D uPat; varying vec3 vW;' + FLOOR('vec3 rd=reflect(-V,normalize(vec3(N.x*.3,1.,N.z*.3))); rd.y=abs(rd.y); vec3 refl=skyOf(terr(rd.xz*42./(rd.y*1.1+.55)).x,rd);') })) : new Reflector(disc, {
    textureWidth: mirror[0], textureHeight: mirror[1], multisample: 0, clipBias: 0.002,
    shader: {
      name: 'MatTrong',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vM; varying vec3 vW;
        void main(){ vM=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: WORLD + SHADE + HAT + 'uniform vec4 uVan[2]; uniform vec3 uVanC[2]; uniform sampler2D tDiffuse,uPat; varying vec4 vM; varying vec3 vW;' + FLOOR('vec2 m=vM.xy/vM.w+N.xz*.06; vec3 refl=texture2D(tDiffuse,m).rgb;'),
    },
  });
  Object.assign(floor.material.uniforms, shared({ uPat, uVetSan: VET, uShade: L.uShade, uShadeM: L.uShadeM, uShadeOn: L.uShadeOn }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const side = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: shared(),
    vertexShader: VERT,
    fragmentShader: WORLD + /* glsl */`
      varying vec3 vW,vN; varying vec2 vP;
      void main(){
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N;
        float top=smoothstep(.8,.95,abs(vN.y));
        vec2 sp=vec2(atan(vW.z,vW.x)*${R}.,vW.y);
        // thân trống: các vành nổi và răng cưa chạy quanh
        float y=-vW.y; float l=0.; l=max(l,smoothstep(.10,.05,abs(fract(y*.55)-.5)*1.8)*step(fract(y*.11),.55));
        float z=abs(fract(sp.x*.55)-.5)*2.; l=max(l,step(z,fract(y*.55))*step(.62,fract(y*.11))*.85);
        vec3 pat=vec3(l,smoothstep(.02,.05,fract(y*.11)-.6),0.);
        vec3 rd=reflect(-V,N); vec3 refl=vec3(.55,.25,.08)*exp(-abs(rd.y-.1)*5.)*.5;
        vec2 p=mix(sp,vP,top);
        gl_FragColor=vec4(surface(terr(vW.xz),vW.xz,p,N,V,pat,refl,1.),1.);
      }`,
  });

  const prof = [[R, 0], [R + 0.9, -0.12], [R + 1.5, -0.9], [R + 1.7, -2.6], [R + 0.6, -5.6], [R - 2.6, -8.4], [R - 4.4, -10.5], [R - 4.9, -17], [R - 3.6, -21.5], [R - 0.8, -25]];
  scene.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 160), side));
}
