/**
 * Digest.gs · Email tổng hợp cho admin (8.1.11, thay bản gom kênh DIGEST của 5B)
 *
 * Hai lượt mỗi ngày: trưa (DIGEST_NOON_HOUR) và tối (DIGEST_HOUR), -1 = tắt lượt đó. Mỗi email gồm:
 *   1. Việc cần xử lý (adminPendingTasks_), kèm chỗ bấm và cách xử lý;
 *   2. Số liệu, và các dòng gộp từ ACTIVITY_LOG cho việc không có thông báo riêng (DIGEST_LOG_COUNTED_);
 *   3. MỌI dòng NOTIFICATIONS chưa vào email tổng hợp nào (mọi kênh EMAIL, DIGEST, LOG), theo nhóm.
 * Cột digest_at đánh dấu dòng đã vào email, chỉ ghi SAU khi thư của phần đó gửi được: mỗi sự kiện đúng một lần, gửi hỏng thì giờ
 * sau gửi lại. Đánh dấu theo dòng (không theo mốc giờ) nên dòng ghi muộn sau lúc gửi vẫn vào lượt kế. Script Property
 * DIGEST_FLOOR (ghi một lần): không gửi sự kiện cũ hơn email tổng hợp trước hoặc 24 giờ trước lần chạy đầu.
 * Không cắt bớt: dài quá DIGEST_PART_BYTES_ thì rút gọn câu tiếng Anh, vẫn dài thì chia nhiều phần đánh số.
 * Link lấy lại lúc gửi theo mã (BK, S, T, R, SP, AV, PM, N), không dùng số hàng cũ trong cột link.
 */

/** Cỡ tối đa phần code dựng của một email (byte UTF-8). Gmail cắt thư khoảng 102 KB; phần còn lại dành cho khung và chữ của mẫu. */
var DIGEST_PART_BYTES_ = 70000;
/** Sự kiện thuần kỹ thuật mức INFO: được liệt kê khi có thư nhưng một mình không đủ để gửi thư. */
var DIGEST_QUIET_EVENTS_ = { CALENDAR_NIGHTLY: true, RELEASE_NOTES: true };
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

/** Hàm thuần: lượt tổng hợp đến hạn lúc giờ hour. noon, evening < 0 = tắt. Trả { key: 'AM'|'PM', last } hoặc null. */
function digestSlot_(hour, noon, evening) {
  var on = [];
  if (noon >= 0) on.push({ key: 'AM', hour: noon });
  if (evening >= 0) on.push({ key: 'PM', hour: evening });
  on.sort(function (a, b) { return a.hour - b.hour || (a.key === 'AM' ? -1 : 1); });
  var due = on.filter(function (x) { return hour >= x.hour; });
  if (!due.length) return null;
  var s = due[due.length - 1];
  return { key: s.key, last: s === on[on.length - 1] };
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
  SYSTEM_MOVE_PREPARED: false, TEMPLATE_DEDUPE: false, TRIGGERS_CREATED: false, TRIGGERS_STOPPED: false, TUTOR_DEADLINE_MOVED: false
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
  // ref: dữ liệu có cấu trúc của việc đó (trang Tổng quan quản trị dùng, AdminWeb.gs); email tổng hợp không đọc.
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
  var notice = Number(cfg_('RESULT_NOTICE_AFTER_HOURS')) * 3600000, oldest = addDays_(toMidnight_(now), -ADMIN_NOT_COMPLETED_DAYS_);
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date)) return;
    var st = b.status, kind = '', extra = '';
    if (st === BOOKING_STATUS.PENDING_REASSIGN) kind = 'STUCK';
    else if (st === BOOKING_STATUS.TECH_ISSUE && !b.tech_decided_at) kind = 'TECH';
    else if (st === BOOKING_STATUS.NOT_COMPLETED && b.date >= oldest && !adminHandled_(b)) kind = 'NOT_COMPLETED';
    else if (st === BOOKING_STATUS.CONFIRMED && slotEnd_(b.date, b.slot) <= now) { kind = 'WAITING'; if (now.getTime() - slotEnd_(b.date, b.slot).getTime() >= notice) extra = ' · QUÁ HẠN'; }
    if (kind) add(kind, [b.booking_id, b.tutor_id, b.student_id], fmtDayVi_(b.date) + ' ' + b.slot + ' · ' + who(b.tutor_id) + ' · ' + who(b.student_id) + extra, { tab: 'BOOKINGS', row: b });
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

