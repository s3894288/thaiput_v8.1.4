/**
 * Bounce.gs · Tự phát hiện thư bị trả về (8.2.6, BL51)
 *
 * dailyJob gọi bounceCheck_ (ngoài khoá, vì hỏi Gmail chậm): tìm thư báo lỗi 3 ngày gần nhất trong hộp thư chạy hệ thống, chỉ đọc
 * tiêu đề (MailTransport.gs), khớp địa chỉ bị trả về với MAIL_LOG 7 ngày, ghi thông báo MAIL_BOUNCED (danh sách dài thì chia nhiều thông báo). Nội dung thư
 * không được đọc, lưu hay ghi log. Mỗi thư báo lỗi chỉ xét một lần (BOUNCE_SEEN). Tắt bằng CONFIG BOUNCE_CHECK = FALSE.
 * Thiếu quyền gmail.readonly, thiếu dịch vụ Gmail hay lỗi bất kỳ: chỉ ghi log, không ném, job vẫn xong.
 */
var BOUNCE_SEEN_KEY_ = 'BOUNCE_SEEN';   // { id thư báo lỗi: lúc xét (ms) }
var BOUNCE_SEEN_DAYS_ = 7;              // thư tìm trong 3 ngày nên nhớ 7 ngày là đủ
var BOUNCE_SEEN_MAX_ = 200;             // số thư xét tối đa mỗi lượt và số mục sổ: một giá trị Script Property tối đa 9 KB
var BOUNCE_LOG_DAYS_ = 7;

/** Hàm thuần: địa chỉ trong tiêu đề X-Failed-Recipients (chữ thường, cách nhau bằng dấu phẩy). */
function bounceAddresses_(header) {
  return String(header || '').split(/[,;\s<>]+/).map(function (x) { return x.toLowerCase(); }).filter(function (x) { return /^[^@]+@[^@]+$/.test(x); });
}
/**
 * Hàm thuần: địa chỉ bị trả về nào là địa chỉ hệ thống đã gửi trong BOUNCE_LOG_DAYS_ ngày. failed: mảng địa chỉ; logRows: dòng MAIL_LOG.
 * Trả [{ to, subject }], mỗi địa chỉ một lần, subject là tiêu đề thư MỚI NHẤT đã gửi tới địa chỉ đó.
 */
function bounceMatches_(failed, logRows, nowMs) {
  var since = nowMs - BOUNCE_LOG_DAYS_ * 86400000, latest = Object.create(null);
  logRows.forEach(function (r) {
    var at = new Date(r.time).getTime();
    if (!(at >= since)) return;
    bounceAddresses_(r.to).forEach(function (a) { if (!latest[a] || at >= latest[a].at) latest[a] = { at: at, subject: String(r.subject || '') }; });
  });
  return failed.filter(function (a, i) { return latest[a] && failed.indexOf(a) === i; }).map(function (a) { return { to: a, subject: latest[a].subject }; });
}
/**
 * Hàm thuần: câu thông báo cho các địa chỉ bị trả về, mỗi câu không quá NOTICE_TEXT_MAX_ ở CẢ hai thứ tiếng để không địa chỉ nào bị cắt.
 * hits: [{ to, subject }]; older: còn thư báo lỗi cũ hơn không xét tới. Vừa một thông báo thì kèm tiêu đề thư, không thì bỏ tiêu đề
 * và chia nhiều thông báo, mỗi thông báo đều có tổng số và lời dặn. Trả [{ message, message_en }].
 */
