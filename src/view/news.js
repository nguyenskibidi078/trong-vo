// Bảng "Có gì mới". Ra bản mới thì thêm một mục lên ĐẦU danh sách NEWS là đủ, ai mở game cũng tự thấy, kể cả người đã bấm Không hiện lại ở bản trước. Bản chỉ sửa lỗi nhỏ thì không cần thêm.
// Đừng xóa mục cũ: máy người chơi nhớ đã xem tới mục thứ mấy, bớt đi một mục là mục kế tiếp không tự hiện
import { KITS } from '../sim/data.js';
import { TOUCH } from './device.js';
import { icon } from './icons.js';
import { PREFS, keyName, store } from './prefs.js';

// heroes: tướng mới, mỗi người một câu, bản không có tướng mới thì bỏ. list: [tên, lời], lời là hàm thì được tính lúc mở bảng
export const NEWS = [
  { day: '3/1/2027', name: 'Lạc Long Quân',
    heroes: { lac: 'Kiếm sắt nung, áp sát là mạnh' },
    list: [
      ['Hình xăm rồng', 'Chém trúng thì hình xăm sáng dần. Đầy thì rồng bò xuống kiếm: chém dài hơn, đau hơn trong sáu giây.'],
      ['Trăm Nhát', () => `Giữ ${TOUCH ? 'nút chiêu' : `<kbd>${keyName(PREFS.keys.v)}</kbd>`} để vừa đi vừa chém, càng lâu càng nhanh. Thả ra thì trăm vết chém dồn thành con rồng chạy hết sân.`],
      ['Khắc chế', 'Giữ khoảng cách thì hình xăm tắt dần. Đứng lệch sang bên là tránh được Hóa Rồng và Trăm Nhát.'],
    ] },
  { day: '2/1/2027', name: 'Tự ngắm lấy, vào game nhanh hơn',
    list: [
      ['Ngắm', () => TOUCH ? 'Máy quay không còn tự khóa vào địch, chạm chiêu cũng không tự trúng. Vuốt nửa phải màn hình để xoay, đưa địch vào tâm rồi hãy chạm. Kéo từ nút chiêu để chọn hướng vẫn như cũ.' : 'Máy quay không còn tự khóa vào địch sau khi lướt. Bạn tự ngắm lấy.'],
      ['Hồ Ly Tinh', 'Bầy Hồ Ly bấm được bất cứ lúc nào đủ nộ. Bấm trong nửa giây sau khi trúng đòn mới phản được, bấm hụt thì mất nửa nộ.'],
      ['Bạch Hồ', 'Hiệu ứng chiêu làm lại hết: lưỡi băng rủ nhũ, bông tuyết nở chỗ trúng đòn, mặt sân kết băng.'],
      ['Trang phục', 'Máy cũng biết diện đồ. Trong phòng huấn luyện chọn được trang phục cho mình và cho hình nộm.'],
      ['Mạng yếu', 'Vào game nhanh hơn, trận online đỡ khựng. Áo choàng bay mềm hơn. Trên điện thoại phải xoay ngang để chơi.'],
    ] },
  { day: '2/1/2027', name: 'Đánh trùm, trang phục, huấn luyện',
    list: [
      ['Đấu trùm', 'Hạ Chằn Tinh một mình hoặc cùng bạn bè. Vệt vàng thì Block, vệt đỏ thì né.'],
      ['Trang phục', 'Mỗi tướng một bộ mới, đổi cả hiệu ứng chiêu, phim chiêu cuối, màn ra sân và tiếng. Ai cũng mặc được: bấm Đổi tướng rồi chọn ở mục Trang phục. Sức mạnh vẫn như cũ.'],
      ['Huấn luyện', 'Thử chiêu thoải mái, không ai thua. Tập Block theo nhịp, chỉ rõ bạn bấm sớm hay muộn bao nhiêu.'],
    ] },
  { day: '1/1/2027', name: 'Ba tướng mới',
    heroes: { loi: 'Búa sét, chậm mà đau', cao: 'Nỏ thần, mạnh khi đứng xa', ly: 'Nhanh, đánh lén đau hơn' },
    list: [
      ['Block', () => `Giữ ${TOUCH ? `nút <i class="nutdo">${icon('', 'block')}</i>` : `<kbd>${keyName(PREFS.keys.block)}</kbd>`} để đỡ, giữ càng lâu đỡ càng yếu. Bấm đúng lúc trúng đòn thì không mất máu. Chiêu cuối và đòn từ sau lưng thì không đỡ được.`],
      ['Ra sân và hạ gục', 'Mỗi tướng có màn ra sân, cú hạ gục quay chậm và kiểu ăn mừng riêng. Giáp nứt và vết chém trên sân còn nguyên tới hết trận.'],
      ['Chiêu thức', 'Cả tám tướng có động tác mới, hiệu ứng to và đậm hơn.'],
      ['Máy', 'Máy biết Block và được chỉnh lại ở cả bốn độ khó.'],
    ] },
];

const KEY = 'trong-vo-co-gi-moi', keep = (n) => !!store((s) => { s.setItem(KEY, n); return true; });
let seen = +store((s) => s.getItem(KEY)) || 0; // đã tắt tới mục thứ mấy, đếm từ mục cũ nhất
if (!keep(seen)) seen = NEWS.length; // không ghi được thì có bấm Không hiện lại cũng chẳng nhớ, nên thôi không tự hiện. Vẫn mở được bằng nút loa
export const due = () => seen < NEWS.length;
export const mute = () => keep(seen = NEWS.length);

export const page = (face, color) => NEWS.map((n) => `<section class="moi"><header><h2>${n.name}</h2><p class="note">${n.day}</p></header>${n.heroes ? `<ul>${Object.entries(n.heroes).map(([id, t]) => `<li style="--c:${color[id]}"><img alt="" src="${face[id] ?? ''}"><b>${KITS[id].name}</b><span>${t}</span></li>`).join('')}</ul>` : ''}<dl>${n.list.map(([k, t]) => `<dt>${k}</dt><dd>${typeof t === 'function' ? t() : t}</dd>`).join('')}</dl></section>`).join('');
