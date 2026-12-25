/**
 * Digest.gs · Email tổng hợp cho admin (8.1.11; 8.1.12: D14, D15, D16)
 *
 * Hai lượt mỗi ngày: trưa (DIGEST_NOON_HOUR) và tối (DIGEST_HOUR), -1 = tắt lượt đó. Khoảng của mỗi lượt cắt ĐÚNG ở giờ cấu hình,
 * không theo lúc job chạy: trưa = sau 21:00 hôm trước đến 12:00, tối = sau 12:00 đến 21:00; sự kiện sau mốc thuộc lượt kế. Mỗi mốc
 * tối đa MỘT email, gồm:
 *   1. Việc cần xử lý (adminPendingTasks_), kèm chỗ bấm và cách xử lý (luôn đủ);
 *   2. Số liệu, sự kiện QUAN TRỌNG (mọi mức Khẩn, Cần xử lý và mọi loại không nằm trong DIGEST_ROUTINE_EVENTS), dòng gộp từ ACTIVITY_LOG;
 *   3. Việc thường gộp MỘT dòng đếm kèm link. Chỉ có việc thường thì không gửi.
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
  'TUTOR_NO_AVAILABILITY', 'REASSIGNED', 'TUTOR_CANCEL_AUTO_REJECTED', 'ADMIN_CANCELLED', 'MAIL_FAILED', 'COMP_EXTENDED', 'COMP_ON_EXPIRED',
  'COMP_RETRACT_BLOCKED', 'TRIAL_LEFT_UNUSED', 'COMP_QUEUE_CONFLICT', 'PACKAGE_EDIT_DENIED', 'PACKAGE_HEALED', 'PACKAGE_ROW_MISSING', 'PACKAGE_PASTE_UNSAFE',
  'BOOKING_OUT_OF_RANGE', 'TRIAL_OVER_LIMIT', 'RESULT_OVERDUE', 'RESULT_NOT_COMPLETED', 'REASSIGN_STUCK', 'TUTOR_CANCELLED', 'TUTOR_CANCEL_DECIDED',
  'ADMIN_RESULT', 'TUTOR_ABSENT', 'TECH_FAULT_SET', 'SLOTS_ADMIN', 'REG_APPROVED', 'REG_REJECTED', 'COMP_RETRACTED', 'STUDENT_SUSPENSION', 'USER_ACCOUNT',
  'MAINTENANCE_CHANGED', 'TECH_MIGRATED'];
/** D16: sửa tay những cột này (hoặc bất kỳ ô nào của PAYMENTS, khoá CONFIG về tiền) là quan trọng. */
var DIGEST_MONEY_COLS_ = ['status', 'tech_fault', 'payroll_override', 'tutor_id', 'date', 'slot', 'result_at', 'result_by', 'tech_decided_at', 'rate_vnd', 'price_vnd',
  'amount_vnd', 'comp_days', 'comp_days_admin', 'comp_gap', 'end_date', 'sessions_total', 'days', 'sessions', 'sp_id', 'student_id', 'package_code', 'type'];
/** Khoá CONFIG đổi lương, ngày bù, hạn gói, tiền hay người được sửa các thứ đó. */
var DIGEST_MONEY_CONFIG_ = ['PAYROLL_STATUSES', 'RESULT_NOTICE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_NOTICE_HOURS', 'TECH_DECIDE_HOURS',
  'TUTOR_CANCEL_DECIDE_BEFORE_HOURS', 'CANCEL_CUTOFF_HOUR', 'COMP_DAYS_PER_SESSION', 'COMP_DAYS_COUNTED', 'COMP_DAYS_TRIAL', 'COMP_TRIAL_MAX_DAYS', 'COMP_REOPEN_DAYS',
  'INACTIVE_AUTO_ACTIVATE_DAYS', 'PKG_EDITORS', 'PRICE_MIN_VND', 'BANK_NAME', 'BANK_ACCOUNT', 'BANK_HOLDER', 'BANK_QR_IMAGE', 'ADMIN_EMAIL'];
/** Ô của STUDENT_PACKAGES chỉ là dấu đã gửi thư nhắc; mọi ô khác của tab này đổi gói học. */
var DIGEST_PKG_MARKS_ = ['expiry_notice_at', 'low_notice_at'];
/** Thông báo Khẩn, Cần xử lý chưa đọc cũ hơn số ngày này chỉ đếm theo loại, kèm link (D9). */
var DIGEST_UNREAD_DETAIL_DAYS_ = 7;

var DIGEST_SLOTS_ = {
  AM: { done: 'DIGESTNOON', vi: 'trưa', en: 'noon' },
  PM: { done: 'DIGEST', vi: 'tối', en: 'evening' }   // khoá DONE_DIGEST_<ngày> giữ như bản cũ: nâng cấp sau 21:00 không gửi lại trong ngày
};

