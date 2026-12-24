/**
 * Report.gs · Báo cáo tháng cho admin (v8, câu 25, 46, brief mục 7)
 *
 * Tab REPORT_MONTH là bảng kết quả do script ghi (admin chỉ xem), nên ghi thẳng giá trị thay vì công thức:
 * số liệu khớp đúng luật trong code, không lệch khi admin chèn cột ở tab khác.
 * REPORT_MONTH: buổi dạy và lương theo tutor, buổi đặc biệt từng buổi (8.1.11), doanh thu theo gói, số email mỗi ngày.
 * REPORT_PAYROLL (8.1.11): mọi buổi của tháng theo tutor để làm payslip, tự kiểm tổng với REPORT_MONTH (Payroll.gs).
 * 8.1.13: hai tab tự làm mới khi kết quả buổi đổi (reportAutoRefresh_): vài phút sau khi ghi kết quả trên web, mỗi giờ với sửa tay.
 * 8.1.12 (D17): menu 1 cũng dựng lại hai tab (giữ tháng đang hiện); đầu mỗi tutor có khối tóm tắt; định dạng tiền, màu, độ rộng cột, bộ lọc.
 */

/** Luật tính lương cho một buổi, dùng chung cho báo cáo tháng và trang tutor (tutorMonthStats_). t: bộ đếm của tutor. */
function countPayroll_(t, b, payStatuses) {
  if (!t) return;
  if (b.status === 'COMPLETED' || b.status === 'STUDENT_ABSENT' || b.status === 'TUTOR_ABSENT') t[b.status]++;
  // Chunk 5M: lương buổi kỹ thuật theo tech_fault: lỗi học viên, lỗi khách quan có lương; lỗi tutor (mặc định) không.
  if (b.status === 'TECH_ISSUE') { if (techFault_(b) !== TECH_FAULT.TUTOR) t.TECH_PAID++; else t.TECH_UNPAID++; }
  if (b.status === 'CANCELLED_LATE' && t.CANCELLED_LATE !== undefined) t.CANCELLED_LATE++;
  if (b.status === 'NOT_COMPLETED' && t.NOT_COMPLETED !== undefined) t.NOT_COMPLETED++;
  if (payStatuses.indexOf(b.status) !== -1) t.payable++;
}

function computeMonthReport_(year, month) {
  var from = new Date(year, month - 1, 1), to = new Date(year, month, 0);
  var inMonth = function (d) { return d && d >= from && d <= to; };
  var payStatuses = cfgList_('PAYROLL_STATUSES');
  var tutors = {};
  table_('USERS').filter(function (u) { return u.role === 'TUTOR'; }).forEach(function (u) {
    tutors[u.user_id] = { id: u.user_id, name: u.name, rate: Number(u.rate_vnd || 0), COMPLETED: 0, STUDENT_ABSENT: 0, TECH_PAID: 0, TECH_UNPAID: 0, TUTOR_ABSENT: 0, CANCELLED_LATE: 0, NOT_COMPLETED: 0, WAITING: 0, payable: 0 };
  });
  // Soát 5J L3: buổi đã bắt đầu mà tutor chưa chọn kết quả (tới 48 giờ) chưa vào lương: đếm riêng để admin không chốt lương sớm.
  var nowR = getNow_();
  table_('BOOKINGS').filter(function (b) { return inMonth(b.date); }).forEach(function (b) {
    countPayroll_(tutors[b.tutor_id], b, payStatuses);
    if (b.status === BOOKING_STATUS.CONFIRMED && tutors[b.tutor_id] && slotStart_(b.date, b.slot) <= nowR) tutors[b.tutor_id].WAITING++;
  });
  Object.keys(tutors).forEach(function (k) { tutors[k].payable += tutors[k].TECH_PAID; tutors[k].amount = tutors[k].payable * tutors[k].rate; });
  var revenue = {}, revenueTotal = 0, payCount = 0;
  table_('PAYMENTS').filter(function (p) { return p.date instanceof Date && toMidnight_(p.date) >= from && toMidnight_(p.date) <= to; }).forEach(function (p) {
    var r = revenue[p.package_code] = revenue[p.package_code] || { count: 0, total: 0 };
    r.count++; r.total += Number(p.amount_vnd || 0); revenueTotal += Number(p.amount_vnd || 0); payCount++;
  });
  var mails = {};
  table_('MAIL_LOG').filter(function (m) { return m.time instanceof Date && toMidnight_(m.time) >= from && toMidnight_(m.time) <= to; })
    .forEach(function (m) { var k = dateKey_(m.time); mails[k] = (mails[k] || 0) + 1; });
  // Chunk 5G: tháng có buổi đã chuyển sang file lưu trữ thì số buổi trong DB không đủ: đánh dấu để báo cáo ghi rõ.
  var cutMain = 0, cutMail = 0; try { cutMain = Number(props_().getProperty('ARCH_CUTOFF_MAIN') || 0); cutMail = Number(props_().getProperty('ARCH_CUTOFF_MAIL') || 0); } catch (e) { }
  return { year: year, month: month, tutors: tutors, revenue: revenue, revenueTotal: revenueTotal, paymentCount: payCount, mailsByDay: mails,
    archived: !!cutMain && from.getTime() < cutMain, mailArchived: !!cutMail && from.getTime() < cutMail };
}

