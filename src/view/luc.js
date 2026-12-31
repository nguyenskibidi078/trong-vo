// Lực của chiêu tác động lên cả cảnh: đèn chớp hắt lên giáp, đá và mặt trống; sóng ép làm méo không khí; sân tối đi một nhịp cho sét nổi lên
import * as THREE from 'three';
import { OPT, U } from './glsl.js';
import { LITE } from './prefs.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), DEN = [], SONG = [], TOI = [], VAN = [], p = new THREE.Vector3(), MOST = LITE ? 2 : 4;
const alive = (list) => { const t = U.uTime.value; for (let i = list.length - 1; i >= 0; i--) { const q = list[i], k = (t - q.t) / q.life; if (k >= 1 || k < -9) list.splice(i, 1); else q.k = Math.max(0, k); } return list; };
// r: tầm chiếu, hot: màu và độ mạnh, delay: chờ mấy giây mới sáng
export const den = (x, y, z, r, hot, life = 0.3, delay = 0) => { DEN.push({ x, y, z, r, hot, life, t: U.uTime.value + delay }); if (DEN.length > 48) DEN.shift(); };
// r: bán kính cuối của vòng ép, k: độ mạnh
export const song = (x, y, z, r, k = 1, life = 0.36) => { if (OPT.calm) return; const near = SONG.find((q) => U.uTime.value - q.t < 0.12 && Math.hypot(q.x - x, q.z - z) < 2.5); if (near) { if (near.r < r) Object.assign(near, { r, s: Math.max(near.s, k), life }); return; } SONG.push({ x, y, z, r, s: k, life, t: U.uTime.value }); if (SONG.length > 3) SONG.shift(); };
// Sân tối đi k phần rồi sáng lại, chỉ chạm tới nền chứ không chạm tia sét
export const toi = (k, life = 0.5) => { TOI.push({ s: k * (OPT.calm ? 0.5 : 1), life, t: U.uTime.value }); if (TOI.length > 6) TOI.shift(); };
// Nín một nhịp ngay trước cú đánh: gọi mỗi khung hình khi đang nín, thôi gọi là sáng lại ngay
let nin = 0; export const im = (k) => { nin = Math.max(nin, k * (OPT.calm ? 0.4 : 1)); };
// Sóng chạy trên mặt trống, tới đâu hoa văn sáng tới đó
export const van = (x, z, r, hot, life = 0.9) => { VAN.push({ x, z, r, hot, life, t: U.uTime.value }); if (VAN.length > 2) VAN.shift(); };
export const clearLuc = () => { DEN.length = SONG.length = TOI.length = VAN.length = nin = 0; };

// Gọi ngay trước khi vẽ. Trả về phần tối thêm của khung hình này
export function step(cam, post) {
  const t = U.uTime.value, on = alive(DEN).filter((q) => q.t <= t); for (const q of on) { const f = (1 - q.k) ** 1.6; q.w = f * (0.86 + 0.14 * Math.sin(t * 90 + q.x)); }
  on.sort((a, b) => b.w * b.r * (b.hot[0] + b.hot[1] + b.hot[2]) - a.w * a.r * (a.hot[0] + a.hot[1] + a.hot[2])); const calm = OPT.calm ? 0.45 : 1;
  const pick = []; for (const q of on) { if (pick.length >= MOST) break; if (!pick.some((o) => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) < 2.6)) pick.push(q); } // hai đèn sát nhau thì chỉ giữ cái sáng hơn, kẻo cộng dồn cháy trắng cả hình
  for (let i = 0; i < 4; i++) { const q = pick[i]; if (!q) { U.uLit.value[i].w = 0; continue; } U.uLit.value[i].set(q.x, q.y, q.z, q.r); U.uLitC.value[i].set(...q.hot).multiplyScalar(q.w * calm); }
  const list = alive(SONG); post.uSong.value.forEach((v, i) => { v.w = 0; const q = list[i]; if (!q) return; const d = p.set(q.x, q.y, q.z).distanceTo(cam.position); p.project(cam); if (p.z > 1 || d < 1) return; const e = 1 - (1 - q.k) ** 2.6, r = Math.min(1.4, (q.r * (0.12 + 0.88 * e)) / (2 * d * Math.tan((cam.fov * Math.PI) / 360))); v.set(p.x / 2 + 0.5, p.y / 2 + 0.5, r, Math.min(r * 0.12, 0.034 * q.s * Math.min(1, q.k * 5) * (1 - q.k) ** 1.3 * clamp(8 / d, 0.3, 1))); }); // vòng còn nhỏ thì đẩy ít, kẻo phóng to đốm sáng ở tâm thành cục trắng
  const wv = alive(VAN); for (let i = 0; i < 2; i++) { const q = wv[i]; if (!q) { U.uVan.value[i].w = 0; continue; } U.uVan.value[i].set(q.x, q.z, q.r * (1 - (1 - q.k) ** 2.2), (1 - q.k) ** 1.5 * calm); U.uVanC.value[i].set(...q.hot); }
  let dark = nin; nin = 0; for (const q of alive(TOI)) dark = Math.max(dark, q.s * Math.min(1, q.k * 14) * (1 - clamp((q.k - 0.35) / 0.65)) ** 1.3); return dark;
}
