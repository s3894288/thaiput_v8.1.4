/**
 * Config.gs · Cấu hình tập trung (v8)
 *
 * Hai lớp cấu hình:
 *   1. Script Properties (do Setup ghi, admin không cần đụng):
 *        ENV               STAGING | PRODUCTION
 *        DB_ID_STAGING     id file THAIPUT_DB_STAGING
 *        DB_ID_PRODUCTION  id file THAIPUT_DB
 *        SIM_NOW           giờ giả lập (chỉ có tác dụng khi ENV khác PRODUCTION)
 *   2. Tab CONFIG trong file DB (admin sửa được, không cần sửa code). Đọc bằng cfg_(key).
 *      Khoá nào không có trong tab thì dùng giá trị mặc định ở DEFAULTS_ dưới đây.
 *
 * Mọi khoá nghiệp vụ tương ứng một câu trong docs/01_QUYET_DINH_50_CAU.md (đã chốt).
 */

var APP = {
  VERSION: '8.2.2',
  VERSION_DATE: '26/12/2026',   // ngày phát hành (dd/mm/yyyy), hiện ở dòng đầu menu 1, dist/Code.gs, thông báo cập nhật
  NAME: 'thaiput',
  TIMEZONE: 'Asia/Ho_Chi_Minh'
};

