/**
 * Packages.gs · Luật gói học, viết thành hàm thuần (v8, câu 1 đến 8 và 45)
 *
 * Không đọc Sheets ở đây. Mọi hàm nhận dữ liệu và trả kết quả, để test bằng Node.
 *
 * Dạng dữ liệu:
 *   def (một dòng PACKAGES):      { code, type: 'DAYS' | 'SESSIONS', days, sessions }
 *   sp  (một dòng STUDENT_PACKAGES): { sp_id, package_code, status, start_date, end_date, start_source,
 *                                      sessions_total, suspended_days, purchased_at }
 *   bk  (một dòng BOOKINGS):      { sp_id, date, status }
 *
 * Kiểu ngày bắt đầu (start_source):
 *   BOOKING  ngày bắt đầu = ngày học của buổi sớm nhất đang trừ buổi (câu 1). Huỷ buổi đó thì tính lại (câu 1, B11, B12).
 *   NEXT     gói mua sau đang chờ gói trước, hoặc được dùng sớm vì gói trước đã hết lượt (chunk 5S, pkgChainPlan_): tính như
 *            BOOKING; chưa có buổi thì INACTIVE chờ. Gói trước có ngày mà còn lượt (kể cả được trả lượt) thì về nối đuôi.
 *   LOCKED   đã khoá ở buổi làm mốc (chunk 5M).
 *   FIXED    ngày bắt đầu cố định: gói nối tiếp (câu 6), gói tự kích hoạt sau 30 ngày (câu 3), gói đã chạy từ trước.
 */

/** Số ngày hiệu lực thực tế = số ngày gói + số ngày được cộng bù do tạm khoá (câu 7). */
function pkgSpanDays_(sp, def) { return Number(def.days || 0) + Number(sp.suspended_days || 0); }

/** Số buổi tối đa: Trial, gói 10 và 20 buổi có giới hạn; gói 2 tuần, 1 tháng không giới hạn (câu 8). 0 nghĩa là không giới hạn. */
function pkgSessionLimit_(sp, def) {
  var n = Number(sp.sessions_total || 0);
  if (n > 0) return n;
  return def.type === 'SESSIONS' ? Number(def.sessions || 0) : 0;
}

/** Buổi trừ lượt của gói: đang giữ chỗ, đã học, học viên vắng, huỷ muộn, kỹ thuật lỗi học viên (chunk 5M). */
function spConsumingBookings_(sp, bookings) {
  return bookings.filter(function (b) { return String(b.sp_id) === String(sp.sp_id) && bookingDeducts_(b); });
}

/**
 * Khoảng hiệu lực của gói, có tính thêm các ngày dự định đặt (extraDates).
 * Trả: { unbounded: true } cho gói tính buổi; { open: true } cho gói chưa có buổi nào; hoặc { start, end }.
 */
function pkgWindow_(sp, def, bookings, extraDates) {
  if (def.type === 'SESSIONS') return { unbounded: true };
  // FIXED (nối đuôi, tự kích hoạt) và LOCKED (đã khoá ở buổi làm mốc, chunk 5M): ngày bắt đầu cố định, hạn theo ô end_date.
  if ((sp.start_source === 'FIXED' || sp.start_source === 'LOCKED') && sp.start_date) {
    return { start: sp.start_date, end: sp.end_date || addDays_(sp.start_date, pkgSpanDays_(sp, def) - 1) };
  }
  var dates = spConsumingBookings_(sp, bookings).map(function (b) { return b.date; }).concat(extraDates || []);
  if (!dates.length) return { open: true };
  var start = dates.reduce(function (a, b) { return b < a ? b : a; });
  // Chunk 5M (soát 01/11 C): ngày bù admin cộng tay cũng nằm trong hạn khi ngày bắt đầu còn tạm tính.
  return { start: start, end: addDays_(start, pkgSpanDays_(sp, def) + intOr0_(sp.comp_days_admin) - 1), dates: dates };
}

/**
 * Gói này có nhận thêm buổi vào ngày `date` không.
 * pendingDates: các ngày đã được chấp nhận cho gói này trong cùng lần gửi (đặt nhiều ngày một lần).
 */
function pkgCheckDate_(sp, def, bookings, date, pendingDates) {
  if (sp.status === PKG_STATUS.EXPIRED) return { ok: false, reason: REASONS.EXPIRED };
  var pend = pendingDates || [];
  if (def.type !== 'SESSIONS') {
    var w = pkgWindow_(sp, def, bookings, pend.concat([date]));
    if (!w.open) {
      if (w.dates) {
        // Ngày bắt đầu tính theo buổi sớm nhất: mọi buổi phải nằm trong (số ngày gói) kể từ buổi sớm nhất.
        var maxD = w.dates.reduce(function (a, b) { return b > a ? b : a; });
        if (maxD > w.end) return { ok: false, reason: REASONS.OUT_OF_RANGE };
      } else if (date < w.start || date > w.end) {
        return { ok: false, reason: REASONS.OUT_OF_RANGE };
      }
    }
  }
  var limit = pkgSessionLimit_(sp, def);
  if (limit > 0) {
    var used = spConsumingBookings_(sp, bookings).length + pend.length;
    if (used >= limit) return { ok: false, reason: REASONS.NO_SESSIONS };
  }
  return { ok: true };
}

// ── Chunk 5S: gói nối đuôi chạy ngay khi gói trước hết lượt ──

/** Gói xếp theo thứ tự mua (gói mua trước dùng trước). Trả mảng mới. */
function pkgBuyOrder_(sps) {
  var at = function (sp) { var d = sp.purchased_at ? new Date(sp.purchased_at).getTime() : NaN; return isNaN(d) ? 8640000000000000 : d; };
  return sps.slice().sort(function (a, b) { return at(a) - at(b) || (String(a.sp_id) < String(b.sp_id) ? -1 : String(a.sp_id) > String(b.sp_id) ? 1 : 0); });
}

/** Gói có số buổi đã dùng đủ lượt (gồm buổi đang giữ chỗ). Gói không giới hạn buổi không bao giờ hết lượt. */
function pkgUsedUp_(sp, def, bookings) {
  var limit = pkgSessionLimit_(sp, def);
  return limit > 0 && spConsumingBookings_(sp, bookings).length >= limit;
}

/** Start_source của gói có ngày bắt đầu tạm tính: gói NEXT giữ dấu NEXT; còn lại BOOKING khi có buổi, trống khi chưa. */
function pkgTentativeSource_(sp, hasBooking) { return sp.start_source === 'NEXT' ? 'NEXT' : hasBooking ? 'BOOKING' : ''; }

/**
 * Gói theo ngày như đang có hiệu lực theo các buổi: ngày bắt đầu còn tạm tính thì suy từ buổi đang trừ lượt, vì trong một lần
 * gửi nhiều ngày, buổi đã ghi mà dòng gói chưa tính lại. Gói đã cố định ngày: giữ nguyên dòng.
 */
function pkgEffective_(sp, def, bookings) {
  if (sp.start_source === 'FIXED' || sp.start_source === 'LOCKED') return sp;
  var w = pkgWindow_(sp, def, bookings, []);
  return Object.assign({}, sp, w.open ? { status: PKG_STATUS.INACTIVE, start_date: '', end_date: '' }
    : { status: PKG_STATUS.ACTIVE, start_date: toMidnight_(w.start), end_date: toMidnight_(w.end) });
}

