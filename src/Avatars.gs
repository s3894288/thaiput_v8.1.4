/**
 * Avatars.gs · Ảnh đại diện tuỳ chọn (8.2.0, hợp đồng mục 4). Không có ảnh thì trang hiện ảnh ẩn danh.
 * Bản khung: hai API trả dạng rỗng, chưa đọc, chưa ghi tab AVATARS.
 */

/** Dấu phiên bản ảnh của một người (trình duyệt nhớ ảnh theo dấu này). Trống = chưa có ảnh. */
function avatarAt_(user) {
  var at = user && user.avatar_at ? new Date(user.avatar_at).getTime() : NaN;
  return isNaN(at) ? '' : String(at);
}

/** data: { id: { at, data } }, chỉ những id người gọi được phép thấy. ids tối đa 60. */
function apiAvatars(token, ids) {
  return apiWrap_('apiAvatars', function () {
    requireRole_(token, null);
    return { ok: true, data: {} };
  });
}

/** dataUrl: ảnh png, jpeg, webp dạng data URL (tối đa 16.000 ký tự); '' = bỏ ảnh. data: { at }. */
function apiSetAvatar(token, dataUrl, rid) {
  return apiWrap_('apiSetAvatar', function () {
    var u = requireRole_(token, null);
    // Admin không bao giờ bị bảo trì chặn (luật 47): kiểm sau khi biết vai trò.
    if (u.role !== 'ADMIN') { var mb = maintBlock_('apiSetAvatar'); if (mb) return mb; }
    return { ok: true, data: { at: avatarAt_(u) } };
  });
}
