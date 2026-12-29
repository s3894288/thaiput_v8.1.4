/**
 * Sessions.gs · Kết quả sau buổi học (v8, plan mục 4.6, câu 26, 27, 29)
 */

// ── 8.2.0: luật kết quả buổi học (hàm thuần) ──

/** Lựa chọn của tutor ứng với một trạng thái buổi ('' nếu không phải kết quả tutor chọn được). */
function tutorChoiceOf_(status) { return Object.keys(TUTOR_CHOICE_STATUS_).filter(function (k) { return TUTOR_CHOICE_STATUS_[k] === status; })[0] || ''; }
/** Hạn tutor chọn kết quả (mili giây): muộn hơn giữa (kết thúc + RESULT_EXPIRE_AFTER_HOURS) và (lúc báo đỏ + RESULT_EXPIRE_AFTER_NOTICE_HOURS). */
function resultDueMs_(b, cfg) {
  var H = 3600000, end = slotEnd_(b.date, b.slot).getTime();
  var at = b.result_notice_at ? new Date(b.result_notice_at).getTime() : NaN;
  if (isNaN(at)) at = end + cfg.RESULT_NOTICE_AFTER_HOURS * H;
  return Math.max(end + cfg.RESULT_EXPIRE_AFTER_HOURS * H, at + cfg.RESULT_EXPIRE_AFTER_NOTICE_HOURS * H);
}
/** Hạn học viên báo (mili giây): STUDENT_REPORT_HOURS từ giờ kết thúc, hoặc từ lúc tutor chọn kết quả nếu muộn hơn. */
function reportDueMs_(b, cfg) {
  var end = slotEnd_(b.date, b.slot).getTime(), at = b.status !== BOOKING_STATUS.CONFIRMED && b.result_at ? new Date(b.result_at).getTime() : NaN;
  return (at > end ? at : end) + cfg.STUDENT_REPORT_HOURS * 3600000;
}
/** Buổi do học viên báo (kết quả đã ghi đúng theo báo cáo) còn chờ tutor trả lời. */
function awaitsTutorAnswer_(b, adminResult) {
  return !!b.student_report && b.status === TUTOR_CHOICE_STATUS_[b.student_report] && !b.tutor_claim && !b.dispute && !adminResult;
}
/**
 * Kết quả của một thao tác lên một buổi. Thuần: không đọc, không ghi.
 * action: { by: 'TUTOR', choice: COMPLETED | STUDENT_FAULT | TUTOR_FAULT, confirm, actor }
 *       | { by: 'STUDENT', choice: TUTOR_FAULT | STUDENT_FAULT | APPEAL, confirm, actor }
 *       | { by: 'SYSTEM', choice: 'EXPIRE' } (hết hạn chọn kết quả).
 * cfg: 3 khoá RESULT_*, STUDENT_REPORT_HOURS và adminResult (kết quả đang ghi là của admin). Xem outcomeCfg_.
 * Trả { ok, reason, patch }: patch là các cột BOOKINGS phải ghi (null khi ok = false).
 */
function lessonOutcome_(b, action, now, cfg) {
  var no = function (reason) { return { ok: false, reason: reason, patch: null }; };
  var yes = function (patch) { return { ok: true, reason: REASONS.OK, patch: patch }; };
  if (!b) return no(REASONS.NOT_FOUND);
  var by = action && action.by, choice = action && action.choice, t = now.getTime();
  if (by === 'SYSTEM') {
    if (choice !== 'EXPIRE' || b.status !== BOOKING_STATUS.CONFIRMED) return no(REASONS.INVALID_INPUT);
    if (t < resultDueMs_(b, cfg)) return no(REASONS.TOO_EARLY);
    return yes({ status: BOOKING_STATUS.NOT_COMPLETED, auto_reason: AUTO_REASON.TUTOR_NO_UPDATE, result_at: now, result_by: 'SYSTEM' });
  }
  if (by !== 'TUTOR' && by !== 'STUDENT') return no(REASONS.INVALID_INPUT);
  if (!(by === 'TUTOR' ? TUTOR_CHOICE_STATUS_ : STUDENT_REPORT).hasOwnProperty(choice)) return no(REASONS.INVALID_INPUT);
  if (now < slotStart_(b.date, b.slot)) return no(REASONS.TOO_EARLY);
  if (by === 'TUTOR') {
    var answering = awaitsTutorAnswer_(b, cfg.adminResult);
    if (b.status !== BOOKING_STATUS.CONFIRMED && !answering) return no(b.status === BOOKING_STATUS.NOT_COMPLETED ? REASONS.RESULT_CLOSED : REASONS.INVALID_INPUT);
    if (!(t < resultDueMs_(b, cfg))) return no(REASONS.RESULT_CLOSED);
    if (choice === 'STUDENT_FAULT' && action.confirm !== true) return no(REASONS.NEED_CONFIRM);
    if (!answering) return yes({ status: TUTOR_CHOICE_STATUS_[choice], result_at: now, result_by: action.actor });
    // Tranh chấp khi hai bên khác nhau về việc có phải lỗi tutor không (D21).
    var agreed = (choice === 'TUTOR_FAULT') === (b.student_report === STUDENT_REPORT.TUTOR_FAULT);
    return yes(agreed ? { tutor_claim: choice } : { tutor_claim: choice, dispute: DISPUTE.OPEN });
  }
  if (cfg.adminResult || b.dispute || b.student_report) return no(REASONS.INVALID_INPUT);
  // 8.2.4: kết quả nào tutor đã ghi (trừ lỗi phía tutor) học viên cũng kháng cáo được.
  // 8.2.2 (E8): buổi tự hoàn thành học viên thấy là "Hoàn thành": báo được lỗi phía tutor trong hạn, admin xem xét.
  var allowed = choice === STUDENT_REPORT.APPEAL ? b.status === BOOKING_STATUS.STUDENT_ABSENT || b.status === BOOKING_STATUS.COMPLETED || isAutoDone_(b)
    : b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.COMPLETED || (choice === STUDENT_REPORT.TUTOR_FAULT && isAutoDone_(b));
  if (!allowed) return no(REASONS.INVALID_INPUT);
  if (!(t < reportDueMs_(b, cfg))) return no(REASONS.REPORT_CLOSED);
  if (action.confirm !== true) return no(REASONS.NEED_CONFIRM);
  var patch = { student_report: choice, student_report_at: now };
  // Buổi tutor đã ghi kết quả: ghi lại điều tutor đã nói (tutor_claim) để admin xem cả hai phía.
  if (b.status !== BOOKING_STATUS.CONFIRMED) patch.tutor_claim = tutorChoiceOf_(b.status);
  // D21: học viên nhận phần lỗi về mình thì ghi luôn, không tranh chấp; còn lại báo ngược với tutor thì mở tranh chấp.
  if (b.status === BOOKING_STATUS.CONFIRMED || choice === STUDENT_REPORT.STUDENT_FAULT) {
    patch.status = TUTOR_CHOICE_STATUS_[choice]; patch.result_at = now; patch.result_by = action.actor;
  } else patch.dispute = DISPUTE.OPEN;
  return yes(patch);
}

