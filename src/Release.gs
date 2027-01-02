/**
 * Release.gs · Phát hành và quay lui khi đang chạy thật (chunk 5G)
 *
 * Cập nhật code khi đang chạy thật không làm mất dữ liệu nếu đi đúng thứ tự (CHUNK5G_GIAI_THICH.md mục Phát hành):
 *   1. Sửa và thử trên STAGING trước. 2. Trên PRODUCTION: dán code, lưu, chạy menu 1 (tự sao lưu DB trước khi đổi cấu trúc,
 *   bản sao nằm ở thư mục Releases, KHÔNG BAO GIỜ tự xoá). 3. Triển khai > Quản lý > Phiên bản mới (mô tả ghi số phiên bản).
 *   Quay lui code: Triển khai > Quản lý > chọn lại phiên bản cũ (dữ liệu giữ nguyên; trigger chạy code đã lưu nên dán lại
 *   code cũ rồi lưu). Quay lui dữ liệu: mở bản sao trong Releases (hoặc Lịch sử phiên bản của Sheets).
 * Mỗi lần phiên bản đổi, menu 1 ghi RELEASE vào ACTIVITY_LOG (từ, đến, người chạy).
 *
 * Chunk 5R (bản 8.1.9): tóm tắt cập nhật cho admin. Khi phiên bản đổi trên file đã có dữ liệu, menu 1 lập MỘT bản tóm tắt gồm
 * (1) ghi chú phát hành do code giữ (RELEASE_NOTES_: mỗi bản sau 8.1.4, nhóm theo loại) và (2) những gì lượt chạy này THỰC SỰ làm
 * (đo ngay trong setupCore_: khoá CONFIG thêm, cột, tab, dòng chữ, mẫu email, key trùng gộp, ô chữ admin sửa được giữ...).
 * Giao năm đường: dòng RELEASE trong ACTIVITY_LOG, tab RELEASE_LOG (chỉ ghi thêm), một thông báo RELEASE_NOTES, một email tới ADMIN_EMAIL và dòng MAIL_LOG của email; chữ tóm tắt cũng hiện trong kết quả menu 1.
 * Chỉ MỘT lần mỗi lần đổi phiên bản (cùng lúc ghi APP_VERSION_LAST): chạy lại menu 1 cùng phiên bản làm nốt đường còn thiếu (nếu có), còn không thì im lặng (chỉ thêm dòng SETUP_RUN) và không gửi thư.
 * Soát X2: bản tóm tắt ghi bền (RELEASE_PENDING) cùng lệnh với APP_VERSION_LAST; mỗi đường giao có trạng thái riêng và được làm nốt (menu 1 lần sau, job mỗi giờ) nếu dở;
 * số đo được ghi bền từng bước của setupCore_ nên menu 1 bị cắt giữa chừng không làm mất việc đã đo.
 * File mới tinh (chưa có tab CONFIG) không có tóm tắt. Thêm bản mới: thêm một phần tử vào CUỐI RELEASE_NOTES_, đổi APP.VERSION,
 * rồi chạy `node test/tools/release_baseline.js --write` (test I148 buộc: mặc định CONFIG, chữ web, mẫu email, luật thông báo,
 * cột tab mà đổi thì phải có ghi chú khớp).
 */

