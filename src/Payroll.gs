/**
 * Payroll.gs · Chi tiết chấm công từng buổi để làm payslip và đối chiếu (8.1.11)
 *
 * payrollLines_ là hàm thuần (luật 7): nhận dữ liệu đã đọc, trả từng buổi kèm mã lý do và câu vi, en. Dùng chung cho tab
 * REPORT_MONTH (mục "Buổi đặc biệt"), trang quản trị và xuất dữ liệu thô (payrollFor_).
 * KHÔNG có luật lương riêng ở đây: số lượt tính lương của một buổi lấy từ countPayroll_ (payUnits_), nên tổng các dòng luôn
 * bằng bảng tổng. Thông tin tutor cũ, người quyết, thời điểm chỉ lấy từ BOOKINGS, AVAILABILITY, ACTIVITY_LOG; không có thì ghi
 * "không còn nhật ký" hoặc "không ghi", không đoán.
 */

/** Loại lỗi: [vi, en]. */
var PAY_FAULTS_ = {
  NONE: ['', ''], OBJECTIVE: ['Khách quan', 'No one\'s fault'], TUTOR: ['Chủ quan của tutor', 'Tutor\'s side'], STUDENT: ['Của học viên', 'Student\'s side'],
  SCHOOL: ['Phía trường', 'Our side'], UNKNOWN: ['Chưa xác định', 'Unclear']
};

