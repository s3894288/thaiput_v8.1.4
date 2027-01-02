# Hướng dẫn phát hành, cập nhật và quay lui (bản 8.2.4)

*Cập nhật 30/12/2026 (bản 8.2.4). Áp dụng cho STAGING ngay; cho PRODUCTION sau go live (chunk 6). Nguyên tắc đã chốt: không đóng băng hệ thống; giữ hết lịch sử; không bao giờ mất file; sửa lỗi được bất cứ lúc nào khi đang chạy.*

> **02/01/2027:** bản mới nhất là 8.2.6. Từ 8.2.4 đi thẳng tới **mục 3G**.

## Thay đổi so với bản trước (30/12/2026)

* **Mục 3F mới:** lên 8.2.4 từ 8.1.14 hoặc bất kỳ bản 8.2 nào: thứ tự làm, database đổi gì, danh sách kiểm, cách quay lại.

## Thay đổi của bản 8.1.14 (24/12/2026)

* **Mục 3E.4b, 3E.4c mới:** lên 8.1.13 và 8.1.14.
* **Mục 3E mới:** nâng 8.1.11 lên 8.1.12 và nâng thẳng 8.1.9 lên 8.1.12 (kèm cấp quyền).
* **Danh sách kiểm STAGING cho cả 8.1.10, 8.1.11, 8.1.12 gộp một nơi ở mục 3E.5.** Danh sách ở mục 3D.3 đã chuyển vào đó.
* Bản 8.1.12 không thêm quyền; thêm 3 cột (dấu đã gửi thư nhắc), 3 ô CONFIG, 5 mẫu email.

## Thay đổi của bản 8.1.11

* **Mục 3D mới:** nâng 8.1.10 lên 8.1.11 (trang quản trị mới, email tổng hợp trưa và tối, báo cáo lương theo buổi) kèm danh sách kiểm STAGING từng bước. Không thêm quyền, không thêm cột, tab dữ liệu.

## Thay đổi của bản 8.1.10

* **Mục 3B mới:** nâng 8.1.9 lên 8.1.10 (gói 10, 20 buổi, hạn chốt lịch tutor 15:00 thứ Bảy, admin mở đóng giờ).
* **Mục 3C mới:** nâng thẳng 8.1.4 lên 8.1.10, gồm cách quay lại.
* Từ 8.2.5 hệ thống không còn xin quyền kết nối dịch vụ bên ngoài; dán cả `appsscript.json` để bỏ quyền đó.
* **8.2.6 thêm quyền đọc thư Gmail và dịch vụ Gmail** (đã khai trong `appsscript.json`). Dán cả `Code.gs`, `Index.html`, `appsscript.json`, rồi cấp lại quyền NGAY bằng menu 1 TRƯỚC khi rời máy: chưa cấp quyền thì job tự động (nhắc buổi, Calendar, sao lưu) ngừng chạy. Chạy menu **Đo tốc độ** trước khi dán và sau khi triển khai để so sánh.
* Mục 3.4 mục 2: ô `TUTOR_DEADLINE_AT` từ 8.1.10 mặc định `SAT 15`.

Thay đổi của bản 8.1.9 so với 8.1.4 (vẫn đúng cho mục 3A):


* **Mục 3A mới:** nâng từ 8.1.4 lên 8.1.9 từng bước (hệ thống anh đang chạy là 8.1.4), kèm **danh sách việc cần kiểm trước khi nâng** (3A.0), danh sách chính xác những gì đổi trong database (3A.2), cách đọc các dòng cảnh báo trong hộp thoại menu 1 (3A.3) và cách quay lui (3A.4). Sau soát chéo 5R, bước chạy **menu 2 trước menu 1** được thêm vào (để thấy khoá CONFIG trùng và key trùng trước khi menu 1 đụng tới).
* **Menu 1 nay tự tóm tắt mỗi lần đổi phiên bản (8.1.9):** hộp thoại liệt kê thay đổi của mọi bản sau bản đang chạy cộng những gì lượt chạy thật sự làm; ghi vào tab mới `RELEASE_LOG`; gửi một thông báo `RELEASE_NOTES` và một email "Tóm tắt cập nhật" tới `ADMIN_EMAIL`. Menu mới **Cập nhật phiên bản → Phát hành: xem thay đổi của bản này**. Việc giao tóm tắt được ghi bền: khoá bận hay bị ngắt giữa chừng thì hộp thoại ghi "CÒN DỞ" và lần chạy menu 1 kế tiếp (hoặc job mỗi giờ) làm nốt; mỗi bản tóm tắt chỉ gửi email một lần (ngoại lệ hiếm: bấm menu 1 hai lần thật sát nhau, BL174; hoặc, hiếm khi, nếu bị ngắt đúng lúc, anh nhận thông báo `MAIL_FAILED` "có thể đã hoặc chưa gửi" thay cho email, hoặc cả email lẫn thông báo đó). Chạy lại menu 1 cùng phiên bản khi đã giao đủ thì im lặng (chỉ thêm một dòng `SETUP_RUN` ở nhật ký; lần chạy lại đầu tiên còn có thể nâng mốc mã thông báo ở META cho kịp lượt trước, I155).
* **Menu 1 gộp dòng trùng key ở EMAIL_TEMPLATES và CONTENT (8.1.9).** Chữ anh bị bỏ khi gộp được lưu ĐỦ ở ACTIVITY_LOG (hành động `TEMPLATE_DEDUPE_TEXT`; cách lấy lại từng bước: `HUONG_DAN_VAN_HANH.md` Phần F). Ô `active` theo dòng cuối, có dòng "CHÚ Ý QUAN TRỌNG" khi các dòng mâu thuẫn. Mục 3A bước 6 và 7 nói rõ phải đọc lại gì sau đó.
* Ô CONFIG mới `BANK_QR_IMAGE` (ảnh mã QR chuyển khoản, Drive): mục 3A bước 8. Thay file ảnh dưới cùng link thì chạy menu 2 hoặc menu **Email → Làm mới ảnh QR chuyển khoản** để khách thấy ảnh mới ngay (không thì tới 30 phút).
* Mục 2 bước 5: đọc thêm tóm tắt và các dòng "CHÚ Ý QUAN TRỌNG", "CẢNH BÁO", "CÒN DỞ"; mục 3A.4 thêm cách quay lui từ 8.1.9.
* `appsscript.json` KHÔNG đổi từ 8.1.4 lên 8.1.9.

Các thay đổi của bản 8.1.4 so với 8.0.10 (nằm ở bản hướng dẫn 8.1.4, vẫn đúng cho mục 3):

* **Không còn MailFix:** từ 8.1.4 không tạo file MailFix, không tìm và thay sau khi dán `Code.gs`. Còn file `MailFix.gs` cũ trong dự án thì xoá (menu 2 báo LỖI nếu còn).
* **Mục 3:** nâng STAGING từ 8.0.10 lên thẳng 8.1.4, từng bước, kèm việc phải kiểm sau mỗi bước.
* Mục 2: tên menu theo menu gom nhóm (**Cập nhật phiên bản → ...**), thêm bước F5 Sheets, bước Kiểm tra gửi email; menu 3 tạo 8 trigger.
* Mục 4: thêm cách quay lui từ 8.1.4.
* Mục 5: bỏ "Chuyển sang tài khoản mới" (thay bằng menu **Chuyển hệ thống**).
* Mục 6: go live viết lại ở chunk 6; bỏ bước chuyển dữ liệu v6 (menu đã bỏ).

Cách đọc: chữ **đậm** là tên nút hoặc mục menu. `Chữ đơn cách` là tên tab, cột, ô hoặc nội dung gõ đúng từng ký tự. "Menu 1" là **thaiput → 1. Cài đặt lần đầu / cập nhật cấu trúc**, "menu 2" là **thaiput → 2. Kiểm tra hệ thống**, "menu 3" là **thaiput → 3. Tạo lại trigger tự động**. "Trình soạn" là trình soạn Apps Script: trong file Sheets bấm **Tiện ích mở rộng → Apps Script**.

## 1. Năm lớp giữ dữ liệu (không lớp nào tự xoá dữ liệu của lớp khác)

| Lớp | Ở đâu | Giữ bao lâu | Khôi phục thế nào |
|---|---|---|---|
| Lịch sử phiên bản của Google Sheets | Trong file dữ liệu: **Tệp → Nhật ký phiên bản** | Google tự giữ | Chọn mốc giờ → **Khôi phục**, hoặc **Tạo bản sao** để so |
| Bản sao mỗi đêm 02:00 | Thư mục `THAIPUT_V8_<môi trường>/Backup` | 30 bản gần nhất (ô `BACKUP_KEEP`); bản cũ vào thùng rác 30 ngày | Mở bản sao, chép tab cần thiết |
| **Bản sao trước mỗi lần cập nhật** | Thư mục `THAIPUT_V8_<môi trường>_Releases` | **Mãi mãi** (hệ thống không bao giờ dọn) | Như trên |
| File lưu trữ theo năm | Thư mục `THAIPUT_V8_<môi trường>_Archive`, tên `THAIPUT · Lưu trữ · <môi trường> · <năm>` | Mãi mãi | Chép dòng về lại tab của file dữ liệu (cột trùng tên) |
| Code | Trình soạn: **Triển khai → Quản lý các lần triển khai** (mỗi phiên bản giữ nguyên) và **Lịch sử dự án** | Mãi mãi | Chọn lại phiên bản cũ |

Quyền: mọi file và thư mục do tài khoản chạy hệ thống tạo. Không chia sẻ quyền chỉnh sửa cho tutor.

## 2. Mỗi lần cập nhật code (khoảng 15 phút)

**Không sửa code trực tiếp trong trình soạn.** Mọi sửa đổi đi qua coder: coder sửa, chạy đủ bộ test, gửi `Code.gs`, `Index.html`, và `appsscript.json` khi quyền đổi.

1. Thử trên STAGING trước (khi đã có PRODUCTION).
2. (Nên làm) Menu **Cập nhật phiên bản → Bảo trì: chỉ xem**. Học viên, tutor vẫn xem lịch; đặt, huỷ, lưu tạm dừng trong vài phút cập nhật.
3. Trình soạn: mở từng file, **chọn hết (Ctrl+A, Mac: Cmd+A), dán đè**, bấm **Lưu** (biểu tượng đĩa) sau mỗi file:
   * `Code.gs` ← file `Code.gs` coder gửi. Kiểm dòng đầu ghi đúng số phiên bản;
   * `Index` (Index.html) ← file `Index.html`;
   * `appsscript.json` ← chỉ khi coder ghi "quyền đổi".
   **Không tìm và thay gì trong code.**
