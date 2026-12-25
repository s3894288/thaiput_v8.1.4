/**
 * RowHide.gs · Ẩn (không xoá) dòng cũ trong các tab lớn (8.2.0, DECISIONS D8)
 *
 * BOOKINGS: đang hiện đủ HIDE_BOOKINGS_AT dòng thì ẩn HIDE_BOOKINGS_COUNT dòng đầu (tính từ trên xuống).
 * AVAILABILITY, NOTIFICATIONS, ACTIVITY_LOG, AUTH, MAIL_LOG, RELEASE_LOG: ẩn dòng của các tháng trước tháng hiện tại.
 * Dòng còn việc chờ (hidePending_) không bao giờ bị ẩn; đang ẩn mà sinh việc chờ thì hiện lại.
 *
 * Code đọc dữ liệu không bị ảnh hưởng (getValues đọc cả hàng ẩn). Dải hàng hệ thống đã ẩn ghi ở Script Property HIDDEN_<môi trường>_<tab>,
 * nên lượt sau không gọi lại hideRows cho hàng cũ, không phải hỏi Sheets từng hàng, và hàng admin tự bỏ ẩn được để nguyên.
 * purgeRows_ (Db.gs) dời nội dung lên trên mà hàng ẩn thì đứng yên theo vị trí: rowsShowFrom_ hiện lại phần bị dời, lượt sau ẩn lại.
 */

var HIDE_MONTH_COL_ = { AVAILABILITY: 'date', NOTIFICATIONS: 'time', ACTIVITY_LOG: 'time', AUTH: 'created_at', MAIL_LOG: 'time', RELEASE_LOG: 'at' };
/** Script Property tối đa 9 KB: dải không ghi được thì lượt sau ẩn lại (hideRows trên hàng đã ẩn không đổi gì). */
var HIDE_STATE_MAX_ = 8000;

/** Hàm thuần: dòng còn việc chờ xử lý. Tab không có luật: không có việc chờ. */
function hidePending_(tab, r) {
  if (tab === 'BOOKINGS') {
    var st = String(r.status || '');
    if (!st || st === BOOKING_STATUS.CONFIRMED || st === BOOKING_STATUS.PENDING_REASSIGN) return true;
    if (r.dispute === DISPUTE.OPEN || String(r.cal_state || '') === CAL_STATE.CANCEL_PENDING) return true;
    if (adminHandled_(r)) return false;
    if (String(r.admin_action || '').trim()) return true;
    if (st === BOOKING_STATUS.NOT_COMPLETED) return !isAutoDone_(r);
    return st === BOOKING_STATUS.TECH_ISSUE && !r.tech_decided_at;
  }
  if (tab === 'AVAILABILITY') return r.status === AVAIL_STATUS.CANCEL_PENDING || r.admin_decision === TUTOR_CANCEL_DECISION.PENDING;
  if (tab === 'NOTIFICATIONS') return !isRead_(r) && r.level !== NOTIFY_LEVEL.INFO;
  return false;
}

/** Hàm thuần: [2,3,4,9] thành [[2,4],[9,9]] (rows đã sắp tăng dần). */
function rowRanges_(rows) {
  var out = [];
  rows.forEach(function (r) {
    var last = out[out.length - 1];
    if (last && last[1] === r - 1) last[1] = r; else out.push([r, r]);
  });
  return out;
}
function hideStateKey_(tab) { return 'HIDDEN_' + getEnv_() + '_' + tab; }
/** Các hàng hệ thống đã ẩn của tab: { số hàng: true }. */
function hiddenRows_(tab) {
  var out = {};
  String(props_().getProperty(hideStateKey_(tab)) || '').split(',').forEach(function (part) {
    var m = part.match(/^(\d+)-(\d+)$/);
    if (m) for (var r = Number(m[1]); r <= Number(m[2]); r++) out[r] = true;
  });
  return out;
}
function saveHiddenRows_(tab, set) {
  var text = rowRanges_(Object.keys(set).map(Number).sort(function (a, b) { return a - b; })).map(function (x) { return x[0] + '-' + x[1]; }).join(',');
  if (text.length > HIDE_STATE_MAX_) text = text.substring(0, text.lastIndexOf(',', HIDE_STATE_MAX_));
  if (text) props_().setProperty(hideStateKey_(tab), text); else props_().deleteProperty(hideStateKey_(tab));
}

