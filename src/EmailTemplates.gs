/**
 * EmailTemplates.gs · Mẫu email song ngữ chỉnh trên tab EMAIL_TEMPLATES (chunk 5C)
 *
 * 8.2.0 (D14): thứ tiếng theo người nhận (mailLang_): admin chỉ tiếng Việt, tutor chỉ tiếng Anh, học viên vẫn đủ hai thứ tiếng.
 * Mọi thư dùng chung khung nhẹ emailWrap_ (Notify.gs). Ô của thứ tiếng không dùng tới vẫn giữ trong tab, chỉ không gửi.
 * Ô trống trong tab = dùng mẫu gốc dưới đây. Ô chỉ có dấu - = cố ý để trống (ví dụ bỏ tiêu đề tiếng Anh).
 * Cột active = FALSE thì không gửi mẫu đó.
 * Cú pháp: xem đầu file Content.gs.
 */

// key: [audience, subject_vi, title_vi, body_vi, subject_en, title_en, body_en, variables]
var DEFAULT_EMAIL_TEMPLATES_ = {
  LOGIN_LINK: ['ALL', 'Link đăng nhập thaiput', 'Đăng nhập thaiput',
    'Chào {{name}},\n\n{{button:login_url|Đăng nhập}}\n\n{{link_note}} Nếu bạn không yêu cầu, hãy bỏ qua email này.',
    'Your thaiput login link', 'Log in to thaiput',
    'Hi {{name}},\n\n{{button:login_url|Log in}}\n\n{{link_note}} If you didn\'t ask for this, you can ignore this email.',
    'name, login_url, link_note'],
  REG_RECEIVED: ['STUDENT', 'Đã nhận đăng ký {{package}}', 'Đã nhận đăng ký của bạn',
    'Chào {{name}},\n\nthaiput đã nhận đăng ký gói **{{package}}** cùng ảnh chuyển khoản. Admin sẽ xác nhận trong giờ làm việc và gửi link đăng nhập qua email này.\n\nMã đăng ký của bạn: **{{transfer_code}}**',
    'We got your sign-up for {{package}}', 'Thanks for signing up',
    'Hi {{name}},\n\nThanks for signing up for **{{package}}**. We\'ve got your payment screenshot and will check it during working hours. Once that\'s done, we\'ll send your login link to this email.\n\nYour registration code: **{{transfer_code}}**',
    'name, package, transfer_code'],
  WELCOME: ['STUDENT', 'Chào mừng bạn đến với thaiput', 'Tài khoản của bạn đã sẵn sàng',
    'Chào {{name}},\n\nGói **{{package}}** đã được kích hoạt. Gói bắt đầu tính từ ngày bạn học buổi đầu tiên.\n\nLưu ý: {{rule}}\n\n{{button:login_url|Đăng nhập và đặt lịch}}\n\n{{link_note}} Hết hạn thì mở trang web và yêu cầu gửi lại liên kết đăng nhập mới bằng email này.',
    'Welcome to thaiput', 'You\'re all set',
    'Hi {{name}},\n\nYour **{{package}}** package is ready to use. It starts on the day of your first lesson.\n\nGood to know: {{rule}}\n\n{{button:login_url|Book your first lesson}}\n\n{{link_note}} If it runs out, go to our website and ask for a new link with this email.',
    'name, package, rule, login_url, link_note'],
  REG_REJECTED: ['STUDENT', 'Đăng ký chưa được xác nhận', 'Đăng ký chưa được xác nhận',
    'Chào {{name}},\n\nAdmin chưa xác nhận được khoản chuyển của bạn{{note}}.\n\nVui lòng nhắn Zalo admin để được hỗ trợ.',
    'We couldn\'t confirm your payment', 'We couldn\'t confirm your payment',
    'Hi {{name}},\n\nWe couldn\'t confirm your payment{{note}}.\n\nMessage us on Zalo and we\'ll sort it out together.',
    'name, note'],
  BOOKING_CONFIRM: ['STUDENT', 'Xác nhận {{count}} buổi học', 'Đặt lịch thành công',
    'Chào {{name}},\n\nCác buổi đã được xác nhận:\n\n{{lessons_html}}\n\nBạn cũng nhận được thư mời Google Calendar cho từng buổi. Vào phòng đúng giờ bằng chính email này.\n\n{{failed_html}}\n\n{{cancel_rule}}\n\n{{button:portal_url|Xem lịch của tôi}}',
    'Your booking is confirmed ({{count}})', 'You\'re booked in',
    'Hi {{name}},\n\nHere\'s what you\'ve booked:\n\n{{lessons_html}}\n\nYou\'ll also get a Google Calendar invite for each lesson. When it\'s time, join with this same email.\n\n{{failed_html}}\n\n{{cancel_rule}}\n\n{{button:portal_url|View my lessons}}',
    'name, count, lessons_html, failed_html, cancel_rule, portal_url'],
  BOOKING_NONE: ['STUDENT', 'Chưa đặt được buổi học', 'Chưa đặt được buổi học',
    'Chào {{name}},\n\n{{failed_html}}\n\n{{button:portal_url|Chọn giờ khác}}',
    'Your booking didn\'t go through', 'Your booking didn\'t go through',
    'Hi {{name}},\n\n{{failed_html}}\n\n{{button:portal_url|Pick another time}}',
    'name, failed_html, portal_url'],
  TUTOR_NEW: ['TUTOR', 'Buổi học mới được giao', 'Buổi học mới của bạn',
    'Chào {{name}},\n\n{{lessons_html}}\n\n{{button:portal_url|Xem lịch dạy}}',
    'New lesson{{s}} on your schedule', 'You have a new booking',
    'Hi {{name}},\n\n{{lessons_html}}\n\n{{button:portal_url|View my schedule}}',
    'name, count, s, lessons_html, portal_url'],
  CANCEL_STUDENT: ['STUDENT', 'Huỷ buổi {{date}} {{slot}}', 'Buổi học đã huỷ',
    'Chào {{name}},\n\n{{lesson_html}}\n\nLý do: {{reason}}.\n\n{{rebook_html}}',
    'Lesson cancelled · {{date}} {{slot}}', 'Your lesson is cancelled',
    'Hi {{name}},\n\n{{lesson_html}}\n\nReason: {{reason}}.\n\n{{rebook_html}}',
    'name, date, slot, lesson_html, reason, rebook_html'],
  CANCEL_TUTOR: ['TUTOR', 'Buổi học đã huỷ · {{date}} {{slot}}', 'Buổi học đã huỷ',
    'Chào {{name}},\n\n{{lesson_html}}\n\nBuổi này đã huỷ. Slot vẫn mở cho học viên khác.',
    'Lesson cancelled · {{date}} {{slot}}', 'Lesson cancelled',
    'Hi {{name}},\n\n{{lesson_html}}\n\nThis lesson has been cancelled. Your slot is still open, so another student can book it.',
    'name, date, slot, lesson_html'],
  REASSIGN_STUDENT: ['STUDENT', 'Đổi tutor buổi {{date}} {{slot}}', 'Buổi học được đổi tutor',
    'Chào {{name}},\n\n{{lesson_html}}\n\nGiờ học và link phòng giữ nguyên.',
    'New tutor for your lesson · {{date}} {{slot}}', 'You have a new tutor',
    'Hi {{name}},\n\n{{lesson_html}}\n\nThe time and meeting link haven\'t changed.',
    'name, date, slot, lesson_html, new_tutor'],
  REASSIGN_OLD: ['TUTOR', 'Đã duyệt huỷ · {{date}} {{slot}}', 'Yêu cầu huỷ đã được duyệt',
    'Chào {{name}},\n\n{{lesson_html}}\n\nTutor khác sẽ dạy buổi này.',
    'Cancellation approved · {{date}} {{slot}}', 'Your cancellation is approved',
    'Hi {{name}},\n\n{{lesson_html}}\n\nAnother tutor will teach this lesson.',
    'name, date, slot, lesson_html'],
  TUTOR_DECISION_APPROVED: ['TUTOR', 'Đã duyệt · {{date}} {{slot}}', 'Yêu cầu huỷ đã được duyệt',
    'Chào {{name}},\n\nYêu cầu huỷ **{{lesson}}** đã được **duyệt**.',
    'Cancellation approved · {{date}} {{slot}}', 'Your cancellation is approved',
    'Hi {{name}},\n\nWe\'ve **approved** your request to cancel **{{lesson}}**.',
    'name, date, slot, lesson'],
  TUTOR_DECISION_REJECTED: ['TUTOR', 'Không duyệt · {{date}} {{slot}}', 'Bạn vẫn dạy slot này',
    'Chào {{name}},\n\nYêu cầu huỷ **{{lesson}}** **không được duyệt**. Vui lòng dạy buổi này như lịch.',
    'Cancellation not approved · {{date}} {{slot}}', 'You\'re still teaching this lesson',
    'Hi {{name}},\n\nWe **couldn\'t approve** your request to cancel **{{lesson}}**. Please teach it as planned.',
    'name, date, slot, lesson'],
  REMINDER_STUDENT: ['STUDENT', 'Nhắc: buổi học lúc {{slot}} hôm nay', 'Buổi học bắt đầu sau khoảng 1 giờ',
    'Chào {{name}},\n\n{{lesson_html}}\n\n{{button:meet_url|Vào phòng học}}\n\nVào bằng chính email đã đăng ký để không phải chờ duyệt.',
    'Your lesson is at {{slot}} today', 'Your lesson starts in about an hour',
    'Hi {{name}},\n\n{{lesson_html}}\n\n{{button:meet_url|Join lesson}}\n\nJoin with the email you signed up with, so you can get straight in.',
    'name, slot, lesson_html, meet_url'],
  REMINDER_TUTOR: ['TUTOR', 'Nhắc: buổi dạy lúc {{slot}}', 'Buổi dạy bắt đầu sau khoảng 1 giờ',
    'Chào {{name}},\n\n{{lesson_html}}',
    'You\'re teaching at {{slot}} today', 'Your lesson starts in about an hour',
    'Hi {{name}},\n\n{{lesson_html}}',
    'name, slot, lesson_html'],
  MORNING_STUDENT: ['STUDENT', 'Hôm nay bạn có {{count}} buổi học', 'Buổi học hôm nay',
    'Chào {{name}},\n\n{{lessons_html}}',
    'You have {{count}} lesson{{s}} today', 'Today\'s lessons',
    'Hi {{name}},\n\n{{lessons_html}}',
    'name, count, s, lessons_html'],
  MORNING_TUTOR: ['TUTOR', 'Hôm nay: {{count}} buổi dạy', 'Lịch dạy hôm nay',
    'Chào {{name}},\n\n{{lessons_html}}',
    'You\'re teaching {{count}} lesson{{s}} today', 'Today\'s lessons',
    'Hi {{name}},\n\n{{lessons_html}}',
    'name, count, s, lessons_html'],
  EXPIRY_SOON: ['STUDENT', 'Gói học sắp hết hạn {{end_date}}', 'Gói học sắp hết hạn',
    'Chào {{name}},\n\nGói **{{package}}** của bạn hết hạn ngày **{{end_date}}**.\n\n{{button:renew_url|Gia hạn gói học}}',
    'Your package ends on {{end_date}}', 'Your package is ending soon',
    'Hi {{name}},\n\nYour **{{package}}** package ends on **{{end_date}}**.\n\n{{button:renew_url|Renew my package}}',
    'name, package, end_date, renew_url'],
  // 8.1.12 (D19): nhắc sắp hết lượt (LOW_SESSIONS_NOTICE, Trial còn 1), mỗi gói một lần; trùng ngày nhắc hạn thì gộp một thư.
  LESSONS_LOW: ['STUDENT', 'Gói học còn {{left}} lượt chưa đặt', 'Gói học sắp hết lượt',
    'Chào {{name}},\n\nGói **{{package}}** của bạn còn **{{left}}** trên {{total}} lượt chưa đặt.\n\nGia hạn sớm để giữ nhịp học: gói mới được dùng ngay khi gói này hết lượt, bắt đầu từ buổi đầu tiên bạn đặt bằng gói mới.\n\n{{button:renew_url|Gia hạn gói học}}',
    '{{left}} {{left:lesson|lessons}} left to book', 'Your lessons are running low',
    'Hi {{name}},\n\nYou have **{{left}}** of {{total}} lessons left to book on your **{{package}}** package.\n\nRenew now to keep your momentum. Your new package will be ready as soon as this one runs out, and it starts with the first lesson you book on it.\n\n{{button:renew_url|Renew my package}}',
    'name, package, left, total, renew_url'],
  LESSONS_LOW_EXPIRY: ['STUDENT', 'Gói học còn {{left}} lượt, hết hạn {{end_date}}', 'Gói học sắp kết thúc',
    'Chào {{name}},\n\nGói **{{package}}** của bạn còn **{{left}}** trên {{total}} lượt chưa đặt và hết hạn ngày **{{end_date}}**.\n\n{{button:renew_url|Gia hạn gói học}}',
    '{{left}} {{left:lesson|lessons}} left, and your package ends on {{end_date}}', 'Your package is ending soon',
    'Hi {{name}},\n\nYour **{{package}}** package ends on **{{end_date}}**, and you have **{{left}}** of {{total}} lessons left to book.\n\n{{button:renew_url|Renew my package}}',
    'name, package, left, total, end_date, renew_url'],
  // Chunk 5M: bù ngày khi buổi không diễn ra vì lỗi phía trường; hạn gói đổi (admin sửa, rút bù).
  COMP_EXTENDED: ['STUDENT', 'Gói học được cộng {{days}} ngày', 'Gói học được cộng thêm ngày',
    'Chào {{name}},\n\nBuổi học **{{lesson_date}} {{lesson_slot}}** không diễn ra vì {{reason}}. Gói **{{package}}** được cộng **{{days}} ngày**, hạn mới: **{{end_date}}**.\n\n{{button:portal_url|Đặt buổi tiếp theo}}',
    'We\'ve added {{days}} extra {{days:day|days}} to your package', 'You\'ve got extra days',
    'Hi {{name}},\n\nYour lesson on **{{lesson_date}} {{lesson_slot}}** didn\'t go ahead because {{reason}}. To make up for it, we\'ve added **{{days}}** extra {{days:day|days}} to your **{{package}}** package. It now ends on **{{end_date}}**.\n\n{{button:portal_url|Book your next lesson}}',
    'name, lesson_date, lesson_slot, reason, package, days, end_date, portal_url'],
  PACKAGE_DATES_CHANGED: ['STUDENT', 'Hạn gói {{package}} đã điều chỉnh', 'Hạn gói học đã điều chỉnh',
    'Chào {{name}},\n\nHạn gói **{{package}}** đã được điều chỉnh: **{{old_end}}** thành **{{end_date}}**.\n\n{{button:portal_url|Xem gói học}}',
    'New end date for your {{package}} package', 'Your package has a new end date',
    'Hi {{name}},\n\nThe end date of your **{{package}}** package has changed from **{{old_end}}** to **{{end_date}}**.\n\n{{button:portal_url|View my package}}',
    'name, package, old_end, end_date, portal_url'],
  TUTOR_REMIND: ['TUTOR', 'Vui lòng mở lịch tuần {{week}}', 'Mở lịch rảnh tuần sau',
    'Chào {{name}},\n\nBạn chưa mở slot nào cho tuần bắt đầu **{{week}}**. Hạn chốt lịch: **{{deadline}}**. Sau hạn bạn không thêm giờ được nữa (chỉ admin mở thêm); bớt giờ thì phải chờ admin duyệt.\n\n{{button:portal_url|Mở lịch rảnh}}',
    'Set your availability for the week of {{week}}', 'When can you teach next week?',
    'Hi {{name}},\n\nYou haven\'t opened any slots for the week of **{{week}}** yet. Please set your availability by **{{deadline}}**. After that, only we can add slots for you, and we\'ll need to approve any you\'d like to remove.\n\n{{button:portal_url|Set my availability}}',
    'name, week, deadline, portal_url'],
  // 8.1.12 (D20): nhắc tutor ghi kết quả sau RESULT_NOTICE_AFTER_HOURS giờ, và báo buổi vừa hết hạn chọn kết quả. Mỗi tutor một thư mỗi lượt.
  TUTOR_RESULT_DUE: ['TUTOR', 'Nhắc ghi kết quả buổi đã dạy ({{count}})', 'Chưa ghi kết quả buổi học',
    'Chào {{name}},\n\nCác buổi dưới đây đã xong hơn {{notice}} giờ mà bạn chưa chọn kết quả:\n\n{{lessons_html}}\n\nHãy chọn kết quả **trước mốc ghi ở từng buổi**. Từ mốc đó buổi được tính là đã học cho học viên và bạn **không được tính lương**. Nếu hệ thống bảo trì thì mốc được lùi; trang tutor luôn hiện giờ đúng.\n\n{{button:portal_url|Chọn kết quả}}',
    'Please confirm your lesson results ({{count}})', 'How did your lessons go?',
    'Hi {{name}},\n\nIt\'s been more than {{notice}} hours since these lessons ended, and we still need a result:\n\n{{lessons_html}}\n\nPlease choose one **before the time shown for each lesson**. After that, the lesson is **unpaid because the result wasn\'t confirmed in time**.\n\n{{button:portal_url|Confirm results}}',
    'name, count, notice, lessons_html, portal_url'],
  TUTOR_RESULT_EXPIRED: ['TUTOR', 'Buổi không tính lương vì chưa ghi kết quả ({{count}})', 'Buổi không được tính lương',
    'Chào {{name}},\n\nQuá hạn chọn kết quả, các buổi dưới đây được tính là đã học cho học viên và bạn **không được tính lương**:\n\n{{expired_html}}\n\nNếu bạn đã dạy, hãy nhắn admin kèm mã buổi để được kiểm lại.\n\n{{button:zalo_url|Nhắn Zalo admin}}',
    'Unpaid: lesson results weren\'t confirmed ({{count}})', 'Unpaid lessons',
    'Hi {{name}},\n\nThese lessons are **unpaid because the result wasn\'t confirmed in time**:\n\n{{expired_html}}\n\nIf you did teach, message us with the lesson ID and we\'ll check.\n\n{{button:zalo_url|Message us on Zalo}}',
    'name, count, expired_html, zalo_url'],
  TUTOR_RESULT_BOTH: ['TUTOR', 'Kết quả buổi dạy: cần ghi ngay, và buổi không tính lương ({{count}})', 'Kết quả buổi học',
    'Chào {{name}},\n\n**Cần chọn kết quả.** Chọn trước mốc ghi ở từng buổi, nếu không buổi được tính là đã học cho học viên và bạn **không được tính lương**:\n\n{{lessons_html}}\n\n{{button:portal_url|Chọn kết quả}}\n\n**Đã quá hạn.** Các buổi sau được tính là đã học cho học viên, bạn **không được tính lương**:\n\n{{expired_html}}\n\nNếu bạn đã dạy, hãy nhắn admin kèm mã buổi.\n\n{{button:zalo_url|Nhắn Zalo admin}}',
    'Lesson results: some need confirming, some are unpaid ({{count}})', 'Your lesson results',
    'Hi {{name}},\n\n**Please confirm these.** Choose a result before the time shown, or the lesson goes unpaid:\n\n{{lessons_html}}\n\n{{button:portal_url|Confirm results}}\n\n**Unpaid because the result wasn\'t confirmed in time:**\n\n{{expired_html}}\n\nIf you did teach, message us with the lesson ID and we\'ll check.\n\n{{button:zalo_url|Message us on Zalo}}',
    'name, count, lessons_html, expired_html, portal_url, zalo_url'],
  // 8.2.0: nhắc lần cuối (RESULT_LAST_CALL_HOURS trước hạn). Thư cho tutor chỉ gửi phần tiếng Anh.
  TUTOR_RESULT_LAST: ['TUTOR', 'Sắp hết hạn chọn kết quả ({{count}})', 'Lần nhắc cuối',
    'Chào {{name}},\n\nCòn chưa tới {{hours}} giờ để chọn kết quả:\n\n{{lessons_html}}\n\nQuá hạn thì **không tính lương vì không cập nhật kết quả buổi học**.\n\n{{button:portal_url|Chọn kết quả}}',
    'Last reminder: confirm your lesson results ({{count}})', 'Last reminder to confirm your lessons',
    'Hi {{name}},\n\nYou have less than {{hours}} hours left to confirm these:\n\n{{lessons_html}}\n\nAfter the deadline, the lesson is **unpaid because the result wasn\'t confirmed in time**.\n\n{{button:portal_url|Confirm results}}',
    'name, count, hours, lessons_html, portal_url'],
  // 8.2.0 (D26): học viên báo lỗi phía tutor ở buổi tutor chưa chọn kết quả. Một thư lúc báo, một thư nhắc trước hạn.
  // 8.2.2 (E8): buổi tự hoàn thành vì tutor không chọn kết quả: học viên được báo và biết hạn báo lỗi phía tutor.
  LESSON_AUTO_DONE: ['STUDENT', 'Buổi {{date}} {{slot}} đã được ghi Hoàn thành', 'Buổi học đã được ghi Hoàn thành',
    'Chào {{name}},\n\nBuổi học dưới đây đã được ghi là Hoàn thành:\n\n{{lesson_html}}\n\nNếu buổi này chưa diễn ra vì tutor vắng hoặc gặp lỗi kỹ thuật, hãy bấm **Kháng cáo** ở buổi đó trong mục Lịch của tôi **trước {{deadline}}**. Nếu buổi đã diễn ra bình thường, bạn không cần làm gì.\n\n{{button:portal_url|Xem buổi học}}',
    'Marked as completed: {{date}} {{slot}}', 'Your lesson is marked as completed',
    'Hi {{name}},\n\nThis lesson has been marked as completed:\n\n{{lesson_html}}\n\nDidn\'t happen because of a tutor no-show or tech issue? Tap **Appeal** on that lesson under "My lessons" **before {{deadline}}**. If the lesson went ahead, there\'s nothing you need to do.\n\n{{button:portal_url|View my lesson}}',
    'name, date, date_en, slot, lesson_html, deadline, portal_url'],
  TUTOR_STUDENT_REPORT: ['TUTOR', 'Học viên báo lỗi phía bạn: trả lời trước {{deadline}}', 'Học viên báo lỗi phía tutor',
    'Chào {{name}},\n\nHọc viên báo bạn vắng hoặc gặp lỗi kỹ thuật ở buổi dưới đây:\n\n{{lesson_html}}\n\nHãy trả lời **trước {{deadline}}** bằng cách chọn kết quả trên trang tutor. Không trả lời kịp thì buổi này **không tính lương**.\n\n{{button:portal_url|Trả lời ngay}}',
    '{{prefix}}A student reported a lesson. Please reply by {{deadline}}', '{{prefix}}We need your side of the story',
    'Hi {{name}},\n\nA student told us you didn\'t show up or had a tech issue in this lesson:\n\n{{lesson_html}}\n\nPlease reply **by {{deadline}}** by choosing the lesson result on your tutor page. If we don\'t hear from you in time, this lesson is **unpaid**.\n\n{{button:portal_url|Reply now}}',
    'name, prefix, lesson_html, deadline, portal_url'],
  // 8.2.0: admin đã giải quyết một buổi Đang xem xét: báo cả học viên và tutor.
  DISPUTE_RESULT_STUDENT: ['STUDENT', 'Kết quả xem xét buổi {{date}} {{slot}}', 'Buổi học đã được xem xét',
    'Chào {{name}},\n\nAdmin đã xem xét buổi học dưới đây:\n\n{{lesson_html}}\n\nKết quả: **{{result}}**.\n\n{{button:portal_url|Xem lịch của tôi}}',
    'We\'ve reviewed your lesson · {{date}} {{slot}}', 'We\'ve reviewed your lesson',
    'Hi {{name}},\n\nWe\'ve finished reviewing this lesson:\n\n{{lesson_html}}\n\nResult: **{{result}}**.\n\n{{button:portal_url|View my lessons}}',
    'name, date, slot, lesson_html, result, portal_url'],
  DISPUTE_RESULT_TUTOR: ['TUTOR', 'Kết quả xem xét buổi {{date}} {{slot}}', 'Buổi học đã được xem xét',
    'Chào {{name}},\n\nAdmin đã xem xét buổi học dưới đây:\n\n{{lesson_html}}\n\nKết quả: **{{result}}**. {{pay}}\n\n{{button:portal_url|Xem lịch dạy}}',
    'We\'ve reviewed your lesson · {{date}} {{slot}}', 'We\'ve reviewed your lesson',
    'Hi {{name}},\n\nWe\'ve finished reviewing this lesson:\n\n{{lesson_html}}\n\nResult: **{{result}}**. {{pay}}\n\n{{button:portal_url|View my schedule}}',
    'name, date, slot, lesson_html, result, pay, portal_url'],
  TUTOR_SLOTS_CHANGED: ['TUTOR', 'Lịch dạy của bạn vừa được cập nhật', 'Admin cập nhật giờ dạy',
    'Chào {{name}},\n\nAdmin vừa cập nhật giờ dạy của bạn.\n\n**Giờ mở thêm ({{opened_count}}):**\n\n{{opened_html}}\n\n**Giờ đóng ({{closed_count}}):**\n\n{{closed_html}}\n\n{{button:portal_url|Xem giờ rảnh}}',
    'Your availability has been updated', 'We\'ve updated your availability',
    'Hi {{name}},\n\nWe\'ve just made some changes to your availability.\n\n**Opened ({{opened_count}}):**\n\n{{opened_html}}\n\n**Closed ({{closed_count}}):**\n\n{{closed_html}}\n\n{{button:portal_url|View my availability}}',
    'name, opened_count, opened_html, closed_count, closed_html, portal_url'],
  STAFF_NEW_LOGIN: ['ALL', 'Có đăng nhập mới vào tài khoản thaiput của bạn', 'Có đăng nhập mới',
    'Chào {{name}},\n\nTài khoản của bạn vừa đăng nhập lúc **{{time}}** trên **{{device}}** (bằng {{via}}).\n\nNếu đó là bạn hoặc người cùng quản trị, không cần làm gì. Nếu không phải: hộp thư admin có thể đã bị lộ. Đổi mật khẩu tài khoản Google ngay, kiểm tra xác minh 2 bước, rồi trong Sheets đặt status DISABLED cho dòng admin này ở tab USERS (mọi phiên bị thoát ngay), xong đặt lại ACTIVE.\n\n{{button:portal_url|Mở trang}}',
    'New login to your thaiput account', 'Was this you?',
    'Hi {{name}},\n\nSomeone just logged in to your account at **{{time}}** on **{{device}}** (with {{via}}).\n\nIf that was you or your co-admin, there\'s nothing to do. If not, change your Google password now and check that 2-Step Verification is on. Tutors, please also message us on Zalo right away so we can log your account out everywhere.\n\n{{button:portal_url|Open thaiput}}',
    'name, time, device, via, portal_url'],
  ADMIN_NEW_REG: ['ADMIN', '[Đăng ký mới] {{name}} · {{package}}', 'Có đăng ký mới cần duyệt',
    'Loại: {{kind}}\nHọ tên: **{{name}}**\nEmail: {{email}}\nĐiện thoại: {{phone}}\nGói: {{package}} · {{price}}\nMã đăng ký: {{transfer_code}}\nẢnh chuyển khoản: {{screenshot_url}}\n\nDuyệt tại tab REGISTRATIONS: chọn "Duyệt" ở cột admin_action.\n\n{{button:sheet_link|Mở đúng dòng trong Sheets}}',
    '[New sign-up] {{name}} · {{package}}', 'New sign-up to approve',
    'Type: {{kind}}\nName: **{{name}}**\nEmail: {{email}}\nPhone: {{phone}}\nPackage: {{package}} · {{price}}\nRegistration code: {{transfer_code}}\nPayment screenshot: {{screenshot_url}}\n\nTo approve, choose "Duyệt" in the admin_action column of the REGISTRATIONS tab.\n\n{{button:sheet_link|Open row in Sheets}}',
    'kind, name, email, phone, package, price, transfer_code, screenshot_url, sheet_link'],
  ADMIN_TUTOR_CANCEL: ['ADMIN', '[Duyệt] {{tutor}} xin huỷ {{lesson}}', 'Tutor xin huỷ slot',
    'Tutor **{{tutor}}** xin huỷ slot **{{lesson}}**.\n\n{{booked_note}}\n\nDuyệt tại tab AVAILABILITY, cột admin_decision. Lựa chọn: {{options}}. Phải quyết định trước giờ học {{hours}} giờ, quá hạn hệ thống tự từ chối.\n\n{{button:sheet_link|Mở đúng dòng trong Sheets}}',
    '[To approve] {{tutor}} wants to cancel {{lesson}}', 'A tutor wants to cancel',
    '**{{tutor}}** would like to cancel **{{lesson}}**.\n\n{{booked_note}}\n\nMake your decision in the admin_decision column of the AVAILABILITY tab at least {{hours}} hours before the lesson. After that, the request is declined automatically.\n\n{{button:sheet_link|Open row in Sheets}}',
    'tutor, lesson, booked_note, options, hours, sheet_link'],
  ADMIN_NOTICE: ['ADMIN', '[{{tag}}] {{message}}', '{{tag}}',
    '{{message}}\n\n{{button:sheet_link|Mở trong Sheets}}\n\n{{button:admin_url|Mở trang quản trị}}\n\nSự kiện {{event}} · {{time}}',
    '[{{tag}}] {{message}}', '{{tag}}',
    '{{message}}\n\n{{button:sheet_link|Open in Sheets}}\n\nEvent {{event}} · {{time}}',
    'tag, message, event, time, sheet_link, admin_url'],
  ADMIN_DIGEST: ['ADMIN', '{{period_title}} {{day}}: {{headline}}', 'Tổng hợp {{period}}',
    '{{summary_html}}\n\n{{table_html}}\n\n{{button:admin_url|Mở trang quản trị}}',
    '[Summary {{period}} {{date}}] Events: {{count}} · To do: {{todo_count}}', 'Summary ({{period}})',
    'Events: {{count}}. To do: {{todo_count}}. The details are above and in the NOTIFICATIONS tab.',
    'date, day, count, todo_count, headline, period, period_title, summary_html, table_html, sheet_link, admin_url'],
  // Chunk 5R: gửi một lần sau menu 1 khi phiên bản code đổi (Release.gs, releaseDeliver_). {{summary_html}} do code dựng, hai thứ tiếng (summary_html_en cho nửa tiếng Anh).
  ADMIN_RELEASE_NOTES: ['ADMIN', 'thaiput đã cập nhật lên bản {{to}}', 'Tóm tắt cập nhật lên bản {{to}}',
    'Hệ thống vừa cập nhật từ bản **{{from}}** lên bản **{{to}}** ({{date}}). Dưới đây là thay đổi của từng bản và những gì lượt chạy menu 1 vừa làm (đo thật).\n\n{{summary_html}}\n\n{{button:sheet_link|Mở tab RELEASE_LOG}}\n\nEmail này chỉ gửi một lần mỗi lần đổi phiên bản.',
    'thaiput is now on version {{to}}', 'What\'s new in version {{to}}',
    'thaiput has just been updated from version **{{from}}** to **{{to}}** ({{date}}). Here\'s what changed in each version, and what running menu 1 actually did.\n\n{{summary_html}}\n\n{{button:sheet_link|Open the RELEASE_LOG tab}}\n\nWe only send this email once per update.',
    'from, to, date, summary_html, sheet_link'],
  // Chunk 5I: menu "Kiểm tra gửi email": thư nhỏ có mã để tìm trong hộp thư và trong Email Log Search của admin.google.com.
  MAIL_TEST: ['ALL', 'Kiểm tra gửi email thaiput {{code}}', 'Email kiểm tra',
    'Đây là email kiểm tra admin gửi từ menu thaiput lúc **{{time}}**.\n\nMã kiểm tra: **{{code}}**. Thấy email này nghĩa là đường gửi từ {{sender}} tới hộp thư này đang hoạt động. Không cần trả lời.',
    'thaiput test email {{code}}', 'Test email',
    'This is a test email sent from the thaiput menu at **{{time}}**.\n\nTest code: **{{code}}**. If you\'re reading this, emails from {{sender}} are reaching this inbox. No need to reply.',
    'code, time, sender'],
  ADMIN_ERROR: ['ADMIN', '[Lỗi hệ thống] {{subject}}', 'Lỗi cần kiểm tra',
    '{{detail_html}}', '[System error] {{subject}}', 'Something needs checking',
    'The technical details are above. Paste them into Claude to get a fix.', 'subject, detail_html']
};
// Chunk 5H: chân của mọi email marketing (tab MARKETING_EMAILS). Không gửi riêng; tắt (active FALSE) hoặc để trống thì dùng chữ gốc (luôn có câu từ chối nhận).
DEFAULT_EMAIL_TEMPLATES_.MARKETING_FOOTER = ['MARKETING', 'Chân email marketing', '',
  'Bạn nhận email này vì đã đăng ký học tại thaiput. Không muốn nhận email giới thiệu, ưu đãi nữa? Nhắn Zalo admin, thaiput sẽ ngừng gửi.',
  'Marketing email footer', '',
  'You\'re getting this email because you signed up with thaiput. Don\'t want our news and offers? Message us on Zalo and we\'ll stop.',
  ''];