/** Nhóm sự kiện trong email: [tiêu đề vi, tiêu đề en, mã sự kiện]. Mã không có trong danh sách vào nhóm "Khác". */
var DIGEST_GROUPS_ = [
  ['Lỗi hệ thống và dữ liệu', 'System and data', ['SYSTEM_ERROR', 'CALENDAR_FAILED', 'DATA_INVARIANT', 'CALENDAR_LATE', 'CALENDAR_BATCH_FAILED', 'CALENDAR_NIGHTLY', 'CALENDAR_NIGHTLY_PROBLEM',
    'SHEET_REMOVED', 'PURGE_CHECK', 'ARCHIVE_FAILED', 'MAIL_FAILED', 'PACKAGE_PASTE_UNSAFE', 'PACKAGE_ROW_MISSING', 'PACKAGE_EDIT_DENIED', 'PACKAGE_HEALED', 'TECH_MIGRATED', 'RELEASE_NOTES', 'MAINTENANCE_CHANGED']],
  ['Buổi học: đặt, huỷ, đổi tutor', 'Bookings', ['BOOKED', 'STUDENT_CANCELLED', 'ADMIN_CANCELLED', 'TUTOR_CANCELLED', 'REASSIGNED', 'REASSIGN_STUCK']],
  ['Kết quả buổi học', 'Lesson results', ['RESULT_COMPLETED', 'RESULT_STUDENT_ABSENT', 'RESULT_TECH_ISSUE', 'RESULT_OVERDUE', 'RESULT_NOT_COMPLETED', 'AUTO_COMPLETED', 'ADMIN_RESULT', 'TUTOR_ABSENT', 'TECH_FAULT_SET']],
  ['Tutor: lịch dạy và xin huỷ', 'Tutors', ['TUTOR_CANCEL_REQUEST', 'TUTOR_CANCEL_DECIDED', 'TUTOR_CANCEL_AUTO_REJECTED', 'TUTOR_NO_AVAILABILITY', 'SLOTS_ADMIN', 'USER_ACCOUNT']],
  ['Đăng ký và thanh toán', 'Registrations and payments', ['NEW_REGISTRATION', 'REG_APPROVED', 'REG_REJECTED']],
  ['Gói học và bù ngày', 'Packages and compensation', ['PACKAGE_STATUS', 'STUDENT_SUSPENSION', 'COMP_EXTENDED', 'COMP_RETRACTED', 'COMP_ON_EXPIRED', 'COMP_RETRACT_BLOCKED', 'COMP_QUEUE_CONFLICT',
    'TRIAL_LEFT_UNUSED', 'TRIAL_OVER_LIMIT', 'BOOKING_OUT_OF_RANGE']],
  ['Khác', 'Other', []]
];

/** Thông báo cùng chuyện với một việc trong danh sách việc chờ: không liệt kê lần hai ở phần "chưa đọc". */
var DIGEST_TASK_EVENTS_ = { NEW_REGISTRATION: true, TUTOR_CANCEL_REQUEST: true, RESULT_OVERDUE: true, RESULT_TECH_ISSUE: true, REASSIGN_STUCK: true, RESULT_NOT_COMPLETED: true };

/** Tab để xử lý từng loại việc (link khi danh sách việc phải rút gọn). */
var DIGEST_TASK_TABS_ = { STUCK: 'BOOKINGS', TUTOR_CANCEL: 'AVAILABILITY', REGISTRATION: 'REGISTRATIONS', TECH: 'BOOKINGS', WAITING: 'BOOKINGS', NOT_COMPLETED: 'BOOKINGS' };

/** Loại "việc" chỉ là thông báo chưa đọc: một mình không đủ để gửi email (D9). Mọi loại khác là việc chờ thật. */
var DIGEST_UNREAD_KINDS_ = { CRITICAL: true, WARNING: true };

