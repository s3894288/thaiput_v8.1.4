/**
 * u_825b.js · Bản 8.2.5, phần máy chủ và dữ liệu (I500 trở đi). Được integration.js gọi: require('./u_825b')(t).
 */
'use strict';
const assert = require('assert');
const { mk, K, EMAIL } = require('./scenarios');

const ADMIN_EMAIL = 'admin.karn@gmail.com', PKG_EDITOR = 'admin@thaiput.vn';
/** Gói Trial của S007 hết hạn đã lâu, có một buổi Hoàn thành ngày 03/10 thuộc gói: đổi thành Vắng tutor thì ngày bù phải chờ admin. */
function envExpired() {
  const c = mk('2026-10-12 10:00');
  c.api.withLock_(() => c.api.table_('BOOKINGS').insert({ booking_id: 'BK900001', student_id: 'S006', tutor_id: 'T001', sp_id: 'SP00006', date: new Date(2026, 9, 3), slot: '19:00', status: 'COMPLETED', created_at: new Date(2026, 8, 30) }));
  c.absent = () => { c.api.clearDbCache_(); const r = c.api.adminMarkTutorAbsent_('BK900001', ADMIN_EMAIL, { confirm: true }); assert.ok(r.ok, JSON.stringify(r)); };
  c.pend = () => c.sp('SP00006').comp_pending_days;
  c.recompute = () => { c.api.clearDbCache_(); c.api.withLock_(() => c.api.recomputeStudentPackages_('S006', 'SYSTEM')); };
  /** Sửa một ô STUDENT_PACKAGES như người gõ trong Sheets. */
  c.edit = (col, value, actor) => {
    c.api.clearDbCache_();
    const sh = c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('STUDENT_PACKAGES');
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rg = sh.getRange(c.sp('SP00006')._row, head.indexOf(col) + 1), old = rg.getValue();
    rg.setValue(value);
    const out = c.api.handlePackageEdit_({ range: rg, value: value === '' ? undefined : String(value), oldValue: old === '' ? undefined : old }, sh, actor || PKG_EDITOR);
    c.api.clearDbCache_();
    return out;
  };
  return c;
}
/** Phiên đăng nhập của một tài khoản (link tạo trong khoá rồi đổi như trình duyệt). */
function token(c, uid) {
  const url = c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_(uid)));
  const r = c.api.apiExchangeToken(url.match(/[?&]t=([a-f0-9]{64})/)[1]);
  assert.ok(r.ok, 'đăng nhập ' + uid);
  return r.data.sessionToken;
}
const adminId = (c) => c.rows('USERS').find(u => u.role === 'ADMIN').user_id;
const auth = (c) => c.env.state.spreadsheets.DB_STAGING_TEST.sheets.AUTH.values.length;
const logs = (c, action) => c.rows('ACTIVITY_LOG').filter(l => l.action === action);

