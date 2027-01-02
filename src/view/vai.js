// Vải đung đưa: gấu áo choàng đuổi theo lưng bằng lò xo, tính trong thế giới nên chạy, lướt, xoay, rơi hay vặn người khi chém đều tụt lại rồi mới về.
// Trước đây nhịp gợn là giờ nhân với tốc độ chạy: trận càng lâu thì đổi tốc một chút là gợn nhảy cả vòng, nhìn giật. Nhịp gợn giờ cộng dồn từng khung nên không nhảy được
const mem = (x, r) => r * Math.tanh(x / r); // mem: chặn êm, không khựng ở mép
const NEO = [[0, -0.6, -0.25], [0, -1.25, -0.45]], LO = [[105, 9.5, 1.4], [60, 6.2, 1.5]]; // NEO: giữa tấm và gấu, so với vai. LO: lò xo, cản theo người, cản của gió

export function createVai() {
  const P = NEO.map(() => [0, 0, 0]), X = NEO.map(() => [0, 0, 0]), V = NEO.map(() => [0, 0, 0]), T = [0, 0, 0], W = [0, 0, 0], out = { gio: 0, bay: [0, 0, 0], giua: [0, 0, 0], duoi: [0, 0, 0] }, bv = [0, 0, 0]; let last = null;
  return {
    out,
    // e: ma trận thế giới của tấm áo, u: [tốc độ, độ bốc, độ lệch] mà người diễn hay phim muốn
    step(e, u, t) {
      const s = Math.hypot(e[0], e[1], e[2]) || 1e-3, now = NEO.map(([x, y, z]) => [0, 1, 2].map((c) => (e[c] * x + e[4 + c] * y + e[8 + c] * z + e[12 + c]) / s)), dt = last === null ? 9 : t - last; if (dt === 0) return out; last = t;
      const xa = Math.hypot(...now[0].map((q, c) => q - P[0][c])), cat = dt < 0 || dt > 0.3 || xa > Math.max(1.6, 45 * dt); // phim đổi cảnh hay dịch chuyển tức thời: bê cả tấm theo, không quất
      if (cat) { now.forEach((q, i) => q.forEach((v, c) => { X[i][c] = dt > 0.3 || dt < 0 ? v : v + X[i][c] - P[i][c]; V[i][c] = 0; P[i][c] = v; })); for (let c = 0; c < 3; c++) { out.bay[c] = u[c]; bv[c] = 0; } }
      else {
        const n = Math.ceil(dt / 0.008), h = dt / n;
        for (let k = 1; k <= n; k++) {
          for (let c = 0; c < 3; c++) { bv[c] += ((u[c] - out.bay[c]) * 85 - bv[c] * 13.5) * h; out.bay[c] += bv[c] * h; }
          out.gio += Math.max(0, out.bay[0]) * h;
          for (let i = 0; i < 2; i++) for (let c = 0; c < 3; c++) {
            const va = (now[i][c] - P[i][c]) / dt, [lo, can, gio] = LO[i]; T[c] = P[i][c] + va * h * k + (i ? 1.25 * W[c] : 0);
            V[i][c] += (lo * (T[c] - X[i][c]) - can * (V[i][c] - va) - gio * V[i][c]) * h; X[i][c] += V[i][c] * h; if (!i) W[c] = X[0][c] - T[c];
          }
        }
        now.forEach((q, i) => q.forEach((v, c) => { P[i][c] = v; }));
      }
      // về hệ của lưng. Gấu không chui vào chân: chỉ hắt ra trước được chút ít, đang chạy nhanh thì áo đã bay xa lưng nên được nhiều hơn
      [out.giua, out.duoi].forEach((o, i) => {
        const d = X[i].map((v, c) => v - P[i][c]), L = [0, 4, 8].map((a) => (d[0] * e[a] + d[1] * e[a + 1] + d[2] * e[a + 2]) / s), r = i ? 1 : 0.55, truoc = r * (0.10 + 0.09 * Math.max(0, out.bay[0]));
        o[0] = mem(L[0], 0.62 * r); o[2] = L[2] > 0 ? mem(L[2], truoc) : mem(L[2], 0.5 * r); o[1] = (L[1] > 0 ? mem(L[1], 0.4 * r) : mem(L[1], 0.05)) + 0.16 * (o[0] * o[0] + o[2] * o[2]); // văng ngang thì gấu nhấc lên, vải không dài ra
      });
      return out;
    },
  };
}

// Thêm vào shader đỉnh, sau dòng khai uTime. uBay: [tốc độ, độ bốc, độ lệch] đã êm; vai(v): phần đuổi theo người, v đi từ vai (0) xuống gấu (1), kèm chút gió để đứng yên áo vẫn sống
export const VAI = `uniform float uGio; uniform vec3 uBay,uGiua,uDuoi; vec3 vai(float v){ return 2.*v*(1.-v)*uGiua+v*v*(uDuoi+vec3(.050*sin(uTime*1.13+v*1.8)+.026*sin(uTime*1.94-v*2.6),0.,.034*sin(uTime*.83+v*2.2))); }`;
export function khoacVai(mesh) {
  const U = mesh.material.uniforms, S = createVai(), dua = [0, 0, 0], V3 = U.uGiua = { value: mesh.position.clone().setScalar(0) }; U.uDuoi = { value: V3.value.clone() }; U.uBay = { value: V3.value.clone() }; U.uGio = { value: 0 };
  mesh.userData.vai = S; mesh.onBeforeRender = () => { dua[0] = U.uSpeed.value; dua[1] = U.uLift.value; dua[2] = U.uSway.value; const o = S.step(mesh.matrixWorld.elements, dua, U.uTime.value); U.uGio.value = o.gio; U.uBay.value.fromArray(o.bay); U.uGiua.value.fromArray(o.giua); U.uDuoi.value.fromArray(o.duoi); };
  return mesh;
}