/** Thư mục Releases (Script Property RELEASES_FOLDER_ID, tự tạo). Bản sao trong đây không bị pruneFolder_ dọn. */
function releasesFolder_() {
  var props = props_(), id = props.getProperty('RELEASES_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var f = DriveApp.createFolder('THAIPUT_V8_' + getEnv_() + '_Releases');
  props.setProperty('RELEASES_FOLDER_ID', f.getId());
  return f;
}

/** Sao một bản DB vào Releases. Trả tên file. */
function releaseCopy_(ss, label) {
  var name = 'THAIPUT_DB_' + getEnv_() + '_' + label + '_' + Utilities.formatDate(getNow_(), APP.TIMEZONE, 'yyyyMMdd_HHmm');
  DriveApp.getFileById(ss.getId()).makeCopy(name, releasesFolder_());
  return name;
}

/**
 * Đầu menu 1: phiên bản code khác lần chạy trước (hoặc lần đầu có tính năng này trên file đã có dữ liệu) thì sao lưu DB
 * trước khi đổi cấu trúc. Lỗi sao lưu không chặn cài đặt nhưng hiện cảnh báo to. Trả dòng báo, hoặc null.
 */
function releaseSnapshot_(ss) {
  var last = props_().getProperty('APP_VERSION_LAST');
  if (last === APP.VERSION || !ss.getSheetByName('CONFIG')) return null;
  try { var line = 'Sao lưu trước cập nhật (' + (last || 'bản cũ') + ' sang ' + APP.VERSION + '): ' + releaseCopy_(ss, 'TRUOC_' + APP.VERSION) + ', thư mục Releases (không tự xoá)'; RELEASE_SNAPSHOT_FAILED_ = false; return line; }
  catch (e) { RELEASE_SNAPSHOT_FAILED_ = true; return 'CẢNH BÁO: chưa sao lưu được trước cập nhật (' + e.message + '). Chạy menu "Phát hành: sao lưu ngay" trước khi dùng tiếp; lần chạy menu 1 sau sẽ thử sao lưu lại.'; }
}
var RELEASE_SNAPSHOT_FAILED_ = false;

/**
 * Cuối menu 1: ghi nhận phiên bản, rồi (file đã có dữ liệu) giao tóm tắt cập nhật. Dòng tóm tắt chữ nằm ở RELEASE_SUMMARY_LINES_.
 * Soát X2 (FIX A): bản tóm tắt (số đo, bản trước, bản đích) được GHI BỀN vào Script Properties cùng lúc, trong MỘT lệnh ghi, với dấu ghi nhận phiên bản
 * (APP_VERSION_LAST). Từ đó mỗi đường giao (nhật ký RELEASE, tab RELEASE_LOG, thông báo, email) có trạng thái riêng trong bản ghi; bản ghi chỉ bị xoá khi cả
 * bốn đường đã xong (hoặc bỏ cuộc sau số lần thử tối đa). Khoá bận hay bị cắt giữa chừng thì menu 1 lần sau (cùng phiên bản) và job mỗi giờ làm nốt đúng
 * phần còn thiếu, không làm lại phần đã xong. Lỗi giao không bao giờ làm hỏng menu 1 (luật 27, 39).
 */
function releaseRecord_() {
  var props = props_(), last = props.getProperty('APP_VERSION_LAST');
  if (last === APP.VERSION) return releaseResumeFromMenu_();   // phiên bản đã ghi nhận ở lượt trước: chỉ làm nốt phần giao còn dở (nếu có)
  // Sao lưu trước cập nhật hỏng: chưa ghi nhận phiên bản, để lần chạy menu 1 sau thử sao lưu lại (soát R1 L6).
  // Số đo của lượt này giữ lại (RELEASE_PENDING) vì lượt sau sẽ không còn gì để đo.
  if (RELEASE_SNAPSHOT_FAILED_) { releasePersist_(true); return null; }
  var who = ''; try { who = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail(); } catch (e) { }
  var msg = 'Ghi nhận phiên bản ' + APP.VERSION + (last ? ' (trước đó ' + last + ')' : '');
  if (!UPGRADE_RUN_ || UPGRADE_RUN_.fresh) {   // file mới tinh: không có tóm tắt
    props.setProperty('APP_VERSION_LAST', APP.VERSION);
    try { withLock_(function () { logActivity_(who || 'SYSTEM', 'RELEASE', 'SYSTEM', APP.VERSION, JSON.stringify({ from: last || '' })); }); } catch (e) { }
    return msg;
  }
  // Bước chuyển dữ liệu chạy lần đầu ở cả lần nâng cấp này (đo bằng Script Properties MIG_*, so với danh sách lúc BẮT ĐẦU lần nâng cấp).
  releaseMigMeasure_();
  var rec = releaseSealRecord_(last || '', who);
  var saved = false;
  try { releasePendingWrite_(rec, { APP_VERSION_LAST: APP.VERSION }); saved = true; }
  catch (e) {
    // Không lưu bền được (hạn mức Script Properties): vẫn ghi nhận phiên bản, giao một lần theo kiểu cũ; không có bản ghi để thử lại.
    try { props.setProperty('APP_VERSION_LAST', APP.VERSION); releasePendingClear_(true); } catch (e2) { }   // bản ghi chưa niêm phong không còn ý nghĩa (soát X2 L4)
    RELEASE_SUMMARY_LINES_ = ['LƯU Ý: không lưu bền được bản ghi giao tóm tắt (' + e.message + '); giao một lần ngay bây giờ, nếu đường nào lỗi sẽ KHÔNG tự thử lại.'];
  }
  try { RELEASE_SUMMARY_LINES_ = RELEASE_SUMMARY_LINES_.concat(releaseLegs_(rec, false, saved).lines); }
  catch (e) { RELEASE_SUMMARY_LINES_.push('LƯU Ý: chưa lập được tóm tắt cập nhật (' + e.message + ').'); }
  return msg;
}

function menuReleaseBackup(e) { requireOperator_(e);
  var name = releaseCopy_(dbSpreadsheet_(), 'THU_CONG');
  withLock_(function () { logActivity_(adminActor_(), 'RELEASE_BACKUP', 'SYSTEM', APP.VERSION, name); });
  alert_('Đã sao lưu: ' + name + '\nThư mục: THAIPUT_V8_' + getEnv_() + '_Releases (không tự xoá).');
  return name;
}

/**
 * Chữ mới của trang quản trị 8.1.11: một mục ghi chú và một dòng số đo cho cả nhóm (148 dòng giống nhau làm bản tóm tắt vượt
 * RELEASE_LOG_MAX_ROWS_ và đẩy bớt việc menu 1 đã làm ra khỏi RELEASE_LOG). Test I148, I149 kiểm từng khoá.
 */
/** Chữ web mới của 8.1.12, ghi chú gộp một mục. */
var NOTICE_KEYS_8112_ = ['r.PACKAGE_PRICE_BAD', 's.notice_btn', 's.notice_expiry', 's.notice_left', 's.notice_title', 's.notice_today', 's.notice_used', 't.not_done_note', 't.not_done_title', 't.pending_cancel_note', 't.todo_top'];
/** Chữ mới của 8.1.14: hộp đổi kết quả buổi. */
var CHANGE_KEYS_8114_ = ['ad.confirm_change_yes', 'ad.cq.comp_kept', 'ad.cq.comp_none', 'ad.cq.deduct_back', 'ad.cq.end', 'ad.cq.mail.comp_back', 'ad.cq.over', 'ad.cq.pay_gain', 'ad.cq.start_cleared', 'ad.cq.start_kept', 'ad.cq.start_moved', 'ad.r.CHANGE_CONFIRM'];
/** Chữ mới bản 8.2.2 ghi một mục (RELEASE_LOG có trần số dòng). */
var NEW_KEYS_825_ = ['a.phone_code', 'a.phone_other', 'a.phone_other_ph', 'ad.cancel_now', 'ad.cancel_late', 'ad.cancel_stuck', 'ad.cancel_changed', 'ad.rp_none', 'ad.rp_by_none', 'ad.rp_by_lost',
  'ad.ev.BOOKING_SHEET_EDIT'];
var NEW_KEYS_824_ = ['s.slot_free', 's.free_key', 's.free_last', 'ad.said.APPEAL_DONE', 'ad.job.low', 'ad.job.idle', 'ad.job.new', 'ad.job.ok', 'ad.job.end', 'ad.job.noslot', 'ad.row_open', 'ad.view.list', 'ad.view.tiles', 'ad.aria_view', 'ad.aria_jobs', 'ad.wk_prev', 'ad.wk_this', 'ad.wk_next', 'ad.wk_next2'];
var NEW_KEYS_822_ = ['ad.cq.auto_keep', 'r.STALE_PAGE', 'r.DUPLICATE_ACCOUNT', 'r.DUPLICATE_ID', 'ad.ev.ID_DUPLICATE', 'ad.act.ID_EDIT_REVERTED', 'ad.act.ID_REPAIRED', 'ad.act.ID_RESTORED', 'ad.act.ID_COPY_REVIVED', 'ad.act.TECH_EXPIRED', 'ad.act.OLD_NOT_COMPLETED', 't.slot_hint', 't.slot_unsaved'];

var ADMIN_PAGE_KEYS_8111_ = [
  'ad.tab_overview', 'ad.tab_report', 'ad.overview_title', 'ad.updated_at', 'ad.todo_title', 'ad.todo_none', 'ad.todo_more', 'ad.unread_other', 'ad.act_note', 'ad.act_cancelled',
  'ad.task.REGISTRATION', 'ad.task.TUTOR_CANCEL', 'ad.task.STUCK', 'ad.task.TECH', 'ad.task.WAITING', 'ad.task.NOT_COMPLETED', 'ad.do.REGISTRATION', 'ad.do.TUTOR_CANCEL',
  'ad.do.STUCK', 'ad.do.TECH', 'ad.do.WAITING', 'ad.do.NOT_COMPLETED', 'ad.urg.overdue', 'ad.urg.today', 'ad.due.auto_reject', 'ad.due.lesson',
  'ad.due.result', 'ad.due.tech', 'ad.since', 'ad.details_short', 'ad.sheet_short', 'ad.today_none', 'ad.phase.upcoming', 'ad.phase.live',
  'ad.phase.waiting', 'ad.chart_title', 'ad.chart_range', 'ad.days_n', 'ad.chart_open', 'ad.chart_table', 'ad.k_date', 'ad.grp.done',
  'ad.grp.booked', 'ad.grp.waiting', 'ad.grp.issue', 'ad.grp.cancelled', 'ad.lessons_day', 'ad.month_title', 'ad.open_report', 'ad.m_total',
  'ad.m_done', 'ad.m_upcoming', 'ad.m_payable', 'ad.m_unusual', 'ad.m_waiting', 'ad.act_btn', 'ad.act_this', 'ad.act_title',
  'ad.act_cancel_title', 'ad.act_tutor', 'ad.auto_any', 'ad.act_busy', 'ad.act_done', 'ad.act_resulted', 'ad.no_student', 'ad.confirm_q',
  'ad.confirm_yes', 'ad.confirm_again', 'ad.confirm_again_yes', 'ad.ch.COMPLETE', 'ad.ch.ABSENT_STUDENT', 'ad.ch.ABSENT_TUTOR', 'ad.ch.REASSIGN',
  'ad.ch.AUTO', 'ad.ch.ASSIGN', 'ad.ch.CANCEL', 'ad.ch.REJECT',
  'ad.ch.SLOT', 'ad.ch_current', 'ad.cq.title', 'ad.cq.pay_yes', 'ad.cq.pay_no', 'ad.cq.pay_lost', 'ad.cq.deduct_yes', 'ad.cq.deduct_no',
  'ad.cq.comp_yes', 'ad.cq.comp_no', 'ad.cq.comp_back', 'ad.cq.reassign_pay', 'ad.cq.lesson_cancelled', 'ad.cq.slot_blocked', 'ad.cq.slot_only', 'ad.cq.reject',
  'ad.cq.mark_done', 'ad.cq.mail.none', 'ad.cq.mail.comp', 'ad.cq.mail.reassign', 'ad.cq.mail.cancel_lesson', 'ad.cq.mail.tutor', 'ad.r.STALE',
  'ad.r.NEED_CONFIRM', 'ad.r.NOT_FOUND', 'ad.r.INVALID_INPUT', 'ad.mark_one', 'ad.read_day', 'ad.read_day_q', 'ad.notif_search', 'ad.more_filters',
  'ad.f_type', 'ad.f_person', 'ad.f_from', 'ad.f_to', 'ad.f_level', 'ad.f_search', 'ad.f_any', 'ad.f_clear',
  'ad.no_match', 'ad.feed_count', 'ad.all_notifs', 'ad.report_title', 'ad.rp_month', 'ad.rp_open_month', 'ad.rp_no_sheet',
  'ad.rp_sheet_note', 'ad.rp_archived', 'ad.rp_warn', 'ad.rp_total_lessons', 'ad.rp_total_amount', 'ad.rp_total_special', 'ad.rp_chart', 'ad.rp_rate',
  'ad.rp_lessons', 'ad.rp_special_n', 'ad.rp_counts', 'ad.rp_no_special', 'ad.rp_paid', 'ad.rp_unpaid', 'ad.rp_former', 'ad.rp_by',
  'ad.rp_note', 'ad.rp_prior', 'ad.rp_prior_note', 'ad.rp_log_from',
];
/**
 * Ghi chú phát hành do code giữ (chunk 5R). Mỗi phần tử một bản, thứ tự tăng dần. Nhóm:
 *   users      thay đổi người dùng thấy (học viên, tutor, admin)
 *   config     khoá CONFIG: { key, kind: 'ADDED' | 'CHANGED' | 'REMOVED' | 'RENAMED', value (mặc định), vi, en }
 *   content    chữ web (tab CONTENT): { key, kind: 'ADDED' | 'CHANGED' | 'REMOVED', vi, en }; CHANGED = chữ gốc đổi (ô admin đã sửa được giữ)
 *   templates  mẫu email (tab EMAIL_TEMPLATES): { key, kind, vi, en }; phần tử không có key là ghi chú chung (ví dụ khung email)
 *   notify     luật thông báo (tab NOTIFY_RULES): { key, kind, vi, en }
 *   data       dữ liệu và cấu trúc: { key (TAB hoặc TAB.cột), kind, vi, en } hoặc ghi chú chung
 *   admin      việc admin cần làm hoặc cần biết
 * Mỗi phần tử có { vi, en } (thêm key, kind khi gắn với một khoá). CONFIG kind ADDED còn là nguồn ghi chú cho cột note của CONFIG
 * khi menu 1 thêm khoá (releaseConfigNote_). Nội dung lấy từ PROGRESS.md và từ so sánh thật mã 8.1.4 với mã hiện tại;
 * test I149 đối chiếu tự động, không ghi điều không có.
 */
var RELEASE_NOTES_ = [
  { version: '8.1.5', date: '05/11/2026',
    users: [
      { vi: 'Giao diện web đổi theo ảnh thương hiệu: nền trắng, nút chính đen, vàng thương hiệu chỉ cho dấu nhận diện, khối bo góc, đổ bóng thay viền.', en: 'New web look from the brand image: white background, black primary buttons, brand yellow only for identity marks, rounded blocks, shadows instead of borders.' },
      { vi: 'Sửa tương phản nút bị khoá, vạch chân thanh đầu trang, bóng ô số liệu trên điện thoại.', en: 'Fixed disabled button contrast, the header bottom line and the stat tile shadows on phones.' }
    ],
    data: [{ vi: 'Không đổi cấu trúc dữ liệu, không thêm khoá CONFIG, chữ web hay mẫu email.', en: 'No data structure change, no new CONFIG key, web text or email template.' }],
    admin: [{ vi: 'Mở web trên điện thoại và máy tính xem giao diện mới (nền trắng, nút đen, logo vàng).', en: 'Open the web app on a phone and a computer to see the new look (white background, black buttons, yellow logo).' }]
  },
  { version: '8.1.6', date: '05/11/2026',
    users: [
      { vi: 'Trang chủ có ảnh banner thương hiệu; viên chữ Thái đổi nền trắng, chữ đen, viền vàng.', en: 'The home page has the brand banner image; the Thai text pill is now white with black text and a yellow border.' }
    ],
    templates: [
      { vi: 'Khung mọi email đổi sang đen trắng, gạch vàng dưới đầu trang, nút hình viên thuốc đen. CHỮ của mẫu email không đổi: mẫu admin đã sửa vẫn có hiệu lực y nguyên.', en: 'Every email frame is now black and white with a yellow rule under the header and black pill buttons. Template TEXT is unchanged: templates edited by admin keep working as before.' }
    ],
    data: [{ vi: 'Không đổi cấu trúc dữ liệu, không thêm khoá CONFIG hay chữ web.', en: 'No data structure change, no new CONFIG key or web text.' }],
    admin: [{ vi: 'Gửi thử vài loại email tới Gmail web, Gmail điện thoại và Outlook để xem khung mới (menu Email, gửi thử một mẫu).', en: 'Send a few test emails to Gmail web, Gmail mobile and Outlook to see the new frame (Email menu, send one template).' }]
  },
  { version: '8.1.7', date: '07/11/2026',
    users: [
      { vi: 'Tô màu Sheets mới: BOOKINGS 6 màu, STUDENT_PACKAGES 5 màu; vùng tô phủ tới hết tab, tab tự thêm hàng thì vùng tô nới theo và giữ luật tô màu admin tự thêm.', en: 'New Sheets colouring: 6 colours in BOOKINGS, 5 in STUDENT_PACKAGES; the coloured area covers the whole tab and grows when the tab adds rows, keeping rules admin added.' },
      { vi: 'Lựa chọn mới "Đã xử lý (giữ nguyên)" ở cột admin_action của BOOKINGS: không đổi trạng thái, lương hay gói, chỉ ghi admin_done_at và nhật ký ADMIN_MARK_DONE để hết màu.', en: 'New choice "Đã xử lý (giữ nguyên)" in the BOOKINGS admin_action column: changes no status, pay or package, only writes admin_done_at and the ADMIN_MARK_DONE log so the colour goes away.' },
      { vi: 'Buổi kẹt ở Chờ đổi tutor quá REASSIGN_STUCK_HOURS giờ: job mỗi giờ báo Khẩn một lần (một email gộp nhiều buổi). "Đổi tutor" nhận được buổi kẹt; "Huỷ bởi admin" buổi kẹt luôn là Huỷ bởi admin (học viên được bù), không thành Huỷ muộn; chỉ định tutor bận thì buổi vẫn kẹt.', en: 'Lessons stuck in Pending reassignment for over REASSIGN_STUCK_HOURS hours: the hourly job raises one urgent alert (one email for many lessons). "Đổi tutor" now accepts a stuck lesson; "Huỷ bởi admin" on a stuck lesson is always Cancelled by admin (student compensated), never Late cancel; assigning a busy tutor leaves the lesson stuck.' },
      { vi: 'Trang quản trị bỏ buổi Không hoàn thành đã được chọn "Đã xử lý" khỏi danh sách chờ kết quả (cùng nghĩa với màu Sheets).', en: 'The admin page drops Not completed lessons already marked handled from the waiting list (same meaning as the Sheets colour).' }
    ],
    config: [
      { key: 'REASSIGN_STUCK_HOURS', kind: 'ADDED', value: '1', vi: 'Buổi kẹt ở trạng thái Chờ đổi tutor quá số giờ này thì job mỗi giờ báo Khẩn (REASSIGN_STUCK). -1 = tắt.', en: 'Lessons stuck in Pending reassignment longer than this many hours trigger an urgent alert (REASSIGN_STUCK). -1 = off.' }
    ],
    content: [
      { key: 'ad.ev.REASSIGN_STUCK', kind: 'ADDED', vi: 'Tên sự kiện "Buổi kẹt chờ đổi tutor" trên trang quản trị.', en: 'Event name "Lesson stuck waiting for a tutor" on the admin page.' },
      { key: 'ad.act.REASSIGN_STUCK', kind: 'ADDED', vi: 'Tên hành động nhật ký "Báo buổi kẹt chờ đổi tutor".', en: 'Log action name "Stuck reassignment alert".' },
      { key: 'ad.act.ADMIN_MARK_DONE', kind: 'ADDED', vi: 'Tên hành động nhật ký "Admin đánh dấu đã xử lý".', en: 'Log action name "Admin marked as handled".' }
    ],
    notify: [
      { key: 'REASSIGN_STUCK', kind: 'ADDED', vi: 'Luật thông báo mới: Khẩn, gửi email ngay khi có buổi kẹt Chờ đổi tutor.', en: 'New notification rule: urgent, emailed immediately when a lesson is stuck in Pending reassignment.' }
    ],
    data: [
      { key: 'BOOKINGS.admin_done_at', kind: 'ADDED', vi: 'Cột mới BOOKINGS.admin_done_at (lúc một lựa chọn admin_action chạy thành công). Menu 1 thêm cột ở bên phải, dòng cũ để trống.', en: 'New column BOOKINGS.admin_done_at (when an admin_action choice succeeded). Menu 1 adds it on the right; old rows stay empty.' },
      { vi: 'Menu 1 đặt lại dropdown admin_action (thêm lựa chọn mới) và luật tô màu của 5 tab NOTIFICATIONS, REGISTRATIONS, AVAILABILITY, BOOKINGS, STUDENT_PACKAGES (luật tô màu admin tự thêm riêng ở 5 tab này bị thay bằng luật hệ thống). Dữ liệu ô không đổi.', en: 'Menu 1 resets the admin_action dropdown (new choice) and the colour rules of the 5 tabs NOTIFICATIONS, REGISTRATIONS, AVAILABILITY, BOOKINGS, STUDENT_PACKAGES (colour rules admin added by hand on these 5 tabs are replaced by the system rules). Cell data is unchanged.' }
    ],
    admin: [
      { vi: 'Sau menu 1, mở BOOKINGS và STUDENT_PACKAGES kiểm màu theo bảng trong PROGRESS.md mục 5N.', en: 'After menu 1, open BOOKINGS and STUDENT_PACKAGES and check the colours against the table in PROGRESS.md section 5N.' },
      { vi: 'Buổi Vắng học viên hoặc Không hoàn thành có từ trước vẫn tô màu tới khi chọn "Đã xử lý (giữ nguyên)" từng dòng (BL152).', en: 'Student absent or Not completed lessons from before stay coloured until you choose "Đã xử lý (giữ nguyên)" on each row (BL152).' },
      { vi: 'Đổi EXPIRY_NOTICE_DAYS thì chạy lại menu 1 để màu vàng của STUDENT_PACKAGES đổi theo.', en: 'After changing EXPIRY_NOTICE_DAYS, run menu 1 again so the yellow colour in STUDENT_PACKAGES follows.' }
    ]
  },
  { version: '8.1.8', date: '12/11/2026',
    users: [
      { vi: 'Form đăng ký: gửi thiếu thì viền đỏ đúng ô sai (tên, email, số điện thoại, ảnh chuyển khoản, ô đồng ý, nhóm gói), con trỏ nhảy về ô sai đầu tiên, sửa ô nào thì ô đó hết đỏ ngay.', en: 'Registration form: when something is missing, the red border marks exactly the wrong field (name, email, phone, payment image, consent box, package group), focus jumps to the first wrong field, and a field clears as soon as it is fixed.' }
    ],
    data: [{ vi: 'Không đổi cấu trúc dữ liệu, không thêm khoá CONFIG, chữ web hay mẫu email.', en: 'No data structure change, no new CONFIG key, web text or email template.' }]
  },
  { version: '8.1.9', date: '14/11/2026',
    users: [
      { vi: 'Khung chuyển khoản có ô mã QR vuông (200 px trên điện thoại, 184 px trên máy tính) ở trang đăng ký và trang gia hạn của học viên; ảnh tải sau khi khung hiện nên trang không chậm đi. Nếu lần tải ảnh hỏng vì mạng, trang hỏi lại ở lần vẽ sau (ví dụ khi đổi ngôn ngữ) thay vì ẩn ô QR tới khi tải lại trang.', en: 'The bank transfer panel has a square QR code (200 px on phones, 184 px on desktop) on the registration page and the student renewal page; the image loads after the panel appears so the page is not slower. If one image load fails because of the network, the page asks again on the next draw (for example when switching language) instead of hiding the QR box until the page is reloaded.' },
      { vi: 'Dòng lưu ý chuyển khoản đậm và nổi hơn, ở cả hai ngôn ngữ.', en: 'The transfer note line is bolder and more prominent in both languages.' },
      { vi: 'Tăng tốc tải trang: font không chặn hiển thị, khung chờ tĩnh hiện ngay, ảnh bìa có kích thước sẵn, tutor tải trước giờ rảnh ở nền (bản tải trước gắn với phiên của đúng tutor đó), đọc tab nhanh hơn nhờ chọn sẵn bộ chuẩn hoá cột. Kèm sửa một lỗi có từ bản 8.1.4 ở trang tutor: phản hồi tải giờ rảnh tới muộn có thể xoá giờ vừa chọn mà chưa lưu, rồi nút Lưu không gửi gì.', en: 'Faster page loads: non-blocking fonts, a static placeholder shown at once, cover image with fixed size, tutors preload their availability in the background (the preloaded copy is bound to that tutor session), faster tab reads with column normalisers chosen once. Also fixes a bug present since 8.1.4 on the tutor page: a late availability response could wipe hours you had just picked but not saved, and Save then sent nothing.' }
    ],
    config: [
      { key: 'BANK_QR_IMAGE', kind: 'ADDED', value: '', vi: 'Ảnh mã QR chuyển khoản: link chia sẻ Google Drive hoặc mã file của ảnh VUÔNG 600 x 600 px, PNG, dưới 300 KB (JPG, WEBP, GIF cũng nhận). Trống = trang không hiện ô QR. Menu 2 kiểm ảnh.', en: 'Bank transfer QR image: a Google Drive share link or file ID of a SQUARE 600 x 600 px PNG under 300 KB (JPG, WEBP, GIF also accepted). Empty = the page shows no QR. Menu 2 checks the image.' }
    ],
    content: [
      { key: 'h.bank_note', kind: 'CHANGED', vi: 'Chữ gốc mới: "Nội dung chuyển khoản: vui lòng chỉ ghi số điện thoại của bạn." (en: "Transfer reference: Please enter only your phone number."). Ô admin đã sửa được giữ nguyên; chữ gốc mới nằm ở cột default_vi, default_en.', en: 'New default text: "Nội dung chuyển khoản: vui lòng chỉ ghi số điện thoại của bạn." (en: "Transfer reference: Please enter only your phone number."). Cells admin edited are kept; the new default is in default_vi, default_en.' },
      { key: 't.stats_note', kind: 'CHANGED', vi: 'Chữ gốc mới của dòng chú thích dưới bảng số của tutor, nói đúng luật thật: buổi chưa chọn kết quả được báo đỏ, quá hạn mà vẫn chưa chọn thì thành Không hoàn thành và không tính lương (chữ cũ nói sai là tự tính Hoàn thành sau 24 giờ). Ô admin đã sửa được giữ nguyên; chữ gốc mới nằm ở cột default_vi, default_en.', en: 'New default text of the footnote under the tutor stats, stating the real rule: lessons without a result are flagged red, and if still unconfirmed after the deadline they become Not completed and are not paid (the old text wrongly said they count as Completed after 24 hours). Cells admin edited are kept; the new default is in default_vi, default_en.' },
      { key: 'h.bank_qr_alt', kind: 'ADDED', vi: 'Chữ thay thế (alt) của ảnh mã QR trong khung chuyển khoản.', en: 'Alternative text (alt) of the QR image in the transfer panel.' },
      { key: 'ad.act.TEMPLATE_DEDUPE', kind: 'ADDED', vi: 'Tên hành động nhật ký "Gộp dòng trùng key".', en: 'Log action name "Merged duplicate key rows".' },
      { key: 'ad.act.TEMPLATE_DEDUPE_TEXT', kind: 'ADDED', vi: 'Tên hành động nhật ký "Lưu chữ admin bị bỏ khi gộp dòng trùng key" (chữ đầy đủ, chữ dài chia nhiều dòng).', en: 'Log action name "Saved admin text dropped by a duplicate key merge" (the full text, long text split over several rows).' },
      { key: 'ad.act.BANK_QR_REFRESH', kind: 'ADDED', vi: 'Tên hành động nhật ký "Làm mới ảnh QR chuyển khoản" (menu Email).', en: 'Log action name "Refreshed the bank transfer QR image" (Email menu).' },
      { key: 'ad.ev.RELEASE_NOTES', kind: 'ADDED', vi: 'Tên sự kiện "Tóm tắt cập nhật phiên bản" trên trang quản trị.', en: 'Event name "Update summary" on the admin page.' }
    ],
    templates: [
      { key: 'ADMIN_RELEASE_NOTES', kind: 'ADDED', vi: 'Mẫu email mới gửi ADMIN_EMAIL một lần sau menu 1 khi phiên bản đổi: tổng hợp thay đổi và những gì lượt chạy đã làm.', en: 'New email template sent once to ADMIN_EMAIL after menu 1 when the version changes: a summary of changes and what the run did.' }
    ],
    notify: [
      { key: 'RELEASE_NOTES', kind: 'ADDED', vi: 'Luật thông báo mới: Thông tin, gửi email một lần mỗi lần đổi phiên bản.', en: 'New notification rule: info level, emailed once per version change.' }
    ],
    data: [
      { key: 'RELEASE_LOG', kind: 'ADDED', vi: 'Tab mới RELEASE_LOG (chỉ ghi thêm): mỗi lần đổi phiên bản, menu 1 ghi mỗi mục tóm tắt một dòng (at, from_version, to_version, kind, item, detail). Không lưu trữ, không bị xoá khi xoá dữ liệu test, không chuyển sang hệ thống mới.', en: 'New append-only tab RELEASE_LOG: at each version change menu 1 writes one row per summary item (at, from_version, to_version, kind, item, detail). Not archived, kept by the test data reset, not copied to a new system.' },
      { vi: 'Menu 1 tự gộp dòng trùng key ở EMAIL_TEMPLATES và CONTENT thành một dòng (giữ chữ admin đã sửa, ghi nhật ký TEMPLATE_DEDUPE); menu 2 báo key trùng. Hai bản chữ admin sửa khác nhau: dòng cuối thắng (dòng đang dùng khi gửi), bản bị bỏ được lưu ĐỦ trong ACTIVITY_LOG (hành động TEMPLATE_DEDUPE_TEXT, mỗi lượt gộp có mã run, chữ dài chia nhiều dòng theo part) TRƯỚC khi ghi đè; dòng menu 1 chỉ hiện 300 ký tự đầu và chỉ chỗ lấy chữ đủ. Ô active của mẫu email luôn theo dòng cuối (đúng như 8.1.4 đang gửi), nếu các dòng nói khác nhau thì có dòng "CHÚ Ý QUAN TRỌNG" riêng. Sao lưu trước cập nhật hỏng thì không gộp key nào sẽ bỏ chữ admin (có dòng "CẢNH BÁO"). Lượt gộp bị ngắt giữa chừng thì có dòng "CẢNH BÁO: gộp dở"; chạy lại menu 1 để gộp nốt. Menu 1 ghi chú "Mới ở <bản>:" vào cột note của khoá CONFIG vừa thêm (không ghi đè ghi chú hay giá trị đã có).', en: 'Menu 1 merges duplicate key rows in EMAIL_TEMPLATES and CONTENT into one row (keeping admin edits, logging TEMPLATE_DEDUPE); menu 2 reports duplicate keys. When two rows hold different admin edits the last row wins (the one used when sending) and the discarded text is saved IN FULL in ACTIVITY_LOG (action TEMPLATE_DEDUPE_TEXT, each merge run has a run id, long text split over several rows by part) BEFORE it is overwritten; the menu 1 line shows only the first 300 characters and where to find the full text. The active cell of an email template always follows the last row (exactly what 8.1.4 was sending); if the rows disagree there is a separate "CHÚ Ý QUAN TRỌNG" line. If the pre-upgrade backup failed, no key is merged when that would discard admin text (a "CẢNH BÁO" line says so). A merge cut off half way gives a "CẢNH BÁO: gộp dở" line; run menu 1 again to finish it. Menu 1 writes "Mới ở <version>:" into the note column of a newly added CONFIG key (never overwriting an existing note or value).' },
      { vi: 'Ảnh QR chuyển khoản có số phiên bản (Script Property BANK_QR_REV) nằm trong dấu và khoá bộ nhớ đệm: menu 2, sửa tay CONFIG (BANK_QR_IMAGE, BANK_NAME, BANK_ACCOUNT, BANK_HOLDER) và menu Email "Làm mới ảnh QR chuyển khoản" đều làm khách thấy ảnh mới ngay. Thay file ảnh dưới cùng link mà không làm một trong ba cách này thì khách có thể còn thấy ảnh cũ tới 6 giờ.', en: 'The bank transfer QR image has a revision number (Script Property BANK_QR_REV) inside its marker and cache keys: menu 2, manual edits of CONFIG (BANK_QR_IMAGE, BANK_NAME, BANK_ACCOUNT, BANK_HOLDER) and the Email menu "Làm mới ảnh QR chuyển khoản" all make visitors see the new image at once. If you replace the image file under the same link and do none of these three, visitors may still see the old image for up to 6 hours.' },
      { vi: 'Tóm tắt cập nhật được ghi BỀN (Script Properties RELEASE_PENDING) cùng lúc với dấu phiên bản; năm đường giao (nhật ký RELEASE, tab RELEASE_LOG, thông báo, email, dòng MAIL_LOG của email) có trạng thái riêng. Khoá bận, bị cắt giữa chừng hay email lỗi thì menu 1 lần sau (cùng phiên bản, hộp thoại ghi "TIẾP TỤC giao tóm tắt...") và job mỗi giờ làm nốt đúng phần thiếu, không ghi trùng; hộp thoại ghi "CÒN DỞ" khi còn đường chưa xong. Email được nhận việc gửi trong khoá TRƯỚC khi gửi, nên mỗi bản tóm tắt chỉ gửi email một lần: email gửi lỗi thật thì thử lại tối đa 5 lần rồi báo một thông báo MAIL_FAILED chỉ chỗ đọc tóm tắt (khoá bận không tính là lần lỗi); lượt gửi bị ngắt đúng khoảng hẹp từ lúc nhận việc tới lúc Google nhận thư thì admin có thể KHÔNG nhận email nhưng nhận đúng MỘT thông báo MAIL_FAILED nói thật là email có thể đã hoặc chưa gửi; ngắt ngay sau khi Google nhận thư thì email vẫn tới nhưng vẫn có thông báo đó và dòng MAIL_LOG của email không được ghi. Tóm tắt luôn nằm ở tab RELEASE_LOG. Menu 1 và job mỗi giờ chạy gần nhau không giao tóm tắt hai lần: mỗi đường đọc lại bản ghi trong khoá. Còn một trường hợp hiếm: bấm menu 1 hai lần thật sát nhau, trước khi hộp thoại đầu hiện, thì có thể nhận hai email, hai thông báo và RELEASE_LOG gấp đôi (BL174); dữ liệu không bị ảnh hưởng. Bấm menu 1 một lần rồi chờ hộp thoại. Dòng MAIL_LOG của email đã gửi được ghi nốt ở lượt sau nếu khoá bận (hiếm khi thừa một dòng nếu bị ngắt đúng lúc ghi; dòng này chỉ để đếm hạn mức email). Số đo của menu 1 bị cắt giữa chừng được giữ qua các lượt. Khoá CONFIG có dấu cách thừa ("BANK_NAME ") hoặc ký tự vô hình (U+200B, U+200C, U+200D, U+2060, U+FEFF) được so khớp sau khi chuẩn hoá và ô khoá được cắt gọn (có báo ở menu 1, RELEASE_LOG), nên không còn thêm dòng mặc định trống đè giá trị. Hai dòng chỉ khác nhau ở dấu cách hoặc ký tự vô hình thì giữ cả hai, không xoá, không tự đổi giá trị, báo ở menu 1 và menu 2; hệ thống dùng dòng CUỐI trong các dòng có khoá sạch (dòng chỉ khác ở ký tự vô hình chỉ là dự phòng, nên nếu nằm sau khoá sạch thì dòng khoá sạch vẫn được dùng). Nếu dòng đang có hiệu lực mang giá trị mặc định hoặc trống trong khi dòng kia có giá trị khác thì có thêm câu "CHÚ Ý" nêu số hàng và cách sửa tay (chép giá trị đúng sang dòng đang có hiệu lực rồi xoá dòng thừa). Mốc bỏ dòng dở PURGE_OPEN còn sót được menu 1 dọn.', en: 'The update summary is stored DURABLY (Script Property RELEASE_PENDING) together with the version mark; its five delivery legs (RELEASE log entry, RELEASE_LOG tab, notification, email, the MAIL_LOG row of the email) each have their own state. If the lock is busy, the run is cut or the email fails, the next menu 1 run (same version, the dialog says "TIẾP TỤC giao tóm tắt...") and the hourly job finish exactly what is missing without duplicates; the dialog says "CÒN DỞ" while a leg is unfinished. The email is claimed inside the lock BEFORE it is sent, so each summary sends its email only once: a real send failure is retried at most 5 times and then one MAIL_FAILED notification says where to read the summary (a busy lock does not count as a failure); if a run is cut in the narrow window between claiming the send and Google accepting the mail, you may get NO email but exactly ONE MAIL_FAILED notification saying honestly that the email may or may not have been sent; if the cut comes right after Google accepted the mail, the email still arrives but the same notification appears and its MAIL_LOG row is never written. The summary is always in the RELEASE_LOG tab. Menu 1 and the hourly job running close together do not deliver the summary twice: each leg re-reads the record inside its lock. One rare case remains: pressing menu 1 twice in quick succession, before the first dialog appears, can give two emails, two notifications and a doubled RELEASE_LOG (BL174); business data is not affected. Press menu 1 once and wait for the dialog. The MAIL_LOG row of a sent email is written by a later run if the lock was busy (rarely one extra row if a run is cut exactly while writing it; that row only counts the daily email quota). Measured items of an interrupted menu 1 are kept across runs. CONFIG keys with stray whitespace ("BANK_NAME ") or invisible characters (U+200B, U+200C, U+200D, U+2060, U+FEFF) are matched after normalisation and the key cell is cleaned (reported in menu 1 and RELEASE_LOG), so no empty default row overrides the value any more. Two rows that differ only by whitespace or invisible characters are both kept, never deleted, never changed automatically, and reported in menu 1 and menu 2; the system uses the LAST row among the rows with a clean key (a row differing only by invisible characters is just a fallback, so if it comes after the clean key the clean row is still used). If the row in effect holds the default or an empty value while the other row holds a different value, an extra "CHÚ Ý" sentence names the rows and the manual fix (copy the right value into the row in effect, then delete the extra row). A leftover PURGE_OPEN marker of an interrupted row removal is cleaned by menu 1.' }
    ],
    admin: [
      { vi: 'Muốn hiện mã QR: tải ảnh VUÔNG 600 x 600 px PNG dưới 300 KB lên Drive của tài khoản chủ hệ thống, dán link hoặc mã file vào CONFIG BANK_QR_IMAGE, rồi chạy menu 2 kiểm ảnh. Để trống thì không hiện QR. Sau này thay file ảnh dưới CÙNG link (ví dụ đổi tài khoản ngân hàng) thì chạy lại menu 2 hoặc menu Email > Làm mới ảnh QR chuyển khoản để khách thấy ảnh mới ngay.', en: 'To show the QR: upload a SQUARE 600 x 600 px PNG under 300 KB to the system owner account Drive, paste the link or file ID into CONFIG BANK_QR_IMAGE, then run menu 2 to check the image. Leave it empty to hide the QR. If you later replace the image file under the SAME link (for example a new bank account), run menu 2 again or the Email menu item Làm mới ảnh QR chuyển khoản so visitors see the new image at once.' },
      { vi: 'Nếu đã sửa h.bank_note trong tab CONTENT thì chữ của bạn được giữ; muốn dùng chữ gốc mới thì xoá ô vi, en đó (hoặc dán chữ ở cột default_vi, default_en).', en: 'If you edited h.bank_note in the CONTENT tab your text is kept; to use the new default clear its vi and en cells (or paste the text from default_vi, default_en).' },
      { vi: 'Đọc tab RELEASE_LOG và email "Tóm tắt cập nhật" để xem mọi thay đổi từ bản bạn đang chạy; menu "Phát hành: xem thay đổi của bản này" hiện ghi chú của bản đang cài. Nếu hộp thoại menu 1 có dòng "CHÚ Ý QUAN TRỌNG" hoặc "CẢNH BÁO", hoặc dòng báo việc giao tóm tắt còn dở, thì đọc và làm theo dòng đó (giao dở: chạy lại menu 1 để giao nốt).', en: 'Read the RELEASE_LOG tab and the "update summary" email to see every change since the version you were running; the menu "Phát hành: xem thay đổi của bản này" shows the notes of the installed version. If the menu 1 dialog has a line starting "CHÚ Ý QUAN TRỌNG", "CẢNH BÁO" or "CÒN DỞ", read it and do what it says (CÒN DỞ: run menu 1 again to finish delivery).' }
    ]
  },
  { version: '8.1.10', date: '24/12/2026',
    users: [
      { vi: 'Hai gói mới: PASS_10 (10 buổi trong 30 ngày) và PASS_20 (20 buổi trong 30 ngày): đếm số buổi, chặn ngày bắt đầu và ngày hết hạn, mỗi ngày tối đa 1 buổi; huỷ đúng hạn được trả lượt, vắng và huỷ muộn trừ lượt. Gói 2 tuần, 1 tháng đã bán giữ nguyên luật cũ.', en: 'Two new packages: PASS_10 (10 lessons in 30 days) and PASS_20 (20 lessons in 30 days): lessons are counted, start and end dates are enforced, at most 1 lesson per day; an on time cancel returns the lesson, absence and late cancel use it. 2 week and 1 month passes already sold keep the old rules.' },
      { vi: 'Gói 10, 20 buổi: mỗi buổi bù hợp lệ trả 1 lượt và cộng 3 ngày hạn, không giới hạn số lần (chỉ sau khi ngày bắt đầu đã khoá); gói đã hết hạn được bù thì mở lại chính gói đó (trong COMP_REOPEN_DAYS), kể cả khi gói sau đã chạy. Trial vẫn cộng 3 ngày một lần; gói không giới hạn buổi vẫn cộng 1 ngày.', en: 'Packages of 10 and 20: every valid compensation returns 1 lesson and adds 3 days, with no limit (only after the start date is locked); an expired package that is compensated reopens itself (within COMP_REOPEN_DAYS), even if the next package is already running. Trial still adds 3 days once; unlimited passes still add 1 day.' },
      { vi: 'Gói mua thêm chạy ngay khi gói trước (Trial hoặc gói có số buổi) đã hết lượt, tính cả buổi đang giữ chỗ: ngày bắt đầu là ngày buổi đầu tiên đặt bằng gói mới. Gói trước còn lượt và còn hạn thì gói mới không chạy, kể cả khi gói trước chưa bắt đầu lúc mua: gói mới chờ, rồi nối sau ngày cuối gói trước; không tự kích hoạt theo lịch khi chưa tới lượt, 30 ngày đếm từ lúc thật sự dùng được. Gói trước được trả lượt khi gói mới chưa có buổi thì gói mới về chờ hoặc nối đuôi; đã có buổi thì gói mới giữ ngày, lượt trả lại của gói trước được dùng trước. Gói đang chờ từ trước được áp luật này ở lần đặt, huỷ hay job chạy tiếp theo (menu 1 không tự đổi).', en: 'A newly bought package starts as soon as the previous one (Trial or a counted package) has no lessons left, held bookings included: it starts on the date of the first lesson booked with it. While the previous package still has lessons and days the new one does not run, even if the previous one had not started at purchase: the new one waits, then queues after the last day of the previous one; it never auto activates before its turn, and the 30 days count from when it can really be used. If the previous package gets a lesson back while the new one has no booking, the new one goes back to waiting or queued; if it has a booking it keeps its dates and the returned lesson of the previous package is used first. Packages already waiting follow this rule at the next booking, cancellation or job run (menu 1 does not change them).' },
      { vi: 'Buổi lỗi phía trường ghi sau khi gói đã hết hạn mà ngày bắt đầu chưa chốt (ví dụ buổi duy nhất của gói): hệ thống không tự mở lại, báo admin một lần cho buổi đó để cộng tay ở comp_days_admin.', en: 'A school fault lesson recorded after the package expired before its start date was fixed (for example the only lesson of the package): the package is not reopened automatically; admin is told once for that lesson and can add days in comp_days_admin.' },
      { vi: 'Hạn chốt lịch tutor là 15:00 thứ Bảy trước tuần dạy. Sau hạn tutor không tự thêm giờ được; bỏ giờ thành yêu cầu chờ admin duyệt (rút lại được). Khi yêu cầu huỷ còn chờ, tutor chưa chọn được kết quả buổi đó; buổi đã có kết quả được tính lương thì không duyệt huỷ được.', en: 'The tutor availability deadline is Saturday 15:00 before the teaching week. After it tutors cannot add slots; removing one becomes a request for admin approval (it can be withdrawn). While a cancel request is pending the tutor cannot confirm that lesson; a lesson that already has a paid result cannot be approved for cancellation.' },
      { vi: 'Trang quản trị, trang một tutor có mục Lịch dạy: admin mở, đóng giờ theo tuần, kể cả sau hạn, chỉ giờ chưa bắt đầu; giờ có học viên không đóng thẳng được; tutor nhận một email mỗi lần lưu.', en: 'Admin page, tutor view, new Teaching slots section: admin opens and closes slots week by week, also after the deadline, only slots not yet started; a slot with a student cannot be closed directly; the tutor gets one email per save.' },
    ],
    config: [
      { key: 'PKG_10_DAYS', kind: 'ADDED', value: '30', vi: 'Số ngày của gói PASS_10 khi menu 1 gieo dòng gói (đã có dòng thì sửa ở tab PACKAGES).', en: 'Days of package PASS_10 when menu 1 seeds the row (edit the PACKAGES tab once the row exists).' },
      { key: 'PKG_10_SESSIONS', kind: 'ADDED', value: '10', vi: 'Số buổi của gói PASS_10 khi menu 1 gieo dòng gói (đã có dòng thì sửa ở tab PACKAGES).', en: 'Lessons of package PASS_10 when menu 1 seeds the row (edit the PACKAGES tab once the row exists).' },
      { key: 'PKG_20_DAYS', kind: 'ADDED', value: '30', vi: 'Số ngày của gói PASS_20 khi menu 1 gieo dòng gói (đã có dòng thì sửa ở tab PACKAGES).', en: 'Days of package PASS_20 when menu 1 seeds the row (edit the PACKAGES tab once the row exists).' },
      { key: 'PKG_20_SESSIONS', kind: 'ADDED', value: '20', vi: 'Số buổi của gói PASS_20 khi menu 1 gieo dòng gói (đã có dòng thì sửa ở tab PACKAGES).', en: 'Lessons of package PASS_20 when menu 1 seeds the row (edit the PACKAGES tab once the row exists).' },
      { key: 'COMP_DAYS_COUNTED', kind: 'ADDED', value: '3', vi: 'Số ngày cộng cho mỗi buổi bù của gói có số buổi khác Trial (10, 20 buổi), không trần.', en: 'Days added for each compensated lesson of a counted package other than Trial (10, 20 lessons), with no cap.' },
      { key: 'TUTOR_DEADLINE_AT', kind: 'CHANGED', vi: 'Mặc định đổi từ SAT 22 sang SAT 15. Menu 1 đổi ô đúng một lần, chỉ khi ô còn đúng SAT 22; giá trị admin tự đặt được giữ.', en: 'Default changed from SAT 22 to SAT 15. Menu 1 changes the cell once, only if it still holds SAT 22; a value the admin chose is kept.' }
    ],
    content: [
      { key: 'ad.act.AVAIL_ADMIN_OPEN', kind: 'ADDED', vi: 'Tên hành động nhật ký mới trên trang quản trị.', en: 'New log action name on the admin page.' },
      { key: 'ad.act.AVAIL_ADMIN_CLOSE', kind: 'ADDED', vi: 'Tên hành động nhật ký mới trên trang quản trị.', en: 'New log action name on the admin page.' },
      { key: 'ad.act.TUTOR_DEADLINE_MOVED', kind: 'ADDED', vi: 'Tên hành động nhật ký mới trên trang quản trị.', en: 'New log action name on the admin page.' },
      { key: 'ad.slots_title', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_note', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_legend', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_inactive', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_count', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_changes', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_save', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_confirm', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_open_n', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_close_n', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_confirm_note', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_confirm_yes', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_saved', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_failed', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_booked_hint', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_pending_hint', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.slots_row', kind: 'ADDED', vi: 'Chữ của mục Lịch dạy ở trang một tutor (trang quản trị).', en: 'Text of the Teaching slots section of the tutor view (admin page).' },
      { key: 'ad.pkg_next', kind: 'ADDED', vi: 'Dòng báo gói mua thêm bắt đầu từ buổi đầu tiên đặt bằng gói đó.', en: 'Line saying a newly bought package starts from the first lesson booked with it.' },
      { key: 's.pass_next', kind: 'ADDED', vi: 'Dòng báo gói mua thêm bắt đầu từ buổi đầu tiên đặt bằng gói đó.', en: 'Line saying a newly bought package starts from the first lesson booked with it.' },
      { key: 'h.pkg_days_count', kind: 'ADDED', vi: 'Mô tả gói theo ngày có số buổi ở form đăng ký.', en: 'Description of a counted package on the registration form.' },
      { key: 't.deadline_locked', kind: 'ADDED', vi: 'Chữ trang tutor cho tuần đã chốt và cảnh báo lương.', en: 'Tutor page text for a locked week and the pay warning.' },
      { key: 't.cancel_note_locked', kind: 'ADDED', vi: 'Chữ trang tutor cho tuần đã chốt và cảnh báo lương.', en: 'Tutor page text for a locked week and the pay warning.' },
      { key: 't.cancel_note_pay', kind: 'ADDED', vi: 'Chữ trang tutor cho tuần đã chốt và cảnh báo lương.', en: 'Tutor page text for a locked week and the pay warning.' },
      { key: 't.saved_locked', kind: 'ADDED', vi: 'Chữ trang tutor cho tuần đã chốt và cảnh báo lương.', en: 'Tutor page text for a locked week and the pay warning.' },
      { key: 'r.TUTOR_WEEK_LOCKED', kind: 'ADDED', vi: 'Câu báo lỗi mới.', en: 'New error message.' },
      { key: 'r.CANCEL_UNDECIDED', kind: 'ADDED', vi: 'Câu báo lỗi mới.', en: 'New error message.' },
      { key: 'r.SLOT_HAS_STUDENT', kind: 'ADDED', vi: 'Câu báo lỗi mới.', en: 'New error message.' },
      { key: 'r.SLOT_CANCEL_PENDING', kind: 'ADDED', vi: 'Câu báo lỗi mới.', en: 'New error message.' },
      { key: 'r.TUTOR_INACTIVE', kind: 'ADDED', vi: 'Câu báo lỗi mới.', en: 'New error message.' },
      { key: 't.deadline_passed', kind: 'REMOVED', vi: 'Không dùng nữa (thay bằng t.deadline_locked); dòng cũ trong tab CONTENT giữ nguyên, không có tác dụng.', en: 'No longer used (replaced by t.deadline_locked); the old row stays in the CONTENT tab and has no effect.' },
      { key: 'ad.ev.TRIAL_OVER_LIMIT', kind: 'CHANGED', vi: 'Tên sự kiện không còn ghi riêng Trial (nay áp cả gói 10, 20 buổi). Ô chưa sửa được làm mới; ô admin đã sửa được giữ.', en: 'Event name no longer says Trial (it now covers the 10 and 20 lesson packages). Unedited cells are refreshed; edited cells are kept.' },
      { key: 'ad.ev.TRIAL_LEFT_UNUSED', kind: 'CHANGED', vi: 'Tên sự kiện không còn ghi riêng Trial (nay áp cả gói 10, 20 buổi). Ô chưa sửa được làm mới; ô admin đã sửa được giữ.', en: 'Event name no longer says Trial (it now covers the 10 and 20 lesson packages). Unedited cells are refreshed; edited cells are kept.' }
    ],
    templates: [
      { key: 'TUTOR_SLOTS_CHANGED', kind: 'ADDED', vi: 'Mẫu email mới gửi tutor một lần mỗi khi admin lưu thay đổi lịch dạy: liệt kê giờ mở và giờ đóng.', en: 'New email sent to a tutor once each time admin saves slot changes: lists opened and closed slots.' },
      { key: 'TUTOR_REMIND', kind: 'CHANGED', vi: 'Câu về sau hạn đổi thành: không thêm giờ được nữa (chỉ admin mở thêm). Ô body còn chữ gốc cũ được nâng lên; ô admin đã sửa được giữ (kiểm lại để không còn câu "vẫn thêm giờ được").', en: 'The after deadline sentence now says slots can no longer be added (only admin can). Body cells still holding the old default are upgraded; edited cells are kept (check they no longer say you can still add).' }
    ],
    notify: [
      { key: 'COMP_ON_EXPIRED', kind: 'CHANGED', vi: 'Ghi chú của luật nói cả buổi ghi sau khi gói hết hạn trước khi chốt ngày bắt đầu (chỉ dòng mới của file mới).', en: 'Rule note also covers a lesson recorded after a package expired before its start date was fixed (new files only).' },
      { key: 'TRIAL_OVER_LIMIT', kind: 'CHANGED', vi: 'Ghi chú của luật nói cả gói 10, 20 buổi (chỉ dòng mới của file mới; dòng đã có không đổi).', en: 'Rule note now mentions the 10 and 20 lesson packages (new files only; existing rows unchanged).' },
      { key: 'TRIAL_LEFT_UNUSED', kind: 'CHANGED', vi: 'Ghi chú của luật nói cả gói 10, 20 buổi (chỉ dòng mới của file mới; dòng đã có không đổi).', en: 'Rule note now mentions the 10 and 20 lesson packages (new files only; existing rows unchanged).' }
    ],
    data: [
      { vi: 'PACKAGES: menu 1 chỉ thêm 2 dòng PASS_10, PASS_20 (giá 0, đang bán); không đổi dòng gói nào đã có. Không thêm tab hay cột.', en: 'PACKAGES: menu 1 only adds 2 rows PASS_10, PASS_20 (price 0, on sale); no existing package row changes. No new tab or column.' },
      { vi: 'STUDENT_PACKAGES: cột start_source có thêm giá trị NEXT (gói mua sau đang chờ gói trước, hoặc được dùng sớm vì gói trước hết lượt). Không sửa tay.', en: 'STUDENT_PACKAGES: column start_source has a new value NEXT (a later package waiting for the earlier one, or usable early because the earlier one ran out). Do not edit by hand.' }
    ],
    admin: [
      { vi: 'Sau menu 1: ghi giá price_vnd cho PASS_10, PASS_20 ở tab PACKAGES (giá 0 thì web chỉ hiện nút Zalo), rồi ghi FALSE ở cột active của PASS_2W, PASS_1M nếu không bán nữa.', en: 'After menu 1: enter price_vnd for PASS_10 and PASS_20 in the PACKAGES tab (price 0 shows only the Zalo button), then set active to FALSE for PASS_2W and PASS_1M if no longer sold.' },
      { vi: 'Báo tutor hạn chốt mới 15:00 thứ Bảy và luật lương khi huỷ giờ có học viên. Triển khai phiên bản web mới sau menu 1.', en: 'Tell tutors the new Saturday 15:00 deadline and the pay rule for cancelling a booked slot. Deploy a new web version after menu 1.' },
    ]
  },
  { version: '8.1.11', date: '24/12/2026',
    users: [
      { vi: 'Trang quản trị mới: trang đầu Tổng quan (việc cần xử lý theo độ gấp kèm hạn chót, buổi hôm nay theo giờ, biểu đồ buổi 7 hoặc 14 ngày, số liệu tháng); tab Thông báo giữ mọi thông báo kể cả đã đọc (lọc mức, loại, ngày, người, tìm theo tên và mã BK, tải thêm tới hết, đánh dấu đã đọc từng dòng hay cả ngày); tab Báo cáo bảng lương theo tutor kèm buổi đặc biệt.', en: 'New admin page: an Overview first page (to do list by urgency with deadlines, today timeline, 7 or 14 day lesson chart, month figures); Notifications keeps every notice including read ones (filter by level, type, date, person, search by name and BK code, load more to the end, mark read per row or per day); a Reports tab with payroll by tutor and special lessons.' },
      { vi: 'Admin xử lý ngay trên web: yêu cầu xin huỷ của tutor, lỗi buổi kỹ thuật, kết quả buổi, đổi tutor. Mỗi thao tác có hộp xác nhận nói rõ hậu quả và chạy đúng như chọn trong Sheets; dòng đã đổi giữa chừng thì báo, không ghi đè. Duyệt đăng ký vẫn làm trong Sheets.', en: 'Admins can act on the web: tutor cancel requests, technical issue faults, lesson results, tutor changes. Each action has a confirmation that states what happens and runs exactly like the Sheets choice; a row changed meanwhile is reported, never overwritten. Sign ups are still approved in Sheets.' },
      { vi: 'Email tổng hợp cho admin gửi hai lượt, khoảng 12:00 và 21:00, gồm MỌI sự kiện của kỳ (mỗi sự kiện đúng một lần), việc đang chờ xử lý kèm cách làm, số liệu, link tới đúng dòng Sheets, và một dòng gộp cho giờ tutor tự mở, đóng và ô sửa tay. Không có gì mới và không có việc chờ thật thì không gửi (thông báo chưa đọc không tính); dài quá thì chia phần.', en: 'The admin summary email now goes twice a day, around 12:00 and 21:00, with every event of the period (each exactly once), pending work with how to handle it, figures, a link to the exact Sheets row, and grouped lines for slots tutors changed themselves and hand edits. No new events and no real pending work means no email (unread notices do not count); long ones are split into parts.' },
      { vi: 'Thêm thông báo (không gửi email rời) cho việc trước đây chỉ có trong nhật ký: admin chọn kết quả, vắng tutor, chọn lỗi, duyệt hoặc từ chối đăng ký, quyết định xin huỷ, huỷ vì tutor, đổi giờ dạy, gói đổi trạng thái, rút ngày bù, khoá tài khoản, bảo trì.', en: 'New notifications (no separate email) for actions that were only in the log: admin results, tutor absence, fault choice, registration decisions, cancel request decisions, tutor side cancellations, slot changes, package status, removed compensation, account locks, maintenance.' },
      { vi: 'Báo cáo tháng thêm mục "Buổi đặc biệt" theo từng tutor (mã BK, loại lỗi, có tính lương không, số tiền, lý do, ai quyết), hai cột dạy thay và mất do xin huỷ, và tab mới REPORT_PAYROLL liệt kê mọi buổi, tự kiểm KHỚP với bảng tổng. Luật tính lương không đổi.', en: 'The monthly report adds a "special lessons" section per tutor (booking ID, fault type, paid or not, amount, reason, who decided), two columns (substitute, lost to cancel requests) and a new REPORT_PAYROLL tab with every lesson, self checked against the summary. Pay rules are unchanged.' },
      { vi: 'Ô admin_note không còn bị hệ thống ghi đè chữ người viết (thành "Đã: ... ‖ Ghi chú: ..."); hộp xử lý trên web có ô ghi chú. Email tổng hợp nêu thư bị bỏ vì gần hết hạn mức và các việc không có thông báo riêng. Báo cáo lương: buổi admin huỷ sau hạn ghi lý do, loại lỗi "Chưa xác định"; buổi bị dán, kéo nhiều ô trong Sheets ghi CẦN ĐỐI CHIẾU.', en: 'The system no longer overwrites what people typed in admin_note; the web action dialog has a note field. The summary email lists mails dropped for low quota and actions that have no notification. Payroll report: lessons cancelled by admin after the cutoff show the recorded reason and an undetermined fault; lessons hit by a multi cell edit in Sheets are marked for checking.' },
    ],
    config: [
      { key: 'DIGEST_NOON_HOUR', kind: 'ADDED', value: '12', vi: 'Giờ gửi email tổng hợp buổi trưa cho admin (job chạy mỗi giờ). -1 = tắt, email tối gồm cả ngày. DIGEST_HOUR vẫn là giờ email tối.', en: 'Hour of the midday admin summary email (hourly job). -1 = off, the evening email then covers the whole day. DIGEST_HOUR is still the evening hour.' }
    ],
    content: [
      { key: 'ad.cancel_note', kind: 'CHANGED', vi: 'Chữ gốc mới của dòng chú thích trong hộp huỷ buổi trên trang quản trị, nói đúng luật: huỷ trước hạn huỷ của ngày hôm trước, hoặc buổi đang Chờ đổi tutor, thì học viên không bị trừ lượt; từ mốc đó trở đi thì bị trừ lượt (câu cũ nói không bao giờ trừ). Ô admin đã sửa được giữ.', en: 'New factory text of the note in the admin cancel dialog, matching the rule: the student keeps the credit when cancelled before the day-before cut-off or while pending reassignment, and loses it from the cut-off on (the old sentence said never). Cells you edited are kept.' },
      { key: 'ad.ev.TUTOR_CANCELLED', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.TUTOR_CANCEL_DECIDED', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.ADMIN_RESULT', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.TUTOR_ABSENT', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.TECH_FAULT_SET', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.SLOTS_ADMIN', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.REG_APPROVED', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.REG_REJECTED', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.PACKAGE_STATUS', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.COMP_RETRACTED', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.STUDENT_SUSPENSION', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.USER_ACCOUNT', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { key: 'ad.ev.MAINTENANCE_CHANGED', kind: 'ADDED', vi: 'Tên sự kiện thông báo mới trên trang quản trị.', en: 'New notification name on the admin page.' },
      { keys: ADMIN_PAGE_KEYS_8111_, label: 'ad.* trang quản trị', kind: 'ADDED', vi: 'Chữ mới của trang quản trị (Tổng quan, thao tác, bộ lọc thông báo, Báo cáo): các dòng ad.* mới ở tab CONTENT, sửa được như mọi dòng chữ.', en: 'New admin page text (overview, actions, notification filters, reports): new ad.* rows in the CONTENT tab, editable like any other text.' }
    ],
    templates: [
      { key: 'ADMIN_DIGEST', kind: 'CHANGED', vi: 'Tiêu đề và đầu đề ghi lượt trưa hay tối, số sự kiện và số việc cần xử lý. Ô còn chữ gốc cũ được nâng lên; ô admin đã sửa được giữ và vẫn chạy đúng.', en: 'Subject and title show noon or evening, event and to do counts. Cells still holding the old default are upgraded; edited cells are kept and still work.' }
    ],
    notify: [
      { key: 'TUTOR_CANCELLED', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'TUTOR_CANCEL_DECIDED', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'ADMIN_RESULT', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'TUTOR_ABSENT', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'TECH_FAULT_SET', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'SLOTS_ADMIN', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'REG_APPROVED', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'REG_REJECTED', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'PACKAGE_STATUS', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'COMP_RETRACTED', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'STUDENT_SUSPENSION', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'USER_ACCOUNT', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' },
      { key: 'MAINTENANCE_CHANGED', kind: 'ADDED', vi: 'Sự kiện mới, chỉ ghi vào tab Thông báo và vào email tổng hợp (kênh LOG), không gửi email rời.', en: 'New event, listed in Notifications and in the summary email only (channel LOG), no separate email.' }
    ],
    data: [
      { vi: 'Không thêm cột hay tab dữ liệu. Tab báo cáo mới REPORT_PAYROLL (menu 1 tạo, chỉ để xem). Cột digest_at của NOTIFICATIONS nay được ghi cho mọi kênh từ lần gửi đầu sau nâng cấp; không gửi lại sự kiện cũ hơn email tổng hợp trước hoặc 24 giờ.', en: 'No new data column or tab. New report tab REPORT_PAYROLL (created by menu 1, read only). The digest_at column of NOTIFICATIONS is now written for every channel from the first summary after the upgrade; events older than the previous summary or 24 hours are not sent again.' }
    ],
    admin: [
      { vi: 'Sau menu 1: triển khai phiên bản web mới. Muốn đổi hay tắt giờ email tổng hợp thì sửa DIGEST_NOON_HOUR, DIGEST_HOUR ở tab CONFIG. Email tổng hợp kèm cả thông báo chưa đọc: đã xử lý hết thì bấm "Đã đọc hết" ở trang quản trị.', en: 'After menu 1: deploy a new web version. Change or turn off the summary hours with DIGEST_NOON_HOUR and DIGEST_HOUR in CONFIG. The summary also lists unread notices: once handled, press "mark all read" on the admin page.' }
    ]
  },
  { version: '8.1.12', date: '24/12/2026',
    users: [
      { vi: 'Email tổng hợp chỉ gửi admin, mỗi mốc đúng một email: trưa gồm sau 21:00 hôm trước đến 12:00, tối gồm sau 12:00 đến 21:00 (cắt đúng ở giờ, không theo lúc job chạy). Chỉ liệt kê việc quan trọng và việc cần xử lý; việc thường gộp một dòng đếm, một mình không gửi thư; quá dài thì rút gọn và ghi rõ còn bao nhiêu sự kiện, không chia nhiều email.', en: 'The admin summary is admin only, exactly one email per slot: noon covers after 21:00 the day before up to 12:00, evening after 12:00 up to 21:00 (cut at the hour, not at the run time). Only important events and open tasks are listed; routine ones are one counted line and never send an email alone; long mails are shortened and say how many events are left, never split.' },
      { vi: 'Menu 1 dựng lại REPORT_MONTH và REPORT_PAYROLL. Bảng lương có khối tóm tắt đầu mỗi tutor, định dạng tiền, tô màu có lương, không lương, cần đối chiếu, bộ lọc, dòng tiêu đề cố định. Số liệu và luật lương không đổi. Giá gói nên gõ số liền (850000). Chữ như 1500000đ vẫn đọc được. Giá ghi sai dạng, hoặc lớn hơn 0 mà nhỏ hơn PRICE_MIN_VND (Sheets đã hiểu 850.000 thành 850), thì gói tạm ẩn, không duyệt được, có toast và menu 2 báo.', en: 'Menu 1 rebuilds REPORT_MONTH and REPORT_PAYROLL. The payroll tab has a summary block per tutor, money format, colours for paid, unpaid and to check, a filter and frozen headers. Figures and pay rules are unchanged. Type package prices as plain digits (850000). Text such as 1500000đ is still read. An unreadable price, or one above 0 but below PRICE_MIN_VND (Sheets read 850.000 as 850), hides the package, blocks approval and is reported by a toast and menu 2.' },
      { vi: 'Học viên được nhắc (email và khung trên trang) khi gói còn LOW_SESSIONS_NOTICE lượt (Trial: 1) hoặc còn EXPIRY_NOTICE_DAYS ngày, mỗi gói mỗi lý do một email, không nhắc khi đã mua gói tiếp. Tutor được email sau RESULT_NOTICE_AFTER_HOURS giờ chưa ghi kết quả (kèm giờ sẽ thành Không hoàn thành) và email khi buổi thành không lương; trang tutor có khung nhắc ngay khi xong buổi và danh sách buổi không lương 7 ngày qua. Luật lương và mốc 48 giờ không đổi.', en: 'Students are reminded (email and a box on their page) when LOW_SESSIONS_NOTICE lessons are left (Trial: 1) or EXPIRY_NOTICE_DAYS days remain, once per package and reason, not when the next package is already bought. Tutors get an email after RESULT_NOTICE_AFTER_HOURS without a result (with the time it becomes Not completed) and another when a lesson becomes unpaid; the tutor page shows a box as soon as a lesson ends and lists unpaid lessons of the last 7 days. Pay rules and the 48 hour mark are unchanged.' }
    ],
    config: [
      { key: 'DIGEST_ROUTINE_EVENTS', kind: 'ADDED', value: 'BOOKED,RESULT_COMPLETED,AUTO_COMPLETED,PACKAGE_STATUS,CALENDAR_NIGHTLY,RELEASE_NOTES', vi: 'Loại thông báo là việc thường: email tổng hợp chỉ đếm gộp, một mình không gửi. Mức Khẩn, Cần xử lý luôn được liệt kê. Ghi - để không có việc thường.', en: 'Notification types treated as routine: only counted in the summary and never send it alone. Critical and warning ones are always listed. Write - for none.' },
      { key: 'PRICE_MIN_VND', kind: 'ADDED', value: '10000', vi: 'Giá gói lớn hơn 0 mà nhỏ hơn số này bị coi là sai dạng. Không tự nhân 1.000.', en: 'A package price above 0 but below this is treated as invalid. Nothing is multiplied automatically.' },
      { key: 'LOW_SESSIONS_NOTICE', kind: 'ADDED', value: '2', vi: 'Gói còn từ ngần này lượt trở xuống thì nhắc học viên (Trial: 1). -1 = không nhắc theo lượt.', en: 'Remind the student when this many lessons or fewer are left (Trial: 1). -1 = off.' }
    ],
    content: [
      { keys: NOTICE_KEYS_8112_, label: 'chữ nhắc gói và nhắc ghi kết quả (8.1.12)', kind: 'ADDED', vi: 'Chữ mới: khung nhắc gói trên trang học viên (s.notice_*), khung nhắc ghi kết quả và danh sách buổi không lương trên trang tutor (t.todo_top, t.pending_cancel_note, t.not_done_*), câu báo giá gói sai dạng (r.PACKAGE_PRICE_BAD).', en: 'New text: package reminder box (s.notice_*), tutor result reminders and unpaid list (t.todo_top, t.pending_cancel_note, t.not_done_*), unreadable price message (r.PACKAGE_PRICE_BAD).' }
    ],
    templates: [
      { key: 'LESSONS_LOW', kind: 'ADDED', vi: 'Mẫu nhắc học viên sắp hết lượt.', en: 'Student reminder: few lessons left.' },
      { key: 'LESSONS_LOW_EXPIRY', kind: 'ADDED', vi: 'Mẫu gộp sắp hết lượt và sắp hết hạn.', en: 'Student reminder: few lessons left and ending soon.' },
      { key: 'TUTOR_RESULT_DUE', kind: 'ADDED', vi: 'Mẫu nhắc tutor ghi kết quả.', en: 'Tutor reminder to record results.' },
      { key: 'TUTOR_RESULT_EXPIRED', kind: 'ADDED', vi: 'Mẫu báo tutor buổi không tính lương.', en: 'Tutor notice: unpaid lessons.' },
      { key: 'TUTOR_RESULT_BOTH', kind: 'ADDED', vi: 'Mẫu gộp cả hai cho một tutor.', en: 'Both of the above in one mail.' }
    ],
    data: [
      { key: 'STUDENT_PACKAGES.low_notice_at', kind: 'ADDED', vi: 'Cột mới STUDENT_PACKAGES.low_notice_at (lúc đã gửi thư nhắc sắp hết lượt). Menu 1 thêm ở bên phải, dòng cũ để trống.', en: 'New column STUDENT_PACKAGES.low_notice_at (when the few lessons left mail was sent). Added on the right, old rows empty.' },
      { key: 'BOOKINGS.result_mail_at', kind: 'ADDED', vi: 'Cột mới BOOKINGS.result_mail_at (lúc đã gửi tutor thư nhắc ghi kết quả).', en: 'New column BOOKINGS.result_mail_at (when the tutor was reminded to record the result).' },
      { key: 'BOOKINGS.unpaid_mail_at', kind: 'ADDED', vi: 'Cột mới BOOKINGS.unpaid_mail_at (lúc đã gửi tutor thư báo buổi không tính lương).', en: 'New column BOOKINGS.unpaid_mail_at (when the tutor was told the lesson is unpaid).' }
    ],
    admin: [
      { vi: 'Sau menu 1: triển khai phiên bản web mới, chạy menu 2. Gói đang còn ít lượt hoặc sắp hết hạn được nhắc một lần ở sáng hôm sau; buổi đang quá hạn chưa có kết quả được nhắc tutor một lần.', en: 'After menu 1: deploy a new web version and run menu 2. Packages already low or ending are reminded once the next morning; overdue lessons without a result remind their tutor once.' }
    ]
  },
  { version: '8.1.13', date: '24/12/2026',
    users: [
      { vi: 'Báo cáo tháng (REPORT_MONTH, REPORT_PAYROLL) tự làm mới: vài phút sau khi tutor hoặc admin ghi kết quả trên web, trong một giờ với sửa tay ở Sheets. Buổi đã xác nhận sau khi được nhắc không còn bị tính là chờ. Dòng cảnh báo ghi mã buổi và tutor còn chờ; tutor chưa có đơn giá được báo riêng. Cột mới "Ghi chú của admin" bên phải bảng được giữ theo dòng khi làm mới cùng tháng.',
        en: 'The monthly report tabs refresh themselves: a few minutes after a result is recorded on the web, within an hour for hand edits. A lesson confirmed after a reminder no longer counts as waiting. The warning names the lessons still waiting; tutors without a rate are listed. The new column "Ghi chú của admin" to the right of the table keeps your notes on their row when the same month is refreshed.' },
      { vi: 'Khi buổi quá hạn đã có kết quả, thông báo Khẩn "quá hạn chọn kết quả" của buổi đó tự chuyển thành đã đọc.', en: 'When an overdue lesson gets its result, its urgent "result overdue" notice is marked as read.' }
    ]
  },
  { version: '8.1.14', date: '24/12/2026',
    users: [
      { vi: 'Admin duyệt lại và đổi được kết quả của buổi đã có kết quả (tutor hay admin ghi): Hoàn thành, Vắng học viên, Vấn đề kỹ thuật, Vắng tutor, theo mọi chiều. Trước đây chỉ đổi được thành Vắng tutor. Lương, lượt và ngày bù tính lại ngay theo kết quả mới. Sửa kết quả của buổi quyết định ngày bắt đầu gói thì ngày bắt đầu tự dời theo, như khi ghi đúng ngay từ đầu. Phải xác nhận hai lần (trong Sheets: chọn lại cùng lựa chọn trong 10 phút).',
        en: 'Admins can review and change the result of a lesson that already has one (set by the tutor or an admin), in any direction: Completed, Student absent, Technical issue, Tutor absent. Before, only Tutor absent was possible. Pay, lesson count and compensation days are recalculated at once, and the package start date moves if that lesson had fixed it. Two confirmations are required (in Sheets: pick the same choice again within 10 minutes).' }
    ],
    data: [
      { key: 'CONFIG.huong_dan', kind: 'ADDED', vi: 'Tab CONFIG có cột mới huong_dan: ý nghĩa và cách dùng của từng khoá, kèm giá trị mặc định. Menu 1 ghi cột này; ghi chú riêng của admin để ở cột note.', en: 'CONFIG has a new column huong_dan explaining each key, with its default. Menu 1 writes it; keep your own notes in the note column.' }
    ],
    content: [
      { keys: CHANGE_KEYS_8114_, label: 'chữ hộp đổi kết quả buổi (8.1.14)', kind: 'ADDED', vi: 'Chữ mới của hộp xác nhận khi đổi kết quả buổi (ad.cq.*, ad.confirm_change_yes, ad.r.CHANGE_CONFIRM). Hai câu cũ ad.confirm_again_yes, ad.r.NEED_CONFIRM giữ nguyên trong Sheets, không còn dùng.', en: 'New texts of the box that changes a lesson result (ad.cq.*, ad.confirm_change_yes, ad.r.CHANGE_CONFIRM). The old ad.confirm_again_yes and ad.r.NEED_CONFIRM stay in the sheet unused.' }
    ]
  },
  { version: '8.2.0', date: '25/12/2026',
    users: [
      { vi: 'Ba lựa chọn kết quả buổi học đổi tên: Hoàn thành; Vắng học viên / Lỗi kỹ thuật học viên; Vắng tutor / Lỗi kỹ thuật tutor. Tutor có 72 giờ sau buổi để chọn.', en: 'The three lesson results are renamed: Completed; Student absent / student technical issue; Tutor absent / tutor technical issue. The tutor has 72 hours after the lesson to choose.' },
      { vi: 'Hết 72 giờ tutor chưa chọn: buổi tính là đã học (trừ lượt, chốt ngày bắt đầu gói), tutor không lương. Học viên và tutor ghi khác nhau: buổi "Đang xem xét", tạm giữ lương tới khi admin chọn kết quả hoặc "Đã xử lý (giữ nguyên)".', en: 'No result after 72 hours: the lesson counts for the student (deducted, fixes the package start), unpaid for the tutor. When student and tutor disagree the lesson is under review and pay is held until the admin picks a result or "keep as is".' },
      { vi: 'Menu mới Người dùng, Admin xóa users: xoá mọi dữ liệu của user đang chọn (xem trước, sao lưu, xác nhận 2 lần). Tutor còn buổi với học viên không được chọn thì bị chặn.', en: 'New menu, Users, Admin delete users: removes all data of the selected users (preview, backup, two confirmations). A tutor with lessons of unselected students is blocked.' },
      { vi: 'Sheets tự ẩn (không xoá) dòng cũ: BOOKINGS đang hiện đủ 500 dòng thì ẩn 200 dòng đầu; AVAILABILITY, NOTIFICATIONS, ACTIVITY_LOG, AUTH, MAIL_LOG, RELEASE_LOG ẩn dòng tháng trước. Dòng còn việc chờ không bị ẩn.', en: 'Sheets hides (never deletes) old rows: when BOOKINGS shows 500 rows the first 200 are hidden; other log tabs hide earlier months. Rows with pending work stay visible.' },
      { vi: 'Tab REPORT_PAYROLL đã bỏ (menu 1 sao lưu rồi xoá). REPORT_MONTH chỉ làm mới khi bấm menu Báo cáo. Menu mới xuất dữ liệu thô từng tháng ra file Sheets riêng.', en: 'The REPORT_PAYROLL tab is removed (setup backs up, then deletes it). REPORT_MONTH updates only from the report menus. New menu exports monthly raw data to a separate spreadsheet.' },
      { vi: 'METRICS: dòng của tháng trước được chuyển sang file lưu trữ. Lời nhắc xác nhận buổi tự xoá khi buổi đã có kết quả.', en: 'METRICS rows of earlier months move to the archive file. Lesson confirmation reminders are removed once the lesson has a result.' },
      { vi: 'Học viên có hai nút báo trên buổi đã học: Vắng tutor / Lỗi kỹ thuật tutor, và Vắng học viên / Lỗi kỹ thuật học viên (đều xác nhận 2 lần). Buổi bị ghi Vắng học viên mà không do học viên tự báo thì học viên kháng cáo được.', en: 'Students have two report buttons on a past lesson: tutor absent / tutor technical issue, and student absent / student technical issue (both confirmed twice). A lesson recorded as student absent, unless the student reported it, can be appealed.' },
      { vi: 'Email gửi tutor chỉ tiếng Anh, email gửi admin chỉ tiếng Việt, email gửi học viên vẫn đủ hai thứ tiếng. Mã buổi trong email admin là liên kết tới dòng BOOKINGS. Chiến dịch marketing chưa có chữ tiếng Anh thì không gửi cho tutor.', en: 'Tutor emails are English only, admin emails Vietnamese only, student emails stay bilingual. Lesson codes in admin emails link to their BOOKINGS row. A marketing campaign without English text is not sent to tutors.' },
      { vi: 'Giao diện mới cho trang chủ, đăng ký, đăng nhập, học viên, tutor và quản trị. Lịch sử của tutor tải 60 buổi mỗi lần; mã buổi ở trang quản trị mở đúng dòng trên Sheets.', en: 'New look for the home, sign-up, login, student, tutor and admin pages. The tutor history loads 60 lessons at a time; lesson codes on the admin page open their row in Sheets.' },
      { vi: 'Học viên, tutor có mục Thông báo và ảnh đại diện tuỳ chọn.', en: 'Students and tutors have a Notifications section and an optional profile picture.' },
      { vi: 'Học viên báo lỗi phía tutor ở buổi tutor chưa chọn kết quả: tutor nhận thư tiếng Anh ngay, và một thư nhắc trước hạn nếu chưa trả lời. Dải đỏ và số đếm trên trang tutor chỉ tính buổi đã kết thúc.', en: 'When a student reports a tutor fault on a lesson the tutor has not answered, the tutor gets an English email at once and one reminder before the deadline. The tutor page counts only lessons that have ended.' }
    ],
    config: [
      { key: 'RESULT_EXPIRE_AFTER_HOURS', kind: 'CHANGED', value: '72', vi: 'Hạn tutor chọn kết quả buổi đổi từ 48 thành 72 giờ. Menu 1 đổi ô còn đúng 48; giá trị admin tự đặt khác được giữ.', en: 'The tutor result deadline changes from 48 to 72 hours. Menu 1 updates a cell that still says 48; other values you set are kept.' },
      { key: 'RESULT_LAST_CALL_HOURS', kind: 'ADDED', value: '24', vi: 'Email nhắc tutor lần cuối trước hạn chừng này giờ.', en: 'Last reminder email to the tutor this many hours before the deadline.' },
      { key: 'STUDENT_REPORT_HOURS', kind: 'ADDED', value: '72', vi: 'Số giờ học viên còn được báo vắng, lỗi kỹ thuật (phía tutor hoặc phía mình) hoặc kháng cáo.', en: 'Hours a student has to report an absence or technical issue (tutor side or their own), or to appeal.' },
      { key: 'HISTORY_SHOW_DAYS', kind: 'ADDED', value: '60', vi: 'Lịch sử trên web chỉ hiện buổi trong chừng này ngày.', en: 'The web history only shows lessons of this many days.' },
      { key: 'HISTORY_PAGE', kind: 'ADDED', value: '30', vi: 'Số buổi lịch sử trang học viên tải mỗi lần.', en: 'History lessons the student page loads at a time.' },
      { key: 'HISTORY_PAGE_TUTOR', kind: 'ADDED', value: '60', vi: 'Số buổi lịch sử trang tutor tải mỗi lần.', en: 'History lessons the tutor page loads at a time.' },
      { key: 'HIDE_BOOKINGS_AT', kind: 'ADDED', value: '500', vi: 'Tab BOOKINGS đủ chừng này dòng đang hiện thì ẩn bớt dòng đầu.', en: 'When BOOKINGS shows this many rows, the oldest are hidden.' },
      { key: 'HIDE_BOOKINGS_COUNT', kind: 'ADDED', value: '200', vi: 'Số dòng đầu của BOOKINGS ẩn mỗi lần.', en: 'BOOKINGS rows hidden each time.' }
    ],
    templates: [
      { key: 'ADMIN_DIGEST', kind: 'CHANGED', vi: 'Email tổng hợp: tiêu đề theo nội dung, mỗi sự kiện một dòng, một nút mở trang quản trị.', en: 'Admin summary: subject follows the content, one line per event, one button to the admin page.' },
      { key: 'ADMIN_NOTICE', kind: 'CHANGED', vi: 'Thư sự kiện cho admin có thêm nút mở trang quản trị; mã buổi là liên kết tới dòng BOOKINGS.', en: 'Admin event mail: a button to the admin page; lesson codes link to their BOOKINGS row.' },
      { key: 'TUTOR_RESULT_LAST', kind: 'ADDED', vi: 'Mẫu nhắc tutor lần cuối trước hạn.', en: 'Last reminder before the result deadline.' },
      { key: 'DISPUTE_RESULT_STUDENT', kind: 'ADDED', vi: 'Mẫu báo học viên kết quả xem xét.', en: 'Review result for the student.' },
      { key: 'DISPUTE_RESULT_TUTOR', kind: 'ADDED', vi: 'Mẫu báo tutor kết quả xem xét.', en: 'Review result for the tutor.' },
      { key: 'TUTOR_STUDENT_REPORT', kind: 'ADDED', vi: 'Mẫu báo tutor khi học viên báo lỗi phía tutor (gửi lúc báo và nhắc trước hạn).', en: 'Tells the tutor about a student report of a tutor fault (at the report and before the deadline).' },
      { keys: ['TUTOR_RESULT_DUE', 'TUTOR_RESULT_EXPIRED', 'TUTOR_RESULT_BOTH'], label: 'thư tutor về kết quả buổi (8.2.0)', kind: 'CHANGED', vi: 'Hết hạn thì buổi tính là đã học, tutor không lương (không còn ghi Không hoàn thành). Ô đã sửa được giữ.', en: 'Past the deadline the lesson counts and the tutor is not paid (no longer "Not completed"). Edited cells are kept.' }
    ],
    content: [
      { keys: ['t.copy_short', 'a.more', 'a.confirm', 'a.back', 'a.hi', 'a.role_student', 'a.role_tutor', 'a.logout', 'a.language', 'a.help', 'a.notices', 'a.notices_all', 'a.notices_high', 'a.notices_new', 'a.notices_read', 'a.notices_see_all', 'a.notices_empty', 'a.prio_high', 'a.prio_normal', 'a.prio_low', 'a.yesterday', 'a.live', 'a.in_time', 'a.tomorrow', 'a.in_days', 'a.avatar_change', 'a.avatar_remove', 'a.avatar_remove_q', 'a.avatar_preview', 'a.avatar_saved', 'a.avatar_fail', 'h.step_pkg', 'h.step_info', 'h.step_pay', 'h.bank_name', 'h.bank_account', 'h.bank_holder', 'h.copy', 'h.copied', 's.my_package', 's.left_unit', 's.days_unit', 's.left_word', 's.days_n', 's.days_left', 's.book_next', 's.learned', 's.booked_n', 's.free_n', 's.history_recent', 's.meet_ready', 's.cancel_until', 's.report_q', 's.report_tutor', 's.report_student', 's.report_title', 's.report_tutor_note', 's.report_student_note', 's.appeal', 's.appeal_q', 's.appeal_title', 's.appeal_note', 's.report_done', 's.disputed_note', 's.no_deduct', 't.tab_history', 't.hist_title', 't.hist_sub', 't.hist_empty', 't.col_time', 't.col_code', 't.col_student', 't.col_sid', 't.col_result', 't.month', 't.month_n', 't.choose', 't.due', 't.due_left', 't.pick_first', 't.res_completed_note', 't.res_sf_note', 't.res_tf_note', 't.sf_confirm_title', 't.sf_evidence', 't.student_says', 't.student_says_note', 't.level_label', 't.need_now', 't.banner_wait', 't.banner_wait_sub', 't.banner_go', 't.banner_next_eyebrow', 't.banner_next', 't.banner_next_sub', 't.banner_none', 't.banner_none_sub', 't.banner_week', 't.banner_open'],
        label: 'chữ giao diện mới của trang chủ, học viên, tutor (8.2.0)', kind: 'ADDED', vi: 'Chữ của giao diện mới: Thông báo, ảnh đại diện, báo lỗi, chọn kết quả, chuyển khoản.', en: 'Texts of the new pages: notifications, profile photo, reports, lesson results, bank transfer.' },
      { keys: ['t.save', 't.saving', 't.saved', 't.copied', 't.save_results', 't.btn_save_confirm', 't.review_title', 't.review_note', 't.saved_results', 't.saved_some_bad', 's.me_save', 't.upcoming', 't.confirm_note', 't.overdue', 't.stats_note', 't.not_done_note'],
        label: 'chữ đổi ở trang tutor, học viên (8.2.0)', kind: 'CHANGED', vi: 'Nút Lưu đổi thành Xác nhận; câu nhắc kết quả theo hạn mới.', en: 'Save buttons are now Confirm; result reminders follow the new deadline.' },
      { keys: ['ad.ev.RESULT_OVERDUE', 'ad.act.RESULT_OVERDUE'], label: 'tên lời nhắc tutor chọn kết quả (8.2.0)', kind: 'CHANGED', vi: 'Trang quản trị ghi rõ: sau 24 giờ tutor chưa chọn kết quả (không còn ghi "quá hạn").', en: 'The admin page now says the tutor has not chosen a result after 24 hours (no longer "overdue").' },
      { key: 'ad.rp_warn', kind: 'CHANGED', vi: 'Cảnh báo ở tab Báo cáo ghi rõ số buổi gồm cả buổi đang xem xét.', en: 'The Report tab warning now says its count includes lessons under review.' },
      { key: 'st.STUDENT_ABSENT', kind: 'CHANGED', vi: 'Nhãn mới: Vắng học viên / Lỗi kỹ thuật học viên.', en: 'New label: Student absent / student technical issue.' },
      { key: 'st.TUTOR_ABSENT', kind: 'CHANGED', vi: 'Nhãn mới: Vắng tutor / Lỗi kỹ thuật tutor.', en: 'New label: Tutor absent / tutor technical issue.' },
      { key: 'ad.st.STUDENT_ABSENT', kind: 'CHANGED', vi: 'Nhãn mới ở trang quản trị.', en: 'New admin page label.' },
      { key: 'ad.st.TUTOR_ABSENT', kind: 'CHANGED', vi: 'Nhãn mới ở trang quản trị.', en: 'New admin page label.' },
      { keys: ['st.DISPUTED', 'st.AUTO_DONE', 't.st.AUTO_DONE', 't.st.NOT_COMPLETED', 't.st.CANCELLED_STUDENT', 't.st.CANCELLED_TUTOR', 'ad.st.DISPUTED', 'ad.st.AUTO_DONE'], label: 'nhãn trạng thái buổi mới (8.2.0)', kind: 'ADDED', vi: 'Nhãn mới: Đang xem xét, và nhãn cho buổi hết hạn chọn kết quả.', en: 'New labels: Under review, and lessons whose result deadline passed.' },
      { keys: ['r.NEED_CONFIRM', 'r.RESULT_CLOSED', 'r.REPORT_CLOSED'], label: 'câu báo lỗi mới (8.2.0)', kind: 'ADDED', vi: 'Câu báo: cần xác nhận lần nữa, quá hạn chọn kết quả, quá hạn báo.', en: 'Messages: confirm again, result deadline passed, report deadline passed.' },
      { keys: ['ad.ev.RESULT_AUTO_DONE', 'ad.ev.RESULT_TUTOR_ABSENT', 'ad.ev.STUDENT_REPORT', 'ad.ev.STUDENT_APPEAL', 'ad.ev.DISPUTE_OPENED', 'ad.ev.DISPUTE_CLOSED', 'ad.act.RESULT_AUTO_DONE',
        'ad.act.STUDENT_REPORT', 'ad.act.STUDENT_APPEAL', 'ad.act.DISPUTE_OPENED', 'ad.act.DISPUTE_CLOSED', 'ad.task.DISPUTE', 'ad.do.DISPUTE', 'ad.cq.dispute_keep'], label: 'chữ trang quản trị về báo cáo, xem xét, hết hạn (8.2.0)', kind: 'ADDED',
        vi: 'Tên sự kiện, hành động nhật ký, thẻ việc và câu hậu quả mới ở trang quản trị.', en: 'New admin page event, log action, task and consequence texts.' },
      { keys: ['un.BOOKED', 'un.STUDENT_CANCELLED', 'un.ADMIN_CANCELLED', 'un.TUTOR_CANCELLED', 'un.REASSIGNED', 'un.RESULT_COMPLETED', 'un.RESULT_STUDENT_ABSENT', 'un.RESULT_TECH_ISSUE', 'un.TUTOR_ABSENT', 'un.ADMIN_RESULT', 'un.TECH_FAULT_SET', 'un.DISPUTED', 'un.RESULT_OVERDUE', 'un.REG_APPROVED', 'un.PACKAGE_STATUS', 'un.COMP_EXTENDED', 'un.COMP_RETRACTED', 'un.STUDENT_SUSPENSION', 'un.TUTOR_CANCEL_REQUEST', 'un.TUTOR_CANCEL_DECIDED', 'un.TUTOR_CANCEL_AUTO_REJECTED', 'un.SLOTS_ADMIN', 'un.RESULT_AUTO_DONE', 'un.RESULT_TUTOR_ABSENT', 'un.STUDENT_REPORT', 'un.STUDENT_APPEAL', 'un.DISPUTE_OPENED', 'un.DISPUTE_CLOSED'],
        label: 'câu mục Thông báo của học viên, tutor (8.2.0)', kind: 'ADDED', vi: 'Câu trong mục Thông báo của học viên, tutor.', en: 'Texts of the student and tutor Notifications section.' },
      { keys: ['ad.act.USERS_DELETED', 'ad.act.MONTH_EXPORTED'], label: 'tên hành động nhật ký mới (8.2.0)', kind: 'ADDED', vi: 'Tên nhật ký: admin xoá users, xuất dữ liệu tháng.', en: 'Log names: users deleted, monthly data exported.' },
      { keys: ['ad.open_sheet', 'ad.role_admin', 'ad.hero_eyebrow', 'ad.hero_title', 'ad.hero_none', 'ad.hero_first', 'ad.hero_regs', 'ad.hero_cancels', 'ad.kpi.done', 'ad.dispute_item', 'ad.see_all', 'ad.with_tutor', 'ad.m_pay', 'ad.said_title', 'ad.said_student', 'ad.said_tutor', 'ad.said.TUTOR_FAULT', 'ad.said.STUDENT_FAULT', 'ad.said.APPEAL', 'ad.said.COMPLETED', 'ad.said.none', 'ad.people_sub', 'ad.people_badge', 'ad.f_waiting', 'ad.f_low', 'ad.aria_state', 'ad.jump_aria', 'ad.range_n', 'ad.tile_up', 'ad.tile_none', 'ad.tile_left', 'ad.tile_sessions', 'ad.tile_used_up', 'ad.export_title', 'ad.export_note', 'ad.export_btn', 'ad.export_busy', 'ad.export_done', 'ad.export_open', 'ad.tab_feed_short', 'ad.tab_log_short', 'ad.kpi.other', 'ad.hero_other', 'ad.st.hours_left'],
        label: 'chữ trang quản trị mới (8.2.0)', kind: 'ADDED', vi: 'Trang quản trị làm lại: Tổng quan, danh sách ô theo nhóm chữ cái, buổi đang xem xét, xuất dữ liệu thô.', en: 'Redesigned admin page: overview, name-group card lists, lessons under review, raw data export.' },
      { keys: ['t.banner_next_sub_open', 't.banner_none_sub_open'], label: 'câu banner tutor khi còn buổi chờ (8.2.0)', kind: 'ADDED', vi: 'Banner tutor không nói đã xác nhận hết khi còn buổi chờ trả lời.', en: 'The tutor banner no longer says everything is confirmed while a lesson still waits.' },
      { keys: ['ad.waiting_note'], label: 'câu ở danh sách chờ kết quả (8.2.0)', kind: 'CHANGED', vi: 'Danh sách buổi chờ kết quả: buổi quá hạn tính là đã học, tutor không lương, không còn là việc của admin.', en: 'Waiting list: past the deadline the lesson counts, the tutor is unpaid and nothing is left for the admin.' }
    ],
    notify: [
      { key: 'RESULT_AUTO_DONE', kind: 'ADDED', vi: 'Hết hạn chọn kết quả (một dòng mỗi buổi).', en: 'Result deadline passed (one row per lesson).' },
      { key: 'RESULT_TUTOR_ABSENT', kind: 'ADDED', vi: 'Tutor ghi Vắng tutor.', en: 'Tutor records Tutor absent.' },
      { key: 'STUDENT_REPORT', kind: 'ADDED', vi: 'Học viên báo vắng, lỗi kỹ thuật phía tutor hoặc phía mình.', en: 'Student reports an absence or technical issue, tutor side or their own.' },
      { key: 'STUDENT_APPEAL', kind: 'ADDED', vi: 'Học viên kháng cáo (email admin).', en: 'Student appeal (email to admin).' },
      { key: 'DISPUTE_OPENED', kind: 'ADDED', vi: 'Buổi đang xem xét (email admin).', en: 'Lesson under review (email to admin).' },
      { key: 'DISPUTE_CLOSED', kind: 'ADDED', vi: 'Admin đã quyết định buổi đang xem xét.', en: 'Admin decided a lesson under review.' },
      { key: 'RESULT_OVERDUE', kind: 'CHANGED', vi: 'Ghi chú của luật đổi lời: sau 24 giờ tutor chưa chọn kết quả; hết hạn chốt thì buổi tính là đã học, tutor không lương. Dòng đã có trong NOTIFY_RULES giữ nguyên.', en: 'Rule note reworded: no result from the tutor after 24 hours; past the deadline the lesson counts and the tutor is unpaid. An existing NOTIFY_RULES row is left as it is.' },
      { key: 'RESULT_NOT_COMPLETED', kind: 'CHANGED', vi: 'Chỉ còn cho dữ liệu cũ.', en: 'Only kept for old data.' },
      { key: 'RESULT_STUDENT_ABSENT', kind: 'CHANGED', vi: 'Mức đổi thành Thông tin (không cần admin xử lý). Menu 1 đổi dòng còn đúng mặc định cũ; dòng admin đã sửa giữ nguyên.', en: 'Level is now Info (no admin action). Setup changes a row that still holds the old default; rows you edited are kept.' }
    ],
    data: [
      { key: 'AVATARS', kind: 'ADDED', vi: 'Tab mới AVATARS: ảnh đại diện tuỳ chọn.', en: 'New AVATARS tab: optional profile pictures.' },
      { keys: ['USERS.avatar_at', 'USERS.notif_seen_at', 'BOOKINGS.student_report', 'BOOKINGS.student_report_at', 'BOOKINGS.tutor_claim', 'BOOKINGS.dispute', 'BOOKINGS.auto_reason', 'BOOKINGS.result_mail2_at', 'BOOKINGS.report_mail_at', 'BOOKINGS.report_mail2_at'],
        label: 'cột mới của USERS, BOOKINGS (8.2.0)', kind: 'ADDED', vi: 'Cột mới: giờ đổi ảnh và giờ xem Thông báo (USERS); học viên báo, lựa chọn của tutor khi tranh chấp, lý do tự chốt, giờ nhắc lần cuối, giờ báo tutor về báo cáo (BOOKINGS).', en: 'New columns: picture and notification times (USERS); student report, tutor claim on disputes, automatic reason, last reminder time (BOOKINGS).' }
    ],
    admin: [
      { vi: 'Sau menu 1: triển khai phiên bản web mới, chạy menu 2.', en: 'After menu 1: deploy a new web version and run menu 2.' }
    ]
  },
  { version: '8.2.1', date: '26/12/2026',
    users: [
      { vi: 'Học viên huỷ buổi, và buổi đã huỷ xong vì tutor, nay là thông báo mức Thông tin vì admin không phải làm gì thêm. Đơn tutor xin huỷ vẫn là Cần xử lý, có email, chờ admin duyệt như trước.', en: 'A lesson cancelled by the student, and a lesson already cancelled because of the tutor, are now Info notices since no admin action is needed. A tutor cancel request is still Action needed, with an email, and waits for the admin as before.' },
      { vi: 'Thông báo và email admin rất dài không còn cắt giữa mã BK. Mục Thông báo của tutor, học viên giữ danh sách đang có khi mạng lỗi.', en: 'Very long admin notices and emails no longer cut a BK code in half. The tutor and student Notifications list stays visible when the network fails.' }
    ],
    notify: [
      { key: 'STUDENT_CANCELLED', kind: 'CHANGED', vi: 'Mức đổi thành Thông tin (không cần admin xử lý). Menu 1 đổi một lần nếu dòng còn ở Cần xử lý; kênh và ghi chú giữ nguyên.', en: 'Level is now Info (no admin action). Setup changes the level once if it is still Action needed; channel and note are kept.' },
      { key: 'TUTOR_CANCELLED', kind: 'CHANGED', vi: 'Mức đổi thành Thông tin (không cần admin xử lý). Menu 1 đổi một lần nếu dòng còn ở Cần xử lý; kênh và ghi chú giữ nguyên.', en: 'Level is now Info (no admin action). Setup changes the level once if it is still Action needed; channel and note are kept.' }
    ]
  },
  { version: '8.2.2', date: '26/12/2026',
    users: [
      { vi: 'Sửa sự cố hai buổi trùng mã: mã dòng (BK, S, T, SP, R, PM, AV, N) không sửa tay được, bị dán đè hay kéo nhầm thì hệ thống trả lại ngay. Mã đã cấp không cấp lại. Mã đã trùng được tự tách ở menu 1, job mỗi giờ và ngay khi có người thao tác, kèm thông báo Khẩn cho admin. Trang cũ chỉ tác động đúng dòng đã hiện, không thì từ chối.', en: 'Fixes the duplicate lesson code incident: row codes can\'t be edited by hand and are restored right away. Codes are never reused. Existing duplicates are separated by menu 1, the hourly job and on first use, with an urgent notice to the admin. An out of date page only changes the row it showed, or nothing.' },
      { vi: 'Dòng BOOKINGS bị chép nguyên thì bản chép nhận mã mới và chuyển Huỷ bởi admin, không tính buổi, lượt, lương, không đụng lịch của dòng gốc. Đổi học viên, tutor, ngày hoặc giờ của dòng chép thì là buổi khác, có sự kiện lịch riêng.', en: 'A pasted copy of a BOOKINGS row gets a new code and is cancelled by admin: it counts for no lesson, credit or pay, and the original Calendar event is kept. Change the student, tutor, date or time of the copy and it becomes its own lesson with its own event.' },
      { vi: 'Admin chỉ còn ba kết quả: Hoàn thành; Vắng học viên / Lỗi kỹ thuật học viên; Vắng tutor / Lỗi kỹ thuật tutor. Muốn giữ kết quả thì chọn lại đúng kết quả đang có.', en: 'There are now three lesson results: Completed, Student no-show / tech issue, and Tutor no-show / tech issue. To keep a result, choose it again.' },
      { vi: 'Buổi kỹ thuật cũ chưa ai quyết: còn chờ admin tới hết 14 ngày sau buổi rồi tự ghi Vắng tutor. Buổi Không hoàn thành kiểu cũ thành Hoàn thành, tutor không lương. Tiền và lượt đã quyết giữ nguyên.', en: 'Old tech issues with no decision stay on your to-do list until 14 days after the lesson, then close as Tutor no-show / tech issue. Old unfinished lessons become completed, unpaid. Pay and lesson credits already decided don\'t change.' },
      { vi: 'Buổi tự hoàn thành: học viên nhận email, và trong hạn báo được tutor vắng hoặc lỗi kỹ thuật để admin xem xét. Muốn trả lương cho buổi này thì admin chọn Hoàn thành và xác nhận.', en: 'When a lesson is completed automatically, the student gets an email and can still report a tutor no-show or tech issue, which puts it under review. To pay such a lesson, the admin chooses Completed and confirms.' },
      { vi: 'Mọi email về buổi học có mã BK cạnh giờ học, mã tutor và mã học viên cạnh tên.', en: 'Every lesson email shows the BK code next to the time, and tutor and student IDs next to their names.' },
      { vi: 'Toàn bộ tiếng Anh trên web, trong email và thông báo được viết lại cho tự nhiên, thống nhất một cách gọi. Tiếng Việt không đổi, trừ nhãn sau kết quả đang có nay là "giữ nguyên". Chữ admin đã sửa ở CONTENT và EMAIL_TEMPLATES được giữ.', en: 'All English on the website, in emails and in notifications has been rewritten to read naturally, with one consistent set of terms. The Vietnamese is unchanged, apart from the label after the current result, and any text you edited in CONTENT or EMAIL_TEMPLATES is kept.' }
    ],
    config: [
      { key: 'TECH_TASK_DAYS', kind: 'ADDED', value: '14', vi: 'Số ngày sau buổi mà buổi kỹ thuật cũ chưa quyết còn chờ admin (mặc định 14).', en: 'How many days after the lesson an old, undecided tech issue stays on your to-do list (default 14).' }
    ],
    content: [
      { keys: NEW_KEYS_822_, label: 'chữ mới 8.2.2', kind: 'ADDED', vi: 'Câu báo khi mã buổi đang trùng, tên nhật ký, thông báo của việc tách mã, đóng buổi cũ, và gợi ý chọn nhiều ô ở lưới giờ rảnh.', en: 'New text: the duplicate code error, log and notification names for code repair and closing old lessons, and the hint for selecting several availability slots.' },
      { keys: ['ad.ch.TECH', 'ad.ch.MARK_DONE', 'ad.ch.FAULT_TUTOR', 'ad.ch.FAULT_STUDENT', 'ad.ch.FAULT_OBJECTIVE', 'ad.cq.tech_next', 'ad.slots_more', 'ad.slots_less'],
        label: 'chữ không còn dùng (8.2.2)', kind: 'RENAMED', vi: 'Chữ của lựa chọn kết quả cũ và nút mở rộng lưới giờ không còn dùng nên đã bỏ khỏi code. Dòng đã có trong CONTENT để nguyên, không ảnh hưởng.', en: 'Wording for the old result choices and grid buttons is no longer used and was removed from the code. Rows already in CONTENT are left as they are.' },
      // >>> C content
      { keys: ['a.avatar_fail', 'a.avatar_preview', 'a.avatar_remove_q', 'a.dur_hours', 'a.dur_minutes', 'a.err_email', 'a.err_file', 'a.err_phone', 'a.err_send', 'a.file_big', 'a.file_label', 'a.file_none', 'a.file_read', 'a.hi', 'a.home_aria', 'a.in_days', 'a.lang_note', 'a.lang_wait', 'a.link_note_multi', 'a.link_note_n', 'a.live', 'a.maint_closed', 'a.maint_readonly', 'a.maint_title', 'a.more', 'a.moved', 'a.network_error', 'a.no_response', 'a.notices_empty', 'a.notices_high', 'a.pkg_contact_btn', 'a.pkg_contact_note', 'a.pkg_none', 'a.prio_high', 'a.retrying', 'a.session_expired', 'a.write_maybe', 'a.write_unknown', 'a.zalo', 'comp.reason.CANCELLED_ADMIN', 'comp.reason.CANCELLED_TUTOR', 'comp.reason.TECH_OBJECTIVE', 'comp.reason.TECH_TUTOR', 'comp.reason.TUTOR_ABSENT', 'h.bank_qr_alt', 'h.btn_portal', 'h.copied', 'h.done_note', 'h.done_title', 'h.err_consent', 'h.err_name', 'h.f_consent', 'h.f_email_hint', 'h.f_level', 'h.f_phone', 'h.f_phone_hint', 'h.f_phone_ph', 'h.f_policy', 'h.f_submit', 'h.fact1', 'h.fact3_deadline', 'h.fact3_lead', 'h.form_title', 'h.hero_sub', 'h.levels', 'h.pkg_aria', 'h.pkg_days', 'h.pkg_days_count', 'h.pkg_sessions', 'h.pkg_trial', 'h.step_pkg', 'l.again', 'l.fail', 'l.google', 'l.google_bad', 'l.google_note', 'l.google_wait', 'l.intro', 'l.sent', 'l.signing', 'l.storage_warn', 'l.submit', 's.appeal_note', 's.appeal_q', 's.appeal_title', 's.bar_book', 's.book_empty', 's.book_per_day', 's.book_title', 's.booked_n', 's.btn_book', 's.cancel_done', 's.cancel_no', 's.cancel_note', 's.cancel_passed', 's.cancel_q', 's.cancel_until', 's.cancel_yes', 's.comp_note', 's.contact_title', 's.days_left', 's.days_n', 's.days_unit', 's.disputed_note', 's.err_book', 's.err_cancel', 's.err_save', 's.free_n', 's.history_recent', 's.join', 's.learned', 's.left_unit', 's.left_word', 's.me_phone_ph', 's.me_save', 's.me_saved', 's.meet_pending', 's.meet_pending_at', 's.meet_ready', 's.needs_phone', 's.no_deduct', 's.no_package', 's.notice_expiry', 's.notice_left', 's.notice_title', 's.notice_used', 's.pass_daily', 's.pass_inactive', 's.pass_left', 's.pass_next', 's.pill_queued', 's.renew_done_note', 's.renew_done_title', 's.renew_note', 's.renew_pick', 's.renew_submit', 's.renew_title', 's.report_done', 's.report_q', 's.report_student', 's.report_student_note', 's.report_tutor', 's.report_tutor_note', 's.res_go_lessons', 's.res_meet_note', 's.res_title_none', 's.res_title_ok', 's.rule_day_before', 's.rule_lead', 's.rule_until_start', 's.start_pending', 's.suspended', 's.tutor_issue', 's.upcoming_empty', 's.week_banner', 's.week_banner_title', 'st.CANCELLED_ADMIN', 'st.CANCELLED_LATE', 'st.STUDENT_ABSENT', 'st.TECH_ISSUE', 'st.TUTOR_ABSENT', 'st.awaiting'],
        label: 'tiếng Anh viết lại: trang chủ, đăng nhập, học viên (8.2.2)', kind: 'CHANGED', refresh: true, vi: 'Tiếng Anh viết lại tự nhiên hơn. Trang chủ, đăng nhập, học viên và chữ dùng chung. Tiếng Việt giữ nguyên.', en: 'English rewritten to read naturally. Home, login, student pages and shared text.' },
      { keys: ['t.banner_next', 't.banner_next_sub', 't.banner_next_sub_open', 't.banner_none_sub', 't.banner_none_sub_open', 't.banner_open', 't.banner_wait', 't.banner_wait_sub', 't.banner_week', 't.blocked', 't.cancel_note', 't.cancel_note_locked', 't.cancel_note_pay', 't.cancel_q', 't.cancel_yes', 't.changes', 't.choose', 't.chosen', 't.col_time', 't.confirm_empty', 't.confirm_note', 't.confirm_title', 't.copied', 't.copy_short', 't.deadline', 't.deadline_locked', 't.deadline_open', 't.err_save', 't.hist_sub', 't.legend', 't.level_label', 't.meet_pending', 't.meet_pending_at', 't.month', 't.month_n', 't.need_now', 't.not_done_note', 't.not_done_title', 't.overdue', 't.overdue_go', 't.overdue_top', 't.pending_cancel_note', 't.res_absent', 't.res_completed_note', 't.res_sf_note', 't.res_tech', 't.res_tf_note', 't.review_note', 't.review_title', 't.save_results', 't.saved', 't.saved_bad', 't.saved_locked', 't.saved_open', 't.saved_pending', 't.saved_removed', 't.saved_results', 't.saved_some_bad', 't.sf_confirm_title', 't.sf_evidence', 't.st.AUTO_DONE', 't.st_absent', 't.st_tech_paid', 't.st_tech_unpaid', 't.st_tutor_absent', 't.st_waiting', 't.stats_note', 't.stats_title', 't.student_says_note', 't.todo_top', 't.upcoming_empty'],
        label: 'tiếng Anh viết lại: trang tutor (8.2.2)', kind: 'CHANGED', refresh: true, vi: 'Tiếng Anh viết lại tự nhiên hơn. Trang tutor. Tiếng Việt giữ nguyên.', en: 'English rewritten to read naturally. Tutor pages.' },
      { keys: ['r.BUSY', 'r.CANCEL_DEADLINE', 'r.CANCEL_UNDECIDED', 'r.DEADLINE', 'r.DISABLED', 'r.EXPIRED', 'r.FORBIDDEN', 'r.GLOGIN_DENIED', 'r.GLOGIN_EXPIRED', 'r.GLOGIN_INVALID', 'r.GLOGIN_USED', 'r.INVALID_INPUT', 'r.INVALID_PHONE', 'r.INVALID_SLOT', 'r.IN_PROGRESS', 'r.LINK_COOLDOWN', 'r.LINK_EXPIRED', 'r.LINK_INVALID', 'r.LINK_USED', 'r.MAINT_CLOSED', 'r.MAINT_READONLY', 'r.MISSING_CONSENT', 'r.MISSING_SCREENSHOT', 'r.NEED_CONFIRM', 'r.NOT_ACTIVE', 'r.NOT_FOUND', 'r.NO_PACKAGE', 'r.NO_SESSIONS', 'r.NO_TUTOR', 'r.ONE_PER_DAY', 'r.OUT_OF_RANGE', 'r.PACKAGE_BROKEN', 'r.PACKAGE_CONTACT', 'r.PACKAGE_PRICE_BAD', 'r.RATE_LIMITED', 'r.REG_RATE_LIMITED', 'r.REPORT_CLOSED', 'r.RESULT_CLOSED', 'r.SERVER_ERROR', 'r.SESSION_INVALID', 'r.SLOT_BLOCKED', 'r.SLOT_CANCEL_PENDING', 'r.SLOT_HAS_STUDENT', 'r.SLOT_STARTED', 'r.SUSPENDED', 'r.TOO_EARLY', 'r.TOO_FAR', 'r.TRIAL_USED', 'r.TUTOR_INACTIVE', 'r.TUTOR_WEEK_LOCKED', 'un.ADMIN_CANCELLED', 'un.ADMIN_RESULT', 'un.BOOKED', 'un.COMP_EXTENDED', 'un.COMP_RETRACTED', 'un.DISPUTED', 'un.DISPUTE_CLOSED', 'un.DISPUTE_OPENED', 'un.PACKAGE_STATUS', 'un.REASSIGNED', 'un.REG_APPROVED', 'un.RESULT_AUTO_DONE', 'un.RESULT_COMPLETED', 'un.RESULT_OVERDUE', 'un.RESULT_STUDENT_ABSENT', 'un.RESULT_TECH_ISSUE', 'un.RESULT_TUTOR_ABSENT', 'un.SLOTS_ADMIN', 'un.STUDENT_APPEAL', 'un.STUDENT_CANCELLED', 'un.STUDENT_REPORT', 'un.STUDENT_SUSPENSION', 'un.TECH_FAULT_SET', 'un.TUTOR_ABSENT', 'un.TUTOR_CANCELLED', 'un.TUTOR_CANCEL_AUTO_REJECTED', 'un.TUTOR_CANCEL_DECIDED', 'un.TUTOR_CANCEL_REQUEST'],
        label: 'tiếng Anh viết lại: thông báo và câu báo lỗi (8.2.2)', kind: 'CHANGED', refresh: true, vi: 'Tiếng Anh viết lại tự nhiên hơn. Câu báo đổi tutor ghi đủ tên lựa chọn. Mục Thông báo của học viên, tutor và câu báo lỗi. Tiếng Việt giữ nguyên.', en: 'English rewritten to read naturally. The change tutor message now names the choice in full. Student and tutor notifications, and error messages. The Vietnamese is unchanged.' },
      { keys: ['ad.act.ADMIN_MARK_DONE', 'ad.act.ADMIN_RESULT', 'ad.act.ARCHIVE_FILE_CREATED', 'ad.act.ARCHIVE_RECOVER', 'ad.act.AUTO_COMPLETED', 'ad.act.AVAIL_ADMIN_CLOSE', 'ad.act.AVAIL_ADMIN_OPEN', 'ad.act.AVAIL_CANCEL_APPROVED', 'ad.act.AVAIL_CANCEL_REJECTED', 'ad.act.AVAIL_CANCEL_REQUEST', 'ad.act.AVAIL_CLOSE', 'ad.act.AVAIL_OPEN', 'ad.act.BACKUP_DONE', 'ad.act.BANK_QR_REFRESH', 'ad.act.BOOKED', 'ad.act.BOOKING_MOVED_PKG', 'ad.act.CALENDAR_ADMIN_GUEST_FAILED', 'ad.act.CALENDAR_CREATE_FAILED', 'ad.act.CALENDAR_PATCH_FAILED', 'ad.act.CALENDAR_REMOVE_FAILED', 'ad.act.CANCELLED', 'ad.act.COMP_DRY_RUN', 'ad.act.COMP_EXTENDED', 'ad.act.COMP_NO_DAYS', 'ad.act.COMP_ON_EXPIRED', 'ad.act.COMP_RETRACTED', 'ad.act.COMP_RETRACT_BLOCKED', 'ad.act.COMP_TO_NEXT', 'ad.act.CONTENT_REFRESHED', 'ad.act.DISPUTE_CLOSED', 'ad.act.EVENTS_DETACHED', 'ad.act.FORBIDDEN_CANCEL_ATTEMPT', 'ad.act.FORBIDDEN_RESULT_ATTEMPT', 'ad.act.FORBIDDEN_ROLE', 'ad.act.GOOGLE_LOGIN_DENIED', 'ad.act.JOB_SLOW', 'ad.act.LOADTEST_OFF', 'ad.act.LOADTEST_ON', 'ad.act.LOGIN', 'ad.act.LOGIN_LINK_RESENT', 'ad.act.LOGOUT', 'ad.act.LOGOUT_ALL', 'ad.act.MAIL_FAILED', 'ad.act.MAIL_FALLBACK', 'ad.act.MAIL_PREVIEW', 'ad.act.MAIL_SKIPPED_LOW_QUOTA', 'ad.act.MAIL_TEMPLATE_OFF', 'ad.act.MARKETING_TEST', 'ad.act.MIGRATED_FROM_V6', 'ad.act.MONTH_EXPORTED', 'ad.act.NOTIF_READ', 'ad.act.PACKAGE_', 'ad.act.PACKAGE_ADMIN_EDIT', 'ad.act.PACKAGE_EDIT_DENIED', 'ad.act.PACKAGE_RECOMPUTED', 'ad.act.PACKAGE_REMOVED', 'ad.act.PACKAGE_START_LOCKED', 'ad.act.PAYROLL_OVERRIDE', 'ad.act.PURGE_RECOVERED', 'ad.act.REASSIGN_STUCK', 'ad.act.REG_APPROVED', 'ad.act.REG_CREATED', 'ad.act.REG_REJECTED', 'ad.act.RELEASE', 'ad.act.RELEASE_BACKUP', 'ad.act.RESULT_AUTO_DONE', 'ad.act.RESULT_NOT_COMPLETED', 'ad.act.RESULT_OVERDUE', 'ad.act.SESSIONS_REVOKED_DISABLED', 'ad.act.SESSION_RESULT', 'ad.act.SETUP_RUN', 'ad.act.SIM_NOW', 'ad.act.SPEED_TEST', 'ad.act.STUDENT_REPORT', 'ad.act.STUDENT_SUSPENDED', 'ad.act.STUDENT_UNSUSPENDED', 'ad.act.SYSTEM_IMPORTED', 'ad.act.SYSTEM_MOVE_PREPARED', 'ad.act.TECH_FAULT', 'ad.act.TEMPLATE_DEDUPE', 'ad.act.TEMPLATE_DEDUPE_TEXT', 'ad.act.TUTOR_ABSENT', 'ad.act.TUTOR_DEADLINE_MOVED', 'ad.act.TUTOR_DISABLED', 'ad.act.TUTOR_ENABLED', 'ad.ev.ADMIN_CANCELLED', 'ad.ev.ADMIN_RESULT', 'ad.ev.ARCHIVE_FAILED', 'ad.ev.AUTO_COMPLETED', 'ad.ev.CALENDAR_BATCH_FAILED', 'ad.ev.CALENDAR_LATE', 'ad.ev.CALENDAR_NIGHTLY', 'ad.ev.CALENDAR_NIGHTLY_PROBLEM', 'ad.ev.COMP_EXTENDED', 'ad.ev.COMP_ON_EXPIRED', 'ad.ev.COMP_QUEUE_CONFLICT', 'ad.ev.COMP_RETRACTED', 'ad.ev.COMP_RETRACT_BLOCKED', 'ad.ev.DATA_INVARIANT', 'ad.ev.DISPUTE_CLOSED', 'ad.ev.MAIL_FAILED', 'ad.ev.MAINTENANCE_CHANGED', 'ad.ev.NEW_REGISTRATION', 'ad.ev.PACKAGE_EDIT_DENIED', 'ad.ev.PACKAGE_HEALED', 'ad.ev.PACKAGE_PASTE_UNSAFE', 'ad.ev.PACKAGE_STATUS', 'ad.ev.PURGE_CHECK', 'ad.ev.REASSIGN_STUCK', 'ad.ev.REG_APPROVED', 'ad.ev.REG_REJECTED', 'ad.ev.RELEASE_NOTES', 'ad.ev.RESULT_AUTO_DONE', 'ad.ev.RESULT_OVERDUE', 'ad.ev.RESULT_STUDENT_ABSENT', 'ad.ev.RESULT_TECH_ISSUE', 'ad.ev.RESULT_TUTOR_ABSENT', 'ad.ev.SHEET_REMOVED', 'ad.ev.SLOTS_ADMIN', 'ad.ev.STUDENT_CANCELLED', 'ad.ev.STUDENT_REPORT', 'ad.ev.STUDENT_SUSPENSION', 'ad.ev.TECH_FAULT_SET', 'ad.ev.TECH_MIGRATED', 'ad.ev.TRIAL_LEFT_UNUSED', 'ad.ev.TRIAL_OVER_LIMIT', 'ad.ev.TUTOR_ABSENT', 'ad.ev.TUTOR_CANCELLED', 'ad.ev.TUTOR_CANCEL_AUTO_REJECTED', 'ad.ev.TUTOR_CANCEL_DECIDED', 'ad.ev.TUTOR_CANCEL_REQUEST', 'ad.ev.TUTOR_NO_AVAILABILITY', 'ad.ev.USER_ACCOUNT'],
        label: 'tiếng Anh viết lại: tên sự kiện và nhật ký (8.2.2)', kind: 'CHANGED', refresh: true, vi: 'Tiếng Anh viết lại tự nhiên hơn. Tên sự kiện và hành động nhật ký ở trang quản trị. Tiếng Việt giữ nguyên.', en: 'English rewritten to read naturally. Admin page event and activity log names.' },
      { keys: ['ad.act_busy', 'ad.act_cancel_title', 'ad.act_cancelled', 'ad.act_done', 'ad.act_note', 'ad.act_resulted', 'ad.act_this', 'ad.act_title', 'ad.act_tutor', 'ad.all_notifs', 'ad.aria_level', 'ad.aria_read', 'ad.aria_who', 'ad.auto_any', 'ad.auto_pick', 'ad.book_n', 'ad.booked_n', 'ad.booked_none', 'ad.bookfor_blocked', 'ad.bookfor_note', 'ad.cancel_already', 'ad.cancel_fail', 'ad.cancel_note', 'ad.cancel_reason_label', 'ad.cancel_reason_x', 'ad.cancel_started', 'ad.cancel_this', 'ad.cancel_yes', 'ad.cancelled', 'ad.ch.ABSENT_STUDENT', 'ad.ch.ABSENT_TUTOR', 'ad.ch.ASSIGN', 'ad.ch.AUTO', 'ad.ch.CANCEL', 'ad.ch.REJECT', 'ad.ch.SLOT', 'ad.ch_current', 'ad.chart_open', 'ad.chart_range', 'ad.chart_table', 'ad.confirm_again', 'ad.confirm_again_yes', 'ad.confirm_change_yes', 'ad.cq.comp_back', 'ad.cq.comp_kept', 'ad.cq.comp_no', 'ad.cq.comp_none', 'ad.cq.comp_yes', 'ad.cq.deduct_back', 'ad.cq.deduct_no', 'ad.cq.deduct_yes', 'ad.cq.dispute_keep', 'ad.cq.end', 'ad.cq.mail.cancel_lesson', 'ad.cq.mail.comp', 'ad.cq.mail.comp_back', 'ad.cq.mail.none', 'ad.cq.mail.reassign', 'ad.cq.mail.tutor', 'ad.cq.mark_done', 'ad.cq.over', 'ad.cq.pay_gain', 'ad.cq.pay_lost', 'ad.cq.pay_no', 'ad.cq.pay_yes', 'ad.cq.reassign_pay', 'ad.cq.reject', 'ad.cq.slot_blocked', 'ad.cq.slot_only', 'ad.cq.start_cleared', 'ad.cq.start_kept', 'ad.cq.start_moved', 'ad.day_unknown', 'ad.days_n', 'ad.details_btn', 'ad.devices_title', 'ad.dispute_item', 'ad.do.DISPUTE', 'ad.do.REGISTRATION', 'ad.do.TECH', 'ad.do.TUTOR_CANCEL', 'ad.do.WAITING', 'ad.due.auto_reject', 'ad.due.lesson', 'ad.due.result', 'ad.due.tech', 'ad.export_btn', 'ad.export_done', 'ad.export_note', 'ad.export_open', 'ad.export_title', 'ad.f_all_levels', 'ad.f_level', 'ad.f_low', 'ad.f_waiting', 'ad.feed_count', 'ad.free_n', 'ad.grp.done', 'ad.grp.issue', 'ad.grp.waiting', 'ad.has_lesson', 'ad.hero_cancels', 'ad.hero_eyebrow', 'ad.hero_first', 'ad.hero_none', 'ad.hero_other', 'ad.hero_regs', 'ad.hero_title', 'ad.jump_aria', 'ad.k_actor', 'ad.k_entity', 'ad.keep', 'ad.kick_btn', 'ad.kick_note', 'ad.kick_q', 'ad.kick_q_note', 'ad.kick_yes', 'ad.kicked_n', 'ad.kpi.critical', 'ad.kpi.done', 'ad.kpi.other', 'ad.kpi.regs', 'ad.kpi.tutor_cancels', 'ad.kpi.waiting', 'ad.kpi.warning', 'ad.lang.none', 'ad.left_n', 'ad.left_of', 'ad.lessons_waiting', 'ad.load_more', 'ad.log_count', 'ad.log_new', 'ad.log_note', 'ad.log_search', 'ad.lv.WARNING', 'ad.m_pay', 'ad.m_payable', 'ad.m_total', 'ad.m_unusual', 'ad.m_upcoming', 'ad.m_waiting', 'ad.maint.READONLY', 'ad.month_title', 'ad.more_filters', 'ad.no_free_slots', 'ad.no_match', 'ad.no_rows', 'ad.no_sheet_link', 'ad.no_student', 'ad.no_unread_notifs', 'ad.nobody', 'ad.none', 'ad.notif_search', 'ad.open_bookings_row', 'ad.open_report', 'ad.open_row', 'ad.open_sheet', 'ad.open_users_row', 'ad.payable', 'ad.people_badge', 'ad.people_sub', 'ad.phase.live', 'ad.pkg.QUEUED', 'ad.pkg_next', 'ad.r.CHANGE_CONFIRM', 'ad.r.DEADLINE', 'ad.r.INVALID_INPUT', 'ad.r.NEED_CONFIRM', 'ad.r.NOT_ACTIVE', 'ad.r.NOT_FOUND', 'ad.r.NO_PACKAGE', 'ad.r.NO_SESSIONS', 'ad.r.NO_TUTOR', 'ad.r.ONE_PER_DAY', 'ad.r.OUT_OF_RANGE', 'ad.r.STALE', 'ad.r.SUSPENDED', 'ad.r.TOO_FAR', 'ad.range_n', 'ad.read_all_note', 'ad.read_all_q', 'ad.read_day', 'ad.read_day_q', 'ad.read_n', 'ad.reason.STUDENT', 'ad.reason.TUTOR_LOCKED', 'ad.reason.TUTOR_NO_COVER', 'ad.reason.TUTOR_NO_SUB', 'ad.rp_archived', 'ad.rp_chart', 'ad.rp_counts', 'ad.rp_lessons', 'ad.rp_log_from', 'ad.rp_no_sheet', 'ad.rp_no_special', 'ad.rp_prior', 'ad.rp_prior_note', 'ad.rp_sheet_note', 'ad.rp_special_n', 'ad.rp_total_lessons', 'ad.rp_total_special', 'ad.rp_unpaid', 'ad.rp_warn', 'ad.said.APPEAL', 'ad.said.STUDENT_FAULT', 'ad.said.TUTOR_FAULT', 'ad.said.none', 'ad.said_title', 'ad.search_people', 'ad.shown_of', 'ad.slots_booked_hint', 'ad.slots_changes', 'ad.slots_close_n', 'ad.slots_confirm', 'ad.slots_confirm_note', 'ad.slots_count', 'ad.slots_failed', 'ad.slots_inactive', 'ad.slots_legend', 'ad.slots_note', 'ad.slots_open_n', 'ad.slots_pending_hint', 'ad.slots_row', 'ad.slots_saved', 'ad.slots_title', 'ad.st.AUTO_DONE', 'ad.st.CANCELLED_LATE', 'ad.st.PENDING_REASSIGN', 'ad.st.STUDENT_ABSENT', 'ad.st.TECH_ISSUE', 'ad.st.TUTOR_ABSENT', 'ad.st.awaiting', 'ad.st.hours_left', 'ad.st.overdue', 'ad.stats_line', 'ad.student_line', 'ad.task.DISPUTE', 'ad.task.NOT_COMPLETED', 'ad.task.REGISTRATION', 'ad.task.STUCK', 'ad.task.TECH', 'ad.task.TUTOR_CANCEL', 'ad.task.WAITING', 'ad.tile_sessions', 'ad.todo_none', 'ad.todo_title', 'ad.tutor_line', 'ad.tutor_load', 'ad.unread_other', 'ad.updated_at', 'ad.urg.today', 'ad.us.SUSPENDED', 'ad.waiting_note'],
        label: 'tiếng Anh viết lại: trang quản trị (8.2.2)', kind: 'CHANGED', refresh: true, vi: 'Tiếng Anh viết lại tự nhiên hơn. Trang quản trị. Vài câu nhắc ghi đủ tên lựa chọn Vắng tutor / Lỗi kỹ thuật tutor. Tiếng Việt giữ nguyên, riêng nhãn sau kết quả đang có nay là "giữ nguyên".', en: 'English rewritten to read naturally. Admin page. A few hints now name Tutor no-show / tech issue in full. The Vietnamese is unchanged, except the label after the current result, which now reads "giữ nguyên".' }
      // <<< C content
    ],
    templates: [
      { key: 'LESSON_AUTO_DONE', kind: 'ADDED', vi: 'Thư cho học viên khi buổi tự được ghi Hoàn thành, kèm hạn báo lỗi phía tutor.', en: 'Email to the student when a lesson is completed automatically, with the deadline to report a tutor problem.' },
      // >>> C templates
      { keys: ['ADMIN_DIGEST', 'ADMIN_ERROR', 'ADMIN_NEW_REG', 'ADMIN_RELEASE_NOTES', 'ADMIN_TUTOR_CANCEL', 'BOOKING_CONFIRM', 'BOOKING_NONE', 'CANCEL_STUDENT', 'CANCEL_TUTOR', 'COMP_EXTENDED', 'DISPUTE_RESULT_STUDENT', 'DISPUTE_RESULT_TUTOR', 'LESSONS_LOW', 'LESSONS_LOW_EXPIRY', 'LOGIN_LINK', 'MAIL_TEST', 'MARKETING_FOOTER', 'MORNING_STUDENT', 'MORNING_TUTOR', 'PACKAGE_DATES_CHANGED', 'REASSIGN_OLD', 'REASSIGN_STUDENT', 'REG_RECEIVED', 'REG_REJECTED', 'REMINDER_STUDENT', 'REMINDER_TUTOR', 'STAFF_NEW_LOGIN', 'TUTOR_DECISION_APPROVED', 'TUTOR_DECISION_REJECTED', 'TUTOR_NEW', 'TUTOR_REMIND', 'TUTOR_RESULT_BOTH', 'TUTOR_RESULT_DUE', 'TUTOR_RESULT_EXPIRED', 'TUTOR_RESULT_LAST', 'TUTOR_SLOTS_CHANGED', 'TUTOR_STUDENT_REPORT', 'WELCOME'], label: 'tiếng Anh của mẫu email (8.2.2)', kind: 'CHANGED', refresh: true,
        vi: 'Tiếng Anh của tiêu đề và nội dung email viết lại. Ô bạn đã sửa được giữ nguyên.', en: 'Email subjects and bodies in English rewritten. Cells you edited are kept.' }
      // <<< C templates
    ],
    notify: [
      { key: 'ID_DUPLICATE', kind: 'ADDED', vi: 'Khẩn: hai dòng trùng mã đã được tách, kiểm kết quả và lương.', en: 'Urgent: two rows with the same code were separated; check their result and pay.' }
    ],
    data: [
      { key: 'USERS.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' },
      { key: 'REGISTRATIONS.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' },
      { key: 'STUDENT_PACKAGES.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' },
      { key: 'PAYMENTS.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' },
      { key: 'AVAILABILITY.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' },
      { key: 'BOOKINGS.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' },
      { key: 'NOTIFICATIONS.id_backup', kind: 'ADDED', vi: 'Cột ẩn giữ bản sao mã dòng, để trả lại mã khi bị sửa tay. Không sửa cột này.', en: 'Hidden column keeping a copy of the row code, so a hand edit can be undone. Do not edit it.' }
    ],
    admin: [
      { vi: 'Dán code, chạy menu 1 (tách mã trùng, thêm cột bản sao, cột cảnh báo), rồi triển khai phiên bản web mới. Sau đó kiểm thông báo Khẩn "trùng mã" và kết quả hai buổi được nêu.', en: 'Paste the code, run menu 1 (separates duplicates, adds the copy column and edit warnings), then deploy a new web version. Then check any urgent duplicate-code notice and the two lessons it names.' }
    ]
  },
  { version: '8.2.3', date: '29/12/2026',
    users: [
      { vi: 'Lưới giờ rảnh trên máy tính (trang tutor và trang một tutor của admin) ghi đủ từng khung 08:00, 08:30, 09:00... bằng chữ nghiêng phía trên cột. Điện thoại giữ nguyên.', en: 'On desktop, the availability grid now labels every half-hour slot (08:00, 08:30, 09:00...) above its column. Mobile stays the same.' },
      { vi: 'Lưới tutor và học viên tự tách nhóm A-Z theo số người đang hiện: khoảng 8 người một nhóm khi còn ít, nhóm lớn dần khi đông, tối đa 12 nhóm.', en: 'Tutor and student grids now split into A-Z groups based on how many people are showing: about 8 per group at first, larger groups as you grow, 12 groups at most.' },
      { vi: 'Hộp xin huỷ giờ của tutor ghi ngày dễ đọc (T4 14/10) thay cho 2026-10-14.', en: 'The tutor cancellation box now shows a readable date (Wed 14/10) instead of 2026-10-14.' }
    ]
  },
  { version: '8.2.4', date: '30/12/2026',
    users: [
      { vi: 'Đặt lịch (học viên) và Đặt thay (admin): góc mỗi khung giờ ghi số tutor còn trống, có người đặt thì số giảm; màu cam là chỉ còn một tutor.', en: 'Booking pages now show how many tutors are free in the corner of each time slot. The number drops as lessons are booked, and orange means only one tutor is left.' },
      { vi: 'Học viên kháng cáo được cả buổi đã Hoàn thành (trong hạn báo). Buổi đó chuyển Đang xem xét, tạm giữ lương, chờ admin quyết định. Nút báo của học viên chỉ còn biểu tượng có viền, câu giải thích ở bên cạnh.', en: 'Students can now appeal completed lessons too, within the reporting window. The lesson goes under review and pay is on hold until you decide. Student report buttons are now icons with a short explanation next to them.' },
      { vi: 'Buổi chờ tutor chọn kết quả không còn là việc hay thông báo của admin: bỏ ô số liệu, số đỏ, nút Xử lý, màu đỏ ở tab BOOKINGS và dòng trong email tổng hợp. Tutor vẫn được nhắc, hết hạn hệ thống tự chốt. Admin vẫn ghi được kết quả trong Chi tiết của buổi.', en: 'Lessons waiting for a tutor result are no longer on your to-do list, in your notifications or in the summary email. Tutors still get reminders and the system closes the lesson at the deadline. You can still set a result from the lesson details.' },
      { vi: 'Lưới học viên có nút lọc theo việc: Sắp hết gói, Chưa đặt buổi, Chưa bắt đầu, Đang học, Hết gói. Lưới tutor có nút Chưa mở giờ tuần sau. Hai cách hiện: danh sách mỗi người một dòng (mặc định trên điện thoại) hoặc ô vuông.', en: 'The student grid has task filters: Ending soon, Nothing booked, Not started, On track, No active package. The tutor grid has No slots next week. Switch between a one-line list (default on phones) and tiles.' },
      { vi: 'Lịch dạy ở trang một tutor chỉ còn bốn tuần: tuần trước, tuần này, tuần sau, tuần sau nữa. Dấu trong ô giờ nằm đúng giữa ô.', en: 'The teaching schedule on a tutor page now shows four weeks: last week, this week, next week and the week after. Symbols are centred in their slots.' }
    ],
    content: [
      { keys: NEW_KEYS_824_, label: 'chữ mới 8.2.4', kind: 'ADDED', vi: 'Số tutor còn trống, nút lọc theo việc, cách hiện danh sách, tên bốn tuần, câu kháng cáo buổi Hoàn thành.', en: 'New text: free tutor counts, task filters, list and tile view, week names, and appeals on completed lessons.' },
      { keys: ['ad.kpi.waiting', 'ad.lessons_waiting', 'ad.waiting_note', 'ad.people_badge', 'ad.f_waiting', 'ad.st.hours_left'], label: 'chữ không còn dùng (8.2.4)', kind: 'RENAMED', vi: 'Chữ của ô và danh sách Chờ tutor xác nhận đã bỏ khỏi code. Dòng đã có trong CONTENT để nguyên, không ảnh hưởng.', en: 'Wording for the awaiting tutor tile and list is no longer used. Existing CONTENT rows stay and have no effect.' }
    ],
    notify: [
      { key: 'RESULT_OVERDUE', kind: 'CHANGED', vi: 'Mức đổi thành Thông tin (việc của tutor). Menu 1 đổi một lần nếu dòng còn ở Khẩn.', en: 'Level is now Info (tutor task). Setup changes it once if it is still Urgent.' },
      { key: 'STUDENT_APPEAL', kind: 'CHANGED', vi: 'Ghi chú của luật đổi lời: kháng cáo mọi kết quả tutor đã ghi. Dòng đã có giữ nguyên.', en: 'Rule note reworded: students can appeal any result a tutor recorded. Existing rows stay the same.' }
    ],
    templates: [
      { key: 'LESSON_AUTO_DONE', kind: 'CHANGED', vi: 'Thư buổi tự hoàn thành chỉ tới nút Kháng cáo. Ô admin đã sửa giữ nguyên.', en: 'The auto-completed lesson email now points to the Appeal button. Cells you edited stay the same.' }
    ],
    data: [
      { keys: ['USERS.ho', 'USERS.ten'], label: 'cột họ, tên (8.2.4)', kind: 'ADDED', vi: 'Hai cột công thức ở USERS tự tách họ và tên từ cột name; lưới học viên xếp A-Z theo ten. Tách sai thì gõ đè vào ô ten.', en: 'Two formula columns in USERS split the name into family and given name; the student grid sorts by given name. If a split is wrong, type over the ten cell.' }
    ]
  },
  { version: '8.2.5', date: '01/01/2027',
    users: [
      { vi: 'Nội dung chuyển khoản là số điện thoại hoặc số WhatsApp. Mã TP hiện sau khi gửi ảnh chuyển khoản gọi là mã đăng ký, trên web và trong email.', en: 'The transfer reference is now your phone or WhatsApp number. The TP code shown after you send the payment screenshot is called the registration code, on the website and in emails.' },
      { vi: 'Ô số điện thoại có danh sách mã nước và mục Line, Zalo ID. Số Việt Nam có link Zalo, số nước khác có link WhatsApp trong tab USERS.', en: 'The phone field has a country code list and a Line, Zalo ID choice. Vietnamese numbers get a Zalo link, other countries a WhatsApp link in the USERS tab.' },
      { vi: 'Hộp huỷ buổi của admin chỉ nói đúng hậu quả của buổi đó. Hạn huỷ qua khi hộp đang mở thì chưa huỷ gì và hỏi lại.', en: 'The admin cancel box now states only what will happen to that lesson. If the deadline passes while it is open, nothing is cancelled and you are asked again.' },
      { vi: 'Trang Báo cáo gọn hơn: mỗi tutor một lần, tutor không có buổi gom một dòng. Cột ai quyết theo ngôn ngữ đang chọn. Trang tutor chào bằng tên gọi.', en: 'The report page is shorter: each tutor appears once, and tutors with no lessons share one line. Who decided follows your language. The tutor page greets by first name.' },
      { vi: 'Màn cảm ứng rộng từ 900px trở lên dùng lưới giờ kiểu điện thoại để chạm dễ hơn.', en: 'Touch screens 900px wide and up use the phone style hour grid so it is easier to tap.' },
      { vi: 'Sau giờ bắt đầu buổi, yêu cầu huỷ của tutor không giao được cho tutor khác: chỉ còn huỷ buổi hoặc từ chối.', en: 'Once a lesson has started, a tutor cancellation can no longer be handed to another tutor: you can only cancel the lesson or decline.' },
      { vi: 'Khoản thu ghi theo giá lúc học viên gửi đơn, không theo giá lúc duyệt.', en: 'The payment is recorded at the price shown when the student registered, not the price when you approve.' },
      { vi: 'Dòng buổi chép trùng không còn hiện ở trang học viên và tutor. Admin vẫn thấy.', en: 'Pasted duplicate lessons no longer show on student or tutor pages. Admins still see them.' },
      { vi: 'Thư link đăng nhập gửi sau khi hệ thống ghi xong, người khác không phải chờ. Ảnh QR chuyển khoản mới hiện sau tối đa 30 phút.', en: 'Login link emails are sent after the data is saved, so others don\'t wait. A new transfer QR image shows within 30 minutes at most.' },
      { vi: 'Tab STUDENT_PACKAGES tô đỏ theo cột comp_pending_days; BOOKINGS bỏ màu vàng Vắng học viên. Sửa EXPIRY_NOTICE_DAYS thì màu vàng sắp hết hạn đổi ngay.', en: 'STUDENT_PACKAGES turns red from the comp_pending_days column, and BOOKINGS no longer highlights student no-shows. Changing EXPIRY_NOTICE_DAYS updates the expiry highlight at once.' },
      { vi: 'Hệ thống chỉ gửi thư bằng Gmail và MailApp của Google; đường gửi qua dịch vụ ngoài đã gỡ.', en: 'Email is sent only with Google\'s Gmail and MailApp; the outside mail service option has been removed.' }
    ],
    config: [
      { key: 'MAIL_FROM_ADDRESS', kind: 'REMOVED', vi: 'Không còn dùng. Menu 1 xoá dòng này.', en: 'No longer used. Menu 1 deletes this row.' },
      { key: 'MAIL_DAILY_CAP', kind: 'REMOVED', vi: 'Không còn dùng. Menu 1 xoá dòng này.', en: 'No longer used. Menu 1 deletes this row.' }
    ],
    content: [
      { keys: NEW_KEYS_825_, label: 'chữ mới 8.2.5', kind: 'ADDED', vi: 'Danh sách mã nước, câu hộp huỷ theo từng trường hợp, trang Báo cáo, tên thông báo sửa tay BOOKINGS.', en: 'Country code list, cancel box sentences for each case, report page, and the name of the hand edit notification.' },
      { keys: ['ad.rp_chart', 's.me_phone', 's.me_phone_ph'], label: 'chữ không còn dùng (8.2.5)', kind: 'RENAMED', vi: 'Biểu đồ cũ và nhãn số điện thoại cũ đã bỏ khỏi code. Dòng đã có trong CONTENT để nguyên.', en: 'The old chart and old phone labels were removed from the code. Rows already in CONTENT are left as they are.' },
      { key: 'h.bank_note', kind: 'CHANGED', vi: 'Nội dung chuyển khoản là số điện thoại hoặc số WhatsApp. Menu 1 thay cả ô bạn đã sửa, chữ cũ lưu ở ACTIVITY_LOG.', en: 'The transfer reference is the phone or WhatsApp number. Menu 1 replaces this cell even if you edited it; your old text is kept in ACTIVITY_LOG.' },
      { key: 'h.done_code', kind: 'CHANGED', vi: 'Gọi mã TP là mã đăng ký (trang đăng ký). Menu 1 thay cả ô bạn đã sửa, chữ cũ lưu ở ACTIVITY_LOG.', en: 'The TP code is called the registration code (sign-up page). Menu 1 replaces this cell even if you edited it; your old text is kept in ACTIVITY_LOG.' },
      { key: 's.renew_done_code', kind: 'CHANGED', vi: 'Gọi mã TP là mã đăng ký (gia hạn). Menu 1 thay cả ô bạn đã sửa, chữ cũ lưu ở ACTIVITY_LOG.', en: 'The TP code is called the registration code (renewal). Menu 1 replaces this cell even if you edited it; your old text is kept in ACTIVITY_LOG.' },
      { key: 'h.f_phone', kind: 'CHANGED', vi: 'Nhãn ô số điện thoại hoặc WhatsApp. Ô bạn đã sửa được giữ.', en: 'Label of the phone or WhatsApp field. Cells you edited are kept.' },
      { key: 'h.f_phone_ph', kind: 'CHANGED', vi: 'Gợi ý trong ô số. Ô bạn đã sửa được giữ.', en: 'Placeholder of the number field. Cells you edited are kept.' },
      { key: 'h.f_phone_hint', kind: 'CHANGED', vi: 'Hướng dẫn chọn mã nước. Ô bạn đã sửa được giữ.', en: 'Country code hint. Cells you edited are kept.' },
      { key: 'ad.cancel_note', kind: 'CHANGED', vi: 'Câu chung trong hộp huỷ buổi, không còn chữ kỹ thuật. Ô bạn đã sửa được giữ.', en: 'General sentence in the cancel box, without technical names. Cells you edited are kept.' },
      { key: 'ad.rp_counts', kind: 'CHANGED', vi: 'Dòng số ở trang Báo cáo. Ô bạn đã sửa được giữ.', en: 'Counts line on the report page. Cells you edited are kept.' },
      { key: 'ad.act.TEMPLATE_DEDUPE_TEXT', kind: 'CHANGED', vi: 'Tên dòng nhật ký lưu chữ cũ trước khi ghi đè. Ô bạn đã sửa được giữ.', en: 'Name of the log entry that saves old text before it is overwritten. Cells you edited are kept.' }
    ],
    templates: [
      { key: 'REG_RECEIVED', kind: 'CHANGED', vi: 'Mã TP gọi là mã đăng ký. Menu 1 thay cả nội dung bạn đã sửa, chữ cũ lưu ở ACTIVITY_LOG.', en: 'The TP code is called the registration code. Menu 1 replaces the body even if you edited it; your old text is kept in ACTIVITY_LOG.' },
      { key: 'ADMIN_NEW_REG', kind: 'CHANGED', vi: 'Mã chuyển khoản đổi thành mã đăng ký. Menu 1 thay cả nội dung bạn đã sửa, chữ cũ lưu ở ACTIVITY_LOG.', en: 'Transfer reference is now registration code. Menu 1 replaces the body even if you edited it; your old text is kept in ACTIVITY_LOG.' }
    ],
    notify: [
      { key: 'BOOKING_SHEET_EDIT', kind: 'ADDED', vi: 'Cần xử lý, vào email tổng hợp: có người sửa tay cột ảnh hưởng lương ở BOOKINGS.', en: 'Needs action, in the summary email: someone edited pay-related cells in BOOKINGS by hand.' }
    ],
    data: [
      { key: 'REGISTRATIONS.price_vnd', kind: 'ADDED', vi: 'Giá gói lúc gửi đơn, dùng khi duyệt. Đơn cũ để trống hoặc đơn bị đổi gói thì theo giá hiện tại.', en: 'Package price when the form was sent, used on approval. Older forms, or forms whose package was changed, use the current price.' },
      { key: 'STUDENT_PACKAGES.comp_pending_days', kind: 'ADDED', vi: 'Ngày bù của gói đã hết hạn đang chờ bạn quyết. Không vào hạn gói. Menu 1 điền một lần từ thông báo chưa đọc.', en: 'Extra days for ended packages waiting for your decision. Not part of the end date. Menu 1 fills it once from unread notices.' }
    ],
    admin: [
      { vi: 'Dán code và appsscript.json, chạy menu 1, rồi triển khai phiên bản web mới. Menu 1 thay chữ chuyển khoản và mã đăng ký kể cả ô bạn đã sửa; đọc dòng báo để xem ô nào.', en: 'Paste the code and appsscript.json, run menu 1, then deploy a new web version. Menu 1 replaces the transfer and registration code texts even in cells you edited; check its report to see which.' },
      { vi: 'Xem ô đỏ ở STUDENT_PACKAGES: cộng ở comp_days_admin, hoặc xoá ô comp_pending_days nếu không bù.', en: 'Check the red rows in STUDENT_PACKAGES: add days in comp_days_admin, or clear comp_pending_days to give none.' }
    ]
  },
  { version: '8.2.6', date: '02/01/2027',
    users: [
      { vi: 'Trang chủ hiện gói và giá ngay khi mở, chỉ khung chuyển khoản tải thêm một chút.', en: 'The home page shows packages and prices as soon as it opens; only the bank transfer box loads a moment later.' },
      { vi: 'Trang học viên và tutor nhẹ hơn vì không còn tải mã trang quản trị. Admin đăng nhập từ trang khác thì trang quản trị tải thêm một lần.', en: 'Student and tutor pages are lighter because they no longer load the admin page code. An admin signing in from another page loads it once.' },
      { vi: 'Lịch giờ trống và phiên đăng nhập được nhớ lâu hơn nên trang mở nhanh hơn. Đặt, huỷ, mở giờ, khoá tài khoản, thoát và sửa tay vẫn có hiệu lực ngay.', en: 'Open times and sign-in sessions are remembered longer, so pages open faster. Bookings, cancellations, new availability, locked accounts, sign-outs and hand edits still apply at once.' },
      { vi: 'Hệ thống tự tìm thư bị trả về mỗi ngày và báo admin địa chỉ hỏng. Chỉ đọc tiêu đề của thư báo lỗi.', en: 'Every day the system looks for bounced emails and tells the admin which address failed. It only reads the headers of the bounce messages.' }
    ],
    config: [
      { key: 'BOUNCE_CHECK', kind: 'ADDED', value: 'true', vi: 'TRUE = mỗi ngày tìm thư bị trả về và báo admin. FALSE = tắt.', en: 'TRUE = look for bounced emails every day and tell the admin. FALSE = off.' },
      { key: 'SESSION_CACHE_SECONDS', kind: 'CHANGED', value: '900', vi: 'Mặc định từ 120 lên 900 giây. Menu 1 đổi một lần nếu ô còn 120.', en: 'Default raised from 120 to 900 seconds. Setup changes it once if the cell still says 120.' },
      { key: 'SLOT_CACHE_SECONDS', kind: 'CHANGED', value: '300', vi: 'Mặc định từ 60 lên 300 giây. Menu 1 đổi một lần nếu ô còn 60.', en: 'Default raised from 60 to 300 seconds. Setup changes it once if the cell still says 60.' }
    ],
    content: [
      { key: 'ad.ev.MAIL_BOUNCED', kind: 'ADDED', vi: 'Tên thông báo thư bị trả về.', en: 'Name of the bounced email notification.' }
    ],
    notify: [
      { key: 'MAIL_BOUNCED', kind: 'ADDED', vi: 'Cần xử lý, vào email tổng hợp: có địa chỉ người nhận bị trả thư.', en: 'Needs action, in the summary email: an email to a recipient bounced.' }
    ],
    admin: [
      { vi: 'Dán code và appsscript.json, rồi cấp lại quyền NGAY trong trình soạn (chạy menu 1, đồng ý quyền đọc thư Gmail) TRƯỚC khi rời máy: chưa cấp quyền thì job tự động ngừng chạy. Sau đó triển khai phiên bản web mới.', en: 'Paste the code and appsscript.json, then authorize AT ONCE (run menu 1 and accept the Gmail read permission) BEFORE you leave the computer: until you do, the automatic jobs stop running. Then deploy a new web version.' },
      { vi: 'Chạy menu Đo tốc độ trước khi dán và sau khi dán để so sánh.', en: 'Run the speed test menu before and after pasting to compare.' }
    ]
  },
  { version: '8.2.7', date: '02/01/2027',
    users: [
      { vi: 'Giờ rảnh trên điện thoại và máy tính bảng xếp đều hơn: mỗi hàng bắt đầu ở giờ chẵn, không còn hàng lẻ; bấm vào ngày để xem hay ẩn các khung giờ của ngày đó, có mũi tên chỉ trạng thái.', en: 'Availability on phones and tablets lines up better: every row starts on the hour with no odd row left over, and you can tap a day to show or hide its times.' },
      { vi: 'Thư chào mừng khi duyệt đăng ký được gửi sau khi dữ liệu đã lưu, người khác không phải chờ thư.', en: 'The welcome email for an approved sign-up is now sent after the data is saved, so nobody else waits for it.' },
      { vi: 'Thứ viết ngắn ở mọi trang là Mon, Tue, Wed, Thu, Fri, Sat, Sun ở cả hai ngôn ngữ, thay cho T2 đến CN.', en: 'Short weekday names now read Mon, Tue, Wed, Thu, Fri, Sat, Sun in both languages, replacing T2 to CN.' }
    ],
    content: [
      { key: 'a.dow_short', kind: 'CHANGED', vi: 'Tên thứ viết ngắn bản tiếng Việt: Mon đến Sun. Ô admin đã sửa thì giữ nguyên.', en: 'Short weekday names on the Vietnamese pages: Mon to Sun. Edited cells are kept.' }
    ],
    data: [
      { vi: 'Chuyển hệ thống giữ ngày cộng tay, ngày bù đang chờ và ngày bù đã chuyển sang gói sau. Bước Chuẩn bị chuyển ghi thêm vào tab META.', en: 'Moving to a new system now keeps manual extra days, pending make-up days and days moved to the next package. The prepare step adds rows to the META tab.' }
    ],
    admin: [
      { vi: 'Dán code, chạy menu 1, rồi triển khai phiên bản web mới.', en: 'Paste the code, run menu 1, then deploy a new web version.' },
      { vi: 'Trước khi chuyển hệ thống: dán bản này vào CẢ hệ thống cũ, rồi mới chạy Chuẩn bị chuyển.', en: 'Before moving to a new system: paste this version into the OLD system too, then run the prepare step.' }
    ]
  }
];

var RELEASE_LOG_MAX_ROWS_ = 600;   // 8.2.6: nâng từ 560 (ghi chú và việc đo của 8.2.6 làm ca đo I171 vượt). 8.2.2: nâng từ 500 (phần ghép chữ tiếng Anh và mã dòng: ca đo của I171 vượt 500). 8.2.0 (D16): nâng từ 420. Đo thật: nâng từ 8.1.4 ghi 356 dòng, thêm 120 ô chữ phải thêm lại (I187) gần 480; chừa ít chỗ cho giao diện
/** Khoá chữ được ghi chú theo nhóm (mục có keys): số đo của menu 1 gộp thành một dòng. */
function releaseGroupedKeys_(refreshed, group) {
  var out = {};   // refreshed = true: nhóm chữ đổi hàng loạt (mục có refresh), dùng gộp số đo "ô chữ đã nâng"; không ảnh hưởng nhóm của dòng thêm mới
  RELEASE_NOTES_.forEach(function (n) { (n[group || 'content'] || []).forEach(function (x) { if (!!x.refresh === !!refreshed) (x.keys || []).forEach(function (k) { out[k] = x.label; }); }); });
  return out;
}

/** Nhóm trong RELEASE_NOTES_: [tên nhóm, mã kind trong RELEASE_LOG, nhãn tiếng Việt, nhãn tiếng Anh]. */
var RELEASE_GROUPS_ = [
  ['users', 'NOTE_USERS', 'Người dùng thấy', 'What users see'], ['config', 'NOTE_CONFIG', 'Khoá CONFIG', 'CONFIG keys'], ['content', 'NOTE_CONTENT', 'Chữ web (CONTENT)', 'Web text (CONTENT)'],
  ['templates', 'NOTE_TEMPLATE', 'Mẫu email (EMAIL_TEMPLATES)', 'Email templates (EMAIL_TEMPLATES)'], ['notify', 'NOTE_NOTIFY', 'Luật thông báo (NOTIFY_RULES)', 'Notification rules (NOTIFY_RULES)'],
  ['data', 'NOTE_DATA', 'Dữ liệu và cấu trúc', 'Data and structure'], ['admin', 'NOTE_ADMIN', 'Việc admin cần làm', 'What the admin must do']
];
var RELEASE_KIND_VI_ = { ADDED: 'mới', CHANGED: 'chữ gốc đổi', REMOVED: 'bỏ', RENAMED: 'đổi tên' };
var RELEASE_KIND_EN_ = { ADDED: 'new', CHANGED: 'default changed', REMOVED: 'removed', RENAMED: 'renamed' };

/** Hàm thuần: các bản trong RELEASE_NOTES_ lớn hơn `prev` (trống hoặc không rõ: tất cả) và không lớn hơn `cur`. */
function releaseNotesBetween_(prev, cur, notes) {
  notes = notes || RELEASE_NOTES_;
  return notes.filter(function (n) { return (!prev || cmpVersion_(n.version, prev) > 0) && cmpVersion_(n.version, cur) <= 0; });
}

/** Hàm thuần: ghi chú CONFIG cho khoá vừa thêm: "Mới ở <bản>: ...". Khoá chưa có trong RELEASE_NOTES_ thì ghi chú chung. Không bao giờ trống. */
function releaseConfigNote_(key, cur, notes) {
  notes = notes || RELEASE_NOTES_;
  for (var i = notes.length - 1; i >= 0; i--) {
    var hit = (notes[i].config || []).filter(function (c) { return c.key === key && (c.kind === 'ADDED' || c.kind === 'RENAMED'); })[0];
    if (hit) return 'Mới ở ' + notes[i].version + ': ' + hit.vi;
  }
  return 'Mới ở ' + cur + ': khoá thêm khi cập nhật, chưa có mô tả (xem tab RELEASE_LOG).';
}

/**
 * Hàm thuần: ghi chú tĩnh → danh sách mục { kind, item, vi, en }, mỗi gạch đầu dòng một mục.
 * item = "<bản>" hoặc "<bản> · <khoá>".
 */
function releaseNoteItems_(list) {
  var out = [];
  list.forEach(function (n) {
    RELEASE_GROUPS_.forEach(function (g) {
      (n[g[0]] || []).forEach(function (x) {
        var def = x.kind === 'ADDED' && g[0] === 'config';
        var tag = x.kind ? ' [' + (RELEASE_KIND_VI_[x.kind] || x.kind) + (def ? ', mặc định ' + (x.value === '' ? 'trống' : '"' + x.value + '"') : '') + ']' : '';
        var tagEn = x.kind ? ' [' + (RELEASE_KIND_EN_[x.kind] || x.kind) + (def ? ', default ' + (x.value === '' ? 'empty' : '"' + x.value + '"') : '') + ']' : '';
        out.push({ kind: g[1], item: n.version + (x.keys ? ' · ' + x.label + ' (' + x.keys.length + ')' : x.key ? ' · ' + x.key : ''), vi: x.vi + tag, en: x.en + tagEn });
      });
    });
  });
  return out;
}

// ── Đo những gì lượt menu 1 này thực sự làm (setupCore_ gọi upgradeAdd_ ở từng chỗ ghi) ──
// Soát X2 (FIX B): số đo được GHI BỀN từng bước (releasePersist_, theo phiên bản đích) để menu 1 bị cắt giữa chừng (khoá bận, hết giờ, Google ngắt) không làm
// mất những gì lượt đó đã làm: lượt sau không còn gì để đo vì dữ liệu đã đổi rồi. Nạp lại ở upgradeStart_, gộp không trùng (kind, item, chữ).
var UPGRADE_RUN_ = null;
var RELEASE_SUMMARY_LINES_ = [];
/** Loại số đo là TRẠNG THÁI (đo lại mỗi lượt), không phải việc đã làm: không lưu bền giữa các lượt. */
var RELEASE_STATE_KINDS_ = ['CONFIG_UNKNOWN', 'CONFIG_KEY_TWIN'];
function releaseMigProps_() { try { return Object.keys(props_().getProperties()).filter(function (k) { return /^MIG_/.test(k); }); } catch (e) { return []; } }
/** Khoá bỏ trùng của một mục đo. Gộp key, cắt khoá CONFIG: MỘT mục cho mỗi key dù lượt chạy lại tính chữ khác (lượt trước đã sửa tab nên báo cáo lượt sau ít chi tiết hơn). */
function releaseItemKey_(x) { return x.kind + '\u0001' + x.item + (RELEASE_ONCE_KINDS_.indexOf(x.kind) === -1 ? '\u0001' + x.vi : ''); }
var RELEASE_ONCE_KINDS_ = ['DUP_MERGED', 'DUP_ACTIVE', 'DUP_SKIPPED', 'CONFIG_KEY_TRIMMED', 'CONFIG_KEY_TWIN', 'TEXT_FORCED'];
/**
 * Đầu setupCore_, TRƯỚC khi tạo tab: nhớ đây là file mới tinh (chưa có CONFIG) hay file đã có dữ liệu. File mới không có tóm tắt cập nhật.
 * Nạp số đo của các lượt trước chưa ghi nhận được phiên bản (cùng phiên bản đích). Bản ghi của phiên bản đích KHÁC không bao giờ lẫn vào:
 * chưa niêm phong thì bỏ; đã niêm phong (phiên bản đó đã ghi nhận nhưng giao dở) thì giao nốt rồi mới bỏ.
 */
function upgradeStart_(ss) {
  var fresh = !ss.getSheetByName('CONFIG'), items = [], rec = null, last = null;
  try { last = props_().getProperty('APP_VERSION_LAST'); } catch (e) { }
  try {
    rec = releasePendingRead_();
    if (rec && fresh) { releasePendingClear_(true); rec = null; }
    else if (rec && rec.target !== APP.VERSION) {
      if (rec.sealed) {
        // Giao nốt (cố gắng) tóm tắt của bản trước rồi bỏ: đường nào vẫn dở thì KHÔNG biến mất im lặng, báo admin một thông báo trung thực (soát X2 L3).
        var fin = false, leg = rec.legs || {};
        try { fin = releaseLegs_(rec, true, true).finished; } catch (e) { Logger.log('Giao nốt tóm tắt bản ' + rec.target + ' lỗi: ' + e.message); }
        if (!fin) {
          var left = ['act', 'log', 'notif', 'mail', 'mlog'].filter(function (k) { return leg[k] === 0 || leg[k] === 4; }).map(function (k) { return RELEASE_LEG_NAME_[k]; }).join(', ') || 'không rõ đường nào (xem tab RELEASE_LOG)';
          releaseNotice_(rec.target, 'Tóm tắt cập nhật bản ' + rec.target + ' chưa giao đủ trước khi nâng lên bản ' + APP.VERSION + ' (còn dở: ' + left + '). Bản ghi tạm đã bỏ; đọc ghi chú phát hành ở menu "Phát hành: xem thay đổi của bản này" và tab RELEASE_LOG.',
            'The update summary of version ' + rec.target + ' was not fully delivered before upgrading to ' + APP.VERSION + ' (left: ' + left + '). The temporary record was dropped; read the release notes from the menu and the RELEASE_LOG tab.');
        }
      }
      releasePendingClear_(true); rec = null;
    } else if (rec && !rec.sealed && last === APP.VERSION) { releasePendingClear_(true); rec = null;   // bản ghi chưa niêm phong còn sót (lần giao không bền): phiên bản đã ghi nhận xong, bỏ (soát X2 L4)
    } else if (rec && rec.sealed && last !== APP.VERSION) rec.sealed = false;   // không khớp dấu phiên bản (ai đó xoá hoặc đặt lại): coi như chưa niêm phong, giữ số đo
    if (rec && !rec.sealed) items = rec.items.filter(function (x) { return RELEASE_STATE_KINDS_.indexOf(x.kind) === -1; });   // trạng thái (khoá lạ, khoá trùng): lượt này đo lại
  } catch (e) { rec = null; items = []; }
  UPGRADE_RUN_ = { fresh: fresh, items: items, seen: {}, dirty: false, rec: rec, last: last, carried: items.length,
    migBefore: (rec && rec.mig0) || releaseMigProps_(), writes: 0 };
  items.forEach(function (x) { UPGRADE_RUN_.seen[releaseItemKey_(x)] = true; });
  RELEASE_SUMMARY_LINES_ = [];
}
function upgradeAdd_(kind, item, vi, en) {
  var R = UPGRADE_RUN_; if (!R) return;
  var x = { kind: kind, item: String(item), vi: String(vi || ''), en: String(en || vi || '') }, k = releaseItemKey_(x);
  if (R.seen[k]) return;   // cùng một việc đo hai lần (lượt trước bị cắt rồi lượt này đo lại): chỉ một dòng
  R.seen[k] = true; R.items.push(x); R.dirty = true;
}
/** Bước chuyển dữ liệu mới chạy (Script Property MIG_* chưa có lúc bắt đầu LẦN NÂNG CẤP này, kể cả các lượt bị cắt trước đó). Gọi lại an toàn. */
function releaseMigMeasure_() {
  var R = UPGRADE_RUN_; if (!R || R.fresh) return;
  var before = R.migBefore || [];
  releaseMigProps_().filter(function (k) { return before.indexOf(k) === -1; }).forEach(function (k) {
    var st = (typeof MIGRATION_STEPS_ !== 'undefined' ? MIGRATION_STEPS_ : []).filter(function (m) { return m.id === k; })[0];
    upgradeAdd_('MIGRATION', k, 'Bước chuyển dữ liệu ' + k + ' chạy lần đầu' + (st ? ': ' + st.label : ''), 'Data migration ' + k + ' ran for the first time' + (st ? ': ' + st.label : ''));
  });
}
/**
 * Ghi bền số đo của lượt này (một lệnh ghi Script Properties; không ghi nếu không có gì mới, trừ force). Gọi cuối mỗi bước của setupCore_ và TRƯỚC khi
 * ghi những thay đổi mà lượt sau sẽ không đo lại được (ghi trước khi làm). Không làm gì với file mới tinh, và khi phiên bản đã được niêm phong ở lượt trước.
 * Lỗi ghi chỉ ghi log, không làm hỏng menu 1.
 */
function releasePersist_(force) {
  var R = UPGRADE_RUN_;
  if (!R || R.fresh || R.last === APP.VERSION || (!R.dirty && !force)) return false;
  try {
    releaseMigMeasure_();
    var rec = R.rec && !R.rec.sealed ? R.rec : releaseEmptyRecord_();
    rec.sealed = false; rec.mig0 = R.migBefore; rec.carried = R.carried;
    rec.items = R.items.filter(function (x) { return RELEASE_STATE_KINDS_.indexOf(x.kind) === -1; });
    releasePendingWrite_(rec); R.rec = rec; R.dirty = false; R.writes++;
    return true;
  } catch (e) { try { Logger.log('Không lưu được số đo cập nhật: ' + e.message); } catch (x) { } return false; }
}
/** Tên cũ (soát R1): lưu số đo khi sao lưu hỏng. Nay là một lần ghi bền như mọi bước khác. */
function releasePendingSave_() { return releasePersist_(true); }
/** Khoá CONFIG lạ: có trong tab mà code không còn dùng. Chỉ báo, không bao giờ xoá. Trả danh sách khoá. */
function upgradeUnknownConfig_(rows) {
  var out = [];
  rows.forEach(function (r) {
    var k = cfgKeyNorm_(r.key);
    if (!k || k in DEFAULTS_) return;
    var dep = /^Không dùng từ/.test(String(r.note || ''));
    upgradeAdd_('CONFIG_UNKNOWN', k, 'Khoá "' + k + '" có trong CONFIG nhưng code không dùng' + (dep ? ' (cột note đã ghi không dùng nữa)' : ' (khoá bạn tự thêm hoặc khoá đã bỏ)') + '; giá trị giữ nguyên, hệ thống không xoá.',
      'Key "' + k + '" is in CONFIG, but nothing uses it' + (dep ? ' (the note column already says it is unused)' : ' (a key you added or one that was removed)') + '. We\'ve kept its value and will never delete it.');
    out.push(k);
  });
  return out;
}

function releaseItems_(items, kind) { return items.filter(function (x) { return x.kind === kind; }).map(function (x) { return x.item; }); }
function releaseShort_(list, max) { max = max || 8; return list.slice(0, max).join(', ') + (list.length > max ? ' (+' + (list.length - max) + ')' : ''); }

/**
 * Hàm thuần: bản tóm tắt. Trả { notes (các bản), items (ghi chú tĩnh rồi số đo), noteItems, measured, menuLines, admin (việc cần làm, bỏ trùng) }.
 * prev trống: tất cả ghi chú. Dòng cho menu 1 gọn: số lượng cùng các mục quan trọng, trỏ tới tab RELEASE_LOG.
 */
function releaseBuildSummary_(prev, cur, curDate, measured, notes, opts) {
  opts = opts || {};
  var list = releaseNotesBetween_(prev, cur, notes), nItems = releaseNoteItems_(list), m = measured || [], all = nItems.concat(m);
  var admin = [], seen = {};
  // Việc của bản MỚI NHẤT lên đầu (bản cũ hơn xuống dưới): menu 1 chỉ hiện vài việc đầu.
  list.slice().reverse().forEach(function (n) { (n.admin || []).forEach(function (a) { if (!seen[a.vi]) { seen[a.vi] = true; admin.push(a); } }); });
  var lines = ['CẬP NHẬT PHIÊN BẢN ' + (prev || 'cũ') + ' → ' + cur + (curDate ? ' (' + curDate + ')' : '') + ': đầy đủ ở tab RELEASE_LOG (' + all.length + ' dòng) và trong email gửi ADMIN_EMAIL.'];
  if (list.length) lines.push('Thay đổi theo bản: ' + list.map(function (n) { return n.version + ' (' + n.date + ')'; }).join(', ') + '.');
  var did = [], add = function (label, kind) { var l = releaseItems_(m, kind); if (l.length) did.push(label + ' ' + l.length + ': ' + releaseShort_(l)); };
  add('thêm khoá CONFIG', 'CONFIG_ADDED'); add('chép khoá CONFIG đổi tên', 'CONFIG_RENAMED'); add('thêm tab', 'TAB_ADDED'); add('thêm cột', 'COLUMN_ADDED');
  add('thêm dòng chữ web', 'CONTENT_ADDED'); add('làm mới ô chữ web chưa sửa', 'CONTENT_REFRESHED'); add('thêm mẫu email', 'TEMPLATE_ADDED'); add('nâng mẫu email', 'TEMPLATE_UPGRADED');
  add('thêm luật thông báo', 'NOTIFY_RULE_ADDED'); add('gộp key trùng', 'DUP_MERGED'); add('chạy bước chuyển dữ liệu', 'MIGRATION'); add('điền dữ liệu', 'DATA_FILLED');
  add('cắt dấu cách thừa ở khoá CONFIG', 'CONFIG_KEY_TRIMMED');
  // Số đo cộng cả các lượt menu 1 bị ngắt trước đó (opts.carried mục): câu "không phải thêm" chỉ nói khi đúng cho CẢ đợt cập nhật, và không bao giờ khi có mục đo không lưu hết (opts.truncated).
  var scope = opts.carried ? 'Cả đợt cập nhật này (kể cả ' + opts.carried + ' mục của lượt menu 1 bị ngắt trước đó)' : 'Lượt chạy này';
  if (did.length) lines.push(scope + ' đã (đo thật): ' + did.join('; ') + '.');
  else if (!opts.truncated) lines.push(scope + ' không phải thêm khoá, cột, tab hay dòng chữ nào.');
  var kept = releaseItems_(m, 'CONTENT_KEPT');
  if (kept.length) lines.push('GIỮ chữ bạn đã sửa dù chữ gốc đã đổi (' + kept.length + ' ô): ' + releaseShort_(kept) + '. Chữ gốc mới ở cột default_vi, default_en của tab CONTENT.');
  var forced = releaseItems_(m, 'TEXT_FORCED');
  if (forced.length) lines.push('CHÚ Ý: đã thay ' + forced.length + ' ô chữ bạn đã sửa bằng chữ mới, chữ cũ lưu đủ ở ACTIVITY_LOG (TEMPLATE_DEDUPE_TEXT): ' + releaseShort_(forced) + '.');
  var unk = releaseItems_(m, 'CONFIG_UNKNOWN');
  if (unk.length) lines.push('Khoá CONFIG lạ (không xoá, chỉ báo): ' + releaseShort_(unk) + '.');
  var dact = releaseItems_(m, 'DUP_ACTIVE'), dskip = releaseItems_(m, 'DUP_SKIPPED');
  if (dact.length) lines.push('CHÚ Ý: ' + dact.length + ' mẫu email có các dòng trùng key nói KHÁC NHAU về ô active, đã giữ trạng thái của dòng cuối (đúng như đang gửi): ' + releaseShort_(dact) + '. Đọc dòng "CHÚ Ý QUAN TRỌNG" của từng mẫu và kiểm lại ô active.');
  if (dskip.length) lines.push('CẢNH BÁO: ' + dskip.length + ' key trùng CHƯA gộp vì sao lưu trước cập nhật hỏng: ' + releaseShort_(dskip) + '.');
  var twin = releaseItems_(m, 'CONFIG_KEY_TWIN');
  if (twin.length) lines.push('CẢNH BÁO: ' + twin.length + ' khoá CONFIG có hai dòng chỉ khác nhau ở dấu cách hoặc ký tự vô hình (không xoá, không đoán): ' + releaseShort_(twin) + '. Dòng đang có hiệu lực được nêu ở dòng cảnh báo riêng của menu 1 và ở menu 2 (thường là dòng CUỐI); xoá dòng thừa hoặc chép giá trị đúng sang dòng đang có hiệu lực.' + (m.some(function (x) { return x.kind === 'CONFIG_KEY_TWIN' && / CHÚ Ý: /.test(x.vi); }) ? ' CHÚ Ý: có khoá mà giá trị bạn nhập nhiều khả năng KHÔNG được dùng (dòng đang có hiệu lực mang giá trị mặc định hoặc trống): đọc chi tiết và cách sửa tay ở tab RELEASE_LOG.' : ''));
  if (opts.truncated) { var tr = m.filter(function (x) { return x.kind === 'MEASURED_TRUNCATED'; })[0]; lines.push(tr ? tr.vi : 'CẢNH BÁO: một phần số đo không lưu hết được.'); }
  if (admin.length) { lines.push('VIỆC ADMIN CẦN LÀM:'); admin.slice(0, 6).forEach(function (a, i) { lines.push('  ' + (i + 1) + '. ' + a.vi); }); if (admin.length > 6) lines.push('  (còn ' + (admin.length - 6) + ' việc nữa, xem tab RELEASE_LOG)'); }
  return { notes: list, items: all, noteItems: nItems, measured: m, menuLines: lines, admin: admin };
}

var RELEASE_MEASURED_LABEL_ = {
  CONFIG_ADDED: ['Khoá CONFIG thêm', 'CONFIG keys added'], CONFIG_RENAMED: ['Khoá CONFIG chép từ tên cũ', 'CONFIG keys copied from the old name'], CONFIG_UNKNOWN: ['Khoá CONFIG lạ (giữ nguyên, không xoá)', 'Unknown CONFIG keys (kept, never deleted)'],
  TAB_ADDED: ['Tab thêm', 'Tabs added'], COLUMN_ADDED: ['Cột thêm', 'Columns added'], CONTENT_ADDED: ['Dòng chữ web thêm', 'Web text rows added'],
  CONTENT_REFRESHED: ['Ô chữ web chưa sửa, đã nâng lên chữ gốc mới', 'Unedited web text cells upgraded to the new default'], CONTENT_KEPT: ['Ô chữ web bạn đã sửa, GIỮ dù chữ gốc đổi', 'Web text cells you edited, KEPT although the default changed'],
  TEMPLATE_ADDED: ['Mẫu email thêm', 'Email templates added'], TEMPLATE_UPGRADED: ['Mẫu email nâng lên chữ gốc mới', 'Email templates upgraded to the new default'], NOTIFY_RULE_ADDED: ['Luật thông báo thêm', 'Notification rules added'],
  DUP_MERGED: ['Key trùng đã gộp', 'Duplicate keys merged'], TEXT_FORCED: ['Ô chữ bạn đã sửa được thay bằng chữ mới (chữ cũ lưu ở ACTIVITY_LOG)', 'Cells you had edited, replaced with the new text (old text kept in ACTIVITY_LOG)'],
  CONFIG_KEY_TRIMMED: ['Khoá CONFIG có dấu cách thừa, đã cắt gọn (giá trị giữ nguyên)', 'CONFIG keys with stray whitespace, trimmed (value kept)'],
  CONFIG_KEY_TWIN: ['Khoá CONFIG có hai dòng chỉ khác dấu cách hoặc ký tự vô hình (không xoá, dùng dòng cuối có khoá sạch)', 'CONFIG keys with two rows differing only by whitespace or invisible characters (kept, the last row with a clean key wins)'],
  MEASURED_TRUNCATED: ['Số đo KHÔNG lưu hết được', 'Measured items NOT stored in full'],
  DUP_ACTIVE: ['Mẫu email có ô active mâu thuẫn giữa các dòng trùng (đã giữ trạng thái của dòng cuối, đúng như đang gửi)', 'Email templates whose duplicate rows disagreed about active (kept the last row state, exactly what was being sent)'],
  DUP_SKIPPED: ['Key trùng KHÔNG gộp (sao lưu trước cập nhật hỏng)', 'Duplicate keys NOT merged (pre-upgrade backup failed)'], MIGRATION: ['Bước chuyển dữ liệu chạy', 'Data migrations run'], DATA_FILLED: ['Dữ liệu điền thêm', 'Data filled in']
};

/** Hàm thuần: HTML cho email, một ngôn ngữ ('vi' hoặc 'en'). Chữ được thoát; code dựng danh sách. */
function releaseSummaryHtml_(sum, lang) {
  var en = lang === 'en', out = '';
  sum.notes.forEach(function (n) {
    out += '<h3 style="margin:18px 0 6px;font-size:16px">' + esc_((en ? 'Version ' : 'Bản ') + n.version + ' · ' + n.date) + '</h3>';
    var its = releaseNoteItems_([n]);
    RELEASE_GROUPS_.forEach(function (g) {
      var l = its.filter(function (x) { return x.kind === g[1]; });
      if (!l.length) return;
      out += '<div style="margin:8px 0 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#63635d">' + esc_(en ? g[3] : g[2]) + '</div><ul style="margin:0 0 6px;padding-left:20px">' +
        l.map(function (x) { return '<li style="margin:3px 0">' + (x.item.indexOf(' · ') !== -1 ? '<b>' + esc_(x.item.split(' · ')[1]) + '</b>: ' : '') + esc_(en ? x.en : x.vi) + '</li>'; }).join('') + '</ul>';
    });
  });
  var m = sum.measured;
  out += '<h3 style="margin:22px 0 6px;font-size:16px">' + esc_(en ? 'What this update actually did' : 'Lượt chạy này thực sự đã làm (đo thật)') + '</h3>';
  // Việc cần admin đọc kỹ: nổi bật, mỗi việc một khối, không chôn trong danh sách.
  m.filter(function (x) { return x.kind === 'DUP_ACTIVE' || x.kind === 'DUP_SKIPPED' || x.kind === 'CONFIG_KEY_TWIN' || x.kind === 'MEASURED_TRUNCATED'; }).forEach(function (x) {
    out += '<p style="margin:8px 0;padding:8px 12px;border-left:4px solid #b00020;background:#fff4f4"><b>' + esc_(en ? 'Needs your attention' : 'Cần bạn xem') + ':</b> ' + esc_(en ? x.en : x.vi) + '</p>';
  });
  if (!m.length) out += '<p style="margin:0">' + esc_(en ? 'Nothing to add. All keys, columns, tabs and texts were already in place.' : 'Không phải thêm gì: khoá, cột, tab, chữ đã có sẵn.') + '</p>';
  else {
    var kinds = []; m.forEach(function (x) { if (kinds.indexOf(x.kind) === -1) kinds.push(x.kind); });
    out += '<ul style="margin:0;padding-left:20px">' + kinds.map(function (k) {
      var l = m.filter(function (x) { return x.kind === k; });
      return '<li style="margin:3px 0"><b>' + esc_(RELEASE_MEASURED_LABEL_[k] ? RELEASE_MEASURED_LABEL_[k][en ? 1 : 0] : k) + ' (' + l.length + ')</b>: ' +
        esc_(l.slice(0, 12).map(function (x) { return x.item; }).join(', ') + (l.length > 12 ? ' (+' + (l.length - 12) + ')' : '')) + '</li>';
    }).join('') + '</ul>';
  }
  return out;
}

/** Ghi RELEASE_LOG (chỉ ghi thêm, appendRowsRaw_ theo luật 45). at (không bắt buộc): thời điểm ghi nhận bản tóm tắt (giữ nguyên khi thử lại). Trả số dòng ghi. */
function releaseLogWrite_(prev, cur, items, at) {
  at = at || getNow_();
  var rows = items.slice(0, RELEASE_LOG_MAX_ROWS_).map(function (x) { return { at: at, from_version: prev || '', to_version: cur, kind: x.kind, item: x.item, detail: x.vi }; });
  if (items.length > RELEASE_LOG_MAX_ROWS_) rows.push({ at: at, from_version: prev || '', to_version: cur, kind: 'TRUNCATED', item: String(items.length - RELEASE_LOG_MAX_ROWS_), detail: 'Còn ' + (items.length - RELEASE_LOG_MAX_ROWS_) + ' mục nữa không ghi (quá ' + RELEASE_LOG_MAX_ROWS_ + ' dòng).' });
  return withLock_(function () { return appendRowsRaw_('RELEASE_LOG', rows); });
}

/** Hàm thuần: độ dài UTF-8 (byte) của chữ. Script Properties giới hạn 9 KB mỗi giá trị theo BYTE, chữ Việt có dấu mỗi ký tự 2 đến 3 byte. */
function utf8Len_(str) {
  var s = String(str), n = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { n += 4; i++; } else n += 3;
  }
  return n;
}

// ── Bản ghi giao tóm tắt (soát X2: FIX A, FIX B) ──
// Script Property RELEASE_PENDING = JSON { v, target (phiên bản đích), from, date, at (ms, mốc ghi nhận), who, sealed, mig0, carried, legs, tries, trunc, parts, items }.
//   sealed false: số đo của lượt menu 1 chưa ghi nhận được phiên bản (bị cắt giữa chừng hay sao lưu hỏng); true: phiên bản đã ghi nhận, đang giao.
//   legs: trạng thái từng đường { act: nhật ký RELEASE, log: tab RELEASE_LOG, notif: thông báo, mail: email }: 0 chưa xong, 1 xong, 2 không cần (luật hay mẫu tắt email), 3 bỏ cuộc.
//   tries: số lần LỖI THẬT của từng đường (khoá bận không tính). items: các mục đo; phần quá 8.000 byte chuyển sang RELEASE_PENDING_1, _2, ... (mỗi giá trị một mảng JSON).
//   trunc: số mục đo KHÔNG lưu hết được (quá RELEASE_ITEMS_MAX_ hoặc quá RELEASE_PENDING_MAX_PARTS_ phần): luôn được báo cho admin, không bao giờ im lặng.
/** Cỡ tối đa (byte UTF-8) của MỘT giá trị Script Property của bản ghi: giới hạn thật 9.216 byte (tính cả tên khoá), chừa dư cho sai lệch cách đếm. */
var RELEASE_PENDING_MAX_BYTES_ = 8000;
var RELEASE_PENDING_MAX_PARTS_ = 12;   // soát X2 L2: 12 x 8.000 byte = 96 KB, chừa chỗ cho hàng chờ nhật ký LOGQ_ và các khoá khác trong kho 500 KB
var RELEASE_ITEMS_MAX_ = 400;   // không quá RELEASE_LOG_MAX_ROWS_: quá số này RELEASE_LOG cũng không ghi hết
var RELEASE_MAIL_MAX_TRIES_ = 5;
var RELEASE_LEG_MAX_FAILS_ = 5;
var RELEASE_PARTS_SEEN_ = null;

function releaseEmptyRecord_() {
  return { v: 2, target: APP.VERSION, from: '', date: APP.VERSION_DATE, at: 0, who: '', sealed: false, mig0: null, carried: 0, legs: { act: 0, log: 0, notif: 0, mail: 0, mlog: 1 }, tries: {}, trunc: 0, items: [], mailLog: null };
}
/** Thu một mục cho vừa cap byte (chỉ khi mục đơn lẻ quá lớn): rút ngắn chữ vi, en, item. */
function releaseFitItem_(x, cap) {
  var o = { kind: x.kind, item: x.item, vi: x.vi, en: x.en }, guard = 0;
  while (utf8Len_(JSON.stringify(o)) > cap && guard++ < 60) {
    var f = ['vi', 'en', 'item'].filter(function (c) { return o[c].length > 40; }).sort(function (a, b) { return o[b].length - o[a].length; })[0];
    if (!f) break;
    o[f] = o[f].substring(0, Math.max(40, Math.floor(o[f].length * 0.7)));
  }
  return o;
}
/** Hàm thuần: bản ghi → { RELEASE_PENDING: chữ, RELEASE_PENDING_1: chữ, ... }, mỗi giá trị dưới RELEASE_PENDING_MAX_BYTES_ byte. */
function releasePack_(rec) {
  var cap = RELEASE_PENDING_MAX_BYTES_, trunc = Number(rec.trunc) || 0, items = rec.items;
  var head = function (first, parts, tr) { return JSON.stringify({ v: 2, target: rec.target, from: rec.from, date: rec.date, at: rec.at, who: rec.who, sealed: !!rec.sealed, mig0: rec.mig0, carried: rec.carried, legs: rec.legs, tries: rec.tries, mailLog: rec.mailLog || undefined, trunc: tr, parts: parts, items: first }); };
  var capOf = function (g) { return g === 0 ? cap - utf8Len_(head([], RELEASE_PENDING_MAX_PARTS_, trunc + RELEASE_ITEMS_MAX_ * 2)) - 2 : cap - 2; };
  var groups = [[]], used = 0, g = 0, full = false;
  items.forEach(function (x) {
    if (full) { trunc++; return; }   // hết chỗ: bỏ phần đuôi, đếm vào trunc (báo cho admin)
    var fit = releaseFitItem_(x, Math.max(capOf(g), 300)), b = utf8Len_(JSON.stringify(fit)) + 1;
    if (used + b > capOf(g) && groups[g].length) {
      if (g + 1 >= RELEASE_PENDING_MAX_PARTS_) { full = true; trunc++; return; }
      g++; used = 0; groups.push([]);
    }
    groups[g].push(fit); used += b;
  });
  var out = {}; out.RELEASE_PENDING = head(groups[0], groups.length, trunc);
  for (var i = 1; i < groups.length; i++) out['RELEASE_PENDING_' + i] = JSON.stringify(groups[i]);
  return out;
}
/** Ghi bản ghi bằng MỘT lệnh setProperties (kèm extra, ví dụ dấu phiên bản APP_VERSION_LAST: cùng một lệnh nên không bao giờ có phiên bản đã ghi mà thiếu bản tóm tắt). */
function releasePendingWrite_(rec, extra) {
  var props = props_(), texts = releasePack_(rec), n = Object.keys(texts).length, obj = {};
  Object.keys(texts).forEach(function (k) { obj[k] = texts[k]; });
  if (extra) Object.keys(extra).forEach(function (k) { obj[k] = extra[k]; });
  props.setProperties(obj);
  for (var i = n; RELEASE_PARTS_SEEN_ && i < RELEASE_PARTS_SEEN_; i++) props.deleteProperty('RELEASE_PENDING_' + i);   // phần cũ thừa (bản ghi ngắn lại)
  RELEASE_PARTS_SEEN_ = n;
}
/** Đọc bản ghi (ghép lại mọi phần). Không có hoặc hỏng: null. Bản ghi dạng cũ { target, items } đọc như chưa niêm phong. */
function releasePendingRead_() {
  var props = props_(), raw = props.getProperty('RELEASE_PENDING'), o = null;
  if (!raw) {
    RELEASE_PARTS_SEEN_ = 0;
    // Chunk 5S: bản ghi nhiều phần bị cắt giữa lúc xoá (khoá chính đã xoá, còn phần 2) thì dọn nốt phần mồ côi.
    if (props.getProperty('RELEASE_PENDING_1') !== null) releasePendingClear_(true);
    return null;
  }
  try { o = JSON.parse(raw); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || !o.target) { RELEASE_PARTS_SEEN_ = 1; releasePendingClear_(true); return null; }
  var rec = releaseEmptyRecord_(), isItem = function (x) { return x && typeof x === 'object' && typeof x.kind === 'string'; };
  rec.target = String(o.target); rec.from = o.from === undefined || o.from === null ? '' : String(o.from); rec.date = o.date || ''; rec.at = Number(o.at) || 0; rec.who = o.who || '';
  rec.sealed = !!o.sealed; rec.mig0 = Array.isArray(o.mig0) ? o.mig0 : null; rec.carried = Number(o.carried) || 0; rec.trunc = Number(o.trunc) || 0;
  rec.legs = Object.assign(rec.legs, o.legs || {}); rec.mailLog = o.mailLog && typeof o.mailLog === 'object' ? o.mailLog : null; rec.tries = o.tries && typeof o.tries === 'object' ? o.tries : {};
  rec.items = (Array.isArray(o.items) ? o.items : []).filter(isItem).map(function (x) { return { kind: x.kind, item: String(x.item || ''), vi: String(x.vi || ''), en: String(x.en === undefined ? x.vi || '' : x.en) }; });
  var parts = Math.max(1, Number(o.parts) || 1);
  for (var i = 1; i < parts; i++) {
    var arr = null; try { arr = JSON.parse(props.getProperty('RELEASE_PENDING_' + i)); } catch (e) { arr = null; }
    if (Array.isArray(arr)) rec.items = rec.items.concat(arr.filter(isItem)); else rec.lostParts = (rec.lostParts || 0) + 1;
  }
  RELEASE_PARTS_SEEN_ = parts;
  return rec;
}
/** Xoá bản ghi và mọi phần phụ. scan: quét Script Properties tìm phần phụ mồ côi (bản ghi bỏ đi có thể không còn tiêu đề đúng). */
function releasePendingClear_(scan) {
  var props = props_(), n = RELEASE_PARTS_SEEN_ === null ? 0 : RELEASE_PARTS_SEEN_;
  props.deleteProperty('RELEASE_PENDING');
  // 8.1.11: xoá từ phần cuối về phần 1 (bản ghi nay có thể 3 phần): bị cắt giữa chừng thì phần còn lại luôn gồm phần 1, là phần
  // mà releasePendingRead_ dùng để nhận ra và dọn nốt.
  for (var i = n - 1; i >= 1; i--) props.deleteProperty('RELEASE_PENDING_' + i);
  // 8.2.2: giao xong cũng quét. Bản ghi ngắn lại bị cắt lúc bỏ phần thừa thì phần cao còn sót mà không ai nhận ra (I197, I198).
  if (scan) Object.keys(props.getProperties()).forEach(function (k) { if (/^RELEASE_PENDING_\d+$/.test(k)) props.deleteProperty(k); });
  RELEASE_PARTS_SEEN_ = 0;
}
/** Niêm phong số đo của lượt này thành bản ghi giao (chưa ghi). Quá RELEASE_ITEMS_MAX_ mục thì giữ việc đã làm, bỏ bớt trạng thái (khoá lạ) trước, ghi số mục bỏ vào trunc. */
function releaseSealRecord_(last, who) {
  var R = UPGRADE_RUN_, rec = releaseEmptyRecord_(), isState = function (x) { return RELEASE_STATE_KINDS_.indexOf(x.kind) !== -1; };
  var items = R.items.filter(function (x) { return !isState(x); }).concat(R.items.filter(isState));
  rec.sealed = true; rec.from = last || ''; rec.who = who || ''; rec.at = getNow_().getTime(); rec.mig0 = R.migBefore; rec.carried = R.carried;
  rec.trunc = (R.rec && R.rec.trunc) || 0;
  if (items.length > RELEASE_ITEMS_MAX_) { rec.trunc += items.length - RELEASE_ITEMS_MAX_; items = items.slice(0, RELEASE_ITEMS_MAX_); }
  rec.items = items;
  return rec;
}
/** Hàm thuần-ish: tóm tắt dựng lại hoàn toàn từ bản ghi (ghi chú tĩnh từ RELEASE_NOTES_ theo bản trước và bản đích, cộng số đo đã lưu). */
function releaseSummaryOfRec_(rec) {
  var m = rec.items.slice(), lost = (Number(rec.trunc) || 0) + (rec.lostParts ? 1 : 0);
  if (lost) m.unshift({ kind: 'MEASURED_TRUNCATED', item: String(rec.trunc || '?'),
    vi: 'CẢNH BÁO: ' + (rec.trunc ? rec.trunc + ' mục đo' : 'một phần số đo') + ' KHÔNG lưu hết được (quá nhiều mục hoặc hết chỗ trong Script Properties) nên không có trong bản tóm tắt này. Dữ liệu vẫn đúng; đối chiếu bằng ACTIVITY_LOG (SETUP_RUN) và các tab CONFIG, CONTENT, EMAIL_TEMPLATES.',
    en: 'WARNING: ' + (rec.trunc ? rec.trunc + ' measured items' : 'part of the measured items') + ' could NOT be stored in full (too many items or Script Properties space) so they are not in this summary. The data is correct; compare with ACTIVITY_LOG (SETUP_RUN) and the CONFIG, CONTENT, EMAIL_TEMPLATES tabs.' });
  return releaseBuildSummary_(rec.from, rec.target, rec.date, m, null, { carried: rec.carried || 0, truncated: lost });
}

/** MỘT thông báo trung thực cho admin (sự kiện MAIL_FAILED, kênh theo NOTIFY_RULES): tóm tắt cập nhật không giao đủ hoặc không rõ đã gửi email chưa. Không bao giờ ném lỗi. */
function releaseNotice_(target, vi, en) {
  try { notify_('MAIL_FAILED', { actor: 'SYSTEM', entity: 'RELEASE', entity_id: target, link: rowLink_('RELEASE_LOG'), message: vi, message_en: en }); } catch (x) { }
}

/**
 * Lần thử lại: dòng nhật ký RELEASE của bản này đã nằm trong ACTIVITY_LOG chưa (lượt trước ghi xong rồi bị cắt trước khi đánh dấu)? Chỉ đọc 300 dòng CUỐI (dòng nhật ký chỉ ghi thêm
 * ở cuối), không đọc cả tab. Tìm theo hành động RELEASE, bản đích, giờ >= mốc ghi nhận của bản ghi (bản nâng cấp trước cùng số bản có giờ cũ hơn nên không nhầm).
 */
function releaseActSeen_(rec, atSec) {
  var sh = dbSpreadsheet_().getSheetByName('ACTIVITY_LOG'), last = sh ? sh.getLastRow() : 0;
  if (last < 2) return false;
  var width = sh.getLastColumn(), hdr = sh.getRange(1, 1, 1, width).getValues()[0].map(String), ia = hdr.indexOf('action'), ie = hdr.indexOf('entity_id'), it = hdr.indexOf('time');
  if (ia < 0 || ie < 0 || it < 0) return false;
  var n = Math.min(300, last - 1), vals = sh.getRange(last - n + 1, 1, n, width).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][ia]) === 'RELEASE' && String(vals[i][ie]) === rec.target && Math.floor(new Date(vals[i][it]).getTime() / 1000) >= atSec) return true;
  }
  return false;
}

