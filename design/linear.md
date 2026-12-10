# DESIGN.md · Linear

Phong cách lấy cảm hứng từ Linear; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Công cụ làm việc tập trung: nền đen xanh, chữ nhỏ gọn, viền cực mảnh, màu chàm tím tiết chế. Mọi thứ chính xác và yên tĩnh.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #08090a |
| Thẻ (`--surface`) | #111214 |
| Ô phụ (`--surface-2`) | #1a1b1e |
| Viền (`--line`) | rgba(255,255,255,.07) |
| Chữ chính (`--text`) | #f7f8f8 |
| Chữ phụ (`--muted`) | #8a8f98 |
| Màu nhấn gợi ý | Chàm #818cf8 (đổi được ở ô chọn màu) |
| Chế độ | Tối cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Inter: tiêu đề 26px/600 khít chữ, chữ thường 14–16px, số tabular.

Tiêu đề trang: 26px · 600 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút bo 8px nền màu nhấn đặc; thẻ bo 12px viền mờ; ô nhập bo 8px; chip bo 8px.

Bo góc: thẻ 12px · ô 8px · ô nhập 6px · nút 8px.

## 5. Bố cục

Mật độ cao, khoảng cách 10px, tiêu đề nhỏ 26px, thanh tab dính đáy, hàng danh sách phẳng ngăn bằng đường mảnh.

Khoảng cách giữa ô 10px · lề trang 16px · thanh tab dính đáy toàn chiều ngang.

## 6. Chiều sâu và đổ bóng

Không bóng. Tách lớp bằng chênh lệch độ sáng rất nhỏ và đường viền 7%.

Bóng thẻ: viền sáng 3% bên trong, không đổ bóng.

## 7. Nên và không nên

**Nên**
- Viền 1px mờ để phân tách
- Chữ nhỏ, số có tabular
- Màu nhấn chỉ ở trạng thái đang chọn

**Không nên**
- Không bóng đổ lớn, không bo tròn viên thuốc
- Không dùng nhiều màu cùng lúc
- Không tiêu đề quá lớn

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab dính đáy, chừa vùng an toàn của iPhone; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
