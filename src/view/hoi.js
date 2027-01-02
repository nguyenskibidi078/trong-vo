// Phòng chờ của đội đánh trùm: ai đã vào, cầm tướng nào, sẵn sàng chưa. Đủ người sẵn sàng thì chủ phòng phát lệnh vào trận cho mọi máy cùng lúc
import { KITS } from '../sim/data.js';
import { BOSS } from '../sim/trum.js';
import { VER, createBand } from '../net/band.js';
import { newCode, openParty } from '../net/nhom.js';
import { TOUCH } from './device.js';
import { nhanMa, tu } from './trangphuc.js';

const LEVELS = Object.keys(BOSS.levels), WAIT = 12; // WAIT: mất mạng quá chừng này giây giữa trận thì tính là bỏ trận
// ready(): máy này đã tải xong trùm chưa. begin(ids, chỗ của mình, band). stop(câu báo, về phòng được không). change(): có gì đổi thì vẽ lại
export function createHoi({ pick, color, face, want, note, begin, stop, change, playing, sound }) {
  let R = null, team = [], seats = [], me = 0, game = 0, net = null, early = [], linked = false, seed = 1; // team: mọi người trong phòng [{ k, id, ok }], chủ phòng đứng đầu. seats: k của từng chỗ trong trận đang đánh
  const box = document.createElement('ul'); box.id = 'doi0'; document.getElementById('rstat').after(box); box.hidden = true;
  const esc = (id) => (Object.hasOwn(KITS, id) ? id : 'thuy'), mine = () => team[me];
  function draw() {
    if (team.length) want?.(team.map((q) => q.ao || q.id)); // kéo sẵn hình của cả đội về
    box.hidden = !R || !team.length; box.innerHTML = Array.from({ length: BOSS.party }, (_, i) => { const q = team[i]; return q ? `<li class="${q.ok ? 'ok' : ''}" style="--c:${color[q.id]}"><img alt="" src="${face[q.ao] ?? face[q.id] ?? ''}"><b>${i === me ? 'Bạn' : KITS[q.id].name}</b><small>${q.ok ? 'Sẵn sàng' : i === 0 ? 'Chủ phòng' : 'Đang chọn'}</small></li>` : '<li class="trong"><b>Chỗ trống</b></li>'; }).join(''); change();
  }
  const cast = () => { for (const q of team.slice(1)) R.send(q.k, { v: VER, team: team.map(({ id, ok, ao }) => [id, +ok, ao ?? '']), you: team.indexOf(q), level: pick.level, game }); draw(); };
  function go() { // chủ phòng: ai cũng sẵn sàng thì vào trận
    if (!R?.host || team.length < 2 || !team.every((q) => q.ok)) return; seed = (Math.random() * 2 ** 31) | 0; game = (game + 1) & 0xffff; seats = team.map((q) => q.k); const ids = team.map((q) => q.id), aos = team.map((q) => q.ao ?? ''); team.forEach((q) => { q.ok = false; q.lost = false; });
    for (let i = 1; i < seats.length; i++) R.send(seats[i], { v: VER, start: game, ids, aos, you: i, level: pick.level, seed }); enter(ids, 0, pick.level, aos);
  }
  function enter(ids, i, level, aos) {
    const g = game, band = createBand(ids, level, seed, i, (to, p, fast) => { const k = i === 0 ? seats[to] : 'chu'; if (fast) R?.fast(k, { g, ...p }); else R?.send(k, { g, ...p }); }, BOSS.show); net = band; early.splice(0).forEach(([from, p]) => { if (p.g === g) band.recv(p, from); }); begin(ids, i, band, aos); draw();
  }
  const packet = (from, p) => { if (p.g !== game) { if (((p.g - game) & 0xffff) < 9 && early.length < 900) early.push([from, p]); } else net?.recv(p, from); };
  function open(code, host) {
    shut(); game = 0; linked = false; me = 0; const at = openParty(code, host, BOSS.party - 1, {
      open() { note('Gửi link hoặc đọc mã này cho bạn bè, rồi giữ game mở:'); }, taken() { open(newCode(), true); },
      link(k) { linked = true; if (host) { if (!team.some((q) => q.k === k)) team.push({ k, id: 'thuy', ok: false }); cast(); note(`Có ${team.length} người trong phòng. Cả đội bấm Sẵn sàng là vào trận.`); document.title = '● Có người vào phòng'; } else { team = []; tell(); note('Đã vào phòng. Chọn tướng rồi bấm Sẵn sàng.'); } sound('up'); change(); },
      back(k) { if (host) { const i = seats.indexOf(k); if (net && i > 0) net.back(i); cast(); } else tell(); },
      msg(k, p) {
        if (p.g !== undefined) return packet(host ? seats.indexOf(k) : 0, p); if (p.v !== VER) return note('Hai bên đang mở hai bản game khác nhau. Mọi người hãy tải lại trang' + (TOUCH ? '.' : ' bằng Ctrl+F5.'));
        if (host) { const q = team.find((q) => q.k === k); if (!q) return; q.id = esc(p.id); q.ao = nhanMa(p.ao, q.id); q.ok = !!p.ok; cast(); go(); return; }
        if (p.start !== undefined) { if (!Array.isArray(p.ids) || p.ids.length < 2 || p.ids.length > BOSS.party || !p.ids.every((id) => Object.hasOwn(KITS, id)) || !LEVELS.includes(p.level)) return; game = p.start | 0; seed = p.seed | 0; me = p.you | 0; if (mine()) mine().ok = false; enter(p.ids, me, p.level, p.ids.map((id, i) => nhanMa(p.aos?.[i], id))); return; }
        if (Array.isArray(p.team)) { const was = mine(); me = p.you | 0; team = p.team.slice(0, BOSS.party).map(([id, ok, ao]) => ({ id: esc(id), ok: !!ok, ao: nhanMa(ao, esc(id)) })); if (mine() && !playing()) { mine().id = pick.me; mine().ao = tu.on(pick.me); } if (was && mine() && was.ok !== mine().ok && !playing()) mine().ok = was.ok; if (LEVELS.includes(p.level)) pick.level = p.level; draw(); }
      },
      gone(k, lost) {
        if (!host) { linked = false; const live = playing(); shut(); change(); return live ? stop(lost ? 'Mất kết nối với chủ phòng.' : 'Chủ phòng đã rời phòng.', code) : note(lost ? 'Mất kết nối với chủ phòng.' : 'Chủ phòng đã đóng phòng.'); }
        const i = seats.indexOf(k); if (net && i > 0) net.drop(i); team = team.filter((q) => q.k !== k); cast(); note(team.length > 1 ? 'Một người vừa rời phòng.' : 'Chưa có ai trong phòng. Link vẫn dùng được:');
      },
      wait() { note('Chưa thấy phòng, đang thử lại. Nhắc chủ phòng mở lại game, hoặc rời phòng để nhập lại mã.'); }, slow() { note('Mạng yếu, đang thử lại…'); }, fail(t) { const live = playing(); shut(); change(); live ? stop(t, code) : note(t); },
    }); R = at; if (host) team = [{ k: 'chu', id: pick.me, ao: tu.on(pick.me), ok: false }]; draw();
  }
  const tell = () => R?.send('chu', { v: VER, id: pick.me, ao: tu.on(pick.me), ok: !!mine()?.ok });
  function shut() { R?.close(); R = null; net = null; team = []; seats = []; early = []; box.hidden = true; }
  return {
    get on() { return !!R; }, get host() { return !!R?.host; }, get code() { return R?.code; }, get linked() { return linked && team.length > 1; }, get ok() { return !!mine()?.ok; }, get ping() { return R ? Math.max(0, ...(R.host ? seats.slice(1).map((k) => R.ping(k)) : [R.ping('chu')])) : 0; },
    get mat() { return !!R?.mat; }, open, leave() { linked = false; shut(); change(); }, drop() { net = null; },
    // Đổi tướng thì cả phòng thấy ngay
    hero() { if (!R || !mine()) return; mine().id = pick.me; mine().ao = tu.on(pick.me); R.host ? cast() : (tell(), draw()); }, level() { if (R?.host) cast(); },
    ready() { const q = mine(); if (!q) return; q.ok = true; q.id = pick.me; q.ao = tu.on(pick.me); document.title = 'Đông Sơn Đại Chiến'; if (R.host) { cast(); go(); } else { tell(); draw(); } },
  };
}
