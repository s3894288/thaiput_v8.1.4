/**
 * Report.gs · Báo cáo tháng cho admin (v8, câu 25, 46, brief mục 7)
 *
 * Tab REPORT_MONTH là bảng kết quả do script ghi (admin chỉ xem), nên ghi thẳng giá trị thay vì công thức:
 * số liệu khớp đúng luật trong code, không lệch khi admin chèn cột ở tab khác.
 * REPORT_MONTH: buổi dạy và lương theo tutor, buổi đặc biệt từng buổi (8.1.11), doanh thu theo gói, số email mỗi ngày.
 * REPORT_PAYROLL (8.1.11): mọi buổi của tháng theo tutor để làm payslip, tự kiểm tổng với REPORT_MONTH (Payroll.gs).
 * 8.1.13: hai tab tự làm mới khi kết quả buổi đổi (reportAutoRefresh_): vài phút sau khi ghi kết quả trên web, mỗi giờ với
 * mọi thay đổi khác (so nội dung dựng ra với lần ghi trước, nên không sót loại dữ liệu nào). Ghi chú của admin ở cột bên phải được giữ theo dòng.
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
  // 8.2.0: đang tranh chấp thì tạm giữ lương.
  if (payStatuses.indexOf(b.status) !== -1 && b.dispute !== DISPUTE.OPEN) t.payable++;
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
var REPORT_OVERWRITE_NOTE_ = 'Tab này do hệ thống ghi và TỰ LÀM MỚI khi kết quả buổi đổi (vài phút tới một giờ; cần ngay: menu Báo cáo): chữ gõ trong bảng bị GHI ĐÈ. Chỉ ghi chú ở cột "Ghi chú của admin" bên phải bảng (giữ theo dòng, tới khi đổi sang tháng khác; công thức thành số), hoặc cột admin_note của buổi (tab BOOKINGS).';
var REPORT_NOTE_HEAD_ = 'Ghi chú của admin';
var REPORT_LOST_TITLE_ = 'GHI CHÚ ADMIN CỦA DÒNG KHÔNG CÒN TRONG BÁO CÁO (xoá ô ghi chú là dòng này mất ở lần làm mới sau)';

/** Gom các dòng của một tab báo cáo kèm kiểu trình bày. style: tên trong REPORT_STYLE_; money: các cột (từ 0) là tiền. */
function reportSheet_() {
  var out = { rows: [], styles: [], loud: [] };
  // quiet: dòng đổi mà không cần làm mới tab ngay (buổi sắp tới, số email, giờ cập nhật).
  out.add = function (row, style, money, quiet) { out.rows.push(row); out.styles.push({ style: REPORT_STYLE_[style] || {}, money: money || [] }); if (!quiet) out.loud.push(row); };
  return out;
}

/**
 * Hàm thuần: khoá từng dòng của tab báo cáo, để ghi chú bên phải theo đúng dòng khi làm mới. Khoá gồm mục (bảng tổng, buổi đặc biệt, buổi
 * tháng trước, doanh thu, email) và nhãn dòng (mã buổi kèm tutor, hoặc chữ đầu dòng), nên hai dòng cùng tên ở hai mục không lẫn nhau.
 * Trả mảng cùng số phần tử với rows: '' = dòng trống, 'LOST' = dòng thuộc mục ghi chú của dòng đã mất.
 */
