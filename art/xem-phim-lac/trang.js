// Trang xem riêng phim Trảm Tam Yêu: xem, xem lại, xem chậm, dừng hình, và đứng ngắm Lạc Long Quân
import { buildStage } from '../../src/view/stage.js';
import { createTuner } from '../../src/view/tuner.js';
import { OPT } from '../../src/view/glsl.js';
import * as sound from '../../src/view/sound.js';
import { dungPhim } from './dung.js';

const $ = (id) => document.getElementById(id), say = (k, text) => { $('bar').value = k; $('wait').textContent = `${text} ${Math.round(k * 100)}%`; }; OPT.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let luc = 'mở cảnh 3D', mat = false; const nho = (f) => { try { return f(sessionStorage); } catch { return false; } };
async function start() {
  const stage = buildStage(), canvas = stage.renderer.domElement; canvas.addEventListener('webglcontextlost', () => { mat = true; }); luc = 'tải đồ'; sound.need('lac');
  const P = await dungPhim(stage, (k) => say(0.7 * k, 'Đang tải')); say(0.72, 'Đang dựng cảnh'); luc = 'dựng cảnh'; const cool = P.am(); stage.cam.position.set(0, 2, 9); stage.cam.lookAt(0, 1, 0);
  await Promise.all([stage.compile(stage.scene), stage.compilePost(), stage.bake((k) => say(0.72 + 0.14 * k, 'Đang dựng cảnh'))]); cool?.(); say(0.9, 'Đang dựng cảnh'); await stage.taste(stage.scene);
  let cham = false, dung = false, pad = {}, xong = false; const body = document.body, phim = () => P.cheDo === 'phim';
  const room = () => { const b = $('panel').getBoundingClientRect(), t = $('top').getBoundingClientRect(), h = innerHeight; pad = phim() ? {} : { tren: (t.bottom / h) * 0.5, duoi: (h - b.top) / h }; };
  const nut = (id, on) => $(id).setAttribute('aria-pressed', on), khuon = () => { body.classList.toggle('chieu', phim() && !xong && P.t >= 0); body.classList.toggle('ngam', !phim()); body.classList.toggle('het', phim() && xong); nut('dung', dung); nut('ngam', !phim()); $('play').textContent = P.t < 0 && phim() && !xong ? 'Xem phim' : 'Xem lại'; room(); };
  const chay = () => { sound.wake(); sound.still(); dung = false; xong = false; P.chay(); if (!cham) sound.cut('lac+', 'lac'); khuon(); };
  $('play').onclick = $('to').onclick = chay;
  $('cham').onclick = () => { cham = !cham; nut('cham', cham); sound.still(); if (phim()) chay(); };
  $('dung').onclick = () => { if (!phim() || xong || P.t < 0) return; dung = !dung; if (dung) sound.still(); khuon(); };
  $('ngam').onclick = () => { sound.wake(); sound.still(); dung = false; if (phim()) { xong = false; P.ngam(); khuon(); } else chay(); };
  let gan = false; $('gan').onclick = () => { gan = !gan; nut('gan', gan); P.lai(gan ? 2 : 1); }; $('nong').oninput = (e) => P.kiem(+e.target.value); P.kiem(+$('nong').value);
  $('tieng').onclick = () => { sound.wake(); nut('tieng', sound.toggle()); };
  let id = null, px = 0, py = 0; canvas.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; canvas.setPointerCapture(id); }); canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; if (!phim()) P.xoay((e.clientX - px) * 0.008, (e.clientY - py) * 0.005); px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (e.pointerId === id) id = null; });
  addEventListener('keydown', (e) => { if (e.target.closest?.('button,input')) return; if (e.key === ' ') { e.preventDefault(); if (phim() && !xong && P.t >= 0) $('dung').onclick(); else chay(); } else if (!phim() && /^Arrow(Left|Right)$/.test(e.key)) P.xoay(e.key === 'ArrowLeft' ? 0.14 : -0.14, 0); });
  addEventListener('resize', room); document.addEventListener('visibilitychange', () => { sound.hush(document.hidden); });
  nho((q) => q.removeItem('thu')); luc = 'chiếu phim'; P.ngam(); body.classList.add('ready', 'cho'); khuon(); $('to').focus({ preventScroll: true });
  const tuner = createTuner(() => stage.scale, stage.quality); let last = performance.now();
  stage.renderer.setAnimationLoop((now) => { const raw = now - last; if (raw < 7) return; last = now; if (raw < 400) tuner(raw); if (body.classList.contains('cho') && phim()) { body.classList.remove('cho'); khuon(); } if (dung || (phim() && xong)) return; if (P.nhip(Math.min(raw / 1000, 0.05) * (cham && phim() ? 0.3 : 1), pad)) { xong = true; khuon(); } P.ve(); });
  globalThis.__phim = P; // máy chụp thử dùng
}
start().catch((e) => {
  console.error(e); if (mat && nho((q) => { if (q.getItem('thu')) return false; q.setItem('thu', '1'); return true; })) return location.reload(); // card hình bị thu hồi giữa lúc tải: tự mở lại đúng một lần
  $('bar').hidden = true; const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info');
  $('wait').textContent = navigator.onLine === false ? 'Mạng yếu quá nên chưa tải xong. Bạn mở lại trang khi có mạng nhé.' : !gl ? 'Trình duyệt này chưa bật 3D. Bạn thử mở bằng Chrome mới nhất nhé.' : mat ? 'Máy vừa hết chỗ cho hình 3D. Bạn đóng bớt ứng dụng rồi mở lại trang nhé.' : 'Trang bị lỗi khi đang dựng. Bạn chụp màn hình này gửi lại để sửa nhé.';
  const p = $('loi'); p.hidden = false; p.textContent = `Lỗi lúc ${luc}: ${String(e?.message ?? e).slice(0, 160)}${gl ? ` (${String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 60)})` : ''}`;
});