/*
 * CỬA SỔ CÒN LẠI CỦA ĐƯỜNG GIAO (cố ý; đo bằng ma trận cắt tại MỌI cuộc gọi dịch vụ Google, test I197, I198, và xen kẽ hai lượt chạy ở MỌI lần lấy khoá, test I210, I199):
 *  1. KHÔNG EMAIL + MỘT THÔNG BÁO TRUNG THỰC. Lượt chạy nhận việc gửi (dấu mail = 4, ghi bền trong khoá) rồi bị cắt trước khi Google nhận thư; hoặc hai lượt chạy cùng lúc
 *     và lượt sau thấy dấu 4. Lượt sau KHÔNG gửi lại (không bao giờ hai email) mà bỏ đường email và báo MỘT thông báo MAIL_FAILED nói thật: email có thể đã hoặc chưa gửi,
 *     tóm tắt nằm ở tab RELEASE_LOG. Cửa sổ chỉ gồm các cuộc gọi từ lúc nhận tới lúc Google nhận thư (nhả khoá: SpreadsheetApp.flush, releaseLock, hai cặp ghi số đo khoá).
 *     Đo: 9 điểm cắt liền nhau mỗi ma trận. Hai lượt cùng lúc có thể báo thông báo đó dù email của lượt kia đã đi (quyết định: không dùng hạn thuê theo giờ).
 *  2. THỪA MỘT DÒNG MAIL_LOG. Bị cắt giữa lúc ghi dòng MAIL_LOG (đường mlog) và lúc đánh dấu đường đó: lượt sau ghi lại dòng (chỉ dùng để đếm hạn mức email trong ngày). Đo: 3 điểm.
 *  3. THỪA MỘT DÒNG NHẬT KÝ RELEASE chỉ khi sau lần ghi dở có hơn 300 dòng nhật ký khác được ghi trước khi lượt sau chạy (lượt sau chỉ đọc 300 dòng cuối để nhận ra dòng đã ghi).
 *     Ma trận cắt: 0 điểm.
 *  4. EMAIL ĐÃ ĐI NHƯNG CÓ MỘT THÔNG BÁO "CÓ THỂ ĐÃ HOẶC CHƯA GỬI" VÀ KHÔNG BAO GIỜ CÓ DÒNG MAIL_LOG. Bị cắt ngay SAU khi Google nhận thư, trước khi bản ghi kịp ghi mail = 1 (đọc lại bản ghi,
 *     ghi trạng thái): lượt sau thấy dấu 4, không gửi lại, báo thông báo ở mục 1; dòng MAIL_LOG của email đó không còn ai ghi (chỉ ảnh hưởng số đếm hạn mức trong ngày). Đo: 4 điểm liền nhau (bản ghi 1 phần); bản ghi nâng từ 8.1.4 có nhiều phần nên mỗi phần thêm một điểm (8.1.11: 6).
 * Mọi điểm cắt khác: đúng một thông báo, đúng một dòng RELEASE, đúng một email, RELEASE_LOG đủ và không trùng. Hai lượt chạy xen kẽ ở bất kỳ lần lấy khoá nào: mỗi đường làm đồng bộ lại
 * bản ghi TRONG khoá (sync), nên lượt đến sau thấy việc đã làm (hoặc bản ghi đã xoá: gone) và không làm lại.
 */