function reportRowKeys_(rows) {
  var section = 'TOP', sub = '', seen = {};
  return rows.map(function (r) {
    var cell = function (i) { return String(r[i] === undefined || r[i] === null ? '' : r[i]).replace(/^'/, ''); }, first = cell(0);
    if (first === REPORT_LOST_TITLE_) { section = 'LOST'; return ''; }
    if (section === 'LOST') return first ? 'LOST' : '';
    if (/^Buổi đặc biệt \(/.test(first)) { section = 'SPECIAL'; sub = ''; }
    else if (/^(Buổi tháng trước|BUỔI THÁNG TRƯỚC) /.test(first)) section = 'PRIOR';
    else if (first === 'Doanh thu theo gói') section = 'REVENUE';
    else if (first === 'Email theo ngày') section = 'MAIL';
    else if (first === 'Tutor' && section === 'TOP') section = 'MAIN';
    if (section === 'SPECIAL' && /^▸/.test(first)) sub = first.replace(/:[^:]*$/, '');
    if (!first) return '';
    var code = [0, 1, 2].map(cell).join(' ').match(/BK\d+/), label;
    if (code) label = code[0] + ' · ' + (section === 'SPECIAL' ? sub : first);
    else if (section === 'TOP') label = first.substring(0, 14);
    else label = (section === 'SPECIAL' ? first.replace(/:[^:]*$/, '') : first) + (typeof r[2] === 'string' && r[2] ? ' · ' + cell(2) : '');
    var tutor = /^T\d+$/.test(cell(1)) ? ' (' + cell(1) + ')' : '';   // REPORT_PAYROLL: hai tutor trùng tên không chung khoá
    var key = section + '|' + label + tutor;
    seen[key] = (seen[key] || 0) + 1;
    return seen[key] > 1 ? key + '#' + seen[key] : key;
  });
}
/** Tên cột của mọi bản đã phát hành: để biết bảng cũ rộng tới đâu (bản trước 8.1.13 chưa có cột "Ghi chú của admin"). */
var REPORT_OLD_HEADS_ = ['Chờ tutor chọn kết quả'];
/**
 * Ghi chú admin đã gõ từ cột ngay sau bảng trở đi. Chỉ khi tab đang hiện đúng tháng sắp ghi. Trả { rows: { khoá: [ô, ...] }, lost: [[nhãn, ô, ...]] };
 * lost là ghi chú của các dòng đã mất từ những lần trước, còn giữ ở cuối tab.
 */
function reportSideNotes_(sh, title, heads) {
  var out = { rows: {}, lost: [] };
  if (sh.getLastRow() < 1 || String(sh.getRange(1, 1).getValue()) !== title) return out;
  var v = sh.getDataRange().getValues(), at = -1, known = heads.concat(REPORT_OLD_HEADS_);
  v.some(function (r, i) { if (r[0] === 'Tutor') { at = i; return true; } return false; });
  if (at === -1) return out;
  var w = v[at].map(function (x) { return String(x).indexOf(REPORT_NOTE_HEAD_) === 0; }).indexOf(true);
  if (w === -1) { w = 0; while (w < v[at].length && known.indexOf(String(v[at][w])) !== -1) w++; }
  reportRowKeys_(v).forEach(function (key, i) {
    var side = v[i].slice(w);
    if (i === at) side = [String(side[0]).replace(REPORT_NOTE_HEAD_, '').replace(/^: /, '')].concat(side.slice(1));   // tiêu đề admin tự gõ nối sau tên cột
    if (!side.some(function (x) { return x !== ''; })) return;
    if (key === 'LOST') out.lost.push([String(v[i][0])].concat(side));
    else if (key) out.rows[key] = side;
    else out.lost.push(['(dòng trống)'].concat(side));
  });
  return out;
}

/**
 * Ghi một tab báo cáo. Ghi ĐÈ một lần cả bảng lẫn ghi chú rồi mới dọn phần thừa: hỏng giữa chừng thì nội dung cũ và ghi chú còn nguyên.
 * Ghi chú của dòng không còn trong báo cáo được chuyển xuống mục REPORT_LOST_TITLE_ ở cuối tab. Chữ người dùng nhập đã qua safeCellText_.
 */
function writeReportTab_(name, page, width, heads) {
  var ss = dbSpreadsheet_(), sh = ss.getSheetByName(name) || ss.insertSheet(name), rows = page.rows;
  var notes = reportSideNotes_(sh, String(rows[0][0]), heads), clean = function (x) { return typeof x === 'string' ? safeCellText_(x) : x === undefined ? '' : x; };
  var keys = reportRowKeys_(rows), side = rows.map(function (r, i) { var k = keys[i], x = (k && notes.rows[k]) || []; if (k) delete notes.rows[k]; return x; });
  var lost = notes.lost.concat(Object.keys(notes.rows).map(function (k) { return [k.replace(/^[A-Z]+\|/, '')].concat(notes.rows[k]); }));
  if (lost.length) {
    page.add([]); side.push([]);
    page.add([REPORT_LOST_TITLE_], 'warn'); side.push([]);
    lost.forEach(function (x) { page.add([safeCellText_(x[0])]); side.push(x.slice(1)); });
  }
  var headAt = rows.map(function (r) { return r[0]; }).indexOf('Tutor');
  // Phủ hết các cột đang có chữ: ghi chú tháng cũ ở cột xa không được sót lại cạnh dòng của tháng mới.
  var extra = side.reduce(function (n, x) { return Math.max(n, x.length); }, Math.max(1, sh.getLastColumn() - width)), total = width + extra;
  var data = rows.map(function (r, i) {
    var a = r.slice(); while (a.length < width) a.push('');
    for (var j = 0; j < extra; j++) a.push(clean(side[i][j]));
    if (i === headAt) a[width] = REPORT_NOTE_HEAD_ + (side[i][0] ? ': ' + side[i][0] : '');
    return a;
  });
  if (sh.getMaxRows() < data.length) sh.insertRowsAfter(sh.getMaxRows(), data.length - sh.getMaxRows());
  if (sh.getMaxColumns() < total) sh.insertColumnsAfter(sh.getMaxColumns(), total - sh.getMaxColumns());
  var before = sh.getLastRow();
  sh.getRange(1, 1, data.length, total).setValues(data);
  if (before > data.length) sh.getRange(data.length + 1, 1, before - data.length, sh.getMaxColumns()).clear();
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
    sh.setColumnWidth(width + 1, 240);
    if (layout.filter && n > layout.filter) {
      // Bộ lọc cũ không theo số dòng mới nên phải tạo lại; tiêu chí admin đang lọc được đặt lại.
      var old = sh.getFilter(), keep = [];
      if (old) { cols.forEach(function (c) { keep.push(old.getColumnFilterCriteria(c + 1)); }); old.remove(); }
      var fresh = sh.getRange(layout.filter, 1, n - layout.filter + 1, width).createFilter();
      keep.forEach(function (x, i) { if (x) fresh.setColumnFilterCriteria(i + 1, x); });
    }
  } catch (e) { Logger.log('Trình bày tab ' + sh.getName() + ' lỗi: ' + e.message); }
}

var REPORT_MONTH_HEAD_ = ['Tutor', 'Hoàn thành', 'Vắng học viên', 'Kỹ thuật (tính lương)', 'Kỹ thuật (không tính)', 'Vắng tutor', 'Buổi tính lương', 'Đơn giá (VND)', 'Thành tiền (VND)', 'Huỷ muộn', 'Không hoàn thành', 'Đang chờ kết quả (tutor chưa xác nhận)', 'Dạy thay (có lương)', 'Mất do xin huỷ'];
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

/** Nội dung tab REPORT_PAYROLL (chưa ghi): theo tutor, tóm tắt rồi mọi buổi của tháng; tổng từng tutor tự kiểm với bảng tổng (KHỚP hoặc LỆCH). */
function payrollPage_(rep, detail, head, base) {
  var W = PAYROLL_HEAD_.length, page = reportSheet_(), mismatch = [];
  head.forEach(function (h) { page.add(h.row, h.style, null, h.quiet); });
  var row = function (l) {
    return [safeCellText_(l.tutorName), l.tutorId, reportBookingCell_(base, l), reportText_(fmtDate_(l.date)), reportText_(l.slot), safeCellText_(l.studentName), l.studentId,
      (BOOKING_STATUS_VI[l.status] || l.status) + (l.former ? ' (tutor cũ)' : ''), l.faultVi, l.paid ? 'CÓ' : 'KHÔNG', l.rate, l.amount, safeCellText_(l.reasonVi), safeCellText_(l.decidedBy),
      l.decidedAt ? reportText_(fmtDateTime_(l.decidedAt)) : '', safeCellText_(l.adminNote), payNeedsCheck_(l) ? 'CẦN ĐỐI CHIẾU' : ''];
  };
  var lesson = function (l) { page.add(row(l), payNeedsCheck_(l) ? 'check' : l.paid ? 'paid' : 'unpaid', [10, 11], l.reasonCode === 'UPCOMING'); };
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
  return { page: page, headRow: headRow, mismatch: mismatch };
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
var REPORT_DIRTY_KEY_ = 'report_dirty', REPORT_BUSY_KEY_ = 'report_busy';
/** Admin gõ vào trong bảng của tab báo cáo (không phải cột ghi chú): quên dấu để lượt tự làm mới sau ghi lại số đúng. */
function reportEdited_(name, col) {
  var w = { REPORT_MONTH: REPORT_MONTH_HEAD_.length, REPORT_PAYROLL: PAYROLL_HEAD_.length }[name];
  if (!w || col > w) return;
  props_().deleteProperty('REPORT_SIG'); reportTouch_();
}
/** Có buổi vừa đổi: job 5 phút (calendarJob) kiểm báo cáo. Mất dấu thì hourlyJob vẫn kiểm mỗi giờ. */
function reportTouch_() { try { CacheService.getScriptCache().put(REPORT_DIRTY_KEY_, '1', 21600); } catch (e) { } }

/** Dấu của nội dung hai tab (trừ các dòng quiet): khác dấu lần ghi trước là báo cáo đang hiện đã cũ, bất kể dữ liệu nào đổi. */
function reportHash_(pages) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(pages.map(function (p) { return p.loud; })), Utilities.Charset.UTF_8));
}

