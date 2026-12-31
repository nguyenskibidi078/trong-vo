// Nội dung bảng Cài đặt. Đổi mục nào thì lưu và áp dụng ngay mục đó
import { TOUCH } from './device.js';
import { ACTIONS, GRAPHICS, LITE, PREFS, SWITCHES, bind, keyName, reset, save, usable } from './prefs.js';

// kit(): nhân vật đang chọn, change(): áp dụng, arrange(): mở phần sắp nút
export function createSettings({ body, kit, change, arrange }) {
  let quit = null, reload = false; // quit: thôi chờ bấm phím
  const hint = () => { const p = body.querySelector('#shint'); p.textContent = (PREFS.scene === 'lite') === LITE ? '' : reload ? 'Đổi cảnh vật cần tải lại, game tự tải lại khi bạn bấm Xong.' : 'Cảnh vật mới có từ lần mở game sau.'; };
  function draw() {
    const pick = ([k, [name, opts]]) => `<fieldset><legend>${name}</legend><div class="row">${Object.entries(opts).map(([v, t]) => `<label><input type="radio" name="${k}" value="${v}"${PREFS[k] === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
    const look = `<h2>Đồ họa</h2>${Object.entries(GRAPHICS).map(pick).join('')}<p class="note wide" id="shint" role="status"></p>${Object.entries(SWITCHES).map(([k, t]) => `<label class="calm wide"><input type="checkbox" name="${k}"${PREFS[k] ? ' checked' : ''}> ${t}</label>`).join('')}`;
    const keys = Object.entries(ACTIONS).map(([k, t]) => `<div class="bind"><span>${t}${kit()[k]?.name ? `<small>${kit()[k].name}</small>` : ''}</span><button type="button" data-act="${k}" aria-label="Đổi phím ${t}">${keyName(PREFS.keys[k])}</button></div>`).join('');
    body.innerHTML = `<div class="setup">${TOUCH ? `<fieldset><legend>Nút chiêu</legend><button type="button" id="sort">Dời và đổi cỡ nút</button></fieldset>${look}` : `${look}<h2>Phím</h2>${keys}<p class="note wide" id="khint" role="status">Bấm vào một ô rồi bấm phím hoặc nút chuột muốn dùng, trừ chuột trái.</p>`}<button type="button" class="wide" id="sreset">Về mặc định</button></div>`; hint();
  }
  function ask(act) {
    quit?.(); const b = body.querySelector(`[data-act=${act}]`), say = body.querySelector('#khint'); b.textContent = '…'; b.classList.add('ask'); say.textContent = `Đang chờ phím mới cho ${ACTIONS[act]}. Bấm Esc để thôi.`;
    const on = (e) => { // bắt trước mọi nơi khác, để Esc và Space không làm việc thường ngày của nó
      const code = e.code ?? `Mouse${e.button}`; if (code === 'Mouse0') return; // chuột trái còn để bấm vào bảng
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (code !== 'Escape') { if (!usable(code)) { say.textContent = 'Phím này đã có việc khác, hãy chọn phím khác.'; return; } PREFS.keys = bind(PREFS.keys, act, code); save(); change(); }
      quit(); draw(); body.querySelector(`[data-act=${act}]`).focus();
    };
    for (const t of ['keydown', 'mousedown']) addEventListener(t, on, true); quit = () => { for (const t of ['keydown', 'mousedown']) removeEventListener(t, on, true); quit = null; };
  }
  return {
    stale: () => (PREFS.scene === 'lite') !== LITE,
    close() { quit?.(); body.onchange = body.onclick = null; },
    open(canReload) {
      reload = canReload; draw();
      body.onchange = ({ target: t }) => { PREFS[t.name] = t.type === 'checkbox' ? t.checked : t.value; save(); change(); hint(); };
      body.onclick = ({ target: t }) => { if (t.dataset.act) ask(t.dataset.act); else if (t.id === 'sort') arrange(); else if (t.id === 'sreset') { quit?.(); reset(); change(); draw(); body.querySelector('#sreset').focus(); } };
    },
  };
}