/** Ô link tới đúng dòng buổi học. */
function reportBookingCell_(base, l) { return base && l.row ? '=HYPERLINK("' + base + '&range=A' + l.row + '","' + String(l.bookingId).replace(/"/g, '') + '")' : safeCellText_(l.bookingId); }
/** Ngày, giờ ghi dạng chữ (dấu nháy) để Sheets không đổi theo ngôn ngữ của file. */
function reportText_(v) { return v ? "'" + v : ''; }

var REPORT_MONEY_FORMAT_ = '#,##0"đ"';
var REPORT_STYLE_ = {
  title: { bold: true }, warn: { bg: '#f8d7da', fc: '#842029', bold: true }, head: { bg: '#141414', fc: '#ffffff', bold: true },
  tutor: { bg: '#cfe2f3', bold: true }, total: { bold: true, bg: '#f6f6f3' }, check: { bg: '#fff3cd' }, paid: { bg: '#d1e7dd' }, unpaid: { bg: '#e9ecef' }
};
var REPORT_OVERWRITE_NOTE_ = 'Tab này do hệ thống ghi và TỰ LÀM MỚI khi kết quả buổi đổi (vài phút tới một giờ; cần ngay: menu Báo cáo): chữ gõ trong bảng bị GHI ĐÈ. Ghi chú ở cột admin_note của buổi (tab BOOKINGS), hoặc ở cột trống bên phải bảng (giữ theo dòng khi làm mới cùng tháng).';

/** Gom các dòng của một tab báo cáo kèm kiểu trình bày. style: tên trong REPORT_STYLE_; money: các cột (từ 0) là tiền. */
function reportSheet_() {
  var out = { rows: [], styles: [] };
  out.add = function (row, style, money) { out.rows.push(row); out.styles.push({ style: REPORT_STYLE_[style] || {}, money: money || [] }); };
  return out;
}

/** Khoá của một dòng báo cáo để giữ ghi chú bên phải: mã buổi (kèm tutor), không có thì chữ cột đầu và cột ba. '' = dòng trống. */
function reportRowKey_(row) {
  var first = String(row[0] === undefined ? '' : row[0]), third = String(row[2] === undefined ? '' : row[2]);
  if (/^BK\d+$/.test(first)) return first;
  if (/^BK\d+$/.test(third)) return third + '|' + String(row[1]);
  return first ? first + (/^▸/.test(third) ? '|' + third : '') : '';
}
/**
 * Ghi chú admin gõ ở các cột bên phải bảng, theo khoá dòng. Chỉ giữ khi tab đang hiện đúng tháng sắp ghi (ô A1 giống nhau). Bề rộng bảng cũ
 * đọc từ dòng tiêu đề "Tutor" (bản trước 8.1.11 có 12 cột). Trả { khoá: [ô, ...] }.
 */
function reportSideNotes_(sh, title) {
  var out = {};
  if (sh.getLastRow() < 1 || String(sh.getRange(1, 1).getValue()) !== title) return out;
  var v = sh.getDataRange().getValues(), head = v.filter(function (r) { return r[0] === 'Tutor'; })[0], w = 0;
  if (!head) return out;
  while (w < head.length && head[w] !== '') w++;
  v.forEach(function (r) {
    var side = r.slice(w), key = reportRowKey_(r);
    if (key && r !== head && !out[key] && side.some(function (x) { return x !== ''; })) out[key] = side;
  });
  return out;
}

/** Ghi một tab báo cáo (xoá nội dung cũ, trả lại ghi chú bên phải). Tự thêm hàng khi thiếu. Chữ người dùng nhập đã qua safeCellText_. */
function writeReportTab_(name, rows, width) {
  var ss = dbSpreadsheet_(), sh = ss.getSheetByName(name) || ss.insertSheet(name);
  var data = rows.map(function (r) { var a = r.slice(); while (a.length < width) a.push(''); return a; });
  var notes = reportSideNotes_(sh, String(rows[0][0]));
  var filter = sh.getFilter();
  if (filter) filter.remove();   // clear() không bỏ bộ lọc; bộ lọc cũ che dòng và chặn tạo bộ lọc mới
  sh.clear();
  if (sh.getMaxRows() < data.length) sh.insertRowsAfter(sh.getMaxRows(), data.length - sh.getMaxRows());
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  sh.getRange(1, 1, data.length, width).setValues(data);
  var keys = Object.keys(notes);
  if (keys.length) {
    var now = sh.getRange(1, 1, data.length, width).getValues(), side = keys.reduce(function (n, k) { return Math.max(n, notes[k].length); }, 0);
    if (sh.getMaxColumns() < width + side) sh.insertColumnsAfter(sh.getMaxColumns(), width + side - sh.getMaxColumns());
    sh.getRange(1, width + 1, data.length, side).setValues(now.map(function (r) {
      var k = reportRowKey_(r), keep = (k && notes[k]) || [], a = [];
      if (k) delete notes[k];
      for (var i = 0; i < side; i++) a.push(typeof keep[i] === 'string' ? safeCellText_(keep[i]) : keep[i] === undefined ? '' : keep[i]);
      return a;
    }));
  }
  return sh;
}

/**
 * Trình bày tab báo cáo, mỗi thuộc tính một lệnh cho cả vùng (nhanh với nhiều dữ liệu). layout: { widths, wrap: [cột], frozen: số dòng
 * cố định, filter: dòng tiêu đề của bộ lọc }. Chỉ là định dạng: lỗi ở đây ghi log, số liệu đã ghi vẫn còn.
 */
function formatReportTab_(sh, page, width, layout) {
  try {
    var n = page.rows.length, range = sh.getRange(1, 1, n, width), cols = [];
    for (var c = 0; c < width; c++) cols.push(c);
    var grid = function (fn) { return page.styles.map(function (x) { return cols.map(function (c) { return fn(x, c); }); }); };
    range.setBackgrounds(grid(function (x) { return x.style.bg || '#ffffff'; }));
    range.setFontColors(grid(function (x) { return x.style.fc || '#141414'; }));
    range.setFontWeights(grid(function (x) { return x.style.bold ? 'bold' : 'normal'; }));
    range.setNumberFormats(grid(function (x, c) { return x.money.indexOf(c) !== -1 ? REPORT_MONEY_FORMAT_ : 'General'; }));
    layout.widths.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
    layout.wrap.forEach(function (c) { sh.getRange(1 + layout.frozen, c + 1, Math.max(1, n - layout.frozen), 1).setWrap(true); });
    sh.setFrozenRows(layout.frozen);
    if (layout.filter && n > layout.filter) sh.getRange(layout.filter, 1, n - layout.filter + 1, width).createFilter();
  } catch (e) { Logger.log('Trình bày tab ' + sh.getName() + ' lỗi: ' + e.message); }
}

var REPORT_SPECIAL_HEAD_ = ['Mã buổi', 'Ngày', 'Giờ', 'Học viên', 'Trạng thái', 'Loại lỗi', 'Tính lương', 'Số tiền (VND)', 'Lý do', 'Ai quyết', 'Lúc nào', 'Ghi chú admin'];
function reportSpecialRow_(base, l) {
  return [reportBookingCell_(base, l), reportText_(fmtDate_(l.date)), reportText_(l.slot), safeCellText_(l.studentName + ' (' + l.studentId + ')'), BOOKING_STATUS_VI[l.status] || l.status, l.faultVi,
    l.paid ? 'CÓ' : 'KHÔNG', l.amount, safeCellText_(l.reasonVi), safeCellText_(l.decidedBy), l.decidedAt ? reportText_(fmtDateTime_(l.decidedAt)) : '', safeCellText_(l.adminNote)];
}

/** Hàm thuần: buổi admin phải xem lại trước khi chốt lương (chưa rõ lỗi, chưa có kết quả, kết quả bị đổi, sửa tay, thiếu ghi nhận). */
var PAY_CHECK_FLAGS_ = ['NO_RESULT_RECORD', 'CHANGED', 'LEGACY_OVERRIDE', 'OVERRIDE_IGNORED', 'HAND_EDIT', 'CANCEL_PENDING', 'RETURNED'];
function payNeedsCheck_(l) {
  return l.fault === 'UNKNOWN' || l.reasonCode === 'NOT_COMPLETED' || l.flags.some(function (f) { return PAY_CHECK_FLAGS_.indexOf(f) !== -1; });
}

/** Khối tóm tắt đầu mỗi tutor: số buổi có lương theo loại, đơn giá, thành tiền, số buổi cần đối chiếu, buổi còn chờ kết quả. */
function payrollSummary_(page, name, id, list, rate) {
  var kinds = {}, order = [], units = 0, amount = 0, check = 0, waiting = 0;
  list.forEach(function (l) {
    if (payNeedsCheck_(l)) check++;
    if (l.reasonCode === 'WAITING_RESULT' || l.reasonCode === 'PENDING_REASSIGN') waiting++;
    if (!l.units) return;
    var label = (BOOKING_STATUS_VI[l.status] || l.status) + (l.status === BOOKING_STATUS.TECH_ISSUE && l.faultVi ? ' (lỗi: ' + l.faultVi.toLowerCase() + ')' : '');
    if (!kinds[label]) { kinds[label] = { units: 0, amount: 0 }; order.push(label); }
    kinds[label].units += l.units; kinds[label].amount += l.amount;
    units += l.units; amount += l.amount;
  });
  var row = function (label, n, money) { return [name, id, label, '', '', '', '', '', '', n, money === undefined ? '' : rate, money === undefined ? '' : money]; };
  page.add([name, id, '▸ TÓM TẮT: ' + name + ' (' + id + ')', '', '', '', '', '', '', 'Số buổi', 'Đơn giá', 'Thành tiền'], 'tutor');
  order.sort().forEach(function (k) { page.add(row('Có lương · ' + k, kinds[k].units, kinds[k].amount), '', [10, 11]); });
  page.add(row('Tổng buổi có lương', units, amount), 'total', [10, 11]);
  page.add(row('Buổi cần đối chiếu (dòng tô vàng)', check), check ? 'check' : '');
  page.add(row('Buổi còn chờ kết quả hoặc chờ đổi tutor', waiting), waiting ? 'warn' : '');
}

var PAYROLL_HEAD_ = ['Tutor', 'Mã tutor', 'Mã buổi', 'Ngày', 'Giờ', 'Học viên', 'Mã HV', 'Trạng thái', 'Loại lỗi', 'Tính lương', 'Đơn giá (VND)', 'Tiền (VND)', 'Lý do', 'Ai quyết', 'Lúc nào', 'Ghi chú admin', 'Cần đối chiếu'];
var PAYROLL_WIDTHS_ = [90, 65, 105, 85, 55, 130, 60, 130, 100, 75, 95, 110, 420, 90, 120, 180, 120];

/** Tab REPORT_PAYROLL: theo tutor, tóm tắt rồi mọi buổi của tháng; tổng từng tutor tự kiểm với bảng tổng (KHỚP hoặc LỆCH). */
function writePayrollTab_(rep, detail, head, base) {
  var W = PAYROLL_HEAD_.length, page = reportSheet_(), mismatch = [];
  head.forEach(function (h) { page.add(h.row, h.style); });
  var row = function (l) {
    return [safeCellText_(l.tutorName), l.tutorId, reportBookingCell_(base, l), reportText_(fmtDate_(l.date)), reportText_(l.slot), safeCellText_(l.studentName), l.studentId,
      (BOOKING_STATUS_VI[l.status] || l.status) + (l.former ? ' (tutor cũ)' : ''), l.faultVi, l.paid ? 'CÓ' : 'KHÔNG', l.rate, l.amount, safeCellText_(l.reasonVi), safeCellText_(l.decidedBy),
      l.decidedAt ? reportText_(fmtDateTime_(l.decidedAt)) : '', safeCellText_(l.adminNote), payNeedsCheck_(l) ? 'CẦN ĐỐI CHIẾU' : ''];
  };
  var lesson = function (l) { page.add(row(l), payNeedsCheck_(l) ? 'check' : l.paid ? 'paid' : 'unpaid', [10, 11]); };
  page.add(PAYROLL_HEAD_, 'head');
  var headRow = page.rows.length, byTutor = {};
  Object.keys(rep.tutors).forEach(function (k) { byTutor[k] = []; });
  detail.lines.forEach(function (l) { (byTutor[l.tutorId] = byTutor[l.tutorId] || []).push(l); });
  Object.keys(byTutor).sort().forEach(function (id) {
    var list = byTutor[id], t = rep.tutors[id], sum = detail.tutors[id] || { units: 0, amount: 0 };
    var name = safeCellText_(t ? t.name : list[0].tutorName);
    payrollSummary_(page, name, id, list, t ? t.rate : (list[0] || {}).rate || 0);
    list.forEach(lesson);
    var check = !t ? 'KHÔNG CÓ trong bảng tổng (USERS không còn vai trò TUTOR): trả lương thì tính tay' : sum.units === t.payable && sum.amount === t.amount ? 'KHỚP REPORT_MONTH' : 'LỆCH REPORT_MONTH (' + t.payable + ' buổi, ' + t.amount + ')';
    if (t && check.indexOf('LỆCH') === 0) mismatch.push(id);
    page.add(['TỔNG ' + (t ? t.name : id), id, '', '', '', '', '', '', '', sum.units, t ? t.rate : '', sum.amount, check], 'total', [10, 11]);
    page.add([]);
  });
  if (detail.prior.length) {
    page.add(['BUỔI THÁNG TRƯỚC ĐƯỢC GHI HOẶC ĐỔI KẾT QUẢ TRONG THÁNG NÀY (không cộng vào tổng tháng này; kiểm lại payslip đã làm)'], 'warn');
    page.add(PAYROLL_HEAD_, 'head');
    detail.prior.forEach(lesson);
  }
  var sh = writeReportTab_('REPORT_PAYROLL', page.rows, W);
  formatReportTab_(sh, page, W, { widths: PAYROLL_WIDTHS_, wrap: [12, 15], frozen: headRow, filter: headRow });
  return mismatch;
}

/** Tháng đang hiện trên tab báo cáo (ô A1 "... THÁNG mm/yyyy"), null khi chưa có báo cáo. */
function reportTabMonth_() {
  var ss = dbSpreadsheet_(), names = ['REPORT_PAYROLL', 'REPORT_MONTH'];
  for (var i = 0; i < names.length; i++) {
    var sh = ss.getSheetByName(names[i]);
    if (!sh || sh.getLastRow() < 1) continue;
    var m = String(sh.getRange(1, 1).getValue()).match(/THÁNG (0?[1-9]|1[0-2])\/(20\d\d)/);
    if (m) return { year: Number(m[2]), month: Number(m[1]) };
  }
  return null;
}
/** D17: tháng đang hiện, không đọc được thì tháng này. Trả { year, month }. */
function reportShownMonth_() {
  var now = getNow_();
  return reportTabMonth_() || { year: now.getFullYear(), month: now.getMonth() + 1 };
}

// ── 8.1.13: tự làm mới ──
var REPORT_DIRTY_KEY_ = 'report_dirty';
/** Có buổi vừa đổi: job 5 phút (calendarJob) kiểm báo cáo. Mất dấu thì hourlyJob vẫn kiểm mỗi giờ. */
function reportTouch_() { try { CacheService.getScriptCache().put(REPORT_DIRTY_KEY_, '1', 21600); } catch (e) { } }

/** Dấu của mọi dữ liệu làm đổi báo cáo tháng (buổi đã tới giờ học hoặc đã có kết quả, đơn giá, khoản thu). Buổi sắp tới không tính. */
function reportSignature_(year, month) {
  var from = new Date(year, month - 1, 1), to = new Date(year, month, 0), now = getNow_(), parts = [year + '-' + month];
  var time = function (v) { var t = v ? new Date(v).getTime() : 0; return isNaN(t) ? 0 : t; }, end = addDays_(to, 1).getTime();
  table_('BOOKINGS').all().forEach(function (b) {
    if (!(b.date instanceof Date)) return;
    var mine = b.date >= from && b.date <= to, late = b.date < from && time(b.result_at) >= from.getTime() && time(b.result_at) < end;
    if (!mine && !late) return;
    if (b.status === BOOKING_STATUS.CONFIRMED && slotStart_(b.date, b.slot) > now) return;
    parts.push([b.booking_id, b.tutor_id, b.student_id, b.date.getTime(), b.slot, b.status, time(b.result_at), b.result_by, b.tech_fault, time(b.tech_decided_at), b.payroll_override, b.cancel_reason, b.admin_note].join('|'));
  });
  table_('USERS').all().forEach(function (u) { if (u.role === 'TUTOR') parts.push([u.user_id, u.name, u.rate_vnd].join('|')); });
  table_('PAYMENTS').all().forEach(function (p) { if (p.date instanceof Date && p.date >= from && p.date.getTime() < end) parts.push([p.payment_id, p.package_code, p.amount_vnd].join('|')); });
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, parts.join('\n'), Utilities.Charset.UTF_8));
}

