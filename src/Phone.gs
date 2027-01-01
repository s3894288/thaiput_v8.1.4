/**
 * Phone.gs · Số điện thoại và link liên hệ (v8, câu 33 và 42; 5K: lưu nguyên văn)
 *
 * Từ 5K số điện thoại lưu nguyên văn (dạng chữ, định dạng ô '@'). Số Việt Nam đọc được thì hiện dạng 0912 345 678 và có link Zalo.
 */

/**
 * Chuẩn hoá số điện thoại người dùng nhập.
 * Nhận: '0912 345 678', '0912.345.678', '+84 912 345 678', '84912345678', '912345678', '(+84) 912-345-678'.
 * Trả: { ok: true, phone: '+84912345678' } hoặc { ok: false, reason: 'INVALID_PHONE' }.
 */
function normalizePhoneVN_(input) {
  var s = String(input === null || input === undefined ? '' : input).trim();
  if (!s) return { ok: false, reason: REASONS.INVALID_PHONE };
  var hasPlus = s.charAt(0) === '+' || /^\(\s*\+/.test(s);
  var digits = s.replace(/\D/g, '');
  var national;
  if (hasPlus) {
    if (digits.indexOf('84') !== 0) return { ok: false, reason: REASONS.INVALID_PHONE }; // số nước ngoài
    national = digits.substring(2);
  } else if (digits.indexOf('84') === 0 && digits.length === 11) {
    national = digits.substring(2);
  } else if (digits.charAt(0) === '0' && digits.length === 10) {
    national = digits.substring(1);
  } else if (digits.length === 9) {
    national = digits;
  } else {
    return { ok: false, reason: REASONS.INVALID_PHONE };
  }
  if (national.charAt(0) === '0') national = national.substring(1); // '+84 0912...' người dùng hay gõ thừa số 0
  if (!/^[35789]\d{8}$/.test(national)) return { ok: false, reason: REASONS.INVALID_PHONE };
  return { ok: true, phone: '+84' + national };
}

/**
 * Số điện thoại không bắt buộc, không cần định dạng (5K, anh chốt 01/11): học viên ở nhiều nước, dùng Zalo, WhatsApp, Line.
 * Số di động Việt Nam đọc được lưu dạng +84 (như trước); mọi thứ khác lưu nguyên văn người dùng gõ (bỏ khoảng trắng thừa, ký
 * tự điều khiển; tối đa PHONE_MAX_LEN_ ký tự), dạng chữ. Không còn từ chối số nào. Trả { ok, phone }; ok luôn true trừ khi required mà trống.
 */
var PHONE_MAX_LEN_ = 40;

/*
 * BL60 (D17): mã nước dùng chung cho máy chủ và trang (gửi xuống trang trong BOOT), mỗi mục "ISO mã[:số chữ số trong nước tối đa]".
 * Không ghi độ dài thì không đoán. Việt Nam, Thái Lan đứng đầu. Nhiều nước chung một mã thì nước đứng trước được chọn khi hiện số đã lưu (US cho +1).
 */
var PHONE_CC_ = 'VN84:10 TH66:9 US1:10 ' +
  'AD376 AE971:9 AF93:9 AG1:10 AI1:10 AL355:9 AM374:8 AO244:9 AR54:11 AS1:10 AT43:13 AU61:9 AW297 ' +
  'BA387:9 BB1:10 BD880:10 BE32:9 BF226:8 BG359:9 BH973:8 BI257 BJ229 BM1:10 BN673:7 BO591:8 BQ599 BR55:11 BS1:10 BT975 BW267 BY375:9 BZ501 ' +
  'CA1:10 CC61:9 CX61:9 CD243:9 CF236 CG242 CH41:9 CI225:10 CK682 CL56:9 CM237:9 CN86:11 CO57:10 CR506:8 CU53:8 CV238 CW599 CY357:8 CZ420:9 ' +
  'DE49:12 DJ253 DK45:8 DM1:10 DO1:10 DZ213:9 EC593:9 EE372 EG20:10 ER291 ES34:9 ET251:9 ' +
  'FI358:12 AX358:12 FJ679:7 FK500 FM691 FO298 FR33:9 ' +
  'GA241 GB44:10 GD1:10 GE995:9 GF594:9 GG44:10 GH233:9 GI350 GL299 GM220 GN224 GP590:9 BL590:9 GQ240 GR30:10 GT502:8 GU1:10 GW245 GY592 ' +
  'HK852:9 HN504:8 HR385:9 HT509 HU36:9 ID62:12 IE353:9 IL972:9 IM44:10 IN91:10 IO246 IQ964:10 IR98:10 IS354:9 IT39:11 ' +
  'JE44:10 JM1:10 JO962:9 JP81:10 KE254:10 KG996:9 KH855:9 KI686 KM269 KN1:10 KP850 KR82:11 KW965:8 KY1:10 ' +
  'LA856:10 LB961:8 LC1:10 LI423 LK94:9 LR231 LS266 LT370:8 LU352 LV371:8 LY218:9 ' +
  'MA212:9 EH212:9 MC377 MD373:8 ME382 MF590:9 MG261 MH692 MK389:8 ML223:8 MM95:10 MN976:8 MO853:8 MP1:10 MQ596:9 MR222 MS1:10 MT356:8 MU230 MV960:7 MW265 MX52:10 MY60:10 MZ258 ' +
  'NA264 NC687 NE227 NF672 NG234:10 NI505:8 NL31:9 NO47:8 NP977:10 NR674 NU683 NZ64:10 OM968:8 ' +
  'PA507:8 PE51:9 PF689 PG675 PH63:10 PK92:10 PL48:9 PM508 PR1:10 PS970:9 PT351:9 PW680 PY595:9 QA974:8 RE262:9 RO40:9 RS381:10 RU7:10 KZ7:10 RW250:9 ' +
  'SA966:9 SB677 SC248 SD249:9 SE46:10 SG65:8 SH290 SI386:8 SJ47:8 SK421:9 SL232 SM378 SN221:9 SO252 SR597 SS211 ST239 SV503:8 SX1:10 SY963 SZ268 ' +
  'TC1:10 TD235 TG228 TJ992:9 TK690 TL670:8 TM993:8 TN216:8 TO676 TR90:10 TT1:10 TV688 TW886:9 TZ255:9 UA380:9 UG256:9 UY598:8 UZ998:9 ' +
  'VA39:11 VC1:10 VE58:10 VG1:10 VI1:10 VU678 WF681 WS685 XK383 YE967 YT262:9 ZA27:9 ZM260:9 ZW263';
/** Mã nước có số 0 chỉ dùng khi gọi trong nước (D16). Ngoài danh sách (Ý, Bờ Biển Ngà...) số 0 là một phần của số. */
/** Nước mà số 0 đầu là một phần của số (Ý, San Marino, Bờ Biển Ngà, Benin, Gabon, Congo): không bao giờ bỏ. */
var PHONE_KEEP0_ = ' 39 378 225 229 241 242 ';
var PHONE_TRUNK0_ = ' 20 27 31 32 33 41 43 44 46 49 51 53 54 55 58 60 61 62 63 64 66 81 82 84 86 90 91 92 93 94 95 98 ' +
  '212 213 218 233 234 243 249 250 251 254 255 256 260 262 263 264 265 353 355 358 359 373 374 380 381 382 385 386 387 389 421 ' +
  '590 591 593 594 595 596 598 855 856 880 886 961 962 963 964 966 967 970 971 972 976 977 994 995 ';

/** Số chữ số trong nước tối đa của một mã nước; 0 là không biết. */
function phoneMaxLen_(code) {
  var m = (' ' + PHONE_CC_ + ' ').match(new RegExp(' [A-Z]{2}' + code + ':(\\d+) '));
  return m ? Number(m[1]) : 0;
}
/** "+<mã> <số>" từ mã nước đã chọn và số gõ không có dấu +: gõ "00..." hay gõ lại mã nước thì không nhân đôi (cùng luật với T.phoneValue). */
function phoneJoin_(code, phone) {
  var digits = phone.replace(/\D/g, ''), intl = phone.replace(/^[\s(]*0[\s.-]*0[\s().-]*/, '+');
  if (intl !== phone && digits.length >= 10) return intl;
  var max = phoneMaxLen_(code), rest = digits.substring(code.length);
  if (max && digits.indexOf(code) === 0 && digits.length > max && rest.length >= 7 && rest.length <= max + (rest.charAt(0) === '0' ? 1 : 0)) return '+' + code + ' ' + rest;
  return '+' + code + ' ' + phone;
}

function normalizePhone_(input, required) {
  var s = String(input === null || input === undefined ? '' : input).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().substring(0, PHONE_MAX_LEN_).trim();
  if (!s) return required ? { ok: false, reason: REASONS.INVALID_PHONE } : { ok: true, phone: '' };
  // Soát 5K M1: chỉ chuẩn hoá khi cả chuỗi là ký tự số điện thoại; "Line: lan_0987654321" giữ nguyên văn, không thành +84.
  if (!/^[\s\d().+-]+$/.test(s)) return { ok: true, phone: s };
  // 8.2.5 (BL60, D16): chỉ bỏ số 0 khi CHẮC là số 0 gọi trong nước: "+<mã> (0)..." (trừ PHONE_KEEP0_), hoặc nhóm số ngay sau dấu + đúng là
  // một mã trong PHONE_TRUNK0_ rồi tới 0. Mọi trường hợp khác giữ đủ chữ số.
  var full = s.replace(/^(\(?\+\s*(\d{1,4})\)?[\s.-]*)\(\s*0\s*\)[\s.-]*/, function (m, head, code) { return PHONE_KEEP0_.indexOf(' ' + code + ' ') === -1 ? head : m; })
    .replace(/^(\(?\+\s*(\d{1,4})\)?[\s().-]+)0+(?=[\s().-]*\d)/, function (m, head, code) { return PHONE_TRUNK0_.indexOf(' ' + code + ' ') === -1 ? m : head; });
  var vn = normalizePhoneVN_(full);
  if (vn.ok) return vn;   // số di động Việt Nam đọc được: lưu một dạng +84 (link Zalo, tìm kiếm)
  var plus = full.charAt(0) === '+' || /^\(\s*\+/.test(full), d = full.replace(/\D/g, '');
  if (plus && d.indexOf('84') !== 0 && /^[1-9]\d{7,14}$/.test(d)) return { ok: true, phone: '+' + d };   // số nước ngoài có mã nước: gọn như trước
  return { ok: true, phone: s };   // còn lại: nguyên văn
}
function isVnPhone_(phone) { var x = String(phone || ''); return /^[\s\d().+-]+$/.test(x) && normalizePhoneVN_(x).ok; }
/** Số Việt Nam dạng chuẩn +84 nếu đọc được, không thì trả nguyên văn (5K). */
function vnPhoneOrRaw_(phone) { var v = normalizePhoneVN_(phone); return v.ok ? v.phone : String(phone || ''); }

/** '+84912345678' thành '0912345678' (dạng quen thuộc, dùng cho link Zalo và hiển thị). */
function phoneLocal_(phone) {
  var s = vnPhoneOrRaw_(phone);
  return s.indexOf('+84') === 0 ? '0' + s.substring(3) : s;
}
function phoneDisplay_(phone) {
  if (!isVnPhone_(phone)) return String(phone || '');   // 5K: số nước ngoài, ghi chú tự do: hiện nguyên văn
  var l = phoneLocal_(phone);
  return l.length === 10 ? l.substring(0, 4) + ' ' + l.substring(4, 7) + ' ' + l.substring(7) : l;
}
function zaloLink_(phone) { return isVnPhone_(phone) ? 'https://zalo.me/' + phoneLocal_(phone) : ''; }
/** Số nước ngoài đã lưu dạng +<chữ số>: nhắn qua WhatsApp. */
function whatsappLink_(phone) { return /^\+(?!84)[1-9]\d{7,14}$/.test(String(phone || '')) ? 'https://wa.me/' + String(phone).substring(1) : ''; }
function telLink_(phone) { return phone ? 'tel:' + phone : ''; }

/** Công thức trong Sheets để admin bấm mở Zalo hoặc WhatsApp (câu 42, BL60). Không đọc được số thì không có link. */
function contactFormula_(phone) {
  if (isVnPhone_(phone)) return '=HYPERLINK("' + zaloLink_(phone) + '","Zalo ' + phoneDisplay_(phone) + '")';
  var wa = whatsappLink_(phone);
  return wa ? '=HYPERLINK("' + wa + '","WhatsApp ' + phone + '")' : '';
}
