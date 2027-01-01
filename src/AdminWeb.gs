/**
 * AdminWeb.gs · Trang quản trị 8.1.11: Tổng quan, xử lý việc ngay trên web, Báo cáo
 *
 * Mọi hàm api* bắt đầu bằng requireRole_(token, 'ADMIN') (luật 6). Ba quy tắc của file này:
 *   1. KHÔNG có luật nghiệp vụ riêng. Việc chờ admin lấy từ adminPendingTasks_ (Digest.gs), thao tác chạy đúng đường của
 *      dropdown Sheets (handleAdminEdit_, Admin.gs), số lương lấy từ payrollFor_ và countPayroll_, hậu quả ghi trong hộp
 *      xác nhận tính bằng các hàm luật sẵn có (payUnits_, bookingDeducts_, bookingCompensable_).
 *   2. Dòng đã đổi từ lúc trang đọc (Sheets hay một admin khác) thì báo STALE, không ghi đè.
 *   3. Trang đầu (apiAdminHome) chỉ đọc các tab trang cũ đã đọc; biểu đồ và báo cáo là lượt gọi riêng, tải sau khung.
 *
 *   apiAdminStats       số buổi theo ngày và theo trạng thái (7 hoặc 14 ngày), số liệu tháng
 *   apiAdminActionInfo  các lựa chọn làm được với một buổi hoặc một yêu cầu xin huỷ, hậu quả từng lựa chọn, tutor trống
 *   apiAdminAct         chạy một lựa chọn (như chọn trong dropdown của Sheets)
 *   apiAdminReport      bảng lương một tháng theo tutor, buổi đặc biệt
 */

var ADMIN_TASK_LIMIT_ = 100;

// ── Tổng quan ──

/** Hàm thuần: độ gấp của một việc theo hạn chót (mili giây; 0 = không có hạn). */
function adminUrgency_(deadlineMs, nowMs) {
  if (!deadlineMs) return 'normal';
  if (deadlineMs <= nowMs) return 'overdue';
  return deadlineMs - nowMs <= 86400000 ? 'today' : 'normal';
}

/**
 * Việc cần xử lý cho trang Tổng quan, gấp nhất trước. Thông báo Khẩn, Cần xử lý chưa đọc (không gắn với việc nào ở trên)
 * chỉ đếm, xem ở tab Thông báo.
 */
function adminOverviewTasks_(now, byId) {
  var nowMs = now.getTime(), tasks = [], unread = { CRITICAL: 0, WARNING: 0 }, order = Object.keys(DIGEST_TASKS_), defs = null;
  var link = rowLinker_();
  var name = function (id) { return (byId[id] || {}).name || id || ''; };
  adminPendingTasks_(now).forEach(function (x) {
    if (x.notif) { unread[x.kind]++; return; }
    var r = x.ref.row, k = x.kind, deadline = null, why = '', since = null;
    var t = { kind: k, link: link(x.ref.tab, r._row) };
    if (k !== 'REGISTRATION') t.key = seenKey_(x.ref.tab, r);
    if (k === 'REGISTRATION') {
      var def = (defs = defs || pkgDefs_())[r.package_code];   // chỉ đọc PACKAGES khi có đăng ký chờ
      t.id = r.reg_id; t.name = String(r.name || ''); t.pkg = String(def ? def.name : r.package_code || ''); t.pkgEn = String(def ? def.name_en : ''); since = r.created_at ? new Date(r.created_at) : null;
    } else {
      t.date = dateKey_(r.date); t.slot = r.slot;
      var bk = k === 'TUTOR_CANCEL' ? x.ref.booking : r;
      t.id = k === 'TUTOR_CANCEL' ? r.avail_id : r.booking_id;
      t.bookingId = bk ? bk.booking_id : ''; t.bookingKey = bk ? seenKey_('BOOKINGS', bk) : ''; t.bookingLink = bk ? link('BOOKINGS', bk._row) : ''; t.tutor = name(r.tutor_id); t.student = bk ? name(bk.student_id) : '';
      if (k === 'TUTOR_CANCEL') { deadline = new Date(slotStart_(r.date, r.slot).getTime() - Number(cfg_('TUTOR_CANCEL_DECIDE_BEFORE_HOURS')) * 3600000); why = 'auto_reject'; }
      else if (k === 'STUCK') { deadline = slotStart_(r.date, r.slot); why = 'lesson'; }
      else if (k === 'TECH') { deadline = techTaskDue_(r); why = 'tech'; }
    }
    var dl = deadline && !isNaN(deadline.getTime()) ? deadline.getTime() : 0;
    t.deadline = dl ? fmtDateTime_(deadline) : ''; t.deadlineKind = dl ? why : '';
    t.since = since && !isNaN(since.getTime()) ? fmtDateTime_(since) : '';
    t.urgency = adminUrgency_(dl, nowMs);
    t._dl = dl || 8.64e15; t._k = order.indexOf(k);
    tasks.push(t);
  });
  var rank = { overdue: 0, today: 1, normal: 2 };
  tasks.sort(function (a, b) { return rank[a.urgency] - rank[b.urgency] || a._dl - b._dl || a._k - b._k || String(a.id).localeCompare(String(b.id)); });
  var total = tasks.length, kinds = {};
  tasks.forEach(function (t) { kinds[t.kind] = (kinds[t.kind] || 0) + 1; });   // đếm trước khi cắt: các ô của khung lớn cộng lại đúng bằng total
  tasks = tasks.slice(0, ADMIN_TASK_LIMIT_);
  tasks.forEach(function (t) { delete t._dl; delete t._k; });
  return { tasks: tasks, total: total, kinds: kinds, unreadOther: unread };
}

