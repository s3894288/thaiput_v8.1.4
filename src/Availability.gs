/**
 * Availability.gs · Lịch rảnh của tutor và quy trình xin huỷ (v8, plan mục 4.5, câu 21, 22, brief mục 9)
 */

/** Booking đang giữ slot (tutor, ngày, slot), hoặc null. */
function bookingAtSlot_(tutorId, date, slot) {
  return table_('BOOKINGS').find(function (b) {
    return b.tutor_id === tutorId && sameDate_(b.date, date) && b.slot === slot &&
      (b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.PENDING_REASSIGN);
  });
}
/** Đã tới giờ bắt đầu buổi: không giao cho tutor khác nữa (BL185). */
function lessonStarted_(b) { return !(getNow_() < slotStart_(b.date, b.slot)); }
/** Buổi của tutor ở slot này đã có kết quả được tính lương (PAYROLL_STATUSES, hoặc Vấn đề kỹ thuật), hoặc null. */
function resultAtSlot_(tutorId, date, slot) {
  var pay = cfgList_('PAYROLL_STATUSES').concat(BOOKING_STATUS.TECH_ISSUE);
  return table_('BOOKINGS').find(function (b) { return b.tutor_id === tutorId && sameDate_(b.date, date) && b.slot === slot && pay.indexOf(b.status) !== -1; });
}
function availRow_(tutorId, date, slot) {
  return table_('AVAILABILITY').find(function (a) { return a.tutor_id === tutorId && sameDate_(a.date, date) && a.slot === slot; });
}

/** Một lần gửi thay đổi giờ rảnh (tutor hay admin): phải là mảng, có giới hạn. */
function checkAvailChanges_(changes) {
  if (!Array.isArray(changes) || !changes.length) throw new Error('Không có thay đổi lịch rảnh.');
  if (changes.length > 7 * 32 * 2) throw new Error('Quá nhiều thay đổi trong một lần gửi.');
}

/**
 * Kiểm một thay đổi giờ rảnh, dùng chung cho tutor và admin: đúng dạng, giờ chưa bắt đầu, trong BOOKING_HORIZON_DAYS.
 * Trả { res, date, slot, row }; bị từ chối thì res.reason có mã và không có row.
 */
function availTarget_(tutorId, c, now) {
  var date = parseDateKey_(c && c.date), slot = String((c && c.slot) || ''), today = toMidnight_(now);
  var out = { date: date, slot: slot, res: { date: c && c.date, slot: slot, ok: false }, row: null };
  if (!date || !isValidSlot_(slot)) out.res.reason = REASONS.INVALID_INPUT;
  else if (slotStart_(date, slot) <= now || date < today) out.res.reason = REASONS.DEADLINE;
  else if (date > addDays_(today, cfg_('BOOKING_HORIZON_DAYS'))) out.res.reason = REASONS.TOO_FAR;
  else out.row = availRow_(tutorId, date, slot);
  return out;
}

/** Mở slot: dùng lại dòng cũ (xoá dấu yêu cầu huỷ) hoặc thêm dòng mới. Trả dòng. */
function openAvail_(tutorId, x, now) {
  var t = table_('AVAILABILITY');
  if (!x.row) return t.insert({ avail_id: nextId_('AVAILABILITY'), tutor_id: tutorId, date: x.date, slot: x.slot, status: AVAIL_STATUS.OPEN, created_at: now });
  t.update(x.row, { status: AVAIL_STATUS.OPEN, admin_decision: '', cancel_requested_at: '' });
  return x.row;
}

/**
 * Tutor bật hoặc tắt slot.
 * changes: [{ date: 'yyyy-MM-dd', slot: 'HH:mm', open: true | false }]
 * Trả từng dòng { date, slot, ok, state, reason } với state: OPEN, CANCELLED, CANCEL_PENDING, UNCHANGED.
 * Chunk 5S: từ hạn tuần (tutorWeekDeadline_) tutor không thêm giờ (TUTOR_WEEK_LOCKED, chỉ admin mở thêm); bỏ giờ thành yêu cầu
 * chờ duyệt; rút yêu cầu đang chờ (về OPEN) vẫn được.
 */
