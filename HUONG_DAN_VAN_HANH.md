# Hướng dẫn vận hành thaiput v8 (bản 8.2.7)

*Cập nhật 02/01/2027 (bản 8.2.7). Áp dụng cho STAGING; từ chunk 6 (go live) áp dụng cho cả PRODUCTION. Mọi việc trong file này làm trên file Google Sheets của hệ thống hoặc trên trang quản trị.*

**Admin mới:** đọc `HUONG_DAN_ADMIN.md` trước (ngắn, xếp theo việc cần làm). File này là bản tra cứu đầy đủ.

## Thay đổi so với bản trước

Bản 8.2.7 (02/01/2027): lưới giờ rảnh trên điện thoại 4 ô một hàng, máy tính bảng 8 ô một hàng, mỗi hàng bắt đầu giờ chẵn, có mũi tên đóng mở ngày (máy tính dùng chuột không đổi); tên thứ viết ngắn là Mon đến Sun ở cả hai ngôn ngữ; thư chào mừng khi duyệt gửi sau khi dữ liệu đã lưu; chuyển hệ thống giữ ngày cộng tay và dấu ngày bù (mục C6). Nâng từ 8.2.4: `HUONG_DAN_NANG_CAP_8.2.7.md`.

Bản 8.2.6 (02/01/2027): trang mở nhanh hơn (trang chủ hiện gói ngay, trang học viên và tutor không tải mã quản trị, các bản nhớ tạm dài hơn); hệ thống tự tìm thư bị trả về (mục J8). Dán bản này phải cấp lại quyền ngay (đọc thư Gmail).

Bản 8.2.5 (01/01/2027): nội dung chuyển khoản là số điện thoại hoặc WhatsApp; ô số điện thoại có mã nước, link WhatsApp cho số nước ngoài (K2); khoản thu theo giá lúc gửi đơn (K4); ngày bù đang chờ ở `comp_pending_days` (K5); bỏ màu vàng Vắng học viên (K6); ảnh QR nhớ tối đa 30 phút (B11); chỉ gửi thư bằng GmailApp, MailApp.

Bản 8.2.4 (30/12/2026): số tutor còn trống ở góc mỗi khung giờ; học viên kháng cáo được buổi Hoàn thành; buổi chờ tutor không còn là việc của admin; lưới người có lọc theo việc và dạng danh sách; USERS có cột `ho`, `ten`; lịch dạy bốn tuần.

Bản 8.2.3 (29/12/2026): lưới giờ rảnh trên máy tính ghi đủ từng khung 08:00, 08:30...; lưới tutor, học viên tự tách nhóm A-Z theo số người đang hiện.

Bản 8.2.2 (26/12/2026), so với bản 8.2.1:

* Mã dòng không sửa tay được, mã đã cấp không cấp lại, mã trùng tự tách; dòng BOOKINGS chép nguyên bị huỷ (Phần K).
* Admin chỉ còn ba kết quả; chọn lại đúng kết quả đang có là giữ nguyên. Bỏ Vấn đề kỹ thuật, ba loại lỗi và "Đã xử lý (giữ nguyên)" (Phần I4, K).
* Buổi kỹ thuật cũ chưa quyết: 14 ngày (`TECH_TASK_DAYS`) rồi ghi Vắng tutor. Buổi tự hoàn thành: học viên nhận email và còn báo được lỗi tutor (Phần R1).
* Giờ rảnh trên máy tính mỗi ngày một hàng; lưới người có mã; học viên Active là còn đặt được buổi. Email có mã BK, T, S. Tiếng Anh viết lại.

Bản 8.2.1 (26/12/2026): học viên huỷ và buổi đã huỷ xong vì tutor là thông báo mức Thông tin; đơn tutor xin huỷ vẫn là Cần xử lý.

Bản 8.2.0 (25/12/2026), so với bản 8.1.14:

* Kết quả buổi học: tutor và học viên đổi nút, hạn 72 giờ, học viên báo lỗi và kháng cáo, buổi Đang xem xét (Phần R1).
* Menu **Admin xóa users** (R2), tự ẩn dòng cũ (R3), ảnh đại diện và Thông báo (R4).
* Bỏ tab REPORT_PAYROLL; REPORT_MONTH chỉ làm mới khi bấm menu; xuất dữ liệu thô (Phần P).
* Email admin chỉ tiếng Việt, email tutor chỉ tiếng Anh (Phần F, O).
* Các phần cũ dưới đây đã được sửa theo bản này. Các ghi chú "Thay đổi" bên dưới là lịch sử.

Bản 8.1.14 (24/12/2026), so với bản 8.1.13:

* **Tab CONFIG có cột mới `huong_dan`:** ý nghĩa và cách dùng của từng khoá, kèm giá trị mặc định, đọc ngay trong Sheets (Phần A, B).
* **Sửa kết quả của buổi quyết định ngày bắt đầu gói thì ngày bắt đầu tự dời theo** (K6).
* **Admin đổi lại được kết quả của buổi đã có kết quả**, theo mọi chiều (trước đây chỉ đổi được thành Vắng tutor). Lương, lượt và ngày bù tính lại ngay (I4, K6).

Bản 8.1.13 (24/12/2026), so với bản 8.1.12:

* **Báo cáo tháng tự làm mới** khi kết quả buổi đổi: tutor xác nhận sau khi được nhắc thì buổi rời cột "Đang chờ kết quả" trong vài phút (Phần P1).
* Dòng **CHƯA NÊN CHỐT LƯƠNG** ghi mã buổi và tutor còn chờ; dòng **CHƯA CÓ ĐƠN GIÁ** nêu tutor chưa điền `rate_vnd`.
* Thông báo Khẩn "quá hạn chọn kết quả" tự thành đã đọc khi buổi có kết quả.

Bản 8.1.12 (24/12/2026), so với bản 8.1.11:

* **Email tổng hợp:** mỗi mốc đúng MỘT email; khoảng cắt đúng ở 12:00 và 21:00; chỉ liệt kê việc quan trọng và việc cần xử lý; việc thường gộp một dòng đếm và một mình không gửi thư (Phần O, viết lại).
* **Menu 1 dựng lại báo cáo tháng;** `REPORT_PAYROLL` có khối tóm tắt từng tutor, định dạng, tô màu, bộ lọc (Phần P).
* **Giá gói** gõ số liền (`850000`); giá sai dạng hoặc nhỏ bất thường (dưới `PRICE_MIN_VND`) thì gói tạm ẩn và được báo (K3).
* **Nhắc học viên** khi sắp hết lượt hoặc sắp hết hạn, **nhắc tutor** ghi kết quả sau 24 giờ và báo khi buổi thành không lương (Phần Q, mới).
* **Sửa lỗi có từ trước:** chữ `**đậm**` bao quanh biến trong mẫu email (ví dụ `**{{package}}**`) nay in đậm đúng; trước đây thư hiện dấu sao và đậm nhầm chỗ.
* CONFIG mới `DIGEST_ROUTINE_EVENTS`, `LOW_SESSIONS_NOTICE`, `PRICE_MIN_VND`; mẫu email mới `LESSONS_LOW`, `LESSONS_LOW_EXPIRY`, `TUTOR_RESULT_DUE`, `TUTOR_RESULT_EXPIRED`, `TUTOR_RESULT_BOTH`; 3 cột dấu đã gửi (không sửa tay).

Bản 8.1.11 (24/12/2026), so với bản 8.1.10:

* **Email tổng hợp hai lượt, 12:00 và 21:00**, gồm mọi sự kiện, việc cần xử lý kèm cách làm, số liệu và link tới đúng dòng Sheets (Phần O).
* **Báo cáo tháng có mục Buổi đặc biệt và tab mới `REPORT_PAYROLL`** để làm payslip và đối chiếu từng buổi (Phần P).
* **13 loại thông báo mới** (chỉ ghi vào tab Thông báo và email tổng hợp, không gửi email rời): J4b.
* **Trang quản trị mới:** Tổng quan, Thông báo, Báo cáo, xử lý việc ngay trên web kèm ô ghi chú (Phần I).
* **Hộp Huỷ buổi nói đúng luật:** huỷ từ hạn huỷ hôm trước trở đi thì học viên bị trừ lượt (câu cũ trên trang nói không trừ; luật không đổi).
* **`admin_note` không bị ghi đè:** chữ người viết được giữ sau phần hệ thống ghi (I4, P2).
* CONFIG mới `DIGEST_NOON_HOUR`.

Bản 8.1.10 (24/12/2026), so với bản 8.1.9:

* **Gói 10 và 20 buổi trong 30 ngày** (`PASS_10`, `PASS_20`): đặt giá, mở bán, tắt bán gói cũ (mục N1, K3). Gói mua thêm chạy ngay khi gói trước hết lượt (K5).
* **Bù buổi:** gói có số buổi (không phải Trial) +3 ngày mỗi buổi, không trần (B2).
* **Hạn chốt lịch tutor 15:00 thứ Bảy**; sau hạn tutor không thêm giờ (B5, K7).
* **Trang quản trị có mục Lịch dạy:** admin mở, đóng giờ của tutor (mục N2).
* **Xử lý xin huỷ sau hạn** (mục N3, K7).

Các điểm dưới đây là của những bản trước. Bản trước nữa: 8.1.4 (02/11/2026, đã xuất). Những điểm mới của 8.1.5 tới 8.1.9:

* **Mỗi key đúng một dòng ở EMAIL_TEMPLATES và CONTENT (8.1.9, chunk 5R).** Trước đây có key bị 2 dòng (anh từng thấy LOGIN_LINK, REG_RECEIVED). Từ 8.1.9 menu 1 tự gộp thành một dòng; dòng đó chính là chữ được gửi hoặc hiện. Ô trống = chữ mặc định trong code; ô chỉ ghi `-` = cố ý để trống. Xem Phần F. Chú ý: nếu dòng đầu có chữ anh sửa mà dòng cuối là chữ mặc định, sau khi gộp chữ anh sửa mới là chữ thật sự được gửi. Chữ anh bị bỏ khi hai dòng cùng có chữ khác nhau được lưu ĐỦ ở ACTIVITY_LOG, hành động `TEMPLATE_DEDUPE_TEXT` (cách lấy lại từng bước: Phần F). Ô `active` của mẫu email theo dòng CUỐI, đúng như hệ thống đang gửi.
* **Ô CONFIG mới `BANK_QR_IMAGE` (8.1.9):** ảnh mã QR chuyển khoản (link Drive). Thông số ảnh, cách đưa lên và cách làm mới ngay khi thay file: B11 (menu mới **Email → Làm mới ảnh QR chuyển khoản**, C4). Trang đăng ký và trang gia hạn có khung chuyển khoản mới, dòng lưu ý (key `h.bank_note`) đậm và nổi; chữ mặc định mới "Nội dung chuyển khoản: vui lòng chỉ ghi số điện thoại của bạn." (chữ anh đã sửa được giữ). Phần D7.
* **Tab mới `RELEASE_LOG`, thông báo `RELEASE_NOTES`, email "Tóm tắt cập nhật" (8.1.9):** mỗi lần menu 1 thấy phiên bản đổi, nó hiện tóm tắt thay đổi, ghi vào `RELEASE_LOG`, báo một lần qua thông báo và email tới `ADMIN_EMAIL`. Việc giao này được ghi bền: khoá bận hay bị ngắt giữa chừng thì hộp thoại ghi "CÒN DỞ" và menu 1 lần sau (hoặc job mỗi giờ) làm nốt; mỗi bản tóm tắt chỉ gửi email một lần (ngoại lệ hiếm: bấm menu 1 hai lần thật sát nhau, BL174; hoặc, hiếm khi, nếu bị ngắt đúng lúc, anh nhận một thông báo `MAIL_FAILED` thay cho email, hoặc cả email lẫn thông báo đó). Các dòng lạ trong hộp thoại menu 1 và cách xử lý: L9. Menu mới **Cập nhật phiên bản → Phát hành: xem thay đổi của bản này** (C5). Tab: K10. Thông báo: J4.
* Phần B nay đủ **100 ô CONFIG** (thêm `REASSIGN_STUCK_HOURS` ở 8.1.7 và `BANK_QR_IMAGE` ở 8.1.9). Khoá CONFIG mới có ghi chú "Mới ở <bản>: ..." ở cột `note`.
* **Tăng tốc tải trang (8.1.9):** không đổi cách dùng. Muốn biết nhanh hơn bao nhiêu thì đo bằng menu **Đo tốc độ** trước và sau khi dán.
* **Form đăng ký tô viền đỏ ĐÚNG ô nhập sai (8.1.8).**
* Phần J nay có **39 sự kiện** (thêm `REASSIGN_STUCK` ở 8.1.7 và `RELEASE_NOTES` ở 8.1.9).

* **Màu dòng Sheets viết lại (8.1.7, chunk 5N).** K6 BOOKINGS nay có 6 màu (đỏ, cam đậm, hồng, vàng, xanh dương nhạt, xám) thay cho 2 màu cũ; K5 STUDENT_PACKAGES có 5 màu (đỏ, xám, vàng, tím, xanh dương). Mỗi bảng ghi rõ **làm gì để hết màu**. Bảng màu ở bản 8.1.4 nay SAI, xem lại K5 và K6.
* **Lựa chọn mới `admin_action`: "Đã xử lý (giữ nguyên)" (8.1.7).** Không đổi trạng thái, lương hay gói; chỉ làm dòng hết màu. Xem K6. (Từ 8.2.2 lựa chọn này đã bỏ: chọn lại đúng kết quả đang có.)
* **Ô CONFIG mới `REASSIGN_STUCK_HOURS` (8.1.7)**, Phần B. Thông báo mới `REASSIGN_STUCK` (Khẩn, email), Phần J: buổi kẹt ở Chờ đổi tutor quá 1 giờ thì báo. Buổi kẹt nay xử lý được bằng Đổi tutor hoặc Huỷ bởi admin (huỷ buổi kẹt không trừ lượt học viên, kể cả sau 15:00 hôm trước).
* **Cột mới `BOOKINGS.admin_done_at`** (hệ thống ghi, không sửa tay): lúc một lựa chọn `admin_action` chạy xong. Chạy **menu 1** sau khi dán code 8.1.7 để thêm cột này.
* **Giao diện web đổi sang đen trắng (8.1.5 và 8.1.6, chunk 5O):** nền trắng, nút đen, vàng thương hiệu cho logo và thẻ gói; trang chủ có ảnh banner; khung email cũng đổi theo. Chỉ đổi cách hiển thị, mọi thao tác giữ nguyên. Form đăng ký nay tô viền đỏ ĐÚNG ô nhập sai.

* **Bổ sung 12/11/2026 (không đổi code):** Phần L4 thêm tình huống học viên nhắn riêng xin giờ mà tutor chưa mở. **Đặt thay chỉ chọn được giờ tutor đã mở**; trang quản trị chưa có nút mở giờ hộ tutor (BACKLOG BL96).
* **Email gửi cố định qua GmailApp (8.1.4):** không còn file MailFix, không còn bước tìm và thay sau mỗi lần dán code. Ô mới `MAIL_TRANSPORT` (B8). Tab MAIL_LOG thêm cột `transport`. Tình huống thư không tới: Phần L3.
* **Phần B viết lại đủ 98 ô CONFIG** theo bản 8.1.4. Ô mới: bù buổi (8.1.0), link đăng nhập theo vai trò, lịch tutor kiểu `THỨ GIỜ`, 3 ô kết quả buổi (8.1.1), `LOG_KEEP_DAYS`, 4 ô `SHORT_URL_*`, `MOVED_TO_URL` (8.1.3), `MAIL_TRANSPORT` (8.1.4). Ô cũ đã bỏ: B15.
* **Phần C viết lại theo menu gom nhóm** (8.1.3): menu con Người dùng, Gói học, Báo cáo, Email, Cập nhật phiên bản, Chuyển hệ thống, Lưu trữ, Công cụ kỹ thuật, Test. Menu mới: Khoá tutor, Mở khoá tutor, Thêm gói, Lưu trữ mở file, Các bước chuyển dữ liệu, Chuyển hệ thống 4 bước, Tắt hết trigger. Menu 3 tạo **8** trigger (không còn 10). Menu chuyển dữ liệu v6 đã bỏ.
* **Phần H viết lại:** mốc tuần của tutor là thứ Sáu 15:00 (nhắc) và thứ Bảy 22:00 (hạn của bản đó; từ 8.1.10 là 15:00 thứ Bảy), không còn Chủ nhật.
* **Phần K mới:** thao tác trên từng tab Sheets (cột nào sửa được, cột nào không, lựa chọn ở ô dropdown, màu dòng).
* **Phần L mới:** bảng xử lý tình huống (học viên, tutor, gói, buổi học, email, đăng nhập, Calendar, dữ liệu, hệ thống).
* **Phần M mới:** đăng nhập Google cho admin (cài 1 lần, khoảng 15 phút).
* Phần G5, I3, B13: nhật ký, email, thông báo, METRICS giữ 60 ngày (`LOG_KEEP_DAYS`) rồi chuyển sang file lưu trữ mỗi đêm; dòng email marketing không bao giờ bị chuyển; bỏ mốc chờ 7 ngày; tên file lưu trữ mới `THAIPUT · Lưu trữ · <môi trường> · <năm>`.
* Phần I3: không còn ghi nhật ký khi đổi ngôn ngữ và khi mở từng thông báo (chỉ ghi "Đã đọc hết").
* Số điện thoại không bắt buộc, gõ tự do (Phần K2). Gói đang bán có giá 0 chỉ đăng ký qua Zalo (Phần K3).
* Phần J (37 sự kiện thông báo ở bản 8.1.4; nay 39) giữ nguyên nội dung bản nháp 01/11; sự kiện mới là `REASSIGN_STUCK` (8.1.7) và `RELEASE_NOTES` (8.1.9).

Cách đọc: chữ **đậm** là tên nút hoặc mục menu. `Chữ đơn cách` là tên tab, cột, ô hoặc nội dung gõ đúng từng ký tự. "Menu 1" là **thaiput → 1. Cài đặt lần đầu / cập nhật cấu trúc**, "menu 2" là **thaiput → 2. Kiểm tra hệ thống**, "menu 3" là **thaiput → 3. Tạo lại trigger tự động**.

Nội dung:

* Phần A. Luật chung khi sửa CONFIG
* Phần B. 111 ô CONFIG
* Phần C. Menu thaiput
* Phần D. Chữ trên trang web (tab CONTENT), hai thứ tiếng
* Phần E. Ngôn ngữ của từng người dùng
* Phần F. Email hệ thống (tab EMAIL_TEMPLATES)
* Phần G. Email marketing (tab MARKETING_EMAILS)
* Phần H. Việc hằng ngày, hằng tuần, hằng tháng
* Phần I. Trang quản trị trên web: ô số liệu, thông báo, nhật ký
* Phần J. Luật thông báo cho admin (tab NOTIFY_RULES)
* Phần K. Thao tác trên từng tab Sheets
* Phần L. Xử lý tình huống
* Phần M. Đăng nhập Google cho admin
* Phần N. Việc mới ở 8.1.10: thứ tự nâng cấp, gói mới, giờ dạy của tutor, xin huỷ
* Phần O. Email tổng hợp trưa và tối
* Phần P. Đọc báo cáo tháng và làm payslip
* Phần Q. Nhắc học viên và nhắc tutor

## Phần A. Luật chung khi sửa CONFIG

1. Mỗi dòng: cột `key` (tên ô, không sửa), cột `value` (giá trị), cột `note` (ghi chú của admin, code không đọc).
2. Ô `value` luôn ở dạng chữ. Giờ ghi `08:00`, không ghi `8:00 AM`. Đúng sai ghi `TRUE` hoặc `FALSE`. Danh sách ghi cách nhau dấu phẩy, ví dụ `ADMIN,TUTOR`.
3. Sửa tay trên Sheets (gõ, dán, xoá dòng) thì hệ thống làm mới ngay. Sửa bằng cách khác (công thức, công cụ ngoài) có hiệu lực sau tối đa 5 phút.
4. Ô thiếu trong tab: menu 1 tự thêm với giá trị mặc định. Xoá dòng một ô = quay về mặc định.
5. Ô ghi "(Setup ghi)" là mã thư mục, lịch do menu 1 tự tạo: **không sửa** trừ khi coder hướng dẫn.
6. Sửa nhiều ô một lúc: chạy menu 2 sau khi sửa.
7. Cột `huong_dan` (từ 8.1.14) giải thích từng ô. Menu 1 ghi lại cột này nên đừng gõ vào đó; ghi chú riêng của bạn để ở cột `note`, hệ thống không đụng tới.


## Phần B. Các ô CONFIG

Mặc định là giá trị code dùng khi ô trống hoặc không có dòng. Menu 1 thêm dòng còn thiếu với giá trị mặc định, không ghi đè ô đã sửa.

### B1. Gói học

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `PKG_TRIAL_DAYS` | 7 | Số ngày của gói Trial khi menu 1 tạo gói mặc định. Đổi số ngày gói đang bán: sửa cột `days` ở tab PACKAGES (K3) |
| `PKG_2W_DAYS` | 14 | Như trên, gói 2 tuần |
| `PKG_1M_DAYS` | 30 | Như trên, gói 1 tháng |
| `PKG_10_DAYS` | 30 | (8.1.10) Số ngày của gói 10 buổi, chỉ dùng lúc menu 1 tạo dòng `PASS_10`; sau đó sửa ở tab PACKAGES |
| `PKG_10_SESSIONS` | 10 | (8.1.10) Số buổi của `PASS_10` lúc tạo dòng |
| `PKG_20_DAYS` | 30 | (8.1.10) Số ngày của `PASS_20` lúc tạo dòng |
| `PKG_20_SESSIONS` | 20 | (8.1.10) Số buổi của `PASS_20` lúc tạo dòng |
| `TRIAL_SESSIONS` | 2 | Số buổi của Trial khi tạo gói mặc định |
| `INACTIVE_AUTO_ACTIVATE_DAYS` | 30 | Gói đã mua mà học viên chưa đặt buổi nào: quá chừng này ngày thì tự bắt đầu tính hạn |
| `MAX_BOOKINGS_PER_DAY` | 1 | Mỗi học viên tối đa mấy buổi mỗi ngày |
| `TRIAL_ONCE_PER_EMAIL` | TRUE | Mỗi email chỉ mua Trial 1 lần (tính cả đăng ký Trial đang chờ duyệt) |
| `PRICE_MIN_VND` | 10000 | (8.1.12) Giá gói lớn hơn 0 mà nhỏ hơn số này là sai dạng: gói ẩn, không duyệt được (K3). Ghi 0 để bỏ kiểm tra |
| `PKG_EDITORS` | trống | Email được sửa `end_date` và `comp_days_admin` ở STUDENT_PACKAGES, cách nhau dấu phẩy. Trống = chỉ `ADMIN_EMAIL`. Google không cho biết người sửa (thường gặp với Gmail thường) thì thêm chữ `ADMIN` |

### B2. Bù buổi (từ 8.1.0)

Buổi lỗi phía trường (Vắng tutor, tutor huỷ, lỗi kỹ thuật do tutor hoặc lỗi khách quan) sau khi ngày bắt đầu gói đã khoá thì gói được cộng ngày, học viên nhận email.

| Ô | Mặc định | Ý nghĩa |
|---|---|---|
| `COMP_DAYS_PER_SESSION` | 1 | Số ngày cộng cho mỗi buổi lỗi phía trường (gói không giới hạn buổi) |
| `COMP_DAYS_COUNTED` | 3 | (8.1.10) Gói có số buổi khác Trial (10, 20 buổi): mỗi buổi bù hợp lệ trả 1 lượt và cộng chừng này ngày, không giới hạn số lần |
| `COMP_DAYS_TRIAL` | 3 | Gói Trial: trả lại lượt và cộng chừng này ngày để còn kịp đặt |
| `COMP_TRIAL_MAX_DAYS` | 3 | Trần tổng số ngày cộng thêm cho một gói Trial |
| `COMP_REOPEN_DAYS` | 7 | Gói đã hết hạn chưa quá chừng này ngày mà có buổi được bù: tự cộng ngày và mở lại gói. Quá hạn này: chỉ báo admin (`COMP_ON_EXPIRED`) |
| `TECH_DECIDE_HOURS` | 48 | Chỉ còn cho buổi Vấn đề kỹ thuật cũ: số giờ sau đó coi kết quả mặc định (lỗi tutor) là cuối để tính gói |
| `TECH_TASK_DAYS` | 14 | Buổi kỹ thuật cũ chưa quyết còn là việc của admin tới hết số ngày này sau buổi, rồi tự ghi Vắng tutor |

### B3. Đặt và huỷ

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `BOOKING_CUTOFF_HOUR` | 15 | Hạn đặt: trước giờ này của ngày hôm trước |
| `BOOKING_LEAD_HOURS` | 0 | 0 = theo hạn 15:00 hôm trước. Số lớn hơn 0 = cho đặt cả trong ngày, miễn trước giờ học ít nhất chừng ấy tiếng |
| `BOOK_UNTIL_START` | FALSE | Chỉ để thử: TRUE = đặt được tới sát giờ học. Không bật trên PRODUCTION |
| `CANCEL_CUTOFF_HOUR` | 15 | Hạn huỷ của học viên: trước giờ này của ngày hôm trước. Sau hạn: học viên không tự huỷ được, nhắn admin (L4) |
| `BOOKING_ENABLED` | TRUE | FALSE = tạm dừng nhận đặt lịch. Muốn dừng rộng hơn: bảo trì (B14) |
| `BOOKING_HORIZON_DAYS` | 28 | Đặt và mở giờ rảnh xa nhất bao nhiêu ngày. Trang hiện 14 ngày |
| `REG_MAX_PER_HOUR` | 20 | Chống spam form đăng ký: tối đa bao nhiêu đăng ký mỗi giờ cho cả hệ thống |

### B4. Khung giờ

| Ô | Mặc định | Ý nghĩa |
|---|---|---|
| `SLOT_START` | 08:00 | Giờ đầu ngày |
| `SLOT_LAST` | 23:30 | Giờ cuối ngày |
| `SLOT_MINUTES` | 30 | Bước giữa các giờ (buổi học 25 phút). Đổi khi đã có dữ liệu: hỏi coder trước |

### B5. Tutor, lịch tuần, lương

Mốc tuần viết dạng `THỨ GIỜ`: thứ là `MON TUE WED THU FRI SAT SUN`, giờ từ 0 đến 23. Ví dụ `FRI 15` là 15:00 thứ Sáu. Mốc áp cho tuần sau. Gõ sai: dùng mặc định và menu 2 báo đỏ.

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `ASSIGN_STRATEGY` | ROUND_ROBIN_LEAST_LOADED | Chỉ để ghi nhớ; hệ thống luôn chia xoay vòng trong nhóm tutor ít buổi nhất tuần |
| `TUTOR_CANCEL_DECIDE_BEFORE_HOURS` | 3 | Tutor xin huỷ giờ đã có học viên: admin không quyết trước giờ học chừng này tiếng thì hệ thống tự Từ chối |
| `TUTOR_REMIND_AT` | FRI 15 | Lúc nhắc tutor chưa mở giờ nào cho tuần sau. Nhiều mốc cách dấu phẩy, ví dụ `FRI 15,SAT 10` |
| `TUTOR_DEADLINE_AT` | SAT 15 | Hạn chốt lịch tuần sau (từ 8.1.10 mặc định 15:00 thứ Bảy). Sau hạn: tutor không thêm giờ, bỏ giờ phải xin admin duyệt; admin nhận thông báo `TUTOR_NO_AVAILABILITY` cho tutor chưa mở giờ nào. Phải trước hạn đặt buổi thứ Hai (15:00 Chủ nhật). Menu 1 của 8.1.10 đổi giá trị mặc định cũ sang `SAT 15` một lần; giá trị admin tự đặt khác được giữ |
| `STUDENT_WEEK_BANNER_FROM` | SAT 00 | Từ lúc này trang học viên hiện khung "Tuần sau đã có giờ trống" |
| `PAYROLL_STATUSES` | COMPLETED,STUDENT_ABSENT | Trạng thái buổi được tính lương. Buổi kỹ thuật tính lương theo lỗi admin chọn (K6). Muốn trả lương buổi huỷ muộn: thêm `CANCELLED_LATE` |

