// Tủ áo: năm tướng bản mới kéo về từng người một, người đang cần đi trước; mạng yếu thì chỉ kéo người đang cần. Chưa về kịp thì sân vẫn dùng bản dựng sẵn trong mã, nên mạng yếu vẫn vào trận được ngay
import { FIGURES } from './figures.js';
import { MOI } from './heroes.js';
import { khoacCap } from './cap.js';
import { inflate, texture, unpack } from './flesh.js';
import { image, pull, thrifty } from './assets.js';
import { LITE } from './prefs.js';
import { BO, tep } from './trangphuc.js';

export function createCloset(come, wear = (F) => F) { // come(id): đồ của tướng này đã về đủ
  const kit = {}, line = Object.keys(FIGURES), need = new Set(), xin = new Set(), waits = []; let busy = false;
  async function fetchOne(id) {
    const [raw, color, bump, stuff] = await Promise.all([pull(`tuong/${tep(id, '.bin')}`), image(`tuong/${id}-mau.webp`), image(`tuong/${tep(id, '-noi.webp')}`, LITE ? 512 : 0), image(`tuong/${id}-chat.webp`)]); // điện thoại: ảnh gồ ghề thu còn một nửa cho nhẹ bộ nhớ
    const them = {}; for (const k of BO[id]?.anh ?? []) them[k] = texture(await image(`tuong/${id}-${k}.webp`), true);
    const body = unpack(await inflate(raw)); kit[id] = [body, { color: texture(color, true), bump: texture(bump), stuff: texture(stuff), ...them }];
  }
  const next = () => line.find((id) => need.has(id)) ?? (thrifty() ? undefined : line[0]);
  async function run() {
    if (busy) return; busy = true;
    for (let bad = 0, id; bad < 6 && (id = next()); ) { line.splice(line.indexOf(id), 1); try { await fetchOne(id); come(id); for (const w of [...waits]) w(); } catch (e) { console.warn(e); bad++; line.push(id); } }
    busy = false;
  }
  return {
    has: (id) => !!kit[id],
    make: (id) => wear(kit[id] ? (MOI[id] ?? khoacCap(id))(...kit[id]) : FIGURES[id](), id), // wear: khoác thêm lớp vết thương trước khi dịch shader
    // Cần gấp mấy người này: đẩy lên đầu hàng. Trang phục không nằm sẵn trong hàng, có người mặc mới kéo về
    want(...ids) { ids.forEach((id) => { need.add(id); if (BO[id] && !xin.has(id)) { xin.add(id); line.push(id); } }); for (const id of ids.reverse()) { const k = line.indexOf(id); if (k >= 0) line.unshift(...line.splice(k, 1)); } run(); },
    // Trang xem cho thay cả chục bộ: cởi ra thì trả lại bộ nhớ, mặc lại thì kéo về lần nữa
    quen(id) { if (!BO[id] || !kit[id]) return; for (const t of Object.values(kit[id][1])) { t.dispose(); t.image?.close?.(); } delete kit[id]; xin.delete(id); need.delete(id); },
    // Chờ đủ mấy người này, nhưng không quá ms
    wait: (ids, ms) => new Promise((ok) => { const look = () => { if (ids.every((id) => kit[id])) { waits.splice(waits.indexOf(look), 1); ok(); } }; waits.push(look); setTimeout(ok, ms); look(); }),
  };
}
