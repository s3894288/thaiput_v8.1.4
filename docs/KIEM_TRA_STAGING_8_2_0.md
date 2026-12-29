# Kiểm tra STAGING bản 8.2.0

> Đã xong: anh Chris thử trên STAGING và báo xanh, bản này đã ở main. Giữ để tra cứu.

Làm theo thứ tự, việc quan trọng trước. Dùng tài khoản thử của bạn. Ghi ĐẠT hoặc LỖI kèm mã BK và ảnh chụp.

| # | Làm | Kết quả mong đợi |
|---|---|---|
| 1 | Dán `dist/Code.gs`, `dist/Index.html`, lưu, chạy menu 1 | Hộp thoại ghi bản 8.2.0, có bản sao lưu; có tab AVATARS; tab REPORT_PAYROLL đã bỏ; `RESULT_EXPIRE_AFTER_HOURS` là 72 nếu trước đó là 48 |
| 2 | Chạy menu 2, rồi triển khai phiên bản mới và mở trang | Không có LỖI mới; chân trang hiện `v8.2.0 · 25/12/2026` |
| 3 | Đặt một buổi, chờ buổi bắt đầu (hoặc bật giả lập giờ), tutor chọn "Vắng học viên / Lỗi kỹ thuật học viên" | Hỏi xác nhận; trạng thái hiện ở trang tutor, học viên, admin; dải đỏ của tutor biến mất khi hết buổi chờ |
| 4 | Tutor chọn "Hoàn thành" ở một buổi khác; học viên bấm "Vắng tutor / Lỗi kỹ thuật tutor" | Buổi hiện "Đang xem xét"; admin nhận email; trang quản trị có thẻ "Buổi đang xem xét" ghi cả hai phía |
| 5 | Ở buổi chưa có kết quả, học viên bấm "Vắng tutor", sau đó tutor chọn "Hoàn thành" | Lúc đầu ghi Vắng tutor; sau thì "Đang xem xét" |
| 6 | Ở buổi chưa có kết quả, học viên bấm "Vắng học viên / Lỗi kỹ thuật học viên" | Ghi vắng học viên ngay, trừ lượt, không xem xét, không còn nút Kháng cáo |
| 7 | Tutor ghi vắng học viên; học viên bấm Kháng cáo | Hỏi xác nhận lần hai; buổi "Đang xem xét" |
| 8 | Admin quyết một buổi đang xem xét (chọn kết quả), buổi khác chọn "Đã xử lý (giữ nguyên)" | Hết xem xét; học viên và tutor nhận email; lương đúng theo kết quả |
| 9 | Menu Báo cáo tháng này khi còn buổi đang xem xét, rồi quyết và bấm lại | Lúc đầu có "CHƯA NÊN CHỐT LƯƠNG", buổi đó không có lương; sau thì đúng |
| 10 | Để một buổi quá 72 giờ (giả lập giờ, chạy hourlyJob) | Trừ lượt; học viên thấy "Hoàn thành"; tutor thấy "Không tính lương vì không cập nhật kết quả buổi học" ở web và email |
| 11 | Giả lập 24 giờ và 48 giờ sau buổi, chạy hourlyJob | Tutor nhận email nhắc, rồi email nhắc lần cuối, đều tiếng Anh; trang quản trị có đúng một dòng nhắc |
| 12 | Kiểm hộp thư admin, tutor, học viên | Admin chỉ tiếng Việt; tutor chỉ tiếng Anh; học viên hai thứ tiếng; mã BK trong thư admin mở đúng dòng |
| 13 | Đợi email tổng hợp 12 giờ hoặc 21 giờ | Tiêu đề theo nội dung; mỗi sự kiện một dòng; có nút mở trang quản trị; không có mục "Việc thường" |
| 14 | Chọn một tài khoản học viên thử, menu Admin xóa users | Xem trước đúng số dòng; gõ câu xác nhận; dữ liệu mất hết; có bản sao lưu |
| 15 | Thử xoá một tutor còn buổi với học viên không chọn, và thử xoá admin | Bị chặn, nêu lý do, không mất gì |
| 16 | Học viên tải ảnh đại diện trên điện thoại; tutor có buổi chung và tutor không chung mở trang | Người chung thấy ảnh; người không chung không thấy; bỏ ảnh được |
| 17 | Mở trang tutor và học viên trên điện thoại | Banner học viên có số buổi còn đặt được và số ngày còn lại; lịch sử tutor nằm trong Tài khoản; không tràn ngang |
| 18 | Mở trang tutor trên máy tính | "Sắp tới" nổi bật; lịch sử là tab riêng, có mã BK, mã học viên, nút chọn kết quả; không có cột trình độ |
| 19 | Trang quản trị, tab Tutor và Học viên | Ô vuông, nhóm dải chữ cái cân đối; lọc Active, Inactive; tìm được theo tên, mã |
| 20 | Mở trang đăng ký, chọn gói | Ngân hàng, STK, chủ tài khoản in đậm; chép được số tài khoản; QR quét được; ghi chú nội dung chuyển khoản chữ thường |
| 21 | Menu Báo cáo, xuất dữ liệu thô tháng này | File mới trong thư mục Export, bốn tab; tổng khớp REPORT_MONTH |
| 22 | Chạy hourlyJob sau khi có dòng tháng trước | Dòng tháng trước bị ẩn, dòng còn việc chờ vẫn hiện; bỏ ẩn tay được |
| 23 | Mục Thông báo của tutor và học viên | Chỉ việc của họ; học viên không thấy lý do lương |
| 24 | Đổi ngôn ngữ VI, EN ở trang học viên và admin | Chữ đổi đủ, không mất dữ liệu đang nhập |
| 25 | Học viên bấm "Vắng tutor" ở buổi tutor chưa chọn; không trả lời; giả lập còn 24 giờ tới hạn và chạy hourlyJob | Tutor nhận thư tiếng Anh ngay, hạn trùng hạn trên trang; rồi đúng một thư nhắc; trả lời rồi thì không nhắc |
| 26 | Đổi email một học viên thử đã có đơn được duyệt, rồi Admin xóa users | Đơn, ảnh chuyển khoản, thư dưới email cũ cũng mất; mục "CHƯA GẮN ĐƯỢC" đúng |
| 27 | Mở trang tutor lúc một buổi đang diễn ra | Không có dải đỏ cho buổi đó; thẻ buổi có nút mở Meet và chọn được kết quả |
| 28 | Tutor xác nhận buổi đang có lời nhắc trong mục Thông báo | Lời nhắc và số chưa đọc mất ngay, không cần tải lại |
| 29 | Tutor chọn "Vắng học viên"; đợi email tổng hợp; so với trang quản trị | Không thành việc đang chờ; số ở tiêu đề bằng số "Việc đang chờ" |