/** Khối "Việc cần xử lý": danh sách các mảnh HTML (mỗi việc một mảnh, để chia phần được). inMail: mã thông báo có ở phần sự kiện bên dưới. */
function digestTaskBlocks_(tasks, url, now, inMail) {
  if (!tasks.length) return [{ head: '', html: '<p><b>Việc cần xử lý: không có.</b></p>' }];
  var out = [{ head: '', html: '<h3 style="margin:8px 0 4px;font-size:16px">Việc cần xử lý (' + tasks.length + ')</h3>' }];
  var cut = now.getTime() - DIGEST_UNREAD_DETAIL_DAYS_ * 86400000, old = {}, oldCount = 0;
  tasks.forEach(function (x) {
    if (DIGEST_UNREAD_KINDS_[x.kind] && !inMail[x.notif] && x.time.getTime() < cut) { (old[x.kind] = old[x.kind] || {})[x.event] = (old[x.kind][x.event] || 0) + 1; oldCount++; return; }
    var def = DIGEST_TASKS_[x.kind], head = '<p style="margin:10px 0 2px"><b>' + esc_(def[0]) + '</b><br><span style="color:#63635d">' + esc_(def[1]) + '</span></p>';
    // Thông báo có đủ câu ở phần dưới của chính email này thì ở đây chỉ ghi tên sự kiện, không lặp cả câu.
    var text = x.notif ? (digestShortTime_(x.time) + ' · ' + (inMail[x.notif] ? contentText_('ad.ev.' + x.event, null, 'vi') + ' (chi tiết bên dưới)' : x.vi)) : x.vi;
    var link = x.codes.length ? digestLinks_(x.codes, url) : (url(x.notif) ? '<a href="' + esc_(url(x.notif)) + '">Mở thông báo</a>' : '');
    out.push({ head: head, group: x.kind, html: '<div style="margin:2px 0 2px 10px">• ' + esc_(text) + (link ? ' — ' + link : '') + '</div>' });
  });
  if (oldCount) out.push({ head: '', html: '<p style="margin:8px 0">Thêm ' + oldCount + ' thông báo chưa đọc cũ hơn ' + DIGEST_UNREAD_DETAIL_DAYS_ + ' ngày: ' +
    esc_([['CRITICAL', 'Khẩn'], ['WARNING', 'Cần xử lý']].filter(function (k) { return old[k[0]]; }).map(function (k) {
      return k[1] + ' (' + Object.keys(old[k[0]]).map(function (e) { return contentText_('ad.ev.' + e, null, 'vi') + ' ×' + old[k[0]][e]; }).join(', ') + ')';
    }).join('; ')) +
    '. <a href="' + esc_(rowLink_('NOTIFICATIONS')) + '">Mở tab NOTIFICATIONS</a>; đã xử lý hết thì bấm "Đã đọc hết" ở trang quản trị.</p>' });
  return out;
}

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
  return '<h3 style="margin:14px 0 4px;font-size:16px">Số liệu</h3><p style="margin:2px 0">Buổi học hôm nay: <b>' + lessons + '</b> (đã có kết quả ' + done + '). Sự kiện trong email này: <b>' + rows.length + '</b>.</p>' +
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
 * Việc không có thông báo riêng (DIGEST_LOG_COUNTED_), gộp từ ACTIVITY_LOG trong khoảng (from, to]: thư bị bỏ trước tiên, mỗi tutor
 * một dòng giờ tự mở, đóng (tính lần cuối của mỗi giờ), mỗi tab và người sửa một dòng số ô sửa tay, mỗi hành động khác một dòng.
 * Trả { blocks: mảnh HTML (rỗng nếu không có gì), loud: số việc đủ lý do để gửi thư }.
 */
