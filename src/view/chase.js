// Máy quay bám theo người chơi qua cú dịch chuyển, tách khỏi phần hình để kiểm tra được. Chỉ trượt chỗ đứng, không bao giờ tự xoay:
// trước đây lướt hay dịch chuyển làm mất địch thì máy tự quay về địch, nên khỏi cần ngắm cũng trúng
export const REACH = 5.2; // m: máy quay đứng sau lưng chừng này

export function createChase() {
  let x = 0, z = 0;
  return {
    dx: 0, dz: 0, // phần máy quay còn tụt lại sau cú dịch chuyển
    reset(p) { x = p.x; z = p.z; this.dx = this.dz = 0; },
    step(p, dt) { if (Math.hypot(p.x - x, p.z - z) > 2) { this.dx += x - p.x; this.dz += z - p.z; } x = p.x; z = p.z; const k = Math.exp(-dt * 11); this.dx *= k; this.dz *= k; },
  };
}
