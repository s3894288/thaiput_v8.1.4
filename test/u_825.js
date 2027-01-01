/**
 * u_825.js · BL188: gói 10, 20 buổi đi qua chuyển hệ thống, lưu trữ và thử tải (I490 đến I492).
 * Được integration.js gọi: require('./u_825')(t).
 */
'use strict';
const assert = require('assert');
const { load } = require('./load');
const { mk, K } = require('./scenarios');
const { D } = require('./fixtures');

const ADMIN = 'admin@thaiput.vn', AT = '10:00';
const PKGS = [
  { code: 'PASS_10', name: 'Gói 10 buổi', name_en: '10 lessons', type: 'DAYS', days: 45, sessions: 10, price_vnd: 1250000, active: true },
  { code: 'PASS_20', name: 'Gói 20 buổi', name_en: '20 lessons', type: 'DAYS', days: 30, sessions: 20, price_vnd: 2200000, active: true }
];
/** Ngày thứ n kể từ 12/10/2026. */
const day = (n) => new Date(2026, 9, 12 + n);

/** Kịch bản chung có thêm hai gói (số ngày, giá khác mặc định), giờ 10:00 của mọi tutor và một học viên chưa có gói. */
function envPass() {
  const c = mk('2026-10-12 10:00'), rows = [];
  c.putRows('PACKAGES', PKGS);
  for (let i = 1; i <= 60; i++) ['T001', 'T002', 'T003', 'T004'].forEach((t, j) => rows.push({ avail_id: 'AV' + (100000 + i * 10 + j), tutor_id: t, date: day(i), slot: AT, status: 'OPEN', created_at: D(10, 10) }));
  c.putRows('AVAILABILITY', rows);
  c.putRows('USERS', [{ user_id: 'S0101', role: 'STUDENT', email: 's0101@student.test', name: 'Lan', status: 'ACTIVE', created_at: D(1, 9) }]);
  c.api.clearDbCache_();
  c.buy = (code) => {
    c.api.clearDbCache_();
    const r = c.api.submitRegistration_(c.form({ email: 's0101@student.test', name: 'Lan', package_code: code }));
    assert.ok(r.ok, code + ': ' + r.reasons);
    return c.api.approveRegistration_(r.regId, ADMIN).spId;
  };
  return c;
}
const bookOn = (api, sid, ns) => { api.clearDbCache_(); return api.bookSessionsFor_(sid, ns.map(n => ({ date: api.dateKey_(day(n)), slot: AT })), ADMIN); };
/** Các ô của một gói học viên, ngày đổi ra khoá để so giữa hai hệ thống. */
function spCells(api, id) {
  api.clearDbCache_();
  const sp = api.table_('STUDENT_PACKAGES').byId(id), out = {};
  api.SCHEMA.STUDENT_PACKAGES.cols.forEach(k => { out[k] = Object.prototype.toString.call(sp[k]) === '[object Date]' ? api.fmtDateTime_(sp[k]) : sp[k]; });
  return out;
}
const usedOf = (api, sid, id) => { api.clearDbCache_(); const sp = api.table_('STUDENT_PACKAGES').byId(id); return api.pkgSummary_(sp, api.pkgDefs_()[sp.package_code], api.studentBookings_(sid)).sessionsUsed; };

