/**
 * resend.js · Test đường gửi email Resend (chunk 5S, bản 8.1.10). Được integration.js gọi: require('./resend')(t).
 * UrlFetchApp là bản giả trong gas_mock: không bao giờ gọi mạng; khoá trong test là khoá giả.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { mk } = require('./scenarios');

const KEY = 're_TestKey_0123456789abcdef';
const FROM = 'booking@mail.thaiput.vn';

function cfgSet(c, key, value) {
  c.api.clearDbCache_();
  c.api.withLock_(() => { const tb = c.api.table_('CONFIG'), r = tb.byId(key); if (r) tb.update(r, { value }); else tb.insert({ key, value }); });
  c.api.clearConfigCache_();
}
/** Môi trường đã bật Resend đủ cấu hình. */
function on(plan) {
  const c = mk('2026-10-12 10:00');
  c.env.state.props.RESEND_API_KEY = KEY;
  cfgSet(c, 'MAIL_TRANSPORT', 'RESEND'); cfgSet(c, 'MAIL_FROM_ADDRESS', FROM);
  c.seen = server(c, plan);
  return c;
}
/** Máy chủ Resend giả. plan: đáp án cố định hoặc hàm (lần thứ n); 'NETWORK' = ném lỗi như mất mạng, hết giờ chờ. */
function server(c, plan) {
  const seen = [];
  c.env.state.urlFetch = (url, opts) => {
    seen.push({ url, opts, body: JSON.parse(opts.payload), key: opts.headers['Idempotency-Key'] });
    const p = typeof plan === 'function' ? plan(seen.length) : plan;
    if (p === 'NETWORK') throw new Error('Address unavailable: https://api.resend.com/emails');
    return p || { code: 200, body: JSON.stringify({ id: 'email-' + seen.length }) };
  };
  return seen;
}
const rows = (c, tab) => { c.api.clearDbCache_(); return c.api.table_(tab).all(); };
const mailLog = (c, kind) => rows(c, 'MAIL_LOG').filter(r => r.kind === kind);
const fallbacks = (c) => rows(c, 'ACTIVITY_LOG').filter(r => r.action === 'MAIL_FALLBACK');
const send = (c, to, kind, priority) => c.api.sendMail_(to, 'Xin chào', '<p>Xin chào</p>', kind || 'RS', priority || 'high');