/** Buổi hôm nay theo giờ, kèm giai đoạn: upcoming (sắp tới), live (đang học), done (đã có kết quả), waiting (xong, chưa có kết quả). */
function adminTodayTimeline_(bks, now, byId) {
  var link = rowLinker_();
  return adminLessonsToday_(bks, now).sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot) || String(a.booking_id).localeCompare(String(b.booking_id)); }).map(function (b) {
    var v = adminBookingView_(b, byId, link);
    v.phase = b.status !== BOOKING_STATUS.CONFIRMED && b.status !== BOOKING_STATUS.PENDING_REASSIGN ? 'done'
      : slotStart_(b.date, b.slot) > now ? 'upcoming' : slotEnd_(b.date, b.slot) > now ? 'live' : 'waiting';
    return v;
  });
}

/** Hàm thuần: nhóm trạng thái của một buổi trên biểu đồ. */
function adminDayGroup_(b, now) {
  var s = String(b.status);
  if (s === BOOKING_STATUS.COMPLETED) return 'done';
  if (s === BOOKING_STATUS.STUDENT_ABSENT || s === BOOKING_STATUS.TUTOR_ABSENT || s === BOOKING_STATUS.TECH_ISSUE) return 'issue';
  if (/^CANCELLED/.test(s)) return 'cancelled';
  if (s === BOOKING_STATUS.NOT_COMPLETED || slotEnd_(b.date, b.slot) <= now) return 'waiting';
  return 'booked';
}
var ADMIN_GROUPS_ = ['done', 'booked', 'waiting', 'issue', 'cancelled'];

/**
 * Biểu đồ và số liệu tháng (chỉ đọc BOOKINGS, USERS, CONFIG). Cửa sổ 7 ngày: 3 ngày trước, hôm nay, 3 ngày sau;
 * 14 ngày: 10 ngày trước, hôm nay, 3 ngày sau.
 */
function adminStats_(days) {
  var n = Number(days) === 14 ? 14 : 7, now = getNow_(), today = toMidnight_(now), from = addDays_(today, -(n - 4));
  var out = [], byKey = {};
  for (var i = 0; i < n; i++) {
    var k = dateKey_(addDays_(from, i)), d = { date: k };
    ADMIN_GROUPS_.forEach(function (g) { d[g] = 0; });
    byKey[k] = d; out.push(d);
  }
  var mFrom = new Date(today.getFullYear(), today.getMonth(), 1), mTo = new Date(today.getFullYear(), today.getMonth() + 1, 0), pays = cfgList_('PAYROLL_STATUSES'), byId = usersById_();
  var month = { key: dateKey_(mFrom).substring(0, 7), total: 0, done: 0, upcoming: 0, payable: 0, amount: 0, unusual: 0, waiting: 0, cancelled: 0 };
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date)) return;
    var g = adminDayGroup_(b, now), day = byKey[dateKey_(b.date)];
    if (day) day[g]++;
    if (b.date < mFrom || b.date > mTo) return;
    if (g === 'cancelled') month.cancelled++; else month.total++;
    if (g === 'done') month.done++;
    if (g === 'booked') month.upcoming++;
    if (g === 'waiting') month.waiting++;
    if (PAY_SPECIAL_STATUSES_.indexOf(String(b.status)) !== -1) month.unusual++;
    var u = payUnits_(b, pays);
    month.payable += u; month.amount += u * Number((byId[b.tutor_id] || {}).rate_vnd || 0);
  });
  return { today: dateKey_(today), days: out, month: month };
}