module.exports = function (t) {
  t('I490', 'BL188 chuyển hệ thống với gói 10, 20 buổi: định nghĩa gói, từng ô gói học viên (ngày bù, gói chờ nối đuôi) giữ nguyên; tính lại ở hệ thống mới không đổi; đếm lượt tiếp từ số cũ, buổi thứ 11 sang gói 20 buổi', () => {
    const old = envPass(), oa = old.api, p10 = old.buy('PASS_10'), p20 = old.buy('PASS_20');
    const res = bookOn(oa, 'S0101', [2, 3, 4]);
    assert.ok(res.every(r => r.ok), JSON.stringify(res));
    old.at('2026-10-15 12:00');
    oa.clearDbCache_(); assert.ok(oa.submitSessionResultFor_(old.row('BOOKINGS', res[0].bookingId).tutor_id, res[0].bookingId, 'COMPLETED', 'tutor', { confirm: true }).ok);
    oa.clearDbCache_(); assert.ok(oa.adminMarkTutorAbsent_(res[1].bookingId, ADMIN, { confirm: true }).ok);
    const was = [spCells(oa, p10), spCells(oa, p20)];
    assert.strictEqual(was[0].comp_days, 3, 'có ngày bù để kiểm: ' + JSON.stringify(was[0]));
    assert.deepStrictEqual([was[1].status, was[1].start_source], ['QUEUED', 'FIXED'], 'gói 20 buổi nối đuôi sau hạn gói 10 buổi (luật 60)');
    assert.strictEqual(usedOf(oa, 'S0101', p10), 2);
    oa.withLock_(() => oa.writeMetaInLock_());
    assert.ok(oa.prepareMoveOld_({ newUrl: 'https://vao.thaiput.vn' }, ADMIN).ok);

    const { api: na, env } = load({ props: {} });
    env.state.activeUserEmail = env.state.effectiveUserEmail;
    env.createSpreadsheet('NEW_DB', 'THAIPUT_DB_STAGING'); env.state.activeSpreadsheetId = 'NEW_DB';
    na.setupFirstRun(); na.setSimNow_('2026-10-15 12:00');
    env.state.spreadsheets.OLD_DB = structuredClone(old.env.state.spreadsheets.DB_STAGING_TEST); env.state.spreadsheets.OLD_DB.id = 'OLD_DB';
    const r = na.moveImport_('OLD_DB', {}, ADMIN);
    assert.ok(r.ok && !r.more && !r.mismatches.length, JSON.stringify(r).slice(0, 500));
    na.clearDbCache_(); na.clearConfigCache_();
    PKGS.forEach(p => { const q = na.table_('PACKAGES').byId(p.code); assert.deepStrictEqual([q.type, Number(q.days), Number(q.sessions), Number(q.price_vnd)], [p.type, p.days, p.sessions, p.price_vnd], p.code + ' theo hệ thống cũ'); });
    assert.deepStrictEqual([spCells(na, p10), spCells(na, p20)], was, 'từng ô gói học viên giữ nguyên');
    na.withLock_(() => { na.recomputeStudentPackages_('S0101', 'SYSTEM'); });
    assert.deepStrictEqual([spCells(na, p10), spCells(na, p20)], was, 'tính lại ở hệ thống mới không đổi gì');
    // Còn 8 lượt của gói 10 buổi, buổi kế tiếp sang gói 20 buổi.
    const more = bookOn(na, 'S0101', [5, 6, 7, 8, 9, 10, 11, 12, 13]);
    assert.ok(more.every(x => x.ok), JSON.stringify(more));
    na.clearDbCache_();
    assert.deepStrictEqual(more.map(x => na.table_('BOOKINGS').byId(x.bookingId).sp_id), Array(8).fill(p10).concat([p20]));
    assert.strictEqual(usedOf(na, 'S0101', p10), 10);
  });

  t('I491', 'BL188 lưu trữ với gói 10, 20 buổi: buổi của gói đã hết hạn sang file lưu trữ đủ, gói học viên không đổi ô nào sau lưu trữ, tự lành và tính lại; gói mua sau đếm từ 0 và nhận đủ 10 buổi', () => {
    const c = envPass(), { api } = c, p10 = c.buy('PASS_10'), p20 = c.buy('PASS_20');
    const ns = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], res = bookOn(api, 'S0101', ns);
    assert.ok(res.every(r => r.ok), JSON.stringify(res));
    ns.forEach((n, i) => {
      c.at(api.dateKey_(day(n)) + ' 12:00'); api.clearDbCache_();
      const b = c.row('BOOKINGS', res[i].bookingId), r = api.submitSessionResultFor_(b.tutor_id, b.booking_id, 'COMPLETED', 'tutor', { confirm: true });
      assert.ok(r.ok, JSON.stringify(r));
    });
    assert.deepStrictEqual([usedOf(api, 'S0101', p10), usedOf(api, 'S0101', p20)], [10, 2]);
    const daily = (d) => { c.at(d); api.clearDbCache_(); api.dailyJob(); };
    daily('2026-11-28 06:30'); daily('2027-09-01 06:30');
    const was = [spCells(api, p10), spCells(api, p20)];
    assert.deepStrictEqual(was.map(x => x.status), ['EXPIRED', 'EXPIRED']);
    const a = api.runArchive_().find(x => x.tab === 'BOOKINGS');
    assert.strictEqual(a.archived, 12, JSON.stringify(a));
    api.clearDbCache_();
    assert.strictEqual(api.studentBookings_('S0101').length, 0, 'buổi đã rời DB');
    api.withLock_(() => { api.pkgHealAllInLock_(api.getNow_()); api.recomputeStudentPackages_('S0101', 'SYSTEM'); });
    daily('2027-09-02 06:30');
    assert.deepStrictEqual([spCells(api, p10), spCells(api, p20)], was, 'gói cũ không mở lại, không mất ngày khi buổi đã sang file lưu trữ');
    // Mua lại sau lưu trữ: gói mới không dính số buổi cũ.
    const next = c.buy('PASS_10'), t0 = Math.round((api.toMidnight_(api.getNow_()) - day(0)) / 86400000);
    const days = Array.from({ length: 11 }, (_, i) => t0 + 2 + i);
    c.putRows('AVAILABILITY', days.map((n, i) => ({ avail_id: 'AV' + (200000 + i), tutor_id: 'T001', date: day(n), slot: AT, status: 'OPEN', created_at: api.getNow_() })));
    const again = bookOn(api, 'S0101', days);
    assert.deepStrictEqual(again.map(x => x.ok ? 'OK' : x.reason), Array(10).fill('OK').concat(['NO_SESSIONS']));
    api.clearDbCache_();
    assert.ok(again.slice(0, 10).every(x => api.table_('BOOKINGS').byId(x.bookingId).sp_id === next));
  });

  t('I492', 'BL188 thử tải khi tab PACKAGES chỉ còn gói 10 buổi: tài khoản giả nhận đúng gói 10 buổi, đặt qua cổng tới buổi 10, buổi 11 bị NO_SESSIONS; kiểm dữ liệu sau thử tải sạch', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    api.withLock_(() => api.purgeRows_('PACKAGES', () => false));
    c.putRows('PACKAGES', [PKGS[0]]); api.clearDbCache_();
    assert.deepStrictEqual(Object.keys(api.pkgDefs_()), ['PASS_10']);
    assert.strictEqual(api.loadTestSeed_(2, 2, 14).students, 2);
    api.clearDbCache_();
    const u = api.table_('USERS').find(x => x.email === 'lt0001@loadtest.invalid'), sp = api.table_('STUDENT_PACKAGES').find(x => x.student_id === u.user_id);
    assert.deepStrictEqual([sp.package_code, Number(sp.sessions_total), sp.status], ['PASS_10', 10, 'ACTIVE']);
    const secret = api.loadTestEnable_(1).secret;
    const book = (n) => JSON.parse(api.doPost({ postData: { contents: JSON.stringify({ secret, fn: 'book', as: u.email, args: [[{ date: api.dateKey_(day(n)), slot: AT }], 'rid_bl188_' + (1000 + n)] }) } }).getContent());
    const got = []; for (let n = 2; n <= 12; n++) { const r = book(n); got.push(r.ok && r.data[0].ok ? 'OK' : (r.data && r.data[0] ? r.data[0].reason : r.reason)); }
    assert.deepStrictEqual(got, Array(10).fill('OK').concat(['NO_SESSIONS']));
    const chk = api.loadTestCheck_();
    assert.deepStrictEqual([chk.bookings, chk.duplicateRequest, chk.doubleBookedSlot, chk.overPerDay], [10, 0, 0, 0], JSON.stringify(chk));
  });
};
