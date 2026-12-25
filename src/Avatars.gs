/**
 * Avatars.gs · Ảnh đại diện tuỳ chọn (8.2.0, hợp đồng mục 4). Không có ảnh thì trang hiện ảnh ẩn danh.
 *
 * Ảnh là data URL nhỏ ở tab AVATARS (mỗi người một dòng); USERS.avatar_at là dấu phiên bản để trình duyệt nhớ ảnh.
 * Ai thấy ảnh của ai (D4): admin thấy hết; mỗi người thấy của mình; học viên và tutor có buổi chung thấy của nhau.
 */

var AVATAR_MAX_CHARS_ = 16000;
var AVATAR_MAX_IDS_ = 60;

/** Dấu phiên bản ảnh của một người (trình duyệt nhớ ảnh theo dấu này). Trống = chưa có ảnh. */
function avatarAt_(user) {
  var at = user && user.avatar_at ? new Date(user.avatar_at).getTime() : NaN;
  return isNaN(at) ? '' : String(at);
}

/** Hàm thuần: những id người gọi được thấy ảnh, trong số ids hỏi. */
function avatarAllowed_(viewer, ids, bookings) {
  var out = {}, partner = {};
  if (viewer.role !== 'ADMIN') bookings.forEach(function (b) {
    if (viewer.role === 'STUDENT' && b.student_id === viewer.user_id) partner[b.tutor_id] = true;
    if (viewer.role === 'TUTOR' && b.tutor_id === viewer.user_id) partner[b.student_id] = true;
  });
  ids.forEach(function (id) { if (viewer.role === 'ADMIN' || id === viewer.user_id || partner[id]) out[id] = true; });
  return out;
}

/** Hàm thuần: data URL png, jpeg, webp có chữ ký tệp đúng với kiểu khai. */
function avatarValid_(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length > AVATAR_MAX_CHARS_) return false;
  var m = dataUrl.match(/^data:image\/(png|jpeg|webp);base64,((?:[A-Za-z0-9+\/]{4})+(?:[A-Za-z0-9+\/]{2}==|[A-Za-z0-9+\/]{3}=)?)$/);
  if (!m) return false;
  var bytes = Utilities.base64Decode(m[2].substring(0, 16)).map(function (x) { return x & 255; });
  var has = function (at, sig) { return sig.every(function (v, i) { return bytes[at + i] === v; }); };
  if (m[1] === 'png') return has(0, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  if (m[1] === 'jpeg') return has(0, [0xFF, 0xD8, 0xFF]);
  return has(0, [0x52, 0x49, 0x46, 0x46]) && has(8, [0x57, 0x45, 0x42, 0x50]);   // RIFF....WEBP
}

/** data: { id: { at, data } }, chỉ những id người gọi được phép thấy và đã có ảnh. ids tối đa 60. */
function apiAvatars(token, ids) {
  return apiWrap_('apiAvatars', function () {
    var u = requireRole_(token, null);
    if (!Array.isArray(ids) || ids.length > AVATAR_MAX_IDS_) return { ok: false, reason: REASONS.INVALID_INPUT };
    var allowed = avatarAllowed_(u, ids.map(str_), u.role === 'ADMIN' ? [] : table_('BOOKINGS').all()), at = {}, out = {};
    table_('USERS').all().forEach(function (x) { if (allowed[x.user_id] && avatarAt_(x)) at[x.user_id] = avatarAt_(x); });
    if (Object.keys(at).length) table_('AVATARS').all().forEach(function (a) { if (at[a.user_id] && a.data) out[a.user_id] = { at: at[a.user_id], data: a.data }; });
    return { ok: true, data: out };
  });
}

/** dataUrl: ảnh png, jpeg, webp dạng data URL (tối đa 16.000 ký tự); '' = bỏ ảnh. data: { at }. */
function apiSetAvatar(token, dataUrl, rid) {
  return apiWrap_('apiSetAvatar', function () {
    var u = requireRole_(token, null);
    // Admin không bao giờ bị bảo trì chặn (luật 47): kiểm sau khi biết vai trò.
    if (u.role !== 'ADMIN') { var mb = maintBlock_('apiSetAvatar'); if (mb) return mb; }
    if (dataUrl !== '' && !avatarValid_(dataUrl)) return { ok: false, reason: REASONS.INVALID_INPUT };
    return idem_(u.user_id + '|avatar', rid, function () { return { ok: true, data: { at: setAvatar_(u.user_id, dataUrl) } }; });
  });
}

/** Ghi ảnh ('' = bỏ). Trả dấu phiên bản mới. */
function setAvatar_(userId, dataUrl) {
  return withLock_(function () {
    var now = getNow_(), t = table_('AVATARS'), row = t.byId(userId), patch = { data: dataUrl, updated_at: now };
    if (row) t.update(row, patch); else if (dataUrl) t.insert(Object.assign({ user_id: userId }, patch));
    var users = table_('USERS'), user = users.byId(userId);
    users.update(user, { avatar_at: dataUrl ? now : '' });
    return avatarAt_(user);
  });
}
