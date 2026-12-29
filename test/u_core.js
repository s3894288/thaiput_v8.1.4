/**
 * u_core.js · Test bản 8.2.0 phần lõi (I380 đến I399). Được integration.js gọi: require('./u_core')(t).
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { load, attach, combinedSource } = require('./load'), fxio = require('./tools/fixture_io');
const { mk, K, EMAIL } = require('./scenarios');

module.exports = (t) => {
  t('I380', '8.2.0: lessonOutcome_ (bảng mọi trường hợp: tutor chọn, học viên báo, kháng cáo, tranh chấp, hết hạn)', () => {
    const { api } = mk();
    const at = (d, h, m) => new Date(2026, 9, d, h, m || 0);
    const cfg = { RESULT_NOTICE_AFTER_HOURS: 24, RESULT_EXPIRE_AFTER_HOURS: 72, RESULT_EXPIRE_AFTER_NOTICE_HOURS: 24, STUDENT_REPORT_HOURS: 72, adminResult: false };
    // Buổi 19:00 đến 19:30 ngày 12/10: hạn chọn và hạn báo 19:30 ngày 15/10.
    const bk = (p) => Object.assign({ date: at(12, 0), slot: '19:00', status: 'CONFIRMED', result_at: '', result_by: '', result_notice_at: '', student_report: '', tutor_claim: '', dispute: '', auto_reason: '' }, p);
    const NOW = at(13, 10), LATE = at(15, 19, 30);
    const tutor = (choice, confirm) => ({ by: 'TUTOR', choice, confirm, actor: 'tu@t.test' });
    const student = (choice, confirm) => ({ by: 'STUDENT', choice, confirm, actor: 'hv@s.test' });
    const system = { by: 'SYSTEM', choice: 'EXPIRE' };
    const done = (status, p) => bk(Object.assign({ status, result_at: at(14, 9), result_by: 'tu@t.test' }, p));
    const reported = bk({ status: 'TUTOR_ABSENT', student_report: 'TUTOR_FAULT', result_at: at(12, 19, 40), result_by: 'hv@s.test' });
    const selfReported = bk({ status: 'STUDENT_ABSENT', student_report: 'STUDENT_FAULT', result_at: at(12, 19, 40), result_by: 'hv@s.test' });
    const res = (status, by, more) => Object.assign({ status, result_at: 'NOW', result_by: by }, more);
    const rep = (kind, more) => Object.assign({ student_report: kind, student_report_at: 'NOW' }, more);
    // [tên, buổi, thao tác, giờ, mã trả về, patch ('NOW' = giờ thao tác), cfg thêm]
    const table = [
      ['tutor trước giờ học', bk(), tutor('COMPLETED'), at(12, 18, 59), 'TOO_EARLY'],
      ['tutor Hoàn thành từ giờ bắt đầu', bk(), tutor('COMPLETED'), at(12, 19), 'OK', res('COMPLETED', 'tu@t.test')],
      ['tutor lỗi học viên chưa xác nhận', bk(), tutor('STUDENT_FAULT'), NOW, 'NEED_CONFIRM'],
      ['tutor lỗi học viên xác nhận chữ', bk(), tutor('STUDENT_FAULT', 'true'), NOW, 'NEED_CONFIRM'],
      ['tutor lỗi học viên', bk(), tutor('STUDENT_FAULT', true), NOW, 'OK', res('STUDENT_ABSENT', 'tu@t.test')],
      ['tutor lỗi tutor không cần xác nhận', bk(), tutor('TUTOR_FAULT'), NOW, 'OK', res('TUTOR_ABSENT', 'tu@t.test')],
      ['tutor sát hạn', bk(), tutor('COMPLETED'), at(15, 19, 29), 'OK', res('COMPLETED', 'tu@t.test')],
      ['tutor quá hạn', bk(), tutor('COMPLETED'), LATE, 'RESULT_CLOSED'],
      ['bảo trì dời mốc báo đỏ: còn hạn', bk({ result_notice_at: at(15, 10) }), tutor('COMPLETED'), LATE, 'OK', res('COMPLETED', 'tu@t.test')],
      ['tutor mã lạ', bk(), tutor('TECH_ISSUE'), NOW, 'INVALID_INPUT'],
      ['tutor khoá kế thừa', bk(), tutor('toString'), NOW, 'INVALID_INPUT'],
      ['tutor buổi đã có kết quả', done('COMPLETED'), tutor('TUTOR_FAULT'), NOW, 'INVALID_INPUT'],
      ['tutor buổi đã huỷ', bk({ status: 'CANCELLED_STUDENT' }), tutor('COMPLETED'), NOW, 'INVALID_INPUT'],
      ['tutor buổi Không hoàn thành', done('NOT_COMPLETED', { auto_reason: 'TUTOR_NO_UPDATE' }), tutor('COMPLETED'), NOW, 'RESULT_CLOSED'],
      ['tutor đồng ý báo cáo', reported, tutor('TUTOR_FAULT'), NOW, 'OK', { tutor_claim: 'TUTOR_FAULT' }],
      ['tutor nói đã dạy', reported, tutor('COMPLETED'), NOW, 'OK', { tutor_claim: 'COMPLETED', dispute: 'OPEN' }],
      ['tutor nói lỗi học viên, chưa xác nhận', reported, tutor('STUDENT_FAULT'), NOW, 'NEED_CONFIRM'],
      ['tutor nói lỗi học viên', reported, tutor('STUDENT_FAULT', true), NOW, 'OK', { tutor_claim: 'STUDENT_FAULT', dispute: 'OPEN' }],
      ['tutor trả lời quá hạn', reported, tutor('COMPLETED'), LATE, 'RESULT_CLOSED'],
      ['tutor đã trả lời', Object.assign({}, reported, { tutor_claim: 'TUTOR_FAULT' }), tutor('COMPLETED'), NOW, 'INVALID_INPUT'],
      ['admin đã ghi đè báo cáo', reported, tutor('COMPLETED'), NOW, 'INVALID_INPUT', null, { adminResult: true }],
      ['học viên trước giờ học', bk(), student('TUTOR_FAULT', true), at(12, 18), 'TOO_EARLY'],
      ['học viên chưa xác nhận', bk(), student('TUTOR_FAULT'), NOW, 'NEED_CONFIRM'],
      ['học viên báo lỗi tutor', bk(), student('TUTOR_FAULT', true), at(12, 19), 'OK', rep('TUTOR_FAULT', res('TUTOR_ABSENT', 'hv@s.test'))],
      ['học viên tự báo, chưa xác nhận', bk(), student('STUDENT_FAULT'), NOW, 'NEED_CONFIRM'],
      ['học viên tự báo buổi chưa có kết quả', bk(), student('STUDENT_FAULT', true), NOW, 'OK', rep('STUDENT_FAULT', res('STUDENT_ABSENT', 'hv@s.test'))],
      ['học viên tự báo buổi Hoàn thành', done('COMPLETED'), student('STUDENT_FAULT', true), NOW, 'OK', rep('STUDENT_FAULT', res('STUDENT_ABSENT', 'hv@s.test', { tutor_claim: 'COMPLETED' }))],
      ['học viên tự báo buổi đã vắng học viên', done('STUDENT_ABSENT'), student('STUDENT_FAULT', true), NOW, 'INVALID_INPUT'],
      ['học viên tự báo quá hạn', bk(), student('STUDENT_FAULT', true), LATE, 'REPORT_CLOSED'],
      ['tự báo rồi: tutor nói đã dạy', selfReported, tutor('COMPLETED'), NOW, 'OK', { tutor_claim: 'COMPLETED' }],
      ['tự báo rồi: tutor đồng ý', selfReported, tutor('STUDENT_FAULT', true), NOW, 'OK', { tutor_claim: 'STUDENT_FAULT' }],
      ['tự báo rồi: tutor nhận lỗi tutor', selfReported, tutor('TUTOR_FAULT'), NOW, 'OK', { tutor_claim: 'TUTOR_FAULT', dispute: 'OPEN' }],
      ['tự báo rồi: tutor trả lời quá hạn', selfReported, tutor('COMPLETED'), LATE, 'RESULT_CLOSED'],
      ['tự báo rồi thì không kháng cáo', selfReported, student('APPEAL', true), NOW, 'INVALID_INPUT'],
      ['mã báo cũ', bk(), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
      ['kháng cáo buổi chưa có kết quả', bk(), student('APPEAL', true), NOW, 'INVALID_INPUT'],
      ['học viên báo quá hạn', bk(), student('TUTOR_FAULT', true), LATE, 'REPORT_CLOSED'],
      ['báo buổi tutor ghi Hoàn thành', done('COMPLETED'), student('TUTOR_FAULT', true), NOW, 'OK', rep('TUTOR_FAULT', { dispute: 'OPEN', tutor_claim: 'COMPLETED' })],
      ['hạn tính từ lúc tutor ghi', done('COMPLETED'), student('TUTOR_FAULT', true), at(17, 8), 'OK', rep('TUTOR_FAULT', { dispute: 'OPEN', tutor_claim: 'COMPLETED' })],
      ['quá hạn từ lúc tutor ghi', done('COMPLETED'), student('TUTOR_FAULT', true), at(17, 9), 'REPORT_CLOSED'],
      ['kháng cáo buổi Hoàn thành (8.2.4)', done('COMPLETED'), student('APPEAL', true), NOW, 'OK', rep('APPEAL', { dispute: 'OPEN', tutor_claim: 'COMPLETED' })],
      ['kháng cáo buổi Hoàn thành chưa xác nhận lần hai', done('COMPLETED'), student('APPEAL', false), NOW, 'NEED_CONFIRM'],
      ['kháng cáo buổi Hoàn thành quá hạn', done('COMPLETED'), student('APPEAL', true), at(17, 9), 'REPORT_CLOSED'],
      ['kháng cáo buổi Hoàn thành do admin ghi', done('COMPLETED'), student('APPEAL', true), NOW, 'INVALID_INPUT', null, { adminResult: true }],
      ['kháng cáo buổi Vắng tutor', done('TUTOR_ABSENT'), student('APPEAL', true), NOW, 'INVALID_INPUT'],
      ['kháng cáo vắng học viên', done('STUDENT_ABSENT'), student('APPEAL', true), NOW, 'OK', rep('APPEAL', { dispute: 'OPEN', tutor_claim: 'STUDENT_FAULT' })],
      ['báo lỗi tutor trên buổi vắng học viên', done('STUDENT_ABSENT'), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT'],
      ['kết quả do admin ghi', done('COMPLETED'), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT', null, { adminResult: true }],
      ['buổi đã Vắng tutor', done('TUTOR_ABSENT'), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT'],
      ['đã tranh chấp', done('COMPLETED', { dispute: 'CLOSED' }), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT'],
      ['đã báo rồi', done('COMPLETED', { student_report: 'TUTOR_FAULT' }), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT'],
      ['buổi đã huỷ', bk({ status: 'CANCELLED_ADMIN' }), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT'],
      ['buổi Không hoàn thành', done('NOT_COMPLETED'), student('TUTOR_FAULT', true), NOW, 'INVALID_INPUT'],
      ['hết hạn chưa tới', bk(), system, at(15, 19, 29), 'TOO_EARLY'],
      ['hết hạn', bk(), system, LATE, 'OK', res('NOT_COMPLETED', 'SYSTEM', { auto_reason: 'TUTOR_NO_UPDATE' })],
      ['hết hạn: học viên đã báo thì giữ', reported, system, LATE, 'INVALID_INPUT'],
      ['không có buổi', null, tutor('COMPLETED'), NOW, 'NOT_FOUND'],
      ['người lạ', bk(), { by: 'ADMIN', choice: 'COMPLETED' }, NOW, 'INVALID_INPUT']
    ];
    table.forEach(([name, b, action, now, reason, patch, more]) => {
      const before = JSON.stringify(b);
      const r = api.lessonOutcome_(b, action, now, Object.assign({}, cfg, more));
      assert.strictEqual(r.reason, reason, name);
      assert.strictEqual(r.ok, reason === 'OK', name);
      const want = patch && Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === 'NOW' ? now : v]));
      assert.deepStrictEqual(r.patch && Object.assign({}, r.patch), want || null, name);
      assert.strictEqual(JSON.stringify(b), before, name + ': hàm thuần không sửa buổi');
    });
  });

  const login = (api, uid) => api.apiExchangeToken(api.withLock_(() => api.createLoginLinkInLock_(api.userById_(uid))).match(/t=([a-f0-9]{64})/)[1]).data.sessionToken;

  t('I381', '8.2.0: API kết quả và báo buổi; home có view, canReport, partner, lịch sử theo trang, khung nhắc tutor; bảo trì; API khung trả dạng rỗng', () => {
    const c = mk(), { api } = c;
    c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '19:00', ['T001']);
    const [a, b] = c.book('S003', [[K(13, 10), '19:00'], [K(14, 10), '19:00']]).map(x => x.bookingId);
    const st = login(api, 'S003'), tt = login(api, 'T001'), at = login(api, 'A01');
    c.at('2026-10-14 20:00');
    assert.strictEqual(api.apiStudentReport(st, a, 'TUTOR_FAULT', false, 'r0000001').reason, 'NEED_CONFIRM');
    assert.strictEqual(api.apiTutorSubmitResult(tt, b, 'STUDENT_FAULT', false, 'r0000002').reason, 'NEED_CONFIRM');
    assert.ok(api.apiTutorSubmitResult(tt, b, 'STUDENT_FAULT', true, 'r0000003').ok);
    assert.strictEqual(c.row('BOOKINGS', b).status, 'STUDENT_ABSENT');
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_FAULT', true, 'r0000004').ok);
    assert.strictEqual(c.row('BOOKINGS', a).status, 'TUTOR_ABSENT');
    let th = api.apiTutorHome(tt).data;
    const open = th.schedule.toConfirm.find(x => x.bookingId === a);
    assert.deepStrictEqual([open.studentReport, open.dueAt, open.partner.id], ['TUTOR_FAULT', '16/10/2026 19:30', 'S003']);
    assert.deepStrictEqual(th.banners, [{ kind: 'RESULT_DUE', bookingId: a, key: open.key, date: '2026-10-13', slot: '19:00', student: 'Học viên 3', dueAt: '16/10/2026 19:30', urgent: false }]);
    assert.deepStrictEqual(th.history.map(x => [x.bookingId, x.view.labelKey, x.canChoose, x.partner.id]), [[b, 'st.STUDENT_ABSENT', false, 'S003'], [a, 'st.TUTOR_ABSENT', true, 'S003']]);
    assert.ok(api.apiTutorSubmitResults(tt, [{ bookingId: a, result: 'COMPLETED' }], 'r0000005').data.items[0].ok);
    assert.deepStrictEqual([c.row('BOOKINGS', a).status, c.row('BOOKINGS', a).tutor_claim, c.row('BOOKINGS', a).dispute], ['TUTOR_ABSENT', 'COMPLETED', 'OPEN']);
    th = api.apiTutorHome(tt).data;
    assert.deepStrictEqual([th.schedule.toConfirm.length, th.banners.length, th.history.length], [0, 0, 2]);
    const sh = api.apiStudentHome(st).data, row = (id) => sh.history.find(x => x.bookingId === id);
    assert.deepStrictEqual([row(a).view, row(a).disputed, row(a).canReport], [{ code: 'DISPUTED', tone: 'warn', labelKey: 'st.DISPUTED' }, true, []]);
    assert.deepStrictEqual([row(b).canReport, row(b).reportUntil, row(b).partner], [['APPEAL'], '17/10/2026 20:00', { id: 'T001', name: api.userById_('T001').name, avatarAt: '' }]);
    assert.strictEqual(sh.historyMore, false);
    // Trang lịch sử và giới hạn ngày
    api.withLock_(() => { const tb = api.table_('CONFIG'), r = tb.byId('HISTORY_PAGE'); if (r) tb.update(r, { value: '1' }); else tb.insert({ key: 'HISTORY_PAGE', value: '1' }); });
    api.clearConfigCache_();
    assert.deepStrictEqual([api.apiHistory(st, 0).data, api.apiHistory(st, 1).data].map(d => [d.items.map(x => x.bookingId), d.more]), [[[b], true], [[a], false]]);
    // D20: tutor có cỡ trang riêng (60), không theo HISTORY_PAGE của học viên.
    assert.deepStrictEqual([api.apiHistory(tt, 0).data.items.map(x => x.bookingId), api.apiHistory(tt, 1).data.items.map(x => x.bookingId)], [[b, a], [a]]);
    api.withLock_(() => api.table_('CONFIG').insert({ key: 'HISTORY_PAGE_TUTOR', value: '1' }));
    api.clearConfigCache_();
    assert.deepStrictEqual([api.apiHistory(tt, 0).data.items.map(x => x.bookingId), api.apiHistory(tt, 0).data.more], [[b], true]);
    assert.strictEqual(api.apiHistory(at, 0).reason, 'FORBIDDEN');
    c.at('2026-12-13 09:00');
    assert.deepStrictEqual(api.apiHistory(login(api, 'S003'), 0).data.items.map(x => x.bookingId), [b], 'quá 60 ngày không hiện');
    // API khung và trang quản trị
    const s2 = login(api, 'S003'), a2 = login(api, 'A01');
    // hai API không còn là khung (chi tiết ở test/u_ops.js)
    assert.ok(api.apiMyNotices(s2, 0).ok);
    assert.ok(api.apiMyNoticesSeen(s2, 'r0000006').ok);
    assert.deepStrictEqual([api.apiAvatars(a2, ['S003']).data, api.apiSetAvatar(a2, '', 'r0000007').data], [{}, { at: '' }]);
    assert.ok(/^https:/.test(api.apiAdminExportMonth(a2, '2026-10', 'r0000008').data.url));
    const people = api.apiAdminPeople(a2).data, tu = people.tutors.find(x => x.id === 'T001'), stu = people.students.find(x => x.id === 'S003');
    assert.deepStrictEqual([tu.avatarAt, tu.upcoming, tu.toConfirm, stu.avatarAt], ['', 0, 0, '']);
    assert.ok('left' in stu && 'endDate' in stu && 'state' in stu);
    api.setMaintMode_('CLOSED', 'test');
    ['apiHistory', 'apiMyNotices', 'apiMyNoticesSeen', 'apiSetAvatar'].forEach(n => assert.strictEqual(api[n](s2, 0, 'r0000009').reason, n === 'apiSetAvatar' ? 'MAINT_READONLY' : 'MAINT_CLOSED', n));
    assert.ok(api.apiSetAvatar(a2, '', 'r0000010').ok, 'admin không bị chặn');
  });

  t('I382', '8.2.0: mọi nhãn view có chữ; menu 1 đổi hạn 48 thành 72 đúng một lần, giữ giá trị admin tự đặt', () => {
    const { api } = mk(), keys = api.contentDefaults_(), now = new Date(2026, 9, 20), base = { date: new Date(2026, 9, 12), slot: '19:00' };
    const rows = Object.keys(api.BOOKING_STATUS).map(status => ({ status })).concat({ status: 'CONFIRMED', dispute: 'OPEN' }, { status: 'NOT_COMPLETED', auto_reason: 'TUTOR_NO_UPDATE' });
    [false, true].forEach(tutor => rows.forEach(r => { const v = api.lessonView_(Object.assign({}, base, r), now, tutor); assert.ok(keys[v.labelKey], v.labelKey); }));
    // Nâng từ 8.1.11 (ô còn 48 thành 72 đã kiểm ở I357): ở đây admin đã tự đặt 96.
    const { env, api: a2 } = load({ props: {} }), data = fxio.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'db_8_1_11.json'), 'utf8'));
    fxio.rebaseRealClock(data, Date.now());
    fxio.restore(env, data);
    env.state.activeUserEmail = env.state.effectiveUserEmail;
    const set = (value) => { a2.withLock_(() => { const tb = a2.table_('CONFIG'); tb.update(tb.byId('RESULT_EXPIRE_AFTER_HOURS'), { value }); }); a2.clearConfigCache_(); };
    const menu1 = () => { assert.ok(a2.setupFirstRun().ok); a2.clearDbCache_(); return String(a2.table_('CONFIG').byId('RESULT_EXPIRE_AFTER_HOURS').value); };
    set('96');
    assert.strictEqual(menu1(), '96', 'admin tự đặt thì giữ');
    set('48');
    assert.strictEqual(menu1(), '48', 'bước chuyển chỉ chạy một lần');
  });

  /** Đặt các buổi cho một học viên, mỗi ngày một buổi 19:00 của tutor T001 (tutor = mã khác nếu muốn). */
  const bookDays = (c, sid, days, tid) => {
    days.forEach(d => c.onlyOpen(K(d, 10), '19:00', [tid || 'T001']));
    return c.book(sid, days.map(d => [K(d, 10), '19:00'])).map(x => { assert.ok(x.ok, JSON.stringify(x)); return x.bookingId; });
  };
  const adminPick = (c, id, value) => {
    const { api } = c;
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(id), { admin_action: value }));
    return api.handleAdminEdit_('BOOKINGS', 'admin_action', id, value, EMAIL.ADMIN);
  };
  const events = (c, id) => c.rows('NOTIFICATIONS').filter(n => n.entity_id === id && n.event !== 'BOOKED').map(n => n.event);
  const logs = (c, id) => c.rows('ACTIVITY_LOG').filter(l => l.entity_id === id && /REPORT|APPEAL|SESSION|DISPUTE|AUTO|NOT_COMPLETED/.test(l.action)).map(l => l.action);
  /** Tiền, lượt của T001 tháng 10 ở mọi nơi tính lương. */
  const paid = (c) => {
    const { api } = c, rep = api.computeMonthReport_(2026, 10).tutors.T001, web = api.adminReport_('2026-10').tutors.find(x => x.id === 'T001');
    const units = c.rows('BOOKINGS').filter(b => b.tutor_id === 'T001').reduce((n, b) => n + api.payUnits_(b, api.cfgList_('PAYROLL_STATUSES')), 0);
    const lines = api.payrollFor_(2026, 10).detail.tutors.T001.units, stats = api.tutorMonthStats_('T001').months[0].payable, month = api.adminStats_(7).month.payable;
    assert.deepStrictEqual([web.payable, units, lines, stats, month], [rep.payable, rep.payable, rep.payable, rep.payable, rep.payable], 'mọi nơi cùng một số');
    return rep.payable;
  };

  t('I383', '8.2.0: tranh chấp (tutor trước, học viên trước, kháng cáo): sự kiện và nhật ký riêng, tạm giữ lương ở mọi nơi, admin chọn kết quả hay giữ nguyên thì đóng; học viên không thấy lý do lương; sai người thì không được', () => {
    const c = mk(), { api } = c;
    const [a, b, d, e] = bookDays(c, 'S003', [14, 15, 16, 17]);
    const st = login(api, 'S003'), tt = login(api, 'T001'), at = login(api, 'A01');
    c.at('2026-10-17 19:00');
    // Người khác, vai khác
    assert.strictEqual(api.apiStudentReport(login(api, 'S008'), a, 'TUTOR_FAULT', true, 'r1000001').reason, 'FORBIDDEN');
    assert.strictEqual(api.apiTutorSubmitResult(login(api, 'T002'), a, 'COMPLETED', true, 'r1000002').reason, 'FORBIDDEN');
    assert.strictEqual(api.apiStudentReport(tt, a, 'TUTOR_FAULT', true, 'r1000003').reason, 'FORBIDDEN');
    // a: học viên trước, tutor nói khác. b: tutor trước, học viên báo. d: kháng cáo. e: học viên trước, tutor đồng ý.
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_FAULT', true, 'r1000004').ok);
    assert.ok(api.apiTutorSubmitResult(tt, b, 'COMPLETED', false, 'r1000005').ok);
    assert.ok(api.apiTutorSubmitResult(tt, d, 'STUDENT_FAULT', true, 'r1000006').ok);
    assert.ok(api.apiStudentReport(st, e, 'TUTOR_FAULT', true, 'r1000007').ok);
    assert.strictEqual(paid(c), 2, 'b và d đang có lương');
    assert.ok(api.apiTutorSubmitResult(tt, a, 'COMPLETED', false, 'r1000008').ok);
    assert.ok(api.apiStudentReport(st, b, 'TUTOR_FAULT', true, 'r1000009').ok);
    assert.ok(api.apiStudentReport(st, d, 'APPEAL', true, 'r1000010').ok);
    assert.ok(api.apiTutorSubmitResult(tt, e, 'TUTOR_FAULT', false, 'r1000011').ok);
    const row = (id) => c.row('BOOKINGS', id), pick = (id) => [row(id).status, row(id).dispute, row(id).tutor_claim];
    assert.deepStrictEqual([a, b, d, e].map(pick), [['TUTOR_ABSENT', 'OPEN', 'COMPLETED'], ['COMPLETED', 'OPEN', 'COMPLETED'], ['STUDENT_ABSENT', 'OPEN', 'STUDENT_FAULT'], ['TUTOR_ABSENT', '', 'TUTOR_FAULT']]);
    assert.deepStrictEqual([a, b, d, e].map(id => events(c, id)), [['STUDENT_REPORT', 'DISPUTE_OPENED'], ['RESULT_COMPLETED', 'DISPUTE_OPENED'], ['RESULT_STUDENT_ABSENT', 'STUDENT_APPEAL'], ['STUDENT_REPORT', 'RESULT_TUTOR_ABSENT']]);
    assert.deepStrictEqual([logs(c, a), logs(c, d), logs(c, e)], [['STUDENT_REPORT', 'SESSION_RESULT', 'DISPUTE_OPENED'], ['SESSION_RESULT', 'STUDENT_APPEAL', 'DISPUTE_OPENED'], ['STUDENT_REPORT', 'SESSION_RESULT']]);
    c.rows('NOTIFICATIONS').filter(n => /DISPUTE|APPEAL|REPORT/.test(n.event)).forEach(n => assert.deepStrictEqual([n.student_id, n.tutor_id], ['S003', 'T001'], n.event));
    assert.strictEqual(paid(c), 0, 'tạm giữ cả b, d');
    // Cảnh báo chưa nên chốt lương, trang quản trị
    const line = api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === b);
    assert.deepStrictEqual([line.reasonCode, line.special, line.paid], ['DISPUTED', true, false]);
    assert.ok(/^Đang xem xét/.test(line.reasonVi), line.reasonVi);
    assert.strictEqual(api.adminReport_('2026-10').totals.waiting, 3);
    let info = api.apiAdminActionInfo(at, 'booking', b).data;
    assert.deepStrictEqual(info.choices.map(x => x.key), ['COMPLETE', 'ABSENT_STUDENT', 'ABSENT_TUTOR']);
    assert.deepStrictEqual([info.dispute.open, info.dispute.student, info.dispute.tutor, info.booking.disputed], [true, 'TUTOR_FAULT', 'COMPLETED', true]);
    const keep = info.choices.find(x => x.current);   // 8.2.2: giữ nguyên = chọn lại kết quả đang có
    assert.deepStrictEqual([keep.closesDispute, keep.out.paid, keep.out.wasPaid, keep.out.deducts], [true, true, false, true]);
    assert.deepStrictEqual([info.choices[0].out.wasPaid, info.choices[0].out.paid, info.choices[2].out.paid], [false, true, false]);
    // Trang học viên không có lý do lương; tutor và học viên thấy Đang xem xét
    const sh = api.apiStudentHome(st).data, th = api.apiTutorHome(tt).data;
    assert.ok(!/lương|AUTO_DONE|TUTOR_NO_UPDATE|unpaid|not paid/i.test(JSON.stringify(sh)));
    assert.deepStrictEqual([sh, th].map(h => h.history.find(x => x.bookingId === b).view.code), ['DISPUTED', 'DISPUTED']);
    // Admin: giữ nguyên (b), cùng kết quả đang có (d), kết quả khác (a). Đang có kết quả thì xác nhận lần hai.
    c.at('2026-10-18 09:00');
    assert.ok(adminPick(c, b, 'Hoàn thành').ok);
    assert.deepStrictEqual(pick(b), ['COMPLETED', 'CLOSED', 'COMPLETED']);
    assert.strictEqual(paid(c), 1);
    // 8.2.2 (E5): chọn lại đúng kết quả đang có là giữ nguyên, không hỏi xác nhận.
    assert.ok(adminPick(c, d, 'Vắng học viên / Lỗi kỹ thuật học viên').ok);
    info = api.apiAdminActionInfo(at, 'booking', a).data;
    // Web: buổi đã Vắng tutor vẫn chọn Vắng tutor được vì đang tranh chấp (8.2.2: giữ nguyên, không hỏi lần hai).
    assert.ok(api.apiAdminAct(at, 'booking', a, 'ABSENT_TUTOR', '', info.state, '', 'r1000012').ok);
    assert.deepStrictEqual([a, b, d].map(id => row(id).dispute), ['CLOSED', 'CLOSED', 'CLOSED']);
    assert.strictEqual(paid(c), 2, 'b, d theo trạng thái; a vắng tutor');
    [a, b, d].forEach(id => {
      assert.strictEqual(events(c, id).filter(x => x === 'DISPUTE_CLOSED').length, 1, id);
      assert.strictEqual(logs(c, id).filter(x => x === 'DISPUTE_CLOSED').length, 1, id);
    });
    assert.strictEqual(api.adminReport_('2026-10').totals.waiting, 0);
    assert.strictEqual(api.apiStudentReport(st, b, 'TUTOR_FAULT', true, 'r1000013').reason, 'INVALID_INPUT', 'đã quyết thì không báo lại');
  });

  t('I384', '8.2.0: hết 72 giờ: TUTOR_NO_UPDATE là kết quả cuối (khoá ngày gói, không việc cho admin, admin vẫn đổi được); NOT_COMPLETED kiểu cũ giữ nghĩa cũ; bảo trì dời mốc', () => {
    const c = mk(), { api } = c;
    const [a] = bookDays(c, 'S002', [14]), [b] = bookDays(c, 'S003', [14], 'T002');
    c.at('2026-10-15 20:00'); api.hourlyJob();
    c.at('2026-10-17 19:29'); api.hourlyJob();
    assert.strictEqual(c.row('BOOKINGS', a).status, 'CONFIRMED', 'chưa tới 72 giờ');
    api.setMaintMode_('CLOSED', 'test'); c.at('2026-10-17 20:00'); api.hourlyJob();
    assert.strictEqual(c.row('BOOKINGS', a).status, 'CONFIRMED', 'bảo trì không chuyển');
    api.setMaintMode_('OFF', 'test'); c.at('2026-10-18 19:59'); api.hourlyJob();
    assert.strictEqual(c.row('BOOKINGS', a).status, 'CONFIRMED', 'còn đủ 24 giờ sau bảo trì');
    c.at('2026-10-18 20:01'); api.hourlyJob();
    const row = c.row('BOOKINGS', a);
    assert.deepStrictEqual([row.status, row.auto_reason, row.result_by], ['NOT_COMPLETED', 'TUTOR_NO_UPDATE', 'SYSTEM']);
    assert.deepStrictEqual([c.sp('SP00002').start_source, c.keyOf(c.sp('SP00002').start_date_locked)], ['LOCKED', '2026-10-14']);
    // D11: buổi đã có kết quả thì job xoá lời nhắc (RESULT_OVERDUE) ngay trong lượt đó; vết còn ở nhật ký.
    assert.deepStrictEqual(events(c, a), ['RESULT_AUTO_DONE']);
    assert.ok(c.rows('ACTIVITY_LOG').some(l => l.entity_id === a && l.action === 'RESULT_OVERDUE'));
    assert.deepStrictEqual(logs(c, a).filter(x => /AUTO|NOT_COMPLETED/.test(x)), ['RESULT_AUTO_DONE']);
    const now = new Date(2026, 9, 18, 20, 30), kinds = () => api.adminPendingTasks_(now).filter(x => !x.notif && x.ref.row.booking_id === a).map(x => x.kind);
    assert.deepStrictEqual([kinds(), api.adminLessonsWaiting_(c.rows('BOOKINGS'), now).length], [[], 0], 'không việc cho admin');
    assert.ok(!api.adminNeedsAction_(c.row('BOOKINGS', a), now));
    assert.deepStrictEqual(api.adminBookingChoices_(c.row('BOOKINGS', a), now), ['COMPLETE', 'ABSENT_STUDENT', 'ABSENT_TUTOR']);
    assert.strictEqual(api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === a).reasonCode, 'AUTO_DONE');
    // Học viên: Hoàn thành, không lý do lương; tutor: không lương.
    const sh = api.apiStudentHome(login(api, 'S002')).data.history[0], th = api.apiTutorHome(login(api, 'T001')).data;
    assert.deepStrictEqual([sh.view, sh.canReport], [{ code: 'AUTO_DONE', tone: 'ok', labelKey: 'st.AUTO_DONE' }, ['APPEAL']]);   // 8.2.4: buổi Hoàn thành chỉ còn nút Kháng cáo
    assert.deepStrictEqual([th.schedule.notDone[0].view.labelKey, th.history[0].view.tone, th.banners.length], ['t.st.AUTO_DONE', 'bad', 0]);
    // Kiểu cũ (auto_reason trống): chờ admin, chưa khoá, như trước.
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(b), { status: 'NOT_COMPLETED', auto_reason: '' }));
    api.withLock_(() => api.recomputeStudentPackages_('S003', 'SYSTEM'));
    const old = c.row('BOOKINGS', b);
    assert.ok(!api.bookingAnchors_(old) && !api.bookingFinal_(old, now, 48) && !api.adminHandled_(old) && api.adminNeedsAction_(old, now));
    assert.strictEqual(api.adminLessonsWaiting_(c.rows('BOOKINGS'), now).length, 1);
    assert.strictEqual(api.payUnits_(old, api.cfgList_('PAYROLL_STATUSES')), 0);
    // Admin đổi lại được: Vắng tutor thì ngày bắt đầu chọn lại.
    assert.ok(adminPick(c, a, 'Vắng tutor / Lỗi kỹ thuật tutor').ok);
    assert.deepStrictEqual([c.row('BOOKINGS', a).status, c.sp('SP00002').start_source === 'LOCKED'], ['TUTOR_ABSENT', false]);
  });

  t('I385', '8.2.0: nhắc tutor hai mốc (24 giờ sau buổi, 24 giờ trước hạn), mỗi mốc một lần, không nhắc khi đã có kết quả hay đang xin huỷ; gửi hỏng thì bỏ dấu; đổi hạn trong CONFIG vẫn đúng', () => {
    const c = mk(), { api } = c;
    // Hàm gửi thư giả (T2 viết hàm thật): khai báo sau cùng nên đè hàm ở Notify.gs, ghi lại đúng bốn tham số. Mỗi lượt job là một lượt chạy mới.
    const source = combinedSource() + '\nfunction mailTutorResults_(tutor, due, last, expired) { Logger.log("STUB " + JSON.stringify([tutor.user_id].concat([due, last, expired].map(function (l) { return l.map(function (x) { return x.booking.booking_id; }); })))); return !props_().getProperty("STUB_FAIL"); }';
    const sent = () => c.env.logs.filter(l => l.indexOf('STUB ') === 0).map(l => JSON.parse(l.substring(5)));
    api.withLock_(() => {
      const tb = api.table_('EMAIL_TEMPLATES');   // mẫu TUTOR_RESULT_LAST do T2 thêm; chưa có thì thêm tạm
      if (!tb.byId('TUTOR_RESULT_LAST')) tb.insert({ key: 'TUTOR_RESULT_LAST', audience: 'TUTOR', active: true, subject: 'x', body_html: 'x' });
    });
    const [a, b] = bookDays(c, 'S003', [13, 14]);
    const at = (s) => { c.at(s); const n = sent().length; attach(c.env, source).hourlyJob(); api.clearDbCache_(); return sent().slice(n); };
    const marks = (id) => { const r = c.row('BOOKINGS', id); return [!!r.result_mail_at, !!r.result_mail2_at]; };
    assert.deepStrictEqual(at('2026-10-14 19:00'), [], 'chưa đủ 24 giờ');
    assert.deepStrictEqual(at('2026-10-14 20:00'), [['T001', [a], [], []]]);
    assert.deepStrictEqual(at('2026-10-14 21:00'), [], 'mỗi mốc một lần');
    c.env.state.props.STUB_FAIL = '1';
    assert.deepStrictEqual(at('2026-10-15 20:00'), [['T001', [b], [a], []]], 'hạn a 16/10 19:30');
    assert.deepStrictEqual([marks(a), marks(b)], [[true, false], [false, false]], 'gửi hỏng: bỏ dấu của lượt này');
    delete c.env.state.props.STUB_FAIL;
    assert.deepStrictEqual(at('2026-10-15 21:00'), [['T001', [b], [a], []]]);
    assert.ok(api.submitSessionResultFor_('T001', b, 'COMPLETED', EMAIL.T001).ok);
    assert.deepStrictEqual(at('2026-10-16 20:00'), [['T001', [], [], [a]]], 'b đã có kết quả: không nhắc; a hết hạn');
    // Đổi hạn: 40 giờ, nhắc cuối 24 giờ trước: tới cả hai mốc cùng lượt thì chỉ gửi lần cuối. Xin huỷ đang chờ thì không nhắc.
    const cfg = (key, value) => api.withLock_(() => { const tb = api.table_('CONFIG'), r = tb.byId(key); if (r) tb.update(r, { value }); else tb.insert({ key, value }); });
    cfg('RESULT_EXPIRE_AFTER_HOURS', '40'); cfg('RESULT_EXPIRE_AFTER_NOTICE_HOURS', '1');
    api.clearConfigCache_();
    const [d, e] = bookDays(c, 'S002', [19, 20]);
    api.withLock_(() => { const tb = api.table_('AVAILABILITY'); tb.update(api.availRow_('T001', api.table_('BOOKINGS').byId(e).date, '19:00'), { status: 'CANCEL_PENDING' }); });
    assert.deepStrictEqual(at('2026-10-20 19:00'), [['T001', [], [d], []]], 'hạn d 21/10 11:30');
    assert.deepStrictEqual(marks(d), [true, true]);
    assert.deepStrictEqual(at('2026-10-20 20:00'), []);
    const late = at('2026-10-21 10:00');
    assert.ok(!JSON.stringify(late).includes(e), JSON.stringify(late));
  });

  t('I386', '8.2.0, 8.2.4: lời nhắc xác nhận đúng một dòng mỗi buổi, chỉ cho tutor: trang quản trị không hiện, không đếm, trước và sau khi có kết quả', () => {
    const c = mk(), { api } = c;
    const [a] = bookDays(c, 'S003', [13]);
    c.at('2026-10-14 20:00'); api.hourlyJob();
    c.at('2026-10-14 21:00'); api.hourlyJob();
    assert.strictEqual(c.rows('NOTIFICATIONS').filter(n => n.event === 'RESULT_OVERDUE').length, 1);
    const at = login(api, 'A01');
    const seen = () => {
      const home = api.apiAdminHome(at).data, people = api.apiAdminPeople(at).data, feed = api.apiAdminNotifications(at, {}).data.items;
      return [home.unread.CRITICAL, feed.filter(n => n.event === 'RESULT_OVERDUE').length, people.tutors.find(x => x.id === 'T001').unread, api.apiAdminPerson(at, 'T001').data.notifications.filter(n => n.event === 'RESULT_OVERDUE').length];
    };
    const before = seen();
    assert.deepStrictEqual(before.slice(0, 2).concat(before[3]), [0, 0, 0], '8.2.4: không phải việc của admin nên không hiện, không đếm');
    assert.ok(!api.adminNeedsAction_(c.row('BOOKINGS', a), api.getNow_()) && api.adminBookingChoices_(c.row('BOOKINGS', a), api.getNow_()).length === 3, 'admin vẫn ghi được kết quả trong Chi tiết');
    assert.ok(api.overdueLive_(c.row('BOOKINGS', a)));
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(a), { status: 'COMPLETED' }));
    assert.deepStrictEqual(seen(), [0, 0, before[2], 0]);
    assert.ok(!api.overdueLive_(c.row('BOOKINGS', a)) && !api.overdueLive_(null));
  });

  t('I387', '8.2.0: tutor đang xin huỷ buổi mà học viên đã báo thì vẫn trả lời được (không tự có lương); buổi chưa ai báo vẫn bị chặn', () => {
    const c = mk(), { api } = c;
    const [a, b] = bookDays(c, 'S003', [13, 14]);
    const st = login(api, 'S003'), tt = login(api, 'T001');
    api.withLock_(() => [a, b].forEach(id => { const bk = api.table_('BOOKINGS').byId(id); api.table_('AVAILABILITY').update(api.availRow_('T001', bk.date, bk.slot), { status: 'CANCEL_PENDING' }); }));
    c.at('2026-10-14 19:10');
    assert.strictEqual(api.apiTutorSubmitResult(tt, b, 'COMPLETED', false, 'r2000001').reason, 'CANCEL_UNDECIDED');
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_FAULT', true, 'r2000002').ok);
    const item = api.apiTutorHome(tt).data.schedule.toConfirm.find(x => x.bookingId === a);
    assert.strictEqual(item.pendingCancel, false);
    assert.ok(api.apiTutorSubmitResult(tt, a, 'COMPLETED', false, 'r2000003').ok);
    const row = c.row('BOOKINGS', a);
    assert.deepStrictEqual([row.status, row.dispute, api.payUnits_(row, api.cfgList_('PAYROLL_STATUSES'))], ['TUTOR_ABSENT', 'OPEN', 0]);
  });

  t('I388', '8.2.0: học viên tự báo (D21): trừ lượt, tính lương, lời nhắc hết hiệu lực, có sự kiện và nhật ký; trang admin có bookingLink đúng dòng (D19); ngày còn lại của gói; cỡ trang lịch sử 60 tutor, 30 học viên (D20)', () => {
    const c = mk(), { api } = c;
    const [a, b] = bookDays(c, 'S003', [13, 16]);
    const st = login(api, 'S003'), tt = login(api, 'T001'), at = login(api, 'A01');
    c.at('2026-10-14 20:00'); api.hourlyJob();
    assert.strictEqual(c.rows('NOTIFICATIONS').filter(n => n.event === 'RESULT_OVERDUE' && n.entity_id === a && !api.isRead_(n)).length, 1);
    const used = () => api.apiStudentHome(st).data.packages.reduce((n, p) => n + p.sessionsUsed, 0), before = used();
    assert.ok(api.apiStudentReport(st, a, 'STUDENT_FAULT', true, 'r3000001').ok);
    const row = c.row('BOOKINGS', a);
    assert.deepStrictEqual([row.status, row.dispute, row.tutor_claim, row.student_report], ['STUDENT_ABSENT', '', '', 'STUDENT_FAULT']);
    assert.deepStrictEqual([api.payUnits_(row, api.cfgList_('PAYROLL_STATUSES')), used(), paid(c)], [1, before, 1], 'vẫn trừ lượt, tính lương');
    assert.ok(!api.overdueLive_(row));
    assert.strictEqual(c.rows('NOTIFICATIONS').filter(n => n.event === 'RESULT_OVERDUE' && n.entity_id === a && !api.isRead_(n)).length, 0);
    assert.deepStrictEqual([events(c, a), logs(c, a)], [['RESULT_OVERDUE', 'STUDENT_REPORT'], ['STUDENT_REPORT']]);
    const note = c.rows('NOTIFICATIONS').find(n => n.event === 'STUDENT_REPORT' && n.entity_id === a);
    assert.ok(/học viên tự báo/.test(note.message) && /their own/.test(note.message_en), note.message);
    const sh = api.apiStudentHome(st).data, mine = sh.history.find(x => x.bookingId === a);
    assert.deepStrictEqual([mine.canReport, mine.view.code], [[], 'STUDENT_ABSENT']);
    const active = sh.packages.find(p => p.status === 'ACTIVE');
    assert.strictEqual(active.daysLeft, api.diffDays_(api.toMidnight_(api.getNow_()), api.parseDateKey_(active.end)));
    assert.ok(active.daysLeft > 0);
    assert.strictEqual(api.apiTutorHome(tt).data.schedule.toConfirm.find(x => x.bookingId === a).studentReport, 'STUDENT_FAULT');
    // Tutor trả lời "đã dạy": giữ kết quả học viên tự báo, không tranh chấp, thông báo theo kết quả đang ghi
    assert.ok(api.apiTutorSubmitResult(tt, a, 'COMPLETED', false, 'r3000002').ok);
    const after = c.row('BOOKINGS', a);
    assert.deepStrictEqual([after.status, after.dispute, after.tutor_claim], ['STUDENT_ABSENT', '', 'COMPLETED']);
    assert.deepStrictEqual(events(c, a), ['RESULT_OVERDUE', 'STUDENT_REPORT', 'RESULT_STUDENT_ABSENT']);
    assert.ok(!api.apiTutorHome(tt).data.schedule.toConfirm.some(x => x.bookingId === a));
    // Trang quản trị: mọi buổi có link đúng dòng của nó
    const link = (id) => api.rowLink_('BOOKINGS', c.row('BOOKINGS', id)._row), home = api.apiAdminHome(at).data, person = api.apiAdminPerson(at, 'T001').data;
    assert.ok(link(a) && link(a) !== link(b));
    const views = [].concat(person.upcoming, person.history, api.apiAdminLessons(at, '2026-10-13').data.items);
    assert.deepStrictEqual(views.map(v => v.bookingLink), views.map(v => link(v.id)));
    home.tasks.filter(x => x.bookingId).forEach(x => assert.strictEqual(x.bookingLink, link(x.bookingId)));
    const info = api.apiAdminActionInfo(at, 'booking', a).data, one = api.apiAdminBooking(at, a).data;
    assert.deepStrictEqual([info.booking.bookingLink, info.sheetLink, one.bookingLink, one.sheetLink, info.dispute.student], [link(a), link(a), link(a), link(a), 'STUDENT_FAULT']);
    const special = api.adminReport_('2026-10').tutors.find(x => x.id === 'T001').special;
    assert.deepStrictEqual(special.map(l => [l.bookingId, l.bookingLink]), [[a, link(a)]]);
    // D20: cỡ trang theo vai
    api.withLock_(() => { for (let i = 0; i < 61; i++) api.table_('BOOKINGS').insert({ booking_id: 'BK9' + (10000 + i), student_id: 'S003', tutor_id: 'T001', date: api.parseDateKey_('2026-10-01'), slot: '19:00', status: 'COMPLETED' }); });
    const th = api.apiTutorHome(tt).data, stu = api.apiStudentHome(st).data;
    assert.deepStrictEqual([th.history.length, th.historyMore, api.apiHistory(tt, 0).data.items.length, stu.history.length, api.apiHistory(st, 0).data.items.length], [60, true, 60, 30, 30]);
  });
};