var DEFAULTS_ = {
  // Gói học (câu 1 đến 8)
  PKG_TRIAL_DAYS: 7,
  PKG_2W_DAYS: 14,
  PKG_1M_DAYS: 30,
  // Chunk 5S: gói tính số buổi trong hạn ngày (mỗi ngày 1 buổi). Chỉ dùng khi menu 1 gieo dòng PACKAGES; sau đó sửa ở tab PACKAGES.
  PKG_10_DAYS: 30,
  PKG_10_SESSIONS: 10,
  PKG_20_DAYS: 30,
  PKG_20_SESSIONS: 20,
  TRIAL_SESSIONS: 2,
  INACTIVE_AUTO_ACTIVATE_DAYS: 30,
  MAX_BOOKINGS_PER_DAY: 1,
  // Bù buổi (chunk 5M, plan/TU_VAN_BU_BUOI.md). Ngày cộng thêm cho mỗi buổi lỗi phía trường sau khi ngày bắt đầu đã khoá.
  COMP_DAYS_PER_SESSION: 1,
  // Gói Trial: số ngày cộng cho lần bù, và trần tổng (không tính phần thêm để học viên còn kịp đặt).
  COMP_DAYS_TRIAL: 3,
  COMP_TRIAL_MAX_DAYS: 3,
  // Chunk 5S: gói có số buổi khác Trial (10, 20 buổi): mỗi buổi bù hợp lệ cộng số ngày này, không trần.
  COMP_DAYS_COUNTED: 3,
  // Gói đã hết hạn chưa quá số ngày này mà có buổi trong hạn được bù: tự cộng ngày và mở lại gói (BL47).
  COMP_REOPEN_DAYS: 7,
  // Buổi Vấn đề kỹ thuật mà admin chưa chọn lỗi: sau số giờ này coi như lỗi tutor (đã có kết quả cuối, dùng để khoá ngày bắt đầu).
  TECH_DECIDE_HOURS: 48,
  // 8.2.2: buổi Vấn đề kỹ thuật cũ chưa ai chọn lỗi còn là việc của admin trong bấy nhiêu ngày sau buổi; quá hạn tự ghi Vắng tutor.
  TECH_TASK_DAYS: 14,
  // Email được sửa end_date và comp_days_admin trong tab STUDENT_PACKAGES, cách nhau dấu phẩy. Trống = ADMIN_EMAIL.
  // Gmail thường đôi khi không cho biết email người sửa (ghi là ADMIN): khi đó thêm chữ ADMIN vào ô này.
  PKG_EDITORS: '',
  TRIAL_ONCE_PER_EMAIL: true,

  // Đặt và huỷ (câu 10, 12)
  BOOKING_CUTOFF_HOUR: 15,
  // 0 = luật file 01: đặt trước 15:00 hôm trước. Số > 0 = cho đặt cả trong ngày, miễn là trước giờ học ít nhất chừng ấy tiếng
  // (ví dụ 3: 20:47 đặt được slot 23:30 hôm nay). Hạn huỷ vẫn theo CANCEL_CUTOFF_HOUR.
  BOOKING_LEAD_HOURS: 0,
  // CHỈ ĐỂ TEST: TRUE = đặt được bất cứ lúc nào, miễn là trước giờ bắt đầu buổi học (bỏ qua 2 luật trên).
  // Admin tự thêm dòng này vào tab CONFIG khi cần thử nhanh, xoá dòng hoặc để FALSE khi chạy thật.
  BOOK_UNTIL_START: false,
  CANCEL_CUTOFF_HOUR: 15,
  BOOKING_ENABLED: true,
  // Đặt xa nhất bao nhiêu ngày tới (học viên) và mở lịch xa nhất bao nhiêu ngày (tutor). Trang web hiện 14 ngày.
  BOOKING_HORIZON_DAYS: 28,
  // Chống spam form đăng ký công khai: tối đa bao nhiêu đăng ký mỗi giờ trên toàn hệ thống.
  REG_MAX_PER_HOUR: 20,

  // Khung giờ (brief mục 2)
  SLOT_START: '08:00',
  SLOT_LAST: '23:30',
  SLOT_MINUTES: 30,

  // Tutor (câu 18 đến 25)
  ASSIGN_STRATEGY: 'ROUND_ROBIN_LEAST_LOADED',
  TUTOR_CANCEL_DECIDE_BEFORE_HOURS: 3,
  // Chunk 5J (câu 21 đổi 01/11): mốc dạng "THỨ GIỜ" (MON TUE WED THU FRI SAT SUN, giờ 0 đến 23), áp cho tuần sau.
  // Nhắc tutor chưa mở giờ nào (nhiều mốc cách dấu phẩy), hạn mở lịch (sau hạn bớt giờ phải xin duyệt), lúc bắt đầu hiện thông báo
  // "đã có giờ tuần sau" trên trang học viên. Hạn phải trước hạn đặt buổi thứ Hai (BOOKING_CUTOFF_HOUR Chủ nhật); sai thì dùng mặc định.
  TUTOR_REMIND_AT: 'FRI 15',
  TUTOR_DEADLINE_AT: 'SAT 15',
  STUDENT_WEEK_BANNER_FROM: 'SAT 00',
  PAYROLL_STATUSES: 'COMPLETED,STUDENT_ABSENT',

  // Sau buổi (câu 29, đổi 01/11): quá RESULT_NOTICE_AFTER_HOURS giờ sau giờ kết thúc mà tutor chưa chọn kết quả thì báo đỏ trên
  // trang tutor và trang quản trị; quá RESULT_EXPIRE_AFTER_HOURS giờ, và đã báo đủ RESULT_EXPIRE_AFTER_NOTICE_HOURS giờ, thì buổi
  // thành "Không hoàn thành" (NOT_COMPLETED): không tính lương. Không còn tự Hoàn thành.
  // 8.2.0: hạn 48 thành 72 giờ (menu 1 đổi ô còn đúng 48 một lần, MIG_RESULT_72).
  RESULT_NOTICE_AFTER_HOURS: 24,
  RESULT_EXPIRE_AFTER_HOURS: 72,
  RESULT_EXPIRE_AFTER_NOTICE_HOURS: 24,
  // 8.2.0: email nhắc tutor lần cuối trước hạn chừng này giờ.
  RESULT_LAST_CALL_HOURS: 24,
  // 8.2.0: học viên báo vắng, lỗi kỹ thuật (phía tutor hoặc phía mình), hoặc kháng cáo trong chừng này giờ sau giờ kết thúc (hoặc sau lúc tutor chọn kết quả, lấy mốc muộn hơn).
  STUDENT_REPORT_HOURS: 72,
  // 8.2.0: lịch sử trên trang học viên, tutor: chỉ buổi trong số ngày này; mỗi lần tải HISTORY_PAGE (học viên), HISTORY_PAGE_TUTOR (tutor) buổi.
  HISTORY_SHOW_DAYS: 60,
  HISTORY_PAGE: 30,
  HISTORY_PAGE_TUTOR: 60,
  // 8.2.0: ẩn dòng cũ ở BOOKINGS: đủ HIDE_BOOKINGS_AT dòng đang hiện thì ẩn HIDE_BOOKINGS_COUNT dòng đầu (RowHide.gs). 0 = tắt.
  HIDE_BOOKINGS_AT: 500,
  HIDE_BOOKINGS_COUNT: 200,
  // Chunk 5N: buổi ở trạng thái Chờ đổi tutor (PENDING_REASSIGN) quá số giờ này thì job mỗi giờ báo admin (REASSIGN_STUCK). -1 = tắt.
  REASSIGN_STUCK_HOURS: 1,

  // Đăng nhập (câu 32, đổi 01/11 chunk 5J): theo vai trò. MAX_USES 0 = bấm không giới hạn trong hạn link.
  STUDENT_LINK_MINUTES: 15,
  STUDENT_LINK_MAX_USES: 0,
  TUTOR_LINK_MINUTES: 15,
  TUTOR_LINK_MAX_USES: 0,
  ADMIN_LINK_MINUTES: 1440,
  ADMIN_LINK_MAX_USES: 0,
  // Mỗi email xin link tối đa 1 lần trong số phút này (mọi vai trò; admin gửi hộ bằng menu không bị giới hạn).
  LOGIN_LINK_COOLDOWN_MINUTES: 60,
  SESSION_DAYS: 30,
  // Phiên của tutor sống bao nhiêu ngày sau khi bấm link (học viên dùng SESSION_DAYS). 16/10: về 30 như trước chunk 5D.
  TUTOR_SESSION_DAYS: 30,
  ADMIN_SESSION_DAYS: 30,
  // TRUE: admin xin link đăng nhập bằng email được. Tắt (FALSE) khi đăng nhập Google cho admin đã chạy ổn.
  ADMIN_LINK_LOGIN: true,
  // TRUE: mỗi lần đăng nhập, gửi email "Có đăng nhập mới" cho chính người đó, chỉ với vai trò trong NEW_LOGIN_EMAIL_ROLES.
  STAFF_NEW_LOGIN_EMAIL: true,
  // Vai trò nhận email "Có đăng nhập mới", cách nhau dấu phẩy. 16/10: chỉ ADMIN (tutor bỏ phần thiết bị). Bật lại cho tutor: ADMIN,TUTOR.
  NEW_LOGIN_EMAIL_ROLES: 'ADMIN',
  // Bộ nhớ đệm phiên (giây): không đọc cả tab AUTH mỗi lần trang gọi máy chủ.
  SESSION_CACHE_SECONDS: 120,
  // Dọn tab AUTH hằng ngày: xoá link và phiên đã hết hạn quá số ngày này.
  AUTH_PURGE_AFTER_DAYS: 7,
  // Đăng nhập bằng tài khoản Google (dự án phụ "thaiput Google login"). Trống = không hiện nút.
  GOOGLE_LOGIN_URL: '',
  // Vai trò được đăng nhập bằng Google, cách nhau dấu phẩy: ADMIN hoặc ADMIN,TUTOR.
  GOOGLE_LOGIN_ROLES: 'ADMIN',
  // Menu "Xoá dữ liệu test": chỉ chạy khi ô này TRUE. Cài đặt trên STAGING tự ghi TRUE; switchToProduction tự ghi FALSE.
  ALLOW_DATA_RESET: false,

  // Thông báo (câu 41)
  REMINDER_BEFORE_MINUTES: 60,
  REMINDER_WINDOW_MINUTES: 15,
  EXPIRY_NOTICE_DAYS: 3,
  // 8.1.12 (D19): gói có số buổi còn từ ngần này lượt trở xuống thì nhắc học viên (email và trang), mỗi gói một lần; gói Trial: còn 1 lượt.
  // -1 = không nhắc theo số lượt.
  LOW_SESSIONS_NOTICE: 2,
  // 8.1.12 (D21): giá gói lớn hơn 0 mà nhỏ hơn số này là sai dạng (Sheets đã hiểu "850.000" hay "850,000" thành 850 theo ngôn ngữ file).
  PRICE_MIN_VND: 10000,
  MAIL_FROM_NAME: 'thaiput',
  // Chunk 5Q: đường gửi email. GMAILAPP (mặc định, như MailFix cũ), MAILAPP (dự phòng, dễ bị trả về) hoặc RESEND (chunk 5S, khoá ở
  // Script Property RESEND_API_KEY). Xem MailTransport.gs.
  MAIL_TRANSPORT: 'GMAILAPP',
  // Chunk 5S: chỉ dùng khi MAIL_TRANSPORT = RESEND. Địa chỉ gửi thuộc tên miền đã xác minh ở Resend; số người nhận tối đa mỗi ngày
  // qua Resend (100 = gói miễn phí; 0 = không giới hạn).
  MAIL_FROM_ADDRESS: '',
  MAIL_DAILY_CAP: 100,
  ADMIN_EMAIL: 'admin@thaiput.vn',
  // Workspace (mặc định từ 15/10): 1.500 người nhận mỗi ngày cho tài khoản chạy hệ thống. Khi hạn mức còn lại
  // nhỏ hơn hoặc bằng số này, email ưu tiên thấp (nhắc buổi, sắp hết hạn) bị tạm bỏ.
  MAIL_LOW_QUOTA_RESERVE: 15,
  MARKETING_QUOTA_RESERVE: 100,   // chunk 5H: email marketing dừng khi hạn mức email còn lại trong ngày chỉ còn chừng này (giữ cho email hệ thống)
  // Nhắc buổi học buổi sáng, mỗi người 1 email liệt kê buổi trong ngày. -1 = tắt (mặc định từ 15/10 theo quyết định anh Chris).
  // Muốn bật lại: ghi giờ, ví dụ 8 (job chạy mỗi giờ, nên thực tế từ 8:00 đến 8:59).
  MORNING_REMINDER_HOUR: -1,
  // Email tổng hợp cho admin (Digest.gs): giờ lượt tối (DIGEST_HOUR) và lượt trưa (DIGEST_NOON_HOUR). Mỗi sự kiện nằm ở đúng một
  // email. Job chạy mỗi giờ nên thư đi trong khoảng một giờ sau mốc. Ghi -1 để tắt lượt đó; lượt còn lại gồm cả ngày.
  DIGEST_HOUR: 21,
  DIGEST_NOON_HOUR: 12,
  // 8.1.12 (D16): loại thông báo là việc thường, email tổng hợp chỉ đếm gộp và một mình không gửi (mức Khẩn, Cần xử lý luôn được liệt kê).
  // Ghi - để không có việc thường nào. Phải khớp DIGEST_ROUTINE_DEFAULT_ (Digest.gs).
  DIGEST_ROUTINE_EVENTS: 'BOOKED,RESULT_COMPLETED,AUTO_COMPLETED,PACKAGE_STATUS,CALENDAR_NIGHTLY,RELEASE_NOTES',
  // TRUE: thêm email admin (ADMIN_EMAIL) làm khách của mọi buổi học, không gửi thư mời, để admin vào được mọi phòng Meet.
  ADMIN_JOIN_MEET: true,

  // Hàng đợi Calendar (chunk 5F). Đặt lịch luôn ghi booking và gửi email xác nhận ngay; sự kiện Calendar (link Meet, lời mời) tạo theo chế độ:
  //   QUEUE   = tạo trong vài phút sau khi đặt (job 5 phút), trừ giờ yên tĩnh CALENDAR_QUIET_FROM đến CALENDAR_QUIET_TO
  //             (mặc định từ 16/10, anh Chris chọn Q2 a);
  //   NIGHTLY = gom tạo một lần mỗi ngày từ CALENDAR_NIGHTLY_HOUR (quyết định 15/10, giữ làm phương án dự phòng);
  //   INLINE  = tạo ngay trong lúc học viên bấm Đặt (cách cũ, chậm nhất khi đông người).
  // Mọi chế độ: buổi bắt đầu trong CALENDAR_MIN_LEAD_HOURS giờ tới (tính cả lần chạy kế tiếp) được tạo ngay, không chờ.
  CALENDAR_MODE: 'QUEUE',
  CALENDAR_NIGHTLY_HOUR: 23,
  CALENDAR_QUIET_FROM: 22,
  CALENDAR_QUIET_TO: 7,
  CALENDAR_MIN_LEAD_HOURS: 3,
  // Mỗi lần job chạy tạo tối đa chừng này sự kiện (trải lời mời ra, không vượt 6 phút mỗi lần chạy).
  CALENDAR_BATCH_MAX: 40,
  // Lỗi quá chừng này lần thì dừng thử lại và báo admin (mức Khẩn).
  CALENDAR_MAX_ATTEMPTS: 5,
  // Danh sách slot trống dùng chung cho mọi học viên trong chừng này giây (0 = tắt). Đặt lịch luôn kiểm lại trong khoá.
  SLOT_CACHE_SECONDS: 60,

  // Phòng Meet: AUTO = mỗi buổi một link tự tạo (lịch của booking@ là chủ phòng);
  // TUTOR_ROOM = dùng phòng Meet cố định của từng tutor (cột meet_room trong USERS), tutor tự duyệt người vào.
  // Dùng TUTOR_ROOM khi chạy bằng Gmail thường mà học viên bị bắt chờ duyệt.
  MEET_MODE: 'AUTO',

  // Liên hệ (câu 42)
  ADMIN_PHONE: '',
  ADMIN_ZALO_URL: '',

  // Thương hiệu, tên miền (câu 38)
  SCHOOL_NAME: 'thaiput',
  SCHOOL_DOMAIN: 'thaiput.vn',
  SCHOOL_SITE_URL: 'https://www.thaiput.vn',
  WEBAPP_URL: '',
  POLICY_URL: '',

  // Thanh toán ngoài (câu 39, 40)
  BANK_NAME: '',
  BANK_ACCOUNT: '',
  BANK_HOLDER: '',
  // Ảnh mã QR chuyển khoản (T2): link chia sẻ Google Drive hoặc mã file Drive của ảnh VUÔNG (PNG, JPG, WEBP, GIF, dưới 300 KB).
  // Để trống = trang không hiện ô QR. Kiểm bằng menu 2; bộ nhớ đệm giữ ảnh tối đa 6 giờ.
  BANK_QR_IMAGE: '',

  // Hạ tầng (Setup ghi)
  LESSON_CALENDAR_ID: '',
  UPLOADS_FOLDER_ID: '',
  BACKUP_FOLDER_ID: '',
  EXPORT_FOLDER_ID: '',
  BACKUP_KEEP: 30,

  // Lưu trữ hằng tháng (chunk 5G, Archive.gs): chuyển dòng cũ đã xong sang file lưu trữ theo năm, file DB luôn nhỏ.
  // Không xoá: chép, đọc lại đếm đủ, rồi mới bỏ khỏi DB. FALSE = tắt.
  ARCHIVE_ENABLED: true,
  // BOOKINGS, AVAILABILITY: giữ trong DB chừng này tháng gần nhất (tính từ ngày 1, tối thiểu 3). Gói còn chạy giữ mọi buổi.
  ARCHIVE_KEEP_MONTHS: 6,
  // Chunk 5K (anh chốt 01/11): ACTIVITY_LOG, MAIL_LOG, NOTIFICATIONS giữ trong file DB chừng này ngày (mặc định 60,
  // tối thiểu 30), cũ hơn thì chuyển sang file lưu trữ (không mất). Thay ACTIVITY_LOG_KEEP_DAYS và ARCHIVE_LOG_KEEP_MONTHS.
  // Không chuyển: thông báo Khẩn, Cần xử lý chưa đọc; MAIL_LOG của email marketing (sổ chống gửi trùng, kind MKT:).
  LOG_KEEP_DAYS: 60,
  // Chạy 1 lần mỗi ngày từ giờ này (job mỗi giờ). -1 = chỉ chạy bằng menu.
  ARCHIVE_HOUR: 3,
  // Mỗi lô tối đa chừng này dòng mỗi tab; một lượt chạy nhiều lô tới khi hết (5K), hết giờ thì lượt sau (giờ sau) làm tiếp.
  ARCHIVE_MAX_ROWS: 3000,
  // Thư mục chứa file lưu trữ. Trống = tự tạo lần chạy đầu và ghi vào đây.
  ARCHIVE_FOLDER_ID: '',

  // Chunk 5K (BL03): link rút gọn trên tên miền (URL Redirect ở Namecheap), ví dụ https://dangky.thaiput.vn. Chỉ để menu
  // "Xem link trang web" hiện và đối chiếu; email vẫn dùng WEBAPP_URL. Trống = chưa có.
  SHORT_URL_HOME: '',
  SHORT_URL_LOGIN: '',
  SHORT_URL_STUDENT: '',
  SHORT_URL_TUTOR: '',

  // Bảo trì (chunk 5G, Maintenance.gs): OFF, READONLY (học viên, tutor chỉ xem), CLOSED (cổng học viên, tutor tạm đóng).
  // Admin luôn dùng được. Bật tắt nhanh bằng menu thaiput > Bảo trì.
  MAINTENANCE_MODE: 'OFF',
  // Chunk 5L: hệ thống đã chuyển (menu Chuyển hệ thống, Bước 1 ghi): link trang web mới, hiện trên trang báo của hệ thống cũ.
  MOVED_TO_URL: '',
  // Chữ tự do hiện trong câu báo bảo trì, ví dụ "đến 21:00 hôm nay". Trống = không ghi giờ.
  MAINTENANCE_UNTIL: ''
};

