/**
 * Digest.gs · Email tổng hợp cho admin (8.1.11; 8.1.12: D14, D15, D16)
 *
 * Hai lượt mỗi ngày: trưa (DIGEST_NOON_HOUR) và tối (DIGEST_HOUR), -1 = tắt lượt đó. Khoảng của mỗi lượt cắt ĐÚNG ở giờ cấu hình,
 * không theo lúc job chạy: trưa = sau 21:00 hôm trước đến 12:00, tối = sau 12:00 đến 21:00; sự kiện sau mốc thuộc lượt kế. Mỗi mốc
 * tối đa MỘT email, gồm:
 *   1. Việc cần xử lý (adminPendingTasks_);
 *   2. Sự kiện QUAN TRỌNG (mọi mức Khẩn, Cần xử lý và mọi loại không nằm trong DIGEST_ROUTINE_EVENTS), cảnh báo thư bị bỏ, sửa tay tiền lương.
 * Mỗi sự kiện MỘT dòng: <việc> • <thứ ngày giờ> · <tutor> · <học viên> — <mã BK có link>; không có BK thì mã khác. Việc thường không vào thư.
 * Chỉ tiếng Việt (D14), một nút mở trang quản trị.
 * Cột digest_at đánh dấu dòng đã vào email (kể cả dòng chỉ được đếm), chỉ ghi SAU khi thư gửi được: gửi hỏng thì giờ sau gửi lại.
 * Đánh dấu theo dòng nên dòng ghi muộn sau lúc gửi vẫn vào lượt kế, đổi giờ hay tắt một lượt không tạo khoảng hở hay chồng.
 * Script Property DIGEST_FLOOR (ghi một lần): không gửi sự kiện cũ hơn email tổng hợp trước hoặc 24 giờ trước lần chạy đầu.
 * Dài quá DIGEST_MAIL_BYTES_ thì rút gọn từng dòng, vẫn dài thì xếp mức nặng trước và ghi rõ "còn N sự kiện" theo loại kèm link.
 * Link lấy lại lúc gửi theo mã (BK, S, T, R, SP, AV, PM, N), không dùng số hàng cũ trong cột link.
 */

/**
 * Cỡ tối đa HTML của cả email (byte UTF-8). Gmail cắt hiển thị thư dài hơn khoảng 102 KB ("[Message clipped]"); hạn mức Apps Script cho
 * thân email là 200 KB mỗi thư (trang Quotas for Google Services). Giữ dưới mức cắt để không dòng nào bị giấu.
 */
var DIGEST_MAIL_BYTES_ = 100000;
/** D16: loại sự kiện là việc thường (mặc định của CONFIG DIGEST_ROUTINE_EVENTS). Mức Khẩn, Cần xử lý luôn là quan trọng. */
var DIGEST_ROUTINE_DEFAULT_ = ['BOOKED', 'RESULT_COMPLETED', 'AUTO_COMPLETED', 'PACKAGE_STATUS', 'CALENDAR_NIGHTLY', 'RELEASE_NOTES'];
/** D16: mọi loại còn lại của DEFAULT_NOTIFY_RULES_ (test đỏ khi thêm loại mới mà chưa xếp vào một trong hai). Loại lạ: quan trọng. */
var DIGEST_IMPORTANT_EVENTS_ = ['SYSTEM_ERROR', 'CALENDAR_FAILED', 'DATA_INVARIANT', 'CALENDAR_LATE', 'CALENDAR_BATCH_FAILED', 'SHEET_REMOVED', 'PURGE_CHECK',
  'ARCHIVE_FAILED', 'CALENDAR_NIGHTLY_PROBLEM', 'NEW_REGISTRATION', 'TUTOR_CANCEL_REQUEST', 'STUDENT_CANCELLED', 'RESULT_TECH_ISSUE', 'RESULT_STUDENT_ABSENT',
  'TUTOR_NO_AVAILABILITY', 'REASSIGNED', 'TUTOR_CANCEL_AUTO_REJECTED', 'ADMIN_CANCELLED', 'MAIL_FAILED', 'MAIL_BOUNCED', 'COMP_EXTENDED', 'COMP_ON_EXPIRED',
  'COMP_RETRACT_BLOCKED', 'TRIAL_LEFT_UNUSED', 'COMP_QUEUE_CONFLICT', 'PACKAGE_EDIT_DENIED', 'PACKAGE_HEALED', 'PACKAGE_ROW_MISSING', 'PACKAGE_PASTE_UNSAFE',
  'BOOKING_OUT_OF_RANGE', 'BOOKING_SHEET_EDIT', 'TRIAL_OVER_LIMIT', 'RESULT_OVERDUE', 'RESULT_NOT_COMPLETED', 'REASSIGN_STUCK', 'TUTOR_CANCELLED', 'TUTOR_CANCEL_DECIDED',
  'ADMIN_RESULT', 'TUTOR_ABSENT', 'TECH_FAULT_SET', 'SLOTS_ADMIN', 'REG_APPROVED', 'REG_REJECTED', 'COMP_RETRACTED', 'STUDENT_SUSPENSION', 'USER_ACCOUNT',
  'MAINTENANCE_CHANGED', 'TECH_MIGRATED', 'ID_DUPLICATE',
  'RESULT_AUTO_DONE', 'RESULT_TUTOR_ABSENT', 'STUDENT_REPORT', 'STUDENT_APPEAL', 'DISPUTE_OPENED', 'DISPUTE_CLOSED'];
/** D16: sửa tay những cột này (hoặc bất kỳ ô nào của PAYMENTS, khoá CONFIG về tiền) là quan trọng. */
var DIGEST_MONEY_COLS_ = ['status', 'tech_fault', 'payroll_override', 'tutor_id', 'date', 'slot', 'result_at', 'result_by', 'tech_decided_at', 'dispute', 'rate_vnd', 'price_vnd',
  'amount_vnd', 'comp_days', 'comp_days_admin', 'comp_gap', 'end_date', 'sessions_total', 'days', 'sessions', 'sp_id', 'student_id', 'package_code', 'type'];
/** Khoá CONFIG đổi lương, ngày bù, hạn gói, tiền hay người được sửa các thứ đó. */
var DIGEST_MONEY_CONFIG_ = ['PAYROLL_STATUSES', 'RESULT_NOTICE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_NOTICE_HOURS', 'TECH_DECIDE_HOURS', 'TECH_TASK_DAYS',
  'TUTOR_CANCEL_DECIDE_BEFORE_HOURS', 'CANCEL_CUTOFF_HOUR', 'COMP_DAYS_PER_SESSION', 'COMP_DAYS_COUNTED', 'COMP_DAYS_TRIAL', 'COMP_TRIAL_MAX_DAYS', 'COMP_REOPEN_DAYS',
  'INACTIVE_AUTO_ACTIVATE_DAYS', 'PKG_EDITORS', 'PRICE_MIN_VND', 'BANK_NAME', 'BANK_ACCOUNT', 'BANK_HOLDER', 'BANK_QR_IMAGE', 'ADMIN_EMAIL'];
/** Ô của STUDENT_PACKAGES chỉ là dấu đã gửi thư nhắc; mọi ô khác của tab này đổi gói học. */
var DIGEST_PKG_MARKS_ = ['expiry_notice_at', 'low_notice_at'];
/** Thông báo Khẩn, Cần xử lý chưa đọc cũ hơn số ngày này chỉ đếm theo loại, kèm link (D9). */
var DIGEST_UNREAD_DETAIL_DAYS_ = 7;

