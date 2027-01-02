// Rơi trang phục khi hạ trùm. Chỉ tính trên máy của từng người, không dính tới luật trận, nên dùng số ngẫu nhiên thường được
import { BO, CAP, tu } from './trangphuc.js';

const TREN = [4, 3, 2, 1]; // xét từ cấp cao xuống
const thieu = (c) => Object.keys(BO).filter((k) => BO[k].cap === c && !tu.co(k));
// Còn nhiều nhất mấy lần hạ trùm nữa thì chắc chắn có một bộ cấp này, kể cả lần sắp đánh. Đủ bộ cấp ấy rồi thì trả về 0
export const conLai = (c) => (thieu(c).length ? Math.max(1, CAP[c].chac - tu.cho(c)) : 0);
// Gọi đúng một lần cho mỗi lần hạ trùm. h: tướng vừa đánh, được ưu tiên một nửa. Trả về mã bộ vừa rơi, hoặc null
export function quay(h, rnd = Math.random) {
  for (const c of TREN) tu.cho(c, tu.cho(c) + 1);
  let c = TREN.find((q) => tu.cho(q) >= CAP[q].chac && thieu(q).length); // tới hạn thì chắc chắn rơi
  if (!c) { let u = rnd(); c = TREN.find((q) => (u -= CAP[q].ti) < 0); while (c && !thieu(c).length) c--; } // trúng cấp đã đủ bộ thì xuống cấp dưới
  if (!c) return null;
  const L = thieu(c), minh = L.filter((k) => BO[k].cua === h), N = minh.length && rnd() < 0.5 ? minh : L, id = N[Math.min(N.length - 1, Math.floor(rnd() * N.length))]; tu.cho(c, 0); tu.nhan(id); return id;
}
