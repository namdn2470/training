# PROMPT CHUẨN — SINH TÀI LIỆU HƯỚNG DẪN SỬ DỤNG (HDSD)

> Dán nguyên khối "PROMPT" bên dưới cho bất kỳ agent nào (dự án khác cũng dùng được).
> Phần "PHỤ LỤC" là các bài học đúc kết khi làm bản v1 → v9, agent nên đọc để không lặp lỗi cũ.

---

## PROMPT

Bạn hãy viết cho tôi một **tài liệu Hướng dẫn sử dụng (HDSD)** hoàn chỉnh cho hệ thống này, xuất ra **HTML tự chứa (self-contained)** và **PDF khổ A4**, in được, tiếng Việt.

### 1. Thương hiệu & trình bày
- Logo: dùng đúng file logo tôi cung cấp, **giữ nguyên nền trong suốt (PNG alpha)** — không convert sang JPEG, không để nền đen/trắng lạ.
- Tên công ty/hệ thống trên bìa, header, footer phải khớp thương hiệu tôi đưa (thay toàn bộ text thương hiệu cũ nếu có).
- CSS/markup: nếu tôi gửi file HTML mẫu thì **bám đúng CSS và cấu trúc class của file mẫu**, không tự thiết kế lại (giữ các khối: mục tiêu, lộ trình, các bước, `table`, box cảnh báo đỏ/vàng/xanh, `figure` ảnh chụp màn hình).
- Bìa: chỉ tên tài liệu, hệ thống, phiên bản, ngày. **Không nhắc lại yêu cầu/đề bài** trong tài liệu (ví dụ không viết "Hướng dẫn theo đúng cây menu — đầy đủ từng màn hình con…").
- Mục lục tự động, đánh số chương/mục nhất quán (`X.Y.`), đánh số hình `Hình XX.Y`.
- Không vỡ bảng, không tràn trang, không ảnh bị cắt khi in A4.

### 2. Phạm vi nội dung — bắt buộc đủ
Đi **theo đúng cây menu thật của ứng dụng đang chạy** (đọc file cấu hình navigation trong source, không đoán):
- Mỗi **nhóm menu** = một chương.
- Mỗi **màn hình / màn con / tab / dialog** = một mục riêng.
- Chương 1 có **bảng kê toàn bộ màn hình**: tên màn, đường dẫn route, thuộc menu nào, số lượng nút/chức năng.
- Với **từng màn hình** phải mô tả:
  1. Mục đích màn hình, ai dùng (vai trò/quyền).
  2. Cách vào màn (menu → submenu → tab).
  3. **Bảng "Nút & chức năng"**: từng nút/icon/menu hành động → vị trí trên màn → công dụng → thao tác → điều kiện/quyền → kết quả sau khi bấm.
  4. **Bảng "Hộp thoại — các trường"**: từng field → kiểu dữ liệu → bắt buộc hay không → ràng buộc/validate → ý nghĩa nghiệp vụ.
  5. Bảng cột dữ liệu của bảng/danh sách (ý nghĩa từng cột, cách sắp xếp, lọc, phân trang, xuất file).
  6. Trạng thái & luồng nghiệp vụ (ví dụ nháp → chờ duyệt → đã duyệt → khoá), ai được chuyển trạng thái nào.
  7. Lỗi thường gặp & cách xử lý.

### 3. Ảnh chụp màn hình
- Chụp bằng Playwright trên ứng dụng đang chạy, **đăng nhập bằng tài khoản có đủ quyền** (nếu chưa có thì tạo/nâng quyền tài khoản demo trước khi chụp).
- Ảnh phải **đúng màn hình đang mô tả**: không chụp trúng trang "Access Denied", trang trắng, loading spinner hay màn khác.
- Chụp cả **các tab con và dialog** (mở dialog rồi mới chụp), không chỉ màn danh sách.
- Viewport rộng (ví dụ 1280×1800), chờ dữ liệu render xong.

### 4. Cấu trúc trình bày — quan trọng nhất
- **Không gom ảnh vào một phụ lục cuối tài liệu.** Ảnh nào thuộc mục nào thì đặt **ngay trong mục đó**.
- Thứ tự bắt buộc trong mỗi mục:
  1. Đoạn mô tả màn hình
  2. **Ảnh chụp màn hình + caption**
  3. **Ngay dưới ảnh**: bảng "Nút & chức năng", rồi bảng "Hộp thoại — các trường" của đúng màn đó
  4. Ghi chú/cảnh báo (nếu có)
- Người đọc phải vừa nhìn ảnh vừa đọc được bảng giải thích nút mà không phải lật trang.

### 5. Quy trình làm & bàn giao
1. Đọc source: cấu hình navigation, danh sách route, các component màn hình để **liệt kê chính xác** màn/nút/field (không bịa).
2. Chuẩn bị dữ liệu demo để ảnh không rỗng.
3. Chụp toàn bộ ảnh.
4. Sinh HTML → sinh PDF A4.
5. **QA từng trang PDF**: render từng trang ra ảnh và kiểm tra bằng mắt (bảng vỡ, ảnh cắt, trang trắng, mục lục lệch, logo nền đen).
6. Báo cáo cuối: số chương, số màn hình, số nút, số field, số ảnh, số trang PDF, đường dẫn file.
7. Lưu file xuất ra thư mục artifacts của dự án và đặt tên có version (`..._v1.pdf`, `_v2`, …).

### 6. Tiêu chí nghiệm thu
- [ ] Đủ 100% màn hình theo cây menu, kể cả màn quản trị/ẩn.
- [ ] Mỗi màn có ảnh đúng + bảng nút + bảng field (nếu có form).
- [ ] Ảnh và bảng nút nằm ngay trong mục, không dồn cuối.
- [ ] Logo đúng, nền trong suốt, thương hiệu đúng.
- [ ] PDF A4 in được, không lỗi layout, đã QA từng trang.
- [ ] Không có câu chữ nhắc lại đề bài trong tài liệu.

---

## PHỤ LỤC — Bài học từ v1 → v9 (agent nên đọc trước khi bắt tay)

| Lỗi đã mắc | Nguyên nhân | Cách tránh |
|---|---|---|
| Logo nền đen | Convert PNG có alpha sang JPEG | Nhúng PNG gốc, giữ alpha; kiểm tra lại bằng ảnh render |
| Ảnh sai màn / "Access Denied" | Tài khoản chụp thiếu quyền, chưa chờ render | Dùng tài khoản full quyền; chờ selector cụ thể mới chụp |
| Thiếu màn con | Chỉ đi theo menu cấp 1 | Duyệt route file + tab trong component |
| Mô tả chung chung | Viết từ suy đoán | Đọc thẳng JSX để liệt kê từng button/field |
| Ảnh dồn cuối chương | Sinh nội dung xong mới chèn ảnh | Chèn ảnh ngay khi sinh mục |
| Bảng nút xa ảnh | Bảng chi tiết là section riêng | Gắn bảng ngay sau `</figure>` của đúng ảnh |
| Đánh số mục lệch sau khi di chuyển khối | Số cứng trong HTML | Đánh số lại tự động theo thứ tự tài liệu ở bước cuối |
| Tràn/vỡ bảng khi in | CSS thiếu `break-inside: avoid` | Thêm rule tránh ngắt trong `figure`/`table`; QA từng trang |

Kết quả tham chiếu của bản v9: 26 chương, 25 màn hình chính, 306 nút/chức năng, 85 trường dữ liệu, 75 ảnh, 105 trang A4.
