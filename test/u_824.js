/**
 * u_824.js · Test bản 8.2.4 (I480 trở đi): tách họ tên, số tutor trống, bốn tuần lịch dạy, kháng cáo buổi Hoàn thành.
 * Được integration.js gọi: require('./u_824')(t).
 */
'use strict';
const assert = require('assert');
const { mk, K } = require('./scenarios');
const login = (api, uid) => api.apiExchangeToken(api.withLock_(() => api.createLoginLinkInLock_(api.userById_(uid))).match(/t=([a-f0-9]{64})/)[1]).data.sessionToken;
const sheetOf = (c, tab) => c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName(tab);
const colOf = (c, tab, col) => c.api.SCHEMA[tab].cols.indexOf(col) + 1;
const cellOf = (c, tab, row, col) => sheetOf(c, tab).getRange(row, colOf(c, tab, col));

/** Tính công thức ho, ten đúng nghĩa Sheets (TO_TEXT, INDEX cột ROW, REGEXREPLACE thay mọi chỗ khớp, REGEXEXTRACT, TRIM gộp khoảng trắng). */
function calc(formula, name) {
  const F = {
    TRIM: x => x.replace(/ +/g, ' ').replace(/^ | $/g, ''), TO_TEXT: x => String(x), INDEX: () => name,
    REGEXREPLACE: (x, re, to) => x.replace(new RegExp(re, 'g'), to),
    REGEXEXTRACT: (x, re) => { const m = x.match(new RegExp(re)); if (!m) throw new Error('#N/A'); return m[0]; }
  };
  let s = formula.slice(1), i = 0;
  const parse = () => {
    if (s[i] === '"') { const j = s.indexOf('"', i + 1), v = s.slice(i + 1, j); i = j + 1; return () => v; }
    const m = /^[$A-Z_:]+/.exec(s.slice(i)); i += m[0].length;
    if (s[i] !== '(') return () => m[0];
    i++; const args = [];
    while (s[i] !== ')') { args.push(parse()); if (s[i] === ',') i++; }
    i++;
    if (m[0] === 'IFERROR') return () => { try { return args[0](); } catch (e) { return args[1](); } };
    if (m[0] === 'ROW') return () => 1;
    return () => F[m[0]](...args.map(a => a()));
  };
  const run = parse(); assert.strictEqual(i, s.length, 'đọc hết công thức');
  return run();
}

