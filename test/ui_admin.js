/**
 * ui_admin.js · Test giao diện trang quản trị bản 8.2.0 (U130 trở đi). Được ui.js gọi: require('./ui_admin')(t, helpers).
 * helpers: { mk, open, uiLogin, adminFixture } của ui.js.
 */
'use strict';
const assert = require('assert');

module.exports = (t, helpers) => {
  const { mk, open } = helpers;

  /** Đăng nhập admin bằng link (A01) rồi mở trang quản trị. */
  async function openAdmin(c, wide) {
    const raw = c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_('A01'))).match(/t=([a-f0-9]{64})/)[1];
    const s = c.api.apiExchangeToken(raw, 'Mozilla/5.0 (Windows NT 10.0) Chrome/120').data;
    const session = { token: s.sessionToken, role: 'ADMIN', lang: 'vi' };
    c.api.apiSetLanguage(session.token, 'vi');
    const p = open(c, { page: 'admin' }, { session, wide });
    await p.flush(80);
    return p;
  }
  /** Thêm người để đủ n tutor và n học viên; tên rải đều nhiều chữ cái, có Đ và chữ có dấu. */
  function crowd(c, n) {
    const first = ['An', 'Bình', 'Chi', 'Dung', 'Đạt', 'Ân', 'Giang', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nga', 'Oanh', 'Phúc', 'Quân', 'Sơn', 'Thu', 'Uyên', 'Vy', 'Yến'];
    const have = (role) => c.rows('USERS').filter(u => u.role === role).length;
    const add = [];
    ['TUTOR', 'STUDENT'].forEach(role => {
      for (let i = have(role); i < n; i++) {
        const id = (role === 'TUTOR' ? 'T9' : 'S9') + String(100 + i);
        add.push({ user_id: id, role, name: role === 'TUTOR' ? first[i % 20] + ' Wongsa ' + i : 'Trần Văn ' + first[i % 20], email: id.toLowerCase() + '@x.test', status: i % 17 === 3 ? 'DISABLED' : 'ACTIVE' });
      }
    });
    c.putRows('USERS', add);
    c.api.clearDbCache_();
  }

  t('U130', 'D17: letterRanges thuần với 0, 1, 5, 20, 60, 150 người và tên lệch: các dải liền nhau, đủ người, không cắt đôi một chữ; số dải theo số người (8.2.3: cỡ dải lớn dần, tối đa 12)', async () => {
    const p = await openAdmin(mk());
    const { letterRanges, sortLetter } = p.win.T.views.admin;
    const spread = (n) => Array.from({ length: n }, (_, i) => String.fromCharCode(65 + Math.floor(i * 24 / Math.max(n, 1))));
    const check = (letters, cols) => {
      const g = JSON.parse(JSON.stringify(letterRanges(letters, cols)));
      assert.strictEqual(g.reduce((s, r) => s + r.count, 0), letters.length, 'đủ người');
      g.forEach((r, i) => {
        const part = letters.slice(r.start, r.start + r.count);
        assert.strictEqual(r.start, i ? g[i - 1].start + g[i - 1].count : 0, 'dải liền nhau');
        assert.ok(r.count > 0 && part[0] === r.from && part[part.length - 1] === r.to, JSON.stringify(r));
        assert.ok(i === 0 || letters[r.start - 1] !== r.from, 'không cắt đôi chữ ' + r.from);
      });
      return g;
    };
    [3, 4, 7].forEach(cols => {
      [[0, 0, 0], [1, 1, 1], [7, 1, 1], [20, 2, 3], [48, 3, 4], [60, 3, 5], [150, 6, 7], [400, 8, 12]].forEach(([n, lo, hi]) => { const g = check(spread(n), cols), k = g.length; assert.ok(k >= lo && k <= hi, n + ' người, ' + cols + ' cột: ' + k + ' dải'); if (n >= 20) assert.ok(g.every(r => r.count >= 5), n + ' người: không có dải lẻ vài người'); });
      // Lệch: gần hết cùng một chữ; chỉ có một chữ; hai chữ lớn.
      const big = check(Array(50).fill('N').concat(['P', 'T', 'V']), cols);
      assert.ok(big.length <= 3 && big[0].from === 'N' && big[0].count >= 50, JSON.stringify(big));
      assert.strictEqual(check(Array(150).fill('N'), cols).length, 1);
      check(Array(40).fill('A').concat(Array(40).fill('B'), ['C']), cols);
    });
    assert.deepStrictEqual(['Ân', 'Ơn', 'Đạt', 'dung', '9x', ''].map(sortLetter), ['A', 'O', 'Đ', 'D', '#', '#']);
    p.clean();
  });

  t('U131', 'Trang quản trị 60 tutor, 60 học viên: danh sách (điện thoại) và ô vuông (máy tính) theo dải chữ cái, thanh nhảy, lọc Tất cả, Active, Inactive, lọc theo việc, tìm không dấu; học viên xếp theo chữ cuối; đổi bề rộng chia lại cột; bấm ô mở trang người', async () => {
    for (const wide of [false, true]) {
      const c = mk('2026-10-14 20:10');
      c.at('2026-10-13 10:00'); c.book('S003', [['2026-10-14', '19:00']]); c.at('2026-10-14 20:10');
      crowd(c, 60);
      const p = await openAdmin(c, wide);
      for (const tab of ['tutors', 'students']) {
        p.click('.tab[data-tab="' + tab + '"]'); await p.flush(60);
        // 8.2.4: điện thoại mặc định mỗi người một dòng, không ảnh; đổi qua lại được và nhớ lựa chọn.
        if (!wide && tab === 'tutors') {
          assert.ok(p.$$('.prow').length === 60 && !p.$('.ptile') && !p.$('#people .av'), 'điện thoại: danh sách không ảnh');
          assert.ok(p.$$('.prow').every(x => x.querySelector('b').textContent && x.querySelector('.prow-n').textContent), 'tên và số liệu');
          p.click('[data-view="tiles"]');
        }
        assert.strictEqual(p.$$('.ptile').length, 60, tab);
        assert.ok(p.$$('.range').length >= 2 && p.$$('.jump button').length === p.$$('.range').length, 'có dải chữ và thanh nhảy');
        assert.strictEqual(p.$('.pgrid').style.getPropertyValue('--cols'), wide ? '7' : '3');
        const off = p.$$('.ptile.off').length;
        assert.ok(off > 0);
        p.click('[data-state="off"]'); assert.strictEqual(p.$$('.ptile').length, off); assert.strictEqual(p.$$('.ptile.off').length, off);
        p.click('[data-state="on"]'); assert.strictEqual(p.$$('.ptile').length, 60 - off);
        p.click('[data-state="all"]'); p.click('.jump button[data-jump="1"]');
        assert.ok(p.$('.jump button[data-jump="1"]').classList.contains('on'));
        const jobs = p.$$('[data-job]').map(x => [x.getAttribute('data-job'), Number(x.querySelector('em').textContent)]);
        assert.strictEqual(jobs.length, tab === 'tutors' ? 1 : 5);
        if (tab === 'students') assert.strictEqual(jobs.reduce((n, x) => n + x[1], 0), 60, 'mỗi học viên đúng một nhóm: ' + jobs.join(' '));
        jobs.forEach(([k, n]) => {
          const chip = '[data-job="' + k + '"]';
          p.click(chip); assert.ok(p.$$('.ptile').length === n && p.$(chip).classList.contains('on'), k);
          p.click(chip);
        });
        assert.strictEqual(p.$$('.ptile').length, 60);
      }
      const names = p.$$('.ptile b').map(x => x.textContent.split(' ').pop());
      const at = (n) => names.indexOf(n);
      assert.ok(at('An') < at('Bình') && at('Dung') < at('Đạt') && at('Đạt') < at('Giang') && at('Vy') < at('Yến'), 'xếp theo tên: ' + names.join());
      p.type('#q', 'dat'); assert.ok(p.$$('.ptile').length >= 1 && p.$$('.ptile b').every(x => /Đạt/.test(x.textContent)), 'tìm không dấu');
      p.type('#q', 'zzzz'); assert.ok(!p.$('.ptile') && p.$('#people .empty'));
      p.type('#q', '');
      // Đổi bề rộng: chia lại theo số cột mới.
      p.win.matchMedia = (q) => ({ matches: !wide && /min-width:\s*900px/.test(q), addListener() {}, removeListener() {} });
      p.win.dispatchEvent(new p.win.Event('resize'));
      // Điện thoại đã chọn ô vuông thì giữ ô vuông; máy tính chưa chọn gì mà thu nhỏ thì thành danh sách.
      if (wide) assert.ok(p.$('.plist') && !p.$('.pgrid')); else assert.strictEqual(p.$('.pgrid').style.getPropertyValue('--cols'), '7');
      p.click('[data-person="S003"]'); await p.flush(60);
      assert.ok(p.$('#book-for') && p.$('.lesson a.bk[target="_blank"][href*="docs.google.com"]'), 'trang học viên, mã BK là liên kết');
      p.clean();
    }
  });

  t('U132', 'Buổi đang xem xét: khung đầu và thẻ việc riêng, hộp xử lý nêu học viên nói gì, tutor nói gì, câu giữ nguyên nói trả lương tạm giữ; thông báo, nhật ký có mã BK là liên kết', async () => {
    const c = mk('2026-10-14 20:10');
    c.at('2026-10-13 10:00'); c.book('S003', [['2026-10-14', '19:00']]); c.at('2026-10-14 20:10');
    const bk = c.rows('BOOKINGS')[0].booking_id;
    c.api.withLock_(() => {
      const bt = c.api.table_('BOOKINGS');
      bt.update(bt.byId(bk), { status: 'COMPLETED', result_at: new Date(2026, 9, 14, 20, 0), student_report: 'TUTOR_FAULT', student_report_at: new Date(2026, 9, 14, 20, 5), tutor_claim: 'COMPLETED', dispute: 'OPEN' });
      c.api.table_('NOTIFICATIONS').insert({ notif_id: 'N9920001', time: new Date(2026, 9, 14, 20, 5), level: 'WARNING', event: 'DISPUTE_OPENED', channel: 'EMAIL', actor: 'SYSTEM', student_id: 'S003', entity: 'BOOKING', entity_id: bk, message: 'Buổi ' + bk + ' đang xem xét', read: false });
    });
    c.api.clearDbCache_();
    const p = await openAdmin(c, true);
    assert.strictEqual(p.text('.kpi[data-kpi="dispute"] .num'), '1');
    assert.ok(/Hai bên báo khác nhau/.test(p.text('.task')) && p.$('.task a.bk[href*="docs.google.com"][target="_blank"]'), p.text('#ov-todo'));
    p.click('[data-kpi="dispute"]'); await p.flush(60);
    assert.ok(/Học viên: Vắng tutor \/ Lỗi kỹ thuật tutor/.test(p.text('.sheet .said')) && /Tutor: Hoàn thành/.test(p.text('.sheet .said')), p.text('.sheet'));
    p.sheetBtn(p.$$('.sheet button').map(x => x.textContent.trim()).find(x => /giữ nguyên/i.test(x))); await p.flush();
    assert.ok(/hết tạm giữ lương/.test(p.text('.sheet .consequences')) && p.$('#act-note') && p.$('.sheet .said'), p.text('.sheet'));
    p.sheetBtn('Huỷ'); await p.flush();
    p.click('.tab[data-tab="feed"]'); await p.flush(60);
    const row = p.$('[data-notif="N9920001"]');
    assert.ok(row.querySelector('a.bk[target="_blank"]'), 'thông báo có liên kết mã BK');
    row.querySelector('a.bk').addEventListener('click', e => e.preventDefault());
    p.click(row.querySelector('a.bk')); await p.flush();
    assert.ok(!p.$('.sheet'), 'bấm mã BK không mở hộp thông báo');
    p.click('.tab[data-tab="log"]'); await p.flush(60);
    assert.ok(p.$('#log-list .lrow a.bk[target="_blank"]'), 'nhật ký có liên kết mã BK');
    p.clean();
  });

  t('U134', 'Vòng soát T5: ô học viên ghi số buổi còn và số ngày; buổi chờ tutor không tô đỏ; lưới giờ máy tính hiện đủ cả tuần', async () => {
    const c = mk('2026-10-14 20:10');
    c.at('2026-10-12 10:00'); c.book('S003', [['2026-10-13', '19:00']]); c.at('2026-10-14 20:10');
    // T900 chỉ dạy 19:00 đến 20:00.
    c.putRows('USERS', [{ user_id: 'S900', role: 'STUDENT', name: 'Ngô Thử', email: 's900@x.test', status: 'ACTIVE' }, { user_id: 'T900', role: 'TUTOR', name: 'Thử Giờ', email: 't900@x.test', status: 'ACTIVE' }]);
    c.putRows('AVAILABILITY', [{ avail_id: 'AV900900', tutor_id: 'T900', date: new Date(2026, 9, 17), slot: '19:00', status: 'OPEN' }, { avail_id: 'AV900901', tutor_id: 'T900', date: new Date(2026, 9, 17), slot: '20:00', status: 'OPEN' }]);
    c.putRows('STUDENT_PACKAGES', [{ sp_id: 'SP90000', student_id: 'S900', package_code: 'PASS_1M', status: 'ACTIVE', sessions_total: 20,
      start_date: new Date(2026, 9, 10), end_date: new Date(2026, 10, 9), start_source: 'FIXED', purchased_at: new Date(2026, 9, 10) }]);
    c.api.clearDbCache_();
    const p = await openAdmin(c, true);
    p.click('.tab[data-tab="students"]'); await p.flush(60);
    assert.strictEqual(p.text('.ptile[data-person="S900"] .left'), 'Còn 20 buổi · 26 ngày');
    // 8.2.4: buổi chờ tutor không phải việc của admin: nhãn xám, không đỏ, không có nút Xử lý, kể cả sát hạn.
    for (const at of ['2026-10-14 20:10', '2026-10-15 20:10']) {
      c.at(at);
      p.click('.tab[data-tab="students"]'); await p.flush(60); p.click('[data-person="S003"]'); await p.flush(80);
      const row = p.$('#tab-body .lesson');
      assert.ok(/Chờ tutor xác nhận/.test(row.textContent) && row.querySelector('.pill.muted') && !row.querySelector('.pill.bad, [data-act]'), row.textContent);
    }
    p.click('.tab[data-tab="tutors"]'); await p.flush(60);
    p.click('[data-person="T900"]'); await p.flush(80);
    // 8.2.2 (E11): mỗi ngày một hàng đủ 32 giờ, mở sẵn cả tuần: không còn thu gọn.
    assert.ok(p.$$('#tslots details.day[open]').length === 7 && p.$$('#tslots [data-tskey]').length === 7 * 32 && !p.$('#tslots [data-tskey][hidden]') && !p.$('#ts-all'), p.$$('#tslots [data-tskey]').length);
    p.clean();
  });

  t('U135', 'Soát F6: cột biểu đồ không mang viền, nền của thanh tiến độ chung; trên điện thoại dòng phụ đứng dưới tiêu đề trang', async () => {
    const p = await openAdmin(mk());
    const css = [...p.win.document.querySelectorAll('style')].map(x => x.textContent).join('\n');
    const rule = (css.match(/\.admin \.col \.bar \{[^}]*\}/) || [''])[0];
    ['border: 0', 'background: none', 'overflow: visible'].forEach(x => assert.ok(rule.indexOf(x) !== -1, x + ' · ' + rule));
    const head = p.$('#tab-body .greet');
    assert.ok(head && head.firstElementChild.tagName === 'H2' && head.lastElementChild.classList.contains('psub'), head && head.innerHTML);
    p.clean();
  });

  t('U136', '8.2.4: tutor chưa chọn kết quả quá 24 giờ: trang quản trị không có thông báo, không có số đỏ, không có việc; admin vẫn ghi được kết quả từ Chi tiết của buổi', async () => {
    const c = mk('2026-10-12 10:00');
    c.onlyOpen('2026-10-13', '19:00', ['T001']);
    const [x] = c.book('S003', [['2026-10-13', '19:00']]).map(v => v.bookingId);
    c.at('2026-10-14 20:00'); c.api.hourlyJob();
    const note = c.rows('NOTIFICATIONS').find(n => n.event === 'RESULT_OVERDUE').notif_id;
    const p = await openAdmin(c, true);
    assert.ok(!p.$('.task') && !p.$('.tab[data-tab="feed"] .count') && p.text('[data-kpi="feed:CRITICAL"] .num') === '0', p.text('#tab-body'));
    p.click('.tab[data-tab="feed"]'); await p.flush(80);
    assert.ok(p.$('.feed') && !p.$('[data-notif="' + note + '"]'), 'không có lời nhắc');
    const press = async (re) => { const b = p.$$('.sheet button').find(v => re.test(v.textContent)); assert.ok(b, re + ' · ' + p.$$('.sheet button').map(v => v.textContent)); p.sheetBtn(b.textContent.trim()); await p.flush(80); };
    p.click('.tab[data-tab="students"]'); await p.flush(60); p.click('[data-person="S003"]'); await p.flush(80);
    p.click('#tab-body [data-booking="' + x + '"]'); await p.flush(60);
    await press(/^Xử lý/); await press(/^Hoàn thành/); await press(/^Xác nhận/);
    assert.strictEqual(c.row('BOOKINGS', x).status, 'COMPLETED');
    p.clean();
  });

  t('U133', 'Tab Báo cáo: xuất dữ liệu thô tháng đang chọn, hiện liên kết file; không còn REPORT_PAYROLL', async () => {
    const c = mk('2026-10-14 20:10'), p = await openAdmin(c, true);
    p.click('.tab[data-tab="report"]'); await p.flush(80);
    assert.ok(/10\/2026/.test(p.text('#rp-export')) && !/REPORT_PAYROLL/.test(p.text('#rp')));
    p.click('#rp-export'); await p.flush(80);
    const call = p.calls.filter(x => x.name === 'apiAdminExportMonth').pop();
    assert.ok(call && call.args[1] === '2026-10' && call.args[2], 'gửi tháng và mã chống gửi trùng');
    assert.ok(call.result.ok, JSON.stringify(call.result));
    assert.ok(p.$('.export a[target="_blank"]').href.indexOf(call.result.data.url) === 0, 'có liên kết file');
    p.click('[data-langsw]'); await p.flush(40);
    assert.ok(p.$('.export a') && /Export 10\/2026/.test(p.text('#rp-export')), 'đổi ngôn ngữ giữ liên kết');
    p.clean();
  });
};
