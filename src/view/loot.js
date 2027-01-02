// Chạy đúng một lần trên máy mỗi người chơi khi hạ được trùm: quay xem rơi bộ nào, và viết đoạn báo ở bảng cuối trận
import { BO, CAP, ROI, tu } from './trangphuc.js';
import { conLai, quay } from './roi.js';

// m: trận vừa xong, me: chỗ của mình trong m.f. Trả về mã trang phục, hoặc null là không rơi gì
export const loot = (m, me) => (ROI.mo ? quay(m.f[me].id) : null);
export const hen = () => { const L = [1, 2, 3, 4].map((c) => [CAP[c].ten, conLai(c), c]).filter(([, n]) => n); return L.length ? `<div class="hen">${L.map(([t, n, c]) => `<span data-cap="${c}"><b>${n}</b>${t}</span>`).join('')}</div>` : ''; };
export function baoDo(id) {
  if (!ROI.mo) return '';
  const L = hen(); if (id) return `<div class="roi" data-cap="${BO[id].cap}"><b>${BO[id].ten}</b><span>${tu.on(BO[id].cua) === id ? 'Đã mặc' : 'Đã vào tủ trang phục'}</span></div>`;
  return L ? `<div class="roi khong"><span>Lần này chưa rơi trang phục. Chậm nhất bấy nhiêu lần hạ trùm nữa là chắc chắn có:</span>${L}</div>` : '<div class="roi khong"><span>Bạn đã có đủ mọi bộ trang phục.</span></div>';
}
