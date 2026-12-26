/**
 * u_ops.js · Test bản 8.2.0 (I420 đến I449: menu, ẩn dòng, xoá user, xuất tháng, ảnh đại diện, mục Thông báo). Được integration.js gọi: require('./u_ops')(t).
 */
'use strict';
const assert = require('assert');
const { attach } = require('./load');
const { mk, K } = require('./scenarios');

const ADMIN = 'admin.karn@gmail.com';
const at = (mm, dd, h, mi) => new Date(2026, mm - 1, dd, h || 0, mi || 0);
const login = (api, uid) => api.apiExchangeToken(api.withLock_(() => api.createLoginLinkInLock_(api.userById_(uid))).match(/t=([a-f0-9]{64})/)[1]).data.sessionToken;
const DB = (c) => c.env.state.spreadsheets.DB_STAGING_TEST.sheets;
const PNG = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4]).toString('base64');
const JPEG = 'data:image/jpeg;base64,' + Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4, 5, 6, 7, 8]).toString('base64');
const WEBP = 'data:image/webp;base64,' + Buffer.from('RIFFxxxxWEBPVP8 ', 'latin1').toString('base64');

/** Mọi dòng có dữ liệu của mọi tab, dạng chữ (không kể vị trí hàng và cột link trỏ số hàng). */
function dump(c) {
  const out = {};
  Object.keys(DB(c)).forEach(n => {
    const v = DB(c)[n].values, head = (v[0] || []).map(String), link = head.indexOf('link');
    out[n] = v.slice(1).filter(r => r.some(x => x !== '' && x !== false && x !== undefined)).map(r => JSON.stringify(head.map((h, i) => (i === link || r[i] === undefined ? '' : String(r[i])))));
  });
  return out;
}

/** Hai học viên bị xoá thử (S001, S003), một tutor bị xoá thử (T004 chỉ dạy S001), người ở lại (S005, T001). */
function delEnv() {
  const c = mk('2026-10-12 10:00'), { api, env } = c;
  env.state.activeUserEmail = env.state.effectiveUserEmail = ADMIN;
  env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
  env.state.drive.folders.FOLDER_UPLOADS = { id: 'FOLDER_UPLOADS', name: 'Uploads' };
  env.state.drive.folders.FOLDER_BACKUP = { id: 'FOLDER_BACKUP', name: 'Backup' };
  env.state.drive.folders.FOLDER_EXPORT = { id: 'FOLDER_EXPORT', name: 'Export' };
  const file = (id, name, parent) => { env.state.drive.files[id] = { id, name, parent, created: new Date(0) }; return 'https://drive.google.com/file/d/' + id + '/view'; };
  const reg = (id, email, url) => ({ reg_id: id, created_at: at(10, 1), email, name: 'x', package_code: 'PASS_1M', screenshot_url: url, consent: true, kind: 'NEW', admin_action: 'Duyệt', processed_at: at(10, 2) });
  const s1 = file('SHOT_S001', 'R00001_s001.png', 'FOLDER_UPLOADS'), s5 = file('SHOT_S005', 'R00002_s005.png', 'FOLDER_UPLOADS'), stray = file('SHOT_OTHER', 'bang_luong.xlsx', 'FOLDER_X');
  c.putRows('REGISTRATIONS', [reg('R00001', 's001@student.test', s1), reg('R00002', 's005@student.test', s5), reg('R00003', 's001@student.test', stray)]);
  c.putRows('PAYMENTS', [{ payment_id: 'PM00001', date: at(10, 2), student_id: 'S001', package_code: 'PASS_1M', amount_vnd: 111000, screenshot_url: s1, reg_id: 'R00001' },
    { payment_id: 'PM00002', date: at(10, 2), student_id: 'S005', package_code: 'PASS_1M', amount_vnd: 222000, screenshot_url: s5, reg_id: 'R00002' }]);
  c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '19:00', ['T004']); c.onlyOpen(K(15, 10), '19:00', ['T001']);
  c.book('S005', [[K(13, 10), '19:00']]); c.book('S001', [[K(14, 10), '19:00']]);
  const t1 = c.book('S003', [[K(15, 10), '19:00']])[0].bookingId;
  ['S001', 'S003', 'S005', 'T001', 'T004'].forEach(u => { login(api, u); assert.ok(api.apiSetAvatar(login(api, u), PNG, 'avatar_' + u).ok); });
  api.withLock_(() => {
    api.table_('MAIL_LOG').insert({ time: at(10, 12), to: 's001@student.test', subject: 'thư', kind: 'X' });
    api.table_('MAIL_LOG').insert({ time: at(10, 12), to: 's005@student.test', subject: 'thư', kind: 'MKT:A' });
    api.table_('MAIL_LOG').insert({ time: at(10, 12), to: 's005@student.test', subject: 'thư của xs001@student.test', kind: 'X' });
  });
  env.state.props['PKGADM_SP00001'] = '2'; env.state.props['PKGADM_SP00005'] = '1'; env.state.props['COMPNEXT_' + t1] = '{}';
  api.clearDbCache_();
  return { c };
}
/** Chọn các dòng user ở tab USERS rồi chạy menu, trả lời hộp thoại. */
function runMenu(c, userIds, answers) {
  const { api, env } = c;
  const rows = c.rows('USERS').filter(u => userIds.indexOf(u.user_id) !== -1).map(u => u._row);
  env.state.activeSheetName = 'USERS'; env.state.uiLog = []; env.state.uiScript = answers.slice();
  const orig = env.globals.SpreadsheetApp.getActiveSheet;
  env.globals.SpreadsheetApp.getActiveSheet = () => {
    const sh = orig();
    sh.getActiveRangeList = () => ({ getRanges: () => rows.map(r => sh.getRange(r, 1, 1, 1)) });
    return sh;
  };
  try { return api.menuDeleteUsers(); } finally { env.globals.SpreadsheetApp.getActiveSheet = orig; }
}
const PHRASE = (n) => [{ button: 'YES' }, { text: 'XOA ' + n + ' USER STAGING' }];

