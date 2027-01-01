/**
 * IdGuard.gs · Mã dòng (booking_id, user_id, sp_id, reg_id, payment_id, avail_id, notif_id) không sửa tay được (8.2.2, E1 đến E4).
 *
 * Sự cố STAGING 24/12: ô booking_id của một buổi bị dán đè bằng mã dòng trên, hai buổi trùng mã, byId luôn trả dòng đầu nên tutor
 * của buổi thứ hai không ghi được kết quả; mã bị mất sau đó được cấp lại cho buổi khác.
 * Ba lớp: (1) cột id_backup giữ bản sao mã (ghi cùng lúc với mã, đi theo dòng khi admin sắp xếp tab), onEdit trả lại mã ngay;
 * (2) mốc ID_FLOOR_ tăng mỗi lần thêm dòng nên mã đã cấp không cấp lại; (3) repairIds_ tách mã trùng khi trigger không chạy:
 * menu 1, hourlyJob và ngay khi byId gặp mã trùng.
 */

var ID_TABS_ = ['BOOKINGS', 'USERS', 'STUDENT_PACKAGES', 'REGISTRATIONS', 'PAYMENTS', 'AVAILABILITY', 'NOTIFICATIONS'];
var ID_BACKUP_ = 'id_backup';
var ID_REPAIRING_ = false;
var ID_PROTECT_DESC_ = 'thaiput: mã dòng, không sửa tay';
var ID_COPY_REASON_ = 'Dòng chép trùng';        // cancel_reason của bản chép (E14); đổi chữ thì reviveCopy_ không còn nhận ra dòng cũ
var ID_COPY_FROM_ = 'Dòng chép trùng từ ';      // đầu admin_note của bản chép, kèm mã dòng gốc

/** Loại khoá để cấp mã mới cho một dòng (USERS chia theo vai). */
function idKind_(tab, row) { return tab === 'USERS' ? 'USERS_' + (ID_FORMAT['USERS_' + row.role] ? row.role : 'STUDENT') : tab; }
function idNumber_(id) { return Number(String(id || '').replace(/^\D+/, '')) || 0; }

/**
 * Ghi mốc "mã lớn nhất đã cấp" cho các mã vừa thêm (E2): xoá hay sửa dòng mang mã đó cũng không cấp lại số.
 * into (không bắt buộc): gom mốc vào đây để ghi một lần cho nhiều tab (writeIdFloors_).
 */
function raiseIdFloor_(tab, ids, into) {
  var top = {};
  ids.forEach(function (id) {
    Object.keys(ID_FORMAT).forEach(function (kind) {
      if ((kind.indexOf('USERS') === 0 ? 'USERS' : kind) !== tab || !new RegExp('^' + ID_FORMAT[kind][0] + '\\d+$').test(String(id))) return;
      var key = tab === 'USERS' ? kind : tab;
      top[key] = Math.max(top[key] || 0, idNumber_(id));
    });
  });
  var out = into || {};
  Object.keys(top).forEach(function (key) {
    if (top[key] <= idFloor_(key)) return;
    out['ID_FLOOR_' + key] = String(top[key]);
    ID_FLOOR_MEMO_[key] = top[key];
  });
  if (!into) writeIdFloors_(out);
}
function writeIdFloors_(floors) {
  var keys = Object.keys(floors);
  if (keys.length === 1) props_().setProperty(keys[0], floors[keys[0]]);
  else if (keys.length) props_().setProperties(floors);
}

/**
 * Mã gốc của một dòng, chỉ khi chứng minh được: { id, proof } hoặc null.
 * BOOKINGS: event_id là mã băm từ (booking_id, created_at) nên chỉ đúng một mã khớp; không có sự kiện thì tra dòng nhật ký BOOKED
 * (cùng học viên, ngày, giờ, lúc tạo). Mọi tab: cột id_backup.
 */
function idOrigin_(tab, row) {
  var key = SCHEMA[tab].id, backup = String(row[ID_BACKUP_] || '');
  if (tab === 'BOOKINGS') {
    var byEvent = bookingIdByEvent_(row);
    if (byEvent) return { id: byEvent, proof: 'EVENT' };
    if (backup) return { id: backup, proof: 'BACKUP' };
    var byLog = bookingIdByLog_(row);
    return byLog ? { id: byLog, proof: 'LOG' } : null;
  }
  return backup && backup !== String(row[key]) ? { id: backup, proof: 'BACKUP' } : null;
}
/** Mã khớp event_id của buổi ('' nếu không khớp mã nào). Thử mã đang ghi, bản sao, rồi từ số lớn nhất đã cấp trở xuống. */
function bookingIdByEvent_(b) {
  if (!b.event_id || !b.created_at) return '';
  var hit = function (id) { return !!id && lessonEventId_({ booking_id: id, created_at: b.created_at }) === b.event_id; };
  if (hit(String(b.booking_id))) return String(b.booking_id);
  if (hit(String(b[ID_BACKUP_] || ''))) return String(b[ID_BACKUP_]);
  for (var n = idNumber_(nextId_('BOOKINGS')) + 50; n > 0; n--) {
    var id = ID_FORMAT.BOOKINGS[0] + ('000000' + n).slice(-Math.max(ID_FORMAT.BOOKINGS[1], String(n).length));
    if (hit(id)) return id;
  }
  return '';
}
function bookingIdByLog_(b) {
  var hit = table_('ACTIVITY_LOG').find(function (l) { return bookedLine_(l, b); });
  return hit ? String(hit.entity_id) : '';
}
/** Dòng nhật ký BOOKED đúng của buổi này (cùng học viên, ngày, giờ, lúc tạo). */
function bookedLine_(l, b) {
  if (l.action !== 'BOOKED' || !(l.time instanceof Date) || !(b.date instanceof Date) || !(b.created_at instanceof Date) || Math.abs(l.time - b.created_at) > 600000) return false;
  var d = payJson_(l.detail);
  return d.student === b.student_id && d.date === dateKey_(b.date) && d.slot === b.slot;
}
function bookingLogged_(b, id) { return !!table_('ACTIVITY_LOG').find(function (l) { return String(l.entity_id) === id && bookedLine_(l, b); }); }

