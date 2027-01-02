# Hướng dẫn nâng STAGING từ 8.2.4 lên 8.2.7 (một lần)

*02/01/2027. STAGING đang chạy 8.2.4. Dán thẳng 8.2.7 một lần, không cần dán 8.2.5 và 8.2.6 riêng: bộ giả lập cho thấy đi thẳng ra cùng dữ liệu như đi lần lượt (chỉ khác các dòng nhật ký và thứ tự hai dòng ở NOTIFY_RULES). Chưa thử trên Google thật.*

Thời gian: khoảng 45 phút, kể cả mở thử. Cần ba file trong thư mục `dist/` của 8.2.7: `Code.gs`, `Index.html`, `appsscript.json`.

## A. Trước khi dán

1. Chọn giờ vắng, không có buổi học sắp bắt đầu và không ai đang đăng ký. Làm trên máy tính, ngồi tới hết bước 10.
2. Đo tốc độ (số trước): trên Google Sheets, menu **thaiput → Công cụ kỹ thuật → Đo tốc độ (chỉ đọc)**. Chụp hộp thoại.
3. Menu **thaiput → 2. Kiểm tra hệ thống**. Ghi lại các dòng LỖI đang có.
4. Tab CONFIG: đặt `ALLOW_DATA_RESET` = FALSE (STAGING đang có học viên thật).
5. Nên làm: menu **thaiput → Cập nhật phiên bản → Bảo trì: chỉ xem (học viên, tutor không đặt, huỷ được)**.
6. Menu **thaiput → Cập nhật phiên bản → Phát hành: sao lưu ngay (thư mục Releases, không tự xoá)**. Phải thấy hộp thoại "Đã sao lưu: <tên file>". Không thấy thì dừng lại, đừng dán.

## B. Dán code và cấp quyền (làm liền một mạch)

7. Trình soạn Apps Script (Sheets: **Tiện ích mở rộng → Apps Script**). Chưa thấy file `appsscript.json` thì vào **Cài đặt dự án** (bánh răng), tick **Hiện tệp kê khai "appsscript.json" trong trình chỉnh sửa**.
8. Mở từng file, chọn hết (Ctrl+A, Mac là Cmd+A), dán đè, bấm **Lưu** sau mỗi file: `appsscript.json`, `Code.gs` (dòng đầu file phải ghi 8.2.7), `Index` (nội dung `Index.html`). Không sửa gì trong code.
9. Quay lại Sheets, tải lại trang (F5). **Ngay lập tức** chạy menu **thaiput → 1. Cài đặt lần đầu / cập nhật cấu trúc**. Google hỏi cấp quyền: chọn đúng tài khoản chạy hệ thống, bấm Cho phép (nếu có ô chọn từng quyền thì chọn tất cả). Quyền mới là **đọc thư Gmail**, dùng để tìm thư bị trả về.
   **Không rời máy khi chưa cấp quyền: các việc tự động (nhắc buổi, email tổng hợp, hết hạn gói) ngừng chạy cho tới khi cấp xong.**
10. Chạy menu 1 **một lần nữa** (lượt hỏi quyền thường chưa làm gì). Bấm một lần rồi chờ hộp thoại, đừng bấm đúp.

## C. Đọc kết quả

11. Trong hộp thoại menu 1:
    * Phải có dòng "Sao lưu trước cập nhật (8.2.4 sang 8.2.7): ..., thư mục Releases (không tự xoá)". Nếu thấy "CẢNH BÁO: chưa sao lưu được trước cập nhật" thì làm lại bước 6 rồi chạy lại menu 1.
    * Có thể có, và là bình thường:
      "Đổi SESSION_CACHE_SECONDS từ 120 sang 900 giây (trang mở nhanh hơn)";
      "Đổi SLOT_CACHE_SECONDS từ 60 sang 300 giây (trang mở nhanh hơn)";
      "Bỏ dòng CONFIG không còn dùng: MAIL_FROM_ADDRESS, MAIL_DAILY_CAP";
      "Ngày bù đang chờ: điền comp_pending_days từ ... thông báo COMP_ON_EXPIRED chưa đọc";
      "Thay chữ bạn đã sửa bằng chữ mới của bản 8.2.5: ..." (chữ chuyển khoản và mã đăng ký; chữ cũ của anh lưu đủ ở ACTIVITY_LOG, hành động `TEMPLATE_DEDUPE_TEXT`).
    * Dòng "CHÚ Ý QUAN TRỌNG", "CẢNH BÁO" hoặc "CÒN DỞ": làm theo dòng đó, chưa hiểu thì chụp gửi coder.
    Không thấy hộp thoại cập nhật (vì lượt ở bước 9 đã chạy xong): xem tab RELEASE_LOG và email "Tóm tắt cập nhật".
