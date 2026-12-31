// Cài đặt của người chơi, nhớ trong trình duyệt. Không đụng tới luật đấu, nên hai người online chỉnh khác nhau vẫn chơi được với nhau
import { TOUCH } from './device.js';

export const GRAPHICS = {
  sharp: ['Độ nét', { auto: 'Tự động', low: 'Thấp', mid: 'Vừa', high: 'Cao' }],
  fps: ['Hình mỗi giây', { 30: '30', 60: '60', max: 'Tối đa' }],
  scene: ['Cảnh vật', { lite: 'Nhẹ', full: 'Đầy đủ' }],
  sparks: ['Hạt, tia lửa', { few: 'Ít', all: 'Nhiều' }],
  smooth: ['Khử răng cưa', { off: 'Tắt', on: 'Bật' }],
  glow: ['Quầng sáng', { off: 'Tắt', on: 'Bật' }],
};
export const SWITCHES = { calm: 'Giảm chớp và rung màn hình', count: 'Hiện số hình mỗi giây trong trận' };
export const ACTIONS = { z: 'Chiêu 1', x: 'Chiêu 2', c: 'Chiêu 3', v: 'Chiêu 4', f: 'Chiêu cuối', dash: 'Né', jump: 'Nhảy', block: 'Block' };
export const BUTTONS = ['atk', 'q', 'jump', 'block', 'z', 'x', 'c', 'v', 'f', 'stick'], SIZE = [0.6, 1.6];

export const defaults = (touch, calm = false) => ({
  sharp: 'auto', fps: touch ? '60' : 'max', scene: touch ? 'lite' : 'full', sparks: 'all', smooth: 'on', glow: 'on', calm, count: false,
  keys: { z: 'KeyZ', x: 'KeyX', c: 'KeyC', v: 'KeyV', f: 'KeyF', dash: 'KeyQ', jump: 'Space', block: 'Mouse2' }, pad: {}, // pad: chỉ ghi những nút đã dời, x y là phần của màn hình, m là cỡ
});

// ---------- Phím ----------
const NAMES = { Space: 'Space', Tab: 'Tab', ShiftLeft: 'Shift', ShiftRight: 'Shift phải', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backquote: '`', Minus: '-', Equal: '=', Mouse1: 'Chuột giữa', Mouse2: 'Chuột phải', Mouse3: 'Chuột bên', Mouse4: 'Chuột bên 2' };
const TAKEN = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyM']; // di chuyển và tắt tiếng
export const usable = (c) => typeof c === 'string' && (Object.hasOwn(NAMES, c) || /^(Key[A-Z]|Digit\d|Numpad\d)$/.test(c)) && !TAKEN.includes(c);
export const keyName = (c) => NAMES[c] ?? c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
// Phím đang thuộc chiêu khác thì hai chiêu đổi phím cho nhau, để không chiêu nào mất phím
export function bind(keys, act, code) { const other = Object.keys(keys).find((k) => keys[k] === code); return { ...keys, ...(other && { [other]: keys[act] }), [act]: code }; }

// ---------- Nút trên điện thoại ----------
const within = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
export const padCss = (pad) => Object.entries(pad).map(([k, { x, y, m }]) => { const at = (v) => `calc(${(v * 100).toFixed(2)}% - var(--s) * var(--m) * var(--u) / 2)`; return `.touch ${k === 'stick' ? '#stick' : `.skills [data-k=${k}]`}{--m:${m};left:${at(x)};top:${at(y)};right:auto;bottom:auto}`; }).join('\n');

// ---------- Đọc và ghi ----------
// Bản lưu cũ hoặc hỏng thì chỉ mục hỏng về mặc định
export function clean(raw, base) {
  const p = { ...base, keys: { ...base.keys }, pad: {} }; if (!raw || typeof raw !== 'object') return p;
  for (const k in GRAPHICS) if (Object.hasOwn(GRAPHICS[k][1], raw[k])) p[k] = raw[k];
  for (const k in SWITCHES) if (typeof raw[k] === 'boolean') p[k] = raw[k];
  const keys = { ...base.keys }; for (const k in keys) if (usable(raw.keys?.[k])) keys[k] = raw.keys[k];
  if (new Set(Object.values(keys)).size === Object.keys(keys).length) p.keys = keys; // hai chiêu trùng phím thì bỏ cả bộ
  for (const k of BUTTONS) { const b = raw.pad?.[k]; if (b && within(b.x, 0, 1) && within(b.y, 0, 1) && within(b.m, ...SIZE)) p.pad[k] = { x: b.x, y: b.y, m: b.m }; }
  return p;
}
const NAME = 'trong-vo', BOOT = 'trong-vo-dang-tai'; // trình duyệt chặn lưu (ẩn danh, khoá cookie) thì chỉ nhớ tới lúc đóng trang
export const store = (fn) => { try { return fn(localStorage); } catch { return null; } };
const fresh = () => defaults(TOUCH, globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
export const PREFS = clean(store((s) => JSON.parse(s.getItem(NAME))), fresh());
export const save = () => store((s) => s.setItem(NAME, JSON.stringify(PREFS)));
export const reset = () => { Object.assign(PREFS, { ...fresh(), pad: PREFS.pad }); save(); };

// Điện thoại chọn cảnh đầy đủ mà lần trước tải không xong thì máy không kham nổi: tự về cảnh nhẹ, không thì mở lại lần nào cũng hỏng
if (TOUCH && PREFS.scene === 'full') { if (store((s) => s.getItem(BOOT))) { PREFS.scene = 'lite'; save(); } else store((s) => s.setItem(BOOT, '1')); }
export const booted = () => store((s) => s.removeItem(BOOT));
export const LITE = PREFS.scene === 'lite'; // chốt lúc tải, vì shader chỉ dựng một lần