// ── Dòng BOOKINGS bị chép (E14) ──
function sameLesson_(a, b) {
  return String(a.student_id) === String(b.student_id) && String(a.tutor_id) === String(b.tutor_id) && a.date instanceof Date && b.date instanceof Date &&
    dateKey_(a.date) === dateKey_(b.date) && String(a.slot) === String(b.slot);
}
/** Bản chép dòng đã bị huỷ (BL221): không phải buổi của ai, học viên và tutor không thấy; admin vẫn thấy. reviveCopy_ xong thì hết. */
function isIdCopy_(b) { return b.status === BOOKING_STATUS.CANCELLED_ADMIN && b.cancel_reason === ID_COPY_REASON_; }
/** Chép nguyên: cùng buổi và cùng lúc tạo. Đặt lại đúng giờ đó sau khi huỷ là buổi khác (lúc tạo khác). */
function exactCopy_(a, b) { return sameLesson_(a, b) && (!(a.created_at instanceof Date) || !(b.created_at instanceof Date) || Math.abs(a.created_at - b.created_at) < 1000); }
function sameEvent_(a, b) { return String(a.event_id || '') !== '' && String(a.event_id) === String(b.event_id); }
/** Mã của CHÍNH dòng này theo dấu vết riêng (bản sao mã, sự kiện, nhật ký đặt buổi), khác mã đang trùng; '' nếu không có. */
function ownCode_(tab, r, dup) {
  var backup = String(r[ID_BACKUP_] || '');
  if (backup && backup !== dup) return backup;
  if (tab !== 'BOOKINGS') return '';
  var ev = bookingIdByEvent_(r);
  if (ev && ev !== dup) return ev;
  var log = bookingIdByLog_(r);
  return log && log !== dup ? log : '';
}
/**
 * Dòng r là bản chép của dòng gốc k chỉ khi có dấu vết của việc chép: không có mã riêng, và mang chung sự kiện lịch, hoặc cùng
 * lúc tạo khi một trong hai dòng chưa có sự kiện. request_id không nói gì: một lượt đặt nhiều ngày ghi chung một request_id.
 */
function copiedRow_(r, k, own) {
  if (own) return false;
  if (r.event_id && k.event_id) return sameEvent_(r, k);
  return !(r.created_at instanceof Date) || !(k.created_at instanceof Date) || Math.abs(r.created_at - k.created_at) < 1000;
}
/** Trong các dòng chép nhau, dòng gốc: khớp nhật ký đặt buổi, còn hiệu lực, có kết quả, bản sao mã đúng. */
function originalScore_(r, id) {
  return (bookingLogged_(r, id) ? 8 : 0) + (isCancelledStatus_(r.status) ? 0 : 4) + (r.result_at ? 2 : 0) + (String(r[ID_BACKUP_] || '') === id ? 1 : 0);
}
/**
 * Bản chép nguyên thành Huỷ bởi admin: không tính buổi, lượt, lương, ngày bù (comp_days 0 = đã xét), không thư. Bỏ sự kiện lịch chép
 * theo TRƯỚC khi ai đó huỷ dòng này, nên sự kiện của dòng gốc không bao giờ bị gỡ.
 */
function cancelCopy_(t, row, keeperId) {
  t.update(row, { status: BOOKING_STATUS.CANCELLED_ADMIN, cancelled_at: getNow_(), cancel_reason: ID_COPY_REASON_, admin_note: noteCompose_(ID_COPY_FROM_ + keeperId, noteHuman_(row.admin_note)),
    event_id: '', meet_link: '', request_id: '', cal_state: CAL_STATE.SKIPPED, cal_next_at: '', admin_action: '', comp_days: 0, comp_gap: 0,
    result_at: '', result_by: '', auto_reason: '', dispute: '', student_report: '', tutor_claim: '', tech_fault: '', tech_decided_at: '', payroll_override: false, result_notice_at: '' });
}
/** Hàm thuần: ô cần đặt để một dòng chép đã đổi thành buổi riêng (hàng đợi Calendar tạo sự kiện mới nếu buổi chưa qua). */
function ownLessonPatch_(row, now) {
  var due = row.status === BOOKING_STATUS.CONFIRMED && row.date instanceof Date && slotEnd_(row.date, row.slot) > now;
  return { event_id: '', meet_link: '', request_id: '', cal_state: due ? CAL_STATE.PENDING : '', cal_attempts: 0, cal_next_at: '', reminder_sent_at: '', day_reminder_at: '' };
}