12. Menu **thaiput → 2. Kiểm tra hệ thống**. Không có dòng LỖI mới so với bước 3. Có dòng "ĐẠT  Đọc được hộp thư để phát hiện thư bị trả về" và "ĐẠT  Đủ 8 trigger". Thiếu trigger thì chạy menu **thaiput → 3. Tạo lại trigger tự động**. Dòng hộp thư báo "LƯU Ý": làm lại bước 7, 8 cho `appsscript.json`, rồi bước 9.
13. Xem ô đỏ ở tab STUDENT_PACKAGES (ngày bù đang chờ): cộng ngày ở `comp_days_admin`, hoặc xoá ô `comp_pending_days` nếu không bù.

## D. Đưa web lên bản mới

14. Trình soạn: **Triển khai → Quản lý các lần triển khai** → chọn bản triển khai đang dùng → **bút chì** → ô **Phiên bản** chọn **Phiên bản mới**, mô tả `8.2.7` → **Triển khai**. Link `/exec` giữ nguyên. **Không bấm "Triển khai mới"**.
15. Đã bật bảo trì ở bước 5 thì: **thaiput → Cập nhật phiên bản → Bảo trì: tắt (chạy bình thường)**.
16. Menu **thaiput → Email → Kiểm tra gửi email (thư có mã, hướng dẫn tìm thư bị mất)** tới hộp thư cá nhân: thư phải tới.
17. Đo tốc độ lại như bước 2, so hai số.

## E. Mở thử (điện thoại, iPad, máy tính)

Chân trang web ghi `v8.2.7`. Dùng tài khoản thử.

**Học viên**

18. Điện thoại: trang chủ hiện gói và giá ngay khi mở; khung chuyển khoản hiện sau một chút (8.2.6).
19. Form đăng ký: ô số điện thoại có danh sách mã nước (Việt Nam, Thái Lan đứng đầu) và mục "Line, Zalo ID"; dòng chuyển khoản ghi nội dung là số điện thoại hoặc WhatsApp; sau khi gửi ảnh thấy **mã đăng ký** (8.2.5).
20. Đăng nhập, đặt thử một buổi rồi huỷ.

**Tutor**

21. Điện thoại, tab **Giờ rảnh**: 4 ô một hàng, mỗi hàng bắt đầu giờ chẵn, mỗi ngày có mũi tên đóng mở, chú thích nằm một hàng (8.2.7).
22. iPad dựng đứng và nằm ngang: 8 ô một hàng, nút **Chép tiếp** gọn bên phải (8.2.7). Bấm chọn vài ô, bấm **Xác nhận**, mở lại thấy đúng.
23. Máy tính (dùng chuột): mỗi ngày một hàng như 8.2.4, kéo chuột chọn giờ như cũ.
23a. Mọi trang, cả tiếng Việt và tiếng Anh: tên thứ viết ngắn là Mon, Tue, Wed, Thu, Fri, Sat, Sun, không còn T2 đến CN; tên đầy đủ (Thứ 2, Monday) giữ nguyên (8.2.7). Còn thấy T2 thì xem ô `a.dow_short` ở tab CONTENT: ô anh đã sửa tay được giữ.

**Admin**

24. Đăng nhập từ trang đăng nhập (bằng Google và bằng link): trang quản trị mở được, có thể chờ thêm một chút (8.2.6).
25. Đăng ký thử một học viên, duyệt: duyệt xong ngay, học viên thử nhận thư chào mừng có link đăng nhập (8.2.7). Sau đó tab PAYMENTS ghi đúng giá lúc gửi đơn (8.2.5).
26. Mở **Huỷ** một buổi thử: hộp chỉ nói đúng hậu quả của buổi đó. Tab **Báo cáo**: mỗi tutor một lần, tutor không có buổi gom một dòng (8.2.5).
27. Thư bị trả về (8.2.6): có thể thử bằng cách sửa email một học viên thử thành địa chỉ không tồn tại rồi gửi link đăng nhập; hôm sau có thông báo "Thư bị trả về". Nhớ sửa lại.

Đạt hết thì báo coder "STAGING xanh 8.2.7".

## F. Quay lại 8.2.4 khi có lỗi (chưa thử trên Google thật)

28. Web lỗi: **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản** chọn phiên bản 8.2.4 cũ → **Triển khai**. Trang về bản cũ, link giữ nguyên.
29. **Bắt buộc làm tiếp:** dán lại `Code.gs`, `Index.html`, `appsscript.json` của 8.2.4 (nhờ coder gửi; trên GitHub là thư mục `dist/` ở commit `5d97b80`), **Lưu**. Không làm bước này thì việc tự động vẫn chạy code mới. Google có thể hỏi lại quyền.
30. Tab CONFIG: đặt lại `SESSION_CACHE_SECONDS` = 120, `SLOT_CACHE_SECONDS` = 60 (bản 8.2.4 không tự làm mới phiên đăng nhập khi sửa tay tab AUTH, nên không để bộ nhớ đệm lâu).
31. Không xoá cột mới (`price_vnd`, `comp_pending_days`). Chữ đã thay vẫn là chữ mới; cần chữ cũ thì lấy ở ACTIVITY_LOG. Dữ liệu ghi sai: mở bản sao ở thư mục Releases để so và chép lại từng dòng, đừng dùng bản sao làm file chạy.