function apiAdminStats(token, days) {
  return apiWrap_('apiAdminStats', function () {
    requireRole_(token, 'ADMIN');
    return { ok: true, data: adminStats_(days) };
  });
}

// ── Xử lý ngay trên web ──

var ADMIN_CHOICE_STATUS_ = { COMPLETE: 'COMPLETED', ABSENT_STUDENT: 'STUDENT_ABSENT', ABSENT_TUTOR: 'TUTOR_ABSENT' };
/** Hàm thuần: lựa chọn làm được với một buổi lúc now (đúng những lựa chọn mà dropdown admin_action chạy thành công). */
function adminBookingChoices_(b, now) {
  if (!(b.date instanceof Date)) return [];
  var s = String(b.status), started = !(now < slotStart_(b.date, b.slot)), out = [];
  var results = Object.keys(ADMIN_CHOICE_STATUS_);
  // 8.2.0: đang xem xét thì kết quả nào (kể cả kết quả đang có) cũng đóng xem xét.
  if (b.dispute === DISPUTE.OPEN) return results;
  if (s === BOOKING_STATUS.CONFIRMED) out = started ? results : ['REASSIGN'];
  else if (s === BOOKING_STATUS.PENDING_REASSIGN) out = started ? ['ABSENT_TUTOR'] : ['REASSIGN'];
  else if (s === BOOKING_STATUS.NOT_COMPLETED) out = results;
  // 8.1.14: buổi đã có kết quả vẫn duyệt lại được. 8.2.2 (E5): buổi Vắng học viên chưa ai xem thì có thêm chính kết quả đó (giữ nguyên).
  else if (RESULT_OVERWRITE_.indexOf(s) !== -1 && started) out = results.filter(function (k) { return ADMIN_CHOICE_STATUS_[k] !== s || (s === BOOKING_STATUS.STUDENT_ABSENT && !adminHandled_(b)); });
  return out;
}

/** Buổi đang chờ admin làm gì đó (dòng buổi hiện nút "Xử lý"; buổi đã xong vẫn sửa được trong hộp chi tiết). */
function adminNeedsAction_(b, now) {
  var s = String(b.status);
  if (!(b.date instanceof Date)) return false;
  if (s === BOOKING_STATUS.CONFIRMED) return false;   // 8.2.4: chờ tutor chọn kết quả, hết hạn thì luật tự chốt; admin vẫn ghi được trong hộp chi tiết
  if (s === BOOKING_STATUS.PENDING_REASSIGN || b.dispute === DISPUTE.OPEN) return true;
  if (s === BOOKING_STATUS.NOT_COMPLETED) return !adminHandled_(b);
  return techTaskOpen_(b, now);
}

/** Mã lựa chọn trên web → đúng chữ của dropdown trong Sheets. */
function adminSheetValue_(kind, choice) {
  var keyOf = function (map, v) { return Object.keys(map).filter(function (k) { return map[k] === v; })[0] || ''; };
  if (kind === 'cancel') return { AUTO: TUTOR_CANCEL_DECISION.AUTO, ASSIGN: TUTOR_CANCEL_DECISION.ASSIGN, CANCEL: TUTOR_CANCEL_DECISION.CANCEL, REJECT: TUTOR_CANCEL_DECISION.REJECT }[choice] || '';
  if (ADMIN_CHOICE_STATUS_[choice]) return keyOf(ADMIN_RESULT_ACTIONS_, ADMIN_CHOICE_STATUS_[choice]);
  return choice === 'REASSIGN' ? BOOKING_ADMIN_ACTIONS[1] : '';
}

function adminMs_(v) { if (!v) return ''; var t = new Date(v).getTime(); return isNaN(t) ? String(v) : String(t); }
/** Dấu trạng thái của dòng buổi học lúc trang đọc: đổi bất kỳ ô nào quyết định kết quả thì dấu đổi. */
function adminBookingState_(b) {
  return [b.status, b.tutor_id, b.tech_fault || '', adminMs_(b.tech_decided_at), b.date instanceof Date ? dateKey_(b.date) : '', b.slot, adminMs_(b.result_at), adminMs_(b.admin_done_at),
    b.student_report || '', b.tutor_claim || '', b.dispute || '', rowMark_('BOOKINGS', b)].join('|');
}
function adminCancelState_(a) {
  var bk = a.date instanceof Date ? bookingAtSlot_(a.tutor_id, a.date, a.slot) : null;
  return [a.status, a.tutor_id, a.date instanceof Date ? dateKey_(a.date) : '', a.slot, bk ? adminBookingState_(bk) : ''].join('|');
}