/** Mã lý do từ chối dùng chung giữa server, trang web và test. */
var REASONS = {
  OK: 'OK',
  DISABLED: 'DISABLED',
  NOT_ACTIVE: 'NOT_ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DEADLINE: 'DEADLINE',
  INVALID_SLOT: 'INVALID_SLOT',
  ONE_PER_DAY: 'ONE_PER_DAY',
  NO_PACKAGE: 'NO_PACKAGE',
  EXPIRED: 'EXPIRED',
  OUT_OF_RANGE: 'OUT_OF_RANGE',
  NO_SESSIONS: 'NO_SESSIONS',
  NO_TUTOR: 'NO_TUTOR',
  CANCEL_DEADLINE: 'CANCEL_DEADLINE',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  INVALID_PHONE: 'INVALID_PHONE',
  TRIAL_USED: 'TRIAL_USED',
  PACKAGE_CONTACT: 'PACKAGE_CONTACT',
  PACKAGE_BROKEN: 'PACKAGE_BROKEN',
  PACKAGE_PRICE_BAD: 'PACKAGE_PRICE_BAD',
  MISSING_SCREENSHOT: 'MISSING_SCREENSHOT',
  MISSING_CONSENT: 'MISSING_CONSENT',
  INVALID_INPUT: 'INVALID_INPUT',
  TOO_EARLY: 'TOO_EARLY',
  RATE_LIMITED: 'RATE_LIMITED',
  SLOT_BLOCKED: 'SLOT_BLOCKED',
  BUSY: 'BUSY',
  IN_PROGRESS: 'IN_PROGRESS',
  TOO_FAR: 'TOO_FAR',
  LINK_INVALID: 'LINK_INVALID',
  LINK_USED: 'LINK_USED',
  LINK_EXPIRED: 'LINK_EXPIRED',
  SESSION_INVALID: 'SESSION_INVALID',
  SERVER_ERROR: 'SERVER_ERROR',
  GLOGIN_INVALID: 'GLOGIN_INVALID',
  GLOGIN_EXPIRED: 'GLOGIN_EXPIRED',
  GLOGIN_USED: 'GLOGIN_USED',
  GLOGIN_DENIED: 'GLOGIN_DENIED',
  MAINT_READONLY: 'MAINT_READONLY',
  MAINT_CLOSED: 'MAINT_CLOSED',
  SLOT_STARTED: 'SLOT_STARTED',
  LINK_COOLDOWN: 'LINK_COOLDOWN',
  // Chunk 5S: hạn chốt lịch tutor, admin mở và đóng giờ.
  TUTOR_WEEK_LOCKED: 'TUTOR_WEEK_LOCKED',
  CANCEL_UNDECIDED: 'CANCEL_UNDECIDED',
  SLOT_HAS_STUDENT: 'SLOT_HAS_STUDENT',
  SLOT_CANCEL_PENDING: 'SLOT_CANCEL_PENDING',
  TUTOR_INACTIVE: 'TUTOR_INACTIVE',
  // 8.2.0: xác nhận lần hai, hết hạn chọn kết quả, hết hạn học viên báo.
  NEED_CONFIRM: 'NEED_CONFIRM',
  RESULT_CLOSED: 'RESULT_CLOSED',
  REPORT_CLOSED: 'REPORT_CLOSED',
  // 8.2.2 (E4): mã trùng mà không xác định được đúng dòng của người gọi.
  DUPLICATE_ID: 'DUPLICATE_ID',
  STALE_PAGE: 'STALE_PAGE',
  DUPLICATE_ACCOUNT: 'DUPLICATE_ACCOUNT'
};