### B6. Kết quả buổi học (từ 8.1.1)

Không còn tự Hoàn thành. Tutor phải chọn kết quả trên trang tutor.

| Ô | Mặc định | Ý nghĩa |
|---|---|---|
| `RESULT_NOTICE_AFTER_HOURS` | 24 | Quá chừng này giờ sau giờ kết thúc mà tutor chưa chọn: tô đỏ và nhắc trên trang tutor, gửi email nhắc tutor. Admin không bị nhắc (8.2.4) |
| `RESULT_EXPIRE_AFTER_HOURS` | 72 | Quá chừng này giờ (và đã báo đỏ đủ ô dưới): buổi tính là đã học, trừ lượt, tutor **không lương** (Phần R1). Menu 1 đổi ô còn đúng 48 thành 72 một lần |
| `RESULT_LAST_CALL_HOURS` | 24 | Email nhắc tutor lần cuối trước hạn chừng này giờ |
| `STUDENT_REPORT_HOURS` | 72 | Hạn học viên báo lỗi hoặc kháng cáo |
| `HISTORY_SHOW_DAYS`, `HISTORY_PAGE`, `HISTORY_PAGE_TUTOR` | 60, 30, 60 | Lịch sử trên web: số ngày hiện; số buổi mỗi lần tải của học viên, của tutor |
| `HIDE_BOOKINGS_AT`, `HIDE_BOOKINGS_COUNT` | 500, 200 | Ẩn dòng cũ ở BOOKINGS (Phần R3). 0 = tắt |
| `RESULT_EXPIRE_AFTER_NOTICE_HOURS` | 24 | Thời gian tối thiểu từ lúc báo đỏ tới lúc hết hạn. Đang bảo trì: mốc báo đỏ tự dời để tutor còn đủ giờ |
| `REASSIGN_STUCK_HOURS` | 1 | (8.1.7) Buổi kẹt ở Chờ đổi tutor quá chừng này giờ thì job mỗi giờ gửi một email Khẩn liệt kê mọi buổi đang kẹt (`REASSIGN_STUCK`). Đặt `-1` để tắt |

### B7. Đăng nhập

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `STUDENT_LINK_MINUTES` | 15 | Link đăng nhập học viên hết hạn sau chừng này phút |
| `STUDENT_LINK_MAX_USES` | 0 | Link học viên bấm được mấy lần trong hạn. 0 = không giới hạn |
| `TUTOR_LINK_MINUTES` | 15 | Như trên, tutor |
| `TUTOR_LINK_MAX_USES` | 0 | Như trên, tutor |
| `ADMIN_LINK_MINUTES` | 1440 | Như trên, admin (24 giờ) |
| `ADMIN_LINK_MAX_USES` | 0 | Như trên, admin. Đặt 1 để thư bị chuyển tiếp không vào được quyền admin cả ngày |
| `LOGIN_LINK_COOLDOWN_MINUTES` | 60 | Mỗi email xin link trên trang tối đa 1 lần trong chừng này phút. Admin gửi hộ bằng menu không bị giới hạn. Đặt 15 để bằng hạn link |
| `SESSION_DAYS` | 30 | Phiên học viên sống bao nhiêu ngày sau khi bấm link |
| `TUTOR_SESSION_DAYS` | 30 | Phiên tutor |
| `ADMIN_SESSION_DAYS` | 30 | Phiên admin |
| `ADMIN_LINK_LOGIN` | TRUE | TRUE = admin xin được link qua email (dự phòng). FALSE = admin chỉ đăng nhập bằng Google (Phần M). Tắt sau khi đăng nhập Google chạy ổn 1 tuần |
| `STAFF_NEW_LOGIN_EMAIL` | TRUE | Công tắc chung của email "Có đăng nhập mới" |
| `NEW_LOGIN_EMAIL_ROLES` | ADMIN | Vai trò nhận email đó. Muốn tutor cũng nhận: `ADMIN,TUTOR` |
| `SESSION_CACHE_SECONDS` | 900 | Bộ đệm phiên (giây). Khoá tài khoản, thoát và sửa tay tab AUTH vẫn có hiệu lực ngay |
| `AUTH_PURGE_AFTER_DAYS` | 7 | Dọn tab AUTH mỗi ngày: bỏ link, phiên đã hết hạn quá chừng này ngày |
| `GOOGLE_LOGIN_URL` | trống | Link `/exec` của dự án phụ đăng nhập Google (Phần M). Trống = không có nút |
| `GOOGLE_LOGIN_ROLES` | ADMIN | Vai trò được đăng nhập bằng Google. `ADMIN,TUTOR` nếu muốn cho tutor |
| `ALLOW_DATA_RESET` | FALSE | Menu Xoá dữ liệu test chỉ chạy khi TRUE. STAGING tự TRUE; PRODUCTION tự FALSE |

### B8. Thông báo và email

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `REMINDER_BEFORE_MINUTES` | 60 | Email nhắc trước giờ học chừng này phút |
| `REMINDER_WINDOW_MINUTES` | 15 | Độ rộng cửa sổ nhắc (bằng nhịp chạy của việc nhắc) |
| `EXPIRY_NOTICE_DAYS` | 3 | Báo học viên (email và khung trên trang) khi gói còn từ chừng này ngày trở xuống. -1 = tắt. Phần Q |
| `LOW_SESSIONS_NOTICE` | 2 | (8.1.12) Gói có số buổi còn từ chừng này lượt chưa đặt thì nhắc học viên; gói Trial: còn 1 lượt. -1 = tắt. Phần Q |
| `DIGEST_ROUTINE_EVENTS` | `BOOKED,RESULT_COMPLETED,AUTO_COMPLETED,PACKAGE_STATUS,CALENDAR_NIGHTLY,RELEASE_NOTES` | (8.1.12) Loại thông báo là việc thường: email tổng hợp chỉ đếm gộp. Mã lấy ở cột `event` của tab NOTIFY_RULES. Mức Khẩn, Cần xử lý luôn được liệt kê dù có ghi ở đây. Ghi `-` = không có việc thường; ô trống = dùng mặc định. Tên gõ sai thì menu 2 báo, email vẫn gửi |
| `MAIL_FROM_NAME` | thaiput | Tên người gửi hiện trong hộp thư |
| `MAIL_TRANSPORT` | GMAILAPP | Đường gửi email. `GMAILAPP` (mặc định, giống MailFix cũ). `MAILAPP` chỉ dùng khi GMAILAPP hỏng. Gõ sai hoặc trống: dùng GMAILAPP |
| `ADMIN_EMAIL` | admin@thaiput.vn | Địa chỉ duy nhất nhận email hệ thống; địa chỉ "trả lời tới" của mọi email. Phải trùng tài khoản chạy hệ thống |
| `MAIL_LOW_QUOTA_RESERVE` | 15 | Hạn mức email còn lại trong ngày nhỏ hơn hoặc bằng số này thì tạm bỏ email ưu tiên thấp (nhắc buổi, sắp hết hạn) |
| `MARKETING_QUOTA_RESERVE` | 100 | Email marketing dừng khi hạn mức còn lại chỉ còn chừng này (Phần G) |
| `MORNING_REMINDER_HOUR` | -1 | Email nhắc buổi học buổi sáng. -1 = tắt. Bật: ghi giờ, ví dụ 8 |
| `DIGEST_HOUR` | 21 | Giờ email tổng hợp buổi tối cho admin (Phần O). -1 = tắt |
| `DIGEST_NOON_HOUR` | 12 | Giờ email tổng hợp buổi trưa (Phần O). -1 = tắt, email tối gồm cả ngày |
| `ADMIN_JOIN_MEET` | TRUE | Thêm admin làm khách mọi buổi (không gửi thư) để vào được mọi phòng Meet |

### B9. Hàng đợi Calendar

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `CALENDAR_MODE` | QUEUE | QUEUE: tạo sự kiện (link Meet, thư mời) trong khoảng 5 phút sau khi đặt, trừ giờ yên tĩnh. NIGHTLY: gom tạo từ `CALENDAR_NIGHTLY_HOUR`. INLINE: tạo ngay lúc bấm Đặt (chậm nhất khi đông). Gõ sai: tự về QUEUE |
| `CALENDAR_NIGHTLY_HOUR` | 23 | Giờ gom của NIGHTLY |
| `CALENDAR_QUIET_FROM` | 22 | Đầu giờ yên tĩnh của QUEUE (không gửi thư mời) |
| `CALENDAR_QUIET_TO` | 7 | Cuối giờ yên tĩnh |
| `CALENDAR_MIN_LEAD_HOURS` | 3 | Buổi bắt đầu trong chừng này giờ được tạo sự kiện ngay, ở mọi chế độ |
| `CALENDAR_BATCH_MAX` | 40 | Mỗi lần chạy tạo tối đa chừng này sự kiện |
| `CALENDAR_MAX_ATTEMPTS` | 5 | Lỗi quá chừng này lần: dừng thử, báo Khẩn |
| `SLOT_CACHE_SECONDS` | 300 | Danh sách giờ trống dùng chung trong chừng này giây. 0 = tắt. Đặt, huỷ, mở giờ, sửa tay vẫn cập nhật ngay; giờ quá hạn đặt tự ẩn. Đặt lịch luôn kiểm lại nên không bao giờ đặt trùng |
| `BOUNCE_CHECK` | TRUE | Mỗi ngày tìm thư bị trả về trong hộp thư và báo admin (mục J8). FALSE = tắt |

### B10. Phòng Meet

| Ô | Mặc định | Ý nghĩa |
|---|---|---|
| `MEET_MODE` | AUTO | AUTO: mỗi buổi một link. TUTOR_ROOM: phòng cố định của tutor (cột `meet_room` trong USERS) |

### B11. Liên hệ, thương hiệu, thanh toán, link

| Ô | Mặc định | Ý nghĩa |
|---|---|---|
| `ADMIN_PHONE` | trống | Số admin (chỉ admin dùng; trang web không có nút gọi) |
| `ADMIN_ZALO_URL` | trống | Link Zalo admin (nút Zalo nổi, nút liên hệ, gói giá 0, chân email). Phải bắt đầu `https://` |
| `SCHOOL_NAME` | thaiput | Tên trên web, email, sự kiện |
| `SCHOOL_DOMAIN` | thaiput.vn | Tên miền |
| `SCHOOL_SITE_URL` | https://www.thaiput.vn | Nút Website |
| `WEBAPP_URL` | trống | **Bắt buộc**: link `/exec` của lần triển khai trang web. Link trong email dùng link này |
| `POLICY_URL` | trống | Link chính sách ở form đăng ký |
| `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER` | trống | Thông tin chuyển khoản trên form đăng ký, gia hạn |
| `BANK_QR_IMAGE` | trống | (8.1.9) Ảnh mã QR chuyển khoản: link chia sẻ Google Drive hoặc mã file. Trống = trang không hiện ô QR. Cách làm và thông số ảnh ngay dưới bảng |
| `SHORT_URL_HOME`, `SHORT_URL_LOGIN`, `SHORT_URL_STUDENT`, `SHORT_URL_TUTOR` | trống | Link rút gọn trên tên miền (URL Redirect ở Namecheap), ví dụ `https://dangky.thaiput.vn`. Chỉ để menu **Xem link trang web** hiện và đối chiếu; email vẫn dùng `WEBAPP_URL` |

**Ảnh `BANK_QR_IMAGE`: thông số và cách đưa lên**

| Mục | Giá trị |
|---|---|
| Định dạng | PNG (nhận cả JPG, WEBP, GIF) |
| Kích thước | 600 x 600 px, vuông đúng 1:1 |
| Cắt | Sát thẻ QR nền trắng, gồm cả logo ngân hàng |
| Lề trắng | Ít nhất 16 px mỗi cạnh |
| Dung lượng | Dưới 300 KB (khuyên dưới 150 KB) |
| Hiện trên web | 200 x 200 px trên điện thoại (giữa, dưới các dòng tài khoản); 184 x 184 px trên máy tính (cột phải của khung chuyển khoản) |

Từng bước:

1. Xuất ảnh QR từ ứng dụng ngân hàng, cắt vuông 600 x 600 px theo bảng trên.
2. Mở Drive bằng **tài khoản chủ hệ thống** (tài khoản chạy web app), tải ảnh lên.
3. Chuột phải vào file → **Chia sẻ** → **Sao chép đường liên kết** (hoặc chỉ lấy mã file trong đường link, đoạn giữa `/file/d/` và `/view`).
4. Dán vào CONFIG `BANK_QR_IMAGE`.
5. Chạy **menu 2**: dòng "BANK_QR_IMAGE hợp lệ" (kèm loại và KB). Báo hỏng thì làm theo câu hướng dẫn đi kèm (sai link, không mở được file, file ở thùng rác, quá 300 KB, không phải ảnh). Lỗi được web nhớ 5 phút: sửa xong thì chạy menu 2 lần nữa để làm mới ngay.
6. Mở trang đăng ký, quét thử bằng ứng dụng ngân hàng.
7. Sau này thay file ảnh dưới cùng link: chạy lại **menu 2** hoặc menu **Email → Làm mới ảnh QR chuyển khoản** (xem dưới bảng).

Muốn bỏ QR: xoá ô `BANK_QR_IMAGE` (trang không hiện ô QR, không để lại khoảng trống). Đổi LINK thì ảnh mới hiện ngay. **Thay nội dung file giữ nguyên link** (ví dụ đổi tài khoản ngân hàng): web nhớ ảnh cũ tối đa 30 phút, nên làm MỘT trong 3 cách để khách thấy ảnh mới ngay: (1) chạy **menu 2** (mỗi lần chạy menu 2 là một lần làm mới ảnh); (2) menu **thaiput → Email → Làm mới ảnh QR chuyển khoản (sau khi thay file ảnh)**; (3) sửa tay một trong 4 ô `BANK_QR_IMAGE`, `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER` ở tab CONFIG (đổi tài khoản ngân hàng thì QR cũng được làm mới). Quên cả 3 cách thì tới 30 phút mới đổi: quy tắc nhớ là "thay file ảnh xong thì chạy menu 2". Mỗi lần thêm hoặc thay ảnh cũng nên chạy menu 2 để biết ảnh có dùng được không. Ảnh tải sau khi khung chuyển khoản đã hiện, nên không làm trang chậm đi. (Đã kiểm trong bộ mô phỏng; chưa kiểm trên Google thật: sửa tay có kích hoạt đúng trigger không, khi sắp xếp hoặc xoá dòng CONFIG.)

### B12. Hạ tầng (Setup ghi, không sửa)

| Ô | Ý nghĩa |
|---|---|
| `LESSON_CALENDAR_ID` | Lịch "Thaiput · Lịch học" chứa mọi buổi |
| `UPLOADS_FOLDER_ID` | Thư mục ảnh chuyển khoản |
| `BACKUP_FOLDER_ID` | Thư mục bản sao dữ liệu mỗi đêm |
| `EXPORT_FOLDER_ID` | Thư mục CSV mỗi tuần |
| `BACKUP_KEEP` | Số bản sao đêm giữ lại (mặc định 30, sửa được). Không áp dụng cho thư mục Releases |

### B13. Lưu trữ dữ liệu cũ

Hệ thống chuyển dữ liệu cũ đã xong sang một file lưu trữ theo năm, tên `THAIPUT · Lưu trữ · <môi trường> · <năm>` (tab đầu `DOC_TRUOC` giải thích). File dữ liệu chính luôn nhẹ. Không mất dòng nào. Mở file: menu **Lưu trữ → Lưu trữ: mở file**.

| Tab | Chuyển khi | Không bao giờ chuyển |
|---|---|---|
| BOOKINGS | Buổi của gói đã hết hạn, cũ hơn `ARCHIVE_KEEP_MONTHS` | Buổi của gói còn chạy |
| AVAILABILITY | Giờ rảnh cũ hơn `ARCHIVE_KEEP_MONTHS`, không chờ duyệt | Giờ tutor xin huỷ còn chờ duyệt |
| ACTIVITY_LOG, METRICS | Cũ hơn `LOG_KEEP_DAYS` ngày | |
| MAIL_LOG | Cũ hơn `LOG_KEEP_DAYS` ngày | Dòng email marketing (`kind` bắt đầu `MKT:`, sổ chống gửi trùng) |
| NOTIFICATIONS | Cũ hơn `LOG_KEEP_DAYS` ngày, đã đọc hoặc mức Thông tin | Khẩn, Cần xử lý chưa đọc |
| PAYMENTS | Không bao giờ | Mọi dòng |

| Ô | Mặc định | Ý nghĩa, khi nào sửa |
|---|---|---|
| `ARCHIVE_ENABLED` | TRUE | FALSE = tắt lưu trữ |
| `ARCHIVE_KEEP_MONTHS` | 6 | BOOKINGS, AVAILABILITY giữ trong file chính chừng này tháng (tối thiểu 3) |
| `LOG_KEEP_DAYS` | 60 | Nhật ký, email đã gửi, thông báo, METRICS giữ chừng này ngày (tối thiểu 30). Thay 2 ô cũ `ACTIVITY_LOG_KEEP_DAYS`, `ARCHIVE_LOG_KEEP_MONTHS` |
| `ARCHIVE_HOUR` | 3 | Chạy 1 lần mỗi ngày từ giờ này, sau bản sao đêm. -1 = chỉ chạy bằng menu |
| `ARCHIVE_MAX_ROWS` | 3000 | Số dòng mỗi lô. Một lượt chạy nhiều lô tới khi hết; quá 3,5 phút thì giờ sau làm tiếp |
| `ARCHIVE_FOLDER_ID` | trống | Thư mục file lưu trữ. Trống = tự tạo lần đầu (Setup ghi) |

Lưu trữ không chạy khi đang bảo trì hoặc khi chưa có bản sao đêm nay.

### B14. Bảo trì, chuyển hệ thống

| Ô | Mặc định | Ý nghĩa |
|---|---|---|
| `MAINTENANCE_MODE` | OFF | OFF: bình thường. READONLY: học viên, tutor chỉ xem lịch; đặt, huỷ, lưu tạm dừng. CLOSED: cổng học viên, tutor và form đăng ký tạm đóng. Admin không bao giờ bị chặn. Bật tắt nhanh bằng menu |
| `MAINTENANCE_UNTIL` | trống | Chữ tự do hiện trong câu báo, ví dụ `21:00 hôm nay` |
| `MOVED_TO_URL` | trống | Link trang web của hệ thống mới (menu Chuyển hệ thống Bước 1 ghi, phải `https://`). Trang của hệ thống cũ hiện link này |

### B15. Ô cũ đã bỏ (để nguyên hoặc xoá dòng đều được)

| Ô cũ | Thay bằng | Ghi chú |
|---|---|---|
| `LOGIN_LINK_MINUTES` | `STUDENT_LINK_MINUTES`, `TUTOR_LINK_MINUTES` | Menu 1 chép giá trị đã sửa sang ô mới |
| `LOGIN_LINK_MAX_USES`, `STAFF_LOGIN_LINK_MAX_USES` | 3 ô `*_LINK_MAX_USES` | Như trên |
| `LOGIN_LINK_MAX_PER_WINDOW`, `LOGIN_LINK_WINDOW_MINUTES` | `LOGIN_LINK_COOLDOWN_MINUTES` | Menu 1 ghi chú "không dùng" |
| `TUTOR_REMIND_HOURS`, `TUTOR_DEADLINE_HOUR` | `TUTOR_REMIND_AT`, `TUTOR_DEADLINE_AT` | Như trên |
| `AUTO_COMPLETE_AFTER_HOURS` | `RESULT_NOTICE_AFTER_HOURS` | Không còn tự Hoàn thành |
| `ACTIVITY_LOG_KEEP_DAYS` | `LOG_KEEP_DAYS` | Menu 1 chép giá trị đã sửa |
| `ARCHIVE_LOG_KEEP_MONTHS` | `LOG_KEEP_DAYS` | Không chép. Email, thông báo cũ hơn 60 ngày sang file lưu trữ ở lượt đêm đầu tiên sau khi cập nhật (không mất) |

**Không nằm trong CONFIG** (Script Properties, không sửa tay): khoá bí mật đăng nhập Google, khoá thử tải, mốc nhịp tim `HB_*`, mốc lưu trữ `ARCH_*`, `ID_FLOOR_*`, dấu bước chuyển dữ liệu `MIG_*`, dấu việc tuần `DONE_*`. Tab META (K10) ghi lại phiên bản và các mốc này để đối chiếu.

## Phần C. Menu thaiput

Menu nằm trên thanh công cụ của file Sheets (tải lại trang nếu chưa thấy). Mục ghi "chủ file" chỉ tài khoản sở hữu file chạy được.

### C1. Ba mục đầu

| Mục menu | Làm gì | Khi nào |
|---|---|---|
| **1. Cài đặt lần đầu / cập nhật cấu trúc** (chủ file) | Tạo tab, cột, ô CONFIG, gói mặc định, thư mục, lịch còn thiếu; chép ô CONFIG đổi tên; chạy các bước chuyển dữ liệu của phiên bản mới (một lần); gieo chữ web, mẫu email, luật thông báo còn thiếu; đặt dropdown, màu, bảo vệ cột; ghi tab META; tạo lại trigger. Phiên bản code đổi: tự sao lưu file dữ liệu vào thư mục Releases trước. Chạy lại bao nhiêu lần cũng an toàn | Mỗi lần dán code mới: NGAY sau khi Lưu, TRƯỚC khi Triển khai |
| **2. Kiểm tra hệ thống** | Kiểm múi giờ, trigger, CONFIG, mốc tuần, gói học, thư mục, link, bảo trì, cổng thử tải, lưu trữ, đăng nhập Google, đường gửi email, tài khoản gửi, hạn mức email; từ 8.1.9 còn: ảnh QR `BANK_QR_IMAGE`, key trùng ở EMAIL_TEMPLATES và CONTENT, khoá CONFIG có hai dòng chỉ khác dấu cách hoặc ký tự vô hình. Mỗi lần chạy menu 2 còn làm mới ảnh QR cho khách (B11). Mỗi dòng ghi ĐẠT, LỖI (phải sửa) hoặc LƯU Ý (nhắc việc) | Sau mỗi lần cập nhật; khi nghi có lỗi |
| **3. Tạo lại trigger tự động** | Xoá trigger cũ của hệ thống và tạo lại đúng **8** | Khi menu 2 báo thiếu trigger; sau khi cập nhật từ bản trước 8.1.1. Chủ file |
| **Xem link trang web** | Link `/exec` và link trang chủ, đăng nhập, học viên, tutor, kèm 4 link rút gọn (B11). Admin vào bằng link đăng nhập | Gửi link cho người mới |

### C2. Người dùng

| Mục | Làm gì | Ghi chú |
|---|---|---|
| Tạm khoá học viên (dòng đang chọn ở USERS) | status SUSPENDED. Học viên vẫn xem lịch, không đặt được buổi mới. Gói theo ngày ngừng tính ngày từ hôm nay | Nợ phí, vi phạm |
| Mở khoá học viên | status ACTIVE, cộng số ngày đã khoá vào hạn gói | |
| Gửi link đăng nhập (các dòng đang chọn ở USERS) | Gửi link cho nhiều người một lúc, không bị giới hạn 1 lần mỗi giờ. Mỗi người 1 email. Bỏ qua dòng ADMIN và dòng DISABLED (hộp thoại liệt kê dòng bỏ qua) | Người mới, người báo mất link |
| Thêm tutor / Thêm admin | Tutor: tên, email, số. Admin: tên, email | |
| Khoá tutor (xem trước, hỏi lại 2 lần) | Chọn dòng tutor ở USERS. Xem trước từng buổi sắp tới: đổi được sang tutor khác hay phải huỷ. Đồng ý 2 lần thì: tutor DISABLED, buổi sắp tới đổi tutor (không ai rảnh thì huỷ kiểu tutor huỷ, học viên không bị trừ và được bù), giờ rảnh từ hôm nay huỷ, tutor bị thoát mọi thiết bị. Học viên nhận email đổi tutor hoặc huỷ (mỗi buổi 1 email) | Tutor nghỉ hẳn |
| Mở khoá tutor | status ACTIVE. Giờ rảnh đã huỷ không tự mở lại: tutor mở lại trên trang, admin gửi link đăng nhập | |
| Admin xóa users | Xoá hẳn các user đang chọn ở USERS và mọi dữ liệu của họ; xem trước, xác nhận 2 lần (Phần R2) | Chỉ cho tài khoản thử hoặc dữ liệu cần xoá thật |

### C3. Gói học, Báo cáo

| Mục | Làm gì |
|---|---|
| Gói học → Thêm gói | Hộp thoại hỏi mã, tên, kiểu, số ngày hoặc số buổi, giá. Kiểm như menu 2 trước khi ghi (K3) |
| Báo cáo → Làm mới báo cáo tháng này / Báo cáo tháng trước | Ghi tab REPORT_MONTH (số buổi, lương từng tutor, buổi đặc biệt, doanh thu, số email) (Phần P) |
| Báo cáo → Xuất dữ liệu thô tháng này / tháng trước | Tạo file Sheets riêng trong thư mục Export (Phần P3) |

### C4. Email

| Mục | Làm gì | Khi nào |
|---|---|---|
| Cập nhật nội dung web và email | Xoá bộ đệm chữ, kiểm lỗi chữ web, mẫu email, chiến dịch marketing đang chờ gửi (Phần D, F, G) | Sau mỗi lần sửa chữ |
| **Làm mới ảnh QR chuyển khoản** (sau khi thay file ảnh) | Làm khách thấy ảnh QR hiện tại của link ngay, bỏ bản web đang nhớ (tới 30 phút). Đọc thử ảnh một lần và báo ảnh có dùng được không. Ghi nhật ký `BANK_QR_REFRESH` | Sau khi thay NỘI DUNG file ảnh mà giữ nguyên link |
| Gửi thử một mẫu email cho tôi | Nhập key mẫu (ví dụ `WELCOME`); thư với dữ liệu minh hoạ tới chính người bấm | Sau khi sửa mẫu |
| **Kiểm tra gửi email** | Nhập một địa chỉ (trống = tài khoản gửi), gửi thư nhỏ có mã `MT...`. Hộp thoại báo tài khoản gửi, đường gửi (GMAILAPP hoặc MAILAPP), hạn mức trước và sau, 4 bước tìm thư bị mất. Lần đầu sau khi dán `appsscript.json` mới: Google hỏi cấp quyền, bấm cho phép | Ai đó báo không nhận được email (L3); sau mỗi lần dán `appsscript.json` |
| Email marketing: gửi thử một chiến dịch cho tôi | Gửi bản thử của chiến dịch tới chính người bấm | Phần G |
| Email marketing: gửi chiến dịch | Hiện số người nhận, hạn mức; bấm Có mới gửi | Phần G |

