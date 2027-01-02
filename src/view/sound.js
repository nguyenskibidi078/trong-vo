// Phát tiếng: mẫu đã dựng sẵn ở synth.js, ở đây chỉ lo to nhỏ, trái phải, xa gần, vang và nhường chỗ cho cú va
import { CUT, FLOOD } from './cutkit.js';
import { RISE } from './cut-mount.js';
import { RIDE } from './cut-ride.js';
import { SOAR } from './cut-sky.js';
import { SCORE as GIONG } from './phim-giong.js';
import { SCORE as HO } from './phim-ho.js';
import { SCORE as HOA } from './phim-hoa.js';
import { SCORE as LOI } from './phim-loi.js';
import { SCORE as CAO } from './phim-cao.js';
import { SCORE as LY } from './phim-ly.js';
import { SCORE as LAC } from './phim-lac.js';
import { SCORE as SON } from './phim-son.js';
import { SCORE as THUY } from './phim-thuy.js';
import { SCORE as CTHUY } from './canh-thuy.js';
import { SCORE as CHOA } from './canh-hoa.js';
import { SCORE as CHO } from './canh-ho.js';
import { SCORE as CGIONG } from './canh-giong.js';
import { SCORE as CSON } from './canh-son.js';
import { SCORE as CLOI } from './canh-loi.js';
import { SCORE as CCAO } from './canh-cao.js';
import { SCORE as CLY } from './canh-ly.js';
import { SCORE as CLAC } from './canh-lac.js';
import { SCORE as LONG } from './phim-long.js';
import { SCORE as CLONG } from './canh-long.js';
import { SCORE as NHAM } from './phim-nham.js';
import { SCORE as CNHAM } from './canh-nham.js';
import { SCORE as NGA } from './phim-nga.js';
import { SCORE as CNGA } from './canh-nga.js';
import { SCORE as NGUYET } from './phim-nguyet.js';
import { SCORE as CNGUYET } from './canh-nguyet.js';
import { SCORE as DIEP } from './phim-diep.js';
import { SCORE as CDIEP } from './canh-diep.js';
import { SCORE as SAM } from './phim-sam.js';
import { SCORE as CSAM } from './canh-sam.js';
import { SCORE as QUY } from './phim-quy.js';
import { SCORE as CQUY } from './canh-quy.js';
import { SCORE as CBACH } from './canh-bach.js';
import { goc } from './trangphuc.js';
import { RECIPES, SR } from './synth.js';

const bank = {}, last = {}, live = new Set(), late = {}, asked = []; let maker, ctx, main, fx, soft, hard, cine, wet, room, ir, muted = false;
const clip = (chans, sampleRate = SR) => { const b = new AudioBuffer({ length: chans[0].length, numberOfChannels: chans.length, sampleRate }); chans.forEach((x, i) => b.copyToChannel(x, i)); return b; };
(function forge() { // mạng đứt đúng lúc này thì thử lại, không thì cả buổi chơi không có tiếng
  const w = new Worker(typeof __TIENG__ === 'undefined' ? './src/view/synth.js' : __TIENG__, { type: 'module' }); w.onerror = () => { w.terminate(); setTimeout(forge, 4000); };
  w.onmessage = ({ data: [name, list] }) => { if (name === 'hall') { ir = list; return echo(); } bank[name] = list.map((x) => clip([x])); for (const [t, vol, pan, rate] of late[name] ?? []) { const now = ctx.currentTime, lag = Math.max(0, now - t); if (lag * rate < bank[name][0].duration) start(name, Math.max(t, now), vol, pan, rate, cine, 0.2, lag * rate); } delete late[name]; };
  maker = w; if (asked.length) w.postMessage(asked);
})();
const echo = () => { if (room && ir) room.buffer = clip(ir, ctx.sampleRate); }; // bộ vang chỉ nhận mẫu đúng tần số của loa; vang là tiếng xì nên lệch vài phần trăm không ai nghe ra

export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); const gain = (to, v = 1) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const top = new WaveShaperNode(ctx, { curve: Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return a < 0.75 ? x : Math.sign(x) * (0.75 + 0.23 * Math.tanh((a - 0.75) / 0.23)); }) }); top.connect(ctx.destination); // nhiều chiêu nổ cùng lúc cũng không vỡ tiếng
    const press = new DynamicsCompressorNode(ctx, { threshold: -14, knee: 12, ratio: 5, attack: 0.004, release: 0.16 }); press.connect(top);
    const lean = new BiquadFilterNode(ctx, { type: 'lowshelf', frequency: 110, gain: -4.5 }); lean.connect(press); // bớt siêu trầm: loa nhỏ không kêu nổi mà còn rè
    main = gain(lean, muted ? 0 : 0.7); fx = gain(main); soft = gain(fx); hard = gain(fx); cine = gain(main); wet = gain(main, 0.5); room = new ConvolverNode(ctx, { disableNormalization: true }); echo(); room.connect(wet);
  }
  ctx.resume();
}
export const toggle = () => { muted = !muted; if (main) main.gain.value = muted ? 0 : 0.7; return muted; };
export const quiet = () => muted;
export const hush = (on) => { if (ctx) on ? ctx.suspend() : ctx.resume(); };
export const still = () => { for (const s of live) s.stop(); live.clear(); for (const k in late) delete late[k]; if (ctx) for (const g of [fx, cine]) { g.gain.cancelScheduledValues(0); g.gain.value = 1; } if (ctx) { wet.gain.cancelScheduledValues(0); wet.gain.value = 0.5; } };