/** Câu hiển thị cho học viên (tiếng Việt). Trang tutor có bản tiếng Anh riêng trong UI. */
var REASON_TEXT_VI = {
  DISABLED: 'Hệ thống đang tạm dừng nhận đặt lịch. Vui lòng nhắn Zalo admin.',
  NOT_ACTIVE: 'Tài khoản chưa được kích hoạt.',
  SUSPENDED: 'Tài khoản đang tạm khoá. Vui lòng liên hệ admin.',
  DEADLINE: 'Đã quá hạn đặt cho giờ này.',
  INVALID_SLOT: 'Khung giờ không hợp lệ.',
  ONE_PER_DAY: 'Mỗi ngày chỉ được đặt 1 buổi.',
  NO_PACKAGE: 'Bạn chưa có gói học. Vui lòng đăng ký gói.',
  EXPIRED: 'Gói học đã hết hạn. Vui lòng gia hạn.',
  OUT_OF_RANGE: 'Ngày này nằm ngoài thời hạn gói học của bạn.',
  NO_SESSIONS: 'Bạn đã dùng hết số buổi của gói.',
  NO_TUTOR: 'Slot này hiện không còn Tutor. Vui lòng chọn khung giờ khác.',
  CANCEL_DEADLINE: 'Đã quá hạn huỷ (trước 15:00 hôm trước).',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu.',
  INVALID_PHONE: 'Số điện thoại chưa đúng (tối đa 40 ký tự).',
  TRIAL_USED: 'Mỗi email chỉ dùng Trial 1 lần.',
  PACKAGE_CONTACT: 'Gói này đăng ký qua Zalo admin, không đăng ký trên web.',
  PACKAGE_BROKEN: 'Gói này đang được cập nhật, tạm chưa đăng ký được. Nhắn Zalo admin hoặc chọn gói khác.',
  PACKAGE_PRICE_BAD: 'Giá gói ở tab PACKAGES (cột price_vnd) đang ghi sai dạng: sửa ô đó rồi duyệt lại.',
  MISSING_SCREENSHOT: 'Vui lòng tải ảnh chụp chuyển khoản.',
  MISSING_CONSENT: 'Vui lòng đồng ý chính sách xử lý dữ liệu cá nhân.',
  INVALID_INPUT: 'Thông tin chưa hợp lệ, vui lòng kiểm tra lại.',
  TOO_EARLY: 'Buổi học chưa bắt đầu.',
  RATE_LIMITED: 'Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau 5 phút.',
  SLOT_BLOCKED: 'Slot này đã được duyệt huỷ (tutor bận), chỉ admin mở lại được.',
  BUSY: 'Hệ thống đang bận, vui lòng thử lại sau ít giây.',
  IN_PROGRESS: 'Thao tác trước của bạn đang được xử lý. Vui lòng chờ ít giây.',
  TOO_FAR: 'Chỉ đặt được trong vài tuần tới. Vui lòng chọn ngày gần hơn.',
  LINK_INVALID: 'Link đăng nhập không hợp lệ. Vui lòng yêu cầu gửi lại liên kết đăng nhập mới.',
  LINK_USED: 'Link này đã được dùng. Vui lòng yêu cầu gửi lại liên kết đăng nhập mới.',
  LINK_EXPIRED: 'Link đã hết hạn. Vui lòng yêu cầu gửi lại liên kết đăng nhập mới.',
  SESSION_INVALID: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  SERVER_ERROR: 'Có lỗi xảy ra, admin đã được báo. Vui lòng thử lại sau ít phút hoặc nhắn Zalo admin.',
  MAINT_READONLY: 'Hệ thống đang bảo trì{until}. Bạn vẫn xem được lịch; đặt, huỷ và lưu thay đổi tạm dừng.',
  MAINT_CLOSED: 'Hệ thống đang bảo trì{until}. Vui lòng quay lại sau hoặc nhắn Zalo admin.',
  SLOT_STARTED: 'Buổi học đã bắt đầu, không đổi tutor được nữa. Tutor không dạy thì chọn "Vắng tutor / Lỗi kỹ thuật tutor".',
  LINK_COOLDOWN: 'Nếu email có trong hệ thống, link đã được gửi lúc {sent}. Kiểm cả mục Spam. Xin link mới được sau {next}.',
  TUTOR_WEEK_LOCKED: 'Tuần này đã chốt lịch: bạn không thêm giờ được nữa, chỉ admin mở thêm.',
  CANCEL_UNDECIDED: 'Yêu cầu huỷ giờ này còn chờ admin duyệt. Chọn kết quả sau khi admin quyết định.',
  SLOT_HAS_STUDENT: 'Giờ này đang có học viên nên không đóng thẳng được. Dùng Đổi tutor hoặc Huỷ buổi.',
  SLOT_CANCEL_PENDING: 'Giờ này có yêu cầu huỷ của tutor đang chờ. Duyệt hoặc từ chối yêu cầu đó trước.',
  TUTOR_INACTIVE: 'Tài khoản tutor này không còn hoạt động.',
  NEED_CONFIRM: 'Cần xác nhận lần nữa: chỉ chọn khi bạn có bằng chứng cụ thể.',
  RESULT_CLOSED: 'Đã quá hạn chọn kết quả cho buổi này.',
  DUPLICATE_ID: 'Hai buổi đang trùng mã và hệ thống vừa tách ra. Tải lại trang rồi thử lại; nếu vẫn không được, nhắn admin.',
  STALE_PAGE: 'Trang này đã cũ (dòng bạn đang xem đã đổi). Không ghi gì. Tải lại trang rồi thử lại.',
  DUPLICATE_ACCOUNT: 'Có hai tài khoản đang trùng mã nên chưa thao tác được. Không ghi gì. Vui lòng nhắn admin.',
  REPORT_CLOSED: 'Đã quá hạn báo cho buổi này.'
};

