// Ba màn ngoài trận của mỗi tướng: ra sân, cú hạ gục quay chậm, ăn mừng. Mỗi tướng một tệp canh-*.js; tệp này lo thứ tự, nhịp thời gian, máy quay lúc hạ gục và bảng tên
import * as THREE from 'three';
import { KITS, TICK } from '../sim/data.js';
import { OPT, U } from './glsl.js';
import { LORE } from './lore.js';
import { pose } from './moves.js';
import cao from './canh-cao.js';
import giong from './canh-giong.js';
import ho from './canh-ho.js';
import hoa from './canh-hoa.js';
import loi from './canh-loi.js';
import ly from './canh-ly.js';
import son from './canh-son.js';
import thuy from './canh-thuy.js';
import thuyLong from './canh-long.js';
import sonLua from './canh-nham.js';
import giongNga from './canh-nga.js';
import hoNguyet from './canh-nguyet.js';
import hoaDiep from './canh-diep.js';
import loiTrong from './canh-sam.js';
import caoQuy from './canh-quy.js';
import lyBach from './canh-bach.js';
import { khoac } from './quyen.js';
import { BO, CAP, mac } from './trangphuc.js';

export const CANH = { thuy, hoa, ho, giong, son, loi, cao, ly, 'thuy-long': thuyLong, 'son-lua': sonLua, 'giong-nga': giongNga, 'ho-nguyet': hoNguyet, 'hoa-diep': hoaDiep, 'loi-trong': loiTrong, 'cao-quy': caoQuy, 'ly-bach': lyBach };
export const REELS = Object.fromEntries(Object.entries(CANH).map(([id, c]) => [id, c.phim]));
// Số nhịp dành cho màn ra sân của hai tướng. Hai máy cùng tính ra một số nên online vẫn khớp
export const showOf = (...ids) => ids.reduce((n, id) => n + Math.round((CANH[id]?.vao ?? 0) * TICK), 0);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, V = () => new THREE.Vector3();
// Hạ gục: trúng đòn thì đứng hình mấy khung, rồi thời gian trôi chậm bằng một phần mười, rồi ập về
const HA = { dung: 0.08, cham: 1.45, len: 2.25 }, nhip = (t) => (t < HA.dung ? 0 : mix(0.085, 1, ss(HA.cham, HA.cham + 0.22, t)));

