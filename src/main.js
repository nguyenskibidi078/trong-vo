import * as THREE from 'three';
import { KITS, RULES, TICK, canUlt, hostile, tone } from './sim/data.js';
import { createMatch, idle, step } from './sim/match.js';
import { doll, prey } from './sim/skills.js';
import { BOSS, createRaid } from './sim/trum.js';
import { createBot } from './bot.js';
import { arena, createLuyen, fresh as newTap } from './luyen.js';
import { OPT, U } from './view/glsl.js';
import { buildStage } from './view/stage.js';
import { FIGURES } from './view/figures.js';
import { createCloset } from './view/closet.js';
import { createStore } from './view/kho.js';
import { HEFT } from './view/heroes.js';
import { createShade } from './view/light.js';
import { createLife } from './view/motion.js';
import { compose, createFlow, fade, lasts, pose, solve, stride } from './view/moves.js';
import { buildCutscenes } from './view/cutscene.js';
import { CUT } from './view/cutkit.js';
import { createDo } from './view/do.js';
import { buildEffects, heading, mounted } from './view/effects.js';
import { REACH, createChase } from './view/chase.js';
import { ABOUT, buildHud, COLOR } from './view/hud.js';
import * as sound from './view/sound.js';
import { TOUCH } from './view/device.js';
import { icon } from './view/icons.js';
import { SIDE, sees } from './view/touchaim.js';
import { createPad } from './view/pad.js';
import { buildGuide } from './view/guide.js';
import { createTuner } from './view/tuner.js';
import { PREFS, booted, keyName } from './view/prefs.js';
import { createSettings } from './view/settings.js';
import { applyPad, createArrange } from './view/arrange.js';
import { shell } from './view/shell.js';
import { LORE } from './view/lore.js';
import * as news from './view/news.js';
import { createBar, sheet } from './view/luyen.js';
import { NEED, quest, share } from './view/quest.js';
import { createKip } from './view/kip.js';
import { cho as catGame, nhanh, thrifty, tien, yen } from './view/assets.js';
import { BO, CAP, ROI, boCua, goc, mac, nhanMa, sap, tu } from './view/trangphuc.js';
import { baoHa, thoiBao } from './view/quyen.js';
import { CANH, createCanh, showOf } from './view/canh.js';
import { createLair } from './view/trum.js';
import { report } from './view/thanh-trum.js';
import { baoDo, loot } from './view/loot.js';
import { createNhan } from './view/nhan.js';
import { conLai } from './view/roi.js';
import { createVet, dinh, giong, khoac, lanh, yeu } from './view/vet.js';
import { VER, createRoll, holdFor } from './net/roll.js';
import { findCode, linkTo, load, newCode, openRoom } from './net/room.js';
import * as nhom from './net/nhom.js';
import { createHoi } from './view/hoi.js';

const $ = (id) => document.getElementById(id), DT = 1 / TICK, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

if (!document.createElement('canvas').getContext('webgl2')) {
  document.body.innerHTML = '<div class="fail"><h1>Đông Sơn Đại Chiến</h1><p>Trình duyệt hoặc card đồ họa này không hỗ trợ WebGL2 nên game không chạy được.<br>Hãy cập nhật trình duyệt, hoặc bật tăng tốc phần cứng trong phần cài đặt.</p></div>';
  throw new Error('Không có WebGL2');
}

const stage = buildStage(), { scene, cam, post } = stage, cuts = buildCutscenes(stage), fx = buildEffects(scene), shield = createDo(scene, fx), hud = buildHud(), shade = createShade(stage.renderer), canh = createCanh({ cuts, fx, sound, color: COLOR }), vet = createVet(stage.renderer), lair = createLair({ scene, fx, stage, shade, cam, hud, sound: (name, x, z, k = 1) => { const [vol, pan] = near(x, z); sound.play(name, vol * k, pan); } });

// ---------- Màn hình chính và màn chọn tướng ----------
const pick = { me: 'thuy', foe: 'hoa', ao: '', level: 'vua', trum: false }, FACE = {}; // FACE: ảnh chân dung, chụp từ chính mô hình lúc tải
// Bot mặc gì: theo người chơi chọn, không chọn thì từ trận thứ hai cứ hai tướng lại một tướng diện đồ, mỗi trận một khác. Trận đầu và lúc mạng yếu thì mặc thường cho đỡ phải tải
let van = 0; const aoMay = (id) => tu.may(id) ?? ((van > 0 && !thrifty() && !(nhanh() && nhanh() < 3000) && (van + Object.keys(KITS).indexOf(id)) % 2 && boCua(id).find((k) => BO[k].cap === 4 && tu.co(k))) || ''), doiAo = () => { if (!room) pick.ao = aoMay(pick.foe); };
let thu = '', slot = null, cur = 'thuy', part = 'z', grow = 9; // ao: trang phục của người bên kia, thu: bộ đang ướm ở màn chọn. slot: đang chọn tướng cho ai, cur: tướng đang xem, part: chiêu đang đọc, grow: giây từ lúc Gióng vươn vai
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="M5 11h14v10H5Z"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
$('levels').innerHTML = [['de', 'Dễ'], ['vua', 'Vừa'], ['kho', 'Khó'], ['cuc', 'Cực khó']].map(([k, t]) => `<label><input type="radio" name="level" value="${k}"${pick.level === k ? ' checked' : ''}><span>${t}</span></label>`).join('');
const stat = (k) => `<p class="stat"><span><b>${k.hp}</b>máu</span><span><b>${Math.round(k.speed * 100)}%</b>tốc độ</span></p>`, moves = (id, say) => `<dl class="moves">${[...'zxcvf'].map((q, i) => `<dt>${icon(id, q)}</dt><dd><b>${(KITS[id] ?? KITS[id.slice(0, -1)].ride)[q].name}</b><span>${say(ABOUT[id][i + 1])}</span></dd>${TOUCH ? '<i></i>' : `<kbd>${keyName(PREFS.keys[q])}</kbd>`}`).join('')}</dl>`;
const shut = (id) => slot === 'me' && quest.locked(id);
const pips = () => { const q = quest.now; return `<dl>${[['com', 'Nong cơm'], ['ca', 'Nong cà']].map(([k, t]) => `<dt>${t}</dt><dd aria-hidden="true">${'<i class="on"></i>'.repeat(q[k])}${'<i></i>'.repeat(NEED[k] - q[k])}</dd><dd>${q[k]}/${NEED[k]}</dd>`).join('')}</dl>`; };
function names() {
  const r = document.documentElement.style; r.setProperty('--me', COLOR[pick.me]); r.setProperty('--foe', pick.trum ? 'var(--chan)' : COLOR[pick.foe]); const w = !!room && !room.linked; $('foe').classList.toggle('wait', w);
  $('mname').textContent = KITS[pick.me].name; $('rname').textContent = w ? 'Đang chờ' : KITS[pick.foe].name; if (FACE[pick.me]) { $('mface').src = FACE[tu.on(pick.me)] ?? FACE[pick.me]; $('rface').src = FACE[pick.trum ? 'chan' : pick.ao] ?? FACE[pick.foe]; }
  if (pick.trum) $('rname').textContent = 'Chằn Tinh'; $('rkind').textContent = pick.trum ? 'Trùm' : 'Đối thủ'; $('nhead').textContent = pick.trum ? 'Rủ bạn cùng đánh' : 'Đấu online'; if (!hoi?.on) $('invite').textContent = pick.trum ? 'Tạo phòng, tối đa 4 người' : 'Tạo phòng mời bạn';
}
// Đổi giữa màn chính và màn chọn tướng. who: 'me', 'foe', hay null là về màn chính
function choose(who, id = pick[who]) {
  const from = slot; slot = who; thu = ''; $('menu').dataset.view = who ? 'pick' : 'home'; $('home').hidden = $('setup').hidden = $('news').hidden = !!who; $('roster').hidden = $('bio').hidden = $('back').hidden = !who; $('mtitle').textContent = who ? (who === 'me' ? 'Chọn tướng' : 'Chọn đối thủ') : 'Đông Sơn Đại Chiến';
  if (who) { cur = id; part = 'z'; $('roster').innerHTML = `<legend class="sr">Các tướng</legend>${Object.keys(KITS).map((k) => `<label style="--c:${COLOR[k]}"${shut(k) ? ' class="khoa"' : ''}><input type="radio" name="hero" value="${k}"${k === cur ? ' checked' : ''}><span><img alt="" src="${FACE[k]}">${shut(k) ? LOCK : ''}<b>${KITS[k].goi ?? KITS[k].name}${shut(k) ? '<span class="sr">, chưa mở khóa</span>' : ''}</b></span></label>`).join('')}`; bio(); $('roster').querySelector(':checked').focus({ preventScroll: true }); }
  else { $('menu').style.cssText = ''; if (from) $(from === 'me' ? 'cme' : 'cfoe').focus({ preventScroll: true }); }
  shell.draw(); showcase();
}
function bio() {
  const k = KITS[cur], no = shut(cur); for (const v of ['--c', '--me', '--foe']) $('menu').style.setProperty(v, COLOR[cur]);
  $('cname').textContent = k.name; [$('ctitle').textContent, $('clore').textContent] = LORE[cur]; $('cstat').innerHTML = stat(k); $('ckit').innerHTML = [...'zxcvf'].map((q) => `<button type="button" data-q="${q}" aria-label="${k[q].name}" aria-pressed="${q === part}">${icon(cur, q)}</button>`).join(''); read(); bo();
  $('cquest').hidden = !no; if (no) $('cquest').innerHTML = `<p><b>Chưa chọn được.</b> Gióng còn bé, phải góp gạo nuôi: xong một trận được một nong cơm, thắng thì thêm một nong cà.</p>${pips()}<div class="share"><input id="pass" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Hoặc nhập mật khẩu 4 số" aria-label="Mật khẩu 4 số để mở Thánh Gióng" aria-describedby="passno"><p id="passno" role="status"></p></div>`;
  $('take').hidden = no; $('read').scrollTop = 0;
}
// Tủ trang phục của tướng đang xem. Bộ chưa có vẫn ướm thử được, chỉ không mặc vào trận
function bo() {
  const bot = slot === 'foe', L = slot ? boCua(cur).filter((k) => ROI.mo || tu.co(k)) : [], on = bot ? tu.may(cur) ?? 'tuy' : thu || tu.on(cur), B = BO[on]; $('cao').hidden = !L.length; if (!L.length) return;
  $('cao').innerHTML = `<h3>Trang phục</h3><div>${[...(bot ? ['tuy'] : []), '', ...L].map((k) => `<button type="button" data-k="${k}" data-cap="${BO[k]?.cap ?? 0}" aria-pressed="${k === on}">${k && !tu.co(k) ? LOCK : ''}${k === 'tuy' ? 'Tùy bot' : !k ? 'Bản thường' : BO[k].luoi ? CAP[BO[k].cap].ten : BO[k].ten}</button>`).join('')}</div>${B ? `<p><b>${B.luoi || !ROI.mo ? B.ten : CAP[B.cap].ten}.</b> ${B.ke}${tu.co(on) ? '' : ` Rơi khi hạ Chằn Tinh: mỗi lần ${CAP[B.cap].ti * 100}%, chậm nhất ${conLai(B.cap)} lần nữa là có một bộ ${CAP[B.cap].ten}.`}</p>` : ''}`;
}
$('cao').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (slot === 'foe') { tu.macMay(cur, k === 'tuy' ? undefined : k); if (cur === pick.foe) doiAo(); } else thu = tu.mac(cur, k) ? '' : k; bo(); names(); showcase(); if (room) tell(); hoi.hero(); $('cao').querySelector('[aria-pressed=true]')?.focus(); };
const read = () => { $('cskill').innerHTML = `<b>${KITS[cur][part].name}.</b> ${hint(ABOUT[cur]['zxcvf'.indexOf(part) + 1])}`; for (const b of $('ckit').children) b.setAttribute('aria-pressed', b.dataset.q === part); };
const hint = (s) => !TOUCH ? s : s.replace('Giữ phím', 'Giữ nút');
function take() { if (shut(cur)) return; pick[slot] = cur; if (slot === 'foe') doiAo(); names(); choose(null); if (room) tell(); hoi.hero(); }
$('cme').onclick = () => choose('me'); $('cfoe').onclick = () => choose('foe'); $('back').onclick = () => choose(null); $('take').onclick = take;
const rise = () => { choose('me', 'giong'); grow = 0; sound.play('ready_giong'); }; // Gióng vươn vai
$('cquest').oninput = ({ target }) => { $('passno').textContent = ''; if (target.value.length < 4) return; sound.wake(); if (quest.open(target.value)) rise(); else { target.value = ''; $('passno').textContent = 'Sai mật khẩu'; } };
$('ckit').onclick = (e) => { const b = e.target.closest('button'); if (b) { part = b.dataset.q; read(); } };
// Tiếng bấm chung cho mọi nút. Trình duyệt chỉ cho phát tiếng sau lần bấm đầu tiên
document.addEventListener('click', (e) => { const b = e.target.closest?.('button, input:not(#code)'); if (!b) return; sound.wake(); if (b.name !== 'hero') sound.play('tap'); }, true);
$('menu').onchange = (e) => { const { name, value } = e.target; if (name === 'mode') raidMode(value === 'trum'); if (name === 'level') { pick.level = value; hoi.level(); } if (name === 'hero') { closet.want(value); cur = value; thu = ''; part = 'z'; sound.play('pick_' + cur); bio(); showcase(); } };
$('menu').onsubmit = (e) => { e.preventDefault(); if (slot) return take(); if (!$('go').disabled) { sound.wake(); if (room || hoi.on) ready(); else if (document.activeElement === $('code')) join(); else { team = null; vao(); } } };

