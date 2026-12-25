/**
 * Content.gs · Nội dung chỉnh được trên Sheets (chunk 5C, song ngữ từ chunk 5H)
 *
 * Hai tab, admin sửa trực tiếp, không cần sửa code hay triển khai lại:
 *   CONTENT          mọi chữ trên trang web, mỗi dòng một chữ, có cả tiếng Việt (cột vi) và tiếng Anh (cột en).
 *                    Người dùng chọn ngôn ngữ bằng nút VI | EN; trang hiện cột tương ứng.
 *                    Cột page, position, shown_when cho biết chữ nằm ở trang nào, chỗ nào, hiện khi nào (code tự ghi,
 *                    không cần sửa). default_vi, default_en là chữ gốc để đối chiếu hoặc chép lại.
 *                    Ô vi hoặc en để trống = dùng chữ gốc; ghi dấu - = ẩn chữ đó.
 *   EMAIL_TEMPLATES  mọi email hệ thống gửi đi, song ngữ. Ô trống = dùng mẫu gốc.
 * Sửa xong: menu thaiput > "Cập nhật nội dung web và email" (xoá bộ nhớ đệm, kiểm tra lỗi), rồi tải lại trang web.
 * Không bấm menu thì nội dung mới vẫn có hiệu lực sau tối đa CONTENT_CACHE_SECONDS giây.
 *
 * Cú pháp trong ô email:
 *   {{ten_bien}}                chèn giá trị (danh sách biến của từng mẫu ở cột variables)
 *   {{button:ten_bien|Chữ nút}}  nút bấm tới link trong biến đó
 *   **chữ đậm**                  in đậm
 *   dòng trống                   sang đoạn mới
 *   ô để trống                   dùng mẫu gốc; ô chỉ ghi dấu - là cố ý để trống (ví dụ bỏ nửa tiếng Anh)
 * Email marketing (khuyến mãi, chăm sóc): tab riêng MARKETING_EMAILS (Marketing.gs), không thêm vào EMAIL_TEMPLATES.
 */

var CONTENT_CACHE_KEY_ = 'content_map_v2';
var CONTENT_CACHE_SECONDS_ = 300;
var TEMPLATE_CACHE_ = null;
var LANGS_ = ['vi', 'en'];

/** Tên trang hiện ở cột page của tab CONTENT, theo tiền tố của key. */
var CONTENT_PAGES_ = {
  a: 'Chung (mọi trang)', h: 'Trang chủ', l: 'Trang đăng nhập', s: 'Cổng học viên', st: 'Cổng học viên: nhãn trạng thái buổi',
  t: 'Cổng tutor', r: 'Câu báo lỗi (mọi trang)', ad: 'Trang quản trị', comp: 'Email học viên: lý do được bù ngày (chunk 5M)',
  un: 'Cổng học viên, tutor: mục Thông báo',
  // Chunk 5I: nhóm con của trang quản trị
  'ad.kpi': 'Trang quản trị: ô số liệu', 'ad.task': 'Trang quản trị: việc cần xử lý', 'ad.ch': 'Trang quản trị: lựa chọn xử lý', 'ad.cq': 'Trang quản trị: hậu quả trong hộp xác nhận', 'ad.lv': 'Trang quản trị: mức thông báo', 'ad.ev': 'Trang quản trị: tên sự kiện thông báo',
  'ad.act': 'Trang quản trị: tên hành động trong nhật ký', 'ad.st': 'Trang quản trị: nhãn trạng thái buổi', 'ad.pkg': 'Trang quản trị: trạng thái gói',
  'ad.us': 'Trang quản trị: trạng thái tài khoản', 'ad.r': 'Trang quản trị: câu báo lỗi khi đặt thay', 'ad.role': 'Trang quản trị: vai trò', 'ad.lang': 'Trang quản trị: ngôn ngữ của người dùng'
};
function contentPage_(key) { var seg = String(key).split('.'); return CONTENT_PAGES_[seg[0] + '.' + seg[1]] || CONTENT_PAGES_[seg[0]] || ''; }

