/**
 * AdminApi.gs · Giao diện admin trên web (chunk 5E; song ngữ, nhật ký, ô số liệu bấm được từ chunk 5I)
 *
 * Mọi hàm bắt đầu bằng requireRole_(token, 'ADMIN') (CLAUDE.md luật 6).
 * Chunk 5I: chữ của trang admin nằm trong tab CONTENT (key ad.*, cả tiếng Việt và tiếng Anh), gửi kèm apiAdminHome, không gửi
 * cho trang của học viên, tutor. Máy chủ gửi mã (trạng thái buổi, mã sự kiện, mã hành động) và cặp câu { vi, en }; trình duyệt
 * dựng nhãn theo ngôn ngữ admin chọn bằng nút VI | EN.
 *
 *   apiAdminUi             mã trang quản trị, nạp khi admin đăng nhập từ trang khác (8.2.6)
 *   apiAdminHome           việc cần xử lý, buổi hôm nay, trang thông báo đầu, chữ của trang admin (thao tác, biểu đồ, báo cáo: AdminWeb.gs)
 *   apiAdminNotifications  lọc, tìm, chia trang thông báo (đã đọc và chưa đọc)
 *   apiAdminMarkRead       đánh dấu đã đọc: từng dòng, cả ngày, tất cả (tick cột read)
 *   apiAdminLessons        danh sách buổi hôm nay, chờ tutor xác nhận, hoặc của một ngày
 *   apiAdminPeople         danh sách tutor và học viên kèm số liệu nhanh
 *   apiAdminPerson         chi tiết một tutor hoặc học viên
 *   apiAdminBooking        chi tiết một buổi học
 *   apiAdminSlots          slot còn trống để đặt thay (bỏ qua hạn đặt), kèm tutor rảnh
 *   apiAdminBook           đặt thay học viên
 *   apiAdminCancel         huỷ buổi (không giới hạn hạn huỷ)
 *   apiAdminLog            nhật ký ACTIVITY_LOG (dòng xem trước, LOG_KEEP_DAYS ngày gần nhất)
 *   apiAdminLogEntry       một dòng nhật ký đầy đủ
 */

var ADMIN_LIST_LIMIT_ = 150;

/** Câu báo lỗi cho admin, cả hai thứ tiếng (key ad.r.MÃ trong CONTENT; không có thì dùng câu của học viên). */
function adminReasonPair_(code, vars) {
  var m = contentMap_();
  if (m['ad.r.' + code]) return { vi: contentText_('ad.r.' + code, vars, 'vi'), en: contentText_('ad.r.' + code, vars, 'en') };
  return reasonPair_(code, vars);
}
function adminReasonText_(code) { return adminReasonPair_(code).vi; }
/** Kết quả lỗi kèm câu hai thứ tiếng (trình duyệt chọn theo ngôn ngữ đang dùng). */
function adminFail_(reason, key, vars) {
  var p = { vi: contentText_(key, vars, 'vi'), en: contentText_(key, vars, 'en') };
  return { ok: false, reason: reason, message: p.vi, msg: p };
}
/** Chữ của trang admin (key ad.*) cho trình duyệt: key → [vi, en]. */
function adminContent_() {
  var m = contentMap_(), out = {};
  Object.keys(m).forEach(function (k) { if (k.indexOf('ad.') === 0) out[k] = m[k]; });
  return out;
}

function adminNotifView_(n) {
  return { id: n.notif_id, key: seenKey_('NOTIFICATIONS', n), time: n.time instanceof Date ? fmtDateTime_(n.time) : String(n.time || ''), level: n.level, event: n.event, channel: n.channel,
    actor: n.actor, studentId: n.student_id, tutorId: n.tutor_id, entity: n.entity, entityId: String(n.entity_id || ''), message: n.message,
    messageEn: String(n.message_en || ''), link: n.link, read: n.read === true || String(n.read).toUpperCase() === 'TRUE' };
}
/**
 * D19: thêm bookingId (mã BK đầu tiên dòng nhắc tới) và bookingLink (đúng dòng BOOKINGS, '' = không có mã hoặc buổi không còn) vào các
 * dòng gửi ra trang admin. textsOf(view): các chữ có thể chứa mã. Cả lượt đọc BOOKINGS nhiều nhất một lần, chỉ khi có mã.
 */
function adminBookingRefs_(views, textsOf) {
  var byId = null, shared = {}, link = rowLinker_(), avail = null, twin = {};
  return views.map(function (v) {
    var ids = textsOf(v).join(' ').match(/\bBK\d+\b/g) || [], id = ids[0] || '';
    if (id && !byId) { byId = {}; table_('BOOKINGS').all().forEach(function (b) { shared[b.booking_id] = !!byId[b.booking_id]; byId[b.booking_id] = b; }); }
    // Dấu của từng dòng được nhắc tới, để nút mở từ thông báo, nhật ký chỉ mở đúng dòng (F1).
    v.keys = {};
    ids.forEach(function (x) { if (byId[x] && !shared[x]) v.keys[x] = seenKey_('BOOKINGS', byId[x]); });
    (String(v.entityId || '').match(/\bAV\d+\b/g) || []).forEach(function (x) {
      if (!avail) { avail = {}; table_('AVAILABILITY').all().forEach(function (a) { twin[a.avail_id] = !!avail[a.avail_id]; avail[a.avail_id] = a; }); }
      if (avail[x] && !twin[x]) v.keys[x] = seenKey_('AVAILABILITY', avail[x]);
    });
    v.bookingId = id;
    v.bookingLink = id && byId[id] ? link('BOOKINGS', byId[id]._row) : '';
    return v;
  });
}
function adminNotifViews_(rows) { return adminBookingRefs_(rows.map(adminNotifView_), function (v) { return [v.entityId, v.message]; }); }
function adminLogViews_(rows, full) { return adminBookingRefs_(rows.map(function (l) { return adminLogView_(l, full); }), function (v) { return [v.entityId, v.detail]; }); }
function isRead_(n) { return n.read === true || String(n.read).toUpperCase() === 'TRUE'; }

