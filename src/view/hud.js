import * as THREE from 'three';
import { KITS, RULES, TICK, canUlt, hostile, kitOf, tone } from '../sim/data.js';
import { hole, out, prey } from '../sim/skills.js';
import { createBars } from './thanh-trum.js';
import { TOUCH } from './device.js';
import { icon } from './icons.js';
import { PREFS, keyName } from './prefs.js';
import { khoac } from './quyen.js';
import { mac } from './trangphuc.js';

const $ = (id) => document.getElementById(id), p = new THREE.Vector3(), q = new THREE.Vector3();
export const COLOR = { thuy: 'var(--thuy)', hoa: 'var(--hoa)', ho: 'var(--ho)', giong: 'var(--giong)', son: 'var(--tan)', loi: 'var(--loi)', cao: 'var(--cao)', ly: 'var(--ly)', lac: 'var(--lac)' };
export const ABOUT = {
  thuy: ['Chúa biển, khống chế tầm trung. Trói địch bằng vòi bạch tuộc rồi gọi cá voi.', 'Vung ba nhát, mỗi nhát phóng ra một con cá kiếm.', 'Vòi bạch tuộc quây quanh xoáy nước, kéo địch vào tâm, quất liên tục rồi siết choáng. Giữ phím để rộng hơn.', 'Cưỡi cá mập húc xuyên qua địch và qua cả đạn.', 'Cắm đao gọi cá voi húc từ dưới mặt trống, cõng địch lên cao rồi đập xuống.', 'Sóng thấp chở theo cả đàn cá mập và cá kiếm. Nhảy qua được.'],
  hoa: ['Kẻ đánh lừa. Vẽ ra người giả, hổ và rồng để địch rối mắt rồi mới ra tay.', 'Thả bạch hổ và hắc hổ ra hai bên. Chúng tự chạy vòng theo địch, nép xuống rồi vồ, con sau vồ chậm hơn con trước.', 'Một hình nhân giống hệt bạn chạy về phía tâm ngắm, còn bạn tàng hình và chạy nhanh hơn. Địch đánh vỡ hình nhân thì bị mực bắn mù mắt.', 'Hóa hạc bay trên cao theo phím di chuyển, né được đòn dưới đất. Ấn lần nữa để bổ xuống chỗ ngắm.', 'Vẽ một con rồng bay theo tâm ngắm. Ấn lần nữa để điểm mắt, cả thân rồng nổ tung.', 'Một nét chém ngang qua chỗ ngắm. Đưa tâm ngắm trong lúc gồng thì nét chém đi theo đường đó.'],
  ho: ['Bẻ cong không gian và thời gian. Chậm, nhưng ai tới gần thì khó thoát.', 'Ba vầng trăng quay quanh người, vòng nở rộng ra rồi thu về, cắt hai lượt và lôi địch theo.', 'Há miệng hút địch và nuốt luôn đạn bay tới. Địch bị hút sát vào thì bị nuốt chửng, rồi nhổ ra về phía tâm ngắm. Giữ phím để hút lâu hơn.', 'Dịch chuyển tới chỗ ngắm, để lại một cái cửa ở chỗ cũ. Ấn lần nữa để quay về, cả hai cửa cùng sập và hút địch vào.', 'Che mặt trời ba giây. Địch đứng trong vùng tối thì chạy, đánh và bắn đều chậm một nửa, hết giờ vùng tối nổ tung.', 'Thả một hố đen lững thững đuổi theo địch, càng lúc càng to và hút địch lại gần.'],
  giong: ['Tráng sĩ giáp sắt, giáo dài và ngựa sắt. Đầy nộ thì cả người lẫn ngựa bốc cháy, lên yên đánh bằng bó tre.', 'Một nhát đâm dài nhất trong các đòn cận chiến. Trúng đúng mũi giáo thì đau và choáng lâu hơn.', 'Ngựa sắt húc tới chỗ ngắm rồi đứng đợi ở đó. Ấn lần nữa để gọi về, ngựa húc lượt hai và kéo địch về phía bạn.', 'Vừa đi vừa múa giáo quanh người, gạt được đạn và khó bị ngắt. Vòng cuối quét địch văng ra.', 'Phóng giáo ghim địch xuống đất, ngựa sắt phi qua phi lại giày lên người rồi đá văng.', 'Ngựa và giáp bốc cháy, giáo đổi thành bó tre. Thêm máu, chạy nhanh, cả bốn chiêu đều mới. Lửa sắp tàn thì ấn lần nữa để phóng ngựa.'],
  'giong+': ['Khi cưỡi ngựa cháy', 'Quật bó tre ba nhát thật rộng, nhát cuối bổ sập địch. Vừa phi vừa quật được.', 'Ngựa phun lửa, xoay theo tâm ngắm. Địch cháy và chậm lại, cuối luồng bị hất tung. Khó bị ngắt.', 'Ngựa nhảy vồng lên rồi giậm cả bốn vó xuống chỗ ngắm.', 'Nhổ bụi tre đằng ngà quét ngã địch, hất lên trời rồi quật xuống. Bị choáng trước khi quét trúng thì tuột tay.', 'Chỉ dùng được trong ba giây cuối. Thả con ngựa cháy đuổi theo địch, húc trúng là chở lên tận mây rồi rơi xuống như sao băng.'],
  son: ['Thần núi Tản Viên, tự dựng địa hình để đánh. Vách núi chặn đường địch và làm chỗ cho gà bật, cho ngựa húc.', 'Gà chín cựa bay thẳng. Chạm vách núi hay vành trống thì bật lại về phía địch, mỗi lần bật thêm đau.', 'Dựng một vách núi chắn ngang chỗ ngắm, chặn người và đạn của địch, còn bạn đi xuyên qua được. Tối đa hai vách.', 'Phi ngựa húc rồi ủi địch đi theo. Đập được địch vào vách núi hay vành trống thì đau gấp ba.', 'Voi chín ngà giậm ba cú, mỗi cú một vòng chấn động chạy khắp sân, nhảy qua được. Cú thứ ba làm vách núi nổ theo.', 'Vòng núi mọc quanh chỗ ngắm rồi khép dần. Lướt né ra kịp thì thoát, còn ở trong thì bị cả ngọn núi đè xuống.'],
  ly: ['Tướng cáo chín đuôi, nhanh mà ít máu. Đánh từ sau lưng thì đau hơn.', 'Lướt xuyên qua địch mà cào. Cào trúng thì được lướt tiếp ngay, tối đa ba lần, lần sau đau hơn lần trước.', 'Thả đốm lửa hồ bay lượn theo địch. Trúng thì địch ngơ ngẩn, tự bước lại gần bạn.', 'Lướt xuyên qua địch, giật hồn họ ra đứng sau lưng. Đánh trúng hồn thì người cũng đau. Địch chạm lại vào hồn thì nhập về.', 'Chín đuôi quật liên hồi quanh người, đuôi cuối quấn địch quăng ra sau lưng bạn.', 'Đòn phản. Đầy nộ mà vừa bị đánh trúng thì bấm ngay trong nửa giây: địch chỉ đánh trúng ảo ảnh, bạn lấy lại máu rồi cả bầy hồ ly nhào vào cào. Bấm lúc không bị đánh là hụt, mất nửa nộ.'],
  cao: ['Tướng nỏ thần, đánh thường cũng bắn tên. Đứng xa thì tên đủ lực, bị áp sát thì yếu.', 'Giữ nút là xả tên liên tiếp, càng bắn càng nhanh, vừa bắn vừa đi chậm được. Phát chót nặng nhất và đẩy địch ra xa.', 'Dựng một tháp nỏ ở chỗ ngắm, tháp tự xoay theo địch mà bắn. Mỗi lúc một tháp. Địch đập vỡ được, vòng dưới chân là máu của tháp.', 'Bắn một phát rồi đạp nỏ bật lùi ra xa. Dùng khi bị áp sát.', 'Bắn cả bó tên lên trời, tên trút xuống một vùng rồi phát cuối dội mạnh. Dùng để ép địch chạy.', 'Thành Cổ Loa xoáy ốc dựng lên quanh chân, rồi xoay theo địch. Một phát hóa vạn mũi tên, phải lướt đúng lúc thành đứng lại mới thoát.'],
  lac: ['Kiếm khách giữ rồng. Đánh trúng đều tay thì hình xăm rồng sáng dần, đủ năm khúc thì rồng bò xuống lưỡi kiếm: chém xa hơn và đau hơn. Áp sát thì mạnh, bị giữ xa thì yếu.', 'Ba nhát chặt đầu, thân, đuôi, mỗi nhát rạch một đường nứt đỏ. Nhát thứ ba xong thì cả ba đường cùng phụt lửa.', 'Ném khối sắt nung. Trúng thì sắt kẹt trong người địch, đỏ dần rồi nổ từ trong ra, hất tung lên. Trượt thì sắt nằm lại dưới sân rồi nổ.', 'Cả người hóa thành rồng lao tới. Chạm địch thì quấn quanh người họ rồi hiện lại sau lưng chém một nhát.', 'Giữ nút để chém liên tục về phía trước, càng lúc càng nhanh, vừa chém vừa bước. Buông ra thì mọi vết chém dồn thành một con rồng chạy hết sân rồi nổ ở vành trống. Chém càng nhiều rồng càng nặng.', 'Hóa thành vệt kiếm đỏ lao thẳng. Xuyên trúng địch thì ba yêu quái Ngư Tinh, Hồ Tinh, Mộc Tinh hiện lên, bốn nhát chém rồi tất cả cùng nổ.'],
  loi: ['Thần sét, chậm mà đau. Đòn nào trúng cũng để lại một ấn sét trên người địch, tối đa năm ấn.', 'Bổ búa xuống sân, tia sét chạy ngoằn ngoèo dưới đất đi tìm địch. Nhảy qua được.', 'Cắm cột đồng xuống chỗ ngắm. Tia sét nào đánh gần cột thì cột giật lan ra khắp xung quanh.', 'Hóa thành tia chớp xuyên qua địch và qua cả đạn. Chạm cột đồng thì bật thêm lần nữa về phía địch.', 'Mây đen bám theo địch rồi giáng sét. Địch mang càng nhiều ấn thì càng đau, giáng xong là hết ấn.', 'Bay lên mây rồi ném lưỡi tầm sét khổng lồ xuống. Vòng sét đuổi sát địch, chạy không thoát, phải lướt đúng lúc nó đứng lại.'],
};