/**
 * Luật nối đuôi của một gói `sp` với gói chặn nó `q` (thường là gói liền trước; đều theo ngày, chưa hết hạn, q qua pkgEffective_). Trả patch
 * hoặc null. Áp như nhau dù gói trước đã bắt đầu hay chưa lúc mua gói sau (D13). Gói sau đã chạy không bị đổi.
 *   q hết lượt: sp đang chờ được dùng ngay (INACTIVE NEXT; đã có buổi thì bắt đầu từ buổi sớm nhất).
 *   q còn lượt, chưa bắt đầu: sp chưa có buổi thì chờ (INACTIVE NEXT), không có ngày nên không tự chạy, không mất ngày.
 *   q còn lượt, đã có ngày: sp chưa bắt đầu nối đuôi ngày sau hạn của q (QUEUED). Gói đang QUEUED sau một gói thường thì chỉ dời
 *     khi chồng lên q hoặc q vừa đổi theo luật này (qMoved); đã có buổi sớm hơn hạn của q thì bắt đầu từ buổi đó.
 */
function pkgChainPatch_(sp, def, q, qdef, bookings, today, qMoved) {
  var next = sp.start_source === 'NEXT', idle = sp.status === PKG_STATUS.INACTIVE;
  var queued = sp.status === PKG_STATUS.QUEUED && sp.start_date instanceof Date && sp.start_date >= today;
  if (!next && !idle && !queued) return null;
  var mine = spConsumingBookings_(sp, bookings).map(function (b) { return b.date; });
  var first = mine.length ? toMidnight_(mine.reduce(function (a, b) { return b < a ? b : a; })) : null;
  var span = pkgSpanDays_(sp, def) + intOr0_(sp.comp_days) + intOr0_(sp.comp_days_admin);
  var wait = { status: PKG_STATUS.INACTIVE, start_date: '', end_date: '', start_source: 'NEXT', start_date_locked: '' }, want;
  if (pkgUsedUp_(q, qdef, bookings)) {
    if (next) return null;
    want = first ? { status: PKG_STATUS.ACTIVE, start_date: first, end_date: addDays_(first, span - 1), start_source: 'NEXT', start_date_locked: '' } : wait;
  } else if (!(q.end_date instanceof Date)) {
    if (first) return null;
    want = wait;
  } else {
    var overlap = queued && sp.start_date <= q.end_date;
    if ((next && first && !idle) || (queued && !next && q.start_source !== 'NEXT' && !qMoved && !overlap) || q.end_date < today) return null;
    var s = addDays_(q.end_date, 1);
    if (first && first < s) { if (!overlap) return null; s = first; }
    want = { status: PKG_STATUS.QUEUED, start_date: s, end_date: addDays_(s, span - 1), start_source: 'FIXED', start_date_locked: s };
  }
  return pkgDiff_(sp, want);
}

/**
 * Áp luật nối đuôi cho mọi gói của MỘT học viên, theo thứ tự mua (hàm thuần: không sửa đối số). Trả [{ sp, patch }].
 * Dùng chung cho đặt buổi, duyệt đăng ký, tính lại gói, job hằng ngày và hourlyJob tự lành.
 */
function pkgChainPlan_(sps, defsByCode, bookings, today) {
  var t = toMidnight_(today), out = [], prev = null;
  // Gói còn giữ chỗ trước gói sau: còn lượt và chưa quá hạn (chưa bắt đầu cũng tính).
  var holds = function (x) { return !pkgUsedUp_(x.sp, x.def, bookings) && !(x.sp.end_date instanceof Date && x.sp.end_date < t); };
  pkgBuyOrder_(sps).forEach(function (sp) {
    var def = defsByCode[sp.package_code];
    if (!def || def.type === 'SESSIONS' || sp.status === PKG_STATUS.EXPIRED) return;
    var patch = prev ? pkgChainPatch_(sp, def, prev.sp, prev.def, bookings, t, prev.moved) : null;
    if (patch) out.push({ sp: sp, patch: patch });
    var cur = { sp: pkgEffective_(patch ? Object.assign({}, sp, patch) : sp, def, bookings), def: def, moved: !!patch };
    // Gói xa hơn còn giữ chỗ và kết thúc muộn hơn (hoặc chưa bắt đầu) vẫn là gói chặn: ví dụ được trả lượt sau khi gói giữa đã chạy.
    if (prev && holds(prev) && holds(cur) && (!(prev.sp.end_date instanceof Date) || prev.sp.end_date > cur.sp.end_date)) {
      prev = { sp: prev.sp, def: prev.def, moved: cur.moved };
    } else prev = cur;
  });
  return out;
}

/** Các gói của học viên sau khi áp luật nối đuôi (bản sao cho dòng đổi), để đặt buổi và hiển thị đúng trước cả khi ghi Sheets. */
function pkgChainApply_(sps, defsByCode, bookings, today) {
  var plan = pkgChainPlan_(sps, defsByCode, bookings, today);
  return sps.map(function (sp) {
    var hit = plan.filter(function (x) { return x.sp === sp; })[0];
    return hit ? Object.assign({}, sp, hit.patch) : sp;
  });
}

/**
 * Gói chưa bắt đầu, khi nào được tự kích hoạt (câu 3), xét các gói theo ngày mua trước nó:
 * hold = còn gói mua trước còn lượt và còn hạn (chưa tới lượt gói này);
 * from = mốc gói này thật sự dùng được: ngày buổi cuối của các gói trước, hoặc ngày sau hạn của gói trước hết hạn khi còn lượt.
 */
function pkgNextWait_(sp, sps, defsByCode, bookings, today) {
  var order = pkgBuyOrder_(sps), t = toMidnight_(today), hold = false, from = null;
  var later = function (d) { if (!from || d > from) from = toMidnight_(d); };
  for (var i = 0; i < order.length && order[i].sp_id !== sp.sp_id; i++) {
    var o = order[i], def = defsByCode[o.package_code];
    if (!def || def.type === 'SESSIONS') continue;
    spConsumingBookings_(o, bookings).forEach(function (b) { later(b.date); });
    if (pkgUsedUp_(o, def, bookings)) continue;
    if (o.end_date instanceof Date && (o.status === PKG_STATUS.EXPIRED || o.end_date < t)) later(addDays_(o.end_date, 1));
    else if (o.status !== PKG_STATUS.EXPIRED) hold = true;
  }
  return { hold: hold, from: from };
}

/**
 * Thứ tự thử gói khi đặt: theo ngày bắt đầu (chưa có thì ngày mua), nhưng gói mua sau không bao giờ đứng trước một gói có số buổi
 * mua trước nó (còn lượt trả lại thì dùng gói trước).
 */
function pkgTryOrder_(sps, defsByCode) {
  var floor = 0;
  return pkgBuyOrder_(sps).map(function (sp, i) {
    var d = sp.start_date || sp.purchased_at, key = Math.max(d ? new Date(d).getTime() : 8640000000000000, floor), def = defsByCode[sp.package_code];
    if (def && sp.status !== PKG_STATUS.EXPIRED && pkgSessionLimit_(sp, def) > 0) floor = key;
    return { sp: sp, key: key, i: i };
  }).sort(function (a, b) { return a.key - b.key || a.i - b.i; }).map(function (x) { return x.sp; });
}

/**
 * Chọn gói dùng cho ngày `date` trong các gói của một học viên.
 * pendingBySp: { sp_id: [Date, ...] } các ngày vừa chấp nhận trong cùng lần gửi.
 * Trả { ok: true, sp } hoặc { ok: false, reason } với thứ tự ưu tiên lý do:
 *   NO_SESSIONS > OUT_OF_RANGE > EXPIRED > NO_PACKAGE
 */
