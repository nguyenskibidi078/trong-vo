import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';

// end khớp RULES.cut; out là lúc trở lại sân đấu, vụn bắn còn rơi tiếp sau cutscene tính từ mốc này nên end - out phải bằng nhau ở mọi cutscene
export const CUT = { end: 3.4, out: 2.6 };
// Dâng Nước: near cận nạn nhân, hit sóng chạm người, under rơi xuống nước, flee đàn cá tan, jaw hàm mở, slam ngoạm
export const FLOOD = { near: 1.22, hit: 1.58, under: 2, flee: 3.12, jaw: 3.8, slam: 4.15, out: 4.2, end: 5 };
export const ss = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export const lin = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Vụn vàng lá xoay lấp lánh
export const FLAKE = NOISE + /* glsl */`
  uniform float uTime; varying vec4 vR; varying float vA;
  void main(){ vec2 p=gl_PointCoord-.5; float a=vR.x*6.28+uTime*(vR.y-.5)*9.; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; p.y/=.25+.75*abs(cos(uTime*(3.+vR.z*7.)+vR.w*20.));
    float d=max(max(abs(p.x),abs(p.y)),dot(abs(p),vec2(.62+.3*vR.z,.8)))*2.; if(d>.85) discard;
    float fl=pow(abs(sin(uTime*(3.+vR.z*7.)+vR.w*20.)),8.);
    vec3 c=mix(vec3(.75,.36,.07),vec3(1.25,.85,.38),vR.w)+vec3(3.,2.,.9)*fl*step(.35,vR.y);
    if(vR.y<.22) c=vec3(1.05,.96,.78);
    gl_FragColor=vec4(c,smoothstep(0.,.25,vA)); }`;

// Bụi bắn toả từ một điểm, uAge là số giây từ lúc nổ
export function buildBurst(frag) {
  const N = 2600, r = new Float32Array(N * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4));
  const uniforms = shared({ uAge: { value: 0 }, uPx: { value: 1000 } });
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
    vertexShader: NOISE + /* glsl */`
      uniform float uAge,uPx; attribute vec4 aR; varying vec4 vR; varying float vA;
      void main(){ float th=aR.x*6.2832, ph=acos(1.-1.55*aR.y); vec3 d=vec3(sin(ph)*cos(th),cos(ph),sin(ph)*sin(th)); float sp=5.+26.*aR.z*aR.z;
        vec3 p=d*sp*(1.-exp(-3.2*uAge))/3.2*1.9; p.y+=2.2-1.05*uAge*uAge*(.6+aR.w); p.x+=sin(uAge*3.+aR.w*20.)*.35*uAge; p.y=max(p.y,.03);
        vR=aR; vA=smoothstep(3.4,1.6,uAge+aR.w*.8); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min((.03+.11*aR.w*aR.w)*uPx/-mv.z,46.); }`,
    fragmentShader: frag }));
  m.frustumCulled = false; m.visible = false;
  return { m, uniforms };
}

export const strip = (n, seg, extra) => { // n dải mảnh, mỗi dải seg đoạn; position.x là bên trái/phải, position.y chạy dọc dải
  const p = [], r = [], idx = []; for (let i = 0; i < n; i++) { const q = [Math.random(), Math.random(), Math.random(), Math.random()], b = i * (seg + 1) * 2; for (let k = 0; k <= seg; k++) for (const s of [-1, 1]) { p.push(s, k / seg, 0); r.push(...q); } for (let k = 0; k < seg; k++) { const c = b + k * 2; idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...extra })); m.frustumCulled = false; m.visible = false; return m;
};
