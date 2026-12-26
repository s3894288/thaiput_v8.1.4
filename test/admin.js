/**
 * admin.js · Test trang quản trị 8.1.11 (AdminWeb.gs, AdminApi.gs). Được integration.js gọi: require('./admin')(t).
 * Lịch mặc định: thứ Hai 12/10/2026; "bây giờ" của phần thao tác là thứ Tư 14/10 20:10.
 */
'use strict';
const assert = require('assert');
const { mk } = require('./scenarios');

const ADMIN = 'admin.karn@gmail.com';
const NOW = '2026-10-14 20:10';

function token(c, uid) {
  const url = c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_(uid)));
  const r = c.api.apiExchangeToken(url.match(/[?&]t=([a-f0-9]{64})/)[1]);
  assert.ok(r.ok, 'đăng nhập ' + uid);
  return r.data.sessionToken;
}

/** Một buổi mỗi loại: đã qua chưa kết quả (w), đã xong (done), kỹ thuật (tech), Không hoàn thành (nc), sắp tới (up), sắp tới có xin huỷ (cancel), giờ trống xin huỷ (empty). */
function fixture() {
  const c = mk('2026-10-12 10:00'), api = c.api, ids = {};
  api.withLock_(() => { const t = api.table_('USERS'); t.all().filter(u => u.role === 'TUTOR').forEach(u => t.update(u, { rate_vnd: 150000 })); });
  const book = (sid, d, slot) => { const r = c.book(sid, [[d, slot]])[0]; assert.ok(r.ok, sid + ' ' + d + ' ' + slot + ' ' + r.reason); return r.bookingId; };
  c.at('2026-10-12 10:00');
  ids.w = book('S003', '2026-10-13', '19:00'); ids.done = book('S005', '2026-10-13', '19:00'); ids.tech = book('S004', '2026-10-13', '20:00');
  ids.nc = book('S007', '2026-10-13', '21:00'); ids.up = book('S003', '2026-10-15', '19:00'); ids.cancel = book('S005', '2026-10-16', '19:00');
  c.at(NOW);
  assert.ok(api.adminSetResult_(ids.done, ADMIN, 'COMPLETED').ok);
  assert.ok(api.adminSetResult_(ids.tech, ADMIN, 'TECH_ISSUE').ok);
  api.withLock_(() => { const t = api.table_('BOOKINGS'); t.update(t.byId(ids.nc), { status: 'NOT_COMPLETED', result_at: api.getNow_() }); });
  const b = c.row('BOOKINGS', ids.cancel);
  ids.cancelTutor = b.tutor_id;
  c.setSlot(b.tutor_id, '2026-10-16', '19:00', 'CANCEL_PENDING');
  c.setSlot('T001', '2026-10-17', '20:00', 'CANCEL_PENDING');
  const av = (tid, dk, slot) => c.rows('AVAILABILITY').find(a => a.tutor_id === tid && api.dateKey_(a.date) === dk && a.slot === slot).avail_id;
  ids.av = av(b.tutor_id, '2026-10-16', '19:00'); ids.avEmpty = av('T001', '2026-10-17', '20:00');
  c.ids = ids;
  return c;
}

/** Làm như admin chọn trong dropdown của Sheets: ghi ô (và ô ghi chú nếu có) rồi gọi trigger onEdit. */
function inSheets(c, tab, id, col, value, note) {
  const api = c.api;
  api.clearDbCache_();
  api.withLock_(() => { const t = api.table_(tab), row = t.byId(id), patch = {}; patch[col] = value; if (note !== undefined) patch.admin_note = note; t.update(row, patch); });
  api.clearDbCache_();
  const t = api.table_(tab), row = t.byId(id), sheet = api.dbSpreadsheet_().getSheetByName(tab);
  const head = sheet.getDataRange().getValues()[0];
  return api.onEditInstallable({ range: sheet.getRange(row._row, head.indexOf(col) + 1), value, user: { getEmail: () => ADMIN } }) || null;
}

/** Ảnh chụp dữ liệu sau thao tác (bỏ mã tự sinh và dòng SHEET_EDIT của việc sửa tay). */
function snapshot(c) {
  const clean = (v) => v instanceof Date ? v.toISOString() : v;
  const rows = (tab, skip) => c.rows(tab).map(r => { const o = {}; Object.keys(r).sort().forEach(k => { if (k !== '_row' && skip.indexOf(k) === -1) o[k] = clean(r[k]); }); return JSON.stringify(o); });
  return {
    bookings: rows('BOOKINGS', ['event_id', 'request_id']),
    availability: rows('AVAILABILITY', []),
    packages: rows('STUDENT_PACKAGES', []),
    notifications: rows('NOTIFICATIONS', ['notif_id']).sort(),
    log: c.rows('ACTIVITY_LOG').filter(l => ['SHEET_EDIT', 'LOGIN', 'LOGIN_LINK', 'SESSION_NEW'].indexOf(l.action) === -1 && !/LOGIN|LINK|FORBIDDEN/.test(l.action)).map(l => [l.actor, l.action, l.entity, l.entity_id, l.detail].join('|')).sort(),
    mails: c.env.state.mails.filter(m => !/đăng nhập|sign in|login/i.test(m.subject)).map(m => m.to + ' | ' + m.subject).sort()
  };
}

