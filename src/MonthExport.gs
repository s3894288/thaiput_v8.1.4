/**
 * MonthExport.gs · Xuất dữ liệu thô từng tháng (8.2.0, hợp đồng mục 4, D10)
 *
 * Mỗi tháng một file Sheets trong thư mục Export (CONFIG EXPORT_FOLDER_ID); xuất lại thì ghi đè đúng file đó (Script Property
 * EXPORT_MONTH_<môi trường>_<yyyy-mm>). Bốn tab phẳng BUOI_HOC, TUTOR, DOANH_THU, GOI_HOC: một dòng tiêu đề, ngày và số là giá trị
 * thật, không gộp ô, không màu, không công thức, để chép sang file khác dựng dashboard. Tổng khớp REPORT_MONTH (cùng hàm tính).
 */

/** Cột chữ (định dạng '@', để Sheets không đổi mã, giờ, chữ người dùng gõ thành số, giờ hay công thức). Cột khác: số hoặc ngày. */
var EXPORT_TEXT_ = 1, EXPORT_NUMBER_ = 0, EXPORT_DATE_ = 'yyyy-mm-dd', EXPORT_TIME_ = 'yyyy-mm-dd hh:mm';

/** Một tab: cột là [tên, loại, hàm lấy giá trị từ một dòng nguồn]. */
function exportTable_(name, cols, list) {
  return { name: name, head: cols.map(function (c) { return c[0]; }), types: cols.map(function (c) { return c[1]; }),
    rows: list.map(function (item) { return cols.map(function (c) { var v = c[2](item); return v === undefined || v === null ? '' : v; }); }) };
}