### C5. Cập nhật phiên bản

| Mục | Làm gì |
|---|---|
| Bảo trì: chỉ xem | `MAINTENANCE_MODE = READONLY` |
| Bảo trì: đóng cổng học viên và tutor | `MAINTENANCE_MODE = CLOSED` |
| Bảo trì: tắt | Về bình thường |
| Phát hành: sao lưu ngay | Bản sao file dữ liệu vào thư mục Releases (không bao giờ tự xoá) |
| Phát hành: xem thay đổi của bản này (8.1.9) | Hiện ghi chú thay đổi của bản đang cài (người dùng thấy gì, ô CONFIG, chữ web, mẫu email, dữ liệu, việc admin cần làm). Chỉ đọc. Tóm tắt đầy đủ sau mỗi lần nâng cấp nằm ở hộp thoại menu 1, tab `RELEASE_LOG` và email "Tóm tắt cập nhật" |
| Các bước chuyển dữ liệu theo phiên bản (chỉ đọc) | Danh sách bước chuyển dữ liệu của từng phiên bản, ĐÃ CHẠY hay CHƯA. Sau menu 1 mọi bước phải ĐÃ CHẠY |
| Bù buổi 8.1.0: xem trước gói sẽ đổi ngày (chỉ đọc) | Liệt kê gói sẽ đổi hạn khi chạy bước bù buổi. Chỉ có ích trước lần chạy menu 1 đầu tiên của bản 8.1.0 trở lên |

### C6. Chuyển hệ thống (dùng ở go live chunk 6 hoặc khi đổi tài khoản)

> **Từ 8.2.7** chuyển hệ thống giữ ngày cộng tay và ngày bù (BL230: chuyển hệ thống làm mất ngày cộng tay). Dán 8.2.7 vào **cả hệ thống cũ** trước khi chạy Chuẩn bị chuyển.

Không chạy Bước 1 trên hệ thống đang dùng nếu chưa có kế hoạch: Bước 1 đóng cổng, gỡ sự kiện Calendar và xoá trigger của hệ thống đó.

| Mục | Chạy ở | Làm gì |
|---|---|---|
| Bước 1: Chuẩn bị chuyển | Hệ thống CŨ | Đóng cổng (CLOSED), ghi `MOVED_TO_URL`, gỡ sự kiện các buổi sắp tới, xoá trigger, ghi META |
| Bước 2: Chạy thử chép dữ liệu | Hệ thống MỚI | Đọc file cũ, báo số dòng mỗi tab, dòng trùng mã, trùng email. Không ghi gì |
| Bước 3: Chép dữ liệu thật | Hệ thống MỚI | Chép theo mã, ghép cột theo tên. Có trùng thì dừng trước khi ghi. Chạy lại không nhân đôi |
| Bước 4: tạo lại sự kiện các buổi sắp tới | Hệ thống MỚI | Tạo sự kiện Calendar và gửi lời mời mới |
| Chỉ gỡ sự kiện các buổi sắp tới | Hệ thống CŨ | Dùng riêng khi đổi tài khoản lịch |

**Từ 8.2.7:** dán bản mới nhất vào **cả hệ thống cũ** trước khi chạy Bước 1, để ngày cộng tay và dấu ngày bù đi theo. Bước 1 ghi thêm dữ liệu này vào tab META. Hệ thống cũ đã chuẩn bị bằng bản cũ hơn thì Bước 2 (chạy thử) có dòng "CHÚ Ý": dán bản mới vào hệ thống cũ, chạy lại Bước 1 TRƯỚC Bước 3. Đã chạy Bước 3 rồi mới thấy dòng này thì muộn: chuẩn bị lại không chép thêm được, khi đổi kết quả các buổi có ngày bù thì kiểm hạn gói bằng tay.

Chi tiết từng bước nằm trong hướng dẫn go live của chunk 6.

### C7. Lưu trữ

| Mục | Làm gì |
|---|---|
| Lưu trữ: xem tình trạng | Số dòng mỗi tab sẽ chuyển, lần chạy gần nhất, lô dở |
| Lưu trữ: mở file | Link file lưu trữ từng năm |
| Lưu trữ: chạy ngay | Chạy không chờ giờ (chủ file) |

### C8. Công cụ kỹ thuật

| Mục | Làm gì | Ghi chú |
|---|---|---|
| Sao lưu ngay | Một bản sao file dữ liệu vào thư mục Backup (bị dọn theo `BACKUP_KEEP`) | |
| Calendar: tạo sự kiện đang chờ ngay | Chạy hàng đợi Calendar ngay, bỏ qua giờ yên tĩnh | Cần link Meet gấp |
| Đo tốc độ (chỉ đọc) | Đo thời gian từng phần việc trên dữ liệu thật, kèm hạn mức email và đường gửi | Giờ vắng |
| Đăng nhập Google: tạo khoá bí mật (chủ file) | Tạo khoá cho dự án phụ (Phần M). Tạo lại làm khoá cũ hết hiệu lực | 1 lần |
| Tắt hết trigger tự động | Xoá 8 trigger của hệ thống (trigger khác do người dùng tự tạo giữ nguyên). Dùng cho STAGING khi PRODUCTION đã chạy chính thức | Hỏi lại trước khi chạy |
| Xoá dữ liệu test (2 bước xác nhận) | Mức 1 xoá **MỌI** học viên (thật lẫn giả), mọi buổi, giờ rảnh (cả của tutor thật), gói, đăng ký, thanh toán, phiên đăng nhập, nhật ký, MAIL_LOG (cả sổ chống gửi trùng marketing), thông báo; chỉ giữ tutor, admin và các tab cài đặt (CONFIG, PACKAGES, NOTIFY_RULES, CONTENT, EMAIL_TEMPLATES). Sao lưu trước khi xoá. Mức 2 xoá thêm mọi tutor | Chỉ khi `ALLOW_DATA_RESET = TRUE`; PRODUCTION bị khoá. Không chạy trên STAGING đang giữ dữ liệu cần dùng |

### C9. Test (chỉ hiện trên STAGING)

| Mục | Làm gì |
|---|---|
| Bật, tắt giả lập thời gian | Hệ thống coi "bây giờ" là giờ đã nhập. Tắt ngay khi thử xong |
| Chạy reminderJob, hourlyJob, calendarJob, dailyJob | Chạy một việc tự động ngay, không chờ trigger |
| Thử tải: tạo dữ liệu giả / bật 2 giờ / tắt / kiểm kết quả | `HUONG_DAN_THU_TAI.md` |

### C10. 8 trigger tự động (menu 3 tạo, menu 2 kiểm)

| Việc | Nhịp | Làm gì |
|---|---|---|
| calendarJob | 5 phút | Tạo sự kiện Calendar đang chờ |
| reminderJob | 15 phút | Email nhắc trước giờ học |
| hourlyJob | 1 giờ | Đối soát dữ liệu, báo đỏ kết quả buổi, nhắc tutor, hạn mở lịch, tự lành gói, ghi bù nhật ký, lưu trữ (từ `ARCHIVE_HOUR`), email tổng hợp (từ `DIGEST_HOUR`) |
| dailyJob | 06:00 mỗi ngày | Đổi trạng thái gói (hết hạn, tự kích hoạt gói chưa dùng, gói nối tiếp chạy); email gói sắp hết hạn. Học viên đang tạm khoá: gói không đổi |
| nightlyBackup | 02:00 mỗi ngày | Bản sao file dữ liệu vào thư mục Backup |
| weeklyExport | Thứ Hai 03:00 | CSV vào thư mục Export |
| onEditInstallable | Khi sửa ô | Xử lý dropdown, ghi nhật ký sửa tay, trả lại ô hệ thống |
| onChangeInstallable | Khi đổi cấu trúc | Ghi nhật ký chèn, xoá dòng, cột, tab; báo khi tab hệ thống bị xoá |

## Phần D. Chữ trên trang web (tab CONTENT), hai thứ tiếng

Mọi chữ học viên, tutor, khách và admin thấy trên trang web nằm ở tab CONTENT, mỗi dòng một chữ, có cả tiếng Việt và tiếng Anh. Sửa ô là đổi chữ trên web, không cần coder, không cần triển khai lại.

### D1. Các cột

| Cột | Ai ghi | Nghĩa |
|---|---|---|
| `key` | Hệ thống | Mã của chữ, ví dụ `s.tab_book`. **Không sửa, không xoá** |
| `page` | Hệ thống | Chữ nằm ở trang nào: Chung (mọi trang), Trang chủ, Trang đăng nhập, Cổng học viên, Cổng học viên: nhãn trạng thái buổi, Cổng tutor, Câu báo lỗi (mọi trang), Trang quản trị và các nhóm con của nó (ô số liệu, mức thông báo, tên sự kiện thông báo, tên hành động trong nhật ký, nhãn trạng thái buổi, trạng thái gói, trạng thái tài khoản, câu báo lỗi khi đặt thay, vai trò, ngôn ngữ của người dùng) |
| `position` | Hệ thống | Chỗ nào trên trang, ví dụ "Tab thứ nhất (thanh dưới trên điện thoại, cột trái trên máy tính)" |
| `shown_when` | Hệ thống | Hiện khi nào, ví dụ "Gói theo ngày", "Bấm Huỷ buổi" |
| `vi` | **Admin sửa** | Chữ tiếng Việt đang dùng |
| `en` | **Admin sửa** | Chữ tiếng Anh đang dùng |
| `default_vi`, `default_en` | Hệ thống | Chữ gốc, để đối chiếu hoặc chép lại khi sửa hỏng |
| `note` | Admin | Ghi chú tuỳ ý, hệ thống không đọc |

Năm cột của hệ thống (`page`, `position`, `shown_when`, `default_vi`, `default_en`) được ghi lại mỗi lần chạy menu 1. Sửa tay các cột này không có tác dụng.

### D2. Tìm chữ cần sửa

* Theo trang: bật bộ lọc (**Dữ liệu → Tạo bộ lọc**), lọc cột `page`.
* Theo chữ đang thấy trên web: **Ctrl+F** (Mac: Cmd+F) trong Sheets, gõ vài chữ đang thấy.
* Tiền tố của key: `a.` chung, `h.` trang chủ, `l.` đăng nhập, `s.` cổng học viên, `st.` nhãn trạng thái buổi, `t.` cổng tutor, `r.` câu báo lỗi, `ad.` trang quản trị.
* Trong trang quản trị: `ad.kpi.` ô số liệu, `ad.lv.` mức thông báo (Khẩn, Cần xử lý, Thông tin), `ad.ev.` tên sự kiện dưới mỗi thông báo (ví dụ `ad.ev.STUDENT_CANCELLED`), `ad.act.` tên hành động trong nhật ký (ví dụ `ad.act.BOOKED`), `ad.st.` nhãn trạng thái buổi cho admin, `ad.pkg.` trạng thái gói, `ad.us.` trạng thái tài khoản, `ad.r.` câu báo khi đặt thay không được.
* Hai dòng `ad.act.PACKAGE_` và `ad.act.MAINTENANCE_` là khuôn chung: `{x}` được thay bằng trạng thái gói mới hoặc chế độ bảo trì.

### D3. Cú pháp trong ô

| Viết | Nghĩa |
|---|---|
| Ô để trống | Dùng chữ gốc (cột `default_vi` hoặc `default_en`) |
| `-` (chỉ một dấu gạch) | Cố ý ẩn chữ đó |
| `{n}`, `{date}`, `{slot}`... | Chỗ hệ thống chèn số, ngày, giờ. **Giữ nguyên** khi sửa chữ quanh nó; cột `position` ghi nghĩa của từng `{...}` |
| `<b>...</b>`, `<br>` | Chữ đậm, xuống dòng (chỉ dùng ở chữ đã có sẵn thẻ này) |
| Danh sách cách nhau dấu `\|` | Ví dụ `h.levels` (trình độ), `t.legend` (chú thích màu), `a.dow` (tên 7 thứ, bắt đầu từ Chủ nhật). Hai cột `vi` và `en` phải cùng số mục, cùng thứ tự |

Trình độ (`h.levels`): người dùng thấy theo ngôn ngữ đang chọn, nhưng Sheets luôn lưu bản tiếng Việt cùng vị trí, để cột trình độ trong REGISTRATIONS và USERS chỉ có một thứ tiếng.

### D4. Sửa và kiểm

1. Sửa ô `vi` hoặc `en`.
2. Menu **Cập nhật nội dung web và email**. Hộp thoại báo "Không thấy lỗi" hoặc liệt kê việc cần xem lại:
   * chữ đã sửa làm mất hoặc thêm `{...}` so với chữ gốc (trang sẽ thiếu số hoặc hiện nguyên `{...}`);
   * danh sách `|` sai số mục (`a.dow`, `a.dow_short` cần đúng 7; `t.legend` đúng 5; `h.levels` hai thứ tiếng cùng số mục);
   * key lạ không được trang dùng (thường do gõ nhầm key);
   * chiến dịch marketing đang READY có lỗi (Phần G).
3. Tải lại trang web. Sửa tay tab CONTENT thì chữ mới có hiệu lực ngay; sửa bằng cách khác (công thức, công cụ ngoài) thì sau tối đa 30 phút.

### D5. Chữ không nằm trong CONTENT

| Chữ | Sửa ở đâu |
|---|---|
| Tên gói, giá | Tab PACKAGES: cột `name` (tiếng Việt), `name_en` (tiếng Anh), `price_vnd`. Trang và email hiện tên theo ngôn ngữ người xem chọn; `name_en` trống thì hiện tên tiếng Việt. Menu 1 tự điền `name_en` cho gói mặc định chưa đổi tên; gói admin đã đổi tên hoặc gói mới thì admin tự điền |
| Thông tin chuyển khoản, link Zalo, website, chính sách | CONFIG (B11) |
| Mọi email hệ thống | Tab EMAIL_TEMPLATES (Phần F) |
| Email marketing | Tab MARKETING_EMAILS (Phần G) |
| Nội dung từng thông báo cho admin | Hệ thống tự viết cả hai thứ tiếng lúc thông báo xảy ra (tab NOTIFICATIONS, cột `message` và `message_en`). Thông báo cũ hơn bản 8.0.10 chỉ có tiếng Việt |
| Chi tiết từng dòng nhật ký | Ghi nguyên văn dữ liệu lúc xảy ra (mã, email, số), không dịch; tên hành động thì song ngữ (`ad.act.`) |
| Menu thaiput và hộp thoại trong Sheets | Chỉ tiếng Việt (công cụ nội bộ của admin) |

### D6. Cập nhật từ bản trước 8.0.9

Tab CONTENT bản cũ có một cột `value`. Lần đầu chạy menu 1 của bản 8.0.9: tab cũ được đổi tên thành `CONTENT_CU_808` và ẩn đi (không xoá); tab CONTENT mới được tạo; chữ khác chữ gốc ở tab cũ được chép sang đúng cột (chữ của cổng tutor sang cột `en`, chữ trước đây ghi riêng bản tiếng Anh sang cột `en` của dòng tương ứng). Hộp thoại liệt kê các key đã chép và key cũ bị bỏ qua; cột `note` của các dòng đã chép ghi "Chép từ bản 8.0.8 ..., xem lại".

Vì sao nên xem lại: bản cũ không tự cập nhật ô `value` khi chữ gốc trong code đổi, nên một số dòng admin chưa từng sửa vẫn mang chữ gốc cũ và cũng được chép. Lọc cột `note` có chữ "Chép từ bản 8.0.8", so cột `vi`, `en` với `default_vi`, `default_en`: dòng nào admin không cố ý sửa thì xoá trống ô (về chữ gốc mới), rồi xoá ghi chú.

Menu 1 bị ngắt giữa chừng (khoá bận, quá 6 phút): chạy lại menu 1, bước chép tự làm tiếp. Xem tab cũ: chuột phải vào thanh tab → **Hiện trang tính ẩn**.

### D7. Dòng lưu ý chuyển khoản (`h.bank_note`) và chữ ảnh QR (`h.bank_qr_alt`)

Dòng lưu ý dưới thông tin ngân hàng là ghi chú nhỏ dễ thấy, chữ thường, không đậm, ở cả hai ngôn ngữ. Chữ mặc định từ 8.2.5: "Nội dung chuyển khoản: ghi số điện thoại hoặc số WhatsApp của bạn." và "Transfer reference: enter your phone or WhatsApp number." Riêng lần nâng lên 8.2.5, menu 1 thay ô này kể cả khi anh đã sửa (chữ cũ lưu ở ACTIVITY_LOG); sau đó anh sửa lại thì được giữ. Key `h.bank_qr_alt` là chữ thay thế (alt) của ảnh QR. Cùng một khung dùng cho trang đăng ký và trang gia hạn của học viên.

## Phần E. Ngôn ngữ của từng người dùng

* Mọi trang có nút **VI | EN** ở góc trên, kể cả trang quản trị. Bấm là đổi ngay toàn bộ chữ; tab đang xem, giờ đang chọn, chữ đang nhập trong form, trang con đang mở (trang một học viên, đặt thay, nhật ký đang tìm) giữ nguyên, không tải lại từ máy chủ.
* **Lần đầu đăng nhập (bằng link email hoặc bằng nút đăng nhập Google)**, người chưa chọn ngôn ngữ thấy hộp **Chọn ngôn ngữ · Choose your language**. Nút chính đề xuất: học viên và admin Tiếng Việt, tutor English. Đóng hộp mà không chọn thì dùng đề xuất đó.
* Lựa chọn được lưu ở cột `lang` của USERS (`vi` hoặc `en`) và trên máy đang dùng. Mở trên thiết bị khác vẫn đúng ngôn ngữ đã chọn.
* Admin đổi giúp: sửa ô `lang` (chọn `vi` hoặc `en`). Xoá trống ô: lần đăng nhập kế tiếp người đó được hỏi lại.
* Thứ tiếng theo người nhận: thư cho admin **chỉ tiếng Việt**, thư cho tutor **chỉ tiếng Anh** (không phụ thuộc cột `lang`), thư cho học viên đủ hai thứ tiếng với thứ tiếng đã chọn ở trên. Tiêu đề mọi thư tối đa 200 ký tự, dài hơn tự cắt. Email marketing: tutor chỉ nhận tiếng Anh khi có `body_en`.
* Câu báo lỗi (đặt không được, hết hạn huỷ...) hiện theo ngôn ngữ đang chọn; sửa chữ ở các dòng `r.` của CONTENT.
* Khách chưa đăng nhập: mặc định tiếng Việt; máy cài tiếng Thái thì mặc định tiếng Anh.
* Đang bảo trì chỉ xem: nút VI | EN vẫn đổi chữ trên máy, chỉ không lưu lên USERS.
* Trong lúc đang đặt, huỷ, lưu hoặc gửi form (vài giây), nút VI | EN tạm không đổi và báo "Đang gửi, đổi ngôn ngữ sau khi xong nhé", để không gửi trùng.
* Trình độ học viên (`h.levels`) hiện cho tutor theo ngôn ngữ của tutor.

## Phần F. Email hệ thống (tab EMAIL_TEMPLATES)

Mỗi dòng là một loại email hệ thống tự gửi (link đăng nhập, chào mừng, xác nhận đặt, huỷ, nhắc buổi, sắp hết hạn, thông báo cho admin, tóm tắt cập nhật...). Mỗi email có nửa tiếng Việt và nửa tiếng Anh.

**Mẫu mới ở 8.1.10:** `TUTOR_SLOTS_CHANGED` (gửi tutor khi admin mở, đóng giờ; biến `name`, `opened_count`, `opened_html`, `closed_count`, `closed_html`, `portal_url`). Mẫu `TUTOR_REMIND` đổi câu nói về sau hạn; ô admin đã sửa được giữ.

**Mỗi key đúng một dòng (từ 8.1.9).** Trả lời câu "dòng nào được dùng": sau 8.1.9 mỗi `key` chỉ có đúng MỘT dòng, và dòng đó chính là thư được gửi. Ô để trống = dùng chữ mặc định trong code; ô chỉ ghi `-` = cố ý để trống. Nếu tab từng có 2 dòng cùng key, menu 1 gộp thành một dòng ở vị trí đầu: chữ anh đã sửa thắng chữ mặc định hoặc ô trống; hai dòng cùng có chữ anh khác nhau thì dòng CUỐI thắng (dòng thư thật sự dùng trước đây). Ô `active` cũng theo dòng CUỐI (đúng như hệ thống đang gửi); nếu các dòng nói khác nhau về `active`, hộp thoại có dòng **"CHÚ Ý QUAN TRỌNG: mẫu email ... có nhiều dòng nói KHÁC NHAU về ô active"**: đọc, kiểm lại ô `active` của mẫu đó. Chữ anh bị bỏ được lưu ĐỦ (không cắt) ở tab ACTIVITY_LOG, hành động `TEMPLATE_DEDUPE_TEXT`, ghi xuống Sheets trước khi dòng nào bị ghi đè; hộp thoại menu 1 chỉ hiện 300 ký tự đầu và ghi chỗ lấy bản đủ. Nguyên nhân sinh dòng trùng (key có khoảng trắng thừa làm menu 1 thêm dòng nữa) đã sửa; nguồn gốc các cặp trùng trên file thật mới giải thích được một phần. Thấy key lại hiện 2 dòng: menu 2 và menu **Cập nhật nội dung web và email** báo, chạy menu 1 để gộp. Tab CONTENT theo cùng luật. Key có ký tự vô hình (dán từ web) ở hai tab này chỉ được cắt khoảng trắng hai đầu, chưa chuẩn hoá hơn (BL172). Email mới `ADMIN_RELEASE_NOTES` (tóm tắt cập nhật cho admin) nằm ở đây, sửa được như mọi mẫu khác.

**Hai dòng cảnh báo khác về gộp key:** "CẢNH BÁO: KHÔNG gộp key trùng ..." nghĩa là sao lưu trước cập nhật hỏng nên menu 1 để nguyên các dòng trùng (vì gộp sẽ bỏ chữ anh): chạy **Cập nhật phiên bản → Phát hành: sao lưu ngay**, thành công rồi chạy lại menu 1. "CẢNH BÁO: gộp dở ..." nghĩa là lượt gộp bị ngắt giữa chừng (khoá bận, hết giờ): dòng đầu có thể đã bị ghi đè, chữ bị bỏ đã nằm ở ACTIVITY_LOG; chạy lại menu 1 để gộp nốt.

**Lấy lại chữ bị bỏ khi gộp, từng bước (không cần biết code):**

1. Trong hộp thoại menu 1 (hoặc tab `RELEASE_LOG`) tìm dòng "Gộp dòng trùng ...: key X ... BỎ bản ở hàng N ...". Cuối dòng có chữ "[chữ đầy đủ đã lưu ở tab ACTIVITY_LOG: hành động TEMPLATE_DEDUPE_TEXT, run ..., entity ..., entity_id ...]". Ghi lại 3 thứ: mã `run`, tên tab (`entity`), key (`entity_id`), và số hàng N của bản bị bỏ.
2. Mở tab **ACTIVITY_LOG**. Bật bộ lọc (Dữ liệu → Tạo bộ lọc). Lọc cột `action` = `TEMPLATE_DEDUPE_TEXT`; rồi cột `entity` = tên tab; rồi cột `entity_id` = key.
3. Mỗi bản chữ bị bỏ nằm ở MỘT hoặc NHIỀU dòng (chữ dài chia mảnh 19.000 ký tự). Cột `detail` là chữ dạng JSON, gồm: `run` (mã lượt), `col` (ô nào, ví dụ `body_en`), `row` (hàng cũ của bản bị bỏ), `kept_row` (hàng của bản được giữ), `part` (mảnh thứ mấy), `parts` (tổng số mảnh), `chars` (độ dài), `text` (chữ).
4. Chỉ giữ các dòng có cùng `run`, cùng `col` và cùng `row` (đúng bản anh cần). Sắp theo `part` từ 1 tới `parts`.
5. Chép phần chữ trong `text` của từng mảnh theo thứ tự và nối lại. Trong JSON, xuống dòng hiện là `\n` và dấu nháy kép hiện là `\"`; sửa lại cho đúng khi dán vào ô.
6. Dán vào ô tương ứng (cột `col`) của dòng `key` trong tab hiện còn đúng MỘT dòng. Sau đó chạy menu **Cập nhật nội dung web và email**, rồi **Gửi thử một mẫu email cho tôi** để xem.

Sau LOG_KEEP_DAYS ngày (mặc định 60) các dòng TEMPLATE_DEDUPE_TEXT, như mọi dòng ACTIVITY_LOG, được chuyển sang file lưu trữ theo năm "THAIPUT · Lưu trữ · <môi trường> · <năm>", tab ACTIVITY_LOG, không mất; khi đó làm các bước trên ở file lưu trữ đó. Bản sao ..._TRUOC_8.1.9_... trong thư mục Releases cũng giữ nguyên các dòng trước khi gộp.

Cách DỄ HƠN khi sao lưu trước cập nhật có sẵn: mở bản sao `THAIPUT_DB_..._TRUOC_8.1.9_...` trong thư mục `THAIPUT_V8_<môi trường>_Releases` (menu 1 tạo ngay trước khi đổi cấu trúc, không bao giờ tự xoá), mở đúng tab, vào hàng N đã ghi ở bước 1 và chép nguyên ô sang file đang chạy. Số hàng N là số hàng TRƯỚC khi gộp, nên chỉ đúng với bản sao này.

| Cột | Nghĩa |
|---|---|
| `key` | Mã mẫu, không sửa |
| `audience` | Ai nhận: STUDENT, TUTOR, ADMIN, ALL. Chỉ để ghi nhớ |
| `active` | FALSE = không gửi loại email này (ghi `MAIL_TEMPLATE_OFF` vào ACTIVITY_LOG) |
| `subject_vi`, `title_vi`, `body_vi` | Tiêu đề email, tiêu đề lớn trong thư, thân thư tiếng Việt |
| `subject_en`, `title_en`, `body_en` | Như trên, tiếng Anh |
| `variables` | Danh sách biến dùng được trong mẫu này |
| `note` | Ghi chú tuỳ ý |

Cú pháp trong ô:

| Viết | Nghĩa |
|---|---|
| Ô để trống | Dùng mẫu gốc |
| `-` | Cố ý để trống (ví dụ bỏ nửa tiếng Anh) |
| `{{name}}` | Chèn giá trị của biến (chỉ biến có trong cột `variables`) |
| `{{button:login_url\|Đăng nhập}}` | Nút bấm tới link trong biến đó |
| `**chữ**` | In đậm |
| Một dòng trống | Sang đoạn mới |

Sửa xong: menu **Cập nhật nội dung web và email** (báo biến sai, nút bị mất so với mẫu gốc), rồi menu **Gửi thử một mẫu email cho tôi** để xem thư thật. Dòng `MARKETING_FOOTER` là chân của mọi email marketing (Phần G), không gửi riêng.

## Phần G. Email marketing (tab MARKETING_EMAILS)

