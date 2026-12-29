// Màn hình tải: mặt trống đồng sống dậy. Tải tới đâu hoa văn sáng tới đó và trống quay nhanh tới đó, đủ thì trống vỡ. Trong lúc chờ gõ vào trống được, gõ không làm thanh tải nhích.
// Chạy trước three.js nên không phụ thuộc gì. Mọi thứ quay và chớp đều là transform với opacity trên lớp riêng: trình duyệt tự chạy ở luồng dựng hình, nên lúc dựng sân bận hơn nửa giây trống vẫn quay
import { BANDS, HUB, RING, defs, frame, plate, ray, shards, split } from './hoavan.js';
import { drum } from './tiengtrong.js';

const menu = document.getElementById('menu'), T = 360, rnd = Math.random, now = () => document.timeline.currentTime ?? performance.now();
const el = (tag, cls, to, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; to.append(e); return e; };
const sheet = (r, body, cls = '') => `<svg class="${cls}" viewBox="${-r} ${-r} ${2 * r} ${2 * r}">${body}</svg>`;
// Cài đặt "Giảm chớp và rung" của lần chơi trước, chưa có thì theo máy. Không nhập prefs.js để phần tải đầu tiên vẫn nhỏ
const calm = (() => { try { const v = JSON.parse(localStorage.getItem('trong-vo'))?.calm; if (typeof v === 'boolean') return v; } catch { /* trình duyệt chặn lưu */ } return matchMedia('(prefers-reduced-motion: reduce)').matches; })();

const root = el('div', calm ? 'em' : '', menu), touch = document.documentElement.classList.contains('touch'); root.id = 'load'; menu.prepend(root);
for (const [k, v] of Object.entries({ role: 'progressbar', 'aria-label': 'Đang tải game', 'aria-valuenow': 0 })) root.setAttribute(k, v);
const face = el('div', 'mat', root, sheet(1050, `<circle r="1048" class="dong"/>${plate()}`)), glow = el('div', 'am', face);
const track = (k) => `<circle class="${k}" r="${RING}" pathLength="100" transform="rotate(-90)"/>`;
const bar = el('div', 'tien', face, sheet(820, `${track('nen')}${track('hot')}${track('run')}${track('core')}${track('tip')}${Array.from({ length: 14 }, (_, i) => `<path class="canh" d="${ray(i)}"/>`).join('')}<circle class="hub" r="${HUB}"/><text y="4"><tspan>0</tspan><tspan dx="4" class="pt">%</tspan></text>`));
const rings = BANDS.map((b) => { const e = el('div', 'vong', face, `<svg width="0" height="0"><defs>${defs(b)}</defs></svg>${sheet(b.out, frame(b, 0), 'a')}${sheet(b.out, frame(b, 1), 'b')}`); e.style.setProperty('--r', b.out / 1000); return { b, e, figs: [...e.querySelectorAll('.a use')].map((u, i) => [u, e.querySelectorAll('.b use')[i]]), on: 0, angle: 0, t: 0, dur: 0, run: null }; });
const cuts = el('div', 'nut', face, sheet(1050, '')).firstChild, fly = el('div', 'bay', root), label = el('p', 'noi', root, '<b></b>'), hint = el('p', 'goi', root, touch ? 'Chạm vào trống để gõ' : 'Bấm chuột hoặc phím cách để gõ trống'); root.append(label, hint);
const num = bar.querySelector('tspan'), rays = [...bar.querySelectorAll('.canh')], word = label.firstChild;

const at = { x: 0, y: 0, r: 0 }; let pct = 0, open = false, beats = 0, live = 0, pieces = null;
// Vành tải vừa khít màn hình, vành thuyền bên ngoài thì tràn ra khỏi mép: trống to hơn mà vẫn thấy đủ mức tải
export function fit() {
  if (open) return; const W = innerWidth, H = innerHeight, tall = H > W; at.x = W / 2; at.y = tall ? H * 0.47 : H / 2; at.r = Math.min(620, (Math.min(W / 2, at.y - (tall ? 64 : 0)) - 9) / 0.782);
  for (const [k, v] of [['--x', at.x], ['--y', at.y], ['--b', at.r]]) root.style.setProperty(k, `${v.toFixed(1)}px`); pieces?.box.remove(); pieces = null;
}
fit(); addEventListener('resize', fit);

