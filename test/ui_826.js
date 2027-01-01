/**
 * ui_826.js · Test giao diện bản 8.2.6 (U270 đến U274): trang chủ vẽ ngay (BL158), trang quản trị nạp khi cần (BL164).
 * ui.js nạp: require('./ui_826')(t, helpers).
 */
'use strict';
const assert = require('assert');

module.exports = function (t, h) {
  const { mk, open, uiLogin, uiLoginEmail } = h;
  const calls = (p, name) => p.calls.filter(x => x.name === name);
  const lang = async (p) => { p.click('[data-langsw]'); await p.flush(60); };
  const adminCss = (p) => p.$$('style').some(s => s.textContent.indexOf('.admin .kpis') !== -1);
  const bankCfg = (c) => c.api.withLock_(() => {
    const t = c.api.table_('CONFIG');
    [['BANK_NAME', 'Vietcombank'], ['BANK_ACCOUNT', '0123456789'], ['BANK_HOLDER', 'NGUYEN VAN A']].forEach(([k, v]) => { const r = t.byId(k); if (r) t.update(r, { value: v }); else t.insert({ key: k, value: v }); });
  });
  const ADMIN = 'admin.karn@gmail.com';

  t('U270', 'BL158: gói, giá và form hiện ngay khi mở trang chủ, chỉ khung chuyển khoản chờ; đổi ngôn ngữ lúc chờ giữ chữ đã nhập; có phản hồi thì khung hiện', async () => {
    const c = mk(); bankCfg(c); c.api.clearConfigMemory_();
    const p = open(c, { page: 'home' }, { hold: { apiPublicInfo: 1 } });
    await p.flush();
    assert.strictEqual(p.$$('.pkg input[type=radio]').length, 3, 'gói đã hiện trước phản hồi');
    assert.ok(/1\.790\.000/.test(p.text('.pkg-list')) && p.$('#reg-submit') && p.$('a.zalo'), p.text());
    assert.ok(p.$('#home-bank .skeleton') && !p.$('.panel.bank') && !/0123456789/.test(p.doc.documentElement.innerHTML), 'khung chuyển khoản đang chờ');
    assert.deepStrictEqual(calls(p, 'apiPublicInfo').map(x => x.args), [['bank']]);
    p.type('#f-name', 'Lan'); p.type('#f-email', 'lan@test.com');
    await lang(p);
    assert.ok(p.$('#f-name').value === 'Lan' && p.$('#home-bank .skeleton'), 'vẫn chờ, chữ còn nguyên');
    p.release('apiPublicInfo'); await p.flush(60);
    assert.ok(/0123456789/.test(p.text('.panel.bank')) && p.$('#f-name').value === 'Lan' && p.$('#f-email').value === 'lan@test.com', p.text('#home-bank'));
    await lang(p);
    assert.ok(/0123456789/.test(p.text('.panel.bank')), 'đổi ngôn ngữ không mất khung');
    assert.strictEqual(calls(p, 'apiPublicInfo').length, 1);
    p.clean();
  });

  t('U271', 'BL158: lỗi mạng khi lấy thông tin ngân hàng: chỉ khung chuyển khoản báo lỗi và có nút Thử lại; về trang chủ lần sau đọc giá mới', async () => {
    const c = mk(); bankCfg(c); c.api.clearConfigMemory_();
    const p = open(c, { page: 'home' }, { failNext: { apiPublicInfo: 4 } });
    await p.flush(80);
    assert.strictEqual(p.$$('.pkg input[type=radio]').length, 3);
    assert.ok(p.$('#home-bank .alert.bad') && p.$('#bank-retry'), p.text('#home-bank'));
    p.click('#bank-retry'); await p.flush(60);
    assert.ok(/0123456789/.test(p.text('.panel.bank')) && !p.$('#bank-retry'), p.text('#home-bank'));
    // Rời trang chủ rồi quay lại: đọc lại đầy đủ, thấy giá mới.
    c.api.clearDbCache_();
    c.api.withLock_(() => { const t = c.api.table_('PACKAGES'); t.update(t.byId('PASS_1M'), { price_vnd: 1888000 }); });
    p.click('#go-login'); await p.flush(40);
    p.click('#go-home'); await p.flush(60);
    assert.ok(/1\.888\.000/.test(p.text('.pkg-list')) && /0123456789/.test(p.text('.panel.bank')), p.text('.pkg-list'));
    assert.deepStrictEqual(calls(p, 'apiPublicInfo').filter(x => !x.failed).pop().args, []);
    p.clean();
  });

  t('U272', 'BL164: admin vào bằng link email từ trang đăng nhập: hỏi ngôn ngữ, nạp mã quản trị một lần, vào trang quản trị; đổi VI, EN; bảo trì đóng cổng vẫn vào được', async () => {
    const c = mk();
    c.api.setMaintMode_('CLOSED', ADMIN); c.api.clearConfigMemory_();
    const { page } = await uiLoginEmail(c, ADMIN);
    await page.flush(100);
    assert.strictEqual(calls(page, 'apiAdminUi').length, 1);
    assert.ok(page.$('.kpis') && adminCss(page), page.text().slice(0, 200));
    assert.ok(/Khẩn/.test(page.text('.kpis')), page.text('.kpis'));
    await lang(page);
    assert.ok(/Urgent/.test(page.text('.kpis')), page.text('.kpis'));
    await lang(page);
    assert.ok(/Khẩn/.test(page.text('.kpis')));
    assert.strictEqual(calls(page, 'apiAdminUi').length, 1, 'không nạp lại');
    page.clean();
  });

  t('U273', 'BL164: đang nạp thì khung chờ (đổi ngôn ngữ vẫn chờ); mất mạng thì câu báo và nút Thử lại, thử lại được; thoát rồi học viên đăng nhập cùng máy dùng bình thường', async () => {
    const c = mk();
    const { session } = await uiLoginEmail(c, ADMIN);
    // Mở trang đăng nhập khi đã có phiên admin: vào cổng admin từ trang không mang mã quản trị.
    const slow = open(c, { page: 'login' }, { session, hold: { apiAdminUi: 1 } });
    await slow.flush(40);
    assert.ok(slow.$('#app .skeleton') && !slow.$('.kpis') && !adminCss(slow), 'khung chờ');
    await lang(slow);
    assert.ok(slow.$('#app .skeleton'), 'đổi ngôn ngữ vẫn khung chờ');
    slow.release('apiAdminUi'); await slow.flush(100);
    assert.ok(slow.$('.kpis') && adminCss(slow), slow.text().slice(0, 200));
    assert.strictEqual(calls(slow, 'apiAdminUi').length, 1);
    slow.clean();

    const p = open(c, { page: 'login' }, { session, failNext: { apiAdminUi: 4 } });
    await p.flush(100);
    assert.ok(p.$('#retry') && p.$('.alert.bad'), p.text());
    await lang(p);
    assert.ok(p.$('#retry'), 'đổi ngôn ngữ vẫn còn nút');
    p.click('#retry'); await p.flush(100);
    assert.ok(p.$('.kpis') && adminCss(p), p.text().slice(0, 200));
    p.clean();
    p.win.T.logout(); await p.flush(60);
    assert.ok(p.$('#login'));
    delete c.env.state.cache[Object.keys(c.env.state.cache).filter(k => /^login_cd_/.test(k))[0]];
    const st = await uiLogin(c, 'S003');
    p.win.T.signedIn(st.page.calls.filter(x => x.name === 'apiExchangeToken')[0].result.data, false); await p.flush(80);
    assert.strictEqual(p.session().role, 'STUDENT');
    assert.ok(p.$('.tab') && !p.$('.kpis') && p.doc.body.getAttribute('data-page') === 'student', p.text().slice(0, 200));
    p.clean();
  });

  t('U274', 'BL164: trang của học viên, tutor không bao giờ gọi apiAdminUi và không có CSS quản trị; phiên hết hạn lúc nạp thì về trang đăng nhập', async () => {
    const c = mk();
    for (const uid of ['S003', 'T001']) {
      const { session, page } = await uiLogin(c, uid);
      const p = open(c, { page: uid[0] === 'S' ? 'student' : 'tutor' }, { session });
      await p.flush(80);
      [page, p].forEach(x => { assert.strictEqual(calls(x, 'apiAdminUi').length, 0); assert.ok(!adminCss(x) && !x.win.T.views.admin.render.toString().includes('apiAdminHome')); });
      p.clean();
    }
    const { session } = await uiLoginEmail(c, ADMIN);
    c.api.clearDbCache_(); c.api.logout_(session.token);
    const p = open(c, { page: 'login' }, { session });
    await p.flush(80);
    assert.ok(p.$('#login') && !p.session(), p.text().slice(0, 200));
    p.clean();
  });
};