Email marketing là email admin chủ động gửi cho một nhóm người (ưu đãi, gia hạn sớm, tin mới, chúc Tết), khác email hệ thống tự gửi. Mỗi dòng của tab MARKETING_EMAILS là một chiến dịch.

### G1. Các cột

| Cột | Ai ghi | Nghĩa |
|---|---|---|
| `campaign_id` | Admin | Mã chiến dịch, viết liền không dấu, chữ, số, dấu gạch dưới, 2 đến 30 ký tự. Ví dụ `TET2027`, `GIAHAN_T11`. Không đổi mã sau khi đã gửi (mã mới = chiến dịch mới, gửi lại cho mọi người) |
| `status` | Admin chọn | `DRAFT`: đang viết, menu gửi thật từ chối. `READY`: cho phép gửi. `SENDING`: đã gửi một phần (hệ thống ghi). `SENT`: đã gửi xong (hệ thống ghi) |
| `audience` | Admin chọn | Nhóm nhận (G2) |
| `subject_vi`, `title_vi`, `body_vi` | Admin | Tiêu đề email, tiêu đề lớn trong thư, thân thư tiếng Việt |
| `subject_en`, `title_en`, `body_en` | Admin | Như trên, tiếng Anh. Bỏ trống cả ba ô một thứ tiếng = email chỉ có thứ tiếng kia |
| `sent_count` | Hệ thống | Tổng số người đã nhận chiến dịch này |
| `last_sent_at` | Hệ thống | Lần gửi gần nhất |
| `last_result` | Hệ thống | Kết quả lần gửi gần nhất, ví dụ "gửi 120, xong" hoặc "gửi 80, còn 40 người (dừng vì gần hết hạn mức email hôm nay; chạy lại ngày mai)" |
| `note` | Admin | Ghi chú tuỳ ý |

Menu 1 tạo sẵn một dòng ví dụ `VI_DU` (status DRAFT) để xem cách viết.

### G2. Nhóm nhận (cột audience)

| Giá trị | Ai nhận |
|---|---|
| `ALL_STUDENTS` | Mọi học viên đang hoạt động (USERS status ACTIVE) |
| `ACTIVE_STUDENTS` | Học viên còn gói: đang dùng, chưa kích hoạt, hoặc gói nối tiếp |
| `EXPIRED_STUDENTS` | Học viên đã hết mọi gói (gợi ý gia hạn) |
| `TUTORS` | Mọi tutor đang hoạt động |
| `ALL` | Mọi học viên và tutor đang hoạt động |

Không bao giờ nhận: người có ô `marketing_opt_out` trong USERS ghi `TRUE`; tài khoản tạm khoá hoặc đã tắt (status khác ACTIVE); admin; địa chỉ thử tải `@loadtest.invalid`.

### G3. Viết chữ

Cùng cú pháp với email hệ thống (Phần F). Biến dùng được:

| Biến | Giá trị |
|---|---|
| `{{name}}` | Tên người nhận (cột `name` của USERS) |
| `{{portal_url}}` | Link vào lịch của người đó (cổng học viên hoặc cổng tutor) |
| `{{renew_url}}` | Link thẳng tới form gia hạn của học viên (tutor: cổng tutor) |
| `{{home_url}}` | Trang chủ |
| `{{zalo_url}}` | Link Zalo admin |
| `{{site_url}}` | Website trường |

Ví dụ thân thư:

```
Chào {{name}},

Gia hạn trước ngày 30 tháng này để nhận thêm **3 ngày** học.

{{button:renew_url|Gia hạn ngay}}
```

Biến không có trong danh sách: hệ thống từ chối gửi và báo tên biến sai. Nút bấm chỉ dùng biến link (tên đuôi `_url`). Chân email (câu "Không muốn nhận email giới thiệu, ưu đãi nữa? Nhắn Zalo admin, thaiput sẽ ngừng gửi") tự thêm vào cuối mỗi thứ tiếng; sửa chữ đó ở dòng `MARKETING_FOOTER` của EMAIL_TEMPLATES (cột `body_vi`, `body_en`). Câu từ chối nhận luôn có: tắt mẫu đó hoặc để trống ô thì hệ thống dùng chữ gốc.

### G4. Gửi một chiến dịch, từng bước

1. Thêm một dòng mới (hoặc sửa dòng `VI_DU`): mã, `status = DRAFT`, nhóm nhận, chữ hai thứ tiếng.
2. Menu **Email marketing → Gửi thử một chiến dịch cho tôi**, gõ mã. Mở hộp thư: kiểm tiêu đề (bắt đầu `[THỬ · TEST]`), chữ, nút, chân email, cả hai thứ tiếng. Gửi thử không tính là đã gửi; gửi thử bao nhiêu lần cũng được, ở mọi status.
3. Sửa đến khi ưng. Đổi `status` thành `READY`.
4. Menu **Cập nhật nội dung web và email**: không có dòng báo lỗi của chiến dịch này.
5. Menu **Email marketing → Gửi chiến dịch**, gõ mã. Hộp thoại hiện: tổng số người trong nhóm, số đã nhận trước, số còn lại, hạn mức email còn hôm nay, số giữ lại cho email hệ thống, số sẽ gửi lượt này. Bấm **Có** để gửi, **Không** để thôi.
6. Xong: hộp thoại báo kết quả; cột `last_result`, `sent_count`, `status` được ghi. `SENT` là đã xong. `SENDING` là còn người chưa nhận: đọc `last_result` để biết vì sao dừng, rồi chạy lại menu ở bước 5 (hôm sau nếu dừng vì hạn mức).

Mỗi người chỉ nhận một lần cho mỗi mã chiến dịch: chạy lại menu chỉ gửi người chưa nhận. Trong lúc một lượt đang gửi, lượt thứ hai cho cùng mã (ví dụ co-founder kia cũng bấm) bị từ chối với câu "đang có một lượt khác gửi chiến dịch"; chờ hộp thoại kết quả của lượt đầu.

**Dừng giữa chừng:** đổi `status` thành `DRAFT`. Lượt đang chạy dừng ở lô kế tiếp (tối đa 10 email nữa), giữ `DRAFT`, `last_result` ghi "dừng vì status đổi thành DRAFT". Sửa xong đổi lại `READY` và chạy menu: chỉ gửi người chưa nhận. Có học viên mới sau khi chiến dịch đã `SENT` mà muốn gửi thêm cho học viên mới: đổi `status` về `READY`, chạy menu gửi; người đã nhận không nhận lại.

### G5. Hạn mức và giới hạn

* Mỗi email tính 1 vào hạn mức người nhận mỗi ngày của tài khoản chạy hệ thống: 1.500 với Workspace đã qua giai đoạn dùng thử; tài khoản Workspace dùng thử thực tế chỉ khoảng 100 (tự tăng khi tổ chức đã trả tổng cộng 100 USD và qua 60 ngày). Menu 2 cho biết con số đang có. Với hạn mức khoảng 100 và `MARKETING_QUOTA_RESERVE` mặc định 100, email marketing không gửi được (menu 2 báo trước); muốn gửi thì giảm ô này, nhưng nên chờ hạn mức tăng. Hệ thống dừng khi hạn mức còn lại chỉ còn `MARKETING_QUOTA_RESERVE` (mặc định 100), để email xác nhận, huỷ, link đăng nhập trong ngày vẫn gửi được.
* Một lượt gửi dừng khoảng 4,5 phút sau khi bấm menu, tính cả thời gian đọc hộp thoại (Google cho mỗi lượt chạy tối đa 6 phút); thường được vài trăm email. Chạy lại menu để gửi tiếp. Hạn mức được đọc lại sau mỗi 10 email.
* Hệ thống nhớ người đã nhận theo tab MAIL_LOG (dòng có `kind` là `MKT:<mã>`). Từ 8.1.3 các dòng này không bao giờ bị chuyển sang file lưu trữ, nên mỗi người chỉ nhận một lần mỗi mã, kể cả sau nhiều tháng. Không xoá tay các dòng này.
* Mất kết nối giữa chừng: tối đa 10 người của lô đang gửi có thể chưa được ghi nhận; lần chạy sau có thể gửi lại cho đúng những người đó.

### G6. Người xin ngừng nhận

Học viên hoặc tutor nhắn Zalo xin ngừng nhận: tab USERS, dòng của người đó, ô `marketing_opt_out` ghi `TRUE`. Có hiệu lực từ lần gửi kế tiếp. Email hệ thống (xác nhận, huỷ, nhắc buổi, link đăng nhập) vẫn gửi bình thường. Xoá chữ `TRUE` để nhận lại.

### G7. Nên và không nên

* Nên gửi thử tới chính tài khoản admin trước mỗi chiến dịch; nên gửi trong giờ hành chính.
* Không gửi quá dày (mỗi người nhiều email marketing một tuần dễ bị đánh dấu Spam, kéo theo cả email hệ thống vào Spam).
* Không dùng tab EMAIL_TEMPLATES cho email marketing; tab đó chỉ cho email hệ thống tự gửi.
* Không gửi chiến dịch lớn trên STAGING khi USERS có địa chỉ thật.


## Phần H. Việc hằng ngày, hằng tuần, hằng tháng

| Khi nào | Việc |
|---|---|
| Mỗi ngày | Trang quản trị: bấm ô Khẩn, Cần xử lý. Duyệt đăng ký ở REGISTRATIONS (cột `admin_action`). Quyết yêu cầu huỷ của tutor ở AVAILABILITY (cột `admin_decision`). Quyết buổi đang xem xét (dòng đỏ ở BOOKINGS) |
| Mỗi ngày, khoảng 12:00 và 21:00 | Đọc email tổng hợp, làm theo phần "Việc cần xử lý" (Phần O) |
| Thứ Sáu 15:00 | Hệ thống tự nhắc tutor chưa mở giờ tuần sau (`TUTOR_REMIND_AT`). Không cần làm gì |
| Thứ Bảy sau 15:00 | Thông báo `TUTOR_NO_AVAILABILITY` liệt kê tutor chưa mở giờ nào: nhắn Zalo tutor đó; cần thì mở giờ hộ (mục N2) |
| Mỗi tuần | Đọc dòng `MAIL_FAILED` trong thông báo; admin.google.com → Báo cáo → Tìm kiếm nhật ký email: xem thư Bounced (L3) |
| Cuối tháng | Menu **Báo cáo → Báo cáo tháng trước**, rồi làm payslip theo Phần P |
| Mỗi tháng | Menu **Lưu trữ → Lưu trữ: xem tình trạng**: không có lô dở, không có lỗi |
| Trước mỗi lần cập nhật code | `HUONG_DAN_PHAT_HANH.md` mục 2: Lưu → menu 1 → menu 3 (khi bản mới yêu cầu) → menu 2 → Triển khai phiên bản mới |

## Phần I. Trang quản trị trên web: tổng quan, thông báo, xử lý việc, báo cáo, nhật ký

Mở link trang web, đăng nhập bằng email admin. Lần đầu đăng nhập (bằng link hoặc bằng Google) được hỏi ngôn ngữ; đổi lại bằng nút **VI | EN** (đổi ngôn ngữ giữ nguyên tab, bộ lọc, chữ đang gõ). Sáu tab: **Tổng quan, Thông báo, Báo cáo, Tutor, Học viên, Nhật ký** (điện thoại: thanh ở đáy; máy tính: cột trái).

### I1. Tổng quan (trang đầu, từ 8.1.11)

**Khung lớn "Việc đang chờ":** nút **Xử lý việc đầu tiên** và các ô Đăng ký chờ duyệt, Tutor xin huỷ, Buổi đang xem xét, và Buổi cần xử lý khác (chỉ khi có). Ba số bên dưới: buổi hôm nay, thông báo khẩn chưa đọc, buổi hoàn thành trong tháng. Bấm số nào mở danh sách đó. Danh sách buổi hôm nay có nút Huỷ cho buổi chưa bắt đầu (trước hạn huỷ `CANCEL_CUTOFF_HOUR` hôm trước, hoặc buổi Chờ đổi tutor: không trừ lượt; từ mốc đó trở đi: Huỷ muộn, học viên bị trừ lượt).

**Việc đang chờ:** xếp theo độ gấp: **Quá hạn**, rồi **Trong 24 giờ**, rồi còn lại. Mỗi thẻ ghi người, giờ, mã, hạn chót và nút xử lý:

| Thẻ | Hạn chót ghi trên thẻ | Nút chính |
|---|---|---|
| Tutor xin huỷ | Giờ học trừ `TUTOR_CANCEL_DECIDE_BEFORE_HOURS` (quá giờ này job tự từ chối) | Quyết định |
| Buổi chưa có tutor (Chờ đổi tutor) | Giờ học | Đổi tutor |
| Buổi đang xem xét | Không có | Quyết định |
| Buổi kỹ thuật cũ chưa quyết | Hết `TECH_TASK_DAYS` (14) ngày sau buổi (sau đó tự ghi Vắng tutor) | Chọn kết quả |
| Buổi Không hoàn thành chưa xử lý | Không có | Xử lý |
| Đăng ký chờ duyệt | Không có (ghi chờ từ lúc nào) | Duyệt trong Sheets |

Thẻ cuối đếm thông báo Khẩn, Cần xử lý chưa đọc **khác, chưa nằm trong danh sách việc ở trên** (vì vậy có thể nhỏ hơn số ở hai ô trên đầu trang); bấm để xem. Danh sách hiện 6 việc đầu, bấm **Xem thêm**.

**Buổi hôm nay:** dòng thời gian: Sắp tới, Đang học, đã có kết quả, Chờ kết quả (việc của tutor, không có nút). Bấm một buổi mở chi tiết; muốn ghi kết quả thay tutor thì bấm **Xử lý buổi này** trong hộp đó.

**Buổi học theo ngày:** biểu đồ cột 7 ngày (3 ngày trước, hôm nay, 3 ngày sau) hoặc 14 ngày (10 ngày trước, hôm nay, 3 ngày sau), chia Đã xong, Đã đặt, Chưa có kết quả, Vắng và lỗi, Đã huỷ. Bấm một cột mở danh sách buổi ngày đó. **Xem dạng bảng** cho số của từng ngày.

**Tháng này:** buổi trong tháng, hoàn thành, đã đặt chưa học, buổi tính lương và số tiền, buổi bất thường, chưa có kết quả. **Mở báo cáo** sang tab Báo cáo.

### I2. Thông báo

* Tab này giữ **mọi thông báo còn trong hệ thống**, kể cả đã đọc (mặc định **Tất cả**). Dòng chưa đọc có vạch đen bên trái, chữ đậm và nút **✓**. Dòng quá `LOG_KEEP_DAYS` ngày đã đọc hoặc mức Thông tin nằm trong file lưu trữ (Phần B13).
* Lọc: Tất cả / Chưa đọc; mức; **loại, người, từ ngày, đến ngày** (điện thoại bấm "Lọc theo loại, người, ngày"); ô tìm theo tên (gõ không dấu cũng được), mã BK, chữ trong thông báo. Không có kết quả thì trang nói rõ đang lọc bằng gì, kèm nút **Bỏ lọc**.
* Mỗi lần hiện 50 dòng, bấm **Xem thêm** tới hết; dòng trên cùng ghi "Đang hiện n/tổng".
* Bấm một dòng: hộp chi tiết, thông báo thành đã đọc. Nút: **Xem buổi học**, **Xem học viên**, **Xem tutor**, **Quyết định** (yêu cầu xin huỷ), **Mở đúng dòng trong Sheets**.
* Đánh dấu đã đọc: nút **✓** (một dòng), **Đã đọc cả ngày** (đúng các dòng khớp bộ lọc đang xem của ngày đó), **Đã đọc hết** (mọi thông báo). Đã đọc không làm thông báo biến mất.
* Nội dung thông báo hiện theo ngôn ngữ đang chọn (thông báo trước bản 8.0.10 chỉ có tiếng Việt).

### I3. Nhật ký

* Ghi **mọi hoạt động**: đăng nhập, thoát, đặt, huỷ, mở và đóng giờ của tutor, báo kết quả buổi, đăng ký, duyệt, đặt thay, bấm **Đã đọc hết**, khoá và mở khoá tutor, thêm gói, chuyển hệ thống, email gửi lại bằng MailApp (`MAIL_FALLBACK`), mọi việc tự động của hệ thống (hàng đợi Calendar, nhắc, lưu trữ, sao lưu), mọi menu có thay đổi (menu 1, tạo trigger, cập nhật chữ, báo cáo, gửi thử email, email marketing, kiểm tra gửi email), **mọi lần sửa tay trong Sheets** (tab, ô, giá trị cũ và mới; dán hoặc xoá nhiều ô cùng lúc: ghi vùng ô và giá trị mới của tối đa 20 ô, vùng lớn hơn chỉ ghi vùng và số ô; Google không cho biết giá trị cũ thì ghi dấu `?`; riêng tab AUTH chỉ ghi ô nào bị sửa, không ghi giá trị), và **mọi lần đổi cấu trúc tab** (chèn hoặc xoá dòng, cột: ghi loại thay đổi và vùng đang chọn; thêm, xoá, đổi tên tab: ghi đúng tên tab bị thêm, xoá, tên cũ và tên mới). Xoá hoặc đổi tên một tab của hệ thống (BOOKINGS, USERS...) còn tạo thông báo **Khẩn** "Tab hệ thống bị xoá hoặc đổi tên" và email cho admin: khôi phục ngay bằng **Tệp → Nhật ký phiên bản** hoặc đổi lại đúng tên. Sửa tay ở chính các tab nhật ký (ACTIVITY_LOG, MAIL_LOG, METRICS) không ghi để tránh vòng lặp.
* Mỗi hoạt động một dòng xem trước: giờ, tên hành động, người làm (phần trước @ của email; "Hệ thống" khi tự chạy), tóm tắt tối đa khoảng 160 ký tự; gom theo ngày.
* Bấm một dòng: hộp đọc đủ (thời gian, người làm đầy đủ, mã hành động, đối tượng, toàn bộ chi tiết; dữ liệu dạng JSON được xếp dòng cho dễ đọc), nút **Xem buổi học** hoặc **Xem** người liên quan, **Mở đúng dòng trong Sheets**.
* Lọc **Tất cả / Người dùng / Hệ thống**, ô tìm (email, mã buổi, mã hành động, tên hành động đang hiện trên trang ở cả hai thứ tiếng kể cả "Gói chuyển sang ...", "Bảo trì: ...", "Hệ thống", "Admin (sửa trong Sheets)", chữ trong chi tiết). Mỗi lần hiện 150 dòng mới nhất, bấm **Xem thêm** để xem tiếp; dòng mới ghi trong lúc đang xem không làm trùng, mất hay lặp dòng. Nút **Tải lại** ở đầu nhật ký lấy dòng mới nhất và số mới trên các ô; bấm sang tab khác rồi quay lại cũng tự lấy mới.
* Chỉ hiện `LOG_KEEP_DAYS` ngày gần nhất (mặc định 60). Dòng cũ hơn được chuyển mỗi đêm (từ `ARCHIVE_HOUR`, 03:00) sang file lưu trữ theo năm, không xoá hẳn. Menu **Lưu trữ: chạy ngay** chuyển luôn. Muốn đọc dòng cũ: menu **Lưu trữ → Lưu trữ: mở file**, tab ACTIVITY_LOG.
* Không ghi: đổi ngôn ngữ, mở từng thông báo (bớt dòng thừa, từ 8.1.3).
* Nhật ký sửa tay ghi ngay sau mỗi lần sửa, không chặn việc gõ. Đúng lúc job đêm hoặc lưu trữ đang giữ khoá quá 10 giây thì dòng nhật ký vào hàng chờ, lần ghi kế tiếp hoặc job mỗi giờ ghi bù (giờ ghi vẫn là giờ sửa thật).

### I4. Xử lý việc ngay trên web (từ 8.1.11)

Bấm nút trên thẻ việc, nút **Xử lý** trên dòng buổi, hoặc **Xử lý buổi này** trong hộp chi tiết. Chọn việc, đọc **Hậu quả** (lương, lượt, ngày bù, ai nhận email), bấm **Xác nhận**. Trang làm đúng như khi chọn trong dropdown của Sheets (cùng ô, cùng email, cùng thông báo, nhật ký ghi email của bạn). Vẫn làm trong Sheets được như cũ.

| Buổi hoặc yêu cầu | Lựa chọn | Tương đương trong Sheets |
|---|---|---|
| Buổi đã bắt đầu, chưa có kết quả, hết hạn hoặc kỹ thuật cũ | Hoàn thành; Vắng học viên / Lỗi kỹ thuật học viên; Vắng tutor / Lỗi kỹ thuật tutor | `admin_action` |
| Buổi đã có kết quả | Ba kết quả trên; đổi sang kết quả khác thì hỏi xác nhận hai lần, chọn kết quả đang có (ghi **giữ nguyên**) khi còn chờ xem | `admin_action` |
| Buổi đang xem xét | Ba kết quả trên; chọn kết quả đang có là giữ nguyên và đóng xem xét. Hộp ghi học viên nói gì, tutor nói gì | `admin_action` |
| Buổi chưa bắt đầu | Đổi tutor: để hệ thống chọn, hoặc chọn trong danh sách tutor đang trống. Không còn ai trống thì buổi bị huỷ (hộp xác nhận nói rõ) | `admin_action` = Đổi tutor |
| Yêu cầu xin huỷ của tutor | Duyệt tự chọn tutor thay; Duyệt chỉ định tutor thay; Duyệt huỷ buổi; Từ chối (giờ chưa có học viên: huỷ giờ hoặc Từ chối) | `admin_decision` (mã tutor ở `admin_note`) |

Hộp xác nhận có ô **Ghi chú** (không bắt buộc): chữ gõ vào được nối vào cột `admin_note` và hiện ở báo cáo lương. Hệ thống **không ghi đè** chữ người đã viết ở `admin_note`: khi ghi kết quả, ô thành `Đã: ... ‖ Ghi chú: chữ của bạn` (làm trong Sheets cũng vậy: gõ ghi chú trước hay sau khi chọn đều được giữ; muốn bỏ ghi chú thì xoá tay). Đổi tutor mà không còn ai trống thì buổi bị huỷ và trang, ô ghi chú, thông báo nhỏ trong Sheets đều nói rõ.

Nếu dòng đã đổi từ lúc bạn mở hộp (bạn hay người khác vừa sửa trong Sheets), trang báo **Dòng này đã thay đổi**, không ghi gì và tải lại. Mất mạng giữa chừng: trang báo chưa chắc đã lưu và tải lại, xem rồi mới làm tiếp. Duyệt đăng ký, nhập tiền: vẫn làm trong Sheets.

### I5. Báo cáo (từ 8.1.11)

Chọn tháng. Trang tính ngay từ dữ liệu hiện tại: tổng buổi tính lương, tổng tiền, số buổi đặc biệt; biểu đồ buổi tính lương theo tutor; bấm một tutor để xem số từng loại và từng buổi đặc biệt (mã BK, lý do, có tính lương không, ai quyết, ghi chú). Cảnh báo vàng "Chưa nên chốt lương" khi còn buổi chưa có kết quả, đang xem xét hoặc chưa chọn lỗi. Nút xuất dữ liệu tháng ở trang này (Phần P3). Nút **Mở REPORT_MONTH** mở tab trong Sheets; tab chỉ làm mới khi bấm menu Báo cáo.

## Phần J. Luật thông báo cho admin (tab NOTIFY_RULES)

Mọi việc admin cần biết đều thành **một dòng ở tab NOTIFICATIONS** (cũng là danh sách Thông báo trên trang quản trị, Phần I2). Tab NOTIFY_RULES quyết định mỗi loại sự kiện có **mức** nào và gửi qua **kênh** nào. Đổi được không cần coder.

### J1. Mức và kênh

| Mức (`level`) | Trên trang quản trị | Dùng cho |
|---|---|---|
| `CRITICAL` | Khẩn (chấm đỏ, ô "Khẩn chưa đọc") | Hệ thống hỏng hoặc sắp hỏng, mất dữ liệu, học viên sắp không có link Meet |
| `WARNING` | Cần xử lý (ô "Cần xử lý") | Việc admin phải quyết hoặc làm tay |
| `INFO` | Thông tin | Để biết, không cần làm gì |

| Kênh (`channel`) | Làm gì |
|---|---|
| `EMAIL` | Ghi dòng NOTIFICATIONS **và** gửi email ngay tới `ADMIN_EMAIL` (chỉ địa chỉ này; tài khoản ADMIN khác trong USERS không nhận) |
| `DIGEST` | Ghi dòng, không email riêng. Từ 8.1.11 email tổng hợp trưa và tối gồm **mọi** kênh (Phần O), nên `DIGEST` và `LOG` chỉ còn khác tên |
| `LOG` | Chỉ ghi dòng, không email. Xem trên trang quản trị |

Mọi kênh đều ghi dòng NOTIFICATIONS và hiện trên trang quản trị. Kênh chỉ quyết định có email hay không.

### J2. Tab NOTIFY_RULES

| Cột | Ai ghi | Nghĩa |
|---|---|---|
| `event` | Hệ thống | Mã sự kiện. **Không sửa, không xoá** |
| `level` | Admin chọn | `CRITICAL`, `WARNING`, `INFO` (ô có danh sách chọn) |
| `channel` | Admin chọn | `EMAIL`, `DIGEST`, `LOG` |
| `note` | Hệ thống ghi lần đầu, admin sửa tuỳ ý | Mô tả sự kiện. Code không đọc |

Luật dùng:

1. Đổi `level` hoặc `channel` của một dòng: có hiệu lực với **thông báo mới** trong tối đa vài phút (bộ đệm mỗi lượt chạy). Thông báo đã ghi giữ mức và kênh lúc ghi.
2. Ô gõ sai hoặc để trống: dùng mặc định của sự kiện đó (bảng J4), không báo lỗi. Gõ đúng chữ in hoa như bảng J1.
3. Xoá một dòng: dùng mặc định; menu 1 thêm lại dòng đó với giá trị mặc định.
4. Menu 1 **chỉ thêm sự kiện còn thiếu**, không ghi đè dòng đã có. Bản mới đổi mặc định của một sự kiện cũ thì dòng đang có giữ nguyên giá trị cũ; muốn theo mặc định mới: xoá dòng rồi chạy menu 1.
5. Muốn tắt hẳn email của một loại: đặt `LOG`. Không có cách tắt việc ghi dòng NOTIFICATIONS (để luôn tra cứu được).
6. Cùng một lỗi hệ thống (`SYSTEM_ERROR`) chỉ email tối đa 1 lần mỗi giờ.
7. Email thông báo gửi lỗi (hết hạn mức, địa chỉ hỏng): dòng NOTIFICATIONS vẫn có, cột `emailed_at` trống, và có thêm thông báo `MAIL_FAILED`.

### J3. Cột của tab NOTIFICATIONS

| Cột | Nghĩa |
|---|---|
| `notif_id`, `time` | Mã và giờ thông báo |
| `level`, `event`, `channel` | Mức, sự kiện, kênh lúc ghi |
| `actor` | Ai gây ra (email, hoặc `SYSTEM`) |
| `student_id`, `tutor_id`, `entity`, `entity_id` | Học viên, tutor, loại đối tượng (BOOKING, USER, STUDENT_PACKAGE...) và mã của nó. Một thông báo gom nhiều đối tượng thì mã cách nhau dấu phẩy |
| `message`, `message_en` | Nội dung tiếng Việt, tiếng Anh |
| `link` | Mở đúng tab, đúng dòng trong Sheets |
| `emailed_at` | Giờ đã gửi email (kênh EMAIL) |
| `digest_at` | Giờ đã vào email tổng hợp (mọi kênh, từ 8.1.11). Trống = chưa gửi. Không sửa tay |
| `read` | Đã đọc trên trang quản trị |

