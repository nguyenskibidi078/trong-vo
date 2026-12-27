// Máy quay giữ địch trong khung hình lúc một trong hai người lướt hoặc dịch chuyển, tách khỏi phần hình để kiểm tra được
export const REACH = 5.2; // m: máy quay đứng sau lưng chừng này
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), EDGE = 0.7; // rad: địch lệch quá chừng này là sắp ra khỏi màn hình

export function createChase() {
  let x = 0, z = 0, ex = 0, ez = 0, dir = 0, bear = 0, gone = 9, saw = false, was = false, hold = 0, turning = false; // dir: hướng tới địch ở khung trước, gone: số giây đã mất dấu địch
  return {
    dx: 0, dz: 0, // phần máy quay còn tụt lại sau cú dịch chuyển
    reset(p) { x = p.x; z = p.z; this.dx = this.dz = hold = 0; gone = 9; turning = was = false; },
    // moving: một trong hai người đang lướt. Trả về góc nhìn mới; chỉ tự xoay khi chính cú lướt làm mất địch khỏi khung hình, không giành chuột lúc khác.
    step(p, foe, moving, yaw, dt) {
      const mine = Math.hypot(p.x - x, p.z - z) > 2, jump = mine || Math.hypot(foe.x - ex, foe.z - ez) > 2; if (mine) { this.dx += x - p.x; this.dz += z - p.z; } x = p.x; z = p.z; ex = foe.x; ez = foe.z;
      const k = Math.exp(-dt * 11), to = Math.atan2(x - foe.x, z - foe.z), off = wrap(to - yaw); this.dx *= k; this.dz *= k;
      const side = Math.abs(wrap(Math.atan2(x + Math.sin(yaw) * REACH - foe.x, z + Math.cos(yaw) * REACH - foe.z) - yaw)); // góc lệch nhìn từ máy quay
      if (!turning && (jump || (moving && !was))) { bear = dir; saw = gone < 1; }
      hold = moving || jump ? 0.6 : hold - dt; was = moving; dir = to; gone = side < EDGE ? 0 : gone + dt;
      if (hold <= 0 || Math.abs(off) < 0.08) turning = false;
      else if (saw && (side > EDGE || Math.abs(off) > 2) && Math.abs(wrap(to - bear)) > EDGE) turning = true; // off > 2: địch kẹt giữa máy quay và lưng mình
      return turning ? yaw + Math.max(-dt * 11, Math.min(dt * 11, off * (1 - Math.exp(-dt * 12)))) : yaw;
    },
  };
}