/** Dựng dữ liệu bốn tab của một tháng (chỉ đọc). Trả { tabs, archived }. */
function monthExportData_(year, month) {
  var data = payrollFor_(year, month), rep = data.rep, detail = data.detail, payStatuses = cfgList_('PAYROLL_STATUSES');
  var from = new Date(year, month - 1, 1), to = new Date(year, month, 0);
  var inMonth = function (d) { return d instanceof Date && toMidnight_(d) >= from && toMidnight_(d) <= to; };
  var users = {}; table_('USERS').all().forEach(function (u) { users[u.user_id] = u; });
  var name = function (id) { return users[id] ? users[id].name : ''; };
  var packages = table_('STUDENT_PACKAGES').all(), codeOf = {}; packages.forEach(function (sp) { codeOf[sp.sp_id] = sp.package_code; });
  var reason = {}; detail.lines.forEach(function (l) { if (!l.former) reason[l.bookingId] = l.reasonVi; });
  var time = function (v) { if (!v) return ''; var d = new Date(v); return isNaN(d.getTime()) ? '' : d; };

  var bookings = table_('BOOKINGS').all().filter(function (b) { return inMonth(b.date); })
    .sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot) || String(a.booking_id).localeCompare(String(b.booking_id)); });
  // Số buổi tính lương của từng buổi lấy từ chính countPayroll_ (cộng lại đúng bằng REPORT_MONTH).
  var units = function (b) { var c = { COMPLETED: 0, STUDENT_ABSENT: 0, TUTOR_ABSENT: 0, TECH_PAID: 0, TECH_UNPAID: 0, payable: 0 }; countPayroll_(rep.tutors[b.tutor_id] ? c : null, b, payStatuses); return c.payable + c.TECH_PAID; };
  var rate = function (b) { return rep.tutors[b.tutor_id] ? rep.tutors[b.tutor_id].rate : 0; };
  var field = function (key) { return function (x) { return x[key]; }; };
  var lessons = exportTable_('BUOI_HOC', [
    ['booking_id', EXPORT_TEXT_, field('booking_id')], ['date', EXPORT_DATE_, field('date')], ['slot', EXPORT_TEXT_, field('slot')],
    ['student_id', EXPORT_TEXT_, field('student_id')], ['student_name', EXPORT_TEXT_, function (b) { return name(b.student_id); }],
    ['tutor_id', EXPORT_TEXT_, field('tutor_id')], ['tutor_name', EXPORT_TEXT_, function (b) { return name(b.tutor_id); }],
    ['sp_id', EXPORT_TEXT_, field('sp_id')], ['package_code', EXPORT_TEXT_, function (b) { return codeOf[b.sp_id]; }],
    ['status', EXPORT_TEXT_, field('status')], ['status_label', EXPORT_TEXT_, function (b) { return bookingStatusLabel_(b); }],
    ['tech_fault', EXPORT_TEXT_, field('tech_fault')], ['student_report', EXPORT_TEXT_, field('student_report')], ['dispute', EXPORT_TEXT_, field('dispute')],
    ['payable_units', EXPORT_NUMBER_, units], ['rate_vnd', EXPORT_NUMBER_, rate], ['pay_vnd', EXPORT_NUMBER_, function (b) { return units(b) * rate(b); }],
    ['pay_reason', EXPORT_TEXT_, function (b) { return reason[b.booking_id]; }],
    ['created_at', EXPORT_TIME_, function (b) { return time(b.created_at); }], ['cancelled_at', EXPORT_TIME_, function (b) { return time(b.cancelled_at); }],
    ['result_at', EXPORT_TIME_, function (b) { return time(b.result_at); }], ['result_by', EXPORT_TEXT_, field('result_by')],
    ['admin_note', EXPORT_TEXT_, field('admin_note')]
  ], bookings);

  var count = function (key) { return function (t) { return t[key]; }; };
  var extra = function (key) { return function (t) { return detail.tutors[t.id] ? detail.tutors[t.id][key] : 0; }; };
  var tutors = exportTable_('TUTOR', [
    ['tutor_id', EXPORT_TEXT_, field('id')], ['tutor_name', EXPORT_TEXT_, field('name')], ['completed', EXPORT_NUMBER_, count('COMPLETED')],
    ['student_absent', EXPORT_NUMBER_, count('STUDENT_ABSENT')], ['tech_paid', EXPORT_NUMBER_, count('TECH_PAID')], ['tech_unpaid', EXPORT_NUMBER_, count('TECH_UNPAID')],
    ['tutor_absent', EXPORT_NUMBER_, count('TUTOR_ABSENT')], ['payable_units', EXPORT_NUMBER_, count('payable')], ['rate_vnd', EXPORT_NUMBER_, count('rate')],
    ['pay_vnd', EXPORT_NUMBER_, count('amount')], ['cancelled_late', EXPORT_NUMBER_, count('CANCELLED_LATE')], ['not_completed', EXPORT_NUMBER_, count('NOT_COMPLETED')],
    ['waiting_result', EXPORT_NUMBER_, count('WAITING')], ['substitute', EXPORT_NUMBER_, extra('substitute')], ['lost_by_request', EXPORT_NUMBER_, extra('lost')]
  ], Object.keys(rep.tutors).sort().map(function (id) { return rep.tutors[id]; }));

  var defs = pkgDefs_();
  var revenue = exportTable_('DOANH_THU', [
    ['payment_id', EXPORT_TEXT_, field('payment_id')], ['date', EXPORT_DATE_, field('date')], ['student_id', EXPORT_TEXT_, field('student_id')],
    ['student_name', EXPORT_TEXT_, function (p) { return name(p.student_id); }], ['package_code', EXPORT_TEXT_, field('package_code')],
    ['package_name', EXPORT_TEXT_, function (p) { return defs[p.package_code] ? defs[p.package_code].name : ''; }],
    ['amount_vnd', EXPORT_NUMBER_, function (p) { return Number(p.amount_vnd || 0); }], ['reg_id', EXPORT_TEXT_, field('reg_id')], ['recorded_by', EXPORT_TEXT_, field('recorded_by')]
  ], table_('PAYMENTS').all().filter(function (p) { return inMonth(p.date); }));

  // Gói liên quan tới tháng: mua trong tháng, còn hạn trong tháng, hoặc có buổi trong tháng.
  var lessonsBySp = {}; bookings.forEach(function (b) { if (b.sp_id && isConsuming_(b.status)) lessonsBySp[b.sp_id] = (lessonsBySp[b.sp_id] || 0) + 1; });
  var booked = {}; bookings.forEach(function (b) { booked[b.sp_id] = true; });
  var plans = exportTable_('GOI_HOC', [
    ['sp_id', EXPORT_TEXT_, field('sp_id')], ['student_id', EXPORT_TEXT_, field('student_id')], ['student_name', EXPORT_TEXT_, function (sp) { return name(sp.student_id); }],
    ['package_code', EXPORT_TEXT_, field('package_code')], ['status', EXPORT_TEXT_, field('status')], ['purchased_at', EXPORT_TIME_, function (sp) { return time(sp.purchased_at); }],
    ['start_date', EXPORT_DATE_, field('start_date')], ['end_date', EXPORT_DATE_, field('end_date')],
    ['sessions_total', EXPORT_NUMBER_, function (sp) { return sp.sessions_total === '' ? '' : Number(sp.sessions_total); }],
    ['lessons_counted_in_month', EXPORT_NUMBER_, function (sp) { return lessonsBySp[sp.sp_id] || 0; }],
    ['comp_days', EXPORT_NUMBER_, function (sp) { return Number(sp.comp_days || 0); }], ['comp_days_admin', EXPORT_NUMBER_, function (sp) { return Number(sp.comp_days_admin || 0); }]
  ], packages.filter(function (sp) {
    return booked[sp.sp_id] || inMonth(time(sp.purchased_at)) ||
      (sp.start_date instanceof Date && sp.end_date instanceof Date && sp.start_date <= to && sp.end_date >= from);
  }));
  return { tabs: [lessons, tutors, revenue, plans], archived: rep.archived };
}

