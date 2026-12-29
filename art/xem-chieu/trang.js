// Trang xem thử chiêu của năm tướng: bản đang chơi rồi tới bản mới, cùng một luật, cùng một máy quay. Chọn tới tướng nào thì tải của tướng ấy
import { buildStage } from '../../src/view/stage.js';
import { createCloset } from '../../src/view/closet.js';
import { FIGURES } from '../../src/view/figures.js';
import { createStore } from '../../src/view/kho.js';
import { createTuner } from '../../src/view/tuner.js';
import { buildCutscenes } from '../../src/view/cutscene.js';
import { OPT } from '../../src/view/glsl.js';
import { KITS } from '../../src/sim/data.js';
import { ACT, createShow } from './dien.js';

const $ = (id) => document.getElementById(id), WHO = { ho: 'Hố Đen', hoa: 'Họa Sư', giong: 'Gióng', 'giong+': 'Gióng cưỡi ngựa', son: 'Sơn Tinh', thuy: 'Thủy Tinh' }, FOE = (id) => (id === 'son' ? 'thuy' : 'son'), nap = (ms) => new Promise((ok) => setTimeout(ok, ms)); OPT.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (k, text) => { $('bar').value = k; $('wait').textContent = `${text} ${Math.round(k * 100)}%`; };
const title = (hero, k) => (k === 'atk' ? 'Đánh thường' : (k === 'phim' ? 'Phim: ' : '') + (hero === 'giong+' ? KITS.giong.ride : KITS[hero])[k === 'phim' ? 'f' : k].name);
let done = 0, want = 1; { const raw = globalThis.fetch.bind(globalThis); globalThis.fetch = async (...a) => { const r = await raw(...a); done++; return r; }; }

function group(id, list, pick, first) { // một hàng nút chọn một
  const box = $(id); box.replaceChildren(); for (const [k, text] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.id = `${id}-${k}`; b.setAttribute('aria-pressed', k === first); b.onclick = () => { for (const o of box.children) o.setAttribute('aria-pressed', o === b); pick(k); }; box.append(b); }
}
async function start() {
  const stage = buildStage(), cuts = buildCutscenes(stage), closet = createCloset(() => {}), show = createShow(stage, (id, moi) => (moi ? closet.make(id) : FIGURES[id]()), {}, FOE, cuts), store = createStore({ fx: show.sides.moi.fx, cuts, stage });
  // Đủ đồ của một tướng: người, đối thủ và bộ hiệu ứng
  async function ready(id, tell) { const pair = [id, FOE(id)]; done = 0; want = 8 + (id === 'thuy' ? 7 : 4) + (store.live.has('chung') ? 0 : 5); closet.want(...pair); store.want(id); const from = performance.now(); while (!store.ready || !pair.every(closet.has)) { tell(Math.min(1, done / want)); if (performance.now() - from > 90000) throw new Error('mạng'); await nap(120); store.settle(); } store.settle(); }
  let hero = 'ho', wish = hero, skill = 'x', busy = false; await ready('ho', (k) => say(0.7 * k, 'Đang tải'));
  say(0.72, 'Đang dựng sân'); const cool = show.sides.cu.fx.warm(); stage.cam.position.set(0, 2, 9); stage.cam.lookAt(0, 1, 0);
  await Promise.all([stage.compile(stage.scene), stage.compilePost(), stage.bake((k) => say(0.72 + 0.25 * k, 'Đang dựng sân'))]); cool();

  // Đếm riêng tốc độ của từng bản để so ngay trên máy đang xem
  let rate; const zero = () => { rate = { cu: [0, 0], moi: [0, 0] }; }, speed = () => { const r = (k) => (rate[k][1] > 800 ? Math.round((rate[k][0] * 1000) / rate[k][1]) : '…'); $('fps').textContent = `Cũ ${r('cu')} · Mới ${r('moi')} hình/giây`; }; zero();
  let tuner; const tune = () => { tuner = createTuner(() => stage.scale, stage.quality); }, NOTE = $('note').textContent;
  show.onTurn((ver, k) => { $('ver').textContent = ver === 'cu' ? 'Bản cũ' : 'Bản mới'; $('ver').className = ver; $('name').textContent = title(hero, k); speed(); });
  const room = () => { const p = $('panel').getBoundingClientRect(), h = innerHeight, w = innerWidth, side = p.height > h * 0.6 && p.width < w * 0.6; show.pad(side ? 0 : $('top').getBoundingClientRect().bottom / h * 0.6, side ? 0 : (h - p.top) / h, side ? (w - p.left) / w : 0); };
  addEventListener('resize', room); new ResizeObserver(room).observe($('panel'));
  const acts = () => { const L = Object.keys(ACT[hero]).filter((k) => k !== 'phim' || cuts.has(hero === 'giong' ? 'mount' : hero.replace('+', ''))); if (!L.includes(skill)) skill = 'z'; group('acts', L.map((k) => [k, title(hero, k)]), (k) => { skill = k; show.pick(k); }, skill); show.who(hero); show.pick(skill); zero(); };
  const mark = (k) => { for (const b of $('who').children) b.setAttribute('aria-pressed', b.id === `who-${k}`); };
  group('who', Object.entries(WHO), async (k) => {
    wish = k; if (k === hero && !busy) return; const id = k.replace('+', ''); busy = true;
    try { await ready(id, (q) => { if (wish === k) $('note').textContent = `Đang tải ${WHO[k]} ${Math.round(q * 100)}%`; }); if (wish !== k) return; hero = k; if (skill === 'atk') skill = 'z'; acts(); tune(); $('note').textContent = NOTE; busy = false; }
    catch (e) { console.warn(e); if (wish !== k) return; busy = false; mark(hero); $('note').textContent = `Chưa tải được ${WHO[k]}. Bạn bấm lại khi mạng khỏe hơn nhé.`; }
  }, hero);
  group('show', [['both', 'Cũ rồi mới'], ['cu', 'Bản cũ'], ['moi', 'Bản mới']], (k) => show.show(k), 'both');
  group('side', [['0', 'Mình đánh'], ['1', 'Bị đánh']], (k) => show.side(k), '0');
  group('ground', [['toi', 'Sơn mài'], ['sang', 'Tranh giấy'], ['sao', 'Trời sao']], (k) => show.ground(k), 'toi');
  const slow = $('slow'); slow.onclick = () => { const on = slow.getAttribute('aria-pressed') !== 'true'; slow.setAttribute('aria-pressed', on); show.pace(on ? 0.35 : 1); };
  const c = stage.renderer.domElement; let px = 0, py = 0, id = null; c.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(id); }); c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; show.drag((e.clientX - px) * -0.008, (e.clientY - py) * 0.004); px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, (e) => { if (e.pointerId === id) id = null; });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show.drag(e.key === 'ArrowLeft' ? 0.12 : -0.12, 0); });
  document.body.classList.add('ready'); room(); tune(); show.show('both'); acts(); let last = performance.now();
  stage.renderer.setAnimationLoop((now) => {
    const raw = now - last; if (raw < 10) return; last = now; if (raw < 400) { tuner(raw); const r = rate[show.ver]; if (show.age > 8) { r[0]++; r[1] += raw; } }
    show.step(Math.min(raw / 1000, 0.05)); show.render();
  });
}
start().catch((e) => { console.error(e); $('bar').hidden = true; $('wait').textContent = navigator.onLine === false || e.message === 'mạng' ? 'Mạng yếu quá nên chưa tải xong. Bạn mở lại trang khi có mạng nhé.' : 'Máy này chưa dựng được cảnh 3D. Bạn thử mở bằng Chrome mới nhất nhé.'; });
