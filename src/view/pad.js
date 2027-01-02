import { RULES, canUlt, kitOf, tone } from '../sim/data.js';
import { icon } from './icons.js';
import { PREFS } from './prefs.js';
import { PLACED, SHAPES, createAimer, drag, nearest, plan, stick } from './touchaim.js';

// Nút bấm và cần gạt trên điện thoại. Chỉ giả làm phím và chuột, nên trận đấu và phần online không phân biệt được với bàn phím
const code = (k) => PREFS.keys[k === 'q' ? 'dash' : k], WASD = ['KeyW', 'KeyS', 'KeyA', 'KeyD'], HOLD = 130; // ms giữ nút thì mới hiện vùng ngắm, để chạm nhanh khỏi nháy
const el = (tag, id, html = '') => Object.assign(document.createElement(tag), { id, innerHTML: html });

// view(): { f: mình, e: địch, yaw, zones } hoặc null khi chưa có trận. look(a, b): xoay máy quay chừng ấy rad, ngang và dọc
const VUOT = 2.3; // rad mỗi chiều cao màn hình: vuốt một ngón cái là quay được nửa vòng
export function createPad({ keys, tapped, mouse, view, look, pause, quit }) {
  const root = document.documentElement, hud = document.getElementById('hud'), skills = document.getElementById('skills'), aimer = createAimer();
  const layer = el('div', 'pad'), base = el('div', 'stick', '<i></i>'), wheel = el('div', 'wheel', '<i></i><span></span>'), off = el('div', 'cancel', 'Hủy'), stop = el('button', 'stop', icon('', 'pause')), turn = el('div', 'turn', '<div><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="16" y="6" width="16" height="28" rx="3"/><path d="M8 34a18 18 0 0 0 26 8M34 42l-6 1M34 42l-1-6"/></svg><h2>Xoay ngang điện thoại</h2><p>Nếu màn hình không tự xoay, hãy tắt khóa xoay của máy.</p><button type="button">Thoát</button></div>');
  stop.type = 'button'; stop.setAttribute('aria-label', 'Tạm dừng'); stop.onclick = pause; turn.querySelector('button').onclick = quit; base.hidden = false; wheel.hidden = off.hidden = true;
  hud.before(layer); hud.append(base, wheel, off, stop); hud.after(turn);
  const on = new Map(); let u = 1, aiming = null, shown = null; // on: mỗi ngón đang chạm làm việc gì, u: px cho một đơn vị trên bản vẽ cao 390
  const box = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
  const ready = (f, k) => (k === 'f' ? canUlt(f) : f.cd[k] <= RULES.buffer), light = (k, v) => { const b = skills.querySelector(`[data-k="${k}"]`); if (b) v ? b.setAttribute('data-on', v) : b.removeAttribute('data-on'); };
  const steer = (a, b) => [a > 0, a < 0, b < 0, b > 0].forEach((v, i) => (v ? keys.add(WASD[i]) : keys.delete(WASD[i])));

  function home() { base.classList.remove('on'); base.style.transform = ''; base.firstChild.style.transform = ''; steer(0, 0); }
  function lay(w) { // vòng ngắm quanh nút đang giữ
    const show = !!w?.v; wheel.hidden = !show; off.hidden = !show || w.hold; if (!show) return;
    wheel.style.transform = `translate(${w.at.x}px, ${w.at.y}px)`; wheel.firstChild.style.transform = `translate(${w.v.x * 70 * u}px, ${w.v.y * 70 * u}px)`; wheel.className = off.className = w.out ? 'out' : '';
  }
  function end(w) { if (aiming === w) { aiming = null; lay(null); } light(w.k, ''); }
  function give(w) { if (w.hold) keys.delete(code(w.k)); w.dead = true; end(w); } // bỏ, không tung chiêu

  function press(k, e, V) {
    const w = { k, x: e.clientX, y: e.clientY, v: null, out: false, t: performance.now() }; on.set(e.pointerId, w); light(k, '1');
    if (k === 'atk') { mouse(true); tapped.add('mouse'); return; }
    if (k === 'q' || k === 'jump') { tapped.add(code(k)); return; }
    if (k === 'block') { keys.add(code(k)); tapped.add(code(k)); return; } // giữ nút là giữ đỡ
    w.s = SHAPES[tone(V.f)][k]; w.hold = w.s.hold;
    if (w.s.kind === 'self') { aimer.cast(k); tapped.add(code(k)); return; }
    if (aiming) give(aiming); aiming = w; w.ok = ready(V.f, k); w.at = box(skills.querySelector(`[data-k="${k}"]`)); wheel.lastChild.textContent = kitOf(V.f)[k].name;
    if (w.hold) { aimer.cast(k); if (w.hold !== 'steer') keys.add(code(k)); tapped.add(code(k)); } // dẫn rồng thì chỉ chạm phím một nhịp, để lúc thả tay bấm lại được
  }
  layer.addEventListener('pointerdown', (e) => {
    e.preventDefault(); const V = view(); if (!V || on.has(e.pointerId) || (e.pointerType === 'mouse' && e.button)) return; u = stop.offsetWidth / 44 || u;
    const k = hud.hidden ? null : nearest([...skills.children].map((n) => ({ k: n.dataset.k, ...box(n) })), e.clientX, e.clientY); if (k) return press(k, e, V);
    const tay = [...on.values()].some((w) => w.stick); if (!tay) base.style.transform = ''; const h = box(base), side = h.x > innerWidth / 2 ? innerWidth - e.clientX : e.clientX; if (tay || side > innerWidth * 0.46) return void on.set(e.pointerId, { xoay: true, x: e.clientX, y: e.clientY }); // cần gạt nổi theo ngón, ở nửa màn hình mà người chơi đặt nó; nửa còn lại vuốt để xoay máy quay
    const R = h.r + 6 * u, x = Math.min(innerWidth - R, Math.max(R, e.clientX)), y = Math.min(innerHeight - R, e.clientY); on.set(e.pointerId, { stick: true, x, y });
    if (h.r) base.style.transform = `translate(${x - h.x}px, ${y - h.y}px)`; base.classList.add('on'); push(on.get(e.pointerId), e);
  });
  function push(w, e) { const dx = e.clientX - w.x, dy = e.clientY - w.y, l = Math.hypot(dx, dy), k = Math.min(1, (0.41 * base.offsetWidth) / (l || 1)); base.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`; steer(...stick(dx, dy, 12 * u)); }
  addEventListener('pointermove', (e) => {
    const w = on.get(e.pointerId); if (!w) return; if (w.stick) return push(w, e);
    if (w.xoay || w.k === 'atk' || w.k === 'block') { look(((e.clientX - w.x) / innerHeight) * VUOT, ((e.clientY - w.y) / innerHeight) * VUOT); w.x = e.clientX; w.y = e.clientY; return; } // đang giữ nút đánh hay Block thì kéo ngón ấy cũng xoay, khỏi phải nhấc tay
    if (!w.s || w.dead || w !== aiming) return;
    w.v = drag(e.clientX - w.x, e.clientY - w.y, 14 * u, 70 * u) ?? (w.v && { x: (e.clientX - w.x) / (70 * u), y: (e.clientY - w.y) / (70 * u) }); // đã kéo ra rồi thì kéo về gần vẫn là đang tự ngắm
    lay(w); if (!w.hold) { const c = box(off); w.out = Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.r * 1.25; lay(w); }
  });
  const up = (e) => {
    const w = on.get(e.pointerId); if (!w) return; on.delete(e.pointerId); if (w.stick) return home(); if (w.xoay) return; if (w.k === 'atk') mouse(false); if (w.k === 'block') keys.delete(code(w.k)); if (w.dead || w !== aiming) return light(w.k, '');
    const V = view(); if (e.type === 'pointercancel' || w.out || !V) return give(w);
    aimer.cast(w.k, w.v && plan(V.f, w.s, w.v, V.yaw)); if (w.hold) { keys.delete(code(w.k)); if (w.hold === 'steer' && w.v) tapped.add(code(w.k)); } else tapped.add(code(w.k)); end(w);
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);

  return {
    // Điểm ngắm cho nhịp này
    aim(f, e, yaw, ray) { const w = aiming; return aimer.at(f, e, ray, w?.hold && w.v ? { key: w.k, plan: plan(f, w.s, w.v, yaw) } : null); },
    // Vùng cần vẽ trên sân lúc đang giữ nút. Chiêu giữ nút đã có hình riêng trên sân nên không vẽ thêm
    guide(f, e, yaw, ray) {
      const w = aiming; if (!w?.ok || w.hold || (!w.v && performance.now() - w.t < HOLD)) return null; const p = aimer.spot(f, e, w.k, ray), d = Math.hypot(p.x - f.x, p.z - f.z) || 1, near = PLACED[w.s.kind];
      return { s: w.s, q: w.v ? plan(f, w.s, w.v, yaw) : near ? { spot: true, x: p.x, z: p.z } : { dx: (p.x - f.x) / d, dz: (p.z - f.z) / d, len: w.s.kind === 'hop' ? Math.min(w.s.len, d + 2) : 0 }, out: w.out };
    },
    drop() { if (aiming) give(aiming); }, // vào cảnh chiêu cuối: bỏ chiêu đang ngắm, ngón ở cần gạt vẫn giữ nguyên
    reset() { this.drop(); for (const w of on.values()) if (w.k) light(w.k, ''); on.clear(); home(); mouse(false); keys.delete(code('block')); aimer.reset(); },
    live(v) { if (v !== shown) { shown = v; root.classList.toggle('playing', v); if (!v) this.reset(); } },
  };
}