/** Chữ so khớp khi tìm: chữ thường, bỏ dấu tiếng Việt (gõ "van" ra "Vân"). */
function adminFold_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
function adminNotifDay_(n) { var t = n.time instanceof Date ? n.time : new Date(n.time); return isNaN(t.getTime()) ? '' : dateKey_(t); }
function adminNotifMs_(n) { var t = new Date(n.time).getTime(); return isNaN(t) ? 0 : t; }

/**
 * Hàm lọc thông báo dùng chung cho danh sách và "Đã đọc". q: { unread, level, event, from, to (yyyy-mm-dd), day, personId, text }.
 * personId khớp cột student_id hoặc tutor_id (có thể nhiều mã cách dấu phẩy). text khớp câu (hai thứ tiếng), mã (BK..., N...) và tên người liên quan.
 */
function adminNotifMatch_(q, names) {
  var pid = String(q.personId || ''), text = adminFold_(String(q.text || '').trim()), from = String(q.from || ''), to = String(q.to || ''), day = String(q.day || '');
  return function (n) {
    if (q.unread && isRead_(n)) return false;
    if (q.level && n.level !== q.level) return false;
    if (q.event && n.event !== q.event) return false;
    if (from || to || day) {
      var k = adminNotifDay_(n);
      if (!k || (from && k < from) || (to && k > to) || (day && k !== day)) return false;
    }
    var ids = String(n.student_id || '').split(',').concat(String(n.tutor_id || '').split(',')).filter(Boolean);
    if (pid && ids.indexOf(pid) === -1) return false;
    if (!text) return true;
    var hay = [n.message, n.message_en, n.entity_id, n.notif_id, n.student_id, n.tutor_id, n.actor].concat(ids.map(function (id) { return names[id] || ''; })).join(' ');
    return adminFold_(hay).indexOf(text) !== -1;
  };
}

/**
 * Thông báo mới nhất trước, MỌI dòng còn trong tab NOTIFICATIONS, chia trang bằng con trỏ { ts, id } (8.1.11): không cắt im lặng.
 * q: bộ lọc của adminNotifMatch_ cộng { limit (tối đa ADMIN_LIST_LIMIT_ mỗi trang), cursor, meta }.
 * meta: kèm danh sách loại sự kiện đang có, người để lọc, số chưa đọc khớp bộ lọc theo ngày.
 */
function adminNotifications_(q) {
  q = q || {};
  var limit = Math.max(1, Math.min(Number(q.limit) || 50, ADMIN_LIST_LIMIT_)), names = {}, people = [];
  table_('USERS').all().forEach(function (u) {
    names[u.user_id] = u.name;
    if (u.role === 'TUTOR' || u.role === 'STUDENT') people.push({ id: u.user_id, name: u.name, role: u.role });
  });
  var all = liveNotices_(), match = adminNotifMatch_(q, names), rows = all.filter(match);
  var cmp = function (a, b) { return adminNotifMs_(b) - adminNotifMs_(a) || (a.notif_id < b.notif_id ? 1 : a.notif_id > b.notif_id ? -1 : 0); };
  rows.sort(cmp);
  var rest = rows, cur = q.cursor && typeof q.cursor === 'object' ? { ts: Number(q.cursor.ts) || 0, id: String(q.cursor.id || '') } : null;
  if (cur) rest = rows.filter(function (n) { var ts = adminNotifMs_(n); return ts < cur.ts || (ts === cur.ts && String(n.notif_id) < cur.id); });
  var page = rest.slice(0, limit), last = page[page.length - 1];
  var out = { total: rows.length, items: adminNotifViews_(page), next: rest.length > page.length ? { ts: adminNotifMs_(last), id: String(last.notif_id) } : null };
  if (q.meta) {
    var ev = {}, days = {}, unread = 0;
    all.forEach(function (n) { ev[n.event] = (ev[n.event] || 0) + 1; });
    rows.forEach(function (n) { if (!isRead_(n)) { unread++; var k = adminNotifDay_(n); days[k] = (days[k] || 0) + 1; } });
    out.events = Object.keys(ev).sort().map(function (k) { return { event: k, n: ev[k] }; });
    out.people = people.sort(function (a, b) { return a.role.localeCompare(b.role) || String(a.name).localeCompare(String(b.name)); });
    out.unread = unread; out.unreadDays = days;
  }
  return out;
}

/** Buổi "hôm nay" và "chờ tutor xác nhận": cùng luật cho ô số liệu và danh sách (không lệch nhau). */
function adminLessonsToday_(bks, now) { var today = toMidnight_(now); return bks.filter(function (b) { return sameDate_(b.date, today) && (b.status === BOOKING_STATUS.CONFIRMED || isConsuming_(b.status)); }); }
/** Buổi chờ kết quả: đã bắt đầu mà chưa có kết quả, cộng buổi Không hoàn thành trong 60 ngày gần nhất (soát 5J: để admin thấy và sửa trên web). */
var ADMIN_NOT_COMPLETED_DAYS_ = 60;
function adminLessonsWaiting_(bks, now) {
  var from = addDays_(toMidnight_(now), -ADMIN_NOT_COMPLETED_DAYS_);
  return bks.filter(function (b) {
    if (!(b.date instanceof Date)) return false;
    if (b.status === BOOKING_STATUS.CONFIRMED) return slotStart_(b.date, b.slot) <= now;
    // 5N: Không hoàn thành mà admin đã chọn "Đã xử lý (giữ nguyên)" (hoặc kết quả khác) thì không còn chờ, như ô Sheets hết đỏ.
    return b.status === BOOKING_STATUS.NOT_COMPLETED && b.date >= from && !adminHandled_(b);
  });
}