function resolvePackageForDate_(sps, defsByCode, bookings, date, pendingBySp) {
  var pend = pendingBySp || {};
  var ordered = pkgTryOrder_(sps, defsByCode);
  var reasons = [], holdEnd = null;   // hạn muộn nhất của các gói đứng trước còn lượt
  for (var i = 0; i < ordered.length; i++) {
    var sp = ordered[i], def = defsByCode[sp.package_code];
    if (!def) continue;
    // Gói chưa bắt đầu không nhận ngày nằm trong hoặc trước hạn của gói đứng trước còn lượt (D13), kể cả khi gói liền trước đã hết.
    var early = holdEnd && date <= holdEnd && sp.status === PKG_STATUS.INACTIVE && !spConsumingBookings_(sp, bookings).length;
    var r = early ? { ok: false, reason: REASONS.OUT_OF_RANGE } : pkgCheckDate_(sp, def, bookings, date, pend[sp.sp_id] || []);
    if (r.ok) return { ok: true, sp: sp };
    reasons.push(r.reason);
    if (def.type !== 'SESSIONS' && sp.status !== PKG_STATUS.EXPIRED && !pkgUsedUp_(sp, def, bookings)) {
      var end = pkgEffective_(sp, def, bookings).end_date;
      if (end instanceof Date && (!holdEnd || end > holdEnd)) holdEnd = end;
    }
  }
  var order = [REASONS.NO_SESSIONS, REASONS.OUT_OF_RANGE, REASONS.EXPIRED];
  for (var j = 0; j < order.length; j++) if (reasons.indexOf(order[j]) !== -1) return { ok: false, reason: order[j] };
  return { ok: false, reason: REASONS.NO_PACKAGE };
}

/**
 * Sau khi đặt hoặc huỷ buổi: tính lại trạng thái và ngày của gói kiểu BOOKING.
 * Trả patch để ghi xuống STUDENT_PACKAGES, hoặc null nếu không đổi.
 */
function pkgRecomputeAfterChange_(sp, def, bookings) {
  if (def.type === 'SESSIONS' || sp.start_source === 'FIXED' || sp.start_source === 'LOCKED' || sp.status === PKG_STATUS.EXPIRED) return null;
  var w = pkgWindow_(sp, def, bookings, []);
  var patch;
  if (w.open) patch = { status: PKG_STATUS.INACTIVE, start_date: '', end_date: '', start_source: pkgTentativeSource_(sp, false) };
  else patch = { status: PKG_STATUS.ACTIVE, start_date: w.start, end_date: w.end, start_source: pkgTentativeSource_(sp, true) };
  var same = String(sp.status) === String(patch.status) &&
    sameOrBothEmpty_(sp.start_date, patch.start_date) && sameOrBothEmpty_(sp.end_date, patch.end_date);
  return same ? null : patch;
}
function sameOrBothEmpty_(a, b) {
  if (!a && !b) return true;
  return a instanceof Date && b instanceof Date && sameDate_(a, b);
}

/**
 * Chuyển trạng thái hằng ngày (dailyJob):
 *   INACTIVE quá N ngày từ ngày mua, chưa có buổi nào: tự ACTIVE từ hôm nay (câu 3). Gói mua sau gói khác (opts.next = pkgNextWait_):
 *   chưa tới lượt thì không tự chạy; đếm N ngày từ lúc thật sự dùng được.
 *   QUEUED đến ngày bắt đầu: ACTIVE (câu 6)
 *   Gói theo ngày đã qua ngày kết thúc: EXPIRED
 */
function pkgDailyTransition_(sp, def, bookings, today, autoActivateDays, opts) {
  if (def.type === 'SESSIONS') return null;
  // Chunk 5M: học viên đang tạm khoá thì gói không đổi trạng thái (không hết hạn khi đang khoá; mở khoá cộng đủ ngày).
  if (opts && opts.suspended) return null;
  var t = toMidnight_(today);
  if (sp.status === PKG_STATUS.INACTIVE) {
    var next = (opts && opts.next) || null;
    if (next && next.hold) return null;
    var hasBooking = spConsumingBookings_(sp, bookings).length > 0;
    // Chunk 5M: đếm N ngày từ ngày muộn hơn giữa ngày mua và ngày của buổi lỗi phía trường gần nhất của gói này.
    var base = sp.purchased_at ? toMidnight_(new Date(sp.purchased_at)) : null;
    bookings.forEach(function (b) { if (String(b.sp_id) === String(sp.sp_id) && b.date && bookingCompensable_(b) && (!base || b.date > base)) base = toMidnight_(b.date); });
    if (next && next.from && (!base || next.from > base)) base = next.from;
    if (!hasBooking && base && diffDays_(base, t) >= autoActivateDays) {
      var span = pkgSpanDays_(sp, def) + intOr0_(sp.comp_days_admin);
      return { status: PKG_STATUS.ACTIVE, start_date: t, end_date: addDays_(t, span - 1), start_source: 'FIXED', start_date_locked: t };
    }
    return null;
  }
  if (sp.status === PKG_STATUS.QUEUED && sp.start_date && t >= sp.start_date) {
    if (sp.end_date && t > sp.end_date) return { status: PKG_STATUS.EXPIRED };
    return { status: PKG_STATUS.ACTIVE };
  }
  if (sp.status === PKG_STATUS.ACTIVE && sp.end_date && t > sp.end_date) return { status: PKG_STATUS.EXPIRED };
  return null;
}

/**
 * Gói mới được duyệt khi học viên đã có gói: nối tiếp sau gói đang chạy (câu 6).
 * Trả { status, start_date, end_date, start_source } cho gói mới.
 */
function pkgPlanNewPurchase_(existingSps, defsByCode, newDef, today) {
  if (newDef.type === 'SESSIONS') return { status: PKG_STATUS.ACTIVE, start_date: '', end_date: '', start_source: '' };
  var t = toMidnight_(today), lastEnd = null;
  existingSps.forEach(function (sp) {
    var d = defsByCode[sp.package_code];
    if (!d || d.type === 'SESSIONS' || sp.status === PKG_STATUS.EXPIRED) return;
    if ((sp.status === PKG_STATUS.ACTIVE || sp.status === PKG_STATUS.QUEUED) && sp.end_date && sp.end_date >= t) {
      if (!lastEnd || sp.end_date > lastEnd) lastEnd = sp.end_date;
    }
  });
  if (lastEnd) {
    var start = addDays_(lastEnd, 1);
    return { status: PKG_STATUS.QUEUED, start_date: start, end_date: addDays_(start, Number(newDef.days) - 1), start_source: 'FIXED', start_date_locked: start };
  }
  return { status: PKG_STATUS.INACTIVE, start_date: '', end_date: '', start_source: '' };
}

/** Mở khoá sau tạm khoá: cộng số ngày bị khoá vào hạn các gói theo ngày còn hiệu lực (câu 7). */
function pkgUnsuspendPatch_(sp, def, suspendedFrom, unsuspendOn) {
  if (def.type === 'SESSIONS' || sp.status === PKG_STATUS.EXPIRED) return null;
  if (sp.status === PKG_STATUS.INACTIVE && sp.start_source === 'NEXT') return null;   // gói nối đuôi chờ buổi đầu: chưa chạy, không cộng ngày
  var days = Math.max(0, diffDays_(suspendedFrom, unsuspendOn));
  if (!days) return null;
  // Chunk 5M (soát 01/11 B): gói QUEUED chưa chạy ngày nào nên chỉ DỜI cả khoảng (start, start_date_locked, end), không cộng
  // suspended_days (cộng nữa thì công thức hạn tính hai lần, và ngày đã khoá cũ kéo gói về chồng lên gói trước).
  if (sp.status === PKG_STATUS.QUEUED && sp.start_date) {
    var q = { start_date: addDays_(sp.start_date, days), start_date_locked: addDays_(sp.start_date, days) };
    if (sp.end_date) q.end_date = addDays_(sp.end_date, days);
    return q;
  }
  var patch = { suspended_days: Number(sp.suspended_days || 0) + days };
  if (sp.end_date) patch.end_date = addDays_(sp.end_date, days);
  return patch;
}

