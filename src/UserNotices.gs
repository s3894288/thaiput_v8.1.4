/**
 * UserNotices.gs · Mục Thông báo của học viên, tutor và việc xoá lời nhắc đã xong (8.2.0, hợp đồng mục 4, D6, D11)
 *
 * Nguồn: tab NOTIFICATIONS, chỉ dòng của người đang đăng nhập (student_id, tutor_id) và sự kiện cho phép theo vai trò.
 * Không bao giờ gửi cột message (viết cho admin): trang dựng câu từ key un.<EVENT> với vars lấy từ buổi, gói của chính người đó.
 */

/** Sự kiện mỗi vai trò được thấy: [mức ưu tiên (high, normal, low), biểu tượng]. */
var USER_NOTICE_EVENTS_ = {
  STUDENT: {
    BOOKED: ['low', 'calendar'], STUDENT_CANCELLED: ['low', 'cancel'], ADMIN_CANCELLED: ['high', 'cancel'], TUTOR_CANCELLED: ['high', 'cancel'], REASSIGNED: ['high', 'swap'],
    RESULT_COMPLETED: ['low', 'check'], RESULT_STUDENT_ABSENT: ['normal', 'alert'], RESULT_TUTOR_ABSENT: ['normal', 'alert'], RESULT_TECH_ISSUE: ['normal', 'alert'], TUTOR_ABSENT: ['normal', 'alert'],
    ADMIN_RESULT: ['normal', 'check'], TECH_FAULT_SET: ['low', 'check'], RESULT_AUTO_DONE: ['low', 'check'],
    STUDENT_REPORT: ['low', 'alert'], STUDENT_APPEAL: ['low', 'alert'], DISPUTE_OPENED: ['normal', 'alert'], DISPUTE_CLOSED: ['normal', 'check'],
    REG_APPROVED: ['normal', 'package'], PACKAGE_STATUS: ['low', 'package'], COMP_EXTENDED: ['normal', 'package'], COMP_RETRACTED: ['normal', 'package'], STUDENT_SUSPENSION: ['high', 'alert']
  },
  TUTOR: {
    RESULT_OVERDUE: ['high', 'alert'], RESULT_AUTO_DONE: ['high', 'alert'], BOOKED: ['normal', 'calendar'], STUDENT_CANCELLED: ['normal', 'cancel'],
    ADMIN_CANCELLED: ['high', 'cancel'], TUTOR_CANCELLED: ['normal', 'cancel'], REASSIGNED: ['high', 'swap'],
    RESULT_COMPLETED: ['low', 'check'], RESULT_STUDENT_ABSENT: ['low', 'check'], RESULT_TUTOR_ABSENT: ['normal', 'alert'], RESULT_TECH_ISSUE: ['low', 'check'], TUTOR_ABSENT: ['normal', 'alert'],
    ADMIN_RESULT: ['normal', 'check'], TECH_FAULT_SET: ['low', 'check'],
    STUDENT_REPORT: ['high', 'alert'], STUDENT_APPEAL: ['normal', 'alert'], DISPUTE_OPENED: ['normal', 'alert'], DISPUTE_CLOSED: ['normal', 'check'],
    TUTOR_CANCEL_REQUEST: ['low', 'calendar'], TUTOR_CANCEL_DECIDED: ['normal', 'calendar'], TUTOR_CANCEL_AUTO_REJECTED: ['normal', 'calendar'], SLOTS_ADMIN: ['low', 'calendar']
  }
};
/** Sự kiện kết quả: buổi còn tranh chấp thì chỉ nói "đang xem xét", không nói kết quả. */
var USER_NOTICE_RESULTS_ = ['RESULT_COMPLETED', 'RESULT_STUDENT_ABSENT', 'RESULT_TUTOR_ABSENT', 'RESULT_TECH_ISSUE', 'TUTOR_ABSENT', 'ADMIN_RESULT', 'TECH_FAULT_SET'];

function noticeIds_(cell) { return String(cell || '').split(',').map(function (x) { return x.trim(); }).filter(String); }

/**
 * Hàm thuần: danh sách thông báo của một người, việc cần làm lên đầu rồi mới tới mới nhất.
 * d: { notifications, bookings, availability, packages (dòng STUDENT_PACKAGES), defs (gói theo mã), registrations, names (mã → tên) }.
 */