/** Bộ lọc thông báo ban đầu (8.1.11: Tất cả, kể cả đã đọc); apiAdminHome gửi sẵn để trang không phải gọi lần hai. */
var ADMIN_FEED_FIRST_ = { unread: false, level: '', limit: 50, meta: true };

/** 8.2.6 (BL164): CSS và JS của trang quản trị, cho trang đang mở ở vai khác (admin vừa đăng nhập từ trang chủ, trang đăng nhập). */
function apiAdminUi(token) {
  return apiWrap_('apiAdminUi', function () {
    requireRole_(token, 'ADMIN');
    return { ok: true, data: { html: adminUiHtml_() } };
  });
}

function apiAdminHome(token) {
  return apiWrap_('apiAdminHome', function () {
    var u = requireRole_(token, 'ADMIN'), now = getNow_();
    var notif = liveNotices_(), unread = { CRITICAL: 0, WARNING: 0, INFO: 0 };
    notif.forEach(function (n) { if (!isRead_(n) && unread[n.level] !== undefined) unread[n.level]++; });
    var bks = table_('BOOKINGS').all(), today = toMidnight_(now);
    var counts = {
      // Chưa xử lý xong (kể cả dòng đã chọn "Duyệt" nhưng xử lý lỗi, chưa có processed_at): đúng những dòng cần admin nhìn.
      pendingRegistrations: table_('REGISTRATIONS').filter(function (r) { return !r.processed_at; }).length,
      pendingTutorCancels: table_('AVAILABILITY').filter(function (a) { return a.status === AVAIL_STATUS.CANCEL_PENDING; }).length,
      lessonsToday: adminLessonsToday_(bks, now).length,
      waitingResult: adminLessonsWaiting_(bks, now).length,
      techIssues: bks.filter(function (b) { return techTaskOpen_(b, now); }).length
    };
    var byId = usersById_(), todo = adminOverviewTasks_(now, byId);
    return { ok: true, data: { me: { id: u.user_id, avatarAt: avatarAt_(byId[u.user_id]), name: u.name, email: u.email, lang: userLang_(u) }, now: fmtDateTime_(now), today: dateKey_(now), unread: unread, counts: counts,
      tasks: todo.tasks, taskTotal: todo.total, taskKinds: todo.kinds, unreadOther: todo.unreadOther, timeline: adminTodayTimeline_(bks, now, byId),
      sheetUrl: rowLink_('NOTIFICATIONS'), links: { registrations: rowLink_('REGISTRATIONS'), availability: rowLink_('AVAILABILITY'), bookings: rowLink_('BOOKINGS') },
      feed: adminNotifications_(ADMIN_FEED_FIRST_), feedQuery: ADMIN_FEED_FIRST_, content: adminContent_(), logDays: activityKeepDays_() } };
  });
}

function apiAdminNotifications(token, q) {
  return apiWrap_('apiAdminNotifications', function () {
    requireRole_(token, 'ADMIN');
    return { ok: true, data: adminNotifications_(q || {}) };
  });
}

/** ids: mảng mã thông báo, 'ALL' (mọi thông báo chưa đọc), hoặc { day: 'yyyy-mm-dd', ...bộ lọc đang xem } (đánh dấu cả ngày). */
function apiAdminMarkRead(token, ids) {
  return apiWrap_('apiAdminMarkRead', function () {
    var u = requireRole_(token, 'ADMIN');
    return withLock_(function () {
      var t = table_('NOTIFICATIONS'), n = 0, all = ids === 'ALL', set = {}, byDay = null;
      if (ids && !all && !Array.isArray(ids) && /^\d{4}-\d{2}-\d{2}$/.test(String(ids.day || ''))) {
        var names = {};
        table_('USERS').all().forEach(function (x) { names[x.user_id] = x.name; });
        byDay = adminNotifMatch_(ids, names);
      }
      var asked = !all && !byDay && Array.isArray(ids) ? ids.slice(0, 500) : [], stale = 0;
      if (asked.length) { repairIfDuplicated_('NOTIFICATIONS'); t = table_('NOTIFICATIONS'); }
      asked.forEach(function (x) {
        // F1: đúng dòng đã hiện; dòng đã đổi mã hay không còn khớp thì bỏ qua và báo.
        var seen = seenRow_('NOTIFICATIONS', x);
        if (seen.reason) stale++; else set[seen.id] = true;
      });
      if (stale && stale === asked.length) return adminFail_('STALE', 'ad.r.STALE');
      var targets = t.all().filter(function (r) { return !isRead_(r) && r.event !== 'RESULT_OVERDUE' /* không hiện cho admin (luật 77) */ && (all || (byDay ? byDay(r) : set[r.notif_id])); });
      n = targets.length;
      if (n > 20) setColumnForRows_(t, 'read', targets, true);   // nhiều dòng: ghi một lần cả cột, không giữ khoá lâu
      else targets.forEach(function (r) { t.update(r, { read: true }); });
      // 5K (BL02): mở một thông báo là xem, không ghi nhật ký; chỉ ghi khi bấm "Đã đọc hết" (thao tác của admin).
      if (all || byDay) logActivity_(u.email, 'NOTIF_READ', 'NOTIFICATIONS', all ? 'ALL' : String(ids.day), String(n));
      return { ok: true, data: { count: n } };
    });
  });
}

