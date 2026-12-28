import * as THREE from 'three';
import { KITS, RULES, TICK, canUlt, kitOf, tone } from '../sim/data.js';
import { out } from '../sim/skills.js';
import { TOUCH } from './device.js';
import { icon } from './icons.js';
import { PREFS, keyName } from './prefs.js';

const $ = (id) => document.getElementById(id), p = new THREE.Vector3(), q = new THREE.Vector3();
export const COLOR = { thuy: 'var(--thuy)', hoa: 'var(--hoa)', ho: 'var(--ho)', giong: 'var(--giong)', son: 'var(--tan)' };
export const ABOUT = {
  thuy: ['Chúa biển, khống chế tầm trung. Trói địch bằng vòi bạch tuộc rồi gọi cá voi.', 'Vung ba nhát, mỗi nhát phóng ra một con cá kiếm.', 'Vòi bạch tuộc quây quanh xoáy nước, kéo địch vào tâm, quất liên tục rồi siết choáng. Giữ phím để rộng hơn.', 'Cưỡi cá mập húc xuyên qua địch và qua cả đạn.', 'Cắm đao gọi cá voi húc từ dưới mặt trống, cõng địch lên cao rồi đập xuống.', 'Sóng thấp chở theo cả đàn cá mập và cá kiếm. Nhảy qua được.'],
  hoa: ['Vẽ gì sống nấy, nhanh và áp sát. Trồng trúc quanh sân rồi hóa hạc bay tới đánh úp.', 'Bạch hổ và hắc hổ từ hai bên vồ chéo trước mặt.', 'Bầu mực vỡ, trúc đâm lên hất tung địch, để lại vũng mực làm chậm. Tối đa ba khóm.', 'Hóa hạc bay tới khóm trúc gần tâm ngắm rồi chém xoáy. Chưa có trúc thì lướt thẳng.', 'Vẽ rồng cuộn dưới chân địch. Vẽ xong, rồng quấn địch nhấc lên cho ấn son nện xuống.', 'Một nét chém thẳng xuyên sân.'],
  ho: ['Vua nhật thực, chậm mà nặng. Bẻ cong đường đòn, kéo địch lại gần rồi nổ sao.', 'Ném trăng khuyết bay đi rồi quay về tay, cắt hai lần và kéo địch theo.', 'Bốn hành tinh quay quanh lõi đen, hút địch, bẻ cong mọi đòn bay rồi đổ sập.', 'Mở lỗ sâu, chém xuyên qua địch và hiện ra sau lưng.', 'Nâng một ngôi sao trên đầu, cuốn địch quay quanh rồi cho nổ. Khó bị ngắt.', 'Thả một điểm kỳ dị bay thẳng.'],
  giong: ['Tráng sĩ giáp sắt, giáo dài và ngựa sắt. Đầy nộ thì cả người lẫn ngựa bốc cháy, lên yên đánh bằng bó tre.', 'Một nhát đâm dài nhất trong các đòn cận chiến. Trúng đúng mũi giáo thì đau và choáng lâu hơn.', 'Ngựa sắt húc tới chỗ ngắm rồi đứng đợi ở đó. Ấn lần nữa để gọi về, ngựa húc lượt hai và kéo địch về phía bạn.', 'Vừa đi vừa múa giáo quanh người, gạt được đạn và khó bị ngắt. Vòng cuối quét địch văng ra.', 'Phóng giáo ghim địch xuống đất, ngựa sắt phi qua phi lại giày lên người rồi đá văng.', 'Ngựa và giáp bốc cháy, giáo đổi thành bó tre. Thêm máu, chạy nhanh, cả bốn chiêu đều mới. Lửa sắp tàn thì ấn lần nữa để phóng ngựa.'],
  'giong+': ['Khi cưỡi ngựa cháy', 'Quật bó tre ba nhát thật rộng, nhát cuối bổ sập địch. Vừa phi vừa quật được.', 'Ngựa phun lửa, xoay theo tâm ngắm. Địch cháy và chậm lại, cuối luồng bị hất tung. Khó bị ngắt.', 'Ngựa nhảy vồng lên rồi giậm cả bốn vó xuống chỗ ngắm.', 'Nhổ bụi tre đằng ngà quét ngã địch, hất lên trời rồi quật xuống. Bị choáng trước khi quét trúng thì tuột tay.', 'Chỉ dùng được trong ba giây cuối. Thả con ngựa cháy đuổi theo địch, húc trúng là chở lên tận mây rồi rơi xuống như sao băng.'],
  son: ['Thần núi Tản Viên, giữ đất ở tầm trung. Ba sính lễ của vua Hùng đều là vũ khí.', 'Gà chín cựa lao tới bám lấy địch, bổ ba lần. Địch lướt né thì hất được nó ra.', 'Dãy núi đùn lên chạy về chỗ ngắm, chạm địch thì cả ngọn trồi lên hất tung.', 'Phi ngựa chín hồng mao, lượn theo tâm ngắm cho tới khi húc trúng.', 'Voi chín ngà xúc địch lên ngà, chạy một đoạn rồi tung lên cao cho rơi xuống.', 'Núi mọc thành vòng vây quanh chỗ ngắm. Ai kẹt bên trong thì bị nâng lên rồi bị cả ngọn núi đè xuống.'],
};