function digestActivityBlocks_(from, to, url) {
  var slots = {}, edits = {}, dropped = [], acts = {}, loud = 0;
  table_('ACTIVITY_LOG').all().forEach(function (l) {
    var at = new Date(l.time).getTime();
    if (!(at > from && at <= to) || DIGEST_LOG_COUNTED_[l.action] === undefined) return;
    if (DIGEST_LOG_COUNTED_[l.action]) loud++;
    if (l.action === 'AVAIL_OPEN' || l.action === 'AVAIL_CLOSE') { if (!slots[l.entity_id] || at >= slots[l.entity_id].at) slots[l.entity_id] = { at: at, open: l.action === 'AVAIL_OPEN', actor: l.actor }; }
    else if (l.action === 'SHEET_EDIT') {
      var k = l.entity + '|' + l.actor, e = edits[k] || (edits[k] = { tab: l.entity, actor: l.actor, cells: 0, row: l._row }), m = String(l.detail).match(/^\S+ ×(\d+)/);
      e.cells += m ? Number(m[1]) : 1;
    }
    else if (l.action === 'MAIL_SKIPPED_LOW_QUOTA') dropped.push(digestJson_(l.detail));
    else {
      var a = acts[l.action] || (acts[l.action] = { n: 0, who: [], ids: [], sent: 0, failed: 0, row: l._row });
      a.n++;
      if (a.who.indexOf(l.actor) === -1) a.who.push(l.actor);
      String(l.entity_id || '').split(',').forEach(function (id) { if (id && a.ids.indexOf(id) === -1) a.ids.push(id); });
      if (l.action === 'MARKETING_SENT') { var d = digestJson_(l.detail); a.sent += Number(d.sent || 0); a.failed += Number(d.failed || 0); }
    }
  });
  var lines = [], per = {}, ids = Object.keys(slots), tutorOf = {};
  if (dropped.length) {
    var kinds = {}, to0 = [];
    dropped.forEach(function (d) { kinds[d.kind] = (kinds[d.kind] || 0) + 1; if (d.to && to0.indexOf(d.to) === -1) to0.push(d.to); });
    lines.push('<b style="color:#8a5300">Thư BỊ BỎ vì gần hết hạn mức gửi trong ngày (người nhận KHÔNG nhận được): ' + dropped.length + ' thư</b> · loại ' +
      esc_(Object.keys(kinds).map(function (k) { return k + ' ×' + kinds[k]; }).join(', ')) + ' · tới ' + esc_(digestList_(to0, 10)) + ' — <a href="' + esc_(rowLink_('MAIL_LOG')) + '">Mở MAIL_LOG</a>');
  }
  if (ids.length) table_('AVAILABILITY').all().forEach(function (a) { tutorOf[a.avail_id] = a.tutor_id; });
  ids.forEach(function (id) { var t = tutorOf[id] || slots[id].actor, p = per[t] || (per[t] = { open: 0, close: 0 }); p[slots[id].open ? 'open' : 'close']++; });
  Object.keys(per).sort().forEach(function (t) {
    var link = url(t);
    lines.push(esc_('Tutor ' + userName_(t) + ' tự đổi giờ dạy: mở ' + per[t].open + ' giờ, đóng ' + per[t].close + ' giờ') + ' — ' + (link ? '<a href="' + esc_(link) + '">' + esc_(t) + '</a> · ' : '') +
      '<a href="' + esc_(rowLink_('AVAILABILITY')) + '">Mở tab AVAILABILITY</a>');
  });
  Object.keys(edits).sort().forEach(function (k) {
    var e = edits[k];
    lines.push(esc_('Sửa tay trong Sheets · tab ' + e.tab + ' · ' + e.actor + ': ' + e.cells + ' ô') + ' — <a href="' + esc_(rowLink_('ACTIVITY_LOG', e.row)) + '">Mở ACTIVITY_LOG</a>');
  });
  Object.keys(acts).sort(function (x, y) { return (DIGEST_LOG_COUNTED_[y] ? 1 : 0) - (DIGEST_LOG_COUNTED_[x] ? 1 : 0) || (x < y ? -1 : 1); }).forEach(function (k) {
    var a = acts[k], codes = a.ids.slice(0, 10).map(function (c) { var u = url(c); return u ? '<a href="' + esc_(u) + '">' + esc_(c) + '</a>' : esc_(c); }).join(' · ');
    lines.push(esc_(contentText_('ad.act.' + k, null, 'vi') + ': ' + a.n + ' lần' + (k === 'MARKETING_SENT' ? ' (đã gửi ' + a.sent + ', lỗi ' + a.failed + ')' : '') + ' · bởi ' + digestList_(a.who, 3)) +
      (codes ? ' · ' + codes + (a.ids.length > 10 ? ' (+' + (a.ids.length - 10) + ')' : '') : '') + ' — <a href="' + esc_(rowLink_('ACTIVITY_LOG', a.row)) + '">Mở ACTIVITY_LOG</a>');
  });
  var blocks = lines.map(function (x, i) { return { head: '<h3 style="margin:14px 0 4px;font-size:15px">Hoạt động khác</h3>', group: 'ACTIVITY', mark: i === lines.length - 1, html: '<div style="margin:2px 0 2px 10px">• ' + x + '</div>' }; });
  return { blocks: blocks, loud: loud };
}