/** Tutor trống nhận được buổi này (đúng danh sách reassignBookingInLock_ xét), ít việc trước. */
function adminFreeTutors_(b, byId) {
  return buildTutorCandidates_(b.date, b.slot, activeTutors_(), table_('AVAILABILITY').all(),
    table_('BOOKINGS').all().filter(function (x) { return x.booking_id !== b.booking_id; }), [b.tutor_id])
    .sort(function (a, c) { return a.load - c.load || String(a.tutor_id).localeCompare(String(c.tutor_id)); })
    .map(function (c) { var u = byId[c.tutor_id]; return { id: c.tutor_id, key: u ? seenKey_('USERS', u) : c.tutor_id, name: (u || {}).name || c.tutor_id, load: c.load }; });
}

/** Hậu quả của việc đổi buổi b theo patch: lương, lượt, bù ngày, trước và sau, tính bằng chính các hàm luật. */
function adminOutcome_(b, patch, rate, pays) {
  var nb = Object.assign({}, b, patch), u = payUnits_(nb, pays);
  var out = { paid: u > 0, amount: u * rate, deducts: bookingDeducts_(nb), comp: bookingCompensable_(nb),
    wasPaid: payUnits_(b, pays) > 0, wasDeducts: bookingDeducts_(b), wasComp: bookingCompensable_(b) };
  if (out.deducts && !out.wasDeducts) out.over = adminOverLimit_(b);
  return out;
}
/** 8.1.14: buổi này bị trừ lượt lại mà gói đã dùng hết lượt (học viên đã đặt buổi khác bằng lượt được trả): số buổi vượt, không vượt thì 0. */
function adminOverLimit_(b) {
  var sp = table_('STUDENT_PACKAGES').byId(b.sp_id), def = sp && pkgDefs_()[sp.package_code];
  var limit = def ? pkgSessionLimit_(sp, def) : 0;
  return limit > 0 ? Math.max(0, spConsumingBookings_(sp, studentBookings_(b.student_id)).length + 1 - limit) : 0;
}
/**
 * 8.1.14: việc SẼ xảy ra với gói khi buổi b đổi theo patch, tính thử bằng chính hàm tính gói (không ghi gì). null khi chưa có cột bù ngày.
 *   back: ngày bù bị rút; kept, blockers: ngày bù giữ lại vì học viên đã đặt các buổi đó; endFrom, endTo: hạn gói trước và sau;
 *   startFrom, startTo: ngày bắt đầu gói dời theo buổi mốc mới (startTo trống: gói trở về chưa bắt đầu);
 *   mail: thư học viên nhận: 'comp' (được cộng ngày), 'dates' (hạn gói đổi), '' (không có thư); theo đúng compEvents_;
 *   startKept: đáng lẽ dời mà không dời được (gói hết hạn đã lâu, hoặc gói sau đã chạy: pkgRestart_).
 */
