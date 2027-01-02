/**
 * AdminOps.gs · Thao tác của admin (v8, brief mục 13, câu 7, 25, 28)
 *
 * Đây là lớp dịch vụ. Menu và dropdown trên Sheets (Admin.gs, chunk 3) chỉ gọi các hàm ở đây.
 * actor luôn là email admin để ACTIVITY_LOG ghi đúng người làm.
 */

/** Tạm khoá học viên (câu 7): chặn đặt lịch, ghi mốc để cộng bù ngày khi mở khoá. */
function suspendStudent_(studentId, actor) {
  return withLock_(function () {
    var u = userById_(studentId);
    if (!u || u.role !== 'STUDENT') return { ok: false, reason: REASONS.NOT_FOUND };
    if (u.status === USER_STATUS.SUSPENDED) return { ok: true, already: true };
    var today = toMidnight_(getNow_()), defs = pkgDefs_();
    table_('USERS').update(u, { status: USER_STATUS.SUSPENDED });
    studentPackages_(studentId).forEach(function (sp) {
      var d = defs[sp.package_code];
      if (d && d.type !== 'SESSIONS' && sp.status !== PKG_STATUS.EXPIRED) table_('STUDENT_PACKAGES').update(sp, { suspend_started_at: today });
    });
    logActivity_(actor, 'STUDENT_SUSPENDED', 'USER', studentId, '');
    noteSuspension_(u, actor, true);
    return { ok: true };
  });
}

/** Mở khoá: cộng số ngày bị khoá vào hạn gói (câu 7, B14). */
function unsuspendStudent_(studentId, actor) {
  return withLock_(function () {
    var u = userById_(studentId);
    if (!u || u.status !== USER_STATUS.SUSPENDED) return { ok: false, reason: REASONS.INVALID_INPUT };
    var today = toMidnight_(getNow_()), defs = pkgDefs_(), t = table_('STUDENT_PACKAGES');
    studentPackages_(studentId).forEach(function (sp) {
      var d = defs[sp.package_code];
      if (!d || !sp.suspend_started_at) return;
      var patch = pkgUnsuspendPatch_(sp, d, toMidnight_(new Date(sp.suspend_started_at)), today) || {};
      patch.suspend_started_at = '';
      t.update(sp, patch);
    });
    table_('USERS').update(u, { status: USER_STATUS.ACTIVE });
    // Chunk 5M: tính lại ngay (gói chuyển trạng thái trong lúc khoá, khoá ngày bắt đầu); chạy lại không cộng thêm.
    recomputeStudentPackages_(studentId, actor);
    logActivity_(actor, 'STUDENT_UNSUSPENDED', 'USER', studentId, '');
    noteSuspension_(u, actor, false);
    return { ok: true };
  });
}

/**
 * Hậu quả của việc admin huỷ buổi b tại thời điểm when: 'stuck' (chưa có tutor: lỗi phía trường), 'late' (qua hạn huỷ, học viên
 * bị trừ lượt) hay 'now'. Trang quản trị hiện đúng loại này và lúc huỷ tính lại bằng cùng hàm (BL228).
 */
function adminCancelKind_(b, when) {
  if (b.status === BOOKING_STATUS.PENDING_REASSIGN) return 'stuck';
  return when < cancelDeadline_(b.date) ? 'now' : 'late';
}
/**
 * Admin huỷ một booking (Q5, BL46, chunk 5M). Một lựa chọn, hệ thống xét thời điểm admin chọn (at, mặc định bây giờ):
 *   trước CANCEL_CUTOFF_HOUR hôm trước buổi học: CANCELLED_ADMIN (lỗi phía trường, học viên được bù);
 *   từ mốc đó trở đi: CANCELLED_LATE (học viên xin huỷ muộn: trừ lượt như câu 12, không cộng ngày).
 * at là giờ của sự kiện sửa ô (onEdit) hoặc lúc gọi API, không phải lúc lấy được khoá: chọn 14:59:50 thì tính là trước hạn.
 */