Dòng cũ được chuyển sang file lưu trữ theo Phần B13; thông báo Khẩn và Cần xử lý chưa đọc không bị chuyển.

### J4. Danh sách sự kiện

Cột "Tên trên web" là chữ hiện dưới mỗi thông báo trên trang quản trị (sửa ở CONTENT, key `ad.ev.<mã>`).

**Hệ thống và dữ liệu**

| Mã | Tên trên web | Mức | Kênh | Khi nào | Admin làm gì |
|---|---|---|---|---|---|
| `SYSTEM_ERROR` | Lỗi hệ thống | Khẩn | EMAIL | Một việc tự động hoặc API gặp lỗi không lường trước | Chụp nội dung email gửi coder; chạy menu 2 |
| `DATA_INVARIANT` | Dữ liệu sai luật | Khẩn | EMAIL | Đối soát mỗi giờ thấy hai học viên cùng một tutor cùng giờ, hoặc học viên quá số buổi mỗi ngày | Mở dòng theo link, huỷ hoặc đổi tutor một buổi |
| `SHEET_REMOVED` | Tab hệ thống bị xoá hoặc đổi tên | Khẩn | EMAIL | Ai đó xoá hoặc đổi tên tab BOOKINGS, USERS... | Ngay: đổi lại đúng tên hoặc **Tệp → Nhật ký phiên bản** |
| `PURGE_CHECK` | Cần kiểm dòng trùng | Khẩn | EMAIL | Lần dọn hoặc lưu trữ bị cắt giữa chừng, sau đó tab bị sửa tay | Kiểm cuối tab có dòng trùng, xoá dòng trùng |
| `ARCHIVE_FAILED` | Lưu trữ dừng | Khẩn | EMAIL | Lưu trữ đọc lại file lưu trữ thấy thiếu dòng nên dừng (chưa bỏ dòng nào khỏi file chính) | Menu **Lưu trữ: xem tình trạng**; báo coder nếu lặp lại |
| `MAIL_BOUNCED` | Thư bị trả về | Cần xử lý | DIGEST | Mỗi ngày hệ thống tìm thư báo lỗi 3 ngày gần nhất; địa chỉ bị trả mà hệ thống đã gửi trong 7 ngày thì báo một lần (mục J8) | Sửa email trong USERS hoặc REGISTRATIONS rồi gửi lại |
| `MAIL_FAILED` | Email gửi lỗi | Cần xử lý | DIGEST | Một email không gửi được (hết hạn mức ngày, địa chỉ hỏng); từ 8.1.9 cũng dùng để báo email "Tóm tắt cập nhật" không giao được hoặc không rõ đã gửi chưa (L9) | Sửa email người nhận trong USERS; hết hạn mức thì chờ hôm sau |
| `TECH_MIGRATED` | Chuyển buổi kỹ thuật cũ | Cần xử lý | EMAIL | Một lần khi lên 8.1.0: buổi kỹ thuật cũ "Tính lương" thành Lỗi khách quan | Xem từng buổi, chọn lại lỗi đúng ở `admin_action` |

**Calendar và link Meet**

| Mã | Tên trên web | Mức | Kênh | Khi nào | Admin làm gì |
|---|---|---|---|---|---|
| `CALENDAR_FAILED` | Lỗi sự kiện Calendar | Khẩn | EMAIL | Một buổi không tạo hoặc sửa được sự kiện sau `CALENDAR_MAX_ATTEMPTS` lần | Gửi link Meet tay cho học viên và tutor |
| `CALENDAR_BATCH_FAILED` | Cả lô Calendar lỗi | Khẩn | EMAIL | Cả lô tạo sự kiện lỗi ngay lần đầu (dịch vụ Google, lịch bị xoá, hạn mức) | Menu 2; menu **Calendar: tạo sự kiện đang chờ ngay** sau khi sửa |
| `CALENDAR_LATE` | Buổi sắp học chưa có Calendar | Cần xử lý | EMAIL | Buổi sắp diễn ra mà chưa có sự kiện (gộp một email mỗi lần đối soát) | Menu **Calendar: tạo sự kiện đang chờ ngay** |
| `CALENDAR_NIGHTLY` | Tổng kết Calendar đêm qua | Thông tin | LOG | Chế độ NIGHTLY chạy xong, không có vấn đề | Không |
| `CALENDAR_NIGHTLY_PROBLEM` | Calendar đêm qua còn lỗi | Cần xử lý | EMAIL | Lô đêm còn lỗi hoặc còn buổi sắp tới chưa có sự kiện | Như `CALENDAR_LATE` |

**Đăng ký, đặt, huỷ**

| Mã | Tên trên web | Mức | Kênh | Khi nào | Admin làm gì |
|---|---|---|---|---|---|
| `NEW_REGISTRATION` | Đăng ký mới | Cần xử lý | EMAIL | Có đăng ký hoặc gia hạn mới (email có chi tiết, ảnh chuyển khoản) | Duyệt ở REGISTRATIONS, cột `admin_action` |
| `BOOKED` | Đặt buổi | Thông tin | LOG | Học viên đặt buổi | Không |
| `STUDENT_CANCELLED` | Học viên huỷ | Thông tin | EMAIL | Học viên tự huỷ trên web (đúng hạn) | Thường không; để biết lịch tutor trống |
| `ADMIN_CANCELLED` | Admin huỷ buổi | Thông tin | LOG | Admin huỷ trên trang quản trị | Không |

**Tutor và lịch dạy**

| Mã | Tên trên web | Mức | Kênh | Khi nào | Admin làm gì |
|---|---|---|---|---|---|
| `TUTOR_CANCEL_REQUEST` | Tutor xin huỷ | Cần xử lý | EMAIL | Tutor bỏ giờ sau hạn chốt hoặc giờ đã có học viên | Quyết ở AVAILABILITY cột `admin_decision` (mục N3), trước giờ học ít nhất `TUTOR_CANCEL_DECIDE_BEFORE_HOURS` (3) giờ |
| `TUTOR_CANCEL_AUTO_REJECTED` | Tự từ chối yêu cầu huỷ | Thông tin | DIGEST | Admin không quyết kịp nên yêu cầu tự bị từ chối, tutor vẫn phải dạy | Nhắn tutor nếu cần |
| `REASSIGNED` | Đổi tutor | Thông tin | DIGEST | Buổi chuyển sang tutor khác | Không |
| `TUTOR_NO_AVAILABILITY` | Tutor chưa mở lịch | Cần xử lý | EMAIL | Sau hạn `TUTOR_DEADLINE_AT` (15:00 thứ Bảy) mà tutor chưa mở giờ nào cho tuần sau | Nhắn Zalo tutor đó; cần thì mở giờ hộ (mục N2) |

**Kết quả buổi học**

| Mã | Tên trên web | Mức | Kênh | Khi nào | Admin làm gì |
|---|---|---|---|---|---|
| `RESULT_COMPLETED` | Buổi hoàn thành | Thông tin | DIGEST | Tutor chọn Hoàn thành | Không |
| `RESULT_STUDENT_ABSENT` | Học viên vắng | Thông tin (bản 8.2.0; menu 1 đổi dòng còn mặc định cũ) | DIGEST | Tutor chọn Vắng học viên / Lỗi kỹ thuật học viên (vẫn trừ buổi, tutor có lương) | Không. Hỏi học viên nếu vắng nhiều |
| `RESULT_TECH_ISSUE` | Báo lỗi kỹ thuật | Cần xử lý | EMAIL | Chỉ dữ liệu cũ (từ 8.2.2 không sinh mới) | Chọn một trong ba kết quả ở `admin_action`; quá `TECH_TASK_DAYS` ngày thì tự ghi Vắng tutor |
| `REASSIGN_STUCK` | Buổi kẹt chờ đổi tutor | Khẩn | EMAIL | (8.1.7) Buổi ở `PENDING_REASSIGN` quá `REASSIGN_STUCK_HOURS` (1) giờ: buổi CHƯA CÓ tutor dạy. Mỗi lượt một email liệt kê mọi buổi đang kẹt, không gửi trùng | Chưa tới giờ học: `admin_action` chọn **Đổi tutor** hoặc **Huỷ bởi admin**. Đã qua giờ học: chọn **Vắng tutor** |
| `ID_DUPLICATE` | Hai dòng trùng mã | Khẩn | EMAIL | Hai dòng trùng mã đã được tách, hoặc bản chép của một buổi đã bị huỷ (8.2.2) | Kiểm kết quả và lương của các dòng được nêu |
| `RESULT_OVERDUE` | Tutor chưa chọn kết quả | Thông tin | **LOG** | Buổi quá 24 giờ sau giờ kết thúc mà tutor chưa chọn kết quả. Chỉ để nhắc tutor: trang quản trị và email tổng hợp không hiện (8.2.4) | Không cần làm gì; hết hạn hệ thống tự chốt |
| `RESULT_AUTO_DONE` | Hết hạn chọn kết quả | Thông tin | DIGEST | Quá 72 giờ tutor chưa chọn: buổi tính là đã học, tutor không lương | Nếu tutor dạy thật, chọn **Hoàn thành** |
| `STUDENT_REPORT` | Học viên báo lỗi | Thông tin | DIGEST | Học viên báo vắng hoặc lỗi kỹ thuật mà chưa thành tranh chấp | Không |
| `STUDENT_APPEAL` | Học viên kháng cáo | Cần xử lý | EMAIL | Học viên kháng cáo kết quả tutor đã ghi (vắng học viên hoặc hoàn thành) | Quyết buổi đang xem xét |
| `DISPUTE_OPENED` | Buổi đang xem xét | Cần xử lý | EMAIL | Học viên và tutor nói khác nhau | Quyết buổi đang xem xét |
| `DISPUTE_CLOSED` | Đã quyết | Thông tin | LOG | Admin quyết buổi đang xem xét | Không |
| `RESULT_TUTOR_ABSENT` | Tutor ghi vắng tutor | Thông tin | DIGEST | Tutor chọn Vắng tutor / Lỗi kỹ thuật tutor | Không |
| `RESULT_NOT_COMPLETED` | Buổi Không hoàn thành | Cần xử lý | DIGEST | Chỉ còn cho dữ liệu cũ | Chọn kết quả ở `admin_action` |
| `AUTO_COMPLETED` | Tự chuyển Hoàn thành | Thông tin | DIGEST | Chỉ bản tới 8.1.0. Từ 8.1.1 không còn xảy ra; dòng giữ để đọc thông báo cũ | Không |

**Gói học và bù buổi**

| Mã | Tên trên web | Mức | Kênh | Khi nào | Admin làm gì |
|---|---|---|---|---|---|
| `COMP_EXTENDED` | Cộng ngày bù | Thông tin | DIGEST | Gói được cộng ngày vì buổi lỗi phía trường; học viên đã nhận email | Không |
| `COMP_ON_EXPIRED` | Bù cho gói đã hết hạn | Cần xử lý | EMAIL | Buổi được bù thuộc gói đã hết hạn quá `COMP_REOPEN_DAYS` (7) ngày, hoặc gói sau đã chạy, hoặc gói hết hạn trước khi chốt ngày bắt đầu (báo một lần cho mỗi buổi) | Cộng tay ở `comp_days_admin` của STUDENT_PACKAGES nếu đồng ý |
| `COMP_RETRACT_BLOCKED` | Chưa rút được ngày bù | Cần xử lý | EMAIL | Đổi lỗi sang học viên nhưng học viên đã đặt buổi trong những ngày bù | Huỷ các buổi đó, hoặc giữ ngày bằng `comp_days_admin` |
| `COMP_QUEUE_CONFLICT` | Gói nối đuôi lệch buổi | Cần xử lý | EMAIL | Gói nối đuôi dời ngày nhưng có buổi không chuyển sang gói trước được (gói trước hết lượt) | Xem buổi trong thông báo, huỷ hoặc cộng ngày |
| `TRIAL_LEFT_UNUSED` | Còn lượt mà hết ngày | Cần xử lý | EMAIL | Gói có số buổi (Trial, 10, 20 buổi) còn lượt nhưng không còn ngày đặt được | Cộng tay nếu muốn |
| `TRIAL_OVER_LIMIT` | Gói quá số lượt | Cần xử lý | EMAIL | Đổi kết quả hoặc lỗi của buổi làm gói có số buổi dùng quá số lượt | Quyết giữ hay huỷ buổi thừa; hệ thống không tự huỷ |
| `BOOKING_OUT_OF_RANGE` | Buổi nằm ngoài hạn gói | Cần xử lý | EMAIL | Ngày bắt đầu khoá sớm hơn làm buổi đã đặt rơi ra ngoài hạn gói | Huỷ buổi hoặc cộng ngày ở `comp_days_admin` |
| `PACKAGE_EDIT_DENIED` | Sửa ô gói bị trả lại | Cần xử lý | DIGEST | Có người sửa ô hệ thống của STUDENT_PACKAGES; đã trả lại giá trị cũ | Hỏi người sửa; sửa hạn qua `end_date` hoặc `comp_days_admin` |
| `PACKAGE_HEALED` | Tự sửa ngày gói | Cần xử lý | EMAIL | Đối soát mỗi giờ thấy ngày gói lệch luật (dán đè, sắp xếp) và đã ghi lại đúng | Kiểm dòng; tìm ai đã dán đè |
| `PACKAGE_ROW_MISSING` | Mất dòng gói | Khẩn | EMAIL | Buổi học trỏ tới gói không còn trong STUDENT_PACKAGES | Khôi phục dòng từ bản sao lưu đêm |
| `PACKAGE_PASTE_UNSAFE` | Dán đè ô gói không tự lành | Khẩn | EMAIL | Ô mã gói, học viên, ngày mua... bị dán đè, hệ thống không tự sửa được | Chép lại từ bản sao lưu đêm |
| `RELEASE_NOTES` | Tóm tắt cập nhật phiên bản | Thông tin | EMAIL | (8.1.9) Sau menu 1 khi phiên bản code đổi: một thông báo và một email "Tóm tắt cập nhật" mỗi lần đổi phiên bản; chi tiết ở tab `RELEASE_LOG`. Giao dở thì menu 1 lần sau hoặc job mỗi giờ làm nốt; mỗi bản tóm tắt chỉ gửi email một lần (trừ trường hợp hiếm bấm menu 1 hai lần thật sát nhau, BL174). Nếu email lỗi 5 lần, hoặc lượt gửi bị ngắt đúng lúc (trước hoặc ngay sau khi Google nhận thư), anh nhận thông báo `MAIL_FAILED` (thực thể `RELEASE`) chỉ chỗ đọc tóm tắt thay cho email | Đọc tóm tắt, đối chiếu việc admin cần làm; không cần xử lý. Có thông báo `MAIL_FAILED` về tóm tắt thì đọc tab `RELEASE_LOG` (L9) |

### J5. Gợi ý chỉnh theo tình huống

| Muốn | Đổi |
|---|---|
| Nhận email ngay khi tutor chưa chọn kết quả | `RESULT_OVERDUE` kênh `EMAIL` (có thể nhiều email nếu nhiều buổi) |
| Biết ngay khi học viên vắng | `RESULT_STUDENT_ABSENT` kênh `EMAIL` |
| Bớt email học viên huỷ đúng hạn | `STUDENT_CANCELLED` kênh `DIGEST` |
| Không nhận email tổng hợp | `DIGEST_HOUR = -1` và `DIGEST_NOON_HOUR = -1` ở CONFIG; thông báo chỉ còn trên web |
| Thông báo Khẩn nhưng không email | Không nên. Nếu vẫn muốn: kênh `LOG`, và mỗi ngày mở ô "Khẩn chưa đọc" |

Sau khi đổi: không cần menu nào. Chạy menu 2 nếu đổi nhiều dòng.


### J4b. Sự kiện thêm ở bản 8.1.11 (đều mức Thông tin, kênh LOG)

| Mã | Khi nào |
|---|---|
| `TUTOR_CANCELLED` | Buổi huỷ vì tutor: không ai dạy thay, admin chọn huỷ, khoá tutor |
| `TUTOR_CANCEL_DECIDED` | Admin quyết định yêu cầu huỷ, hoặc tutor rút yêu cầu |
| `ADMIN_RESULT`, `TUTOR_ABSENT`, `TECH_FAULT_SET` | Admin chọn kết quả, ghi Vắng tutor, chọn lỗi buổi kỹ thuật |
| `SLOTS_ADMIN` | Admin mở, đóng giờ của tutor |
| `REG_APPROVED`, `REG_REJECTED` | Duyệt (kèm gói và khoản thanh toán), từ chối đăng ký |
| `PACKAGE_STATUS` | Gói kích hoạt, chốt ngày bắt đầu, nối đuôi, hết hạn, admin sửa ngày cộng |
| `COMP_RETRACTED` | Rút ngày bù |
| `STUDENT_SUSPENSION`, `USER_ACCOUNT` | Khoá, mở học viên; thêm, khoá, mở tài khoản tutor, admin |
| `MAINTENANCE_CHANGED` | Bật, tắt bảo trì |

### J8. Thư bị trả về

1. Job mỗi ngày (khoảng 6 giờ) tìm trong hộp thư chạy hệ thống các thư báo lỗi (mailer-daemon, postmaster) của 3 ngày gần nhất. Chỉ đọc tiêu đề, không đọc và không lưu nội dung thư.
2. Địa chỉ bị trả về mà hệ thống đã gửi thư trong 7 ngày (tab MAIL_LOG) được gom vào thông báo `MAIL_BOUNCED` mức Cần xử lý, vào email tổng hợp. Đông địa chỉ thì chia nhiều thông báo (phần 1/3, 2/3...) để không địa chỉ nào bị cắt ở tab NOTIFICATIONS; email tổng hợp chỉ hiện phần đầu, bấm link để xem đủ. Mỗi lượt xét tối đa 200 thư báo lỗi mới nhất; còn thư cũ hơn thì thông báo nói rõ (không có thông báo nếu 200 thư đó không có địa chỉ nào hệ thống đã gửi), tìm mailer-daemon trong Gmail. Mỗi thư báo lỗi chỉ báo một lần. Thư báo "chậm giao" không tính.
3. Cách xử lý: kiểm lại địa chỉ ở USERS hoặc REGISTRATIONS, sửa cho đúng rồi gửi lại (link đăng nhập, thư chào mừng).
4. Cần quyền đọc thư `gmail.readonly` (trong `appsscript.json`). Menu 2 ghi "ĐẠT Đọc được hộp thư..." hoặc một dòng LƯU Ý kèm lý do. Muốn tắt: `BOUNCE_CHECK = FALSE`.

## Phần K. Thao tác trên từng tab Sheets

Luật chung:

* **Không đổi tên tab, không đổi tiêu đề cột, không xoá cột.** Đổi tên hoặc xoá tab hệ thống: thông báo Khẩn `SHEET_REMOVED`, hệ thống lỗi tới khi đổi lại đúng tên.
* **Không xoá dòng** ở BOOKINGS, PAYMENTS, ACTIVITY_LOG. Muốn huỷ: đổi trạng thái qua dropdown. Dòng cũ tự sang file lưu trữ (B13).
* Sắp xếp, lọc tab được. Hệ thống ghi theo mã dòng nên sắp xếp không làm ghi nhầm dòng.
* Ô dropdown chỉ nhận giá trị trong danh sách. Chọn xong, góc phải dưới hiện thông báo nhỏ kết quả (ví dụ "Đã duyệt R00012, email chào mừng được gửi ngay sau đó"). Không làm được thì thông báo nhỏ ghi lý do; ở BOOKINGS cột `admin_note` ghi "Lỗi: ..." và ô `admin_action` được xoá trống để chọn lại.
* Mỗi lần sửa ô được ghi nhật ký (Phần I3). Sửa nhiều ô một lúc (dán): dropdown không chạy, chỉ ghi nhật ký. Chọn từng ô một.

### K1. CONFIG

Phần A, B. Sửa cột `value`. Không sửa cột `key`.

### K2. USERS (tài khoản)

| Cột | Sửa được | Ghi chú |
|---|---|---|
| `user_id` | Không | S0001 học viên, T001 tutor, A01 admin |
| `role` | Không | STUDENT, TUTOR, ADMIN |
| `email` | Có | Email đăng nhập. Sửa xong, lần xin link sau dùng email mới. Không để 2 dòng trùng email |
| `name` | Có | Tên hiện trên web, email, sự kiện |
| `phone` | Có | Không bắt buộc (tối đa 40 ký tự). Trên web chọn mã nước rồi gõ số, hoặc chọn mục cuối "Line, Zalo ID" để ghi chữ tự do. Số di động Việt Nam lưu `+84...` và có link Zalo ở `contact_link`; số nước khác có mã nước lưu `+<chữ số>` và có link WhatsApp; còn lại lưu nguyên văn, không có link. Số 0 đầu sau mã nước chỉ được bỏ khi chắc là số 0 gọi trong nước ("+44 (0)...", "+66 081..."); trường hợp khác giữ đủ chữ số. Số đã lưu từ trước không bị đoán lại |
| `contact_link` | Không | Công thức tự sinh từ `phone` |
| `ho`, `ten` | Có | (8.2.4) Công thức tự tách từ `name`, dùng để xếp A-Z. Học viên: tên ở cuối; tutor: tên ở đầu. Tách sai thì gõ đè vào ô `ten`; xoá trắng ô thì hệ thống điền lại công thức trong vòng một giờ |
| `level` | Có | Trình độ |
| `status` | Có, cẩn thận | ACTIVE, SUSPENDED, DISABLED. **Tạm khoá học viên: dùng menu** (C2), không gõ tay, vì menu ghi mốc để cộng bù ngày. Gõ DISABLED: người đó bị thoát mọi thiết bị ngay. **Khoá tutor: dùng menu Khoá tutor** (đổi tutor các buổi sắp tới); gõ DISABLED tay cho tutor thì buổi sắp tới vẫn giữ tutor đó |
| `note` | Có | Ghi chú admin |
| `color_id` | Có | Màu sự kiện Calendar của tutor (số 1 đến 11 theo bảng màu Google Calendar) |
| `meet_room` | Có | Link phòng Meet cố định của tutor, dùng khi `MEET_MODE = TUTOR_ROOM` |
| `rate_vnd` | Có | Lương mỗi buổi của tutor (báo cáo tháng) |
| `created_at`, `last_login_at` | Không | Hệ thống ghi |
| `lang` | Có | `vi`, `en`, trống = hỏi lại khi đăng nhập |
| `marketing_opt_out` | Có | `TRUE` = không nhận email marketing |

Học viên mới không thêm tay ở USERS: học viên gửi form đăng ký, admin duyệt (K4). Tutor, admin: menu **Người dùng → Thêm tutor / Thêm admin**.

### K3. PACKAGES (gói đang bán)

| Cột | Ý nghĩa |
|---|---|
| `code` | Mã gói: 2 đến 20 ký tự in hoa, số, dấu `_`, không dấu, không khoảng trắng. **Không đổi mã của gói đã có người mua** |
| `name`, `name_en` | Tên tiếng Việt (bắt buộc), tiếng Anh (trống = dùng tên tiếng Việt) |
| `type` | `DAYS` (theo ngày, có thể giới hạn số buổi như Trial) hoặc `SESSIONS` (theo buổi) |
| `days` | Số ngày (gói `DAYS`, số nguyên lớn hơn 0) |
| `sessions` | Số buổi tối đa (Trial 2; gói `SESSIONS` bắt buộc; trống = không giới hạn) |
| `price_vnd` | Giá (đồng). **Gõ số liền, không dấu**, ví dụ `850000`, `1500000`. **0 hoặc trống = gói chỉ đăng ký qua Zalo**: trang hiện thẻ Zalo thay cho form; menu 2 báo LƯU Ý |
| `active` | `TRUE` = đang bán (hiện trên form). `FALSE` = ngừng bán; học viên đã mua vẫn học bình thường |
| `note` | Ghi chú |

Gói mặc định từ 8.1.10:

| `code` | Gói | `days` | `sessions` | Đuôi mã đăng ký |
|---|---|---|---|---|
| `TRIAL` | Học thử | 7 | 2 | TR |
| `PASS_10` | 10 buổi trong 30 ngày | 30 | 10 | 10B |
| `PASS_20` | 20 buổi trong 30 ngày | 30 | 20 | 20B |
| `PASS_2W` | 2 tuần, không giới hạn (không bán mới) | 14 | trống | 2W |
| `PASS_1M` | 30 ngày, không giới hạn (không bán mới) | 30 | trống | 1M |

**Vì sao gõ số liền.** Sheets đổi chữ anh gõ thành số theo ngôn ngữ của file trước khi hệ thống đọc. File kiểu Mỹ hiểu `850.000` là 850; file kiểu Việt hiểu `850,000` là 850. Hệ thống **không tự nhân 1.000**: giá lớn hơn 0 mà nhỏ hơn `PRICE_MIN_VND` (10.000) bị coi là sai dạng, có thông báo nổi ngay khi gõ, menu 2 báo LỖI, gói tạm ẩn và không duyệt được. Gõ `850000` thì đúng ở cả hai kiểu file. Đổi mức `PRICE_MIN_VND` cũng gõ số liền (`20000`); mức dưới 1.000 bị coi là gõ sai và hệ thống dùng 10.000; ghi 0 để tắt kiểm.

**Đổi giá:** sửa ô `price_vnd` bất cứ lúc nào; trang đăng ký, form gia hạn (mở lại trang) và email theo ngay, không cần chạy menu. Ghi sai dạng (chữ, số âm, số lẻ như `1.5`, hay số nhỏ dưới mức tối thiểu): có thông báo nổi trong Sheets ngay khi gõ, gói **tạm ẩn** khỏi trang, không nhận đăng ký, không duyệt được đơn của gói đó (không ghi khoản thu 0 đồng), menu 2 báo LỖI. **Đơn đã gửi trước khi đổi giá:** khoản thu ở PAYMENTS ghi theo giá **lúc học viên gửi đơn** (cột `price_vnd` của REGISTRATIONS). Đơn cũ để trống `price_vnd`, hoặc đơn bị đổi `package_code`, thì theo giá hiện tại của gói. Khoản thu đã ghi không đổi.

Thêm gói: menu **Gói học → Thêm gói** (kiểm lỗi trước khi ghi). Thêm tay cũng được, sau đó chạy menu 2. Dòng sai (mã trùng, thiếu tên, kiểu sai, khoảng trắng thừa ở mã) bị menu 2 báo LỖI, bị ẩn khỏi trang và không đăng ký được (`PACKAGE_BROKEN`) tới khi sửa. Trước khi mở bán: kiểm `price_vnd` của TRIAL, `PASS_10`, `PASS_20` khác 0 (mục N1).

### K4. REGISTRATIONS (đăng ký, gia hạn)

Mỗi lần học viên gửi form là một dòng, `admin_action = Chờ duyệt` (dòng vàng). `kind`: `NEW` (người mới) hoặc `RENEW` (học viên có tài khoản gia hạn).

