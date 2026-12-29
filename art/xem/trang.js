// Trang xem thử tướng mẫu: bản đang chơi và bản mới đứng cạnh nhau trong sân thật của game
import { buildStage } from '../../src/view/stage.js';
import { FIGURES } from '../../src/view/figures.js';
import { inflate, texture, unpack } from '../../src/view/flesh.js';
import { thuyTinhMoi } from '../../src/view/thuy.js';
import { createTuner } from '../../src/view/tuner.js';
import { ACTS, createShow } from './dien.js';

const $ = (id) => document.getElementById(id), SIZES = __SIZES__, total = Object.values(SIZES).reduce((a, b) => a + b, 0), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let got = 0;
const say = (k, text) => { $('bar').value = k; $('wait').textContent = `${text} ${Math.round(k * 100)}%`; };
// Mạng yếu đứt giữa chừng thì kéo lại, tối đa bốn lần
async function pull(name, tries = 4) {
  let had = 0; try {
    const r = await fetch(name); if (!r.ok) throw new Error(`${name}: ${r.status}`); if (!r.body) { const b = await r.arrayBuffer(); got += b.byteLength; return b; }
    const parts = [], reader = r.body.getReader(); for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); had += value.length; got += value.length; say(Math.min(0.7, (0.7 * got) / total), 'Đang tải tướng mẫu'); } return new Blob(parts).arrayBuffer();
  } catch (e) { got -= had; if (tries <= 1) throw e; await new Promise((ok) => setTimeout(ok, 1200)); return pull(name, tries - 1); }
}
const picture = async (name, srgb) => texture(await createImageBitmap(new Blob([await pull(name)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), srgb);

function group(id, list, pick, first) { // một hàng nút chọn một
  const box = $(id); for (const [k, text] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.id = `${id}-${k}`; b.setAttribute('aria-pressed', k === first); b.onclick = () => { for (const o of box.children) o.setAttribute('aria-pressed', o === b); pick(k); }; box.append(b); }
}
async function start() {
  const files = Promise.all([pull('thuy.json'), picture('thuy-mau.webp', true), picture('thuy-noi.webp'), picture('thuy-chat.webp')]), stage = buildStage(); const [bin, color, bump, stuff] = await files;
  say(0.72, 'Đang dựng sân'); const body = unpack(await inflate(Uint8Array.from(atob(JSON.parse(new TextDecoder().decode(bin))), (c) => c.charCodeAt(0)))), figs = [FIGURES.thuy(), thuyTinhMoi(body, { color, bump, stuff })], show = createShow(stage, figs); show.choose('idle'); show.step(1 / 60, true);
  await Promise.all([stage.compile(stage.scene), stage.compilePost(), stage.bake((k) => say(0.72 + 0.25 * k, 'Đang dựng sân'))]); show.render(); say(1, 'Xong');

  const tags = [$('tag0'), $('tag1')], at = {}; let tuner, n = 0, ms = 0; const count = () => { n = ms = 0; $('fps').textContent = 'Đang đo tốc độ'; }, tune = () => { tuner = createTuner(() => stage.scale, stage.quality); count(); };
  const room = () => { const p = $('panel').getBoundingClientRect(), h = innerHeight, w = innerWidth, side = p.height > h * 0.6 && p.width < w * 0.6; show.pad($('top').getBoundingClientRect().bottom / h, side ? 0.09 : (h - p.top) / h + 0.045, side ? (w - p.left) / w : 0); };
  addEventListener('resize', room); new ResizeObserver(room).observe($('panel'));
  group('see', [['both', 'Cạnh nhau'], ['old', 'Bản cũ'], ['new', 'Bản mới']], (k) => { show.see(k); tune(); }, 'both');
  group('eye', [['0', 'Nhìn gần'], ['1', 'Góc game']], (k) => { show.zoom(+k); count(); }, '0');
  group('acts', Object.entries(ACTS), (k) => show.choose(k), calm ? 'idle' : 'auto'); show.choose(calm ? 'idle' : 'auto');
  const c = stage.renderer.domElement; let px = 0, py = 0, id = null; c.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(id); }); c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; show.drag((e.clientX - px) * 0.009, (e.clientY - py) * 0.004); px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, (e) => { if (e.pointerId === id) id = null; });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show.drag(e.key === 'ArrowLeft' ? -0.12 : 0.12, 0); });
  document.body.classList.add('ready'); room(); tune(); let last = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const raw = now - last; if (raw < 10) return; last = now; if (raw < 400) { tuner(raw); n++; ms += raw; if (ms > 1500) { $('fps').textContent = `${Math.round((n * 1000) / ms)} hình/giây`; n = ms = 0; } }
    show.step(Math.min(raw / 1000, 0.05)); show.render(); tags.forEach((el, i) => { const p = show.spot(i, at); el.hidden = !p; if (p) el.style.transform = `translate(${(p.x * innerWidth).toFixed(1)}px,${(p.y * innerHeight).toFixed(1)}px) translate(-50%,8px)`; });
  });
}
start().catch((e) => { console.error(e); $('bar').hidden = true; $('wait').textContent = navigator.onLine === false ? 'Mất mạng rồi. Bạn mở lại trang khi có mạng nhé.' : 'Máy này chưa dựng được cảnh 3D. Bạn thử mở bằng Chrome mới nhất nhé.'; });
