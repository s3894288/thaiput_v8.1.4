# Đề xuất sửa luật trong CLAUDE.md cho bản 8.2.5

Chờ anh duyệt. `CLAUDE.md` chưa được sửa theo các mục dưới đây. Phần bỏ đường gửi thư cũ (luật 19 và 61) đã làm theo lệnh của anh nên không nằm ở đây.

Trả lời "duyệt" (cả file) hoặc ghi số mục không duyệt. 14 mục.

## 1. Dòng giới thiệu đầu file

Chữ cũ:

> Claude Code tự đọc file này mỗi phiên làm việc. Bản 8.2.4.

Chữ mới:

> Claude Code tự đọc file này mỗi phiên làm việc. Bản 8.2.5.

## 2. Mục "Thay đổi so với bản trước"

Thêm một đoạn trước dòng bắt đầu bằng "30/12/2026 (8.2.4, ở main bằng PR 18):":

> 01/01/2027 (8.2.5): thêm luật 78 (chữ thay cả ô admin sửa, chuyển khoản, giá theo lúc gửi đơn, sửa tay ảnh hưởng lương); sửa luật 16, 36, 54, 58, 59, 63, 75 và quy ước 6. Backlog v8 ở `BACKLOG_STAGING.md`, `BACKLOG.md` là backlog v9. Các luật này thắng chỗ nào khác trong file docs cũ.

## 3. Luật 16 · số điện thoại

Chữ cũ:

> 16. Số điện thoại không bắt buộc, không cần định dạng (5K, 01/11): luôn đi qua `normalizePhone_()` ở server, không bao giờ từ chối; số di động Việt Nam đọc được lưu `+84xxxxxxxxx` (có link Zalo qua `contactFormula_`), số nước ngoài dạng `+<mã nước> số` lưu `+<chữ số>`, còn lại lưu nguyên văn (bỏ khoảng trắng thừa, tối đa 40 ký tự), trống lưu trống. Cột phone nằm trong `text` của SCHEMA (định dạng ô `@`). Hiển thị qua `phoneDisplay_` (số Việt Nam thành 0912 345 678, còn lại nguyên văn). [đổi 5K]

Chữ mới:

> 16. Số điện thoại không bắt buộc, không cần định dạng, không bao giờ từ chối: luôn đi qua `normalizePhone_()` ở server. Trình duyệt gửi MỘT chuỗi ("+<mã> <số>", hoặc chữ tự do khi chọn mục "Line, Zalo ID"). Danh sách mã nước ở `PHONE_CC_` (Phone.gs, gửi xuống trang trong BOOT; tên nước theo `Intl.DisplayNames`), Việt Nam, Thái Lan đứng đầu. Chỉ bỏ số 0 đầu khi CHẮC là số 0 gọi trong nước: dạng "+<mã> (0)..." (trừ +39), hoặc nhóm số ngay sau dấu + đúng là một mã trong `PHONE_TRUNK0_` rồi tới 0; mọi trường hợp khác giữ đủ chữ số. Gõ "00..." hay gõ lại mã nước thì không nhân đôi (`T.phoneValue` và `phoneJoin_` cùng luật; chỉ đoán khi số dài quá số trong nước tối đa của nước đó, không biết độ dài thì không đoán). Số di động Việt Nam lưu `+84xxxxxxxxx` (link Zalo), số có mã nước khác lưu `+<chữ số>` (link `https://wa.me/`), còn lại lưu nguyên văn (tối đa 40 ký tự), không link; trống lưu trống. Link dựng qua `contactFormula_`. Menu Thêm tutor hỏi mã nước, để trống là 66. Số đã lưu từ trước không đoán lại mã nước. Cột phone nằm trong `text` của SCHEMA. Hiển thị qua `phoneDisplay_`. [đổi 5K, 8.2.5]

## 4. Luật 36 · link đăng nhập

Thêm sau đoạn:

> admin gửi hộ bằng menu không bị giới hạn.

Chữ thêm:

> Link tạo trong khoá, thư gửi SAU khi nhả khoá (`mailLoginLinks_`, 8.2.5).

## 5. Luật 54 · ngày bù đang chờ

Chữ cũ:

> `comp_days` của BOOKINGS ghi MỘT lần

Chữ mới:

> Ngày bù của gói đã hết hạn đang chờ admin ghi ở `comp_pending_days` (không vào công thức hạn; 8.2.5). `comp_days` của BOOKINGS ghi MỘT lần

## 6. Luật 58 · tô màu Sheets

Thêm sau đoạn:

> tab tự thêm hàng thì `extendHighlightRanges_` chỉ nới vùng (không thay luật, giữ luật admin tự thêm).

