# DESIGN.md · Stripe

Phong cách lấy cảm hứng từ Stripe; không dùng logo hay font độc quyền. Nguồn thật là `css/app.css` mục 9.

## 1. Phong cách và không khí

Chuyên nghiệp và sạch: nền xanh nhạt, chữ xanh navy, thẻ trắng nổi bằng bóng hai lớp mềm, màu tím làm điểm nhấn.

## 2. Bảng màu và vai trò từng màu

| Vai trò | Giá trị |
|---|---|
| Nền trang (`--bg`) | #f6f9fc |
| Thẻ (`--surface`) | #ffffff |
| Ô phụ (`--surface-2`) | #eef2f8 |
| Viền (`--line`) | rgba(10,37,64,.1) |
| Chữ chính (`--text`) | #0a2540 |
| Chữ phụ (`--muted`) | #697386 |
| Màu nhấn gợi ý | Tím #a78bfa (đổi được ở ô chọn màu) |
| Chế độ | Sáng cố định |
| Môn | Bơi xanh dương · Đạp xanh lá · Chạy cam (không đổi theo phong cách) |

## 3. Chữ (font, cỡ, độ đậm)

Source Sans 3: tiêu đề 30px/700, chữ 16px, màu navy #0a2540.

Tiêu đề trang: 30px · 700 · none · normal.

## 4. Kiểu dáng thành phần (nút, thẻ, ô nhập…)

Nút bo 8px; thẻ bo 14px kèm bóng; ô nhập viền mảnh; chip bo 8px.

Bo góc: thẻ 14px · ô 10px · ô nhập 6px · nút 8px.

## 5. Bố cục

Khoảng cách 12px, thẻ rõ ràng nổi trên nền, thanh tab nổi bo 8px, tiêu đề 30px.

Khoảng cách giữa ô 12px · lề trang 16px · thanh tab nổi hình viên thuốc.

## 6. Chiều sâu và đổ bóng

Bóng hai lớp: một lớp rộng mờ và một lớp ngắn sắc, tạo cảm giác thẻ lơ lửng nhẹ.

Bóng thẻ: 0 2px 5px rgba(50,50,93,.1), 0 1px 2px rgba(0,0,0,.08).

## 7. Nên và không nên

**Nên**
- Chữ xanh navy, nền xanh nhạt
- Bóng hai lớp mềm cho thẻ
- Nút bo 8px, màu nhấn tím

**Không nên**
- Không viền dày
- Không nền trắng tinh toàn trang
- Không bóng quá nặng

## 8. Hiển thị trên các cỡ màn hình

- Thiết kế mobile trước (375–430px); khung nội dung tối đa 430px, căn giữa.
- Thanh tab nổi, cách đáy 10px; chừa tai thỏ và thanh Home bằng `env(safe-area-inset-*)`.
- Vùng chạm tối thiểu 44px, ô nhập 16px. Tôn trọng `prefers-reduced-motion`.
- Màn lớn: giữ khung 430px ở giữa, hai bên là màu nền `--bg`.