/** Loại việc chờ: [tiêu đề, cách xử lý]. Thứ tự là thứ tự trong email. */
var DIGEST_TASKS_ = {
  CRITICAL: ['Thông báo Khẩn chưa đọc', 'Mở đúng dòng để xử lý; xong thì bấm "Đã đọc" ở tab Thông báo của trang quản trị (hoặc tick cột read).'],
  STUCK: ['Buổi kẹt ở Chờ đổi tutor (chưa có ai dạy)', 'BOOKINGS, cột admin_action: Đổi tutor hoặc Huỷ bởi admin; đã qua giờ học thì Vắng tutor.'],
  TUTOR_CANCEL: ['Tutor xin huỷ, chờ quyết định', 'Trang quản trị hoặc AVAILABILITY, cột admin_decision, trước giờ học (quá hạn hệ thống tự từ chối).'],
  REGISTRATION: ['Đăng ký chờ duyệt', 'Kiểm tiền đã vào tài khoản, rồi REGISTRATIONS, cột admin_action: Duyệt hoặc Từ chối.'],
  TECH: ['Buổi kỹ thuật chưa xác định lỗi (đang tạm tính lỗi tutor: không lương)', 'BOOKINGS, cột admin_action: chọn một trong ba lựa chọn lỗi (hoặc trên trang quản trị).'],
  WAITING: ['Buổi đã xong, tutor chưa chọn kết quả', 'Nhắc tutor; hoặc chọn kết quả thay ở BOOKINGS, cột admin_action (hoặc trang quản trị).'],
  NOT_COMPLETED: ['Buổi Không hoàn thành chưa xử lý (không tính lương)', 'BOOKINGS, cột admin_action: chọn kết quả đúng, Vắng tutor, hoặc Đã xử lý (giữ nguyên).'],
  WARNING: ['Thông báo Cần xử lý chưa đọc', 'Xem từng dòng; xong thì bấm "Đã đọc" ở trang quản trị (hoặc tick cột read).']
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
var DIGEST_LOG_NOTIFIED_ = ['ADMIN_ADDED', 'ADMIN_RESULT', 'AVAIL_ADMIN_CLOSE', 'AVAIL_ADMIN_OPEN', 'AVAIL_CANCEL_APPROVED', 'AVAIL_CANCEL_REJECTED', 'AVAIL_CANCEL_REQUEST', 'BOOKED',
  'BOOKING_OUT_OF_RANGE', 'CANCELLED', 'COMP_EXTENDED', 'COMP_ON_EXPIRED', 'COMP_RETRACTED', 'COMP_RETRACT_BLOCKED', 'COMP_TO_NEXT', 'MAIL_FAILED', 'MAINTENANCE_CLOSED', 'MAINTENANCE_OFF',
  'MAINTENANCE_READONLY', 'PACKAGE_ACTIVE', 'PACKAGE_ADMIN_EDIT', 'PACKAGE_EDIT_DENIED', 'PACKAGE_EXPIRED', 'PACKAGE_INACTIVE', 'PACKAGE_QUEUED', 'PACKAGE_START_LOCKED', 'REASSIGNED',
  'REASSIGN_STUCK', 'REG_APPROVED', 'REG_CREATED', 'REG_REJECTED', 'RELEASE', 'RESULT_NOT_COMPLETED', 'RESULT_OVERDUE', 'SESSION_RESULT', 'STUDENT_SUSPENDED', 'STUDENT_UNSUSPENDED',
  'TECH_FAULT', 'TUTOR_ABSENT', 'TUTOR_ADDED', 'TUTOR_DISABLED', 'TUTOR_ENABLED', 'USER_CREATED'];

/** true: một mình đủ để gửi email; false: chỉ đi kèm email đã có lý do gửi (D10 và việc kỹ thuật). */
var DIGEST_LOG_COUNTED_ = {
  MAIL_SKIPPED_LOW_QUOTA: true, PACKAGE_ADDED: true, PACKAGE_REMOVED: true, MARKETING_SENT: true, ADMIN_MARK_DONE: true, DATA_RESET: true, DATA_RESET_STARTED: true,
  AVAIL_OPEN: false, AVAIL_CLOSE: false, SHEET_EDIT: false, SHEET_CHANGE: false, ARCHIVED: false, ARCHIVE_FILE_CREATED: false, ARCHIVE_FOLDER_CREATED: false, ARCHIVE_RECOVER: false,
  BANK_QR_REFRESH: false, BOOKING_MOVED_PKG: false, CALENDAR_ADMIN_GUEST_FAILED: false, CALENDAR_CREATE_FAILED: false, CALENDAR_PATCH_FAILED: false, CALENDAR_REMOVE_FAILED: false,
  COMP_NO_DAYS: false, CONTENT_REFRESHED: false, ENV_PRODUCTION: false, EVENTS_DETACHED: false, EVENTS_RECREATED: false, FORBIDDEN_CANCEL_ATTEMPT: false, FORBIDDEN_RESULT_ATTEMPT: false,
  FORBIDDEN_ROLE: false, GOOGLE_LOGIN_DENIED: false, GOOGLE_LOGIN_SECRET_CREATED: false, LOADTEST_OFF: false, LOADTEST_ON: false, LOADTEST_SEED: false, MAIL_FALLBACK: false,
  MAIL_TEMPLATE_OFF: false, PACKAGE_MIGRATED: false, PROFILE_UPDATED: false, PURGE_RECOVERED: false, RELEASE_BACKUP: false, SETUP_RUN: false, SIM_NOW: false, SYSTEM_IMPORTED: false,
  SYSTEM_MOVE_PREPARED: false, TEMPLATE_DEDUPE: false, TRIGGERS_CREATED: false, TRIGGERS_STOPPED: false, TUTOR_DEADLINE_MOVED: false,
  // >>> T3
  USERS_DELETED: true, MONTH_EXPORTED: false
  // <<< T3
};

var DIGEST_LOG_SKIPPED_ = {
  LOGIN: 'đăng nhập', LOGOUT: 'thoát', LOGOUT_ALL: 'thoát mọi thiết bị', LOGIN_LINK_SENT: 'xin link đăng nhập', LOGIN_LINK_RESENT: 'gửi lại link đăng nhập',
  SESSIONS_REVOKED_DISABLED: 'thoát phiên của tài khoản đã khoá (việc khoá đã có ở trên)', NOTIF_READ: 'đánh dấu đã đọc thông báo', REPORT_REFRESHED: 'tạo lại tab báo cáo (chỉ đọc dữ liệu)',
  COMP_DRY_RUN: 'xem thử ngày bù (chỉ đọc)', MAIL_PREVIEW: 'xem thử một mẫu thư', MAIL_TEST: 'thư kiểm tra của admin', MARKETING_TEST: 'thư marketing gửi thử cho admin',
  CALENDAR_QUEUE: 'tổng kết mỗi lượt đồng bộ lịch (lỗi có dòng riêng)', JOB_SLOW: 'đo tốc độ job', SPEED_TEST: 'đo tốc độ', BACKUP_DONE: 'sao lưu đêm bình thường (hỏng thì có thông báo lỗi)',
  PACKAGE_RECOMPUTED: 'tính lại gói sau một việc đã liệt kê', TEMPLATE_DEDUPE_TEXT: 'bản lưu chữ của lượt gộp key trùng (lượt gộp đã có dòng riêng)'
};

// ── Link theo mã ──

var DIGEST_CODE_TABS_ = { BK: 'BOOKINGS', SP: 'STUDENT_PACKAGES', AV: 'AVAILABILITY', PM: 'PAYMENTS', R: 'REGISTRATIONS', S: 'USERS', T: 'USERS', A: 'USERS', N: 'NOTIFICATIONS' };

/** Trả hàm url(mã): link tới đúng dòng hiện tại; '' nếu dòng không còn (đã lưu trữ, đã xoá). Mỗi tab đọc một lần. */
function codeLinker_() {
  var tabs = {};
  return function (code) {
    var m = String(code).match(/^(BK|SP|AV|PM|R|S|T|A|N)\d+$/);
    if (!m) return '';
    var name = DIGEST_CODE_TABS_[m[1]], tab = tabs[name];
    if (!tab) {
      tab = tabs[name] = { base: rowLink_(name), rows: {} };
      try { var t = table_(name), key = t.schema.id; t.all().forEach(function (r) { tab.rows[r[key]] = r._row; }); } catch (e) { Logger.log('codeLinker_ ' + name + ': ' + e.message); }
    }
    return tab.rows[code] && tab.base ? tab.base + '&range=A' + tab.rows[code] : '';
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
  var who = function (id) { return names[id] || id; };
  // ref: dữ liệu có cấu trúc của việc đó (trang Tổng quan quản trị dùng, AdminWeb.gs). late: đã quá hạn (email dùng).
  var add = function (kind, codes, vi, ref, late) { codes.forEach(function (c) { if (/^(BK|R|AV)/.test(c)) covered[c] = true; }); out.push({ kind: kind, codes: codes, vi: vi, ref: ref, late: !!late }); };

  table_('REGISTRATIONS').all().forEach(function (r) {
    if (r.processed_at || !r.reg_id) return;
    add('REGISTRATION', [r.reg_id], r.name + ' · gói ' + r.package_code + (r.created_at ? ' · từ ' + fmtDateTime_(new Date(r.created_at)) : ''), { tab: 'REGISTRATIONS', row: r });
  });
  table_('AVAILABILITY').all().forEach(function (a) {
    if (a.status !== AVAIL_STATUS.CANCEL_PENDING || !(a.date instanceof Date)) return;
    var b = bookingAtSlot_(a.tutor_id, a.date, a.slot);
    add('TUTOR_CANCEL', [a.avail_id, a.tutor_id].concat(b ? [b.booking_id, b.student_id] : []), who(a.tutor_id) + ' · ' + fmtDayVi_(a.date) + ' ' + a.slot + (b ? ' · học viên ' + who(b.student_id) : ' · chưa có học viên'), { tab: 'AVAILABILITY', row: a, booking: b });
  });
  var notice = Number(cfg_('RESULT_NOTICE_AFTER_HOURS')) * 3600000, oldest = addDays_(toMidnight_(now), -ADMIN_NOT_COMPLETED_DAYS_);
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date)) return;
    var st = b.status, kind = '', extra = '';
    if (st === BOOKING_STATUS.PENDING_REASSIGN) kind = 'STUCK';
    else if (st === BOOKING_STATUS.TECH_ISSUE && !b.tech_decided_at) kind = 'TECH';
    else if (st === BOOKING_STATUS.NOT_COMPLETED && b.date >= oldest && !adminHandled_(b)) kind = 'NOT_COMPLETED';
    else if (st === BOOKING_STATUS.CONFIRMED && slotEnd_(b.date, b.slot) <= now) { kind = 'WAITING'; if (now.getTime() - slotEnd_(b.date, b.slot).getTime() >= notice) extra = ' · QUÁ HẠN'; }
    if (kind) add(kind, [b.booking_id, b.tutor_id, b.student_id], fmtDayVi_(b.date) + ' ' + b.slot + ' · ' + who(b.tutor_id) + ' · ' + who(b.student_id) + extra, { tab: 'BOOKINGS', row: b }, !!extra);
  });
  table_('NOTIFICATIONS').all().forEach(function (n) {
    if (isRead_(n) || (n.level !== NOTIFY_LEVEL.CRITICAL && n.level !== NOTIFY_LEVEL.WARNING)) return;
    var ids = codesIn_(n.entity_id);
    if (DIGEST_TASK_EVENTS_[n.event] && ids.length && ids.every(function (c) { return covered[c]; })) return;
    out.push({ kind: n.level, codes: codesIn_(n.entity_id, n.student_id, n.tutor_id, n.message), vi: String(n.message || n.event), notif: n.notif_id, event: n.event, time: new Date(n.time) });
  });
  var order = Object.keys(DIGEST_TASKS_);
  return out.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return order.indexOf(a[0].kind) - order.indexOf(b[0].kind) || a[1] - b[1]; }).map(function (p) { return p[0]; });
}