/** Kết quả đang ghi do admin chọn: người ghi không phải hệ thống, học viên hay tutor (người lạ, ví dụ 'ADMIN' từ sửa tay, coi là admin). */
function adminResult_(b) {
  var by = String(b.result_by || '');
  if (!by || by === 'SYSTEM') return false;
  var u = userByEmail_(by);
  return !u || u.role === 'ADMIN';
}
/** Các số giờ của luật kết quả (đọc CONFIG). */
function outcomeHours_() {
  var out = {};
  ['RESULT_NOTICE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_NOTICE_HOURS', 'STUDENT_REPORT_HOURS'].forEach(function (k) { out[k] = Number(cfg_(k)); });
  return out;
}
/** cfg của lessonOutcome_ cho một buổi. */
function outcomeCfg_(b) { return Object.assign(outcomeHours_(), { adminResult: adminResult_(b) }); }

// ── 8.2.2 (E6, E7): dữ liệu cũ Vấn đề kỹ thuật, Không hoàn thành ──

/** Buổi Vấn đề kỹ thuật cũ chưa ai quyết (đang tính như Vắng tutor: không lương, được bù). */
function techUndecided_(b) { return b.status === BOOKING_STATUS.TECH_ISSUE && !b.tech_decided_at && techFault_(b) === TECH_FAULT.TUTOR && b.date instanceof Date; }
/** Buổi đó còn là việc của admin tới hết TECH_TASK_DAYS ngày sau ngày học. */
function techTaskDue_(b) { return new Date(addDays_(toMidnight_(b.date), Number(cfg_('TECH_TASK_DAYS')) + 1).getTime() - 60000); }
function techTaskOpen_(b, now) { return techUndecided_(b) && now <= techTaskDue_(b); }

/** Quá hạn đó: ghi Vắng tutor (lương, lượt, ngày bù giữ đúng như mặc định đang tính) và hết nhắc ở mọi nơi. Gọi trong withLock_. */
function expireOldTechInLock_(now) {
  var t = table_('BOOKINGS'), sids = {};
  var old = t.filter(function (b) { return techUndecided_(b) && now > techTaskDue_(b); });
  old.forEach(function (b) {
    t.update(b, { status: BOOKING_STATUS.TUTOR_ABSENT, tech_fault: '', tech_decided_at: '', payroll_override: '', admin_done_at: now });
    settleNotices_(b.booking_id, ['RESULT_TECH_ISSUE']);
    logActivity_('SYSTEM', 'TECH_EXPIRED', 'BOOKING', b.booking_id, { tutor: b.tutor_id });
    sids[b.student_id] = true;
  });
  Object.keys(sids).forEach(function (sid) { recomputeStudentPackages_(sid, 'SYSTEM'); });
  return old.length;
}

/**
 * Menu 1: buổi Không hoàn thành kiểu cũ (auto_reason trống) đã quá hạn mà admin chưa quyết thành dạng 8.2.0 (TUTOR_NO_UPDATE):
 * admin, tutor thấy "Hoàn thành, không tính lương", học viên thấy "Hoàn thành". Gọi trong withLock_.
 */
function convertOldNotDoneInLock_(now) {
  var t = table_('BOOKINGS'), hours = outcomeHours_(), sids = {};
  if (!('auto_reason' in t.colIndex)) return 0;
  var old = t.filter(function (b) {
    return b.status === BOOKING_STATUS.NOT_COMPLETED && !b.auto_reason && b.date instanceof Date && !adminHandled_(b) && !adminResult_(b) && now.getTime() >= resultDueMs_(b, hours);
  });
  old.forEach(function (b) {
    // unpaid_mail_at: bản cũ đã báo tutor, không gửi lại.
    t.update(b, { auto_reason: AUTO_REASON.TUTOR_NO_UPDATE, result_by: b.result_by || 'SYSTEM', result_at: b.result_at || new Date(resultDueMs_(b, hours)), unpaid_mail_at: b.unpaid_mail_at || now });
    settleNotices_(b.booking_id, ['RESULT_OVERDUE', 'RESULT_NOT_COMPLETED']);
    logActivity_('SYSTEM', 'OLD_NOT_COMPLETED', 'BOOKING', b.booking_id, { tutor: b.tutor_id });
    sids[b.student_id] = true;
  });
  Object.keys(sids).forEach(function (sid) { recomputeStudentPackages_(sid, 'SYSTEM'); });
  return old.length;
}

// ── 8.2.0: buổi học trên trang học viên, tutor ──

