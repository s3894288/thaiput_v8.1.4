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
 *   Giá trị khác, gõ sai hoặc trống: dùng GMAILAPP.
 * Quyền: GmailApp dùng quyền gmail.send (đã có trong appsscript.json từ 5J). Google báo thiếu quyền khi gửi bằng GmailApp
 * thì thư đó tự gửi lại bằng MailApp (ghi MAIL_FALLBACK, báo admin), để email quan trọng không mất.
 * Hạn mức Google: tính chung mọi thư Apps Script gửi trong ngày; đọc bằng MailApp.getRemainingDailyQuota (GmailApp
 * không có hàm đọc hạn mức). Đọc lỗi thì trả -1 (không rõ).
 */

var MAIL_TRANSPORTS_ = ['GMAILAPP', 'MAILAPP'];
var MAIL_FALLBACK_NOTIFIED_ = false;
/** Đường gửi của thư gần nhất trong lượt chạy này (menu Kiểm tra gửi email hiện đường thật đã dùng, kể cả khi tự gửi lại). */
var LAST_MAIL_TRANSPORT_ = '';

function mailTransport_() {
  var m = ''; try { m = String(cfg_('MAIL_TRANSPORT') || '').trim().toUpperCase(); } catch (e) { }
  return MAIL_TRANSPORTS_.indexOf(m) === -1 ? 'GMAILAPP' : m;
}

/** Hạn mức email còn lại hôm nay (số người nhận). -1 = không đọc được. */
function mailBudget_() {
  try { var n = Number(MailApp.getRemainingDailyQuota()); return isNaN(n) ? -1 : n; } catch (e) { return -1; }
}

function mailBudgetText_(n) { return String(n); }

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
 * Trả tên đường đã dùng ('GMAILAPP' hoặc 'MAILAPP').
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
  return mailDeliverGoogle_(to, subject, body, opts);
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
    mailFallbackNotice_(to, gErr);
    return (LAST_MAIL_TRANSPORT_ = 'MAILAPP');
  }
}

/**
 * Báo admin GmailApp thiếu quyền và thư đã gửi lại bằng MailApp: tối đa 1 lần mỗi giờ (mỗi lượt chạy là một lần chạy mới,
 * cờ trong bộ nhớ không đủ).
 */
function mailFallbackNotice_(to, err) {
  // Đặt dấu TRƯỚC khi báo: notify_ có thể gửi thư, thư đó lại tự gửi lại và gọi hàm này; dấu đã có nên dừng.
  try { var c = CacheService.getScriptCache(); if (c.get('mail_fb_notice')) return; c.put('mail_fb_notice', '1', 3600); }
  catch (x) { if (MAIL_FALLBACK_NOTIFIED_) return; MAIL_FALLBACK_NOTIFIED_ = true; }
  try { logActivity_('SYSTEM', 'MAIL_FALLBACK', 'MAIL', '', { to: to, from: 'GMAILAPP', used: 'MAILAPP', error: String(err).substring(0, 300) }); } catch (x) { }
  try {
    // Không báo qua email (đường gửi đang hỏng): chỉ ghi NOTIFICATIONS, như sendMail_.
    var r = notifyRule_('MAIL_FAILED'); if (r.channel === NOTIFY_CHANNEL.EMAIL) return;
    notify_('MAIL_FAILED', {
      message: 'GmailApp thiếu quyền, thư vừa gửi lại bằng MailApp (dễ bị trả về). Mở appsscript.json, kiểm dòng gmail.send, chạy menu Email → Kiểm tra gửi email để cấp quyền lại. Lỗi: ' + err,
      message_en: 'GmailApp doesn\'t have permission, so we sent the email with MailApp (it may bounce). Check the gmail.send line in appsscript.json, then run the mail test menu to authorize it again. Error: ' + err
    });
  } catch (x) { }
}

// ── Thư báo lỗi (8.2.6, BL51): chỉ đọc tiêu đề, cần dịch vụ nâng cao Gmail v1 và quyền gmail.readonly. Lỗi thì ném cho nơi gọi xử lý. ──
var BOUNCE_QUERY_ = 'from:(mailer-daemon OR postmaster) newer_than:3d';
function mailReader_() {
  if (typeof Gmail === 'undefined') throw new Error('chưa bật dịch vụ Gmail trong appsscript.json');
  return Gmail.Users.Messages;
}
/** Mã các thư báo lỗi mới nhất trong hộp thư (tối đa max, đọc từng trang). Trả { ids, older: còn thư cũ hơn chưa liệt kê }. */
function mailBounceIds_(max) {
  var ids = [], token = '';
  do {
    var opt = { q: BOUNCE_QUERY_, maxResults: Math.min(100, max - ids.length) };
    if (token) opt.pageToken = token;
    var out = mailReader_().list('me', opt);
    ((out && out.messages) || []).forEach(function (m) { ids.push(m.id); });
    token = (out && out.nextPageToken) || '';
  } while (token && ids.length < max);
  return { ids: ids, older: !!token };
}
/** { failed: tiêu đề X-Failed-Recipients, subject }. format metadata: Gmail không trả nội dung thư. */
function mailBounceHeaders_(id) {
  var m = mailReader_().get('me', id, { format: 'metadata', metadataHeaders: ['X-Failed-Recipients', 'Subject', 'Date'] }), h = {};
  ((m.payload && m.payload.headers) || []).forEach(function (x) { h[String(x.name).toLowerCase()] = String(x.value); });
  return { failed: h['x-failed-recipients'] || '', subject: h.subject || '' };
}