/** Mảnh HTML của mọi sự kiện theo nhóm, trong nhóm theo giờ. */
function digestEventBlocks_(rows, url, full) {
  var groups = DIGEST_GROUPS_.map(function () { return []; }), other = DIGEST_GROUPS_.length - 1;
  rows.forEach(function (n) {
    var g = other;
    DIGEST_GROUPS_.forEach(function (x, i) { if (x[2].indexOf(n.event) !== -1) g = i; });
    groups[g].push(n);
  });
  var out = [];
  groups.forEach(function (list, i) {
    if (!list.length) return;
    list.sort(function (a, b) { return (new Date(a.time) - new Date(b.time)) || (a.notif_id < b.notif_id ? -1 : 1); });
    var head = '<h3 style="margin:14px 0 4px;font-size:15px">' + esc_(DIGEST_GROUPS_[i][0] + ' · ' + DIGEST_GROUPS_[i][1]) + ' (' + list.length + ')</h3>';
    list.forEach(function (n) { out.push({ head: head, group: 'E' + i, event: n, html: digestEventHtml_(n, url, full) }); });
  });
  return out;
}

/**
 * Hàm thuần: xếp các mảnh { head, group, html, event } vào các phần không quá limit byte, không bỏ mảnh nào. Tiêu đề nhóm lặp lại
 * khi nhóm vắt sang phần sau. Trả [{ summary, table, events }] (việc chờ và số liệu vào summary, sự kiện vào table).
 */
function digestPack_(blocks, limit) {
  var parts = [], cur = null, open = null, size = 0;
  var fresh = function () { cur = { summary: '', table: '', events: [] }; parts.push(cur); open = null; size = 0; };
  var close = function () { if (open && open.charAt(0) === 'E') cur.table += '</table>'; open = null; };
  fresh();
  blocks.forEach(function (b) {
    var head = b.group && b.group === open ? '' : (b.head || '');
    var add = head + b.html, n = utf8Len_(add) + (head ? 200 : 0);   // 200: thẻ mở và đóng bảng
    if (size && size + n > limit) { close(); fresh(); head = b.head || ''; add = head + b.html; n = utf8Len_(add) + (head ? 200 : 0); }
    if (b.event) {
      if (b.group !== open) { close(); cur.table += head + DIGEST_TABLE_OPEN_; open = b.group; }
      cur.table += b.html; cur.events.push(b.event);
    } else { close(); cur.summary += add; open = b.group || null; }
    if (b.mark) cur.mark = true;
    size += n;
  });
  close();
  return parts;
}