var DIGEST_SLOTS_ = {
  AM: { done: 'DIGESTNOON', vi: 'trưa', title: 'Trưa' },
  PM: { done: 'DIGEST', vi: 'tối', title: 'Tối' }   // khoá DONE_DIGEST_<ngày> giữ như bản cũ: nâng cấp sau 21:00 không gửi lại trong ngày
};

/** Nhóm sự kiện trong email: [tiêu đề, mã sự kiện]. Mã không có trong danh sách vào nhóm "Khác". */
var DIGEST_GROUPS_ = [
  ['Lỗi hệ thống và dữ liệu', ['ID_DUPLICATE', 'SYSTEM_ERROR', 'CALENDAR_FAILED', 'DATA_INVARIANT', 'CALENDAR_LATE', 'CALENDAR_BATCH_FAILED', 'CALENDAR_NIGHTLY', 'CALENDAR_NIGHTLY_PROBLEM',
    'SHEET_REMOVED', 'PURGE_CHECK', 'ARCHIVE_FAILED', 'MAIL_FAILED', 'MAIL_BOUNCED', 'PACKAGE_PASTE_UNSAFE', 'PACKAGE_ROW_MISSING', 'PACKAGE_EDIT_DENIED', 'PACKAGE_HEALED', 'TECH_MIGRATED', 'RELEASE_NOTES', 'MAINTENANCE_CHANGED']],
  ['Buổi học: đặt, huỷ, đổi tutor', ['BOOKED', 'STUDENT_CANCELLED', 'ADMIN_CANCELLED', 'TUTOR_CANCELLED', 'REASSIGNED', 'REASSIGN_STUCK', 'BOOKING_SHEET_EDIT']],
  ['Kết quả buổi học', ['RESULT_COMPLETED', 'RESULT_STUDENT_ABSENT', 'RESULT_TECH_ISSUE', 'RESULT_OVERDUE', 'RESULT_NOT_COMPLETED', 'AUTO_COMPLETED', 'ADMIN_RESULT', 'TUTOR_ABSENT', 'TECH_FAULT_SET',
    'RESULT_AUTO_DONE', 'RESULT_TUTOR_ABSENT', 'STUDENT_REPORT', 'STUDENT_APPEAL', 'DISPUTE_OPENED', 'DISPUTE_CLOSED']],
  ['Tutor: lịch dạy và xin huỷ', ['TUTOR_CANCEL_REQUEST', 'TUTOR_CANCEL_DECIDED', 'TUTOR_CANCEL_AUTO_REJECTED', 'TUTOR_NO_AVAILABILITY', 'SLOTS_ADMIN', 'USER_ACCOUNT']],
  ['Đăng ký và thanh toán', ['NEW_REGISTRATION', 'REG_APPROVED', 'REG_REJECTED']],
  ['Gói học và bù ngày', ['PACKAGE_STATUS', 'STUDENT_SUSPENSION', 'COMP_EXTENDED', 'COMP_RETRACTED', 'COMP_ON_EXPIRED', 'COMP_RETRACT_BLOCKED', 'COMP_QUEUE_CONFLICT',
    'TRIAL_LEFT_UNUSED', 'TRIAL_OVER_LIMIT', 'BOOKING_OUT_OF_RANGE']],
  ['Khác', []]
];

/** Thông báo cùng chuyện với một việc trong danh sách việc chờ: không liệt kê lần hai ở phần "chưa đọc". */
var DIGEST_TASK_EVENTS_ = { NEW_REGISTRATION: true, TUTOR_CANCEL_REQUEST: true, RESULT_OVERDUE: true, RESULT_TECH_ISSUE: true, REASSIGN_STUCK: true, RESULT_NOT_COMPLETED: true, DISPUTE_OPENED: true, STUDENT_APPEAL: true };

/** Tab để xử lý từng loại việc (link khi danh sách việc phải rút gọn). */
var DIGEST_TASK_TABS_ = { STUCK: 'BOOKINGS', TUTOR_CANCEL: 'AVAILABILITY', REGISTRATION: 'REGISTRATIONS', TECH: 'BOOKINGS', NOT_COMPLETED: 'BOOKINGS', DISPUTE: 'BOOKINGS' };

/** Loại "việc" chỉ là thông báo chưa đọc: một mình không đủ để gửi email (D9). Mọi loại khác là việc chờ thật. */
var DIGEST_UNREAD_KINDS_ = { CRITICAL: true, WARNING: true };

/** Loại việc chờ: tên hiện ở đầu dòng. Thứ tự là thứ tự trong email. */
var DIGEST_TASKS_ = {
  CRITICAL: 'Thông báo Khẩn chưa đọc',
  STUCK: 'Buổi kẹt ở Chờ đổi tutor (chưa có ai dạy)',
  DISPUTE: 'Buổi đang xem xét, tạm giữ lương',
  TUTOR_CANCEL: 'Tutor xin huỷ, chờ quyết định',
  REGISTRATION: 'Đăng ký chờ duyệt',
  TECH: 'Buổi kỹ thuật chưa xác định lỗi (đang tạm tính lỗi tutor: không lương)',
  NOT_COMPLETED: 'Buổi Không hoàn thành chưa xử lý (không tính lương)',
  WARNING: 'Thông báo Cần xử lý chưa đọc'
};

/** Hàm thuần: lượt tổng hợp đến hạn lúc giờ hour. noon, evening < 0 = tắt. Trả { key: 'AM'|'PM', last, hour: giờ mốc, prevHour, prevDay (0 hoặc -1) } hoặc null. */
function digestSlot_(hour, noon, evening) {
  var on = [];
  if (noon >= 0) on.push({ key: 'AM', hour: noon });
  if (evening >= 0) on.push({ key: 'PM', hour: evening });
  on.sort(function (a, b) { return a.hour - b.hour || (a.key === 'AM' ? -1 : 1); });
  var due = on.filter(function (x) { return hour >= x.hour; });
  if (!due.length) return null;
  var s = due[due.length - 1], before = due.filter(function (x) { return x.hour < s.hour; }).pop();
  return { key: s.key, last: s === on[on.length - 1], hour: s.hour, prevHour: (before || on[on.length - 1]).hour, prevDay: before ? 0 : -1 };
}

/** Loại đang xếp là việc thường: CONFIG DIGEST_ROUTINE_EVENTS ({ MÃ: true }). */
function digestRoutine_() {
  var out = {};
  cfgList_('DIGEST_ROUTINE_EVENTS').forEach(function (e) { out[e.toUpperCase()] = true; });
  return out;
}
/** D16: sự kiện quan trọng (được liệt kê và đủ để gửi email). */
function digestImportant_(n, routine) { return n.level === NOTIFY_LEVEL.CRITICAL || n.level === NOTIFY_LEVEL.WARNING || !routine[n.event]; }
/** Menu 2: tên trong DIGEST_ROUTINE_EVENTS không có tác dụng (gõ sai, hoặc loại mức Khẩn, Cần xử lý luôn được liệt kê). Dấu - = không có việc thường nào. */
function digestRoutineIssues_() {
  var bad = [], loud = [];
  Object.keys(digestRoutine_()).forEach(function (e) {
    var d = DEFAULT_NOTIFY_RULES_[e];
    if (e === '-') return;
    if (!d) bad.push(e); else if (notifyRule_(e).level !== NOTIFY_LEVEL.INFO) loud.push(e);
  });
  return { unknown: bad, important: loud };
}

