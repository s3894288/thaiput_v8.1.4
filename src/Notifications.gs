/**
 * Notifications.gs · Thông báo cho admin theo mức độ (chunk 5B)
 *
 * Mọi sự kiện cần admin biết đều ghi 1 dòng vào tab NOTIFICATIONS (lưu lại để tra cứu, tô màu theo mức).
 * Kênh của từng sự kiện do admin chỉnh ở tab NOTIFY_RULES:
 *   EMAIL   gửi email ngay tới ADMIN_EMAIL (việc cần xử lý: huỷ, lỗi, chờ duyệt)
 *   DIGEST  không email riêng (việc bình thường: buổi hoàn thành, đổi tutor)
 *   LOG     chỉ ghi vào tab, không email riêng
 * Từ 8.1.11 email tổng hợp trưa và tối (Digest.gs) gồm MỌI kênh, nên DIGEST và LOG chỉ khác tên.
 * Email admin chỉ gửi tới ADMIN_EMAIL (một địa chỉ, hoặc nhóm admin@ trên Workspace), để không nhân hạn mức email.
 */

var DEFAULT_NOTIFY_RULES_ = {
  SYSTEM_ERROR: ['CRITICAL', 'EMAIL', 'Lỗi hệ thống (tối đa 1 email mỗi giờ cho cùng một lỗi)'],
  CALENDAR_FAILED: ['CRITICAL', 'EMAIL', 'Không tạo hoặc sửa được sự kiện Calendar, cần gửi link Meet tay'],
  // Chunk 5F: job đối soát mỗi giờ.
  DATA_INVARIANT: ['CRITICAL', 'EMAIL', 'Dữ liệu sai luật: hai học viên cùng một tutor cùng giờ, hoặc học viên quá số buổi mỗi ngày'],
  CALENDAR_LATE: ['WARNING', 'EMAIL', 'Buổi sắp diễn ra mà chưa có sự kiện Calendar (link Meet), gộp một email mỗi lần đối soát'],
  CALENDAR_BATCH_FAILED: ['CRITICAL', 'EMAIL', 'Cả lô tạo sự kiện Calendar lỗi ngay lần đầu (dịch vụ, lịch, hạn mức)'],
  // Chunk 5G
  SHEET_REMOVED: ['CRITICAL', 'EMAIL', 'Tab dữ liệu của hệ thống bị xoá hoặc đổi tên trong Sheets: hệ thống sẽ lỗi tới khi khôi phục'],
  PURGE_CHECK: ['CRITICAL', 'EMAIL', 'Lần bỏ dòng (lưu trữ, dọn) bị cắt và tab bị sửa tay sau đó: cần admin kiểm dòng trùng ở cuối tab'],
  ARCHIVE_FAILED: ['CRITICAL', 'EMAIL', 'Lưu trữ hằng tháng: đọc lại file lưu trữ thiếu dòng, đã dừng (không bỏ dòng nào khỏi DB)'],
  CALENDAR_NIGHTLY: ['INFO', 'LOG', 'Tổng kết lô Calendar đêm qua, không có vấn đề'],
  CALENDAR_NIGHTLY_PROBLEM: ['WARNING', 'EMAIL', 'Tổng kết lô Calendar đêm qua còn lỗi hoặc còn buổi sắp tới chưa có sự kiện'],
  NEW_REGISTRATION: ['WARNING', 'EMAIL', 'Có đăng ký hoặc gia hạn mới chờ duyệt'],
  TUTOR_CANCEL_REQUEST: ['WARNING', 'EMAIL', 'Tutor xin huỷ slot, cần duyệt trước giờ học'],
  STUDENT_CANCELLED: ['INFO', 'EMAIL', 'Học viên huỷ buổi'],
  ID_DUPLICATE: ['CRITICAL', 'EMAIL', 'Hai dòng trùng mã (mã bị sửa tay): hệ thống đã tách, kiểm kết quả và lương'],
  RESULT_TECH_ISSUE: ['WARNING', 'EMAIL', 'Tutor báo buổi học gặp vấn đề kỹ thuật (không trừ buổi, xem có tính lương không)'],
  RESULT_STUDENT_ABSENT: ['INFO', 'DIGEST', 'Tutor báo học viên vắng (vẫn trừ buổi)'],
  TUTOR_NO_AVAILABILITY: ['WARNING', 'EMAIL', 'Quá hạn mở lịch (TUTOR_DEADLINE_AT) mà tutor chưa mở giờ nào cho tuần sau'],
  RESULT_COMPLETED: ['INFO', 'DIGEST', 'Tutor xác nhận buổi hoàn thành'],
  AUTO_COMPLETED: ['INFO', 'DIGEST', 'Bản cũ tới 8.1.0: buổi tự chuyển Hoàn thành. Từ 8.1.1 không còn (xem RESULT_OVERDUE, RESULT_NOT_COMPLETED)'],
  REASSIGNED: ['INFO', 'DIGEST', 'Buổi được đổi sang tutor khác'],
  TUTOR_CANCEL_AUTO_REJECTED: ['INFO', 'DIGEST', 'Yêu cầu huỷ của tutor tự bị từ chối vì admin chưa duyệt kịp'],
  BOOKED: ['INFO', 'LOG', 'Học viên đặt buổi'],
  ADMIN_CANCELLED: ['INFO', 'LOG', 'Admin huỷ buổi trên giao diện admin'],
  MAIL_FAILED: ['WARNING', 'DIGEST', 'Email gửi không thành công (hết hạn mức hoặc địa chỉ hỏng)'],
  MAIL_BOUNCED: ['WARNING', 'DIGEST', 'Thư bị trả về: địa chỉ người nhận hỏng hoặc hộp thư từ chối'],   // 8.2.6 (BL51)
  // Chunk 5M: bù buổi, khoá gói
  COMP_EXTENDED: ['INFO', 'DIGEST', 'Gói học được cộng ngày bù (buổi lỗi phía trường), học viên đã nhận email'],
  COMP_ON_EXPIRED: ['WARNING', 'EMAIL', 'Buổi được bù thuộc gói đã hết hạn (quá lâu, gói sau đã chạy, hoặc chưa chốt ngày bắt đầu): hệ thống không tự cộng, admin cộng tay ở comp_days_admin'],
  COMP_RETRACT_BLOCKED: ['WARNING', 'EMAIL', 'Không rút ngày bù được vì học viên đã đặt buổi trong những ngày đó: huỷ các buổi ấy, hoặc giữ ngày bằng cách cộng vào comp_days_admin'],
  TRIAL_LEFT_UNUSED: ['WARNING', 'EMAIL', 'Gói có số buổi (Trial, 10, 20 buổi) còn lượt mà không còn ngày đặt được (không còn được cộng ngày): admin cộng tay nếu muốn'],
  COMP_QUEUE_CONFLICT: ['WARNING', 'EMAIL', 'Gói nối đuôi dời ngày nhưng có buổi không chuyển sang gói trước được (gói trước hết lượt)'],
  PACKAGE_EDIT_DENIED: ['WARNING', 'DIGEST', 'Có người sửa ô hệ thống của STUDENT_PACKAGES: đã trả lại giá trị cũ'],
  PACKAGE_HEALED: ['WARNING', 'EMAIL', 'Đối soát mỗi giờ thấy ngày gói lệch luật (dán đè, sắp xếp, sửa qua API): đã ghi lại giá trị đúng'],
  PACKAGE_ROW_MISSING: ['CRITICAL', 'EMAIL', 'Buổi học trỏ tới gói không còn trong STUDENT_PACKAGES (dòng gói bị xoá): khôi phục từ bản sao lưu đêm'],
  PACKAGE_PASTE_UNSAFE: ['CRITICAL', 'EMAIL', 'Ô hệ thống của STUDENT_PACKAGES bị dán đè mà không tự lành được (mã gói, học viên, ngày mua...): khôi phục từ bản sao lưu đêm'],
  BOOKING_OUT_OF_RANGE: ['WARNING', 'EMAIL', 'Ngày bắt đầu khoá sớm hơn làm buổi đã đặt nằm ngoài hạn gói: huỷ buổi hoặc cộng ngày ở comp_days_admin'],
  TRIAL_OVER_LIMIT: ['WARNING', 'EMAIL', 'Gói có số buổi (Trial, 10, 20 buổi) dùng quá số lượt sau khi đổi lỗi buổi kỹ thuật sang học viên: admin quyết định, hệ thống không tự huỷ'],
  // Chunk 5J (câu 29 đổi 01/11): báo đỏ trên trang quản trị, không email (đổi kênh ở tab NOTIFY_RULES nếu muốn).
  // 8.2.4: việc của tutor, có luật tự động: không hiện ở trang quản trị, không vào email tổng hợp (liveNotices_).
  RESULT_OVERDUE: ['INFO', 'LOG', 'Sau 24 giờ (RESULT_NOTICE_AFTER_HOURS) tutor chưa chọn kết quả buổi: nhắc tutor. Hết hạn chốt: buổi tính là đã học, tutor không lương'],
  RESULT_NOT_COMPLETED: ['WARNING', 'DIGEST', 'Bản cũ tới 8.1.14: buổi thành Không hoàn thành vì tutor không chọn kết quả. Từ 8.2.0 xem RESULT_AUTO_DONE'],
  // 8.2.0: kết quả buổi học. Mỗi buổi một dòng có student_id, tutor_id (mục Thông báo của học viên, tutor đọc từ đây).
  RESULT_AUTO_DONE: ['INFO', 'DIGEST', 'Hết hạn chọn kết quả: buổi tính là Hoàn thành, tutor không lương'],
  RESULT_TUTOR_ABSENT: ['INFO', 'DIGEST', 'Tutor ghi Vắng tutor / Lỗi kỹ thuật tutor'],
  STUDENT_REPORT: ['INFO', 'DIGEST', 'Học viên báo vắng, lỗi kỹ thuật phía tutor hoặc phía mình (không mở tranh chấp)'],
  STUDENT_APPEAL: ['WARNING', 'EMAIL', 'Học viên kháng cáo kết quả tutor đã ghi: admin quyết định, lương tạm giữ'],
  DISPUTE_OPENED: ['WARNING', 'EMAIL', 'Học viên và tutor ghi khác nhau: admin quyết định, lương tạm giữ'],
  DISPUTE_CLOSED: ['INFO', 'LOG', 'Admin đã quyết định buổi đang xem xét'],
  // Chunk 5N: buổi kẹt Chờ đổi tutor (PENDING_REASSIGN) quá REASSIGN_STUCK_HOURS giờ: chưa có tutor dạy, admin phải đổi tutor hoặc huỷ.
  REASSIGN_STUCK: ['CRITICAL', 'EMAIL', 'Buổi kẹt ở Chờ đổi tutor quá REASSIGN_STUCK_HOURS giờ: chọn Đổi tutor hoặc Huỷ bởi admin ở cột admin_action'],
  // Chunk 5R: một lần sau menu 1 khi phiên bản code đổi (Release.gs): tổng hợp thay đổi và những gì lượt chạy đã làm.
  // 8.1.11: việc làm thay đổi buổi, gói, tiền, tài khoản mà trước đây chỉ có ở ACTIVITY_LOG. Kênh LOG: không thêm email rời.
  TUTOR_CANCELLED: ['INFO', 'LOG', 'Buổi bị huỷ vì tutor (không có người thay, admin chọn huỷ, khoá tutor)'],
  TUTOR_CANCEL_DECIDED: ['INFO', 'LOG', 'Admin quyết định yêu cầu huỷ của tutor'],
  BOOKING_SHEET_EDIT: ['WARNING', 'DIGEST', 'Sửa tay cột ảnh hưởng lương ở BOOKINGS: kiểm lại báo cáo lương'],
  ADMIN_RESULT: ['INFO', 'LOG', 'Admin chọn kết quả buổi thay tutor'],
  TUTOR_ABSENT: ['INFO', 'LOG', 'Admin ghi Vắng tutor'],
  TECH_FAULT_SET: ['INFO', 'LOG', 'Admin chọn lỗi của buổi kỹ thuật'],
  SLOTS_ADMIN: ['INFO', 'LOG', 'Admin mở, đóng giờ dạy của tutor'],
  REG_APPROVED: ['INFO', 'LOG', 'Đăng ký được duyệt, đã ghi khoản thanh toán'],
  REG_REJECTED: ['INFO', 'LOG', 'Đăng ký bị từ chối'],
  PACKAGE_STATUS: ['INFO', 'LOG', 'Gói học kích hoạt, chốt ngày bắt đầu, nối đuôi, hết hạn, hoặc admin sửa ngày cộng'],
  COMP_RETRACTED: ['INFO', 'LOG', 'Ngày bù bị rút khỏi gói học'],
  STUDENT_SUSPENSION: ['INFO', 'LOG', 'Tạm khoá hoặc mở khoá học viên'],
  USER_ACCOUNT: ['INFO', 'LOG', 'Thêm, khoá, mở khoá tài khoản tutor hoặc admin'],
  MAINTENANCE_CHANGED: ['INFO', 'LOG', 'Bật hoặc tắt chế độ bảo trì'],
  RELEASE_NOTES: ['INFO', 'EMAIL', 'Sau menu 1 khi phiên bản code đổi: tóm tắt thay đổi của bản mới và những gì lượt chạy đã làm, một lần mỗi lần đổi phiên bản (chi tiết ở tab RELEASE_LOG)'],
  TECH_MIGRATED: ['WARNING', 'EMAIL', 'Bản 8.1.0 chuyển buổi kỹ thuật cũ "Tính lương" sang Lỗi khách quan: admin xem lại từng buổi và chọn đúng lỗi']
};

