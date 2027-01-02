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
  cut: { thuy: s(5), hoa: s(3.4), ho: s(3.4), giong: s(4.4), son: s(4.4), loi: s(4.2), cao: s(4.4), ly: s(5.5), lac: s(7.4), mount: s(2.6) }, // mount: Thánh Gióng lên ngựa, giong: con ngựa cháy tông trúng
  windMove: 0.35, // tốc độ còn lại khi đang gồng
  buffer: s(0.16), // bấm sớm chừng này vẫn được nhận
  // Block theo nhịp: đòn tới trong perfect nhịp đầu thì không mất máu. Sau đó giảm top phần sát thương, giữ càng lâu càng tụt, hết fade nhịp thì còn low. Buông tay hồi nhanh gấp ease lần.
  // again: buông hụt rồi bấm lại sớm hơn chừng này thì không có perfect. Hụt một lần thì nghỉ ngắn, hụt liên tiếp thì nghỉ dài thêm (mỗi lần thêm spam, tối đa tire), để nhấp nút liên tục không ăn gian được. cos: đòn tới từ sau lưng quá mức này thì không đỡ được. slide: phần lực đẩy còn lại khi đỡ. near: perfect đòn tay trong tầm này thì kẻ đánh khựng stagger nhịp
  block: { perfect: s(0.2), top: 0.7, low: 0.3, fade: s(1.4), ease: 2, again: s(0.2), spam: s(1), tire: s(1.5), move: 0.4, cos: -0.2, slide: 0.4, near: 5.5, stagger: s(0.5) },
};