/** Nhãn riêng của tutor (key t.st.*): chữ của học viên nói "bạn huỷ", hoặc giấu việc không lương. */
var TUTOR_LABEL_CODES_ = { AUTO_DONE: 1, NOT_COMPLETED: 1, CANCELLED_STUDENT: 1, CANCELLED_TUTOR: 1 };
var VIEW_TONE_ = { CONFIRMED: 'info', COMPLETED: 'ok', AUTO_DONE: 'ok', TUTOR_ABSENT: 'bad', CANCELLED_STUDENT: 'muted', CANCELLED_TUTOR: 'muted', CANCELLED_ADMIN: 'muted', CANCELLED_LATE: 'muted' };
/** { code, tone, labelKey } của một buổi. code: status, hoặc DISPUTED, AWAITING, AUTO_DONE. Thuần. */
function lessonView_(b, now, forTutor) {
  var code = b.dispute === DISPUTE.OPEN ? 'DISPUTED' : bookingAwaiting_(b, now) ? 'AWAITING' : isAutoDone_(b) ? 'AUTO_DONE' : String(b.status);
  var tone = forTutor && (code === 'AUTO_DONE' || code === 'NOT_COMPLETED') ? 'bad' : VIEW_TONE_[code] || 'warn';
  var key = code === 'AWAITING' ? 'st.awaiting' : (forTutor && TUTOR_LABEL_CODES_[code] ? 't.st.' : 'st.') + code;
  return { code: code, tone: tone, labelKey: key };
}
/** Phần 8.2.0 của một buổi gửi ra trình duyệt: view, canReport, reportUntil, disputed, partner. forTutor: thêm studentReport, dueAt. */
function lessonExtras_(b, now, forTutor, partner) {
  var kinds = [], until = '', due = '';
  // Chỉ buổi đã bắt đầu, còn có thể báo hay chờ tutor, mới cần tra cấu hình và người ghi kết quả.
  if (!(now < slotStart_(b.date, b.slot))) {
    var cfg = outcomeCfg_(b);
    if (!forTutor) {
      kinds = Object.keys(STUDENT_REPORT).filter(function (k) { return lessonOutcome_(b, { by: 'STUDENT', choice: k, confirm: true }, now, cfg).ok; });
      // 8.2.4: buổi đã Hoàn thành chỉ còn một nút Kháng cáo (cùng hệ quả với báo lỗi tutor: mở xem xét).
      if (b.status !== BOOKING_STATUS.CONFIRMED && kinds.indexOf('APPEAL') !== -1) kinds = ['APPEAL'];
      if (kinds.length) until = fmtDateTime_(new Date(reportDueMs_(b, cfg)));
    } else if (lessonOutcome_(b, { by: 'TUTOR', choice: 'COMPLETED' }, now, cfg).ok) due = fmtDateTime_(new Date(resultDueMs_(b, cfg)));
  }
  var p = partner || {};
  var out = { key: seenKey_('BOOKINGS', b), view: lessonView_(b, now, forTutor), canReport: kinds, reportUntil: until, disputed: b.dispute === DISPUTE.OPEN,
    partner: { id: String((forTutor ? b.student_id : b.tutor_id) || ''), name: p.name || '', avatarAt: avatarAt_(p) } };
  if (forTutor) { out.studentReport = b.student_report || ''; out.dueAt = due; }
  return out;
}
/**
 * Một trang lịch sử: buổi trong HISTORY_SHOW_DAYS ngày gần đây, mới nhất trước, từ vị trí offset. sizeKey: khoá CONFIG số buổi mỗi
 * trang theo vai (HISTORY_PAGE học viên, HISTORY_PAGE_TUTOR tutor). Trả { rows, more }.
 */
function historyPage_(bookings, offset, now, sizeKey) {
  var from = addDays_(toMidnight_(now), -Number(cfg_('HISTORY_SHOW_DAYS'))), size = Math.max(1, Number(cfg_(sizeKey)) || DEFAULTS_[sizeKey]);
  var off = Math.max(0, Math.floor(Number(offset) || 0));
  var list = bookings.filter(function (b) { return b.date instanceof Date && b.date >= from; })
    .sort(function (a, b) { return slotStart_(b.date, b.slot) - slotStart_(a.date, a.slot); });
  return { rows: list.slice(off, off + size), more: list.length > off + size };
}

/** Tutor chọn kết quả cho buổi của mình, sau giờ bắt đầu. opts: { session, confirm }. */
function submitSessionResultFor_(tutorId, bookingId, result, actor, opts) {
  if (!TUTOR_CHOICE_STATUS_.hasOwnProperty(result)) return { ok: false, reason: REASONS.INVALID_INPUT };
  return withLock_(function () {
    var seen = seenRow_('BOOKINGS', bookingId, { mine: function (x) { return x.tutor_id === tutorId; } });
    if (seen.reason) return { ok: false, reason: seen.reason };
    var b = table_('BOOKINGS').byId(bookingId = seen.id);
    if (!b) return { ok: false, reason: REASONS.NOT_FOUND };
    if (b.tutor_id !== tutorId) {
      logActivity_(actor, 'FORBIDDEN_RESULT_ATTEMPT', 'BOOKING', bookingId, { by: tutorId });
      return { ok: false, reason: REASONS.FORBIDDEN };
    }
    var o = lessonOutcome_(b, { by: 'TUTOR', choice: result, confirm: !!(opts && opts.confirm), actor: actor }, getNow_(), outcomeCfg_(b));
    if (!o.ok) return { ok: false, reason: o.reason };
    var patch = o.patch;
    // Chunk 5S: còn yêu cầu huỷ chờ duyệt thì tutor chưa tự ghi kết quả được (không thì được lương dù sau đó admin duyệt huỷ).
    // 8.2.0: trả lời báo cáo của học viên (tutor_claim) thì không chặn: câu trả lời không đổi trạng thái, không tự cho tutor lương.
    var answering = !!patch.tutor_claim, av = answering ? null : availRow_(tutorId, b.date, b.slot);
    if (av && av.status === AVAIL_STATUS.CANCEL_PENDING) return { ok: false, reason: REASONS.CANCEL_UNDECIDED };
    var status = TUTOR_CHOICE_STATUS_[result], from = b.status, session = opts && opts.session;
    writeOutcomeInLock_(b, patch, actor);
    // Ghi mã phiên (thiết bị) đã bấm: bằng chứng khi có tranh chấp (chunk 5D).
    logActivity_(actor, 'SESSION_RESULT', 'BOOKING', bookingId, answering ? { result: status, from: from, session: session } : session ? { result: status, session: session } : status);
    if (patch.dispute === DISPUTE.OPEN) disputeOpened_(b, actor, 'DISPUTE_OPENED');
    // Theo trạng thái đang ghi (b.status): trả lời buổi học viên tự báo bằng lựa chọn khác vẫn giữ kết quả đó (D21).
    else notifyOutcome_('RESULT_' + b.status, b, actor, tutorId, 'xác nhận ' + BOOKING_STATUS_VI[b.status], 'confirmed the result as ' + BOOKING_STATUS_EN_[b.status]);
    return { ok: true, reason: REASONS.OK };
  });
}

