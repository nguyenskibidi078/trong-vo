# Đông Sơn Đại Chiến

Game đấu tay đôi 3D trên trình duyệt: Thủy Tinh, Họa Sư, Hố Đen, Thánh Gióng và Sơn Tinh đánh nhau trên mặt trống đồng.

Chơi ngay: https://nguyenskibidi078.github.io/trong-vo/ (máy tính hoặc điện thoại)

- **Thánh Gióng:** tướng đặc biệt, phải nuôi mới chọn được. Đánh xong một trận được một nong cơm, thắng thì thêm một nong cà, đủ bảy cơm ba cà là mở. Biết mật khẩu 4 số thì nhập ở màn chọn tướng để mở ngay. Lúc phát triển thì thêm `?mo` vào địa chỉ localhost để mở sẵn.
- **Mỗi tướng một lối đánh:** Thủy Tinh trói rồi nhấc bổng. Họa Sư đánh lừa bằng hình nhân và thú vẽ ra. Hố Đen nuốt địch, làm chậm thời gian, mở cửa đi rồi về. Thánh Gióng căn mũi giáo và gọi ngựa. Sơn Tinh dựng vách núi để gà bật, ngựa húc địch vào.
- **Đánh với bạn bè:** bấm "Tạo phòng mời bạn", gửi link hoặc đọc mã 6 số cho bạn của bạn, cả hai bấm "Sẵn sàng".
- **Huấn luyện:** nút ở màn chính. Thử chiêu thì chiêu và nộ hồi ngay, không ai thua. Tập Block thì hình nộm đánh theo nhịp bằng đòn thật của tướng, thước trên đầu màn hình chỉ bấm sớm hay muộn bao nhiêu.
- **Điện thoại:** cầm ngang. Cần gạt bên trái để đi, bên phải là nút đánh, né, nhảy và năm chiêu. Chạm chiêu thì tự ngắm địch nhưng chậm một nhịp, địch đang chạy thì giữ rồi kéo để tự chọn hướng đón đầu, kéo vào ô Hủy để bỏ. Nút nào hiện chữ (Bổ, Điểm, Về, Gọi) là chiêu đó bấm lần nữa được. Rồng của Họa Sư thì giữ nút rồi kéo để lái, thả tay là điểm mắt.
- **Máy tính:** WASD di chuyển, chuột ngắm và đánh thường, Space nhảy, Q né, giữ chuột phải để Block, Z X C V chiêu, F chiêu cuối.
- **Cài đặt:** chỉnh độ nét, số hình mỗi giây, cảnh vật, hạt, khử răng cưa, quầng sáng. Điện thoại dời và đổi cỡ được từng nút, máy tính đổi được phím.

Chạy trên máy: `npm install`, `npm start`, rồi mở http://localhost:5320. Kiểm thử: `npm test`. Bản trên mạng được `npm run build` gói lại vào `_site` cho nhẹ, đẩy lên `main` là GitHub tự làm.

## Máy chủ trung chuyển

Hai người chơi nối thẳng với nhau. Mạng 4G và 5G thường chặn kiểu nối đó, khi ấy gói tin đi vòng qua Metered TURN. Tài khoản trung chuyển nằm ở `src/net/relay.js`, loại này được phép công khai. Secret Key ở trang Developers của Metered thì không bao giờ được đưa vào mã.