/**
 * E14, đường sửa tay: bản chép (đã bị huỷ ngay lúc dán) được admin đổi học viên, tutor, ngày hoặc giờ thì là buổi khác: trở lại
 * Đã xác nhận và có sự kiện lịch riêng. Đổi học viên thì bỏ sp_id (gói của người cũ). Trả câu báo hoặc ''.
 */
function reviveCopy_(e, sh, actor) {
  var r = e.range, col = r.getColumn(), nc = r.getNumColumns(), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  if (!['student_id', 'tutor_id', 'date', 'slot'].some(function (c) { var i = head.indexOf(c) + 1; return i >= col && i < col + nc; })) return '';
  var from = Math.max(r.getRow(), 2), to = r.getRow() + r.getNumRows() - 1, done = [];
  withLock_(function () {
    clearDbCache_();
    var t = table_('BOOKINGS');
    t.filter(function (x) { return x._row >= from && x._row <= to && isIdCopy_(x); }).forEach(function (row) {
      if (t.find(function (o) { return o._row !== row._row && sameLesson_(o, row); })) return;
      var src = t.find(function (o) { return String(row.admin_note).indexOf(ID_COPY_FROM_ + o.booking_id) === 0; });
      var other = !!src && src.student_id !== row.student_id;
      var patch = ownLessonPatch_(Object.assign({}, row, { status: BOOKING_STATUS.CONFIRMED }), getNow_());
      Object.assign(patch, { status: BOOKING_STATUS.CONFIRMED, cancelled_at: '', cancel_reason: '', comp_days: '', comp_gap: '', admin_note: noteHuman_(row.admin_note) });
      if (other) patch.sp_id = '';
      t.update(row, patch);
      logActivity_(actor, 'ID_COPY_REVIVED', 'BOOKING', row.booking_id, { row: row._row });
      noteBookingAct_('ADMIN_RESULT', row, actor, 'đổi dòng chép thành buổi riêng (Đã xác nhận)', 'turned a pasted copy into its own lesson (confirmed)');
      recomputeStudentPackages_(row.student_id, actor);
      calendarHint_(getNow_().getTime());
      done.push(row.booking_id + (other ? ' (điền lại cột sp_id của học viên mới)' : ''));
    });
  });
  return done.length ? 'Dòng chép đã đổi là buổi khác, trở lại Đã xác nhận: ' + done.join(', ') : '';
}

/** Ghi bản sao mã cho mọi dòng chưa có (dòng cũ, dòng admin tự thêm) hoặc bản sao đang trỏ mã của dòng khác. Một lần ghi mỗi tab. */
function fillIdBackup_(t) {
  if (!(ID_BACKUP_ in t.colIndex)) return 0;
  var key = t.schema.id, rows = t.rows.filter(function (r) { return String(r[key]) && String(r[ID_BACKUP_]) !== String(r[key]); });
  if (!rows.length) return 0;
  flushDb_();
  var last = t.sheet.getLastRow(), rng = t.sheet.getRange(2, t.colIndex[ID_BACKUP_] + 1, last - 1, 1), vals = rng.getValues();
  rows.forEach(function (r) { if (vals[r._row - 2]) { vals[r._row - 2][0] = String(r[key]); r[ID_BACKUP_] = String(r[key]); } });
  rng.setNumberFormat('@');
  rng.setValues(vals);
  return rows.length;
}

/**
 * Tách mã trùng và trả lại mã bị sửa (E3). Tự lấy khoá. Dòng chứng minh được là chủ mã giữ mã; dòng kia nhận lại mã gốc nếu còn
 * trống, không thì mã mới; dấu vết trỏ đúng dòng đó (nhật ký, thông báo, buổi mốc của gói) đổi theo. Trả số dòng đã đổi mã.
 */