module.exports = function (t) {
  t('I300', 'Resend tắt (mặc định): GMAILAPP, MAILAPP, gõ sai hay có sẵn khoá cũng không gọi UrlFetchApp lần nào; thư đi đường Google như 8.1.9; appsscript.json thêm đúng một quyền script.external_request', () => {
    const c = mk('2026-10-12 10:00'), api = c.api, st = c.env.state;
    st.props.RESEND_API_KEY = KEY; cfgSet(c, 'MAIL_FROM_ADDRESS', FROM);
    assert.strictEqual(api.DEFAULTS_.MAIL_TRANSPORT, 'GMAILAPP');
    for (const [value, used] of [['GMAILAPP', 'GMAILAPP'], ['MAILAPP', 'MAILAPP'], ['RESSEND', 'GMAILAPP'], ['', 'GMAILAPP']]) {
      cfgSet(c, 'MAIL_TRANSPORT', value);
      const n = st.mails.length;
      assert.ok(send(c, 'a@x.test', 'RS0') && api.sendTpl_('MAIL_TEST', 'a@x.test', { code: 'M1', time: 't', sender: 's' }));
      assert.deepStrictEqual(st.mails.slice(n).map(m => m.transport), [used, used], value);
      assert.strictEqual(api.mailBudget_(), 1500 - st.mails.length, 'hạn mức Google');
    }
    assert.ok(api.testSystem().errors.every(x => !/Resend|RESEND/.test(x)));
    assert.strictEqual(st.fetches.length, 0, 'không gọi UrlFetchApp');
    const scopes = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'appsscript.json'), 'utf8')).oauthScopes.map(s => s.split('/auth/')[1]);
    assert.deepStrictEqual(scopes.slice().sort(), ['calendar', 'drive', 'gmail.send', 'script.container.ui', 'script.external_request', 'script.scriptapp', 'script.send_mail', 'spreadsheets', 'userinfo.email']);
  });

  t('I301', 'Resend bật: POST /emails, Bearer từ Script Property, Idempotency-Key riêng mỗi thư, from có tên, to, cc, bcc, reply_to, subject, html, text giữ nguyên tiếng Việt và tiếng Thái; MAIL_LOG ghi RESEND, không đi qua Google', () => {
    const c = on(), api = c.api, st = c.env.state, g0 = st.mails.length;
    assert.ok(api.sendMail_('a@x.test,b@x.test', 'Xác nhận · ยืนยัน', '<p>Xin <b>chào</b> สวัสดี</p>', 'RS1', 'high'));
    assert.strictEqual(st.mails.length, g0, 'không đi qua Google');
    const q = c.seen[0];
    assert.strictEqual(q.url, 'https://api.resend.com/emails');
    assert.deepStrictEqual([q.opts.method, q.opts.muteHttpExceptions, q.opts.contentType], ['post', true, 'application/json; charset=utf-8']);
    assert.strictEqual(q.opts.headers.Authorization, 'Bearer ' + KEY);
    assert.deepStrictEqual(q.body, { from: api.cfg_('MAIL_FROM_NAME') + ' <' + FROM + '>', to: ['a@x.test', 'b@x.test'], subject: 'Xác nhận · ยืนยัน',
      text: 'Xin chào สวัสดี', html: '<p>Xin <b>chào</b> สวัสดี</p>', reply_to: [api.cfgList_('ADMIN_EMAIL')[0]] });
    assert.strictEqual(mailLog(c, 'RS1')[0].transport, 'RESEND');
    api.mailDeliver_({ to: 'a@x.test', subject: 'S\r\nBcc: z@x.test', htmlBody: '<p>x</p>', name: 'Trường "Thái" <ไทย>,', cc: 'c@x.test', bcc: 'd@x.test, e@x.test' });
    const b = c.seen[1].body;
    assert.deepStrictEqual([b.from, b.cc, b.bcc, b.subject], ['Trường Thái ไทย <' + FROM + '>', ['c@x.test'], ['d@x.test', 'e@x.test'], 'S Bcc: z@x.test']);
    assert.ok(c.seen[0].key && c.seen[1].key && c.seen[0].key !== c.seen[1].key, 'mỗi thư một Idempotency-Key');
  });

  t('I302', 'Resend chắc chắn chưa gửi (thiếu khoá, thiếu hay sai MAIL_FROM_ADDRESS, 4xx, 429, 5xx, mất mạng, chưa cấp quyền): thư tự đi GmailApp, không ném lỗi, MAIL_FALLBACK và thông báo 1 lần mỗi giờ; GmailApp thiếu quyền thì MailApp; mọi đường hỏng thì MAIL_FAILED', () => {
    const c = on(), api = c.api, st = c.env.state;
    const viaGoogle = (label, fetches) => {
      const n = st.mails.length, f = st.fetches.length;
      assert.ok(send(c, 'f@x.test', 'RS2'), label);
      assert.strictEqual(st.mails.length, n + 1, label);
      assert.strictEqual(st.mails[n].transport, 'GMAILAPP', label);
      assert.strictEqual(st.fetches.length - f, fetches, label + ': số lần gọi Resend');
    };
    for (const code of [400, 401, 403, 422, 429, 500, 503]) { server(c, { code, body: '{"name":"x","message":"lỗi ' + code + '"}' }); viaGoogle('mã ' + code, 1); }
    server(c, { code: 409, body: '{"name":"invalid_idempotent_request"}' }); viaGoogle('409 khoá trùng thân khác', 1);
    server(c, 'NETWORK'); viaGoogle('mất mạng', 2);
    st.urlFetchNoPermission = true; viaGoogle('chưa cấp quyền', 0); st.urlFetchNoPermission = false;
    delete st.props.RESEND_API_KEY; viaGoogle('thiếu khoá', 0); st.props.RESEND_API_KEY = KEY;
    cfgSet(c, 'MAIL_FROM_ADDRESS', ''); viaGoogle('thiếu địa chỉ gửi', 0);
    cfgSet(c, 'MAIL_FROM_ADDRESS', 'thaiput'); viaGoogle('địa chỉ gửi sai', 0);
    cfgSet(c, 'MAIL_FROM_ADDRESS', FROM);
    assert.ok(mailLog(c, 'RS2').length === 13 && mailLog(c, 'RS2').every(r => r.transport === 'GMAILAPP'));
    assert.strictEqual(fallbacks(c).length, 1, 'một lần mỗi giờ');
    const d = JSON.parse(fallbacks(c)[0].detail);
    assert.ok(d.from === 'RESEND' && d.used === 'GMAILAPP' && /400/.test(d.error), fallbacks(c)[0].detail);
    const notes = () => rows(c, 'NOTIFICATIONS').filter(n => /^Resend không gửi được/.test(n.message) && /^Resend didn't work/.test(n.message_en));
    assert.strictEqual(notes().length, 1);
    st.cacheClockMs += 3601 * 1000; server(c, { code: 500, body: 'x' }); viaGoogle('giờ sau', 1);
    assert.strictEqual(fallbacks(c).length, 2, 'qua 1 giờ báo lại');
    // Dấu báo của Resend không nuốt báo "GmailApp thiếu quyền"
    st.gmailNoPermission = true;
    const n = st.mails.length;
    assert.ok(send(c, 'g@x.test', 'RS3'));
    assert.strictEqual(st.mails[n].transport, 'MAILAPP');
    assert.strictEqual(mailLog(c, 'RS3')[0].transport, 'MAILAPP');
    assert.deepStrictEqual(fallbacks(c).map(r => JSON.parse(r.detail).from), ['RESEND', 'RESEND', 'GMAILAPP']);
    st.gmailNoPermission = false;
    c.env.globals.GmailApp.sendEmail = () => { throw new Error('Service invoked too many times for one day: email.'); };
    assert.strictEqual(send(c, 'h@x.test', 'RS4'), false, 'không ném lỗi');
    const failed = rows(c, 'ACTIVITY_LOG').filter(r => r.action === 'MAIL_FAILED').pop();
    assert.ok(/Resend: .*500.*Google: Service invoked/.test(failed.detail), failed.detail);
    assert.strictEqual(mailLog(c, 'RS4').length, 0);
  });

  t('I303', 'Resend hết giờ chờ hay đứt mạng giữa chừng: gọi lại một lần với CÙNG Idempotency-Key, được nhận thì không gửi thêm bằng Google; 409 đang xử lý cùng khoá cũng coi là Resend đã giữ thư', () => {
    for (const second of [null, { code: 409, body: '{"name":"concurrent_idempotent_requests"}' }]) {
      const c = on(n => (n === 1 ? 'NETWORK' : second)), g0 = c.env.state.mails.length;
      assert.ok(send(c, 'a@x.test', 'RS5'));
      assert.strictEqual(c.seen.length, 2);
      assert.strictEqual(c.seen[0].key, c.seen[1].key);
      assert.deepStrictEqual(c.seen[0].body, c.seen[1].body);
      assert.strictEqual(c.env.state.mails.length, g0, 'không gửi thêm bằng Google');
      assert.strictEqual(mailLog(c, 'RS5')[0].transport, 'RESEND');
      assert.strictEqual(fallbacks(c).length, 0);
    }
  });

  t('I304', 'Khoá Resend không lọt vào Sheets (CONFIG, nhật ký, thông báo), bộ đệm, log, email, chữ menu, dù Resend hay UrlFetchApp trả lại khoá trong lỗi; src và dist không chứa chuỗi dạng khoá', () => {
    const other = 're_OldKey_zyxwvu987654';
    const leak = [{ code: 401, body: '{"message":"API key ' + KEY + ' is invalid, old ' + other + '"}' }, 'THROW'];
    for (const plan of leak) {
      const c = on(), st = c.env.state;
      st.urlFetch = (url, opts) => { if (plan === 'THROW') throw new Error('Attribute provided with invalid value: Header:' + opts.headers.Authorization); return plan; };
      assert.ok(send(c, 'a@x.test', 'RS6'));
      c.env.globals.GmailApp.sendEmail = () => { throw new Error('hết hạn mức'); };
      assert.strictEqual(send(c, 'b@x.test', 'RS7'), false);
      st.uiScript = [{ button: 'OK', text: 'c@x.test' }]; st.activeUserEmail = 'admin.karn@gmail.com';
      c.api.menuMailTest();
      const seen = JSON.stringify([st.spreadsheets, st.cache, c.env.logs, st.mails, st.uiLog, c.api.testSystem()]);
      assert.ok(seen.indexOf('***') !== -1, 'đã che');
      assert.ok(seen.indexOf(KEY) === -1 && seen.indexOf(other) === -1, 'lộ khoá: ' + seen.substr(Math.max(0, seen.search(/re_(TestKey|OldKey)/) - 200), 300));
    }
    const root = path.join(__dirname, '..');
    for (const dir of ['src', 'src/ui', 'dist', 'dist_google_login']) {
      fs.readdirSync(path.join(root, dir), { withFileTypes: true }).filter(f => f.isFile()).forEach(f =>
        assert.ok(!/\bre_[A-Za-z0-9_-]{16,}/.test(fs.readFileSync(path.join(root, dir, f.name), 'utf8')), dir + '/' + f.name));
    }
  });

  t('I305', 'Hạn mức Resend: MAIL_DAILY_CAP trừ số người nhận Resend đã nhận hôm nay; mất bộ đệm đếm lại MAIL_LOG; thư ưu tiên thấp dừng đúng ngưỡng, thư quan trọng vẫn đi; thư đi đường Google không trừ; ngày mới đầy lại; 0 = không giới hạn; thiếu khoá thì trả hạn mức Google', () => {
    const c = on(), api = c.api, st = c.env.state;
    assert.strictEqual(api.DEFAULTS_.MAIL_DAILY_CAP, 100);
    cfgSet(c, 'MAIL_DAILY_CAP', 20);
    assert.strictEqual(api.mailBudget_(), 20);
    send(c, 'a@x.test,b@x.test'); send(c, 'c@x.test'); send(c, 'd@x.test');
    assert.strictEqual(api.mailBudget_(), 16, 'đếm theo người nhận');
    assert.ok(send(c, 'e@x.test', 'LOW', 'low'), 'còn 16 > 15: gửi');
    assert.strictEqual(send(c, 'f@x.test', 'LOW', 'low'), false, 'còn 15: bỏ');
    server(c, { code: 500, body: 'x' }); send(c, 'g@x.test'); server(c);
    assert.strictEqual(api.mailBudget_(), 15, 'thư đi đường Google không trừ');
    Object.keys(st.cache).filter(k => /^resend_sent_/.test(k)).forEach(k => delete st.cache[k]);
    api.clearDbCache_();
    assert.strictEqual(api.mailBudget_(), 15, 'đếm lại từ MAIL_LOG');
    api.mailDeliver_({ to: 'a@x.test', subject: 'S', htmlBody: 'x', cc: 'b@x.test', bcc: 'c@x.test' });
    assert.strictEqual(api.mailBudget_(), 12, 'cc, bcc cũng là người nhận');
    cfgSet(c, 'MAIL_DAILY_CAP', 2);
    assert.strictEqual(api.mailBudget_(), 0);
    const n = c.env.state.fetches.length;
    assert.ok(send(c, 'h@x.test'), 'thư quan trọng vẫn đi'); assert.strictEqual(st.fetches.length, n + 1);
    // Thư qua Resend không tính vào ước tính hạn mức Google
    st.props.SIM_NOW = '';
    const realNow = Date.now; Date.now = () => api.getNow_().getTime();
    try { assert.strictEqual(api.mailSentToday_(), rows(c, 'MAIL_LOG').filter(r => r.transport !== 'RESEND' && r.time >= new Date(api.getNow_().getTime() - 86400000)).reduce((k, r) => k + String(r.to).split(',').length, 0)); }
    finally { Date.now = realNow; }
    cfgSet(c, 'MAIL_DAILY_CAP', 0);
    assert.strictEqual(api.mailBudget_(), Infinity);
    assert.strictEqual(api.mailBudgetText_(api.mailBudget_()), 'không giới hạn');
    assert.ok(send(c, 'i@x.test', 'LOW', 'low'));
    delete st.props.RESEND_API_KEY;
    assert.strictEqual(api.mailBudget_(), 1500 - st.mails.length, 'đang đi đường Google');
    st.props.RESEND_API_KEY = KEY;
    // Resend vừa hỏng: hạn mức Google cũng chặn thư nhắc và marketing; Resend gửi được lại thì về hạn mức Resend
    st.mailQuota = st.mails.length + 1 + 10; server(c, { code: 500, body: 'x' }); send(c, 'j@x.test');
    assert.strictEqual(api.mailBudget_(), 10);
    assert.strictEqual(send(c, 'k@x.test', 'LOW', 'low'), false);
    server(c); send(c, 'l@x.test');
    assert.strictEqual(api.mailBudget_(), Infinity);
    st.mailQuota = 1500; cfgSet(c, 'MAIL_DAILY_CAP', 20);
    c.at('2026-10-13 09:00');
    assert.strictEqual(api.mailBudget_(), 20, 'ngày mới');
  });

  t('I306', 'Email marketing qua Resend dừng đúng ngưỡng MAIL_DAILY_CAP trừ MARKETING_QUOTA_RESERVE; MAIL_DAILY_CAP = 0 thì gửi hết', () => {
    const c = on(), api = c.api;
    api.withLock_(() => { api.table_('MARKETING_EMAILS').insert({ campaign_id: 'RSMKT', status: 'READY', audience: 'ALL_STUDENTS', subject_vi: 'Tin mới', body_vi: 'Chào {{name}}', subject_en: 'News', body_en: 'Hi {{name}}' }); });
    cfgSet(c, 'MAIL_DAILY_CAP', 9); cfgSet(c, 'MARKETING_QUOTA_RESERVE', 6);
    let r = api.marketingSend_('RSMKT', 'test');
    assert.deepStrictEqual([r.sent, r.stopped, c.seen.length], [3, 'QUOTA', 3]);
    assert.strictEqual(api.marketingPlan_('RSMKT').canSend, 0);
    cfgSet(c, 'MAIL_DAILY_CAP', 0);
    r = api.marketingSend_('RSMKT', 'test');
    assert.deepStrictEqual([r.sent, r.remaining, c.seen.length], [5, 0, 8]);
  });

  t('I307', 'Menu 2 và menu Kiểm tra gửi email hiện đúng đường đã dùng: Resend đủ cấu hình; thiếu khoá hoặc MAIL_FROM_ADDRESS là LỖI và nói thư đi đường Google; Resend lỗi lúc gửi thì menu nói lý do và đường đã gửi thay', () => {
    const c = on(), api = c.api, st = c.env.state;
    const run = (to) => { st.uiScript = [{ button: 'OK', text: to }]; st.uiLog = []; st.activeUserEmail = 'admin.karn@gmail.com'; api.menuMailTest(); return st.uiLog.filter(x => x.kind === 'alert').pop(); };
    const text = (a) => a.title + '\n' + a.msg;
    let s = api.testSystem();
    assert.ok(s.lines.indexOf('Đường gửi email: RESEND') !== -1, s.lines.join('\n'));
    assert.ok(s.lines.some(x => /qua Resend: 100 người nhận \(MAIL_DAILY_CAP 100, đã gửi 0\)/.test(x)), s.lines.join('\n'));
    assert.ok(!s.lines.some(x => /Email còn gửi được hôm nay: \d/.test(x)), 'không hiện hạn mức Google');
    assert.ok(s.errors.every(x => !/RESEND/.test(x)));
    assert.ok(s.warnings.some(x => /MARKETING_QUOTA_RESERVE \(100\)/.test(x)), 'mặc định 100 trừ 100: marketing không gửi được');
    let a = text(run('a@x.test'));
    assert.ok(/Resend đã NHẬN thư/.test(a) && /đường gửi RESEND\. Hạn mức còn: 100 → 99/.test(a) && a.indexOf('Từ ' + FROM) !== -1 && /resend\.com → Emails/.test(a), a);
    assert.ok(api.testSystem().lines.indexOf('Thư gửi gần nhất đã đi đường: RESEND') !== -1);
    server(c, { code: 401, body: '{"message":"API key is invalid"}' });
    a = text(run('a@x.test'));
    assert.ok(/Google đã NHẬN thư/.test(a) && /đường gửi GMAILAPP \(Resend không gửi được: Resend trả mã 401/.test(a) && !/GmailApp thiếu quyền/.test(a), a);
    assert.ok(api.testSystem().lines.some(x => /^Thư gửi gần nhất đã đi đường: GMAILAPP \(/.test(x)));
    for (const [prep, re] of [[() => cfgSet(c, 'MAIL_FROM_ADDRESS', ''), /MAIL_FROM_ADDRESS/], [() => { cfgSet(c, 'MAIL_FROM_ADDRESS', FROM); delete st.props.RESEND_API_KEY; }, /RESEND_API_KEY/]]) {
      prep();
      s = api.testSystem();
      assert.ok(s.errors.some(x => re.test(x) && /đường Google/.test(x)), s.errors.join('; '));
      assert.ok(s.lines.some(x => /Email còn gửi được hôm nay: \d/.test(x)), 'hiện hạn mức Google');
    }
    a = text(run('a@x.test'));
    assert.ok(/đường gửi GMAILAPP \(Resend không gửi được: thiếu RESEND_API_KEY/.test(a), a);
    c.env.globals.GmailApp.sendEmail = () => { throw new Error('hết hạn mức'); };
    a = text(run('a@x.test'));
    assert.ok(/Resend và Google đều TỪ CHỐI/.test(a), a);
  });
};