// ---------- Nhân vật trên sân ----------
const cast = [{}, {}, {}, {}], fit = new Set(); let men = [null, null]; // fit: tướng có đồ mới vừa về, chờ tới lúc rảnh thì thay
const store = createStore({ fx, cuts, stage }), closet = createCloset((id) => { fit.add(id); if (state === 'menu') change(); }, khoac), life = (id, fig) => (fig.live ? createLife(HEFT[id]) : null);
const fresh = () => ({ ox: 0, oy: 0, oz: 0, walk: 0, run: 0, dir: [0, 1], face: null, hurt: 0, jerk: 0, air: 0, vy: 0, fall: 0, land: 0, tumble: 0, rise: 0, guard: 0, knock: 0, parry: 0, dash: null, flip: 0, lean: 0, g: null, px: 0, py: 0, pz: 0, down: 0, pin: 0, gulp: 0, flow: createFlow() });
function dress(...ids) { vet.xoa(); lair.hide(); men.splice(ids.length).forEach((M) => { M.fig.root.visible = false; if (M.twin) M.twin.fig.root.visible = false; }); ids.forEach((id, i) => { if (men[i]) { men[i].fig.root.visible = false; men[i].fig.ghost?.(0); if (men[i].twin) men[i].twin.fig.root.visible = false; } const k = closet.has(mac(i, id)) ? mac(i, id) : id, fig = (cast[i][k] ??= closet.make(k)); /* áo chưa kéo về kịp thì mặc bản thường */ if (!fig.root.parent) scene.add(fig.root); fig.root.visible = true; fig.root.rotation.set(0, 0, 0); fig.root.scale.setScalar(1); fig.form?.(0); lanh(fig); men[i] = { fig, life: life(id, fig), ...fresh() }; if (id === 'hoa' && m) { const twin = (cast[i].twin ??= closet.make('hoa')); if (!twin.root.parent) scene.add(twin.root); twin.root.visible = false; giong(twin, fig); men[i].twin = { fig: twin, life: life('hoa', twin), ...fresh() }; } }); } // twin: hình nhân của Họa Sư, cùng một mô hình với người thật
// Màn nhận trang phục rơi từ trùm. qua: bộ vừa rơi mà chưa mở, duoc: đã mở, để ghi vào bảng cuối trận
let qua = null, duoc = null; const san = (F) => { if (F && !F.root.parent) { F.root.visible = false; scene.add(F.root); stage.compile(F.root); } return F; };
const nhan = createNhan({ stage, cuts, fx, shade, sound, make: (id) => closet.has(id) && san(cast[0][id] ??= closet.make(id)), dich: () => san(Object.values(cast[1]).find((F) => F.rig) ?? (closet.has('son') ? (cast[1].son ??= closet.make('son')) : null)), xa() { men.forEach((M) => { M.fig.root.visible = false; if (M.twin) M.twin.fig.root.visible = false; }); } });
// Đồ mới về: dựng sẵn và dịch shader ở phía sau rồi mới thay, để màn hình không khựng. Chỉ thay lúc ở màn chính, đang đánh thì giữ nguyên người đang đánh
let changing = false;
async function change() {
  if (changing) return; changing = true;
  while (fit.size && state === 'menu') {
    const [id] = fit; fit.delete(id); const fig = closet.make(id); fig.root.visible = false; fig.form?.(0); await stage.compile(fig.root); if (state !== 'menu') { fit.add(id); toss(fig); break; }
    cast.forEach((c) => { for (const k of id === 'hoa' ? [id, 'twin'] : [id]) if (c[k]) { toss(c[k]); delete c[k]; } }); cast[0][id] = fig; scene.add(fig.root); men = men.map((M) => (M && M.fig.root.parent ? M : null)); for (const M of men) if (M) M.fig.root.visible = false;
    portraits(id); $('roster').querySelector(`[value=${id}] + span img`)?.setAttribute('src', FACE[id]); if (slot) bo(); showcase();
  }
  changing = false;
}
const toss = (F) => { F.root.removeFromParent(); F.root.traverse((o) => { if (o.isMesh && !F.live) o.geometry.dispose(); }); }; // lưới của bản mới dùng chung nên không xoá
const POSE = { thuyz: ['castA', 'castB', 'castC'], thuyx: ['stir'], thuyc: ['surf'], thuyv: ['plunge'], thuyf: ['heave'], hoaz: ['unroll'], hoax: ['flick'], hoac: ['rise'], hoav: ['paint'], hoaf: ['stroke'], hoz: ['reap'], hox: ['gape'], hoc: ['slip', 'grasp'], hov: ['eclipse'], hof: ['push'], giongz: ['stabC'], giongx: ['rally'], giongc: ['wheel'], giongv: ['hurl'], giongf: ['ignite'], 'giong+z': ['sweepR', 'sweepL', 'sweepV'], 'giong+x': ['breathe'], 'giong+c': ['bound'], 'giong+v': ['wrench'], 'giong+f': ['release'], sonz: ['loose'], sonx: ['prise'], sonc: ['canter'], sonv: ['stamp'], sonf: ['uplift'], loiz: ['smite'], loix: ['summon'], loic: ['bolt', 'bolt'], loiv: ['storm'], loif: ['skyfall'], caoz: ['spray'], caox: ['toss'], caoc: ['vault'], caov: ['loft'], caof: ['oracle'], lyz: ['lungeA', 'lungeB', 'lungeC'], lyx: ['charm'], lyc: ['wrest'], lyv: ['tails'], lyf: ['howl'], lacz: ['khucA', 'khucB', 'khucC'], lacx: ['nemSat'], lacc: ['hoaRong'], lacv: ['tramA', 'gomNhat'], lacf: ['laoKiem'] };
const STAY = { canter: 0.5, bolt: 0.2, skyfall: 0.5, hoaRong: 0.3, laoKiem: 0.5 }; // dáng giữ nguyên ở mốc này cho tới khi chiêu xong rồi mới diễn nốt: còn phi ngựa thì còn ngồi trên yên
const TUNE = { thuyz: [1, 1.19, 0.79], hoc: [1, 0.8], 'giong+z': [1.06, 1.18, 0.8], loic: [1, 1.24], caoz: [1.18, 0.92], lyz: [1, 1.1, 0.88], lacz: [1, 1.08, 0.84] }, HAI = { lacv: ['lacv', 'lachop'] }; // HAI: chiêu có hai tiếng khác hẳn nhau. TUNE: // cá thứ ba to nhất nên trầm nhất; lỗ sâu lúc về trầm hơn lúc đi
const CHAIN = { thuy: ['flowR', 'flowL', 'flowS', 'flowV'], hoa: ['brushR', 'brushL', 'brushS', 'brushV'], ho: ['voidR', 'voidL', 'voidS', 'voidV'], giong: ['stabA', 'buttL', 'reapG', 'pound'], 'giong+': ['sweepR', 'sweepL', 'sweepR', 'sweepV'], son: ['hewR', 'hewL', 'hewS', 'hewV'], loi: ['maulR', 'maulL', 'whirl', 'smash'], cao: ['snapA', 'snapB', 'snapA', 'brace'], ly: ['rakeR', 'rakeL', 'twist', 'rend'], lac: ['chemR', 'chemL', 'chemS', 'chemV'] }, TRAM = ['tramA', 'tramB', 'tramC', 'tramB']; // TRAM: dáng thay nhau trong Trăm Nhát
// wu: giây lấy đà, go: đã vung
const wind = (M, key, wu) => { M.g = { key, wu, t: 0, go: false }; M.flow.cut(24); }, swing = (M, key) => { M.g = { key, wu: 0, t: 0, go: true }; M.flow.cut(42); };

const local = (f, x, z, face) => { const v = Math.hypot(x, z) || 1; return [(x * Math.cos(face) - z * Math.sin(face)) / v, (x * Math.sin(face) + z * Math.cos(face)) / v]; };
function lunge(M, f) { if (!f.force) return; const [x, z] = local(f, f.force.vx, f.force.vz, f.yaw + PI); M.dash = { t: 0, x, z }; M.g = null; M.flow.cut(34); }

const near = (x, z) => { const f = m.f[ME], dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); return [clamp(1.15 - d / 34), clamp((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (5 + d), -0.75, 0.75)]; }; // độ to và bên trái phải so với người chơi
const GAIT = { thuy: 1, hoa: 1.12, ho: 0.8, giong: 0.86, son: 0.76, loi: 0.72, cao: 0.96, ly: 1.2, lac: 0.94 };
function animate(M, f, back, dt, now, i = m.f.indexOf(f)) { // i là -1 khi vẽ hình nhân
  if (f.lag) { back = f.lag === 1 ? 0.5 + back / 2 : back / 2; dt /= 2; } // trong Nhật Thực, một nhịp sống trải ra hai nhịp hình cho mượt
  const F = M.fig, r = F.root, up = mounted(f), saddle = heading(f), jump = Math.hypot(f.x - M.px, f.y - M.py, f.z - M.pz) > 2, k = jump ? 0 : back, to = (q, goal, rate) => q + (goal - q) * (1 - Math.exp(-dt * rate)); // dịch chuyển tức thời thì không nội suy
  const ease2 = Math.exp(-dt * 14); M.ox *= ease2; M.oy *= ease2; M.oz *= ease2; // online: đoán sai chỗ đứng thì trượt dần về, không giật
  r.position.set(f.x + (M.px - f.x) * k + M.ox, Math.max(0, f.y + (M.py - f.y) * k + M.oy), f.z + (M.pz - f.z) * k + M.oz);
  r.position.y += M.rise = up && !M.up ? fx.seat[i] : to(M.rise, up || saddle !== null ? fx.seat[i] : f.id === 'thuy' && f.act?.key === 'c' ? 0.6 : 0, 24); // đứng trên lưng cá mập, ngồi trên lưng ngựa
  const v = Math.hypot(f.vx, f.vz), dead = f.hp <= 0, stun = f.stun > 0;
  if (freeze > 0 && stun && !OPT.calm) { const s = Math.min(freeze, 6) * 0.014; r.position.x += Math.sin(now * 190) * s; r.position.z += Math.cos(now * 170) * s; } // người trúng đòn run bần bật lúc hình khựng
  if (M.dash && (M.dash.t += dt) > 0.36) M.dash = null;
  const busy = f.act || stun || f.guard > 0 || M.g || M.dash, want = saddle ?? (!busy && v > 1.5 ? Math.atan2(f.vx, f.vz) : f.yaw + PI); M.face ??= want; let d = want - M.face; d = Math.atan2(Math.sin(d), Math.cos(d)); M.face += d * (1 - Math.exp(-dt * (busy ? 26 : 13)));
  // bước chân theo đúng quãng đường và hướng đi so với mặt, nên đi ngang hay lùi đều ra dáng
  M.run = to(M.run, clamp(stun || M.dash ? 0 : v / 7), M.g ? 5 : 11); if (v > 0.6) { const q = local(f, f.vx, f.vz, M.face); M.dir = M.dir.map((x, i) => to(x, q[i], 14)); } const foot = Math.floor(M.walk / PI); if (f.ground) M.walk += (dt * v * 2 * PI) / stride(M.run); if (M.run > 0.3 && Math.floor(M.walk / PI) !== foot) { const [vol, pan] = near(f.x, f.z); if (!M.hush) sound.play('step_' + tone(f), vol * M.run, pan); } M.lean = to(M.lean, busy ? 0 : clamp(d * 1.6, -1, 1) * 15 * M.run, 9);
  if (f.ground && M.fall > 3) { M.land = clamp(M.fall / 13); M.flow.cut(26); const [vol, pan] = near(f.x, f.z); if (!M.hush) sound.play('land', vol * (0.4 + 0.6 * M.land), pan, GAIT[f.id]); } M.fall = f.ground ? 0 : Math.max(0, -f.vy); M.land *= Math.exp(-dt * 8.5); M.air = to(M.air, f.ground ? 0 : 1, f.ground ? 24 : 17); if (!f.ground) M.vy = f.vy;
  M.guard = to(M.guard, f.guard > 0 ? 1 : 0, f.guard > 0 ? 38 : 13); M.knock *= Math.exp(-dt * 10); M.parry *= Math.exp(-dt * 6);
  if (M.flip && (M.flip += dt / (busy ? 0.2 : 0.44)) >= 1) M.flip = 0;
  if (i >= 0) yeu(F, f.hp / f.max, dt); M.hurt = to(M.hurt, stun ? 1 : 0, stun ? 30 : 12); M.jerk *= Math.exp(-dt * 9); M.down = to(M.down, dead ? 1 : 0, 7); M.tumble = to(M.tumble, stun && !f.ground ? 0.85 : 0, 10);
  let act = null; if (M.g) { const G = M.g; G.t += dt * (G.go && !f.act && v > 3 && G.t > 0.2 ? 1.7 : 1); // đã muốn chạy tiếp thì thu đòn nhanh hơn
    if (!G.go) { act = { key: G.key, wu: clamp(G.t / G.wu), sw: 0, h: G.t }; if (!f.act) { M.g = null; M.flow.cut(16); } } else { const sw = clamp(G.t / lasts(G.key)); act = { key: G.key, wu: 1, sw: Math.max(sw, 1e-4), a: fade(G.key, sw) }; if (sw >= 1) M.g = null; else if (f.act && sw > STAY[G.key]) G.t = STAY[G.key] * lasts(G.key); else if (!f.act && G.key === 'wrench' && sw > 0.34 && sw < 0.8) { M.g = null; M.flow.cut(12); } } } // quét trượt thì hạ tay
  const eaten = f.force?.kind === 'maw'; M.gulp = to(M.gulp, eaten ? 1 : 0, eaten ? 12 : 26); r.scale.setScalar(1 - 0.94 * M.gulp); // bị Miệng Vực nuốt thì teo lại chui vào trong
  r.visible = !(f.act?.key === 'c' && (f.id === 'hoa' || (['loi', 'lac'].includes(f.id) && f.act.flat))) && !(f.hide > 0 && i >= 0 && hostile(m, i, ME)) && !f.left; F.ghost?.(f.hide > 0 ? 0.55 : 0); M.pin = to(M.pin, f.force?.ride && !eaten ? 0.35 + 1.1 * clamp(-f.vy / 12) : 0, 14); r.rotation.set(-Math.max(1.45 * M.down, M.pin), M.face, 0, 'YXZ'); r.position.y += 0.15 * M.down + 0.4 * M.pin * (1 - M.down); // pin: đang bị V giữ, lúc bị đập xuống thì nằm ngửa
  if (F.form) { F.form(up ? 1 : 0, up ? f.act?.key === 'v' : m.shots.some((s) => s.kind === 'spear' && s.by === i) || m.zones.some((q) => q.kind === 'stake' && q.by === i && q.t <= q.delay + KITS.giong.v.air)); if (up !== M.up) { M.up = up; M.life?.reset(); if (up) M.flow = createFlow(); else M.flow.cut(20); } } if (i >= 0) fx.riders[i] = M;
  if (F.cloakU) { F.cloakU.uSpeed.value = to(F.cloakU.uSpeed.value, Math.min(v, 7.5), 9); F.cloakU.uLift.value = M.air * clamp(0.5 - M.vy / 14, 0.2, 1); F.cloakU.uSway.value = to(F.cloakU.uSway.value, clamp(-d * 0.6, -0.5, 0.5), 8); } F.breeze = M.run;
  const q = M.flip, D = M.dash, dash = D && { k: ease(D.t / 0.045) * (1 - ease((D.t - 0.2) / 0.16)), x: D.x, z: D.z };
  const p = { seat: up, walk: M.walk, run: up ? M.run : M.run * (1 - M.air), dir: M.dir, air: M.air, vy: M.vy, land: M.land, dash, tuck: q ? Math.sin(PI * q) ** 0.6 : 0, flip: q ? 360 * ease(q) : 0, lean: M.lean, act, guard: { k: Math.max(M.guard, Math.min(1, M.parry * 1.6)), hit: M.knock, ok: M.parry }, hurt: M.hurt * (1 - M.down) * (0.72 + 0.28 * M.jerk), limp: Math.max(0.75 * M.down, M.tumble) }, P = M.flow.step(compose(F, p, now), dt); solve(F, M.life ? M.life.step(P, p, dt, now) : P);
}

