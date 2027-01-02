/**
 * w1.js · Test bản 8.1.12: giá gói (D18), nhắc học viên (D19), nhắc tutor (D20). Được integration.js gọi: require('./w1')(t).
 * Lịch mặc định: thứ Hai 12/10/2026 10:00; tuần 12 đến 18/10 mở 19:00 đến 21:00. Email tổng hợp ở digest.js, báo cáo lương ở payroll.js.
 */
'use strict';
const assert = require('assert');
const { mk, K, EMAIL } = require('./scenarios');
const { D } = require('./fixtures');

const ADMIN = 'admin.karn@gmail.com';
const at = (month, day, h, m) => new Date(2026, month - 1, day, h || 0, m || 0);
const cfgSet = (c, k, v) => {
  c.api.clearDbCache_();
  c.api.withLock_(() => { const t = c.api.table_('CONFIG'), r = t.byId(k); if (r) t.update(r, { value: String(v) }); else t.insert({ key: k, value: String(v) }); });
  c.api.clearConfigCache_();
};
const kinds = (c, to) => c.env.state.mails.filter(m => m.to === to).map(m => m);
const logged = (c, kind, to) => c.rows('MAIL_LOG').filter(m => m.kind === kind && (!to || m.to === to)).length;
function breakMail(c, to) {
  const G = c.env.globals.GmailApp, M = c.env.globals.MailApp, g = G.sendEmail, m = M.sendEmail;
  G.sendEmail = (a, s, b, o) => { if (a === to) throw new Error('hỏng (giả lập)'); return g(a, s, b, o); };
  M.sendEmail = (a, b, d) => { if ((typeof a === 'object' ? a.to : a) === to) throw new Error('hỏng (giả lập)'); return m(a, b, d); };
  return () => { G.sendEmail = g; M.sendEmail = m; };
}

/** Giá trị ô mà Sheets trả về khi admin gõ `typed` ở file kiểu Mỹ ('us') hoặc kiểu Việt ('vi'): số thì đổi ngay, không đọc được thì giữ chữ. */
function sheetValue(locale, typed) {
  const [group, dec] = locale === 'us' ? [',', '.'] : ['.', ','];
  if (new RegExp('^\\d{1,3}(\\' + group + '\\d{3})+$').test(typed)) return Number(typed.split(group).join(''));
  if (new RegExp('^\\d+(\\' + dec + '\\d+)?$').test(typed)) return Number(typed.replace(dec, '.'));
  return typed;
}
/** Sửa tay ô price_vnd của một gói: ghi đúng giá trị Sheets trả về rồi chạy trigger onEdit. */
function editPrice(c, code, value) {
  const { env, api } = c, sheet = env.state.spreadsheets.DB_STAGING_TEST.sheets.PACKAGES;
  const col = sheet.values[0].indexOf('price_vnd') + 1, row = sheet.values.findIndex(r => r[0] === code) + 1;
  sheet.values[row - 1][col - 1] = value;
  api.clearDbCache_();
  return api.onEditInstallable({ range: env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('PACKAGES').getRange(row, col), value, user: { getEmail: () => ADMIN } });
}
const webPrice = (c, code) => { c.api.clearDbCache_(); const p = c.api.apiPublicInfo().data.packages.find(x => x.code === code); return p && p.price; };

// ── Gói có số buổi cho các test nhắc học viên ──
function counted(c) {
  const { api } = c;
  api.withLock_(() => {
    const t = api.table_('PACKAGES');
    t.insert({ code: 'PASS_10', name: 'Gói 10 buổi', name_en: '10 lessons', type: 'DAYS', days: 60, sessions: 10, price_vnd: 2000000, active: true });
    t.insert({ code: 'PASS_20', name: 'Gói 20 buổi', name_en: '20 lessons', type: 'DAYS', days: 90, sessions: 20, price_vnd: 3600000, active: true });
  });
  api.clearDbCache_();
}
let seq = 0;
/** Gói đang chạy cho học viên sid (thay mọi gói cũ của học viên), với `used` buổi đã học. */
function pack(c, sid, code, used, end, extra) {
  const { api } = c, id = 'SP9' + String(++seq).padStart(4, '0'), total = { TRIAL: 2, PASS_10: 10, PASS_20: 20 }[code];
  api.clearDbCache_();
  api.withLock_(() => { const t = api.table_('STUDENT_PACKAGES'); t.all().filter(s => s.student_id === sid).forEach(s => t.update(s, { status: 'EXPIRED' })); });
  c.putRows('STUDENT_PACKAGES', [Object.assign({ sp_id: id, student_id: sid, package_code: code, status: 'ACTIVE', start_date: D(1, 10), end_date: end || D(20, 12), start_source: 'FIXED',
    start_date_locked: D(1, 10), sessions_total: total || '', purchased_at: D(1, 10), suspended_days: 0, comp_days: 0 }, extra || {})]);
  use(c, sid, id, used);
  return id;
}
function use(c, sid, spId, n, status) {
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ booking_id: 'BK9' + String(++seq).padStart(5, '0'), student_id: sid, tutor_id: 'T001', sp_id: spId, date: D(2, 10), slot: '19:00', status: status || 'COMPLETED', created_at: at(10, 1, 9) });
  if (rows.length) c.putRows('BOOKINGS', rows);
  c.api.clearDbCache_();
}
const daily = (c, day) => { c.at(day + ' 06:00'); c.api.dailyJob(); c.api.clearDbCache_(); };
const mailKinds = (c, sid) => c.rows('MAIL_LOG').filter(m => m.to === EMAIL[sid] && /^(LESSONS_LOW|LESSONS_LOW_EXPIRY|EXPIRY_SOON)$/.test(m.kind)).map(m => m.kind);
const notices = (c, sid) => { c.api.clearDbCache_(); return c.api.studentHomeData_(c.api.userById_(sid)).notices; };