1. Mở ảnh ở `screenshot_url`, đối chiếu tiền về tài khoản với giá gói lúc gửi đơn (cột `price_vnd`; đơn gửi trước 8.2.5 để trống, hoặc đơn bạn đã đổi `package_code`, thì theo giá hiện tại của gói) và nội dung chuyển khoản (số điện thoại hoặc WhatsApp). Cột `transfer_code` là mã đăng ký.
2. Đúng: chọn `Duyệt`. Hệ thống tạo tài khoản (nếu mới), gói (gói mua thêm chờ gói trước: `QUEUED` nếu gói trước đã có ngày và còn lượt, `INACTIVE` nếu gói trước chưa bắt đầu hoặc đã hết lượt; xem K5), dòng PAYMENTS, gửi email chào mừng kèm link đăng nhập.
3. Sai (thiếu tiền, ảnh không rõ, không thấy tiền): **ghi lý do ở cột `note` trước**, rồi chọn `Từ chối`. Học viên nhận email kèm lý do đó.
4. Đăng ký đã xử lý thì chọn lại không đổi gì: ô tự trả về kết quả thật (Duyệt hoặc Từ chối) và thông báo nhỏ ghi "đã ... trước đó, KHÔNG đổi được". Duyệt nhầm: xử lý ở L2.

Không sửa `email`, `package_code` sau khi đã duyệt. Trước khi duyệt mà email gõ sai: sửa ô `email` rồi mới duyệt.

### K5. STUDENT_PACKAGES (gói của từng học viên)

Hệ thống tính hầu hết các ô. **Ô hệ thống sửa tay bị trả lại** (thông báo "Không thể chỉnh sửa", sự kiện `PACKAGE_EDIT_DENIED`); dán đè thì job mỗi giờ tự sửa lại (`PACKAGE_HEALED`), ô không tự sửa được thì báo Khẩn `PACKAGE_PASTE_UNSAFE`.

| Cột | Sửa được | Ý nghĩa |
|---|---|---|
| `sp_id`, `student_id`, `package_code`, `purchased_at`, `reg_id` | Không | Mã, học viên, gói, ngày mua, đăng ký gốc |
| `status` | Không | `INACTIVE` (đã mua, chưa đặt buổi), `ACTIVE`, `QUEUED` (chờ gói trước hết), `EXPIRED` |
| `start_date`, `start_source` | Không | Ngày bắt đầu tính hạn, nguồn (buổi đầu, tự kích hoạt...). `start_source` = `NEXT` (8.1.10): gói mua thêm đang chờ gói trước, hoặc dùng được vì gói trước đã hết lượt. Gói đang chờ có thể chưa có ngày |
| `start_date_locked`, `start_locked_at`, `start_booking_id` | Không | Ngày bắt đầu đã khoá theo buổi đầu có kết quả cuối. Chỉ dời khi admin sửa kết quả của chính buổi quyết định ngày đó (K6) |
| `end_date` | Có, chỉ người trong `PKG_EDITORS` | Sửa hạn: phần chênh tự ghi vào `comp_days_admin`, học viên nhận email đổi hạn |
| `comp_days` | Không | Tổng ngày bù tự động từ buổi lỗi phía trường |
| `comp_days_admin` | Có, chỉ người trong `PKG_EDITORS` | Ngày admin cộng thêm, số nguyên (số âm để trừ). Dùng cho thông báo `COMP_ON_EXPIRED`, `TRIAL_LEFT_UNUSED`, ưu đãi |
| `comp_pending_days` | Có, chỉ người trong `PKG_EDITORS` | Số ngày bù của buổi thuộc gói đã hết hạn đang chờ anh quyết (ô đỏ). Không vào hạn gói. Cộng `comp_days_admin` thì ô này trừ đi; xoá hoặc ghi 0 là quyết định không bù |
| `sessions_total` | Không | Số buổi của gói |
| `suspended_days`, `suspend_started_at` | Không | Ngày tạm khoá (menu C2) |
| `expiry_notice_at` | Không | Lúc đã gửi email sắp hết hạn |

Hạn gói = ngày bắt đầu + số ngày + ngày tạm khoá + `comp_days` + `comp_days_admin` − 1.

**Mua nhiều gói (8.1.10).** Gói sau không bắt đầu, không mất ngày khi gói mua trước còn lượt và còn hạn. Gói trước chưa bắt đầu: gói sau `INACTIVE`, `start_source` = `NEXT`, chưa có ngày. Gói trước đã có ngày, còn lượt: gói sau `QUEUED` từ ngày sau hạn gói trước. Gói trước đã hết lượt (tính cả buổi giữ chỗ): gói sau `INACTIVE`, `NEXT`, bắt đầu từ buổi đầu đặt bằng nó. Gói trước được trả lượt khi gói sau chưa có buổi thì gói sau về chờ; đã có buổi thì giữ ngày. Ba gói trở lên theo đúng thứ tự mua. Luật tự kích hoạt `INACTIVE_AUTO_ACTIVATE_DAYS` đếm từ lúc gói thật sự dùng được. Menu 1 không sửa dòng gói nào; luật áp khi có thao tác hay job tính lại (dòng đã tự chạy từ trước thì giữ nguyên, cần sửa thì sửa hạn ở `end_date`).

**Màu dòng (bản 8.1.7).** Một dòng chỉ mang MỘT màu: màu nào đứng trên trong bảng thì thắng.

| Màu | Nghĩa | Làm gì để hết màu |
|---|---|---|
| Đỏ | Còn ngày bù đang chờ anh quyết (`comp_pending_days` lớn hơn 0): gói đã hết hạn nên hệ thống không tự cộng | Cộng ngày vào `comp_days_admin` (ô chờ tự trừ), hoặc không bù thì xoá hay ghi 0 ở `comp_pending_days` (chỉ người trong `PKG_EDITORS`) |
| Xám | Gói đã hết hạn (`EXPIRED`) | Chỉ để biết |
| Vàng | Gói đang dùng, còn `EXPIRY_NOTICE_DAYS` (3) ngày là hết hạn | Chỉ để biết; học viên đã nhận email sắp hết hạn |
| Tím | Anh đã cộng tay ngày (`comp_days_admin` khác 0) | Chỉ để biết |
| Xanh dương | Gói có ngày bù tự động (`comp_days` lớn hơn 0) | Chỉ để biết |

Sửa `EXPIRY_NOTICE_DAYS` ở tab CONFIG thì màu vàng đổi theo ngay.

### K6. BOOKINGS (buổi học)

Trạng thái (`status`): `CONFIRMED` Xác nhận, `PENDING_REASSIGN` Chờ xác nhận (đang tìm tutor thay), `COMPLETED` Hoàn thành, `STUDENT_ABSENT` Vắng học viên / Lỗi kỹ thuật học viên, `TECH_ISSUE` Vấn đề kỹ thuật (chỉ admin ghi), `TUTOR_ABSENT` Vắng tutor / Lỗi kỹ thuật tutor, `CANCELLED_STUDENT`, `CANCELLED_TUTOR`, `CANCELLED_ADMIN` Huỷ bởi học viên, tutor, admin, `CANCELLED_LATE` Huỷ muộn, `NOT_COMPLETED` hết hạn không cập nhật kết quả (`auto_reason` = `TUTOR_NO_UPDATE`: trừ lượt, không lương) hoặc dòng Không hoàn thành cũ.

Cột kết quả buổi: `student_report` (học viên báo gì), `tutor_claim` (tutor nói gì khi hai bên khác nhau), `dispute` (`OPEN` = đang xem xét, `CLOSED` = đã quyết). Không sửa tay.

**Cột `admin_action`** (chọn trên đúng dòng buổi):

| Lựa chọn | Dùng khi | Kết quả |
|---|---|---|
| Huỷ bởi admin | Buổi chưa diễn ra | Trước `CANCEL_CUTOFF_HOUR` hôm trước: `CANCELLED_ADMIN`, không trừ lượt, tính là lỗi phía trường (ngày bắt đầu gói đã khoá thì học viên được cộng ngày bù). Học viên tự đổi giờ trước hạn: để học viên tự huỷ trên web (không cộng bù). Từ mốc đó trở đi: `CANCELLED_LATE`, trừ lượt như học viên huỷ muộn, không bù. Học viên, tutor nhận email; sự kiện Calendar bị huỷ. Trên trang quản trị hộp huỷ nói đúng hậu quả của buổi đó; hạn huỷ qua khi hộp đang mở thì chưa huỷ gì và hỏi lại |
| Đổi tutor | Buổi chưa diễn ra, tutor bận | Ghi mã tutor muốn chọn (ví dụ `T002`) ở `admin_note` trước; ô không có mã tutor (trống hoặc chỉ có chữ cũ) thì hệ thống tự chọn tutor rảnh (mã nằm trong phần `Ghi chú:` đã lưu từ lần trước không được chọn lại). Không còn ai: huỷ kiểu tutor huỷ, học viên không bị trừ, được bù |
| Vắng tutor / Lỗi kỹ thuật tutor | Giờ học đã qua, tutor không vào hoặc lỗi phía tutor | `TUTOR_ABSENT`: tutor không lương, học viên không bị trừ, được bù ngày |
| Hoàn thành | Buổi đã học | `COMPLETED`, tutor có lương |
| Vắng học viên / Lỗi kỹ thuật học viên | Học viên không vào hoặc lỗi phía học viên | `STUDENT_ABSENT`, tutor có lương, học viên bị trừ |

Chọn lại **đúng kết quả đang có** là giữ nguyên: không đổi trạng thái, lương hay gói, ghi `admin_done_at` (dòng hết màu), buổi đang xem xét thì đóng.

Ba kết quả dùng cho buổi đã bắt đầu, kể cả khi **đã có kết quả mà cần đổi lại**. Kết quả của mỗi lần chọn ghi ở `admin_note` ("Đã: ..." hoặc "Lỗi: ..."); chữ bạn đã viết ở ô đó được giữ phía sau, sau dấu `‖ Ghi chú:`.

**Đổi lại kết quả đã có (từ 8.1.14).** Dùng khi học viên báo ngược với kết quả tutor đã chọn. Hỏi hai bên trước, ghi lý do vào ô ghi chú (hiện ở báo cáo lương), rồi chọn kết quả đúng. Trong Sheets phải chọn lại **cùng lựa chọn** lần nữa trong 10 phút; ô `admin_note` nói trước lương, lượt, ngày bù sẽ đổi ra sao. Tutor không sửa lại được sau đó.

| Kết quả mới | Lương tutor | Lượt của học viên | Bù buổi, bù ngày |
|---|---|---|---|
| Hoàn thành, Vắng học viên | Có | Bị trừ | Không; ngày bù đã cộng cho buổi này được rút lại |
| Vắng tutor | Không | Trả lại | Được bù |

* **Buổi quyết định ngày bắt đầu gói** (thường là buổi đầu): sửa kết quả thì ngày bắt đầu và hạn gói **tự dời**, như khi ghi đúng ngay từ đầu; học viên nhận email hạn mới. Ví dụ gói 2 tuần, buổi đầu 13/10 bị ghi nhầm Vắng học viên, buổi kế tiếp 17/10: sửa thành Vắng tutor thì gói từ 13/10 đến 26/10 thành 17/10 đến 30/10. Sửa ngược lại thì gói dời về 13/10, hạn **ngắn lại**; buổi đã đặt rơi ra ngoài hạn thì admin được báo (`BOOKING_OUT_OF_RANGE`), không buổi nào tự huỷ. Gói không còn buổi nào tính thì trở về chưa bắt đầu.
* **Không tự dời** khi gói đã hết hạn quá `COMP_REOPEN_DAYS` (7) ngày, gói sau đã chạy, hoặc gói này không còn buổi nào tính lượt mà gói sau đang chờ: hộp xác nhận báo trước, cần thì cộng tay ở `comp_days_admin`. Gói tự kích hoạt hoặc nối đuôi có ngày cố định nên không dời. Các gói đang có không bị đổi ngày khi cập nhật bản này.
* Học viên đã đặt buổi vào những ngày bù thì hệ thống không rút ngày, và báo admin (`COMP_RETRACT_BLOCKED`). Học viên đã dùng lượt được trả để đặt buổi khác thì gói vượt số lượt: hộp xác nhận nói trước, không buổi nào tự huỷ.
* Buổi của **tháng trước**: lương tháng trước đổi theo. Báo cáo tháng này liệt kê buổi ở mục Buổi tháng trước (Phần P) để bù hoặc trừ vào kỳ này, kèm kết quả và lương lúc đầu tháng để so với payslip cũ.
* Buổi đang xem xét được quyết thì cả hai bên nhận email. Đổi kết quả của buổi khác thì tutor không nhận email: hãy tự báo tutor. Buổi đã huỷ không đổi bằng cách này.

Buổi `TECH_ISSUE` chỉ còn ở dữ liệu trước 8.2.2: đã chọn lỗi thì giữ nguyên tiền và lượt; chưa chọn thì tính như Vắng tutor, chờ admin tới hết `TECH_TASK_DAYS` ngày rồi tự ghi Vắng tutor.

**Mã dòng và dòng chép (từ 8.2.2).** Các cột mã (booking_id, user_id, sp_id, reg_id, payment_id, avail_id, notif_id) và cột ẩn `id_backup` không sửa tay: sửa, dán, kéo đều bị trả lại. Mã đã cấp không cấp lại. Hai dòng trùng mã (sửa lúc trigger không chạy, dữ liệu cũ) được tách ở menu 1, job mỗi giờ, hoặc ngay khi có người thao tác; admin nhận thông báo Khẩn `ID_DUPLICATE`. Chép nguyên một dòng BOOKINGS: bản chép nhận mã mới, Huỷ bởi admin, ghi chú "Dòng chép trùng từ BK...", không thư, không tính buổi, lượt, lương, lịch của dòng gốc giữ nguyên. Đổi học viên, tutor, ngày hoặc giờ của dòng chép thì nó thành buổi riêng (Đã xác nhận, có sự kiện Calendar riêng); đổi học viên thì điền lại `sp_id`.

**Màu dòng (bản 8.1.7).** Một dòng chỉ mang MỘT màu: màu nào đứng trên trong bảng thì thắng.

| Màu | Nghĩa | Làm gì để hết màu |
|---|---|---|
| Đỏ | Buổi đang xem xét; hoặc dòng Không hoàn thành cũ chưa xử lý | Chọn kết quả ở `admin_action`; đang xem xét: chọn kết quả (chọn kết quả đang có là giữ nguyên) |
| Cam đậm | `PENDING_REASSIGN` Chờ đổi tutor: buổi CHƯA CÓ tutor dạy (luôn hiện, không tắt được bằng cách giữ nguyên) | Chưa tới giờ học: chọn **Đổi tutor** hoặc **Huỷ bởi admin** (huỷ buổi kẹt không trừ lượt, học viên được bù). Đã qua giờ học: chọn **Vắng tutor** |
| Hồng | `TECH_ISSUE` kỹ thuật cũ chưa quyết | Chọn một trong ba kết quả |
| Xanh dương nhạt | Buổi được bù ngày (`comp_days` lớn hơn 0) | Chỉ để biết, không phải làm gì |
| Xám | `CANCELLED_LATE` Huỷ muộn (trừ lượt, không bù) | Chỉ để biết |

"Chưa xử lý" nghĩa là ô `admin_done_at` trống, hoặc cũ hơn `result_at`. Vì vậy nếu tutor sửa lại kết quả SAU khi anh đã đánh dấu, màu hiện lại để anh xem lần nữa.

Buổi kẹt Chờ đổi tutor quá `REASSIGN_STUCK_HOURS` (1) giờ: anh nhận một email Khẩn liệt kê mọi buổi đang kẹt (sự kiện `REASSIGN_STUCK`).

Cột hệ thống (không sửa): `meet_link`, `event_id`, `cal_state`, `cal_attempts`, `cal_next_at` (hàng đợi Calendar), `reminder_sent_at`, `day_reminder_at`, `request_id`, `tech_fault`, `tech_decided_at`, `comp_days`, `comp_gap`, `result_notice_at`, `result_at`, `result_by`, `admin_done_at` (lúc một lựa chọn `admin_action` chạy xong).

### K7. AVAILABILITY (giờ rảnh của tutor)

Tutor mở và đóng giờ trên trang tutor tới hạn chốt `TUTOR_DEADLINE_AT` (15:00 thứ Bảy) của tuần đó. Sau hạn chỉ admin mở thêm (mục N2). Trạng thái: `OPEN`, `CANCEL_PENDING` (tutor xin huỷ, dòng đỏ), `CANCELLED`, `BLOCKED` (đã duyệt cho tutor huỷ giờ có học viên, dòng xám, học viên không đặt được).

Tutor xin huỷ (sau hạn chốt, hoặc giờ đã có học viên): chọn ở cột `admin_decision`:

| Lựa chọn | Giờ có học viên | Giờ chưa có học viên | Lương tutor xin huỷ |
|---|---|---|---|
| Duyệt, tự chọn tutor thay | Chuyển sang tutor khác đang rảnh; không ai rảnh thì huỷ kiểu tutor huỷ, học viên được bù | Huỷ giờ | Không |
| Duyệt, chỉ định tutor thay | Ghi mã tutor (ví dụ `T002`) ở `admin_note` trước, rồi chọn. Tutor đó không rảnh thì dòng giữ Chờ duyệt, cột `outcome` nói lý do | Huỷ giờ | Không |
| Duyệt, huỷ buổi | Huỷ kiểu tutor huỷ, học viên không bị trừ, được bù | Huỷ giờ | Không |
| Từ chối | Giờ về `OPEN`, tutor vẫn phải dạy | Giờ về `OPEN` | Có, nếu dạy và Hoàn thành |

* Không quyết trước giờ học `TUTOR_CANCEL_DECIDE_BEFORE_HOURS` (3) giờ: tự Từ chối, thông báo `TUTOR_CANCEL_AUTO_REJECTED`, tutor vẫn phải dạy.
* Bị từ chối mà tutor không dạy: ở BOOKINGS chọn `admin_action = Vắng tutor`. Không lương, học viên được bù.
* Còn yêu cầu chờ duyệt thì tutor chưa ghi được kết quả buổi đó. Buổi đã có kết quả được lương hoặc buổi kỹ thuật cũ thì không duyệt huỷ được (dòng giữ Chờ duyệt, `outcome` nói lý do): chọn Từ chối, hoặc ghi Vắng tutor rồi duyệt lại.
* Tutor được rút yêu cầu đang chờ (bật lại giờ), kể cả sau hạn.
* Chế tài theo hợp đồng và quyết định của admin.

### K8. PAYMENTS

Hệ thống ghi khi duyệt đăng ký: số tiền theo giá lúc học viên gửi đơn (đơn cũ trống `price_vnd` hoặc đơn bị đổi gói thì theo giá hiện tại). Không sửa, không xoá, không bao giờ bị lưu trữ. Hệ thống không có thao tác hoàn tiền: hoàn tiền làm ngoài hệ thống, ghi lại ở cột `note` của dòng học viên trong USERS; báo cáo doanh thu tháng không tự trừ khoản hoàn.

### K9. NOTIFICATIONS, NOTIFY_RULES

Phần I2, J. Tick cột `read` = đã đọc. Màu: đỏ Khẩn chưa đọc, vàng Cần xử lý chưa đọc, xanh đã đọc.

### K10. Tab chỉ đọc

| Tab | Nội dung | Ghi chú |
|---|---|---|
| ACTIVITY_LOG | Nhật ký mọi hoạt động | Không sửa, không xoá. Xem trên trang quản trị dễ hơn |
| MAIL_LOG | Mọi email đã gửi: giờ, người nhận, tiêu đề, loại, đường gửi (`transport`: GMAILAPP hoặc MAILAPP; trống = địa chỉ thử tải không gửi thật). Có dòng ở đây = Google đã nhận thư, chưa chắc thư đã tới | Không xoá dòng `kind` bắt đầu `MKT:` (sổ chống gửi trùng marketing) |
| AUTH | Link và phiên đăng nhập (mã băm) | **Không sửa, không xoá dòng**. Muốn cho ai thoát: trang quản trị, trang một người, **Thoát mọi thiết bị** |
| METRICS | Số đo tốc độ mỗi giờ | Dòng tháng trước chuyển sang file lưu trữ |
| AVATARS | Ảnh đại diện | Không sửa |
| META | Phiên bản, mốc mã tự sinh, bước chuyển dữ liệu đã chạy, giờ chuẩn bị chuyển | Code ghi ở menu 1 và Chuyển hệ thống Bước 1 |
| RELEASE_LOG | (8.1.9) Tóm tắt mỗi lần đổi phiên bản, mỗi mục một dòng: `at`, `from_version`, `to_version`, `kind`, `item`, `detail` | Chỉ ghi thêm, không sửa, không xoá. Mỗi lần nâng cấp tối đa 500 dòng, quá thì thêm một dòng `TRUNCATED` nói còn bao nhiêu mục. Không lưu trữ, không bị xoá khi xoá dữ liệu test, không chép sang hệ thống mới |
| REPORT_MONTH | Báo cáo tháng | Chỉ làm mới khi bấm menu Báo cáo (Phần P) |
| CONTENT, EMAIL_TEMPLATES, MARKETING_EMAILS | Chữ web, mẫu email, email marketing | Phần D, F, G |

## Phần L. Xử lý tình huống

Đọc theo cột "Làm". Mỗi thao tác đều được ghi nhật ký. Chưa chắc: bật **Bảo trì: chỉ xem**, chụp màn hình, gửi coder kèm giờ xảy ra và các dòng NOTIFICATIONS, ACTIVITY_LOG gần đó.

### L1. Học viên

| Tình huống | Làm |
|---|---|
| Người mới muốn học | Gửi link trang chủ (menu **Xem link trang web**). Học viên chọn gói, chuyển khoản, gửi form kèm ảnh. Admin duyệt ở REGISTRATIONS (K4) |
| Học viên không thấy gói muốn mua | PACKAGES: `active` phải TRUE, `price_vnd` khác 0, dòng không có lỗi (menu 2). Gói giá 0 chỉ có nút Zalo |
| Học viên muốn mua gói qua Zalo (gói giá 0, ưu đãi riêng) | Học viên vẫn cần tài khoản: nhờ học viên gửi form một gói đang bán, hoặc admin thêm gói riêng có giá thật (menu **Thêm gói**, `active` TRUE), học viên đăng ký, admin duyệt, rồi đặt `active` FALSE |
| Gia hạn | Học viên mở cổng học viên, tab **Tài khoản**, phần gia hạn. Admin duyệt dòng `kind = RENEW`. Gói trước còn lượt: gói mới chờ, chạy sau ngày cuối gói cũ. Gói trước đã hết lượt: gói mới chạy từ buổi đầu đặt bằng nó (K5) |
| Học viên báo không nhận được link đăng nhập | L3. Gửi hộ: chọn dòng ở USERS → menu **Người dùng → Gửi link đăng nhập** (không bị giới hạn 1 lần mỗi giờ) |
| Học viên bấm "Gửi link" báo "link đã được gửi lúc ..." | Đúng luật `LOGIN_LINK_COOLDOWN_MINUTES` (60 phút). Bảo học viên tìm thư cũ (cả Thư rác), hoặc admin gửi hộ bằng menu |
| Link báo hết hạn | Link học viên, tutor sống 15 phút. Xin link mới, hoặc admin gửi hộ |
| Học viên đổi email | USERS: sửa ô `email`. Gửi link đăng nhập bằng menu để kiểm |
| Học viên đổi số điện thoại, tên | Học viên tự sửa trên cổng học viên, tab **Tài khoản** (tên, số điện thoại, trình độ), hoặc admin sửa ô ở USERS |
| Học viên muốn tạm dừng (ốm, đi xa) | Chọn dòng ở USERS → **Tạm khoá học viên**. Gói theo ngày ngừng tính ngày. **Buổi đã đặt không tự huỷ**: huỷ từng buổi (L4). Quay lại: **Mở khoá học viên**, hạn tự cộng số ngày đã khoá |
| Học viên vi phạm, nợ phí | **Tạm khoá học viên**. Dừng hẳn: USERS `status = DISABLED` (thoát mọi thiết bị ngay); huỷ các buổi sắp tới |
| Học viên xin ngừng nhận email marketing | USERS `marketing_opt_out = TRUE`. Email hệ thống vẫn gửi |
| Học viên muốn tiếng Anh | Học viên bấm **VI \| EN**, hoặc admin sửa USERS `lang = en` |
| Học viên báo không đặt được giờ | Trang báo lý do. Thường gặp: quá hạn đặt (15:00 hôm trước), đã có 1 buổi ngày đó, gói hết hạn, hết lượt Trial, gói chưa duyệt, đang bảo trì, tài khoản bị khoá. Cần đặt gấp: admin **Đặt thay** trên trang quản trị (bỏ qua hạn đặt; vẫn giữ 1 buổi mỗi ngày, hạn và số buổi của gói, trùng giờ tutor) |
| Học viên muốn được thêm ngày (ưu đãi, đền bù) | STUDENT_PACKAGES `comp_days_admin` cộng số ngày (người trong `PKG_EDITORS`). Học viên nhận email đổi hạn |
| Hoàn tiền | Làm ngoài hệ thống; ghi ở `note` của USERS. Báo cáo doanh thu không tự trừ |

### L2. Đăng ký, gói

| Tình huống | Làm |
|---|---|
| Ảnh chuyển khoản sai, thiếu tiền | Ghi lý do ở `note` của dòng REGISTRATIONS, rồi chọn `Từ chối`. Học viên nhận email kèm lý do, gửi lại form |
| Duyệt nhầm (chưa nhận tiền) | Chọn `Từ chối` không huỷ được (ô tự trả về Duyệt). Tạm khoá học viên ngay, huỷ buổi đã đặt, báo coder để sửa dòng gói và khoản thu. Không xoá dòng PAYMENTS, STUDENT_PACKAGES |
| Học viên gửi 2 form giống nhau | Duyệt một dòng, `Từ chối` dòng kia với `note` "Gửi trùng" |
| Email trong form gõ sai | Trước khi duyệt: sửa ô `email` của REGISTRATIONS rồi duyệt. Đã duyệt: sửa ô `email` ở USERS, gửi link đăng nhập bằng menu |
| Trial: học viên đã dùng Trial muốn mua lại | Form báo không mua được (`TRIAL_ONCE_PER_EMAIL`). Gợi ý gói 10 hoặc 20 buổi |
| Đổi giá gói | PACKAGES `price_vnd`. Áp cho đơn gửi sau đó; đơn đang chờ giữ giá lúc gửi, khoản thu đã ghi không đổi |
| Ngừng bán một gói | PACKAGES `active = FALSE`. Học viên đang dùng không ảnh hưởng |
| Menu 2 báo LỖI gói (mã trùng, khoảng trắng, thiếu số ngày) | Sửa dòng PACKAGES theo câu báo, chạy lại menu 2. Tới khi sửa xong, gói đó bị ẩn và không đăng ký được |
| Hạn gói sai | Người trong `PKG_EDITORS` sửa `end_date` (hoặc `comp_days_admin`). Ô khác bị trả lại |
| Thông báo `COMP_ON_EXPIRED`, `TRIAL_LEFT_UNUSED`, `BOOKING_OUT_OF_RANGE`, `COMP_RETRACT_BLOCKED`, `COMP_QUEUE_CONFLICT`, `TRIAL_OVER_LIMIT` | Phần J4, cột "Admin làm gì" |
| `PACKAGE_EDIT_DENIED`, `PACKAGE_HEALED`, `PACKAGE_PASTE_UNSAFE`, `PACKAGE_ROW_MISSING` | Ai đó sửa hoặc dán đè STUDENT_PACKAGES. Kiểm dòng; ô không tự sửa được: chép lại từ bản sao đêm (thư mục Backup) |