// ── Dựng email ──

var DIGEST_LEVEL_HTML_ = { CRITICAL: '<b style="color:#b00020">Khẩn</b>', WARNING: '<b style="color:#8a5300">Cần xử lý</b>', INFO: 'Thông tin' };
var DIGEST_TABLE_OPEN_ = '<table border="1" bordercolor="#e5e5e5" cellpadding="4" style="border-collapse:collapse;font-size:13px;width:100%">';

function digestShortTime_(d) { return isNaN(d.getTime()) ? '' : fmtDateTime_(d).replace(/\/\d{4} /, ' '); }

/**
 * Một dòng sự kiện. full: câu tiếng Anh đầy đủ và link cho mọi mã. Rút gọn (email dài): tên sự kiện tiếng Anh, link cho mã của đối tượng
 * (các mã khác ghi chữ, vẫn đủ câu tiếng Việt).
 */
function digestEventHtml_(n, url, full) {
  var codes = codesIn_(n.entity_id, n.student_id, n.tutor_id, n.message);
  var linked = full ? codes : codesIn_(n.entity_id);
  if (!linked.length) linked = codes.slice(0, 1);
  var plain = codes.filter(function (c) { return linked.indexOf(c) === -1; });
  var en = full && n.message_en ? n.message_en : contentText_('ad.ev.' + n.event, null, 'en');
  // Mã thông báo có link khi dòng không có mã nào khác (mỗi dòng luôn có ít nhất một link).
  var self = linked.length ? '' : url(n.notif_id), id = self ? '<a href="' + esc_(self) + '">' + esc_(n.notif_id) + '</a>' : esc_(n.notif_id);
  return '<tr valign="top"><td nowrap>' + digestShortTime_(new Date(n.time)) + '<br>' + (DIGEST_LEVEL_HTML_[n.level] || esc_(n.level)) + '</td><td>' +
    esc_(n.message || n.event) + '<br><font color="#63635d">' + esc_(en) + '</font><br>' + (linked.length ? digestLinks_(linked, url) + ' · ' : '') +
    '<font color="#63635d">' + (plain.length ? plain.join(' ') + ' · ' : '') + id + '</font></td></tr>';
}