/** Thông tin gói để hiển thị trên cổng học viên. */
/** Số ngày còn lại của gói đang dùng (0 = hết hạn hôm nay); null: chưa dùng, không có hạn, hoặc gói tính theo lượt. */
function pkgDaysLeft_(sp, def, today) {
  var t = toMidnight_(today), end = sp.end_date instanceof Date ? toMidnight_(sp.end_date) : null;
  return def.type !== 'SESSIONS' && sp.status === PKG_STATUS.ACTIVE && end && !(end < t) ? diffDays_(t, end) : null;
}

function pkgSummary_(sp, def, bookings) {
  var limit = pkgSessionLimit_(sp, def);
  var used = spConsumingBookings_(sp, bookings).length;
  var src = String(sp.start_source || ''), comp = intOr0_(sp.comp_days) + intOr0_(sp.comp_days_admin);
  return {
    sp_id: sp.sp_id, code: sp.package_code, name: def.name || sp.package_code, nameEn: def.name_en || def.name || sp.package_code, status: sp.status,
    start: sp.start_date ? dateKey_(sp.start_date) : '', end: sp.end_date ? dateKey_(sp.end_date) : '',
    sessionLimit: limit, sessionsUsed: used, sessionsLeft: limit > 0 ? Math.max(0, limit - used) : null, daysLeft: pkgDaysLeft_(sp, def, getNow_()),
    // Chunk 5M: ngày bắt đầu còn tạm tính (chưa có buổi hoàn chỉnh đầu tiên) và tổng ngày bù đã cộng.
    startPending: def.type !== 'SESSIONS' && (src === 'BOOKING' || src === 'NEXT'), compDays: comp > 0 ? comp : 0,
    // Chunk 5S: gói đang chờ gói trước (hoặc gói trước đã hết lượt): bắt đầu từ buổi đầu tiên đặt bằng nó.
    waitsFirst: sp.status === PKG_STATUS.INACTIVE && src === 'NEXT'
  };
}

// ── 8.1.12 (D19): nhắc học viên khi sắp hết lượt hoặc sắp hết hạn ──

/**
 * Hàm thuần: gói sp (đã áp luật nối đuôi) đang ở tình trạng cần nhắc không. sps: mọi gói của học viên. limits: { low: LOW_SESSIONS_NOTICE,
 * days: EXPIRY_NOTICE_DAYS } (-1 = tắt lý do đó). Trả { left, total, daysLeft } (left null = không nhắc theo lượt; daysLeft null = không
 * nhắc theo hạn) hoặc null. Đã có gói khác còn dùng được sau gói này (mua sẵn) thì không nhắc.
 */
function pkgNotice_(sp, sps, defsByCode, bookings, today, limits) {
  var def = defsByCode[sp.package_code], t = toMidnight_(today);
  if (!def || sp.status === PKG_STATUS.EXPIRED || sp.status === PKG_STATUS.QUEUED) return null;
  var end = sp.end_date instanceof Date ? toMidnight_(sp.end_date) : null;
  if (end && end < t) return null;
  var waiting = sps.some(function (o) {
    var d = o !== sp && o.sp_id !== sp.sp_id && defsByCode[o.package_code];
    if (!d || o.status === PKG_STATUS.EXPIRED || pkgUsedUp_(o, d, bookings)) return false;
    return !(o.end_date instanceof Date) || !end || o.end_date > end;
  });
  if (waiting) return null;
  var out = { left: null, total: pkgSessionLimit_(sp, def), daysLeft: null }, used = spConsumingBookings_(sp, bookings).length;
  var low = sp.package_code === 'TRIAL' ? Math.min(1, limits.low) : limits.low;
  if (out.total > 0 && used > 0 && limits.low >= 0 && out.total - used <= low) out.left = Math.max(0, out.total - used);
  var days = pkgDaysLeft_(sp, def, t);
  if (limits.days >= 0 && days !== null && days <= limits.days) out.daysLeft = days;
  return out.left === null && out.daysLeft === null ? null : out;
}
function pkgNoticeLimits_() { return { low: Number(cfg_('LOW_SESSIONS_NOTICE')), days: Number(cfg_('EXPIRY_NOTICE_DAYS')) }; }
/** Email có đơn gia hạn đang chờ duyệt: không nhắc gia hạn nữa (tránh chuyển khoản hai lần). Trả { email: true }. */
function pendingRenewals_() {
  var out = {};
  table_('REGISTRATIONS').all().forEach(function (r) { if (!r.processed_at && r.reg_id && r.package_code !== 'TRIAL') out[String(r.email).toLowerCase()] = true; });
  return out;
}

// ══ Chunk 5M: khoá ngày bắt đầu, bù ngày (plan/TU_VAN_BU_BUOI.md, BL40, BL42, BL46, BL47, BL48) ══

function intOr0_(v) { var n = Number(v); return v === '' || v === null || v === undefined || isNaN(n) ? 0 : Math.round(n); }
function hasCompValue_(v) { return v !== '' && v !== null && v !== undefined && !isNaN(Number(v)); }

/** Lỗi của buổi kỹ thuật. Dòng cũ chưa có tech_fault: payroll_override TRUE là lỗi khách quan (có lương, không trừ), còn lại lỗi tutor. */
function techFault_(b) {
  var f = String(b.tech_fault || '').trim().toUpperCase();
  if (TECH_FAULT[f]) return f;
  return (b.payroll_override === true || String(b.payroll_override).toUpperCase() === 'TRUE') ? TECH_FAULT.OBJECTIVE : TECH_FAULT.TUTOR;
}
/**
 * Chunk 5N: admin đã xử lý buổi sau kết quả cuối: admin_done_at có và không cũ hơn result_at. Cùng nghĩa với luật tô màu BOOKINGS
 * (Setup.gs highlightSpecs_: chưa xử lý = admin_done_at trống hoặc < result_at) và danh sách chờ kết quả của trang quản trị.
 */
function adminHandled_(b) {
  if (!b) return false;
  // 8.2.0: đang tranh chấp thì luôn chờ admin; hết hạn chọn kết quả là kết quả cuối, không có việc cho admin.
  if (b.dispute === DISPUTE.OPEN) return false;
  if (isAutoDone_(b)) return true;
  if (!b.admin_done_at) return false;
  var d = new Date(b.admin_done_at).getTime();
  if (isNaN(d)) return false;
  if (!b.result_at) return true;
  var r = new Date(b.result_at).getTime();
  return isNaN(r) || d >= r;
}

