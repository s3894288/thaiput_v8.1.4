/**
 * chunk5s.js · Test chunk 5S (bản 8.1.10): gói 10, 20 buổi, bù +3 ngày, gói nối đuôi chạy ngay khi hết lượt, hạn chốt lịch tutor
 * 15:00 thứ Bảy, lương khi huỷ giờ, admin mở và đóng giờ. Được integration.js gọi: require('./chunk5s')(t).
 * Lịch mặc định: thứ Hai 12/10/2026 10:00; tuần A 12 đến 18/10 đã mở 19:00 đến 21:00; các test gói mở thêm giờ 10:00.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { load } = require('./load');
const { mk, K, EMAIL, oldTechResult, oldAdminTech, oldTechFault } = require('./scenarios');
const { D } = require('./fixtures');

const ADMIN = 'admin.karn@gmail.com';
const TUTORS = ['T001', 'T002', 'T003', 'T004'];
const NEW_PACKAGES = [
  { code: 'PASS_10', name: 'Gói 10 buổi trong 30 ngày', name_en: '10 lessons in 30 days', type: 'DAYS', days: 30, sessions: 10, price_vnd: 1200000, active: true },
  { code: 'PASS_20', name: 'Gói 20 buổi trong 30 ngày', name_en: '20 lessons in 30 days', type: 'DAYS', days: 30, sessions: 20, price_vnd: 2200000, active: true }
];

/** Ngày thứ n kể từ 12/10/2026 (n = 0 là thứ Hai 12/10), dạng khoá và Date. */
const day = (n) => new Date(2026, 9, 12 + n);
const key = (n) => { const d = day(n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dk = (d) => (d instanceof Date ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') : '');

/** Môi trường kịch bản có thêm gói 10, 20 buổi và giờ 10:00 mở sẵn cho 4 tutor từ 13/10 trong 75 ngày. */
function env5s(now) {
  const c = mk(now);
  c.putRows('PACKAGES', NEW_PACKAGES);
  const rows = []; let n = 100000;
  for (let i = 1; i <= 75; i++) TUTORS.forEach(t => rows.push({ avail_id: 'AV' + (++n), tutor_id: t, date: day(i), slot: '10:00', status: 'OPEN', created_at: D(10, 10) }));
  c.putRows('AVAILABILITY', rows);
  c.api.clearDbCache_();
  let k = 0;
  /** Học viên mới chưa có gói. */
  c.student = () => {
    const id = 'S1' + String(++k).padStart(2, '0'), email = id.toLowerCase() + '@student.test';
    c.putRows('USERS', [{ user_id: id, role: 'STUDENT', email, name: 'Mới ' + k, status: 'ACTIVE', created_at: D(1, 9) }]);
    c.api.clearDbCache_();
    return { id, email };
  };
  /** Mua gói qua đúng đường web: gửi đăng ký rồi admin duyệt. Trả mã gói học viên. */
  c.buy = (s, code) => {
    c.api.clearDbCache_();
    const r = c.api.submitRegistration_(c.form({ email: s.email, name: 'Mới', package_code: code }));
    assert.ok(r.ok, 'đăng ký ' + code + ': ' + r.reasons);
    const a = c.api.approveRegistration_(r.regId, ADMIN);
    assert.ok(a.ok, 'duyệt ' + code);
    return a.spId;
  };
  c.bookDays = (s, ns, slot) => c.api.bookSessionsFor_(s.id, ns.map(x => ({ date: key(x), slot: slot || '10:00' })), s.email);
  c.ok = (res) => { res.forEach(r => assert.ok(r.ok, r.date + ' ' + r.reason)); return res; };
  c.bk = (id) => c.row('BOOKINGS', id);
  c.spOf = (id) => c.bk(id).sp_id;
  /** "status|start|end|start_source" của một gói học viên. */
  c.state = (id) => { const x = c.sp(id); return [x.status, dk(x.start_date), dk(x.end_date), x.start_source || ''].join('|'); };
  c.endOf = (id) => dk(c.sp(id).end_date);
  c.used = (s, spId) => { c.api.clearDbCache_(); return c.api.pkgSummary_(c.sp(spId), c.api.pkgDefs_()[c.sp(spId).package_code], c.api.studentBookings_(s.id)).sessionsUsed; };
  c.cancel = (s, bookingId) => { c.api.clearDbCache_(); const r = c.api.cancelBookingFor_(s.id, bookingId, s.email); assert.ok(r.ok, 'huỷ ' + r.reason); };
  c.absent = (bookingId) => { c.api.clearDbCache_(); const r = c.api.adminMarkTutorAbsent_(bookingId, ADMIN, { confirm: true }); assert.ok(r.ok, 'vắng tutor ' + r.reason); };
  // 'STUDENT_ABSENT' là lựa chọn STUDENT_FAULT của trang mới; 'TECH_ISSUE' chỉ còn ở dữ liệu bản cũ (oldTechResult).
  c.result = (bookingId, result) => { const b = c.bk(bookingId), r = result === 'TECH_ISSUE' ? oldTechResult(c.api, bookingId) : c.api.submitSessionResultFor_(b.tutor_id, bookingId, result === 'STUDENT_ABSENT' ? 'STUDENT_FAULT' : result, 'tutor', { confirm: true }); assert.ok(r.ok, result + ' ' + r.reason); };
  /** Admin sửa một ô ở tab STUDENT_PACKAGES (đúng đường onEdit). */
  c.editCell = (spId, col, value) => {
    c.api.clearDbCache_();
    const sheet = c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('STUDENT_PACKAGES');
    const rg = sheet.getRange(c.sp(spId)._row, c.api.SCHEMA.STUDENT_PACKAGES.cols.indexOf(col) + 1);
    rg.setValue(value);
    return c.api.onEditInstallable({ range: rg, value: String(value), oldValue: '', user: { getEmail: () => ADMIN } });
  };
  c.recompute = (s) => { c.api.clearDbCache_(); c.api.withLock_(() => { c.api.recomputeStudentPackages_(s.id, 'SYSTEM'); }); };
  c.cfgSet = (k2, v) => { c.api.clearDbCache_(); c.api.withLock_(() => { const tb = c.api.table_('CONFIG'), r = tb.byId(k2); if (r) tb.update(r, { value: v }); else tb.insert({ key: k2, value: v }); }); c.api.clearConfigCache_(); };
  return c;
}
/** Đăng nhập bằng link thật, trả token phiên. */
function login(c, uid) {
  c.api.clearDbCache_();
  const url = c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_(uid)));
  const r = c.api.apiExchangeToken(url.match(/[?&]t=([a-f0-9]{64})/)[1], 'Test');
  assert.ok(r.ok, 'đăng nhập ' + uid);
  return r.data.sessionToken;
}

module.exports = function (t) {
  // ═══ A. Gói học ═══
  t('I250', '5S A1: file mới tinh: PASS_10, PASS_20 đang bán (30 ngày, 10 và 20 buổi, giá 0), PASS_2W, PASS_1M vẫn có dòng nhưng tắt bán; số lấy từ DEFAULTS_; mã chuyển khoản ngắn', () => {
    const { api, env } = load({ props: {} });
    env.state.activeUserEmail = env.state.effectiveUserEmail; env.createSpreadsheet('NEW_DB', 'THAIPUT_DB_STAGING'); env.state.activeSpreadsheetId = 'NEW_DB';
    api.setupFirstRun(); api.clearDbCache_();
    const rows = api.table_('PACKAGES').all().map(p => [p.code, p.name, p.name_en, p.type, p.days, p.sessions, p.price_vnd, String(p.active).toUpperCase()].join('|'));
    assert.deepStrictEqual(rows.slice(1), ['PASS_2W|Gói 2 tuần|2-week package|DAYS|14||0|FALSE', 'PASS_1M|Gói 1 tháng|1-month package|DAYS|30||0|FALSE',
      'PASS_10|Gói 10 buổi trong 30 ngày|10 lessons in 30 days|DAYS|30|10|0|TRUE', 'PASS_20|Gói 20 buổi trong 30 ngày|20 lessons in 30 days|DAYS|30|20|0|TRUE']);
    const d = api.DEFAULTS_;
    assert.deepStrictEqual([d.PKG_10_DAYS, d.PKG_10_SESSIONS, d.PKG_20_DAYS, d.PKG_20_SESSIONS, d.COMP_DAYS_COUNTED, d.TUTOR_DEADLINE_AT, d.TUTOR_REMIND_AT], [30, 10, 30, 20, 3, 'SAT 15', 'FRI 15']);
    assert.deepStrictEqual(api.apiPublicInfo().data.packages.map(p => p.code), ['TRIAL', 'PASS_10', 'PASS_20']);
    assert.strictEqual(api.PKG_SHORT_.PASS_10 + ' ' + api.PKG_SHORT_.PASS_20, '10B 20B');
  });

  t('I251', '5S A1, A7: PASS_10 đăng ký web, gia hạn từ cổng, admin duyệt bằng dropdown, tính doanh thu; giá 0 thì chỉ đăng ký qua Zalo', () => {
    const c = env5s(), { api } = c, s = c.student();
    const r = api.submitRegistration_(c.form({ email: s.email, package_code: 'PASS_10' }));
    assert.ok(r.ok && / 10B$/.test(r.transferCode), r.transferCode);
    api.clearDbCache_();
    assert.ok(api.handleAdminEdit_('REGISTRATIONS', 'admin_action', r.regId, 'Duyệt', ADMIN).ok);
    const sp = c.rows('STUDENT_PACKAGES').find(x => x.reg_id === r.regId);
    assert.strictEqual(sp.sessions_total + '|' + sp.status, '10|INACTIVE');
    const tok = login(c, s.id);
    const re = api.apiStudentRenew(tok, { package_code: 'PASS_20', screenshot: c.form().screenshot });
    assert.ok(re.ok && / 20B$/.test(re.data.transferCode), JSON.stringify(re));
    api.clearDbCache_(); assert.ok(api.approveRegistration_(re.data.regId, ADMIN).ok);
    api.clearDbCache_();
    const rev = api.computeMonthReport_(2026, 10).revenue;
    assert.deepStrictEqual([rev.PASS_10, rev.PASS_20], [{ count: 1, total: 1200000 }, { count: 1, total: 2200000 }]);
    api.withLock_(() => { const tb = api.table_('PACKAGES'); tb.update(tb.byId('PASS_10'), { price_vnd: 0 }); });
    assert.deepStrictEqual(api.submitRegistration_(c.form({ email: c.student().email, package_code: 'PASS_10' })).reasons, ['PACKAGE_CONTACT']);
  });

  t('I252', '5S A3: gói 2 tuần, 1 tháng đã bán không giới hạn buổi, giữ hạn, bù +1 ngày; đăng ký đang chờ vẫn kích hoạt được sau khi tắt bán, đăng ký mới thì không', () => {
    const c = env5s(), { api } = c, s = c.student();
    const pending = api.submitRegistration_(c.form({ email: s.email, package_code: 'PASS_2W' }));
    assert.ok(pending.ok);
    api.clearDbCache_();
    api.withLock_(() => { const tb = api.table_('PACKAGES'); ['PASS_2W', 'PASS_1M'].forEach(k => tb.update(tb.byId(k), { active: false })); });
    assert.deepStrictEqual(api.submitRegistration_(c.form({ email: 'khac@student.test', package_code: 'PASS_2W' })).reasons, ['INVALID_INPUT']);
    api.clearDbCache_();
    const spId = api.approveRegistration_(pending.regId, ADMIN).spId;
    const res = c.ok(c.bookDays(s, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
    assert.ok(res.every(r => c.spOf(r.bookingId) === spId), '12 buổi, không giới hạn');
    assert.strictEqual(c.state(spId), 'ACTIVE|13/10|26/10|BOOKING', 'hạn 14 ngày như cũ');
    c.at(key(1) + ' 10:05'); c.result(res[0].bookingId, 'COMPLETED');
    c.at(key(2) + ' 10:05'); c.absent(res[1].bookingId);
    c.at(key(3) + ' 10:05'); c.absent(res[2].bookingId);
    assert.strictEqual(c.endOf(spId), '28/10', 'mỗi buổi bù +1 ngày');
    assert.strictEqual(c.sp(spId).sessions_total, '', 'không có số buổi');
  });

  t('I253', '5S A4: PASS_10 buổi 11 bị từ chối NO_SESSIONS, PASS_20 buổi 21; ngày cuối (bắt đầu + 29) đặt được, ngày liền sau OUT_OF_RANGE; 2 buổi một ngày bị từ chối; huỷ đúng hạn trả lượt, huỷ muộn và vắng trừ lượt', () => {
    const c = env5s(), { api } = c, a = c.student(), b = c.student(), e = c.student();
    const sa = c.buy(a, 'PASS_10'), res = c.ok(c.bookDays(a, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    assert.strictEqual(c.state(sa), 'ACTIVE|13/10|11/11|BOOKING');
    assert.strictEqual(c.bookDays(a, [11])[0].reason, 'NO_SESSIONS');
    assert.strictEqual(c.bookDays(a, [2], '20:00')[0].reason, 'ONE_PER_DAY');
    c.cancel(a, res[9].bookingId);
    c.ok(c.bookDays(a, [11]));
    // huỷ muộn (admin huỷ sau 15:00 hôm trước): trừ lượt
    c.at(key(1) + ' 16:00'); api.clearDbCache_();
    assert.ok(api.adminCancelBooking_(res[1].bookingId, ADMIN, 'học viên xin huỷ muộn', api.getNow_()).ok);
    assert.strictEqual(c.bk(res[1].bookingId).status, 'CANCELLED_LATE');
    c.at(key(3) + ' 10:05'); c.result(res[2].bookingId, 'STUDENT_ABSENT');
    assert.strictEqual(c.used(a, sa), 10);
    assert.strictEqual(c.bookDays(a, [12])[0].reason, 'NO_SESSIONS');

    const sb = c.buy(b, 'PASS_20');
    c.at('2026-10-12 10:00');
    c.ok(c.bookDays(b, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])); c.ok(c.bookDays(b, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]));
    assert.strictEqual(c.bookDays(b, [21])[0].reason, 'NO_SESSIONS');
    assert.strictEqual(c.used(b, sb), 20);

    const se = c.buy(e, 'PASS_10'); c.ok(c.bookDays(e, [1]));
    c.at(key(10) + ' 10:00');
    assert.strictEqual(c.bookDays(e, [1 + 30])[0].reason, 'OUT_OF_RANGE', 'ngày liền sau ngày cuối');
    const last = c.ok(c.bookDays(e, [1 + 29]))[0];
    assert.strictEqual(c.spOf(last.bookingId), se);
    assert.strictEqual(c.endOf(se), '11/11');
  });

  t('I254', '5S A5: gói 10, 20 buổi: mỗi buổi bù trả lượt và +3 ngày, không trần (1, 2, 5 lần); đổi lỗi sang học viên thì rút; tính lại nhiều lần không cộng thêm; trước khi khoá không cộng; CONFIG COMP_DAYS_COUNTED; TRIAL vẫn +3 một lần', () => {
    const c = env5s(), { api } = c, s = c.student();
    const sp = c.buy(s, 'PASS_10'), res = c.ok(c.bookDays(s, [1, 2, 3, 4, 5, 6, 7, 8]));
    c.at(key(1) + ' 10:05'); c.absent(res[0].bookingId);
    assert.strictEqual(c.state(sp), 'ACTIVE|14/10|12/11|BOOKING', 'chưa khoá: ngày bắt đầu lùi, không cộng ngày');
    c.at(key(2) + ' 10:05'); c.result(res[1].bookingId, 'COMPLETED');
    assert.strictEqual(c.state(sp), 'ACTIVE|14/10|12/11|LOCKED');
    const ends = [];
    [2, 3, 4, 5, 6].forEach(i => { c.at(key(i + 1) + ' 10:05'); c.absent(res[i].bookingId); ends.push(c.endOf(sp)); });
    assert.deepStrictEqual(ends, ['15/11', '18/11', '21/11', '24/11', '27/11'], '1, 2, 5 lần bù: mỗi lần +3');
    assert.strictEqual(c.used(s, sp), 2, 'buổi bù trả lượt: còn 1 hoàn thành, 1 đang giữ');
    assert.strictEqual(c.sp(sp).comp_days, 15);
    c.recompute(s); c.recompute(s); api.hourlyJob(); c.recompute(s);
    assert.strictEqual(c.endOf(sp) + ' ' + c.sp(sp).comp_days, '27/11 15', 'tính lại không cộng thêm');
    // Kỹ thuật: mặc định lỗi tutor (bù), admin đổi sang lỗi học viên thì rút và trừ lượt, đổi lại thì bù lại
    c.at(key(8) + ' 10:05'); c.result(res[7].bookingId, 'TECH_ISSUE');
    assert.strictEqual(c.endOf(sp), '30/11'); assert.strictEqual(c.used(s, sp), 1);
    api.clearDbCache_(); assert.ok(oldTechFault(api, res[7].bookingId, 'STUDENT', ADMIN).ok);
    assert.strictEqual(c.endOf(sp), '27/11'); assert.strictEqual(c.used(s, sp), 2);
    api.clearDbCache_(); assert.ok(oldTechFault(api, res[7].bookingId, 'TUTOR', ADMIN).ok);
    assert.strictEqual(c.endOf(sp), '30/11');
    // CONFIG đổi số ngày bù của gói có số buổi (buổi đã ghi không tính lại)
    c.cfgSet('COMP_DAYS_COUNTED', 5);
    const more = c.ok(c.bookDays(s, [12]))[0];
    c.at(key(12) + ' 10:05'); c.absent(more.bookingId);
    assert.strictEqual(c.endOf(sp), '05/12');
    // Trial không đổi: +3 đúng một lần
    const tr = c.student(), st = c.buy(tr, 'TRIAL');
    const r2 = c.ok(c.bookDays(tr, [14, 15]));
    c.at(key(14) + ' 10:05'); c.result(r2[0].bookingId, 'COMPLETED');
    const end0 = c.endOf(st);
    c.at(key(15) + ' 10:05'); c.absent(r2[1].bookingId);
    assert.strictEqual(end0 + ' ' + c.endOf(st), '01/11 04/11');
    const r3 = c.ok(c.bookDays(tr, [17]))[0];
    c.at(key(17) + ' 10:05'); c.absent(r3.bookingId);
    assert.strictEqual(c.endOf(st), '04/11', 'lần bù thứ hai của Trial không cộng ngày');
  });

  t('I255', '5S A5: buổi bù ở ngày cuối cộng cả phần "còn kịp đặt"; gói hết hạn mở lại trong COMP_REOPEN_DAYS và gói nối đuôi dời theo; gói sau đã chạy thì gói 10 buổi vẫn mở lại để giữ lượt', () => {
    const c = env5s(), { api } = c, s = c.student();
    const a = c.buy(s, 'PASS_10'), r = c.ok(c.bookDays(s, [1]))[0];
    const q = c.buy(s, 'PASS_10');
    assert.strictEqual(c.state(q), 'QUEUED|12/11|11/12|FIXED');
    c.at(key(1) + ' 10:05'); c.result(r.bookingId, 'COMPLETED');
    c.at('2026-10-20 10:00');
    const last = c.ok(c.bookDays(s, [30]))[0];
    c.at(key(30) + ' 19:30'); c.absent(last.bookingId);   // ngày cuối 11/11, sau 15:00: còn kịp đặt từ 13/11
    assert.strictEqual(c.endOf(a), '15/11', 'hạn mới = F - 1 (12/11) + 3');
    assert.strictEqual(c.state(q), 'QUEUED|16/11|15/12|FIXED', 'gói nối đuôi dời theo');

    // gói sau đã chạy: buổi bù của gói trước (đã hết hạn chưa quá 7 ngày) mở lại chính gói đó
    const d = env5s(), u = d.student(), p1 = d.buy(u, 'PASS_10'), bs = d.ok(d.bookDays(u, [1, 2])), p2 = d.buy(u, 'PASS_10');
    d.at(key(1) + ' 10:05'); d.result(bs[0].bookingId, 'COMPLETED');
    d.at('2026-11-12 06:00'); d.api.dailyJob();
    assert.strictEqual(d.sp(p1).status + ' ' + d.sp(p2).status, 'EXPIRED ACTIVE');
    d.at('2026-11-13 10:00'); d.absent(bs[1].bookingId);
    assert.strictEqual(d.sp(p1).status, 'ACTIVE', 'mở lại');
    assert.ok(d.sp(p1).end_date > D(13, 11));
    assert.strictEqual(d.used(u, p1), 1, 'lượt được trả ở gói trước');
    assert.strictEqual(d.sp(p2).comp_days_admin, '', 'không chuyển ngày sang gói sau');
    d.ok(d.api.bookSessionsFor_(u.id, [{ date: '2026-11-15', slot: '10:00' }], u.email));
    assert.strictEqual(d.used(u, p1), 2, 'lượt trả lại của gói trước được dùng trước');
  });

  t('I256', '5S A6: thông báo quá số lượt nói đúng tên gói 10 buổi; học viên thấy số buổi còn, ngày bắt đầu, ngày hết hạn; trang chủ mô tả gói có số buổi', () => {
    const c = env5s(), { api } = c, s = c.student();
    const sp = c.buy(s, 'PASS_10'), r = c.ok(c.bookDays(s, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    c.at(key(1) + ' 10:05'); c.result(r[0].bookingId, 'COMPLETED');
    c.at(key(2) + ' 10:05'); c.result(r[1].bookingId, 'TECH_ISSUE');
    c.at(key(2) + ' 11:00'); c.ok(c.bookDays(s, [11]));
    api.clearDbCache_(); assert.ok(oldTechFault(api, r[1].bookingId, 'STUDENT', ADMIN).ok);
    const n = c.rows('NOTIFICATIONS').filter(x => x.event === 'TRIAL_OVER_LIMIT');
    assert.strictEqual(n.length, 1);
    assert.ok(/Gói 10 buổi trong 30 ngày/.test(n[0].message) && !/Trial/.test(n[0].message), n[0].message);
    assert.ok(/10 lessons in 30 days/.test(n[0].message_en) && !/Trial/.test(n[0].message_en), n[0].message_en);
    const card = api.apiStudentHome(login(c, s.id)).data.packages.find(p => p.sp_id === sp);
    assert.deepStrictEqual([card.sessionLimit, card.sessionsLeft, card.start, card.end], [10, 0, key(1), '2026-11-11']);
    const d = api.DEFAULT_CONTENT_['h.pkg_days_count'];
    assert.ok(/\{n\}.*\{d\}/.test(d[0]) && /\{n\}.*\{d\}/.test(d[1]));
    assert.ok(fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'Home.html'), 'utf8').indexOf("'h.pkg_days_count'") !== -1);
  });

  // ═══ A8. Gói mới chạy ngay khi hết lượt (D11) ═══
  t('I260', '5S A8a, b: gói trước (Trial) hết lượt thì đặt được ngay bằng gói mới dù hạn chưa hết, cả khi mua trước (đang QUEUED) lẫn mua sau; ngày bắt đầu = buổi đầu đặt bằng gói mới, hạn = bắt đầu + 29, rồi khoá như thường', () => {
    const c = env5s(), { api } = c, a = c.student(), b = c.student();
    const tr = c.buy(a, 'TRIAL'), r1 = c.ok(c.bookDays(a, [1]))[0], p = c.buy(a, 'PASS_10');
    assert.strictEqual(c.state(p), 'QUEUED|20/10|18/11|FIXED');
    c.ok(c.bookDays(a, [4]));
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT', 'Trial hết lượt (2 buổi đang giữ chỗ): gói mới chờ buổi đầu');
    const x = c.ok(c.bookDays(a, [2]))[0];
    assert.strictEqual(c.spOf(x.bookingId), p);
    assert.strictEqual(c.state(p), 'ACTIVE|14/10|12/11|NEXT');
    assert.strictEqual(c.state(tr).split('|')[0], 'ACTIVE', 'gói trước vẫn trong hạn');
    c.at(key(1) + ' 10:05'); c.result(r1.bookingId, 'COMPLETED');
    c.at(key(2) + ' 10:05'); c.result(x.bookingId, 'COMPLETED');
    assert.strictEqual(c.state(p), 'ACTIVE|14/10|12/11|LOCKED');

    c.at('2026-10-12 10:00');
    c.buy(b, 'TRIAL'); c.ok(c.bookDays(b, [1, 4]));
    const q = c.buy(b, 'PASS_20');
    assert.strictEqual(c.state(q), 'INACTIVE|||NEXT');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(b, [3]))[0].bookingId), q);
    assert.strictEqual(c.state(q), 'ACTIVE|15/10|13/11|NEXT');
  });

  t('I261', '5S A8c: gói trước còn lượt thì buổi trong hạn vào gói trước, gói mới vẫn QUEUED nối đuôi; gói trước không giới hạn buổi giữ luật cũ; gói admin có số buổi cũng tính là hết lượt', () => {
    const c = env5s(), { api } = c, a = c.student(), b = c.student(), e = c.student();
    const tr = c.buy(a, 'TRIAL'); c.ok(c.bookDays(a, [1]));
    const p = c.buy(a, 'PASS_10');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(a, [3]))[0].bookingId), tr);
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT', 'vừa hết lượt');
    const w = c.student(), tw = c.buy(w, 'TRIAL'); c.ok(c.bookDays(w, [1]));
    const pw = c.buy(w, 'PASS_10');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(w, [9]))[0].bookingId), pw, 'ngày sau hạn Trial vẫn đặt được bằng gói nối đuôi như cũ');
    assert.strictEqual(c.state(pw), 'QUEUED|20/10|18/11|FIXED');
    assert.strictEqual(c.sp(tw).status, 'ACTIVE');

    const two = c.buy(b, 'PASS_2W'); c.ok(c.bookDays(b, [1]));
    const nx = c.buy(b, 'PASS_10');
    c.ok(c.bookDays(b, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).forEach(r => assert.strictEqual(c.spOf(r.bookingId), two));
    assert.strictEqual(c.state(nx), 'QUEUED|27/10|25/11|FIXED');

    c.putRows('PACKAGES', [{ code: 'PASS_3', name: 'Gói 3 buổi', name_en: '3 lessons', type: 'DAYS', days: 20, sessions: 3, price_vnd: 100000, active: true }]);
    const own = c.buy(e, 'PASS_3'); c.ok(c.bookDays(e, [1, 2]));
    const after = c.buy(e, 'PASS_1M');
    assert.strictEqual(c.state(after).split('|')[0], 'QUEUED');
    c.ok(c.bookDays(e, [3]));
    assert.strictEqual(c.state(after), 'INACTIVE|||NEXT');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(e, [4]))[0].bookingId), after);
    assert.strictEqual(c.sp(own).status, 'ACTIVE');
  });

  t('I262', '5S A8d: hết lượt mà chưa đặt thì gói mới không tự chạy sau ngày cuối gói trước; tự kích hoạt đếm từ buổi cuối của gói trước, không từ ngày mua', () => {
    const c = env5s(), { api } = c, a = c.student();
    const tr = c.buy(a, 'TRIAL'), p = (c.ok(c.bookDays(a, [1])), c.buy(a, 'PASS_10'));
    c.ok(c.bookDays(a, [6]));   // buổi Trial cuối 18/10
    [8, 9, 20].forEach(i => { c.at(key(i) + ' 06:00'); api.dailyJob(); assert.strictEqual(c.state(p), 'INACTIVE|||NEXT', key(i)); });
    assert.strictEqual(c.sp(tr).status, 'EXPIRED');
    c.at('2026-11-16 06:00'); api.dailyJob();
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT', 'ngày mua 12/10 + 30 đã qua nhưng chưa đủ 30 ngày từ buổi cuối 18/10');
    c.at('2026-11-17 06:00'); api.dailyJob();
    assert.strictEqual(c.state(p), 'ACTIVE|17/11|16/12|FIXED');
  });

  t('I263', '5S A8e: gói trước được trả lượt khi gói mới chưa có buổi thì gói mới về nối đuôi; khi đã có buổi thì giữ ngày, lượt trả lại (kể cả bù +3) dùng được và được dùng trước; không hai buổi một ngày', () => {
    const c = env5s(), { api } = c, a = c.student();
    const tr = c.buy(a, 'TRIAL'), r = c.ok(c.bookDays(a, [1, 4])), p = c.buy(a, 'PASS_10');
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT');
    c.cancel(a, r[1].bookingId);
    assert.strictEqual(c.state(p), 'QUEUED|20/10|18/11|FIXED', 'về nối đuôi');
    const r2 = c.ok(c.bookDays(a, [4]))[0];
    assert.strictEqual(c.spOf(r2.bookingId), tr);
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT');
    const n1 = c.ok(c.bookDays(a, [2]))[0];
    assert.strictEqual(c.state(p), 'ACTIVE|14/10|12/11|NEXT');
    c.cancel(a, r2.bookingId);
    assert.strictEqual(c.state(p), 'ACTIVE|14/10|12/11|NEXT', 'đã có buổi: giữ ngày');
    assert.strictEqual(c.used(a, p), 1);
    assert.strictEqual(c.bookDays(a, [2], '19:00')[0].reason, 'ONE_PER_DAY');
    const back = c.ok(c.bookDays(a, [5]))[0];
    assert.strictEqual(c.spOf(back.bookingId), tr, 'dùng gói trước (mua trước) dù gói mới bắt đầu sớm hơn hoặc muộn hơn');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(a, [6]))[0].bookingId), p);
    // buổi bù của gói trước sau khi gói mới đã chạy: Trial +3 ngày, lượt dùng được trong hạn mới
    c.at(key(1) + ' 10:05'); c.result(r[0].bookingId, 'COMPLETED');
    c.at(key(5) + ' 10:05'); c.absent(back.bookingId);
    assert.strictEqual(c.endOf(tr), '22/10');
    assert.strictEqual(c.endOf(p), '12/11', 'gói mới không đổi');
    const comp = c.ok(c.bookDays(a, [10]))[0];
    assert.strictEqual(c.spOf(comp.bookingId), tr);
    assert.strictEqual(c.used(a, tr) + ' ' + c.used(a, p), '2 2');
    assert.ok(n1.ok);

    // gói mới đặt SAU ngày cuối gói trước: gói trước được trả lượt, gói mới vẫn giữ ngày (không bị kéo về 20/10)
    const d = env5s(), u = d.student();
    d.buy(u, 'TRIAL'); const t2 = d.ok(d.bookDays(u, [1, 4])), p2 = d.buy(u, 'PASS_10');
    d.ok(d.bookDays(u, [10]));
    assert.strictEqual(d.state(p2), 'ACTIVE|22/10|20/11|NEXT');
    d.cancel(u, t2[1].bookingId);
    assert.strictEqual(d.state(p2), 'ACTIVE|22/10|20/11|NEXT');

    // gói mới bắt đầu SỚM hơn gói trước (đặt ngày trước mọi buổi Trial): lượt trả lại vẫn dùng gói mua trước trước
    const e = env5s(), v = e.student(), t3 = e.buy(v, 'TRIAL'), r3 = e.ok(e.bookDays(v, [5, 6])), p3 = e.buy(v, 'PASS_10');
    e.ok(e.bookDays(v, [2]));
    assert.strictEqual(e.state(p3), 'ACTIVE|14/10|12/11|NEXT');
    e.cancel(v, r3[1].bookingId);
    assert.strictEqual(e.spOf(e.ok(e.bookDays(v, [7]))[0].bookingId), t3);
  });

  t('I264', '5S A8f: một lần gửi vượt lượt còn lại: phần dư sang gói mới đúng ngày bắt đầu; huỷ buổi đầu của gói mới thì ngày bắt đầu lùi; gói thứ ba đi theo; tính lại, job hằng ngày, job mỗi giờ không đổi qua lại', () => {
    const c = env5s(), { api } = c, a = c.student();
    const tr = c.buy(a, 'TRIAL'); c.ok(c.bookDays(a, [1]));
    const p = c.buy(a, 'PASS_10'), q = c.buy(a, 'PASS_20');
    assert.strictEqual(c.state(q), 'QUEUED|19/11|18/12|FIXED');
    const r = c.ok(c.bookDays(a, [3, 4, 5]));
    assert.deepStrictEqual(r.map(x => c.spOf(x.bookingId)), [tr, p, p]);
    assert.strictEqual(c.state(p), 'ACTIVE|16/10|14/11|NEXT');
    assert.strictEqual(c.state(q), 'QUEUED|15/11|14/12|FIXED', 'gói thứ ba nối sau hạn mới của gói thứ hai');
    const snap = () => { api.clearDbCache_(); return JSON.stringify(api.studentPackages_(a.id).map(x => [x.sp_id, x.status, dk(x.start_date), dk(x.end_date), x.start_source, x.comp_days, x.comp_days_admin, x.suspended_days])); };
    const stable = (label) => { const s0 = snap(); c.recompute(a); api.hourlyJob(); api.dailyJob(); c.recompute(a); api.hourlyJob(); assert.strictEqual(snap(), s0, label); };
    stable('gói đã chạy sớm');
    c.cancel(a, r[1].bookingId);
    assert.strictEqual(c.state(p), 'ACTIVE|17/10|15/11|NEXT');
    assert.strictEqual(c.state(q), 'QUEUED|16/11|15/12|FIXED');
    c.cancel(a, r[2].bookingId);
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT');
    assert.strictEqual(c.state(q), 'INACTIVE|||NEXT', 'không còn ngày để nối: cùng chờ');
    stable('cả hai gói đang chờ');
    const n = c.ok(c.bookDays(a, [6]))[0];
    assert.strictEqual(c.spOf(n.bookingId), p, 'gói mua trước dùng trước');
    assert.strictEqual(c.state(q), 'QUEUED|17/11|16/12|FIXED');
    stable('sau khi đặt lại');
    c.cancel(a, r[0].bookingId); c.cancel(a, n.bookingId);
    assert.strictEqual(c.state(p), 'QUEUED|20/10|18/11|FIXED', 'Trial còn lượt, gói sau chưa có buổi: về nối đuôi');
    assert.strictEqual(c.state(q), 'QUEUED|19/11|18/12|FIXED');
    stable('về nối đuôi');
  });

  t('I265', '5S A8g: trang học viên và trang quản trị nói "bắt đầu từ buổi đầu tiên đặt bằng gói này", kể cả khi dòng trong Sheets còn QUEUED (dữ liệu trước bản này); hourlyJob ghi lại; mở khoá không cộng ngày cho gói đang chờ', () => {
    const c = env5s(), { api } = c, a = c.student();
    c.buy(a, 'TRIAL'); c.ok(c.bookDays(a, [1, 4]));
    const p = c.buy(a, 'PASS_10');
    api.clearDbCache_(); api.withLock_(() => { const tb = api.table_('STUDENT_PACKAGES'); tb.update(tb.byId(p), { status: 'QUEUED', start_date: D(20, 10), end_date: D(18, 11), start_source: 'FIXED', start_date_locked: D(20, 10) }); });
    const tok = login(c, a.id);
    const card = api.apiStudentHome(tok).data.packages.find(x => x.sp_id === p);
    assert.strictEqual(card.status + ' ' + card.waitsFirst + ' ' + card.start, 'INACTIVE true ');
    assert.strictEqual(api.apiAdminPerson(login(c, 'A01'), a.id).data.packages.find(x => x.sp_id === p).waitsFirst, true);
    assert.strictEqual(c.sp(p).status, 'QUEUED', 'xem trang không ghi gì');
    api.hourlyJob();
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT');
    api.suspendStudent_(a.id, ADMIN); c.at('2026-10-15 10:00'); api.clearDbCache_(); api.unsuspendStudent_(a.id, ADMIN);
    assert.strictEqual(c.sp(p).suspended_days, 0, 'gói chờ buổi đầu chưa chạy: không cộng ngày tạm khoá');
    assert.strictEqual(c.state(p), 'INACTIVE|||NEXT');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(a, [6]))[0].bookingId), p);
    assert.ok(api.DEFAULT_CONTENT_['s.pass_next'] && api.DEFAULT_CONTENT_['ad.pkg_next']);
  });

  t('I266', '5S A8: hàm thuần pkgChainPlan_: không sửa đối số; gói nối đuôi đã tới ngày bắt đầu hay gói đã chạy không bị đổi; gói SESSIONS và gói hết hạn bỏ qua', () => {
    const c = env5s(), { api } = c, defs = api.pkgDefs_();
    const sp = (id, code, at, extra) => Object.assign({ sp_id: id, package_code: code, status: 'ACTIVE', start_date: '', end_date: '', start_source: '', sessions_total: code === 'TRIAL' ? 2 : code === 'PASS_10' ? 10 : '', purchased_at: at, suspended_days: 0 }, extra);
    const trial = sp('A', 'TRIAL', D(1, 10), { start_date: D(13, 10), end_date: D(19, 10), start_source: 'BOOKING' });
    const bks = [1, 2].map(i => ({ booking_id: 'B' + i, sp_id: 'A', date: D(12 + i, 10), status: 'CONFIRMED' }));
    const queued = sp('B', 'PASS_10', D(2, 10), { status: 'QUEUED', start_date: D(20, 10), end_date: D(18, 11), start_source: 'FIXED' });
    const before = JSON.stringify([trial, queued]);
    assert.deepStrictEqual(api.pkgChainPlan_([queued, trial], defs, bks, D(14, 10)).map(x => x.sp.sp_id + ' ' + x.patch.status), ['B INACTIVE']);
    assert.strictEqual(JSON.stringify([trial, queued]), before, 'không sửa đối số');
    assert.strictEqual(api.pkgChainPlan_([trial, queued], defs, bks, D(20, 10)).length, 1, 'đúng ngày bắt đầu mà chưa kích hoạt: còn áp');
    assert.strictEqual(api.pkgChainPlan_([trial, queued], defs, bks, D(21, 10)).length, 0, 'đã qua ngày bắt đầu: để như cũ');
    assert.strictEqual(api.pkgChainPlan_([trial, Object.assign({}, queued, { status: 'ACTIVE' })], defs, bks, D(14, 10)).length, 0);
    assert.strictEqual(api.pkgChainPlan_([Object.assign({}, trial, { status: 'EXPIRED' }), queued], defs, bks, D(14, 10)).length, 0);
    assert.strictEqual(api.pkgChainPlan_([sp('C', 'PACK_12', D(1, 9), { sessions_total: 1 }), queued], defs, [{ sp_id: 'C', date: D(13, 10), status: 'CONFIRMED' }], D(14, 10)).length, 0);
  });

  // ═══ A8h. Gói trước ở MỌI trạng thái lúc mua, kể cả chưa bắt đầu (D13, soát vòng 1 F1) ═══
  /** Đi từng ngày tới ngày n: job hằng ngày 06:00, buổi đã tới ngày thì tutor ghi Hoàn thành, job mỗi giờ. */
  const runTo = (c, s, from, n) => {
    for (let i = from; i <= n; i++) {
      c.at(key(i) + ' 06:00'); c.api.clearDbCache_(); c.api.dailyJob();
      c.at(key(i) + ' 11:00'); c.api.clearDbCache_();
      c.api.studentBookings_(s.id).filter(b => b.status === 'CONFIRMED' && b.date <= day(i)).forEach(b => c.result(b.booking_id, 'COMPLETED'));
      c.api.clearDbCache_(); c.api.hourlyJob();
    }
  };
  const statesOf = (c, ids) => ids.map(id => c.state(id));

  t('I284', '5S A8h: hai gói có số buổi mua trước buổi đầu: gói sau chờ, nối sau gói trước khi gói trước bắt đầu, không tự chạy theo lịch; gói trước hết lượt thì gói sau bắt đầu từ buổi đầu của nó, không mất buổi nào', () => {
    const c = env5s(), s = c.student(), p1 = c.buy(s, 'PASS_10'), p2 = c.buy(s, 'PASS_20');
    assert.deepStrictEqual(statesOf(c, [p1, p2]), ['INACTIVE|||', 'INACTIVE|||NEXT']);
    c.ok(c.bookDays(s, [10, 13, 16]));
    assert.deepStrictEqual(statesOf(c, [p1, p2]), ['ACTIVE|22/10|20/11|BOOKING', 'QUEUED|21/11|20/12|FIXED']);
    runTo(c, s, 1, 35);   // qua mốc 30 ngày từ ngày mua
    assert.deepStrictEqual(statesOf(c, [p1, p2]), ['ACTIVE|22/10|20/11|LOCKED', 'QUEUED|21/11|20/12|FIXED']);

    // gói trước bắt đầu muộn, đặt 2 ngày một buổi: đủ 10 buổi mỗi gói, không buổi nào bị từ chối
    const d = env5s(), u = d.student(), a = d.buy(u, 'PASS_10'), b = d.buy(u, 'PASS_10'), used = [];
    let at = 1;
    for (let i = 0; i < 20; i++) {
      const n = 25 + i * 2;
      runTo(d, u, at, n - 2); at = n - 1;
      d.at(key(n - 1) + ' 11:00'); d.api.clearDbCache_();
      used.push(d.spOf(d.ok(d.bookDays(u, [n]))[0].bookingId));
    }
    assert.deepStrictEqual(used, Array(10).fill(a).concat(Array(10).fill(b)));
    assert.strictEqual(d.state(b).split('|')[1], dk(day(45)), 'gói sau bắt đầu từ buổi đầu tiên đặt bằng nó');
  });

  t('I285', '5S A8h: TRIAL rồi PASS_10, gói không giới hạn rồi gói có số buổi, ba gói mua cùng ngày trước buổi đầu: gói sau không chạy khi gói trước còn lượt; gói thứ ba theo gói thứ hai', () => {
    const c = env5s(), a = c.student(), tr = c.buy(a, 'TRIAL'), p = c.buy(a, 'PASS_10');
    assert.deepStrictEqual(statesOf(c, [tr, p]), ['INACTIVE|||', 'INACTIVE|||NEXT']);
    c.at(key(26) + ' 10:00'); c.ok(c.bookDays(a, [27]));
    assert.deepStrictEqual(statesOf(c, [tr, p]), ['ACTIVE|08/11|14/11|BOOKING', 'QUEUED|15/11|14/12|FIXED']);
    runTo(c, a, 27, 31);   // qua mốc 30 ngày từ ngày mua: Trial còn 1 lượt, gói sau không chạy
    assert.strictEqual(c.state(p), 'QUEUED|15/11|14/12|FIXED');
    c.ok(c.bookDays(a, [33])); assert.strictEqual(c.state(p), 'INACTIVE|||NEXT', 'Trial hết lượt');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(a, [34]))[0].bookingId), p);
    assert.strictEqual(c.state(p), 'ACTIVE|15/11|14/12|NEXT');

    const d = env5s(), u = d.student(), two = d.buy(u, 'PASS_2W'), q = d.buy(u, 'PASS_10');
    assert.deepStrictEqual(statesOf(d, [two, q]), ['INACTIVE|||', 'INACTIVE|||NEXT']);
    d.ok(d.bookDays(u, [20]));
    assert.deepStrictEqual(statesOf(d, [two, q]), ['ACTIVE|01/11|14/11|BOOKING', 'QUEUED|15/11|14/12|FIXED']);
    runTo(d, u, 1, 31);
    assert.strictEqual(d.state(q), 'QUEUED|15/11|14/12|FIXED', 'gói không giới hạn còn hạn');
    const x = d.ok(d.bookDays(u, [32, 35]));
    assert.deepStrictEqual(x.map(r => d.spOf(r.bookingId)), [two, q], 'trong hạn gói trước dùng gói trước, sau ngày cuối mới sang gói sau');

    const e = env5s(), v = e.student(), ids = [e.buy(v, 'PASS_10'), e.buy(v, 'PASS_20'), e.buy(v, 'PASS_10')];
    assert.deepStrictEqual(statesOf(e, ids), ['INACTIVE|||', 'INACTIVE|||NEXT', 'INACTIVE|||NEXT']);
    e.ok(e.bookDays(v, [3]));
    assert.deepStrictEqual(statesOf(e, ids), ['ACTIVE|15/10|13/11|BOOKING', 'QUEUED|14/11|13/12|FIXED', 'QUEUED|14/12|12/01|FIXED']);
    const stable = () => { const s0 = statesOf(e, ids).join(); e.at(key(2) + ' 06:00'); e.api.clearDbCache_(); e.api.dailyJob(); e.api.hourlyJob(); e.api.dailyJob(); e.api.hourlyJob(); e.recompute(v); assert.strictEqual(statesOf(e, ids).join(), s0); };
    stable();
  });

  t('I286', '5S A8h: gói trước tự kích hoạt sau 30 ngày; hết hạn khi còn lượt thì gói sau chạy ngay sau ngày cuối; huỷ hết buổi gói trước thì gói sau lại chờ; một lần gửi nhiều ngày trước khi gói trước bắt đầu', () => {
    const c = env5s(), a = c.student(), p1 = c.buy(a, 'PASS_10'), p2 = c.buy(a, 'PASS_10');
    runTo(c, a, 1, 29);
    assert.deepStrictEqual(statesOf(c, [p1, p2]), ['INACTIVE|||', 'INACTIVE|||NEXT']);
    runTo(c, a, 30, 30);
    assert.deepStrictEqual(statesOf(c, [p1, p2]), ['ACTIVE|11/11|10/12|FIXED', 'QUEUED|11/12|09/01|FIXED']);
    runTo(c, a, 31, 59);
    assert.strictEqual(c.state(p2), 'QUEUED|11/12|09/01|FIXED');
    runTo(c, a, 60, 62);
    assert.deepStrictEqual(statesOf(c, [p1, p2]), ['EXPIRED|11/11|10/12|FIXED', 'ACTIVE|11/12|09/01|FIXED']);

    const d = env5s(), u = d.student(), q1 = d.buy(u, 'PASS_10'), q2 = d.buy(u, 'PASS_10');
    const r = d.ok(d.bookDays(u, [3]))[0];
    assert.strictEqual(d.state(q2), 'QUEUED|14/11|13/12|FIXED');
    d.cancel(u, r.bookingId);
    assert.deepStrictEqual(statesOf(d, [q1, q2]), ['INACTIVE|||', 'INACTIVE|||NEXT'], 'gói trước chưa bắt đầu: gói sau không giữ ngày cũ');

    const e = env5s(), v = e.student(), r1 = e.buy(v, 'PASS_10'), r2 = e.buy(v, 'PASS_10');
    const all = e.ok(e.bookDays(v, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
    assert.deepStrictEqual(all.map(x => e.spOf(x.bookingId)), Array(10).fill(r1).concat([r2]));
    assert.strictEqual(e.state(r2), 'ACTIVE|23/10|21/11|NEXT');

    const f = env5s(), w = f.student(), s1 = f.buy(w, 'PASS_10'), s2 = f.buy(w, 'PASS_10');
    f.cfgSet('BOOKING_HORIZON_DAYS', 60);
    const two = f.ok(f.bookDays(w, [6, 35, 36]));
    assert.deepStrictEqual(two.map(x => f.spOf(x.bookingId)), [s1, s1, s2], 'một lần gửi: gói sau chỉ nhận ngày sau hạn gói trước');
    assert.strictEqual(f.state(s2), 'QUEUED|17/11|16/12|FIXED');

    // buổi đặt xa trước, rồi đặt một ngày sớm quá khoảng của gói trước: gói sau không được chen vào
    const g = env5s(), x = g.student(), t1 = g.buy(x, 'PASS_10'), t2 = g.buy(x, 'PASS_10');
    g.cfgSet('BOOKING_HORIZON_DAYS', 60);
    g.ok(g.bookDays(x, [40]));
    assert.strictEqual(g.bookDays(x, [5])[0].reason, 'OUT_OF_RANGE');
    assert.strictEqual(g.used(x, t2), 0);
    assert.strictEqual(g.state(t1), 'ACTIVE|21/11|20/12|BOOKING');
    // ba gói: gói đầu được trả lượt sau khi gói giữa đã chạy sớm thì gói thứ ba vẫn nối sau hạn gói đầu, không chồng
    const h = env5s(), y = h.student();
    h.putRows('PACKAGES', [{ code: 'PASS_3', name: 'Gói 3 buổi', name_en: '3 lessons', type: 'DAYS', days: 20, sessions: 3, price_vnd: 100000, active: true }]);
    const u1 = h.buy(y, 'PASS_3'), three = h.ok(h.bookDays(y, [1, 2, 3])), u2 = h.buy(y, 'PASS_2W');
    h.ok(h.bookDays(y, [4]));
    const u3 = h.buy(y, 'PASS_2W');
    assert.strictEqual(h.state(u3), 'QUEUED|30/10|12/11|FIXED');
    h.cancel(y, three[2].bookingId);
    assert.deepStrictEqual(statesOf(h, [u1, u2, u3]), ['ACTIVE|13/10|01/11|BOOKING', 'ACTIVE|16/10|29/10|NEXT', 'QUEUED|02/11|15/11|FIXED']);
    // gói giữa đã hết lượt: gói thứ ba chờ buổi đầu của nó dù gói đầu còn lượt, không bị ghim ngày theo gói đầu
    const i = env5s(), z = i.student(), v1 = i.buy(z, 'PASS_10'), v2 = i.buy(z, 'TRIAL'), v3 = i.buy(z, 'PASS_10');
    i.cfgSet('BOOKING_HORIZON_DAYS', 60);
    const got = i.ok(i.bookDays(z, [1, 31, 32, 33]));
    assert.deepStrictEqual(got.map(b => i.spOf(b.bookingId)), [v1, v2, v2, v3]);
    assert.strictEqual(i.state(v3), 'ACTIVE|14/11|13/12|NEXT');
    // gói giữa đã hết lượt, gói đầu còn lượt nhưng buổi của nó đặt xa: gói thứ ba không được bắt đầu sớm hơn gói đầu
    const j = env5s(), m = j.student();
    j.putRows('PACKAGES', [{ code: 'PASS_3', name: 'Gói 3 buổi', name_en: '3 lessons', type: 'DAYS', days: 20, sessions: 3, price_vnd: 100000, active: true }]);
    const m1 = j.buy(m, 'TRIAL'), m2 = j.buy(m, 'PASS_3'), m3 = j.buy(m, 'PASS_10');
    j.cfgSet('BOOKING_HORIZON_DAYS', 60);
    j.ok(j.bookDays(m, [11, 18, 19, 20]));
    assert.strictEqual(j.state(m3), 'INACTIVE|||NEXT');
    assert.strictEqual(j.bookDays(m, [2])[0].reason, 'OUT_OF_RANGE');
    assert.strictEqual(j.used(m, m3) + ' ' + j.used(m, m2), '0 3');
    assert.strictEqual(j.spOf(j.ok(j.bookDays(m, [21]))[0].bookingId), m3);
    assert.strictEqual(j.state(m1), 'ACTIVE|23/10|29/10|BOOKING');
  });

  t('I292', '5S A8h: gói sau ĐÃ có buổi thì giữ ngày của nó khi gói trước bị huỷ hết buổi (ngoại lệ của D13, đúng chính sách); gói trước vẫn dùng lại được', () => {
    const c = env5s(), s = c.student(), tr = c.buy(s, 'TRIAL'), p = c.buy(s, 'PASS_10');
    const first = c.ok(c.bookDays(s, [2]))[0].bookingId;
    assert.strictEqual(c.spOf(c.ok(c.bookDays(s, [27]))[0].bookingId), p);
    const had = c.state(p);
    const r = c.api.withLock_(() => c.api.cancelBookingInternal_(c.api.table_('BOOKINGS').byId(first), 'CANCELLED_STUDENT', s.email, 'Học viên huỷ', 'STUDENT'));
    c.api.clearDbCache_(); c.recompute(s);
    assert.strictEqual(c.state(tr), 'INACTIVE|||');
    assert.strictEqual(c.state(p), had, 'gói sau giữ nguyên ngày');
    assert.strictEqual(had.split('|')[1], '21/10');
    assert.strictEqual(c.spOf(c.ok(c.bookDays(s, [3]))[0].bookingId), tr);
  });

  t('I287', '5S A8h: dòng cũ (gói mua sau còn trống start_source, gói trước chưa bắt đầu hay đang chạy): menu 1 không ghi lại, xem trang không ghi gì, job sau đó áp luật; không tự chạy theo lịch', () => {
    const c = env5s(), { api } = c, a = c.student(), b = c.student();
    const rowsOf = () => JSON.stringify(c.rows('STUDENT_PACKAGES').map(r => Object.assign({}, r, { id_backup: undefined })));   // 8.2.2: menu 1 điền bản sao mã
    /** Đưa dòng gói sau về đúng dạng bản trước ghi: INACTIVE, không ngày, start_source trống. */
    const old = (id) => { api.clearDbCache_(); api.withLock_(() => { const tb = api.table_('STUDENT_PACKAGES'); tb.update(tb.byId(id), { status: 'INACTIVE', start_date: '', end_date: '', start_source: '', start_date_locked: '' }); }); };
    const a1 = c.buy(a, 'PASS_10'), a2 = c.buy(a, 'PASS_20'), b1 = c.buy(b, 'PASS_10'), b2 = c.buy(b, 'PASS_10');
    c.ok(c.bookDays(b, [3]));
    old(a2); old(b2);
    const before = rowsOf(), st = c.env.state;
    st.activeUserEmail = st.effectiveUserEmail; st.activeSpreadsheetId = 'DB_STAGING_TEST';
    st.drive.files.DB_STAGING_TEST = st.drive.files.DB_STAGING_TEST || { id: 'DB_STAGING_TEST', name: 'THAIPUT_DB_STAGING', owner: st.effectiveUserEmail, created: new Date(0) };
    api.clearDbCache_(); assert.ok(api.setupFirstRun().ok);
    assert.strictEqual(rowsOf(), before, 'menu 1 không đổi dòng gói nào');
    const card = (s, id) => api.apiStudentHome(login(c, s.id)).data.packages.find(x => x.sp_id === id);
    assert.strictEqual(card(a, a2).waitsFirst, true);
    assert.strictEqual(card(b, b2).status + ' ' + card(b, b2).start, 'QUEUED 2026-11-14');
    assert.strictEqual(rowsOf(), before, 'xem trang không ghi gì');
    api.clearDbCache_(); api.hourlyJob();
    assert.deepStrictEqual(statesOf(c, [a2, b2]), ['INACTIVE|||NEXT', 'QUEUED|14/11|13/12|FIXED']);
    old(a2);
    c.at(key(31) + ' 06:00'); api.clearDbCache_(); api.dailyJob();
    assert.strictEqual(c.sp(a1).status + ' ' + c.state(a2).split('|')[0], 'ACTIVE QUEUED', 'gói trước tự chạy, gói sau nối đuôi chứ không cùng chạy');

    // gói trước đã hết hạn khi còn lượt, dòng gói sau kiểu cũ: 30 ngày đếm từ ngày sau hạn gói trước, không từ ngày mua
    const d = env5s(), u = d.student(), e1 = d.buy(u, 'PASS_10'); d.ok(d.bookDays(u, [1])); const e2 = d.buy(u, 'PASS_10');
    runTo(d, u, 1, 31);
    assert.strictEqual(d.sp(e1).status + ' ' + d.endOf(e1), 'EXPIRED 11/11');
    d.api.clearDbCache_(); d.api.withLock_(() => { const tb = d.api.table_('STUDENT_PACKAGES'); tb.update(tb.byId(e2), { status: 'INACTIVE', start_date: '', end_date: '', start_source: '', start_date_locked: '' }); });
    runTo(d, u, 32, 60);
    assert.strictEqual(d.state(e2), 'INACTIVE|||');
    runTo(d, u, 61, 61);
    assert.strictEqual(d.state(e2), 'ACTIVE|12/12|10/01|FIXED');
  });

  t('I289', '5S A8h: ngẫu nhiên có hạt giống (240 học viên, tới 3 gói): không gói nào bắt đầu hay mất ngày khi gói mua trước còn lượt và còn hạn; không quá lượt; một buổi mỗi ngày; tính lại lần hai không đổi', () => {
    let seed = 20261224, students = 0, starts = 0, laterStarts = 0;
    const ri = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const CODES = ['TRIAL', 'PASS_3', 'PASS_10', 'PASS_2W'];
    for (let run = 0; run < 240; run++) {
      const c = env5s(), { api } = c, s = c.student(), from = seed, started = new Set(), log = [];
      c.putRows('PACKAGES', [{ code: 'PASS_3', name: 'Gói 3 buổi', name_en: '3 lessons', type: 'DAYS', days: 20, sessions: 3, price_vnd: 100000, active: true }]);
      students++;
      let d = 0, owned = 0, trial = false;
      const why = (m) => 'hạt giống ' + from + ' (học viên ' + run + '): ' + m + '\n' + log.join(' ; ');
      const check = () => {
        api.clearDbCache_();
        const defs = api.pkgDefs_(), bks = api.studentBookings_(s.id), ded = bks.filter(b => api.bookingDeducts_(b)), days = new Set();
        ded.forEach(b => { const k = api.dateKey_(b.date); assert.ok(!days.has(k), why('hai buổi một ngày ' + k)); days.add(k); });
        const sps = api.pkgBuyOrder_(api.studentPackages_(s.id));
        const used = (p) => ded.filter(b => b.sp_id === p.sp_id).length, lim = (p) => api.pkgSessionLimit_(p, defs[p.package_code]);
        sps.forEach((p, i) => {
          assert.ok(!lim(p) || used(p) <= lim(p), why('quá lượt ' + p.sp_id + ' ' + used(p) + '/' + lim(p)));
          const running = p.status !== 'EXPIRED' && (used(p) > 0 || p.status === 'ACTIVE');
          const fresh = running && !started.has(p.sp_id);
          sps.slice(0, i).filter(q => q.status !== 'EXPIRED' && !(lim(q) && used(q) >= lim(q))).forEach(q => {
            const ahead = p.start_date instanceof Date && q.end_date instanceof Date && p.start_date > q.end_date;
            if (fresh) assert.ok(ahead, why(p.sp_id + ' bắt đầu ' + dk(p.start_date) + ' khi ' + q.sp_id + ' còn ' + used(q) + '/' + lim(q) + ' hạn ' + dk(q.end_date)));
            if (p.status === 'QUEUED' && !used(p)) assert.ok(ahead, why(p.sp_id + ' chờ từ ' + dk(p.start_date) + ' chồng lên ' + q.sp_id + ' hạn ' + dk(q.end_date)));
          });
          if (fresh) { starts++; if (i) laterStarts++; }
          if (running) started.add(p.sp_id); else started.delete(p.sp_id);
        });
      };
      const buy = () => {
        let code = CODES[ri(CODES.length)];
        if (code === 'TRIAL' && trial) code = 'PASS_3';
        trial = trial || code === 'TRIAL';
        log.push('mua ' + code); c.buy(s, code); owned++;
      };
      buy(); if (ri(3)) buy(); if (!ri(3)) buy();
      for (let step = 0; step < 12 && d < 46; step++) {
        const op = ri(10);
        api.clearDbCache_();
        if (op === 0 && owned < 3) buy();
        else if (op < 5) {
          const ns = Array.from(new Set(Array.from({ length: 1 + ri(5) }, () => d + 1 + ri(ri(3) ? 8 : 25))));
          log.push('đặt ' + ns.join(',')); c.bookDays(s, ns);
        } else if (op === 5) {
          const open = api.studentBookings_(s.id).filter(b => b.status === 'CONFIRMED' && b.date > day(d + 1));
          if (open.length) { const b = open[ri(open.length)]; log.push('huỷ ' + dk(b.date)); c.cancel(s, b.booking_id); }
        } else {
          for (let n = 1 + ri(ri(4) ? 4 : 20); n > 0 && d < 46; n--) {
            d++; c.at(key(d) + ' 06:00'); api.clearDbCache_(); api.dailyJob(); check();
            c.at(key(d) + ' 11:00'); api.clearDbCache_();
            api.studentBookings_(s.id).filter(b => b.status === 'CONFIRMED' && b.date <= day(d)).forEach(b => {
              const z = ri(10);
              if (z < 3) { log.push('vắng tutor ' + dk(b.date)); c.absent(b.booking_id); } else c.result(b.booking_id, z < 9 ? 'COMPLETED' : 'STUDENT_ABSENT');
              check();
            });
          }
          log.push('tới ngày ' + d); api.clearDbCache_(); api.hourlyJob();
        }
        check();
      }
      const snap = () => JSON.stringify(c.rows('STUDENT_PACKAGES').map(x => [x.sp_id, x.status, dk(x.start_date), dk(x.end_date), x.start_source, x.comp_days, x.comp_days_admin]));
      c.recompute(s); const first = snap(); c.recompute(s); api.clearDbCache_(); api.hourlyJob();
      assert.strictEqual(snap(), first, why('tính lại lần hai đổi dữ liệu'));
    }
    assert.ok(students === 240 && starts > 240 && laterStarts > 60, 'phủ đủ tình huống: ' + starts + ' lượt bắt đầu, ' + laterStarts + ' của gói mua sau');
  });

  // ═══ D14. Gói đã hết hạn mà buổi lỗi phía trường ghi sau khi hết hạn (soát vòng 1 F4) ═══
  t('I288', '5S D14: buổi duy nhất của gói là lỗi phía trường, ghi sau khi gói hết hạn: không tự mở lại, admin được báo đúng MỘT lần cho buổi đó, rồi cộng tay được ở comp_days_admin', () => {
    ['TRIAL', 'PASS_10'].forEach(code => {
      const c = env5s(), { api } = c, s = c.student(), sp = c.buy(s, code), r = c.ok(c.bookDays(s, [1]))[0];
      const gone = code === 'TRIAL' ? 8 : 31;
      c.at(key(gone) + ' 06:00'); api.clearDbCache_(); api.dailyJob();
      assert.strictEqual(c.sp(sp).status, 'EXPIRED');
      const state = c.state(sp), notes = () => c.rows('NOTIFICATIONS').filter(n => n.event === 'COMP_ON_EXPIRED');
      c.at(key(gone) + ' 09:00'); c.absent(r.bookingId);
      assert.strictEqual(c.state(sp), state, code + ': không tự mở lại, không cộng ngày');
      assert.strictEqual(notes().length, 1, code);
      assert.strictEqual(notes()[0].entity_id, sp);
      assert.ok(/comp_days_admin/.test(notes()[0].message) && /comp_days_admin/.test(notes()[0].message_en));
      assert.ok(!/quá \d+ ngày/.test(notes()[0].message), 'câu nói đúng tình huống: ' + notes()[0].message);
      c.recompute(s); api.hourlyJob(); api.dailyJob(); c.recompute(s); api.hourlyJob();
      assert.strictEqual(notes().length + ' ' + c.state(sp), '1 ' + state, 'một lần cho mỗi buổi');
      // admin cộng tay: gói mở lại đúng số ngày đã nhập, lượt của buổi lỗi đã được trả
      c.cfgSet('PKG_EDITORS', ADMIN);
      const add = gone + 3 - (code === 'TRIAL' ? 1 + 7 : 1 + 30) + 1;
      assert.ok(c.editCell(sp, 'comp_days_admin', add).ok, code);
      assert.strictEqual(c.sp(sp).status + ' ' + c.endOf(sp), 'ACTIVE ' + dk(day(gone + 3)), code);
      assert.strictEqual(c.used(s, sp), 0);
      api.clearDbCache_(); api.hourlyJob();
      assert.strictEqual(c.sp(sp).status + ' ' + c.endOf(sp) + ' ' + notes().length, 'ACTIVE ' + dk(day(gone + 3)) + ' 1');
    });
  });

  // ═══ B. Hạn chốt lịch tutor ═══
  const setAv = (c, tid, date, open, slot) => c.api.setAvailabilityFor_(tid, [{ date, slot: slot || '12:00', open }], EMAIL[tid])[0];
  const code = (r) => (r.ok ? r.state : r.reason);

  t('I270', '5S B2, B3: thứ Bảy 14:59:59 còn thêm giờ tuần sau, 15:00:00 bị khoá; tuần sau nữa vẫn mở; tuần hiện tại khoá mọi ngày; Chủ nhật; giao tháng và năm; một lô lẫn lộn trả từng dòng đúng', () => {
    const c = mk('2026-10-17 14:59:59', { noAvailability: true }), { api } = c;
    assert.strictEqual(code(setAv(c, 'T001', K(19, 10), true)), 'OPEN');
    c.at('2026-10-17 15:00:00');
    assert.strictEqual(code(setAv(c, 'T001', K(20, 10), true)), 'TUTOR_WEEK_LOCKED');
    assert.strictEqual(code(setAv(c, 'T001', K(25, 10), true)), 'TUTOR_WEEK_LOCKED', 'Chủ nhật cuối tuần kế tiếp');
    assert.strictEqual(code(setAv(c, 'T001', K(26, 10), true)), 'OPEN', 'tuần sau nữa vẫn mở');
    assert.strictEqual(code(setAv(c, 'T001', K(17, 10), true, '20:00')), 'TUTOR_WEEK_LOCKED', 'tuần hiện tại');
    assert.strictEqual(code(setAv(c, 'T001', K(18, 10), true)), 'TUTOR_WEEK_LOCKED');
    c.at('2026-10-18 09:00');
    assert.strictEqual(code(setAv(c, 'T001', K(19, 10), true, '13:00')), 'TUTOR_WEEK_LOCKED', 'Chủ nhật');
    assert.strictEqual(code(setAv(c, 'T001', K(26, 10), true, '13:00')), 'OPEN');
    const mixed = api.setAvailabilityFor_('T001', [{ date: K(21, 10), slot: '12:00', open: true }, { date: K(27, 10), slot: '12:00', open: true },
      { date: K(19, 10), slot: '12:00', open: true }, { date: K(19, 10), slot: '12:00', open: false }, { date: K(1, 10), slot: '12:00', open: true }, { date: 'x', slot: '12:00', open: true }], EMAIL.T001);
    assert.deepStrictEqual(mixed.map(code), ['TUTOR_WEEK_LOCKED', 'OPEN', 'UNCHANGED', 'CANCEL_PENDING', 'DEADLINE', 'INVALID_INPUT']);
    assert.strictEqual(code(setAv(c, 'T001', K(19, 10), true)), 'OPEN', 'rút yêu cầu đang chờ: được cả sau hạn');
    assert.ok(!c.rows('AVAILABILITY').some(a => a.tutor_id === 'T001' && api.dateKey_(a.date) === K(21, 10)), 'bị khoá thì không ghi dòng');
    // đóng giờ rồi xin mở lại sau hạn: dòng CANCELLED cũng không mở lại được
    c.setSlot('T002', K(20, 10), '12:00', 'CANCELLED');
    assert.strictEqual(code(setAv(c, 'T002', K(20, 10), true)), 'TUTOR_WEEK_LOCKED');
    // giao tháng, giao năm: thứ Bảy 26/12/2026 15:00 khoá 28/12 đến 03/01/2027, mở 04/01/2027
    c.at('2026-12-26 14:59:59');
    assert.strictEqual(code(setAv(c, 'T003', '2027-01-01', true)), 'OPEN');
    c.at('2026-12-26 15:00:00');
    assert.deepStrictEqual(['2026-12-28', '2026-12-31', '2027-01-02', '2027-01-03', '2027-01-04'].map(d => code(setAv(c, 'T004', d, true))), ['TUTOR_WEEK_LOCKED', 'TUTOR_WEEK_LOCKED', 'TUTOR_WEEK_LOCKED', 'TUTOR_WEEK_LOCKED', 'OPEN']);
    assert.strictEqual(api.fmtDateTime_(api.tutorWeekDeadline_(new Date(2027, 0, 1))), '26/12/2026 15:00');
  });

  t('I271', '5S B2, B4: bớt giờ sau hạn (có hay không có học viên) thành yêu cầu chờ duyệt, trước hạn giờ trống đóng ngay; máy chủ chặn qua API, admin nhận thông báo', () => {
    const c = mk('2026-10-10 14:00', { noAvailability: true }), { api } = c;
    ['12:00', '13:00'].forEach(s => setAv(c, 'T001', K(14, 10), true, s));
    assert.strictEqual(code(setAv(c, 'T001', K(14, 10), false, '13:00')), 'CANCELLED', 'trước hạn');
    c.at('2026-10-10 15:00:00');
    assert.strictEqual(code(setAv(c, 'T001', K(14, 10), false, '12:00')), 'CANCEL_PENDING', 'sau hạn, chưa có học viên');
    const tok = login(c, 'T001');
    const r = api.apiTutorSetAvailability(tok, [{ date: K(14, 10), slot: '13:00', open: true }, { date: K(20, 10), slot: '13:00', open: true }], 'ridridrid1');
    assert.deepStrictEqual(r.data.map(code), ['TUTOR_WEEK_LOCKED', 'OPEN']);
    assert.ok(c.rows('NOTIFICATIONS').some(n => n.event === 'TUTOR_CANCEL_REQUEST'));
  });

  t('I272', '5S B1: menu 1 đổi TUTOR_DEADLINE_AT một lần, chỉ khi đang đúng SAT 22 (chuẩn hoá trắng, hoa thường); giá trị admin tự đặt, hoặc đặt lại SAT 22 sau đó, được giữ; nhắc đặt sau hạn thì menu 2 báo', () => {
    const run = (value) => {
      const { api, env } = load({ props: {} });
      env.state.activeUserEmail = env.state.effectiveUserEmail; env.createSpreadsheet('NEW_DB', 'THAIPUT_DB_STAGING'); env.state.activeSpreadsheetId = 'NEW_DB';
      api.setupFirstRun();
      const set = (k, v) => { api.clearDbCache_(); api.withLock_(() => { const tb = api.table_('CONFIG'); tb.update(tb.byId(k), { value: v }); }); api.clearConfigCache_(); };
      const get = () => { api.clearDbCache_(); return String(api.table_('CONFIG').byId('TUTOR_DEADLINE_AT').value); };
      assert.strictEqual(get(), 'SAT 15', 'file mới');
      delete env.state.props.MIG_TUTOR_SAT15;   // như hệ thống 8.1.9 chưa chạy bước này
      set('TUTOR_DEADLINE_AT', value);
      const res = api.setupFirstRun();
      return { api, env, set, get, lines: res.lines.filter(l => /TUTOR_DEADLINE_AT/.test(l)), logs: () => { api.clearDbCache_(); return api.table_('ACTIVITY_LOG').all().filter(l => l.action === 'TUTOR_DEADLINE_MOVED'); } };
    };
    ['SAT 22', '  sat   22 '].forEach(v => {
      const x = run(v);
      assert.strictEqual(x.get(), 'SAT 15', v);
      assert.strictEqual(x.lines.length, 1); assert.strictEqual(x.logs().length, 1);
      assert.strictEqual(x.env.state.props.MIG_TUTOR_SAT15, '1');
      x.set('TUTOR_DEADLINE_AT', 'SAT 22'); x.api.setupFirstRun();
      assert.strictEqual(x.get(), 'SAT 22', 'đặt lại sau bước chuyển thì giữ'); assert.strictEqual(x.logs().length, 1);
    });
    ['SAT 20', 'SAT 22:00', 'FRI 22', 'SUN 10'].forEach(v => { const x = run(v); assert.strictEqual(x.get(), v); assert.strictEqual(x.logs().length, 0); assert.strictEqual(x.env.state.props.MIG_TUTOR_SAT15, '1'); });
    const x = run('SAT 22');
    x.set('TUTOR_REMIND_AT', 'FRI 15, SAT 18');
    assert.ok(x.api.setupFirstRun().ok, 'menu 1 không hỏng');
    assert.ok(x.api.testSystem().errors.some(e => /TUTOR_REMIND_AT "SAT 18"/.test(e)), 'menu 2 báo');
    assert.ok(x.api.MIGRATION_STEPS_.some(m => m.id === 'MIG_TUTOR_SAT15'));
    assert.ok(x.api.DEFAULT_CONTENT_['ad.act.TUTOR_DEADLINE_MOVED']);
  });

  // ═══ B5. Lương khi huỷ giờ ═══
  const pay = (c, tid) => {
    c.api.clearDbCache_();
    const rep = c.api.computeMonthReport_(2026, 10).tutors[tid], me = c.api.tutorMonthStats_(tid).months[0];
    assert.strictEqual(me.payable, rep.payable, 'báo cáo và trang tutor cùng số (' + tid + ')');
    return rep.payable;
  };
  /** Sau hạn chốt: S003 đặt 16/10 20:00 với T001, T001 xin huỷ. others: tutor khác đang mở giờ đó. */
  const asked = (others) => {
    const c = mk('2026-10-12 10:00');
    c.onlyOpen(K(16, 10), '20:00', ['T001']);
    const id = c.book('S003', [[K(16, 10), '20:00']])[0].bookingId;
    (others || []).forEach(x => c.setSlot(x, K(16, 10), '20:00', 'OPEN'));
    assert.strictEqual(code(c.api.setAvailabilityFor_('T001', [{ date: K(16, 10), slot: '20:00', open: false }], EMAIL.T001)[0]), 'CANCEL_PENDING');
    c.id = id;
    c.av = () => c.rows('AVAILABILITY').find(a => a.tutor_id === 'T001' && c.api.dateKey_(a.date) === K(16, 10) && a.slot === '20:00');
    c.decide = (d) => { c.api.clearDbCache_(); return c.api.decideTutorCancel_(c.av().avail_id, d, ADMIN); };
    c.confirm = (tid) => { c.api.clearDbCache_(); return c.api.submitSessionResultFor_(tid, c.id, 'COMPLETED', EMAIL[tid], {}); };
    return c;
  };

  t('I273', '5S B5 (i, ii): duyệt huỷ giờ trống không đổi lương; giờ có học viên, duyệt cả 3 kiểu thì tutor xin huỷ không được tính buổi, tutor dạy thay được tính sau khi Hoàn thành', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.setSlot('T001', K(16, 10), '12:00', 'OPEN');
    api.setAvailabilityFor_('T001', [{ date: K(16, 10), slot: '12:00', open: false }], EMAIL.T001);
    const before = pay(c, 'T001');
    const row = c.rows('AVAILABILITY').find(a => a.status === 'CANCEL_PENDING');
    api.clearDbCache_(); assert.strictEqual(api.decideTutorCancel_(row.avail_id, 'Duyệt, tự chọn tutor thay', ADMIN).outcome, 'SLOT_CANCELLED');
    assert.strictEqual(pay(c, 'T001'), before);
    [['Duyệt, tự chọn tutor thay', ['T002'], 'T002'], ['Duyệt, chỉ định tutor thay', ['T002', 'T003'], 'T003'], ['Duyệt, huỷ buổi', ['T002'], null]].forEach(([decision, others, sub]) => {
      const x = asked(others);
      if (decision.indexOf('chỉ định') !== -1) x.api.withLock_(() => { const tb = x.api.table_('AVAILABILITY'); tb.update(tb.byId(x.av().avail_id), { admin_note: 'T003' }); });
      assert.ok(x.decide(decision).ok, decision);
      x.at('2026-10-16 20:05');
      assert.strictEqual(x.confirm('T001').ok, false, 'tutor xin huỷ không ghi được kết quả (' + decision + ')');
      if (sub) assert.ok(x.confirm(sub).ok);
      assert.strictEqual(pay(x, 'T001'), 0, decision);
      if (sub) assert.strictEqual(pay(x, sub), 1, 'tutor dạy thay được tính');
      else assert.strictEqual(x.row('BOOKINGS', x.id).status, 'CANCELLED_TUTOR');
    });
  });

  t('I274', '5S B5 (iii, iv, v): từ chối và dạy xong thì được tính; từ chối mà không dạy (Vắng tutor) thì không; admin không quyết thì job tự từ chối, như (iii)', () => {
    const a = asked(); a.decide('Từ chối'); a.at('2026-10-16 20:05'); assert.ok(a.confirm('T001').ok); assert.strictEqual(pay(a, 'T001'), 1);
    const b = asked(); b.decide('Từ chối'); b.at('2026-10-16 20:05'); b.api.clearDbCache_(); assert.ok(b.api.adminMarkTutorAbsent_(b.id, ADMIN).ok); assert.strictEqual(pay(b, 'T001'), 0);
    const d = asked(); d.at('2026-10-16 17:00'); d.api.hourlyJob(); d.api.clearDbCache_();
    assert.strictEqual(d.av().status, 'OPEN', 'tự từ chối'); d.at('2026-10-16 20:05'); assert.ok(d.confirm('T001').ok); assert.strictEqual(pay(d, 'T001'), 1);
  });

  t('I275', '5S B5 đường lách: yêu cầu huỷ còn treo thì tutor chưa tự ghi Hoàn thành được; buổi đã có kết quả được trả lương thì không duyệt huỷ được (chỉ từ chối, hoặc Vắng tutor rồi duyệt); đổi tutor không mang theo payroll_override', () => {
    const c = asked();
    c.at('2026-10-16 20:05');
    assert.deepStrictEqual(c.confirm('T001'), { ok: false, reason: 'CANCEL_UNDECIDED' });
    const tok = login(c, 'T001');
    const api1 = c.api.apiTutorSubmitResults(tok, [{ bookingId: c.id, result: 'TUTOR_FAULT', confirm: true }], 'ridridrid2').data.items[0];
    assert.strictEqual(api1.ok + ' ' + api1.reason, 'false CANCEL_UNDECIDED');
    assert.ok(api1.msg.vi && api1.msg.en);
    ['COMPLETED', 'STUDENT_ABSENT', 'TECH_ISSUE'].forEach(res => {
      const x = asked(['T002']); x.at('2026-10-16 20:05'); x.api.clearDbCache_(); assert.ok((res === 'TECH_ISSUE' ? oldAdminTech(x.api, x.id, ADMIN) : x.api.adminSetResult_(x.id, ADMIN, res)).ok);
      ['Duyệt, tự chọn tutor thay', 'Duyệt, huỷ buổi', 'Duyệt'].forEach(d => assert.strictEqual(x.decide(d).ok, false, res + ' ' + d));
      assert.strictEqual(x.av().status + '|' + x.av().admin_decision, 'CANCEL_PENDING|Chờ duyệt');
      assert.ok(/đã có kết quả/.test(x.av().outcome), x.av().outcome);
      x.api.clearDbCache_(); assert.ok(x.api.adminMarkTutorAbsent_(x.id, ADMIN, { confirm: true }).ok);
      assert.ok(x.decide('Duyệt, huỷ buổi').ok);
      assert.strictEqual(pay(x, 'T001'), 0, res);
    });
    const y = asked(['T002']);
    y.api.withLock_(() => { const tb = y.api.table_('BOOKINGS'); tb.update(tb.byId(y.id), { payroll_override: true }); });
    y.decide('Duyệt, tự chọn tutor thay'); y.at('2026-10-16 20:05');
    assert.strictEqual(pay(y, 'T001'), 0, 'payroll_override còn TRUE cũng không trả cho tutor cũ');
  });

  // ═══ C. Admin mở và đóng giờ ═══
  const admSet = (c, tok, tid, changes, rid) => { c.api.clearDbCache_(); return c.api.apiAdminSetTutorSlots(tok, tid, changes, rid); };
  const ch = (date, open, slot) => ({ date, slot: slot || '12:00', open });

  t('I280', '5S C1: chỉ ADMIN gọi được; tutor, học viên, người chưa đăng nhập bị từ chối và không ghi gì; API khai báo đúng danh sách của trang', () => {
    const c = mk(), { api } = c;
    const n0 = c.rows('AVAILABILITY').length;
    ['T001', 'S003'].forEach(uid => {
      const tok = login(c, uid);
      assert.strictEqual(api.apiAdminTutorSlots(tok, 'T001', '', 28).reason, 'FORBIDDEN', uid);
      assert.strictEqual(admSet(c, tok, 'T001', [ch(K(20, 10), true)]).reason, 'FORBIDDEN', uid);
    });
    assert.strictEqual(admSet(c, 'khong-co', 'T001', [ch(K(20, 10), true)]).ok, false);
    assert.strictEqual(c.rows('AVAILABILITY').length, n0);
    const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'App.html'), 'utf8');
    assert.ok(/READ_APIS = \{[\s\S]*?apiAdminTutorSlots: 1[\s\S]*?\};/.test(app) && /RID_APIS = \{[\s\S]*?apiAdminSetTutorSlots: 1[\s\S]*?\};/.test(app));
    const adm = login(c, 'A01');
    assert.strictEqual(api.apiAdminTutorSlots(adm, 'S003', '', 28).reason, 'NOT_FOUND');
    assert.strictEqual(admSet(c, adm, 'S003', [ch(K(20, 10), true)]).reason, 'NOT_FOUND');
    const view = api.apiAdminTutorSlots(adm, 'T001', K(12, 10), 35).data;
    assert.deepStrictEqual([view.from, view.days, view.slots.length, view.last, view.active], [K(12, 10), 35, 32, K(9, 11), true]);
    assert.ok(view.items.some(i => i.date === K(12, 10) && i.slot === '19:00' && i.status === 'OPEN' && i.booked === false));
  });

  t('I281', '5S C2: admin mở giờ chưa bắt đầu kể cả sau hạn chốt và giờ BLOCKED không còn buổi; quá khứ, quá xa bị từ chối; tutor DISABLED bị từ chối; mở xong học viên đặt được ngay (cả bộ đệm slot)', () => {
    const c = mk('2026-10-18 09:00', { noAvailability: true }), { api } = c, adm = login(c, 'A01'), stu = login(c, 'S003');
    const has = () => api.apiStudentSlots(stu, K(19, 10), 7).data.some(d => d.date === K(20, 10) && d.slots.indexOf('12:00') !== -1);
    assert.strictEqual(has(), false, 'bộ đệm slot đã nạp');
    c.setSlot('T002', K(21, 10), '12:00', 'BLOCKED');
    const r = admSet(c, adm, 'T001', [ch(K(20, 10), true), ch(K(18, 10), true, '08:30'), ch(K(18, 10), true, '09:00'), ch(K(17, 10), true), ch('2026-11-15', true), ch('2026-11-16', true), ch(K(20, 10), true, '07:00')]);
    assert.ok(r.ok);
    assert.deepStrictEqual(r.data.map(code), ['OPEN', 'DEADLINE', 'DEADLINE', 'DEADLINE', 'OPEN', 'TOO_FAR', 'INVALID_INPUT']);
    assert.ok(r.data[1].msg.vi && r.data[1].msg.en);
    assert.strictEqual(has(), true, 'học viên thấy ngay');
    assert.ok(c.book('S003', [[K(20, 10), '12:00']])[0].ok);
    assert.strictEqual(code(admSet(c, adm, 'T002', [ch(K(21, 10), true)]).data[0]), 'OPEN', 'giờ BLOCKED không còn buổi giữ');
    assert.strictEqual(c.rows('AVAILABILITY').find(a => a.tutor_id === 'T002').admin_decision, '');
    // BLOCKED mà vẫn còn buổi giữ (dữ liệu sửa tay): từ chối
    api.clearDbCache_(); api.withLock_(() => { const tb = api.table_('AVAILABILITY'); tb.update(tb.find(a => a.tutor_id === 'T001' && api.dateKey_(a.date) === K(20, 10)), { status: 'BLOCKED' }); });
    assert.strictEqual(code(admSet(c, adm, 'T001', [ch(K(20, 10), true)]).data[0]), 'SLOT_HAS_STUDENT');
    api.clearDbCache_(); api.withLock_(() => { const tb = api.table_('USERS'); tb.update(tb.byId('T003'), { status: 'DISABLED' }); });
    const off = admSet(c, adm, 'T003', [ch(K(20, 10), true)]);
    assert.strictEqual(off.reason, 'TUTOR_INACTIVE'); assert.ok(off.msg.vi);
    assert.strictEqual(api.apiAdminTutorSlots(adm, 'T003', '', 28).data.active, false);
    assert.ok(!c.rows('AVAILABILITY').some(a => a.tutor_id === 'T003'));
  });

  t('I282', '5S C3: đóng giờ trống thành CANCELLED ngay (cả sau hạn); giờ có học viên bị từ chối với lý do riêng; giờ đang chờ duyệt huỷ thì không mở, không đóng, trả link dòng AVAILABILITY', () => {
    const c = asked(), { api } = c, adm = login(c, 'A01');
    c.setSlot('T002', K(16, 10), '20:00', 'OPEN'); c.setSlot('T002', K(17, 10), '20:00', 'OPEN');
    c.onlyOpen(K(15, 10), '19:00', ['T002']); const bid = c.book('S008', [[K(15, 10), '19:00']])[0].bookingId;
    c.at('2026-10-12 11:00');
    const r = admSet(c, adm, 'T002', [ch(K(17, 10), false, '20:00'), ch(K(15, 10), false, '19:00'), ch(K(17, 10), false, '21:30')]);
    assert.deepStrictEqual(r.data.map(code), ['CANCELLED', 'SLOT_HAS_STUDENT', 'UNCHANGED']);
    assert.ok(/Đổi tutor hoặc Huỷ buổi/.test(r.data[1].message));
    assert.strictEqual(c.row('BOOKINGS', bid).status, 'CONFIRMED');
    api.clearDbCache_();
    const p = admSet(c, adm, 'T001', [ch(K(16, 10), true, '20:00'), ch(K(16, 10), false, '20:00')]);
    assert.deepStrictEqual(p.data.map(code), ['SLOT_CANCEL_PENDING', 'SLOT_CANCEL_PENDING']);
    assert.ok(/#gid=\w+&range=A\d+/.test(p.data[0].link), p.data[0].link);
    assert.strictEqual(c.av().status, 'CANCEL_PENDING');
    const view = api.apiAdminTutorSlots(adm, 'T001', '', 28).data.items.find(i => i.date === K(16, 10) && i.slot === '20:00');
    assert.ok(view.booked && view.status === 'CANCEL_PENDING' && view.link === p.data[0].link);
  });

  t('I283', '5S C4: nhật ký ghi email admin với hành động riêng; tutor nhận MỘT email song ngữ mỗi lần lưu, liệt kê giờ mở và đóng, gửi sau khoá; không đổi gì thì không gửi; gửi lại cùng mã không làm lần hai; bảo trì không chặn admin', () => {
    const c = mk('2026-10-18 09:00', { noAvailability: true }), { api, env } = c, adm = login(c, 'A01');
    c.setSlot('T001', K(22, 10), '18:00', 'OPEN');
    env.state.mails = [];
    const changes = [ch(K(20, 10), true), ch(K(20, 10), true, '12:30'), ch(K(22, 10), false, '18:00')];
    const r = admSet(c, adm, 'T001', changes, 'ridadmin001');
    assert.ok(r.ok && r.data.every(x => x.ok));
    const mine = c.mailsTo(EMAIL.T001);
    assert.strictEqual(mine.length, 1); assert.strictEqual(env.state.mails.length, 1);
    const m = mine[0];
    assert.strictEqual(m.inLock, false, 'gửi sau khoá');
    assert.ok(!/ \| /.test(m.subject), m.subject);
    ['12:00, 12:30', '18:00', 'Tue 20/10', 'Thu 22/10', 'Opened (2)', 'Closed (1)'].forEach(x => assert.ok(m.htmlBody.indexOf(x) !== -1, 'email có ' + x + ': ' + m.htmlBody));
    const logs = c.rows('ACTIVITY_LOG').filter(l => /^AVAIL_ADMIN_/.test(l.action));
    assert.deepStrictEqual(logs.map(l => l.action + ' ' + l.actor), ['AVAIL_ADMIN_OPEN ' + ADMIN, 'AVAIL_ADMIN_OPEN ' + ADMIN, 'AVAIL_ADMIN_CLOSE ' + ADMIN]);
    assert.ok(!c.rows('ACTIVITY_LOG').some(l => l.action === 'AVAIL_OPEN' || l.action === 'AVAIL_CLOSE'));
    assert.strictEqual(admSet(c, adm, 'T001', changes, 'ridadmin001').replay, true);
    assert.strictEqual(env.state.mails.length, 1, 'gửi lại cùng mã');
    assert.deepStrictEqual(admSet(c, adm, 'T001', changes, 'ridadmin002').data.map(x => x.state), ['UNCHANGED', 'UNCHANGED', 'UNCHANGED']);
    assert.strictEqual(env.state.mails.length, 1, 'không thay đổi thật thì không gửi');
    c.api.clearDbCache_(); api.withLock_(() => { api.table_('CONFIG').insert({ key: 'MAINTENANCE_MODE', value: 'CLOSED' }); }); api.clearConfigCache_();
    assert.ok(admSet(c, adm, 'T001', [ch(K(23, 10), true)], 'ridadmin003').ok);
    assert.ok(env.state.mails.length === 2);
  });
};
