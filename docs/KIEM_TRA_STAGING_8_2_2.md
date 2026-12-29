# Danh sách thử trên STAGING cho bản 8.2.2

> Đã xong: anh Chris thử trên STAGING và báo xanh, bản này đã ở main. Giữ để tra cứu.

Làm đúng thứ tự. Mỗi mục ghi Đạt hoặc Lỗi (chụp màn hình, ghi giờ). Buổi sự cố là 26/12/2026 15:00, hạn chọn kết quả 29/12 15:30.

## Cài đặt

1. Dán code, Lưu. Chạy menu thaiput > 1, rồi Triển khai > Quản lý > Phiên bản mới, rồi menu 2. Menu 2 không báo đỏ. Cuối trang web ghi v8.2.2.

## Sự cố mã trùng

2. **Nếu bạn đã tự đổi ô A87 thành BK000087:** mở BOOKINGS, ô A87 vẫn là BK000087 (không bị đổi lại), dòng trên vẫn BK000085.
   **Nếu chưa đổi:** NOTIFICATIONS có thông báo Khẩn "Mã BK000085 bị trùng"; dòng 15:00 đã mang mã mới, dòng trên giữ BK000085.
3. Tutor của buổi 15:00 ngày 26/12 (sau 15:00) mở trang, chọn Hoàn thành. Trang báo đã lưu. (Quá 29/12 15:30: admin chọn Hoàn thành ở `admin_action` của đúng dòng đó.)
4. Buổi BK000085: xem ACTIVITY_LOG. Nếu có kết quả nào chọn nhầm sau 24/12 13:06 thì chọn lại đúng. Menu Báo cáo tháng 12: buổi 15:00 có lương cho tutor dạy thay.
5. Gõ đè một mã bất kỳ ở cột booking_id (buổi thử): mã tự trở lại ngay, có thông báo nhỏ. Dán đè nhiều ô cũng vậy.
6. Chép nguyên một dòng buổi thử (cả dòng) dán xuống cuối tab: bản chép nhận mã mới, Huỷ bởi admin, ghi chú "Dòng chép trùng từ BK..."; sự kiện Calendar của buổi gốc còn nguyên; học viên, tutor không nhận thư. Sau đó đổi giờ của bản chép: nó thành Đã xác nhận và vài phút sau có sự kiện Calendar riêng. Xong thì Huỷ bởi admin cho buổi thử này.

## Kết quả và thông báo

7. Trang quản trị, bấm một buổi đã bắt đầu: chỉ có Hoàn thành; Vắng học viên / Lỗi kỹ thuật học viên; Vắng tutor / Lỗi kỹ thuật tutor (và Đóng). Buổi đang xem xét: chọn kết quả đang có (ghi "giữ nguyên") thì đóng xem xét, không đổi lương.
8. Buổi kỹ thuật cũ (BK...74): nếu quá 14 ngày thì đã là Vắng tutor và không còn nhắc; nếu chưa thì chọn được một trong ba kết quả.
9. Buổi Không hoàn thành cũ (BK...57): admin, tutor thấy "Hoàn thành, không lương"; học viên thấy "Hoàn thành"; không còn trong việc cần xử lý.
10. Đặt một buổi thử, xem email của học viên, tutor, admin: có mã BK cạnh giờ, mã T và S cạnh tên; trong email admin mã BK bấm được.

## Giao diện và tiếng Anh

11. Máy tính: trang tutor, tab giờ rảnh, và trang một tutor ở admin: mỗi ngày một hàng, thấy cả tuần không cuộn dọc dài; chọn nhiều ô, lưu, hộp xác nhận đúng.
12. Trang admin, tab Học viên và Tutor: ô nào cũng có mã; lọc Active chỉ còn học viên còn đặt được buổi.
13. Chuyển sang EN: Tổng quan không che chữ; duyệt nhanh trang đăng nhập, học viên, tutor, một email: câu tự nhiên, "1 lesson" không thành "1 lessons".
14. Điện thoại: đăng nhập học viên và tutor, đặt một buổi, huỷ, chọn kết quả một buổi. Không nút nào bị cắt chữ.