function repairIds_(tabs) {
  return withLock_(function () {
    if (ID_REPAIRING_) return 0;
    ID_REPAIRING_ = true;
    try {
      var n = 0, floors = {}, students = {};
      (tabs || ID_TABS_).forEach(function (tab) { n += repairTabIds_(tab, floors, students); });
      writeIdFloors_(floors);
      Object.keys(students).forEach(function (sid) { recomputeStudentPackages_(sid, 'SYSTEM'); });   // bản chép vừa huỷ không còn tính lượt
      return n;
    } finally { ID_REPAIRING_ = false; }
  });
}
function repairTabIds_(tab, floors, students) {
  if (!dbSpreadsheet_().getSheetByName(tab)) return 0;
  var t = table_(tab), key = t.schema.id, held = {}, changed = 0;
  var id = function (r) { return String(r[key] || ''); };
  var hold = function (r) { if (id(r)) (held[id(r)] = held[id(r)] || []).push(r); };
  t.rows.forEach(hold);
  var move = function (row, to) {
    var from = id(row);
    t.update(row, (function (p) { p[key] = to; return p; })({}));
    if (held[from]) held[from] = held[from].filter(function (r) { return r !== row; });
    hold(row);
    changed++;
    return from;
  };
  // 1. Mã trùng. Giữ chỗ mã gốc của mọi dòng trước, để mã mới cấp cho dòng này không lấy mất mã sẽ trả cho dòng kia.
  Object.keys(held).forEach(function (d) {
    if (held[d].length > 1) raiseIdFloor_(tab, held[d].map(function (r) { return ownCode_(tab, r, d); }), floors);
  });
  Object.keys(held).filter(function (d) { return held[d].length > 1; }).forEach(function (dup) {
    var rows = held[dup].slice().sort(function (a, b) { return (Number(a.created_at || a.time) || 0) - (Number(b.created_at || b.time) || 0) || a._row - b._row; });
    var origin = rows.map(function (r) { return idOrigin_(tab, r) || (String(r[ID_BACKUP_] || '') ? { id: String(r[ID_BACKUP_]), proof: 'BACKUP' } : null); });
    var own = rows.map(function (r) { return ownCode_(tab, r, dup); });
    var pick = function (fn) { for (var i = 0; i < rows.length; i++) if (fn(origin[i], i)) return i; return -1; };
    var k = pick(function (o, i) { return !own[i] && o && o.id === dup && o.proof === 'EVENT'; });
    if (k < 0) k = pick(function (o, i) { return !own[i] && o && o.id === dup; });
    if (k < 0) k = pick(function (o, i) { return !own[i]; });
    if (k < 0) k = 0;
    if (tab === 'USERS') {
      k = userKeeper_(rows, own, dup, k);
      if (k < 0) { reportUnclearUser_(dup, rows); return; }
    }
    var bk = tab === 'BOOKINGS';
    if (bk) rows.forEach(function (r, i) { if (copiedRow_(r, rows[k], own[i]) && originalScore_(r, dup) > originalScore_(rows[k], dup)) k = i; });
    var moved = [];
    rows.forEach(function (r, i) {
      if (i === k) return;
      var isCopy = bk && copiedRow_(r, rows[k], own[i]), copy = isCopy && sameLesson_(r, rows[k]), edited = isCopy && !copy;
      var o = !copy ? own[i] || (origin[i] && origin[i].id !== dup ? origin[i].id : '') : '';
      var to = o && !(held[o] && held[o].length) ? o : nextId_(idKind_(tab, r));
      // Buổi thật bị dán đè cả ô sự kiện của dòng gốc: sự kiện đó không phải của nó.
      var foreign = bk && !isCopy && sameEvent_(r, rows[k]), hadEvent = !!r.event_id && (edited || foreign);
      move(r, to);
      raiseIdFloor_(tab, [to], floors);
      if (copy) { cancelCopy_(t, r, dup); students[r.student_id] = true; }
      else if (edited || foreign) {
        var patch = ownLessonPatch_(r, getNow_());
        if (edited && r.student_id !== rows[k].student_id) patch.sp_id = '';
        t.update(r, patch);
        students[r.student_id] = true;
        calendarHint_(getNow_().getTime());
      }
      if (bk && !isCopy) followBookingId_(r, o, to, o ? (held[o] || [])[0] : null);
      moved.push({ row: r, to: to, original: o, copy: copy, changed: hadEvent, otherStudent: edited && r.student_id !== rows[k].student_id });
    });
    if (tab === 'USERS') dropSessions_(dup);   // phiên mang mã cũ có thể là của người vừa đổi mã
    reportDuplicateId_(tab, dup, rows[k], moved, !!origin[k]);
  });
  // 2. Mã bị sửa lúc trigger không chạy (chưa trùng ai): trả lại theo bản sao.
  if (ID_BACKUP_ in t.colIndex) t.rows.forEach(function (r) {
    var b = String(r[ID_BACKUP_] || '');
    if (!b || b === id(r) || (held[b] && held[b].length)) return;
    var from = move(r, b);
    logActivity_('SYSTEM', 'ID_RESTORED', tab, b, { from: from, row: r._row });
  });
  fillIdBackup_(t);
  raiseIdFloor_(tab, t.rows.map(id), floors);
  return changed;
}

/**
 * Buổi phải nhận mã mới vì mã gốc (orig) nay thuộc buổi khác (holder): nhật ký, thông báo, buổi mốc của gói và khoá nhớ việc ghi
 * trong khoảng buổi này còn giữ mã gốc (trước lúc holder được tạo) chuyển sang mã mới. Không chứng minh được thì để nguyên.
 */