function adminCancelBooking_(bookingId, actor, reason, at) {
  var when = at instanceof Date ? at : getNow_();
  return withLock_(function () {
    var b = table_('BOOKINGS').byId(bookingId);
    if (!b) return { ok: false, reason: REASONS.NOT_FOUND };
    if (b.status !== BOOKING_STATUS.CONFIRMED && b.status !== BOOKING_STATUS.PENDING_REASSIGN) return { ok: false, reason: REASONS.INVALID_INPUT };
    // 5N (soát): buổi kẹt Chờ đổi tutor là lỗi phía trường (chưa có tutor dạy): luôn CANCELLED_ADMIN (được bù), không xét mốc huỷ muộn.
    var late = adminCancelKind_(b, when) === 'late', st = late ? BOOKING_STATUS.CANCELLED_LATE : BOOKING_STATUS.CANCELLED_ADMIN;
    cancelBookingInternal_(b, st, actor, reason || 'Admin huỷ', 'ADMIN');
    return { ok: true, status: st, late: late };
  });
}

/**
 * Admin đổi tutor. tutorId trống: hệ thống tự chọn theo luật; có tutorId: dùng đúng người đó nếu rảnh. Chặn sau giờ bắt đầu (5M).
 * 5N (soát): nhận cả buổi kẹt Chờ đổi tutor (PENDING_REASSIGN), đúng việc thư báo REASSIGN_STUCK bảo admin làm.
 */
function adminReassignBooking_(bookingId, actor, tutorId) {
  return withLock_(function () {
    var b = table_('BOOKINGS').byId(bookingId);
    if (!b || (b.status !== BOOKING_STATUS.CONFIRMED && b.status !== BOOKING_STATUS.PENDING_REASSIGN)) return { ok: false, reason: b ? REASONS.INVALID_INPUT : REASONS.NOT_FOUND };
    if (!(getNow_() < slotStart_(b.date, b.slot))) return { ok: false, reason: REASONS.SLOT_STARTED };
    return reassignBookingInLock_(b, [b.tutor_id], actor, 'ADMIN', tutorId || null);
  });
}

/** Buổi đã có kết quả: admin đổi được sang kết quả khác, sau khi xác nhận lần hai (8.1.14; trước đó chỉ đổi được thành Vắng tutor). */
var RESULT_OVERWRITE_ = ['COMPLETED', 'STUDENT_ABSENT', 'TECH_ISSUE', 'TUTOR_ABSENT'];
/**
 * 8.2.2 (E5): chọn lại đúng kết quả đang có = giữ nguyên: không đổi trạng thái, lương theo luật hay gói; ghi admin đã xem
 * (admin_done_at) và đóng xem xét nếu đang mở. Buổi đã xem rồi mà không xem xét thì không còn gì để làm. Gọi trong withLock_.
 */
function keepResultInLock_(b, actor) {
  var t = table_('BOOKINGS'), disputed = b.dispute === DISPUTE.OPEN;
  if (adminHandled_(b)) return { ok: false, reason: REASONS.INVALID_INPUT };
  logActivity_(actor, 'ADMIN_MARK_DONE', 'BOOKING', b.booking_id, { status: b.status });
  t.update(b, Object.assign(disputeClosePatch_(b), 'admin_done_at' in t.colIndex ? { admin_done_at: getNow_() } : {}));
  if (disputed) disputeClosed_(b, actor);
  // E17: buổi tự hoàn thành giữ nguyên thì tutor vẫn không lương: câu trả lời phải nói ra và chỉ cách trả lương.
  return isAutoDone_(b) ? { ok: true, unpaidKept: true } : { ok: true };
}
/** Buổi kỹ thuật đổi sang kết quả khác: xoá lỗi đã chọn, để dấu cũ không quyết lương nếu sau này lại thành buổi kỹ thuật. */
function resultReset_(b) {
  if (b.status !== BOOKING_STATUS.TECH_ISSUE) return {};
  var out = { payroll_override: false };
  if ('tech_fault' in table_('BOOKINGS').colIndex) { out.tech_fault = ''; out.tech_decided_at = ''; }
  return out;
}
/**
 * Đánh dấu Vắng tutor (câu 28): không trừ buổi học viên, không tính lương, học viên được bù (5M).
 * Chỉ sau giờ bắt đầu buổi. Buổi đã có kết quả (Hoàn thành, Vắng học viên, Kỹ thuật) phải có opts.confirm, không thì trả NEED_CONFIRM.
 */