function userNotices_(user, d, since) {
  var role = user.role, me = user.user_id, events = USER_NOTICE_EVENTS_[role] || {}, out = [], seen = {};
  var byKey = function (rows, key) { var m = {}; rows.forEach(function (r) { m[r[key]] = r; }); return m; };
  var bookings = byKey(d.bookings.filter(function (b) { return !isIdCopy_(b); }), 'booking_id'), slots = byKey(d.availability, 'avail_id'), packages = byKey(d.packages, 'sp_id'), regs = byKey(d.registrations, 'reg_id');
  var mineCol = role === 'TUTOR' ? 'tutor_id' : 'student_id';
  var partner = function (b) { return d.names[role === 'TUTOR' ? b.student_id : b.tutor_id] || ''; };
  var lesson = function (b) { return { date: dateKey_(b.date), slot: b.slot, name: partner(b) }; };
  var pkg = function (code) { var def = d.defs[code] || {}; return { package: def.name || code || '', package_en: def.name_en || def.name || code || '' }; };
  var add = function (n, event, vars, extra) {
    var rule = events[n.event];
    out.push(Object.assign({ id: n.notif_id, time: new Date(n.time).getTime(), level: rule[0], icon: rule[1], key: 'un.' + event, vars: vars, bookingId: '', action: '' }, extra || {}));
  };

  d.notifications.forEach(function (n) {
    if (!events[n.event] || !n.time) return;
    var recent = new Date(n.time) >= since;
    if (noticeIds_(n[mineCol]).indexOf(me) === -1) return;
    if (n.event === 'RESULT_OVERDUE') {
      var due = bookings[n.entity_id];
      if (seen[n.entity_id] || !overdueLive_(due) || due.tutor_id !== me || !(due.date instanceof Date)) return;
      seen[n.entity_id] = true;
      return add(n, n.event, lesson(due), { bookingId: n.entity_id, row: seenKey_('BOOKINGS', due), action: 'CONFIRM_RESULT' });
    }
    if (!recent) return;
    if (n.entity === 'BOOKING') {
      var mine = noticeIds_(n.entity_id).map(function (id) { return bookings[id]; })
        .filter(function (b) { return b && b.date instanceof Date && (role === 'TUTOR' || b.student_id === me); })
        .sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot); });
      // Buổi đặt nhiều tutor: tutor chỉ đếm buổi của mình.
      if (n.event === 'BOOKED') mine = mine.filter(function (b) { return b[mineCol] === me; });
      if (!mine.length) return;
      var b = mine[0], event = n.event;
      // Hết hạn chọn kết quả: admin đổi kết quả rồi thì câu cũ thôi đúng. D5: học viên chỉ thấy "Hoàn thành", không thấy chuyện lương.
      if (event === 'RESULT_AUTO_DONE') { if (!isAutoDone_(b)) return; if (role === 'STUDENT') event = 'RESULT_COMPLETED'; }
      var disputed = b.dispute === DISPUTE.OPEN && USER_NOTICE_RESULTS_.indexOf(n.event) !== -1;
      var vars = lesson(b); if (n.event === 'BOOKED') vars.count = mine.length;
      var cancelled = role === 'STUDENT' && (n.event === 'ADMIN_CANCELLED' || n.event === 'TUTOR_CANCELLED');
      return add(n, disputed ? 'DISPUTED' : event, vars, { bookingId: b.booking_id, action: cancelled ? 'BOOK' : '' });
    }
    if (n.entity === 'AVAILABILITY') {
      var a = slots[n.entity_id];
      return a && a.date instanceof Date ? add(n, n.event, { date: dateKey_(a.date), slot: a.slot }) : undefined;
    }
    if (n.entity === 'STUDENT_PACKAGE') { var sp = packages[n.entity_id]; return sp && sp.student_id === me ? add(n, n.event, pkg(sp.package_code)) : undefined; }
    if (n.entity === 'REGISTRATION') return add(n, n.event, pkg((regs[n.entity_id] || {}).package_code));
    add(n, n.event, {});
  });
  var urgent = function (x) { return x.action === 'CONFIRM_RESULT' ? 1 : 0; };
  return out.sort(function (a, b) { return urgent(b) - urgent(a) || b.time - a.time || String(b.id).localeCompare(String(a.id)); });
}