// Hình nhân chạy, vung bút và có tiếng chân như người thật, để địch không nhìn ra
function puppet(M, i, back, dt, now) {
  const T = M.twin, q = m.phase === 'fight' && doll(m, i); M.hush = m.f[i].hide > 0 && i !== ME; if (!T) return; if (!q) { T.fig.root.visible = false; T.id = 0; return; }
  if (T.id !== q.id) { Object.assign(T, fresh(), { id: q.id, px: q.x, pz: q.z, walk: M.walk, run: M.run }); T.face = M.face; T.fig.root.visible = true; }
  const v = Math.hypot(q.vx, q.vz); T.px = q.x - q.vx * DT; T.pz = q.z - q.vz * DT; if (q.t >= q.run && v < 1 && !T.g) swing(T, (T.n = !T.n) ? 'inkR' : 'inkL');
  animate(T, { id: 'hoa', x: q.x, y: 0, z: q.z, vx: q.vx, vy: 0, vz: q.vz, yaw: q.yaw, hp: 1, stun: 0, act: null, force: null, ground: true, ride: 0, hide: 0 }, back, dt, now, -1);
}

// ---------- Trận đấu ----------
let state = 'load', m = null, bot = null, mates = [], team = null, aos = null, crew = null, /* aos: trang phục của cả đội */ owed = 0, // owed: số nhịp đã đứng hình lúc đánh nhiều người, phải chạy bù để không tụt lại sau đồng đội. team: các tướng cùng đánh trùm. crew: trận nhiều máy vừa được phòng chờ phát lệnh. mates: ai điều khiển các tướng còn lại
  acc = 0, freeze = 0, slow = 0, inCut = false, shake = 0, adv = 0, heat = 0, seed = 1;
let ME = 0, show = 0, ended = false, champ = 0; // show: số nhịp màn ra sân của trận này, ended: trận đã ngã ngũ, đang chiếu màn hạ gục và ăn mừng
 const bias = new THREE.Vector3();
// Lực va: kick là độ giật của góc nhìn, roll là nghiêng máy, charge là ghì máy lại khi gồng, hit là nhoè và khung hình nhấn
let sec = 0, full = false; // giây đang hiện trên đồng hồ, và đã đầy nộ chưa
let kick = 0, roll = 0, charge = 0, pull = 0, stop = 0, stopIn = 0; // stopIn: khựng sau vài nhịp, để vũ khí đã vung tới người rồi mới ghì lại
 const hit = { at: new THREE.Vector3(), blur: 0, pop: 0 };
const jolt = (k, r = 0) => { if (OPT.calm) return; kick += k; roll += r; };
const impact = (x, y, z, blur, pop) => { if (OPT.calm) return; hit.at.set(x, y, z); hit.blur = Math.max(hit.blur, blur); if (pop) hit.pop = 0.075; };
function begin() {
  nhan.dong(); qua = duoc = null; canh.end(); stage.clearPost(); sound.still(); sound.play($('menu').hidden ? 'trong' : 'open'); sec = 0; full = false;
  ME = room && !room.host ? 1 : 0; const trum = pick.trum && !luyen, ids = trum ? team ?? [pick.me] : ME ? [pick.foe, pick.me] : [pick.me, pick.foe], ao = trum ? (team && aos) || [tu.on(pick.me)] : ME ? [pick.ao, tu.on(pick.me)] : [tu.on(pick.me), pick.ao]; sap(...ao); wait = 0; aside = false; $('net').textContent = '';
  if (room) { const g = room.game; net = createRoll(...ids, ME, (p) => (p.i ? room?.fast(g, p) : room?.send({ g, ...p })), holdFor(room.ping, room.rung), showOf(...ids)); m = net.m; room.early.splice(0).forEach((p) => { if (p.g === g) net.recv(p); }); }
  else if (hoi.on) { net = crew.band; ME = crew.me; m = net.m; crew = null; }
  else if (luyen) { net = null; m = arena(...ids); bot = luyen.dich; tapBar.begin(luyen); }
  else if (trum) { net = null; m = createRaid(ids, pick.level, newSeed(), BOSS.show); }
  else { net = null; m = createMatch(...ids, ids.every((id, i) => closet.has(mac(i, id)) && store.co(mac(i, id))) ? showOf(...ids) : 0); bot = createBot(pick.level, newSeed()); }
  yen(!!net); const dang = ids.map((id, i) => mac(i, id)); store.want(...dang); store.settle(); sound.need(...dang, ...(trum ? ['chan'] : [])); dress(...ids); if (trum) men.push(lair.reset()); fx.clear(); shield.clear(); stage.clearPost(); hud.begin(m, ME, FACE); owed = acc = freeze = stop = stopIn = slow = shake = adv = heat = kick = roll = charge = pull = hit.blur = hit.pop = 0; inCut = ended = false; blend = 1; aimAtFoe();
  setup.close(); arrange?.stop(); $('menu').hidden = $('panel').hidden = true; cam.clearViewOffset(); U.uL.value.copy(SUN); state = 'play'; show = m.show; hud.show(!show); if (!show && !luyen) hud.say(OPEN(), 1.2); grab(); if (!TOUCH) setTimeout(() => { if (state === 'play' && document.pointerLockElement !== cv) hud.say('Bấm chuột để ngắm', 2.5); }, 1500);
}
const OPEN = () => (m.big === undefined ? 'Hiệp 1' : 'Hạ Chằn Tinh!'), rival = () => (m.big === undefined ? prey(m, 1 - ME) : lair.target(m, m.f[ME])); // rival: chỗ máy quay bám và máy tự ngắm
function aimAtFoe() { const a = m.f[ME], b = m.f[m.big ?? 1 - ME]; yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)); pitch = EYE.pitch; men.forEach((M, i) => Object.assign(M, fresh(), { px: m.f[i].x, py: m.f[i].y, pz: m.f[i].z })); men.forEach((M) => M.life?.reset()); chase.reset(a); }
const kip = createKip(), muc = () => state === 'menu' && !slot && $('panel').hidden; // muc: vẫn đang ở màn chính, không mở bảng nào
// Kéo đồ, dựng phim và dựng tiếng cho người sắp đánh, chờ đủ cả. Tiếng chậm quá thì thôi không chờ riêng nó
function kipDo(opt) {
  const ids = [tu.on(pick.me) || pick.me, ...(pick.trum && !opt.tap ? [] : [goc(pick.ao) === pick.foe ? pick.ao : pick.foe])], ao = ids.flatMap((id) => (goc(id) === 'hoa' ? ['hoa', id] : [id])); closet.want(...ao); store.want(...ids); sound.need(...ids); // hình nhân của Họa Sư mặc đồ thường. Hỏi thẳng tủ đồ chứ không qua mac(), vì mac() còn nhớ người của lượt trước
  return kip.cho((ms) => { if (state !== 'menu') store.settle(); return ao.every((id) => closet.has(id) && (state !== 'menu' || !fit.has(id))) && !changing && store.ready && (ms > 5000 || sound.du(...ids)); }, { doi: lobby, cot: () => sound.du(...ids), gan: () => { const q = tien(); return !q || q.con < 10; }, ...opt });
}
async function vao() { if (kip.dang) return kip.luon(); wide(); if (await kipDo({ con: () => muc() && !room && !hoi.on })) begin(); } // bấm lần nữa là không chờ nữa
function showcase() { const a = slot ? cur : pick.me; sap(slot === 'foe' ? aoMay(a) : thu || tu.on(a), pick.ao); closet.want(mac(0, a), ...(slot ? [] : [mac(1, pick.foe)])); store.want(mac(0, a), mac(1, pick.foe)); sound.need(mac(0, a), mac(1, pick.foe)); dress(slot ? cur : pick.me, pick.foe); men.forEach((M) => Object.assign(M, fresh())); fx.clear(); shield.clear(); }
function toMenu() { kip.thoi(); if (m && !luyen) van++; doiAo(); yen(false); luyen = null; tapBar.end(); nhan.dong(); canh.end(); sound.still(); state = 'menu'; m = net = null; aside = false; if (inCut) { cuts.end(); inCut = false; } stage.clearPost(); hud.show(false); $('panel').hidden = true; $('menu').hidden = false; shell.draw(); showcase(); document.exitPointerLock?.(); $('go').focus(); change(); doiBan(); }

// ---------- Phòng huấn luyện ----------
const TAP = newTap(), tapBar = createBar(), newSeed = () => (seed = (Date.now() ^ (seed * 7919)) | 0), tapKey = () => [pick.me, tu.on(pick.me), pick.foe, pick.ao, TAP.bai].join(); let luyen = null; // luyen: bài đang tập, null là đang đấu thật
// Bảng chọn bài, cũng là bảng tạm dừng lúc đang tập. Đổi tướng hay đổi bài thì vào lại từ đầu, đổi mục khác thì tập tiếp luôn
function tapSheet() {
  const live = !!luyen, same = () => live && luyen.key === tapKey(), label = () => { $('pgo').textContent = same() ? 'Tiếp tục' : 'Vào tập'; };
  panel('Huấn luyện', '', ['', () => (same() ? resume() : enterTap())], live ? ['Thoát', () => { sound.hush(false); toMenu(); }] : ['Đóng', () => hide()]); label();
  sheet($('pbody'), { opt: TAP, pick, ao: (who) => [who === 'me' ? tu.on(pick.me) : pick.ao, ['', ...boCua(pick[who]).filter((k) => tu.co(k))].map((k) => [k, k ? BO[k].ten : 'Bản thường'])], face: FACE, color: COLOR, shut: quest.locked, change(k, v) { if (k === 'aome') tu.mac(pick.me, v); if (k === 'aofoe') tu.macMay(pick.foe, v); if (k in pick || k.startsWith('ao')) { if (k in pick) pick[k] = v; doiAo(); closet.want(...[pick.me, pick.foe, tu.on(pick.me), pick.ao].filter(Boolean)); names(); if (!live) showcase(); } else TAP[k] = v; label(); } });
}
async function enterTap() {
  if (kip.dang) return kip.luon();
  const ids = [pick.me, pick.foe, tu.on(pick.me), pick.ao].filter(Boolean); sound.hush(false); sound.wake();
  if (m) { $('pgo').disabled = true; $('pgo').textContent = 'Đang tải…'; await closet.wait(ids, 5000); if (ids.some((id) => fit.has(id))) { toMenu(); await change(); } } // đồ của tướng vừa chọn chỉ thay được lúc ở màn chính
  sap(tu.on(pick.me), pick.ao); $('pgo').disabled = false; if (!(await kipDo({ tap: true, doi() { $('pgo').textContent = VAOLUON(); } }))) return;
  luyen = createLuyen(TAP, { fight: createBot(pick.level, newSeed()) }); luyen.key = tapKey(); begin();
}
$('tap').onclick = tapSheet; const skipFilm = () => { luyen.bo(m); sound.still(); }; tapBar.skip.onclick = skipFilm;

