// Ba cấp trang phục thấp: người của bản thường mặc ảnh da mới, áo choàng đổi theo chất liệu của cấp, vệt chém đổi màu từ cấp 2
import { MOI } from './heroes.js';
import { nhuom } from './nhuom.js';
import { BO } from './trangphuc.js';

const so = (h, k = 1) => [1, 3, 5].map((i) => ((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 * k).toFixed(3)).join();
// Đổi màu mà giữ sáng tối của hình gốc: L là độ sáng
const CHOANG = [null,
  () => 'float L=dot(c,vec3(.30,.50,.20)); return mix(mix(vec3(.010,.030,.14),vec3(.10,.26,.78),smoothstep(0.,.32,L)),vec3(.88,.95,1.02),smoothstep(.22,.75,L))*min(1.,.35+L*6.);',
  (m) => `float L=dot(c,vec3(.30,.50,.20)); return mix(mix(vec3(.020,.014,.030),vec3(${so(m, 0.9)}),smoothstep(.02,.34,L)),vec3(1.,.90,.70),smoothstep(.30,.85,L))*min(1.,.35+L*6.);`,
  () => 'float L=dot(c,vec3(.30,.50,.20)); return mix(mix(vec3(.10,.004,.004),vec3(.62,.030,.014),smoothstep(0.,.26,L)),vec3(1.5,.92,.30),smoothstep(.20,.62,L))*min(1.,.35+L*6.);'];
const VET = [null, null,
  (m) => `float L=dot(c,vec3(.30,.50,.20)); return mix(mix(c,vec3(${so(m, 2.6)})*L*1.5,.85),vec3(1.9,1.75,1.4),smoothstep(1.1,2.4,L));`,
  () => 'float L=dot(c,vec3(.30,.50,.20)); return mix(mix(vec3(1.5,.10,.03)*L*1.6,vec3(2.5,1.35,.30)*L,smoothstep(.10,.75,L)),vec3(2.6,2.1,1.2),smoothstep(1.2,2.6,L));'];
const mau = (id) => BO[id].mau?.[0] ?? '#ffffff';
export const khoacCap = (id) => (body, map) => {
  const B = BO[id], F = MOI[B.cua](body, map), giu = new Set([F.mesh]); F.bo = id; if (F.double) F.double = () => khoacCap(id)(body, map);
  F.torso.traverse((o) => { if (!giu.has(o) && o.material?.isShaderMaterial && o.material.uniforms?.uLift) nhuom(o, { nhuom: CHOANG[B.cap](mau(id)) }, false); }); return F;
};
// Bộ hiệu ứng tí hon: chỉ nhuộm nhát chém thường (effects.js nhìn cờ vet), chiêu thức vẫn của bản thường
export const vetCap = (id) => (T) => { const k = { vet: true, nhuom: VET[BO[id].cap](mau(id)) }; return { ...k, warm: () => ['arc', 'ring'].map((g) => nhuom(T.art().dai(g, BO[id].cua, false), k, false)) }; };
export const COVET = Object.keys(BO).filter((k) => VET[BO[k].cap]);