/**
 * Dựng lại báo cáo đang hiện nếu nội dung đã khác. Trả true khi có ghi. Chưa từng tạo báo cáo thì không tự tạo. Lỗi không làm hỏng job:
 * lần đầu chỉ ghi log (lượt sau thử lại), hỏng hai lượt liền thì báo admin một lần.
 */
function reportAutoRefresh_() {
  var p = props_();
  try {
    if (CacheService.getScriptCache().get(REPORT_BUSY_KEY_)) { reportTouch_(); return false; }   // lượt khác đang ghi: để lượt sau
    clearDbCache_();
    var m = reportTabMonth_(), done = !!m && !!refreshReportMonth_(m.year, m.month, true);
    if (p.getProperty('REPORT_FAILS')) p.deleteProperty('REPORT_FAILS');
    return done;
  } catch (e) {
    Logger.log('Tự làm mới báo cáo lỗi: ' + ((e && e.stack) || e));
    try {
      var n = Number(p.getProperty('REPORT_FAILS') || 0) + 1; p.setProperty('REPORT_FAILS', String(n)); reportTouch_();
      if (n === 2) mailAdminError_('Tự làm mới báo cáo tháng lỗi', 'REPORT_MONTH, REPORT_PAYROLL có thể đang cũ. Chạy menu Báo cáo để dựng lại.\n' + ((e && e.stack) || e));
    } catch (e2) { Logger.log('Báo lỗi báo cáo hỏng: ' + e2); }
    return false;
  }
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

/**
 * Ghi báo cáo tháng vào tab REPORT_MONTH và REPORT_PAYROLL. Mặc định tháng hiện tại. Chỉ đọc dữ liệu.
 * onlyIfChanged: nội dung giống lần ghi trước thì không ghi, trả null.
 */
function refreshReportMonth_(year, month, onlyIfChanged) {
  var now = getNow_();
  year = year || now.getFullYear(); month = month || now.getMonth() + 1;
  var data = payrollFor_(year, month), rep = data.rep, detail = data.detail, W = 14, page = reportSheet_();
  var line = function (arr, style, money, quiet) { page.add(arr, style, money, quiet); };
  var base = rowLink_('BOOKINGS');
  var title = ['BÁO CÁO THÁNG ' + pad2_(month) + '/' + year, 'Cập nhật', reportText_(fmtDateTime_(now)), REPORT_OVERWRITE_NOTE_];
  var archived = rep.archived ? ['CHÚ Ý: buổi của tháng này đã chuyển (một phần) sang file lưu trữ "' + archiveFileName_(year) + '". Số dưới đây KHÔNG đủ; xem file lưu trữ.'] : [];
  var waiting = [], undecided = 0;
  var disputed = 0;
  detail.lines.forEach(function (l) { if (PAY_HOLD_CODES_.indexOf(l.reasonCode) !== -1) waiting.push(l.bookingId + ' (' + l.tutorName + ')'); if (l.reasonCode === 'DISPUTED') disputed++; if (l.reasonCode === 'TECH_UNDECIDED') undecided++; });
  var warn = waiting.length || undecided ? ['CHƯA NÊN CHỐT LƯƠNG: ' + waiting.length + ' buổi chưa có kết quả hoặc chưa có tutor' + (disputed ? ' hoặc đang xem xét' : '') +
    (waiting.length ? ' [' + waiting.slice(0, 20).join(', ') + (waiting.length > 20 ? ', và ' + (waiting.length - 20) + ' buổi nữa' : '') + ']' : '') + ', ' + undecided + ' buổi kỹ thuật chưa chọn lỗi.'] : [];
  var noRate = Object.keys(rep.tutors).filter(function (k) { return rep.tutors[k].payable && !(rep.tutors[k].rate > 0); }).map(function (k) { return rep.tutors[k].name + ' (' + k + ')'; });
  var rateWarn = noRate.length ? ['CHƯA CÓ ĐƠN GIÁ nên thành tiền là 0: ' + noRate.join(', ') + '. Điền cột rate_vnd ở tab USERS.'] : [];
  var cut = detail.minLog ? 'Nhật ký còn từ ' + fmtDate_(detail.minLog) + ': đổi tutor hoặc sửa trước ngày đó có thể không hiện đủ.' : '';
  line(title, 'title', null, true);
  line(warn, warn.length ? 'warn' : '');
  line(archived, archived.length ? 'warn' : '');
  if (rateWarn.length) line(rateWarn, 'warn');
  line(REPORT_MONTH_HEAD_, 'head');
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
  Object.keys(rep.mailsByDay).sort().forEach(function (k) { line([reportText_(k), rep.mailsByDay[k]], '', null, true); });

  var pay = payrollPage_(rep, detail, [{ row: title, style: 'title', quiet: true }, { row: warn, style: warn.length ? 'warn' : '' }, { row: archived, style: archived.length ? 'warn' : '' }, { row: [cut] }]
    .concat(rateWarn.length ? [{ row: rateWarn, style: 'warn' }] : []), base), mismatch = pay.mismatch;
  var sig = year + '-' + month + ' ' + reportHash_([page, pay.page]);
  if (onlyIfChanged && props_().getProperty('REPORT_SIG') === sig) return null;
  var busy = null; try { busy = CacheService.getScriptCache(); busy.put(REPORT_BUSY_KEY_, '1', 300); } catch (e) { busy = null; }
  try {
    if (props_().getProperty('REPORT_SIG')) props_().deleteProperty('REPORT_SIG');   // hỏng giữa hai tab: lượt tự làm mới sau phải dựng lại
    var sh = writeReportTab_('REPORT_MONTH', page, W, REPORT_MONTH_HEAD_);
    formatReportTab_(sh, page, W, { widths: [190, 95, 95, 130, 130, 130, 100, 110, 260, 110, 130, 170, 125, 110], wrap: [8], frozen: 1 });
    var sp = writeReportTab_('REPORT_PAYROLL', pay.page, PAYROLL_HEAD_.length, PAYROLL_HEAD_);
    formatReportTab_(sp, pay.page, PAYROLL_HEAD_.length, { widths: PAYROLL_WIDTHS_, wrap: [12, 15], frozen: pay.headRow, filter: pay.headRow });
    props_().setProperty('REPORT_SIG', sig);
  } finally { if (busy) try { busy.remove(REPORT_BUSY_KEY_); } catch (e) { } }
  if (mismatch.length) mailAdminError_('Báo cáo lương lệch', 'REPORT_PAYROLL và REPORT_MONTH lệch nhau ở tutor ' + mismatch.join(', ') + ', tháng ' + month + '/' + year);
  return rep;
}