4. Tải lại trang Sheets (**F5**) để menu mới hiện.
5. **Ngay sau đó** chạy menu 1. Google hỏi cấp quyền (khi quyền đổi): chọn đúng tài khoản chạy hệ thống → **Cho phép**, rồi chạy lại menu 1. Hộp thoại phải có dòng "Sao lưu trước cập nhật (<bản cũ> sang <bản mới>): THAIPUT_DB_..._TRUOC_<bản mới>_...". Có dòng "CẢNH BÁO: chưa sao lưu được": **dừng**, chạy **Cập nhật phiên bản → Phát hành: sao lưu ngay**, thành công mới đi tiếp. Từ 8.1.9 hộp thoại còn có **tóm tắt thay đổi** của bản mới: đọc, đối chiếu với tab `RELEASE_LOG` và email "Tóm tắt cập nhật"; gặp dòng "CHÚ Ý QUAN TRỌNG", "CẢNH BÁO" hoặc "CÒN DỞ" thì làm theo mục 3A.3.
6. Coder ghi "chạy menu 3": chạy menu 3, hộp thoại báo 8.
7. Menu 2: không có dòng LỖI.
8. **Triển khai → Quản lý các lần triển khai** → chọn bản triển khai đang dùng → **bút chì (Chỉnh sửa)** → ô **Phiên bản** chọn **Phiên bản mới** → Mô tả: số phiên bản → **Triển khai**. Link `/exec` giữ nguyên. **Không bấm "Triển khai mới"**: tạo link `/exec` mới, làm hỏng `WEBAPP_URL`, Google Sites, đăng nhập Google, link rút gọn.
9. Bước 2 có bật thì: **Cập nhật phiên bản → Bảo trì: tắt**.
10. Thử: mở trang học viên trên điện thoại, đặt thử 1 buổi bằng tài khoản thử, huỷ ngay; bấm **VI | EN**; trang quản trị, tab Nhật ký có dòng "Chạy menu 1". Menu **Email → Kiểm tra gửi email** tới Gmail cá nhân: thư tới, đường gửi `GMAILAPP`.

Vì sao thứ tự Lưu → menu 1 → Triển khai: trigger (việc chạy tự động mỗi 5, 15, 60 phút) chạy **code vừa Lưu** ngay, không chờ Triển khai. Menu 1 phải chạy trước để cột, tab, ô CONFIG mới có sẵn. Trang web chỉ đổi khi Triển khai. Lỡ làm sai thứ tự: chạy menu 1 ngay khi nhớ ra (code chịu được việc thiếu cột mới trong lúc chờ).

## 3. Nâng STAGING từ 8.0.10 lên 8.1.4 (một lần, khoảng 45 phút)

Bản 8.1.4 gồm mọi thay đổi của 8.1.0 (bù buổi), 8.1.1 (đăng nhập theo vai trò, lịch tutor, kết quả buổi), 8.1.3 (menu gom nhóm, lưu trữ 60 ngày, khoá tutor, gói, chuyển hệ thống) và 8.1.4 (gửi email cố định). Menu 1 cộng dồn mọi thay đổi nên lên thẳng được, không cần dán từng bản. Chọn giờ vắng (sau 23:30 hoặc trước 08:00).

### 3.1 Chuẩn bị (5 phút)

1. Chrome hồ sơ riêng (hoặc cửa sổ ẩn danh) chỉ đăng nhập tài khoản chạy STAGING.
2. Có đủ 5 file coder gửi: `Code.gs`, `Index.html`, `appsscript.json` (dự án chính); `GoogleLogin.gs`, `appsscript.json` dự án phụ (cho bước 3.6). Hai file `appsscript.json` khác nhau: file dự án chính dài, có `oauthScopes` với 8 dòng; file dự án phụ ngắn, có `USER_ACCESSING`.
3. File Sheets STAGING (đang chạy 8.0.10, menu cũ): **thaiput → Bảo trì và phát hành → Bảo trì: chỉ xem**.
4. **thaiput → Bảo trì và phát hành → Phát hành: sao lưu ngay**. Hộp thoại báo tên bản sao.

### 3.2 Dán code (10 phút)

1. **Tiện ích mở rộng → Apps Script**. Cột trái mục **Tệp** hiện các file đang có: `appsscript.json` (nếu đã bật hiện tệp kê khai), `Code.gs`, `MailFix.gs`, `Index.html`.
2. `appsscript.json`: chưa thấy thì bánh răng **Cài đặt dự án** → tick **Hiện tệp kê khai "appsscript.json" trong trình chỉnh sửa** → quay lại trình soạn. Mở `appsscript.json`, **đọc trước khi dán**: có dòng `"https://mail.google.com/",` không? Ghi lại. Chọn hết, dán `appsscript.json` dự án chính. Lúc nãy có dòng `mail.google.com`: dán lại dòng đó ngay dưới dòng `"https://www.googleapis.com/auth/gmail.send",`. Kiểm có dòng `gmail.send`. **Lưu**.
3. `Code.gs`: mở, chọn hết, xoá, dán `Code.gs` mới. **Lưu**. Dòng đầu phải là `/**`, dòng 2 ghi `THAIPUT v8.1.4`. **Không tìm và thay `MailApp.sendEmail(`** như trước: bản này có 2 chỗ `MailApp.sendEmail(` là đường dự phòng, phải giữ nguyên.
4. `Index.html`: mở, chọn hết, dán `Index.html` mới. **Lưu**.
5. **Xoá `MailFix.gs`:** rê chuột vào tên file → ba chấm → **Xoá** → xác nhận. Dự án còn đúng 3 file: `appsscript.json`, `Code.gs`, `Index.html`. Có file `.gs` lạ khác: hỏi coder trước khi xoá.
6. Cột trái mục **Dịch vụ** vẫn có **Calendar**.

### 3.3 Chạy menu (10 phút)

1. Quay lại tab Sheets, **F5**. Menu **thaiput** có dạng mới: 1, 2, 3, Xem link trang web, rồi các menu con (Người dùng, Gói học, Báo cáo, Email, Cập nhật phiên bản, Chuyển hệ thống, Lưu trữ, Công cụ kỹ thuật, Test).
2. **Cập nhật phiên bản → Bù buổi 8.1.0: xem trước gói sẽ đổi ngày (chỉ đọc)**. Google hỏi cấp quyền: chọn đúng tài khoản → **Nâng cao → Đi tới ...** → **Cho phép**, rồi chạy lại menu. Đọc danh sách gói sẽ đổi hạn (dữ liệu thử nên thường ít). Chưa ghi gì.
3. **Menu 1**. Đọc hộp thoại, phải có các dòng (con số tuỳ dữ liệu):
   * "Sao lưu trước cập nhật (8.0.10 sang 8.1.4): THAIPUT_DB_STAGING_TRUOC_8.1.4_..., thư mục Releases (không tự xoá)". Có dòng "CẢNH BÁO: chưa sao lưu được": **dừng**, chạy **Cập nhật phiên bản → Phát hành: sao lưu ngay**, thành công mới chạy lại menu 1;
   * "Tạo tab META";
   * "Thêm cột vào STUDENT_PACKAGES: start_date_locked, ...", "Thêm cột vào BOOKINGS: tech_fault, ..., result_notice_at", "Thêm cột vào MAIL_LOG: transport";
   * "Thêm ... khoá cấu hình vào CONFIG", có thể kèm dòng chép ô cũ đã sửa sang ô mới (link đăng nhập, lịch tutor, `LOG_KEEP_DAYS`);
   * "Thêm ... luật thông báo", "Thêm ... dòng chữ web vào CONTENT", mẫu email cập nhật;
   * dòng về gói LEGACY (xoá khi không học viên nào dùng);
   * "Tính lại gói theo luật bù buổi 8.1.0: ... gói đổi ngày hoặc trạng thái";
   * "Trigger: 8 cái";
   * "Ghi nhận phiên bản 8.1.4".
   Hộp thoại báo lỗi, hoặc hết giờ (quá 6 phút) giữa chừng: chạy lại menu 1 ngay; menu 1 tự làm tiếp phần còn thiếu, không làm lặp phần đã xong.
4. **Cập nhật phiên bản → Các bước chuyển dữ liệu theo phiên bản (chỉ đọc)**: mọi bước ghi ĐÃ CHẠY.
5. **Menu 2**. Không có dòng LỖI. Dòng LƯU Ý hay gặp ở lần đầu:
   * "Đăng nhập Google cho admin chưa cài xong": làm bước 3.6;
   * gói giá 0: làm bước 3.4;
   * tài khoản đang chạy khác `ADMIN_EMAIL`: đúng tài khoản chạy hệ thống thì sửa ô `ADMIN_EMAIL`; cố ý dùng hộp thư khác thì bỏ qua.
   Có LỖI "còn file MailFix.gs": quay lại bước 3.2 mục 5.
6. Menu 2 báo không đủ 8 trigger: menu 3.

### 3.4 Kiểm dữ liệu (5 phút)

1. Tab PACKAGES: `price_vnd` của TRIAL, PASS_2W, PASS_1M phải là giá thật. Giá 0 thì gói không đăng ký được trên web (chỉ nút Zalo). Menu 2 không còn LỖI gói.
2. Tab CONFIG: có các ô mới `MAIL_TRANSPORT` (`GMAILAPP`), `LOG_KEEP_DAYS` (60), `STUDENT_LINK_MINUTES`, `TUTOR_REMIND_AT` (`FRI 15`), `TUTOR_DEADLINE_AT` (ở 8.1.4 mặc định muộn hơn; từ 8.1.10 là `SAT 15`), `SHORT_URL_*`. Ô cũ còn nằm đó không sao (`HUONG_DAN_VAN_HANH.md` B15).
3. Tab META có dòng `APP_VERSION` = `8.1.4`.

### 3.5 Kiểm email và triển khai (10 phút)

1. **Email → Kiểm tra gửi email**, nhập Gmail cá nhân. Lần đầu Google hỏi quyền gửi email qua Gmail: **Cho phép**, chạy lại menu. Hộp thoại phải ghi "Google đã NHẬN thư" và **đường gửi GMAILAPP**. Mở Gmail cá nhân tìm mã `MT...` (cả Thư rác). Tab MAIL_LOG dòng cuối cột `transport` là `GMAILAPP`.
   * Hộp thoại ghi đường gửi MAILAPP: GmailApp thiếu quyền. Kiểm `appsscript.json` còn dòng `gmail.send`, Lưu, chạy lại. Vẫn MAILAPP và Lần thực thi báo lỗi nhắc `https://mail.google.com/`: thêm dòng `"https://mail.google.com/",` vào `oauthScopes`, Lưu, chạy lại, cho phép.
   * So số hạn mức "trước → sau" trong hộp thoại: giảm 1 là GmailApp trừ cùng hạn mức Apps Script.