/*
 * Chunk 5I: mẫu gốc đã đổi mà tab EMAIL_TEMPLATES còn đúng chữ gốc cũ (admin chưa sửa): menu 1 thay bằng chữ gốc mới.
 * Ô admin đã sửa (khác chữ gốc cũ) giữ nguyên. key → { cột: chữ gốc cũ }.
 */
// key → cột → các chữ gốc cũ (một chữ hoặc danh sách).
var TEMPLATE_UPGRADES_ = {
  // 8.2.4: buổi tự hoàn thành nay có nút Kháng cáo.
  LESSON_AUTO_DONE: { body_vi: 'Chào {{name}},\n\nBuổi học dưới đây đã được ghi là Hoàn thành:\n\n{{lesson_html}}\n\nNếu buổi này chưa diễn ra vì tutor vắng hoặc gặp lỗi kỹ thuật, hãy báo **trước {{deadline}}** trong mục Lịch của tôi. Nếu buổi đã diễn ra bình thường, bạn không cần làm gì.\n\n{{button:portal_url|Xem buổi học}}', body_en: 'Hi {{name}},\n\nThis lesson has been marked as completed:\n\n{{lesson_html}}\n\nDidn\'t happen because of a tutor no-show or tech issue? Report it under "My lessons" **before {{deadline}}**. If the lesson went ahead, there\'s nothing you need to do.\n\n{{button:portal_url|View my lesson}}' },
  // 8.1.11: email tổng hợp trưa và tối.
  // 8.2.0: tiêu đề theo nội dung, một nút mở trang quản trị.
  ADMIN_DIGEST: { subject_vi: ['[Tổng hợp {{date}}] {{count}} thông báo', '[Tổng hợp {{period}} {{date}}] {{count}} sự kiện · {{todo_count}} việc cần xử lý'],
    body_vi: '{{summary_html}}\n\n{{table_html}}\n\n{{button:sheet_link|Mở tab NOTIFICATIONS}}', title_vi: 'Tổng hợp trong ngày', subject_en: '[Daily summary {{date}}] {{count}} notifications', title_en: 'Daily summary',
    body_en: '{{count}} notifications today. Full list above and in the NOTIFICATIONS tab.', variables: ['date, count, summary_html, table_html, sheet_link', 'date, count, todo_count, period, summary_html, table_html, sheet_link'] },
  ADMIN_NOTICE: { body_vi: '{{message}}\n\n{{button:sheet_link|Mở trong Sheets}}\n\nSự kiện {{event}} · {{time}}', variables: 'tag, message, event, time, sheet_link', subject_en: '[{{tag}}] {{event}}', body_en: 'Event {{event}} at {{time}}. Details are in Vietnamese above and in the NOTIFICATIONS tab.' },
  // 8.2.0: hạn 72 giờ, buổi hết hạn tính là đã học, chữ "not paid because the lesson result was not updated" (D5).
  TUTOR_RESULT_DUE: { body_vi: 'Chào {{name}},\n\nCác buổi dưới đây đã xong hơn {{notice}} giờ mà bạn chưa chọn kết quả:\n\n{{lessons_html}}\n\nHãy chọn kết quả **trước mốc ghi ở từng buổi**. Từ mốc đó hệ thống ghi buổi là **Hoàn thành, không tính lương** và **không tính lương**. Nếu hệ thống bảo trì thì mốc được lùi; trang tutor luôn hiện giờ đúng.\n\n{{button:portal_url|Chọn kết quả}}', body_en: 'Hi {{name}},\n\nThese lessons ended more than {{notice}} hours ago and have no result yet:\n\n{{lessons_html}}\n\nPlease choose a result **before the time shown for each lesson**. From that time the system marks the lesson **Not completed** and it is **not paid**. If the system is under maintenance the time moves later; the portal always shows the current one.\n\n{{button:portal_url|Choose results}}' },
  TUTOR_RESULT_EXPIRED: { title_vi: 'Buổi ghi Hoàn thành, không tính lương', body_vi: 'Chào {{name}},\n\nQuá hạn chọn kết quả, các buổi dưới đây được ghi **Hoàn thành, không tính lương**:\n\n{{expired_html}}\n\nNếu bạn đã dạy, hãy nhắn admin kèm mã buổi để được kiểm lại.\n\n{{button:zalo_url|Nhắn Zalo admin}}', subject_en: 'Unpaid lessons: no result was recorded ({{count}})', title_en: 'Lessons marked Not completed', body_en: 'Hi {{name}},\n\nThe result deadline has passed, so these lessons are marked **Not completed** and are **not paid**:\n\n{{expired_html}}\n\nIf you did teach, message admin with the lesson code so it can be checked.\n\n{{button:zalo_url|Message admin on Zalo}}' },
  TUTOR_RESULT_BOTH: { body_vi: 'Chào {{name}},\n\n**Cần chọn kết quả.** Chọn trước mốc ghi ở từng buổi, nếu không buổi được ghi **Hoàn thành, không tính lương**:\n\n{{lessons_html}}\n\n{{button:portal_url|Chọn kết quả}}\n\n**Đã quá hạn.** Các buổi sau được ghi **Hoàn thành, không tính lương**:\n\n{{expired_html}}\n\nNếu bạn đã dạy, hãy nhắn admin kèm mã buổi.\n\n{{button:zalo_url|Nhắn Zalo admin}}', body_en: 'Hi {{name}},\n\n**Action needed.** Choose a result before the time shown, or the lesson becomes **Not completed** and is **not paid**:\n\n{{lessons_html}}\n\n{{button:portal_url|Choose results}}\n\n**Deadline passed.** These lessons are marked **Not completed** and are **not paid**:\n\n{{expired_html}}\n\nIf you did teach, message admin with the lesson code.\n\n{{button:zalo_url|Message admin on Zalo}}' },
  // Chunk 5J: nhắc thứ Sáu nên không còn "hôm nay". Chunk 5S: sau hạn chốt không còn thêm giờ được.
  TUTOR_REMIND: { body_vi: ['Chào {{name}},\n\nBạn chưa mở slot nào cho tuần bắt đầu **{{week}}**. Hạn: **hôm nay {{deadline}}**.\n\n{{button:portal_url|Mở lịch rảnh}}',
      'Chào {{name}},\n\nBạn chưa mở slot nào cho tuần bắt đầu **{{week}}**. Hạn mở lịch: **{{deadline}}**. Sau hạn vẫn thêm giờ được; bớt giờ thì phải chờ admin duyệt.\n\n{{button:portal_url|Mở lịch rảnh}}'],
    body_en: ['Hi {{name}},\n\nYou have not opened any slot for the week starting **{{week}}**. Deadline: **today {{deadline}}**.\n\n{{button:portal_url|Open availability}}',
      'Hi {{name}},\n\nYou have not opened any slot for the week starting **{{week}}**. Deadline: **{{deadline}}**. After the deadline you can still add slots; removing a slot needs admin approval.\n\n{{button:portal_url|Open availability}}'] }
};
// Chữ gốc cũ thêm ở 8.2.5 (BL156, BL225): ô còn đúng chữ này là admin chưa sửa.
var TEMPLATE_OLD_825_ = {
  REG_RECEIVED: { body_vi: 'Chào {{name}},\n\nthaiput đã nhận đăng ký gói **{{package}}** cùng ảnh chuyển khoản. Admin sẽ xác nhận trong giờ làm việc và gửi link đăng nhập qua email này.\n\nNội dung chuyển khoản của bạn: **{{transfer_code}}**',
    body_en: 'Hi {{name}},\n\nThanks for signing up for **{{package}}**. We\'ve got your payment screenshot and will check it during working hours. Once that\'s done, we\'ll send your login link to this email.\n\nYour transfer reference: **{{transfer_code}}**' },
  ADMIN_NEW_REG: { body_vi: 'Loại: {{kind}}\nHọ tên: **{{name}}**\nEmail: {{email}}\nĐiện thoại: {{phone}}\nGói: {{package}} · {{price}}\nMã chuyển khoản: {{transfer_code}}\nẢnh chuyển khoản: {{screenshot_url}}\n\nDuyệt tại tab REGISTRATIONS: chọn "Duyệt" ở cột admin_action.\n\n{{button:sheet_link|Mở đúng dòng trong Sheets}}',
    body_en: 'Type: {{kind}}\nName: **{{name}}**\nEmail: {{email}}\nPhone: {{phone}}\nPackage: {{package}} · {{price}}\nTransfer reference: {{transfer_code}}\nPayment screenshot: {{screenshot_url}}\n\nTo approve, choose "Duyệt" in the admin_action column of the REGISTRATIONS tab.\n\n{{button:sheet_link|Open row in Sheets}}' },
  // BL225: chữ Việt thư nhắc tutor của 8.1.12 đến 8.1.14, trước đây không tự nâng.
  TUTOR_RESULT_DUE: { body_vi: 'Chào {{name}},\n\nCác buổi dưới đây đã xong hơn {{notice}} giờ mà bạn chưa chọn kết quả:\n\n{{lessons_html}}\n\nHãy chọn kết quả **trước mốc ghi ở từng buổi**. Từ mốc đó hệ thống đánh dấu buổi **Không hoàn thành** và **không tính lương**. Nếu hệ thống bảo trì thì mốc được lùi; trang tutor luôn hiện giờ đúng.\n\n{{button:portal_url|Chọn kết quả}}' },
  TUTOR_RESULT_EXPIRED: { title_vi: 'Buổi đã thành Không hoàn thành', body_vi: 'Chào {{name}},\n\nQuá hạn chọn kết quả, các buổi dưới đây được đánh dấu **Không hoàn thành** và **không tính lương**:\n\n{{expired_html}}\n\nNếu bạn đã dạy, hãy nhắn admin kèm mã buổi để được kiểm lại.\n\n{{button:zalo_url|Nhắn Zalo admin}}' },
  TUTOR_RESULT_BOTH: { body_vi: 'Chào {{name}},\n\n**Cần chọn kết quả.** Chọn trước mốc ghi ở từng buổi, nếu không buổi thành **Không hoàn thành** và **không tính lương**:\n\n{{lessons_html}}\n\n{{button:portal_url|Chọn kết quả}}\n\n**Đã quá hạn.** Các buổi sau được đánh dấu **Không hoàn thành**, **không tính lương**:\n\n{{expired_html}}\n\nNếu bạn đã dạy, hãy nhắn admin kèm mã buổi.\n\n{{button:zalo_url|Nhắn Zalo admin}}' }
};
// 8.2.2 (E12): chữ gốc tiếng Anh của 8.2.1, viết lại toàn bộ ở 8.2.2. Ô còn đúng chữ này là admin chưa sửa: menu 1 nâng lên chữ mới.
var TEMPLATE_OLD_EN_821_ = {
  MARKETING_FOOTER: { body_en: 'You get this email because you signed up with thaiput. Do not want offers and news anymore? Message admin on Zalo and we will stop.' },
  LOGIN_LINK: { body_en: 'Hi {{name}},\n\n{{button:login_url|Log in}}\n\n{{link_note}} If you did not request it, ignore this email.' },
  REG_RECEIVED: { subject_en: 'Registration received: {{package}}', title_en: 'We received your registration', body_en: 'Hi {{name}},\n\nthaiput received your registration for **{{package}}** with the payment screenshot. Admin will confirm during working hours and send your login link to this email.\n\nYour transfer reference: **{{transfer_code}}**' },
  WELCOME: { title_en: 'Your account is ready', body_en: 'Hi {{name}},\n\nYour **{{package}}** package is active. It starts counting from your first lesson.\n\nNote: {{rule}}\n\n{{button:login_url|Log in and book}}\n\n{{link_note}} When it expires, open the website and request a new login link with this email.' },
  REG_REJECTED: { subject_en: 'Registration not confirmed', title_en: 'Registration not confirmed', body_en: 'Hi {{name}},\n\nAdmin could not confirm your payment{{note}}.\n\nPlease message admin on Zalo for help.' },
  BOOKING_CONFIRM: { subject_en: '{{count}} lesson(s) confirmed', title_en: 'Booking confirmed', body_en: 'Hi {{name}},\n\nConfirmed lessons:\n\n{{lessons_html}}\n\nYou also get a Google Calendar invitation for each lesson. Join on time with this email.\n\n{{failed_html}}\n\n{{cancel_rule}}\n\n{{button:portal_url|My lessons}}' },
  BOOKING_NONE: { subject_en: 'Booking not completed', title_en: 'Booking not completed', body_en: 'Hi {{name}},\n\n{{failed_html}}\n\n{{button:portal_url|Choose another time}}' },
  TUTOR_NEW: { subject_en: 'New lesson{{s}} assigned', title_en: 'New lessons assigned to you', body_en: 'Hi {{name}},\n\n{{lessons_html}}\n\n{{button:portal_url|Open my schedule}}' },
  CANCEL_STUDENT: { title_en: 'Lesson cancelled' },
  CANCEL_TUTOR: { body_en: 'Hi {{name}},\n\n{{lesson_html}}\n\nThis lesson has been cancelled. The slot stays open for other students.' },
  REASSIGN_STUDENT: { subject_en: 'Tutor changed · {{date}} {{slot}}', title_en: 'Your lesson has a new tutor', body_en: 'Hi {{name}},\n\n{{lesson_html}}\n\nThe time and the meeting link stay the same.' },
  REASSIGN_OLD: { title_en: 'Your cancellation was approved' },
  TUTOR_DECISION_APPROVED: { subject_en: 'Approved · {{date}} {{slot}}', title_en: 'Cancellation approved', body_en: 'Hi {{name}},\n\nYour request to cancel **{{lesson}}** was **approved**.' },
  TUTOR_DECISION_REJECTED: { subject_en: 'Not approved · {{date}} {{slot}}', title_en: 'You still teach this slot', body_en: 'Hi {{name}},\n\nYour request to cancel **{{lesson}}** was **not approved**. Please teach this lesson as scheduled.' },
  REMINDER_STUDENT: { subject_en: 'Reminder: lesson at {{slot}} today', title_en: 'Your lesson starts in about 1 hour', body_en: 'Hi {{name}},\n\n{{lesson_html}}\n\n{{button:meet_url|Join the lesson}}\n\nJoin with the email you registered so you do not have to wait for approval.' },
  REMINDER_TUTOR: { subject_en: 'Reminder: lesson at {{slot}}', title_en: 'Your lesson starts in about 1 hour' },
  MORNING_STUDENT: { title_en: 'Your lessons today' },
  MORNING_TUTOR: { subject_en: 'Today: {{count}} lesson{{s}}', title_en: 'Your lessons today' },
  LESSONS_LOW: { subject_en: 'Lessons left to book in your package: {{left}}', title_en: 'Your package is running out', body_en: 'Hi {{name}},\n\nLessons left to book in your **{{package}}** package: **{{left}}** of {{total}}.\n\nRenew early to keep your rhythm: the new package can be used as soon as this one runs out, starting from the first lesson you book with it.\n\n{{button:renew_url|Renew my package}}' },
  LESSONS_LOW_EXPIRY: { subject_en: 'Your package is ending: {{left}} lessons left, ends {{end_date}}', body_en: 'Hi {{name}},\n\nYour **{{package}}** package ends on **{{end_date}}**. Lessons left to book: **{{left}}** of {{total}}.\n\n{{button:renew_url|Renew my package}}' },
  COMP_EXTENDED: { subject_en: '{{days}} extra days added to your package', title_en: 'Extra days added to your package', body_en: 'Hi {{name}},\n\nYour lesson on **{{lesson_date}} {{lesson_slot}}** did not take place because {{reason}}. Your **{{package}}** now has **{{days}} extra days**, new end date: **{{end_date}}**.\n\n{{button:portal_url|Book your next lesson}}' },
  PACKAGE_DATES_CHANGED: { subject_en: 'Your {{package}} end date changed', title_en: 'Your package end date changed', body_en: 'Hi {{name}},\n\nThe end date of your **{{package}}** changed from **{{old_end}}** to **{{end_date}}**.\n\n{{button:portal_url|View my package}}' },
  TUTOR_REMIND: { subject_en: 'Please submit your availability for the week of {{week}}', title_en: 'Submit next week\'s availability', body_en: 'Hi {{name}},\n\nYou have not opened any slot for the week starting **{{week}}**. Deadline: **{{deadline}}**. After the deadline you can no longer add slots (only admin can); removing a slot needs admin approval.\n\n{{button:portal_url|Open availability}}' },
  TUTOR_RESULT_DUE: { subject_en: 'Please record your lesson results ({{count}})', title_en: 'Lesson result missing', body_en: 'Hi {{name}},\n\nThese lessons ended more than {{notice}} hours ago and have no result yet:\n\n{{lessons_html}}\n\nPlease choose a result **before the time shown for each lesson**. After that the lesson is **not paid because the lesson result was not updated**.\n\n{{button:portal_url|Confirm lessons}}' },
  TUTOR_RESULT_EXPIRED: { subject_en: 'Not paid: lesson result was not updated ({{count}})', title_en: 'Lessons not paid', body_en: 'Hi {{name}},\n\nThese lessons are **not paid because the lesson result was not updated** before the deadline:\n\n{{expired_html}}\n\nIf you did teach, message admin with the lesson code so it can be checked.\n\n{{button:zalo_url|Message admin on Zalo}}' },
  TUTOR_RESULT_BOTH: { subject_en: 'Lesson results: action needed, and unpaid lessons ({{count}})', title_en: 'Lesson results', body_en: 'Hi {{name}},\n\n**Action needed.** Choose a result before the time shown, or the lesson is not paid:\n\n{{lessons_html}}\n\n{{button:portal_url|Confirm lessons}}\n\n**Not paid because the lesson result was not updated:**\n\n{{expired_html}}\n\nIf you did teach, message admin with the lesson code.\n\n{{button:zalo_url|Message admin on Zalo}}' },
  TUTOR_RESULT_LAST: { subject_en: 'Last call: record your lesson results ({{count}})', title_en: 'Last call: record your lesson results', body_en: 'Hi {{name}},\n\nLess than {{hours}} hours left to choose a result:\n\n{{lessons_html}}\n\nAfter the deadline the lesson is **not paid because the lesson result was not updated**.\n\n{{button:portal_url|Confirm lessons}}' },
  TUTOR_STUDENT_REPORT: { subject_en: '{{prefix}}Answer a student report by {{deadline}}', title_en: '{{prefix}}A student reported a problem', body_en: 'Hi {{name}},\n\nA student reported that you were absent or had a technical issue in this lesson:\n\n{{lesson_html}}\n\nPlease answer **before {{deadline}}** by choosing the lesson result on your portal. If you do not answer in time, this lesson is **not paid**.\n\n{{button:portal_url|Answer now}}' },
  DISPUTE_RESULT_STUDENT: { subject_en: 'Review result: {{date}} {{slot}}', title_en: 'Your lesson has been reviewed', body_en: 'Hi {{name}},\n\nAdmin has reviewed this lesson:\n\n{{lesson_html}}\n\nResult: **{{result}}**.\n\n{{button:portal_url|My lessons}}' },
  DISPUTE_RESULT_TUTOR: { subject_en: 'Review result: {{date}} {{slot}}', title_en: 'Your lesson has been reviewed', body_en: 'Hi {{name}},\n\nAdmin has reviewed this lesson:\n\n{{lesson_html}}\n\nResult: **{{result}}**. {{pay}}\n\n{{button:portal_url|Open my schedule}}' },
  TUTOR_SLOTS_CHANGED: { subject_en: 'Your teaching slots were updated', title_en: 'Admin updated your slots', body_en: 'Hi {{name}},\n\nAdmin has just updated your teaching slots.\n\n**Opened ({{opened_count}}):**\n\n{{opened_html}}\n\n**Closed ({{closed_count}}):**\n\n{{closed_html}}\n\n{{button:portal_url|Open availability}}' },
  STAFF_NEW_LOGIN: { subject_en: 'New sign in to your thaiput account', title_en: 'New sign in', body_en: 'Hi {{name}},\n\nYour account just signed in at **{{time}}** on **{{device}}** (via {{via}}).\n\nIf this was you (or your co-admin), no action is needed. If not: change your Google account password now and check 2-step verification; tutors: message admin on Zalo right away so admin can sign your account out everywhere.\n\n{{button:portal_url|Open portal}}' },
  ADMIN_NEW_REG: { subject_en: '[New registration] {{name}} · {{package}}', title_en: 'New registration to approve', body_en: 'Type: {{kind}}\nName: **{{name}}**\nEmail: {{email}}\nPhone: {{phone}}\nPackage: {{package}} · {{price}}\nTransfer reference: {{transfer_code}}\nPayment screenshot: {{screenshot_url}}\n\nApprove in the REGISTRATIONS tab: choose "Duyệt" in the admin_action column.\n\n{{button:sheet_link|Open the row in Sheets}}' },
  ADMIN_TUTOR_CANCEL: { subject_en: '[Approve] {{tutor}} asks to cancel {{lesson}}', title_en: 'Tutor asks to cancel a slot', body_en: 'Tutor **{{tutor}}** asks to cancel **{{lesson}}**.\n\n{{booked_note}}\n\nDecide in the AVAILABILITY tab, admin_decision column, at least {{hours}} hours before the lesson; otherwise the system rejects it automatically.\n\n{{button:sheet_link|Open the row in Sheets}}' },
  ADMIN_DIGEST: { subject_en: '[Summary {{period}} {{date}}] {{count}} events · {{todo_count}} to do', body_en: '{{count}} events and {{todo_count}} items to handle. Details are above and in the NOTIFICATIONS tab.' },
  ADMIN_RELEASE_NOTES: { subject_en: 'thaiput updated to version {{to}}', title_en: 'Update summary for version {{to}}', body_en: 'The system just updated from version **{{from}}** to version **{{to}}** ({{date}}). Below are the changes of each version and what the menu 1 run just did (measured).\n\n{{summary_html}}\n\n{{button:sheet_link|Open the RELEASE_LOG tab}}\n\nThis email is sent once per version change.' },
  MAIL_TEST: { subject_en: 'thaiput email test {{code}}', body_en: 'This is a test email sent by admin from the thaiput menu at **{{time}}**.\n\nTest code: **{{code}}**. If you can read this, mail from {{sender}} reaches this inbox. No reply needed.' },
  ADMIN_ERROR: { title_en: 'Error to check', body_en: 'Technical details are above. Copy them to Claude to fix.' }
};
[TEMPLATE_OLD_EN_821_, TEMPLATE_OLD_825_].forEach(function (olds) {
  Object.keys(olds).forEach(function (k) {
    var up = TEMPLATE_UPGRADES_[k] || (TEMPLATE_UPGRADES_[k] = {});
    Object.keys(olds[k]).forEach(function (c) { up[c] = [].concat(up[c] === undefined ? [] : up[c], olds[k][c]); });
  });
});
/** Chữ v có đúng là một chữ gốc cũ của ô (mẫu key, cột col) không. Admin đã sửa thì không khớp. */
function isOldTemplateText_(key, col, v) {
  var olds = TEMPLATE_UPGRADES_[key] && TEMPLATE_UPGRADES_[key][col];
  return olds !== undefined && [].concat(olds).indexOf(String(v)) !== -1;
}
var TEMPLATE_COLS_ = ['audience', 'subject_vi', 'title_vi', 'body_vi', 'subject_en', 'title_en', 'body_en', 'variables'];

