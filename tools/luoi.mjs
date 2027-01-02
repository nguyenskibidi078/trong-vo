// Lưới trong assets/tuong và assets/trum lưu chỗ đứng từng đỉnh kỹ tới một phần ba mươi mili mét, chữ số cuối chỉ là nhiễu mà lại chiếm phần lớn tệp vì nhiễu thì không nén được.
// Lúc gói thì làm tròn còn một phần tư mili mét, toạ độ ảnh còn một phần tám điểm ảnh, rồi nén lại. Cách ghi tệp giữ nguyên nên flesh.js đọc như thường
import { gunzipSync, gzipSync } from 'node:zlib';

const P = 3, N = 1, T = 3; // số bit bỏ đi: vị trí, hướng mặt, toạ độ ảnh
export function gon(buf) {
  const raw = Buffer.from(gunzipSync(buf)), n = raw.readUInt32LE(0), H = JSON.parse(raw.subarray(4, 4 + n)), { v } = H; if (!Number.isInteger(v)) throw new Error('không phải lưới của unpack()'); let at = 4 + n;
  const plane = (bytes, bit, dau) => { const top = 2 ** (8 * bytes), lon = top - (1 << bit); let s = 0, was = 0; for (let i = 0; i < v; i++) {
    let d = 0; for (let b = 0; b < bytes; b++) d |= raw[at + b * v + i] << (8 * b); s = (s + d) % top; let x = dau && s >= top / 2 ? s - top : s; x = Math.round(x / (1 << bit)) * (1 << bit); x = dau ? Math.max(-126, Math.min(126, x)) & (top - 1) : Math.min(lon, x); const e = (x - was + top) % top; was = x; for (let b = 0; b < bytes; b++) raw[at + b * v + i] = (e >> (8 * b)) & 255;
  } at += bytes * v; };
  for (let c = 0; c < 3; c++) plane(2, P); for (let c = 0; c < 2; c++) plane(1, N, true); for (let c = 0; c < 2; c++) plane(2, T); return gzipSync(raw, { level: 9 });
}
