// Thanh máu và bảng điểm của trận đấu trùm. Dùng lại hai góc trên của trận thường: góc phải là trùm, thêm thế trụ và máu của đồng đội
import { KITS, RULES, TICK } from '../sim/data.js';
import { BOSS, inside, marks, threat } from '../sim/trum.js';

const $ = (id) => document.getElementById(id), time = (n) => { const q = Math.floor(n / TICK); return `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; };
export const LEVEL = { de: 'Dễ', vua: 'Vừa', kho: 'Khó', cuc: 'Cực khó' };

export function createBars(color) {
  const p1 = $('p1'), tru = document.createElement('div'), doi = document.createElement('div'); tru.className = 'tru'; tru.innerHTML = '<i></i>'; tru.hidden = true; p1.querySelector('.hp').after(tru); doi.id = 'doi'; $('p0').append(doi); const bao = document.createElement('div'); bao.id = 'bao'; bao.hidden = true; bao.innerHTML = '<b></b><i></i>'; $('aim').after(bao); let bars = [], mark = null;
  return {
    begin(m, me, face) {
      const on = m.big !== undefined; $('hud').classList.toggle('trum', on); tru.hidden = !on; bao.hidden = true; doi.innerHTML = ''; bars = []; if (!on) return;
      p1.style.setProperty('--c', 'var(--chan)'); p1.querySelector('h2').textContent = BOSS.name; p1.querySelector('img').src = face.chan; const w = p1.querySelector('.wins'); w.innerHTML = '<u></u><u></u><u></u>'; w.dataset.w = ''; mark = [...w.children];
      m.f.forEach((f, i) => { if (i === m.big || i === me) return; const d = document.createElement('div'); d.style.setProperty('--c', color[f.id]); d.innerHTML = `<img alt="" src="${face[f.id]}"><span><b>${KITS[f.id].name}</b><i></i></span>`; doi.append(d); bars.push([i, d, d.querySelector('i')]); });
    },
    frame(m, me, bar, clock) {
      const a = m.f[me], b = m.f[m.big]; [a, b].forEach((f, s) => bar[s].forEach((q) => (q.style.transform = `translateX(${((f.hp / f.max - 1) * 100).toFixed(1)}%)`)));
      const t = time(m.clock); if (clock.textContent !== t) clock.textContent = t; clock.classList.remove('low');
      tru.firstChild.style.transform = `scaleX(${(b.fall ? b.fall / BOSS.poise.fall : Math.min(1, b.poise / b.sill)).toFixed(3)})`; tru.classList.toggle('guc', !!b.fall); mark.forEach((u, i) => u.classList.toggle('on', i < b.stage));
      // nhắc bấm gì: thanh khép dần vào giữa, khép hết là lúc đòn chạm, loé lên là đang trong quãng perfect
      const q = !a.down && a.invuln <= 0 && threat(m, a), on = q && q.left < 54; bao.hidden = !on; if (on) { const [k, w] = q.red ? ['do', 'Né'] : ['vang', q.hop ? 'Block hoặc nhảy' : 'Block']; bao.className = q.red || q.left > RULES.block.perfect ? k : 'vang ngay'; if (bao.firstChild.textContent !== w) bao.firstChild.textContent = w; bao.lastChild.style.transform = `scaleX(${(q.left / 54).toFixed(3)})`; }
      for (const [i, d, h] of bars) { const f = m.f[i]; h.style.transform = `scaleX(${Math.max(0, f.hp / f.max).toFixed(3)})`; d.className = f.left ? 'roi' : f.down ? 'nga' : ''; }
    },
    // Vệt báo đang phủ lên chỗ mình đứng mà mình không nhìn thấy nơi nó tới thì mép màn hình đỏ lên
    warn(m, a, warn) { const b = m.f[m.big]; if (marks(m).some((q) => q.u > 0.25 && inside(q, a, 0.6))) warn(b.x, b.y + 1, b.z, 0.9); },
  };
}

// Bảng cuối trận: mỗi người một dòng, mình đứng đầu
export function report(m, me, color, got) {
  const b = m.f[m.big], rows = m.f.slice(0, m.big).map((f, i) => [f, i]).sort(([, i], [, j]) => (j === me) - (i === me));
  return `${got ?? ''}<p>${m.won ? `Độ khó ${LEVEL[m.level]}, hạ trong <b>${time(m.clock)}</b>.` : `Chằn Tinh còn <b>${Math.max(1, Math.ceil((b.hp / b.max) * 100))}%</b> máu. Để ý vệt đồng dưới sân: vàng thì đỡ được, đỏ thì phải né.`}</p>
    <table class="tong"><thead><tr><td></td><th scope="col">Sát thương</th><th scope="col">Perfect</th><th scope="col">Chiêu cuối</th><th scope="col">Ngã</th></tr></thead><tbody>${rows.map(([f, i]) => `<tr><th scope="row" style="color:${color[f.id]}">${KITS[f.id].name}${i === me && m.big > 1 ? ' (bạn)' : ''}</th><td>${Math.round(f.stats.dealt)}</td><td>${f.stats.perfect}</td><td>${f.stats.ultHits}</td><td>${f.falls}</td></tr>`).join('')}</tbody></table>`;
}