function setAvailabilityFor_(tutorId, changes, actor) {
  checkAvailChanges_(changes);
  return withLock_(function () {
    var tutor = userById_(tutorId);
    if (!tutor || tutor.role !== 'TUTOR' || tutor.status !== USER_STATUS.ACTIVE) throw new Error('Tài khoản tutor không hợp lệ: ' + tutorId);
    var now = getNow_(), t = table_('AVAILABILITY'), out = [], pendingMails = [];
    changes.forEach(function (c) {
      var x = availTarget_(tutorId, c, now), res = x.res, row = x.row;
      out.push(res);
      if (res.reason) return;
      if (row && row.status === AVAIL_STATUS.BLOCKED) { res.reason = REASONS.SLOT_BLOCKED; return; }
      var afterDeadline = !(now < tutorWeekDeadline_(x.date));
      if (c.open) {
        // Tutor bật lại slot đang chờ huỷ = rút yêu cầu: được cả sau hạn.
        if (row && row.status === AVAIL_STATUS.OPEN) { res.ok = true; res.state = 'UNCHANGED'; return; }
        if (afterDeadline && !(row && row.status === AVAIL_STATUS.CANCEL_PENDING)) { res.reason = REASONS.TUTOR_WEEK_LOCKED; return; }
        var withdrawn = !!row && row.status === AVAIL_STATUS.CANCEL_PENDING;
        row = openAvail_(tutorId, x, now);
        logActivity_(actor, 'AVAIL_OPEN', 'AVAILABILITY', row.avail_id, c.date + ' ' + x.slot);
        if (withdrawn) note_('TUTOR_CANCEL_DECIDED', actor, function () {
          var held = bookingAtSlot_(tutorId, x.date, x.slot);
          return { tutor_id: tutorId, booking_id: held ? held.booking_id : '', entity: 'AVAILABILITY', entity_id: row.avail_id, link: rowLink_('AVAILABILITY', row._row),
            message: personRef_(tutorId, tutor.name) + ' rút yêu cầu huỷ ' + fmtDayVi_(x.date) + ' ' + x.slot + ' (vẫn dạy)', message_en: personRef_(tutorId, tutor.name) + ' withdrew their request to cancel ' + fmtDayEn_(x.date) + ' ' + x.slot };
        });
        res.ok = true; res.state = AVAIL_STATUS.OPEN; return;
      }
      if (!row || row.status !== AVAIL_STATUS.OPEN) { res.ok = true; res.state = 'UNCHANGED'; return; }
      var booking = bookingAtSlot_(tutorId, x.date, x.slot);
      if (!booking && !afterDeadline) {
        t.update(row, { status: AVAIL_STATUS.CANCELLED });
        logActivity_(actor, 'AVAIL_CLOSE', 'AVAILABILITY', row.avail_id, c.date + ' ' + x.slot);
        res.ok = true; res.state = AVAIL_STATUS.CANCELLED; return;
      }
      // Sau hạn hoặc đã có học viên: chờ admin duyệt (brief mục 9 trường hợp B).
      t.update(row, { status: AVAIL_STATUS.CANCEL_PENDING, cancel_requested_at: now, admin_decision: ADMIN_DECISION.PENDING });
      logActivity_(actor, 'AVAIL_CANCEL_REQUEST', 'AVAILABILITY', row.avail_id, { date: c.date, slot: x.slot, booking: booking ? booking.booking_id : '' });
      pendingMails.push({ row: row, booking: booking });
      res.ok = true; res.state = AVAIL_STATUS.CANCEL_PENDING;
    });
    pendingMails.forEach(function (p) {
      var stu = p.booking ? userById_(p.booking.student_id) : null;
      notify_('TUTOR_CANCEL_REQUEST', { actor: actor, tutor_id: tutorId, student_id: p.booking ? p.booking.student_id : '', booking_id: p.booking ? p.booking.booking_id : '', entity: 'AVAILABILITY', entity_id: p.row.avail_id, link: rowLink_('AVAILABILITY', p.row._row),
        message: personRef_(tutorId, tutor.name) + ' xin huỷ ' + fmtDayVi_(p.row.date) + ' ' + p.row.slot + (stu ? ' (đã có học viên ' + personRef_(stu.user_id, stu.name) + ')' : ' (chưa có học viên)'),
        message_en: personRef_(tutorId, tutor.name) + ' wants to cancel ' + fmtDayEn_(p.row.date) + ' ' + p.row.slot + (stu ? ' (booked by ' + personRef_(stu.user_id, stu.name) + ')' : ' (no student yet)') },
        function () { return mailAdminTutorCancelRequest_(tutor, p.row, p.booking, stu); });
    });
    return out;
  });
}