export function createCanh({ cuts, fx, sound, color }) {
  const box = document.createElement('div'); box.id = 'ten'; box.hidden = true; box.innerHTML = '<b></b><span></span><i></i>'; document.body.append(box);
  let mode = null, t = 0, on = null, order = [], win = 0, mine = true, dark = 0, went = false; const v = V(), k = V(), d = V(), r = V(), p = V(), l = V(), a = V(), b = V(), from = V(), see = V();
  const name = (id, text, side, bo) => { box.style.setProperty('--c', color[id]); box.children[0].textContent = KITS[id].name; box.children[1].textContent = text; box.className = side; khoac(box, bo); box.hidden = false; }, hush = () => { box.hidden = true; };
  const roll = (id, hero, foe, me) => { if (on) cuts.end(); on = id; sound.cut(cuts.start(hero, foe, id, me), id); };
  const phim = (i, id, k, ...F) => { const b = mac(i, id); return b !== id && cuts.has(`${b}:${k}`) && F[0].bo === b ? b : id; }; // trang phục có phim riêng thì chiếu phim ấy, độ dài ra sân phải bằng bản thường để online khớp nhịp
  const du = (reel, ...F) => cuts.has(reel) && F.every((o) => o.rig); // mạng chậm, người chưa tải xong khớp xương thì chưa chiếu được phim
  let tay = null; const drop = () => { if (on) cuts.end(); on = null; if (tay) { tay.hide.hold = false; tay = null; } }; // tay: kẻ thua đang buông vũ khí
  return {
    get on() { return mode; }, get film() { return !!on; }, get pace() { return mode === 'ha' ? nhip(t) : 1; },
    // Ra sân: địch trước, mình sau, để hết màn là máy quay đã ở phía mình. at: số giây từ đầu trận
    vao(m, men, ME, at, cam, post) {
      if (mode !== 'vao') { mode = 'vao'; order = [1 - ME, ME].filter((i) => CANH[m.f[i].id]); }
      let i = 0; while (i < order.length - 1 && at >= CANH[m.f[order[i]].id].vao) at -= CANH[m.f[order[i++]].id].vao;
      const n = order[i], id = m.f[n].id, bo = n === undefined ? id : phim(n, id, 'vao', men[n].fig), reel = `${bo}:vao`; if (n === undefined) return null;
      const key = reel + n; if (went !== key) { went = key; hush(); drop(); men.forEach((M, j) => { const f = m.f[j]; M.fig.root.position.set(f.x, 0, f.z); }); if (du(reel, men[n].fig, men[1 - n].fig)) roll(reel, men[n].fig, men[1 - n].fig, n === ME); }
      if (at > CANH[id].vao * 0.62 && box.hidden) bo === id ? name(id, LORE[id][0], n === ME ? 'minh' : 'dich') : name(id, `${BO[bo].ten}, ${CAP[BO[bo].cap].ten}`, n === ME ? 'minh' : 'dich', bo);
      if (on) return cuts.update(at, cam, post);
      const F = men[n].fig, e = m.f[1 - n], w = at / CANH[id].vao; p.copy(F.root.position); d.set(e.x - p.x, 0, e.z - p.z).normalize(); r.set(-d.z, 0, d.x); men[1 - n].fig.root.visible = false; F.root.visible = true; F.root.rotation.set(0, Math.atan2(d.x, d.z), 0); pose(F, { rest: 1 - ss(0.5, 0.8, w) }, U.uTime.value); // bộ hiệu ứng chưa về kịp thì máy quay chỉ lướt quanh người
      cam.position.copy(p).addScaledVector(d, 3.6 - 0.5 * w).addScaledVector(r, 1.4 - 2 * w).setY(0.7 + 0.5 * w); cam.up.set(0, 1, 0); cam.lookAt(l.copy(p).setY(1.15)); cam.fov = 44; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); post.uBars.value = 1; return null;
    },
    // Hạ gục rồi ăn mừng. ko: có người gục thật, hết giờ thì bỏ qua phần quay chậm
    ha(m, men, ME, who, ko, cam) {
      mode = ko ? 'ha' : 'mung'; t = 0; win = who; mine = who === ME; went = false; dark = U.uDark.value; from.copy(cam.position); cam.getWorldDirection(see).multiplyScalar(6).add(cam.position);
      k.copy(men[who].fig.root.position); v.copy(men[1 - who].fig.root.position); d.copy(v).sub(k).setY(0); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize(); r.set(-d.z, 0, d.x); if (from.clone().sub(v).dot(r) < 0) r.negate(); // quay vòng từ phía máy quay đang đứng
      if (ko) { const b = mac(who, m.f[who].id); (CANH[fx.kit(b) ? b : ''] ?? CANH[m.f[who].id])?.ha?.(fx, v, d); }
    },
    // Trả về 'song' lúc còn vẽ người thật trên sân, còn lại là đang chiếu phim. xong: tới lúc hiện bảng điểm
    chay(m, men, dt, cam, post) {
      t += dt; const L = men[1 - win].fig, W = men[win].fig, id = m.f[win].id, bo = phim(win, id, 'mung', W);
      if (mode === 'ha') {
        const q = clamp(t / HA.cham), far = k.distanceTo(v), near = far < 7 ? 1 : 0; p.copy(L.root.position); v.lerp(p, 1 - Math.exp(-dt * 9)); const an = mix(0.35, 1.75, ss(0, 1, q)) + 0.25 * ss(HA.cham, HA.len, t), R = mix(3.7, 2.55, ss(0, 0.7, q)) + 1.3 * ss(HA.cham, HA.len, t);
        a.copy(v).addScaledVector(d, near ? -Math.min(far, 3) * 0.26 : 0); b.copy(a).addScaledVector(d, -Math.cos(an) * R).addScaledVector(r, Math.sin(an) * R).setY(Math.max(0.35, mix(1.5, 0.55, ss(0, 0.6, q)) + 0.4 * v.y)); l.copy(a).setY(1.0 + 0.55 * v.y); const e = ss(0, 0.24, t);
        cam.position.lerpVectors(from, b, e); l.lerpVectors(see, l, e); cam.up.set(0, 1, 0); cam.lookAt(l); if (!OPT.calm) cam.rotateZ(0.09 * Math.sin(Math.PI * q) * (1 - ss(HA.cham, HA.len, t))); cam.fov = mix(62, 44, e); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        U.uDark.value = 0.55 * ss(0, 0.2, t) * (1 - ss(HA.cham, HA.cham + 0.3, t)); post.uBars.value = ss(0, 0.2, t);
        if (t < HA.len) return 'song'; mode = 'mung'; t = 0; U.uDark.value = dark;
      }
      if (mode === 'mung') {
        const reel = `${bo}:mung`; if (!on && !du(reel, W, L)) { mode = 'cho'; return 'song'; }
        if (on !== reel) { fx.clear(); men.forEach((M) => { M.fig.root.scale.setScalar(1); M.fig.root.visible = true; }); roll(reel, W, L, mine); tay = L.rig ?? null; if (tay) tay.hide.hold = true; } if (t > 0.9 && box.hidden && t < CANH[bo].mung) name(id, CANH[bo].cau, 'thang', bo === id ? '' : bo); if (t >= CANH[bo].mung) hush();
        cuts.update(t, cam, post); return 'phim';
      }
      return 'song';
    },
    get xong() { return mode === 'cho' || (mode === 'mung' && !!on && t >= (CANH[on.split(':')[0]]?.mung ?? 0)); },
    skip() { hush(); if (mode === 'ha') t = HA.len; else if (mode === 'mung') t = Math.max(t, 90); },
    end() { hush(); drop(); if (mode === 'ha') U.uDark.value = dark; mode = null; went = false; },
  };
}
