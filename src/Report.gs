/**
 * Report.gs · Báo cáo tháng cho admin (v8, câu 25, 46, brief mục 7)
 *
 * Tab REPORT_MONTH là bảng kết quả do script ghi (admin chỉ xem), nên ghi thẳng giá trị thay vì công thức:
 * số liệu khớp đúng luật trong code, không lệch khi admin chèn cột ở tab khác.
 * REPORT_MONTH: buổi dạy và lương theo tutor, buổi đặc biệt từng buổi (8.1.11), doanh thu theo gói, số email mỗi ngày.
 * REPORT_PAYROLL (8.1.11): mọi buổi của tháng theo tutor để làm payslip, tự kiểm tổng với REPORT_MONTH (Payroll.gs).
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

/** Ghi một tab báo cáo (xoá nội dung cũ). Tự thêm hàng khi thiếu. Chữ người dùng nhập đã qua safeCellText_. */
function writeReportTab_(name, rows, width) {
  var ss = dbSpreadsheet_(), sh = ss.getSheetByName(name) || ss.insertSheet(name);
  var data = rows.map(function (r) { var a = r.slice(); while (a.length < width) a.push(''); return a; });
  sh.clear();
  if (sh.getMaxRows() < data.length) sh.insertRowsAfter(sh.getMaxRows(), data.length - sh.getMaxRows());
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  sh.getRange(1, 1, data.length, width).setValues(data);
}

var REPORT_SPECIAL_HEAD_ = ['Mã buổi', 'Ngày', 'Giờ', 'Học viên', 'Trạng thái', 'Loại lỗi', 'Tính lương', 'Số tiền (VND)', 'Lý do', 'Ai quyết', 'Lúc nào', 'Ghi chú admin'];
function reportSpecialRow_(base, l) {
  return [reportBookingCell_(base, l), reportText_(fmtDate_(l.date)), reportText_(l.slot), safeCellText_(l.studentName + ' (' + l.studentId + ')'), BOOKING_STATUS_VI[l.status] || l.status, l.faultVi,
    l.paid ? 'CÓ' : 'KHÔNG', l.amount, safeCellText_(l.reasonVi), safeCellText_(l.decidedBy), l.decidedAt ? reportText_(fmtDateTime_(l.decidedAt)) : '', safeCellText_(l.adminNote)];
}

/** Tab REPORT_PAYROLL: mọi buổi của tháng theo tutor, tổng từng tutor tự kiểm với bảng tổng (KHỚP hoặc LỆCH). */
function writePayrollTab_(rep, detail, head, base) {
  var W = 16, rows = head.slice(), mismatch = [];
  var cols = ['Tutor', 'Mã tutor', 'Mã buổi', 'Ngày', 'Giờ', 'Học viên', 'Mã HV', 'Trạng thái', 'Loại lỗi', 'Tính lương', 'Đơn giá (VND)', 'Tiền (VND)', 'Lý do', 'Ai quyết', 'Lúc nào', 'Ghi chú admin'];
  var row = function (l) {
    return [safeCellText_(l.tutorName), l.tutorId, reportBookingCell_(base, l), reportText_(fmtDate_(l.date)), reportText_(l.slot), safeCellText_(l.studentName), l.studentId,
      (BOOKING_STATUS_VI[l.status] || l.status) + (l.former ? ' (tutor cũ)' : ''), l.faultVi, l.paid ? 'CÓ' : 'KHÔNG', l.rate, l.amount, safeCellText_(l.reasonVi), safeCellText_(l.decidedBy),
      l.decidedAt ? reportText_(fmtDateTime_(l.decidedAt)) : '', safeCellText_(l.adminNote)];
  };
  rows.push(cols);
  var byTutor = {};
  Object.keys(rep.tutors).forEach(function (k) { byTutor[k] = []; });
  detail.lines.forEach(function (l) { (byTutor[l.tutorId] = byTutor[l.tutorId] || []).push(l); });
  Object.keys(byTutor).sort().forEach(function (id) {
    var list = byTutor[id], t = rep.tutors[id], sum = detail.tutors[id] || { units: 0, amount: 0 };
    list.forEach(function (l) { rows.push(row(l)); });
    var check = !t ? 'KHÔNG CÓ trong bảng tổng (USERS không còn vai trò TUTOR): trả lương thì tính tay' : sum.units === t.payable && sum.amount === t.amount ? 'KHỚP REPORT_MONTH' : 'LỆCH REPORT_MONTH (' + t.payable + ' buổi, ' + t.amount + ')';
    if (t && check.indexOf('LỆCH') === 0) mismatch.push(id);
    rows.push(['TỔNG ' + (t ? t.name : id), id, '', '', '', '', '', '', '', sum.units, t ? t.rate : '', sum.amount, check]);
    rows.push([]);
  });
  if (detail.prior.length) {
    rows.push(['BUỔI THÁNG TRƯỚC ĐƯỢC GHI HOẶC ĐỔI KẾT QUẢ TRONG THÁNG NÀY (không cộng vào tổng tháng này; kiểm lại payslip đã làm)']);
    rows.push(cols);
    detail.prior.forEach(function (l) { rows.push(row(l)); });
  }
  writeReportTab_('REPORT_PAYROLL', rows, W);
  return mismatch;
}