function adminResultFacts_(b, patch) {
  if (!pkgCompReady_()) return null;
  var sid = b.student_id, nb = Object.assign({}, b, patch), by = {}, id = String(b.booking_id), f = { back: 0, kept: 0, blockers: [], endFrom: '', endTo: '', startFrom: '', startTo: '', startKept: '', mail: '' };
  by[sid] = studentBookings_(sid).map(function (x) { return String(x.booking_id) === id ? nb : x; });
  (recomputeCompFor_(sid, 'DRYRUN', { dryRun: true, byStudent: by, restart: id }) || []).forEach(function (c) {
    if (String(c.sp_id) === String(b.sp_id) && c.before.end !== c.after.end) { f.endFrom = c.before.end; f.endTo = c.after.end; }
    if (String(c.sp_id) === String(b.sp_id) && c.before.start !== c.after.start) { f.startFrom = c.before.start; f.startTo = c.after.start; }
    var ev = (c.raw || []).map(function (e) { return e.type; }), live = c.after.status !== PKG_STATUS.INACTIVE;
    if (ev.indexOf('COMP_TO_NEXT') !== -1 || (live && ev.indexOf('COMP_EXTENDED') !== -1)) f.mail = 'comp';
    else if (!f.mail && live && c.before.end && c.after.end && c.before.end !== c.after.end && (c.restarted || ev.indexOf('COMP_RETRACTED') !== -1)) f.mail = 'dates';
    (c.raw || []).forEach(function (e) {
      if (!e.b || String(e.b.booking_id) !== id) return;
      if (e.type === 'COMP_RETRACTED') f.back = e.days;
      if (e.type === 'COMP_RETRACT_BLOCKED') { f.kept = e.days; f.blockers = e.blockers; }
    });
  });
  var rec = !bookingCompensable_(nb) && props_().getProperty('COMPNEXT_' + id), cn = rec ? compNextBlock_(rec, by[sid]) : null;
  if (cn && cn.tgt && cn.days) { if (cn.block.length) { f.kept = cn.days; f.blockers = cn.block; } else { f.back = cn.days; f.mail = f.mail || 'dates'; } }
  var sp = table_('STUDENT_PACKAGES').byId(b.sp_id), st = sp && sp.start_date_locked instanceof Date ? sp.start_date_locked : null;
  if (st && !f.startFrom && String(sp.start_source) === 'LOCKED' && bookingAnchors_(b) !== bookingAnchors_(nb) &&
    (bookingAnchors_(nb) ? b.date < st : String(sp.start_booking_id) === id)) f.startKept = dateKey_(st);
  return f;
}
/** Các ô quyết định lương, lượt, bù khi buổi chuyển sang kết quả target. */
function adminResultPatch_(target) { return { status: target, tech_fault: '', tech_decided_at: '', payroll_override: '', dispute: '' }; }
/** Ngày của gói sẽ đổi thế nào, các mẩu câu tiếng Việt cho admin_note. */
function resultDatesText_(f) {
  if (!f) return [];
  var dm = function (k) { return k.split('-').reverse().join('/'); };
  return [].concat(f.endFrom && f.endTo ? ['hạn gói ' + dm(f.endFrom) + ' thành ' + dm(f.endTo)] : [],
    f.startFrom ? [f.startTo ? 'ngày bắt đầu gói dời từ ' + dm(f.startFrom) + ' sang ' + dm(f.startTo) : 'gói trở về CHƯA bắt đầu (trước đó bắt đầu ' + dm(f.startFrom) + ')'] : [],
    f.startKept ? ['ngày bắt đầu gói ' + dm(f.startKept) + ' đã chốt, KHÔNG dời (cần thì chỉnh ở comp_days_admin)'] : []);
}
/** Hậu quả của việc đổi kết quả, một câu tiếng Việt cho ô admin_note trong Sheets (trang web có danh sách riêng). */
function resultChangeText_(b, target) {
  var o = adminOutcome_(b, adminResultPatch_(target), 0, cfgList_('PAYROLL_STATUSES')), f = adminResultFacts_(b, adminResultPatch_(target));
  var lost = !f ? 'KHÔNG còn được bù' : f.back ? 'KHÔNG còn được bù, rút lại ' + f.back + ' ngày bù' : f.kept ? 'KHÔNG còn được bù nhưng GIỮ ' + f.kept + ' ngày bù vì học viên đã đặt buổi ' + f.blockers.join(', ') + ' trong những ngày đó' : 'KHÔNG còn được bù (trước đó chưa cộng ngày nào)';
  var say = function (was, now, gain, lose, yes, no) { return now === was ? (now ? yes : no) : now ? gain : lose; };
  return [say(o.wasPaid, o.paid, 'tutor ĐƯỢC tính lương', 'tutor MẤT lương buổi này', 'tutor vẫn có lương', 'tutor vẫn không lương'),
    say(o.wasDeducts, o.deducts, 'học viên BỊ trừ lượt', 'học viên được trả lại lượt', 'học viên vẫn bị trừ lượt', 'học viên vẫn không bị trừ lượt'),
    say(o.wasComp, o.comp, 'được bù', lost, 'vẫn được bù', 'không bù')]
    .concat(resultDatesText_(f))
    .concat(o.over ? ['gói VƯỢT ' + o.over + ' buổi so với số lượt'] : []).join(', ');
}

