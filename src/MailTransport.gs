/**
 * MailTransport.gs · Đường gửi email cố định (chunk 5Q, thay MailFix)
 *
 * Chỗ DUY NHẤT trong code được gọi dịch vụ gửi thư và đọc hạn mức email (test U49 quét src/, gọi ở file khác là đỏ).
 * Mọi email vẫn đi qua sendMail_ (Notify.gs) và sendTpl_ (luật 19, 32).
 *
 * CONFIG MAIL_TRANSPORT:
 *   GMAILAPP (mặc định) = GmailApp.sendEmail, đúng cách MailFix đã chạy từ 22/10: thư có bản HTML kèm bản chữ thuần,
 *                         tên hiển thị MAIL_FROM_NAME, trả lời về ADMIN_EMAIL. Không bị trả về hàng loạt như MailApp.
 *   MAILAPP             = MailApp.sendEmail (cách cũ, dự phòng; thư từng bị trả về trên tên miền của trường).
 *   RESEND              = Resend (chunk 5S): POST https://api.resend.com/emails bằng UrlFetchApp. Khoá CHỈ ở Script Property
 *                         RESEND_API_KEY (không ghi vào CONFIG, nhật ký, thông báo); địa chỉ gửi CONFIG MAIL_FROM_ADDRESS
 *                         (tên miền đã xác minh ở Resend). Thiếu khoá, thiếu địa chỉ, thiếu quyền, mạng hỏng hay Resend từ
 *                         chối thì thư đó tự gửi lại bằng GmailApp (ghi MAIL_FALLBACK, báo admin 1 lần mỗi giờ).
 *                         Hạn mức tự đặt ở CONFIG MAIL_DAILY_CAP (0 = không giới hạn), đếm người nhận Resend đã nhận hôm nay.
 *   Gõ sai hoặc trống: dùng GMAILAPP.
 * Quyền: GmailApp dùng quyền gmail.send (đã có trong appsscript.json từ 5J), RESEND dùng script.external_request (từ 5S).
 * Google báo thiếu quyền khi gửi bằng GmailApp
 * thì thư đó tự gửi lại bằng MailApp (ghi MAIL_FALLBACK, báo admin), để email quan trọng không mất.
 * Hạn mức Google: tính chung mọi thư Apps Script gửi trong ngày; đọc bằng MailApp.getRemainingDailyQuota (GmailApp
 * không có hàm đọc hạn mức). Đọc lỗi thì trả -1 (không rõ).
 */

var MAIL_TRANSPORTS_ = ['GMAILAPP', 'MAILAPP', 'RESEND'];
var RESEND_URL_ = 'https://api.resend.com/emails';
var MAIL_FALLBACK_NOTIFIED_ = {};
/** Vì sao thư gần nhất không đi được bằng Resend (menu Kiểm tra gửi email hiện cho admin). Đã bỏ khoá. */
var LAST_MAIL_ERROR_ = '';
/** Đường gửi của thư gần nhất trong lượt chạy này (menu Kiểm tra gửi email hiện đường thật đã dùng, kể cả khi tự gửi lại). */
var LAST_MAIL_TRANSPORT_ = '';

function mailTransport_() {
  var m = ''; try { m = String(cfg_('MAIL_TRANSPORT') || '').trim().toUpperCase(); } catch (e) { }
  return MAIL_TRANSPORTS_.indexOf(m) === -1 ? 'GMAILAPP' : m;
}

/**
 * Hạn mức email còn lại hôm nay (số người nhận) của đường đang dùng. -1 = không đọc được.
 * RESEND dùng được: MAIL_DAILY_CAP trừ số đã gửi qua Resend hôm nay (cap 0 = Infinity, không giới hạn).
 * RESEND thiếu khoá hay địa chỉ gửi: mọi thư đang đi đường Google nên trả hạn mức Google. Thư vừa rồi trong lượt chạy này phải đi
 * đường Google (Resend hỏng): lấy số nhỏ hơn giữa hai hạn mức, để marketing và thư nhắc không ăn hết hạn mức Google.
 */