function adminMarkTutorAbsent_(bookingId, actor, opts) {
  opts = opts || {};
  return withLock_(function () {
    var b = table_('BOOKINGS').byId(bookingId);
    if (!b) return { ok: false, reason: REASONS.NOT_FOUND };
    var disputed = b.dispute === DISPUTE.OPEN;
    if (/^CANCELLED/.test(b.status)) return { ok: false, reason: REASONS.INVALID_INPUT };
    if (b.status === BOOKING_STATUS.TUTOR_ABSENT) return keepResultInLock_(b, actor);
    if (getNow_() < slotStart_(b.date, b.slot)) return { ok: false, reason: REASONS.TOO_EARLY };
    if (RESULT_OVERWRITE_.indexOf(String(b.status)) !== -1 && !opts.confirm) return { ok: false, reason: 'NEED_CONFIRM', status: b.status };
    var prev = b.status;
    table_('BOOKINGS').update(b, Object.assign(resultReset_(b), disputeClosePatch_(b), { status: BOOKING_STATUS.TUTOR_ABSENT, result_at: getNow_(), result_by: actor }));
    recomputeStudentPackages_(b.student_id, actor, { restart: bookingId });
    overdueSettled_(bookingId);
    logActivity_(actor, 'TUTOR_ABSENT', 'BOOKING', bookingId, prev === BOOKING_STATUS.CONFIRMED ? '' : { from: prev });
    var redo = RESULT_OVERWRITE_.indexOf(String(prev)) !== -1;
    noteBookingAct_('TUTOR_ABSENT', b, actor, redo ? 'đổi kết quả từ ' + (BOOKING_STATUS_VI[prev] || prev) + ' sang Vắng tutor' : 'ghi Vắng tutor', redo ? 'changed the result from ' + (BOOKING_STATUS_EN_[prev] || prev) + ' to Tutor no-show / tech issue' : 'marked the lesson as Tutor no-show / tech issue');
    if (disputed) disputeClosed_(b, actor);
    return { ok: true };
  });
}

/** Thông báo "<người> <việc> cho buổi <mã> (ngày giờ, tutor, học viên)" (8.1.11). */
function noteBookingAct_(event, b, actor, vi, en) {
  note_(event, actor, function () {
    var who = actorName_(actor), tail = ', ' + personRef_(b.tutor_id) + ', ' + personRef_(b.student_id) + ')';
    return { student_id: b.student_id, tutor_id: b.tutor_id, entity: 'BOOKING', entity_id: b.booking_id, link: rowLink_('BOOKINGS', b._row),
      message: who + ' ' + vi + ' cho buổi ' + b.booking_id + ' (' + fmtDayVi_(b.date) + ' ' + b.slot + tail,
      message_en: who + ' ' + en + ' for lesson ' + b.booking_id + ' (' + fmtDayEn_(b.date) + ' ' + b.slot + tail };
  });
}

function noteSuspension_(u, actor, on) {
  note_('STUDENT_SUSPENSION', actor, function () {
    var who = actorName_(actor);
    return { student_id: u.user_id, entity: 'USER', entity_id: u.user_id, link: rowLink_('USERS', u._row),
      message: who + (on ? ' tạm khoá ' : ' mở khoá ') + u.name + ' (' + u.user_id + ')', message_en: who + (on ? ' put on hold ' : ' reactivated ') + u.name + ' (' + u.user_id + ')' };
  });
}

/** Tài khoản tutor hoặc admin được thêm, khoá, mở khoá (8.1.11). */
function noteAccount_(userId, actor, vi, en) {
  note_('USER_ACCOUNT', actor, function () {
    var u = userById_(userId) || {}, who = actorName_(actor), label = (u.name || userId) + ' (' + userId + ', ' + (u.role || '') + ')';
    return { tutor_id: u.role === 'TUTOR' ? userId : '', entity: 'USER', entity_id: userId, link: rowLink_('USERS', u._row),
      message: who + ' ' + vi + ' ' + label, message_en: who + ' ' + en + ' ' + label };
  });
}
