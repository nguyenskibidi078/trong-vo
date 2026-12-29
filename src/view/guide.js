import * as THREE from 'three';
import { RULES } from '../sim/data.js';
import { U } from './glsl.js';

// Vùng báo trên sân khi kéo để ngắm (bản điện thoại). Màu xanh ngọc viền tối để thấy rõ trên mọi thế giới, đỏ là sắp huỷ. Hồng cánh sen vẫn chỉ dành cho đòn của địch
const VERT = 'uniform float uS; varying vec2 vP; void main(){ vP=vec2(position.x,-position.z)*uS; vec4 w=modelMatrix*vec4(position*uS,1.); gl_Position=projectionMatrix*viewMatrix*w; }';
const FRAG = /* glsl */`uniform int uK; uniform float uL,uW,uTime,uOut,uA; varying vec2 vP;
void main(){ float r=length(vP),d,flow=0.; // vP: mét, y là hướng ngắm. d âm là ở trong vùng
  if(uK==0) d=r-uL; else if(uK==1){ d=max(abs(vP.x)-uW,max(.5-vP.y,vP.y-uL)); flow=smoothstep(.62,.9,fract((vP.y-abs(vP.x)*.55)*.35-uTime*1.6)); } else d=max(max(r-uL,.6-r),(uW*r-vP.y)*.87);
  float aa=fwidth(d)+.012, in1=smoothstep(aa,-aa,d), edge=smoothstep(.085+aa,.085-aa,abs(d+.085)), dark=smoothstep(.17+aa,.17-aa,abs(d+.06));
  vec3 col=mix(vec3(.10,.80,.72),vec3(.80,.09,.06),uOut); float fill=in1*(.20+.16*smoothstep(1.2,0.,-d)+.22*flow);
  float al=max(fill,max(edge,dark*.55)); vec3 c=mix(mix(vec3(.004,.02,.022),col,smoothstep(0.,.4,fill+edge)),col*1.12,edge);
  gl_FragColor=vec4(c,al*uA); }`;

export function buildGuide(scene) {
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const quad = () => { const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uK: { value: 0 }, uS: { value: 1 }, uL: { value: 1 }, uW: { value: 1 }, uOut: { value: 0 }, uA: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 3; scene.add(o); return o; };
  const reach = quad(), shape = quad(), tip = quad(), all = [reach, shape, tip];
  const put = (o, k, x, z, L, W, yaw, a, out) => { const v = o.material.uniforms; v.uK.value = k; v.uL.value = L; v.uW.value = W; v.uS.value = Math.max(L, W) + 0.5; v.uA.value = a; v.uOut.value = out ? 1 : 0; o.position.set(x, 0.075, z); o.rotation.y = yaw; o.visible = true; };
  all.forEach((o) => { o.visible = false; });
  return {
    show(g, f) {
      all.forEach((o) => { o.visible = false; }); if (!g) return; const { s, q, out } = g, x = f.x, z = f.z;
      if (q.spot) { let dx = q.x - x, dz = q.z - z; const l = Math.hypot(dx, dz), k = l > s.len ? s.len / l : 1, R = RULES.radius - RULES.body; let px = x + dx * k, pz = z + dz * k; const c = Math.hypot(px, pz); if (c > R) { px *= R / c; pz *= R / c; } put(reach, 0, x, z, s.len, 0, 0, 0.35, out); if (s.kind === 'bar') { const a = l > 0.5 ? [-dz / l, dx / l] : [Math.cos(f.yaw), -Math.sin(f.yaw)], h = s.half + 0.5; return put(shape, 1, px - a[0] * h, pz - a[1] * h, h * 2 - 0.5, Math.max(0.4, s.wide), Math.atan2(-a[0], -a[1]), 1, out); } put(shape, 0, px, pz, s.r, 0, 0, 1, out); return; } // bar: vệt nằm ngang hướng nhìn
      const yaw = Math.atan2(-q.dx, -q.dz); if (s.kind === 'cone') return put(shape, 2, x, z, s.len, s.cos, yaw, 1, out);
      const L = q.len || s.len; put(shape, 1, x, z, Math.max(1, L), Math.max(0.35, s.half), yaw, 1, out); if (s.kind === 'hop') put(tip, 0, x + q.dx * L, z + q.dz * L, 0.8, 0, 0, 1, out);
    },
  };
}