export function buildHud() {
  const side = [$('p0'), $('p1')], bar = side.map((s) => s.querySelectorAll('.hp i, .hp b')), wins = side.map((s) => s.querySelector('.wins'));
  let slots = {}, form = '', last = false, sayT = 0, comboT = 0, me = 0;
  const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  return {
    show(on) { $('hud').hidden = !on; if (!on) this.edge(0, 0, 0); },
    // Dựng lại ô chiêu: đầu trận, và khi người chơi vừa đổi phím
    skills(id) {
      form = id; last = false;
      $('skills').innerHTML = [...(TOUCH ? ['atk', 'jump'] : []), 'q', ...'zxcvf'].map((k) => `<div data-k="${k}"${k === 'f' ? ' class="ult"' : ''}><b>${icon(id, k)}</b>${TOUCH ? '' : `<kbd>${keyName(PREFS.keys[k === 'q' ? 'dash' : k])}</kbd>`}</div>`).join('');
      slots = Object.fromEntries([...$('skills').children].map((d) => [d.dataset.k, [d, d.firstChild]]));
    },
    begin(m, i, face) {
      me = i;
      [i, 1 - i].forEach((k, s) => { side[s].style.setProperty('--c', COLOR[m.f[k].id]); side[s].querySelector('h2').textContent = KITS[m.f[k].id].name; side[s].querySelector('img').src = face[m.f[k].id]; });
      this.skills(m.f[i].id); $('nums').textContent = ''; $('combo').className = '';
    },
    say(t, sec = 1.1) { text($('say'), t); $('say').className = 'on'; sayT = sec; },
    frame(m, dt) {
      if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = '';
      if (comboT > 0 && (comboT -= dt) <= 0) $('combo').className = '';
      const sec = Math.ceil(m.clock / TICK); text($('clock'), String(sec)); $('clock').classList.toggle('low', sec <= 10);
      [me, 1 - me].forEach((k, s) => { const f = m.f[k]; bar[s].forEach((b) => (b.style.transform = `translateX(${(((f.hp / f.max) - 1) * 100).toFixed(1)}%)`)); const w = '<u class="on"></u>'.repeat(f.wins) + '<u></u>'.repeat(RULES.wins - f.wins); if (wins[s].dataset.w !== String(f.wins)) { wins[s].innerHTML = w; wins[s].dataset.w = f.wins; } });
      const f = m.f[me], K = kitOf(f), burn = f.ride && canUlt(f);
      if (form !== tone(f)) { form = tone(f); for (const k of 'zxcvf') slots[k][1].innerHTML = icon(form, k); } // lên hay xuống ngựa là đổi cả bộ chiêu
      if (burn && !last) this.say(TOUCH ? 'Phóng ngựa!' : `Ấn ${keyName(PREFS.keys.f)} để phóng ngựa`); last = burn;
      for (const k of 'zxcv') { const [d, b] = slots[k], c = f.cd[k]; b.style.setProperty('--k', Math.min(1, c / K[k].cd).toFixed(2)); b.dataset.t = c > 0 ? (c / TICK).toFixed(c < 600 ? 1 : 0) : ''; d.className = c > 0 ? 'off' : ''; if (k === 'x' && !f.ride && out(m, me)) { b.style.setProperty('--k', 0); b.dataset.t = 'Gọi'; d.className = 'call'; } } // ngựa sắt đang ở ngoài sân thì nút X là nút gọi về
      const [qd, qb] = slots.q; qb.dataset.t = f.dashes; qb.style.setProperty('--k', f.dashes ? 0 : f.dashCd / RULES.dash.regen); qd.className = f.dashes ? '' : 'off';
      const [fd, fb] = slots.f; fb.style.setProperty('--r', (f.ride ? f.ride / K.life : f.rage / RULES.rageMax).toFixed(2)); fd.className = `ult${canUlt(f) ? ' full' : ''}`; // đang cưỡi ngựa thì vòng này đếm ngược giờ cháy
    },
    hit(e, m, cam) {
      if (e.dmg <= 0) return; p.set(e.x, e.y + 0.7, e.z).project(cam);
      if (p.z < 1) { const b = document.createElement('b'); b.textContent = Math.round(e.dmg); b.className = (e.dmg >= 90 ? 'big ' : '') + (e.by === me ? '' : 'me'); b.style.transform = `translate(${((p.x + 1) / 2) * innerWidth + (Math.random() - 0.5) * 46}px, ${((1 - p.y) / 2) * innerHeight}px)`; b.onanimationend = () => b.remove(); $('nums').append(b); }
      if (e.by === me && e.n > 1) { $('combo').innerHTML = `${e.n} đòn<small>${Math.round(m.f[1 - me].combo.dmg)} sát thương${e.capped ? ', chạm trần' : ''}</small>`; $('combo').className = 'on'; comboT = 1.3; }
    },
    edge(l, r, b) { const e = $('edges').children; [l, r, b].forEach((v, i) => (e[i].style.opacity = v)); },
    // Mũi tên chỉ địch ngoài khung nhìn, mép màn hình báo đòn đang tới từ chỗ không thấy
    awareness(m, cam) {
      const a = m.f[me], d = m.f[1 - me], A = $('arrow'); p.set(d.x, d.y + 1, d.z); q.copy(p).applyMatrix4(cam.matrixWorldInverse); p.project(cam);
      const off = q.z > 0 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1; A.hidden = !off;
      if (off) { const an = Math.atan2(q.y * 0.35, q.x), rx = innerWidth / 2 - 60, ry = innerHeight / 2 - 90, k = Math.min(rx / Math.max(1e-3, Math.abs(Math.cos(an))), ry / Math.max(1e-3, Math.abs(Math.sin(an)))); A.style.transform = `translate(${innerWidth / 2 + Math.cos(an) * k}px, ${innerHeight / 2 - Math.sin(an) * k}px) rotate(${-an}rad)`; }
      const e = [0, 0, 0];
      const warn = (x, y, z, w) => { q.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); p.set(x, y, z).project(cam); if (q.z < 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) return; const s = Math.abs(q.x) > Math.abs(q.z) * 0.6 ? (q.x < 0 ? 0 : 1) : 2; e[s] = Math.max(e[s], w); };
      for (const s of m.shots) if (s.by !== me && s.kind !== 'lob' && !s.stay) { const dx = a.x - s.x, dz = a.z - s.z, v = Math.hypot(s.vx, s.vz) || 1, t = (dx * s.vx + dz * s.vz) / (v * v), miss = Math.abs(dx * -s.vz + dz * s.vx) / v; if (t > -0.05 && t < 0.9 && miss < s.r + 1.6) warn(s.x, s.y, s.z, 1 - t * 0.6); }
      for (const z of m.zones) if (z.by !== me && z.t < z.delay && Math.hypot(a.x - z.x, a.z - z.z) < z.r + 0.5) warn(z.x, z.y, z.z, 0.9);
      if (d.act && ((d.act.key === 'v' && d.id === 'ho' && Math.hypot(a.x - d.x, a.z - d.z) < KITS.ho.v.r + 1) || (d.act.key === 'f' && (d.ride || !KITS[d.id].ride)))) warn(d.x, d.y + 1, d.z, 0.9);
      this.edge(...e);
    },
  };
}