/** Câu thông báo sau tên tutor cho báo cáo không mở tranh chấp [vi, en]. Kháng cáo luôn mở tranh chấp (disputeOpened_). */
var STUDENT_REPORT_TEXT_ = {
  TUTOR_FAULT: ['bị học viên báo vắng hoặc lỗi kỹ thuật', 'was reported by the student for a no-show or tech issue'],
  STUDENT_FAULT: ['có buổi học viên tự báo vắng hoặc lỗi kỹ thuật (trừ lượt, tutor có lương)', 'has a lesson where the student reported their own no-show or tech issue (uses 1 lesson credit, tutor paid)']
};
/** Tranh chấp vừa mở (buổi đã ghi xong): nhật ký DISPUTE_OPENED và một thông báo event. */
function disputeOpened_(b, actor, event) {
  logActivity_(actor, 'DISPUTE_OPENED', 'BOOKING', b.booking_id, { student: b.student_report, tutor: b.tutor_claim, from: b.status });
  var appeal = b.student_report === STUDENT_REPORT.APPEAL, auto = isAutoDone_(b);
  notifyOutcome_(event, b, actor, b.tutor_id,
    appeal ? 'bị học viên kháng cáo kết quả ' + (auto ? 'Hoàn thành tự động, cần admin xem' : BOOKING_STATUS_VI[b.status] + ', tạm giữ lương') : auto ? 'bị học viên báo vắng hoặc lỗi kỹ thuật ở buổi đã tự hoàn thành, cần admin xem' : 'và học viên ghi khác nhau, tạm giữ lương',
    appeal ? 'has a student appeal against ' + (auto ? 'an auto-completed lesson, so it needs your review' : 'the result ' + BOOKING_STATUS_EN_[b.status] + ', so pay is on hold') : auto ? 'has a no-show or tech issue report from the student on an auto-completed lesson, so it needs your review' : 'and the student disagree, so pay is on hold');
}
/** Ô phải ghi thêm khi admin quyết một buổi đang tranh chấp. */
function disputeClosePatch_(b) { return b.dispute === DISPUTE.OPEN ? { dispute: DISPUTE.CLOSED } : {}; }
/** Admin vừa đóng tranh chấp (buổi đã ghi xong): nhật ký và một thông báo cho hai bên. */
function disputeClosed_(b, actor) {
  logActivity_(actor, 'DISPUTE_CLOSED', 'BOOKING', b.booking_id, { from: b.status });
  noteBookingAct_('DISPUTE_CLOSED', b, actor, 'đã quyết định (' + (isAutoDone_(b) ? 'Hoàn thành, không lương' : BOOKING_STATUS_VI[b.status]) + ')', 'completed the review (' + (isAutoDone_(b) ? 'Completed, unpaid' : BOOKING_STATUS_EN_[b.status]) + ')');
  // Thư cho hai bên (Notify.gs), nhận dòng buổi SAU khi quyết.
  afterLock_(function () { mailDisputeResult_(b, userById_(b.student_id), userById_(b.tutor_id)); });
}

/** Học viên báo lỗi phía tutor, lỗi phía mình, hoặc kháng cáo (lessonOutcome_). */
function reportLessonFor_(studentId, bookingId, kind, confirm, actor, opts) {
  return withLock_(function () {
    var seen = seenRow_('BOOKINGS', bookingId, { mine: function (x) { return x.student_id === studentId; } });
    if (seen.reason) return { ok: false, reason: seen.reason };
    var b = table_('BOOKINGS').byId(bookingId = seen.id);
    if (!b) return { ok: false, reason: REASONS.NOT_FOUND };
    if (b.student_id !== studentId) {
      logActivity_(actor, 'FORBIDDEN_RESULT_ATTEMPT', 'BOOKING', bookingId, { by: studentId });
      return { ok: false, reason: REASONS.FORBIDDEN };
    }
    var o = lessonOutcome_(b, { by: 'STUDENT', choice: kind, confirm: confirm, actor: actor }, getNow_(), outcomeCfg_(b));
    if (!o.ok) return { ok: false, reason: o.reason };
    var from = b.status, appeal = kind === STUDENT_REPORT.APPEAL;
    writeOutcomeInLock_(b, o.patch, actor);
    try { tutorReportMailInLock_(getNow_()); } catch (e) { Logger.log('Thư báo tutor lỗi (hourlyJob gửi lại): ' + e.message); }
    logActivity_(actor, appeal ? 'STUDENT_APPEAL' : 'STUDENT_REPORT', 'BOOKING', bookingId, { report: kind, from: from, session: opts && opts.session });
    // Một thao tác một thông báo: kháng cáo và báo ngược với tutor mở tranh chấp; còn lại chỉ là báo cáo.
    if (o.patch.dispute === DISPUTE.OPEN) disputeOpened_(b, actor, appeal ? 'STUDENT_APPEAL' : 'DISPUTE_OPENED');
    else notifyOutcome_('STUDENT_REPORT', b, actor, b.tutor_id, STUDENT_REPORT_TEXT_[kind][0], STUDENT_REPORT_TEXT_[kind][1]);
    return { ok: true, reason: REASONS.OK };
  });
}

/** Ghi kết quả đã quyết định, tính lại gói, đóng lời nhắc. Gọi trong withLock_. */
function writeOutcomeInLock_(b, patch, actor) {
  table_('BOOKINGS').update(b, patch);
  // Chunk 5M: mọi kết quả đều tính lại gói (Hoàn thành, Vắng học viên khoá ngày bắt đầu; kỹ thuật, vắng tutor được bù).
  recomputeStudentPackages_(b.student_id, actor);
  overdueSettled_(b.booking_id);
}
function notifyOutcome_(event, b, actor, tutorId, verbVi, verbEn) {
  var who = personRef_(tutorId), name = personRef_(b.student_id);
  notify_(event, { actor: actor, student_id: b.student_id, tutor_id: tutorId, entity: 'BOOKING', entity_id: b.booking_id, link: rowLink_('BOOKINGS', b._row),
    message: who + ' ' + verbVi + ': ' + name + ' · ' + fmtDayVi_(b.date) + ' ' + b.slot,
    message_en: who + ' ' + verbEn + ': ' + name + ' · ' + fmtDayEn_(b.date) + ' ' + b.slot });
}

/** Lời nhắc xác nhận (RESULT_OVERDUE) của buổi còn hiệu lực không: chỉ khi buổi còn chưa có kết quả. Mọi nơi đọc bỏ qua theo hàm này. */
function overdueLive_(booking) { return !!booking && booking.status === BOOKING_STATUS.CONFIRMED; }

