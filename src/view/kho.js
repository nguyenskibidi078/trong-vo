// Kho hiệu ứng: khói lửa, đá, thú, nước nằm ngoài mã, kéo về sau khi đã vào game. Chưa về kịp thì sân vẫn dùng hiệu ứng vẽ sẵn trong mã.
// Chỉ kéo phần của hai tướng sắp đánh, cả mã lẫn hình; các tướng còn lại đợi mạng rảnh mới lấy, mạng yếu hay đang tiết kiệm dữ liệu thì chọn tới ai mới lấy của người ấy
import { RepeatWrapping } from 'three';
import { KITS } from './kits.js';
import { BO, goc } from './trangphuc.js';
import { inflate, texture } from './flesh.js';
import { goi } from './goi.js';
import { NEN, image, pull, thrifty } from './assets.js';

const HERO = Object.keys(KITS).filter((k) => k !== 'chung' && !BO[k]); // trang phục thì có người mặc mới kéo
export function createStore({ fx, cuts, stage }) {
  const files = {}, live = new Set(), due = [], xay = {}, xong = new Set(); let wanted = [], san = false, dich = 0; // xay: đang dựng, xong: dựng xong, đã xếp hàng chờ thay. dich: số lượt đang dịch shader cho bộ vừa thay
  const can = (id) => id === 'chung' || wanted.some((w) => w === id || goc(w) === id), opt = (id) => ({ uu: () => (can(id) ? 2 : NEN), tries: 1e9 });
  const get = (id) => (files[id] ??= (async () => {
    const K = KITS[id], tex = {}, bin = {}, o = opt(id), nen = BO[id] && get(goc(id)), ma = goi(id); await Promise.all([ma, nen, ...K.bin.map(async (n) => { bin[n] = await inflate(await pull(`fx/${n}.bin`, o)); }), ...K.tex.map(async ([n, srgb, rep]) => { const t = tex[n] = texture(await image(`fx/${n}.webp`, 0, o), srgb); if (rep) t.wrapS = t.wrapT = RepeatWrapping; })]);
    return { id, tex: Object.values(tex), make: K.make({ bin: (n) => bin[n], tex: (n) => tex[n] }, await ma) }; // phần của bản thường (nen) phải dựng trước, trang phục dùng ké
  })().catch((e) => { delete files[id]; throw e; }));
  // Dựng và dịch shader ở phía sau, xong mới xếp hàng chờ lúc sân rảnh để thay. Tải thì cùng lúc, còn thay thì phần chung phải vào trước
  const build = (id) => (xay[id] ??= (async () => {
    const G = get(id); G.catch(() => {}); if (id !== 'chung') await build('chung'); const { make, tex } = await G; live.add(id);
    const kits = Object.entries(make).map(([k, f]) => [k, fx.build(k, f)]), keep = [...new Set(kits.map(([, k]) => k))].flatMap((k) => k.warm?.() ?? []); // giữ lại các mẫu này, bỏ đi thì chương trình shader cũng bị xoá
    const pack = stage.pack(keep); await stage.compile(pack); await stage.taste(pack); for (const t of tex) { stage.renderer.initTexture(t); await new Promise((ok) => setTimeout(ok, 16)); } due.push({ id, kits, keep }); xong.add(id);
  })().catch((e) => { delete xay[id]; throw e; }));
  async function run() {
    const L = await Promise.allSettled(['chung', ...wanted].map(build)); for (const q of L) if (q.reason) console.warn(q.reason);
    if (san || thrifty()) return; san = true; for (const id of HERO) if (!files[id]) { try { await get(id); } catch { break; } if (thrifty()) break; } san = false; // tải sẵn thôi, chưa dựng
  }
  return {
    live, co: (...ids) => ['chung', ...ids.flatMap((id) => [goc(id), id])].every((id) => !KITS[id] || xong.has(id)), get ready() { return !due.length && !dich && ['chung', ...wanted].every((id) => xong.has(id)); }, want(...ids) { wanted = [...new Set(ids.flatMap((id) => [goc(id), id]))].filter((id) => KITS[id]); if (!wanted.every((id) => xong.has(id))) run(); },
    // Gọi khi không ai đang ra đòn: màn chính, lúc chờ vào hiệp, lúc hết hiệp
    settle() { if (!due.length) return; for (const { id, kits } of due.splice(0)) { for (const [k] of kits) fx.install(k); if (id !== 'chung') cuts.dress(fx, id); } dich++; Promise.allSettled([stage.scene, ...cuts.scenes].map((s) => stage.compile(s).then(() => stage.taste(s)))).then(() => { dich--; }); },
  };
}
