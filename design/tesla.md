# DESIGN.md · Tesla

Phong cách lấy cảm hứng từ Tesla; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Tối giản đến mức tối đa: trắng, xám nhạt, chữ nhẹ, góc vuông. Không viền, không bóng, nội dung tự đứng.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #ffffff |
| Thẻ (`--surface`) | #f4f4f4 |
| Ô phụ (`--surface-2`) | #e8e8e8 |
| Viền (`--line`) | rgba(23,26,32,.08) |
| Chữ chính (`--text`) | #171a20 |
| Chữ phụ (`--muted`) | #5c5e62 |
| Màu nhấn gợi ý | Đỏ #f87171 (đổi được ở ô chọn màu) |
| Chế độ | Sáng cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Montserrat: tiêu đề 26px/500, chữ 15px, rất ít đậm.

Tiêu đề trang: 26px · 500 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút chữ nhật bo 4px; thẻ xám phẳng bo 4px không viền; ô nhập nền xám.

Bo góc: thẻ 4px · ô 4px · ô nhập 4px · nút 4px.

## 5. Bố cục

Lề rộng 20px, khoảng cách 10px, thẻ xám phẳng không viền, tiêu đề 26px độ đậm vừa, thanh tab dính đáy trắng.

Khoảng cách giữa ô 10px · lề trang 20px · thanh tab dính đáy toàn chiều ngang.

## 6. Chiều sâu và đổ bóng

Không có chiều sâu giả: chỉ phân biệt bằng hai sắc xám phẳng.

Bóng thẻ: không đổ bóng.

## 7. Nên và không nên

**Nên**
- Trắng và xám nhạt, chữ độ đậm vừa
- Thẻ phẳng không viền
- Màu nhấn đỏ chỉ ở nút chính

**Không nên**
- Không bóng, không gradient
- Không bo tròn
- Không chữ đậm 800

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab dính đáy, chừa vùng an toàn của iPhone; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