// ── Chữ trên trang web: key → [tiếng Việt, tiếng Anh, vị trí trên trang, xuất hiện khi] ──
// {bien} trong chữ được thay lúc hiện (ví dụ {n} là một con số). Giữ nguyên {bien} khi sửa chữ.
var DEFAULT_CONTENT_ = {
  // ── Chung ──
  'a.lang_title': ['Chọn ngôn ngữ', 'Choose your language', 'Tiêu đề hộp chọn ngôn ngữ (hiện cả hai thứ tiếng cạnh nhau)', 'Lần đầu đăng nhập bằng link email, khi tài khoản chưa chọn ngôn ngữ'],
  'a.lang_note': ['Đổi lại bất cứ lúc nào bằng nút VI | EN ở góc trên màn hình.', 'You can switch anytime with the VI | EN button at the top of the screen.', 'Dòng nhỏ dưới tiêu đề hộp chọn ngôn ngữ', 'Cùng lúc với hộp chọn ngôn ngữ'],
  'a.lang_vi': ['Tiếng Việt', 'Tiếng Việt', 'Nút chọn tiếng Việt trong hộp chọn ngôn ngữ', 'Cùng lúc với hộp chọn ngôn ngữ'],
  'a.lang_en': ['English', 'English', 'Nút chọn tiếng Anh trong hộp chọn ngôn ngữ', 'Cùng lúc với hộp chọn ngôn ngữ'],
  'a.lang_aria': ['Ngôn ngữ đang dùng: Tiếng Việt. Bấm để chuyển sang English', 'Current language: English. Tap to switch to Tiếng Việt', 'Chữ hiện khi rê chuột và đọc cho trình đọc màn hình ở nút VI | EN', 'Mọi trang có nút VI | EN'],
  'a.lang_wait': ['Đang gửi, đổi ngôn ngữ sau khi xong nhé.', 'Sending now. Switch language when it is done.', 'Thông báo nhỏ', 'Bấm VI | EN trong lúc đang đặt, huỷ, lưu hoặc gửi form'],
  'a.dow': ['Chủ nhật|Thứ 2|Thứ 3|Thứ 4|Thứ 5|Thứ 6|Thứ 7', 'Sun|Mon|Tue|Wed|Thu|Fri|Sat', 'Tên thứ trong nhãn ngày (ví dụ "Thứ 4 14/10"). Đúng 7 tên, bắt đầu từ Chủ nhật, cách nhau dấu |', 'Danh sách ngày đặt lịch, lịch học, lịch dạy'],
  'a.dow_short': ['CN|T2|T3|T4|T5|T6|T7', 'Sun|Mon|Tue|Wed|Thu|Fri|Sat', 'Tên thứ ngắn trên lưới giờ rảnh của tutor. Đúng 7 tên, bắt đầu từ Chủ nhật', 'Tab Giờ rảnh của cổng tutor'],
  'a.network_error': ['Không kết nối được. Kiểm tra mạng rồi thử lại.', 'Cannot connect. Check your network and try again.', 'Hộp báo đỏ hoặc thông báo nhỏ', 'Mất mạng hoặc Google không phản hồi'],
  'a.no_response': ['Không có phản hồi từ máy chủ.', 'No response from the server.', 'Hộp báo đỏ', 'Google trả về rỗng (rất hiếm)'],
  'a.retrying': ['Đang đông người, hệ thống đang tự thử lại...', 'Busy right now, retrying automatically...', 'Dải vàng ở cuối màn hình', 'Trang tự thử lại khi Google từ chối lượt gọi lúc đông người'],
  'a.maint_readonly': ['Đang bảo trì{until}: bạn vẫn xem được lịch, đặt và huỷ tạm dừng.', 'Maintenance{until}: you can view your schedule, changes are paused.', 'Dải báo ở đầu mọi trang. {until}: giờ ghi ở CONFIG MAINTENANCE_UNTIL', 'CONFIG MAINTENANCE_MODE = READONLY'],
  'a.maint_closed': ['Đang bảo trì{until}. Vui lòng quay lại sau.', 'Under maintenance{until}. Please come back later.', 'Dải báo ở đầu mọi trang', 'CONFIG MAINTENANCE_MODE = CLOSED'],
  'a.maint_title': ['Đang bảo trì', 'Under maintenance', 'Tiêu đề lớn của trang báo bảo trì', 'Cổng học viên hoặc tutor đóng vì MAINTENANCE_MODE = CLOSED'],
  'a.write_unknown': ['Mạng chập chờn: chưa chắc thao tác đã lưu. Trang đang tải lại để hiện đúng tình trạng.', 'Connection problem: not sure it was saved. Reloading to show the real status.', 'Thông báo nhỏ', 'Mất mạng khi đang đặt, huỷ, lưu, kể cả sau khi tự thử lại'],
  'a.write_maybe': ['Mạng chập chờn: chưa chắc đã gửi được. Kiểm tra email hoặc nhắn Zalo admin trước khi gửi lại.', 'Connection problem: not sure it was sent. Please check your email or message admin before sending again.', 'Hộp báo đỏ', 'Mất mạng khi gửi đăng ký hoặc hồ sơ (trang không tự tải lại)'],
  'a.session_expired': ['Phiên đăng nhập đã hết hạn.', 'Your session has expired.', 'Thông báo nhỏ, rồi chuyển về trang đăng nhập', 'Phiên đăng nhập hết hạn hoặc bị admin cho thoát'],
  'a.retry': ['Thử lại', 'Try again', 'Nút dưới câu báo lỗi khi trang không tải được', 'Mở trang bị lỗi mạng hoặc máy chủ'],
  'a.close': ['Đóng', 'Close', 'Nút đóng hộp thoại', 'Mọi hộp thoại chỉ có một nút'],
  'a.link_note_multi': ['Link dùng được nhiều lần, hết hạn sau {t}.', 'This link works several times and expires in {t}.', 'Trong email link đăng nhập. {t}: thời hạn (ví dụ 15 phút, 24 giờ); {m}: số phút', 'Link không giới hạn số lần bấm (mặc định từ 5J, mọi vai trò)'],
  'a.link_note_n': ['Link dùng được {n} lần, hết hạn sau {t}.', 'This link works {n} time(s) and expires in {t}.', 'Trong email link đăng nhập. {n}: số lần, {t}: thời hạn, {m}: số phút', 'CONFIG *_LINK_MAX_USES lớn hơn 0'],
  'a.dur_minutes': ['{m} phút', '{m} minutes', 'Thời hạn link trong câu {t} của a.link_note_*', 'Hạn link dưới 60 phút, hoặc không tròn giờ'],
  'a.dur_hours': ['{h} giờ', '{h} hours', 'Thời hạn link trong câu {t} của a.link_note_*', 'Hạn link tròn giờ (ví dụ admin 24 giờ)'],
  'a.via_link': ['link email', 'email link', 'Trong email "Có đăng nhập mới": cách đã đăng nhập', 'Admin đăng nhập bằng link email'],
  'a.zalo': ['Nhắn Zalo admin', 'Message admin on Zalo', 'Nút liên hệ ở mục Cần hỗ trợ của trang chủ, cổng học viên, cổng tutor', 'CONFIG có ADMIN_ZALO_URL'],
  'a.zalo_fab': ['Zalo', 'Zalo', 'Nút tròn nổi ở góc dưới bên phải', 'CONFIG có ADMIN_ZALO_URL (không hiện ở trang quản trị)'],
  'a.website': ['Website', 'Website', 'Nút liên hệ cạnh nút Zalo', 'CONFIG có SCHOOL_SITE_URL'],
  'a.home_aria': ['Về trang chủ thaiput', 'Go to thaiput home page', 'Đọc cho trình đọc màn hình khi chạm logo', 'Mọi trang'],
  'a.sending': ['Đang gửi...', 'Sending...', 'Chữ trên nút gửi trong lúc chờ', 'Sau khi bấm Gửi đăng ký, Gửi link, Gửi yêu cầu gia hạn'],
  'a.err_email': ['Email chưa đúng.', 'Email is not valid.', 'Hộp báo đỏ dưới form', 'Ô email sai dạng'],
  'a.err_phone': ['Số điện thoại tối đa 40 ký tự.', 'Phone number: up to 40 characters.', 'Hộp báo đỏ dưới form', 'Ô số điện thoại sai dạng'],
  'a.err_file': ['Vui lòng tải ảnh chụp chuyển khoản.', 'Please upload the payment screenshot.', 'Hộp báo đỏ dưới form', 'Gửi đăng ký mà chưa chọn ảnh'],
  'a.err_send': ['Chưa gửi được.', 'Could not send.', 'Hộp báo đỏ hoặc thông báo nhỏ', 'Gửi form không thành công, không có lý do cụ thể'],
  'a.file_none': ['Chưa chọn file', 'No file chosen', 'Hộp báo đỏ dưới form', 'Gửi mà chưa chọn ảnh'],
  'a.file_big': ['File quá lớn (tối đa 12MB).', 'File is too large (max 12MB).', 'Hộp báo đỏ dưới form', 'Ảnh chuyển khoản trên 12MB'],
  'a.file_read': ['Không đọc được file.', 'Cannot read the file.', 'Hộp báo đỏ dưới form', 'Ảnh hỏng hoặc trình duyệt chặn'],
  'a.price_contact': ['Liên hệ', 'Contact us', 'Chỗ giá tiền của gói', 'Gói có giá 0 trong tab PACKAGES'],
  'a.moved': ['thaiput đã chuyển sang trang mới, vui lòng dùng link:', 'thaiput has moved to a new page, please use this link:', 'Thanh báo đầu trang và trang báo bảo trì của hệ thống cũ', 'CONFIG MOVED_TO_URL có link (sau menu Chuyển hệ thống, Bước 1, 5L)'],
  'a.pkg_contact_note': ['Đăng ký gói này qua Zalo admin.', 'Arrange this package with admin on Zalo.', 'Dòng dưới gói có giá 0 (không chọn được trên web)', 'Gói có giá 0 trong tab PACKAGES (5K, BL06)'],
  // >>> T4
  'a.more': ['Xem thêm', 'Load more', 'Nút dưới danh sách', 'Còn dòng cũ hơn'],
  'a.confirm': ['Xác nhận', 'Confirm', 'Nút chính của hộp xác nhận, kết quả buổi', 'Trước khi gửi một kết quả hay báo cáo'],
  'a.back': ['Quay lại', 'Back', 'Nút phụ của hộp xác nhận', 'Cùng lúc với hộp xác nhận'],
  'a.hi': ['Chào {name}', 'Hello {name}', 'Tiêu đề trang đầu của cổng. {name}: tên người dùng', 'Cổng học viên, tutor'],
  'a.role_student': ['Học viên', 'Student', 'Dòng dưới tên ở thanh đầu và thẻ hồ sơ', 'Cổng học viên'],
  'a.role_tutor': ['Tutor', 'Tutor', 'Dòng dưới tên ở thanh đầu và thẻ hồ sơ', 'Cổng tutor'],
  'a.logout': ['Thoát', 'Log out', 'Nút thoát ở thanh đầu và Tài khoản', 'Cổng học viên, tutor'],
  'a.language': ['Ngôn ngữ', 'Language', 'Dòng trong danh sách cuối Tài khoản', 'Cổng học viên, tutor'],
  'a.help': ['Cần hỗ trợ?', 'Need help?', 'Chữ trước liên kết Zalo, website', 'CONFIG có ADMIN_ZALO_URL hoặc SCHOOL_SITE_URL'],
  'a.notices': ['Thông báo', 'Notifications', 'Tab và tiêu đề mục Thông báo', 'Cổng học viên, tutor'],
  'a.notices_all': ['Tất cả', 'All', 'Nút lọc thông báo', 'Tab Thông báo'],
  'a.notices_high': ['Ưu tiên cao', 'High priority', 'Nút lọc thông báo', 'Tab Thông báo'],
  'a.notices_new': ['Chưa đọc', 'Unread', 'Nút lọc thông báo', 'Tab Thông báo'],
  'a.notices_read': ['Đánh dấu đã đọc', 'Mark as read', 'Nút trên danh sách thông báo', 'Còn thông báo chưa đọc'],
  'a.notices_see_all': ['Xem tất cả', 'See all', 'Nút ở khung Thông báo trên trang đầu', 'Có thông báo'],
  'a.notices_empty': ['Chưa có thông báo nào.', 'No notifications.', 'Dòng thay danh sách', 'Không có thông báo'],
  'a.prio_high': ['Ưu tiên cao', 'High priority', 'Nhãn mức của thông báo', 'Thông báo cần làm ngay'],
  'a.prio_normal': ['Bình thường', 'Normal', 'Nhãn mức của thông báo', 'Thông báo thường'],
  'a.prio_low': ['Thấp', 'Low', 'Nhãn mức của thông báo', 'Thông báo để biết'],
  'a.yesterday': ['Hôm qua', 'Yesterday', 'Giờ của thông báo', 'Thông báo của hôm qua'],
  'a.live': ['Đang diễn ra', 'In progress', 'Nhãn ở buổi sắp tới', 'Buổi đã tới giờ'],
  'a.in_time': ['Hôm nay · còn {time}', 'Today · in {time}', 'Nhãn ở buổi sắp tới. {time}: ví dụ 5 giờ 6 phút', 'Buổi trong hôm nay'],
  'a.tomorrow': ['Ngày mai', 'Tomorrow', 'Nhãn ở buổi sắp tới', 'Buổi ngày mai'],
  'a.in_days': ['Còn {n} ngày', 'In {n} days', 'Nhãn ở buổi sắp tới', 'Buổi từ ngày kia'],
  'a.avatar_change': ['Đổi ảnh', 'Change photo', 'Nút ở thẻ hồ sơ', 'Tab Tài khoản'],
  'a.avatar_remove': ['Gỡ ảnh', 'Remove photo', 'Nút ở thẻ hồ sơ', 'Đã có ảnh đại diện'],
  'a.avatar_remove_q': ['Gỡ ảnh đại diện?', 'Remove your photo?', 'Tiêu đề hộp xác nhận', 'Bấm Gỡ ảnh'],
  'a.avatar_preview': ['Dùng ảnh này làm ảnh đại diện?', 'Use this as your photo?', 'Tiêu đề hộp xem trước ảnh đã cắt vuông', 'Sau khi chọn ảnh'],
  'a.avatar_saved': ['Đã cập nhật ảnh.', 'Photo updated.', 'Thông báo nhỏ', 'Sau khi đổi hay gỡ ảnh'],
  'a.avatar_fail': ['Không dùng được ảnh này. Chọn ảnh PNG, JPG hoặc WEBP khác.', 'This image cannot be used. Choose another PNG, JPG or WEBP.', 'Thông báo nhỏ', 'Ảnh sai dạng, hỏng hoặc quá lớn'],
  'h.step_pkg': ['Chọn gói', 'Choose a package', 'Tiêu đề bước 1 của form đăng ký', 'Luôn hiện'],
  'h.step_info': ['Thông tin của bạn', 'Your details', 'Tiêu đề bước 2 của form đăng ký', 'Luôn hiện'],
  'h.step_pay': ['Chuyển khoản', 'Payment', 'Tiêu đề bước 3 của form đăng ký', 'Luôn hiện'],
  'h.bank_name': ['Ngân hàng', 'Bank', 'Nhãn nhỏ trong khung chuyển khoản', 'CONFIG có BANK_NAME'],
  'h.bank_account': ['STK', 'Account number', 'Nhãn nhỏ trong khung chuyển khoản', 'CONFIG có BANK_ACCOUNT'],
  'h.bank_holder': ['Chủ tài khoản', 'Account holder', 'Nhãn nhỏ trong khung chuyển khoản', 'CONFIG có BANK_HOLDER'],
  'h.copy': ['Chép', 'Copy', 'Nút cạnh số tài khoản', 'Khung chuyển khoản'],
  'h.copied': ['Đã chép số tài khoản.', 'Account number copied.', 'Thông báo nhỏ', 'Bấm Chép'],
  's.my_package': ['Gói học của tôi', 'My package', 'Tiêu đề trên thẻ gói ở Tài khoản', 'Có gói'],
  's.left_unit': ['buổi còn đặt được', 'lessons left to book', 'Chữ dưới số lớn ở thẻ gói và banner điện thoại', 'Gói có số buổi'],
  's.days_unit': ['ngày còn lại của gói', 'days left in your package', 'Chữ dưới số lớn ở thẻ gói và banner điện thoại', 'Gói theo ngày'],
  's.left_word': ['Còn', 'Left', 'Chữ nhỏ trên số ngày ở banner điện thoại', 'Gói có số buổi và có hạn'],
  's.days_n': ['{n} ngày', '{n} days', 'Số ngày còn lại ở banner điện thoại', 'Gói có số buổi và có hạn'],
  's.days_left': ['Còn {n} ngày', '{n} days left', 'Dòng ở thẻ gói', 'Gói có số buổi và có hạn'],
  's.book_next': ['Đặt buổi tiếp theo', 'Book your next lesson', 'Nút ở thẻ gói', 'Luôn hiện'],
  's.learned': ['Đã học {n}', 'Done {n}', 'Chú giải thanh tiến độ gói', 'Gói có số buổi'],
  's.booked_n': ['Đã đặt {n}', 'Booked {n}', 'Chú giải thanh tiến độ gói', 'Gói có số buổi'],
  's.free_n': ['Chưa đặt {n}', 'Left {n}', 'Chú giải thanh tiến độ gói', 'Gói có số buổi'],
  's.history_recent': ['{n} buổi gần nhất', 'Latest {n} lessons', 'Dòng nhỏ cạnh tiêu đề lịch sử (học viên, tutor)', 'Có lịch sử'],
  's.meet_ready': ['Meet sẵn sàng', 'Meet is ready', 'Dòng ở buổi sắp tới', 'Buổi đã có link Meet'],
  's.cancel_until': ['Huỷ được trước {deadline}', 'You can cancel before {deadline}', 'Dòng cạnh nút huỷ', 'Còn huỷ được'],
  's.report_q': ['Có vấn đề? Báo đến {time}', 'Something wrong? Report until {time}', 'Dòng trên hai nút báo', 'Buổi còn báo được'],
  's.report_tutor': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor absent / tutor technical issue', 'Nút báo ở lịch sử học viên', 'Buổi còn báo được'],
  's.report_student': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student absent / student technical issue', 'Nút báo ở lịch sử học viên', 'Buổi còn báo được'],
  's.report_title': ['Báo “{label}” cho buổi này?', 'Report “{label}” for this lesson?', 'Tiêu đề hộp xác nhận lần hai', 'Bấm một trong hai nút báo'],
  's.report_tutor_note': ['Bạn cần có bằng chứng cụ thể (ảnh chụp màn hình, tin nhắn). Báo cáo ảnh hưởng đến kết quả ghi nhận buổi học.', 'You need clear evidence (screenshot, messages). The report affects how this lesson is recorded.', 'Ghi chú trong hộp xác nhận', 'Báo lỗi phía tutor'],
  's.report_student_note': ['Buổi học này bị trừ 1 lượt và không được bù. Sau khi xác nhận, bạn không thể kháng cáo buổi này.', 'This lesson uses 1 session and is not made up. After confirming, you cannot appeal it.', 'Khung đỏ trong hộp xác nhận', 'Báo lỗi phía học viên'],
  's.appeal': ['Kháng cáo', 'Appeal', 'Nút ở lịch sử học viên', 'Tutor ghi vắng học viên, còn hạn kháng cáo'],
  's.appeal_q': ['Không đúng? Kháng cáo đến {time}', 'Not right? Appeal until {time}', 'Dòng cạnh nút Kháng cáo', 'Còn hạn kháng cáo'],
  's.appeal_title': ['Kháng cáo kết quả buổi này?', 'Appeal the result of this lesson?', 'Tiêu đề hộp xác nhận', 'Bấm Kháng cáo'],
  's.appeal_note': ['Admin sẽ xem xét. Bạn nên chuẩn bị bằng chứng (ảnh chụp màn hình, tin nhắn).', 'The admin will review it. Keep your evidence (screenshot, messages).', 'Ghi chú trong hộp xác nhận', 'Bấm Kháng cáo'],
  's.report_done': ['Đã ghi báo cáo của bạn.', 'Your report was recorded.', 'Thông báo nhỏ', 'Sau khi báo'],
  's.disputed_note': ['Admin đang kiểm tra báo cáo của bạn.', 'The admin is checking your report.', 'Dòng ở buổi đang xem xét', 'Buổi đang xem xét'],
  's.no_deduct': ['Buổi này không bị trừ lượt.', 'This lesson does not use a session.', 'Dòng ở buổi lỗi phía tutor', 'Kết quả vắng tutor hoặc lỗi kỹ thuật tutor'],
  't.tab_history': ['Lịch sử', 'History', 'Tab lịch sử (máy tính)', 'Cổng tutor từ 900px'],
  't.hist_title': ['Lịch sử buổi học', 'Lesson history', 'Tiêu đề trang, mục lịch sử tutor', 'Luôn hiện'],
  't.hist_sub': ['{n} buổi gần nhất · {w} buổi chưa có kết quả', 'Latest {n} lessons · {w} without a result', 'Dòng dưới tiêu đề lịch sử', 'Tab Lịch sử'],
  't.hist_empty': ['Chưa có buổi nào.', 'No lessons yet.', 'Dòng thay bảng', 'Chưa có lịch sử'],
  't.col_time': ['Ngày giờ', 'Date and time', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_code': ['Mã buổi', 'Lesson ID', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_student': ['Học viên', 'Student', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_sid': ['Mã học viên', 'Student ID', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_result': ['Kết quả', 'Result', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.month': ['Tháng {m}', 'Month {m}', 'Dòng chia tháng trong bảng lịch sử', 'Tab Lịch sử'],
  't.month_n': ['{n} buổi', '{n} lessons', 'Số buổi của tháng trong bảng lịch sử', 'Tab Lịch sử'],
  't.choose': ['Chọn kết quả', 'Choose result', 'Nút ở buổi chờ kết quả', 'Còn chọn được'],
  't.due': ['Hạn {due}', 'Due {due}', 'Nhãn hạn ở buổi chờ kết quả', 'Còn hơn 24 giờ'],
  't.due_left': ['Còn {time} · hạn {due}', '{time} left · due {due}', 'Nhãn hạn ở buổi chờ kết quả', 'Còn không quá 24 giờ'],
  't.pick_first': ['Chọn một kết quả trước.', 'Choose a result first.', 'Thông báo nhỏ', 'Bấm Xác nhận khi chưa chọn'],
  't.res_completed_note': ['Có lương · trừ 1 buổi', 'Paid · uses 1 session', 'Dòng dưới lựa chọn Hoàn thành', 'Chọn kết quả'],
  't.res_sf_note': ['Có lương · trừ 1 buổi · cần bằng chứng', 'Paid · uses 1 session · evidence needed', 'Dòng dưới lựa chọn lỗi phía học viên', 'Chọn kết quả'],
  't.res_tf_note': ['Không lương · học viên được bù', 'Not paid · the student gets a make up', 'Dòng dưới lựa chọn lỗi phía tutor', 'Chọn kết quả'],
  't.sf_confirm_title': ['Xác nhận lỗi phía học viên?', 'Confirm a student side issue?', 'Tiêu đề hộp xác nhận bằng chứng', 'Tutor chọn vắng học viên'],
  't.sf_evidence': ['Bạn cần có bằng chứng cụ thể (ảnh chụp màn hình, tin nhắn). Học viên có thể kháng cáo.', 'You need clear evidence (screenshot, messages). The student can appeal.', 'Khung đỏ trong hộp xác nhận', 'Tutor chọn vắng học viên'],
  't.student_says': ['Học viên báo: {label}.', 'The student reported: {label}.', 'Khung ở buổi chờ kết quả', 'Học viên đã báo'],
  't.student_says_note': ['Nếu kết quả của bạn khác, admin sẽ xem xét buổi này.', 'If your result differs, the admin will review this lesson.', 'Khung ở buổi chờ kết quả', 'Học viên đã báo'],
  't.level_label': ['Trình độ {level}', 'Level {level}', 'Dòng dưới tên học viên', 'Học viên có trình độ'],
  't.need_now': ['Cần làm ngay', 'Do this now', 'Chữ nhỏ trên banner tutor', 'Còn buổi chờ xác nhận'],
  't.banner_wait': ['{n} buổi chờ bạn xác nhận', '{n} lesson(s) waiting for you', 'Tiêu đề banner tutor', 'Còn buổi chờ xác nhận'],
  't.banner_wait_sub': ['Buổi gấp nhất còn {time}. Quá hạn, buổi không được tính lương.', 'The most urgent one has {time} left. After the deadline it is not paid.', 'Dòng trên banner tutor', 'Còn buổi chờ xác nhận'],
  't.banner_go': ['Xác nhận ngay', 'Confirm now', 'Nút banner và dải đỏ', 'Còn buổi chờ xác nhận'],
  't.banner_next_eyebrow': ['Lịch sắp tới', 'Coming up', 'Chữ nhỏ trên banner tutor', 'Không còn buổi chờ'],
  't.banner_next': ['Bạn có {n} buổi sắp tới', 'You have {n} upcoming lesson(s)', 'Tiêu đề banner tutor', 'Không còn buổi chờ, có buổi sắp tới'],
  't.banner_next_sub': ['Buổi gần nhất: {when} với {name}. Các buổi đã dạy đều đã xác nhận.', 'Next: {when} with {name}. All taught lessons are confirmed.', 'Dòng trên banner tutor', 'Không còn buổi chờ, có buổi sắp tới'],
  't.banner_none': ['Chưa có buổi sắp tới', 'No upcoming lessons', 'Tiêu đề banner tutor', 'Không còn buổi chờ, chưa có buổi'],
  't.banner_none_sub': ['Mở thêm giờ rảnh để học viên đặt lịch. Các buổi đã dạy đều đã xác nhận.', 'Open more hours so students can book. All taught lessons are confirmed.', 'Dòng trên banner tutor', 'Không còn buổi chờ, chưa có buổi'],
  't.banner_week': ['Lịch cả tuần', 'Whole week', 'Nút banner, đầu mục Sắp tới', 'Cổng tutor'],
  't.banner_open': ['Mở giờ rảnh', 'Open hours', 'Nút banner tutor', 'Chưa có buổi sắp tới'],
  't.copy_short': ['Chép tiếp', 'Copy on', 'Nút ngắn dưới mỗi ngày ở tab Giờ rảnh (tên đầy đủ ở t.copy_day)', 'Tuần còn sửa được'],
  // <<< T4
  'a.pkg_contact_btn': ['Nhắn Zalo admin', 'Message admin on Zalo', 'Nút ở gói có giá 0', 'Gói có giá 0 và CONFIG ADMIN_ZALO_URL có link'],
  'a.pkg_none': ['Hiện chưa có gói đăng ký trên web. Nhắn Zalo admin để được tư vấn.', 'No package can be booked on the website right now. Message admin on Zalo.', 'Thay danh sách gói khi không còn gói có giá', 'Mọi gói đang bán đều có giá 0'],
  'a.file_label': ['Tải ảnh chụp chuyển khoản', 'Upload payment screenshot', 'Nút chọn ảnh trong form đăng ký và form gia hạn', 'Luôn hiện trong form'],
  'a.file_chosen': ['Đã chọn: {name}', 'Selected: {name}', 'Dòng dưới nút chọn ảnh. {name}: tên file', 'Sau khi chọn ảnh'],
  // ── Trang chủ ──
  'h.btn_portal': ['Vào lịch của tôi', 'My schedule', 'Nút góc trên bên phải trang chủ', 'Người xem đang đăng nhập'],
  'h.btn_login': ['Đăng nhập', 'Log in', 'Nút góc trên bên phải trang chủ', 'Người xem chưa đăng nhập'],
  'h.pkg_trial': ['{n} buổi trong {d} ngày', '{n} lessons within {d} days', 'Dòng mô tả dưới tên gói Trial. {n}: số buổi, {d}: số ngày', 'Danh sách gói ở form đăng ký'],
  'h.pkg_days': ['Không giới hạn số buổi trong {d} ngày, tối đa 1 buổi/ngày', 'Unlimited lessons for {d} days, up to 1 per day', 'Dòng mô tả dưới tên gói theo ngày. {d}: số ngày', 'Danh sách gói ở form đăng ký'],
  'h.pkg_days_count': ['{n} buổi trong {d} ngày, tối đa 1 buổi/ngày', '{n} lessons within {d} days, up to 1 per day', 'Dòng mô tả dưới tên gói theo ngày có số buổi. {n}: số buổi, {d}: số ngày', 'Danh sách gói ở form đăng ký (gói 10, 20 buổi)'],
  'h.pkg_sessions': ['{n} buổi', '{n} lessons', 'Dòng mô tả dưới tên gói theo buổi', 'Danh sách gói ở form đăng ký'],
  'h.bank_title': ['Chuyển khoản', 'Bank transfer', 'Tiêu đề khung thông tin chuyển khoản', 'CONFIG có thông tin ngân hàng'],
  'h.bank_note': ['Nội dung chuyển khoản: vui lòng chỉ ghi số điện thoại của bạn.', 'Transfer reference: Please enter only your phone number.', 'Dòng nhấn mạnh dưới thông tin ngân hàng', 'Cùng khung chuyển khoản'],
  'h.bank_qr_alt': ['Mã QR chuyển khoản ngân hàng', 'Bank transfer QR code', 'Chữ thay thế (alt) của ảnh mã QR trong khung chuyển khoản', 'CONFIG có BANK_QR_IMAGE và ảnh đọc được'],
  'h.hero_th': ['ฝึกพูดภาษาไทย', 'ฝึกพูดภาษาไทย', 'Chữ Thái nhỏ phía trên tiêu đề lớn', 'Luôn hiện'],
  'h.hero_title': ['Luyện nói tiếng Thái 1:1 với người bản xứ', '1:1 Thai speaking practice with native tutors', 'Tiêu đề lớn đầu trang chủ', 'Luôn hiện'],
  'h.hero_sub': ['Chọn giờ rảnh, hệ thống tự xếp tutor và gửi link Google Meet vào email của bạn.', 'Pick a time, the system assigns a tutor and sends the Google Meet link to your email.', 'Dòng giới thiệu dưới tiêu đề lớn', 'Luôn hiện'],
  'h.fact1_big': ['25′', '25′', 'Số lớn ở ô thông tin thứ nhất', 'Luôn hiện'],
  'h.fact1': ['mỗi buổi, slot 30 phút', 'per lesson, 30 minute slot', 'Chữ nhỏ dưới số lớn ở ô thứ nhất', 'Luôn hiện'],
  'h.fact2_big': ['08–24h', '08–24h', 'Số lớn ở ô thông tin thứ hai', 'Luôn hiện'],
  'h.fact2': ['mỗi ngày', 'every day', 'Chữ nhỏ ở ô thứ hai', 'Luôn hiện'],
  'h.fact3_deadline': ['hạn đặt và huỷ cho ngày mai', 'deadline to book or cancel for tomorrow', 'Chữ nhỏ ở ô thứ ba', 'Đang dùng luật 15:00 hôm trước'],
  'h.fact3_lead': ['đặt trước giờ học', 'book ahead of the lesson', 'Chữ nhỏ ở ô thứ ba', 'Bật BOOKING_LEAD_HOURS hoặc BOOK_UNTIL_START'],
  'h.fact3_lead_zero': ['Sát giờ', 'Last minute', 'Số lớn ở ô thứ ba', 'Đặt được tới trước giờ học'],
  'h.form_title': ['Đăng ký gói học', 'Register for a package', 'Tiêu đề form đăng ký', 'Luôn hiện'],
  'h.pkg_aria': ['Chọn gói', 'Choose a package', 'Đọc cho trình đọc màn hình ở danh sách gói', 'Luôn hiện'],
  'h.f_name': ['Họ và tên', 'Full name', 'Nhãn ô nhập trong form đăng ký', 'Luôn hiện'],
  'h.f_email': ['Email', 'Email', 'Nhãn ô nhập', 'Luôn hiện'],
  'h.f_email_hint': ['Dùng email bạn sẽ vào Google Meet để không phải chờ duyệt.', 'Use the email you will join Google Meet with, so you are let in straight away.', 'Dòng gợi ý dưới ô email', 'Luôn hiện'],
  'h.f_phone': ['Số điện thoại hoặc liên hệ (Zalo, WhatsApp, Line), không bắt buộc', 'Phone or contact (Zalo, WhatsApp, Line), optional', 'Nhãn ô nhập', 'Luôn hiện'],
  'h.f_phone_ph': ['Ví dụ 0912 345 678, +66 81 234 5678', 'For example 0912 345 678, +66 81 234 5678', 'Chữ mờ trong ô số điện thoại', 'Ô còn trống'],
  'h.f_phone_hint': ['Ghi theo cách bạn quen dùng, không cần định dạng. Số Việt Nam sẽ có link Zalo cho admin.', 'Write it any way you like, no format needed. A Vietnam number gets a Zalo link for admin.', 'Dòng gợi ý dưới ô số điện thoại', 'Luôn hiện'],
  'h.f_phone_bad': ['Tối đa 40 ký tự.', 'Up to 40 characters.', 'Dòng đỏ dưới ô số điện thoại', 'Rời ô khi số sai dạng'],
  'h.f_level': ['Trình độ hiện tại', 'Current level', 'Nhãn ô chọn', 'Luôn hiện'],
  'h.levels': ['Mới bắt đầu|Sơ cấp|Trung cấp|Khá', 'Beginner|Elementary|Intermediate|Advanced', 'Các lựa chọn trình độ, cách nhau dấu |. Hai thứ tiếng phải cùng số lựa chọn, cùng thứ tự (Sheets luôn lưu bản tiếng Việt)', 'Form đăng ký, tab Tài khoản của học viên'],
  'h.f_consent': ['Tôi đồng ý để thaiput lưu họ tên, email, số điện thoại và ảnh chuyển khoản để quản lý lịch học', 'I agree that thaiput stores my name, email, phone and payment screenshot to manage my lessons', 'Ô tick cuối form', 'Luôn hiện'],
  'h.f_policy': ['chính sách', 'policy', 'Chữ link tới trang chính sách', 'CONFIG có POLICY_URL'],
  'h.f_submit': ['Gửi đăng ký', 'Send registration', 'Nút cuối form', 'Luôn hiện'],
  'h.help': ['Cần hỗ trợ?', 'Need help?', 'Tiêu đề mục liên hệ cuối trang', 'CONFIG có Zalo hoặc website'],
  'h.err_name': ['Nhập họ và tên.', 'Enter your full name.', 'Hộp báo đỏ dưới form', 'Gửi khi ô tên trống'],
  'h.err_consent': ['Vui lòng đồng ý chính sách xử lý dữ liệu cá nhân.', 'Please accept the data policy.', 'Hộp báo đỏ dưới form', 'Gửi khi chưa tick ô đồng ý'],
  'h.done_title': ['Đã nhận đăng ký', 'Registration received', 'Tiêu đề khung xanh sau khi gửi', 'Gửi đăng ký thành công'],
  'h.done_code': ['Mã nội dung chuyển khoản của bạn:', 'Your transfer reference:', 'Dòng trước mã chuyển khoản', 'Gửi đăng ký thành công'],
  'h.done_note': ['Admin sẽ xác nhận trong giờ làm việc và gửi link đăng nhập qua email {email}. Nhớ kiểm tra cả mục Spam.', 'Admin will confirm during working hours and send your login link to {email}. Please also check Spam.', 'Dòng cuối khung xanh. {email}: email đã nhập', 'Gửi đăng ký thành công'],
  // ── Đăng nhập ──
  'l.btn_home': ['Trang chủ', 'Home', 'Nút góc trên bên phải trang đăng nhập', 'Luôn hiện'],
  'l.title': ['Đăng nhập', 'Log in', 'Tiêu đề lớn', 'Luôn hiện'],
  'l.intro': ['Nhập email đã đăng ký. Bạn sẽ nhận link đăng nhập, không cần mật khẩu.', 'Enter your registered email. You will get a login link, no password needed.', 'Dòng dưới tiêu đề. Có thể dùng thẻ <br>', 'Luôn hiện'],
  'l.submit': ['Gửi link đăng nhập', 'Send login link', 'Nút dưới ô email', 'Luôn hiện'],
  'l.storage_warn': ['Trình duyệt đang chặn lưu đăng nhập trong trang nhúng, bạn có thể phải đăng nhập lại mỗi lần mở. Mở trang toàn màn hình để giữ đăng nhập.', 'Your browser blocks saving the login inside this embedded page, so you may need to log in each time. Open the page full screen to stay logged in.', 'Hộp vàng dưới form', 'Trình duyệt chặn bộ nhớ (thường gặp khi nhúng trong Google Sites)'],
  'l.sent': ['Nếu email có trong hệ thống, link đăng nhập đã được gửi. Kiểm tra hộp thư (cả mục Spam). Hạn dùng ghi trong thư. Mỗi email xin link 1 lần mỗi giờ.', 'If the email is registered, a login link has been sent. Check your inbox (and Spam). The time limit is in the email. Each email can request a link once per hour.', 'Hộp xanh sau khi bấm gửi', 'Bấm Gửi link đăng nhập (không cho biết email có hay không)'],
  'l.signing': ['Đang đăng nhập...', 'Signing in...', 'Chữ giữa màn hình', 'Vừa mở link đăng nhập trong email'],
  'l.fail': ['Không đăng nhập được', 'Sign in failed', 'Tiêu đề lớn', 'Link đăng nhập sai, đã dùng, hết hạn'],
  'l.again': ['Yêu cầu gửi lại liên kết đăng nhập mới', 'Request a new login link', 'Nút dưới hộp báo lỗi', 'Đăng nhập bằng link không thành công'],
  'l.google': ['Admin: đăng nhập bằng tài khoản Google', 'Admin: sign in with Google', 'Nút dưới form email', 'CONFIG có GOOGLE_LOGIN_URL'],
  'l.google_note': ['Mở ở thẻ mới; đăng nhập xong, trang quản trị mở ở thẻ đó. Dùng đúng tài khoản Google đã đăng ký với thaiput. Trình duyệt có nhiều tài khoản Google thì mở cửa sổ ẩn danh.', 'Opens in a new tab; after signing in, the admin page opens there. Use the Google account registered with thaiput. If your browser has several Google accounts, use a private window.', 'Dòng nhỏ dưới nút Google', 'Cùng nút Google'],
  'l.google_wait': ['Đang đăng nhập bằng Google...', 'Signing in with Google...', 'Chữ giữa màn hình', 'Vừa quay về từ trang đăng nhập Google'],
  'l.google_bad': ['Link đăng nhập Google không hợp lệ. Mở lại nút đăng nhập Google.', 'The Google sign in link is not valid. Open the Google sign in button again.', 'Hộp báo đỏ', 'Link quay về từ Google sai dạng'],
  // ── Cổng học viên ──
  's.pill_active': ['Đang dùng', 'Active', 'Nhãn tròn trên thẻ gói học', 'Gói đang chạy'], 's.pill_inactive': ['Chưa kích hoạt', 'Not started', 'Nhãn tròn trên thẻ gói học', 'Gói chưa học buổi nào'],
  's.pill_queued': ['Nối tiếp', 'Queued', 'Nhãn tròn trên thẻ gói học', 'Gói mua thêm, chờ gói hiện tại hết'], 's.pill_expired': ['Hết hạn', 'Expired', 'Nhãn tròn trên thẻ gói học', 'Gói đã hết hạn'],
  's.pass_label': ['Gói học', 'Package', 'Chữ nhỏ đầu thẻ gói học', 'Có gói'],
  's.pass_from': ['Từ', 'From', 'Nhãn ngày bắt đầu trên thẻ gói học', 'Gói đã bắt đầu'], 's.pass_to': ['Đến', 'To', 'Nhãn ngày kết thúc trên thẻ gói học', 'Gói đã bắt đầu'],
  's.pass_inactive': ['Gói bắt đầu tính từ ngày bạn học buổi đầu tiên.', 'Your package starts counting from your first lesson.', 'Dòng trên thẻ gói học', 'Gói chưa học buổi nào'],
  's.pass_next': ['Gói này dùng sau gói mua trước. Gói trước hết lượt thì gói này bắt đầu từ buổi đầu tiên bạn đặt bằng gói này; gói trước còn lượt thì gói này bắt đầu sau ngày cuối của gói trước.', 'This package comes after your earlier one. Once that one has no lessons left, this package starts from the first lesson you book with it; while it still has lessons, this package starts after its last day.', 'Dòng trên thẻ gói học', 'Gói mua thêm chưa có ngày vì đang chờ gói trước'],
  's.pass_left': ['Còn {left}/{total} buổi', '{left}/{total} lessons left', 'Dòng trên thẻ gói học', 'Gói tính theo số buổi (Trial, gói buổi)'],
  's.pass_daily': ['Tối đa 1 buổi/ngày', 'Up to 1 lesson per day', 'Dòng trên thẻ gói học', 'Gói theo ngày'],
  's.no_package': ['Bạn chưa có gói học. Đăng ký gói ở tab Tài khoản.', 'You have no package yet. Register one in the Account tab.', 'Hộp vàng đầu cổng', 'Tài khoản chưa có gói'],
  's.range': ['{from} đến {to}', '{from} to {to}', 'Khoảng ngày trên thẻ gói', 'Có gói'],
  's.logout': ['Thoát', 'Log out', 'Nút góc trên bên phải', 'Luôn hiện'],
  's.needs_phone': ['Vui lòng bổ sung số điện thoại ở tab Tài khoản để admin liên hệ khi cần.', 'Please add your phone number in the Account tab so admin can reach you.', 'Hộp vàng đầu cổng', 'Hồ sơ chưa có số điện thoại'],
  's.me_phone_ph': ['Ví dụ 0912 345 678, +66 81 234 5678', 'For example 0912 345 678, +66 81 234 5678', 'Chữ mờ trong ô số điện thoại ở tab Tài khoản', 'Ô còn trống'],
  's.suspended': ['Tài khoản đang tạm khoá: bạn xem được lịch nhưng chưa đặt được buổi mới. Nhắn Zalo admin để được hỗ trợ.', 'Your account is suspended: you can view your schedule but cannot book new lessons. Message admin on Zalo for help.', 'Hộp vàng đầu cổng', 'USERS.status = SUSPENDED'],
  's.btn_book': ['Đặt lịch', 'Book', 'Nút trên thẻ gói học', 'Có gói dùng được'],
  's.nav_aria': ['Điều hướng', 'Navigation', 'Đọc cho trình đọc màn hình ở thanh tab', 'Luôn có'],
  's.tab_book': ['Đặt lịch', 'Book', 'Tab thứ nhất (thanh dưới trên điện thoại, cột trái trên máy tính)', 'Luôn hiện'],
  's.tab_lessons': ['Lịch của tôi', 'My lessons', 'Tab thứ hai', 'Luôn hiện'], 's.tab_account': ['Tài khoản', 'Account', 'Tab thứ ba', 'Luôn hiện'],
  's.book_title': ['Chọn buổi học', 'Choose your lessons', 'Tiêu đề tab Đặt lịch', 'Mở tab Đặt lịch'],
  's.book_per_day': ['Mỗi ngày 1 buổi', '1 lesson per day', 'Nhãn nhỏ cạnh tiêu đề', 'Gói theo ngày'],
  's.book_empty': ['Hiện chưa có slot nào còn đặt được. Tutor mở lịch tuần sau vào cuối tuần này; quay lại sau nhé.', 'No open slots right now. Tutors open next week at the end of this week; please check back later.', 'Hộp báo trong tab Đặt lịch', 'Không còn slot nào đặt được'],
  's.day_booked': ['Đã có buổi', 'Booked', 'Nhãn bên phải mỗi ngày', 'Ngày đó đã có buổi (gói 1 buổi mỗi ngày)'],
  's.day_free': ['{n} giờ trống', '{n} open', 'Nhãn bên phải mỗi ngày. {n}: số giờ còn trống', 'Ngày còn slot'],
  's.rule_until_start': ['Đặt được tới <b>trước giờ học</b>. Huỷ phải trước <b>{cancel}</b> hôm trước, sau giờ đó (kể cả buổi đặt sát giờ) buổi học vẫn được tính.', 'You can book until <b>the lesson starts</b>. Cancel before <b>{cancel}</b> the day before; after that (including last minute bookings) the lesson is counted.', 'Khung luật dưới tiêu đề tab Đặt lịch', 'CONFIG BOOK_UNTIL_START = TRUE'],
  's.rule_lead': ['Đặt trước giờ học ít nhất <b>{hours} tiếng</b>. Huỷ phải trước <b>{cancel}</b> hôm trước, sau giờ đó (kể cả buổi đặt sát giờ) buổi học vẫn được tính.', 'Book at least <b>{hours} hour(s)</b> before the lesson. Cancel before <b>{cancel}</b> the day before; after that the lesson is counted.', 'Khung luật dưới tiêu đề tab Đặt lịch', 'CONFIG BOOKING_LEAD_HOURS lớn hơn 0'],
  's.rule_day_before': ['Đặt cho ngày mai trước <b>{cutoff}</b> hôm nay. Huỷ cũng phải trước {cancel} hôm trước, sau giờ đó buổi học vẫn được tính.', 'Book tomorrow\'s lessons before <b>{cutoff}</b> today. Cancel before {cancel} the day before; after that the lesson is counted.', 'Khung luật dưới tiêu đề tab Đặt lịch', 'Luật mặc định 15:00 hôm trước'],
  's.bar_selected': ['{n} buổi đã chọn', '{n} selected', 'Thanh dưới cùng tab Đặt lịch', 'Đã chọn ít nhất 1 giờ'],
  's.bar_book': ['Đặt {n} buổi', 'Book {n}', 'Nút trên thanh dưới cùng', 'Đã chọn ít nhất 1 giờ'],
  's.booking': ['Đang đặt...', 'Booking...', 'Chữ trên nút trong lúc chờ', 'Sau khi bấm Đặt'],
  's.err_book': ['Chưa đặt được.', 'Could not book.', 'Thông báo nhỏ', 'Đặt không thành công, không có lý do cụ thể'],
  's.res_ok': ['Đã đặt', 'Booked', 'Nhãn xanh trong hộp kết quả', 'Buổi đặt thành công'], 's.res_bad': ['Chưa đặt được', 'Not booked', 'Nhãn đỏ trong hộp kết quả', 'Buổi đặt không thành công'],
  's.tutor_prefix': ['Tutor', 'Tutor', 'Chữ trước tên tutor', 'Hộp kết quả, Lịch của tôi'],
  's.res_title_ok': ['Đã đặt {n} buổi', '{n} lesson(s) booked', 'Tiêu đề hộp kết quả', 'Có ít nhất 1 buổi thành công'],
  's.res_title_none': ['Chưa đặt được buổi nào', 'No lessons booked', 'Tiêu đề hộp kết quả', 'Không buổi nào thành công'],
  's.res_meet_note': ['Email xác nhận đã gửi. Link Google Meet có trong thư mời Google Calendar và ở mục Lịch của tôi, trước giờ học.', 'A confirmation email has been sent. The Google Meet link comes with the Google Calendar invitation and appears in My lessons before the lesson.', 'Dòng cuối hộp kết quả', 'Có ít nhất 1 buổi thành công'],
  's.meet_pending': ['Link Meet sẽ có trong thư mời Google Calendar trước giờ học.', 'The Meet link comes with the Google Calendar invitation before the lesson.', 'Dòng nhỏ ở mỗi buổi sắp tới', 'Buổi chưa có sự kiện Calendar (hàng đợi)'],
  's.meet_pending_at': ['Link Meet có trong thư mời Google Calendar, gửi khoảng {when}.', 'The Meet link comes with the Google Calendar invitation, around {when}.', 'Dòng nhỏ ở mỗi buổi sắp tới. {when}: giờ ngày dự kiến', 'Như trên, khi biết giờ dự kiến'],
  's.res_go_lessons': ['Xem lịch của tôi', 'See my lessons', 'Nút trong hộp kết quả', 'Sau khi đặt'], 's.res_more': ['Đặt thêm', 'Book more', 'Nút trong hộp kết quả', 'Sau khi đặt'],
  's.join': ['Vào phòng', 'Join', 'Nút xanh ở buổi sắp tới', 'Buổi đã có link Meet'], 's.cancel': ['Huỷ buổi', 'Cancel', 'Nút ở buổi sắp tới', 'Còn trong hạn huỷ'], 's.cancelling': ['Đang huỷ...', 'Cancelling...', 'Chữ trên nút trong lúc chờ', 'Sau khi bấm Huỷ'],
  's.cancel_passed': ['Hạn huỷ đã qua ({deadline})', 'Cancellation deadline passed ({deadline})', 'Dòng nhỏ thay nút Huỷ', 'Quá hạn huỷ'],
  's.upcoming': ['Sắp tới', 'Upcoming', 'Tiêu đề mục trong tab Lịch của tôi', 'Luôn hiện'],
  's.upcoming_empty': ['Chưa có buổi nào sắp tới. Chọn giờ ở tab Đặt lịch.', 'No upcoming lessons. Pick a time in the Book tab.', 'Dòng thay danh sách', 'Không có buổi sắp tới'],
  's.history': ['Lịch sử', 'History', 'Tiêu đề mục', 'Luôn hiện'], 's.history_empty': ['Chưa có buổi nào.', 'No lessons yet.', 'Dòng thay danh sách', 'Chưa có buổi nào đã qua'],
  's.tutor_issue': ['Tutor vắng hoặc có vấn đề?', 'Tutor absent or a problem?', 'Tiêu đề mục liên hệ cuối tab Lịch của tôi', 'Luôn hiện'],
  's.cancel_q': ['Huỷ buổi {date} lúc {slot}?', 'Cancel the lesson on {date} at {slot}?', 'Tiêu đề hộp hỏi lại', 'Bấm Huỷ buổi'],
  's.cancel_note': ['Huỷ trước 15:00 hôm trước thì buổi không bị tính. Sự kiện trên Google Calendar cũng được huỷ.', 'Cancelling before 15:00 the day before does not count the lesson. The Google Calendar event is also cancelled.', 'Dòng trong hộp hỏi lại', 'Bấm Huỷ buổi'],
  's.cancel_yes': ['Huỷ buổi này', 'Cancel this lesson', 'Nút đỏ trong hộp hỏi lại', 'Bấm Huỷ buổi'], 's.cancel_no': ['Giữ lại', 'Keep it', 'Nút trong hộp hỏi lại', 'Bấm Huỷ buổi'],
  's.cancel_done': ['Đã huỷ buổi {date} {slot}', 'Cancelled {date} {slot}', 'Thông báo nhỏ', 'Huỷ thành công'],
  's.err_cancel': ['Chưa huỷ được.', 'Could not cancel.', 'Thông báo nhỏ', 'Huỷ không thành công'],
  's.me_title': ['Thông tin của tôi', 'My details', 'Tiêu đề form hồ sơ ở tab Tài khoản', 'Luôn hiện'],
  's.me_name': ['Tên hiển thị', 'Display name', 'Nhãn ô nhập', 'Luôn hiện'], 's.me_phone': ['Số điện thoại (Zalo)', 'Phone (Zalo)', 'Nhãn ô nhập', 'Luôn hiện'], 's.me_level': ['Trình độ', 'Level', 'Nhãn ô chọn', 'Luôn hiện'],
  's.me_save': ['Xác nhận thay đổi', 'Confirm changes', 'Nút cuối form hồ sơ', 'Luôn hiện'], 's.me_saved': ['Đã lưu thông tin', 'Saved', 'Thông báo nhỏ', 'Lưu hồ sơ thành công'], 's.err_save': ['Chưa lưu được.', 'Could not save.', 'Thông báo nhỏ', 'Lưu hồ sơ không thành công'],
  's.renew_title': ['Gia hạn hoặc mua thêm gói', 'Renew or buy another package', 'Tiêu đề form gia hạn', 'Luôn hiện ở tab Tài khoản'],
  's.renew_submit': ['Gửi yêu cầu gia hạn', 'Send renewal request', 'Nút cuối form gia hạn', 'Luôn hiện'],
  's.renew_note': ['Gói mới tự nối tiếp ngay sau gói hiện tại, không mất ngày nào.', 'The new package starts right after your current one, no days lost.', 'Dòng dưới tiêu đề form gia hạn', 'Luôn hiện'],
  's.renew_pick': ['Chọn gói muốn gia hạn.', 'Choose a package to renew.', 'Thông báo nhỏ', 'Gửi khi chưa chọn gói'],
  's.renew_done_title': ['Đã gửi yêu cầu gia hạn', 'Renewal request sent', 'Tiêu đề hộp sau khi gửi', 'Gửi gia hạn thành công'],
  's.renew_done_code': ['Mã nội dung chuyển khoản:', 'Transfer reference:', 'Dòng trước mã chuyển khoản', 'Gửi gia hạn thành công'],
  's.renew_done_note': ['Admin xác nhận xong, gói mới hiện ở đầu trang.', 'Once admin confirms, the new package shows at the top.', 'Dòng cuối hộp', 'Gửi gia hạn thành công'],
  's.contact_title': ['Liên hệ admin', 'Contact admin', 'Tiêu đề mục liên hệ ở tab Tài khoản', 'Luôn hiện'],
  's.logout_full': ['Đăng xuất', 'Log out', 'Nút cuối tab Tài khoản', 'Luôn hiện'],
  // ── Nhãn trạng thái buổi học (cổng học viên) ──
  'st.awaiting': ['Chờ tutor xác nhận', 'Waiting for tutor', 'Nhãn tròn ở mỗi buổi trong Lịch của tôi', 'Buổi đã diễn ra, tutor chưa chọn kết quả'],
  'st.CONFIRMED': ['Xác nhận', 'Confirmed', 'Nhãn tròn ở mỗi buổi', 'Buổi sắp tới đã đặt'], 'st.PENDING_REASSIGN': ['Chờ xác nhận', 'Pending', 'Nhãn tròn ở mỗi buổi', 'Tutor xin huỷ, admin đang xếp người thay'],
  'st.COMPLETED': ['Hoàn thành', 'Completed', 'Nhãn tròn ở mỗi buổi', 'Buổi đã học'],
  'st.STUDENT_ABSENT': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student absent / student technical issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo học viên vắng hoặc lỗi kỹ thuật phía học viên'], 'st.TECH_ISSUE': ['Vấn đề kỹ thuật', 'Technical issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo lỗi kỹ thuật'],
  'st.TUTOR_ABSENT': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor absent / tutor technical issue', 'Nhãn tròn ở mỗi buổi', 'Tutor, học viên hoặc admin ghi lỗi phía tutor'],
  'st.DISPUTED': ['Đang xem xét', 'Under review', 'Nhãn tròn ở mỗi buổi', 'Học viên và tutor ghi khác nhau, chờ admin quyết định'],
  'st.AUTO_DONE': ['Hoàn thành', 'Completed', 'Nhãn tròn ở mỗi buổi (trang học viên)', 'Hết hạn tutor chọn kết quả: buổi tính là đã học'],
  't.st.AUTO_DONE': ['Không tính lương vì không cập nhật kết quả buổi học', 'Not paid: the lesson result was not updated', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Hết hạn chọn kết quả'],
  't.st.NOT_COMPLETED': ['Không hoàn thành (không tính lương)', 'Not completed (unpaid)', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Buổi Không hoàn thành từ bản cũ'],
  't.st.CANCELLED_STUDENT': ['Huỷ bởi học viên', 'Cancelled by student', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Học viên huỷ'],
  't.st.CANCELLED_TUTOR': ['Bạn đã huỷ', 'Cancelled by you', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Tutor huỷ được duyệt'],
  'st.CANCELLED_STUDENT': ['Huỷ bởi học viên', 'Cancelled by you', 'Nhãn tròn ở mỗi buổi', 'Học viên huỷ'], 'st.CANCELLED_TUTOR': ['Huỷ bởi tutor', 'Cancelled by tutor', 'Nhãn tròn ở mỗi buổi', 'Tutor huỷ được duyệt'],
  'st.CANCELLED_ADMIN': ['Huỷ bởi admin', 'Cancelled by admin', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ'],
  'st.NOT_COMPLETED': ['Trường đang kiểm tra', 'Under review', 'Nhãn tròn ở mỗi buổi (trang học viên)', 'Buổi Không hoàn thành: tutor không chọn kết quả sau RESULT_EXPIRE_AFTER_HOURS giờ. Học viên thấy nhãn trung tính, buổi vẫn tính là đã dùng tới khi trường làm rõ'],
  's.week_banner_title': ['Đã có giờ học tuần sau', 'Next week is open for booking', 'Chữ đậm ở hộp xanh đầu trang học viên', 'Từ STUDENT_WEEK_BANNER_FROM tới 00:00 thứ Hai, khi tuần sau đã có giờ còn đặt được'],
  's.week_banner': ['Tuần bắt đầu thứ Hai {monday} đã có giờ trống. Buổi thứ Hai phải đặt trước {cutoff} Chủ nhật.', 'The week starting Monday {monday} has open slots. Monday lessons must be booked before {cutoff} on Sunday.', 'Dòng dưới tiêu đề hộp xanh. {monday}: ngày, {cutoff}: giờ hạn đặt', 'Cùng hộp xanh'],
  // 8.1.12 (D19)
  's.notice_title': ['Nhắc gói học: {package}', 'Package reminder: {package}', 'Tiêu đề khung vàng đầu cổng học viên. {package}: tên gói', 'Gói còn ít lượt (LOW_SESSIONS_NOTICE) hoặc còn EXPIRY_NOTICE_DAYS ngày, chưa mua gói tiếp'],
  's.notice_left': ['Còn {left} trên {total} lượt chưa đặt.', 'Lessons left to book: {left} of {total}.', 'Dòng trong khung vàng', 'Gói sắp hết lượt'],
  's.notice_used': ['Đã đặt hoặc dùng hết {total} lượt của gói.', 'All {total} lessons of this package are used or booked.', 'Dòng trong khung vàng', 'Gói hết lượt'],
  's.notice_expiry': ['Hết hạn ngày {date}, còn {days} ngày.', 'Ends on {date}. Days left: {days}.', 'Dòng trong khung vàng', 'Còn EXPIRY_NOTICE_DAYS ngày trở xuống'],
  's.notice_today': ['Hết hạn hôm nay, {date}.', 'Ends today, {date}.', 'Dòng trong khung vàng', 'Ngày hết hạn gói'],
  's.notice_btn': ['Gia hạn', 'Renew', 'Nút trong khung vàng, mở form gia hạn', 'Cùng khung vàng'],
  's.week_banner_btn': ['Đặt lịch tuần sau', 'Book next week', 'Nút trong hộp xanh', 'Cùng hộp xanh'],
  's.week_banner_seen': ['Đã xem', 'Got it', 'Nút ẩn hộp xanh trên thiết bị này', 'Cùng hộp xanh'],
  'st.CANCELLED_LATE': ['Huỷ muộn (tính là đã học)', 'Cancelled late (counted)', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ từ 15:00 hôm trước theo yêu cầu học viên'],
  // Chunk 5M: bù buổi trên thẻ gói của học viên
  's.comp_note': ['Đã cộng {days} ngày bù. Hạn mới: {end}', '{days} make up days added. New end date: {end}', 'Dòng nhỏ dưới hạn gói trên thẻ gói', 'Gói có ngày bù (buổi lỗi phía trường, hoặc admin cộng)'],
  's.start_pending': ['Gói bắt đầu tính từ buổi học hoàn chỉnh đầu tiên', 'The package starts on your first completed lesson', 'Dòng nhỏ dưới ngày bắt đầu trên thẻ gói', 'Gói theo ngày chưa có buổi hoàn chỉnh đầu tiên (ngày bắt đầu còn tạm tính)'],
  // Lý do trong email COMP_EXTENDED (biến reason). Không nêu tên tutor.
  'comp.reason.TUTOR_ABSENT': ['tutor vắng', 'the tutor was absent', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi được bù vì Vắng tutor'],
  'comp.reason.CANCELLED_TUTOR': ['tutor bận, không có người thay', 'the tutor was unavailable and no substitute was found', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi được bù vì tutor huỷ, không có người thay'],
  'comp.reason.CANCELLED_ADMIN': ['trường huỷ buổi', 'the school cancelled the lesson', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi được bù vì admin huỷ trước 15:00 hôm trước'],
  'comp.reason.TECH_TUTOR': ['sự cố kỹ thuật phía trường', 'a technical issue on our side', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi kỹ thuật, lỗi tutor'],
  'comp.reason.TECH_OBJECTIVE': ['sự cố kỹ thuật ngoài ý muốn', 'an unexpected technical issue', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi kỹ thuật, lỗi khách quan'],
  // ── Cổng tutor ──
  't.logout': ['Thoát', 'Log out', 'Nút góc trên bên phải', 'Luôn hiện'], 't.save': ['Xác nhận', 'Confirm', 'Nút lưu giờ rảnh', 'Có thay đổi chưa lưu'], 't.saving': ['Đang gửi...', 'Sending...', 'Chữ trên nút trong lúc chờ', 'Sau khi bấm Lưu'],
  't.nav_aria': ['Điều hướng', 'Navigation', 'Đọc cho trình đọc màn hình ở thanh tab', 'Luôn có'],
  't.tab_schedule': ['Lịch dạy', 'Schedule', 'Tab thứ nhất', 'Luôn hiện'], 't.tab_avail': ['Giờ rảnh', 'Availability', 'Tab thứ hai', 'Luôn hiện'], 't.tab_confirm': ['Cần xác nhận', 'To confirm', 'Tab thứ ba', 'Luôn hiện'],
  't.upcoming': ['Sắp tới', 'Upcoming', 'Tiêu đề tab Lịch dạy', 'Luôn hiện'],
  't.open_meet': ['Mở Meet', 'Open Meet', 'Nút xanh ở mỗi buổi', 'Buổi đã có link Meet'],
  't.upcoming_empty': ['Chưa có buổi dạy sắp tới. Mở thêm giờ ở tab Giờ rảnh.', 'No upcoming lessons yet. Open more slots in Availability.', 'Dòng thay danh sách', 'Không có buổi sắp tới'],
  't.help': ['Cần hỗ trợ?', 'Need help?', 'Tiêu đề mục liên hệ', 'Luôn hiện'],
  't.avail_title': ['Giờ rảnh', 'Availability', 'Tiêu đề tab Giờ rảnh', 'Luôn hiện'],
  't.this_week': ['Tuần này', 'This week', 'Nút chọn tuần', 'Luôn hiện'], 't.next_week': ['Tuần sau', 'Next week', 'Nút chọn tuần', 'Luôn hiện'],
  't.deadline': ['Hạn chốt lịch tuần {week}: <b class="mono">{deadline}</b>', 'Deadline for the week of {week}: <b class="mono">{deadline}</b>', 'Dòng dưới nút chọn tuần', 'Luôn hiện'],
  't.deadline_locked': ['. <b>Tuần này đã chốt:</b> bạn không thêm giờ được nữa, chỉ admin mở thêm. Bỏ giờ đang mở phải gửi yêu cầu cho admin duyệt. Buổi đã có học viên mà huỷ thì bạn không được tính lương buổi đó.', '. <b>This week is locked:</b> you can no longer add slots, only admin can. Removing an open slot sends a request for admin approval. If a student has booked the slot and it is cancelled, you are not paid for that lesson.', 'Nối sau dòng hạn chốt', 'Đã qua hạn chốt'],
  't.deadline_open': ['. Thêm hoặc bỏ giờ tự do trước hạn chốt.', '. Add or remove slots freely before the deadline.', 'Nối sau dòng hạn chốt', 'Chưa tới hạn chốt'],
  't.legend': ['Rảnh|Có học viên|Chờ duyệt|Đã khoá|Nghỉ', 'Open|Booked|Pending|Blocked|Off', 'Chú thích màu dưới lưới, đúng 5 chữ cách nhau dấu |', 'Luôn hiện'],
  't.copy_day': ['Chép ngày này sang các ngày còn lại trong tuần', 'Copy this day to the rest of the week', 'Nút dưới mỗi ngày', 'Luôn hiện'],
  't.copied': ['Đã chép. Xem lại rồi bấm Xác nhận.', 'Copied. Review, then tap Confirm.', 'Thông báo nhỏ', 'Sau khi chép ngày'],
  't.blocked': ['Yêu cầu huỷ đã được duyệt: giờ này bị khoá. Nhắn Zalo admin để mở lại.', 'Cancellation approved: this slot is locked. Message admin on Zalo to reopen.', 'Thông báo nhỏ', 'Chạm vào giờ đã khoá'],
  't.cancel_q': ['Xin huỷ giờ {slot}?', 'Request to cancel {slot}?', 'Tiêu đề hộp hỏi lại', 'Bỏ giờ đã có học viên'],
  't.cancel_note': ['Giờ này đã có học viên. Admin phải duyệt; nếu duyệt, tutor khác sẽ dạy thay. Trong lúc chờ, hãy chuẩn bị dạy như bình thường.', 'A student is booked in this slot. Admin must approve; if approved, another tutor takes the lesson. Until then, please plan to teach it.', 'Dòng trong hộp hỏi lại', 'Bỏ giờ đã có học viên'],
  't.cancel_note_locked': ['Tuần này đã chốt nên bỏ giờ là gửi yêu cầu cho admin duyệt. Admin có quyền từ chối; bị từ chối thì bạn vẫn dạy giờ này.', 'This week is locked, so removing a slot sends a request to admin. Admin may refuse it; if refused you still teach at this time.', 'Dòng trong hộp hỏi lại', 'Bỏ giờ chưa có học viên của tuần đã chốt'],
  't.cancel_note_pay': ['Buổi đã có học viên mà huỷ thì bạn không được tính lương buổi đó.', 'If a student has booked this slot and it is cancelled, you are not paid for that lesson.', 'Khung cảnh báo trong hộp hỏi lại', 'Bỏ giờ cần admin duyệt'],
  't.cancel_yes': ['Gửi yêu cầu huỷ', 'Request cancellation', 'Nút đỏ trong hộp hỏi lại', 'Bỏ giờ đã có học viên'], 't.cancel_no': ['Giữ giờ này', 'Keep slot', 'Nút trong hộp hỏi lại', 'Bỏ giờ đã có học viên'],
  't.count_open': ['{n} giờ rảnh', '{n} open', 'Nhãn mỗi ngày', 'Ngày có giờ rảnh'], 't.count_off': ['nghỉ', 'off', 'Nhãn mỗi ngày', 'Ngày không mở giờ nào'],
  't.changes': ['{n} thay đổi', '{n} change(s)', 'Thanh dưới cùng tab Giờ rảnh', 'Có thay đổi chưa lưu'],
  't.err_save': ['Chưa lưu được.', 'Could not save.', 'Thông báo nhỏ', 'Lưu không thành công'],
  't.saved': ['Đã xác nhận', 'Confirmed', 'Thông báo nhỏ', 'Lưu thành công'],
  't.saved_open': ['Đã mở {n} giờ', '{n} slot(s) opened', 'Dòng trong hộp kết quả', 'Sau khi lưu'], 't.saved_removed': ['Đã bỏ {n} giờ', '{n} slot(s) removed', 'Dòng trong hộp kết quả', 'Sau khi lưu'],
  't.saved_pending': ['{n} yêu cầu bỏ giờ đã gửi admin duyệt', '{n} removal(s) sent to admin for approval', 'Dòng trong hộp kết quả', 'Sau khi lưu, có giờ đã có học viên'],
  't.saved_bad': ['{n} thay đổi không được nhận (giờ đã qua, quá 4 tuần, hoặc giờ bị khoá)', '{n} change(s) not allowed (time already passed, more than 4 weeks ahead, or slot locked)', 'Dòng trong hộp kết quả', 'Sau khi lưu, có thay đổi bị từ chối'],
  't.saved_locked': ['{n} giờ không mở được vì tuần đã chốt: chỉ admin mở thêm.', '{n} slot(s) not opened because the week is locked: only admin can add them.', 'Dòng trong hộp kết quả', 'Sau khi lưu, có giờ thêm vào tuần đã chốt'],
  't.confirm_title': ['Xác nhận buổi đã dạy', 'Confirm finished lessons', 'Tiêu đề tab Cần xác nhận', 'Luôn hiện'],
  't.confirm_note': ['Chọn kết quả cho từng buổi rồi bấm Xác nhận. Quá {expire} giờ sau giờ học mà chưa chọn thì buổi tính là đã học và không có lương.', 'Choose the result of each lesson, then tap Confirm. After {expire} hours without a result, the lesson counts as taken and is not paid.', 'Dòng dưới tiêu đề. {notice}, {expire}: CONFIG RESULT_NOTICE_AFTER_HOURS, RESULT_EXPIRE_AFTER_HOURS', 'Luôn hiện'],
  't.overdue': ['Quá hạn chọn kết quả. Chọn ngay, nếu không lúc {at} buổi sẽ tính là đã học và không có lương.', 'Result overdue. Choose now, or at {at} the lesson counts as taken and is not paid.', 'Hộp đỏ dưới buổi trong tab Cần xác nhận', 'Quá RESULT_NOTICE_AFTER_HOURS giờ sau giờ học chưa chọn kết quả'],
  't.overdue_top': ['Bạn có {n} buổi quá hạn chọn kết quả.', 'You have {n} lesson(s) with an overdue result.', 'Hộp đỏ đầu tab Lịch dạy', 'Có buổi quá hạn chọn kết quả'],
  't.overdue_go': ['Chọn kết quả', 'Choose results', 'Nút trong hộp đỏ đầu tab Lịch dạy', 'Cùng hộp đỏ'],
  // 8.1.12 (D20)
  't.todo_top': ['Bạn có {n} buổi đã dạy xong chưa ghi kết quả. Hãy chọn kết quả trong {notice} giờ sau giờ học.', 'Lessons finished without a result: {n}. Please choose the result within {notice} hours after the lesson.', 'Hộp vàng đầu tab Lịch dạy. {n}: số buổi, {notice}: CONFIG RESULT_NOTICE_AFTER_HOURS', 'Có buổi đã xong chưa chọn kết quả, chưa quá hạn'],
  't.pending_cancel_note': ['Bạn đang xin huỷ giờ này nên chưa chọn kết quả được. Chờ admin quyết định.', 'You asked to cancel this slot, so a result cannot be saved yet. Please wait for the admin decision.', 'Hộp vàng dưới buổi trong tab Cần xác nhận', 'Buổi đã bắt đầu còn yêu cầu xin huỷ chưa quyết định'],
  't.not_done_title': ['Không tính lương trong 7 ngày qua', 'Not paid in the last 7 days', 'Tiêu đề khung dưới tab Lịch dạy và Cần xác nhận', 'Có buổi bị đánh dấu Không hoàn thành trong 7 ngày'],
  't.not_done_note': ['Các buổi này được đánh dấu Không hoàn thành nên không tính lương. Nếu bạn đã dạy, nhắn admin kèm mã buổi để được kiểm lại.', 'These lessons are marked Not completed, so they are not paid. If you did teach, message admin with the lesson code so it can be checked.', 'Dòng dưới tiêu đề khung. Nút Zalo nằm ngay sau', 'Cùng khung'],
  't.st_not_completed': ['Không hoàn thành (không lương)', 'Not completed (unpaid)', 'Dòng trong bảng số', 'Luôn hiện'],
  't.save_results': ['Xác nhận {n} buổi', 'Confirm {n} lesson(s)', 'Nút trên thanh dưới cùng', 'Đã chọn ít nhất 1 kết quả'],
  't.review_title': ['Kiểm tra trước khi xác nhận', 'Check before confirming', 'Tiêu đề hộp kiểm tra', 'Bấm Lưu kết quả'],
  't.review_note': ['Kết quả dùng để tính lương. Xác nhận xong chỉ admin sửa được.', 'Results are used for payroll. After confirming, only the admin can change them.', 'Dòng trong hộp kiểm tra', 'Bấm Lưu kết quả'],
  't.btn_save_confirm': ['Xác nhận', 'Confirm', 'Nút trong hộp kiểm tra', 'Bấm Lưu kết quả'], 't.btn_back': ['Quay lại', 'Back', 'Nút trong hộp kiểm tra', 'Bấm Lưu kết quả'],
  't.saved_results': ['Đã xác nhận {n} kết quả.', 'Confirmed {n} result(s).', 'Hộp kết quả', 'Lưu thành công'],
  't.saved_some_bad': ['{n} chưa gửi được:', '{n} not sent:', 'Hộp kết quả', 'Có buổi không lưu được'],
  't.chosen': ['Đã chọn {n}', '{n} chosen', 'Thanh dưới cùng', 'Đã chọn kết quả'],
  't.meet_pending': ['Link Meet có trong thư mời Google Calendar.', 'Meet link comes with the Google Calendar invite.', 'Dòng nhỏ ở mỗi buổi', 'Buổi chưa có sự kiện Calendar'],
  't.meet_pending_at': ['Link Meet có trong thư mời Google Calendar, khoảng {when}.', 'Meet link comes with the Google Calendar invite, around {when}.', 'Dòng nhỏ ở mỗi buổi', 'Như trên, khi biết giờ dự kiến'],
  't.res_completed': ['Hoàn thành', 'Completed', 'Nút chọn kết quả', 'Tab Cần xác nhận'], 't.res_absent': ['Học viên vắng', 'Student absent', 'Nút chọn kết quả', 'Tab Cần xác nhận'], 't.res_tech': ['Lỗi kỹ thuật', 'Technical issue', 'Nút chọn kết quả', 'Tab Cần xác nhận'],
  't.confirm_empty': ['Hiện không có buổi nào cần xác nhận.', 'Nothing to confirm right now.', 'Dòng thay danh sách', 'Không có buổi chờ xác nhận'],
  't.res_saved': ['Đã lưu: {label}', 'Saved: {label}', 'Dòng nhỏ ở buổi đã lưu', 'Sau khi lưu'],
  't.tab_account': ['Tài khoản', 'Account', 'Tab thứ tư', 'Luôn hiện'],
  't.stats_title': ['Số buổi của tôi', 'My lessons', 'Tiêu đề tab Tài khoản', 'Luôn hiện'],
  't.stats_note': ['Đếm theo cùng luật tính lương. Buổi bạn chưa chọn kết quả sẽ được báo đỏ; quá hạn mà vẫn chưa chọn thì thành Không hoàn thành, không tính lương.', 'Counted with the same rules as payroll. Lessons without your result are flagged red; if still unconfirmed after the deadline they become Not completed and are not paid.', 'Dòng dưới bảng số', 'Luôn hiện'],
  't.st_completed': ['Hoàn thành', 'Completed', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_absent': ['Học viên vắng', 'Student absent', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_tech_paid': ['Lỗi kỹ thuật (có trả)', 'Technical issue (paid)', 'Dòng trong bảng số', 'Luôn hiện'],
  't.st_tech_unpaid': ['Lỗi kỹ thuật (không trả)', 'Technical issue (not paid)', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_tutor_absent': ['Tutor vắng', 'Tutor absent', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_payable': ['Buổi được trả', 'Paid lessons', 'Dòng tổng trong bảng số', 'Luôn hiện'],
  't.st_waiting': ['Chờ bạn xác nhận', 'Waiting for your result', 'Dòng trong bảng số', 'Luôn hiện'],
  // ── Trang quản trị (chunk 5I: song ngữ). Gửi kèm apiAdminHome, không gửi cho trang học viên, tutor ──
  'ad.logout': ['Thoát', 'Log out', 'Nút góc trên bên phải trang quản trị', 'Luôn hiện'],
  'ad.nav_aria': ['Điều hướng admin', 'Admin navigation', 'Đọc cho trình đọc màn hình ở thanh tab', 'Luôn có'],
  'ad.tab_feed': ['Thông báo', 'Notifications', 'Tab thứ nhất (kèm số Khẩn và Cần xử lý chưa đọc)', 'Luôn hiện'],
  'ad.tab_tutors': ['Tutor', 'Tutors', 'Tab thứ hai, và tiêu đề danh sách tutor', 'Luôn hiện'],
  'ad.tab_students': ['Học viên', 'Students', 'Tab thứ ba, và tiêu đề danh sách học viên', 'Luôn hiện'],
  'ad.tab_log': ['Nhật ký', 'Activity log', 'Tab thứ tư, và tiêu đề nhật ký trong chi tiết buổi học', 'Luôn hiện'],
  'ad.kpi.critical': ['Khẩn chưa đọc', 'Urgent unread', 'Ô số liệu thứ 1 trên đầu trang (bấm: lọc thông báo Khẩn chưa đọc)', 'Luôn hiện'],
  'ad.kpi.warning': ['Cần xử lý', 'Action needed', 'Ô số liệu thứ 2 (bấm: lọc thông báo Cần xử lý chưa đọc)', 'Luôn hiện'],
  'ad.kpi.regs': ['Đăng ký chờ duyệt', 'Sign ups to approve', 'Ô số liệu thứ 3 (bấm: mở tab REGISTRATIONS)', 'Luôn hiện'],
  'ad.kpi.tutor_cancels': ['Tutor xin huỷ', 'Tutor cancel requests', 'Ô số liệu thứ 4 (bấm: mở tab AVAILABILITY)', 'Luôn hiện'],
  'ad.kpi.today': ['Buổi hôm nay', 'Lessons today', 'Ô số liệu thứ 5 (bấm: danh sách buổi hôm nay)', 'Luôn hiện'],
  'ad.kpi.waiting': ['Chờ tutor xác nhận', 'Waiting for tutor', 'Ô số liệu thứ 6 (bấm: danh sách buổi đã qua mà tutor chưa chọn kết quả)', 'Luôn hiện'],
  'ad.no_sheet_link': ['Chưa có link tới tab này. Mở file Sheets và tìm tab tương ứng.', 'No link to this tab yet. Open the Sheets file and find the tab.', 'Thông báo nhỏ', 'Bấm ô số liệu khi máy chủ không tạo được link Sheets (rất hiếm)'],
  'ad.feed_title': ['Thông báo', 'Notifications', 'Tiêu đề tab Thông báo', 'Luôn hiện'],
  'ad.open_notif_tab': ['Tab NOTIFICATIONS', 'NOTIFICATIONS tab', 'Nút nhỏ cạnh tiêu đề tab Thông báo', 'Luôn hiện'],
  'ad.f_unread': ['Chưa đọc', 'Unread', 'Nút lọc thứ nhất (kèm số)', 'Luôn hiện'],
  'ad.f_all': ['Tất cả', 'All', 'Nút lọc thứ hai', 'Luôn hiện'],
  'ad.f_all_levels': ['Mọi mức', 'All levels', 'Nút lọc mức thứ nhất', 'Luôn hiện'],
  'ad.lv.CRITICAL': ['Khẩn', 'Urgent', 'Nút lọc mức, nhãn mức trong chi tiết thông báo', 'Luôn hiện'],
  'ad.lv.WARNING': ['Cần xử lý', 'Action needed', 'Nút lọc mức, nhãn mức', 'Luôn hiện'],
  'ad.lv.INFO': ['Thông tin', 'Info', 'Nút lọc mức, nhãn mức', 'Luôn hiện'],
  'ad.read_all': ['Đã đọc hết', 'Mark all read', 'Nút bên phải thanh lọc, và nút xác nhận trong hộp hỏi', 'Luôn hiện'],
  'ad.read_all_q': ['Đánh dấu {n} thông báo chưa đọc là đã đọc?', 'Mark {n} unread notification(s) as read?', 'Tiêu đề hộp hỏi. {n}: số thông báo', 'Bấm Đã đọc hết'],
  'ad.read_all_note': ['Gồm cả {c} thông báo khẩn, {w} cần xử lý, ở mọi bộ lọc.', 'Includes {c} urgent and {w} action needed, across all filters.', 'Dòng nhỏ trong hộp hỏi', 'Bấm Đã đọc hết'],
  'ad.read_n': ['Đã đánh dấu {n} thông báo', 'Marked {n} notification(s)', 'Thông báo nhỏ', 'Sau khi Đã đọc hết'],
  'ad.cancel': ['Huỷ', 'Cancel', 'Nút thoát của hộp hỏi', 'Mọi hộp hỏi xác nhận'],
  'ad.close': ['Đóng', 'Close', 'Nút đóng hộp chi tiết', 'Mọi hộp chi tiết'],
  'ad.shown_of': ['Hiện {n}/{total}. Xem đủ trong Sheets.', 'Showing {n} of {total}. See all in Sheets.', 'Dòng nhỏ cuối danh sách', 'Danh sách dài hơn số dòng hiện'],
  'ad.no_notifs': ['Không có thông báo.', 'No notifications.', 'Ô trống của danh sách thông báo', 'Bộ lọc không có dòng nào'],
  'ad.no_unread_notifs': ['Không có thông báo chưa đọc.', 'No unread notifications.', 'Ô trống của danh sách thông báo', 'Lọc Chưa đọc mà đã đọc hết'],
  'ad.today': ['Hôm nay', 'Today', 'Tiêu đề nhóm ngày trong thông báo và nhật ký', 'Có dòng của hôm nay'],
  'ad.yesterday': ['Hôm qua', 'Yesterday', 'Tiêu đề nhóm ngày', 'Có dòng của hôm qua'],
  'ad.day_unknown': ['Không rõ ngày', 'Unknown date', 'Tiêu đề nhóm ngày', 'Dòng có ô thời gian hỏng'],
  'ad.notif_title': ['Chi tiết thông báo', 'Notification details', 'Tiêu đề hộp chi tiết thông báo', 'Bấm một thông báo'],
  'ad.open_row': ['Mở đúng dòng trong Sheets', 'Open the row in Sheets', 'Nút trong hộp chi tiết thông báo, chi tiết nhật ký', 'Có link tới dòng'],
  'ad.view_booking': ['Xem buổi học {id}', 'View lesson {id}', 'Nút trong hộp chi tiết thông báo, nhật ký', 'Thông báo hoặc dòng nhật ký về đúng một buổi'],
  'ad.view_student_id': ['Xem học viên {id}', 'View student {id}', 'Nút trong hộp chi tiết thông báo', 'Thông báo có mã học viên'],
  'ad.view_tutor_id': ['Xem tutor {id}', 'View tutor {id}', 'Nút trong hộp chi tiết thông báo', 'Thông báo có mã tutor'],
  'ad.view_person': ['Xem {id}', 'View {id}', 'Nút trong hộp chi tiết nhật ký', 'Dòng nhật ký về một tutor hoặc học viên'],
  'ad.view_student': ['Xem học viên', 'View student', 'Nút trong hộp chi tiết buổi học', 'Bấm Chi tiết một buổi'],
  'ad.view_tutor': ['Xem tutor', 'View tutor', 'Nút trong hộp chi tiết buổi học', 'Bấm Chi tiết một buổi'],
  'ad.system': ['Hệ thống', 'System', 'Tên người làm khi việc do hệ thống tự chạy', 'Nhật ký, chi tiết buổi học'],
  'ad.admin_sheets': ['Admin (sửa trong Sheets)', 'Admin (edited in Sheets)', 'Tên người làm khi Google không cho biết email người sửa Sheets', 'Nhật ký'],
  'ad.back': ['Quay lại', 'Back', 'Nút đầu trang con', 'Trang một người, danh sách buổi'],
  'ad.lessons_today': ['Buổi hôm nay ({n})', 'Lessons today ({n})', 'Tiêu đề danh sách buổi hôm nay. {n}: số buổi', 'Bấm ô Buổi hôm nay'],
  'ad.lessons_waiting': ['Chờ tutor xác nhận ({n})', 'Waiting for tutor ({n})', 'Tiêu đề danh sách buổi chờ xác nhận', 'Bấm ô Chờ tutor xác nhận'],
  'ad.waiting_note': ['Buổi đã diễn ra mà tutor chưa chọn kết quả. Quá {hours} giờ: tô đỏ, nhắc tutor. Quá {expire} giờ: thành Không hoàn thành, không tính lương (sửa được ở cột admin_action: Hoàn thành, Vắng học viên, Vắng tutor).', 'Lessons that took place but the tutor has not chosen a result. After {hours} hours: red, remind the tutor. After {expire} hours: Not completed, unpaid (fix in the admin_action column: Completed, Student absent, Tutor absent).', 'Dòng chú thích dưới tiêu đề. {hours}, {expire}: CONFIG RESULT_NOTICE_AFTER_HOURS, RESULT_EXPIRE_AFTER_HOURS', 'Danh sách Chờ tutor xác nhận'],
  'ad.reason.STUDENT': ['Học viên huỷ', 'Cancelled by the student', 'Lý do huỷ trong hộp chi tiết buổi (hệ thống tự ghi)', 'Học viên tự huỷ buổi'],
  'ad.reason.TUTOR_NO_SUB': ['Tutor huỷ, admin chọn không dạy thay', 'Tutor cancelled, admin chose no substitute', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin duyệt tutor huỷ và chọn huỷ buổi'],
  'ad.reason.TUTOR_LOCKED': ['Tutor nghỉ (bị khoá), không có tutor thay', 'Tutor left (locked), no substitute available', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin khoá tutor mà buổi không còn ai dạy thay (5L)'],
  'ad.reason.TUTOR_NO_COVER': ['Tutor huỷ, không có tutor thay', 'Tutor cancelled, no substitute available', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin duyệt tutor huỷ mà không còn ai dạy thay'],
  'ad.reason.ADMIN': ['Admin huỷ', 'Cancelled by admin', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin huỷ mà để trống lý do'],
  'ad.maint.OFF': ['tắt', 'off', 'Trong tên hành động bảo trì của nhật ký', 'Hành động MAINTENANCE_OFF'], 'ad.maint.READONLY': ['chỉ xem', 'read only', 'Trong tên hành động bảo trì', 'Hành động MAINTENANCE_READONLY'],
  'ad.maint.CLOSED': ['đóng cổng', 'closed', 'Trong tên hành động bảo trì', 'Hành động MAINTENANCE_CLOSED'],
  'ad.reload': ['Tải lại', 'Reload', 'Nút trên danh sách thông báo và nhật ký', 'Lấy thông báo, dòng nhật ký mới nhất và số trên ô'],
  'ad.log_new': ['Có dòng mới hơn. Tải lại', 'Newer rows available. Reload', 'Nút cuối nhật ký', 'Có hoạt động mới sau khi mở nhật ký'],
  'ad.aria_read': ['Lọc theo đã đọc', 'Filter by read state', 'Đọc cho trình đọc màn hình ở nhóm nút Chưa đọc, Tất cả', 'Luôn có'],
  'ad.aria_level': ['Lọc theo mức', 'Filter by level', 'Đọc cho trình đọc màn hình ở nhóm nút mức', 'Luôn có'],
  'ad.aria_who': ['Lọc theo người làm', 'Filter by who', 'Đọc cho trình đọc màn hình ở nhóm nút nhật ký', 'Luôn có'],
  'ad.open_bookings_tab': ['Tab BOOKINGS', 'BOOKINGS tab', 'Nút nhỏ cạnh tiêu đề danh sách buổi', 'Danh sách buổi'],
  'ad.none': ['Không có.', 'None.', 'Ô trống của một mục', 'Mục không có dòng nào'],
  'ad.nobody': ['Không có ai.', 'Nobody here.', 'Ô trống của danh sách tutor, học viên', 'Danh sách trống hoặc tìm không thấy'],
  'ad.search_people': ['Tìm tên, email, mã', 'Search name, email, ID', 'Ô tìm ở tab Học viên', 'Luôn hiện'],
  'ad.new_n': ['{n} mới', '{n} new', 'Nhãn vàng cạnh tên tutor, học viên', 'Người đó có thông báo chưa đọc'],
  'ad.tutor_line': ['{id} · {status} · tuần này {week} buổi · chờ xác nhận {confirm} · mở tuần sau {open} slot', '{id} · {status} · this week {week} lesson(s) · to confirm {confirm} · next week {open} slot(s) open', 'Dòng nhỏ dưới tên tutor', 'Tab Tutor'],
  'ad.student_line': ['{id} · {email} · {pkg} · sắp tới {up} · tuần này {week}', '{id} · {email} · {pkg} · upcoming {up} · this week {week}', 'Dòng nhỏ dưới tên học viên. {pkg}: gói đang dùng', 'Tab Học viên'],
  'ad.no_pkg': ['chưa có gói', 'no package', 'Trong dòng học viên và mục Gói học', 'Học viên chưa có gói'],
  'ad.ends': ['hết {d}', 'ends {d}', 'Trong dòng gói của học viên', 'Gói đã có ngày hết hạn'],
  'ad.left_n': ['còn {n} buổi', '{n} lesson(s) left', 'Trong dòng gói của học viên', 'Gói tính theo số buổi'],
  'ad.pkg.ACTIVE': ['Đang dùng', 'Active', 'Trạng thái gói', 'Gói đang chạy'], 'ad.pkg.INACTIVE': ['Chưa bắt đầu', 'Not started', 'Trạng thái gói', 'Gói chưa học buổi nào'],
  'ad.pkg.QUEUED': ['Chờ gói trước hết', 'Queued', 'Trạng thái gói', 'Mua thêm khi gói cũ còn hạn'], 'ad.pkg.EXPIRED': ['Hết hạn', 'Expired', 'Trạng thái gói', 'Gói đã hết hạn'],
  'ad.us.ACTIVE': ['Đang hoạt động', 'Active', 'Trạng thái tài khoản', 'USERS.status ACTIVE'], 'ad.us.SUSPENDED': ['Tạm khoá', 'Suspended', 'Trạng thái tài khoản', 'USERS.status SUSPENDED'],
  'ad.us.DISABLED': ['Đã khoá', 'Disabled', 'Trạng thái tài khoản', 'USERS.status DISABLED'],
  'ad.role.TUTOR': ['Tutor', 'Tutor', 'Nhãn vai trò ở trang một người', 'Trang một tutor'], 'ad.role.STUDENT': ['Học viên', 'Student', 'Nhãn vai trò ở trang một người', 'Trang một học viên'],
  'ad.lang_x': ['Ngôn ngữ: {l}', 'Language: {l}', 'Dòng nhỏ ở trang một người', 'Trang một tutor, học viên'],
  'ad.lang.vi': ['Tiếng Việt', 'Vietnamese', 'Trong dòng Ngôn ngữ', 'USERS.lang vi'], 'ad.lang.en': ['Tiếng Anh', 'English', 'Trong dòng Ngôn ngữ', 'USERS.lang en'],
  'ad.lang.none': ['chưa chọn (trang sẽ hỏi lần đăng nhập tới)', 'not chosen yet (asked at next login)', 'Trong dòng Ngôn ngữ', 'USERS.lang trống'],
  'ad.open_users_row': ['Mở dòng USERS', 'Open USERS row', 'Nút ở trang một người', 'Luôn hiện'],
  'ad.book_for': ['Đặt thay', 'Book for student', 'Nút ở trang một học viên', 'Trang một học viên'],
  'ad.stats_title': ['Số buổi theo tháng', 'Lessons by month', 'Tiêu đề mục ở trang một tutor', 'Trang một tutor'],
  'ad.stats_line': ['Hoàn thành {done} · Vắng HV {sa} · Kỹ thuật (tính) {tp} · Kỹ thuật (không) {tu} · Vắng tutor {ta} · chờ xác nhận {confirm}', 'Completed {done} · Student absent {sa} · Tech (paid) {tp} · Tech (unpaid) {tu} · Tutor absent {ta} · to confirm {confirm}', 'Mỗi tháng một dòng ở trang một tutor', 'Trang một tutor'],
  'ad.payable': ['Tính lương {n}', 'Payable {n}', 'Cuối dòng số buổi theo tháng', 'Trang một tutor'],
  'ad.packages_title': ['Gói học', 'Packages', 'Tiêu đề mục ở trang một học viên', 'Trang một học viên'],
  'ad.range': ['{from} đến {to}', '{from} to {to}', 'Khoảng ngày của gói', 'Gói đã có ngày bắt đầu'],
  'ad.left_of': ['còn {n}/{total}', '{n}/{total} left', 'Số buổi còn của gói', 'Gói tính theo số buổi'],
  'ad.pkg_next': ['Bắt đầu từ buổi đầu tiên đặt bằng gói này, khi gói trước đã hết lượt', 'Starts from the first lesson booked with this package, once the earlier one has no lessons left', 'Dòng nhỏ dưới tên gói ở trang một học viên', 'Gói mua thêm chưa có ngày vì đang chờ gói trước'],
  'ad.slots_title': ['Lịch dạy', 'Teaching slots', 'Tiêu đề mục ở trang một tutor', 'Trang một tutor'],
  'ad.slots_note': ['Mở hoặc đóng giờ cho tutor, kể cả sau hạn chốt. Chọn các ô rồi bấm Lưu một lần. Giờ có học viên không đóng được ở đây: dùng Đổi tutor hoặc Huỷ buổi.', 'Open or close slots for the tutor, also after the deadline. Pick the cells, then Save once. A slot with a student cannot be closed here: use Change tutor or Cancel lesson.', 'Dòng dưới tiêu đề Lịch dạy', 'Trang một tutor'],
  'ad.slots_legend': ['Trống|Đang mở|Có học viên|Chờ duyệt huỷ|Khoá', 'Off|Open|Booked|Cancel pending|Blocked', 'Chú thích màu lưới Lịch dạy, đúng 5 chữ cách nhau dấu |', 'Trang một tutor'],
  'ad.slots_inactive': ['Tài khoản tutor này không còn hoạt động nên không mở, đóng giờ được.', 'This tutor account is not active, so slots cannot be changed.', 'Hộp báo trên lưới', 'Tutor đã DISABLED'],
  'ad.slots_count': ['{n} giờ', '{n} slot(s)', 'Nhãn mỗi ngày', 'Ngày có giờ'],
  'ad.slots_changes': ['{n} thay đổi', '{n} change(s)', 'Thanh dưới cùng', 'Có thay đổi chưa lưu'],
  'ad.slots_save': ['Lưu', 'Save', 'Nút ở thanh dưới cùng', 'Có thay đổi chưa lưu'],
  'ad.slots_confirm': ['Đổi lịch dạy của {name}?', 'Change the teaching slots of {name}?', 'Tiêu đề hộp xác nhận', 'Bấm Lưu'],
  'ad.slots_open_n': ['Mở {n} giờ', 'Open {n} slot(s)', 'Đầu danh sách trong hộp xác nhận', 'Có giờ sẽ mở'],
  'ad.slots_close_n': ['Đóng {n} giờ', 'Close {n} slot(s)', 'Đầu danh sách trong hộp xác nhận', 'Có giờ sẽ đóng'],
  'ad.slots_confirm_note': ['Tutor nhận một email liệt kê các thay đổi.', 'The tutor gets one email listing the changes.', 'Dòng cuối hộp xác nhận', 'Bấm Lưu'],
  'ad.slots_confirm_yes': ['Lưu thay đổi', 'Save changes', 'Nút chính trong hộp xác nhận', 'Bấm Lưu'],
  'ad.slots_saved': ['Đã lưu {n} thay đổi.', 'Saved {n} change(s).', 'Thông báo nhỏ', 'Sau khi lưu'],
  'ad.slots_failed': ['{n} ô chưa đổi được:', '{n} slot(s) not changed:', 'Hộp đỏ trên lưới', 'Sau khi lưu, có ô bị từ chối'],
  'ad.slots_booked_hint': ['Giờ này có học viên: dùng Đổi tutor hoặc Huỷ buổi ở mục Buổi sắp tới.', 'A student is booked: use Change tutor or Cancel lesson under upcoming lessons.', 'Thông báo nhỏ', 'Chạm ô có học viên'],
  'ad.slots_pending_hint': ['Tutor đang xin huỷ giờ này. Duyệt hoặc từ chối ở tab AVAILABILITY rồi mới mở, đóng được.', 'The tutor asked to cancel this slot. Approve or reject it in the AVAILABILITY tab before opening or closing it.', 'Dòng trong hộp', 'Chạm ô chờ duyệt huỷ'],
  'ad.slots_row': ['Mở dòng trong Sheets', 'Open the row in Sheets', 'Link trong hộp và trong danh sách lỗi', 'Ô chờ duyệt huỷ'],
  'ad.upcoming_title': ['Sắp tới', 'Upcoming', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.no_upcoming': ['Không có buổi sắp tới.', 'No upcoming lessons.', 'Ô trống mục Sắp tới', 'Không có buổi sắp tới'],
  'ad.history_title': ['Lịch sử (30 buổi gần nhất)', 'History (last 30 lessons)', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.related_notifs': ['Thông báo liên quan', 'Related notifications', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.devices_title': ['Thiết bị đang đăng nhập', 'Signed in devices', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.kick_btn': ['Thoát mọi thiết bị của {name}', 'Sign {name} out everywhere', 'Nút đỏ ở mục thiết bị', 'Người đó còn phiên đăng nhập'],
  'ad.kick_note': ['Dùng khi mất điện thoại, nghỉ việc, hoặc thấy đăng nhập lạ. Khoá hẳn tài khoản: đặt status DISABLED trong USERS (job mỗi giờ huỷ phiên còn sót).', 'Use when a phone is lost, someone leaves, or a sign in looks strange. To block the account for good, set status DISABLED in USERS (the hourly job ends leftover sessions).', 'Dòng nhỏ dưới nút đỏ', 'Người đó còn phiên đăng nhập'],
  'ad.kick_q': ['Thoát mọi thiết bị của {name}?', 'Sign {name} out everywhere?', 'Tiêu đề hộp hỏi', 'Bấm nút đỏ'],
  'ad.kick_q_note': ['Người này phải xin link đăng nhập mới.', 'This person must request a new login link.', 'Dòng nhỏ trong hộp hỏi', 'Bấm nút đỏ'],
  'ad.kick_yes': ['Thoát hết', 'Sign out all', 'Nút xác nhận trong hộp hỏi', 'Bấm nút đỏ'],
  'ad.kicked_n': ['Đã thoát {n} thiết bị', 'Signed out {n} device(s)', 'Thông báo nhỏ', 'Sau khi thoát mọi thiết bị'],
  'ad.st.awaiting': ['Chờ tutor xác nhận', 'Waiting for tutor', 'Nhãn tròn ở mỗi buổi (trang admin)', 'Buổi đã diễn ra, tutor chưa chọn kết quả'],
  'ad.st.CONFIRMED': ['Xác nhận', 'Confirmed', 'Nhãn tròn ở mỗi buổi', 'Buổi đã đặt'], 'ad.st.PENDING_REASSIGN': ['Chờ đổi tutor', 'Pending reassignment', 'Nhãn tròn ở mỗi buổi', 'Tutor xin huỷ, chờ admin xếp người thay'],
  'ad.st.COMPLETED': ['Hoàn thành', 'Completed', 'Nhãn tròn ở mỗi buổi', 'Buổi đã học'], 'ad.st.STUDENT_ABSENT': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student absent / student technical issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo học viên vắng hoặc lỗi kỹ thuật phía học viên'],
  'ad.st.TECH_ISSUE': ['Vấn đề kỹ thuật', 'Technical issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo lỗi kỹ thuật'], 'ad.st.TUTOR_ABSENT': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor absent / tutor technical issue', 'Nhãn tròn ở mỗi buổi', 'Tutor, học viên hoặc admin ghi lỗi phía tutor'],
  'ad.st.DISPUTED': ['Đang xem xét', 'Under review', 'Nhãn tròn ở mỗi buổi (trang admin)', 'Học viên và tutor ghi khác nhau, chờ admin quyết định'],
  'ad.st.AUTO_DONE': ['Hoàn thành, không lương: không cập nhật kết quả', 'Completed, unpaid: result not updated', 'Nhãn tròn ở mỗi buổi (trang admin)', 'Hết hạn tutor chọn kết quả'],
  'ad.st.CANCELLED_STUDENT': ['Huỷ bởi học viên', 'Cancelled by student', 'Nhãn tròn ở mỗi buổi', 'Học viên huỷ'], 'ad.st.CANCELLED_TUTOR': ['Huỷ bởi tutor', 'Cancelled by tutor', 'Nhãn tròn ở mỗi buổi', 'Tutor huỷ được duyệt'],
  'ad.st.CANCELLED_ADMIN': ['Huỷ bởi admin', 'Cancelled by admin', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ'],
  'ad.st.NOT_COMPLETED': ['Không hoàn thành', 'Not completed', 'Nhãn tròn ở mỗi buổi', 'Tutor không chọn kết quả quá RESULT_EXPIRE_AFTER_HOURS giờ: không lương'],
  'ad.st.overdue': ['Quá hạn xác nhận', 'Result overdue', 'Nhãn đỏ ở buổi trong danh sách Chờ tutor xác nhận', 'Quá RESULT_NOTICE_AFTER_HOURS giờ sau giờ học'],
  'ad.st.CANCELLED_LATE': ['Huỷ muộn', 'Cancelled late', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ từ 15:00 hôm trước: trừ lượt, không bù'],
  'ad.details_btn': ['Chi tiết {id}', 'Details {id}', 'Nút nhỏ ở mỗi buổi', 'Mọi danh sách buổi'],
  'ad.cancel_btn': ['Huỷ', 'Cancel', 'Nút đỏ nhỏ ở mỗi buổi sắp tới', 'Buổi chưa bắt đầu'],
  'ad.cancel_this': ['Huỷ buổi này', 'Cancel this lesson', 'Nút đỏ trong hộp chi tiết buổi', 'Buổi chưa bắt đầu'],
  'ad.cancel_q': ['Huỷ buổi {id}?', 'Cancel lesson {id}?', 'Tiêu đề hộp hỏi huỷ', 'Bấm Huỷ'],
  'ad.cancel_note': ['Huỷ trước hạn huỷ (CANCEL_CUTOFF_HOUR, mặc định 15:00, của ngày hôm trước), hoặc buổi đang Chờ đổi tutor: học viên không bị trừ lượt. Huỷ từ mốc đó trở đi: tính là Huỷ muộn, học viên BỊ TRỪ LƯỢT. Học viên và tutor nhận email, sự kiện Calendar bị huỷ.', 'Cancelled before the cut-off on the day before (CANCEL_CUTOFF_HOUR, 15:00 by default), or while the lesson is pending reassignment: the student keeps the credit. From the cut-off on it counts as a late cancel and the student LOSES the credit. Student and tutor get an email, the Calendar event is cancelled.', 'Dòng nhỏ trong hộp hỏi huỷ', 'Bấm Huỷ'],
  'ad.cancel_reason_label': ['Lý do (ghi vào Sheets và email gửi học viên, tutor)', 'Reason (saved in Sheets and sent in the email to student and tutor)', 'Nhãn ô lý do trong hộp hỏi huỷ', 'Bấm Huỷ'],
  'ad.cancel_reason_default': ['Admin huỷ', 'Cancelled by admin', 'Chữ có sẵn trong ô lý do', 'Bấm Huỷ'],
  'ad.cancel_yes': ['Huỷ buổi này', 'Cancel this lesson', 'Nút đỏ xác nhận trong hộp hỏi', 'Bấm Huỷ'],
  'ad.keep': ['Giữ lại', 'Keep it', 'Nút giữ buổi trong hộp hỏi', 'Bấm Huỷ'],
  'ad.cancelling_btn': ['Đang huỷ...', 'Cancelling...', 'Chữ trên nút trong lúc huỷ', 'Đang huỷ'],
  'ad.cancelling': ['Đang huỷ {id}...', 'Cancelling {id}...', 'Thông báo nhỏ', 'Đang huỷ'],
  'ad.cancelled': ['Đã huỷ {id}', 'Cancelled {id}', 'Thông báo nhỏ', 'Huỷ xong'],
  'ad.cancel_fail': ['Chưa huỷ được.', 'Could not cancel.', 'Thông báo nhỏ', 'Huỷ lỗi mà máy chủ không gửi câu báo'],
  'ad.cancel_already': ['Buổi {id} đã được huỷ trước đó ({status}).', 'Lesson {id} was already cancelled ({status}).', 'Thông báo nhỏ. {status}: trạng thái huỷ', 'Huỷ một buổi đã huỷ (hai admin cùng bấm)'],
  'ad.cancel_started': ['Buổi đã bắt đầu: xử lý ở cột admin_action của tab BOOKINGS (Vắng tutor, Hoàn thành...).', 'The lesson has started: handle it in the admin_action column of the BOOKINGS tab.', 'Thông báo nhỏ', 'Huỷ một buổi đã bắt đầu'],
  'ad.cancel_reason_x': ['Lý do huỷ: {r}', 'Cancel reason: {r}', 'Dòng nhỏ trong hộp chi tiết buổi', 'Buổi đã huỷ'],
  'ad.student': ['Học viên', 'Student', 'Trong hộp chi tiết buổi', 'Bấm Chi tiết'], 'ad.tutor': ['Tutor', 'Tutor', 'Trong hộp chi tiết buổi', 'Bấm Chi tiết'],
  'ad.join_meet': ['Vào phòng Meet', 'Join Meet', 'Nút trong hộp chi tiết buổi', 'Buổi có link Meet và chưa huỷ'],
  'ad.open_bookings_row': ['Mở dòng BOOKINGS', 'Open BOOKINGS row', 'Nút trong hộp chi tiết buổi', 'Luôn hiện'],
  'ad.bookfor_title': ['Đặt thay {name}', 'Book for {name}', 'Tiêu đề trang đặt thay', 'Bấm Đặt thay'],
  'ad.bookfor_blocked': ['Đặt thay sẽ không thành công cho tới khi xử lý xong.', 'Booking will fail until this is fixed.', 'Sau câu báo vàng ở trang đặt thay', 'Học viên chưa có gói dùng được hoặc đang khoá'],
  'ad.bookfor_note': ['Bỏ qua hạn đặt. Vẫn giữ: 1 buổi mỗi ngày, hạn và số buổi của gói, slot đã khoá, trùng giờ của tutor. Học viên và tutor nhận email như khi tự đặt.', 'Skips the booking deadline. Still enforced: 1 lesson per day, package dates and lesson count, blocked slots, tutor clashes. Student and tutor get the usual emails.', 'Chú thích đầu trang đặt thay', 'Trang đặt thay'],
  'ad.has_lesson': ['Đã có buổi', 'Has a lesson', 'Nhãn xanh ở ngày', 'Học viên đã có buổi ngày đó'],
  'ad.free_n': ['{n} giờ trống', '{n} free slot(s)', 'Chữ nhỏ ở mỗi ngày', 'Trang đặt thay'],
  'ad.no_free_slots': ['Không còn slot trống nào có tutor mở.', 'No free slot with an open tutor.', 'Ô trống của trang đặt thay', 'Không có slot nào'],
  'ad.chosen': ['Đã chọn', 'Selected', 'Tiêu đề khung giờ đã chọn', 'Đã chọn ít nhất một giờ'],
  'ad.auto_pick': ['Tự chọn theo luật ({name})', 'Pick by the rules ({name})', 'Lựa chọn đầu trong ô chọn tutor', 'Đã chọn một giờ'],
  'ad.tutor_load': ['{name} · tuần này {n} buổi', '{name} · {n} lesson(s) this week', 'Mỗi tutor trong ô chọn tutor', 'Đã chọn một giờ'],
  'ad.book_n': ['Đặt {n} buổi', 'Book {n} lesson(s)', 'Nút đặt', 'Đã chọn ít nhất một giờ'],
  'ad.booking_now': ['Đang đặt...', 'Booking...', 'Chữ trên nút trong lúc đặt', 'Đang đặt'],
  'ad.booked_n': ['Đã đặt {n} buổi', 'Booked {n} lesson(s)', 'Tiêu đề hộp kết quả', 'Đặt xong, có buổi thành công'],
  'ad.booked_none': ['Chưa đặt được buổi nào', 'No lesson booked', 'Tiêu đề hộp kết quả', 'Mọi buổi đều bị từ chối'],
  // ── Trang quản trị 8.1.11: Tổng quan, thao tác, Báo cáo, bộ lọc thông báo (AdminWeb.gs, ui/Admin.html) ──
  'ad.tab_overview': ['Tổng quan', 'Overview', 'Tab đầu tiên', 'Luôn hiện'],
  'ad.tab_report': ['Báo cáo', 'Reports', 'Tab Báo cáo', 'Luôn hiện'],
  'ad.overview_title': ['Tổng quan', 'Overview', 'Tiêu đề trang đầu', 'Luôn hiện'],
  'ad.updated_at': ['Số liệu lúc {t}', 'As of {t}', 'Cạnh tiêu đề trang đầu', 'Luôn hiện'],
  'ad.todo_title': ['Việc đang chờ ({n})', 'Waiting for you ({n})', 'Tiêu đề danh sách việc ở trang đầu', 'Luôn hiện'],
  'ad.todo_none': ['Không có việc nào đang chờ admin.', 'Nothing is waiting for you.', 'Danh sách việc ở trang đầu', 'Không có việc chờ'],
  'ad.todo_more': ['Xem thêm {n} việc', 'Show {n} more', 'Nút dưới danh sách việc', 'Có hơn 6 việc'],
  'ad.unread_other': ['Thông báo chưa đọc khác, chưa nằm trong danh sách trên: {list}. Bấm để xem.', 'Other unread notices, not in the list above: {list}. Tap to view.', 'Thẻ cuối danh sách việc', 'Có thông báo Khẩn hoặc Cần xử lý chưa đọc không gắn với việc nào trong danh sách'],
  'ad.task.REGISTRATION': ['Đăng ký chờ duyệt', 'Sign up to approve', 'Tiêu đề thẻ việc', 'Có đăng ký chưa xử lý'],
  'ad.task.TUTOR_CANCEL': ['Tutor xin huỷ', 'Tutor asks to cancel', 'Tiêu đề thẻ việc', 'Có yêu cầu xin huỷ đang chờ'],
  'ad.task.STUCK': ['Buổi chưa có tutor', 'Lesson without a tutor', 'Tiêu đề thẻ việc', 'Buổi kẹt ở Chờ đổi tutor'],
  'ad.task.TECH': ['Buổi kỹ thuật chưa chọn lỗi', 'Technical issue without a fault', 'Tiêu đề thẻ việc', 'Buổi Vấn đề kỹ thuật chưa chọn lỗi'],
  'ad.task.WAITING': ['Buổi xong chưa có kết quả', 'Finished lesson without a result', 'Tiêu đề thẻ việc', 'Tutor chưa chọn kết quả'],
  'ad.task.NOT_COMPLETED': ['Buổi Không hoàn thành', 'Not completed lesson', 'Tiêu đề thẻ việc', 'Buổi Không hoàn thành chưa xử lý'],
  'ad.task.DISPUTE': ['Buổi đang xem xét', 'Lesson under review', 'Tiêu đề thẻ việc', 'Học viên và tutor ghi khác nhau, lương tạm giữ'],
  'ad.do.REGISTRATION': ['Duyệt trong Sheets', 'Approve in Sheets', 'Nút chính trên thẻ việc', 'Thẻ đăng ký'],
  'ad.do.TUTOR_CANCEL': ['Quyết định', 'Decide', 'Nút chính trên thẻ việc và trong thông báo xin huỷ', 'Yêu cầu xin huỷ'],
  'ad.do.STUCK': ['Đổi tutor', 'Change tutor', 'Nút chính trên thẻ việc', 'Buổi chưa có tutor'],
  'ad.do.TECH': ['Chọn lỗi', 'Choose fault', 'Nút chính trên thẻ việc', 'Buổi kỹ thuật'],
  'ad.do.WAITING': ['Chọn kết quả', 'Set result', 'Nút chính trên thẻ việc và dòng buổi hôm nay', 'Buổi chưa có kết quả'],
  'ad.do.NOT_COMPLETED': ['Xử lý', 'Resolve', 'Nút chính trên thẻ việc', 'Buổi Không hoàn thành'],
  'ad.do.DISPUTE': ['Quyết định', 'Decide', 'Nút chính trên thẻ việc', 'Buổi đang xem xét'],
  'ad.urg.overdue': ['Quá hạn', 'Overdue', 'Nhãn độ gấp trên thẻ việc', 'Đã quá hạn chót'],
  'ad.urg.today': ['Trong 24 giờ', 'Within 24 h', 'Nhãn độ gấp trên thẻ việc', 'Hạn chót trong 24 giờ tới'],
  'ad.due.auto_reject': ['Tự từ chối lúc {t}', 'Auto rejected at {t}', 'Dòng hạn chót trên thẻ việc', 'Yêu cầu xin huỷ'],
  'ad.due.lesson': ['Giờ học {t}', 'Lesson at {t}', 'Dòng hạn chót trên thẻ việc', 'Buổi chưa có tutor'],
  'ad.due.result': ['Thành Không hoàn thành lúc {t}', 'Becomes Not completed at {t}', 'Dòng hạn chót trên thẻ việc', 'Buổi chưa có kết quả'],
  'ad.due.tech': ['Chốt tạm lỗi tutor lúc {t}', 'Defaults to tutor fault at {t}', 'Dòng hạn chót trên thẻ việc', 'Buổi kỹ thuật'],
  'ad.since': ['Chờ từ {t}', 'Waiting since {t}', 'Dòng dưới thẻ việc', 'Đăng ký, buổi chưa có kết quả'],
  'ad.details_short': ['Chi tiết', 'Details', 'Nút trên thẻ việc', 'Thẻ việc về một buổi'],
  'ad.sheet_short': ['Sheets', 'Sheets', 'Nút mở đúng dòng trong Sheets', 'Thẻ việc'],
  'ad.today_none': ['Hôm nay không có buổi nào.', 'No lessons today.', 'Mục Buổi hôm nay ở trang đầu', 'Không có buổi'],
  'ad.phase.upcoming': ['Sắp tới', 'Upcoming', 'Nhãn buổi trong dòng thời gian', 'Buổi chưa bắt đầu'],
  'ad.phase.live': ['Đang học', 'In progress', 'Nhãn buổi trong dòng thời gian', 'Buổi đang diễn ra'],
  'ad.phase.waiting': ['Chờ kết quả', 'Awaiting result', 'Nhãn buổi trong dòng thời gian', 'Buổi xong chưa có kết quả'],
  'ad.chart_title': ['Buổi học theo ngày', 'Lessons by day', 'Tiêu đề biểu đồ', 'Trang đầu'],
  'ad.chart_range': ['Khoảng ngày của biểu đồ', 'Chart range', 'Đọc cho trình đọc màn hình', 'Trang đầu'],
  'ad.days_n': ['{n} ngày', '{n} days', 'Nút chọn khoảng biểu đồ', 'Trang đầu'],
  'ad.chart_open': ['Bấm để mở danh sách buổi của ngày này.', 'Press to open the lessons of this day.', 'Đọc cho trình đọc màn hình ở mỗi cột', 'Trang đầu'],
  'ad.chart_table': ['Xem dạng bảng', 'Show as a table', 'Dưới biểu đồ', 'Trang đầu'],
  'ad.k_date': ['Ngày', 'Date', 'Cột ngày của bảng số dưới biểu đồ', 'Trang đầu'],
  'ad.grp.done': ['Đã xong', 'Done', 'Chú thích biểu đồ', 'Buổi Hoàn thành'],
  'ad.grp.booked': ['Đã đặt', 'Booked', 'Chú thích biểu đồ', 'Buổi chưa tới giờ kết thúc'],
  'ad.grp.waiting': ['Chưa có kết quả', 'No result', 'Chú thích biểu đồ', 'Buổi đã xong chưa có kết quả, Không hoàn thành'],
  'ad.grp.issue': ['Vắng, lỗi', 'Absent, issue', 'Chú thích biểu đồ', 'Vắng học viên, vắng tutor, kỹ thuật'],
  'ad.grp.cancelled': ['Đã huỷ', 'Cancelled', 'Chú thích biểu đồ', 'Mọi kiểu huỷ'],
  'ad.lessons_day': ['Buổi ngày {d} ({n})', 'Lessons on {d} ({n})', 'Tiêu đề danh sách khi bấm một cột biểu đồ', 'Trang đầu'],
  'ad.month_title': ['Tháng {m}', 'Month {m}', 'Tiêu đề số liệu tháng', 'Trang đầu'],
  'ad.open_report': ['Mở báo cáo', 'Open report', 'Nút cạnh số liệu tháng', 'Trang đầu'],
  'ad.m_total': ['Buổi trong tháng (chưa tính {c} buổi huỷ)', 'Lessons this month (excluding {c} cancelled)', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_done': ['Đã hoàn thành', 'Completed', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_upcoming': ['Đã đặt, chưa học', 'Booked, not yet taught', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_payable': ['Buổi tính lương · {a}', 'Payable lessons · {a}', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_unusual': ['Buổi bất thường (vắng, lỗi, huỷ)', 'Unusual lessons (absent, issue, cancelled)', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_waiting': ['Chưa có kết quả', 'No result yet', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.act_btn': ['Xử lý', 'Resolve', 'Nút trên dòng buổi học', 'Buổi đã qua giờ còn việc làm được'],
  'ad.act_this': ['Xử lý buổi này', 'Resolve this lesson', 'Nút trong hộp chi tiết buổi', 'Buổi còn việc làm được'],
  'ad.act_title': ['Xử lý buổi học', 'Resolve a lesson', 'Tiêu đề hộp chọn việc', 'Bấm Xử lý'],
  'ad.act_cancel_title': ['Yêu cầu xin huỷ của tutor', 'Tutor cancel request', 'Tiêu đề hộp quyết định', 'Bấm Quyết định'],
  'ad.act_tutor': ['Tutor nhận buổi (đang trống giờ này)', 'Tutor taking the lesson (free at this time)', 'Ô chọn tutor trong hộp xác nhận', 'Đổi tutor, chỉ định tutor thay'],
  'ad.act_note': ['Ghi chú (không bắt buộc), lưu vào admin_note và báo cáo lương', 'Note (optional), saved to admin_note and the payroll report', 'Ô nhập trong hộp xác nhận', 'Xử lý một buổi hoặc yêu cầu xin huỷ'],
  'ad.auto_any': ['Hệ thống tự chọn', 'Let the system pick', 'Lựa chọn đầu của ô chọn tutor', 'Đổi tutor'],
  'ad.act_busy': ['Đang xử lý {id}...', 'Working on {id}...', 'Thông báo nhỏ', 'Đang gửi thao tác'],
  'ad.act_done': ['Đã xử lý {id}.', 'Done: {id}.', 'Thông báo nhỏ', 'Thao tác thành công'],
  'ad.act_cancelled': ['Không còn tutor trống: buổi {id} đã HUỶ, không trừ buổi của học viên. Đã gửi email báo huỷ.', 'No free tutor: lesson {id} was CANCELLED, the student is not charged. Cancellation emails sent.', 'Thông báo nhỏ', 'Đổi tutor hoặc duyệt xin huỷ mà không còn ai trống'],
  'ad.act_resulted': ['Giờ này đã có buổi {id} được ghi kết quả trả lương nên chỉ từ chối được (hoặc ghi Vắng tutor cho buổi đó trước).', 'Lesson {id} at this time already has a paid result, so you can only reject (or mark that lesson Tutor absent first).', 'Cảnh báo trong hộp quyết định', 'Giờ xin huỷ đã có kết quả'],
  'ad.no_student': ['chưa có học viên', 'no student', 'Hộp quyết định yêu cầu huỷ', 'Giờ chưa có học viên'],
  'ad.confirm_q': ['Xác nhận: {x}?', 'Confirm: {x}?', 'Tiêu đề hộp xác nhận', 'Chọn một việc'],
  'ad.confirm_yes': ['Xác nhận', 'Confirm', 'Nút trong hộp xác nhận', 'Chọn một việc'],
  'ad.confirm_again': ['Cần xác nhận lần nữa', 'Please confirm again', 'Tiêu đề hộp xác nhận lần hai', 'Ghi Vắng tutor đè lên buổi đã có kết quả'],
  'ad.confirm_change_yes': ['Đổi kết quả', 'Change the result', 'Nút ở hộp xác nhận lần hai', 'Đổi kết quả của buổi đã có kết quả'],
  'ad.confirm_again_yes': ['Ghi đè, tutor mất lương buổi này', 'Overwrite, the tutor loses this pay', 'Nút trong hộp xác nhận lần hai', 'Ghi Vắng tutor đè lên kết quả'],
  'ad.ch.COMPLETE': ['Hoàn thành', 'Completed', 'Lựa chọn xử lý', 'Buổi đã bắt đầu, chưa có kết quả'],
  'ad.ch.ABSENT_STUDENT': ['Vắng học viên', 'Student absent', 'Lựa chọn xử lý', 'Buổi đã bắt đầu, chưa có kết quả'],
  'ad.ch.TECH': ['Vấn đề kỹ thuật', 'Technical issue', 'Lựa chọn xử lý', 'Buổi đã bắt đầu, chưa có kết quả'],
  'ad.ch.ABSENT_TUTOR': ['Vắng tutor', 'Tutor absent', 'Lựa chọn xử lý', 'Buổi đã bắt đầu'],
  'ad.ch.REASSIGN': ['Đổi tutor', 'Change tutor', 'Lựa chọn xử lý', 'Buổi chưa bắt đầu'],
  'ad.ch.MARK_DONE': ['Đã xử lý (giữ nguyên)', 'Handled (keep as is)', 'Lựa chọn xử lý', 'Buổi đã có kết quả cần admin xem'],
  'ad.ch.FAULT_TUTOR': ['Lỗi tutor (không tính lương)', 'Tutor fault (unpaid)', 'Lựa chọn xử lý', 'Buổi kỹ thuật'],
  'ad.ch.FAULT_STUDENT': ['Lỗi học viên (tính lương)', 'Student fault (paid)', 'Lựa chọn xử lý', 'Buổi kỹ thuật'],
  'ad.ch.FAULT_OBJECTIVE': ['Lỗi khách quan (tính lương và bù)', 'Objective fault (paid and compensated)', 'Lựa chọn xử lý', 'Buổi kỹ thuật'],
  'ad.ch.AUTO': ['Duyệt, tự chọn tutor thay', 'Approve, pick a substitute automatically', 'Lựa chọn quyết định xin huỷ', 'Giờ đã có học viên'],
  'ad.ch.ASSIGN': ['Duyệt, chỉ định tutor thay', 'Approve, choose the substitute', 'Lựa chọn quyết định xin huỷ', 'Giờ đã có học viên và có tutor trống'],
  'ad.ch.CANCEL': ['Duyệt, huỷ buổi', 'Approve, cancel the lesson', 'Lựa chọn quyết định xin huỷ', 'Giờ đã có học viên'],
  'ad.ch.REJECT': ['Từ chối', 'Reject', 'Lựa chọn quyết định xin huỷ', 'Mọi yêu cầu'],
  'ad.ch.SLOT': ['Duyệt, huỷ giờ', 'Approve, remove the slot', 'Lựa chọn quyết định xin huỷ', 'Giờ chưa có học viên'],
  'ad.ch_current': ['đang chọn', 'current', 'Sau tên lựa chọn lỗi', 'Buổi đã chọn lỗi này'],
  'ad.cq.title': ['Hậu quả', 'What happens', 'Dòng trên danh sách hậu quả', 'Hộp xác nhận'],
  'ad.cq.pay_yes': ['Tutor được tính lương buổi này ({a}).', 'The tutor is paid for this lesson ({a}).', 'Hộp xác nhận', 'Kết quả có lương'],
  'ad.cq.pay_no': ['Tutor không được tính lương buổi này.', 'The tutor is not paid for this lesson.', 'Hộp xác nhận', 'Kết quả không lương'],
  'ad.cq.pay_lost': ['Buổi này đang được tính lương: tutor sẽ MẤT lương buổi này.', 'This lesson is currently paid: the tutor will LOSE this pay.', 'Hộp xác nhận', 'Đổi từ có lương sang không lương'],
  'ad.cq.pay_gain': ['Buổi này đang không có lương: tutor sẽ ĐƯỢC tính lương lại.', 'This lesson is currently unpaid: the tutor will be paid for it.', 'Hộp xác nhận', 'Đổi từ không lương sang có lương'],
  'ad.cq.deduct_yes': ['Học viên bị trừ 1 lượt.', 'One lesson is deducted from the student.', 'Hộp xác nhận', 'Kết quả trừ lượt'],
  'ad.cq.deduct_no': ['Học viên không bị trừ lượt.', 'Nothing is deducted from the student.', 'Hộp xác nhận', 'Kết quả không trừ lượt'],
  'ad.cq.deduct_back': ['Lượt đã trừ cho buổi này được trả lại học viên.', 'The lesson already deducted is returned to the student.', 'Hộp xác nhận', 'Đổi từ trừ lượt sang không trừ'],
  'ad.cq.over': ['CHÚ Ý: học viên đã dùng lượt được trả để đặt buổi khác. Đổi xong, gói vượt {n} buổi so với số lượt. Buổi đã đặt không tự huỷ: hãy trao đổi với học viên.', 'NOTE: the student already used the returned lesson for another booking. After this change the package is {n} over its lesson limit. Booked lessons are not cancelled: please talk to the student.', 'Hộp xác nhận', 'Trừ lượt lại khi gói đã hết lượt'],
  'ad.cq.comp_yes': ['Buổi được bù: gói của học viên được cộng ngày theo luật bù (khi ngày bắt đầu đã chốt).', 'Compensated: days are added to the student package by the compensation rules (once the start date is fixed).', 'Hộp xác nhận', 'Kết quả được bù'],
  'ad.cq.comp_no': ['Không cộng ngày bù.', 'No compensation days.', 'Hộp xác nhận', 'Kết quả không được bù'],
  'ad.cq.comp_back': ['Ngày bù đã cộng trước đó cho buổi này được rút lại.', 'Days already added for this lesson are taken back.', 'Hộp xác nhận', 'Đổi từ được bù sang không bù'],
  'ad.cq.comp_kept': ['KHÔNG rút {n} ngày bù đã cộng, vì học viên đã đặt buổi {x} trong những ngày đó. Bạn sẽ nhận thông báo để quyết định.', 'The {n} compensation day(s) are NOT taken back, because the student already booked {x} in those days. You will get a notice to decide.', 'Hộp xác nhận', 'Hết được bù nhưng học viên đã đặt vào ngày bù'],
  'ad.cq.comp_none': ['Buổi này chưa được cộng ngày bù nào nên không có gì để rút.', 'No days were added for this lesson, so nothing is taken back.', 'Hộp xác nhận', 'Hết được bù mà chưa từng cộng ngày'],
  'ad.cq.end': ['Hạn gói: {a} thành {b}.', 'Package end date: {a} becomes {b}.', 'Hộp xác nhận', 'Kết quả làm đổi hạn gói'],
  'ad.cq.start_moved': ['Ngày bắt đầu gói dời từ {a} sang {b}, như khi ghi đúng ngay từ đầu.', 'The package start moves from {a} to {b}, as if the right result had been recorded first.', 'Hộp xác nhận', 'Đổi kết quả của buổi quyết định ngày bắt đầu gói'],
  'ad.cq.start_cleared': ['Gói trở về CHƯA bắt đầu (trước đó bắt đầu {a}). Gói bắt đầu lại từ buổi kế tiếp.', 'The package goes back to NOT started (it had started {a}). It starts again from the next lesson.', 'Hộp xác nhận', 'Buổi duy nhất quyết định ngày bắt đầu không còn tính'],
  'ad.cq.start_kept': ['CHÚ Ý: ngày bắt đầu gói ({d}) KHÔNG dời theo kết quả mới, vì gói đã hết hạn lâu, gói sau đã chạy, hoặc gói này không còn buổi nào tính lượt mà gói sau đang chờ. Học viên bị mất ngày thì cộng tay ở cột comp_days_admin, tab STUDENT_PACKAGES.', 'NOTE: the package start date ({d}) does NOT move with the new result, because the package expired long ago, the next package has already started, or this package has no counted lesson left while the next one is waiting. If the student loses days, add them by hand in comp_days_admin, tab STUDENT_PACKAGES.', 'Hộp xác nhận', 'Đổi kết quả của buổi quyết định ngày bắt đầu gói'],
  'ad.cq.reassign_pay': ['Buổi chuyển cho tutor mới, lương tính cho tutor mới, lượt của học viên không đổi. Nếu để hệ thống chọn mà lúc đó không còn ai trống, buổi bị huỷ và được bù.', 'The lesson moves to the new tutor, who is paid for it; the student count does not change. If the system picks and nobody is free by then, the lesson is cancelled and compensated.', 'Hộp xác nhận', 'Đổi tutor'],
  'ad.cq.lesson_cancelled': ['Buổi học bị huỷ.', 'The lesson is cancelled.', 'Hộp xác nhận', 'Lựa chọn làm huỷ buổi'],
  'ad.cq.slot_blocked': ['Giờ này của tutor bị khoá, không ai đặt lại được.', 'This tutor slot is blocked and cannot be booked again.', 'Hộp xác nhận', 'Duyệt yêu cầu xin huỷ'],
  'ad.cq.slot_only': ['Giờ này chưa có học viên: chỉ huỷ giờ dạy.', 'No student booked this time: only the slot is removed.', 'Hộp xác nhận', 'Duyệt yêu cầu ở giờ trống'],
  'ad.cq.reject': ['Tutor vẫn dạy như cũ, giờ mở lại bình thường. Lương và lượt không đổi.', 'The tutor still teaches and the slot reopens. Pay and counts do not change.', 'Hộp xác nhận', 'Từ chối yêu cầu xin huỷ'],
  'ad.cq.tech_next': ['Sau đó cần chọn lỗi (tutor, học viên, khách quan). Chưa chọn thì tạm tính lỗi tutor.', 'You then need to choose the fault (tutor, student, objective). Until then it counts as tutor fault.', 'Hộp xác nhận', 'Chọn Vấn đề kỹ thuật'],
  'ad.cq.mark_done': ['Chỉ đánh dấu đã xem: trạng thái, lương và lượt không đổi.', 'Only marks it as seen: status, pay and counts do not change.', 'Hộp xác nhận', 'Đã xử lý (giữ nguyên)'],
  'ad.cq.dispute_keep': ['Giữ nguyên trạng thái và lượt, hết tạm giữ lương buổi này.', 'Keeps the status and the lesson count, and releases the pay held for this lesson.', 'Hộp xác nhận', 'Đã xử lý (giữ nguyên) ở buổi đang xem xét'],
  'ad.cq.mail.none': ['Không gửi email cho học viên hay tutor.', 'No email to the student or the tutor.', 'Hộp xác nhận', 'Lựa chọn không gửi email'],
  'ad.cq.mail.comp': ['Học viên nhận email nếu gói được cộng ngày bù. Tutor không nhận email.', 'The student gets an email if days are added. The tutor gets no email.', 'Hộp xác nhận', 'Kết quả được bù'],
  'ad.cq.mail.comp_back': ['Học viên nhận email báo hạn gói mới. Tutor không nhận email.', 'The student gets an email with the new package end date. The tutor gets no email.', 'Hộp xác nhận', 'Kết quả làm đổi hạn gói'],
  'ad.cq.mail.reassign': ['Email gửi: học viên, tutor cũ, tutor mới. Lịch Calendar được cập nhật.', 'Emails: student, old tutor, new tutor. The calendar is updated.', 'Hộp xác nhận', 'Đổi tutor'],
  'ad.cq.mail.cancel_lesson': ['Email gửi: học viên và tutor. Sự kiện Calendar bị gỡ.', 'Emails: student and tutor. The calendar event is removed.', 'Hộp xác nhận', 'Huỷ buổi'],
  'ad.cq.mail.tutor': ['Email gửi: tutor.', 'Email: the tutor.', 'Hộp xác nhận', 'Quyết định không ảnh hưởng học viên'],
  'ad.r.STALE': ['Dòng này đã thay đổi (có người vừa xử lý hoặc sửa trong Sheets). Không ghi gì. Trang đã tải lại, hãy xem rồi chọn lại.', 'This row has changed (handled or edited in Sheets meanwhile). Nothing was written. The page reloaded, check and choose again.', 'Thông báo nhỏ khi thao tác', 'Dữ liệu đã đổi giữa chừng'],
  'ad.r.NEED_CONFIRM': ['Buổi đã có kết quả. Ghi Vắng tutor thì tutor mất lương buổi này.', 'The lesson already has a result. Marking the tutor absent removes the pay for it.', 'Hộp xác nhận lần hai', 'Ghi Vắng tutor đè lên kết quả'],
  'ad.r.CHANGE_CONFIRM': ['Buổi đã có kết quả. Đổi kết quả sẽ đổi lương của tutor, lượt và ngày bù của học viên như đã nêu.', 'The lesson already has a result. Changing it changes the tutor pay and the student lessons and compensation as listed.', 'Hộp xác nhận lần hai', 'Đổi kết quả của buổi đã có kết quả'],
  'ad.r.NOT_FOUND': ['Không còn dòng này trong Sheets.', 'This row no longer exists in Sheets.', 'Thông báo nhỏ khi thao tác', 'Dòng đã mất'],
  'ad.r.INVALID_INPUT': ['Lựa chọn này không còn làm được với dòng này. Hãy tải lại và xem lại.', 'This choice no longer applies to this row. Reload and check.', 'Thông báo nhỏ khi thao tác', 'Lựa chọn không hợp lệ'],
  'ad.mark_one': ['Đánh dấu đã đọc {id}', 'Mark {id} as read', 'Nút ✓ ở mỗi thông báo chưa đọc', 'Thông báo chưa đọc'],
  'ad.read_day': ['Đã đọc cả ngày ({n})', 'Mark day read ({n})', 'Nút ở dòng ngày trong tab Thông báo', 'Ngày còn thông báo chưa đọc'],
  'ad.read_day_q': ['Đánh dấu {n} thông báo ngày {d} là đã đọc?', 'Mark {n} notices of {d} as read?', 'Hộp hỏi', 'Bấm Đã đọc cả ngày'],
  'ad.notif_search': ['Tìm theo tên, mã BK...', 'Search by name, BK code...', 'Ô tìm ở tab Thông báo', 'Luôn hiện'],
  'ad.more_filters': ['Lọc theo loại, người, ngày', 'Filter by type, person, date', 'Dòng mở bộ lọc thêm (điện thoại)', 'Luôn hiện'],
  'ad.f_type': ['Loại', 'Type', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_person': ['Người', 'Person', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_from': ['Từ ngày', 'From', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_to': ['Đến ngày', 'To', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_level': ['Mức', 'Level', 'Câu báo không có kết quả', 'Lọc theo mức'],
  'ad.f_search': ['Chữ tìm', 'Search', 'Câu báo không có kết quả', 'Đang tìm chữ'],
  'ad.f_any': ['Tất cả', 'All', 'Lựa chọn đầu của bộ lọc loại, người', 'Luôn hiện'],
  'ad.f_clear': ['Bỏ lọc', 'Clear filters', 'Nút bỏ bộ lọc', 'Luôn hiện'],
  'ad.no_match': ['Không có thông báo nào khớp bộ lọc: {f}.', 'No notices match these filters: {f}.', 'Danh sách thông báo trống', 'Đang lọc mà không có kết quả'],
  'ad.feed_count': ['Đang hiện {n}/{total} thông báo.', 'Showing {n} of {total} notices.', 'Dòng số trên danh sách thông báo', 'Luôn hiện'],
  'ad.all_notifs': ['Xem tất cả trong tab Thông báo', 'See all in Notifications', 'Trang một người', 'Luôn hiện'],
  'ad.report_title': ['Bảng lương theo tháng', 'Monthly payroll', 'Tiêu đề tab Báo cáo', 'Luôn hiện'],
  'ad.rp_month': ['Tháng', 'Month', 'Ô chọn tháng', 'Tab Báo cáo'],
  'ad.rp_open_month': ['Mở REPORT_MONTH', 'Open REPORT_MONTH', 'Nút mở tab Sheets', 'Tab đã có'],
  // chữ đổi; ad.rp_open_payroll đã bỏ
  'ad.rp_no_sheet': ['Chưa có tab REPORT_MONTH: trong Sheets chạy menu 1, rồi chọn menu thaiput, Báo cáo.', 'No REPORT_MONTH tab yet: in Sheets run menu 1, then use the thaiput menu, Reports.', 'Tab Báo cáo', 'Chưa tạo báo cáo'],
  'ad.rp_sheet_note': ['Trang này tính ngay từ dữ liệu hiện tại. Tab Sheets là bản chụp lúc chọn mục Báo cáo trong menu thaiput, không tự cập nhật: làm payslip thì tạo lại hoặc xem trang này.', 'This page is computed from current data. The Sheets tabs are a snapshot taken when a report menu item was run; they do not update by themselves: rebuild them or use this page before payslips.', 'Tab Báo cáo', 'Luôn hiện'],
  'ad.rp_archived': ['Buổi của tháng này đã chuyển (một phần) sang file lưu trữ: số dưới đây KHÔNG đủ.', 'Lessons of this month were (partly) archived: the figures below are NOT complete.', 'Tab Báo cáo', 'Tháng đã lưu trữ'],
  'ad.rp_warn': ['Chưa nên chốt lương: {w} buổi chưa có kết quả hoặc chưa có tutor, {u} buổi kỹ thuật chưa chọn lỗi.', 'Do not close payroll yet: {w} lesson(s) without a result or tutor, {u} technical issue(s) without a fault.', 'Tab Báo cáo', 'Còn buổi chưa xong'],
  'ad.rp_total_lessons': ['Buổi tính lương', 'Payable lessons', 'Tổng tháng', 'Tab Báo cáo'],
  'ad.rp_total_amount': ['Tổng tiền lương', 'Total pay', 'Tổng tháng', 'Tab Báo cáo'],
  'ad.rp_total_special': ['Buổi đặc biệt', 'Special lessons', 'Tổng tháng', 'Tab Báo cáo'],
  'ad.rp_chart': ['Buổi tính lương theo tutor', 'Payable lessons by tutor', 'Biểu đồ thanh ngang', 'Tab Báo cáo'],
  'ad.rp_rate': ['{a} mỗi buổi', '{a} per lesson', 'Dòng dưới tên tutor', 'Tab Báo cáo'],
  'ad.rp_lessons': ['{n} buổi tính lương', '{n} payable', 'Cạnh tổng tiền của tutor', 'Tab Báo cáo'],
  'ad.rp_special_n': ['{n} đặc biệt', '{n} special', 'Nhãn trên dòng tutor', 'Tutor có buổi đặc biệt'],
  'ad.rp_counts': ['Hoàn thành {done} · Vắng học viên {sa} · Kỹ thuật tính lương {tp}, không tính {tu} · Vắng tutor {ta} · Huỷ muộn {cl} · Không hoàn thành {nc} · Chờ kết quả {w} · Dạy thay {sub} · Mất do xin huỷ {lost}', 'Completed {done} · Student absent {sa} · Tech paid {tp}, unpaid {tu} · Tutor absent {ta} · Late cancel {cl} · Not completed {nc} · Waiting {w} · Substitute {sub} · Lost to own requests {lost}', 'Dòng số khi mở một tutor', 'Tab Báo cáo'],
  'ad.rp_no_special': ['Không có buổi đặc biệt.', 'No special lessons.', 'Khi mở một tutor', 'Tutor không có buổi đặc biệt'],
  'ad.rp_paid': ['Có lương {a}', 'Paid {a}', 'Nhãn trên buổi đặc biệt', 'Buổi tính lương'],
  'ad.rp_unpaid': ['Không tính lương', 'Not paid', 'Nhãn trên buổi đặc biệt', 'Buổi không tính lương'],
  'ad.rp_former': ['tutor cũ', 'previous tutor', 'Dòng buổi đặc biệt', 'Buổi đã đổi tutor'],
  'ad.rp_by': ['Quyết: {who} · {at}', 'Decided by {who} · {at}', 'Dòng buổi đặc biệt', 'Có người quyết hoặc thời điểm'],
  'ad.rp_note': ['Ghi chú admin: {x}', 'Admin note: {x}', 'Dòng buổi đặc biệt', 'Có ghi chú'],
  'ad.rp_prior': ['Buổi tháng trước đổi trong tháng này ({n})', 'Earlier month lessons changed this month ({n})', 'Mục cuối tab Báo cáo', 'Có buổi tháng trước đổi kết quả'],
  'ad.rp_prior_note': ['Không cộng vào tổng tháng này. Kiểm lại payslip đã làm.', 'Not added to this month. Check the payslips already made.', 'Mục buổi tháng trước', 'Có buổi tháng trước đổi kết quả'],
  'ad.rp_log_from': ['Nhật ký còn từ {d}: đổi tutor hoặc sửa trước ngày đó có thể không hiện đủ.', 'The log goes back to {d}: changes before that may be missing.', 'Cuối tab Báo cáo', 'Có nhật ký'],
  'ad.log_title': ['Nhật ký', 'Activity log', 'Tiêu đề tab Nhật ký', 'Luôn hiện'],
  'ad.log_note': ['Mọi hoạt động của hệ thống, học viên, tutor, admin trong {days} ngày gần nhất. Dòng cũ hơn không hiện ở đây và được tự chuyển sang file lưu trữ (không mất). Bấm một dòng để đọc đủ.', 'Every action by the system, students, tutors and admins in the last {days} days. Older rows are hidden here and moved to the archive file automatically (never lost). Tap a row to read it in full.', 'Dòng chú thích dưới tiêu đề Nhật ký. {days}: CONFIG LOG_KEEP_DAYS', 'Luôn hiện'],
  'ad.who_all': ['Tất cả', 'All', 'Nút lọc nhật ký thứ nhất', 'Luôn hiện'],
  'ad.who_people': ['Người dùng', 'People', 'Nút lọc nhật ký: việc do người làm (có email)', 'Luôn hiện'],
  'ad.who_system': ['Hệ thống', 'System', 'Nút lọc nhật ký: việc hệ thống tự chạy', 'Luôn hiện'],
  'ad.log_search': ['Tìm email, mã buổi, hành động', 'Search email, lesson ID, action', 'Ô tìm trong tab Nhật ký', 'Luôn hiện'],
  'ad.log_count': ['{n} dòng mới nhất / tổng {total}', 'Latest {n} of {total}', 'Dòng nhỏ cuối nhật ký', 'Có dòng nhật ký'],
  'ad.load_more': ['Xem thêm', 'Load more', 'Nút cuối nhật ký', 'Còn dòng cũ hơn'],
  'ad.loading': ['Đang tải...', 'Loading...', 'Chữ trên nút Xem thêm', 'Đang tải thêm'],
  'ad.no_rows': ['Không có dòng nào.', 'No rows.', 'Ô trống của nhật ký', 'Tìm không thấy'],
  'ad.log_entry_title': ['Chi tiết nhật ký', 'Log entry', 'Tiêu đề hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_time': ['Thời gian', 'Time', 'Nhãn trong hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_actor': ['Người làm', 'By', 'Nhãn trong hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_action': ['Mã hành động', 'Action code', 'Nhãn trong hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_entity': ['Đối tượng', 'Object', 'Nhãn trong hộp chi tiết nhật ký (tab và mã)', 'Dòng có đối tượng'],
  'ad.no_detail': ['Không có chi tiết.', 'No details.', 'Trong hộp chi tiết nhật ký', 'Dòng không có chi tiết'],
  // Câu báo lỗi cho admin (nói về học viên, không nói "bạn")
  'ad.r.NO_PACKAGE': ['Học viên chưa có gói học còn dùng được.', 'The student has no usable package.', 'Câu báo khi đặt thay', 'Học viên chưa có gói'],
  'ad.r.EXPIRED': ['Gói của học viên đã hết hạn.', 'The student\'s package has expired.', 'Câu báo khi đặt thay', 'Gói hết hạn'],
  'ad.r.OUT_OF_RANGE': ['Ngày này nằm ngoài thời hạn gói của học viên.', 'This date is outside the student\'s package dates.', 'Câu báo khi đặt thay', 'Ngày ngoài hạn gói'],
  'ad.r.NO_SESSIONS': ['Học viên đã dùng hết số buổi của gói.', 'The student has used all lessons of the package.', 'Câu báo khi đặt thay', 'Hết buổi'],
  'ad.r.ONE_PER_DAY': ['Học viên đã có buổi trong ngày này (mỗi ngày 1 buổi).', 'The student already has a lesson that day (1 per day).', 'Câu báo khi đặt thay', 'Đã có buổi ngày đó'],
  'ad.r.SUSPENDED': ['Học viên đang bị tạm khoá: mở khoá ở menu trước.', 'The student is suspended: unsuspend in the menu first.', 'Câu báo khi đặt thay', 'Học viên tạm khoá'],
  'ad.r.NOT_ACTIVE': ['Tài khoản học viên chưa kích hoạt.', 'The student account is not active.', 'Câu báo khi đặt thay', 'Tài khoản chưa kích hoạt'],
  'ad.r.NO_TUTOR': ['Không còn tutor mở và rảnh ở giờ này (hoặc tutor đã chọn bận, slot bị khoá).', 'No open, free tutor at this time (or the chosen tutor is busy, the slot is blocked).', 'Câu báo khi đặt thay', 'Không còn tutor'],
  'ad.r.DEADLINE': ['Giờ học đã bắt đầu hoặc đã qua.', 'The lesson time has started or passed.', 'Câu báo khi đặt thay', 'Giờ đã qua'],
  'ad.r.TOO_FAR': ['Ngày quá xa (vượt BOOKING_HORIZON_DAYS).', 'The date is too far ahead (beyond BOOKING_HORIZON_DAYS).', 'Câu báo khi đặt thay', 'Ngày quá xa'],
  // Tên sự kiện thông báo (dòng nhỏ dưới mỗi thông báo). Mã gốc vẫn ở tab NOTIFY_RULES.
  'ad.ev.SYSTEM_ERROR': ['Lỗi hệ thống', 'System error', 'Dòng nhỏ dưới thông báo', 'Sự kiện SYSTEM_ERROR'],
  'ad.ev.CALENDAR_FAILED': ['Lỗi sự kiện Calendar', 'Calendar event failed', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_FAILED'],
  'ad.ev.DATA_INVARIANT': ['Dữ liệu sai luật', 'Data rule broken', 'Dòng nhỏ dưới thông báo', 'Sự kiện DATA_INVARIANT'],
  'ad.ev.CALENDAR_LATE': ['Buổi sắp học chưa có Calendar', 'Upcoming lesson without Calendar event', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_LATE'],
  'ad.ev.CALENDAR_BATCH_FAILED': ['Cả lô Calendar lỗi', 'Whole Calendar batch failed', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_BATCH_FAILED'],
  'ad.ev.SHEET_REMOVED': ['Tab hệ thống bị xoá hoặc đổi tên', 'System tab removed or renamed', 'Dòng nhỏ dưới thông báo', 'Sự kiện SHEET_REMOVED'],
  'ad.ev.PURGE_CHECK': ['Cần kiểm dòng trùng', 'Check duplicate rows', 'Dòng nhỏ dưới thông báo', 'Sự kiện PURGE_CHECK'],
  'ad.ev.ARCHIVE_FAILED': ['Lưu trữ dừng', 'Archive stopped', 'Dòng nhỏ dưới thông báo', 'Sự kiện ARCHIVE_FAILED'],
  'ad.ev.CALENDAR_NIGHTLY': ['Tổng kết Calendar đêm qua', 'Last night\'s Calendar summary', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_NIGHTLY'],
  'ad.ev.CALENDAR_NIGHTLY_PROBLEM': ['Calendar đêm qua còn lỗi', 'Last night\'s Calendar had problems', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_NIGHTLY_PROBLEM'],
  'ad.ev.NEW_REGISTRATION': ['Đăng ký mới', 'New registration', 'Dòng nhỏ dưới thông báo', 'Sự kiện NEW_REGISTRATION'],
  'ad.ev.TUTOR_CANCEL_REQUEST': ['Tutor xin huỷ', 'Tutor cancel request', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCEL_REQUEST'],
  'ad.ev.STUDENT_CANCELLED': ['Học viên huỷ', 'Student cancelled', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_CANCELLED'],
  'ad.ev.RESULT_TECH_ISSUE': ['Báo lỗi kỹ thuật', 'Technical issue reported', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_TECH_ISSUE'],
  'ad.ev.RESULT_STUDENT_ABSENT': ['Học viên vắng', 'Student absent', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_STUDENT_ABSENT'],
  'ad.ev.TUTOR_NO_AVAILABILITY': ['Tutor chưa mở lịch', 'Tutor has no availability', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_NO_AVAILABILITY'],
  'ad.ev.RESULT_COMPLETED': ['Buổi hoàn thành', 'Lesson completed', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_COMPLETED'],
  'ad.ev.AUTO_COMPLETED': ['Tự chuyển Hoàn thành', 'Auto completed', 'Dòng nhỏ dưới thông báo', 'Sự kiện AUTO_COMPLETED'],
  'ad.ev.REASSIGNED': ['Đổi tutor', 'Tutor changed', 'Dòng nhỏ dưới thông báo', 'Sự kiện REASSIGNED'],
  'ad.ev.TUTOR_CANCEL_AUTO_REJECTED': ['Tự từ chối yêu cầu huỷ', 'Cancel request auto rejected', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCEL_AUTO_REJECTED'],
  'ad.ev.BOOKED': ['Đặt buổi', 'Lesson booked', 'Dòng nhỏ dưới thông báo', 'Sự kiện BOOKED'],
  'ad.ev.ADMIN_CANCELLED': ['Admin huỷ buổi', 'Admin cancelled', 'Dòng nhỏ dưới thông báo', 'Sự kiện ADMIN_CANCELLED'],
  'ad.ev.TUTOR_CANCELLED': ['Buổi huỷ vì tutor', 'Cancelled, tutor side', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCELLED'],
  'ad.ev.TUTOR_CANCEL_DECIDED': ['Quyết định yêu cầu huỷ', 'Cancel request decided', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCEL_DECIDED'],
  'ad.ev.ADMIN_RESULT': ['Admin chọn kết quả', 'Result chosen by admin', 'Dòng nhỏ dưới thông báo', 'Sự kiện ADMIN_RESULT'],
  'ad.ev.TUTOR_ABSENT': ['Vắng tutor', 'Tutor absent', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_ABSENT'],
  'ad.ev.TECH_FAULT_SET': ['Chọn lỗi buổi kỹ thuật', 'Technical fault chosen', 'Dòng nhỏ dưới thông báo', 'Sự kiện TECH_FAULT_SET'],
  'ad.ev.SLOTS_ADMIN': ['Admin đổi giờ dạy', 'Slots changed by admin', 'Dòng nhỏ dưới thông báo', 'Sự kiện SLOTS_ADMIN'],
  'ad.ev.REG_APPROVED': ['Duyệt đăng ký', 'Registration approved', 'Dòng nhỏ dưới thông báo', 'Sự kiện REG_APPROVED'],
  'ad.ev.REG_REJECTED': ['Từ chối đăng ký', 'Registration rejected', 'Dòng nhỏ dưới thông báo', 'Sự kiện REG_REJECTED'],
  'ad.ev.PACKAGE_STATUS': ['Gói học thay đổi', 'Package changed', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_STATUS'],
  'ad.ev.COMP_RETRACTED': ['Rút ngày bù', 'Compensation removed', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_RETRACTED'],
  'ad.ev.STUDENT_SUSPENSION': ['Khoá, mở khoá học viên', 'Student suspension', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_SUSPENSION'],
  'ad.ev.USER_ACCOUNT': ['Tài khoản tutor, admin', 'Tutor or admin account', 'Dòng nhỏ dưới thông báo', 'Sự kiện USER_ACCOUNT'],
  'ad.ev.MAINTENANCE_CHANGED': ['Đổi chế độ bảo trì', 'Maintenance changed', 'Dòng nhỏ dưới thông báo', 'Sự kiện MAINTENANCE_CHANGED'],
  'ad.ev.MAIL_FAILED': ['Email gửi lỗi', 'Email failed', 'Dòng nhỏ dưới thông báo', 'Sự kiện MAIL_FAILED'],
  'ad.ev.COMP_EXTENDED': ['Cộng ngày bù', 'Make up days added', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_EXTENDED'],
  'ad.ev.COMP_ON_EXPIRED': ['Bù cho gói đã hết hạn', 'Make up on expired package', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_ON_EXPIRED'],
  'ad.ev.COMP_RETRACT_BLOCKED': ['Chưa rút được ngày bù', 'Make up days not removed', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_RETRACT_BLOCKED'],
  'ad.ev.TRIAL_LEFT_UNUSED': ['Còn lượt mà hết ngày', 'Lessons left, no days left', 'Dòng nhỏ dưới thông báo', 'Sự kiện TRIAL_LEFT_UNUSED'],
  'ad.ev.COMP_QUEUE_CONFLICT': ['Gói nối đuôi lệch buổi', 'Queued package conflict', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_QUEUE_CONFLICT'],
  'ad.ev.PACKAGE_EDIT_DENIED': ['Sửa ô gói bị trả lại', 'Package edit reverted', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_EDIT_DENIED'],
  'ad.ev.PACKAGE_HEALED': ['Tự sửa ngày gói', 'Package dates restored', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_HEALED'],
  'ad.ev.PACKAGE_ROW_MISSING': ['Mất dòng gói', 'Package row missing', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_ROW_MISSING'],
  'ad.ev.PACKAGE_PASTE_UNSAFE': ['Dán đè ô gói không tự lành', 'Package paste needs restore', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_PASTE_UNSAFE'],
  'ad.ev.BOOKING_OUT_OF_RANGE': ['Buổi nằm ngoài hạn gói', 'Lesson outside package dates', 'Dòng nhỏ dưới thông báo', 'Sự kiện BOOKING_OUT_OF_RANGE'],
  'ad.ev.TRIAL_OVER_LIMIT': ['Gói quá số lượt', 'Package over lesson limit', 'Dòng nhỏ dưới thông báo', 'Sự kiện TRIAL_OVER_LIMIT'],
  'ad.ev.RESULT_OVERDUE': ['Tutor quá hạn chọn kết quả', 'Tutor result overdue', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_OVERDUE'],
  'ad.ev.RELEASE_NOTES': ['Tóm tắt cập nhật phiên bản', 'Update summary', 'Dòng nhỏ dưới thông báo', 'Sự kiện RELEASE_NOTES'],
  'ad.ev.REASSIGN_STUCK': ['Buổi kẹt chờ đổi tutor', 'Lesson stuck waiting for a tutor', 'Dòng nhỏ dưới thông báo', 'Sự kiện REASSIGN_STUCK'],
  'ad.ev.RESULT_NOT_COMPLETED': ['Buổi Không hoàn thành', 'Lesson not completed', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_NOT_COMPLETED'],
  'ad.ev.RESULT_AUTO_DONE': ['Hết hạn chọn kết quả', 'Result deadline passed', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_AUTO_DONE'],
  'ad.ev.RESULT_TUTOR_ABSENT': ['Vắng tutor (tutor ghi)', 'Tutor absent (recorded by tutor)', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_TUTOR_ABSENT'],
  'ad.ev.STUDENT_REPORT': ['Học viên báo buổi học', 'Student lesson report', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_REPORT'],
  'ad.ev.STUDENT_APPEAL': ['Học viên kháng cáo', 'Student appeal', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_APPEAL'],
  'ad.ev.DISPUTE_OPENED': ['Buổi đang xem xét', 'Lesson under review', 'Dòng nhỏ dưới thông báo', 'Sự kiện DISPUTE_OPENED'],
  'ad.ev.DISPUTE_CLOSED': ['Đã quyết định buổi đang xem xét', 'Review decided', 'Dòng nhỏ dưới thông báo', 'Sự kiện DISPUTE_CLOSED'],
  'ad.ev.TECH_MIGRATED': ['Chuyển buổi kỹ thuật cũ', 'Old technical lessons moved', 'Dòng nhỏ dưới thông báo', 'Sự kiện TECH_MIGRATED'],
  // Tên hành động trong nhật ký (chữ đậm ở mỗi dòng). Mã gốc là cột action của ACTIVITY_LOG.
  'ad.act.LOGIN': ['Đăng nhập', 'Signed in', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGIN'],
  'ad.act.LOGOUT': ['Thoát', 'Signed out', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGOUT'],
  'ad.act.LOGOUT_ALL': ['Thoát mọi thiết bị', 'Signed out everywhere', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGOUT_ALL'],
  'ad.act.LOGIN_LINK_SENT': ['Gửi link đăng nhập', 'Login link sent', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGIN_LINK_SENT'],
  'ad.act.LOGIN_LINK_RESENT': ['Admin gửi lại link đăng nhập', 'Admin resent login link', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGIN_LINK_RESENT'],
  'ad.act.GOOGLE_LOGIN_DENIED': ['Đăng nhập Google bị từ chối', 'Google sign in denied', 'Chữ đậm ở dòng nhật ký', 'Hành động GOOGLE_LOGIN_DENIED'],
  'ad.act.GOOGLE_LOGIN_SECRET_CREATED': ['Tạo khoá đăng nhập Google', 'Google login key created', 'Chữ đậm ở dòng nhật ký', 'Hành động GOOGLE_LOGIN_SECRET_CREATED'],
  'ad.act.SESSIONS_REVOKED_DISABLED': ['Huỷ phiên của tài khoản bị khoá', 'Sessions of disabled accounts ended', 'Chữ đậm ở dòng nhật ký', 'Hành động SESSIONS_REVOKED_DISABLED'],
  'ad.act.FORBIDDEN_ROLE': ['Vào trang không đúng quyền', 'Wrong role access', 'Chữ đậm ở dòng nhật ký', 'Hành động FORBIDDEN_ROLE'],
  'ad.act.FORBIDDEN_RESULT_ATTEMPT': ['Báo kết quả buổi không phải của mình', 'Result for someone else\'s lesson', 'Chữ đậm ở dòng nhật ký', 'Hành động FORBIDDEN_RESULT_ATTEMPT'],
  'ad.act.FORBIDDEN_CANCEL_ATTEMPT': ['Huỷ buổi không phải của mình', 'Cancel of someone else\'s lesson', 'Chữ đậm ở dòng nhật ký', 'Hành động FORBIDDEN_CANCEL_ATTEMPT'],
  'ad.act.LANG_SET': ['Đổi ngôn ngữ', 'Language changed', 'Chữ đậm ở dòng nhật ký', 'Hành động LANG_SET'],
  'ad.act.PROFILE_UPDATED': ['Sửa hồ sơ', 'Profile updated', 'Chữ đậm ở dòng nhật ký', 'Hành động PROFILE_UPDATED'],
  'ad.act.BOOKED': ['Đặt buổi', 'Booked', 'Chữ đậm ở dòng nhật ký', 'Hành động BOOKED'],
  'ad.act.CANCELLED': ['Huỷ buổi', 'Cancelled', 'Chữ đậm ở dòng nhật ký', 'Hành động CANCELLED'],
  'ad.act.REASSIGNED': ['Đổi tutor', 'Tutor changed', 'Chữ đậm ở dòng nhật ký', 'Hành động REASSIGNED'],
  'ad.act.TUTOR_ABSENT': ['Ghi tutor vắng', 'Tutor marked absent', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_ABSENT'],
  'ad.act.PAYROLL_OVERRIDE': ['Tính lương buổi kỹ thuật', 'Payroll override', 'Chữ đậm ở dòng nhật ký', 'Hành động PAYROLL_OVERRIDE'],
  'ad.act.SESSION_RESULT': ['Tutor báo kết quả buổi', 'Lesson result', 'Chữ đậm ở dòng nhật ký', 'Hành động SESSION_RESULT'],
  'ad.act.AUTO_COMPLETED': ['Tự chuyển Hoàn thành', 'Auto completed', 'Chữ đậm ở dòng nhật ký', 'Hành động AUTO_COMPLETED'],
  'ad.act.AVAIL_OPEN': ['Tutor mở giờ', 'Slots opened', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_OPEN'],
  'ad.act.AVAIL_CLOSE': ['Tutor đóng giờ', 'Slots closed', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CLOSE'],
  'ad.act.AVAIL_CANCEL_REQUEST': ['Tutor xin huỷ giờ', 'Slot cancel request', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CANCEL_REQUEST'],
  'ad.act.AVAIL_CANCEL_APPROVED': ['Duyệt tutor huỷ giờ', 'Slot cancel approved', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CANCEL_APPROVED'],
  'ad.act.AVAIL_CANCEL_REJECTED': ['Từ chối tutor huỷ giờ', 'Slot cancel rejected', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CANCEL_REJECTED'],
  'ad.act.AVAIL_ADMIN_OPEN': ['Admin mở giờ cho tutor', 'Admin opened tutor slots', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_ADMIN_OPEN'],
  'ad.act.AVAIL_ADMIN_CLOSE': ['Admin đóng giờ của tutor', 'Admin closed tutor slots', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_ADMIN_CLOSE'],
  'ad.act.TUTOR_DEADLINE_MOVED': ['Đổi hạn chốt lịch tutor', 'Tutor deadline moved', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_DEADLINE_MOVED (menu 1 bản 8.1.10)'],
  'ad.act.REG_CREATED': ['Gửi đăng ký', 'Registration sent', 'Chữ đậm ở dòng nhật ký', 'Hành động REG_CREATED'],
  'ad.act.REG_APPROVED': ['Duyệt đăng ký', 'Registration approved', 'Chữ đậm ở dòng nhật ký', 'Hành động REG_APPROVED'],
  'ad.act.REG_REJECTED': ['Từ chối đăng ký', 'Registration rejected', 'Chữ đậm ở dòng nhật ký', 'Hành động REG_REJECTED'],
  'ad.act.USER_CREATED': ['Tạo tài khoản học viên', 'Student account created', 'Chữ đậm ở dòng nhật ký', 'Hành động USER_CREATED'],
  'ad.act.TUTOR_ADDED': ['Thêm tutor', 'Tutor added', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_ADDED'],
  'ad.act.ADMIN_ADDED': ['Thêm admin', 'Admin added', 'Chữ đậm ở dòng nhật ký', 'Hành động ADMIN_ADDED'],
  'ad.act.STUDENT_SUSPENDED': ['Tạm khoá học viên', 'Student suspended', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_SUSPENDED'],
  'ad.act.STUDENT_UNSUSPENDED': ['Mở khoá học viên', 'Student unsuspended', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_UNSUSPENDED'],
  'ad.act.PACKAGE_RECOMPUTED': ['Tính lại hạn gói', 'Package dates recomputed', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_RECOMPUTED'],
  'ad.act.PACKAGE_START_LOCKED': ['Khoá ngày bắt đầu gói', 'Package start locked', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_START_LOCKED'],
  'ad.act.PACKAGE_EDIT_DENIED': ['Trả lại ô gói bị sửa', 'Package edit reverted', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_EDIT_DENIED'],
  'ad.act.PACKAGE_ADMIN_EDIT': ['Admin sửa hạn hoặc ngày bù', 'Admin edited end date or make up days', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_ADMIN_EDIT'],
  'ad.act.PACKAGE_MIGRATED': ['Chuyển gói sang luật 8.1.0', 'Package moved to 8.1.0 rules', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_MIGRATED'],
  'ad.act.COMP_EXTENDED': ['Cộng ngày bù', 'Make up days added', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_EXTENDED'],
  'ad.act.COMP_NO_DAYS': ['Bù lượt, không cộng ngày', 'Lesson returned, no days', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_NO_DAYS (Trial đã dùng lần cộng ngày)'],
  'ad.act.COMP_RETRACTED': ['Rút ngày bù', 'Make up days removed', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_RETRACTED'],
  'ad.act.COMP_ON_EXPIRED': ['Bù cho gói đã hết hạn', 'Make up on expired package', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_ON_EXPIRED'],
  'ad.act.COMP_RETRACT_BLOCKED': ['Chưa rút được ngày bù', 'Make up days not removed', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_RETRACT_BLOCKED'],
  'ad.act.BOOKING_MOVED_PKG': ['Chuyển buổi sang gói trước', 'Lesson moved to earlier package', 'Chữ đậm ở dòng nhật ký', 'Hành động BOOKING_MOVED_PKG'],
  'ad.act.TECH_FAULT': ['Chọn lỗi buổi kỹ thuật', 'Technical fault chosen', 'Chữ đậm ở dòng nhật ký', 'Hành động TECH_FAULT'],
  'ad.act.COMP_TO_NEXT': ['Bù ngày vào gói sau', 'Make up days moved to next package', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_TO_NEXT'],
  'ad.act.BOOKING_OUT_OF_RANGE': ['Buổi nằm ngoài hạn gói', 'Lesson outside package dates', 'Chữ đậm ở dòng nhật ký', 'Hành động BOOKING_OUT_OF_RANGE'],
  'ad.act.RESULT_OVERDUE': ['Báo tutor quá hạn chọn kết quả', 'Result overdue alert', 'Chữ đậm ở dòng nhật ký', 'Hành động RESULT_OVERDUE'],
  'ad.act.REASSIGN_STUCK': ['Báo buổi kẹt chờ đổi tutor', 'Stuck reassignment alert', 'Chữ đậm ở dòng nhật ký', 'Hành động REASSIGN_STUCK'],
  'ad.act.ADMIN_MARK_DONE': ['Admin đánh dấu đã xử lý', 'Admin marked as handled', 'Chữ đậm ở dòng nhật ký', 'Hành động ADMIN_MARK_DONE (cột admin_action: Đã xử lý (giữ nguyên))'],
  'ad.act.RESULT_NOT_COMPLETED': ['Buổi thành Không hoàn thành', 'Lesson became Not completed', 'Chữ đậm ở dòng nhật ký', 'Hành động RESULT_NOT_COMPLETED'],
  'ad.act.RESULT_AUTO_DONE': ['Hết hạn chọn kết quả buổi', 'Result deadline passed', 'Chữ đậm ở dòng nhật ký', 'Hành động RESULT_AUTO_DONE'],
  'ad.act.STUDENT_REPORT': ['Học viên báo buổi học', 'Student lesson report', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_REPORT'],
  'ad.act.STUDENT_APPEAL': ['Học viên kháng cáo', 'Student appeal', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_APPEAL'],
  'ad.act.DISPUTE_OPENED': ['Buổi chuyển sang đang xem xét', 'Lesson put under review', 'Chữ đậm ở dòng nhật ký', 'Hành động DISPUTE_OPENED'],
  'ad.act.DISPUTE_CLOSED': ['Admin quyết định buổi đang xem xét', 'Admin decided a review', 'Chữ đậm ở dòng nhật ký', 'Hành động DISPUTE_CLOSED'],
  'ad.act.ADMIN_RESULT': ['Admin chọn kết quả buổi', 'Admin set lesson result', 'Chữ đậm ở dòng nhật ký', 'Hành động ADMIN_RESULT'],
  'ad.act.COMP_DRY_RUN': ['Xem trước luật bù buổi', 'Make up rules preview', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_DRY_RUN'],
  'ad.act.TUTOR_DISABLED': ['Khoá tutor', 'Tutor locked', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_DISABLED (menu Khoá tutor, 5L)'],
  'ad.act.TUTOR_ENABLED': ['Mở khoá tutor', 'Tutor unlocked', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_ENABLED (5L)'],
  'ad.act.SYSTEM_MOVE_PREPARED': ['Chuẩn bị chuyển hệ thống', 'System move prepared', 'Chữ đậm ở dòng nhật ký', 'Hành động SYSTEM_MOVE_PREPARED (5L)'],
  'ad.act.SYSTEM_IMPORTED': ['Chép dữ liệu từ hệ thống cũ', 'Imported from old system', 'Chữ đậm ở dòng nhật ký', 'Hành động SYSTEM_IMPORTED (5L)'],
  'ad.act.TRIGGERS_STOPPED': ['Tắt hết trigger', 'Triggers stopped', 'Chữ đậm ở dòng nhật ký', 'Hành động TRIGGERS_STOPPED (5L)'],
  'ad.act.PACKAGE_ADDED': ['Thêm gói', 'Package added', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_ADDED (menu Thêm gói, 5L)'],
  'ad.act.PACKAGE_REMOVED': ['Xoá dòng gói', 'Package row removed', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_REMOVED (5L: bỏ gói LEGACY)'],
  'ad.act.PACKAGE_': ['Gói chuyển sang {x}', 'Package became {x}', 'Chữ đậm ở dòng nhật ký. {x}: trạng thái gói mới', 'Hành động PACKAGE_ACTIVE, PACKAGE_EXPIRED...'],
  'ad.act.NOTIF_READ': ['Đánh dấu thông báo đã đọc', 'Notifications marked read', 'Chữ đậm ở dòng nhật ký', 'Hành động NOTIF_READ'],
  'ad.act.MAIL_FAILED': ['Email gửi lỗi', 'Email failed', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_FAILED'],
  'ad.act.MAIL_FALLBACK': ['GmailApp thiếu quyền, gửi bằng MailApp', 'GmailApp lacked permission, sent with MailApp', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_FALLBACK (5Q)'],
  'ad.act.MAIL_SKIPPED_LOW_QUOTA': ['Bỏ email vì gần hết hạn mức', 'Email skipped, low quota', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_SKIPPED_LOW_QUOTA'],
  'ad.act.MAIL_TEMPLATE_OFF': ['Mẫu email đang tắt', 'Email template off', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_TEMPLATE_OFF'],
  'ad.act.MAIL_TEST': ['Gửi email kiểm tra', 'Test email sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_TEST (menu Kiểm tra gửi email)'],
  'ad.act.MAIL_PREVIEW': ['Gửi thử mẫu email', 'Email template preview', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_PREVIEW'],
  'ad.act.MARKETING_SENT': ['Gửi email marketing', 'Marketing email sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MARKETING_SENT'],
  'ad.act.MARKETING_TEST': ['Gửi thử email marketing', 'Marketing test sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MARKETING_TEST'],
  'ad.act.CALENDAR_QUEUE': ['Hàng đợi Calendar chạy', 'Calendar queue ran', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_QUEUE'],
  'ad.act.CALENDAR_CREATE_FAILED': ['Tạo sự kiện Calendar lỗi', 'Calendar create failed', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_CREATE_FAILED'],
  'ad.act.CALENDAR_PATCH_FAILED': ['Sửa sự kiện Calendar lỗi', 'Calendar update failed', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_PATCH_FAILED'],
  'ad.act.CALENDAR_REMOVE_FAILED': ['Gỡ sự kiện Calendar lỗi', 'Calendar remove failed', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_REMOVE_FAILED'],
  'ad.act.CALENDAR_ADMIN_GUEST_FAILED': ['Thêm admin vào Meet lỗi', 'Adding admin to Meet failed', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_ADMIN_GUEST_FAILED'],
  'ad.act.EVENTS_DETACHED': ['Gỡ sự kiện (chuyển tài khoản)', 'Events detached (account move)', 'Chữ đậm ở dòng nhật ký', 'Hành động EVENTS_DETACHED'],
  'ad.act.EVENTS_RECREATED': ['Tạo lại sự kiện (chuyển tài khoản)', 'Events recreated (account move)', 'Chữ đậm ở dòng nhật ký', 'Hành động EVENTS_RECREATED'],
  'ad.act.SHEET_CHANGE': ['Đổi cấu trúc trong Sheets', 'Sheet structure changed', 'Chữ đậm ở dòng nhật ký', 'Hành động SHEET_CHANGE (xoá, chèn dòng, cột; thêm, xoá, đổi tên tab)'],
  'ad.act.ENV_PRODUCTION': ['Chuyển sang PRODUCTION', 'Switched to PRODUCTION', 'Chữ đậm ở dòng nhật ký', 'Hành động ENV_PRODUCTION (hàm switchToProduction)'],
  'ad.act.SIM_NOW': ['Giả lập thời gian', 'Simulated time', 'Chữ đậm ở dòng nhật ký', 'Hành động SIM_NOW (chỉ STAGING; chi tiết là giờ giả hoặc OFF)'],
  'ad.act.LOADTEST_OFF': ['Thử tải: tắt cổng', 'Load test gate off', 'Chữ đậm ở dòng nhật ký', 'Hành động LOADTEST_OFF (chỉ STAGING)'],
  'ad.act.SHEET_EDIT': ['Sửa tay trong Sheets', 'Edited in Sheets', 'Chữ đậm ở dòng nhật ký', 'Hành động SHEET_EDIT (admin gõ, chọn, dán trong file Sheets)'],
  'ad.act.SETUP_RUN': ['Chạy menu 1 (cài đặt, cập nhật)', 'Setup menu run', 'Chữ đậm ở dòng nhật ký', 'Hành động SETUP_RUN'],
  'ad.act.TRIGGERS_CREATED': ['Tạo lại trigger', 'Triggers recreated', 'Chữ đậm ở dòng nhật ký', 'Hành động TRIGGERS_CREATED'],
  'ad.act.CONTENT_REFRESHED': ['Cập nhật chữ web và email', 'Web and email text refreshed', 'Chữ đậm ở dòng nhật ký', 'Hành động CONTENT_REFRESHED'],
  'ad.act.REPORT_REFRESHED': ['Làm mới báo cáo tháng', 'Monthly report refreshed', 'Chữ đậm ở dòng nhật ký', 'Hành động REPORT_REFRESHED'],
  'ad.act.BACKUP_DONE': ['Sao lưu file DB', 'DB backup done', 'Chữ đậm ở dòng nhật ký', 'Hành động BACKUP_DONE'],
  'ad.act.RELEASE': ['Cập nhật phiên bản code', 'Code version updated', 'Chữ đậm ở dòng nhật ký', 'Hành động RELEASE'],
  'ad.act.RELEASE_BACKUP': ['Sao lưu trước khi cập nhật', 'Backup before update', 'Chữ đậm ở dòng nhật ký', 'Hành động RELEASE_BACKUP'],
  'ad.act.MAINTENANCE_': ['Bảo trì: {x}', 'Maintenance: {x}', 'Chữ đậm ở dòng nhật ký. {x}: OFF, READONLY, CLOSED', 'Hành động MAINTENANCE_...'],
  'ad.act.ARCHIVED': ['Lưu trữ dòng cũ', 'Old rows archived', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVED'],
  'ad.act.ARCHIVE_RECOVER': ['Hoàn tất lô lưu trữ dở', 'Archive batch recovered', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVE_RECOVER'],
  'ad.act.ARCHIVE_FILE_CREATED': ['Tạo file lưu trữ năm', 'Archive file created', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVE_FILE_CREATED'],
  'ad.act.ARCHIVE_FOLDER_CREATED': ['Tạo thư mục lưu trữ', 'Archive folder created', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVE_FOLDER_CREATED'],
  'ad.act.TEMPLATE_DEDUPE': ['Gộp dòng trùng key (EMAIL_TEMPLATES, CONTENT)', 'Merged duplicate key rows (EMAIL_TEMPLATES, CONTENT)', 'Chữ đậm ở dòng nhật ký; chi tiết JSON: key, hàng, ô lấy hoặc bỏ', 'Hành động TEMPLATE_DEDUPE (menu 1 gộp dòng trùng key)'],
  'ad.act.BANK_QR_REFRESH': ['Làm mới ảnh QR chuyển khoản', 'Refreshed the bank transfer QR image', 'Chữ đậm ở dòng nhật ký; chi tiết JSON: result (OK, EMPTY hoặc mã lỗi của ảnh)', 'Hành động BANK_QR_REFRESH (menu Email: làm mới ảnh QR chuyển khoản)'],
  'ad.act.TEMPLATE_DEDUPE_TEXT': ['Lưu chữ admin bị bỏ khi gộp dòng trùng key', 'Saved admin text dropped by a duplicate key merge', 'Dòng nhật ký; chi tiết JSON: run (mã lượt gộp, trùng với dòng TEMPLATE_DEDUPE), ô (col), hàng bị bỏ (row), part/parts (chữ dài chia nhiều dòng, nối các dòng CÙNG run, entity, entity_id, col, row theo part), text là CHỮ ĐẦY ĐỦ', 'Hành động TEMPLATE_DEDUPE_TEXT (menu 1 gộp dòng trùng key mà hai bản admin sửa khác nhau)'],
  'ad.act.PURGE_RECOVERED': ['Dọn lần bỏ dòng dở', 'Row removal recovered', 'Chữ đậm ở dòng nhật ký', 'Hành động PURGE_RECOVERED'],
  'ad.act.DATA_RESET_STARTED': ['Bắt đầu xoá dữ liệu test', 'Test data reset started', 'Chữ đậm ở dòng nhật ký', 'Hành động DATA_RESET_STARTED'],
  'ad.act.DATA_RESET': ['Xoá dữ liệu test', 'Test data reset', 'Chữ đậm ở dòng nhật ký', 'Hành động DATA_RESET'],
  'ad.act.MIGRATED_FROM_V6': ['Chuyển dữ liệu từ v6', 'Migrated from v6', 'Chữ đậm ở dòng nhật ký', 'Hành động MIGRATED_FROM_V6'],
  'ad.act.SPEED_TEST': ['Đo tốc độ', 'Speed test', 'Chữ đậm ở dòng nhật ký', 'Hành động SPEED_TEST'],
  'ad.act.JOB_SLOW': ['Job chạy chậm', 'Slow job', 'Chữ đậm ở dòng nhật ký', 'Hành động JOB_SLOW (job chạy quá 20 giây)'],
  'ad.act.LOADTEST_SEED': ['Thử tải: tạo dữ liệu giả', 'Load test data created', 'Chữ đậm ở dòng nhật ký', 'Hành động LOADTEST_SEED (chỉ STAGING)'],
  'ad.act.LOADTEST_ON': ['Thử tải: bật cổng', 'Load test gate on', 'Chữ đậm ở dòng nhật ký', 'Hành động LOADTEST_ON (chỉ STAGING)'],
  'un.BOOKED': ['Đã đặt {count} buổi, buổi đầu {date} {slot} với {name}.', '{count} lesson(s) booked, the first on {date} {slot} with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện BOOKED'],
  'un.STUDENT_CANCELLED': ['Học viên đã huỷ buổi {date} {slot} ({name}).', 'The student cancelled the lesson on {date} {slot} ({name}).', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_CANCELLED'],
  'un.ADMIN_CANCELLED': ['Buổi {date} {slot} với {name} đã bị admin huỷ.', 'The lesson on {date} {slot} with {name} was cancelled by the admin.', 'Mục Thông báo của học viên, tutor', 'Sự kiện ADMIN_CANCELLED'],
  'un.TUTOR_CANCELLED': ['Buổi {date} {slot} với {name} đã bị huỷ vì tutor không dạy được.', 'The lesson on {date} {slot} with {name} was cancelled because the tutor cannot teach.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCELLED'],
  'un.REASSIGNED': ['Buổi {date} {slot} đã đổi tutor, nay là buổi với {name}.', 'The tutor of the lesson on {date} {slot} changed. It is now with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện REASSIGNED'],
  'un.RESULT_COMPLETED': ['Buổi {date} {slot} với {name}: Hoàn thành.', 'Lesson on {date} {slot} with {name}: completed.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_COMPLETED'],
  'un.RESULT_STUDENT_ABSENT': ['Buổi {date} {slot} với {name}: vắng học viên hoặc lỗi kỹ thuật học viên.', 'Lesson on {date} {slot} with {name}: student absent or student technical issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_STUDENT_ABSENT'],
  'un.RESULT_TUTOR_ABSENT': ['Buổi {date} {slot} với {name}: vắng tutor hoặc lỗi kỹ thuật tutor.', 'Lesson on {date} {slot} with {name}: tutor absent or tutor technical issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_TUTOR_ABSENT'],
  'un.RESULT_TECH_ISSUE': ['Buổi {date} {slot} với {name}: có vấn đề kỹ thuật.', 'Lesson on {date} {slot} with {name}: technical issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_TECH_ISSUE'],
  'un.TUTOR_ABSENT': ['Buổi {date} {slot} với {name}: vắng tutor hoặc lỗi kỹ thuật tutor.', 'Lesson on {date} {slot} with {name}: tutor absent or tutor technical issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_ABSENT'],
  'un.ADMIN_RESULT': ['Admin đã ghi kết quả buổi {date} {slot} với {name}. Xem ở lịch sử.', 'The admin set the result of the lesson on {date} {slot} with {name}. See your history.', 'Mục Thông báo của học viên, tutor', 'Sự kiện ADMIN_RESULT'],
  'un.TECH_FAULT_SET': ['Admin đã cập nhật buổi có vấn đề kỹ thuật {date} {slot} với {name}.', 'The admin updated the technical issue lesson on {date} {slot} with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TECH_FAULT_SET'],
  'un.DISPUTED': ['Buổi {date} {slot} với {name} đang được xem xét.', 'The lesson on {date} {slot} with {name} is under review.', 'Mục Thông báo của học viên, tutor', 'Sự kiện DISPUTED'],
  'un.STUDENT_REPORT': ['Đã ghi báo cáo của học viên cho buổi {date} {slot} với {name}.', 'The student report for the lesson on {date} {slot} with {name} was recorded.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_REPORT'],
  'un.STUDENT_APPEAL': ['Đã ghi kháng cáo của học viên cho buổi {date} {slot} với {name}.', 'The student appeal for the lesson on {date} {slot} with {name} was recorded.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_APPEAL'],
  'un.DISPUTE_OPENED': ['Buổi {date} {slot} với {name} đã được chuyển cho admin xem xét.', 'The lesson on {date} {slot} with {name} was sent to the admin for review.', 'Mục Thông báo của học viên, tutor', 'Sự kiện DISPUTE_OPENED'],
  'un.DISPUTE_CLOSED': ['Admin đã xem xét xong buổi {date} {slot} với {name}. Xem kết quả ở lịch sử.', 'The admin finished reviewing the lesson on {date} {slot} with {name}. See the result in your history.', 'Mục Thông báo của học viên, tutor', 'Sự kiện DISPUTE_CLOSED'],
  'un.RESULT_OVERDUE': ['Cần xác nhận kết quả buổi {date} {slot} với {name}.', 'Please confirm the result of the lesson on {date} {slot} with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_OVERDUE'],
  'un.RESULT_AUTO_DONE': ['Buổi {date} {slot} với {name}: Không tính lương vì không cập nhật kết quả buổi học.', 'Lesson on {date} {slot} with {name}: not paid because the lesson result was not updated.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_AUTO_DONE'],
  'un.REG_APPROVED': ['Đăng ký đã được duyệt: {package}.', 'Your registration for {package} was approved.', 'Mục Thông báo của học viên, tutor', 'Sự kiện REG_APPROVED'],
  'un.PACKAGE_STATUS': ['Cập nhật gói học: {package}.', 'Your package {package} was updated.', 'Mục Thông báo của học viên, tutor', 'Sự kiện PACKAGE_STATUS'],
  'un.COMP_EXTENDED': ['{package}: được cộng thêm ngày bù.', 'Days were added to your package {package}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện COMP_EXTENDED'],
  'un.COMP_RETRACTED': ['{package}: ngày bù đã được điều chỉnh.', 'The added days of your package {package} were adjusted.', 'Mục Thông báo của học viên, tutor', 'Sự kiện COMP_RETRACTED'],
  'un.STUDENT_SUSPENSION': ['Trạng thái tạm khoá tài khoản vừa thay đổi.', 'Your account suspension status changed.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_SUSPENSION'],
  'un.TUTOR_CANCEL_REQUEST': ['Đã gửi yêu cầu huỷ giờ {date} {slot}, chờ admin duyệt.', 'Your request to cancel {date} {slot} was sent and awaits the admin.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCEL_REQUEST'],
  'un.TUTOR_CANCEL_DECIDED': ['Admin đã quyết định yêu cầu huỷ giờ {date} {slot}.', 'The admin decided on your cancel request for {date} {slot}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCEL_DECIDED'],
  'un.TUTOR_CANCEL_AUTO_REJECTED': ['Yêu cầu huỷ giờ {date} {slot} chưa được duyệt kịp nên bị từ chối: bạn vẫn dạy.', 'Your cancel request for {date} {slot} was not approved in time, so it was rejected: you still teach.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCEL_AUTO_REJECTED'],
  'un.SLOTS_ADMIN': ['Admin đã mở hoặc đóng giờ dạy của bạn. Xem lại lịch.', 'The admin opened or closed some of your teaching hours. Please check your schedule.', 'Mục Thông báo của học viên, tutor', 'Sự kiện SLOTS_ADMIN'],
  'ad.act.USERS_DELETED': ['Admin xoá users', 'Users deleted by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động USERS_DELETED'],
  'ad.act.MONTH_EXPORTED': ['Xuất dữ liệu thô tháng', 'Monthly raw data exported', 'Chữ đậm ở dòng nhật ký', 'Hành động MONTH_EXPORTED'],
};

// ── Câu báo lỗi từ máy chủ: r.MÃ, cột vi và en. Tiếng Việt lấy từ REASON_TEXT_VI (Config.gs) trừ khi có REASON_VI_OVERRIDE_. ──
var REASON_TEXT_EN_ = {
  DISABLED: 'Booking is paused right now. Please message admin on Zalo.',
  NOT_ACTIVE: 'Your account is not active yet.',
  SUSPENDED: 'Your account is suspended. Please contact admin.',
  DEADLINE: 'The deadline for this time has passed.',
  INVALID_SLOT: 'This time slot is not valid.',
  ONE_PER_DAY: 'Only 1 lesson per day can be booked.',
  NO_PACKAGE: 'No active package.',
  EXPIRED: 'The package has expired.',
  OUT_OF_RANGE: 'This date is outside the package period.',
  NO_SESSIONS: 'No lessons left in the package.',
  NO_TUTOR: 'No tutor is available for this slot.',
  CANCEL_DEADLINE: 'The cancellation deadline has passed.',
  FORBIDDEN: 'You do not have permission for this action.',
  NOT_FOUND: 'Not found.',
  INVALID_PHONE: 'Phone number is not valid.',
  TRIAL_USED: 'Trial can be used once per email.',
  PACKAGE_CONTACT: 'This package is arranged with admin on Zalo, not on the website.',
  PACKAGE_BROKEN: 'This package is being updated and cannot be booked right now. Message admin on Zalo or pick another package.',
  PACKAGE_PRICE_BAD: 'The price in the PACKAGES tab (column price_vnd) is not a valid amount: fix that cell, then approve again.',
  MISSING_SCREENSHOT: 'Please upload the payment screenshot.',
  MISSING_CONSENT: 'Please accept the data policy.',
  INVALID_INPUT: 'Some information is not valid. Please check again.',
  TOO_EARLY: 'This lesson has not started yet.',
  RATE_LIMITED: 'Too many requests. Please try again in {minutes} minutes.',
  REG_RATE_LIMITED: 'Too many registrations right now. Please try again in a few minutes.',
  SLOT_BLOCKED: 'This slot is locked after an approved cancellation. Only admin can reopen it.',
  BUSY: 'The system is busy. Please try again in a few seconds.',
  IN_PROGRESS: 'Your previous action is still being processed. Please wait a few seconds.',
  TOO_FAR: 'You can only plan a few weeks ahead.',
  LINK_INVALID: 'This login link is not valid. Please request a new login link.',
  LINK_USED: 'This login link has been used. Please request a new login link.',
  LINK_EXPIRED: 'This login link has expired. Please request a new login link.',
  SESSION_INVALID: 'Your session has expired. Please log in again.',
  SERVER_ERROR: 'Something went wrong and admin has been notified. Please try again in a few minutes or message admin on Zalo.',
  MAINT_READONLY: 'The system is under maintenance{until}. You can still view your schedule; changes are paused.',
  MAINT_CLOSED: 'The system is under maintenance{until}. Please come back later or message admin on Zalo.',
  GLOGIN_INVALID: 'Google sign in could not be verified. Open the Google sign in button again.',
  GLOGIN_EXPIRED: 'Google sign in took too long (over 2 minutes). Open the Google sign in button again.',
  GLOGIN_USED: 'This Google sign in was already used. Open the Google sign in button again.',
  GLOGIN_DENIED: 'Google account {email} has no access. Use the account registered with thaiput, or sign in with an email link.',
  SLOT_STARTED: 'The lesson has already started, the tutor can no longer be changed. Use "Tutor absent" if the tutor did not teach.',
  LINK_COOLDOWN: 'If the email is registered, a link was sent at {sent}. Check your Spam folder too. You can request a new link after {next}.',
  TUTOR_WEEK_LOCKED: 'This week is locked: you can no longer add slots, only admin can.',
  CANCEL_UNDECIDED: 'Your cancel request for this slot is still waiting for admin. Confirm the result after admin decides.',
  SLOT_HAS_STUDENT: 'A student is booked in this slot, so it cannot be closed here. Use Change tutor or Cancel lesson.',
  SLOT_CANCEL_PENDING: 'The tutor has a pending cancel request for this slot. Approve or reject that request first.',
  TUTOR_INACTIVE: 'This tutor account is not active.',
  NEED_CONFIRM: 'Please confirm once more: choose this only if you have clear evidence.',
  RESULT_CLOSED: 'The time to set the result of this lesson has passed.',
  REPORT_CLOSED: 'The time to report this lesson has passed.'
};
var REASON_VI_OVERRIDE_ = {
  GLOGIN_INVALID: 'Không xác minh được đăng nhập Google. Bấm lại nút đăng nhập Google.',
  GLOGIN_EXPIRED: 'Đăng nhập Google quá 2 phút. Bấm lại nút đăng nhập Google.',
  GLOGIN_USED: 'Lần đăng nhập Google này đã được dùng. Bấm lại nút đăng nhập Google.',
  GLOGIN_DENIED: 'Tài khoản Google {email} chưa được cấp quyền. Dùng đúng tài khoản đã đăng ký với thaiput, hoặc đăng nhập bằng link email.',
  RATE_LIMITED: 'Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau {minutes} phút.',
  REG_RATE_LIMITED: 'Hệ thống đang nhận quá nhiều đăng ký. Vui lòng thử lại sau ít phút hoặc nhắn Zalo admin.'
};
/** Câu báo lỗi xuất hiện khi nào (cột shown_when của dòng r.MÃ). */
var REASON_WHEN_ = {
  DISABLED: 'CONFIG BOOKING_ENABLED = FALSE, có người bấm Đặt', NOT_ACTIVE: 'Tài khoản chưa ACTIVE đăng nhập hoặc đặt', SUSPENDED: 'Tài khoản SUSPENDED bấm Đặt',
  DEADLINE: 'Đặt giờ đã quá hạn đặt', INVALID_SLOT: 'Giờ không có trong danh sách slot', ONE_PER_DAY: 'Gói theo ngày, đặt buổi thứ hai trong cùng ngày',
  NO_PACKAGE: 'Đặt khi chưa có gói', EXPIRED: 'Đặt khi gói đã hết hạn', OUT_OF_RANGE: 'Đặt ngày nằm ngoài thời hạn gói', NO_SESSIONS: 'Gói theo buổi đã dùng hết',
  NO_TUTOR: 'Không còn tutor rảnh giờ đó (người khác vừa đặt mất)', CANCEL_DEADLINE: 'Huỷ sau hạn huỷ', FORBIDDEN: 'Thao tác không đúng quyền (hiếm)', NOT_FOUND: 'Buổi, gói hoặc người không còn',
  INVALID_PHONE: 'Số điện thoại sai dạng', TRIAL_USED: 'Email đã dùng Trial đăng ký Trial lần nữa', PACKAGE_CONTACT: 'Gửi đăng ký gói có giá 0 (gói chỉ đăng ký qua Zalo, 5K)', PACKAGE_BROKEN: 'Gửi đăng ký gói có mã trùng hoặc dòng gói sai trong PACKAGES (5L)', PACKAGE_PRICE_BAD: 'Admin duyệt đăng ký khi giá gói ghi sai dạng (8.1.12)', MISSING_SCREENSHOT: 'Gửi đăng ký thiếu ảnh', MISSING_CONSENT: 'Gửi đăng ký chưa tick đồng ý',
  INVALID_INPUT: 'Dữ liệu gửi lên sai dạng', TOO_EARLY: 'Tutor xác nhận buổi chưa diễn ra', RATE_LIMITED: 'Yêu cầu link đăng nhập quá nhiều lần. {minutes}: số phút chờ',
  REG_RATE_LIMITED: 'Quá nhiều đăng ký trong thời gian ngắn', SLOT_BLOCKED: 'Tutor chạm giờ đã bị khoá sau khi duyệt huỷ', BUSY: 'Hệ thống bận quá 30 giây (đông người)',
  IN_PROGRESS: 'Thao tác trước cùng nút còn đang chạy', TOO_FAR: 'Mở giờ hoặc đặt quá xa (quá số tuần cho phép)', LINK_INVALID: 'Mở link đăng nhập sai', LINK_USED: 'Mở lại link đăng nhập dùng 1 lần',
  LINK_EXPIRED: 'Mở link đăng nhập quá 15 phút', SESSION_INVALID: 'Phiên đăng nhập hết hạn hoặc bị cho thoát', SERVER_ERROR: 'Lỗi bất ngờ trong code (admin nhận email lỗi)',
  MAINT_READONLY: 'Bảo trì chỉ xem, có người bấm đặt, huỷ, lưu', MAINT_CLOSED: 'Bảo trì đóng cổng', GLOGIN_INVALID: 'Đăng nhập Google: chữ ký sai', GLOGIN_EXPIRED: 'Đăng nhập Google quá 2 phút',
  GLOGIN_USED: 'Đăng nhập Google dùng lại lần hai', GLOGIN_DENIED: 'Tài khoản Google không phải admin. {email}: tài khoản đã dùng',
  SLOT_STARTED: 'Admin đổi tutor cho buổi đã qua giờ bắt đầu',
  LINK_COOLDOWN: 'Xin link lần hai trong LOGIN_LINK_COOLDOWN_MINUTES phút (email có hay không có tài khoản đều thấy câu này). {sent}, {next}: giờ',
  TUTOR_WEEK_LOCKED: 'Tutor thêm giờ của tuần đã qua hạn chốt TUTOR_DEADLINE_AT', CANCEL_UNDECIDED: 'Tutor chọn kết quả khi yêu cầu huỷ giờ đó còn chờ duyệt',
  SLOT_HAS_STUDENT: 'Admin đóng giờ đang có học viên', SLOT_CANCEL_PENDING: 'Admin mở hoặc đóng giờ đang có yêu cầu huỷ chờ duyệt', TUTOR_INACTIVE: 'Admin mở, đóng giờ của tutor đã DISABLED',
  NEED_CONFIRM: 'Tutor chọn lỗi phía học viên, hoặc học viên báo, mà chưa xác nhận lần hai', RESULT_CLOSED: 'Tutor chọn kết quả sau hạn', REPORT_CLOSED: 'Học viên báo sau hạn STUDENT_REPORT_HOURS'
};

/**
 * Toàn bộ chữ mặc định: key → { vi, en, page, position, shown_when }. Chữ giao diện cộng câu báo lỗi máy chủ
 * (tính lúc gọi, không phụ thuộc thứ tự nạp file).
 */
function contentDefaults_() {
  var out = {};
  Object.keys(DEFAULT_CONTENT_).forEach(function (k) {
    var d = DEFAULT_CONTENT_[k];
    out[k] = { vi: d[0], en: d[1], page: contentPage_(k), position: d[2] || '', shown_when: d[3] || '' };
  });
  Object.keys(REASON_TEXT_EN_).forEach(function (code) {
    out['r.' + code] = { vi: REASON_VI_OVERRIDE_[code] || REASON_TEXT_VI[code] || REASON_TEXT_EN_[code], en: REASON_TEXT_EN_[code], page: CONTENT_PAGES_.r,
      position: 'Hộp báo đỏ hoặc thông báo nhỏ (mã ' + code + ')', shown_when: REASON_WHEN_[code] || '' };
  });
  return out;
}
function normLang_(lang) { return lang === 'en' ? 'en' : 'vi'; }

/** Câu báo lỗi theo mã. lang: 'vi', 'en', 'both' (cả hai, cách nhau " / "). */
function reasonText_(code, lang, vars) {
  if (!code) return '';
  var p = reasonPair_(code, vars);
  return lang === 'en' ? p.en : lang === 'both' ? (p.vi === p.en ? p.vi : p.vi + ' / ' + p.en) : p.vi;
}
/** Câu báo lỗi cả hai thứ tiếng { vi, en }, để trình duyệt hiện theo ngôn ngữ người dùng chọn (chunk 5H). */
function reasonPair_(code, vars) {
  var m = contentMap_(), e = m['r.' + code], sub = function (s) { return String(s || '').replace(/\{(\w+)\}/g, function (x, k) { return vars && vars[k] !== undefined ? String(vars[k]) : x; }); };
  return { vi: sub(e ? e[0] : (REASON_TEXT_VI[code] || code)), en: sub(e ? e[1] : (REASON_TEXT_EN_[code] || code)) };
}

/**
 * Bản đồ chữ trên web đang dùng: key → [vi, en]. CONTENT ghi đè mặc định. Có bộ nhớ đệm để không đọc Sheets mỗi lần mở trang.
 * Ô trống: dùng chữ gốc; ô "-": cố ý để trống. Cột en trống mà chữ gốc tiếng Anh cũng trống: dùng tiếng Việt.
 */
var CONTENT_MEMO_ = null;   // trong một lần chạy chỉ đọc bộ đệm một lần (một trang có thể cần hàng trăm nhãn)
function contentMap_() {
  if (CONTENT_MEMO_) return CONTENT_MEMO_;
  CONTENT_MEMO_ = contentMapLoad_();
  return CONTENT_MEMO_;
}
function contentMapLoad_() {
  var cache = null;
  // Hai khoá bộ đệm (một cho mỗi thứ tiếng): mỗi giá trị bộ đệm Google tối đa 100KB.
  try {
    cache = CacheService.getScriptCache();
    var hit = cache.getAll([CONTENT_CACHE_KEY_ + '_vi', CONTENT_CACHE_KEY_ + '_en']);
    if (hit && hit[CONTENT_CACHE_KEY_ + '_vi'] && hit[CONTENT_CACHE_KEY_ + '_en']) {
      var vi = JSON.parse(hit[CONTENT_CACHE_KEY_ + '_vi']), en = JSON.parse(hit[CONTENT_CACHE_KEY_ + '_en']), m = {};
      Object.keys(vi).forEach(function (k) { m[k] = [vi[k], en[k] !== undefined ? en[k] : vi[k]]; });
      return m;
    }
  } catch (e) { cache = null; }
  var out = {}, defs = contentDefaults_();
  Object.keys(defs).forEach(function (k) { out[k] = [defs[k].vi, defs[k].en || defs[k].vi]; });
  var cell = function (v) { return v === undefined || v === null ? '' : String(v); };
  try {
    table_('CONTENT').all().forEach(function (r) {
      var k = String(r.key || '').trim(); if (!k) return;
      var cur = out[k] || ['', ''];
      var vi = cell(r.vi), en = cell(r.en);
      if (vi !== '') cur[0] = vi.trim() === '-' ? '' : vi;
      if (en !== '') cur[1] = en.trim() === '-' ? '' : en;
      else if (!out[k]) cur[1] = cur[0];   // key admin tự thêm, chỉ có tiếng Việt
      out[k] = cur;
    });
  } catch (e) { }
  try {
    if (cache) {
      var pv = {}, pe = {};
      Object.keys(out).forEach(function (k) { pv[k] = out[k][0]; pe[k] = out[k][1]; });
      var put = {}; put[CONTENT_CACHE_KEY_ + '_vi'] = JSON.stringify(pv); put[CONTENT_CACHE_KEY_ + '_en'] = JSON.stringify(pe);
      cache.putAll(put, CONTENT_CACHE_SECONDS_);
    }
  } catch (e) { }
  return out;
}
function clearContentCache_() {
  TEMPLATE_CACHE_ = null; CONTENT_MEMO_ = null; USER_LANG_MEMO_ = null;
  try { CacheService.getScriptCache().removeAll([CONTENT_CACHE_KEY_ + '_vi', CONTENT_CACHE_KEY_ + '_en']); } catch (e) { }
}
/** Một chữ của web ở server (ví dụ câu trong email), có thay {bien}. lang mặc định tiếng Việt. */
function contentText_(key, vars, lang) {
  var m = contentMap_(), i = normLang_(lang) === 'en' ? 1 : 0, e = m[key], d = contentDefaults_()[key];
  var s = e ? String(e[i]) : String(d ? d[normLang_(lang)] : key);   // '' (ô ghi -) là cố ý để trống
  return s.replace(/\{(\w+)\}/g, function (x, k) { return vars && vars[k] !== undefined ? String(vars[k]) : x; });
}

/** Nhãn trạng thái một buổi cho học viên và admin. Buổi đã diễn ra mà tutor chưa xác nhận: "Chờ tutor xác nhận". */
function bookingAwaiting_(b, now) { return b.status === BOOKING_STATUS.CONFIRMED && !(now < slotEnd_(b.date, b.slot)); }
function bookingStatusText_(b, now, lang) {
  if (bookingAwaiting_(b, now)) return contentText_('st.awaiting', null, lang);
  var m = contentMap_(), e = m['st.' + b.status];
  return e ? e[normLang_(lang) === 'en' ? 1 : 0] : (BOOKING_STATUS_VI[b.status] || b.status);
}

// ── Chuyển tab CONTENT bản cũ (cột value, default_value; trước 8.0.9) sang bản song ngữ ──
var CONTENT_OLD_KEY_MAP_ = { 'a.zalo_vi': ['a.zalo', 'vi'], 'a.zalo_en': ['a.zalo', 'en'] };
/**
 * Bước 1 (gọi trước khi tạo tab theo SCHEMA): tab CONTENT còn cột value thì đổi tên thành CONTENT_CU_808 (ẩn, không xoá).
 * Bước 1 của menu Cài đặt sau đó tạo tab CONTENT mới đúng cột. Tên tab cũ được ghi vào Script Properties TRƯỚC khi đổi tên
 * (MIG_CONTENT_809), để bước chép chạy lại được nếu lượt menu 1 bị cắt giữa chừng (soát 5H S1). Trả tên tab cũ hoặc null.
 */
var CONTENT_MIG_PROP_ = 'MIG_CONTENT_809';
/** Khoá theo từng file dữ liệu (một dự án có thể từng chạy STAGING rồi chuyển PRODUCTION, soát 5H B2). */
function contentMigKey_(ss) { return CONTENT_MIG_PROP_ + '_' + ss.getId(); }
function contentHeader_(sh) { return sh && sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); }) : []; }
function contentDetachOld_(ss) {
  var sh = ss.getSheetByName('CONTENT');
  if (!sh) return null;
  var header = contentHeader_(sh);
  if (header.indexOf('value') === -1 || header.indexOf('vi') !== -1) return null;
  var name = 'CONTENT_CU_808', i = 2;
  while (ss.getSheetByName(name)) name = 'CONTENT_CU_808_' + (i++);
  props_().setProperty(contentMigKey_(ss), 'PENDING:' + name);
  sh.setName(name);
  try { sh.hideSheet(); } catch (e) { }
  clearDbCache_();
  return name;
}
/** Dòng của tab cũ (đọc thẳng từ tab, mỗi lần chạy). */
function contentOldRows_(sh) {
  var header = contentHeader_(sh), rows = [], n = sh.getLastRow();
  if (n > 1 && header.length) sh.getRange(2, 1, n - 1, header.length).getValues().forEach(function (line) {
    var o = {}; header.forEach(function (h, i) { o[h] = line[i]; }); if (String(o.key || '').trim()) rows.push(o);
  });
  return rows;
}
/**
 * Bước 2: còn việc chép dở (MIG_CONTENT_809 = PENDING:<tên tab>) thì chép, xong mới đánh dấu DONE. Lượt trước bị cắt sau khi
 * đổi tên tab thì lượt này vẫn chép. Trả { moved, keys, skipped, sheet } hoặc null nếu không có việc.
 */
function contentCarryPending_(ss) {
  var v = String(props_().getProperty(contentMigKey_(ss)) || '');
  if (v.indexOf('PENDING:') !== 0) return null;
  var name = v.substring(8), sh = ss.getSheetByName(name);
  if (!sh) { props_().setProperty(contentMigKey_(ss), 'DONE'); return { moved: 0, keys: [], skipped: [], sheet: name, missing: true }; }
  var rows = contentOldRows_(sh);
  var r = withLock_(function () { return contentCarryOld_({ rows: rows }); });
  props_().setProperty(contentMigKey_(ss), 'DONE');
  r.sheet = name;
  return r;
}
/**
 * Bước 2 (sau khi seedContent_ tạo đủ dòng mặc định): chép chữ admin đã sửa ở tab cũ sang cột vi hoặc en tương ứng.
 * Chữ đã sửa = value khác default_value. Key cũ: t.* là tiếng Anh; a.x_en vào cột en của a.x; re.MÃ vào cột en của r.MÃ.
 */
function contentCarryOld_(old) {
  var t = table_('CONTENT'), moved = 0, skipped = [], keys = [], kept = [];
  old.rows.forEach(function (o) {
    var key = String(o.key).trim(), v = o.value === undefined || o.value === null ? '' : String(o.value), dv = o.default_value === undefined || o.default_value === null ? '' : String(o.default_value);
    if (v === '' || v === dv) return;
    var target = key, lang = 'vi', mm;
    if (CONTENT_OLD_KEY_MAP_[key]) { target = CONTENT_OLD_KEY_MAP_[key][0]; lang = CONTENT_OLD_KEY_MAP_[key][1]; }
    else if ((mm = key.match(/^(a\..+)_en$/))) { target = mm[1]; lang = 'en'; }
    else if ((mm = key.match(/^re\.(.+)$/))) { target = 'r.' + mm[1]; lang = 'en'; }
    else if (/^t\./.test(key)) lang = 'en';
    var row = t.byId(target);
    if (!row) { skipped.push(key); return; }
    // Ô đích đã khác chữ gốc (admin đã sửa ngay trong tab mới, ví dụ sau một lượt menu 1 bị ngắt): giữ, không đè (soát 5H B3).
    var curV = String(row[lang] === undefined || row[lang] === null ? '' : row[lang]), defV = String(row['default_' + lang] || '');
    if (curV !== '' && curV !== defV) { kept.push(target + ' (' + lang + ')'); return; }
    // Ghi chú để admin xem lại: chữ có thể là chữ gốc cũ của bản trước chứ không phải chữ admin tự sửa (soát 5H S6).
    var patch = {}; patch[lang] = v; patch.note = String(row.note || '') ? row.note : 'Chép từ bản 8.0.8 (' + lang + '), xem lại';
    t.update(row, patch); moved++; keys.push(target + ' (' + lang + ')');
  });
  return { moved: moved, skipped: skipped, keys: keys, kept: kept };
}

// ── Ngôn ngữ của từng người dùng (chunk 5H): cột USERS.lang, 'vi' hoặc 'en'; trống = chưa chọn ──
var USER_LANG_MEMO_ = null;
function userLang_(u) { var l = String((u && u.lang) || '').trim().toLowerCase(); return LANGS_.indexOf(l) !== -1 ? l : ''; }
/** Ngôn ngữ đã chọn của người có email này ('' nếu chưa chọn hoặc không phải người dùng, ví dụ email admin trong CONFIG). */
function userLangByEmail_(email) {
  if (!USER_LANG_MEMO_) {
    USER_LANG_MEMO_ = {};
    try { table_('USERS').all().forEach(function (u) { var l = userLang_(u); if (l) USER_LANG_MEMO_[String(u.email || '').trim().toLowerCase()] = l; }); } catch (e) { }
  }
  return USER_LANG_MEMO_[String(email || '').trim().toLowerCase()] || '';
}