/** Danh sách buổi: kind 'today' (hôm nay, theo giờ), 'waiting' (đã diễn ra, tutor chưa xác nhận, mới nhất trước) hoặc ngày 'yyyy-mm-dd' (cột của biểu đồ, mọi trạng thái). */
function apiAdminLessons(token, kind) {
  return apiWrap_('apiAdminLessons', function () {
    requireRole_(token, 'ADMIN');
    var now = getNow_(), bks = table_('BOOKINGS').all(), byId = usersById_(), link = rowLinker_(), day = /^\d{4}-\d{2}-\d{2}$/.test(String(kind)) ? String(kind) : '', k = day || (kind === 'waiting' ? 'waiting' : 'today');
    var list = day ? bks.filter(function (b) { return b.date instanceof Date && dateKey_(b.date) === day; }).sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot); })
      : k === 'today' ? adminLessonsToday_(bks, now).sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot); })
      : adminLessonsWaiting_(bks, now).sort(function (a, b) { return slotStart_(b.date, b.slot) - slotStart_(a.date, a.slot); });
    return { ok: true, data: { kind: k, total: list.length, items: list.slice(0, ADMIN_LIST_LIMIT_).map(function (b) { return adminBookingView_(b, byId, link); }), sheetLink: rowLink_('BOOKINGS'), hours: Number(cfg_('RESULT_NOTICE_AFTER_HOURS')) || 0, expireHours: Number(cfg_('RESULT_EXPIRE_AFTER_HOURS')) || 0 } };
  });
}

/** Danh sách tutor và học viên kèm số liệu nhanh cho tuần hiện tại. */
/**
 * 8.2.2 (E10): còn buổi đặt được không. Một gói chưa hết hạn, còn lượt, và (khi đã có hạn) từ ngày sớm nhất đặt được tới hạn còn
 * ngày chưa có buổi (gói theo ngày mỗi ngày một buổi). chain: gói của một học viên sau luật nối đuôi.
 */
function stillBookable_(chain, defs, bookings, now) {
  var first = firstBookableDay_(now);
  return chain.some(function (sp) {
    var def = defs[sp.package_code];
    if (!def || [PKG_STATUS.ACTIVE, PKG_STATUS.INACTIVE, PKG_STATUS.QUEUED].indexOf(sp.status) === -1 || pkgUsedUp_(sp, def, bookings)) return false;
    var end = def.type === 'SESSIONS' ? null : pkgEffective_(sp, def, bookings).end_date;
    if (!(end instanceof Date)) return true;
    for (var d = first; d <= end; d = addDays_(d, 1)) {
      if (!bookings.some(function (b) { return bookingDeducts_(b) && sameDate_(b.date, d); })) return true;
    }
    return false;
  });
}

function apiAdminPeople(token) {
  return apiWrap_('apiAdminPeople', function () {
    requireRole_(token, 'ADMIN');
    var now = getNow_(), mon = mondayOf_(now), sun = addDays_(mon, 6), nextMon = addDays_(mon, 7), nextSun = addDays_(mon, 13);
    var bks = table_('BOOKINGS').all(), avail = table_('AVAILABILITY').all(), defs = pkgDefs_(), sps = table_('STUDENT_PACKAGES').all();
    var unreadBy = {};
    liveNotices_().forEach(function (n) {
      if (isRead_(n)) return;
      String(n.student_id).split(',').concat(String(n.tutor_id).split(',')).forEach(function (id) { if (id) unreadBy[id] = (unreadBy[id] || 0) + 1; });
    });
    var tutors = [], students = [], limits = pkgNoticeLimits_();
    table_('USERS').all().forEach(function (u) {
      if (u.role === 'TUTOR') {
        var mine = bks.filter(function (b) { return b.tutor_id === u.user_id; });
        tutors.push({ id: u.user_id, name: u.name, given: givenName_(u), email: u.email, status: u.status, avatarAt: avatarAt_(u),
          upcoming: mine.filter(function (b) { return b.status === BOOKING_STATUS.CONFIRMED && slotStart_(b.date, b.slot) > now; }).length,
          weekLessons: mine.filter(function (b) { return b.date >= mon && b.date <= sun && isConsuming_(b.status); }).length,
          toConfirm: mine.filter(function (b) { return b.status === BOOKING_STATUS.CONFIRMED && slotEnd_(b.date, b.slot) <= now; }).length,
          openNextWeek: avail.filter(function (a) { return a.tutor_id === u.user_id && a.status === AVAIL_STATUS.OPEN && a.date >= nextMon && a.date <= nextSun; }).length,
          unread: unreadBy[u.user_id] || 0 });
      } else if (u.role === 'STUDENT') {
        var bk = bks.filter(function (b) { return b.student_id === u.user_id; });
        var chain = pkgChainApply_(sps.filter(function (sp) { return sp.student_id === u.user_id; }), defs, bk, now), pk = chain.slice()
          .sort(function (a, b) { var o = { ACTIVE: 0, INACTIVE: 1, QUEUED: 2, EXPIRED: 3 }, ka = a.status in o ? o[a.status] : 9, kb = b.status in o ? o[b.status] : 9; return ka - kb; /* ACTIVE = 0: không dùng ||, vì 0 bị coi là sai */ })[0];
        var sum = pk ? pkgSummary_(pk, defs[pk.package_code] || { code: pk.package_code, type: 'DAYS' }, bk) : null;
        students.push({ id: u.user_id, name: u.name, given: givenName_(u), email: u.email, status: u.status, avatarAt: avatarAt_(u),
          active: u.status === USER_STATUS.ACTIVE && stillBookable_(chain, defs, bk, now),
          left: sum ? sum.sessionsLeft : null, endDate: sum ? sum.end : '', state: sum ? sum.status : '',
          // Ô học viên: còn bao nhiêu ngày; sắp hết gói theo đúng luật nhắc (pkgNotice_).
          daysLeft: sum ? sum.daysLeft : null, low: !!(pk && pkgNotice_(pk, chain, defs, bk, now, limits)),
          pkg: sum ? { name: sum.name, nameEn: sum.nameEn, status: sum.status, end: sum.end, left: sum.sessionsLeft } : null,
          upcoming: bk.filter(function (b) { return b.status === BOOKING_STATUS.CONFIRMED && slotStart_(b.date, b.slot) > now; }).length,
          weekBooked: bk.filter(function (b) { return b.date >= mon && b.date <= sun && isConsuming_(b.status); }).length,
          unread: unreadBy[u.user_id] || 0 });
      }
    });
    return { ok: true, data: { tutors: tutors, students: students } };
  });
}