function adminBookingInfo_(b) {
  var now = getNow_(), byId = usersById_(), pays = cfgList_('PAYROLL_STATUSES'), rate = Number((byId[b.tutor_id] || {}).rate_vnd || 0);
  var keys = adminBookingChoices_(b, now), tutors = keys.indexOf('REASSIGN') !== -1 ? adminFreeTutors_(b, byId) : [];
  var S = BOOKING_STATUS;
  var choices = keys.map(function (key) {
    var c = { key: key };
    // E5: chính kết quả đang có = giữ nguyên, không đổi gì ngoài việc đóng xem xét.
    var keeps = ADMIN_CHOICE_STATUS_[key] === String(b.status) || (key === 'COMPLETE' && b.dispute === DISPUTE.OPEN && isAutoDone_(b));
    var patch = keeps ? (b.dispute === DISPUTE.OPEN ? { dispute: DISPUTE.CLOSED } : null) : ADMIN_CHOICE_STATUS_[key] ? adminResultPatch_(ADMIN_CHOICE_STATUS_[key]) : null;
    if (patch) { c.out = adminOutcome_(b, patch, rate, pays); c.out.facts = adminResultFacts_(b, patch); }
    if (b.dispute === DISPUTE.OPEN) c.closesDispute = true;
    if (keeps) { c.current = true; if (!c.closesDispute) c.mail = 'none'; if (isAutoDone_(b)) c.unpaidKeep = true; }
    if (key === 'REASSIGN') {
      c.mail = tutors.length ? 'reassign' : 'cancel_lesson';
      if (!tutors.length) c.out = adminOutcome_(b, { status: S.CANCELLED_TUTOR }, rate, pays);
    }
    if (ADMIN_CHOICE_STATUS_[key] && !keeps) c.overwrite = RESULT_OVERWRITE_.indexOf(String(b.status)) !== -1 || (key === 'COMPLETE' && isAutoDone_(b));
    return c;
  });
  var v = adminBookingView_(b, byId, rowLinker_());
  // 8.2.0: học viên nói gì (lúc nào), tutor nói gì ('' = chưa trả lời), còn chờ quyết không.
  var said = b.student_report ? { open: b.dispute === DISPUTE.OPEN, student: b.student_report, studentAt: b.student_report_at ? fmtDateTime_(new Date(b.student_report_at)) : '', tutor: b.tutor_claim || '' } : null;
  return { kind: 'booking', id: b.booking_id, key: v.key, state: adminBookingState_(b), booking: v, date: v.date, slot: v.slot, tutor: v.tutor, student: v.student, dispute: said,
    choices: choices, tutors: tutors, sheetLink: rowLink_('BOOKINGS', b._row) };
}

function adminCancelInfo_(a) {
  var byId = usersById_(), bk = bookingAtSlot_(a.tutor_id, a.date, a.slot), pays = cfgList_('PAYROLL_STATUSES');
  var rate = Number((byId[a.tutor_id] || {}).rate_vnd || 0), paid = resultAtSlot_(a.tutor_id, a.date, a.slot), tutors = [], choices = [];
  if (bk && !paid) {
    // BL185: buổi đã bắt đầu thì chỉ còn huỷ buổi hoặc từ chối.
    var started = lessonStarted_(bk);
    tutors = started ? [] : adminFreeTutors_(bk, byId);
    var lost = adminOutcome_(bk, { status: BOOKING_STATUS.CANCELLED_TUTOR }, rate, pays);
    if (!started) choices.push(tutors.length ? { key: 'AUTO', mail: 'reassign' } : { key: 'AUTO', mail: 'cancel_lesson', out: lost });
    if (tutors.length) choices.push({ key: 'ASSIGN', mail: 'reassign' });
    choices.push({ key: 'CANCEL', mail: 'cancel_lesson', out: lost });
  } else if (!paid) choices.push({ key: 'AUTO', mail: 'tutor', slotOnly: true });
  choices.push({ key: 'REJECT', mail: 'tutor' });
  return { kind: 'cancel', id: a.avail_id, key: seenKey_('AVAILABILITY', a), state: adminCancelState_(a), date: dateKey_(a.date), slot: a.slot,
    tutor: { id: a.tutor_id, name: (byId[a.tutor_id] || {}).name || a.tutor_id }, student: bk ? { id: bk.student_id, name: (byId[bk.student_id] || {}).name || bk.student_id } : null,
    bookingId: bk ? bk.booking_id : '', bookingKey: bk ? seenKey_('BOOKINGS', bk) : '', bookingLink: bk ? rowLink_('BOOKINGS', bk._row) : '', resulted: paid ? paid.booking_id : '',
    choices: choices, tutors: tutors, sheetLink: rowLink_('AVAILABILITY', a._row) };
}