const UI = /^(tap|pick|open|up|down|full|win|lose)/, HIT = /^(ch_(bo|giam|mo|guc|chet|gam)$|nick|hit|heavy|cap|seal|whale|slam|clash|fight|round|tick|blaze|stomp|bamboo|thresh|cage|wheel|stake|trample|rout|tip|block$|do_|perfect|doll|crane|ink$|slit|gulp|hox$|implode|eclipse|wall|crumble|ram$|bounce|rod$|zap$|cloud$|heaven$|topple|dent|burst|volley|fling|khe|lo$|rong$|lac_hop|bite|chomp|beam)/, BIG = /^(heavy|seal|slam|clash|stomp|thresh|cage|stake|rout$|ink$|implode|eclipse|ram$|cloud$|heaven$|burst|volley|fling|bite|beam|perfect)/;
const held = {}; // mẫu đang kêu gần nhất của từng tiếng, để cắt được giữa chừng
// Tắt nhanh một tiếng còn đang kêu: thả nỏ sớm thì tiếng kéo dây phải dừng ngay
export function drop(name) { const [s, g] = held[name] ?? []; if (s && live.has(s)) { g.gain.setTargetAtTime(0, ctx.currentTime, 0.008); s.stop(ctx.currentTime + 0.06); } }
function start(name, t, vol, pan, rate, bus, back, skip = 0) {
  const list = bank[name], n = list.length, i = (last[name] = n > 1 ? ((last[name] ?? 0) + 1 + Math.floor(Math.random() * (n - 1))) % n : 0), s = new AudioBufferSourceNode(ctx, { buffer: list[i], playbackRate: rate * (n > 1 ? 0.95 + Math.random() * 0.1 : 1) }); // tiếng hay lặp thì mỗi lần khác đi một chút
  const g = new GainNode(ctx, { gain: vol }), p = new StereoPannerNode(ctx, { pan }), e = new GainNode(ctx, { gain: back }); s.connect(g).connect(p); p.connect(bus); p.connect(e).connect(room);
  s.start(t, skip); live.add(s); held[name] = [s, g]; s.onended = () => { live.delete(s); p.disconnect(); e.disconnect(); };
}
const DRY = /hoa|^(doll|pounce|stoop|crane|dot|ink|slit|seal)$/, VAST = /_ho$|^ho[zxcvf]|^(suck|turn|catch|gulp|implode|eclipse)$|^slice_(maw|eclipse|void)/, heard = {}; // Họa Sư đánh ngay trước mặt, Hố Đen vọng về từ rất xa
// vol 0..1 theo khoảng cách: càng xa càng nhỏ và càng nhiều vang. wait: giây chờ trước khi kêu
export function play(name, vol = 1, pan = 0, rate = 1, wait = 0, bo = '') { // bo: trang phục của người ra đòn, có tiếng riêng thì kêu tiếng ấy
  if (bank[`${name}@${bo}`]) name = `${name}@${bo}`;
  if (!ctx || !bank[name] || vol < 0.05 || (live.size > 28 && vol < 0.6)) return; const t = ctx.currentTime + wait; if (Math.abs(t - (heard[name] ?? -1)) < 0.035) return; heard[name] = t; // hai tiếng y hệt chồng khít chỉ làm to gấp đôi
  start(name, t, vol, pan, rate, UI.test(name) ? main : HIT.test(name) ? hard : soft, UI.test(name) ? 0.06 : (DRY.test(name) ? 0.05 : VAST.test(name) ? 0.42 : 0.2) + 0.3 * (1 - vol));
  if (BIG.test(name)) { const g = soft.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1 - 0.6 * vol, t, 0.012); g.setTargetAtTime(1, t + 0.16, 0.12); } // cú nặng thì mọi tiếng khác lùi lại một nhịp
}