/** Buổi trừ lượt và giữ ngày bắt đầu tạm tính: CONSUMING_STATUSES, huỷ muộn, kỹ thuật lỗi học viên. */
function bookingDeducts_(b) {
  if (isConsuming_(b.status) || b.status === BOOKING_STATUS.CANCELLED_LATE) return true;
  return b.status === BOOKING_STATUS.TECH_ISSUE && techFault_(b) === TECH_FAULT.STUDENT;
}
/** Buổi làm mốc khoá ngày bắt đầu: học xong, học viên vắng, huỷ muộn, kỹ thuật lỗi học viên.
 *  Không hoàn thành kiểu cũ (auto_reason trống) KHÔNG làm mốc và chưa là kết quả cuối: vẫn trừ lượt, giữ ngày tạm tính, nhưng chờ
 *  admin làm rõ mới khoá (soát 5J H1). Hết hạn chọn kết quả (8.2.0, isAutoDone_) là kết quả cuối như Hoàn thành. */
function bookingAnchors_(b) {
  var s = String(b.status);
  return s === 'COMPLETED' || s === 'STUDENT_ABSENT' || s === 'CANCELLED_LATE' || (s === 'TECH_ISSUE' && techFault_(b) === TECH_FAULT.STUDENT) || isAutoDone_(b);
}
/** Buổi lỗi phía trường: không trừ lượt, được bù ngày khi ngày bắt đầu đã khoá. */
function bookingCompensable_(b) {
  if (COMP_STATUSES_.indexOf(String(b.status)) !== -1) return true;
  return b.status === BOOKING_STATUS.TECH_ISSUE && techFault_(b) !== TECH_FAULT.STUDENT;
}
/** Buổi đã có kết quả cuối. Kỹ thuật mà admin chưa chọn lỗi: cuối khi đã quá techHours giờ (giữ mặc định lỗi tutor). */
function bookingFinal_(b, now, techHours) {
  if (b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.PENDING_REASSIGN || (b.status === BOOKING_STATUS.NOT_COMPLETED && !isAutoDone_(b))) return false;
  if (b.status === BOOKING_STATUS.TECH_ISSUE && !b.tech_decided_at) {
    var from = b.result_at ? new Date(b.result_at) : null;
    if (!from || isNaN(from.getTime())) from = slotEnd_(b.date, b.slot);
    return now.getTime() - from.getTime() >= Number(techHours) * 3600000;
  }
  return true;
}
function bySlotStart_(a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot); }

/**
 * Buổi làm mốc để khoá ngày bắt đầu: buổi làm mốc sớm nhất, và mọi buổi sớm hơn của gói đã có kết quả cuối.
 * Chưa đủ điều kiện thì trả null (chờ, ví dụ buổi 14/10 23:30 chưa xác nhận mà buổi 15/10 đã Hoàn thành).
 */
function pkgLockAnchor_(sp, bookings, now, techHours) {
  var mine = bookings.filter(function (b) { return String(b.sp_id) === String(sp.sp_id) && b.date instanceof Date; });
  var anchors = mine.filter(bookingAnchors_).sort(bySlotStart_);
  if (!anchors.length) return null;
  var a = anchors[0], at = slotStart_(a.date, a.slot).getTime();
  var waiting = mine.some(function (b) { return b !== a && slotStart_(b.date, b.slot).getTime() < at && !bookingFinal_(b, now, techHours); });
  return waiting ? null : a;
}

/**
 * Ngày đặt được đầu tiên F tính từ lúc now (BL48: kịp hạn đặt, không bảo đảm có giờ trống).
 * Luật 15:00 hôm trước: trước 15:00 là ngày mai, từ 15:00 là ngày kia. BOOKING_LEAD_HOURS > 0: ngày đầu còn giờ học cuối sau mốc đặt trước.
 */
function firstBookableDay_(now) {
  var t = toMidnight_(now), lead = bookingLeadHours_(), last = cfg_('SLOT_LAST');
  for (var i = 0; i < 4; i++) {
    var d = addDays_(t, i);
    if (lead < 0 ? now < bookingDeadline_(d) : now < bookingDeadlineFor_(d, last)) return d;
  }
  return addDays_(t, 2);
}

/** Bối cảnh tính gói, đọc CONFIG một lần. */
function compCtx_(now) {
  return { now: now, today: toMidnight_(now), F: firstBookableDay_(now), techHours: Number(cfg_('TECH_DECIDE_HOURS')),
    per: Number(cfg_('COMP_DAYS_PER_SESSION')), countedPer: Number(cfg_('COMP_DAYS_COUNTED')), trialPer: Number(cfg_('COMP_DAYS_TRIAL')), trialMax: Number(cfg_('COMP_TRIAL_MAX_DAYS')),
    reopenDays: Number(cfg_('COMP_REOPEN_DAYS')), noticeDays: Number(cfg_('EXPIRY_NOTICE_DAYS')) };
}

/**
 * 8.1.14, hàm thuần: buổi ctx.restart vừa được admin đổi kết quả có làm đổi buổi mốc của gói đã khoá theo buổi (LOCKED) không: chính buổi
 * mốc hết làm mốc, hoặc một buổi sớm hơn nay làm mốc. Không dời khi gói đã hết hạn quá COMP_REOPEN_DAYS hoặc một gói sau đã chạy, dù có nối đuôi hay không (hai gói sẽ
 * chồng nhau), hay khi gói này sẽ không còn ngày nào mà gói sau đang chờ nối vào hạn của nó.
 */
function pkgRestart_(sp, mine, ctx) {
  if (!ctx.restart || sp.start_source !== 'LOCKED' || !String(sp.start_booking_id || '') || !(sp.start_date_locked instanceof Date)) return false;
  var b = mine.filter(function (x) { return String(x.booking_id) === String(ctx.restart); })[0];
  if (!b || !(bookingAnchors_(b) ? b.date < sp.start_date_locked : String(sp.start_booking_id) === String(b.booking_id))) return false;
  if (ctx.nextStarted || ctx.laterRunning || (ctx.next && !mine.some(bookingDeducts_))) return false;
  return !(sp.status === PKG_STATUS.EXPIRED && (!(sp.end_date instanceof Date) || diffDays_(sp.end_date, ctx.today) > ctx.reopenDays));
}

/**
 * Hàm thuần: tính lại một gói theo ngày (chunk 5M). Không ghi gì; trả việc cần ghi.
 *   sp, def:   dòng STUDENT_PACKAGES và PACKAGES
 *   bookings:  BOOKINGS của học viên (lọc theo sp_id bên trong)
 *   ctx:       compCtx_ cộng thêm:
 *     next:        { end, dates } của gói QUEUED nối đuôi ngay sau gói này (để chặn rút bù đẩy buổi của gói sau ra ngoài hạn)
 *     nextStarted: gói nối đuôi đã bắt đầu chạy (không tự mở lại gói này)
 * Trả { patch (null nếu không đổi), bookings: [{ b, patch }], events: [{ type, b, days, blockers }], end, start, locked }
 *
 * Luật:
 *   1. Ngày bắt đầu tạm tính = buổi trừ lượt sớm nhất (như cũ). Khoá ở buổi làm mốc (pkgLockAnchor_); FIXED (nối đuôi, tự kích hoạt)
 *      coi như đã khoá. Khoá rồi không tự đổi; lấy lại từ start_date_locked (tự lành khi ô start_date bị sửa).
 *      NGOẠI LỆ DUY NHẤT (8.1.14, anh Chris chốt 24/12): admin đổi kết quả hay lỗi của buổi ctx.restart làm buổi mốc đổi (pkgRestart_)
 *      thì chọn lại buổi mốc, để ngày bắt đầu đúng như khi ghi đúng ngay từ đầu. Job và menu 1 không bao giờ truyền ctx.restart.
 *   2. Sau khi khoá: mỗi buổi lỗi phía trường có ngày học từ ngày bắt đầu trở đi được ghi comp_days MỘT lần
 *      (Trial: COMP_DAYS_TRIAL tới trần COMP_TRIAL_MAX_DAYS; gói có số buổi khác Trial COMP_DAYS_COUNTED, không trần; gói không giới hạn
 *      buổi COMP_DAYS_PER_SESSION), cộng phần để còn kịp đặt:
 *      hạn mới = max(hạn, F − 1) + số ngày. Buổi hết được bù (đổi lỗi kỹ thuật sang học viên) thì rút, trừ khi học viên đã đặt
 *      buổi trong phần ngày sắp bị rút (báo admin).
 *   3. Hạn = ngày bắt đầu + số ngày gói + suspended_days + comp_days + comp_days_admin − 1.
 *   4. Gói EXPIRED: buổi bù trong hạn gói, hết hạn chưa quá COMP_REOPEN_DAYS, gói sau chưa chạy: tự cộng và mở lại. Ngoài ra ghi 0 ngày,
 *      báo admin cộng tay (COMP_ON_EXPIRED). Hết hạn trước khi chốt ngày bắt đầu (D14): không mở lại, cũng báo admin; admin cộng
 *      tay (ctx.adminEdit) thì chốt ngày đang ghi.
 */