/**
 * Gửi email tổng hợp nếu đến hạn. Gọi trong khoá (hourlyJob). drained: khoá hàng chờ nhật ký lượt này đã ghi. Trả số sự kiện đã gửi, hoặc null nếu không có lượt nào đến hạn.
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
  var t = table_('NOTIFICATIONS');
  var rows = t.filter(function (n) { var at = new Date(n.time).getTime(); return n.notif_id && !n.digest_at && !(at < floor) && !(at > now.getTime()); });
  var loud = rows.some(function (n) { return !(n.level === NOTIFY_LEVEL.INFO && DIGEST_QUIET_EVENTS_[n.event]); });
  // Việc chờ cũ mà không có sự kiện mới chỉ gửi ở lượt cuối ngày (không nhắc hai lần một ngày); thông báo chưa đọc không phải
  // việc chờ thật, một mình không làm gửi thư (D9).
  var tasks = loud || slot.last ? adminPendingTasks_(now) : [];
  var url = codeLinker_(), inMail = {};
  rows.forEach(function (n) { inMail[n.notif_id] = true; });
  var logAt = Number(props.getProperty('DIGEST_LOG_AT')), cut = digestLogCutoff_(now, drained);
  var activity = digestActivityBlocks_(logAt > floor && logAt <= now.getTime() ? logAt : floor, cut, url);
  if (!loud && !activity.loud && !tasks.some(function (x) { return !DIGEST_UNREAD_KINDS_[x.kind]; })) { props.setProperty(doneKey, '1'); return 0; }
  // Lượt trưa gửi chỉ vì nhật ký thì vẫn kèm việc đang chờ.
  if (!loud && !slot.last) tasks = adminPendingTasks_(now);

  var top = digestTaskBlocks_(tasks, url, now, inMail).concat([{ head: '', html: digestStatsHtml_(rows, now) }], activity.blocks);
  var parts = digestPack_(top.concat(digestEventBlocks_(rows, url, true)), DIGEST_PART_BYTES_);
  if (parts.length > 1) parts = digestPack_(top.concat(digestEventBlocks_(rows, url, false)), DIGEST_PART_BYTES_);   // rút gọn trước khi chia

  var sent = 0, period = DIGEST_SLOTS_[slot.key];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i], label = parts.length > 1 ? ' · phần ' + (i + 1) + '/' + parts.length : '';
    var note = label ? '<p><b>Phần ' + (i + 1) + '/' + parts.length + '</b>: email dài được chia phần, mỗi sự kiện chỉ nằm ở một phần.</p>' : '';
    var ok = sendTpl_('ADMIN_DIGEST', adminEmails_().join(','), { date: fmtDate_(now) + label, count: rows.length + activity.loud, todo_count: tasks.length, period: period.vi, period_en: period.en,
      summary_html: note + p.summary, table_html: p.table, sheet_link: rowLink_('NOTIFICATIONS') }, { kind: 'ADMIN_DIGEST' });
    if (!ok) return sent;   // phần chưa gửi giữ nguyên digest_at trống; không ghi DONE: giờ sau gửi lại
    setColumnForRows_(t, 'digest_at', p.events, now);
    sent += p.events.length;
    if (p.mark) props.setProperty('DIGEST_LOG_AT', String(cut));   // phần gộp đã đi: không nhắc lại dù phần sau gửi hỏng
  }
  props.setProperty(doneKey, '1');
  return sent;
}