2. Trình soạn: **Triển khai → Quản lý các lần triển khai** → bản đang dùng → **bút chì** → **Phiên bản mới** → Mô tả `8.1.4` → **Triển khai**. Không bấm "Triển khai mới".
3. Sheets: **Cập nhật phiên bản → Bảo trì: tắt**.
4. Thử nhanh trên điện thoại:
   * trang chủ: gói hiện đúng giá; form đăng ký gõ số điện thoại kiểu `Line: abc` gửi được;
   * học viên thử xin link 2 lần liền: lần 2 báo "link đã được gửi lúc ..."; bấm link trong email 2 lần trong 15 phút đều vào được;
   * đặt 1 buổi, huỷ ngay; email xác nhận và email huỷ tới;
   * menu **Xem link trang web** hiện đủ link;
   * trang quản trị mở được (đăng nhập bằng link email vì `ADMIN_LINK_LOGIN` đang TRUE, hoặc Google sau bước 3.6).
5. Lượt lưu trữ 03:00 đầu tiên: email đã gửi, thông báo đã đọc, nhật ký cũ hơn 60 ngày được chuyển sang file lưu trữ (trước đây giữ 3 tháng). Không mất; xem bằng **Lưu trữ → Lưu trữ: mở file**.

### 3.6 Đăng nhập Google cho admin (15 phút)

Bản 8.0.10 đã có đăng nhập Google. **Chỉ làm khi menu 2 báo "Đăng nhập Google cho admin chưa cài xong".**

* Menu 2 báo đã cài (dự án phụ đã có): không tạo dự án phụ mới, không tạo khoá mới, **không cần làm gì**. `GoogleLogin.gs` không đổi; `appsscript.json` dự án phụ mới chỉ ghi rõ quyền xem email (bản cũ Google tự nhận ra quyền này), không bắt buộc dán. Muốn dán: dán, **Lưu**, **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản mới → Triển khai**, mở link dự án phụ 1 lần, cho phép.
* Thử: trang đăng nhập → nút Google → thẻ mới → **Tiếp tục** → trang quản trị mở ở thẻ đó. Lưu dấu trang link `/exec` này.
* Menu 2 báo chưa cài: làm `HUONG_DAN_VAN_HANH.md` Phần M1, bước 1 đến 11.

Sau 1 tuần chạy ổn: `ADMIN_LINK_LOGIN = FALSE`.

### 3.7 Những gì khác đi sau khi lên 8.1.4 (báo tutor, học viên khi cần)

* Tutor: link đăng nhập bấm được nhiều lần trong 15 phút; mỗi email xin link 1 lần mỗi giờ. Nhắc mở lịch tuần sau lúc 15:00 thứ Sáu, hạn 22:00 thứ Bảy (của bản 8.1.4; từ 8.1.10 là 15:00 thứ Bảy). Không còn tự Hoàn thành: tutor phải chọn kết quả, quá 24 giờ thì báo đỏ, quá 48 giờ thành Không hoàn thành (không lương).
* Học viên: buổi lỗi phía trường được cộng ngày bù và có email báo. Huỷ muộn (admin huỷ sau 15:00 hôm trước theo yêu cầu học viên) bị trừ lượt.
* Admin: menu gom nhóm; xử lý theo `HUONG_DAN_VAN_HANH.md`.

## 3A. Nâng từ 8.1.4 lên 8.1.9 (khoảng 30 phút)

Hệ thống anh đang chạy là 8.1.4. Bản 8.1.9 gồm 8.1.5 (giao diện đen trắng), 8.1.6 (khung email), 8.1.7 (tô màu Sheets mới, "Đã xử lý (giữ nguyên)", báo buổi kẹt), 8.1.8 (viền đỏ đúng ô nhập sai) và 8.1.9 (gộp key trùng, mã QR chuyển khoản, tăng tốc, tóm tắt nâng cấp). Menu 1 cộng dồn mọi thay đổi nên lên thẳng được. Theo quy ước đã chốt, bản này chỉ dán STAGING tới khi go live (chunk 6). Chọn giờ vắng.

**Mức độ đã kiểm:** nâng cấp từ một database 8.1.4 đầy đủ lên 8.1.9 đã được chạy và so từng ô trong bộ mô phỏng Node (test I151 đến I157), cộng soát chéo độc lập và bài thử cắt ngang (`PROGRESS.md` mục 5R). **Chưa chạy trên Google thật.** Lần đầu trên hệ thống thật nên làm trên STAGING.

### 3A.0 Trước khi nâng: kiểm hệ thống 8.1.4 đang chạy (10 phút)

1. Đăng nhập bằng tài khoản chủ hệ thống (tài khoản chạy hệ thống), Chrome hồ sơ riêng.
2. Trên hệ thống 8.1.4: chạy **menu 2** và ghi lại các dòng LỖI, LƯU Ý đang có sẵn (để biết dòng nào có từ trước). Menu 2 của 8.1.4 CHƯA kiểm key trùng và khoá CONFIG trùng; hai kiểm tra này nằm ở menu 2 của 8.1.9 (bước 3A.1 mục 3).
3. Mở tab **CONFIG** và nhìn: có khoá nào xuất hiện hai lần (tên giống hệt, hoặc chỉ khác dấu cách thừa ở cuối hoặc đầu) không? Đặc biệt `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER`, `ADMIN_EMAIL`, `WEBAPP_URL`. Nếu có, ghi lại dòng nào mang giá trị anh đang muốn dùng.
4. Mở tab **EMAIL_TEMPLATES** và **CONTENT**: key nào xuất hiện hai lần (anh từng thấy `LOGIN_LINK`, `REG_RECEIVED`)? Chụp màn hình các cặp đó, nhất là ô chữ anh đã sửa và ô `active`. Menu 1 sẽ gộp chúng thành một dòng (3A.2, 3A.3).
5. Chuẩn bị ảnh QR (PNG 600 x 600 px, vuông, dưới 300 KB) trên Drive của tài khoản chủ hệ thống; chưa dán vào CONFIG vội.
6. Chạy **Phát hành: sao lưu ngay** và ghi lại tên bản sao (thư mục `THAIPUT_V8_<môi trường>_Releases`). Menu 1 cũng tự sao lưu, nhưng làm thêm cho chắc.
7. Có sẵn `dist/Code.gs` (dòng 2 ghi `THAIPUT v8.1.9`) và `dist/Index.html`. KHÔNG cần `appsscript.json`.

### 3A.1 Làm theo thứ tự (không đảo)

1. **Bảo trì chỉ xem.**
2. Trình soạn: dán `Code.gs` và `Index.html`, **Lưu** từng file. **Không dán `appsscript.json`** (không đổi). Không tìm và thay gì.
3. Sheets: **F5**, rồi chạy **menu 2 TRƯỚC menu 1**. Trong bộ mô phỏng, trên database 8.1.4 chưa nâng, menu 2 chỉ báo LỖI "Thiếu tab RELEASE_LOG ..." (bình thường, menu 1 sẽ tạo tab). Đọc kỹ các dòng LƯU Ý:
   * "CONFIG: khoá ... có N dòng chỉ khác nhau ở dấu cách hoặc ký tự vô hình": **dừng**, làm theo câu trong dòng đó (chép giá trị đúng sang dòng đang có hiệu lực, thường là dòng cuối nhưng câu trong dòng nêu đúng số hàng, rồi xoá dòng thừa), chạy lại menu 2 tới khi hết;
   * "EMAIL_TEMPLATES (hoặc CONTENT): key ... xuất hiện N lần": bình thường, menu 1 sẽ gộp; đã chụp ở 3A.0 mục 4.
4. Chạy **menu 1: bấm một lần, rồi chờ hộp thoại hiện** (đừng bấm lại khi chưa thấy hộp thoại; hai lượt bấm sát nhau có thể làm anh nhận hai email tóm tắt, hai thông báo, xem BL174 trong `BACKLOG_STAGING.md`). Hộp thoại phải có dòng "Sao lưu trước cập nhật (8.1.4 sang 8.1.9)" rồi tới phần **tóm tắt thay đổi**. Có "CẢNH BÁO: chưa sao lưu được": **dừng**, chạy **Phát hành: sao lưu ngay**, thành công mới chạy lại menu 1. Quá giờ giữa chừng: chạy lại menu 1, nó làm tiếp. Đọc hộp thoại, tìm các dòng bắt đầu bằng **"CHÚ Ý QUAN TRỌNG"**, **"CẢNH BÁO"**, **"CÒN DỞ"**, **"TIẾP TỤC giao tóm tắt"**, **"gộp dở"**: ý nghĩa và việc phải làm ở 3A.3. "CÒN DỞ": chạy lại menu 1 hoặc chờ job mỗi giờ.
5. Mở tab **`RELEASE_LOG`** (mỗi mục tóm tắt một dòng: `at`, `from_version`, `to_version`, `kind`, `item`, `detail`; trên bộ dữ liệu mẫu có 64 dòng) và email "Tóm tắt cập nhật" tới `ADMIN_EMAIL`; so với hộp thoại. Không thấy email mà có thông báo `MAIL_FAILED` nói "có thể đã hoặc chưa gửi": đúng thiết kế (mỗi bản tóm tắt không gửi email hai lần; hiếm khi email vẫn tới mà thông báo vẫn có), đọc tab `RELEASE_LOG`. Menu **Cập nhật phiên bản → Phát hành: xem thay đổi của bản này** hiện lại ghi chú của bản đang cài.
6. Mở tab **EMAIL_TEMPLATES**: mỗi key đúng **một** dòng. Hộp thoại báo chữ bị bỏ khi gộp: lấy bản đủ ở ACTIVITY_LOG, hành động `TEMPLATE_DEDUPE_TEXT` (`HUONG_DAN_VAN_HANH.md` Phần F, từng bước), hoặc chép từ bản sao `..._TRUOC_8.1.9_...`, rồi quyết giữ hay sửa. Kiểm ô `active` của mọi mẫu có dòng "CHÚ Ý QUAN TRỌNG".
7. Đọc lại thân thư các mẫu hay có bản trùng (`REG_RECEIVED`, `LOGIN_LINK`). Sau khi gộp chỉ còn một dòng (ở vị trí dòng đầu); từng ô lấy chữ anh đã sửa nếu có, ở dòng nào cũng được; hai dòng cùng có chữ anh sửa khác nhau thì lấy chữ của dòng cuối (dòng đang được gửi trước khi gộp); ô để trống = chữ mặc định trong code; ô chỉ ghi `-` = cố ý để trống. Ví dụ: nếu dòng đầu có chữ anh sửa mà dòng cuối là chữ mặc định, sau khi gộp thư gửi đi dùng chữ anh sửa (thân tiếng Anh REG_RECEIVED bắt đầu "Thaiput received").
8. **Ảnh QR:** chuẩn bị ảnh PNG **600 x 600 px**, vuông đúng 1:1, cắt sát thẻ QR nền trắng gồm logo ngân hàng, lề trắng ít nhất 16 px, dưới 300 KB (khuyên dưới 150 KB). Mở Drive bằng **tài khoản chủ hệ thống** (tài khoản chạy web app), tải ảnh lên, bấm chuột phải → **Chia sẻ** → **Sao chép đường liên kết** (ảnh nằm trong Drive của tài khoản chạy hệ thống thì không cần chia sẻ rộng), dán link (hoặc mã file) vào CONFIG `BANK_QR_IMAGE`. Để trống = trang không hiện QR.
9. Chạy **menu 2**. Phải thấy "BANK_QR_IMAGE hợp lệ: (loại), (KB)" và không có dòng LỖI, không có dòng cảnh báo khoá CONFIG trùng. Báo hỏng thì làm theo câu hướng dẫn kèm theo (sai link, không mở được file, file ở thùng rác, quá 300 KB, không phải ảnh), rồi chạy menu 2 lần nữa (lỗi được web nhớ 5 phút; menu 2 làm mới ngay).
10. **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản mới** → Mô tả `8.1.9` → **Triển khai**. Link `/exec` giữ nguyên; không bấm "Triển khai mới". Rồi **Bảo trì: tắt**.
11. Kiểm trên điện thoại và máy tính: trang đăng ký có khung chuyển khoản mới, dòng lưu ý đậm màu vàng nhạt; ô QR 200 px trên điện thoại, 184 px trên máy tính; **quét mã bằng ứng dụng ngân hàng thật**. Trang gia hạn của học viên có cùng khung. Gửi thử một đăng ký và đọc thư xác nhận.
12. **Sau này, mỗi lần thay file ảnh QR dưới cùng link** (ví dụ đổi tài khoản ngân hàng): chạy lại **menu 2** hoặc menu **Email → Làm mới ảnh QR chuyển khoản**, rồi quét thử. Sửa tay `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER` hoặc `BANK_QR_IMAGE` ở CONFIG cũng làm mới ảnh. Quên cả ba thì khách có thể thấy QR cũ tới 30 phút.

