// Trang xem đủ chiêu của một hay nhiều tướng: bấm chiêu nào diễn chiêu ấy, có tiếng, có cả phim chiêu cuối. Chọn tới tướng nào mới tải của tướng ấy. Dùng chung bộ diễn với art/xem-chieu
import { buildStage } from '../../src/view/stage.js';
import { createCloset } from '../../src/view/closet.js';
import { createStore } from '../../src/view/kho.js';
import { createTuner } from '../../src/view/tuner.js';
import { buildCutscenes } from '../../src/view/cutscene.js';
import { OPT } from '../../src/view/glsl.js';
import { tone } from '../../src/sim/data.js';
import * as sound from '../../src/view/sound.js';
import { createShow } from '../xem-chieu/dien.js';
import { BO, CAP, capOf, goc, mac } from '../../src/view/trangphuc.js';

const $ = (id) => document.getElementById(id), nap = (ms) => new Promise((ok) => setTimeout(ok, ms)), FOE = (id) => (goc(id) === 'son' ? 'thuy' : 'son'); OPT.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Mỗi màn: tên nút, câu giải thích
const HERO = {
  son: { name: 'Sơn Tinh', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Bốn nhát rìu nặng, nhát cuối bổ cả thân người.'],
    z: ['Gà Chín Cựa', 'Gà lao thẳng, cựa cày rách mặt sân. Bật vách thì đau thêm.'],
    x: ['Dời Núi', 'Nhổ núi từ dưới sân lên thành vách chặn đường.'],
    c: ['Ngựa Chín Hồng Mao', 'Ngựa ủi địch đi, vó tới đâu đá dựng tới đó.'],
    v: ['Voi Chín Ngà', 'Voi giậm ba cú, mỗi cú một vành đá chồi lên lan ra.'],
    f: ['Núi Cao Bấy Nhiêu', 'Vòng núi mọc lên rồi khép lại.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  thuy: { name: 'Thủy Tinh', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Đao múa liền mạch, nhát nọ chảy sang nhát kia.'],
    z: ['Ba Kiếm Ngư', 'Ba con kiếm ngư phóng nối nhau.'],
    x: ['Vòi Bạch Tuộc', 'Giữ nút thì vùng xoáy rộng thêm, rồi vòi trồi lên siết.'],
    c: ['Cưỡi Cá Mập', 'Cưỡi cá mập lao xuyên qua địch.'],
    v: ['Cá Voi Phá Sóng', 'Cá voi húc địch lên cao rồi đập xuống.'],
    f: ['Dâng Nước', 'Cả bức tường nước dâng lên ập tới.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  giong: { name: 'Thánh Gióng', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Đâm, quật cán, quét rồi giáng giáo.'],
    z: ['Giáo Xuyên Trận', 'Ngọn giáo sắt nung đỏ đâm xé mặt sân. Trúng đúng mũi thì đau nhất.'],
    x: ['Ngựa Sắt Đi Về', 'Ngựa sắt húc đi, bấm lần nữa thì húc về và lôi địch theo.'],
    c: ['Múa Giáo Che Thân', 'Múa giáo thành vành sắt nung đỏ, vừa đi vừa quật.'],
    v: ['Ghim Giáo Ngựa Giày', 'Phóng giáo ghim địch rồi ngựa giày qua.'],
    phim: ['Lên Ngựa Bốc Cháy', 'Phim lên ngựa.'],
  } },
  hoa: { name: 'Họa Sư', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Bút múa một tay liền nét, nhát cuối nhảy lên chấm một chấm thật đậm.'],
    z: ['Song Hổ', 'Hai tay hất tung hai vệt mực, mỗi vệt một con hổ nhảy ra.'],
    x: ['Tranh Thế Thân', 'Ẩn vào mực, để lại hình nhân. Hình nhân vỡ thì mực bắn lên.'],
    c: ['Hóa Hạc', 'Thành hạc bay lên, bấm lần nữa thì bổ xuống.'],
    v: ['Vẽ Rồng Điểm Mắt', 'Đưa bút vẽ rồng, bấm lần nữa thì điểm mắt cho cả thân rồng nổ.'],
    f: ['Nhất Bút', 'Một nét bút chém đôi sân, mực dựng thành tường.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  ho: { name: 'Hố Đen', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Kiếm nặng lê theo sau, cả người văng theo lưỡi kiếm.'],
    z: ['Trăng Khuyết', 'Ba vầng trăng quay quanh người, vòng về thì lôi địch theo.'],
    x: ['Miệng Vực', 'Giữ nút để hút mọi thứ vào hố đen rồi nhổ ra.'],
    c: ['Lỗ Sâu', 'Chui qua khe không gian, cửa để lại hút địch rồi sập.'],
    v: ['Nhật Thực', 'Mặt trời đen treo trên đầu, địch trong vùng chậm một nửa rồi ánh sáng vỡ ra.'],
    f: ['Chân Trời Sự Kiện', 'Hố đen lớn dần, trôi về phía địch.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  'giong+': { name: 'Gióng cưỡi ngựa', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Quật bó tre từ trên lưng ngựa.'],
    z: ['Bó Tre Quét Giặc', 'Ba nhát tre quét ngang.'],
    x: ['Ngựa Phun Lửa', 'Ngựa sắt phun một luồng lửa dài.'],
    c: ['Vó Lửa', 'Ngựa nhảy tới, giáng vó xuống.'],
    v: ['Nhổ Tre Đằng Ngà', 'Tre quét địch lên rồi quật xuống.'],
    f: ['Phóng Ngựa Lửa', 'Cả người cả ngựa thành khối lửa lao đi.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  loi: { name: 'Thiên Lôi', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Ba nhát búa rồi một cú bổ. Đòn nào trúng cũng để lại một ấn sét trên người địch.'],
    z: ['Bổ Sét', 'Tia sét chạy ngoằn ngoèo dưới đất đi tìm địch.'],
    x: ['Cột Thu Lôi', 'Cắm cột đồng xuống sân. Cột đứng lại để sét khác giật vào.'],
    zx: ['Bổ Sét gần cột', 'Tia sét đánh gần cột thì cột giật lan ra khắp xung quanh.'],
    c: ['Hóa Chớp', 'Thành tia chớp xuyên qua địch.'],
    cx: ['Hóa Chớp chạm cột', 'Chạm cột thì bật thêm lần nữa về phía địch.'],
    v: ['Thiên Phạt', 'Mây bám theo địch rồi giáng. Địch chưa có ấn nào nên chỉ một tia.'],
    v5: ['Thiên Phạt đủ 5 ấn', 'Địch mang đủ năm ấn thì năm tia đánh cùng lúc, đau hơn hẳn.'],
    f: ['Trời Giáng', 'Địch chạy thẳng không thoát: vòng sét đuổi kịp rồi giáng, sau đó vào phim.'],
    ne: ['Né Trời Giáng', 'Lướt đúng lúc vòng sét sắp giáng thì mới thoát.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  cao: { name: 'Cao Lỗ', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Đánh thường cũng là bắn tên. Tên bay đủ xa mới đủ lực, bị áp sát thì yếu.'],
    z: ['Liên Châu', 'Giữ nút là xả tên liên tiếp, càng bắn càng nhanh. Phát chót nặng nhất và đẩy địch ra xa.'],
    x: ['Tháp Nỏ', 'Dựng tháp nỏ tự xoay theo địch mà bắn. Mỗi lúc một tháp, đứng được chín giây.'],
    xz: ['Tháp Nỏ bị đập', 'Địch lại gần đập thì tháp nghiêng dần rồi sập. Vòng dưới chân là máu của tháp.'],
    c: ['Đạp Nỏ', 'Bị áp sát thì bắn một phát rồi bật lùi ra xa.'],
    v: ['Mưa Tên', 'Tên trút xuống một vùng, làm chậm chân, phát cuối dội mạnh.'],
    f: ['Nỏ Thần Kim Quy', 'Thành Cổ Loa xoay theo địch rồi bắn. Địch chạy vòng quanh không thoát.'],
    ne: ['Né Nỏ Thần', 'Lướt đúng lúc thành đứng lại thì mới thoát.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
  ly: { name: 'Hồ Ly Tinh', acts: {
    all: ['Xem hết', ''],
    atk: ['Đánh thường', 'Cào bốn nhát liền tay. Đánh từ sau lưng thì đau hơn.'],
    z: ['Vuốt Hồ', 'Lướt xuyên qua địch mà cào. Cào trúng thì được lướt tiếp, tối đa ba lần.'],
    x: ['Mê Hoặc', 'Đốm lửa hồ bay lượn theo địch. Trúng thì địch ngơ ngẩn bước lại gần.'],
    xz: ['Mê rồi cào', 'Địch đang mê thì lướt vòng ra sau lưng mà cào.'],
    c: ['Giật Hồn', 'Lướt xuyên qua địch, giật hồn họ ra đứng sau lưng.'],
    cz: ['Giật Hồn rồi Vuốt Hồ', 'Một nhát cào trúng cả người lẫn hồn: đau hai lần.'], cn: ['Địch lấy lại hồn', 'Địch chạy lại chạm vào hồn mình thì hồn nhập về.'],
    v: ['Cửu Vĩ', 'Chín đuôi quật liên hồi, đuôi cuối quăng địch ra sau lưng.'],
    f: ['Bầy Hồ Ly', 'Đòn phản: vừa bị đánh trúng thì bấm. Địch chỉ chém trúng ảo ảnh, quay lại thì cả bầy đã đứng đó.'],
    fv: ['Phản lúc đang choáng', 'Đang choáng hay đang bị cuốn đi vẫn bấm được, miễn là trong nửa giây.'],
    ne: ['Bấm khi chưa bị đánh', 'Chưa bị đánh trúng thì bấm không ra gì, nộ vẫn còn nguyên.'],
    phim: ['Phim chiêu cuối', 'Chỉ xem đoạn phim.'],
  } },
};
for (const k in HERO) if (!k.endsWith('+')) Object.assign(HERO[k].acts, { vao: ['Ra sân', 'Màn mở đầu trận.'], mung: ['Kết liễu', 'Màn ăn mừng sau khi hạ gục.'] });
HERO['thuy-long'] = { name: 'Long Vương', acts: { ...HERO.thuy.acts,
  atk: ['Đánh thường', 'Siêu đao miệng rồng, vệt chém viền vàng. Đòn trúng thì tóe vàng.'], z: ['Ba Kiếm Ngư', 'Ba con rồng nước nhỏ phóng nối nhau.'], x: ['Vòi Bạch Tuộc', 'Rồng nước cuộn quanh xoáy rồi siết vào giữa.'], c: ['Cưỡi Cá Mập', 'Cưỡi rồng nước lao xuyên qua địch.'], v: ['Cá Voi Phá Sóng', 'Rồng từ dưới sân cõng địch lên cao rồi lao đầu xuống.'], f: ['Dâng Nước', 'Sóng cuộn cả đàn rồng ập tới.'], phim: ['Phim chiêu cuối', 'Rồng vươn qua trăng, cúi xuống nhìn địch rồi đớp.'],
  vao: ['Ra sân', 'Rồng phá nước vọt lên, chúi xuống tan thành người.'], mung: ['Kết liễu', 'Rồng quấn kẻ thua treo lên, chầu ngọc trên tay.'] } };
HERO['son-lua'] = { name: 'Hỏa Diệm Sơn', acts: { ...HERO.son.acts,
  atk: ['Đánh thường', 'Rìu kéo theo dải lửa, nhát cuối nứt sân cho dung nham phụt lên.'], z: ['Gà Chín Cựa', 'Gà dung nham lao tới đâu đất cháy tới đó.'], x: ['Dời Núi', 'Vách đá núi lửa mọc lên, khe nứt chảy lửa.'], c: ['Ngựa Chín Hồng Mao', 'Ngựa dung nham ủi địch đi.'], v: ['Voi Chín Ngà', 'Mỗi cú giậm một vành cột lửa lan ra.'], f: ['Núi Cao Bấy Nhiêu', 'Vòng núi lửa khép lại quanh địch.'], phim: ['Phim chiêu cuối', 'Núi lửa đội đất mọc lên, địch đứng giữa lòng miệng núi.'],
  vao: ['Ra sân', 'Đá núi lửa nứt ra thành người.'], mung: ['Kết liễu', 'Kẻ thua hóa tượng đá núi lửa.'] } };
HERO['giong-nga'] = { name: 'Tre Ngà', acts: { ...HERO.giong.acts,
  atk: ['Đánh thường', 'Giáo tre ngà, nhát cuối tre đâm lên theo hướng đánh.'], z: ['Giáo Xuyên Trận', 'Ngọn giáo phóng tới đâu tre vàng mọc tới đó.'], x: ['Ngựa Sắt Đi Về', 'Ngựa ngà bờm lửa ngọc húc đi húc về.'], c: ['Múa Giáo Che Thân', 'Múa giáo thành vành lửa ngọc và lá tre.'], v: ['Ghim Giáo Ngựa Giày', 'Tre ghim địch rồi ngựa ngà giày qua.'], phim: ['Lên Ngựa', 'Rừng tre vọt lên, ngựa ngà phi ra từ vòng ấn.'],
  vao: ['Ra sân', 'Búp măng khổng lồ nở ra.'], mung: ['Kết liễu', 'Kẻ thua bị nhốt trong lồng tre treo trên cây tre cong.'] } };
HERO['giong-nga+'] = { name: 'Tre Ngà cưỡi ngựa', acts: { ...HERO['giong+'].acts, phim: ['Phim chiêu cuối', 'Tre hất địch lên khỏi tầng mây, ngựa phi dọc thân tre rồi bổ xuống.'] } };
HERO['ho-nguyet'] = { name: 'Trăng Máu', acts: { ...HERO.ho.acts,
  atk: ['Đánh thường', 'Đại kiếm vành trăng, nhát cuối liềm đá trăng dựng lên.'], z: ['Trăng Khuyết', 'Ba vầng trăng máu quay quanh người.'], x: ['Miệng Vực', 'Hút hết vào rồi bắn cả vầng trăng ra.'], c: ['Lỗ Sâu', 'Tám tuần trăng sáng dọc đường độn thổ.'], v: ['Nhật Thực', 'Trăng máu treo trên đầu, nứt dần rồi vỡ đôi.'], phim: ['Phim chiêu cuối', 'Trăng sà xuống sát đất, một nhát chém đôi mặt trăng.'],
  vao: ['Ra sân', 'Tám tuần trăng chập lại thành trăng máu rồi vỡ.'], mung: ['Kết liễu', 'Hai nửa mặt trăng ập lại nhốt kẻ thua.'] } };
HERO['hoa-diep'] = { name: 'Tranh Đông Hồ', acts: { ...HERO.hoa.acts,
  atk: ['Đánh thường', 'Bút quệt ba màu son, vàng, lá; nhát cuối dập một bản in xuống sân.'], z: ['Song Hổ', 'Hổ vàng, hổ đỏ lao ra từ hai nét màu.'], x: ['Tranh Thế Thân', 'Hình nhân nổ thành bột màu và lông gà.'], c: ['Hóa Hạc', 'Hạc cánh ba màu bổ xuống, in cả vòng hoa cúc.'], v: ['Vẽ Rồng Điểm Mắt', 'Rồng in màu, điểm mắt thì nổ dọc thân.'], phim: ['Phim chiêu cuối', 'Ba ván màu rồi ván nét đập xuống, con gà gáy và bước ra khỏi tranh.'],
  vao: ['Ra sân', 'Xé toạc chính bức tranh vừa in mà bước ra.'], mung: ['Kết liễu', 'Con gà đứng dậy khỏi bản in, mổ kẻ thua ba cái rồi gáy.'] } };
HERO['cao-quy'] = { name: 'Rùa Vàng', acts: { ...HERO.cao.acts,
  atk: ['Đánh thường', 'Nỏ là một con rùa vàng há miệng nhả tên; phát thứ ba làm sân hóa mai rùa dưới chân.'], z: ['Liên Châu', 'Mũi tên chót xuyên qua từng vòng lục giác, hai bên đường tên trồi lên một hàng phiến mai.'], x: ['Tháp Nỏ', 'Rùa vàng đội cột mai, trên cùng là giàn nỏ.'], c: ['Đạp Nỏ', 'Đạp lên cây nỏ vàng, phiến mai bung quanh chỗ nhảy.'], v: ['Mưa Tên', 'Tên ngọc trút xuống, mũi chót làm phiến mai nổ tung.'], phim: ['Phim chiêu cuối', 'Hàng trăm phiến mai bay về nhốt địch trong một chiếc mai khổng lồ, mọi ô cùng mở mắt nỏ rồi bắn vào giữa.'],
  vao: ['Ra sân', 'Chiếc mai rùa giữa sân thở ba nhịp rồi bung ra, ông đứng dậy, các phiến bay về khép sau lưng.'], mung: ['Kết liễu', 'Úp mai lên lưng kẻ thua cho thành con rùa, rồi gõ nỏ vào mai.'] } };
HERO['loi-trong'] = { name: 'Trống Sấm', acts: { ...HERO.loi.acts,
  atk: ['Đánh thường', 'Búa trống hai mặt; nhát cuối nện xuống làm vành hoa văn trống đồng dội ra.'], z: ['Bổ Sét', 'Nện búa, sét chạy sát đất, mỗi quãng lại dội một tiếng trống.'], x: ['Cột Thu Lôi', 'Tháp ba chiếc trống chồng lên nhau.'], c: ['Hóa Chớp', 'Hóa sét vàng viền tím, đi và đến đều gõ một nhịp.'], v: ['Thiên Phạt', 'Chiếc trống lớn treo trên đầu địch, gõ bốn nhịp rồi nện xuống.'], phim: ['Phim chiêu cuối', 'Cả sân hóa thành mặt trống giữa trời, ba nhát búa làm cát vàng xếp thành hoa văn và hất địch lên cao.'],
  vao: ['Ra sân', 'Bảy chiếc trống rơi dồn dập rồi bay về treo sau lưng.'], mung: ['Kết liễu', 'Úp trống lên đầu kẻ thua, gõ ba hồi, hất cả người lẫn trống lên trời.'] } };
HERO['ly-bach'] = { name: 'Bạch Hồ', acts: { ...HERO.ly.acts,
  atk: ['Đánh thường', 'Vuốt băng, nhát cuối để lại một bông tuyết kết trên sân và gai băng đâm lên.'], z: ['Vuốt Hồ', 'Lướt qua để lại hàng gai băng, cáo tuyết chạy theo.'], x: ['Mê Hoặc', 'Đốm lửa băng kéo theo vệt tuyết.'], c: ['Giật Hồn', 'Lướt xuyên qua, hồn địch bị giật ra giữa vòng băng.'], v: ['Cửu Vĩ', 'Chín đuôi quật quanh người, cú chót cả vòng gai băng dựng lên.'], phim: ['Phim chiêu cuối', 'Vẫn là bầy hồ ly phản đòn, nhưng trên hồ băng dưới cực quang, cú bổ cuối dựng cả rừng gai băng.'],
  vao: ['Ra sân', 'Cáo tuyết chạy xuyên bão, nhảy lên rồi hóa người, chín đuôi bật mở từng chiếc.'], mung: ['Kết liễu', 'Thổi một hơi cho kẻ thua đóng băng, quay lưng búng tay thì băng vỡ.'] } };
for (const k in BO) if (BO[k].luoi) for (const d of ['', '+']) if (HERO[BO[k].cua + d]) HERO[k + d] = { name: BO[k].ten, acts: HERO[BO[k].cua + d].acts }; // ba cấp thấp dùng đúng chiêu của bản thường
const say = (k, text) => { $('bar').value = k; $('wait').textContent = `${text} ${Math.round(k * 100)}%`; };
let done = 0, want = 1; { const raw = globalThis.fetch.bind(globalThis); globalThis.fetch = async (...a) => { const r = await raw(...a); done++; return r; }; }

function group(id, list, pick, first) { const box = $(id); box.replaceChildren(); for (const [k, text] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.id = `${id}-${k}`; b.setAttribute('aria-pressed', k === first); b.onclick = () => { for (const o of box.children) o.setAttribute('aria-pressed', o === b); pick(k); }; box.append(b); } }

// Tiếng: cùng cách gọi với main.js
const TUNE = { loic: [1, 1.24], caoz: [1.18, 0.92], lyz: [1, 1.1, 0.88] };
function hear(m, e) {
  const id = e.by != null ? tone(m.f[e.by], e) : null, vol = e.x === undefined ? 1 : Math.max(0.3, 1.15 - Math.hypot(e.x - m.f[0].x, e.z - m.f[0].z) / 34), sfx = (n, v = vol, r = 1) => sound.play(n, v, 0, r, 0, e.by != null ? mac(e.by, m.f[e.by].id) : '');
  if (e.t === 'bolt') sfx('bolt', vol * 0.9, 1 + e.n * 0.018); else if (e.t === 'dent') sfx('dent', vol, e.hp < 30 ? 0.85 : 1); else if (e.t === 'slash') sfx((e.n === 3 ? 'big_' : 'swing_') + id, vol, [1, 0.93, 1.07, 1][e.n]); else if (e.t === 'slice') sfx('slice_' + e.kind); else if (e.t === 'cast' && e.key === 'f') sfx('ready_' + id, 1); else if (e.t === 'fire') { sfx(id + e.key, vol, TUNE[id + e.key]?.[e.n ?? 0]); }
  else if (e.t === 'hit') sfx((e.dmg >= 90 ? 'heavy_' : e.dmg >= 25 ? 'hit_' : 'nick_') + id, 1); else if (e.t === 'land') sfx(e.kind); else if (e.t === 'dash') sfx('dash_' + id); else if (e.t === 'cut') sound.cut(mac(e.by, e.id) + (e.reel ? ':' + e.reel : '+'), e.id);
}

let luc = 'mở cảnh 3D', mat = false; // đang làm tới đâu, và card hình có vừa bị thu hồi không: để màn báo lỗi nói được lý do
const nho = (f) => { try { return f(sessionStorage); } catch { return false; } };
async function start() {
  const LIST = __TUONG__, stage = buildStage(), cuts = buildCutscenes(stage), closet = createCloset(() => {}), show = createShow(stage, (id) => closet.make(id), {}, FOE, cuts), store = createStore({ fx: show.sides.moi.fx, cuts, stage });
  let hero = LIST[0], wish = hero, H = HERO[hero]; const bare = (id) => id.replace('+', '');
  // Đủ đồ của một tướng: người, đối thủ, bộ hiệu ứng và tiếng
  async function ready(id, tell) { const pair = [...new Set([goc(id), id, FOE(id)])], from = performance.now(); done = 0; want = store.live.has('chung') ? 7 : 13; sound.need(id); closet.want(...pair); store.want(...new Set([goc(id), id])); while (!store.ready || !pair.every(closet.has)) { tell(Math.min(1, done / want)); if (performance.now() - from > 90000) throw new Error('mạng'); await nap(120); store.settle(); } store.settle(); }
  stage.renderer.domElement.addEventListener('webglcontextlost', () => { mat = true; }); luc = 'tải đồ';
  await ready(bare(hero), (k) => say(0.7 * k, 'Đang tải'));
  say(0.72, 'Đang dựng sân'); luc = 'dựng sân'; const cool = show.sides.moi.fx.warm(); stage.cam.position.set(0, 2, 9); stage.cam.lookAt(0, 1, 0); await Promise.all([stage.compile(stage.scene), stage.compilePost(), stage.bake((k) => say(0.72 + 0.25 * k, 'Đang dựng sân'))]); cool(); luc = 'bày nút';
  const room = () => { const p = $('panel').getBoundingClientRect(), h = innerHeight, w = innerWidth, side = p.height > h * 0.6 && p.width < w * 0.6; show.pad(side ? 0 : $('top').getBoundingClientRect().bottom / h * 0.6, side ? 0 : (h - p.top) / h, side ? (w - p.left) / w : 0); };
  addEventListener('resize', room); new ResizeObserver(room).observe($('panel'));
  show.onTurn((_, k) => { sound.still(); $('name').textContent = H.acts[k][0]; $('note').textContent = H.acts[k][1]; for (const b of $('acts').children) b.toggleAttribute('data-now', b.id === `acts-${k}`); }); show.onEvent((_, e) => hear(show.match, e));
  const acts = (at = 'all') => group('acts', Object.entries(H.acts).map(([k, [n]]) => [k, n]), (k) => { show.pick(k); sound.wake(); }, at); acts();
  // tu: trang cả tủ đồ, chọn tướng rồi chọn cấp. Còn lại thì một hàng nút gồm đúng các bộ mang theo
  document.body.classList.toggle('tu', __TU__);
  const tu = __TU__, dong = (k) => goc(bare(k)) + (k.endsWith('+') ? '+' : ''), dongs = [...new Set(LIST.map(dong))], who = $('who'), ao = LIST.some((k) => goc(k) !== k), list = tu ? dongs : LIST; who.hidden = tu ? false : ao || LIST.length < 2; who.replaceChildren(...list.map((k) => { const o = document.createElement('option'); o.value = k; o.textContent = HERO[k].name; return o; }));
  const nhan = (k) => { const b = bare(k); return tu ? (b === goc(b) ? 'Thường' : BO[b].luoi ? CAP[BO[b].cap].ten : BO[b].ten) : goc(b) === b ? `${HERO[k].name} thường` : HERO[k].name; };
  const hang = () => { $('ao').hidden = !ao; if (ao) group('ao', LIST.filter((k) => !tu || dong(k) === dong(hero)).map((k) => [k, nhan(k)]), doi, hero); who.value = tu ? dong(hero) : hero; $('ver').hidden = !tu || !BO[bare(hero)]; $('ver').textContent = BO[bare(hero)]?.ten ?? ''; };
  async function doi(k) {
    wish = k; sound.wake();
    try {
      await ready(bare(k), (q) => { if (wish === k) $('note').textContent = `Đang tải ${HERO[k].name} ${Math.round(q * 100)}%`; }); if (wish !== k) { if (![wish, hero].some((q) => bare(q) === bare(k))) closet.quen(bare(k)); return; }
      const cu = bare(hero); hero = k; H = HERO[k]; const at = ao ? [...$('acts').children].find((b) => b.ariaPressed === 'true')?.id.slice(5) ?? 'all' : 'all'; acts(H.acts[at] ? at : 'all'); show.who(k); show.pick(H.acts[at] ? at : 'all'); hang(); if (tu && cu !== bare(k) && BO[cu]) { show.quen(cu); closet.quen(cu); }
    } catch (e) { console.warn(e); if (wish !== k) return; wish = hero; hang(); $('note').textContent = `Chưa tải được ${HERO[k].name}. Bạn chọn lại khi mạng khỏe hơn nhé.`; }
  }
  who.onchange = () => doi(tu ? LIST.find((k) => dong(k) === who.value && capOf(bare(k)) === capOf(bare(hero))) ?? who.value : who.value); hang();
  group('side', [['0', 'Mình đánh'], ['1', 'Bị đánh']], (k) => { sound.wake(); show.side(k); }, '0'); group('ground', [['sao', 'Trời sao'], ['toi', 'Sơn mài'], ['sang', 'Tranh giấy']], (k) => { sound.wake(); show.ground(k); }, 'sao');
  const slow = $('slow'); slow.onclick = () => { const on = slow.getAttribute('aria-pressed') !== 'true'; slow.setAttribute('aria-pressed', on); show.pace(on ? 0.35 : 1); };
  const near = $('near'); near.onclick = () => { const on = near.getAttribute('aria-pressed') !== 'true'; near.setAttribute('aria-pressed', on); show.near(on); };
  const mute = $('mute'); mute.onclick = () => { sound.wake(); mute.setAttribute('aria-pressed', sound.toggle()); };
  const c = stage.renderer.domElement; let px = 0, py = 0, id = null; c.addEventListener('pointerdown', (e) => { sound.wake(); if (id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(id); }); c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; show.drag((e.clientX - px) * -0.008, (e.clientY - py) * 0.004); px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, (e) => { if (e.pointerId === id) id = null; });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show.drag(e.key === 'ArrowLeft' ? 0.12 : -0.12, 0); }); document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
  nho((q) => q.removeItem('thu')); luc = 'diễn'; document.body.classList.add('ready'); room(); const tuner = createTuner(() => stage.scale, stage.quality); show.who(hero); show.ground('sao'); show.show('moi'); show.pick('all'); let last = performance.now();
  stage.renderer.setAnimationLoop((now) => { const raw = now - last; if (raw < 10) return; last = now; if (raw < 400) tuner(raw); show.step(Math.min(raw / 1000, 0.05)); show.render(); });
}
// Lỗi thì nói rõ vì sao, để chụp màn hình gửi về là biết hỏng ở đâu
start().catch((e) => {
  console.error(e); if (mat && nho((q) => { if (q.getItem('thu')) return false; q.setItem('thu', '1'); return true; })) return location.reload(); // card hình bị thu hồi giữa lúc tải: tự mở lại đúng một lần
  $('bar').hidden = true; const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info');
  $('wait').textContent = navigator.onLine === false || e.message === 'mạng' ? 'Mạng yếu quá nên chưa tải xong. Bạn mở lại trang khi có mạng nhé.' : !gl ? 'Trình duyệt này chưa bật 3D. Bạn thử mở bằng Chrome mới nhất nhé.' : mat ? 'Máy vừa hết chỗ cho hình 3D. Bạn đóng bớt ứng dụng rồi mở lại trang nhé.' : 'Trang bị lỗi khi đang dựng. Bạn chụp màn hình này gửi lại để sửa nhé.';
  const p = $('loi'); p.hidden = false; p.textContent = `Lỗi lúc ${luc}: ${String(e?.message ?? e).slice(0, 160)}${gl ? ` (${String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 60)})` : ''}`;
});