/** Một buổi cho trang admin: mã trạng thái (nhãn dựng ở trình duyệt theo ngôn ngữ), ngày dạng yyyy-mm-dd. link: rowLinker_() của lượt tải. */
function adminBookingView_(b, usersById, link) {
  var s = usersById[b.student_id] || {}, t = usersById[b.tutor_id] || {}, now = getNow_();
  // Chunk 5J: quá hạn chọn kết quả thì trang quản trị tô đỏ (overdue) và ghi giờ sẽ thành Không hoàn thành.
  var dli = b.status === BOOKING_STATUS.CONFIRMED && slotStart_(b.date, b.slot) <= now ? resultDeadlineInfo_(b, now) : null;
  // Buổi đã bắt đầu không huỷ trên web (huỷ sẽ gửi thư huỷ và mất lương tutor); xử lý ở cột admin_action của BOOKINGS.
  var canCancel = (b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.PENDING_REASSIGN) && slotStart_(b.date, b.slot) > now;
  return { id: b.booking_id, key: seenKey_('BOOKINGS', b), bookingLink: link('BOOKINGS', b._row), date: dateKey_(b.date), slot: b.slot, status: b.status, awaiting: bookingAwaiting_(b, now),
    // 8.2.0: nhãn riêng của admin (ad.st.DISPUTED, ad.st.AUTO_DONE) và điều hai bên đã nói.
    disputed: b.dispute === DISPUTE.OPEN, autoDone: isAutoDone_(b), studentReport: b.student_report || '', tutorClaim: b.tutor_claim || '',
    expireAt: dli ? fmtDateTime_(dli.expireAt) : '',
    student: { id: b.student_id, name: s.name || b.student_id, avatarAt: avatarAt_(s) }, tutor: { id: b.tutor_id, name: t.name || b.tutor_id, avatarAt: avatarAt_(t) },
    meetLink: b.meet_link || '', past: slotStart_(b.date, b.slot) <= now,
    canCancel: canCancel, cancel: canCancel ? { kind: adminCancelKind_(b, now), by: fmtDateTime_(cancelDeadline_(b.date)) } : null, resultBy: b.result_by || '', cancelReason: b.cancel_reason || '',
    cancelReasonKey: CANCEL_REASON_KEYS_[String(b.cancel_reason || '').trim()] || '',
    // 8.1.11: có nút "Xử lý" không, và lỗi kỹ thuật đã chọn (để hiện ngay trên dòng).
    actions: adminBookingChoices_(b, now).length > 0, needs: adminNeedsAction_(b, now), techFault: b.status === BOOKING_STATUS.TECH_ISSUE && b.tech_decided_at ? techFault_(b) : '' };
}
/** Lý do huỷ do hệ thống tự ghi (tiếng Việt cố định trong BOOKINGS): trang quản trị hiện theo ngôn ngữ (key ad.reason.*), soát 5I B4. */
var CANCEL_REASON_KEYS_ = { 'Học viên huỷ': 'STUDENT', 'Tutor huỷ, admin chọn không dạy thay': 'TUTOR_NO_SUB', 'Tutor huỷ, không có tutor thay': 'TUTOR_NO_COVER', 'Tutor nghỉ, không có tutor thay': 'TUTOR_LOCKED', 'Admin huỷ': 'ADMIN' };
function usersById_() { var m = {}; table_('USERS').all().forEach(function (u) { m[u.user_id] = u; }); return m; }

function apiAdminPerson(token, id) {
  return apiWrap_('apiAdminPerson', function () {
    requireRole_(token, 'ADMIN');
    var u = userById_(String(id || ''));
    if (!u || (u.role !== 'TUTOR' && u.role !== 'STUDENT')) return { ok: false, reason: REASONS.NOT_FOUND };
    var now = getNow_(), byId = usersById_(), link = rowLinker_(), key = u.role === 'TUTOR' ? 'tutor_id' : 'student_id';
    var bks = table_('BOOKINGS').filter(function (b) { return b[key] === u.user_id; })
      .sort(function (a, b) { return slotStart_(a.date, a.slot) - slotStart_(b.date, b.slot); });
    var upcoming = bks.filter(function (b) { return (b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.PENDING_REASSIGN) && slotStart_(b.date, b.slot) > now; });
    var past = bks.filter(function (b) { return upcoming.indexOf(b) === -1; }).reverse().slice(0, 30);
    var out = { id: u.user_id, key: seenKey_('USERS', u), avatarAt: avatarAt_(u), role: u.role, name: u.name, email: u.email, phone: phoneDisplay_(u.phone), status: u.status, level: u.level || '', note: u.note || '', lang: userLang_(u),
      sheetLink: rowLink_('USERS', u._row), upcoming: upcoming.map(function (b) { return adminBookingView_(b, byId, link); }),
      history: past.map(function (b) { return adminBookingView_(b, byId, link); }), notifications: adminNotifications_({ personId: u.user_id, limit: 30 }).items,
      sessions: listSessions_(u.user_id, '') };
    if (u.role === 'TUTOR') out.stats = tutorMonthStats_(u.user_id).months;
    else {
      var defs = pkgDefs_(), all = studentBookings_(u.user_id);
      out.packages = studentPackagesNow_(u.user_id, defs, all).map(function (sp) { return pkgSummary_(sp, defs[sp.package_code] || { code: sp.package_code, type: 'DAYS' }, all); });
    }
    return { ok: true, data: out };
  });
}

function apiAdminBooking(token, bookingId) {
  return apiWrap_('apiAdminBooking', function () {
    requireRole_(token, 'ADMIN');
    var seen = seenRow_('BOOKINGS', bookingId);
    if (seen.reason) return adminFail_('STALE', 'ad.r.STALE');
    var b = table_('BOOKINGS').byId(seen.id);
    if (!b) return { ok: false, reason: REASONS.NOT_FOUND };
    var v = adminBookingView_(b, usersById_(), rowLinker_());
    v.sheetLink = v.bookingLink;
    v.log = table_('ACTIVITY_LOG').filter(function (l) { return String(l.entity_id).split(',').indexOf(b.booking_id) !== -1; })
      .slice(-20).reverse();
    v.log = adminLogViews_(v.log, false);
    return { ok: true, data: v };
  });
}

