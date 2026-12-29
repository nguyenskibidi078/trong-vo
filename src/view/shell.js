// Mặt trống che màn hình chọn. Lúc đang tải thì mặt trống sống dậy ở khaitrong.js nằm đè lên trên. Dựng sân xong thì vỡ một lỗ ở #hole để nhìn xuống hai nhân vật, vào trận thì tách làm đôi.
// Không phụ thuộc gì để chạy trước three.js: người chơi thấy mặt trống ngay trong lúc chờ tải
import { show, smash } from './khaitrong.js';

const menu = document.getElementById('menu'), hole = document.getElementById('hole'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), T = Math.PI * 2;
const at = { x: innerWidth / 2, y: innerHeight / 2, w: innerWidth, h: innerHeight }; let open = false;
svg.id = 'shell'; svg.setAttribute('aria-hidden', 'true'); menu.prepend(svg);
const go$ = document.getElementById('go'); let done = 0;

const xy = (p) => p.map((v) => v.toFixed(1)).join(' '), poly = (ps) => `M${ps.map(xy).join('L')}Z`;
const go = (a, r) => [at.x + Math.cos(a) * r, at.y + Math.sin(a) * r];

// Hoa văn khắc trên mặt trống: ngôi sao giữa, rồi các vành vạch, vòng tròn chấm giữa và răng cưa lặp ra tới góc màn hình
function carve(far) {
  const n = 14, s = Math.min(at.w, at.h) * 0.2, c = (r, k, dash = '') => `<circle cx="${at.x}" cy="${at.y}" r="${r.toFixed(1)}" class="${k}"${dash && ` stroke-dasharray="${dash}"`}/>`;
  let out = `<path class="cut" d="${poly(Array.from({ length: n * 2 }, (_, i) => go((i / n / 2) * T, i % 2 ? s * 0.42 : s)))}"/>`, r = s * 1.12;
  for (let k = 0; r < far; k++, r += 16) {
    out += c(r, 'line'); const z = 9 + (k % 3) * 2;
    if (k % 3 === 0) { r += 13; out += c(r, 'hatch', '2 8'); r += 13; }
    else if (k % 3 === 1) { r += 18; const gap = (T * r) / Math.round((T * r) / 27); out += c(r, 'o3', `0 ${gap}`) + c(r, 'o2', `0 ${gap}`) + c(r, 'o1', `0 ${gap}`); r += 18; }
    else { const m = Math.round((T * r) / 20); out += `<path class="cut" d="${poly(Array.from({ length: m * 2 }, (_, i) => go((i / m / 2) * T, i % 2 ? r + z * 1.5 : r)))}M${xy(go(0, r))}A${r} ${r} 0 1 1 ${xy(go(-0.001, r))}Z" fill-rule="evenodd"/>`; r += z * 1.5 + 5; }
    out += c(r, 'line');
  }
  return out;
}

function draw() {
  const b = hole.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (!b.width) return; // màn hình chọn đang ẩn
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  Object.assign(at, { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height });
  const N = 34, rim = Array.from({ length: N }, (_, i) => { const a = ((i + (rnd() - 0.5) * 0.8) / N) * T, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (-1 / 3.4) * (i % 2 ? 0.96 + 0.04 * rnd() : 0.8 + 0.14 * rnd()); return [at.x + c * at.w * 0.5 * k, at.y + s * at.h * 0.5 * k]; });
  let cracks = ''; for (let i = 1; i < N; i += 2 + 2 * (rnd() > 0.6)) { let p = rim[i], a = Math.atan2(p[1] - at.y, p[0] - at.x); let v = `M${xy(p)}`; for (let k = 0; k < 4; k++) { a += (rnd() - 0.5) * 0.9; const l = (26 + 60 * rnd()) * (1 - k * 0.18); p = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; v += `L${xy(p)}`; } cracks += v; }
  const seam = [[at.x + 14, -9], [at.x - 12, at.y - at.h * 0.44], [at.x, at.y], [at.x + 16, at.y + at.h * 0.44], [at.x - 10, (at.y + at.h / 2 + H) / 2], [at.x + 9, H + 9]], sheet = `M0 0H${W}V${H}H0Z${poly(rim)}`;
  let clips = '', bits = '';
  if (!open) { // mảnh trống còn lấp trong lỗ
    const c = go(1, at.w * 0.05), cut = []; for (let i = 0; i < N; i += 2 + Math.round(rnd() * 2)) cut.push(i); const mid = cut.map((i) => mix(c, rim[i], 0.36 + 0.2 * rnd()));
    const add = (ps) => { const k = clips.length, m = ps.reduce((s, p) => [s[0] + p[0] / ps.length, s[1] + p[1] / ps.length], [0, 0]), d = [m[0] - at.x, m[1] - at.y]; clips += `<clipPath id="b${k}"><path d="${poly(ps)}"/></clipPath>`; bits += `<g class="bit" style="--x:${(d[0] * 1.1).toFixed()}px;--y:${(d[1] * 1.1 + 60).toFixed()}px;--t:${((rnd() - 0.5) * 220).toFixed()}deg;transform-origin:${m[0].toFixed()}px ${m[1].toFixed()}px;transition-delay:${(Math.hypot(...d) * 0.35).toFixed()}ms"><g clip-path="url(#b${k})"><use href="#face"/></g><path class="edge" d="${poly(ps)}"/></g>`; };
    cut.forEach((i, k) => { const j = cut[k + 1] ?? N, q = mid[k + 1] ?? mid[0]; add([c, mid[k], q]); add([mid[k], ...Array.from({ length: j - i + 1 }, (_, n) => rim[(i + n) % N]), q]); });
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><linearGradient id="glow" gradientUnits="userSpaceOnUse" x1="${b.left}" x2="${b.right}"><stop offset=".42" style="stop-color:var(--me)"/><stop offset=".58" style="stop-color:var(--foe)"/></linearGradient>
    <clipPath id="sheet"><path clip-rule="evenodd" d="${sheet}"/></clipPath><clipPath id="hl"><path d="${poly([[-9, -9], ...seam.map(([x, y]) => [x + 1.5, y]), [-9, H + 9]])}"/></clipPath><clipPath id="hr"><path d="${poly([[W + 9, -9], ...seam, [W + 9, H + 9]])}"/></clipPath>${clips}
    <g id="face"><rect class="skin" width="${W}" height="${H}"/>${carve(Math.hypot(Math.max(at.x, W - at.x), Math.max(at.y, H - at.y)))}</g>
    <g id="skin"><g clip-path="url(#sheet)"><use href="#face"/><path class="crack" d="${cracks}"/><path class="under" d="${poly(rim)}"/></g><path class="rim" d="${poly(rim)}"/></g></defs>
    ${bits}<g class="half l"><g clip-path="url(#hl)"><use href="#skin"/></g></g><g class="half r"><g clip-path="url(#hr)"><use href="#skin"/></g></g>`;
}
draw(); addEventListener('resize', draw); document.fonts?.ready.then(draw);

export const shell = {
  at, draw, get done() { return done; },
  // k: 0 tới 1, chỉ tiến không lùi. say: đang làm gì
  progress(k, say) {
    done = Math.max(done, Math.min(1, k)); show(done, say);
  },
  // Sân đã dựng xong: vỡ mặt trống
  open() { if (open) return; shell.progress(1, go$.textContent); open = true; menu.classList.add('ready'); smash(); setTimeout(() => svg.querySelectorAll('.bit').forEach((b) => b.remove()), 1300); },
};