function followBookingId_(row, orig, to, holder) {
  if (!orig || orig === to || !(row.created_at instanceof Date)) return;
  var until = holder && holder.created_at instanceof Date ? holder.created_at.getTime() : getNow_().getTime() + 1;
  var mine = function (time) { return time instanceof Date && time.getTime() >= row.created_at.getTime() - 1000 && time.getTime() < until; };
  var re = new RegExp('\\b' + orig + '\\b', 'g');
  var rewrite = function (tab, cols) {
    var t = table_(tab);
    t.filter(function (x) { return mine(x.time) && cols.some(function (c) { return String(x[c]).indexOf(orig) !== -1; }); }).forEach(function (x) {
      var patch = {};
      cols.forEach(function (c) { var v = String(x[c]).replace(re, to); if (v !== String(x[c])) patch[c] = v; });
      t.update(x, patch);
    });
  };
  rewrite('ACTIVITY_LOG', ['entity_id', 'detail']);
  rewrite('NOTIFICATIONS', ['entity_id', 'message', 'message_en']);
  var sps = table_('STUDENT_PACKAGES'), sp = sps.find(function (x) { return x.sp_id === row.sp_id; });
  if (sp && sp.start_booking_id === orig && (!holder || holder.sp_id !== row.sp_id || sameDate_(sp.start_date_locked, row.date))) sps.update(sp, { start_booking_id: to });
  var props = props_();
  ['COMPNEXT_', 'COMPPEND_', 'STUCK_'].forEach(function (p) {
    var v = props.getProperty(p + orig);
    var belongs = p === 'COMPNEXT_' ? Number(row.comp_days || 0) > 0 : p === 'COMPPEND_' ? hasCompValue_(row.comp_days) && !Number(row.comp_days) : row.status === BOOKING_STATUS.PENDING_REASSIGN;
    if (v !== null && belongs) { props.setProperty(p + to, v); props.deleteProperty(p + orig); }
  });
}

/** Một dòng trong câu báo: mã kèm giờ học, học viên, tutor (BOOKINGS) hoặc số hàng (tab khác). */
function idRowText_(tab, row, en) {
  var id = String(row[SCHEMA[tab].id]);
  if (tab !== 'BOOKINGS') return id + (en ? ' (row ' : ' (hàng ') + row._row + ')';
  return id + ' (' + (row.date instanceof Date ? (en ? fmtDayEn_(row.date) : fmtDayVi_(row.date)) : '?') + ' ' + row.slot + (en ? ', student ' : ', học viên ') + personRef_(row.student_id) + ', tutor ' + personRef_(row.tutor_id) + ')';
}
/** Nhật ký và thông báo Khẩn: hai dòng từng trùng mã, dòng nào giữ, dòng nào đổi. */
function reportDuplicateId_(tab, dup, keeper, moved, proven) {
  moved.forEach(function (m) { logActivity_('SYSTEM', 'ID_REPAIRED', tab, m.to, { from: dup, original: m.original, row: m.row._row }); });
  var allCopies = moved.every(function (m) { return m.copy; });
  var text = function (en) {
    var how = moved.map(function (m) {
      var back = m.original === m.to;
      if (m.copy) return idRowText_(tab, m.row, en) + (en ? ' is a pasted copy: it got a new code and was cancelled by admin (no lesson, credit or pay, no emails, the original Calendar event is kept). To book a new lesson, use Book for a student'
        : ' là dòng chép trùng: nhận mã mới, chuyển Huỷ bởi admin (không tính buổi, lượt, lương, không gửi thư, sự kiện Calendar của dòng gốc giữ nguyên). Muốn thêm buổi thì dùng Đặt thay');
      return idRowText_(tab, m.row, en) + (back ? (en ? ' got its original code back' : ' nhận lại mã gốc') : (en ? ' got a new code' : ' nhận mã mới') + (m.original ? (en ? ' (original ' + m.original + ' is now used elsewhere)' : ' (mã gốc ' + m.original + ' đã dùng cho dòng khác)') : '')) +
        (m.changed ? (en ? ', and the copied Calendar event and Meet link were removed so it gets its own' : ', đã bỏ sự kiện và link Meet chép theo để tạo riêng') : '') + (m.otherStudent ? (en ? ' (fill in sp_id for this student)' : ' (điền lại cột sp_id của học viên này)') : '');
    }).join('; ');
    return (en ? 'Duplicate code ' + dup + ' in ' + tab + ' was separated: ' : 'Mã ' + dup + ' bị trùng ở tab ' + tab + ', đã tách: ') + idRowText_(tab, keeper, en) + (en ? ' keeps the code; ' : ' giữ mã; ') + how +
      (proven || allCopies ? '' : (en ? '. We couldn\'t tell which row the code belonged to' : '. Hệ thống không chứng minh được dòng nào là gốc')) +
      (allCopies ? '.' : en ? '. Please check the result and pay for these rows.' : '. Kiểm lại kết quả và lương của các dòng này.');
  };
  var ids = [keeper].concat(moved.map(function (m) { return m.row; })).map(function (r) { return String(r[SCHEMA[tab].id]); });
  notify_('ID_DUPLICATE', { entity: tab === 'BOOKINGS' ? 'BOOKING' : tab, entity_id: ids.join(','), link: rowLink_(tab, moved[0].row._row), booking_id: tab === 'BOOKINGS' ? ids : [],
    message: text(false), message_en: text(true) });
}

