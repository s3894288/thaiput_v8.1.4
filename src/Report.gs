/**
 * Report.gs · Báo cáo tháng cho admin (v8, câu 25, 46, brief mục 7)
 *
 * Tab REPORT_MONTH là bảng kết quả do script ghi (admin chỉ xem), nên ghi thẳng giá trị thay vì công thức:
 * số liệu khớp đúng luật trong code, không lệch khi admin chèn cột ở tab khác.
 * REPORT_MONTH: buổi dạy và lương theo tutor, buổi đặc biệt từng buổi (8.1.11), doanh thu theo gói, số email mỗi ngày.
 * 8.2.0 (D10): chỉ còn tab này (REPORT_PAYROLL đã bỏ) và chỉ ghi khi admin bấm menu Báo cáo (tháng này, tháng trước); menu 1, job và sửa tay
 * không ghi. Ghi chú của admin ở cột bên phải được giữ theo dòng. Dữ liệu thô từng buổi: MonthExport.gs.
 */

/** Luật tính lương cho một buổi, dùng chung cho báo cáo tháng và trang tutor (tutorMonthStats_). t: bộ đếm của tutor. */
function countPayroll_(t, b, payStatuses) {
  if (!t) return;
  if (b.status === 'COMPLETED' || b.status === 'STUDENT_ABSENT' || b.status === 'TUTOR_ABSENT') t[b.status]++;
  // Chunk 5M: lương buổi kỹ thuật theo tech_fault: lỗi học viên, lỗi khách quan có lương; lỗi tutor (mặc định) không.
  if (b.status === 'TECH_ISSUE') { if (techFault_(b) !== TECH_FAULT.TUTOR) t.TECH_PAID++; else t.TECH_UNPAID++; }
  if (b.status === 'CANCELLED_LATE' && t.CANCELLED_LATE !== undefined) t.CANCELLED_LATE++;
  if (b.status === 'NOT_COMPLETED' && t.NOT_COMPLETED !== undefined) t.NOT_COMPLETED++;
  // 8.2.0: buổi đang tranh chấp tạm giữ lương tới khi admin quyết.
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
  var nowR = getNow_(), disputed = 0;
  table_('BOOKINGS').filter(function (b) { return inMonth(b.date); }).forEach(function (b) {
    countPayroll_(tutors[b.tutor_id], b, payStatuses);
    if (b.dispute === DISPUTE.OPEN && tutors[b.tutor_id]) disputed++;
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
  return { year: year, month: month, tutors: tutors, revenue: revenue, revenueTotal: revenueTotal, paymentCount: payCount, mailsByDay: mails, disputed: disputed,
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
var REPORT_OVERWRITE_NOTE_ = 'Tab này do hệ thống ghi khi bấm menu Báo cáo (không tự làm mới): chữ gõ trong bảng bị GHI ĐÈ ở lần bấm sau. Chỉ ghi chú ở cột "Ghi chú của admin" bên phải bảng (giữ theo dòng, tới khi đổi sang tháng khác; công thức thành số), hoặc cột admin_note của buổi (tab BOOKINGS).';
var REPORT_NOTE_HEAD_ = 'Ghi chú của admin';
var REPORT_LOST_TITLE_ = 'GHI CHÚ ADMIN CỦA DÒNG KHÔNG CÒN TRONG BÁO CÁO (xoá ô ghi chú là dòng này mất ở lần làm mới sau)';

/** Gom các dòng của một tab báo cáo kèm kiểu trình bày. style: tên trong REPORT_STYLE_; money: các cột (từ 0) là tiền. */
function reportSheet_() {
  var out = { rows: [], styles: [] };
  out.add = function (row, style, money) { out.rows.push(row); out.styles.push({ style: REPORT_STYLE_[style] || {}, money: money || [] }); };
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
    var key = section + '|' + label;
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
 * cố định }. Chỉ là định dạng: lỗi ở đây ghi log, số liệu đã ghi vẫn còn.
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

/**
 * 8.2.0 (D10): menu 1 bỏ tab REPORT_PAYROLL của bản cũ. Sao lưu trước; sao lưu hỏng thì giữ tab. Trả dòng thông báo ('' khi không còn tab).
 */
function reportDropPayrollTab_() {
  var ss = dbSpreadsheet_(), sh = ss.getSheetByName('REPORT_PAYROLL');
  if (!sh) return '';
  var backup;
  try { backup = backupDbCopy_('TRUOC_KHI_BO_REPORT_PAYROLL'); }
  catch (e) { return 'LƯU Ý: chưa bỏ tab REPORT_PAYROLL vì không sao lưu được (' + ((e && e.message) || e) + '). Chạy lại menu 1 sau khi kiểm BACKUP_FOLDER_ID.'; }
  ss.deleteSheet(sh);
  return 'Đã bỏ tab REPORT_PAYROLL (bản sao trước khi bỏ: ' + backup + ')';
}

/** Ghi báo cáo tháng vào tab REPORT_MONTH (chỉ gọi từ menu Báo cáo). Mặc định tháng hiện tại. Chỉ đọc dữ liệu. */
function refreshReportMonth_(year, month) {
  var now = getNow_();
  year = year || now.getFullYear(); month = month || now.getMonth() + 1;
  var data = payrollFor_(year, month), rep = data.rep, detail = data.detail, W = 14, page = reportSheet_();
  var line = page.add;
  var base = rowLink_('BOOKINGS');
  var title = ['BÁO CÁO THÁNG ' + pad2_(month) + '/' + year, 'Cập nhật', reportText_(fmtDateTime_(now)), REPORT_OVERWRITE_NOTE_];
  var archived = rep.archived ? ['CHÚ Ý: buổi của tháng này đã chuyển (một phần) sang file lưu trữ "' + archiveFileName_(year) + '". Số dưới đây KHÔNG đủ; xem file lưu trữ.'] : [];
  var waiting = [], undecided = 0;
  detail.lines.forEach(function (l) { if (l.reasonCode === 'WAITING_RESULT' || l.reasonCode === 'PENDING_REASSIGN') waiting.push(l.bookingId + ' (' + l.tutorName + ')'); if (l.reasonCode === 'TECH_UNDECIDED') undecided++; });
  var warn = waiting.length || undecided || rep.disputed ? ['CHƯA NÊN CHỐT LƯƠNG: ' + waiting.length + ' buổi chưa có kết quả hoặc chưa có tutor' +
    (waiting.length ? ' [' + waiting.slice(0, 20).join(', ') + (waiting.length > 20 ? ', và ' + (waiting.length - 20) + ' buổi nữa' : '') + ']' : '') + ', ' + undecided + ' buổi kỹ thuật chưa chọn lỗi' +
    (rep.disputed ? ', ' + rep.disputed + ' buổi đang xem xét (tạm giữ lương)' : '') + '.'] : [];
  var noRate = Object.keys(rep.tutors).filter(function (k) { return rep.tutors[k].payable && !(rep.tutors[k].rate > 0); }).map(function (k) { return rep.tutors[k].name + ' (' + k + ')'; });
  var rateWarn = noRate.length ? ['CHƯA CÓ ĐƠN GIÁ nên thành tiền là 0: ' + noRate.join(', ') + '. Điền cột rate_vnd ở tab USERS.'] : [];
  var cut = detail.minLog ? 'Nhật ký còn từ ' + fmtDate_(detail.minLog) + ': đổi tutor hoặc sửa trước ngày đó có thể không hiện đủ.' : '';
  line(title, 'title');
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
  line(['Buổi đặc biệt (đối chiếu khi làm payslip; dữ liệu mọi buổi: menu Báo cáo, Xuất dữ liệu thô)', '', '', '', '', '', '', '', cut], 'title');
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

  var sh = writeReportTab_('REPORT_MONTH', page, W, REPORT_MONTH_HEAD_);
  formatReportTab_(sh, page, W, { widths: [190, 95, 95, 130, 130, 130, 100, 110, 260, 110, 130, 170, 125, 110], wrap: [8], frozen: 1 });
  return rep;
}
