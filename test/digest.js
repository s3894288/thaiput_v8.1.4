/**
 * digest.js · Test email tổng hợp trưa và tối (8.1.11). Được integration.js gọi: require('./digest')(t).
 * Lịch mặc định: thứ Hai 12/10/2026 10:00; tuần 12 đến 18/10 mở 19:00 đến 21:00.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { load } = require('./load');
const { mk, K, EMAIL, oldAdminTech, oldTechFault } = require('./scenarios');
const { D } = require('./fixtures');
const fxio = require('./tools/fixture_io');

const ADMIN = 'admin.karn@gmail.com';
const ADMIN_TO = 'admin@thaiput.vn';

const isDigest = (m) => /^(Trưa|Tối) \d\d\/\d\d: /.test(m.subject);
const digests = (c) => c.env.state.mails.filter(isDigest);
/** Mọi mã thông báo xuất hiện trong các email tổng hợp (mỗi lần xuất hiện một phần tử). */
const idsIn = (mails) => mails.reduce((all, m) => all.concat([...new Set((m.htmlBody.match(/data-n="N\d{7}"/g) || []))].map(x => x.slice(8, 16))), []);
const notifs = (c) => c.rows('NOTIFICATIONS');
const job = (c, at) => { c.at(at); return c.api.hourlyJob(); };
const say = (c, at, msg, event, extra) => { c.at(at); c.api.notify_(event || 'ADMIN_CANCELLED', Object.assign({ message: msg, message_en: 'en ' + msg }, extra || {})); };
const cfgSet = (c, k, v) => {
  c.api.clearDbCache_();
  c.api.withLock_(() => { const t = c.api.table_('CONFIG'), r = t.byId(k); if (r) t.update(r, { value: String(v) }); else t.insert({ key: k, value: String(v) }); });
  c.api.clearConfigCache_();
};
/** Mỗi dòng NOTIFICATIONS thoả điều kiện nằm đúng MỘT lần trong các email tổng hợp; không có mã lạ. */
function exactlyOnce(c, rows) {
  const seen = {};
  idsIn(digests(c)).forEach(id => { seen[id] = (seen[id] || 0) + 1; });
  const routine = c.api.digestRoutine_();
  const bad = rows.filter(n => c.api.digestImportant_(n, routine)).filter(n => seen[n.notif_id] !== 1).map(n => n.notif_id + ' ' + n.event + ' ×' + (seen[n.notif_id] || 0));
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
    say(c, '2026-10-12 09:00', 'sáng', 'ADMIN_CANCELLED');
    say(c, '2026-10-12 12:00:00', 'đúng mười hai giờ', 'STUDENT_CANCELLED');
    job(c, '2026-10-12 12:00:00');
    assert.strictEqual(digests(c).length, 1, 'email trưa');
    assert.ok(/sáng/.test(digests(c)[0].htmlBody) && /đúng mười hai giờ/.test(digests(c)[0].htmlBody), 'trưa gồm tới đúng 12:00:00');
    // Thông báo chưa đọc không phải "việc đang chờ": tiêu đề đếm đúng như trang quản trị.
    assert.ok(/^Trưa 12\/10: 2 tin mới, không còn việc chờ/.test(digests(c)[0].subject) && !/\|/.test(digests(c)[0].subject), digests(c)[0].subject);
    say(c, '2026-10-12 12:00:01', 'sau trưa', 'ADMIN_RESULT');
    say(c, '2026-10-12 21:00:00', 'đúng hai mốt giờ', 'ADMIN_RESULT');
    job(c, '2026-10-12 21:00:00');
    const pm = digests(c)[1];
    assert.ok(pm && /sau trưa/.test(pm.htmlBody) && /đúng hai mốt giờ/.test(pm.htmlBody) && !/>sáng</.test(pm.htmlBody) && /^Tối 12\/10: /.test(pm.subject));
    say(c, '2026-10-12 21:00:01', 'đêm một', 'ADMIN_CANCELLED');
    say(c, '2026-10-12 23:30', 'đêm hai', 'MAIL_FAILED');
    job(c, '2026-10-12 23:35');
    assert.strictEqual(digests(c).length, 2, 'sau mốc tối đã gửi thì không gửi thêm trong ngày');
    job(c, '2026-10-13 11:59'); assert.strictEqual(digests(c).length, 2, 'chưa tới 12h');
    job(c, '2026-10-13 12:10');
    const am2 = digests(c)[2];
    assert.ok(/đêm một/.test(am2.htmlBody) && /đêm hai/.test(am2.htmlBody), 'sau 21h vào email trưa hôm sau');
    say(c, '2026-10-13 14:00', 'chiều hôm sau', 'ADMIN_CANCELLED');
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
    const restore = breakMail(c, (m) => isDigest(m));
    job(c, '2026-10-13 13:05');
    restore();
    assert.strictEqual(digests(c).length, 1);
    assert.ok(notifs(c).filter(n => /tối bị lỡ|sáng sau/.test(n.message)).every(n => !n.digest_at), 'gửi hỏng: không đánh dấu');
    job(c, '2026-10-13 14:05');
    assert.strictEqual(digests(c).length, 2, 'giờ sau gửi lại');
    assert.ok(/tối bị lỡ/.test(digests(c)[1].htmlBody) && /sáng sau/.test(digests(c)[1].htmlBody) && notifs(c).filter(n => n.event === 'MAIL_FAILED').every(n => !n.digest_at), 'lỗi ghi lúc 13:05 nằm ngoài kỳ trưa (chỉ hiện ở việc chưa đọc)');
    job(c, '2026-10-13 21:05');
    assert.ok(/Không gửi được email ADMIN_DIGEST/.test(digests(c)[2].htmlBody), 'vào lượt tối');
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
    say(c, '2026-10-13 15:00', 'có huỷ buổi', 'ADMIN_CANCELLED');
    job(c, '2026-10-13 21:05');
    assert.ok(digests(c).length === 1 && !/Việc thường|tổng kết đêm|Hoạt động khác/.test(digests(c)[0].htmlBody), '8.2.0: việc thường không vào thư');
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
    assert.ok(last.htmlBody.indexOf(r.regId) !== -1 && /Đăng ký chờ duyệt/.test(last.htmlBody) && !/admin_action/.test(last.htmlBody), '8.2.0: không ghi cách xử lý');
    assert.ok(/\d+ việc (đang chờ bạn|khẩn)/.test(last.subject) && !/tin mới/.test(last.subject), last.subject);
  });

  t('I304', '8.1.12 D15: 2.000 sự kiện trong một khoảng vẫn đúng MỘT email, dưới 100.000 byte; mọi việc cần xử lý còn đủ; mức nặng xếp trước; phần còn lại ghi "Còn N sự kiện" theo loại kèm link; gửi hỏng thì giờ sau gửi lại, vẫn một email', () => {
    const c = mk(), ids = [];
    c.at('2026-10-12 10:00');
    const regs = [1, 2, 3].map(k => c.api.submitRegistration_(c.form({ email: 'd' + k + '@test.com' })).regId);
    c.api.withLock_(() => {
      for (let i = 0; i < 2000; i++) c.api.notify_(['ADMIN_CANCELLED', 'ADMIN_RESULT', 'STUDENT_CANCELLED', 'REASSIGNED', 'SLOTS_ADMIN', 'BOOKED'][i % 6],
        { entity: 'BOOKING', entity_id: 'BK' + String(900000 + i), student_id: 'S003', tutor_id: 'T001', message: 'Sự kiện số ' + i + ' của buổi học viên 3 với tutor Vân, ghi chú dài để thử cỡ thư',
          message_en: 'Event number ' + i + ' for student 3 with tutor Vân, long note to test the mail size' });
    });
    c.at('2026-10-12 10:05');
    c.api.withLock_(() => { c.api.notify_('DATA_INVARIANT', { message: 'việc nặng nhất nằm cuối theo giờ', message_en: 'x' }); });
    const restore = breakMail(c, (m) => isDigest(m));
    job(c, '2026-10-12 12:05');
    restore();
    assert.strictEqual(digests(c).length, 0);
    assert.ok(notifs(c).every(n => !n.digest_at), 'gửi hỏng: không đánh dấu');
    job(c, '2026-10-12 13:05'); job(c, '2026-10-12 14:05');
    assert.strictEqual(digests(c).length, 1, 'đúng một email cho mốc trưa');
    const h = digests(c)[0].htmlBody, size = Buffer.byteLength(h, 'utf8');
    assert.ok(size <= 100000 && size > 60000, 'cỡ ' + size);
    regs.forEach(r => assert.ok(h.indexOf(r) !== -1, 'thiếu việc ' + r));
    assert.ok(/Việc cần xử lý \(\d+\)/.test(h) && /việc nặng nhất nằm cuối theo giờ/.test(h), 'mức Khẩn đứng trước dù ghi sau cùng');
    const shown = (h.match(/Sự kiện số \d+ của/g) || []).length, more = h.match(/Còn (\d+) sự kiện<\/b> không liệt kê hết trong thư: ([^<]+)\./);
    assert.ok(more, 'ghi rõ số còn lại');
    const important = notifs(c).filter(n => +n.time <= +new Date(2026, 9, 12, 12) && c.api.digestImportant_(n, c.api.digestRoutine_()));
    const listed = (h.match(/data-n="/g) || []).length + (h.match(/: \d+ việc: [^<]+/g) || []).reduce((n, x) => n + x.split(': ')[2].split(' · ').length, 0);
    assert.ok(Number(more[1]) > 1000 && listed + Number(more[1]) === important.length - regs.length, 'không bỏ âm thầm: liệt kê ' + listed + ' + còn ' + more[1] + ' = ' + important.length + ' (' + shown + ')');
    assert.strictEqual(more[2].split(', ').reduce((n, x) => n + Number(x.split('×')[1]), 0), Number(more[1]), 'đếm theo loại cộng đúng');
    assert.ok(/#gid=NOTIFICATIONS">Mở tab NOTIFICATIONS<\/a> để xem đủ/.test(h));
    assert.ok(notifs(c).filter(n => +n.time <= +new Date(2026, 9, 12, 12)).every(n => n.digest_at), 'mọi dòng của kỳ đã tính vào email này, không dồn sang lượt sau');
  });

  t('I360', '8.1.12 A1 (D14): biên 12:00:00, 12:00:01, 21:00:00, 21:00:01; job chạy 12:47 hay lỡ tới 15:00, lỡ cả lượt trưa, qua nửa đêm, qua năm: cắt đúng ở giờ, mỗi sự kiện đúng một email', () => {
    const c = mk();
    const body = (i) => digests(c)[i].htmlBody.replace(/<[^>]+>/g, ' ');
    const marks = (i) => (body(i).match(/\[\w+\]/g) || []).filter((x, k, a) => a.indexOf(x) === k).sort().join('');
    const at = (when, tag) => say(c, when, '[' + tag + ']');
    at('2026-12-30 12:00:00', 'a'); at('2026-12-30 12:00:01', 'b'); at('2026-12-30 12:30', 'c');
    job(c, '2026-12-30 12:47');
    assert.strictEqual(marks(0), '[a]', 'trưa chỉ tới 12:00:00 dù job chạy 12:47');
    // Dòng ghi muộn mang giờ trước mốc, sau khi thư trưa đã đi: không sinh thư trưa thứ hai, vào lượt tối.
    c.putRows('NOTIFICATIONS', [{ notif_id: 'N9000001', time: new Date(2026, 11, 30, 11, 0), level: 'INFO', event: 'ADMIN_CANCELLED', channel: 'LOG', message: '[muon]', message_en: 'x', read: false }]);
    job(c, '2026-12-30 13:47');
    assert.strictEqual(digests(c).length, 1, 'đúng một thư cho mốc trưa');
    assert.ok(/Sự kiện từ sau 29\/12 21:00 đến 30\/12 12:00\./.test(body(0)), body(0).substring(0, 400));
    at('2026-12-30 21:00:00', 'd'); at('2026-12-30 21:00:01', 'e');
    job(c, '2026-12-30 21:00:30');
    assert.strictEqual(marks(1), '[b][c][d][muon]');
    assert.ok(/Sự kiện từ sau 30\/12 12:00 đến 30\/12 21:00 \(kèm 1 sự kiện sớm hơn chưa có trong email nào\)\./.test(body(1)), body(1).substring(0, 300));
    at('2026-12-31 11:00', 'f'); at('2026-12-31 14:00', 'g');
    job(c, '2026-12-31 00:10'); job(c, '2026-12-31 11:59');
    assert.strictEqual(digests(c).length, 2, 'chưa tới mốc');
    job(c, '2026-12-31 15:00');
    assert.strictEqual(marks(2), '[e][f]', 'lỡ tới 15:00: vẫn cắt ở 12:00');
    at('2026-12-31 20:59', 'h'); at('2026-12-31 23:30', 'i'); at('2027-01-01 01:00', 'j');
    job(c, '2026-12-31 23:45');
    assert.strictEqual(marks(3), '[g][h]', 'job tối chạy muộn 23:45: cắt ở 21:00');
    job(c, '2027-01-01 12:00');
    assert.strictEqual(marks(4), '[i][j]', 'qua nửa đêm, qua năm');
    assert.ok(/Sự kiện từ sau 31\/12 21:00 đến 01\/01 12:00\./.test(body(4)));
    // Lỡ cả lượt trưa ngày 2: lượt tối gồm cả hai khoảng, có nói rõ phần sớm hơn.
    at('2027-01-02 09:00', 'k'); at('2027-01-02 15:00', 'l');
    job(c, '2027-01-02 21:05');
    assert.strictEqual(marks(5), '[k][l]');
    assert.ok(/kèm 1 sự kiện sớm hơn chưa có trong email nào/.test(body(5)), body(5).substring(0, 300));
    assert.strictEqual(digests(c).length, 6, 'mỗi mốc tối đa một email');
    digests(c).forEach(m => assert.strictEqual(m.to, ADMIN_TO, 'chỉ admin nhận'));
    exactlyOnce(c, notifs(c).filter(n => +n.time <= +new Date(2027, 0, 2, 21)));
  });

  t('I361', '8.1.12 A1: chuỗi 10 ngày, đổi DIGEST_NOON_HOUR, DIGEST_HOUR, tắt rồi bật một lượt giữa chừng: không hở, không chồng, mỗi sự kiện đúng một email, mỗi ngày tối đa hai', () => {
    const c = mk(), day = (d, h, m) => '2026-10-' + String(12 + d).padStart(2, '0') + ' ' + String(h).padStart(2, '0') + ':' + String(m || 0).padStart(2, '0');
    const changes = { '2|9': ['DIGEST_NOON_HOUR', 15], '3|9': ['DIGEST_NOON_HOUR', -1], '5|13': ['DIGEST_NOON_HOUR', 12], '6|9': ['DIGEST_HOUR', -1], '7|22': ['DIGEST_HOUR', 14], '8|16': ['DIGEST_HOUR', 21] };
    let n = 0;
    for (let d = 0; d < 10; d++) {
      for (let h = 0; h < 24; h++) {
        const ch = changes[d + '|' + h];
        if (ch) { c.at(day(d, h)); cfgSet(c, ch[0], ch[1]); }
        if (h % 5 === 2) say(c, day(d, h, 30), 'việc ' + (++n));
        job(c, day(d, h, 40));
      }
    }
    job(c, '2026-10-22 12:05'); job(c, '2026-10-22 21:05');
    exactlyOnce(c, notifs(c));
    const perDay = {};
    digests(c).forEach(m => { const k = m.subject.match(/^\S+ (\d\d\/\d\d): /)[1]; perDay[k] = (perDay[k] || 0) + 1; });
    assert.ok(Object.keys(perDay).every(k => perDay[k] <= 2), JSON.stringify(perDay));
  });

  t('I362', '8.1.12 A2: nâng từ 8.1.11 đang gửi dở nhiều phần (một số dòng đã có digest_at, chưa ghi DONE): giờ sau gửi đúng một email với phần còn lại', () => {
    const c = mk();
    for (let i = 0; i < 6; i++) say(c, '2026-10-12 0' + (i + 2) + ':00', '[p' + i + ']');
    c.api.clearDbCache_();
    c.api.withLock_(() => { const t = c.api.table_('NOTIFICATIONS'); t.all().slice(0, 3).forEach(r => t.update(r, { digest_at: new Date(2026, 9, 12, 12, 2) })); });
    c.env.state.props.DIGEST_FLOOR = String(+new Date(2026, 9, 11, 12));
    c.env.state.props.DIGEST_LOG_AT = String(+new Date(2026, 9, 12, 12));
    job(c, '2026-10-12 13:05');
    assert.strictEqual(digests(c).length, 1);
    assert.deepStrictEqual((digests(c)[0].htmlBody.match(/\[p\d\]/g) || []).filter((x, k, a) => a.indexOf(x) === k).sort(), ['[p3]', '[p4]', '[p5]']);
    job(c, '2026-10-12 14:05');
    assert.strictEqual(digests(c).length, 1);
  });

  t('I363', '8.1.12 A3 (D16): mọi sự kiện của DEFAULT_NOTIFY_RULES_ xếp đúng một nhóm Quan trọng hay Thường; Khẩn, Cần xử lý luôn quan trọng; chỉ việc thường thì không gửi; CONFIG chỉnh được, tên sai thì menu 2 báo và email vẫn chạy', () => {
    const c = mk(), { api } = c;
    const all = Object.keys(api.DEFAULT_NOTIFY_RULES_), groups = [api.DIGEST_IMPORTANT_EVENTS_, api.DIGEST_ROUTINE_DEFAULT_];
    assert.deepStrictEqual(all.filter(e => groups.filter(g => g.indexOf(e) !== -1).length !== 1), [], 'sự kiện chưa xếp nhóm (Digest.gs)');
    assert.deepStrictEqual([].concat(...groups).filter(e => all.indexOf(e) === -1), [], 'khai báo thừa');
    assert.deepStrictEqual(api.DIGEST_ROUTINE_DEFAULT_.filter(e => api.DEFAULT_NOTIFY_RULES_[e][0] !== 'INFO'), []);
    assert.strictEqual(api.DEFAULTS_.DIGEST_ROUTINE_EVENTS, api.DIGEST_ROUTINE_DEFAULT_.join(','));
    api.DIGEST_ROUTINE_DEFAULT_.forEach(e => say(c, '2026-10-12 09:00', 'thường ' + e, e));
    job(c, '2026-10-12 12:05'); job(c, '2026-10-12 21:05');
    assert.strictEqual(digests(c).length, 0, 'chỉ việc thường: không gửi');
    cfgSet(c, 'DIGEST_ROUTINE_EVENTS', 'booked, RESULT_COMPLETED,ADMIN_CANCELED,TUTOR_CANCEL_REQUEST');
    say(c, '2026-10-13 09:00', 'nay là quan trọng', 'PACKAGE_STATUS'); say(c, '2026-10-13 09:10', 'huỷ của học viên', 'TUTOR_CANCEL_REQUEST');
    say(c, '2026-10-13 09:20', 'đặt buổi', 'BOOKED');
    job(c, '2026-10-13 12:05');
    assert.strictEqual(digests(c).length, 1);
    const h = digests(c)[0].htmlBody;
    assert.ok(/nay là quan trọng • /.test(h) && /huỷ của học viên • /.test(h) && !/đặt buổi • /.test(h), 'CONFIG đổi nhóm; mức Cần xử lý vẫn là dòng sự kiện');
    api.clearDbCache_();
    const r = api.testSystem(), text = JSON.stringify(r);
    assert.ok(/DIGEST_ROUTINE_EVENTS có tên không phải loại thông báo nào: ADMIN_CANCELED/.test(text) && /TUTOR_CANCEL_REQUEST đang ở mức Khẩn hoặc Cần xử lý/.test(text), text.substring(0, 600));
    cfgSet(c, 'DIGEST_ROUTINE_EVENTS', '-');
    say(c, '2026-10-13 15:00', 'đặt buổi nữa', 'BOOKED');
    job(c, '2026-10-13 21:05');
    assert.ok(digests(c).length === 2 && /đặt buổi nữa/.test(digests(c)[1].htmlBody), 'dấu -: không có việc thường');
  });

  t('I364', '8.1.12 D16: sửa tay ô ảnh hưởng tiền, lương là quan trọng và đủ để gửi; ô khác thì không; buổi chờ tutor chọn kết quả không bao giờ đủ để gửi (8.2.4)', () => {
    const c = mk(), { api } = c;
    const money = [['BOOKINGS', 'G2 (status): "a" → "b"'], ['BOOKINGS', 'X2 (tech_fault): "" → "TUTOR"'], ['BOOKINGS', 'P2 (payroll_override): "" → "TRUE"'], ['BOOKINGS', 'C2 (tutor_id): "T001" → "T002"'],
      ['BOOKINGS', 'E2 (date): "a" → "b"'], ['USERS', 'L2 (rate_vnd): "1" → "2"'], ['PACKAGES', 'G2 (price_vnd): "1" → "2"'], ['PAYMENTS', 'H2 (recorded_by): "a" → "b"'],
      ['STUDENT_PACKAGES', 'R2 (comp_days_admin): "0" → "2"'], ['BOOKINGS', 'G2:G4 ×3: G2="x"']];
    const plain = [['BOOKINGS', 'R2 (admin_note): "" → "x"'], ['USERS', 'D2 (name): "a" → "b"'], ['CONTENT', 'C2 (vi): "a" → "b"'], ['BOOKINGS', 'H2:I3 ×4 (meet_link,event_id): H2="x"']];
    money.forEach(x => assert.ok(api.digestMoneyEdit_({ entity: x[0], detail: x[1], entity_id: 'X' }), 'quan trọng: ' + x.join(' ')));
    plain.forEach(x => assert.ok(!api.digestMoneyEdit_({ entity: x[0], detail: x[1], entity_id: 'X' }), 'thường: ' + x.join(' ')));
    assert.ok(api.digestMoneyEdit_({ entity: 'CONFIG', detail: 'B2 (value): "a" → "b"', entity_id: 'BANK_ACCOUNT' }) && !api.digestMoneyEdit_({ entity: 'CONFIG', detail: 'B9 (value): "a" → "b"', entity_id: 'SESSION_DAYS' }));
    // Soát F4: cấu hình và ô gói đổi lương, ngày bù hay hạn gói là bằng chứng quyết định.
    ['RESULT_NOTICE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_HOURS', 'RESULT_EXPIRE_AFTER_NOTICE_HOURS', 'TECH_DECIDE_HOURS', 'COMP_DAYS_PER_SESSION', 'COMP_DAYS_COUNTED', 'COMP_DAYS_TRIAL',
      'COMP_TRIAL_MAX_DAYS', 'COMP_REOPEN_DAYS', 'CANCEL_CUTOFF_HOUR', 'TUTOR_CANCEL_DECIDE_BEFORE_HOURS', 'INACTIVE_AUTO_ACTIVATE_DAYS', 'PKG_EDITORS', 'PRICE_MIN_VND', 'PAYROLL_STATUSES'].forEach(k =>
      assert.ok(api.digestMoneyEdit_({ entity: 'CONFIG', detail: 'B2 (value): "1" → "2"', entity_id: k }), 'quan trọng: CONFIG ' + k));
    ['SESSION_DAYS', 'DIGEST_HOUR', 'SCHOOL_NAME', 'MAIL_FROM_NAME'].forEach(k => assert.ok(!api.digestMoneyEdit_({ entity: 'CONFIG', detail: 'B2 (value): "1" → "2"', entity_id: k }), 'thường: ' + k));
    api.SCHEMA.STUDENT_PACKAGES.cols.forEach((col) => assert.strictEqual(api.digestMoneyEdit_({ entity: 'STUDENT_PACKAGES', detail: 'B2 (' + col + '): "1" → "2"', entity_id: 'SP00001' }),
      ['expiry_notice_at', 'low_notice_at'].indexOf(col) === -1, 'STUDENT_PACKAGES ' + col));
    [['BOOKINGS', 'D2 (sp_id): "a" → "b"'], ['BOOKINGS', 'B2 (student_id): "a" → "b"'], ['BOOKINGS', 'Z2 (comp_gap): "0" → "1"']].forEach(x => assert.ok(api.digestMoneyEdit_({ entity: x[0], detail: x[1], entity_id: 'X' }), x.join(' ')));
    job(c, '2026-10-12 10:00');
    c.at('2026-10-12 10:30');
    plain.forEach(x => api.logMenu_({ user: { getEmail: () => ADMIN } }, 'SHEET_EDIT', x[0], 'X', x[1]));
    job(c, '2026-10-12 12:05'); assert.strictEqual(digests(c).length, 0);
    c.at('2026-10-12 13:00');
    api.logMenu_({ user: { getEmail: () => ADMIN } }, 'SHEET_EDIT', 'USERS', 'T001', money[5][1]);
    job(c, '2026-10-12 21:05');
    assert.ok(digests(c).length === 1 && /tab USERS · [^:]+: 1 ô \(cột rate_vnd\)/.test(digests(c)[0].htmlBody), 'một ô đơn giá đủ để gửi');
    // Buổi 13/10 19:00 xong lúc 19:30: 21:05 cùng ngày chưa quá hạn nên chưa gửi; hôm sau quá hạn thì gửi.
    c.at('2026-10-12 14:00'); const [b] = c.book('S003', [[K(13, 10), '19:00']]);
    assert.ok(b.ok, b.reason);
    c.api.clearDbCache_();
    job(c, '2026-10-13 12:05'); job(c, '2026-10-13 21:05');
    assert.strictEqual(digests(c).length, 1, 'đặt buổi và buổi mới xong là việc thường');
    job(c, '2026-10-14 20:00'); job(c, '2026-10-14 21:05');   // 8.2.0: quá mốc nhắc đi vào email bằng sự kiện RESULT_OVERDUE, không còn là việc chờ
    assert.strictEqual(digests(c).length, 1, '8.2.4: tutor chưa chọn kết quả không phải việc của admin: không gửi, không nêu');
    // Soát F10: sửa CONFIG thì email nêu tên khoá.
    c.at('2026-10-15 09:00'); api.logMenu_({ user: { getEmail: () => ADMIN } }, 'SHEET_EDIT', 'CONFIG', 'COMP_DAYS_PER_SESSION', 'B2 (value): "1" → "2"');
    job(c, '2026-10-15 12:05'); assert.ok(/tab CONFIG · [^:]+: 1 ô \(COMP_DAYS_PER_SESSION\)/.test(digests(c).pop().htmlBody));
  });

  t('I305', '8.1.11 D5: lần đầu sau nâng cấp chỉ lấy từ email tổng hợp trước hoặc 24 giờ gần nhất; không gửi lại, không ghi vào dòng cũ', () => {
    const c = mk();
    const row = (id, at, msg, digestAt) => ({ notif_id: id, time: at, level: 'INFO', event: 'ADMIN_CANCELLED', channel: 'DIGEST', message: msg, message_en: msg, digest_at: digestAt || '', read: false });
    c.putRows('NOTIFICATIONS', [row('N0000001', D(8, 10), 'ba ngày trước'), row('N0000002', new Date(2026, 9, 11, 15, 0), 'trước mốc 24 giờ còn trong kỳ cũ', new Date(2026, 9, 11, 21, 0)),
      row('N0000003', new Date(2026, 9, 11, 20, 0), 'trước email tổng hợp cũ'), row('N0000004', new Date(2026, 9, 11, 22, 0), 'sau email tổng hợp cũ')]);
    job(c, '2026-10-12 12:05');
    assert.deepStrictEqual(idsIn(digests(c)).filter(x => x <= 'N0000004'), ['N0000004']);
    const rows = notifs(c);
    ['N0000001', 'N0000003'].forEach(id => assert.ok(!rows.find(n => n.notif_id === id).digest_at, id + ' không bị ghi'));
    assert.strictEqual(c.keyOf(rows.find(n => n.notif_id === 'N0000002').digest_at), '2026-10-11', 'mốc cũ giữ nguyên');
    // Gửi hỏng nhiều ngày thì sự kiện vẫn không rơi khỏi kỳ (mốc ghi một lần).
    say(c, '2026-10-13 09:00', 'kẹt thư');
    const restore = breakMail(c, (m) => isDigest(m));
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
    assert.ok(h.indexOf('<img src=x') === -1 && h.indexOf('<script>') === -1 && h.indexOf('&lt;img src=x') !== -1, 'thoát HTML');
    const rowOf = (id) => api.table_('BOOKINGS').byId(id)._row;
    [a.bookingId, b.bookingId, d.bookingId].forEach(id => assert.ok(h.indexOf('#gid=BOOKINGS&amp;range=A' + rowOf(id) + '">' + id + '</a>') !== -1, 'link đúng dòng hiện tại của ' + id));
    assert.ok(h.indexOf('BK777777 (không còn trong bảng)') !== -1);
    assert.ok(/#gid=NOTIFICATIONS&amp;range=A\d+">N\d{7}</.test(h), 'sự kiện không có mã nào thì link tới chính thông báo');
    ['Buổi kỹ thuật chưa xác định lỗi', 'Buổi kẹt ở Chờ đổi tutor'].forEach(x => assert.ok(h.indexOf(x) !== -1, 'thiếu việc: ' + x));
    assert.ok(h.indexOf('Buổi đã xong, tutor chưa chọn kết quả') === -1, '8.2.0: buổi chờ tutor không phải việc của admin');
    assert.ok(h.indexOf('Việc cần xử lý') < h.indexOf('Số liệu') && h.indexOf('lỗi không mã') < h.indexOf('Số liệu'), 'thứ tự: việc, số liệu, sự kiện');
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
    assert.ok(oldAdminTech(api, a.bookingId, ADMIN).ok); api.clearDbCache_();
    assert.ok(oldTechFault(api, a.bookingId, 'OBJECTIVE', ADMIN).ok); api.clearDbCache_();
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
    const snap = () => names.map(n => db.sheets[n].values.filter(r => !/^MAIL_(FROM_ADDRESS|DAILY_CAP)$/.test(r[0])).map(r => JSON.stringify(r)));   // 8.2.5: menu 1 bỏ 2 dòng này (I493)
    const before = snap(), prevDigest = (() => { api.clearDbCache_(); return Math.max.apply(null, api.table_('NOTIFICATIONS').all().filter(n => n.digest_at).map(n => +n.digest_at)); })();
    api.setSimNow_('2026-11-19 09:00');
    assert.ok(api.setupFirstRun().ok);
    const after = snap();
    names.forEach((n, i) => before[i].forEach((row, j) => { if (!(n === 'CONFIG' && /DIGEST_NOON_HOUR/.test(row))) if (j === 0) assert.ok(after[i][j].indexOf(row.slice(0, -1)) === 0, n + ': cột cũ giữ nguyên, cột mới ở cuối'); else { const want = JSON.parse(row); if (n === 'CONFIG' && want[0] === 'RESULT_EXPIRE_AFTER_HOURS') want[1] = '72';   /* 8.2.0: MIG_RESULT_72 */ if (n === 'CONFIG' && want[0] === 'SESSION_CACHE_SECONDS') want[1] = '900'; if (n === 'CONFIG' && want[0] === 'SLOT_CACHE_SECONDS') want[1] = '300';   /* 8.2.6: MIG_SPEED_826 */ if (n === 'PACKAGES' && want[0] === 'PASS_1M') want[want.indexOf('1 month pass')] = '1-month package';   /* 8.2.2 F5 */ assert.deepStrictEqual(JSON.parse(after[i][j]).slice(0, want.length), want, n + ' dòng ' + (j + 1)); } }));
    api.clearDbCache_();
    const old = api.table_('NOTIFICATIONS').all().filter(n => +n.time < prevDigest).map(n => n.notif_id);
    // 8.2.4: buổi chờ tutor không còn vào email tổng hợp, nên thêm một sự kiện quan trọng để có thư.
    api.setSimNow_('2026-11-19 10:00'); api.withLock_(() => api.notify_('REASSIGNED', { message: 'Đổi tutor thử', message_en: 'Reassigned' }));
    api.setSimNow_('2026-11-19 12:05'); api.hourlyJob();
    const mails = env.state.mails.filter(isDigest);
    assert.strictEqual(mails.length, 1);
    const sent = idsIn(mails);
    assert.ok(old.length >= 1 && sent.every(id => old.indexOf(id) === -1), 'không gửi lại sự kiện cũ');
    const fresh = api.table_('NOTIFICATIONS').all().filter(n => +n.time > prevDigest && +n.time <= +new Date(2026, 10, 19, 12) && n.event !== 'RESULT_OVERDUE');
    assert.ok(fresh.length >= 1 && fresh.every(n => n.digest_at), 'sự kiện sau email cũ đã tính vào email đầu tiên');
    assert.ok(fresh.filter(n => api.digestImportant_(n, api.digestRoutine_())).every(n => sent.indexOf(n.notif_id) !== -1), 'sự kiện quan trọng được liệt kê');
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
    edit('USERS', 'C2 (name): "a" → "b"');
    // Dòng ghi muộn mang giờ cũ hơn (nằm sau trong nhật ký) không đè lần đổi mới hơn của cùng giờ.
    const closed = c.rows('ACTIVITY_LOG').filter(l => l.action === 'AVAIL_CLOSE').pop().entity_id;
    c.putRows('ACTIVITY_LOG', [{ time: new Date(2026, 9, 12, 10, 35), actor: 'van@tutor.test', action: 'AVAIL_OPEN', entity: 'AVAILABILITY', entity_id: closed, detail: '' }]);
    api.clearDbCache_();
    job(c, '2026-10-12 12:05'); job(c, '2026-10-12 21:05');
    assert.strictEqual(digests(c).length, 0, 'một mình không làm gửi thư');
    say(c, '2026-10-13 09:00', 'có việc');
    edit('BOOKINGS', 'G5 (status): "a" → "b"'); edit('BOOKINGS', 'B2:C4 ×6 (student_id,tutor_id): B2="x"');
    const restore = breakMail(c, (m) => isDigest(m));
    job(c, '2026-10-13 12:05'); restore();
    job(c, '2026-10-13 13:05');
    assert.strictEqual(digests(c).length, 1);
    const h = digests(c)[0].htmlBody;
    assert.ok(!/Tutor tự mở|không ảnh hưởng tiền|Việc thường/.test(h), '8.2.0: việc thường không vào thư: ' + h.substring(h.indexOf('Việc thường'), h.indexOf('Việc thường') + 300));
    assert.ok(h.indexOf('Sửa tay ảnh hưởng tiền, lương · tab BOOKINGS · ' + ADMIN + ': 7 ô (cột status, student_id, tutor_id)') !== -1 && h.indexOf('tab USERS') === -1, 'ô tiền, lương liệt kê theo tab và người sửa');
    assert.ok(/#gid=ACTIVITY_LOG&amp;range=A\d+">Mở ACTIVITY_LOG/.test(h));
    say(c, '2026-10-13 15:00', 'việc nữa');
    job(c, '2026-10-13 21:05');
    assert.ok(digests(c).length === 2 && !/tự mở, đóng giờ|Sửa tay ảnh hưởng|Việc thường/.test(digests(c)[1].htmlBody), 'không nhắc lại');
    // Dòng nhật ký còn trong hàng chờ (khoá bận lúc ghi) mang giờ cũ: mốc không vượt qua nó.
    c.at('2026-10-14 08:00'); c.env.state.lockBusy = true; edit('PAYMENTS', 'E2 (amount_vnd): "1" → "2"'); c.env.state.lockBusy = false;
    c.at('2026-10-14 12:05');
    assert.ok(api.digestLogCutoff_(api.getNow_()) < +new Date(2026, 9, 14, 8, 0), 'chừa dòng còn trong hàng chờ');
    say(c, '2026-10-14 09:00', 'việc ba'); job(c, '2026-10-14 12:05');
    assert.ok(/tab PAYMENTS · [^:]+: 1 ô/.test(digests(c)[2].htmlBody), 'dòng từ hàng chờ có trong email');
  });

  t('I309', '8.1.12: digestSlot_ chọn đúng lượt và mốc đầu khoảng; digestCompose_ không bao giờ vượt trần, không bỏ âm thầm sự kiện, việc cần xử lý vẫn đủ mã khi rất nhiều', () => {
    const { api } = mk();
    const s = (h, n, e) => { const x = api.digestSlot_(h, n, e); return x ? x.key + (x.last ? '*' : '') + ' ' + x.hour + '<' + x.prevHour + (x.prevDay ? "'" : '') : '-'; };
    assert.deepStrictEqual([s(11, 12, 21), s(12, 12, 21), s(20, 12, 21), s(21, 12, 21), s(13, -1, 21), s(22, 12, -1), s(9, -1, -1), s(21, 21, 21)],
      ['-', "AM 12<21'", "AM 12<21'", 'PM* 21<12', '-', "AM* 12<12'", '-', "PM* 21<21'"]);
    const now = new Date(2026, 9, 12, 12, 5), rows = [], tasks = [];
    for (let i = 0; i < 300; i++) rows.push({ notif_id: 'N' + (1000000 + i), time: new Date(2026, 9, 12, 8), level: i === 299 ? 'CRITICAL' : 'INFO', event: 'ADMIN_CANCELLED', message: 'sự kiện ' + i + ';', entity_id: '' });
    for (let i = 0; i < 4000; i++) tasks.push({ kind: 'NOT_COMPLETED', codes: ['BK' + (100000 + i), 'T001', 'S003'], vi: 'buổi ' + i });
    const out = api.digestCompose_({ window: '', tasks, rows, other: '', url: () => '', now }, 60000);
    assert.ok(Buffer.byteLength(out.summary + out.table, 'utf8') <= 60000);
    assert.ok(/4000 việc: /.test(out.summary), 'vẫn đếm đủ việc');
    const codes = (out.summary.match(/BK\d{6}/g) || []).length, left = out.summary.match(/còn (\d+) việc chưa liệt kê mã/);
    assert.strictEqual(codes + (left ? Number(left[1]) : 0), 4000, 'việc không liệt kê mã được ghi rõ số');
    assert.ok(/sự kiện 299;/.test(out.table), 'mức Khẩn đứng trước');
    const shown = (out.table.match(/sự kiện \d+;/g) || []).length;
    assert.strictEqual(shown + Number(out.table.match(/Còn (\d+) sự kiện/)[1]), 300);
    const small = api.digestCompose_({ window: '', tasks: tasks.slice(0, 2), rows: rows.slice(0, 3), other: '', url: () => '', now }, 60000);
    assert.ok(!/Còn \d+ sự kiện/.test(small.table) && /buổi 1/.test(small.summary), 'đủ chỗ thì giữ nguyên đầy đủ');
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
    assert.ok(/: 2 tin mới, không còn việc chờ$/.test(m[0].subject), 'tiêu đề đếm cả việc chỉ có trong nhật ký: ' + m[0].subject);
    assert.ok(!/Việc thường|Hoạt động khác/.test(m[0].htmlBody));
    assert.ok(!/LOGIN|Đăng nhập ×/.test(m[0].htmlBody), 'đăng nhập cố ý bỏ');
    c.at('2026-10-14 15:00');
    assert.ok(api.addPackage_({ code: 'PASS_X', name: 'Gói X', name_en: 'Pack X', type: 'DAYS', days: 30, price_vnd: 100000 }, ADMIN).ok); api.clearDbCache_();
    api.withLock_(() => {
      api.logActivity_(ADMIN, 'MARKETING_SENT', 'MARKETING_EMAILS', 'MK001', { sent: 7, failed: 1 });
      api.logActivity_(ADMIN, 'ADMIN_MARK_DONE', 'BOOKING', 'BK000123', { status: 'NOT_COMPLETED' });
    });
    api.clearDbCache_();
    job(c, '2026-10-14 21:05');
    m = digests(c).slice(n0 + 1);
    // 8.2.0: gói thêm, chiến dịch marketing, "Đã xử lý" chỉ nằm ở ACTIVITY_LOG: một mình không gửi thư, không vào thư.
    assert.strictEqual(m.length, 0);
  });

};