// ── USERS trùng mã (E16) ──
/** Mã user này có dữ liệu trỏ tới không. */
function userReferenced_(uid) {
  var is = function (x) { return x.student_id === uid || x.tutor_id === uid; };
  return ['BOOKINGS', 'STUDENT_PACKAGES', 'AVAILABILITY'].some(function (tab) { return !!table_(tab).find(is); });
}
/** Số dấu vết trong dữ liệu cho thấy người ở dòng này (theo email) đúng là người mang mã uid. */
function userProof_(row, uid) {
  var email = String(row.email || '').trim().toLowerCase();
  if (!email) return 0;
  var mine = function (v) { return String(v || '').trim().toLowerCase() === email; };
  var codes = {};
  table_('BOOKINGS').filter(function (b) { return b.student_id === uid || b.tutor_id === uid; }).forEach(function (b) { codes[b.booking_id] = b; });
  var regs = {};
  table_('STUDENT_PACKAGES').filter(function (p) { return p.student_id === uid && p.reg_id; }).forEach(function (p) { regs[p.reg_id] = true; });
  return Object.keys(codes).filter(function (c) { return mine(codes[c].result_by); }).length +
    table_('ACTIVITY_LOG').filter(function (l) { return mine(l.actor) && !!codes[l.entity_id]; }).length +
    table_('MAIL_LOG').filter(function (m) { return mine(m.to) && (String(m.subject).match(/BK\d+/g) || []).some(function (c) { return !!codes[c]; }); }).length +
    table_('REGISTRATIONS').filter(function (g) { return !!regs[g.reg_id] && mine(g.email); }).length;
}
/**
 * Dòng USERS giữ mã đang trùng: bản sao mã chỉ ra một dòng; không thì dòng đúng vai của mã; không thì dòng được dữ liệu trỏ tới
 * nhiều hơn. Không có dữ liệu nào trỏ tới mã thì giữ dòng cũ hơn. Còn lại không chứng minh được: -1 (không tự đổi mã).
 */
function userKeeper_(rows, own, dup, first) {
  var only = function (fn) { var hit = []; rows.forEach(function (r, i) { if (fn(r, i)) hit.push(i); }); return hit.length === 1 ? hit[0] : -1; };
  var k = only(function (r, i) { return !own[i]; });
  if (k < 0) k = only(function (r) { var f = ID_FORMAT['USERS_' + r.role]; return !!f && dup.indexOf(f[0]) === 0; });
  if (k >= 0) return k;
  var score = rows.map(function (r) { return userProof_(r, dup); }), top = Math.max.apply(null, score);
  if (top > 0) return only(function (r, i) { return score[i] === top; });
  return userReferenced_(dup) ? -1 : first;
}
/** Không chứng minh được: để nguyên mã, báo Khẩn một lần (còn thông báo chưa đọc thì không nhắc lại) kèm cách sửa. */
function reportUnclearUser_(dup, rows) {
  if (table_('NOTIFICATIONS').find(function (n) { return n.event === 'ID_DUPLICATE' && n.entity === 'USERS' && n.entity_id === dup && !isRead_(n); })) return;
  var next = nextId_(idKind_('USERS', rows[1]));
  var who = rows.map(function (r) { return r.name + ' <' + r.email + '> (hàng ' + r._row + ')'; }).join('; ');
  var whoEn = rows.map(function (r) { return r.name + ' <' + r.email + '> (row ' + r._row + ')'; }).join('; ');
  notify_('ID_DUPLICATE', { entity: 'USERS', entity_id: dup, link: rowLink_('USERS', rows[1]._row),
    message: 'Mã ' + dup + ' đang trùng ở tab USERS: ' + who + '. Hệ thống không biết dữ liệu cũ là của ai nên KHÔNG đổi mã; hai tài khoản này tạm không thao tác được. Cách sửa: ở tab USERS, dòng của người KHÔNG phải chủ các buổi và gói đang ghi ' + dup + ', gõ mã mới (ví dụ ' + next + ') vào cột user_id.',
    message_en: 'Code ' + dup + ' is used by two rows in USERS: ' + whoEn + '. We can\'t tell who the existing data belongs to, so no code was changed and both accounts are blocked for now. To fix it, open USERS and type a new code (for example ' + next + ') in the user_id column of the person who does NOT own the lessons and packages under ' + dup + '.' });
}
/** Huỷ mọi phiên và link còn hạn của một mã user. Gọi trong withLock_. */
function dropSessions_(uid) {
  var t = table_('AUTH'), now = getNow_(), hashes = [];
  t.filter(function (a) { return a.user_id === uid && now < new Date(a.expires_at); }).forEach(function (a) { t.update(a, { expires_at: now }); hashes.push(a.token_hash); });
  if (hashes.length) afterLock_(function () { forgetSessions_(hashes, [uid]); });
}
/**
 * E16: mã admin gõ tay vào USERS được nhận khi không dòng nào khác giữ, đúng vai, và hoặc mã đang ghi của dòng này còn trùng
 * (cách sửa trong thông báo), hoặc dữ liệu đang trỏ tới mã mới mà mã đang ghi không có dữ liệu riêng (trả lại mã cũ cho người bị
 * đổi). Trả { ok } hoặc { why } (lý do nói cho admin, '' = chỉ là sửa tay bình thường).
 */
function userIdCheck_(t, row, cur, backup) {
  var f = ID_FORMAT['USERS_' + row.role], no = { why: '' };
  if (!cur || cur === backup || !f || !new RegExp('^' + f[0] + '\\d+$').test(cur)) return no;
  var held = function (id) { return !!t.find(function (x) { return x._row !== row._row && String(x.user_id) === id; }); };
  if (held(cur)) return no;
  if (held(backup)) return { ok: true };
  if (!userReferenced_(cur)) return no;
  // F12: mã đang ghi có buổi, gói, giờ rảnh của chính người này thì đổi mã là mất dữ liệu đó.
  if (userReferenced_(backup)) return { why: 'Không nhận mã ' + cur + ' cho ' + row.name + ': mã đang ghi ' + backup + ' có buổi, gói hoặc giờ rảnh của chính người này, đổi mã thì họ không còn thấy các dữ liệu đó.' };
  return { ok: true };
}
function userCodeShared_(uid) { return table_('USERS').filter(function (u) { return String(u.user_id) === String(uid); }).length > 1; }