/** Dựng lại báo cáo đang hiện nếu dữ liệu đã đổi. Trả true khi có dựng. Chưa từng tạo báo cáo thì không tự tạo. Lỗi không làm hỏng job. */
function reportAutoRefresh_() {
  try {
    clearDbCache_();
    var m = reportTabMonth_();
    if (!m || props_().getProperty('REPORT_SIG') === reportSignature_(m.year, m.month)) return false;
    refreshReportMonth_(m.year, m.month);
    return true;
  } catch (e) { Logger.log('Tự làm mới báo cáo lỗi: ' + ((e && e.stack) || e)); return false; }
}
/** Từ calendarJob (5 phút): chỉ kiểm khi vừa có buổi đổi. */
function reportRefreshIfTouched_() {
  try { var c = CacheService.getScriptCache(); if (!c.get(REPORT_DIRTY_KEY_)) return false; c.remove(REPORT_DIRTY_KEY_); } catch (e) { return false; }
  return reportAutoRefresh_();
}

/** Menu 1 (D17): dựng lại hai tab báo cáo. Trả dòng thông báo; báo cáo hỏng không làm hỏng menu 1. */
function reportRebuildLine_() {
  try {
    clearDbCache_();
    var m = reportShownMonth_();
    refreshReportMonth_(m.year, m.month);
    return 'Dựng lại báo cáo tháng ' + pad2_(m.month) + '/' + m.year + ' (tab REPORT_MONTH, REPORT_PAYROLL)';
  } catch (e) {
    Logger.log('Dựng lại báo cáo lỗi: ' + ((e && e.stack) || e));
    return 'LƯU Ý: chưa dựng lại được báo cáo (' + ((e && e.message) || e) + '). Các bước khác đã xong; thử menu Báo cáo.';
  }
}