/** 8.1.13: buổi đã có kết quả thì thông báo Khẩn "quá hạn chọn kết quả" của nó đã xong việc: đánh dấu đã đọc. Gọi trong withLock_. */
function overdueSettled_(bookingId) { settleNotices_(bookingId, ['RESULT_OVERDUE']); }
/** Thông báo của một buổi thuộc các loại events đã xong việc: đánh dấu đã đọc. Gọi trong withLock_. */
function settleNotices_(bookingId, events) {
  var t = table_('NOTIFICATIONS');
  t.all().forEach(function (n) { if (events.indexOf(n.event) !== -1 && n.entity_id === bookingId && !isRead_(n)) t.update(n, { read: true }); });
}

/**
 * Job mỗi giờ (câu 29, đổi 01/11 chunk 5J). Phải gọi trong withLock_. Không còn tự Hoàn thành.
 *   1. Buổi CONFIRMED quá RESULT_NOTICE_AFTER_HOURS giờ sau giờ kết thúc: ghi result_notice_at, báo đỏ (RESULT_OVERDUE, mức Khẩn)
 *      trên trang quản trị; trang tutor tô đỏ buổi đó.
 *   2. Quá RESULT_EXPIRE_AFTER_HOURS giờ sau giờ kết thúc VÀ đã báo được RESULT_EXPIRE_AFTER_NOTICE_HOURS giờ: NOT_COMPLETED,
 *      auto_reason TUTOR_NO_UPDATE (8.2.0: kết quả cuối, trừ lượt, không lương), mỗi buổi một thông báo RESULT_AUTO_DONE, tính lại
 *      gói. allowExpire false (bảo trì): chỉ báo, không chuyển.
 * Trả số buổi chuyển NOT_COMPLETED.
 */
function resultOverdueInLock_(now, allowExpire) {
  var t = table_('BOOKINGS'), hasCol = 'result_notice_at' in t.colIndex, H = 3600000;
  var hours = outcomeHours_(), notice = hours.RESULT_NOTICE_AFTER_HOURS * H, expire = hours.RESULT_EXPIRE_AFTER_HOURS * H, after = hours.RESULT_EXPIRE_AFTER_NOTICE_HOURS * H;
  var noticed = [], done = [];
  t.filter(function (b) { return b.status === BOOKING_STATUS.CONFIRMED && b.date instanceof Date; }).forEach(function (b) {
    var late = now.getTime() - slotEnd_(b.date, b.slot).getTime();
    if (late < notice) return;
    var at = b.result_notice_at ? new Date(b.result_notice_at) : null;
    if (at && isNaN(at.getTime())) at = null;
    if (!at) {
      // Chưa chạy menu 1 (thiếu cột): coi như đã báo đúng lúc quá hạn xác nhận, để vẫn chuyển sau đủ giờ.
      if (!hasCol) at = new Date(slotEnd_(b.date, b.slot).getTime() + notice);
      else { t.update(b, { result_notice_at: now }); at = now; noticed.push(b); }
    }
    // Soát 5J M2: đang bảo trì (tutor không chọn được kết quả) thì dời mốc báo đỏ theo giờ hiện tại: mở lại xong tutor còn đủ
    // RESULT_EXPIRE_AFTER_NOTICE_HOURS giờ. Thiếu cột (chưa chạy menu 1) thì không dời được.
    if (!allowExpire && hasCol && at.getTime() < now.getTime()) { t.update(b, { result_notice_at: now }); at = now; }
    var o = allowExpire ? lessonOutcome_(b, { by: 'SYSTEM', choice: 'EXPIRE' }, now, hours) : null;
    if (o && o.ok) {
      t.update(b, o.patch);
      logActivity_('SYSTEM', 'RESULT_AUTO_DONE', 'BOOKING', b.booking_id, { tutor: b.tutor_id });
      done.push(b);
    }
  });
  var names = {}; table_('USERS').all().forEach(function (u) { names[u.user_id] = u.name; });
  noticed.forEach(function (b) {
    var exp = new Date(Math.max(slotEnd_(b.date, b.slot).getTime() + expire, now.getTime() + after));
    logActivity_('SYSTEM', 'RESULT_OVERDUE', 'BOOKING', b.booking_id, { tutor: b.tutor_id, expire: fmtDateTime_(exp) });
    notify_('RESULT_OVERDUE', { student_id: b.student_id, tutor_id: b.tutor_id, entity: 'BOOKING', entity_id: b.booking_id, link: rowLink_('BOOKINGS', b._row),
      message: personRef_(b.tutor_id, names[b.tutor_id]) + ' chưa chọn kết quả buổi ' + fmtDayVi_(b.date) + ' ' + b.slot + ' (' + personRef_(b.student_id, names[b.student_id]) + '). Nhắc tutor; tới ' + fmtDateTime_(exp) + ' chưa chọn thì buổi tính là Hoàn thành, tutor không lương.',
      message_en: personRef_(b.tutor_id, names[b.tutor_id]) + ' hasn\'t confirmed the lesson on ' + fmtDayEn_(b.date) + ' ' + b.slot + ' (' + personRef_(b.student_id, names[b.student_id]) + '). Give them a nudge: after ' + fmtDateTime_(exp) + ' it counts as completed, unpaid.' });
  });
  done.forEach(function (b) {
    overdueSettled_(b.booking_id);
    notifyOutcome_('RESULT_AUTO_DONE', b, 'SYSTEM', b.tutor_id, 'không cập nhật kết quả: buổi tính là Hoàn thành, không lương', 'didn\'t confirm the result, so the lesson counts as completed, unpaid');
    afterLock_(function () { mailLessonAutoDone_(b, userById_(b.student_id), userById_(b.tutor_id), new Date(reportDueMs_(b, hours))); });
  });
  var sids = {}; done.forEach(function (b) { sids[b.student_id] = true; });
  Object.keys(sids).forEach(function (sid) { recomputeStudentPackages_(sid, 'SYSTEM'); });
  return done.length;
}

/** Thư "không tính lương" chỉ cho buổi vừa chuyển trong khoảng này (nâng cấp không dồn thư cho buổi cũ). */
var UNPAID_MAIL_MAX_HOURS_ = 48;
/**
 * 8.1.12 (D20), 8.2.0: sau resultOverdueInLock_. Buổi chưa có kết quả được nhắc hai lần: sau RESULT_NOTICE_AFTER_HOURS (result_mail_at)
 * và khi còn không quá RESULT_LAST_CALL_HOURS tới hạn (result_mail2_at); tới cả hai mốc cùng lượt thì chỉ gửi thư lần cuối. Buổi SYSTEM
 * vừa chốt: báo không tính lương. Mỗi tutor một lần gọi mailTutorResults_ mỗi lượt. Không nhắc khi đang bảo trì (tutor không chọn được,
 * mốc còn dời), khi còn yêu cầu huỷ treo (tutor không chọn được), tutor đã khoá, hay khi PAYROLL_STATUSES vẫn tính lương buổi
 * NOT_COMPLETED (câu trong thư sẽ sai). Đánh dấu trong khoá, gửi sau khi nhả khoá; gửi hỏng thì bỏ dấu để giờ sau gửi lại.
 * Trả số buổi đưa vào thư.
 */
