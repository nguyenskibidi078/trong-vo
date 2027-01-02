// Chờ đồ trước khi ra sân. Vào sớm quá thì người chưa có áo, phim mở trận chưa dựng, tiếng chưa có: màn ra sân trống trơn mà câm
const LAU = 12000, HET = 30000, TIENG = 6000; // LAU: chờ tới đây mà còn lâu mới xong thì thôi, vào bằng bản dựng sẵn trong mã còn hơn đứng mãi. HET: sắp xong thì ráng chờ tới đây. TIENG: bỏ qua phần tải rồi vẫn ráng chờ thứ bắt buộc thêm chừng này
export function createKip({ now = () => performance.now(), nap = (ms) => new Promise((ok) => setTimeout(ok, ms)) } = {}) {
  let C = null;
  return {
    get dang() { return !!C; }, luon() { if (C) C.luon = true; }, thoi() { if (C) C.thoi = true; },
    // du(số mili giây đã chờ): đủ đồ chưa. cot(): thứ bắt buộc phải có, là tiếng chiêu. gan(): có sắp tải xong không. con(): người chơi còn đứng ở chỗ đã bấm. Trả về true là vào trận được
    async cho(du, { con = () => true, cot = () => true, gan = () => false, lau = LAU, doi } = {}) {
      const c = C = {}, t0 = now(); let lan = 0, bo = 0; // bo: lúc thôi không chờ tải nữa
      try { while (!c.thoi && con()) {
        const t = now() - t0; if (du(t)) break; if (!bo && (c.luon || (t >= lau && !(t < HET && gan())))) bo = now(); if (bo && (cot() || now() - bo >= TIENG)) break;
        if (++lan === 4 || lan % 8 === 0) doi?.(); await nap(50);
      } } finally { if (C === c) C = null; if (lan > 3) doi?.(); } // về ngay thì đừng đổi chữ trên nút cho chớp mắt
      return !c.thoi && con();
    },
  };
}
