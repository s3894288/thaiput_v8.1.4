/**
 * u_827.js · Bản 8.2.7, phần máy chủ: chuyển hệ thống giữ ngày bù (BL230), thư chào mừng sau khoá (BL231) (I540 trở đi).
 * Được integration.js gọi: require('./u_827')(t).
 */
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const { load } = require('./load');
const { mk, K, EMAIL } = require('./scenarios');

const ADMIN_EMAIL = 'admin.karn@gmail.com';

// ── BL230 ──
/** Hệ thống mới trống (đã dán code, chạy menu 1) và bản sao file DB cũ tên OLD_DB. */
function newSystem(old, now) {
  const { api, env } = load({ props: {} });
  env.state.activeUserEmail = env.state.effectiveUserEmail;
  env.createSpreadsheet('NEW_DB', 'THAIPUT_DB_MOI');
  env.state.activeSpreadsheetId = 'NEW_DB';
  api.setupFirstRun(); api.setSimNow_(now || '2026-10-12 10:00');
  const nw = { api, env };
  nw.copyOld = () => { env.state.spreadsheets.OLD_DB = structuredClone(old.env.state.spreadsheets.DB_STAGING_TEST); env.state.spreadsheets.OLD_DB.id = 'OLD_DB'; };
  nw.copyOld();
  nw.row = (tab, id) => { api.clearDbCache_(); return api.table_(tab).byId(id); };
  nw.prop = (k) => env.state.props[k];
  nw.keys = (re) => Object.keys(env.state.props).filter(k => re.test(k)).sort();
  nw.import = (opts) => { api.clearDbCache_(); api.clearConfigCache_(); return api.moveImport_('OLD_DB', opts || {}, 'admin'); };
  /** Như quy trình thật: chạy menu 1 sau khi chép, rồi job mỗi giờ. */
  nw.settle = () => { api.clearDbCache_(); api.setupFirstRun(); api.clearDbCache_(); api.clearConfigCache_(); api.hourlyJob(); api.clearDbCache_(); };
  return nw;
}
const prepare = (old) => { old.api.clearDbCache_(); const r = old.api.prepareMoveOld_({ newUrl: 'https://vao.thaiput.vn' }, ADMIN_EMAIL); assert.ok(r.ok, JSON.stringify(r)); };
/** Admin cộng tay như sửa một ô: ô, bản lưu, tính lại. */
function handDays(c, spId, n) {
  const { api } = c;
  api.clearDbCache_();
  api.withLock_(() => { const t = api.table_('STUDENT_PACKAGES'); t.update(t.byId(spId), { comp_days_admin: n || '' }); api.pkgAdmShadowSet_(spId, n); });
  api.clearDbCache_();
  api.withLock_(() => api.recomputeStudentPackages_(c.row ? c.row('STUDENT_PACKAGES', spId).student_id : api.table_('STUDENT_PACKAGES').byId(spId).student_id, 'SYSTEM', { force: spId }));
}
const pkgState = (x, spId) => { const s = x.row('STUDENT_PACKAGES', spId); return [s.comp_days_admin, s.end_date ? x.api.fmtDate_(s.end_date) : '', s.comp_pending_days || ''].join('|'); };
/** Admin đổi kết quả buổi ở cột admin_action, hai lần (xác nhận). */
function completeBooking(x, id) {
  [1, 2].forEach(() => {
    x.api.clearDbCache_();
    x.api.withLock_(() => { const t = x.api.table_('BOOKINGS'); t.update(t.byId(id), { admin_action: 'Hoàn thành' }); });
    x.api.handleAdminEdit_('BOOKINGS', 'admin_action', id, 'Hoàn thành', ADMIN_EMAIL);
  });
  assert.strictEqual(x.row('BOOKINGS', id).status, 'COMPLETED');
}
/**
 * Buổi Hoàn thành ngày 03/10 của gói đã hết hạn (S006), rồi đổi thành Vắng tutor. Không có gói sau (ngày 12/10): ngày bù chờ admin.
 * Có gói sau đang chạy (ngày 08/10, chưa quá COMP_REOPEN_DAYS): ngày bù chuyển sang gói sau.
 */