/** 8.2.0: [mức mặc định CŨ, đợt] của sự kiện không cần admin quyết. Menu 1 đổi dòng còn mức cũ, mỗi đợt một lần (MIG_NOTIFY_INFO giữ số đợt đã chạy). */
var NOTIFY_OLD_LEVELS_ = { RESULT_STUDENT_ABSENT: ['WARNING', 1], STUDENT_CANCELLED: ['WARNING', 2], TUTOR_CANCELLED: ['WARNING', 2], RESULT_OVERDUE: ['CRITICAL', 3] }, NOTIFY_INFO_STEP_ = 3;

var NOTIFY_RULES_CACHE_ = null;

/** Luật của một sự kiện: { level, channel }. Tab NOTIFY_RULES ghi đè mặc định; giá trị sai thì dùng mặc định. */
function notifyRule_(event) {
  if (!NOTIFY_RULES_CACHE_) {
    NOTIFY_RULES_CACHE_ = {};
    try { table_('NOTIFY_RULES').all().forEach(function (r) { NOTIFY_RULES_CACHE_[String(r.event).trim()] = r; }); } catch (e) { }
  }
  var d = DEFAULT_NOTIFY_RULES_[event] || ['INFO', 'LOG', ''], r = NOTIFY_RULES_CACHE_[event] || {};
  var level = String(r.level || '').trim().toUpperCase(), channel = String(r.channel || '').trim().toUpperCase();
  return { level: NOTIFY_LEVEL[level] ? level : d[0], channel: NOTIFY_CHANNEL[channel] ? channel : d[1] };
}