const KEYS = () => TOUCH ? `<dl class="moves how">${[['atk', 'Đánh thường, giữ để đánh liên tục'], ['q', 'Né theo hướng đang đi, có hai lượt'], ['jump', 'Nhảy, bấm lần nữa để nhảy đôi'], ['block', 'Block: giữ để đỡ, bấm đúng lúc trúng đòn thì không mất máu']].map(([k, t]) => `<dt>${icon('', k)}</dt><dd>${t}</dd>`).join('')}</dl><p><b>Vuốt nửa màn hình bên phải</b> để xoay và ngắm, giữ nút đánh rồi kéo cũng xoay được.<br><b>Chạm</b> một chiêu: tung vào giữa màn hình.<br><b>Giữ rồi kéo</b>: chọn hướng hoặc chỗ rơi, kéo vào ô Hủy để bỏ.<br><b>Chiêu cuối</b> dùng được khi nút đỏ đầy nộ.</p>` : `<dl id="keys">${[[[...'WASD'], 'di chuyển'], [['Chuột'], 'xoay và ngắm, chuột trái đánh thường'], [['jump'], 'nhảy, bấm lần nữa để nhảy đôi'], [['dash'], 'né, có hai lượt'], [['block'], 'giữ để đỡ, bấm đúng lúc trúng đòn thì không mất máu'], [[...'zxcv'], 'chiêu'], [['f'], 'chiêu cuối khi đầy nộ'], [['M'], 'tắt hoặc bật tiếng']].map(([ks, t]) => `<dt>${ks.map((q) => `<kbd>${PREFS.keys[q] ? keyName(PREFS.keys[q]) : q}</kbd>`).join('')}</dt><dd>${t}</dd>`).join('')}</dl>`;
function panel(title, body, go, quit) { setup.close(); arrange?.stop(); delete $('panel').dataset.won; $('ptitle').textContent = title; $('pbody').innerHTML = body; $('pgo').disabled = false; $('pgo').textContent = go[0]; $('pgo').onclick = go[1]; $('pquit').hidden = !quit; if (quit) { $('pquit').textContent = quit[0]; $('pquit').onclick = quit[1]; } $('panel').hidden = false; $('pgo').focus(); $('cuon').scrollTop = 0; }
function pause() {
  if (state !== 'play' || aside) return;
  keys.clear(); mouse = false; document.exitPointerLock?.(); if (net) { aside = true; pad?.reset(); } else { state = 'pause'; sound.hush(true); } halt();
}
function halt() { // bảng tạm dừng, cũng là chỗ quay về khi đóng Cài đặt giữa trận
  if (luyen) tapSheet(); else if (net) panel('Trận vẫn đang chạy', `<p class="note">Chơi online thì không tạm dừng được.</p>${KEYS()}`, ['Đánh tiếp', resume], ['Bỏ trận', quitRoom]); else panel('Tạm dừng', KEYS(), ['Tiếp tục', resume], ['Bỏ trận', () => { sound.hush(false); toMenu(); }]);
  const more = document.createElement('div'), add = (id, text, fn) => { const b = Object.assign(document.createElement('button'), { type: 'button', id, textContent: text, onclick: () => fn(b) }); more.append(b); }; more.className = 'more'; $('pbody').append(more);
  if (luyen) add('reset', 'Về chỗ cũ', enterTap); add('tune', 'Cài đặt', () => settings(halt)); if (TOUCH) add('mute', sound.quiet() ? 'Bật tiếng' : 'Tắt tiếng', (b) => { b.textContent = sound.toggle() ? 'Bật tiếng' : 'Tắt tiếng'; }); // điện thoại không có phím M
}
function resume() { setup.close(); aside = false; state = 'play'; sound.hush(false); $('panel').hidden = true; last = performance.now(); grab(); }
function result() {
  if (m.big !== undefined) return spoils();
  const small = quest.locked('giong'); if (small) quest.feed(champ === ME); const up = small && !quest.locked('giong'); // trận này vừa đủ gạo
  state = 'result'; document.exitPointerLock?.(); sound.play(champ === ME ? 'win' : 'lose'); const [a, b] = m.f, won = champ === ME, row = (n, x, y, p = x, q = y) => `<tr><td${p > q ? ' class="up"' : ''}>${x}</td><th scope="row">${n}</th><td${q > p ? ' class="up"' : ''}>${y}</td></tr>`;
  panel(won ? 'Bạn thắng' : 'Bạn thua', `${small ? `<div class="nuoi"><p>${up ? 'Đủ bảy nong cơm, ba nong cà. Gióng vươn vai một cái, thành tráng sĩ rồi!' : `Góp thêm một nong cơm${champ === ME ? ' và một nong cà' : ''} nuôi Thánh Gióng.`}</p>${pips()}</div>` : ''}<table><thead><tr><th scope="col" style="color:var(--me)">${KITS[a.id].name}</th><td></td><th scope="col" style="color:var(--foe)">${KITS[b.id].name}</th></tr></thead><tbody>${row('Số hiệp thắng', a.wins, b.wins)}${row('Sát thương', Math.round(a.stats.dealt), Math.round(b.stats.dealt))}${row('Combo lớn nhất, % máu', `${Math.round(a.stats.maxCombo * 100)}%`, `${Math.round(b.stats.maxCombo * 100)}%`, a.stats.maxCombo, b.stats.maxCombo)}${row('Perfect block', a.stats.perfect, b.stats.perfect)}${row('Chiêu cuối trúng', `${a.stats.ultHits}/${a.stats.ults}`, `${b.stats.ultHits}/${b.stats.ults}`, a.stats.ultHits, b.stats.ultHits)}</tbody></table>`, ['Đấu lại', room ? ready : begin], up ? ['Gặp Thánh Gióng', () => { toMenu(); if (!room || room.go === room.game) rise(); }] : ['Đổi tướng', toMenu]); $('panel').dataset.won = +won; if (room) note(room.foeGo > room.game ? 'Bạn của bạn muốn đấu lại.' : '');
}

// Hết trận đấu trùm. loot() là chỗ duy nhất chạy khi hạ được trùm, trang phục rơi ra sẽ gắn ở đó
function spoils() {
  if (qua) { [qua, duoc] = [null, qua]; state = 'result'; thoiBao(); document.exitPointerLock?.(); return nhan.bat(duoc, spoils); }
  const won = champ === ME, got = won ? baoDo(duoc) : null; if (won && quest.locked('giong')) quest.feed(true); state = 'result'; document.exitPointerLock?.(); sound.play(won ? 'win' : 'lose');
  panel(won ? 'Hạ được Chằn Tinh' : 'Chưa hạ được Chằn Tinh', report(m, ME, COLOR, got), ['Đánh lại', hoi.on ? ready : begin], hoi.on ? ['Về phòng chờ', toMenu] : ['Về màn chính', toMenu]); $('panel').dataset.won = +won;
}

// ---------- Chơi với bạn bè ----------
let room = null, net = null, wait = 0, aside = false; // wait: số giây đứng chờ gói tin, aside: đang mở bảng giữa trận online
const setFoe = (id, ao = '') => { closet.want(id, ...(ao ? [ao] : [])); pick.foe = id; pick.ao = ao; names(); if (state === 'menu') showcase(); };
const note = (t) => { $('rstat').textContent = t; if (state === 'result') { let p = $('pnote'); if (!p) { p = document.createElement('p'); p.id = 'pnote'; p.className = 'note'; p.setAttribute('role', 'status'); $('pbody').append(p); } p.textContent = t; } };
const tell = () => room.send({ v: VER, id: pick.me, ao: tu.on(pick.me), go: room.go }); // ao: chỉ để máy kia vẽ cho đúng, không dính tới luật
// Chuyển giữa đấu tướng và đấu trùm. Trùm chỉ tải khi có người chọn, để máy mạng yếu không phải kéo thứ chưa dùng tới
async function raidMode(on) {
  if (pick.trum === on) return; pick.trum = on; document.querySelector(`[name=mode][value=${on ? 'trum' : 'dau'}]`).checked = true; names(); lobby(); showcase(); if (!on || lair.ready) return;
  try { await lair.load(); portraits('chan'); } catch { if (pick.trum) { raidMode(false); $('room').hidden = false; $('share').hidden = true; note('Chưa tải được Chằn Tinh, kiểm tra mạng rồi chọn lại.'); } return; } names(); lobby();
}
const VAOLUON = () => { const q = tien(); return q ? `Đang tải ${Math.floor(q.k * 100)}%, vào luôn` : 'Đang dựng, vào luôn'; }; // bấm lần nữa là vào ngay với những gì đã có
function lobby() {
  $('go').classList.toggle('cho', kip.dang);
  const inn = hoi.on, wait = pick.trum && !lair.ready; for (const q of document.querySelectorAll('[name=mode]')) q.disabled = !!room || inn;
  if (inn) { $('level').hidden = !hoi.host; $('online').hidden = $('tap').hidden = true; $('cfoe').disabled = true; $('room').hidden = $('leave').hidden = false; $('share').hidden = !hoi.host; $('cme').disabled = hoi.ok; names(); document.querySelector(`[name=level][value=${pick.level}]`).checked = true; $('go').textContent = wait ? 'Đang tải…' : kip.dang ? VAOLUON() : hoi.ok ? 'Chờ đồng đội…' : 'Sẵn sàng'; $('go').disabled = wait || hoi.ok || !hoi.linked; return; }
  const on = !!room; for (const id of ['level', 'online', 'tap']) $(id).hidden = on; $('cfoe').disabled = on || pick.trum; names(); $('room').hidden = $('leave').hidden = !on; $('share').hidden = !room?.host; $('cme').disabled = on && room.go > room.game; $('go').textContent = wait ? 'Đang tải…' : kip.dang ? VAOLUON() : !on ? 'Đấu' : $('cme').disabled ? 'Đang chờ bạn của bạn…' : 'Sẵn sàng'; $('go').disabled = wait || (on && (!room.linked || $('cme').disabled)); }
function enter(code, host) {
  room?.close(); $('code').value = ''; room = Object.assign(openRoom(code, host, {
    open() { note('Gửi link hoặc đọc mã này, rồi giữ game mở để chờ bạn của bạn:'); },
    taken() { enter(newCode(), true); }, // mã trùng với phòng khác đang mở thì đổi mã
    link() { room.linked = true; room.go = room.foeGo = room.game = 0; tell(); note(host ? 'Bạn của bạn đã vào phòng.' : 'Đã vào phòng. Chọn nhân vật rồi bấm Sẵn sàng.'); document.title = '● Có người vào phòng'; sound.play('up'); lobby(); },
    msg(p) {
      if (p.g !== undefined) { if (net && p.g === room.game) net.recv(p); else if (p.g > room.game && room.early.length < 600) room.early.push(p); return; }
      if (p.v !== VER) return note('Hai bên đang mở hai bản game khác nhau. Cả hai hãy tải lại trang' + (TOUCH ? '.' : ' bằng Ctrl+F5.'));
      if (Object.hasOwn(KITS, p.id) && (p.id !== pick.foe || nhanMa(p.ao, p.id) !== pick.ao)) setFoe(p.id, nhanMa(p.ao, p.id)); room.foeGo = p.go | 0; if (room.foeGo > room.game && room.go === room.game) note('Bạn của bạn đã sẵn sàng.'); both();
    },
    back() { tell(); }, wait() { note('Chưa thấy phòng, đang thử lại. Nhắc bạn của bạn mở lại game, hoặc rời phòng để nhập lại mã.'); }, slow() { note('Mạng yếu, đang thử lại…'); },
    gone(lost) { room.linked = false; room.go = room.foeGo = room.game = 0; room.early = []; const live = m && state !== 'menu', t = lost ? 'Mất kết nối với bạn của bạn.' : 'Bạn của bạn đã rời phòng.'; if (!host) return leave(t, live, code); if (live) stopMatch(t, ['Về phòng chờ', toMenu]); lobby(); note(live ? 'Link cũ vẫn dùng được, họ mở lại là vào.' : `${t} Link vẫn dùng được:`); },
    fail(t) { leave(t, m && state !== 'menu', code); },
  }), { linked: false, go: 0, foeGo: 0, game: 0, early: [] }); // go và foeGo: số thứ tự trận mà mỗi bên đã bấm sẵn sàng
  $('rcode').textContent = `${code.slice(0, 3)} ${code.slice(3)}`; note(host ? 'Đang mở phòng…' : 'Đang vào phòng…'); lobby();
}
async function ready() {
  sound.wake(); wide(); if (kip.dang) return kip.luon(); const R = room; if (state === 'menu' && !(await kipDo({ con: () => muc() && (R ? room === R && R.linked : hoi.on) }))) return;
  if (hoi.on) { if (state === 'result') { $('pgo').disabled = true; $('pgo').textContent = 'Đang chờ đồng đội…'; } return hoi.ready(); } if (!room.linked) return; room.go = room.game + 1; if (state === 'result') { $('pgo').disabled = true; $('pgo').textContent = 'Đang chờ bạn của bạn…'; } tell(); lobby(); both();
}
function both() { if (room.go > room.game && room.foeGo > room.game) { room.game++; document.title = 'Đông Sơn Đại Chiến'; begin(); lobby(); } }
function stopMatch(t, go) { if (m?.big !== undefined && (show || ended)) { show = 0; ended = false; lair.endShow(); stage.clearPost(); hud.show(true); } if (canh.on) { canh.end(); stage.clearPost(); hud.show(true); } state = 'result'; aside = false; document.exitPointerLock?.(); if (inCut) leaveCut(); panel(t, '', go, ['Chơi với máy', quitRoom]); }
function leave(t, live, code) { room?.close(); room = null; doiAo(); document.title = 'Đông Sơn Đại Chiến'; lobby(); if (live) return stopMatch(t, ['Vào lại phòng', () => { toMenu(); enter(code, false); }]); if (t) { $('room').hidden = false; $('share').hidden = true; note(t); } }
const hoi = createHoi({ pick, color: COLOR, face: FACE, want: (ids) => closet.want(...ids), note, sound: (n) => { sound.play(n); }, change: () => lobby(), playing: () => !!m && state !== 'menu',
  async begin(ids, me, band, mac) { if (!lair.ready) await lair.load().catch(() => {}); if (!hoi.on) return; crew = { band, me }; team = ids; aos = mac; pick.trum = true; if (slot) choose(null); begin(); lobby(); },
  stop(t, code) { stopMatch(t, ['Vào lại phòng', () => { toMenu(); party(code, false); }]); } });