// ── Script Properties ──

function props_() { return PropertiesService.getScriptProperties(); }
/*
 * Chunk 5I (đo số lượt gọi Google): một lượt đặt lịch đọc Script Properties ENV và DB_ID 18 lần. Hai giá trị này chỉ đổi khi
 * cài đặt hoặc chuyển PRODUCTION, nên nhớ trong một lần chạy. Mỗi lần chạy của Apps Script bắt đầu với bộ nhớ trống;
 * clearDbCache_ và các hàm ghi ENV, DB_ID gọi forgetEnvMemo_.
 */
var ENV_MEMO_ = null, DBID_MEMO_ = {};
function forgetEnvMemo_() { ENV_MEMO_ = null; DBID_MEMO_ = {}; BANK_QR_REV_MEMO_ = null; }
function getEnv_() { if (ENV_MEMO_ === null) ENV_MEMO_ = props_().getProperty('ENV') || 'STAGING'; return ENV_MEMO_; }
function isProduction_() { return getEnv_() === 'PRODUCTION'; }
function getDbId_() {
  var env = getEnv_(), id = DBID_MEMO_[env];
  if (id) return id;
  id = props_().getProperty('DB_ID_' + env);
  if (!id) throw new Error('Chưa cấu hình DB_ID_' + env + ' trong Script Properties. Chạy menu thaiput > Cài đặt lần đầu.');
  DBID_MEMO_[env] = id;
  return id;
}

