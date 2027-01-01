/**
 * unit_more.js · BL85: các ca biên mà bản viết lại unit.js (10/11/2026) có và bản gốc thiếu (V01 đến V09).
 * Được unit.js gọi: require('./unit_more')(t). Kết quả mong đợi theo docs/01, docs/03, không lấy từ code (luật 15).
 */
'use strict';
const assert = require('assert');
const { scenarioEnv, D } = require('./fixtures');

const DEF = {
  TRIAL: { code: 'TRIAL', type: 'DAYS', days: 7, sessions: 2 },
  PASS_2W: { code: 'PASS_2W', type: 'DAYS', days: 14, sessions: '' },
  PASS_1M: { code: 'PASS_1M', type: 'DAYS', days: 30, sessions: '' },
  PACK_12: { code: 'PACK_12', type: 'SESSIONS', days: '', sessions: 12 }
};
const key = (api, d) => (d ? api.dateKey_(d) : '');
const bk = (id, sp, date, status, slot) => ({ booking_id: id, sp_id: sp, date, slot: slot || '19:00', status });
const at = (d, m, h) => new Date(2026, m - 1, d, h || 0);

module.exports = function (t) {
  t('V01', 'Số điện thoại tự do (luật 16): số bàn, số thiếu, chữ lưu nguyên văn; có mã nước lưu +chữ số; trống lưu trống; cắt 40 ký tự; bỏ ký tự điều khiển; không link Zalo cho số nước ngoài và chữ', () => {
    const { api } = scenarioEnv();
    [['0912345678', '+84912345678'], ['0212 345 678', '0212 345 678'], ['0912 345', '0912 345'], ['+66 81 234 5678', '+66812345678'], ['Line: lan_0987654321', 'Line: lan_0987654321'], ['   ', '']]
      .forEach(([raw, want]) => assert.deepStrictEqual(api.normalizePhone_(raw), { ok: true, phone: want }, raw));
    assert.strictEqual(api.normalizePhone_('x'.repeat(60)).phone.length, 40);
    assert.strictEqual(api.normalizePhone_('a\u0000\u0007b').phone, 'a b');
    ['+66812345678', 'Line: lan_0987654321'].forEach(p => assert.deepStrictEqual([api.zaloLink_(p), api.phoneDisplay_(p)], ['', p]));
  });
  t('V02', 'Ngày và giờ đọc từ ô: ô slot đã bị Sheets đổi thành giờ vẫn ra 19:00; chữ ngày có giờ ra đúng ngày; ngày không tồn tại trả null', () => {
    const { api } = scenarioEnv();
    assert.strictEqual(api.asSlot_(new Date(1899, 11, 30, 19, 0, 0)), '19:00');
    assert.strictEqual(key(api, api.asDate_('2026-10-20T10:00:00')), '2026-10-20');
    assert.strictEqual(api.parseDateKey_('2026-02-31'), null);
  });
  t('V03', 'Ép kiểu CONFIG: chữ số thành số; chữ sai hoặc ô trống về mặc định; "có", FALSE thành đúng sai; ô giờ bị Sheets đổi vẫn ra HH:mm', () => {
    const { api } = scenarioEnv();
    [['20', 15, 20], ['abc', 15, 15], ['', 15, 15], ['có', false, true], ['FALSE', true, false], [new Date(1899, 11, 30, 8, 0), '08:00', '08:00']]
      .forEach(([v, def, want]) => assert.strictEqual(api.coerceCfg_(v, def), want, String(v)));
  });
  t('V04', 'Biên ngày của gói: Trial 20/10 còn đặt được; gói cố định không nhận ngày trước ngày bắt đầu; gói 2 tuần có buổi 30/10 nhận 17/10 (đủ 14 ngày), không nhận 16/10', () => {
    const { api } = scenarioEnv(), check = (sp, bks, d) => api.pkgCheckDate_(sp, DEF[sp.package_code], bks, d);
    const trial = { sp_id: 'A', package_code: 'TRIAL', status: 'ACTIVE', sessions_total: 2 };
    assert.ok(check(trial, [bk('B1', 'A', D(14, 10), 'CONFIRMED')], D(20, 10)).ok);
    const fixed = { sp_id: 'B', package_code: 'PASS_1M', status: 'ACTIVE', start_date: D(5, 10), end_date: D(3, 11), start_source: 'FIXED' };
    assert.strictEqual(check(fixed, [], D(4, 10)).reason, 'OUT_OF_RANGE');
    const two = { sp_id: 'C', package_code: 'PASS_2W', status: 'ACTIVE', start_date: D(30, 10), end_date: D(12, 11), start_source: 'BOOKING' }, b = [bk('B2', 'C', D(30, 10), 'CONFIRMED')];
    assert.ok(check(two, b, D(17, 10)).ok);
    assert.strictEqual(check(two, b, D(16, 10)).reason, 'OUT_OF_RANGE');
  });
  t('V05', 'Nhiều gói: gói hết hạn và gói còn hạn thì báo OUT_OF_RANGE (không phải EXPIRED), trong hạn thì dùng gói còn hạn; không có gói đang chạy thì gói mua mới INACTIVE', () => {
    const { api } = scenarioEnv();
    const exp = { sp_id: 'X', package_code: 'PASS_2W', status: 'EXPIRED', start_date: D(20, 9), end_date: D(3, 10), start_source: 'FIXED' };
    const run = { sp_id: 'Y', package_code: 'PASS_1M', status: 'ACTIVE', start_date: D(5, 10), end_date: D(3, 11), start_source: 'FIXED' };
    assert.strictEqual(api.resolvePackageForDate_([exp, run], DEF, [], D(10, 11)).reason, 'OUT_OF_RANGE');
    assert.strictEqual(api.resolvePackageForDate_([exp, run], DEF, [], D(14, 10)).sp.sp_id, 'Y');
    assert.strictEqual(api.pkgPlanNewPurchase_([], DEF, DEF.PASS_1M, D(15, 10)).status, 'INACTIVE');
  });
  t('V06', 'Tạm khoá: gói theo buổi không cộng ngày khi mở khoá; đang tạm khoá thì gói quá hạn chưa chuyển EXPIRED; gói tính ngày theo buổi đầu được cộng ngày đã tạm khoá (Trial 14/10, khoá 3 ngày: 23/10 còn đặt được, 24/10 không)', () => {
    const { api } = scenarioEnv();
    assert.strictEqual(api.pkgUnsuspendPatch_({ sp_id: 'P', package_code: 'PACK_12', status: 'ACTIVE' }, DEF.PACK_12, D(12, 10), D(15, 10)), null);
    const a = { sp_id: 'A', package_code: 'PASS_2W', status: 'ACTIVE', start_date: D(12, 10), end_date: D(25, 10), start_source: 'FIXED' };
    assert.strictEqual(api.pkgDailyTransition_(a, DEF.PASS_2W, [], D(26, 10), 30).status, 'EXPIRED');
    assert.strictEqual(api.pkgDailyTransition_(a, DEF.PASS_2W, [], D(26, 10), 30, { suspended: true }), null);
    const tr = { sp_id: 'T', package_code: 'TRIAL', status: 'ACTIVE', sessions_total: 2, suspended_days: 3 }, b = [bk('B1', 'T', D(14, 10), 'CONFIRMED')];
    assert.ok(api.pkgCheckDate_(tr, DEF.TRIAL, b, D(23, 10)).ok);
    assert.strictEqual(api.pkgCheckDate_(tr, DEF.TRIAL, b, D(24, 10)).reason, 'OUT_OF_RANGE');
  });
  t('V07', 'Chọn tutor: không ai thì null; hai tutor bằng tải chia đều qua 4 lượt; tutor bị khoá không là ứng viên; tải chỉ đếm buổi trừ lượt từ thứ Hai tới Chủ nhật của tuần đó', () => {
    const { api } = scenarioEnv();
    assert.strictEqual(api.pickTutor_([]), null);
    const last = { T001: -1, T002: -1 }, got = [];
    for (let i = 0; i < 4; i++) { const id = api.pickTutor_(Object.keys(last).map(k => ({ tutor_id: k, load: 0, last: last[k] }))); got.push(id); last[id] = i; }
    assert.deepStrictEqual(got, ['T001', 'T002', 'T001', 'T002']);
    const tutors = [['T002', 'ACTIVE'], ['T005', 'DISABLED']].map(([user_id, status]) => ({ user_id, role: 'TUTOR', status }));
    const avail = tutors.map(u => ({ tutor_id: u.user_id, date: D(14, 10), slot: '19:00', status: 'OPEN' }));
    const bks = [[11, 'COMPLETED'], [12, 'COMPLETED'], [18, 'CONFIRMED'], [19, 'CONFIRMED'], [13, 'CANCELLED_STUDENT']].map(([d, status]) => ({ tutor_id: 'T002', date: D(d, 10), slot: '20:00', status, created_at: D(9, 10) }));
    assert.deepStrictEqual(api.buildTutorCandidates_(D(14, 10), '19:00', tutors, avail, bks, []).map(c => [c.tutor_id, c.load]), [['T002', 2]]);
  });
  t('V08', 'Bù ngày: buổi Không hoàn thành kiểu cũ không làm mốc bắt đầu nhưng giữ ngày tạm tính; buổi lỗi trước ngày bắt đầu không bù', () => {
    const { api } = scenarioEnv(), ctx = api.compCtx_(at(15, 10, 10));
    const r = api.pkgPlan_({ sp_id: 'C', package_code: 'PASS_2W', status: 'ACTIVE', start_date: D(14, 10), end_date: D(27, 10), start_source: 'BOOKING' }, DEF.PASS_2W,
      [bk('B1', 'C', D(14, 10), 'NOT_COMPLETED'), bk('B2', 'C', D(16, 10), 'CONFIRMED')], ctx);
    assert.deepStrictEqual([!!r.locked, key(api, r.start)], [false, '2026-10-14']);
    const sp = { sp_id: 'B', package_code: 'PASS_1M', status: 'ACTIVE', start_date: D(5, 10), end_date: D(3, 11), start_source: 'FIXED', start_date_locked: D(5, 10) };
    assert.deepStrictEqual(api.pkgPlan_(sp, DEF.PASS_1M, [bk('B3', 'B', D(4, 10), 'CANCELLED_TUTOR')], ctx).bookings, []);
  });
  t('V09', 'Hạn gói = bắt đầu + số ngày + ngày tạm khoá + ngày admin cộng − 1 (5/10 + 30 + 2 + 3 − 1 = 08/11); ô trạng thái gói nối đuôi bị dán đè INACTIVE thì trở về QUEUED', () => {
    const { api } = scenarioEnv(), ctx = api.compCtx_(at(15, 10, 10));
    const sp = { sp_id: 'B', package_code: 'PASS_1M', status: 'ACTIVE', start_date: D(5, 10), end_date: D(3, 11), start_source: 'LOCKED', start_date_locked: D(5, 10), suspended_days: 2, comp_days_admin: 3 };
    assert.strictEqual(key(api, api.pkgPlan_(sp, DEF.PASS_1M, [], ctx).end), '2026-11-08');
    const q = { sp_id: 'Q', package_code: 'PASS_1M', status: 'INACTIVE', start_date: D(26, 10), end_date: D(24, 11), start_source: 'FIXED', start_date_locked: D(26, 10) };
    assert.strictEqual(api.pkgPlan_(q, DEF.PASS_1M, [], ctx).patch.status, 'QUEUED');
  });
};