/** kind 'booking' (mã BK) hoặc 'cancel' (mã AV của yêu cầu xin huỷ đang chờ). */
function apiAdminActionInfo(token, kind, id) {
  return apiWrap_('apiAdminActionInfo', function () {
    requireRole_(token, 'ADMIN');
    var cancel = kind === 'cancel', tab = cancel ? 'AVAILABILITY' : 'BOOKINGS';
    // 8.2.2 (E4): hộp thoại chỉ mở đúng dòng trang đang hiện; không chắc thì bảo tải lại.
    var seen = seenRow_(tab, id);
    if (seen.reason) return adminFail_('STALE', 'ad.r.STALE');
    var row = table_(tab).byId(seen.id);
    if (!row) return adminFail_(REASONS.NOT_FOUND, 'ad.r.NOT_FOUND');
    if (cancel && (row.status !== AVAIL_STATUS.CANCEL_PENDING || !(row.date instanceof Date))) return adminFail_('STALE', 'ad.r.STALE');
    var info = cancel ? adminCancelInfo_(row) : adminBookingInfo_(row);
    if (!info.choices.length) return adminFail_('STALE', 'ad.r.STALE');
    return { ok: true, data: info };
  });
}

/**
 * Chạy một lựa chọn đúng như admin chọn nó trong dropdown của Sheets: trong một lượt khoá, kiểm dấu trạng thái, ghi ô
 * (admin_action, admin_decision, mã tutor ở admin_note) rồi gọi handleAdminEdit_. Email, Calendar chạy sau khi nhả khoá.
 */
function adminWebAct_(user, kind, id, choice, tutorId, state, note) {
  var cancel = kind === 'cancel', tab = cancel ? 'AVAILABILITY' : 'BOOKINGS', col = cancel ? 'admin_decision' : 'admin_action', at = getNow_();
  var value = adminSheetValue_(cancel ? 'cancel' : 'booking', String(choice || ''));
  if (!value) return adminFail_(REASONS.INVALID_INPUT, 'ad.r.INVALID_INPUT');
  return withLock_(function () {
    var stateOf = cancel ? adminCancelState_ : adminBookingState_;
    var seen = seenRow_(tab, id, { proven: true, mine: function (x) { return stateOf(x) === String(state || ''); } });
    if (seen.reason) return adminFail_('STALE', 'ad.r.STALE');
    var t = table_(tab), row = t.byId(seen.id);
    if (!row) return adminFail_(REASONS.NOT_FOUND, 'ad.r.NOT_FOUND');
    if ((cancel ? adminCancelState_(row) : adminBookingState_(row)) !== String(state || '')) return adminFail_('STALE', 'ad.r.STALE');
    // Lựa chọn không nằm trong danh sách hiện tại (trang cũ, gọi tay): không ghi gì.
    var allowed = cancel ? adminCancelInfo_(row).choices.map(function (c) { return c.key; }) : adminBookingChoices_(row, at);
    if (allowed.indexOf(choice) === -1) return adminFail_(REASONS.INVALID_INPUT, 'ad.r.INVALID_INPUT');
    var patch = {}; patch[col] = value;
    var picked = tutorId ? seenRow_('USERS', tutorId) : { id: '' };
    if (picked.reason) return adminFail_('STALE', 'ad.r.STALE');
    var want = picked.id.toUpperCase(), typed = String(note || '').replace(/‖/g, ' ').replace(/\s+/g, ' ').trim().substring(0, ADMIN_NOTE_MAX_);
    if (choice === 'ASSIGN' && !/^T\d+$/.test(want)) return adminFail_(REASONS.INVALID_INPUT, 'ad.r.INVALID_INPUT');
    // Mã tutor nằm ở admin_note như trong Sheets (để trống là tự chọn). Ghi chú đã có và ghi chú mới gõ được nối, không ghi đè.
    var code = choice === 'ASSIGN' || (choice === 'REASSIGN' && /^T\d{3,}$/.test(want)) ? want : '';
    // Gửi lại cùng ghi chú (bước xác nhận thứ hai, thử lại sau khi tutor bận): không nối lần nữa.
    var old = noteHuman_(row.admin_note), again = typed && (' · ' + old + ' · ').indexOf(' · ' + typed + ' · ') !== -1;
    var human = [old, again ? '' : typed].filter(Boolean).join(' · ');
    if (code || typed || choice === 'REASSIGN') patch.admin_note = noteCompose_(code, human);
    t.update(row, patch);
    var res = handleAdminEdit_(tab, col, row[t.schema.id], value, user.email, { at: at }) || { ok: false, reason: 'STALE' };
    if (res.ok) return { ok: true, data: { id: row[t.schema.id], outcome: res.outcome || '' } };
    if (res.reason === 'NEED_CONFIRM') { var f = adminFail_('NEED_CONFIRM', 'ad.r.CHANGE_CONFIRM'); f.status = res.status; return f; }
    var reason = res.reason || REASONS.INVALID_INPUT, p = adminReasonPair_(reason);
    return { ok: false, reason: reason, message: p.vi, msg: p };
  });
}

