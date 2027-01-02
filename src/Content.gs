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

var CONTENT_CACHE_KEY_ = 'content_map_v3';
var CONTENT_STAMP_ = 'content_v';
var CONTENT_CACHE_SECONDS_ = 1800;   // 8.2.6 (BL159): sửa tay CONTENT làm mới ngay (onEdit, onChange); code ghi CONTENT phải gọi clearContentCache_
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
  'a.lang_note': ['Đổi lại bất cứ lúc nào bằng nút VI | EN ở góc trên màn hình.', 'You can switch any time with the VI | EN button at the top of the screen.', 'Dòng nhỏ dưới tiêu đề hộp chọn ngôn ngữ', 'Cùng lúc với hộp chọn ngôn ngữ'],
  'a.lang_vi': ['Tiếng Việt', 'Tiếng Việt', 'Nút chọn tiếng Việt trong hộp chọn ngôn ngữ', 'Cùng lúc với hộp chọn ngôn ngữ'],
  'a.lang_en': ['English', 'English', 'Nút chọn tiếng Anh trong hộp chọn ngôn ngữ', 'Cùng lúc với hộp chọn ngôn ngữ'],
  'a.lang_aria': ['Ngôn ngữ đang dùng: Tiếng Việt. Bấm để chuyển sang English', 'Current language: English. Tap to switch to Tiếng Việt', 'Chữ hiện khi rê chuột và đọc cho trình đọc màn hình ở nút VI | EN', 'Mọi trang có nút VI | EN'],
  'a.lang_wait': ['Đang gửi, đổi ngôn ngữ sau khi xong nhé.', 'Hang on, we\'re still sending this. Switch language once it\'s done.', 'Thông báo nhỏ', 'Bấm VI | EN trong lúc đang đặt, huỷ, lưu hoặc gửi form'],
  'a.dow': ['Chủ nhật|Thứ 2|Thứ 3|Thứ 4|Thứ 5|Thứ 6|Thứ 7', 'Sun|Mon|Tue|Wed|Thu|Fri|Sat', 'Tên thứ trong nhãn ngày (ví dụ "Thứ 4 14/10"). Đúng 7 tên, bắt đầu từ Chủ nhật, cách nhau dấu |', 'Danh sách ngày đặt lịch, lịch học, lịch dạy'],
  'a.dow_short': ['Sun|Mon|Tue|Wed|Thu|Fri|Sat', 'Sun|Mon|Tue|Wed|Thu|Fri|Sat', 'Tên thứ ngắn trên lưới giờ rảnh của tutor. Đúng 7 tên, bắt đầu từ Chủ nhật', 'Tab Giờ rảnh của cổng tutor'],
  'a.network_error': ['Không kết nối được. Kiểm tra mạng rồi thử lại.', 'Can\'t connect. Check your internet and try again.', 'Hộp báo đỏ hoặc thông báo nhỏ', 'Mất mạng hoặc Google không phản hồi'],
  'a.no_response': ['Không có phản hồi từ máy chủ.', 'The server isn\'t responding.', 'Hộp báo đỏ', 'Google trả về rỗng (rất hiếm)'],
  'a.retrying': ['Đang đông người, hệ thống đang tự thử lại...', 'It\'s busy right now. Trying again for you...', 'Dải vàng ở cuối màn hình', 'Trang tự thử lại khi Google từ chối lượt gọi lúc đông người'],
  'a.maint_readonly': ['Đang bảo trì{until}: bạn vẫn xem được lịch, đặt và huỷ tạm dừng.', 'We\'re doing some maintenance{until}. You can still see your schedule, but changes are paused.', 'Dải báo ở đầu mọi trang. {until}: giờ ghi ở CONFIG MAINTENANCE_UNTIL', 'CONFIG MAINTENANCE_MODE = READONLY'],
  'a.maint_closed': ['Đang bảo trì{until}. Vui lòng quay lại sau.', 'We\'re down for maintenance{until}. Please check back soon.', 'Dải báo ở đầu mọi trang', 'CONFIG MAINTENANCE_MODE = CLOSED'],
  'a.maint_title': ['Đang bảo trì', 'Down for maintenance', 'Tiêu đề lớn của trang báo bảo trì', 'Cổng học viên hoặc tutor đóng vì MAINTENANCE_MODE = CLOSED'],
  'a.write_unknown': ['Mạng chập chờn: chưa chắc thao tác đã lưu. Trang đang tải lại để hiện đúng tình trạng.', 'Your connection dropped, so we\'re not sure that was saved. Reloading to show you the latest.', 'Thông báo nhỏ', 'Mất mạng khi đang đặt, huỷ, lưu, kể cả sau khi tự thử lại'],
  'a.write_maybe': ['Mạng chập chờn: chưa chắc đã gửi được. Kiểm tra email hoặc nhắn Zalo admin trước khi gửi lại.', 'Your connection dropped, so we\'re not sure that was sent. Check your email or message us on Zalo before trying again.', 'Hộp báo đỏ', 'Mất mạng khi gửi đăng ký hoặc hồ sơ (trang không tự tải lại)'],
  'a.session_expired': ['Phiên đăng nhập đã hết hạn.', 'You\'ve been logged out. Please log in again.', 'Thông báo nhỏ, rồi chuyển về trang đăng nhập', 'Phiên đăng nhập hết hạn hoặc bị admin cho thoát'],
  'a.retry': ['Thử lại', 'Try again', 'Nút dưới câu báo lỗi khi trang không tải được', 'Mở trang bị lỗi mạng hoặc máy chủ'],
  'a.close': ['Đóng', 'Close', 'Nút đóng hộp thoại', 'Mọi hộp thoại chỉ có một nút'],
  'a.link_note_multi': ['Link dùng được nhiều lần, hết hạn sau {t}.', 'You can use this link more than once. It expires in {t}.', 'Trong email link đăng nhập. {t}: thời hạn (ví dụ 15 phút, 24 giờ); {m}: số phút', 'Link không giới hạn số lần bấm (mặc định từ 5J, mọi vai trò)'],
  'a.link_note_n': ['Link dùng được {n} lần, hết hạn sau {t}.', 'You can use this link {n} {n:time|times}. It expires in {t}.', 'Trong email link đăng nhập. {n}: số lần, {t}: thời hạn, {m}: số phút', 'CONFIG *_LINK_MAX_USES lớn hơn 0'],
  'a.dur_minutes': ['{m} phút', '{m} {m:minute|minutes}', 'Thời hạn link trong câu {t} của a.link_note_*', 'Hạn link dưới 60 phút, hoặc không tròn giờ'],
  'a.dur_hours': ['{h} giờ', '{h} {h:hour|hours}', 'Thời hạn link trong câu {t} của a.link_note_*', 'Hạn link tròn giờ (ví dụ admin 24 giờ)'],
  'a.via_link': ['link email', 'email link', 'Trong email "Có đăng nhập mới": cách đã đăng nhập', 'Admin đăng nhập bằng link email'],
  'a.zalo': ['Nhắn Zalo admin', 'Message us on Zalo', 'Nút liên hệ ở mục Cần hỗ trợ của trang chủ, cổng học viên, cổng tutor', 'CONFIG có ADMIN_ZALO_URL'],
  'a.zalo_fab': ['Zalo', 'Zalo', 'Nút tròn nổi ở góc dưới bên phải', 'CONFIG có ADMIN_ZALO_URL (không hiện ở trang quản trị)'],
  'a.website': ['Website', 'Website', 'Nút liên hệ cạnh nút Zalo', 'CONFIG có SCHOOL_SITE_URL'],
  'a.home_aria': ['Về trang chủ thaiput', 'Go to the thaiput home page', 'Đọc cho trình đọc màn hình khi chạm logo', 'Mọi trang'],
  'a.sending': ['Đang gửi...', 'Sending...', 'Chữ trên nút gửi trong lúc chờ', 'Sau khi bấm Gửi đăng ký, Gửi link, Gửi yêu cầu gia hạn'],
  'a.err_email': ['Email chưa đúng.', 'That email doesn\'t look right.', 'Hộp báo đỏ dưới form', 'Ô email sai dạng'],
  'a.err_phone': ['Số điện thoại tối đa 40 ký tự.', 'Phone number can be up to 40 characters.', 'Hộp báo đỏ dưới form', 'Ô số điện thoại sai dạng'],
  'a.err_file': ['Vui lòng tải ảnh chụp chuyển khoản.', 'Please upload your payment screenshot.', 'Hộp báo đỏ dưới form', 'Gửi đăng ký mà chưa chọn ảnh'],
  'a.err_send': ['Chưa gửi được.', 'That didn\'t send. Please try again.', 'Hộp báo đỏ hoặc thông báo nhỏ', 'Gửi form không thành công, không có lý do cụ thể'],
  'a.file_none': ['Chưa chọn file', 'No file selected', 'Hộp báo đỏ dưới form', 'Gửi mà chưa chọn ảnh'],
  'a.file_big': ['File quá lớn (tối đa 12MB).', 'That file is too large. The limit is 12MB.', 'Hộp báo đỏ dưới form', 'Ảnh chuyển khoản trên 12MB'],
  'a.file_read': ['Không đọc được file.', 'We can\'t open that file.', 'Hộp báo đỏ dưới form', 'Ảnh hỏng hoặc trình duyệt chặn'],
  'a.price_contact': ['Liên hệ', 'Contact us', 'Chỗ giá tiền của gói', 'Gói có giá 0 trong tab PACKAGES'],
  'a.moved': ['thaiput đã chuyển sang trang mới, vui lòng dùng link:', 'thaiput has a new home. Please use this link:', 'Thanh báo đầu trang và trang báo bảo trì của hệ thống cũ', 'CONFIG MOVED_TO_URL có link (sau menu Chuyển hệ thống, Bước 1, 5L)'],
  'a.pkg_contact_note': ['Đăng ký gói này qua Zalo admin.', 'Message us on Zalo to get this package.', 'Dòng dưới gói có giá 0 (không chọn được trên web)', 'Gói có giá 0 trong tab PACKAGES (5K, BL06)'],
  'a.more': ['Xem thêm', 'Show more', 'Nút dưới danh sách', 'Còn dòng cũ hơn'],
  'a.confirm': ['Xác nhận', 'Confirm', 'Nút chính của hộp xác nhận, kết quả buổi', 'Trước khi gửi một kết quả hay báo cáo'],
  'a.back': ['Quay lại', 'Back', 'Nút phụ của hộp xác nhận', 'Cùng lúc với hộp xác nhận'],
  'a.hi': ['Chào {name}', 'Hi {name}', 'Tiêu đề trang đầu của cổng. {name}: tên người dùng', 'Cổng học viên, tutor'],
  'a.role_student': ['Học viên', 'Student', 'Dòng dưới tên ở thanh đầu và thẻ hồ sơ', 'Cổng học viên'],
  'a.role_tutor': ['Tutor', 'Tutor', 'Dòng dưới tên ở thanh đầu và thẻ hồ sơ', 'Cổng tutor'],
  'a.logout': ['Thoát', 'Log out', 'Nút thoát ở thanh đầu và Tài khoản', 'Cổng học viên, tutor'],
  'a.language': ['Ngôn ngữ', 'Language', 'Dòng trong danh sách cuối Tài khoản', 'Cổng học viên, tutor'],
  'a.help': ['Cần hỗ trợ?', 'Need help?', 'Chữ trước liên kết Zalo, website', 'CONFIG có ADMIN_ZALO_URL hoặc SCHOOL_SITE_URL'],
  'a.notices': ['Thông báo', 'Notifications', 'Tab và tiêu đề mục Thông báo', 'Cổng học viên, tutor'],
  'a.notices_all': ['Tất cả', 'All', 'Nút lọc thông báo', 'Tab Thông báo'],
  'a.notices_high': ['Ưu tiên cao', 'Important', 'Nút lọc thông báo', 'Tab Thông báo'],
  'a.notices_new': ['Chưa đọc', 'Unread', 'Nút lọc thông báo', 'Tab Thông báo'],
  'a.notices_read': ['Đánh dấu đã đọc', 'Mark as read', 'Nút trên danh sách thông báo', 'Còn thông báo chưa đọc'],
  'a.notices_see_all': ['Xem tất cả', 'See all', 'Nút ở khung Thông báo trên trang đầu', 'Có thông báo'],
  'a.notices_empty': ['Chưa có thông báo nào.', 'No notifications yet.', 'Dòng thay danh sách', 'Không có thông báo'],
  'a.prio_high': ['Ưu tiên cao', 'Important', 'Nhãn mức của thông báo', 'Thông báo cần làm ngay'],
  'a.prio_normal': ['Bình thường', 'Normal', 'Nhãn mức của thông báo', 'Thông báo thường'],
  'a.prio_low': ['Thấp', 'Low', 'Nhãn mức của thông báo', 'Thông báo để biết'],
  'a.yesterday': ['Hôm qua', 'Yesterday', 'Giờ của thông báo', 'Thông báo của hôm qua'],
  'a.live': ['Đang diễn ra', 'Happening now', 'Nhãn ở buổi sắp tới', 'Buổi đã tới giờ'],
  'a.in_time': ['Hôm nay · còn {time}', 'Today · in {time}', 'Nhãn ở buổi sắp tới. {time}: ví dụ 5 giờ 6 phút', 'Buổi trong hôm nay'],
  'a.tomorrow': ['Ngày mai', 'Tomorrow', 'Nhãn ở buổi sắp tới', 'Buổi ngày mai'],
  'a.in_days': ['Còn {n} ngày', 'In {n} {n:day|days}', 'Nhãn ở buổi sắp tới', 'Buổi từ ngày kia'],
  'a.avatar_change': ['Đổi ảnh', 'Change photo', 'Nút ở thẻ hồ sơ', 'Tab Tài khoản'],
  'a.avatar_remove': ['Gỡ ảnh', 'Remove photo', 'Nút ở thẻ hồ sơ', 'Đã có ảnh đại diện'],
  'a.avatar_remove_q': ['Gỡ ảnh đại diện?', 'Remove your profile photo?', 'Tiêu đề hộp xác nhận', 'Bấm Gỡ ảnh'],
  'a.avatar_preview': ['Dùng ảnh này làm ảnh đại diện?', 'Use this as your profile photo?', 'Tiêu đề hộp xem trước ảnh đã cắt vuông', 'Sau khi chọn ảnh'],
  'a.avatar_saved': ['Đã cập nhật ảnh.', 'Photo updated.', 'Thông báo nhỏ', 'Sau khi đổi hay gỡ ảnh'],
  'a.avatar_fail': ['Không dùng được ảnh này. Chọn ảnh PNG, JPG hoặc WEBP khác.', 'We can\'t use this image. Try another PNG, JPG or WEBP file.', 'Thông báo nhỏ', 'Ảnh sai dạng, hỏng hoặc quá lớn'],
  'h.step_pkg': ['Chọn gói', 'Choose your package', 'Tiêu đề bước 1 của form đăng ký', 'Luôn hiện'],
  'h.step_info': ['Thông tin của bạn', 'Your details', 'Tiêu đề bước 2 của form đăng ký', 'Luôn hiện'],
  'h.step_pay': ['Chuyển khoản', 'Payment', 'Tiêu đề bước 3 của form đăng ký', 'Luôn hiện'],
  'h.bank_name': ['Ngân hàng', 'Bank', 'Nhãn nhỏ trong khung chuyển khoản', 'CONFIG có BANK_NAME'],
  'h.bank_account': ['STK', 'Account number', 'Nhãn nhỏ trong khung chuyển khoản', 'CONFIG có BANK_ACCOUNT'],
  'h.bank_holder': ['Chủ tài khoản', 'Account holder', 'Nhãn nhỏ trong khung chuyển khoản', 'CONFIG có BANK_HOLDER'],
  'h.copy': ['Chép', 'Copy', 'Nút cạnh số tài khoản', 'Khung chuyển khoản'],
  'h.copied': ['Đã chép số tài khoản.', 'Account number copied', 'Thông báo nhỏ', 'Bấm Chép'],
  's.my_package': ['Gói học của tôi', 'My package', 'Tiêu đề trên thẻ gói ở Tài khoản', 'Có gói'],
  's.left_unit': ['buổi còn đặt được', 'left to book', 'Chữ dưới số lớn ở thẻ gói và banner điện thoại', 'Gói có số buổi'],
  's.days_unit': ['ngày còn lại của gói', 'days left on your package', 'Chữ dưới số lớn ở thẻ gói và banner điện thoại', 'Gói theo ngày'],
  's.left_word': ['Còn', 'Time left', 'Chữ nhỏ trên số ngày ở banner điện thoại', 'Gói có số buổi và có hạn'],
  's.days_n': ['{n} ngày', '{n} {n:day|days}', 'Số ngày còn lại ở banner điện thoại', 'Gói có số buổi và có hạn'],
  's.days_left': ['Còn {n} ngày', '{n} {n:day|days} left', 'Dòng ở thẻ gói', 'Gói có số buổi và có hạn'],
  's.book_next': ['Đặt buổi tiếp theo', 'Book your next lesson', 'Nút ở thẻ gói', 'Luôn hiện'],
  's.learned': ['Đã học {n}', '{n} completed', 'Chú giải thanh tiến độ gói', 'Gói có số buổi'],
  's.booked_n': ['Đã đặt {n}', '{n} booked', 'Chú giải thanh tiến độ gói', 'Gói có số buổi'],
  's.free_n': ['Chưa đặt {n}', '{n} left to book', 'Chú giải thanh tiến độ gói', 'Gói có số buổi'],
  's.history_recent': ['{n} buổi gần nhất', 'Last {n} {n:lesson|lessons}', 'Dòng nhỏ cạnh tiêu đề lịch sử (học viên, tutor)', 'Có lịch sử'],
  's.meet_ready': ['Meet sẵn sàng', 'Meet link ready', 'Dòng ở buổi sắp tới', 'Buổi đã có link Meet'],
  's.cancel_until': ['Huỷ được trước {deadline}', 'You can cancel until {deadline}', 'Dòng cạnh nút huỷ', 'Còn huỷ được'],
  's.slot_free': ['còn {n} tutor', '{n} {n:tutor|tutors} free', 'Chú giải của số ở góc ô giờ', 'Trang Đặt lịch, trang đặt thay'],
  's.free_key': ['Số tutor còn trống ở giờ đó', 'Tutors free at that time', 'Chú thích trên danh sách ngày', 'Trang Đặt lịch, trang đặt thay'],
  's.free_last': ['Chỉ còn 1 tutor', 'Only 1 tutor left', 'Chú thích trên danh sách ngày', 'Trang Đặt lịch, trang đặt thay'],
  's.report_q': ['Có vấn đề? Báo đến {time}', 'Something went wrong? Tell us by {time}', 'Dòng trên hai nút báo', 'Buổi còn báo được'],
  's.report_tutor': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor no-show / tech issue', 'Nút báo ở lịch sử học viên', 'Buổi còn báo được'],
  's.report_student': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student no-show / tech issue', 'Nút báo ở lịch sử học viên', 'Buổi còn báo được'],
  's.report_title': ['Báo “{label}” cho buổi này?', 'Report “{label}” for this lesson?', 'Tiêu đề hộp xác nhận lần hai', 'Bấm một trong hai nút báo'],
  's.report_tutor_note': ['Bạn cần có bằng chứng cụ thể (ảnh chụp màn hình, tin nhắn). Báo cáo ảnh hưởng đến kết quả ghi nhận buổi học.', 'Have your proof ready, such as screenshots or messages. Your report can change the result of this lesson.', 'Ghi chú trong hộp xác nhận', 'Báo lỗi phía tutor'],
  's.report_student_note': ['Buổi học này bị trừ 1 lượt và không được bù. Sau khi xác nhận, bạn không thể kháng cáo buổi này.', 'This lesson will count towards your package, with no make-up lesson. Once you confirm, you can\'t appeal.', 'Khung đỏ trong hộp xác nhận', 'Báo lỗi phía học viên'],
  's.appeal': ['Kháng cáo', 'Appeal', 'Nút ở lịch sử học viên', 'Tutor ghi Vắng học viên hoặc Hoàn thành, còn hạn kháng cáo'],
  's.appeal_q': ['Không đúng? Kháng cáo đến {time}', 'Doesn\'t look right? Appeal by {time}', 'Dòng cạnh nút Kháng cáo', 'Còn hạn kháng cáo'],
  's.appeal_title': ['Kháng cáo kết quả buổi này?', 'Appeal this lesson\'s result?', 'Tiêu đề hộp xác nhận', 'Bấm Kháng cáo'],
  's.appeal_note': ['Admin sẽ xem xét. Bạn nên chuẩn bị bằng chứng (ảnh chụp màn hình, tin nhắn).', 'We\'ll look into it. Keep any proof you have, such as screenshots or messages.', 'Ghi chú trong hộp xác nhận', 'Bấm Kháng cáo'],
  's.report_done': ['Đã ghi báo cáo của bạn.', 'Thanks, we\'ve got your report.', 'Thông báo nhỏ', 'Sau khi báo'],
  's.disputed_note': ['Admin đang kiểm tra báo cáo của bạn.', 'We\'re looking into your report.', 'Dòng ở buổi đang xem xét', 'Buổi đang xem xét'],
  's.no_deduct': ['Buổi này không bị trừ lượt.', 'This lesson doesn\'t count towards your package.', 'Dòng ở buổi lỗi phía tutor', 'Kết quả vắng tutor hoặc lỗi kỹ thuật tutor'],
  't.tab_history': ['Lịch sử', 'History', 'Tab lịch sử (máy tính)', 'Cổng tutor từ 900px'],
  't.hist_title': ['Lịch sử buổi học', 'Lesson history', 'Tiêu đề trang, mục lịch sử tutor', 'Luôn hiện'],
  't.hist_sub': ['{n} buổi gần nhất · {w} buổi chưa có kết quả', 'Last {n} {n:lesson|lessons} · {w} with no result', 'Dòng dưới tiêu đề lịch sử', 'Tab Lịch sử'],
  't.hist_empty': ['Chưa có buổi nào.', 'No lessons yet.', 'Dòng thay bảng', 'Chưa có lịch sử'],
  't.col_time': ['Ngày giờ', 'Date & time', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_code': ['Mã buổi', 'Lesson ID', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_student': ['Học viên', 'Student', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_sid': ['Mã học viên', 'Student ID', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.col_result': ['Kết quả', 'Result', 'Cột bảng lịch sử', 'Tab Lịch sử'],
  't.month': ['Tháng {m}', '{m}', 'Dòng chia tháng trong bảng lịch sử', 'Tab Lịch sử'],
  't.month_n': ['{n} buổi', '{n} {n:lesson|lessons}', 'Số buổi của tháng trong bảng lịch sử', 'Tab Lịch sử'],
  't.choose': ['Chọn kết quả', 'Confirm result', 'Nút ở buổi chờ kết quả', 'Còn chọn được'],
  't.due': ['Hạn {due}', 'Due {due}', 'Nhãn hạn ở buổi chờ kết quả', 'Còn hơn 24 giờ'],
  't.due_left': ['Còn {time} · hạn {due}', '{time} left · due {due}', 'Nhãn hạn ở buổi chờ kết quả', 'Còn không quá 24 giờ'],
  't.pick_first': ['Chọn một kết quả trước.', 'Choose a result first.', 'Thông báo nhỏ', 'Bấm Xác nhận khi chưa chọn'],
  't.res_completed_note': ['Có lương · trừ 1 buổi', 'Paid · uses 1 lesson credit', 'Dòng dưới lựa chọn Hoàn thành', 'Chọn kết quả'],
  't.res_sf_note': ['Có lương · trừ 1 buổi · cần bằng chứng', 'Paid · uses 1 lesson credit · proof needed', 'Dòng dưới lựa chọn lỗi phía học viên', 'Chọn kết quả'],
  't.res_tf_note': ['Không lương · học viên được bù', 'Unpaid · student gets a make-up lesson', 'Dòng dưới lựa chọn lỗi phía tutor', 'Chọn kết quả'],
  't.sf_confirm_title': ['Xác nhận lỗi phía học viên?', 'Confirm student no-show or tech issue?', 'Tiêu đề hộp xác nhận bằng chứng', 'Tutor chọn vắng học viên'],
  't.sf_evidence': ['Bạn cần có bằng chứng cụ thể (ảnh chụp màn hình, tin nhắn). Học viên có thể kháng cáo.', 'Make sure you have clear proof, such as screenshots or messages. The student can appeal.', 'Khung đỏ trong hộp xác nhận', 'Tutor chọn vắng học viên'],
  't.student_says': ['Học viên báo: {label}.', 'The student reported: {label}.', 'Khung ở buổi chờ kết quả', 'Học viên đã báo'],
  't.student_says_note': ['Nếu kết quả của bạn khác, admin sẽ xem xét buổi này.', 'If you choose a different result, we\'ll review this lesson.', 'Khung ở buổi chờ kết quả', 'Học viên đã báo'],
  't.level_label': ['Trình độ {level}', 'Level: {level}', 'Dòng dưới tên học viên', 'Học viên có trình độ'],
  't.need_now': ['Cần làm ngay', 'Action needed', 'Chữ nhỏ trên banner tutor', 'Còn buổi chờ xác nhận'],
  't.banner_wait': ['{n} buổi chờ bạn xác nhận', '{n} {n:lesson|lessons} to confirm', 'Tiêu đề banner tutor', 'Còn buổi chờ xác nhận'],
  't.banner_wait_sub': ['Buổi gấp nhất còn {time}. Quá hạn, buổi không được tính lương.', 'The next deadline is in {time}. Lessons you don\'t confirm in time are unpaid.', 'Dòng trên banner tutor', 'Còn buổi chờ xác nhận'],
  't.banner_go': ['Xác nhận ngay', 'Confirm now', 'Nút banner và dải đỏ', 'Còn buổi chờ xác nhận'],
  't.banner_next_eyebrow': ['Lịch sắp tới', 'Coming up', 'Chữ nhỏ trên banner tutor', 'Không còn buổi chờ'],
  't.banner_next': ['Bạn có {n} buổi sắp tới', '{n} upcoming {n:lesson|lessons}', 'Tiêu đề banner tutor', 'Không còn buổi chờ, có buổi sắp tới'],
  't.banner_next_sub': ['Buổi gần nhất: {when} với {name}. Các buổi đã dạy đều đã xác nhận.', 'Next up: {when} with {name}. You\'re all caught up on past lessons.', 'Dòng trên banner tutor', 'Không còn buổi chờ, có buổi sắp tới'],
  't.banner_none': ['Chưa có buổi sắp tới', 'No upcoming lessons', 'Tiêu đề banner tutor', 'Không còn buổi chờ, chưa có buổi'],
  't.banner_none_sub': ['Mở thêm giờ rảnh để học viên đặt lịch. Các buổi đã dạy đều đã xác nhận.', 'Add more availability so students can book you. You\'re all caught up on past lessons.', 'Dòng trên banner tutor', 'Không còn buổi chờ, chưa có buổi'],
  't.banner_next_sub_open': ['Buổi gần nhất: {when} với {name}.', 'Next up: {when} with {name}.', 'Dòng trên banner tutor', 'Có buổi sắp tới, còn buổi đang học hoặc đang chờ trả lời'],
  't.banner_none_sub_open': ['Mở thêm giờ rảnh để học viên đặt lịch.', 'Add more availability so students can book you.', 'Dòng trên banner tutor', 'Chưa có buổi sắp tới, còn buổi đang học hoặc đang chờ trả lời'],
  't.banner_week': ['Lịch cả tuần', 'See full week', 'Nút banner, đầu mục Sắp tới', 'Cổng tutor'],
  't.banner_open': ['Mở giờ rảnh', 'Add availability', 'Nút banner tutor', 'Chưa có buổi sắp tới'],
  't.copy_short': ['Chép tiếp', 'Copy to rest', 'Nút ngắn dưới mỗi ngày ở tab Giờ rảnh (tên đầy đủ ở t.copy_day)', 'Tuần còn sửa được'],
  'a.pkg_contact_btn': ['Nhắn Zalo admin', 'Message us on Zalo', 'Nút ở gói có giá 0', 'Gói có giá 0 và CONFIG ADMIN_ZALO_URL có link'],
  'a.pkg_none': ['Hiện chưa có gói đăng ký trên web. Nhắn Zalo admin để được tư vấn.', 'There are no packages to buy online right now. Message us on Zalo and we\'ll help you choose.', 'Thay danh sách gói khi không còn gói có giá', 'Mọi gói đang bán đều có giá 0'],
  'a.file_label': ['Tải ảnh chụp chuyển khoản', 'Upload your payment screenshot', 'Nút chọn ảnh trong form đăng ký và form gia hạn', 'Luôn hiện trong form'],
  'a.file_chosen': ['Đã chọn: {name}', 'Selected: {name}', 'Dòng dưới nút chọn ảnh. {name}: tên file', 'Sau khi chọn ảnh'],
  // ── Trang chủ ──
  'h.btn_portal': ['Vào lịch của tôi', 'My lessons', 'Nút góc trên bên phải trang chủ', 'Người xem đang đăng nhập'],
  'h.btn_login': ['Đăng nhập', 'Log in', 'Nút góc trên bên phải trang chủ', 'Người xem chưa đăng nhập'],
  'h.pkg_trial': ['{n} buổi trong {d} ngày', '{n} {n:lesson|lessons} over {d} {d:day|days}', 'Dòng mô tả dưới tên gói Trial. {n}: số buổi, {d}: số ngày', 'Danh sách gói ở form đăng ký'],
  'h.pkg_days': ['Không giới hạn số buổi trong {d} ngày, tối đa 1 buổi/ngày', 'Unlimited lessons for {d} {d:day|days}, up to 1 a day', 'Dòng mô tả dưới tên gói theo ngày. {d}: số ngày', 'Danh sách gói ở form đăng ký'],
  'h.pkg_days_count': ['{n} buổi trong {d} ngày, tối đa 1 buổi/ngày', '{n} {n:lesson|lessons} over {d} {d:day|days}, up to 1 a day', 'Dòng mô tả dưới tên gói theo ngày có số buổi. {n}: số buổi, {d}: số ngày', 'Danh sách gói ở form đăng ký (gói 10, 20 buổi)'],
  'h.pkg_sessions': ['{n} buổi', '{n} {n:lesson|lessons}', 'Dòng mô tả dưới tên gói theo buổi', 'Danh sách gói ở form đăng ký'],
  'h.bank_title': ['Chuyển khoản', 'Bank transfer', 'Tiêu đề khung thông tin chuyển khoản', 'CONFIG có thông tin ngân hàng'],
  'h.bank_note': ['Nội dung chuyển khoản: ghi số điện thoại hoặc số WhatsApp của bạn.', 'Transfer reference: enter your phone or WhatsApp number.', 'Dòng nhấn mạnh dưới thông tin ngân hàng', 'Cùng khung chuyển khoản'],
  'h.bank_qr_alt': ['Mã QR chuyển khoản ngân hàng', 'QR code for bank transfer', 'Chữ thay thế (alt) của ảnh mã QR trong khung chuyển khoản', 'CONFIG có BANK_QR_IMAGE và ảnh đọc được'],
  'h.hero_th': ['ฝึกพูดภาษาไทย', 'ฝึกพูดภาษาไทย', 'Chữ Thái nhỏ phía trên tiêu đề lớn', 'Luôn hiện'],
  'h.hero_title': ['Luyện nói tiếng Thái 1:1 với người bản xứ', '1:1 Thai speaking practice with native tutors', 'Tiêu đề lớn đầu trang chủ', 'Luôn hiện'],
  'h.hero_sub': ['Chọn giờ rảnh, hệ thống tự xếp tutor và gửi link Google Meet vào email của bạn.', 'Pick a time that suits you. We\'ll match you with a tutor and email you the Google Meet link.', 'Dòng giới thiệu dưới tiêu đề lớn', 'Luôn hiện'],
  'h.fact1_big': ['25′', '25′', 'Số lớn ở ô thông tin thứ nhất', 'Luôn hiện'],
  'h.fact1': ['mỗi buổi, slot 30 phút', 'per lesson, in a 30-minute slot', 'Chữ nhỏ dưới số lớn ở ô thứ nhất', 'Luôn hiện'],
  'h.fact2_big': ['08–24h', '08–24h', 'Số lớn ở ô thông tin thứ hai', 'Luôn hiện'],
  'h.fact2': ['mỗi ngày', 'every day', 'Chữ nhỏ ở ô thứ hai', 'Luôn hiện'],
  'h.fact3_deadline': ['hạn đặt và huỷ cho ngày mai', 'cut-off to book or cancel for tomorrow', 'Chữ nhỏ ở ô thứ ba', 'Đang dùng luật 15:00 hôm trước'],
  'h.fact3_lead': ['đặt trước giờ học', 'notice needed to book', 'Chữ nhỏ ở ô thứ ba', 'Bật BOOKING_LEAD_HOURS hoặc BOOK_UNTIL_START'],
  'h.fact3_lead_zero': ['Sát giờ', 'Last minute', 'Số lớn ở ô thứ ba', 'Đặt được tới trước giờ học'],
  'h.form_title': ['Đăng ký gói học', 'Sign up for a package', 'Tiêu đề form đăng ký', 'Luôn hiện'],
  'h.pkg_aria': ['Chọn gói', 'Choose your package', 'Đọc cho trình đọc màn hình ở danh sách gói', 'Luôn hiện'],
  'h.f_name': ['Họ và tên', 'Full name', 'Nhãn ô nhập trong form đăng ký', 'Luôn hiện'],
  'h.f_email': ['Email', 'Email', 'Nhãn ô nhập', 'Luôn hiện'],
  'h.f_email_hint': ['Dùng email bạn sẽ vào Google Meet để không phải chờ duyệt.', 'Use the email you\'ll join Google Meet with, so you can get straight in.', 'Dòng gợi ý dưới ô email', 'Luôn hiện'],
  'h.f_phone': ['Số điện thoại hoặc WhatsApp (không bắt buộc)', 'Phone or WhatsApp number (optional)', 'Nhãn ô số điện thoại ở form đăng ký, tab Tài khoản, form gia hạn', 'Luôn hiện'],
  'h.f_phone_ph': ['Ví dụ 912 345 678', 'e.g. 912 345 678', 'Chữ mờ trong ô số điện thoại, đã chọn mã nước', 'Ô còn trống'],
  'h.f_phone_hint': ['Chọn mã nước rồi gõ số. Dùng Line, Zalo ID thì chọn mục cuối.', 'Pick your country code, then type your number. For a Line or Zalo ID, pick the last option.', 'Dòng gợi ý dưới ô số điện thoại', 'Luôn hiện'],
  'a.phone_code': ['Mã nước', 'Country code', 'Nhãn cho trình đọc màn hình của ô chọn mã nước', 'Luôn hiện'],
  'a.phone_other': ['Line, Zalo ID', 'Line, Zalo ID', 'Lựa chọn cuối trong ô mã nước', 'Mở danh sách mã nước'],
  'a.phone_other_ph': ['Ví dụ Line ID, Zalo ID', 'e.g. your Line or Zalo ID', 'Chữ mờ trong ô số điện thoại khi chọn "Line, Zalo ID"', 'Ô còn trống'],
  'h.f_phone_bad': ['Tối đa 40 ký tự.', 'Up to 40 characters.', 'Dòng đỏ dưới ô số điện thoại', 'Rời ô khi số sai dạng'],
  'h.f_level': ['Trình độ hiện tại', 'Your current level', 'Nhãn ô chọn', 'Luôn hiện'],
  'h.levels': ['Mới bắt đầu|Sơ cấp|Trung cấp|Khá', 'Beginner|Elementary|Intermediate|Upper intermediate', 'Các lựa chọn trình độ, cách nhau dấu |. Hai thứ tiếng phải cùng số lựa chọn, cùng thứ tự (Sheets luôn lưu bản tiếng Việt)', 'Form đăng ký, tab Tài khoản của học viên'],
  'h.f_consent': ['Tôi đồng ý để thaiput lưu họ tên, email, số điện thoại và ảnh chuyển khoản để quản lý lịch học', 'I agree that thaiput may store my name, email, phone number and payment screenshot to manage my lessons', 'Ô tick cuối form', 'Luôn hiện'],
  'h.f_policy': ['chính sách', 'privacy policy', 'Chữ link tới trang chính sách', 'CONFIG có POLICY_URL'],
  'h.f_submit': ['Gửi đăng ký', 'Sign up', 'Nút cuối form', 'Luôn hiện'],
  'h.help': ['Cần hỗ trợ?', 'Need help?', 'Tiêu đề mục liên hệ cuối trang', 'CONFIG có Zalo hoặc website'],
  'h.err_name': ['Nhập họ và tên.', 'Please enter your full name.', 'Hộp báo đỏ dưới form', 'Gửi khi ô tên trống'],
  'h.err_consent': ['Vui lòng đồng ý chính sách xử lý dữ liệu cá nhân.', 'Please agree to the privacy policy to continue.', 'Hộp báo đỏ dưới form', 'Gửi khi chưa tick ô đồng ý'],
  'h.done_title': ['Đã nhận đăng ký', 'Thanks for signing up', 'Tiêu đề khung xanh sau khi gửi', 'Gửi đăng ký thành công'],
  'h.done_code': ['Mã đăng ký của bạn:', 'Your registration code:', 'Dòng trước mã đăng ký', 'Gửi đăng ký thành công'],
  'h.done_note': ['Admin sẽ xác nhận trong giờ làm việc và gửi link đăng nhập qua email {email}. Nhớ kiểm tra cả mục Spam.', 'We\'ll check your payment during working hours and send your login link to {email}. Don\'t forget to look in your spam folder.', 'Dòng cuối khung xanh. {email}: email đã nhập', 'Gửi đăng ký thành công'],
  // ── Đăng nhập ──
  'l.btn_home': ['Trang chủ', 'Home', 'Nút góc trên bên phải trang đăng nhập', 'Luôn hiện'],
  'l.title': ['Đăng nhập', 'Log in', 'Tiêu đề lớn', 'Luôn hiện'],
  'l.intro': ['Nhập email đã đăng ký. Bạn sẽ nhận link đăng nhập, không cần mật khẩu.', 'Enter the email you signed up with and we\'ll send you a login link. No password needed.', 'Dòng dưới tiêu đề. Có thể dùng thẻ <br>', 'Luôn hiện'],
  'l.submit': ['Gửi link đăng nhập', 'Email me a login link', 'Nút dưới ô email', 'Luôn hiện'],
  'l.storage_warn': ['Trình duyệt đang chặn lưu đăng nhập trong trang nhúng, bạn có thể phải đăng nhập lại mỗi lần mở. Mở trang toàn màn hình để giữ đăng nhập.', 'Your browser won\'t save your login inside this embedded page, so you may need to log in each time. Open the page in full screen to stay logged in.', 'Hộp vàng dưới form', 'Trình duyệt chặn bộ nhớ (thường gặp khi nhúng trong Google Sites)'],
  'l.sent': ['Nếu email có trong hệ thống, link đăng nhập đã được gửi. Kiểm tra hộp thư (cả mục Spam). Hạn dùng ghi trong thư. Mỗi email xin link 1 lần mỗi giờ.', 'If that email has an account, your login link is on its way. Check your inbox and spam folder. The email tells you when the link expires, and you can ask for one link an hour.', 'Hộp xanh sau khi bấm gửi', 'Bấm Gửi link đăng nhập (không cho biết email có hay không)'],
  'l.signing': ['Đang đăng nhập...', 'Logging you in...', 'Chữ giữa màn hình', 'Vừa mở link đăng nhập trong email'],
  'l.fail': ['Không đăng nhập được', 'We couldn\'t log you in', 'Tiêu đề lớn', 'Link đăng nhập sai, đã dùng, hết hạn'],
  'l.again': ['Yêu cầu gửi lại liên kết đăng nhập mới', 'Get a new login link', 'Nút dưới hộp báo lỗi', 'Đăng nhập bằng link không thành công'],
  'l.google': ['Admin: đăng nhập bằng tài khoản Google', 'Admin: log in with Google', 'Nút dưới form email', 'CONFIG có GOOGLE_LOGIN_URL'],
  'l.google_note': ['Mở ở thẻ mới; đăng nhập xong, trang quản trị mở ở thẻ đó. Dùng đúng tài khoản Google đã đăng ký với thaiput. Trình duyệt có nhiều tài khoản Google thì mở cửa sổ ẩn danh.', 'This opens in a new tab, and the admin page will load there. Use the Google account you have on file with thaiput. If you\'re logged in to several Google accounts, try a private window.', 'Dòng nhỏ dưới nút Google', 'Cùng nút Google'],
  'l.google_wait': ['Đang đăng nhập bằng Google...', 'Logging you in with Google...', 'Chữ giữa màn hình', 'Vừa quay về từ trang đăng nhập Google'],
  'l.google_bad': ['Link đăng nhập Google không hợp lệ. Mở lại nút đăng nhập Google.', 'This Google login link isn\'t valid. Tap the Google login button again.', 'Hộp báo đỏ', 'Link quay về từ Google sai dạng'],
  // ── Cổng học viên ──
  's.pill_active': ['Đang dùng', 'Active', 'Nhãn tròn trên thẻ gói học', 'Gói đang chạy'], 's.pill_inactive': ['Chưa kích hoạt', 'Not started', 'Nhãn tròn trên thẻ gói học', 'Gói chưa học buổi nào'],
  's.pill_queued': ['Nối tiếp', 'Up next', 'Nhãn tròn trên thẻ gói học', 'Gói mua thêm, chờ gói hiện tại hết'], 's.pill_expired': ['Hết hạn', 'Expired', 'Nhãn tròn trên thẻ gói học', 'Gói đã hết hạn'],
  's.pass_label': ['Gói học', 'Package', 'Chữ nhỏ đầu thẻ gói học', 'Có gói'],
  's.pass_from': ['Từ', 'From', 'Nhãn ngày bắt đầu trên thẻ gói học', 'Gói đã bắt đầu'], 's.pass_to': ['Đến', 'To', 'Nhãn ngày kết thúc trên thẻ gói học', 'Gói đã bắt đầu'],
  's.pass_inactive': ['Gói bắt đầu tính từ ngày bạn học buổi đầu tiên.', 'Your package starts on the day of your first lesson.', 'Dòng trên thẻ gói học', 'Gói chưa học buổi nào'],
  's.pass_next': ['Gói này dùng sau gói mua trước. Gói trước hết lượt thì gói này bắt đầu từ buổi đầu tiên bạn đặt bằng gói này; gói trước còn lượt thì gói này bắt đầu sau ngày cuối của gói trước.', 'You\'ll use this package after your current one. If you run out of lessons first, it starts with the first lesson you book on it. If not, it starts the day after your current package ends.', 'Dòng trên thẻ gói học', 'Gói mua thêm chưa có ngày vì đang chờ gói trước'],
  's.pass_left': ['Còn {left}/{total} buổi', '{left} of {total} {total:lesson|lessons} left', 'Dòng trên thẻ gói học', 'Gói tính theo số buổi (Trial, gói buổi)'],
  's.pass_daily': ['Tối đa 1 buổi/ngày', 'Up to 1 lesson a day', 'Dòng trên thẻ gói học', 'Gói theo ngày'],
  's.no_package': ['Bạn chưa có gói học. Đăng ký gói ở tab Tài khoản.', 'You don\'t have a package yet. Get one in the Account tab.', 'Hộp vàng đầu cổng', 'Tài khoản chưa có gói'],
  's.range': ['{from} đến {to}', '{from} to {to}', 'Khoảng ngày trên thẻ gói', 'Có gói'],
  's.logout': ['Thoát', 'Log out', 'Nút góc trên bên phải', 'Luôn hiện'],
  's.needs_phone': ['Vui lòng bổ sung số điện thoại ở tab Tài khoản để admin liên hệ khi cần.', 'Add your phone number in the Account tab so we can reach you if we need to.', 'Hộp vàng đầu cổng', 'Hồ sơ chưa có số điện thoại'],
  's.suspended': ['Tài khoản đang tạm khoá: bạn xem được lịch nhưng chưa đặt được buổi mới. Nhắn Zalo admin để được hỗ trợ.', 'Your account is on hold. You can see your schedule, but you can\'t book new lessons. Message us on Zalo and we\'ll help.', 'Hộp vàng đầu cổng', 'USERS.status = SUSPENDED'],
  's.btn_book': ['Đặt lịch', 'Book a lesson', 'Nút trên thẻ gói học', 'Có gói dùng được'],
  's.nav_aria': ['Điều hướng', 'Navigation', 'Đọc cho trình đọc màn hình ở thanh tab', 'Luôn có'],
  's.tab_book': ['Đặt lịch', 'Book', 'Tab thứ nhất (thanh dưới trên điện thoại, cột trái trên máy tính)', 'Luôn hiện'],
  's.tab_lessons': ['Lịch của tôi', 'My lessons', 'Tab thứ hai', 'Luôn hiện'], 's.tab_account': ['Tài khoản', 'Account', 'Tab thứ ba', 'Luôn hiện'],
  's.book_title': ['Chọn buổi học', 'Pick your lesson times', 'Tiêu đề tab Đặt lịch', 'Mở tab Đặt lịch'],
  's.book_per_day': ['Mỗi ngày 1 buổi', '1 lesson a day', 'Nhãn nhỏ cạnh tiêu đề', 'Gói theo ngày'],
  's.book_empty': ['Hiện chưa có slot nào còn đặt được. Tutor mở lịch tuần sau vào cuối tuần này; quay lại sau nhé.', 'No times are open right now. Tutors add next week\'s availability towards the weekend, so check back then.', 'Hộp báo trong tab Đặt lịch', 'Không còn slot nào đặt được'],
  's.day_booked': ['Đã có buổi', 'Booked', 'Nhãn bên phải mỗi ngày', 'Ngày đó đã có buổi (gói 1 buổi mỗi ngày)'],
  's.day_free': ['{n} giờ trống', '{n} open', 'Nhãn bên phải mỗi ngày. {n}: số giờ còn trống', 'Ngày còn slot'],
  's.rule_until_start': ['Đặt được tới <b>trước giờ học</b>. Huỷ phải trước <b>{cancel}</b> hôm trước, sau giờ đó (kể cả buổi đặt sát giờ) buổi học vẫn được tính.', 'Book any time <b>before the lesson starts</b>. You can cancel until <b>{cancel}</b> the day before. After that, the lesson counts towards your package, even if you booked it last minute.', 'Khung luật dưới tiêu đề tab Đặt lịch', 'CONFIG BOOK_UNTIL_START = TRUE'],
  's.rule_lead': ['Đặt trước giờ học ít nhất <b>{hours} tiếng</b>. Huỷ phải trước <b>{cancel}</b> hôm trước, sau giờ đó (kể cả buổi đặt sát giờ) buổi học vẫn được tính.', 'Book at least <b>{hours} hr</b> ahead. You can cancel until <b>{cancel}</b> the day before. After that, the lesson counts towards your package, even if you booked it last minute.', 'Khung luật dưới tiêu đề tab Đặt lịch', 'CONFIG BOOKING_LEAD_HOURS lớn hơn 0'],
  's.rule_day_before': ['Đặt cho ngày mai trước <b>{cutoff}</b> hôm nay. Huỷ cũng phải trước {cancel} hôm trước, sau giờ đó buổi học vẫn được tính.', 'Book tomorrow\'s lessons by <b>{cutoff}</b> today. You can cancel until {cancel} the day before. After that, the lesson counts towards your package.', 'Khung luật dưới tiêu đề tab Đặt lịch', 'Luật mặc định 15:00 hôm trước'],
  's.bar_selected': ['{n} buổi đã chọn', '{n} selected', 'Thanh dưới cùng tab Đặt lịch', 'Đã chọn ít nhất 1 giờ'],
  's.bar_book': ['Đặt {n} buổi', 'Book {n} {n:lesson|lessons}', 'Nút trên thanh dưới cùng', 'Đã chọn ít nhất 1 giờ'],
  's.booking': ['Đang đặt...', 'Booking...', 'Chữ trên nút trong lúc chờ', 'Sau khi bấm Đặt'],
  's.err_book': ['Chưa đặt được.', 'We couldn\'t book that. Please try again.', 'Thông báo nhỏ', 'Đặt không thành công, không có lý do cụ thể'],
  's.res_ok': ['Đã đặt', 'Booked', 'Nhãn xanh trong hộp kết quả', 'Buổi đặt thành công'], 's.res_bad': ['Chưa đặt được', 'Not booked', 'Nhãn đỏ trong hộp kết quả', 'Buổi đặt không thành công'],
  's.tutor_prefix': ['Tutor', 'Tutor', 'Chữ trước tên tutor', 'Hộp kết quả, Lịch của tôi'],
  's.res_title_ok': ['Đã đặt {n} buổi', '{n} {n:lesson|lessons} booked', 'Tiêu đề hộp kết quả', 'Có ít nhất 1 buổi thành công'],
  's.res_title_none': ['Chưa đặt được buổi nào', 'Nothing was booked', 'Tiêu đề hộp kết quả', 'Không buổi nào thành công'],
  's.res_meet_note': ['Email xác nhận đã gửi. Link Google Meet có trong thư mời Google Calendar và ở mục Lịch của tôi, trước giờ học.', 'We\'ve emailed your confirmation. You\'ll find the Google Meet link in your calendar invite and under My lessons before the lesson starts.', 'Dòng cuối hộp kết quả', 'Có ít nhất 1 buổi thành công'],
  's.meet_pending': ['Link Meet sẽ có trong thư mời Google Calendar trước giờ học.', 'Your Meet link will arrive with your Google Calendar invite before the lesson.', 'Dòng nhỏ ở mỗi buổi sắp tới', 'Buổi chưa có sự kiện Calendar (hàng đợi)'],
  's.meet_pending_at': ['Link Meet có trong thư mời Google Calendar, gửi khoảng {when}.', 'Your Meet link will arrive with your Google Calendar invite around {when}.', 'Dòng nhỏ ở mỗi buổi sắp tới. {when}: giờ ngày dự kiến', 'Như trên, khi biết giờ dự kiến'],
  's.res_go_lessons': ['Xem lịch của tôi', 'View my lessons', 'Nút trong hộp kết quả', 'Sau khi đặt'], 's.res_more': ['Đặt thêm', 'Book more', 'Nút trong hộp kết quả', 'Sau khi đặt'],
  's.join': ['Vào phòng', 'Join lesson', 'Nút xanh ở buổi sắp tới', 'Buổi đã có link Meet'], 's.cancel': ['Huỷ buổi', 'Cancel', 'Nút ở buổi sắp tới', 'Còn trong hạn huỷ'], 's.cancelling': ['Đang huỷ...', 'Cancelling...', 'Chữ trên nút trong lúc chờ', 'Sau khi bấm Huỷ'],
  's.cancel_passed': ['Hạn huỷ đã qua ({deadline})', 'Too late to cancel (deadline was {deadline})', 'Dòng nhỏ thay nút Huỷ', 'Quá hạn huỷ'],
  's.upcoming': ['Sắp tới', 'Upcoming', 'Tiêu đề mục trong tab Lịch của tôi', 'Luôn hiện'],
  's.upcoming_empty': ['Chưa có buổi nào sắp tới. Chọn giờ ở tab Đặt lịch.', 'Nothing coming up. Head to the Book tab to pick a time.', 'Dòng thay danh sách', 'Không có buổi sắp tới'],
  's.history': ['Lịch sử', 'History', 'Tiêu đề mục', 'Luôn hiện'], 's.history_empty': ['Chưa có buổi nào.', 'No lessons yet.', 'Dòng thay danh sách', 'Chưa có buổi nào đã qua'],
  's.tutor_issue': ['Tutor vắng hoặc có vấn đề?', 'Tutor no-show or another problem?', 'Tiêu đề mục liên hệ cuối tab Lịch của tôi', 'Luôn hiện'],
  's.cancel_q': ['Huỷ buổi {date} lúc {slot}?', 'Cancel your lesson on {date} at {slot}?', 'Tiêu đề hộp hỏi lại', 'Bấm Huỷ buổi'],
  's.cancel_note': ['Huỷ trước 15:00 hôm trước thì buổi không bị tính. Sự kiện trên Google Calendar cũng được huỷ.', 'Cancel before 15:00 the day before and the lesson won\'t count towards your package. We\'ll remove it from Google Calendar too.', 'Dòng trong hộp hỏi lại', 'Bấm Huỷ buổi'],
  's.cancel_yes': ['Huỷ buổi này', 'Cancel lesson', 'Nút đỏ trong hộp hỏi lại', 'Bấm Huỷ buổi'], 's.cancel_no': ['Giữ lại', 'Keep lesson', 'Nút trong hộp hỏi lại', 'Bấm Huỷ buổi'],
  's.cancel_done': ['Đã huỷ buổi {date} {slot}', 'Lesson on {date} at {slot} cancelled', 'Thông báo nhỏ', 'Huỷ thành công'],
  's.err_cancel': ['Chưa huỷ được.', 'We couldn\'t cancel that. Please try again.', 'Thông báo nhỏ', 'Huỷ không thành công'],
  's.me_title': ['Thông tin của tôi', 'My details', 'Tiêu đề form hồ sơ ở tab Tài khoản', 'Luôn hiện'],
  's.me_name': ['Tên hiển thị', 'Display name', 'Nhãn ô nhập', 'Luôn hiện'], 's.me_level': ['Trình độ', 'Level', 'Nhãn ô chọn', 'Luôn hiện'],
  's.me_save': ['Xác nhận thay đổi', 'Save changes', 'Nút cuối form hồ sơ', 'Luôn hiện'], 's.me_saved': ['Đã lưu thông tin', 'Your details are saved', 'Thông báo nhỏ', 'Lưu hồ sơ thành công'], 's.err_save': ['Chưa lưu được.', 'We couldn\'t save that. Please try again.', 'Thông báo nhỏ', 'Lưu hồ sơ không thành công'],
  's.renew_title': ['Gia hạn hoặc mua thêm gói', 'Renew or add a package', 'Tiêu đề form gia hạn', 'Luôn hiện ở tab Tài khoản'],
  's.renew_submit': ['Gửi yêu cầu gia hạn', 'Request renewal', 'Nút cuối form gia hạn', 'Luôn hiện'],
  's.renew_note': ['Gói mới tự nối tiếp ngay sau gói hiện tại, không mất ngày nào.', 'Your new package follows on from your current one, so you won\'t lose any days.', 'Dòng dưới tiêu đề form gia hạn', 'Luôn hiện'],
  's.renew_pick': ['Chọn gói muốn gia hạn.', 'Choose a package first.', 'Thông báo nhỏ', 'Gửi khi chưa chọn gói'],
  's.renew_done_title': ['Đã gửi yêu cầu gia hạn', 'Renewal requested', 'Tiêu đề hộp sau khi gửi', 'Gửi gia hạn thành công'],
  's.renew_done_code': ['Mã đăng ký của bạn:', 'Your registration code:', 'Dòng trước mã đăng ký', 'Gửi gia hạn thành công'],
  's.renew_done_note': ['Admin xác nhận xong, gói mới hiện ở đầu trang.', 'Your new package will show at the top of the page once we\'ve confirmed your payment.', 'Dòng cuối hộp', 'Gửi gia hạn thành công'],
  's.contact_title': ['Liên hệ admin', 'Get in touch', 'Tiêu đề mục liên hệ ở tab Tài khoản', 'Luôn hiện'],
  's.logout_full': ['Đăng xuất', 'Log out', 'Nút cuối tab Tài khoản', 'Luôn hiện'],
  // ── Nhãn trạng thái buổi học (cổng học viên) ──
  'st.awaiting': ['Chờ tutor xác nhận', 'Awaiting tutor', 'Nhãn tròn ở mỗi buổi trong Lịch của tôi', 'Buổi đã diễn ra, tutor chưa chọn kết quả'],
  'st.CONFIRMED': ['Xác nhận', 'Confirmed', 'Nhãn tròn ở mỗi buổi', 'Buổi sắp tới đã đặt'], 'st.PENDING_REASSIGN': ['Chờ xác nhận', 'Pending', 'Nhãn tròn ở mỗi buổi', 'Tutor xin huỷ, admin đang xếp người thay'],
  'st.COMPLETED': ['Hoàn thành', 'Completed', 'Nhãn tròn ở mỗi buổi', 'Buổi đã học'],
  'st.STUDENT_ABSENT': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student no-show / tech issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo học viên vắng hoặc lỗi kỹ thuật phía học viên'], 'st.TECH_ISSUE': ['Vấn đề kỹ thuật', 'Tech issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo lỗi kỹ thuật'],
  'st.TUTOR_ABSENT': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor no-show / tech issue', 'Nhãn tròn ở mỗi buổi', 'Tutor, học viên hoặc admin ghi lỗi phía tutor'],
  'st.DISPUTED': ['Đang xem xét', 'Under review', 'Nhãn tròn ở mỗi buổi', 'Học viên và tutor ghi khác nhau, chờ admin quyết định'],
  'st.AUTO_DONE': ['Hoàn thành', 'Completed', 'Nhãn tròn ở mỗi buổi (trang học viên)', 'Hết hạn tutor chọn kết quả: buổi tính là đã học'],
  't.st.AUTO_DONE': ['Không tính lương vì không cập nhật kết quả buổi học', 'Unpaid: result not confirmed', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Hết hạn chọn kết quả'],
  't.st.NOT_COMPLETED': ['Không hoàn thành (không tính lương)', 'Not completed (unpaid)', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Buổi Không hoàn thành từ bản cũ'],
  't.st.CANCELLED_STUDENT': ['Huỷ bởi học viên', 'Cancelled by student', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Học viên huỷ'],
  't.st.CANCELLED_TUTOR': ['Bạn đã huỷ', 'Cancelled by you', 'Nhãn tròn ở mỗi buổi (trang tutor)', 'Tutor huỷ được duyệt'],
  'st.CANCELLED_STUDENT': ['Huỷ bởi học viên', 'Cancelled by you', 'Nhãn tròn ở mỗi buổi', 'Học viên huỷ'], 'st.CANCELLED_TUTOR': ['Huỷ bởi tutor', 'Cancelled by tutor', 'Nhãn tròn ở mỗi buổi', 'Tutor huỷ được duyệt'],
  'st.CANCELLED_ADMIN': ['Huỷ bởi admin', 'Cancelled by us', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ'],
  'st.NOT_COMPLETED': ['Trường đang kiểm tra', 'Under review', 'Nhãn tròn ở mỗi buổi (trang học viên)', 'Buổi Không hoàn thành: tutor không chọn kết quả sau RESULT_EXPIRE_AFTER_HOURS giờ. Học viên thấy nhãn trung tính, buổi vẫn tính là đã dùng tới khi trường làm rõ'],
  's.week_banner_title': ['Đã có giờ học tuần sau', 'Next week is open', 'Chữ đậm ở hộp xanh đầu trang học viên', 'Từ STUDENT_WEEK_BANNER_FROM tới 00:00 thứ Hai, khi tuần sau đã có giờ còn đặt được'],
  's.week_banner': ['Tuần bắt đầu thứ Hai {monday} đã có giờ trống. Buổi thứ Hai phải đặt trước {cutoff} Chủ nhật.', 'Times are now open for the week of Monday {monday}. Book Monday lessons by {cutoff} on Sunday.', 'Dòng dưới tiêu đề hộp xanh. {monday}: ngày, {cutoff}: giờ hạn đặt', 'Cùng hộp xanh'],
  // 8.1.12 (D19)
  's.notice_title': ['Nhắc gói học: {package}', 'About your {package} package', 'Tiêu đề khung vàng đầu cổng học viên. {package}: tên gói', 'Gói còn ít lượt (LOW_SESSIONS_NOTICE) hoặc còn EXPIRY_NOTICE_DAYS ngày, chưa mua gói tiếp'],
  's.notice_left': ['Còn {left} trên {total} lượt chưa đặt.', 'You have {left} of {total} lessons left to book.', 'Dòng trong khung vàng', 'Gói sắp hết lượt'],
  's.notice_used': ['Đã đặt hoặc dùng hết {total} lượt của gói.', 'You\'ve used or booked all {total} lessons.', 'Dòng trong khung vàng', 'Gói hết lượt'],
  's.notice_expiry': ['Hết hạn ngày {date}, còn {days} ngày.', 'Ends on {date}, {days} {days:day|days} left.', 'Dòng trong khung vàng', 'Còn EXPIRY_NOTICE_DAYS ngày trở xuống'],
  's.notice_today': ['Hết hạn hôm nay, {date}.', 'Ends today, {date}.', 'Dòng trong khung vàng', 'Ngày hết hạn gói'],
  's.notice_btn': ['Gia hạn', 'Renew', 'Nút trong khung vàng, mở form gia hạn', 'Cùng khung vàng'],
  's.week_banner_btn': ['Đặt lịch tuần sau', 'Book next week', 'Nút trong hộp xanh', 'Cùng hộp xanh'],
  's.week_banner_seen': ['Đã xem', 'Got it', 'Nút ẩn hộp xanh trên thiết bị này', 'Cùng hộp xanh'],
  'st.CANCELLED_LATE': ['Huỷ muộn (tính là đã học)', 'Late cancellation (counted)', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ từ 15:00 hôm trước theo yêu cầu học viên'],
  // Chunk 5M: bù buổi trên thẻ gói của học viên
  's.comp_note': ['Đã cộng {days} ngày bù. Hạn mới: {end}', '{days} extra {days:day|days} added. Your package now ends on {end}.', 'Dòng nhỏ dưới hạn gói trên thẻ gói', 'Gói có ngày bù (buổi lỗi phía trường, hoặc admin cộng)'],
  's.start_pending': ['Gói bắt đầu tính từ buổi học hoàn chỉnh đầu tiên', 'Your package starts on the day of your first completed lesson', 'Dòng nhỏ dưới ngày bắt đầu trên thẻ gói', 'Gói theo ngày chưa có buổi hoàn chỉnh đầu tiên (ngày bắt đầu còn tạm tính)'],
  // Lý do trong email COMP_EXTENDED (biến reason). Không nêu tên tutor.
  'comp.reason.TUTOR_ABSENT': ['tutor vắng', 'the tutor didn\'t show up', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi được bù vì Vắng tutor'],
  'comp.reason.CANCELLED_TUTOR': ['tutor bận, không có người thay', 'the tutor couldn\'t make it and no one was free to cover', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi được bù vì tutor huỷ, không có người thay'],
  'comp.reason.CANCELLED_ADMIN': ['trường huỷ buổi', 'we had to cancel it', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi được bù vì admin huỷ trước 15:00 hôm trước'],
  'comp.reason.TECH_TUTOR': ['sự cố kỹ thuật phía trường', 'of a tech issue on our side', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi kỹ thuật, lỗi tutor'],
  'comp.reason.TECH_OBJECTIVE': ['sự cố kỹ thuật ngoài ý muốn', 'of an unexpected tech issue', 'Biến {{reason}} trong email COMP_EXTENDED', 'Buổi kỹ thuật, lỗi khách quan'],
  // ── Cổng tutor ──
  't.logout': ['Thoát', 'Log out', 'Nút góc trên bên phải', 'Luôn hiện'], 't.save': ['Xác nhận', 'Confirm', 'Nút lưu giờ rảnh', 'Có thay đổi chưa lưu'], 't.saving': ['Đang gửi...', 'Sending...', 'Chữ trên nút trong lúc chờ', 'Sau khi bấm Lưu'],
  't.nav_aria': ['Điều hướng', 'Navigation', 'Đọc cho trình đọc màn hình ở thanh tab', 'Luôn có'],
  't.tab_schedule': ['Lịch dạy', 'Schedule', 'Tab thứ nhất', 'Luôn hiện'], 't.tab_avail': ['Giờ rảnh', 'Availability', 'Tab thứ hai', 'Luôn hiện'], 't.tab_confirm': ['Cần xác nhận', 'To confirm', 'Tab thứ ba', 'Luôn hiện'],
  't.upcoming': ['Sắp tới', 'Upcoming', 'Tiêu đề tab Lịch dạy', 'Luôn hiện'],
  't.open_meet': ['Mở Meet', 'Open Meet', 'Nút xanh ở mỗi buổi', 'Buổi đã có link Meet'],
  't.upcoming_empty': ['Chưa có buổi dạy sắp tới. Mở thêm giờ ở tab Giờ rảnh.', 'Nothing coming up. Open more slots in the Availability tab.', 'Dòng thay danh sách', 'Không có buổi sắp tới'],
  't.help': ['Cần hỗ trợ?', 'Need help?', 'Tiêu đề mục liên hệ', 'Luôn hiện'],
  't.avail_title': ['Giờ rảnh', 'Availability', 'Tiêu đề tab Giờ rảnh', 'Luôn hiện'],
  't.this_week': ['Tuần này', 'This week', 'Nút chọn tuần', 'Luôn hiện'], 't.next_week': ['Tuần sau', 'Next week', 'Nút chọn tuần', 'Luôn hiện'],
  't.deadline': ['Hạn chốt lịch tuần {week}: <b class="mono">{deadline}</b>', 'Set your availability for the week of {week} by <b class="mono">{deadline}</b>', 'Dòng dưới nút chọn tuần', 'Luôn hiện'],
  't.deadline_locked': ['. <b>Tuần này đã chốt:</b> bạn không thêm giờ được nữa, chỉ admin mở thêm. Bỏ giờ đang mở phải gửi yêu cầu cho admin duyệt. Buổi đã có học viên mà huỷ thì bạn không được tính lương buổi đó.', '. <b>This week is now locked.</b> Only we can add slots for you. To drop an open slot, send us a request. If a booked lesson gets cancelled because of it, you won\'t be paid for that lesson.', 'Nối sau dòng hạn chốt', 'Đã qua hạn chốt'],
  't.deadline_open': ['. Thêm hoặc bỏ giờ tự do trước hạn chốt.', '. You can add or remove slots freely until then.', 'Nối sau dòng hạn chốt', 'Chưa tới hạn chốt'],
  't.legend': ['Rảnh|Có học viên|Chờ duyệt|Đã khoá|Nghỉ', 'Open|Booked|Pending|Locked|Off', 'Chú thích màu dưới lưới, đúng 5 chữ cách nhau dấu |', 'Luôn hiện'],
  // >>> B
  't.slot_hint': ['Kéo chuột hoặc Shift+bấm để chọn nhiều ô.', 'Drag or Shift+click to select several slots.', 'Cuối dòng chú thích lưới giờ rảnh', 'Máy tính'],
  't.slot_unsaved': ['chưa lưu', 'not saved', 'Chú giải khi rê chuột lên ô giờ', 'Ô đã đổi, chưa lưu'],
  // <<< B
  't.copy_day': ['Chép ngày này sang các ngày còn lại trong tuần', 'Copy this day to the rest of the week', 'Nút dưới mỗi ngày', 'Luôn hiện'],
  't.copied': ['Đã chép. Xem lại rồi bấm Xác nhận.', 'Copied. Have a look, then tap Confirm.', 'Thông báo nhỏ', 'Sau khi chép ngày'],
  't.blocked': ['Yêu cầu huỷ đã được duyệt: giờ này bị khoá. Nhắn Zalo admin để mở lại.', 'Your cancellation was approved, so this slot is locked. Message us on Zalo to reopen it.', 'Thông báo nhỏ', 'Chạm vào giờ đã khoá'],
  't.cancel_q': ['Xin huỷ giờ {slot}?', 'Ask to cancel {slot}?', 'Tiêu đề hộp hỏi lại', 'Bỏ giờ đã có học viên'],
  't.cancel_note': ['Giờ này đã có học viên. Admin phải duyệt; nếu duyệt, tutor khác sẽ dạy thay. Trong lúc chờ, hãy chuẩn bị dạy như bình thường.', 'A student has booked this slot, so we need to approve your request. If we do, another tutor will cover. Until you hear from us, please plan to teach.', 'Dòng trong hộp hỏi lại', 'Bỏ giờ đã có học viên'],
  't.cancel_note_locked': ['Tuần này đã chốt nên bỏ giờ là gửi yêu cầu cho admin duyệt. Admin có quyền từ chối; bị từ chối thì bạn vẫn dạy giờ này.', 'This week is locked, so we need to approve your request. If we can\'t, you\'ll still teach this slot.', 'Dòng trong hộp hỏi lại', 'Bỏ giờ chưa có học viên của tuần đã chốt'],
  't.cancel_note_pay': ['Buổi đã có học viên mà huỷ thì bạn không được tính lương buổi đó.', 'If a booked lesson is cancelled, you won\'t be paid for it.', 'Khung cảnh báo trong hộp hỏi lại', 'Bỏ giờ cần admin duyệt'],
  't.cancel_yes': ['Gửi yêu cầu huỷ', 'Send request', 'Nút đỏ trong hộp hỏi lại', 'Bỏ giờ đã có học viên'], 't.cancel_no': ['Giữ giờ này', 'Keep slot', 'Nút trong hộp hỏi lại', 'Bỏ giờ đã có học viên'],
  't.count_open': ['{n} giờ rảnh', '{n} open', 'Nhãn mỗi ngày', 'Ngày có giờ rảnh'], 't.count_off': ['nghỉ', 'off', 'Nhãn mỗi ngày', 'Ngày không mở giờ nào'],
  't.changes': ['{n} thay đổi', '{n} {n:change|changes}', 'Thanh dưới cùng tab Giờ rảnh', 'Có thay đổi chưa lưu'],
  't.err_save': ['Chưa lưu được.', 'We couldn\'t save that. Please try again.', 'Thông báo nhỏ', 'Lưu không thành công'],
  't.saved': ['Đã xác nhận', 'Saved', 'Thông báo nhỏ', 'Lưu thành công'],
  't.saved_open': ['Đã mở {n} giờ', '{n} {n:slot|slots} opened', 'Dòng trong hộp kết quả', 'Sau khi lưu'], 't.saved_removed': ['Đã bỏ {n} giờ', '{n} {n:slot|slots} removed', 'Dòng trong hộp kết quả', 'Sau khi lưu'],
  't.saved_pending': ['{n} yêu cầu bỏ giờ đã gửi admin duyệt', '{n} {n:removal|removals} waiting for our approval', 'Dòng trong hộp kết quả', 'Sau khi lưu, có giờ đã có học viên'],
  't.saved_bad': ['{n} thay đổi không được nhận (giờ đã qua, quá 4 tuần, hoặc giờ bị khoá)', '{n} {n:change|changes} we couldn\'t make (in the past, more than 4 weeks ahead, or locked)', 'Dòng trong hộp kết quả', 'Sau khi lưu, có thay đổi bị từ chối'],
  't.saved_locked': ['{n} giờ không mở được vì tuần đã chốt: chỉ admin mở thêm.', '{n} {n:slot wasn\'t|slots weren\'t} opened because the week is locked. Message us if you\'d like to add {n:it|them}.', 'Dòng trong hộp kết quả', 'Sau khi lưu, có giờ thêm vào tuần đã chốt'],
  't.confirm_title': ['Xác nhận buổi đã dạy', 'Confirm your lessons', 'Tiêu đề tab Cần xác nhận', 'Luôn hiện'],
  't.confirm_note': ['Chọn kết quả cho từng buổi rồi bấm Xác nhận. Quá {expire} giờ sau giờ học mà chưa chọn thì buổi tính là đã học và không có lương.', 'Choose a result for each lesson, then tap Confirm. If you don\'t within {expire} hours, the lesson counts for the student but you won\'t be paid.', 'Dòng dưới tiêu đề. {notice}, {expire}: CONFIG RESULT_NOTICE_AFTER_HOURS, RESULT_EXPIRE_AFTER_HOURS', 'Luôn hiện'],
  't.overdue': ['Còn {time} để chọn kết quả. Quá hạn, buổi không được tính lương.', 'You have {time} left to confirm. After that, this lesson is unpaid.', 'Hộp đỏ dưới buổi trong tab Cần xác nhận', 'Quá RESULT_NOTICE_AFTER_HOURS giờ sau giờ học chưa chọn kết quả'],
  't.overdue_top': ['Bạn có {n} buổi quá hạn chọn kết quả.', '{n} {n:lesson is|lessons are} past the confirmation deadline', 'Hộp đỏ đầu tab Lịch dạy', 'Có buổi quá hạn chọn kết quả'],
  't.overdue_go': ['Chọn kết quả', 'Confirm results', 'Nút trong hộp đỏ đầu tab Lịch dạy', 'Cùng hộp đỏ'],
  // 8.1.12 (D20)
  't.todo_top': ['Bạn có {n} buổi đã dạy xong chưa ghi kết quả. Hãy chọn kết quả trong {notice} giờ sau giờ học.', '{n} {n:lesson|lessons} to confirm. Please do it within {notice} hours of each lesson.', 'Hộp vàng đầu tab Lịch dạy. {n}: số buổi, {notice}: CONFIG RESULT_NOTICE_AFTER_HOURS', 'Có buổi đã xong chưa chọn kết quả, chưa quá hạn'],
  't.pending_cancel_note': ['Bạn đang xin huỷ giờ này nên chưa chọn kết quả được. Chờ admin quyết định.', 'You\'ve asked to cancel this slot, so you can\'t confirm a result yet. We\'ll get back to you soon.', 'Hộp vàng dưới buổi trong tab Cần xác nhận', 'Buổi đã bắt đầu còn yêu cầu xin huỷ chưa quyết định'],
  't.not_done_title': ['Không tính lương trong 7 ngày qua', 'Unpaid in the last 7 days', 'Tiêu đề khung dưới tab Lịch dạy và Cần xác nhận', 'Có buổi bị đánh dấu Không hoàn thành trong 7 ngày'],
  't.not_done_note': ['Các buổi này không được tính lương vì không cập nhật kết quả. Nếu bạn đã dạy, nhắn admin kèm mã buổi để được kiểm lại.', 'These lessons are unpaid because the result wasn\'t confirmed in time. If you did teach, message us with the lesson ID and we\'ll check.', 'Dòng dưới tiêu đề khung. Nút Zalo nằm ngay sau', 'Cùng khung'],
  't.st_not_completed': ['Không hoàn thành (không lương)', 'Not completed (unpaid)', 'Dòng trong bảng số', 'Luôn hiện'],
  't.save_results': ['Xác nhận {n} buổi', 'Confirm {n} {n:result|results}', 'Nút trên thanh dưới cùng', 'Đã chọn ít nhất 1 kết quả'],
  't.review_title': ['Kiểm tra trước khi xác nhận', 'Check before you confirm', 'Tiêu đề hộp kiểm tra', 'Bấm Lưu kết quả'],
  't.review_note': ['Kết quả dùng để tính lương. Xác nhận xong chỉ admin sửa được.', 'We use these results to work out your pay. Once confirmed, only we can change them.', 'Dòng trong hộp kiểm tra', 'Bấm Lưu kết quả'],
  't.btn_save_confirm': ['Xác nhận', 'Confirm', 'Nút trong hộp kiểm tra', 'Bấm Lưu kết quả'], 't.btn_back': ['Quay lại', 'Back', 'Nút trong hộp kiểm tra', 'Bấm Lưu kết quả'],
  't.saved_results': ['Đã xác nhận {n} kết quả.', '{n} {n:result|results} confirmed', 'Hộp kết quả', 'Lưu thành công'],
  't.saved_some_bad': ['{n} chưa gửi được:', 'Not sent ({n}):', 'Hộp kết quả', 'Có buổi không lưu được'],
  't.chosen': ['Đã chọn {n}', '{n} selected', 'Thanh dưới cùng', 'Đã chọn kết quả'],
  't.meet_pending': ['Link Meet có trong thư mời Google Calendar.', 'The Meet link is in your Google Calendar invite.', 'Dòng nhỏ ở mỗi buổi', 'Buổi chưa có sự kiện Calendar'],
  't.meet_pending_at': ['Link Meet có trong thư mời Google Calendar, khoảng {when}.', 'The Meet link will arrive with your Google Calendar invite around {when}.', 'Dòng nhỏ ở mỗi buổi', 'Như trên, khi biết giờ dự kiến'],
  't.res_completed': ['Hoàn thành', 'Completed', 'Nút chọn kết quả', 'Tab Cần xác nhận'], 't.res_absent': ['Học viên vắng', 'Student no-show', 'Nút chọn kết quả', 'Tab Cần xác nhận'], 't.res_tech': ['Lỗi kỹ thuật', 'Tech issue', 'Nút chọn kết quả', 'Tab Cần xác nhận'],
  't.confirm_empty': ['Hiện không có buổi nào cần xác nhận.', 'You\'re all caught up. Nothing to confirm.', 'Dòng thay danh sách', 'Không có buổi chờ xác nhận'],
  't.res_saved': ['Đã lưu: {label}', 'Saved: {label}', 'Dòng nhỏ ở buổi đã lưu', 'Sau khi lưu'],
  't.tab_account': ['Tài khoản', 'Account', 'Tab thứ tư', 'Luôn hiện'],
  't.stats_title': ['Số buổi của tôi', 'My lesson count', 'Tiêu đề tab Tài khoản', 'Luôn hiện'],
  't.stats_note': ['Đếm theo cùng luật tính lương. Quá hạn mà chưa chọn kết quả thì buổi không được tính lương vì không cập nhật kết quả.', 'Counted the same way as your pay. Lessons you don\'t confirm by the deadline are unpaid.', 'Dòng dưới bảng số', 'Luôn hiện'],
  't.st_completed': ['Hoàn thành', 'Completed', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_absent': ['Học viên vắng', 'Student no-show', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_tech_paid': ['Lỗi kỹ thuật (có trả)', 'Tech issue (paid)', 'Dòng trong bảng số', 'Luôn hiện'],
  't.st_tech_unpaid': ['Lỗi kỹ thuật (không trả)', 'Tech issue (unpaid)', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_tutor_absent': ['Tutor vắng', 'Tutor no-show', 'Dòng trong bảng số', 'Luôn hiện'], 't.st_payable': ['Buổi được trả', 'Paid lessons', 'Dòng tổng trong bảng số', 'Luôn hiện'],
  't.st_waiting': ['Chờ bạn xác nhận', 'To confirm', 'Dòng trong bảng số', 'Luôn hiện'],
  // ── Trang quản trị (chunk 5I: song ngữ). Gửi kèm apiAdminHome, không gửi cho trang học viên, tutor ──
  'ad.logout': ['Thoát', 'Log out', 'Nút góc trên bên phải trang quản trị', 'Luôn hiện'],
  'ad.nav_aria': ['Điều hướng admin', 'Admin navigation', 'Đọc cho trình đọc màn hình ở thanh tab', 'Luôn có'],
  'ad.tab_feed': ['Thông báo', 'Notifications', 'Tab thứ nhất (kèm số Khẩn và Cần xử lý chưa đọc)', 'Luôn hiện'],
  'ad.tab_tutors': ['Tutor', 'Tutors', 'Tab thứ hai, và tiêu đề danh sách tutor', 'Luôn hiện'],
  'ad.tab_students': ['Học viên', 'Students', 'Tab thứ ba, và tiêu đề danh sách học viên', 'Luôn hiện'],
  'ad.tab_log': ['Nhật ký', 'Activity log', 'Tab thứ tư, và tiêu đề nhật ký trong chi tiết buổi học', 'Luôn hiện'],
  'ad.kpi.critical': ['Khẩn chưa đọc', 'Urgent, unread', 'Ô số liệu thứ 1 trên đầu trang (bấm: lọc thông báo Khẩn chưa đọc)', 'Luôn hiện'],
  'ad.kpi.warning': ['Cần xử lý', 'Needs action', 'Ô số liệu thứ 2 (bấm: lọc thông báo Cần xử lý chưa đọc)', 'Luôn hiện'],
  'ad.kpi.regs': ['Đăng ký chờ duyệt', 'Sign-ups to approve', 'Ô số liệu thứ 3 (bấm: mở tab REGISTRATIONS)', 'Luôn hiện'],
  'ad.kpi.tutor_cancels': ['Tutor xin huỷ', 'Cancellation requests', 'Ô số liệu thứ 4 (bấm: mở tab AVAILABILITY)', 'Luôn hiện'],
  'ad.kpi.today': ['Buổi hôm nay', 'Lessons today', 'Ô số liệu thứ 5 (bấm: danh sách buổi hôm nay)', 'Luôn hiện'],

  'ad.no_sheet_link': ['Chưa có link tới tab này. Mở file Sheets và tìm tab tương ứng.', 'We don\'t have a link to this tab yet. Open the spreadsheet and find it there.', 'Thông báo nhỏ', 'Bấm ô số liệu khi máy chủ không tạo được link Sheets (rất hiếm)'],
  'ad.feed_title': ['Thông báo', 'Notifications', 'Tiêu đề tab Thông báo', 'Luôn hiện'],
  'ad.open_notif_tab': ['Tab NOTIFICATIONS', 'NOTIFICATIONS tab', 'Nút nhỏ cạnh tiêu đề tab Thông báo', 'Luôn hiện'],
  'ad.f_unread': ['Chưa đọc', 'Unread', 'Nút lọc thứ nhất (kèm số)', 'Luôn hiện'],
  'ad.f_all': ['Tất cả', 'All', 'Nút lọc thứ hai', 'Luôn hiện'],
  'ad.f_all_levels': ['Mọi mức', 'Any priority', 'Nút lọc mức thứ nhất', 'Luôn hiện'],
  'ad.lv.CRITICAL': ['Khẩn', 'Urgent', 'Nút lọc mức, nhãn mức trong chi tiết thông báo', 'Luôn hiện'],
  'ad.lv.WARNING': ['Cần xử lý', 'Needs action', 'Nút lọc mức, nhãn mức', 'Luôn hiện'],
  'ad.lv.INFO': ['Thông tin', 'Info', 'Nút lọc mức, nhãn mức', 'Luôn hiện'],
  'ad.read_all': ['Đã đọc hết', 'Mark all read', 'Nút bên phải thanh lọc, và nút xác nhận trong hộp hỏi', 'Luôn hiện'],
  'ad.read_all_q': ['Đánh dấu {n} thông báo chưa đọc là đã đọc?', 'Mark all unread notifications as read? ({n})', 'Tiêu đề hộp hỏi. {n}: số thông báo', 'Bấm Đã đọc hết'],
  'ad.read_all_note': ['Gồm cả {c} thông báo khẩn, {w} cần xử lý, ở mọi bộ lọc.', 'This covers every filter: {c} urgent and {w} {w:that needs|that need} action.', 'Dòng nhỏ trong hộp hỏi', 'Bấm Đã đọc hết'],
  'ad.read_n': ['Đã đánh dấu {n} thông báo', '{n} marked as read', 'Thông báo nhỏ', 'Sau khi Đã đọc hết'],
  'ad.cancel': ['Huỷ', 'Cancel', 'Nút thoát của hộp hỏi', 'Mọi hộp hỏi xác nhận'],
  'ad.close': ['Đóng', 'Close', 'Nút đóng hộp chi tiết', 'Mọi hộp chi tiết'],
  'ad.shown_of': ['Hiện {n}/{total}. Xem đủ trong Sheets.', 'Showing {n} of {total}. See the rest in Sheets.', 'Dòng nhỏ cuối danh sách', 'Danh sách dài hơn số dòng hiện'],
  'ad.no_notifs': ['Không có thông báo.', 'No notifications.', 'Ô trống của danh sách thông báo', 'Bộ lọc không có dòng nào'],
  'ad.no_unread_notifs': ['Không có thông báo chưa đọc.', 'You\'re all caught up.', 'Ô trống của danh sách thông báo', 'Lọc Chưa đọc mà đã đọc hết'],
  'ad.today': ['Hôm nay', 'Today', 'Tiêu đề nhóm ngày trong thông báo và nhật ký', 'Có dòng của hôm nay'],
  'ad.yesterday': ['Hôm qua', 'Yesterday', 'Tiêu đề nhóm ngày', 'Có dòng của hôm qua'],
  'ad.day_unknown': ['Không rõ ngày', 'No date', 'Tiêu đề nhóm ngày', 'Dòng có ô thời gian hỏng'],
  'ad.notif_title': ['Chi tiết thông báo', 'Notification details', 'Tiêu đề hộp chi tiết thông báo', 'Bấm một thông báo'],
  'ad.open_row': ['Mở đúng dòng trong Sheets', 'Open row in Sheets', 'Nút trong hộp chi tiết thông báo, chi tiết nhật ký', 'Có link tới dòng'],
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


  'ad.reason.STUDENT': ['Học viên huỷ', 'Cancelled by student', 'Lý do huỷ trong hộp chi tiết buổi (hệ thống tự ghi)', 'Học viên tự huỷ buổi'],
  'ad.reason.TUTOR_NO_SUB': ['Tutor huỷ, admin chọn không dạy thay', 'Tutor cancelled, admin chose not to find cover', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin duyệt tutor huỷ và chọn huỷ buổi'],
  'ad.reason.TUTOR_LOCKED': ['Tutor nghỉ (bị khoá), không có tutor thay', 'Tutor account disabled, no cover available', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin khoá tutor mà buổi không còn ai dạy thay (5L)'],
  'ad.reason.TUTOR_NO_COVER': ['Tutor huỷ, không có tutor thay', 'Tutor cancelled, no cover available', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin duyệt tutor huỷ mà không còn ai dạy thay'],
  'ad.reason.ADMIN': ['Admin huỷ', 'Cancelled by admin', 'Lý do huỷ trong hộp chi tiết buổi', 'Admin huỷ mà để trống lý do'],
  'ad.maint.OFF': ['tắt', 'off', 'Trong tên hành động bảo trì của nhật ký', 'Hành động MAINTENANCE_OFF'], 'ad.maint.READONLY': ['chỉ xem', 'view only', 'Trong tên hành động bảo trì', 'Hành động MAINTENANCE_READONLY'],
  'ad.maint.CLOSED': ['đóng cổng', 'closed', 'Trong tên hành động bảo trì', 'Hành động MAINTENANCE_CLOSED'],
  'ad.reload': ['Tải lại', 'Reload', 'Nút trên danh sách thông báo và nhật ký', 'Lấy thông báo, dòng nhật ký mới nhất và số trên ô'],
  'ad.log_new': ['Có dòng mới hơn. Tải lại', 'New entries available. Reload', 'Nút cuối nhật ký', 'Có hoạt động mới sau khi mở nhật ký'],
  'ad.aria_read': ['Lọc theo đã đọc', 'Filter by read or unread', 'Đọc cho trình đọc màn hình ở nhóm nút Chưa đọc, Tất cả', 'Luôn có'],
  'ad.aria_level': ['Lọc theo mức', 'Filter by priority', 'Đọc cho trình đọc màn hình ở nhóm nút mức', 'Luôn có'],
  'ad.aria_who': ['Lọc theo người làm', 'Filter by who did it', 'Đọc cho trình đọc màn hình ở nhóm nút nhật ký', 'Luôn có'],
  'ad.open_bookings_tab': ['Tab BOOKINGS', 'BOOKINGS tab', 'Nút nhỏ cạnh tiêu đề danh sách buổi', 'Danh sách buổi'],
  'ad.none': ['Không có.', 'Nothing here.', 'Ô trống của một mục', 'Mục không có dòng nào'],
  'ad.nobody': ['Không có ai.', 'No one here.', 'Ô trống của danh sách tutor, học viên', 'Danh sách trống hoặc tìm không thấy'],
  'ad.search_people': ['Tìm tên, email, mã', 'Search by name, email or ID', 'Ô tìm ở tab Học viên', 'Luôn hiện'],
  'ad.new_n': ['{n} mới', '{n} new', 'Nhãn vàng cạnh tên tutor, học viên', 'Người đó có thông báo chưa đọc'],
  'ad.tutor_line': ['{id} · {status} · tuần này {week} buổi · chờ xác nhận {confirm} · mở tuần sau {open} slot', '{id} · {status} · lessons this week: {week} · to confirm: {confirm} · open slots next week: {open}', 'Dòng nhỏ dưới tên tutor', 'Tab Tutor'],
  'ad.student_line': ['{id} · {email} · {pkg} · sắp tới {up} · tuần này {week}', '{id} · {email} · {pkg} · upcoming: {up} · this week: {week}', 'Dòng nhỏ dưới tên học viên. {pkg}: gói đang dùng', 'Tab Học viên'],
  'ad.no_pkg': ['chưa có gói', 'no package', 'Trong dòng học viên và mục Gói học', 'Học viên chưa có gói'],
  'ad.ends': ['hết {d}', 'ends {d}', 'Trong dòng gói của học viên', 'Gói đã có ngày hết hạn'],
  'ad.left_n': ['còn {n} buổi', '{n} {n:lesson|lessons} left', 'Trong dòng gói của học viên', 'Gói tính theo số buổi'],
  'ad.pkg.ACTIVE': ['Đang dùng', 'Active', 'Trạng thái gói', 'Gói đang chạy'], 'ad.pkg.INACTIVE': ['Chưa bắt đầu', 'Not started', 'Trạng thái gói', 'Gói chưa học buổi nào'],
  'ad.pkg.QUEUED': ['Chờ gói trước hết', 'Up next', 'Trạng thái gói', 'Mua thêm khi gói cũ còn hạn'], 'ad.pkg.EXPIRED': ['Hết hạn', 'Expired', 'Trạng thái gói', 'Gói đã hết hạn'],
  'ad.us.ACTIVE': ['Đang hoạt động', 'Active', 'Trạng thái tài khoản', 'USERS.status ACTIVE'], 'ad.us.SUSPENDED': ['Tạm khoá', 'On hold', 'Trạng thái tài khoản', 'USERS.status SUSPENDED'],
  'ad.us.DISABLED': ['Đã khoá', 'Disabled', 'Trạng thái tài khoản', 'USERS.status DISABLED'],
  'ad.role.TUTOR': ['Tutor', 'Tutor', 'Nhãn vai trò ở trang một người', 'Trang một tutor'], 'ad.role.STUDENT': ['Học viên', 'Student', 'Nhãn vai trò ở trang một người', 'Trang một học viên'],
  'ad.lang_x': ['Ngôn ngữ: {l}', 'Language: {l}', 'Dòng nhỏ ở trang một người', 'Trang một tutor, học viên'],
  'ad.lang.vi': ['Tiếng Việt', 'Vietnamese', 'Trong dòng Ngôn ngữ', 'USERS.lang vi'], 'ad.lang.en': ['Tiếng Anh', 'English', 'Trong dòng Ngôn ngữ', 'USERS.lang en'],
  'ad.lang.none': ['chưa chọn (trang sẽ hỏi lần đăng nhập tới)', 'not chosen yet (we\'ll ask at next login)', 'Trong dòng Ngôn ngữ', 'USERS.lang trống'],
  'ad.open_users_row': ['Mở dòng USERS', 'Open row in USERS', 'Nút ở trang một người', 'Luôn hiện'],
  'ad.book_for': ['Đặt thay', 'Book for student', 'Nút ở trang một học viên', 'Trang một học viên'],
  'ad.stats_title': ['Số buổi theo tháng', 'Lessons by month', 'Tiêu đề mục ở trang một tutor', 'Trang một tutor'],
  'ad.stats_line': ['Hoàn thành {done} · Vắng HV {sa} · Kỹ thuật (tính) {tp} · Kỹ thuật (không) {tu} · Vắng tutor {ta} · chờ xác nhận {confirm}', 'Completed {done} · Student no-show {sa} · Tech issue, paid {tp} · Tech issue, unpaid {tu} · Tutor no-show {ta} · To confirm {confirm}', 'Mỗi tháng một dòng ở trang một tutor', 'Trang một tutor'],
  'ad.payable': ['Tính lương {n}', 'Paid {n}', 'Cuối dòng số buổi theo tháng', 'Trang một tutor'],
  'ad.packages_title': ['Gói học', 'Packages', 'Tiêu đề mục ở trang một học viên', 'Trang một học viên'],
  'ad.range': ['{from} đến {to}', '{from} to {to}', 'Khoảng ngày của gói', 'Gói đã có ngày bắt đầu'],
  'ad.left_of': ['còn {n}/{total}', '{n} of {total} left', 'Số buổi còn của gói', 'Gói tính theo số buổi'],
  'ad.pkg_next': ['Bắt đầu từ buổi đầu tiên đặt bằng gói này, khi gói trước đã hết lượt', 'Starts with the first lesson booked on it, once the previous package runs out', 'Dòng nhỏ dưới tên gói ở trang một học viên', 'Gói mua thêm chưa có ngày vì đang chờ gói trước'],
  'ad.slots_title': ['Lịch dạy', 'Availability', 'Tiêu đề mục ở trang một tutor', 'Trang một tutor'],
  'ad.slots_note': ['Mở hoặc đóng giờ cho tutor, kể cả sau hạn chốt. Chọn các ô rồi bấm Xác nhận một lần. Giờ có học viên không đóng được ở đây: dùng Đổi tutor hoặc Huỷ buổi.', 'Open or close slots for this tutor, even after the weekly deadline. Pick your slots, then confirm them all at once. To free up a booked slot, use Change tutor or Cancel lesson instead.', 'Dòng dưới tiêu đề Lịch dạy', 'Trang một tutor'],
  'ad.slots_legend': ['Trống|Đang mở|Có học viên|Chờ duyệt huỷ|Khoá', 'Off|Open|Booked|Cancellation pending|Locked', 'Chú thích màu lưới Lịch dạy, đúng 5 chữ cách nhau dấu |', 'Trang một tutor'],
  'ad.slots_inactive': ['Tài khoản tutor này không còn hoạt động nên không mở, đóng giờ được.', 'This tutor\'s account isn\'t active, so you can\'t change their slots.', 'Hộp báo trên lưới', 'Tutor đã DISABLED'],
  'ad.slots_count': ['{n} giờ', '{n} open', 'Nhãn mỗi ngày', 'Ngày có giờ'],
  'ad.slots_changes': ['{n} thay đổi', '{n} {n:change|changes}', 'Thanh dưới cùng', 'Có thay đổi chưa lưu'],
  'ad.slots_save': ['Xác nhận', 'Confirm', 'Nút ở thanh dưới cùng', 'Có thay đổi chưa lưu'],
  'ad.slots_confirm': ['Đổi lịch dạy của {name}?', 'Update {name}\'s availability?', 'Tiêu đề hộp xác nhận', 'Bấm Xác nhận'],
  'ad.slots_open_n': ['Mở {n} giờ', '{n} {n:slot|slots} to open', 'Đầu danh sách trong hộp xác nhận', 'Có giờ sẽ mở'],
  'ad.slots_close_n': ['Đóng {n} giờ', '{n} {n:slot|slots} to close', 'Đầu danh sách trong hộp xác nhận', 'Có giờ sẽ đóng'],
  'ad.slots_confirm_note': ['Tutor nhận một email liệt kê các thay đổi.', 'The tutor will get one email listing every change.', 'Dòng cuối hộp xác nhận', 'Bấm Xác nhận'],
  'ad.slots_confirm_yes': ['Xác nhận', 'Confirm', 'Nút chính trong hộp xác nhận', 'Bấm Xác nhận'],
  'ad.slots_saved': ['Đã lưu {n} thay đổi.', '{n} {n:change|changes} saved', 'Thông báo nhỏ', 'Sau khi lưu'],
  'ad.slots_failed': ['{n} ô chưa đổi được:', '{n} {n:slot|slots} we couldn\'t change', 'Hộp đỏ trên lưới', 'Sau khi lưu, có ô bị từ chối'],
  'ad.slots_booked_hint': ['Giờ này có học viên: dùng Đổi tutor hoặc Huỷ buổi ở mục Buổi sắp tới.', 'A student has booked this slot. Use Change tutor or Cancel lesson under Upcoming.', 'Thông báo nhỏ', 'Chạm ô có học viên'],
  'ad.slots_pending_hint': ['Tutor đang xin huỷ giờ này. Duyệt hoặc từ chối ở tab AVAILABILITY rồi mới mở, đóng được.', 'The tutor has asked to cancel this slot. Approve or decline the request in the AVAILABILITY tab first.', 'Dòng trong hộp', 'Chạm ô chờ duyệt huỷ'],
  'ad.slots_row': ['Mở dòng trong Sheets', 'Open row in Sheets', 'Link trong hộp và trong danh sách lỗi', 'Ô chờ duyệt huỷ'],
  'ad.upcoming_title': ['Sắp tới', 'Upcoming', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.no_upcoming': ['Không có buổi sắp tới.', 'No upcoming lessons.', 'Ô trống mục Sắp tới', 'Không có buổi sắp tới'],
  'ad.history_title': ['Lịch sử (30 buổi gần nhất)', 'History (last 30 lessons)', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.related_notifs': ['Thông báo liên quan', 'Related notifications', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.devices_title': ['Thiết bị đang đăng nhập', 'Logged-in devices', 'Tiêu đề mục ở trang một người', 'Luôn hiện'],
  'ad.kick_btn': ['Thoát mọi thiết bị của {name}', 'Log {name} out everywhere', 'Nút đỏ ở mục thiết bị', 'Người đó còn phiên đăng nhập'],
  'ad.kick_note': ['Dùng khi mất điện thoại, nghỉ việc, hoặc thấy đăng nhập lạ. Khoá hẳn tài khoản: đặt status DISABLED trong USERS (job mỗi giờ huỷ phiên còn sót).', 'Use this if someone loses their phone, leaves the team or has a login you don\'t recognise. To block the account for good, set status to DISABLED in USERS. Any remaining logins end within the hour.', 'Dòng nhỏ dưới nút đỏ', 'Người đó còn phiên đăng nhập'],
  'ad.kick_q': ['Thoát mọi thiết bị của {name}?', 'Log {name} out everywhere?', 'Tiêu đề hộp hỏi', 'Bấm nút đỏ'],
  'ad.kick_q_note': ['Người này phải xin link đăng nhập mới.', 'They\'ll need a new login link to get back in.', 'Dòng nhỏ trong hộp hỏi', 'Bấm nút đỏ'],
  'ad.kick_yes': ['Thoát hết', 'Log out everywhere', 'Nút xác nhận trong hộp hỏi', 'Bấm nút đỏ'],
  'ad.kicked_n': ['Đã thoát {n} thiết bị', '{n} {n:device|devices} logged out', 'Thông báo nhỏ', 'Sau khi thoát mọi thiết bị'],
  'ad.st.awaiting': ['Chờ tutor xác nhận', 'Awaiting tutor', 'Nhãn tròn ở mỗi buổi (trang admin)', 'Buổi đã diễn ra, tutor chưa chọn kết quả'],
  'ad.st.CONFIRMED': ['Xác nhận', 'Confirmed', 'Nhãn tròn ở mỗi buổi', 'Buổi đã đặt'], 'ad.st.PENDING_REASSIGN': ['Chờ đổi tutor', 'Needs a tutor', 'Nhãn tròn ở mỗi buổi', 'Tutor xin huỷ, chờ admin xếp người thay'],
  'ad.st.COMPLETED': ['Hoàn thành', 'Completed', 'Nhãn tròn ở mỗi buổi', 'Buổi đã học'], 'ad.st.STUDENT_ABSENT': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student no-show / tech issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo học viên vắng hoặc lỗi kỹ thuật phía học viên'],
  'ad.st.TECH_ISSUE': ['Vấn đề kỹ thuật', 'Tech issue', 'Nhãn tròn ở mỗi buổi', 'Tutor báo lỗi kỹ thuật'], 'ad.st.TUTOR_ABSENT': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor no-show / tech issue', 'Nhãn tròn ở mỗi buổi', 'Tutor, học viên hoặc admin ghi lỗi phía tutor'],
  'ad.st.DISPUTED': ['Đang xem xét', 'Under review', 'Nhãn tròn ở mỗi buổi (trang admin)', 'Học viên và tutor ghi khác nhau, chờ admin quyết định'],
  'ad.st.AUTO_DONE': ['Hoàn thành, không lương: không cập nhật kết quả', 'Completed, unpaid: result not confirmed', 'Nhãn tròn ở mỗi buổi (trang admin)', 'Hết hạn tutor chọn kết quả'],
  'ad.st.CANCELLED_STUDENT': ['Huỷ bởi học viên', 'Cancelled by student', 'Nhãn tròn ở mỗi buổi', 'Học viên huỷ'], 'ad.st.CANCELLED_TUTOR': ['Huỷ bởi tutor', 'Cancelled by tutor', 'Nhãn tròn ở mỗi buổi', 'Tutor huỷ được duyệt'],
  'ad.st.CANCELLED_ADMIN': ['Huỷ bởi admin', 'Cancelled by admin', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ'],
  'ad.st.NOT_COMPLETED': ['Không hoàn thành', 'Not completed', 'Nhãn tròn ở mỗi buổi', 'Tutor không chọn kết quả quá RESULT_EXPIRE_AFTER_HOURS giờ: không lương'],
  'ad.st.overdue': ['Quá hạn xác nhận', 'Confirmation overdue', 'Nhãn đỏ ở buổi trong danh sách Chờ tutor xác nhận', 'Quá RESULT_NOTICE_AFTER_HOURS giờ sau giờ học'],
  'ad.st.CANCELLED_LATE': ['Huỷ muộn', 'Late cancellation', 'Nhãn tròn ở mỗi buổi', 'Admin huỷ từ 15:00 hôm trước: trừ lượt, không bù'],
  'ad.details_btn': ['Chi tiết {id}', 'View {id}', 'Nút nhỏ ở mỗi buổi', 'Mọi danh sách buổi'],
  'ad.cancel_btn': ['Huỷ', 'Cancel', 'Nút đỏ nhỏ ở mỗi buổi sắp tới', 'Buổi chưa bắt đầu'],
  'ad.cancel_this': ['Huỷ buổi này', 'Cancel lesson', 'Nút đỏ trong hộp chi tiết buổi', 'Buổi chưa bắt đầu'],
  'ad.cancel_q': ['Huỷ buổi {id}?', 'Cancel lesson {id}?', 'Tiêu đề hộp hỏi huỷ', 'Bấm Huỷ'],
  'ad.cancel_note': ['Huỷ trước hạn huỷ, hoặc buổi đang chờ tutor: học viên không bị trừ lượt. Huỷ sau hạn là Huỷ muộn, học viên BỊ TRỪ LƯỢT.', 'Before the cancellation deadline, or while the lesson still needs a tutor, the student keeps their lesson credit. After it, this is a late cancellation and the student LOSES the credit.', 'Dòng nhỏ trong hộp hỏi huỷ', 'Bấm Huỷ mà chưa biết hạn của buổi'],
  'ad.cancel_now': ['Huỷ bây giờ (trước {t}): học viên không bị trừ lượt.', 'Cancelling now, before {t}: the student keeps their lesson credit.', 'Dải xanh trong hộp hỏi huỷ. {t}: hạn huỷ', 'Bấm Huỷ trước hạn huỷ'],
  'ad.cancel_late': ['Đã qua hạn huỷ {t}: tính là Huỷ muộn, học viên BỊ TRỪ LƯỢT.', 'The cancellation deadline ({t}) has passed. This is a late cancellation and the student LOSES the lesson credit.', 'Dải đỏ trong hộp hỏi huỷ. {t}: hạn huỷ', 'Bấm Huỷ sau hạn huỷ'],
  'ad.cancel_stuck': ['Buổi đang chờ tutor: học viên không bị trừ lượt.', 'This lesson still needs a tutor, so the student keeps their lesson credit.', 'Dải xanh trong hộp hỏi huỷ', 'Huỷ buổi đang chờ đổi tutor'],
  'ad.cancel_changed': ['Chưa huỷ: hạn huỷ vừa thay đổi. Xem lại rồi xác nhận.', 'Nothing was cancelled because the deadline status changed. Check again and confirm.', 'Thông báo nhỏ', 'Qua hạn huỷ trong lúc hộp hỏi đang mở'],
  'ad.cancel_reason_label': ['Lý do (ghi vào Sheets và email gửi học viên, tutor)', 'Reason (saved in Sheets and emailed to the student and tutor)', 'Nhãn ô lý do trong hộp hỏi huỷ', 'Bấm Huỷ'],
  'ad.cancel_reason_default': ['Admin huỷ', 'Cancelled by admin', 'Chữ có sẵn trong ô lý do', 'Bấm Huỷ'],
  'ad.cancel_yes': ['Huỷ buổi này', 'Cancel lesson', 'Nút đỏ xác nhận trong hộp hỏi', 'Bấm Huỷ'],
  'ad.keep': ['Giữ lại', 'Keep lesson', 'Nút giữ buổi trong hộp hỏi', 'Bấm Huỷ'],
  'ad.cancelling_btn': ['Đang huỷ...', 'Cancelling...', 'Chữ trên nút trong lúc huỷ', 'Đang huỷ'],
  'ad.cancelling': ['Đang huỷ {id}...', 'Cancelling {id}...', 'Thông báo nhỏ', 'Đang huỷ'],
  'ad.cancelled': ['Đã huỷ {id}', '{id} cancelled', 'Thông báo nhỏ', 'Huỷ xong'],
  'ad.cancel_fail': ['Chưa huỷ được.', 'We couldn\'t cancel that. Please try again.', 'Thông báo nhỏ', 'Huỷ lỗi mà máy chủ không gửi câu báo'],
  'ad.cancel_already': ['Buổi {id} đã được huỷ trước đó ({status}).', 'Lesson {id} has already been cancelled ({status}).', 'Thông báo nhỏ. {status}: trạng thái huỷ', 'Huỷ một buổi đã huỷ (hai admin cùng bấm)'],
  'ad.cancel_started': ['Buổi đã bắt đầu: xử lý ở cột admin_action của tab BOOKINGS (Vắng tutor / Lỗi kỹ thuật tutor, Hoàn thành...).', 'This lesson has already started. Use the admin_action column in the BOOKINGS tab instead.', 'Thông báo nhỏ', 'Huỷ một buổi đã bắt đầu'],
  'ad.cancel_reason_x': ['Lý do huỷ: {r}', 'Reason for cancelling: {r}', 'Dòng nhỏ trong hộp chi tiết buổi', 'Buổi đã huỷ'],
  'ad.student': ['Học viên', 'Student', 'Trong hộp chi tiết buổi', 'Bấm Chi tiết'], 'ad.tutor': ['Tutor', 'Tutor', 'Trong hộp chi tiết buổi', 'Bấm Chi tiết'],
  'ad.join_meet': ['Vào phòng Meet', 'Join Meet', 'Nút trong hộp chi tiết buổi', 'Buổi có link Meet và chưa huỷ'],
  'ad.open_bookings_row': ['Mở dòng BOOKINGS', 'Open row in BOOKINGS', 'Nút trong hộp chi tiết buổi', 'Luôn hiện'],
  'ad.bookfor_title': ['Đặt thay {name}', 'Book for {name}', 'Tiêu đề trang đặt thay', 'Bấm Đặt thay'],
  'ad.bookfor_blocked': ['Đặt thay sẽ không thành công cho tới khi xử lý xong.', 'You won\'t be able to book until this is sorted.', 'Sau câu báo vàng ở trang đặt thay', 'Học viên chưa có gói dùng được hoặc đang khoá'],
  'ad.bookfor_note': ['Bỏ qua hạn đặt. Vẫn giữ: 1 buổi mỗi ngày, hạn và số buổi của gói, slot đã khoá, trùng giờ của tutor. Học viên và tutor nhận email như khi tự đặt.', 'You can book past the usual deadline. The other rules still apply: 1 lesson a day, package dates and lesson credits, locked slots and tutor clashes. The student and tutor get the usual emails.', 'Chú thích đầu trang đặt thay', 'Trang đặt thay'],
  'ad.has_lesson': ['Đã có buổi', 'Already booked', 'Nhãn xanh ở ngày', 'Học viên đã có buổi ngày đó'],
  'ad.free_n': ['{n} giờ trống', '{n} open', 'Chữ nhỏ ở mỗi ngày', 'Trang đặt thay'],
  'ad.no_free_slots': ['Không còn slot trống nào có tutor mở.', 'No tutors have open slots right now.', 'Ô trống của trang đặt thay', 'Không có slot nào'],
  'ad.chosen': ['Đã chọn', 'Selected', 'Tiêu đề khung giờ đã chọn', 'Đã chọn ít nhất một giờ'],
  'ad.auto_pick': ['Tự chọn theo luật ({name})', 'Best match ({name})', 'Lựa chọn đầu trong ô chọn tutor', 'Đã chọn một giờ'],
  'ad.tutor_load': ['{name} · tuần này {n} buổi', '{name} · {n} {n:lesson|lessons} this week', 'Mỗi tutor trong ô chọn tutor', 'Đã chọn một giờ'],
  'ad.book_n': ['Đặt {n} buổi', 'Book {n} {n:lesson|lessons}', 'Nút đặt', 'Đã chọn ít nhất một giờ'],
  'ad.booking_now': ['Đang đặt...', 'Booking...', 'Chữ trên nút trong lúc đặt', 'Đang đặt'],
  'ad.booked_n': ['Đã đặt {n} buổi', '{n} {n:lesson|lessons} booked', 'Tiêu đề hộp kết quả', 'Đặt xong, có buổi thành công'],
  'ad.booked_none': ['Chưa đặt được buổi nào', 'Nothing was booked', 'Tiêu đề hộp kết quả', 'Mọi buổi đều bị từ chối'],
  // ── Trang quản trị 8.1.11: Tổng quan, thao tác, Báo cáo, bộ lọc thông báo (AdminWeb.gs, ui/Admin.html) ──
  'ad.tab_overview': ['Tổng quan', 'Overview', 'Tab đầu tiên', 'Luôn hiện'],
  'ad.tab_report': ['Báo cáo', 'Reports', 'Tab Báo cáo', 'Luôn hiện'],
  'ad.overview_title': ['Tổng quan', 'Overview', 'Tiêu đề trang đầu', 'Luôn hiện'],
  'ad.updated_at': ['Số liệu lúc {t}', 'Updated {t}', 'Cạnh tiêu đề trang đầu', 'Luôn hiện'],
  'ad.todo_title': ['Việc đang chờ ({n})', 'To do ({n})', 'Tiêu đề danh sách việc ở trang đầu', 'Luôn hiện'],
  'ad.todo_none': ['Không có việc nào đang chờ admin.', 'You\'re all caught up.', 'Danh sách việc ở trang đầu', 'Không có việc chờ'],
  'ad.todo_more': ['Xem thêm {n} việc', 'Show {n} more', 'Nút dưới danh sách việc', 'Có hơn 6 việc'],
  'ad.unread_other': ['Thông báo chưa đọc khác, chưa nằm trong danh sách trên: {list}. Bấm để xem.', 'Other unread notifications: {list}. Tap to view.', 'Thẻ cuối danh sách việc', 'Có thông báo Khẩn hoặc Cần xử lý chưa đọc không gắn với việc nào trong danh sách'],
  'ad.task.REGISTRATION': ['Đăng ký chờ duyệt', 'New sign-up to approve', 'Tiêu đề thẻ việc', 'Có đăng ký chưa xử lý'],
  'ad.task.TUTOR_CANCEL': ['Tutor xin huỷ', 'Tutor wants to cancel', 'Tiêu đề thẻ việc', 'Có yêu cầu xin huỷ đang chờ'],
  'ad.task.STUCK': ['Buổi chưa có tutor', 'Lesson needs a tutor', 'Tiêu đề thẻ việc', 'Buổi kẹt ở Chờ đổi tutor'],
  'ad.task.TECH': ['Buổi kỹ thuật chưa chọn lỗi', 'Tech issue: decide who\'s responsible', 'Tiêu đề thẻ việc', 'Buổi Vấn đề kỹ thuật chưa chọn lỗi'],
  'ad.task.WAITING': ['Buổi xong chưa có kết quả', 'Lesson has no result yet', 'Tiêu đề thẻ việc', 'Tutor chưa chọn kết quả'],
  'ad.task.NOT_COMPLETED': ['Buổi Không hoàn thành', 'Lesson not completed', 'Tiêu đề thẻ việc', 'Buổi Không hoàn thành chưa xử lý'],
  'ad.task.DISPUTE': ['Buổi đang xem xét', 'Lessons under review', 'Tiêu đề thẻ việc', 'Học viên và tutor ghi khác nhau, lương tạm giữ'],
  'ad.do.REGISTRATION': ['Duyệt trong Sheets', 'Review in Sheets', 'Nút chính trên thẻ việc', 'Thẻ đăng ký'],
  'ad.do.TUTOR_CANCEL': ['Quyết định', 'Review', 'Nút chính trên thẻ việc và trong thông báo xin huỷ', 'Yêu cầu xin huỷ'],
  'ad.do.STUCK': ['Đổi tutor', 'Change tutor', 'Nút chính trên thẻ việc', 'Buổi chưa có tutor'],
  'ad.do.TECH': ['Chọn lỗi', 'Decide', 'Nút chính trên thẻ việc', 'Buổi kỹ thuật'],
  'ad.do.WAITING': ['Chọn kết quả', 'Choose result', 'Nút chính trên thẻ việc và dòng buổi hôm nay', 'Buổi chưa có kết quả'],
  'ad.do.NOT_COMPLETED': ['Xử lý', 'Resolve', 'Nút chính trên thẻ việc', 'Buổi Không hoàn thành'],
  'ad.do.DISPUTE': ['Quyết định', 'Review', 'Nút chính trên thẻ việc', 'Buổi đang xem xét'],
  'ad.urg.overdue': ['Quá hạn', 'Overdue', 'Nhãn độ gấp trên thẻ việc', 'Đã quá hạn chót'],
  'ad.urg.today': ['Trong 24 giờ', 'Within 24 hr', 'Nhãn độ gấp trên thẻ việc', 'Hạn chót trong 24 giờ tới'],
  'ad.due.auto_reject': ['Tự từ chối lúc {t}', 'Auto-declines at {t}', 'Dòng hạn chót trên thẻ việc', 'Yêu cầu xin huỷ'],
  'ad.due.lesson': ['Giờ học {t}', 'Lesson starts {t}', 'Dòng hạn chót trên thẻ việc', 'Buổi chưa có tutor'],
  'ad.due.result': ['Hạn tutor chọn kết quả: {t}', 'Tutor has until {t} to confirm', 'Dòng hạn chót trên thẻ việc', 'Buổi chưa có kết quả'],
  'ad.due.tech': ['Chốt tạm lỗi tutor lúc {t}', 'Counts as a tutor tech issue from {t}', 'Dòng hạn chót trên thẻ việc', 'Buổi kỹ thuật'],
  'ad.since': ['Chờ từ {t}', 'Waiting since {t}', 'Dòng dưới thẻ việc', 'Đăng ký, buổi chưa có kết quả'],
  'ad.details_short': ['Chi tiết', 'Details', 'Nút trên thẻ việc', 'Thẻ việc về một buổi'],
  'ad.sheet_short': ['Sheets', 'Sheets', 'Nút mở đúng dòng trong Sheets', 'Thẻ việc'],
  'ad.today_none': ['Hôm nay không có buổi nào.', 'No lessons today.', 'Mục Buổi hôm nay ở trang đầu', 'Không có buổi'],
  'ad.phase.upcoming': ['Sắp tới', 'Upcoming', 'Nhãn buổi trong dòng thời gian', 'Buổi chưa bắt đầu'],
  'ad.phase.live': ['Đang học', 'Happening now', 'Nhãn buổi trong dòng thời gian', 'Buổi đang diễn ra'],
  'ad.phase.waiting': ['Chờ kết quả', 'Awaiting result', 'Nhãn buổi trong dòng thời gian', 'Buổi xong chưa có kết quả'],
  'ad.chart_title': ['Buổi học theo ngày', 'Lessons by day', 'Tiêu đề biểu đồ', 'Trang đầu'],
  'ad.chart_range': ['Khoảng ngày của biểu đồ', 'Chart period', 'Đọc cho trình đọc màn hình', 'Trang đầu'],
  'ad.days_n': ['{n} ngày', '{n} {n:day|days}', 'Nút chọn khoảng biểu đồ', 'Trang đầu'],
  'ad.chart_open': ['Bấm để mở danh sách buổi của ngày này.', 'Tap to see this day\'s lessons.', 'Đọc cho trình đọc màn hình ở mỗi cột', 'Trang đầu'],
  'ad.chart_table': ['Xem dạng bảng', 'View as table', 'Dưới biểu đồ', 'Trang đầu'],
  'ad.k_date': ['Ngày', 'Date', 'Cột ngày của bảng số dưới biểu đồ', 'Trang đầu'],
  'ad.grp.done': ['Đã xong', 'Completed', 'Chú thích biểu đồ', 'Buổi Hoàn thành'],
  'ad.grp.booked': ['Đã đặt', 'Booked', 'Chú thích biểu đồ', 'Buổi chưa tới giờ kết thúc'],
  'ad.grp.waiting': ['Chưa có kết quả', 'Awaiting result', 'Chú thích biểu đồ', 'Buổi đã xong chưa có kết quả, Không hoàn thành'],
  'ad.grp.issue': ['Vắng, lỗi', 'No-show / tech issue', 'Chú thích biểu đồ', 'Vắng học viên, vắng tutor, kỹ thuật'],
  'ad.grp.cancelled': ['Đã huỷ', 'Cancelled', 'Chú thích biểu đồ', 'Mọi kiểu huỷ'],
  'ad.lessons_day': ['Buổi ngày {d} ({n})', 'Lessons on {d} ({n})', 'Tiêu đề danh sách khi bấm một cột biểu đồ', 'Trang đầu'],
  'ad.month_title': ['Tháng {m}', 'Summary for {m}', 'Tiêu đề số liệu tháng', 'Trang đầu'],
  'ad.open_report': ['Mở báo cáo', 'View report', 'Nút cạnh số liệu tháng', 'Trang đầu'],
  'ad.m_total': ['Buổi trong tháng (chưa tính {c} buổi huỷ)', 'Lessons this month (plus {c} cancelled)', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_done': ['Đã hoàn thành', 'Completed', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_upcoming': ['Đã đặt, chưa học', 'Still to come', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_payable': ['Buổi tính lương · {a}', 'Paid lessons · {a}', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_unusual': ['Buổi bất thường (vắng, lỗi, huỷ)', 'No-shows, tech issues and cancellations', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.m_waiting': ['Chưa có kết quả', 'Awaiting result', 'Ô số liệu tháng', 'Trang đầu'],
  'ad.act_btn': ['Xử lý', 'Resolve', 'Nút trên dòng buổi học', 'Buổi đã qua giờ còn việc làm được'],
  'ad.act_this': ['Xử lý buổi này', 'Resolve lesson', 'Nút trong hộp chi tiết buổi', 'Buổi còn việc làm được'],
  'ad.act_title': ['Xử lý buổi học', 'Resolve lesson', 'Tiêu đề hộp chọn việc', 'Bấm Xử lý'],
  'ad.act_cancel_title': ['Yêu cầu xin huỷ của tutor', 'Tutor\'s cancellation request', 'Tiêu đề hộp quyết định', 'Bấm Quyết định'],
  'ad.act_tutor': ['Tutor nhận buổi (đang trống giờ này)', 'New tutor (only those free at this time)', 'Ô chọn tutor trong hộp xác nhận', 'Đổi tutor, chỉ định tutor thay'],
  'ad.act_note': ['Ghi chú (không bắt buộc), lưu vào admin_note và báo cáo lương', 'Note (optional, saved to admin_note and the payroll report)', 'Ô nhập trong hộp xác nhận', 'Xử lý một buổi hoặc yêu cầu xin huỷ'],
  'ad.auto_any': ['Hệ thống tự chọn', 'Choose for me', 'Lựa chọn đầu của ô chọn tutor', 'Đổi tutor'],
  'ad.act_busy': ['Đang xử lý {id}...', 'Updating {id}...', 'Thông báo nhỏ', 'Đang gửi thao tác'],
  'ad.act_done': ['Đã xử lý {id}.', '{id} updated.', 'Thông báo nhỏ', 'Thao tác thành công'],
  'ad.act_cancelled': ['Không còn tutor trống: buổi {id} đã HUỶ, không trừ buổi của học viên. Đã gửi email báo huỷ.', 'No tutors were free, so lesson {id} has been CANCELLED. The student keeps their lesson credit, and everyone has been emailed.', 'Thông báo nhỏ', 'Đổi tutor hoặc duyệt xin huỷ mà không còn ai trống'],
  'ad.act_resulted': ['Giờ này đã có buổi {id} được ghi kết quả trả lương nên chỉ từ chối được (hoặc ghi Vắng tutor / Lỗi kỹ thuật tutor cho buổi đó trước).', 'Lesson {id} in this slot already has a paid result, so you can only decline. To approve, first mark that lesson as tutor no-show / tech issue.', 'Cảnh báo trong hộp quyết định', 'Giờ xin huỷ đã có kết quả'],
  'ad.no_student': ['chưa có học viên', 'no student yet', 'Hộp quyết định yêu cầu huỷ', 'Giờ chưa có học viên'],
  'ad.confirm_q': ['Xác nhận: {x}?', 'Confirm: {x}?', 'Tiêu đề hộp xác nhận', 'Chọn một việc'],
  'ad.confirm_yes': ['Xác nhận', 'Confirm', 'Nút trong hộp xác nhận', 'Chọn một việc'],
  'ad.confirm_again': ['Cần xác nhận lần nữa', 'Please confirm once more', 'Tiêu đề hộp xác nhận lần hai', 'Ghi Vắng tutor đè lên buổi đã có kết quả'],
  'ad.confirm_change_yes': ['Đổi kết quả', 'Change result', 'Nút ở hộp xác nhận lần hai', 'Đổi kết quả của buổi đã có kết quả'],
  'ad.confirm_again_yes': ['Ghi đè, tutor mất lương buổi này', 'Change it, tutor goes unpaid', 'Nút trong hộp xác nhận lần hai', 'Ghi Vắng tutor đè lên kết quả'],
  'ad.ch.COMPLETE': ['Hoàn thành', 'Completed', 'Lựa chọn xử lý', 'Buổi đã bắt đầu, chưa có kết quả'],
  'ad.ch.ABSENT_STUDENT': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student no-show / tech issue', 'Lựa chọn xử lý', 'Buổi đã bắt đầu, chưa có kết quả'],
  'ad.ch.ABSENT_TUTOR': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor no-show / tech issue', 'Lựa chọn xử lý', 'Buổi đã bắt đầu'],
  'ad.ch.REASSIGN': ['Đổi tutor', 'Change tutor', 'Lựa chọn xử lý', 'Buổi chưa bắt đầu'],
  'ad.ch.AUTO': ['Duyệt, tự chọn tutor thay', 'Approve and find cover for me', 'Lựa chọn quyết định xin huỷ', 'Giờ đã có học viên'],
  'ad.ch.ASSIGN': ['Duyệt, chỉ định tutor thay', 'Approve and choose cover', 'Lựa chọn quyết định xin huỷ', 'Giờ đã có học viên và có tutor trống'],
  'ad.ch.CANCEL': ['Duyệt, huỷ buổi', 'Approve and cancel the lesson', 'Lựa chọn quyết định xin huỷ', 'Giờ đã có học viên'],
  'ad.ch.REJECT': ['Từ chối', 'Decline', 'Lựa chọn quyết định xin huỷ', 'Mọi yêu cầu'],
  'ad.ch.SLOT': ['Duyệt, huỷ giờ', 'Approve and remove the slot', 'Lựa chọn quyết định xin huỷ', 'Giờ chưa có học viên'],
  'ad.ch_current': ['giữ nguyên', 'keep', 'Sau tên lựa chọn lỗi', 'Buổi đã chọn lỗi này'],
  'ad.cq.title': ['Hậu quả', 'What happens', 'Dòng trên danh sách hậu quả', 'Hộp xác nhận'],
  'ad.cq.pay_yes': ['Tutor được tính lương buổi này ({a}).', 'The tutor gets paid for this lesson ({a}).', 'Hộp xác nhận', 'Kết quả có lương'],
  'ad.cq.pay_no': ['Tutor không được tính lương buổi này.', 'The tutor doesn\'t get paid for this lesson.', 'Hộp xác nhận', 'Kết quả không lương'],
  'ad.cq.pay_lost': ['Buổi này đang được tính lương: tutor sẽ MẤT lương buổi này.', 'This lesson is currently paid. The tutor will LOSE that pay.', 'Hộp xác nhận', 'Đổi từ có lương sang không lương'],
  'ad.cq.pay_gain': ['Buổi này đang không có lương: tutor sẽ ĐƯỢC tính lương lại.', 'This lesson is currently unpaid. The tutor will now get paid.', 'Hộp xác nhận', 'Đổi từ không lương sang có lương'],
  'ad.cq.deduct_yes': ['Học viên bị trừ 1 lượt.', 'The student uses 1 lesson credit.', 'Hộp xác nhận', 'Kết quả trừ lượt'],
  'ad.cq.deduct_no': ['Học viên không bị trừ lượt.', 'The student keeps their lesson credit.', 'Hộp xác nhận', 'Kết quả không trừ lượt'],
  'ad.cq.deduct_back': ['Lượt đã trừ cho buổi này được trả lại học viên.', 'The student gets their lesson credit back.', 'Hộp xác nhận', 'Đổi từ trừ lượt sang không trừ'],
  'ad.cq.over': ['CHÚ Ý: học viên đã dùng lượt được trả để đặt buổi khác. Đổi xong, gói vượt {n} buổi so với số lượt. Buổi đã đặt không tự huỷ: hãy trao đổi với học viên.', 'HEADS UP: the student has already used that credit for another lesson, so this change puts their package over its limit by {n}. We won\'t cancel anything automatically, so please talk to the student.', 'Hộp xác nhận', 'Trừ lượt lại khi gói đã hết lượt'],
  'ad.cq.comp_yes': ['Buổi được bù: gói của học viên được cộng ngày theo luật bù (khi ngày bắt đầu đã chốt).', 'The student gets a make-up lesson. Extra days are added to their package under the usual rules, once its start date is set.', 'Hộp xác nhận', 'Kết quả được bù'],
  'ad.cq.comp_no': ['Không cộng ngày bù.', 'No extra days are added.', 'Hộp xác nhận', 'Kết quả không được bù'],
  'ad.cq.comp_back': ['Ngày bù đã cộng trước đó cho buổi này được rút lại.', 'The extra days added for this lesson are taken back.', 'Hộp xác nhận', 'Đổi từ được bù sang không bù'],
  'ad.cq.comp_kept': ['KHÔNG rút {n} ngày bù đã cộng, vì học viên đã đặt buổi {x} trong những ngày đó. Bạn sẽ nhận thông báo để quyết định.', 'The extra days already added ({n}) will NOT be taken back, because the student has booked {x} in that time. We\'ll notify you so you can decide.', 'Hộp xác nhận', 'Hết được bù nhưng học viên đã đặt vào ngày bù'],
  'ad.cq.comp_none': ['Buổi này chưa được cộng ngày bù nào nên không có gì để rút.', 'No extra days were added for this lesson, so there\'s nothing to take back.', 'Hộp xác nhận', 'Hết được bù mà chưa từng cộng ngày'],
  'ad.cq.end': ['Hạn gói: {a} thành {b}.', 'Package end date moves from {a} to {b}.', 'Hộp xác nhận', 'Kết quả làm đổi hạn gói'],
  'ad.cq.start_moved': ['Ngày bắt đầu gói dời từ {a} sang {b}, như khi ghi đúng ngay từ đầu.', 'Package start date moves from {a} to {b}, as if this had been the result all along.', 'Hộp xác nhận', 'Đổi kết quả của buổi quyết định ngày bắt đầu gói'],
  'ad.cq.start_cleared': ['Gói trở về CHƯA bắt đầu (trước đó bắt đầu {a}). Gói bắt đầu lại từ buổi kế tiếp.', 'The package goes back to NOT STARTED (it began on {a}). It\'ll start again with the next lesson.', 'Hộp xác nhận', 'Buổi duy nhất quyết định ngày bắt đầu không còn tính'],
  'ad.cq.start_kept': ['CHÚ Ý: ngày bắt đầu gói ({d}) KHÔNG dời theo kết quả mới, vì gói đã hết hạn lâu, gói sau đã chạy, hoặc gói này không còn buổi nào tính lượt mà gói sau đang chờ. Học viên bị mất ngày thì cộng tay ở cột comp_days_admin, tab STUDENT_PACKAGES.', 'HEADS UP: the package start date ({d}) will NOT change. Either the package ended a while ago, the next one has already started, or this one has no counted lessons left and the next is waiting. If the student loses days, add them yourself in the comp_days_admin column of the STUDENT_PACKAGES tab.', 'Hộp xác nhận', 'Đổi kết quả của buổi quyết định ngày bắt đầu gói'],
  'ad.cq.reassign_pay': ['Buổi chuyển cho tutor mới, lương tính cho tutor mới, lượt của học viên không đổi. Nếu để hệ thống chọn mà lúc đó không còn ai trống, buổi bị huỷ và được bù.', 'The lesson and its pay move to the new tutor. Nothing changes for the student\'s lesson credits. If you let us choose and no one is free, the lesson is cancelled and the student gets a make-up lesson.', 'Hộp xác nhận', 'Đổi tutor'],
  'ad.cq.lesson_cancelled': ['Buổi học bị huỷ.', 'The lesson is cancelled.', 'Hộp xác nhận', 'Lựa chọn làm huỷ buổi'],
  'ad.cq.slot_blocked': ['Giờ này của tutor bị khoá, không ai đặt lại được.', 'The tutor\'s slot is locked, so no one can book it again.', 'Hộp xác nhận', 'Duyệt yêu cầu xin huỷ'],
  'ad.cq.slot_only': ['Giờ này chưa có học viên: chỉ huỷ giờ dạy.', 'No one has booked this slot, so we\'ll just remove it.', 'Hộp xác nhận', 'Duyệt yêu cầu ở giờ trống'],
  'ad.cq.reject': ['Tutor vẫn dạy như cũ, giờ mở lại bình thường. Lương và lượt không đổi.', 'The tutor still teaches and the slot goes back to normal. Pay and lesson credits don\'t change.', 'Hộp xác nhận', 'Từ chối yêu cầu xin huỷ'],
  'ad.cq.mark_done': ['Chỉ đánh dấu đã xem: trạng thái, lương và lượt không đổi.', 'This only marks it as handled. Status, pay and lesson credits don\'t change.', 'Hộp xác nhận', 'Đã xử lý (giữ nguyên)'],
  'ad.cq.auto_keep': ['Buổi tự hoàn thành: giữ nguyên thì tutor vẫn KHÔNG được tính lương. Muốn trả lương: mở lại buổi này, chọn Hoàn thành lần nữa và xác nhận.', 'This lesson was completed automatically. If you keep it, the tutor still isn\'t paid. To pay the tutor, open the lesson again, choose Completed and confirm.', 'Hộp xác nhận', 'Giữ nguyên buổi tự hoàn thành đang xem xét'],
  'ad.cq.dispute_keep': ['Giữ nguyên trạng thái và lượt, hết tạm giữ lương buổi này.', 'The status and lesson credits stay the same, and the pay on hold is released.', 'Hộp xác nhận', 'Đã xử lý (giữ nguyên) ở buổi đang xem xét'],
  'ad.open_sheet': ['Mở Google Sheet', 'Open Google Sheets', 'Cuối thanh trái (máy tính)', 'Luôn hiện'],
  'ad.role_admin': ['Quản trị', 'Admin', 'Dòng dưới tên ở góc trên', 'Màn hình máy tính'],
  'ad.hero_eyebrow': ['Việc đang chờ', 'Your to-do list', 'Khung lớn đầu Tổng quan', 'Luôn hiện'],
  'ad.hero_title': ['{n} việc cần bạn xử lý', '{n} {n:thing needs|things need} your attention', 'Khung lớn đầu Tổng quan', 'Còn việc'],
  'ad.hero_none': ['Không còn việc nào chờ bạn', 'You\'re all caught up', 'Khung lớn đầu Tổng quan', 'Hết việc'],
  'ad.hero_first': ['Xử lý việc đầu tiên', 'Start with the first', 'Nút trong khung lớn', 'Còn việc'],
  'ad.hero_regs': ['Mở tab đăng ký', 'View sign-ups', 'Ô đăng ký chờ duyệt', 'Luôn hiện'],
  'ad.hero_cancels': ['Mở tab giờ dạy', 'View requests', 'Ô tutor xin huỷ', 'Luôn hiện'],
  'ad.kpi.done': ['Hoàn thành tháng {m}', 'Completed · month {m}', 'Ô số liệu', 'Luôn hiện'],
  'ad.dispute_item': ['Hai bên báo khác nhau', 'Student and tutor disagree', 'Tiêu đề thẻ việc', 'Buổi đang xem xét'],
  'ad.see_all': ['Xem tất cả', 'See all', 'Nút ở khối Buổi hôm nay', 'Hôm nay có buổi'],
  'ad.with_tutor': ['với {name}', 'with {name}', 'Dòng dưới tên học viên ở buổi hôm nay', 'Hôm nay có buổi'],
  'ad.m_pay': ['Lương tạm tính · {n} buổi tính lương', 'Estimated pay · {n} paid {n:lesson|lessons}', 'Khối số liệu tháng', 'Luôn hiện'],
  'ad.said_title': ['Hai bên đã ghi', 'What each side said', 'Hộp chi tiết và hộp xử lý buổi', 'Học viên có báo buổi đó'],
  'ad.said_student': ['Học viên: {x}', 'Student: {x}', 'Hộp chi tiết và hộp xử lý buổi', 'Học viên có báo'],
  'ad.said_tutor': ['Tutor: {x}', 'Tutor: {x}', 'Hộp chi tiết và hộp xử lý buổi', 'Học viên có báo'],
  'ad.said.TUTOR_FAULT': ['Vắng tutor / Lỗi kỹ thuật tutor', 'Tutor no-show / tech issue', 'Câu học viên hoặc tutor đã ghi', 'Ghi lỗi phía tutor'],
  'ad.said.STUDENT_FAULT': ['Vắng học viên / Lỗi kỹ thuật học viên', 'Student no-show / tech issue', 'Câu học viên hoặc tutor đã ghi', 'Ghi lỗi phía học viên'],
  'ad.said.APPEAL': ['Kháng cáo: không phải lỗi học viên', 'Appeal: says it wasn\'t their side', 'Câu học viên đã ghi', 'Học viên kháng cáo'],
  'ad.said.APPEAL_DONE': ['Kháng cáo: không đồng ý với kết quả Hoàn thành', 'Appeal: disagrees that the lesson was completed', 'Câu học viên đã ghi', 'Học viên kháng cáo buổi Hoàn thành'],
  'ad.said.COMPLETED': ['Hoàn thành', 'Completed', 'Câu tutor đã ghi', 'Tutor chọn Hoàn thành'],
  'ad.said.none': ['chưa trả lời', 'no reply yet', 'Câu của tutor', 'Tutor chưa chọn'],
  'ad.people_sub': ['{n} người, xếp theo tên', '{n} {n:person|people}, sorted by name', 'Dòng dưới tiêu đề Tutor, Học viên', 'Đã tải danh sách'],


  'ad.job.low': ['Sắp hết gói', 'Ending soon', 'Nút lọc học viên theo việc', 'Gói sắp hết buổi hoặc hết ngày'],
  'ad.job.idle': ['Chưa đặt buổi', 'Nothing booked', 'Nút lọc học viên theo việc', 'Còn gói mà không có buổi sắp tới'],
  'ad.job.new': ['Chưa bắt đầu', 'Not started', 'Nút lọc học viên theo việc', 'Có gói, chưa học buổi đầu'],
  'ad.job.ok': ['Đang học', 'On track', 'Nút lọc học viên theo việc', 'Còn gói và có buổi sắp tới'],
  'ad.job.end': ['Hết gói', 'No active package', 'Nút lọc học viên theo việc', 'Hết gói, chưa có gói hoặc tài khoản khoá'],
  'ad.job.noslot': ['Chưa mở giờ tuần sau', 'No slots next week', 'Nút lọc tutor', 'Tutor đang hoạt động chưa mở giờ nào cho tuần sau'],
  'ad.row_open': ['{n} giờ mở tuần sau', '{n} {n:slot|slots} next week', 'Dòng một tutor ở dạng danh sách', 'Luôn hiện'],
  'ad.view.list': ['Danh sách', 'List', 'Nút đổi cách hiện', 'Tab Tutor, Học viên'],
  'ad.view.tiles': ['Ô vuông', 'Tiles', 'Nút đổi cách hiện', 'Tab Tutor, Học viên'],
  'ad.aria_view': ['Cách hiện', 'View', 'Nhãn cho trình đọc màn hình', 'Tab Tutor, Học viên'],
  'ad.aria_jobs': ['Lọc theo việc', 'Filter by task', 'Nhãn cho trình đọc màn hình', 'Tab Tutor, Học viên'],
  'ad.wk_prev': ['Tuần trước', 'Last week', 'Nút chọn tuần ở lịch dạy của tutor', 'Trang một tutor'],
  'ad.wk_this': ['Tuần này', 'This week', 'Nút chọn tuần ở lịch dạy của tutor', 'Trang một tutor'],
  'ad.wk_next': ['Tuần sau', 'Next week', 'Nút chọn tuần ở lịch dạy của tutor', 'Trang một tutor'],
  'ad.wk_next2': ['Tuần sau nữa', 'In 2 weeks', 'Nút chọn tuần ở lịch dạy của tutor', 'Trang một tutor'],
  'ad.f_low': ['Sắp hết gói', 'Ending soon', 'Nút lọc và nhãn ô học viên', 'Gói sắp hết'],
  'ad.aria_state': ['Lọc theo trạng thái', 'Filter by status', 'Trình đọc màn hình', 'Danh sách người'],
  'ad.jump_aria': ['Nhảy tới nhóm tên', 'Jump to a letter group', 'Trình đọc màn hình', 'Có từ 2 nhóm chữ cái'],
  'ad.range_n': ['{n} người', '{n} {n:person|people}', 'Đầu mỗi nhóm chữ cái', 'Danh sách người'],
  'ad.tile_up': ['{n} buổi sắp tới', '{n} upcoming', 'Ô một tutor', 'Có buổi sắp tới'],
  'ad.tile_none': ['Chưa có buổi', 'No lessons yet', 'Ô một tutor', 'Không có buổi sắp tới'],
  'ad.tile_left': ['Còn {n} buổi', '{n} left', 'Ô một học viên', 'Gói đang dùng'],
  'ad.tile_sessions': ['{n} buổi', '{n} {n:lesson|lessons}', 'Ô một học viên', 'Gói chưa bắt đầu hoặc chờ'],
  'ad.tile_used_up': ['Hết buổi', 'No lessons left', 'Ô một học viên', 'Gói hết hạn hoặc hết lượt'],
  'ad.export_title': ['Dữ liệu thô theo tháng', 'Raw data by month', 'Tab Báo cáo', 'Luôn hiện'],
  'ad.export_note': ['Xuất ra một file Sheets riêng, không định dạng màu, để chép sang bảng khác.', 'Creates a separate, unformatted spreadsheet that\'s easy to copy from.', 'Tab Báo cáo', 'Luôn hiện'],
  'ad.export_btn': ['Xuất dữ liệu tháng {m}', 'Export {m}', 'Nút ở tab Báo cáo', 'Luôn hiện'],
  'ad.export_busy': ['Đang xuất...', 'Exporting...', 'Chữ trên nút xuất', 'Đang xuất'],
  'ad.export_done': ['Đã xuất: {name}.', 'Exported {name}.', 'Tab Báo cáo', 'Xuất xong'],
  'ad.export_open': ['Mở file đã xuất', 'Open file', 'Liên kết sau khi xuất', 'Xuất xong'],
  'ad.tab_feed_short': ['Thông báo', 'Alerts', 'Nhãn tab Thông báo trên điện thoại', 'Màn hình dưới 600px'],
  'ad.tab_log_short': ['Nhật ký', 'Log', 'Nhãn tab Nhật ký trên điện thoại', 'Màn hình dưới 600px'],
  'ad.kpi.other': ['Buổi cần xử lý khác', 'Other lessons to resolve', 'Ô thứ tư trong khung lớn', 'Có buổi kẹt, buổi kỹ thuật hoặc Không hoàn thành cũ'],
  'ad.hero_other': ['Xem trong danh sách', 'View in list', 'Ô thứ tư trong khung lớn', 'Có buổi cần xử lý khác'],
  'ad.cq.mail.none': ['Không gửi email cho học viên hay tutor.', 'No emails will be sent.', 'Hộp xác nhận', 'Lựa chọn không gửi email'],
  'ad.cq.mail.comp': ['Học viên nhận email nếu gói được cộng ngày bù. Tutor không nhận email.', 'The student gets an email if extra days are added. The tutor isn\'t emailed.', 'Hộp xác nhận', 'Kết quả được bù'],
  'ad.cq.mail.comp_back': ['Học viên nhận email báo hạn gói mới. Tutor không nhận email.', 'The student gets an email with their new end date. The tutor isn\'t emailed.', 'Hộp xác nhận', 'Kết quả làm đổi hạn gói'],
  'ad.cq.mail.reassign': ['Email gửi: học viên, tutor cũ, tutor mới. Lịch Calendar được cập nhật.', 'We\'ll email the student, the previous tutor and the new tutor, and update the calendar.', 'Hộp xác nhận', 'Đổi tutor'],
  'ad.cq.mail.cancel_lesson': ['Email gửi: học viên và tutor. Sự kiện Calendar bị gỡ.', 'We\'ll email the student and tutor, and remove the calendar event.', 'Hộp xác nhận', 'Huỷ buổi'],
  'ad.cq.mail.tutor': ['Email gửi: tutor.', 'We\'ll email the tutor.', 'Hộp xác nhận', 'Quyết định không ảnh hưởng học viên'],
  'ad.r.STALE': ['Dòng này đã thay đổi (có người vừa xử lý hoặc sửa trong Sheets). Không ghi gì. Trang đã tải lại, hãy xem rồi chọn lại.', 'Someone has just updated this row, so nothing was saved. We\'ve reloaded the page. Please check and choose again.', 'Thông báo nhỏ khi thao tác', 'Dữ liệu đã đổi giữa chừng'],
  'ad.r.NEED_CONFIRM': ['Buổi đã có kết quả. Ghi Vắng tutor thì tutor mất lương buổi này.', 'This lesson already has a result. If you mark it as a tutor no-show / tech issue, the tutor won\'t be paid.', 'Hộp xác nhận lần hai', 'Ghi Vắng tutor đè lên kết quả'],
  'ad.r.CHANGE_CONFIRM': ['Buổi đã có kết quả. Đổi kết quả sẽ đổi lương của tutor, lượt và ngày bù của học viên như đã nêu.', 'This lesson already has a result. Changing it will also change the tutor\'s pay and the student\'s lesson credits and extra days, as shown.', 'Hộp xác nhận lần hai', 'Đổi kết quả của buổi đã có kết quả'],
  'ad.r.NOT_FOUND': ['Không còn dòng này trong Sheets.', 'This row is no longer in Sheets.', 'Thông báo nhỏ khi thao tác', 'Dòng đã mất'],
  'ad.r.INVALID_INPUT': ['Lựa chọn này không còn làm được với dòng này. Hãy tải lại và xem lại.', 'That option no longer applies here. Please reload and check.', 'Thông báo nhỏ khi thao tác', 'Lựa chọn không hợp lệ'],
  'ad.mark_one': ['Đánh dấu đã đọc {id}', 'Mark {id} as read', 'Nút ✓ ở mỗi thông báo chưa đọc', 'Thông báo chưa đọc'],
  'ad.read_day': ['Đã đọc cả ngày ({n})', 'Mark day as read ({n})', 'Nút ở dòng ngày trong tab Thông báo', 'Ngày còn thông báo chưa đọc'],
  'ad.read_day_q': ['Đánh dấu {n} thông báo ngày {d} là đã đọc?', 'Mark notifications from {d} as read? ({n})', 'Hộp hỏi', 'Bấm Đã đọc cả ngày'],
  'ad.notif_search': ['Tìm theo tên, mã BK...', 'Search by name or lesson ID...', 'Ô tìm ở tab Thông báo', 'Luôn hiện'],
  'ad.more_filters': ['Lọc theo loại, người, ngày', 'Filter by type, person or date', 'Dòng mở bộ lọc thêm (điện thoại)', 'Luôn hiện'],
  'ad.f_type': ['Loại', 'Type', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_person': ['Người', 'Person', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_from': ['Từ ngày', 'From', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_to': ['Đến ngày', 'To', 'Bộ lọc thông báo', 'Luôn hiện'],
  'ad.f_level': ['Mức', 'Priority', 'Câu báo không có kết quả', 'Lọc theo mức'],
  'ad.f_search': ['Chữ tìm', 'Search', 'Câu báo không có kết quả', 'Đang tìm chữ'],
  'ad.f_any': ['Tất cả', 'All', 'Lựa chọn đầu của bộ lọc loại, người', 'Luôn hiện'],
  'ad.f_clear': ['Bỏ lọc', 'Clear filters', 'Nút bỏ bộ lọc', 'Luôn hiện'],
  'ad.no_match': ['Không có thông báo nào khớp bộ lọc: {f}.', 'No notifications match these filters: {f}.', 'Danh sách thông báo trống', 'Đang lọc mà không có kết quả'],
  'ad.feed_count': ['Đang hiện {n}/{total} thông báo.', 'Showing {n} of {total}.', 'Dòng số trên danh sách thông báo', 'Luôn hiện'],
  'ad.all_notifs': ['Xem tất cả trong tab Thông báo', 'View all in Notifications', 'Trang một người', 'Luôn hiện'],
  'ad.report_title': ['Bảng lương theo tháng', 'Monthly payroll', 'Tiêu đề tab Báo cáo', 'Luôn hiện'],
  'ad.rp_month': ['Tháng', 'Month', 'Ô chọn tháng', 'Tab Báo cáo'],
  'ad.rp_open_month': ['Mở REPORT_MONTH', 'Open REPORT_MONTH', 'Nút mở tab Sheets', 'Tab đã có'],
  // chữ đổi; ad.rp_open_payroll đã bỏ
  'ad.rp_no_sheet': ['Chưa có tab REPORT_MONTH: trong Sheets chạy menu 1, rồi chọn menu thaiput, Báo cáo.', 'There\'s no REPORT_MONTH tab yet. In Sheets, run menu 1, then choose Reports from the thaiput menu.', 'Tab Báo cáo', 'Chưa tạo báo cáo'],
  'ad.rp_sheet_note': ['Trang này tính ngay từ dữ liệu hiện tại. Tab Sheets là bản chụp lúc chọn mục Báo cáo trong menu thaiput, không tự cập nhật: làm payslip thì tạo lại hoặc xem trang này.', 'This page is always up to date. The tab in Sheets is a snapshot from the last time you ran Reports in the thaiput menu, so run it again or use this page before you do payslips.', 'Tab Báo cáo', 'Luôn hiện'],
  'ad.rp_archived': ['Buổi của tháng này đã chuyển (một phần) sang file lưu trữ: số dưới đây KHÔNG đủ.', 'Some of this month\'s lessons have been archived, so the figures below are NOT complete.', 'Tab Báo cáo', 'Tháng đã lưu trữ'],
  'ad.rp_warn': ['Chưa nên chốt lương: {w} buổi chưa có kết quả, chưa có tutor hoặc đang xem xét, {u} buổi kỹ thuật chưa chọn lỗi.', 'Don\'t close payroll yet. Lessons with no result, no tutor or under review: {w}. Tech issues still to decide: {u}.', 'Tab Báo cáo', 'Còn buổi chưa xong'],
  'ad.rp_total_lessons': ['Buổi tính lương', 'Paid lessons', 'Tổng tháng', 'Tab Báo cáo'],
  'ad.rp_total_amount': ['Tổng tiền lương', 'Total pay', 'Tổng tháng', 'Tab Báo cáo'],
  'ad.rp_total_special': ['Buổi đặc biệt', 'Exceptions', 'Tổng tháng', 'Tab Báo cáo'],
  'ad.rp_rate': ['{a} mỗi buổi', '{a} per lesson', 'Dòng dưới tên tutor', 'Tab Báo cáo'],
  'ad.rp_lessons': ['{n} buổi tính lương', '{n} paid', 'Cạnh tổng tiền của tutor', 'Tab Báo cáo'],
  'ad.rp_special_n': ['{n} đặc biệt', '{n} {n:exception|exceptions}', 'Nhãn trên dòng tutor', 'Tutor có buổi đặc biệt'],
  'ad.rp_counts': ['Hoàn thành {done} · Vắng học viên {sa} · Kỹ thuật tính lương {tp}, không tính {tu} · Vắng tutor {ta} · Huỷ muộn {cl} · Hoàn thành không lương {nc} · Chờ kết quả {w} · Dạy thay {sub} · Mất do xin huỷ {lost}', 'Completed {done} · Student no-show {sa} · Tech issue: paid {tp}, unpaid {tu} · Tutor no-show {ta} · Late cancellation {cl} · Completed, unpaid {nc} · Awaiting result {w} · Covered {sub} · Lost to own cancellations {lost}', 'Dòng số khi mở một tutor', 'Tab Báo cáo'],
  'ad.rp_no_special': ['Không có buổi đặc biệt.', 'No exceptions.', 'Khi mở một tutor', 'Tutor không có buổi đặc biệt'],
  'ad.rp_paid': ['Có lương {a}', 'Paid {a}', 'Nhãn trên buổi đặc biệt', 'Buổi tính lương'],
  'ad.rp_unpaid': ['Không tính lương', 'Unpaid', 'Nhãn trên buổi đặc biệt', 'Buổi không tính lương'],
  'ad.rp_former': ['tutor cũ', 'previous tutor', 'Dòng buổi đặc biệt', 'Buổi đã đổi tutor'],
  'ad.rp_none': ['Không có buổi ({n})', 'No lessons ({n})', 'Thẻ gộp cuối danh sách tutor', 'Tab Báo cáo, có tutor không có buổi nào'],
  'ad.rp_by_none': ['không ghi', 'not recorded', 'Người quyết ở dòng buổi đặc biệt', 'Nhật ký không ghi người'],
  'ad.rp_by_lost': ['không còn nhật ký', 'log no longer kept', 'Người quyết ở dòng buổi đặc biệt', 'Nhật ký đã được lưu trữ'],
  'ad.rp_by': ['Quyết: {who} · {at}', 'Decided by {who} · {at}', 'Dòng buổi đặc biệt', 'Có người quyết hoặc thời điểm'],
  'ad.rp_note': ['Ghi chú admin: {x}', 'Admin note: {x}', 'Dòng buổi đặc biệt', 'Có ghi chú'],
  'ad.rp_prior': ['Buổi tháng trước đổi trong tháng này ({n})', 'Past lessons changed this month ({n})', 'Mục cuối tab Báo cáo', 'Có buổi tháng trước đổi kết quả'],
  'ad.rp_prior_note': ['Không cộng vào tổng tháng này. Kiểm lại payslip đã làm.', 'These aren\'t in this month\'s total. Check them against the payslips you\'ve already sent.', 'Mục buổi tháng trước', 'Có buổi tháng trước đổi kết quả'],
  'ad.rp_log_from': ['Nhật ký còn từ {d}: đổi tutor hoặc sửa trước ngày đó có thể không hiện đủ.', 'The log starts on {d}, so earlier changes may not show up here.', 'Cuối tab Báo cáo', 'Có nhật ký'],
  'ad.log_title': ['Nhật ký', 'Activity log', 'Tiêu đề tab Nhật ký', 'Luôn hiện'],
  'ad.log_note': ['Mọi hoạt động của hệ thống, học viên, tutor, admin trong {days} ngày gần nhất. Dòng cũ hơn không hiện ở đây và được tự chuyển sang file lưu trữ (không mất). Bấm một dòng để đọc đủ.', 'Everything the system, students, tutors and admins did in the last {days} days. Older entries move to the archive file automatically, so nothing is lost. Tap an entry to see the full details.', 'Dòng chú thích dưới tiêu đề Nhật ký. {days}: CONFIG LOG_KEEP_DAYS', 'Luôn hiện'],
  'ad.who_all': ['Tất cả', 'All', 'Nút lọc nhật ký thứ nhất', 'Luôn hiện'],
  'ad.who_people': ['Người dùng', 'People', 'Nút lọc nhật ký: việc do người làm (có email)', 'Luôn hiện'],
  'ad.who_system': ['Hệ thống', 'System', 'Nút lọc nhật ký: việc hệ thống tự chạy', 'Luôn hiện'],
  'ad.log_search': ['Tìm email, mã buổi, hành động', 'Search by email, lesson ID or action', 'Ô tìm trong tab Nhật ký', 'Luôn hiện'],
  'ad.log_count': ['{n} dòng mới nhất / tổng {total}', 'Showing the latest {n} of {total}', 'Dòng nhỏ cuối nhật ký', 'Có dòng nhật ký'],
  'ad.load_more': ['Xem thêm', 'Show more', 'Nút cuối nhật ký', 'Còn dòng cũ hơn'],
  'ad.loading': ['Đang tải...', 'Loading...', 'Chữ trên nút Xem thêm', 'Đang tải thêm'],
  'ad.no_rows': ['Không có dòng nào.', 'Nothing here.', 'Ô trống của nhật ký', 'Tìm không thấy'],
  'ad.log_entry_title': ['Chi tiết nhật ký', 'Log entry', 'Tiêu đề hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_time': ['Thời gian', 'Time', 'Nhãn trong hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_actor': ['Người làm', 'Done by', 'Nhãn trong hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_action': ['Mã hành động', 'Action code', 'Nhãn trong hộp chi tiết nhật ký', 'Bấm một dòng nhật ký'],
  'ad.k_entity': ['Đối tượng', 'Item', 'Nhãn trong hộp chi tiết nhật ký (tab và mã)', 'Dòng có đối tượng'],
  'ad.no_detail': ['Không có chi tiết.', 'No details.', 'Trong hộp chi tiết nhật ký', 'Dòng không có chi tiết'],
  // Câu báo lỗi cho admin (nói về học viên, không nói "bạn")
  'ad.r.NO_PACKAGE': ['Học viên chưa có gói học còn dùng được.', 'This student doesn\'t have a package they can use.', 'Câu báo khi đặt thay', 'Học viên chưa có gói'],
  'ad.r.EXPIRED': ['Gói của học viên đã hết hạn.', 'The student\'s package has expired.', 'Câu báo khi đặt thay', 'Gói hết hạn'],
  'ad.r.OUT_OF_RANGE': ['Ngày này nằm ngoài thời hạn gói của học viên.', 'This date falls outside the student\'s package.', 'Câu báo khi đặt thay', 'Ngày ngoài hạn gói'],
  'ad.r.NO_SESSIONS': ['Học viên đã dùng hết số buổi của gói.', 'This student has used all the lessons in their package.', 'Câu báo khi đặt thay', 'Hết buổi'],
  'ad.r.ONE_PER_DAY': ['Học viên đã có buổi trong ngày này (mỗi ngày 1 buổi).', 'This student already has a lesson that day (limit 1 a day).', 'Câu báo khi đặt thay', 'Đã có buổi ngày đó'],
  'ad.r.SUSPENDED': ['Học viên đang bị tạm khoá: mở khoá ở menu trước.', 'This student\'s account is on hold. Reactivate it from the menu first.', 'Câu báo khi đặt thay', 'Học viên tạm khoá'],
  'ad.r.NOT_ACTIVE': ['Tài khoản học viên chưa kích hoạt.', 'This student\'s account isn\'t active.', 'Câu báo khi đặt thay', 'Tài khoản chưa kích hoạt'],
  'ad.r.NO_TUTOR': ['Không còn tutor mở và rảnh ở giờ này (hoặc tutor đã chọn bận, slot bị khoá).', 'No tutors are free at this time (or the one you chose is busy, or the slot is locked).', 'Câu báo khi đặt thay', 'Không còn tutor'],
  'ad.r.DEADLINE': ['Giờ học đã bắt đầu hoặc đã qua.', 'This lesson time has already started or passed.', 'Câu báo khi đặt thay', 'Giờ đã qua'],
  'ad.r.TOO_FAR': ['Ngày quá xa (vượt BOOKING_HORIZON_DAYS).', 'That date is too far ahead (past BOOKING_HORIZON_DAYS).', 'Câu báo khi đặt thay', 'Ngày quá xa'],
  // Tên sự kiện thông báo (dòng nhỏ dưới mỗi thông báo). Mã gốc vẫn ở tab NOTIFY_RULES.
  'ad.ev.SYSTEM_ERROR': ['Lỗi hệ thống', 'System error', 'Dòng nhỏ dưới thông báo', 'Sự kiện SYSTEM_ERROR'],
  'ad.ev.CALENDAR_FAILED': ['Lỗi sự kiện Calendar', 'Calendar event failed', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_FAILED'],
  'ad.ev.DATA_INVARIANT': ['Dữ liệu sai luật', 'Data problem found', 'Dòng nhỏ dưới thông báo', 'Sự kiện DATA_INVARIANT'],
  'ad.ev.CALENDAR_LATE': ['Buổi sắp học chưa có Calendar', 'Upcoming lesson not on Calendar', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_LATE'],
  'ad.ev.CALENDAR_BATCH_FAILED': ['Cả lô Calendar lỗi', 'All Calendar updates failed', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_BATCH_FAILED'],
  'ad.ev.SHEET_REMOVED': ['Tab hệ thống bị xoá hoặc đổi tên', 'System tab deleted or renamed', 'Dòng nhỏ dưới thông báo', 'Sự kiện SHEET_REMOVED'],
  'ad.ev.PURGE_CHECK': ['Cần kiểm dòng trùng', 'Possible duplicate rows', 'Dòng nhỏ dưới thông báo', 'Sự kiện PURGE_CHECK'],
  'ad.ev.ARCHIVE_FAILED': ['Lưu trữ dừng', 'Archiving stopped', 'Dòng nhỏ dưới thông báo', 'Sự kiện ARCHIVE_FAILED'],
  'ad.ev.CALENDAR_NIGHTLY': ['Tổng kết Calendar đêm qua', 'Overnight Calendar summary', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_NIGHTLY'],
  'ad.ev.CALENDAR_NIGHTLY_PROBLEM': ['Calendar đêm qua còn lỗi', 'Overnight Calendar problems', 'Dòng nhỏ dưới thông báo', 'Sự kiện CALENDAR_NIGHTLY_PROBLEM'],
  'ad.ev.NEW_REGISTRATION': ['Đăng ký mới', 'New sign-up', 'Dòng nhỏ dưới thông báo', 'Sự kiện NEW_REGISTRATION'],
  'ad.ev.TUTOR_CANCEL_REQUEST': ['Tutor xin huỷ', 'Tutor cancellation request', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCEL_REQUEST'],
  'ad.ev.STUDENT_CANCELLED': ['Học viên huỷ', 'Cancelled by student', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_CANCELLED'],
  'ad.ev.RESULT_TECH_ISSUE': ['Báo lỗi kỹ thuật', 'Tech issue reported', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_TECH_ISSUE'],
  'ad.ev.RESULT_STUDENT_ABSENT': ['Học viên vắng', 'Student no-show', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_STUDENT_ABSENT'],
  'ad.ev.TUTOR_NO_AVAILABILITY': ['Tutor chưa mở lịch', 'Tutor hasn\'t set availability', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_NO_AVAILABILITY'],
  'ad.ev.RESULT_COMPLETED': ['Buổi hoàn thành', 'Lesson completed', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_COMPLETED'],
  'ad.ev.AUTO_COMPLETED': ['Tự chuyển Hoàn thành', 'Completed automatically', 'Dòng nhỏ dưới thông báo', 'Sự kiện AUTO_COMPLETED'],
  'ad.ev.REASSIGNED': ['Đổi tutor', 'Tutor changed', 'Dòng nhỏ dưới thông báo', 'Sự kiện REASSIGNED'],
  'ad.ev.TUTOR_CANCEL_AUTO_REJECTED': ['Tự từ chối yêu cầu huỷ', 'Request declined automatically', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCEL_AUTO_REJECTED'],
  'ad.ev.BOOKED': ['Đặt buổi', 'Lesson booked', 'Dòng nhỏ dưới thông báo', 'Sự kiện BOOKED'],
  'ad.ev.ADMIN_CANCELLED': ['Admin huỷ buổi', 'Cancelled by admin', 'Dòng nhỏ dưới thông báo', 'Sự kiện ADMIN_CANCELLED'],
  'ad.ev.TUTOR_CANCELLED': ['Buổi huỷ vì tutor', 'Cancelled, tutor unavailable', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCELLED'],
  'ad.ev.TUTOR_CANCEL_DECIDED': ['Quyết định yêu cầu huỷ', 'Cancellation request answered', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_CANCEL_DECIDED'],
  'ad.ev.BOOKING_SHEET_EDIT': ['Sửa tay ảnh hưởng lương', 'Pay-related cells edited by hand', 'Dòng nhỏ dưới thông báo', 'Sự kiện BOOKING_SHEET_EDIT: sửa tay cột ảnh hưởng lương ở BOOKINGS'],
  'ad.ev.ADMIN_RESULT': ['Admin chọn kết quả', 'Result set by admin', 'Dòng nhỏ dưới thông báo', 'Sự kiện ADMIN_RESULT'],
  'ad.ev.TUTOR_ABSENT': ['Vắng tutor', 'Tutor no-show', 'Dòng nhỏ dưới thông báo', 'Sự kiện TUTOR_ABSENT'],
  'ad.ev.TECH_FAULT_SET': ['Chọn lỗi buổi kỹ thuật', 'Tech issue resolved', 'Dòng nhỏ dưới thông báo', 'Sự kiện TECH_FAULT_SET'],
  'ad.ev.SLOTS_ADMIN': ['Admin đổi giờ dạy', 'Availability changed by admin', 'Dòng nhỏ dưới thông báo', 'Sự kiện SLOTS_ADMIN'],
  'ad.ev.REG_APPROVED': ['Duyệt đăng ký', 'Sign-up approved', 'Dòng nhỏ dưới thông báo', 'Sự kiện REG_APPROVED'],
  'ad.ev.REG_REJECTED': ['Từ chối đăng ký', 'Sign-up declined', 'Dòng nhỏ dưới thông báo', 'Sự kiện REG_REJECTED'],
  'ad.ev.PACKAGE_STATUS': ['Gói học thay đổi', 'Package updated', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_STATUS'],
  'ad.ev.COMP_RETRACTED': ['Rút ngày bù', 'Extra days taken back', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_RETRACTED'],
  'ad.ev.STUDENT_SUSPENSION': ['Khoá, mở khoá học viên', 'Student put on hold or reactivated', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_SUSPENSION'],
  'ad.ev.USER_ACCOUNT': ['Tài khoản tutor, admin', 'Tutor or admin account updated', 'Dòng nhỏ dưới thông báo', 'Sự kiện USER_ACCOUNT'],
  'ad.ev.MAINTENANCE_CHANGED': ['Đổi chế độ bảo trì', 'Maintenance mode changed', 'Dòng nhỏ dưới thông báo', 'Sự kiện MAINTENANCE_CHANGED'],
  'ad.ev.MAIL_FAILED': ['Email gửi lỗi', 'Email not sent', 'Dòng nhỏ dưới thông báo', 'Sự kiện MAIL_FAILED'],
  'ad.ev.MAIL_BOUNCED': ['Thư bị trả về', 'Email bounced', 'Dòng nhỏ dưới thông báo', 'Sự kiện MAIL_BOUNCED'],
  'ad.ev.COMP_EXTENDED': ['Cộng ngày bù', 'Extra days added', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_EXTENDED'],
  'ad.ev.COMP_ON_EXPIRED': ['Bù cho gói đã hết hạn', 'Extra days for an ended package', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_ON_EXPIRED'],
  'ad.ev.COMP_RETRACT_BLOCKED': ['Chưa rút được ngày bù', 'Extra days not taken back', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_RETRACT_BLOCKED'],
  'ad.ev.TRIAL_LEFT_UNUSED': ['Còn lượt mà hết ngày', 'Lessons left but no days to book', 'Dòng nhỏ dưới thông báo', 'Sự kiện TRIAL_LEFT_UNUSED'],
  'ad.ev.COMP_QUEUE_CONFLICT': ['Gói nối đuôi lệch buổi', 'Lessons clash with next package', 'Dòng nhỏ dưới thông báo', 'Sự kiện COMP_QUEUE_CONFLICT'],
  'ad.ev.PACKAGE_EDIT_DENIED': ['Sửa ô gói bị trả lại', 'Package edit undone', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_EDIT_DENIED'],
  'ad.ev.PACKAGE_HEALED': ['Tự sửa ngày gói', 'Package dates fixed', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_HEALED'],
  'ad.ev.PACKAGE_ROW_MISSING': ['Mất dòng gói', 'Package row missing', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_ROW_MISSING'],
  'ad.ev.PACKAGE_PASTE_UNSAFE': ['Dán đè ô gói không tự lành', 'Pasted package cells need restoring', 'Dòng nhỏ dưới thông báo', 'Sự kiện PACKAGE_PASTE_UNSAFE'],
  'ad.ev.BOOKING_OUT_OF_RANGE': ['Buổi nằm ngoài hạn gói', 'Lesson outside package dates', 'Dòng nhỏ dưới thông báo', 'Sự kiện BOOKING_OUT_OF_RANGE'],
  'ad.ev.TRIAL_OVER_LIMIT': ['Gói quá số lượt', 'Package over its lesson limit', 'Dòng nhỏ dưới thông báo', 'Sự kiện TRIAL_OVER_LIMIT'],
  'ad.ev.RESULT_OVERDUE': ['Sau 24 giờ tutor chưa chọn kết quả', 'No result from tutor after 24 hours', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_OVERDUE'],
  'ad.ev.ID_DUPLICATE': ['Hai dòng trùng mã', 'Two rows had the same code', 'Dòng nhỏ dưới thông báo', 'Sự kiện ID_DUPLICATE'],
  'ad.ev.RELEASE_NOTES': ['Tóm tắt cập nhật phiên bản', 'What\'s new in this version', 'Dòng nhỏ dưới thông báo', 'Sự kiện RELEASE_NOTES'],
  'ad.ev.REASSIGN_STUCK': ['Buổi kẹt chờ đổi tutor', 'Lesson still needs a tutor', 'Dòng nhỏ dưới thông báo', 'Sự kiện REASSIGN_STUCK'],
  'ad.ev.RESULT_NOT_COMPLETED': ['Buổi Không hoàn thành', 'Lesson not completed', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_NOT_COMPLETED'],
  'ad.ev.RESULT_AUTO_DONE': ['Hết hạn chọn kết quả', 'Confirmation deadline passed', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_AUTO_DONE'],
  'ad.ev.RESULT_TUTOR_ABSENT': ['Vắng tutor (tutor ghi)', 'Tutor no-show (tutor confirmed)', 'Dòng nhỏ dưới thông báo', 'Sự kiện RESULT_TUTOR_ABSENT'],
  'ad.ev.STUDENT_REPORT': ['Học viên báo buổi học', 'Student reported a lesson', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_REPORT'],
  'ad.ev.STUDENT_APPEAL': ['Học viên kháng cáo', 'Student appeal', 'Dòng nhỏ dưới thông báo', 'Sự kiện STUDENT_APPEAL'],
  'ad.ev.DISPUTE_OPENED': ['Buổi đang xem xét', 'Lesson under review', 'Dòng nhỏ dưới thông báo', 'Sự kiện DISPUTE_OPENED'],
  'ad.ev.DISPUTE_CLOSED': ['Đã quyết định buổi đang xem xét', 'Review completed', 'Dòng nhỏ dưới thông báo', 'Sự kiện DISPUTE_CLOSED'],
  'ad.ev.TECH_MIGRATED': ['Chuyển buổi kỹ thuật cũ', 'Past tech issues converted', 'Dòng nhỏ dưới thông báo', 'Sự kiện TECH_MIGRATED'],
  // Tên hành động trong nhật ký (chữ đậm ở mỗi dòng). Mã gốc là cột action của ACTIVITY_LOG.
  'ad.act.LOGIN': ['Đăng nhập', 'Logged in', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGIN'],
  'ad.act.LOGOUT': ['Thoát', 'Logged out', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGOUT'],
  'ad.act.LOGOUT_ALL': ['Thoát mọi thiết bị', 'Logged out everywhere', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGOUT_ALL'],
  'ad.act.LOGIN_LINK_SENT': ['Gửi link đăng nhập', 'Login link sent', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGIN_LINK_SENT'],
  'ad.act.LOGIN_LINK_RESENT': ['Admin gửi lại link đăng nhập', 'Login link resent by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động LOGIN_LINK_RESENT'],
  'ad.act.GOOGLE_LOGIN_DENIED': ['Đăng nhập Google bị từ chối', 'Google login denied', 'Chữ đậm ở dòng nhật ký', 'Hành động GOOGLE_LOGIN_DENIED'],
  'ad.act.GOOGLE_LOGIN_SECRET_CREATED': ['Tạo khoá đăng nhập Google', 'Google login key created', 'Chữ đậm ở dòng nhật ký', 'Hành động GOOGLE_LOGIN_SECRET_CREATED'],
  'ad.act.SESSIONS_REVOKED_DISABLED': ['Huỷ phiên của tài khoản bị khoá', 'Disabled accounts logged out', 'Chữ đậm ở dòng nhật ký', 'Hành động SESSIONS_REVOKED_DISABLED'],
  'ad.act.FORBIDDEN_ROLE': ['Vào trang không đúng quyền', 'Tried to open a page without access', 'Chữ đậm ở dòng nhật ký', 'Hành động FORBIDDEN_ROLE'],
  'ad.act.FORBIDDEN_RESULT_ATTEMPT': ['Báo kết quả buổi không phải của mình', 'Tried to confirm someone else\'s lesson', 'Chữ đậm ở dòng nhật ký', 'Hành động FORBIDDEN_RESULT_ATTEMPT'],
  'ad.act.FORBIDDEN_CANCEL_ATTEMPT': ['Huỷ buổi không phải của mình', 'Tried to cancel someone else\'s lesson', 'Chữ đậm ở dòng nhật ký', 'Hành động FORBIDDEN_CANCEL_ATTEMPT'],
  'ad.act.LANG_SET': ['Đổi ngôn ngữ', 'Language changed', 'Chữ đậm ở dòng nhật ký', 'Hành động LANG_SET'],
  'ad.act.PROFILE_UPDATED': ['Sửa hồ sơ', 'Profile updated', 'Chữ đậm ở dòng nhật ký', 'Hành động PROFILE_UPDATED'],
  'ad.act.BOOKED': ['Đặt buổi', 'Lesson booked', 'Chữ đậm ở dòng nhật ký', 'Hành động BOOKED'],
  'ad.act.CANCELLED': ['Huỷ buổi', 'Lesson cancelled', 'Chữ đậm ở dòng nhật ký', 'Hành động CANCELLED'],
  'ad.act.REASSIGNED': ['Đổi tutor', 'Tutor changed', 'Chữ đậm ở dòng nhật ký', 'Hành động REASSIGNED'],
  'ad.act.TUTOR_ABSENT': ['Ghi tutor vắng', 'Marked as tutor no-show', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_ABSENT'],
  'ad.act.PAYROLL_OVERRIDE': ['Tính lương buổi kỹ thuật', 'Tech issue marked as paid', 'Chữ đậm ở dòng nhật ký', 'Hành động PAYROLL_OVERRIDE'],
  'ad.act.SESSION_RESULT': ['Tutor báo kết quả buổi', 'Result confirmed by tutor', 'Chữ đậm ở dòng nhật ký', 'Hành động SESSION_RESULT'],
  'ad.act.AUTO_COMPLETED': ['Tự chuyển Hoàn thành', 'Completed automatically', 'Chữ đậm ở dòng nhật ký', 'Hành động AUTO_COMPLETED'],
  'ad.act.AVAIL_OPEN': ['Tutor mở giờ', 'Slots opened by tutor', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_OPEN'],
  'ad.act.AVAIL_CLOSE': ['Tutor đóng giờ', 'Slots closed by tutor', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CLOSE'],
  'ad.act.AVAIL_CANCEL_REQUEST': ['Tutor xin huỷ giờ', 'Slot cancellation requested', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CANCEL_REQUEST'],
  'ad.act.AVAIL_CANCEL_APPROVED': ['Duyệt tutor huỷ giờ', 'Slot cancellation approved', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CANCEL_APPROVED'],
  'ad.act.AVAIL_CANCEL_REJECTED': ['Từ chối tutor huỷ giờ', 'Slot cancellation declined', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_CANCEL_REJECTED'],
  'ad.act.AVAIL_ADMIN_OPEN': ['Admin mở giờ cho tutor', 'Slots opened by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_ADMIN_OPEN'],
  'ad.act.AVAIL_ADMIN_CLOSE': ['Admin đóng giờ của tutor', 'Slots closed by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động AVAIL_ADMIN_CLOSE'],
  'ad.act.TUTOR_DEADLINE_MOVED': ['Đổi hạn chốt lịch tutor', 'Tutor deadline changed', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_DEADLINE_MOVED (menu 1 bản 8.1.10)'],
  'ad.act.REG_CREATED': ['Gửi đăng ký', 'Sign-up submitted', 'Chữ đậm ở dòng nhật ký', 'Hành động REG_CREATED'],
  'ad.act.REG_APPROVED': ['Duyệt đăng ký', 'Sign-up approved', 'Chữ đậm ở dòng nhật ký', 'Hành động REG_APPROVED'],
  'ad.act.REG_REJECTED': ['Từ chối đăng ký', 'Sign-up declined', 'Chữ đậm ở dòng nhật ký', 'Hành động REG_REJECTED'],
  'ad.act.USER_CREATED': ['Tạo tài khoản học viên', 'Student account created', 'Chữ đậm ở dòng nhật ký', 'Hành động USER_CREATED'],
  'ad.act.TUTOR_ADDED': ['Thêm tutor', 'Tutor added', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_ADDED'],
  'ad.act.ADMIN_ADDED': ['Thêm admin', 'Admin added', 'Chữ đậm ở dòng nhật ký', 'Hành động ADMIN_ADDED'],
  'ad.act.STUDENT_SUSPENDED': ['Tạm khoá học viên', 'Student put on hold', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_SUSPENDED'],
  'ad.act.STUDENT_UNSUSPENDED': ['Mở khoá học viên', 'Student reactivated', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_UNSUSPENDED'],
  'ad.act.PACKAGE_RECOMPUTED': ['Tính lại hạn gói', 'Package dates recalculated', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_RECOMPUTED'],
  'ad.act.PACKAGE_START_LOCKED': ['Khoá ngày bắt đầu gói', 'Package start date set', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_START_LOCKED'],
  'ad.act.PACKAGE_EDIT_DENIED': ['Trả lại ô gói bị sửa', 'Package edit undone', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_EDIT_DENIED'],
  'ad.act.PACKAGE_ADMIN_EDIT': ['Admin sửa hạn hoặc ngày bù', 'End date or extra days edited by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_ADMIN_EDIT'],
  'ad.act.PACKAGE_MIGRATED': ['Chuyển gói sang luật 8.1.0', 'Package moved to 8.1.0 rules', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_MIGRATED'],
  'ad.act.COMP_EXTENDED': ['Cộng ngày bù', 'Extra days added', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_EXTENDED'],
  'ad.act.COMP_NO_DAYS': ['Bù lượt, không cộng ngày', 'Lesson credit returned, no extra days', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_NO_DAYS (Trial đã dùng lần cộng ngày)'],
  'ad.act.COMP_RETRACTED': ['Rút ngày bù', 'Extra days taken back', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_RETRACTED'],
  'ad.act.COMP_ON_EXPIRED': ['Bù cho gói đã hết hạn', 'Extra days for an ended package', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_ON_EXPIRED'],
  'ad.act.COMP_RETRACT_BLOCKED': ['Chưa rút được ngày bù', 'Extra days not taken back', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_RETRACT_BLOCKED'],
  'ad.act.BOOKING_MOVED_PKG': ['Chuyển buổi sang gói trước', 'Lesson moved to previous package', 'Chữ đậm ở dòng nhật ký', 'Hành động BOOKING_MOVED_PKG'],
  'ad.act.TECH_FAULT': ['Chọn lỗi buổi kỹ thuật', 'Tech issue resolved', 'Chữ đậm ở dòng nhật ký', 'Hành động TECH_FAULT'],
  'ad.act.COMP_TO_NEXT': ['Bù ngày vào gói sau', 'Extra days added to next package', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_TO_NEXT'],
  'ad.act.BOOKING_OUT_OF_RANGE': ['Buổi nằm ngoài hạn gói', 'Lesson outside package dates', 'Chữ đậm ở dòng nhật ký', 'Hành động BOOKING_OUT_OF_RANGE'],
  'ad.act.RESULT_OVERDUE': ['Nhắc tutor chưa chọn kết quả sau 24 giờ', 'Tutor reminded after 24 hours without a result', 'Chữ đậm ở dòng nhật ký', 'Hành động RESULT_OVERDUE'],
  'ad.act.REASSIGN_STUCK': ['Báo buổi kẹt chờ đổi tutor', 'Alert: lesson still needs a tutor', 'Chữ đậm ở dòng nhật ký', 'Hành động REASSIGN_STUCK'],
  'ad.act.ADMIN_MARK_DONE': ['Admin đánh dấu đã xử lý', 'Marked as handled by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động ADMIN_MARK_DONE (cột admin_action: Đã xử lý (giữ nguyên))'],
  'ad.act.RESULT_NOT_COMPLETED': ['Buổi thành Không hoàn thành', 'Lesson marked as not completed', 'Chữ đậm ở dòng nhật ký', 'Hành động RESULT_NOT_COMPLETED'],
  'ad.act.RESULT_AUTO_DONE': ['Hết hạn chọn kết quả buổi', 'Confirmation deadline passed', 'Chữ đậm ở dòng nhật ký', 'Hành động RESULT_AUTO_DONE'],
  'ad.act.STUDENT_REPORT': ['Học viên báo buổi học', 'Student reported a lesson', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_REPORT'],
  'ad.act.STUDENT_APPEAL': ['Học viên kháng cáo', 'Student appeal', 'Chữ đậm ở dòng nhật ký', 'Hành động STUDENT_APPEAL'],
  'ad.act.DISPUTE_OPENED': ['Buổi chuyển sang đang xem xét', 'Lesson put under review', 'Chữ đậm ở dòng nhật ký', 'Hành động DISPUTE_OPENED'],
  'ad.act.DISPUTE_CLOSED': ['Admin quyết định buổi đang xem xét', 'Review completed by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động DISPUTE_CLOSED'],
  'ad.act.ID_EDIT_REVERTED': ['Trả lại mã dòng bị sửa tay', 'Restored a hand-edited row code', 'Chữ đậm ở dòng nhật ký', 'Hành động ID_EDIT_REVERTED'],
  'ad.act.ID_COPY_REVIVED': ['Dòng chép đã đổi: thành buổi riêng', 'Edited copy became its own lesson', 'Chữ đậm ở dòng nhật ký', 'Hành động ID_COPY_REVIVED'],
  'ad.act.ID_REPAIRED': ['Tách mã dòng bị trùng', 'Separated duplicate row codes', 'Chữ đậm ở dòng nhật ký', 'Hành động ID_REPAIRED'],
  'ad.act.ID_RESTORED': ['Trả lại mã dòng', 'Restored a row code', 'Chữ đậm ở dòng nhật ký', 'Hành động ID_RESTORED'],
  'ad.act.TECH_EXPIRED': ['Buổi kỹ thuật cũ quá hạn: ghi Vắng tutor', 'Old tech issue closed as Tutor no-show / tech issue', 'Chữ đậm ở dòng nhật ký', 'Hành động TECH_EXPIRED'],
  'ad.act.OLD_NOT_COMPLETED': ['Buổi Không hoàn thành cũ: Hoàn thành, không lương', 'Old unfinished lesson closed as completed, unpaid', 'Chữ đậm ở dòng nhật ký', 'Hành động OLD_NOT_COMPLETED'],
  'ad.act.ADMIN_RESULT': ['Admin chọn kết quả buổi', 'Result set by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động ADMIN_RESULT'],
  'ad.act.COMP_DRY_RUN': ['Xem trước luật bù buổi', 'Extra-day rules previewed', 'Chữ đậm ở dòng nhật ký', 'Hành động COMP_DRY_RUN'],
  'ad.act.TUTOR_DISABLED': ['Khoá tutor', 'Tutor disabled', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_DISABLED (menu Khoá tutor, 5L)'],
  'ad.act.TUTOR_ENABLED': ['Mở khoá tutor', 'Tutor re-enabled', 'Chữ đậm ở dòng nhật ký', 'Hành động TUTOR_ENABLED (5L)'],
  'ad.act.SYSTEM_MOVE_PREPARED': ['Chuẩn bị chuyển hệ thống', 'Prepared to move systems', 'Chữ đậm ở dòng nhật ký', 'Hành động SYSTEM_MOVE_PREPARED (5L)'],
  'ad.act.SYSTEM_IMPORTED': ['Chép dữ liệu từ hệ thống cũ', 'Data copied from the old system', 'Chữ đậm ở dòng nhật ký', 'Hành động SYSTEM_IMPORTED (5L)'],
  'ad.act.TRIGGERS_STOPPED': ['Tắt hết trigger', 'Triggers stopped', 'Chữ đậm ở dòng nhật ký', 'Hành động TRIGGERS_STOPPED (5L)'],
  'ad.act.PACKAGE_ADDED': ['Thêm gói', 'Package added', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_ADDED (menu Thêm gói, 5L)'],
  'ad.act.PACKAGE_REMOVED': ['Xoá dòng gói', 'Package row deleted', 'Chữ đậm ở dòng nhật ký', 'Hành động PACKAGE_REMOVED (5L: bỏ gói LEGACY)'],
  'ad.act.PACKAGE_': ['Gói chuyển sang {x}', 'Package status: {x}', 'Chữ đậm ở dòng nhật ký. {x}: trạng thái gói mới', 'Hành động PACKAGE_ACTIVE, PACKAGE_EXPIRED...'],
  'ad.act.NOTIF_READ': ['Đánh dấu thông báo đã đọc', 'Notifications marked as read', 'Chữ đậm ở dòng nhật ký', 'Hành động NOTIF_READ'],
  'ad.act.MAIL_FAILED': ['Email gửi lỗi', 'Email not sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_FAILED'],
  'ad.act.MAIL_FALLBACK': ['GmailApp thiếu quyền, gửi bằng MailApp', 'Sent with MailApp (GmailApp had no permission)', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_FALLBACK (5Q)'],
  'ad.act.MAIL_SKIPPED_LOW_QUOTA': ['Bỏ email vì gần hết hạn mức', 'Email skipped to save quota', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_SKIPPED_LOW_QUOTA'],
  'ad.act.MAIL_TEMPLATE_OFF': ['Mẫu email đang tắt', 'Email template turned off', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_TEMPLATE_OFF'],
  'ad.act.MAIL_TEST': ['Gửi email kiểm tra', 'Test email sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_TEST (menu Kiểm tra gửi email)'],
  'ad.act.MAIL_PREVIEW': ['Gửi thử mẫu email', 'Email template preview sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MAIL_PREVIEW'],
  'ad.act.MARKETING_SENT': ['Gửi email marketing', 'Marketing email sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MARKETING_SENT'],
  'ad.act.MARKETING_TEST': ['Gửi thử email marketing', 'Marketing test email sent', 'Chữ đậm ở dòng nhật ký', 'Hành động MARKETING_TEST'],
  'ad.act.CALENDAR_QUEUE': ['Hàng đợi Calendar chạy', 'Calendar queue ran', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_QUEUE'],
  'ad.act.CALENDAR_CREATE_FAILED': ['Tạo sự kiện Calendar lỗi', 'Couldn\'t create Calendar event', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_CREATE_FAILED'],
  'ad.act.CALENDAR_PATCH_FAILED': ['Sửa sự kiện Calendar lỗi', 'Couldn\'t update Calendar event', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_PATCH_FAILED'],
  'ad.act.CALENDAR_REMOVE_FAILED': ['Gỡ sự kiện Calendar lỗi', 'Couldn\'t remove Calendar event', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_REMOVE_FAILED'],
  'ad.act.CALENDAR_ADMIN_GUEST_FAILED': ['Thêm admin vào Meet lỗi', 'Couldn\'t add admin to Meet', 'Chữ đậm ở dòng nhật ký', 'Hành động CALENDAR_ADMIN_GUEST_FAILED'],
  'ad.act.EVENTS_DETACHED': ['Gỡ sự kiện (chuyển tài khoản)', 'Events unlinked (account move)', 'Chữ đậm ở dòng nhật ký', 'Hành động EVENTS_DETACHED'],
  'ad.act.EVENTS_RECREATED': ['Tạo lại sự kiện (chuyển tài khoản)', 'Events recreated (account move)', 'Chữ đậm ở dòng nhật ký', 'Hành động EVENTS_RECREATED'],
  'ad.act.SHEET_CHANGE': ['Đổi cấu trúc trong Sheets', 'Sheet structure changed', 'Chữ đậm ở dòng nhật ký', 'Hành động SHEET_CHANGE (xoá, chèn dòng, cột; thêm, xoá, đổi tên tab)'],
  'ad.act.ENV_PRODUCTION': ['Chuyển sang PRODUCTION', 'Switched to PRODUCTION', 'Chữ đậm ở dòng nhật ký', 'Hành động ENV_PRODUCTION (hàm switchToProduction)'],
  'ad.act.SIM_NOW': ['Giả lập thời gian', 'Test clock changed', 'Chữ đậm ở dòng nhật ký', 'Hành động SIM_NOW (chỉ STAGING; chi tiết là giờ giả hoặc OFF)'],
  'ad.act.LOADTEST_OFF': ['Thử tải: tắt cổng', 'Load test access turned off', 'Chữ đậm ở dòng nhật ký', 'Hành động LOADTEST_OFF (chỉ STAGING)'],
  'ad.act.SHEET_EDIT': ['Sửa tay trong Sheets', 'Edited in Sheets', 'Chữ đậm ở dòng nhật ký', 'Hành động SHEET_EDIT (admin gõ, chọn, dán trong file Sheets)'],
  'ad.act.SETUP_RUN': ['Chạy menu 1 (cài đặt, cập nhật)', 'Menu 1 run (setup and updates)', 'Chữ đậm ở dòng nhật ký', 'Hành động SETUP_RUN'],
  'ad.act.TRIGGERS_CREATED': ['Tạo lại trigger', 'Triggers recreated', 'Chữ đậm ở dòng nhật ký', 'Hành động TRIGGERS_CREATED'],
  'ad.act.CONTENT_REFRESHED': ['Cập nhật chữ web và email', 'Web and email text updated', 'Chữ đậm ở dòng nhật ký', 'Hành động CONTENT_REFRESHED'],
  'ad.act.REPORT_REFRESHED': ['Làm mới báo cáo tháng', 'Monthly report refreshed', 'Chữ đậm ở dòng nhật ký', 'Hành động REPORT_REFRESHED'],
  'ad.act.BACKUP_DONE': ['Sao lưu file DB', 'Database backed up', 'Chữ đậm ở dòng nhật ký', 'Hành động BACKUP_DONE'],
  'ad.act.RELEASE': ['Cập nhật phiên bản code', 'Updated to a new version', 'Chữ đậm ở dòng nhật ký', 'Hành động RELEASE'],
  'ad.act.RELEASE_BACKUP': ['Sao lưu trước khi cập nhật', 'Backed up before update', 'Chữ đậm ở dòng nhật ký', 'Hành động RELEASE_BACKUP'],
  'ad.act.MAINTENANCE_': ['Bảo trì: {x}', 'Maintenance: {x}', 'Chữ đậm ở dòng nhật ký. {x}: OFF, READONLY, CLOSED', 'Hành động MAINTENANCE_...'],
  'ad.act.ARCHIVED': ['Lưu trữ dòng cũ', 'Old rows archived', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVED'],
  'ad.act.ARCHIVE_RECOVER': ['Hoàn tất lô lưu trữ dở', 'Unfinished archive batch completed', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVE_RECOVER'],
  'ad.act.ARCHIVE_FILE_CREATED': ['Tạo file lưu trữ năm', 'Yearly archive file created', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVE_FILE_CREATED'],
  'ad.act.ARCHIVE_FOLDER_CREATED': ['Tạo thư mục lưu trữ', 'Archive folder created', 'Chữ đậm ở dòng nhật ký', 'Hành động ARCHIVE_FOLDER_CREATED'],
  'ad.act.TEMPLATE_DEDUPE': ['Gộp dòng trùng key (EMAIL_TEMPLATES, CONTENT)', 'Duplicate rows merged (EMAIL_TEMPLATES, CONTENT)', 'Chữ đậm ở dòng nhật ký; chi tiết JSON: key, hàng, ô lấy hoặc bỏ', 'Hành động TEMPLATE_DEDUPE (menu 1 gộp dòng trùng key)'],
  'ad.act.BANK_QR_REFRESH': ['Làm mới ảnh QR chuyển khoản', 'Bank transfer QR code refreshed', 'Chữ đậm ở dòng nhật ký; chi tiết JSON: result (OK, EMPTY hoặc mã lỗi của ảnh)', 'Hành động BANK_QR_REFRESH (menu Email: làm mới ảnh QR chuyển khoản)'],
  'ad.act.TEMPLATE_DEDUPE_TEXT': ['Lưu chữ admin trước khi bị ghi đè', 'Admin text saved before it was overwritten', 'Dòng nhật ký; chi tiết JSON: run (mã lượt gộp, trùng với dòng TEMPLATE_DEDUPE), ô (col), hàng bị bỏ (row), part/parts (chữ dài chia nhiều dòng, nối các dòng CÙNG run, entity, entity_id, col, row theo part), text là CHỮ ĐẦY ĐỦ', 'Hành động TEMPLATE_DEDUPE_TEXT (menu 1 gộp dòng trùng key mà hai bản admin sửa khác nhau)'],
  'ad.act.PURGE_RECOVERED': ['Dọn lần bỏ dòng dở', 'Unfinished row cleanup completed', 'Chữ đậm ở dòng nhật ký', 'Hành động PURGE_RECOVERED'],
  'ad.act.DATA_RESET_STARTED': ['Bắt đầu xoá dữ liệu test', 'Test data reset started', 'Chữ đậm ở dòng nhật ký', 'Hành động DATA_RESET_STARTED'],
  'ad.act.DATA_RESET': ['Xoá dữ liệu test', 'Test data reset', 'Chữ đậm ở dòng nhật ký', 'Hành động DATA_RESET'],
  'ad.act.MIGRATED_FROM_V6': ['Chuyển dữ liệu từ v6', 'Data moved from v6', 'Chữ đậm ở dòng nhật ký', 'Hành động MIGRATED_FROM_V6'],
  'ad.act.SPEED_TEST': ['Đo tốc độ', 'Speed test run', 'Chữ đậm ở dòng nhật ký', 'Hành động SPEED_TEST'],
  'ad.act.JOB_SLOW': ['Job chạy chậm', 'Job ran slowly', 'Chữ đậm ở dòng nhật ký', 'Hành động JOB_SLOW (job chạy quá 20 giây)'],
  'ad.act.LOADTEST_SEED': ['Thử tải: tạo dữ liệu giả', 'Load test data created', 'Chữ đậm ở dòng nhật ký', 'Hành động LOADTEST_SEED (chỉ STAGING)'],
  'ad.act.LOADTEST_ON': ['Thử tải: bật cổng', 'Load test access turned on', 'Chữ đậm ở dòng nhật ký', 'Hành động LOADTEST_ON (chỉ STAGING)'],
  'un.BOOKED': ['Đã đặt {count} buổi, buổi đầu {date} {slot} với {name}.', '{count} {count:lesson|lessons} booked{count::|, starting} {date} at {slot} with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện BOOKED'],
  'un.STUDENT_CANCELLED': ['Học viên đã huỷ buổi {date} {slot} ({name}).', 'Lesson on {date} at {slot} ({name}) was cancelled by the student.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_CANCELLED'],
  'un.ADMIN_CANCELLED': ['Buổi {date} {slot} với {name} đã bị admin huỷ.', 'We cancelled the lesson on {date} at {slot} with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện ADMIN_CANCELLED'],
  'un.TUTOR_CANCELLED': ['Buổi {date} {slot} với {name} đã bị huỷ vì tutor không dạy được.', 'The lesson on {date} at {slot} with {name} was cancelled because the tutor couldn\'t make it.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCELLED'],
  'un.REASSIGNED': ['Buổi {date} {slot} đã đổi tutor, nay là buổi với {name}.', 'There\'s been a tutor change for the lesson on {date} at {slot}. It\'s now with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện REASSIGNED'],
  'un.RESULT_COMPLETED': ['Buổi {date} {slot} với {name}: Hoàn thành.', 'The lesson on {date} at {slot} with {name} is marked as completed.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_COMPLETED'],
  'un.RESULT_STUDENT_ABSENT': ['Buổi {date} {slot} với {name}: vắng học viên hoặc lỗi kỹ thuật học viên.', 'The lesson on {date} at {slot} with {name} is marked as student no-show or tech issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_STUDENT_ABSENT'],
  'un.RESULT_TUTOR_ABSENT': ['Buổi {date} {slot} với {name}: vắng tutor hoặc lỗi kỹ thuật tutor.', 'The lesson on {date} at {slot} with {name} is marked as tutor no-show or tech issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_TUTOR_ABSENT'],
  'un.RESULT_TECH_ISSUE': ['Buổi {date} {slot} với {name}: có vấn đề kỹ thuật.', 'The lesson on {date} at {slot} with {name} had a tech issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_TECH_ISSUE'],
  'un.TUTOR_ABSENT': ['Buổi {date} {slot} với {name}: vắng tutor hoặc lỗi kỹ thuật tutor.', 'The lesson on {date} at {slot} with {name} is marked as tutor no-show or tech issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_ABSENT'],
  'un.ADMIN_RESULT': ['Admin đã ghi kết quả buổi {date} {slot} với {name}. Xem ở lịch sử.', 'We\'ve confirmed the result of the lesson on {date} at {slot} with {name}. See it in your history.', 'Mục Thông báo của học viên, tutor', 'Sự kiện ADMIN_RESULT'],
  'un.TECH_FAULT_SET': ['Admin đã cập nhật buổi có vấn đề kỹ thuật {date} {slot} với {name}.', 'We\'ve updated the lesson on {date} at {slot} with {name} that had a tech issue.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TECH_FAULT_SET'],
  'un.DISPUTED': ['Buổi {date} {slot} với {name} đang được xem xét.', 'The lesson on {date} at {slot} with {name} is under review.', 'Mục Thông báo của học viên, tutor', 'Sự kiện DISPUTED'],
  'un.STUDENT_REPORT': ['Đã ghi báo cáo của học viên cho buổi {date} {slot} với {name}.', 'The student\'s report on the lesson on {date} at {slot} with {name} was received.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_REPORT'],
  'un.STUDENT_APPEAL': ['Đã ghi kháng cáo của học viên cho buổi {date} {slot} với {name}.', 'The student\'s appeal for the lesson on {date} at {slot} with {name} was received.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_APPEAL'],
  'un.DISPUTE_OPENED': ['Buổi {date} {slot} với {name} đã được chuyển cho admin xem xét.', 'We\'re reviewing the lesson on {date} at {slot} with {name}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện DISPUTE_OPENED'],
  'un.DISPUTE_CLOSED': ['Admin đã xem xét xong buổi {date} {slot} với {name}. Xem kết quả ở lịch sử.', 'We\'ve finished reviewing the lesson on {date} at {slot} with {name}. See the result in your history.', 'Mục Thông báo của học viên, tutor', 'Sự kiện DISPUTE_CLOSED'],
  'un.RESULT_OVERDUE': ['Cần xác nhận kết quả buổi {date} {slot} với {name}.', 'How did the lesson on {date} at {slot} with {name} go? Please confirm the result.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_OVERDUE'],
  'un.RESULT_AUTO_DONE': ['Buổi {date} {slot} với {name}: Không tính lương vì không cập nhật kết quả buổi học.', 'The lesson on {date} at {slot} with {name} is unpaid because the result wasn\'t confirmed in time.', 'Mục Thông báo của học viên, tutor', 'Sự kiện RESULT_AUTO_DONE'],
  'un.REG_APPROVED': ['Đăng ký đã được duyệt: {package}.', 'You\'re all set. Your {package} package is approved.', 'Mục Thông báo của học viên, tutor', 'Sự kiện REG_APPROVED'],
  'un.PACKAGE_STATUS': ['Cập nhật gói học: {package}.', 'Your {package} package has been updated.', 'Mục Thông báo của học viên, tutor', 'Sự kiện PACKAGE_STATUS'],
  'un.COMP_EXTENDED': ['{package}: được cộng thêm ngày bù.', 'We\'ve added extra days to your {package} package.', 'Mục Thông báo của học viên, tutor', 'Sự kiện COMP_EXTENDED'],
  'un.COMP_RETRACTED': ['{package}: ngày bù đã được điều chỉnh.', 'We\'ve adjusted the extra days on your {package} package.', 'Mục Thông báo của học viên, tutor', 'Sự kiện COMP_RETRACTED'],
  'un.STUDENT_SUSPENSION': ['Trạng thái tạm khoá tài khoản vừa thay đổi.', 'Your account status has changed.', 'Mục Thông báo của học viên, tutor', 'Sự kiện STUDENT_SUSPENSION'],
  'un.TUTOR_CANCEL_REQUEST': ['Đã gửi yêu cầu huỷ giờ {date} {slot}, chờ admin duyệt.', 'We\'ve got your request to cancel {date} at {slot} and will get back to you.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCEL_REQUEST'],
  'un.TUTOR_CANCEL_DECIDED': ['Admin đã quyết định yêu cầu huỷ giờ {date} {slot}.', 'We\'ve made a decision on your request to cancel {date} at {slot}.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCEL_DECIDED'],
  'un.TUTOR_CANCEL_AUTO_REJECTED': ['Yêu cầu huỷ giờ {date} {slot} chưa được duyệt kịp nên bị từ chối: bạn vẫn dạy.', 'We couldn\'t approve your request to cancel {date} at {slot} in time, so please teach as planned.', 'Mục Thông báo của học viên, tutor', 'Sự kiện TUTOR_CANCEL_AUTO_REJECTED'],
  'un.SLOTS_ADMIN': ['Admin đã mở hoặc đóng giờ dạy của bạn. Xem lại lịch.', 'We\'ve changed some of your slots. Take a look at your schedule.', 'Mục Thông báo của học viên, tutor', 'Sự kiện SLOTS_ADMIN'],
  'ad.act.USERS_DELETED': ['Admin xoá users', 'Users deleted by admin', 'Chữ đậm ở dòng nhật ký', 'Hành động USERS_DELETED'],
  'ad.act.MONTH_EXPORTED': ['Xuất dữ liệu thô tháng', 'Raw monthly data exported', 'Chữ đậm ở dòng nhật ký', 'Hành động MONTH_EXPORTED'],
};

// ── Câu báo lỗi từ máy chủ: r.MÃ, cột vi và en. Tiếng Việt lấy từ REASON_TEXT_VI (Config.gs) trừ khi có REASON_VI_OVERRIDE_. ──
var REASON_TEXT_EN_ = {
  DISABLED: 'Booking is paused right now. Message us on Zalo and we\'ll help.',
  NOT_ACTIVE: 'Your account isn\'t active yet.',
  SUSPENDED: 'Your account is on hold. Please get in touch with us.',
  DEADLINE: 'It\'s too late to book this time.',
  INVALID_SLOT: 'This time isn\'t available.',
  ONE_PER_DAY: 'You can only book 1 lesson a day.',
  NO_PACKAGE: 'You don\'t have a package yet. Get one to start booking.',
  EXPIRED: 'Your package has ended. Renew it to keep booking.',
  OUT_OF_RANGE: 'This date falls outside your package.',
  NO_SESSIONS: 'You\'ve used all the lessons in your package.',
  NO_TUTOR: 'No tutors are free at this time. Please try another one.',
  CANCEL_DEADLINE: 'It\'s too late to cancel. The deadline was 15:00 the day before.',
  FORBIDDEN: 'You don\'t have permission to do that.',
  NOT_FOUND: 'We couldn\'t find that.',
  INVALID_PHONE: 'Please check the phone number. It can be up to 40 characters.',
  TRIAL_USED: 'You can only use the trial once per email.',
  PACKAGE_CONTACT: 'This package isn\'t sold online. Message us on Zalo to get it.',
  PACKAGE_BROKEN: 'We\'re updating this package, so you can\'t buy it right now. Message us on Zalo or choose another one.',
  PACKAGE_PRICE_BAD: 'The price in the PACKAGES tab (price_vnd column) isn\'t a valid amount. Fix that cell, then approve again.',
  MISSING_SCREENSHOT: 'Please upload your payment screenshot.',
  MISSING_CONSENT: 'Please agree to the privacy policy to continue.',
  INVALID_INPUT: 'Something doesn\'t look right. Please check your details and try again.',
  TOO_EARLY: 'This lesson hasn\'t started yet.',
  RATE_LIMITED: 'That\'s a few too many tries. Please wait {minutes} min and try again.',
  REG_RATE_LIMITED: 'We\'re getting a lot of sign-ups right now. Try again in a few minutes or message us on Zalo.',
  SLOT_BLOCKED: 'This slot is locked because your cancellation was approved. Only we can reopen it.',
  BUSY: 'It\'s busy right now. Please try again in a few seconds.',
  IN_PROGRESS: 'We\'re still working on your last request. Give it a few seconds.',
  TOO_FAR: 'You can only plan a few weeks ahead. Please choose an earlier date.',
  LINK_INVALID: 'This login link isn\'t valid. Please request a new one.',
  LINK_USED: 'This login link has already been used. Please request a new one.',
  LINK_EXPIRED: 'This login link has expired. Please request a new one.',
  SESSION_INVALID: 'You\'ve been logged out. Please log in again.',
  SERVER_ERROR: 'Something went wrong, and we\'ve been notified. Try again in a few minutes or message us on Zalo.',
  MAINT_READONLY: 'We\'re doing some maintenance{until}. You can still see your schedule, but changes are paused.',
  MAINT_CLOSED: 'We\'re down for maintenance{until}. Please check back soon or message us on Zalo.',
  GLOGIN_INVALID: 'We couldn\'t verify your Google login. Tap the Google login button again.',
  GLOGIN_EXPIRED: 'Your Google login timed out after 2 minutes. Tap the Google login button again.',
  GLOGIN_USED: 'This Google login has already been used. Tap the Google login button again.',
  GLOGIN_DENIED: '{email} doesn\'t have access. Use the Google account you have on file with thaiput, or log in with an email link.',
  SLOT_STARTED: 'This lesson has already started, so you can\'t change the tutor. If the tutor didn\'t teach, choose "Tutor no-show / tech issue".',
  LINK_COOLDOWN: 'If that email has an account, we sent a link at {sent}. Check your spam folder too. You can ask for a new one after {next}.',
  TUTOR_WEEK_LOCKED: 'This week is locked, so you can\'t add slots. Message us if you\'d like to open more.',
  CANCEL_UNDECIDED: 'We\'re still reviewing your request to cancel this slot. You can confirm the result once we\'ve decided.',
  SLOT_HAS_STUDENT: 'A student has booked this slot, so you can\'t close it here. Use Change tutor or Cancel lesson.',
  SLOT_CANCEL_PENDING: 'The tutor has asked to cancel this slot. Approve or decline that request first.',
  TUTOR_INACTIVE: 'This tutor account isn\'t active.',
  NEED_CONFIRM: 'Please confirm once more. Only choose this if you have clear proof.',
  RESULT_CLOSED: 'It\'s too late to confirm the result of this lesson.',
  REPORT_CLOSED: 'It\'s too late to report this lesson.',
  DUPLICATE_ID: 'Two lessons had the same code, so we\'ve just separated them. Reload the page and try again. If it still doesn\'t work, message us.',
  STALE_PAGE: 'This page is out of date, so nothing was changed. Reload the page and try again.',
  DUPLICATE_ACCOUNT: 'Two accounts share the same code, so nothing was changed. Please message us.'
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
  NEED_CONFIRM: 'Tutor chọn lỗi phía học viên, hoặc học viên báo, mà chưa xác nhận lần hai', RESULT_CLOSED: 'Tutor chọn kết quả sau hạn', REPORT_CLOSED: 'Học viên báo sau hạn STUDENT_REPORT_HOURS',
  DUPLICATE_ID: 'Thao tác trên mã buổi đang trùng mà không xác định được đúng buổi của người bấm',
  STALE_PAGE: 'Trang gửi mã của dòng đã đổi (mã bị tách, hay dòng bị sửa sau khi mở trang)', DUPLICATE_ACCOUNT: 'Hai dòng USERS trùng mã mà không biết dữ liệu là của ai'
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
  var cache = null, stamp = '', keyVi = '', keyEn = '';
  // Hai khoá bộ đệm (một cho mỗi thứ tiếng): mỗi giá trị bộ đệm Google tối đa 100KB. Khoá mang dấu phiên bản đọc TRƯỚC khi mở tab.
  try {
    cache = CacheService.getScriptCache();
    stamp = cacheStamp_(CONTENT_STAMP_);
    var base = CONTENT_CACHE_KEY_ + '_' + stamp;
    keyVi = base + '_vi'; keyEn = base + '_en';
    var hit = cache.getAll([keyVi, keyEn]);
    if (hit && hit[keyVi] && hit[keyEn]) {
      var vi = JSON.parse(hit[keyVi]), en = JSON.parse(hit[keyEn]), m = {};
      Object.keys(vi).forEach(function (k) { m[k] = [vi[k], en[k] !== undefined ? en[k] : vi[k]]; });
      return m;
    }
  } catch (e) { cache = null; }
  var out = {}, defs = contentDefaults_();
  Object.keys(defs).forEach(function (k) { out[k] = [defs[k].vi, defs[k].en || defs[k].vi]; });
  var cell = function (v) { return v === undefined || v === null ? '' : String(v); }, read = false;
  try {
    dropStaleTables_(['CONTENT'], stamp);   // tab đã đọc trước đó trong lượt mà admin vừa sửa: đọc lại (8.2.6)
    table_('CONTENT').all().forEach(function (r) {
      var k = String(r.key || '').trim(); if (!k) return;
      var cur = out[k] || ['', ''];
      var vi = cell(r.vi), en = cell(r.en);
      if (vi !== '') cur[0] = vi.trim() === '-' ? '' : vi;
      if (en !== '') cur[1] = en.trim() === '-' ? '' : en;
      else if (!out[k]) cur[1] = cur[0];   // key admin tự thêm, chỉ có tiếng Việt
      out[k] = cur;
    });
    read = true;
  } catch (e) { }
  try {
    if (cache && read) {   // đọc tab lỗi thì không nhớ chữ gốc đè lên chữ admin
      var pv = {}, pe = {};
      Object.keys(out).forEach(function (k) { pv[k] = out[k][0]; pe[k] = out[k][1]; });
      var put = {}; put[keyVi] = JSON.stringify(pv); put[keyEn] = JSON.stringify(pe);
      cache.putAll(put, CONTENT_CACHE_SECONDS_);
    }
  } catch (e) { }
  return out;
}
function clearContentCache_() {
  TEMPLATE_CACHE_ = null; CONTENT_MEMO_ = null; USER_LANG_MEMO_ = null;
  try { SpreadsheetApp.flush(); } catch (e) { }   // chữ vừa ghi tới Sheets rồi mới đổi dấu, lượt đọc sau không nhớ lại chữ cũ
  bumpCacheStamp_(CONTENT_STAMP_);
}
/** Một chữ của web ở server (ví dụ câu trong email), có thay {bien}. lang mặc định tiếng Việt. */
function contentText_(key, vars, lang) {
  var m = contentMap_(), i = normLang_(lang) === 'en' ? 1 : 0, e = m[key], d = contentDefaults_()[key];
  var s = e ? String(e[i]) : String(d ? d[normLang_(lang)] : key);   // '' (ô ghi -) là cố ý để trống
  // Số ít, số nhiều như T.t ở trình duyệt: "{n:lesson|lessons}" chọn theo vars.n (thư, thông báo dựng ở máy chủ).
  return s.replace(/\{(\w+)(?::([^{}|]*)\|([^{}]*))?\}/g, function (x, k, one, many) {
    if (!vars || vars[k] === undefined) return x;
    return one === undefined ? String(vars[k]) : Number(vars[k]) === 1 ? one : many;
  });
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