Vì sao thứ tự Lưu → menu 2 → menu 1 → Triển khai: như mục 2 (trigger chạy code vừa Lưu ngay; menu 1 phải có trước để tab, cột, ô mới sẵn sàng). Menu 2 chạy được trước menu 1 (đã kiểm trong bộ mô phỏng). Lỡ dán code mà chưa chạy menu 1 thì hệ thống vẫn chạy (đã kiểm: trang, đăng nhập, đặt, huỷ, job); chạy menu 1 ngay khi nhớ ra.

### 3A.2 Database sẽ đổi những gì (danh sách đầy đủ)

Đối chiếu từ test I152 và I154 (bộ dữ liệu mẫu 8.1.4); số cụ thể trên file của anh có thể khác (ví dụ số dòng RELEASE_LOG, số cặp key trùng).

| Loại | Nội dung |
|---|---|
| Tab mới | `RELEASE_LOG` (chỉ ghi thêm; 64 dòng trên bộ dữ liệu mẫu, tối đa 400 dòng mỗi lần nâng cấp, từ 8.1.13 là 420) |
| Cột mới | `BOOKINGS.admin_done_at` (chỉ tiêu đề, các dòng cũ để trống) |
| Dòng thêm ở CONFIG (2 khoá) | `BANK_QR_IMAGE`, `REASSIGN_STUCK_HOURS`, đều có ghi chú "Mới ở ..." ở cột `note` |
| Dòng thêm ở NOTIFY_RULES (2) | `REASSIGN_STUCK`, `RELEASE_NOTES` |
| Dòng thêm ở CONTENT (8 key) | `h.bank_qr_alt`, `ad.ev.REASSIGN_STUCK`, `ad.ev.RELEASE_NOTES`, `ad.act.REASSIGN_STUCK`, `ad.act.ADMIN_MARK_DONE`, `ad.act.BANK_QR_REFRESH`, `ad.act.TEMPLATE_DEDUPE`, `ad.act.TEMPLATE_DEDUPE_TEXT` |
| Dòng thêm ở EMAIL_TEMPLATES (1) | `ADMIN_RELEASE_NOTES` |
| Dòng ghi thêm | 1 thông báo (NOTIFICATIONS), 1 dòng MAIL_LOG, 3 dòng ACTIVITY_LOG (`RELEASE`, `SETUP_RUN`, `TEMPLATE_DEDUPE`); thêm các dòng `TEMPLATE_DEDUPE_TEXT` nếu có chữ anh bị bỏ khi gộp |
| Dòng bỏ | Chỉ dòng EMAIL_TEMPLATES (và CONTENT) trùng key, gộp thành một |
| Ô đổi | CONTENT `h.bank_note`: các cột do code quản lý (`position`, `default_vi`, `default_en`); cột `vi`, `en` của anh giữ nguyên. CONTENT `t.stats_note` (chú thích dưới bảng số của tutor; chữ cũ nói sai là buổi tự tính Hoàn thành sau 24 giờ): ô chưa sửa thì `vi`, `en`, `default_vi`, `default_en` nâng lên chữ gốc mới, ô anh đã sửa giữ nguyên và được báo. Dòng mẫu email đã gộp (chữ anh sửa ở dòng sau được chuyển lên dòng giữ lại). META: phiên bản, giờ, mốc mã tự sinh (8 ô) |
| Script Properties | `APP_VERSION_LAST`, `RELEASES_FOLDER_ID`, `SHEET_SNAP` đổi hoặc thêm; `BANK_QR_REV` khi menu 2, menu Làm mới ảnh QR hoặc sửa tay 4 ô CONFIG liên quan chạy |
| Không đổi gì | PACKAGES, USERS, REGISTRATIONS, STUDENT_PACKAGES, PAYMENTS, AVAILABILITY, AUTH, METRICS, MARKETING_EMAILS; mọi ô của BOOKINGS (ngoài tiêu đề cột mới); sự kiện Calendar; 8 trigger |

Menu 1 cũng đặt lại dropdown `admin_action` và luật tô màu của 5 tab NOTIFICATIONS, REGISTRATIONS, AVAILABILITY, BOOKINGS, STUDENT_PACKAGES: **luật tô màu anh tự thêm bằng tay ở 5 tab này sẽ mất**. Khoá CONFIG anh tự thêm lạ chỉ được báo, không bị xoá. Giá trị và ghi chú CONFIG đã có không bị ghi đè. Khoá CONFIG có khoảng trắng thừa được cắt gọn, giá trị giữ nguyên; hai dòng chỉ khác dấu cách thì giữ cả hai và báo.

Các tab và khoá của bản 8.1.5 đến 8.1.8 (không có tab hay chữ mới ngoài danh sách trên) nằm trong tóm tắt của menu 1.

### 3A.3 Đọc các dòng trong hộp thoại menu 1

Bảng đầy đủ kèm cách xử lý: `HUONG_DAN_VAN_HANH.md` mục L9. Tóm lược:

| Dòng | Làm gì |
|---|---|
| **CHÚ Ý QUAN TRỌNG: mẫu email ... ô active** | Kiểm ô `active` của mẫu đó đúng ý chưa (đã giữ trạng thái của dòng cuối, đúng như đang gửi) |
| **CẢNH BÁO: KHÔNG gộp key trùng** | Sao lưu hỏng: chạy **Phát hành: sao lưu ngay**, rồi chạy lại menu 1 |
| **CẢNH BÁO: gộp dở** | Chạy lại menu 1; chữ bị bỏ đã lưu ở ACTIVITY_LOG |
| **CẢNH BÁO: khoá CONFIG ... chỉ khác nhau ở dấu cách** (có thể kèm **CHÚ Ý**) | Chép giá trị đúng sang dòng đang có hiệu lực (câu trong dòng nêu số hàng; thường là dòng cuối), xoá dòng thừa (hệ thống không tự đổi giá trị) |
| **CÒN DỞ (...)** hoặc **TIẾP TỤC giao tóm tắt** | Chạy lại menu 1 hoặc chờ job mỗi giờ; phần đã xong không làm lại |
| "Email tóm tắt: ... KHÔNG gửi lại" | Email có thể đã hoặc chưa gửi (hiếm khi vẫn tới mà thông báo vẫn có); đọc tab `RELEASE_LOG`; không cần làm gì thêm |
| "Một lượt chạy khác đã giao (hoặc đang giao) tóm tắt này ..." | Hai lượt chạy gần nhau; lượt đến sau không giao lại. Không cần làm gì |

### 3A.4 Quay lui từ 8.1.9

* **Chỉ code lỗi, dữ liệu không sao:** như mục 4 dòng đầu (chọn lại phiên bản triển khai cũ, rồi dán lại code cũ và Lưu). Theo thiết kế, bản cũ bỏ qua tab và cột lạ (`RELEASE_LOG`, `admin_done_at`) nên không gây hại; **chưa có test chạy code 8.1.4 trên database đã nâng, và chưa kiểm trên Google thật**.
* **Muốn lấy lại dòng EMAIL_TEMPLATES đã gộp hoặc chữ bị bỏ:** hai cách. (1) Chữ bị bỏ khi hai dòng cùng có chữ khác nhau nằm ở ACTIVITY_LOG, hành động `TEMPLATE_DEDUPE_TEXT`; làm theo `HUONG_DAN_VAN_HANH.md` Phần F. Sau LOG_KEEP_DAYS ngày (mặc định 60) các dòng TEMPLATE_DEDUPE_TEXT, như mọi dòng ACTIVITY_LOG, được chuyển sang file lưu trữ theo năm "THAIPUT · Lưu trữ · <môi trường> · <năm>", tab ACTIVITY_LOG, không mất; khi đó làm các bước trên ở file lưu trữ đó. Bản sao ..._TRUOC_8.1.9_... trong thư mục Releases cũng giữ nguyên các dòng trước khi gộp. (2) Mở bản sao `THAIPUT_DB_..._TRUOC_8.1.9_...` trong thư mục `THAIPUT_V8_<môi trường>_Releases` (menu 1 sao lưu ngay trước khi đổi cấu trúc, không bao giờ tự xoá) và chép chữ cũ về tab.
* **Quay cả dữ liệu về trước menu 1:** như dòng "Muốn quay về" ở mục 4: không dùng bản sao Releases để chạy (hệ thống vẫn trỏ vào file gốc); chỉ khi coder đồng ý và đi cùng, khôi phục file bằng **Tệp → Nhật ký phiên bản** về mốc trước menu 1 (mất dữ liệu ghi sau đó). Hiếm khi cần: nâng cấp này không đụng dữ liệu học viên, gói, buổi, thanh toán (đã so từng ô trong bộ mô phỏng).

## 3B. Nâng từ 8.1.9 lên 8.1.10 (khoảng 30 phút)

