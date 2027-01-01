/**
 * u_826.js · Bản 8.2.6: tốc độ trang (BL158 đến BL161, BL164) và thư bị trả về (BL51), phần máy chủ (I520 đến I536).
 * Được integration.js gọi: require('./u_826')(t).
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { load, attach } = require('./load');
const { mk } = require('./scenarios');

const ADMIN = 'admin.karn@gmail.com';
const UI = path.join(__dirname, '..', 'src', 'ui');
const uiFile = (n) => fs.readFileSync(path.join(UI, n + '.html'), 'utf8');

/** Đặt ô CONFIG (thêm dòng nếu chưa có) bằng code. */
const setCfg = (api, k, v) => { api.withLock_(() => { const t = api.table_('CONFIG'), r = t.byId(k); if (r) t.update(r, { value: v }); else t.insert({ key: k, value: v }); }); api.clearConfigMemory_(); };
const tokenOf = (c, uid) => {
  c.api.clearDbCache_();
  const raw = c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_(uid))).match(/t=([a-f0-9]{64})/)[1];
  return c.api.apiExchangeToken(raw).data.sessionToken;
};
/** Một lượt chạy mới của Apps Script: quên mọi bộ nhớ trong lượt. Trả { out, reads: {tab: số lần đọc} }. */
function run(c, fn) {
  const { api, env } = c;
  api.clearDbCache_(); api.clearConfigMemory_(); api.forgetEnvMemo_();
  env.state.readLog = [];
  const out = fn();
  const reads = {}; env.state.readLog.forEach(x => { reads[x] = (reads[x] || 0) + 1; });
  env.state.readLog = null;
  return { out, reads };
}
/** Admin sửa tay một ô rồi trigger onEdit chạy (hoặc không, để thử bản đệm còn đó). */
function handEdit(c, tab, idCol, id, col, value, trigger) {
  const { api, env } = c;
  const sh = env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName(tab);
  const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const ids = sh.getRange(2, header.indexOf(idCol) + 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
  const row = ids.indexOf(id) + 2;
  assert.ok(row > 1, tab + ' không có ' + id);
  const range = sh.getRange(row, header.indexOf(col) + 1);
  range.setValue(value);
  api.clearDbCache_(); api.clearConfigMemory_();
  if (trigger !== false) { env.state.activeUserEmail = ADMIN; api.onEditInstallable({ range, value: String(value) }); }
}

/** Chữ web, mẫu email nhớ trong lượt chạy: đọc bằng một lượt chạy mới (nạp lại mã trên cùng dữ liệu). */
const fresh = (c, fn) => { const a = attach(c.env); return run({ api: a, env: c.env }, () => fn(a)); };
const gridNow = (c, from, days) => run(c, () => c.api.slotGrid_(c.api.parseDateKey_(from), days || 7)).out;
/** Lưới tính thẳng từ Sheets, không qua bản đệm nào. */
function gridFresh(c, from, days) {
  const keep = c.env.state.cache;
  c.env.state.cache = {};
  try { return gridNow(c, from, days); } finally { c.env.state.cache = keep; }
}
const slotsOf = (grid, dk) => { const g = grid.filter(x => x.date === dk)[0]; return g ? g.slots : []; };
const freeAt = (grid, dk, slot) => { const g = grid.filter(x => x.date === dk)[0]; const i = g ? g.slots.indexOf(slot) : -1; return i === -1 ? 0 : g.free[i]; };

const inbox = (c, list) => { c.env.state.inbox = list; };
const bounce = (id, to, subject, extra) => ({ id, ms: Date.now(), headers: Object.assign({ Subject: subject || 'Delivery Status Notification (Failure)', Date: 'Mon, 12 Oct 2026 09:00:00 +0700' }, to === null ? {} : { 'X-Failed-Recipients': to }, extra || {}) });
const bounced = (c) => c.rows('NOTIFICATIONS').filter(n => n.event === 'MAIL_BOUNCED');
const send = (c, to, subject) => { c.api.clearDbCache_(); assert.ok(c.api.sendMail_(to, subject, '<p>x</p>', 'TEST', 'high')); };

module.exports = function (t) {
  // ── BL164 ──
  /** Dòng chỉ có ở Admin.html (đủ dài để không trùng tình cờ): CSS lẫn JS. */
  const others = ['App', 'Home', 'Login', 'Portal', 'Student', 'Tutor', 'Styles', 'Index'].map(uiFile).join('\n');
  const adminOnly = (text) => text.split('\n').map(l => l.trim()).filter(l => l.length >= 30 && others.indexOf(l) === -1 && !/^(\/\/|\/\*|\*)/.test(l));

  t('I520', 'BL164: trang home, student, tutor, login, auth, gauth không có dòng nào của Admin.html (CSS, JS); page=admin có đủ; trang vẫn còn các view khác', () => {
    const c = mk(), src = uiFile('Admin'), lines = adminOnly(src);
    assert.ok(lines.filter(l => /\{.*\}/.test(l) && /^\.admin/.test(l)).length > 50 && lines.filter(l => /function/.test(l)).length > 50, 'đủ mẫu CSS và JS: ' + lines.length);
    const admin = c.api.doGet({ parameter: { page: 'admin' } }).getContent();
    assert.ok(lines.every(l => admin.indexOf(l) !== -1), 'page=admin đủ');
    ['home', 'student', 'tutor', 'login', 'auth', 'gauth', 'Admin', ''].forEach(page => {
      const html = c.api.doGet({ parameter: page ? { page } : {} }).getContent();
      assert.deepStrictEqual(lines.filter(l => html.indexOf(l) !== -1), [], page + ': còn chữ của trang quản trị');
      assert.ok(html.indexOf('tp-admin') === -1 && html.indexOf('T.views.student') !== -1 && html.indexOf('T.start();') !== -1, page);
    });
  });

  t('I521', 'BL164: apiAdminUi chỉ cho admin (học viên, tutor, khách bị từ chối), trả đúng khối CSS và script; bản dist gộp cũng tách và trả đúng; bảo trì CLOSED admin vẫn lấy được', () => {
    const c = mk(), ad = tokenOf(c, 'A01'), st = tokenOf(c, 'S003'), tu = tokenOf(c, 'T001');
    assert.strictEqual(c.api.apiAdminUi(st).reason, 'FORBIDDEN');
    assert.strictEqual(c.api.apiAdminUi(tu).reason, 'FORBIDDEN');
    assert.strictEqual(c.api.apiAdminUi('a'.repeat(64)).reason, 'SESSION_INVALID');
    const r = c.api.apiAdminUi(ad);
    assert.ok(r.ok && r.data.html.indexOf('<style>') !== -1 && r.data.html.indexOf('T.views.admin = {') !== -1, r.reason);
    c.api.setMaintMode_('CLOSED', ADMIN);
    assert.ok(c.api.apiAdminUi(ad).ok, 'bảo trì không chặn admin');
    // Bản dán tay: một file Index.html đã gộp.
    const dist = path.join(__dirname, '..', 'dist');
    const d = load({ props: {}, source: fs.readFileSync(path.join(dist, 'Code.gs'), 'utf8'), srcDir: dist });
    const index = fs.readFileSync(path.join(dist, 'Index.html'), 'utf8');
    const cut = d.api.adminUiCut_(index);
    assert.ok(cut.block && cut.rest.indexOf('T.views.admin = {') === -1 && cut.rest.indexOf('.admin .kpis') === -1 && cut.rest.indexOf('T.start();') !== -1, 'dist: tách được khối quản trị');
    const block = d.api.adminUiHtml_();
    assert.strictEqual(block, cut.block);
    assert.ok(block.indexOf('<style>') !== -1 && block.indexOf('.admin .kpis') !== -1 && block.indexOf('T.views.admin = {') !== -1);
    // Thiếu dấu: không cắt gì (trang vẫn chạy).
    assert.deepStrictEqual(c.api.adminUiCut_('<html>x</html>'), { block: '', rest: '<html>x</html>' });
  });

  // ── BL160 ──
  t('I522', 'BL160: qua mốc 15:00 giữa hai lần đọc cùng một bản đệm thì giờ ngày mai biến mất đúng lúc, không đọc lại Sheets; qua nửa đêm đúng ngày', () => {
    const c = mk('2026-10-13 14:59');
    const a = run(c, () => c.api.slotGrid_(c.api.parseDateKey_('2026-10-13'), 7));
    assert.ok(slotsOf(a.out, '2026-10-14').length, '14:59 còn giờ ngày mai');
    c.at('2026-10-13 15:00');
    const b = run(c, () => c.api.slotGrid_(c.api.parseDateKey_('2026-10-13'), 7));
    assert.deepStrictEqual(slotsOf(b.out, '2026-10-14'), [], '15:00 hết giờ ngày mai');
    assert.deepStrictEqual(Object.keys(b.reads).filter(k => k === 'BOOKINGS' || k === 'AVAILABILITY'), [], 'lấy từ bản đệm');
    assert.deepStrictEqual(b.out, a.out.filter(g => g.date !== '2026-10-14'), 'ngày khác giữ nguyên');
    assert.deepStrictEqual(b.out, gridFresh(c, '2026-10-13'), 'giống tính thẳng');
    // Nửa đêm: ngày đầu mặc định đổi theo hôm nay.
    const s = (when) => { c.at(when); return run(c, () => c.api.availableSlotsFor_('S003', '', 3)).out.map(g => g.date); };
    const late = s('2026-10-13 23:59'), early = s('2026-10-14 00:00');
    assert.deepStrictEqual(late, ['2026-10-15'], '23:59 ngày 13: 13, 14, 15');
    assert.deepStrictEqual(early, ['2026-10-15', '2026-10-16'], 'sau nửa đêm: 14, 15, 16');
  });

  t('I523', 'BL160: BOOKING_LEAD_HOURS = 2: giờ vừa quá hạn biến mất khỏi bản đệm, giờ sau còn; SLOT_CACHE_SECONDS mặc định 300', () => {
    const c = mk('2026-10-14 09:00');
    assert.strictEqual(c.api.DEFAULTS_.SLOT_CACHE_SECONDS, 300);
    setCfg(c.api, 'BOOKING_LEAD_HOURS', '2');
    c.setSlot('T001', '2026-10-14', '11:30', 'OPEN'); c.setSlot('T001', '2026-10-14', '12:00', 'OPEN');
    const a = gridNow(c, '2026-10-14', 1);
    assert.ok(slotsOf(a, '2026-10-14').indexOf('11:30') !== -1, JSON.stringify(a));
    c.at('2026-10-14 09:31');
    const b = run(c, () => c.api.slotGrid_(c.api.parseDateKey_('2026-10-14'), 1));
    assert.ok(slotsOf(b.out, '2026-10-14').indexOf('11:30') === -1 && slotsOf(b.out, '2026-10-14').indexOf('12:00') !== -1, JSON.stringify(b.out));
    assert.ok(!b.reads.BOOKINGS, 'từ bản đệm');
  });

  t('I524', 'BL160: số tutor trống đúng ngay sau đặt, huỷ, tutor mở giờ, khoá tutor, admin sửa tay AVAILABILITY và USERS, code đổi trạng thái tutor', () => {
    const c = mk('2026-10-12 10:00'), dk = '2026-10-15';
    const check = (why, slot) => {
      const cached = gridNow(c, '2026-10-12'), fresh = gridFresh(c, '2026-10-12');
      assert.deepStrictEqual(cached, fresh, why);
      return freeAt(cached, dk, slot || '19:00');
    };
    const n0 = check('ban đầu');
    assert.ok(n0 >= 2, 'có tutor trống: ' + n0);
    const res = c.book('S003', [[dk, '19:00']]);
    assert.ok(res[0].ok);
    assert.strictEqual(check('sau đặt'), n0 - 1);
    c.api.clearDbCache_(); assert.ok(c.api.cancelBookingFor_('S003', res[0].bookingId, 'S003').ok);
    assert.strictEqual(check('sau huỷ'), n0);
    const free = ['T001', 'T002', 'T003', 'T004'].filter(x => !c.rows('AVAILABILITY').some(a => a.tutor_id === x && a.slot === '19:00' && a.status === 'OPEN' && c.api.dateKey_(a.date) === dk));
    if (free.length) { c.setSlot(free[0], dk, '19:00', 'OPEN'); assert.strictEqual(check('tutor mở giờ'), n0 + 1); }
    const open = () => c.rows('AVAILABILITY').filter(a => a.slot === '19:00' && a.status === 'OPEN' && c.api.dateKey_(a.date) === dk);
    const before = check('trước sửa tay');
    handEdit(c, 'AVAILABILITY', 'avail_id', open()[0].avail_id, 'status', 'CANCELLED');
    assert.strictEqual(check('admin sửa tay AVAILABILITY'), before - 1);
    handEdit(c, 'USERS', 'user_id', open()[0].tutor_id, 'status', 'DISABLED');
    assert.strictEqual(check('admin sửa tay USERS'), before - 2);
    const other = open().map(a => a.tutor_id).filter(id => c.row('USERS', id).status === 'ACTIVE')[0];
    c.api.withLock_(() => { const u = c.api.table_('USERS'); u.update(u.byId(other), { status: 'DISABLED' }); });
    assert.strictEqual(check('code đổi trạng thái tutor'), before - 3);
    c.api.withLock_(() => { const u = c.api.table_('USERS'); u.update(u.byId(other), { status: 'ACTIVE' }); });
    assert.strictEqual(check('mở lại'), before - 2);
    c.api.clearDbCache_(); const locked = c.api.lockTutor_(other, ADMIN);
    assert.ok(locked.ok, JSON.stringify(locked));
    assert.strictEqual(check('khoá tutor'), before - 3);
    // Ghi USERS không liên quan (ngôn ngữ) không làm mất bản đệm.
    const v = c.env.state.cache.slots_v;
    c.api.withLock_(() => { const u = c.api.table_('USERS'); u.update(u.byId('S003'), { lang: 'en' }); });
    assert.strictEqual(c.env.state.cache.slots_v, v);
  });

  t('I525', 'BL160: lượt khác đặt, huỷ, đổi giờ rảnh, khoá tutor, sửa CONFIG, CONTENT chen sau khi lượt này đã đọc Sheets: bản đệm không mang dấu mới với dữ liệu cũ', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c, dk = '2026-10-15';
    const other = () => { api.clearDbCache_(); api.clearConfigMemory_(); return api; };
    /** Lượt A đọc trước (preload), lượt B chen vào (act), A tính lưới; lượt sau đó phải thấy đúng như tính thẳng từ Sheets. */
    const race = (why, preload, act) => {
      env.state.cache = {};
      const a = attach(env);
      preload(a);
      act();
      a.slotGrid_(a.parseDateKey_('2026-10-12'), 7);
      assert.deepStrictEqual(gridNow(c, '2026-10-12'), gridFresh(c, '2026-10-12'), why);
    };
    const tab = (...names) => (a) => names.forEach(n => a.table_(n).all());
    let booked;
    race('đặt chen giữa', tab('BOOKINGS'), () => { other(); booked = c.book('S003', [[dk, '19:00']])[0]; assert.ok(booked.ok); });
    race('huỷ chen giữa', tab('BOOKINGS'), () => assert.ok(other().cancelBookingFor_('S003', booked.bookingId, 'S003').ok));
    const open = () => c.rows('AVAILABILITY').filter(x => x.slot === '19:00' && x.status === 'OPEN' && api.dateKey_(x.date) === dk);
    race('đóng giờ rảnh chen giữa', tab('AVAILABILITY'), () => { const row = open()[0]; other().withLock_(() => { const av = api.table_('AVAILABILITY'); av.update(av.byId(row.avail_id), { status: 'CANCELLED' }); }); });
    const setTutor = (id, status) => other().withLock_(() => { const us = api.table_('USERS'); us.update(us.byId(id), { status }); });
    const idle = open()[0].tutor_id;
    race('đổi trạng thái tutor chen giữa', tab('USERS'), () => setTutor(idle, 'DISABLED'));
    setTutor(idle, 'ACTIVE');
    race('khoá tutor chen giữa', tab('USERS', 'AVAILABILITY'), () => { const id = open()[0].tutor_id; assert.ok(other().lockTutor_(id, ADMIN).ok); });
    race('sửa CONFIG chen giữa', (a) => a.cfg_('SCHOOL_NAME'), () => { setCfg(other(), 'SLOT_LAST', '18:00'); });
    assert.ok(gridNow(c, '2026-10-12').every(g => g.slots.every(s => s <= '18:00')), 'CONFIG mới có hiệu lực');
    setCfg(other(), 'SLOT_LAST', '22:00');

    // Đúng đường mở cổng học viên: đọc BOOKINGS, lượt khác đặt, rồi mới tính giờ trống.
    env.state.cache = {};
    const a = attach(env), u = a.userById_('S005');
    let done = false;
    env.state.readLog = { push: (n) => { if (n === 'STUDENT_PACKAGES' && !done) { done = true; other(); assert.ok(c.book('S003', [[dk, '20:00']])[0].ok); } } };
    a.studentHomeData_(u, { slots: true });
    env.state.readLog = null;
    assert.ok(done, 'lượt đặt đã chen vào');
    assert.deepStrictEqual(gridNow(c, '2026-10-12', 14), gridFresh(c, '2026-10-12', 14), 'cổng học viên');

    // Chính lượt này đặt rồi tính lại: vẫn nhớ đệm được, lượt sau không đọc lại AVAILABILITY.
    env.state.cache = {};
    const b = attach(env);
    b.cfg_('SCHOOL_NAME');
    const own = b.bookSessionsFor_('S005', [{ date: '2026-10-16', slot: '19:00' }], 's005@student.test')[0];
    assert.ok(own.ok, own.reason);
    b.slotGrid_(b.parseDateKey_('2026-10-12'), 7);
    assert.ok(!run(c, () => api.slotGrid_(api.parseDateKey_('2026-10-12'), 7)).reads.AVAILABILITY, 'đã đệm sau khi đặt');

    // Chữ web: tab CONTENT đã đọc trong lượt, admin sửa, rồi lượt này mới dựng bản đệm chữ.
    api.withLock_(() => { const ct = api.table_('CONTENT'); if (!ct.byId('h.hero_title')) ct.insert({ key: 'h.hero_title', vi: '' }); });
    env.state.cache = {};
    const w = attach(env);
    w.table_('CONTENT').all();
    handEdit(c, 'CONTENT', 'key', 'h.hero_title', 'vi', 'Chữ chen giữa');
    w.contentText_('h.hero_title');
    assert.strictEqual(fresh(c, (x) => x.contentText_('h.hero_title')).out, 'Chữ chen giữa', 'CONTENT');

    // Thứ tự bỏ đệm khi xoá dòng CONFIG: CONFIG bỏ trước, dấu giờ trống đổi sau.
    const cache = env.globals.CacheService.getScriptCache(), put = cache.put, keys = [];
    const ss = env.globals.SpreadsheetApp.openById('DB_STAGING_TEST');
    env.state.activeUserEmail = ADMIN;
    cache.put = (k, v, ttl) => { keys.push(k); return put(k, v, ttl); };
    try { other().onChangeInstallable({ changeType: 'REMOVE_ROW', source: Object.assign({}, ss, { getActiveSheet: () => ss.getSheetByName('CONFIG') }) }); } finally { cache.put = put; }
    assert.ok(keys.indexOf('cfg_ver') !== -1 && keys.lastIndexOf('cfg_ver') < keys.lastIndexOf('slots_v'), keys.join(','));

    // Sửa tay mã tutor: hệ thống trả mã lại, dấu giờ trống đổi lần cuối SAU khi mã đã về đúng.
    const sh = ss.getSheetByName('USERS'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], idCol = head.indexOf('user_id') + 1;
    const row = c.row('USERS', 'T001')._row, seenAt = [];
    cache.put = (k, v, ttl) => { if (k === 'slots_v') seenAt.push(String(sh.getRange(row, idCol).getValues()[0][0])); return put(k, v, ttl); };
    const cell = sh.getRange(row, idCol);
    try { cell.setValue('T999'); other().onEditInstallable({ range: cell, value: 'T999', oldValue: 'T001' }); } finally { cache.put = put; }
    assert.strictEqual(seenAt[seenAt.length - 1], 'T001', seenAt.join(','));
  });

  // ── BL161 ──
  t('I526', 'BL161: phiên đệm 900 giây: sau 800 giây không đọc tab AUTH; thoát, thoát mọi thiết bị, khoá tài khoản, admin sửa tay hay xoá dòng AUTH có hiệu lực ngay', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    assert.strictEqual(api.DEFAULTS_.SESSION_CACHE_SECONDS, 900);
    const me = (tok) => run(c, () => api.apiStudentHome(tok, {}));
    const tok = tokenOf(c, 'S003');
    assert.ok(me(tok).out.ok);
    env.state.cacheClockMs = 800e3;
    const r = me(tok);
    assert.ok(r.out.ok && !r.reads.AUTH, 'còn trong bộ đệm: ' + JSON.stringify(r.reads));
    env.state.cacheClockMs = 901e3;
    assert.ok(me(tok).reads.AUTH, 'hết 900 giây đọc lại');
    env.state.cacheClockMs = 0;
    const gone = (why, token, act) => { assert.ok(me(token).out.ok, why + ': trước đó còn dùng được'); act(); const x = me(token).out; assert.strictEqual(x.reason, 'SESSION_INVALID', why + ' → ' + x.reason); };
    gone('thoát', tok, () => { api.clearDbCache_(); api.logout_(tok); });
    const t2 = tokenOf(c, 'S003');
    gone('thoát mọi thiết bị', t2, () => { api.clearDbCache_(); api.logoutAll_(api.userById_('S003'), ADMIN); });
    const t3 = tokenOf(c, 'S003');
    gone('khoá tài khoản bằng sửa tay USERS', t3, () => handEdit(c, 'USERS', 'user_id', 'S003', 'status', 'DISABLED'));
    handEdit(c, 'USERS', 'user_id', 'S003', 'status', 'ACTIVE');
    const t4 = tokenOf(c, 'S003'), hash = api.sha256Hex_(t4);
    gone('sửa hạn phiên ở tab AUTH', t4, () => handEdit(c, 'AUTH', 'token_hash', hash, 'expires_at', new Date(2026, 9, 1)));
    const t5 = tokenOf(c, 'S003'), h5 = api.sha256Hex_(t5);
    gone('xoá dòng ở tab AUTH (onChange)', t5, () => {
      api.clearDbCache_();
      api.withLock_(() => { api.purgeRows_('AUTH', a => a.token_hash !== h5); });
      env.state.activeUserEmail = ADMIN;
      const ss = env.globals.SpreadsheetApp.openById('DB_STAGING_TEST');
      api.onChangeInstallable({ changeType: 'REMOVE_ROW', source: Object.assign({}, ss, { getActiveSheet: () => ss.getSheetByName('AUTH') }) });
    });
    // Phiên mới sau khi sửa tay AUTH vẫn được đệm bình thường.
    const t6 = tokenOf(c, 'S005');
    env.state.cacheClockMs = 0; me(t6);
    const until = Date.now() + 5; while (Date.now() < until) { /* mốc thu hồi theo đồng hồ thật: phiên đọc sau mốc mới được giữ */ }
    me(t6);
    assert.ok(!me(t6).reads.AUTH, 'đệm lại được');
  });

  // ── BL159 ──
  t('I527', 'BL159: CONFIG đệm 300 giây, CONTENT 1800 giây; sửa tay CONFIG, CONTENT, EMAIL_TEMPLATES (và xoá dòng) làm mới ngay; không có trigger thì còn bản đệm', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    const title = () => fresh(c, (a) => a.contentText_('h.hero_title'));
    const school = () => run(c, () => api.cfg_('SCHOOL_NAME')).out;
    setCfg(api, 'SCHOOL_NAME', 'trường cũ');
    api.withLock_(() => { const ct = api.table_('CONTENT'); if (!ct.byId('h.hero_title')) ct.insert({ key: 'h.hero_title', vi: '' }); });
    api.clearContentCache_();
    const t0 = title().out, s0 = school();
    handEdit(c, 'CONTENT', 'key', 'h.hero_title', 'vi', 'Chữ một', false);
    handEdit(c, 'CONFIG', 'key', 'SCHOOL_NAME', 'value', 'trường một', false);
    env.state.cacheClockMs = 290e3;
    assert.strictEqual(school(), s0, 'CONFIG còn đệm trước 300 giây');
    env.state.cacheClockMs = 301e3;
    assert.strictEqual(school(), 'trường một', 'CONFIG hết hạn sau 300 giây');
    env.state.cacheClockMs = 1700e3;
    const held = title();
    assert.strictEqual(held.out, t0, 'CONTENT còn đệm trước 1800 giây');
    assert.ok(!held.reads.CONTENT);
    env.state.cacheClockMs = 1801e3;
    assert.strictEqual(title().out, 'Chữ một', 'CONTENT hết hạn sau 1800 giây');
    env.state.cacheClockMs = 0;
    handEdit(c, 'CONTENT', 'key', 'h.hero_title', 'vi', 'Chữ hai');
    assert.strictEqual(title().out, 'Chữ hai', 'sửa tay CONTENT');
    handEdit(c, 'CONFIG', 'key', 'SCHOOL_NAME', 'value', 'trường hai');
    assert.strictEqual(school(), 'trường hai', 'sửa tay CONFIG');
    const subject = () => fresh(c, (a) => a.emailTemplate_('WELCOME').subject_vi).out;
    api.withLock_(() => { const et = api.table_('EMAIL_TEMPLATES'); if (!et.byId('WELCOME')) et.insert({ key: 'WELCOME', subject_vi: 'cũ' }); });
    subject();
    handEdit(c, 'EMAIL_TEMPLATES', 'key', 'WELCOME', 'subject_vi', 'Tiêu đề mới');
    assert.strictEqual(subject(), 'Tiêu đề mới', 'sửa tay mẫu email');
    // Xoá dòng (onChange, không có onEdit).
    title();
    api.withLock_(() => api.purgeRows_('CONTENT', r => r.key !== 'h.hero_title'));
    env.state.activeUserEmail = ADMIN;
    const ss = env.globals.SpreadsheetApp.openById('DB_STAGING_TEST');
    api.onChangeInstallable({ changeType: 'REMOVE_ROW', source: Object.assign({}, ss, { getActiveSheet: () => ss.getSheetByName('CONTENT') }) });
    assert.strictEqual(title().out, t0, 'xoá dòng CONTENT: về chữ gốc');
  });

  t('I528', 'BL159: code ghi CONFIG trong khoá: bản đệm một lượt khác ghi trong lúc còn khoá (đọc dữ liệu cũ) bị bỏ sau khi ra khoá', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    setCfg(api, 'SCHOOL_NAME', 'tên cũ');
    api.withLock_(() => {
      const t = api.table_('CONFIG');
      t.update(t.byId('SCHOOL_NAME'), { value: 'tên mới' });
      // Lượt khác đọc tab trước khi dữ liệu tới Sheets rồi ghi đệm với phiên bản hiện tại.
      env.state.cache.cfg_tab_v1 = JSON.stringify({ __v: env.state.cache.cfg_ver, SCHOOL_NAME: 'tên cũ' });
    });
    assert.strictEqual(run(c, () => api.cfg_('SCHOOL_NAME')).out, 'tên mới');
  });

  // ── E6 ──
  t('I529', 'E6: menu 1 đổi 120 thành 900 và 60 thành 300 đúng một lần (MIG_SPEED_826); giá trị admin tự đặt giữ nguyên; chạy lần hai không đổi lại', () => {
    // Môi trường cài mới (chủ file tự chạy menu 1).
    const { api, env } = load({ props: {} });
    env.state.activeUserEmail = env.state.effectiveUserEmail; env.createSpreadsheet('NEW_DB', 'THAIPUT_DB_STAGING'); env.state.activeSpreadsheetId = 'NEW_DB';
    const set = (k, v) => setCfg(api, k, v);
    const get = (k) => { api.clearDbCache_(); return String(api.table_('CONFIG').byId(k).value); };
    const both = () => [get('SESSION_CACHE_SECONDS'), get('SLOT_CACHE_SECONDS')];
    const menu1 = () => { api.clearDbCache_(); api.clearConfigCache_(); const r = api.setupFirstRun(); assert.ok(r.ok, r.lines.join('\n')); return r.lines.join('\n'); };
    menu1();
    assert.deepStrictEqual(both(), ['900', '300'], 'cài mới theo mặc định mới');
    delete env.state.props.MIG_SPEED_826; set('SESSION_CACHE_SECONDS', '120'); set('SLOT_CACHE_SECONDS', '60');
    const first = menu1();
    assert.deepStrictEqual(both(), ['900', '300']);
    assert.ok(/SESSION_CACHE_SECONDS từ 120 sang 900/.test(first) && /SLOT_CACHE_SECONDS từ 60 sang 300/.test(first), first);
    assert.strictEqual(env.state.props.MIG_SPEED_826, '1');
    set('SESSION_CACHE_SECONDS', '120');   // admin đặt lại sau khi đã chuyển: giữ
    menu1();
    assert.deepStrictEqual(both(), ['120', '300']);
    delete env.state.props.MIG_SPEED_826; set('SESSION_CACHE_SECONDS', '600'); set('SLOT_CACHE_SECONDS', '0');
    menu1();
    assert.deepStrictEqual(both(), ['600', '0'], 'giá trị tự đặt được giữ');
    assert.ok(api.MIGRATION_STEPS_.some(s => s.id === 'MIG_SPEED_826'), 'khai báo bước chuyển (luật 57)');
  });

  // ── BL158 ──
  t('I530', 'BL158: chỉ trang home có boot.info (gói, liên hệ); JSON khởi động không có gì về ngân hàng; gói giá 0 còn, gói hỏng ẩn; PACKAGES lỗi thì trang vẫn mở; apiPublicInfo(bank) chỉ trả ngân hàng và không đọc PACKAGES', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    const set = (k, v) => setCfg(api, k, v);
    set('BANK_NAME', 'NganHangBiMat'); set('BANK_ACCOUNT', '999888777666'); set('BANK_HOLDER', 'CHUTAIKHOANBIMAT');
    c.putRows('PACKAGES', [{ code: 'PASS_10', name: 'Gói 10', name_en: '10 lessons', type: 'DAYS', days: 45, sessions: 10, price_vnd: 0, active: true },
      { code: 'HONG', name: 'Gói hỏng', type: 'DAYS', days: 0, sessions: 0, price_vnd: 1000000, active: true }]);
    const boot = (p) => run(c, () => api.bootJson_(p)).out;
    const json = boot({});
    assert.ok(!/NganHangBiMat|999888777666|CHUTAIKHOANBIMAT|"bank"|"qr"/.test(json), 'không có gì về ngân hàng');
    const info = JSON.parse(json).info;
    assert.deepStrictEqual(Object.keys(info).sort(), ['bookingLeadHours', 'contact', 'cutoffHour', 'packages', 'policyUrl', 'school']);
    const codes = info.packages.map(p => p.code);
    assert.ok(codes.indexOf('PASS_10') !== -1 && codes.indexOf('HONG') === -1, String(codes));
    const full = run(c, () => api.apiPublicInfo()).out;
    const rest = Object.assign({}, full.data); delete rest.bank;
    assert.deepStrictEqual(info, JSON.parse(JSON.stringify(rest)), 'cùng dữ liệu với apiPublicInfo');
    assert.strictEqual(full.data.bank.account, '999888777666');
    const bank = run(c, () => api.apiPublicInfo('bank'));
    assert.deepStrictEqual(Object.keys(bank.out.data), ['bank']);
    assert.strictEqual(bank.out.data.bank.account, '999888777666');
    assert.ok(!bank.reads.PACKAGES, JSON.stringify(bank.reads));
    ['login', 'student', 'tutor', 'admin', 'auth'].forEach(page => assert.strictEqual(JSON.parse(boot({ page })).info, undefined, page));
    env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('PACKAGES').setName('PACKAGES_HONG');
    api.clearDbCache_();
    const out = api.doGet({ parameter: {} });
    assert.ok(out.getContent().indexOf('T.views.home') !== -1);
    assert.strictEqual(JSON.parse(out.template.bootJson).info, undefined);
  });

  // ── BL51 ──
  t('I531', 'BL51: một thông báo Cần xử lý gom theo lượt, đúng địa chỉ có trong MAIL_LOG 7 ngày; không báo lặp; chỉ đọc tiêu đề; không lưu nội dung thư', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    send(c, 'sai@student.test', 'Chào mừng bạn'); send(c, 'HONG@student.test, ok@student.test', 'Nhắc buổi học');
    inbox(c, [bounce('m1', 'sai@student.test'), bounce('m2', 'hong@student.test, sai@student.test'), bounce('m3', 'nguoila@khac.test')]);
    env.state.activeUserEmail = ADMIN;
    assert.ok(api.dailyJob(), 'job vẫn trả kết quả');
    const n = bounced(c);
    assert.strictEqual(n.length, 1);
    assert.deepStrictEqual([n[0].level, n[0].channel], ['WARNING', 'DIGEST']);
    assert.ok(/^2 địa chỉ/.test(n[0].message) && n[0].message.indexOf('sai@student.test ("Chào mừng bạn")') !== -1 && n[0].message.indexOf('hong@student.test ("Nhắc buổi học")') !== -1, n[0].message);
    assert.ok(n[0].message.indexOf('nguoila') === -1 && n[0].message.indexOf('ok@student.test') === -1, n[0].message);
    assert.ok(/^2 addresses bounced/.test(n[0].message_en), n[0].message_en);
    const gets = env.state.gmailCalls.filter(x => x[0] === 'get');
    assert.strictEqual(gets.length, 3);
    gets.forEach(g => assert.deepStrictEqual(g[2], { format: 'metadata', metadataHeaders: ['X-Failed-Recipients', 'Subject', 'Date'] }));
    assert.deepStrictEqual(env.state.gmailCalls.filter(x => x[0] === 'list')[0][1], { q: 'from:(mailer-daemon OR postmaster) newer_than:3d', maxResults: 100 });
    const stored = JSON.stringify(env.state.spreadsheets) + JSON.stringify(env.state.props) + JSON.stringify(env.logs || []);
    assert.ok(stored.indexOf('Delivery Status') === -1 && stored.indexOf('BÍ MẬT') === -1, 'không giữ nội dung thư');
    api.dailyJob();
    assert.strictEqual(bounced(c).length, 1, 'không báo lặp');
    assert.strictEqual(env.state.gmailCalls.filter(x => x[0] === 'get').length, 3, 'thư đã xét không đọc lại');
    inbox(c, env.state.inbox.concat([bounce('m4', 'sai@student.test')]));
    api.dailyJob();
    assert.strictEqual(bounced(c).length, 2, 'thư báo lỗi mới thì báo');
    assert.ok(/^1 địa chỉ/.test(bounced(c)[1].message));
    // Đông địa chỉ: bỏ tiêu đề thư, không địa chỉ nào bị cắt mất.
    const many = [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'hocvien' + i + '@student.test');
    many.forEach(a => send(c, a, 'Xác nhận đặt lịch học nói tiếng Thái của bạn tuần này'));
    inbox(c, [bounce('m9', many.join(', '))]);
    api.dailyJob();
    const last = bounced(c)[2].message;
    assert.ok(many.every(a => last.indexOf(a) !== -1) && last.indexOf('Xác nhận đặt lịch') === -1, last);
  });

  t('I536', 'BL51: 1, 15, 30, 120 địa chỉ dài: địa chỉ nào cũng hiện đủ ở cả hai thứ tiếng, mỗi thông báo không quá 500 ký tự và giữ lời dặn; quá 200 thư thì nói rõ; ghi thông báo hỏng thì không đánh dấu đã xét', () => {
    const addr = (i) => 'nguyenvan.hocvien.lopthaitoinaythuhai' + i + '@gmail.com';
    const setup = (n) => {
      const c = mk('2026-10-12 10:00');
      const list = Array.from({ length: n }, (_, i) => addr(i + 1));
      list.forEach(a => send(c, a, 'Xác nhận đặt lịch học nói tiếng Thái của bạn tuần này'));
      inbox(c, list.map((a, i) => bounce('b' + i, a)));
      c.api.clearDbCache_();
      return { c, list };
    };
    const whole = (text, a) => text.split(/[\s,]+/).map(w => w.replace(/\.$/, '')).indexOf(a) !== -1;
    const seenIds = (c) => Object.keys(JSON.parse(c.env.state.props.BOUNCE_SEEN || '{}')).length;
    [1, 15, 30, 120].forEach(n => {
      const { c, list } = setup(n);
      assert.strictEqual(c.api.bounceCheck_(), n);
      const notes = bounced(c);
      ['message', 'message_en'].forEach(col => {
        list.forEach(a => assert.ok(notes.some(x => whole(x[col], a)), n + ' ' + col + ' thiếu ' + a));
        notes.forEach(x => {
          assert.ok(x[col].length <= 500, n + ': ' + x[col].length);
          assert.ok(x[col].indexOf('USERS') !== -1 && x[col].indexOf(String(n)) === 0, x[col]);
          assert.ok(x[col].indexOf('mailer-daemon') === -1, x[col]);
        });
      });
      if (n === 1) assert.ok(notes.length === 1 && notes[0].message.indexOf('("Xác nhận') !== -1, notes[0].message);
      else assert.ok(notes.length > 1 && /\(phần 1\//.test(notes[0].message), n + ': ' + notes.length);
      assert.strictEqual(seenIds(c), n);
      c.api.bounceCheck_();
      assert.strictEqual(bounced(c).length, notes.length, 'không báo lặp');
    });
    // Quá 200 thư báo lỗi trong 3 ngày: đọc nhiều trang, nói rõ còn thư chưa xét, thư chưa xét không bị đánh dấu.
    const big = setup(205);
    assert.strictEqual(big.c.api.bounceCheck_(), 200);
    assert.strictEqual(big.c.env.state.gmailCalls.filter(x => x[0] === 'list').length, 2);
    assert.strictEqual(seenIds(big.c), 200);
    assert.ok(bounced(big.c).every(x => x.message.indexOf('mailer-daemon') !== -1 && x.message_en.indexOf('mailer-daemon') !== -1 && x.message.length <= 500 && x.message_en.length <= 500));
    const count = bounced(big.c).length;
    big.c.api.bounceCheck_();
    assert.strictEqual(bounced(big.c).length, count, 'không báo lặp khi còn thư cũ');
    // Không ghi được thông báo: không đánh dấu, lượt sau báo lại.
    const bad = setup(3), ss = bad.c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST'), sh = ss.getSheetByName('NOTIFICATIONS');
    sh.setName('NOTIFICATIONS_X'); bad.c.api.clearDbCache_();
    assert.strictEqual(bad.c.api.bounceCheck_(), 0);
    assert.strictEqual(seenIds(bad.c), 0);
    sh.setName('NOTIFICATIONS'); bad.c.api.clearDbCache_();
    assert.strictEqual(bad.c.api.bounceCheck_(), 3);
  });

  t('I532', 'BL51: không báo khi địa chỉ không có trong MAIL_LOG, quá 7 ngày, không có tiêu đề X-Failed-Recipients, thư báo chậm giao; BOUNCE_CHECK = FALSE không hỏi Gmail', () => {
    const c = mk('2026-10-01 10:00'), { api, env } = c;
    send(c, 'cu@student.test', 'Thư cũ');
    c.at('2026-10-12 10:00'); send(c, 'moi@student.test', 'Thư mới');
    env.state.activeUserEmail = ADMIN;
    inbox(c, [bounce('a', 'cu@student.test'), bounce('b', null), bounce('c', 'moi@student.test', 'Delivery Status Notification (Delay)'), bounce('d', 'nguoila@khac.test')]);
    api.dailyJob();
    assert.strictEqual(bounced(c).length, 0);
    inbox(c, [bounce('e', 'moi@student.test')]);
    setCfg(api, 'BOUNCE_CHECK', 'FALSE');
    env.state.gmailCalls = [];
    api.dailyJob();
    assert.deepStrictEqual([bounced(c).length, env.state.gmailCalls.length], [0, 0]);
    setCfg(api, 'BOUNCE_CHECK', 'TRUE');
    api.dailyJob();
    assert.strictEqual(bounced(c).length, 1);
    // Sổ thư đã xét: giữ tối đa 200 mục trong 7 ngày (Script Property tối đa 9 KB).
    const now = Date.parse('2026-10-12T00:00:00Z'), seen = {};
    for (let i = 0; i < 300; i++) seen['id' + i] = now - i;
    seen.old = now - 8 * 86400000;
    const kept = api.bounceSeenKeep_(seen, now);
    assert.deepStrictEqual([Object.keys(kept).length, 'id0' in kept, 'id299' in kept, 'old' in kept], [200, true, false, false]);
  });

  t('I533', 'BL51: thiếu quyền đọc thư, chưa bật dịch vụ Gmail, một thư đọc lỗi: job vẫn xong, không ném, không email lỗi; menu 2 nhắc một dòng', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    send(c, 'sai@student.test', 'Thư');
    inbox(c, [bounce('m1', 'sai@student.test')]);
    env.state.activeUserEmail = ADMIN;
    const mails = env.state.mails.length;
    env.state.gmailNoReadPermission = true;
    assert.ok(api.dailyJob());
    assert.deepStrictEqual([bounced(c).length, env.state.mails.length], [0, mails], 'không báo, không email lỗi');
    const warn = (a) => a.testSystem().warnings.filter(w => /thư bị trả về/.test(w));
    assert.strictEqual(warn(api).length, 1);
    assert.ok(/insufficient authentication scopes/.test(warn(api)[0]), warn(api)[0]);
    env.state.gmailNoReadPermission = false;
    assert.strictEqual(warn(api).length, 0);
    assert.ok(api.testSystem().lines.some(l => /^ĐẠT .*thư bị trả về/.test(l)));
    const real = env.globals.Gmail; env.globals.Gmail = undefined;
    const off = attach(env); env.globals.Gmail = real;
    assert.ok(off.dailyJob());
    assert.strictEqual(warn(off).length, 1);
    assert.ok(/chưa bật dịch vụ Gmail/.test(warn(off)[0]), warn(off)[0]);
    assert.strictEqual(bounced(c).length, 0);
    inbox(c, [bounce('m0', 'sai@student.test'), bounce('m1', 'sai@student.test')]);
    env.state.gmailBroken = 'm0';
    api.dailyJob();
    assert.strictEqual(bounced(c).length, 1, 'thư lỗi bị bỏ qua, thư kia vẫn báo');
    env.state.gmailBroken = null;
    api.dailyJob();
    assert.strictEqual(bounced(c).length, 2, 'thư đọc lỗi lần trước được xét lại');
  });

  t('I534', 'BL51: quyền gmail.readonly và dịch vụ Gmail v1 có trong appsscript.json; MAIL_BOUNCED có nhóm email tổng hợp, tên ở trang quản trị (luật 62); dịch vụ Gmail chỉ gọi ở MailTransport.gs', () => {
    const m = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'appsscript.json'), 'utf8'));
    assert.ok(m.oauthScopes.indexOf('https://www.googleapis.com/auth/gmail.readonly') !== -1);
    assert.deepStrictEqual(m.dependencies.enabledAdvancedServices.filter(s => s.userSymbol === 'Gmail'), [{ userSymbol: 'Gmail', serviceId: 'gmail', version: 'v1' }]);
    const { api } = load({ props: {} });
    assert.ok(api.DIGEST_IMPORTANT_EVENTS_.indexOf('MAIL_BOUNCED') !== -1);
    assert.strictEqual(api.DIGEST_GROUPS_.filter(g => g[1].indexOf('MAIL_BOUNCED') !== -1).length, 1);
    assert.ok(api.DEFAULT_CONTENT_['ad.ev.MAIL_BOUNCED']);
  });

  t('I535', 'BL159, BL161: hạn đệm đưa vào CacheService không vượt 21600 giây (mock ném lỗi nếu vượt) và đúng cấu hình: danh sách giờ trống 300 giây', () => {
    const c = mk('2026-10-12 10:00'), { env } = c;
    gridNow(c, '2026-10-12');
    const key = Object.keys(env.state.cacheExp).filter(k => /^slots3_/.test(k));
    assert.strictEqual(key.length, 1);
    const left = (env.state.cacheExp[key[0]].exp - Date.now()) / 1000;
    assert.ok(left > 290 && left <= 300, String(left));
  });
};