function pkgPlan_(sp, def, bookings, ctx) {
  var out = { patch: null, bookings: [], events: [], end: null, start: null, locked: false };
  if (def.type === 'SESSIONS') return out;
  var now = ctx.now, today = ctx.today, mine = bookings.filter(function (b) { return String(b.sp_id) === String(sp.sp_id) && b.date instanceof Date; });
  var src = String(sp.start_source || ''), want = {}, locked = src === 'LOCKED' || src === 'FIXED', start = null;
  var expired = sp.status === PKG_STATUS.EXPIRED;
  var limit = pkgSessionLimit_(sp, def), counted = limit > 0, trial = counted && String(sp.package_code) === 'TRIAL';
  // Số ngày của một buổi bù; used = số ngày Trial đã được bù (trần COMP_TRIAL_MAX_DAYS).
  var compBase = function (used) { return trial ? Math.max(0, Math.min(ctx.trialPer, ctx.trialMax - used)) : counted ? ctx.countedPer : ctx.per; };
  if (expired && !locked && ctx.adminEdit && sp.start_date instanceof Date) {
    // D14: admin cộng tay cho gói hết hạn trước khi chốt ngày bắt đầu: chốt ngay ngày đang ghi để hạn mới có hiệu lực.
    locked = true; src = 'LOCKED'; want.start_locked_at = now;
  }
  var restart = pkgRestart_(sp, mine, ctx);
  if (restart) { out.restarted = true; locked = false; want.start_date_locked = ''; want.start_locked_at = ''; want.start_booking_id = ''; }
  if (locked) start = sp.start_date_locked instanceof Date ? sp.start_date_locked : (sp.start_date instanceof Date ? sp.start_date : null);
  if (locked && !start) locked = false;   // dữ liệu hỏng (không còn ngày nào): tính như tạm
  if (!locked) {
    if (expired && !restart) {   // không tự mở lại; buổi lỗi phía trường chưa xét: ghi 0 ngày và báo admin MỘT lần (D14)
      mine.forEach(function (b) {
        if (hasCompValue_(b.comp_days) || !bookingCompensable_(b)) return;
        out.bookings.push({ b: b, patch: { comp_days: 0, comp_gap: 0 } });
        out.events.push({ type: 'COMP_ON_EXPIRED', b: b, days: compBase(0), unlocked: true });
      });
      return out;
    }
    var a = pkgLockAnchor_(sp, mine, now, ctx.techHours);
    if (a) { locked = true; start = toMidnight_(a.date); want.start_source = 'LOCKED'; want.start_date_locked = start; want.start_locked_at = now; want.start_booking_id = a.booking_id; }
  } else {
    want.start_source = src;
    if (!(sp.start_date_locked instanceof Date) || !sameDate_(sp.start_date_locked, start)) want.start_date_locked = start;
  }
  if (!locked) {
    // Trở về chưa chốt: ngày bù chỉ có sau khi chốt, nên bỏ hết; chốt lại thì tính lại từ đầu.
    if (restart) mine.forEach(function (b) {
      if (!hasCompValue_(b.comp_days)) return;
      out.bookings.push({ b: b, patch: { comp_days: '', comp_gap: '' } });
      if (intOr0_(b.comp_days) > 0) out.events.push({ type: 'COMP_RETRACTED', b: b, days: intOr0_(b.comp_days) });
    });
    var dates = mine.filter(bookingDeducts_).map(function (b) { return b.date; });
    if (!dates.length) {
      want = Object.assign(restart ? { start_date_locked: '', start_locked_at: '', start_booking_id: '', comp_days: 0 } : {},
        { status: PKG_STATUS.INACTIVE, start_date: '', end_date: '', start_source: pkgTentativeSource_(sp, false) });
      out.patch = pkgDiff_(sp, want);
      return out;
    }
    start = dates.reduce(function (x, y) { return y < x ? y : x; });
    want.start_source = pkgTentativeSource_(sp, true);
  }
  out.start = start; out.locked = locked;
  var susp = intOr0_(sp.suspended_days), compAdmin = intOr0_(sp.comp_days_admin);
  var resum = 0, baseUsed = 0;
  mine.forEach(function (b) { if (hasCompValue_(b.comp_days)) { resum += intOr0_(b.comp_days); baseUsed += intOr0_(b.comp_days) - intOr0_(b.comp_gap); } });
  // Gói đã hết hạn: buổi cũ có thể đã chuyển sang file lưu trữ, nên giữ tổng đã ghi và chỉ cộng trừ phần đổi lần này.
  var compSum = restart && !locked ? 0 : expired && hasCompValue_(sp.comp_days) ? intOr0_(sp.comp_days) : resum;
  var endOf = function () { return addDays_(start, Number(def.days || 0) + susp + compSum + compAdmin - 1); };
  // ctx.prevEnd: hạn trước lần admin sửa tay (ô end_date đã mang giá trị mới khi tính lại).
  var oldEnd = ctx.prevEnd instanceof Date ? ctx.prevEnd : (sp.end_date instanceof Date ? sp.end_date : null);
  if (locked) {
    var sorted = mine.slice().sort(bySlotStart_);
    // Rút trước (buổi hết được bù), rồi mới cộng (buổi mới được bù), theo thứ tự ngày học.
    sorted.forEach(function (b) {
      if (!hasCompValue_(b.comp_days) || (bookingCompensable_(b) && b.date >= start)) return;
      var d = intOr0_(b.comp_days);
      if (d > 0) {
        var newEnd = addDays_(endOf(), -d);
        var blockers = mine.filter(function (o) { return o !== b && bookingDeducts_(o) && o.date > newEnd; }).map(function (o) { return o.booking_id; });
        if (ctx.next) (ctx.next.dates || []).forEach(function (x) { if (x.date > addDays_(ctx.next.end, -d)) blockers.push(x.booking_id); });
        if (blockers.length) { out.events.push({ type: 'COMP_RETRACT_BLOCKED', b: b, days: d, blockers: blockers }); return; }
        compSum -= d; baseUsed -= d - intOr0_(b.comp_gap);
        out.events.push({ type: 'COMP_RETRACTED', b: b, days: d });
      }
      out.bookings.push({ b: b, patch: { comp_days: '', comp_gap: '' } });
    });
    // Chunk 5S: gói 10, 20 buổi được trả LƯỢT ở chính nó, nên gói sau đã chạy vẫn mở lại gói này (chỉ chuyển ngày là mất lượt).
    var nextStarted = ctx.nextStarted && !(counted && !trial);
    sorted.forEach(function (b) {
      if (hasCompValue_(b.comp_days) || !bookingCompensable_(b) || !(b.date >= start)) return;
      var base = compBase(baseUsed), cur = endOf();
      if (expired && (diffDays_(cur, today) > ctx.reopenDays || nextStarted || b.date > cur)) {
        out.bookings.push({ b: b, patch: { comp_days: 0, comp_gap: 0 } });
        // Soát 01/11 F: gói nối đuôi đã chạy (gia hạn bình thường) mà buổi bù trong hạn, chưa quá COMP_REOPEN_DAYS: ngày bù chuyển
        // sang gói sau (comp_days_admin của gói sau), để kết quả không phụ thuộc admin bấm trước hay sau 06:00.
        var toNext = nextStarted && base > 0 && !(diffDays_(cur, today) > ctx.reopenDays) && !(b.date > cur);
        out.events.push({ type: toNext ? 'COMP_TO_NEXT' : 'COMP_ON_EXPIRED', b: b, days: base });
        return;
      }
      var gap = 0, total = 0;
      if (base > 0) { var fm1 = addDays_(ctx.F, -1); gap = fm1 > cur ? diffDays_(cur, fm1) : 0; total = base + gap; }
      compSum += total; baseUsed += base;
      out.bookings.push({ b: b, patch: { comp_days: total, comp_gap: gap } });
      out.events.push({ type: total > 0 ? 'COMP_EXTENDED' : 'COMP_NO_DAYS', b: b, days: total });
    });
  }
  var end = endOf(), status = sp.status;
  // Trạng thái suy từ ngày (soát 01/11 G: ô status bị dán đè thì tự lành). dailyJob vẫn là nơi chuyển ACTIVE sang EXPIRED, QUEUED sang ACTIVE.
  // Soát vòng 2 (5): gói nối đuôi (FIXED) chưa tới ngày bắt đầu luôn là QUEUED, xét trước mọi luật khác (dán đè INACTIVE, EXPIRED).
  if (locked && src === 'FIXED' && start > today) status = PKG_STATUS.QUEUED;
  else if (!locked || status === PKG_STATUS.INACTIVE) status = PKG_STATUS.ACTIVE;
  else if (expired && end >= today) status = PKG_STATUS.ACTIVE;   // mở lại (bù, admin sửa hạn), hoặc EXPIRED bị dán đè lên gói còn hạn
  else if (!PKG_STATUS[status]) status = end < today && !ctx.suspended ? PKG_STATUS.EXPIRED : (src === 'FIXED' && start > today ? PKG_STATUS.QUEUED : PKG_STATUS.ACTIVE);
  else if (status === PKG_STATUS.ACTIVE && src === 'FIXED' && start > today) status = PKG_STATUS.QUEUED;
  want.status = status; want.start_date = start; want.end_date = end; want.comp_days = compSum;
  // 8.1.12: chỉ mở lại dấu nhắc hạn khi hạn mới còn từ EXPIRY_NOTICE_DAYS ngày (như cũ: nhắc lại đúng mốc). Hạn đổi nhưng vẫn trong
  // khoảng đã nhắc thì giữ dấu, không gửi thêm thư ngay sáng hôm sau (D19).
  if (oldEnd && !sameDate_(oldEnd, end) && sp.expiry_notice_at && diffDays_(ctx.today, end) >= ctx.noticeDays) want.expiry_notice_at = '';
  out.end = end;
  // Soát 01/11 D: ngày bắt đầu khoá sớm hơn (đổi lỗi kỹ thuật sang học viên trước khi khoá) làm buổi đã đặt rơi ra ngoài hạn: báo admin.
  var outside = mine.filter(function (b) { return (b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.PENDING_REASSIGN) && (b.date > end || b.date < start); });
  if (outside.length) out.events.push({ type: 'BOOKING_OUT_OF_RANGE', b: null, days: 0, blockers: outside.map(function (b) { return b.booking_id; }) });
  // Soát 01/11 E (plan mục 2.5): gói có số buổi vượt số lượt sau khi đổi lỗi kỹ thuật sang học viên: báo admin, không tự huỷ buổi nào.
  if (counted && spConsumingBookings_(sp, mine).length > limit) out.events.push({ type: 'TRIAL_OVER_LIMIT', b: null, days: spConsumingBookings_(sp, mine).length - limit });
  if (counted && out.events.some(function (e) { return e.type === 'COMP_NO_DAYS'; })) {
    var left = limit - spConsumingBookings_(sp, mine).length;
    if (left > 0 && end < ctx.F) out.events.push({ type: 'TRIAL_LEFT_UNUSED', b: null, days: left });
  }
  out.patch = pkgDiff_(sp, want);
  return out;
}
/** Chỉ các ô thật sự đổi. Ô ngày so theo ngày; số so theo giá trị; trống và 0 của comp_days coi như nhau. */
function pkgDiff_(sp, want) {
  var p = {}, n = 0;
  Object.keys(want).forEach(function (k) {
    var a = sp[k], b = want[k], same;
    if (k === 'start_locked_at') same = false;   // chỉ có trong want khi vừa khoá
    else if (a instanceof Date || b instanceof Date) same = a instanceof Date && b instanceof Date ? sameDate_(a, b) : !a && !b;
    else if (k === 'comp_days') same = intOr0_(a) === intOr0_(b);
    else same = String(a === null || a === undefined ? '' : a) === String(b === null || b === undefined ? '' : b);
    if (!same) { p[k] = b; n++; }
  });
  return n ? p : null;
}