/** Thông báo của admin (trang quản trị, email tổng hợp). 8.2.4: buổi chờ tutor chọn kết quả không phải việc của admin nên không có ở đây. */
function liveNotices_() { return table_('NOTIFICATIONS').filter(function (n) { return n.event !== 'RESULT_OVERDUE'; }); }

/** Link mở thẳng đúng tab và đúng dòng trong file Sheets (cho email admin và cột link của NOTIFICATIONS). */
function rowLink_(tableName, row) {
  try {
    var ss = dbSpreadsheet_(), sh = ss.getSheetByName(tableName);
    return ss.getUrl() + '#gid=' + sh.getSheetId() + (row ? '&range=A' + row : '');
  } catch (e) { return ''; }
}

/** link(tab, row) cho một lượt tải nhiều dòng: mỗi tab chỉ hỏi Sheets một lần. */
function rowLinker_() {
  var bases = {};
  return function (tableName, row) {
    if (bases[tableName] === undefined) bases[tableName] = rowLink_(tableName);
    return bases[tableName] ? bases[tableName] + '&range=A' + row : '';
  };
}

var NOTICE_TEXT_MAX_ = 500;   // câu thông báo ở tab NOTIFICATIONS dài tối đa chừng này ký tự, dài hơn bị cắt

/**
 * Ghi một thông báo và gửi theo kênh. info: { actor, student_id, tutor_id, entity, entity_id, message, link }.
 * emailFn (không bắt buộc): hàm gửi email riêng cho sự kiện này (ví dụ email duyệt đăng ký có chi tiết);
 * không có thì gửi email chung. Trả dòng NOTIFICATIONS đã ghi.
 */
