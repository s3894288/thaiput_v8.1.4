/**
 * digest.js · Test email tổng hợp trưa và tối (8.1.11). Được integration.js gọi: require('./digest')(t).
 * Lịch mặc định: thứ Hai 12/10/2026 10:00; tuần 12 đến 18/10 mở 19:00 đến 21:00.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { load } = require('./load');
const { mk, K, EMAIL } = require('./scenarios');
const { D } = require('./fixtures');
const fxio = require('./tools/fixture_io');

const ADMIN = 'admin.karn@gmail.com';
const ADMIN_TO = 'admin@thaiput.vn';

const isDigest = (m) => m.subject.indexOf('[Tổng hợp') === 0 || m.subject.indexOf('[Summary') === 0;
const digests = (c) => c.env.state.mails.filter(isDigest);
/** Mọi mã thông báo xuất hiện trong các email tổng hợp (mỗi lần xuất hiện một phần tử). */
const idsIn = (mails) => mails.reduce((all, m) => all.concat(m.htmlBody.match(/N\d{7}(?!\d)/g) || []), []);
const notifs = (c) => c.rows('NOTIFICATIONS');
const job = (c, at) => { c.at(at); return c.api.hourlyJob(); };
const say = (c, at, msg, event, extra) => { c.at(at); c.api.notify_(event || 'BOOKED', Object.assign({ message: msg, message_en: 'en ' + msg }, extra || {})); };
const cfgSet = (c, k, v) => {
  c.api.clearDbCache_();
  c.api.withLock_(() => { const t = c.api.table_('CONFIG'), r = t.byId(k); if (r) t.update(r, { value: String(v) }); else t.insert({ key: k, value: String(v) }); });
  c.api.clearConfigCache_();
};
/** Mỗi dòng NOTIFICATIONS thoả điều kiện nằm đúng MỘT lần trong các email tổng hợp; không có mã lạ. */
function exactlyOnce(c, rows) {
  const seen = {};
  idsIn(digests(c)).forEach(id => { seen[id] = (seen[id] || 0) + 1; });
  const bad = rows.filter(n => seen[n.notif_id] !== 1).map(n => n.notif_id + ' ' + n.event + ' ×' + (seen[n.notif_id] || 0));
  assert.deepStrictEqual(bad, [], 'mỗi sự kiện đúng một lần');
}
/** Làm hỏng mọi đường gửi của email tổng hợp; trả hàm khôi phục. fail(m) trả true thì ném lỗi. */
function breakMail(c, fail) {
  const G = c.env.globals.GmailApp, M = c.env.globals.MailApp, g = G.sendEmail, m = M.sendEmail;
  G.sendEmail = (to, subject, body, o) => { if (fail({ subject })) throw new Error('Service invoked too many times (giả lập)'); return g(to, subject, body, o); };
  M.sendEmail = (a, b, d) => { const x = typeof a === 'object' ? a : { subject: b }; if (fail(x)) throw new Error('Service invoked too many times (giả lập)'); return m(a, b, d); };
  return () => { G.sendEmail = g; M.sendEmail = m; };
}