/** Cột bị chạm của một dòng SHEET_EDIT (tên trong ngoặc; dán nhiều ô không ghi tên thì suy theo chữ cột). */
function sheetEditCols_(tab, detail) {
  var m = String(detail || '').match(/^([A-Z]+)\d+(?::([A-Z]+)\d+)?(?: ×\d+)?(?: \(([^)]*)\))?/);
  if (!m) return [];
  return m[3] !== undefined ? m[3].split(',') : ((SCHEMA[tab] || {}).cols || []).slice(colNumber_(m[1]) - 1, colNumber_(m[2] || m[1]));
}
/** D16: ô sửa tay này ảnh hưởng tiền, lương không. */
function digestMoneyEdit_(l) {
  if (l.entity === 'PAYMENTS') return true;
  if (l.entity === 'CONFIG') return !l.entity_id || DIGEST_MONEY_CONFIG_.indexOf(String(l.entity_id)) !== -1;
  return sheetEditCols_(l.entity, l.detail).some(function (c) { return l.entity === 'STUDENT_PACKAGES' ? DIGEST_PKG_MARKS_.indexOf(c) === -1 : DIGEST_MONEY_COLS_.indexOf(c) !== -1; });
}

/** Mốc cũ nhất được đưa vào email: ghi một lần ở lượt đầu (email tổng hợp trước hoặc 24 giờ gần nhất, lấy mốc mới hơn). */
function digestFloor_(now) {
  var p = props_(), v = Number(p.getProperty('DIGEST_FLOOR'));
  if (v && v <= now.getTime()) return v;
  v = now.getTime() - 86400000;
  table_('NOTIFICATIONS').all().forEach(function (n) { if (n.digest_at) { var t = new Date(n.digest_at).getTime(); if (t > v && t <= now.getTime()) v = t; } });
  p.setProperty('DIGEST_FLOOR', String(v));
  return v;
}

/*
 * Mỗi hành động ghi ở ACTIVITY_LOG thuộc đúng MỘT trong ba nhóm dưới đây (test I312 quét src/: hành động mới chưa khai báo là đỏ):
 *   NOTIFIED: có thông báo ở NOTIFICATIONS, email liệt kê từ đó; COUNTED: không có thông báo, email gộp một dòng từ nhật ký;
 *   SKIPPED: cố ý không đưa vào email, kèm lý do (liệt kê lại ở HUONG_DAN_VAN_HANH.md Phần O).
 */
var DIGEST_LOG_NOTIFIED_ = ['ADMIN_ADDED', 'ADMIN_RESULT', 'DISPUTE_CLOSED', 'DISPUTE_OPENED', 'RESULT_AUTO_DONE', 'STUDENT_APPEAL', 'STUDENT_REPORT', 'AVAIL_ADMIN_CLOSE', 'AVAIL_ADMIN_OPEN', 'AVAIL_CANCEL_APPROVED', 'AVAIL_CANCEL_REJECTED', 'AVAIL_CANCEL_REQUEST', 'BOOKED',
  'BOOKING_OUT_OF_RANGE', 'CANCELLED', 'COMP_EXTENDED', 'COMP_ON_EXPIRED', 'COMP_RETRACTED', 'COMP_RETRACT_BLOCKED', 'COMP_TO_NEXT', 'MAIL_FAILED', 'MAINTENANCE_CLOSED', 'MAINTENANCE_OFF',
  'MAINTENANCE_READONLY', 'PACKAGE_ACTIVE', 'PACKAGE_ADMIN_EDIT', 'PACKAGE_EDIT_DENIED', 'PACKAGE_EXPIRED', 'PACKAGE_INACTIVE', 'PACKAGE_QUEUED', 'PACKAGE_START_LOCKED', 'REASSIGNED',
  'REASSIGN_STUCK', 'REG_APPROVED', 'REG_CREATED', 'REG_REJECTED', 'RELEASE', 'RESULT_OVERDUE', 'SESSION_RESULT', 'STUDENT_SUSPENDED', 'STUDENT_UNSUSPENDED',
  'ID_COPY_REVIVED', 'ID_REPAIRED', 'TUTOR_ABSENT', 'TUTOR_ADDED', 'TUTOR_DISABLED', 'TUTOR_ENABLED', 'USER_CREATED'];

/** 8.2.0: hai hành động duy nhất email đọc thẳng từ nhật ký (digestActivity_), kèm phần được đưa vào. Mọi hành động khác ở SKIPPED. */
var DIGEST_LOG_COUNTED_ = {
  MAIL_SKIPPED_LOW_QUOTA: 'thư bị bỏ vì gần hết hạn mức gửi', SHEET_EDIT: 'ô sửa tay ảnh hưởng tiền, lương'
};

