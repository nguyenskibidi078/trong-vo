// Trang phục: chỉ đổi hình và tiếng, không đổi máu, tầm đánh hay nhịp chiêu. Luật trong src/sim/ không hề biết ai đang mặc gì.
// Cả game gọi tướng bằng mã (thuy, hoa…). Trang phục có mã riêng (thuy-long); chỗ nào vẽ hay phát tiếng thì hỏi mac() xem bên ấy đang mặc mã nào, chưa có đồ riêng thì dùng của bản thường
import { store } from './prefs.js';

// Công tắc rơi đồ. Đang tắt để mọi người chơi thử: hạ trùm không rơi gì, ai cũng mặc được tám bộ Hóa Thần, ba cấp thấp và mọi lời nhắc tỉ lệ đều ẩn.
// Đổi mo thành true là trở lại kiểu rơi từ trùm, không phải sửa chỗ nào khác
export const ROI = { mo: false };
const free = (k) => !ROI.mo && BO[k]?.cap === 4;

// Bốn cấp, cấp trên có luôn mọi thứ của cấp dưới. ti: tỉ lệ rơi, chac: hạ ngần này trùm thì chắc chắn có; phần đấu trùm sẽ dùng hai số này
export const CAP = [null,
  { ten: 'Men Lam', ti: 0.35, chac: 3, quyen: ['Khung tên và ảnh chân dung riêng'] },
  { ten: 'Thổ Cẩm', ti: 0.12, chac: 10, quyen: ['Thông báo hạ gục riêng', 'Vệt chém đổi màu'] },
  { ten: 'Sơn Son Thếp Vàng', ti: 0.05, chac: 25, quyen: ['Nút chiêu và thanh máu riêng', 'Đòn trúng tóe vàng'] },
  { ten: 'Hóa Thần', ti: 0.015, chac: 60, quyen: ['Năm chiêu hiệu ứng riêng', 'Màn ra sân, màn kết liễu và tiếng riêng'] },
];
// Thêm một bộ: khai ở đây, hình người ở heroes.js, hiệu ứng ở kits.js, phần nào không khai thì tự lấy của bản thường
export const BO = {
  'thuy-long': { cua: 'thuy', cap: 4, ten: 'Long Vương', anh: ['dai'], dai: 'tuong/thuy-long-dai.webp', tron: 'fx/rong-tron.webp', ke: 'Vua Thủy Tề khoác giáp vảy rồng, sừng san hô, rồng vàng quấn vai.', ha: 'Long Vương giáng thế' },
  'son-lua': { cua: 'son', cap: 4, ten: 'Hỏa Diệm Sơn', dai: 'tuong/son-lua-dai.webp', tron: 'fx/nham-tron.webp', mau: ['#ff6a1a', '#ffd27a', '#d8430c', '#3d0a04', '#190906'], ke: 'Núi Tản thức giấc: giáp đá núi lửa nứt dung nham, miệng núi phun lửa trên đầu và hai vai.', ha: 'Hỏa Diệm Sơn bừng giấc' },
  'ho-nguyet': { cua: 'ho', cap: 4, ten: 'Trăng Máu', dai: 'tuong/ho-nguyet-dai.webp', tron: 'fx/nguyet-tron.webp', mau: ['#ff3b30', '#ffe9e6', '#b5121b', '#3a0209', '#16060c'], ke: 'Giáp đúc bằng đá mặt trăng, đầu là vầng trăng máu đang nứt, vành trăng lớn dựng sau gáy.', ha: 'Trăng máu đã lên' },
  'hoa-diep': { cua: 'hoa', cap: 4, ten: 'Tranh Đông Hồ', dai: 'tuong/hoa-diep-dai.webp', tron: 'fx/diep-tron.webp', mau: ['#e0281a', '#ffe9b8', '#c8871a', '#12402a', '#0e1a14'], ke: 'Áo giấy điệp in hoa cúc và sóng nước, nón quai thao, đuôi lông gà trống xoè sau lưng, bút chấm đủ ba màu.', ha: 'Gà gáy, tranh sống dậy' },
  'loi-trong': { cua: 'loi', cap: 4, ten: 'Trống Sấm', dai: 'tuong/loi-trong-dai.webp', tron: 'fx/sam-tron.webp', mau: ['#a45cff', '#ffe9b0', '#c98a2e', '#2b1054', '#140a22'], ke: 'Bảy chiếc trống đồng treo thành vành sau lưng, nối nhau bằng sét vàng, lưỡi tầm sét đúc lại thành búa trống hai mặt.', ha: 'Trống Sấm đã nổi' },
  'cao-quy': { cua: 'cao', cap: 4, ten: 'Rùa Vàng', dai: 'tuong/cao-quy-dai.webp', tron: 'fx/quy-tron.webp', mau: ['#4dffc4', '#fff3c4', '#d99a24', '#0a4238', '#0c1d18'], ke: 'Thần Kim Quy hiện thân: mai vàng khe ngọc che kín lưng, mũ đầu rùa giữa quầng phiến mai, nỏ là một con rùa vàng há miệng.', ha: 'Thần Kim Quy hiển linh' },
  'ly-bach': { cua: 'ly', cap: 4, ten: 'Bạch Hồ', dai: 'tuong/ly-bach-dai.webp', tron: 'fx/bach-tron.webp', mau: ['#5fd0ff', '#f4fbff', '#c9303c', '#16306e', '#0b1226'], ke: 'Cáo tuyết chín đuôi: tóc bạc tai cáo, áo lụa trắng nhuộm dần xuống xanh đêm, ngọn đuôi cháy lửa băng, vuốt đúc bằng băng.', ha: 'Chín đuôi phủ tuyết' },
  'giong-nga': { cua: 'giong', cap: 4, ten: 'Tre Ngà', dai: 'tuong/giong-nga-dai.webp', tron: 'fx/nga-tron.webp', mau: ['#7dff5a', '#fff0a8', '#3f9a2c', '#0b3318', '#08170d'], ke: 'Giáp nan tre đằng ngà, măng vàng quanh đầu, đôi cánh lá tre sau vai và cây giáo tre ngà.', ha: 'Tre Ngà vươn tới trời' },
};
// Ba cấp thấp: tướng nào cũng có đủ, dùng chung lưới với bản thường (luoi), chỉ tô lại bằng art/cap.py. Mỗi tướng một hoa văn: [tên, tả, màu chỉ thổ cẩm]
const VAN = {
  thuy: ['Sóng Nước', 'sóng vảy chồng lớp', '#18a6b4'], hoa: ['Cúc Dây', 'hoa cúc dây', '#d5283a'], ho: ['Mây Trăng', 'trăng tròn trong mây cuộn', '#b03bb5'], giong: ['Trúc Xanh', 'thân tre và chùm lá', '#e2452c'],
  son: ['Ba Vì', 'ba ngọn núi chồng', '#4fa33a'], loi: ['Hồi Văn Sấm', 'hồi văn sấm xen tia sét', '#4a63d8'], cao: ['Mai Rùa', 'mai rùa sáu cạnh', '#d8341f'], ly: ['Sen Dây', 'sen dây', '#e23a6e'],
};
const THAP = [null, ['men', '#9cc6ff', (v) => `Gốm men trắng vẽ lam hoa văn ${v}, vải nhuộm chàm.`], ['cam', '#ffc46b', (v) => `Vải dệt tay từng mũi, giáp da chạm bạc hoa văn ${v}.`], ['vang', '#f7c559', (v) => `Gỗ sơn đỏ chạm nổi ${v} rồi dát vàng.`]];
for (const [h, [ten, v, chi]] of Object.entries(VAN)) THAP.forEach((T, i) => { if (T) BO[`${h}-${T[0]}`] = { cua: h, cap: i, luoi: h, ten: `${CAP[i].ten} ${ten}`, mau: i === 2 ? [chi, '#fff4d6', chi, '#1a1420', '#120e16'] : undefined, ke: T[2](v), ha: [, , `Thổ cẩm ${ten}`, `Vàng son ${ten}`][i] }; });
export const goc = (id) => BO[id]?.cua ?? id, capOf = (id) => BO[id]?.cap ?? 0, boCua = (id) => Object.keys(BO).filter((k) => BO[k].cua === id).sort((a, b) => BO[a].cap - BO[b].cap);
// Tệp hình của một bộ: cấp thấp mượn lưới của bản thường, và cả ảnh lồi lõm nếu chưa chạm nổi
export const tep = (id, k) => (BO[id]?.luoi && (k === '.bin' || (k === '-noi.webp' && BO[id].cap < 3)) ? BO[id].luoi : id) + k;