/**
 * Gói QUEUED nối đuôi: gói trước đổi hạn từ oldEnd sang newEnd thì dời ngày bắt đầu (Q7). Trả bản sao gói đã dời, hoặc null.
 * Chỉ dời gói có start_date đúng bằng oldEnd + 1 (nối liền); gói đã chạy (ACTIVE) không dời.
 */
function pkgShiftQueued_(sp, oldEnd, newEnd) {
  if (sp.status !== PKG_STATUS.QUEUED || !(sp.start_date instanceof Date) || !oldEnd || !newEnd) return null;
  if (!sameDate_(addDays_(oldEnd, 1), sp.start_date)) return null;
  var d = diffDays_(oldEnd, newEnd);
  if (!d) return null;
  var copy = Object.assign({}, sp), s = addDays_(sp.start_date, d);
  copy.start_date = s; copy.start_date_locked = s;
  return copy;
}

// ── Chunk 5L: kiểm tab PACKAGES, admin thêm gói ──
var PKG_TYPES_ = ['DAYS', 'SESSIONS'];
var PKG_CODE_RE_ = /^[A-Z0-9_]{2,20}$/;

/**
 * 8.1.12 (D18): chữ hay số ở cột price_vnd → số nguyên đồng (hàm thuần). Nhận số, "1.500.000", "1,500,000", "1500000đ", "1 500 000 VND";
 * ô trống = 0. Sai dạng (chữ khác, số âm, số lẻ) trả NaN.
 */
