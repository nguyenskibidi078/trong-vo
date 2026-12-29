// Trang xem thử chiêu của Thủy Tinh: bản đang chơi rồi tới bản dựng bằng Blender, cùng một luật, cùng một máy quay
import { buildStage } from '../../src/view/stage.js';
import { FIGURES } from '../../src/view/figures.js';
import { inflate, texture, unpack } from '../../src/view/flesh.js';
import { thuyTinhMoi } from '../../src/view/thuy.js';
import { createNuoc, loadWater } from '../../src/view/nuoc.js';
import { createTuner } from '../../src/view/tuner.js';
import { OPT } from '../../src/view/glsl.js';
import { FULL, NAME, createShow } from './dien.js';

const $ = (id) => document.getElementById(id), SIZES = __SIZES__, total = Object.values(SIZES).reduce((a, b) => a + b, 0); let got = 0; OPT.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (k, text) => { $('bar').value = k; $('wait').textContent = `${text} ${Math.round(k * 100)}%`; };
// Mạng yếu đứt giữa chừng thì kéo lại, tối đa bốn lần
async function pull(name, tries = 4) {
  let had = 0; try {
    const r = await fetch(name); if (!r.ok) throw new Error(`${name}: ${r.status}`); if (!r.body) { const b = await r.arrayBuffer(); got += b.byteLength; return b; }
    const parts = [], reader = r.body.getReader(); for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); had += value.length; got += value.length; say(Math.min(0.7, (0.7 * got) / total), 'Đang tải'); } return new Blob(parts).arrayBuffer();
  } catch (e) { got -= had; if (tries <= 1) throw e; await new Promise((ok) => setTimeout(ok, 1200)); return pull(name, tries - 1); }
}
// Trang chia sẻ không nhận tệp nhị phân lạ, nên lưới được gói thành chữ
const words = async (name) => Uint8Array.from(atob(JSON.parse(new TextDecoder().decode(await pull(name)))), (c) => c.charCodeAt(0)), get = (name) => (name.endsWith('.bin') ? words(name.replace('.bin', '.json')) : pull(name));
const picture = async (name, srgb) => texture(await createImageBitmap(new Blob([await pull(name)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), srgb);

function group(id, list, pick, first) { // một hàng nút chọn một
  const box = $(id); for (const [k, text] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.id = `${id}-${k}`; b.setAttribute('aria-pressed', k === first); b.onclick = () => { for (const o of box.children) o.setAttribute('aria-pressed', o === b); pick(k); }; box.append(b); }
}
async function start() {
  const files = Promise.all([loadWater(get), words('thuy.json'), picture('thuy-mau.webp', true), picture('thuy-noi.webp'), picture('thuy-chat.webp')]), stage = buildStage(); const [water, bin, color, bump, stuff] = await files;
  say(0.72, 'Đang dựng sân'); const figs = { cu: FIGURES.thuy(), moi: thuyTinhMoi(unpack(await inflate(bin)), { color, bump, stuff }), son: FIGURES.son() }, show = createShow(stage, figs, (T) => createNuoc(water, T)), { cu, moi } = show.kits;
  const cool = cu.fx.warm(), spare = moi.kit.warm(); for (const o of spare) { o.visible = true; stage.scene.add(o); } for (const F of Object.values(figs)) F.root.visible = true; cu.g.visible = moi.g.visible = true; stage.cam.position.set(0, 2, 9); stage.cam.lookAt(0, 1, 0);
  await Promise.all([stage.compile(stage.scene), stage.compilePost(), stage.bake((k) => say(0.72 + 0.25 * k, 'Đang dựng sân'))]); cool(); for (const o of spare) stage.scene.remove(o);

  // Đếm riêng tốc độ của từng bản để so ngay trên máy đang xem
  const rate = { cu: [0, 0], moi: [0, 0] }, speed = () => { const r = (k) => (rate[k][1] > 800 ? Math.round((rate[k][0] * 1000) / rate[k][1]) : '…'); $('fps').textContent = `Cũ ${r('cu')} · Mới ${r('moi')} hình/giây`; };
  let tuner; const tune = () => { tuner = createTuner(() => stage.scale, stage.quality); };
  show.onTurn((ver, skill) => { $('ver').textContent = ver === 'cu' ? 'Bản cũ' : 'Bản mới'; $('ver').className = ver; $('name').textContent = FULL[skill]; speed(); });
  const room = () => { const p = $('panel').getBoundingClientRect(), h = innerHeight, w = innerWidth, side = p.height > h * 0.6 && p.width < w * 0.6; show.pad(side ? 0 : $('top').getBoundingClientRect().bottom / h * 0.6, side ? 0 : (h - p.top) / h, side ? (w - p.left) / w : 0); };
  addEventListener('resize', room); new ResizeObserver(room).observe($('panel'));
  group('show', [['both', 'Cũ rồi mới'], ['cu', 'Bản cũ'], ['moi', 'Bản mới']], (k) => show.show(k), 'both');
  group('acts', Object.entries(NAME), (k) => show.pick(k), 'v');
  group('side', [['0', 'Mình đánh'], ['1', 'Bị đánh']], (k) => show.side(k), '0');
  group('ground', [['toi', 'Nền tối'], ['sang', 'Nền sáng']], (k) => show.ground(k), 'toi');
  const slow = $('slow'); slow.onclick = () => { const on = slow.getAttribute('aria-pressed') !== 'true'; slow.setAttribute('aria-pressed', on); show.pace(on ? 0.35 : 1); };
  const c = stage.renderer.domElement; let px = 0, py = 0, id = null; c.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(id); }); c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; show.drag((e.clientX - px) * -0.008, (e.clientY - py) * 0.004); px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, (e) => { if (e.pointerId === id) id = null; });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show.drag(e.key === 'ArrowLeft' ? 0.12 : -0.12, 0); });
  document.body.classList.add('ready'); room(); tune(); show.show('both'); show.pick('v'); let last = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const raw = now - last; if (raw < 10) return; last = now; if (raw < 400) { tuner(raw); const r = rate[show.ver]; if (show.age > 8) { r[0]++; r[1] += raw; } }
    show.step(Math.min(raw / 1000, 0.05)); show.render();
  });
}
start().catch((e) => { console.error(e); $('bar').hidden = true; $('wait').textContent = navigator.onLine === false ? 'Mất mạng rồi. Bạn mở lại trang khi có mạng nhé.' : 'Máy này chưa dựng được cảnh 3D. Bạn thử mở bằng Chrome mới nhất nhé.'; });
