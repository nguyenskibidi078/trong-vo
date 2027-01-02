// Kho hiệu ứng: khói lửa, đá, thú, nước nằm ngoài mã, kéo về sau khi đã vào game. Chưa về kịp thì sân vẫn dùng hiệu ứng vẽ sẵn trong mã.
// Chỉ kéo phần của hai tướng sắp đánh; ba tướng còn lại đợi mạng rảnh mới lấy, mạng yếu hay đang tiết kiệm dữ liệu thì chọn tới ai mới lấy của người ấy
import { RepeatWrapping } from 'three';
import { KITS } from './kits.js';
import { BO, goc } from './trangphuc.js';
import { inflate, texture } from './flesh.js';
import { image, pull, thrifty } from './assets.js';

const HERO = Object.keys(KITS).filter((k) => k !== 'chung' && !BO[k]); // trang phục thì có người mặc mới kéo
export function createStore({ fx, cuts, stage }) {
  const files = {}, live = new Set(), due = []; let wanted = [], busy = false, dich = 0; // dich: số lượt đang dịch shader cho bộ vừa thay
  const get = (id) => (files[id] ??= (async () => {
    const K = KITS[id], tex = {}, bin = {}; if (BO[id]) await get(goc(id)); await Promise.all([...K.bin.map(async (n) => { bin[n] = await inflate(await pull(`fx/${n}.bin`)); }), ...K.tex.map(async ([n, srgb, rep]) => { const t = tex[n] = texture(await image(`fx/${n}.webp`), srgb); if (rep) t.wrapS = t.wrapT = RepeatWrapping; })]);
    return { id, tex: Object.values(tex), make: K.make({ bin: (n) => bin[n], tex: (n) => tex[n] }) };
  })().catch((e) => { delete files[id]; throw e; }));
  // Dựng và dịch shader ở phía sau, xong mới xếp hàng chờ lúc sân rảnh để thay
  async function build(id) {
    if (live.has(id)) return; const { make, tex } = await get(id); if (live.has(id)) return; live.add(id);
    const kits = Object.entries(make).map(([k, f]) => [k, fx.build(k, f)]), keep = [...new Set(kits.map(([, k]) => k))].flatMap((k) => k.warm?.() ?? []); // giữ lại các mẫu này, bỏ đi thì chương trình shader cũng bị xoá
    const pack = stage.pack(keep); await stage.compile(pack); await stage.taste(pack); for (const t of tex) { stage.renderer.initTexture(t); await new Promise((ok) => setTimeout(ok, 16)); } due.push({ id, kits, keep });
  }
  async function run() {
    if (busy) return; busy = true;
    try { for (let was = ''; was !== wanted.join(); ) { was = wanted.join(); await build('chung'); await Promise.all(wanted.map(build)); } } catch (e) { console.warn(e); }
    busy = false; if (!thrifty()) for (const id of HERO) if (!files[id]) { try { await get(id); } catch { break; } if (busy) break; } // tải sẵn thôi, chưa dựng
  }
  return {
    live, get ready() { return !busy && !due.length && !dich && live.has('chung') && wanted.every((id) => live.has(id)); }, want(...ids) { wanted = [...new Set(ids.flatMap((id) => [goc(id), id]))].filter((id) => KITS[id]); if (!wanted.every((id) => live.has(id))) run(); },
    // Gọi khi không ai đang ra đòn: màn chính, lúc chờ vào hiệp, lúc hết hiệp
    settle() { if (!due.length) return; for (const { id, kits } of due.splice(0)) { for (const [k] of kits) fx.install(k); if (id !== 'chung') cuts.dress(fx, id); } dich++; Promise.allSettled([stage.scene, ...cuts.scenes].map((s) => stage.compile(s).then(() => stage.taste(s)))).then(() => { dich--; }); },
  };
}