/** Trạng thái cuối mong đợi sau khi xoá S001, S003, T004. */
function assertDeleted(c, before) {
  const GONE = ['S001', 'S003', 'T004'], now = dump(c);
  const gonePattern = /"(S001|S003|T004|SP00001|SP00003|R00001|R00003|PM00001)"|s001@student\.test"|s003@student\.test|BK000002|BK000003/;
  Object.keys(now).filter(n => ['CONTENT', 'CONFIG', 'EMAIL_TEMPLATES'].indexOf(n) === -1).forEach(n => {
    const rest = now[n].filter(r => !/USERS_DELETED/.test(r));
    rest.forEach(r => assert.ok(!gonePattern.test(r.replace(/thư của xs001@student\.test/, '')), n + ' còn dấu vết: ' + r));
    // Dữ liệu người khác giữ nguyên từng ô: mọi dòng còn lại (trừ dòng mới của lượt này) đã có từ trước.
    if (n !== 'ACTIVITY_LOG') rest.forEach(r => assert.ok(before[n].indexOf(r) !== -1, n + ' có dòng bị sửa: ' + r));
  });
  ['BOOKINGS', 'USERS', 'PAYMENTS', 'REGISTRATIONS', 'STUDENT_PACKAGES', 'AVAILABILITY', 'AUTH', 'AVATARS'].forEach(n => {
    const keep = before[n].filter(r => !/"(S001|S003|T004|SP00001|SP00003|R00001|R00003|PM00001)"|s001@student\.test"/.test(r));
    assert.deepStrictEqual(now[n], keep, n + ': mất dòng của người khác');
  });
  assert.strictEqual(now.MAIL_LOG.filter(r => /s005@student\.test/.test(r)).length, before.MAIL_LOG.filter(r => /s005@student\.test/.test(r)).length);
  const log = c.rows('ACTIVITY_LOG').filter(r => r.action === 'USERS_DELETED');
  assert.strictEqual(log.length, 1, 'đúng một dòng nhật ký việc xoá');
  assert.ok(!/@/.test([log[0].actor, log[0].entity_id, log[0].detail].join(' ')), 'không chứa email: ' + JSON.stringify(log[0]));
  assert.deepStrictEqual(log[0].entity_id.split(',').sort(), GONE.slice().sort());
  const files = c.env.state.drive.files;
  assert.deepStrictEqual([files.SHOT_S001.trashed, !!files.SHOT_S005.trashed, !!files.SHOT_OTHER.trashed], [true, false, false]);
  const live = Object.values(c.env.state.events).filter(e => e.status !== 'cancelled');
  assert.strictEqual(live.length, 1, 'chỉ còn sự kiện của buổi người ở lại');
  assert.deepStrictEqual(Object.keys(c.env.state.props).filter(k => /^(PKGADM|COMPNEXT|USERDEL)/.test(k)), ['PKGADM_SP00005']);
}

module.exports = (t) => {
  t('I420', '8.2.0 Admin xoá users: xem trước, sao lưu, xác nhận 2 lần; xoá mọi dữ liệu của người chọn, không đổi dữ liệu người khác; một dòng nhật ký không chứa email; mã không cấp lại', () => {
    const { c } = delEnv(), { api, env } = c, before = dump(c), mails = env.state.mails.length;
    const tok = login(api, 'S001'); api.clearDbCache_();
    const start = dump(c), removes = () => env.state.calendarCalls.filter(x => x.op === 'remove');
    // Bấm Không ở bước 1, gõ sai ở bước 2: không đổi gì.
    runMenu(c, ['S001', 'S003', 'T004'], [{ button: 'NO' }]);
    const bad = runMenu(c, ['S001', 'S003', 'T004'], [{ button: 'YES' }, { text: 'XOA 2 USER STAGING' }]);
    assert.ok(!bad.ok); assert.deepStrictEqual(dump(c), start);
    const preview = env.state.uiLog[0].msg;
    assert.ok(/BOOKINGS: 2/.test(preview) && /PAYMENTS: 1/.test(preview) && /Ảnh chuyển khoản vào thùng rác: 2/.test(preview) && /Sự kiện Calendar sắp tới bị gỡ \(không gửi thư\): 2/.test(preview) && /1 buổi sắp tới sẽ biến mất/.test(preview), preview);
    const r = runMenu(c, ['S001', 'S003', 'T004'], PHRASE(3));
    assert.ok(r && r.ok, JSON.stringify(r));
    assert.ok(Object.values(env.state.drive.files).some(f => f.parent === 'FOLDER_BACKUP' && /TRUOC_KHI_XOA_USER/.test(f.name)), 'có bản sao');
    assert.deepStrictEqual(r.files.failed, ['SHOT_OTHER'], 'file ngoài thư mục Uploads không bị đụng');
    assertDeleted(c, before);
    assert.strictEqual(env.state.mails.length, mails, 'không gửi thư');
    assert.ok(removes().every(x => x.sendUpdates === 'none'));
    assert.throws(() => api.requireRole_(tok, 'STUDENT'), 'phiên bị thoát ngay');
    // Lương, doanh thu tính lại không còn dấu vết; mã đã xoá không cấp lại.
    api.clearDbCache_();
    const data = api.payrollFor_(2026, 10);
    assert.ok(!data.rep.tutors.T004 && data.rep.revenueTotal === 222000 && !/S001|S003|T004/.test(JSON.stringify(data.detail.lines)));
    assert.strictEqual(api.withLock_(() => api.nextId_('BOOKINGS')), 'BK000004');
    assert.strictEqual(api.withLock_(() => api.nextId_('USERS_TUTOR')), 'T005');
  });

  t('I421', '8.2.0 Admin xoá users bị chặn: admin, tutor còn buổi với học viên không được chọn (nêu tên), email dùng chung, sao lưu hỏng; không đổi gì', () => {
    const { c } = delEnv(), { api, env } = c, before = dump(c);
    runMenu(c, ['A01'], []);
    assert.ok(/là admin hoặc dùng email admin/.test(env.state.uiLog[0].title), JSON.stringify(env.state.uiLog));
    runMenu(c, ['T001', 'S003'], []);
    assert.ok(/Tutor Vân \(T001\) có buổi với học viên không được chọn xoá cùng: Học viên 5 \(S005, 1 buổi\)/.test(env.state.uiLog[0].title), env.state.uiLog[0].title);
    const plan = api.userDeletePlan_({ ACTIVITY_LOG: [], NOTIFICATIONS: [], MAIL_LOG: [], AUTH: [], AVATARS: [], AVAILABILITY: [], BOOKINGS: [], PAYMENTS: [], STUDENT_PACKAGES: [], REGISTRATIONS: [],
      USERS: [{ user_id: 'S1', role: 'STUDENT', email: 'a@x.vn', name: 'A' }, { user_id: 'S2', role: 'STUDENT', email: 'A@x.vn', name: 'B' }] }, ['S1'], { adminEmails: [], now: at(10, 1), resume: null });
    assert.ok(!plan.ok && /dùng chung email/.test(plan.errors.join()));
    delete env.state.drive.folders.FOLDER_BACKUP;
    const r = runMenu(c, ['S001'], PHRASE(1));
    assert.ok(!r.ok && /Không sao lưu được/.test(r.error));
    assert.deepStrictEqual(dump(c), before);
  });

  t('I422', '8.2.0 Admin xoá users bị cắt giữa chừng (mỗi tab, lúc xoá đuôi, lúc gỡ Calendar): chạy menu lại là làm tiếp và ra đúng kết quả', () => {
    const cuts = ['ACTIVITY_LOG', 'NOTIFICATIONS', 'AUTH', 'AVATARS', 'AVAILABILITY', 'BOOKINGS', 'REGISTRATIONS', 'USERS'].map(n => ({ failSetValuesOnce: n }))
      .concat([{ failClearOnce: true }, { calendarRemoveFailNext: 1 }]);
    let interrupted = 0;
    cuts.forEach(cut => {
      const { c } = delEnv(), before = dump(c), why = JSON.stringify(cut);
      Object.assign(c.env.state, cut);
      let failed = false;
      try { const r = runMenu(c, ['S001', 'S003', 'T004'], PHRASE(3)); failed = !r.ok; } catch (e) { failed = true; assert.ok(/giả lập/.test(e.message), why + e.message); }
      c.env.state.failSetValuesOnce = null; c.env.state.failClearOnce = false; c.env.state.calendarRemoveFailNext = 0;
      if (failed) {
        interrupted++;
        assert.ok(c.env.state.props.USERDEL_OPEN, why + ': nhớ việc dở');
        c.api = attach(c.env); c.api.setSimNow_('2026-10-12 10:00');
        const again = runMenu(c, [], PHRASE(3));
        assert.ok(again && again.ok, why + JSON.stringify(again));
      }
      assertDeleted(c, before);
    });
    assert.ok(interrupted >= 7, 'đủ điểm cắt thật: ' + interrupted);
  });

  t('I423', '8.2.0 ẩn dòng BOOKINGS: đủ 500 dòng đang hiện thì ẩn 200 dòng đầu (bỏ qua dòng còn việc chờ), chạy lại không gọi gì, đủ 500 lại ẩn; xoá dòng thì hiện lại rồi ẩn đúng dòng cũ', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    const row = (i, extra) => Object.assign({ booking_id: 'BK' + String(i).padStart(6, '0'), student_id: 'S001', tutor_id: 'T001', date: at(9, 1), slot: '19:00', status: 'COMPLETED' }, extra || {});
    const pending = { 1: { status: 'CONFIRMED' }, 3: { status: 'PENDING_REASSIGN' }, 5: { dispute: 'OPEN' }, 7: { status: 'NOT_COMPLETED' }, 9: { admin_action: 'Đổi tutor' } };
    c.putRows('BOOKINGS', Array.from({ length: 499 }, (x, i) => row(i + 1, pending[i + 1])));
    const sh = () => DB(c).BOOKINGS, hidden = () => Object.keys(sh().hiddenRows || {}).map(Number).sort((a, b) => a - b), calls = () => (env.state.rowCalls || []).filter(x => x.sheet === 'BOOKINGS');
    const run = () => { api.clearDbCache_(); return api.withLock_(() => api.hideOldRowsInLock_(api.getNow_())); };
    run(); assert.strictEqual(hidden().length, 0, '499 dòng: chưa ẩn');
    c.putRows('BOOKINGS', [row(500)]);
    run();
    assert.strictEqual(hidden().length, 200);
    assert.deepStrictEqual(hidden().slice(0, 3), [3, 5, 7], 'hàng 2, 4, 6, 8, 10 (còn việc chờ) không ẩn');
    assert.ok([2, 4, 6, 8, 10].every(r => !sh().hiddenRows[r]));
    const n = calls().length; run(); run(); assert.strictEqual(calls().length, n, 'chạy lại không gọi gì');
    c.putRows('BOOKINGS', Array.from({ length: 199 }, (x, i) => row(501 + i))); run(); assert.strictEqual(hidden().length, 200);
    c.putRows('BOOKINGS', [row(700)]); run(); assert.strictEqual(hidden().length, 400, 'đủ 500 đang hiện thì ẩn thêm 200');
    // Đang ẩn mà sinh việc chờ (kháng cáo) thì hiện lại.
    api.withLock_(() => { const tb = api.table_('BOOKINGS'); tb.update(tb.byId('BK000002'), { dispute: 'OPEN' }); });
    run(); assert.ok(!sh().hiddenRows[3]);
    // Xoá dòng làm nội dung dời lên: hiện lại phần bị dời, lượt sau ẩn đúng theo nội dung.
    api.clearDbCache_(); api.withLock_(() => api.purgeRows_('BOOKINGS', r => r.booking_id > 'BK000100'));
    assert.strictEqual(hidden().length, 0);
    run(); assert.ok(hidden().length === 200 && !sh().hiddenRows[1]);
  });

  t('I424', '8.2.0 ẩn dòng theo tháng: AVAILABILITY, NOTIFICATIONS, ACTIVITY_LOG, AUTH, MAIL_LOG, RELEASE_LOG ẩn dòng các tháng trước; việc chờ và thông báo Khẩn chưa đọc không ẩn; job mỗi giờ gọi', () => {
    const c = mk('2026-11-01 09:00'), { api, env } = c;
    const two = (mk_) => [mk_(at(10, 31, 23)), mk_(at(11, 1, 1))];
    c.putRows('ACTIVITY_LOG', two(d => ({ time: d, actor: 'SYSTEM', action: 'X' })));
    c.putRows('MAIL_LOG', two(d => ({ time: d, to: 'a@b.c', subject: 's', kind: 'K' })));
    c.putRows('AUTH', two((d) => ({ token_hash: 'h' + d.getTime(), user_id: 'S001', kind: 'SESSION', expires_at: at(12, 1), created_at: d })));
    c.putRows('RELEASE_LOG', two(d => ({ at: d, to_version: '8.2.0', kind: 'K', item: 'i', detail: 'd' })));
    c.putRows('NOTIFICATIONS', [{ notif_id: 'N0000001', time: at(10, 1), level: 'CRITICAL', event: 'X', read: false }, { notif_id: 'N0000002', time: at(10, 1), level: 'WARNING', event: 'X', read: true },
      { notif_id: 'N0000003', time: at(10, 1), level: 'INFO', event: 'X', read: false }, { notif_id: 'N0000004', time: at(11, 1), level: 'INFO', event: 'X', read: true }]);
    const s = DB(c), was = {};
    ['ACTIVITY_LOG', 'MAIL_LOG', 'AUTH', 'RELEASE_LOG', 'NOTIFICATIONS', 'AVAILABILITY'].forEach(n => { was[n] = s[n].values.length; });
    s.AVAILABILITY.values[1][s.AVAILABILITY.values[0].indexOf('status')] = 'CANCEL_PENDING';
    s.AVAILABILITY.values[1][s.AVAILABILITY.values[0].indexOf('date')] = at(10, 30);
    s.AVAILABILITY.values[2][s.AVAILABILITY.values[0].indexOf('date')] = at(10, 30);
    api.clearDbCache_(); api.withLock_(() => api.hideOldRowsInLock_(api.getNow_()));
    const hidden = (n) => Object.keys(s[n].hiddenRows || {}).map(Number).sort((a, b) => a - b);
    assert.deepStrictEqual([hidden('MAIL_LOG'), hidden('AUTH'), hidden('RELEASE_LOG')], [[was.MAIL_LOG - 1], [was.AUTH - 1], [was.RELEASE_LOG - 1]]);
    assert.deepStrictEqual(hidden('NOTIFICATIONS'), [was.NOTIFICATIONS - 2, was.NOTIFICATIONS - 1], 'Khẩn chưa đọc và tháng này còn hiện');
    assert.ok(hidden('ACTIVITY_LOG').indexOf(was.ACTIVITY_LOG - 1) !== -1 && hidden('ACTIVITY_LOG').indexOf(was.ACTIVITY_LOG) === -1);
    assert.ok(hidden('AVAILABILITY').indexOf(3) !== -1 && hidden('AVAILABILITY').indexOf(2) === -1);
    const n = env.state.rowCalls.length; api.clearDbCache_(); api.withLock_(() => api.hideOldRowsInLock_(api.getNow_())); assert.strictEqual(env.state.rowCalls.length, n);
    api.clearDbCache_(); assert.strictEqual(api.table_('MAIL_LOG').all().length, was.MAIL_LOG - 1, 'code vẫn đọc đủ dòng ẩn');
    delete s.MAIL_LOG.hiddenRows; delete env.state.props.HIDDEN_STAGING_MAIL_LOG;
    api.hourlyJob(); assert.ok(hidden('MAIL_LOG').length >= 1, 'job mỗi giờ ẩn');
  });

  t('I425', '8.2.0 METRICS: dòng của các tháng trước chuyển sang file lưu trữ rồi xoá, dòng tháng này giữ; nhật ký vẫn theo LOG_KEEP_DAYS', () => {
    const c = mk('2026-11-01 09:00'), { api } = c;
    c.putRows('METRICS', [{ time: at(10, 31, 23), fn: 'a', count: 1 }, { time: at(9, 2), fn: 'b', count: 2 }, { time: at(11, 1, 0), fn: 'c', count: 3 }]);
    c.putRows('ACTIVITY_LOG', [{ time: at(10, 31), actor: 'SYSTEM', action: 'X' }]);
    api.clearDbCache_();
    const res = api.runArchive_();
    const m = res.find(x => x.tab === 'METRICS'); assert.ok(m.archived === 2 && !m.error, JSON.stringify(res));
    assert.deepStrictEqual(c.rows('METRICS').map(r => r.fn), ['c']);
    assert.strictEqual(res.find(x => x.tab === 'ACTIVITY_LOG').archived, 0);
  });

  t('I426', '8.2.0 xuất dữ liệu thô tháng: một file mỗi tháng trong thư mục Export, xuất lại ghi đè đúng file; giá trị thật, không công thức; tổng khớp REPORT_MONTH; chỉ admin; dọn CSV không xoá file này', () => {
    const c = mk('2026-10-31 23:00'), { api, env } = c;
    env.state.drive.folders.FOLDER_EXPORT = { id: 'FOLDER_EXPORT', name: 'Export' };
    api.withLock_(() => { const tb = api.table_('USERS'); tb.update(tb.byId('T001'), { rate_vnd: 100000 }); tb.update(tb.byId('S001'), { name: '=1+1' }); });
    const b = (id, day, status, extra) => Object.assign({ booking_id: id, student_id: 'S001', tutor_id: 'T001', sp_id: 'SP00001', date: at(10, day), slot: '19:00', status }, extra || {});
    c.putRows('BOOKINGS', [b('BK000001', 1, 'COMPLETED'), b('BK000002', 2, 'TUTOR_ABSENT'), b('BK000003', 3, 'COMPLETED', { dispute: 'OPEN' }), b('BK000004', 4, 'TECH_ISSUE', { tech_fault: 'STUDENT' }), b('BK000005', 5, 'NOT_COMPLETED', { auto_reason: 'TUTOR_NO_UPDATE' })]);
    c.putRows('PAYMENTS', [{ payment_id: 'PM00001', date: at(10, 2), student_id: 'S001', package_code: 'PASS_1M', amount_vnd: 111000 }, { payment_id: 'PM00002', date: at(9, 2), student_id: 'S001', package_code: 'PASS_1M', amount_vnd: 1 }]);
    api.clearDbCache_();
    const admin = login(api, 'A01');
    assert.strictEqual(api.apiAdminExportMonth(login(api, 'T001'), '2026-10', 'r_exp_1').reason, 'FORBIDDEN');
    assert.strictEqual(api.apiAdminExportMonth(admin, '2026-13', 'r_exp_2').reason, 'INVALID_INPUT');
    const r = api.apiAdminExportMonth(admin, '2026-10', 'r_exp_3'); assert.ok(r.ok && /2026-10/.test(r.data.name), JSON.stringify(r));
    const id = r.data.url.split('/').pop(), tabs = env.state.spreadsheets[id].sheets;
    assert.deepStrictEqual(Object.keys(tabs).sort(), ['BUOI_HOC', 'DOANH_THU', 'GOI_HOC', 'TUTOR']);
    assert.strictEqual(env.state.drive.files[id].parent, 'FOLDER_EXPORT');
    const tab = (n) => { const v = tabs[n].values, h = v[0]; return v.slice(1).map(x => h.reduce((o, k, i) => { o[k] = x[i]; return o; }, {})); };
    const lessons = tab('BUOI_HOC'), tutor = tab('TUTOR').find(x => x.tutor_id === 'T001'), rep = api.computeMonthReport_(2026, 10);
    assert.strictEqual(lessons.length, 5);
    assert.ok(lessons[0].date instanceof Date && lessons[0].pay_vnd === 100000 && lessons[0].student_name === '=1+1' && env.state.formulaWrites.every(w => w.sheet !== 'BUOI_HOC'));
    assert.strictEqual(lessons.reduce((n, x) => n + x.pay_vnd, 0), tutor.pay_vnd);
    assert.deepStrictEqual([tutor.payable_units, tutor.pay_vnd], [rep.tutors.T001.payable, rep.tutors.T001.amount]);
    assert.deepStrictEqual([tutor.payable_units, tutor.completed], [2, 2]);
    assert.strictEqual(tab('DOANH_THU').reduce((n, x) => n + x.amount_vnd, 0), rep.revenueTotal);
    assert.ok(tab('GOI_HOC').some(x => x.sp_id === 'SP00001'));
    assert.ok(!['backgrounds', 'fontColors', 'fontWeights'].some(k => tabs.BUOI_HOC[k]));
    // Xuất lại (menu): ghi đè đúng file, không tạo thêm.
    env.state.uiScript = [];
    const count = Object.keys(env.state.spreadsheets).length;
    api.clearDbCache_(); api.withLock_(() => api.purgeRows_('BOOKINGS', x => x.booking_id !== 'BK000005'));
    assert.strictEqual(api.menuExportThisMonth().data.url, r.data.url);
    assert.ok(Object.keys(env.state.spreadsheets).length === count && tabs.BUOI_HOC.values.filter(x => x[0]).length === 5);
    api.withLock_(() => api.table_('CONFIG').insert({ key: 'BACKUP_KEEP', value: '1' }));
    for (let i = 0; i < 12; i++) api.weeklyExport();
    assert.ok(!env.state.drive.files[id].trashed, 'dọn file cũ chỉ đụng CSV');
  });

  t('I427', '8.2.0 ảnh đại diện: chỉ admin, chính người đó và người có buổi chung thấy; png, jpeg, webp có chữ ký đúng, tối đa 16.000 ký tự; bỏ ảnh được', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(13, 10), '19:00', ['T001']); assert.ok(c.book('S003', [[K(13, 10), '19:00']])[0].ok);
    const tok = {}; ['S003', 'S005', 'T001', 'T002', 'A01'].forEach(u => { tok[u] = login(api, u); });
    ['S003', 'T001', 'T002'].forEach((u, i) => assert.ok(api.apiSetAvatar(tok[u], [PNG, JPEG, WEBP][i], 'r_av_set_' + u).ok, u));
    const sees = (u) => Object.keys(api.apiAvatars(tok[u], ['S003', 'T001', 'T002', 'S005']).data).sort();
    assert.deepStrictEqual([sees('A01'), sees('S003'), sees('T001'), sees('T002'), sees('S005')], [['S003', 'T001', 'T002'], ['S003', 'T001'], ['S003', 'T001'], ['T002'], []]);
    const a = api.apiAvatars(tok.T001, ['S003']).data.S003; assert.ok(a.data === PNG && a.at === api.avatarAt_(api.userById_('S003')) && a.at);
    const big = 'data:image/png;base64,' + Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), Buffer.alloc(12000)]).toString('base64');
    [big, 'data:image/png;base64,' + Buffer.from('GIF89a......').toString('base64'), 'data:image/gif;base64,R0lGODlh', 'data:image/svg+xml;base64,PHN2Zz4=', JPEG.replace('jpeg', 'png'), PNG + '"><script>', 123].forEach((bad, i) =>
      assert.strictEqual(api.apiSetAvatar(tok.S003, bad, 'r_av_bad_' + i).reason, 'INVALID_INPUT', String(bad).substring(0, 40)));
    assert.strictEqual(api.apiAvatars(tok.A01, Array(61).fill('S003')).reason, 'INVALID_INPUT');
    assert.strictEqual(api.apiSetAvatar(tok.S003, '', 'r_av_del').data.at, '');
    assert.deepStrictEqual(api.apiAvatars(tok.A01, ['S003']).data, {});
  });

  t('I428', '8.2.0 mục Thông báo: chỉ việc của mình theo vai trò, không gửi câu của admin hay tên người ngoài buổi; việc cần xác nhận lên đầu mức cao; đánh dấu đã xem; lời nhắc đã có kết quả biến mất ngay và job xoá hẳn', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(14, 10), '20:00', ['T001']);
    const id = c.book('S003', [[K(13, 10), '19:00']])[0].bookingId; assert.ok(c.book('S005', [[K(14, 10), '20:00']])[0].ok);
    c.at('2026-10-14 20:00'); api.clearDbCache_(); api.hourlyJob();
    const tt = login(api, 'T001'), st = login(api, 'S003'), get = (tok) => api.apiMyNotices(tok, 0).data;
    let tn = get(tt), sn = get(st);
    assert.deepStrictEqual([tn.items[0].key, tn.items[0].level, tn.items[0].action, tn.items[0].bookingId], ['un.RESULT_OVERDUE', 'high', 'CONFIRM_RESULT', id]);
    assert.ok(tn.items.filter(x => x.key === 'un.BOOKED').length === 2 && tn.unread === tn.items.length);
    assert.ok(sn.items.every(x => x.key !== 'un.RESULT_OVERDUE') && !/S005|Học viên 5/.test(JSON.stringify(sn)));
    assert.deepStrictEqual(sn.items.map(x => [x.key, x.vars.name, x.vars.date]), [['un.BOOKED', 'Vân', '2026-10-13']]);
    assert.ok(tn.items.concat(sn.items).every(x => api.DEFAULT_CONTENT_[x.key] && !('message' in x)));
    assert.ok(api.apiMyNoticesSeen(tt, 'r_seen_1').ok); assert.strictEqual(get(tt).unread, 0);
    assert.strictEqual(api.apiMyNotices(login(api, 'A01'), 0).reason, 'FORBIDDEN');
    // Có kết quả: biến mất ngay; job mỗi giờ xoá hẳn dòng, nhật ký còn.
    api.clearDbCache_(); assert.ok(api.submitSessionResultFor_('T001', id, 'COMPLETED', 'van@tutor.test').ok);
    tn = get(tt); assert.ok(tn.items.every(x => x.key !== 'un.RESULT_OVERDUE'));
    assert.ok(get(st).items.some(x => x.key === 'un.RESULT_COMPLETED' && x.bookingId === id));
    const reminders = () => c.rows('NOTIFICATIONS').filter(n => n.event === 'RESULT_OVERDUE' && n.entity_id === id);
    assert.strictEqual(reminders().length, 1);
    api.clearDbCache_(); api.hourlyJob(); assert.strictEqual(reminders().length, 0);
    assert.ok(c.rows('ACTIVITY_LOG').some(r => r.action === 'RESULT_OVERDUE' && r.entity_id === id));
  });

  t('I429', '8.2.0 mục Thông báo: buổi hết hạn chọn kết quả (học viên thấy Hoàn thành, tutor thấy không tính lương); buổi đang xem xét không nói kết quả; xoá dữ liệu test dọn ảnh đại diện', () => {
    const c = mk('2026-10-20 10:00'), { api, env } = c;
    c.putRows('BOOKINGS', [{ booking_id: 'BK000001', student_id: 'S003', tutor_id: 'T001', date: at(10, 13), slot: '19:00', status: 'NOT_COMPLETED', auto_reason: 'TUTOR_NO_UPDATE' },
      { booking_id: 'BK000002', student_id: 'S003', tutor_id: 'T001', date: at(10, 14), slot: '19:00', status: 'TUTOR_ABSENT', dispute: 'OPEN' }]);
    c.putRows('NOTIFICATIONS', [{ notif_id: 'N0000001', time: at(10, 17), level: 'WARNING', event: 'RESULT_AUTO_DONE', student_id: 'S003', tutor_id: 'T001', entity: 'BOOKING', entity_id: 'BK000001', message: 'bí mật' },
      { notif_id: 'N0000002', time: at(10, 15), level: 'WARNING', event: 'RESULT_COMPLETED', student_id: 'S003', tutor_id: 'T001', entity: 'BOOKING', entity_id: 'BK000002' }]);
    api.clearDbCache_();
    const keys = (u) => api.apiMyNotices(login(api, u), 0).data.items.map(x => x.key);
    assert.deepStrictEqual(keys('S003'), ['un.RESULT_COMPLETED', 'un.DISPUTED']);
    assert.deepStrictEqual(keys('T001'), ['un.RESULT_AUTO_DONE', 'un.DISPUTED']);
    assert.deepStrictEqual(keys('S005'), []);
    assert.ok(api.apiSetAvatar(login(api, 'S003'), PNG, 'r_av_reset').ok && api.apiSetAvatar(login(api, 'T001'), PNG, 'r_av_reset2').ok);
    env.state.drive.folders.FOLDER_BACKUP = { id: 'FOLDER_BACKUP', name: 'Backup' };
    api.withLock_(() => api.table_('CONFIG').insert({ key: 'ALLOW_DATA_RESET', value: 'TRUE' })); api.clearConfigCache_(); api.clearDbCache_();
    assert.ok(api.resetTestData_('KEEP_TUTORS', api.resetPhrase_('KEEP_TUTORS'), ADMIN).ok);
    assert.deepStrictEqual(c.rows('AVATARS').map(a => a.user_id), ['T001']);
  });

  /** Bốn buổi của T001 đã xong, đủ mọi đường kết quả của 8.2.0: trả về mã buổi và token. */
  function outcomes() {
    const c = mk('2026-10-12 10:00'), { api } = c, days = [13, 14, 15];
    days.concat(16).forEach(d => c.onlyOpen(K(d, 10), '19:00', ['T001']));
    const [a, b, d] = days.map(x => c.book('S003', [[K(x, 10), '19:00']])[0].bookingId), e = c.book('S005', [[K(16, 10), '19:00']])[0].bookingId;
    return { c, api, a, b, d, e };
  }

  t('I430', '8.2.0 ghép: mục Thông báo có đủ báo cáo, kháng cáo, mở và đóng xem xét, vắng tutor, hết hạn; dải nhắc tutor bỏ buổi học viên tự báo; mã BK ở trang quản trị là liên kết', () => {
    const { c, api, a, b, d, e } = outcomes();
    c.at('2026-10-15 22:00'); api.clearDbCache_();
    const st = login(api, 'S003'), tt = login(api, 'T001');
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_FAULT', true, 'r4300001').ok && api.apiStudentReport(st, b, 'STUDENT_FAULT', true, 'r4300002').ok);
    const home = api.apiTutorHome(tt).data;
    assert.deepStrictEqual(home.banners.map(x => x.bookingId), [a, d], 'buổi học viên tự báo đã có lương: không nhắc');
    assert.ok(home.schedule.toConfirm.some(x => x.bookingId === b), 'vẫn trả lời được');
    assert.ok(api.apiTutorSubmitResult(tt, d, 'TUTOR_FAULT', false, 'r4300003').ok);
    assert.ok(api.apiTutorSubmitResult(tt, a, 'COMPLETED', false, 'r4300004').ok, 'mở xem xét');
    c.at('2026-10-17 10:00'); api.clearDbCache_();
    assert.ok(api.apiTutorSubmitResult(tt, e, 'STUDENT_FAULT', true, 'r4300005').ok);
    const s5 = login(api, 'S005'), ad = login(api, 'A01');
    assert.ok(api.apiStudentReport(s5, e, 'APPEAL', true, 'r4300006').ok);
    const info = api.apiAdminActionInfo(ad, 'booking', a).data, keep = info.choices.find(x => x.current).key;
    assert.ok(api.apiAdminAct(ad, 'booking', a, keep, '', info.state, '', 'r4300007').ok, 'đóng xem xét, giữ nguyên');
    // Buổi hết hạn chọn kết quả.
    c.onlyOpen(K(20, 10), '19:00', ['T001']); api.clearDbCache_();
    const f = c.book('S005', [[K(20, 10), '19:00']])[0].bookingId;
    c.at('2026-10-21 23:00'); api.clearDbCache_(); api.hourlyJob();
    c.at('2026-10-25 10:00'); api.clearDbCache_(); api.hourlyJob();
    const get = (u) => api.apiMyNotices(login(api, u), 0).data.items, keys = (u, id) => get(u).filter(x => x.bookingId === id).map(x => x.key).sort();
    assert.deepStrictEqual(keys('T001', a), ['un.BOOKED', 'un.DISPUTE_CLOSED', 'un.DISPUTE_OPENED', 'un.STUDENT_REPORT']);
    assert.ok(keys('T001', d).indexOf('un.RESULT_TUTOR_ABSENT') !== -1 && keys('S003', d).indexOf('un.RESULT_TUTOR_ABSENT') !== -1);
    assert.ok(keys('T001', e).indexOf('un.STUDENT_APPEAL') !== -1 && keys('S005', e).indexOf('un.STUDENT_APPEAL') !== -1);
    assert.ok(keys('T001', f).indexOf('un.RESULT_AUTO_DONE') !== -1, 'tutor thấy không tính lương');
    assert.ok(keys('S005', f).indexOf('un.RESULT_COMPLETED') !== -1 && keys('S005', f).indexOf('un.RESULT_AUTO_DONE') === -1, 'học viên chỉ thấy Hoàn thành');
    const all = get('T001').concat(get('S003'), get('S005'));
    all.forEach(x => { const def = api.DEFAULT_CONTENT_[x.key]; assert.ok(def && def[0] && def[1], x.key); });
    ['STUDENT', 'TUTOR'].forEach(role => Object.keys(api.USER_NOTICE_EVENTS_[role]).forEach(ev => assert.ok(api.DEFAULT_CONTENT_['un.' + ev], 'thiếu un.' + ev)));
    // D19: dòng thông báo, nhật ký nhắc mã BK có liên kết đúng dòng.
    const ad2 = login(api, 'A01'), link = (id) => api.rowLink_('BOOKINGS', api.table_('BOOKINGS').byId(id)._row);
    const notes = api.apiAdminNotifications(ad2, { limit: 200 }).data.items, logs = api.apiAdminLog(ad2, { limit: 300 }).data.items;
    [notes, logs].forEach(rows => {
      const withCode = rows.filter(x => x.entity === 'BOOKING');
      assert.ok(withCode.length && withCode.every(x => x.bookingLink && x.bookingLink === link(x.bookingId)));
      assert.ok(rows.filter(x => !/BK\d/.test(x.entityId + ' ' + (x.message || x.detail))).every(x => x.bookingLink === ''));
    });
    assert.ok(api.apiAdminBooking(ad2, a).data.log.every(x => x.bookingLink === link(a)));
    assert.strictEqual(api.apiAdminLogEntry(ad2, logs[0].row, logs[0].ts, logs[0].action, logs[0].h).data.bookingLink, logs[0].bookingLink);
  });

  t('I431', '8.2.0 ghép: job xoá đúng lời nhắc của buổi đã có kết quả, không xoá dòng nào khác (kể cả dòng thiếu mã thông báo)', () => {
    const c = mk('2026-10-20 10:00'), { api } = c;
    c.putRows('BOOKINGS', [{ booking_id: 'BK000001', student_id: 'S003', tutor_id: 'T001', date: at(10, 13), slot: '19:00', status: 'COMPLETED' },
      { booking_id: 'BK000002', student_id: 'S003', tutor_id: 'T001', date: at(10, 19), slot: '19:00', status: 'CONFIRMED' }]);
    const row = (id, event, bk) => ({ notif_id: id, time: at(10, 19), level: 'INFO', event, entity: 'BOOKING', entity_id: bk });
    c.putRows('NOTIFICATIONS', [row('N0000001', 'RESULT_OVERDUE', 'BK000001'), row('', 'BOOKED', 'BK000001'), row('N0000003', 'RESULT_COMPLETED', 'BK000001'),
      row('N0000004', 'RESULT_OVERDUE', 'BK000002'), row('', 'RESULT_OVERDUE', 'BK000001'), row('', 'RESULT_AUTO_DONE', 'BK000002')]);
    api.clearDbCache_();
    assert.strictEqual(api.withLock_(() => api.purgeSettledNoticesInLock_(api.getNow_())), 2);
    assert.deepStrictEqual(c.rows('NOTIFICATIONS').map(n => [n.notif_id || '', n.event]),
      [['', 'BOOKED'], ['N0000003', 'RESULT_COMPLETED'], ['N0000004', 'RESULT_OVERDUE'], ['', 'RESULT_AUTO_DONE']]);
  });

  t('I432', '8.2.0 ghép: học viên hoặc tutor của buổi không còn trong USERS, các trang và job vẫn chạy', () => {
    const { c, api, a, e } = outcomes();
    c.at('2026-10-15 22:00'); api.clearDbCache_();
    assert.ok(api.apiStudentReport(login(api, 'S003'), a, 'TUTOR_FAULT', true, 'r4320001').ok);
    const tt = login(api, 'T001'), s3 = login(api, 'S003'), ad = login(api, 'A01');
    const drop = (id) => { const v = DB(c).USERS.values, k = v[0].indexOf('user_id'); v.splice(v.findIndex(r => r[k] === id), 1); api.clearDbCache_(); };
    const ok = (r, name) => assert.ok(r.ok, name + ' ' + JSON.stringify(r));
    const admin = (rid) => {
      ok(api.apiAdminHome(ad), 'home'); ok(api.apiAdminPeople(ad), 'people'); ok(api.apiAdminReport(ad, '2026-10'), 'report'); ok(api.apiAdminLog(ad, {}), 'log');
      ok(api.apiAdminBooking(ad, e), 'booking'); ok(api.apiAdminActionInfo(ad, 'booking', e), 'action'); ok(api.apiAdminLessons(ad, 'waiting'), 'lessons');
      api.refreshReportMonth_(2026, 10); api.clearDbCache_(); ok(api.apiAdminExportMonth(ad, '2026-10', rid), 'export');
    };
    drop('S005'); c.at('2026-10-17 10:00'); api.clearDbCache_();
    ok(api.apiTutorHome(tt), 'tutorHome'); ok(api.apiHistory(tt, 0), 'history'); ok(api.apiMyNotices(tt, 0), 'notices');
    ok(api.apiAdminPerson(ad, 'T001'), 'person'); admin('r4320009'); api.hourlyJob();
    assert.ok(api.apiTutorSubmitResult(tt, e, 'COMPLETED', false, 'r4320002').ok, 'buổi của học viên đã mất vẫn ghi được');
    drop('T001'); api.clearDbCache_();
    ok(api.apiStudentHome(s3), 'studentHome'); ok(api.apiHistory(s3, 0), 'history'); ok(api.apiMyNotices(s3, 0), 'notices');
    ok(api.apiAdminPerson(ad, 'S003'), 'person'); admin('r4320010');
    c.at('2026-10-25 10:00'); api.clearDbCache_(); api.hourlyJob(); api.hourlyJob();
    assert.ok(!c.rows('NOTIFICATIONS').some(n => n.event === 'SYSTEM_ERROR'));
  });
};
