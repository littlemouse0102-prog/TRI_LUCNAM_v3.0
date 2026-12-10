# DESIGN.md · Notion

Phong cách lấy cảm hứng từ Notion; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Trang giấy trắng ấm: chữ nâu đen, thẻ phẳng viền mảnh, không màu mè. Giống tài liệu hơn là ứng dụng.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #fbfbfa |
| Thẻ (`--surface`) | #ffffff |
| Ô phụ (`--surface-2`) | #f1f1ef |
| Viền (`--line`) | rgba(55,53,47,.13) |
| Chữ chính (`--text`) | #37352f |
| Chữ phụ (`--muted`) | #787774 |
| Màu nhấn gợi ý | Xám thép #94a3b8 (đổi được ở ô chọn màu) |
| Chế độ | Sáng cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Inter: tiêu đề 30px/700, chữ 15–16px, màu chữ nâu #37352f.

Tiêu đề trang: 30px · 700 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút bo 6px nền màu nhấn dịu; thẻ bo 8px viền mảnh; ô nhập viền mảnh nền trắng.

Bo góc: thẻ 8px · ô 6px · ô nhập 4px · nút 6px.

## 5. Bố cục

Lề rộng 18px, khoảng cách 10px, tiêu đề 30px đậm, thanh tab dính đáy nền trắng, nội dung xếp dọc như trang tài liệu.

Khoảng cách giữa ô 10px · lề trang 18px · thanh tab dính đáy toàn chiều ngang.

## 6. Chiều sâu và đổ bóng

Phẳng: chỉ viền 13% và chênh lệch nền trắng/kem. Không bóng.

Bóng thẻ: không đổ bóng.

## 7. Nên và không nên

**Nên**
- Chữ nâu đen trên nền kem trắng
- Thẻ phẳng, viền mảnh, không bóng
- Màu nhấn dịu, dùng cho liên kết và mục chọn

**Không nên**
- Không bóng đổ
- Không bo tròn lớn
- Không gradient, không kính mờ

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab dính đáy, chừa vùng an toàn của iPhone; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