var DIGEST_LOG_SKIPPED_ = {
  PACKAGE_ADDED: 'thêm gói bán', ID_EDIT_REVERTED: 'trả lại mã dòng bị sửa tay (toast đã báo)', ID_RESTORED: 'trả lại mã bị sửa lúc trigger không chạy', TECH_EXPIRED: 'buổi kỹ thuật cũ quá hạn tự ghi Vắng tutor', OLD_NOT_COMPLETED: 'buổi Không hoàn thành cũ quá hạn thành Hoàn thành không lương', PACKAGE_REMOVED: 'bỏ gói bán', MARKETING_SENT: 'gửi email marketing', ADMIN_MARK_DONE: 'admin đánh dấu giữ nguyên',
  DATA_RESET: 'xoá dữ liệu test (menu đã báo kết quả)', DATA_RESET_STARTED: 'bắt đầu xoá dữ liệu test', USERS_DELETED: 'admin xoá users (menu đã báo kết quả)',
  MONTH_EXPORTED: 'xuất dữ liệu tháng', AVAIL_OPEN: 'tutor mở giờ', AVAIL_CLOSE: 'tutor đóng giờ', SHEET_CHANGE: 'đổi cấu trúc tab (tab hệ thống bị xoá thì có thông báo riêng)',
  ARCHIVED: 'lưu trữ', ARCHIVE_FILE_CREATED: 'tạo file lưu trữ', ARCHIVE_FOLDER_CREATED: 'tạo thư mục lưu trữ', ARCHIVE_RECOVER: 'làm nốt lô lưu trữ dở',
  BANK_QR_REFRESH: 'làm mới ảnh QR', BOOKING_MOVED_PKG: 'chuyển buổi sang gói khác sau một việc đã liệt kê', CALENDAR_ADMIN_GUEST_FAILED: 'lỗi thêm khách Meet',
  CALENDAR_CREATE_FAILED: 'lỗi lịch (có thông báo riêng)', CALENDAR_PATCH_FAILED: 'lỗi lịch (hàng đợi làm lại)', CALENDAR_REMOVE_FAILED: 'lỗi lịch (hàng đợi làm lại)',
  COMP_NO_DAYS: 'buổi bù không cộng thêm ngày', CONTENT_REFRESHED: 'làm mới chữ web', ENV_PRODUCTION: 'chuyển môi trường', EVENTS_DETACHED: 'gỡ sự kiện lịch khi chuyển hệ thống',
  EVENTS_RECREATED: 'tạo lại sự kiện lịch', FORBIDDEN_CANCEL_ATTEMPT: 'bị từ chối huỷ buổi của người khác', FORBIDDEN_RESULT_ATTEMPT: 'bị từ chối ghi buổi của người khác',
  FORBIDDEN_ROLE: 'bị từ chối vì sai vai trò', GOOGLE_LOGIN_DENIED: 'đăng nhập Google bị từ chối', GOOGLE_LOGIN_SECRET_CREATED: 'tạo khoá đăng nhập Google',
  LOADTEST_OFF: 'thử tải', LOADTEST_ON: 'thử tải', LOADTEST_SEED: 'thử tải', MAIL_FALLBACK: 'gửi lại bằng đường Google (có thông báo lỗi riêng)', MAIL_TEMPLATE_OFF: 'mẫu email đang tắt',
  PACKAGE_MIGRATED: 'chuyển dữ liệu gói', PROFILE_UPDATED: 'người dùng đổi hồ sơ', PURGE_RECOVERED: 'làm nốt lần bỏ dòng dở', RELEASE_BACKUP: 'sao lưu trước nâng cấp',
  SETUP_RUN: 'chạy menu 1', SIM_NOW: 'giờ giả lập (STAGING)', SYSTEM_IMPORTED: 'chép sang hệ thống mới', SYSTEM_MOVE_PREPARED: 'chuẩn bị chuyển hệ thống',
  TEMPLATE_DEDUPE: 'gộp key trùng', TRIGGERS_CREATED: 'tạo trigger', TRIGGERS_STOPPED: 'tắt trigger', TUTOR_DEADLINE_MOVED: 'đổi hạn chốt lịch tutor',
  LOGIN: 'đăng nhập', LOGOUT: 'thoát', LOGOUT_ALL: 'thoát mọi thiết bị', LOGIN_LINK_SENT: 'xin link đăng nhập', LOGIN_LINK_RESENT: 'gửi lại link đăng nhập',
  SESSIONS_REVOKED_DISABLED: 'thoát phiên của tài khoản đã khoá (việc khoá đã có ở trên)', NOTIF_READ: 'đánh dấu đã đọc thông báo', REPORT_REFRESHED: 'tạo lại tab báo cáo (chỉ đọc dữ liệu)',
  COMP_DRY_RUN: 'xem thử ngày bù (chỉ đọc)', MAIL_PREVIEW: 'xem thử một mẫu thư', MAIL_TEST: 'thư kiểm tra của admin', MARKETING_TEST: 'thư marketing gửi thử cho admin',
  CALENDAR_QUEUE: 'tổng kết mỗi lượt đồng bộ lịch (lỗi có dòng riêng)', JOB_SLOW: 'đo tốc độ job', SPEED_TEST: 'đo tốc độ', BACKUP_DONE: 'sao lưu đêm bình thường (hỏng thì có thông báo lỗi)',
  PACKAGE_RECOMPUTED: 'tính lại gói sau một việc đã liệt kê', TEMPLATE_DEDUPE_TEXT: 'bản lưu chữ bị ghi đè khi gộp key trùng hay thay chữ bắt buộc (đã có dòng riêng hoặc trong tóm tắt cập nhật)'
};

// ── Link theo mã ──

var DIGEST_CODE_TABS_ = { BK: 'BOOKINGS', SP: 'STUDENT_PACKAGES', AV: 'AVAILABILITY', PM: 'PAYMENTS', R: 'REGISTRATIONS', S: 'USERS', T: 'USERS', A: 'USERS', N: 'NOTIFICATIONS' };

/** Trả hàm url(mã): link tới đúng dòng hiện tại; '' nếu dòng không còn (đã lưu trữ, đã xoá). Mỗi tab đọc một lần. */
function codeLinker_() {
  var tabs = {}, link = rowLinker_();
  return function (code) {
    var m = String(code).match(/^(BK|SP|AV|PM|R|S|T|A|N)\d+$/);
    if (!m) return '';
    var name = DIGEST_CODE_TABS_[m[1]], rows = tabs[name];
    if (!rows) {
      rows = tabs[name] = {};
      try { var t = table_(name), key = t.schema.id; t.all().forEach(function (r) { rows[r[key]] = r._row; }); } catch (e) { Logger.log('codeLinker_ ' + name + ': ' + e.message); }
    }
    return rows[code] ? link(name, rows[code]) : '';
  };
}

/** Mọi mã được nhắc trong các chuỗi, không trùng, theo thứ tự gặp. */
function codesIn_() {
  var out = [], seen = {};
  Array.prototype.forEach.call(arguments, function (s) {
    (String(s || '').match(/\b(BK|SP|AV|PM|R|S|T|A)\d{2,}\b/g) || []).forEach(function (c) { if (!seen[c]) { seen[c] = true; out.push(c); } });
  });
  return out;
}

function digestLinks_(codes, url) {
  return codes.map(function (c) { var u = url(c); return u ? '<a href="' + esc_(u) + '">' + c + '</a>' : c + ' (không còn trong bảng)'; }).join(' · ');
}

// ── Việc đang chờ admin ──

/**
 * Việc đang chờ admin lúc now (dùng cho email tổng hợp; trang quản trị có thể dùng lại).
 * Trả [{ kind (khoá của DIGEST_TASKS_), codes, vi, notif (mã thông báo, chỉ với loại chưa đọc), event, time }].
 */
function adminPendingTasks_(now) {
  var out = [], covered = {}, names = {};
  table_('USERS').all().forEach(function (u) { names[u.user_id] = u.name; });
  var who = function (id) { return personRef_(id, names[id]); };
  // ref: dữ liệu có cấu trúc của việc đó (trang Tổng quan quản trị dùng, AdminWeb.gs). late: đã quá hạn (email dùng).
  var add = function (kind, codes, vi, ref) { codes.forEach(function (c) { if (/^(BK|R|AV)/.test(c)) covered[c] = true; }); out.push({ kind: kind, codes: codes, vi: vi, ref: ref }); };

  table_('REGISTRATIONS').all().forEach(function (r) {
    if (r.processed_at || !r.reg_id) return;
    add('REGISTRATION', [r.reg_id], r.name + ' · gói ' + r.package_code + (r.created_at ? ' · từ ' + fmtDateTime_(new Date(r.created_at)) : ''), { tab: 'REGISTRATIONS', row: r });
  });
  table_('AVAILABILITY').all().forEach(function (a) {
    if (a.status !== AVAIL_STATUS.CANCEL_PENDING || !(a.date instanceof Date)) return;
    var b = bookingAtSlot_(a.tutor_id, a.date, a.slot);
    add('TUTOR_CANCEL', [a.avail_id, a.tutor_id].concat(b ? [b.booking_id, b.student_id] : []), who(a.tutor_id) + ' · ' + fmtDayVi_(a.date) + ' ' + a.slot + (b ? ' · học viên ' + who(b.student_id) : ' · chưa có học viên'), { tab: 'AVAILABILITY', row: a, booking: b });
  });
  var oldest = addDays_(toMidnight_(now), -ADMIN_NOT_COMPLETED_DAYS_);
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date)) return;
    var st = b.status, kind = '';
    if (b.dispute === DISPUTE.OPEN) kind = 'DISPUTE';
    else if (st === BOOKING_STATUS.PENDING_REASSIGN) kind = 'STUCK';
    else if (techTaskOpen_(b, now)) kind = 'TECH';
    else if (st === BOOKING_STATUS.NOT_COMPLETED && b.date >= oldest && !adminHandled_(b)) kind = 'NOT_COMPLETED';
    // 8.2.0: buổi chờ tutor chọn kết quả không phải việc của admin; chỉ ghi nhận mã để thông báo quá hạn của buổi đó không bị đếm thành việc.
    else if (st === BOOKING_STATUS.CONFIRMED && slotEnd_(b.date, b.slot) <= now) covered[b.booking_id] = true;
    if (kind) add(kind, [b.booking_id, b.tutor_id, b.student_id], fmtDayVi_(b.date) + ' ' + b.slot + ' · ' + who(b.tutor_id) + ' · ' + who(b.student_id), { tab: 'BOOKINGS', row: b });
  });
  liveNotices_().forEach(function (n) {
    if (isRead_(n) || (n.level !== NOTIFY_LEVEL.CRITICAL && n.level !== NOTIFY_LEVEL.WARNING)) return;
    var ids = codesIn_(n.entity_id);
    if (DIGEST_TASK_EVENTS_[n.event] && ids.length && ids.every(function (c) { return covered[c]; })) return;
    out.push({ kind: n.level, codes: codesIn_(n.entity_id, n.student_id, n.tutor_id, n.message), vi: String(n.message || n.event), notif: n.notif_id, event: n.event, time: new Date(n.time), row: n });
  });
  var order = Object.keys(DIGEST_TASKS_);
  return out.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return order.indexOf(a[0].kind) - order.indexOf(b[0].kind) || a[1] - b[1]; }).map(function (p) { return p[0]; });
}

