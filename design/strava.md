# DESIGN.md · Strava

Phong cách lấy cảm hứng từ Strava; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Cộng đồng chạy bộ: nền sáng, chữ nghiêng đậm đầy tốc độ, số liệu to bằng font hẹp, màu cam đặc trưng.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #f7f7fa |
| Thẻ (`--surface`) | #ffffff |
| Ô phụ (`--surface-2`) | #efeff3 |
| Viền (`--line`) | rgba(36,36,40,.1) |
| Chữ chính (`--text`) | #242428 |
| Chữ phụ (`--muted`) | #6d6d78 |
| Màu nhấn gợi ý | Cam #fb923c (đổi được ở ô chọn màu) |
| Chế độ | Sáng cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Poppins cho chữ thường, Barlow Condensed cho số liệu (hẹp, đậm).

Tiêu đề trang: 34px · 800 · none · italic.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút bo 6px chữ đậm; thẻ bo 8px; chip bo 6px; ô nhập viền mảnh.

Bo góc: thẻ 8px · ô 6px · ô nhập 4px · nút 6px.

## 5. Bố cục

Khoảng cách 10px, thẻ phẳng bo nhẹ, số liệu dạng hẹp đậm, tiêu đề nghiêng 34px, thanh tab dính đáy.

Khoảng cách giữa ô 10px · lề trang 16px · thanh tab dính đáy toàn chiều ngang.

## 6. Chiều sâu và đổ bóng

Bóng rất nhẹ 6%, thẻ trắng trên nền xám lạnh; nhấn bằng màu cam, không bằng độ nổi.

Bóng thẻ: 0 1px 2px rgba(0,0,0,.06).

## 7. Nên và không nên

**Nên**
- Số liệu to, font hẹp, màu cam
- Tiêu đề in nghiêng đậm
- Thẻ phẳng bo nhẹ 8px

**Không nên**
- Không bo tròn lớn
- Không nền tối
- Không nhiều hơn một màu nhấn

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab dính đáy, chừa vùng an toàn của iPhone; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