/**
 * Khối "Việc cần xử lý" (mọi việc đều có mặt). mode 0: mỗi việc một dòng kèm link; 1: thông báo chưa đọc gộp theo loại, chỉ mã; 2: mọi loại chỉ mã.
 * inMail: mã thông báo có đủ câu ở phần sự kiện bên dưới. cap: trần byte cho danh sách mã (mode 2), dư thì ghi rõ còn bao nhiêu việc.
 */
function digestTasksHtml_(tasks, url, now, inMail, mode, cap) {
  if (!tasks.length) return '<p><b>Việc cần xử lý: không có.</b></p>';
  var out = '<h3 style="margin:8px 0 4px;font-size:16px">Việc cần xử lý (' + tasks.length + ')</h3>', left = cap || 1e9;
  var cut = now.getTime() - DIGEST_UNREAD_DETAIL_DAYS_ * 86400000, old = {}, oldCount = 0;
  var kinds = {};
  tasks.forEach(function (x) {
    if (DIGEST_UNREAD_KINDS_[x.kind] && !inMail[x.notif] && x.time.getTime() < cut) { (old[x.kind] = old[x.kind] || {})[x.event] = (old[x.kind][x.event] || 0) + 1; oldCount++; return; }
    (kinds[x.kind] = kinds[x.kind] || []).push(x);
  });
  Object.keys(DIGEST_TASKS_).filter(function (k) { return kinds[k]; }).forEach(function (k) {
    var def = DIGEST_TASKS_[k], list = kinds[k];
    out += '<p style="margin:10px 0 2px"><b>' + esc_(def[0]) + '</b><br><span style="color:#63635d">' + esc_(def[1]) + '</span></p>';
    if (mode === 2 || (mode === 1 && DIGEST_UNREAD_KINDS_[k])) {
      var codes = [];
      for (var i = 0; i < list.length; i++) {
        var c = DIGEST_UNREAD_KINDS_[k] ? (list[i].codes[0] || list[i].notif) : list[i].codes[0];
        if (left < c.length + 3) break;
        left -= c.length + 3; codes.push(c);
      }
      out += '<div style="margin:2px 0 2px 10px">• ' + list.length + ' việc: ' + esc_(codes.join(' · ')) + (codes.length < list.length ? ' · còn ' + (list.length - codes.length) + ' việc chưa liệt kê mã' : '') +
        ' — <a href="' + esc_(rowLink_(DIGEST_TASK_TABS_[k] || 'NOTIFICATIONS')) + '">Mở tab ' + (DIGEST_TASK_TABS_[k] || 'NOTIFICATIONS') + '</a></div>';
      return;
    }
    list.forEach(function (x) {
      // Thông báo có đủ câu ở phần dưới của chính email này thì ở đây chỉ ghi tên sự kiện, không lặp cả câu.
      var text = x.notif ? (digestShortTime_(x.time) + ' · ' + (inMail[x.notif] ? contentText_('ad.ev.' + x.event, null, 'vi') + ' (chi tiết bên dưới)' : x.vi)) : x.vi;
      var link = x.codes.length ? digestLinks_(x.codes, url) : (url(x.notif) ? '<a href="' + esc_(url(x.notif)) + '">Mở thông báo</a>' : '');
      out += '<div style="margin:2px 0 2px 10px">• ' + esc_(text) + (link ? ' — ' + link : '') + '</div>';
    });
  });
  if (oldCount) out += '<p style="margin:8px 0">Thêm ' + oldCount + ' thông báo chưa đọc cũ hơn ' + DIGEST_UNREAD_DETAIL_DAYS_ + ' ngày: ' +
    esc_([['CRITICAL', 'Khẩn'], ['WARNING', 'Cần xử lý']].filter(function (k) { return old[k[0]]; }).map(function (k) {
      return k[1] + ' (' + digestEventCounts_(old[k[0]]) + ')';
    }).join('; ')) +
    '. <a href="' + esc_(rowLink_('NOTIFICATIONS')) + '">Mở tab NOTIFICATIONS</a>; đã xử lý hết thì bấm "Đã đọc hết" ở trang quản trị.</p>';
  return out;
}
/** "Tên sự kiện ×n, ..." từ { MÃ: n }. */
function digestEventCounts_(count) { return Object.keys(count).map(function (e) { return contentText_('ad.ev.' + e, null, 'vi') + ' ×' + count[e]; }).join(', '); }