module.exports = function (t) {
  t('I330', '8.1.11 U2: mỗi thao tác trên web cho kết quả y hệt chọn trong dropdown Sheets (buổi, giờ dạy, gói, thông báo, nhật ký, email): kết quả buổi, vắng tutor hai bước, 3 lỗi kỹ thuật, giữ nguyên, đổi tutor tự chọn và chỉ định, 4 quyết định xin huỷ, giờ trống', () => {
    const probe = fixture();
    const sheetValue = (kind, key) => probe.api.adminSheetValue_(kind, key);
    const want = { COMPLETE: 'Hoàn thành (admin chọn)', ABSENT_STUDENT: 'Vắng học viên (admin chọn)', TECH: 'Vấn đề kỹ thuật (admin chọn)', ABSENT_TUTOR: 'Vắng tutor', REASSIGN: 'Đổi tutor', MARK_DONE: 'Đã xử lý (giữ nguyên)',
      FAULT_TUTOR: 'Không tính lương buổi kỹ thuật', FAULT_STUDENT: 'Tính lương buổi kỹ thuật', FAULT_OBJECTIVE: 'Lỗi khách quan: tính lương và bù' };
    Object.keys(want).forEach(k => assert.strictEqual(sheetValue('booking', k), want[k], k));
    assert.deepStrictEqual(['AUTO', 'ASSIGN', 'CANCEL', 'REJECT'].map(k => sheetValue('cancel', k)), ['Duyệt, tự chọn tutor thay', 'Duyệt, chỉ định tutor thay', 'Duyệt, huỷ buổi', 'Từ chối']);

    // [tên, loại, mã trong ids, lựa chọn, có chọn tutor, số lần]
    const cases = [
      ['complete', 'booking', 'w', 'COMPLETE'], ['student absent', 'booking', 'w', 'ABSENT_STUDENT'], ['tech', 'booking', 'w', 'TECH'], ['tutor absent', 'booking', 'w', 'ABSENT_TUTOR'],
      ['tutor absent over result', 'booking', 'done', 'ABSENT_TUTOR'], ['student absent over result', 'booking', 'done', 'ABSENT_STUDENT'], ['tech over result', 'booking', 'done', 'TECH'], ['complete over tech result', 'booking', 'tech', 'COMPLETE'], ['fault tutor', 'booking', 'tech', 'FAULT_TUTOR'], ['fault student', 'booking', 'tech', 'FAULT_STUDENT'],
      ['fault objective', 'booking', 'tech', 'FAULT_OBJECTIVE'], ['mark done', 'booking', 'nc', 'MARK_DONE'], ['nc complete', 'booking', 'nc', 'COMPLETE'],
      ['reassign auto', 'booking', 'up', 'REASSIGN'], ['reassign pick', 'booking', 'up', 'REASSIGN', true],
      ['cancel auto', 'cancel', 'av', 'AUTO'], ['cancel assign', 'cancel', 'av', 'ASSIGN', true], ['cancel lesson', 'cancel', 'av', 'CANCEL'], ['cancel reject', 'cancel', 'av', 'REJECT'],
      ['empty slot approve', 'cancel', 'avEmpty', 'AUTO'], ['empty slot reject', 'cancel', 'avEmpty', 'REJECT']
    ];
    cases.forEach(([name, kind, key, choice, pick]) => {
      const web = fixture(), sheet = fixture(), id = web.ids[key];
      assert.strictEqual(sheet.ids[key], id, name);
      const admin = token(web, 'A01'); token(sheet, 'A01');
      const info = web.api.apiAdminActionInfo(admin, kind, id);
      assert.ok(info.ok, name + ' ' + JSON.stringify(info));
      assert.ok(info.data.choices.some(x => x.key === choice), name + ': ' + info.data.choices.map(x => x.key).join());
      const tutor = pick ? info.data.tutors[info.data.tutors.length - 1].id : '';
      if (pick) assert.ok(info.data.tutors.length >= 2, name + ': cần nhiều tutor trống để chỉ định khác tự chọn');
      const tab = kind === 'cancel' ? 'AVAILABILITY' : 'BOOKINGS', col = kind === 'cancel' ? 'admin_decision' : 'admin_action';
      const note = choice === 'ASSIGN' ? tutor : choice === 'REASSIGN' ? tutor : undefined;
      const twice = / over .*result$/.test(name), was = (web.row('BOOKINGS', id) || {}).status;
      let w = web.api.apiAdminAct(admin, kind, id, choice, tutor, info.data.state, '', 'r_' + name.replace(/\W/g, '') + '_0001');
      let s = inSheets(sheet, tab, id, col, sheetValue(kind, choice), note);
      if (twice) {
        assert.strictEqual(w.reason, 'NEED_CONFIRM', JSON.stringify(w));
        assert.strictEqual(web.row('BOOKINGS', id).status, was, 'bước một chưa đổi gì');
        w = web.api.apiAdminAct(admin, kind, id, choice, tutor, info.data.state, '', 'r_second_000001');
        s = inSheets(sheet, tab, id, col, sheetValue(kind, choice), note);
      }
      assert.ok(w.ok, name + ': web ' + JSON.stringify(w));
      assert.ok(s && s.ok, name + ': sheets ' + JSON.stringify(s));
      const a = snapshot(web), b = snapshot(sheet);
      Object.keys(a).forEach(k => assert.deepStrictEqual(a[k], b[k], name + ': ' + k));
    });
  });

  t('I331', '8.1.11 U2: hậu quả ghi trong hộp xác nhận đúng với việc thật (lương, trừ lượt, bù, email); lựa chọn theo đúng trạng thái; tutor bị khoá danh sách không có', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01');
    const info = (kind, key) => api.apiAdminActionInfo(admin, kind, c.ids[key]).data;
    const keys = (kind, key) => info(kind, key).choices.map(x => x.key).join();
    assert.strictEqual(keys('booking', 'w'), 'COMPLETE,ABSENT_STUDENT,TECH,ABSENT_TUTOR');
    assert.strictEqual(keys('booking', 'done'), 'ABSENT_STUDENT,TECH,ABSENT_TUTOR');
    assert.strictEqual(keys('booking', 'tech'), 'FAULT_TUTOR,FAULT_STUDENT,FAULT_OBJECTIVE,COMPLETE,ABSENT_STUDENT,ABSENT_TUTOR');
    assert.strictEqual(keys('booking', 'nc'), 'COMPLETE,ABSENT_STUDENT,TECH,ABSENT_TUTOR,MARK_DONE');
    assert.strictEqual(keys('booking', 'up'), 'REASSIGN');
    assert.strictEqual(keys('cancel', 'av'), 'AUTO,ASSIGN,CANCEL,REJECT');
    assert.strictEqual(keys('cancel', 'avEmpty'), 'AUTO,REJECT');
    const out = (kind, key, choice) => info(kind, key).choices.find(x => x.key === choice).out;
    const pick = (o) => [o.paid, o.amount, o.deducts, o.comp];
    assert.deepStrictEqual(pick(out('booking', 'w', 'COMPLETE')), [true, 150000, true, false]);
    assert.deepStrictEqual(pick(out('booking', 'w', 'ABSENT_STUDENT')), [true, 150000, true, false]);
    assert.deepStrictEqual(pick(out('booking', 'w', 'TECH')), [false, 0, false, true]);
    assert.deepStrictEqual(pick(out('booking', 'w', 'ABSENT_TUTOR')), [false, 0, false, true]);
    assert.deepStrictEqual(pick(out('booking', 'tech', 'FAULT_TUTOR')), [false, 0, false, true]);
    assert.deepStrictEqual(pick(out('booking', 'tech', 'FAULT_STUDENT')), [true, 150000, true, false]);
    assert.deepStrictEqual(pick(out('booking', 'tech', 'FAULT_OBJECTIVE')), [true, 150000, false, true]);
    const over = info('booking', 'done').choices.find(x => x.key === 'ABSENT_TUTOR');
    assert.ok(over.overwrite && over.out.wasPaid && !over.out.paid, 'ghi đè kết quả: mất lương');
    assert.deepStrictEqual(info('cancel', 'av').choices.map(x => x.mail), ['reassign', 'reassign', 'cancel_lesson', 'tutor']);
    // Danh sách tutor trống: không có tutor đang dạy, không có người bận giờ đó
    const up = info('booking', 'up'), cur = c.row('BOOKINGS', c.ids.up).tutor_id;
    assert.ok(up.tutors.length && up.tutors.every(x => x.id !== cur));
    // Không còn ai trống: đổi tutor nói rõ là huỷ buổi, và đúng là huỷ
    ['T001', 'T002', 'T003', 'T004'].filter(x => x !== cur).forEach(x => c.setSlot(x, '2026-10-15', '19:00', 'CANCELLED'));
    const none = info('booking', 'up');
    assert.deepStrictEqual([none.tutors.length, none.choices[0].mail, none.choices[0].out.comp, none.choices[0].out.deducts], [0, 'cancel_lesson', true, false]);
    assert.ok(api.apiAdminAct(admin, 'booking', c.ids.up, 'REASSIGN', '', none.state, '', 'r_none_00000001').ok);
    assert.strictEqual(c.row('BOOKINGS', c.ids.up).status, 'CANCELLED_TUTOR');
  });

  t('I374', '8.1.14: admin đổi lại kết quả đã có, mọi chiều: lương, lượt, ngày bù, hạn gói bằng đúng như ghi thẳng kết quả cuối; phải xác nhận lần hai đúng lựa chọn đó; tutor không ghi đè được; báo khi gói vượt lượt; báo cáo lương ghi kết quả trước đó', () => {
    const RES = { COMPLETE: 'COMPLETED', ABSENT_STUDENT: 'STUDENT_ABSENT', TECH: 'TECH_ISSUE', ABSENT_TUTOR: 'TUTOR_ABSENT' };
    // Hai buổi: buổi đầu Hoàn thành (khoá ngày bắt đầu gói) rồi buổi x là buổi bị đổi kết quả.
    // first: đổi kết quả của chính buổi ĐẦU (buổi chốt ngày bắt đầu gói), buổi sau đã Hoàn thành; sid: gói Học thử (S001), gói 2 tuần (S002).
    const variant = { sid: 'S003', first: false };
    const env = () => {
      const c = mk('2026-10-12 10:00'), api = c.api;
      api.withLock_(() => { const u = api.table_('USERS'); u.all().filter(x => x.role === 'TUTOR').forEach(x => u.update(x, { rate_vnd: 150000 })); });
      const r = c.book(variant.sid, [['2026-10-13', '19:00'], ['2026-10-14', '19:00']]); assert.ok(r.every(x => x.ok));
      c.x = r[variant.first ? 0 : 1].bookingId; c.at('2026-10-14 20:10');
      assert.ok(api.adminSetResult_(r[variant.first ? 1 : 0].bookingId, ADMIN, 'COMPLETED').ok); api.clearDbCache_();
      c.admin = token(c, 'A01');
      c.info = () => { api.clearDbCache_(); return api.apiAdminActionInfo(c.admin, 'booking', c.x).data; };
      c.n = 0; c.act = (k) => { const i = c.info(); return api.apiAdminAct(c.admin, 'booking', c.x, k, '', i.state, '', 'r_re_' + String(++c.n).padStart(12, '0')); };
      c.go = (k) => { let a = c.act(k); if (a.reason === 'NEED_CONFIRM') a = c.act(k); assert.ok(a.ok, k + ' ' + JSON.stringify(a)); api.clearDbCache_(); };
      c.view = () => { api.clearDbCache_(); const b = c.row('BOOKINGS', c.x), p = c.rows('STUDENT_PACKAGES').find(s => s.sp_id === b.sp_id);
        return JSON.stringify({ s: b.status, pay: api.payUnits_(b, api.cfgList_('PAYROLL_STATUSES')), ded: api.bookingDeducts_(b), comp: Number(b.comp_days || 0), start: api.dateKey_(p.start_date), end: api.dateKey_(p.end_date), days: Number(p.comp_days || 0), st: p.status, fault: b.status === 'TECH_ISSUE' ? api.techFault_(b) : '' }); };
      return c;
    };
    const paths = { COMPLETE: ['COMPLETE'], ABSENT_STUDENT: ['ABSENT_STUDENT'], ABSENT_TUTOR: ['ABSENT_TUTOR'], TECH: ['TECH'], TECH_T: ['TECH', 'FAULT_TUTOR'], TECH_S: ['TECH', 'FAULT_STUDENT'], TECH_O: ['TECH', 'FAULT_OBJECTIVE'] };
    let direct;
    [['S003', false], ['S001', true], ['S002', true]].forEach(([sid, first]) => { variant.sid = sid; variant.first = first;
    direct = {}; Object.keys(paths).forEach(k => { const c = env(); paths[k].forEach(c.go); direct[k] = c.view(); });
    assert.ok(new Set(Object.values(direct)).size >= 5, 'các kết quả khác nhau thật');
    if (first) assert.notStrictEqual(JSON.parse(direct.ABSENT_TUTOR).start, JSON.parse(direct.COMPLETE).start, 'buổi đầu quyết định ngày bắt đầu'); else
    assert.ok(JSON.parse(direct.ABSENT_TUTOR).days > 0 && JSON.parse(direct.COMPLETE).days === 0);
    Object.keys(paths).forEach(from => { const c = env(); paths[from].forEach(c.go);
      Object.keys(paths).filter(to => RES[paths[to][0]] !== c.row('BOOKINGS', c.x).status).forEach(to => {
        const d = env(); paths[from].forEach(d.go);
        const o = d.info().choices.find(y => y.key === paths[to][0]).out;
        paths[to].forEach((k, i) => { d.go(k); if (!i) { const v = JSON.parse(d.view()); assert.deepStrictEqual([o.paid, o.deducts, o.comp], [v.pay > 0, v.ded, d.api.bookingCompensable_(d.row('BOOKINGS', d.x))], from + ' > ' + to + ' ' + sid + ': hộp xác nhận nói đúng'); } });
        assert.strictEqual(d.view(), direct[to], from + ' > ' + to + ' ' + sid);
        paths[from].forEach(k => d.go(k)); assert.strictEqual(d.view(), direct[from], from + ' > ' + to + ' ' + sid + ' > ' + from);
      });
    });
    });
    variant.sid = 'S003'; variant.first = false; direct = {}; direct.TECH = (() => { const d = env(); d.go('TECH'); return d.view(); })();
    // Lỗi khách quan, sang kết quả khác, rồi lại thành kỹ thuật: chờ chọn lỗi, không mang lương cũ theo. Dấu payroll_override TRUE có sẵn cũng vậy.
    ['COMPLETE', 'ABSENT_TUTOR'].forEach(mid => { const d = env(); ['TECH', 'FAULT_OBJECTIVE', mid].forEach(d.go);
      const m = d.row('BOOKINGS', d.x); assert.deepStrictEqual([m.tech_fault, m.tech_decided_at, m.payroll_override], ['', '', false], mid);
      d.go('TECH'); assert.strictEqual(d.view(), direct.TECH, mid); });
    const old = env(); old.go('COMPLETE'); old.api.withLock_(() => { const b = old.api.table_('BOOKINGS'); b.update(b.byId(old.x), { payroll_override: true }); }); old.go('TECH'); assert.strictEqual(old.view(), direct.TECH, 'dấu TRUE cũ');
    // Tutor ghi Vắng học viên; admin đổi. Lần một chỉ hỏi; lựa chọn khác không được coi là lần hai; quá 10 phút phải hỏi lại.
    const c = env(), api = c.api, tid = c.row('BOOKINGS', c.x).tutor_id, mail = api.userById_(tid).email;
    assert.ok(api.submitSessionResultFor_(tid, c.x, 'STUDENT_FAULT', mail, { confirm: true }).ok);
    assert.strictEqual(c.act('ABSENT_TUTOR').reason, 'NEED_CONFIRM');
    assert.strictEqual(c.act('COMPLETE').reason, 'NEED_CONFIRM', 'đổi ý sang lựa chọn khác thì hỏi lại');
    assert.ok(/tutor MẤT lương|tutor vẫn có lương/.test(c.row('BOOKINGS', c.x).admin_note), c.row('BOOKINGS', c.x).admin_note);
    c.at('2026-10-14 20:25'); assert.strictEqual(c.act('ABSENT_TUTOR').reason, 'NEED_CONFIRM', 'quá 10 phút');
    assert.strictEqual(c.row('BOOKINGS', c.x).status, 'STUDENT_ABSENT');
    assert.ok(c.act('ABSENT_TUTOR').ok); c.go('COMPLETE'); api.clearDbCache_();
    assert.strictEqual(api.submitSessionResultFor_(tid, c.x, 'STUDENT_FAULT', mail, { confirm: true }).ok, false, 'tutor không ghi đè kết quả admin đã chọn');
    const line = api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === c.x);
    assert.ok(line.paid && line.flags.indexOf('CHANGED') !== -1 && /trước đó là Vắng tutor \/ Lỗi kỹ thuật tutor/.test(line.reasonVi), line.reasonVi);
    assert.ok(c.rows('NOTIFICATIONS').some(n => n.event === 'ADMIN_RESULT' && /đổi kết quả từ Vắng tutor \/ Lỗi kỹ thuật tutor sang Hoàn thành/.test(n.message)));
    // Buổi chưa bắt đầu, buổi đã huỷ: không đổi được.
    api.withLock_(() => { const b = api.table_('BOOKINGS'); b.update(b.byId(c.x), { status: 'CANCELLED_LATE' }); }); api.clearDbCache_();
    assert.strictEqual(api.adminSetResult_(c.x, ADMIN, 'COMPLETED', { confirm: true }).reason, 'INVALID_INPUT');
    // Gói hết lượt vì học viên đã dùng lượt được trả: nói rõ trước khi đổi.
    const g = env(), sp = g.row('BOOKINGS', g.x).sp_id; g.go('ABSENT_TUTOR');
    assert.ok(!g.info().choices.find(y => y.key === 'COMPLETE').out.over);
    g.api.withLock_(() => { const p = g.api.table_('STUDENT_PACKAGES'); p.update(p.byId(sp), { sessions_total: 1 }); });
    assert.strictEqual(g.info().choices.find(y => y.key === 'COMPLETE').out.over, 1);
    assert.strictEqual(g.act('COMPLETE').reason, 'NEED_CONFIRM'); assert.ok(/VƯỢT 1 buổi/.test(g.row('BOOKINGS', g.x).admin_note));
  });

  t('I375', '8.1.14 (soát vòng 1): hộp xác nhận và admin_note nói đúng việc thật với ngày bù (rút, giữ vì đã đặt, chưa từng cộng), hạn gói, ngày bắt đầu đã chốt; lần xác nhận cũ hết hiệu lực khi buổi đã đổi; báo cáo nêu kết quả đầu tháng', () => {
    const env = (sid, first) => {
      const c = mk('2026-10-12 10:00'), api = c.api; let n = 0;
      const r = c.book(sid, [['2026-10-13', '19:00'], ['2026-10-17', '19:00']]); assert.ok(r.every(x => x.ok), JSON.stringify(r)); c.a = r[0].bookingId; c.b = r[1].bookingId;
      c.at('2026-10-13 20:10'); c.tk = {}; const adm = () => c.tk[c.day] || (c.tk[c.day] = token(c, 'A01'));
      c.info = (id) => { api.clearDbCache_(); return api.apiAdminActionInfo(adm(), 'booking', id).data; };
      c.act = (id, k) => { const i = c.info(id); return api.apiAdminAct(adm(), 'booking', id, k, '', i.state, '', 'r_f_' + String(++n).padStart(12, '0')); };
      c.go = (id, k) => { let x = c.act(id, k); if (x.reason === 'NEED_CONFIRM') x = c.act(id, k); assert.ok(x.ok, JSON.stringify(x)); api.clearDbCache_(); };
      c.out = (id, k) => c.info(id).choices.find(y => y.key === k).out;
      c.pkg = () => { api.clearDbCache_(); const p = c.rows('STUDENT_PACKAGES').find(s => s.sp_id === c.row('BOOKINGS', c.a).sp_id); return [p.start_date, p.end_date].map(d => d instanceof Date ? api.dateKey_(d) : ''); };
      c.note = (id) => c.row('BOOKINGS', id).admin_note;
      if (first) c.go(c.a, first);
      return c;
    };
    // So lời báo trước với việc thật.
    const change = (c, id, k) => { const f = c.out(id, k).facts, was = c.pkg(), days = Number(c.row('BOOKINGS', id).comp_days || 0); assert.strictEqual(c.act(id, k).reason, 'NEED_CONFIRM'); const note = c.note(id), sent = c.env.state.mails.length; assert.ok(c.act(id, k).ok); const now = c.pkg();
      const got = c.env.state.mails.slice(sent).filter(m => !/^\[(Cần xử lý|Action needed|Khẩn|Urgent)\]/.test(m.subject)).map(m => m.subject); assert.deepStrictEqual(got.map(q => (/cộng \d+ ngày/.test(q) ? 'comp' : /điều chỉnh/.test(q) ? 'dates' : q)), f.mail ? [f.mail] : [], 'nói đúng thư học viên nhận: ' + got.join(' | '));
      assert.deepStrictEqual([f.endFrom, f.endTo], was[1] === now[1] ? ['', ''] : [was[1], now[1]], 'hạn gói đúng việc thật');
      assert.strictEqual(f.back, days - Number(c.row('BOOKINGS', id).comp_days || 0) > 0 ? days : 0, 'ngày rút đúng việc thật'); return { f, note, now }; };
    // (1) rút
    let c = env('S001', 'COMPLETE'); c.at('2026-10-17 20:10'); c.go(c.b, 'ABSENT_STUDENT');
    let x = change(c, c.b, 'ABSENT_TUTOR'); assert.ok(x.f.endTo && /hạn gói .* thành /.test(x.note));
    x = change(c, c.b, 'COMPLETE'); assert.ok(x.f.back > 0 && /rút lại 3 ngày bù/.test(x.note), x.note);
    // (2) giữ vì học viên đã đặt vào ngày bù
    c = env('S001', 'COMPLETE'); c.at('2026-10-17 20:10'); c.go(c.b, 'ABSENT_TUTOR');
    const last = c.pkg()[1]; c.setSlot('T001', last, '19:00', 'OPEN'); c.api.clearDbCache_(); const bk = c.book('S001', [[last, '19:00']])[0]; assert.ok(bk.ok, JSON.stringify(bk));
    x = change(c, c.b, 'COMPLETE'); assert.deepStrictEqual([x.f.back, x.f.kept, x.f.blockers, x.now[1]], [0, 3, [bk.bookingId], last]); assert.ok(/GIỮ 3 ngày bù vì học viên đã đặt buổi BK/.test(x.note) && /VƯỢT 1 buổi/.test(x.note), x.note);
    // (3) chưa từng cộng
    c = env('S001', 'ABSENT_TUTOR'); x = change(c, c.a, 'COMPLETE'); assert.deepStrictEqual([x.f.back, x.f.kept], [0, 0]); assert.ok(/trước đó chưa cộng ngày nào/.test(x.note), x.note);
    // (4) buổi chốt ngày bắt đầu (anh Chris chốt 24/12): ngày bắt đầu dời như khi ghi đúng ngay từ đầu, cả hai chiều. Ngày như ví dụ trong hướng dẫn K6.
    const d = env('S002', 'ABSENT_TUTOR'); d.at('2026-10-17 20:10'); d.go(d.b, 'COMPLETE'); assert.deepStrictEqual(d.pkg(), ['2026-10-17', '2026-10-30']);
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'COMPLETE'); assert.deepStrictEqual(c.pkg(), ['2026-10-13', '2026-10-26']);
    const mails = () => c.env.state.mails.filter(m => /30\/10\/2026/.test(m.body + (m.htmlBody || '') + JSON.stringify(m))).length, m0 = mails();
    x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual([x.f.startFrom, x.f.startTo, x.f.startKept, x.now], ['2026-10-13', '2026-10-17', '', ['2026-10-17', '2026-10-30']]);
    assert.ok(/ngày bắt đầu gói dời từ 13\/10\/2026 sang 17\/10\/2026/.test(x.note), x.note); assert.ok(mails() > m0, 'học viên nhận thư hạn mới');
    x = change(c, c.a, 'COMPLETE'); assert.deepStrictEqual(x.now, ['2026-10-13', '2026-10-26'], 'đổi về thì trở lại như cũ');
    // Buổi duy nhất: gói trở về chưa bắt đầu, xoá mọi dấu đã chốt.
    c = mk('2026-10-12 10:00'); { const one = c.book('S002', [['2026-10-13', '19:00']])[0]; c.at('2026-10-13 20:10'); const A = c.api, go = (k) => { A.clearDbCache_(); const q = A.adminSetResult_(one.bookingId, ADMIN, k, { confirm: true }); assert.ok(q.ok, q.reason); A.clearDbCache_(); return c.rows('STUDENT_PACKAGES').find(p => p.sp_id === c.row('BOOKINGS', one.bookingId).sp_id); };
      assert.strictEqual(go('STUDENT_ABSENT').start_source, 'LOCKED'); assert.ok(A.adminMarkTutorAbsent_(one.bookingId, ADMIN, { confirm: true }).ok); A.clearDbCache_();
      let p = c.rows('STUDENT_PACKAGES').find(q => q.sp_id === c.row('BOOKINGS', one.bookingId).sp_id); assert.deepStrictEqual([p.status, p.start_date, p.end_date, p.start_date_locked, p.start_locked_at, p.start_booking_id, p.start_source].map(v => v === null ? '' : v), ['INACTIVE', '', '', '', '', '', '']);
      p = go('COMPLETED'); assert.deepStrictEqual([p.status, A.dateKey_(p.start_date), p.start_booking_id], ['ACTIVE', '2026-10-13', one.bookingId]);
      // Dữ liệu có sẵn: buổi mốc đã hết làm mốc từ trước bản này. Job và tính lại thường không được dời ngày của gói đang chạy.
      A.withLock_(() => { const b = A.table_('BOOKINGS'); b.update(b.byId(one.bookingId), { status: 'TUTOR_ABSENT' }); A.recomputeStudentPackages_('S002', 'SYSTEM'); }); A.clearDbCache_(); A.hourlyJob(); A.dailyJob(); A.clearDbCache_();
      p = c.rows('STUDENT_PACKAGES').find(q => q.sp_id === c.row('BOOKINGS', one.bookingId).sp_id); assert.strictEqual(A.dateKey_(p.start_date), '2026-10-13', 'không tự dời gói cũ'); }
    // Bỏ mốc khi gói đang có ngày bù và còn buổi sắp tới: ngày bắt đầu tạm tính theo buổi sắp tới, ngày bù cũ không cộng vào hạn.
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'ABSENT_TUTOR'); assert.deepStrictEqual(c.pkg(), ['2026-10-13', '2026-10-27']);
    c.setSlot('T001', '2026-10-20', '19:00', 'OPEN'); c.api.clearDbCache_(); { const q = c.book('S002', [['2026-10-20', '19:00']])[0]; assert.ok(q.ok, q.reason); }
    x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual(x.now, ['2026-10-20', '2026-11-02'], 'đúng 14 ngày từ buổi sắp tới'); assert.ok(!Number(c.row('BOOKINGS', c.b).comp_days || 0));
    // Gói nối sau: đang chờ thì dời theo hạn mới; đã chạy, hoặc gói trước không còn ngày nào, thì không dời (báo trước).
    const next = (start, end, status) => { const A = c.api, own = c.row('BOOKINGS', c.a).sp_id; A.withLock_(() => { const t = A.table_('STUDENT_PACKAGES'), p = t.byId(own); t.insert(Object.assign({}, p, { sp_id: 'SP00090', status, start_source: 'FIXED', start_date: A.parseDateKey_(start), start_date_locked: A.parseDateKey_(start), end_date: A.parseDateKey_(end), start_booking_id: '', start_locked_at: '', comp_days: '' })); }); A.clearDbCache_(); };
    const nx = () => { const p = c.rows('STUDENT_PACKAGES').find(q => q.sp_id === 'SP00090'); return [c.api.dateKey_(p.start_date), c.api.dateKey_(p.end_date)]; };
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'COMPLETE'); next('2026-10-27', '2026-11-09', 'QUEUED'); x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual([x.now, nx()], [['2026-10-17', '2026-10-30'], ['2026-10-31', '2026-11-13']]);
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'COMPLETE'); next('2026-10-27', '2026-11-09', 'QUEUED'); c.at('2026-10-28 08:00'); c.api.dailyJob(); x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual([x.f.startKept, x.now[0], nx()[0]], ['2026-10-13', '2026-10-13', '2026-10-27'], 'gói sau đã chạy');
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'ABSENT_TUTOR'); next('2026-10-28', '2026-11-10', 'QUEUED'); x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual([x.f.startKept, x.now[0]], ['2026-10-13', '2026-10-13'], 'không còn ngày nào mà gói sau đang chờ nối');
    // Gói sau không nối sát (mua sau khi gói trước hết hạn) mà đang chạy: cũng không mở lại gói trước.
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'COMPLETE'); c.at('2026-10-29 08:00'); c.api.dailyJob(); next('2026-10-28', '2026-11-10', 'ACTIVE'); x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual([x.f.startKept, x.now[0]], ['2026-10-13', '2026-10-13']);
    // Chọn lỗi buổi kỹ thuật trong Sheets cũng nêu ngày gói đổi.
    c = env('S002', 'TECH'); c.go(c.a, 'FAULT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'COMPLETE'); assert.ok(inSheets(c, 'BOOKINGS', c.a, 'admin_action', 'Không tính lương buổi kỹ thuật').ok); assert.ok(/ngày bắt đầu gói dời từ 13\/10\/2026 sang 17\/10\/2026/.test(c.note(c.a)), c.note(c.a));
    // Gói hết hạn đã lâu: không dời, báo trước.
    c = env('S002', 'ABSENT_STUDENT'); c.at('2026-10-17 20:10'); c.go(c.b, 'COMPLETE'); c.at('2026-11-20 10:00'); c.api.dailyJob(); c.tk = {}; x = change(c, c.a, 'ABSENT_TUTOR'); assert.deepStrictEqual([x.f.startKept, x.f.startFrom, x.now], ['2026-10-13', '', ['2026-10-13', '2026-10-26']]); assert.ok(/KHÔNG dời/.test(x.note), x.note);
    assert.strictEqual(c.out(c.b, 'ABSENT_TUTOR').facts.startKept, '', 'buổi thường không báo');
    // (5) xác nhận cũ hết hiệu lực khi buổi đổi ở giữa
    c = env('S001', 'TECH'); assert.strictEqual(c.act(c.a, 'ABSENT_TUTOR').reason, 'NEED_CONFIRM'); c.at('2026-10-13 20:12'); c.go(c.a, 'FAULT_OBJECTIVE'); assert.strictEqual(c.act(c.a, 'ABSENT_TUTOR').reason, 'NEED_CONFIRM', 'đổi lỗi ở giữa');
    c = env('S001', 'COMPLETE'); c.at('2026-10-13 20:12'); assert.strictEqual(c.act(c.a, 'ABSENT_TUTOR').reason, 'NEED_CONFIRM'); c.go(c.a, 'ABSENT_STUDENT'); c.at('2026-10-13 20:14'); c.go(c.a, 'COMPLETE'); assert.strictEqual(c.act(c.a, 'ABSENT_TUTOR').reason, 'NEED_CONFIRM', 'đổi đi đổi về');
    // (6) sang tháng 11 đổi nhiều lần: báo cáo tháng 11 nêu kết quả và lương đầu tháng
    c = env('S001', 'ABSENT_STUDENT'); c.at('2026-11-02 10:00'); c.go(c.a, 'ABSENT_TUTOR'); c.at('2026-11-02 10:05'); c.go(c.a, 'TECH'); c.at('2026-11-02 10:10'); c.go(c.a, 'ABSENT_TUTOR');
    c.api.clearDbCache_(); let l = c.api.payrollFor_(2026, 11).detail.prior.find(y => y.bookingId === c.a); assert.ok(/Đầu tháng này buổi đang là Vắng học viên \/ Lỗi kỹ thuật học viên \(CÓ lương\)/.test(l.reasonVi) && !l.paid, l.reasonVi);
    c = env('S001', 'TECH'); c.go(c.a, 'FAULT_OBJECTIVE'); c.at('2026-11-02 10:00'); c.go(c.a, 'FAULT_TUTOR'); c.api.clearDbCache_(); l = c.api.payrollFor_(2026, 11).detail.prior.find(y => y.bookingId === c.a); assert.ok(/đang là Vấn đề kỹ thuật \(CÓ lương\)/.test(l.reasonVi), l.reasonVi);
    assert.ok(c.rows('NOTIFICATIONS').every(q => !/undefined/.test(q.message)));
  });

  t('I376', '8.1.14: tab CONFIG có cột huong_dan: đủ mọi khoá, có giá trị mặc định; menu 1 ghi và làm mới, không đụng key, value, note, khoá lạ; chạy lại không ghi gì', () => {
    const c = mk('2026-10-12 10:00'), api = c.api;
    assert.deepStrictEqual(Object.keys(api.CONFIG_GUIDE_).sort(), Object.keys(api.DEFAULTS_).sort(), 'khoá mới phải có giải thích');
    Object.keys(api.CONFIG_GUIDE_).forEach(k => { const g = api.cfgGuideText_(k); assert.ok(g.length >= 50 && !/undefined|`|\*\*|\u2014/.test(g), k + ': ' + g); if (!/^KHÔNG SỬA/.test(g)) assert.ok(/ Mặc định: .+\.$/.test(g), k); });
    api.withLock_(() => { const t = api.table_('CONFIG'); ['BANK_NAME', 'KHOA_LA'].forEach(k => { const o = { value: 'Giá trị ' + k, note: 'ghi chú ' + k, huong_dan: 'chữ cũ' }, row = t.byId(k); if (row) t.update(row, o); else t.insert(Object.assign({ key: k }, o)); }); });
    api.clearDbCache_(); const strip = () => JSON.stringify(c.rows('CONFIG').map(r => [r.key, r.value, r.note])), before = strip(), ss = api.dbSpreadsheet_();
    assert.ok(api.cfgGuideSync_(ss) > 0); api.clearDbCache_(); assert.strictEqual(strip(), before);
    const row = (k) => c.rows('CONFIG').find(r => r.key === k);
    assert.strictEqual(row('BANK_NAME').huong_dan, api.cfgGuideText_('BANK_NAME')); assert.strictEqual(row('KHOA_LA').huong_dan, 'chữ cũ');
    assert.strictEqual(api.cfgGuideSync_(ss), 0, 'chạy lại không ghi'); assert.strictEqual(api.cfg_('BANK_NAME'), 'Giá trị BANK_NAME');
    // Dán code mà chưa chạy menu 1 (chưa có cột): hệ thống vẫn chạy.
    const v = c.env.state.spreadsheets.DB_STAGING_TEST.sheets.CONFIG.values, col = v[0].indexOf('huong_dan'); v.forEach(r => r.splice(col, 1));
    api.clearDbCache_(); api.clearConfigCache_(); assert.strictEqual(api.cfg_('BANK_NAME'), 'Giá trị BANK_NAME'); assert.strictEqual(api.cfgGuideSync_(ss), 0);
  });

  t('I332', '8.1.11 U2: dòng đã đổi giữa chừng (Sheets, admin khác) thì báo STALE và không ghi; lựa chọn lạ, mã lạ bị từ chối; gửi lại cùng rid chỉ làm một lần', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01');
    const info = api.apiAdminActionInfo(admin, 'booking', c.ids.w).data;
    assert.ok(inSheets(c, 'BOOKINGS', c.ids.w, 'admin_action', 'Vắng học viên (admin chọn)').ok);
    const before = JSON.stringify(snapshot(c));
    const r = api.apiAdminAct(admin, 'booking', c.ids.w, 'COMPLETE', '', info.state, '', 'r_stale_0000001');
    assert.deepStrictEqual([r.ok, r.reason, !!(r.msg && r.msg.vi && r.msg.en)], [false, 'STALE', true]);
    assert.strictEqual(JSON.stringify(snapshot(c)), before, 'không ghi gì');
    const av = api.apiAdminActionInfo(admin, 'cancel', c.ids.av).data;
    assert.ok(inSheets(c, 'AVAILABILITY', c.ids.av, 'admin_decision', 'Từ chối').ok);
    const b2 = JSON.stringify(snapshot(c));
    assert.strictEqual(api.apiAdminAct(admin, 'cancel', c.ids.av, 'CANCEL', '', av.state, '', 'r_stale_0000002').reason, 'STALE');
    assert.strictEqual(api.apiAdminActionInfo(admin, 'cancel', c.ids.av).reason, 'STALE', 'đã quyết thì không mở lại được');
    assert.strictEqual(JSON.stringify(snapshot(c)), b2);
    const up = api.apiAdminActionInfo(admin, 'booking', c.ids.up).data;
    assert.strictEqual(api.apiAdminAct(admin, 'booking', c.ids.up, 'COMPLETE', '', up.state, '', 'r_bad_000000001').reason, 'INVALID_INPUT', 'lựa chọn không hợp với buổi');
    assert.strictEqual(api.apiAdminAct(admin, 'booking', c.ids.up, 'Huỷ bởi admin', '', up.state, '', 'r_bad_000000002').reason, 'INVALID_INPUT');
    assert.strictEqual(api.apiAdminAct(admin, 'booking', 'BK999999', 'COMPLETE', '', '', '', 'r_bad_000000003').reason, 'NOT_FOUND');
    assert.strictEqual(c.row('BOOKINGS', c.ids.up).admin_action || '', '', 'không để lại ô admin_action');
    const tech = api.apiAdminActionInfo(admin, 'booking', c.ids.tech).data;
    const one = api.apiAdminAct(admin, 'booking', c.ids.tech, 'FAULT_OBJECTIVE', '', tech.state, '', 'r_same_000000001');
    const two = api.apiAdminAct(admin, 'booking', c.ids.tech, 'FAULT_OBJECTIVE', '', tech.state, '', 'r_same_000000001');
    assert.ok(one.ok && two.ok && two.replay === true, JSON.stringify(two));
    assert.strictEqual(c.rows('ACTIVITY_LOG').filter(l => l.action === 'TECH_FAULT' && l.entity_id === c.ids.tech).length, 1);
    assert.strictEqual(c.rows('ACTIVITY_LOG').filter(l => l.action === 'TECH_FAULT')[0].actor, ADMIN, 'ghi người làm');
  });

  t('I333', '8.1.11 U2: API mới chỉ ADMIN (tutor, học viên, không phiên bị từ chối, không ghi); READ_APIS, RID_APIS đúng', () => {
    const c = fixture(), api = c.api;
    const bad = [token(c, 'T001'), token(c, 'S003'), '', 'x'.repeat(64)];
    const state = api.adminBookingState_(c.row('BOOKINGS', c.ids.w)), before = JSON.stringify(snapshot(c));
    bad.forEach((tok, i) => {
      [['apiAdminStats', [7]], ['apiAdminActionInfo', ['booking', c.ids.w]], ['apiAdminAct', ['booking', c.ids.w, 'COMPLETE', '', state, '', 'r_perm_00000000' + i]],
        ['apiAdminReport', ['2026-10']], ['apiAdminNotifications', [{}]], ['apiAdminMarkRead', [{ day: '2026-10-14' }]], ['apiAdminHome', []]].forEach(([fn, args]) => {
        const r = api[fn](tok, ...args);
        assert.ok(r && r.ok === false && !r.data, fn + ' phải từ chối: ' + JSON.stringify(r).slice(0, 200));
      });
    });
    const after = snapshot(c), was = JSON.parse(before);
    Object.keys(after).forEach(k => assert.deepStrictEqual(after[k], was[k], 'không ghi gì: ' + k));
    const app = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'ui', 'App.html'), 'utf8');
    const list = (name) => app.match(new RegExp('var ' + name + ' = \\{([\\s\\S]*?)\\};'))[1];
    ['apiAdminStats', 'apiAdminActionInfo', 'apiAdminReport'].forEach(n => assert.ok(list('READ_APIS').indexOf(n + ': 1') !== -1 && list('RID_APIS').indexOf(n) === -1, n));
    assert.ok(list('RID_APIS').indexOf('apiAdminAct: 1') !== -1 && list('READ_APIS').indexOf('apiAdminAct:') === -1);
  });

  t('I334', '8.1.11 U2: thông báo phân trang tới hết, không sót, không lặp (hơn 150, nhiều dòng cùng giờ); lọc mức, loại, ngày, người, chưa đọc; tìm theo tên không dấu và mã BK; đánh dấu đã đọc cả ngày đúng bộ lọc', () => {
    const c = mk(NOW), api = c.api, admin = token(c, 'A01');
    const rows = [];
    for (let i = 0; i < 420; i++) rows.push({ notif_id: 'N' + String(8000000 + i), time: new Date(2026, 9, 10 + (i % 4), 9, i % 7), level: ['CRITICAL', 'WARNING', 'INFO'][i % 3], event: i % 5 ? 'BOOKED' : 'ADMIN_RESULT', channel: 'LOG', actor: 'SYSTEM', student_id: i % 2 ? 'S003' : 'S005', tutor_id: i % 4 ? 'T001' : 'T002', entity: 'BOOKING', entity_id: 'BK' + String(100000 + i), message: 'Tin ' + i, message_en: 'Note ' + i, read: i % 10 === 0 });
    c.putRows('NOTIFICATIONS', rows);
    const total = c.rows('NOTIFICATIONS').length;
    const walk = (q) => { let cur = null, ids = [], n = 0; do { const r = api.apiAdminNotifications(admin, Object.assign({ limit: 50, cursor: cur }, q)); assert.ok(r.ok); ids = ids.concat(r.data.items.map(x => x.id)); cur = r.data.next; assert.ok(++n < 40); assert.strictEqual(r.data.total, r.data.total); } while (cur); return ids; };
    const all = walk({});
    assert.strictEqual(all.length, total); assert.strictEqual(new Set(all).size, total, 'không lặp');
    const count = (f) => c.rows('NOTIFICATIONS').filter(f).length;
    const key = (n) => api.dateKey_(n.time);
    assert.strictEqual(walk({ level: 'CRITICAL' }).length, count(n => n.level === 'CRITICAL'));
    assert.strictEqual(walk({ event: 'ADMIN_RESULT' }).length, count(n => n.event === 'ADMIN_RESULT'));
    assert.strictEqual(walk({ from: '2026-10-11', to: '2026-10-12' }).length, count(n => key(n) >= '2026-10-11' && key(n) <= '2026-10-12'));
    assert.strictEqual(walk({ personId: 'T002' }).length, count(n => n.tutor_id === 'T002'));
    assert.strictEqual(walk({ unread: true }).length, count(n => !api.isRead_(n)));
    assert.deepStrictEqual(walk({ text: 'bk100007' }), ['N8000007']);
    const van = api.userById_('T001').name;
    assert.ok(/â/.test(van));
    assert.strictEqual(walk({ text: 'van' }).length, count(n => n.tutor_id === 'T001' || /van/i.test(n.actor)), 'gõ không dấu ra tên có dấu');
    assert.strictEqual(walk({ text: 'khongcoai' }).length, 0);
    const meta = api.apiAdminNotifications(admin, { meta: true, limit: 1 }).data;
    assert.ok(meta.events.some(e => e.event === 'ADMIN_RESULT') && meta.people.some(p => p.id === 'T001') && meta.unread === count(n => !api.isRead_(n)));
    assert.strictEqual(meta.unreadDays['2026-10-12'], count(n => !api.isRead_(n) && key(n) === '2026-10-12'));
    const want = count(n => !api.isRead_(n) && key(n) === '2026-10-12' && n.level === 'WARNING');
    const m = api.apiAdminMarkRead(admin, { day: '2026-10-12', level: 'WARNING', unread: false });
    assert.ok(want > 20 && m.ok); assert.strictEqual(m.data.count, want);
    assert.strictEqual(count(n => !api.isRead_(n) && key(n) === '2026-10-12' && n.level === 'WARNING'), 0);
    assert.ok(count(n => !api.isRead_(n) && key(n) === '2026-10-12') > 0 && count(n => !api.isRead_(n) && key(n) === '2026-10-11' && n.level === 'WARNING') > 0, 'mức khác, ngày khác giữ nguyên');
    assert.strictEqual(api.apiAdminMarkRead(admin, { day: 'sai' }).data.count, 0, 'ngày sai không đánh dấu gì');
  });

  t('I335', '8.1.11 U2: Tổng quan: việc xếp theo độ gấp có hạn chót, buổi hôm nay theo giờ có giai đoạn, biểu đồ 7 và 14 ngày, số tháng khớp dữ liệu', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01');
    c.api.submitRegistration_(c.form({ email: 'cho@test.com' }));
    const h = api.apiAdminHome(admin).data;
    const kinds = h.tasks.map(x => x.kind + ':' + x.urgency);
    assert.strictEqual(h.taskTotal, h.tasks.length);
    assert.ok(kinds.indexOf('REGISTRATION:normal') !== -1 && h.tasks.some(x => x.kind === 'TECH' && x.deadlineKind === 'tech') && h.tasks.some(x => x.kind === 'NOT_COMPLETED') && h.tasks.filter(x => x.kind === 'TUTOR_CANCEL').length === 2, kinds.join());
    const rank = { overdue: 0, today: 1, normal: 2 };
    h.tasks.reduce((prev, x) => { assert.ok(rank[x.urgency] >= prev, 'xếp theo độ gấp: ' + kinds.join()); return rank[x.urgency]; }, 0);
    // 8.2.0: buổi chờ tutor chọn kết quả không phải việc của admin (vẫn ở ô và danh sách "Chờ tutor xác nhận", còn thao tác được).
    assert.ok(!h.tasks.some(x => x.id === c.ids.w) && h.counts.waitingResult >= 1, kinds.join());
    const w = api.apiAdminLessons(admin, 'waiting').data.items.find(x => x.id === c.ids.w);
    assert.ok(w && w.needs && w.overdue && w.hoursLeft >= 0 && typeof w.urgent === 'boolean' && /#gid=[^&]+&range=A\d+$/.test(w.bookingLink), JSON.stringify(w));
    assert.strictEqual(Object.values(h.taskKinds).reduce((s, n) => s + n, 0), h.taskTotal, 'các ô cộng lại đúng số việc');
    const cancel = h.tasks.find(x => x.id === c.ids.av);
    assert.strictEqual(cancel.deadline, '16/10/2026 16:00', 'hạn = giờ học trừ TUTOR_CANCEL_DECIDE_BEFORE_HOURS');
    assert.strictEqual(api.adminUrgency_(0, 5), 'normal'); assert.strictEqual(api.adminUrgency_(5, 5), 'overdue'); assert.strictEqual(api.adminUrgency_(5 + 86400000, 5), 'today'); assert.strictEqual(api.adminUrgency_(6 + 86400000, 5), 'normal');
    // Buổi hôm nay: thêm buổi 14/10 ở ba giai đoạn
    const put = (id, slot, status) => ({ booking_id: id, student_id: 'S001', tutor_id: 'T001', date: new Date(2026, 9, 14), slot, status, created_at: new Date(2026, 9, 1) });
    c.putRows('BOOKINGS', [put('BK000801', '21:00', 'CONFIRMED'), put('BK000802', '20:00', 'CONFIRMED'), put('BK000803', '19:00', 'CONFIRMED'), put('BK000804', '18:00', 'COMPLETED'), put('BK000805', '17:00', 'CANCELLED_ADMIN')]);
    api.clearDbCache_();
    const tl = api.apiAdminHome(admin).data.timeline;
    assert.deepStrictEqual(tl.map(x => x.slot + ' ' + x.phase), ['18:00 done', '19:00 waiting', '20:00 live', '21:00 upcoming']);
    const s7 = api.apiAdminStats(admin, 7).data, s14 = api.apiAdminStats(admin, 14).data;
    assert.deepStrictEqual([s7.days.length, s7.days[0].date, s7.days[3].date, s14.days.length, s14.days[0].date, s14.days[13].date], [7, '2026-10-11', '2026-10-14', 14, '2026-10-04', '2026-10-17']);
    const today = s7.days[3];
    assert.deepStrictEqual([today.done, today.booked, today.waiting, today.issue, today.cancelled], [1, 2, 1, 0, 1]);
    const inMonth = c.rows('BOOKINGS').filter(b => api.dateKey_(b.date).slice(0, 7) === '2026-10');
    assert.strictEqual(s7.month.total + s7.month.cancelled, inMonth.length);
    assert.strictEqual(s7.month.payable, inMonth.filter(b => b.status === 'COMPLETED' || b.status === 'STUDENT_ABSENT').length);
    const day = api.apiAdminLessons(admin, '2026-10-14').data;
    assert.strictEqual(day.total, 5, 'danh sách ngày của cột biểu đồ gồm cả buổi huỷ');
  });

  t('I336', '8.1.11 U2: số báo cáo trên web khớp tab REPORT_MONTH; buổi đặc biệt có mã BK, lý do hai thứ tiếng, có tính lương hay không; chỉ đọc', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01');
    assert.ok(api.apiAdminAct(admin, 'booking', c.ids.w, 'ABSENT_TUTOR', '', api.apiAdminActionInfo(admin, 'booking', c.ids.w).data.state, '', 'r_rep_000000001').ok);
    const before = JSON.stringify(snapshot(c));
    const r = api.apiAdminReport(admin, '2026-10'), d = r.data;
    assert.ok(r.ok && d.month === '2026-10' && d.months[0] === '2026-10' && d.monthLink === '', 'chưa có tab thì không có link');   // (8.2.0: không còn payrollLink)
    assert.strictEqual(JSON.stringify(snapshot(c)), before, 'chỉ đọc');
    api.refreshReportMonth_(2026, 10);
    const sheet = c.env.state.spreadsheets[api.dbSpreadsheet_().getId()].sheets.REPORT_MONTH.values;
    d.tutors.forEach(tu => {
      const row = sheet.find(x => String(x[0]) === tu.name + ' (' + tu.id + ')');
      assert.ok(row, tu.id);
      assert.deepStrictEqual([row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11], row[12], row[13]].map(Number),
        [tu.completed, tu.studentAbsent, tu.techPaid, tu.techUnpaid, tu.tutorAbsent, tu.payable, tu.rate, tu.amount, tu.cancelledLate, tu.notCompleted, tu.waiting, tu.substitute, tu.lost], tu.id);
    });
    const total = sheet.find(x => x[0] === 'TỔNG' && x[6] !== undefined);
    assert.deepStrictEqual([Number(total[6]), Number(total[8])], [d.totals.payable, d.totals.amount]);
    assert.ok(d.totals.payable > 0 && d.totals.undecided === 1);
    const all = d.tutors.reduce((a, x) => a.concat(x.special), []);
    assert.strictEqual(all.length, d.totals.unusual);
    const l = all.find(x => x.bookingId === c.ids.w);
    assert.ok(l && !l.paid && l.amount === 0 && l.reasonVi && l.reasonEn && l.decidedBy && /^\d\d\/\d\d\/2026/.test(l.decidedAt), JSON.stringify(l));
    assert.ok(all.every(x => /^BK\d+$/.test(x.bookingId) && /^\d{4}-\d\d-\d\d$/.test(x.date)));
    const r2 = api.apiAdminReport(admin, '2026-10').data;
    assert.ok(r2.payrollLink === undefined && /#gid=REPORT_MONTH/.test(r2.monthLink));
    assert.strictEqual(api.apiAdminReport(admin, 'bậy').data.month, '2026-10');
    assert.strictEqual(api.apiAdminReport(admin, '2026-13').data.month, '2026-10');
  });

  t('I337', '8.1.11 U2 tốc độ: apiAdminHome (trang đầu) đọc Sheets không quá 20% so với 8.1.10 trên cùng dữ liệu; không đọc ACTIVITY_LOG, PAYMENTS, MAIL_LOG', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01');
    const seen = [];
    c.env.state.readLog = seen;
    api.clearDbCache_(); api.apiAdminHome(admin); seen.length = 0;   // lượt đầu làm nóng bộ nhớ đệm CONFIG, chữ
    api.clearDbCache_(); assert.ok(api.apiAdminHome(admin).ok);
    delete c.env.state.readLog;
    // Mốc của 8.1.10 (commit df105f1), đo bằng cách đếm state.readLog trên cùng fixture.
    const BASE = HOME_READS_8110;
    assert.ok(seen.length <= Math.floor(BASE * 1.2), 'lượt đọc ' + seen.length + ' so với ' + BASE + ': ' + seen.join());
    assert.ok(!seen.some(n => /ACTIVITY_LOG|PAYMENTS|MAIL_LOG|METRICS/.test(n)), seen.join());
  });

  t('I338', '8.1.11 F6 (D11): hệ thống không ghi đè chữ admin đã viết ở admin_note; ghi chú gõ trong hộp thao tác vào admin_note và báo cáo lương; mã tutor cũ trong ghi chú không tự được chọn lại', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01'), note = () => c.row('BOOKINGS', c.ids.tech).admin_note;
    api.withLock_(() => { const t = api.table_('BOOKINGS'); t.update(t.byId(c.ids.tech), { admin_note: 'Cúp điện cả khu vực, không phải lỗi ai' }); });
    api.clearDbCache_();
    inSheets(c, 'BOOKINGS', c.ids.tech, 'admin_action', 'Lỗi khách quan: tính lương và bù');
    assert.ok(/^Đã: Lỗi khách quan.* · .*@.* ‖ Ghi chú: Cúp điện cả khu vực, không phải lỗi ai$/.test(note()), note());
    const act = (id, choice, tutor, text, rid) => { const info = api.apiAdminActionInfo(admin, 'booking', id); assert.ok(info.ok, JSON.stringify(info)); const r = api.apiAdminAct(admin, 'booking', id, choice, tutor, info.data.state, text, rid); api.clearDbCache_(); return r; };
    assert.ok(act(c.ids.tech, 'FAULT_STUDENT', '', 'Xem lại: học viên báo sai giờ', 'r_note_00000001').ok);
    assert.ok(/^Đã: Tính lương buổi kỹ thuật/.test(note()) && /‖ Ghi chú: Cúp điện cả khu vực, không phải lỗi ai · Xem lại: học viên báo sai giờ$/.test(note()), note());
    const line = api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === c.ids.tech);
    assert.strictEqual(line.adminNote, 'Cúp điện cả khu vực, không phải lỗi ai · Xem lại: học viên báo sai giờ');
    assert.strictEqual(api.adminReport_('2026-10').tutors.reduce((a, x) => a.concat(x.special), []).find(x => x.bookingId === c.ids.tech).adminNote, line.adminNote);
    // Gửi lại đúng ghi chú cũ (bước xác nhận thứ hai, thử lại): không lặp.
    assert.ok(act(c.ids.tech, 'FAULT_OBJECTIVE', '', 'Xem lại: học viên báo sai giờ', 'r_note_00000005').ok);
    assert.ok(/‖ Ghi chú: Cúp điện cả khu vực, không phải lỗi ai · Xem lại: học viên báo sai giờ$/.test(note()), note());
    // Đổi tutor có chỉ định và ghi chú; lần đổi sau để tự chọn không lấy lại mã đã lưu trong ghi chú.
    const up = () => c.row('BOOKINGS', c.ids.up);
    api.withLock_(() => { const t = api.table_('BOOKINGS'); t.update(t.byId(c.ids.up), { admin_note: 'T001 nghỉ phép' }); });
    const info = api.apiAdminActionInfo(admin, 'booking', c.ids.up), pick = info.data.tutors[0].id;
    assert.ok(act(c.ids.up, 'REASSIGN', pick, 'đã hỏi trước', 'r_note_00000002').ok);
    assert.strictEqual(up().tutor_id, pick);
    assert.ok(/Ghi chú: T001 nghỉ phép · đã hỏi trước$/.test(up().admin_note), up().admin_note);
    assert.strictEqual(api.noteTutorCode_(up().admin_note), null);
    // Người viết bắt đầu bằng chữ giống hệ thống vẫn là chữ người viết; chữ hệ thống thật (có giờ, người làm) thì không.
    assert.strictEqual(api.noteHuman_('Lỗi: tutor mất mạng từ 19:05'), 'Lỗi: tutor mất mạng từ 19:05');
    assert.strictEqual(api.noteHuman_('Lỗi: Đổi tutor (không có tutor) · 12/10 10:00 · admin'), '');
    assert.strictEqual(api.noteTutorCode_('Đã: Đổi tutor · 12/10/2026 10:00 · a@b.c T004'), 'T004', 'gõ thêm mã sau chữ hệ thống vẫn nhận');
    // Chưa ai viết gì thì ô chỉ có chữ hệ thống, như trước.
    assert.ok(act(c.ids.w, 'COMPLETE', '', '', 'r_note_00000003').ok);
    assert.ok(/^Đã: Hoàn thành \(admin chọn\) · [^‖]+$/.test(c.row('BOOKINGS', c.ids.w).admin_note));
    // Yêu cầu xin huỷ: ghi chú vào AVAILABILITY.admin_note, mã tutor vẫn đứng đầu; báo cáo hiện ghi chú đó.
    const av = () => c.row('AVAILABILITY', c.ids.av);
    const ci = api.apiAdminActionInfo(admin, 'cancel', c.ids.av), to = ci.data.tutors[0].id;
    assert.ok(api.apiAdminAct(admin, 'cancel', c.ids.av, 'ASSIGN', to, ci.data.state, 'Tutor ốm', 'r_note_00000004').ok);
    api.clearDbCache_();
    assert.strictEqual(av().admin_note, to + ' ‖ Ghi chú: Tutor ốm');
    assert.strictEqual(api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === c.ids.cancel && l.former).adminNote, 'Tutor ốm');
  });

  t('I339', '8.1.11 F7, F8, V3: đổi tutor mà không còn ai trống thì API, ô ghi chú và toast Sheets nói buổi đã huỷ; hộp xin huỷ không có ô lý do chết; đăng ký chờ duyệt hiện tên gói hai thứ tiếng', () => {
    const c = fixture(), api = c.api, admin = token(c, 'A01');
    const info = api.apiAdminActionInfo(admin, 'booking', c.ids.up);
    api.withLock_(() => { const t = api.table_('AVAILABILITY'); t.all().filter(a => a.status === 'OPEN' && api.dateKey_(a.date) === '2026-10-15' && a.slot === '19:00').forEach(a => t.update(a, { status: 'CLOSED' })); });
    api.clearDbCache_();
    const r = api.apiAdminAct(admin, 'booking', c.ids.up, 'REASSIGN', '', info.data.state, '', 'r_none_00000009');
    assert.deepStrictEqual([r.ok, r.data.outcome], [true, 'CANCELLED_TUTOR']);
    assert.strictEqual(c.row('BOOKINGS', c.ids.up).status, 'CANCELLED_TUTOR');
    assert.ok(/buổi đã HUỶ/.test(c.row('BOOKINGS', c.ids.up).admin_note));
    assert.ok(!('reason' in api.apiAdminActionInfo(admin, 'cancel', c.ids.av).data));
    const reg = api.submitRegistration_(c.form()); assert.ok(reg.ok); api.clearDbCache_();
    const task = api.apiAdminHome(admin).data.tasks.find(x => x.kind === 'REGISTRATION');
    const def = api.pkgDefs_()[c.row('REGISTRATIONS', reg.regId).package_code];
    assert.deepStrictEqual([task.pkg, task.pkgEn], [def.name, def.name_en]);
    assert.notStrictEqual(task.pkg, def.code);
  });


  t('I340', '8.1.11 BL207: câu trong hộp Huỷ buổi đúng với kết quả thật trước và từ mốc huỷ, và với buổi Chờ đổi tutor; ô admin đã sửa không bị menu 1 đổi', () => {
    const c = mk('2026-10-12 10:00'), api = c.api, admin = token(c, 'A01');
    const book = (sid, slot) => { const r = c.book(sid, [['2026-10-14', slot]])[0]; assert.ok(r.ok, r.reason); return r.bookingId; };
    const early = book('S003', '19:00'), late = book('S005', '19:00'), stuck = book('S004', '20:00');
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(stuck), { status: 'PENDING_REASSIGN' }));
    const cancel = (id, at, rid) => { c.at(at); api.clearDbCache_(); assert.ok(api.apiAdminCancel(admin, id, '', rid).ok, id); const b = c.row('BOOKINGS', id); return [b.status, api.bookingDeducts_(b)]; };
    assert.deepStrictEqual(cancel(early, '2026-10-13 14:59', 'r_bl207_0000001'), ['CANCELLED_ADMIN', false], 'trước mốc: không trừ lượt');
    assert.deepStrictEqual(cancel(late, '2026-10-13 15:00', 'r_bl207_0000002'), ['CANCELLED_LATE', true], 'từ mốc đó: trừ lượt');
    assert.deepStrictEqual(cancel(stuck, '2026-10-13 16:00', 'r_bl207_0000003'), ['CANCELLED_ADMIN', false], 'Chờ đổi tutor: không trừ dù đã qua mốc');
    const d = api.contentDefaults_(), note = d['ad.cancel_note'];
    assert.strictEqual(api.cfg_('CANCEL_CUTOFF_HOUR'), 15);
    assert.ok(note.vi.indexOf('CANCEL_CUTOFF_HOUR, mặc định 15:00') !== -1 && note.vi.indexOf('hoặc buổi đang ' + d['ad.st.PENDING_REASSIGN'].vi + ': học viên không bị trừ lượt') !== -1 &&
      note.vi.indexOf('Huỷ từ mốc đó trở đi: tính là ' + d['ad.st.CANCELLED_LATE'].vi + ', học viên BỊ TRỪ LƯỢT') !== -1, note.vi);
    assert.ok(/15:00 by default/.test(note.en) && /pending reassignment: the student keeps the credit/.test(note.en) && /From the cut-off on .* LOSES the credit/.test(note.en), note.en);
    // Ô admin đã sửa: menu 1 giữ nguyên, chỉ cập nhật cột chữ gốc.
    c.env.state.activeUserEmail = c.env.state.effectiveUserEmail; c.env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
    assert.ok(api.setupFirstRun().ok); api.clearDbCache_();
    api.withLock_(() => { const t = api.table_('CONTENT'); t.update(t.byId('ad.cancel_note'), { vi: 'Chữ riêng của trường', default_vi: 'chữ gốc cũ' }); });
    assert.ok(api.setupFirstRun().ok);
    const row = c.row('CONTENT', 'ad.cancel_note');
    assert.deepStrictEqual([row.vi, row.default_vi], ['Chữ riêng của trường', note.vi]);
  });
};
const HOME_READS_8110 = 5;   // đo trên mã 8.1.10 (commit df105f1)
module.exports.fixture = fixture;
