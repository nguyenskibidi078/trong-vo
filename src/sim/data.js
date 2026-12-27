// Mọi con số cân bằng nằm ở đây. Độ dài tính bằng mét, thời gian tính bằng nhịp (60 nhịp = 1 giây).
export const TICK = 60;
const s = (sec) => Math.round(sec * TICK);

export const RULES = {
  radius: 30, body: 0.45, tall: 1.8,
  run: 8, gravity: 22, jump: 9, jump2: 8.6,
  wins: 2, clock: s(90), ready: s(1.5), over: s(2.4),
  atk: { range: 3.5, cos: 0.5, wind: s(0.08), gap: s(0.3), reset: s(0.8), dmg: [25, 25, 25, 40], stun: s(0.42), push: 9, lunge: [9, 9, 9, 15] }, // lunge: m/s xông tới khi vung, tắt dần trong nửa mét tới một mét
  stunDecay: 0.85, comboCap: 0.4, comboFree: s(0.5), capInvuln: s(1),
  dash: { dist: 6, time: s(0.2), charges: 2, regen: s(4) },
  rageDealt: 40 / 500, rageTaken: 60 / 500, rageMax: 100,
  ult: { wind: s(0.5), lock: s(0.2), dmg: 300, stun: s(0.9), guard: s(0.8) },
  cut: s(3.4),
  windMove: 0.35, // tốc độ còn lại khi đang gồng
  buffer: s(0.16), // bấm sớm chừng này vẫn được nhận
};

export const KITS = {
  thuy: {
    name: 'Thủy Tinh', world: 0, home: [0, 1], hp: 1105, speed: 1,
    z: { name: 'Ba Nhát Sóng', cd: s(3.5), wind: s(0.14), n: 3, gap: s(0.17), dmg: 33, stun: s(0.3), speed: 30, range: 24, r: 0.9 },
    x: { name: 'Xoáy Nước', cd: s(8), hold: s(1), range: 18, r: 3, rMax: 5, delay: s(0.25), life: s(0.9), pull: 6.5, every: s(0.15), tick: 7, dmg: 40, stun: s(0.6) },
    c: { name: 'Cưỡi Sóng', cd: s(6), dist: 12, time: s(0.45), dmg: 70, stun: s(0.35) },
    v: { name: 'Thuồng Luồng', cd: s(12), wind: s(0.2), range: 20, r: 3.7, delay: s(0.5), dmg: 181, stun: s(0.9), up: 9 },
    f: { name: 'Dâng Nước', speed: 22, range: 24, half: 6, high: 1 },
  },
  hoa: {
    name: 'Họa Sư', world: 1, home: [-0.866, -0.5], hp: 1165, speed: 1,
    z: { name: 'Nét Phẩy', cd: s(4.8), wind: s(0.25), n: 2, gap: s(0.18), range: 10, cos: 0.5, dmg: 28, stun: s(0.35), push: 3 },
    x: { name: 'Vẩy Mực', cd: s(8), wind: s(0.15), range: 22, r: 4.6, dmg: 22, stun: s(0.3), life: s(10), max: 3, slow: 0.65 },
    c: { name: 'Độn Mực', cd: s(8), time: s(0.27), r: 5, dmg: 42, stun: s(0.35), dist: 10 },
    v: { name: 'Ấn Triện', cd: s(14), wind: s(0.12), range: 22, r: 6, delay: s(0.93), dmg: 125, stun: s(0.8), up: 0 },
    f: { name: 'Nhất Bút', range: 42, half: 2.4 },
  },
  ho: {
    name: 'Hố Đen', world: 2, home: [0.866, -0.5], hp: 1145, speed: 0.95,
    z: { name: 'Trảm Nhật Thực', cd: s(3.5), wind: s(0.27), dmg: 94, stun: s(0.5), push: 3, speed: 24, range: 28, r: 1.3 },
    x: { name: 'Trường Hấp Dẫn', cd: s(10), wind: s(0.15), range: 18, r: 7, life: s(3), pull: 2.8, dmg: 13, every: s(0.5), bend: 3.4 },
    c: { name: 'Rạch Không Gian', cd: s(7), wind: s(0.23), dist: 10, wide: 1, dmg: 30, stun: s(0.17) },
    v: { name: 'Sập Lõi', cd: s(14), wind: s(0.833), r: 8.5, dmg: 190, stun: s(0.7), push: 6, up: 7 },
    f: { name: 'Chân Trời Sự Kiện', speed: 16, range: 24, r: 2.8 },
  },
};