/** Số liệu của kỳ: buổi học hôm nay và số sự kiện theo loại. */
function digestStatsHtml_(rows, now) {
  var today = dateKey_(now), lessons = 0, done = 0;
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date) || dateKey_(b.date) !== today || /^CANCELLED/.test(b.status)) return;
    lessons++; if (b.status !== BOOKING_STATUS.CONFIRMED && b.status !== BOOKING_STATUS.PENDING_REASSIGN) done++;
  });
  var count = {};
  rows.forEach(function (n) { count[n.event] = (count[n.event] || 0) + 1; });
  var list = Object.keys(count).map(function (e) { return '<li>' + esc_(contentText_('ad.ev.' + e, null, 'vi')) + ': <b>' + count[e] + '</b></li>'; }).join('');
  return '<h3 style="margin:14px 0 4px;font-size:16px">Số liệu</h3><p style="margin:2px 0">Buổi học hôm nay: <b>' + lessons + '</b> (đã có kết quả ' + done + '). Sự kiện quan trọng của kỳ: <b>' + rows.length + '</b>.</p>' +
    (list ? '<ul style="margin:4px 0">' + list + '</ul>' : '');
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
 * Việc không có thông báo riêng (DIGEST_LOG_COUNTED_), lấy từ ACTIVITY_LOG trong khoảng (from, to]. Quan trọng: mỗi loại một dòng (thư bị
 * bỏ trước tiên, ô sửa tay ảnh hưởng tiền, lương gộp theo tab và người sửa). Thường: chỉ đếm vào routine { nhãn: số }.
 * Trả { lines: dòng HTML quan trọng, loud: số việc đủ lý do để gửi thư, routine, first: giờ việc thường sớm nhất (ms) }.
 */
function digestActivity_(from, to, url) {
  var edits = {}, dropped = [], acts = {}, loud = 0, routine = {}, first = 0;
  var quiet = function (label, n, at) { routine[label] = (routine[label] || 0) + n; if (!first || at < first) first = at; };
  table_('ACTIVITY_LOG').all().forEach(function (l) {
    var at = new Date(l.time).getTime();
    if (!(at > from && at <= to) || DIGEST_LOG_COUNTED_[l.action] === undefined) return;
    if (l.action === 'AVAIL_OPEN' || l.action === 'AVAIL_CLOSE') return quiet('Tutor tự mở, đóng giờ dạy', 1, at);
    if (l.action === 'SHEET_EDIT') {
      var m = String(l.detail).match(/^\S+ ×(\d+)/), cells = m ? Number(m[1]) : 1;
      if (!digestMoneyEdit_(l)) return quiet('Ô sửa tay không ảnh hưởng tiền, lương', cells, at);
      var k = l.entity + '|' + l.actor, e = edits[k] || (edits[k] = { tab: l.entity, actor: l.actor, cells: 0, cols: [], keys: [], row: l._row });
      e.cells += cells; loud++;
      if (l.entity === 'CONFIG' && l.entity_id && e.keys.indexOf(String(l.entity_id)) === -1) e.keys.push(String(l.entity_id));
      sheetEditCols_(l.entity, l.detail).forEach(function (c) { if (c && e.cols.indexOf(c) === -1) e.cols.push(c); });
      return;
    }
    if (!DIGEST_LOG_COUNTED_[l.action]) return quiet(contentText_('ad.act.' + l.action, null, 'vi'), 1, at);
    if (l.action === 'MAIL_SKIPPED_LOW_QUOTA') return dropped.push({ d: digestJson_(l.detail), at: at });
    loud++;
    var a = acts[l.action] || (acts[l.action] = { n: 0, who: [], ids: [], sent: 0, failed: 0, row: l._row });
    a.n++;
    if (a.who.indexOf(l.actor) === -1) a.who.push(l.actor);
    String(l.entity_id || '').split(',').forEach(function (id) { if (id && a.ids.indexOf(id) === -1) a.ids.push(id); });
    if (l.action === 'MARKETING_SENT') { var d = digestJson_(l.detail); a.sent += Number(d.sent || 0); a.failed += Number(d.failed || 0); }
  });
  var lines = [], mail = digestDropped_(dropped);
  loud += mail.lost.length + mail.waiting.length;
  var dropLine = function (title, list) {
    if (!list.length) return;
    var kinds = {}, to0 = [];
    list.forEach(function (d) { kinds[d.kind] = (kinds[d.kind] || 0) + 1; if (d.to && to0.indexOf(d.to) === -1) to0.push(d.to); });
    lines.push('<b style="color:#8a5300">' + title + ': ' + list.length + ' thư</b> · loại ' + esc_(Object.keys(kinds).map(function (k) { return k + ' ×' + kinds[k]; }).join(', ')) +
      ' · tới ' + esc_(digestList_(to0, 10)) + ' — <a href="' + esc_(rowLink_('MAIL_LOG')) + '">Mở MAIL_LOG</a>');
  };
  dropLine('Thư BỊ BỎ vì gần hết hạn mức gửi trong ngày (người nhận KHÔNG nhận được)', mail.lost);
  dropLine('Thư nhắc CHƯA gửi được vì gần hết hạn mức gửi trong ngày (hệ thống thử lại khi còn cần nhắc)', mail.waiting);
  Object.keys(edits).sort().forEach(function (k) {
    var e = edits[k];
    lines.push(esc_('Sửa tay ảnh hưởng tiền, lương · tab ' + e.tab + ' · ' + e.actor + ': ' + e.cells + ' ô' + (e.keys.length ? ' (' + digestList_(e.keys, 8) + ')' : e.cols.length ? ' (cột ' + digestList_(e.cols, 8) + ')' : '')) +
      ' — <a href="' + esc_(rowLink_('ACTIVITY_LOG', e.row)) + '">Mở ACTIVITY_LOG</a>');
  });
  Object.keys(acts).sort().forEach(function (k) {
    var a = acts[k], codes = a.ids.slice(0, 10).map(function (c) { var u = url(c); return u ? '<a href="' + esc_(u) + '">' + esc_(c) + '</a>' : esc_(c); }).join(' · ');
    lines.push(esc_(contentText_('ad.act.' + k, null, 'vi') + ': ' + a.n + ' lần' + (k === 'MARKETING_SENT' ? ' (đã gửi ' + a.sent + ', lỗi ' + a.failed + ')' : '') + ' · bởi ' + digestList_(a.who, 3)) +
      (codes ? ' · ' + codes + (a.ids.length > 10 ? ' (+' + (a.ids.length - 10) + ')' : '') : '') + ' — <a href="' + esc_(rowLink_('ACTIVITY_LOG', a.row)) + '">Mở ACTIVITY_LOG</a>');
  });
  return { lines: lines, loud: loud, routine: routine, first: first };
}