module.exports = function (t) {
  t('I500', 'D6, D8: trang quản trị nhận loại hậu quả huỷ; apiAdminCancel kiểm loại đang hiện lúc ghi, trang cũ (không có loại) vẫn huỷ được; tutor nhận tên gọi', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(14, 10), '19:00', ['T001']); c.onlyOpen(K(15, 10), '19:00', ['T001']);
    const [a] = c.book('S003', [[K(14, 10), '19:00']]), [b] = c.book('S005', [[K(15, 10), '19:00']]);
    const tk = token(c, adminId(c)), view = (id) => api.apiAdminBooking(tk, id).data;
    assert.deepStrictEqual(view(a.bookingId).cancel, { kind: 'now', by: '13/10/2026 15:00' });
    c.at('2026-10-13 15:00');
    assert.strictEqual(view(a.bookingId).cancel.kind, 'late');
    const log0 = c.rows('ACTIVITY_LOG').length;
    const stale = api.apiAdminCancel(tk, a.bookingId, '', 'now', 'rid_cancel_0001');
    assert.deepStrictEqual([stale.ok, stale.reason, !!stale.msg.vi, !!stale.msg.en], [false, 'CANCEL_CHANGED', true, true]);
    assert.strictEqual(c.row('BOOKINGS', a.bookingId).status, 'CONFIRMED', 'không ghi gì');
    assert.strictEqual(c.rows('ACTIVITY_LOG').length, log0);
    assert.strictEqual(api.apiAdminCancel(tk, a.bookingId, '', 'late', 'rid_cancel_0002').status, 'CANCELLED_LATE');
    assert.strictEqual(view(a.bookingId).cancel, null);
    // Trang cũ: (token, id, reason, rid). Gửi lại cùng rid vẫn là một lần huỷ.
    const old = [1, 2].map(() => api.apiAdminCancel(tk, b.bookingId, 'x', 'rid_cancel_0003'));
    assert.deepStrictEqual(old.map(r => [r.ok, r.status, !!r.replay]), [[true, 'CANCELLED_ADMIN', false], [true, 'CANCELLED_ADMIN', true]]);
    api.withLock_(() => { const tb = api.table_('USERS'); tb.update(tb.byId('T001'), { ten: 'Nok' }); });
    assert.strictEqual(api.apiTutorHome(token(c, 'T001')).data.profile.given, 'Nok');
  });

  t('I501', 'D7: dòng lương trên web có decidedKey khi người quyết không phải người thật; chữ Việt trong báo cáo giữ nguyên', () => {
    const c = mk('2026-10-14 20:10'), { api } = c, at = new Date(2026, 9, 13, 21);
    const row = (n, slot, o) => Object.assign({ booking_id: 'BK90000' + n, student_id: 'S003', tutor_id: 'T001', sp_id: 'SP00003', date: new Date(2026, 9, 13), slot, status: 'STUDENT_ABSENT', created_at: new Date(2026, 9, 14, 12), result_at: at, result_by: '' }, o);
    c.putRows('ACTIVITY_LOG', [{ time: new Date(2026, 9, 1), actor: 'SYSTEM', action: 'SETUP_RUN' }]);
    c.putRows('BOOKINGS', [row(0, '08:00', { status: 'NOT_COMPLETED', auto_reason: 'TUTOR_NO_UPDATE', result_by: 'SYSTEM' }), row(1, '09:00', {}),
      row(2, '10:00', { created_at: new Date(2026, 7, 1) }), row(3, '11:00', { result_by: 'van@tutor.test' })]);
    const rep = api.apiAdminReport(token(c, adminId(c)), '2026-10');
    assert.ok(rep.ok, JSON.stringify(rep).slice(0, 300));
    const line = (n) => rep.data.tutors.find(x => x.id === 'T001').special.find(l => l.bookingId === 'BK90000' + n);
    assert.deepStrictEqual([0, 1, 2, 3].map(n => [line(n).decidedKey, line(n).decidedBy]), [['SYSTEM', 'Hệ thống'], ['NONE', 'không ghi'], ['LOST', 'không còn nhật ký'], ['', 'Vân']]);
  });

  t('I502', 'BL162: thư link đăng nhập gửi SAU khi nhả khoá và dòng AUTH đã ở Sheets; tối đa 2 lần lấy khoá; câu trả lời và thời gian chờ giống nhau cho email có và không có', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, mail = c.env.globals.GmailApp, send = mail.sendEmail, lock = c.env.globals.LockService.getScriptLock;
    const seen = [];
    let takes = 0, held = 0;   // khoá đang giữ đếm ở dịch vụ khoá giả, không đọc biến của mã
    mail.sendEmail = function () { seen.push([held, auth(c)]); return send.apply(this, arguments); };
    c.env.globals.LockService.getScriptLock = function () {
      const l = lock.apply(this, arguments);
      return { tryLock: function () { takes++; const ok = l.tryLock.apply(l, arguments); if (ok) held++; return ok; }, releaseLock: function () { held--; return l.releaseLock(); } };
    };
    const rows0 = auth(c);
    const r1 = api.apiRequestLogin(EMAIL.S003), r2 = api.apiRequestLogin('nobody@x.vn');
    assert.deepStrictEqual(seen, [[0, rows0 + 1]], 'lúc gọi dịch vụ thư: không giữ khoá, dòng AUTH đã ghi');
    assert.deepStrictEqual(r1, r2, 'cùng một câu trả lời');
    assert.ok(takes <= 2, 'số lần lấy khoá ' + takes);
    assert.deepStrictEqual(logs(c, 'LOGIN_LINK_SENT').map(l => [l.entity_id, l.detail]), [['S003', '']]);
    assert.strictEqual(c.rows('MAIL_LOG').filter(m => m.kind === 'LOGIN_LINK').length, 1);
    assert.deepStrictEqual([api.apiRequestLogin(EMAIL.S003).reason, api.apiRequestLogin('nobody@x.vn').reason], ['LINK_COOLDOWN', 'LINK_COOLDOWN']);
    // Menu gửi hộ: cũng gửi ngoài khoá, một lượt khoá tạo link và một lượt ghi nhật ký.
    seen.length = 0; takes = 0;
    const out = api.sendLoginLinks_(['S001', 'S002', 'S9999'], 'admin@thaiput.vn');
    assert.deepStrictEqual([out.sent, out.skipped], [['S001', 'S002'], ['S9999']]);
    assert.deepStrictEqual(seen, [[0, rows0 + 3], [0, rows0 + 3]]);
    assert.ok(takes <= 2, 'số lần lấy khoá ' + takes);
    assert.strictEqual(logs(c, 'LOGIN_LINK_RESENT').length, 2);
  });

  t('I503', 'BL162: gửi hỏng thì không đóng dấu chờ, nhật ký ghi FAILED; khoá bận thì không gửi, không đóng dấu; xin lại được ngay', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, mail = c.env.globals.GmailApp, send = mail.sendEmail, out = c.env.globals.MailApp, sendOut = out.sendEmail;
    mail.sendEmail = out.sendEmail = () => { throw new Error('Google từ chối'); };
    assert.ok(api.apiRequestLogin(EMAIL.S003).ok);
    assert.strictEqual(logs(c, 'LOGIN_LINK_SENT')[0].detail, '{"mail":"FAILED"}');
    mail.sendEmail = send; out.sendEmail = sendOut;
    assert.ok(api.apiRequestLogin(EMAIL.S003).ok, 'xin lại được ngay');
    assert.strictEqual(c.mailsTo(EMAIL.S003).length, 1);
    const lock = c.env.globals.LockService.getScriptLock, n = auth(c);
    c.env.globals.LockService.getScriptLock = () => ({ tryLock: () => false, releaseLock() { } });
    assert.strictEqual(api.apiRequestLogin(EMAIL.S005).reason, 'BUSY');
    c.env.globals.LockService.getScriptLock = lock;
    assert.deepStrictEqual([auth(c), c.mailsTo(EMAIL.S005).length], [n, 0]);
    assert.ok(api.apiRequestLogin(EMAIL.S005).ok);
    assert.strictEqual(c.mailsTo(EMAIL.S005).length, 1);
  });

  t('I504', 'BL153: ngày bù của gói đã hết hạn vào comp_pending_days (không vào hạn gói), tính lại và job không cộng hai lần; đổi kết quả hết được bù thì trừ lại; đổi lại thì cộng lại', () => {
    const c = envExpired(), { api } = c, before = () => [c.sp('SP00006').status, c.keyOf(c.sp('SP00006').end_date), c.sp('SP00006').comp_days_admin];
    const was = before();
    assert.strictEqual(c.pend(), '');
    c.absent();
    const n = c.pend();
    assert.ok(Number(n) > 0, String(n));
    assert.deepStrictEqual(before(), was, 'hạn gói không đổi');
    c.recompute(); api.hourlyJob(); api.dailyJob(); c.recompute();
    assert.strictEqual(c.pend(), n, 'không cộng hai lần');
    // Admin chọn Hoàn thành ở cột admin_action, hai lần (xác nhận).
    [1, 2].forEach(() => {
      api.clearDbCache_();
      api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId('BK900001'), { admin_action: 'Hoàn thành' }));
      api.handleAdminEdit_('BOOKINGS', 'admin_action', 'BK900001', 'Hoàn thành', PKG_EDITOR);
    });
    assert.strictEqual(c.row('BOOKINGS', 'BK900001').status, 'COMPLETED');
    assert.strictEqual(c.pend(), '', 'buổi không còn được bù: trừ lại');
    assert.strictEqual(c.env.state.props['COMPPEND_BK900001'], undefined);
    c.absent();
    assert.strictEqual(c.pend(), n, 'được bù lại thì chờ lại');
    // Ô chờ không vào công thức hạn: gói đang chạy có số chờ, tính lại vẫn giữ hạn.
    const active = () => c.sp('SP00003'), end = c.keyOf(active().end_date);
    api.withLock_(() => { const tb = api.table_('STUDENT_PACKAGES'); tb.update(tb.byId('SP00003'), { comp_pending_days: 9 }); });
    api.clearDbCache_(); api.withLock_(() => api.recomputeStudentPackages_(active().student_id, 'SYSTEM'));
    assert.deepStrictEqual([c.keyOf(active().end_date), active().comp_pending_days], [end, 9]);
  });

  t('I505', 'BL153: admin cộng comp_days_admin thì trừ đúng số đó (không dưới 0), xoá hoặc ghi 0 là quyết định không bù và không cộng lại; người ngoài PKG_EDITORS và số âm bị trả lại', () => {
    const c = envExpired();
    c.absent();
    const n = Number(c.pend());
    assert.ok(!c.edit('comp_pending_days', 0, 'la@thaiput.vn').ok);
    assert.strictEqual(c.pend(), n, 'người ngoài: trả lại');
    assert.ok(!c.edit('comp_pending_days', -1).ok);
    assert.strictEqual(c.pend(), n);
    assert.ok(c.edit('comp_days_admin', 1).ok);
    assert.strictEqual(Number(c.pend() || 0), n - 1);
    assert.ok(c.edit('comp_days_admin', 10 + n).ok);
    assert.strictEqual(c.pend(), '', 'không dưới 0');
    const d = envExpired();
    d.absent();
    assert.ok(d.edit('comp_pending_days', '').ok);
    assert.strictEqual(d.pend(), '');
    assert.strictEqual(d.env.state.props['COMPPEND_BK900001'], 'SP00006:0');
    d.recompute(); d.api.hourlyJob(); d.api.dailyJob();
    assert.strictEqual(d.pend(), '', 'không cộng lại');
    assert.ok(d.rows('ACTIVITY_LOG').some(l => l.action === 'PACKAGE_ADMIN_EDIT' && /comp_pending_days/.test(l.detail)));
  });

  t('I506', 'BL153 menu 1: điền một lần từ thông báo COMP_ON_EXPIRED chưa đọc (đã đọc thì thôi), chạy lại không cộng thêm; db cũ chưa có cột vẫn tính được; ô đỏ theo cột', () => {
    const c = envExpired(), { api, env } = c;
    c.absent();
    const n = c.pend();
    // Như dữ liệu 8.2.4: chỉ có thông báo, chưa có dấu và chưa có số ở cột.
    const forget = () => { api.withLock_(() => { const t = api.table_('STUDENT_PACKAGES'); t.update(t.byId('SP00006'), { comp_pending_days: '' }); }); delete env.state.props.COMPPEND_BK900001; delete env.state.props.MIG_COMP_PENDING; };
    forget();
    assert.strictEqual(api.withLock_(() => api.migrateCompPending_()), 1);
    assert.strictEqual(c.pend(), n);
    const menu1 = () => api.setupCore_(env.globals.SpreadsheetApp.openById('DB_STAGING_TEST'));
    menu1(); menu1(); api.clearDbCache_();
    assert.strictEqual(c.pend(), n, 'chạy lại menu 1 không cộng thêm');
    delete env.state.props.MIG_COMP_PENDING;   // bị cắt trước khi ghi mốc: buổi đã có dấu nên không cộng lần hai
    api.withLock_(() => api.migrateCompPending_());
    assert.strictEqual(c.pend(), n);
    assert.ok(env.state.spreadsheets.DB_STAGING_TEST.sheets.STUDENT_PACKAGES.cfRules.some(r => /N\(\$[A-Z]+2\)>0/.test(r.formula) && r.bg === '#ea9999'));
    forget();
    api.withLock_(() => { const t = api.table_('NOTIFICATIONS'); t.filter(x => x.event === 'COMP_ON_EXPIRED').forEach(x => t.update(x, { read: true })); });
    assert.strictEqual(api.withLock_(() => api.migrateCompPending_()), 0);
    assert.strictEqual(c.pend(), '');
    // Tab chưa có cột (dán code, chưa chạy menu 1): đổi kết quả vẫn chạy.
    const d = envExpired(), sheet = d.env.state.spreadsheets.DB_STAGING_TEST.sheets.STUDENT_PACKAGES, i = sheet.values[0].indexOf('comp_pending_days');
    sheet.values.forEach(r => r.splice(i, 1));
    d.api.clearDbCache_();
    d.absent(); d.recompute(); d.api.hourlyJob();
    assert.ok(d.rows('NOTIFICATIONS').some(x => x.event === 'COMP_ON_EXPIRED' && x.entity_id === 'SP00006'));
    assert.ok(!('COMPPEND_BK900001' in d.env.state.props));
  });

  t('I507', 'BL153: chuyển hệ thống giữ comp_pending_days; xoá user bỏ luôn dấu COMPPEND', () => {
    const c = envExpired();
    c.absent();
    const n = c.pend(), { load } = require('./load');
    const { api: na, env } = load({ props: {} });
    env.state.activeUserEmail = env.state.effectiveUserEmail;
    env.createSpreadsheet('NEW_DB', 'THAIPUT_DB_STAGING'); env.state.activeSpreadsheetId = 'NEW_DB';
    na.setupFirstRun(); na.setSimNow_('2026-10-15 12:00');
    c.api.withLock_(() => c.api.writeMetaInLock_());
    assert.ok(c.api.prepareMoveOld_({ newUrl: 'https://vao.thaiput.vn' }, ADMIN_EMAIL).ok);
    env.state.spreadsheets.OLD_DB = structuredClone(c.env.state.spreadsheets.DB_STAGING_TEST); env.state.spreadsheets.OLD_DB.id = 'OLD_DB';
    const r = na.moveImport_('OLD_DB', {}, ADMIN_EMAIL);
    assert.ok(r.ok, JSON.stringify(r).slice(0, 300));
    na.clearDbCache_();
    assert.strictEqual(na.table_('STUDENT_PACKAGES').byId('SP00006').comp_pending_days, n);
    na.withLock_(() => na.recomputeStudentPackages_('S006', 'SYSTEM'));
    assert.strictEqual(na.table_('STUDENT_PACKAGES').byId('SP00006').comp_pending_days, n);
    c.api.userDeleteProps_({ BK900001: true });
    assert.strictEqual(c.env.state.props.COMPPEND_BK900001, undefined);
  });

  /** File như đang chạy 8.2.4: mọi dòng chữ đã gieo, admin sửa vài ô, chưa chạy bước thay chữ. */
  function env824(edits) {
    const c = mk('2026-10-12 10:00'), { api, env } = c, ss = () => env.globals.SpreadsheetApp.openById('DB_STAGING_TEST');
    c.menu1 = () => { api.clearDbCache_(); api.clearContentCache_(); return api.setupCore_(ss()).lines; };
    c.menu1();
    api.withLock_(() => edits.forEach(([tab, key, patch]) => { const tb = api.table_(tab); tb.update(tb.byId(key), patch); }));
    delete env.state.props['MIG_TEXT_8.2.5'];
    env.state.props.APP_VERSION_LAST = '8.2.4';
    c.cell = (tab, key, col) => String(c.row(tab, key)[col]);
    c.saved = () => c.rows('ACTIVITY_LOG').filter(l => l.action === 'TEMPLATE_DEDUPE_TEXT').map(l => Object.assign({ tab: l.entity, key: l.entity_id }, JSON.parse(l.detail)));
    return c;
  }
  const LONG = 'Chữ admin "dài"\n' + 'đ😀x'.repeat(12000);
  const EDITS = [['EMAIL_TEMPLATES', 'REG_RECEIVED', { body_vi: LONG, body_en: '-', subject_vi: 'Tiêu đề admin', active: false }],
    ['EMAIL_TEMPLATES', 'ADMIN_NEW_REG', { body_en: 'My own text {{transfer_code}}', body_vi: '' }],
    ['EMAIL_TEMPLATES', 'WELCOME', { body_vi: 'Chữ riêng' }],
    ['CONTENT', 'h.bank_note', { vi: 'Chỉ ghi số điện thoại!', en: '-' }], ['CONTENT', 'h.done_code', { en: 'Your transfer code:' }], ['CONTENT', 'h.f_phone', { vi: 'Số của bạn' }]];

  t('I508', 'D3: menu 1 thay đúng các ô BL156 kể cả ô admin đã sửa; ô "-", ô trống, ô khác, cột active giữ nguyên; chữ cũ lưu đủ (ghép lại nguyên văn); chỉ chạy một lần; tóm tắt liệt kê ô đã thay', () => {
    const c = env824(EDITS), { api } = c;
    const lines = c.menu1();
    const d = api.DEFAULT_EMAIL_TEMPLATES_;
    assert.deepStrictEqual([c.cell('EMAIL_TEMPLATES', 'REG_RECEIVED', 'body_vi'), c.cell('EMAIL_TEMPLATES', 'REG_RECEIVED', 'body_en'), c.cell('EMAIL_TEMPLATES', 'REG_RECEIVED', 'subject_vi')], [d.REG_RECEIVED[3], '-', 'Tiêu đề admin']);
    assert.strictEqual(c.row('EMAIL_TEMPLATES', 'REG_RECEIVED').active, false);
    assert.deepStrictEqual([c.cell('EMAIL_TEMPLATES', 'ADMIN_NEW_REG', 'body_en'), c.cell('EMAIL_TEMPLATES', 'ADMIN_NEW_REG', 'body_vi'), c.cell('EMAIL_TEMPLATES', 'WELCOME', 'body_vi')], [d.ADMIN_NEW_REG[6], '', 'Chữ riêng']);
    assert.deepStrictEqual([c.cell('CONTENT', 'h.bank_note', 'vi'), c.cell('CONTENT', 'h.bank_note', 'en'), c.cell('CONTENT', 'h.done_code', 'en'), c.cell('CONTENT', 'h.f_phone', 'vi')],
      [api.contentDefaults_()['h.bank_note'].vi, '-', 'Your registration code:', 'Số của bạn']);
    const saved = c.saved(), back = (tab, key, col) => saved.filter(x => x.tab === tab && x.key === key && x.col === col).sort((a, b) => a.part - b.part).map(x => x.text).join('');
    assert.ok(saved.filter(x => x.key === 'REG_RECEIVED').length > 1, 'chữ dài chia nhiều dòng');
    assert.strictEqual(back('EMAIL_TEMPLATES', 'REG_RECEIVED', 'body_vi'), LONG);
    assert.strictEqual(back('EMAIL_TEMPLATES', 'ADMIN_NEW_REG', 'body_en'), 'My own text {{transfer_code}}');
    assert.strictEqual(back('CONTENT', 'h.bank_note', 'vi'), 'Chỉ ghi số điện thoại!');
    assert.strictEqual(back('CONTENT', 'h.done_code', 'en'), 'Your transfer code:');
    assert.strictEqual(saved.length, new Set(saved.map(x => [x.tab, x.key, x.col, x.part].join())).size);
    assert.ok(lines.some(l => /Thay chữ bạn đã sửa/.test(l) && l.indexOf('REG_RECEIVED (body_vi)') !== -1 && l.indexOf('h.bank_note (vi)') !== -1), lines.join('\n'));
    const rel = c.rows('RELEASE_LOG').filter(r => r.kind === 'TEXT_FORCED').map(r => r.item).sort();
    assert.deepStrictEqual(rel, ['CONTENT.h.bank_note (vi)', 'CONTENT.h.done_code (en)', 'EMAIL_TEMPLATES.ADMIN_NEW_REG (body_en)', 'EMAIL_TEMPLATES.REG_RECEIVED (body_vi)']);
    assert.ok(!c.rows('RELEASE_LOG').some(r => r.kind === 'CONTENT_KEPT' && /^h\.(bank_note|done_code)/.test(r.item)), 'không báo "giữ" cho ô đã thay');
    // Admin sửa lại sau đó: menu 1 không đè nữa.
    api.withLock_(() => { const tb = api.table_('CONTENT'); tb.update(tb.byId('h.bank_note'), { vi: 'Sửa lại' }); });
    c.menu1();
    assert.strictEqual(c.cell('CONTENT', 'h.bank_note', 'vi'), 'Sửa lại');
    assert.strictEqual(c.saved().length, saved.length);
  });

  t('I509', 'D3: sao lưu trước cập nhật hỏng thì không thay ô admin đã sửa và báo; lượt menu 1 sau sao lưu được mới thay', () => {
    const c = env824(EDITS), { api, env } = c, byId = env.globals.DriveApp.getFileById;
    env.globals.DriveApp.getFileById = () => { throw new Error('Drive lỗi'); };
    const lines = c.menu1();
    env.globals.DriveApp.getFileById = byId;
    assert.strictEqual(c.cell('CONTENT', 'h.bank_note', 'vi'), 'Chỉ ghi số điện thoại!');
    assert.strictEqual(c.cell('EMAIL_TEMPLATES', 'ADMIN_NEW_REG', 'body_en'), 'My own text {{transfer_code}}');
    assert.ok(lines.some(l => /CHƯA thay chữ/.test(l)), lines.join('\n'));
    assert.strictEqual(c.saved().length, 0);
    env.state.spreadsheets.DB_STAGING_TEST && c.menu1();
    assert.strictEqual(c.cell('CONTENT', 'h.bank_note', 'vi'), api.contentDefaults_()['h.bank_note'].vi);
  });

  t('I510', 'BL156 (D2): hai email gọi mã TP là mã đăng ký ở cả hai thứ tiếng, không còn nói mã là nội dung chuyển khoản; ô còn đúng chữ 8.2.4 thì dùng chữ mới ngay cả trước menu 1', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, d = api.DEFAULT_EMAIL_TEMPLATES_;
    ['REG_RECEIVED', 'ADMIN_NEW_REG'].forEach(k => {
      assert.ok(/Mã đăng ký[^{\n]*\{\{transfer_code\}\}/.test(d[k][3]) && /Registration code|Your registration code/i.test(d[k][6]), k);
      assert.ok(!/Nội dung chuyển khoản|Mã chuyển khoản|Transfer reference|transfer reference/.test(d[k][3] + d[k][6]), k);
      api.withLock_(() => { const tb = api.table_('EMAIL_TEMPLATES'), row = { key: k, audience: d[k][0], active: true, body_vi: api.TEMPLATE_OLD_825_[k].body_vi, body_en: api.TEMPLATE_OLD_825_[k].body_en }; const cur = tb.byId(k); if (cur) tb.update(cur, row); else tb.insert(row); });
      api.clearContentCache_();
      assert.deepStrictEqual([api.emailTemplate_(k).body_vi, api.emailTemplate_(k).body_en], [d[k][3], d[k][6]]);
    });
    Object.keys(d).forEach(k => assert.ok(!/nội dung chuyển khoản|transfer reference/i.test(d[k].slice(1, 7).join(' ')), k));
    const r = api.submitRegistration_(c.form());
    const mail = c.mailsTo('new1@test.com').pop().htmlBody;
    assert.ok(mail.indexOf('Mã đăng ký của bạn') !== -1 && mail.indexOf(r.transferCode) !== -1 && mail.indexOf('Your registration code') !== -1);
  });

  t('I511', 'BL209: đơn lưu giá lúc gửi, duyệt ghi khoản thu đúng giá đó dù giá gói đã đổi; thư admin hiện giá đã lưu; đơn cũ trống theo giá lúc duyệt; gói đang sai giá vẫn không duyệt được', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const price = (v) => { api.withLock_(() => { const p = api.table_('PACKAGES'); p.update(p.byId('PASS_1M'), { price_vnd: v }); }); api.clearDbCache_(); };
    const send = (email) => { api.clearDbCache_(); const r = api.submitRegistration_(c.form({ email, package_code: 'PASS_1M' })); assert.ok(r.ok, JSON.stringify(r)); return r.regId; };
    const paid = (id) => c.rows('PAYMENTS').find(p => p.reg_id === id).amount_vnd;
    price(1000000);
    const a = send('a@x.vn'), b = send('b@x.vn');
    assert.strictEqual(c.row('REGISTRATIONS', a).price_vnd, 1000000);
    assert.ok(c.env.state.mails.some(m => /a@x\.vn/.test(m.htmlBody) && m.htmlBody.indexOf('1.000.000đ') !== -1), 'thư admin');
    price(1300000);
    assert.ok(api.approveRegistration_(a, ADMIN_EMAIL).ok);
    assert.strictEqual(paid(a), 1000000);
    // Đơn gửi từ 8.2.4: ô giá trống.
    api.withLock_(() => { const tb = api.table_('REGISTRATIONS'); tb.update(tb.byId(b), { price_vnd: '' }); });
    assert.ok(api.approveRegistration_(b, ADMIN_EMAIL).ok);
    assert.strictEqual(paid(b), 1300000);
    // D18: admin đổi gói của đơn đang chờ thì theo giá hiện tại của gói mới, không mang giá gói cũ sang.
    const f = send('f@x.vn');
    api.withLock_(() => { const tb = api.table_('REGISTRATIONS'); tb.update(tb.byId(f), { package_code: 'PASS_2W' }); });
    const other = api.pkgDefs_().PASS_2W.price_vnd;
    assert.ok(other > 0 && other !== 1300000);
    assert.ok(api.approveRegistration_(f, ADMIN_EMAIL).ok);
    assert.deepStrictEqual([paid(f), c.rows('PAYMENTS').find(p => p.reg_id === f).package_code], [other, 'PASS_2W']);
    const d = send('d@x.vn');
    price(1300);
    assert.strictEqual(api.approveRegistration_(d, ADMIN_EMAIL).reason, 'PACKAGE_PRICE_BAD');
    assert.strictEqual(c.row('REGISTRATIONS', d).processed_at, '');
    price(1300000);
    // Tab chưa có cột (dán code, chưa chạy menu 1): vẫn gửi và duyệt được theo giá hiện tại.
    const sheet = c.env.state.spreadsheets.DB_STAGING_TEST.sheets.REGISTRATIONS, i = sheet.values[0].indexOf('price_vnd');
    sheet.values.forEach(r => r.splice(i, 1));
    const e = send('e@x.vn');
    assert.ok(api.approveRegistration_(e, ADMIN_EMAIL).ok);
    assert.strictEqual(paid(e), 1300000);
  });

  t('I512', 'BL185: sau giờ bắt đầu, duyệt "tự chọn" và "chỉ định" bị từ chối, ghi lý do ở outcome, buổi giữ nguyên tutor; web chỉ còn Huỷ và Từ chối; huỷ buổi và từ chối vẫn được', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, D = api.TUTOR_CANCEL_DECISION;
    c.onlyOpen(K(14, 10), '19:00', ['T001', 'T002']);
    const [b] = c.book('S003', [[K(14, 10), '19:00']]), tutor = c.row('BOOKINGS', b.bookingId).tutor_id, other = tutor === 'T001' ? 'T002' : 'T001';
    c.at('2026-10-14 10:00');
    api.setAvailabilityFor_(tutor, [{ date: K(14, 10), slot: '19:00', open: false }], 'x');
    const av = () => c.rows('AVAILABILITY').find(x => x.tutor_id === tutor && x.slot === '19:00' && api.dateKey_(x.date) === K(14, 10));
    const id = av().avail_id;
    const keys = () => { api.clearDbCache_(); return api.adminCancelInfo_(api.table_('AVAILABILITY').byId(id)).choices.map(x => x.key); };
    assert.deepStrictEqual(keys(), ['AUTO', 'ASSIGN', 'CANCEL', 'REJECT'], 'trước giờ học');
    c.at('2026-10-14 19:00'); api.clearDbCache_();
    assert.deepStrictEqual(keys(), ['CANCEL', 'REJECT']);
    api.withLock_(() => { const tb = api.table_('AVAILABILITY'); tb.update(tb.byId(id), { admin_note: other }); });
    [D.AUTO, D.ASSIGN, 'Duyệt'].forEach(d => {
      const r = api.decideTutorCancel_(id, d, ADMIN_EMAIL);
      assert.deepStrictEqual([r.ok, r.reason], [false, 'SLOT_STARTED'], d);
    });
    assert.deepStrictEqual([av().status, av().admin_decision, /đã bắt đầu/.test(av().outcome)], ['CANCEL_PENDING', D.PENDING, true]);
    assert.deepStrictEqual([c.row('BOOKINGS', b.bookingId).tutor_id, c.row('BOOKINGS', b.bookingId).status], [tutor, 'CONFIRMED']);
    assert.strictEqual(api.decideTutorCancel_(id, D.CANCEL, ADMIN_EMAIL).outcome, 'CANCELLED_TUTOR');
    assert.strictEqual(c.row('BOOKINGS', b.bookingId).status, 'CANCELLED_TUTOR');
  });

  t('I513', 'BL203: sửa tay cột ảnh hưởng lương ở BOOKINGS sinh một thông báo Cần xử lý có mã buổi, người sửa, cột, giá trị cũ và mới; dán nhiều ô thì một thông báo liệt kê mã; cột khác, admin_action và việc code tự ghi thì không', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    c.onlyOpen(K(14, 10), '19:00', ['T001']); c.onlyOpen(K(15, 10), '19:00', ['T001']);
    const [a] = c.book('S003', [[K(14, 10), '19:00']]), [b] = c.book('S005', [[K(15, 10), '19:00']]);
    const notes = () => c.rows('NOTIFICATIONS').filter(n => n.event === 'BOOKING_SHEET_EDIT');
    const sh = () => env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('BOOKINGS');
    const edit = (rows, col, values, extra) => {
      api.clearDbCache_();
      const r = c.row('BOOKINGS', a.bookingId)._row, head = sh().getRange(1, 1, 1, sh().getLastColumn()).getValues()[0];
      const rg = sh().getRange(r, head.indexOf(col) + 1, rows, 1), old = rg.getValue();
      rg.setValues(values.map(v => [v]));
      api.onEditInstallable(Object.assign({ range: rg, user: { getEmail: () => ADMIN_EMAIL } }, rows === 1 ? { value: String(values[0]), oldValue: old } : {}, extra));
    };
    assert.strictEqual(notes().length, 0, 'code tự ghi không báo');
    edit(1, 'status', ['COMPLETED']);
    const n = notes()[0];
    assert.deepStrictEqual([notes().length, n.level, n.channel, n.entity, n.entity_id], [1, 'WARNING', 'DIGEST', 'BOOKING', a.bookingId]);
    [a.bookingId, 'status', '"CONFIRMED"', '"COMPLETED"'].forEach(x => assert.ok(n.message.indexOf(x) !== -1 && n.message_en.indexOf(x) !== -1, x + ' | ' + n.message));
    assert.ok(n.message.indexOf('sửa tay') !== -1 && /admin|Karn/i.test(n.message), n.message);
    edit(2, 'tutor_id', ['T002', 'T002']);
    assert.strictEqual(notes().length, 2);
    assert.ok([a.bookingId, b.bookingId].every(id => notes()[1].message.indexOf(id) !== -1), notes()[1].message);
    edit(1, 'admin_action', ['Hoàn thành']);
    edit(1, 'admin_note', ['ghi chú']);
    assert.strictEqual(notes().length, 2);
    assert.strictEqual(c.mailsTo(EMAIL.ADMIN).filter(m => /sửa tay cột/.test(m.htmlBody)).length, 0, 'kênh DIGEST: không thư rời');
  });

  t('I514', 'BL221: dòng chép đã huỷ không hiện ở trang học viên, lịch sử, trang tutor, thông báo; admin vẫn thấy; đổi thành buổi khác (reviveCopy_) thì hiện lại', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(14, 10), '19:00', ['T001']);
    const [b] = c.book('S003', [[K(14, 10), '19:00']]);
    const row = c.row('BOOKINGS', b.bookingId);
    const copy = Object.assign({}, row, { booking_id: 'BK777777', id_backup: 'BK777777', status: 'CANCELLED_ADMIN', cancel_reason: api.ID_COPY_REASON_, cancelled_at: new Date(2026, 9, 12), event_id: '', meet_link: '' });
    delete copy._row;
    c.putRows('BOOKINGS', [copy]);
    c.api.withLock_(() => c.api.table_('NOTIFICATIONS').insert({ notif_id: 'N9000001', time: new Date(2026, 9, 12, 9), level: 'INFO', event: 'ADMIN_CANCELLED', channel: 'LOG', actor: 'SYSTEM', student_id: 'S003', tutor_id: 'T001', entity: 'BOOKING', entity_id: 'BK777777', message: 'x', read: false }));
    const stu = token(c, 'S003'), tut = token(c, 'T001'), adm = token(c, adminId(c));
    const pages = () => { api.clearDbCache_(); return { home: api.apiStudentHome(stu), hist: api.apiHistory(stu, 0), thome: api.apiTutorHome(tut), thist: api.apiHistory(tut, 0), sn: api.apiMyNotices(stu), tn: api.apiMyNotices(tut) }; };
    Object.entries(pages()).forEach(([k, r]) => { assert.ok(r.ok, k + JSON.stringify(r)); assert.ok(JSON.stringify(r).indexOf('BK777777') === -1, k); });
    assert.ok(JSON.stringify(api.apiAdminBooking(adm, 'BK777777')).indexOf('BK777777') !== -1, 'admin vẫn thấy');
    // Admin đổi bản chép sang giờ khác: thành buổi riêng, hiện lại.
    const sh = c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('BOOKINGS'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const rg = sh.getRange(c.row('BOOKINGS', 'BK777777')._row, head.indexOf('slot') + 1), old = rg.getValue();
    rg.setValue('20:00');
    api.onEditInstallable({ range: rg, value: '20:00', oldValue: old, user: { getEmail: () => ADMIN_EMAIL } });
    assert.strictEqual(c.row('BOOKINGS', 'BK777777').status, 'CONFIRMED');
    const again = pages();
    ['home', 'thome'].forEach(k => assert.ok(JSON.stringify(again[k]).indexOf('BK777777') !== -1, 'hiện lại ở ' + k));
  });

  t('I515', 'BL155: sửa tay EXPIRY_NOTICE_DAYS ở CONFIG thì công thức tô vàng đổi ngay; luật của admin và các luật khác không đổi; sửa khoá khác không đụng tô màu', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c, ss = env.globals.SpreadsheetApp.openById('DB_STAGING_TEST');
    api.applyHighlights_(ss);
    const sp = ss.getSheetByName('STUDENT_PACKAGES');
    const mine = env.globals.SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$A2="x"').setBackground('#000000').setRanges([sp.getRange(2, 1, 5, 2)]).build();
    sp.setConditionalFormatRules([mine].concat(sp.getConditionalFormatRules()));
    const rules = () => sp.getConditionalFormatRules(), was = rules().slice();
    const cfg = ss.getSheetByName('CONFIG');
    const edit = (key, value) => {
      api.clearDbCache_();
      api.withLock_(() => { const tb = api.table_('CONFIG'), r = tb.byId(key); if (r) tb.update(r, { value }); else tb.insert({ key, value }); });
      const head = cfg.getRange(1, 1, 1, cfg.getLastColumn()).getValues()[0], rg = cfg.getRange(c.row('CONFIG', key)._row, head.indexOf('value') + 1);
      api.onEditInstallable({ range: rg, value: String(value), user: { getEmail: () => ADMIN_EMAIL } });
    };
    edit('SCHOOL_NAME', 'thaiput');
    assert.deepStrictEqual(rules().map(r => r.formula), was.map(r => r.formula));
    edit('EXPIRY_NOTICE_DAYS', 10);
    const changed = rules().map((r, i) => r.formula !== was[i].formula ? i : -1).filter(i => i >= 0);
    assert.strictEqual(rules().length, was.length);
    assert.strictEqual(changed.length, 1);
    assert.ok(/TODAY\(\)<=10\)$/.test(rules()[changed[0]].formula), rules()[changed[0]].formula);
    assert.strictEqual(rules()[changed[0]].bg, was[changed[0]].bg);
    assert.strictEqual(rules()[0], was[0], 'luật của admin giữ nguyên');
    edit('EXPIRY_NOTICE_DAYS', -1);
    assert.ok(/<=-1\)$/.test(rules()[changed[0]].formula));
    edit('EXPIRY_NOTICE_DAYS', 3);
    assert.strictEqual(rules()[changed[0]].formula, was[changed[0]].formula);
  });

  t('I516', 'BL60 (D16): chỉ bỏ số 0 gọi trong nước khi chắc chắn ("(0)", hay đúng mã nước rồi tới 0), còn lại giữ đủ chữ số như 8.2.4; số Việt Nam link Zalo, số nước khác link WhatsApp; đăng ký và sửa hồ sơ dùng cùng luật, xoá số thì xoá link', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    // [chữ người dùng gõ, 8.2.4 lưu (chạy code 8.2.4 thật), 8.2.5 lưu]. Khác nhau chỉ ở hai trường hợp của D16.
    const same = [['+6681 012 3456', '+66810123456'], ['+4479 0090 0123', '+447900900123'], ['+225 07 12 34 56 78', '+2250712345678'], ['+241 06 03 11 22', '+24106031122'],
      ['+378 0549 123456', '+3780549123456'], ['+39 06 1234 5678', '+390612345678'], ['+39 (0)6 1234 5678', '+390612345678'], ['+378 (0)549 882914', '+3780549882914'], ['+225 (0)7 12 34 56 78', '+2250712345678'], ['+241 (0)6 03 11 22', '+24106031122'], ['+7 0912 345 67 89', '+709123456789'],
      ['+66812345678', '+66812345678'], ['+660812345678', '+660812345678'], ['+84 (0) 912 345 678', '+84912345678'], ['+66 81 234 5678', '+66812345678'], ['+44 7911 123456', '+447911123456'],
      ['+61 412 345 678', '+61412345678'], ['+81 90 1234 5678', '+819012345678'], ['+82 10 1234 5678', '+821012345678'], ['+1 650 555 0100', '+16505550100']];
    const dropped = [['+44 (0)20 7946 0958', '+4402079460958', '+442079460958'], ['+44 (0)7911 123456', '+4407911123456', '+447911123456'], ['(+44) (0) 7911 123456', '+4407911123456', '+447911123456'],
      ['+66 081 234 5678', '+660812345678', '+66812345678'], ['(+66) 081-234-5678', '+660812345678', '+66812345678'], ['+66-0-81-234-5678', '+660812345678', '+66812345678'],
      ['+44 07911 123456', '+4407911123456', '+447911123456'], ['+61 0412 345 678', '+610412345678', '+61412345678'], ['+81 090 1234 5678', '+8109012345678', '+819012345678'],
      ['+82 010 1234 5678', '+8201012345678', '+821012345678'], ['+48 (0)22 123 45 67', '+480221234567', '+48221234567']];
    same.forEach(([raw, want]) => assert.strictEqual(api.normalizePhone_(raw).phone, want, raw));
    dropped.forEach(([raw, old, want]) => { assert.strictEqual(api.normalizePhone_(raw).phone, want, raw); assert.strictEqual(old.length, want.length + 1, raw); });
    ['+84 0912 345 678', '0912 345 678', 'Line: +66 081'].forEach((raw, i) => assert.strictEqual(api.normalizePhone_(raw).phone, ['+84912345678', '+84912345678', raw][i], raw));
    const link = (p) => api.contactFormula_(api.normalizePhone_(p).phone);
    assert.strictEqual(link('+66 081 234 5678'), '=HYPERLINK("https://wa.me/66812345678","WhatsApp +66812345678")');
    assert.ok(/zalo\.me\/0912345678/.test(link('+84 912 345 678')));
    ['+84 212 345 6789', 'Line: lan', '', '12345'].forEach(p => assert.strictEqual(link(p), '', p));
    assert.strictEqual(api.contactFormula_('+842123456789'), '', 'số +84 không phải di động: không link WhatsApp');
    const r = api.submitRegistration_(c.form({ email: 'th@x.vn', phone: '+66 0812345678' }));
    assert.ok(api.approveRegistration_(r.regId, ADMIN_EMAIL).ok);
    const u = () => c.rows('USERS').find(x => x.email === 'th@x.vn');
    assert.deepStrictEqual([u().phone, /wa\.me\/66812345678|WhatsApp/.test(u().contact_link)], ['+66812345678', true], u().contact_link);
    const tk = token(c, u().user_id);
    assert.ok(api.apiStudentUpdateProfile(tk, { phone: '' }).ok);
    assert.deepStrictEqual([u().phone, u().contact_link], ['', '']);
  });

  t('I517', 'BL60 (D5): menu thêm tutor hỏi mã nước, để trống là +66; số có sẵn dấu + giữ nguyên; số đã lưu của tài khoản khác không bị đổi', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    env.state.activeUserEmail = 'admin@thaiput.vn';
    const old = c.rows('USERS').filter(x => x.role === 'TUTOR').map(x => x.phone);
    const add = (email, code, phone) => {
      env.state.uiScript = [{ text: 'Nok' }, { text: email }, { text: code }, { text: phone }];
      api.menuAddTutor();
      return c.rows('USERS').find(x => x.email === email);
    };
    assert.strictEqual(add('n1@tutor.test', '', '081 234 5678').phone, '+66812345678');
    assert.strictEqual(add('n2@tutor.test', '84', '0912 345 678').phone, '+84912345678');
    assert.strictEqual(add('n3@tutor.test', '+1', '+81 90 1234 5678').phone, '+819012345678');
    assert.strictEqual(add('n4@tutor.test', '', '').phone, '');
    assert.strictEqual(add('n5@tutor.test', '', 'Line nok99').phone, 'Line nok99');
    // D17: gõ lại mã nước hay "00..." không nhân đôi; chỉ đoán khi số dài quá số trong nước của nước đó.
    [['66', '66812345678', '+66812345678'], ['', '0066812345678', '+66812345678'], ['66', '00 66 081 234 5678', '+66812345678'], ['66', '660812345678', '+66812345678'], ['1', '1 650 555 0100', '+16505550100'],
      ['0066', '812345678', '+66812345678'], ['84', '84912345678', '+84912345678'], ['91', '9123456789', '+919123456789'], ['91', '91 91234 56789', '+919123456789'],
      ['376', '376123456', '+376376123456'], ['44', '+6681 012 3456', '+66810123456']]
      .forEach(([code, raw, want]) => assert.strictEqual(api.normalizePhone_(api.phoneWithCode_(code, raw)).phone, want, code + ' ' + raw));
    assert.strictEqual(add('n6@tutor.test', '66', '66812345678').phone, '+66812345678');
    assert.deepStrictEqual(c.rows('USERS').filter(x => x.role === 'TUTOR').map(x => x.phone).slice(0, old.length), old);
  });

  t('I518', 'BL170: máy chủ nhớ ảnh QR tối đa 30 phút và chỉ cho trình duyệt nhớ phần còn lại; quá 30 phút thì đọc lại file dù cùng link', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    const id = 'QRFILE_1234567890';
    env.state.drive.files[id] = { id, name: 'qr.png', mime: 'image/png', trashed: false, parent: null, created: new Date(0), bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]) };
    api.withLock_(() => { const tb = api.table_('CONFIG'), r = tb.byId('BANK_QR_IMAGE'); if (r) tb.update(r, { value: id }); else tb.insert({ key: 'BANK_QR_IMAGE', value: id }); });
    api.clearConfigCache_();
    const first = api.apiBankQr().data;
    assert.ok(/^data:image\/png/.test(first.src), JSON.stringify(first));
    assert.strictEqual(first.ttl, 1800);
    const keys = Object.keys(env.state.cacheExp).filter(k => /^bq_/.test(k));
    assert.ok(keys.length >= 2 && keys.every(k => env.state.cacheExp[k].exp <= Date.now() + 1801000), keys.join());
    env.state.drive.files[id].bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 9, 9, 9]);
    {
      const head = keys.find(k => !/_\d+$/.test(k)), h = JSON.parse(env.state.cache[head]);
      env.state.cache[head] = JSON.stringify(Object.assign(h, { at: h.at - 600000 }));
      const kept = api.apiBankQr().data;
      assert.strictEqual(kept.src, first.src);
      assert.ok(kept.ttl <= 1200 && kept.ttl > 1100, String(kept.ttl));
    }
    keys.forEach(k => { delete env.state.cache[k]; });   // hết hạn 30 phút
    assert.notStrictEqual(api.apiBankQr().data.src, first.src);
  });

  t('I519', 'BL166: menu 1 bỏ dòng LEGACY đúng một lần; admin thêm lại gói tên đó thì giữ; còn học viên dùng thì chưa tính là xong, hết người dùng thì lượt sau bỏ', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    const menu1 = () => { api.clearDbCache_(); return api.setupCore_(env.globals.SpreadsheetApp.openById('DB_STAGING_TEST')).lines; };
    const add = () => { api.withLock_(() => api.table_('PACKAGES').insert({ code: 'LEGACY', name: 'Gói cũ', type: 'SESSIONS', sessions: 5, price_vnd: 0, active: false })); };
    const has = () => c.rows('PACKAGES').some(p => p.code === 'LEGACY');
    delete env.state.props.MIG_LEGACY_PKG;
    add();
    api.withLock_(() => api.table_('STUDENT_PACKAGES').insert({ sp_id: 'SP90001', student_id: 'S001', package_code: 'LEGACY', status: 'EXPIRED', sessions_total: 5 }));
    menu1();
    assert.deepStrictEqual([has(), env.state.props.MIG_LEGACY_PKG], [true, undefined]);
    api.withLock_(() => api.purgeRows_('STUDENT_PACKAGES', p => p.sp_id !== 'SP90001'));
    menu1();
    assert.deepStrictEqual([has(), env.state.props.MIG_LEGACY_PKG], [false, '1']);
    add(); menu1();
    assert.ok(has(), 'admin thêm lại thì giữ');
    assert.ok(api.migrationStatus_().some(m => m.id === 'MIG_LEGACY_PKG' && m.done));
  });
};
