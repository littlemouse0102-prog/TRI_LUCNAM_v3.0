# DESIGN.md · Mặc định

Giao diện gốc của app.

## 1. Phong cách và không khí

Bento kiểu iOS: nhiều ô bo tròn lớn trên nền phẳng. Một màu nhấn sáng làm điểm nhấn, con số là nhân vật chính. Tự theo Sáng/Tối của máy.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #0a0b0d / #f3f2ee |
| Thẻ (`--surface`) | #14161a / #ffffff |
| Ô phụ (`--surface-2`) | #1d2026 / #ebeae5 |
| Viền (`--line`) | trắng 8% / đen 9% |
| Chữ chính (`--text`) | #f4f5f7 / #101114 |
| Chữ phụ (`--muted`) | #8b919d / #6b717d |
| Màu nhấn gợi ý | Chanh #c6f432 (đổi được ở ô chọn màu) |
| Chế độ | Tự theo máy hoặc chọn Sáng/Tối |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Font hệ thống Apple. Số dùng SF Rounded đậm. Tiêu đề 34px/800.

Tiêu đề trang: 34px · 800 · -.035em.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút viên thuốc cao 52px nền màu nhấn; thẻ bo 28px viền mảnh; ô nhập nền surface-2 bo 14px.

Bo góc: thẻ 28px · ô 20px · ô nhập 14px · nút viên thuốc.

## 5. Bố cục

Lưới 6 cột, khoảng cách 12px, thanh tab nổi hình viên thuốc cách đáy 10px, tiêu đề lớn căn trái.

Khoảng cách giữa ô 12px · lề trang 16px · thanh tab nổi hình viên thuốc.

## 6. Chiều sâu và đổ bóng

Phân tầng bằng độ sáng nền → thẻ → ô lồng. Bóng mềm, thanh tab là lớp nổi cao nhất.

Bóng thẻ: 0 12px 32px rgba(0,0,0,.35) (tối) · hai lớp nhẹ (sáng).

## 7. Nên và không nên

**Nên**
- Dùng biến màu, không viết cứng mã màu
- Bo góc lớn 14/20/28px hoặc viên thuốc
- Chi tiết dài đưa vào bottom sheet

**Không nên**
- Không tải font ngoài
- Không dùng popup giữa màn hình
- Không lạm dụng màu đỏ

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab nổi, cách đáy 10px; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
