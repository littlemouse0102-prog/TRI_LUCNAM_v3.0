# DESIGN.md · Spotify

Phong cách lấy cảm hứng từ Spotify; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Đen sâu, nội dung như danh sách phát: thẻ vuông vức xếp sát nhau, màu nhấn xanh lá nổi trên nền gần đen. Cảm giác giải trí, gần gũi, luôn có thứ để bấm.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #121212 |
| Thẻ (`--surface`) | #1a1a1a |
| Ô phụ (`--surface-2`) | #2a2a2a |
| Viền (`--line`) | rgba(255,255,255,.07) |
| Chữ chính (`--text`) | #ffffff |
| Chữ phụ (`--muted`) | #b3b3b3 |
| Màu nhấn gợi ý | Lá #34d399 (đổi được ở ô chọn màu) |
| Chế độ | Tối cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Figtree (dự phòng DM Sans, font hệ thống): tròn, dễ đọc, đậm cho tiêu đề và số.

Tiêu đề trang: 30px · 800 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút viên thuốc; thẻ bo 16px không viền rõ; ô nhập nền xám đậm bo 8px; chip viên thuốc.

Bo góc: thẻ 16px · ô 12px · ô nhập 8px · nút viên thuốc.

## 5. Bố cục

Lưới dày hơn (khoảng cách 10px), thanh tab nổi viên thuốc, tiêu đề 30px đậm căn trái, hàng danh sách ngắn gọn có ảnh tròn.

Khoảng cách giữa ô 10px · lề trang 16px · thanh tab nổi hình viên thuốc.

## 6. Chiều sâu và đổ bóng

Rất phẳng: thẻ nổi nhẹ khỏi nền bằng độ sáng, bóng đậm chỉ ở tab và sheet.

Bóng thẻ: 0 8px 24px rgba(0,0,0,.5).

## 7. Nên và không nên

**Nên**
- Giữ nền gần đen, chỉ một màu nhấn
- Nút chính là viên thuốc đặc, chữ đậm
- Thẻ sát nhau, ít khoảng trống thừa

**Không nên**
- Không dùng nền sáng trong phong cách này
- Không thêm viền dày hay đổ bóng nhiều lớp
- Không dùng quá hai cỡ chữ trong một thẻ

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab nổi, cách đáy 10px; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
