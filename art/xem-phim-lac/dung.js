// Dựng cảnh xem riêng phim Trảm Tam Yêu: sân thật, hai nhân vật thật, khói lửa thật của game. Trang xem và máy chụp thử trong Node dùng chung tệp này
import * as THREE from 'three';
import { U } from '../../src/view/glsl.js';
import { buildEffects } from '../../src/view/effects.js';
import { KITS } from '../../src/view/kits.js';
import { MOI } from '../../src/view/heroes.js';
import { inflate, texture, unpack } from '../../src/view/flesh.js';
import { image, pull } from '../../src/view/assets.js';
import { createShade, tint } from '../../src/view/light.js';
import { pose } from '../../src/view/moves.js';
import { createMatch, idle, step } from '../../src/sim/match.js';
import { LITE } from '../../src/view/prefs.js';
import { buildTramYeu } from '../../src/view/phim-lac.js';
import { moYeu } from '../../src/view/yeu.js';

export const LAU = 7.0, DICH = 'son'; const PI = Math.PI, VO = { uu: () => 0, tries: 6 }, CHO = [[0, 4.5], [0, -4.5]];
export async function dungPhim(stage, tell = () => {}) {
  let xong = 0; const TONG = 20, dem = async (p) => { const r = await p; tell(Math.min(1, ++xong / TONG)); return r; }, bin = async (n) => inflate(await dem(pull(n, VO))), anh = async (n, srgb, rong = 0) => texture(await dem(image(n, rong, VO)), srgb);
  const nguoi = async (id) => { const [raw, color, bump, stuff] = await Promise.all([bin(`tuong/${id}.bin`), anh(`tuong/${id}-mau.webp`, true), anh(`tuong/${id}-noi.webp`, false, LITE ? 512 : 0), anh(`tuong/${id}-chat.webp`, false)]); const f = MOI[id](unpack(raw), { color, bump, stuff }); f.root.visible = false; return f; };
  const Kc = KITS.chung, bins = {}, texs = {}; const { scene, cam, post } = stage, base = scene.children.filter((o) => o.isMesh && o.visible);
  const [hero, foe, ngu, ho, moc, rong] = await Promise.all([nguoi('lac'), nguoi(DICH), ...['ngu', 'ho', 'moc'].map(async (k) => moYeu(await bin(`fx/yeu-${k}.bin`))), anh('fx/lac-duong.webp', false), ...Kc.bin.map(async (n) => { bins[n] = await bin(`fx/${n}.bin`); }), ...Kc.tex.map(async ([n, srgb, rep]) => { const t = texs[n] = await anh(`fx/${n}.webp`, srgb); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; })]);
  const g = new THREE.Group(); scene.add(g, hero.root, foe.root); const fx = buildEffects(g), make = Kc.make({ bin: (n) => bins[n], tex: (n) => texs[n] }); for (const k in make) { fx.build(k, make[k]); fx.install(k); }
  const phim = buildTramYeu({ scene, base, fx, kho: { ngu, ho, moc }, rong }), shade = createShade(stage.renderer), m = createMatch(DICH, 'thuy'); while (m.phase === 'ready') step(m, [idle(), idle()]); m.events.length = 0; m.f.forEach((f, i) => Object.assign(f, { x: 99, z: 99 * (i ? 1 : -1) })); // trận giả chỉ để khói lửa có nhịp mà chạy
  U.uBias.value.set(0, -999, -999); let t = -1, time = 2, cheDo = 'phim', quay = 0.35, cao = 0.02, gan = 1, nong = 0.75, nghi = 0;
  const dat = () => { hero.root.position.set(CHO[0][0], 0, CHO[0][1]); hero.root.rotation.set(0, PI, 0); foe.root.position.set(CHO[1][0], 0, CHO[1][1]); foe.root.rotation.set(0, 0, 0); hero.root.visible = foe.root.visible = true; };
  const dung = () => { if (t >= 0) { phim.end(); stage.clearPost(); stage.main.scene = scene; cam.clearViewOffset(); } t = -1; fx.clear(); U.uBias.value.set(0, -999, -999); };
  const api = {
    hero, foe, phim, fx, dung, dat, get t() { return t; }, get cheDo() { return cheDo; },
    chay() { dung(); cheDo = 'phim'; dat(); phim.start(hero, foe, true); t = 0; nghi = 0; },
    ngam() { dung(); cheDo = 'ngam'; dat(); foe.root.visible = false; hero.root.position.set(0, 0, 0); hero.root.rotation.set(0, 0, 0); },
    xoay(dx, dy) { quay -= dx; cao = Math.min(0.9, Math.max(-0.12, cao + dy)); }, lai(k) { gan = k; }, kiem(k) { nong = k; },
    // real: tỉ lệ khung của màn hình, rong: phim quay cho khung bao rộng. Màn hẹp hơn thì mở ống kính cho đủ bề ngang
    nhip(dt, { tren = 0, duoi = 0, phai = 0 } = {}) {
      time += dt; U.uTime.value = time; const real = cam.aspect, trong = 1 - tren - duoi; cam.clearViewOffset(); let het = false;
      if (cheDo === 'phim') {
        if (t < 0) return false; t += dt; het = t >= LAU + 0.5; const W = (real * (1 - phai)) / trong, WIDE = W < 1 ? 1.3 : 1.9; cam.aspect = WIDE; stage.main.scene = phim.update(Math.min(t, LAU), cam, post) ?? scene; U.uBias.value.set(0, -999, -999); post.uBars.value = 0; cam.aspect = real;
        const nua = (Math.tan((cam.fov * PI) / 360) * Math.max(1, WIDE / W)) / trong; cam.fov = Math.min(150, (Math.atan(nua) * 360) / PI); cam.setViewOffset(1000 * real, 1000, 500 * real * phai, 500 * (duoi - tren), 1000 * real, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); phim.props.forEach((o) => o.visible && o.userData.fit?.(cam));
      } else { nghi += dt; hero.nhiet(nong); hero.xam(nong > 0.3 ? 1 : 0); pose(hero, {}, time); const W = (real * (1 - phai)) / trong, xa = (gan > 1 ? 2.0 : 3.7) * Math.max(1, (gan > 1 ? 0.6 : 0.75) / W), y = gan > 1 ? 1.55 : 1.15; cam.up.set(0, 1, 0); cam.position.set(Math.sin(quay) * Math.cos(cao) * xa, Math.max(0.15, y + Math.sin(cao) * xa), Math.cos(quay) * Math.cos(cao) * xa); cam.lookAt(0, y, 0); cam.fov = (Math.atan(Math.tan(0.34) / trong) * 360) / PI; cam.setViewOffset(1000 * real, 1000, 500 * real * phai, 500 * (duoi - tren), 1000 * real, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
      U.uFeet.value[0].copy(hero.root.position); U.uFeet.value[1].copy(foe.root.visible ? foe.root.position : hero.root.position); fx.sync(m, 0, 0, dt, dt); return het;
    },
    ve() { fx.setPx(stage.px()); tint(0, 0); shade.draw([hero.root, foe.root].filter((r) => r.visible)); stage.render(); },
    am() { const c = fx.warm(); return c; },
  };
  return api;
}