// ── Tab CONFIG ──

var CFG_CACHE_ = null;

/** Đọc một khoá cấu hình. Ưu tiên tab CONFIG, sau đó DEFAULTS_. Ép kiểu theo kiểu của giá trị mặc định. */
/**
 * Chunk 5J: khoá cấu hình đã đổi tên. Khoá mới chưa có trong tab CONFIG (đã dán code, chưa chạy menu 1) mà khoá cũ có giá trị
 * KHÁC mặc định cũ (admin đã tự chỉnh) thì dùng giá trị cũ. Giá trị cũ bằng mặc định cũ thì dùng mặc định mới (quyết định 01/11).
 * Menu 1 chép theo đúng luật này rồi mới thêm khoá mặc định (cfgCarryRenamed_).
 */
var CFG_RENAMED_ = {
  STUDENT_LINK_MINUTES: ['LOGIN_LINK_MINUTES', 15], TUTOR_LINK_MINUTES: ['LOGIN_LINK_MINUTES', 15],
  STUDENT_LINK_MAX_USES: ['LOGIN_LINK_MAX_USES', 0], TUTOR_LINK_MAX_USES: ['STAFF_LOGIN_LINK_MAX_USES', 1], ADMIN_LINK_MAX_USES: ['STAFF_LOGIN_LINK_MAX_USES', 1],
  RESULT_NOTICE_AFTER_HOURS: ['AUTO_COMPLETE_AFTER_HOURS', 24],
  // Chunk 5K: phần tử thứ 3 = bản bắt đầu đổi tên (ghi chú ô cũ ở menu 1).
  LOG_KEEP_DAYS: ['ACTIVITY_LOG_KEEP_DAYS', 60, '8.1.2']
};
function cfgRenamedValue_(key) {
  var r = CFG_RENAMED_[key];
  if (!r || !Object.prototype.hasOwnProperty.call(CFG_CACHE_, r[0])) return undefined;
  var v = coerceCfg_(CFG_CACHE_[r[0]], r[1]);
  return v === r[1] ? undefined : v;
}
function cfg_(key) {
  if (CFG_CACHE_ === null) CFG_CACHE_ = loadConfigTab_();
  if (!Object.prototype.hasOwnProperty.call(CFG_CACHE_, key) && CFG_RENAMED_[key]) { var rv = cfgRenamedValue_(key); if (rv !== undefined) return rv; }
  var hasDefault = Object.prototype.hasOwnProperty.call(DEFAULTS_, key);
  if (!hasDefault && !Object.prototype.hasOwnProperty.call(CFG_CACHE_, key)) {
    throw new Error('Khoá cấu hình không tồn tại: ' + key);
  }
  var raw = Object.prototype.hasOwnProperty.call(CFG_CACHE_, key) ? CFG_CACHE_[key] : DEFAULTS_[key];
  return coerceCfg_(raw, hasDefault ? DEFAULTS_[key] : raw);
}