/** Mẫu đang dùng: dòng trong EMAIL_TEMPLATES ghi đè từng ô của mẫu gốc (ô trống thì dùng gốc). */
/* Key trùng ở tab (chờ menu 1 gộp, dedupeDuplicateKeys_): dòng CUỐI thắng ở đây. DbTable.byId trả dòng ĐẦU, giữ nguyên vì mọi tab dùng; menu 2 báo key trùng. */
function emailTemplate_(key) {
  if (!TEMPLATE_CACHE_) {
    TEMPLATE_CACHE_ = {};
    try { table_('EMAIL_TEMPLATES').all().forEach(function (r) { TEMPLATE_CACHE_[String(r.key).trim()] = r; }); } catch (e) { }
  }
  var d = DEFAULT_EMAIL_TEMPLATES_[key], row = TEMPLATE_CACHE_[key] || {}, t = { key: key, active: true };
  if (!d && !TEMPLATE_CACHE_[key]) return null;
  TEMPLATE_COLS_.forEach(function (c, i) {
    var v = row[c] === undefined || row[c] === null ? '' : String(row[c]);
    // Soát 5J: ô còn đúng chữ gốc cũ (TEMPLATE_UPGRADES_) thì dùng chữ gốc mới ngay, không chờ menu 1 (luật 38).
    if (v !== '' && d && isOldTemplateText_(key, c, v)) v = '';
    t[c] = v.trim() === '-' ? '' : (v !== '' ? v : (d ? d[i] : ''));   // ô trống = mẫu gốc; dấu - = cố ý để trống
  });
  if (!emailActiveOn_(row.active)) t.active = false;
  return t;
}
/** Hàm thuần: giá trị ô active của EMAIL_TEMPLATES có nghĩa là MẪU ĐANG GỬI không. Chỉ FALSE (ô tick bỏ hoặc chữ FALSE) là tắt; trống hay giá trị khác là bật. Dùng chung với bước gộp dòng trùng (Setup.gs). */
function emailActiveOn_(v) { return !(v !== undefined && v !== '' && (v === false || String(v).toUpperCase() === 'FALSE')); }

