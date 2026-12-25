/**
 * UserNotices.gs · Mục Thông báo của học viên, tutor và việc xoá lời nhắc đã xong (8.2.0, hợp đồng mục 4).
 * Bản khung: trả dạng rỗng.
 */

/** data: { items: [{ id, time, level: high|normal|low, icon, key, vars, bookingId, action }], unread, more }. */
function apiMyNotices(token, offset) {
  return apiWrap_('apiMyNotices', function () {
    var u = requireRole_(token, null);
    if (u.role !== 'STUDENT' && u.role !== 'TUTOR') return { ok: false, reason: REASONS.FORBIDDEN };
    return { ok: true, data: { items: [], unread: 0, more: false } };
  });
}

/** Đánh dấu đã xem (USERS.notif_seen_at). */
function apiMyNoticesSeen(token, rid) {
  return apiWrap_('apiMyNoticesSeen', function () {
    var u = requireRole_(token, null);
    if (u.role !== 'STUDENT' && u.role !== 'TUTOR') return { ok: false, reason: REASONS.FORBIDDEN };
    return idem_(u.user_id + '|noticesSeen', rid, function () { return { ok: true, data: {} }; });
  });
}

/** Job mỗi giờ, trong withLock_: xoá lời nhắc xác nhận buổi đã có kết quả. Trả số dòng đã xoá. */
function purgeSettledNoticesInLock_(now) {
  return 0;
}
