// Góp gạo nuôi Gióng, theo câu ca "bảy nong cơm, ba nong cà": đánh xong một trận được một nong cơm, thắng thì thêm một nong cà. Đủ thì Gióng vươn vai thành tráng sĩ và chọn được
import { store } from './prefs.js';

export const NEED = { com: 7, ca: 3 };
export const feed = (q, won) => ({ com: Math.min(NEED.com, q.com + 1), ca: Math.min(NEED.ca, q.ca + (won ? 1 : 0)) });
export const grown = (q) => q.com >= NEED.com && q.ca >= NEED.ca;
export const share = (q) => (q.com + q.ca) / (NEED.com + NEED.ca); // lớn được mấy phần rồi
export const clean = (raw) => Object.fromEntries(Object.keys(NEED).map((k) => [k, Number.isInteger(raw?.[k]) ? Math.min(NEED[k], Math.max(0, raw[k])) : 0]));

const NAME = 'trong-vo-nuoi-giong', at = globalThis.location, OPEN = /^(localhost|127\.0\.0\.1)$/.test(at?.hostname ?? '') && new URLSearchParams(at.search).has('mo'); // chạy trên máy mình thì thêm ?mo vào địa chỉ để thử Gióng ngay
const PASS = '0904'; // hội Gióng, mồng chín tháng tư. shortcut: số nằm ngay trong mã nên ai đọc mã là biết, muốn kín thật thì phải có máy chủ
let q = clean(store((s) => JSON.parse(s.getItem(NAME))));
const save = () => store((s) => s.setItem(NAME, JSON.stringify(q)));
export const quest = {
  get now() { return q; },
  locked: (id) => id === 'giong' && !OPEN && !grown(q),
  feed(won) { q = feed(q, won); save(); },
  open(code) { if (code.trim() !== PASS) return false; q = { ...NEED }; save(); return true; },
};
