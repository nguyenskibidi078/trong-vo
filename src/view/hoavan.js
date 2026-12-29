// Hoa văn trống đồng: người múa, chim Lạc, thuyền, mỗi thứ hai dáng. Chỉ tính ra chuỗi SVG, không đụng tới trình duyệt.
// Đơn vị: mặt trống bán kính 1000, tâm ở 0 0. Hình vẽ phẳng trước (chân ở y = 0, đầu ở y = -100, mặt quay sang trái) rồi uốn theo vành, đầu hướng ra mép như trên trống Ngọc Lũ
const T = Math.PI * 2, f = (v) => +v.toFixed(1);
const at = (a, r) => `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
const bend = (d, r, s) => d.replace(/(-?[\d.]+)[ ,]?(-?[\d.]+)/g, (_, x, y) => at((x * s) / (r + 45 * s) - T / 4, r - y * s) + ' ');

// ---------- Người múa đội mũ lông chim, cầm rìu hoặc thổi khèn ----------
const BODY = 'M-9-50L-11-68Q-2-72 8-68L10-50ZM-14-75Q-11-85-3-85Q6-84 5-74Q3-67-4-67Q-10-68-14-75ZM-13-79L-27-97Q-15-97-9-88L-10-112Q1-104 1-90L12-112Q18-99 9-86L32-99Q28-83 6-73Z', SKIRT = 'M11-53L13-43L36-25L33-15L9-31L2-25L-15-27L-10-52Z';
const STEP = ['M3-26L-13-14L-19 2L-37 2L-37-2L-26-3L-22-17L-7-32ZM13-32L23-20L30-5L30 2L10 2L10-2L19-3L13-17L1-30Z', 'M2-25L-16-21L-14-7L-30-5L-31-9L-22-11L-26-27L-7-32ZM13-32L14-16L12 2L-7 2L-7-2L3-3L5-16L0-30Z'];
const AXE = ['M-8-68L-27-60L-37-70L-33-74L-26-66L-7-72ZM-34-103L-30-103L-33-40L-37-40ZM-33-85L-48-78Q-54-85-49-96L-34-101Z', 'M-8-68L-28-68L-37-80L-33-83L-26-74L-7-73ZM-42-111L-38-112L-27-47L-31-46ZM-38-92L-53-83Q-60-89-57-100L-41-108Z'], BACK = ['M6-68L24-58L17-43L12-45L17-56L4-61Z', 'M5-72L21-72L25-82L30-80L25-66L6-68Z'];
const PIPE = ['M-13-70L-27-64Q-34-68-27-73L-13-76ZM-31-68L-52-108L-47-110L-26-70ZM-27-70L-40-113L-35-114L-22-71ZM-8-66L-24-56L-30-64L-26-67L-22-62L-7-70Z', 'M-13-70L-29-67Q-35-72-28-76L-13-76ZM-32-71L-59-103L-55-106L-27-73ZM-28-73L-47-110L-42-112L-23-74ZM-8-66L-24-59L-31-67L-27-70L-22-65L-7-70Z'];
const NICK = 'M-8-56L9-56M-12-36L10-41M14-37L31-24M-7-77L-6-77';

// ---------- Chim Lạc: mỏ dài, mào bay, cánh xoè như nan quạt ----------
const BIRD = 'M-130-46L-86-55Q-76-66-62-61Q-40-54-14-57L44-52L118-72L110-55L128-47L110-40L118-24L44-37L-14-36Q-44-36-62-45Q-74-47-86-48ZM-74-62Q-52-84-16-83Q-42-74-54-59Z';
const WING = ['M-34-52L6-106L66-103L53-90L61-84L47-76L52-68L34-47Z', 'M34-49L52-28L47-20L61-12L53-6L66 7L6 10L-34-44Z'], RIB = ['M-16-58L18-99M2-57L36-98M19-56L50-90', 'M-16-38L18 3M2-39L36 2M19-40L50-6'], TAIL = 'M52-48L108-58M52-44L108-36M-75-55L-74-55';

// ---------- Thuyền: mũi và lái cong như đầu, đuôi chim, bốn tay chèo và một người gióng trống ----------
const HULL = 'M-166-63L-146-74Q-136-82-127-74Q-122-66-127-52Q-126-40-108-33Q-60-20 0-20Q60-20 106-32Q128-40 136-86L148-72L160-84L157-64L170-62L156-46Q146-24 118-13Q62 4 0 4Q-62 4-120-13Q-144-24-143-55Z', LACE = 'M-112-22Q-60-8 0-8Q60-8 112-22M-134-70L-133-70M145-66L139-46M154-60L144-40';
const ROW = (x, up) => { const p = (s) => s.replace(/(-?[\d.]+)[ ,]?(-?[\d.]+)/g, (_, a, b) => `${+a + x} ${b} `); return p('M-9-20L-7-46Q0-50 8-46L10-20ZM-10-52Q-7-61 0-61Q7-60 6-52Q4-46-2-46Q-8-47-10-52ZM-8-56L-18-72Q-8-71-4-64L-2-83Q6-75 4-63L19-77Q18-62 6-52Z') + p(up ? 'M-4-38L-22-33L-24-37L-5-44ZM-20-46L-16-46L-31 6L-38 12L-39 3L-35 4Z' : 'M-4-38L-19-36L-20-40L-5-44ZM-22-48L-18-49L6 3L10 10L3 11L2 4Z'); };
const SONG = (up) => `M-14-20L-10-27L-14-46L14-46L10-27L14-20ZM${up ? '26-20L24-54Q30-60 36-54L40-20ZM22-63Q24-71 31-71Q38-70 37-62Q34-56 28-57ZM23-65L14-81Q23-79 27-72L30-93Q38-84 35-71L50-84Q49-70 37-61ZM27-52L10-66L3-52L0-54L9-73L30-56Z' : '26-20L24-54Q30-60 36-54L40-20ZM22-63Q24-71 31-71Q38-70 37-62Q34-56 28-57ZM23-65L14-81Q23-79 27-72L30-93Q38-84 35-71L50-84Q49-70 37-61ZM27-52L12-50L2-46L2-50L12-55L28-57Z'}`;

// Mỗi vành: chân ở bán kính r, một đơn vị hình rộng s, n hình cách đều, sáng dần trong khoảng [từ, tới] phần trăm, turn: quay chậm hơn vành trong mấy lần
export const BANDS = [
  { id: 'mua', r: 292, s: 1.42, n: 14, lit: [8, 42], turn: 1, art: [[0, 1].map((k) => [BODY + SKIRT + STEP[k] + AXE[k] + BACK[k], NICK]), [0, 1].map((k) => [BODY + SKIRT + STEP[1 - k] + PIPE[k], NICK])] },
  { id: 'chim', r: 532, s: 1.42, n: 8, lit: [36, 72], turn: 0.8, art: [[0, 1].map((k) => [BIRD + WING[k], RIB[k] + TAIL])] },
  { id: 'thuyen', r: 828, s: 1.55, n: 8, lit: [66, 98], turn: 1.45, art: [[0, 1].map((k) => [HULL + [-92, -50, 62, 100].map((x) => ROW(x, k)).join('') + SONG(k), LACE])] },
];
for (const b of BANDS) b.out = Math.ceil(b.r + 118 * b.s);
export const RING = 768, STAR = 236, HUB = 132;

// Khuôn hình của một vành, dùng lại bằng <use>. k: dáng nào trong hai dáng, v: kiểu nào (người múa có hai kiểu)
export const defs = (b) => b.art.map((poses, v) => poses.map(([d, n], k) => `<g id="${b.id}${v}${k}"><path d="${bend(d, b.r, b.s)}"/><path class="khia" d="${bend(n, b.r, b.s)}"/></g>`).join('')).join('');
// Hình cạnh nhau luôn khác dáng, hai khung chớp luân phiên thì cả vành cử động như đèn kéo quân
export const frame = (b, k, cls = 'hinh') => Array.from({ length: b.n }, (_, i) => `<use class="${cls}" href="#${b.id}${i % b.art.length}${(i + k + Math.floor(i / b.art.length) * (b.art.length - 1)) % 2}" transform="rotate(${f((-i / b.n) * 360)})"/>`).join('');

const poly = (n, fn) => `M${Array.from({ length: n }, (_, i) => fn(i)).join('L')}Z`, saw = (r, h, n) => `${poly(n * 2, (i) => at((i / n / 2) * T, i % 2 ? r + h : r))}M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
export const ray = (i, n = 14) => { const a = (i / n) * T - T / 4, h = T / n / 2; return `M0 0L${at(a - h, STAR * 0.5)}L${at(a, STAR)}L${at(a + h, STAR * 0.5)}Z`; };
// Mặt trống đứng yên: các vành vạch, răng cưa, vòng tròn chấm giữa, lông công giữa các cánh sao
export const plate = () => {
  const c = (r, k, dash) => `<circle r="${r}" class="${k}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`, dots = (r, n, w) => c(r, 'cham', `0 ${f((T * r) / n)}`).replace('/>', ` stroke-width="${w}"/>`);
  return [246, 254, 284, 466, 474, 510, 705, 713, 742, 798, 806, 1012, 1020].map((r) => c(r, 'vach')).join('') + `<path class="rang" fill-rule="evenodd" d="${saw(256, 24, 42)}${saw(715, 24, 96)}${saw(1022, 26, 128)}"/>` + dots(492, 84, 22) + c(492, 'lo', `0 ${f((T * 492) / 84)}`)
    + `<path class="vach" d="${Array.from({ length: 14 }, (_, i) => { const a = ((i + 0.5) / 14) * T - T / 4; return [0, 1, 2].map((k) => `M${at(a - 0.13 + k * 0.03, 238)}L${at(a, 176 + k * 22)}L${at(a + 0.13 - k * 0.03, 238)}`).join(''); }).join('')}"/>`;
};