/** Việc admin phải làm (bỏ thông báo chưa đọc): đúng con số "Việc đang chờ" của trang quản trị, và của tiêu đề email. */
function digestTodo_(tasks) { return tasks.filter(function (x) { return !x.notif; }); }

// ── Dựng email ──

/** Chấm màu theo mức, đứng đầu dòng. */
var DIGEST_DOTS_ = { CRITICAL: '#A81F17', WARNING: '#E58A00', INFO: '#BDB6A6' };
/** Câu thông báo làm tên việc (khi không có buổi học) dài tối đa chừng này. */
var DIGEST_WHAT_MAX_ = 110;

function digestShortTime_(d) { return isNaN(d.getTime()) ? '' : fmtDateTime_(d).replace(/\/\d{4} /, ' '); }

/** Trả { name(mã người), booking(mã BK) }; mỗi tab đọc một lần. */
function digestLookup_() {
  var names = {}, books = {};
  table_('USERS').all().forEach(function (u) { names[u.user_id] = u.name; });
  table_('BOOKINGS').all().forEach(function (b) { books[b.booking_id] = b; });
  return { name: function (id) { return names[id] || id; }, booking: function (id) { return books[id]; } };
}

/** Một dòng của thư. links: HTML đã dựng. notif: mã thông báo, ghi ẩn ở data-n để tra thư đã gồm dòng nào (dòng có mã buổi không hiện mã này). */
function digestLine_(level, what, parts, links, notif) {
  return '<div' + (notif ? ' data-n="' + esc_(notif) + '"' : '') + ' style="margin:0 0 7px"><span style="color:' + (DIGEST_DOTS_[level] || DIGEST_DOTS_.INFO) + '">●</span> ' +
    esc_(what) + (parts.length ? ' • ' + esc_(parts.join(' · ')) : '') + (links ? ' — ' + links : '') + '</div>';
}

/** Sự kiện → mỗi buổi học một dòng; không gắn buổi nào thì một dòng với câu thông báo và một mã. */
/** repeat: thông báo đã vào email trước, nhắc lại vì chưa đọc: không lặp mã thông báo, chỉ link. */
function digestEventHtml_(n, url, look, repeat) {
  var books = codesIn_(n.entity_id).filter(function (c) { return /^BK/.test(c); });
  if (!books.length) books = codesIn_(n.message).filter(function (c) { return /^BK/.test(c); });
  var label = contentText_('ad.ev.' + n.event, null, 'vi'), at = digestShortTime_(new Date(n.time));
  if (books.length) return books.map(function (code) {
    var b = look.booking(code);
    var parts = b && b.date instanceof Date ? [fmtDayVi_(b.date) + ' ' + b.slot, personRef_(b.tutor_id, look.name(b.tutor_id)), personRef_(b.student_id, look.name(b.student_id))] : [at];
    return digestLine_(n.level, label, parts, digestLinks_([code], url), repeat ? '' : n.notif_id);
  }).join('');
  var codes = codesIn_(n.entity_id, n.student_id, n.tutor_id, n.message);
  var what = String(n.message || label).replace(/\s+/g, ' ');
  if (what.length > DIGEST_WHAT_MAX_) what = what.substring(0, DIGEST_WHAT_MAX_).replace(/\s+\S*$/, '') + '…';
  var self = codes.length ? '' : url(n.notif_id);
  var links = codes.length ? digestLinks_(codes.slice(0, 1), url) + (codes.length > 1 ? ' (+' + (codes.length - 1) + ')' : '')
    : self ? '<a href="' + esc_(self) + '">' + (repeat ? 'Mở thông báo' : esc_(n.notif_id)) + '</a>' : repeat ? '' : esc_(n.notif_id);
  return digestLine_(n.level, what, [at], links, repeat ? '' : n.notif_id);
}

/** Một việc chờ (không phải thông báo): một dòng, mã buổi nếu có, không thì mã đầu tiên. */
function digestTaskLine_(x, url) {
  var code = x.codes.filter(function (c) { return /^BK/.test(c); })[0] || x.codes[0];
  return digestLine_(x.kind === 'STUCK' ? 'CRITICAL' : 'WARNING', DIGEST_TASKS_[x.kind], [x.vi], code ? digestLinks_([code], url) : '');
}

/**
 * Khối "Việc cần xử lý" (mọi việc đều có mặt). mode 0: mỗi việc một dòng; 1: thông báo chưa đọc gộp theo loại, chỉ mã; 2: mọi loại chỉ mã.
 * inMail: mã thông báo thuộc kỳ này (luôn đủ dòng). cap: trần byte cho danh sách mã (mode 2), dư thì ghi rõ còn bao nhiêu việc.
 */
