/**
 * u_mail.js · Test bản 8.2.0 (I400 đến I419: email, thư tổng hợp, đường gửi). Được integration.js gọi: require('./u_mail')(t).
 */
'use strict';
const assert = require('assert');
const { mk, K, EMAIL } = require('./scenarios');

const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const ADMIN_TO = 'admin@thaiput.vn';
/** Chữ người đọc thấy trong thư, bỏ thẻ, chân liên hệ và tên người (dữ liệu mẫu có dấu). */
const text = (html) => html.replace(/<a href="https:\/\/zalo[^>]*>[^<]*<\/a>/g, '').replace(/<[^>]+>/g, ' ').replace(/Vân|Ánh|Minh Anh|Học viên \d/g, '');
const lastMail = (c) => c.env.state.mails[c.env.state.mails.length - 1];
const preview = (c, key, to) => { const r = c.api.previewEmail_(key, to); assert.ok(r.ok, key + ': ' + r.error); return lastMail(c); };
/** Buổi đã đặt của học viên 3, trả dòng BOOKINGS. */
const booked = (c) => { const [r] = c.book('S003', [[K(14, 10), '19:00']]); c.api.clearDbCache_(); return c.api.table_('BOOKINGS').byId(r.bookingId); };

module.exports = (t) => {
  t('I400', '8.2.0: tiêu đề mọi mẫu với biến rất dài không quá 200 ký tự, cắt ở ranh giới từ; 40 tutor chưa mở lịch vẫn gửi được; mock Gmail từ chối quá 250', () => {
    const c = mk(), { api, env } = c;
    assert.throws(() => api.mailDeliverGoogle_('a@b.vn', 'x'.repeat(251), 'y', {}), /Argument too large: subject/);
    const names = Array.from({ length: 40 }, (_, i) => 'Somchaiya Rattanakosin Siriwattanakul ' + i + ' (T' + (100 + i) + ')').join(', ');
    api.notify_('TUTOR_NO_AVAILABILITY', { message: '40 tutor chưa mở lịch tuần 19/10: ' + names, message_en: '40 tutors: ' + names });
    const m = env.state.mails.filter(x => x.to === ADMIN_TO).pop();
    assert.ok(m && /chưa mở lịch/.test(m.subject) && m.subject.length <= 200 && m.subject.endsWith('…'), m && m.subject);
    assert.ok(!c.rows('ACTIVITY_LOG').some(l => l.action === 'MAIL_FAILED'));
    const long = 'Tên rất dài '.repeat(40);
    Object.keys(api.DEFAULT_EMAIL_TEMPLATES_).forEach(k => {
      const vars = {}; Object.keys(api.sampleTplVars_(k)).forEach(v => { vars[v] = /_url|_link|_html/.test(v) ? '' : long; });
      const r = api.tplRender_(k, 'x@y.vn', vars);
      assert.ok(r.subject.length <= 200, k + ' ' + r.subject.length);
    });
    assert.strictEqual(api.mailSubject_('ngắn'), 'ngắn');
    assert.ok(api.mailSubject_('x'.repeat(400)).length === 200);
    api.sendMail_('a@b.vn', 'dài '.repeat(100), '<p>x</p>', 'T', 'high');
    assert.ok(lastMail(c).subject.length <= 200 && c.rows('MAIL_LOG').pop().subject === lastMail(c).subject);
  });

  t('I401', '8.2.0 D14: mẫu admin chỉ tiếng Việt, mẫu tutor chỉ tiếng Anh (kể cả tutor chọn tiếng Việt), học viên hai thứ tiếng; mẫu dùng chung theo vai trò người nhận', () => {
    const c = mk(), { api } = c;
    api.withLock_(() => api.table_('USERS').update(api.table_('USERS').byId('T001'), { lang: 'vi' }));
    api.clearDbCache_();
    Object.keys(api.DEFAULT_EMAIL_TEMPLATES_).forEach(k => {
      const aud = api.DEFAULT_EMAIL_TEMPLATES_[k][0];
      if (aud === 'ADMIN') {
        const m = preview(c, k, ADMIN_TO);
        assert.ok(!/\||New |Approve|Summary|Test |updated/.test(m.subject) && !/>(English|Tiếng Việt)</.test(m.htmlBody) && !/Dear |Hi |Open the /.test(m.htmlBody), k + ' ' + m.subject);
      } else if (aud === 'TUTOR') {
        const m = preview(c, k, EMAIL.T001), body = text(m.htmlBody);
        assert.ok(!VI.test(m.subject.replace(/Vân/g, '')) && !/\|/.test(m.subject), k + ' tiêu đề: ' + m.subject);
        assert.ok(!/Chào |Nhắn Zalo|Tiếng Việt|Buổi /.test(body), k + ' còn tiếng Việt: ' + body);
      } else if (aud === 'STUDENT') {
        assert.ok(/>(English|Tiếng Việt)</.test(preview(c, k, EMAIL.S003).htmlBody), k);
      }
    });
    ['LOGIN_LINK', 'STAFF_NEW_LOGIN', 'MAIL_TEST'].forEach(k => {
      assert.ok(!/>(English|Tiếng Việt)</.test(preview(c, k, ADMIN_TO).htmlBody) && !/Hi |test email/.test(lastMail(c).htmlBody), k + ' admin');
      assert.ok(/Hi |test email|logged in/.test(preview(c, k, EMAIL.T001).htmlBody) && !/Chào /.test(lastMail(c).htmlBody), k + ' tutor');
      assert.ok(/>(English|Tiếng Việt)</.test(preview(c, k, EMAIL.S003).htmlBody), k + ' học viên');
    });
  });

  t('I402', '8.2.0: khung email rỗng dưới 3 KB, không ảnh; chữ admin đã sửa giữ nguyên, ô còn chữ gốc cũ dùng chữ mới', () => {
    const c = mk(), { api } = c;
    const frame = api.emailWrap_('', '', 'bi');
    assert.ok(Buffer.byteLength(frame, 'utf8') < 3000, String(Buffer.byteLength(frame, 'utf8')));
    assert.ok(!/<img|base64/.test(frame));
    const old = api.TEMPLATE_UPGRADES_.TUTOR_RESULT_EXPIRED.body_en;
    api.withLock_(() => {
      const tb = api.table_('EMAIL_TEMPLATES');
      tb.insert({ key: 'TUTOR_RESULT_EXPIRED', active: true, subject_en: 'My own subject', body_en: [].concat(old)[0] });
    });
    api.clearDbCache_(); api.clearContentCache_();
    const tpl = api.emailTemplate_('TUTOR_RESULT_EXPIRED');
    assert.strictEqual(tpl.subject_en, 'My own subject');
    assert.ok(/unpaid because the result wasn't confirmed in time/.test(tpl.body_en), tpl.body_en);
    api.seedContent_(); api.clearDbCache_(); api.clearContentCache_();   // bước của menu 1
    const row = api.table_('EMAIL_TEMPLATES').all().filter(r => r.key === 'TUTOR_RESULT_EXPIRED').pop();
    assert.ok(row.subject_en === 'My own subject' && /result wasn't confirmed in time/.test(row.body_en), row.body_en);
  });

  t('I403', '8.2.0: mailTutorResults_ (due, last, expired) chọn đúng mẫu, một thư tiếng Anh; lần nhắc cuối tô đỏ; không có buổi nào thì không lỗi', () => {
    const c = mk(), { api } = c;
    const b = booked(c), tutor = api.userById_('T001'), it = { booking: b, student: 'Học viên 3', expireAt: new Date(2026, 9, 17, 19, 30) };
    const run = (due, last, expired) => { api.mailTutorResults_(tutor, due, last, expired); return lastMail(c); };
    assert.ok(/^Please confirm your lesson results \(1\)$/.test(run([it], [], []).subject));
    let m = run([], [it], []);
    assert.ok(/^Last reminder: confirm your lesson results \(1\)$/.test(m.subject) && m.htmlBody.indexOf('#A81F17') !== -1 && m.htmlBody.indexOf('deadline 17/10/2026 19:30') !== -1, m.subject);
    m = run([], [], [it]);
    assert.ok(/^Unpaid: lesson results weren't confirmed \(1\)$/.test(m.subject) && /unpaid because the result wasn't confirmed in time/.test(m.htmlBody), m.subject);
    m = run([], [it], [it]);
    assert.ok(/^Lesson results: .*\(2\)$/.test(m.subject), m.subject);
    assert.strictEqual(m.to, EMAIL.T001);
    assert.deepStrictEqual(c.rows('MAIL_LOG').map(x => x.kind).filter(k => /^TUTOR_RESULT/.test(k)).slice(-4), ['TUTOR_RESULT_DUE', 'TUTOR_RESULT_LAST', 'TUTOR_RESULT_EXPIRED', 'TUTOR_RESULT_BOTH']);
  });

  t('I404', '8.2.0: báo kết quả xem xét: học viên hai thứ tiếng, tutor tiếng Anh kèm có lương hay không; buổi tự chốt thì học viên thấy Hoàn thành', () => {
    const c = mk(), { api, env } = c;
    const b = booked(c), stu = api.userById_('S003'), tutor = api.userById_('T001'), n0 = env.state.mails.length;
    assert.ok(api.mailDisputeResult_(Object.assign({}, b, { status: 'TUTOR_ABSENT' }), stu, tutor));
    const [s, tm] = env.state.mails.slice(n0);
    assert.ok(s.to === EMAIL.S003 && /Vắng tutor/.test(s.htmlBody) && /Tutor no-show/.test(s.htmlBody), s.htmlBody);
    assert.ok(tm.to === EMAIL.T001 && /^We've reviewed your lesson · /.test(tm.subject) && /This lesson is unpaid/.test(tm.htmlBody) && !/Vắng/.test(tm.htmlBody), tm.htmlBody);
    api.mailDisputeResult_(Object.assign({}, b, { status: 'NOT_COMPLETED', auto_reason: 'TUTOR_NO_UPDATE' }), stu, tutor);
    assert.ok(/Kết quả: <b>Hoàn thành<\/b>/.test(env.state.mails[n0 + 2].htmlBody));
  });

  t('I405', '8.2.0: email tổng hợp: tiêu đề nói con số quan trọng, mỗi sự kiện một dòng có mã buổi, không ghi chú, không Hoạt động khác, một nút mở trang quản trị', () => {
    const c = mk(), { api, env } = c;
    const b = booked(c);
    c.at('2026-10-12 10:30');
    api.notify_('ADMIN_CANCELLED', { entity: 'BOOKING', entity_id: b.booking_id, message: 'ghi chú rất dài không được vào thư', message_en: 'x' });
    api.logMenu_({ user: { getEmail: () => 'admin.karn@gmail.com' } }, 'AVAIL_OPEN', 'AVAILABILITY', '', '');
    c.at('2026-10-12 12:05'); api.hourlyJob();
    const m = env.state.mails.filter(x => x.to === ADMIN_TO && /^Trưa 12\/10: /.test(x.subject)).pop();
    assert.ok(m && /tin mới|việc/.test(m.subject), m && m.subject);
    const line = m.htmlBody.split('<div').filter(x => x.indexOf(b.booking_id) !== -1);
    assert.strictEqual(line.length, 1, 'đúng một dòng');
    const plain = line[0].replace(/<[^>]+>/g, '').replace(/^[^>]*>/, '');
    assert.ok(/● Admin huỷ[^•]* • Thứ 4 14\/10 19:00 · .+ · .+ — /.test(plain), plain);
    assert.ok(!/ghi chú rất dài|Hoạt động khác|Việc thường/.test(m.htmlBody));
    assert.strictEqual((m.htmlBody.match(/Mở trang quản trị/g) || []).length, 1);
    assert.ok(Buffer.byteLength(m.htmlBody, 'utf8') < 100000);
  });

  t('I406', '8.2.0 D22: mã BK trong thư admin (sự kiện lẻ và tổng hợp) trỏ đúng dòng BOOKINGS lúc gửi, kể cả khi dòng phía trên đã bị bỏ; mã không còn dòng để chữ thường; thư học viên không gắn link', () => {
    const c = mk(), { api, env } = c;
    const [a, b] = c.book('S003', [[K(14, 10), '19:00'], [K(15, 10), '19:00']]);
    env.state.spreadsheets.DB_STAGING_TEST.sheets.BOOKINGS.values.splice(1, 1);   // dòng của buổi a không còn
    api.clearDbCache_();
    const row = api.table_('BOOKINGS').byId(b.bookingId)._row, link = new RegExp('#gid=BOOKINGS&(amp;)?range=A' + row + '">' + b.bookingId + '</a>');
    assert.strictEqual(row, 2);
    const msg = 'Lỗi ở buổi ' + a.bookingId + ' và ' + b.bookingId;
    api.notify_('SYSTEM_ERROR', { message: msg, message_en: 'x' });
    const one = env.state.mails.filter(m => m.to === ADMIN_TO).pop();
    assert.ok(link.test(one.htmlBody) && one.htmlBody.indexOf('>' + a.bookingId + '</a>') === -1 && one.htmlBody.indexOf(a.bookingId) !== -1, one.htmlBody);
    assert.ok(/Mở trang quản trị/.test(one.htmlBody) && !/<a /.test(one.subject));
    c.at('2026-10-12 12:05'); api.hourlyJob();
    const sum = env.state.mails.filter(m => m.to === ADMIN_TO && /^Trưa /.test(m.subject)).pop();
    assert.ok(link.test(sum.htmlBody), sum.htmlBody);
    assert.strictEqual(api.linkBookingCodes_('<a href="x">' + b.bookingId + '</a>', 100000), '<a href="x">' + b.bookingId + '</a>', 'liên kết sẵn có giữ nguyên');
    assert.strictEqual(api.linkBookingCodes_(b.bookingId, 20), b.bookingId, 'quá cỡ thì để chữ');
    assert.ok(api.tplRender_('REG_REJECTED', EMAIL.S003, { name: b.bookingId }).html.indexOf('range=A') === -1);
  });
};