var RELEASE_LEG_NAME_ = { act: 'nhật ký RELEASE (ACTIVITY_LOG)', log: 'tab RELEASE_LOG', notif: 'thông báo RELEASE_NOTES', mail: 'email ADMIN_RELEASE_NOTES', mlog: 'dòng MAIL_LOG của email' };

/**
 * Giao các đường còn chưa xong của một bản ghi đã niêm phong. check: đây là lần thử lại (đường nào đã làm xong mà chưa kịp đánh dấu thì nhận ra, không làm lại:
 * RELEASE_LOG tìm theo mốc ghi nhận, thông báo tìm theo sự kiện, bản và mốc). durable false: không có bản ghi bền (không lưu được), không ghi trạng thái.
 * Mỗi đường lỗi chỉ thành một dòng báo, không ném lỗi (luật 27, 39). Khoá bận không tính là lần lỗi và dừng các đường cần khoá còn lại (khỏi chờ 30 giây nhiều lần).
 * Email: tối đa RELEASE_MAIL_MAX_TRIES_ lần lỗi, rồi MỘT thông báo MAIL_FAILED (kênh theo NOTIFY_RULES) chỉ chỗ đọc tóm tắt; không email admin mỗi giờ.
 * Bản ghi chỉ bị xoá khi mọi đường đã xong, không cần, hoặc bỏ cuộc. Trả { lines (cho menu 1), finished }.
 */