module.exports = function (t) {
  t('I300', '8.1.11 D2: trưa và tối chia đúng kỳ qua nhiều ngày (trước 12h, giữa 12h và 21h, sau 21h vào trưa hôm sau, đúng 12:00:00 và 21:00:00); mỗi notif_id đúng một lần, mọi kênh EMAIL, DIGEST, LOG; không sót dòng nào', () => {
    const c = mk();
    say(c, '2026-10-12 09:00', 'sáng', 'BOOKED');
    say(c, '2026-10-12 12:00:00', 'đúng mười hai giờ', 'STUDENT_CANCELLED');
    job(c, '2026-10-12 12:00:00');
    assert.strictEqual(digests(c).length, 1, 'email trưa');
    assert.ok(/sáng/.test(digests(c)[0].htmlBody) && /đúng mười hai giờ/.test(digests(c)[0].htmlBody), 'trưa gồm tới đúng 12:00:00');
    assert.ok(/\[Tổng hợp trưa 12\/10\/2026\]/.test(digests(c)[0].subject) && /\[Summary noon 12/.test(digests(c)[0].subject), digests(c)[0].subject);
    say(c, '2026-10-12 12:00:01', 'sau trưa', 'RESULT_COMPLETED');
    say(c, '2026-10-12 21:00:00', 'đúng hai mốt giờ', 'RESULT_COMPLETED');
    job(c, '2026-10-12 21:00:00');
    const pm = digests(c)[1];
    assert.ok(pm && /sau trưa/.test(pm.htmlBody) && /đúng hai mốt giờ/.test(pm.htmlBody) && !/>sáng</.test(pm.htmlBody) && /Tổng hợp tối/.test(pm.subject));
    say(c, '2026-10-12 21:00:01', 'đêm một', 'BOOKED');
    say(c, '2026-10-12 23:30', 'đêm hai', 'MAIL_FAILED');
    job(c, '2026-10-12 23:35');
    assert.strictEqual(digests(c).length, 2, 'sau mốc tối đã gửi thì không gửi thêm trong ngày');
    job(c, '2026-10-13 11:59'); assert.strictEqual(digests(c).length, 2, 'chưa tới 12h');
    job(c, '2026-10-13 12:10');
    const am2 = digests(c)[2];
    assert.ok(/đêm một/.test(am2.htmlBody) && /đêm hai/.test(am2.htmlBody), 'sau 21h vào email trưa hôm sau');
    say(c, '2026-10-13 14:00', 'chiều hôm sau', 'BOOKED');
    job(c, '2026-10-13 21:10');
    exactlyOnce(c, notifs(c));
    assert.ok(notifs(c).every(n => n.digest_at instanceof Date));
    digests(c).forEach(m => assert.strictEqual(m.to, ADMIN_TO, 'chỉ gửi admin'));
  });

  t('I301', '8.1.11 A1: job lỡ lượt, chạy lại, khoá bận, gửi thư hỏng: không mất sự kiện, không gửi đôi', () => {
    const c = mk(), { env } = c;
    say(c, '2026-10-12 09:00', 'một');
    job(c, '2026-10-12 16:05');
    assert.strictEqual(digests(c).length, 1, 'lỡ 12h đến 15h thì lượt sau gửi bù');
    job(c, '2026-10-12 17:05'); job(c, '2026-10-12 17:06');
    assert.strictEqual(digests(c).length, 1, 'chạy lại không gửi đôi');
    // Lỡ cả buổi tối (job chết tới sáng): trưa hôm sau gồm đủ.
    say(c, '2026-10-12 20:00', 'tối bị lỡ');
    say(c, '2026-10-13 08:00', 'sáng sau');
    job(c, '2026-10-13 08:05'); assert.strictEqual(digests(c).length, 1);
    env.state.lockBusy = true; assert.strictEqual(job(c, '2026-10-13 12:05'), null); env.state.lockBusy = false;
    assert.strictEqual(digests(c).length, 1, 'khoá bận: chưa gửi');
    const restore = breakMail(c, (m) => /Tổng hợp/.test(m.subject));
    job(c, '2026-10-13 13:05');
    restore();
    assert.strictEqual(digests(c).length, 1);
    assert.ok(notifs(c).filter(n => /tối bị lỡ|sáng sau/.test(n.message)).every(n => !n.digest_at), 'gửi hỏng: không đánh dấu');
    job(c, '2026-10-13 14:05');
    assert.strictEqual(digests(c).length, 2, 'giờ sau gửi lại');
    assert.ok(/tối bị lỡ/.test(digests(c)[1].htmlBody) && /sáng sau/.test(digests(c)[1].htmlBody) && /Không gửi được email ADMIN_DIGEST/.test(digests(c)[1].htmlBody));
    exactlyOnce(c, notifs(c));
  });

  t('I302', '8.1.11 D2: tắt một lượt bằng -1 thì email còn lại gồm đủ cả ngày; tắt cả hai thì không gửi, bật lại không dồn cả kỳ đã tắt', () => {
    let c = mk(); cfgSet(c, 'DIGEST_NOON_HOUR', -1);
    say(c, '2026-10-12 09:00', 'sáng'); say(c, '2026-10-12 15:00', 'chiều');
    job(c, '2026-10-12 12:05'); assert.strictEqual(digests(c).length, 0);
    job(c, '2026-10-12 21:05'); assert.strictEqual(digests(c).length, 1); exactlyOnce(c, notifs(c));
    c = mk(); cfgSet(c, 'DIGEST_HOUR', -1);
    say(c, '2026-10-12 09:00', 'sáng'); job(c, '2026-10-12 12:05');
    say(c, '2026-10-12 15:00', 'chiều'); job(c, '2026-10-12 21:05');
    assert.strictEqual(digests(c).length, 1, 'chỉ còn lượt trưa');
    job(c, '2026-10-13 12:05'); assert.strictEqual(digests(c).length, 2); exactlyOnce(c, notifs(c));
    c = mk(); cfgSet(c, 'DIGEST_HOUR', -1); cfgSet(c, 'DIGEST_NOON_HOUR', -1);
    say(c, '2026-10-12 09:00', 'lúc tắt'); job(c, '2026-10-12 21:05');
    cfgSet(c, 'DIGEST_HOUR', 21);
    say(c, '2026-10-20 09:00', 'sau khi bật'); job(c, '2026-10-20 21:05');
    assert.strictEqual(digests(c).length, 1);
    assert.ok(!/lúc tắt/.test(digests(c)[0].htmlBody.split('Lỗi hệ thống')[1] || digests(c)[0].htmlBody.split('Buổi học: đặt')[1]), 'sự kiện cũ lúc tắt không dồn vào');
  });

  t('I303', '8.1.11 D4, A5: không sự kiện, không việc chờ thì không gửi; chỉ sự kiện kỹ thuật INFO không đủ để gửi nhưng được liệt kê khi có thư; việc chờ cũ chỉ gửi ở lượt tối', () => {
    const c = mk();
    job(c, '2026-10-12 12:05'); job(c, '2026-10-12 21:05');
    assert.strictEqual(digests(c).length, 0, 'trống thì không gửi');
    say(c, '2026-10-13 01:00', 'tổng kết đêm', 'CALENDAR_NIGHTLY');
    job(c, '2026-10-13 12:05'); job(c, '2026-10-13 14:05');
    assert.strictEqual(digests(c).length, 0, 'chỉ sự kiện kỹ thuật: không gửi');
    say(c, '2026-10-13 15:00', 'có đặt buổi', 'BOOKED');
    job(c, '2026-10-13 21:05');
    assert.ok(digests(c).length === 1 && /tổng kết đêm/.test(digests(c)[0].htmlBody), 'được liệt kê khi có thư');
    exactlyOnce(c, notifs(c));
    // Việc chờ cũ: một đăng ký chờ duyệt, không có sự kiện mới.
    const r = c.api.submitRegistration_(c.form());
    job(c, '2026-10-14 12:05');
    assert.strictEqual(digests(c).length, 2, 'đăng ký mới là sự kiện mới');
    job(c, '2026-10-14 21:05');
    assert.strictEqual(digests(c).length, 3);
    const n = digests(c).length;
    job(c, '2026-10-15 12:05'); assert.strictEqual(digests(c).length, n, 'việc chờ cũ: không nhắc ở lượt trưa');
    job(c, '2026-10-15 21:05'); assert.strictEqual(digests(c).length, n + 1, 'nhắc ở lượt tối');
    const last = digests(c).pop();
    assert.ok(last.htmlBody.indexOf(r.regId) !== -1 && /Đăng ký chờ duyệt/.test(last.htmlBody) && /admin_action: Duyệt hoặc Từ chối/.test(last.htmlBody));
    assert.ok(/0 sự kiện · \d+ việc cần xử lý/.test(last.subject), last.subject);
  });

  t('I304', '8.1.11 A4: 500 sự kiện: chia phần đánh số, mỗi phần dưới 102 KB, đủ và đúng một lần; hỏng giữa chừng thì lượt sau chỉ gửi phần còn lại', () => {
    const c = mk();
    c.at('2026-10-12 10:00');
    c.api.withLock_(() => { for (let i = 0; i < 500; i++) c.api.notify_(['BOOKED', 'RESULT_COMPLETED', 'STUDENT_CANCELLED', 'REASSIGNED', 'SLOTS_ADMIN'][i % 5],
      { entity: 'BOOKING', entity_id: 'BK' + String(900000 + i), student_id: 'S003', tutor_id: 'T001', message: 'Học viên 3 đặt buổi số ' + i + ' · Thứ 4 14/10 19:00 với tutor Vân, ghi chú dài để thử cỡ thư ' + i,
        message_en: 'Student 3 booked lesson number ' + i + ' on Wed 14/10 19:00 with tutor Vân, long note to test the mail size ' + i }); });
    let calls = 0;
    const restore = breakMail(c, (m) => /Tổng hợp/.test(m.subject) && ++calls === 2);
    job(c, '2026-10-12 12:05');
    restore();
    assert.strictEqual(digests(c).length, 1, 'phần 2 hỏng: dừng');
    const first = idsIn(digests(c)).length;
    assert.ok(first > 0 && first < 500, "phần đầu: " + first);
    assert.strictEqual(notifs(c).filter(n => n.digest_at).length, first, 'chỉ đánh dấu phần đã gửi');
    job(c, '2026-10-12 13:05');
    assert.ok(digests(c).length >= 3, 'số phần: ' + digests(c).length);
    digests(c).forEach(m => assert.ok(Buffer.byteLength(m.htmlBody, 'utf8') < 102000, 'cỡ ' + Buffer.byteLength(m.htmlBody, 'utf8')));
    assert.ok(/phần 1\/\d/.test(digests(c)[0].subject) && /Phần 2\/\d/.test(digests(c)[2].htmlBody), digests(c)[0].subject);
    exactlyOnce(c, notifs(c).filter(n => n.channel !== 'x' && new Date(n.time) <= new Date(2026, 9, 12, 12, 5)));
    const all = digests(c).map(m => m.htmlBody).join('');
    for (let i = 0; i < 500; i += 1) assert.ok(all.indexOf('đặt buổi số ' + i + ' ·') !== -1, 'thiếu buổi ' + i);
  });

  t('I305', '8.1.11 D5: lần đầu sau nâng cấp chỉ lấy từ email tổng hợp trước hoặc 24 giờ gần nhất; không gửi lại, không ghi vào dòng cũ', () => {
    const c = mk();
    const row = (id, at, msg, digestAt) => ({ notif_id: id, time: at, level: 'INFO', event: 'BOOKED', channel: 'DIGEST', message: msg, message_en: msg, digest_at: digestAt || '', read: false });
    c.putRows('NOTIFICATIONS', [row('N0000001', D(8, 10), 'ba ngày trước'), row('N0000002', new Date(2026, 9, 11, 15, 0), 'trước mốc 24 giờ còn trong kỳ cũ', new Date(2026, 9, 11, 21, 0)),
      row('N0000003', new Date(2026, 9, 11, 20, 0), 'trước email tổng hợp cũ'), row('N0000004', new Date(2026, 9, 11, 22, 0), 'sau email tổng hợp cũ')]);
    job(c, '2026-10-12 12:05');
    assert.deepStrictEqual(idsIn(digests(c)).filter(x => x <= 'N0000004'), ['N0000004']);
    const rows = notifs(c);
    ['N0000001', 'N0000003'].forEach(id => assert.ok(!rows.find(n => n.notif_id === id).digest_at, id + ' không bị ghi'));
    assert.strictEqual(c.keyOf(rows.find(n => n.notif_id === 'N0000002').digest_at), '2026-10-11', 'mốc cũ giữ nguyên');
    // Gửi hỏng nhiều ngày thì sự kiện vẫn không rơi khỏi kỳ (mốc ghi một lần).
    say(c, '2026-10-13 09:00', 'kẹt thư');
    const restore = breakMail(c, (m) => /Tổng hợp/.test(m.subject));
    job(c, '2026-10-13 12:05'); job(c, '2026-10-13 21:05'); job(c, '2026-10-14 12:05');
    restore();
    job(c, '2026-10-16 12:05');
    assert.ok(/kẹt thư/.test(digests(c).pop().htmlBody));
  });

  t('I306', '8.1.11 A3, A6: link theo mã lấy lúc gửi (dòng đã dời, mã nhiều buổi), dòng không còn thì ghi rõ; chữ người dùng được thoát; việc chờ đủ loại kèm cách xử lý; mẫu admin đã sửa với biến cũ vẫn đủ nội dung', () => {
    const c = mk(), { api, env } = c;
    const [a, b] = c.book('S003', [[K(14, 10), '19:00'], [K(15, 10), '19:00']]);
    const [d] = c.book('S005', [[K(16, 10), '19:00']]);
    api.clearDbCache_();
    api.withLock_(() => {
      api.table_('USERS').update(api.table_('USERS').byId('S003'), { name: '<img src=x onerror=1>' });
      const bk = api.table_('BOOKINGS');
      bk.update(bk.byId(a.bookingId), { status: 'TECH_ISSUE', tech_fault: 'TUTOR' });
      bk.update(bk.byId(b.bookingId), { status: 'PENDING_REASSIGN' });
      api.table_('EMAIL_TEMPLATES').insert({ key: 'ADMIN_DIGEST', active: true, subject_vi: 'MẪU RIÊNG {{date}} {{count}}', title_vi: 'x', body_vi: '{{summary_html}}\n\n{{table_html}}', subject_en: '-', title_en: '-', body_en: '-' });
      api.clearContentCache_();
    });
    say(c, '2026-10-16 10:30', 'lỗi nặng <script>', 'DATA_INVARIANT', { entity: 'BOOKING', entity_id: a.bookingId + ',' + d.bookingId + ',BK777777' });
    say(c, '2026-10-16 10:31', 'lỗi không mã', 'SYSTEM_ERROR');
    // Sắp xếp lại tab BOOKINGS: dòng a đổi chỗ với d.
    const sh = env.state.spreadsheets.DB_STAGING_TEST.sheets.BOOKINGS;
    const v = sh.values, tmp = v[1]; v[1] = v[3]; v[3] = tmp; api.clearDbCache_();
    c.at('2026-10-16 21:05'); api.hourlyJob();
    const m = env.state.mails.filter(x => /^MẪU RIÊNG/.test(x.subject));
    assert.strictEqual(m.length, 1, 'mẫu admin sửa được dùng');
    const h = m[0].htmlBody;
    assert.ok(h.indexOf('<img src=x') === -1 && h.indexOf('<script>') === -1 && h.indexOf('&lt;script&gt;') !== -1, 'thoát HTML');
    const rowOf = (id) => api.table_('BOOKINGS').byId(id)._row;
    [a.bookingId, b.bookingId, d.bookingId].forEach(id => assert.ok(h.indexOf('#gid=BOOKINGS&amp;range=A' + rowOf(id) + '">' + id + '</a>') !== -1, 'link đúng dòng hiện tại của ' + id));
    assert.ok(h.indexOf('BK777777 (không còn trong bảng)') !== -1);
    assert.ok(/#gid=USERS&amp;range=A\d+">S003</.test(h), 'link học viên');
    assert.ok(/#gid=NOTIFICATIONS&amp;range=A\d+">N\d{7}</.test(h), 'sự kiện không có mã nào thì link tới chính thông báo');
    ['Buổi kỹ thuật chưa xác định lỗi', 'Buổi kẹt ở Chờ đổi tutor', 'Buổi đã xong, tutor chưa chọn kết quả', 'Thông báo Khẩn chưa đọc'].forEach(x => assert.ok(h.indexOf(x) !== -1, 'thiếu việc: ' + x));
    assert.ok(h.indexOf('Việc cần xử lý') < h.indexOf('Số liệu') && h.indexOf('Số liệu') < h.indexOf('Lỗi hệ thống và dữ liệu'), 'thứ tự: việc, số liệu, sự kiện');
  });

  t('I307', '8.1.11 A2: mọi việc làm thay đổi buổi, gói, tiền, tài khoản đều có thông báo (kênh LOG: không thêm email rời cho admin)', () => {
    const c = mk(), { api, env } = c;
    const adminMails = () => env.state.mails.filter(m => m.to === ADMIN_TO && !isDigest(m)).length;
    job(c, '2026-10-12 10:00');   // lượt đầu ghi mốc
    const count = (ev) => notifs(c).filter(n => n.event === ev).length;
    const [a, b, d] = c.book('S003', [[K(13, 10), '19:00'], [K(14, 10), '19:00'], [K(15, 10), '19:00']]);
    const [e] = c.book('S005', [[K(16, 10), '19:00']]);
    c.book('S001', [[K(17, 10), '19:00']]);
    const reg = api.submitRegistration_(c.form()), reg2 = api.submitRegistration_(c.form({ email: 'new2@test.com' }));
    api.clearDbCache_();
    const n0 = adminMails();
    assert.ok(api.approveRegistration_(reg.regId, ADMIN).ok); api.clearDbCache_();
    assert.ok(api.rejectRegistration_(reg2.regId, ADMIN, 'chưa thấy tiền').ok); api.clearDbCache_();
    assert.ok(api.adminCancelBooking_(d.bookingId, ADMIN, 'học viên nhờ').ok); api.clearDbCache_();
    assert.ok(api.setSlotsByAdmin_('T001', [{ date: K(17, 10), slot: '10:00', open: true }], ADMIN).ok); api.clearDbCache_();
    c.at('2026-10-13 19:40');
    assert.ok(api.adminSetResult_(a.bookingId, ADMIN, 'TECH_ISSUE').ok); api.clearDbCache_();
    assert.ok(api.adminSetTechFault_(a.bookingId, ADMIN, 'OBJECTIVE').ok); api.clearDbCache_();
    c.at('2026-10-14 19:40');
    assert.ok(api.adminMarkTutorAbsent_(b.bookingId, ADMIN, { confirm: true }).ok); api.clearDbCache_();
    assert.ok(api.suspendStudent_('S007', ADMIN).ok); api.clearDbCache_();
    assert.ok(api.unsuspendStudent_('S007', ADMIN).ok); api.clearDbCache_();
    // Tutor của buổi e xin huỷ, admin chọn huỷ buổi.
    const bk = c.row('BOOKINGS', e.bookingId);
    api.setAvailabilityFor_(bk.tutor_id, [{ date: K(16, 10), slot: '19:00', open: false }], 'tutor'); api.clearDbCache_();
    api.setAvailabilityFor_(bk.tutor_id, [{ date: K(16, 10), slot: '19:00', open: true }], 'tutor'); api.clearDbCache_();   // rút
    assert.ok(/rút yêu cầu huỷ/.test(notifs(c).filter(n => n.event === 'TUTOR_CANCEL_DECIDED').pop().message));
    api.clearDbCache_();
    api.setAvailabilityFor_(bk.tutor_id, [{ date: K(16, 10), slot: '19:00', open: false }], 'tutor'); api.clearDbCache_();
    const av = api.table_('AVAILABILITY').all().find(x => x.status === 'CANCEL_PENDING');
    assert.ok(api.decideTutorCancel_(av.avail_id, 'Duyệt, huỷ buổi', ADMIN).ok); api.clearDbCache_();
    assert.ok(api.lockTutor_('T004', ADMIN).ok); api.clearDbCache_();
    api.setMaintMode_('READONLY', ADMIN); api.setMaintMode_('OFF', ADMIN);
    const want = { REG_APPROVED: 1, REG_REJECTED: 1, ADMIN_CANCELLED: 1, SLOTS_ADMIN: 1, ADMIN_RESULT: 1, TECH_FAULT_SET: 1, TUTOR_ABSENT: 1, STUDENT_SUSPENSION: 2, TUTOR_CANCEL_DECIDED: 2, TUTOR_CANCELLED: 1, USER_ACCOUNT: 1, MAINTENANCE_CHANGED: 2 };
    Object.keys(want).forEach(ev => assert.strictEqual(count(ev), want[ev], ev));
    assert.ok(count('PACKAGE_STATUS') >= 1, 'gói kích hoạt (chốt ngày bắt đầu)');
    assert.ok(notifs(c).filter(n => want[n.event] || n.event === 'PACKAGE_STATUS').every(n => n.message && n.message_en && n.channel === 'LOG'));
    const appr = notifs(c).find(n => n.event === 'REG_APPROVED');
    assert.ok(/R\d{5}/.test(appr.message) && /SP\d{5}/.test(appr.message) && /PM\d{5}/.test(appr.message) && /1\.790\.000đ/.test(appr.message), appr.message);
    assert.ok(/học viên nhờ/.test(notifs(c).find(n => n.event === 'ADMIN_CANCELLED').message));
    // Chỉ email Khẩn, Cần xử lý vốn có (đăng ký, xin huỷ...); các sự kiện mới không gửi thư rời.
    const extra = env.state.mails.filter(m => m.to === ADMIN_TO && /REG_APPROVED|ADMIN_RESULT|PACKAGE_STATUS|SLOTS_ADMIN|TUTOR_CANCELLED/.test(m.htmlBody) && !isDigest(m));
    assert.strictEqual(extra.length, 0);
    assert.strictEqual(adminMails() - n0, 2, 'chỉ 2 email rời: hai lần tutor xin huỷ');
    job(c, '2026-10-14 21:05');
    exactlyOnce(c, notifs(c));
  });

  t('I308', '8.1.11 C1: nâng từ 8.1.10 không đổi một ô dữ liệu cũ; email đầu tiên chỉ gồm sự kiện sau email tổng hợp cũ', () => {
    const { api, env } = load({ props: {} }), data = fxio.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'db_8_1_10.json'), 'utf8'));
    fxio.rebaseRealClock(data, Date.now());
    fxio.restore(env, data);
    env.state.activeUserEmail = env.state.effectiveUserEmail;
    const db = env.state.spreadsheets[env.state.props.DB_ID_STAGING];
    const names = ['BOOKINGS', 'PAYMENTS', 'USERS', 'STUDENT_PACKAGES', 'AVAILABILITY', 'REGISTRATIONS', 'NOTIFICATIONS', 'ACTIVITY_LOG', 'PACKAGES', 'CONFIG'];
    const snap = () => names.map(n => db.sheets[n].values.map(r => JSON.stringify(r)));
    const before = snap(), prevDigest = (() => { api.clearDbCache_(); return Math.max.apply(null, api.table_('NOTIFICATIONS').all().filter(n => n.digest_at).map(n => +n.digest_at)); })();
    api.setSimNow_('2026-11-19 09:00');
    assert.ok(api.setupFirstRun().ok);
    const after = snap();
    names.forEach((n, i) => before[i].forEach((row, j) => { if (!(n === 'CONFIG' && /DIGEST_NOON_HOUR/.test(row))) assert.strictEqual(after[i][j], row, n + ' dòng ' + (j + 1)); }));
    api.clearDbCache_();
    const old = api.table_('NOTIFICATIONS').all().filter(n => +n.time < prevDigest).map(n => n.notif_id);
    api.setSimNow_('2026-11-19 12:05'); api.hourlyJob();
    const mails = env.state.mails.filter(isDigest);
    assert.strictEqual(mails.length, 1);
    const sent = idsIn(mails);
    assert.ok(sent.length >= 1 && old.length >= 1 && sent.every(id => old.indexOf(id) === -1), 'không gửi lại sự kiện cũ');
    const fresh = api.table_('NOTIFICATIONS').all().filter(n => +n.time > prevDigest && +n.time <= +new Date(2026, 10, 19, 12, 5)).map(n => n.notif_id);
    assert.ok(fresh.length >= 1 && fresh.every(id => sent.indexOf(id) !== -1), 'sự kiện sau email cũ có trong email đầu tiên');
  });

  t('I310', '8.1.11 D9: thông báo chưa đọc một mình không làm gửi email; việc chờ thật thì gửi; Khẩn và Cần xử lý chưa đọc quá 7 ngày chỉ đếm theo loại kèm link, mới hơn thì liệt kê từng dòng', () => {
    const c = mk(), row = (id, at, level, event, msg) => ({ notif_id: id, time: at, level, event, channel: 'EMAIL', message: msg, message_en: msg, digest_at: at, read: false });
    c.putRows('NOTIFICATIONS', [row('N0000001', D(1, 10), 'CRITICAL', 'SYSTEM_ERROR', 'lỗi rất cũ'), row('N0000002', D(1, 10), 'WARNING', 'STUDENT_CANCELLED', 'huỷ rất cũ'), row('N0000003', D(11, 10), 'CRITICAL', 'SYSTEM_ERROR', 'lỗi hôm qua')]);
    job(c, '2026-10-12 12:05'); job(c, '2026-10-12 21:05'); job(c, '2026-10-13 21:05');
    assert.strictEqual(digests(c).length, 0, 'chỉ có thông báo chưa đọc: không gửi');
    c.api.submitRegistration_(c.form());
    job(c, '2026-10-14 12:05'); job(c, '2026-10-14 21:05');
    assert.strictEqual(digests(c).length, 2, 'sự kiện mới ở trưa, việc chờ thật ở tối');
    const h = digests(c)[1].htmlBody;
    assert.ok(/lỗi hôm qua/.test(h) && !/lỗi rất cũ|huỷ rất cũ/.test(h), 'quá 7 ngày không liệt kê từng dòng');
    assert.ok(/Thêm 2 thông báo chưa đọc cũ hơn 7 ngày: Khẩn \([^)]*×1\); Cần xử lý \([^)]*×1\)/.test(h) && /#gid=NOTIFICATIONS">Mở tab NOTIFICATIONS/.test(h), h.substring(h.indexOf('Thêm '), h.indexOf('Thêm ') + 200));
  });

  t('I311', '8.1.11 D10: giờ tutor tự mở, đóng gộp một dòng mỗi tutor; ô sửa tay gộp theo tab và người sửa, kèm link; hai loại này một mình không làm gửi email; mỗi việc chỉ nhắc một lần, gửi hỏng thì còn nguyên', () => {
    const c = mk(), { api } = c;
    const edit = (tab, detail) => api.logMenu_({ user: { getEmail: () => ADMIN } }, 'SHEET_EDIT', tab, '', detail);
    job(c, '2026-10-12 10:00');
    c.at('2026-10-12 10:30');
    api.setAvailabilityFor_('T001', [{ date: K(20, 10), slot: '10:00', open: true }, { date: K(20, 10), slot: '11:00', open: true }, { date: K(20, 10), slot: '12:00', open: true }], 'van@tutor.test'); api.clearDbCache_();
    c.at('2026-10-12 10:40');
    api.setAvailabilityFor_('T001', [{ date: K(20, 10), slot: '12:00', open: false }], 'van@tutor.test'); api.clearDbCache_();
    edit('BOOKINGS', 'G5 (status): "a" → "b"'); edit('BOOKINGS', 'A1:B3 ×6: A1="x"'); edit('USERS', 'C2 (name): "a" → "b"');
    // Dòng ghi muộn mang giờ cũ hơn (nằm sau trong nhật ký) không đè lần đổi mới hơn của cùng giờ.
    const closed = c.rows('ACTIVITY_LOG').filter(l => l.action === 'AVAIL_CLOSE').pop().entity_id;
    c.putRows('ACTIVITY_LOG', [{ time: new Date(2026, 9, 12, 10, 35), actor: 'van@tutor.test', action: 'AVAIL_OPEN', entity: 'AVAILABILITY', entity_id: closed, detail: '' }]);
    api.clearDbCache_();
    job(c, '2026-10-12 12:05'); job(c, '2026-10-12 21:05');
    assert.strictEqual(digests(c).length, 0, 'một mình không làm gửi thư');
    say(c, '2026-10-13 09:00', 'có việc');
    const restore = breakMail(c, (m) => /Tổng hợp/.test(m.subject));
    job(c, '2026-10-13 12:05'); restore();
    job(c, '2026-10-13 13:05');
    assert.strictEqual(digests(c).length, 1);
    const h = digests(c)[0].htmlBody;
    assert.ok(/Tutor Vân tự đổi giờ dạy: mở 2 giờ, đóng 1 giờ/.test(h) && /#gid=USERS&amp;range=A\d+">T001</.test(h), 'một dòng mỗi tutor');
    assert.ok(h.indexOf('tab BOOKINGS · ' + ADMIN + ': 7 ô') !== -1 && h.indexOf('tab USERS · ' + ADMIN + ': 1 ô') !== -1, 'gộp theo tab và người sửa');
    assert.ok(/#gid=ACTIVITY_LOG&amp;range=A\d+">Mở ACTIVITY_LOG/.test(h));
    say(c, '2026-10-13 15:00', 'việc nữa');
    job(c, '2026-10-13 21:05');
    assert.ok(digests(c).length === 2 && !/tự đổi giờ dạy|Sửa tay trong Sheets/.test(digests(c)[1].htmlBody), 'không nhắc lại');
    // Dòng nhật ký còn trong hàng chờ (khoá bận lúc ghi) mang giờ cũ: mốc không vượt qua nó.
    c.at('2026-10-14 08:00'); c.env.state.lockBusy = true; edit('CONFIG', 'B2 (value): "1" → "2"'); c.env.state.lockBusy = false;
    c.at('2026-10-14 12:05');
    assert.ok(api.digestLogCutoff_(api.getNow_()) < +new Date(2026, 9, 14, 8, 0), 'chừa dòng còn trong hàng chờ');
    say(c, '2026-10-14 09:00', 'việc ba'); job(c, '2026-10-14 12:05');
    assert.ok(/tab CONFIG · [^:]+: 1 ô/.test(digests(c)[2].htmlBody), 'dòng từ hàng chờ có trong email');
  });

  t('I309', '8.1.11: digestSlot_ chọn đúng lượt; digestPack_ không bỏ mảnh nào và lặp tiêu đề nhóm khi sang phần', () => {
    const { api } = load();
    const s = (h, n, e) => { const x = api.digestSlot_(h, n, e); return x ? x.key + (x.last ? '*' : '') : '-'; };
    assert.deepStrictEqual([s(11, 12, 21), s(12, 12, 21), s(20, 12, 21), s(21, 12, 21), s(13, -1, 21), s(22, 12, -1), s(9, -1, -1), s(21, 21, 21)], ['-', 'AM', 'AM', 'PM*', '-', 'AM*', '-', 'PM*']);
    const blocks = [{ html: 'viec' }];
    for (let i = 0; i < 30; i++) blocks.push({ head: '<h3>nhom</h3>', group: 'E1', event: 'e' + i, html: '<tr>' + 'x'.repeat(90) + i + '</tr>' });
    const parts = api.digestPack_(blocks, 1000);
    assert.ok(parts.length > 3 && parts.every(p => p.table.indexOf('<h3>nhom</h3><table') === 0 && /<\/table>$/.test(p.table)));
    assert.deepStrictEqual(parts.reduce((all, p) => all.concat(p.events), []), Array.from({ length: 30 }, (_, i) => 'e' + i));
  });

  t('I312', '8.1.11 F3: mọi hành động logActivity_, logMenu_ trong src/ thuộc đúng một nhóm (có thông báo, dòng gộp trong email, cố ý bỏ); danh sách bỏ trùng Phần O của hướng dẫn', () => {
    const { api } = load(), src = path.join(__dirname, '..', 'src');
    const all = fs.readdirSync(src).filter(f => f.endsWith('.gs')).map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
    const secondArg = (s, i) => { let depth = 0, q = null, n = 0, out = ''; for (; i < s.length; i++) { const ch = s[i];
      if (q) { if (ch === '\\') { i++; continue; } if (ch === q) q = null; if (n === 1) out += ch; continue; }
      if (ch === "'" || ch === '"') { q = ch; if (n === 1) out += ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth++; else if (ch === ')' || ch === ']' || ch === '}') { if (depth === 0) break; depth--; }
      else if (ch === ',' && depth === 0) { n++; if (n === 2) break; continue; }
      if (n === 1) out += ch; } return out; };
    const acts = new Set(), expand = { PACKAGE_: Object.keys(api.PKG_STATUS), MAINTENANCE_: ['OFF', 'READONLY', 'CLOSED'] };
    let m; const re = /(?:logActivity_|logMenu_)\(/g;
    while ((m = re.exec(all))) {
      if (/function\s*$/.test(all.substring(m.index - 9, m.index))) continue;
      const arg = secondArg(all, m.index + m[0].length), lit = (arg.match(/'[A-Z][A-Z_0-9]{2,}'/g) || []).map(x => x.slice(1, -1));
      assert.ok(lit.length, 'tên hành động phải là chữ viết sẵn để phân nhóm được: ' + all.substr(m.index, 100));
      lit.forEach(a => { if (/_$/.test(a)) { assert.ok(expand[a], 'tiền tố mới: ' + a); expand[a].forEach(x => acts.add(a + x)); } else acts.add(a); });
    }
    assert.ok(acts.size >= 90, 'đã quét ' + acts.size);
    const groups = [api.DIGEST_LOG_NOTIFIED_, Object.keys(api.DIGEST_LOG_COUNTED_), Object.keys(api.DIGEST_LOG_SKIPPED_)];
    const bad = Array.from(acts).filter(a => groups.filter(g => g.indexOf(a) !== -1).length !== 1);
    assert.deepStrictEqual(bad, [], 'hành động chưa khai báo hoặc khai báo hai nhóm (Digest.gs)');
    assert.deepStrictEqual([].concat(...groups).filter(a => !acts.has(a)), [], 'khai báo thừa');
    const doc = fs.readFileSync(path.join(__dirname, '..', 'HUONG_DAN_VAN_HANH.md'), 'utf8');
    const part = doc.slice(doc.indexOf('## Phần O.'), doc.indexOf('## Phần P.')), sec = part.slice(part.indexOf('**Cố ý không đưa vào email'));
    const listed = (sec.slice(0, sec.indexOf('\n\n**', 5)).match(/`[A-Z][A-Z_0-9]+`/g) || []).map(x => x.slice(1, -1));
    assert.deepStrictEqual(listed.sort(), Object.keys(api.DIGEST_LOG_SKIPPED_).sort(), 'Phần O phải liệt kê đúng các hành động cố ý bỏ');
  });

  t('I313', '8.1.11 F3: thư nhắc bị bỏ vì gần hết hạn mức, gói mới thêm, chiến dịch marketing, "Đã xử lý" đều vào email tổng hợp; giờ tự đổi và việc đăng nhập không tự làm email được gửi', () => {
    const c = mk(), { api } = c;
    job(c, '2026-10-12 21:05');
    c.at('2026-10-13 09:00');
    api.withLock_(() => { api.logActivity_('van@tutor.test', 'PROFILE_UPDATED', 'USER', 'T001', 'phone'); api.logActivity_('a@b.test', 'LOGIN', 'USER', 'S003', ''); });
    const n0 = digests(c).length;
    job(c, '2026-10-13 21:05');
    assert.strictEqual(digests(c).length, n0, 'chỉ việc nền thì không gửi');
    c.at('2026-10-14 09:00');
    cfgSet(c, 'MAIL_LOW_QUOTA_RESERVE', 100000);
    assert.strictEqual(api.sendMail_('s003@student.test', 'Nhắc', '<p>x</p>', 'REMINDER', 'low'), false);
    assert.strictEqual(api.sendMail_('van@tutor.test', 'Nhắc', '<p>x</p>', 'REMINDER', 'low'), false);
    api.clearDbCache_();
    job(c, '2026-10-14 12:05');
    let m = digests(c).slice(n0);
    assert.strictEqual(m.length, 1, 'chỉ riêng thư bị bỏ đã đủ để gửi');
    assert.ok(/Thư BỊ BỎ[^<]*: 2 thư/.test(m[0].htmlBody) && m[0].htmlBody.indexOf('REMINDER ×2') !== -1 && m[0].htmlBody.indexOf('s003@student.test, van@tutor.test') !== -1, m[0].htmlBody);
    assert.ok(/\] 2 sự kiện · /.test(m[0].subject), 'tiêu đề đếm cả việc chỉ có trong nhật ký: ' + m[0].subject);
    assert.ok(/Người dùng sửa hồ sơ|hồ sơ/i.test(m[0].htmlBody), 'việc nền đi kèm thư có lý do gửi');
    assert.ok(!/LOGIN|Đăng nhập/.test(m[0].htmlBody.split('Hoạt động khác')[1]), 'đăng nhập cố ý bỏ');
    c.at('2026-10-14 15:00');
    assert.ok(api.addPackage_({ code: 'PASS_X', name: 'Gói X', name_en: 'Pack X', type: 'DAYS', days: 30, price_vnd: 100 }, ADMIN).ok); api.clearDbCache_();
    api.withLock_(() => {
      api.logActivity_(ADMIN, 'MARKETING_SENT', 'MARKETING_EMAILS', 'MK001', { sent: 7, failed: 1 });
      api.logActivity_(ADMIN, 'ADMIN_MARK_DONE', 'BOOKING', 'BK000123', { status: 'NOT_COMPLETED' });
    });
    api.clearDbCache_();
    job(c, '2026-10-14 21:05');
    m = digests(c).slice(n0 + 1);
    assert.strictEqual(m.length, 1);
    const h = m[0].htmlBody;
    assert.ok(h.indexOf('PASS_X') !== -1 && h.indexOf('(đã gửi 7, lỗi 1)') !== -1 && h.indexOf('BK000123') !== -1 && h.indexOf('#gid=ACTIVITY_LOG') !== -1, h);
    assert.ok(h.indexOf('Thư BỊ BỎ') === -1, 'mỗi việc một lần');
  });

};
