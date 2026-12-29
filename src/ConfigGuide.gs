/**
 * ConfigGuide.gs · Cột huong_dan của tab CONFIG (8.1.14): ý nghĩa và cách dùng từng khoá, viết cho admin đọc ngay trong Sheets.
 * Menu 1 ghi lại cột này (chữ sửa tay trong cột bị ghi đè); ghi chú riêng của admin để ở cột note, menu 1 không đụng tới.
 * Thêm khoá mới vào DEFAULTS_ thì phải thêm giải thích ở đây (test I376). Giá trị mặc định do cfgGuideText_ tự nối vào cuối.
 */
var CONFIG_GUIDE_ = {
  PKG_TRIAL_DAYS: 'Số ngày của gói Học thử. Chỉ dùng lúc menu 1 tạo dòng gói lần đầu. Muốn đổi gói đang bán: sửa cột days ở tab PACKAGES, sửa ở đây không có tác dụng.',
  PKG_2W_DAYS: 'Số ngày của gói 2 tuần. Chỉ dùng lúc menu 1 tạo dòng gói lần đầu. Muốn đổi gói đang bán: sửa cột days ở tab PACKAGES.',
  PKG_1M_DAYS: 'Số ngày của gói 1 tháng. Chỉ dùng lúc menu 1 tạo dòng gói lần đầu. Muốn đổi gói đang bán: sửa cột days ở tab PACKAGES.',
  PKG_10_DAYS: 'Số ngày của gói 10 buổi (PASS_10). Chỉ dùng lúc menu 1 tạo dòng gói lần đầu; sau đó sửa cột days ở tab PACKAGES.',
  PKG_10_SESSIONS: 'Số buổi của gói 10 buổi (PASS_10). Chỉ dùng lúc menu 1 tạo dòng gói lần đầu; sau đó sửa cột sessions ở tab PACKAGES.',
  PKG_20_DAYS: 'Số ngày của gói 20 buổi (PASS_20). Chỉ dùng lúc menu 1 tạo dòng gói lần đầu; sau đó sửa cột days ở tab PACKAGES.',
  PKG_20_SESSIONS: 'Số buổi của gói 20 buổi (PASS_20). Chỉ dùng lúc menu 1 tạo dòng gói lần đầu; sau đó sửa cột sessions ở tab PACKAGES.',
  TRIAL_SESSIONS: 'Số buổi của gói Học thử. Chỉ dùng lúc menu 1 tạo dòng gói lần đầu; sau đó sửa cột sessions ở tab PACKAGES.',
  INACTIVE_AUTO_ACTIVATE_DAYS: 'Học viên mua gói mà không đặt buổi nào: quá số ngày này thì gói tự bắt đầu tính hạn. Điền số ngày. Tăng lên nếu muốn cho học viên giữ gói lâu hơn.',
  MAX_BOOKINGS_PER_DAY: 'Mỗi học viên được đặt tối đa mấy buổi trong một ngày. Điền số nguyên từ 1.',
  COMP_DAYS_PER_SESSION: 'Bù buổi cho gói không giới hạn số buổi (2 tuần, 1 tháng): mỗi buổi lỗi phía trường thì hạn gói cộng chừng này ngày. Điền số ngày.',
  COMP_DAYS_TRIAL: 'Bù buổi cho gói Học thử: trả lại lượt và cộng chừng này ngày để học viên còn kịp đặt. Tổng không vượt COMP_TRIAL_MAX_DAYS.',
  COMP_TRIAL_MAX_DAYS: 'Trần tổng số ngày bù cho một gói Học thử. Đang bằng COMP_DAYS_TRIAL, nghĩa là chỉ cộng ngày một lần; lần sau chỉ trả lại lượt.',
  COMP_DAYS_COUNTED: 'Bù buổi cho gói 10, 20 buổi: mỗi buổi được bù trả lại 1 lượt và cộng chừng này ngày, không giới hạn số lần.',
  COMP_REOPEN_DAYS: 'Gói đã hết hạn chưa quá số ngày này mà có buổi được bù: hệ thống tự cộng ngày và mở lại gói. Quá số ngày này: chỉ báo admin để cộng tay.',
  TECH_TASK_DAYS: 'Buổi Vấn đề kỹ thuật cũ (trước 8.2.2) chưa ai quyết: còn nằm trong việc cần xử lý của admin trong bấy nhiêu ngày sau buổi học; quá hạn hệ thống tự ghi Vắng tutor (tutor không lương, học viên được bù) và thôi nhắc. Mặc định 14.',
  TECH_DECIDE_HOURS: 'Buổi Vấn đề kỹ thuật mà admin chưa chọn lỗi: sau số giờ này coi là lỗi tutor (tutor không lương, học viên được bù). Admin vẫn đổi lại được sau đó.',
  PKG_EDITORS: 'Email được sửa end_date và comp_days_admin ở tab STUDENT_PACKAGES. Nhiều email cách nhau dấu phẩy. Trống = chỉ ADMIN_EMAIL. Sửa đúng người mà vẫn bị trả lại ô cũ: thêm chữ ADMIN vào danh sách (Google đôi khi không cho biết người sửa).',
  TRIAL_ONCE_PER_EMAIL: 'TRUE = mỗi email chỉ mua gói Học thử một lần, tính cả đơn đang chờ duyệt. FALSE = mua lại được.',
  BOOKING_CUTOFF_HOUR: 'Hạn đặt buổi: trước giờ này của ngày hôm trước. Điền giờ từ 0 đến 23. Ví dụ 15: buổi thứ Ba phải đặt trước 15:00 thứ Hai. Đổi ô này thì xem lại TUTOR_DEADLINE_AT.',
  BOOKING_LEAD_HOURS: '0 = theo BOOKING_CUTOFF_HOUR. Số lớn hơn 0 = cho đặt cả trong ngày, miễn trước giờ học ít nhất chừng ấy tiếng. Ví dụ 3: lúc 16:00 đặt được buổi từ 19:00. Hạn huỷ không đổi theo ô này.',
  BOOK_UNTIL_START: 'CHỈ ĐỂ THỬ. TRUE = đặt được tới sát giờ học, bỏ qua hai ô trên. Khi chạy thật luôn để FALSE.',
  CANCEL_CUTOFF_HOUR: 'Hạn học viên tự huỷ: trước giờ này của ngày hôm trước. Điền giờ từ 0 đến 23. Sau hạn, học viên phải nhắn admin và buổi bị trừ lượt.',
  BOOKING_ENABLED: 'FALSE = tạm dừng nhận đặt lịch, học viên vẫn xem được trang. TRUE = bình thường. Muốn dừng cả hệ thống: dùng MAINTENANCE_MODE.',
  BOOKING_HORIZON_DAYS: 'Học viên đặt xa nhất và tutor mở giờ xa nhất bao nhiêu ngày tính từ hôm nay. Điền số ngày.',
  REG_MAX_PER_HOUR: 'Chống spam form đăng ký: tối đa bao nhiêu đơn mỗi giờ cho cả hệ thống. Tăng tạm khi chạy quảng cáo mà khách báo form bận.',
  SLOT_START: 'Giờ học đầu tiên trong ngày. Điền dạng 08:00.',
  SLOT_LAST: 'Giờ bắt đầu của buổi cuối cùng trong ngày. Điền dạng 23:30.',
  SLOT_MINUTES: 'Khoảng cách giữa hai giờ học (phút). Đang có buổi và giờ rảnh thì KHÔNG đổi ô này, hỏi người phụ trách code trước.',
  ASSIGN_STRATEGY: 'Chỉ để ghi nhớ cách chia tutor. Hệ thống luôn chia xoay vòng trong nhóm tutor ít buổi nhất tuần. Sửa ô này không có tác dụng.',
  TUTOR_CANCEL_DECIDE_BEFORE_HOURS: 'Tutor xin huỷ giờ đã có học viên: còn chừng này tiếng tới giờ học mà admin chưa quyết thì hệ thống tự Từ chối (tutor vẫn phải dạy). Điền số giờ.',
  TUTOR_REMIND_AT: 'Lúc nhắc tutor chưa mở giờ nào cho tuần sau. Viết THỨ GIỜ: thứ là MON TUE WED THU FRI SAT SUN, giờ 0 đến 23. Ví dụ FRI 15. Nhiều mốc cách nhau dấu phẩy: FRI 15,SAT 10.',
  TUTOR_DEADLINE_AT: 'Hạn tutor chốt lịch tuần sau, viết THỨ GIỜ. Sau hạn, tutor không tự thêm giờ, bỏ giờ phải xin admin. Phải sớm hơn hạn đặt buổi thứ Hai (15:00 Chủ nhật). Gõ sai: dùng mặc định và menu 2 báo.',
  STUDENT_WEEK_BANNER_FROM: 'Từ lúc này trang học viên hiện khung "Tuần sau đã có giờ trống". Viết THỨ GIỜ, ví dụ SAT 00 là đầu ngày thứ Bảy.',
  PAYROLL_STATUSES: 'Trạng thái buổi được tính lương, cách nhau dấu phẩy. ẢNH HƯỞNG LƯƠNG của mọi tutor. Buổi kỹ thuật tính riêng theo lỗi admin chọn, không ghi ở đây. Muốn trả lương buổi huỷ muộn: thêm CANCELLED_LATE.',
  RESULT_NOTICE_AFTER_HOURS: 'Sau giờ kết thúc buổi học chừng này giờ mà tutor chưa chọn kết quả: báo đỏ trên trang tutor và trang quản trị, gửi email nhắc tutor.',
  RESULT_EXPIRE_AFTER_HOURS: 'Sau giờ kết thúc buổi học chừng này giờ mà vẫn chưa có kết quả: buổi tính là đã học cho học viên (trừ lượt), tutor không có lương buổi đó. Admin vẫn đổi lại được.',
  RESULT_EXPIRE_AFTER_NOTICE_HOURS: 'Thời gian ít nhất từ lúc báo đỏ tới hạn chốt kết quả, để tutor luôn kịp chọn kết quả. Điền số giờ.',
  RESULT_LAST_CALL_HOURS: 'Email nhắc tutor lần cuối trước hạn chọn kết quả chừng này giờ. Điền số giờ.',
  STUDENT_REPORT_HOURS: 'Học viên báo vắng, lỗi kỹ thuật (phía tutor hoặc phía mình), hoặc kháng cáo được trong chừng này giờ sau giờ kết thúc buổi (hoặc sau lúc tutor chọn kết quả, lấy mốc muộn hơn). Điền số giờ.',
  HISTORY_SHOW_DAYS: 'Lịch sử trên trang học viên, tutor chỉ hiện buổi trong chừng này ngày gần đây. Dữ liệu trong Sheets giữ nguyên. Điền số ngày.',
  HISTORY_PAGE: 'Lịch sử trên trang học viên mỗi lần tải chừng này buổi, còn nữa thì bấm Xem thêm. Điền số nguyên từ 1.',
  HISTORY_PAGE_TUTOR: 'Lịch sử trên trang tutor mỗi lần tải chừng này buổi, còn nữa thì bấm Xem thêm. Điền số nguyên từ 1.',
  HIDE_BOOKINGS_AT: 'Tab BOOKINGS đủ chừng này dòng đang hiện thì job mỗi giờ ẩn bớt dòng đầu (không xoá). 0 = tắt.',
  HIDE_BOOKINGS_COUNT: 'Mỗi lần ẩn chừng này dòng đầu của BOOKINGS. Dòng còn việc chờ xử lý không bị ẩn. 0 = tắt.',
  REASSIGN_STUCK_HOURS: 'Buổi kẹt ở Chờ đổi tutor quá chừng này giờ thì gửi admin một email Khẩn. -1 = tắt.',
  STUDENT_LINK_MINUTES: 'Link đăng nhập gửi cho học viên dùng được trong bao nhiêu phút.',
  STUDENT_LINK_MAX_USES: 'Link đăng nhập của học viên bấm được mấy lần trong hạn. 0 = không giới hạn.',
  TUTOR_LINK_MINUTES: 'Link đăng nhập gửi cho tutor dùng được trong bao nhiêu phút.',
  TUTOR_LINK_MAX_USES: 'Link đăng nhập của tutor bấm được mấy lần trong hạn. 0 = không giới hạn.',
  ADMIN_LINK_MINUTES: 'Link đăng nhập gửi cho admin dùng được trong bao nhiêu phút (1440 = 24 giờ). Giảm xuống cho an toàn hơn.',
  ADMIN_LINK_MAX_USES: 'Link đăng nhập của admin bấm được mấy lần trong hạn. 0 = không giới hạn. Đặt 1 để thư lỡ bị chuyển tiếp không dùng lại được.',
  LOGIN_LINK_COOLDOWN_MINUTES: 'Mỗi email chỉ xin được một link đăng nhập trong chừng này phút. Admin gửi hộ bằng menu thì không bị giới hạn. Học viên hay kêu chờ lâu: đặt 15.',
  SESSION_DAYS: 'Học viên bấm link một lần thì được giữ đăng nhập bao nhiêu ngày.',
  TUTOR_SESSION_DAYS: 'Tutor bấm link một lần thì được giữ đăng nhập bao nhiêu ngày.',
  ADMIN_SESSION_DAYS: 'Admin đăng nhập một lần thì được giữ đăng nhập bao nhiêu ngày. Giảm xuống nếu dùng máy chung.',
  ADMIN_LINK_LOGIN: 'TRUE = admin đăng nhập được bằng link qua email. FALSE = admin chỉ đăng nhập bằng Google. Chỉ tắt khi đăng nhập Google đã chạy ổn ít nhất một tuần, không thì tự khoá mình ở ngoài.',
  STAFF_NEW_LOGIN_EMAIL: 'TRUE = gửi email "Có đăng nhập mới" cho chính người vừa đăng nhập, với vai trò ghi ở NEW_LOGIN_EMAIL_ROLES. FALSE = tắt hết.',
  NEW_LOGIN_EMAIL_ROLES: 'Vai trò nhận email "Có đăng nhập mới", cách nhau dấu phẩy: ADMIN hoặc ADMIN,TUTOR.',
  SESSION_CACHE_SECONDS: 'Số giây hệ thống nhớ phiên đăng nhập để trang mở nhanh hơn. Thường không cần sửa. Khoá tài khoản vẫn có hiệu lực ngay.',
  AUTH_PURGE_AFTER_DAYS: 'Mỗi ngày dọn khỏi tab AUTH các link và phiên đã hết hạn quá chừng này ngày. Thường không cần sửa.',
  GOOGLE_LOGIN_URL: 'Link /exec của dự án phụ đăng nhập bằng Google (Phần M của hướng dẫn vận hành). Trống = không hiện nút đăng nhập Google.',
  GOOGLE_LOGIN_ROLES: 'Vai trò được đăng nhập bằng Google, cách nhau dấu phẩy: ADMIN hoặc ADMIN,TUTOR.',
  ALLOW_DATA_RESET: 'TRUE = menu Xoá dữ liệu test chạy được. NGUY HIỂM khi đã có học viên thật: luôn để FALSE. Hệ thống tự đặt TRUE ở STAGING, FALSE ở PRODUCTION.',
  REMINDER_BEFORE_MINUTES: 'Gửi email nhắc học viên và tutor trước giờ học bao nhiêu phút.',
  REMINDER_WINDOW_MINUTES: 'Khoảng thời gian mỗi lượt quét buổi cần nhắc, bằng nhịp chạy tự động. Giữ nguyên, sửa sai thì có buổi không được nhắc.',
  EXPIRY_NOTICE_DAYS: 'Gói còn từ chừng này ngày trở xuống thì nhắc học viên gia hạn (email và khung trên trang). -1 = tắt.',
  LOW_SESSIONS_NOTICE: 'Gói có số buổi còn từ chừng này lượt chưa đặt trở xuống thì nhắc học viên, mỗi gói một lần. Gói Học thử luôn nhắc khi còn 1 lượt. -1 = tắt.',
  PRICE_MIN_VND: 'Chặn gõ nhầm giá: gói có giá lớn hơn 0 mà nhỏ hơn số này bị coi là sai dạng, tạm ẩn khỏi trang đăng ký và báo admin. 0 = không kiểm tra.',
  MAIL_FROM_NAME: 'Tên người gửi hiện trong hộp thư của học viên và tutor.',
  MAIL_TRANSPORT: 'Đường gửi email. GMAILAPP = Gmail (bình thường). MAILAPP = dự phòng khi GMAILAPP hỏng. RESEND = dịch vụ Resend, phải cài khoá trước (mục N4 của hướng dẫn vận hành). Gõ sai: dùng GMAILAPP.',
  MAIL_FROM_ADDRESS: 'Chỉ dùng khi MAIL_TRANSPORT = RESEND: địa chỉ gửi thuộc tên miền đã xác minh ở Resend. Thư trả lời vẫn về ADMIN_EMAIL.',
  MAIL_DAILY_CAP: 'Chỉ dùng khi MAIL_TRANSPORT = RESEND: số người nhận tối đa mỗi ngày, đặt theo gói Resend đang dùng. 0 = không giới hạn.',
  ADMIN_EMAIL: 'Địa chỉ duy nhất nhận email hệ thống, cũng là nơi nhận thư trả lời. Phải trùng tài khoản đang chạy hệ thống.',
  MAIL_LOW_QUOTA_RESERVE: 'Hạn mức email trong ngày còn từ số này trở xuống thì tạm hoãn email ít quan trọng (nhắc buổi, sắp hết hạn) để dành cho email quan trọng.',
  MARKETING_QUOTA_RESERVE: 'Email marketing dừng khi hạn mức trong ngày chỉ còn chừng này, để dành cho email hệ thống. Khi dùng RESEND, số này phải nhỏ hơn MAIL_DAILY_CAP thì marketing mới gửi được.',
  MORNING_REMINDER_HOUR: 'Giờ gửi email buổi sáng liệt kê buổi học trong ngày cho từng người. Điền giờ, ví dụ 8. -1 = tắt.',
  DIGEST_HOUR: 'Giờ gửi email tổng hợp buổi tối cho admin. Điền giờ từ 0 đến 23. -1 = tắt.',
  DIGEST_NOON_HOUR: 'Giờ gửi email tổng hợp buổi trưa cho admin. -1 = tắt, khi đó email tối gồm cả ngày.',
  DIGEST_ROUTINE_EVENTS: 'Loại thông báo coi là việc thường: không đưa vào email tổng hợp (vẫn xem được ở tab NOTIFICATIONS). Điền mã ở cột event của tab NOTIFY_RULES, cách nhau dấu phẩy. Dấu - = không có việc thường. Mức Khẩn và Cần xử lý luôn được liệt kê.',
  ADMIN_JOIN_MEET: 'TRUE = thêm admin làm khách của mọi buổi học (không gửi thư mời) để vào được mọi phòng Meet. FALSE = không thêm.',
  CALENDAR_MODE: 'Lúc tạo sự kiện Calendar và link Meet. QUEUE = khoảng 5 phút sau khi đặt, trừ giờ yên tĩnh (nên dùng). NIGHTLY = gom tạo một lần mỗi tối. INLINE = tạo ngay lúc bấm Đặt, chậm khi đông người. Gõ sai: dùng QUEUE.',
  CALENDAR_NIGHTLY_HOUR: 'Chỉ dùng khi CALENDAR_MODE = NIGHTLY: giờ bắt đầu gom tạo sự kiện.',
  CALENDAR_QUIET_FROM: 'Chỉ dùng khi CALENDAR_MODE = QUEUE: giờ bắt đầu yên tĩnh, từ giờ này không gửi thư mời để khỏi làm phiền ban đêm.',
  CALENDAR_QUIET_TO: 'Chỉ dùng khi CALENDAR_MODE = QUEUE: giờ hết yên tĩnh, thư mời dồn từ đêm được gửi từ giờ này.',
  CALENDAR_MIN_LEAD_HOURS: 'Buổi bắt đầu trong chừng này giờ tới thì tạo sự kiện ngay, kể cả đang giờ yên tĩnh.',
  CALENDAR_BATCH_MAX: 'Mỗi lượt tự động tạo tối đa chừng này sự kiện. Thường không cần sửa; đặt quá lớn thì lượt chạy có thể quá giờ Google cho phép.',
  CALENDAR_MAX_ATTEMPTS: 'Tạo sự kiện lỗi quá chừng này lần thì dừng thử và báo admin mức Khẩn.',
  SLOT_CACHE_SECONDS: 'Số giây dùng chung một danh sách giờ trống cho mọi học viên, để trang nhanh. 0 = tắt. Lúc đặt hệ thống luôn kiểm lại nên không bao giờ đặt trùng.',
  MEET_MODE: 'AUTO = mỗi buổi một link Meet mới. TUTOR_ROOM = dùng phòng cố định của từng tutor (cột meet_room ở tab USERS), tutor tự duyệt người vào.',
  ADMIN_PHONE: 'Số điện thoại admin, để admin tra cứu. Trang web không có nút gọi.',
  ADMIN_ZALO_URL: 'Link Zalo của admin, dùng cho nút Zalo trên trang, nút liên hệ và chân email. Phải bắt đầu bằng https://. Trống = không có nút.',
  SCHOOL_NAME: 'Tên trường hiện trên web, email và sự kiện Calendar.',
  SCHOOL_DOMAIN: 'Chỉ để ghi nhớ tên miền của trường, ví dụ thaiput.vn. Hệ thống không đọc ô này, sửa không có tác dụng.',
  SCHOOL_SITE_URL: 'Link trang giới thiệu của trường, dùng cho nút Website. Phải bắt đầu bằng https://.',
  WEBAPP_URL: 'BẮT BUỘC. Link /exec của lần triển khai trang web. Mọi link trong email dùng link này; sai hoặc trống thì học viên bấm link không vào được. Triển khai mới ra link khác thì phải dán lại ở đây.',
  POLICY_URL: 'Link trang chính sách, hiện ở form đăng ký. Trống = không hiện link.',
  BANK_NAME: 'Tên ngân hàng hiện ở form đăng ký và gia hạn. Đổi tài khoản nhận tiền thì sửa đủ ba ô BANK_ và ảnh BANK_QR_IMAGE.',
  BANK_ACCOUNT: 'Số tài khoản nhận chuyển khoản, hiện cho học viên. Gõ sai là tiền đi nhầm: sửa xong mở trang đăng ký kiểm lại.',
  BANK_HOLDER: 'Tên chủ tài khoản nhận chuyển khoản, hiện cho học viên.',
  BANK_QR_IMAGE: 'Ảnh mã QR chuyển khoản: link chia sẻ Google Drive hoặc mã file. Ảnh vuông, dưới 300 KB. Trống = không hiện ô QR. Thay ảnh xong chạy menu 2 để trang hiện ảnh mới ngay.',
  LESSON_CALENDAR_ID: 'KHÔNG SỬA. Mã lịch Google chứa mọi buổi học, do menu 1 tự ghi.',
  UPLOADS_FOLDER_ID: 'KHÔNG SỬA. Mã thư mục Drive chứa ảnh chuyển khoản của học viên, do menu 1 tự ghi.',
  BACKUP_FOLDER_ID: 'KHÔNG SỬA. Mã thư mục Drive chứa bản sao dữ liệu mỗi đêm, do menu 1 tự ghi.',
  EXPORT_FOLDER_ID: 'KHÔNG SỬA. Mã thư mục Drive chứa file CSV xuất mỗi tuần, do menu 1 tự ghi.',
  BACKUP_KEEP: 'Giữ lại bao nhiêu bản sao đêm gần nhất. Bản cũ hơn tự bị bỏ. Không áp dụng cho thư mục Releases.',
  ARCHIVE_ENABLED: 'TRUE = tự chuyển dữ liệu cũ sang file lưu trữ theo năm để file chính luôn nhẹ, không mất dòng nào. FALSE = tắt.',
  ARCHIVE_KEEP_MONTHS: 'Giữ buổi học và giờ rảnh trong file chính bao nhiêu tháng gần nhất, ít nhất 3. Buổi của gói còn chạy luôn được giữ.',
  LOG_KEEP_DAYS: 'Giữ nhật ký, email đã gửi và thông báo trong file chính bao nhiêu ngày, ít nhất 30. Muốn báo cáo lương tháng cũ còn đủ nhật ký thì không giảm. Số đo METRICS không theo khoá này: tháng trước được chuyển sang file lưu trữ.',
  ARCHIVE_HOUR: 'Giờ chạy lưu trữ mỗi ngày, sau bản sao đêm. -1 = chỉ chạy khi bấm menu.',
  ARCHIVE_MAX_ROWS: 'Số dòng chuyển trong mỗi lô lưu trữ. Thường không cần sửa.',
  ARCHIVE_FOLDER_ID: 'KHÔNG SỬA. Mã thư mục Drive chứa file lưu trữ. Trống = hệ thống tự tạo ở lần lưu trữ đầu tiên.',
  SHORT_URL_HOME: 'Link rút gọn tới trang đăng ký, ví dụ https://dangky.thaiput.vn. Chỉ hiện ở menu Xem link trang web để tiện sao chép; email vẫn dùng WEBAPP_URL.',
  SHORT_URL_LOGIN: 'Link rút gọn tới trang đăng nhập. Chỉ hiện ở menu Xem link trang web.',
  SHORT_URL_STUDENT: 'Link rút gọn tới trang học viên. Chỉ hiện ở menu Xem link trang web.',
  SHORT_URL_TUTOR: 'Link rút gọn tới trang tutor. Chỉ hiện ở menu Xem link trang web.',
  MAINTENANCE_MODE: 'OFF = bình thường. READONLY = học viên, tutor chỉ xem, không đặt hay huỷ. CLOSED = đóng trang học viên, tutor và form đăng ký. Admin luôn vào được. Nên bật tắt bằng menu.',
  MAINTENANCE_UNTIL: 'Chữ hiện trong câu báo bảo trì, ví dụ 21:00 hôm nay. Trống = không ghi giờ.',
  MOVED_TO_URL: 'Chỉ dùng khi chuyển sang hệ thống mới: link trang web mới, hiện trên trang của hệ thống cũ. Menu Chuyển hệ thống tự ghi. Bình thường để trống.'
};