function tutorResultMailInLock_(now) {
  var t = table_('BOOKINGS');
  if (!('result_mail_at' in t.colIndex) || !('unpaid_mail_at' in t.colIndex)) return 0;   // chưa chạy menu 1: không chống trùng được
  var active = {};
  ['TUTOR_RESULT_DUE', 'TUTOR_RESULT_LAST', 'TUTOR_RESULT_EXPIRED', 'TUTOR_RESULT_BOTH'].forEach(function (k) { var tpl = emailTemplate_(k); active[k] = !!tpl && tpl.active; });
  var unpaid = cfgList_('PAYROLL_STATUSES').indexOf(BOOKING_STATUS.NOT_COMPLETED) === -1, open = maintMode_() === 'OFF', per = {}, n = 0;
  var lastCall = 'result_mail2_at' in t.colIndex && active.TUTOR_RESULT_LAST ? Number(cfg_('RESULT_LAST_CALL_HOURS')) * 3600000 : 0;
  var of = function (b) { return per[b.tutor_id] || (per[b.tutor_id] = { due: [], last: [], expired: [] }); };
  t.all().forEach(function (b) {
    if (!(b.date instanceof Date) || !unpaid) return;
    if (b.status === BOOKING_STATUS.CONFIRMED && open && slotEnd_(b.date, b.slot) <= now) {
      var info = resultDeadlineInfo_(b, now);
      if (!(info.expireAt > now)) return;
      var last = lastCall > 0 && !b.result_mail2_at && info.expireAt.getTime() - now.getTime() <= lastCall;
      if (!last && !(active.TUTOR_RESULT_DUE && info.overdue && !b.result_mail_at)) return;
      var av = availRow_(b.tutor_id, b.date, b.slot);
      if (!av || av.status !== AVAIL_STATUS.CANCEL_PENDING) of(b)[last ? 'last' : 'due'].push({ booking: b, expireAt: info.expireAt, mailedAt: b.result_mail_at || '' });
    } else if (b.status === BOOKING_STATUS.NOT_COMPLETED && b.result_by === 'SYSTEM' && !b.unpaid_mail_at && b.result_at &&
      now.getTime() - new Date(b.result_at).getTime() < UNPAID_MAIL_MAX_HOURS_ * 3600000) {
      of(b).expired.push({ booking: b });
    }
  });
  var jobs = [];
  Object.keys(per).forEach(function (tid) {
    var tutor = userById_(tid), x = per[tid];
    if (!tutor || tutor.status === USER_STATUS.DISABLED || !tutor.email) return;
    // Admin tắt mẫu nào thì thôi loại thư đó (không đánh dấu, không thử lại mỗi giờ). Tắt mẫu gộp (soát F6): lời nhắc 24 giờ đi trước,
    // buổi không lương chưa đánh dấu nên đi ở lượt sau: vẫn một thư mỗi lượt.
    if (!active.TUTOR_RESULT_EXPIRED) x.expired = [];
    if ((x.due.length || x.last.length) && x.expired.length && !active.TUTOR_RESULT_BOTH) x.expired = [];
    var all = x.due.concat(x.last, x.expired);
    if (!all.length) return;
    all.forEach(function (it) { var s = userById_(it.booking.student_id); it.student = s ? s.name : it.booking.student_id; });
    x.due.forEach(function (it) { t.update(it.booking, { result_mail_at: now }); });
    x.last.forEach(function (it) { t.update(it.booking, { result_mail_at: it.mailedAt || now, result_mail2_at: now }); });
    x.expired.forEach(function (it) { t.update(it.booking, { unpaid_mail_at: now }); });
    n += all.length;
    jobs.push({ tutor: tutor, due: x.due, last: x.last, expired: x.expired });
  });
  if (jobs.length) afterLock_(function () {
    var failed = [];
    jobs.forEach(function (j) {
      var ok = false;
      try { ok = mailTutorResults_(j.tutor, j.due, j.last, j.expired); } catch (e) { afterLockError_(e); }
      if (!ok) failed.push(j);
    });
    if (failed.length) deferWrite_(function () {
      var tb = table_('BOOKINGS');
      failed.forEach(function (j) {
        j.due.forEach(function (it) { var r = tb.byId(it.booking.booking_id); if (r) tb.update(r, { result_mail_at: '' }); });
        j.last.forEach(function (it) { var r = tb.byId(it.booking.booking_id); if (r) tb.update(r, { result_mail_at: it.mailedAt, result_mail2_at: '' }); });
        j.expired.forEach(function (it) { var r = tb.byId(it.booking.booking_id); if (r) tb.update(r, { unpaid_mail_at: '' }); });
      });
    });
  });
  return n;
}

/**
 * D26: học viên báo lỗi phía tutor ở buổi tutor chưa chọn kết quả: thư cho tutor ngay lúc báo, và một thư nhắc khi còn không quá
 * RESULT_LAST_CALL_HOURS tới hạn mà chưa trả lời (báo sát hạn thì một thư). Hạn là đúng hạn trang tutor hiện (resultDueMs_). Gọi trong
 * withLock_ (lúc học viên báo và mỗi giờ): đánh dấu report_mail_at, report_mail2_at, gửi sau khoá, gửi hỏng thì bỏ dấu để giờ sau gửi lại.
 */