function party(code, host) { raidMode(true); $('code').value = ''; $('rcode').textContent = `${code.slice(0, 3)} ${code.slice(3, 5)} ${code.slice(5)}`; $('room').hidden = false; note(host ? 'Đang mở phòng…' : 'Đang vào phòng…'); hoi.open(code, host); lobby(); }
function quitRoom() { hoi.leave(); leave(); history.replaceState(null, '', location.pathname + location.search); toMenu(); }
$('invite').onclick = () => { sound.wake(); pick.trum ? party(nhom.newCode(), true) : enter(newCode(), true); }; $('leave').onclick = quitRoom;
function join() { sound.wake(); const c = findCode($('code').value), d = nhom.findCode($('code').value); if (d) return party(d, false); if (c) { raidMode(false); return enter(c, false); } $('room').hidden = false; $('share').hidden = true; note('Mã phòng gồm 6 chữ số, ví dụ 472 918.'); $('code').focus(); }
$('join').onclick = join;
const COPY = TOUCH && navigator.share ? 'Gửi link' : 'Chép link'; $('copy').textContent = COPY;
$('copy').onclick = async () => { const link = (hoi.on ? nhom.linkTo : linkTo)((room ?? hoi).code, location); if (COPY === 'Gửi link') return navigator.share({ title: 'Đông Sơn Đại Chiến', text: hoi.on ? `Vào phòng ${hoi.code} đánh Chằn Tinh với mình` : `Vào phòng ${room.code} đấu với mình`, url: link }).catch(() => {}); try { await navigator.clipboard.writeText(link); $('copy').textContent = 'Đã chép'; } catch { prompt('Chép link này:', link); } setTimeout(() => { $('copy').textContent = COPY; }, 1500); };
const invited = () => { const c = findCode(location.hash), d = nhom.findCode(location.hash); if (state !== 'menu') return; if (d) party(d, false); else if (c) enter(c, false); }; addEventListener('hashchange', invited); addEventListener('pagehide', () => { room?.close(); hoi.leave(); });
$('info').onclick = $('peek').onclick = () => { const id = slot ? cur : pick.me, k = KITS[id]; panel(k.name, `<p>${ABOUT[id][0]}</p>${stat(k)}${moves(id, hint)}${k.ride ? `<h2>${ABOUT[id + '+'][0]}</h2>${moves(id + '+', hint)}` : ''}<h2>Cách bấm</h2>${KEYS()}`, ['Đóng', () => { $('panel').hidden = true; }]); $('cuon').scrollTop = 0; };

function whatsNew() {
  const end = () => { $('panel').hidden = true; $('news').focus(); };
  panel('Có gì mới', news.page(FACE, COLOR), ['Đóng', end], news.due() && ['Không hiện lại', () => { news.mute(); end(); }]); $('cuon').scrollTop = 0;
}
$('news').onclick = whatsNew;
// Tự hiện một lần lúc mở game, chờ trống vỡ xong đã. Người vào bằng link mời, đang mở bảng khác hay đã bấm Đấu thì thôi
const greet = () => setTimeout(() => { if (!news.due() || state !== 'menu' || slot || room || hoi.on || findCode(location.hash) || nhom.findCode(location.hash) || !$('panel').hidden) return; whatsNew(); $('cuon').focus(); }, 1000); // không đặt sẵn vào nút Đóng, kẻo ai đang gõ trống bằng phím cách thì đóng luôn

// ---------- Cài đặt ----------
let back = null; const hide = () => { kip.thoi(); $('panel').hidden = true; }; // back: đóng Cài đặt thì về đâu
const setup = createSettings({ body: $('pbody'), kit: () => KITS[pick.me], change: apply, arrange() { wide(); $('panel').hidden = true; if (!m) { hud.skills(pick.me); hud.show(true); } arrange.start(m ? m.f[ME].id : pick.me); } });
const arrange = TOUCH ? createArrange({ done: () => settings(back) }) : null;
function settings(to) { back = to; if (!m) hud.show(false); const free = state === 'menu' && !room && !hoi.on; panel('Cài đặt', '', ['Xong', () => { if (free && setup.stale()) return location.reload(); setup.close(); back(); }]); setup.open(free); $('cuon').scrollTop = 0; }
let adapt = null, gap = 0; // gap: ms tối thiểu giữa hai hình
function apply() {
  OPT.calm = PREFS.calm; OPT.sparks = PREFS.sparks === 'few' ? 0.4 : 1; stage.look(PREFS); if (m) hud.skills(m.f[ME].id); if (!PREFS.count) fps.text = '';
  gap = { 30: 29, 60: 10, max: 0 }[PREFS.fps]; adapt = ['auto', 'low'].includes(PREFS.sharp) ? createTuner(() => stage.scale, stage.quality, PREFS.fps === '30' ? 33.4 : 16.7, stage.least) : null; // 60: màn hình 120 Hz thì vẽ cách một lượt, trận chạy 60 nhịp nên vẽ gấp đôi chủ yếu làm máy nóng. shortcut: màn 90 Hz vẫn ra 90, vì bỏ bớt lượt thì hình giật không đều; sửa khi có người cần đúng 60
}
const fps = { n: 0, t: 0, text: '' }; $('setup').onclick = () => settings(hide);

// ---------- Phím và chuột ----------
const keys = new Set(), tapped = new Set(); let mouse = false, yaw = 0, pitch = 0.16;
const cv = stage.renderer.domElement;
const grab = () => { if (TOUCH) return wide(); try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* không khoá được chuột thì vẫn xoay theo chuột bình thường */ } };
// Điện thoại: mở toàn màn hình rồi xoay ngang. Máy không cho (iPhone, trình duyệt trong ứng dụng khác) thì đã có lời nhắc xoay
async function wide() { if (!TOUCH) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { /* chơi trong khung trình duyệt cũng được */ } }
const guide = TOUCH ? buildGuide(scene) : null, pad = TOUCH ? createPad({ keys, tapped, mouse: (on) => { mouse = on; }, view: () => m && { f: m.f[ME], e: m.big === undefined ? m.f[1 - ME] : rival(), yaw }, look: (a, b) => { if (state !== 'play' || inCut || aside) return; yaw -= a; pitch = clamp(pitch + b, -0.1, 0.7); }, pause: () => pause() }) : null;
addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat && state !== 'load') hud.say(sound.toggle() ? 'Tắt tiếng' : 'Bật tiếng', 0.8);
  if (e.code === 'Escape' && !e.repeat) { if (state === 'play') aside ? resume() : pause(); else if (state === 'pause') luyen ? $('pgo').click() : resume(); else if (state === 'menu') { if (!$('panel').hidden) $($('pbody').querySelector('.tapset') ? 'pquit' : 'pgo').click(); else if (slot) choose(null); } }
  if (state !== 'play' || aside) return; if (!e.ctrlKey && !e.metaKey) e.preventDefault(); if (e.repeat) return;
  if (show || ended) return skipAll(); if (luyen && inCut && e.code === 'Space') return skipFilm(); keys.add(e.code); tapped.add(e.code); // theo vị trí phím, nên bộ gõ Telex không nuốt được
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('mousedown', (e) => { if (TOUCH || state !== 'play' || aside) return; if (document.pointerLockElement !== cv) grab(); if (e.button === 0) { mouse = true; tapped.add('mouse'); } else { e.preventDefault(); if (show || ended) return; keys.add('Mouse' + e.button); tapped.add('Mouse' + e.button); } });
addEventListener('pointerdown', (e) => { if ((show || ended) && !e.target.closest?.('button, #panel')) skipAll(); }, true);
addEventListener('mouseup', (e) => { if (e.button === 0) mouse = false; else { keys.delete('Mouse' + e.button); if (state === 'play') e.preventDefault(); } }); // nút bên của chuột vốn là lùi trang
addEventListener('mousemove', (e) => { if (TOUCH || state !== 'play' || inCut || aside) return; yaw -= e.movementX * 0.0024; pitch = clamp(pitch + e.movementY * 0.0021, -0.7, 1.15); });
addEventListener('contextmenu', (e) => e.preventDefault());
if (!TOUCH) addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let locked = false; document.addEventListener('pointerlockchange', () => { const now = document.pointerLockElement === cv; if (locked && !now) pause(); locked = now; });

// Điểm mà tâm ngắm chỉ tới: thân địch hoặc mặt trống, bỏ qua mọi thứ nằm giữa máy quay và nhân vật
const O = new THREE.Vector3(), D = new THREE.Vector3(), A = new THREE.Vector3();
function aimPoint() {
  const f = m.f[ME], e = rival(); cam.getWorldDirection(D); O.copy(cam.position); const from = Math.max(0, (f.x - O.x) * D.x + (f.y + 1.2 - O.y) * D.y + (f.z - O.z) * D.z) + 0.6;
  const big = m.big === undefined ? 1e9 : lair.ray(m, O, D), to = A.set(e.x, e.y + 0.9, e.z).sub(O).dot(D), far = D.y < 0 ? clamp(-O.y / D.y, from, 45) : 45;
  const t = m.big !== undefined ? (big > from && big < far + 1.5 ? big : far) : to > from && to < far + 1.5 && A.copy(O).addScaledVector(D, to).distanceTo(O.clone().set(e.x, clamp(A.y, e.y + 0.3, e.y + 1.7), e.z)) < 0.85 ? to : far;
  A.copy(O).addScaledVector(D, t); return { x: A.x, y: Math.max(0, A.y), z: A.z };
}
// Điện thoại: tia giữa màn hình nhìn từ trên xuống
const ray = () => ({ x: cam.position.x, z: cam.position.z, dx: -Math.sin(yaw), dz: -Math.cos(yaw), far: aimPoint(), to: m.big === undefined ? 0 : 1.2 });
function readInput() {
  const on = (c) => keys.has(c) || tapped.has(c), i = idle(); i.yaw = yaw; i.fwd = +on('KeyW') - +on('KeyS'); i.side = +on('KeyD') - +on('KeyA');
  for (const k in PREFS.keys) i[k] = on(PREFS.keys[k]); i.atk = mouse || tapped.has('mouse'); i.aim = pad ? pad.aim(m.f[ME], rival(), yaw, ray()) : aimPoint(); tapped.clear(); return i;
}

