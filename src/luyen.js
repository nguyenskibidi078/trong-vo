// Phòng huấn luyện: một trận thật mà không ai thua. Chỉ bấm phím thay hình nộm và chỉnh lại máu, hồi chiêu sau mỗi nhịp, nên luật trong src/sim không phải đổi gì và chơi online không dính tới tệp này
import { KITS, RULES, TICK } from './sim/data.js';
import { createMatch, idle, step } from './sim/match.js';
import { prey } from './sim/skills.js';

// Đòn đem ra tập Block và số mét nên đứng. Bỏ những chiêu không gây đòn ngay hoặc trúng rải rác nhiều lần, vì không có một nhịp rõ để canh. Chiêu cuối đỡ không được nên cũng không có
export const DRILLS = {
  thuy: { atk: 2.6, z: 10, c: 9, v: 10 }, hoa: { atk: 2.6, z: 10, c: 8 }, ho: { atk: 2.6, z: 7, x: 7 }, giong: { atk: 2.6, z: 7, c: 7, v: 11 },
  son: { atk: 2.6, z: 11, c: 9, v: 9 }, loi: { atk: 2.8, z: 9, x: 9, c: 8, v: 10 }, cao: { atk: 9, z: 10, c: 9, v: 11 }, ly: { atk: 2.3, z: 6, x: 10, c: 6, v: 2.6 },
};
export const CHOICES = {
  bai: { thu: 'Thử chiêu', do: 'Tập Block' },
  nom: { yen: 'Đứng yên', di: 'Đi lại', do: 'Giơ đỡ', danh: 'Đánh trả' },
  hoi: { ngay: 'Hồi ngay', that: 'Như trận thật' },
  don: { atk: 'Đánh thường', chieu: 'Chiêu', tron: 'Trộn cả hai' },
  nhip: { cham: 'Chậm', nhanh: 'Nhanh', bat: 'Bất ngờ' },
};
export const fresh = () => ({ bai: 'thu', nom: 'yen', hoi: 'ngay', don: 'tron', nhip: 'cham' });

const BEAT = { cham: 150, nhanh: 90 }, CUE = { cham: 40, nhanh: 24 }, REST = 45; // BEAT: số nhịp giữa hai cú chạm, CUE: hai tiếng gõ báo trước cách nhau chừng này, REST: đỡ xong được nghỉ ít nhất chừng này
const HEAVY = ['wave', 'void', 'pyre', 'heaven', 'cage', 'stroke', 'volley'], LATE = 24, EDGE = RULES.block.perfect; // LATE: trúng đòn rồi mới bấm trong chừng này nhịp thì vẫn là bấm muộn, lâu hơn thì coi như không bấm
const SLOW = RULES.run * RULES.block.move, look = (e, t = 0) => { const k = (t / TICK) * Math.min(1, SLOW / (Math.hypot(e.vx ?? 0, e.vz ?? 0) || 1)); return { ...idle(), aim: { x: e.x + (e.vx ?? 0) * k, y: e.y + 0.9, z: e.z + (e.vz ?? 0) * k } }; }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// look: nhìn vào người kia, ngắm đón trước t nhịp, coi như họ vừa đi vừa giơ đỡ
// Còn mấy nhịp nữa thì đòn của người i chạm vào người kia, tính bằng cách chép trận ra rồi chạy thử. key: thử bấm chiêu này ngay bây giờ, không có thì đòn đang bay rồi. t0: nhịp ngắm đón, walk: phím người kia đang giữ. null: không trúng
export function ahead(m, i, key, t0 = 0, walk = {}) {
  const c = JSON.parse(JSON.stringify({ ...m, events: [], later: [] })), f = c.f[i], e = c.f[1 - i]; Object.assign(e, { act: null, guard: 0, iframes: 0, invuln: 0 }); if (key) { f.atkCd = 0; if (key !== 'atk') f.cd[key] = 0; f.prev = {}; }
  for (let t = 1; t < 180; t++) { const I = [], { fwd = 0, side = 0, yaw = 0 } = walk; I[1 - i] = { ...look(f), fwd, side, yaw, block: true }; I[i] = look(e, t0); if (key && t === 1) I[i][key] = true; step(c, I); if (c.events.some((q) => (q.t === 'hit' && q.by === i) || (q.t === 'perfect' && q.by !== i))) return t; if (c.phase !== 'fight') return null; }
  return null;
}