Bản 8.1.10 gồm: gói 10 buổi và 20 buổi trong 30 ngày, gói mua thêm chạy ngay khi gói trước hết lượt, hạn chốt lịch tutor 15:00 thứ Bảy, admin mở và đóng giờ của tutor trên web. **Mức độ đã kiểm:** chạy và so dữ liệu trong bộ mô phỏng Node. **Chưa chạy trên Google thật**; dán STAGING trước.

**Nên nâng vào lúc nào:** hạn chốt mới có hiệu lực ngay sau menu 1. Nâng sau 15:00 thứ Bảy thì tuần kế tiếp khoá luôn. Nên nâng đầu tuần và báo tutor trước.

### 3B.0 Chuẩn bị

1. Menu **Cập nhật phiên bản → Phát hành: sao lưu ngay**, ghi lại tên bản sao.
2. Chạy **menu 2** và ghi lại dòng LỖI, LƯU Ý đang có.
3. Ghi lại giá trị hiện tại của CONFIG `TUTOR_DEADLINE_AT`.
4. Có 3 file coder gửi: `Code.gs` (dòng 2 ghi `THAIPUT v8.1.10`), `Index.html`, `appsscript.json` (bản mới có thêm một quyền).

### 3B.1 Làm theo thứ tự (luật: dán code, lưu, menu 1, rồi mới Triển khai)

1. Menu **Cập nhật phiên bản → Bảo trì: chỉ xem**.
2. Trình soạn: dán `appsscript.json`, `Code.gs`, `Index.html`; **Lưu** từng file. Nếu `appsscript.json` đang dùng có dòng `https://mail.google.com/` thì giữ lại dòng đó.
3. Sheets: **F5**.
4. **Cấp quyền trước mọi việc khác:** chạy **menu 1** bằng tài khoản chạy hệ thống. Google hỏi cấp quyền thì **Cho phép**, rồi chạy lại menu 1 (bấm một lần, chờ hộp thoại). Hộp thoại phải có dòng sao lưu trước cập nhật (8.1.9 sang 8.1.10) và tóm tắt thay đổi.
5. Chạy **menu 2**: không có dòng LỖI. Menu 3 không cần chạy (vẫn 8 trigger).
6. **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản mới** → Mô tả `8.1.10` → **Triển khai**. Không bấm "Triển khai mới".
7. Menu **Cập nhật phiên bản → Bảo trì: tắt**.

Lỡ dán mà chưa chạy menu 1: chạy menu 1 ngay. Lưu ý luật gói nối đuôi mới áp dụng ngay sau khi dán code (mục 3B.3).

### 3B.2 Database đổi những gì

| Loại | Nội dung |
|---|---|
| Dòng thêm ở PACKAGES (2) | `PASS_10`, `PASS_20`: giá 0, `active` TRUE (giá 0 nên web chỉ hiện nút Zalo cho tới khi điền giá) |
| Dòng thêm ở CONFIG | `PKG_10_DAYS`, `PKG_10_SESSIONS`, `PKG_20_DAYS`, `PKG_20_SESSIONS`, `COMP_DAYS_COUNTED` (5 dòng) |
| Dòng thêm khác | CONTENT, EMAIL_TEMPLATES (`TUTOR_SLOTS_CHANGED`), ACTIVITY_LOG (`TUTOR_DEADLINE_MOVED`, `RELEASE`, `SETUP_RUN`), 1 thông báo, 1 email tóm tắt, RELEASE_LOG |
| Ô đổi | CONFIG `TUTOR_DEADLINE_AT` từ `SAT 22` thành `SAT 15` (một lần, chỉ khi đang đúng `SAT 22`); META phiên bản; chữ gốc chưa sửa của 8 ô nhãn `ad.ev.TRIAL_*` và thân mẫu `TUTOR_REMIND` (câu cũ nay sai) |
| Không đổi ô nào | Dòng gói cũ trong PACKAGES, STUDENT_PACKAGES, BOOKINGS, REGISTRATIONS, PAYMENTS, AVAILABILITY, USERS, AUTH, NOTIFY_RULES. Không thêm cột, tab |

Ô chữ admin đã tự sửa được giữ nguyên.

### 3B.3 Kiểm sau khi nâng

1. PACKAGES: thấy `PASS_10`, `PASS_20`. Đặt giá và tắt gói cũ theo `HUONG_DAN_VAN_HANH.md` mục K3.
2. CONFIG `TUTOR_DEADLINE_AT` là `SAT 15`. META `APP_VERSION` là `8.1.10`.
3. Trang quản trị → tab **Tutor** → chọn một tutor: có mục **Lịch dạy**.
4. Trang tutor: sau hạn thì tuần kế tiếp báo đã chốt.
5. Học viên có gói mua sẵn đang chờ mà gói trước đã hết lượt (ví dụ đã dùng đủ 2 buổi Trial): trang học viên và trang quản trị báo gói bắt đầu từ buổi đầu đặt bằng gói đó. Dòng trong Sheets được ghi lại ở lượt job mỗi giờ, hằng ngày hoặc thao tác kế tiếp. Học viên có hai gói đang chờ mà gói trước chưa bắt đầu: gói sau cũng hiện chờ (`start_source` = `NEXT`), không còn tự chạy sau 30 ngày. Gói đã bị tự chạy chồng từ trước thì giữ nguyên, cần thì sửa `end_date`.
6. **Email → Kiểm tra gửi email**: thư tới, đường gửi `GMAILAPP`.
7. Đặt thử một buổi bằng tài khoản thử rồi huỷ.
8. Có thể nhận email "cần xử lý" (`COMP_ON_EXPIRED`) về buổi lỗi phía trường của gói đã hết hạn từ trước: mỗi buổi báo một lần, khi hệ thống tính lại gói của học viên đó. Đây là buổi cũ mà bản 8.1.9 không báo. Xem lại rồi cộng ngày tay nếu cần.


### 3B.4 Quay lại 8.1.9

* **Chỉ code lỗi:** chọn lại phiên bản triển khai cũ, dán lại code và `appsscript.json` của 8.1.9, **Lưu**. Muốn hạn tutor về như cũ: sửa CONFIG `TUTOR_DEADLINE_AT` thành `SAT 22`.
* **Đã có học viên mua hoặc dùng gói 10, 20 buổi, hoặc có gói chờ buổi đầu:** không tự quay lại. Code 8.1.9 chưa được thử trên dữ liệu đó (cách cộng ngày bù và gói chờ buổi đầu khác). Bật **Bảo trì: chỉ xem**, báo coder.
* Không xoá dòng, ô do bản mới thêm. Bản sao trước cập nhật nằm ở thư mục Releases.

## 3C. Nâng thẳng 8.1.4 lên 8.1.10 (khoảng 45 phút)

Menu 1 cộng dồn mọi thay đổi, không cần dừng ở 8.1.9. Đã có test nâng từ database 8.1.4 mẫu trong bộ mô phỏng; chưa chạy trên Google thật.

1. Làm toàn bộ mục 3A.0 (kiểm trước khi nâng), với file 8.1.10 thay cho 8.1.9.
2. Bảo trì chỉ xem. Dán `appsscript.json`, `Code.gs`, `Index.html` của 8.1.10, **Lưu** (khác mục 3A: lần này **phải** dán `appsscript.json`).
3. F5. **Cấp quyền trước:** lần chạy menu đầu tiên Google hỏi quyền mới; **Cho phép** rồi chạy lại menu đó. Sau đó **menu 2** (đọc khoá CONFIG và key trùng như 3A.1 mục 3), rồi **menu 1**.
4. Đọc tóm tắt và các dòng "CHÚ Ý QUAN TRỌNG", "CẢNH BÁO", "CÒN DỞ" (3A.3); làm các bước 3A.1 mục 5 đến 9.
5. Menu 2 không có LỖI, **Triển khai → Phiên bản mới** `8.1.10`, tắt bảo trì.
6. Kiểm theo 3A.1 mục 11 và 3B.3.

**Database đổi:** cộng danh sách ở 3A.2 và 3B.2.

**Quay lại 8.1.4:** như 3A.4 (chỉ đổi phiên bản triển khai và dán lại code cũ khi chỉ code lỗi). Khi đã bán gói 10, 20 buổi hoặc đã nâng dữ liệu, không tự quay lại: bật bảo trì chỉ xem, báo coder.

## 3D. Nâng từ 8.1.10 lên 8.1.11 (nâng khoảng 20 phút, kiểm STAGING khoảng 60 phút)

Bản 8.1.11 gồm: **trang quản trị mới** (Tổng quan, Thông báo, Báo cáo, xử lý việc ngay trên web kèm ô ghi chú); email tổng hợp khoảng 12:00 và 21:00 gồm mọi sự kiện, việc cần xử lý và việc không có thông báo riêng; báo cáo tháng có mục Buổi đặc biệt và tab `REPORT_PAYROLL`; thêm 13 loại thông báo (không gửi email rời); ô `admin_note` không còn bị hệ thống ghi đè chữ người viết. **Mức độ đã kiểm:** bộ mô phỏng Node và ảnh chụp trình duyệt; **chưa chạy trên Google thật**, dán STAGING trước. Từ 8.1.4 lên thẳng 8.1.11: làm theo mục 3C với file của 8.1.11 (cấp quyền mới ở menu 1), rồi kiểm mục 3D.3.

### 3D.1 Làm theo thứ tự

1. Menu **thaiput → Cập nhật phiên bản → Phát hành: sao lưu ngay**; chạy **2. Kiểm tra hệ thống**, ghi lại dòng LỖI đang có.
2. **In hoặc chụp lại tab `REPORT_MONTH` của tháng trước** (menu **thaiput → Báo cáo → Báo cáo tháng trước** rồi chụp) để đối chiếu sau khi nâng.
3. Dán `Code.gs` (dòng 2 ghi `THAIPUT v8.1.11`), `Index.html`; `appsscript.json` không đổi. **Lưu**.
4. Sheets **F5**, chạy menu **thaiput → 1. Cài đặt lần đầu / cập nhật cấu trúc** (hộp thoại có dòng sao lưu 8.1.10 sang 8.1.11), rồi **2. Kiểm tra hệ thống**.
5. **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản mới** `8.1.11`.

### 3D.2 Database đổi những gì (đo trên bản database thử 8.1.10, chạy menu 1 thật của 8.1.11)