/** Từ hàng `from` trở xuống: hiện lại các hàng hệ thống đã ẩn (nội dung sắp bị dời). Gọi trong withLock_, trước khi ghi. */
function rowsShowFrom_(tab, sheet, from) {
  var set = hiddenRows_(tab), rows = Object.keys(set).map(Number).filter(function (r) { return r >= from; });
  if (!rows.length) return;
  var end = Math.min(sheet.getMaxRows(), Math.max.apply(null, rows));
  if (end >= from) sheet.showRows(from, end - from + 1);
  rows.forEach(function (r) { delete set[r]; });
  saveHiddenRows_(tab, set);
}

/** Ẩn một tab. Trả số hàng vừa ẩn. */
function hideTabRows_(tab, now) {
  var sh = dbSpreadsheet_().getSheetByName(tab);
  if (!sh) return 0;
  var last = sh.getLastRow(), dateCol = HIDE_MONTH_COL_[tab];
  if (last < 2) return 0;
  var width = sh.getLastColumn(), header = sh.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h).trim(); });
  // Nhật ký, email, AUTH, RELEASE_LOG không có việc chờ: chỉ đọc cột ngày (các tab này dài).
  var onlyDate = !!dateCol && tab !== 'AVAILABILITY' && tab !== 'NOTIFICATIONS';
  if (onlyDate && header.indexOf(dateCol) === -1) return 0;
  var first = onlyDate ? header.indexOf(dateCol) + 1 : 1, names = onlyDate ? [dateCol] : header;
  var rows = sh.getRange(2, first, last - 1, names.length).getValues().map(function (line, i) {
    var o = { _row: i + 2, _empty: line.every(function (v) { return v === '' || v === false; }) };
    names.forEach(function (n, j) { o[n] = line[j]; });
    return o;
  }).filter(function (o) { return !o._empty; });

  var hidden = hiddenRows_(tab), shown = [], pick = [];
  rows.forEach(function (r) { if (hidden[r._row] && hidePending_(tab, r)) shown.push(r._row); });
  shown.forEach(function (r) { delete hidden[r]; });
  var free = function (r) { return !hidden[r._row] && !hidePending_(tab, r); };
  if (dateCol) {
    var monthStart = monthStartBack_(now, 0);
    pick = rows.filter(function (r) { var d = r[dateCol] ? new Date(r[dateCol]) : null; return !!d && d < monthStart && free(r); });
  } else {
    var at = Number(cfg_('HIDE_BOOKINGS_AT')), count = Number(cfg_('HIDE_BOOKINGS_COUNT'));
    var visible = rows.filter(function (r) { return !hidden[r._row]; }).length, candidates = rows.filter(free);
    while (at > 0 && count > 0 && visible >= at && pick.length < candidates.length) {
      var batch = candidates.slice(pick.length, pick.length + count);
      pick = pick.concat(batch); visible -= batch.length;
    }
  }
  var list = pick.map(function (r) { return r._row; });
  // Google không cho ẩn hết mọi hàng ngoài hàng tiêu đề.
  if (list.length && list.length + Object.keys(hidden).length >= sh.getMaxRows() - 1) list.pop();
  rowRanges_(shown).forEach(function (x) { sh.showRows(x[0], x[1] - x[0] + 1); });
  rowRanges_(list).forEach(function (x) { sh.hideRows(x[0], x[1] - x[0] + 1); });
  if (list.length || shown.length) { list.forEach(function (r) { hidden[r] = true; }); saveHiddenRows_(tab, hidden); }
  return list.length;
}

/** Job mỗi giờ, trong withLock_. Một tab lỗi không chặn tab khác (lỗi đầu tiên được ném lại để job báo admin). Trả số dòng vừa ẩn. */
function hideOldRowsInLock_(now) {
  flushDb_();
  var n = 0, failed = null;
  ['BOOKINGS'].concat(Object.keys(HIDE_MONTH_COL_)).forEach(function (tab) {
    try { n += hideTabRows_(tab, now); } catch (e) { failed = failed || e; Logger.log('Ẩn dòng tab ' + tab + ' lỗi: ' + e.message); }
  });
  if (failed) throw failed;
  return n;
}