// ── Một cửa cho thao tác gửi mã dòng từ trang ──
/** Cột nhận ra một dòng mà không cần mã: trang giữ dấu của dòng đã hiện, gửi lại cùng mã. */
var SEEN_COLS_ = { BOOKINGS: ['student_id', 'date', 'slot', 'created_at'], AVAILABILITY: ['tutor_id', 'date', 'slot', 'created_at'],
  USERS: ['role', 'email'], NOTIFICATIONS: ['event', 'student_id', 'tutor_id', 'time'] };
function rowMark_(tab, row) {
  return shortHash_(SEEN_COLS_[tab].map(function (c) {
    var v = row[c];
    return v instanceof Date ? String(Math.floor(v.getTime() / 1000)) : String(v === undefined ? '' : v).trim().toLowerCase();
  }).join('|'));
}
function seenKey_(tab, row) { return row[SCHEMA[tab].id] + '~' + rowMark_(tab, row); }
/**
 * Mã này từng bị tách hay trả lại, nên trang cũ không gửi dấu có thể đang nói về dòng khác. Có mine: chỉ tính khi dòng đã đổi
 * mã cũng là của người gọi (bản chép đã huỷ không tính).
 */
function codeMoved_(tab, id, mine) {
  var key = SCHEMA[tab].id;
  return !!table_('ACTIVITY_LOG').find(function (l) {
    if ((l.action !== 'ID_REPAIRED' && l.action !== 'ID_RESTORED') || l.entity !== tab || payJson_(l.detail).from !== id) return false;
    return !mine || !!table_(tab).find(function (r) { return String(r[key]) === String(l.entity_id) && r.cancel_reason !== ID_COPY_REASON_ && mine(r); });
  });
}
/**
 * E4: mọi thao tác web gửi mã dòng đi qua đây. key = "MÃ~dấu" (trang) hoặc "MÃ". Trả { id: mã hiện tại của đúng dòng người gọi
 * đã xem } hoặc { reason } và không ghi gì.
 *   Có dấu: chỉ dòng khớp dấu (ưu tiên dòng đang mang mã đó); dòng đã đổi mã thì theo dòng.
 *   Không dấu: mã đang trùng thì chỉ nhận khi opts.mine chỉ ra đúng một dòng; mã từng bị tách mà người gọi có thể đang nói về
 *   dòng đã đổi mã thì từ chối, trừ khi opts.proven (người gọi đã so đủ trạng thái của dòng).
 */
function seenRow_(tab, key, opts) {
  opts = opts || {};
  var parts = String(key || '').split('~'), id = parts[0], mark = parts[1] || '', col = SCHEMA[tab].id;
  var holding = function (code) { return table_(tab).filter(function (r) { return String(r[col]) === code; }); };
  var dup = holding(id).length > 1;
  if (dup && !DB_LOCK_DEPTH_) return withLock_(function () { return seenRow_(tab, key, opts); });
  var own = dup && opts.mine ? holding(id).filter(opts.mine) : [];
  if (dup) repairIds_([tab]);
  var refuse = { reason: dup ? REASONS.DUPLICATE_ID : REASONS.STALE_PAGE }, hit = own;
  if (mark) {
    var same = table_(tab).filter(function (r) { return rowMark_(tab, r) === mark; }), here = same.filter(function (r) { return String(r[col]) === id; });
    hit = here.length ? here : same;
  } else if (!dup) return !opts.proven && codeMoved_(tab, id, opts.mine) ? refuse : { id: id };
  if (hit.length !== 1) return refuse;
  var now = String(hit[0][col]);
  return holding(now).length > 1 ? { reason: tab === 'USERS' ? REASONS.DUPLICATE_ACCOUNT : REASONS.DUPLICATE_ID } : { id: now };
}

/** Trước khi đọc mã theo dòng được chọn: tab đang có mã trùng thì tách (không đụng gì khi không trùng). */
function repairIfDuplicated_(tab) {
  var seen = {}, key = SCHEMA[tab].id;
  if (table_(tab).find(function (r) { var v = String(r[key]); if (!v) return false; if (seen[v]) return true; seen[v] = true; return false; })) repairIds_([tab]);
}

/** Dòng admin đang thao tác trong Sheets đang trùng hay sai mã: tách trước, trả mã đúng của CHÍNH hàng đó. */
function editedRowId_(name, sh, rowNum) {
  var idCol = SCHEMA[name].cols.indexOf(SCHEMA[name].id) + 1, head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  idCol = head.indexOf(SCHEMA[name].id) + 1 || idCol;
  var cell = function () { return String(sh.getRange(rowNum, idCol).getValue() || ''); };
  if (ID_TABS_.indexOf(name) === -1) return cell();
  return withLock_(function () {
    var t = table_(name), key = t.schema.id, row = t.find(function (r) { return r._row === rowNum; });
    if (!row) return cell();
    var wrong = String(row[ID_BACKUP_] || '') && String(row[ID_BACKUP_]) !== String(row[key]);
    if (wrong || t.filter(function (r) { return String(r[key]) === String(row[key]); }).length > 1) repairIds_([name]);
    return String(row[key]);
  });
}