function releaseLegs_(rec, check, durable) {
  var L = rec.legs, T = rec.tries = rec.tries || {}, out = [], stop = false, sum = null, gone = false;
  var isBusy = function (e) { return String((e && e.message) || e) === BUSY_MESSAGE_; };
  var save = function () { if (durable === false || gone) return; try { releasePendingWrite_(rec); } catch (e) { try { Logger.log('Không lưu được trạng thái giao tóm tắt: ' + e.message); } catch (x) { } } };
  // Lỗi thật (không phải khoá bận): đếm; đủ số lần thì bỏ cuộc (3) và báo admin một lần.
  var fail = function (leg, e, max) {
    if (isBusy(e)) { stop = true; return 'busy'; }
    T[leg] = (T[leg] || 0) + 1;
    if (T[leg] >= max) {
      L[leg] = 3;
      if (leg !== 'mail') { try { mailAdminError_('Tóm tắt cập nhật bản ' + rec.target + ': bỏ cuộc đường ' + RELEASE_LEG_NAME_[leg], 'Sau ' + T[leg] + ' lần lỗi. Lỗi cuối: ' + String((e && e.message) || e)); } catch (x) { } }
      return 'gaveup';
    }
    return 'retry';
  };
  try { sum = releaseSummaryOfRec_(rec); }
  catch (e) {
    T.build = (T.build || 0) + 1;
    if (T.build >= RELEASE_LEG_MAX_FAILS_) {
      if (durable !== false) releasePendingClear_(true);
      try { mailAdminError_('Tóm tắt cập nhật bản ' + rec.target + ': không dựng được', String((e && e.stack) || e)); } catch (x) { }
      return { lines: ['LƯU Ý: không dựng được tóm tắt cập nhật (' + e.message + ') sau ' + T.build + ' lần; đã bỏ cuộc và báo admin. Đọc ghi chú phát hành ở menu "Phát hành: xem thay đổi của bản này".'], finished: true };
    }
    save();
    return { lines: ['LƯU Ý: chưa lập được tóm tắt cập nhật (' + e.message + '). Bản ghi được giữ lại và sẽ thử lại (lần ' + T.build + '/' + RELEASE_LEG_MAX_FAILS_ + ').'], finished: false };
  }
  var atMs = rec.at || getNow_().getTime(), sec = function (d) { return Math.floor(new Date(d).getTime() / 1000); };

  var find = function () { try { return table_('NOTIFICATIONS').filter(function (n) { return n.event === 'RELEASE_NOTES' && String(n.entity_id) === rec.target && sec(n.time) >= sec(atMs); })[0] || null; } catch (x) { return null; } };
  var allDone = function () { return L.act !== 0 && L.log !== 0 && L.notif !== 0 && L.mail !== 0 && L.mlog !== 0; };
  // Bản ghi đã bị một lượt chạy khác giao xong và xoá (hoặc thay bằng bản của lần nâng cấp khác): gone. Từ đó lượt này KHÔNG ghi gì (save, finish không làm gì) để không bao giờ
  // làm sống lại bản ghi đã xoá (soát X2 vòng 4: lượt khác chạy giữa lúc niêm phong và lúc nhận gửi email làm hai email, hai thông báo).
  var finish = function () { if (gone) return; if (allDone() && durable !== false) releasePendingClear_(true); else save(); };
  /**
   * Chạy TRONG khoá của từng đường: đọc lại bản ghi đang lưu. Không còn, hoặc đích hay mốc ghi nhận khác (bản ghi của lần nâng cấp khác): gone, dừng, không ghi gì.
   * Còn: chép sang bộ nhớ mọi đường mà bản ghi đã đánh dấu khác 0 (lượt khác đã làm), rồi trả true nếu đường leg vẫn còn phải làm.
   */
  var sync = function (leg) {
    if (durable === false) return L[leg] === 0;
    var cur = releasePendingRead_();
    if (!cur || cur.target !== rec.target || Number(cur.at) !== Number(rec.at)) { gone = true; stop = true; return false; }
    Object.keys(cur.legs).forEach(function (k) { if (L[k] === 0 && cur.legs[k] !== 0) L[k] = cur.legs[k]; });
    if (L.mlog === 0 && !rec.mailLog && cur.mailLog) rec.mailLog = cur.mailLog;
    return L[leg] === 0;
  };
  // Trong khoá của job mỗi giờ, dòng ghi (logAppend_, DbTable.insert) chỉ xuống Sheets khi job nhả khoá: phải ghi xuống TRƯỚC khi đánh dấu đường đã xong.
  var land = function () { if (DB_LOCK_DEPTH_) { flushDb_(); SpreadsheetApp.flush(); } };
  // Dòng MAIL_LOG của email đã gửi: ghi qua bản ghi bền (đường mlog), KHÔNG bao giờ làm email đã gửi thành "lỗi" khi khoá bận; lần sau ghi nốt. Ghi dòng rồi đánh dấu (trong cùng một khoá):
  // bị cắt giữa hai việc thì có thể thừa một dòng MAIL_LOG (chỉ để đếm hạn mức). Lỗi thật được ghi log và đếm (bỏ cuộc sau RELEASE_LEG_MAX_FAILS_ lần, state 3).
  var mlogWrite = function () {
    if (L.mlog !== 0 || gone) return;
    if (!rec.mailLog) { L.mlog = 1; return; }
    try { withLock_(function () { if (!sync('mlog')) return; var m = rec.mailLog; logAppend_('MAIL_LOG', { time: new Date(m.time), to: m.to, subject: m.subject, kind: m.kind, transport: m.transport }); land(); L.mlog = 1; rec.mailLog = null; save(); }); }
    catch (e) { if (!isBusy(e)) { try { Logger.log('Không ghi được dòng MAIL_LOG của email tóm tắt: ' + e.message); } catch (x) { } } fail('mlog', e, RELEASE_LEG_MAX_FAILS_); save(); }
  };
  // 1. Nhật ký RELEASE (ACTIVITY_LOG): đồng bộ, ghi, xuống Sheets, đánh dấu, tất cả trong MỘT khoá.
  if (L.act === 0 && !stop) {
    try { withLock_(function () { if (!sync('act')) return; if (!(check && releaseActSeen_(rec, sec(atMs)))) { logActivity_(rec.who || 'SYSTEM', 'RELEASE', 'SYSTEM', rec.target, JSON.stringify({ from: rec.from || '' })); land(); } L.act = 1; save(); }); }
    catch (e) { var r1 = fail('act', e, RELEASE_LEG_MAX_FAILS_); out.push(r1 === 'busy' ? 'CHƯA ghi được nhật ký RELEASE (hệ thống đang bận); sẽ tự làm lại ở menu 1 lần sau hoặc job mỗi giờ.' : 'CHƯA ghi được nhật ký RELEASE (' + e.message + ')' + (r1 === 'gaveup' ? '; đã bỏ cuộc.' : '; sẽ tự thử lại.')); save(); }
  }
  // 2. Tab RELEASE_LOG
  if (L.log === 0 && !stop) {
    try {
      var logged = withLock_(function () {
        if (!sync('log')) return null;
        if (check) {
          var have = table_('RELEASE_LOG').filter(function (r) { return String(r.to_version) === rec.target && sec(r.at) === sec(atMs); }).length;
          if (have) { L.log = 1; save(); return { rows: have, already: true }; }
        }
        var n = releaseLogWrite_(rec.from, rec.target, sum.items, new Date(atMs)); L.log = 1; save();
        return { rows: n, already: false };
      });
      if (logged) out.push(logged.already ? 'Tab RELEASE_LOG đã có ' + logged.rows + ' dòng của bản này (ghi ở lần trước, không ghi trùng).' : 'Đã ghi ' + logged.rows + ' dòng vào tab RELEASE_LOG.');
    } catch (e) { var r2 = fail('log', e, RELEASE_LEG_MAX_FAILS_); out.push(r2 === 'busy' ? 'CHƯA ghi được tab RELEASE_LOG (hệ thống đang bận). Tóm tắt đã được giữ lại an toàn; menu 1 lần sau và job mỗi giờ sẽ tự ghi tiếp (không ghi trùng).' : 'CHƯA ghi được tab RELEASE_LOG (' + e.message + ')' + (r2 === 'gaveup' ? '; đã bỏ cuộc sau ' + T.log + ' lần và báo admin.' : '; sẽ tự thử lại.')); save(); }
  }
  // 3. Thông báo RELEASE_NOTES (chỉ ghi dòng NOTIFICATIONS; email là đường riêng bên dưới): notify_ gọi TRONG khoá đã đồng bộ, xuống Sheets, rồi đánh dấu.
  if (L.notif === 0 && !stop) {
    try {
      withLock_(function () {
        if (!sync('notif')) return;
        var row = check ? find() : null;
        if (!row) {
          var nVi = 'Đã cập nhật từ ' + (rec.from || 'bản cũ') + ' lên ' + rec.target + ' (' + rec.date + '): ' + sum.notes.length + ' bản, ' + sum.measured.length + ' việc đo được ở lượt chạy này. Xem tab RELEASE_LOG.';
          var nEn = 'Updated from ' + (rec.from || 'an older version') + ' to ' + rec.target + ' (' + rec.date + '): ' + sum.notes.length + ' versions, ' + sum.measured.length + ' items measured in this run. See the RELEASE_LOG tab.';
          row = notify_('RELEASE_NOTES', { actor: 'SYSTEM', entity: 'RELEASE', entity_id: rec.target, message: nVi, message_en: nEn, link: rowLink_('RELEASE_LOG') }, function () { return false; });
        }
        if (!row) throw new Error('không ghi được dòng NOTIFICATIONS');
        land(); L.notif = 1; save(); out.push('Đã tạo thông báo RELEASE_NOTES (tab NOTIFICATIONS).');
      });
    } catch (e) {
      var r3b = fail('notif', e, RELEASE_LEG_MAX_FAILS_), seen = false;
      // notify_ ném lỗi sau khi đã ghi dòng (hiếm): nhận ra trong khoá đã đồng bộ, không tạo dòng thứ hai
      try { withLock_(function () { if (sync('notif') && find()) { L.notif = 1; stop = false; save(); seen = true; } }); } catch (x) { }
      if (seen) out.push('Đã tạo thông báo RELEASE_NOTES (tab NOTIFICATIONS).');
      else { out.push(r3b === 'busy' ? 'CHƯA tạo được thông báo RELEASE_NOTES (hệ thống đang bận); sẽ tự làm lại ở menu 1 lần sau hoặc job mỗi giờ.' : 'CHƯA tạo được thông báo RELEASE_NOTES (' + e.message + ')' + (r3b === 'gaveup' ? '; đã bỏ cuộc sau ' + T.notif + ' lần và báo admin.' : '; sẽ tự thử lại.')); save(); }
    }
  }
  // 4. Email ADMIN_RELEASE_NOTES (sau khi có thông báo; kênh EMAIL của luật RELEASE_NOTES quyết định có gửi không)
  var mailPending = false;
  if (L.mlog === 0 && !stop && !gone) { mlogWrite(); }
  if (L.mail === 4 && !stop && !gone) {
    // Một lượt trước đã nhận gửi email (dấu 4) rồi không báo kết quả (bị cắt, hoặc đang gửi song song): không gửi lại (không bao giờ hai email), báo một lần. Đồng bộ trong khoá trước.
    var give = false;
    try { withLock_(function () { sync('mail'); if (gone || L.mail !== 4) return; L.mail = 3; save(); give = true; }); } catch (ge) { }
    if (give) {
      releaseNotice_(rec.target, 'Email tóm tắt cập nhật bản ' + rec.target + ' có thể ĐÃ hoặc CHƯA gửi (lượt gửi bị ngắt hoặc đang gửi song song). Không gửi lại để tránh trùng. Đọc tóm tắt ở tab RELEASE_LOG.',
        'The update summary email for version ' + rec.target + ' may or may NOT have been sent (the sending run was cut or is sending in parallel). Not resent to avoid a duplicate. Read the summary in the RELEASE_LOG tab.');
      out.push('Email tóm tắt: lượt gửi trước bị ngắt hoặc đang chạy song song, không rõ đã gửi chưa; KHÔNG gửi lại (tránh trùng), đã tạo một thông báo. Đọc tóm tắt ở tab RELEASE_LOG.');
    }
  }
  if (L.mail === 0 && L.notif !== 0 && !stop && !gone) {
    var rule = null, tpl = null; try { rule = notifyRule_('RELEASE_NOTES'); } catch (x) { }
    try { tpl = emailTemplate_('ADMIN_RELEASE_NOTES'); } catch (x2) { }
    if (rule && rule.channel !== NOTIFY_CHANNEL.EMAIL) { L.mail = 2; save(); out.push('Không gửi email: luật RELEASE_NOTES ở tab NOTIFY_RULES dùng kênh ' + rule.channel + ', không phải EMAIL (thông báo vẫn nằm ở tab NOTIFICATIONS).'); }
    else if (tpl && !tpl.active) { L.mail = 2; save(); out.push('Không gửi email: mẫu ADMIN_RELEASE_NOTES đang tắt ở tab EMAIL_TEMPLATES (active).'); }
    else {
      mailPending = true;
      // Sau khi gửi (không giữ khoá): đọc lại bản ghi để không ghi đè tiến độ của lượt khác và không làm sống lại bản ghi đã xoá.
      var refresh = function () {
        if (durable === false) return;
        var cur = releasePendingRead_();
        if (!cur || cur.target !== rec.target || Number(cur.at) !== Number(rec.at)) { gone = true; return; }
        Object.keys(cur.legs).forEach(function (k) { if (k !== 'mail') L[k] = cur.legs[k]; }); rec.tries = cur.tries || {}; T = rec.tries; if (cur.mailLog && !rec.mailLog) rec.mailLog = cur.mailLog;
      };
      var sendIt = function () {
        var err = null, ok = false, col = [], called = false, veto = null, deferred = false;
        // Email gửi QUA sendTpl_ (luật 32): beforeSend chạy sau khi thư đã dựng xong, ngay trước khi gọi Google. Nhận việc gửi trong khoá (dấu 4, ghi bền TRƯỚC khi gửi), đọc lại bản ghi mới nhất:
        // hai lượt chạy cùng lúc không cùng gửi; bị cắt sau khi nhận thì lượt sau không gửi lại. Cùng mốc ghi nhận (at) mới được nhận (bản ghi sống lại hay của lần nâng cấp khác thì không).
        try {
          ok = sendTpl_('ADMIN_RELEASE_NOTES', adminEmails_().join(','), { from: rec.from || 'bản cũ', from_en: rec.from || 'an older version', to: rec.target, date: rec.date,
            summary_html: releaseSummaryHtml_(sum, 'vi'), summary_html_en: releaseSummaryHtml_(sum, 'en'), sheet_link: rowLink_('RELEASE_LOG') }, { kind: 'ADMIN_RELEASE_NOTES', collect: col, beforeSend: function () {
              called = true;
              if (durable !== false) {
                var claim = 'busy';
                try {
                  claim = withLock_(function () {
                    var cur = releasePendingRead_();
                    if (!cur || cur.target !== rec.target || Number(cur.at) !== Number(rec.at)) { gone = true; return 'taken'; }
                    if (!cur.legs || cur.legs.mail !== 0) return 'taken';
                    cur.legs.mail = 4; releasePendingWrite_(cur);
                    Object.keys(cur.legs).forEach(function (k) { L[k] = cur.legs[k]; }); rec.tries = cur.tries || {}; T = rec.tries; if (cur.mailLog && !rec.mailLog) rec.mailLog = cur.mailLog;
                    return 'mine';
                  });
                } catch (ce) { claim = isBusy(ce) ? 'busy' : 'err'; }
                if (claim !== 'mine') { veto = claim; return false; }
              }
              DEFER_ACTIVE_++; deferred = true; return true;   // MAIL_LOG và nhật ký lỗi của lần gửi gom lại (khoá bận không làm một email đã gửi thành "lỗi")
            } }) !== false;
        } catch (e) { ok = false; err = e; }
        finally { if (deferred) DEFER_ACTIVE_--; }
        if (veto === 'taken') return gone ? 'Một lượt chạy khác đã giao xong tóm tắt này; lượt này không gửi.' : 'Email tóm tắt đã được một lượt chạy khác nhận gửi; lượt này không gửi.';
        if (veto) return 'CHƯA gửi email tóm tắt (hệ thống đang bận; không tính là lần thử lỗi); menu 1 lần sau hoặc job mỗi giờ sẽ gửi.';
        if (!called && !err && !ok) { L.mail = 2; save(); return 'Không gửi email: mẫu ADMIN_RELEASE_NOTES đang tắt ở tab EMAIL_TEMPLATES (active).'; }
        refresh();
        var msg;
        if (ok) {
          L.mail = 1; if (col.length) { rec.mailLog = { time: new Date(col[0].time).getTime(), to: col[0].to, subject: col[0].subject, kind: col[0].kind, transport: col[0].transport }; L.mlog = 0; }
          save(); mlogWrite(); finish(); msg = 'Đã gửi email "Tóm tắt cập nhật" tới ADMIN_EMAIL (luật RELEASE_NOTES ở tab NOTIFY_RULES).';
          var mark = function () { var t = table_('NOTIFICATIONS'), n = find(); if (n) t.update(n, { emailed_at: getNow_() }); };
          deferWrite_(mark);
          if (!AFTER_LOCK_RUNNING_) flushDeferred_();
        } else {
          if (L.mail === 4) L.mail = 0;   // chắc chắn chưa gửi (Google từ chối hoặc không dựng được thư): trả lại việc gửi
          if (!AFTER_LOCK_RUNNING_) flushDeferred_();
          T.mail = (T.mail || 0) + 1;
          if (T.mail >= RELEASE_MAIL_MAX_TRIES_) {
            L.mail = 3; finish(); msg = 'CHƯA gửi được email tóm tắt cập nhật sau ' + T.mail + ' lần thử; đã bỏ cuộc và báo admin một lần. Đọc tóm tắt ở tab RELEASE_LOG' + (L.log === 1 ? '' : ' (chưa ghi xong, tóm tắt vẫn được giữ trong hệ thống)') + '.';
            releaseNotice_(rec.target, 'Không gửi được email tóm tắt cập nhật bản ' + rec.target + ' sau ' + T.mail + ' lần thử. Đọc tóm tắt ở tab RELEASE_LOG (và thông báo RELEASE_NOTES).',
              'We couldn\'t send the update summary email for version ' + rec.target + ' after ' + T.mail + ' attempts. Read the summary in the RELEASE_LOG tab (and the RELEASE_NOTES notification).');
          } else { save(); msg = 'CHƯA gửi được email tóm tắt cập nhật (lần thử ' + T.mail + '/' + RELEASE_MAIL_MAX_TRIES_ + (err ? ': ' + err.message : '') + '). Menu 1 lần sau và job mỗi giờ sẽ thử lại; tóm tắt đầy đủ' + (L.log === 1 ? ' đã nằm ở tab RELEASE_LOG.' : ' sẽ nằm ở tab RELEASE_LOG khi ghi xong (đang giữ trong hệ thống).'); }
        }
        return msg;
      };
      if (DB_LOCK_DEPTH_) afterLock_(sendIt);   // trong khoá (job mỗi giờ): gửi sau khi nhả khoá, luật 5; kết quả ghi vào bản ghi lúc đó
      else out.push(sendIt());
      if (DB_LOCK_DEPTH_) out.push('Email tóm tắt sẽ gửi sau khi nhả khoá.');
    }
  }
  var finished = gone || allDone();
  if (finished && !gone && durable !== false) releasePendingClear_(true);
  // Dòng đầu của tóm tắt: chỉ nói "đầy đủ ở RELEASE_LOG và email" khi đúng như vậy
  var head = sum.menuLines.slice();
  if (gone) { head[0] = 'CẬP NHẬT PHIÊN BẢN ' + (rec.from || 'cũ') + ' → ' + rec.target + (rec.date ? ' (' + rec.date + ')' : '') + ': một lượt chạy khác đã giao (hoặc đang giao) tóm tắt này nên lượt này không làm gì thêm; xem tab RELEASE_LOG và thông báo RELEASE_NOTES.'; }
  else if (!(L.log === 1 && L.mail === 1)) head[0] = 'CẬP NHẬT PHIÊN BẢN ' + (rec.from || 'cũ') + ' → ' + rec.target + (rec.date ? ' (' + rec.date + ')' : '') + ': ' + sum.items.length + ' mục tóm tắt; ' +
    (L.log === 1 ? 'đã ghi đầy đủ ở tab RELEASE_LOG' : 'CHƯA ghi xong vào tab RELEASE_LOG (đang giữ an toàn trong hệ thống)') + (L.mail === 1 ? ' và đã gửi email.' : (L.mail === 2 ? '; không gửi email (xem bên dưới).' : '; email CHƯA gửi (xem bên dưới).'));
  var pend = [];
  ['act', 'log', 'notif', 'mail', 'mlog'].forEach(function (k) { if (L[k] === 0) pend.push(RELEASE_LEG_NAME_[k]); });
  if (pend.length && durable !== false && !gone) out.push('CÒN DỞ (' + pend.join(', ') + '): bản ghi được giữ lại, menu 1 lần sau (cùng phiên bản) và job mỗi giờ sẽ làm nốt đúng phần còn thiếu, không làm lại phần đã xong.');
  return { lines: head.concat(out), finished: finished };
}