/**
 * Slot admin đặt thay được cho học viên: từ bây giờ tới BOOKING_HORIZON_DAYS, slot chưa bắt đầu, có tutor mở và rảnh.
 * Bỏ qua hạn đặt; ngày học viên đã có buổi thì đánh dấu (vẫn bị chặn khi đặt vì 1 buổi/ngày).
 */
function adminSlotsFor_(studentId, fromKey, days) {
  var now = getNow_(), start = parseDateKey_(fromKey) || toMidnight_(now), n = Math.min(Number(days) || 14, 28);
  var horizon = addDays_(toMidnight_(now), cfg_('BOOKING_HORIZON_DAYS')), end = addDays_(start, n);
  // Chỉ giữ dòng trong khoảng ngày cần xem (12 tháng dữ liệu: quét cả bảng cho từng slot mất nhiều giây).
  var win = slotWindowData_(start, end);
  var tutors = activeTutors_(), avail = win.avail, bks = win.bookings, byId = usersById_(), out = [];
  for (var i = 0; i < n; i++) {
    var d = addDays_(start, i);
    if (d > horizon) break;
    var mine = win.bookings.some(function (b) { return b.student_id === studentId && bookingDeducts_(b) && sameDate_(b.date, d); });
    var slots = [];
    slotList_().forEach(function (slot) {
      if (!(now < slotStart_(d, slot))) return;
      var cands = buildTutorCandidates_(d, slot, tutors, avail, bks, []);
      if (cands.length) slots.push({ slot: slot, tutors: cands.map(function (c) { var u = byId[c.tutor_id]; return { id: c.tutor_id, key: u ? seenKey_('USERS', u) : c.tutor_id, name: (u || {}).name || c.tutor_id, load: c.load }; }), auto: pickTutor_(cands) });
    });
    if (slots.length) out.push({ date: dateKey_(d), alreadyBooked: mine, slots: slots });
  }
  return out;
}

function apiAdminSlots(token, studentId, fromKey, days) {
  return apiWrap_('apiAdminSlots', function () {
    requireRole_(token, 'ADMIN');
    var s = userById_(String(studentId || ''));
    if (!s || s.role !== 'STUDENT') return { ok: false, reason: REASONS.NOT_FOUND };
    // Học viên không có gói còn dùng được hoặc đang khoá: báo ngay, không để admin chọn slot rồi mới bị từ chối.
    var defs = pkgDefs_(), usable = studentPackages_(s.user_id).some(function (sp) { return sp.status !== PKG_STATUS.EXPIRED && defs[sp.package_code]; });
    var blocker = studentAccountReason_(s) || (usable ? '' : REASONS.NO_PACKAGE);
    return { ok: true, data: adminSlotsFor_(s.user_id, fromKey, days), blocker: blocker || '', blockerMsg: blocker ? adminReasonPair_(blocker) : null };
  });
}

/**
 * Giờ rảnh của một tutor cho trang quản trị (chunk 5S). fromKey và days trống (8.2.4): bốn tuần n-1, n, n+1,
 * n+2; days quá lớn: BOOKING_HORIZON_DAYS + 7. week: thứ Hai tuần này. last: ngày xa nhất còn mở, đóng được.
 */
function apiAdminTutorSlots(token, tutorId, fromKey, days) {
  return apiWrap_('apiAdminTutorSlots', function () {
    requireRole_(token, 'ADMIN');
    var tu = userById_(String(tutorId || ''));
    if (!tu || tu.role !== 'TUTOR') return { ok: false, reason: REASONS.NOT_FOUND };
    var now = getNow_(), mon = mondayOf_(now), from = dateKey_(fromKey ? mondayOf_(parseDateKey_(fromKey) || now) : addDays_(mon, -7)), horizon = Number(cfg_('BOOKING_HORIZON_DAYS'));
    var n = Math.max(7, Math.min(Number(days) || 28, Math.max(28, horizon + 7)));
    return { ok: true, data: { from: from, week: dateKey_(mon), days: n, slots: slotList_(), items: availabilityFor_(tu.user_id, from, n, { links: true }),
      last: dateKey_(addDays_(toMidnight_(now), horizon)), now: fmtDateTime_(now), active: tu.status === USER_STATUS.ACTIVE } };
  });
}

/** Admin mở, đóng giờ rảnh cho tutor (chunk 5S). changes: [{ date, slot, open }]. */
function apiAdminSetTutorSlots(token, tutorId, changes, rid) {
  return apiWrap_('apiAdminSetTutorSlots', function () {
    var u = requireRole_(token, 'ADMIN');
    return idem_(u.user_id + '|adminslots', rid, function () {
      var out = withLock_(function () {
        var seen = seenRow_('USERS', tutorId);
        return seen.reason ? { ok: false, reason: seen.reason } : setSlotsByAdmin_(seen.id, changes, u.email);
      });
      if (!out.ok) { out.msg = adminReasonPair_(out.reason); out.message = out.msg.vi; return out; }
      out.data.forEach(function (r) { if (!r.ok) { r.msg = adminReasonPair_(r.reason); r.message = r.msg.vi; } });
      return out;
    });
  });
}

