/**
 * ui_825.js · Test giao diện bản 8.2.5 (U250 đến U260). ui.js nạp: require('./ui_825')(t, helpers).
 */
'use strict';
const assert = require('assert');
const { K } = require('./scenarios');

module.exports = function (t, h) {
  const { mk, open, uiLogin, openAdmin, adminFixture } = h;
  /** Sửa phản hồi của một API trước khi về trang. */
  const patch = (c, name, fn) => { const real = c.api[name]; c.api[name] = (...a) => { const r = real(...a); if (r && r.ok) fn(r.data); return r; }; };
  const pick = (p, sel, v) => { const el = p.$(sel); el.value = v; el.onchange(); };
  const lang = async (p) => { p.click('[data-langsw]'); await p.flush(60); };
  const calls = (p, name) => p.calls.filter(x => x.name === name);

  t('U250', 'BL156: chữ chuyển khoản và mã đăng ký đúng ở cả hai thứ tiếng, trang đăng ký và hộp đã gửi', async () => {
    const c = mk(), tx = (k) => [c.api.contentText_(k, null, 'vi'), c.api.contentText_(k, null, 'en')];
    assert.deepStrictEqual(tx('h.bank_note'), ['Nội dung chuyển khoản: ghi số điện thoại hoặc số WhatsApp của bạn.', 'Transfer reference: enter your phone or WhatsApp number.']);
    ['h.done_code', 's.renew_done_code'].forEach(k => assert.deepStrictEqual(tx(k), ['Mã đăng ký của bạn:', 'Your registration code:'], k));
    const p = open(c, { page: 'home' });
    await p.flush();
    p.type('#f-name', 'Lan'); p.type('#f-email', 'lan@test.com');
    p.file('#f-file', 'ck.pdf', 'application/pdf', '%PDF-1.4 x'); p.click('#f-consent'); p.submit('#reg');
    await p.flush(60); p.clean();
    assert.ok(/Mã đăng ký của bạn:/.test(p.text('.sheet')), p.text('.sheet'));
  });

  // ── BL228 ──
  const BY = '13/10/2026 15:00';
  const SENTENCE = {
    now: ['ok', 'Huỷ bây giờ (trước ' + BY + '): học viên không bị trừ lượt.'],
    late: ['bad', 'Đã qua hạn huỷ ' + BY + ': tính là Huỷ muộn, học viên BỊ TRỪ LƯỢT.'],
    stuck: ['ok', 'Buổi đang chờ tutor: học viên không bị trừ lượt.']
  };
  function checkDialog(p, kind, where) {
    const box = p.$('.sheet'), alerts = box.querySelectorAll('.alert');
    assert.strictEqual(alerts.length, 1, where + ': đúng một câu hậu quả');
    assert.ok(alerts[0].classList.contains(SENTENCE[kind][0]), where + ' màu');
    assert.strictEqual(alerts[0].textContent, SENTENCE[kind][1], where);
    assert.ok(box.textContent.indexOf('Email gửi: học viên và tutor. Sự kiện Calendar bị gỡ.') !== -1, where + ' dòng email');
    assert.ok(!/CANCEL_CUTOFF_HOUR/.test(box.textContent), where);
  }
  /** Buổi 14/10 19:00 ở đúng tình huống: còn hạn huỷ, đã qua hạn, hay đang chờ tutor. */
  function adminWithLesson(kind) {
    const c = mk('2026-10-12 10:00');
    c.onlyOpen(K(14, 10), '19:00', ['T001']); c.book('S003', [[K(14, 10), '19:00']]);
    if (kind === 'late') c.at('2026-10-14 10:00');
    if (kind === 'stuck') c.api.withLock_(() => { const t = c.api.table_('BOOKINGS'); t.update(t.all().slice(-1)[0], { status: 'PENDING_REASSIGN' }); });
    return c;
  }
  const lastBooking = (c) => c.rows('BOOKINGS').slice(-1)[0];
  const openPersonT = async (p) => { p.click('.tab[data-tab="tutors"]'); await p.flush(60); p.click('[data-person="T001"]'); await p.flush(80); };

  t('U251', 'BL228: hộp huỷ nói đúng một câu theo loại, cả ba chỗ mở (trang người, chi tiết, danh sách buổi); gửi kèm loại đang hiện', async () => {
    for (const kind of ['now', 'late', 'stuck']) {
      const c = adminWithLesson(kind);
      const p = await openAdmin(c);
      await openPersonT(p);
      p.click('.item.lesson [data-cancel]'); await p.flush();
      checkDialog(p, kind, 'trang người');
      p.sheetBtn('Giữ lại'); await p.flush(40);
      p.click('.item.lesson [data-booking]'); await p.flush(60);
      p.sheetBtn('Huỷ buổi này'); await p.flush(40);
      checkDialog(p, kind, 'chi tiết');
      p.sheetBtn('Huỷ buổi này'); await p.flush(100);
      const args = calls(p, 'apiAdminCancel').pop().args;
      assert.ok(args.length === 5 && args[3] === kind, JSON.stringify(args));
      assert.strictEqual(lastBooking(c).status, kind === 'late' ? 'CANCELLED_LATE' : 'CANCELLED_ADMIN', kind);
    }
    const c = adminWithLesson('late');
    const p = await openAdmin(c);
    p.click(p.$('[data-kpi="today"]') || p.$('#ov-chart [data-day="2026-10-14"]')); await p.flush(80);
    p.click('.item.lesson [data-cancel]'); await p.flush();
    checkDialog(p, 'late', 'danh sách buổi');
  });

  t('U252', 'BL228: hạn huỷ đổi lúc hộp đang mở: không huỷ, không báo đã huỷ, mở lại hộp với câu mới, giữ lý do đã gõ', async () => {
    const c = adminWithLesson('now');
    c.at('2026-10-13 14:59');
    const p = await openAdmin(c);
    await openPersonT(p);
    p.click('.item.lesson [data-cancel]'); await p.flush();
    p.type('#c-reason', 'Tutor bận'); c.at('2026-10-13 15:01');
    p.sheetBtn('Huỷ buổi này'); await p.flush(100);
    checkDialog(p, 'late', 'mở lại');
    assert.strictEqual(p.$('#c-reason').value, 'Tutor bận');
    assert.ok(!/Đã huỷ BK/.test(p.text('body')) && /Chưa huỷ/.test(p.text('#tp-toast')), p.text('#tp-toast'));
    assert.strictEqual(lastBooking(c).status, 'CONFIRMED');
    p.sheetBtn('Huỷ buổi này'); await p.flush(100);
    assert.strictEqual(lastBooking(c).status, 'CANCELLED_LATE');
    p.clean();
  });

  t('U253', 'BL228: máy chủ chưa trả loại huỷ thì nói chung, không còn chữ kỹ thuật, gọi theo dạng cũ', async () => {
    const c = adminWithLesson('now');
    patch(c, 'apiAdminPerson', (d) => (d.upcoming || []).forEach(b => delete b.cancel));
    const p = await openAdmin(c);
    await openPersonT(p);
    p.click('.item.lesson [data-cancel]'); await p.flush();
    assert.ok(!p.$('.sheet .alert') && !/CANCEL_CUTOFF_HOUR/.test(p.text('.sheet')) && /trước hạn huỷ/i.test(p.text('.sheet')), p.text('.sheet'));
    p.sheetBtn('Huỷ buổi này'); await p.flush(100);
    assert.strictEqual(calls(p, 'apiAdminCancel').pop().args.length, 4, 'token, mã, lý do, rid');
  });

  // ── BL227, BL205, BL225 ──
  const openReport = async (p) => { p.click('.tab[data-tab="report"]'); await p.flush(80); };

  t('U254', 'BL227: mỗi tutor một lần, có thanh so sánh; tutor không có gì gom vào "Không có buổi (n)"; hết biểu đồ cũ', async () => {
    const c = adminFixture();
    c.putRows('BOOKINGS', [{ booking_id: 'BK900001', student_id: 'S003', tutor_id: 'T001', sp_id: 'SP00003', date: new Date(2026, 9, 13), slot: '19:00', status: 'COMPLETED', created_at: new Date(2026, 9, 1), result_at: new Date(2026, 9, 13, 21), result_by: 'SYSTEM' }]);
    c.api.clearDbCache_();
    const p = await openAdmin(c);
    await openReport(p);
    const d = calls(p, 'apiAdminReport').pop().result.data;
    const idle = d.tutors.filter(x => !x.special.length && !(x.payable || x.completed || x.waiting || x.cancelledLate || x.lost));
    assert.ok(idle.length >= 1 && idle.length < d.tutors.length, 'có cả hai loại');
    assert.ok(!p.$('.hbars'));
    assert.strictEqual(p.$$('#rp details.tutor-pay').length, d.tutors.length - idle.length + 1);
    assert.strictEqual(p.$$('#rp details.tutor-pay:not(.idle) > summary .track i').length, d.tutors.length - idle.length);
    const box = p.$('#rp details.idle');
    assert.strictEqual(box.querySelector('summary').textContent.trim(), 'Không có buổi (' + idle.length + ')');
    assert.ok(!box.open);
    d.tutors.forEach(x => assert.strictEqual(p.$('#rp').textContent.split('(' + x.id + ')').length - 1 + p.$$('#rp [data-tutor="' + x.id + '"]').length, 1, x.id));
    assert.ok(p.text('#rp .figs').indexOf(d.totals.payable + 'Buổi tính lương') !== -1);
    p.clean();
  });

  t('U255', 'BL205, BL225: người quyết không phải người thật theo ngôn ngữ đang chọn; "Completed, unpaid" ở dòng số', async () => {
    const c = adminFixture(), at = new Date(2026, 9, 13, 21);
    const row = (n, slot, o) => Object.assign({ booking_id: 'BK90000' + n, student_id: 'S003', tutor_id: 'T001', sp_id: 'SP00003', date: new Date(2026, 9, 13), slot, status: 'STUDENT_ABSENT', created_at: new Date(2026, 9, 14, 12), result_at: at, result_by: '' }, o);
    // Không người quyết thật: hệ thống, còn nhật ký mà không ghi, buổi cũ hơn nhật ký; cuối cùng là tutor Vân.
    c.putRows('BOOKINGS', [row(0, '08:00', { status: 'NOT_COMPLETED', auto_reason: 'TUTOR_NO_UPDATE', result_by: 'SYSTEM' }), row(1, '09:00', {}),
      row(2, '10:00', { created_at: new Date(2026, 7, 1) }), row(3, '11:00', { result_by: 'van@tutor.test' })]);
    c.api.clearDbCache_();
    const p = await openAdmin(c);
    await openReport(p);
    const who = () => [0, 1, 2, 3].map(n => p.$$('#rp .pline').filter(x => x.textContent.indexOf('BK90000' + n) !== -1)[0].querySelector('small').textContent.split(' · ')[0]);
    assert.deepStrictEqual(who(), ['Quyết: Hệ thống', 'Quyết: không ghi', 'Quyết: không còn nhật ký', 'Quyết: Vân']);
    await lang(p);
    assert.deepStrictEqual(who(), ['Decided by System', 'Decided by not recorded', 'Decided by log no longer kept', 'Decided by Vân']);
    assert.ok(/Completed, unpaid \d/.test(p.text('#rp .counts')) && !/Not completed/.test(p.text('#rp .counts')), p.text('#rp .counts'));
    p.clean();
  });

  t('U256', 'BL229: trang tutor chào bằng tên gọi (given), thiếu thì cả tên', async () => {
    const title = async (given) => {
      const c = mk();
      if (given !== null) { c.api.withLock_(() => { const t = c.api.table_('USERS'); t.update(t.byId('T001'), { ten: given }); }); }
      else patch(c, 'apiTutorHome', (d) => { d.profile.given = ''; });
      const { session } = await uiLogin(c, 'T001');
      const p = open(c, { page: 'tutor' }, { session }); await p.flush(60);
      return { p, name: calls(p, 'apiTutorHome').pop().result.data.profile.name };
    };
    const a = await title('Nok');
    assert.strictEqual(a.p.text('.topbar .title h1'), 'Hi Nok');
    const b = await title(null);
    assert.strictEqual(b.p.text('.topbar .title h1'), 'Hi ' + b.name);
  });

  // ── BL60 ──
  const register = async (p, email) => {
    p.type('#f-name', 'Khách'); p.type('#f-email', email);
    p.file('#f-file', 'ck.pdf', 'application/pdf', '%PDF-1.4 x'); p.click('#f-consent'); p.submit('#reg');
    await p.flush(60);
  };

  t('U257', 'BL60 form đăng ký: mặc định +84, danh sách mã nước, dán số đầy đủ tự chọn mã, "Khác" giữ chữ tự do, ô trống gửi rỗng, đổi ngôn ngữ giữ hai ô', async () => {
    const c = mk(), p = open(c, { page: 'home' });
    await p.flush();
    const cc = () => p.$('#f-phone-cc'), opts = () => Array.from(cc().options).map(o => o.textContent);
    assert.strictEqual(cc().value, 'VN');
    assert.deepStrictEqual(opts().slice(0, 2), ['Việt Nam +84', 'Thái Lan +66']);
    assert.ok(opts().length >= 241 && opts()[opts().length - 1] === 'Line, Zalo ID', String(opts().length));
    ['Bồ Đào Nha +351', 'Thổ Nhĩ Kỳ +90', 'Ả Rập Xê-út +966', 'Nepal +977', 'Ai Cập +20', 'Hy Lạp +30'].forEach(x => assert.ok(opts().indexOf(x) !== -1, x));
    const mid = opts().slice(2, -1);
    assert.deepStrictEqual(mid, mid.slice().sort((a, b) => a.localeCompare(b, 'vi')), 'xếp theo bảng chữ cái');
    assert.strictEqual(p.$('label[for="f-phone"]').textContent, 'Số điện thoại hoặc WhatsApp (không bắt buộc)');
    assert.strictEqual(cc().getAttribute('aria-label'), 'Mã nước');
    const send = async (n, code, typed) => {
      if (code !== null) pick(p, '#f-phone-cc', code);
      p.type('#f-phone', typed);
      await register(p, 'k' + n + '@test.com');
      p.click('.sheet button'); await p.flush(10);   // đóng hộp "đã gửi"
      return calls(p, 'apiSubmitRegistration').pop().args[0].phone;
    };
    assert.strictEqual(await send(1, 'VN', '912 345 678'), '+84 912 345 678');
    assert.strictEqual(c.rows('REGISTRATIONS').pop().phone, '+84912345678');
    assert.strictEqual(await send(2, 'VN', '84912345678'), '+84 912345678');
    assert.strictEqual(await send(3, null, '+66812345678'), '+66 812345678');
    assert.strictEqual(await send(4, '', 'Line: somchai88'), 'Line: somchai88');
    assert.strictEqual(await send(5, 'TH', ''), '');
    pick(p, '#f-phone-cc', 'CA'); p.type('#f-phone', '+1 202 555 0101');
    assert.ok(cc().value === 'CA' && p.$('#f-phone').value === '202 555 0101', 'cùng mã +1 thì giữ nước đã chọn');
    pick(p, '#f-phone-cc', 'TH'); p.type('#f-phone', '81 234 5678');
    await lang(p);
    assert.ok(cc().value === 'TH' && p.$('#f-phone').value === '81 234 5678', cc().value + ' ' + p.$('#f-phone').value);
    assert.strictEqual(p.$('label[for="f-phone"]').textContent, 'Phone or WhatsApp number (optional)');
    assert.deepStrictEqual([opts()[1], opts()[opts().length - 1]], ['Thailand +66', 'Line, Zalo ID']);
    p.clean();
  });

  t('U258', 'BL60 tab Tài khoản và gia hạn: số đã lưu hiện đúng và lưu lại không đổi; ô gia hạn không bắt buộc', async () => {
    const cases = [['+84912345678', 'VN', '912345678'], ['+66812345678', 'TH', '812345678'], ['Line: lan88', '', 'Line: lan88'], ['028 3912 3456', '', '028 3912 3456'], ['', 'VN', '']];
    for (const [stored, code, shown] of cases) {
      const c = mk();
      c.api.withLock_(() => c.api.table_('USERS').update(c.api.userById_('S003'), { phone: stored }));
      const { session } = await uiLogin(c, 'S003');
      const p = open(c, { page: 'student' }, { session }); await p.flush(60);
      p.click('.tab[data-tab="account"]'); await p.flush(60);
      const now = () => [p.$('#p-phone-cc').value, p.$('#p-phone').value];
      assert.deepStrictEqual(now(), [code, shown], stored);
      await lang(p);
      assert.deepStrictEqual(now(), [code, shown], 'đổi ngôn ngữ ' + stored);
      p.submit('#prof'); await p.flush(60);
      assert.strictEqual(calls(p, 'apiStudentUpdateProfile').pop().args[1].phone, stored);
      assert.strictEqual(c.row('USERS', 'S003').phone, stored);
    }
    const c = mk();
    patch(c, 'apiStudentHome', (d) => { d.profile.needsPhone = true; });
    const { session } = await uiLogin(c, 'S003');
    const p = open(c, { page: 'student' }, { session }); await p.flush(60);
    p.click('.tab[data-tab="account"]'); await p.flush(60);
    const renew = async (typed) => {
      p.type('#r-phone', typed); p.file('#r-file', 'ck.pdf', 'application/pdf', '%PDF-1.4 x'); p.submit('#renew'); await p.flush(80);
      return calls(p, 'apiStudentRenew').pop().args[1].phone;
    };
    pick(p, '#r-phone-cc', 'TH');
    assert.strictEqual(await renew('81 234 5678'), '+66 81 234 5678');
    assert.ok(/Mã đăng ký của bạn:/.test(p.text('.sheet')), p.text('.sheet'));
    p.click('.sheet button'); await p.flush(40);
    assert.strictEqual(await renew(''), '');
    p.clean();
  });

  t('U261', 'BL60 (D17): gõ lại mã nước hay "00..." không nhân đôi, trang và menu cùng kết quả; số đã lưu của mọi nước hiện lại và lưu lại không đổi; số "+..." giữ đủ chữ số', async () => {
    const c = mk(), p = open(c, { page: 'home' });
    await p.flush();
    const T = p.win.T, box = p.doc.createElement('div'); p.doc.body.appendChild(box);
    const field = (value) => { box.innerHTML = T.phoneField({ id: 'x', value }); T.phoneBind(box, 'x'); };
    const typed = (iso, raw) => { field(''); pick(p, '#x-cc', iso); p.type('#x', raw); return T.phoneValue(box, 'x'); };
    const stored = (v) => c.api.normalizePhone_(v).phone;
    for (const [iso, code, raw, want] of [['TH', '66', '66812345678', '+66812345678'], ['TH', '66', '0066812345678', '+66812345678'], ['TH', '66', '00 66 081 234 5678', '+66812345678'],
      ['TH', '66', '660812345678', '+66812345678'], ['TH', '66', '081 234 5678', '+66812345678'], ['US', '1', '1 650 555 0100', '+16505550100'], ['VN', '84', '84912345678', '+84912345678'],
      ['IN', '91', '9123456789', '+919123456789'], ['IN', '91', '919123456789', '+919123456789'], ['AD', '376', '376123456', '+376376123456'], ['GB', '44', '07911 123456', '+447911123456'],
      ['CI', '225', '07 12 34 56 78', '+2250712345678']]) {
      assert.strictEqual(stored(typed(iso, raw)), want, 'trang ' + iso + ' ' + raw);
      assert.strictEqual(stored(c.api.phoneWithCode_(code, raw)), want, 'menu ' + code + ' ' + raw);
    }
    // Số gõ đầy đủ có dấu +: trang không làm mất chữ số nào mà máy chủ vốn giữ (hai báo cáo soát, A-F1).
    for (const raw of ['+6681 012 3456', '+4479 0090 0123', '+225 07 12 34 56 78', '+241 06 03 11 22', '+378 0549 123456', '+44 (0)20 7946 0958', '+660812345678', '+39 06 1234 5678', '+2250712345678']) {
      assert.strictEqual(stored(typed('VN', raw)), stored(raw), raw);
    }
    const all = c.api.PHONE_CC_.split(' ');
    for (const item of all) {
      const code = item.match(/\d+/)[0], trunk0 = c.api.PHONE_TRUNK0_.indexOf(' ' + code + ' ') !== -1;
      for (const num of trunk0 ? ['812345678'] : ['812345678', '0712345678']) {
        const v = code === '84' ? '+84912345678' : '+' + code + num;
        field(v);
        const cc = p.$('#x-cc').value, shown = p.$('#x').value;
        assert.deepStrictEqual([cc !== '' && all.some(y => y.indexOf(cc + code) === 0), '+' + code + shown], [true, v], item + ' ' + v);
        assert.strictEqual(T.phoneValue(box, 'x'), v, item);
      }
    }
    p.clean();
  });

  t('U259', 'BL224: lưới một hàng mỗi ngày chỉ dành cho chuột; màn cảm ứng rộng không thu chữ giờ và ẩn câu kéo chuột', async () => {
    const p = open(mk(), { page: 'home' });
    await p.flush();
    const css = p.$('style').textContent;
    const blocks = css.split('@media').filter(b => /\.sb \.slots \.chip span \{ display: none|--sb-day: 8/.test(b));
    assert.ok(blocks.length >= 2 && blocks.every(b => /pointer: fine/.test(b.split('{')[0])), 'quy tắc thu ô phải kèm pointer: fine');
    assert.ok(/@media \(pointer: coarse\) \{ \.slotkeys \.hint\.only-wide \{ display: none !important/.test(css), 'ẩn câu kéo chuột');
  });

  t('U260', 'BL170: trình duyệt nhớ ảnh QR không quá hạn máy chủ trả; hết hạn thì hỏi lại máy chủ', async () => {
    const c = mk(), id = 'QRFILE_1234567890', tab = {};
    c.env.state.drive.files[id] = { id, name: 'qr.png', mime: 'image/png', trashed: false, parent: null, created: new Date(0), bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]) };
    c.api.withLock_(() => { const tb = c.api.table_('CONFIG'), r = tb.byId('BANK_QR_IMAGE'); if (r) tb.update(r, { value: id }); else tb.insert({ key: 'BANK_QR_IMAGE', value: id }); });
    c.api.clearConfigCache_();
    const asked = async () => { const p = open(c, { page: 'home' }, { tabStorage: tab }); await p.flush(40); p.clean(); assert.ok(p.$('.bank-qr img'), 'có ảnh'); return calls(p, 'apiBankQr').length; };
    assert.strictEqual(await asked(), 1);
    const key = Object.keys(tab).find(k => /^thaiput_qruntil_/.test(k)), left = Number(tab[key]) - Date.now();
    assert.ok(left > 0 && left <= 1800000, String(left));
    assert.strictEqual(await asked(), 0, 'còn hạn: dùng bản nhớ');
    tab[key] = String(Date.now() - 1);
    assert.strictEqual(await asked(), 1, 'hết hạn: hỏi lại');
  });
};