function handle(e) {
  if (m.big !== undefined && lair.on(e, m, ME)) { shake = Math.max(shake, lair.jolt()); return; }
  fx.look(yaw); if (m.big === undefined || e.by !== m.big) { fx.on(e, m, ME); vet.on(e, m); } const M = e.by != null ? men[e.by] : null, to = e.to ?? 1 - e.by, far = m.big !== undefined && e.by !== ME && to !== ME ? 0.45 : 1, // far: chuyện của đồng đội thì mình chỉ thấy rung nhẹ, không khựng hình
    id = M && tone(m.f[e.by], e), [vol, pan] = e.x === undefined ? [1, 0] : near(e.x, e.z), sfx = (name, v = vol, rate = 1) => sound.play(name, v, pan, rate, 0, e.by != null && e.by !== m.big ? mac(e.by, m.f[e.by].id) : '');
  if (e.t === 'swing') wind(M, CHAIN[id][e.n], 0.07);
  else if (e.t === 'slash') { swing(M, CHAIN[id][e.n]); sfx((e.n === 3 ? 'big_' : 'swing_') + id, vol, [1, 0.93, 1.07, 1][e.n]); if (e.by === ME) jolt(e.n === 3 ? -1.5 : -0.6, [-1, 1, -1, 0][e.n] * 0.022); }
  else if (e.t === 'slice') { const tr = e.kind === 'tram'; if (tr) { swing(M, TRAM[e.n % 4]); shake = Math.max(shake, 0.14 * vol); if (e.by === ME) jolt(-0.25, (e.n % 2 ? 1 : -1) * 0.007); } sfx('slice_' + e.kind, vol, tr ? 0.94 + 0.03 * (e.n % 5) + 0.006 * e.n : 1); }
  else if (e.t === 'gom') { wind(M, 'gomNhat', KITS.lac.v.rest * DT); sfx('lacgom'); if (e.by === ME) charge = 1; }
  else if (e.t === 'quan') { sfx('lacquan'); if (e.by === ME) jolt(3); shake = Math.max(shake, 0.3 * vol); }
  else if (e.t === 'rong') { sfx('lacbo'); if (e.by === ME) jolt(-2); }
  else if (e.t === 'cast') { const k = (e.up ? KITS.giong.ride : KITS[id])[e.key]; if (id !== 'hoa' || e.key !== 'c') wind(M, POSE[id + e.key][0], Math.max(0.05, (k.wind ?? (e.key === 'f' ? RULES.ult.wind : 6)) * DT * 0.8)); if (e.by === ME && (e.key === 'f' || (k.wind ?? 0) > 14)) charge = 1; if (e.key === 'f') sfx('ready_' + id, 1); else if (id === 'ho') sfx(e.key === 'v' ? 'hovCast' : 'suck'); else if ((id === 'giong' && e.key === 'x') || (id === 'giong+' && e.key === 'x')) sfx('neigh'); }
  else if (e.t === 'fire') { const K = POSE[id + e.key]; if (id !== 'hoa' || !'cv'.includes(e.key)) swing(M, id === 'ho' && e.key === 'x' ? 'push' : K[(e.n ?? 0) % K.length]); sfx(HAI[id + e.key]?.[e.n] ?? id + e.key, vol, TUNE[id + e.key]?.[e.n ?? 0]); charge = e.by === ME ? 0 : charge; if (e.by === ME) jolt({ z: -1.2, x: -0.8, c: 5, v: -2.5, f: -4 }[e.key], (e.n ? 1 : -1) * 0.02); if (id === 'ho' && e.key === 'z') shake = Math.max(shake, 0.3 * vol); if ((M.fig.name === 'giong' && e.key === 'z' && (e.n ?? 2) === 2) || (id === 'son' && 'xvf'.includes(e.key)) || (id === 'loi' && 'zf'.includes(e.key)) || (id === 'cao' && (e.key === 'f' || (e.key === 'z' && e.n))) || (id === 'lac' && ('zf'.includes(e.key) || e.n))) shake = Math.max(shake, 0.4 * vol); }
  else if (e.t === 'bolt') { sfx('bolt', vol * 0.9, 1 + e.n * 0.018); if (e.by === ME) jolt(-0.35, (e.n % 2 ? 1 : -1) * 0.006); shake = Math.max(shake, 0.10 * vol); }
  else if (e.t === 'dent') { sfx('dent', vol, e.hp < 30 ? 0.85 : 1); shake = Math.max(shake, 0.16 * vol); }
  else if (e.t === 'break') { M.g = null; M.flow.cut(18); const f = m.f[e.by]; sound.play('break', ...near(f.x, f.z)); }
  else if (e.t === 'hut') { const f = m.f[e.by]; sound.play('break', ...near(f.x, f.z)); if (e.by === ME) hud.say('Phản hụt!', 0.8); }
  else if (e.t === 'guard') sfx('gio', vol * 0.8);
  else if (e.t === 'perfect') { M.parry = 1; M.knock = 0; shield.on(e, m); hud.perfect(e, cam); sfx('perfect', 1); sfx('do_' + id, 0.8); if (m.big !== undefined && e.by !== ME) return; shake = Math.max(shake, 0.6); stop = Math.max(stop, 10); stopIn ||= 1; slow = Math.max(slow, 0.2); if (e.by === ME) jolt(-5, 0.03); else jolt(3); impact(e.x, e.y, e.z, 0.05, 0); } // khựng hẳn một nhịp rồi trôi chậm, để thấy rõ cơ hội trả đòn
  else if (e.t === 'hit' && e.block) { const d = men[to], big = e.dmg >= 25; d.knock = big ? 1 : 0.55; shield.on(e, m); hud.hit(e, m, cam); sfx('do_' + tone(m.f[to]), (big ? 1 : 0.7) * far, big ? 0.9 : 1.05); shake = Math.max(shake, (big ? 0.4 : 0.14) * far); if (far < 1) return; stop = Math.max(stop, big ? 4 : 1); stopIn ||= 2; if (big && e.by !== ME) jolt(2.5); }
  else if (e.t === 'hit') { men[to].jerk = 1; if (e.dmg >= 15 || Math.random() < 0.25) { const a = m.f[e.by], d = m.f[to]; dinh(men[to].fig, Math.atan2(a.x - d.x, a.z - d.z) - d.yaw - PI, e.dmg); } hud.hit(e, m, cam); const big = e.dmg >= 90, mid = e.dmg >= 25; const mine = e.by === ME ? 1 : 0.86; sfx((big ? 'heavy_' : mid ? 'hit_' : 'nick_') + id, far, mine); if (e.soul) sfx('wail', 0.9); if (e.capped) sfx('cap', 1); // mình dính đòn thì tiếng trầm hơn
   
    shake = Math.max(shake, (big ? 0.95 : mid ? 0.34 : 0.12) * far); if (far < 1) return; stop = Math.max(stop, big ? 9 : e.dmg >= 40 ? 6 : mid ? 4 : id === 'cao' && e.key === 'z' ? 0 : 1); stopIn ||= 3; impact(e.x, e.y, e.z, big ? 0.16 : mid ? 0.03 : 0, e.dmg >= 130 && e.key !== 'f' ? 1 : 0); if (mid) jolt(big ? -6 : -2, (Math.random() - 0.5) * (big ? 0.09 : 0.03)); heat += (e.by === ME ? 1 : -1) * e.dmg; }
  else if (e.t === 'land') {
    if (e.kind === 'crane') swing(M, 'rise'); if (e.kind === 'quan') swing(M, 'quanC'); if (e.kind === 'gulp') { swing(M, 'gape'); if (hostile(m, e.by, ME)) jolt(9); } if (e.kind !== 'spit') sfx({ crush: 'implode', stroke: 'slit' }[e.kind] ?? e.kind, vol, e.kind === 'stomp3' ? [1.12, 1.06, 0.88][e.n] : 1); // cú nhổ đã kêu cùng lúc tung chiêu
    shake = Math.max(shake, ({ whale: 0.7, slam: 1.25, stomp: 0.95, wheel: 0.6, stake: 0.8, trample: 0.6, rout: 1.25, thresh: 1.25, cage: 1.1, crane: 0.6, doll: 0.5, ink: 1, stroke: 0.9, gulp: 0.7, spit: 0.8, crush: 0.9, eclipse: 1.3, wall: 0.8, crumble: 0.5, ram: 1.2, stomp3: e.n === 2 ? 1.25 : 0.8, rod: 0.8, zap: 0.7, cloud: 1.15, heaven: 1.35, tower: 0.4, fold: 0.05, topple: 0.8, rain: 0.3, volley: 1.2, fling: 0.95, khe: 1.1, lo: 1.15, quan: 0.9, rong: 1.35 }[e.kind] ?? 0.45) * vol);
    if (['whale', 'slam', 'stomp', 'stake', 'rout', 'thresh', 'cage', 'ink', 'crush', 'eclipse', 'ram', 'spit', 'cloud', 'heaven', 'topple', 'volley', 'fling', 'khe', 'lo', 'rong'].includes(e.kind) || e.n === 2) impact(e.x, e.y + 1, e.z, (e.kind === 'whale' ? 0.09 : 0.13) * vol, 0);
  }
  else if (e.t === 'eye') { swing(M, 'paint'); sfx('dot'); if (e.by === ME) jolt(-2); }
  else if (e.t === 'dive') { sfx('stoop'); if (e.by === ME) jolt(4); }
  else if (e.t === 'pounce') sfx('pounce', vol, [1.14, 0.86][e.n]); // bạch hổ gầm cao, hắc hổ gầm trầm
  else if (e.t === 'bounce') { sfx('bounce', vol, e.n === 2 ? 1.16 : 1); shake = Math.max(shake, 0.25 * vol); }
  else if (e.t === 'eat') sfx('gulp', 0.5 * vol, 1.6);
  else if (e.t === 'gone' && e.why === 'back' && e.kind === 'moon') { sfx('catch'); if (e.by === ME) jolt(1.5); }
  else if (e.t === 'turn' && e.kind === 'steed') sfx('neigh');
  else if (e.t === 'turn') sfx('turn');
  else if (e.t === 'stay') sfx('halt');
  else if (e.t === 'tip') { sfx('tip'); shake = Math.max(shake, 0.5 * vol); if (e.by === ME) jolt(-3); }
  else if (e.t === 'block') { sfx('block'); shake = Math.max(shake, 0.2 * vol); }
  else if (['dash', 'jump', 'dodge', 'fight', 'clash'].includes(e.t)) { if (e.t === 'dash') lunge(M, m.f[e.by]); if (e.t === 'jump') { M.flow.cut(16); if (m.f[e.by].jumps === 2) M.flip = 1e-3; } sfx(e.t === 'dash' ? 'dash_' + id : e.t === 'jump' && m.f[e.by].jumps === 2 ? 'flip' : e.t); if (e.t === 'fight') hud.say('Đánh!', 0.7); if (e.t === 'clash') hud.say('Triệt tiêu', 1); }
  else if (e.t === 'cut') { const raid = m.big !== undefined; inCut = true; pad?.drop(); fx.clear(); shield.clear(); men.forEach((M) => { M.gulp = 0; M.fig.root.scale.setScalar(1); M.fig.root.visible = true; M.fig.ghost?.(0); if (M.twin) M.twin.fig.root.visible = false; }); if (raid) men.forEach((M, i) => { M.fig.root.visible = i === e.by; }); post.uBlot.value = post.uHit.value.z = post.uHit.value.w = hit.blur = hit.pop = 0; hud.show(false); const tune = cuts.start(men[e.by].fig, raid ? lair.vai(m) : men[1 - e.by].fig, mac(e.by, e.id), e.by === ME); sound.cut(tune, e.id); }
  else if (e.t === 'round' && m.big !== undefined) { champ = e.win === m.big ? m.big : ME; sound.play('round'); keys.clear(); mouse = false; pad?.drop(); freeze = stop = stopIn = 0; if (champ === ME) { ended = true; slow = 0; hud.show(false); lair.slain(m); baoHa(m, ME, true, 'Hạ gục Chằn Tinh'); qua = loot(m, ME); if (qua) { closet.want(qua); store.want(...m.f.slice(0, m.big).map((f, i) => mac(i, f.id)), qua); sound.need(qua, BO[qua].cua); } } else { slow = 1; sound.play('down', 1, 0, 1, 0.7); hud.say(m.big > 1 ? 'Cả đội gục ngã' : 'Bạn gục ngã', 3); } }
  else if (e.t === 'round' && e.win >= 0 && m.f[e.win].wins >= RULES.wins && CANH[m.f[e.win].id]) { ended = true; champ = e.win; freeze = stop = stopIn = slow = 0; keys.clear(); mouse = false; pad?.drop(); hud.show(false); sound.play('round'); canh.ha(m, men, ME, e.win, m.f[1 - e.win].hp <= 0, cam); baoHa(m, e.win, e.win === ME); }
  else if (e.t === 'round') { slow = 1; sound.play('round'); if (e.win >= 0) sound.play(e.win === ME ? 'up' : 'down', 1, 0, 1, 0.7); hud.show(true); const ket = e.win < 0 ? 'Hòa, đánh lại' : e.win === ME ? 'Bạn thắng hiệp' : 'Bạn thua hiệp'; if (e.win < 0 || !baoHa(m, e.win, e.win === ME, ket)) hud.say(ket, 2); }
  else if (e.t === 'done') { if (!ended || m.big !== undefined) { champ = m.winner && m.big === undefined ? m.winner : champ; result(); } }
}
function tick() {
  if (freeze > 0) { freeze--; if (net?.band) owed++; return; }
  if (stopIn > 0 && --stopIn === 0) { freeze = stop; stop = 0; }
  const was = m.phase; let E;
  let from = m.f.map((f) => [f.x, f.y, f.z]);
  if (net) {
    const P = from; net.settle(); // tua lại xong mà chỗ đứng đổi thì giữ phần lệch cho hình trượt về từ từ
    m.f.forEach((f, i) => { const M = men[i], dx = P[i][0] - f.x, dy = P[i][1] - f.y, dz = P[i][2] - f.z; if (Math.hypot(dx, dy, dz) < 3) { M.ox += dx; M.oy += dy; M.oz += dz; if (f.lag) { M.px -= dx; M.py -= dy; M.pz -= dz; } } }); from = m.f.map((f) => [f.x, f.y, f.z]);
    if (was === 'over' && room) net.delay = holdFor(room.ping, room.rung); if (net.ready) net.advance(readInput()); else net.nudge(); E = net.take();
  } else { const q = readInput(); step(m, m.big === undefined ? [q, m.show > 0 ? q : bot(m, 1 - ME)] : m.f.map((_, i) => (i === ME ? q : mates[i]?.(m, i)))); E = m.events; if (luyen) { luyen.sau(m, q); for (const o of luyen.lay()) { tapBar.on(o, luyen, m.f[1 - ME].id); if (o.t === 'go') sound.play('tick', 0.9, 0, o.n > 1 ? 0.8 : 1); } } } // màn ra sân: đánh với máy thì mình bấm là máy cũng bấm
  if (show && m.show <= 0) endShow();
  m.f.forEach((f, i) => { if (f.lag !== 2) [men[i].px, men[i].py, men[i].pz] = from[i]; }); // nhịp đứng yên của Nhật Thực thì vẫn trượt nốt đoạn của nhịp trước
  if (m.big !== undefined && inCut && !film()) leaveCut(); for (const e of E) if (!inCut || m.big === undefined || XEM.has(e.t)) handle(e);
  const s = m.big === undefined ? Math.ceil(m.clock / TICK) : 0, r = canUlt(m.f[ME]); if (s !== sec) { sec = s; if (s > 0 && s <= 10 && m.phase === 'fight') sound.play('tick', 1, 0, s <= 3 ? 1.26 : 1); } if (r && !full) sound.play('full'); full = r;
  if (inCut && !film()) leaveCut();
  if (was === 'over' && m.phase === 'ready') { fx.clear(); shield.clear(); aimAtFoe(); hud.say(`Hiệp ${m.round}`, 1.2); }
}
// Phim chiêu cuối đang chiếu: [tên, nhịp thứ mấy]. Đấu trùm đông người thì trận vẫn chạy, chỉ máy của người tung chiêu chiếu phim
const film = () => { const q = m.phase === 'cut' ? m.cut : m.big !== undefined && m.phase === 'fight' && m.f[ME].film; return q ? [q.id, q.t] : null; }, XEM = new Set(['left', 'round', 'done', 'slain']); // XEM: đang xem phim thì chỉ nghe những chuyện này của trận
// Hết màn ra sân, hoặc cả hai cùng bấm bỏ qua: máy quay trượt về sau lưng mình
function endShow() { show = 0; if (m.big !== undefined) lair.endShow(); camFrom.copy(cam.position); cam.getWorldDirection(lookFrom).multiplyScalar(8).add(cam.position); canh.end(); stage.clearPost(); sound.still(); men.forEach((M) => { M.fig.root.visible = true; Object.assign(M, { face: null }); M.life?.reset(); }); blend = 0; tapped.clear(); if (state === 'play') { hud.show(true); hud.say(OPEN(), 1.2); if (m.big !== undefined) { const q = m; setTimeout(() => { if (m === q && state === 'play') hud.say('Vệt vàng thì Block, vệt đỏ thì né', 2.6); }, 1500); } } }
const skipAll = () => { if (nhan.on) return nhan.qua(); thoiBao(); if (state !== 'play' || aside) return; if (show) tapped.add('mouse'); else if (ended) { canh.skip(); sound.still(); } }; // bấm phím nào hay chạm chỗ nào cũng là bỏ qua
function leaveCut() { camFrom.copy(cam.position); cam.getWorldDirection(lookFrom).multiplyScalar(8).add(cam.position); cuts.end(); stage.clearPost(); inCut = false; cutAge = 0; blend = 0; if (m.big !== undefined) { lair.hetPhim(m); if (m.phase === 'fight') { aimAtFoe(); if (m.big > 1) lair.am(m); } } else if (m.phase === 'fight') { const a = m.f[ME], b = prey(m, 1 - ME); if (!sees({ x: a.x, z: a.z, dx: -Math.sin(yaw), dz: -Math.cos(yaw), to: 3 }, b)) yaw = Math.atan2(a.x - b.x, a.z - b.z); } if (state === 'play') hud.show(true); tapped.clear(); }