function notify_(event, info, emailFn) {
  info = info || {};
  var rule = notifyRule_(event), now = getNow_(), holder = { row: null };
  var write = function () {
    holder.row = table_('NOTIFICATIONS').insert({
      notif_id: nextId_('NOTIFICATIONS'), time: now, level: rule.level, event: event, channel: rule.channel,
      actor: info.actor || 'SYSTEM', student_id: info.student_id || '', tutor_id: info.tutor_id || '',
      entity: info.entity || '', entity_id: info.entity_id || '', message: noticeText_(info.message, info, NOTICE_TEXT_MAX_), message_en: noticeText_(info.message_en, info, NOTICE_TEXT_MAX_),
      link: info.link || '', read: false
    });
    return holder.row;
  };
  var markEmailed = function () {
    if (!holder.row) return;
    var t = table_('NOTIFICATIONS'), r = t.byId(holder.row.notif_id);
    if (r) t.update(r, { emailed_at: getNow_() });
  };
  var sendEmail = function () {
    var sent = false;
    try { sent = emailFn ? emailFn() !== false : mailAdminNotice_(rule.level, event, info); } catch (e) { Logger.log('notify email lỗi: ' + e.message); }
    return sent;
  };
  // Tab NOTIFICATIONS chưa có (dán code mới nhưng chưa chạy menu 1): vẫn gửi email theo kênh, không làm hỏng việc đang làm.
  var safeWrite = function () { try { write(); } catch (e) { if (String(e.message) === BUSY_MESSAGE_) throw e; Logger.log('notify_ không ghi được NOTIFICATIONS: ' + e.message); } };
  var isEmail = rule.channel === NOTIFY_CHANNEL.EMAIL;
  if (DB_LOCK_DEPTH_) {
    // Trong khoá (chunk 5F): ghi dòng ngay, email gửi sau khi nhả khoá để không giữ khoá lúc chờ Gmail.
    safeWrite();
    if (isEmail) afterLock_(function () { if (sendEmail()) deferWrite_(markEmailed); });
  } else if (deferActive_()) {
    // Sau khi đã ghi xong việc chính (pha sau khoá): gom vào lần ghi cuối, không lấy khoá riêng.
    deferWrite_(safeWrite);
    if (isEmail && sendEmail()) deferWrite_(markEmailed);
  } else {
    try { withLock_(safeWrite); } catch (e) { if (String(e.message) === BUSY_MESSAGE_) throw e; }
    if (isEmail && sendEmail() && holder.row) withLock_(markEmailed);
  }
  return holder.row;
}