function tutorReportMailInLock_(now) {
  var t = table_('BOOKINGS'), tpl = emailTemplate_('TUTOR_STUDENT_REPORT');
  if (!('report_mail_at' in t.colIndex) || maintMode_() !== 'OFF' || !tpl || !tpl.active) return 0;
  var hours = outcomeHours_(), soon = Number(cfg_('RESULT_LAST_CALL_HOURS')) * 3600000, pay = cfgList_('PAYROLL_STATUSES'), jobs = [];
  t.filter(function (b) { return b.student_report === STUDENT_REPORT.TUTOR_FAULT && !b.tutor_claim && !b.report_mail2_at && b.date instanceof Date; }).forEach(function (b) {
    var due = resultDueMs_(b, hours), left = due - now.getTime();
    if (left <= 0 || !awaitsTutorAnswer_(b, adminResult_(b)) || payUnits_(b, pay)) return;
    var sent = b.report_mail_at || '', last = soon > 0 && left <= soon;
    if (sent && !last) return;
    var tutor = userById_(b.tutor_id);
    if (!tutor || tutor.status === USER_STATUS.DISABLED || !tutor.email) return;
    t.update(b, last ? { report_mail_at: sent || now, report_mail2_at: now } : { report_mail_at: now });
    jobs.push({ booking: b, tutor: tutor, student: userName_(b.student_id), due: new Date(due), sent: sent });
  });
  if (jobs.length) afterLock_(function () {
    var failed = jobs.filter(function (j) {
      try { return !mailTutorReport_(j.tutor, j.booking, j.student, j.due, !!j.sent); } catch (e) { afterLockError_(e); return true; }
    });
    if (failed.length) deferWrite_(function () {
      var tb = table_('BOOKINGS');
      failed.forEach(function (j) { var r = tb.byId(j.booking.booking_id); if (r) tb.update(r, { report_mail_at: j.sent, report_mail2_at: '' }); });
    });
  });
  return jobs.length;
}

/** Hạn xác nhận của một buổi chưa có kết quả: { overdue, expireAt } để trang tutor, admin hiện (chunk 5J). */
function resultDeadlineInfo_(b, now) {
  var hours = outcomeHours_();
  return { overdue: now.getTime() - slotEnd_(b.date, b.slot).getTime() >= hours.RESULT_NOTICE_AFTER_HOURS * 3600000, expireAt: new Date(resultDueMs_(b, hours)) };
}

/**
 * Admin chọn kết quả thay tutor (chunk 5J): buổi đã bắt đầu còn CONFIRMED, hoặc đã thành NOT_COMPLETED.
 * 8.1.14: buổi ĐÃ có kết quả (tutor hay admin ghi) cũng đổi lại được, vì học viên có thể báo ngược với tutor. Phải có opts.confirm,
 * không thì trả NEED_CONFIRM. Lương, lượt, ngày bù tính lại theo kết quả mới (rút lại ngày bù nếu buổi hết được bù).
 * result: COMPLETED hoặc STUDENT_ABSENT (Vắng tutor: adminMarkTutorAbsent_). Tính lương theo kết quả admin chọn.
 */
function adminSetResult_(bookingId, actor, result, opts) {
  if (['COMPLETED', 'STUDENT_ABSENT'].indexOf(result) === -1) return { ok: false, reason: REASONS.INVALID_INPUT };
  return withLock_(function () {
    var b = table_('BOOKINGS').byId(bookingId);
    if (!b) return { ok: false, reason: REASONS.NOT_FOUND };
    var over = RESULT_OVERWRITE_.indexOf(String(b.status)) !== -1 || (result === BOOKING_STATUS.COMPLETED && isAutoDone_(b));   // E17: trả lương cho buổi tự hoàn thành phải xác nhận
    var disputed = b.dispute === DISPUTE.OPEN;
    // Buổi tự hoàn thành đang xem xét: "Hoàn thành" là giữ nguyên (không lương); đóng rồi chọn lại mới tính lương.
    if (b.status === result || (disputed && result === BOOKING_STATUS.COMPLETED && isAutoDone_(b))) return keepResultInLock_(b, actor);
    if ((!over && b.status !== BOOKING_STATUS.CONFIRMED && b.status !== BOOKING_STATUS.NOT_COMPLETED)) return { ok: false, reason: REASONS.INVALID_INPUT };
    if (getNow_() < slotStart_(b.date, b.slot)) return { ok: false, reason: REASONS.TOO_EARLY };
    if (over && !(opts && opts.confirm)) return { ok: false, reason: 'NEED_CONFIRM', status: b.status };
    var prev = b.status;
    var patch = Object.assign(resultReset_(b), disputeClosePatch_(b), { status: result, result_at: getNow_(), result_by: actor });
    table_('BOOKINGS').update(b, patch);
    recomputeStudentPackages_(b.student_id, actor, { restart: bookingId });
    overdueSettled_(bookingId);
    logActivity_(actor, 'ADMIN_RESULT', 'BOOKING', bookingId, { result: result, from: prev });
    noteBookingAct_('ADMIN_RESULT', b, actor, over ? 'đổi kết quả từ ' + (BOOKING_STATUS_VI[prev] || prev) + ' sang ' + (BOOKING_STATUS_VI[result] || result) : 'chọn kết quả ' + (BOOKING_STATUS_VI[result] || result),
      over ? 'changed the result from ' + (BOOKING_STATUS_EN_[prev] || prev) + ' to ' + (BOOKING_STATUS_EN_[result] || result) : 'set the result to ' + (BOOKING_STATUS_EN_[result] || result));
    if (disputed) disputeClosed_(b, actor);
    return { ok: true };
  });
}

function tutorBookings_(tutorId) { return table_('BOOKINGS').filter(function (b) { return b.tutor_id === tutorId; }); }
/** Buổi còn ở lịch sắp tới hoặc danh sách cần xác nhận: CONFIRMED, hoặc học viên đã báo mà tutor còn trả lời được. */
function tutorOpen_(b, now) {
  if (b.status === BOOKING_STATUS.CONFIRMED) return true;
  if (!b.student_report) return false;
  var cfg = outcomeCfg_(b);
  return awaitsTutorAnswer_(b, cfg.adminResult) && now.getTime() < resultDueMs_(b, cfg);
}
/** Buổi chưa có kết quả đang chờ duyệt yêu cầu huỷ của tutor (chưa ghi kết quả được). */
function pendingCancel_(b) {
  var av = b.status === BOOKING_STATUS.CONFIRMED ? availRow_(b.tutor_id, b.date, b.slot) : null;
  return !!av && av.status === AVAIL_STATUS.CANCEL_PENDING;
}
/**
 * Một trang lịch sử của tutor: mọi buổi trừ buổi chờ đổi tutor và buổi còn ở lịch sắp tới. Buổi đã bắt đầu còn chờ kết quả cũng nằm đây;
 * canChoose: máy chủ đang nhận kết quả cho buổi đó (còn hạn, không kẹt yêu cầu huỷ). Trả { items, more }.
 */
