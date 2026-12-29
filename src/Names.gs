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
/**
 * Ghi công thức vào ô ho, ten còn trống của tutor và học viên. Gọi trong withLock_. Trả số ô ghi. Chỉ chạm vào đúng ô trống (gộp các
 * ô trống liền nhau thành một lần ghi) và đọc lại mã người, ô đó ngay trước khi ghi: admin đang gõ hay vừa sắp xếp tab thì bỏ qua lượt này.
 */
function fillNamesInLock_() {
  var t = table_('USERS'), col = t.colIndex, n = 0;
  if (!('ho' in col) || !('ten' in col)) return 0;
  flushDb_();
  var rows = t.all().filter(function (u) { return u._row && String(u.name || '').trim() && (u.role === 'STUDENT' || u.role === 'TUTOR'); });
  if (!rows.length) return 0;
  var first = rows.reduce(function (m, u) { return Math.min(m, u._row); }, rows[0]._row), last = rows.reduce(function (m, u) { return Math.max(m, u._row); }, 2), letter = colLetter_(col.name + 1);
  var blank = function (range) { var fx = range.getFormulas(); return range.getValues().map(function (v, i) { return !fx[i][0] && String(v[0]) === ''; }); };
  ['ho', 'ten'].forEach(function (part) {
    var empty = blank(t.sheet.getRange(first, col[part] + 1, last - first + 1, 1)), runs = [];
    rows.filter(function (u) { return empty[u._row - first]; }).sort(function (a, b) { return a._row - b._row; }).forEach(function (u) {
      var r = runs[runs.length - 1];
      if (r && r[r.length - 1]._row === u._row - 1) r.push(u); else runs.push([u]);
    });
    runs.forEach(function (r) {
      var rg = t.sheet.getRange(r[0]._row, col[part] + 1, r.length, 1), ids = t.sheet.getRange(r[0]._row, col.user_id + 1, r.length, 1).getValues();
      if (!blank(rg).every(Boolean) || !r.every(function (u, i) { return String(ids[i][0]).trim() === String(u.user_id); })) return;
      rg.setNumberFormat('General');   // cột chèn mới có thể thừa hưởng dạng chữ của cột bên cạnh, khi đó công thức hiện thành chữ
      rg.setValues(r.map(function (u) { return [nameFormula_(part, u.role, letter)]; }));
      n += r.length;
    });
  });
  if (n) clearDbCache_();
  return n;
}
/** Vùng vừa sửa tay ở USERS có chạm cột name, role, ho hoặc ten không (sửa cột khác thì khỏi điền). */
function nameColsEdited_(sh, range) {
  var head = sh.getRange(1, range.getColumn(), 1, range.getNumColumns()).getValues()[0];
  return head.some(function (h) { return ['name', 'role', 'ho', 'ten'].indexOf(String(h).trim()) !== -1; });
}