/** Dấu đã gửi theo tiền tố mã việc của thư: [tab, cột]. R, U: thư tutor; L, E: nhắc gói; M: nhắc buổi học. */
var DIGEST_MAIL_MARKS_ = { R: ['BOOKINGS', 'result_mail_at'], U: ['BOOKINGS', 'unpaid_mail_at'], M: ['BOOKINGS', 'reminder_sent_at'],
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
  var need = { R: BOOKING_STATUS.CONFIRMED, U: BOOKING_STATUS.NOT_COMPLETED };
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
      groups[x.d.to + '|' + (lesson ? ref : /^[RU]:/.test(ref) ? 'tutor' : 'package')] = { d: x.d, lesson: lesson };
    });
  });
  var waiting = [];
  Object.keys(groups).forEach(function (k) { (groups[k].lesson ? lost : waiting).push(groups[k].d); });
  return { lost: lost, waiting: waiting };
}

/** Dòng gộp việc thường: số việc theo loại, từ lúc nào tới lúc nào, link tra cứu. '' khi không có. */
function digestRoutineHtml_(counts, first, upTo) {
  var keys = Object.keys(counts).sort(), total = keys.reduce(function (n, k) { return n + counts[k]; }, 0);
  if (!total) return '';
  return '<p style="margin:14px 0 4px"><b>Việc thường, không cần xử lý: ' + total + '</b> (từ ' + digestShortTime_(new Date(first)) + ' đến ' + digestShortTime_(upTo) + ') · ' +
    esc_(keys.map(function (k) { return k + ' ×' + counts[k]; }).join(', ')) + ' — <a href="' + esc_(rowLink_('NOTIFICATIONS')) + '">Mở tab NOTIFICATIONS</a> · <a href="' + esc_(rowLink_('ACTIVITY_LOG')) + '">Mở ACTIVITY_LOG</a></p>';
}

/** Bảng sự kiện theo nhóm, trong nhóm theo giờ. */
function digestEventsHtml_(rows, url, full) {
  var groups = DIGEST_GROUPS_.map(function () { return []; }), other = DIGEST_GROUPS_.length - 1;
  rows.forEach(function (n) {
    var g = other;
    DIGEST_GROUPS_.forEach(function (x, i) { if (x[2].indexOf(n.event) !== -1) g = i; });
    groups[g].push(n);
  });
  return groups.map(function (list, i) {
    if (!list.length) return '';
    list.sort(function (a, b) { return (new Date(a.time) - new Date(b.time)) || (a.notif_id < b.notif_id ? -1 : 1); });
    return '<h3 style="margin:14px 0 4px;font-size:15px">' + esc_(DIGEST_GROUPS_[i][0] + ' · ' + DIGEST_GROUPS_[i][1]) + ' (' + list.length + ')</h3>' + DIGEST_TABLE_OPEN_ +
      list.map(function (n) { return digestEventHtml_(n, url, full); }).join('') + '</table>';
  }).join('');
}

var DIGEST_LEVEL_RANK_ = { CRITICAL: 0, WARNING: 1, INFO: 2 };

/**
 * D15: dựng { summary, table } không quá limit byte. c: { window, tasks, rows (sự kiện quan trọng), other (số liệu, dòng gộp, việc thường), url, now }.
 * Thử lần lượt: đầy đủ; rút gọn mỗi dòng; xếp mức nặng trước và cắt, phần còn lại đếm theo loại kèm link (không bỏ âm thầm).
 */
