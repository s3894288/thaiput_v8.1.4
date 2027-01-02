'use strict';
/**
 * ui_827.js · Test giao diện bản 8.2.7 (U280, U281): lưới giờ rảnh trên điện thoại, máy tính bảng xếp đủ hàng, mỗi hàng bắt đầu ở giờ chẵn.
 * ui.js nạp: require('./ui_827')(t, helpers).
 */
const assert = require('assert'), fs = require('fs'), path = require('path');
const { load } = require('./load');

module.exports = function (t, { mk, open, uiLogin }) {
  t('U280', '8.2.7: số cột lưới giờ rảnh ở màn cảm ứng chia hết số khung trong ngày và là số chẵn', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'Styles.html'), 'utf8'), { api } = load({ props: {} });
    const phone = /@media \(max-width: 559px\) \{ \.sb \.day \.slots \{ grid-template-columns: repeat\((\d+), minmax\(0, 1fr\)\)/.exec(css);
    const tablet = /@media \(pointer: coarse\) and \(min-width: 560px\) \{ \.sb \.day \.slots \{ grid-template-columns: repeat\((\d+), minmax\(0, 1fr\)\)/.exec(css);
    assert.ok(phone && tablet, 'phải đặt số cột cố định cho điện thoại và máy tính bảng');
    const slots = api.slotList_(); assert.ok(slots.length > 0 && slots[0].slice(3) === '00');
    [phone[1], tablet[1]].map(Number).forEach(n => { assert.strictEqual(slots.length % n, 0, n + ' cột để lại hàng lẻ'); assert.strictEqual(n % 2, 0, n + ' cột làm hàng bắt đầu ở nửa giờ'); });
  });

  t('U281', '8.2.7: màn cảm ứng từ 900px: bấm đầu ngày thì đóng mở được, xoay máy không tự mở lại; chuột từ 900px thì không đóng được', async () => {
    const c = mk(), { session } = await uiLogin(c, 'T001');
    for (const touch of [true, false]) {
      const p = open(c, { page: 'tutor' }, { session, wide: true }); await p.flush(60);
      if (touch) p.win.matchMedia = (q) => ({ matches: /min-width:\s*900px/.test(q) && !/pointer/.test(q), addListener() {}, removeListener() {} });
      p.click('.tab[data-tab="avail"]'); await p.flush(60);
      const day = p.$('.sb details.day');
      assert.ok(day.open, 'mở sẵn');
      const ev = new p.win.MouseEvent('click', { bubbles: true, cancelable: true });
      day.querySelector('summary').dispatchEvent(ev);
      assert.strictEqual(ev.defaultPrevented, !touch, touch ? 'cảm ứng: không chặn bấm' : 'chuột: lưới một hàng mỗi ngày, chặn bấm');
      day.open = false; p.win.dispatchEvent(new p.win.Event('resize'));
      assert.strictEqual(day.open, !touch, touch ? 'giữ trạng thái người dùng chọn' : 'chuột: luôn mở');
    }
  });
};
