"""Đường kiếm của Trảm Tam Yêu nhìn từ trên xuống: một con rồng thời Lý luồn qua ba yêu quái rồi qua kẻ địch, há miệng đớp viên ngọc là chỗ kẻ địch đứng.
Kênh đỏ là nét, xanh lá là mảng thân, xanh dương là quãng đường từ đuôi (0) tới đầu (1). Chạy: python fx/duong.py <thư mục ra>"""
import sys, os, numpy as np; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import rongly; from PIL import Image
# (sang phải, ra xa), mét, tính từ chân kẻ địch. Trùng với MOC trong src/view/phim-lac.js
MOC = [(0, -10.5), (-8, -6), (-15.5, 3.5), (-17, 12), (-10.5, 23), (0, 27), (10.5, 23), (17, 13), (13.8, 5.2), (6.9, 2.8)]   # dừng trước chân địch: viên ngọc rồng ngậm chính là chỗ địch đứng
R = 30.; Y0 = 9.   # tấm vuông cạnh 2R, tâm lệch ra xa Y0
def duong(n=900):
    P = np.array(MOC, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; t = np.linspace(0, 1, 60, endpoint=False)[:, None]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [P[-2:-1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; q = np.linspace(0, s[-1], n); return np.stack([np.interp(q, s, o[:, 0]), np.interp(q, s, o[:, 1])], 1), s[-1]
if __name__ == '__main__':
    Q, L = duong(); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); s = np.linspace(0, 1, len(Q)); Q = Q + N * (np.sin(s * 2 * np.pi * 14 * (1 - .24 * s)) * (.85 + 1.15 * s) * np.clip((1 - s) * 14, 0, 1))[:, None]  # thân lượn đều, khúc lượn to dần về phía đầu như rồng thời Lý
    g = rongly.Giay((-R / 10, (Y0 - R) / 10, R / 10, (Y0 + R) / 10), 1024); rongly.ve(g, Q[::-1] / 10, .29, 1, ngoc=True); a = g.xong(); im = np.stack([a[0], a[1], np.where(a[1] + a[0] > .02, 1 - a[2], 0)], -1); print('dài', round(L, 1), 'm', im.max((0, 1)))
    Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f'{sys.argv[1]}/lac-duong.webp', quality=86, method=6); print(os.path.getsize(f'{sys.argv[1]}/lac-duong.webp') // 1024, 'KB')