/** Câu đầy đủ của một khoá: giải thích, rồi giá trị mặc định. Khoá hệ thống không dùng: ''. */
function cfgGuideText_(key) {
  if (!Object.prototype.hasOwnProperty.call(CONFIG_GUIDE_, key)) return '';
  var d = DEFAULTS_[key], shown = d === '' ? 'trống' : d === true ? 'TRUE' : d === false ? 'FALSE' : String(d);
  return CONFIG_GUIDE_[key] + (/^KHÔNG SỬA/.test(CONFIG_GUIDE_[key]) ? '' : ' Mặc định: ' + shown + '.');
}

/** Menu 1: ghi cột huong_dan của tab CONFIG một lần cho cả cột (chỉ khi có ô khác). Khoá lạ giữ nguyên ô. Trả số ô đã đổi. */
function cfgGuideSync_(ss) {
  var sh = ss.getSheetByName('CONFIG'), last = sh ? sh.getLastRow() : 0;
  if (last < 2) return 0;
  var v = sh.getRange(1, 1, last, sh.getLastColumn()).getValues(), head = v[0].map(function (h) { return String(h).trim(); });
  var k = head.indexOf('key'), g = head.indexOf('huong_dan'), n = 0;
  if (k === -1 || g === -1) return 0;
  var col = v.slice(1).map(function (r) {
    var was = String(r[g] === null || r[g] === undefined ? '' : r[g]), now = cfgGuideText_(cfgKeyNorm_(r[k])) || was;
    if (now !== was) n++;
    return [now];
  });
  if (!n) return 0;
  sh.getRange(2, g + 1, col.length, 1).setValues(col);
  try { sh.setColumnWidth(g + 1, 620); sh.getRange(2, g + 1, col.length, 1).setWrap(true); } catch (e) { }
  return n;
}