var ADMIN_NOTE_MAX_ = 500;
/** note: ghi chú không bắt buộc của admin, vào cột admin_note và báo cáo lương. */
function apiAdminAct(token, kind, id, choice, tutorId, state, note, rid) {
  return apiWrap_('apiAdminAct', function () {
    var u = requireRole_(token, 'ADMIN');
    return idem_(u.user_id + '|adminact', rid, function () { return adminWebAct_(u, kind, id, choice, tutorId, state, note); });
  });
}

// ── Báo cáo ──

function adminPayLine_(l, link, keys) {
  return { bookingId: l.bookingId, key: keys[l.row] || '', bookingLink: link('BOOKINGS', l.row), date: dateKey_(l.date), slot: l.slot, studentId: l.studentId, studentName: l.studentName, tutorId: l.tutorId, tutorName: l.tutorName,
    status: l.status, faultVi: l.faultVi, faultEn: l.faultEn, paid: l.paid, units: l.units, amount: l.amount, reasonVi: l.reasonVi, reasonEn: l.reasonEn,
    disputed: l.reasonCode === 'DISPUTED', autoDone: l.reasonCode === 'AUTO_DONE', decidedBy: l.decidedBy || '', decidedKey: l.decidedKey, decidedAt: l.decidedAt ? fmtDateTime_(l.decidedAt) : '', adminNote: l.adminNote, former: l.former };
}

/** Bảng lương tháng 'yyyy-mm' (trống: tháng này). Số lấy từ rep (computeMonthReport_), đúng như tab REPORT_MONTH. */
function adminReport_(monthKey) {
  var now = getNow_(), m = String(monthKey || '').match(/^(\d{4})-(\d{2})$/);
  var year = m ? Number(m[1]) : now.getFullYear(), month = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? Number(m[2]) : now.getMonth() + 1;
  var data = payrollFor_(year, month), rep = data.rep, detail = data.detail;
  var totals = { payable: 0, amount: 0, unusual: 0, waiting: 0, undecided: 0 }, link = rowLinker_(), keys = {}, payLine = function (l) { return adminPayLine_(l, link, keys); };
  table_('BOOKINGS').all().forEach(function (b) { keys[b._row] = seenKey_('BOOKINGS', b); });
  var tutors = Object.keys(rep.tutors).sort().map(function (id) {
    var t = rep.tutors[id], d = detail.tutors[id] || { substitute: 0, lost: 0 };
    var special = detail.lines.filter(function (l) { return l.tutorId === id && l.special; }).map(payLine);
    totals.payable += t.payable; totals.amount += t.amount; totals.unusual += special.length;
    return { id: id, name: t.name, rate: t.rate, payable: t.payable, amount: t.amount, completed: t.COMPLETED, studentAbsent: t.STUDENT_ABSENT, techPaid: t.TECH_PAID,
      techUnpaid: t.TECH_UNPAID, tutorAbsent: t.TUTOR_ABSENT, cancelledLate: t.CANCELLED_LATE, notCompleted: t.NOT_COMPLETED, waiting: t.WAITING,
      substitute: d.substitute, lost: d.lost, special: special };
  });
  detail.lines.forEach(function (l) { if (PAY_HOLD_CODES_.indexOf(l.reasonCode) !== -1) totals.waiting++; if (l.reasonCode === 'TECH_UNDECIDED') totals.undecided++; });
  var months = [];
  for (var i = 0; i < 12; i++) months.push(dateKey_(new Date(now.getFullYear(), now.getMonth() - i, 1)).substring(0, 7));
  var key = year + '-' + pad2_(month);
  if (months.indexOf(key) === -1) months.push(key);
  return { month: key, months: months, tutors: tutors, totals: totals, prior: detail.prior.map(payLine), archived: rep.archived,
    logFrom: detail.minLog ? fmtDate_(detail.minLog) : '', monthLink: rowLink_('REPORT_MONTH') };
}

function apiAdminReport(token, monthKey) {
  return apiWrap_('apiAdminReport', function () {
    requireRole_(token, 'ADMIN');
    return { ok: true, data: adminReport_(monthKey) };
  });
}