/**
 * Mọi thư, dòng thông báo về một buổi học phải có mã BK (D22): thêm mã còn thiếu vào cuối câu, cắt câu cũ để mã không bị mất.
 * Mã lấy từ entity_id (entity BOOKING) hoặc info.booking_id (một mã hay mảng mã, cho sự kiện của gói, giờ rảnh, lịch).
 */
function noticeText_(text, info, max) {
  var ids = info.entity === 'BOOKING' ? noticeIds_(info.entity_id) : [].concat(info.booking_id || []);
  var full = noticeRefs_(String(text || ''), ids), out = full, tail = '';
  for (var i = 0; i < 20; i++) {   // thêm mã vào cuối làm câu ngắn lại, có thể mất thêm mã: lặp tới khi đứng yên
    out = full.substring(0, max - tail.length);
    if (out.length < full.length && /[A-Z0-9]/.test(full.charAt(out.length))) out = out.replace(/B(K\d*)?$/, '');   // không cắt giữa mã
    var missing = ids.filter(function (id) { return id && out.indexOf(id) === -1; }).slice(0, 20), next = missing.length ? ' · ' + missing.join(', ') : '';
    if (next === tail) break;
    tail = next;
  }
  return out + tail;
}

/**
 * 8.2.2 (E9): trong câu thông báo, mã BK đứng cạnh giờ học; buổi lấy từ các dòng BOOKINGS của ids. Chạy lại trên câu đã có mã thì
 * không đổi. Mã người KHÔNG thêm ở đây (F4): nơi dựng câu gọi personRef_ với đúng mã trong dữ liệu, không bao giờ dò theo tên.
 * Lỗi tra cứu không làm mất thông báo.
 */
