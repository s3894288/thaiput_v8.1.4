/**
 * UserDelete.gs · Menu "Admin xóa users" (8.2.0, DECISIONS D3): xoá mọi dữ liệu của các user đang chọn ở USERS.
 *
 * Thứ tự: lập kế hoạch bằng hàm thuần (userDeletePlan_) → xem trước, xác nhận 2 lần → sao lưu (hỏng thì dừng) →
 * khoá tài khoản và ghi việc đang làm (Script Property USERDEL_OPEN) → bỏ ảnh chuyển khoản vào thùng rác, gỡ sự kiện Calendar
 * sắp tới (không gửi thư) → xoá dòng (USERS xoá cuối) → một dòng nhật ký không chứa email.
 * Bị cắt giữa chừng: chạy menu lại là làm tiếp; mọi bước chạy lại được. Nhật ký, email, thông báo xoá TRƯỚC các dòng mà chúng
 * trỏ tới, nên lần chạy tiếp vẫn suy ra được những gì còn phải xoá.
 * Chặn: admin; email dùng chung với tài khoản không được chọn; tutor có buổi với học viên không được chọn xoá cùng (D3).
 * Không sửa: file lưu trữ (luật 46), bản sao lưu, file CSV và file xuất dữ liệu đã tạo trước đó.
 * Đây là ngoại lệ của CLAUDE.md luật 10.
 */

var USERDEL_KEY_ = 'USERDEL_OPEN';
/** Thứ tự xoá. USERS cuối cùng. */
var USERDEL_TABS_ = ['ACTIVITY_LOG', 'NOTIFICATIONS', 'MAIL_LOG', 'AUTH', 'AVATARS', 'AVAILABILITY', 'BOOKINGS', 'PAYMENTS', 'STUDENT_PACKAGES', 'REGISTRATIONS', 'USERS'];