/**
 * Admin mở hoặc đóng slot cho tutor trên trang quản trị (chunk 5S). Kể cả sau hạn tuần; chỉ slot chưa bắt đầu.
 * changes như setAvailabilityFor_. Mở: được cả slot BLOCKED khi không còn buổi nào giữ slot. Đóng: chỉ slot OPEN không có học viên.
 * Slot đang chờ duyệt huỷ thì không mở, không đóng ở đây (res.link trỏ tới dòng AVAILABILITY để duyệt).
 * Trả { ok, data: [{ date, slot, ok, state, reason, link }] }. Tutor nhận một email cho mỗi lần lưu có thay đổi thật.
 */
function setSlotsByAdmin_(tutorId, changes, actor) {
  checkAvailChanges_(changes);
  return withLock_(function () {
    var tutor = userById_(tutorId);
    if (!tutor || tutor.role !== 'TUTOR') return { ok: false, reason: REASONS.NOT_FOUND };
    if (tutor.status !== USER_STATUS.ACTIVE) return { ok: false, reason: REASONS.TUTOR_INACTIVE };
    var now = getNow_(), t = table_('AVAILABILITY'), out = [], opened = [], closed = [];
    changes.forEach(function (c) {
      var x = availTarget_(tutorId, c, now), res = x.res, row = x.row;
      out.push(res);
      if (res.reason) return;
      if (row && row.status === AVAIL_STATUS.CANCEL_PENDING) { res.reason = REASONS.SLOT_CANCEL_PENDING; res.link = rowLink_('AVAILABILITY', row._row); return; }
      var isOpen = !!row && row.status === AVAIL_STATUS.OPEN;
      if (!!c.open === isOpen) { res.ok = true; res.state = 'UNCHANGED'; return; }
      // Mở lại slot BLOCKED, hay đóng slot OPEN, đều chỉ khi không còn buổi nào giữ slot.
      if (bookingAtSlot_(tutorId, x.date, x.slot)) { res.reason = REASONS.SLOT_HAS_STUDENT; return; }
      var from = row ? row.status : '';
      if (c.open) row = openAvail_(tutorId, x, now);
      else t.update(row, { status: AVAIL_STATUS.CANCELLED });
      (c.open ? opened : closed).push({ date: x.date, slot: x.slot });
      logActivity_(actor, c.open ? 'AVAIL_ADMIN_OPEN' : 'AVAIL_ADMIN_CLOSE', 'AVAILABILITY', row.avail_id, { tutor: tutorId, date: c.date, slot: x.slot, from: from });
      res.ok = true; res.state = row.status;
    });
    if (opened.length || closed.length) {
      note_('SLOTS_ADMIN', actor, function () {
        var list = function (a, day) { return a.map(function (x) { return day(x.date) + ' ' + x.slot; }).join(', '); };
        var who = actorName_(actor);
        return { tutor_id: tutorId, entity: 'USER', entity_id: tutorId, link: rowLink_('AVAILABILITY'),
          message: who + ' đổi giờ của ' + personRef_(tutorId, tutor.name) + ': mở ' + opened.length + (opened.length ? ' (' + list(opened, fmtDayVi_) + ')' : '') + ', đóng ' + closed.length + (closed.length ? ' (' + list(closed, fmtDayVi_) + ')' : ''),
          message_en: who + ' updated the availability of ' + personRef_(tutorId, tutor.name) + ': opened ' + opened.length + ', closed ' + closed.length };
      });
      afterLock_(function () { mailTutorSlotsChanged_(tutor, opened, closed); });
    }
    return { ok: true, data: out };
  });
}

/**
 * Admin quyết định yêu cầu huỷ của tutor (dropdown ở tab AVAILABILITY, nối ở chunk 3).
 * decision: ADMIN_DECISION.APPROVE hoặc REJECT. Trả { ok, outcome } với outcome: REASSIGNED, CANCELLED_TUTOR, SLOT_CANCELLED, REJECTED.
 */
function decideTutorCancel_(availId, decision, actor) {
  return withLock_(function () { return decideTutorCancelInLock_(availId, decision, actor); });
}