function tutorHistory_(tutorId, offset) {
  var now = getNow_();
  var page = historyPage_(tutorBookings_(tutorId).filter(function (b) {
    return b.status !== BOOKING_STATUS.PENDING_REASSIGN && !(now < slotStart_(b.date, b.slot) && tutorOpen_(b, now));
  }), offset, now, 'HISTORY_PAGE_TUTOR');
  return { more: page.more, items: page.rows.map(function (b) {
    var s = userById_(b.student_id) || {};
    var item = Object.assign({ bookingId: b.booking_id, date: dateKey_(b.date), slot: b.slot, status: b.status, student: s.name || '', ended: slotEnd_(b.date, b.slot) <= now }, lessonExtras_(b, now, true, s));
    item.canChoose = item.dueAt !== '' && !pendingCancel_(b);
    return item;
  }) };
}
/**
 * Khung nhắc đầu trang tutor: mọi buổi ĐÃ KẾT THÚC chưa xác nhận (D27). urgent: còn không quá RESULT_LAST_CALL_HOURS giờ. Buổi học viên tự báo (STUDENT_FAULT)
 * đã ghi và đã có lương nên không nhắc (vẫn trả lời được ở toConfirm); học viên báo lỗi tutor thì còn nhắc tới khi trả lời hoặc hết hạn.
 */
function tutorBanners_(toConfirm, now) {
  var soon = Number(cfg_('RESULT_LAST_CALL_HOURS')) * 3600000, hours = outcomeHours_(), t = table_('BOOKINGS');
  return toConfirm.filter(function (x) { return x.ended && x.studentReport !== STUDENT_REPORT.STUDENT_FAULT; }).map(function (x) {
    var left = resultDueMs_(t.byId(x.bookingId), hours) - now.getTime();
    return { kind: 'RESULT_DUE', bookingId: x.bookingId, key: x.key, date: x.date, slot: x.slot, student: x.student.name, dueAt: x.dueAt, urgent: left <= soon };
  });
}

/** Lịch dạy của chính tutor: sắp tới và chờ xác nhận. Chỉ tên, level, ghi chú học viên (câu 35). */
function tutorScheduleFor_(tutorId) {
  var now = getNow_(), out = { upcoming: [], toConfirm: [], notDone: [] }, pay = cfgList_('PAYROLL_STATUSES'), week = now.getTime() - 7 * 86400000;
  var mine = tutorBookings_(tutorId);
  // 8.1.12 (D20): buổi vừa thành Không hoàn thành trong 7 ngày (không lương), để tutor kịp báo admin.
  mine.filter(function (b) { return b.status === BOOKING_STATUS.NOT_COMPLETED && b.result_at && new Date(b.result_at).getTime() >= week && !payUnits_(b, pay); })
    .sort(function (a, b) { return slotStart_(b.date, b.slot) - slotStart_(a.date, a.slot); })
    .forEach(function (b) { var s = userById_(b.student_id) || {}; out.notDone.push(Object.assign({ bookingId: b.booking_id, date: dateKey_(b.date), slot: b.slot, student: s.name || '' }, lessonExtras_(b, now, true, s))); });
  mine.filter(function (b) { return tutorOpen_(b, now); })
    .sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot); })
    .forEach(function (b) {
      var s = userById_(b.student_id) || {};
      // Chunk 5J: quá hạn xác nhận thì tô đỏ, kèm giờ sẽ thành Không hoàn thành (chuỗi, không gửi Date ra trình duyệt).
      var dlInfo = slotStart_(b.date, b.slot) <= now ? resultDeadlineInfo_(b, now) : null;
      var item = { ended: !!dlInfo && slotEnd_(b.date, b.slot) <= now, pendingCancel: !!dlInfo && pendingCancel_(b), bookingId: b.booking_id, date: dateKey_(b.date), label: fmtDayEn_(b.date), slot: b.slot, meetLink: b.meet_link, inviteWhen: calendarInviteWhen_(b, now),
        overdue: !!(dlInfo && dlInfo.overdue), expireAt: dlInfo ? fmtDateTime_(dlInfo.expireAt) : '',
        student: { name: s.name || '', level: s.level || '', note: s.note || '' } };
      Object.assign(item, lessonExtras_(b, now, true, s));
      if (slotStart_(b.date, b.slot) <= now) out.toConfirm.push(item); else out.upcoming.push(item);
    });
  return out;
}

/**
 * Số buổi của một tutor theo tháng (tháng này và tháng trước), dùng đúng luật của báo cáo lương computeMonthReport_.
 * toConfirm: buổi đã diễn ra trong tháng mà tutor chưa xác nhận (quá RESULT_EXPIRE_AFTER_HOURS giờ thì hệ thống chốt không lương).
 */
function tutorMonthStats_(tutorId) {
  var now = getNow_(), out = [];
  [0, 1].forEach(function (back) {
    var d = new Date(now.getFullYear(), now.getMonth() - back, 1), y = d.getFullYear(), m = d.getMonth() + 1;
    // Cùng luật với báo cáo lương (countPayroll_), nhưng chỉ đọc BOOKINGS của tutor này (không đọc PAYMENTS, MAIL_LOG).
    var from = new Date(y, m - 1, 1), to = new Date(y, m, 0), pay = cfgList_('PAYROLL_STATUSES');
    var t = { COMPLETED: 0, STUDENT_ABSENT: 0, TECH_PAID: 0, TECH_UNPAID: 0, TUTOR_ABSENT: 0, NOT_COMPLETED: 0, payable: 0 }, waiting = 0, disputed = 0;
    table_('BOOKINGS').filter(function (b) { return b.tutor_id === tutorId && b.date >= from && b.date <= to; }).forEach(function (b) {
      // Buổi đang xem xét đếm riêng, không nằm trong dòng kết quả nào (lương tạm giữ nên không đổi số buổi được trả).
      if (b.dispute === DISPUTE.OPEN) disputed++; else countPayroll_(t, b, pay);
      if (b.status === BOOKING_STATUS.CONFIRMED && slotStart_(b.date, b.slot) <= now) waiting++;
    });
    t.payable += t.TECH_PAID;
    out.push({ month: pad2_(m) + '/' + y, completed: t.COMPLETED, studentAbsent: t.STUDENT_ABSENT, techPaid: t.TECH_PAID, techUnpaid: t.TECH_UNPAID,
      tutorAbsent: t.TUTOR_ABSENT, notCompleted: t.NOT_COMPLETED, payable: t.payable, toConfirm: waiting, disputed: disputed });
  });
  return { months: out };
}