function userDeleteSet_(list) { var o = {}; list.forEach(function (x) { if (x) o[String(x)] = true; }); return o; }
/** Mã (S0001, BK000001...) và email nằm trong một ô chữ. */
function userDeleteTokens_(text) { return String(text || '').match(/\b(?:S|T|A|BK|SP|R|PM|AV)\d+\b/g) || []; }
function userDeleteEmails_(text) { return (String(text || '').toLowerCase().match(/[^\s,;:"'<>()\[\]{}|=]+@[a-z0-9.\-]+[a-z0-9]/g) || []); }
/** Mã file Drive trong link ảnh. */
function userDeleteFileId_(url) { var m = String(url || '').match(/\/d\/([A-Za-z0-9_\-]+)|[?&]id=([A-Za-z0-9_\-]+)/); return m ? m[1] || m[2] : ''; }

/**
 * Hàm thuần: toàn bộ kế hoạch xoá, chưa đụng gì.
 * data: { <TÊN TAB>: các dòng } cho mọi tab trong USERDEL_TABS_. ids: mã user chọn xoá.
 * opts: { adminEmails, now, resume, regs: email và mã đăng ký của lượt dở (null khi chạy mới) }.
 * D28: đăng ký, ảnh, thư gắn với người bị xoá qua mọi liên kết: email hiện tại, reg_id ở gói và thanh toán, email ghi trong các đăng ký đó.
 * Đăng ký, địa chỉ đang gắn với người ở lại thì giữ; thứ không gắn được nêu ở unlinked để admin kiểm.
 * Trả { ok, errors (câu chặn), ids, emails, regs, unlinked (câu), people, match: { tab: dòng có bị xoá không }, entity: { mã bị xoá: true }, counts, files: [{ id, regId }],
 *       events: [mã sự kiện], upcoming (buổi sắp tới sẽ biến mất khỏi lịch của tutor không bị xoá) }.
 */
function userDeletePlan_(data, ids, opts) {
  var idSet = userDeleteSet_(ids), errors = [];
  var people = data.USERS.filter(function (u) { return idSet[u.user_id]; });
  var norm = function (x) { return String(x || '').trim().toLowerCase(); };
  var current = userDeleteSet_(people.map(function (u) { return norm(u.email); }));
  if (!ids.length) errors.push('Chưa chọn user nào.');
  if (!opts.resume) ids.forEach(function (id) { if (!people.some(function (u) { return u.user_id === id; })) errors.push('Không thấy user ' + id + ' trong tab USERS.'); });
  var admins = userDeleteSet_((opts.adminEmails || []).map(norm));
  people.forEach(function (u) {
    if (u.role === 'ADMIN' || admins[String(u.email || '').trim().toLowerCase()]) errors.push(u.name + ' (' + u.user_id + ') là admin hoặc dùng email admin: không xoá được.');
  });
  data.USERS.forEach(function (u) {
    var e = norm(u.email);
    if (e && current[e] && !idSet[u.user_id]) errors.push(u.name + ' (' + u.user_id + ') dùng chung email với user đang xoá: chọn cả hai hoặc sửa email trước.');
  });
  var names = {}; data.USERS.forEach(function (u) { names[u.user_id] = u.name; });
  people.filter(function (u) { return u.role === 'TUTOR'; }).forEach(function (t) {
    var others = {};
    data.BOOKINGS.forEach(function (b) { if (b.tutor_id === t.user_id && !idSet[b.student_id]) others[b.student_id] = (others[b.student_id] || 0) + 1; });
    var list = Object.keys(others).sort().map(function (s) { return (names[s] || '?') + ' (' + s + ', ' + others[s] + ' buổi)'; });
    if (list.length) errors.push('Tutor ' + t.name + ' (' + t.user_id + ') có buổi với học viên không được chọn xoá cùng: ' + list.join(', ') + '.');
  });

  // Đăng ký gắn qua reg_id với người bị xoá (mine) và với người ở lại (theirs).
  var mine = userDeleteSet_(opts.regs || []), theirs = {};
  ['STUDENT_PACKAGES', 'PAYMENTS'].forEach(function (t) { data[t].forEach(function (r) { if (r.reg_id) (idSet[r.student_id] ? mine : theirs)[r.reg_id] = true; }); });
  // Địa chỉ đang thuộc người khác (tài khoản, đăng ký của người ở lại, admin): không xoá gì theo địa chỉ đó.
  var taken = userDeleteSet_(Object.keys(admins).concat(data.USERS.filter(function (u) { return !idSet[u.user_id]; }).map(function (u) { return norm(u.email); }),
    data.REGISTRATIONS.filter(function (r) { return theirs[r.reg_id] && !mine[r.reg_id]; }).map(function (r) { return norm(r.email); })));
  var found = data.REGISTRATIONS.filter(function (r) { return mine[r.reg_id]; }).map(function (r) { return norm(r.email); }).concat(opts.resume || []);
  var emails = userDeleteSet_(Object.keys(current).concat(found.filter(function (e) { return !taken[e]; })));
  var shared = userDeleteSet_(found.filter(function (e) { return taken[e] && !current[e]; }));

  var match = {
    USERS: function (r) { return !!idSet[r.user_id]; },
    AUTH: function (r) { return !!idSet[r.user_id]; },
    AVATARS: function (r) { return !!idSet[r.user_id]; },
    AVAILABILITY: function (r) { return !!idSet[r.tutor_id]; },
    BOOKINGS: function (r) { return !!(idSet[r.student_id] || idSet[r.tutor_id]); },
    PAYMENTS: function (r) { return !!idSet[r.student_id]; },
    STUDENT_PACKAGES: function (r) { return !!idSet[r.student_id]; },
    REGISTRATIONS: function (r) { return !theirs[r.reg_id] && !!(mine[r.reg_id] || emails[norm(r.email)]); }
  };
  // Mọi mã thuộc về người bị xoá (user, buổi, gói, đăng ký, khoản thu, giờ rảnh): để tìm nhật ký, thông báo liên quan.
  var entity = userDeleteSet_(ids), gone = {};
  [['BOOKINGS', 'booking_id'], ['STUDENT_PACKAGES', 'sp_id'], ['REGISTRATIONS', 'reg_id'], ['PAYMENTS', 'payment_id'], ['AVAILABILITY', 'avail_id']].forEach(function (x) {
    gone[x[0]] = data[x[0]].filter(match[x[0]]);
    gone[x[0]].forEach(function (r) { entity[r[x[1]]] = true; });
  });
  var mentions = function () {
    return Array.prototype.some.call(arguments, function (text) {
      return userDeleteTokens_(text).some(function (t) { return entity[t]; }) || userDeleteEmails_(text).some(function (e) { return emails[e]; });
    });
  };
  // Dòng USERS_DELETED của đúng lượt này (bị cắt sau khi đã ghi) được ghi lại; của lượt khác giữ nguyên.
  match.ACTIVITY_LOG = function (r) { return r.action === 'USERS_DELETED' ? r.entity_id === ids.join(',') : mentions(r.actor, r.entity_id, r.detail); };
  match.NOTIFICATIONS = function (r) { return mentions(r.actor, r.student_id, r.tutor_id, r.entity_id, r.message, r.message_en); };
  match.MAIL_LOG = function (r) { return mentions(r.to, r.subject); };

  var counts = {}; USERDEL_TABS_.forEach(function (t) { counts[t] = data[t].filter(match[t]).length; });
  // Ảnh chuyển khoản: chỉ file mà không dòng nào ở lại còn trỏ tới.
  var kept = {}, files = [], seen = {};
  ['REGISTRATIONS', 'PAYMENTS'].forEach(function (t) { data[t].forEach(function (r) { if (!match[t](r)) kept[userDeleteFileId_(r.screenshot_url)] = true; }); });
  gone.REGISTRATIONS.concat(data.PAYMENTS.filter(match.PAYMENTS)).forEach(function (r) {
    var id = userDeleteFileId_(r.screenshot_url);
    if (id && !kept[id] && !seen[id]) { seen[id] = true; files.push({ id: id, regId: r.reg_id }); }
  });
  var events = [], upcoming = 0;
  gone.BOOKINGS.forEach(function (b) {
    var future = b.date instanceof Date && slotStart_(b.date, b.slot) > opts.now;
    if (future && !idSet[b.tutor_id] && isHolding_(b.status)) upcoming++;
    if (calState_(b) !== CAL_STATE.CANCEL_PENDING && !(future && (b.event_id || Number(b.cal_attempts || 0) > 0))) return;
    events.push(b.event_id || lessonEventId_(b));
  });
  // Không gắn được: đăng ký ở lại có cùng tên, số điện thoại hay địa chỉ cũ nay của người khác; thư tới địa chỉ cũ đó.
  var phoneOf = function (x) { return String(normalizePhone_(x.phone).phone || ''); }, person = people.concat(gone.REGISTRATIONS);
  var phones = userDeleteSet_(person.map(phoneOf)), fullNames = userDeleteSet_(person.map(function (x) { return norm(x.name); }));
  var unlinked = data.REGISTRATIONS.filter(function (r) {
    return !match.REGISTRATIONS(r) && (mine[r.reg_id] || (!theirs[r.reg_id] && !!(phones[phoneOf(r)] || fullNames[norm(r.name)] || shared[norm(r.email)])));
  }).map(function (r) { return 'Đăng ký ' + r.reg_id + ' (' + r.name + ', ' + r.email + ')'; });
  Object.keys(shared).forEach(function (e) {
    var n = data.MAIL_LOG.filter(function (r) { return norm(r.to) === e && !match.MAIL_LOG(r); }).length;
    if (n) unlinked.push(n + ' thư trong MAIL_LOG gửi tới ' + e + ' (địa chỉ cũ, nay gắn với người khác)');
  });
  return { ok: !errors.length, errors: errors, ids: ids, emails: Object.keys(emails), regs: Object.keys(mine), unlinked: unlinked, people: people.map(function (u) { return { id: u.user_id, name: u.name, role: u.role }; }),
    match: match, entity: entity, counts: counts, files: files, events: events, upcoming: upcoming };
}

function userDeleteData_() {
  var data = {};
  USERDEL_TABS_.forEach(function (t) { data[t] = archiveTabExists_(t) ? table_(t).all() : []; });
  return data;
}
/** Việc xoá đang dở: { ids, emails, regs } hoặc null. */
function userDeleteOpen_() { var v = props_().getProperty(USERDEL_KEY_); return v ? JSON.parse(v) : null; }
/** Kế hoạch từ dữ liệu hiện tại; có lượt dở thì theo đúng danh sách của lượt đó. */
function userDeleteCurrentPlan_(ids) {
  var open = userDeleteOpen_();
  return userDeletePlan_(userDeleteData_(), open ? open.ids : ids, { adminEmails: adminEmails_(), now: getNow_(), resume: open ? open.emails : null, regs: open ? open.regs : null });
}
function userDeletePhrase_(ids) { return 'XOA ' + ids.length + ' USER ' + getEnv_(); }

/** Ảnh vào thùng rác. Chỉ file trong thư mục Uploads hoặc đúng tên ảnh của đăng ký (link sửa tay không kéo theo file khác). */
function userDeleteTrashFiles_(files) {
  var out = { trashed: 0, failed: [] }, uploads = String(cfg_('UPLOADS_FOLDER_ID') || '');
  files.forEach(function (f) {
    try {
      var file = DriveApp.getFileById(f.id), ours = !!f.regId && file.getName().indexOf(f.regId + '_') === 0;
      for (var it = file.getParents(); !ours && it.hasNext();) ours = it.next().getId() === uploads;
      if (!ours) { out.failed.push(f.id); return; }
      file.setTrashed(true); out.trashed++;
    } catch (e) { Logger.log('Không bỏ được ảnh ' + f.id + ' vào thùng rác: ' + e.message); out.failed.push(f.id); }
  });
  return out;
}
/** Gỡ sự kiện, không gửi thư. Đã gỡ rồi thì coi là xong. Trả { removed, failed }. */
function userDeleteRemoveEvents_(events) {
  var out = { removed: 0, failed: [] };
  events.forEach(function (id) {
    try { Calendar.Events.remove(lessonCalendarId_(), id, { sendUpdates: 'none' }); out.removed++; }
    catch (e) { if (!isGoneError_(e)) { Logger.log('Gỡ sự kiện ' + id + ' lỗi: ' + e.message); out.failed.push(id); } }
  });
  return out;
}
/** Script Property theo mã (COMPNEXT_BK..., COMPPEND_BK..., PKGADM_SP..., STUCK_BK...): xoá khoá có đoạn đúng bằng một mã đã xoá. */
function userDeleteProps_(entityIds) {
  var p = props_();
  Object.keys(p.getProperties()).forEach(function (k) {
    if (!/^(ID_FLOOR|HIDDEN|PURGE_OPEN|ARCH_)/.test(k) && k.split(/[_,]/).some(function (part) { return entityIds[part]; })) p.deleteProperty(k);
  });
}

/**
 * Xoá dòng của mọi tab theo kế hoạch. Gọi trong withLock_. Trả { tab: số dòng đã xoá }.
 * Mốc mã và Script Property làm TRƯỚC khi xoá dòng: bị cắt giữa chừng thì lượt sau không còn dòng để suy ra mã.
 */
function userDeleteRowsInLock_(plan) {
  var tabs = USERDEL_TABS_.filter(archiveTabExists_), counts = {};
  // Mã đã xoá không cấp lại (sự kiện Calendar, bộ đệm trang của người khác không nhận nhầm).
  tabs.forEach(function (tab) {
    var gone = table_(tab).filter(plan.match[tab]);
    if (tab !== 'USERS') { bumpIdFloor_(tab, gone); return; }
    var top = gone.reduce(function (m, u) { return Math.max(m, Number(String(u.user_id).replace(/\D/g, '')) || 0); }, idFloor_('USERS'));
    props_().setProperty('ID_FLOOR_USERS', String(top)); ID_FLOOR_MEMO_ = {};
  });
  userDeleteProps_(plan.entity);
  tabs.forEach(function (tab) {
    var rowMap = {};
    counts[tab] = purgeRows_(tab, function (r) { return !plan.match[tab](r); }, { rowMap: rowMap });
    if (counts[tab]) shiftRowLinksInLock_(tab, rowMap);
  });
  return counts;
}

/**
 * Xoá users (bước xác nhận đã qua: phrase phải đúng userDeletePhrase_). ids bỏ qua khi đang có lượt dở.
 * Trả { ok, backup, counts, files, events } hoặc { ok: false, error }.
 */
function deleteUsers_(ids, phrase, actor) {
  var open = userDeleteOpen_();
  if (open) ids = open.ids;
  if (String(phrase || '').trim() !== userDeletePhrase_(ids)) return { ok: false, error: 'Câu xác nhận không đúng. Không xoá gì.' };
  var backup;
  try { backup = backupDbCopy_('TRUOC_KHI_XOA_USER'); }
  catch (e) { return { ok: false, error: 'Không sao lưu được (' + e.message + '). Không xoá gì. Kiểm tra CONFIG BACKUP_FOLDER_ID.' }; }
  try { props_().setProperty('CAL_PAUSED_UNTIL', String(realNowMs_() + 600000)); } catch (e) { }
  var actorId = (userByEmail_(actor) || {}).user_id || 'ADMIN', sessions = [], userIds = ids.slice(), plan, counts, files, events;
  try {
    var blocked = withLock_(function () {
      purgeRecoverAll_();
      plan = userDeleteCurrentPlan_(ids);
      if (!plan.ok) { props_().deleteProperty(USERDEL_KEY_); return plan.errors.join('\n'); }
      props_().setProperty(USERDEL_KEY_, JSON.stringify({ ids: plan.ids, emails: plan.emails, regs: plan.regs }));
      var users = table_('USERS');
      users.filter(plan.match.USERS).forEach(function (u) { if (u.status !== USER_STATUS.DISABLED) users.update(u, { status: USER_STATUS.DISABLED }); });
      table_('AUTH').filter(plan.match.AUTH).forEach(function (a) { sessions.push(a.token_hash); });
      return '';
    });
    if (blocked) return { ok: false, error: blocked + '\nKhông xoá gì thêm.' };
    forgetSessions_(sessions, userIds);
    files = userDeleteTrashFiles_(plan.files);
    events = userDeleteRemoveEvents_(plan.events);
    if (events.failed.length) return { ok: false, error: 'Gỡ sự kiện Calendar lỗi (' + events.failed.length + '). Tài khoản đã khoá, chưa xoá dòng nào: chạy lại menu để làm tiếp.' };
    var queued = [];
    var late = withLock_(function () {
      queued = drainLogQueue_(true);
      flushDb_();
      var fresh = userDeleteCurrentPlan_(ids);
      if (!fresh.ok) return fresh.errors.join('\n');
      counts = userDeleteRowsInLock_(fresh);
      markSlotsDirty_();
      logActivity_(actorId, 'USERS_DELETED', 'USER', fresh.ids.join(','), { rows: counts, files: files.trashed, events: events.removed, backup: backup });
      flushDb_();
      SpreadsheetApp.flush();
      props_().deleteProperty(USERDEL_KEY_);
      return '';
    });
    if (late) return { ok: false, error: late + '\nTài khoản đã khoá, chưa xoá dòng nào.' };
    forgetLogQueue_(queued);
  } finally { forgetSessions_(sessions, userIds); }
  return { ok: true, backup: backup, counts: counts, files: files, events: events };
}

function userDeletePreview_(plan) {
  return 'Sẽ XOÁ HẲN:\n' + plan.people.map(function (u) { return '  ' + u.name + ' (' + u.id + ', ' + u.role + ')'; }).join('\n') + '\n\nSố dòng từng tab:\n' +
    USERDEL_TABS_.map(function (t) { return '  ' + t + ': ' + plan.counts[t]; }).join('\n') +
    '\n\nẢnh chuyển khoản vào thùng rác: ' + plan.files.length + '\nSự kiện Calendar sắp tới bị gỡ (không gửi thư): ' + plan.events.length +
    (plan.upcoming ? '\nCHÚ Ý: ' + plan.upcoming + ' buổi sắp tới sẽ biến mất khỏi lịch của tutor ở lại, tutor KHÔNG nhận thư: báo tutor nếu cần.' : '') +
    (plan.unlinked.length ? '\n\nCHƯA GẮN ĐƯỢC với người bị xoá nên KHÔNG xoá (kiểm tay):\n  ' + plan.unlinked.join('\n  ') : '') +
    '\n\nKHÔNG đụng tới: file lưu trữ, bản sao lưu, file CSV và file xuất dữ liệu đã có.';
}

/** Menu Người dùng: xem trước, xác nhận 2 lần (lần hai gõ câu). Lượt trước bị cắt giữa chừng thì làm tiếp lượt đó. */
function menuDeleteUsers(e) { requireOperator_(e);
  var ui = SpreadsheetApp.getUi(), open = userDeleteOpen_(), ids = [];
  if (!open) { try { ids = selectedUserIds_(); } catch (x) { alert_(x.message); return null; } }
  var plan = userDeleteCurrentPlan_(ids);
  if (!plan.ok) {
    if (open) props_().deleteProperty(USERDEL_KEY_);
    alert_('Không xoá được:\n\n' + plan.errors.join('\n') + (open ? '\n\nĐã bỏ lượt xoá dở. Chọn lại dòng ở tab USERS rồi chạy lại.' : ''));
    return null;
  }
  var shown = plan.ids.map(function (id) { var u = userById_(id); return u ? seenKey_('USERS', u) : ''; });
  var title = open ? 'Admin xóa users: LÀM TIẾP lượt trước bị dở' : 'Admin xóa users: xem trước';
  if (ui.alert(title, userDeletePreview_(plan) + '\n\nTiếp tục?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return null;
  var r2 = ui.prompt('Xác nhận lần 2', 'KHÔNG HOÀN TÁC TRÊN SHEETS (chỉ khôi phục bằng bản sao lưu).\n\nGõ chính xác:  ' + userDeletePhrase_(plan.ids), ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return null;
  clearDbCache_();
  var moved = shown.some(function (k, i) { if (!k) return false; var seen = seenRow_('USERS', k); return !!seen.reason || seen.id !== plan.ids[i]; });
  if (moved) { alert_('Dữ liệu tab USERS vừa đổi trong lúc hỏi. Không xoá gì. Chạy lại menu.'); return null; }
  var r = deleteUsers_(plan.ids, r2.getResponseText(), adminActor_(e));
  if (!r.ok) { alert_(r.error); return r; }
  alert_('Đã xoá ' + plan.ids.join(', ') + '. Bản sao lưu: ' + r.backup + '\nẢnh vào thùng rác: ' + r.files.trashed +
    (r.files.failed.length ? ' (không bỏ được ' + r.files.failed.length + ' file, xoá tay: ' + r.files.failed.join(', ') + ')' : '') +
    '\nSự kiện đã gỡ: ' + r.events.removed + '\n\nTab REPORT_MONTH không tự làm mới: bấm menu Báo cáo để số liệu không còn người đã xoá.');
  return r;
}