// Đổi tốc độ quay: tính góc đang đứng rồi quay tiếp từ đó. Không dùng playbackRate vì Safari sẽ kéo phần quay về luồng chính
function spin(k) {
  if (calm) return; const t = now();
  for (const o of rings) {
    const dur = (1000 * o.b.turn) / (1 / 46 + (1 / 7 - 1 / 46) * k ** 1.4); if (o.dur) o.angle = (o.angle - (T * (t - o.t)) / o.dur) % T; const old = o.run;
    o.run = o.e.animate({ transform: [`rotate(${o.angle}deg)`, `rotate(${o.angle - T}deg)`] }, { duration: dur, iterations: Infinity }); o.run.startTime = t; o.t = t; o.dur = dur; old?.cancel();
  }
}
spin(0);

// k: 0 tới 1, say: đang làm gì
export function show(k, say) {
  if (open) return; if (word.textContent !== say) { word.textContent = say; root.setAttribute('aria-valuetext', say); }
  const n = Math.round(k * 100); if (n === pct) return; const step = Math.floor(n / 5) !== Math.floor(pct / 5); pct = n;
  root.style.setProperty('--k', n); root.setAttribute('aria-valuenow', n); num.textContent = n; glow.style.opacity = (n / 100) ** 1.3;
  rays.forEach((r, i) => r.classList.toggle('on', n >= 1 + i * 2));
  for (const o of rings) { const [a, b] = o.b.lit, m = Math.min(o.b.n, Math.max(0, Math.ceil(((n - a) / (b - a)) * o.b.n))); for (; o.on < m; o.on++) for (const u of o.figs[o.on]) u.classList.add('on'); }
  if (step) spin(n / 100); if (n >= 88) ready();
}

// ---------- Gõ trống ----------
const go = (e, frames, ms, more) => e.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both', ...more });
const burst = (cls, x, y, frames, ms, html) => { if (live > 60) return; live++; const e = el(cls === 'chu' ? 'b' : 'i', cls, fly, html); e.style.left = `${x}px`; e.style.top = `${y}px`; go(e, frames, ms).onfinish = () => { e.remove(); live--; }; };
function hit(x, y, stale) {
  const u = ((x - at.x) / at.r) * 1000, v = ((y - at.y) / at.r) * 1000, d = Math.hypot(u, v) / 1000, rim = d > 0.78; beats++; hint.textContent = `${beats} tiếng trống`;
  if (d < 1) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), p = split(u, v, rnd, rim ? 0.7 : 1); g.innerHTML = `<path class="vet" d="${p}"/><path class="nong" d="${p}"/>`; cuts.append(g); if (cuts.childElementCount > 36) cuts.firstChild.remove(); setTimeout(() => g.lastChild.remove(), 1500); }
  if (stale) return; // cú gõ bị dồn lại lúc máy bận: vẫn nứt, nhưng không dội cả tràng tiếng ra một lượt
  drum.beat(rim, Math.min(1, d), (x / innerWidth) * 2 - 1);
  burst('chu', x, y - 26, calm ? { opacity: [1, 1, 0] } : { transform: ['translate(-50%,-50%) scale(.5) rotate(-8deg)', 'translate(-50%,-90%) scale(1.12) rotate(4deg)', 'translate(-50%,-150%) scale(1) rotate(0)'], opacity: [1, 1, 0] }, 620, rim ? 'Cắc' : 'Tùng');
  burst('song', x, y, { transform: ['translate(-50%,-50%) scale(.08)', `translate(-50%,-50%) scale(${rim ? 0.6 : 1})`], opacity: [0.9, 0] }, rim ? 380 : 620, '');
  if (calm) return; const q = rim ? 3 : 7;
  face.animate({ transform: ['translate(0,0) scale(1)', `translate(${rnd() * 2 * q - q}px,${q}px) scale(${rim ? 0.994 : 0.972})`, `translate(${rnd() * q - q / 2}px,${-q / 2}px) scale(1.012)`, 'translate(0,0) scale(1)'] }, { duration: rim ? 170 : 300, easing: 'ease-out' });
  for (let i = 0; i < (rim ? 3 : 6); i++) { const a = rnd() * 6.28, l = 40 + rnd() * at.r * 0.4; burst('manh', x, y, { transform: ['translate(-50%,-50%) rotate(0)', `translate(${Math.cos(a) * l}px,${Math.sin(a) * l + 34}px) rotate(${rnd() * 500 - 250}deg) scale(.4)`], opacity: [1, 0] }, 420 + rnd() * 320, ''); }
}
const down = (e) => { if (e.button > 0) return; hit(e.clientX, e.clientY, performance.now() - e.timeStamp > 350); drum.wake(); }, up = () => drum.wake();
const key = (e) => { if ((e.code !== 'Space' && e.code !== 'Enter') || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !menu.isConnected) return; e.preventDefault(); drum.wake(); const a = rnd() * 6.28, l = rnd() * 0.45 * at.r; hit(at.x + Math.cos(a) * l, at.y + Math.sin(a) * l, performance.now() - e.timeStamp > 350); };
menu.addEventListener('pointerdown', down); menu.addEventListener('pointerup', up); addEventListener('keydown', key);

