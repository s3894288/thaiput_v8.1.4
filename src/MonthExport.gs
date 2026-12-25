/**
 * MonthExport.gs · Xuất dữ liệu thô từng tháng (8.2.0, hợp đồng mục 4).
 * Bản khung: trả dạng rỗng, chưa tạo file.
 */

/** month: 'yyyy-mm'. data: { url, name } của file vừa xuất. */
function apiAdminExportMonth(token, month, rid) {
  return apiWrap_('apiAdminExportMonth', function () {
    requireRole_(token, 'ADMIN');
    return { ok: true, data: { url: '', name: '' } };
  });
}