/** Mã lý do: [loại lỗi, câu vi, câu en]. {x} được thay bằng dữ liệu của buổi. */
var PAY_REASONS_ = {
  COMPLETED: ['NONE', 'Buổi hoàn thành.', 'Lesson completed.'],
  STUDENT_ABSENT: ['STUDENT', 'Học viên vắng, vẫn trừ lượt.', 'Student no-show / tech issue. It still uses 1 lesson credit.'],
  TUTOR_ABSENT: ['TUTOR', 'Tutor vắng, học viên được bù.', 'Tutor no-show / tech issue. The student gets a make-up lesson.'],
  TECH_OBJECTIVE: ['OBJECTIVE', 'Sự cố kỹ thuật, lỗi khách quan.', 'Tech issue, no one\'s fault.'],
  TECH_STUDENT: ['STUDENT', 'Sự cố kỹ thuật, lỗi phía học viên.', 'Tech issue on the student\'s side.'],
  TECH_TUTOR: ['TUTOR', 'Sự cố kỹ thuật, lỗi phía tutor.', 'Tech issue on the tutor\'s side.'],
  TECH_UNDECIDED: ['UNKNOWN', 'Sự cố kỹ thuật CHƯA chọn lỗi (đang tạm tính lỗi tutor): chọn lỗi trước khi chốt lương.', 'Tech issue, still to be decided (counts as the tutor\'s side for now). Decide before you close payroll.'],
  NOT_COMPLETED: ['TUTOR', 'Tutor không chọn kết quả đúng hạn. Nếu đã dạy thật, chọn "Hoàn thành".', 'The tutor didn\'t confirm the result in time. If the lesson did happen, choose "Hoàn thành".'],
  CANCELLED_LATE: ['STUDENT', 'Học viên huỷ muộn, trừ lượt. Lý do ghi: {reason}.', 'Late cancellation by the student. It still uses 1 lesson credit. Reason given: {reason}.'],
  // Chỉ admin huỷ được sau hạn huỷ (adminCancelBooking_): dữ liệu không nói lỗi của ai.
  CANCELLED_LATE_ADMIN: ['UNKNOWN', 'Admin huỷ sau hạn huỷ hôm trước nên tính Huỷ muộn: trừ lượt, không cộng ngày. Lý do ghi: {reason}.', 'Cancelled by admin after the cut-off the day before, so it counts as a late cancellation: uses 1 lesson credit, no extra days. Reason given: {reason}.'],
  CANCELLED_LATE_UNKNOWN: ['UNKNOWN', 'Huỷ muộn, trừ lượt; không còn nhật ký người huỷ. Lý do ghi: {reason}.', 'Late cancellation. It still uses 1 lesson credit. The log no longer shows who cancelled. Reason given: {reason}.'],
  CANCELLED_ADMIN: ['SCHOOL', 'Admin huỷ. Lý do ghi: {reason}.', 'Cancelled by admin. Reason given: {reason}.'],
  CANCELLED_STUDENT: ['STUDENT', 'Học viên huỷ đúng hạn.', 'Cancelled by the student before the cut-off.'],
  CANCELLED_TUTOR_REQUEST: ['TUTOR', 'Mất buổi do tutor xin huỷ (admin duyệt), không có người dạy thay hoặc admin chọn không dạy thay.', 'Lost because the tutor asked to cancel (approved) and there was no cover.'],
  CANCELLED_TUTOR_LOCK: ['SCHOOL', 'Buổi huỷ vì tài khoản tutor bị khoá và không có người dạy thay.', 'Cancelled because the tutor\'s account was disabled and no one could cover.'],
  CANCELLED_TUTOR_OTHER: ['UNKNOWN', 'Huỷ vì không có tutor dạy (lý do ghi: {reason}); không thấy yêu cầu xin huỷ của tutor, admin kiểm lại.', 'Cancelled because there was no tutor (reason given: {reason}). We couldn\'t find a cancellation request from the tutor, so please check.'],
  DISPUTED: ['UNKNOWN', 'Đang xem xét: học viên và tutor ghi khác nhau, tạm giữ lương buổi này tới khi admin quyết định.', 'Under review. The student and tutor disagree, so pay is on hold until you decide.'],
  AUTO_DONE: ['TUTOR', 'Hoàn thành, không lương: tutor không cập nhật kết quả buổi học đúng hạn.', 'Completed, unpaid: the tutor didn\'t confirm the result in time.'],
  WAITING_RESULT: ['UNKNOWN', 'Đã tới giờ học nhưng CHƯA có kết quả: chưa nên chốt lương.', 'This lesson has NO result yet, so don\'t close payroll.'],
  UPCOMING: ['NONE', 'Chưa tới giờ học.', 'Hasn\'t started yet.'],
  PENDING_REASSIGN: ['UNKNOWN', 'Buổi đang chờ đổi tutor, chưa có ai dạy: xử lý trước khi chốt lương.', 'Still needs a tutor. Sort this out before you close payroll.'],
  REASSIGNED_REQUEST: ['TUTOR', 'Tutor xin huỷ (admin duyệt), buổi chuyển cho {to}. Tutor này không dạy.', 'The tutor asked to cancel (approved), so {to} took over. This tutor didn\'t teach.'],
  REASSIGNED_LOCK: ['SCHOOL', 'Tài khoản tutor bị khoá, buổi chuyển cho {to}. Tutor này không dạy.', 'The tutor\'s account was disabled, so {to} took over. This tutor didn\'t teach.'],
  REASSIGNED_ADMIN: ['SCHOOL', 'Admin đổi tutor (không thấy yêu cầu xin huỷ), buổi chuyển cho {to}. Tutor này không dạy.', 'Admin changed the tutor (no cancellation request found), so {to} took over. This tutor didn\'t teach.']
};

/** Trạng thái luôn vào mục "Buổi đặc biệt". */
var PAY_SPECIAL_STATUSES_ = ['STUDENT_ABSENT', 'TUTOR_ABSENT', 'TECH_ISSUE', 'NOT_COMPLETED', 'CANCELLED_LATE', 'CANCELLED_ADMIN', 'CANCELLED_TUTOR', 'PENDING_REASSIGN'];
/** Mã lý do còn treo: buổi chưa nên chốt lương. */
var PAY_HOLD_CODES_ = ['WAITING_RESULT', 'PENDING_REASSIGN', 'DISPUTED'];
/** Hành động nhật ký ghi hay đổi kết quả, lỗi của buổi (để biết buổi tháng trước có bị đổi trong tháng này). */
var PAY_RESULT_LOGS_ = ['ADMIN_RESULT', 'TUTOR_ABSENT', 'TECH_FAULT', 'SESSION_RESULT', 'RESULT_NOT_COMPLETED', 'RESULT_AUTO_DONE', 'STUDENT_REPORT', 'STUDENT_APPEAL', 'DISPUTE_OPENED', 'DISPUTE_CLOSED'];
/** Cột BOOKINGS mà sửa tay trong Sheets có thể đổi lương. */
var PAY_HAND_EDIT_COLS_ = ['status', 'tutor_id', 'tech_fault', 'payroll_override', 'date', 'slot', 'result_at', 'result_by', 'tech_decided_at', 'dispute'];

