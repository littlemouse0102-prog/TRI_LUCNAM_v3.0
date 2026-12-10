# DESIGN.md · Apple

Phong cách lấy cảm hứng từ Apple; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Sáng, thoáng, tinh tế. Nhóm nội dung thành thẻ trắng bo mềm trên nền xám nhạt, kính mờ ở thanh tab, chuyển động êm.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #f2f2f7 |
| Thẻ (`--surface`) | #ffffff |
| Ô phụ (`--surface-2`) | #e9e9ee |
| Viền (`--line`) | rgba(60,60,67,.12) |
| Chữ chính (`--text`) | #000000 |
| Chữ phụ (`--muted`) | #8e8e93 |
| Màu nhấn gợi ý | Trời #38bdf8 (đổi được ở ô chọn màu) |
| Chế độ | Sáng cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Font hệ thống SF: tiêu đề 34px/700, chữ thường 16px, số dùng SF Rounded.

Tiêu đề trang: 34px · 700 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút bo 14px (không phải viên thuốc); thẻ bo 22px; ô nhập nền xám nhạt bo 12px.

Bo góc: thẻ 22px · ô 16px · ô nhập 12px · nút 14px.

## 5. Bố cục

Khoảng cách 14px, lề 18px, thanh tab nổi kính mờ, tiêu đề lớn 34px, nút bo 14px kiểu iOS.

Khoảng cách giữa ô 14px · lề trang 18px · thanh tab nổi hình viên thuốc.

## 6. Chiều sâu và đổ bóng

Bóng rất nhẹ, tách lớp chủ yếu bằng nền trắng trên xám; thanh tab kính mờ nổi lên.

Bóng thẻ: 0 1px 3px rgba(0,0,0,.06).

## 7. Nên và không nên

**Nên**
- Nhiều khoảng trắng, thẻ trắng trên nền xám nhạt
- Dùng kính mờ cho thanh tab và sheet
- Nút bo 14px, chữ vừa phải

**Không nên**
- Không dùng màu bão hòa mạnh ngoài màu nhấn
- Không viền đậm
- Không chữ hoa toàn bộ

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab nổi, cách đáy 10px; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