/** Ghi báo cáo tháng vào tab REPORT_MONTH và REPORT_PAYROLL. Mặc định tháng hiện tại. Chỉ đọc dữ liệu. */
function refreshReportMonth_(year, month) {
  var now = getNow_();
  year = year || now.getFullYear(); month = month || now.getMonth() + 1;
  var data = payrollFor_(year, month), rep = data.rep, detail = data.detail, W = 14, rows = [];
  var line = function (arr) { rows.push(arr); };
  var base = rowLink_('BOOKINGS');
  var title = ['BÁO CÁO THÁNG ' + pad2_(month) + '/' + year, 'Cập nhật', reportText_(fmtDateTime_(now))];
  var archived = rep.archived ? ['CHÚ Ý: buổi của tháng này đã chuyển (một phần) sang file lưu trữ "' + archiveFileName_(year) + '". Số dưới đây KHÔNG đủ; xem file lưu trữ.'] : [];
  var waiting = 0, undecided = 0;
  detail.lines.forEach(function (l) { if (l.reasonCode === 'WAITING_RESULT' || l.reasonCode === 'PENDING_REASSIGN') waiting++; if (l.reasonCode === 'TECH_UNDECIDED') undecided++; });
  var warn = waiting || undecided ? ['CHƯA NÊN CHỐT LƯƠNG: ' + waiting + ' buổi chưa có kết quả hoặc chưa có tutor, ' + undecided + ' buổi kỹ thuật chưa chọn lỗi.'] : [];
  var cut = detail.minLog ? 'Nhật ký còn từ ' + fmtDate_(detail.minLog) + ': đổi tutor hoặc sửa trước ngày đó có thể không hiện đủ.' : '';
  line(title);
  line(archived);
  line(['Tutor', 'Hoàn thành', 'Vắng học viên', 'Kỹ thuật (tính lương)', 'Kỹ thuật (không tính)', 'Vắng tutor', 'Buổi tính lương', 'Đơn giá (VND)', 'Thành tiền (VND)', 'Huỷ muộn', 'Không hoàn thành', 'Chờ tutor chọn kết quả', 'Dạy thay (có lương)', 'Mất do xin huỷ']);
  var sum = { payable: 0, amount: 0 };
  Object.keys(rep.tutors).sort().forEach(function (k) {
    var t = rep.tutors[k], d = detail.tutors[k] || { substitute: 0, lost: 0 };
    line([safeCellText_(t.name + ' (' + t.id + ')'), t.COMPLETED, t.STUDENT_ABSENT, t.TECH_PAID, t.TECH_UNPAID, t.TUTOR_ABSENT, t.payable, t.rate, t.amount, t.CANCELLED_LATE, t.NOT_COMPLETED, t.WAITING, d.substitute, d.lost]);
    sum.payable += t.payable; sum.amount += t.amount;
  });
  line(['TỔNG', '', '', '', '', '', sum.payable, '', sum.amount]);
  if (warn.length) line(warn);
  line([]);
  line(['Buổi đặc biệt (đối chiếu khi làm payslip; mọi buổi ở tab REPORT_PAYROLL)', '', '', '', '', '', '', '', cut]);
  var special = detail.lines.filter(function (l) { return l.special; }), last = null;
  if (!special.length) line(['Không có.']);
  else line(REPORT_SPECIAL_HEAD_);
  special.forEach(function (l) {
    if (l.tutorId !== last) { last = l.tutorId; line([safeCellText_('▸ ' + l.tutorName + ' (' + l.tutorId + '): ' + detail.tutors[l.tutorId].special + ' buổi đặc biệt')]); }
    line(reportSpecialRow_(base, l));
  });
  if (detail.prior.length) {
    line([]);
    line(['Buổi tháng trước được ghi hoặc đổi kết quả trong tháng này (payslip cũ có thể sai; không cộng vào tổng tháng này)']);
    line(['Tutor'].concat(REPORT_SPECIAL_HEAD_));
    detail.prior.forEach(function (l) { line([safeCellText_(l.tutorName + ' (' + l.tutorId + ')')].concat(reportSpecialRow_(base, l))); });
  }
  line([]);
  line(['Doanh thu theo gói', 'Số khoản', 'Tổng tiền (VND)']);
  Object.keys(rep.revenue).sort().forEach(function (k) { line([k, rep.revenue[k].count, rep.revenue[k].total]); });
  line(['TỔNG', rep.paymentCount, rep.revenueTotal]);
  line([]);
  line(['Email theo ngày', 'Số email'].concat(rep.mailArchived ? ['CHÚ Ý: MAIL_LOG tháng này đã chuyển (một phần) sang file lưu trữ, số dưới đây không đủ'] : []));
  Object.keys(rep.mailsByDay).sort().forEach(function (k) { line([reportText_(k), rep.mailsByDay[k]]); });

  writeReportTab_('REPORT_MONTH', rows, W);
  var mismatch = writePayrollTab_(rep, detail, [title, archived, warn, [cut]], base);
  if (mismatch.length) mailAdminError_('Báo cáo lương lệch', 'REPORT_PAYROLL và REPORT_MONTH lệch nhau ở tutor ' + mismatch.join(', ') + ', tháng ' + month + '/' + year);
  return rep;
}