/**
 * Hàm thuần: phạm vi một dòng SHEET_EDIT của BOOKINGS. Chi tiết: "G2 (status): ..." (một ô), "G2:H4 ×6 (status,tutor_id) [BK000001-BK000003]: ..."
 * (nhiều ô, 8.1.11), "G2:G4 ×3: ..." (nhiều ô ghi trước 8.1.11: cột suy từ chữ cột, buổi suy theo số dòng).
 * Trả { cols: cột ảnh hưởng lương, multi, ids: mã buổi hoặc null khi không ghi, a1, r1, r2 }.
 */
function payEditScope_(detail) {
  var m = String(detail || '').match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?( ×\d+)?(?: \(([^)]*)\))?(?: \[([^\]]*)\])?/);
  if (!m) return { cols: [], multi: false, ids: null };
  var cols = m[6] !== undefined ? m[6].split(',') : SCHEMA.BOOKINGS.cols.slice(colNumber_(m[1]) - 1, colNumber_(m[3] || m[1]));
  return { cols: cols.filter(function (c) { return PAY_HAND_EDIT_COLS_.indexOf(c) !== -1; }), multi: !!m[5],
    ids: m[7] === undefined ? null : expandIds_(m[7]), a1: m[1] + m[2] + (m[3] ? ':' + m[3] + m[4] : ''), r1: Number(m[2]), r2: Number(m[4] || m[2]) };
}

/** Số lượt tính lương của một buổi theo đúng countPayroll_ (0 hoặc 1; 2 chỉ khi CONFIG PAYROLL_STATUSES ghi cả TECH_ISSUE). */
function payUnits_(b, payStatuses) {
  var c = { COMPLETED: 0, STUDENT_ABSENT: 0, TECH_PAID: 0, TECH_UNPAID: 0, TUTOR_ABSENT: 0, CANCELLED_LATE: 0, NOT_COMPLETED: 0, payable: 0 };
  countPayroll_(c, b, payStatuses || cfgList_('PAYROLL_STATUSES'));
  return c.payable + c.TECH_PAID;
}

