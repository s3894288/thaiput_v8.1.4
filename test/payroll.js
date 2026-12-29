/**
 * payroll.js · Test báo cáo lương theo buổi (8.1.11): payrollLines_, REPORT_MONTH, REPORT_PAYROLL. Được integration.js gọi:
 * require('./payroll')(t). Mọi số kỳ vọng ghi tay theo luật tính lương của 8.1.10.
 */
'use strict';
const assert = require('assert');
const { mk, K, EMAIL } = require('./scenarios');
const { D } = require('./fixtures');

const ADMIN = 'admin.karn@gmail.com';
const RATE = { T001: 100000, T002: 120000, T003: 90000, T004: 80000 };
const sheetOf = (c, n) => c.env.state.spreadsheets.DB_STAGING_TEST.sheets[n].values;
const idOf = (cell) => { const m = String(cell).match(/"(BK\d+)"\)$/); return m ? m[1] : String(cell); };
const at = (mm, dd, h, mi) => new Date(2026, mm - 1, dd, h || 0, mi || 0);

function setRates(c, rates) {
  c.api.clearDbCache_();
  c.api.withLock_(() => { const t = c.api.table_('USERS'); Object.keys(rates).forEach(id => t.update(t.byId(id), { rate_vnd: rates[id] })); });
}
function booking(id, tutor, date, status, extra) {
  return Object.assign({ booking_id: id, student_id: 'S003', tutor_id: tutor, sp_id: 'SP00003', date, slot: '19:00', status, created_at: at(9, 1),
    result_at: /CANCELLED|CONFIRMED/.test(status) ? '' : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 20), result_by: /CANCELLED|CONFIRMED/.test(status) ? '' : tutor.toLowerCase() + '@x' }, extra || {});
}
const log = (time, actor, action, id, detail, entity) => ({ time, actor, action, entity: entity || 'BOOKING', entity_id: id, detail: typeof detail === 'string' ? detail : JSON.stringify(detail || '') });
const avail = (id, tutor, date, status, extra) => Object.assign({ avail_id: id, tutor_id: tutor, date, slot: '19:00', status, created_at: at(9, 1) }, extra || {});

/** Tháng 10/2026, giờ 31/10 23:00: đủ mọi loại buổi. Mỗi tutor email như fixtures (van@, anh@...). */
function payEnv() {
  const c = mk('2026-10-31 23:00');
  setRates(c, RATE);
  const b = (id, tutor, day, status, extra) => booking(id, tutor, at(10, day), status, Object.assign(/CANCELLED|CONFIRMED/.test(status) ? {} : { result_by: tutor === 'T001' ? 'van@tutor.test' : 'anh@tutor.test' }, extra || {}));
  c.putRows('BOOKINGS', [
    b('BK000001', 'T001', 1, 'COMPLETED'),
    b('BK000002', 'T001', 2, 'STUDENT_ABSENT'),
    b('BK000003', 'T001', 3, 'TUTOR_ABSENT', { result_by: ADMIN, admin_note: 'Tutor quên' }),
    b('BK000004', 'T001', 4, 'TECH_ISSUE', { tech_fault: 'TUTOR', tech_decided_at: at(10, 5, 9), payroll_override: false }),
    b('BK000005', 'T001', 5, 'TECH_ISSUE', { tech_fault: 'STUDENT', tech_decided_at: at(10, 6, 9), payroll_override: true }),
    b('BK000006', 'T001', 6, 'TECH_ISSUE', { tech_fault: 'OBJECTIVE', tech_decided_at: at(10, 7, 9), payroll_override: true }),
    b('BK000007', 'T001', 7, 'TECH_ISSUE', { tech_fault: 'TUTOR' }),
    b('BK000008', 'T001', 8, 'NOT_COMPLETED', { result_by: 'SYSTEM' }),
    b('BK000009', 'T001', 9, 'CANCELLED_LATE', { cancelled_at: at(10, 8, 20), cancel_reason: 'Học viên nhờ huỷ' }),
    b('BK000010', 'T001', 10, 'CANCELLED_ADMIN', { cancelled_at: at(10, 8, 9), cancel_reason: 'Lớp bận' }),
    b('BK000011', 'T001', 11, 'CANCELLED_TUTOR', { cancelled_at: at(10, 9, 9), cancel_reason: 'Tutor huỷ, admin chọn không dạy thay' }),
    b('BK000012', 'T001', 12, 'CANCELLED_STUDENT', { cancelled_at: at(10, 10, 9), cancel_reason: 'Học viên huỷ' }),
    b('BK000013', 'T001', 13, 'CONFIRMED'),
    booking('BK000014', 'T001', at(11, 3), 'CONFIRMED'),
    b('BK000015', 'T002', 15, 'COMPLETED'),
    b('BK000016', 'T002', 16, 'COMPLETED', { result_by: ADMIN, result_at: at(10, 19, 9) }),
    b('BK000017', 'T002', 17, 'COMPLETED', { payroll_override: true }),
    b('BK000018', 'T002', 18, 'CANCELLED_TUTOR', { cancelled_at: at(10, 10, 9), cancel_reason: 'Tutor nghỉ, không có tutor thay' }),
    booking('BK000019', 'T001', at(9, 29), 'COMPLETED', { result_by: ADMIN, result_at: at(10, 1, 9) }),
    booking('BK000020', 'T001', at(9, 10), 'COMPLETED', { result_by: 'van@tutor.test' })
  ]);
  c.putRows('AVAILABILITY', [
    avail('AV900001', 'T001', at(10, 11), 'BLOCKED', { admin_decision: 'Duyệt, huỷ buổi', decided_at: at(10, 9, 9), decided_by: ADMIN, admin_note: 'ốm' }),
    avail('AV900002', 'T001', at(10, 15), 'BLOCKED', { cancel_requested_at: at(10, 13), admin_decision: 'Duyệt, tự chọn tutor thay', decided_at: at(10, 13, 9), decided_by: ADMIN, outcome: 'Đã đổi sang T002 (tự chọn) · 13/10/2026 09:00' })
  ]);
  c.putRows('ACTIVITY_LOG', [
    log(at(9, 1), 'SYSTEM', 'SETUP_RUN', ''),
    log(at(10, 3, 20), ADMIN, 'TUTOR_ABSENT', 'BK000003', ''),
    log(at(10, 5, 9), ADMIN, 'TECH_FAULT', 'BK000004', 'TUTOR'),
    log(at(10, 7, 9), ADMIN, 'TECH_FAULT', 'BK000006', 'OBJECTIVE'),
    log(at(10, 8, 20), ADMIN, 'CANCELLED', 'BK000009', { status: 'CANCELLED_LATE' }),
    log(at(10, 8, 9), ADMIN, 'CANCELLED', 'BK000010', { status: 'CANCELLED_ADMIN' }),
    log(at(10, 13, 9), ADMIN, 'REASSIGNED', 'BK000015', { from: 'T001', to: 'T002' }),
    log(at(10, 19, 9), ADMIN, 'ADMIN_RESULT', 'BK000016', { result: 'COMPLETED', from: 'NOT_COMPLETED' }),
    log(at(10, 1, 9), ADMIN, 'ADMIN_RESULT', 'BK000019', { result: 'COMPLETED', from: 'CONFIRMED' })
  ]);
  c.api.clearDbCache_();
  return c;
}