function mailBudget_() {
  if (mailTransport_() === 'RESEND' && !resendProblem_()) {
    var cap = Number(cfg_('MAIL_DAILY_CAP')) || 0, left = cap > 0 ? Math.max(0, cap - resendSentToday_(0)) : Infinity;
    return LAST_MAIL_ERROR_ ? Math.min(left, googleBudget_()) : left;
  }
  return googleBudget_();
}

function googleBudget_() {
  try { var n = Number(MailApp.getRemainingDailyQuota()); return isNaN(n) ? -1 : n; } catch (e) { return -1; }
}

function mailBudgetText_(n) { return n === Infinity ? 'không giới hạn' : String(n); }

/** Bản chữ thuần từ HTML (thư có cả 2 bản ít bị coi là thư rác hơn). Chép từ MailFix. */
function mailPlainText_(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '\n\n')
    .replace(/<\/(td|th)>/gi, ' ')
    .replace(/<a\s[^>]*href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d{1,6});/g, function (m, n) { var c = Number(n); return c > 0 && c < 65536 ? String.fromCharCode(c) : m; })
    .replace(/&amp;/g, '&')
    .split('\n').map(function (l) { return l.replace(/[ \t]+$/, ''); }).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isMailPermissionError_(e) {
  return /permission|authori[sz]|scope|quyền|không có quyền|not allowed to/i.test(String((e && e.message) || e));
}

/** 'a@x, b@y' → ['a@x', 'b@y']. */
function mailAddressList_(s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x; }); }

