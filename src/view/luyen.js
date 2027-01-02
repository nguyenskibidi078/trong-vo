// Hình của phòng huấn luyện: bảng chọn bài, thước nhịp và lời chấm trên đầu màn hình. Luật tập nằm ở src/luyen.js
import { KITS, RULES, TICK } from '../sim/data.js';
import { CHOICES } from '../luyen.js';
import { TOUCH } from './device.js';
import { PREFS, keyName } from './prefs.js';

const NAMES = { nom: 'Hình nộm', hoi: 'Hồi chiêu và nộ', don: 'Đòn đánh tới', nhip: 'Nhịp' }, FOR = { thu: ['nom', 'hoi'], do: ['don', 'nhip'] };
const row = (k, v) => `<div class="row">${Object.entries(CHOICES[k]).map(([id, t]) => `<label><input type="radio" name="t-${k}" value="${id}"${v === id ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const heroes = (who, title, v, face, color, shut, duoi) => `<fieldset class="mat"><legend>${title}: <b>${KITS[v].name}</b></legend><div>${Object.keys(KITS).map((id) => `<label style="--c:${color[id]}"${shut(id) ? ' class="khoa"' : ''}><input type="radio" name="t-${who}" value="${id}" aria-label="${KITS[id].name}${shut(id) ? ', chưa mở khóa' : ''}"${v === id ? ' checked' : ''}${shut(id) ? ' disabled' : ''}><img alt="" src="${face[id] ?? ''}"></label>`).join('')}</div>${duoi}</fieldset>`;
const aoRow = (who, [on, L]) => `<div class="row ao" role="group" aria-label="Trang phục">${L.length > 1 ? L.map(([k, t]) => `<label><input type="radio" name="t-ao${who}" value="${k}"${k === on ? ' checked' : ''}><span>${t}</span></label>`).join('') : ''}</div>`;
const NOTE = (o) => (o.bai === 'do' ? `Perfect là bấm trong ${String(RULES.block.perfect / TICK).replace('.', ',')} giây cuối trước khi đòn chạm. ${o.nhip === 'bat' ? 'Nhịp này không báo trước, phải nhìn đòn mà bấm.' : 'Có hai tiếng gõ báo trước, kim vào vạch vàng thì bấm.'}` : o.nom === 'danh' ? 'Hình nộm đánh ở độ khó đang chọn ngoài màn chính.' : '');

// Nội dung bảng. change(name, value): người chơi vừa đổi một mục
// ao(who): bộ đang mặc và các bộ chọn được của tướng bên ấy
export function sheet(box, { opt, pick, ao, face, color, shut, change }) {
  box.innerHTML = `<div class="tapset"><fieldset class="bai"><legend class="sr">Bài tập</legend>${row('bai', opt.bai)}</fieldset>${heroes('me', 'Tướng của bạn', pick.me, face, color, shut, aoRow('me', ao('me')))}${heroes('foe', 'Hình nộm', pick.foe, face, color, () => false, aoRow('foe', ao('foe')))}<div class="muc">${Object.entries(FOR).map(([bai, ks]) => ks.map((k) => `<fieldset data-bai="${bai}"><legend>${NAMES[k]}</legend>${row(k, opt[k])}</fieldset>`).join('')).join('')}</div><p class="note" role="status"></p></div>`;
  const root = box.firstChild, show = () => { for (const f of root.querySelectorAll('[data-bai]')) f.hidden = f.dataset.bai !== opt.bai; root.lastChild.textContent = NOTE(opt); root.lastChild.hidden = !NOTE(opt); }; show();
  root.onchange = ({ target: t }) => { const k = t.name.slice(2); change(k, t.value); if (KITS[t.value]) { const f = t.closest('fieldset'); f.querySelector('b').textContent = KITS[t.value].name; f.querySelector('.ao').outerHTML = aoRow(k, ao(k)); } show(); };
}

const sec = (n) => (Math.max(1, n) / TICK).toFixed(2).replace('.', ','), A = 0.8, B = 0.3, at = (t) => (100 * (Math.min(B, Math.max(-A, t)) + A)) / (A + B); // thước chạy từ A giây trước lúc đòn chạm tới B giây sau
const SAY = { perfect: () => 'Perfect!', som: (o) => `Sớm ${sec(o.by)} giây`, muon: (o) => `Muộn ${sec(o.by)} giây`, khong: () => 'Chưa bấm Block', don: () => 'Bấm dồn quá', buong: () => 'Buông tay sớm', lung: () => 'Đòn tới từ sau lưng', ban: () => 'Đang dở tay', ne: () => 'Né được' };
const WHY = { don: 'nghỉ tay một nhịp rồi bấm lại', lung: 'quay mặt về phía hình nộm', ban: 'đang ra chiêu hoặc choáng thì không đỡ được', buong: 'giữ tới lúc đòn chạm' };

export function createBar() {
  const box = document.createElement('div'), skip = document.createElement('button'); box.id = 'nhip'; box.hidden = skip.hidden = true;
  box.innerHTML = `<p><b></b><span></span></p><div class="thuoc" aria-hidden="true"><i style="left:${at(-RULES.block.perfect / TICK)}%;width:${at(0) - at(-RULES.block.perfect / TICK)}%"></i><em></em><u></u></div><small></small>`;
  skip.id = 'quaphim'; skip.type = 'button'; skip.textContent = TOUCH ? 'Bỏ qua phim' : 'Phím cách: bỏ qua phim'; document.getElementById('hud').append(box); document.body.append(skip);
  const [b, span] = box.firstChild.children, rule = box.children[1], marks = rule.children[1], pin = rule.children[2], small = box.lastChild, text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const say = (t, more = '', kind = '') => { text(b, t); text(span, more); box.dataset.kind = kind; };
  const score = (S) => text(small, S.n ? `Chuỗi ${S.chuoi}, dài nhất ${S.dai}, perfect ${S.perfect}/${S.n}` : '');
  return {
    skip,
    begin(L) {
      document.getElementById('hud').classList.add('tap'); box.hidden = false; box.dataset.bai = L.opt.bai; marks.textContent = ''; text(small, '');
      if (L.opt.bai === 'do') say(L.opt.nhip === 'bat' ? 'Nhìn đòn mà đỡ' : 'Kim vào vạch vàng thì bấm', TOUCH ? 'nút mặt trống' : keyName(PREFS.keys.block)); else say('Thử chiêu thoải mái', TOUCH ? 'nút tạm dừng để đổi tướng' : 'Esc để đổi tướng');
    },
    end() { document.getElementById('hud').classList.remove('tap'); box.hidden = skip.hidden = true; },
    on(o, L, id) { // id: tướng của hình nộm
      if (o.t === 'dam') { const D = L.dam; say(`${D.dmg} sát thương`, D.n > 1 ? `${D.n} đòn` : ''); text(small, `Cao nhất ${D.top}`); }
      if (o.t === 'phan') say('Phản hụt, mất nửa nộ', 'vừa trúng đòn mới bấm, thử với hình nộm Đánh trả');
      if (o.t !== 'cham') return;
      const name = o.key === 'atk' ? 'Đánh thường' : KITS[id][o.key].name; say(SAY[o.kind](o), WHY[o.kind] ?? (o.block ? `${name}, chỉ giảm ${Math.round(o.block * 100)}%` : name), o.kind); score(L.so);
      if (o.off !== undefined) { const q = document.createElement('s'); q.className = o.kind; q.style.left = `${at(-o.off / TICK)}%`; marks.append(q); if (marks.children.length > 6) marks.firstChild.remove(); }
    },
    // k: phần nhịp đang dở, cho kim chạy mượt
    frame(m, L, k) {
      if (box.dataset.bai !== L.opt.bai) this.begin(L); if (L.opt.bai !== 'do') return;
      const P = L.plan, on = P && L.opt.nhip !== 'bat' && P.lead !== null, t = on ? (m.tick + k - P.at) / TICK : -9; pin.hidden = !(t > -A && t < B); if (!pin.hidden) pin.style.transform = `translateX(${at(t)}%)`;
    },
  };
}