/** Chưa từng mở mục Thông báo (ngay sau nâng cấp): chỉ tính là chưa đọc những gì trong chừng này ngày. */
var NOTICE_UNSEEN_DAYS_ = 3;
/**
 * Hàm thuần: gắn unread (true/false) cho từng thông báo, trả số chưa đọc. seenAt: mốc đã xem (mili giây), 0 = chưa từng xem.
 * Chưa từng xem: chỉ thông báo mới trong NOTICE_UNSEEN_DAYS_ ngày, cộng lời nhắc ưu tiên cao còn mở (còn buổi chờ xác nhận).
 */
function markUnread_(items, seenAt, now) {
  var from = seenAt || now - NOTICE_UNSEEN_DAYS_ * 86400000;
  return items.filter(function (x) {
    x.unread = x.time > from || (!seenAt && x.level === 'high' && x.action === 'CONFIRM_RESULT');
    return x.unread;
  }).length;
}

/** data: { items: [{ id, time, level: high|normal|low, icon, key, vars, bookingId, action, unread }], unread, more }. */
function apiMyNotices(token, offset) {
  return apiWrap_('apiMyNotices', function () {
    var u = requireRole_(token, null);
    if (u.role !== 'STUDENT' && u.role !== 'TUTOR') return { ok: false, reason: REASONS.FORBIDDEN };
    var names = {}; table_('USERS').all().forEach(function (x) { names[x.user_id] = x.name; });
    var all = userNotices_(u, { notifications: table_('NOTIFICATIONS').all(), bookings: table_('BOOKINGS').all(), availability: table_('AVAILABILITY').all(),
      packages: table_('STUDENT_PACKAGES').all(), registrations: table_('REGISTRATIONS').all(), defs: pkgDefs_(), names: names },
      addDays_(toMidnight_(getNow_()), -Number(cfg_('HISTORY_SHOW_DAYS'))));
    var from = Math.max(0, Math.floor(Number(offset) || 0)), size = Math.max(1, Number(cfg_('HISTORY_PAGE')) || 30);
    var me = userById_(u.user_id), seenAt = me && me.notif_seen_at ? new Date(me.notif_seen_at).getTime() : 0;
    var unread = markUnread_(all, seenAt, getNow_().getTime());
    return { ok: true, data: { items: all.slice(from, from + size), unread: unread, more: all.length > from + size } };
  });
}

/** Đánh dấu đã xem (USERS.notif_seen_at). */
function apiMyNoticesSeen(token, rid) {
  return apiWrap_('apiMyNoticesSeen', function () {
    var u = requireRole_(token, null);
    if (u.role !== 'STUDENT' && u.role !== 'TUTOR') return { ok: false, reason: REASONS.FORBIDDEN };
    return idem_(u.user_id + '|noticesSeen', rid, function () {
      withLock_(function () { var t = table_('USERS'); t.update(t.byId(u.user_id), { notif_seen_at: getNow_() }); });
      return { ok: true, data: {} };
    });
  });
}

/**
 * Job mỗi giờ, trong withLock_: xoá lời nhắc xác nhận (RESULT_OVERDUE) của buổi đã có kết quả, và dòng nhắc thừa của cùng một buổi
 * (D11: vết còn ở nhật ký). Trả số dòng đã xoá.
 */
function purgeSettledNoticesInLock_(now) {
  var isReminder = function (n) { return n.event === 'RESULT_OVERDUE'; };
  var reminders = table_('NOTIFICATIONS').filter(isReminder);
  if (!reminders.length) return 0;
  var bookings = {}; table_('BOOKINGS').all().forEach(function (b) { bookings[b.booking_id] = b; });
  var drop = {}, live = {}, any = false;
  reminders.forEach(function (n) {
    if (overdueLive_(bookings[n.entity_id]) && !live[n.entity_id]) live[n.entity_id] = true;
    else { drop[n.notif_id] = true; any = true; }
  });
  if (!any) return 0;
  var removed = [], n = purgeRows_('NOTIFICATIONS', function (r) { return !(isReminder(r) && drop[r.notif_id]); }, { removed: removed });
  bumpIdFloor_('NOTIFICATIONS', removed);   // không cấp lại mã đã xoá
  return n;
}