const NOW_NEXT = '2026-10-08 10:00';
function expiredAbsent(withNext) {
  const c = mk(withNext ? NOW_NEXT : '2026-10-12 10:00'), { api } = c;
  c.env.state.props.MIG_COMP_PENDING = '1';   // hệ thống cũ đã chạy menu 1 của bản đang dùng
  api.withLock_(() => {
    api.table_('BOOKINGS').insert({ booking_id: 'BK900001', student_id: 'S006', tutor_id: 'T001', sp_id: 'SP00006', date: new Date(2026, 9, 3), slot: '19:00', status: 'COMPLETED', created_at: new Date(2026, 8, 30) });
    if (withNext) api.table_('STUDENT_PACKAGES').insert({ sp_id: 'SP00090', student_id: 'S006', package_code: 'PASS_1M', status: 'ACTIVE', start_date: new Date(2026, 9, 4), start_date_locked: new Date(2026, 9, 4), end_date: new Date(2026, 10, 2), start_source: 'FIXED', purchased_at: new Date(2026, 8, 25) });
  });
  api.clearDbCache_();
  const r = api.adminMarkTutorAbsent_('BK900001', ADMIN_EMAIL, { confirm: true });
  assert.ok(r.ok, JSON.stringify(r));
  return c;
}

module.exports = (t) => {
  t('I540', 'BL230: ngày cộng tay (dương, âm, nhiều gói) còn nguyên sau khi chép và job mỗi giờ; gói không cộng tay không sinh khoá thừa; chạy lại không đè số hệ thống mới đã sửa; dòng đã chép mà thiếu bản lưu thì dựng bù; không ghi gì vào file cũ', () => {
    const old = mk('2026-10-12 10:00');
    handDays(old, 'SP00003', 5); handDays(old, 'SP00005', -3); handDays(old, 'SP00008', 12);
    const was = ['SP00003', 'SP00005', 'SP00008', 'SP00007'].map(id => pkgState(old, id));
    assert.deepStrictEqual(was.map(s => s.split('|')[0]), ['5', '-3', '12', '']);
    prepare(old);
    const nw = newSystem(old), oldFile = JSON.stringify(nw.env.state.spreadsheets.OLD_DB), oldProps = JSON.stringify(old.env.state.props);
    nw.env.state.props.PKGADM_SP00007 = '4';   // bản lưu sót của dữ liệu thử ở hệ thống mới
    const dry = nw.import({ dryRun: true });
    assert.ok(dry.ok && dry.warnings.length === 0, JSON.stringify(dry.warnings));
    assert.deepStrictEqual(nw.keys(/^PKGADM_/), ['PKGADM_SP00007'], 'chạy thử không ghi');
    const r = nw.import();
    assert.ok(r.ok && !r.more && !r.mismatches.length && !r.warnings.length, JSON.stringify(r).slice(0, 500));
    assert.deepStrictEqual(nw.keys(/^PKGADM_/), ['PKGADM_SP00003', 'PKGADM_SP00005', 'PKGADM_SP00008']);
    nw.settle();
    assert.deepStrictEqual(['SP00003', 'SP00005', 'SP00008', 'SP00007'].map(id => pkgState(nw, id)), was);
    // Hệ thống mới sửa rồi, chạy lại Bước 3: không lấy lại số cũ.
    handDays(nw, 'SP00003', 7); handDays(nw, 'SP00008', 0);
    const now = ['SP00003', 'SP00008'].map(id => pkgState(nw, id));
    assert.ok(nw.import().ok);
    assert.deepStrictEqual([nw.prop('PKGADM_SP00003'), nw.prop('PKGADM_SP00008')], ['7', undefined]);
    nw.api.hourlyJob();
    assert.deepStrictEqual(['SP00003', 'SP00008'].map(id => pkgState(nw, id)), now);
    // Đã chép bằng bản cũ (chưa có bản lưu) mà job chưa chạy: chạy lại Bước 3 dựng bù.
    delete nw.env.state.props.PKGADM_SP00005;
    assert.ok(nw.import().ok);
    assert.strictEqual(nw.prop('PKGADM_SP00005'), '-3');
    assert.strictEqual(JSON.stringify(nw.env.state.spreadsheets.OLD_DB), oldFile, 'file cũ chỉ đọc');
    assert.strictEqual(JSON.stringify(old.env.state.props), oldProps);
  });

  t('I541', 'BL230: ngày bù đang chờ và ngày bù đã chuyển sang gói sau đi theo tab META: đổi kết quả ở hệ thống mới thì trừ đúng; chạy lại Bước 3 không dựng lại dấu đã dùng xong; chuẩn bị lại thì dấu cũ ghi trống', () => {
    // Đang chờ
    let old = expiredAbsent(false);
    const pend = old.sp('SP00006').comp_pending_days;
    assert.ok(Number(pend) > 0);
    prepare(old);
    assert.strictEqual(old.row('META', 'PROP_COMPPEND_BK900001').value, 'SP00006:' + pend);
    let nw = newSystem(old);
    assert.ok(nw.import().ok);
    assert.strictEqual(nw.prop('COMPPEND_BK900001'), 'SP00006:' + pend);
    nw.settle();
    completeBooking(nw, 'BK900001');
    assert.strictEqual(nw.row('STUDENT_PACKAGES', 'SP00006').comp_pending_days, '', 'trừ lại ngày đang chờ');
    assert.strictEqual(nw.prop('COMPPEND_BK900001'), undefined);
    assert.ok(nw.import().ok);
    assert.strictEqual(nw.prop('COMPPEND_BK900001'), undefined, 'chạy lại không dựng lại');
    // Chuẩn bị lại sau khi dấu đã dùng xong: dòng META ghi trống, không đi theo.
    completeBooking(old, 'BK900001');
    prepare(old);
    assert.strictEqual(old.row('META', 'PROP_COMPPEND_BK900001').value, '');
    nw = newSystem(old);
    assert.ok(nw.import().ok);
    assert.deepStrictEqual(nw.keys(/^COMP(PEND|NEXT)_/), []);

    // Đã chuyển sang gói sau
    old = expiredAbsent(true);
    const rec = old.env.state.props.COMPNEXT_BK900001;
    assert.ok(/^SP00090:[1-9]/.test(rec), String(rec));
    const days = Number(rec.split(':')[1]), was = pkgState(old, 'SP00090');
    assert.strictEqual(was.split('|')[0], String(days));
    prepare(old);
    nw = newSystem(old, NOW_NEXT);
    nw.env.state.props.COMPPEND_BK900001 = 'SP00006:9';   // dấu sót của dữ liệu thử, trùng mã buổi sắp chèn
    assert.ok(nw.import().ok);
    assert.deepStrictEqual([nw.prop('COMPNEXT_BK900001'), nw.prop('COMPPEND_BK900001'), nw.prop('PKGADM_SP00090')], [rec, undefined, String(days)]);
    nw.settle();
    assert.strictEqual(pkgState(nw, 'SP00090'), was);
    const end = nw.row('STUDENT_PACKAGES', 'SP00090').end_date;
    completeBooking(nw, 'BK900001');
    const after = nw.row('STUDENT_PACKAGES', 'SP00090');
    assert.strictEqual(after.comp_days_admin, '', 'rút ngày đã chuyển');
    assert.strictEqual(nw.api.dateKey_(after.end_date), nw.api.dateKey_(nw.api.addDays_(end, -days)));
    assert.deepStrictEqual([nw.prop('COMPNEXT_BK900001'), nw.prop('PKGADM_SP00090')], [undefined, undefined]);
    assert.ok(nw.import().ok);
    assert.deepStrictEqual([nw.prop('COMPNEXT_BK900001'), nw.prop('PKGADM_SP00090')], [undefined, undefined], 'chạy lại không dựng lại');
  });

  t('I545', 'BL230: đã chép từ file cũ thiếu dấu ngày bù thì các lượt sau vẫn báo, kể cả khi chuẩn bị lại; cách chuyển đủ chỉ nói ở lượt chạy thử đầu', () => {
    const old = expiredAbsent(false);
    prepare(old);
    const meta = (k, v) => old.api.withLock_(() => { const t = old.api.table_('META'); t.update(t.byId(k), { value: v }); });
    meta('COMP_RECORDS_AT', ''); meta('PROP_COMPPEND_BK900001', '');   // như file chuẩn bị bằng bản trước 8.2.7
    old.api.clearDbCache_();
    const nw = newSystem(old), fix = /trước Bước 3/;
    const dry = nw.import({ dryRun: true }).warnings;
    assert.ok(dry.length === 1 && fix.test(dry[0]), 'chạy thử: còn kịp nên nói cách chuyển đủ');
    assert.strictEqual(nw.prop('MOVE_COMP_MISSED'), undefined, 'chạy thử không ghi gì');
    const real = nw.import().warnings;
    assert.ok(real.length === 1 && /KHÔNG đi theo/.test(real[0]) && !fix.test(real[0]), 'đã chép: không chỉ cách đã muộn');
    prepare(old); nw.copyOld();
    const again = nw.import().warnings;
    assert.ok(again.length === 1 && !fix.test(again[0]), 'chuẩn bị lại sau khi đã chép: vẫn báo');
    // Chuẩn bị đúng trước khi chép: không cảnh báo.
    assert.deepStrictEqual(newSystem(old).import().warnings, []);
  });
  t('I542', 'BL230: chép dở nhiều lượt và hết hạn mức Script Properties: gói chưa ghi bản lưu thì chưa chép dòng nào; lượt sau làm tiếp, đủ bản lưu và dấu; file cũ chuẩn bị bằng bản cũ hơn: ngày cộng tay vẫn giữ, phần còn lại báo rõ', () => {
    const old = expiredAbsent(true);
    handDays(old, 'SP00003', 5);
    const rec = old.env.state.props.COMPNEXT_BK900001;
    prepare(old);
    let nw = newSystem(old, NOW_NEXT);
    const store = nw.env.globals.PropertiesService.getScriptProperties(), proto = nw.env.globals.PropertiesService;
    const real = proto.getScriptProperties;
    let quota = true, jumped = 0;
    const realNow = Date.now;
    proto.getScriptProperties = () => Object.assign({}, store, {
      setProperties: (o) => { if (quota && o.PKGADM_SP00003) throw new Error('Exception: You have exceeded the property storage quota.'); return store.setProperties(o); },
      setProperty: (k, v) => { if (k === 'IMPORT_DONE_OLD_DB_STUDENT_PACKAGES') jumped = 300000; return store.setProperty(k, v); }
    });
    try {
      Date.now = () => realNow() + jumped;
      nw.api.forgetEnvMemo_();
      assert.throws(() => nw.import(), /quota/);
      nw.api.clearDbCache_();
      assert.strictEqual(nw.api.table_('STUDENT_PACKAGES').all().length, 0, 'chưa chép dòng nào của tab');
      quota = false;
      const r1 = nw.import();
      assert.ok(r1.ok && r1.more, 'hết giờ một lượt');
      nw.api.clearDbCache_();
      assert.strictEqual(nw.api.table_('BOOKINGS').all().length, 0);
      assert.strictEqual(nw.prop('PKGADM_SP00003'), '5');
      jumped = 0;
      const r2 = nw.import();
      assert.ok(r2.ok && !r2.more && !r2.mismatches.length, JSON.stringify(r2).slice(0, 400));
    } finally { Date.now = realNow; proto.getScriptProperties = real; }
    assert.strictEqual(nw.prop('COMPNEXT_BK900001'), rec);

    // Chuẩn bị bằng bản trước 8.2.7: META không có dấu.
    const meta = old.env.state.spreadsheets.DB_STAGING_TEST.sheets.META;
    meta.values = meta.values.filter(v => !/^(COMP_RECORDS_AT|PROP_COMP)/.test(v[0]));
    nw = newSystem(old, NOW_NEXT);
    const dry = nw.import({ dryRun: true });
    assert.ok(dry.warnings.length === 1 && /trước 8\.2\.7/.test(dry.warnings[0]) && /Chuẩn bị chuyển/.test(dry.warnings[0]), JSON.stringify(dry.warnings));
    assert.ok(nw.api.moveReportText_(dry).indexOf(dry.warnings[0]) !== -1, 'menu hiện cảnh báo');
    const r = nw.import();
    assert.ok(r.ok && r.warnings.length === 1);
    assert.deepStrictEqual(nw.keys(/^COMP(PEND|NEXT)_/), []);
    nw.settle();
    assert.strictEqual(pkgState(nw, 'SP00003'), pkgState(old, 'SP00003'));
    // Bản cũ chuẩn bị lại sau đó (dấu giờ khác, bản cũ hơn không ghi COMP_RECORDS_AT) vẫn báo.
    prepare(old);
    meta.values = old.env.state.spreadsheets.DB_STAGING_TEST.sheets.META.values.map(v => (v[0] === 'COMP_RECORDS_AT' ? [v[0], '01/01/2026 00:00', v[2]] : v));
    old.env.state.spreadsheets.DB_STAGING_TEST.sheets.META.values = meta.values;
    nw = newSystem(old, NOW_NEXT);
    assert.strictEqual(nw.import({ dryRun: true }).warnings.length, 1);
  });

  // ── BL231 ──
  const welcomes = (c, to) => c.mailsTo(to).filter(m => m.subject.indexOf('Chào mừng bạn đến với thaiput') === 0);
  /** Số dòng đang thực sự nằm trong Sheets (không qua bộ nhớ của lượt chạy). */
  const sheetValues = (c, tab) => c.env.state.spreadsheets.DB_STAGING_TEST.sheets[tab].values;
  const sheetHas = (c, tab, pred) => { const v = sheetValues(c, tab), head = v[0]; return v.slice(1).some(row => pred(Object.fromEntries(head.map((h, i) => [h, row[i]])))); };
  /** Ghi lại mỗi thư chào mừng: đang giữ khoá không, dữ liệu duyệt và link đã ở Sheets chưa. takes đếm số lần lấy khoá. */
  function watch(c) {
    const mail = c.env.globals.GmailApp, send = mail.sendEmail, lock = c.env.globals.LockService.getScriptLock, w = { takes: 0, held: 0, seen: [] };
    c.env.globals.LockService.getScriptLock = function () {
      const l = lock.apply(this, arguments);
      return { tryLock: function () { w.takes++; const ok = l.tryLock.apply(l, arguments); if (ok) w.held++; return ok; }, releaseLock: function () { w.held--; return l.releaseLock(); } };
    };
    mail.sendEmail = function (to, subject, body, opts) {
      if (subject.indexOf('Chào mừng') === 0) {
        const raw = opts.htmlBody.match(/[?&](?:amp;)?t=([a-f0-9]{64})/)[1], hash = crypto.createHash('sha256').update(raw).digest('hex');
        const uid = sheetValues(c, 'USERS').slice(1).find(r => r.indexOf(to) !== -1)[0];
        w.seen.push({ to, held: w.held, link: sheetHas(c, 'AUTH', r => r.token_hash === hash && r.user_id === uid),
          rows: ['STUDENT_PACKAGES', 'PAYMENTS'].every(tab => sheetHas(c, tab, r => r.student_id === uid && r.reg_id === w.regId)) });
      }
      return send.apply(this, arguments);
    };
    return w;
  }

  t('I543', 'BL231: thư chào mừng gửi SAU khi nhả khoá, link, gói, khoản thu đã ở Sheets; tối đa 2 lần lấy khoá; đăng ký mới, gia hạn, dropdown, lượt khoá bọc ngoài, nhiều đơn liền nhau; duyệt lại không gửi lần hai', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, w = watch(c);
    const submit = (email) => { const r = api.submitRegistration_(c.form({ email })); assert.ok(r.ok, String(r.reasons)); api.clearDbCache_(); return r.regId; };
    const approve = (to, regId, fn) => {
      const n = welcomes(c, to).length, s = w.seen.length;
      w.regId = regId; w.takes = 0;
      const out = fn();
      assert.ok(out.ok, JSON.stringify(out));
      assert.ok(w.takes <= 2, 'số lần lấy khoá ' + w.takes);
      assert.strictEqual(welcomes(c, to).length, n + 1);
      assert.deepStrictEqual(w.seen.slice(s), [{ to, held: 0, link: true, rows: true }]);
      assert.strictEqual(w.held, 0);
    };
    const reg1 = submit('new1@test.com'), reg2 = submit(EMAIL.S007), reg3 = submit('new3@test.com');
    approve('new1@test.com', reg1, () => api.approveRegistration_(reg1, ADMIN_EMAIL));
    approve(EMAIL.S007, reg2, () => api.approveRegistration_(reg2, ADMIN_EMAIL));   // gia hạn
    approve('new3@test.com', reg3, () => {
      api.withLock_(() => { const t3 = api.table_('REGISTRATIONS'); t3.update(t3.byId(reg3), { admin_action: 'Duyệt' }); });
      w.takes = 0;
      return api.handleAdminEdit_('REGISTRATIONS', 'admin_action', reg3, 'Duyệt', ADMIN_EMAIL);
    });
    assert.strictEqual(c.rows('MAIL_LOG').filter(m => m.kind === 'WELCOME').length, 3);
    // Duyệt lại: không gửi lần hai.
    const n = c.env.state.mails.length;
    [reg1, reg2].forEach(id => assert.ok(api.approveRegistration_(id, ADMIN_EMAIL).already));
    assert.strictEqual(c.env.state.mails.length, n);
    // Nhiều đơn trong một lượt khoá bọc ngoài: mọi thư đi sau khi nhả khoá ngoài cùng.
    const more = ['a4@test.com', 'a5@test.com'].map(e => [e, submit(e)]);
    w.seen.length = 0;
    let during;
    api.withLock_(() => {
      more.forEach(x => assert.ok(api.approveRegistration_(x[1], ADMIN_EMAIL).ok));
      during = w.seen.length;
    });
    assert.strictEqual(during, 0, 'trong khoá chưa gửi');
    assert.deepStrictEqual(w.seen.map(x => [x.to, x.held, x.link]), more.map(x => [x[0], 0, true]));
  });

  t('I544', 'BL231: gửi thư chào mừng hỏng thì đơn vẫn đã duyệt (cả từ dropdown), có MAIL_FAILED, duyệt lại không tạo trùng và không gửi lại', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const r = api.submitRegistration_(c.form());
    const mail = c.env.globals.GmailApp, out = c.env.globals.MailApp, send = mail.sendEmail, sendOut = out.sendEmail;
    mail.sendEmail = out.sendEmail = () => { throw new Error('Google từ chối'); };
    api.clearDbCache_();
    const a = api.handleAdminEdit_('REGISTRATIONS', 'admin_action', r.regId, 'Duyệt', ADMIN_EMAIL);
    mail.sendEmail = send; out.sendEmail = sendOut;
    assert.ok(a.ok, JSON.stringify(a));
    assert.ok(c.row('REGISTRATIONS', r.regId).processed_at);
    const failed = c.rows('ACTIVITY_LOG').filter(l => l.action === 'MAIL_FAILED');
    assert.strictEqual(failed.length, 1);
    assert.ok(/WELCOME/.test(failed[0].detail));
    const counts = () => [c.rows('USERS').length, c.rows('STUDENT_PACKAGES').length, c.rows('PAYMENTS').length, welcomes(c, 'new1@test.com').length].join(',');
    const was = counts();
    assert.ok(api.approveRegistration_(r.regId, ADMIN_EMAIL).already);
    assert.strictEqual(counts(), was);
  });
};