module.exports = function (t) {
  t('I350', '8.1.12 C1 (D18): giá gõ "1.500.000", "1500000đ" đọc đúng ở web, đăng ký, gia hạn, email admin ngay; giá sai dạng: gói ẩn, toast, menu 2 báo, không NaN, không duyệt ra khoản 0 đồng; khoản thu ghi theo giá lúc duyệt', () => {
    const c = mk(), { api, env } = c;
    assert.deepStrictEqual(['1.500.000', '1500000đ', '1,500,000', '1 500 000 VND', '1500000₫', 1500000, 0, '', null].map(api.parsePrice_),
      [1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 0, 0, 0]);
    ['1.5', '1,50', '15.00.000', '1.500,000', 'abc', '1tr5', 'đ', '-5', -5, 1.5].forEach(v => assert.ok(isNaN(api.parsePrice_(v)), 'sai dạng: ' + v));
    const edit = (typed) => editPrice(c, 'PASS_1M', sheetValue('vi', typed));
    const price = () => webPrice(c, 'PASS_1M');
    assert.strictEqual(price(), 1790000);
    assert.deepStrictEqual(edit('1.500.000').priceIssues, []);
    assert.strictEqual(price(), 1500000, 'web theo ngay');
    edit('1600000đ'); assert.strictEqual(price(), 1600000);
    const reg = api.submitRegistration_(c.form({ package_code: 'PASS_1M' }));
    assert.ok(reg.ok, JSON.stringify(reg));
    assert.ok(env.state.mails.some(m => m.to === 'admin@thaiput.vn' && /1\.600\.000đ/.test(m.htmlBody)), 'email admin đúng giá');
    // Sai dạng
    const bad = edit('một triệu');
    assert.ok(/Giá gói PASS_1M \(dòng \d+\) đang ghi "một triệu"/.test(bad.priceIssues[0]), JSON.stringify(bad));
    assert.strictEqual(price(), undefined, 'gói tạm ẩn');
    assert.ok(!/NaN/.test(JSON.stringify(api.apiPublicInfo())));
    assert.deepStrictEqual(api.submitRegistration_(c.form({ package_code: 'PASS_1M', email: 'khac@test.com' })).reasons.indexOf('PACKAGE_BROKEN') !== -1, true);
    api.clearDbCache_();
    assert.strictEqual(api.approveRegistration_(reg.regId, ADMIN).reason, 'PACKAGE_PRICE_BAD');
    assert.strictEqual(c.rows('PAYMENTS').filter(p => p.reg_id === reg.regId).length, 0);
    assert.ok(api.testSystem().errors.some(e => /PACKAGES dòng \d+ \(PASS_1M\): giá \(cột price_vnd\) đang ghi "một triệu"/.test(e)), 'menu 2 báo');
    // 8.2.5 (BL209): khoản thu theo giá lúc GỬI đơn, đổi giá sau đó không đổi khoản thu.
    edit('1.700.000');
    api.clearDbCache_();
    assert.ok(api.approveRegistration_(reg.regId, ADMIN).ok);
    assert.strictEqual(c.rows('PAYMENTS').find(p => p.reg_id === reg.regId).amount_vnd, 1600000);
    edit(''); assert.strictEqual(price(), 0, 'xoá giá: chỉ còn nút Zalo');
    assert.strictEqual(api.submitRegistration_(c.form({ package_code: 'PASS_1M', email: 'ba@test.com' })).reasons[0], 'PACKAGE_CONTACT');
  });

  t('I358', '8.1.12 D21 (soát F1): giá dưới 1 triệu gõ có dấu chấm, dấu phẩy ở file kiểu Mỹ và kiểu Việt: ra đúng số tiền, hoặc bị báo ngay (toast, menu 2), gói ẩn, không duyệt; không tự nhân 1.000', () => {
    const c = mk(), { api } = c;
    const reg = api.submitRegistration_(c.form({ package_code: 'PASS_1M' }));
    assert.ok(reg.ok);
    // Mức tối thiểu gõ có dấu ("10.000" thành 10) không làm giá 850 lọt; 0 = tắt kiểm.
    ['10.000', 10, '20.000'].forEach(v => { cfgSet(c, 'PRICE_MIN_VND', v); assert.ok(isNaN(api.parsePrice_(850)) && api.parsePrice_(10000) === 10000, 'mức ' + v); });
    cfgSet(c, 'PRICE_MIN_VND', 0); assert.strictEqual(api.parsePrice_(850), 850); cfgSet(c, 'PRICE_MIN_VND', 10000);
    const seen = { accepted: 0, rejected: 0 };
    for (const locale of ['us', 'vi']) {
      for (const typed of ['850000', '850.000', '850,000', '1.500.000', '1,500,000', '99.000', '99,000', '1.500', '10000', '9999', '99']) {
        const value = sheetValue(locale, typed), amount = Number(typed.replace(/[.,]/g, ''));
        const toast = editPrice(c, 'PASS_1M', value).priceIssues;
        const shown = webPrice(c, 'PASS_1M'), label = locale + ' gõ ' + typed + ' → ô ' + JSON.stringify(value);
        if (shown !== undefined) { assert.strictEqual(shown, amount, label + ': giá sai không được lên web'); assert.deepStrictEqual(toast, [], label); seen.accepted++; continue; }
        seen.rejected++;
        assert.ok(toast.length === 1 && /PASS_1M/.test(toast[0]), label + ': phải có toast: ' + JSON.stringify(toast));
        api.clearDbCache_();
        assert.strictEqual(api.approveRegistration_(reg.regId, ADMIN).reason, 'PACKAGE_PRICE_BAD', label);
      }
    }
    assert.ok(seen.accepted >= 10 && seen.rejected >= 6, JSON.stringify(seen));
    assert.strictEqual(c.rows('PAYMENTS').filter(x => x.reg_id === reg.regId).length, 0, 'không ghi khoản thu theo giá sai');
    assert.deepStrictEqual([sheetValue('us', '850.000'), sheetValue('vi', '850,000')], [850, 850]);
    assert.deepStrictEqual([10000, 9999].map(v => { editPrice(c, 'PASS_1M', v); return webPrice(c, 'PASS_1M'); }), [10000, undefined], 'đúng mức tối thiểu thì nhận, dưới một đồng thì không');
    editPrice(c, 'PASS_1M', 850); api.clearDbCache_();
    assert.ok(api.testSystem().errors.some(e => /PASS_1M.*giá \(cột price_vnd\).*850.*10\.000/.test(e)), 'menu 2 báo, nêu mức tối thiểu');
    assert.strictEqual(c.rows('PACKAGES').find(x => x.code === 'PASS_1M').price_vnd, 850, 'ô giữ nguyên, không tự nhân');
    assert.strictEqual(api.addPackage_({ code: 'PASS_Y', name: 'Y', name_en: 'Y', type: 'DAYS', days: 5, price_vnd: '850' }, ADMIN).ok, false, 'menu Thêm gói cùng luật');
    cfgSet(c, 'PRICE_MIN_VND', 0); assert.strictEqual(webPrice(c, 'PASS_1M'), 850, 'CONFIG tắt mức tối thiểu');
    cfgSet(c, 'PRICE_MIN_VND', 10000); editPrice(c, 'PASS_1M', 850000); api.clearDbCache_();
    assert.ok(api.approveRegistration_(reg.regId, ADMIN).ok);
    assert.strictEqual(c.rows('PAYMENTS').find(x => x.reg_id === reg.regId).amount_vnd, 1790000, '8.2.5 (BL209): giá lúc gửi đơn');
  });

  t('I351', '8.1.12 D1 (D19): PASS_10, PASS_20 nhắc khi còn 2 lượt (3 thì chưa), TRIAL khi còn 1; còn 1, 0 cũng đúng một email mỗi gói; huỷ rồi đặt lại, được trả lượt rồi lại hết: không gửi lần hai; gói không giới hạn không nhắc lượt', () => {
    const c = mk(); counted(c);
    pack(c, 'S003', 'PASS_10', 7); pack(c, 'S005', 'PASS_10', 8); pack(c, 'S007', 'PASS_10', 9); pack(c, 'S008', 'PASS_10', 10);
    pack(c, 'S002', 'PASS_20', 17); pack(c, 'S006', 'PASS_20', 18); pack(c, 'S001', 'TRIAL', 0, D(30, 12));
    daily(c, '2026-10-12');
    assert.deepStrictEqual(['S003', 'S005', 'S007', 'S008', 'S002', 'S006', 'S001'].map(s => mailKinds(c, s).join()), ['', 'LESSONS_LOW', 'LESSONS_LOW', 'LESSONS_LOW', '', 'LESSONS_LOW', '']);
    assert.ok(/còn <b>2<\/b> trên 10 lượt/.test(c.env.state.mails.find(m => m.to === EMAIL.S005).htmlBody));
    assert.ok(/còn <b>0<\/b> trên 10 lượt/.test(c.env.state.mails.find(m => m.to === EMAIL.S008).htmlBody));
    assert.deepStrictEqual(notices(c, 'S008').map(n => [n.left, n.total, n.daysLeft]), [[0, 10, null]]);
    daily(c, '2026-10-13');
    assert.strictEqual(mailKinds(c, 'S005').length, 1, 'không nhắc lại');
    // Trial: đặt một buổi (còn 1) rồi huỷ, đặt lại, học đủ 2: một email duy nhất.
    const id = c.rows('STUDENT_PACKAGES').filter(s => s.student_id === 'S001' && s.status === 'ACTIVE')[0].sp_id;
    use(c, 'S001', id, 1, 'CONFIRMED'); daily(c, '2026-10-14');
    assert.deepStrictEqual(mailKinds(c, 'S001'), ['LESSONS_LOW']);
    c.api.withLock_(() => { const tb = c.api.table_('BOOKINGS'); tb.all().filter(b => b.sp_id === id).forEach(b => tb.update(b, { status: 'CANCELLED_STUDENT' })); });
    daily(c, '2026-10-14'); assert.deepStrictEqual(notices(c, 'S001'), [], 'trả lượt: khung biến mất');
    use(c, 'S001', id, 2); daily(c, '2026-10-15');
    assert.deepStrictEqual(mailKinds(c, 'S001'), ['LESSONS_LOW'], 'mỗi gói mỗi lý do một email');
    assert.strictEqual(notices(c, 'S001')[0].left, 0);
    // Đặt nhiều buổi một lần qua đường thật: còn 4, đặt 3 buổi còn 1: một email.
    const c2 = mk(); counted(c2); pack(c2, 'S003', 'PASS_10', 6);
    assert.deepStrictEqual(c2.reasons(c2.book('S003', [[K(13, 10), '19:00'], [K(14, 10), '19:00'], [K(15, 10), '19:00']])), ['OK', 'OK', 'OK']);
    daily(c2, '2026-10-12'); daily(c2, '2026-10-13');
    assert.deepStrictEqual(mailKinds(c2, 'S003'), ['LESSONS_LOW']);
    // Admin tăng số buổi Trial lên 4: vẫn chỉ nhắc khi còn 1 lượt (không theo LOW_SESSIONS_NOTICE).
    const c4 = mk(); pack(c4, 'S001', 'TRIAL', 2, D(30, 12), { sessions_total: 4 });
    daily(c4, '2026-10-12'); assert.deepStrictEqual([mailKinds(c4, 'S001'), notices(c4, 'S001')], [[], []], 'Trial còn 2 lượt: chưa nhắc');
    const c5 = mk(); counted(c5); pack(c5, 'S003', 'PASS_20', 19); pack(c5, 'S005', 'PASS_20', 20);
    daily(c5, '2026-10-12'); daily(c5, '2026-10-13');
    assert.deepStrictEqual([mailKinds(c5, 'S003'), mailKinds(c5, 'S005'), notices(c5, 'S003')[0].left, notices(c5, 'S005')[0].left], [['LESSONS_LOW'], ['LESSONS_LOW'], 1, 0], 'PASS_20 còn 1, còn 0');
    // Gói không giới hạn (1 tháng) dùng nhiều buổi: không nhắc lượt. -1 tắt nhắc lượt.
    assert.deepStrictEqual(mailKinds(c2, 'S005'), []);
    const c3 = mk(); counted(c3); cfgSet(c3, 'LOW_SESSIONS_NOTICE', -1); pack(c3, 'S003', 'PASS_10', 10); pack(c3, 'S001', 'TRIAL', 2, D(18, 10));
    daily(c3, '2026-10-12'); assert.strictEqual(logged(c3, 'LESSONS_LOW'), 0);
  });

  t('I352', '8.1.12 D1, D2 (D19): sắp hết hạn như cũ; hai lý do cùng ngày gộp một email; đã mua gói tiếp, đơn gia hạn chờ duyệt, tài khoản khoá: không nhắc; dấu bền (mất nhật ký vẫn không gửi lại); gửi hỏng thì hôm sau gửi; chưa chạy menu 1 thì không nhắc lượt', () => {
    const c = mk(), { api } = c; counted(c);
    const both = pack(c, 'S003', 'PASS_10', 9, D(15, 10)), only = pack(c, 'S005', 'PASS_10', 1, D(14, 10));
    daily(c, '2026-10-12');
    assert.deepStrictEqual([mailKinds(c, 'S003'), mailKinds(c, 'S005')], [['LESSONS_LOW_EXPIRY'], ['EXPIRY_SOON']]);
    const sp = c.sp(both);
    assert.ok(sp.low_notice_at instanceof Date && sp.expiry_notice_at instanceof Date && !c.sp(only).low_notice_at && c.sp(only).expiry_notice_at);
    // Nhật ký bị lưu trữ: dấu nằm ở dòng gói nên không gửi lại.
    api.withLock_(() => ['MAIL_LOG', 'ACTIVITY_LOG'].forEach(n => { const sh = c.env.state.spreadsheets.DB_STAGING_TEST.sheets[n]; sh.values.length = 1; }));
    api.clearDbCache_();
    daily(c, '2026-10-13');
    assert.strictEqual(logged(c, 'LESSONS_LOW_EXPIRY') + logged(c, 'EXPIRY_SOON', EMAIL.S005), 0);
    // Đã mua gói tiếp (chờ): không nhắc, khung trang biến mất.
    assert.strictEqual(notices(c, 'S003').length, 1);
    c.putRows('STUDENT_PACKAGES', [{ sp_id: 'SP77777', student_id: 'S003', package_code: 'PASS_10', status: 'INACTIVE', start_source: 'NEXT', sessions_total: 10, purchased_at: D(12, 10) }]);
    assert.deepStrictEqual(notices(c, 'S003'), []);
    pack(c, 'S007', 'PASS_10', 9);
    c.putRows('STUDENT_PACKAGES', [{ sp_id: 'SP77778', student_id: 'S007', package_code: 'PASS_10', status: 'QUEUED', start_date: D(21, 12), end_date: D(18, 2, 2027), start_source: 'FIXED', sessions_total: 10, purchased_at: D(12, 10) }]);
    // Đơn gia hạn đang chờ duyệt.
    pack(c, 'S006', 'PASS_10', 9);
    assert.ok(api.submitRegistration_(c.form({ email: EMAIL.S006, package_code: 'PASS_10' })).ok);
    // Tạm khoá.
    pack(c, 'S008', 'PASS_10', 9);
    api.clearDbCache_(); api.withLock_(() => api.table_('USERS').update(api.table_('USERS').byId('S008'), { status: 'SUSPENDED' }));
    daily(c, '2026-10-14');
    assert.deepStrictEqual(['S007', 'S006', 'S008'].map(s => mailKinds(c, s).length + notices(c, s).length), [0, 0, 0]);
    // Gửi hỏng: không đánh dấu, hôm sau gửi.
    const id = pack(c, 'S002', 'PASS_10', 9);
    const restore = breakMail(c, EMAIL.S002);
    daily(c, '2026-10-15'); restore();
    assert.ok(!c.sp(id).low_notice_at);
    daily(c, '2026-10-16'); daily(c, '2026-10-17');
    assert.deepStrictEqual(mailKinds(c, 'S002'), ['LESSONS_LOW']);
    // Gói đang ở tình trạng này lúc nâng cấp (lỡ đúng ngày nhắc hạn): nhận đúng một email.
    const late = pack(c, 'S001', 'PASS_10', 0, D(19, 10));
    daily(c, '2026-10-18'); daily(c, '2026-10-19');
    assert.deepStrictEqual(mailKinds(c, 'S001'), ['EXPIRY_SOON']);
    assert.ok(c.sp(late).expiry_notice_at);
    // Gói theo số buổi (SESSIONS, không có hạn) sắp hết lượt cũng được nhắc.
    api.clearDbCache_();
    api.withLock_(() => api.table_('STUDENT_PACKAGES').update(api.table_('STUDENT_PACKAGES').byId('SP00004'), { sessions_total: 3 }));
    use(c, 'S004', 'SP00004', 2);
    daily(c, '2026-10-20');
    assert.deepStrictEqual(mailKinds(c, 'S004'), ['LESSONS_LOW']);
    // Bù ngày đổi hạn: vẫn trong khoảng đã nhắc thì không gửi lại; ra khỏi khoảng thì mở lại dấu, tới mốc nhắc lần nữa (như cũ).
    const c3 = mk(); counted(c3);
    const ext = pack(c3, 'S003', 'PASS_10', 0, D(29, 11), { start_date: D(1, 10), start_date_locked: D(1, 10), expiry_notice_at: D(27, 11) });
    const recompute = (day, admin) => { c3.at(day + ' 07:00'); c3.api.clearDbCache_(); c3.api.withLock_(() => { const t = c3.api.table_('STUDENT_PACKAGES'); t.update(t.byId(ext), { comp_days_admin: admin }); c3.api.recomputeStudentPackages_('S003', 'x'); }); };
    recompute('2026-11-28', 1);
    assert.strictEqual(c3.keyOf(c3.sp(ext).end_date), '2026-11-30');
    assert.ok(c3.sp(ext).expiry_notice_at, 'hạn còn 2 ngày: giữ dấu');
    recompute('2026-11-28', 10);
    assert.ok(!c3.sp(ext).expiry_notice_at, 'hạn còn 11 ngày: mở lại dấu');
    // Chưa chạy menu 1: thiếu cột low_notice_at thì không nhắc lượt (không chống trùng được).
    const c2 = mk(); counted(c2);
    const sh = c2.env.state.spreadsheets.DB_STAGING_TEST.sheets.STUDENT_PACKAGES, i = sh.values[0].indexOf('low_notice_at');
    sh.values.forEach(r => r.splice(i, 1)); c2.api.clearDbCache_();
    pack(c2, 'S003', 'PASS_10', 9);
    daily(c2, '2026-10-12');
    assert.strictEqual(logged(c2, 'LESSONS_LOW'), 0);
  });

  /** Hai buổi 13/10 của T001 (19:00, 20:00) chưa có kết quả. */
  function taught() {
    const c = mk();
    c.onlyOpen(K(13, 10), '19:00', ['T001']); c.onlyOpen(K(13, 10), '20:00', ['T001']);
    const [a] = c.book('S003', [[K(13, 10), '19:00']]), [b] = c.book('S005', [[K(13, 10), '20:00']]);
    assert.ok(a.ok && b.ok, JSON.stringify([a.reason, b.reason]));
    c.a = a.bookingId; c.b = b.bookingId;
    return c;
  }
  const job = (c, when) => { c.at(when); c.api.hourlyJob(); c.api.clearDbCache_(); };
  const tutorMails = (c, to) => c.env.state.mails.filter(m => m.to === (to || 'van@tutor.test') && /kết quả|result/i.test(m.subject));

  t('I353', '8.1.12 E1, E2 (D20): sau 24 giờ một email gộp cho tutor, giờ ghi đúng giờ sẽ chuyển; không gửi hai lần; sau 72 giờ chuyển Không hoàn thành (luật cũ, không lương) và một email báo; E4: luật lương không đổi', () => {
    const c = taught(), { api } = c;
    job(c, '2026-10-14 19:00');
    assert.strictEqual(tutorMails(c).length, 0, 'chưa đủ 24 giờ');
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 1, 'gộp hai buổi');
    let m = tutorMails(c)[0];
    assert.ok(/^Please confirm your lesson results \(2\)/.test(m.subject), 'tutor: tiếng Anh trước: ' + m.subject);
    const when = (id) => api.fmtDateTime_(api.resultDeadlineInfo_(c.row('BOOKINGS', id), api.getNow_()).expireAt);
    assert.deepStrictEqual([when(c.a), when(c.b)], ['16/10/2026 19:30', '16/10/2026 20:30'], 'đủ 72 giờ sau giờ kết thúc');
    assert.ok(m.htmlBody.indexOf('deadline 16/10/2026 19:30') !== -1 && m.htmlBody.indexOf('deadline 16/10/2026 20:30') !== -1 && m.htmlBody.indexOf(c.a) !== -1 && m.htmlBody.indexOf(c.b) !== -1 && /more than 24 hours/.test(m.htmlBody) && /unpaid/.test(m.htmlBody) && !/hạn |tính lương/.test(m.htmlBody), 'đúng giờ sẽ chuyển');
    job(c, '2026-10-14 21:45'); job(c, '2026-10-15 10:00');
    assert.strictEqual(tutorMails(c).length, 1, 'không gửi lại');
    job(c, '2026-10-16 19:20');
    assert.strictEqual(tutorMails(c).length, 2, "nhắc lần cuối"); assert.ok(/^Last reminder/.test(tutorMails(c)[1].subject));
    assert.deepStrictEqual([c.row('BOOKINGS', c.a).status, c.row('BOOKINGS', c.b).status], ['CONFIRMED', 'CONFIRMED'], 'chưa tới giờ ghi trong thư');
    job(c, '2026-10-16 20:35');
    assert.deepStrictEqual([c.row('BOOKINGS', c.a).status, c.row('BOOKINGS', c.b).status], ['NOT_COMPLETED', 'NOT_COMPLETED']);
    assert.strictEqual(tutorMails(c).length, 3);
    m = tutorMails(c)[2];
    assert.ok(/^Unpaid: lesson results weren't confirmed/.test(m.subject) && m.htmlBody.indexOf(c.a) !== -1 && m.htmlBody.indexOf(c.b) !== -1 && /zalo\.me/.test(m.htmlBody));
    job(c, '2026-10-16 21:50'); job(c, '2026-10-17 09:00');
    assert.strictEqual(tutorMails(c).length, 3, 'mỗi buổi mỗi mốc một lần');
    const rep = api.computeMonthReport_(2026, 10);
    assert.deepStrictEqual([rep.tutors.T001.NOT_COMPLETED, rep.tutors.T001.payable], [2, 0]);
    assert.strictEqual(c.env.state.mails.filter(x => x.to === EMAIL.S003 && /result/i.test(x.subject)).length, 0);
    const sched = api.tutorScheduleFor_('T001');
    assert.deepStrictEqual(sched.notDone.map(x => x.bookingId), [c.b, c.a]);
    c.at('2026-10-24 09:00'); assert.deepStrictEqual(api.tutorScheduleFor_('T001').notDone, [], 'quá 7 ngày');
  });

  t('I354', '8.1.12 E1, E2: job lỡ lượt, bảo trì, tutor hoặc admin chọn sát giờ, yêu cầu huỷ treo, tutor bị khoá, gửi hỏng, buổi không lương từ trước nâng cấp: không doạ sai, không gửi đôi; đổi giờ cấu hình thì chữ đổi theo', () => {
    // Job lỡ lượt: chạy lần đầu sau 50 giờ: nhắc với hạn thật (báo đỏ + RESULT_EXPIRE_AFTER_NOTICE_HOURS), chưa chuyển.
    let c = taught(), api = c.api;
    job(c, '2026-10-15 22:00');
    assert.strictEqual(c.row('BOOKINGS', c.a).status, 'CONFIRMED');
    const exp = api.resultDeadlineInfo_(c.row('BOOKINGS', c.a), api.getNow_()).expireAt;
    assert.ok(+exp > +at(10, 15, 22) && tutorMails(c)[0].htmlBody.indexOf('deadline ' + api.fmtDateTime_(exp)) !== -1, 'giờ thật khi báo đỏ muộn');
    // Bảo trì: không nhắc khi đang bảo trì; mở lại thì nhắc với mốc đã dời.
    c = taught(); api = c.api;
    cfgSet(c, 'MAINTENANCE_MODE', 'READONLY');
    job(c, '2026-10-15 10:00'); job(c, '2026-10-16 10:00');
    assert.strictEqual(tutorMails(c).length, 0);
    cfgSet(c, 'MAINTENANCE_MODE', 'OFF');
    job(c, '2026-10-16 10:30');
    assert.strictEqual(tutorMails(c).length, 1);
    const e2 = api.resultDeadlineInfo_(c.row('BOOKINGS', c.a), api.getNow_()).expireAt;
    assert.ok(+e2 > +at(10, 16, 10, 30) && tutorMails(c)[0].htmlBody.indexOf('deadline ' + api.fmtDateTime_(e2)) !== -1);
    // Tutor chọn ngay trước lượt job; admin chọn thay: không nhắc.
    c = taught(); api = c.api;
    c.at('2026-10-14 20:40');
    assert.ok(api.submitSessionResultFor_('T001', c.a, 'COMPLETED', 'van@tutor.test').ok);
    assert.ok(api.adminSetResult_(c.b, ADMIN, 'COMPLETED').ok);
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 0);
    // Yêu cầu huỷ treo (tutor không chọn được): buổi đó không nằm trong thư, không bị đánh dấu đã nhắc.
    c = taught(); api = c.api;
    c.at('2026-10-14 20:45');
    c.setSlot('T001', K(13, 10), '19:00', 'CANCEL_PENDING');
    api.clearDbCache_(); api.withLock_(() => { api.resultOverdueInLock_(api.getNow_(), true); api.tutorResultMailInLock_(api.getNow_()); });
    api.clearDbCache_();
    assert.strictEqual(tutorMails(c).length, 1);
    assert.ok(tutorMails(c)[0].htmlBody.indexOf(c.a) === -1 && tutorMails(c)[0].htmlBody.indexOf(c.b) !== -1 && !c.row('BOOKINGS', c.a).result_mail_at);
    assert.deepStrictEqual(api.tutorScheduleFor_('T001').toConfirm.map(x => [x.pendingCancel, x.ended, x.overdue]), [[true, true, true], [false, true, true]]);
    // Cùng một lượt vừa có buổi cần nhắc vừa có buổi vừa không lương: một thư gộp.
    c = taught(); api = c.api;
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(c.a), { status: 'NOT_COMPLETED', result_by: 'SYSTEM', result_at: at(10, 14, 20) }));
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 1);
    const both = tutorMails(c)[0];
    assert.ok(/some need confirming, some are unpaid \(2\)/.test(both.subject) && both.htmlBody.indexOf(c.a) !== -1 && both.htmlBody.indexOf(c.b) !== -1, both.subject);
    assert.ok(c.row('BOOKINGS', c.a).unpaid_mail_at && c.row('BOOKINGS', c.b).result_mail_at);
    // Soát F6: tắt riêng mẫu gộp không làm mất lời nhắc 24 giờ; buổi không lương báo ở lượt sau, mỗi lượt một thư.
    c = taught(); api = c.api;
    api.withLock_(() => api.table_('EMAIL_TEMPLATES').insert({ key: 'TUTOR_RESULT_BOTH', active: false }));
    api.clearContentCache_();
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(c.a), { status: 'NOT_COMPLETED', result_by: 'SYSTEM', result_at: at(10, 14, 20) }));
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 1, 'lời nhắc 24 giờ vẫn đi');
    assert.ok(tutorMails(c)[0].htmlBody.indexOf(c.b) !== -1 && tutorMails(c)[0].htmlBody.indexOf(c.a) === -1 && c.row('BOOKINGS', c.b).result_mail_at && !c.row('BOOKINGS', c.a).unpaid_mail_at);
    job(c, '2026-10-14 21:45'); job(c, '2026-10-14 22:45');
    assert.strictEqual(tutorMails(c).length, 2);
    assert.ok(tutorMails(c)[1].htmlBody.indexOf(c.a) !== -1 && /^Unpaid: /.test(tutorMails(c)[1].subject));
    // Tutor bị khoá.
    c = taught(); api = c.api;
    api.withLock_(() => api.table_('USERS').update(api.table_('USERS').byId('T001'), { status: 'DISABLED' }));
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 0);
    // Gửi hỏng: bỏ dấu, giờ sau gửi lại đúng một lần.
    c = taught(); api = c.api;
    const restore = breakMail(c, 'van@tutor.test');
    job(c, '2026-10-14 20:45'); restore();
    assert.ok(!c.row('BOOKINGS', c.a).result_mail_at && tutorMails(c).length === 0);
    job(c, '2026-10-14 21:45'); job(c, '2026-10-14 22:45');
    assert.strictEqual(tutorMails(c).length, 1);
    // Mẫu tắt: không đánh dấu, không thử gửi mỗi giờ.
    c = taught(); api = c.api;
    api.withLock_(() => api.table_('EMAIL_TEMPLATES').insert({ key: 'TUTOR_RESULT_DUE', active: false }));
    api.clearContentCache_();
    job(c, '2026-10-14 20:45'); job(c, '2026-10-14 21:45');
    assert.ok(!c.row('BOOKINGS', c.a).result_mail_at && !c.rows('ACTIVITY_LOG').some(l => l.action === 'MAIL_TEMPLATE_OFF'));
    // Đổi giờ cấu hình: chữ và mốc theo.
    c = taught(); api = c.api;
    cfgSet(c, 'RESULT_NOTICE_AFTER_HOURS', 6); cfgSet(c, 'RESULT_EXPIRE_AFTER_HOURS', 30); cfgSet(c, 'RESULT_LAST_CALL_HOURS', 1);
    job(c, '2026-10-14 03:00');
    assert.ok(/more than 6 hours/.test(tutorMails(c)[0].htmlBody) && /deadline 15\/10\/2026 0(3:00|1:30)/.test(tutorMails(c)[0].htmlBody), tutorMails(c)[0].htmlBody.substring(0, 1200));
    // PAYROLL_STATUSES tính cả Không hoàn thành: câu "không tính lương" sẽ sai nên không gửi.
    c = taught(); api = c.api;
    cfgSet(c, 'PAYROLL_STATUSES', 'COMPLETED,STUDENT_ABSENT,NOT_COMPLETED');
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 0);
    // Buổi đã Không hoàn thành từ hơn 48 giờ trước (trước nâng cấp): không gửi thư cũ.
    c = taught(); api = c.api;
    api.withLock_(() => { const tb = api.table_('BOOKINGS'); [c.a, c.b].forEach(id => tb.update(tb.byId(id), { status: 'NOT_COMPLETED', result_by: 'SYSTEM', result_at: at(10, 15, 20) })); });
    job(c, '2026-10-18 09:00');
    assert.strictEqual(tutorMails(c).length, 0);
    // Vừa chuyển trong 48 giờ (giờ sau nâng cấp): một thư, một lần.
    job(c, '2026-10-17 10:00'); job(c, '2026-10-17 11:00');
    assert.strictEqual(tutorMails(c).length, 1);
    // Chưa chạy menu 1 (thiếu cột): không gửi, không lỗi.
    c = taught(); api = c.api;
    const sh = c.env.state.spreadsheets.DB_STAGING_TEST.sheets.BOOKINGS, i = sh.values[0].indexOf('result_mail_at');
    sh.values.forEach(r => r.splice(i, 1)); api.clearDbCache_();
    job(c, '2026-10-14 20:45');
    assert.strictEqual(tutorMails(c).length, 0);
  });

  t('I365', '8.1.12 soát F5: thư nhắc bị hoãn vì gần hết hạn mức rồi gửi được thì email tổng hợp không báo "bị bỏ"; còn chờ thì đếm một lần và nói sẽ thử lại; thư không thử lại vẫn báo người nhận KHÔNG nhận được', () => {
    const digest = (c) => c.env.state.mails.filter(m => /^(Trưa|Tối) \d\d/.test(m.subject)).map(m => m.htmlBody);
    const low = (c) => cfgSet(c, 'MAIL_LOW_QUOTA_RESERVE', 100000);
    const skips = (c) => c.rows('ACTIVITY_LOG').filter(l => l.action === 'MAIL_SKIPPED_LOW_QUOTA').length;
    const event = (c, when) => { c.at(when); c.api.notify_('ADMIN_CANCELLED', { message: 'việc quan trọng', message_en: 'x' }); };
    // (a) Bị hoãn hai lượt, gửi được trước mốc tối.
    let c = taught();
    low(c); job(c, '2026-10-14 19:45'); job(c, '2026-10-14 20:45');
    assert.strictEqual(skips(c), 2);
    cfgSet(c, 'MAIL_LOW_QUOTA_RESERVE', 15); job(c, '2026-10-14 20:55');
    assert.strictEqual(tutorMails(c).length, 1, 'tutor đã nhận');
    event(c, '2026-10-14 20:58'); job(c, '2026-10-14 21:05');
    let h = digest(c).pop();
    assert.ok(h.indexOf('TUTOR_RESULT') === -1 && !/BỊ BỎ|CHƯA gửi được/.test(h), 'không báo sai: ' + h.substring(h.indexOf('Hoạt động khác'), h.indexOf('Hoạt động khác') + 400));
    // (b) Vẫn chưa gửi được tới mốc tối, kể cả lượt job đang gửi lại: đếm một thư.
    c = taught();
    low(c); job(c, '2026-10-14 19:45'); job(c, '2026-10-14 20:45');
    job(c, '2026-10-14 21:05');
    assert.strictEqual(digest(c).length, 1, 'riêng thư chưa gửi được đã đủ để gửi email');
    h = digest(c)[0];
    assert.ok(/Thư nhắc CHƯA gửi được[^<]*: 1 thư<\/b>/.test(h) && /TUTOR_RESULT_DUE ×1/.test(h) && h.indexOf('van@tutor.test') !== -1 && !/KHÔNG nhận được/.test(h), h.substring(h.indexOf('Hoạt động khác'), h.indexOf('Hoạt động khác') + 400));
    // Sau đó gửi được: email kế không nhắc lại.
    cfgSet(c, 'MAIL_LOW_QUOTA_RESERVE', 15); job(c, '2026-10-14 22:05');
    event(c, '2026-10-15 09:00'); job(c, '2026-10-15 12:05');
    assert.ok(!/TUTOR_RESULT|BỊ BỎ|CHƯA gửi được/.test(digest(c).pop()));
    // (b2) Bị hoãn rồi tutor đã tự ghi kết quả: không còn gì để nhắc, một mình không làm gửi email.
    c = taught(); low(c); job(c, '2026-10-14 19:45'); assert.strictEqual(skips(c), 1);
    c.api.withLock_(() => { const t = c.api.table_('BOOKINGS'); t.all().filter(b => b.status === 'CONFIRMED').forEach(b => t.update(b, { status: 'COMPLETED', result_at: c.api.getNow_(), result_by: 'T001' })); });
    c.api.clearDbCache_(); job(c, '2026-10-14 21:05');
    assert.ok(!digest(c).some(x => /CHƯA gửi được|BỊ BỎ/.test(x)));
    // (c) Thư không có đường thử lại: vẫn báo bị bỏ, mỗi thư một lần đếm.
    c = mk(); low(c); c.at('2026-10-14 09:00');
    c.api.sendMail_(EMAIL.S003, 'x', '<p>x</p>', 'MORNING', 'low'); c.api.clearDbCache_();
    job(c, '2026-10-14 12:05');
    assert.ok(/Thư BỊ BỎ[^<]*KHÔNG nhận được\): 1 thư/.test(digest(c)[0]));
    // (d) Nhắc trước giờ học bị bỏ rồi thử lại trong cửa sổ nhắc: tới được thì không báo; không tới được thì mỗi người một thư.
    const remind = (again) => {
      const d = taught();
      low(d); d.at('2026-10-13 17:55'); d.api.reminderJob(); d.api.clearDbCache_();
      if (again) cfgSet(d, 'MAIL_LOW_QUOTA_RESERVE', 15);
      d.at('2026-10-13 18:10'); d.api.reminderJob(); d.api.clearDbCache_();
      cfgSet(d, 'MAIL_LOW_QUOTA_RESERVE', 15); event(d, '2026-10-13 20:00'); job(d, '2026-10-13 21:05');
      return digest(d).pop();
    };
    const lostMail = remind(false);
    assert.ok(/KHÔNG nhận được\): 2 thư<\/b> · loại REMINDER_(STUDENT|TUTOR) ×1, REMINDER_(STUDENT|TUTOR) ×1/.test(lostMail), 'học viên và tutor, mỗi người một lần: ' + lostMail.substring(lostMail.indexOf('Hoạt động khác'), lostMail.indexOf('Hoạt động khác') + 300));
    assert.ok(!/BỊ BỎ|CHƯA gửi được/.test(remind(true)), 'thử lại tới được');
  });

};