// ---------- Ai đang mặc gì trong trận ----------
const dang = ['', '']; // mã trang phục của từng chỗ trong trận, trống là bản thường. Đấu trùm thì tới bốn chỗ
export const sap = (...L) => { dang.length = 0; dang.push(...L.map((k) => k || '')); };
// id có thể là 'giong+' lúc cưỡi ngựa; bộ nào có dạng ấy thì khai thêm mã kèm dấu cộng
export function mac(by, id) { const d = dang[by], up = id?.endsWith('+') ? '+' : ''; return d && BO[d].cua === (up ? id.slice(0, -1) : id) ? d + up : id; }

// ---------- Tủ đồ của người chơi, lưu trong máy ----------
const NAME = 'trong-vo-trang-phuc', at = globalThis.location, OPEN = /^(localhost|127\.0\.0\.1)$/.test(at?.hostname ?? '') && new URLSearchParams(at.search).has('mo'); // ?mo trên máy mình: có sẵn mọi bộ để thử
export const clean = (raw) => { const co = (Array.isArray(raw?.co) ? raw.co : []).filter((k) => Object.hasOwn(BO, k)), on = {}; for (const [h, k] of Object.entries(raw?.on ?? {})) if ((co.includes(k) || free(k)) && BO[k].cua === h) on[h] = k; const may = {}; for (const [h, k] of Object.entries(raw?.may ?? {})) if (k === '' || (Object.hasOwn(BO, k) && BO[k].cua === h)) may[h] = k; return { co: [...new Set(co)], on, may, cho: [0, 1, 2, 3, 4].map((i) => (i && Number.isInteger(raw?.cho?.[i]) ? Math.min(CAP[i].chac, Math.max(0, raw.cho[i])) : 0)) }; }; // cho: đã hạ trùm mấy lần mà chưa rơi bộ cấp ấy
let q = clean(store((s) => JSON.parse(s.getItem(NAME)))), all = OPEN;
const save = () => store((s) => s.setItem(NAME, JSON.stringify(q)));
export const tu = {
  co: (k) => all || (ROI.mo ? q.co.includes(k) : free(k)),
  on: (id) => (q.on[id] && tu.co(q.on[id]) ? q.on[id] : ''),
  mac(id, k) { if (k && (BO[k]?.cua !== id || !tu.co(k))) return false; if (k) q.on[id] = k; else delete q.on[id]; save(); return true; },
  // Bot mặc gì: undefined là tùy bot, trống là bản thường
  may: (id) => (q.may[id] && !tu.co(q.may[id]) ? undefined : q.may[id]),
  macMay(id, k) { if (k && BO[k]?.cua !== id) return; if (k === undefined) delete q.may[id]; else q.may[id] = k; save(); },
  nhan(k) { if (!Object.hasOwn(BO, k) || q.co.includes(k)) return false; q.co.push(k); save(); return true; }, // hạ trùm rơi đồ thì gọi chỗ này
  cho(c, n) { if (n !== undefined) { q.cho[c] = Math.min(CAP[c].chac, n); save(); } return q.cho[c]; },
  xoa() { q = clean(null); save(); },
  mo() { all = true; }, // bản chơi thử
};
// Mã do máy bên kia gửi sang: chỉ nhận bộ có thật và đúng tướng họ chọn
export const nhanMa = (k, id) => (typeof k === 'string' && Object.hasOwn(BO, k) && BO[k].cua === id ? k : '');
