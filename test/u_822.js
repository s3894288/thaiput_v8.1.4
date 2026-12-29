/**
 * u_822.js · Test bản 8.2.2 (I450 trở đi): mã dòng trùng (E1 đến E4), kết quả admin (E5 đến E7), tự hoàn thành (E8), mã trong thư (E9).
 * Được integration.js gọi: require('./u_822')(t).
 */
'use strict';
const assert = require('assert');
const { mk, K, EMAIL, oldTechResult, oldAdminTech, oldTechFault } = require('./scenarios');

const ADMIN_USER = { getEmail: () => 'admin.karn@gmail.com' };
const login = (api, uid) => api.apiExchangeToken(api.withLock_(() => api.createLoginLinkInLock_(api.userById_(uid))).match(/t=([a-f0-9]{64})/)[1]).data.sessionToken;
const sheetOf = (c, tab) => c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName(tab);
const colOf = (c, tab, col) => c.api.SCHEMA[tab].cols.indexOf(col) + 1;
const cellOf = (c, tab, row, col) => sheetOf(c, tab).getRange(row, colOf(c, tab, col));
/** Sự kiện onEdit đúng như Google gửi: chọn dropdown có value; dán, kéo, dán nhiều ô KHÔNG có value lẫn oldValue. */
const edit = (c, range, extra) => { c.api.clearDbCache_(); return c.api.onEditInstallable(Object.assign({ range, user: ADMIN_USER }, extra || {})); };
/** Dán đè (có hoặc không chạy trigger). */
const paste = (c, tab, row, col, value, trigger) => {
  const rg = cellOf(c, tab, row, col);
  rg.setValue(value);
  c.api.clearDbCache_();
  return trigger ? edit(c, rg) : null;
};
/** Đưa file về đúng dạng bản 8.2.1: không có bản sao mã, không có mốc mã đã cấp. */
const legacy = (c) => {
  ['BOOKINGS', 'USERS', 'NOTIFICATIONS', 'AVAILABILITY', 'STUDENT_PACKAGES'].forEach(tab => {
    const sh = c.env.state.spreadsheets.DB_STAGING_TEST.sheets[tab], i = colOf(c, tab, 'id_backup') - 1;
    sh.values.slice(1).forEach(line => { if (line[i] !== undefined) line[i] = ''; });
  });
  Object.keys(c.env.state.props).filter(k => /^ID_FLOOR_/.test(k)).forEach(k => delete c.env.state.props[k]);
  c.api.ID_FLOOR_MEMO_ && Object.keys(c.api.ID_FLOOR_MEMO_).forEach(k => delete c.api.ID_FLOOR_MEMO_[k]);
  c.api.clearDbCache_();
};

/**
 * Dựng đúng sự cố 24/12: hai buổi (dòng trên, dòng dưới), admin đổi tutor buổi dưới bằng dropdown trong Sheets, rồi ô booking_id của
 * chính dòng đó bị dán đè bằng mã dòng trên.
 */
