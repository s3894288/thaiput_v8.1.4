/**
 * u_fix.js · Test hồi quy của vòng soát 1 bản 8.2.0 (I440 đến I449, audit F2 đến F7, F11). Được integration.js gọi: require('./u_fix')(t).
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { attach } = require('./load');
const { mk, K, EMAIL } = require('./scenarios');

const ADMIN = 'admin.karn@gmail.com';
const ADMIN_TO = 'admin@thaiput.vn';
const at = (mm, dd, h, mi) => new Date(2026, mm - 1, dd, h || 0, mi || 0);
const login = (api, uid) => api.apiExchangeToken(api.withLock_(() => api.createLoginLinkInLock_(api.userById_(uid))).match(/t=([a-f0-9]{64})/)[1]).data.sessionToken;
const isDigest = (m) => /^(Trưa|Tối) \d\d\/\d\d: /.test(m.subject);
const mailsTo = (c, to) => c.env.state.mails.filter(m => m.to === to);
const notifs = (c, ev) => c.rows('NOTIFICATIONS').filter(n => n.event === ev);
/** Đặt cho học viên sid mỗi ngày một buổi 19:00 của tutor tid; trả mã buổi. */
const bookDays = (c, sid, days, tid) => {
  days.forEach(d => c.onlyOpen(K(d, 10), '19:00', [tid || 'T001']));
  return c.book(sid, days.map(d => [K(d, 10), '19:00'])).map(x => { assert.ok(x.ok, JSON.stringify(x)); return x.bookingId; });
};
const adminPick = (c, id, value) => {
  c.api.withLock_(() => c.api.table_('BOOKINGS').update(c.api.table_('BOOKINGS').byId(id), { admin_action: value }));
  return c.api.handleAdminEdit_('BOOKINGS', 'admin_action', id, value, EMAIL.ADMIN);
};