/** Đặt thay học viên. requests: [{ date, slot, tutorId? }]. Email xác nhận gửi học viên và tutor như khi học viên tự đặt. */
function apiAdminBook(token, studentId, requests, rid) {
  return apiWrap_('apiAdminBook', function () {
    var u = requireRole_(token, 'ADMIN');
    return idem_(u.user_id + '|adminbook', rid, function () {
      // Học viên và tutor được chọn đều phải là đúng người trang đã hiện (F1).
      var bad = null, seen = seenRow_('USERS', studentId), s = seen.reason ? null : userById_(seen.id);
      if (seen.reason) return adminFail_(seen.reason, 'ad.r.STALE');
      if (!s || s.role !== 'STUDENT') return { ok: false, reason: REASONS.NOT_FOUND };
      var reqs = (Array.isArray(requests) ? requests : []).map(function (r) {
        if (!r || !r.tutorId) return r;
        var t = seenRow_('USERS', r.tutorId);
        if (t.reason) bad = t.reason;
        return { date: r.date, slot: r.slot, tutorId: t.id };
      });
      if (bad) return adminFail_(bad, 'ad.r.STALE');
      var res = bookSessionsFor_(s.user_id, reqs, u.email, { override: true, requestId: rid });
      res.forEach(function (r) { if (!r.ok) { r.msg = adminReasonPair_(r.reason); r.message = r.msg.vi; } });
      return { ok: true, data: res };
    });
  });
}

/** expect: loại hậu quả trang đang hiện (BL228). Trang cũ gọi (token, id, reason, rid), không có expect. */
function apiAdminCancel(token, bookingId, reason, expect, rid) {
  if (rid === undefined) { rid = expect; expect = ''; }
  return apiWrap_('apiAdminCancel', function () {
    var u = requireRole_(token, 'ADMIN');
    return idem_(u.user_id + '|admincancel', rid, function () { return adminCancelRun_(u, bookingId, reason, expect); });
  });
}
function adminCancelRun_(u, bookingId, reason, expect) {
    // Chunk 5M: mốc 15:00 hôm trước xét theo lúc admin bấm (trước khi chờ khoá), giống dropdown trong Sheets.
    var at = getNow_();
    // Vòng 2 N1: chữ mặc định trong ô lý do (tiếng Việt hoặc tiếng Anh, kể cả bản admin sửa trong CONTENT) là "không ghi lý do":
    // lưu mã cố định 'Admin huỷ' để trang hiện theo ngôn ngữ (ad.reason.ADMIN), thông báo tiếng Anh dùng câu tiếng Anh.
    var raw = String(reason || '').trim().substring(0, 200), low = raw.toLowerCase();
    var defs = ['Admin huỷ', 'Cancelled by admin', contentText_('ad.cancel_reason_default', null, 'vi'), contentText_('ad.cancel_reason_default', null, 'en')].map(function (x) { return String(x || '').trim().toLowerCase(); });
    var isDefault = !raw || defs.indexOf(low) !== -1, why = isDefault ? 'Admin huỷ' : raw;
    // F1: chỉ huỷ đúng buổi trang đang hiện; tra và huỷ trong cùng một lượt khoá.
    return withLock_(function () {
    var seen = seenRow_('BOOKINGS', bookingId);
    if (seen.reason) return adminFail_('STALE', 'ad.r.STALE');
    var cur = table_('BOOKINGS').byId(seen.id);
    if (cur && /^CANCELLED/.test(cur.status)) {
      var f = adminFail_(REASONS.INVALID_INPUT, 'ad.cancel_already', { id: cur.booking_id, status: contentText_('ad.st.' + cur.status, null, 'vi') });
      f.msg.en = contentText_('ad.cancel_already', { id: cur.booking_id, status: contentText_('ad.st.' + cur.status, null, 'en') }, 'en');
      return f;
    }
    if (cur && !(slotStart_(cur.date, cur.slot) > getNow_())) return adminFail_(REASONS.INVALID_INPUT, 'ad.cancel_started');
    // Hạn huỷ qua khi hộp thoại đang mở: chưa huỷ gì, trang đọc lại buổi rồi hỏi lại với đúng hậu quả.
    if (cur && expect && adminCancelKind_(cur, at) !== expect) return adminFail_('CANCEL_CHANGED', 'ad.cancel_changed');
    return adminCancelBooking_(seen.id, u.email, why, at);
    });
}

/** Thoát mọi thiết bị của một tutor hoặc học viên (mất điện thoại, nghỉ việc). Không dùng cho tài khoản admin. */
function apiAdminLogoutUser(token, id) {
  return apiWrap_('apiAdminLogoutUser', function () {
    var a = requireRole_(token, 'ADMIN'), seen = seenRow_('USERS', id);
    if (seen.reason) return adminFail_(seen.reason, 'ad.r.STALE');
    var u = userById_(seen.id);
    if (!u || (u.role !== 'TUTOR' && u.role !== 'STUDENT')) return { ok: false, reason: REASONS.NOT_FOUND };
    var r = logoutAll_(u, a.email);
    return { ok: true, data: { count: r.count } };
  });
}

// ── Nhật ký (chunk 5I): dòng xem trước, bấm mở đọc đủ ──