function payJson_(s) { try { var o = JSON.parse(s); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function payTime_(v) { if (!v) return null; var d = new Date(v); return isNaN(d.getTime()) ? null : d; }

/**
 * Hàm thuần. input: { year, month, now, users, bookings, availability, logs, payStatuses }.
 * Trả { lines, prior, tutors, minLog }:
 *   lines: buổi có ngày trong tháng (mỗi buổi một dòng ở tutor hiện tại, thêm một dòng không lương ở mỗi tutor cũ);
 *   prior: buổi của tháng TRƯỚC bị ghi hoặc đổi kết quả trong tháng này;
 *   tutors: { mã: { units, amount, substitute, lost, waiting, special } } cộng từ lines.
 * Mỗi dòng: tutorId, tutorName, bookingId, row, date, slot, studentId, studentName, status, fault, faultVi, faultEn, paid, units,
 * rate, amount, reasonCode, reasonVi, reasonEn, decidedBy, decidedAt, adminNote, flags, special, former (dòng của tutor cũ).
 */
function payrollLines_(input) {
  var from = new Date(input.year, input.month - 1, 1), to = new Date(input.year, input.month, 0), end = new Date(input.year, input.month, 1);
  var inRange = function (t) { return t && t >= from && t < end; };
  var users = {}, emails = {};
  input.users.forEach(function (u) { users[u.user_id] = u; if (u.email) emails[String(u.email).toLowerCase()] = u; });
  var nameOf = function (id) { return users[id] ? users[id].name : id; };

  var logs = {}, minLog = null;
  var addLog = function (id, l) { (logs[id] = logs[id] || []).push(l); };
  input.logs.forEach(function (l) {
    var t = payTime_(l.time);
    if (t && (!minLog || t < minLog)) minLog = t;
    if (l.entity === 'BOOKING') { addLog(l.entity_id, l); return; }
    if (l.entity !== 'BOOKINGS' || l.action !== 'SHEET_EDIT') return;
    var scope = payEditScope_(l.detail);
    if (!scope.cols.length) return;
    var edit = { time: l.time, actor: l.actor, action: l.action, detail: l.detail, scope: scope };
    var ids = scope.ids || (l.entity_id ? [l.entity_id] : null);
    // Nhật ký cũ không ghi mã buổi: mọi buổi đang nằm trong vùng dòng đó và đã có lúc sửa (dòng có thể đã dịch: ghi rõ cần đối chiếu).
    if (!ids) ids = input.bookings.filter(function (b) { var c = payTime_(b.created_at); return b._row >= scope.r1 && b._row <= scope.r2 && (!c || !t || c <= t); }).map(function (b) { return b.booking_id; });
    ids.forEach(function (id) { addLog(id, edit); });
  });
  var avail = {};
  input.availability.forEach(function (a) { if (a.date instanceof Date) (avail[a.tutor_id + '|' + dateKey_(a.date) + '|' + a.slot] = avail[a.tutor_id + '|' + dateKey_(a.date) + '|' + a.slot] || []).push(a); });
  var availAt = function (tutorId, b) { return avail[tutorId + '|' + dateKey_(b.date) + '|' + b.slot] || []; };
  // Yêu cầu xin huỷ của tutor đã được duyệt: slot BLOCKED (chỉ việc duyệt ghi), hoặc đã từng xin huỷ và không còn mở.
  var requestAt = function (tutorId, b) {
    return availAt(tutorId, b).filter(function (a) { return a.status === AVAIL_STATUS.BLOCKED || (a.cancel_requested_at && a.status !== AVAIL_STATUS.OPEN && a.status !== AVAIL_STATUS.CANCEL_PENDING && /^Duyệt/.test(String(a.admin_decision))); })[0] || null;
  };
  var lockedAt = function (tutorId, b) { return availAt(tutorId, b).some(function (a) { return /^Tutor bị khoá/.test(String(a.outcome)); }); };
  // Tutor cũ theo AVAILABILITY khi nhật ký không còn: "Đã đổi sang Txxx" ở slot BLOCKED của tutor cũ.
  var movedTo = {};
  input.availability.forEach(function (a) {
    var m = a.status === AVAIL_STATUS.BLOCKED && a.date instanceof Date && String(a.outcome).match(/^Đã đổi sang (T\d+)/);
    if (m) (movedTo[m[1] + '|' + dateKey_(a.date) + '|' + a.slot] = movedTo[m[1] + '|' + dateKey_(a.date) + '|' + a.slot] || []).push(a.tutor_id);
  });

  var who = function (actor) { var u = emails[String(actor || '').toLowerCase()]; return !actor ? '' : actor === 'SYSTEM' ? 'Hệ thống' : u ? u.name : actor; };
  var missing = function (b) { var c = payTime_(b.created_at); return !minLog || !c || c < minLog ? 'không còn nhật ký' : 'không ghi'; };
  /** Người quyết của một dòng. decidedKey chỉ dùng cho web (đổi theo ngôn ngữ): không phải người thật; chữ Việt ở Sheets giữ nguyên. */
  var decided = function (line, actor, at, b) {
    var gone = actor ? '' : missing(b);
    line.decidedBy = actor ? who(actor) : gone;
    line.decidedKey = actor === 'SYSTEM' ? 'SYSTEM' : actor ? '' : gone === 'không ghi' ? 'NONE' : 'LOST';
    line.decidedAt = at;
  };
  var lastLog = function (list, action) { for (var i = list.length - 1; i >= 0; i--) if (list[i].action === action) return list[i]; return null; };

  var makeLine = function (b, tutorId, code, extra) {
    var def = PAY_REASONS_[code], tutor = users[tutorId] || {}, student = users[b.student_id] || {}, fault = PAY_FAULTS_[def[0]];
    var units = extra.former ? 0 : payUnits_(b, input.payStatuses), rate = Number(tutor.rate_vnd || 0);
    var reason = noteHuman_(b.cancel_reason), generic = !reason || reason === 'Admin huỷ';
    var fill = function (s, none) { return s.replace('{reason}', generic ? none : reason).replace('{to}', extra.to || ''); };
    var paidVi = units > 1 ? ' CÓ tính lương ' + units + ' lượt (CONFIG PAYROLL_STATUSES đang tính trùng).' : units ? ' CÓ tính lương.' : ' KHÔNG tính lương.';
    var paidEn = units ? ' Paid.' : ' Unpaid.';
    return { tutorId: tutorId, tutorName: tutor.name || tutorId, bookingId: b.booking_id, row: b._row, date: b.date, slot: b.slot, studentId: b.student_id, studentName: student.name || b.student_id,
      status: b.status, statusVi: bookingStatusLabel_(b), fault: def[0], faultVi: fault[0], faultEn: fault[1], paid: units > 0, units: units, rate: rate, amount: units * rate,
      reasonCode: code, reasonVi: fill(def[1], 'không ghi lý do riêng') + paidVi, reasonEn: fill(def[2], 'none') + paidEn, decidedBy: '', decidedKey: '', decidedAt: null, adminNote: noteText_(b.admin_note), flags: [], special: false, former: !!extra.former };
  };
  var flag = function (line, code, vi, en) { line.flags.push(code); line.special = true; line.reasonVi += ' ' + vi; line.reasonEn += ' ' + en; };

  /** Mã lý do của buổi ở tutor hiện tại. */
  var codeOf = function (b) {
    var s = String(b.status);
    if (b.dispute === DISPUTE.OPEN) return 'DISPUTED';
    if (isAutoDone_(b)) return 'AUTO_DONE';
    if (s === BOOKING_STATUS.CANCELLED_LATE) {
      var by = lastLog(logs[b.booking_id] || [], 'CANCELLED'), stu = users[b.student_id] || {};
      return !by ? 'CANCELLED_LATE_UNKNOWN' : stu.email && String(by.actor).toLowerCase() === String(stu.email).toLowerCase() ? 'CANCELLED_LATE' : 'CANCELLED_LATE_ADMIN';
    }
    if (s === BOOKING_STATUS.CONFIRMED) return slotStart_(b.date, b.slot) <= input.now ? 'WAITING_RESULT' : 'UPCOMING';
    if (s === BOOKING_STATUS.TECH_ISSUE) {
      var f = techFault_(b);
      // Lỗi tutor mặc định khi tutor báo sự cố mà admin chưa chọn (tech_decided_at trống).
      return f === TECH_FAULT.TUTOR && !b.tech_decided_at ? 'TECH_UNDECIDED' : 'TECH_' + f;
    }
    if (s === BOOKING_STATUS.CANCELLED_TUTOR) return requestAt(b.tutor_id, b) ? 'CANCELLED_TUTOR_REQUEST' : lockedAt(b.tutor_id, b) || /^Tutor nghỉ/.test(String(b.cancel_reason)) ? 'CANCELLED_TUTOR_LOCK' : 'CANCELLED_TUTOR_OTHER';
    return PAY_REASONS_[s] ? s : 'UPCOMING';
  };

  /** Các tutor cũ của buổi: [{ id, actor, at }] theo nhật ký, rồi theo AVAILABILITY. */
  var formerOf = function (b, list) {
    var out = [], seen = {};
    seen[b.tutor_id] = true;
    var add = function (id, to, actor, at) { if (!id || seen[id]) return; seen[id] = true; out.push({ id: id, to: to, actor: actor, at: at }); };
    list.forEach(function (l) { if (l.action === 'REASSIGNED') { var d = payJson_(l.detail); add(d.from, d.to, l.actor, payTime_(l.time)); } });
    var walk = [b.tutor_id].concat(out.map(function (x) { return x.id; }));
    for (var i = 0; i < walk.length; i++) (movedTo[walk[i] + '|' + dateKey_(b.date) + '|' + b.slot] || []).forEach(function (id) { if (!seen[id]) { add(id, walk[i], '', null); walk.push(id); } });
    return out;
  };

  /** Các dòng của một buổi (tutor hiện tại và tutor cũ). */
  var linesOf = function (b) {
    var list = (logs[b.booking_id] || []), former = formerOf(b, list), out = [];
    var code = codeOf(b), line = makeLine(b, b.tutor_id, code, {});
    var s = String(b.status);

    // Ai quyết, lúc nào.
    var act = null, actor = '', at = null;
    if (/^CANCELLED/.test(s)) { act = lastLog(list, 'CANCELLED'); at = payTime_(b.cancelled_at) || (act && payTime_(act.time)); actor = act ? act.actor : ''; }
    else if (s === BOOKING_STATUS.TECH_ISSUE && b.tech_decided_at) { act = lastLog(list, 'TECH_FAULT'); at = payTime_(b.tech_decided_at); actor = act ? act.actor : ''; }
    else if (code !== 'UPCOMING' && code !== 'WAITING_RESULT' && code !== 'PENDING_REASSIGN') { at = payTime_(b.result_at); actor = b.result_by || ''; }
    if (at || actor) decided(line, actor, at, b);

    if (PAY_SPECIAL_STATUSES_.indexOf(s) !== -1 || PAY_HOLD_CODES_.indexOf(code) !== -1) line.special = true;
    if (code === 'CANCELLED_TUTOR_REQUEST') { var asked = requestAt(b.tutor_id, b); if (!noteHuman_(b.admin_note) && asked.admin_note) line.adminNote = noteText_(asked.admin_note); }
    if (line.units && (!b.result_by || !payTime_(b.result_at))) flag(line, 'NO_RESULT_RECORD', 'Buổi được lương nhưng thiếu người ghi hoặc giờ ghi kết quả (result_by, result_at): CẦN ĐỐI CHIẾU.',
      'This lesson is paid, but there\'s no record of who set the result or when. Please check.');
    var others = former.map(function (x) { return nameOf(x.id) + ' (' + x.id + ')'; }).join(', ');
    var first = list.filter(function (l) { return l.action === 'REASSIGNED'; })[0];
    // Buổi đổi đi rồi về lại tutor ban đầu: không phải dạy thay.
    if (former.length && first && payJson_(first.detail).from === b.tutor_id) flag(line, 'RETURNED', 'Buổi từng chuyển cho ' + others + ' rồi trở lại tutor này.', 'The lesson moved to ' + others + ' and came back to this tutor.');
    else if (former.length) flag(line, 'SUBSTITUTE', 'Dạy thay cho ' + others + '.', 'Covering for ' + others + '.');
    // Nhật ký SESSION_RESULT chỉ do tutor tự bấm: người ghi là tutor dù email ở USERS đã đổi sau đó (8.1.13).
    var selfDone = list.some(function (l) { return l.action === 'SESSION_RESULT' && l.actor === b.result_by; });
    var resultAdmin = !selfDone && b.result_by && b.result_by !== 'SYSTEM' && /^(COMPLETED|STUDENT_ABSENT|TECH_ISSUE|TUTOR_ABSENT)$/.test(s) &&
      !(emails[String(b.result_by).toLowerCase()] && /^(TUTOR|STUDENT)$/.test(emails[String(b.result_by).toLowerCase()].role));
    var chosen = lastLog(list, 'ADMIN_RESULT'), absent = s === BOOKING_STATUS.TUTOR_ABSENT ? lastLog(list, 'TUTOR_ABSENT') : null;
    if (resultAdmin || chosen || absent) {
      // Kết quả ngay trước lần đổi cuối cùng (buổi có thể bị đổi nhiều lần).
      var last = absent || chosen, prev = (last && payJson_(last.detail).from) || '';
      var by = who((absent || chosen || {}).actor || b.result_by);
      flag(line, prev && prev !== 'CONFIRMED' ? 'CHANGED' : 'ADMIN_RESULT', 'Kết quả do admin chọn (' + by + ')' + (prev ? ', trước đó là ' + (BOOKING_STATUS_VI[prev] || prev) : '') + '.',
        'Result set by admin (' + by + ')' + (prev ? ', previously ' + (BOOKING_STATUS_EN_[prev] || prev) : '') + '.');
    }
    var faults = list.filter(function (l) { return l.action === 'TECH_FAULT'; });
    if (faults.length > 1) flag(line, 'CHANGED', 'Lỗi buổi đã đổi ' + faults.length + ' lần: ' + faults.map(function (l) { return l.detail; }).join(' → ') + '.', 'Changes to who was responsible: ' + faults.length + '.');
    var override = b.payroll_override === true || String(b.payroll_override).toUpperCase() === 'TRUE';
    if (b.payroll_override !== '' && b.payroll_override !== undefined && b.payroll_override !== null) {
      if (s === BOOKING_STATUS.TECH_ISSUE && !String(b.tech_fault || '').trim() && override) flag(line, 'LEGACY_OVERRIDE', 'Lỗi suy từ cột payroll_override = TRUE (dữ liệu cũ).', 'Decided by payroll_override = TRUE (older data).');
      else if (override && !(s === BOOKING_STATUS.TECH_ISSUE && line.paid)) flag(line, 'OVERRIDE_IGNORED', 'Chú ý: cột payroll_override ghi TRUE nhưng KHÔNG làm đổi lương.', 'Note: payroll_override says TRUE, but it doesn\'t change the pay.');
      else if (!override && s === BOOKING_STATUS.TECH_ISSUE && line.paid) flag(line, 'OVERRIDE_IGNORED', 'Chú ý: cột payroll_override ghi FALSE nhưng KHÔNG làm đổi lương.', 'Note: payroll_override says FALSE, but it doesn\'t change the pay.');
    }
    list.forEach(function (l) {
      if (l.action !== 'SHEET_EDIT') return;
      var t = payTime_(l.time), when = t ? fmtDateTime_(t) : '', sc = l.scope;
      if (!sc.multi) return flag(line, 'HAND_EDIT', 'Sửa tay trong Sheets ' + when + ' bởi ' + who(l.actor) + ': ' + l.detail + '.', 'Edited by hand in Sheets by ' + who(l.actor) + '.');
      flag(line, 'HAND_EDIT', 'Sửa nhiều ô một lần trong Sheets ' + when + ' bởi ' + who(l.actor) + ' (vùng ' + sc.a1 + ', cột ' + sc.cols.join(', ') + (sc.ids ? '' : ', suy theo số dòng lúc sửa') +
        '): CẦN ĐỐI CHIẾU, hệ thống không biết giá trị trước đó.', 'Several cells were edited together in Sheets by ' + who(l.actor) + ' (range ' + sc.a1 + '): please check.');
    });
    var pending = availAt(b.tutor_id, b).some(function (a) { return a.status === AVAIL_STATUS.CANCEL_PENDING; });
    if (pending && !/^CANCELLED/.test(s)) flag(line, 'CANCEL_PENDING', 'Tutor đang xin huỷ giờ này, chưa quyết định.', 'The tutor has asked to cancel this slot and is waiting for an answer.');
    out.push(line);

    former.forEach(function (x) {
      var req = requestAt(x.id, b), lock = !req && lockedAt(x.id, b);
      var l = makeLine(b, x.id, req ? 'REASSIGNED_REQUEST' : lock ? 'REASSIGNED_LOCK' : 'REASSIGNED_ADMIN', { former: true, to: nameOf(x.to) + ' (' + x.to + ')' });
      l.special = true;
      var decider = (req && req.decided_by) || x.actor;
      decided(l, decider, (req && payTime_(req.decided_at)) || x.at, b);
      l.adminNote = noteText_((req && req.admin_note) || b.admin_note);
      out.push(l);
    });
    return out;
  };

  /** Lúc muộn nhất trong tháng này mà buổi được ghi, đổi kết quả hay lỗi; null nếu không. */
  var changedInMonth = function (b) {
    var times = [payTime_(b.result_at), payTime_(b.tech_decided_at), payTime_(b.cancelled_at)];
    (logs[b.booking_id] || []).forEach(function (l) {
      if (PAY_RESULT_LOGS_.indexOf(l.action) !== -1 || l.action === 'CANCELLED' || l.action === 'SHEET_EDIT') times.push(payTime_(l.time));
    });
    var hit = times.filter(inRange).sort(function (a, c) { return c - a; });
    return hit[0] || null;
  };

  /** Buổi tháng trước: kết quả và lương lúc đầu tháng này (trước lần đổi đầu tiên trong tháng), để so với payslip cũ. null khi không có nhật ký. */
  var monthStart = function (b) {
    var list = (logs[b.booking_id] || []).filter(function (l) { return PAY_RESULT_LOGS_.indexOf(l.action) !== -1; });
    var i = list.map(function (l) { return inRange(payTime_(l.time)); }).indexOf(true);
    if (i === -1) return null;
    var s = list[i].action === 'TECH_FAULT' ? BOOKING_STATUS.TECH_ISSUE : payJson_(list[i].detail).from || BOOKING_STATUS.CONFIRMED;
    var fault = '';
    list.slice(0, i).forEach(function (l) { fault = l.action === 'TECH_FAULT' ? String(l.detail) : ''; });
    // Tranh chấp đóng trong tháng mà không mở trong tháng: đầu tháng lương đang bị giữ.
    var held = list.slice(i).filter(function (l) { return inRange(payTime_(l.time)) && /^DISPUTE_/.test(l.action); })[0];
    return { status: s, paid: !(held && held.action === 'DISPUTE_CLOSED') && payUnits_(Object.assign({}, b, { status: s, tech_fault: fault, payroll_override: '', dispute: '' }), input.payStatuses) > 0 };
  };

  var lines = [], prior = [];
  input.bookings.forEach(function (b) {
    if (!(b.date instanceof Date)) return;
    if (b.date >= from && b.date <= to) { lines = lines.concat(linesOf(b)); return; }
    if (b.date >= from) return;
    var at = changedInMonth(b);
    if (!at) return;
    var was = monthStart(b);
    linesOf(b).filter(function (l) { return !l.former; }).forEach(function (l) {
      l.special = true; l.flags.push('PRIOR_MONTH'); l.changedAt = at;
      l.reasonVi = 'Buổi tháng ' + pad2_(b.date.getMonth() + 1) + '/' + b.date.getFullYear() + ' được ghi hoặc đổi lúc ' + fmtDateTime_(at) + ', kiểm lại payslip cũ. ' + (was ? 'Đầu tháng này buổi đang là ' + (was.status === 'CONFIRMED' ? 'chưa có kết quả' : BOOKING_STATUS_VI[was.status] || was.status) + (was.paid ? ' (CÓ lương)' : ' (KHÔNG lương)') + '. ' : '') + l.reasonVi;
      l.reasonEn = 'This lesson is from an earlier month and was changed on ' + fmtDateTime_(at) + ', so check the old payslip. ' + (was ? 'At the start of this month it was ' + (was.status === 'CONFIRMED' ? 'without a result' : BOOKING_STATUS_EN_[was.status] || was.status) + (was.paid ? ' (paid)' : ' (unpaid)') + '. ' : '') + l.reasonEn;
      prior.push(l);
    });
  });
  var order = function (a, b) { return String(a.tutorId).localeCompare(String(b.tutorId)) || (slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot)) || String(a.bookingId).localeCompare(String(b.bookingId)); };
  lines.sort(order); prior.sort(order);
  var tutors = {};
  lines.forEach(function (l) {
    var t = tutors[l.tutorId] = tutors[l.tutorId] || { units: 0, amount: 0, substitute: 0, lost: 0, waiting: 0, special: 0 };
    t.units += l.units; t.amount += l.amount;
    if (l.special) t.special++;
    if (l.paid && l.flags.indexOf('SUBSTITUTE') !== -1) t.substitute++;
    if (l.reasonCode === 'REASSIGNED_REQUEST' || l.reasonCode === 'CANCELLED_TUTOR_REQUEST') t.lost++;
    if (l.reasonCode === 'WAITING_RESULT') t.waiting++;
  });
  return { lines: lines, prior: prior, tutors: tutors, minLog: minLog };
}

/** Đọc mỗi tab một lần rồi trả { rep (computeMonthReport_), detail (payrollLines_) } của một tháng. */
function payrollFor_(year, month) {
  var rep = computeMonthReport_(year, month);
  var detail = payrollLines_({ year: year, month: month, now: getNow_(), users: table_('USERS').all(), bookings: table_('BOOKINGS').all(),
    availability: table_('AVAILABILITY').all(), logs: table_('ACTIVITY_LOG').all(), payStatuses: cfgList_('PAYROLL_STATUSES') });
  return { rep: rep, detail: detail };
}