function digestTasksHtml_(tasks, url, now, inMail, mode, cap, look) {
  var real = digestTodo_(tasks).length, notes = tasks.length - real;
  var head = function (title) { return '<h3 style="margin:8px 0 8px;font-size:16px">' + title + '</h3>'; };
  var out = real ? head('Việc cần xử lý (' + real + ')') : '<p><b>Việc cần xử lý: không có.</b></p>';
  if (!tasks.length) return out;
  look = look || digestLookup_();
  var left = cap || 1e9, noteHead = false;
  var titleNotes = function () { if (noteHead) return ''; noteHead = true; return head('Thông báo chưa đọc (' + notes + ')'); };
  var cut = now.getTime() - DIGEST_UNREAD_DETAIL_DAYS_ * 86400000, old = {}, oldCount = 0;
  var kinds = {};
  tasks.forEach(function (x) {
    if (DIGEST_UNREAD_KINDS_[x.kind] && !inMail[x.notif] && x.time.getTime() < cut) { (old[x.kind] = old[x.kind] || {})[x.event] = (old[x.kind][x.event] || 0) + 1; oldCount++; return; }
    (kinds[x.kind] = kinds[x.kind] || []).push(x);
  });
  var unread = function (k) { return DIGEST_UNREAD_KINDS_[k] ? 1 : 0; };
  Object.keys(DIGEST_TASKS_).filter(function (k) { return kinds[k]; }).sort(function (a, b) { return unread(a) - unread(b); }).forEach(function (k) {
    var list = kinds[k];
    if (DIGEST_UNREAD_KINDS_[k]) out += titleNotes();
    if (mode === 2 || (mode === 1 && DIGEST_UNREAD_KINDS_[k])) {
      var codes = [];
      for (var i = 0; i < list.length; i++) {
        var c = DIGEST_UNREAD_KINDS_[k] ? (list[i].codes[0] || list[i].notif) : list[i].codes[0];
        if (left < c.length + 3) break;
        left -= c.length + 3; codes.push(c);
      }
      out += '<div style="margin:0 0 7px">• ' + esc_(DIGEST_TASKS_[k]) + ': ' + list.length + ' việc: ' + esc_(codes.join(' · ')) + (codes.length < list.length ? ' · còn ' + (list.length - codes.length) + ' việc chưa liệt kê mã' : '') + '</div>';
      return;
    }
    list.forEach(function (x) { out += x.row ? digestEventHtml_(x.row, url, look, !inMail[x.notif]) : digestTaskLine_(x, url); });
  });
  if (oldCount) out += titleNotes() + '<p style="margin:8px 0">Thêm ' + oldCount + ' thông báo chưa đọc cũ hơn ' + DIGEST_UNREAD_DETAIL_DAYS_ + ' ngày: ' +
    esc_([['CRITICAL', 'Khẩn'], ['WARNING', 'Cần xử lý']].filter(function (k) { return old[k[0]]; }).map(function (k) {
      return k[1] + ' (' + digestEventCounts_(old[k[0]]) + ')';
    }).join('; ')) +
    '. <a href="' + esc_(rowLink_('NOTIFICATIONS')) + '">Mở tab NOTIFICATIONS</a></p>';
  return out;
}
/** "Tên sự kiện ×n, ..." từ { MÃ: n }. */
function digestEventCounts_(count) { return Object.keys(count).map(function (e) { return contentText_('ad.ev.' + e, null, 'vi') + ' ×' + count[e]; }).join(', '); }

/** Một dòng số liệu: buổi học hôm nay. */
function digestStatsHtml_(now) {
  var today = dateKey_(now), lessons = 0, done = 0;
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date) || dateKey_(b.date) !== today || /^CANCELLED/.test(b.status)) return;
    lessons++; if (b.status !== BOOKING_STATUS.CONFIRMED && b.status !== BOOKING_STATUS.PENDING_REASSIGN) done++;
  });
  return '<p style="margin:12px 0;color:#625B4F">Số liệu: hôm nay ' + lessons + ' buổi học, ' + done + ' buổi đã có kết quả.</p>';
}

/**
 * D10: mốc trên của phần gộp từ ACTIVITY_LOG. Lùi 1 phút (sửa ô đang chờ khoá để ghi) và không vượt dòng còn nằm trong hàng chờ
 * nhật ký (ghi ở lượt sau, mang giờ cũ): không sót dòng nào. drained: khoá hàng chờ đã đưa vào lượt ghi này (còn trong Script Properties
 * tới khi ra khỏi khoá, nhưng dòng đã đọc được).
 */
function digestLogCutoff_(now, drained) {
  var cut = now.getTime() - 60000, done = drained || [];
  Object.keys(props_().getProperties()).forEach(function (k) { if (k.indexOf(LOG_Q_PREFIX_) === 0 && done.indexOf(k) === -1) cut = Math.min(cut, Number(k.split('_')[1]) - 1); });
  return cut;
}