// ---------- Máy quay ----------
const look = new THREE.Vector3(), want = new THREE.Vector3(), camFrom = new THREE.Vector3(), lookFrom = new THREE.Vector3(), chase = createChase(); let blend = 1, eyeY = 0, lift = 0, high = 0, cutAge = 9; const EYE = TOUCH ? { side: SIDE, pitch: 0.23 } : { side: 0.75, pitch: 0.16 };
// Đấu trùm: trùm cao gấp ba người nên máy quay lùi ra và ngước lên, càng sát chân trùm càng ngước, để vừa thấy đầu trùm vừa thấy vệt báo dưới sân
function hunt(dt, now) {
  const me = m.f[ME], p = men[ME].fig.root.position, e = lair.target(m, me), near = clamp(1 - (Math.hypot(e.x - p.x, e.z - p.z) - 3) / 9); chase.step(p, dt);
  high += ((mounted(me) ? 1 : 0) - high) * (1 - Math.exp(-dt * 5)); lift += (near - lift) * (1 - Math.exp(-dt * 3)); const side = EYE.side + 0.5, far = REACH + (TOUCH ? 1.8 : 2.3) + 1.2 * high, dip = pitch + 0.10 + 0.1 * high, cp = Math.cos(dip), fx0 = -Math.sin(yaw), fz0 = -Math.cos(yaw); eyeY += (p.y - eyeY) * (1 - Math.exp(-dt * 16));
  look.set(p.x + chase.dx - fz0 * side, eyeY + 2.15 + 0.35 * high, p.z + chase.dz + fx0 * side); want.set(look.x - fx0 * cp * far, Math.max(0.35, look.y + Math.sin(dip) * far), look.z - fz0 * cp * far); look.addScaledVector(D.set(fx0 * cp, -Math.sin(dip) + 0.10 * lift, fz0 * cp), 9); place(dt, now);
  // đồng đội lọt vào giữa ống kính và mình thì tan đi, người đang cưỡi ngựa to nên tan từ xa hơn
  D.copy(p).setY(p.y + 1.2).sub(cam.position); const d = D.length(); D.divideScalar(d); men.forEach((M, i) => { if (i === ME) return; const r = M.fig.root, to = M.rise > 0.5, a = A.copy(r.position).setY(r.position.y + 0.8).sub(cam.position).dot(D); M.che = clamp((M.che ?? 0) + (a < d + (to ? 1.2 : -0.8) && A.addScaledVector(D, -a).length() < (to ? 2.5 : 0.9) ? dt : -dt) * 7); if (M.che > 0.5) r.visible = false; });
}
function follow(dt, now) {
  if (m.big !== undefined) return hunt(dt, now); const me = m.f[ME], p = men[ME].fig.root.position; chase.step(p, dt);
  high += ((mounted(me) ? 1 : 0) - high) * (1 - Math.exp(-dt * 5)); const side = EYE.side + 0.4 * high, far = REACH + 1.9 * high, dip = pitch + 0.13 * high; // người ngựa to gấp đôi: lùi, nhấc máy rồi chúc xuống, cho khỏi che địch mà tâm ngắm vẫn vào người địch
  const cp = Math.cos(dip), fx0 = -Math.sin(yaw), fz0 = -Math.cos(yaw); eyeY += (p.y - eyeY) * (1 - Math.exp(-dt * 16));
  look.set(p.x + chase.dx - fz0 * side, eyeY + 1.65 + 0.35 * high, p.z + chase.dz + fx0 * side); want.set(look.x - fx0 * cp * far, Math.max(0.3, look.y + Math.sin(dip) * far), look.z - fz0 * cp * far); look.addScaledVector(D.set(fx0 * cp, -Math.sin(dip), fz0 * cp), 9);
  const foe = m.f[1 - ME]; lift += ((foe.force?.ride ? foe.y * 0.62 : 0) - lift) * (1 - Math.exp(-dt * 9)); look.y += lift; // ngước theo địch đang bị V nhấc lên cao
  place(dt, now);
}
// Phần cuối của máy quay, trận thường và trận đấu trùm dùng chung: trượt về từ cảnh trước, rung, giật, nhoè
function place(dt, now) {
  blend = Math.min(1, blend + dt / 0.45); const q = ease(blend); if (q < 1) { want.lerpVectors(camFrom, want, q); look.lerpVectors(lookFrom, look, q); }
  shake *= Math.exp(-dt * 6.5); kick *= Math.exp(-dt * 11); roll *= Math.exp(-dt * 10); pull += ((m.f[ME].act ? charge : 0) - pull) * (1 - Math.exp(-dt * 7)); const s = OPT.calm ? 0 : shake * 0.17; cam.position.copy(want); cam.position.x += Math.sin(now * 91) * s; cam.position.y += Math.sin(now * 77 + 1) * s;
  cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(roll + Math.sin(now * 63) * s * 0.07); cam.fov = 62 + clamp(kick, -11, 9) - 5 * pull; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // nhoè tan nhanh, khung hình nhấn chỉ giữ vài khung
  hit.blur *= Math.exp(-dt * 13); hit.pop -= dt; A.copy(hit.at).project(cam); post.uHit.value.set(A.x / 2 + 0.5, A.y / 2 + 0.5, A.z < 1 ? hit.blur : 0, hit.pop > 0 ? 1 : 0);
}

// Người thắng thế thì thế giới của họ lấn sân, mỗi bên luôn giữ ít nhất một phần năm
function territory(dt) {
  if (m.big !== undefined) { const c = U.uBias.value, k = 1 - Math.exp(-dt * 2); for (let i = 0; i < 3; i++) c.setComponent(i, c.getComponent(i) < -60 ? -40 : c.getComponent(i) * (1 - k)); return; } // đấu trùm: cả ba miền cùng chung sân
  const [a, b] = m.f, w = [KITS[a.id].world, KITS[b.id].world]; heat *= Math.exp(-dt * 0.35);
  const goal = clamp(0.75 * (a.hp / a.max - b.hp / b.max) * 1.4 + 0.3 * clamp(heat / 300, -1, 1), -1, 1) * 14.5; adv += (goal - adv) * (1 - Math.exp(-dt * 1.6)); bias.setScalar(-999); bias.setComponent(w[0], w[0] === w[1] ? 0 : adv * 0.866); if (w[0] !== w[1]) bias.setComponent(w[1], -adv * 0.866);
  const cur = U.uBias.value; for (let i = 0; i < 3; i++) { const g = bias.getComponent(i), c = cur.getComponent(i); cur.setComponent(i, g < -900 ? (c > 40 ? c + (0 - c) * (1 - Math.exp(-dt * 2.2)) : Math.max(g, c - dt * 60)) : c < -60 ? g : c + (g - c) * (1 - Math.exp(-dt * 2.2))); }
}

// Phông nền của hai màn. Màn chính: hai tướng thủ thế, mỗi người đứng trên đất của mình, vết nứt chạy giữa. Màn chọn: một tướng đứng giữa thế giới của họ
const REALM = [[0, 1], [-0.866, -0.5], [0.866, -0.5]], SUN = U.uL.value.clone(); // hướng của ba miền trên mặt trống, theo số world. SUN: hướng nắng lúc đánh nhau
function backdrop(now, dt) {
  const { x, y, w, h } = shell.at, W = innerWidth, H = innerHeight, a = KITS[slot ? cur : pick.me].world, b = slot ? a : pick.trum ? (a === 1 ? 0 : 1) : KITS[pick.foe].world; bias.setScalar(-999).setComponent(a, 0).setComponent(b, 0); U.uBias.value.copy(bias);
  let [nx, nz] = a === b ? REALM[a] : [REALM[a][0] - REALM[b][0], REALM[a][1] - REALM[b][1]]; const l = Math.hypot(nx, nz), t = (slot ? 0.35 : 0.09) * Math.sin(now * 0.4); nx /= l; nz /= l; const vx0 = -nz, vz0 = nx; // n: từ địch sang mình, trên màn hình là từ phải sang trái
  U.uL.value.set(-vx0 * 0.62 + nx * 0.42, 0.6, -vz0 * 0.62 + nz * 0.42).normalize(); // hai màn này thì nắng rọi từ phía người xem, tướng nào cũng rõ mặt
  const tall = slot ? 2.9 : 2.75, wide = slot ? 2.3 : 3.9, far = (H / 0.9326) * Math.max(tall / h, wide / w), half = slot ? 0 : clamp(((w / H) * 0.9326 * far) * 0.2, 1.12, 2.1), vx = -nz * Math.cos(t) - nx * Math.sin(t), vz = nx * Math.cos(t) - nz * Math.sin(t); // v: hướng máy quay nhìn
  men[1].fig.root.visible = !slot && !pick.trum && !(room && !room.linked); if (lair.ready) lair.stand(!slot && pick.trum, -nx * half * 1.5 + vx * 1.8, -nz * half * 1.5 + vz * 1.8, Math.atan2(-vx + nx * 0.7, -vz + nz * 0.7), now); // chờ bạn vào phòng thì bên kia để trống
  men.forEach((M, i) => {
    const s = i ? -1 : 1, F = M.fig, q = slot ? 0 : 0.85; F.root.position.set(slot && i ? 99 : nx * half * s, 0, nz * half * s); F.root.rotation.set(0, Math.atan2(-vx - nx * s * q, -vz - nz * s * q), 0);
    if (F.cloakU) { F.cloakU.uSpeed.value = 1.5; F.cloakU.uLift.value = F.cloakU.uSway.value = 0; } F.breeze = 0; pose(F, slot ? { rest: 1 } : {}, now + i * 2);
  });
  if (slot) { const k = clamp((grow += dt) / 1.5), up = 1 - (1 - k) ** 3 + 0.16 * Math.sin(PI * k); men[0].fig.root.scale.setScalar(shut(cur) ? 0.5 + 0.4 * share(quest.now) : cur === 'giong' ? 0.5 + 0.5 * up : 1); } // còn đang nuôi thì Gióng là chú bé, góp tới đâu lớn tới đó
  cam.position.set(-vx * far, slot ? 1.5 : 1.15, -vz * far); cam.up.set(0, 1, 0); cam.lookAt(0, slot ? 1.18 : 1.24, 0); cam.fov = 50; cam.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H);
  cam.updateProjectionMatrix(); fx.sync({ shots: [], zones: [], f: [], phase: 'menu' }, ME, 0, dt); stage.lens([]);
}
// Ảnh chân dung: chụp chính mô hình trên đất của họ, nên sửa mô hình thì ảnh tự đúng
function portraits(only) {
  U.uL.value.set(-0.42, 0.6, 0.68).normalize(); stage.size(240, 300, 1); cam.clearViewOffset(); cam.fov = 26; cam.updateProjectionMatrix();
  for (const id of only ? [only] : Object.keys(FIGURES)) { const F = id === 'chan' ? lair.man : cast[0][id], big = F.root.scale.x, head = new THREE.Vector3(); F.form?.(0); F.rig?.reset(); F.root.visible = true; F.root.position.set(0, 0, 0); F.root.rotation.set(0, -0.4, 0); pose(F, { rest: 1 }, 1); F.root.updateMatrixWorld(true); F.head.getWorldPosition(head); bias.setScalar(-999).setComponent(KITS[goc(id)]?.world ?? 1, 0); U.uBias.value.copy(bias); U.uFeet.value.forEach((v) => v.set(99, 0, 0)); cam.position.set(head.x, head.y + 0.1, head.z + 2.1 * big); cam.lookAt(head.x, head.y, head.z); shade.draw([F.root]); stage.render(); FACE[id] = stage.renderer.domElement.toDataURL('image/webp', 0.86); F.root.visible = false; }
  U.uL.value.copy(SUN); stage.size(); names();
}

