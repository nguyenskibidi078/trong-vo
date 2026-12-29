// Trang xem thử năm tướng: bản đang chơi và bản mới đứng cạnh nhau trong sân thật của game. Tướng nào bấm tới mới tải
import { buildStage } from '../../src/view/stage.js';
import { FIGURES } from '../../src/view/figures.js';
import { inflate, texture, unpack } from '../../src/view/flesh.js';
import { MOI } from '../../src/view/heroes.js';
import { createTuner } from '../../src/view/tuner.js';
import { ACTS, createShow } from './dien.js';

const $ = (id) => document.getElementById(id), SIZES = __SIZES__, WHO = [['thuy', 'Thủy Tinh'], ['hoa', 'Họa Sư'], ['ho', 'Hố Đen'], ['giong', 'Thánh Gióng'], ['son', 'Sơn Tinh']], NAME = Object.fromEntries(WHO), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (k, text) => { $('bar').value = k; $('wait').textContent = `${text} ${Math.round(k * 100)}%`; };
// Mạng yếu đứt giữa chừng thì kéo lại, tối đa bốn lần. more(n): vừa nhận thêm n byte
async function pull(name, more, tries = 4) {
  let had = 0; try {
    const r = await fetch(name); if (!r.ok) throw new Error(`${name}: ${r.status}`); if (!r.body) { const b = await r.arrayBuffer(); more(b.byteLength); return b; }
    const parts = [], reader = r.body.getReader(); for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); had += value.length; more(value.length); } return new Blob(parts).arrayBuffer();
  } catch (e) { more(-had); if (tries <= 1) throw e; await new Promise((ok) => setTimeout(ok, 1200)); return pull(name, more, tries - 1); }
}
// Tải trọn một tướng, tải rồi thì giữ lại. tell(k): đã được bao nhiêu phần
const kept = {};
function fetchHero(id, tell = () => {}) {
  return (kept[id] ??= (async () => {
    const names = ['.json', '-mau.webp', '-noi.webp', '-chat.webp'].map((x) => id + x), all = names.reduce((a, n) => a + SIZES[n], 0); let got = 0; const more = (n) => { got += n; tell(Math.min(1, got / all)); };
    const picture = async (name, srgb) => texture(await createImageBitmap(new Blob([await pull(name, more)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), srgb);
    const [bin, color, bump, stuff] = await Promise.all([pull(names[0], more), picture(names[1], true), picture(names[2]), picture(names[3])]);
    const body = unpack(await inflate(Uint8Array.from(atob(JSON.parse(new TextDecoder().decode(bin))), (c) => c.charCodeAt(0)))); return [FIGURES[id](), MOI[id](body, { color, bump, stuff })];
  })().catch((e) => { delete kept[id]; throw e; }));
}

function group(id, list, pick, first) { // một hàng nút chọn một
  const box = $(id); for (const [k, text] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.id = `${id}-${k}`; b.setAttribute('aria-pressed', k === first); b.onclick = () => { for (const o of box.children) o.setAttribute('aria-pressed', o === b); pick(k); }; box.append(b); }
}
async function start() {
  let id = 'hoa', wish = id; const first = fetchHero(id, (k) => say(0.7 * k, 'Đang tải tướng')), stage = buildStage(), figs = await first;
  say(0.72, 'Đang dựng sân'); const show = createShow(stage, figs, id); show.choose('idle'); show.step(1 / 60, true);
  await Promise.all([stage.compile(stage.scene), stage.compilePost(), stage.bake((k) => say(0.72 + 0.25 * k, 'Đang dựng sân'))]); show.render(); say(1, 'Xong');

  const tags = [$('tag0'), $('tag1')], at = {}; let tuner, n = 0, ms = 0; const count = () => { n = ms = 0; $('fps').textContent = 'Đang đo tốc độ'; }, tune = () => { tuner = createTuner(() => stage.scale, stage.quality); count(); };
  const room = () => { const p = $('panel').getBoundingClientRect(), h = innerHeight, w = innerWidth, side = p.height > h * 0.6 && p.width < w * 0.6; show.pad($('top').getBoundingClientRect().bottom / h, side ? 0.09 : (h - p.top) / h + 0.045, side ? (w - p.left) / w : 0); };
  addEventListener('resize', room); new ResizeObserver(room).observe($('panel'));
  const NOTE = 'Kéo hình để xoay. Trang này chưa có hiệu ứng chiêu.', mark = (k) => { for (const b of $('who').children) b.setAttribute('aria-pressed', b.id === `who-${k}`); }; let hot = 0;
  const burn = (k) => { hot = k; for (const F of kept.giong ? show.men.map((M) => M.fig) : []) F.form?.(k); $('burn').setAttribute('aria-pressed', !!k); };
  $('burn').onclick = () => burn(hot ? 0 : 1); $('burn').hidden = true; $('note').textContent = NOTE;
  group('who', WHO, async (k) => {
    wish = k; if (k === id) { $('note').textContent = NOTE; return; }
    try {
      const pair = await fetchHero(k, (q) => { if (wish === k) $('note').textContent = `Đang tải ${NAME[k]} ${Math.round(q * 100)}%`; }); if (wish !== k) return;
      $('note').textContent = NOTE; id = k; show.cast(pair, k); $('name').textContent = NAME[k]; $('burn').hidden = k !== 'giong'; if (k === 'giong') burn(hot); tune(); room();
    } catch (e) { console.warn(e); if (wish !== k) return; wish = id; mark(id); $('note').textContent = `Chưa tải được ${NAME[k]}. Bạn bấm lại khi mạng khỏe hơn nhé.`; }
  }, id); $('name').textContent = NAME[id];
  group('see', [['both', 'Cạnh nhau'], ['old', 'Bản cũ'], ['new', 'Bản mới']], (k) => { show.see(k); tune(); }, 'both');
  group('eye', [['0', 'Nhìn gần'], ['1', 'Góc game']], (k) => { show.zoom(+k); count(); }, '0');
  group('acts', Object.entries(ACTS), (k) => show.choose(k), calm ? 'idle' : 'auto'); show.choose(calm ? 'idle' : 'auto');
  const c = stage.renderer.domElement; let px = 0, py = 0, finger = null; c.addEventListener('pointerdown', (e) => { if (finger !== null) return; finger = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(finger); }); c.addEventListener('pointermove', (e) => { if (e.pointerId !== finger) return; show.drag((e.clientX - px) * 0.009, (e.clientY - py) * 0.004); px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, (e) => { if (e.pointerId === finger) finger = null; });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show.drag(e.key === 'ArrowLeft' ? -0.12 : 0.12, 0); });
  document.body.classList.add('ready'); room(); tune(); let last = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const raw = now - last; if (raw < 10) return; last = now; if (raw < 400) { tuner(raw); n++; ms += raw; if (ms > 1500) { $('fps').textContent = `${Math.round((n * 1000) / ms)} hình/giây`; n = ms = 0; } }
    show.step(Math.min(raw / 1000, 0.05)); show.render(); tags.forEach((el, i) => { const p = show.spot(i, at); el.hidden = !p; if (p) el.style.transform = `translate(${(p.x * innerWidth).toFixed(1)}px,${(p.y * innerHeight).toFixed(1)}px) translate(-50%,8px)`; });
  });
}
start().catch((e) => { console.error(e); $('bar').hidden = true; $('wait').textContent = navigator.onLine === false ? 'Mất mạng rồi. Bạn mở lại trang khi có mạng nhé.' : 'Máy này chưa dựng được cảnh 3D. Bạn thử mở bằng Chrome mới nhất nhé.'; });