// ---------- Trống vỡ ----------
// Mảnh vỡ dựng sẵn khi gần xong, để lúc vỡ chỉ còn việc bay. Mỗi mảnh là một khung vẽ nhỏ cắt từ cùng một ảnh trống đã sáng hết
function ready() {
  if (pieces || calm) return; const R = at.r * 1.05;
  const css = `.dong{fill:#1b362f}.vach,.cham,.lo{fill:none}.vach{stroke:#4a7468;stroke-width:3}.rang{fill:#4a7468}.cham{stroke:#4a7468;stroke-linecap:round}.lo{stroke:#1b362f;stroke-width:8;stroke-linecap:round}.h,.canh{fill:#f0b94a}.khia{fill:none;stroke:#1b362f;stroke-width:3.2;stroke-linecap:round}`;
  const pic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1050 -1050 2100 2100" width="${Math.round(R * 2)}" height="${Math.round(R * 2)}"><style>${css}</style><circle r="1048" class="dong"/>${plate()}<defs>${BANDS.map(defs).join('')}</defs>${BANDS.map((b) => frame(b, 0, 'h')).join('')}${Array.from({ length: 14 }, (_, i) => `<path class="canh" d="${ray(i)}"/>`).join('')}</svg>`;
  const box = el('div', 'vo', root), S = Math.min(2, devicePixelRatio || 1), mine = pieces = { box, done: false, list: shards(rnd).map((ps) => {
    const p = ps.map(([x, y]) => [(x / 1000) * at.r, (y / 1000) * at.r]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs) - 2, y0 = Math.min(...ys) - 2, w = Math.max(...xs) - x0 + 2, h = Math.max(...ys) - y0 + 2, e = el('canvas', '', box);
    e.width = Math.ceil(w * S); e.height = Math.ceil(h * S); e.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px`; return { e, p, x0, y0, x: x0 + w / 2, y: y0 + h / 2 };
  }) }, img = new Image();
  img.onload = () => {
    if (mine !== pieces || open) return; const big = document.createElement('canvas'), g = big.getContext('2d'); big.width = big.height = Math.ceil(R * 2 * S); g.drawImage(img, 0, 0, big.width, big.height);
    for (const { e, p, x0, y0 } of mine.list) { const c = e.getContext('2d'); c.scale(S, S); c.translate(-x0, -y0); c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); c.save(); c.clip(); c.drawImage(big, -R, -R, 2 * R, 2 * R); c.restore(); c.strokeStyle = '#ffb35c'; c.lineWidth = 1.6; c.stroke(); }
    mine.done = true;
  }; img.src = `data:image/svg+xml,${encodeURIComponent(pic)}`;
}
export function smash() {
  if (open) return; show(1, word.textContent); open = true; menu.removeEventListener('pointerdown', down); menu.removeEventListener('pointerup', up); removeEventListener('keydown', key); removeEventListener('resize', fit); drum.smash();
  face.style.opacity = 0;
  if (!calm && pieces?.done) {
    pieces.box.style.opacity = 1;
    for (const { e, x, y } of pieces.list) { const d = Math.hypot(x, y) / at.r, k = 0.9 + rnd() * 0.9; go(e, { transform: ['translate(0,0) rotate(0) scale(1)', `translate(${x * k}px,${y * k + at.r * 0.5}px) rotate(${(rnd() - 0.5) * 260}deg) scale(.3)`], opacity: [1, 1, 0] }, 620 + d * 260, { delay: d * 70, easing: 'cubic-bezier(.25,.5,.6,1)' }); }
    burst('song', at.x, at.y, { transform: ['translate(-50%,-50%) scale(.3)', 'translate(-50%,-50%) scale(4)'], opacity: [1, 0] }, 700, '');
  }
  setTimeout(() => { for (const o of rings) o.run?.cancel(); root.remove(); }, 1300);
}