// Trang này gọi tới tệp không còn trên mạng, tức là game vừa lên bản mới: mở lại trang để lấy bản mới, nhưng đợi người chơi về màn chính, và mười phút chỉ một lần
let banMoi = false; function doiBan() { if (!banMoi || state !== 'menu' || room || hoi.on) return; const t = +store0('trong-vo-lai') || 0; if (Date.now() - t > 600000 && store0('trong-vo-lai', Date.now())) location.reload(); }
const store0 = (k, v) => { try { return v ? (sessionStorage.setItem(k, v), true) : sessionStorage.getItem(k); } catch { return null; } };
addEventListener('ban-moi', () => { banMoi = true; doiBan(); });
let last = performance.now(), dangDoc = false; // dangDoc: đang đứng chờ xoay ngang
function frame(ms) {
  if (ms - last < gap) return;
  const raw = Math.min(100, ms - last), dt = raw / 1000; last = ms; const che = TOUCH && document.documentElement.classList.contains('doc'), doc = che && state === 'play' && !net; pad?.live(state === 'play' && !aside && !che); if (che && $('turnm').hidden === !!net) $('turnm').hidden = !net; if (doc !== dangDoc) { dangDoc = doc; if (state !== 'pause') sound.hush(doc); } if (state === 'pause' || doc) return; // cầm dọc giữa trận thì trận đứng chờ xoay lại, tiếng cũng đứng theo, không thì phim ra sân hình một đằng tiếng một nẻo
  if (PREFS.count) { fps.n++; if ((fps.t += raw) >= 500) { fps.text = `${Math.round((fps.n * 1000) / fps.t)} hình/giây`; fps.n = fps.t = 0; } }
  if (!inCut && state !== 'result') adapt?.(raw);
  let pace = (net?.pace ?? 1) * canh.pace * lair.pace; if (slow > 0) { slow -= dt; pace *= 0.35; if (net?.band) owed += dt * TICK * 0.65; } else if (owed > 0 && freeze <= 0) { owed -= dt * TICK * 0.3; pace *= 1.3; }
  if (net && state === 'result') net.nudge(); // xong trước thì vẫn gửi nốt phím, để máy kia cũng tính được tới hết trận
  if (net && state === 'play') { wait = net.ready ? 0 : wait + dt; if (wait > 20) return room ? room.drop() : stopMatch('Mất kết nối với chủ phòng.', ['Về màn chính', quitRoom]); if (wait > 0.6) hud.say(`${(room ?? hoi).mat ? 'Mất sóng, đang nối lại' : 'Đang chờ mạng'}… ${Math.ceil(20 - wait)}`, 0.3); }
  if (m) { const t = [fps.text, net && `${(room ?? hoi).ping > 220 || net.yeu || (room ?? hoi).mat ? 'Mạng yếu, trễ' : 'Trễ mạng'} ${Math.round((room ?? hoi).ping)} ms`].filter(Boolean).join(' · '); if ($('net').textContent !== t) $('net').textContent = t; }
  const now = (U.uTime.value += dt * pace); if (state === 'menu' || nhan.on || (!inCut && m && (m.phase === 'ready' || m.phase === 'over' || (!m.shots.length && !m.zones.length && (m.big !== undefined ? m.f[m.big].invuln > 0 : m.f.every((f) => !f.act && !f.stun && !f.force)))))) store.settle(); // đấu trùm chỉ có một hiệp dài, nên bộ hiệu ứng về muộn thì thay lúc trùm đổi giai đoạn
  if (nhan.on) return nhan.chay(dt, now);
  if (m && state !== 'menu') {
    acc = Math.min(acc + dt * pace, 0.12); while (acc >= DT && state === 'play') { acc -= DT; tick(); if (freeze <= 0) cam.updateMatrixWorld(); }
    if (state !== 'play') acc = 0; const back = freeze > 0 ? 0 : 1 - acc / DT;
    if (m.big !== undefined && !inCut) {
      const d = freeze > 0 ? 0 : dt * pace; men.forEach((M, i) => { if (i === m.big) return; animate(M, m.f[i], back, d, now); puppet(M, i, back, d, now); });
      if (show) lair.vao(m, men, ME, (show - m.show + (state === 'play' ? acc / DT : 0)) * DT, now, dt, post); else if (ended) lair.chay(m, ME, state === 'play' ? dt : 0, now, post);
      else { lair.frame(m, back, dt * pace, now, freeze > 0, ME); shake = Math.max(shake, lair.jolt()); post.uBlot.value = m.f[ME].blind; territory(dt * pace); follow(dt, now); hud.frame(m, dt); if (state === 'play') hud.awareness(m, cam); }
    } else if (show) canh.vao(m, men, ME, (show - m.show + (state === 'play' ? acc / DT : 0)) * DT, cam, post);
    else if (ended) { if (canh.chay(m, men, dt, cam, post) === 'song') men.forEach((M, i) => { animate(M, m.f[i], back, dt * pace, now); puppet(M, i, back, dt * pace, now); }); if (canh.xong && state === 'play') result(); if (canh.on === 'cho') follow(dt, now); }
    else if (inCut) { const q = film(); if (q) stage.main.scene = cuts.update(Math.min(RULES.cut[q[0]], q[1] + acc / DT) * DT, cam, post); }
    else { men.forEach((M, i) => { const d = freeze > 0 ? 0 : dt * pace; animate(M, m.f[i], back, d, now); puppet(M, i, back, d, now); }); post.uBlot.value = m.f[ME].blind; territory(dt * pace); follow(dt, now); if ((cutAge += dt) < 4) cuts.after(cutAge + CUT.end - CUT.out); hud.frame(m, dt); if (luyen) tapBar.frame(m, luyen, acc / DT); if (state === 'play') hud.awareness(m, cam); }
    if (luyen) tapBar.skip.hidden = !inCut || state !== 'play';
    guide?.show(state === 'play' && !inCut && !(m.big !== undefined && (show || ended || m.f[ME].down)) ? pad.guide(m.f[ME], rival(), yaw, ray()) : null, m.f[ME]); if (TOUCH) $('aim').classList.toggle('vao', state === 'play' && !inCut && sees(ray(), rival()));
    shield.frame(m, tone, men.map((M) => M.fig.root.position), freeze > 0 ? 0 : dt * pace, dt); fx.sync(inCut && m.phase === 'fight' ? { __proto__: m, phase: 'cut' } : m, ME, back * DT, freeze > 0 ? 0 : dt * pace, dt); stage.lens(inCut || canh.film ? cuts.lenses : fx.lenses);
  } else if (men[0]) backdrop(now, dt);
  if (m?.big !== undefined && state !== 'menu') { U.uFeet.value[0].copy(men[ME].fig.root.position); U.uFeet.value[1].set(99, 0, 99); } // bóng của trùm và đồng đội vẽ riêng ở san-trum.js
  else men.forEach((M, i) => { if (M && M.fig.root.parent === scene) U.uFeet.value[i].copy(M.hush && M.twin ? M.twin.fig.root.position : M.fig.root.position); }); // bóng chân của người đang tàng hình cũng không được lộ
  vet.ghi(); shade.draw(stage.plain ? null : m?.big !== undefined && state !== 'menu' ? [men[ME].fig.root, lair.shadow()] : state === 'menu' && pick.trum && lair.ready ? [men[0].fig.root, lair.man.root] : men.map((M) => M && (M.hush && M.twin?.fig.root.visible ? M.twin : M).fig.root)); const px = stage.px(); cuts.setPx(px); fx.setPx(px); stage.render();
}

// ---------- Tải: vẽ thử mọi thứ một lần để lần tung chiêu đầu tiên không bị khựng ----------
// Vết nứt chạy tiếp từ chỗ boot.js tải mã xong tới lúc khép kín
const from = shell.done, bar = (k) => shell.progress(from + (1 - from) * k, 'Đang dựng sân');
const breath = () => (document.hidden ? null : new Promise((ok) => setTimeout(ok))); // nhường cho thanh tải vẽ. Tab đang ẩn thì trình duyệt kéo mỗi lần chờ thành một giây
const mang = [pick.me, tu.on(pick.me), pick.foe].filter(Boolean); closet.want(...mang); names(); applyPad(); apply();
if (findCode(location.hash) || nhom.findCode(location.hash)) load().catch(() => {}); // mở bằng link mời thì kéo sẵn phần ghép phòng trong lúc dựng sân
setTimeout(async () => {
  // Hai tướng đứng ở màn chính thì chờ một chút cho kịp mặc đồ mới, còn lại về sau cũng được
  const dressed = closet.wait(mang, nhanh() && nhanh() < 3000 ? 1500 : 6000).then(() => thrifty() || closet.wait(Object.keys(FIGURES), 1000)); // mạng chậm thì cho vào màn chính trước, đồ mới về sau
  vet.net(0, 0, 0, 1, 1, 0); vet.ghi(); vet.xoa(); vet.ghi(); const cool = fx.warm(); cam.position.set(0, 2, 9); cam.lookAt(0, 1, 0); const P = stage.renderer.info.programs; let baked = 0;
  const watch = setInterval(() => bar(0.75 * (0.8 * P.filter((p) => p.isReady()).length / (P.length || 1) + 0.2 * baked)), 80);
  await Promise.all([...[scene, ...cuts.scenes].map(stage.compile), stage.compilePost(), stage.bake((k) => { baked = k; })]); clearInterval(watch);
  bar(0.72); await dressed; const C = cast[0]; for (const id in FIGURES) { C[id] = closet.make(id); C[id].root.visible = false; scene.add(C[id].root); if (closet.has(id)) fit.delete(id); } await stage.compile(scene); // ai chưa về kịp thì mặc tạm đồ cũ
  shade.draw([]); stage.render(); cool(); let n = 0; C.thuy.root.position.set(0, 0, 9); for (const [a, b, ts, id] of [['thuy', 'hoa', [0.5, 1.2, 1.6, 2.2, 2.9, 3.6, 4, 4.4]], ['hoa', 'ho', [0.3, 0.9, 1.15, 1.4, 1.6, 2.2, 2.55, 2.8]], ['ho', 'hoa', [0.4, 1.5, 1.9, 2.8]], ['giong', 'son', [0.4, 1.4, 2.3, 3, 3.7]], ['son', 'giong', [0.6, 1.8, 2.5, 3.7]], ['giong', 'son', [0.3, 0.9, 1.4, 1.9], 'mount'], ['loi', 'son', [0.3, 1, 1.7, 2.1, 2.6, 3.1, 3.8]]]) { cuts.start(C[a], C[b], id); for (const t of ts) { stage.main.scene = cuts.update(t, cam, post); stage.render(); bar(0.75 + 0.25 * ++n / 40); await breath(); } cuts.end(); cuts.after(9); stage.clearPost(); }
  booted(); for (const id in C) C[id].root.visible = false; portraits(); state = 'menu'; showcase(); shell.open(); $('go').disabled = $('invite').disabled = $('join').disabled = false; $('go').textContent = 'Đấu'; invited(); greet(); window.__game.loadMs = Math.round(performance.now()); last = performance.now(); stage.renderer.setAnimationLoop(frame); change(); setTimeout(catGame, 3000); doiBan();
}, 60);

// Móc để kiểm tra khi khung trình duyệt bị che: chạy s giây với nhịp đều, đo tốc độ vẽ
window.__game = { vet,
  get m() { return m; }, get state() { return state; }, get room() { return room; }, get net() { return net; }, get me() { return ME; }, get men() { return men; }, get luyen() { return luyen; }, fx, keys, tapped, stage, pad, store, closet, pick,
  start(a, b, level = 'vua') { Object.assign(pick, { me: a, foe: b, level, trum: false }); names(); choose(null); begin(); }, choose,
  async trum(ids, level = 'vua') { Object.assign(pick, { me: ids[0], level, trum: true }); await lair.load(); names(); choose(null); team = ids.length > 1 ? ids : null; begin(); }, lair, nhan, mates(fn) { mates = fn; },
  look(y, p) { yaw = y; pitch = p; }, foe(fn) { bot = fn; }, get yaw() { return yaw; },
  run(s, hz = 60) { stage.renderer.setAnimationLoop(null); for (let i = 0; i < s * hz; i++) frame(last + 1000 / hz); last = performance.now(); return m && { phase: m.phase, t: m.tick, hp: m.f.map((f) => Math.round(f.hp)), at: m.f.map((f) => [f.x, f.y, f.z].map((v) => +v.toFixed(1))) }; },
  live() { last = performance.now(); stage.renderer.setAnimationLoop(frame); },
  bench(w = 1920, h = 1080, n = 20) { const gl = stage.renderer.getContext(), b = new Uint8Array(4), one = () => { stage.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); }; stage.size(w, h, 1); for (let i = 0; i < 4; i++) one(); const t = performance.now(); for (let i = 0; i < n; i++) one(); const r = (performance.now() - t) / n; stage.size(); return +r.toFixed(1); },
};