| Loại | Nội dung |
|---|---|
| Thêm CONFIG | 1 dòng: `DIGEST_NOON_HOUR` (12) |
| Thêm NOTIFY_RULES | 13 dòng |
| Thêm CONTENT | **163 dòng**: 13 tên sự kiện `ad.ev.*` và 150 chữ `ad.*` của trang quản trị |
| Thêm tab | `REPORT_PAYROLL` (tab báo cáo, không phải tab dữ liệu) |
| Thêm như mọi lần nâng | Nhật ký 2 dòng, 1 thông báo, 1 email tóm tắt (và dòng MAIL_LOG), khoảng 70 dòng RELEASE_LOG |
| Ô đổi | CONTENT `ad.cancel_note` (câu trong hộp Huỷ buổi của admin; câu cũ nói sai): 4 ô `vi`, `en`, `default_vi`, `default_en` nếu chưa sửa; ô `vi`, `en` đã sửa giữ nguyên. Mẫu `ADMIN_DIGEST` nếu còn chữ gốc cũ (ô đã sửa giữ nguyên); 3 ô ở META (phiên bản) |
| Không đổi | Mọi ô cũ ở BOOKINGS, PAYMENTS, USERS, STUDENT_PACKAGES, AVAILABILITY, REGISTRATIONS, NOTIFICATIONS, ACTIVITY_LOG, PACKAGES, CONFIG |
| Sau đó, khi chạy | Cột `digest_at` của NOTIFICATIONS được ghi cho dòng đã vào email; Script Property `DIGEST_FLOOR`, `DIGEST_LOG_AT` |

Email tổng hợp đầu tiên chỉ gồm sự kiện sau email tổng hợp cũ (không quá 24 giờ).

### 3D.3 Danh sách kiểm STAGING

Đã chuyển vào mục 3E.5 (gộp 8.1.10 đến 8.1.12).

### 3D.4 Quay lại 8.1.10

Chọn lại phiên bản triển khai cũ, dán lại code 8.1.10, **Lưu**. Dòng và tab thêm không phải xoá (bản cũ bỏ qua). Email tổng hợp trở lại một lượt lúc 21:00, chỉ gồm kênh DIGEST chưa gửi.

## 3E. Nâng lên 8.1.12 (từ 8.1.11 khoảng 20 phút; kiểm STAGING khoảng 90 phút)

Bản 8.1.12 gồm: email tổng hợp mỗi mốc một email, chỉ việc quan trọng; menu 1 dựng lại báo cáo, `REPORT_PAYROLL` trình bày để làm payslip; giá gói gõ kiểu nào cũng đọc được; nhắc học viên sắp hết lượt, sắp hết hạn; nhắc tutor ghi kết quả sau 24 giờ và báo buổi không lương; sửa chữ đậm quanh biến trong email. **Mức độ đã kiểm:** bộ mô phỏng Node và ảnh chụp Chromium; **chưa chạy trên Google thật**, dán STAGING trước.

### 3E.1 Từ 8.1.11: làm theo thứ tự

1. Menu **thaiput → Cập nhật phiên bản → Phát hành: sao lưu ngay**; chạy **2. Kiểm tra hệ thống**, ghi lại dòng LỖI đang có.
2. Ghi lại (chụp) tab `REPORT_MONTH` tháng đang hiện để đối chiếu.
3. Dán `Code.gs` (dòng 2 ghi `THAIPUT v8.1.12`), `Index.html`; `appsscript.json` không đổi. **Lưu**.
4. Sheets **F5**, chạy **menu 1** (hộp thoại có dòng sao lưu 8.1.11 sang 8.1.12 và dòng "Dựng lại báo cáo tháng ..."), rồi **menu 2**.
5. **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản mới** `8.1.12`.

Menu 1 phải chạy ngay sau khi dán: trước đó thư nhắc tutor và nhắc sắp hết lượt chưa gửi (thiếu cột dấu đã gửi); nhắc sắp hết hạn vẫn gửi.

### 3E.2 Database đổi những gì (đo trên bản database thử 8.1.11, chạy menu 1 thật của 8.1.12)

| Loại | Nội dung |
|---|---|
| Thêm cột (3), dòng cũ để trống | STUDENT_PACKAGES `low_notice_at`; BOOKINGS `result_mail_at`, `unpaid_mail_at` |
| Thêm CONFIG | `DIGEST_ROUTINE_EVENTS`, `LOW_SESSIONS_NOTICE`, `PRICE_MIN_VND` |
| Thêm CONTENT | 11 dòng (`s.notice_*`, `t.todo_top`, `t.pending_cancel_note`, `t.not_done_*`, `r.PACKAGE_PRICE_BAD`) |
| Thêm EMAIL_TEMPLATES | `LESSONS_LOW`, `LESSONS_LOW_EXPIRY`, `TUTOR_RESULT_DUE`, `TUTOR_RESULT_EXPIRED`, `TUTOR_RESULT_BOTH` |
| Tab báo cáo | `REPORT_MONTH`, `REPORT_PAYROLL` được ghi lại (không phải tab dữ liệu) |
| Thêm như mọi lần nâng | Nhật ký, 1 thông báo, 1 email tóm tắt, RELEASE_LOG, META |
| Không đổi | Mọi ô cũ của mọi tab dữ liệu |
| Sau đó, khi chạy | Gói đang trong `EXPIRY_NOTICE_DAYS` chưa từng được nhắc, gói còn ít lượt: mỗi gói một thư ở sáng hôm sau. Buổi quá 24 giờ chưa có kết quả: tutor nhận một thư ở giờ kế tiếp. Buổi vừa thành Không hoàn thành trong 48 giờ qua: tutor nhận một thư |

### 3E.3 Nâng thẳng 8.1.9 lên 8.1.12 (khoảng 40 phút)

Menu 1 cộng dồn mọi thay đổi, không dừng ở 8.1.10, 8.1.11.

1. Làm mục 3B.0 (chuẩn bị), với file 8.1.12: `Code.gs`, `Index.html` và **`appsscript.json`**.
2. Bảo trì chỉ xem. Dán cả ba file, **Lưu** từng file. F5.
3. **Cấp quyền trước mọi việc khác:** chạy **menu 1** bằng tài khoản chạy hệ thống; Google hỏi quyền mới: **Cho phép** rồi chạy lại menu 1. Chưa cấp quyền thì trang web và job có thể ngừng chạy.
4. Menu 2 không có LỖI. Triển khai **Phiên bản mới** `8.1.12`. Tắt bảo trì.
5. Đặt giá gói mới theo `HUONG_DAN_VAN_HANH.md` mục K3. Kiểm theo 3E.5.

**Database đổi:** cộng danh sách ở 3B.2, 3D.2 và 3E.2. Từ 8.1.10 lên thẳng 8.1.12: dán `Code.gs`, `Index.html`, chạy menu 1, menu 2, triển khai (quyền đã cấp ở 8.1.10).

### 3E.4 Quay lại 8.1.11

Chọn lại phiên bản triển khai cũ, dán lại code 8.1.11, **Lưu**. Cột, dòng thêm không phải xoá (bản cũ bỏ qua). Tab báo cáo bản cũ ghi lại theo kiểu cũ khi chạy menu Báo cáo; định dạng cột và bộ lọc còn lại trên tab có thể phải bỏ tay.

### 3E.4b Từ 8.1.12 lên 8.1.13, và nâng thẳng 8.1.9 lên 8.1.13

Bản 8.1.13 chỉ sửa báo cáo tháng (tự làm mới, nêu mã buổi còn chờ, báo thiếu đơn giá). Không thêm cột, khoá CONFIG, quyền.

* **Từ 8.1.12:** làm như 3E.1 với file 8.1.13 (dòng 2 của `Code.gs` ghi `THAIPUT v8.1.13`): sao lưu, dán `Code.gs` và `Index.html`, F5, menu 1, menu 2, triển khai phiên bản mới.
* **Từ 8.1.9:** làm như 3E.3 với 3 file 8.1.13 (nhớ cấp quyền trước).
* Database: thêm Script Property `REPORT_SIG`; không đổi ô dữ liệu nào.
* Quay lại 8.1.12: dán lại code 8.1.12, triển khai. Tab báo cáo tạo lại bằng menu Báo cáo.

**Kiểm thêm cho 8.1.13 (sau 3E.5):** tạo báo cáo tháng này khi có một buổi đã qua giờ mà tutor chưa xác nhận: cột "Đang chờ kết quả" là 1 và dòng đầu có mã buổi đó. Đăng nhập tutor, bấm **Hoàn thành**, chờ khoảng 5 đến 10 phút (không bấm menu): cột về 0, "Hoàn thành" tăng 1, dòng cảnh báo mất, giờ ở ô C1 đổi. Gõ một chữ vào cột **Ghi chú của admin** của một tutor, đổi `rate_vnd` của tutor đó, chờ tối đa một giờ: đơn giá mới hiện và chữ vẫn ở đúng dòng.

### 3E.4c Lên 8.1.14

Bản 8.1.14 thêm: admin đổi lại kết quả của buổi đã có kết quả (ngày bắt đầu gói tự dời theo khi cần); cột `huong_dan` ở tab CONFIG. Menu 1 chỉ thêm và ghi cột mới này, không đổi giá trị nào ở CONFIG, không dời ngày của gói đang có.

* **Từ 8.1.13 hoặc 8.1.12:** làm như 3E.1 với file 8.1.14. **Từ 8.1.9:** làm như 3E.3 với 3 file 8.1.14 (nhớ cấp quyền trước). Dòng 2 của `Code.gs` ghi `THAIPUT v8.1.14`.
* Quay lại 8.1.13: dán lại code 8.1.13, triển khai. Kết quả đã đổi vẫn giữ nguyên.

**Kiểm thêm cho 8.1.14 (sau 3E.5):** tutor chọn **Vắng học viên** cho một buổi. Admin mở buổi đó trên trang quản trị → Xử lý → **Vắng tutor**: đọc Hậu quả, xác nhận hai lần. Báo cáo: buổi hết lương; gói của học viên được trả lượt (và cộng ngày nếu ngày bắt đầu đã chốt). Tab CONFIG: mọi khoá có chữ ở cột `huong_dan`, cột `value` và `note` giữ nguyên. Rồi đổi buổi đó thành **Hoàn thành**: buổi có lương lại, lượt bị trừ, ngày bù được rút.

### 3E.5 Danh sách kiểm STAGING cho 8.1.10, 8.1.11, 8.1.12 (đạt hết mới báo "STAGING xanh")

> **Danh sách của bản 8.1.x.** Các bước về Vấn đề kỹ thuật, Lỗi khách quan, `REPORT_PAYROLL` không còn từ 8.2.0. **STAGING đang có học viên thật thì KHÔNG giả lập thời gian.**

**Phần 1. Gói, lịch tutor, gửi thư (từ 8.1.10)**

1. PACKAGES có `PASS_10`, `PASS_20`; CONFIG `TUTOR_DEADLINE_AT` là `SAT 15` (trừ khi admin đã tự chỉnh).
2. Trang quản trị → **Tutor** → một tutor: có mục **Lịch dạy**, mở và đóng được một giờ.
3. Trang tutor sau hạn: tuần kế tiếp báo đã chốt.
4. Học viên có gói mua sẵn đang chờ mà gói trước đã hết lượt: trang báo gói bắt đầu từ buổi đầu đặt bằng gói đó.
5. **Email → Kiểm tra gửi email**: thư tới, đường gửi `GMAILAPP`.