// Cutscene: tiếng trong trận tắt dần, từng tiếng đặt đúng mốc hình. gap: đoạn phải im phăng phắc
const score = (cues, gap, len = CUT.end) => Object.assign(() => {
  if (!ctx) return; const t = ctx.currentTime + 0.02; fx.gain.setValueAtTime(1, t); fx.gain.linearRampToValueAtTime(0, t + 0.14); fx.gain.setValueAtTime(1, t + len - 0.1);
  for (const [at, name, vol = 1, pan = 0, rate = 1] of cues) if (bank[name]) start(name, t + at, vol, pan, rate, cine, 0.2); else (late[name] ??= []).push([t + at, vol, pan, rate]); // mẫu chưa dựng xong thì khi xong kêu tiếp từ đúng chỗ, phim không bị câm
  if (gap) for (const [g, v] of [[cine, 1], [wet, 0.5]]) { g.gain.setValueAtTime(v, t + gap[0] - 0.04); g.gain.linearRampToValueAtTime(0, t + gap[0] + 0.03); g.gain.setValueAtTime(v, t + gap[1] - 0.01); }
}, { cues });
export const CUTS = {
  thuy: score([[0, 'trong', 0.7, -0.2], [0.2, 'trong', 0.7, 0.2], [0.4, 'trong'], [0.5, 'crest'], [FLOOD.hit, 'slam', 0.5], [FLOOD.under - 0.02, 'deep'], [FLOOD.under - 0.2, 'dive', 0.9], [FLOOD.under + 0.4, 'school'], [FLOOD.flee + 0.1, 'eye'], [FLOOD.jaw, 'jaw'], [FLOOD.slam, 'bite'], [FLOOD.out + 0.02, 'gold'], [FLOOD.out + 0.04, 'whirl', 0.5]], null, FLOOD.end),
  hoa: score([[0, 'trong', 0.8], [0, 'inkup'], [0.83, 'swoop'], [1.08, 'nib'], [1.27, 'stroke'], [1.94, 'rip'], [CUT.out - 0.25, 'swoop', 0.8], [CUT.out, 'seal'], [CUT.out + 0.03, 'trong', 0.8]], [1.56, 1.94]),
  ho: score([[0, 'muffle'], [0.8, 'dread'], [CUT.out, 'blow']], [2.42, CUT.out]),
  mount: score([[0, 'charge'], [RIDE.stop + 0.02, 'neigh'], [RIDE.fire - 0.08, 'ignite'], [RIDE.forge - 0.06, 'forge'], [RIDE.leap, 'giong+c', 0.6], [RIDE.stomp, 'stomp'], [RIDE.stomp + 0.02, 'trong', 0.8]], null, RIDE.end),
  giong: score([[0, 'charge'], [SOAR.catch, 'stomp', 0.8], [SOAR.catch + 0.06, 'neigh'], [SOAR.climb, 'soar'], [SOAR.crest, 'moon'], [SOAR.dive, 'comet'], [SOAR.out, 'crash'], [SOAR.out + 0.3, 'neigh', 0.55]], null, SOAR.end),
  son: score([[0, 'trong', 0.8], [RISE.strike, 'chop'], [RISE.ring, 'cage', 0.8], [RISE.lift, 'rise'], [RISE.hang, 'loom'], [RISE.drop, 'plunge'], [RISE.far, 'crush'], [RISE.out, 'shatter']], [RISE.far - 0.05, RISE.far], RISE.end),
};
for (const reel of [HOA, HO, GIONG, SON, THUY, LOI, CAO, LY, LAC, CTHUY, CHOA, CHO, CGIONG, CSON, CLOI, CCAO, CLY, CLAC, LONG, CLONG, NHAM, CNHAM, NGA, CNGA, NGUYET, CNGUYET, DIEP, CDIEP, SAM, CSAM, QUY, CQUY, CBACH]) for (const k in reel) CUTS[k] = score(...reel[k]); // phim mới, bảng tiếng nằm cạnh mốc hình trong từng phim
// Tiếng của phim: tune là tên phim vừa dựng, id là tướng. Thiếu bảng tiếng thì phim câm chứ trận không được đứng
export const cut = (tune, id) => (CUTS[tune] ?? CUTS[id + '+'] ?? CUTS[id])?.();
// Dựng trước tiếng của mấy tướng sắp ra sân: cả bảng dựng lần lượt, máy yếu mất cả chục giây mà tiếng phim nằm cuối
const canTieng = (ids) => ids.flatMap((dang) => { const id = goc(dang), rieng = dang === id ? [] : Object.keys(RECIPES).filter((k) => k.endsWith('@' + dang)); return [...(id === 'chan' ? Object.keys(RECIPES).filter((k) => k.startsWith('ch_')) : []), ...rieng, ...[':vao', ':mung', '+'].flatMap((k) => (CUTS[dang + k] ?? CUTS[id + k])?.cues.map((q) => q[1]) ?? []), ...['ready_', 'heavy_', 'hit_', 'swing_', 'big_', 'dash_', 'nick_', 'do_'].map((k) => k + id), ...[...'zxcvf'].map((k) => id + k), 'perfect', 'gio']; });
export function need(...ids) { const L = canTieng(ids).filter((k) => !bank[k]); if (!L.length) return; asked.push(...L); maker.postMessage(L); }
export const du = (...ids) => canTieng(ids).every((k) => bank[k]); // tiếng của mấy người này dựng xong hết chưa