module.exports = (t) => {
  t('I440', 'Soát F2 (D28): xoá user đã đổi email: đăng ký, ảnh, thư dưới email cũ cũng mất (kể cả khi bị cắt rồi chạy lại); đăng ký và thư của người đang dùng địa chỉ đó được giữ; thứ không gắn được nêu ở bản xem trước', () => {
    const build = () => {
      const c = mk('2026-10-12 10:00'), { env } = c;
      env.state.activeUserEmail = env.state.effectiveUserEmail = ADMIN;
      env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
      env.state.drive.folders.FOLDER_UPLOADS = { id: 'FOLDER_UPLOADS', name: 'Uploads' };
      env.state.drive.folders.FOLDER_BACKUP = { id: 'FOLDER_BACKUP', name: 'Backup' };
      const file = (id, name) => { env.state.drive.files[id] = { id, name, parent: 'FOLDER_UPLOADS', created: new Date(0) }; return 'https://drive.google.com/file/d/' + id + '/view'; };
      const reg = (id, email, o) => Object.assign({ reg_id: id, created_at: at(10, 1), email, name: 'Người ' + id, phone: '', package_code: 'PASS_1M', consent: true, kind: 'NEW', processed_at: at(10, 2) }, o || {});
      // S001 nay dùng s001@student.test; R00001 (duyệt) nộp bằng old@x.test, R00002 (bị từ chối) cùng địa chỉ cũ; R00006 nộp bằng địa chỉ mà S005 đang dùng.
      c.putRows('REGISTRATIONS', [
        reg('R00001', 'old@x.test', { screenshot_url: file('SHOT_OLD', 'R00001_a.png'), phone: '0912000111' }),
        reg('R00002', 'old@x.test', { screenshot_url: file('SHOT_REJ', 'R00002_a.png') }),
        reg('R00003', 'other@x.test', { phone: '0912 000 111', name: 'Tên khác' }),
        reg('R00004', 's005@student.test', { screenshot_url: file('SHOT_S005', 'R00004_a.png') }),
        reg('R00006', 's005@student.test', { screenshot_url: file('SHOT_REUSE', 'R00006_a.png') })]);
      c.putRows('PAYMENTS', [['PM00001', 'S001', 'R00001'], ['PM00002', 'S005', 'R00004'], ['PM00003', 'S001', 'R00006']]
        .map(x => ({ payment_id: x[0], date: at(10, 2), student_id: x[1], package_code: 'PASS_1M', amount_vnd: 1000, reg_id: x[2] })));
      c.api.withLock_(() => ['old@x.test', 's005@student.test', 's001@student.test'].forEach(to => c.api.table_('MAIL_LOG').insert({ time: at(10, 12), to, subject: 'thư', kind: 'X' })));
      c.api.clearDbCache_();
      return c;
    };
    const run = (c) => {
      const { env } = c, rows = c.rows('USERS').filter(u => u.user_id === 'S001').map(u => u._row);
      env.state.activeSheetName = 'USERS'; env.state.uiLog = []; env.state.uiScript = [{ button: 'YES' }, { text: 'XOA 1 USER STAGING' }];
      const orig = env.globals.SpreadsheetApp.getActiveSheet;
      env.globals.SpreadsheetApp.getActiveSheet = () => { const sh = orig(); sh.getActiveRangeList = () => ({ getRanges: () => rows.map(r => sh.getRange(r, 1, 1, 1)) }); return sh; };
      try { return c.api.menuDeleteUsers(); } finally { env.globals.SpreadsheetApp.getActiveSheet = orig; }
    };
    const check = (c, why) => {
      assert.deepStrictEqual(c.rows('REGISTRATIONS').map(r => r.reg_id).sort(), ['R00003', 'R00004'], why);
      assert.deepStrictEqual(['SHOT_OLD', 'SHOT_REJ', 'SHOT_REUSE', 'SHOT_S005'].map(id => !!c.env.state.drive.files[id].trashed), [true, true, true, false], why);
      const to = c.rows('MAIL_LOG').map(m => m.to);
      assert.ok(to.indexOf('old@x.test') === -1 && to.indexOf('s001@student.test') === -1 && to.indexOf('s005@student.test') !== -1, why + to);
    };
    const whole = build();
    assert.ok(run(whole).ok);
    const preview = whole.env.state.uiLog[0].prompt || JSON.stringify(whole.env.state.uiLog[0]);
    assert.ok(/CHƯA GẮN ĐƯỢC/.test(preview) && /R00003/.test(preview) && /1 thư trong MAIL_LOG gửi tới s005@student\.test/.test(preview), preview);
    check(whole, 'chạy liền');
    // Bị cắt đúng lúc xoá REGISTRATIONS: PAYMENTS (liên kết reg_id) đã mất, lượt sau vẫn đúng danh sách.
    const cut = build();
    cut.env.state.failSetValuesOnce = 'REGISTRATIONS';
    try { run(cut); } catch (e) { assert.ok(/giả lập/.test(e.message), e.message); }
    cut.env.state.failSetValuesOnce = null;
    assert.ok(cut.env.state.props.USERDEL_OPEN, 'nhớ việc dở');
    cut.api = attach(cut.env); cut.api.setSimNow_('2026-10-12 10:00');
    assert.ok(!cut.rows('PAYMENTS').some(p => p.student_id === 'S001') && cut.rows('REGISTRATIONS').some(r => r.reg_id === 'R00001'), 'đúng điểm cắt cần thử');
    assert.ok(run(cut).ok);
    check(cut, 'chạy lại');
  });

  t('I441', 'Soát F3 (D26): học viên báo lỗi tutor ở buổi chưa chọn kết quả: tutor nhận một thư tiếng Anh ngay, hạn đúng như trang tutor, và một thư nhắc trước hạn 24 giờ; đã trả lời thì thôi; gửi hỏng thì giờ sau gửi lại', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const [a, b] = bookDays(c, 'S003', [13, 14]);
    const st = login(api, 'S003'), tt = login(api, 'T001');
    const sent = () => mailsTo(c, EMAIL.T001).filter(m => /student report/i.test(m.subject));
    const job = (when) => { c.at(when); c.api.hourlyJob(); };
    c.at('2026-10-13 19:01');
    assert.ok(api.apiStudentReport(st, a, 'TUTOR_FAULT', true, 'r2000001').ok);
    assert.strictEqual(sent().length, 1, 'thư ngay lúc báo');
    const home = api.apiTutorHome(tt).data, due = home.schedule.toConfirm.find(x => x.bookingId === a).dueAt;
    const m = sent()[0];
    assert.ok(due && m.subject.indexOf(due) !== -1 && m.htmlBody.indexOf(due) !== -1, 'cùng hạn với trang: ' + due + ' · ' + m.subject);
    assert.ok(m.htmlBody.indexOf(a) !== -1 && /not paid/.test(m.htmlBody) && !/Chào |Buổi /.test(m.htmlBody), m.htmlBody);
    job('2026-10-14 10:00'); assert.strictEqual(sent().length, 1, 'chưa tới mốc 24 giờ');
    job('2026-10-15 20:00'); job('2026-10-15 21:00');
    assert.strictEqual(sent().length, 2, 'đúng một thư nhắc');
    assert.ok(/^Reminder: /.test(sent()[1].subject), sent()[1].subject);
    // Đã trả lời trước mốc nhắc: không nhắc.
    c.at('2026-10-14 19:01');
    assert.ok(api.apiStudentReport(st, b, 'TUTOR_FAULT', true, 'r2000002').ok);
    assert.ok(api.apiTutorSubmitResult(tt, b, 'TUTOR_FAULT', false, 'r2000003').ok);
    job('2026-10-16 20:00'); job('2026-10-18 08:00');
    assert.strictEqual(sent().length, 3, 'thư báo của buổi thứ hai, không nhắc');
    // Gửi hỏng lúc báo: giờ sau gửi lại đúng một lần.
    const d = mk('2026-10-12 10:00'), [x] = bookDays(d, 'S003', [13]);
    const G = d.env.globals.GmailApp, M = d.env.globals.MailApp, g = G.sendEmail, mm = M.sendEmail;
    G.sendEmail = M.sendEmail = () => { throw new Error('Gmail hỏng'); };
    d.at('2026-10-13 19:01');
    assert.ok(d.api.apiStudentReport(login(d.api, 'S003'), x, 'TUTOR_FAULT', true, 'r2000004').ok);
    assert.ok(!d.row('BOOKINGS', x).report_mail_at, 'bỏ dấu để gửi lại');
    G.sendEmail = g; M.sendEmail = mm;
    d.at('2026-10-13 21:05'); d.api.hourlyJob(); d.at('2026-10-13 22:05'); d.api.hourlyJob();
    assert.strictEqual(mailsTo(d, EMAIL.T001).filter(z => /student report/i.test(z.subject)).length, 1);
  });

  t('I442', 'Soát F4: tutor báo học viên vắng không thành việc của admin; buổi kháng cáo chỉ một lần dưới "Việc cần xử lý"; số ở tiêu đề email bằng số việc trên trang quản trị; buổi chờ tutor không làm tiêu đề báo khẩn', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const [a, b, w] = bookDays(c, 'S003', [13, 14, 15]);
    const st = login(api, 'S003'), tt = login(api, 'T001'), ad = login(api, 'A01');
    c.at('2026-10-14 20:00');
    api.hourlyJob();
    const n0 = mailsTo(c, ADMIN_TO).filter(isDigest).length;
    assert.ok(api.apiTutorSubmitResult(tt, a, 'STUDENT_FAULT', true, 'r3000001').ok);
    assert.ok(api.apiTutorSubmitResult(tt, b, 'STUDENT_FAULT', true, 'r3000002').ok);
    assert.ok(api.apiStudentReport(st, b, 'APPEAL', true, 'r3000003').ok);
    assert.strictEqual(notifs(c, 'RESULT_STUDENT_ABSENT')[0].level, 'INFO');
    c.at('2026-10-16 21:05'); api.hourlyJob();   // w đã quá hạn nhắc: có RESULT_OVERDUE mức Khẩn
    assert.ok(notifs(c, 'RESULT_OVERDUE').some(n => n.entity_id === w), 'có lời nhắc khẩn');
    const all = mailsTo(c, ADMIN_TO).filter(isDigest);
    assert.ok(all.length > n0, 'có email tổng hợp');
    const m = all[all.length - 1], total = api.apiAdminHome(ad).data.taskTotal;
    assert.strictEqual(total, 1, 'một việc: buổi đang xem xét');
    assert.ok(/: 1 việc đang chờ bạn/.test(m.subject) && !/khẩn/.test(m.subject), m.subject);
    const h = m.htmlBody, from = h.indexOf('Việc cần xử lý (1)'), end = h.indexOf('Thông báo chưa đọc') !== -1 ? h.indexOf('Thông báo chưa đọc') : h.indexOf('Số liệu');
    assert.ok(from !== -1, h);
    const tasks = h.substring(from, end);
    assert.strictEqual(tasks.split('>' + b + '<').length - 1, 1, 'buổi kháng cáo đúng một lần: ' + tasks);
    assert.ok(tasks.indexOf(a) === -1 && h.substring(from, h.indexOf('Số liệu')).split('>' + b + '<').length - 1 === 1, 'kết quả không cần quyết không nằm ở phần việc và thông báo chưa đọc');
  });

  t('I443', 'Soát F4: menu 1 đổi dòng NOTIFY_RULES còn đúng mặc định cũ sang Thông tin, một lần; dòng admin đã sửa giữ nguyên', () => {
    const run = (patch) => {
      const c = mk('2026-10-12 10:00'), { api, env } = c;
      env.state.activeUserEmail = env.state.effectiveUserEmail = ADMIN; env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
      api.withLock_(() => { const t2 = api.table_('NOTIFY_RULES'), r = t2.byId('RESULT_STUDENT_ABSENT'); const v = Object.assign({ level: 'WARNING' }, patch); if (r) t2.update(r, v); else t2.insert(Object.assign({ event: 'RESULT_STUDENT_ABSENT', channel: 'DIGEST', note: api.DEFAULT_NOTIFY_RULES_.RESULT_STUDENT_ABSENT[2] }, v)); });
      delete env.state.props.MIG_NOTIFY_INFO;
      api.clearDbCache_(); api.setupFirstRun(); api.clearDbCache_();
      const level = () => api.table_('NOTIFY_RULES').byId('RESULT_STUDENT_ABSENT').level;
      return { c, api, level };
    };
    const old = run({});
    assert.strictEqual(old.level(), 'INFO');
    old.api.withLock_(() => old.api.table_('NOTIFY_RULES').update(old.api.table_('NOTIFY_RULES').byId('RESULT_STUDENT_ABSENT'), { level: 'WARNING' }));
    old.api.clearDbCache_(); old.api.setupFirstRun(); old.api.clearDbCache_();
    assert.strictEqual(old.level(), 'WARNING', 'admin đặt lại sau bước này thì giữ');
    assert.strictEqual(run({ channel: 'EMAIL' }).level(), 'WARNING', 'dòng admin đã sửa kênh');
    assert.strictEqual(run({ note: 'ghi chú của tôi' }).level(), 'WARNING', 'dòng admin đã sửa ghi chú');
    // Đợt 2: file đã chạy 8.2.0 lần đầu (dấu = 1, như STAGING) vẫn được đổi hai sự kiện huỷ; Học viên vắng admin đặt lại thì giữ.
    const c = mk('2026-10-12 10:00'), { api, env } = c, lv = ev => api.table_('NOTIFY_RULES').byId(ev).level;
    env.state.activeUserEmail = env.state.effectiveUserEmail = ADMIN; env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
    api.setupFirstRun(); api.clearDbCache_();
    const back = () => { api.withLock_(() => ['RESULT_STUDENT_ABSENT', 'STUDENT_CANCELLED', 'TUTOR_CANCELLED'].forEach(ev => { const t2 = api.table_('NOTIFY_RULES'); t2.update(t2.byId(ev), { level: 'WARNING' }); })); api.clearDbCache_(); };
    back(); api.withLock_(() => { const t2 = api.table_('NOTIFY_RULES'); t2.update(t2.byId('STUDENT_CANCELLED'), { channel: 'LOG', note: 'của tôi' }); }); env.state.props.MIG_NOTIFY_INFO = '1'; api.setupFirstRun(); api.clearDbCache_();
    assert.deepStrictEqual(['RESULT_STUDENT_ABSENT', 'STUDENT_CANCELLED', 'TUTOR_CANCELLED'].map(lv), ['WARNING', 'INFO', 'INFO']);
    assert.deepStrictEqual((r => [r.channel, r.note])(api.table_('NOTIFY_RULES').byId('STUDENT_CANCELLED')), ['LOG', 'của tôi'], 'kênh, ghi chú của admin giữ nguyên');
    back(); api.setupFirstRun(); api.clearDbCache_();
    assert.strictEqual(lv('STUDENT_CANCELLED'), 'WARNING', 'admin đặt lại sau đó thì giữ');
  });

  t('I444', 'Soát F5: mọi thư admin về một buổi học có mã BK là liên kết tới BOOKINGS; đi qua mọi sự kiện của buổi (mọi sự kiện đặt kênh EMAIL)', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    api.withLock_(() => { const t2 = api.table_('NOTIFY_RULES'); Object.keys(api.DEFAULT_NOTIFY_RULES_).forEach(ev => { const r = t2.byId(ev), d = api.DEFAULT_NOTIFY_RULES_[ev]; if (r) t2.update(r, { channel: 'EMAIL' }); else t2.insert({ event: ev, level: d[0], channel: 'EMAIL', note: d[2] }); }); });
    api.clearDbCache_();
    const [a, b, d, e, f] = bookDays(c, 'S003', [13, 14, 15, 16, 17]);
    const [g, h, i] = bookDays(c, 'S002', [19, 20, 21]);   // g: học viên huỷ; h: tutor xin huỷ; i: admin huỷ
    assert.ok(h);
    const st = login(api, 'S003'), tt = login(api, 'T001'), s2 = login(api, 'S002');
    assert.ok(api.apiStudentCancel(s2, g, 'r4000001').ok);
    assert.ok(api.apiTutorSetAvailability(tt, [{ date: K(20, 10), slot: '19:00', open: false }], 'r4000002').ok);
    c.at('2026-10-14 19:30');
    assert.ok(api.apiTutorSubmitResult(tt, a, 'COMPLETED', false, 'r4000003').ok);
    assert.ok(api.apiTutorSubmitResult(tt, b, 'STUDENT_FAULT', true, 'r4000004').ok);
    assert.ok(api.apiStudentReport(st, b, 'APPEAL', true, 'r4000005').ok);
    c.at('2026-10-15 20:00');
    assert.ok(api.apiTutorSubmitResult(tt, d, 'TUTOR_FAULT', false, 'r4000006').ok);
    c.at('2026-10-16 19:30');
    assert.ok(api.apiStudentReport(st, e, 'TUTOR_FAULT', true, 'r4000007').ok);
    assert.ok(api.apiTutorSubmitResult(tt, e, 'COMPLETED', false, 'r4000008').ok);
    assert.ok(adminPick(c, b, 'Đã xử lý (giữ nguyên)').ok);
    adminPick(c, d, 'Hoàn thành (admin chọn)'); assert.ok(adminPick(c, d, 'Hoàn thành (admin chọn)').ok);
    adminPick(c, a, 'Vấn đề kỹ thuật (admin chọn)'); assert.ok(adminPick(c, a, 'Vấn đề kỹ thuật (admin chọn)').ok);
    assert.ok(adminPick(c, a, 'Tính lương buổi kỹ thuật').ok);
    c.setSlot('T002', K(17, 10), '19:00', 'OPEN');
    assert.ok(adminPick(c, f, 'Đổi tutor').ok);
    assert.ok(adminPick(c, i, 'Huỷ bởi admin').ok);
    const seen = {}, collect = () => c.rows('NOTIFICATIONS').forEach(n => {
      if (!/BK\d{6}/.test(n.entity_id + ' ' + n.message)) return;
      seen[n.event] = true;
      assert.ok(/BK\d{6}/.test(n.message), n.event + ' thiếu mã: ' + n.message);
    });
    // Lời nhắc quá hạn bị xoá sau khi buổi có kết quả nên gom sau mỗi lượt job.
    ['2026-10-19 20:00', '2026-10-20 22:00', '2026-10-21 22:00'].forEach(x => { c.at(x); api.hourlyJob(); collect(); });
    ['BOOKED', 'STUDENT_CANCELLED', 'RESULT_COMPLETED', 'RESULT_STUDENT_ABSENT', 'RESULT_TUTOR_ABSENT', 'STUDENT_REPORT', 'STUDENT_APPEAL', 'DISPUTE_OPENED', 'DISPUTE_CLOSED', 'RESULT_OVERDUE', 'RESULT_AUTO_DONE', 'ADMIN_CANCELLED', 'ADMIN_RESULT', 'TECH_FAULT_SET', 'REASSIGNED']
      .forEach(ev => assert.ok(seen[ev], 'chưa đi qua ' + ev + ': ' + Object.keys(seen)));
    assert.ok(c.rows('NOTIFICATIONS').some(n => n.event === 'TUTOR_CANCEL_REQUEST'), 'có xin huỷ');
    const mails = env.state.mails.filter(m => m.to === ADMIN_TO && !isDigest(m) && !/cập nhật|Lỗi hệ thống|Đăng ký/.test(m.subject) && !/\] Gói SP\d+ \(/.test(m.subject));   // đổi trạng thái gói không phải thư về một buổi
    assert.ok(mails.length >= 15, 'số thư: ' + mails.length);
    mails.forEach(m => assert.ok(/#gid=BOOKINGS&amp;range=A\d+">BK\d{6}<\/a>/.test(m.htmlBody), m.subject + ' thiếu mã BK có link'));
  });

  t('I445', 'Soát F5: mọi lời gọi notify_, note_ trong src/ nói về một buổi (ngày giờ buổi, mã buổi) đều đưa mã cho thông báo (entity BOOKING hoặc booking_id)', () => {
    const dir = path.join(__dirname, '..', 'src'), bad = [];
    let lessons = 0;
    fs.readdirSync(dir).filter(n => n.endsWith('.gs')).forEach(file => {
      const src = fs.readFileSync(path.join(dir, file), 'utf8'), re = /(?<!function )\b(notify_|note_)\(/g;
      let m;
      while ((m = re.exec(src))) {
        let depth = 1, i = re.lastIndex;
        for (; i < src.length && depth; i++) { if (src[i] === '(') depth++; else if (src[i] === ')') depth--; }
        const call = src.substring(m.index, i);
        if (!/fmtDay(Vi|En)_\((b|booking|p\.row|a)\.date|whenVi|booking_id|blockers|'BOOKING'/.test(call)) continue;
        lessons++;
        if (!/entity: 'BOOKING'|booking_id:/.test(call)) bad.push(file + ': ' + call.substring(0, 80));
      }
    });
    assert.ok(lessons >= 12, 'đã quét ' + lessons);
    assert.deepStrictEqual(bad, []);
  });

  t('I446', 'Soát F7, F11 (D27): nhật ký chỉ vào email qua đúng hai hành động được đọc; buổi đang học chọn được kết quả nhưng chưa vào dải nhắc, còn nút Meet tới khi kết thúc', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const reader = String(api.digestActivity_);
    Object.keys(api.DIGEST_LOG_COUNTED_).forEach(a => assert.ok(reader.indexOf("'" + a + "'") !== -1, a + ' khai là vào email mà không nơi nào đọc'));
    const [a] = bookDays(c, 'S003', [13]);
    api.withLock_(() => api.table_('BOOKINGS').update(api.table_('BOOKINGS').byId(a), { meet_link: 'https://meet.google.com/abc' }));
    api.clearDbCache_();
    const tt = login(api, 'T001');
    c.at('2026-10-13 19:10');
    let home = api.apiTutorHome(tt).data;
    const x = home.schedule.toConfirm[0];
    assert.deepStrictEqual([x.bookingId, x.ended, !!x.meetLink, !!x.dueAt, home.banners.length], [a, false, true, true, 0]);
    c.at('2026-10-13 19:30');
    home = api.apiTutorHome(tt).data;
    assert.deepStrictEqual([home.schedule.toConfirm[0].ended, home.banners.length], [true, 1]);
  });

  t('I447', '8.2.1 (BL219): cắt thông báo dài không đứt mã BK; mã của buổi bị cắt mất được nêu ở cuối; không vượt độ dài', () => {
    const { api } = mk('2026-10-12 10:00'), id = n => 'BK' + String(n).padStart(6, '0');
    for (let pad = 280; pad <= 300; pad++) {
      const out = api.noticeText_('x'.repeat(pad) + ' ' + id(7) + ' còn chữ phía sau nữa', { entity: 'BOOKING', entity_id: id(7) }, 300);
      assert.ok(out.length <= 300 && out.indexOf(id(7)) !== -1 && !/B(K\d{0,5})?(?!\w)/.test(out.replace(/BK\d{6}/g, '')), pad + ': ' + out.slice(-30));
    }
    const ids = Array.from({ length: 14 }, (_, i) => id(i + 1)), long = ids.map(x => x + ' Thứ Ba 13/10 19:00 của học viên').join(', ');
    const out = api.noticeText_(long, { booking_id: ids }, 300);
    assert.ok(out.length <= 300, String(out.length)); ids.forEach(x => assert.ok(out.indexOf(x) !== -1, x));
    assert.strictEqual(api.noticeText_('ngắn ' + id(1), { booking_id: id(1) }, 300), 'ngắn ' + id(1));
  });
};