/**
 * Admin quyết định yêu cầu huỷ slot của tutor (chunk 5B: 4 lựa chọn, cột outcome ghi kết quả).
 *   'Duyệt, tự chọn tutor thay' (hoặc 'Duyệt' cũ): khoá slot, hệ thống chọn tutor thay; không ai trống thì huỷ buổi.
 *   'Duyệt, chỉ định tutor thay': lấy mã tutor ở cột admin_note; tutor đó không trống thì giữ nguyên "Chờ duyệt" và báo lý do.
 *   'Duyệt, huỷ buổi': khoá slot, huỷ buổi (học viên không bị trừ buổi), báo học viên.
 *   'Từ chối': slot mở lại, tutor vẫn dạy.
 * Slot chưa có học viên thì mọi kiểu "Duyệt" đều là huỷ slot.
 */
function decideTutorCancelInLock_(availId, decision, actor) {
  var t = table_('AVAILABILITY'), row = t.byId(availId);
  if (!row) return { ok: false, reason: REASONS.NOT_FOUND };
  if (row.status !== AVAIL_STATUS.CANCEL_PENDING) return { ok: false, reason: REASONS.INVALID_INPUT };
  var D = TUTOR_CANCEL_DECISION;
  if (decision === ADMIN_DECISION.APPROVE) decision = D.AUTO;
  if ([D.AUTO, D.ASSIGN, D.CANCEL, D.REJECT].indexOf(decision) === -1) return { ok: false, reason: REASONS.INVALID_INPUT };
  var now = getNow_(), tutor = userById_(row.tutor_id), booking = bookingAtSlot_(row.tutor_id, row.date, row.slot);
  var done = function (status, outcome) {
    t.update(row, { status: status, admin_decision: decision, decided_at: now, decided_by: actor, outcome: outcome + ' · ' + fmtDateTime_(now) });
  };
  // SYSTEM tự từ chối đã có TUTOR_CANCEL_AUTO_REJECTED (hourlyJob).
  var told = function (vi, en) {
    if (actor === 'SYSTEM') return;
    note_('TUTOR_CANCEL_DECIDED', actor, function () {
      var who = actorName_(actor), what = personRef_(row.tutor_id) + ' ', bk = booking ? ' · buổi ' + booking.booking_id : '';
      return { tutor_id: row.tutor_id, student_id: booking ? booking.student_id : '', booking_id: booking ? booking.booking_id : '', entity: 'AVAILABILITY', entity_id: availId, link: rowLink_('AVAILABILITY', row._row),
        message: who + ' quyết định yêu cầu huỷ của ' + what + '(' + fmtDayVi_(row.date) + ' ' + row.slot + bk + '): ' + vi,
        message_en: who + ' answered the cancellation request from ' + what + '(' + fmtDayEn_(row.date) + ' ' + row.slot + (booking ? ' · lesson ' + booking.booking_id : '') + '): ' + en };
    });
  };

  // Chunk 5S: buổi ở slot này đã có kết quả được trả lương thì không duyệt huỷ được (duyệt sẽ coi là slot trống và tutor vẫn được lương).
  var paid = decision === D.REJECT ? null : resultAtSlot_(row.tutor_id, row.date, row.slot);
  if (paid) {
    t.update(row, { admin_decision: D.PENDING, outcome: 'Chưa duyệt được: buổi ' + paid.booking_id + ' đã có kết quả ' + (BOOKING_STATUS_VI[paid.status] || paid.status) + '. Chọn Từ chối, hoặc chọn "Vắng tutor / Lỗi kỹ thuật tutor" ở BOOKINGS rồi duyệt lại · ' + fmtDateTime_(now) });
    return { ok: false, reason: REASONS.INVALID_INPUT };
  }
  if (decision === D.REJECT) {
    done(AVAIL_STATUS.OPEN, 'Từ chối, tutor vẫn dạy');
    logActivity_(actor, 'AVAIL_CANCEL_REJECTED', 'AVAILABILITY', availId, '');
    told('Từ chối, tutor vẫn dạy', 'declined, the tutor still teaches');
    afterLock_(function () { mailTutorDecision_(tutor, row, false, booking); });
    return { ok: true, outcome: 'REJECTED' };
  }
  if (!booking) {
    done(AVAIL_STATUS.CANCELLED, 'Đã huỷ slot (chưa có học viên)');
    logActivity_(actor, 'AVAIL_CANCEL_APPROVED', 'AVAILABILITY', availId, '');
    told('Duyệt, huỷ giờ (chưa có học viên)', 'approved, slot removed (no student)');
    afterLock_(function () { mailTutorDecision_(tutor, row, true); });
    return { ok: true, outcome: 'SLOT_CANCELLED' };
  }
  // BL185: sau giờ bắt đầu thì không giao buổi cho tutor khác; chỉ còn Từ chối hoặc huỷ buổi.
  if (decision !== D.CANCEL && lessonStarted_(booking)) {
    t.update(row, { admin_decision: D.PENDING, outcome: 'Chưa duyệt được: buổi ' + booking.booking_id + ' đã bắt đầu, không giao tutor khác. Chọn Từ chối, hoặc "' + D.CANCEL + '" · ' + fmtDateTime_(now) });
    return { ok: false, reason: REASONS.SLOT_STARTED };
  }
  if (decision === D.ASSIGN) {
    var want = noteTutorCode_(row.admin_note);   // 8.1.11: bỏ qua mã nằm trong phần "Ghi chú:" đã lưu
    if (!want) { t.update(row, { admin_decision: D.PENDING, outcome: 'Chưa chỉ định: ghi mã tutor (ví dụ T002) ở cột admin_note rồi chọn lại' }); return { ok: false, reason: REASONS.INVALID_INPUT }; }
    var r = reassignBookingInLock_(booking, [row.tutor_id], actor, 'TUTOR', want);
    if (!r.ok) { t.update(row, { admin_decision: D.PENDING, outcome: 'Không chỉ định được ' + want + ': tutor này không mở hoặc đã bận giờ đó · ' + fmtDateTime_(now) }); return r; }
    done(AVAIL_STATUS.BLOCKED, 'Đã đổi sang ' + want + ' (admin chỉ định)');
    logActivity_(actor, 'AVAIL_CANCEL_APPROVED', 'AVAILABILITY', availId, 'BLOCKED, giao ' + want);
    told('Duyệt, giao ' + want, 'approved, covered by ' + want);
    return r;
  }
  // Slot đang có học viên mà duyệt huỷ: tutor bận giờ đó, khoá hẳn (BLOCKED), không ai đặt hay tự mở lại được.
  if (decision === D.CANCEL) {
    done(AVAIL_STATUS.BLOCKED, 'Đã huỷ buổi ' + booking.booking_id + ', học viên không bị trừ buổi');
    logActivity_(actor, 'AVAIL_CANCEL_APPROVED', 'AVAILABILITY', availId, JSON.stringify({ status: 'BLOCKED', booking: 'CANCELLED' }));
    cancelBookingInternal_(booking, BOOKING_STATUS.CANCELLED_TUTOR, actor, 'Tutor huỷ, admin chọn không dạy thay', 'TUTOR');
    told('Duyệt, huỷ buổi', 'approved, lesson cancelled');
    afterLock_(function () { mailTutorDecision_(tutor, row, true, booking); });
    return { ok: true, outcome: 'CANCELLED_TUTOR' };
  }
  done(AVAIL_STATUS.BLOCKED, 'Đang tìm tutor thay');
  logActivity_(actor, 'AVAIL_CANCEL_APPROVED', 'AVAILABILITY', availId, 'BLOCKED');
  var out = reassignBookingInLock_(booking, [row.tutor_id], actor, 'TUTOR', null);
  told(out.outcome === 'REASSIGNED' ? 'Duyệt, giao ' + out.tutorId : 'Duyệt, không ai trống: huỷ buổi', out.outcome === 'REASSIGNED' ? 'approved, covered by ' + out.tutorId : 'approved, but no one was free, so the lesson was cancelled');
  t.update(row, { outcome: (out.outcome === 'REASSIGNED' ? 'Đã đổi sang ' + out.tutorId + ' (tự chọn)' : 'Không có tutor trống: đã huỷ buổi, học viên không bị trừ buổi') + ' · ' + fmtDateTime_(now) });
  return out;
}