function digestCompose_(c, limit) {
  var all = {};
  c.rows.forEach(function (n) { all[n.notif_id] = true; });
  var tasks = digestTasksHtml_(c.tasks, c.url, c.now, all, 0);
  for (var level = 0; level < 2; level++) {
    var out = { summary: c.window + tasks + c.other, table: digestEventsHtml_(c.rows, c.url, level === 0) };
    if (utf8Len_(out.summary) + utf8Len_(out.table) <= limit) return out;
  }
  var reserve = 6000;   // chỗ cho phần "còn N sự kiện" và thẻ bảng
  var summary = '';
  for (var mode = 0; mode < 3; mode++) {
    summary = c.window + digestTasksHtml_(c.tasks, c.url, c.now, {}, mode, Math.max(0, limit - reserve - utf8Len_(c.window + c.other) - 3000)) + c.other;
    // Việc cần xử lý đi trước, nhưng chừa ít nhất một phần tư thư cho sự kiện mức nặng.
    if (utf8Len_(summary) <= limit * 0.75) break;
  }
  var sorted = c.rows.slice().sort(function (a, b) {
    return ((DIGEST_LEVEL_RANK_[a.level] === undefined ? 2 : DIGEST_LEVEL_RANK_[a.level]) - (DIGEST_LEVEL_RANK_[b.level] === undefined ? 2 : DIGEST_LEVEL_RANK_[b.level])) || (new Date(a.time) - new Date(b.time)) || (a.notif_id < b.notif_id ? -1 : 1);
  });
  var room = limit - utf8Len_(summary) - reserve, body = '', i = 0;
  for (; i < sorted.length; i++) {
    var row = digestEventHtml_(sorted[i], c.url, false), size = utf8Len_(row);
    if (size > room) break;
    room -= size; body += row;
  }
  var rest = {};
  sorted.slice(i).forEach(function (n) { rest[n.event] = (rest[n.event] || 0) + 1; });
  var more = sorted.length - i;
  return { summary: summary, table: (body ? '<h3 style="margin:14px 0 4px;font-size:15px">Sự kiện, mức nặng trước</h3>' + DIGEST_TABLE_OPEN_ + body + '</table>' : '') +
    (more ? '<p style="margin:10px 0"><b>Còn ' + more + ' sự kiện</b> không liệt kê hết trong thư: ' + esc_(digestEventCounts_(rest)) + '. <a href="' + esc_(rowLink_('NOTIFICATIONS')) + '">Mở tab NOTIFICATIONS</a> để xem đủ.</p>' : '') };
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
  var rows = t.filter(function (n) { var at = new Date(n.time).getTime(); return n.notif_id && !n.digest_at && !(at < floor) && !(at > end); });
  var routine = digestRoutine_(), main = [], counts = {}, first = 0, earlier = 0;
  rows.forEach(function (n) {
    var at = new Date(n.time).getTime();
    if (digestImportant_(n, routine)) { main.push(n); if (at <= since.getTime() + 999) earlier++; return; }
    var label = contentText_('ad.ev.' + n.event, null, 'vi');
    counts[label] = (counts[label] || 0) + 1;
    if (!first || at < first) first = at;
  });
  var url = codeLinker_();
  var logAt = Number(props.getProperty('DIGEST_LOG_AT')), from = logAt > floor && logAt <= now.getTime() ? logAt : floor;
  var cut = Math.max(from, Math.min(digestLogCutoff_(now, drained), end));
  var activity = digestActivity_(from, cut, url);
  var loud = main.length + activity.loud;
  // Không có gì quan trọng: chỉ lượt cuối ngày nhắc việc chờ thật (D9). Thông báo chưa đọc và buổi mới xong chưa quá hạn không tính.
  var tasks = loud || slot.last ? adminPendingTasks_(now) : [];
  if (!loud && !tasks.some(function (x) { return !DIGEST_UNREAD_KINDS_[x.kind] && !(x.kind === 'WAITING' && !x.late); })) { props.setProperty(doneKey, '1'); return 0; }

  Object.keys(activity.routine).forEach(function (k) { counts[k] = (counts[k] || 0) + activity.routine[k]; });
  if (activity.first && (!first || activity.first < first)) first = activity.first;
  var other = digestStatsHtml_(main, now) +
    (activity.lines.length ? '<h3 style="margin:14px 0 4px;font-size:15px">Hoạt động khác</h3>' + activity.lines.map(function (x) { return '<div style="margin:2px 0 2px 10px">• ' + x + '</div>'; }).join('') : '') +
    digestRoutineHtml_(counts, first, upTo);
  var window = '<p style="margin:0 0 8px;color:#63635d">Sự kiện từ sau ' + digestShortTime_(since) + ' đến ' + digestShortTime_(upTo) +
    (earlier ? ' (kèm ' + earlier + ' sự kiện sớm hơn chưa có trong email nào)' : '') + '.</p>';
  var period = DIGEST_SLOTS_[slot.key], limit = DIGEST_MAIL_BYTES_ - 8000, ok = false;
  // Cỡ thật gồm khung và chữ mẫu (admin sửa được): quá trần thì dựng lại với phần thân nhỏ hơn.
  for (var tries = 0; tries < 4 && !ok; tries++) {
    var body = digestCompose_({ window: window, tasks: tasks, rows: main, other: other, url: url, now: now }, limit), big = 0;
    ok = sendTpl_('ADMIN_DIGEST', adminEmails_().join(','), { date: fmtDate_(now), count: loud, todo_count: tasks.length, period: period.vi, period_en: period.en,
      summary_html: body.summary, table_html: body.table, sheet_link: rowLink_('NOTIFICATIONS') },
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
