# DESIGN.md · Airbnb

Phong cách lấy cảm hứng từ Airbnb; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Ấm áp, thân thiện, rộng rãi. Thẻ to bo mềm, bóng dịu, màu hồng đào làm điểm nhấn như một lời mời.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #f7f7f7 |
| Thẻ (`--surface`) | #ffffff |
| Ô phụ (`--surface-2`) | #efefef |
| Viền (`--line`) | rgba(34,34,34,.1) |
| Chữ chính (`--text`) | #222222 |
| Chữ phụ (`--muted`) | #717171 |
| Màu nhấn gợi ý | Hồng đào #fb7185 (đổi được ở ô chọn màu) |
| Chế độ | Sáng cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Nunito Sans: tròn mềm, tiêu đề 30px/800.

Tiêu đề trang: 30px · 800 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút bo 12px; thẻ bo 24px; ô nhập bo 12px; chip bo 12px.

Bo góc: thẻ 24px · ô 18px · ô nhập 12px · nút 12px.

## 5. Bố cục

Khoảng cách 14px, lề 18px, thẻ lớn thoáng, thanh tab nổi viên thuốc bo 24px, tiêu đề 30px đậm.

Khoảng cách giữa ô 14px · lề trang 18px · thanh tab nổi hình viên thuốc.

## 6. Chiều sâu và đổ bóng

Bóng đổ dịu, rộng, thẻ trắng trên xám nhạt tạo chiều sâu êm.

Bóng thẻ: 0 6px 16px rgba(0,0,0,.08).

## 7. Nên và không nên

**Nên**
- Thẻ lớn, bo 24px, nhiều khoảng thở
- Màu hồng đào chỉ cho hành động chính
- Bóng dịu 8% để thẻ nổi nhẹ

**Không nên**
- Không góc vuông
- Không nền tối
- Không chữ hoa toàn bộ

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab nổi, cách đáy 10px; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
