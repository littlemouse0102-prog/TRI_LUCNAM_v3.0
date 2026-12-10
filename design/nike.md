# DESIGN.md · Nike

Phong cách lấy cảm hứng từ Nike; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Tinh thần thi đấu: đen, chữ hoa khổng lồ, góc vuông, một màu cam gắt. Ít trang trí, nhiều lực.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #0d0d0d |
| Thẻ (`--surface`) | #1b1b1b |
| Ô phụ (`--surface-2`) | #2b2b2b |
| Viền (`--line`) | rgba(255,255,255,.1) |
| Chữ chính (`--text`) | #ffffff |
| Chữ phụ (`--muted`) | #9e9e9e |
| Màu nhấn gợi ý | Cam #fb923c (đổi được ở ô chọn màu) |
| Chế độ | Tối cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Barlow cho chữ thường, Barlow Condensed cho số và tiêu đề (hẹp, đậm, chữ hoa).

Tiêu đề trang: 40px · 800 · uppercase · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút chữ nhật bo 2px chữ hoa; thẻ bo 6px; chip và seg vuông; thanh tab dính đáy.

Bo góc: thẻ 6px · ô 4px · ô nhập 2px · nút 2px.

## 5. Bố cục

Khoảng cách 8px, ô vuông vức sát nhau, tiêu đề 40px chữ hoa, thanh tab dính đáy toàn chiều ngang có viền trên.

Khoảng cách giữa ô 8px · lề trang 16px · thanh tab dính đáy toàn chiều ngang.

## 6. Chiều sâu và đổ bóng

Phẳng hoàn toàn. Phân tầng bằng độ sáng và đường viền mảnh, không có bóng.

Bóng thẻ: không đổ bóng.

## 7. Nên và không nên

**Nên**
- Chữ hoa, đậm, số thật to
- Góc vuông 2–6px, nút chữ nhật
- Chỉ một màu nhấn gắt trên nền đen

**Không nên**
- Không bo tròn lớn
- Không đổ bóng, không kính mờ
- Không dùng nhiều hơn một màu nhấn

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab dính đáy, chừa vùng an toàn của iPhone; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