function digestJson_(s) { try { var o = JSON.parse(s); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
/** "a, b, c (+2)". */
function digestList_(items, max) { return items.slice(0, max).join(', ') + (items.length > max ? ' (+' + (items.length - max) + ')' : ''); }

/**
 * Cảnh báo lấy từ ACTIVITY_LOG trong khoảng (from, to], mỗi loại một dòng: thư bị bỏ vì hạn mức (trước tiên), ô sửa tay ảnh hưởng tiền,
 * lương gộp theo tab và người sửa. Trả { lines: dòng HTML, loud: số việc đủ lý do để gửi thư }.
 */
function digestActivity_(from, to) {
  var edits = {}, dropped = [], loud = 0;
  table_('ACTIVITY_LOG').all().forEach(function (l) {
    var at = new Date(l.time).getTime();
    if (!(at > from && at <= to)) return;
    if (l.action === 'MAIL_SKIPPED_LOW_QUOTA') return dropped.push({ d: digestJson_(l.detail), at: at });
    if (l.action !== 'SHEET_EDIT' || !digestMoneyEdit_(l)) return;
    var m = String(l.detail).match(/^\S+ ×(\d+)/), cells = m ? Number(m[1]) : 1;
    var k = l.entity + '|' + l.actor, e = edits[k] || (edits[k] = { tab: l.entity, actor: l.actor, cells: 0, cols: [], keys: [], row: l._row });
    e.cells += cells; loud++;
    if (l.entity === 'CONFIG' && l.entity_id && e.keys.indexOf(String(l.entity_id)) === -1) e.keys.push(String(l.entity_id));
    sheetEditCols_(l.entity, l.detail).forEach(function (c) { if (c && e.cols.indexOf(c) === -1) e.cols.push(c); });
  });
  var lines = [], mail = digestDropped_(dropped);
  loud += mail.lost.length + mail.waiting.length;
  var dropLine = function (title, list) {
    if (!list.length) return;
    var kinds = {}, to0 = [];
    list.forEach(function (d) { kinds[d.kind] = (kinds[d.kind] || 0) + 1; if (d.to && to0.indexOf(d.to) === -1) to0.push(d.to); });
    lines.push('<b style="color:#7A4A00">' + title + ': ' + list.length + ' thư</b> · loại ' + esc_(Object.keys(kinds).map(function (k) { return k + ' ×' + kinds[k]; }).join(', ')) +
      ' · tới ' + esc_(digestList_(to0, 10)) + ' — <a href="' + esc_(rowLink_('MAIL_LOG')) + '">Mở MAIL_LOG</a>');
  };
  dropLine('Thư BỊ BỎ vì gần hết hạn mức gửi trong ngày (người nhận KHÔNG nhận được)', mail.lost);
  dropLine('Thư nhắc CHƯA gửi được vì gần hết hạn mức gửi trong ngày (hệ thống thử lại khi còn cần nhắc)', mail.waiting);
  Object.keys(edits).sort().forEach(function (k) {
    var e = edits[k];
    lines.push(esc_('Sửa tay ảnh hưởng tiền, lương · tab ' + e.tab + ' · ' + e.actor + ': ' + e.cells + ' ô' + (e.keys.length ? ' (' + digestList_(e.keys, 8) + ')' : e.cols.length ? ' (cột ' + digestList_(e.cols, 8) + ')' : '')) +
      ' — <a href="' + esc_(rowLink_('ACTIVITY_LOG', e.row)) + '">Mở ACTIVITY_LOG</a>');
  });
  return { lines: lines, loud: loud };
}

/** Dấu đã gửi theo tiền tố mã việc của thư: [tab, cột]. P, Q: thư học viên báo lỗi tutor; R, F, U: thư tutor (F: lần nhắc cuối); L, E: nhắc gói; M: nhắc buổi học. */
var DIGEST_MAIL_MARKS_ = { P: ['BOOKINGS', 'report_mail_at'], Q: ['BOOKINGS', 'report_mail2_at'], R: ['BOOKINGS', 'result_mail_at'], F: ['BOOKINGS', 'result_mail2_at'], U: ['BOOKINGS', 'unpaid_mail_at'], M: ['BOOKINGS', 'reminder_sent_at'],
  L: ['STUDENT_PACKAGES', 'low_notice_at'], E: ['STUDENT_PACKAGES', 'expiry_notice_at'] };
/**
 * Soát F5: thư bị hoãn vì hạn mức. Thư có mã việc (ref) thì lần sau được thử lại: việc đã có dấu gửi SAU lúc bị hoãn là đã tới nơi, bỏ
 * khỏi báo cáo; còn lại đếm một lần cho mỗi người nhận dù bị hoãn nhiều lượt. Thư không có mã việc (không thử lại): mỗi lần là một thư mất.
 * Nhắc buổi học (M) chỉ thử lại trong cửa sổ nhắc nên vẫn ghi là mất nếu không tới. Trả { lost, waiting }: mảng { to, kind }.
 * Dấu của lượt này chưa được đặt khi hàm chạy (hourlyJob gửi tổng hợp trước khi nhận việc gửi thư tutor).
 */
function digestDropped_(dropped) {
  var lost = [], groups = {}, marks = {};
  // Trạng thái buổi làm thư nhắc tutor hết ý nghĩa: đã có kết quả (R), hoặc không còn Không hoàn thành (U).
  var need = { P: BOOKING_STATUS.TUTOR_ABSENT, Q: BOOKING_STATUS.TUTOR_ABSENT, R: BOOKING_STATUS.CONFIRMED, F: BOOKING_STATUS.CONFIRMED, U: BOOKING_STATUS.NOT_COMPLETED };
  var sentAt = function (ref) {
    var m = String(ref).split(':'), def = DIGEST_MAIL_MARKS_[m[0]];
    if (!def) return 0;
    var tab = marks[def[0]];
    if (!tab) { var t = table_(def[0]), key = t.schema.id; tab = marks[def[0]] = {}; t.all().forEach(function (r) { tab[r[key]] = r; }); }
    if (need[m[0]] && tab[m[1]] && tab[m[1]].status !== need[m[0]]) return Infinity;
    var v = tab[m[1]] && tab[m[1]][def[1]], at = v ? new Date(v).getTime() : 0;
    return isNaN(at) ? 0 : at;
  };
  dropped.forEach(function (x) {
    var refs = x.d.ref || [];
    if (!refs.length) return lost.push(x.d);
    refs.forEach(function (ref) {
      if (sentAt(ref) > x.at) return;
      var lesson = /^M:/.test(ref);
      groups[x.d.to + '|' + (lesson ? ref : /^[PQRFU]:/.test(ref) ? 'tutor' : 'package')] = { d: x.d, lesson: lesson };
    });
  });
  var waiting = [];
  Object.keys(groups).forEach(function (k) { (groups[k].lesson ? lost : waiting).push(groups[k].d); });
  return { lost: lost, waiting: waiting };
}

/** Bảng sự kiện theo nhóm, trong nhóm theo giờ. */
function digestEventsHtml_(rows, url, look) {
  var groups = DIGEST_GROUPS_.map(function () { return []; }), other = DIGEST_GROUPS_.length - 1;
  rows.forEach(function (n) {
    var g = other;
    DIGEST_GROUPS_.forEach(function (x, i) { if (x[1].indexOf(n.event) !== -1) g = i; });
    groups[g].push(n);
  });
  return groups.map(function (list, i) {
    if (!list.length) return '';
    list.sort(function (a, b) { return (new Date(a.time) - new Date(b.time)) || (a.notif_id < b.notif_id ? -1 : 1); });
    return '<h3 style="margin:14px 0 8px;font-size:15px">' + esc_(DIGEST_GROUPS_[i][0]) + ' (' + list.length + ')</h3>' +
      list.map(function (n) { return digestEventHtml_(n, url, look); }).join('');
  }).join('');
}

var DIGEST_LEVEL_RANK_ = { CRITICAL: 0, WARNING: 1, INFO: 2 };

/**
 * Sự kiện đã có dòng ở "Việc cần xử lý" (thông báo chưa đọc, hoặc cùng chuyện với một việc chờ) thì không liệt kê lần hai.
 */
function digestUnlisted_(rows, tasks) {
  var notif = {}, covered = {};
  tasks.forEach(function (x) { if (x.notif) notif[x.notif] = true; else x.codes.forEach(function (c) { if (/^(BK|R|AV)/.test(c)) covered[c] = true; }); });
  return rows.filter(function (n) {
    if (notif[n.notif_id]) return false;
    var ids = codesIn_(n.entity_id);
    return !(DIGEST_TASK_EVENTS_[n.event] && ids.length && ids.every(function (c) { return covered[c]; }));
  });
}

/**
 * D15: dựng { summary, table } không quá limit byte. c: { window, tasks, rows (sự kiện quan trọng), other (số liệu, cảnh báo), url, now }.
 * Đủ chỗ thì mỗi sự kiện một dòng; không thì xếp mức nặng trước và cắt, phần còn lại đếm theo loại kèm link (không bỏ âm thầm).
 */
function digestCompose_(c, limit) {
  var all = {}, look = digestLookup_(), rows = digestUnlisted_(c.rows, c.tasks);
  c.rows.forEach(function (n) { all[n.notif_id] = true; });
  var full = { summary: c.window + digestTasksHtml_(c.tasks, c.url, c.now, all, 0, 0, look) + c.other, table: digestEventsHtml_(rows, c.url, look) };
  if (utf8Len_(full.summary) + utf8Len_(full.table) <= limit) return full;
  var reserve = 6000;   // chỗ cho phần "còn N sự kiện" và thẻ bảng
  var summary = '';
  // Thư dài: thông báo của kỳ này nằm ở phần sự kiện (mức nặng trước), "Việc cần xử lý" chỉ còn việc chờ và thông báo cũ.
  var tasks = c.tasks.filter(function (x) { return !(x.notif && all[x.notif]); });
  rows = digestUnlisted_(c.rows, tasks);
  for (var mode = 0; mode < 3; mode++) {
    summary = c.window + (tasks.length || !c.tasks.length ? digestTasksHtml_(tasks, c.url, c.now, {}, mode, Math.max(0, limit - reserve - utf8Len_(c.window + c.other) - 3000), look) : '') + c.other;
    // Việc cần xử lý đi trước, nhưng chừa ít nhất một phần tư thư cho sự kiện mức nặng.
    if (utf8Len_(summary) <= limit * 0.75) break;
  }
  var sorted = rows.slice().sort(function (a, b) {
    return ((DIGEST_LEVEL_RANK_[a.level] === undefined ? 2 : DIGEST_LEVEL_RANK_[a.level]) - (DIGEST_LEVEL_RANK_[b.level] === undefined ? 2 : DIGEST_LEVEL_RANK_[b.level])) || (new Date(a.time) - new Date(b.time)) || (a.notif_id < b.notif_id ? -1 : 1);
  });
  var room = limit - utf8Len_(summary) - reserve, body = '', i = 0;
  for (; i < sorted.length; i++) {
    var row = digestEventHtml_(sorted[i], c.url, look), size = utf8Len_(row);
    if (size > room) break;
    room -= size; body += row;
  }
  var rest = {};
  sorted.slice(i).forEach(function (n) { rest[n.event] = (rest[n.event] || 0) + 1; });
  var more = sorted.length - i;
  return { summary: summary, table: (body ? '<h3 style="margin:14px 0 8px;font-size:15px">Sự kiện, mức nặng trước</h3>' + body : '') +
    (more ? '<p style="margin:10px 0"><b>Còn ' + more + ' sự kiện</b> không liệt kê hết trong thư: ' + esc_(digestEventCounts_(rest)) + '. <a href="' + esc_(rowLink_('NOTIFICATIONS')) + '">Mở tab NOTIFICATIONS</a> để xem đủ.</p>' : '') };
}

/** Phần đổi theo nội dung của tiêu đề: nói con số quan trọng nhất. */
function digestHeadline_(urgent, todo, events) {
  if (urgent) return urgent + ' thông báo khẩn, xem ngay' + (todo ? ' (' + todo + ' việc đang chờ)' : '');
  if (todo) return todo + ' việc đang chờ bạn' + (events ? ', ' + events + ' tin mới' : '');
  return events + ' tin mới, không còn việc chờ';
}

/**
 * Gửi email tổng hợp nếu đến hạn. Gọi trong khoá (hourlyJob). drained: khoá hàng chờ nhật ký lượt này đã ghi. Trả số dòng thông báo đã
 * đưa vào email, hoặc null nếu không có lượt nào đến hạn.
 */
function digestInLock_(now, drained) {
  var noon = Number(cfg_('DIGEST_NOON_HOUR')), evening = Number(cfg_('DIGEST_HOUR')), props = props_();
  // Cả hai lượt tắt, hoặc mẫu bị tắt: bỏ mốc, để lúc bật lại không dồn cả kỳ đã tắt.
  if ((noon < 0 && evening < 0) || !emailTemplate_('ADMIN_DIGEST').active) { props.deleteProperty('DIGEST_FLOOR'); return null; }
  flushDb_();
  var floor = digestFloor_(now), slot = digestSlot_(now.getHours(), noon, evening);
  if (!slot || !adminEmails_().length) return null;
  var doneKey = 'DONE_' + DIGEST_SLOTS_[slot.key].done + '_' + dateKey_(now);
  if (props.getProperty(doneKey)) return null;
  // D14: khoảng cắt ở mốc giờ (đến hết giây đó), không theo lúc job chạy.
  var upTo = new Date(now.getFullYear(), now.getMonth(), now.getDate(), slot.hour), end = upTo.getTime() + 999;
  var since = new Date(now.getFullYear(), now.getMonth(), now.getDate() + slot.prevDay, slot.prevHour);
  var t = table_('NOTIFICATIONS');
  var rows = liveNotices_().filter(function (n) { var at = new Date(n.time).getTime(); return n.notif_id && !n.digest_at && !(at < floor) && !(at > end); });
  var routine = digestRoutine_(), main = [], earlier = 0;
  rows.forEach(function (n) {
    if (!digestImportant_(n, routine)) return;
    main.push(n); if (new Date(n.time).getTime() <= since.getTime() + 999) earlier++;
  });
  var url = codeLinker_();
  var logAt = Number(props.getProperty('DIGEST_LOG_AT')), from = logAt > floor && logAt <= now.getTime() ? logAt : floor;
  var cut = Math.max(from, Math.min(digestLogCutoff_(now, drained), end));
  var activity = digestActivity_(from, cut);
  var loud = main.length + activity.loud;
  // Không có gì quan trọng: chỉ lượt cuối ngày nhắc việc chờ thật (D9). Thông báo chưa đọc không tính.
  var tasks = loud || slot.last ? adminPendingTasks_(now) : [];
  if (!loud && !tasks.some(function (x) { return !DIGEST_UNREAD_KINDS_[x.kind]; })) { props.setProperty(doneKey, '1'); return 0; }

  var other = digestStatsHtml_(now) +
    (activity.lines.length ? '<h3 style="margin:14px 0 8px;font-size:15px">Cảnh báo</h3>' + activity.lines.map(function (x) { return '<div style="margin:0 0 7px">• ' + x + '</div>'; }).join('') : '');
  var urgentIds = {};
  // Buổi chờ tutor chọn kết quả (RESULT_OVERDUE) không phải việc của admin: không làm tiêu đề báo khẩn.
  main.forEach(function (n) { if (n.level === NOTIFY_LEVEL.CRITICAL && n.event !== 'RESULT_OVERDUE') urgentIds[n.notif_id] = true; });
  tasks.forEach(function (x) { if (x.kind === 'CRITICAL') urgentIds[x.notif] = true; });
  var todo = digestTodo_(tasks).length, headline = digestHeadline_(Object.keys(urgentIds).length, todo, loud);
  var window = '<p style="margin:0 0 8px;color:#63635d">Sự kiện từ sau ' + digestShortTime_(since) + ' đến ' + digestShortTime_(upTo) +
    (earlier ? ' (kèm ' + earlier + ' sự kiện sớm hơn chưa có trong email nào)' : '') + '.</p>';
  var period = DIGEST_SLOTS_[slot.key], limit = DIGEST_MAIL_BYTES_ - 8000, ok = false;
  // Cỡ thật gồm khung và chữ mẫu (admin sửa được): quá trần thì dựng lại với phần thân nhỏ hơn.
  for (var tries = 0; tries < 4 && !ok; tries++) {
    var body = digestCompose_({ window: window, tasks: tasks, rows: main, other: other, url: url, now: now }, limit), big = 0;
    ok = sendTpl_('ADMIN_DIGEST', adminEmails_().join(','), { date: fmtDate_(now), day: fmtDate_(now).substring(0, 5), count: loud, todo_count: todo, headline: headline,
      period: period.vi, period_title: period.title, summary_html: body.summary, table_html: body.table, sheet_link: rowLink_('NOTIFICATIONS') },
      { kind: 'ADMIN_DIGEST', beforeSend: function (m) { var n = utf8Len_(m.html); if (n > DIGEST_MAIL_BYTES_ && tries < 3) { big = n; return false; } } });
    if (!ok && !big) break;
    if (big) limit = Math.floor(limit * DIGEST_MAIL_BYTES_ / big * 0.9);
  }
  if (!ok) return 0;   // giữ nguyên digest_at trống; không ghi DONE: giờ sau gửi lại
  props.setProperty(doneKey, '1');   // trước khi đánh dấu dòng: lỗi ghi Sheets sau đó không sinh email thứ hai cho cùng mốc
  setColumnForRows_(t, 'digest_at', rows, now);
  props.setProperty('DIGEST_LOG_AT', String(cut));
  return rows.length;
}