/** Thay {{bien}} trong một dòng chữ thường (tiêu đề): không thoát HTML, biến _html bị bỏ. */
function renderPlain_(text, vars, lang) {
  return String(text || '').replace(/\{\{\s*([\w:|. ]+?)\s*\}\}/g, function (m, k) {
    if (/^button:/.test(k) || /_html$/.test(k)) return '';
    var v = tplVar_(vars, k, lang);
    return v === undefined ? '' : String(v);
  });
}
function tplVar_(vars, k, lang) {
  var p = /^(\w+):([^|]*)\|(.*)$/.exec(k);   // {{n:lesson|lessons}}: số ít, số nhiều theo biến n
  if (p && p[1] !== 'button') { var n = tplVar_(vars, p[1], lang); return n === undefined ? undefined : Number(n) === 1 ? p[2] : p[3]; }
  if (vars[k + '_' + lang] !== undefined) return vars[k + '_' + lang];
  return vars[k];
}

/**
 * Thân email: đoạn cách nhau dòng trống, dòng trong đoạn nối bằng <br>.
 * {{bien}} chữ thường được thoát; {{bien_html}} là khối HTML code dựng sẵn (danh sách buổi học); {{button:bien|Chữ}} là nút.
 * Đoạn rỗng sau khi thay biến (ví dụ không có buổi lỗi) bị bỏ.
 */
