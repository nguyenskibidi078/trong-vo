# Quy tắc làm game Đông Sơn Đại Chiến

Đọc hết trước khi sửa. Repo này công khai. Trả lời chủ dự án bằng tiếng Việt, câu ngắn, ít thuật ngữ.

## Đẩy code

- Đẩy lên `main` là game tự lên mạng ngay cho mọi người chơi. Chỉ đẩy khi chủ dự án vừa đồng ý cho đúng lần đó.
- Còn lại thì làm trên nhánh riêng, mỗi tướng một nhánh. `git fetch` rồi tách nhánh từ `origin/main` mới nhất, vì có thể có người khác cùng sửa.
- Không ghi tên thật, email, đường dẫn máy cá nhân hay khóa bí mật vào code, ghi chú hoặc lời commit. Khóa ở `src/net/relay.js` là loại được phép công khai; Secret Key của Metered thì không.
- Không thêm thư viện, không tải mẫu có bản quyền khi chưa hỏi.

## Gu của chủ dự án

- Chiêu phải có lực: vũ khí, vệt chém, khựng hình, dư chấn. Không chỉ là một vật bay ra.
- Mỗi tướng một chất riêng, nhưng to và đậm ngang nhau. Làm xong thì chụp cạnh các tướng cũ để so.
- Sân trống, không đặt vật cản che camera. Máy quay không bao giờ tự quay về phía địch và chiêu không tự ngắm, máy tính lẫn điện thoại đều vậy: người chơi phải tự xoay. Chiêu đổi chỗ thì máy quay chỉ lướt theo cho êm (`src/view/chase.js`).
- Mỗi tướng một giọng tiếng động riêng, không na ná nhau.
- Giao diện theo hướng mặt trống đồng vỡ. Điện thoại bắt buộc cầm ngang (`#turn` trong `index.html`). Giữ nguyên bố cục nút trên điện thoại, không quay về kiểu nền đen viền vàng.
- Mạnh quá thì giảm sát thương hoặc tăng hồi chiêu, đừng thu nhỏ tầm chiêu.

## Máy yếu và điện thoại phải mượt

- Lưới mỗi tướng không quá 24 nghìn đỉnh trong tệp `.bin` (tướng nặng nhất hiện là 23.211).
- Mọi shader mà bộ hiệu ứng dùng phải có mẫu trong `warm()` của bộ đó. Bản vẽ gộp nhiều cái (`InstancedMesh`) và bản có `defines` khác là shader khác, cần mẫu riêng. Thiếu mẫu thì lần đầu tung chiêu bị đứng hình.
- Trong nhánh rẽ hay vòng lặp của shader, đọc ảnh không có mipmap (bảng nhiễu, trời tính sẵn) bằng `textureLod(..., 0.)`. Dùng `texture2D` thì Windows tính luôn mọi nhánh.
- Phần đắt tiền mà kết quả bằng 0 thì bỏ qua bằng `if`.
- Thử ở mức thấp nhất: Độ nét "Thấp", Cảnh vật "Nhẹ", Hạt "Ít", tắt khử răng cưa và quầng sáng. Thử cả mức đầy đủ.
- Mạng yếu chỉ tải tướng đang cần (`thrifty()` trong `src/view/assets.js`). Đừng tải trước thêm thứ gì.

## Chơi online phải khớp

- Hai máy cùng tính trận rồi tua lại khi mạng trễ. Trong `src/sim/` không dùng `Math.random`, giờ máy, DOM hay three.js. Trạng thái trận phải chép ra chữ rồi đọc lại được.
- Đổi số trong `src/sim/data.js` là bản cũ và bản mới không vào chung phòng được. Nói rõ điều này khi báo cáo.

## Thêm một tướng

1. Chốt với chủ dự án trước khi nặn: tên, năm chiêu Z X C V F, vũ khí, thế giới (`world` 0, 1 hoặc 2).
2. Nặn bằng các tệp trong `art/` theo cách của `art/son.py`, nướng bằng `python bake.py <mã tướng> <thư mục ra>`. Hiệu ứng ở `art/fx/`. Ra `assets/tuong/` và `assets/fx/`.
3. Luật: `src/sim/data.js`, `src/sim/skills.js`, `src/bot.js` (gồm khoảng cách đứng `near` với từng đối thủ ở cả bốn mức; các tướng cũ cũng cần số cho tướng mới).
4. Hình: `figures.js` (bản tạm khi mạng chậm), `heroes.js`, `moves.js`, `kits.js`, bộ hiệu ứng, phim chiêu cuối, `cutscene.js`, đều trong `src/view/`.
5. Còn lại: `synth.js` và `sound.js`, `icons.js`, `hud.js`, `lore.js`, `style.css`, `touchaim.js`, các bảng dáng đòn trong `src/main.js`. Tìm `son` trong `src/` để soát chỗ còn sót.
6. `test/heroes.test.js` giới hạn cả bộ tướng ở 2,6 MB, hiện đã dùng khoảng 2,35 MB. Thêm một tướng thì nâng giới hạn tối đa 0,5 MB, không nâng hơn.

## Trước khi báo xong

- `npm test` qua hết. Đừng nới test cho qua; nếu test sai thật thì nói rõ vì sao đổi.
- Đổi chiêu, máu hay bot thì chạy `npm run balance`. Mong muốn mỗi cặp thắng 45–55%. Vài cặp cũ còn lệch nhẹ, đừng làm lệch thêm. Kiểm tra bằng ít nhất 600 trận với số mồi khác, vì ít trận thì sai số lớn. Bot ngang nhau chưa chắc vừa sức người, nên `test/level.test.js` cũng phải qua.
- `npm run build` rồi chơi thử trong `_site`, vì bản trên mạng là bản đã gói, không phải mã nguồn.
- Báo thật: đã thử gì, chưa thử gì, còn lỗi gì.

## Cách viết code

- Sửa ít nhất mà đủ, dùng lại hàm có sẵn, theo kiểu của tệp đang sửa.
- Ghi chú bằng tiếng Việt, ngắn, nói vì sao chứ không kể lại code.