function priceNumber_(v) {
  if (v === '' || v === null || v === undefined) return 0;
  if (typeof v === 'number') return v >= 0 && Math.floor(v) === v ? v : NaN;
  var s = String(v).replace(/[\s\u00a0]/g, '').replace(/(đ|₫|vnđ|vnd)$/i, '');
  if (s === '') return String(v).trim() === '' ? 0 : NaN;
  if (/^\d+$/.test(s)) return Number(s);
  return /^\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(s) ? Number(s.replace(/[.,]/g, '')) : NaN;
}
/**
 * Luật giá DUY NHẤT cho mọi nơi đọc price_vnd (D18, D21): như priceNumber_, thêm: giá lớn hơn 0 mà nhỏ hơn PRICE_MIN_VND là sai dạng,
 * vì Sheets đổi "850.000" (file kiểu Mỹ) hay "850,000" (file kiểu Việt) thành số 850 trước khi code đọc. Không tự nhân 1.000.
 */
function parsePrice_(v) {
  var n = priceNumber_(v);
  return n > 0 && n < priceMin_() ? NaN : n;
}
/** Mức giá tối thiểu. Số lớn hơn 0 mà dưới 1.000 là mức bị gõ có dấu ("10.000" đọc thành 10): dùng mặc định. 0 = tắt kiểm. */
function priceMin_() { var m = Number(cfg_('PRICE_MIN_VND')); return m > 0 && m < 1000 ? DEFAULTS_.PRICE_MIN_VND : m; }
/** Câu nói vì sao giá ở ô sai dạng (dùng cho menu 2 và toast). */
function priceProblem_(v) {
  var n = priceNumber_(v);
  return n > 0 && n < priceMin_()
    ? 'đang là ' + v + ', nhỏ hơn mức tối thiểu ' + priceMin_().toLocaleString('vi-VN') + 'đ (PRICE_MIN_VND): Sheets có thể đã hiểu "850.000" thành 850. Gõ số liền không dấu, ví dụ 850000'
    : 'đang ghi "' + v + '": phải là số đồng từ 0 trở lên, gõ số liền không dấu, ví dụ 850000';
}

/** Lỗi của một dòng gói (hàm thuần). Trả mảng câu lỗi, rỗng là hợp lệ. */
function packageRowErrors_(p) {
  var e = [], code = String(p.code || '').trim(), type = String(p.type || 'DAYS').trim().toUpperCase();
  var num = function (v) { return v === '' || v === null || v === undefined ? NaN : Number(v); };
  if (String(p.code || '') !== code) e.push('mã "' + p.code + '" có khoảng trắng thừa ở đầu hoặc cuối');
  if (!PKG_CODE_RE_.test(code)) e.push('mã "' + code + '" phải là 2 đến 20 ký tự A đến Z, 0 đến 9 hoặc _ (chữ in hoa, không dấu, không khoảng trắng)');
  if (!String(p.name || '').trim()) e.push('thiếu tên tiếng Việt (cột name)');
  if (PKG_TYPES_.indexOf(type) === -1) e.push('kiểu "' + p.type + '" phải là DAYS (theo ngày) hoặc SESSIONS (theo buổi)');
  if (type === 'DAYS' && !(Math.floor(num(p.days)) === num(p.days) && num(p.days) > 0)) e.push('gói theo ngày cần số ngày (cột days) là số nguyên lớn hơn 0');
  if (type === 'SESSIONS' && !(Math.floor(num(p.sessions)) === num(p.sessions) && num(p.sessions) > 0)) e.push('gói theo buổi cần số buổi (cột sessions) là số nguyên lớn hơn 0');
  if (p.sessions !== '' && p.sessions !== null && p.sessions !== undefined && !(num(p.sessions) >= 0)) e.push('số buổi (cột sessions) phải là số');
  if (isNaN(parsePrice_(p.price_vnd))) e.push('giá (cột price_vnd) ' + priceProblem_(p.price_vnd));
  return e;
}

/**
 * Kiểm cả tab PACKAGES (hàm thuần, menu 2). Mã trùng: phần đặt lịch dùng dòng CUỐI (pkgDefs_), menu 1 dùng dòng ĐẦU, nên
 * báo đỏ kèm dòng đang có hiệu lực. Trả { errors, warnings, duplicates: { code: [số hàng] } }.
 */
function packageIssues_(rows) {
  var errors = [], warnings = [], seen = {};
  rows.forEach(function (p) {
    var code = String(p.code || '').trim();
    (seen[code] = seen[code] || []).push(p._row);
    packageRowErrors_(p).forEach(function (m) { errors.push('PACKAGES dòng ' + p._row + ' (' + (code || 'trống') + '): ' + m); });
    var type = String(p.type || 'DAYS').trim().toUpperCase();
    if (code === 'TRIAL' && type === 'DAYS' && !(Number(p.sessions) > 0)) warnings.push('Gói TRIAL không có số buổi (cột sessions): học viên Trial đặt không giới hạn buổi trong hạn gói');
    if (coerceCfg_(p.active, true) && !String(p.name_en || '').trim()) warnings.push('Gói ' + code + ' chưa có tên tiếng Anh (cột name_en): trang tiếng Anh hiện tên tiếng Việt');
  });
  var dup = {};
  Object.keys(seen).forEach(function (c) {
    if (seen[c].length < 2) return;
    dup[c] = seen[c];
    errors.push('Mã gói ' + c + ' trùng ở các dòng ' + seen[c].join(', ') + ': đặt lịch dùng dòng ' + seen[c][seen[c].length - 1] + ', menu 1 dùng dòng ' + seen[c][0] + '. Xoá dòng thừa; trong lúc trùng, trang đăng ký không nhận gói này');
  });
  return { errors: errors, warnings: warnings, duplicates: dup };
}

/** Mã gói đang trùng hoặc dòng gói sai (không cho đăng ký). */
function brokenPackageCodes_() {
  var rows = table_('PACKAGES').all(), out = {}, seen = {};
  rows.forEach(function (p) { var c = String(p.code || '').trim(); seen[c] = (seen[c] || 0) + 1; if (packageRowErrors_(p).length) { out[c] = true; out[String(p.code)] = true; } });
  // Soát 5L L9: mã có khoảng trắng thừa: chặn cả mã gõ thừa lẫn mã sạch tới khi admin sửa.
  rows.forEach(function (p) { if (seen[String(p.code || '').trim()] > 1) out[String(p.code)] = true; });
  Object.keys(seen).forEach(function (c) { if (seen[c] > 1) out[c] = true; });
  return out;
}

/** Admin thêm gói (menu "Thêm gói"). o: { code, name, name_en, type, days, sessions, price_vnd, active }. */
function addPackage_(o, actor) {
  var row = { code: String(o.code || '').trim().toUpperCase(), name: String(o.name || '').trim().substring(0, 80), name_en: String(o.name_en || '').trim().substring(0, 80),
    type: String(o.type || 'DAYS').trim().toUpperCase(), days: o.days === '' || o.days === undefined ? '' : Number(o.days),
    sessions: o.sessions === '' || o.sessions === undefined ? '' : Number(o.sessions), price_vnd: o.price_vnd, active: o.active !== false };
  var price = parsePrice_(o.price_vnd);
  if (!isNaN(price)) row.price_vnd = price;
  if (row.type === 'SESSIONS' && row.days === '') row.days = '';
  var errs = packageRowErrors_(row);
  if (errs.length) return { ok: false, reason: REASONS.INVALID_INPUT, errors: errs };
  return withLock_(function () {
    var t = table_('PACKAGES');
    if (t.all().some(function (p) { return String(p.code).trim() === row.code; })) return { ok: false, reason: REASONS.INVALID_INPUT, errors: ['mã ' + row.code + ' đã có trong PACKAGES'] };
    t.insert(row);
    logActivity_(actor, 'PACKAGE_ADDED', 'PACKAGES', row.code, row);
    return { ok: true, code: row.code };
  });
}