/** [mã lý do, có lương, số tiền, loại lỗi] ghi tay cho từng dòng "mã buổi/tutor". */
const EXPECT = {
  'BK000001/T001': ['COMPLETED', true, 100000, 'NONE'],
  'BK000002/T001': ['STUDENT_ABSENT', true, 100000, 'STUDENT'],
  'BK000003/T001': ['TUTOR_ABSENT', false, 0, 'TUTOR'],
  'BK000004/T001': ['TECH_TUTOR', false, 0, 'TUTOR'],
  'BK000005/T001': ['TECH_STUDENT', true, 100000, 'STUDENT'],
  'BK000006/T001': ['TECH_OBJECTIVE', true, 100000, 'OBJECTIVE'],
  'BK000007/T001': ['TECH_UNDECIDED', false, 0, 'UNKNOWN'],
  'BK000008/T001': ['NOT_COMPLETED', false, 0, 'TUTOR'],
  'BK000009/T001': ['CANCELLED_LATE_ADMIN', false, 0, 'UNKNOWN'],
  'BK000010/T001': ['CANCELLED_ADMIN', false, 0, 'SCHOOL'],
  'BK000011/T001': ['CANCELLED_TUTOR_REQUEST', false, 0, 'TUTOR'],
  'BK000012/T001': ['CANCELLED_STUDENT', false, 0, 'STUDENT'],
  'BK000013/T001': ['WAITING_RESULT', false, 0, 'UNKNOWN'],
  'BK000015/T001': ['REASSIGNED_REQUEST', false, 0, 'TUTOR'],
  'BK000015/T002': ['COMPLETED', true, 120000, 'NONE'],
  'BK000016/T002': ['COMPLETED', true, 120000, 'NONE'],
  'BK000017/T002': ['COMPLETED', true, 120000, 'NONE'],
  'BK000018/T002': ['CANCELLED_TUTOR_LOCK', false, 0, 'SCHOOL']
};