const incident = (mode) => {
  const c = mk('2026-10-12 10:00'), { api } = c;
  c.onlyOpen(K(14, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '20:00', ['T002', 'T003']);
  const first = c.book('S003', [[K(14, 10), '19:00']])[0].bookingId;
  c.at('2026-10-12 10:05');
  const second = c.book('S005', [[K(14, 10), '20:00']])[0].bookingId;
  const oldTutor = c.row('BOOKINGS', second).tutor_id;
  const action = cellOf(c, 'BOOKINGS', c.row('BOOKINGS', second)._row, 'admin_action');
  action.setValue('Đổi tutor'); api.clearDbCache_();
  assert.ok(edit(c, action, { value: 'Đổi tutor' }).ok, 'đổi tutor qua Sheets');
  const row2 = c.row('BOOKINGS', second)._row, tutor = c.row('BOOKINGS', second).tutor_id, eventId = c.row('BOOKINGS', second).event_id;
  assert.ok(tutor !== oldTutor && eventId, 'đổi tutor xong, có sự kiện lịch');
  if (mode === 'legacy') legacy(c);
  const res = paste(c, 'BOOKINGS', row2, 'booking_id', first, mode === 'trigger');
  return { c, api, first, second, row2, tutor, oldTutor, eventId, res, at: (r) => c.rows('BOOKINGS').find(x => x._row === r) };
};
/** Buổi thứ ba đặt sau đó (bản cũ cấp lại đúng số đã mất). */
const third = (s) => {
  s.c.at('2026-10-13 09:00'); s.c.onlyOpen(K(15, 10), '19:00', ['T004']);
  return s.c.book('S007', [[K(15, 10), '19:00']])[0].bookingId;
};
const done = (s, tutorId, id) => s.api.apiTutorSubmitResult(login(s.api, tutorId), id, 'COMPLETED', false, 'rid_' + id + '_' + tutorId);
const paidLines = (s) => { s.api.clearDbCache_(); return s.api.payrollFor_(2026, 10).detail; };

module.exports = (t) => {
  require('./u_822b')(t, { ADMIN_USER, login, sheetOf, colOf, cellOf, edit, paste, legacy, incident, third, done, paidLines });
  t('I450', '8.2.2 E1, E2: dán đè booking_id (không có giá trị cũ): trả lại mã ngay, toast, nhật ký; buổi đặt sau lấy số mới; tutor ghi được kết quả', () => {
    const s = incident('trigger'), { c, api } = s;
    assert.strictEqual(String(s.at(s.row2).booking_id), s.second, 'mã trả lại ngay');
    assert.ok(s.res && /không sửa tay được/.test(s.res.message), JSON.stringify(s.res));
    assert.ok(c.rows('ACTIVITY_LOG').some(l => l.action === 'ID_EDIT_REVERTED' && l.entity_id === s.second), 'nhật ký');
    assert.ok(!c.rows('NOTIFICATIONS').some(n => n.event === 'ID_DUPLICATE'), 'không có trùng');
    const next = third(s);
    assert.ok(next > s.second, 'không cấp lại số: ' + next);
    c.at('2026-10-14 21:00');
    const r = done(s, s.tutor, s.second);
    assert.ok(r.ok, JSON.stringify(r));
    assert.strictEqual(c.row('BOOKINGS', s.second).status, 'COMPLETED');
    assert.strictEqual(c.row('BOOKINGS', s.first).status, 'CONFIRMED', 'buổi trên không đụng');
  });

  t('I451', '8.2.2 E3, E4: trigger không chạy (bản cũ), số đã mất bị cấp lại: tutor bấm Completed trên mã trùng thì tự tách, ghi đúng buổi của mình, được trả lương; buổi trên nguyên; lịch, nhật ký, thông báo, lương theo mã mới', () => {
    const s = incident('legacy'), { c, api } = s;
    const next = third(s);
    assert.strictEqual(next, s.second, 'bản cũ cấp lại đúng số đã mất');
    c.at('2026-10-14 21:00');
    const before = c.rows('BOOKINGS').find(b => b._row < s.row2 && b.booking_id === s.first);
    const r = done(s, s.tutor, s.first);   // trang tutor đang hiện mã trùng
    assert.ok(r.ok, JSON.stringify(r));
    const fixed = s.at(s.row2), keep = s.at(before._row);
    assert.ok(fixed.booking_id !== s.first && fixed.booking_id !== s.second && fixed.booking_id > s.second, 'mã gốc đã dùng nên nhận mã mới: ' + fixed.booking_id);
    assert.strictEqual(fixed.status, 'COMPLETED');
    assert.strictEqual(fixed.event_id, s.eventId, 'sự kiện lịch đi theo dòng');
    assert.deepStrictEqual([keep.booking_id, keep.status, keep.result_at], [s.first, 'CONFIRMED', ''], 'buổi trên không đụng');
    assert.strictEqual(new Set(c.rows('BOOKINGS').map(b => b.booking_id)).size, c.rows('BOOKINGS').length, 'không còn mã trùng');
    const logs = c.rows('ACTIVITY_LOG').filter(l => l.entity === 'BOOKING');
    assert.ok(logs.some(l => l.action === 'BOOKED' && l.entity_id === fixed.booking_id && /S005/.test(l.detail)), 'nhật ký đặt buổi theo mã mới');
    assert.ok(logs.some(l => l.action === 'REASSIGNED' && l.entity_id === fixed.booking_id), 'nhật ký đổi tutor theo mã mới');
    assert.ok(logs.some(l => l.action === 'BOOKED' && l.entity_id === s.second && /S007/.test(l.detail)), 'nhật ký buổi dùng lại số giữ nguyên');
    const n = c.rows('NOTIFICATIONS').find(x => x.event === 'ID_DUPLICATE');
    assert.ok(n && n.level === 'CRITICAL' && n.message.indexOf(s.first) !== -1 && n.message.indexOf(fixed.booking_id) !== -1 && /S005/.test(n.message) && /S003/.test(n.message), n && n.message);
    assert.ok(c.env.state.mails.some(m => m.to === 'admin@thaiput.vn' && m.htmlBody.indexOf(fixed.booking_id) !== -1), 'thư Khẩn cho admin');
    const line = paidLines(s).lines.find(l => l.bookingId === fixed.booking_id && !l.former);
    assert.ok(line && line.tutorId === s.tutor && line.paid, JSON.stringify(line));
    assert.ok(paidLines(s).lines.some(l => l.bookingId === fixed.booking_id && l.former && l.tutorId === s.oldTutor), 'dòng tutor cũ (đổi tutor) theo mã mới');
    assert.ok(!paidLines(s).lines.some(l => l.bookingId === s.first && l.paid), 'buổi trên chưa có kết quả nên không lương');
  });

  t('I452', '8.2.2 E3: menu 1 và hourlyJob tự tách (mã gốc còn trống thì trả lại), ghi bản sao mã cho dòng cũ, chạy lại không đổi gì', () => {
    ['menu', 'job'].forEach(how => {
      const s = incident('legacy'), { c, api } = s;
      const run = () => {
        c.env.state.activeUserEmail = c.env.state.effectiveUserEmail = 'admin.karn@gmail.com';
        c.env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
        if (how === 'menu') api.withLock_(() => api.idGuardSetup_(c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST'), []));
        else api.hourlyJob();
        api.clearDbCache_();
      };
      run();
      assert.strictEqual(s.at(s.row2).booking_id, s.second, how + ': trả lại mã gốc');
      assert.ok(c.rows('BOOKINGS').every(b => b.id_backup === b.booking_id), how + ': đã ghi bản sao');
      assert.strictEqual(c.rows('NOTIFICATIONS').filter(x => x.event === 'ID_DUPLICATE').length, 1, how);
      const before = JSON.stringify(c.rows('BOOKINGS'));
      run();
      assert.strictEqual(JSON.stringify(c.rows('BOOKINGS')), before, how + ': chạy lại không đổi');
      c.at('2026-10-14 21:00');
      assert.ok(done(s, s.tutor, s.second).ok, how);
      assert.strictEqual(c.row('BOOKINGS', s.first).status, 'CONFIRMED', how);
    });
  });

  t('I453', '8.2.2 E1: kéo nhiều ô, sửa một ô có giá trị cũ, xoá ô, tab USERS và STUDENT_PACKAGES: mã đều được trả lại', () => {
    const s = incident('trigger'), { c, api, first, second } = s;
    const r1 = c.row('BOOKINGS', first)._row;
    const two = sheetOf(c, 'BOOKINGS').getRange(r1, colOf(c, 'BOOKINGS', 'booking_id'), 2, 1);
    two.setValues([[second], [first]]);
    assert.ok(edit(c, two).message);
    assert.deepStrictEqual(c.rows('BOOKINGS').map(b => b.booking_id), [first, second]);
    cellOf(c, 'BOOKINGS', r1, 'booking_id').setValue('');
    edit(c, cellOf(c, 'BOOKINGS', r1, 'booking_id'));
    assert.strictEqual(s.at(r1).booking_id, first, 'xoá ô mã thì trả lại');
    ['USERS', 'STUDENT_PACKAGES', 'AVAILABILITY'].forEach(tab => {
      const key = api.SCHEMA[tab].id, row = c.rows(tab)[2], was = row[key];
      const rg = cellOf(c, tab, row._row, key);
      rg.setValue('XXX');
      edit(c, rg, { value: 'XXX', oldValue: was });
      assert.strictEqual(c.rows(tab).find(x => x._row === row._row)[key], was, tab);
    });
    // Dòng cũ chưa có bản sao mã: giá trị cũ Google gửi là đủ để trả lại.
    legacy(c);
    const rg = cellOf(c, 'BOOKINGS', r1, 'booking_id');
    rg.setValue(second);
    edit(c, rg, { value: second, oldValue: first });
    assert.deepStrictEqual(c.rows('BOOKINGS').map(b => b.booking_id), [first, second]);
  });

  t('I454', '8.2.2 E4: thao tác Sheets trên mã trùng dùng đúng hàng được sửa; byId không âm thầm trả dòng đầu; học viên huỷ, admin web làm đúng buổi của mình', () => {
    // Sheets: admin chọn kết quả ở hàng dưới (đang mang mã trùng).
    const s = incident('legacy'), { c, api } = s;
    c.at('2026-10-14 21:00');
    const cell = cellOf(c, 'BOOKINGS', s.row2, 'admin_action');
    cell.setValue('Hoàn thành');
    assert.ok(edit(c, cell, { value: 'Hoàn thành' }).ok);
    assert.strictEqual(s.at(s.row2).status, 'COMPLETED');
    assert.strictEqual(c.row('BOOKINGS', s.first).status, 'CONFIRMED');
    // byId: tách trước khi trả.
    const s2 = incident('legacy');
    const got = s2.c.row('BOOKINGS', s2.first);
    assert.strictEqual(new Set(s2.c.rows('BOOKINGS').map(b => b.booking_id)).size, 2);
    assert.strictEqual(got.student_id, 'S003');
    // Học viên S005 huỷ buổi của mình bằng mã trùng.
    const s3 = incident('legacy');
    const r = s3.api.apiStudentCancel(login(s3.api, 'S005'), s3.first, 'rid_cancel_1');
    assert.ok(r.ok, JSON.stringify(r));
    assert.ok(/^CANCELLED/.test(s3.at(s3.row2).status));
    assert.strictEqual(s3.c.row('BOOKINGS', s3.first).status, 'CONFIRMED');
    // Người không có buổi nào mang mã đó: từ chối.
    const s4 = incident('legacy');
    s4.c.at('2026-10-14 21:00');
    const x = done(s4, s4.oldTutor, s4.first);
    assert.ok(!x.ok && x.msg && x.msg.vi && x.msg.en, JSON.stringify(x));
    assert.ok(s4.c.rows('BOOKINGS').every(b => b.status === 'CONFIRMED'));
  });

  const pickAdmin = (c, id, v) => {
    const cell = cellOf(c, 'BOOKINGS', c.row('BOOKINGS', id)._row, 'admin_action');
    cell.setValue(v);
    return edit(c, cell, { value: v });
  };
  /** Một buổi 19:00 ngày 13/10 của S003 với T001. */
  const one = (extra) => {
    const c = mk('2026-10-12 10:00');
    c.onlyOpen(K(13, 10), '19:00', ['T001']);
    c.id = c.book('S003', [[K(13, 10), '19:00']])[0].bookingId;
    return c;
  };
  const set = (c, id, patch) => c.api.withLock_(() => { const tb = c.api.table_('BOOKINGS'); tb.update(tb.byId(id), patch); });

  t('I455', '8.2.2 E5: ba kết quả trên web và dropdown; chọn lại kết quả đang có là giữ nguyên (đóng xem xét); lựa chọn cũ không còn', () => {
    const c = one(), { api } = c;
    assert.deepStrictEqual(api.BOOKING_ADMIN_ACTIONS, ['Huỷ bởi admin', 'Đổi tutor', 'Vắng tutor / Lỗi kỹ thuật tutor', 'Hoàn thành', 'Vắng học viên / Lỗi kỹ thuật học viên']);
    c.at('2026-10-13 19:30');
    assert.deepStrictEqual(api.adminBookingChoices_(c.row('BOOKINGS', c.id), api.getNow_()), ['COMPLETE', 'ABSENT_STUDENT', 'ABSENT_TUTOR']);
    ['Đã xử lý (giữ nguyên)', 'Vấn đề kỹ thuật (admin chọn)', 'Lỗi khách quan: tính lương và bù'].forEach(v => assert.strictEqual(api.handleAdminEdit_('BOOKINGS', 'admin_action', c.id, v, EMAIL.ADMIN), null, v));
    assert.strictEqual(api.adminSetResult_(c.id, EMAIL.ADMIN, 'TECH_ISSUE', { confirm: true }).reason, 'INVALID_INPUT');
    assert.ok(api.apiTutorSubmitResult(login(api, 'T001'), c.id, 'STUDENT_FAULT', true, 'rid_455_0001').ok);
    assert.deepStrictEqual(api.adminBookingChoices_(c.row('BOOKINGS', c.id), api.getNow_()), ['COMPLETE', 'ABSENT_STUDENT', 'ABSENT_TUTOR'], 'chưa xem: có cả giữ nguyên');
    assert.ok(api.apiStudentReport(login(api, 'S003'), c.id, 'APPEAL', true, 'rid_455_0002').ok);
    const r = pickAdmin(c, c.id, 'Vắng học viên / Lỗi kỹ thuật học viên');
    assert.ok(r.ok, JSON.stringify(r));
    const b = c.row('BOOKINGS', c.id);
    assert.deepStrictEqual([b.status, b.dispute], ['STUDENT_ABSENT', 'CLOSED']);
    assert.deepStrictEqual(api.adminBookingChoices_(b, api.getNow_()), ['COMPLETE', 'ABSENT_TUTOR']);
  });

  t('I456', '8.2.2 E6: buổi kỹ thuật cũ chưa ai quyết là việc của admin tới hết TECH_TASK_DAYS ngày sau buổi rồi tự ghi Vắng tutor, hết nhắc; buổi đã quyết giữ nguyên tiền và lượt', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '19:00', ['T001']);
    const [open, decided] = c.book('S003', [[K(13, 10), '19:00'], [K(14, 10), '19:00']]).map(x => x.bookingId);
    c.at('2026-10-14 20:00');
    oldTechResult(api, open);
    oldAdminTech(api, decided); oldTechFault(api, decided, 'OBJECTIVE');
    const money = () => { api.clearDbCache_(); return c.rows('BOOKINGS').map(b => [api.payUnits_(b, api.cfgList_('PAYROLL_STATUSES')), api.bookingDeducts_(b), api.bookingCompensable_(b), b.comp_days]); };
    const before = money(), tasks = () => { api.clearDbCache_(); return api.adminPendingTasks_(api.getNow_()).filter(x => x.kind === 'TECH').map(x => x.ref.row.booking_id); };
    c.at('2026-10-27 23:00'); api.hourlyJob();
    assert.deepStrictEqual(tasks(), [open], 'ngày thứ 14 còn là việc');
    assert.strictEqual(c.row('BOOKINGS', open).status, 'TECH_ISSUE');
    c.at('2026-10-28 00:30'); api.hourlyJob();
    assert.deepStrictEqual([c.row('BOOKINGS', open).status, c.row('BOOKINGS', decided).status, c.row('BOOKINGS', decided).tech_fault], ['TUTOR_ABSENT', 'TECH_ISSUE', 'OBJECTIVE']);
    assert.deepStrictEqual(money(), before, 'tiền, lượt, ngày bù không đổi');
    assert.deepStrictEqual(tasks(), []);
    assert.ok(!api.adminNeedsAction_(c.row('BOOKINGS', open), api.getNow_()));
    assert.ok(c.rows('NOTIFICATIONS').filter(n => n.event === 'RESULT_TECH_ISSUE' && n.entity_id === open).every(n => api.isRead_(n)), 'thông báo hết nhắc');
  });

  t('I457', '8.2.2 E7: menu 1 đổi Không hoàn thành kiểu cũ đã quá hạn thành Hoàn thành không lương; buổi admin đã quyết không đụng', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '19:00', ['T001']);
    const [old, done] = c.book('S003', [[K(13, 10), '19:00'], [K(14, 10), '19:00']]).map(x => x.bookingId);
    c.at('2026-10-25 10:00');
    set(c, old, { status: 'NOT_COMPLETED', result_at: api.getNow_(), result_by: 'SYSTEM' });
    set(c, done, { status: 'NOT_COMPLETED', result_at: api.getNow_(), result_by: 'SYSTEM', admin_done_at: api.getNow_() });
    const run = () => api.withLock_(() => api.convertOldNotDoneInLock_(api.getNow_()));
    assert.strictEqual(run(), 1);
    assert.strictEqual(run(), 0, 'một lần');
    api.clearDbCache_();
    const b = c.row('BOOKINGS', old);
    assert.deepStrictEqual([b.status, b.auto_reason, api.payUnits_(b, api.cfgList_('PAYROLL_STATUSES')), api.adminNeedsAction_(b, api.getNow_())], ['NOT_COMPLETED', 'TUTOR_NO_UPDATE', 0, false]);
    assert.strictEqual(c.row('BOOKINGS', done).auto_reason, '');
    assert.strictEqual(api.apiStudentHome(login(api, 'S003')).data.history.find(x => x.bookingId === old).view.code, 'AUTO_DONE');
  });

  t('I458', '8.2.2 E8: buổi tự hoàn thành: học viên nhận thư kèm hạn; báo lỗi tutor trong hạn (xác nhận hai bước) mở xem xét, thành việc của admin; giữ nguyên thì vẫn không lương; quá hạn thì không báo được', () => {
    const c = one(), { api, env } = c;
    c.at('2026-10-16 21:00'); api.hourlyJob(); c.at('2026-10-17 21:00'); api.hourlyJob();
    assert.strictEqual(c.row('BOOKINGS', c.id).auto_reason, 'TUTOR_NO_UPDATE');
    const mail = env.state.mails.find(m => m.to === 's003@student.test' && /marked as completed/i.test(m.subject));
    assert.ok(mail && mail.htmlBody.indexOf(c.id) !== -1 && /\(T001\)/.test(mail.htmlBody), 'thư học viên');
    const st = login(api, 'S003'), view = api.apiStudentHome(st).data.history[0];
    assert.deepStrictEqual(view.canReport, ['APPEAL']);   // 8.2.4; trang cũ gửi TUTOR_FAULT vẫn được nhận
    assert.strictEqual(api.apiStudentReport(st, c.id, 'TUTOR_FAULT', false, 'rid_458_0001').reason, 'NEED_CONFIRM');
    assert.ok(api.apiStudentReport(st, c.id, 'TUTOR_FAULT', true, 'rid_458_0002').ok);
    let b = c.row('BOOKINGS', c.id);
    assert.deepStrictEqual([b.status, b.dispute], ['NOT_COMPLETED', 'OPEN']);
    assert.ok(api.adminNeedsAction_(b, api.getNow_()));
    assert.deepStrictEqual(api.adminPendingTasks_(api.getNow_()).filter(x => !x.notif).map(x => x.kind), ['DISPUTE']);
    assert.ok(pickAdmin(c, c.id, 'Hoàn thành').ok);
    b = c.row('BOOKINGS', c.id);
    assert.deepStrictEqual([b.status, b.dispute, api.payUnits_(b, api.cfgList_('PAYROLL_STATUSES'))], ['NOT_COMPLETED', 'CLOSED', 0]);
    const late = one();
    late.at('2026-10-16 21:00'); late.api.hourlyJob(); late.at('2026-10-17 21:00'); late.api.hourlyJob(); late.at('2026-10-21 22:00');
    assert.strictEqual(late.api.apiStudentReport(login(late.api, 'S003'), late.id, 'TUTOR_FAULT', true, 'rid_458_0003').ok, false);
  });

  t('I459', '8.2.2 E9: đi qua mọi thư về buổi học (học viên, tutor, admin): có mã BK; tên tutor và học viên kèm mã; thư admin liên kết BK tới dòng', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    api.withLock_(() => { const nr = api.table_('NOTIFY_RULES'); Object.keys(api.DEFAULT_NOTIFY_RULES_).forEach(ev => { const r = nr.byId(ev), d = api.DEFAULT_NOTIFY_RULES_[ev]; if (r) nr.update(r, { channel: 'EMAIL' }); else nr.insert({ event: ev, level: d[0], channel: 'EMAIL', note: '' }); }); });
    const days = [13, 14, 15, 16, 17];
    days.forEach(d => c.onlyOpen(K(d, 10), '19:00', ['T001'])); c.onlyOpen(K(15, 10), '19:00', ['T001', 'T002']);
    const [a, b, moved, cancelled, lock] = c.book('S003', days.map(d => [K(d, 10), '19:00'])).map(x => x.bookingId);
    const tt = login(api, 'T001'), st = login(api, 'S003');
    pickAdmin(c, moved, 'Đổi tutor');
    pickAdmin(c, cancelled, 'Huỷ bởi admin');
    assert.ok(api.apiTutorSetAvailability(tt, [{ date: K(17, 10), slot: '19:00', open: false }], 'rid_459_0001').ok);
    const av = c.rows('AVAILABILITY').find(x => x.status === 'CANCEL_PENDING');
    const dec = cellOf(c, 'AVAILABILITY', av._row, 'admin_decision'); dec.setValue('Từ chối'); edit(c, dec, { value: 'Từ chối' });
    c.at('2026-10-13 07:30'); api.hourlyJob(); c.at('2026-10-13 18:00'); api.reminderJob();
    c.at('2026-10-13 19:35'); api.hourlyJob();
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_FAULT', true, 'rid_459_0002').ok);
    assert.ok(api.apiTutorSubmitResult(tt, a, 'COMPLETED', false, 'rid_459_0003').ok);
    c.at('2026-10-14 21:00'); api.hourlyJob();
    c.at('2026-10-17 20:30'); api.hourlyJob(); c.at('2026-10-18 21:00'); api.hourlyJob();
    pickAdmin(c, a, 'Vắng tutor / Lỗi kỹ thuật tutor');
    const ids = [a, b, moved, cancelled, lock], people = { 'Học viên 3': 'S003', 'Vân': 'T001', 'Ánh': 'T002' };
    const skip = /^(LOGIN|STAFF_NEW|ADMIN_ERROR|ADMIN_RELEASE)/;
    const kinds = {}, mails = env.state.mails.filter(m => !/đăng nhập|sign in|login/i.test(m.subject));
    // F3: email tổng hợp cũng là thư về buổi học: từng dòng buổi có mã T, S cạnh tên.
    const digests = mails.filter(m => /data-n=|Việc cần xử lý/.test(m.htmlBody) && m.to === 'admin@thaiput.vn' && /●/.test(m.htmlBody));
    const lines = [].concat(...digests.map(m => m.htmlBody.split('<div').filter(x => /●/.test(x) && /19:00/.test(x) && /BK\d/.test(x))));
    assert.ok(digests.length && lines.length, 'có email tổng hợp kèm dòng buổi học: ' + digests.length + '/' + lines.length);
    lines.forEach(x => assert.ok(/\(T00\d\)/.test(x) && /\(S003\)/.test(x), 'dòng tổng hợp thiếu mã: ' + x));
    c.rows('MAIL_LOG').filter(l => !skip.test(l.kind)).forEach(l => { kinds[l.kind.replace(/^ADMIN_(?!TUTOR)/, 'ADMIN:')] = true; });
    ['BOOKING_CONFIRM', 'TUTOR_NEW', 'CANCEL_STUDENT', 'CANCEL_TUTOR', 'REASSIGN_STUDENT', 'REASSIGN_OLD', 'ADMIN_TUTOR_CANCEL', 'TUTOR_DECISION', 'REMINDER_STUDENT', 'REMINDER_TUTOR', 'TUTOR_STUDENT_REPORT', 'LESSON_AUTO_DONE', 'DISPUTE_RESULT_STUDENT', 'DISPUTE_RESULT_TUTOR'].forEach(k => assert.ok(kinds[k], 'thiếu loại thư ' + k + ': ' + Object.keys(kinds)));
    const lessonMails = mails.filter(m => { const x = m.subject + m.htmlBody; return ids.some(id => x.indexOf(id) !== -1) || /19:00/.test(x); });
    assert.ok(lessonMails.length >= 20, lessonMails.length);
    lessonMails.forEach(m => {
      const text = (m.subject + ' ' + m.htmlBody).replace(/<a [^>]*>|<\/a>|<\/?b>/g, '');
      assert.ok(ids.some(id => text.indexOf(id) !== -1), 'thiếu mã BK: ' + m.to + ' ' + m.subject);
      // Trong thẻ buổi và câu thông báo: tên luôn kèm mã (lời chào "Chào <tên>" không tính).
      const body = text.replace(/(Chào|Hi) [^,<]+,/g, '').replace(/SCHOOL[^<]*/g, '');
      Object.keys(people).forEach(n => {
        const bare = new RegExp(n + '(?![0-9A-Za-zÀ-ỹ]| \\(' + people[n] + '\\))');
        assert.ok(!bare.test(body), 'tên thiếu mã "' + n + '" trong ' + m.to + ' ' + m.subject + ': ' + (body.match(new RegExp('.{0,60}' + n + '(?! \\().{0,40}')) || [''])[0]);
      });
    });
    mails.filter(m => m.to === 'admin@thaiput.vn').forEach(m => ids.forEach(id => { if (m.htmlBody.indexOf(id) !== -1) assert.ok(new RegExp('<a href="[^"]*range=A\\d+[^"]*"[^>]*>' + id + '</a>').test(m.htmlBody), 'mã ' + id + ' phải là liên kết: ' + m.subject); }));
  });
  t('I471', '8.2.2 F4: mã T, S gắn theo dữ liệu, không dò theo chữ: tên tutor nằm trong tên học viên, tutor và học viên trùng tên', () => {
    [['Ngoc', 'Ngoc Vu'], ['Minh', 'Minh']].forEach(([tn, sn]) => {
      const c = mk('2026-10-12 10:00'), { api } = c;
      api.withLock_(() => { const u = api.table_('USERS'); u.update(u.byId('T001'), { name: tn }); u.update(u.byId('S003'), { name: sn }); });
      c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '19:00', ['T001']);
      const [id, other] = c.book('S003', [[K(13, 10), '19:00'], [K(14, 10), '19:00']]).map(x => x.bookingId);
      assert.ok(api.apiStudentCancel(login(api, 'S003'), other, 'rid_471_0001').ok);
      c.at('2026-10-13 19:35'); api.hourlyJob(); c.at('2026-10-14 21:00'); api.hourlyJob();
      pickAdmin(c, id, 'Hoàn thành');
      const texts = c.rows('NOTIFICATIONS').filter(n => /BK|buổi/.test(n.message)).reduce((a, n) => a.concat(n.message, n.message_en), []);
      assert.ok(texts.length >= 6, texts.length);
      const bad = texts.filter(x => x.indexOf(tn + ' (S003)') !== -1 && tn !== sn || /\(T001\)\s*Vu|\(S003\)\s*\(|\(T001\)\s*\(/.test(x));
      assert.deepStrictEqual(bad, [], tn + '/' + sn);
      const has = (x) => texts.some(m => m.indexOf(x) !== -1);
      assert.ok(has(tn + ' (T001)') && has(sn + ' (S003)'), texts.join(' | '));
      // Người ghi trước trong câu "chưa chọn kết quả" là tutor, người trong ngoặc là học viên.
      texts.filter(x => /chưa chọn kết quả/.test(x)).forEach(x => assert.ok(x.indexOf(tn + ' (T001) chưa chọn') === 0 && x.indexOf('(' + sn + ' (S003))') !== -1, x));
    });
  });
  t('I460', '8.2.2 E10: danh sách người của admin có mã; học viên active khi tài khoản mở và còn buổi đặt được', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const list = () => { api.clearDbCache_(); const d = api.apiAdminPeople(login(api, 'A01')).data; const m = {}; d.students.forEach(s => { m[s.id] = s.active; }); assert.ok(d.tutors.every(x => /^T\d+$/.test(x.id))); return m; };
    let a = list();
    assert.deepStrictEqual(['S001', 'S002', 'S003', 'S006'].map(id => a[id]), [true, true, true, false], 'chưa bắt đầu, đang chạy: còn; hết hạn: không');
    api.withLock_(() => { const u = api.table_('USERS'); u.update(u.byId('S003'), { status: 'DISABLED' }); const p = api.table_('STUDENT_PACKAGES'); p.update(p.byId('SP00004'), { sessions_total: 0 }); });
    const book = c.book('S001', [[K(13, 10), '19:00'], [K(14, 10), '19:00']]);
    assert.ok(book.every(x => x.ok));
    a = list();
    assert.deepStrictEqual(['S001', 'S003', 'S004'].map(id => a[id]), [false, false, true], 'Trial đã đặt đủ 2 lượt; tài khoản khoá; gói 12 buổi còn lượt');
  });

  /** E14: chép nguyên hàng của buổi (kể cả cột bản sao mã) xuống cuối tab, đúng như Ctrl+C, Ctrl+V cả dòng. */
  const copyRow = (c, id, trigger, change) => {
    const sh = sheetOf(c, 'BOOKINGS'), raw = c.env.state.spreadsheets.DB_STAGING_TEST.sheets.BOOKINGS.values;
    const src = c.row('BOOKINGS', id), to = sh.getLastRow() + 1, width = raw[0].length;
    sh.getRange(to, 1, 1, width).setValues([raw[src._row - 1].slice()]);
    Object.keys(change || {}).forEach(k => cellOf(c, 'BOOKINGS', to, k).setValue(change[k]));
    c.api.clearDbCache_();
    if (trigger) edit(c, sh.getRange(to, 1, 1, width));
    c.api.clearDbCache_();
    return { row: to, get: () => c.rows('BOOKINGS').find(x => x._row === to) };
  };
  const events = (c) => JSON.stringify(c.env.state.events);

  t('I461', '8.2.2 E14: chép nguyên dòng BOOKINGS: bản chép nhận mã mới, Huỷ bởi admin, không thư, không tính lượt, gói, lương; sự kiện lịch của dòng gốc nguyên, kể cả khi huỷ bản chép lần nữa', () => {
    ['trigger', 'job'].forEach(mode => {
      const c = one(), { api } = c;
      c.at('2026-10-13 09:00'); api.hourlyJob();
      const src = c.row('BOOKINGS', c.id), ev = events(c), mails = c.env.state.mails.length, pk = JSON.stringify(c.rows('STUDENT_PACKAGES').filter(p => p.student_id === 'S003'));
      assert.ok(src.event_id, 'buổi gốc có sự kiện');
      const copy = copyRow(c, c.id, mode === 'trigger');
      if (mode === 'job') { api.hourlyJob(); c.api.clearDbCache_(); }
      const x = copy.get(), o = c.row('BOOKINGS', c.id);
      assert.ok(x.booking_id !== c.id && x.status === 'CANCELLED_ADMIN' && x.cancel_reason === 'Dòng chép trùng' && !x.event_id && !x.meet_link && Number(x.comp_days) === 0 && x.cal_state === 'SKIPPED', mode + ': ' + JSON.stringify(x));
      assert.ok(x.admin_note.indexOf('Dòng chép trùng từ ' + c.id) === 0);
      assert.deepStrictEqual([o.status, o.event_id, o.meet_link, o.student_id], ['CONFIRMED', src.event_id, src.meet_link, 'S003']);
      assert.strictEqual(events(c), ev, mode + ': không đụng Calendar');
      assert.deepStrictEqual(c.env.state.mails.slice(mails).filter(m => /@(student|tutor)\.test/.test(m.to)), [], 'không gửi thư cho học viên, tutor');
      assert.strictEqual(JSON.stringify(c.rows('STUDENT_PACKAGES').filter(p => p.student_id === 'S003')), pk, 'gói không đổi');
      const n = c.rows('NOTIFICATIONS').filter(y => y.event === 'ID_DUPLICATE');
      assert.ok(n.length === 1 && /là dòng chép trùng/.test(n[0].message) && !/Kiểm lại kết quả/.test(n[0].message), JSON.stringify(n.map(y => y.message)));
      // Huỷ bản chép lần nữa bằng dropdown: sự kiện của dòng gốc vẫn còn.
      const cell = cellOf(c, 'BOOKINGS', copy.row, 'admin_action'); cell.setValue('Huỷ bởi admin'); edit(c, cell, { value: 'Huỷ bởi admin' });
      api.hourlyJob(); c.api.clearDbCache_();
      assert.strictEqual(events(c), ev);
      assert.strictEqual(c.row('BOOKINGS', c.id).status, 'CONFIRMED');
      // Buổi gốc dạy xong: tính đúng một lượt, một lần lương; bản chép không có dòng lương.
      c.at('2026-10-13 19:30');
      assert.ok(api.apiTutorSubmitResult(login(api, 'T001'), c.id, 'COMPLETED', false, 'rid_copy').ok);
      c.api.clearDbCache_();
      const paid = api.payrollFor_(2026, 10).detail, rows = JSON.stringify(paid);
      assert.ok(rows.indexOf(c.id) !== -1);
      assert.strictEqual(c.rows('BOOKINGS').filter(b => b.student_id === 'S003' && api.bookingDeducts_(b)).length, 1);
    });
  });

  t('I462', '8.2.2 E14: dòng chép đã đổi ngày hoặc giờ là buổi khác: mã mới, bỏ sự kiện và link chép theo, hàng đợi Calendar tạo sự kiện riêng; chép rồi sửa sau (bản chép đã huỷ) thì trở lại Đã xác nhận', () => {
    ['cùng lúc', 'sửa sau'].forEach(mode => {
      const c = one(), { api } = c;
      c.at('2026-10-13 09:00'); api.hourlyJob();
      const src = c.row('BOOKINGS', c.id);
      let copy;
      if (mode === 'cùng lúc') copy = copyRow(c, c.id, true, { slot: '20:00' });
      else {
        copy = copyRow(c, c.id, true);
        assert.strictEqual(copy.get().status, 'CANCELLED_ADMIN');
        const cell = cellOf(c, 'BOOKINGS', copy.row, 'slot'); cell.setValue('20:00'); edit(c, cell, { value: '20:00', oldValue: src.slot });
        c.api.clearDbCache_();
      }
      let x = copy.get();
      assert.ok(x.booking_id !== c.id && x.status === 'CONFIRMED' && x.slot === '20:00' && !x.cancel_reason, mode + ': ' + JSON.stringify(x));
      assert.ok(!x.event_id || x.event_id !== src.event_id, mode);
      api.hourlyJob(); api.calendarJob && api.calendarJob(); c.api.clearDbCache_();
      x = copy.get();
      if (mode === 'sửa sau') assert.ok(c.rows('NOTIFICATIONS').some(n => n.event === 'ADMIN_RESULT' && n.message.indexOf(x.booking_id) !== -1), 'admin được báo');
      assert.ok(x.event_id && x.event_id !== src.event_id, mode + ': sự kiện riêng ' + JSON.stringify([x.cal_state, x.event_id]));
      assert.strictEqual(c.row('BOOKINGS', c.id).event_id, src.event_id);
    });
  });

  t('I463', '8.2.2 sự cố thật: chủ hệ thống đã tự sửa ô mã thành số kế tiếp trước khi cài (event_id vẫn là mã cũ đã cấp cho buổi khác): menu 1 nhận dòng đó là hợp lệ, không bao giờ đổi lại; chưa sửa thì tự tách', () => {
    ['đã sửa tay', 'chưa sửa'].forEach(mode => {
      const s = incident('legacy'), { c, api } = s;
      const th = third(s);
      assert.strictEqual(th, s.second, 'bản cũ cấp lại số đã mất cho buổi khác');
      const next = 'BK000003';
      if (mode === 'đã sửa tay') paste(c, 'BOOKINGS', s.row2, 'booking_id', next, false);
      legacy(c);   // đúng file bản 8.2.1: chưa có bản sao mã, chưa có mốc
      c.env.state.activeUserEmail = c.env.state.effectiveUserEmail = 'admin.karn@gmail.com';
      c.env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
      for (let i = 0; i < 2; i++) { api.setupFirstRun(); api.hourlyJob(); api.clearDbCache_(); }
      const row = s.at(s.row2);
      assert.deepStrictEqual([row.booking_id, row.id_backup, row.tutor_id, row.status], [next, next, s.tutor, 'CONFIRMED'], mode);
      assert.strictEqual(row.event_id, s.eventId, mode + ': giữ sự kiện lịch cũ');
      assert.strictEqual(c.rows('NOTIFICATIONS').filter(x => x.event === 'ID_DUPLICATE').length, mode === 'đã sửa tay' ? 0 : 1, mode);
      assert.strictEqual(c.row('BOOKINGS', th).student_id, 'S007', mode + ': buổi mang số cũ nguyên');
      assert.strictEqual(c.row('BOOKINGS', s.first).student_id, 'S003');
      // Admin chọn ở đúng hàng và tutor ghi kết quả đều làm trên dòng này; mã không đổi.
      c.at('2026-10-14 21:00');
      assert.ok(done(s, s.tutor, next).ok, mode);
      const cell = cellOf(c, 'BOOKINGS', s.row2, 'admin_action'); cell.setValue('Hoàn thành'); edit(c, cell, { value: 'Hoàn thành' });
      c.api.clearDbCache_();
      assert.deepStrictEqual([s.at(s.row2).booking_id, s.at(s.row2).status], [next, 'COMPLETED'], mode);
      assert.strictEqual(c.row('BOOKINGS', th).status, 'CONFIRMED');
      const line = paidLines(s).lines.find(l => l.bookingId === next && !l.former);
      assert.ok(line && line.paid && line.tutorId === s.tutor, mode + ': buổi có lương cho tutor dạy thay: ' + JSON.stringify(line));
    });
  });
  t('I477', '8.2.3: hai yêu cầu huỷ giờ trùng mã AV thì thông báo admin không kèm dấu dòng (không đoán dòng nào); mã riêng vẫn kèm', () => {
    const c = mk('2026-10-13 10:00'), api = c.api;
    const add = (avail_id, slot) => { api.withLock_(() => api.table_('AVAILABILITY').insert({ avail_id, tutor_id: 'T001', date: new Date(2026, 9, 15), slot, status: 'OPEN' })); api.clearDbCache_(); };
    const keys = () => Object.keys(api.adminBookingRefs_([{ entityId: 'AV900001' }], v => [v.entityId])[0].keys).join();
    add('AV900001', '10:00'); add('AV900002', '11:00');
    assert.strictEqual(keys(), 'AV900001');
    paste(c, 'AVAILABILITY', c.row('AVAILABILITY', 'AV900002')._row, 'avail_id', 'AV900001', false);
    assert.strictEqual(c.rows('AVAILABILITY').filter(x => x.avail_id === 'AV900001').length, 2);
    assert.strictEqual(keys(), '');
  });
};