// Chiêu đang dở mà ấn lần nữa thì làm việc khác: nút hiện chữ của việc đó
const again = (m, f, k) => { const a = f.act; if (f.id === 'ho' && k === 'c') return !a && hole(m, m.f.indexOf(f)) ? 'Về' : ''; if (f.id !== 'hoa' || a?.key !== k) return ''; return k === 'c' && !a.to && a.t > 12 ? 'Bổ' : k === 'v' && a.ride && a.t > KITS.hoa.v.wind + 12 ? 'Điểm' : ''; };

export function buildHud() {
  const side = [$('p0'), $('p1')], bar = side.map((s) => s.querySelectorAll('.hp i, .hp b')), wins = side.map((s) => s.querySelector('.wins'));
  const trum = createBars(COLOR); let slots = {}, form = '', last = false, sayT = 0, comboT = 0, me = 0;
  const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  return {
    show(on) { $('hud').hidden = !on; if (!on) this.edge(0, 0, 0); },
    // Dựng lại ô chiêu: đầu trận, và khi người chơi vừa đổi phím
    skills(id) {
      form = id; last = false;
      $('skills').innerHTML = [...(TOUCH ? ['atk', 'jump'] : []), 'q', 'block', ...'zxcvf'].map((k) => `<div data-k="${k}"${k === 'f' ? ' class="ult"' : ''}><b>${icon(id, k)}</b>${TOUCH ? '' : `<kbd>${keyName(PREFS.keys[k === 'q' ? 'dash' : k])}</kbd>`}</div>`).join('');
      slots = Object.fromEntries([...$('skills').children].map((d) => [d.dataset.k, [d, d.firstChild]]));
    },
    begin(m, i, face) {
      me = i; trum.begin(m, i, face); this.skills(m.f[i].id); $('nums').textContent = ''; $('combo').className = ''; khoac($('skills'), mac(i, m.f[i].id));
      (m.big === undefined ? [i, 1 - i] : [i]).forEach((k, s) => { side[s].style.setProperty('--c', COLOR[m.f[k].id]); side[s].querySelector('h2').textContent = KITS[m.f[k].id].name; side[s].querySelector('img').src = face[mac(k, m.f[k].id)] ?? face[m.f[k].id]; khoac(side[s], mac(k, m.f[k].id)); });
    },
    say(t, sec = 1.1) { text($('say'), t); $('say').className = 'on'; sayT = sec; },
    frame(m, dt) {
      if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = '';
      if (comboT > 0 && (comboT -= dt) <= 0) $('combo').className = '';
      if (m.big !== undefined) trum.frame(m, me, bar, $('clock')); else { const sec = Math.ceil(m.clock / TICK); text($('clock'), String(sec)); $('clock').classList.toggle('low', sec <= 10); }
      (m.big === undefined ? [me, 1 - me] : []).forEach((k, s) => { const f = m.f[k]; bar[s].forEach((b) => (b.style.transform = `translateX(${(((f.hp / f.max) - 1) * 100).toFixed(1)}%)`)); const w = '<u class="on"></u>'.repeat(f.wins) + '<u></u>'.repeat(RULES.wins - f.wins); if (wins[s].dataset.w !== String(f.wins)) { wins[s].innerHTML = w; wins[s].dataset.w = f.wins; } });
      const f = m.f[me], K = kitOf(f), trap = K.f.window && f.rage >= RULES.rageMax, burn = trap || (f.ride && canUlt(f));
      if (form !== tone(f)) { form = tone(f); for (const k of 'zxcvf') slots[k][1].innerHTML = icon(form, k); } // lên hay xuống ngựa là đổi cả bộ chiêu
      if (burn && !last) this.say(trap ? (TOUCH ? 'Trúng đòn thì chạm chiêu cuối!' : `Trúng đòn thì ấn ${keyName(PREFS.keys.f)}!`) : TOUCH ? 'Phóng ngựa!' : `Ấn ${keyName(PREFS.keys.f)} để phóng ngựa`); last = burn;
      for (const k of 'zxcv') { const [d, b] = slots[k], c = f.cd[k]; b.style.setProperty('--k', Math.min(1, c / K[k].cd).toFixed(2)); b.dataset.t = c > 0 ? (c / TICK).toFixed(c < 600 ? 1 : 0) : ''; d.className = c > 0 ? 'off' : ''; if (k === 'x' && !f.ride && out(m, me)) { b.style.setProperty('--k', 0); b.dataset.t = 'Gọi'; d.className = 'call'; } const re = again(m, f, k); if (re) { b.style.setProperty('--k', 0); b.dataset.t = re; d.className = 'call'; } } // ngựa sắt đang ở ngoài sân thì nút X là nút gọi về
      const [qd, qb] = slots.q; qb.dataset.t = f.dashes; qb.style.setProperty('--k', f.dashes ? 0 : f.dashCd / RULES.dash.regen); qd.className = f.dashes ? '' : 'off';
      const [bd, bb] = slots.block; bb.style.setProperty('--k', (f.grip / RULES.block.fade).toFixed(2)); bd.className = f.guard ? 'up' : ''; // vòng đỏ đầy dần: tay càng mỏi thì đỡ càng ít
      const [fd, fb] = slots.f; fb.style.setProperty('--r', (f.ride ? f.ride / K.life : f.rage / RULES.rageMax).toFixed(2)); fd.className = `ult${canUlt(f) ? ' full' : ''}`; // đòn phản của Hồ Ly Tinh cũng sáng suốt lúc đủ nộ: chỉ sáng lúc phản được thì cứ thấy sáng là bấm, không hụt bao giờ
      // đang cưỡi ngựa thì vòng này đếm ngược giờ cháy
    },
    hit(e, m, cam) {
      if (e.dmg <= 0 || (m.big !== undefined && e.by !== me && e.to !== me)) return; p.set(e.x, e.y + 0.7, e.z).project(cam);
      if (p.z < 1) { const b = document.createElement('b'); b.textContent = Math.round(e.dmg); b.className = (e.block ? 'do ' : e.dmg >= 90 || e.crit ? 'big ' : '') + (e.by === me ? '' : 'me'); b.style.transform = `translate(${((p.x + 1) / 2) * innerWidth + (Math.random() - 0.5) * 46}px, ${((1 - p.y) / 2) * innerHeight}px)`; b.onanimationend = () => b.remove(); $('nums').append(b); }
      if (e.by === me && e.n > 1) { $('combo').innerHTML = `${e.n} đòn<small>${Math.round(m.f[m.big ?? 1 - me].combo.dmg)} sát thương${e.capped ? ', chạm trần' : ''}</small>`; $('combo').className = 'on'; comboT = 1.3; }
    },
    perfect(e, cam) { p.set(e.x, e.y + 1.1, e.z).project(cam); if (p.z > 1) return; const b = document.createElement('b'); b.textContent = 'Perfect!'; b.className = 'pf'; b.style.transform = `translate(${((p.x + 1) / 2) * innerWidth - 60}px, ${((1 - p.y) / 2) * innerHeight}px)`; b.onanimationend = () => b.remove(); $('nums').append(b); },
    edge(l, r, b) { const e = $('edges').children; [l, r, b].forEach((v, i) => (e[i].style.opacity = v)); },
    // Mũi tên chỉ địch ngoài khung nhìn, mép màn hình báo đòn đang tới từ chỗ không thấy
    awareness(m, cam) {
      const a = m.f[me], d = m.f[m.big ?? 1 - me], seen = m.big === undefined ? prey(m, 1 - me) : d, A = $('arrow'); p.set(seen.x, seen.y + 1, seen.z); q.copy(p).applyMatrix4(cam.matrixWorldInverse); p.project(cam);
      const off = q.z > 0 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1; A.hidden = !off;
      if (off) { const an = Math.atan2(q.y * 0.35, q.x), rx = innerWidth / 2 - 60, ry = innerHeight / 2 - 90, k = Math.min(rx / Math.max(1e-3, Math.abs(Math.cos(an))), ry / Math.max(1e-3, Math.abs(Math.sin(an)))); A.style.transform = `translate(${innerWidth / 2 + Math.cos(an) * k}px, ${innerHeight / 2 - Math.sin(an) * k}px) rotate(${-an}rad)`; }
      const e = [0, 0, 0];
      const warn = (x, y, z, w) => { q.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); p.set(x, y, z).project(cam); if (q.z < 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) return; const s = Math.abs(q.x) > Math.abs(q.z) * 0.6 ? (q.x < 0 ? 0 : 1) : 2; e[s] = Math.max(e[s], w); };
      for (const s of m.shots) if (hostile(m, s.by, me) && !s.stay) { const dx = a.x - s.x, dz = a.z - s.z, v = Math.hypot(s.vx, s.vz) || 1, t = (dx * s.vx + dz * s.vz) / (v * v), miss = Math.abs(dx * -s.vz + dz * s.vx) / v; if (t > -0.05 && t < 0.9 && miss < s.r + 1.6) warn(s.x, s.y, s.z, 1 - t * 0.6); }
      for (const z of m.zones) if (hostile(m, z.by, me) && z.t < z.delay && Math.hypot(a.x - z.x, a.z - z.z) < z.r + 0.5) warn(z.x, z.y, z.z, 0.9);
      if (m.big !== undefined) trum.warn(m, a, warn); else if (d.act && ((d.act.key === 'v' && d.id === 'ho' && Math.hypot(a.x - d.x, a.z - d.z) < KITS.ho.v.r + 1) || (d.act.key === 'f' && (d.ride || !KITS[d.id].ride)))) warn(d.x, d.y + 1, d.z, 0.9);
      this.edge(...e);
    },
  };
}