/** Menu 1 chạy lại cùng phiên bản: nếu bản ghi giao còn dở thì làm nốt phần thiếu (kết quả ở RELEASE_SUMMARY_LINES_). Luôn trả null (không có dòng ghi nhận mới). */
function releaseResumeFromMenu_() {
  var rec = null; try { rec = releasePendingRead_(); } catch (e) { rec = null; }
  if (rec && !rec.sealed && rec.target === APP.VERSION) { try { releasePendingClear_(true); } catch (e) { } return null; }   // phiên bản đã ghi nhận xong (lượt khác niêm phong rồi giao hết): bản ghi chưa niêm phong còn sót là rác, bỏ
  if (!rec || !rec.sealed || rec.target !== APP.VERSION) return null;
  try { RELEASE_SUMMARY_LINES_ = ['TIẾP TỤC giao tóm tắt cập nhật bản ' + rec.target + ' (lần chạy trước chưa giao xong; chỉ làm phần còn thiếu, phần đã xong không làm lại):'].concat(releaseLegs_(rec, true, true).lines); }
  catch (e) { RELEASE_SUMMARY_LINES_ = ['LƯU Ý: chưa làm nốt được phần giao tóm tắt cập nhật còn dở (' + e.message + '); sẽ thử lại.']; }
  return null;
}
/** Job mỗi giờ (trong khoá): làm nốt phần giao tóm tắt còn dở của bản đã ghi nhận. Không làm gì nếu không có bản ghi đã niêm phong. Trả 1 nếu có làm. */
function releaseResumeInLock_() {
  if (!props_().getProperty('RELEASE_PENDING')) return 0;
  var rec = releasePendingRead_();
  if (rec && !rec.sealed && props_().getProperty('APP_VERSION_LAST') === rec.target) { releasePendingClear_(true); return 0; }   // phiên bản đã ghi nhận xong mà còn bản ghi chưa niêm phong: rác (lượt menu 1 khác ghi sau), bỏ
  if (!rec || !rec.sealed) return 0;   // chưa niêm phong: thuộc về lần menu 1 đang dở, không phải việc của job
  releaseLegs_(rec, true, true);
  return 1;
}

/** Menu: hiện ghi chú của bản đang cài (tĩnh, từ code). Bản cũ hơn và việc lượt menu 1 đã làm: tab RELEASE_LOG. */
function menuReleaseNotes(e) { requireOperator_(e);
  var list = RELEASE_NOTES_.filter(function (n) { return n.version === APP.VERSION; });
  if (!list.length) { alert_('Chưa có ghi chú phát hành cho bản ' + APP.VERSION + ' trong code.'); return; }
  var lines = ['THAY ĐỔI CỦA BẢN ' + APP.VERSION + ' (' + (APP.VERSION_DATE || list[0].date) + ')'];
  releaseNoteItems_(list).forEach(function (x) {
    var g = RELEASE_GROUPS_.filter(function (y) { return y[1] === x.kind; })[0];
    lines.push('· [' + (g ? g[2] : x.kind) + '] ' + (x.item.indexOf(' · ') !== -1 ? x.item.split(' · ')[1] + ': ' : '') + x.vi);
  });
  lines.push('', 'Các bản trước và những gì menu 1 đã làm lúc cập nhật: tab RELEASE_LOG.');
  alert_(lines.join('\n'));
}
