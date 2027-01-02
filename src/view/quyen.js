// Đặc quyền trang phục trên giao diện: khung chân dung, thanh máu, mặt nút, bảng tên và lời báo hạ gục. Hình dáng nằm ở cuối style.css, ở đây chỉ gắn cấp và ảnh
import { KITS } from '../sim/data.js';
import { asset } from './assets.js';
import { BO, capOf, mac } from './trangphuc.js';

const url = (f) => (f && asset(f) ? `url("${new URL(asset(f), document.baseURI).href}")` : '');
const MAU = ['--quang', '--n1', '--n2', '--n3', '--toi']; // màu hắt sáng, ba màu mặt nút chiêu cuối, màu nền tối
// Ảnh chỉ tải khi có người mặc, vì chỉ lúc ấy mới gắn đường dẫn vào
export function khoac(el, id) { const B = BO[id]; el.dataset.cap = capOf(id); el.style.setProperty('--dai', url(B?.dai)); el.style.setProperty('--an', url(B?.tron)); MAU.forEach((k, i) => (B?.mau ? el.style.setProperty(k, B.mau[i]) : el.style.removeProperty(k))); }

let box = null;
// Báo hạ gục, từ cấp 2. Trả về false thì nơi gọi hiện câu báo thường
export function baoHa(m, by, minh, duoi) {
  const id = mac(by, m.f[by].id), B = BO[id]; if (capOf(id) < 2) return false;
  if (!box) { box = document.createElement('div'); box.id = 'baoha'; box.setAttribute('role', 'status'); document.body.append(box); }
  box.innerHTML = '<i></i><b></b><span></span>'; box.children[1].textContent = B.ha; box.children[2].textContent = duoi ?? `${KITS[m.f[by].id].name} hạ gục ${KITS[m.f[1 - by].id].name}`; khoac(box, id); box.className = ''; void box.offsetWidth; box.className = minh ? 'on minh' : 'on dich'; return true;
}
export const thoiBao = () => { if (box) box.className = ''; };