function noticeRefs_(text, ids) {
  var out = text;
  try {
    var rx = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    if (ids.length) table_('BOOKINGS').filter(function (b) { return ids.indexOf(b.booking_id) !== -1 && b.date instanceof Date; }).forEach(function (b) {
      if (out.indexOf(b.booking_id) !== -1) return;
      var times = [fmtDayVi_(b.date), fmtDayEn_(b.date), dateKey_(b.date)].map(function (d) { return rx(d + ' ' + b.slot); });
      out = out.replace(new RegExp('(' + times.join('|') + ')(?! · BK)'), '$1 · ' + b.booking_id);
    });
  } catch (e) { Logger.log('Thêm mã vào thông báo lỗi: ' + e.message); }
  return out;
}

/** Email chung cho admin: mức, nội dung, nút mở đúng dòng trong Sheets (mẫu ADMIN_NOTICE). */
function mailAdminNotice_(level, event, info) {
  var tag = { CRITICAL: ['Khẩn', 'Urgent'], WARNING: ['Cần xử lý', 'Needs action'], INFO: ['Thông tin', 'Info'] }[level] || [level, level];
  return sendTpl_('ADMIN_NOTICE', adminEmails_().join(','), { tag: tag[0], tag_en: tag[1], message: noticeText_(info.message || event, info, 300),
    message_en: noticeText_(info.message_en || info.message || event, info, 300),
    event: event, time: fmtDateTime_(getNow_()), sheet_link: info.link || '' }, { kind: 'ADMIN_' + event });
}

/**
 * 8.1.11: thông báo cho một việc ĐÃ ghi xong. build() trả phần còn lại của info (entity, message...). Không bao giờ làm hỏng việc chính
 * (luật 39): lỗi dựng câu hay ghi dòng chỉ ghi log.
 */
function note_(event, actor, build) {
  try { notify_(event, Object.assign({ actor: actor }, build())); } catch (e) { Logger.log('note_ ' + event + ' lỗi: ' + e.message); }
}
/** Tên người làm cho câu thông báo: tên tài khoản theo email, không có thì chính chuỗi đó. */
/** Tên người làm; học viên, tutor kèm mã (F4: mã gắn theo tài khoản, không dò theo chữ). */
function actorName_(actor) {
  var u = userByEmail_(actor);
  if (u && u.name && (u.role === 'TUTOR' || u.role === 'STUDENT')) return personRef_(u.user_id, u.name);
  return (u && u.name) || actor || 'SYSTEM';
}
/** Tên theo mã người dùng, không có thì mã. */
function userName_(id) { var u = userById_(id); return (u && u.name) || id; }
/** 8.2.2 (E9): "Tên (T001)" cho mọi thư, thông báo về buổi học. Không có tên thì chỉ mã. */
function personRef_(id, name) {
  var n = name || userName_(id);
  return id && n && n !== id ? n + ' (' + id + ')' : String(n || id || '');
}

/** Thông báo gói học đổi trạng thái hoặc được chốt ngày bắt đầu. before: trạng thái trước; locked: vừa chốt ngày bắt đầu. */
function notePackage_(sp, before, locked, actor) {
  if (sp.status === before && !locked) return;
  note_('PACKAGE_STATUS', actor, function () {
    var name = personRef_(sp.student_id), span = sp.start_date instanceof Date && sp.end_date instanceof Date ? ' (' + fmtDate_(sp.start_date) + ' – ' + fmtDate_(sp.end_date) + ')' : '';
    var vi = { ACTIVE: 'đang chạy', EXPIRED: 'hết hạn', QUEUED: 'chờ nối đuôi', INACTIVE: 'chưa bắt đầu' }, st = String(sp.status);
    return { student_id: sp.student_id, entity: 'STUDENT_PACKAGE', entity_id: sp.sp_id, link: rowLink_('STUDENT_PACKAGES', sp._row),
      message: 'Gói ' + sp.sp_id + ' (' + sp.package_code + ') của ' + name + ': ' + (before !== st ? (vi[st] || st) : 'đã chốt ngày bắt đầu') + span,
      message_en: 'Package ' + sp.sp_id + ' (' + sp.package_code + ') of ' + name + ': ' + (before !== st ? st.toLowerCase() : 'start date set') + span };
  });
}