/** File của một tháng: mở lại file đã tạo (còn và không ở thùng rác), không thì tạo mới trong thư mục Export. Gọi trong withLock_. */
function monthExportFile_(monthKey) {
  var key = 'EXPORT_MONTH_' + getEnv_() + '_' + monthKey, id = props_().getProperty(key);
  if (id) {
    try { if (!DriveApp.getFileById(id).isTrashed()) return SpreadsheetApp.openById(id); }
    catch (e) { Logger.log('File xuất ' + monthKey + ' không mở được, tạo file mới: ' + e.message); }
  }
  var folder = DriveApp.getFolderById(cfg_('EXPORT_FOLDER_ID'));
  var ss = SpreadsheetApp.create('THAIPUT · Dữ liệu tháng ' + monthKey + ' · ' + getEnv_());
  try { ss.setSpreadsheetTimeZone(APP.TIMEZONE); } catch (e) { }
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  props_().setProperty(key, ss.getId());
  return ss;
}

/** Ghi đè một tab: một dòng tiêu đề rồi dữ liệu. */
function writeExportTab_(ss, t) {
  var sh = ss.getSheetByName(t.name) || ss.insertSheet(t.name), n = t.rows.length, width = t.head.length;
  sh.clear();
  if (sh.getMaxRows() < n + 1) sh.insertRowsAfter(sh.getMaxRows(), n + 1 - sh.getMaxRows());
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  if (n) t.types.forEach(function (type, i) {
    if (type !== EXPORT_NUMBER_) sh.getRange(2, i + 1, n, 1).setNumberFormat(type === EXPORT_TEXT_ ? '@' : type);
  });
  sh.getRange(1, 1, n + 1, width).setValues([t.head].concat(t.rows));
  sh.setFrozenRows(1);
}

/** Xuất một tháng 'yyyy-mm' (trống: tháng này). Trả { ok, data: { url, name }, archived }. */
function exportMonth_(monthKey, actor) {
  var m = String(monthKey || dateKey_(getNow_()).substring(0, 7)).match(/^(20\d\d)-(0[1-9]|1[0-2])$/);
  if (!m) return { ok: false, reason: REASONS.INVALID_INPUT };
  var data = monthExportData_(Number(m[1]), Number(m[2]));
  var out = withLock_(function () {
    var ss = monthExportFile_(m[0]);
    data.tabs.forEach(function (t) { writeExportTab_(ss, t); });
    // Tab trống Google tạo sẵn trong file mới.
    var blank = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
    if (blank && blank.getLastRow() === 0) ss.deleteSheet(blank);
    logActivity_(actor, 'MONTH_EXPORTED', 'DRIVE', m[0], ss.getId());
    return { url: ss.getUrl(), name: ss.getName() };
  });
  return { ok: true, data: out, archived: data.archived };
}

/** month: 'yyyy-mm'. data: { url, name } của file vừa xuất. */
function apiAdminExportMonth(token, month, rid) {
  return apiWrap_('apiAdminExportMonth', function () {
    var u = requireRole_(token, 'ADMIN');
    return idem_(u.user_id + '|exportMonth', rid, function () {
      var r = exportMonth_(str_(month), u.email);
      return r.ok ? { ok: true, data: r.data } : r;
    });
  });
}

function menuExportMonth_(e, monthsBack) {
  var key = dateKey_(monthStartBack_(getNow_(), monthsBack)).substring(0, 7), r = exportMonth_(key, adminActor_(e));
  alert_('Đã xuất dữ liệu tháng ' + key + ' vào file "' + r.data.name + '" (thư mục Export):\n' + r.data.url +
    (r.archived ? '\n\nCHÚ Ý: buổi của tháng này đã chuyển (một phần) sang file lưu trữ, số trong file KHÔNG đủ.' : ''));
  return r;
}
function menuExportThisMonth(e) { requireOperator_(e); return menuExportMonth_(e, 0); }
function menuExportLastMonth(e) { requireOperator_(e); return menuExportMonth_(e, 1); }