export const KITS = {
  thuy: {
    name: 'Thủy Tinh', world: 0, home: [0, 1], hp: 1105, speed: 1,
    z: { name: 'Ba Kiếm Ngư', cd: s(3.5), wind: s(0.14), n: 3, gap: s(0.17), dmg: 33, stun: s(0.3), speed: 30, range: 24, r: 0.9 },
    x: { name: 'Vòi Bạch Tuộc', cd: s(8), hold: s(1), range: 18, r: 3, rMax: 5, delay: s(0.25), life: s(0.9), pull: 6.5, every: s(0.15), tick: 7, dmg: 40, stun: s(0.6) },
    c: { name: 'Cưỡi Cá Mập', cd: s(6), dist: 12, time: s(0.45), dmg: 70, stun: s(0.35) },
    v: { name: 'Cá Voi Phá Sóng', cd: s(12), wind: s(0.2), range: 20, r: 3.7, delay: s(0.5), dmg: 51, slam: 130, stun: s(0.45), air: s(0.9), high: 7.5, over: 4.5 }, // húc 51 rồi cõng lên cao 7,5 m, đập xuống 130 ở cách đó 4,5 m
    f: { name: 'Dâng Nước', speed: 22, range: 24, half: 6, high: 1 },
  },
  hoa: { // lừa và vẽ: hình nhân đánh lạc hướng, thú vẽ ra tự đi săn, nét rồng do tay mình dẫn
    name: 'Họa Sư', world: 1, home: [-0.866, -0.5], hp: 1200, speed: 1,
    z: { name: 'Song Hổ', cd: s(3.5), wind: s(0.2), side: 0.95, speed: 13, turn: 3.2, sight: 4.6, crouch: 8, lag: 15, leap: 22, air: 14, life: s(2.6), r: 0.85, dmg: 22, stun: s(0.36), push: 4 }, // side: rad tách sang hai bên, lag: con thứ hai vồ chậm hơn chừng này nhịp nên một lần né không tránh được cả hai
    x: { name: 'Tranh Thế Thân', cd: s(9), wind: s(0.1), range: 14, speed: 8.5, life: s(2.6), hide: s(1.8), fast: 1.15, r: 3.6, dmg: 46, stun: s(0.35), blind: s(2.4) },
    c: { name: 'Hóa Hạc', cd: s(8), speed: 12, high: 3.6, time: s(1.8), range: 9, dive: s(0.28), r: 3.3, dmg: 62, stun: s(0.4) },
    v: { name: 'Vẽ Rồng Điểm Mắt', cd: s(14), wind: s(0.25), move: 0.55, speed: 13, turn: 4.2, life: s(2.4), r: 1.2, dmg: 34, stun: s(0.4), tick: 6, every: 14, wide: 2.2, eye: s(0.27), burst: 54, long: s(0.6) }, // đầu rồng đớp 34, thân rồng sượt 6, điểm mắt cho nổ cả thân 54
    f: { name: 'Nhất Bút', range: 24, half: 2, long: 17, delay: s(0.25) },
  },
  ho: { // bẻ cong không gian và thời gian: trăng quay quanh mình, nuốt rồi nhổ, cửa đi cửa về, vùng thời gian chậm
    name: 'Hố Đen', world: 2, home: [0.866, -0.5], hp: 1155, speed: 0.95,
    z: { name: 'Trăng Khuyết', cd: s(4), wind: s(0.14), n: 3, speed: 26, spin: 9, near: 1.6, far: 10, life: s(1.9), r: 1.15, dmg: 36, back: 40, stun: s(0.28), tow: 8 }, // vòng ra 36, vòng về 40 và lôi địch theo. spin: rad/s nhiều nhất lúc còn sát người
    x: { name: 'Miệng Vực', cd: s(9), wind: s(0.15), min: s(0.6), hold: s(1.5), move: 0.45, range: 13, cos: 0.79, turn: 2.8, pull: 12, mouth: 1.9, bite: 25, keep: s(0.63), dmg: 69, stun: s(0.5), push: 22 }, // nuốt 25, nhổ ra 69
    c: { name: 'Lỗ Sâu', cd: s(8), wind: s(0.12), dist: 10, life: s(3), pull: 3, r: 3.6, dmg: 59, stun: s(0.4) },
    v: { name: 'Nhật Thực', armor: 1, cd: s(14), wind: s(0.4), r: 9, life: s(3), dmg: 115, stun: s(0.7) }, // địch đứng trong vùng thì mọi thứ của họ chạy chậm một nửa
    f: { name: 'Chân Trời Sự Kiện', speed: 6, turn: 1.1, r: 2.8, from: 1.3, grow: s(2.5), life: s(4.6), pull: 2, reach: 6 },
  },
  giong: {
    name: 'Thánh Gióng', world: 0, home: [0, -1], hp: 1130, speed: 0.97, // đi bộ: giáo sắt, ngựa sắt chưa cháy chạy theo giúp
    z: { name: 'Giáo Xuyên Trận', cd: s(3.5), wind: s(0.2), range: 9, wide: 1.2, tip: 3, dmg: 32, end: 54, stun: s(0.34), long: s(0.5), lunge: 5 }, // trúng đúng mũi giáo (3 m ngoài cùng) thì 66, gần hơn thì 40
    x: { name: 'Ngựa Sắt Đi Về', cd: s(9), wind: s(0.2), speed: 24, range: 20, r: 1.6, dmg: 40, push: 6, up: 4, stun: s(0.4), wait: s(3), home: 28, back: 48, pull: 9 }, // húc đi 34, đứng chờ tối đa 3 giây, ấn lần nữa thì húc về 48 và lôi địch theo
    c: { name: 'Múa Giáo Che Thân', armor: 1, cd: s(6.5), speed: 9.5, turn: 3, time: s(0.66), every: 10, r: 3.3, guard: 1.6, dmg: 9, end: 40, stun: s(0.4) },
    v: { name: 'Ghim Giáo Ngựa Giày', cd: s(13), wind: s(0.24), speed: 36, range: 20, r: 0.7, dmg: 34, n: 2, tick: 22, slam: 62, stun: s(0.5), air: 84 }, // giáo ghim 34, ngựa giày qua hai lượt 22, lượt cuối đá văng 62
    f: { name: 'Lên Ngựa Bốc Cháy' },
    ride: { // sau F: cưỡi ngựa cháy, cầm bó tre, bộ chiêu khác hẳn. Hết life thì xuống ngựa, trong last nhịp cuối được bấm F lần nữa
      hp: 200, speed: 1.28, life: s(10), last: s(3), atk: 4.6,
      z: { name: 'Bó Tre Quét Giặc', cd: s(3), wind: s(0.14), n: 3, gap: s(0.22), range: 6.8, cos: 0, dmg: 24, end: 37, stun: s(0.32), move: 0.9 },
      x: { name: 'Ngựa Phun Lửa', cd: s(7), wind: s(0.2), range: 11, cos: 0.9, life: s(0.8), every: 8, tick: 9, dmg: 34, stun: s(0.5), turn: 2.4, slow: 0.7, move: 0.6, armor: 1 }, // turn: rad/s luồng lửa xoay theo tâm ngắm
      c: { name: 'Vó Lửa', cd: s(4.5), dist: 14, time: s(0.47), high: 3.2, r: 4.7, dmg: 51, stun: s(0.4) },
      v: { name: 'Nhổ Tre Đằng Ngà', cd: s(13), wind: s(0.2), range: 13, r: 3.6, delay: s(0.45), dmg: 36, slam: 96, stun: s(0.5), air: s(0.85), high: 7 }, // tre quét trúng 36, quật xuống 96
      f: { name: 'Phóng Ngựa Lửa', wind: s(0.4), speed: 27, range: 30, r: 2.2, turn: 0.9, dmg: 200 },
    },
  },
  son: { // dựng địa hình: vách núi chặn đường chặn đạn, gà bật vách, ngựa ủi địch vào vách, voi giậm làm vách nổ
    name: 'Sơn Tinh', world: 1, home: [0, -1], hp: 1150, speed: 0.97,
    z: { name: 'Gà Chín Cựa', cd: s(4), wind: s(0.16), speed: 26, range: 34, r: 1, dmg: 42, more: 19, n: 2, fast: 1.15, stun: s(0.34), push: 5 }, // bay thẳng 42, mỗi lần bật vách hay bật vành trống thì quay đầu về phía địch và đau thêm 19
    x: { name: 'Dời Núi', cd: s(8), wind: s(0.2), range: 16, half: 3.6, thick: 0.9, high: 1.6, delay: s(0.23), life: s(7), hp: 3, max: 2, dmg: 50, up: 8, stun: s(0.5) },
    c: { name: 'Ngựa Chín Hồng Mao', cd: s(8), speed: 17, time: s(0.65), turn: 3.2, more: s(0.5), dmg: 30, stun: s(0.35), slam: 62, long: s(0.8) }, // húc 30 rồi ủi đi, đập vào vách hay vành trống thì thêm 62
    v: { name: 'Voi Chín Ngà', cd: s(13), wind: s(0.2), range: 12, n: 3, delay: s(0.5), every: s(0.5), wave: 15, reach: 15, dmg: 23, end: 39, burst: 29, stun: s(0.34), long: s(0.6), up: 3 }, // hai cú giậm 23, cú thứ ba 39, vách núi nổ theo 29. Nhảy đúng lúc là qua
    f: { name: 'Núi Cao Bấy Nhiêu', range: 16, r: 10, end: 2.3, delay: s(1.25) },
  },
  loi: { // thần sét: chậm mà đau. Đòn nào trúng cũng để lại một ấn sét trên người địch, Thiên Phạt đếm ấn mà đánh; cột đồng trên sân giật lan mọi tia sét đánh gần
    name: 'Thiên Lôi', world: 2, home: [0.866, -0.5], hp: 1150, speed: 0.93, atk: 3.7,
    basic: { wind: s(0.13), gap: s(0.36), dmg: [28, 28, 28, 46], stun: s(0.5), lunge: [7, 7, 7, 13] }, // búa nặng: vung lâu hơn người khác, trúng thì khựng lâu hơn
    mark: { max: 5, life: s(7) },
    z: { name: 'Bổ Sét', cd: s(4), wind: s(0.26), speed: 23, range: 20, r: 0.9, turn: 1.5, zig: 6, bend: 0.62, dmg: 60, stun: s(0.42), up: 4 }, // tia sét chạy sát đất, cứ zig nhịp lại gãy khúc bend rad, nhảy qua được
    x: { name: 'Cột Thu Lôi', cd: s(9), wind: s(0.16), range: 14, r: 1.7, delay: s(0.24), life: s(8), dmg: 32, stun: s(0.36), near: 4.5, wide: 4.6, zap: 28, shock: s(0.34), again: 24 }, // cắm trúng 32; sét đánh cách cột dưới near mét thì cột giật mọi thứ trong wide mét
    c: { name: 'Hóa Chớp', cd: s(7), wind: s(0.1), speed: 44, dist: 10, dmg: 48, stun: s(0.36), touch: 1.7 },
    v: { name: 'Thiên Phạt', cd: s(14), wind: s(0.3), range: 18, r: 2.5, delay: s(1.35), lock: s(0.24), chase: 14, dmg: 55, more: 15, stun: s(0.6) }, // mây bám theo địch, đứng lại lock nhịp cuối rồi giáng: 55, mỗi ấn thêm 15
    f: { name: 'Trời Giáng', range: 17, r: 3.6, delay: s(0.85), lock: s(0.24), chase: 20, high: 5 }, // chase phải nhanh hơn hẳn người chạy và đuổi kịp một cú lướt sớm, nên chỉ lướt đúng nửa giây cuối mới thoát
  },
  cao: { // nỏ thần: đánh thường cũng là bắn tên. Tên bay đủ xa mới đủ lực, bị áp sát thì yếu hẳn; tháp nỏ đứng bắn hộ
    name: 'Cao Lỗ', world: 0, home: [0, 1], hp: 1060, speed: 1, atk: 20,
    basic: { bow: true, wind: s(0.14), gap: s(0.34), dmg: [19, 19, 19, 33], stun: s(0.3), lunge: [0, 0, 0, -5], speed: 46, r: 0.55 }, // bow: nhả tên thay vì chém, phát thứ tư giật lùi người
    far: { from: 3.5, to: 9, low: 0.55 }, // tên bay chưa tới from mét chỉ còn low lực, quá to mét thì đủ lực
    z: { name: 'Liên Châu', cd: s(6), wind: s(0.12), n: 14, gap: [10, 3], quick: 9, move: 0.5, sway: 0.035, speed: 54, range: 30, r: 0.5, dmg: 12, rest: s(0.24), last: [14, 44], stun: s(0.42), push: 10 }, // giữ phím là nhả tên liên tiếp, hai phát cách nhau gap[0] nhịp rồi dồn dần còn gap[1]. Thả phím hoặc hết n phát thì khựng rest nhịp rồi bắn phát chót, bắn càng nhiều phát chót càng nặng. Tên nhỏ không làm khựng địch, nên bị áp sát là hở
    x: { name: 'Tháp Nỏ', cd: s(14), wind: s(0.16), range: 6.5, delay: s(0.5), life: s(9), hp: 90, body: 0.75, high: 1.9, every: s(1), lock: s(0.2), turn: 5, speed: 46, reach: 22, r: 0.5, dmg: 16, stun: s(0.18) }, // tháp tự bắn địch mỗi every nhịp, đứng yên lock nhịp trước khi bắn. Mỗi lúc một tháp; địch đánh trúng tháp thì tháp mất máu, hết hp thì sập
    c: { name: 'Đạp Nỏ', cd: s(7), wind: s(0.08), dist: 9, time: s(0.36), high: 1.7, speed: 40, range: 20, r: 0.6, dmg: 44, stun: s(0.4), push: 7 },
    v: { name: 'Mưa Tên', cd: s(12), wind: s(0.26), range: 20, r: 4.3, delay: s(0.75), n: 9, every: s(0.2), dmg: 14, end: 34, stun: s(0.4), slow: 0.62 }, // chín lượt 14 làm chậm chân, lượt chót 34
    f: { name: 'Nỏ Thần Kim Quy', range: 26, cos: 0.9, delay: s(0.5), lock: s(0.2), turn: 5 }, // thành xoay theo địch, đứng lại lock nhịp cuối rồi mới bắn: chạy ngang không thoát, phải lướt
  },
  ly: { // đôi vuốt đồng: nhanh mà ít máu, đánh vào lưng địch thì đau hơn. Lướt xuyên qua người rồi cào từ phía sau, mê hoặc cho địch đứng yên mà vòng ra lưng
    name: 'Hồ Ly Tinh', world: 1, home: [-0.866, -0.5], hp: 1120, speed: 1.12, atk: 3,
    basic: { wind: s(0.06), gap: s(0.2), dmg: [15, 15, 18, 30], stun: s(0.28), lunge: [9, 9, 10, 13], push: 6 }, // nhát dày nên từng nhát nhẹ, cộng lại ngang bộ đòn chung. Khựng ngắn hơn hai lần giãn cách để trúng hai nhát là lướt ra được như với tướng khác
    back: { more: 1.3, cos: -0.2 }, // cos: người đánh đứng lệch ra sau lưng địch quá mức này thì đòn được nhân more
    z: { name: 'Vuốt Hồ', cd: s(6), wind: s(0.06), dist: 5.6, time: s(0.15), r: 1.3, dmg: [34, 38, 52], stun: s(0.38), up: 3, again: s(0.9), move: 0.6 }, // cào trúng thì trong again nhịp được lướt tiếp, tối đa ba lần
    x: { name: 'Mê Hoặc', cd: s(9), wind: s(0.2), speed: 15, range: 17, r: 0.75, turn: 1.7, dmg: 34, charm: s(1.15), walk: 3.6 }, // trúng thì địch ngơ ngẩn bước lại gần, bị đánh thì tỉnh
    c: { name: 'Giật Hồn', cd: s(9), wind: s(0.1), dist: 7, time: s(0.2), r: 1.35, dmg: 36, stun: s(0.36), out: 3.2, past: 1.9, life: s(3.4), arm: s(0.5), touch: 1.15, share: 0.45, slow: 0.85 }, // hồn đứng cách lưng địch out mét, mình dừng quá hồn past mét; đánh trúng hồn thì người chịu share phần đòn. Sau arm nhịp, địch chạy lại chạm vào hồn mình là nhập lại; chưa nhập thì chân nặng (slow)
    v: { name: 'Cửu Vĩ', cd: s(12), wind: s(0.2), move: 0.6, armor: 1, r: 3.5, n: 8, every: s(0.1), dmg: 13, end: 56, stun: s(0.5), throw: 6.5 }, // tám đuôi quật 10, đuôi thứ chín quấn địch quăng ra sau lưng mình
    f: { name: 'Bầy Hồ Ly', window: s(0.5), hut: 0.5, most: 90, dmg: 200, safe: s(0.5) }, // đòn phản: trúng đòn xong trong window nhịp bấm F thì đòn ấy chỉ trúng ảo ảnh, bấm lúc khác là hụt, chỉ còn lại hut phần nộ, trả lại nhiều nhất most máu, rồi cả bầy đánh trả dmg. safe: xong phim được miễn đòn chừng này nhịp, để đạn đang bay không trúng ngay
  },
  lac: { // kiếm khách cầm kiếm sắt nung: đánh trúng đều tay thì hình xăm rồng sáng dần, đủ khúc thì rồng bò xuống lưỡi kiếm, chém dài và đau hơn hẳn. Áp sát thì mạnh, bị giữ xa thì hình xăm tắt dần
    name: 'Lạc Long Quân', goi: 'Long Quân', world: 0, home: [0, 1], hp: 1180, speed: 1, atk: 3.6, // goi: tên ngắn cho thẻ chọn tướng, chín thẻ một hàng nên hẹp
    basic: { dmg: [24, 24, 24, 40] },
    xam: { max: 5, keep: s(5), fade: s(0.9), life: s(6), more: 1.3, far: 1.3 }, // keep: không trúng ai chừng này nhịp thì hình xăm tắt dần, mỗi fade nhịp một khúc. life: rồng nằm trên kiếm bao lâu, more: đau hơn mấy lần, far: chém xa hơn mấy lần
    z: { name: 'Ba Khúc Ngư Tinh', cd: s(5.5), wind: s(0.14), n: 3, gap: s(0.2), move: 0.6, range: 4.4, cos: 0.3, dmg: [24, 24, 34], stun: s(0.3), lunge: [7, 7, 11], fan: 0.42, long: 7, half: 0.75, delay: s(0.26), burst: 40, up: 6, push: 3 }, // ba nhát đầu, thân, đuôi, mỗi nhát rạch một đường nứt dài long mét lệch nhau fan rad; nhát thứ ba xong delay nhịp thì cả ba đường cùng phụt lửa
    x: { name: 'Khối Sắt Nung', cd: s(8), wind: s(0.16), speed: 31, range: 18, r: 0.7, dmg: 26, stun: s(0.2), delay: s(0.8), wide: 2.8, high: 5, burst: 68, miss: 44, long: s(0.5), up: 8 }, // ném trúng thì sắt kẹt trong người địch, đỏ dần rồi nổ burst từ trong ra; ném trượt thì nằm dưới sân nổ miss
    c: { name: 'Hóa Rồng', cd: s(7), wind: s(0.1), dist: 9, time: s(0.26), r: 1.4, dmg: 26, coil: s(0.42), wrap: 1.7, round: 1.5, end: 46, stun: s(0.4) }, // chạm địch thì quấn round vòng quanh rồi hiện lại sau lưng chém nhát end
    v: { name: 'Trăm Nhát Hồng Bàng', cd: s(13), wind: s(0.22), armor: 1, move: 0.55, n: 24, gap: [9, 3], quick: 10, range: 5, cos: 0.72, dmg: 6, stun: 7, rest: s(0.3), speed: 34, r: 1.3, last: [30, 76], long: s(0.5), push: 9, up: 4, boom: 46, wide: 4.4 }, // giữ phím là chém liên tục, hai nhát cách nhau gap[0] nhịp rồi dồn dần còn gap[1]. Thả phím hoặc hết n nhát thì dồn lại thành con rồng chạy hết sân, chém càng nhiều rồng càng nặng, tới vành trống thì nổ boom
    f: { name: 'Trảm Tam Yêu', speed: 60, range: 20, r: 1.7 }, // hóa vệt kiếm đỏ lao thẳng, xuyên trúng địch thì vào phim
  },
};