### L3. Email

| Tình huống | Làm |
|---|---|
| Ai đó không nhận được email | 1. Menu **Email → Kiểm tra gửi email**, nhập đúng địa chỉ đó. 2. Tìm mã `MT...` ở hộp thư người nhận, cả Thư rác, Quảng cáo, Tất cả thư. 3. admin.google.com → Báo cáo → Tìm kiếm nhật ký email: Delivered (đã giao, tìm trong Thư rác), Bounced (bị trả lại, đọc lý do), Dropped. 4. Địa chỉ sai: sửa ở USERS |
| Hộp thoại kiểm tra báo "Google TỪ CHỐI thư" | Xem ACTIVITY_LOG dòng `MAIL_FAILED` (lý do). Thường là hết hạn mức ngày hoặc địa chỉ sai |
| Hộp thoại báo đường gửi MAILAPP mà ô `MAIL_TRANSPORT` là GMAILAPP | GmailApp thiếu quyền, thư đã tự gửi lại bằng MailApp (dễ bị trả về). Mở `appsscript.json` trong trình soạn: phải có dòng `"https://www.googleapis.com/auth/gmail.send",`. Lưu, chạy lại menu Kiểm tra gửi email, bấm cho phép khi Google hỏi. Vẫn báo thiếu quyền và lỗi nhắc `https://mail.google.com/`: thêm dòng `"https://mail.google.com/",` vào `oauthScopes`, Lưu, chạy lại |
| Thông báo "GmailApp thiếu quyền" (`MAIL_FAILED`, ACTIVITY_LOG `MAIL_FALLBACK`) | Như dòng trên. Hệ thống báo tối đa 1 lần mỗi giờ |
| MAIL_LOG cột `transport` | GMAILAPP là bình thường. MAILAPP: đang dự phòng hoặc thiếu quyền (dòng trên). Trống: địa chỉ thử tải, không gửi thật |
| Hết hạn mức email trong ngày | Email nhắc buổi, sắp hết hạn tự bỏ trước; email quan trọng gửi tới khi hết hẳn. Chờ hôm sau. Menu 2 cho biết hạn mức ước tính. Tài khoản Workspace dùng thử bị giới hạn khoảng 100 người nhận mỗi ngày; chỉ tăng khi đã trả phí đủ điều kiện của Google |
| Email bị vào Thư rác | Kiểm DKIM, SPF, DMARC (`HUONG_DAN_TRIEN_KHAI_WORKSPACE.md` mục 8). Bảo người nhận bấm "Không phải thư rác". Bớt email marketing |
| Muốn đổi chữ của một email | Tab EMAIL_TEMPLATES (Phần F), rồi **Gửi thử một mẫu email cho tôi** |
| Muốn tắt một loại email | EMAIL_TEMPLATES `active = FALSE` |
| GmailApp hỏng hẳn (Google đổi luật) | Tạm thời: CONFIG `MAIL_TRANSPORT = MAILAPP` (thư tới Gmail cá nhân vẫn đi; thư tới tên miền của trường dễ bị trả về). Báo coder |

### L4. Buổi học

| Tình huống | Làm |
|---|---|
| Học viên muốn huỷ sau hạn (sau 15:00 hôm trước) | Trang quản trị: ô Buổi hôm nay hoặc trang của học viên → buổi đó → **Huỷ**, hoặc BOOKINGS `admin_action = Huỷ bởi admin`. Từ mốc 15:00 hôm trước: thành Huỷ muộn, trừ lượt, không bù. Muốn bù (lý do chính đáng): huỷ rồi cộng `comp_days_admin`; cách này chỉ cộng ngày, **không trả lại lượt Trial** |
| Học viên muốn đổi giờ | Trước hạn: học viên tự huỷ trên web rồi đặt lại. Admin huỷ hộ trước hạn thì tính là lỗi phía trường (có thể cộng ngày bù): chỉ làm khi đúng là lỗi phía trường. Sau hạn: dòng dưới |
| Tutor ốm, báo trước | Buổi chưa diễn ra: BOOKINGS `admin_action = Đổi tutor` (ghi mã tutor thay ở `admin_note`, hoặc để trống cho hệ thống tự chọn). Không ai rảnh: hệ thống huỷ kiểu tutor huỷ, học viên không bị trừ, được bù. **Không chọn "Huỷ bởi admin"** cho lỗi phía trường (học viên bị trừ nếu đã qua 15:00 hôm trước) |
| Tutor xin huỷ trên trang | Dòng đỏ ở AVAILABILITY, chọn `admin_decision` (mục N3, K7) trước giờ học 3 giờ |
| Tutor không vào lớp | Sau giờ học: `admin_action = Vắng tutor`. Tutor không lương, học viên được bù |
| Học viên không vào lớp | Tutor chọn Vắng học viên / Lỗi kỹ thuật học viên. Tutor quên: admin chọn **Vắng học viên / Lỗi kỹ thuật học viên** |
| Lỗi kỹ thuật (mất mạng, Meet lỗi) | Tutor hoặc học viên bấm nút theo phía bị lỗi. Hai bên nói khác nhau thì buổi đang xem xét, admin chọn một trong ba kết quả theo phía bị lỗi |
| Tutor quên chọn kết quả | Dòng đỏ sau 24 giờ. Nhắc tutor, hoặc admin chọn ở `admin_action`. Sau 72 giờ: tính là đã học, tutor không lương |
| Buổi hết hạn không cập nhật | Nếu tutor dạy thật, admin chọn **Hoàn thành** (lương tính lại) |
| Chọn nhầm kết quả | Chọn lại lựa chọn đúng ở `admin_action`. Buổi đã có kết quả: chọn 2 lần trong 10 phút (K6) |
| Hai học viên cùng một tutor cùng giờ (`DATA_INVARIANT`) | Mở dòng theo link trong thông báo, Đổi tutor hoặc huỷ một buổi |
| Admin đặt thay cho học viên | Trang quản trị → tab **Học viên** → chọn học viên → **Đặt thay** |
| Học viên nhắn riêng xin học vào giờ mà tutor chưa mở (ví dụ Tutor A, thứ Tư 11:00) | Hỏi tutor có dạy được không. Được: mở giờ cho tutor ở mục **Lịch dạy** (mục N2), rồi tab **Học viên** → chọn học viên → **Đặt thay** → chọn ngày, giờ, đúng tutor đó. Đặt thay bỏ qua hạn 15:00 hôm trước; vẫn giữ 1 buổi mỗi ngày, hạn và số buổi của gói. Báo `NO_TUTOR`: giờ chưa mở, đã có buổi, giờ BLOCKED hoặc tutor bị khoá |

### L5. Tutor

| Tình huống | Làm |
|---|---|
| Thêm tutor mới | Menu **Người dùng → Thêm tutor**, rồi **Gửi link đăng nhập**. Điền `rate_vnd`, `color_id` ở USERS |
| Tutor chưa mở lịch tuần sau | Thứ Sáu 15:00 hệ thống tự nhắc. Thứ Bảy 15:00: thông báo `TUTOR_NO_AVAILABILITY`, nhắn Zalo tutor; cần thì mở giờ hộ (mục N2) |
| Tutor nghỉ hẳn | Trước khi khoá: nhắc tutor chọn kết quả các buổi đã dạy. Chọn dòng tutor ở USERS → menu **Người dùng → Khoá tutor**. Đọc bản xem trước, đồng ý 2 lần. Buổi sắp tới đổi tutor hoặc huỷ và bù; học viên nhận email. Buổi đã qua chưa có kết quả: admin chọn ở `admin_action` của BOOKINGS (tutor bị khoá không đăng nhập được) |
| Tutor quay lại | **Mở khoá tutor**, gửi link đăng nhập; tutor mở lại giờ rảnh (tuần đã chốt thì admin mở, mục N2) |
| Tutor báo không vào được trang | Gửi link đăng nhập bằng menu. Link tutor sống 15 phút |
| Tính lương | Menu **Báo cáo → Báo cáo tháng trước**. Trước đó xử lý hết buổi chưa có kết quả, đang xem xét và buổi kỹ thuật chưa chọn lỗi |

### L6. Đăng nhập, bảo mật

| Tình huống | Làm |
|---|---|
| Admin đăng nhập | Bằng Google (Phần M). Dự phòng: link email 24 giờ khi `ADMIN_LINK_LOGIN = TRUE` |
| Nghi lộ link, mất điện thoại | Trang quản trị → trang một người → **Thoát mọi thiết bị** (huỷ cả link còn hạn). Hoặc USERS `status = DISABLED` |
| Email "Có đăng nhập mới" lạ | Như dòng trên cho tài khoản admin; đổi mật khẩu Google |
| Nút đăng nhập Google báo "Không đọc được email Google" | Trình duyệt nhiều tài khoản Google: mở cửa sổ ẩn danh, chỉ đăng nhập admin@ |
| Nút Google báo không được phép | Email Google phải trùng email của dòng ADMIN ở USERS, `status = ACTIVE`, vai trò nằm trong `GOOGLE_LOGIN_ROLES` |
| Nút Google báo "hết hạn" | Bấm **Tiếp tục** trong 2 phút. Bấm lại nút Google |
| Đăng nhập Google hỏng mà `ADMIN_LINK_LOGIN = FALSE` | Mở file Sheets (vẫn mở được bằng tài khoản Google), CONFIG `ADMIN_LINK_LOGIN = TRUE`, chờ 1 phút, xin link trên trang đăng nhập bằng email admin. Menu Gửi link đăng nhập không gửi cho dòng ADMIN |

### L7. Calendar, Meet

| Tình huống | Làm |
|---|---|
| Học viên chưa có link Meet | Sự kiện tạo trong khoảng 5 phút sau khi đặt (trừ giờ yên tĩnh 22:00 đến 07:00). Gấp: menu **Công cụ kỹ thuật → Calendar: tạo sự kiện đang chờ ngay** |
| Thông báo `CALENDAR_FAILED`, `CALENDAR_BATCH_FAILED` | Menu 2. Gửi link Meet tay cho học viên và tutor. Sửa xong: menu Calendar tạo ngay |
| Học viên bị bắt chờ duyệt vào Meet | Tutor bấm cho vào. Lặp lại nhiều: CONFIG `MEET_MODE = TUTOR_ROOM` và điền `meet_room` cho tutor |

### L8. Dữ liệu, hệ thống

| Tình huống | Làm |
|---|---|
| Lỡ xoá hoặc đổi tên tab | Đổi lại đúng tên, hoặc **Tệp → Nhật ký phiên bản** khôi phục |
| Lỡ sửa sai nhiều ô | **Tệp → Nhật ký phiên bản**, hoặc mở bản sao đêm trong thư mục Backup, chép lại dòng đúng |
| Thông báo `SYSTEM_ERROR` | Chụp email gửi coder; chạy menu 2 |
| Menu 2 báo thiếu trigger | Menu 3 (chủ file) |
| Menu 2 báo còn file MailFix.gs | Trình soạn Apps Script: file `MailFix.gs` → ba chấm → **Xoá** |
| Menu 2 báo (LƯU Ý) tài khoản đang chạy khác `ADMIN_EMAIL` | Menu 3 và Triển khai phải làm bằng tài khoản chủ hệ thống |
| Trang web báo bảo trì | CONFIG `MAINTENANCE_MODE`; menu **Bảo trì: tắt** |
| Thông báo `ARCHIVE_FAILED`, `PURGE_CHECK` | Phần J4. Menu **Lưu trữ: xem tình trạng** |
| Trang chậm | Menu **Đo tốc độ**. BOOKINGS quá 15.000 dòng: kiểm lưu trữ đang bật |
| Một key hiện 2 dòng ở EMAIL_TEMPLATES hoặc CONTENT | Menu 2 báo; chạy menu 1: gộp thành một dòng, chữ anh sửa được giữ; chữ bị bỏ lưu đủ ở ACTIVITY_LOG `TEMPLATE_DEDUPE_TEXT` (Phần F, có cách lấy lại từng bước) |
| Mã QR không hiện trên trang đăng ký | Kiểm CONFIG `BANK_QR_IMAGE` (trống = không hiện), chạy menu 2 xem dòng `BANK_QR_IMAGE` (sai link, file không mở được, quá 300 KB, không phải ảnh); mở trang lại sau vài phút (lỗi được nhớ ngắn) |
| Đã thay ảnh QR mà trang còn hiện ảnh cũ | Chạy menu 2, hoặc menu **Email → Làm mới ảnh QR chuyển khoản**, hoặc sửa tay ô `BANK_QR_IMAGE`, `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER`: ảnh mới hiện ngay. Không làm cách nào thì tới 30 phút (B11). Đổi LINK ở `BANK_QR_IMAGE` cũng hiện ngay |
| Muốn xem hôm nâng cấp đã đổi gì | Tab `RELEASE_LOG`, email "Tóm tắt cập nhật", menu **Phát hành: xem thay đổi của bản này** |
| Hộp thoại menu 1 sau nâng cấp có dòng "CHÚ Ý QUAN TRỌNG", "CẢNH BÁO", "CÒN DỞ" hoặc "TIẾP TỤC giao tóm tắt" | L9 |
| Cần dòng cũ (tranh chấp) | Menu **Lưu trữ → mở file**, tab cùng tên |
| Cập nhật phiên bản code | `HUONG_DAN_PHAT_HANH.md` |

### L9. Hộp thoại menu 1 sau khi nâng cấp phiên bản: các dòng cần đọc

Menu 1 chạy lại cùng phiên bản khi mọi việc đã xong thì im lặng (chỉ thêm một dòng `SETUP_RUN` vào ACTIVITY_LOG; lần chạy lại đầu tiên còn có thể nâng mốc mã thông báo ở META cho kịp lượt trước, I155). Những dòng dưới đây là dấu hiệu còn việc cần đọc hoặc làm.

| Dòng trong hộp thoại | Nghĩa | Làm gì |
|---|---|---|
| **CHÚ Ý QUAN TRỌNG: mẫu email ... có nhiều dòng nói KHÁC NHAU về ô active** | Mẫu email từng có dòng trùng nói khác nhau về bật hay tắt. Đã giữ trạng thái của dòng CUỐI (đúng cái hệ thống đang làm trước khi gộp) | Mở EMAIL_TEMPLATES, kiểm ô `active` của mẫu đó đúng ý anh (bật hay tắt); sửa nếu cần |
| **CẢNH BÁO: KHÔNG gộp key trùng ...** | Sao lưu trước cập nhật hỏng, nên menu 1 để nguyên dòng trùng vì gộp sẽ bỏ chữ anh | Chạy **Phát hành: sao lưu ngay** (thành công), rồi chạy lại menu 1 |
| **CẢNH BÁO: gộp dở ...** | Lượt gộp key trùng bị ngắt giữa chừng; dòng đầu có thể đã được ghi đè; chữ bị bỏ đã lưu ở ACTIVITY_LOG | Chạy lại menu 1 để gộp nốt; nếu cần chữ cũ, làm theo Phần F ("Lấy lại chữ bị bỏ khi gộp") |
| **CẢNH BÁO: khoá CONFIG "K" có 2 dòng chỉ khác nhau ở dấu cách hoặc ký tự vô hình** (thêm câu **CHÚ Ý** nếu dòng đang dùng mang mặc định hoặc trống trong khi dòng kia có giá trị khác) | Hai dòng CONFIG coi như một khoá. Hệ thống KHÔNG xoá, KHÔNG đoán, KHÔNG tự đổi giá trị; dùng dòng CUỐI trong các dòng có khoá sạch (dòng chỉ khác ở ký tự vô hình chỉ là dự phòng: nếu nó nằm sau khoá sạch thì dòng khoá sạch vẫn được dùng; câu báo nêu đúng số hàng). Nếu có câu CHÚ Ý thì giá trị anh đã nhập nhiều khả năng nằm ở dòng KHÔNG được dùng | Làm theo câu trong dòng: chép giá trị đúng sang dòng đang có hiệu lực (hàng được nêu trong dòng, thường là dòng cuối), rồi xoá dòng thừa. Menu 2 cũng báo cho tới khi hết trùng |
| "Sửa khoá CONFIG có dấu cách thừa ..." | Ô khoá có khoảng trắng thừa (hoặc ký tự vô hình) đã được làm sạch, giá trị giữ nguyên | Không cần làm gì |
| **CÒN DỞ (...)** | Một hay nhiều đường giao tóm tắt (nhật ký RELEASE, tab RELEASE_LOG, thông báo, email, dòng MAIL_LOG) chưa xong, thường vì hệ thống đang bận. Bản ghi được giữ an toàn | Chạy lại menu 1 (cùng phiên bản) hoặc chờ job mỗi giờ; không cần làm gì thêm |
| **TIẾP TỤC giao tóm tắt cập nhật bản ...** | Lần chạy này làm nốt phần còn thiếu của lần trước; phần đã xong không làm lại | Đọc các dòng dưới nó; xong thì lần sau menu 1 im lặng |
| "CHƯA gửi được email tóm tắt cập nhật (lần thử k/5)" | Google từ chối hoặc lỗi gửi thư; thử lại tự động ở lần chạy kế tiếp, tối đa 5 lần | Không cần làm gì; tóm tắt đầy đủ ở tab `RELEASE_LOG`. Hết 5 lần anh nhận thông báo `MAIL_FAILED` |
| "Email tóm tắt: lượt gửi trước bị ngắt hoặc đang chạy song song, không rõ đã gửi chưa; KHÔNG gửi lại" | Một lượt chạy nhận việc gửi rồi bị ngắt: email có thể đã hoặc chưa đi (hiếm: email vẫn tới mà thông báo này vẫn có, và dòng MAIL_LOG của email đó không được ghi, chỉ lệch số đếm hạn mức trong ngày). Hệ thống không gửi lại để khỏi gửi hai lần và tạo MỘT thông báo `MAIL_FAILED` | Kiểm hộp thư `ADMIN_EMAIL`; không thấy thì đọc tóm tắt ở tab `RELEASE_LOG` (mọi mục của tóm tắt, bằng tiếng Việt) |
| "Một lượt chạy khác đã giao (hoặc đang giao) tóm tắt này nên lượt này không làm gì thêm" (đầu phần tóm tắt) | Có hai lượt chạy gần nhau (menu 1 và job mỗi giờ, hoặc hai lần menu 1); lượt đến sau không giao lại, nên không có email, thông báo hay dòng RELEASE thứ hai | Không cần làm gì; xem tab `RELEASE_LOG` và thông báo `RELEASE_NOTES` |
| "CHƯA ghi được nhật ký RELEASE / tab RELEASE_LOG / thông báo (hệ thống đang bận)" | Khoá bận lúc ghi | Chạy lại menu 1 hoặc chờ job mỗi giờ |
| "LƯU Ý: chưa lập được tóm tắt cập nhật ..." | Lỗi bất ngờ khi dựng tóm tắt; bản ghi được giữ, thử lại tối đa 5 lần rồi báo admin bằng email lỗi | Không ảnh hưởng dữ liệu; nếu cứ lặp lại, chụp hộp thoại gửi coder |
| "CẢNH BÁO: ... mục đo KHÔNG lưu hết được" | Quá nhiều mục (hơn 400, hoặc hết chỗ trong Script Properties) nên một phần việc đo không có trong tóm tắt | Dữ liệu vẫn đúng. Đối chiếu bằng ACTIVITY_LOG (`SETUP_RUN`) và các tab CONFIG, CONTENT, EMAIL_TEMPLATES |
| "CẢNH BÁO: chưa sao lưu được trước cập nhật" | Không tạo được bản sao vào thư mục Releases | **Dừng.** Chạy **Phát hành: sao lưu ngay**, thành công rồi mới chạy lại menu 1 |

Những gì CHƯA kiểm trên Google thật liên quan phần này: khoá thật khi hai người cùng chạy, giới hạn 6 phút của menu 1, và việc ghi nhiều khoá Script Properties cùng lúc có nguyên tử không. Bộ mô phỏng đã thử cắt ngang ở mọi lời gọi dịch vụ (không bao giờ hai email từ một bản ghi tóm tắt; bấm menu 1 hai lần thật sát nhau thì có thể sinh hai bản ghi, BL174; chi tiết `PROGRESS.md` mục 5R).

## Phần M. Đăng nhập Google cho admin

Admin đăng nhập bằng tài khoản Google, không cần link email. Cần một dự án Apps Script **phụ** tên "thaiput Google login": nó hỏi Google ai đang đăng nhập trình duyệt, ký kết quả bằng khoá bí mật chung, rồi chuyển sang trang chính. Dự án phụ không đọc, không ghi Sheets, không gửi email. Làm 1 lần, khoảng 15 phút, bằng tài khoản chủ hệ thống (admin@).

### M1. Cài lần đầu

1. Trang web chính đã Triển khai, ô CONFIG `WEBAPP_URL` có link `/exec` đúng.
2. Vào script.google.com bằng admin@ → **Dự án mới**. Bấm tên "Dự án không có tiêu đề", đổi thành `thaiput Google login`.
3. File `Mã.gs` (hoặc `Code.gs`): chọn hết, xoá, dán toàn bộ file `GoogleLogin.gs` coder gửi. **Lưu**.
4. Bánh răng **Cài đặt dự án** → tick **Hiện tệp kê khai "appsscript.json" trong trình soạn thảo**. Quay lại trình soạn, mở `appsscript.json`, chọn hết, dán file `appsscript.json` của dự án phụ (file nhỏ, có `USER_ACCESSING`). **Lưu**. Không dán nhầm `appsscript.json` của dự án chính.
5. File Sheets của hệ thống: menu **thaiput → Công cụ kỹ thuật → Đăng nhập Google: tạo khoá bí mật (chủ file)**. Hộp thoại hiện 2 dòng `GOOGLE_LOGIN_SECRET = ...` và `MAIN_URL = ...`. Chép lại (không gửi qua email, Zalo). Đã có khoá thì hệ thống hỏi trước khi tạo khoá mới (khoá mới làm khoá cũ hết hiệu lực).
6. Dự án phụ: **Cài đặt dự án** → kéo xuống **Thuộc tính tập lệnh** → **Thêm thuộc tính tập lệnh** 2 lần:
   * Thuộc tính `GOOGLE_LOGIN_SECRET`, giá trị là chuỗi dài ở bước 5;
   * Thuộc tính `MAIN_URL`, giá trị là link `/exec` của trang chính.
   **Lưu thuộc tính tập lệnh**.
7. Dự án phụ: **Triển khai → Triển khai mới** → bánh răng **Chọn loại** → **Ứng dụng web**:
   * Mô tả: `Google login 1`;
   * Thực thi với tư cách: **Người dùng truy cập ứng dụng web**;
   * Ai có quyền truy cập: **Bất kỳ ai có Tài khoản Google**.
   Bấm **Triển khai**, cấp quyền khi Google hỏi. Chép **URL ứng dụng web** (kết thúc `/exec`).
8. File Sheets, tab CONFIG: `GOOGLE_LOGIN_URL` = link ở bước 7; `GOOGLE_LOGIN_ROLES` = `ADMIN`. Chờ 1 phút.
9. Menu 2: dòng "Đăng nhập Google cho admin đã cài".
10. Thử: mở trang đăng nhập (link `/exec?page=login` hoặc nút Đăng nhập) → bấm **Admin: đăng nhập bằng tài khoản Google**. Thẻ mới mở trang dự án phụ. Lần đầu Google hỏi cấp quyền xem địa chỉ email: chọn đúng admin@, bấm **Cho phép** (Google có thể hiện "Google chưa xác minh ứng dụng này": bấm **Nâng cao** → **Đi tới thaiput Google login**, vì đây là dự án của chính tổ chức). Trang hiện email đang đăng nhập và nút **Tiếp tục**: bấm trong 2 phút. Trang quản trị mở trong thẻ đó.
11. Lưu dấu trang của thẻ trang quản trị (link `/exec`). Đăng nhập Google mở trang quản trị ở link `/exec`, không ở trong Google Sites: trình duyệt giữ phiên riêng cho trang nhúng trong Sites.
12. Sau 1 tuần chạy ổn: CONFIG `ADMIN_LINK_LOGIN = FALSE` (tắt link email cho admin). Muốn để dự phòng: giữ TRUE và đặt `ADMIN_LINK_MAX_USES = 1`.

### M2. Khi nào phải làm lại

| Việc | Làm lại bước |
|---|---|
| Tạo khoá bí mật mới | 5, 6 (dán khoá mới vào dự án phụ) |
| Link `/exec` của trang chính đổi (tạo bản triển khai mới thay vì sửa bản cũ, chuyển hệ thống) | Sửa `MAIN_URL` ở bước 6 |
| Coder gửi `GoogleLogin.gs` hoặc `appsscript.json` dự án phụ mới | 3, 4, rồi **Triển khai → Quản lý các lần triển khai** → bút chì → **Phiên bản mới** → **Triển khai**; mở link dự án phụ 1 lần để cấp quyền lại |
| Cho tutor đăng nhập bằng Google | `GOOGLE_LOGIN_ROLES = ADMIN,TUTOR` |

### M3. An toàn

* Khoá bí mật chỉ nằm trong Script Properties của 2 dự án, không nằm trong Sheets. Người ngoài không mở được dự án nên không đọc được khoá.
* Mỗi lần Tiếp tục chỉ dùng được 1 lần, hạn 2 phút. Chữ ký sai không ghi Sheets, không chặn admin thật.
* Email Google phải trùng một dòng USERS vai trò ADMIN, `status = ACTIVE`. Không trùng: từ chối, ghi nhật ký `GOOGLE_LOGIN_DENIED`.
* Đăng nhập bằng Google cũng gửi email "Có đăng nhập mới" cho admin.

## Phần N. Việc mới ở 8.1.10

### N0. Thứ tự nâng cấp

1. Dán `appsscript.json`, `Code.gs`, `Index.html`, **Lưu**.
2. F5 Sheets, chạy **menu 1** bằng tài khoản chủ hệ thống; Google hỏi cấp quyền thì **Cho phép**, rồi chạy lại menu 1.
3. Sau đó mới tới menu 2, **Triển khai phiên bản mới** và các bước khác.

Các bước đầy đủ: `HUONG_DAN_PHAT_HANH.md` mục 3B, 3C.

### N1. Đặt giá, mở bán gói mới, tắt bán gói cũ

1. Mở tab **PACKAGES**. Có dòng `PASS_10`, `PASS_20` (menu 1 thêm, `price_vnd` 0, `active` TRUE).
2. Điền giá thật vào ô `price_vnd` của hai dòng. Giá 0 thì web chỉ hiện nút Zalo, không đăng ký được.
3. Kiểm `active` là `TRUE` (đang bán).
4. Ngừng bán gói cũ: ghi `FALSE` ở ô `active` của `PASS_2W`, `PASS_1M`. Học viên đã mua giữ nguyên quyền lợi (không giới hạn buổi, giữ hạn, bù +1 ngày); đăng ký đang chờ vẫn duyệt được.
5. Chạy **menu 2**: không có dòng LỖI gói.
6. Mở trang đăng ký: hai gói mới hiện giá và dòng mô tả số buổi trong số ngày.