**Phần 2. Trang quản trị, báo cáo, email tổng hợp (từ 8.1.11, đã cập nhật theo 8.1.12)**

Cần: trang quản trị (đăng nhập email admin), file Sheets STAGING, 2 hộp thư học viên thử và 2 hộp thư tutor thử. "Menu" là menu **thaiput** trong Sheets. Mốc giờ: gọi **hôm nay** là N.

**A. Chuẩn bị dữ liệu**

0. Menu **Test (chỉ STAGING) → Chạy hourlyJob** một lần (khi chưa bật giả lập): ghi mốc để email tổng hợp không lấy sự kiện cũ.
1. Trang quản trị, tab **Tutor** → bấm từng tutor thử → mở ít nhất các giờ 19:00, 20:00 của ngày N+1, N+2 và N+3. Mỗi học viên thử cần một gói đang dùng còn ít nhất 3 lượt và còn hạn tới ngày N+3 (danh sách này đặt 3 buổi cho mỗi người; gói Trial 2 buổi không đủ).
2. Tab **Học viên** → bấm học viên thử → **Đặt thay** → đặt: buổi **K1** ngày N+1 19:00 (học viên 1), buổi **K2** ngày N+1 20:00 (học viên 2), buổi **K3** ngày N+2 19:00 (học viên 1), buổi **K4** ngày N+2 20:00 (học viên 2). Ghi lại 4 mã BK và tutor của từng buổi.
3. Đăng nhập cổng tutor (tab USERS, chọn dòng tutor của K2, menu **Người dùng → Gửi link đăng nhập**), bỏ giờ của K2 → thành yêu cầu xin huỷ.

**B. Tổng quan và Thông báo**

4. Trang quản trị, tab **Tổng quan**, bấm **Tải lại**. Mong đợi: tiêu đề "Tổng quan" nằm trọn dưới thanh trên; có thẻ **Tutor xin huỷ** của K2; biểu đồ **7 ngày** và **14 ngày** có cột ngày N+1, N+2; nếu có đăng ký chờ duyệt thì thẻ ghi **tên gói**, không ghi mã `PASS_...`.
5. Tab **Thông báo**: có thông báo đặt buổi và xin huỷ. Bấm **✓** một dòng, rồi bấm lọc **Tất cả**: dòng đó vẫn còn.

**C. Xin huỷ (chỉ định tutor thay, kèm ghi chú)**

6. Tab **Tổng quan**, thẻ Tutor xin huỷ → **Quyết định** → **Duyệt, chỉ định tutor thay** → chọn tutor → ô **Ghi chú** gõ `tutor ốm, thử ghi chú` → **Xác nhận**.
7. Mong đợi ở Sheets: BOOKINGS dòng K2 `tutor_id` là tutor mới, `status` CONFIRMED; AVAILABILITY dòng xin huỷ có `admin_note` dạng `T002 ‖ Ghi chú: tutor ốm, thử ghi chú`, cột `outcome` ghi "Đã đổi sang ...". Email: học viên, tutor cũ, tutor mới đều nhận. NOTIFICATIONS có dòng tutor đổi buổi và quyết định xin huỷ.

**D. Đổi tutor**

8. Trang quản trị, biểu đồ → bấm cột ngày N+2 → bấm buổi K3 → **Xử lý buổi này** → **Đổi tutor** → để hệ thống chọn → **Xác nhận**. Mong đợi: nếu còn tutor trống thì BOOKINGS `tutor_id` đổi, email đến đủ ba người; nếu không còn ai trống thì trang báo **buổi đã HUỶ**, `status` CANCELLED_TUTOR.

**E. Chọn kết quả và chọn lỗi**

9. Menu **Test (chỉ STAGING) → Bật giả lập thời gian**, gõ ngày N+1 lúc 21:00 (dạng `YYYY-MM-DD 21:00`). Trang quản trị bấm **Tải lại**.
10. Thẻ "Buổi xong chưa có kết quả" của K1 → **Chọn kết quả** → **Vấn đề kỹ thuật** → **Xác nhận**. Mong đợi: BOOKINGS K1 `status` TECH_ISSUE; xuất hiện thẻ "Buổi kỹ thuật chưa chọn lỗi".
11. Trong Sheets, gõ vào BOOKINGS K1 cột `admin_note`: `Cúp điện cả khu vực`. Trang quản trị **Tải lại** → **Chọn lỗi** → **Lỗi khách quan (tính lương và bù)** → ô Ghi chú gõ `đã xác nhận với tutor` → **Xác nhận**. Mong đợi: `tech_fault` OBJECTIVE; `admin_note` bắt đầu bằng "Đã: Lỗi khách quan..." và **vẫn còn** `‖ Ghi chú: Cúp điện cả khu vực · đã xác nhận với tutor`. Thông báo mới ở tab Thông báo; admin không nhận email rời cho việc này.
12. Thẻ của K2 → **Chọn kết quả** → **Hoàn thành** → **Xác nhận**. Mong đợi: `status` COMPLETED, `result_by` là email admin.

**F. Huỷ sau hạn và dán nhiều ô**

13. **Bật giả lập thời gian** ngày N+2 lúc 09:00. Trang quản trị, **Tải lại**, mục **Buổi hôm nay** → bấm K4 → **Huỷ buổi này**. Hộp hỏi phải ghi: huỷ trước hạn huỷ của ngày hôm trước hoặc buổi Chờ đổi tutor thì không trừ lượt, **từ mốc đó trở đi học viên BỊ TRỪ LƯỢT** (còn câu "không bị trừ buổi" thì tab CONTENT dòng `ad.cancel_note` đã bị sửa tay). Ô lý do gõ `Trường mất điện` → **Huỷ buổi này**. Mong đợi: `status` CANCELLED_LATE (đang là 09:00 ngày học, đã qua mốc 15:00 hôm trước), `cancel_reason` `Trường mất điện`.
14. Đặt thay thêm 2 buổi ngày N+3 cho 2 học viên (giờ tutor đã mở), đặt liền nhau, mã K5, K6 (hai dòng liền nhau trong BOOKINGS). **Bật giả lập thời gian** ngày N+3 lúc 22:00. Trong Sheets, tab BOOKINGS: sao chép ô `status` của K2 (đang là COMPLETED), **bôi chọn cả hai ô** `status` của K5 và K6 rồi dán.

**G. Báo cáo**

15. Trang quản trị tab **Báo cáo**, chọn tháng của các buổi trên. Mở tutor tương ứng: K4 ghi "Admin huỷ sau hạn huỷ...", **Lý do ghi: Trường mất điện**, loại lỗi "Chưa xác định", không tính lương; K1 ghi lỗi khách quan, có ghi chú; K5, K6 có chữ **CẦN ĐỐI CHIẾU**; K2 (tutor mới) có "Dạy thay", tutor cũ có dòng không lương kèm ghi chú `tutor ốm...`.
16. Menu **Báo cáo → Làm mới báo cáo tháng này** (khi còn bật giả lập). Mong đợi: tab `REPORT_MONTH` mục **Buổi đặc biệt** có đủ K1, K2, K4, K5, K6; tab `REPORT_PAYROLL` mọi dòng TỔNG ghi **KHỚP REPORT_MONTH**; bấm một mã BK mở đúng dòng BOOKINGS.

**H. Email tổng hợp**

17. **Bật giả lập thời gian** ngày N+3 lúc 23:00, menu **Test (chỉ STAGING) → Chạy hourlyJob**. Mong đợi: hộp thư `ADMIN_EMAIL` có **một** email `[Tổng hợp tối ...`, đầu thư ghi "Sự kiện từ sau ... 12:00 đến ... 21:00", gồm **Việc cần xử lý**, **Số liệu**, **Hoạt động khác** (dòng "Sửa tay ảnh hưởng tiền, lương · tab BOOKINGS"), các sự kiện quan trọng ở bước C đến F và một dòng **Việc thường, không cần xử lý** (đặt buổi không được liệt kê riêng). Việc ghi sau 21:00 giả lập nằm ở email trưa hôm sau. Bấm vài link mã BK tới đúng dòng. Chạy lại **Chạy hourlyJob**: không có thêm email. Mở email trên Gmail web và điện thoại: **không có dòng "[Thư bị cắt bớt]"** (Message clipped).
18. Menu **Test (chỉ STAGING) → Tắt giả lập thời gian**. Chạy menu **thaiput → Báo cáo → Báo cáo tháng trước**, đối chiếu 12 cột cũ của bảng tổng với bản chụp trước khi nâng (3E.1 bước 2): giống nhau. Chạy **2. Kiểm tra hệ thống**: không có LỖI mới so với bước 3E.1 mục 1. Trên STAGING, các ngày đã giả lập (N+1 đến N+3) có thể không gửi lại email tổng hợp khi tới ngày thật: đúng, vì lượt đó đã được đánh dấu.

**Phần 3. Việc mới của 8.1.12**

19. **Giá gói:** tab PACKAGES, gõ số liền `850000` vào `price_vnd` của `PASS_10`, mở lại trang đăng ký: hiện `850.000đ`. Gõ `850.000`: **hoặc** trang hiện đúng `850.000đ` (file kiểu Việt), **hoặc** có thông báo nổi, gói biến mất khỏi trang và menu 2 báo LỖI (file kiểu Mỹ); không bao giờ hiện `850đ`. Thử tiếp `850,000`: cùng yêu cầu. Gõ `hai triệu`: thông báo nổi, gói ẩn. Ghi lại giá đúng bằng số liền, và ghi lại ngôn ngữ của file (Tệp → Cài đặt → Ngôn ngữ).
20. **Báo cáo:** tab `REPORT_PAYROLL` có khối TÓM TẮT mỗi tutor, cột tiền hiện dạng `100.000đ`, dòng tiêu đề đứng yên khi cuộn, bộ lọc lọc được theo `Mã tutor` và `Cần đối chiếu`, màu xanh, xám, vàng. Chạy **menu 1** hai lần: không lỗi bộ lọc, giữ đúng tháng. (Định dạng và bộ lọc mới chỉ kiểm trong mô phỏng: xem kỹ ở bước này.)
21. **Nhắc học viên:** chọn học viên thử có gói còn đúng 3 lượt, đặt thêm 1 buổi (còn 2). Menu **Test → Chạy dailyJob**: học viên nhận một thư, chữ đậm hiện đúng (không có dấu `**`); trang học viên có khung vàng và nút **Gia hạn**. Chạy lại **dailyJob**: không có thư thứ hai.
22. **Nhắc tutor:** đặt thay một buổi ngày mai cho học viên thử. Bật giả lập thời gian 1 giờ sau buổi đó: trang tutor có khung vàng. Giả lập 25 giờ sau: **Chạy hourlyJob**, tutor nhận một thư có giờ cụ thể; trang tutor tô đỏ cùng giờ đó. Giả lập quá giờ đó: **Chạy hourlyJob**, buổi thành Không hoàn thành, tutor nhận thư "không tính lương", trang tutor liệt kê buổi ở "Không tính lương trong 7 ngày qua". Chạy lại: không có thư lặp.
23. Tắt giả lập thời gian, menu 2 không có LỖI mới.