/**
 * onEdit (E1): lần sửa có chạm cột mã thì trả lại mã đúng ngay, kể cả dán, kéo nhiều ô (Google không gửi giá trị cũ).
 * Mã đúng lấy theo id_backup; chưa có thì giá trị cũ Google gửi, rồi bằng chứng (event_id, nhật ký). Dòng mới admin tự gõ
 * (chưa có gì để trả) giữ nguyên, trùng mã dòng khác thì tách. Trả null nếu không có gì bị trả, không thì { ok: false, message }.
 */
function guardIdEdit_(e, sh, name, actor) {
  if (ID_TABS_.indexOf(name) === -1) return null;
  var r = e.range, col = r.getColumn(), nc = r.getNumColumns(), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var key = SCHEMA[name].id, idCol = head.indexOf(key) + 1, bkCol = head.indexOf(ID_BACKUP_) + 1;
  var touches = function (c) { return c > 0 && c >= col && c < col + nc; };
  if (!touches(idCol) && !touches(bkCol)) return null;
  var from = Math.max(r.getRow(), 2), to = r.getRow() + r.getNumRows() - 1, single = r.getNumRows() === 1 && nc === 1;
  var back = [], accepted = '', why = '';
  withLock_(function () {
    clearDbCache_();
    var t = table_(name);
    t.filter(function (x) { return x._row >= from && x._row <= to; }).forEach(function (row) {
      var cur = String(row[key] || ''), backup = String(row[ID_BACKUP_] || ''), old = single && e.oldValue !== undefined ? String(e.oldValue) : '';
      // Bản sao (cột ẩn) bị sửa còn mã thì nguyên: chép lại từ mã.
      if (!touches(idCol)) { if (cur && backup !== cur) { var p = {}; p[ID_BACKUP_] = cur; t.update(row, p); back.push(cur); } return; }
      var prev = backup || old, typed = name === 'USERS' && single && !touches(bkCol) && prev ? userIdCheck_(t, row, cur, prev) : {};
      if (typed.why) why = typed.why;
      if (typed.ok) {
        t.update(row, { id_backup: cur });
        logActivity_(actor, 'ID_RESTORED', name, cur, { from: prev, row: row._row });
        dropSessions_(prev);
        accepted = 'Đã nhận mã ' + cur + ' cho ' + row.name + '.';
        return;
      }
      var want = !touches(bkCol) && backup ? backup : old;
      if (!want && name === 'BOOKINGS') { var o = idOrigin_(name, row); want = o ? o.id : ''; }
      if (!want || want === cur) return;
      var patch = {}; patch[key] = want; t.update(row, patch);
      back.push(want);
      logActivity_(actor, 'ID_EDIT_REVERTED', name, want, { from: cur, range: a1Of_(r.getRow(), col, r.getNumRows(), nc) });
    });
    // Còn mã trùng (dán cả dòng, dòng mới gõ trùng mã) thì tách; dòng mới được ghi bản sao mã.
    repairIds_([name]);
  });
  if (accepted) return { ok: true, message: accepted };
  if (!back.length) return null;
  return { ok: false, message: (why ? why + ' ' : '') + 'Mã dòng không sửa tay được, đã trả lại: ' + back.slice(0, 10).join(', ') + (back.length > 10 ? '...' : '') };
}

/** Menu 1: tách mã trùng, ghi bản sao mã, mốc mã đã cấp (cả mã chỉ còn trong nhật ký), ẩn cột bản sao và cảnh báo khi sửa cột mã. */
function idGuardSetup_(ss, lines) {
  var n = repairIds_();
  if (n) lines.push('Tách, trả lại ' + n + ' mã dòng bị trùng hoặc bị sửa tay (xem NOTIFICATIONS)');
  withLock_(function () { raiseIdFloor_('BOOKINGS', table_('ACTIVITY_LOG').filter(function (l) { return l.action === 'BOOKED'; }).map(function (l) { return l.entity_id; })); });
  ID_TABS_.forEach(function (tab) {
    var sh = ss.getSheetByName(tab);
    if (!sh) return;
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    try {
      var bk = head.indexOf(ID_BACKUP_) + 1;
      if (bk && sh.hideColumns) sh.hideColumns(bk);
      if (!sh.protect) return;
      sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { if (p.getDescription() === ID_PROTECT_DESC_) p.remove(); });
      [head.indexOf(SCHEMA[tab].id) + 1, bk].forEach(function (c) {
        if (c) sh.getRange(colLetter_(c) + '2:' + colLetter_(c)).protect().setDescription(ID_PROTECT_DESC_).setWarningOnly(true);
      });
    } catch (e) { lines.push('LƯU Ý: không đặt được bảo vệ cột mã của ' + tab + ' (' + e.message + '); onEdit vẫn trả lại mã'); }
  });
}