module.exports = function (t) {
  t('I320', '8.1.11 B2, B3, B6: mọi loại buổi có đúng mã lý do, có hay không tính lương, số tiền, loại lỗi; tutor cũ không lương và tutor dạy thay có lương; ai quyết, lúc nào; buổi tháng trước đổi trong tháng liệt kê riêng', () => {
    const c = payEnv(), { api } = c;
    const { rep, detail } = api.payrollFor_(2026, 10);
    const got = {};
    detail.lines.forEach(l => { got[l.bookingId + '/' + l.tutorId] = [l.reasonCode, l.paid, l.amount, l.fault]; });
    assert.deepStrictEqual(got, EXPECT);
    const line = (id, tid) => detail.lines.find(l => l.bookingId === id && l.tutorId === (tid || 'T001'));
    assert.deepStrictEqual(detail.lines.filter(l => !l.special).map(l => l.bookingId), ['BK000001', 'BK000012'], 'chỉ buổi bình thường và học viên huỷ đúng hạn không đặc biệt');
    assert.ok(line('BK000015').former && /buổi chuyển cho Ánh \(T002\)/.test(line('BK000015').reasonVi) && line('BK000015').decidedBy === 'Karn' && +line('BK000015').decidedAt === +at(10, 13, 9) && line('BK000015').adminNote === '');
    assert.ok(line('BK000015', 'T002').flags.indexOf('SUBSTITUTE') !== -1 && /Dạy thay cho Vân \(T001\)/.test(line('BK000015', 'T002').reasonVi));
    assert.ok(line('BK000016', 'T002').flags.indexOf('CHANGED') !== -1 && /trước đó là Hoàn thành, không tính lương/.test(line('BK000016', 'T002').reasonVi) && line('BK000016', 'T002').decidedBy === 'Karn');
    assert.ok(line('BK000017', 'T002').flags.indexOf('OVERRIDE_IGNORED') !== -1);
    assert.ok(line('BK000003').decidedBy === 'Karn' && line('BK000003').adminNote === 'Tutor quên' && line('BK000008').decidedBy === 'Hệ thống' && line('BK000001').decidedBy === 'Vân');
    assert.ok(line('BK000010').decidedBy === 'Karn' && /Lớp bận/.test(line('BK000010').reasonVi));
    assert.ok(line('BK000018', 'T002').decidedBy === 'không còn nhật ký' || line('BK000018', 'T002').decidedBy === 'không ghi');
    detail.lines.forEach(l => assert.ok(l.reasonVi.length > 15 && l.reasonEn.length > 10 && (l.paid ? /CÓ tính lương/ : /KHÔNG tính lương/).test(l.reasonVi), l.bookingId));
    assert.deepStrictEqual(detail.prior.map(l => l.bookingId), ['BK000019'], 'chỉ buổi tháng trước được ghi trong tháng này');
    assert.ok(/Buổi tháng 09\/2026/.test(detail.prior[0].reasonVi) && detail.prior[0].paid);
    assert.deepStrictEqual(detail.tutors.T001, { units: 4, amount: 400000, substitute: 0, lost: 2, waiting: 1, special: 12 });
    assert.deepStrictEqual(detail.tutors.T002, { units: 3, amount: 360000, substitute: 1, lost: 0, waiting: 0, special: 4 });
    const a = rep.tutors.T001;
    assert.deepStrictEqual([a.COMPLETED, a.STUDENT_ABSENT, a.TECH_PAID, a.TECH_UNPAID, a.TUTOR_ABSENT, a.payable, a.amount, a.CANCELLED_LATE, a.NOT_COMPLETED, a.WAITING], [1, 1, 2, 2, 1, 4, 400000, 1, 1, 1]);
  });

  t('I321', '8.1.11 B1, B4: REPORT_MONTH giữ nguyên 12 cột số cũ, thêm hai cột và mục Buổi đặc biệt; 8.2.0 không còn REPORT_PAYROLL; cảnh báo chưa nên chốt; chữ người dùng không thành công thức; không đổi dữ liệu', () => {
    const c = payEnv(), { api, env } = c;
    api.withLock_(() => api.table_('USERS').update(api.table_('USERS').byId('S003'), { name: '=1+1' }));
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId('BK000001'), { admin_note: '+cmd' }));
    const data = () => JSON.stringify(['BOOKINGS', 'USERS', 'AVAILABILITY', 'ACTIVITY_LOG'].map(n => sheetOf(c, n)));
    const before = data();
    env.state.formulaWrites = [];
    api.clearDbCache_();
    api.refreshReportMonth_(2026, 10);
    assert.strictEqual(data(), before, 'báo cáo chỉ đọc');
    assert.ok(env.state.formulaWrites.every(w => /^=HYPERLINK\("/.test(w.value)), JSON.stringify(env.state.formulaWrites.filter(w => !/^=HYPERLINK/.test(w.value)).slice(0, 3)));
    const m = sheetOf(c, 'REPORT_MONTH');
    const row = (n) => m.find(r => r[0] === n).slice(0, 14);   // cột 15 là ghi chú của admin (8.1.13)
    assert.deepStrictEqual(row('Vân (T001)'), ['Vân (T001)', 1, 1, 2, 2, 1, 4, 100000, 400000, 1, 1, 1, 0, 2]);
    assert.deepStrictEqual(row('Ánh (T002)'), ['Ánh (T002)', 3, 0, 0, 0, 0, 3, 120000, 360000, 0, 0, 0, 1, 0]);
    assert.deepStrictEqual(row('Lan (T003)').slice(1), [0, 0, 0, 0, 0, 0, 90000, 0, 0, 0, 0, 0, 0]);
    assert.strictEqual(m.find(r => r[0] === 'TỔNG')[8], 760000);
    assert.ok(m.some(r => /^CHƯA NÊN CHỐT LƯƠNG: 1 buổi chưa có kết quả.*1 buổi kỹ thuật/.test(r[0])));
    assert.ok(row('▸ Vân (T001): 12 buổi đặc biệt') && row('▸ Ánh (T002): 4 buổi đặc biệt'));
    const special = m.filter(r => /HYPERLINK/.test(r[0])).map(r => idOf(r[0]));
    assert.strictEqual(special.length, 16, 'mỗi buổi đặc biệt một dòng');
    assert.strictEqual(special.filter(x => x === 'BK000015').length, 2, 'hiện ở cả tutor cũ và tutor dạy thay');
    assert.ok(/#gid=BOOKINGS&range=A\d+","BK000002"/.test(m.find(r => idOf(r[0]) === 'BK000002')[0]));
    assert.ok(m.some(r => r[0] === 'Vân (T001)' && idOf(r[1]) === 'BK000019'), 'buổi tháng trước liệt kê riêng');
    assert.ok(!env.state.spreadsheets.DB_STAGING_TEST.sheets.REPORT_PAYROLL, '8.2.0: không còn tab REPORT_PAYROLL');
    assert.ok(m.some(r => /^Buổi đặc biệt \(.*Xuất dữ liệu thô/.test(r[0])));
  });

  t('I322', '8.1.11 B5, B6: ngẫu nhiên có hạt giống, 12 tutor, 1.500 buổi: tổng dòng chi tiết = countPayroll_ từng tutor, mỗi buổi đúng một dòng ở tutor hiện tại, đọc mỗi tab một lần', () => {
    const c = mk('2026-11-02 09:00'), { api, env } = c;
    let seed = 20261224;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
    const extra = [];
    for (let i = 5; i <= 12; i++) extra.push({ user_id: 'T0' + String(i).padStart(2, '0'), role: 'TUTOR', email: 't' + i + '@tutor.test', name: 'Tutor ' + i, status: 'ACTIVE', rate_vnd: 50000 + i * 1000, created_at: D(1, 9) });
    c.putRows('USERS', extra);
    setRates(c, RATE);
    const ids = ['T001', 'T002', 'T003', 'T004'].concat(extra.map(x => x.user_id));
    const statuses = ['COMPLETED', 'STUDENT_ABSENT', 'TECH_ISSUE', 'TUTOR_ABSENT', 'NOT_COMPLETED', 'CANCELLED_LATE', 'CANCELLED_ADMIN', 'CANCELLED_TUTOR', 'CANCELLED_STUDENT', 'CONFIRMED', 'PENDING_REASSIGN'];
    const rows = [], logs = [], oracle = {};
    for (let i = 0; i < 1500; i++) {
      const tutor = ids[rnd(12)], status = statuses[rnd(statuses.length)], id = 'BK' + String(100000 + i);
      const fault = status === 'TECH_ISSUE' ? ['', 'TUTOR', 'STUDENT', 'OBJECTIVE'][rnd(4)] : '';
      const override = rnd(5) === 0;
      rows.push(booking(id, tutor, at(10, 1 + rnd(31)), status, { tech_fault: fault, payroll_override: override ? true : '', tech_decided_at: fault && rnd(2) ? at(10, 31, 9) : '' }));
      if (rnd(10) === 0) logs.push(log(at(10, 1, 9), ADMIN, 'REASSIGNED', id, { from: ids[rnd(12)], to: tutor }));
      // Luật 8.1.10 viết lại tay: Hoàn thành, Vắng học viên; buổi kỹ thuật trừ lỗi tutor (ô lỗi trống: theo payroll_override).
      const paid = status === 'COMPLETED' || status === 'STUDENT_ABSENT' || (status === 'TECH_ISSUE' && (fault ? fault !== 'TUTOR' : override));
      oracle[id] = { tutor, paid };
    }
    c.putRows('BOOKINGS', rows); c.putRows('ACTIVITY_LOG', logs);
    ['BOOKINGS', 'ACTIVITY_LOG'].forEach(n => { env.state.spreadsheets.DB_STAGING_TEST.sheets[n].maxRows = 4000; });
    api.clearDbCache_();
    const reads0 = env.state.readCalls || 0, t0 = Date.now();
    const rep = api.refreshReportMonth_(2026, 10);
    assert.ok(Date.now() - t0 < 8000, 'thời gian ' + (Date.now() - t0));
    assert.ok((env.state.readCalls || 0) - reads0 <= 20, 'mỗi tab đọc một lần: ' + ((env.state.readCalls || 0) - reads0));
    api.clearDbCache_();
    const detail = api.payrollFor_(2026, 10).detail;
    const current = detail.lines.filter(l => !l.former);
    assert.strictEqual(current.length, 1500);
    current.forEach(l => { assert.strictEqual(l.tutorId, oracle[l.bookingId].tutor); assert.strictEqual(l.paid, oracle[l.bookingId].paid, l.bookingId + ' ' + l.reasonCode); });
    assert.ok(detail.lines.filter(l => l.former).every(l => !l.paid && l.amount === 0));
    ids.forEach(id => {
      const mine = Object.values(oracle).filter(o => o.tutor === id && o.paid).length;
      assert.strictEqual(rep.tutors[id].payable, mine, id);
      assert.deepStrictEqual([detail.tutors[id].units, detail.tutors[id].amount], [mine, mine * rep.tutors[id].rate], id);
    });
    // CONFIG tính lương thêm trạng thái khác: dòng chi tiết vẫn bằng bảng tổng.
    api.withLock_(() => api.table_('CONFIG').insert({ key: 'PAYROLL_STATUSES', value: 'COMPLETED,STUDENT_ABSENT,CANCELLED_LATE,TECH_ISSUE' }));
    api.clearConfigCache_(); api.clearDbCache_();
    const again = api.payrollFor_(2026, 10);
    ids.forEach(id => assert.deepStrictEqual([again.detail.tutors[id].units, again.detail.tutors[id].amount], [again.rep.tutors[id].payable, again.rep.tutors[id].amount], id));
  });

  t('I323', '8.1.11 B3, B4: đổi tutor qua đường thật hiện ở cả hai tutor; nhật ký đã lưu trữ thì ghi "không còn nhật ký" và vẫn nhận tutor cũ từ AVAILABILITY; sửa tay có cờ; menu 1 tạo tab, xoá dữ liệu test dọn tab, không phải tab dữ liệu', () => {
    const c = mk(), { api, env } = c;
    setRates(c, RATE);
    c.onlyOpen(K(14, 10), '19:00', ['T001']);
    const [a] = c.book('S003', [[K(14, 10), '19:00']]);
    c.setSlot('T002', K(14, 10), '19:00', 'OPEN');
    api.setAvailabilityFor_('T001', [{ date: K(14, 10), slot: '19:00', open: false }], 'van@tutor.test'); api.clearDbCache_();
    const av = api.table_('AVAILABILITY').all().find(x => x.status === 'CANCEL_PENDING');
    assert.strictEqual(api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === a.bookingId).flags.join(), 'CANCEL_PENDING');
    assert.ok(api.decideTutorCancel_(av.avail_id, 'Duyệt, tự chọn tutor thay', ADMIN).ok);
    c.at('2026-10-14 19:40'); api.clearDbCache_();
    assert.ok(api.submitSessionResultFor_('T002', a.bookingId, 'COMPLETED', 'anh@tutor.test').ok);
    api.logMenu_({ user: { getEmail: () => ADMIN } }, 'SHEET_EDIT', 'BOOKINGS', a.bookingId, 'G2 (status): "CONFIRMED" → "COMPLETED"');
    const pick = () => { api.clearDbCache_(); return api.payrollFor_(2026, 10).detail.lines.filter(l => l.bookingId === a.bookingId).map(l => [l.tutorId, l.reasonCode, l.paid, l.decidedBy, l.flags.join()]); };
    assert.deepStrictEqual(pick(), [['T001', 'REASSIGNED_REQUEST', false, 'Karn', ''], ['T002', 'COMPLETED', true, 'Ánh', 'SUBSTITUTE,HAND_EDIT']]);
    // Nhật ký bị lưu trữ hết: tutor cũ vẫn biết nhờ AVAILABILITY, người quyết của buổi không đoán.
    const sh = env.state.spreadsheets.DB_STAGING_TEST.sheets.ACTIVITY_LOG; sh.values.length = 1;
    assert.deepStrictEqual(pick(), [['T001', 'REASSIGNED_REQUEST', false, 'Karn', ''], ['T002', 'COMPLETED', true, 'Ánh', 'SUBSTITUTE']]);
    // Đổi đi rồi về tutor ban đầu: không tính là dạy thay.
    api.withLock_(() => api.logActivity_(ADMIN, 'REASSIGNED', 'BOOKING', 'BK999999', { from: 'T002', to: 'T003' }));
    const back = api.payrollLines_({ year: 2026, month: 10, now: api.getNow_(), users: api.table_('USERS').all(), availability: [], payStatuses: ['COMPLETED'],
      bookings: [booking('BK999999', 'T002', at(10, 3), 'COMPLETED', { result_by: 'anh@tutor.test' })], logs: [log(at(10, 1), ADMIN, 'REASSIGNED', 'BK999999', { from: 'T002', to: 'T003' }), log(at(10, 2), ADMIN, 'REASSIGNED', 'BK999999', { from: 'T003', to: 'T002' })] }).lines;
    assert.deepStrictEqual(back.map(l => [l.tutorId, l.paid, l.flags.join()]), [['T002', true, 'RETURNED'], ['T003', false, '']]);
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(a.bookingId), { status: 'CANCELLED_ADMIN', cancelled_at: c.api.getNow_(), cancel_reason: 'thử' }));
    assert.strictEqual(pick()[1][3], 'không còn nhật ký');
    env.state.activeUserEmail = env.state.effectiveUserEmail; env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
    assert.ok(api.setupFirstRun().ok);
    assert.ok(env.state.spreadsheets.DB_STAGING_TEST.sheets.REPORT_MONTH && !env.state.spreadsheets.DB_STAGING_TEST.sheets.REPORT_PAYROLL, 'menu 1 chỉ tạo REPORT_MONTH');
    assert.ok(!api.SCHEMA.REPORT_MONTH, 'tab báo cáo không phải tab dữ liệu (sao lưu CSV, chuyển hệ thống, SHEET_REMOVED chỉ xét SCHEMA)');
    api.refreshReportMonth_(2026, 10);
    assert.ok(sheetOf(c, 'REPORT_MONTH').length > 3);
    env.state.uiScript = [];
    api.withLock_(() => { const t = api.table_('CONFIG'), r = t.byId('ALLOW_DATA_RESET'); if (r) t.update(r, { value: 'TRUE' }); else t.insert({ key: 'ALLOW_DATA_RESET', value: 'TRUE' }); });
    api.clearConfigCache_(); api.clearDbCache_();
    const rr = api.resetTestData_('KEEP_TUTORS', api.resetPhrase_('KEEP_TUTORS'), ADMIN); assert.ok(rr.ok, rr.error);
    assert.strictEqual(sheetOf(c, 'REPORT_MONTH').length, 0, 'xoá dữ liệu test dọn tab báo cáo');
  });

  t('I324', '8.1.11 F1: admin huỷ sau hạn huỷ: REPORT_MONTH và trang Báo cáo hiện lý do đã ghi và đúng người huỷ, không gán lỗi cho học viên; luật lương, lượt không đổi', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    setRates(c, RATE);
    const id = c.book('S003', [[K(14, 10), '19:00']])[0].bookingId, id2 = c.book('S005', [[K(14, 10), '19:00']])[0].bookingId;
    c.at('2026-10-14 09:00'); api.clearDbCache_();
    assert.deepStrictEqual(api.adminCancelBooking_(id, ADMIN, 'Trường mất điện, lỗi phía trường'), { ok: true, status: 'CANCELLED_LATE', late: true });
    assert.ok(api.adminCancelBooking_(id2, ADMIN, '').ok);
    api.clearDbCache_();
    const lines = api.payrollFor_(2026, 10).detail.lines, l = lines.find(x => x.bookingId === id), l2 = lines.find(x => x.bookingId === id2);
    assert.deepStrictEqual([l.reasonCode, l.fault, l.faultVi, l.paid, l.decidedBy, l.special], ['CANCELLED_LATE_ADMIN', 'UNKNOWN', 'Chưa xác định', false, 'Karn', true]);
    assert.ok(/Admin huỷ sau hạn/.test(l.reasonVi) && /Lý do ghi: Trường mất điện, lỗi phía trường\./.test(l.reasonVi) && !/[Hh]ọc viên huỷ/.test(l.reasonVi), l.reasonVi);
    assert.ok(/by admin/.test(l.reasonEn) && /Trường mất điện/.test(l.reasonEn));
    assert.ok(/không ghi lý do riêng/.test(l2.reasonVi) && /Reason given: none/.test(l2.reasonEn), l2.reasonVi);
    api.refreshReportMonth_(2026, 10);
    ['REPORT_MONTH'].forEach(tab => {
      const row = sheetOf(c, tab).find(r => r.some(v => String(v).indexOf('"' + id + '")') !== -1));
      assert.ok(row && row.some(v => /Lý do ghi: Trường mất điện/.test(v)) && row.indexOf('Karn') !== -1, tab + ' ' + JSON.stringify(row));
    });
    const web = api.adminReport_('2026-10').tutors.reduce((a, x) => a.concat(x.special), []).find(x => x.bookingId === id);
    assert.ok(/Trường mất điện/.test(web.reasonVi) && web.decidedBy === 'Karn' && web.faultVi === 'Chưa xác định');
    // Nhật ký cũ do chính học viên huỷ muộn thì vẫn là lỗi học viên; không còn nhật ký thì không đoán.
    const pure = (logs) => api.payrollLines_({ year: 2026, month: 10, now: api.getNow_(), users: api.table_('USERS').all(), availability: [], payStatuses: ['COMPLETED'],
      bookings: [booking('BK999998', 'T001', at(10, 3), 'CANCELLED_LATE', { cancel_reason: 'Học viên huỷ' })], logs }).lines[0];
    const stu = api.userById_('S003').email;
    assert.deepStrictEqual([pure([log(at(10, 2), stu, 'CANCELLED', 'BK999998', '')]).reasonCode, pure([log(at(10, 2), stu, 'CANCELLED', 'BK999998', '')]).fault], ['CANCELLED_LATE', 'STUDENT']);
    assert.deepStrictEqual([pure([]).reasonCode, pure([]).fault], ['CANCELLED_LATE_UNKNOWN', 'UNKNOWN']);
  });

  /** Năm buổi của tutor T001 ngày 13/10 đã qua; trả môi trường và hàm sửa tay đi qua onEditInstallable như Google gửi sự kiện. */
  function handEnv() {
    const c = mk('2026-10-20 10:00'), { api } = c;
    setRates(c, RATE);
    const rows = [1, 2, 3, 4, 5].map(i => booking('BK00000' + i, 'T001', at(10, 13), 'CONFIRMED', { slot: (16 + i) + ':00', created_at: at(10, 1) }));
    // Buổi thứ 6: tutor tự xác nhận theo đường thật, không ai sửa tay.
    rows.push(booking('BK000006', 'T002', at(10, 13), 'CONFIRMED', { created_at: at(10, 1) }));
    c.putRows('BOOKINGS', rows);
    api.clearDbCache_();
    // 8.2.0: tutor chỉ chọn được trong 72 giờ sau buổi.
    c.at('2026-10-14 10:00'); assert.ok(api.submitSessionResultFor_('T002', 'BK000006', 'COMPLETED', 'anh@tutor.test').ok); c.at('2026-10-20 10:00');
    const sheet = () => api.dbSpreadsheet_().getSheetByName('BOOKINGS');
    const col = (name) => api.SCHEMA.BOOKINGS.cols.indexOf(name) + 1;
    /** Dán values (mảng 2 chiều) vào dòng row, cột name; Google không gửi value, oldValue khi sửa nhiều ô. */
    c.paste = (row, name, values) => {
      api.clearDbCache_();
      const rg = sheet().getRange(row, col(name), values.length, values[0].length);
      rg.setValues(values);
      api.onEditInstallable({ range: rg, user: { getEmail: () => ADMIN } });
      api.clearDbCache_();
    };
    c.lines = () => { api.clearDbCache_(); return api.payrollFor_(2026, 10); };
    return c;
  }
  const check = (c) => {
    const { rep, detail } = c.lines();
    ['T001', 'T002'].forEach(id => assert.deepStrictEqual([detail.tutors[id].units, detail.tutors[id].amount], [rep.tutors[id].payable, rep.tutors[id].amount], id));
    const normal = detail.lines.find(l => l.bookingId === 'BK000006');
    assert.deepStrictEqual([normal.flags, normal.special, normal.paid], [[], false, true], 'buổi tutor tự xác nhận không bị gắn cờ');
    return (id) => detail.lines.find(l => l.bookingId === id);
  };

  t('I325', '8.1.11 F2: dán nhiều hàng, kéo xuống, dán một hàng nhiều cột, dán đè cả dòng qua onEditInstallable: buổi vào mục Buổi đặc biệt; tổng lương vẫn đúng countPayroll_; buổi bình thường không bị cờ', () => {
    // Dán 3 ô status (nhiều hàng): buổi thành có lương mà không ai ghi kết quả.
    let c = handEnv();
    c.paste(2, 'status', [['COMPLETED'], ['COMPLETED'], ['COMPLETED']]);
    let line = check(c);
    ['BK000001', 'BK000002', 'BK000003'].forEach(id => {
      const l = line(id);
      assert.deepStrictEqual([l.paid, l.special, l.flags.sort().join()], [true, true, 'HAND_EDIT,NO_RESULT_RECORD'], id);
      assert.ok(/Sửa nhiều ô một lần/.test(l.reasonVi) && /vùng [A-Z]+2:[A-Z]+4, cột status/.test(l.reasonVi) && /CẦN ĐỐI CHIẾU/.test(l.reasonVi), l.reasonVi);
    });
    assert.deepStrictEqual(line('BK000004').flags, [], 'dòng ngoài vùng dán không bị cờ');
    // Admin sắp xếp lại tab sau khi dán: cờ đi theo mã buổi đã ghi trong nhật ký, không theo số dòng.
    const v = c.env.state.spreadsheets.DB_STAGING_TEST.sheets.BOOKINGS.values, tmp = v[1];
    v[1] = v[4]; v[4] = tmp;
    line = check(c);
    assert.ok(line('BK000001').flags.indexOf('HAND_EDIT') !== -1 && line('BK000004').flags.length === 0, 'cờ theo mã sau khi sắp xếp');
    c.api.refreshReportMonth_(2026, 10);
    const special = sheetOf(c, 'REPORT_MONTH').filter(r => /HYPERLINK/.test(r[0])).map(r => idOf(r[0]));
    assert.ok(['BK000001', 'BK000002', 'BK000003'].every(id => special.indexOf(id) !== -1) && special.indexOf('BK000006') === -1, special.join());

    // Đã có người ghi từ trước (tutor chọn Vắng học viên), kéo xuống đè Hoàn thành: chỉ cờ sửa tay.
    c = handEnv();
    c.at('2026-10-14 10:00');   // trong 72 giờ sau buổi
    ['BK000004', 'BK000005'].forEach((id) => { const r = c.api.submitSessionResultFor_('T001', id, 'STUDENT_FAULT', 'van@tutor.test', { confirm: true }); assert.ok(r.ok, id + ' ' + r.reason); });
    c.at('2026-10-20 10:00');
    c.paste(5, 'status', [['COMPLETED'], ['COMPLETED']]);
    line = check(c);
    ['BK000004', 'BK000005'].forEach(id => assert.deepStrictEqual([line(id).paid, line(id).flags.join()], [true, 'HAND_EDIT'], id));

    // Một hàng nhiều cột (status, ... tới result_by): hàng đơn, nhiều ô.
    c = handEnv();
    const cols = c.api.SCHEMA.BOOKINGS.cols, a = cols.indexOf('status'), b = cols.indexOf('result_by');
    const r2 = c.api.dbSpreadsheet_().getSheetByName('BOOKINGS').getRange(3, a + 1, 1, b - a + 1).getValues();
    r2[0][0] = 'COMPLETED'; r2[0][b - a] = ADMIN; r2[0][cols.indexOf('result_at') - a] = at(10, 14, 9);
    c.paste(3, 'status', r2);
    line = check(c);
    assert.deepStrictEqual([line('BK000002').paid, line('BK000002').flags.indexOf('HAND_EDIT') !== -1, line('BK000002').special], [true, true, true]);
    assert.deepStrictEqual(line('BK000001').flags, []);

    // Dán đè cả dòng.
    c = handEnv();
    const whole = c.api.dbSpreadsheet_().getSheetByName('BOOKINGS').getRange(4, 1, 1, cols.length).getValues();
    whole[0][cols.indexOf('status')] = 'COMPLETED';
    c.paste(4, 'booking_id', whole);
    line = check(c);
    assert.ok(line('BK000003').paid && line('BK000003').flags.indexOf('HAND_EDIT') !== -1 && line('BK000003').special);

    // Cột không đổi lương (dán nhiều ô ghi chú): không cờ.
    c = handEnv();
    c.paste(2, 'admin_note', [['a'], ['b']]);
    line = check(c);
    assert.deepStrictEqual([line('BK000001').flags, line('BK000002').flags], [[], []]);
  });

  t('I326', '8.1.11 F2: nhật ký sửa nhiều ô ghi trước 8.1.11 (không có mã buổi) suy theo vùng dòng; danh sách mã dài nén được; dữ liệu nâng từ 8.1.4 không buổi nào bị cờ sai', () => {
    const c = handEnv(), { api } = c;
    api.withLock_(() => api.logAppend_('ACTIVITY_LOG', { time: at(10, 15, 9), actor: ADMIN, action: 'SHEET_EDIT', entity: 'BOOKINGS', entity_id: '', detail: 'G2:G3 ×2: G2="COMPLETED", G3="COMPLETED"' }));
    assert.strictEqual(api.SCHEMA.BOOKINGS.cols[6], 'status');
    let line = check(c);
    ['BK000001', 'BK000002'].forEach(id => assert.ok(line(id).flags.indexOf('HAND_EDIT') !== -1 && /suy theo số dòng/.test(line(id).reasonVi), id));
    assert.deepStrictEqual(line('BK000003').flags, []);
    const ids = ['BK000001', 'BK000002', 'BK000003', 'BK000007', 'BK000009', 'BK000010'];
    assert.strictEqual(api.compressIds_(ids), 'BK000001-BK000003,BK000007,BK000009-BK000010');
    assert.deepStrictEqual(api.expandIds_(api.compressIds_(ids)), ids);
    assert.deepStrictEqual(api.payEditScope_('G2:H4 ×6 (status,date) [BK000001-BK000002]: …'), { cols: ['status', 'date'], multi: true, ids: ['BK000001', 'BK000002'], a1: 'G2:H4', r1: 2, r2: 4 });

    const fxio = require('./tools/fixture_io'), { load } = require('./load'), fs = require('fs'), path = require('path');
    const old = load({ props: {} }), data = fxio.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'db_8_1_4.json'), 'utf8'));
    fxio.rebaseRealClock(data, Date.now()); fxio.restore(old.env, data);
    old.env.state.activeUserEmail = old.env.state.effectiveUserEmail;
    old.api.setupFirstRun(); old.api.clearDbCache_();
    const months = Array.from(new Set(old.api.table_('BOOKINGS').all().filter(b => b.date instanceof Date).map(b => b.date.getFullYear() * 100 + b.date.getMonth() + 1)));
    let paid = 0;
    months.forEach(m => old.api.payrollFor_(Math.floor(m / 100), m % 100).detail.lines.forEach(l => {
      if (l.paid) paid++;
      assert.ok(l.flags.indexOf('HAND_EDIT') === -1 && l.flags.indexOf('NO_RESULT_RECORD') === -1, l.bookingId + ' ' + l.flags.join());
    }));
    assert.ok(paid >= 8, 'đã xét ' + paid + ' buổi được lương của 8.1.4');
  });

  t('I355', '8.2.0 (D10): menu 1 sao lưu rồi bỏ tab REPORT_PAYROLL (sao lưu hỏng thì giữ), không ghi REPORT_MONTH; menu báo cáo đọc mỗi tab dữ liệu một lần, cảnh báo ở đầu, dặn chữ bị ghi đè', () => {
    const c = payEnv(), { api, env } = c, sheets = env.state.spreadsheets.DB_STAGING_TEST.sheets;
    env.state.activeUserEmail = env.state.effectiveUserEmail;
    env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
    assert.ok(api.setupFirstRun().ok);
    api.clearDbCache_(); api.refreshReportMonth_(2026, 9);
    const before = JSON.stringify(sheetOf(c, 'REPORT_MONTH'));
    const addOld = () => { sheets.REPORT_PAYROLL = { values: [['BÁO CÁO cũ']], formats: {}, maxRows: 1000, maxCols: 26 }; };
    addOld();
    // Sao lưu hỏng: giữ tab, menu 1 vẫn xong.
    const folders = env.state.drive.folders, id = api.cfg_('BACKUP_FOLDER_ID'), keep = folders[id];
    delete folders[id]; api.clearDbCache_();
    let r = api.setupFirstRun();
    assert.ok(r.ok && sheets.REPORT_PAYROLL && r.lines.some(l => /chưa bỏ tab REPORT_PAYROLL vì không sao lưu được/.test(l)), r.lines.join('|'));
    folders[id] = keep; api.clearDbCache_();
    r = api.setupFirstRun();
    assert.ok(r.ok && !sheets.REPORT_PAYROLL && r.lines.some(l => /Đã bỏ tab REPORT_PAYROLL \(bản sao trước khi bỏ: .*TRUOC_KHI_BO_REPORT_PAYROLL/.test(l)), r.lines.join('|'));
    assert.ok(Object.values(env.state.drive.files).some(f => f.parent === id && /TRUOC_KHI_BO_REPORT_PAYROLL/.test(f.name)));
    api.clearDbCache_(); assert.ok(api.setupFirstRun().lines.every(l => !/REPORT_PAYROLL/.test(l)), 'chỉ một lần');
    assert.strictEqual(JSON.stringify(sheetOf(c, 'REPORT_MONTH')), before, 'menu 1 không ghi REPORT_MONTH');
    // Đọc mỗi tab một lần.
    api.clearDbCache_(); env.state.readLog = [];
    api.refreshReportMonth_(2026, 10);
    ['BOOKINGS', 'USERS', 'PAYMENTS', 'MAIL_LOG', 'AVAILABILITY', 'ACTIVITY_LOG'].forEach(n => assert.strictEqual(env.state.readLog.filter(x => x === n).length, 1, n + ' đọc ' + env.state.readLog.filter(x => x === n).length + ' lần'));
    env.state.readLog = null;
    const m = sheetOf(c, 'REPORT_MONTH');
    assert.ok(/không tự làm mới.*GHI ĐÈ.*admin_note/.test(m[0][3]) && /^CHƯA NÊN CHỐT LƯƠNG/.test(m[1][0]), 'dặn và cảnh báo ở đầu');
    assert.ok(!/NOT_COMPLETED|TECH_ISSUE|STUDENT_ABSENT|TUTOR_ABSENT|CANCELLED_|CONFIRMED|PENDING_REASSIGN|WAITING_RESULT|TECH_UNDECIDED/.test(JSON.stringify(m)), 'không mã nội bộ trần');
  });

  t('I370', '8.2.0 (D10): kết quả buổi, job mỗi giờ, job 5 phút, sửa tay đều không ghi REPORT_MONTH; bấm menu mới ghi, ghi chú của admin theo dòng; buổi đang xem xét tạm không lương và được cảnh báo', () => {
    const c = mk(), { api, env } = c;
    const [b] = c.book('S003', [['2026-10-13', '19:00']]); assert.ok(b.ok, b.reason);
    const tid = c.row('BOOKINGS', b.bookingId).tutor_id, job = (when, fn) => { c.at(when); api.clearDbCache_(); const x = api[fn || 'hourlyJob'](); api.clearDbCache_(); return x; };
    const row = () => sheetOf(c, 'REPORT_MONTH').find(r => typeof r[1] === 'number' && String(r[0]).indexOf('(' + tid + ')') !== -1), snap = () => JSON.stringify(sheetOf(c, 'REPORT_MONTH'));
    setRates(c, RATE);
    api.refreshReportMonth_(2026, 10); assert.strictEqual(row()[11], 0);
    const v = sheetOf(c, 'REPORT_MONTH'), at0 = v.indexOf(row()); while (v[at0].length < 14) v[at0].push(''); v[at0][14] = 'Lỗi nè';
    const s0 = snap();
    job('2026-10-13 21:00'); job('2026-10-14 20:00');
    c.at('2026-10-14 20:10'); assert.ok(api.submitSessionResultFor_(tid, b.bookingId, 'COMPLETED', 'x@tutor.test').ok);
    job('2026-10-14 20:15', 'calendarJob'); job('2026-10-14 21:00');
    api.onEditInstallable({ range: env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('REPORT_MONTH').getRange(1, 1), user: { getEmail: () => ADMIN } });
    assert.strictEqual(snap(), s0, 'không đường nào ngoài menu ghi báo cáo');
    api.menuReportThisMonth();
    assert.deepStrictEqual([row()[1], row()[6], row()[11], row()[14]], [1, 1, 0, 'Lỗi nè']);
    assert.strictEqual(sheetOf(c, 'REPORT_MONTH')[1][0], '', 'hết cảnh báo chưa nên chốt');
    api.withLock_(() => { const t = api.table_('BOOKINGS'); t.update(t.byId(b.bookingId), { student_report: 'TUTOR_ABSENT', dispute: 'OPEN' }); });
    api.clearDbCache_(); api.refreshReportMonth_(2026, 10);
    assert.deepStrictEqual([row()[1], row()[6], row()[8]], [1, 0, 0], 'đang xem xét: chưa tính lương');
    assert.ok(/1 buổi đang xem xét \(tạm giữ lương\)/.test(sheetOf(c, 'REPORT_MONTH')[1][0]), sheetOf(c, 'REPORT_MONTH')[1][0]);
    // Tháng khác: ghi chú không mang theo.
    api.refreshReportMonth_(2026, 9); assert.ok(!row()[14]);
  });

  t('I371', '8.1.13 (soát F1): ghi chú ở cột "Ghi chú của admin" theo đúng dòng, không nhảy sang dòng cùng tên ở mục khác; dòng mất thì chuyển xuống cuối tab và còn mãi tới khi admin xoá; bảng cũ có tiêu đề admin tự gõ', () => {
    const c = payEnv(), { api, env } = c, S = (n) => env.state.spreadsheets.DB_STAGING_TEST.sheets[n].values;
    const go = () => { api.clearDbCache_(); api.refreshReportMonth_(2026, 10); };
    const N = { REPORT_MONTH: 14 };
    const put = (n, i, text) => { const r = S(n)[i]; while (r.length <= N[n]) r.push(''); r[N[n]] = text; };
    const at = (n, text) => { const i = S(n).findIndex(r => r[N[n]] === text); return i === -1 ? null : S(n)[i].slice(0, 3).map(x => idOf(x)).join('|'); };
    go();
    assert.strictEqual(S('REPORT_MONTH').find(r => r[0] === 'Tutor')[14], 'Ghi chú của admin');
    // Mỗi dòng có chữ một ghi chú riêng: sau hai lần làm mới, mọi ghi chú ở nguyên dòng.
    const want = {};
    Object.keys(N).forEach(n => { const head = S(n).findIndex(r => r[0] === 'Tutor'); S(n).forEach((r, i) => { if (i === head || !String(r[0])) return; put(n, i, 'g' + n + i); want['g' + n + i] = [n, at(n, 'g' + n + i)]; }); });
    assert.ok(Object.keys(want).length > 25);
    go(); go();
    Object.keys(want).forEach(k => assert.strictEqual(at(want[k][0], k), want[k][1], k));
    assert.ok(!JSON.stringify(S('REPORT_MONTH')).includes('KHÔNG CÒN TRONG BÁO CÁO'));
    // Buổi đang chờ có ghi chú, tutor xác nhận: dòng rời mục Buổi đặc biệt, ghi chú xuống cuối tab, còn qua các lần sau.
    const i13 = S('REPORT_MONTH').findIndex(r => idOf(r[0]) === 'BK000013'); assert.ok(i13 > 0); put('REPORT_MONTH', i13, 'đã gọi Vân');
    // 8.2.0: tutor chỉ chọn được trong 72 giờ sau buổi.
    c.at('2026-10-14 10:00'); assert.ok(api.submitSessionResultFor_('T001', 'BK000013', 'COMPLETED', 'van@tutor.test').ok); c.at('2026-10-31 23:00');
    go();
    const lost = () => S('REPORT_MONTH').filter(r => r[14] === 'đã gọi Vân');
    assert.ok(lost().length === 1 && /^BK000013 · ▸ .*T001/.test(lost()[0][0]), JSON.stringify(lost()));
    assert.ok(S('REPORT_MONTH').some(r => /^GHI CHÚ ADMIN CỦA DÒNG KHÔNG CÒN/.test(r[0])));
    const tail = () => { const v = S('REPORT_MONTH'), i = v.findIndex(r => /^GHI CHÚ ADMIN CỦA DÒNG/.test(r[0])); return i === -1 ? [] : v.slice(i + 1); };
    const others = tail().length; lost()[0][14] = ''; go(); assert.strictEqual(tail().length, others - 1, 'admin xoá ghi chú thì dòng mất');
    tail().forEach(r => { r[14] = ''; }); go(); assert.strictEqual(tail().length, 0); assert.ok(!JSON.stringify(S('REPORT_MONTH')).includes('KHÔNG CÒN TRONG BÁO CÁO'));
    // Bảng 12 cột của bản cũ, admin tự gõ tiêu đề ngay cạnh bảng: cả tiêu đề và ghi chú còn.
    const old = ['Tutor', 'Hoàn thành', 'Vắng học viên', 'Kỹ thuật (tính lương)', 'Kỹ thuật (không tính)', 'Vắng tutor', 'Buổi tính lương', 'Đơn giá (VND)', 'Thành tiền (VND)', 'Huỷ muộn', 'Không hoàn thành', 'Chờ tutor chọn kết quả'];
    const nm = S('REPORT_MONTH').find(r => typeof r[1] === 'number' && /T002/.test(r[0]))[0];
    env.state.spreadsheets.DB_STAGING_TEST.sheets.REPORT_MONTH.values = [['BÁO CÁO THÁNG 10/2026', 'Cập nhật', 'x'].concat(Array(10).fill('')), Array(13).fill(''), old.concat(['Của tôi']), [nm].concat(Array(11).fill(0), ['Lỗi nè'])];
    go();
    assert.ok(at('REPORT_MONTH', 'Lỗi nè').indexOf(nm) === 0 && JSON.stringify(S('REPORT_MONTH')).includes('Của tôi')); go(); assert.ok(S('REPORT_MONTH').find(r => r[0] === 'Tutor')[14] === 'Ghi chú của admin: Của tôi' && at('REPORT_MONTH', 'Lỗi nè').indexOf(nm) === 0);
  });

  t('I373', '8.1.13 (soát vòng 2): đổi tháng thì không ghi chú cũ nào sót lại ở bất cứ cột nào; hai tutor trùng tên không lẫn ghi chú', () => {
    const c = payEnv(), { api, env } = c, S = () => env.state.spreadsheets.DB_STAGING_TEST.sheets.REPORT_MONTH.values;
    const set = (r, i, x) => { while (r.length <= i) r.push(''); r[i] = x; }, build = (m) => { api.clearDbCache_(); api.refreshReportMonth_(2026, m); };
    build(9);
    S().forEach((r, i) => { if (r[0] && r[0] !== 'Tutor') [0, 1, 3].forEach(k => set(r, 14 + k, 'CU' + i + k)); });
    build(10);
    assert.ok(!/CU\d/.test(JSON.stringify(S())), 'không sót ghi chú tháng 9');
    api.withLock_(() => { const t = api.table_('USERS'); t.update(t.byId('T002'), { name: api.userById_('T001').name }); }); build(10);
    const main = (id) => S().find(r => typeof r[1] === 'number' && String(r[0]).indexOf('(' + id + ')') !== -1);
    set(main('T001'), 14, 'cua T001'); set(main('T002'), 14, 'cua T002'); build(10);
    assert.deepStrictEqual([main('T001')[14], main('T002')[14]], ['cua T001', 'cua T002']);
  });

  t('I372', '8.2.0: ghi báo cáo hỏng (Google từ chối lệnh ghi) thì tab và ghi chú của lần trước còn nguyên; bấm lại thì xong', () => {
    const c = payEnv(), { api, env } = c, main = () => env.state.spreadsheets.DB_STAGING_TEST.sheets.REPORT_MONTH.values.find(r => typeof r[1] === 'number' && /T001/.test(r[0]));
    api.refreshReportMonth_(2026, 10); main()[14] = 'giữ tôi'; const old = main()[7];
    setRates(c, { T001: 113000 }); env.state.failSetValuesOnce = 'REPORT_MONTH'; api.clearDbCache_();
    assert.throws(() => api.refreshReportMonth_(2026, 10), /timed out/);
    assert.deepStrictEqual([main()[7], main()[14]], [old, 'giữ tôi']);
    api.clearDbCache_(); api.refreshReportMonth_(2026, 10); assert.deepStrictEqual([main()[7], main()[14]], [113000, 'giữ tôi']);
  });

};
