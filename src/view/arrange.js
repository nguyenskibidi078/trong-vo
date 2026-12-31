// Sắp lại nút trên điện thoại: kéo để dời, chạm một nút rồi bấm + − để đổi cỡ
import { KITS } from '../sim/data.js';
import { nearest } from './touchaim.js';
import { BUTTONS, PREFS, SIZE, padCss, save } from './prefs.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), NAMES = { atk: 'Đánh thường', q: 'Né', jump: 'Nhảy', block: 'Block', stick: 'Cần gạt' };
// Chỗ đặt tâm nút, tính theo phần của màn hình để thanh địa chỉ hiện ra hay ẩn đi thì nút vẫn đúng chỗ. top: chừa thanh máu
export const place = (px, py, r, w, h, top) => ({ x: clamp(px, r, w - r) / w, y: clamp(py, top + r, h - r) / h });

const sheet = globalThis.document?.head.appendChild(document.createElement('style')); // viết thành luật CSS, vì các nút bị dựng lại ở mỗi trận
export const applyPad = () => { sheet.textContent = padCss(PREFS.pad); };

export function createArrange({ done }) {
  const root = document.documentElement, hud = document.getElementById('hud'), layer = document.createElement('div'); let id = 'thuy', pick = null, held = null;
  layer.id = 'arrange'; layer.innerHTML = '<div class="bar"><output></output><button type="button" data-do="less" aria-label="Nhỏ hơn">−</button><button type="button" data-do="more" aria-label="To hơn">+</button><button type="button" data-do="reset">Về mặc định</button><button type="button" class="go" data-do="done">Xong</button></div>'; hud.before(layer);
  const node = (k) => document.querySelector(k === 'stick' ? '#stick' : `#skills [data-k=${k}]`), top = () => (62 * document.getElementById('stick').offsetWidth) / (112 * (PREFS.pad.stick?.m ?? 1));
  const box = (k) => { const r = node(k).getBoundingClientRect(); return { k, x: r.left + r.width / 2, y: r.top + r.height / 2, r: node(k).offsetWidth / 2 }; }; // offsetWidth: không tính cú co lại của nút đang chọn
  function mark(k) {
    pick = k; for (const b of BUTTONS) { if (b === 'stick') node(b).classList.toggle('on', b === k); else b === k ? node(b).setAttribute('data-on', '1') : node(b).removeAttribute('data-on'); }
    layer.querySelector('output').textContent = k ? `${NAMES[k] ?? KITS[id][k].name} ${Math.round((PREFS.pad[k]?.m ?? 1) * 100)}%` : 'Kéo nút để dời, chạm để chọn'; for (const d of ['less', 'more']) layer.querySelector(`[data-do=${d}]`).disabled = !k;
  }
  function put(k, x, y, m) { const r = (box(k).r * m) / (PREFS.pad[k]?.m ?? 1); PREFS.pad[k] = { ...place(x, y, r, innerWidth, innerHeight, top()), m }; applyPad(); }
  layer.addEventListener('click', (e) => {
    const d = e.target.dataset.do; if (!d) return; if (d === 'done') return done(); if (d === 'reset') { PREFS.pad = {}; applyPad(); } else { const b = box(pick), m = PREFS.pad[pick]?.m ?? 1; put(pick, b.x, b.y, clamp(Math.round((m + (d === 'more' ? 0.1 : -0.1)) * 10) / 10, ...SIZE)); }
    save(); mark(d === 'reset' ? null : pick);
  });
  layer.addEventListener('pointerdown', (e) => { if (held || e.target !== layer) return; e.preventDefault(); const k = nearest(BUTTONS.map(box), e.clientX, e.clientY); mark(k); if (k) { const b = box(k); held = { p: e.pointerId, k, dx: b.x - e.clientX, dy: b.y - e.clientY, x: e.clientX, y: e.clientY, moved: false }; layer.setPointerCapture(e.pointerId); } });
  layer.addEventListener('pointermove', (e) => { if (e.pointerId !== held?.p) return; held.moved ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6; if (held.moved) put(held.k, e.clientX + held.dx, e.clientY + held.dy, PREFS.pad[held.k]?.m ?? 1); }); // chạm để chọn thì tay hay xê dịch vài điểm, đừng dời nút
  const drop = (e) => { if (e.pointerId === held?.p) { held = null; save(); } }; layer.addEventListener('pointerup', drop); layer.addEventListener('pointercancel', drop);
  return {
    get on() { return root.classList.contains('editing'); },
    start(who) { id = who; root.classList.add('editing'); mark(null); },
    stop() { if (!this.on) return; held = null; mark(null); root.classList.remove('editing'); },
  };
}