var LOG_PREVIEW_CHARS_ = 160;
/** Chi tiết dòng nhật ký gửi đủ cho trang admin tối đa chừng này ký tự (dòng TEMPLATE_DEDUPE_TEXT của Setup.gs phải nhỏ hơn số này, nếu không trang cắt im lặng). */
var LOG_DETAIL_FULL_MAX_ = 20000;
function logTime_(l) { var t = l.time instanceof Date ? l.time : new Date(l.time); return isNaN(t.getTime()) ? null : t; }
/** Một dòng nhật ký cho trang admin. full: gửi đủ chi tiết (mở đọc), không thì cắt còn LOG_PREVIEW_CHARS_. */
function adminLogView_(l, full) {
  var t = logTime_(l), d = String(l.detail || '');
  return { row: l._row, ts: t ? t.getTime() : 0, time: t ? fmtDateTime_(t) : String(l.time || ''), actor: String(l.actor || ''), action: String(l.action || ''),
    entity: String(l.entity || ''), entityId: String(l.entity_id || ''), detail: full ? d.substring(0, LOG_DETAIL_FULL_MAX_) : d.substring(0, LOG_PREVIEW_CHARS_), more: !full && d.length > LOG_PREVIEW_CHARS_,
    h: logHash_(l) };
}
/** Mã băm ngắn của chữ ký (trình duyệt gửi lại khi mở một dòng, để không mở nhầm dòng cùng giờ, cùng hành động). */
function logHash_(l) { return shortHash_(logSig_(l)); }
function shortHash_(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
/** Ai làm: hệ thống (SYSTEM, job, trống) hay người (có email; ADMIN là admin sửa trong Sheets khi Google không cho biết email). */
/** Chữ ký nội dung của một dòng nhật ký (phân biệt các dòng cùng một giây khi phân trang). */
function logSig_(l) { return [l.action, l.actor, l.entity, l.entity_id, String(l.detail || '')].join('|'); }
function logIsSystem_(l) { var a = String(l.actor || '').trim(); return !a || a === 'SYSTEM'; }

/**
 * Nhật ký mới nhất trước, chỉ LOG_KEEP_DAYS ngày gần nhất. Thứ tự cố định theo nội dung: thời gian giảm dần, cùng
 * thời gian thì theo chữ ký nội dung, dòng giống hệt nhau thì theo hàng.
 * q: { text, acts (mã hành động có nhãn khớp chữ tìm, trình duyệt gửi), sys (chữ tìm khớp nhãn "Hệ thống"), who ('people' | 'system' | ''),
 *      cursor (con trỏ "Xem thêm" lấy từ lần trước: { ts, sig, n }), limit }.
 * Soát 5I A9, vòng 2 N2: con trỏ là vị trí trong thứ tự trên (mốc giờ, chữ ký, số bản giống hệt đã thấy), không theo số hàng và
 * không giới hạn số dòng cùng một mốc giờ (STAGING giả lập giờ: mọi dòng cùng mốc), nên dời hàng, sắp xếp tab, lưu trữ giữa hai
 * lần bấm không làm trùng, sót hay lặp.
 */
function adminLogQuery_(q) {
  q = q || {};
  var text = String(q.text || '').trim().toLowerCase(), limit = Math.min(Number(q.limit) || 100, 300);
  var acts = {}; (Array.isArray(q.acts) ? q.acts : []).slice(0, 200).forEach(function (a) { acts[String(a)] = true; });
  var cur = q.cursor && typeof q.cursor === 'object' ? { ts: Number(q.cursor.ts) || 0, sig: String(q.cursor.sig || ''), n: Math.max(0, Number(q.cursor.n) || 0) } : null;
  var who = q.who === 'people' || q.who === 'system' ? q.who : '', since = addDays_(toMidnight_(getNow_()), -activityKeepDays_()).getTime();
  var list = [];
  table_('ACTIVITY_LOG').all().forEach(function (l) {
    var t = logTime_(l), ts = t ? t.getTime() : 0;
    if (t && ts < since) return;   // cũ hơn khoảng giữ: đang chờ job đêm chuyển sang file lưu trữ
    if (who && (who === 'system') !== logIsSystem_(l)) return;
    if (text && !acts[String(l.action)] && !(q.sys && logIsSystem_(l)) && !(q.admin && String(l.actor) === 'ADMIN') && [l.actor, l.action, l.entity, l.entity_id, l.detail].join(' ').toLowerCase().indexOf(text) === -1) return;
    list.push({ l: l, ts: ts, sig: logSig_(l) });
  });
  list.sort(function (a, b) { return b.ts - a.ts || (a.sig < b.sig ? -1 : a.sig > b.sig ? 1 : b.l._row - a.l._row); });
  var rest = list;
  if (cur && cur.ts) {
    var skip = cur.n;
    rest = list.filter(function (x) {
      if (x.ts !== cur.ts) return x.ts < cur.ts;
      if (x.sig !== cur.sig) return x.sig > cur.sig;
      if (skip > 0) { skip--; return false; }
      return true;
    });
  }
  var page = rest.slice(0, limit), items = adminLogViews_(page.map(function (x) { return x.l; }), false), next = null;
  if (rest.length > limit && page.length) {
    var last = page[page.length - 1], n = page.filter(function (x) { return x.ts === last.ts && x.sig === last.sig; }).length;
    if (cur && cur.ts === last.ts && cur.sig === last.sig) n += cur.n;
    next = { ts: last.ts, sig: last.sig, n: n };
  }
  return { items: items, total: list.length, next: next, days: activityKeepDays_() };
}

function apiAdminLog(token, q) {
  return apiWrap_('apiAdminLog', function () {
    requireRole_(token, 'ADMIN');
    return { ok: true, data: adminLogQuery_(q) };
  });
}

/**
 * Một dòng nhật ký đầy đủ. row + ts + action + h: hàng, mốc giờ, hành động, mã băm nội dung đã thấy ở danh sách; tab bị sắp xếp
 * lại thì tìm theo mốc giờ, hành động và mã băm (soát vòng 2 N2: không mở nhầm dòng cùng giờ, cùng hành động).
 */
function apiAdminLogEntry(token, row, ts, action, h) {
  return apiWrap_('apiAdminLogEntry', function () {
    requireRole_(token, 'ADMIN');
    var rows = table_('ACTIVITY_LOG').all(), want = Number(ts) || 0, act = String(action || '');
    var hh = h ? String(h) : '';
    var match = function (l) { var t = logTime_(l); return (t ? t.getTime() : 0) === want && String(l.action) === act && (!hh || logHash_(l) === hh); };
    var l = rows.filter(function (x) { return x._row === Number(row); })[0];
    if (!l || !match(l)) l = rows.filter(match)[0];
    if (!l) return { ok: false, reason: REASONS.NOT_FOUND };
    var v = adminLogViews_([l], true)[0];
    v.link = rowLink_('ACTIVITY_LOG', l._row);
    return { ok: true, data: v };
  });
}
