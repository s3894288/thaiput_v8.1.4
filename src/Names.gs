/**
 * Names.gs · Tách họ và tên ở tab USERS (8.2.4)
 *
 * Hai cột ho (họ và tên đệm) và ten (tên gọi) là CÔNG THỨC trong Sheets, tự đổi khi sửa cột name. Tên người Việt (học viên) đứng cuối,
 * tên người Thái (tutor) đứng đầu. Bỏ mã lớp ở đầu ("K7_", "A1-S13_"), chữ trong ngoặc và số ở cuối. Máy tách sai thì admin gõ đè
 * thẳng vào ô ten: hệ thống không ghi lại ô đã có chữ hay công thức. Lưới ở trang quản trị xếp A-Z theo ten.
 */

/** Hàm thuần, cùng luật với công thức: { ho, ten }. */
function nameParts_(name, role) {
  var s = String(name === null || name === undefined ? '' : name).replace(/^.*_/, '').replace(/\([^)]*\)/g, '').replace(/[ 0-9.,-]+$/, '').replace(/ +/g, ' ').trim();
  var m = role === 'TUTOR' ? s.match(/^([^ ]+) ?(.*)$/) : s.match(/^(.*?)([^ ]+)$/);
  if (!m) return { ho: '', ten: '' };
  return role === 'TUTOR' ? { ten: m[1], ho: m[2].trim() } : { ten: m[2], ho: m[1].trim() };
}
/** Công thức cho ô ho hoặc ten. Trỏ tới name bằng ROW() nên đúng cả khi admin sắp xếp hay hệ thống dời dòng. */
function nameFormula_(part, role, nameCol) {
  var s = 'TRIM(REGEXREPLACE(REGEXREPLACE(REGEXREPLACE(TO_TEXT(INDEX($' + nameCol + ':$' + nameCol + ',ROW())),"^.*_",""),"\\([^)]*\\)",""),"[ 0-9.,-]+$",""))';
  var ten = role === 'TUTOR' ? '"^[^ ]+"' : '"[^ ]+$"';
  return part === 'ten' ? '=IFERROR(REGEXEXTRACT(' + s + ',' + ten + '),"")' : '=TRIM(REGEXREPLACE(' + s + ',' + ten + ',""))';
}
/** Tên gọi để xếp A-Z: ô ten (kể cả admin gõ đè); ô trống hoặc công thức lỗi thì tự tách. */
function givenName_(u) {
  var v = String(u.ten === null || u.ten === undefined ? '' : u.ten).trim();
  return v && !/^[=#]/.test(v) ? v : nameParts_(u.name, u.role).ten;
}
/** Ghi công thức vào ô ho, ten còn trống của tutor và học viên. Ô đã có chữ hay công thức giữ nguyên. Gọi trong withLock_. Trả số ô ghi. */
function fillNamesInLock_() {
  var t = table_('USERS'), col = t.colIndex, n = 0;
  if (!('ho' in col) || !('ten' in col)) return 0;
  flushDb_();
  var rows = t.all().filter(function (u) { return u._row && String(u.name || '').trim() && (u.role === 'STUDENT' || u.role === 'TUTOR'); });
  if (!rows.length) return 0;
  var last = rows.reduce(function (m, u) { return Math.max(m, u._row); }, 2), letter = colLetter_(col.name + 1);
  ['ho', 'ten'].forEach(function (part) {
    var rg = t.sheet.getRange(2, col[part] + 1, last - 1, 1), vals = rg.getValues(), fx = rg.getFormulas(), hit = 0;
    var out = vals.map(function (v, i) { return [fx[i][0] || v[0]]; });
    rows.forEach(function (u) { var i = u._row - 2; if (out[i][0] === '') { out[i][0] = nameFormula_(part, u.role, letter); hit++; } });
    if (hit) { rg.setValues(out); n += hit; }
  });
  if (n) clearDbCache_();
  return n;
}