### N2. Mở và đóng giờ cho tutor trên web

1. Mở trang web, đăng nhập bằng email admin.
2. Tab **Tutor** → bấm tên tutor → mục **Lịch dạy**: bốn tuần (tuần trước, tuần này, tuần sau, tuần sau nữa; từ 8.2.4). Giờ xa hơn thì chờ tới tuần đó, hoặc tutor tự mở.
3. Màu ô theo chú thích: Trống, Đang mở, Có học viên, Chờ duyệt huỷ, Khoá.
4. Chạm ô **Trống** để mở, ô **Đang mở** để đóng. Chọn nhiều ô được.
5. Bấm **Xác nhận** → đọc hộp xác nhận → **Xác nhận**.
6. Ô nào bị từ chối hiện trong khung đỏ trên lưới, kèm lý do.

Luật: chỉ giờ chưa bắt đầu; mở được cả sau hạn chốt và giờ `BLOCKED` không còn buổi giữ; chỉ đóng được giờ đang mở không có học viên (giờ có học viên: dùng **Đổi tutor** hoặc **Huỷ buổi**); giờ chờ duyệt huỷ phải quyết ở AVAILABILITY trước; tutor đã DISABLED không mở đóng được. Nhật ký ghi `AVAIL_ADMIN_OPEN`, `AVAIL_ADMIN_CLOSE` kèm email admin. Tutor nhận một email cho mỗi lần lưu có thay đổi. Tutor không tự làm được việc này sau hạn.

### N3. Xử lý xin huỷ sau hạn

1. Nhận thông báo `TUTOR_CANCEL_REQUEST` (email), hoặc trang quản trị bấm ô **Tutor xin huỷ**.
2. Hỏi tutor lý do. Xem giờ đó có học viên không (tin nhắn thông báo ghi rõ).
3. Ở tab **AVAILABILITY**, dòng đỏ, chọn ở cột `admin_decision`: `Duyệt, tự chọn tutor thay`, `Duyệt, chỉ định tutor thay` (ghi mã tutor ở `admin_note` trước), `Duyệt, huỷ buổi`, hoặc `Từ chối`. Bảng kết quả và lương: K7.
4. Đọc cột `outcome` để chắc việc đã xong.
5. Quyết trước giờ học ít nhất 3 giờ, không thì hệ thống tự Từ chối.
6. Sau giờ học, nếu đã từ chối mà tutor không dạy: BOOKINGS `admin_action = Vắng tutor`.

## Phần O. Email tổng hợp trưa và tối (từ 8.1.11)

**Gửi cho ai, mấy email.** Chỉ `ADMIN_EMAIL`, chỉ tiếng Việt; học viên và tutor không nhận. Tiêu đề nói số việc đáng chú ý nhất. Cuối thư có nút mở trang quản trị. Mỗi mốc **đúng một email tổng hợp**, tối đa hai email tổng hợp một ngày, dù có bao nhiêu sự kiện.

**Email rời vẫn gửi ngay như trước.** Giới hạn hai email chỉ áp cho email tổng hợp. Loại sự kiện có kênh `EMAIL` ở tab NOTIFY_RULES (đăng ký mới, tutor xin huỷ, lỗi hệ thống và các việc Khẩn khác) vẫn gửi một email riêng ngay khi xảy ra, ví dụ 5 đơn đăng ký là 5 email. Muốn loại nào chỉ nằm trong email tổng hợp thì đổi kênh của loại đó thành `DIGEST` (Phần J).

**Khoảng thời gian cắt ở giờ, không theo lúc job chạy.** Email trưa (`DIGEST_NOON_HOUR`, 12:00) gồm việc **sau 21:00 hôm trước đến 12:00 hôm nay**. Email tối (`DIGEST_HOUR`, 21:00) gồm việc **sau 12:00 đến 21:00 hôm nay**. Job chạy mỗi giờ nên thư tới trong khoảng một giờ sau mốc; việc xảy ra lúc 12:30 vẫn thuộc email tối dù thư trưa gửi lúc 12:47. Việc sau 21:00 vào email trưa hôm sau. Đầu thư ghi rõ khoảng. Lỡ cả một lượt (job không chạy) thì lượt sau gồm cả phần lỡ và ghi "kèm N sự kiện sớm hơn". Đổi giờ hay tắt một lượt bằng -1 không làm mất hay lặp việc nào.

**Việc quan trọng (được liệt kê, một mình đủ để gửi):** mọi thông báo mức Khẩn, Cần xử lý; đăng ký, duyệt, từ chối; huỷ, đổi tutor, xin huỷ và quyết định; kết quả bất thường, học viên báo lỗi hay kháng cáo, admin chọn hay đổi kết quả, lỗi kỹ thuật, vắng; cộng và rút ngày bù; admin mở đóng giờ, khoá mở tài khoản, bảo trì; thư bị bỏ vì gần hết hạn mức; **sửa tay ô ảnh hưởng tiền, lương**: cột `status`, `tutor_id`, `date`, `slot`, `tech_fault`, `tech_decided_at`, `payroll_override`, `result_at`, `result_by`, `rate_vnd`, `price_vnd`, `amount_vnd`, `comp_days`, `comp_days_admin`, `end_date`, `sessions_total`, `days`, `sessions`, mọi ô của PAYMENTS, và các ô CONFIG về tiền (`PAYROLL_STATUSES`, thông tin ngân hàng, ảnh QR, `ADMIN_EMAIL`).

**Việc thường (không đưa vào thư):** đặt buổi, tutor xác nhận Hoàn thành, gói tự kích hoạt hay hết hạn đúng luật, tutor tự mở đóng giờ, sửa tay ô khác, thêm hoặc bỏ gói, gửi marketing, "Đã xử lý (giữ nguyên)", xoá dữ liệu test, xoá users, việc kỹ thuật. Chỉ có việc thường thì **không gửi**. Danh sách loại thông báo thường chỉnh ở `DIGEST_ROUTINE_EVENTS`.

**Khi nào không gửi.** Không có việc quan trọng và không có việc chờ thật (đăng ký, tutor xin huỷ, buổi đang xem xét, buổi kỹ thuật chưa chọn lỗi, buổi kẹt). Buổi đang chờ tutor chọn kết quả không phải việc của admin. Thông báo chưa đọc không làm email được gửi. Việc chờ cũ mà không có gì mới chỉ nhắc ở email tối.

**Cố ý không đưa vào email** (vẫn có trong ACTIVITY_LOG): trả lại mã dòng bị sửa tay (`ID_EDIT_REVERTED`, `ID_RESTORED`); đóng buổi cũ quá hạn (`TECH_EXPIRED`, `OLD_NOT_COMPLETED`); đăng nhập, thoát, link đăng nhập (`LOGIN`, `LOGOUT`, `LOGOUT_ALL`, `LOGIN_LINK_SENT`, `LOGIN_LINK_RESENT`, `SESSIONS_REVOKED_DISABLED`, `GOOGLE_LOGIN_DENIED`, `GOOGLE_LOGIN_SECRET_CREATED`); thao tác chỉ đọc hay gửi thử (`NOTIF_READ`, `REPORT_REFRESHED`, `COMP_DRY_RUN`, `MAIL_PREVIEW`, `MAIL_TEST`, `MARKETING_TEST`, `MONTH_EXPORTED`); việc thường của admin và người dùng (`PACKAGE_ADDED`, `PACKAGE_REMOVED`, `MARKETING_SENT`, `ADMIN_MARK_DONE`, `DATA_RESET`, `DATA_RESET_STARTED`, `USERS_DELETED`, `AVAIL_OPEN`, `AVAIL_CLOSE`, `PROFILE_UPDATED`, `CONTENT_REFRESHED`, `BANK_QR_REFRESH`, `MAIL_TEMPLATE_OFF`, `TUTOR_DEADLINE_MOVED`, `SHEET_CHANGE`); bị từ chối quyền (`FORBIDDEN_CANCEL_ATTEMPT`, `FORBIDDEN_RESULT_ATTEMPT`, `FORBIDDEN_ROLE`); việc nền, số đo, lịch và thư (`CALENDAR_QUEUE`, `CALENDAR_ADMIN_GUEST_FAILED`, `CALENDAR_CREATE_FAILED`, `CALENDAR_PATCH_FAILED`, `CALENDAR_REMOVE_FAILED`, `MAIL_FALLBACK`, `JOB_SLOW`, `SPEED_TEST`, `BACKUP_DONE`: sao lưu đêm hỏng thì có thông báo lỗi riêng); lưu trữ, nâng cấp, chuyển hệ thống, thử tải (`ARCHIVED`, `ARCHIVE_FILE_CREATED`, `ARCHIVE_FOLDER_CREATED`, `ARCHIVE_RECOVER`, `PURGE_RECOVERED`, `RELEASE_BACKUP`, `SETUP_RUN`, `SIM_NOW`, `ENV_PRODUCTION`, `PACKAGE_MIGRATED`, `TEMPLATE_DEDUPE`, `TRIGGERS_CREATED`, `TRIGGERS_STOPPED`, `EVENTS_DETACHED`, `EVENTS_RECREATED`, `SYSTEM_IMPORTED`, `SYSTEM_MOVE_PREPARED`, `LOADTEST_OFF`, `LOADTEST_ON`, `LOADTEST_SEED`); việc đã được dòng khác nói (`PACKAGE_RECOMPUTED`, `TEMPLATE_DEDUPE_TEXT`, `BOOKING_MOVED_PKG`, `COMP_NO_DAYS`).

**Đọc từ trên xuống.**

1. **Việc cần xử lý**: tutor xin huỷ, đăng ký chờ duyệt, buổi đang xem xét, buổi kẹt chờ đổi tutor, buổi kỹ thuật chưa chọn lỗi. Số việc ở đầu thư và ở tiêu đề bằng đúng số "Việc đang chờ" trên trang quản trị; mỗi buổi đúng một lần; mỗi dòng có link mã (BK, S, T, R, SP, AV) tới đúng dòng Sheets.
2. **Thông báo chưa đọc**: mức Khẩn và Cần xử lý chưa đọc, không tính là việc chờ. Thông báo cũ hơn 7 ngày chỉ đếm theo loại, kèm link. Đọc xong thì bấm **Đã đọc hết** trên trang quản trị để email gọn lại.
3. **Số liệu** buổi học hôm nay, và **Cảnh báo** khi có: thư bị bỏ vì gần hết hạn mức, ô tiền, lương bị sửa tay (theo tab và người sửa).
4. **Sự kiện**, mức nặng trước: mỗi sự kiện **một dòng** (việc, thứ ngày giờ, tutor, học viên, mã BK bấm được). Việc đã nằm ở hai mục trên không lặp lại.

**Email dài.** Gmail giấu phần sau của thư quá khoảng 102 KB, nên thư được giữ dưới 100.000 byte: trước hết rút gọn mỗi dòng; vẫn dài thì xếp việc cần xử lý (khi quá nhiều chỉ còn mã, gộp theo loại) và mức nặng trước, phần còn lại ghi **"Còn N sự kiện"** theo từng loại kèm link tab NOTIFICATIONS. Không chia nhiều email. Link lấy lại lúc gửi theo mã; sắp xếp tab **sau** khi thư đã đi thì link trong thư cũ có thể lệch dòng (tìm theo mã). Dòng đã lưu trữ ghi "không còn trong bảng".

**Gửi hỏng** (hết hạn mức, địa chỉ lỗi): sự kiện giữ nguyên, giờ sau gửi lại, vẫn một email. Hỏng tới hết ngày thì email trưa hôm sau gồm luôn phần đó. Tắt mẫu `ADMIN_DIGEST` (cột `active`) là tắt cả hai lượt. Mẫu đã sửa vẫn chạy (biến `date, day, count, todo_count, headline, period, period_title, summary_html, table_html, sheet_link, admin_url`).

## Phần P. Đọc báo cáo tháng và làm payslip

### P1. Từng bước

1. Ngày 2 hoặc 3 hằng tháng, sau khi mọi buổi cuối tháng đã qua 72 giờ: menu **thaiput → Báo cáo → Báo cáo tháng trước**. Tab `REPORT_MONTH` **chỉ làm mới khi bấm menu này** (hoặc Làm mới báo cáo tháng này); kết quả đổi sau đó thì bấm lại. Ô C1 ghi giờ cập nhật. Chữ gõ trong bảng bị ghi đè; ghi chú của admin chỉ giữ ở cột **Ghi chú của admin** và các cột bên phải, theo đúng dòng. Đừng sửa ô A1 và ô tiêu đề "Tutor". **Làm payslip xong thì tạo bản sao tab**.
2. Nếu có dòng **CHƯA NÊN CHỐT LƯƠNG**: xử lý hết (chọn kết quả, quyết buổi đang xem xét, chọn lỗi buổi kỹ thuật, đổi tutor hoặc huỷ buổi kẹt) rồi bấm menu lại. Dòng **CHƯA CÓ ĐƠN GIÁ**: điền `rate_vnd` ở tab USERS.
3. Đọc mục **Buổi đặc biệt** theo từng tutor. Mỗi dòng có mã BK (bấm mở đúng dòng BOOKINGS), có hay không tính lương, số tiền, lý do, ai quyết, lúc nào, ghi chú admin.
4. Đọc mục **Buổi tháng trước được ghi hoặc đổi kết quả trong tháng này**: so với payslip tháng trước; chênh lệch thì bù hoặc trừ vào kỳ này.
5. Payslip của tutor = **Thành tiền** ở bảng. Chi tiết từng buổi xem ở file xuất dữ liệu (P3), tab `BUOI_HOC`, lọc theo `tutor_id`.

Bảng có cột **Dạy thay (có lương)** và **Mất do xin huỷ** (buổi tutor xin huỷ được duyệt). Đơn giá là giá **hiện tại** ở USERS: đổi giá giữa tháng thì chạy báo cáo trước khi đổi. Báo cáo chỉ đọc dữ liệu.

### P3. Xuất dữ liệu thô

Menu **Báo cáo → Xuất dữ liệu thô tháng này / tháng trước**, hoặc trang quản trị tab Báo cáo, nút **Xuất dữ liệu tháng**. Một file Sheets riêng trong thư mục Export (`EXPORT_FOLDER_ID`), bốn tab phẳng `BUOI_HOC`, `TUTOR`, `DOANH_THU`, `GOI_HOC`, không màu, không công thức. Xuất lại cùng tháng thì ghi đè đúng file. Tổng khớp `REPORT_MONTH`. Buổi đã lưu trữ thì file báo số KHÔNG đủ.

### P2. Ý nghĩa từng lý do

| Lý do | Loại lỗi | Lương |
|---|---|---|
| Buổi hoàn thành | | Có |
| Học viên vắng hoặc lỗi kỹ thuật học viên | Của học viên | Có |
| Tutor vắng hoặc lỗi kỹ thuật tutor | Chủ quan của tutor | Không |
| Đang xem xét | Chưa xác định | Tạm giữ, quyết trước khi chốt |
| Hết 72 giờ không cập nhật kết quả | Chủ quan của tutor | Không |
| Kỹ thuật, lỗi khách quan | Khách quan | Có |
| Kỹ thuật, lỗi phía học viên | Của học viên | Có |
| Kỹ thuật, lỗi phía tutor | Chủ quan của tutor | Không |
| Kỹ thuật chưa chọn lỗi | Chưa xác định | Không (tạm), chọn lỗi trước khi chốt |
| Không hoàn thành (dữ liệu cũ) | Chủ quan của tutor | Không |
| Admin huỷ sau hạn huỷ hôm trước (tính Huỷ muộn: trừ lượt, không cộng ngày; kèm lý do ghi và người huỷ) | Chưa xác định (dữ liệu không nói lỗi của ai: đọc lý do) | Không |
| Học viên tự huỷ muộn (chỉ dữ liệu cũ) | Của học viên | Không |
| Huỷ muộn, không còn nhật ký người huỷ | Chưa xác định | Không |
| Học viên huỷ đúng hạn | Của học viên | Không (không vào mục đặc biệt) |
| Admin huỷ (kèm lý do ghi) | Phía trường | Không |
| Huỷ do tutor xin huỷ được duyệt | Chủ quan của tutor | Không |
| Huỷ do tài khoản tutor bị khoá | Phía trường | Không |
| Huỷ vì không có tutor, không thấy yêu cầu xin huỷ | Chưa xác định, kiểm lại | Không |
| Chưa có kết quả; đang chờ đổi tutor | Chưa xác định | Chưa, đừng chốt |
| Chuyển tutor khác (dòng của tutor cũ): do xin huỷ; do khoá; do admin đổi | Chủ quan; phía trường; phía trường | Không |

Ghi chú thêm có thể đi kèm: dạy thay; kết quả do admin chọn hoặc đổi (kèm trạng thái trước); lỗi đổi nhiều lần; sửa tay trong Sheets; **CẦN ĐỐI CHIẾU**; tutor đang xin huỷ; cột `payroll_override` ghi khác nhưng không làm đổi lương.

**Sửa tay ảnh hưởng lương** (cột `status`, `tutor_id`, `tech_fault`, `payroll_override`, `date`, `slot`, `result_at`, `result_by`, `tech_decided_at` của BOOKINGS): sửa một ô thì dòng lý do ghi ô, giá trị cũ và mới, người sửa. Dán, kéo xuống hay dán đè cả dòng (nhiều ô một lần) thì mọi buổi bị chạm vào mục Buổi đặc biệt với vùng ô và chữ CẦN ĐỐI CHIẾU: Google không cho biết giá trị trước đó, mở **Tệp → Nhật ký phiên bản** nếu cần. Nhật ký sửa nhiều ô ghi trước 8.1.11 không có mã buổi nên suy theo số dòng (dòng có thể đã dịch). Buổi được lương mà trống `result_by` hoặc `result_at` cũng ghi CẦN ĐỐI CHIẾU. Giới hạn: nếu nhật ký của lần sửa không ghi được (hàng chờ đầy) và ô người ghi còn chữ cũ thì không nhận ra.

Cột **Ghi chú admin** hiện chữ người viết ở `admin_note` (hoặc ghi chú gõ trên web); chưa ai viết gì thì hiện dòng hệ thống ghi việc admin đã làm.

"**Không còn nhật ký**": nhật ký giai đoạn đó đã chuyển sang file lưu trữ (Phần B13), hệ thống không đoán. Đổi tutor do admin hoặc khoá tài khoản trước mốc đó có thể không hiện dòng của tutor cũ.

## Phần Q. Nhắc học viên và nhắc tutor (từ 8.1.12)

### Q1. Học viên: sắp hết lượt, sắp hết hạn

| Lý do | Khi nào | Email |
|---|---|---|
| Sắp hết lượt (gói có số buổi) | Còn từ `LOW_SESSIONS_NOTICE` (2) lượt chưa đặt trở xuống; Trial: còn 1 | `LESSONS_LOW` |
| Sắp hết hạn | Còn từ `EXPIRY_NOTICE_DAYS` (3) ngày trở xuống | `EXPIRY_SOON` |
| Cả hai cùng lúc | | `LESSONS_LOW_EXPIRY` (một thư) |

* Email gửi buổi sáng (việc hằng ngày lúc khoảng 06:00), **mỗi gói mỗi lý do một lần**. Huỷ rồi đặt lại, được trả lượt rồi lại hết: không gửi lần hai. Hạn gói được đẩy ra (bù ngày, sửa tay) tới còn từ `EXPIRY_NOTICE_DAYS` ngày trở lên thì tới mốc sẽ nhắc hạn lại theo ngày mới; đổi hạn mà vẫn trong khoảng đã nhắc thì không gửi thêm.
* **Không gửi** khi: đã mua sẵn gói tiếp theo, đang có đơn gia hạn chờ duyệt, tài khoản đang tạm khoá hoặc đã khoá, mẫu bị tắt.
* Trang học viên hiện khung vàng ở đầu trang (còn mấy lượt, hết hạn ngày nào, nút **Gia hạn**) ngay khi đúng điều kiện và tự mất khi không còn đúng.
* Dấu đã gửi: cột `low_notice_at`, `expiry_notice_at` của STUDENT_PACKAGES. Muốn gửi lại thì xoá ô đó.
* Gửi hỏng hoặc gần hết hạn mức thư trong ngày: sáng hôm sau gửi lại.

### Q2. Tutor: ghi kết quả buổi

| Mốc sau buổi | Trang tutor | Email (chỉ tiếng Anh) |
|---|---|---|
| Buổi vừa xong | Dải đỏ nhắc ở đầu trang, banner, tab **Cần xác nhận** | Không |
| Sau 24 giờ (`RESULT_NOTICE_AFTER_HOURS`) | Như trên | `TUTOR_RESULT_DUE`: từng buổi kèm mã và giờ hết hạn |
| Còn 24 giờ tới hạn (`RESULT_LAST_CALL_HOURS`) | Như trên | `TUTOR_RESULT_LAST`: lần nhắc cuối |
| Sau 72 giờ (`RESULT_EXPIRE_AFTER_HOURS`) | Lịch sử ghi "Không tính lương vì không cập nhật kết quả buổi học" | `TUTOR_RESULT_EXPIRED` |
| Học viên báo vắng hay lỗi phía tutor ở buổi tutor chưa chọn | Dải đỏ và banner tới khi trả lời (buổi đã kết thúc) | `TUTOR_STUDENT_REPORT` (tiếng Anh): một thư ngay lúc báo, một thư nhắc khi còn 24 giờ (`RESULT_LAST_CALL_HOURS`) mà chưa trả lời; báo sát hạn thì chỉ một thư |

* Mỗi tutor một thư mỗi lượt, gộp các buổi. Mỗi buổi mỗi mốc một lần (cột `result_mail_at`, `result_mail2_at`, `unpaid_mail_at`).
* Đang **bảo trì** thì không nhắc; mở lại xong mốc được lùi và thư ghi giờ mới.
* **Không nhắc** khi tutor đã chọn, admin đã chọn thay, buổi còn yêu cầu xin huỷ chờ quyết định, tutor bị khoá.
* Buổi đã không lương thì tutor không tự sửa được. Nếu tutor dạy thật: trang quản trị hoặc BOOKINGS cột `admin_action` → **Hoàn thành**.

## Phần R. Kết quả buổi học, xoá user, ẩn dòng, ảnh và Thông báo

### R1. Kết quả buổi học

**Tutor** (từ giờ bắt đầu tới 72 giờ sau giờ kết thúc): Hoàn thành; Vắng học viên / Lỗi kỹ thuật học viên (hỏi xác nhận, cần bằng chứng); Vắng tutor / Lỗi kỹ thuật tutor. Dải đỏ, banner nhắc và các số đếm chỉ tính buổi **đã kết thúc**; buổi đang học vẫn chọn được kết quả và vẫn có nút mở Meet.

**Học viên** (tới 72 giờ sau giờ kết thúc, hoặc sau lúc tutor chọn nếu muộn hơn): **Vắng tutor / Lỗi kỹ thuật tutor**, **Vắng học viên / Lỗi kỹ thuật học viên**, khi buổi chưa có kết quả; **Kháng cáo** khi tutor đã ghi Vắng học viên hoặc Hoàn thành, hay buổi tự hoàn thành (từ 8.2.4). Đều hỏi xác nhận lần hai. Mỗi buổi báo một lần. Buổi admin đã ghi thì không báo được.

* Buổi chưa có kết quả, học viên báo lỗi tutor: ghi Vắng tutor ngay. Tutor được báo bằng email (Phần Q). Tutor trả lời khác thì **Đang xem xét**; không trả lời thì giữ và buổi không tính lương.
* Học viên nhận lỗi về mình (buổi chưa có kết quả): ghi Vắng học viên ngay, không xem xét. Sau đó tutor chọn lỗi tutor thì mới xem xét.
* Kháng cáo: luôn **Đang xem xét**, trạng thái giữ nguyên, lương tạm giữ.

**Đang xem xét:** lương tạm giữ (0), lượt và bù theo trạng thái hiện tại, admin nhận email, báo cáo cảnh báo chưa nên chốt. Admin chọn một kết quả (chọn kết quả đang có là giữ nguyên); cả hai bên nhận email.

**Hết 72 giờ:** `NOT_COMPLETED` với `auto_reason` = `TUTOR_NO_UPDATE`. Trừ lượt, chốt ngày bắt đầu gói, không bù, tutor không lương. Học viên thấy "Hoàn thành", nhận email `LESSON_AUTO_DONE` và trong hạn vẫn kháng cáo được (khi đó Đang xem xét). Dòng Không hoàn thành kiểu cũ đã quá hạn mà admin chưa quyết được menu 1 đổi sang dạng này.

### R2. Admin xóa users

Menu **Người dùng → Admin xóa users** sau khi chọn dòng ở USERS. Xem trước số dòng từng tab, ảnh chuyển khoản và sự kiện lịch, bấm Có, gõ đúng câu xác nhận `XOA <số> USER <môi trường>`. Hệ thống sao lưu trước; sao lưu hỏng thì dừng. Xoá: tài khoản, phiên, ảnh đại diện, giờ rảnh, buổi, khoản thu, gói, đăng ký, thông báo, email, nhật ký của người đó; ảnh chuyển khoản vào thùng rác; sự kiện lịch sắp tới bị gỡ không gửi thư.

Người đã đổi email vẫn được xoá: đơn đăng ký tìm theo email hiện tại, theo mã đơn ghi ở gói và khoản thu, và theo các địa chỉ ghi trong những đơn đó. Địa chỉ nay thuộc người khác thì không xoá gì theo địa chỉ đó. Địa chỉ cũ không có trong đơn nào (thường là tutor) thì dòng ở tab MAIL_LOG còn lại, phải tìm và xoá tay. Mục **CHƯA GẮN ĐƯỢC** ở bản xem trước liệt kê đơn và thư có thể của người này mà hệ thống không chắc: kiểm tay.

Cảnh báo: không hoàn tác trên Sheets; khoản thu cũ mất nên doanh thu đổi; chặn khi là admin, khi email dùng chung, khi tutor còn buổi với học viên không được chọn; file lưu trữ, bản sao lưu, file CSV và file xuất vẫn còn dữ liệu. Bị ngắt giữa chừng: chạy lại menu. Xong thì chạy menu Báo cáo.

### R3. Ẩn dòng cũ

Hệ thống chỉ **ẩn**, không xoá. BOOKINGS đang hiện đủ `HIDE_BOOKINGS_AT` (500) dòng thì ẩn `HIDE_BOOKINGS_COUNT` (200) dòng đầu. AVAILABILITY, NOTIFICATIONS, ACTIVITY_LOG, AUTH, MAIL_LOG, RELEASE_LOG ẩn dòng của các tháng trước. Dòng còn việc chờ không bị ẩn. Xem lại: bôi đen hai số hàng ở hai bên chỗ đứt, chuột phải → **Hiện hàng**. Riêng METRICS chuyển dòng tháng trước sang file lưu trữ.

### R4. Ảnh đại diện và Thông báo

Học viên, tutor tự tải ảnh (tuỳ chọn, không có thì ảnh ẩn danh). Chỉ admin, chính người đó, và người có buổi chung thấy. Mục **Thông báo** trên trang của họ chỉ gồm việc liên quan tới họ, kèm mức ưu tiên. Lời nhắc xác nhận và số chưa đọc của nó mất ngay khi tutor xác nhận trên trang, hoặc khi trang lấy lại dữ liệu và thấy buổi đã được ghi ở nơi khác.
