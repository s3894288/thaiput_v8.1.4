/**
 * u_core.js · Test bản 8.2.0 phần lõi (I380 đến I399). Được integration.js gọi: require('./u_core')(t).
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { load } = require('./load'), fxio = require('./tools/fixture_io');
const { mk, K } = require('./scenarios');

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
    const reported = bk({ status: 'TUTOR_ABSENT', student_report: 'TUTOR_ABSENT', result_at: at(12, 19, 40), result_by: 'hv@s.test' });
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
      ['học viên trước giờ học', bk(), student('TUTOR_ABSENT', true), at(12, 18), 'TOO_EARLY'],
      ['học viên chưa xác nhận', bk(), student('TUTOR_ABSENT'), NOW, 'NEED_CONFIRM'],
      ['học viên báo vắng tutor', bk(), student('TUTOR_ABSENT', true), at(12, 19), 'OK', rep('TUTOR_ABSENT', res('TUTOR_ABSENT', 'hv@s.test'))],
      ['học viên báo lỗi kỹ thuật tutor', bk(), student('TUTOR_TECH', true), NOW, 'OK', rep('TUTOR_TECH', res('TUTOR_ABSENT', 'hv@s.test'))],
      ['kháng cáo buổi chưa có kết quả', bk(), student('APPEAL', true), NOW, 'INVALID_INPUT'],
      ['học viên báo quá hạn', bk(), student('TUTOR_ABSENT', true), LATE, 'REPORT_CLOSED'],
      ['báo buổi tutor ghi Hoàn thành', done('COMPLETED'), student('TUTOR_TECH', true), NOW, 'OK', rep('TUTOR_TECH', { dispute: 'OPEN' })],
      ['hạn tính từ lúc tutor ghi', done('COMPLETED'), student('TUTOR_ABSENT', true), at(17, 8), 'OK', rep('TUTOR_ABSENT', { dispute: 'OPEN' })],
      ['quá hạn từ lúc tutor ghi', done('COMPLETED'), student('TUTOR_ABSENT', true), at(17, 9), 'REPORT_CLOSED'],
      ['kháng cáo buổi Hoàn thành', done('COMPLETED'), student('APPEAL', true), NOW, 'INVALID_INPUT'],
      ['kháng cáo vắng học viên', done('STUDENT_ABSENT'), student('APPEAL', true), NOW, 'OK', rep('APPEAL', { dispute: 'OPEN' })],
      ['báo vắng tutor trên buổi vắng học viên', done('STUDENT_ABSENT'), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
      ['kết quả do admin ghi', done('COMPLETED'), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT', null, { adminResult: true }],
      ['buổi đã Vắng tutor', done('TUTOR_ABSENT'), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
      ['đã tranh chấp', done('COMPLETED', { dispute: 'CLOSED' }), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
      ['đã báo rồi', done('COMPLETED', { student_report: 'TUTOR_TECH' }), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
      ['buổi đã huỷ', bk({ status: 'CANCELLED_ADMIN' }), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
      ['buổi Không hoàn thành', done('NOT_COMPLETED'), student('TUTOR_ABSENT', true), NOW, 'INVALID_INPUT'],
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
    assert.strictEqual(api.apiStudentReport(st, a, 'TUTOR_ABSENT', false, 'r0000001').reason, 'NEED_CONFIRM');
    assert.strictEqual(api.apiTutorSubmitResult(tt, b, 'STUDENT_FAULT', false, 'r0000002').reason, 'NEED_CONFIRM');
    assert.ok(api.apiTutorSubmitResult(tt, b, 'STUDENT_FAULT', true, 'r0000003').ok);
    assert.strictEqual(c.row('BOOKINGS', b).status, 'STUDENT_ABSENT');
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_ABSENT', true, 'r0000004').ok);
    assert.strictEqual(c.row('BOOKINGS', a).status, 'TUTOR_ABSENT');
    let th = api.apiTutorHome(tt).data;
    const open = th.schedule.toConfirm.find(x => x.bookingId === a);
    assert.deepStrictEqual([open.studentReport, open.dueAt, open.partner.id], ['TUTOR_ABSENT', '16/10/2026 19:30', 'S003']);
    assert.deepStrictEqual(th.banners, [{ kind: 'RESULT_DUE', bookingId: a, date: '2026-10-13', slot: '19:00', student: 'Học viên 3', dueAt: '16/10/2026 19:30', urgent: false }]);
    assert.deepStrictEqual(th.history.map(x => [x.bookingId, x.view.labelKey]), [[b, 'st.STUDENT_ABSENT']]);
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
    assert.deepStrictEqual(api.apiHistory(tt, 1).data.items.map(x => x.bookingId), [a]);
    assert.strictEqual(api.apiHistory(at, 0).reason, 'FORBIDDEN');
    c.at('2026-12-13 09:00');
    assert.deepStrictEqual(api.apiHistory(login(api, 'S003'), 0).data.items.map(x => x.bookingId), [b], 'quá 60 ngày không hiện');
    // API khung và trang quản trị
    const s2 = login(api, 'S003'), a2 = login(api, 'A01');
    // >>> T3: hai API không còn là khung (chi tiết ở test/u_ops.js)
    assert.ok(api.apiMyNotices(s2, 0).ok);
    assert.ok(api.apiMyNoticesSeen(s2, 'r0000006').ok);
    assert.deepStrictEqual([api.apiAvatars(a2, ['S003']).data, api.apiSetAvatar(a2, '', 'r0000007').data], [{}, { at: '' }]);
    assert.ok(/^https:/.test(api.apiAdminExportMonth(a2, '2026-10', 'r0000008').data.url));
    // <<< T3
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
};