// opt: các lựa chọn ở CHOICES, đổi lúc nào cũng được. me: người chơi là người thứ mấy. fight: cách đánh của máy cho kiểu Đánh trả. rnd: để kiểm thử chạy lại y hệt
export function createLuyen(opt, { me = 0, fight = null, rnd = Math.random } = {}) {
  const foe = 1 - me, L = {
    opt, plan: null, out: [], // plan: đòn hình nộm đang sửa soạn hoặc đã tung, at là nhịp nó chạm người. out: việc vừa xảy ra, main.js lấy ra để kêu tiếng và viết lời chấm
    so: { n: 0, perfect: 0, chuoi: 0, dai: 0 }, dam: { n: 0, dmg: 0, top: 0 }, // so: điểm tập Block, dam: combo đang đánh
  };
  let walk = {}, press = -99, drop = -99, held = false, tried = false, wait = null, last = null; // press drop: nhịp vừa bấm, vừa buông nút Block. wait: đòn đã trúng mà chưa biết là bấm muộn hay không bấm. last: nhịp đòn trước chạm

  const grade = (kind, more = {}) => { const S = L.so, ok = kind === 'perfect'; if (kind !== 'ne') { S.n++; if (ok) S.perfect++; S.chuoi = ok ? S.chuoi + 1 : 0; S.dai = Math.max(S.dai, S.chuoi); } L.out.push({ t: 'cham', kind, ...more }); };
  const loose = (m) => m.shots.some((s) => s.by === foe) || m.zones.some((q) => q.by === foe && q.kind !== 'soul'); // đòn của hình nộm còn đang diễn
  const calm = (m) => { const a = m.f[foe], b = m.f[me]; return !a.act && a.stun <= 0 && !a.force && b.stun <= 0 && !b.force && !loose(m); };

  function next(m) {
    const K = DRILLS[m.f[foe].id], all = Object.keys(K).filter((k) => (L.opt.don === 'tron' ? true : (k === 'atk') === (L.opt.don === 'atk'))), key = all[Math.min(all.length - 1, Math.floor(rnd() * all.length))], now = m.tick + REST, beat = BEAT[L.opt.nhip];
    let at = now + 20 + Math.round(rnd() * 130); if (beat) { at = last === null ? m.tick + beat : last + beat; while (at < now) at += beat / 2; } // giữ đúng phách của đòn trước, chiêu dài quá thì bỏ qua nửa phách
    L.plan = { key, far: K[key], at, lead: null, d: -9, go: 0, cue: 2, miss: 0 };
  }
  function drill(m, input) {
    const f = m.f[foe], e = m.f[me], d = far(f, e); if (!L.plan && calm(m)) next(m); const P = L.plan; if (!P || P.go) return input;
    if (f.stun > 0 || f.force) { L.plan = null; return input; } // bị đánh giữa chừng thì sửa soạn lại
    input.fwd = Math.abs(d - P.far) < 0.25 ? 0 : Math.max(-1, Math.min(1, (d - P.far) * 1.2)); input.yaw = Math.atan2(-(e.x - f.x), -(e.z - f.z));
    if (Math.abs(d - P.d) > 0.3 || P.lead === null) { if (m.tick % 4) return input; P.d = d; P.lead = ahead(m, foe, P.key, P.lead ?? 0, walk); }
    if (P.lead === null) { if (m.tick + 30 > P.at) { P.at += 15; P.far = Math.max(2.3, P.far * 0.85); if (++P.miss > 8) L.plan = null; } } else if (m.tick + P.lead >= P.at) { P.at = m.tick + P.lead; P.go = m.tick; input.fwd = 0; input[P.key] = true; } // chưa với tới thì lùi đòn lại mà áp sát thêm, mãi không tới thì đổi đòn khác
    return input;
  }
  // Phím của hình nộm ở nhịp này, dùng thay cho máy đánh
  L.dich = (m, i) => {
    const e = prey(m, 1 - i), f = m.f[i], input = look(e, L.opt.bai === 'do' ? L.plan?.lead ?? 0 : 0); if (m.phase !== 'fight') return idle();
    if (L.opt.bai === 'do') return drill(m, input);
    if (L.opt.nom === 'danh' && fight) return fight(m, i);
    if (L.opt.nom === 'do') input.block = true;
    if (L.opt.nom === 'di') { const d = far(f, e); input.yaw = Math.atan2(-(e.x - f.x), -(e.z - f.z)); input.side = Math.sin(m.tick / 47) > 0 ? 1 : -1; input.fwd = d > 9 ? 1 : d < 5 ? -1 : 0; }
    return input;
  };

  // Vì sao không được perfect: guard là số nhịp đã đỡ lúc đòn chạm
  function judge(m, e) {
    const f = m.f[me], P = L.plan, ago = m.tick - press, key = P.key; P.done = true; last = m.tick;
    if (e.t === 'perfect') return grade('perfect', { key, off: ago }); if (e.t === 'dodge') return grade('ne', { key });
    if (e.block) return ago >= EDGE ? grade('som', { key, off: ago, by: ago - EDGE + 1, block: e.block }) : grade('don', { key, off: ago, block: e.block }); // vừa bấm mà vẫn không perfect là vì mới bấm hụt xong
    if (held && f.guard) return grade('lung', { key }); if (held && ago > 1) return grade('ban', { key }); if (m.tick - drop <= 20) return grade('buong', { key, off: m.tick - press });
    wait = { at: m.tick, key };
  }
  // Gọi sau mỗi nhịp của trận. input: phím người chơi vừa bấm
  L.sau = (m, input) => {
    const f = m.f[me], d = m.f[foe], now = m.tick; walk = input; if (input.block !== held) { held = input.block; if (held) press = now; else drop = now; }
    m.clock = RULES.clock; for (const q of m.f) { q.wins = 0; if (!q.combo.dmg && q.hp < q.max) q.hp = q.hp < q.max / 2 ? q.max : Math.min(q.max, q.hp + q.max * 0.03); } // một combo lấy nhiều nhất 40% máu, hết combo mà dưới một nửa thì đầy lại ngay, nên không ai gục được
    if (m.phase !== 'fight') return;
    if (L.opt.bai === 'thu' && L.opt.hoi === 'ngay') {
      const busy = m.shots.filter((s) => s.by === me).length + m.zones.filter((q) => q.by === me).length > 7; // chiêu chồng lên nhau nhiều quá thì máy yếu không vẽ kịp
      for (const k in f.cd) f.cd[k] = Math.min(f.cd[k], busy || f.act ? 30 : 12); f.dashCd = Math.min(f.dashCd, 30);
      if (!f.ride && f.act?.key !== 'f' && ![...m.shots, ...m.zones].some((q) => q.by === me && HEAVY.includes(q.kind))) f.rage = Math.min(RULES.rageMax, f.rage + 1.5);
    }
    if (L.opt.bai === 'do') for (const k in d.cd) d.cd[k] = 0;
    for (const e of m.events) {
      if (e.t === 'hit' && e.by === me && e.dmg > 0) { const D = L.dam; D.dmg = Math.round(d.combo.dmg); D.n = Math.max(1, d.combo.n); D.top = Math.max(D.top, D.dmg); L.out.push({ t: 'dam' }); }
      const P = L.plan; if (L.opt.bai === 'do' && P?.go && !P.done && ((e.t === 'hit' && e.by === foe) || ((e.t === 'perfect' || e.t === 'dodge') && e.by === me))) judge(m, e);
    }
    if (wait && press >= wait.at) { grade('muon', { key: wait.key, by: now - wait.at, off: wait.at - press }); wait = null; } else if (wait && now - wait.at > LATE) { grade('khong', { key: wait.key }); wait = null; }
    if (KITS[f.id].f.window && input.f && !tried && !f.veil && f.act?.key !== 'f') L.out.push({ t: 'phan' }); tried = input.f; // Hồ Ly Tinh chưa trúng đòn mà bấm chiêu cuối
    const P = L.plan; if (!P || L.opt.bai !== 'do') return;
    if (!P.go) { const c = CUE[L.opt.nhip]; if (c && P.cue && P.at - now <= c * P.cue && P.lead !== null) { if (P.at - now > c * (P.cue - 1)) L.out.push({ t: 'go', n: P.cue }); P.cue--; } }
    else if (!P.done && now - P.go > 3 && calm(m)) L.plan = null; // đánh trượt thì không tính
    else if (!P.done && (now - P.go) % 6 === 5) P.at = now + (ahead(m, foe, null, P.lead, walk) ?? P.at - now); // người chơi đang chạy nên chỗ chạm xê dịch
    else if (P.done && !wait && now - last > 12 && calm(m)) L.plan = null;
  };
  L.lay = () => { const q = L.out; L.out = []; return q; };
  // Bỏ qua phim chiêu cuối: nhảy tới nhịp cuối của phim, sát thương vẫn tính như thường
  L.bo = (m) => { if (m.phase === 'cut') m.cut.t = RULES.cut[m.cut.id] - 1; };
  return L;
}

// Trận tập vào thẳng lúc đang đấu, hai người đứng cách nhau một đoạn vừa tầm
export function arena(a, b) {
  const m = createMatch(a, b); m.phase = 'fight'; const [p, q] = m.f, l = Math.hypot(p.x - q.x, p.z - q.z), ux = (q.x - p.x) / l, uz = (q.z - p.z) / l;
  Object.assign(p, { x: -ux * 3.5, z: -uz * 3.5, yaw: Math.atan2(-ux, -uz) }); Object.assign(q, { x: ux * 3.5, z: uz * 3.5, yaw: Math.atan2(ux, uz) }); return m;
}
