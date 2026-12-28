// Độ nét tự động: máy đuối thì hạ ngay trong trận, vì máy nóng lên mới chậm dần chứ không chậm từ đầu
const N = 40; // số khung mỗi lần xét
// scale(): độ nét đang dùng, quality(k): nhân độ nét với k, want: ms mỗi hình muốn đạt, min: thấp hơn nữa thì hình quá nhoè
export function createTuner(scale, quality, want = 16.7, min = 0.6) {
  let ms = [], was = 0, from = 0, done = false;
  return (raw) => {
    if (done || ms.push(raw) < N) return; const t = ms.sort((a, b) => a - b)[N >> 1]; ms = []; // lấy trung vị để một cú khựng lẻ không kéo độ nét xuống
    if (t <= want * 1.14) { was = 0; return; }
    // Màn hình chỉ hiện theo nhịp, hạ một nấc có khi chưa thấy nhanh hơn, nên phải xuống tới đáy mới kết luận
    if (scale() > min) { if (!was) { was = t; from = scale(); } return quality(Math.max(0.75, Math.sqrt((want * 0.96) / t))); }
    done = true; if (was && t > was * 0.94) quality(from / scale()); // tới đáy vẫn y như cũ: nghẽn không ở phần vẽ, hoặc máy tự khoá tốc độ để tiết kiệm pin, vậy trả lại độ nét
  };
}