Chữ thêm:

> Từ 8.2.5: BOOKINGS không tô vàng Vắng học viên; STUDENT_PACKAGES đỏ theo `comp_pending_days`, không theo thông báo chưa đọc; sửa `EXPIRY_NOTICE_DAYS` thì `refreshExpiryHighlight_` đổi đúng luật vàng.

## 7. Luật 59 · ảnh QR, thời gian nhớ

Chữ cũ:

> nhớ đệm `bankQrSrc_` tối đa 6 giờ

Chữ mới:

> nhớ đệm `bankQrSrc_` tối đa 30 phút (`BANK_QR_TTL_`; trình duyệt chỉ nhớ phần còn lại máy chủ trả)

## 8. Luật 59 · ảnh QR cũ

Chữ cũ:

> khách có thể thấy ảnh cũ tới 6 giờ (BL170)

Chữ mới:

> khách có thể thấy ảnh cũ tới 30 phút (BL170)

## 9. Luật 63 · hộp huỷ buổi

Chữ cũ:

> Buổi đang xem xét hiện cả hai phía

Chữ mới:

> Hộp huỷ buổi chỉ nói hậu quả của đúng buổi đó (`adminCancelKind_`: now, late, stuck); `apiAdminCancel` nhận `expect`, khác lúc ghi thì `CANCEL_CHANGED`, không ghi gì (8.2.5). Buổi đang xem xét hiện cả hai phía

## 10. Luật 75 · dòng chép trùng

Thêm sau đoạn:

> bản chép đã huỷ mà admin đổi sau thì `reviveCopy_` đưa về Đã xác nhận.

Chữ thêm:

> * Dòng chép (`isIdCopy_`) ẩn với học viên và tutor, admin vẫn thấy (8.2.5).

## 11. Luật 78 · mới, thêm trước mục "Quy ước làm việc"

Chữ mới:

> 78. Bản 8.2.5.
> * **Chữ thay cả ô admin đã sửa:** chỉ những ô khai ở `FORCED_TEXTS_` (Setup.gs), menu 1 thay đúng một lần mỗi bản (`MIG_TEXT_<bản>`), sau khi chữ cũ đã ghi ĐỦ vào ACTIVITY_LOG (`TEMPLATE_DEDUPE_TEXT`) và xuống Sheets; sao lưu trước nâng cấp hỏng thì không thay. Ô trống hoặc `-` giữ nguyên. Anh cho phép từ 01/01/2027 rà và thay chữ email vi, en ở nội dung được sửa từ đó về sau.
> * **Chữ chuyển khoản:** nội dung chuyển khoản là số điện thoại hoặc WhatsApp; mã TP gọi là mã đăng ký (cột `transfer_code`, biến `{{transfer_code}}` giữ tên).
> * **Giá:** REGISTRATIONS.price_vnd là giá lúc gửi đơn, duyệt theo giá đó khi gói của đơn vẫn là gói lúc gửi (`regPrice_`, đối chiếu đuôi `transfer_code`); đơn cũ để trống giá, hoặc admin đổi `package_code`, thì theo giá hiện tại của gói.
> * **Sửa tay ảnh hưởng lương:** sửa cột trong `DIGEST_MONEY_COLS_` ở BOOKINGS sinh `BOOKING_SHEET_EDIT` (Cần xử lý, vào email tổng hợp).
> * **Sau giờ bắt đầu buổi:** duyệt huỷ của tutor không giao tutor khác, chỉ huỷ hoặc từ chối.
> * **Gói LEGACY:** menu 1 chỉ xoá một lần (`MIG_LEGACY_PKG`).

## 12. Quy ước 6 · nơi ghi backlog

Chữ cũ:

> 6. Mục chưa duyệt, chưa trả lời, chưa xử lý luôn ghi vào `BACKLOG.md`;

Chữ mới:

> 6. Mục chưa duyệt, chưa trả lời, chưa xử lý của v8 luôn ghi vào `BACKLOG_STAGING.md` (kèm cột Trạng thái; câu để dành cho v9 ghi ở `BACKLOG.md`); khi nhắc mã BL thì luôn ghi kèm nội dung câu đó trong file backlog gốc;

## 13. Thứ tự mỗi việc, bước 1

Chữ cũ:

> `BACKLOG.md` (câu chặn việc đó)

Chữ mới:

> `BACKLOG_STAGING.md` (câu chặn việc đó)

## 14. Thứ tự mỗi việc, bước 5

Chữ cũ:

> câu chưa duyệt vào `BACKLOG.md`.

Chữ mới:

> câu chưa duyệt vào `BACKLOG_STAGING.md`.
