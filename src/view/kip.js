// Chờ đồ trước khi ra sân. Vào sớm quá thì người chưa có áo, phim mở trận chưa dựng, tiếng chưa có: màn ra sân trống trơn mà câm
const LAU = 12000; // mạng quá yếu thì chờ tới đây thôi, vào bằng bản dựng sẵn trong mã còn hơn đứng mãi
export function createKip({ now = () => performance.now(), nap = (ms) => new Promise((ok) => setTimeout(ok, ms)) } = {}) {
  let C = null;
  return {
    get dang() { return !!C; }, luon() { if (C) C.luon = true; }, thoi() { if (C) C.thoi = true; },
    // du(số mili giây đã chờ): đủ đồ chưa. con(): người chơi còn đứng ở chỗ đã bấm. Trả về true là vào trận được
    async cho(du, { con = () => true, lau = LAU, doi } = {}) {
      const c = C = {}, t0 = now(); let lan = 0;
      try { while (!c.luon && !c.thoi && con() && !du(now() - t0) && now() - t0 < lau) { if (++lan === 4) doi?.(); await nap(50); } } finally { if (C === c) C = null; if (lan > 3) doi?.(); } // về ngay thì đừng đổi chữ trên nút cho chớp mắt
      return !c.thoi && con();
    },
  };
}