// Vết nứt toả ra từ chỗ gõ, chạy ra tới đâu nhỏ dần tới đó. rnd: hàm ngẫu nhiên
export function split(x, y, rnd = Math.random, big = 1) {
  const n = 3 + Math.floor(rnd() * 3), a0 = rnd() * T; let d = '';
  for (let i = 0; i < n; i++) {
    let a = a0 + ((i + rnd() * 0.7) / n) * T, p = [x, y]; d += `M${f(x)} ${f(y)}`;
    for (let k = 0, m = 2 + Math.floor(rnd() * 3); k < m; k++) { a += (rnd() - 0.5) * 1.1; const l = (80 + 120 * rnd()) * big * (1 - k * 0.16), q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], h = Math.hypot(...q); if (h > 1000) break; d += `L${q.map(f).join(' ')}`; if (rnd() > 0.68) { const b = a + (rnd() > 0.5 ? 0.8 : -0.8), g = l * 0.5; d += `l${f(Math.cos(b) * g)} ${f(Math.sin(b) * g)}M${q.map(f).join(' ')}`; } p = q; }
  }
  return d;
}

// Mảnh vỡ lúc trống nổ: ba vòng mảnh, mảnh ngoài to hơn. Trả về các đa giác
export function shards(rnd = Math.random) {
  const out = [], rows = [[0, 300, 5], [300, 660, 8], [660, 1050, 11]], edge = rows.map(([, r, n], j) => Array.from({ length: n * 2 }, (_, i) => { const a = ((i + (rnd() - 0.5) * 0.6) / n / 2) * T, q = j === 2 ? r : r * (0.86 + 0.28 * rnd()); return [Math.cos(a) * q, Math.sin(a) * q, a]; }));
  rows.forEach(([, , n], j) => { for (let i = 0; i < n; i++) { const arc = [0, 1, 2].map((k) => edge[j][(i * 2 + k) % (n * 2)]); if (!j) { out.push([[0, 0], ...arc.map((p) => p.slice(0, 2))]); continue; } const m = edge[j - 1], near = (a) => m.reduce((b, p) => (Math.cos(p[2] - a) > Math.cos(b[2] - a) ? p : b)); const inner = [...new Set([near(arc[2][2]), near(arc[1][2]), near(arc[0][2])])]; out.push([...arc, ...inner].map((p) => p.slice(0, 2))); } });
  return out;
}