function renderBody_(text, vars, lang) {
  return String(text || '').split(/\n\s*\n/).map(function (para) {
    var blocks = [], html = '';
    var parts = para.split(/(\{\{[^}]+\}\})/);
    // 8.1.12: **đậm** bao quanh biến (**{{package}}**) nằm ở hai mảnh chữ, nên mở và đóng thẻ theo cả đoạn. Số dấu ** lẻ thì để nguyên chữ.
    var marks = parts.reduce(function (n, p) { return /^\{\{/.test(p) ? n : n + p.split('**').length - 1; }, 0), bold = false;
    parts.forEach(function (p) {
      var m = p.match(/^\{\{\s*(.+?)\s*\}\}$/);
      if (!m) {
        html += p.split('**').map(function (seg, i) {
          var tag = '';
          if (i) { if (marks % 2) tag = '**'; else { bold = !bold; tag = bold ? '<b>' : '</b>'; } }
          return tag + esc_(seg);
        }).join('').replace(/\n/g, '<br>');
        return;
      }
      var k = m[1];
      if (/^button:/.test(k)) {
        var bm = k.substring(7).split('|'), url = tplVar_(vars, bm[0].trim(), lang);
        if (url) blocks.push(btn_(String(url), (bm[1] || 'Mở').trim()));
        return;
      }
      var v = tplVar_(vars, k, lang);
      if (v === undefined || v === null) return;
      if (/_html$/.test(k)) { if (String(v)) blocks.push(String(v)); return; }
      html += esc_(String(v));
    });
    var out = (html.replace(/<br>/g, '').trim() ? '<p style="margin:0 0 12px">' + html + '</p>' : '') + blocks.join('');
    return out;
  }).join('');
}

/** Khung email song ngữ (khung nhẹ emailWrap_). Mặc định tiếng Việt trên, tiếng Anh dưới; enFirst thì đảo lại. */
function emailWrapBi_(titleVi, htmlVi, titleEn, htmlEn, enFirst) {
  var first = enFirst && htmlEn ? [titleEn, htmlEn, titleVi, htmlVi, 'Tiếng Việt'] : [titleVi, htmlVi, titleEn, htmlEn, 'English'];
  var second = first[3] ? '<div style="margin-top:20px;padding-top:14px;border-top:1px solid #E8E1CF">' +
    '<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#625B4F">' + first[4] + '</div>' +
    '<h2 style="margin:4px 0 12px;font-size:18px">' + esc_(first[2]) + '</h2>' + first[3] + '</div>' : '';
  return emailWrap_(first[0], first[1] + second, 'bi');
}

/**
 * D14: thứ tiếng của một thư: 'vi' (admin), 'en' (tutor), 'bi' (học viên). Mẫu gắn một vai trò thì theo vai trò đó; mẫu dùng chung
 * (LOGIN_LINK, STAFF_NEW_LOGIN, MAIL_TEST) theo người nhận: địa chỉ ADMIN_EMAIL hay tài khoản ADMIN, TUTOR; còn lại hai thứ tiếng.
 */
function mailLang_(key, to) {
  var d = DEFAULT_EMAIL_TEMPLATES_[key], aud = d ? d[0] : (emailTemplate_(key) || {}).audience;
  var byRole = { ADMIN: 'vi', TUTOR: 'en', STUDENT: 'bi' };
  if (byRole[aud]) return byRole[aud];
  var list = mailAddressList_(String(to || '').toLowerCase()), admins = adminEmails_();
  if (list.length && list.every(function (e) { return admins.indexOf(e) !== -1; })) return 'vi';
  var u = list.length ? userByEmail_(list[0]) : null;
  return (u && byRole[u.role]) || 'bi';
}

/** D22: thư admin: mỗi mã buổi thành liên kết; thư khác giữ nguyên. */
function linkWhenAdmin_(lang, html) { return lang === 'vi' ? linkBookingCodes_(html, DIGEST_MAIL_BYTES_) : html; }

/**
 * D22: mỗi mã BK trong chữ (ngoài thẻ và ngoài liên kết sẵn có) thành liên kết tới đúng dòng BOOKINGS lúc gửi (tab đọc một lần).
 * Không còn dòng (đã lưu trữ, đã xoá), hoặc thêm liên kết làm thư quá maxBytes, thì để chữ thường.
 */
function linkBookingCodes_(html, maxBytes) {
  if (!/\bBK\d/.test(html)) return html;
  var url = codeLinker_(), room = maxBytes - utf8Len_(html), inLink = false;
  return html.split(/(<[^>]*>)/).map(function (part) {
    if (part.charAt(0) === '<') { if (/^<a\s/i.test(part)) inLink = true; else if (/^<\/a>/i.test(part)) inLink = false; return part; }
    return inLink ? part : part.replace(/\bBK\d{2,}\b/g, function (code) {
      var u = url(code);
      if (!u) return code;
      var link = '<a href="' + esc_(u) + '">' + code + '</a>', cost = utf8Len_(link) - code.length;
      if (cost > room) return code;
      room -= cost; return link;
    });
  }).join('');
}

/**
 * Gửi email theo mẫu. opts: { enFirst (tiếng Anh trước khi người nhận chưa chọn ngôn ngữ, cho tutor), kind, priority, beforeSend, collect }.
 * Trả false nếu mẫu bị tắt (active FALSE), không có mẫu, hoặc gửi không được.
 */
function sendTpl_(key, to, vars, opts) {
  opts = opts || {};
  var r = tplRender_(key, to, vars, opts);
  if (!r) return false;
  // opts.beforeSend({ subject, html }): gọi SAU khi thư đã dựng và TRƯỚC khi gửi; trả false thì không gửi (sendTpl_ trả false). Dùng cho nơi phải "nhận việc gửi" rồi mới gửi (Release.gs).
  // opts.collect: mảng nhận dòng MAIL_LOG thay vì ghi (nơi gọi tự ghi sau).
  if (opts.beforeSend && opts.beforeSend({ subject: r.subject, html: r.html }) === false) return false;
  return sendMail_(to, r.subject, r.html, opts.kind || key, opts.priority || 'high', opts.collect || opts.ref ? { collect: opts.collect, ref: opts.ref } : undefined);
}
/**
 * Dựng tiêu đề và HTML của một mẫu (không gửi). Trả { subject, html }, hoặc null nếu mẫu bị tắt (ghi MAIL_TEMPLATE_OFF). Ném lỗi nếu không có mẫu.
 * Tách ra từ sendTpl_ (soát X2) để nơi cần "nhận việc gửi" trước khi gửi (Release.gs) dựng thư xong rồi mới nhận, cửa sổ giữa nhận và gửi chỉ còn lời gọi Google.
 */
function tplRender_(key, to, vars, opts) {
  opts = opts || {};
  var t = emailTemplate_(key);
  if (!t) throw new Error('Không có mẫu email ' + key);
  if (!t.active) { logActivity_('SYSTEM', 'MAIL_TEMPLATE_OFF', 'MAIL', key, to); return null; }
  vars = vars || {};
  var lang = mailLang_(key, to), d = DEFAULT_EMAIL_TEMPLATES_[key];
  // Thư admin nào cũng dùng được nút mở trang quản trị.
  if (lang === 'vi') vars = Object.assign({ admin_url: portalUrl_('admin') }, vars);
  if (lang !== 'bi') {
    // Ô của thứ tiếng phải gửi bị để trống bằng dấu - thì dùng chữ gốc: thư một thứ tiếng không được rỗng.
    var cell = function (name) { var col = name + '_' + lang; return t[col] || (d ? d[TEMPLATE_COLS_.indexOf(col)] : ''); };
    return { subject: mailSubject_(renderPlain_(cell('subject'), vars, lang).trim()),
      html: linkWhenAdmin_(lang, emailWrap_(renderPlain_(cell('title'), vars, lang), renderBody_(cell('body'), vars, lang), lang)) };
  }
  // Chunk 5H: người nhận đã chọn ngôn ngữ (USERS.lang) thì thứ tiếng đó ở trên; chưa chọn thì theo nơi gọi.
  var pref = userLangByEmail_(to), enFirst = pref ? pref === 'en' : !!opts.enFirst;
  var sVi = renderPlain_(t.subject_vi, vars, 'vi').trim(), sEn = renderPlain_(t.subject_en, vars, 'en').trim();
  var subject = sVi && sEn ? (enFirst ? sEn + ' | ' + sVi : sVi + ' | ' + sEn) : (sVi || sEn);
  var html = emailWrapBi_(renderPlain_(t.title_vi, vars, 'vi'), renderBody_(t.body_vi, vars, 'vi'),
    renderPlain_(t.title_en, vars, 'en'), t.body_en ? renderBody_(t.body_en, vars, 'en') : '', enFirst);
  return { subject: mailSubject_(subject), html: html };
}

/** Dữ liệu mẫu để gửi thử (menu "Gửi thử một mẫu email cho tôi"): mọi biến có giá trị minh hoạ. */
function sampleTplVars_(key) {
  var lesson = '<ul style="padding-left:18px"><li style="margin:6px 0"><b>Thứ 4 14/10</b> · 19:00 - 19:30 · Tutor Vân · <a href="https://meet.google.com/">Google Meet</a></li></ul>';
  var url = portalUrl_('student');
  return {
    name: 'Minh Anh', package: 'Gói 1 tháng', package_en: '1-month package', transfer_code: 'TP R00012 1M', login_url: url, link_note: linkUseText_(false), link_note_en: linkUseText_(true),
    rule: 'đặt buổi cho ngày mai trước 15:00 hôm nay; huỷ cũng phải trước 15:00 hôm trước.', rule_en: 'book tomorrow\'s lessons by 15:00 today. You can cancel until 15:00 the day before.',
    note: '', count: 2, s: 's', opened_count: 2, opened_html: '<ul><li><b>Thứ 4 14/10</b> · 19:00, 19:30</li></ul>', closed_count: 1, closed_html: '<ul><li><b>Thứ 5 15/10</b> · 20:00</li></ul>', lessons_html: lesson, lesson_html: lesson, failed_html: '', cancel_rule: 'Huỷ buổi trước 15:00 hôm trước trong mục "Lịch của tôi".',
    cancel_rule_en: 'Need to cancel? You can do it under "My lessons" until 15:00 the day before.', portal_url: url, renew_url: url, meet_url: 'https://meet.google.com/', date: '14/10', slot: '19:00',
    lesson: 'Thứ 4 14/10 19:00', reason: 'bạn đã huỷ', reason_en: 'you cancelled it', rebook_html: '', new_tutor: 'Ánh', end_date: '03/11/2026', week: '19/10/2026', deadline: '22:00 Thứ 7 17/10', deadline_en: '22:00 Sat 17/10',
    kind: 'Đăng ký mới', prefix: '', email: 'minhanh@example.com', phone: '0912 345 678', price: '1.790.000đ', screenshot_url: url, sheet_link: url,
    tutor: 'Vân', booked_note: 'Slot đã có học viên: Minh Anh.', booked_note_en: 'Booked by: Minh Anh.', options: 'Duyệt, tự chọn tutor thay; Duyệt, chỉ định tutor thay; Duyệt, huỷ buổi; Từ chối',
    device: 'Chrome · Windows', via: 'link email', via_en: 'email link',
    tag: 'Cần xử lý', tag_en: 'Action needed', message: 'Ví dụ thông báo', message_en: 'Sample notification', code: 'MT0000', sender: 'admin@example.com', event: 'STUDENT_CANCELLED', time: fmtDateTime_(getNow_()),
    lesson_date: 'Thứ 2 20/10', lesson_slot: '19:00', days: 3, old_end: '20/10/2026', left: 2, total: 10, notice: 24, expired_html: lesson, zalo_url: url,
    summary_html: '<ul><li>RESULT_COMPLETED: <b>5</b></li></ul>', todo_count: 2, period: 'tối', period_en: 'evening', period_title: 'Tối', day: '14/10', headline: '2 việc đang chờ bạn', admin_url: url, hours: 24, result: 'Hoàn thành', result_en: 'Completed', pay: 'Buổi này được tính lương.', pay_en: 'This lesson is paid.', from: '8.1.4', to: '8.1.9', table_html: '', subject: 'Ví dụ lỗi', detail_html: '<pre>Ví dụ chi tiết lỗi</pre>'
  };
}