/** Gmail từ chối tiêu đề quá 250 ký tự ("Argument too large: subject"). Mọi tiêu đề cắt ở ranh giới từ, tối đa chừng này ký tự. */
var MAIL_SUBJECT_MAX_ = 200;
function mailSubject_(s) {
  s = String(s || '').replace(/[\r\n]+/g, ' ');
  if (s.length <= MAIL_SUBJECT_MAX_) return s;
  var cut = s.substring(0, MAIL_SUBJECT_MAX_), space = cut.lastIndexOf(' ');
  // Không còn ranh giới từ ở nửa sau (chuỗi mã dài): cắt cứng, không để nửa ký tự emoji.
  cut = space > MAIL_SUBJECT_MAX_ / 2 ? cut.substring(0, space) : cut.substring(0, MAIL_SUBJECT_MAX_ - 1).replace(/[\uD800-\uDBFF]$/, '');
  return cut.replace(/[\s,;:·|(\[]+$/, '') + '…';
}

/**
 * Gửi một thư. msg = { to, subject, htmlBody, name, replyTo, cc, bcc }. Ném lỗi khi mọi đường đều từ chối (sendMail_ bắt và ghi MAIL_FAILED).
 * Trả tên đường đã gửi ('RESEND', 'GMAILAPP' hoặc 'MAILAPP').
 */
function mailDeliver_(msg) {
  var to = String(msg.to || '').trim();
  if (!to) throw new Error('Thiếu người nhận email');
  var subject = mailSubject_(msg.subject);
  var opts = {};
  ['htmlBody', 'name', 'replyTo', 'cc', 'bcc'].forEach(function (k) {
    if (msg[k] !== undefined && msg[k] !== null && String(msg[k]) !== '') opts[k] = msg[k];
  });
  var body = msg.body || (msg.htmlBody ? mailPlainText_(msg.htmlBody) : '');
  LAST_MAIL_ERROR_ = '';
  if (mailTransport_() !== 'RESEND') return mailDeliverGoogle_(to, subject, body, opts);
  try { resendSend_(to, subject, body, opts); }
  catch (e) {
    var why = resendRedact_(e).substring(0, 300), used;
    try { used = mailDeliverGoogle_(to, subject, body, opts); }
    catch (g) { throw new Error('Resend: ' + why + ' | Google: ' + String((g && g.message) || g)); }
    LAST_MAIL_ERROR_ = why;
    mailFallbackNotice_(to, why, 'RESEND', used);
    return used;
  }
  // Ngoài try: thư đã được Resend nhận, lỗi đếm không được làm thư gửi thêm lần nữa.
  resendSentToday_([to, opts.cc, opts.bcc].reduce(function (n, s) { return n + mailAddressList_(s).length; }, 0));
  return (LAST_MAIL_TRANSPORT_ = 'RESEND');
}

/** Đường Google: MailApp khi chọn MAILAPP, còn lại GmailApp (thiếu quyền thì tự gửi lại bằng MailApp). Trả tên đường đã dùng. */
function mailDeliverGoogle_(to, subject, body, opts) {
  if (mailTransport_() === 'MAILAPP') {
    MailApp.sendEmail(Object.assign({ to: to, subject: subject, body: body }, opts));
    return (LAST_MAIL_TRANSPORT_ = 'MAILAPP');
  }
  try {
    GmailApp.sendEmail(to, subject, body, opts);
    return (LAST_MAIL_TRANSPORT_ = 'GMAILAPP');
  } catch (e) {
    if (!isMailPermissionError_(e)) throw e;
    // Thiếu quyền GmailApp (appsscript.json bị dán thiếu dòng gmail.send): gửi lại bằng MailApp để email quan trọng không mất.
    var gErr = String((e && e.message) || e);
    try { MailApp.sendEmail(Object.assign({ to: to, subject: subject, body: body }, opts)); }
    catch (e2) { throw new Error('GmailApp: ' + gErr + ' | MailApp: ' + String((e2 && e2.message) || e2)); }
    mailFallbackNotice_(to, gErr, 'GMAILAPP', 'MAILAPP');
    return (LAST_MAIL_TRANSPORT_ = 'MAILAPP');
  }
}

/**
 * Báo admin đường đang chọn hỏng và thư đã gửi lại bằng đường khác: mỗi đường hỏng tối đa 1 lần mỗi giờ (mỗi lượt chạy là một
 * lần chạy mới, cờ trong bộ nhớ không đủ). from = 'GMAILAPP' hoặc 'RESEND', used = đường đã gửi thay.
 */
function mailFallbackNotice_(to, err, from, used) {
  var mark = from === 'RESEND' ? 'mail_fb_notice_resend' : 'mail_fb_notice';
  // Đặt dấu TRƯỚC khi báo: notify_ có thể gửi thư, thư đó lại tự gửi lại và gọi hàm này; dấu đã có nên dừng.
  try { var c = CacheService.getScriptCache(); if (c.get(mark)) return; c.put(mark, '1', 3600); }
  catch (x) { if (MAIL_FALLBACK_NOTIFIED_[mark]) return; MAIL_FALLBACK_NOTIFIED_[mark] = true; }
  try { logActivity_('SYSTEM', 'MAIL_FALLBACK', 'MAIL', '', { to: to, from: from, used: used, error: String(err).substring(0, 300) }); } catch (x) { }
  try {
    // Không báo qua email (đường gửi đang hỏng): chỉ ghi NOTIFICATIONS, như sendMail_.
    var r = notifyRule_('MAIL_FAILED'); if (r.channel === NOTIFY_CHANNEL.EMAIL) return;
    var rs = from === 'RESEND';
    notify_('MAIL_FAILED', {
      message: (rs ? 'Resend không gửi được, thư vừa gửi lại bằng ' + used + ' (hạn mức Google). Kiểm RESEND_API_KEY (Thuộc tính tập lệnh), MAIL_FROM_ADDRESS (CONFIG), tên miền và hạn mức trên resend.com, rồi chạy menu Email → Kiểm tra gửi email.'
        : 'GmailApp thiếu quyền, thư vừa gửi lại bằng MailApp (dễ bị trả về). Mở appsscript.json, kiểm dòng gmail.send, chạy menu Email → Kiểm tra gửi email để cấp quyền lại.') + ' Lỗi: ' + err,
      message_en: (rs ? 'Resend didn\'t work, so we sent the email with ' + used + ' (Google quota). Check RESEND_API_KEY (script properties), MAIL_FROM_ADDRESS (CONFIG), the domain and quota on resend.com, then run the mail test menu.'
        : 'GmailApp doesn\'t have permission, so we sent the email with MailApp (it may bounce). Check the gmail.send line in appsscript.json, then run the mail test menu to authorize it again.') + ' Error: ' + err
    });
  } catch (x) { }
}

// ── Resend (chunk 5S) ──

function resendKey_() { try { return String(props_().getProperty('RESEND_API_KEY') || '').trim(); } catch (e) { return ''; } }
/** Địa chỉ gửi qua Resend (CONFIG MAIL_FROM_ADDRESS). Trống khi chưa điền. */
function mailFromAddress_() { try { return String(cfg_('MAIL_FROM_ADDRESS') || '').trim(); } catch (e) { return ''; } }

/** '' = Resend đủ cấu hình; ngược lại câu nói thiếu gì (không chứa khoá). */
function resendProblem_() {
  if (!resendKey_()) return 'thiếu RESEND_API_KEY trong Thuộc tính tập lệnh (Cài đặt dự án → Thuộc tính tập lệnh)';
  if (!isEmail_(mailFromAddress_())) return 'ô MAIL_FROM_ADDRESS trong CONFIG trống hoặc không phải địa chỉ email';
  return '';
}

/** Chữ lỗi không còn khoá API (khoá đang dùng và mọi chuỗi dạng re_...). */
function resendRedact_(e) {
  var s = String((e && e.message) || e), key = resendKey_();
  if (key) s = s.split(key).join('***');
  return s.replace(/\bre_[A-Za-z0-9_\-]{8,}/g, '***');
}

/** Hàm thuần: thân yêu cầu gửi thư của Resend. */
function resendPayload_(from, to, subject, body, opts) {
  var name = String(opts.name || '').replace(/["<>,;\r\n]/g, '').trim();
  var p = { from: name ? name + ' <' + from + '>' : from, to: mailAddressList_(to), subject: subject, text: body };
  if (opts.htmlBody) p.html = String(opts.htmlBody);
  if (opts.cc) p.cc = mailAddressList_(opts.cc);
  if (opts.bcc) p.bcc = mailAddressList_(opts.bcc);
  if (opts.replyTo) p.reply_to = mailAddressList_(opts.replyTo);
  return p;
}

/** Gửi một thư qua Resend. Trả về khi Resend đã nhận thư; ném lỗi khi thiếu cấu hình, không gọi được hay Resend trả mã khác 2xx. */
function resendSend_(to, subject, body, opts) {
  var problem = resendProblem_();
  if (problem) throw new Error(problem);
  var req = {
    method: 'post', contentType: 'application/json; charset=utf-8', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + resendKey_(), 'Idempotency-Key': Utilities.getUuid() },
    payload: JSON.stringify(resendPayload_(mailFromAddress_(), to, subject, body, opts))
  };
  var res;
  // Lỗi mạng hay hết giờ chờ: chưa biết Resend đã nhận chưa. Gọi lại một lần với cùng Idempotency-Key nên không thành thư thứ hai.
  try { res = UrlFetchApp.fetch(RESEND_URL_, req); }
  catch (e) { res = UrlFetchApp.fetch(RESEND_URL_, req); }
  var code = Number(res.getResponseCode()), text = String(res.getContentText() || '');
  if (code >= 200 && code < 300) return;
  // Lần gọi trước (bị đứt) còn đang được Resend xử lý: Resend đã giữ thư, không gửi thêm bằng Google.
  if (code === 409 && text.indexOf('concurrent_idempotent_requests') !== -1) return;
  throw new Error('Resend trả mã ' + code + ': ' + text);
}

/**
 * Số người nhận Resend đã nhận hôm nay (ngày theo getNow_); add = số vừa gửi thêm (0 để đọc). Bộ đệm theo ngày trong CacheService,
 * mất bộ đệm thì đếm lại MAIL_LOG (dòng transport RESEND).
 */
function resendSentToday_(add) {
  var key = 'resend_sent_' + dateKey_(getNow_()), cache = null, cur = null;
  try { cache = CacheService.getScriptCache(); cur = cache.get(key); } catch (e) { }
  var n = (cur === null ? resendCountMailLog_() : Number(cur) || 0) + add;
  try { cache.put(key, String(n), 21600); } catch (e2) { }
  return n;
}
function resendCountMailLog_() {
  var today = dateKey_(getNow_()), n = 0;
  try {
    table_('MAIL_LOG').all().forEach(function (m) {
      if (String(m.transport) !== 'RESEND') return;
      var t = asDate_(m.time);
      if (t && dateKey_(t) === today) n += mailAddressList_(m.to).length;
    });
  } catch (e) { }
  return n;
}