/**
 * Gán lại tutor cho một booking (dùng khi duyệt huỷ của tutor, và khi admin đổi tutor ở chunk 3).
 * forcedTutorId: admin chỉ định tutor cụ thể (bỏ qua luật chọn ngẫu nhiên nhưng vẫn kiểm tra tutor đó rảnh).
 * Không có ai thay: huỷ booking với trạng thái CANCELLED_TUTOR, hoàn buổi nếu là Trial hoặc gói cũ (câu 19).
 */
function reassignBookingInLock_(booking, excludeIds, actor, cause, forcedTutorId) {
  var tb = table_('BOOKINGS'), oldTutor = userById_(booking.tutor_id), student = userById_(booking.student_id), prevStatus = booking.status;
  tb.update(booking, { status: BOOKING_STATUS.PENDING_REASSIGN });
  var cands = buildTutorCandidates_(booking.date, booking.slot, activeTutors_(), table_('AVAILABILITY').all(),
    tb.all().filter(function (b) { return b.booking_id !== booking.booking_id; }), excludeIds);
  var newId = forcedTutorId ? (cands.some(function (c) { return c.tutor_id === forcedTutorId; }) ? forcedTutorId : null) : pickTutor_(cands);
  if (!newId) {
    // 5N (soát): trả về đúng trạng thái trước đó. Buổi đang kẹt Chờ đổi tutor không được thành CONFIRMED với tutor cũ (người đã không dạy).
    if (forcedTutorId) { tb.update(booking, { status: prevStatus }); return { ok: false, reason: REASONS.NO_TUTOR }; }
    // 5L (soát): khoá tutor: lý do riêng, không gửi thư huỷ cho tutor bị khoá.
    if (cause === 'LOCK') cancelBookingInternal_(booking, BOOKING_STATUS.CANCELLED_TUTOR, actor, 'Tutor nghỉ, không có tutor thay', 'TUTOR_LOCK');
    else cancelBookingInternal_(booking, BOOKING_STATUS.CANCELLED_TUTOR, actor, 'Tutor huỷ, không có tutor thay', 'TUTOR');
    if (cause === 'TUTOR') afterLock_(function () { mailTutorDecision_(oldTutor, { date: booking.date, slot: booking.slot }, true, booking); });
    return { ok: true, outcome: 'CANCELLED_TUTOR' };
  }
  var newTutor = userById_(newId);
  // Chunk 5F (soát R1 T1): trong khoá chỉ ghi tutor mới. Vá sự kiện Calendar (khách mời, tiêu đề) và gửi email sau khi nhả khoá;
  // vá lỗi thì hàng đợi vá lại (cal_state RESYNC). Phòng Meet AUTO giữ nguyên link; TUTOR_ROOM dùng phòng của tutor mới.
  var link = cfg_('MEET_MODE') === 'TUTOR_ROOM' ? (newTutor.meet_room || '') : booking.meet_link;
  tb.update(booking, { tutor_id: newId, status: BOOKING_STATUS.CONFIRMED, meet_link: link });
  calendarOnReassign_(booking);
  logActivity_(actor, 'REASSIGNED', 'BOOKING', booking.booking_id, { from: oldTutor.user_id, to: newId });
  afterLock_(function () { mailReassigned_(booking, student, oldTutor, newTutor, { skipOld: cause === 'LOCK' }); });   // 5L: khoá tutor thì không thư cho tutor bị khoá
  notify_('REASSIGNED', { actor: actor, student_id: booking.student_id, tutor_id: newId, entity: 'BOOKING', entity_id: booking.booking_id, link: rowLink_('BOOKINGS', booking._row),
    message: 'Buổi ' + fmtDayVi_(booking.date) + ' ' + booking.slot + ' của ' + personRef_(booking.student_id, student.name) + ': ' + personRef_(oldTutor.user_id, oldTutor.name) + ' sang ' + personRef_(newId, newTutor.name),
    message_en: 'Lesson ' + fmtDayEn_(booking.date) + ' ' + booking.slot + ' of ' + personRef_(booking.student_id, student.name) + ': ' + personRef_(oldTutor.user_id, oldTutor.name) + ' to ' + personRef_(newId, newTutor.name) });
  return { ok: true, outcome: 'REASSIGNED', tutorId: newId };
}

/** Lịch rảnh của một tutor trong khoảng ngày (cổng tutor và trang quản trị). */
function availabilityFor_(tutorId, fromKey, days, opts) {
  var start = parseDateKey_(fromKey), end = addDays_(start, (days || 14) - 1), out = [];
  table_('AVAILABILITY').filter(function (a) { return a.tutor_id === tutorId && a.date >= start && a.date <= end && a.status !== AVAIL_STATUS.CANCELLED; })
    .forEach(function (a) {
      var b = bookingAtSlot_(tutorId, a.date, a.slot), item = { date: dateKey_(a.date), slot: a.slot, status: a.status, booked: !!b };
      if (opts && opts.links && a.status === AVAIL_STATUS.CANCEL_PENDING) item.link = rowLink_('AVAILABILITY', a._row);
      out.push(item);
    });
  return out;
}
