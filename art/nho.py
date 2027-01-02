# Bản ảnh nhỏ cho mạng yếu: python3 art/nho.py. Mỗi ảnh lớn của tướng, trùm và hiệu ứng được thu còn một nửa vào assets/nho/, src/view/assets.js tự chọn khi đo thấy mạng chậm.
# Vẽ lại ảnh gốc thì chạy lại tệp này; test/mang.test.js so mã băm ảnh gốc nên quên chạy là biết ngay. Chỉ làm lại ảnh nào đã đổi
import glob, hashlib, json, os
from PIL import Image

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); RA = os.path.join(GOC, 'nho'); SO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nho.json')
THAP = ('-men-', '-cam-', '-vang-')  # ba cấp trang phục thấp đang tắt, khi nào bật lại thì bỏ dòng này rồi chạy lại
cu = json.load(open(SO)) if os.path.exists(SO) else {}; so = {}; a = b = 0
for f in sorted(glob.glob(GOC + '/tuong/*.webp') + glob.glob(GOC + '/trum/*.webp') + glob.glob(GOC + '/fx/*.webp')):
    k = os.path.relpath(f, GOC).replace(os.sep, '/')
    if any(t in k for t in THAP) or k.endswith('-dai.webp'): continue
    im = Image.open(f); w, h = im.size
    if max(w, h) < 512 or k.endswith('-tron.webp'): continue  # ảnh huy hiệu còn hiện trên bảng chọn nên để nguyên
    ma = hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]; ra = os.path.join(RA, k); so[k] = ma
    if cu.get(k) != ma or not os.path.exists(ra):
        os.makedirs(os.path.dirname(ra), exist_ok=True); im = Image.merge(im.mode, [c.resize((round(w / 2), round(h / 2)), Image.LANCZOS) for c in im.split()])  # thu từng kênh riêng: nhiều ảnh dùng kênh trong suốt để chứa thứ khác
        im.save(ra, 'WEBP', quality=84 if k.endswith('-noi.webp') else 80, alpha_quality=72, method=6, exact=True)
    a += os.path.getsize(f); b += os.path.getsize(ra)
json.dump(so, open(SO, 'w'), indent=0); print(len(so), 'ảnh', a // 1024, 'KB ->', b // 1024, 'KB')