function coerceCfg_(raw, def) {
  if (raw === '' || raw === null || raw === undefined) return def;
  // Ô CONFIG không ở định dạng chữ: Sheets tự đổi '08:00' thành giờ (Date). Đổi ngược về 'HH:mm'.
  if (raw instanceof Date && typeof def === 'string') {
    return (raw.getHours() < 10 ? '0' : '') + raw.getHours() + ':' + (raw.getMinutes() < 10 ? '0' : '') + raw.getMinutes();
  }
  if (typeof def === 'number') { var n = Number(raw); return isNaN(n) ? def : n; }
  if (typeof def === 'boolean') {
    if (typeof raw === 'boolean') return raw;
    var s = String(raw).trim().toUpperCase();
    return s === 'TRUE' || s === '1' || s === 'YES' || s === 'CÓ';
  }
  return String(raw).trim();
}

/** Danh sách từ chuỗi "a,b,c". */
function cfgList_(key) {
  return String(cfg_(key)).split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
}

/**
 * Đọc tab CONFIG. Chunk 5F: kết quả đệm trong CacheService CFG_CACHE_SECONDS_ giây để mỗi lượt gọi của trang web không
 * phải mở tab CONFIG (một lần đọc Sheets ít hơn mỗi lượt). Admin sửa tab CONFIG: onEdit xoá đệm ngay; code ghi CONFIG
 * (Db.gs) cũng xoá đệm. Ô bị Sheets đổi thành giờ (Date) được giữ nguyên kiểu khi đi qua bộ đệm.
 */
var CFG_CACHE_SECONDS_ = 60;
function cfgCacheKey_() { return 'cfg_tab_v1'; }
/*
 * Phiên bản CONFIG (soát R1 L6): mỗi lần CONFIG đổi (onEdit, code ghi CONFIG) tăng 'cfg_ver'. Bản đệm ghi kèm phiên bản đọc
 * TRƯỚC khi mở tab; chỉ dùng bản đệm khi phiên bản còn khớp. Một lượt đọc tab cũ rồi ghi đệm sau khi admin vừa sửa sẽ bị bỏ.
 */
function cfgVersion_(cache) { try { return cache.get('cfg_ver') || '0'; } catch (e) { return '0'; } }
function loadConfigTab_() {
  var out = {}, cache = null, ver = '0';
  try {
    cache = CacheService.getScriptCache();
    ver = cfgVersion_(cache);
    var hit = cache.get(cfgCacheKey_());
    if (hit) {
      var packed = JSON.parse(hit);
      if (packed.__v === ver) {
        delete packed.__v;
        Object.keys(packed).forEach(function (k) { var v = packed[k]; out[k] = v && typeof v === 'object' && 'd' in v ? new Date(v.d) : v; });
        return out;
      }
    }
  } catch (e) { cache = null; }
  var read = false;
  try {
    var sh = dbSpreadsheet_().getSheetByName('CONFIG');   // chunk 5I: dùng chung file đã mở (không mở lần hai)
    if (!sh) return out;
    var values = sh.getDataRange().getValues();
    var inv = {};   // soát X2 (L1): khoá có ký tự vô hình chỉ dự phòng khi không có dòng khoá sạch (không đổi dòng nào đang có hiệu lực của khoá sạch)
    for (var i = 1; i < values.length; i++) {
      var raw = String(values[i][0] || ''), k = raw.trim(), kn = cfgKeyNorm_(raw);
      if (k) out[k] = values[i][1];
      if (k && kn && kn !== k) inv[kn] = values[i][1];
    }
    Object.keys(inv).forEach(function (kn) { if (!Object.prototype.hasOwnProperty.call(out, kn)) out[kn] = inv[kn]; });
    read = true;
  } catch (e) {
    // Chưa cài đặt DB: dùng mặc định. Lỗi thật sẽ lộ ra ở getDbId_() khi đọc dữ liệu.
  }
  if (read && cache) {
    try {
      var pack = { __v: ver };
      Object.keys(out).forEach(function (k) { var v = out[k]; pack[k] = v instanceof Date ? { d: v.getTime() } : v; });
      cache.put(cfgCacheKey_(), JSON.stringify(pack), CFG_CACHE_SECONDS_);
    } catch (e2) { }
  }
  return out;
}

/**
 * Soát X2 (L1), hàm thuần: khoá CONFIG dùng để SO KHỚP. Bỏ ký tự vô hình (U+200B, U+200C, U+200D, U+2060, U+FEFF, dán từ web hay chat) rồi cắt khoảng trắng
 * (trim của JS đã cắt cả dấu cách không ngắt U+00A0 ở hai đầu). Khoá sạch trả về nguyên văn.
 */
function cfgKeyNorm_(raw) { return String(raw === undefined || raw === null ? '' : raw).replace(/[\u200B\u200C\u200D\u2060\uFEFF]/g, '').trim(); }
/** Ô giá trị CONFIG coi là "mặc định hoặc trống" của khoá key (không so giá trị khác): trống, hoặc bằng mặc định trong code (khoá lạ: chỉ trống). */
function cfgIsDefaultish_(key, value) {
  var v = String(value === undefined || value === null ? '' : value).trim();
  if (v === '') return true;
  return Object.prototype.hasOwnProperty.call(DEFAULTS_, key) && v === String(DEFAULTS_[key]).trim();
}
/**
 * Soát X2 (FIX C, L1, E1), hàm thuần: kế hoạch khoá của tab CONFIG. loadConfigTab_ cắt khoảng trắng khoá và dòng CUỐI thắng khi trùng (khoá có ký tự vô hình chỉ làm dự phòng khi
 * không có dòng khoá sạch), nên "have" (khoá chuẩn → dòng đang có hiệu lực) theo đúng cách đó.
 *   trim: dòng có khoá chưa sạch (khoảng trắng thừa, ký tự vô hình) và KHÔNG có dòng nào khác cùng khoá chuẩn → [{ row, from, to }] (menu 1 sửa ô khoá qua DbTable.update);
 *   twins: nhóm có hai dòng trở lên cùng khoá chuẩn mà có dòng chưa sạch → [{ key, rows, keys, effective, suspect }]: không xoá, không đoán, chỉ báo. suspect (E1): dòng đang có hiệu lực
 *   mang giá trị mặc định hoặc trống trong khi dòng khác cùng khoá có giá trị KHÁC mặc định: nhiều khả năng giá trị admin nhập không được dùng (kiểu hỏng của menu 1 bản 8.1.4).
 */