// Bộ chiêu đang dùng: Thánh Gióng lên ngựa thì đổi sang bộ khác
export const kitOf = (f) => (f.ride > 0 ? KITS[f.id].ride : KITS[f.id]);
// Tên kèm dạng: 'giong' lúc đi bộ, 'giong+' lúc cưỡi ngựa cháy. Hai dạng khác chiêu, khác hình, khác tiếng. e: sự kiện có ghi sẵn dạng lúc tung chiêu
export const tone = (f, e) => f.id + (e?.up ?? f.ride > 0 ? '+' : '');
// Bấm F được chưa: đi bộ thì phải đầy nộ, cưỡi ngựa thì phải đợi lửa sắp tàn, Hồ Ly Tinh thì phải vừa trúng đòn
export const canUlt = (f) => (f.ride > 0 ? f.ride <= KITS[f.id].ride.last : f.rage >= RULES.rageMax);
// Đối thủ của người thứ i là ai. Đấu hai người thì là người kia; đấu trùm (m.big: chỗ của trùm trong m.f) thì mọi tướng đánh trùm, trùm đánh người nó đang nhắm
export const foe = (m, i) => (m.big === undefined ? 1 - i : i === m.big ? m.f[i].on : m.big);
// Hai người này có đánh nhau không: đồng đội thì không
export const hostile = (m, a, b) => a !== b && (m.big === undefined || a === m.big || b === m.big);