## 3F. Lên 8.2.4 (từ 8.1.14 hoặc bất kỳ bản 8.2 nào, khoảng 20 phút)

Menu 1 cộng dồn mọi thay đổi, không dừng ở bản giữa. **Quyền không đổi** so với 8.1.10: chỉ dán `Code.gs` và `Index.html`. STAGING đã chạy 8.2.4 và được báo xanh ngày 30/12/2026.

### 3F.1 Làm theo thứ tự

1. Menu **thaiput → Cập nhật phiên bản → Phát hành: sao lưu ngay**; chạy menu 2, ghi lại dòng LỖI đang có.
2. Đang ở 8.1.x: chụp lại tab `REPORT_PAYROLL` nếu cần, vì menu 1 bỏ tab này (có sao lưu trước).
3. Dán `Code.gs` (dòng 2 ghi `THAIPUT v8.2.4`), `Index.html`. **Lưu**. Từ lúc này không sửa tay ô mã nào (BK, S, T, SP...).
4. Sheets **F5**, chạy **menu 1** một lần, chờ hộp thoại. Bắt buộc: thêm cột, điền công thức họ tên, đổi màu BOOKINGS.
5. **Triển khai → Quản lý các lần triển khai → bút chì → Phiên bản mới** `8.2.4`. Rồi chạy **menu 2**.

### 3F.2 Database đổi những gì

| Bản | Nội dung |
|---|---|
| 8.2.0 | Tab `AVATARS`; bỏ tab `REPORT_PAYROLL`. Cột mới: USERS `avatar_at`, `notif_seen_at`; BOOKINGS `student_report`, `student_report_at`, `tutor_claim`, `dispute`, `auto_reason`, `result_mail2_at`, `report_mail_at`, `report_mail2_at`. CONFIG: thêm 7 khoá, `RESULT_EXPIRE_AFTER_HOURS` 48 thành 72 (nếu chưa tự chỉnh). 6 luật thông báo, 4 mẫu email |
| 8.2.1 | Mức của `STUDENT_CANCELLED`, `TUTOR_CANCELLED` thành Thông tin (nếu còn mức cũ) |
| 8.2.2 | Cột ẩn `id_backup` ở 7 tab. CONFIG `TECH_TASK_DAYS`. Luật `ID_DUPLICATE`, mẫu `LESSON_AUTO_DONE`. Ô tiếng Anh chưa sửa được nâng lên chữ mới. Mã trùng được tách; buổi kỹ thuật cũ quá 14 ngày thành Vắng tutor; buổi Không hoàn thành kiểu cũ thành Hoàn thành, không lương |
| 8.2.3 | Không đổi database |
| 8.2.4 | Cột công thức `ho`, `ten` ở USERS. Mức của `RESULT_OVERDUE` thành Thông tin. Mẫu `LESSON_AUTO_DONE` đổi câu. Luật màu BOOKINGS: buổi chờ tutor không còn đỏ |

Chữ admin đã sửa ở CONTENT, EMAIL_TEMPLATES và giá trị CONFIG đã chỉnh đều được giữ.

### 3F.3 Kiểm sau khi lên

1. Chân trang web ghi `v8.2.4`. USERS có `ho`, `ten` tách đúng.
2. Trang học viên, **Đặt lịch**: góc mỗi khung giờ có số tutor còn trống; đặt một buổi thử thì số giảm một.
3. Buổi thử đã Hoàn thành: học viên thấy nút Kháng cáo; bấm và xác nhận thì trang quản trị có thẻ **Buổi đang xem xét**.
4. Trang quản trị: không còn ô "Chờ tutor xác nhận". Tab Học viên có 5 nút lọc theo việc; điện thoại hiện danh sách.
5. Danh sách kiểm chi tiết từng bản: `docs/KIEM_TRA_STAGING_8_2_0.md`, `docs/KIEM_TRA_STAGING_8_2_2.md`, `docs/KIEM_TRA_STAGING_8_2_4.md`.

### 3F.4 Quay lại bản trước

Về một bản 8.2 khác: chọn lại phiên bản triển khai cũ, dán lại code cũ, **Lưu**; cột thêm không phải xoá. Về 8.1.14: làm tương tự nhưng **chưa thử thật**; `RESULT_EXPIRE_AFTER_HOURS` vẫn là 72, tab `REPORT_PAYROLL` tạo lại bằng menu Báo cáo, và bản cũ không hiểu buổi Đang xem xét, nên quyết hết các buổi đó trước khi quay lại.

## 3G. Lên 8.2.6 từ 8.2.4 (gồm 8.2.5)

Chưa thử trên Google thật. Chi tiết từng mục: `PROGRESS.md`, Bản 8.2.5 và 8.2.6.

1. CONFIG `ALLOW_DATA_RESET` = FALSE. Menu Phát hành: sao lưu ngay. Chạy menu **Đo tốc độ**, chụp kết quả.
2. Dán **cả ba** file `Code.gs`, `Index.html`, `appsscript.json`, **Lưu**.
3. Chạy menu 1, đồng ý quyền đọc thư Gmail, chạy lại menu 1. **Chưa cấp quyền thì các job tự động ngừng chạy**: không rời máy trước khi xong bước này.
4. Đọc hộp thoại: menu 1 thay chữ email `REG_RECEIVED`, `ADMIN_NEW_REG` và 3 câu web về chuyển khoản, kể cả ô admin đã sửa. Chữ cũ ở ACTIVITY_LOG (`TEMPLATE_DEDUPE_TEXT`).
5. Chạy menu 2: có dòng "ĐẠT Đọc được hộp thư để phát hiện thư bị trả về".
6. Triển khai > Quản lý > Phiên bản mới.
7. Mở thử trang chủ; đăng nhập admin (Google và link); trang học viên, tutor.
8. Xem ô đỏ ở STUDENT_PACKAGES: cộng ngày ở `comp_days_admin`, hoặc xoá ô `comp_pending_days` nếu không bù.
9. Chạy lại **Đo tốc độ**, so với bước 1.

Quay lui: xem mục 4. Cột mới thêm giữ nguyên; chữ đã thay không tự trở lại.

## 4. Quay lui khi bản mới có lỗi

| Lỗi | Làm |
|---|---|
| Trang web lỗi, dữ liệu không sao | **Triển khai → Quản lý các lần triển khai → bút chì → chọn phiên bản cũ** → **Triển khai**. Trang về bản cũ trong 1 phút. Sau đó dán lại code cũ vào trình soạn và **Lưu** (để trigger cũng chạy code cũ). Code cũ: coder gửi lại, hoặc trình soạn → **Lịch sử dự án** |
| Việc chạy tự động (trigger) lỗi | Như trên; bước dán lại code cũ là bắt buộc |
| Dữ liệu bị ghi sai | 1. **Bảo trì: đóng cổng học viên và tutor**. 2. Mở bản sao mới nhất trong Releases hoặc **Nhật ký phiên bản**, so và chép lại dòng đúng. 3. Gửi coder mô tả. 4. **Bảo trì: tắt** |
| Không chắc lỗi do đâu | **Bảo trì: chỉ xem**, gửi coder: ảnh lỗi, giờ xảy ra, các dòng gần đó ở NOTIFICATIONS và ACTIVITY_LOG |
| Muốn quay về 8.0.10 sau khi đã chạy menu 1 của 8.1.4 | **Không nên.** Menu 1 đã chuyển dữ liệu (ngày bù, ngày bắt đầu khoá, buổi kỹ thuật, xoá gói LEGACY, đổi tên ô CONFIG); code 8.0.10 không hiểu các thay đổi đó và lại cần MailFix. Lỗi: bật **Bảo trì: chỉ xem** và báo coder sửa trên 8.1.4. Chỉ khi coder đồng ý và coder làm cùng: khôi phục chính file dữ liệu bằng **Tệp → Nhật ký phiên bản** về mốc trước menu 1 (mất mọi dữ liệu ghi sau lúc đó; không dùng bản sao trong Releases để chạy vì hệ thống vẫn trỏ vào file gốc), coder xoá các dấu `MIG_*` trong Script Properties để lần nâng sau chạy lại bước chuyển dữ liệu, dán lại code 8.0.10 và MailFix |
| Quay về 8.0.9 hoặc 8.0.8 | Như bản hướng dẫn 8.0.10 (giữ trong lịch sử project); hiếm khi cần |

Cột, tab do bản mới thêm không gây hại khi quay về bản cũ (bản cũ bỏ qua cột lạ). Không xoá cột, tab do bản mới thêm.

## 5. Những việc KHÔNG làm

* Không sửa code trong trình soạn khi chưa có bản test của coder.
* Không tìm và thay trong `Code.gs` (từ 8.1.4).
* Không bấm **Triển khai mới** khi cập nhật (đổi link `/exec`).
* Không xoá file, thư mục `THAIPUT_V8_*`, file `THAIPUT · Lưu trữ · ...` trên Drive. File lưu trữ nằm trong thùng rác thì lưu trữ tự dừng và menu 2 báo lỗi.
* Không đổi tên tab hay tiêu đề cột trong file dữ liệu.
* Không chạy hàm `switchToProduction` trên file STAGING.
* Không chạy **Chuyển hệ thống → Bước 1** trên hệ thống đang dùng khi chưa có kế hoạch go live (Bước 1 đóng cổng, gỡ sự kiện, xoá trigger).
* Không chạy **Công cụ kỹ thuật → Tắt hết trigger** trên hệ thống đang chạy chính thức.
* Không đổi chủ sở hữu file dữ liệu, file lưu trữ sang tài khoản khác khi đang chạy. Đổi tài khoản: menu **Chuyển hệ thống**, có coder đi cùng.

## 6. Go live (chunk 6)

Đã chốt: chưa tách STAGING và PRODUCTION tới hết chunk 5. Go live ở chunk 6: cách đơn giản nhất, không mất dữ liệu, 2 bản chức năng tương đương chạy song song, kèm hướng dẫn tắt hết trigger STAGING khi PRODUCTION chạy chính thức. Hướng dẫn từng bước viết ở chunk 6. Từ lần cập nhật đầu tiên sau go live: dùng mục 2 của file này cho từng môi trường.

Khi admin nói "xuất PRODUCTION": coder gửi thêm bộ chia nhiều file `.gs` (kèm MANIFEST.txt có mã băm từng file). Bộ chia file chạy giống hệt bản một file.