function cfgKeyPlan_(rows) {
  var groups = Object.create(null), order = [], have = Object.create(null), trim = [], twins = [];
  rows.forEach(function (r) {
    var k = cfgKeyNorm_(r.key);
    if (!k) return;
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(r);
  });
  order.forEach(function (k) {
    var g = groups[k], stray = g.filter(function (r) { return String(r.key) !== k; });
    var plain = g.filter(function (r) { return String(r.key).trim() === k; }), eff = (plain.length ? plain : g)[(plain.length ? plain : g).length - 1];
    have[k] = eff;
    if (!stray.length) return;
    if (g.length === 1) { trim.push({ row: g[0], from: String(g[0].key), to: k }); return; }
    var others = g.filter(function (r) { return r !== eff && !cfgIsDefaultish_(k, r.value); });
    twins.push({ key: k, rows: g.map(function (r) { return r._row; }), keys: g.map(function (r) { return String(r.key); }), effective: eff._row,
      suspect: cfgIsDefaultish_(k, eff.value) && others.length ? { effective: eff._row, others: others.map(function (r) { return r._row; }) } : null });
  });
  return { have: have, trim: trim, twins: twins };
}
/** Hàm thuần: câu báo nhóm khoá CONFIG trùng chỉ khác dấu cách hay ký tự vô hình (menu 1, menu 2, RELEASE_LOG). en: tiếng Anh. Không in giá trị (CONFIG có thể chứa khoá bí mật). */
function cfgTwinText_(w, en) {
  var parts = w.rows.map(function (r, i) { return (en ? 'row ' : 'hàng ') + r + ' ' + JSON.stringify(w.keys[i]); }).join(', ');
  var sus = w.suspect;
  var extra = !sus ? '' : (en
    ? ' HEADS UP: the row in use (row ' + sus.effective + ') holds the DEFAULT or an EMPTY value while row ' + sus.others.join(', ') + ' (same key) holds a different, non-default value, so the value you typed probably ISN\'T the one in use. To fix it, copy the value you want into row ' + sus.effective + ', then delete row ' + sus.others.join(', ') + '. We never change a live value on our own.'
    : ' CHÚ Ý: dòng đang có hiệu lực (hàng ' + sus.effective + ') đang mang giá trị MẶC ĐỊNH hoặc TRỐNG, trong khi hàng ' + sus.others.join(', ') + ' (cùng khoá) có giá trị KHÁC mặc định: nhiều khả năng giá trị bạn đã nhập KHÔNG phải là giá trị đang dùng. Sửa tay: chép giá trị muốn dùng vào hàng ' + sus.effective + ', rồi xoá hàng ' + sus.others.join(', ') + '. Hệ thống không tự đổi giá trị đang chạy.');
  var lastRow = w.effective === w.rows[w.rows.length - 1];   // soát X2 M25: khoá có ký tự vô hình chỉ là dự phòng, nên dòng có hiệu lực có thể không phải dòng cuối
  var inEffEn = lastRow ? 'In effect: the LAST row (row ' + w.effective + ')' : 'In effect: the row with the clean key (row ' + w.effective + '; a row with invisible characters is only a fallback), not the last row';
  var inEffVi = lastRow ? 'Đang có hiệu lực: dòng CUỐI (hàng ' + w.effective + ')' : 'Đang có hiệu lực: dòng có khoá sạch (hàng ' + w.effective + '; dòng có ký tự vô hình chỉ là dự phòng), KHÔNG phải dòng cuối';
  return (en ? 'CONFIG key "' + w.key + '" has ' + w.rows.length + ' rows that differ only by whitespace or invisible characters (' + parts + '). We haven\'t deleted anything or guessed which one you want. ' + inEffEn + ', even if its value cell is empty (then the built-in default is used). Delete the extra row, or copy the right value into the row in use.'
    : 'khoá CONFIG "' + w.key + '" có ' + w.rows.length + ' dòng chỉ khác nhau ở dấu cách hoặc ký tự vô hình (' + parts + '). KHÔNG xoá, KHÔNG đoán. ' + inEffVi + ', kể cả khi ô giá trị của dòng đó trống (khi đó dùng mặc định trong code). Xoá dòng thừa, hoặc chép giá trị đúng sang dòng đang có hiệu lực.') + extra;
}
/** Menu 2: cảnh báo cho khoá CONFIG trùng chỉ khác dấu cách. */
function cfgKeyWarnings_() { return cfgKeyPlan_(table_('CONFIG').all()).twins.map(function (w) { return 'CONFIG: ' + cfgTwinText_(w, false); }); }

/** Bỏ bộ đệm CONFIG dùng chung (CacheService); lần đọc sau mở lại tab. Không đụng bộ nhớ của lần chạy hiện tại. */
function dropConfigCache_() { try { var c = CacheService.getScriptCache(); c.put('cfg_ver', Utilities.getUuid(), 21600); c.remove(cfgCacheKey_()); } catch (e) { } }

/** Quên CONFIG đã đọc trong lần chạy này (lần đọc sau lấy từ bộ đệm dùng chung nếu còn). */
function clearConfigMemory_() { CFG_CACHE_ = null; NOTIFY_RULES_CACHE_ = null; }
/** Xoá cache trong một lần chạy và bộ đệm dùng chung (gọi khi admin vừa sửa tab CONFIG hoặc trong test). */
function clearConfigCache_() { CFG_CACHE_ = null; NOTIFY_RULES_CACHE_ = null; dropConfigCache_(); try { bumpSlotsVersion_(); } catch (e) { } }