module.exports = (t) => {
  t('I480', '8.2.4: tách họ và tên: học viên tên ở cuối, tutor tên ở đầu; bỏ mã lớp, ngoặc, số cuối; công thức trong Sheets cho cùng kết quả với hàm', () => {
    const { api } = mk();
    const table = [
      ['STUDENT', 'Nguyễn Hoài An', 'Nguyễn Hoài', 'An'], ['STUDENT', 'K7_Trần Thu  Hà ', 'Trần Thu', 'Hà'], ['STUDENT', 'A1-S13_Lê Bảo', 'Lê', 'Bảo'],
      ['STUDENT', 'Ỷ Linh (Linda)', 'Ỷ', 'Linh'], ['STUDENT', 'Phạm Minh Đức 2', 'Phạm Minh', 'Đức'], ['STUDENT', 'Dung', '', 'Dung'], ['STUDENT', '123', '', ''], ['STUDENT', '', '', ''],
      ['TUTOR', 'Siriporn Chaiyasit', 'Chaiyasit', 'Siriporn'], ['TUTOR', 'Karn', '', 'Karn'], ['TUTOR', 'Anong Na Ayutthaya', 'Na Ayutthaya', 'Anong']
    ];
    table.forEach(([role, name, ho, ten]) => {
      assert.deepStrictEqual(Object.assign({}, api.nameParts_(name, role)), role === 'TUTOR' ? { ten, ho } : { ho, ten }, name);
      assert.deepStrictEqual([calc(api.nameFormula_('ho', role, 'D'), name), calc(api.nameFormula_('ten', role, 'D'), name)], [ho, ten], 'công thức: ' + name);
    });
  });

  t('I481', '8.2.4: menu 1 điền công thức ho, ten cho mọi tutor, học viên; người mới có ngay khi sửa tay hoặc ở job; ô admin gõ đè được giữ và lưới xếp theo ô đó; chạy lại không ghi thêm', () => {
    const c = mk(), { api } = c;
    const fx = (row, col) => cellOf(c, 'USERS', row, col).getFormulas()[0][0], rowOf = id => c.row('USERS', id)._row;
    const n = api.withLock_(api.fillNamesInLock_);
    assert.ok(n >= 2 * 12, 'số ô: ' + n);
    assert.ok(/REGEXEXTRACT/.test(fx(rowOf('S003'), 'ten')) && /\^\[\^ \]\+/.test(fx(rowOf('T001'), 'ten')) && !fx(rowOf('A01'), 'ten'), 'tutor, học viên có; admin không');
    assert.strictEqual(api.withLock_(api.fillNamesInLock_), 0, 'chạy lại không ghi');
    const cell = cellOf(c, 'USERS', rowOf('S003'), 'ten'); cell.setValue('Zoe'); api.clearDbCache_();
    c.putRows('USERS', [{ user_id: 'S950', role: 'STUDENT', name: 'Đỗ Kim Ngân', email: 's950@x.test', status: 'ACTIVE' }]); api.clearDbCache_();
    const e = cellOf(c, 'USERS', rowOf('S950'), 'name');
    api.onEditInstallable({ range: e, value: 'Đỗ Kim Ngân', user: { getEmail: () => 'admin.karn@gmail.com' } });
    assert.ok(/REGEXEXTRACT/.test(fx(rowOf('S950'), 'ten')), 'sửa tên: có công thức ngay');
    assert.deepStrictEqual([String(cell.getValue()), fx(rowOf('S003'), 'ten')], ['Zoe', ''], 'chữ admin gõ đè được giữ');
    api.clearDbCache_();
    const people = api.apiAdminPeople(login(api, 'A01')).data.students;
    assert.strictEqual(people.find(x => x.id === 'S003').given, 'Zoe');
    assert.strictEqual(people.find(x => x.id === 'S950').given, 'Ngân');
    // Soát F1: dòng có ô ten đã gõ, ô ho trống: chỉ ô trống được ghi.
    c.putRows('USERS', [{ user_id: 'S951', role: 'STUDENT', name: 'Lý Thu Cúc', email: 's951@x.test', status: 'ACTIVE' }]); api.clearDbCache_();
    const late = cellOf(c, 'USERS', rowOf('S951'), 'ten');
    const sh = sheetOf(c, 'USERS');
    c.env.state.spreadsheets.DB_STAGING_TEST.sheets.USERS.values[rowOf('S951') - 1][colOf(c, 'USERS', 'ten') - 1] = 'Cúc Hoa';
    api.withLock_(api.fillNamesInLock_);
    assert.deepStrictEqual([String(late.getValue()), /REGEX/.test(fx(rowOf('S951'), 'ho'))], ['Cúc Hoa', true], 'chỉ ghi ô trống');
    assert.ok(!api.nameColsEdited_(sh, cellOf(c, 'USERS', 3, 'phone')) && api.nameColsEdited_(sh, cellOf(c, 'USERS', 3, 'name')), 'sửa cột khác thì không điền');
  });

  t('I485', '8.2.4 soát F1: admin gõ tên gọi trong lúc hệ thống đang điền (sau lần đọc đầu, trước lần ghi): chữ của admin còn nguyên, người khác vẫn được điền', () => {
    const c = mk(), { api } = c, SA = c.env.globals.SpreadsheetApp, open = SA.openById, col = colOf(c, 'USERS', 'ten');
    c.putRows('USERS', [{ user_id: 'S950', role: 'STUDENT', name: 'Đỗ Kim Ngân', email: 's950@x.test', status: 'ACTIVE' }]); api.clearDbCache_();
    const row = c.row('USERS', 'S950')._row; let hook = 0;
    SA.openById = function () {
      const ss = open.apply(this, arguments), get = ss.getSheetByName;
      return Object.assign({}, ss, { getSheetByName(n) {
        const sh = get.call(ss, n); if (n !== 'USERS' || !sh) return sh;
        return Object.assign({}, sh, { getRange(r, k, h, w) {
          const rg = sh.getRange(r, k, h, w); if (k !== col || !(h > 3)) return rg;
          return Object.assign({}, rg, { getValues() { const v = rg.getValues(); if (!hook++) sh.getRange(row, col).setValue('Kim'); return v; } });
        } });
      } });
    };
    try { api.withLock_(api.fillNamesInLock_); } finally { SA.openById = open; }
    assert.ok(hook > 0, 'đã chen vào giữa');
    assert.strictEqual(String(cellOf(c, 'USERS', row, 'ten').getValue()), 'Kim');
    api.withLock_(api.fillNamesInLock_);
    assert.ok(c.rows('USERS').filter(u => u.role === 'STUDENT' && u.user_id !== 'S950').every(u => cellOf(c, 'USERS', u._row, 'ten').getFormulas()[0][0]), 'người khác được điền ở lượt sau');
  });

  t('I482', '8.2.4: mỗi khung giờ có số tutor còn trống; có người đặt thì giảm một, hết thì mất khung giờ; trang đặt thay cùng số; không lộ tên tutor cho học viên', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, st = login(api, 'S003'), date = K(14, 10);
    const all = c.rows('USERS').filter(u => u.role === 'TUTOR' && u.status === 'ACTIVE').map(u => u.user_id).slice(0, 2);
    c.onlyOpen(date, '19:00', all);
    const free = () => { api.clearDbCache_(); const d = api.apiStudentSlots(st, date, 1).data[0], i = d ? d.slots.indexOf('19:00') : -1; if (d) assert.strictEqual(d.free.length, d.slots.length); return i === -1 ? 0 : d.free[i]; };
    const admin = () => { const d = api.apiAdminSlots(login(api, 'A01'), 'S008', date, 1).data[0], s = d && d.slots.find(x => x.slot === '19:00'); return s ? s.tutors.length : 0; };
    assert.deepStrictEqual([free(), admin()], [2, 2]);
    assert.ok(c.book('S005', [[date, '19:00']])[0].ok);
    assert.deepStrictEqual([free(), admin()], [1, 1], 'đặt một buổi: giảm một');
    assert.ok(c.book('S007', [[date, '19:00']])[0].ok);
    assert.deepStrictEqual([free(), admin()], [0, 0], 'hết tutor: không còn khung giờ');
    const names = c.rows('USERS').filter(u => u.role === 'TUTOR').map(u => u.name), text = JSON.stringify(api.apiStudentSlots(st, K(12, 10), 14).data);
    assert.ok(names.every(x => text.indexOf('"' + x + '"') === -1) && !/T00\d/.test(text), 'không lộ tutor');
  });

  t('I483', '8.2.4: lịch dạy của tutor ở trang quản trị: để trống thì từ thứ Hai tuần trước, đủ bốn tuần, có mốc tuần này; giờ đã qua hiện nhưng không sửa được', () => {
    const c = mk('2026-10-14 10:00'), { api } = c, at = login(api, 'A01');
    const d = api.apiAdminTutorSlots(at, 'T001', '', 0).data;
    assert.deepStrictEqual([d.from, d.week, d.days], [K(5, 10), K(12, 10), 28]);
    assert.strictEqual(api.apiAdminSetTutorSlots(at, 'T001', [{ date: K(6, 10), slot: '10:00', open: true }], 'rid_483_0001').data[0].ok, false);
  });

  t('I484', '8.2.4: kháng cáo buổi tutor ghi Hoàn thành: một nút duy nhất, xác nhận hai bước, mở xem xét, tạm giữ lương, thành việc của admin; quá hạn hay kết quả do admin ghi thì không', () => {
    const c = mk('2026-10-12 10:00'), { api } = c, date = K(13, 10);
    c.onlyOpen(date, '19:00', ['T001']);
    const id = c.book('S003', [[date, '19:00']])[0].bookingId, st = login(api, 'S003'), tt = login(api, 'T001');
    c.at('2026-10-13 20:00');
    assert.ok(api.apiTutorSubmitResult(tt, id, 'COMPLETED', false, 'rid_484_0001').ok);
    const mine = () => { api.clearDbCache_(); return api.apiStudentHome(st).data.history.find(x => x.bookingId === id); };
    assert.deepStrictEqual(mine().canReport, ['APPEAL']);
    assert.strictEqual(api.apiStudentReport(st, id, 'APPEAL', false, 'rid_484_0002').reason, 'NEED_CONFIRM');
    assert.ok(api.apiStudentReport(st, id, 'APPEAL', true, 'rid_484_0003').ok);
    const b = c.row('BOOKINGS', id);
    assert.deepStrictEqual([b.status, b.dispute, b.student_report, b.tutor_claim], ['COMPLETED', 'OPEN', 'APPEAL', 'COMPLETED']);
    assert.strictEqual(api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === id).paid, false, 'tạm giữ lương');
    assert.deepStrictEqual(api.adminPendingTasks_(api.getNow_()).filter(x => !x.notif).map(x => x.kind), ['DISPUTE']);
    assert.deepStrictEqual(mine().canReport, [], 'một buổi báo một lần');
    assert.strictEqual(c.rows('NOTIFICATIONS').filter(n => n.event === 'STUDENT_APPEAL' && n.entity_id === id).length, 1);
  });
};