function bounceTexts_(hits, older) {
  var head = hits.length + ' địa chỉ bị trả thư, người nhận không nhận được';
  var headEn = hits.length + (hits.length === 1 ? ' address bounced' : ' addresses bounced') + ', so the email did not arrive';
  var tail = '. Kiểm lại email ở tab USERS hoặc REGISTRATIONS.' + (older ? ' Còn thư báo lỗi cũ hơn chưa xét: tìm mailer-daemon trong Gmail.' : '');
  var tailEn = '. Check the address in USERS or REGISTRATIONS.' + (older ? ' Older bounce mails were not checked: search Gmail for mailer-daemon.' : '');
  var text = function (list, part, partEn) { return { message: head + part + ': ' + list + tail, message_en: headEn + partEn + ': ' + list + tailEn }; };
  var fits = function (x) { return x.message.length <= NOTICE_TEXT_MAX_ && x.message_en.length <= NOTICE_TEXT_MAX_; };
  var whole = text(hits.map(function (x) { return x.to + ' ("' + x.subject + '")'; }).join(', '), '', '');
  if (fits(whole)) return [whole];
  var groups = [[]];
  hits.forEach(function (x) {
    var g = groups[groups.length - 1];
    if (g.length && !fits(text(g.concat(x.to).join(', '), ' (phần 999/999)', ' (part 999/999)'))) groups.push(g = []);
    g.push(x.to);
  });
  var n = groups.length;
  return groups.map(function (g, i) {
    return text(g.join(', '), n > 1 ? ' (phần ' + (i + 1) + '/' + n + ')' : '', n > 1 ? ' (part ' + (i + 1) + '/' + n + ')' : '');
  });
}
/** Hàm thuần: sổ thư đã xét, bỏ mục quá hạn và chỉ giữ tối đa BOUNCE_SEEN_MAX_ mục mới nhất. */
function bounceSeenKeep_(seen, nowMs) {
  var out = {};
  Object.keys(seen).filter(function (id) { return nowMs - seen[id] < BOUNCE_SEEN_DAYS_ * 86400000; })
    .sort(function (a, b) { return seen[b] - seen[a]; }).slice(0, BOUNCE_SEEN_MAX_).forEach(function (id) { out[id] = seen[id]; });
  return out;
}
function bounceSeen_() { try { return JSON.parse(props_().getProperty(BOUNCE_SEEN_KEY_) || '{}') || {}; } catch (e) { return {}; } }

/** Kiểm thư bị trả về; trả số địa chỉ đã báo. Không bao giờ ném lỗi. */
function bounceCheck_() {
  try {
    if (!cfg_('BOUNCE_CHECK')) return 0;
    var seen = bounceSeen_(), failed = [], done = [], found = mailBounceIds_(BOUNCE_SEEN_MAX_);
    found.ids.forEach(function (id) {
      if (seen[id]) return;
      try {
        var h = mailBounceHeaders_(id);
        done.push(id);
        // Thư báo "chậm giao" (Delay) chưa phải trả về: Gmail còn thử lại và sẽ gửi thư báo lỗi riêng nếu hỏng hẳn.
        if (!/delay/i.test(h.subject)) failed = failed.concat(bounceAddresses_(h.failed));
      } catch (e) { Logger.log('Không đọc được tiêu đề thư báo lỗi: ' + e.message); }
    });
    if (!done.length) return 0;
    return withLock_(function () {
      var now = getNow_().getTime(), book = bounceSeen_(), hits = failed.length ? bounceMatches_(failed, table_('MAIL_LOG').all(), now) : [];
      // Thông báo nào không ghi được thì không đánh dấu thư nào đã xét: lượt sau báo lại.
      var written = !hits.length || bounceTexts_(hits, found.older).every(function (x) {
        return !!notify_('MAIL_BOUNCED', { actor: 'SYSTEM', entity: 'MAIL_LOG', link: rowLink_('MAIL_LOG'), message: x.message, message_en: x.message_en });
      });
      if (!written) return 0;
      flushDb_(); SpreadsheetApp.flush();   // thông báo tới Sheets rồi mới ghi sổ: lỗi giữa chừng thì lượt sau báo lại
      done.forEach(function (id) { book[id] = now; });
      props_().setProperty(BOUNCE_SEEN_KEY_, JSON.stringify(bounceSeenKeep_(book, now)));
      return hits.length;
    });
  } catch (e) {
    Logger.log('Không kiểm được thư bị trả về: ' + e.message);
    return 0;
  }
}