/** Ghi báo cáo tháng vào tab REPORT_MONTH và REPORT_PAYROLL. Mặc định tháng hiện tại. Chỉ đọc dữ liệu. */
function refreshReportMonth_(year, month) {
  var now = getNow_();
  year = year || now.getFullYear(); month = month || now.getMonth() + 1;
  var sig = reportSignature_(year, month), data = payrollFor_(year, month), rep = data.rep, detail = data.detail, W = 14, page = reportSheet_();
  var line = function (arr, style, money) { page.add(arr, style, money); };
  var base = rowLink_('BOOKINGS');
  var title = ['BÁO CÁO THÁNG ' + pad2_(month) + '/' + year, 'Cập nhật', reportText_(fmtDateTime_(now)), REPORT_OVERWRITE_NOTE_];
  var archived = rep.archived ? ['CHÚ Ý: buổi của tháng này đã chuyển (một phần) sang file lưu trữ "' + archiveFileName_(year) + '". Số dưới đây KHÔNG đủ; xem file lưu trữ.'] : [];
  var waiting = [], undecided = 0;
  detail.lines.forEach(function (l) { if (l.reasonCode === 'WAITING_RESULT' || l.reasonCode === 'PENDING_REASSIGN') waiting.push(l.bookingId + ' (' + l.tutorName + ')'); if (l.reasonCode === 'TECH_UNDECIDED') undecided++; });
  var warn = waiting.length || undecided ? ['CHƯA NÊN CHỐT LƯƠNG: ' + waiting.length + ' buổi chưa có kết quả hoặc chưa có tutor' +
    (waiting.length ? ' [' + waiting.slice(0, 20).join(', ') + (waiting.length > 20 ? ', và ' + (waiting.length - 20) + ' buổi nữa' : '') + ']' : '') + ', ' + undecided + ' buổi kỹ thuật chưa chọn lỗi.'] : [];
  var noRate = Object.keys(rep.tutors).filter(function (k) { return rep.tutors[k].payable && !(rep.tutors[k].rate > 0); }).map(function (k) { return rep.tutors[k].name + ' (' + k + ')'; });
  var rateWarn = noRate.length ? ['CHƯA CÓ ĐƠN GIÁ nên thành tiền là 0: ' + noRate.join(', ') + '. Điền cột rate_vnd ở tab USERS.'] : [];
  var cut = detail.minLog ? 'Nhật ký còn từ ' + fmtDate_(detail.minLog) + ': đổi tutor hoặc sửa trước ngày đó có thể không hiện đủ.' : '';
  line(title, 'title');
  line(warn, warn.length ? 'warn' : '');
  line(archived, archived.length ? 'warn' : '');
  if (rateWarn.length) line(rateWarn, 'warn');
  line(['Tutor', 'Hoàn thành', 'Vắng học viên', 'Kỹ thuật (tính lương)', 'Kỹ thuật (không tính)', 'Vắng tutor', 'Buổi tính lương', 'Đơn giá (VND)', 'Thành tiền (VND)', 'Huỷ muộn', 'Không hoàn thành', 'Đang chờ kết quả (tutor chưa xác nhận)', 'Dạy thay (có lương)', 'Mất do xin huỷ'], 'head');
  var sum = { payable: 0, amount: 0 };
  Object.keys(rep.tutors).sort().forEach(function (k) {
    var t = rep.tutors[k], d = detail.tutors[k] || { substitute: 0, lost: 0 };
    line([safeCellText_(t.name + ' (' + t.id + ')'), t.COMPLETED, t.STUDENT_ABSENT, t.TECH_PAID, t.TECH_UNPAID, t.TUTOR_ABSENT, t.payable, t.rate, t.amount, t.CANCELLED_LATE, t.NOT_COMPLETED, t.WAITING, d.substitute, d.lost],
      t.WAITING ? 'check' : '', [7, 8]);
    sum.payable += t.payable; sum.amount += t.amount;
  });
  line(['TỔNG', '', '', '', '', '', sum.payable, '', sum.amount], 'total', [8]);
  line([]);
  line(['Buổi đặc biệt (đối chiếu khi làm payslip; mọi buổi ở tab REPORT_PAYROLL)', '', '', '', '', '', '', '', cut], 'title');
  var special = detail.lines.filter(function (l) { return l.special; }), last = null;
  if (!special.length) line(['Không có.']);
  else line(REPORT_SPECIAL_HEAD_, 'head');
  special.forEach(function (l) {
    if (l.tutorId !== last) { last = l.tutorId; line([safeCellText_('▸ ' + l.tutorName + ' (' + l.tutorId + '): ' + detail.tutors[l.tutorId].special + ' buổi đặc biệt')], 'tutor'); }
    line(reportSpecialRow_(base, l), payNeedsCheck_(l) ? 'check' : l.paid ? 'paid' : 'unpaid', [7]);
  });
  if (detail.prior.length) {
    line([]);
    line(['Buổi tháng trước được ghi hoặc đổi kết quả trong tháng này (payslip cũ có thể sai; không cộng vào tổng tháng này)'], 'warn');
    line(['Tutor'].concat(REPORT_SPECIAL_HEAD_), 'head');
    detail.prior.forEach(function (l) { line([safeCellText_(l.tutorName + ' (' + l.tutorId + ')')].concat(reportSpecialRow_(base, l)), '', [8]); });
  }
  line([]);
  line(['Doanh thu theo gói', 'Số khoản', 'Tổng tiền (VND)'], 'head');
  Object.keys(rep.revenue).sort().forEach(function (k) { line([k, rep.revenue[k].count, rep.revenue[k].total], '', [2]); });
  line(['TỔNG', rep.paymentCount, rep.revenueTotal], 'total', [2]);
  line([]);
  line(['Email theo ngày', 'Số email'].concat(rep.mailArchived ? ['CHÚ Ý: MAIL_LOG tháng này đã chuyển (một phần) sang file lưu trữ, số dưới đây không đủ'] : []), 'head');
  Object.keys(rep.mailsByDay).sort().forEach(function (k) { line([reportText_(k), rep.mailsByDay[k]]); });

  var sh = writeReportTab_('REPORT_MONTH', page.rows, W);
  formatReportTab_(sh, page, W, { widths: [190, 95, 95, 130, 130, 130, 100, 110, 260, 110, 130, 170, 125, 110], wrap: [8], frozen: 1 });
  var mismatch = writePayrollTab_(rep, detail, [{ row: title, style: 'title' }, { row: warn, style: warn.length ? 'warn' : '' }, { row: archived, style: archived.length ? 'warn' : '' }, { row: [cut] }].concat(rateWarn.length ? [{ row: rateWarn, style: 'warn' }] : []), base);
  props_().setProperty('REPORT_SIG', sig);
  if (mismatch.length) mailAdminError_('Báo cáo lương lệch', 'REPORT_PAYROLL và REPORT_MONTH lệch nhau ở tutor ' + mismatch.join(', ') + ', tháng ' + month + '/' + year);
  return rep;
}
