// Tủ áo: ai đang cần thì kéo hết cùng lúc và đi trước mọi thứ khác, còn lại kéo sẵn từng người một lúc rảnh; mạng yếu thì chỉ kéo người đang cần. Chưa về kịp thì sân vẫn dùng bản dựng sẵn trong mã, nên mạng yếu vẫn vào trận được ngay
import { FIGURES } from './figures.js';
import { MOI } from './heroes.js';
import { khoacCap } from './cap.js';
import { inflate, texture, unpack } from './flesh.js';
import { NEN, image, pull, thrifty } from './assets.js';
import { LITE } from './prefs.js';
import { BO, tep } from './trangphuc.js';

export function createCloset(come, wear = (F) => F) { // come(id): đồ của tướng này đã về đủ
  const kit = {}, line = Object.keys(FIGURES), xin = new Set(), waits = []; let can = [], n = 0, san = false; // line: chưa kéo, can: những người đang cần, mới gọi đứng trước, n: lần gọi cuối có mấy người
  async function fetchOne(id) {
    const opt = { uu: () => { const i = can.indexOf(id); return i < 0 ? NEN : i < n ? 0 : NEN - 1; }, tries: 1e9 }, [raw, color, bump, stuff] = await Promise.all([pull(`tuong/${tep(id, '.bin')}`, opt), image(`tuong/${id}-mau.webp`, 0, opt), image(`tuong/${tep(id, '-noi.webp')}`, LITE ? 512 : 0, opt), image(`tuong/${id}-chat.webp`, 0, opt)]); // điện thoại: ảnh gồ ghề thu còn một nửa cho nhẹ bộ nhớ
    const them = {}; for (const k of BO[id]?.anh ?? []) them[k] = texture(await image(`tuong/${id}-${k}.webp`, 0, opt), true);
    const body = unpack(await inflate(raw)); kit[id] = [body, { color: texture(color, true), bump: texture(bump), stuff: texture(stuff), ...them }];
  }
  async function keo(id) { line.splice(line.indexOf(id), 1); try { await fetchOne(id); come(id); for (const w of [...waits]) w(); } catch (e) { console.warn(e); line.push(id); } }
  async function run() {
    for (const id of can) if (line.includes(id)) keo(id);
    if (san) return; san = true; for (let bad = 0; bad < 6 && line.length && !thrifty(); ) { const id = line.find((k) => !BO[k]); if (!id) break; await keo(id); if (!kit[id]) bad++; } san = false; // tải sẵn: lần lượt từng người
  }
  return {
    has: (id) => !!kit[id],
    make: (id) => wear(kit[id] ? (MOI[id] ?? khoacCap(id))(...kit[id]) : FIGURES[id](), id), // wear: khoác thêm lớp vết thương trước khi dịch shader
    // Cần gấp mấy người này, ai gọi trước đó thì lùi ra sau hiệu ứng của hai người sắp đánh. Trang phục không nằm sẵn trong hàng, có người mặc mới kéo về
    want(...ids) { n = ids.length; can = [...new Set([...ids, ...can])].slice(0, Math.max(5, n)); ids.forEach((id) => { if (BO[id] && !xin.has(id)) { xin.add(id); line.push(id); } }); run(); },
    // Trang xem cho thay cả chục bộ: cởi ra thì trả lại bộ nhớ, mặc lại thì kéo về lần nữa
    quen(id) { if (!BO[id] || !kit[id]) return; for (const t of Object.values(kit[id][1])) { t.dispose(); t.image?.close?.(); } delete kit[id]; xin.delete(id); },
    // Chờ đủ mấy người này, nhưng không quá ms
    wait: (ids, ms) => new Promise((ok) => { const look = () => { if (ids.every((id) => kit[id])) { waits.splice(waits.indexOf(look), 1); ok(); } }; waits.push(look); setTimeout(ok, ms); look(); }),
  };
}
