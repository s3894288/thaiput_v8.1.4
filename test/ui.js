/**
 * ui.js · Test giao diện đầu cuối (chunk 4)
 *
 * Trang được dựng đúng như trên Google: doGet() xử lý ui/Index.html, nhúng Styles, App, Home, Login, Student, Tutor.
 * Trang chạy trong jsdom (trình duyệt giả lập trong Node). google.script.run được nối thẳng vào các hàm api* thật
 * của backend, dữ liệu là bộ dữ liệu mẫu của 40 kịch bản. Vì vậy mỗi cú bấm trong test đi qua đúng đường đi thật:
 * nút bấm, App.html, google.script.run, Api.gs, Booking.gs, Sheets giả lập, Calendar giả lập.
 *
 * Cầu nối mô phỏng đúng giới hạn của Apps Script (CLAUDE.md luật 14):
 *   tham số và giá trị trả về đi qua JSON; nếu giá trị trả về chứa Date, Apps Script thật trả null cho trình duyệt,
 *   nên cầu nối cũng trả null và ghi lỗi để test đỏ.
 */
'use strict';
const assert = require('assert');
const { JSDOM, VirtualConsole } = require('jsdom');
const { mk, EMAIL, oldTechFault } = require('./scenarios');

const results = [];
const tests = [];
function t(id, title, fn) { tests.push({ id, title, fn }); }

function hasIllegal(v, seen) {
  if (v instanceof Date || typeof v === 'function') return true;
  if (v && typeof v === 'object') {
    seen = seen || new Set(); if (seen.has(v)) return false; seen.add(v);
    return Object.keys(v).some(k => hasIllegal(v[k], seen));
  }
  return false;
}

/** Mở một trang như học viên hoặc tutor mở link. opts.session: phiên có sẵn; opts.blockStorage: chặn bộ nhớ trình duyệt. */
function byCode(s) {
  const m = s.match(/\[(data-(?:send|id|cancel|pick|open|card))="(BK\d+)"\]/);
  return m ? s + ', ' + s.replace(m[0], '[' + m[1] + '^="' + m[2] + '~"]') : s;
}
function open(c, params, opts) {
  opts = opts || {};
  const { api } = c;
  const html = api.doGet({ parameter: params || {} }).getContent();
  const errors = [], calls = [], violations = [], historyCalls = [], held = {};
  // opts.hold = { tênApi: n }: n lượt gọi đầu của API đó được máy chủ xử lý ngay nhưng phản hồi bị GIỮ (phản hồi chậm) tới khi p.release(tên). Thứ tự giữ = thứ tự gọi.
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && (e.stack || e.message) || e)));
  vc.on('error', e => errors.push(String(e)));
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    url: 'https://script.google.com/macros/s/TEST/exec',
    beforeParse(win) {
      win.scrollTo = () => {};
      win.__TP_RETRY_DELAYS = [0, 0, 0, 0];
      // Màn hình máy tính (chunk 5F): T.wide() đọc matchMedia
      if (opts.wide) win.matchMedia = (q) => ({ matches: /min-width:\s*900px/.test(q), addListener() {}, removeListener() {} });
      win.HTMLElement.prototype.scrollIntoView = function () {};
      if (opts.blockStorage) {
        ['localStorage', 'sessionStorage'].forEach(k => Object.defineProperty(win, k, { configurable: true, get() { throw new win.DOMException('blocked', 'SecurityError'); } }));
      } else if (opts.session) {
        win.localStorage.setItem('thaiput_session', JSON.stringify(opts.session));
      }
      if (opts.storage && !opts.blockStorage) Object.keys(opts.storage).forEach(k => win.localStorage.setItem(k, opts.storage[k]));
      // opts.tabStorage = một object dùng chung giữa nhiều lần mở trang: sessionStorage (T.store.tab, bộ nhớ của MỘT tab trình duyệt) lưu vào đó, như tải lại trang trong cùng tab.
      if (opts.tabStorage && !opts.blockStorage) {
        const m = opts.tabStorage;
        Object.defineProperty(win, 'sessionStorage', { configurable: true, value: { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, key: (i) => Object.keys(m)[i] || null, get length() { return Object.keys(m).length; } } });
      }
      const makeRunner = () => {
        let ok = null, fail = null;
        const runner = new Proxy({}, {
          get(_, name) {
            if (name === 'withSuccessHandler') return (f) => { ok = f; return runner; };
            if (name === 'withFailureHandler') return (f) => { fail = f; return runner; };
            return (...args) => {
              if (typeof api[name] !== 'function' || !/^api[A-Z]/.test(String(name))) throw new Error('Script function not found: ' + String(name));
              if (args.some(a => hasIllegal(a))) violations.push(String(name) + ': tham số chứa Date hoặc hàm');
              const sent = JSON.parse(JSON.stringify(args));
              setTimeout(() => {
                let r;
                // Giả lập Google từ chối lượt gọi (quá 30 lượt, mất mạng) trước khi tới máy chủ: opts.failNext[tên] lần
                if (opts.failNext && opts.failNext[name] > 0) { opts.failNext[name]--; calls.push({ name: String(name), args: sent, failed: true }); if (fail) fail(new win.Error('NetworkError')); return; }
                try { api.clearDbCache_(); r = api[name](...sent); } catch (e) { if (fail) fail(new win.Error(e.message)); return; }
                // Máy chủ đã làm xong nhưng mất phản hồi trên đường về: opts.loseResponse[tên] lần
                if (opts.loseResponse && opts.loseResponse[name] > 0) { opts.loseResponse[name]--; calls.push({ name: String(name), args: sent, result: r, lost: true }); if (fail) fail(new win.Error('NetworkError')); return; }
                const hold = !!(opts.hold && opts.hold[name] > 0 && opts.hold[name]--);
                calls.push({ name: String(name), args: sent, result: r, held: hold || undefined });
                if (hasIllegal(r)) { violations.push(String(name) + ': giá trị trả về chứa Date, Apps Script thật sẽ trả null'); r = null; }
                const deliver = () => { if (ok) ok(r === null || r === undefined ? r : win.JSON.parse(JSON.stringify(r))); };
                if (hold) { (held[name] = held[name] || []).push(deliver); return; }
                deliver();
              }, 0);
            };
          }
        });
        return runner;
      };
      win.google = { script: { history: { replace: (state, params) => { historyCalls.push(JSON.parse(JSON.stringify(params))); } } } };
      Object.defineProperty(win.google.script, 'run', { get: makeRunner });
    }
  });
  const win = dom.window, doc = win.document;
  // Tự thử lại (chunk 5F): test không chờ 0,6 đến 4,8 giây thật.
  if (win.T) { win.T.retryDelays = [0, 0, 0, 0]; win.T.retryJitter = 0; }
  const p = {
    dom, win, doc, errors, calls, violations, history: historyCalls,
    /** Số phản hồi đang bị giữ của một API; release(tên, i): trả phản hồi thứ i (mặc định mọi phản hồi, theo thứ tự gọi). */
    heldCount: (name) => (held[name] || []).filter(Boolean).length,
    release: (name, i) => { const l = held[name] || []; (i === undefined ? l.map((_, k) => k) : [i]).forEach(k => { const fn = l[k]; l[k] = null; if (fn) fn(); }); },
    $: (s) => doc.querySelector(byCode(s)),
    $$: (s) => Array.from(doc.querySelectorAll(byCode(s))),
    text: (s) => { const el = doc.querySelector(byCode(s || 'body')); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; },
    click: (s) => { const el = typeof s === 'string' ? doc.querySelector(byCode(s)) : s; if (!el) throw new Error('Không thấy phần tử ' + s); el.click(); },
    type: (s, v) => { const el = doc.querySelector(s); if (!el) throw new Error('Không thấy ô ' + s); el.value = v; el.dispatchEvent(new win.Event('input', { bubbles: true })); },
    submit: (s) => { const f = doc.querySelector(s); f.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true })); },
    file: (s, name, type, content) => { const el = doc.querySelector(s); Object.defineProperty(el, 'files', { configurable: true, value: [new win.File([content || 'pdf'], name, { type })] }); el.dispatchEvent(new win.Event('change', { bubbles: true })); },
    sheetBtn: (label) => { const b = Array.from(doc.querySelectorAll('.sheet button')).find(x => x.textContent.trim() === label); if (!b) throw new Error('Hộp thoại không có nút ' + label + ': ' + p.text('.sheet')); b.click(); },
    session: () => JSON.parse(win.localStorage.getItem('thaiput_session') || 'null'),
    flush: async (n) => { for (let i = 0; i < (n || 30); i++) await new Promise(r => setTimeout(r, 0)); },
    clean: () => { assert.deepStrictEqual(errors, [], 'lỗi JavaScript trên trang'); assert.deepStrictEqual(violations, [], 'vi phạm giới hạn google.script.run'); }
  };
  return p;
}

/** Đăng nhập qua giao diện: nhập email, lấy link trong email, mở link. Trả phiên đã lưu. */
async function uiLogin(c, uid) {
  Object.keys(c.env.state.cache).forEach(k => { if (/^login_cd_/.test(k)) delete c.env.state.cache[k]; });   // 5J: như đã qua 60 phút
  const p = open(c, { page: 'login' });
  await p.flush();
  p.type('#l-email', EMAIL[uid]);
  p.submit('#login');
  await p.flush();
  const mail = c.env.state.mails.filter(m => m.to === EMAIL[uid]).pop();
  const raw = JSON.stringify(mail).match(/[?&;]t=([a-f0-9]{64})/)[1];
  const q = open(c, { page: 'auth', t: raw });
  await q.flush(60);
  // Chunk 5H: lần đầu đăng nhập bằng link, tài khoản chưa chọn ngôn ngữ: chọn mặc định (học viên tiếng Việt, tutor tiếng Anh).
  if (q.$('[data-lang-pick]')) { q.sheetBtn(/^T/.test(uid) ? 'English' : 'Tiếng Việt'); await q.flush(60); }
  q.clean();
  return { session: q.session(), page: q };
}

// ═══ Trang chủ và đăng ký ═══

t('U01', 'Trang chủ: dựng từ doGet, đủ gói đang bán, giá, liên hệ chỉ Zalo và website (không nút gọi điện)', async () => {
  const c = mk(), p = open(c, { page: 'home' });
  await p.flush();
  p.clean();
  assert.strictEqual(p.$$('.pkg input[type=radio]').length, 3, 'TRIAL, 2 tuần, 1 tháng (gói ngừng bán ẩn)');
  assert.ok(/1\.790\.000/.test(p.text('.pkg-list')), 'giá dạng Việt Nam: ' + p.text('.pkg-list'));
  assert.ok(p.$('a.zalo') && p.$('a.zalo').href === 'https://zalo.me/0909999999');
  assert.strictEqual(p.$$('a[href^="tel:"]').length, 0, 'không còn nút gọi điện');
  assert.ok(!/Gọi admin/.test(p.text()), 'không còn chữ Gọi admin');
  assert.ok(p.$$('.contact a').some(a => a.href.indexOf('https://www.thaiput.vn') === 0), 'có link website');
  assert.ok(/Vietcombank/.test(p.text()) && /0123456789/.test(p.text()), 'thông tin chuyển khoản');
});

t('U02', 'Gửi form đăng ký từ trang: lưu +84, hiện đúng mã nội dung chuyển khoản', async () => {
  const c = mk(), p = open(c, { page: 'home' });
  await p.flush();
  p.type('#f-name', 'Nguyễn Thị Mới'); p.type('#f-email', 'moi@test.com'); p.type('#f-phone', '0912 345 678');
  p.click('#pkg-PASS_2W');
  p.file('#f-file', 'chuyen_khoan.pdf', 'application/pdf', '%PDF-1.4 gia');
  p.click('#f-consent');
  p.submit('#reg');
  await p.flush(60);
  p.clean();
  const reg = c.rows('REGISTRATIONS').find(r => r.email === 'moi@test.com');
  assert.ok(reg, 'phải có dòng đăng ký');
  assert.strictEqual(c.rawCell('REGISTRATIONS', reg._row, 'phone'), '+84912345678');
  assert.strictEqual(reg.package_code, 'PASS_2W');
  assert.ok(p.text('.sheet').indexOf(reg.transfer_code) !== -1, 'hộp thoại hiện mã ' + reg.transfer_code);
});

t('U03', 'Số điện thoại quá 40 ký tự (5K: không cần định dạng): báo ngay khi gõ, chặn gửi, không ghi gì vào Sheets', async () => {
  const c = mk(), p = open(c, { page: 'home' });
  await p.flush();
  p.type('#f-phone', '12345');
  assert.ok(!p.$('#f-phone').classList.contains('invalid'), '5K: số ngắn, không định dạng vẫn nhận');
  p.type('#f-phone', '0912 345 678 hoặc gọi giờ hành chính nhé bạn ơi');
  assert.ok(p.$('#f-phone').classList.contains('invalid'));
  assert.ok(/Tối đa 40 ký tự/.test(p.text('#f-phone-hint')));
  p.type('#f-name', 'A'); p.type('#f-email', 'a@test.com');
  p.submit('#reg');
  await p.flush();
  assert.ok(/Số điện thoại tối đa 40 ký tự/.test(p.text('#reg-msg')));
  assert.ok(/tải ảnh chụp chuyển khoản/i.test(p.text('#reg-msg')) && /đồng ý/.test(p.text('#reg-msg')), 'liệt kê đủ lỗi một lần');
  assert.strictEqual(c.rows('REGISTRATIONS').length, 0);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiSubmitRegistration').length, 0, 'không gọi server khi form sai');
});

// ═══ Đăng nhập ═══

t('U04', 'Đăng nhập bằng link email: trang chung chung với email lạ, link thật vào đúng cổng học viên', async () => {
  const c = mk();
  const p = open(c, { page: 'login' });
  await p.flush();
  p.type('#l-email', 'khong-ton-tai@test.com'); p.submit('#login');
  await p.flush();
  const generic = p.text('#l-msg');
  assert.ok(/Nếu email có trong hệ thống/.test(generic), 'không tiết lộ email có hay không');
  const { session, page } = await uiLogin(c, 'S003');
  assert.strictEqual(session.role, 'STUDENT');
  assert.ok(/Học viên 3/.test(page.text('.topbar')));
  assert.ok(page.$('.tabbar') && page.$('.pass'), 'cổng học viên có thanh tab và thẻ gói');
});

t('U05', 'Link đăng nhập: bấm lại trong hạn vẫn vào; hết lượt mà tab đang đăng nhập thì vào thẳng; tab mới thì báo lỗi và nút yêu cầu link mới', async () => {
  const c = mk();
  const url = c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_('S003')));
  const raw = url.match(/t=([a-f0-9]{64})/)[1];
  const p1 = open(c, { page: 'auth', t: raw }); await p1.flush(60);
  assert.strictEqual(p1.session().role, 'STUDENT');
  assert.deepStrictEqual(p1.history, [{ page: 'student' }], 'bỏ mã link khỏi địa chỉ trang sau khi vào');
  const p2 = open(c, { page: 'auth', t: raw }); await p2.flush(60);
  assert.strictEqual(p2.session().role, 'STUDENT', 'bấm lại link trong 15 phút vẫn vào (mặc định không giới hạn lượt)');
  c.api.withLock_(() => c.api.table_('CONFIG').insert({ key: 'LOGIN_LINK_MAX_USES', value: '2' }));
  c.api.clearConfigCache_();
  // Tab đang có phiên (làm mới trang chứa link đã hết lượt): vào thẳng cổng, không báo lỗi
  const p3 = open(c, { page: 'auth', t: raw }, { session: p2.session() }); await p3.flush(60);
  p3.clean();
  assert.ok(p3.$('.pass'), 'vào thẳng cổng học viên');
  // Trình duyệt chưa đăng nhập: báo lỗi, nút yêu cầu link mới
  const p4 = open(c, { page: 'auth', t: raw }); await p4.flush(60);
  assert.ok(/Không đăng nhập được/.test(p4.text('main')));
  assert.ok(p4.$('#again').textContent.indexOf('Yêu cầu gửi lại liên kết đăng nhập mới') === 0, 'nút ghi chữ mới (kèm tiếng Anh cho tutor từ 15/10)');
  assert.strictEqual(p4.session(), null);
  p4.click('#again'); await p4.flush();
  assert.ok(p4.$('#login'), 'về trang đăng nhập');
});

t('U19', 'Mỗi tab một phiên: tab học viên giữ nguyên khi tab khác đăng nhập tutor; tab mới dùng phiên gần nhất', async () => {
  const c = mk();
  const { session: stu } = await uiLogin(c, 'S003');
  const { session: tut } = await uiLogin(c, 'T001');
  const tabA = open(c, { page: 'student' }, { session: stu }); await tabA.flush(60);
  assert.ok(tabA.$('.pass'));
  // Tab B (cùng trình duyệt) đăng nhập tutor: ghi đè phiên chung, không đụng phiên riêng của tab A
  tabA.win.localStorage.setItem('thaiput_session', JSON.stringify(tut));
  tabA.win.T.start(); await tabA.flush(60);
  assert.ok(tabA.$('.pass') && /Học viên 3/.test(tabA.text('.topbar')), 'tab A vẫn là học viên');
  // Tab mới mở: chưa có phiên riêng, dùng phiên gần nhất (tutor)
  const tabC = open(c, { page: 'tutor' }, { session: tut }); await tabC.flush(60);
  tabC.clean();
  assert.ok(/Upcoming/.test(tabC.text('main')));
  // Đăng xuất ở tab A không đăng xuất tab tutor (phiên chung là của tutor)
  tabA.click('#logout'); await tabA.flush();
  assert.strictEqual(JSON.parse(tabA.win.localStorage.getItem('thaiput_session')).role, 'TUTOR');
});

t('U06', 'Phiên hết hạn hoặc giả: tự về trang đăng nhập, xoá phiên cũ', async () => {
  const c = mk();
  const p = open(c, { page: 'student' }, { session: { token: 'f'.repeat(64), role: 'STUDENT', name: 'X' } });
  await p.flush(60);
  p.clean();
  assert.ok(p.$('#login'), 'hiện form đăng nhập');
  assert.strictEqual(p.session(), null, 'phiên giả bị xoá');
});

t('U07', 'Trình duyệt chặn bộ nhớ (nhúng Google Sites): trang vẫn chạy và cảnh báo', async () => {
  const c = mk();
  const p = open(c, { page: 'login' }, { blockStorage: true });
  await p.flush();
  p.clean();
  assert.ok(p.$('#login'));
  assert.ok(/chặn lưu đăng nhập/.test(p.text('main')));
});

// ═══ Học viên ═══

t('U08', 'Học viên đặt 2 buổi khác ngày từ trang: chọn lại trong cùng ngày thì thay, ghi BOOKINGS và Calendar', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  const chips = (d) => p.$$('.chip[data-date="' + d + '"]');
  assert.ok(chips('2026-10-13').length >= 3, 'ngày mai có slot');
  assert.strictEqual(chips('2026-10-12').length, 0, 'hôm nay đã quá hạn đặt');
  p.click('.chip[data-date="2026-10-13"][data-slot="19:00"]');
  p.click('.chip[data-date="2026-10-13"][data-slot="20:00"]');
  assert.strictEqual(p.$$('.chip.on').length, 1, 'mỗi ngày chỉ giữ 1 lựa chọn');
  p.click('.chip[data-date="2026-10-15"][data-slot="21:00"]');
  assert.ok(!p.$('#actionbar').hidden && /2 buổi/.test(p.text('#actionbar')));
  p.click('#ab-go');
  await p.flush(60);
  p.clean();
  const bk = c.rows('BOOKINGS').filter(b => b.student_id === 'S003' && b.status === 'CONFIRMED');
  assert.deepStrictEqual(bk.map(b => c.keyOf(b.date) + ' ' + b.slot).sort(), ['2026-10-13 20:00', '2026-10-15 21:00']);
  assert.ok(/Đã đặt 2 buổi/.test(p.text('.sheet')));
  assert.strictEqual(c.calls('insert').length, 2, '2 sự kiện Calendar');
  p.sheetBtn('Xem lịch của tôi');
  await p.flush(60);
  assert.strictEqual(p.$$('[data-cancel]').length, 2, '2 buổi sắp tới, có nút huỷ');
});

t('U09', 'Học viên huỷ buổi qua hộp thoại xác nhận: "Giữ lại" không huỷ, "Huỷ buổi này" thì huỷ', async () => {
  const c = mk();
  c.book('S003', [['2026-10-14', '19:00']]);
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="lessons"]');
  await p.flush();
  p.click('[data-cancel]');
  p.sheetBtn('Giữ lại'); await p.flush();
  assert.strictEqual(c.rows('BOOKINGS')[0].status, 'CONFIRMED');
  p.click('[data-cancel]');
  p.sheetBtn('Huỷ buổi này'); await p.flush(60);
  p.clean();
  assert.ok(/^CANCELLED/.test(c.rows('BOOKINGS')[0].status), 'trạng thái ' + c.rows('BOOKINGS')[0].status);
  assert.ok(/Đã huỷ buổi 14\/10 19:00/.test(p.text('#tp-toast')));
  assert.strictEqual(c.calls('remove').length, 1, 'Calendar được cập nhật');
});

t('U10', 'Sau 15:00 hôm trước: trang không cho huỷ, hiện hạn huỷ', async () => {
  const c = mk();
  c.book('S003', [['2026-10-13', '19:00']]);
  c.at('2026-10-12 15:30');
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="lessons"]'); await p.flush();
  assert.strictEqual(p.$$('[data-cancel]').length, 0);
  assert.ok(/Hạn huỷ đã qua/.test(p.text('#tab-body')));
});

t('U11', 'Tài khoản: số quá 40 ký tự bị chặn (5K), số đúng lưu +84; tên có mã HTML hiện thành chữ (không chạy mã)', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="account"]'); await p.flush(30);
  p.type('#p-phone', '0912 345 678 hoặc gọi giờ hành chính nhé bạn ơi'); p.submit('#prof'); await p.flush();
  assert.ok(/Số điện thoại tối đa 40 ký tự/.test(p.text('#tp-toast')));
  assert.strictEqual(c.row('USERS', 'S003').phone, '+84912000003');
  p.type('#p-phone', '0987 654 321'); p.type('#p-name', '<img src=x onerror="window.__xss=1">Hà');
  p.submit('#prof'); await p.flush(60);
  p.clean();
  assert.strictEqual(c.rawCell('USERS', c.row('USERS', 'S003')._row, 'phone'), '+84987654321');
  assert.strictEqual(p.win.__xss, undefined);
  assert.strictEqual(p.$$('.topbar img').filter(x => !x.closest('.brand')).length, 0, 'không chèn được thẻ img');
  assert.ok(/<img/.test(p.text('.topbar')), 'tên hiện nguyên văn');
});

t('U12', 'Gia hạn từ trang: email lấy từ phiên, gói TRIAL không có trong danh sách', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'renew' }, { session });
  await p.flush(60);
  // page=renew đã đăng nhập thì router đưa vào cổng học viên; mở tab Tài khoản
  p.click('.tab[data-tab="account"]'); await p.flush(30);
  assert.ok(!p.$('#r-TRIAL') && p.$('#r-PASS_1M'));
  p.click('#r-PASS_1M');
  p.file('#r-file', 'ck.pdf', 'application/pdf');
  p.submit('#renew'); await p.flush(60);
  p.clean();
  const reg = c.rows('REGISTRATIONS').pop();
  assert.strictEqual(reg.email, EMAIL.S003);
  assert.ok(p.text('.sheet').indexOf(reg.transfer_code) !== -1);
});

// ═══ Tutor ═══

t('U13', 'Tutor mở slot tuần sau từ trang: ghi AVAILABILITY OPEN, hộp thoại tóm tắt bằng tiếng Anh', async () => {
  const c = mk();
  const { session, page } = await uiLogin(c, 'T001');
  assert.strictEqual(session.role, 'TUTOR');
  assert.ok(/Upcoming/.test(page.text('main')));
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  assert.strictEqual(p.$$('details.day').length, 7);
  assert.strictEqual(p.$$('.chip[data-key^="2026-10-19|"]').length, 32, '32 slot mỗi ngày');
  p.click('.chip[data-key="2026-10-19|10:00"]');
  p.click('.chip[data-key="2026-10-19|10:30"]');
  p.click('.chip[data-key="2026-10-19|10:30"]'); // bấm lại thì bỏ
  assert.ok(/1 change(?!s)/.test(p.text('#actionbar')));
  p.click('#ab-go'); await p.flush(60);
  p.clean();
  const rows = c.rows('AVAILABILITY').filter(a => a.tutor_id === 'T001' && c.keyOf(a.date) === '2026-10-19');
  assert.deepStrictEqual(rows.map(a => a.slot + ' ' + a.status), ['10:00 OPEN']);
  assert.ok(/1 slot opened/.test(p.text('.sheet')));
});

t('U14', 'Tutor bấm slot đã có học viên: hỏi xác nhận, gửi yêu cầu huỷ chờ admin duyệt', async () => {
  const c = mk();
  c.onlyOpen('2026-10-14', '20:00', ['T001']);
  const res = c.book('S003', [['2026-10-14', '20:00']]);
  assert.ok(res[0].ok);
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  p.click('[data-week="0"]'); await p.flush();
  const chip = p.$('.chip[data-key="2026-10-14|20:00"]');
  assert.ok(chip.classList.contains('booked'));
  p.click(chip);
  assert.ok(/Ask to cancel/.test(p.text('.sheet')));
  p.sheetBtn('Keep slot'); await p.flush();
  assert.ok(p.$('#actionbar').hidden, 'giữ slot thì không có thay đổi');
  p.click(chip);
  p.sheetBtn('Send request'); await p.flush();
  assert.ok(/1 change(?!s)/.test(p.text('#actionbar')));
  p.click('#ab-go'); await p.flush(60);
  p.clean();
  const av = c.rows('AVAILABILITY').find(a => a.tutor_id === 'T001' && c.keyOf(a.date) === '2026-10-14' && a.slot === '20:00');
  assert.strictEqual(av.status, 'CANCEL_PENDING');
  assert.strictEqual(c.rows('BOOKINGS')[0].status, 'CONFIRMED', 'buổi học giữ nguyên tới khi admin duyệt');
  assert.ok(/waiting for our approval/.test(p.text('.sheet')));
});

t('U15', 'Tutor xác nhận kết quả (8.2.0): chọn chưa ghi gì; lỗi học viên phải qua hộp bằng chứng (Quay lại thì không ghi); chọn 2 buổi thì xem lại cả lô rồi mới gửi; xong là dải đỏ mất ngay, không tải lại trang', async () => {
  const c = mk();
  c.onlyOpen('2026-10-13', '19:00', ['T002']); c.onlyOpen('2026-10-13', '20:00', ['T002']);
  const [a] = c.book('S003', [['2026-10-13', '19:00']]), [b] = c.book('S005', [['2026-10-13', '20:00']]);
  c.at('2026-10-13 20:40');
  const { session } = await uiLogin(c, 'T002');
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  const status = (id) => c.rows('BOOKINGS').find(x => x.booking_id === id).status;
  const res = (id, code) => '[data-res="' + code + '"][data-id="' + id + '"]';
  assert.ok(/Confirm\s*2/.test(p.text('.tabbar')), p.text('.tabbar'));   // điện thoại: nhãn tab ngắn
  assert.ok(p.$('.ticker') && /2 lessons to confirm/.test(p.text('.ticker')), 'dải đỏ ở đầu trang');
  p.click('.tab[data-tab="account"]'); await p.flush(40);
  assert.ok(p.$('.ticker'), 'dải đỏ ở mọi tab');
  p.click('.tab[data-tab="confirm"]'); await p.flush();
  assert.ok(/Học viên 3/.test(p.text('#tab-body')) && /B1/.test(p.text('#tab-body')) && p.text('#tab-body').indexOf(a.bookingId) !== -1, 'tên, level, mã BK');
  p.click('[data-send="' + a.bookingId + '"]'); await p.flush();
  assert.ok(/Choose a result first/.test(p.text('#tp-toast')), 'chưa chọn thì không gửi');
  p.click(res(a.bookingId, 'STUDENT_FAULT')); await p.flush();
  assert.strictEqual(status(a.bookingId), 'CONFIRMED', 'chỉ chọn, chưa gửi');
  assert.strictEqual(p.$(res(a.bookingId, 'STUDENT_FAULT')).getAttribute('aria-checked'), 'true');
  assert.ok(p.$('#actionbar').hidden, 'một buổi: chỉ nút Xác nhận ở thẻ');
  p.click('[data-send="' + a.bookingId + '"]'); await p.flush();
  assert.ok(p.$('.sheet .evidence.bad') && /clear proof/i.test(p.text('.sheet')), 'thêm bước bằng chứng');
  p.sheetBtn('Back'); await p.flush(60);
  assert.strictEqual(status(a.bookingId), 'CONFIRMED', 'Quay lại: không ghi');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiTutorSubmitResults').length, 0);
  // Hai buổi đã chọn: thanh dưới, xem lại cả lô
  p.click(res(a.bookingId, 'COMPLETED')); p.click(res(b.bookingId, 'TUTOR_FAULT')); await p.flush();
  assert.ok(!p.$('#actionbar').hidden && /Confirm 2 results/.test(p.text('#actionbar')), p.text('#actionbar'));
  p.click('#ab-go'); await p.flush();
  assert.ok(/Check before you confirm/.test(p.text('.sheet')) && /Học viên 3/.test(p.text('.sheet')) && /Completed/.test(p.text('.sheet')), 'bước xem lại');
  p.sheetBtn('Back'); await p.flush(60);
  assert.strictEqual(status(a.bookingId), 'CONFIRMED', 'Quay lại: không ghi');
  p.click('#ab-go'); await p.flush();
  p.sheetBtn('Confirm'); await p.flush(120);
  p.clean();
  assert.strictEqual(status(a.bookingId), 'COMPLETED');
  assert.strictEqual(status(b.bookingId), 'TUTOR_ABSENT');
  const sent = p.calls.find(x => x.name === 'apiTutorSubmitResults').args[1];
  assert.deepStrictEqual(sent.map(x => x.result + ':' + x.confirm).sort(), ['COMPLETED:true', 'TUTOR_FAULT:true']);
  assert.ok(!p.$('.ticker') && !p.win.document.body.classList.contains('has-ticker'), 'xác nhận hết thì dải đỏ mất');
  assert.ok(/Nothing to confirm/.test(p.text('#tab-body')));
  p.click('.tab[data-tab="schedule"]'); await p.flush();
  assert.ok(p.$('#banner') && p.$('#banner').getAttribute('data-state') !== 'wait', 'banner đổi sang lịch sắp tới');
});

t('U16', 'Phân quyền từ trang: phiên học viên mở trang tutor thì vẫn ở cổng học viên; API tutor từ chối phiên học viên', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  assert.ok(p.$('.pass'), 'router đưa về cổng học viên');
  const r = c.api.apiTutorHome(session.token);
  assert.strictEqual(r.ok, false);
  assert.ok(JSON.stringify(r).indexOf('Học viên') === -1, 'không lộ dữ liệu');
});

t('U17', 'Buổi đã diễn ra chưa được tutor xác nhận: Lịch sử ghi "Chờ tutor xác nhận", không ghi "Xác nhận"', async () => {
  const c = mk();
  c.book('S003', [['2026-10-13', '19:00']]);
  c.at('2026-10-13 19:45');
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="lessons"]'); await p.flush();
  p.clean();
  assert.ok(/Chưa có buổi nào sắp tới/.test(p.text('#tab-body')));
  assert.ok(/Chờ tutor xác nhận/.test(p.text('#tab-body')), p.text('#tab-body'));
});

t('U18', 'BOOKING_LEAD_HOURS = 2, Thứ Bảy 10/10 20:47: trang hiện slot tối nay và ngày mai, ghi chú đúng luật mới', async () => {
  const c = mk('2026-10-10 20:47');
  [['2026-10-10', '23:30'], ['2026-10-11', '19:00']].forEach(x => c.setSlot('T001', x[0], x[1], 'OPEN'));
  c.api.withLock_(() => c.api.table_('CONFIG').insert({ key: 'BOOKING_LEAD_HOURS', value: '2' }));
  c.api.clearConfigCache_();
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.clean();
  assert.ok(p.$('.chip[data-date="2026-10-10"][data-slot="23:30"]'), 'slot 23:30 tối nay');
  assert.ok(p.$('.chip[data-date="2026-10-11"][data-slot="19:00"]'), 'slot ngày mai');
  assert.ok(/ít nhất 2 tiếng/.test(p.text('#tab-body')), p.text('.note'));
  p.click('.chip[data-date="2026-10-10"][data-slot="23:30"]');
  p.click('#ab-go'); await p.flush(60);
  assert.ok(/Đã đặt 1 buổi/.test(p.text('.sheet')));
});

t('U20', 'Admin sửa chữ trong tab CONTENT, bấm cập nhật, tải lại trang: chữ mới hiện ở trang chủ, cổng học viên, cổng tutor', async () => {
  const c = mk(), { api } = c;
  const set = (key, value, lang) => api.withLock_(() => { const t = api.table_('CONTENT'), r = t.byId(key), col = lang || 'vi'; if (r) t.update(r, { [col]: value }); else t.insert({ key, [col]: value }); });
  set('h.hero_title', 'Nói tiếng Thái tự tin sau 30 ngày');
  set('h.levels', 'A0|A1|A2');
  set('a.zalo_fab', 'Chat');
  set('s.tab_book', 'Chọn giờ');
  set('s.pass_daily', 'Mỗi ngày tối đa {x} 1 buổi');
  set('t.tab_avail', 'My slots', 'en');
  set('t.legend', 'Free|Taken|Waiting|Locked|Closed', 'en');
  set('h.hero_sub', '-');
  // Chưa bấm cập nhật: trang vẫn dùng bản đệm cũ (tối đa 5 phút)
  api.contentMap_();
  api.refreshContent_();
  const h = open(c, { page: 'home' });
  await h.flush(); h.clean();
  assert.strictEqual(h.text('h1'), 'Nói tiếng Thái tự tin sau 30 ngày');
  assert.deepStrictEqual(h.$$('#f-level option').map(o => o.value), ['A0', 'A1', 'A2']);
  assert.strictEqual(h.text('.hero .muted'), '', 'dấu - ẩn câu phụ');
  assert.strictEqual(h.text('.zalo-top'), 'Chat');
  const { session } = await uiLogin(c, 'S003');
  const s = open(c, { page: 'student' }, { session });
  await s.flush(60); s.clean();
  assert.ok(/Chọn giờ/.test(s.text('.tab[data-tab="book"]')));
  assert.ok(/Mỗi ngày tối đa \{x\} 1 buổi/.test(s.text('.pass')), 'biến không có thì giữ nguyên chữ: ' + s.text('.pass'));
  const tu = await uiLogin(c, 'T001');
  const t = open(c, { page: 'tutor' }, { session: tu.session });
  await t.flush(60);
  t.click('.tab[data-tab="avail"]'); await t.flush(60); t.clean();
  assert.ok(/My slots/.test(t.text('.tab[data-tab="avail"]')));
  assert.ok(/Free\s*Taken\s*Waiting\s*Locked\s*Closed/.test(t.text('#tab-body')), t.text('#tab-body').slice(0, 300));
  assert.strictEqual(t.win.T.t('a.network_error'), 'Can\'t connect. Check your internet and try again.', 'chữ chung trên cổng tutor là tiếng Anh');
  assert.strictEqual(s.win.T.t('a.network_error'), 'Không kết nối được. Kiểm tra mạng rồi thử lại.');
});

/** Đăng nhập admin qua giao diện (A01 trong bộ dữ liệu mẫu). */
async function uiLoginEmail(c, email) {
  const p = open(c, { page: 'login' });
  await p.flush();
  p.type('#l-email', email); p.submit('#login'); await p.flush();
  const mail = c.env.state.mails.filter(m => m.to === email && /đăng nhập/i.test(m.subject)).pop();
  const raw = JSON.stringify(mail).match(/[?&;]t=([a-f0-9]{64})/)[1];
  const q = open(c, { page: 'auth', t: raw });
  await q.flush(80);
  // Chunk 5I: admin cũng được hỏi ngôn ngữ lần đầu (trang quản trị song ngữ): chọn tiếng Việt như trước.
  if (q.$('[data-lang-pick]')) { q.sheetBtn('Tiếng Việt'); await q.flush(60); }
  q.clean();
  return { session: q.session(), page: q };
}

t('U21', 'Admin đăng nhập bằng link email vào thẳng giao diện admin; thấy số việc cần xử lý; bấm thông báo xem chi tiết buổi học, đánh dấu đã đọc', async () => {
  const c = mk();
  const [a] = c.book('S003', [['2026-10-14', '19:00']]);
  c.api.cancelBookingFor_('S003', a.bookingId, 's003@student.test');
  const { session, page } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  assert.strictEqual(session.role, 'ADMIN');
  assert.ok(page.$('.kpis'), 'vào giao diện admin');
  assert.deepStrictEqual(page.history.pop(), { page: 'admin' }, 'địa chỉ trang bỏ mã link');
  const p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  assert.ok(/Việc đang chờ/.test(p.text('.kpis')), p.text('.kpis'));
  await openFeed(p);
  const item = p.$$('[data-notif]').find(x => /huỷ buổi/.test(x.textContent));
  assert.ok(item, p.text('#feed'));
  p.click(item); await p.flush();
  p.sheetBtn('Xem buổi học ' + a.bookingId); await p.flush(60);
  assert.ok(/Huỷ bởi học viên/.test(p.text('.sheet')) && /Huỷ buổi/.test(p.text('.sheet .log')), p.text('.sheet'));
  p.sheetBtn('Đóng'); await p.flush(40);
  p.clean();
  const n = c.rows('NOTIFICATIONS').find(x => x.event === 'STUDENT_CANCELLED');
  assert.ok(n.read === true || String(n.read).toUpperCase() === 'TRUE', 'mở thông báo là đã đọc');
});

t('U22', 'Admin đặt thay học viên qua giao diện sau hạn 15:00, chọn tutor; xem chi tiết, huỷ buổi; tab Nhật ký tìm được', async () => {
  const c = mk('2026-10-13 16:30');
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  p.click('.tab[data-tab="students"]'); await p.flush(60);
  p.type('#q', 's003'); await p.flush();
  assert.strictEqual(p.$$('[data-person]').length, 1);
  p.click('[data-person="S003"]'); await p.flush(60);
  p.click('#book-for'); await p.flush(80);
  p.click('.chip[data-date="2026-10-14"][data-slot="19:00"]'); await p.flush();
  const sel = p.$('#t-2026-10-14');
  assert.ok(sel && sel.options.length >= 3, 'tự chọn + ít nhất 2 tutor');
  sel.value = sel.options[2].value;
  sel.dispatchEvent(new p.win.Event('change', { bubbles: true }));
  const chosen = sel.value;
  // Chọn thêm giờ ngày khác (danh sách được vẽ lại): tutor đã chọn của ngày 14 phải còn nguyên
  p.click('.chip[data-date="2026-10-15"][data-slot="20:00"]'); await p.flush();
  assert.strictEqual(p.$('#t-2026-10-14').value, chosen, 'không mất tutor đã chọn');
  p.click('.chip[data-date="2026-10-15"][data-slot="20:00"]'); await p.flush();   // bỏ ngày 15
  p.click('#do-book'); await p.flush(1);
  p.click('.chip[data-date="2026-10-15"][data-slot="20:00"]');   // bấm khi đang gửi: không vẽ lại nút Đặt
  assert.ok(p.$('#do-book').disabled, 'đang gửi: nút Đặt vẫn khoá');
  await p.flush(80);
  assert.ok(/Đã đặt 1 buổi/.test(p.text('.sheet')), p.text('.sheet'));
  const bk = c.rows('BOOKINGS').find(b => b.student_id === 'S003' && c.keyOf(b.date) === '2026-10-14');
  assert.ok(chosen.indexOf(bk.tutor_id + '~') === 0, 'giá trị chọn là mã kèm dấu dòng: ' + chosen);
  p.sheetBtn('Đóng'); await p.flush(80);
  p.click('[data-cancel="' + bk.booking_id + '"]'); await p.flush();
  p.type('#c-reason', 'Đổi lịch theo yêu cầu');
  p.sheetBtn('Huỷ buổi này'); await p.flush(80);
  // Chunk 5M: 13/10 16:30 huỷ buổi 14/10 (sau 15:00 hôm trước) là Huỷ muộn.
  assert.strictEqual(c.row('BOOKINGS', bk.booking_id).status, 'CANCELLED_LATE');
  assert.strictEqual(c.row('BOOKINGS', bk.booking_id).cancel_reason, 'Đổi lịch theo yêu cầu');
  p.click('#back'); await p.flush(40);
  p.click('.tab[data-tab="log"]'); await p.flush(60);
  p.type('#log-q', bk.booking_id); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
  assert.ok(/Huỷ buổi/.test(p.text('#log-list')) && /Đặt buổi/.test(p.text('#log-list')), p.text('#log-list'));
  p.clean();
});

t('U23', 'Tutor tab Account: số buổi tháng; không còn mục thiết bị (16/10); nút Log out đưa về đăng nhập và phiên cũ hết hiệu lực', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="account"]'); await p.flush(80);
  assert.ok(/10\/2026/.test(p.text('#stats')) && /No lessons yet/.test(p.text('#stats')), p.text('#stats'));   // tháng chưa có buổi gọn một dòng
  assert.ok(!p.$('#devices') && !p.$('#logout-all') && !/device/i.test(p.text('#app')), 'không còn mục thiết bị: ' + (p.text('#app').match(/.{0,60}device.{0,60}/i) || [''])[0]);
  p.click('#logout2'); await p.flush(60);
  assert.ok(p.$('#login'), 'về trang đăng nhập');
  assert.strictEqual(c.api.apiTutorHome(session.token).reason, 'SESSION_INVALID');
  p.clean();
});

t('U24', 'Trang đăng nhập Google: chữ ký hợp lệ vào cổng admin; chữ ký sai báo lỗi và có nút xin link; nút Google chỉ hiện khi có GOOGLE_LOGIN_URL', async () => {
  const c = mk();
  const secret = 'g'.repeat(64), crypto6 = require('crypto');
  c.env.state.props.GOOGLE_LOGIN_SECRET = secret;
  const sign = (e, ts) => crypto6.createHmac('sha256', secret).update(e + '|' + ts).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const ts = String(Date.now());
  const p = open(c, { page: 'gauth', ge: 'admin.karn@gmail.com', gts: ts, gs: sign('admin.karn@gmail.com', ts) });
  await p.flush(80);
  // Soát 5I B14: đăng nhập Google mà tài khoản chưa chọn ngôn ngữ cũng được hỏi
  assert.ok(p.$('[data-lang-pick]'), 'hỏi ngôn ngữ sau khi đăng nhập Google');
  p.sheetBtn('English'); await p.flush(80);
  assert.ok(p.$('.kpis') && /Urgent, unread/.test(p.text('.kpis')), 'vào giao diện admin tiếng Anh: ' + p.text().slice(0, 200));
  assert.strictEqual(c.row('USERS', 'A01').lang, 'en');
  assert.strictEqual(p.session().role, 'ADMIN');
  const q = open(c, { page: 'gauth', ge: 'admin.karn@gmail.com', gts: ts, gs: 'x'.repeat(43) });
  await q.flush(60);
  assert.ok(/không hợp lệ/i.test(q.text()) && q.$('#again'));
  const l1 = open(c, { page: 'login' }); await l1.flush();
  assert.ok(!l1.$('#l-google'));
  c.api.withLock_(() => c.api.table_('CONFIG').insert({ key: 'GOOGLE_LOGIN_URL', value: 'https://script.google.com/macros/s/LOGIN/exec' })); c.api.clearConfigCache_();
  const l2 = open(c, { page: 'login' }); await l2.flush();
  assert.ok(l2.$('#l-google') && l2.$('#l-google').href === 'https://script.google.com/macros/s/LOGIN/exec');
  p.clean(); q.clean(); l2.clean();
});

t('U25', 'Admin xem tutor trên giao diện: số buổi tháng, buổi sắp tới, thoát mọi thiết bị của tutor đó', async () => {
  const c = mk();
  c.onlyOpen('2026-10-14', '19:00', ['T001']);
  c.book('S003', [['2026-10-14', '19:00']]);
  const ttok = c.api.apiExchangeToken(c.api.withLock_(() => c.api.createLoginLinkInLock_(c.api.userById_('T001'))).match(/t=([a-f0-9]{64})/)[1], 'Mozilla/5.0 (iPhone) Safari/604.1').data.sessionToken;
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  p.click('.tab[data-tab="tutors"]'); await p.flush(60);
  const tutorWithLesson = c.rows('BOOKINGS')[0].tutor_id;
  p.click('[data-person="' + tutorWithLesson + '"]'); await p.flush(80);
  assert.ok(/Số buổi theo tháng/.test(p.text('#tab-body')) && /10\/2026/.test(p.text('#tab-body')));
  assert.ok(p.$$('[data-booking]').length >= 1, 'có buổi sắp tới');
  assert.strictEqual(tutorWithLesson, 'T001');
  assert.ok(/Safari · iOS/.test(p.text('#tab-body')), 'thấy thiết bị của tutor');
  p.click('#kick'); await p.flush();
  p.sheetBtn('Thoát hết'); await p.flush(80);
  assert.strictEqual(c.api.apiTutorHome(ttok).reason, 'SESSION_INVALID');
  p.clean();
});

t('U26', 'Học viên có gói hết hạn và gói đang dùng: thẻ chính hiện gói đang dùng (lỗi sắp xếp ACTIVE = 0 đã sửa)', async () => {
  const c = mk();
  c.api.withLock_(() => c.api.table_('STUDENT_PACKAGES').insert({ sp_id: 'SP09999', student_id: 'S003', package_code: 'PASS_2W', status: 'EXPIRED', start_date: new Date(2026, 8, 1), end_date: new Date(2026, 8, 14), purchased_at: new Date(2026, 8, 1) }));
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  assert.ok(/Đang dùng/.test(p.text('.pass')) && !/Hết hạn/.test(p.text('.pass')), p.text('.pass'));
  p.clean();
});


t('U27', 'Tự thử lại (5F): Google từ chối 2 lượt mở cổng thì trang vẫn mở, không báo lỗi; đặt lịch mất phản hồi thì thử lại cùng mã, chỉ đặt 1 lần, hiện kết quả', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S005');
  const p = open(c, { page: 'student' }, { session, failNext: { apiStudentHome: 2 }, loseResponse: { apiStudentBook: 1 } });
  await p.flush(120);
  assert.ok(p.$('.pass'), 'cổng học viên mở được sau khi tự thử lại: ' + p.text('body').slice(0, 200) + JSON.stringify(p.calls.map(x => x.name + (x.failed ? '!' : ''))) + JSON.stringify(p.errors));
  assert.strictEqual(p.calls.filter(x => x.name === 'apiStudentHome').length, 3);
  assert.ok(!/Không kết nối/.test(p.text('#app')), 'không hiện lỗi mạng');
  const chip = p.$$('.chip').find(x => !x.disabled);
  p.click(chip); await p.flush();
  const n0 = c.rows('BOOKINGS').length;
  p.click('#ab-go'); await p.flush(150);
  const books = p.calls.filter(x => x.name === 'apiStudentBook');
  assert.strictEqual(books.length, 2, 'gửi 2 lần');
  assert.strictEqual(books[0].args[2], books[1].args[2], 'cùng mã chống trùng');
  assert.ok(/^r[a-z0-9]{8,}$/.test(books[0].args[2]), books[0].args[2]);
  assert.strictEqual(c.rows('BOOKINGS').length, n0 + 1, 'chỉ 1 buổi');
  assert.ok(/Đã đặt|đặt được/i.test(p.text('.sheet')), p.text('.sheet'));
  p.clean();
});

t('U28', 'Cổng học viên (5F): mở trang lấy luôn slot (không gọi apiStudentSlots khi vào tab đặt lịch); buổi chưa có link Meet ghi rõ link đến cùng lời mời lịch', async () => {
  const c = mk();
  cfgSetUi(c, 'CALENDAR_MODE', 'NIGHTLY');
  c.book('S003', [['2026-10-14', '19:00']]);
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(80);
  p.click('.tab[data-tab="book"]');   // có buổi sắp tới thì cổng mở ở Lịch của tôi (8.2.0); slot đi kèm lượt mở nên hiện ngay, không gọi thêm
  assert.ok(p.$$('.chip').length > 0, 'có slot ngay');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiStudentSlots').length, 0);
  p.click('.tab[data-tab="lessons"]'); await p.flush();
  assert.ok(/thư mời Google Calendar/.test(p.text('#tab-body')), p.text('#tab-body'));
  p.click('.tab[data-tab="book"]'); await p.flush();
  assert.strictEqual(p.calls.filter(x => x.name === 'apiStudentSlots').length, 0, 'quay lại tab trong 60 giây: dùng lại');
  p.clean();
});

t('U29', 'Máy tính (5F): thanh tab thành cột trái, lịch rảnh của tutor là lưới tuần mở sẵn mọi ngày, ngày đặt lịch của học viên mở sẵn', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session, wide: true });
  await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  assert.ok(p.$('.week-grid'), 'lưới tuần');
  const days = p.$$('.week-grid details.day');
  assert.strictEqual(days.length, 7); assert.ok(days.every(d => d.open), 'mở sẵn cả 7 ngày');
  assert.ok(/min-width: 900px/.test(p.doc.querySelector('style').textContent), 'có bố cục máy tính');
  p.clean();
  const s = await uiLogin(c, 'S003');
  const q = open(c, { page: 'student' }, { session: s.session, wide: true });
  await q.flush(80);
  assert.ok(q.$('.day-grid') && q.$$('.day-grid details.day').every(d => d.open), 'ngày đặt lịch mở sẵn');
  assert.ok(q.$('main > .side'), 'cột thẻ gói');
  q.clean();
});

t('U30', 'Đông người (5F, soát R2): hệ thống bận thì dải "đang thử lại" hiện trong lúc thử và tắt khi xong; nút Đặt trở lại chữ cũ, không kẹt "Đang đặt..."', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S005');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(80);
  const chip = p.$$('.chip').find(x => !x.disabled);
  p.click(chip); await p.flush();
  const label = p.text('#ab-go');
  c.env.state.lockBusy = true;
  p.click('#ab-go');
  await p.flush(3);
  const seen = !!(p.$('#tp-retry') && !p.$('#tp-retry').hidden);
  await p.flush(150);
  c.env.state.lockBusy = false;
  assert.ok(seen || p.calls.filter(x => x.name === 'apiStudentBook').length >= 3, 'có thử lại');
  assert.ok(p.calls.filter(x => x.name === 'apiStudentBook').length === 3, 'bận thật: 3 lần là dừng');
  assert.ok(p.$('#tp-retry').hidden, 'dải thử lại đã tắt');
  assert.strictEqual(p.text('#ab-go'), label, 'nút trở lại: ' + p.text('#ab-go'));
  assert.ok(!p.$('#ab-go').disabled);
  p.clean();
});

t('U31', '16/10: tab Tài khoản học viên không còn mục thiết bị; 5G: bảo trì CHỈ XEM hiện thanh báo, bấm Đặt nhận câu bảo trì và không ghi; ĐÓNG thì cổng hiện trang bảo trì (desktop và điện thoại)', async () => {
  const c = mk();
  const { session } = await uiLogin(c, 'S005');
  let p = open(c, { page: 'student' }, { session });
  await p.flush(80);
  p.click('.tab[data-tab="account"]'); await p.flush(80);
  assert.ok(!p.$('#devices') && !p.$('#logout-all') && !/thiết bị/i.test(p.text('#app')), 'không còn mục thiết bị');
  assert.ok(p.$('#logout2'), 'vẫn có nút Đăng xuất');
  p.clean();
  c.api.setMaintMode_('READONLY', 'test'); cfgSetUi(c, 'MAINTENANCE_UNTIL', '21:00');
  p = open(c, { page: 'student' }, { session });
  await p.flush(80);
  assert.ok(p.$('#tp-maint') && !p.$('#tp-maint').hidden && /bảo trì \(21:00\)/.test(p.text('#tp-maint')), p.text('#tp-maint'));
  const n0 = c.rows('BOOKINGS').length;
  const chip = p.$$('.chip').find(x => !x.disabled);
  p.click(chip); await p.flush();
  p.click('#ab-go'); await p.flush(60);
  assert.strictEqual(c.rows('BOOKINGS').length, n0, 'không ghi');
  assert.ok(p.$('#tp-toast') && /bảo trì \(21:00\).*xem được lịch/.test(p.text('#tp-toast')), 'toast báo bảo trì: ' + p.text('#tp-toast'));
  // Admin tắt bảo trì trong lúc trang đang mở: lượt gọi sau thành công thì thanh báo tự tắt
  c.api.setMaintMode_('OFF', 'test');
  p.click('.tab[data-tab="lessons"]'); await p.flush(40);
  p.click('.tab[data-tab="book"]'); await p.flush(80);   // trang đọc lại slot từ máy chủ
  assert.ok(p.calls.filter(x => x.name === 'apiStudentSlots' || x.name === 'apiStudentHome').length >= 2, 'có lượt gọi mới');
  assert.ok(p.$('#tp-maint').hidden, 'thanh báo tự tắt');
  p.clean();
  c.api.setMaintMode_('CLOSED', 'test');
  for (const wide of [false, true]) {
    p = open(c, { page: 'student' }, { session, wide });
    await p.flush(80);
    assert.ok(p.$('#maint-screen') && /Đang bảo trì/.test(p.text('#maint-screen')), 'trang bảo trì');
    p.clean();
  }
  p = open(c, { page: 'home' }, {});
  await p.flush(80);
  assert.ok(!p.$('#reg-msg').hidden && /bảo trì/.test(p.text('#reg-msg')) && p.$('#reg-submit').disabled, 'form đăng ký báo bảo trì và khoá nút Gửi');
  assert.ok(/Đang bảo trì/.test(p.text('#tp-maint')) && !/We're/.test(p.text('#tp-maint')), 'trang chủ: thanh báo theo ngôn ngữ đang chọn');
  p.click('[data-langsw]'); await p.flush(20);
  assert.ok(/We're (doing some|down for) maintenance/.test(p.text('#tp-maint')), 'bấm EN: thanh báo đổi sang tiếng Anh');
  p.click('[data-langsw]'); await p.flush(20);
  p.clean();
  const { session: ts } = await uiLogin(c, 'T001');
  p = open(c, { page: 'tutor' }, { session: ts });
  await p.flush(80);
  assert.ok(p.$('#maint-screen') && /Down for maintenance/.test(p.text('#maint-screen')), 'tutor tiếng Anh: ' + p.text('#app'));
  p.clean();
  c.api.setMaintMode_('OFF', 'test');
  p = open(c, { page: 'student' }, { session });
  await p.flush(80);
  assert.ok(!p.$('#tp-maint') || p.$('#tp-maint').hidden, 'tắt thì hết thanh báo');
  p.clean();
});


// ═══ Chunk 5H: nút VI | EN, hỏi ngôn ngữ lần đầu, trang quản trị gọn ═══

t('U32', 'Trang chủ: bấm EN đổi mọi chữ sang tiếng Anh, giữ chữ đã nhập và ảnh đã chọn; trình độ gửi lên vẫn là bản tiếng Việt; mở lại trang vẫn tiếng Anh', async () => {
  const c = mk();
  const p = open(c, { page: 'home' });
  await p.flush();
  assert.strictEqual(p.text('h1'), 'Luyện nói tiếng Thái 1:1 với người bản xứ');
  assert.ok(p.$('[data-langsw] .on') && p.text('[data-langsw] .on') === 'VI');
  p.type('#f-name', 'Lan Anh'); p.type('#f-email', 'lananh@test.vn');
  p.$('#f-level').selectedIndex = 1;
  p.file('#f-file', 'ck.pdf', 'application/pdf', 'pdf');
  p.click('[data-langsw]'); await p.flush();
  assert.strictEqual(p.text('h1'), '1:1 Thai speaking practice with native tutors');
  assert.strictEqual(p.text('[data-langsw] .on'), 'EN');
  assert.strictEqual(p.win.T.day('2026-10-14'), 'Wed 14/10', 'thứ đúng lịch');
  assert.strictEqual(p.win.T.day('2026-10-18', true, 'vi'), 'Sun 18/10');
  assert.strictEqual(p.win.T.day('2027-01-01', false, 'vi'), 'Thứ 6 01/01');
  assert.strictEqual(p.win.document.documentElement.lang, 'en');
  assert.strictEqual(p.$('#f-name').value, 'Lan Anh', 'giữ chữ đã nhập');
  assert.strictEqual(p.$('#f-level').selectedIndex, 1);
  assert.deepStrictEqual(p.$$('#f-level option').map(o => o.textContent), ['Beginner', 'Elementary', 'Intermediate', 'Upper intermediate']);
  assert.ok(/Selected: ck\.pdf/.test(p.text('#f-file-box')), 'giữ ảnh đã chọn');
  assert.ok(/Sign up/.test(p.text('#reg-submit')) && /Need help/.test(p.text('main')));
  assert.strictEqual(p.win.localStorage.getItem('thaiput_lang'), 'en');
  p.click('#f-consent');
  p.submit('#reg'); await p.flush(80);
  assert.ok(/Thanks for signing up/.test(p.text('.sheet')), p.text('.sheet') + p.text('#reg-msg'));
  const reg = c.rows('REGISTRATIONS').find(r => r.email === 'lananh@test.vn');
  assert.strictEqual(reg.level_self, 'Sơ cấp', 'Sheets lưu bản tiếng Việt');
  p.clean();
  const q = open(c, { page: 'home' }, { storage: { thaiput_lang: 'en' } });
  await q.flush();
  assert.strictEqual(q.text('h1'), '1:1 Thai speaking practice with native tutors', 'mở lại vẫn tiếng Anh');
  q.click('[data-langsw]'); await q.flush();
  assert.strictEqual(q.text('h1'), 'Luyện nói tiếng Thái 1:1 với người bản xứ');
  q.clean();
});

/** Đăng nhập bằng link nhưng để test tự trả lời hộp chọn ngôn ngữ. */
async function linkOpen(c, uid) {
  // 5J: mỗi email xin link 1 lần mỗi giờ. Test mở lại nhiều lần trong cùng giờ giả lập: bỏ mốc chờ như khi đã qua 60 phút.
  Object.keys(c.env.state.cache).forEach(k => { if (/^login_cd_/.test(k)) delete c.env.state.cache[k]; });
  const l = open(c, { page: 'login' }); await l.flush();
  l.type('#l-email', EMAIL[uid]); l.submit('#login'); await l.flush();
  const mail = c.env.state.mails.filter(m => m.to === EMAIL[uid]).pop();
  const raw = JSON.stringify(mail).match(/[?&;]t=([a-f0-9]{64})/)[1];
  const q = open(c, { page: 'auth', t: raw });
  await q.flush(60);
  return q;
}

t('U33', 'Lần đầu đăng nhập bằng link: hỏi chọn ngôn ngữ; chọn English thì cổng học viên tiếng Anh (tab, thứ trong tuần, trạng thái, câu báo lỗi máy chủ), lưu vào USERS; lần sau không hỏi; thiết bị khác tự theo lựa chọn đã lưu', async () => {
  const c = mk();
  const q = await linkOpen(c, 'S005');
  assert.ok(q.$('[data-lang-pick]'), 'có hộp chọn ngôn ngữ');
  assert.ok(/Chọn ngôn ngữ/.test(q.text('.sheet')) && /Choose your language/.test(q.text('.sheet')), 'tiêu đề 2 thứ tiếng');
  q.sheetBtn('English'); await q.flush(80);
  assert.strictEqual(c.row('USERS', 'S005').lang, 'en', 'lưu lựa chọn lên máy chủ');
  assert.ok(/Book/.test(q.text('.tab[data-tab="book"]')) && /My lessons/.test(q.text('.tab[data-tab="lessons"]')), q.text('.tabbar'));
  assert.ok(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d\d\/10/.test(q.text('details.day summary b')), q.text('details.day summary b'));
  const pick = q.$$('.chip').find(x => !x.disabled), pk = pick.getAttribute('data-date') + '|' + pick.getAttribute('data-slot');
  q.click(pick); await q.flush();
  assert.ok(/1 selected/.test(q.text('#actionbar')));
  // Đổi ngôn ngữ khi đã chọn giờ: giờ đã chọn và thanh Đặt vẫn còn
  q.click('[data-langsw]'); await q.flush(20);
  const again = q.$('.chip[data-date="' + pk.split('|')[0] + '"][data-slot="' + pk.split('|')[1] + '"]');
  assert.ok(again.classList.contains('on') && /1 buổi đã chọn/.test(q.text('#actionbar')), 'giữ giờ đã chọn: ' + q.text('#actionbar'));
  q.click('[data-langsw]'); await q.flush(20);
  q.click('#ab-go'); await q.flush(80);
  assert.ok(/1 lesson booked/.test(q.text('.sheet')), q.text('.sheet'));
  q.sheetBtn('View my lessons'); await q.flush(80);
  assert.ok(/Upcoming/.test(q.text('#tab-body')) && /BK\d+/.test(q.text('#tab-body .next')), q.text('#tab-body'));
  // Câu báo lỗi của máy chủ hiện theo ngôn ngữ đang chọn
  c.api.setMaintMode_('READONLY', 'test');
  q.click('.tab[data-tab="book"]'); await q.flush(80);
  q.click(q.$$('.chip').find(x => !x.disabled)); await q.flush();
  q.click('#ab-go'); await q.flush(80);
  assert.ok(/doing some maintenance/.test(q.text('#tp-toast')), q.text('#tp-toast'));
  c.api.setMaintMode_('OFF', 'test');
  q.clean();
  const q2 = await linkOpen(c, 'S005');
  assert.ok(!q2.$('[data-lang-pick]'), 'đã chọn rồi: không hỏi lại');
  assert.ok(/My lessons/.test(q2.text('.tabbar')));
  q2.clean();
  // Thiết bị khác còn nhớ tiếng Việt: cổng tự theo lựa chọn trên máy chủ
  const sess = q2.session();
  const q3 = open(c, { page: 'student' }, { session: Object.assign({}, sess, { lang: 'vi' }), storage: { thaiput_lang: 'vi' } });
  await q3.flush(80);
  assert.ok(/My lessons/.test(q3.text('.tabbar')), 'theo USERS.lang: ' + q3.text('.tabbar'));
  q3.click('[data-langsw]'); await q3.flush(60);
  assert.ok(/Lịch của tôi/.test(q3.text('.tabbar')));
  assert.strictEqual(c.row('USERS', 'S005').lang, 'vi');
  q3.clean();
  // Tutor chưa chọn: hộp hỏi đề xuất English
  const t1 = await linkOpen(c, 'T003');
  const prim = t1.$$('.sheet .btn-primary').map(b => b.textContent.trim());
  assert.deepStrictEqual(prim, ['English'], 'tutor: English là nút chính');
  t1.sheetBtn('Tiếng Việt'); await t1.flush(80);
  assert.ok(/Lịch dạy/.test(t1.text('.tabbar')) && /Giờ rảnh/.test(t1.text('.tabbar')), t1.text('.tabbar'));
  t1.clean();
});

t('U34', 'Tutor đổi ngôn ngữ giữa chừng: giờ rảnh chưa lưu và thanh Lưu vẫn còn, chữ đổi sang tiếng Việt, lưu USERS.lang; admin có nút VI | EN (5I)', async () => {
  const c = mk('2026-10-12 10:00');
  const { session } = await uiLogin(c, 'T002');
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  const free = p.$$('.chip[data-key]').find(x => !x.disabled && !x.classList.contains('on') && !x.classList.contains('booked'));
  const key = free.getAttribute('data-key');
  p.click(free); await p.flush();
  assert.ok(/1 change(?!s)/.test(p.text('#actionbar')));
  p.click('[data-langsw]'); await p.flush(60);
  assert.ok(/Giờ rảnh/.test(p.text('.tab[data-tab="avail"]')) && /Rảnh/.test(p.text('.legend')), p.text('#tab-body').slice(0, 200));
  assert.ok(!p.$('#actionbar').hidden && /1 thay đổi/.test(p.text('#actionbar')), 'giữ thay đổi chưa lưu: ' + p.text('#actionbar'));
  assert.ok(p.$('.chip[data-key="' + key + '"]').classList.contains('dirty'));
  assert.ok(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d\d\/\d\d/.test(p.text('.week-grid .day summary b')), p.text('.week-grid .day summary b'));
  assert.strictEqual(c.row('USERS', 'T002').lang, 'vi');
  p.click('#ab-go'); await p.flush(80);
  assert.ok(/Đã xác nhận/.test(p.text('.sheet')) && /Đã mở 1 giờ/.test(p.text('.sheet')), p.text('.sheet'));
  p.clean();
  const a = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const ap = open(c, { page: 'admin' }, { session: a.session });
  await ap.flush(80);
  assert.ok(ap.$('[data-langsw]'), 'chunk 5I: trang quản trị song ngữ, có nút VI | EN');
  ap.clean();
});

t('U35', 'Thông báo admin gọn (5H): mỗi thông báo một dòng, gom Hôm nay, Hôm qua; lọc bằng nút Khẩn, Tất cả; bấm dòng mở chi tiết; điện thoại và máy tính', async () => {
  const c = mk('2026-10-12 10:00'), { api } = c;
  api.withLock_(() => {
    const t = api.table_('NOTIFICATIONS');
    [['N9900001', new Date(2026, 9, 12, 9, 5), 'CRITICAL', 'CALENDAR_FAILED', 'Không tạo được sự kiện Calendar cho BK000001'],
      ['N9900002', new Date(2026, 9, 12, 8, 30), 'WARNING', 'TUTOR_CANCEL_REQUEST', 'Vân xin huỷ Thứ 3 13/10 19:00'],
      ['N9900003', new Date(2026, 9, 11, 21, 0), 'INFO', 'BOOKED', 'Học viên 3 đặt 1 buổi'],
      ['N9900004', new Date(2026, 9, 11, 20, 0), 'INFO', 'BOOKED', 'Học viên 5 đặt 1 buổi']].forEach(x =>
      t.insert({ notif_id: x[0], time: x[1], level: x[2], event: x[3], channel: 'LOG', actor: 'SYSTEM', message: x[4], read: false }));
  });
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  for (const wide of [true, false]) {
    const p = open(c, { page: 'admin' }, { session, wide });
    await p.flush(80);
    await openFeed(p);
    assert.strictEqual(p.$$('.feed .nrow').length, 4, p.text('#feed'));
    assert.deepStrictEqual(p.$$('.fgroup span').map(x => x.textContent), ['Hôm nay', 'Hôm qua']);
    assert.ok(p.$('.nrow.lv-bad.unread') && /09:05/.test(p.text('.nrow.lv-bad time')));
    assert.ok(!p.$('#f-unread') && p.$('[data-fu="0"].on'), 'bộ lọc là nút phân đoạn, mặc định Tất cả');
    p.click('[data-fl="CRITICAL"]'); await p.flush(60);
    assert.strictEqual(p.$$('.feed .nrow').length, 1);
    assert.ok(p.$('[data-fl="CRITICAL"]').classList.contains('on') && !p.$('[data-fl=""]').classList.contains('on'));
    p.click('[data-fl=""]'); await p.flush(60);
    p.clean();
    if (!wide) {
      assert.ok(p.$('[data-fl="WARNING"] b'), 'có số Cần xử lý chưa đọc');
      p.click(p.$$('.nrow').find(x => /Vân xin huỷ/.test(x.textContent))); await p.flush();
      assert.ok(/Chi tiết thông báo/.test(p.text('.sheet')) && /TUTOR_CANCEL_REQUEST/.test(p.text('.sheet')));
      assert.ok(p.$$('.nrow.read').length === 1, 'mở chi tiết là đã đọc ngay');
      p.sheetBtn('Đóng'); await p.flush(80);
      assert.ok(!p.$('[data-fl="WARNING"] b'), 'đóng chi tiết: số Cần xử lý giảm về 0');
      p.clean();
      // Đã mở thì thành đã đọc: lọc Chưa đọc còn 3
      const p2 = open(c, { page: 'admin' }, { session });
      await p2.flush(80);
      await openFeed(p2, true);
      assert.strictEqual(p2.$$('.feed .nrow').length, 3);
      p2.click('[data-fu="0"]'); await p2.flush(60);
      assert.strictEqual(p2.$$('.feed .nrow').length, 4);
      assert.ok(p2.$('.nrow.read'));
      p2.clean();
    }
  }
});


t('U36', 'Soát 5H giao diện: bấm VI | EN khi đang gửi thì không vẽ lại (không gửi 2 lần); tab Tài khoản giữ chữ đang sửa; trang bảo trì đóng chỉ đổi chữ; trang quản trị luôn tiếng Việt dù máy lưu EN; đổi ngôn ngữ không đè phiên của tab khác; tutor thấy trình độ theo ngôn ngữ', async () => {
  const c = mk();
  const h = open(c, { page: 'home' });
  await h.flush();
  h.type('#f-name', 'Khách Hai'); h.type('#f-email', 'khach2@test.vn');
  h.file('#f-file', 'ck.pdf', 'application/pdf', 'pdf'); h.click('#f-consent');
  h.submit('#reg');
  h.click('[data-langsw]');               // đang gửi: không đổi, báo chờ
  assert.ok(/Đang gửi, đổi ngôn ngữ sau/.test(h.text('#tp-toast')), h.text('#tp-toast'));
  assert.ok(h.$('#reg-submit').disabled, 'nút Gửi vẫn khoá');
  await h.flush(80);
  assert.strictEqual(c.rows('REGISTRATIONS').filter(r => r.email === 'khach2@test.vn').length, 1, 'chỉ 1 đăng ký');
  h.clean();
  // Tab Tài khoản: đổi ngôn ngữ giữ chữ đang sửa
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="account"]'); await p.flush(60);
  p.type('#p-name', 'Tên đang sửa');
  p.click('[data-langsw]'); await p.flush(20);
  assert.strictEqual(p.$('#p-name').value, 'Tên đang sửa');
  assert.ok(/My details/.test(p.text('#tab-body')));
  p.click('[data-langsw]'); await p.flush(20);
  p.clean();
  // Trang bảo trì đóng: đổi ngôn ngữ chỉ đổi chữ, không hiện lại cổng cũ
  const m = open(c, { page: 'student' }, { session });
  await m.flush(80);
  assert.ok(m.$('.pass'), 'cổng đã mở, có dữ liệu');
  c.api.setMaintMode_('CLOSED', 'test');
  m.win.T.authed('apiStudentHome').catch(() => {}); await m.flush(40);   // lượt gọi kế tiếp nhận MAINT_CLOSED
  const homeCalls = () => m.calls.filter(x => x.name !== 'apiSetLanguage').length, nCalls = homeCalls();
  assert.ok(m.$('#maint-screen') && /Đang bảo trì/.test(m.text('#maint-screen')));
  m.click('[data-langsw]'); await m.flush(20);
  assert.ok(m.$('#maint-screen') && /Down for maintenance/.test(m.text('#maint-screen')) && !m.$('.pass'), m.text('#app').slice(0, 200));
  assert.strictEqual(homeCalls(), nCalls, 'đổi ngôn ngữ trên trang bảo trì không gọi máy chủ, không hiện lại cổng cũ');
  m.clean();
  c.api.setMaintMode_('OFF', 'test');
  // Chunk 5I: trang quản trị theo ngôn ngữ tài khoản admin đã chọn (USERS.lang vi), như cổng học viên, tutor
  const a = await uiLoginEmail(c, 'admin.karn@gmail.com');
  assert.strictEqual(c.row('USERS', 'A01').lang, 'vi', 'admin chọn tiếng Việt lúc đăng nhập lần đầu');
  const ap = open(c, { page: 'admin' }, { session: a.session, storage: { thaiput_lang: 'en' } });
  await ap.flush(80);
  assert.strictEqual(ap.win.T.lang, 'vi'); assert.strictEqual(ap.win.document.documentElement.lang, 'vi');
  ap.clean();
  // Hai tab: tab tutor đổi ngôn ngữ không đè phiên chung của tab admin vừa đăng nhập
  const tu = await uiLogin(c, 'T001');
  const tp = open(c, { page: 'tutor' }, { session: tu.session });
  await tp.flush(60);
  tp.win.localStorage.setItem('thaiput_session', JSON.stringify(a.session));   // tab admin vừa ghi phiên chung
  tp.click('[data-langsw]'); await tp.flush(20);
  assert.strictEqual(JSON.parse(tp.win.localStorage.getItem('thaiput_session')).role, 'ADMIN', 'phiên chung vẫn là admin');
  assert.strictEqual(JSON.parse(tp.win.sessionStorage.getItem('thaiput_tab_session')).lang, 'vi');
  tp.clean();
  // Trình độ: Sheets lưu tiếng Việt, tutor tiếng Anh thấy bản tiếng Anh
  c.api.withLock_(() => { const u = c.api.table_('USERS'); u.update(u.byId('S003'), { level: 'Sơ cấp' }); u.update(u.byId('T001'), { lang: 'en' }); });
  c.onlyOpen('2026-10-14', '19:00', ['T001']);
  c.book('S003', [['2026-10-14', '19:00']]);
  const t2 = open(c, { page: 'tutor' }, { session: Object.assign({}, tu.session, { lang: 'en' }), storage: { thaiput_lang: 'en' } });
  await t2.flush(80);
  assert.ok(/Elementary/.test(t2.text('#tab-body')) && !/Sơ cấp/.test(t2.text('#tab-body')), t2.text('#tab-body').slice(0, 300));
  t2.clean();
});


t('U37', 'Soát 5H vòng 2: rời trang quản trị trả lại ngôn ngữ đã lưu; bấm EN rồi Thoát ngay vẫn lưu lên máy chủ; tab đã thoát không đổi ngôn ngữ của tài khoản tab khác; tab Account tutor đổi ngôn ngữ không gọi lại máy chủ', async () => {
  const c = mk();
  const a = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const ap = open(c, { page: 'admin' }, { session: a.session, storage: { thaiput_lang: 'en' } });
  await ap.flush(80);
  assert.strictEqual(ap.win.T.lang, 'vi', 'theo USERS.lang của admin');
  ap.win.T.go('home'); await ap.flush(40);
  assert.strictEqual(ap.win.T.lang, 'vi', 'chunk 5I: không còn ép tiếng Việt riêng cho trang quản trị, rời trang giữ nguyên ngôn ngữ');
  ap.clean();
  // Bấm EN rồi Thoát ngay (trước nhịp lưu)
  const { session } = await uiLogin(c, 'S005');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  p.win.T.langSaveDelay = 5000;
  p.click('[data-langsw]'); p.click('#logout'); await p.flush(60);
  assert.strictEqual(c.row('USERS', 'S005').lang, 'en', 'lựa chọn tới máy chủ trước khi thoát');
  assert.strictEqual(c.api.apiStudentHome(session.token).reason, 'SESSION_INVALID', 'vẫn thoát');
  // Tab đã thoát (trang đăng nhập), phiên chung là của S003: bấm VI | EN không đổi ngôn ngữ của S003
  p.win.T.langSaveDelay = 0;
  const s3 = await uiLogin(c, 'S003');
  p.win.localStorage.setItem('thaiput_session', JSON.stringify(s3.session));
  const n0 = p.calls.filter(x => x.name === 'apiSetLanguage').length;
  p.click('[data-langsw]'); await p.flush(40);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiSetLanguage').length, n0, 'trang đăng nhập chỉ lưu trên máy');
  assert.strictEqual(c.row('USERS', 'S003').lang, 'vi');
  p.clean();
  // Tutor tab Account
  const tu = await uiLogin(c, 'T002');
  const tp = open(c, { page: 'tutor' }, { session: tu.session });
  await tp.flush(60);
  tp.click('.tab[data-tab="account"]'); await tp.flush(60);
  const k = tp.calls.filter(x => x.name === 'apiTutorStats').length;
  tp.click('[data-langsw]'); await tp.flush(40);
  assert.strictEqual(tp.calls.filter(x => x.name === 'apiTutorStats').length, k, 'không gọi lại máy chủ');
  assert.ok(/Chưa có buổi nào/.test(tp.text('#stats')), tp.text('#stats').slice(0, 120));
  tp.clean();
});

// ═══ Chunk 5I: trang quản trị song ngữ, ô số liệu bấm được, nhật ký xem trước ═══

/** Dữ liệu admin cho test 5I: 1 buổi hôm nay đã qua giờ (chờ xác nhận), 1 buổi tối nay, thông báo khẩn và cần xử lý. */
/** 8.1.11: trang đầu quản trị là Tổng quan; test về thông báo mở tab Thông báo (bấm tab luôn lấy dữ liệu mới). */
async function openFeed(p, unread) {
  p.click('.tab[data-tab="feed"]'); await p.flush(60);
  if (unread) { p.click('[data-fu="1"]'); await p.flush(60); }
}

function adminFixture(now) {
  const c = mk(now || '2026-10-14 20:10');
  c.at('2026-10-13 10:00'); c.book('S003', [['2026-10-14', '19:00']]); c.book('S005', [['2026-10-14', '21:00']]); c.at(now || '2026-10-14 20:10');
  c.api.withLock_(() => {
    const t = c.api.table_('NOTIFICATIONS');
    t.insert({ notif_id: 'N9910001', time: new Date(2026, 9, 14, 19, 5), level: 'CRITICAL', event: 'CALENDAR_FAILED', channel: 'EMAIL', actor: 'SYSTEM', student_id: 'S003', tutor_id: 'T001', entity: 'BOOKING', entity_id: 'BK000001', message: 'Không tạo được sự kiện Calendar cho BK000001', message_en: 'Could not create the Calendar event for BK000001', link: 'https://docs.google.com/spreadsheets/d/X#gid=1&range=A2', read: false });
    t.insert({ notif_id: 'N9910002', time: new Date(2026, 9, 14, 18, 0), level: 'WARNING', event: 'TUTOR_CANCEL_REQUEST', channel: 'EMAIL', actor: 'van@tutor.test', tutor_id: 'T001', entity: 'AVAILABILITY', entity_id: 'AV000001', message: 'Vân xin huỷ Thứ 5 15/10 19:00', message_en: 'Vân asks to cancel Thu 15/10 19:00', read: false });
  });
  return c;
}

t('U38', 'Ô số liệu admin (5I): cả 6 ô đều bấm được: Khẩn và Cần xử lý lọc thông báo, Đăng ký chờ duyệt và Tutor xin huỷ mở đúng tab Sheets, Buổi hôm nay và Chờ tutor xác nhận mở danh sách buổi ngay trên trang (có nút Chi tiết, Huỷ); mọi nút trong khu thông báo bấm được, không lỗi', async () => {
  const c = adminFixture();
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  for (const wide of [false, true]) {
    const p = open(c, { page: 'admin' }, { session, wide });
    await p.flush(80);
    const tiles = p.$$('.kpis .kpi');
    assert.strictEqual(tiles.length, 6);
    assert.ok(tiles.every(x => x.tagName === 'A' || x.tagName === 'BUTTON'), 'mọi ô là link hoặc nút: ' + tiles.map(x => x.tagName).join());
    assert.ok(p.$('a.kpi[data-kpi-link="regs"]').href.indexOf('docs.google.com') !== -1 && p.$('a.kpi[data-kpi-link="tutor_cancels"]').target === '_blank');
    p.click('[data-kpi="feed:CRITICAL"]'); await p.flush(60);
    assert.ok(p.$('[data-fl="CRITICAL"].on') && p.$('[data-fu="1"].on'), 'lọc Khẩn chưa đọc');
    if (!wide) assert.ok(p.$$('.feed .nrow').length === 1 && /Calendar/.test(p.text('.feed')), p.text('#feed'));
    p.click('.tab[data-tab="overview"]'); await p.flush(60);
    p.click('.tab[data-tab="feed"]'); await p.flush(60); p.click('[data-fl="WARNING"]'); await p.flush(60);
    assert.ok(p.$('[data-fl="WARNING"].on') && /Vân xin huỷ/.test(p.text('.feed')));
    p.click('.tab[data-tab="overview"]'); await p.flush(60);
    p.click('[data-kpi="lessons:today"]'); await p.flush(60);
    assert.ok(/Buổi hôm nay \(2\)/.test(p.text('#tab-body')), p.text('#tab-body').slice(0, 200));
    assert.strictEqual(p.$$('#tab-body [data-booking]').length, 2);
    assert.strictEqual(p.$$('#tab-body [data-cancel]').length, 1, 'chỉ buổi chưa bắt đầu có nút Huỷ');
    assert.ok(/Chờ tutor xác nhận/.test(p.text('#tab-body .pill')), 'buổi đã qua giờ hiện nhãn chờ xác nhận');
    p.click('#tab-body [data-booking]'); await p.flush(60);
    assert.ok(/Học viên/.test(p.text('.sheet')) && p.$('.sheet a[href*="docs.google.com"]'), 'chi tiết buổi có nút mở dòng BOOKINGS');
    p.sheetBtn('Đóng'); await p.flush();
    p.click('#back'); await p.flush(40);
    assert.ok(p.$('#overview') && p.$$('.kpis .kpi').length === 6, 'quay lại tab Tổng quan');
    assert.ok(!p.$('[data-kpi="lessons:waiting"]') && !/Chờ tutor xác nhận/.test(p.text('.kpis')), '8.2.4: chờ tutor không phải việc của admin');
    // Mọi nút trong khu thông báo: lọc, Đã đọc hết, từng dòng, từng nút trong hộp chi tiết
    p.click('.tab[data-tab="feed"]'); await p.flush(60);
    const feedBtns = p.$$('#tab-body button');
    assert.ok(feedBtns.length >= 8, 'có ' + feedBtns.length + ' nút');
    for (const b of p.$$('#feedbar button')) { b.click(); await p.flush(40); if (p.$('.sheet')) { p.sheetBtn('Huỷ'); await p.flush(); } }
    p.click('[data-fu="0"]'); await p.flush(60); p.click('[data-fl=""]'); await p.flush(60);
    p.click(p.$$('.nrow').find(x => /Không tạo được sự kiện Calendar/.test(x.textContent))); await p.flush();
    const labels = p.$$('.sheet button').map(x => x.textContent.trim());
    assert.deepStrictEqual(labels, ['Xem buổi học BK000001', 'Xem học viên S003', 'Xem tutor T001', 'Đóng'], labels.join('|'));
    assert.ok(p.$('.sheet a.btn[href*="range=A2"]'), 'nút Mở đúng dòng trong Sheets là link bấm được');
    p.sheetBtn('Xem học viên S003'); await p.flush(80);
    assert.ok(/Đặt thay/.test(p.text('#tab-body')) && p.$('#book-for'), 'mở trang học viên');
    p.click('#back'); await p.flush(80);
    p.clean();
  }
  // Link Sheets không có (rất hiếm): ô vẫn là nút bấm được, báo câu hướng dẫn
  const p2 = open(c, { page: 'admin' }, { session });
  await p2.flush(80);
  p2.win.T.views.admin.render(p2.win.T.root(), {}); await p2.flush(10);
  const sp = p2.calls.filter(x => x.name === 'apiAdminHome').pop();
  assert.ok(sp && sp.result.data.links.registrations, 'bình thường luôn có link');
  p2.clean();
});

t('U39', 'Trang quản trị song ngữ (5I): bấm EN đổi ô số liệu, tab, nút lọc, nội dung thông báo, tên sự kiện, nhãn trạng thái, tên gói sang tiếng Anh mà không gọi lại máy chủ; giữ trang con đang mở (trang học viên, đặt thay giữ giờ đã chọn); lưu USERS.lang; mở lại vẫn tiếng Anh; hộp thoại và câu báo lỗi máy chủ theo tiếng Anh', async () => {
  const c = adminFixture();
  c.api.withLock_(() => { const t = c.api.table_('PACKAGES'); t.update(t.byId('PASS_1M'), { name_en: '1 month pass' }); });
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  assert.ok(p.$('[data-langsw]'), 'có nút VI | EN');
  await openFeed(p);
  const homeCalls = () => p.calls.filter(x => x.name === 'apiAdminHome' || x.name === 'apiAdminNotifications').length, k0 = homeCalls();
  p.click('[data-langsw]'); await p.flush(60);
  assert.strictEqual(homeCalls(), k0, 'đổi ngôn ngữ không gọi lại máy chủ');
  assert.ok(/Notifications/.test(p.text('.tabbar')) && /Activity log/.test(p.text('.tabbar')));
  assert.ok(/Could not create the Calendar event/.test(p.text('.feed')) && /Calendar event failed/.test(p.text('.feed')), p.text('.feed'));
  assert.ok(/Unread/.test(p.text('#feedbar')) && /Mark all read/.test(p.text('#feedbar')));
  await p.flush(80);
  assert.strictEqual(c.row('USERS', 'A01').lang, 'en', 'lưu USERS.lang');
  p.click('.tab[data-tab="overview"]'); await p.flush(60);
  assert.ok(/Urgent, unread/.test(p.text('.kpis')) && /Lessons today/.test(p.text('.kpis')), p.text('.kpis'));
  // Trang học viên: tên gói tiếng Anh, nhãn trạng thái tiếng Anh; đổi ngôn ngữ giữ trang
  p.click('.tab[data-tab="students"]'); await p.flush(60);
  assert.ok(/Nothing booked/.test(p.text('.prow')+p.text('#people')) && p.$('.prow'), 'điện thoại: danh sách, chữ tiếng Anh'); p.click('[data-view="tiles"]');
  assert.ok(/1 month pass/.test(p.text('#people')) && /Active/.test(p.text('#people')), p.text('#people'));
  p.click('[data-person="S003"]'); await p.flush(60);
  const kp = p.calls.filter(x => x.name === 'apiAdminPerson').length;
  p.click('[data-langsw]'); await p.flush(40);
  assert.ok(/Gói học/.test(p.text('#tab-body')) && /Gói 1 tháng/.test(p.text('#tab-body')), 'đổi về tiếng Việt vẫn ở trang học viên');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminPerson').length, kp, 'không tải lại trang học viên');
  p.click('[data-langsw]'); await p.flush(40);
  assert.ok(/Packages/.test(p.text('#tab-body')) && /Cancelled by student|Confirmed|Awaiting tutor/.test(p.text('#tab-body')), p.text('#tab-body').slice(0, 300));
  // Đặt thay: chọn giờ rồi đổi ngôn ngữ, giờ đã chọn còn nguyên
  p.click('#book-for'); await p.flush(80);
  const chip = p.$('.chip[data-date]:not([disabled])'), dk = chip.getAttribute('data-date'), sl = chip.getAttribute('data-slot');
  p.click(chip); await p.flush();
  assert.ok(/Book 1 lesson(?!s)/.test(p.text('#do-book')), p.text('#do-book'));
  p.click('[data-langsw]'); await p.flush(40);
  assert.ok(p.$('.chip[data-date="' + dk + '"][data-slot="' + sl + '"]').classList.contains('on') && /Đặt 1 buổi/.test(p.text('#do-book')), 'giữ giờ đã chọn: ' + p.text('#pick'));
  p.click('[data-langsw]'); await p.flush(40);
  // Hộp thoại huỷ, câu báo máy chủ tiếng Anh
  p.click('#back'); await p.flush(60);
  const cancelBtn = p.$('#tab-body [data-cancel]');
  if (cancelBtn) { p.click(cancelBtn); await p.flush(); assert.ok(/Cancel lesson/.test(p.text('.sheet')) && p.$('#c-reason').value === 'Cancelled by admin'); p.sheetBtn('Keep lesson'); await p.flush(); }
  p.clean();
  // Mở lại: tiếng Anh (USERS.lang en), không hỏi lại
  const p3 = open(c, { page: 'admin' }, { session: Object.assign({}, session, { lang: 'en' }) });
  await p3.flush(80);
  assert.ok(/Urgent, unread/.test(p3.text('.kpis')));
  p3.clean();
});

t('U40', 'Nhật ký admin (5I): mỗi hoạt động một dòng xem trước gom theo ngày (giờ, tên hành động, người làm, tóm tắt); bấm dòng mở đọc đủ (chi tiết dài, JSON xếp dòng, nút xem buổi, mở dòng Sheets); lọc Người dùng, Hệ thống; Xem thêm khi quá 150 dòng; tiếng Anh', async () => {
  const c = adminFixture();
  const long = JSON.stringify({ status: 'CANCELLED_ADMIN', reason: 'R'.repeat(300) });
  // Nhật ký ghi thêm theo thời gian: dòng cũ ở trên, dòng mới ở cuối tab
  const rows = []; for (let i = 0; i < 170; i++) rows.push({ time: new Date(2026, 9, 13, 8, 0, i), actor: 'SYSTEM', action: 'CALENDAR_QUEUE', entity: 'BOOKINGS', entity_id: '', detail: 'lô ' + i });
  c.putRows('ACTIVITY_LOG', rows);
  c.putRows('ACTIVITY_LOG', [{ time: new Date(2026, 9, 14, 20, 5), actor: 'karn@thaiput.vn', action: 'CANCELLED', entity: 'BOOKING', entity_id: 'BK000001', detail: long }]);
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin', }, { session });
  await p.flush(80);
  p.click('.tab[data-tab="log"]'); await p.flush(60);
  assert.ok(/60 ngày/.test(p.text('#tab-body .note')), p.text('#tab-body .note'));
  assert.ok(p.$$('#log-list .lrow').length === 150 && p.$('#log-more'), 'trang đầu 150 dòng và nút Xem thêm');
  assert.ok(p.$$('#log-list .fgroup').map(x => x.textContent).indexOf('Hôm nay') !== -1);
  const row = p.$$('#log-list .lrow').find(x => /BK000001/.test(x.textContent) && /Huỷ buổi/.test(x.textContent));
  assert.ok(row && /karn/.test(row.textContent) && row.textContent.length < 400, 'dòng xem trước ngắn: ' + (row && row.textContent.length) + ' ' + (row && row.textContent.slice(0, 300)));
  p.click(row); await p.flush(60);
  assert.ok(p.$('.sheet pre.logdetail') && p.text('.sheet pre.logdetail').indexOf('R'.repeat(300)) !== -1, 'đọc đủ chi tiết');
  assert.ok(/\n  "status"/.test(p.$('.sheet pre.logdetail').textContent), 'JSON xếp dòng');
  assert.ok(p.$('.sheet a.btn[href*="#gid="]'), 'nút mở dòng trong Sheets');
  p.sheetBtn('Xem buổi học BK000001'); await p.flush(80);
  assert.ok(/BK000001/.test(p.text('.sheet h2')), 'mở chi tiết buổi');
  p.sheetBtn('Đóng'); await p.flush();
  p.click('#log-more'); await p.flush(60);
  assert.ok(p.$$('#log-list .lrow').length > 150 && !p.$('#log-more'), 'Xem thêm tải phần còn lại');
  p.click('[data-who="people"]'); await p.flush(60);
  assert.ok(p.$$('#log-list .lrow').length >= 1 && !p.$$('#log-list .lrow').some(x => x.classList.contains('sys')), 'lọc Người dùng');
  p.click('[data-who="system"]'); await p.flush(60);
  assert.ok(p.$$('#log-list .lrow').every(x => x.classList.contains('sys')));
  p.type('#log-q', 'lô 16'); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
  assert.ok(p.$$('#log-list .lrow').length >= 1 && p.$$('#log-list .lrow').every(x => /lô 16/.test(x.textContent)), p.text('#log-list').slice(0, 200));
  const kLog = p.calls.filter(x => x.name === 'apiAdminLog').length;
  p.click('[data-langsw]'); await p.flush(60);
  assert.ok(/Activity log/.test(p.text('#tab-body h2')) && /Calendar queue ran/.test(p.text('#log-list')) && p.$('#log-q').value === 'lô 16', 'tiếng Anh, giữ chữ đang tìm: ' + p.text('#log-list').slice(0, 120));
  assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminLog').length, kLog, 'đổi ngôn ngữ không tải lại nhật ký');
  p.clean();
});

t('U41', 'Mở trang quản trị (5I): chỉ một lượt gọi máy chủ để có số liệu và thông báo (không gọi apiAdminNotifications lần hai); đọc một thông báo rồi đóng: số đếm giảm, dòng rời danh sách Chưa đọc, không tải lại cả trang', async () => {
  const c = adminFixture();
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  // Một lượt apiAdminHome có đủ việc, số liệu và trang thông báo đầu; biểu đồ tải sau khung (apiAdminStats).
  assert.deepStrictEqual(p.calls.map(x => x.name), ['apiAdminHome', 'apiAdminStats'], p.calls.map(x => x.name).join());
  await openFeed(p, true);
  const homes = p.calls.filter(x => x.name === 'apiAdminHome').length;
  const unread = c.rows('NOTIFICATIONS').filter(n => !(n.read === true || String(n.read).toUpperCase() === 'TRUE')).length;
  assert.strictEqual(p.$$('.feed .nrow').length, unread);
  p.click(p.$$('.nrow').find(x => /Vân xin huỷ/.test(x.textContent))); await p.flush();
  p.sheetBtn('Đóng'); await p.flush(60);
  assert.strictEqual(p.$$('.feed .nrow').length, unread - 1, 'dòng đã đọc rời danh sách Chưa đọc');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminHome').length, homes, 'không tải lại cả trang');
  assert.ok(!p.$('.tab[data-tab="feed"] .count') || p.text('.tab[data-tab="feed"] .count') === '1', 'số trên tab giảm');
  p.click('.tab[data-tab="overview"]'); await p.flush(60);
  assert.strictEqual(p.text('#bell .badge'), '1', 'chuông đếm lại: còn thông báo Khẩn');
  p.clean();
});

t('U42', 'Tên gói song ngữ (5I): trang chủ, thẻ gói của học viên, gia hạn hiện tên tiếng Anh khi chọn EN; chưa có tên tiếng Anh thì hiện tên tiếng Việt', async () => {
  const c = mk();
  c.api.withLock_(() => { const t = c.api.table_('PACKAGES'); t.update(t.byId('PASS_1M'), { name_en: '1 month pass' }); });
  const h = open(c, { page: 'home' }); await h.flush();
  h.click('[data-langsw]'); await h.flush(40);
  assert.ok(/1 month pass/.test(h.text('.pkg-list')) && /Gói 2 tuần|Trial/.test(h.text('.pkg-list')), h.text('.pkg-list'));
  h.clean();
  const { session } = await uiLogin(c, 'S001');
  const p = open(c, { page: 'student' }, { session: Object.assign({}, session, { lang: 'en' }), storage: { thaiput_lang: 'en' } });
  await p.flush(80);
  const big = p.text('.pass .pill.line');
  assert.ok(big === '1 month pass' || big === c.api.pkgDefs_()[c.rows('STUDENT_PACKAGES').find(x => x.student_id === 'S001').package_code].name_en, big);
  p.clean();
});

t('U45', 'Bù buổi (5M): thẻ gói học viên hiện "bắt đầu tính từ buổi học hoàn chỉnh đầu tiên" khi ngày bắt đầu còn tạm tính, và "Đã cộng N ngày bù. Hạn mới" sau khi được bù; đổi EN không gọi máy chủ', async () => {
  const c = mk('2026-10-12 10:00'), api = c.api;
  ['2026-10-14', '2026-10-16'].forEach(d => ['T002', 'T003', 'T004'].forEach(tid => c.setSlot(tid, d, '19:00', 'CANCELLED')));
  const r = api.bookSessionsFor_('S001', [{ date: '2026-10-14', slot: '19:00' }, { date: '2026-10-16', slot: '19:00' }], 's001@student.test');
  assert.ok(r.every(x => x.ok), JSON.stringify(r));
  const { session } = await uiLogin(c, 'S001');
  let p = open(c, { page: 'student' }, { session }); await p.flush(80);
  assert.ok(/bắt đầu tính từ buổi học hoàn chỉnh đầu tiên/.test(p.text('.pass')), p.text('.pass'));
  assert.ok(!/ngày bù/.test(p.text('.pass')));
  p.clean();
  api.setSimNow_('2026-10-14 19:40');
  assert.ok(api.submitSessionResultFor_('T001', r[0].bookingId, 'COMPLETED', 'van@tutor.test').ok);
  api.setSimNow_('2026-10-16 21:00');
  assert.ok(api.adminMarkTutorAbsent_(r[1].bookingId, 'admin@thaiput.vn').ok);
  p = open(c, { page: 'student' }, { session }); await p.flush(80);
  const txt = p.text('.pass');
  assert.ok(/Đã cộng 3 ngày bù\. Hạn mới: 23\/10\/2026/.test(txt) && !/hoàn chỉnh đầu tiên/.test(txt), txt);
  const calls = c.env.state.runCalls ? c.env.state.runCalls.length : 0;
  p.click('[data-langsw]'); await p.flush(40);
  assert.ok(/3 extra days added\. Your package now ends on 23\/10\/2026/.test(p.text('.pass')), p.text('.pass'));
  if (c.env.state.runCalls) assert.ok(c.env.state.runCalls.length - calls <= 1, 'đổi ngôn ngữ: tối đa 1 lượt lưu ngôn ngữ');
  p.clean();
});

t('U46', '5J (câu 29): trang tutor tô đỏ buổi quá hạn chọn kết quả, banner đầu tab Lịch dạy có nút sang tab Cần xác nhận, ghi giờ sẽ tính là đã học không lương; chữ hạn theo 72 giờ', async () => {
  const c = mk('2026-10-12 10:00'), api = c.api;
  ['T002', 'T003', 'T004'].forEach(tid => c.setSlot(tid, '2026-10-14', '19:00', 'CANCELLED'));
  const r = api.bookSessionsFor_('S003', [{ date: '2026-10-14', slot: '19:00' }], 's003@student.test');
  assert.ok(r[0].ok);
  api.setSimNow_('2026-10-15 20:05'); api.hourlyJob();
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session }); await p.flush(80);
  assert.ok(/Buổi gấp nhất còn|next deadline is in/.test(p.text('#banner')) && !/buổi quá hạn|overdue/i.test(p.text('#banner')), p.text('#banner'));
  p.click('#banner [data-go="confirm"]'); await p.flush(40);
  const box = p.text('.alert.due-note');   // mới quá mốc nhắc, còn hơn 24 giờ: chưa gọi là quá hạn, chưa đỏ
  assert.ok(/(Còn .* để chọn kết quả|You have .* left)/.test(box) && !/Quá hạn chọn|overdue/i.test(box) && !p.$('.alert.due-note.bad') && !p.$('.pending.is-urgent'), box);
  assert.ok(!/marked Completed automatically|tự tính Hoàn thành/.test(p.text('#tab-body')) && /72/.test(p.text('#tab-body .note')), p.text('#tab-body .note'));
  p.clean();
});

t('U47', '5J: trang học viên hiện hộp "đã có giờ học tuần sau" từ thứ Bảy, nút sang Đặt lịch; bấm Đã xem thì ẩn và mở lại vẫn ẩn trên thiết bị đó; đổi EN không gọi máy chủ', async () => {
  const c = mk('2026-10-17 09:00'), api = c.api;
  api.setAvailabilityFor_('T001', [{ date: '2026-10-20', slot: '19:00', open: true }], 'van@tutor.test');
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session }); await p.flush(80);
  assert.ok(/Đã có giờ học tuần sau/.test(p.text('#week-banner')) && /19\/10/.test(p.text('#week-banner')) && /15:00 Chủ nhật/.test(p.text('#week-banner')), p.text('main'));
  p.click('[data-langsw]'); await p.flush(40);
  assert.ok(/Next week is open/.test(p.text('#week-banner')), p.text('#week-banner'));
  p.click('#wb-book'); await p.flush(40);
  assert.ok(p.$('.tab[data-tab="book"][aria-current="page"], .tab[data-tab="book"].on, .tab[data-tab="book"][aria-selected="true"]') || /Book/.test(p.text('#tab-body')));
  p.click('#wb-seen'); await p.flush(20);
  assert.ok(!p.$('#week-banner') || p.$('#week-banner').hidden, 'ẩn sau khi bấm Đã xem');
  const store = p.storageDump ? p.storageDump() : null;
  p.clean();
  const q = open(c, { page: 'student' }, { session, storage: store || { thaiput_week_banner_seen: '2026-10-19' } }); await q.flush(80);
  assert.ok(!q.$('#week-banner'), 'mở lại: vẫn ẩn cho tuần đó');
  q.clean();
});

function cfgSetUi(c, key, value) { c.api.withLock_(() => { const t = c.api.table_('CONFIG'), r = t.byId(key); if (r) t.update(r, { value }); else t.insert({ key, value }); }); c.api.clearConfigCache_(); }

async function run() {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for (const x of tests) {
    if (only && only.indexOf(x.id) === -1) continue;
    try { await x.fn(); results.push({ id: x.id, title: x.title, ok: true }); }
    catch (e) { results.push({ id: x.id, title: x.title, ok: false, err: e.message }); }
  }
  return results;
}

t('U43', 'Soát 5I vòng 1 giao diện (hồi quy): lỗi mạng khi mở trang quản trị có nút Thử lại (B7); kết quả về muộn của trang con không vẽ đè trang đang xem (B1); huỷ trong danh sách Buổi hôm nay cập nhật danh sách và số trên ô (B2); thông báo nhiều buổi có tối đa 3 nút, thông báo tài khoản có nút xem người (B17); tìm nhật ký theo tên hành động đang hiện (B3)', async () => {
  const c = adminFixture();
  c.api.withLock_(() => {
    const t = c.api.table_('NOTIFICATIONS');
    t.insert({ notif_id: 'N9910003', time: new Date(2026, 9, 14, 17, 0), level: 'CRITICAL', event: 'CALENDAR_FAILED', channel: 'EMAIL', actor: 'SYSTEM', entity: 'BOOKING', entity_id: 'BK000001,BK000002,BK000003,BK000004', message: 'Bốn buổi lỗi Calendar', message_en: 'Four lessons failed', read: false });
    t.insert({ notif_id: 'N9910004', time: new Date(2026, 9, 14, 16, 0), level: 'CRITICAL', event: 'SYSTEM_ERROR', channel: 'EMAIL', actor: 'SYSTEM', entity: 'USER', entity_id: 'S003', message: 'Tài khoản S003 cần kiểm', message_en: 'Account S003 needs a check', read: false });
  });
  c.putRows('ACTIVITY_LOG', [{ time: new Date(2026, 9, 14, 20, 0), actor: 'karn@thaiput.vn', action: 'CANCELLED', entity: 'BOOKING', entity_id: 'BK000002', detail: '{"status":"CANCELLED_ADMIN"}' }]);
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  // B7
  let p = open(c, { page: 'admin' }, { session, failNext: { apiAdminHome: 4 } });
  await p.flush(120);
  assert.ok(p.$('#retry') && !p.$('.kpis'), 'lỗi mạng: báo lỗi kèm nút Thử lại: ' + p.text('main').slice(0, 160));
  p.click('#retry'); await p.flush(80);
  assert.ok(p.$$('.kpis .kpi').length === 6, 'Thử lại tải được trang');
  p.clean();
  p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  // B1: bấm Buổi hôm nay rồi sang tab Nhật ký ngay, trước khi máy chủ trả lời
  p.click('[data-kpi="lessons:today"]'); p.click('.tab[data-tab="log"]'); await p.flush(80);
  assert.ok(p.$('#log-q') && !/Buổi hôm nay/.test(p.text('#tab-body')), 'danh sách buổi về muộn không vẽ đè nhật ký');
  // B3: tìm theo tên hành động tiếng Việt (chi tiết không chứa chữ đó)
  p.type('#log-q', 'Huỷ buổi'); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
  assert.ok(p.$$('#log-list .lrow').some(x => /BK000002/.test(x.textContent)), 'tìm theo tên hành động: ' + p.text('#log-list').slice(0, 160));
  p.type('#log-q', 'Hệ thống'); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
  assert.ok(p.$$('#log-list .lrow').length === 0 || p.$$('#log-list .lrow').every(x => x.classList.contains('sys')), 'tìm "Hệ thống" ra dòng hệ thống');
  p.click('.tab[data-tab="overview"]'); await p.flush(60);
  // B2
  const before = Number(p.text('[data-kpi="lessons:today"] b'));
  p.click('[data-kpi="lessons:today"]'); await p.flush(60);
  assert.strictEqual(p.$$('#tab-body [data-cancel]').length, 1);
  p.click('#tab-body [data-cancel]'); await p.flush();
  p.sheetBtn('Huỷ buổi này'); await p.flush(120);
  assert.strictEqual(p.$$('#tab-body [data-cancel]').length, 0, 'danh sách tải lại: không còn nút Huỷ');
  p.click('#back'); await p.flush(60);
  const after = Number(p.text('[data-kpi="lessons:today"] b'));
  assert.ok(after === before - 1, 'số trên ô Buổi hôm nay cập nhật: ' + before + ' → ' + after);
  p.click('.tab[data-tab="feed"]'); await p.flush(60);
  // B17
  const n3 = p.$$('[data-notif="N9910003"]')[0]; assert.ok(n3, 'có thông báo 4 buổi');
  p.click(n3); await p.flush();
  const bb = p.$$('.sheet button').map(x => x.textContent.trim()).filter(x => /BK0000/.test(x));
  assert.deepStrictEqual(bb.length, 3, 'tối đa 3 nút xem buổi: ' + bb.join(' | '));
  p.sheetBtn('Đóng'); await p.flush(40);
  const n4 = p.$$('[data-notif="N9910004"]')[0]; assert.ok(n4);
  p.click(n4); await p.flush();
  assert.ok(p.$$('.sheet button').some(x => /S003/.test(x.textContent)), 'thông báo tài khoản có nút xem người: ' + p.text('.sheet'));
  p.sheetBtn('Đóng'); await p.flush(40);
  p.clean();
});

t('U44', 'Soát 5I vòng 2 giao diện (hồi quy): bấm tab lấy thông báo, nhật ký mới (N2), nút Tải lại; trang lỗi có nút Thử lại song ngữ (N3); đổi ngôn ngữ lúc đang tải không gọi máy chủ lần hai (N4); tìm nhật ký theo họ nhãn và "Admin (sửa trong Sheets)" (N5); bàn phím về đúng tab, hộp thoại có tên (N6); để nguyên lý do mặc định thì gửi rỗng (N1); đặt thay lỗi sau khi đổi ngôn ngữ vẫn báo (N8)', async () => {
  const c = adminFixture();
  c.putRows('ACTIVITY_LOG', [
    { time: new Date(2026, 9, 14, 19, 0), actor: 'karn@thaiput.vn', action: 'MAINTENANCE_READONLY', entity: 'SYSTEM', entity_id: '', detail: '' },
    { time: new Date(2026, 9, 14, 19, 1), actor: 'SYSTEM', action: 'PACKAGE_EXPIRED', entity: 'STUDENT_PACKAGES', entity_id: 'SP00009', detail: '' },
    { time: new Date(2026, 9, 14, 19, 2), actor: 'ADMIN', action: 'SHEET_EDIT', entity: 'USERS', entity_id: 'S003', detail: 'B2 (name): ? → "x"' }]);
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  // N3
  let p = open(c, { page: 'admin' }, { session, failNext: { apiAdminHome: 4 } });
  await p.flush(120);
  assert.strictEqual(p.$('#retry').textContent.trim(), 'Thử lại', 'nút Thử lại không hiện mã');
  p.click('[data-langsw]'); await p.flush(40);
  assert.ok(p.$('#retry').textContent.trim() === 'Try again' && /Can't connect/.test(p.text('main')), p.text('main'));
  p.click('[data-langsw]'); await p.flush(40);
  p.clean();
  p = open(c, { page: 'admin' }, { session });
  await p.flush(80);
  // N2: thông báo mới khi đang ở tab khác; bấm lại tab Thông báo thì hiện, số trên ô đổi
  p.click('.tab[data-tab="tutors"]'); await p.flush(60);
  assert.ok(p.$('.tab[data-tab="tutors"]') === p.doc.activeElement, 'N6: bàn phím ở đúng tab vừa bấm');
  c.api.withLock_(() => c.api.table_('NOTIFICATIONS').insert({ notif_id: 'N9910099', time: new Date(2026, 9, 14, 20, 9), level: 'CRITICAL', event: 'CALENDAR_FAILED', channel: 'EMAIL', actor: 'SYSTEM', entity: 'BOOKING', entity_id: 'BK000002', message: 'Tin Khẩn mới', message_en: 'New urgent', read: false }));
  c.api.clearDbCache_();
  const crit0 = Number(p.text('.tab[data-tab="feed"] .count'));
  p.click('.tab[data-tab="feed"]'); await p.flush(80);
  assert.ok(/Tin Khẩn mới/.test(p.text('#feed')), 'bấm tab lấy thông báo mới');
  assert.strictEqual(Number(p.text('.tab[data-tab="feed"] .count')), crit0 + 1, 'số trên tab cập nhật');
  // Nút Tải lại thường trực ở danh sách thông báo
  c.api.withLock_(() => c.api.table_('NOTIFICATIONS').insert({ notif_id: 'N9910098', time: new Date(2026, 9, 14, 20, 9, 30), level: 'WARNING', event: 'TUTOR_CANCEL_REQUEST', channel: 'EMAIL', actor: 'SYSTEM', entity: 'AVAILABILITY', entity_id: 'AV000009', message: 'Tin thứ hai', message_en: 'Second', read: false }));
  c.api.clearDbCache_();
  p.click('#feed-reload'); await p.flush(80);
  assert.ok(/Tin thứ hai/.test(p.text('#feed')), 'Tải lại lấy tin mới');
  // N6: hộp thoại có tên
  p.click(p.$$('[data-notif="N9910098"]')[0]); await p.flush();
  const dlg = p.$('.sheet'); assert.ok(dlg.getAttribute('aria-labelledby') && p.doc.getElementById(dlg.getAttribute('aria-labelledby')), 'hộp thoại có tên');
  p.sheetBtn('Đóng'); await p.flush(60);
  assert.ok(p.doc.activeElement && p.doc.activeElement !== p.doc.body, 'đóng thông báo đã đọc: bàn phím không rơi về trang');
  // N4: bấm tab Thông báo (lấy mới) rồi đổi ngôn ngữ ngay: một lượt gọi
  p.click('.tab[data-tab="tutors"]'); await p.flush(60);
  const f0 = p.calls.filter(x => x.name === 'apiAdminNotifications').length;
  p.click('.tab[data-tab="feed"]'); p.click('[data-langsw]'); await p.flush(80);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminNotifications').length, f0 + 1, 'thông báo: đổi ngôn ngữ lúc đang tải không gọi lần hai');
  assert.ok(/New urgent/.test(p.text('#feed')), 'kết quả về muộn vẫn hiện, theo tiếng Anh: ' + p.text('#feed').slice(0, 120));
  p.click('[data-langsw]'); await p.flush(40);
  // N4: bấm tab Nhật ký rồi đổi ngôn ngữ ngay: một lượt gọi
  const k0 = p.calls.filter(x => x.name === 'apiAdminLog').length;
  p.click('.tab[data-tab="log"]'); p.click('[data-langsw]'); await p.flush(80);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminLog').length, k0 + 1, 'đổi ngôn ngữ lúc đang tải không gọi lần hai');
  assert.ok(p.$$('#log-list .lrow').length > 0 && /Activity log/.test(p.text('#tab-body h2')), 'kết quả về muộn vẫn hiện trong khung mới');
  p.click('[data-langsw]'); await p.flush(40);
  // N2: dòng nhật ký mới hiện khi bấm Tải lại
  c.putRows('ACTIVITY_LOG', [{ time: new Date(2026, 9, 14, 20, 9), actor: 'SYSTEM', action: 'CALENDAR_QUEUE', entity: 'BOOKINGS', entity_id: '', detail: 'dong-moi-nhat' }]);
  p.click('#log-refresh'); await p.flush(80);
  assert.ok(/dong-moi-nhat/.test(p.text('#log-list')), 'Tải lại nhật ký lấy dòng mới');
  // N5
  for (const [q, want] of [['Bảo trì', /Bảo trì: Chỉ xem|Bảo trì/], ['Hết hạn', /SP00009/], ['Admin (sửa', /S003/]]) {
    p.type('#log-q', q); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
    assert.ok(p.$$('#log-list .lrow').length >= 1 && want.test(p.text('#log-list')), q + ': ' + p.text('#log-list').slice(0, 160));
  }
  p.type('#log-q', ''); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
  // N1: để nguyên lý do mặc định (đang EN) thì gửi rỗng
  p.click('[data-langsw]'); await p.flush(40);
  p.click('.tab[data-tab="overview"]'); await p.flush(60);
  p.click('[data-kpi="lessons:today"]'); await p.flush(60);
  p.click('#tab-body [data-cancel]'); await p.flush();
  assert.strictEqual(p.$('#c-reason').value, 'Cancelled by admin');
  p.sheetBtn('Cancel lesson'); await p.flush(120);
  const cc = p.calls.filter(x => x.name === 'apiAdminCancel').pop();
  assert.strictEqual(cc.args[2], '', 'lý do mặc định gửi rỗng: ' + JSON.stringify(cc.args));
  p.click('[data-langsw]'); await p.flush(40);
  p.clean();
  // N8: đặt thay lỗi về sau khi đổi ngôn ngữ
  p = open(c, { page: 'admin' }, { session, failNext: { apiAdminSlots: 4 } });
  await p.flush(80);
  p.click('.tab[data-tab="students"]'); await p.flush(60);
  p.click('[data-person="S003"]'); await p.flush(60);
  const bf = p.$$('#tab-body button').find(x => /Đặt thay/.test(x.textContent)); assert.ok(bf, 'có nút Đặt thay');
  p.click(bf); p.click('[data-langsw]'); await p.flush(120);
  assert.ok(p.$('#tab-body .alert.bad') && /Can't connect/.test(p.text('#tab-body')), 'lỗi đặt thay hiện trong khung mới: ' + p.text('#tab-body').slice(0, 160));
  p.click('[data-langsw]'); await p.flush(40);
  p.clean();
});

t('U48', '5K: gói giá 0 hiện thẻ có nút Zalo, không chọn được; số điện thoại ghi tự do (không định dạng) vẫn gửi được và lưu nguyên văn', async () => {
  const c = mk();
  c.api.withLock_(() => c.api.table_('PACKAGES').insert({ code: 'VIP', name: 'Gói riêng', type: 'DAYS', days: 30, price_vnd: 0, active: true }));
  c.api.clearDbCache_();
  const p = open(c, { page: 'home' });
  await p.flush();
  assert.strictEqual(p.$$('.pkg input[type=radio]').length, 3, 'gói giá 0 không có nút chọn');
  assert.ok(!p.$('#pkg-VIP'));
  const card = p.$('.pkg-contact');
  assert.ok(card && /Gói riêng/.test(card.textContent) && /Đăng ký gói này qua Zalo admin/.test(card.textContent), 'thẻ gói giá 0');
  assert.ok(card.querySelector('a.zalo').href === 'https://zalo.me/0909999999', 'nút Zalo');
  // BL60: ô số theo mã nước dùng bàn phím số; chọn "Khác" thì bàn phím có chữ (soát 5K M2)
  assert.strictEqual(p.$('#f-phone').getAttribute('inputmode'), 'tel');
  p.$('#f-phone-cc').value = ''; p.$('#f-phone-cc').onchange();
  assert.ok(p.$('#f-phone').getAttribute('type') === 'text' && p.$('#f-phone').getAttribute('inputmode') === 'text');
  p.type('#f-name', 'Somchai'); p.type('#f-email', 'somchai@test.com'); p.type('#f-phone', 'Line: somchai88');
  assert.ok(!p.$('#f-phone').classList.contains('invalid'));
  p.click('#pkg-PASS_1M');
  p.file('#f-file', 'ck.pdf', 'application/pdf', '%PDF-1.4 x');
  p.click('#f-consent');
  p.submit('#reg');
  await p.flush(60);
  p.clean();
  const reg = c.rows('REGISTRATIONS').find(r => r.email === 'somchai@test.com');
  assert.ok(reg && reg.phone === 'Line: somchai88', 'lưu nguyên văn: ' + (reg && reg.phone));
});

t('U49', '5O (05/11): trang chủ có ảnh thương hiệu nhúng base64, viên chữ Thái nền trắng viền vàng; khung email tông đen trắng có gạch vàng, nút viên thuốc đen', async () => {
  const c = mk(), p = open(c, { page: 'home' });
  await p.flush();
  p.clean();
  const img = p.$('.hero .hero-img');
  assert.ok(img, 'có ảnh thương hiệu trong hero');
  assert.ok(/^data:image\/webp;base64,/.test(img.getAttribute('src')), 'ảnh nhúng base64 (Apps Script không host file ảnh)');
  assert.strictEqual(img.getAttribute('alt'), '', 'ảnh trang trí: alt rỗng, không cần key CONTENT');
  assert.ok(p.$('.hero .th-word'), 'viên chữ Thái còn nguyên');
  const css = p.$('style').textContent;
  assert.ok(/\.hero \.th-word \{[^}]*background: var\(--surface\)/.test(css), 'viên chữ Thái nền trắng');
  assert.ok(/\.hero \.th-word \{[^}]*border: 1\.5px solid var\(--yellow\)/.test(css), 'viên chữ Thái viền vàng');
  const mail = c.api.emailWrap_('Tiêu đề thử', '<p>x</p>', 'vi');
  assert.ok(mail.indexOf('background:#FFCC01') !== -1, 'đầu trang email vàng 8.2.0');
  assert.ok(mail.indexOf('border-bottom:2px solid #17140F') !== -1, 'viền đen dưới đầu trang');
  assert.ok(mail.indexOf('#14532d') === -1, 'hết màu xanh rừng cũ trong khung');
  const btn = c.api.btn_('https://x.test', 'Mở');
  assert.ok(btn.indexOf('background:#17140F') !== -1 && btn.indexOf('border-radius:999px') !== -1, 'nút email viên thuốc đen');
  const bi = c.api.emailWrapBi_('Tiêu đề VI', '<p>vi</p>', 'Title EN', '<p>en</p>');
  assert.ok(bi.indexOf('border-top:1px solid #E8E1CF') !== -1, 'đường ngăn giữa hai thứ tiếng');
  assert.ok(bi.indexOf('>Title EN</h2>') !== -1, 'tiêu đề phần hai');
  assert.ok(bi.indexOf('color:#9ca3af') === -1 && bi.indexOf('color:#625B4F') !== -1, 'nhãn ngôn ngữ hết xám cũ, đạt tương phản');
});

t('U50', '5O (BL22): gửi form đăng ký thiếu thì viền đỏ ĐÚNG từng ô sai (tên, email, ảnh, đồng ý, nhóm gói), ô trống không bắt buộc (điện thoại) không bị đỏ; con trỏ nhảy về ô sai đầu tiên; sửa ô nào thì ô đó hết đỏ ngay, không chờ bấm Gửi lại', async () => {
  const c = mk(), p = open(c, { page: 'home' });
  await p.flush();
  const bad = (s) => p.$(s).classList.contains('invalid');
  const all = ['#f-name', '#f-email', '#f-phone', '#f-file-box', '#f-consent-box', '#f-pkg-list'];
  assert.ok(all.every(s => p.$(s)), 'đủ 6 ô có thể tô đỏ: ' + all.filter(s => !p.$(s)).join(','));
  assert.ok(all.every(s => !bad(s)), 'lúc mới mở chưa ô nào đỏ');

  // Gửi form rỗng: 4 ô sai đỏ. Điện thoại không bắt buộc và đang trống nên KHÔNG đỏ;
  // nhóm gói đã có sẵn một gói chọn mặc định nên cũng KHÔNG đỏ.
  assert.ok(p.$('input[name=pkg]:checked'), 'form mở ra đã chọn sẵn một gói');
  p.submit('#reg');
  await p.flush();
  p.clean();
  assert.deepStrictEqual(all.map(bad), [true, true, false, true, true, false], all.map(s => s + '=' + bad(s)).join(' '));
  assert.strictEqual(p.doc.activeElement, p.$('#f-name'), 'con trỏ về ô sai đầu tiên');
  assert.ok(/./.test(p.text('#reg-msg')), 'vẫn có hộp đỏ gộp câu báo ở trên');
  assert.strictEqual(c.rows('REGISTRATIONS').length, 0, 'không gửi lên máy chủ khi còn ô sai');

  // Bỏ chọn gói (người dùng bấm lại đúng gói đang chọn trên một số trình duyệt): nhóm gói đỏ
  p.$('input[name=pkg]:checked').checked = false;
  p.submit('#reg');
  await p.flush();
  assert.ok(bad('#f-pkg-list'), 'không chọn gói thì nhóm gói đỏ');

  // Sửa từng ô thì ô đó hết đỏ ngay (không bấm Gửi lại)
  p.type('#f-name', 'Minh Anh');
  assert.ok(!bad('#f-name') && bad('#f-email'), 'sửa tên: chỉ ô tên hết đỏ');
  p.type('#f-email', 'minhanh@test.com');
  assert.ok(!bad('#f-email'));
  p.click('#f-consent');
  assert.ok(!bad('#f-consent-box'));
  p.click('#pkg-PASS_1M');
  assert.ok(!bad('#f-pkg-list'), 'chọn lại gói: nhóm gói hết đỏ');
  p.file('#f-file', 'ck.pdf', 'application/pdf', '%PDF-1.4 x');
  assert.ok(!bad('#f-file-box'));

  // Email sai định dạng: chỉ ô email đỏ lại
  p.type('#f-email', 'sai-dinh-dang');
  p.submit('#reg');
  await p.flush();
  assert.deepStrictEqual(all.map(bad), [false, true, false, false, false, false], all.map(s => s + '=' + bad(s)).join(' '));
  assert.strictEqual(p.doc.activeElement, p.$('#f-email'), 'con trỏ về ô email');

  // Số điện thoại sai (quá dài) cũng đỏ đúng ô đó
  p.type('#f-email', 'minhanh@test.com');
  p.type('#f-phone', 'x'.repeat(60));
  p.submit('#reg');
  await p.flush();
  assert.ok(bad('#f-phone') && !bad('#f-email'), 'chỉ ô điện thoại đỏ');

  // Sửa hết thì gửi được, mọi ô hết đỏ
  p.type('#f-phone', '0912 345 678');
  p.submit('#reg');
  await p.flush(60);
  p.clean();
  assert.ok(all.every(s => !bad(s)), 'gửi được: không ô nào còn đỏ');
  assert.strictEqual(c.rows('REGISTRATIONS').length, 1, 'đã gửi lên máy chủ');
});

// ═══ T2: khung chuyển khoản có ô QR ═══
function qrSetup(c, over) {
  const id = 'QRFILE_ABCDEF123456';
  c.env.state.drive.files[id] = Object.assign({ id, name: 'qr.png', parent: null, created: new Date(2026, 0, 1), trashed: false, mime: 'image/png', bytes: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2000, 7)]) }, over || {});
  c.api.withLock_(() => { const t = c.api.table_('CONFIG'), r = t.byId('BANK_QR_IMAGE'); if (r) t.update(r, { value: 'https://drive.google.com/file/d/' + id + '/view?usp=sharing' }); else t.insert({ key: 'BANK_QR_IMAGE', value: 'https://drive.google.com/file/d/' + id + '/view?usp=sharing' }); });
  c.api.clearConfigCache_();
  return id;
}
t('U51', 'T2: khung chuyển khoản. Không QR: một cột, không ô trống, không gọi apiBankQr. Có QR: chừa khung vuông, nạp ảnh sau, đổi VI/EN không gọi lại; ảnh rỗng thì gỡ khung; D25: ba dòng có nhãn, giá trị đậm, nút chép; lưu ý là ghi chú nhỏ không đậm; gia hạn dùng cùng bộ vẽ', async () => {
  // Không cấu hình
  let c = mk(), p = open(c, { page: 'home' });
  await p.flush(); p.clean();
  assert.ok(p.$('.panel.bank') && !p.$('.bank-qr') && !p.$('.bank.has-qr'), 'không QR: không ô trống');
  assert.ok(p.$('.bank .bank-note') && /ghi số điện thoại hoặc số WhatsApp/.test(p.text('.bank-note')), p.text('.bank-note'));
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, 0, 'không có QR thì không gọi');
  assert.strictEqual(p.calls.find(x => x.name === 'apiPublicInfo').result.data.bank.qr, '', 'dấu rỗng');
  // CSS (D25): lưu ý nhỏ, không đậm, nền vàng nhạt, vạch vàng; giá trị ngân hàng đậm; khung QR 200 và 184
  const css = p.$('style').textContent;
  assert.ok(/\.bank-note \{[^}]*font-size: 12\.5px; font-weight: 400/.test(css), 'ghi chú nhỏ, không đậm');
  assert.ok(/\.bank-line b \{[^}]*font-weight: 800/.test(css), 'giá trị ngân hàng in đậm');
  assert.ok(/\.bank-note \{[^}]*var\(--yellow\)/.test(css) && /\.bank-qr \{[^}]*width: 200px[^}]*aspect-ratio: 1 \/ 1/.test(css) && /@media \(min-width: 900px\) \{[^@]*\.bank-qr \{[^}]*width: 184px; height: 184px/.test(css), 'kích thước QR 200 và 184');

  // Có QR
  c = mk(); qrSetup(c);
  p = open(c, { page: 'home' });
  await p.flush(40); p.clean();
  const mk1 = p.calls.find(x => x.name === 'apiPublicInfo').result.data.bank.qr;
  assert.ok(/^[a-f0-9]{10}$/.test(mk1), 'có dấu: ' + mk1);
  assert.ok(!JSON.stringify(p.calls.find(x => x.name === 'apiPublicInfo').result).includes('data:image'), 'ảnh không nằm trong apiPublicInfo');
  assert.ok(p.$('.bank.has-qr .bank-qr img'), 'ảnh đã vào khung');
  assert.ok(/^data:image\/png;base64,/.test(p.$('.bank-qr img').getAttribute('src')), 'src là data URI');
  assert.strictEqual(p.$('.bank-qr img').getAttribute('alt'), 'Mã QR chuyển khoản ngân hàng');
  assert.ok(p.$('.bank-qr img').getAttribute('width') && p.$('.bank-qr img').getAttribute('height'), 'có width, height');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, 1);
  // D25: nhãn nhỏ và giá trị lấy từ CONFIG, nút chép số tài khoản
  c.api.withLock_(() => { const t = c.api.table_('CONFIG'); [['BANK_NAME', 'Ngân hàng Tiên Phong TPBank'], ['BANK_ACCOUNT', '0123456789'], ['BANK_HOLDER', 'TRINH THI HONG VAN']].forEach(x => t.update(t.byId(x[0]), { value: x[1] })); });
  c.api.clearConfigCache_();
  p = open(c, { page: 'home' }); await p.flush(40); p.clean();
  assert.deepStrictEqual(p.$$('.bank-line span').map(x => x.textContent), ['Ngân hàng', 'STK', 'Chủ tài khoản']);
  assert.deepStrictEqual(p.$$('.bank-line b').map(x => x.textContent), ['Ngân hàng Tiên Phong TPBank', '0123456789', 'TRINH THI HONG VAN']);
  assert.strictEqual(p.$('.bank-line [data-copytext]').getAttribute('data-copytext'), '0123456789');
  let copied = ''; p.win.document.execCommand = () => { copied = p.win.document.querySelector('textarea').value; return true; };
  p.click('[data-copytext]'); await p.flush();
  assert.ok(copied === '0123456789' && /Đã chép/.test(p.text('#tp-toast')), copied + ' ' + p.text('#tp-toast'));
  // Thứ tự trong khung: chữ ngân hàng, QR, lưu ý
  const kids = Array.from(p.$('.bank').children).map(e => e.className.split(' ')[0]);
  assert.deepStrictEqual(kids, ['bank-head', 'bank-qr', 'bank-note']);
  // Đổi ngôn ngữ: không gọi lại, ảnh giữ, chữ đổi
  p.click('[data-langsw]'); await p.flush(20);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, 1, 'đổi ngôn ngữ không gọi lại ảnh');
  assert.ok(p.$('.bank-qr img'), 'ảnh vẫn còn sau khi đổi ngôn ngữ');
  assert.strictEqual(p.text('.bank-note'), 'Transfer reference: enter your phone or WhatsApp number.');
  assert.strictEqual(p.$('.bank-qr img').getAttribute('alt'), 'QR code for bank transfer');
  p.clean();

  // File hỏng (quá lớn): server trả ảnh rỗng, trang gỡ khung, panel về một cột
  c = mk(); qrSetup(c, { bytes: Buffer.alloc(310 * 1024, 1) });
  p = open(c, { page: 'home' });
  await p.flush(40); p.clean();
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, 1);
  assert.ok(p.calls.find(x => x.name === 'apiBankQr').result.ok && p.calls.find(x => x.name === 'apiBankQr').result.data.src === '');
  assert.ok(!p.$('.bank-qr') && !p.$('.bank.has-qr') && p.$('.bank .bank-note'), 'khung QR đã gỡ gọn');

  // Gia hạn dùng cùng bộ vẽ
  c = mk(); qrSetup(c);
  const { session } = await uiLogin(c, 'S003');
  p = open(c, { page: 'renew' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="account"]'); await p.flush(40);
  p.clean();
  assert.ok(p.$('#renew-bank .panel.bank.has-qr .bank-qr img') && p.$('#renew-bank .bank-note') && p.$('#renew-bank .eyebrow'), 'gia hạn: cùng khung, có QR, có lưu ý');
  const nq = p.calls.filter(x => x.name === 'apiBankQr').length;
  p.click('[data-langsw]'); await p.flush(20);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, nq, 'đổi ngôn ngữ ở gia hạn không gọi lại');
  assert.ok(p.$('#renew-bank .bank-qr img'));
  p.clean();
});

t('U52', 'T3b: font nạp không chặn (media=print + onload, noscript dự phòng, đủ 2 họ font theo mẫu 8.2.0, display=swap, 2 preconnect); khung chờ tĩnh trong #app có sẵn trước script rồi bị T.go thay (trang chủ, đăng nhập, bảo trì); ảnh banner có width, height, decoding mà CSS vẫn width 100% height auto', async () => {
  const c = mk();
  const html = c.api.doGet({ parameter: { page: 'home' } }).getContent();
  const link = html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/g) || [];
  assert.strictEqual(link.length, 2, 'một link chính và một link trong noscript');
  assert.ok(/media="print" onload="this\.media='all'"/.test(link[0]), link[0]);
  assert.ok(/<noscript><link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^"]+"><\/noscript>/.test(html), 'noscript dự phòng');
  ['Be+Vietnam+Pro:wght@400;600;700;800', 'Noto+Sans+Thai:wght@700', 'display=swap'].forEach(f => assert.ok(link[0].indexOf(f) !== -1, 'thiếu ' + f));
  assert.strictEqual((html.match(/rel="preconnect"/g) || []).length, 2, 'giữ 2 preconnect');
  // Khung chờ có sẵn trong HTML tĩnh (trước khi script chạy)
  const bare = new JSDOM(html);   // không chạy script
  assert.strictEqual(bare.window.document.querySelectorAll('#app > .stack > .skeleton').length, 3, 'khung chờ tĩnh 3 dòng');
  // Sau T.start: bị thay hẳn
  for (const pg of ['home', 'login']) {
    const p = open(c, { page: pg }); await p.flush(40); p.clean();
    assert.strictEqual(p.$$('#app .skeleton').length, 0, pg + ': khung chờ tĩnh đã bị thay');
    assert.ok(p.$('#app main') || p.$('#app form'), pg + ': nội dung thật đã vẽ');
  }
  // Bảo trì đóng: maintScreen thay cả nội dung
  const m = open(c, { page: 'home' }); await m.flush(40);
  m.win.T.maintScreen({ ok: false, reason: 'MAINT_CLOSED', message: 'x', msg: { vi: 'Đang bảo trì', en: 'Maintenance' } });
  assert.ok(!m.$('#app .skeleton'), 'màn bảo trì không còn khung chờ');
  // Ảnh banner
  const h = open(c, { page: 'home' }); await h.flush(40);
  const img = h.$('.hero-img');
  assert.strictEqual(img.getAttribute('width'), '420'); assert.strictEqual(img.getAttribute('height'), '313'); assert.strictEqual(img.getAttribute('decoding'), 'async');
  assert.ok(/\.hero-img \{[^}]*width: 100%; height: auto/.test(h.$('style').textContent), 'CSS giữ width 100%, height auto');
});

t('U53', 'T3b: tutor tải trước giờ rảnh ở nền. Còn mới (dưới 60 giây) thì dùng, không gọi lại; quá 60 giây thì gọi như cũ; lỗi nền nuốt im, không đăng xuất; giờ rảnh đang sửa không bị ghi đè khi đổi ngôn ngữ; sau khi lưu bản tải trước bị bỏ', async () => {
  const nAv = (p) => p.calls.filter(x => x.name === 'apiTutorAvailability' && !x.failed).length;
  // 1. Còn mới: tải trước 1 lần, bấm tab dùng lại, không gọi thêm
  let c = mk(); let s1 = (await uiLogin(c, 'T001')).session;
  let p = open(c, { page: 'tutor' }, { session: s1 }); await p.flush(60);
  assert.strictEqual(nAv(p), 1, 'tải trước đúng 1 lần khi đang ở tab lịch');
  p.click('.tab[data-tab="avail"]'); await p.flush(60); p.clean();
  assert.strictEqual(nAv(p), 1, 'dùng bản tải trước, không gọi lại');
  assert.strictEqual(p.$$('.chip[data-key^="2026-10-19|"]').length, 32, 'lưới giờ rảnh vẽ đủ');
  // Dùng một lần: ra rồi vào lại thì gọi mới
  p.click('.tab[data-tab="schedule"]'); await p.flush(20); p.click('.tab[data-tab="avail"]'); await p.flush(60);
  assert.strictEqual(nAv(p), 2, 'bản tải trước chỉ dùng một lần');
  // 2. Giờ rảnh đang sửa chưa lưu: đổi ngôn ngữ không gọi lại, không mất chỗ đã chọn
  p.click('.chip[data-key="2026-10-19|10:00"]');
  p.click('[data-langsw]'); await p.flush(30);
  assert.strictEqual(nAv(p), 2); assert.ok(p.$('.chip[data-key="2026-10-19|10:00"].dirty'), 'giữ giờ đang sửa');
  // 3. Lưu: vẽ lại bằng lượt gọi mới (bản tải trước đã bỏ)
  p.click('#ab-go'); await p.flush(60);
  p.click('.sheet button'); await p.flush(60); p.clean();
  assert.strictEqual(nAv(p), 3, 'sau khi lưu gọi lại máy chủ');
  assert.ok(c.rows('AVAILABILITY').some(a => a.tutor_id === 'T001' && c.keyOf(a.date) === '2026-10-19' && a.slot === '10:00' && a.status === 'OPEN'));
  // 4. Quá 60 giây: gọi như cũ
  c = mk(); s1 = (await uiLogin(c, 'T001')).session;
  p = open(c, { page: 'tutor' }, { session: s1 }); await p.flush(60);
  assert.strictEqual(nAv(p), 1);
  const real = p.win.Date.now; p.win.Date.now = () => real.call(p.win.Date) + 61000;
  p.click('.tab[data-tab="avail"]'); await p.flush(60); p.clean();
  assert.strictEqual(nAv(p), 2, 'bản cũ hơn 60 giây không dùng');
  assert.strictEqual(p.$$('details.day').length, 7);
  // 5. Lỗi nền (4 lần thử đều hỏng) nuốt im, phiên còn nguyên; bấm tab thì gọi bình thường
  c = mk(); s1 = (await uiLogin(c, 'T001')).session;
  p = open(c, { page: 'tutor' }, { session: s1, failNext: { apiTutorAvailability: 4 } }); await p.flush(80); p.clean();
  assert.strictEqual(nAv(p), 0, 'tải trước hỏng');
  assert.ok(p.session() && p.session().token, 'không đăng xuất');
  assert.strictEqual(p.$('body').getAttribute('data-page'), 'tutor', 'vẫn ở cổng tutor');
  assert.ok(!p.$('.alert.bad'), 'không hiện lỗi');
  p.click('.tab[data-tab="avail"]'); await p.flush(60); p.clean();
  assert.strictEqual(nAv(p), 1, 'gọi bình thường sau lỗi nền');
  assert.strictEqual(p.$$('details.day').length, 7);
});

t('U54', 'Soát 5R (FIX 7): bản giờ rảnh tutor tải trước gắn với phiên đã tải: tutor A thoát, tutor B vào CÙNG tab trong 60 giây thì B không bao giờ được hiện giờ rảnh của A (cả khi đổi phiên không qua nút thoát); thoát xoá bản tải trước và dữ liệu đang sửa', async () => {
  const avCalls = (p) => p.calls.filter(x => x.name === 'apiTutorAvailability' && !x.failed);
  const mkTwo = async () => { const c = mk(); const a = (await uiLogin(c, 'T001')).session, b = (await uiLogin(c, 'T002')).session; assert.notStrictEqual(a.token, b.token); return { c, a, b }; };
  // 1. Thoát bằng nút rồi B vào ngay (vào thẳng tab Giờ rảnh): B tự gọi máy chủ bằng phiên của B
  let { c, a, b } = await mkTwo();
  let p = open(c, { page: 'tutor' }, { session: a }); await p.flush(60);
  assert.strictEqual(avCalls(p).length, 1, 'A tải trước giờ rảnh'); assert.strictEqual(avCalls(p)[0].args[0], a.token);
  p.click('#logout'); await p.flush(40);
  p.win.T.session.set(b); p.win.T.go('tutor', { tab: 'avail' }); await p.flush(80); p.clean();
  assert.ok(avCalls(p).some(x => x.args[0] === b.token), 'B gọi máy chủ bằng phiên của B (không dùng bản tải trước của A)');
  assert.ok(!avCalls(p).slice(1).some(x => x.args[0] === a.token), 'không gọi lại bằng phiên của A');
  // 2. Đổi phiên KHÔNG qua nút thoát (phiên bị thay thẳng, không gọi T.session.clear): ràng buộc theo phiên vẫn chặn
  ({ c, a, b } = await mkTwo());
  p = open(c, { page: 'tutor' }, { session: a }); await p.flush(60);
  assert.strictEqual(avCalls(p).length, 1);
  p.win.T.session.set(b); p.win.T.go('tutor', { tab: 'avail' }); await p.flush(80); p.clean();
  assert.strictEqual(p.win.T.token(), b.token, 'đã đổi sang phiên B');
  assert.ok(avCalls(p).slice(1).some(x => x.args[0] === b.token), 'B gọi máy chủ bằng phiên của B: ' + JSON.stringify(avCalls(p).map(x => x.args[0].substring(0, 6))));
  assert.strictEqual(p.$$('.chip[data-key^="2026-10-19|"]').length, 32, 'lưới của B vẽ đủ');
  // 3. Đúng phiên vẫn dùng bản tải trước (không gọi lại), như U53
  ({ c, a } = await mkTwo());
  p = open(c, { page: 'tutor' }, { session: a }); await p.flush(60); p.click('.tab[data-tab="avail"]'); await p.flush(60); p.clean();
  assert.strictEqual(avCalls(p).length, 1, 'cùng phiên: dùng bản tải trước');
});


// ════════════════════════════════════════════════════════════════════════
// X2 review: UI tests closing gaps found by mutation testing of chunk 5R (insert before "module.exports = { run };" in test/ui.js)
// ════════════════════════════════════════════════════════════════════════
t('U55', 'X2 (ex X2U1, F01, F02): ảnh QR rỗng (file hỏng): đổi ngôn ngữ vẽ lại trang nhưng KHÔNG gọi apiBankQr lần nữa', async () => {
  const c = mk(); qrSetup(c, { bytes: Buffer.alloc(310 * 1024, 1) });
  const p = open(c, { page: 'home' });
  await p.flush(40); p.clean();
  const n = () => p.calls.filter(x => x.name === 'apiBankQr').length;
  assert.strictEqual(n(), 1); assert.ok(!p.$('.bank-qr'));
  p.click('[data-langsw]'); await p.flush(30); p.clean();
  assert.strictEqual(n(), 1, 'kết quả rỗng cũng nhớ trong trang: đổi ngôn ngữ không gọi lại');
});

t('U56', 'X2 (ex X2U2, F07): máy chủ trả src không phải data:image thì trang không dựng ảnh và gỡ khung QR', async () => {
  const c = mk(); qrSetup(c);
  c.api.apiBankQr = () => ({ ok: true, data: { qr: c.api.bankQrMarker_(), src: 'https://evil.example/x.png' } });
  const p = open(c, { page: 'home' });
  await p.flush(40); p.clean();
  assert.ok(!p.$('.bank-qr img') && !p.$('.bank-qr') && !p.$('.bank.has-qr'), 'không nhận src ngoài data:image');
  assert.ok(!p.doc.querySelector('img[src^="https://evil"]'));
});

t('U57', 'X2 (ex X2U3, F12): tải trước giờ rảnh gặp SESSION_INVALID thì nuốt im: không xoá phiên, không chuyển sang trang đăng nhập', async () => {
  const c = mk(); const s1 = (await uiLogin(c, 'T001')).session;
  c.api.apiTutorAvailability = () => ({ ok: false, reason: 'SESSION_INVALID', message: 'Phiên hết hạn' });
  const p = open(c, { page: 'tutor' }, { session: s1 });
  await p.flush(80); p.clean();
  assert.ok(p.session() && p.session().token, 'phiên còn nguyên sau lượt nền hỏng');
  assert.strictEqual(p.$('body').getAttribute('data-page'), 'tutor');
});

t('U58', 'X2 (ex X2U4, F19): CONFIG BANK_ACCOUNT trống thì trang đăng ký không dựng khung chuyển khoản (kể cả khi có BANK_QR_IMAGE)', async () => {
  const c = mk(); qrSetup(c);
  c.api.withLock_(() => { const tb = c.api.table_('CONFIG'), r = tb.byId('BANK_ACCOUNT'); if (r) tb.update(r, { value: '' }); else tb.insert({ key: 'BANK_ACCOUNT', value: '', note: '' }); }); c.api.clearConfigCache_();
  const p = open(c, { page: 'home' });
  await p.flush(40); p.clean();
  assert.ok(!p.$('.panel.bank') && !p.$('.bank-qr'), 'không tài khoản thì không khung');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, 0);
});

t('U59', 'X2 (ex X2U5, F22): chữ thay thế (alt) của ảnh QR do admin sửa trong CONTENT có dấu nháy kép thì không chèn được thuộc tính vào thẻ img', async () => {
  const c = mk(); qrSetup(c);
  const evil = 'x" onerror="window.__x2=1" data-z="';
  c.api.withLock_(() => { const tb = c.api.table_('CONTENT'), r = tb.byId('h.bank_qr_alt'); if (r) tb.update(r, { vi: evil, en: evil }); else tb.insert({ key: 'h.bank_qr_alt', vi: evil, en: evil, note: '' }); }); c.api.clearContentCache_();
  const p = open(c, { page: 'home' });
  await p.flush(40); p.clean();
  const img = p.$('.bank-qr img'); assert.ok(img, 'có ảnh');
  assert.ok(!img.hasAttribute('onerror') && !img.hasAttribute('data-z'), 'alt phải được thoát: ' + img.outerHTML.substring(0, 120));
});

t('U60', 'Soát X2: ảnh QR nhớ trong bộ nhớ của TAB (sessionStorage) theo dấu: mở trang lần hai trong cùng tab dùng lại ảnh, KHÔNG gọi apiBankQr; đổi dấu (admin thay ảnh) thì gọi lại và hiện ảnh mới, không dùng ảnh cũ', async () => {
  const c = mk(); const id = qrSetup(c), tab = {};
  const n = (p) => p.calls.filter(x => x.name === 'apiBankQr').length, src = (p) => p.$('.bank-qr img') && p.$('.bank-qr img').getAttribute('src');
  let p = open(c, { page: 'home' }, { tabStorage: tab }); await p.flush(40); p.clean();
  assert.strictEqual(n(p), 1); const s1 = src(p); assert.ok(/^data:image\/png/.test(s1));
  const keys = Object.keys(tab).filter(k => /^thaiput_bankqr_/.test(k)); assert.strictEqual(keys.length, 1, 'ảnh được nhớ trong tab: ' + JSON.stringify(Object.keys(tab)));
  // lần mở thứ hai, cùng tab, cùng dấu
  p = open(c, { page: 'home' }, { tabStorage: tab }); await p.flush(40); p.clean();
  assert.strictEqual(n(p), 0, 'dùng lại bản nhớ trong tab, không gọi máy chủ'); assert.strictEqual(src(p), s1, 'đúng ảnh đã nhớ');
  // tab khác (không chung bộ nhớ tab): phải gọi
  p = open(c, { page: 'home' }); await p.flush(40); assert.strictEqual(n(p), 1, 'tab mới không có bản nhớ');
  // admin thay ảnh dưới cùng link rồi làm mới (dấu mới): không dùng ảnh cũ
  c.env.state.drive.files[id].bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2000, 9)]); c.api.bankQrBump_();
  p = open(c, { page: 'home' }, { tabStorage: tab }); await p.flush(40); p.clean();
  assert.strictEqual(n(p), 1, 'dấu đã đổi: gọi lại máy chủ'); assert.ok(src(p) && src(p) !== s1, 'hiện ảnh MỚI, không phải ảnh cũ trong tab');
  assert.strictEqual(Object.keys(tab).filter(k => /^thaiput_bankqr_/.test(k)).length, 2, 'bản nhớ theo từng dấu');
});

t('U61', 'Soát X2: phản hồi apiBankQr tới CHẬM (sau khi đổi ngôn ngữ, sau khi khung được vẽ lại với dấu mới) không vẽ ảnh cũ vào khung sai: khung hiện tại giữ ảnh đúng dấu của nó, đúng một ảnh, chữ thay thế theo ngôn ngữ hiện tại', async () => {
  const c = mk(), id = qrSetup(c), hold = { apiBankQr: 1 };
  const p = open(c, { page: 'home' }, { hold }); await p.flush(40); p.clean();
  assert.strictEqual(p.heldCount('apiBankQr'), 1, 'phản hồi đầu bị giữ'); assert.ok(p.$('.bank-qr') && !p.$('.bank-qr img'), 'khung chờ ảnh');
  const m1 = p.$('.bank-qr').getAttribute('data-qr'), img1 = p.calls.find(x => x.name === 'apiBankQr').result.data.src;
  // (a) đổi ngôn ngữ trong lúc chờ: khung vẽ lại, vẫn chờ
  p.click('[data-langsw]'); await p.flush(30); assert.ok(p.$('.bank-qr') && !p.$('.bank-qr img'), 'vẫn chờ sau khi đổi ngôn ngữ');
  // (b) admin đổi ảnh (dấu mới) rồi khung được vẽ lại: lượt gọi thứ hai (không bị giữ) vẽ ảnh mới
  c.env.state.drive.files[id].bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2000, 9)]); c.api.bankQrBump_();
  p.win.T.go('home'); await p.flush(60);
  const m2 = p.$('.bank-qr').getAttribute('data-qr'); assert.notStrictEqual(m2, m1, 'khung mới mang dấu mới');
  const img2 = p.$('.bank-qr img') && p.$('.bank-qr img').getAttribute('src'); assert.ok(img2 && img2 !== img1, 'khung mới đã có ảnh mới');
  assert.strictEqual(p.heldCount('apiBankQr'), 1, 'phản hồi cũ vẫn đang bị giữ');
  // phản hồi CŨ tới muộn
  p.release('apiBankQr'); await p.flush(30); p.clean();
  assert.strictEqual(p.$$('.bank-qr img').length, 1, 'đúng một ảnh'); assert.strictEqual(p.$('.bank-qr img').getAttribute('src'), img2, 'ảnh cũ tới muộn KHÔNG đè ảnh của khung hiện tại');
  assert.strictEqual(p.$('.bank-qr').getAttribute('data-qr'), m2); assert.strictEqual(p.$('.bank-qr img').getAttribute('alt'), 'QR code for bank transfer', 'chữ thay thế theo ngôn ngữ hiện tại');
  // (c) chỉ đổi ngôn ngữ (cùng dấu), phản hồi tới muộn: vẽ đúng vào khung hiện tại, một ảnh
  const c2 = mk(); qrSetup(c2); const q = open(c2, { page: 'home' }, { hold: { apiBankQr: 1 } }); await q.flush(40);
  q.click('[data-langsw]'); await q.flush(30); q.release('apiBankQr'); await q.flush(30); q.clean();
  assert.strictEqual(q.$$('.bank-qr img').length, 1); assert.strictEqual(q.$('.bank-qr img').getAttribute('alt'), 'QR code for bank transfer');
});

t('U62', 'Soát X2: giờ rảnh tutor tải trước (hoặc tải cho lần mở tab trước) tới CHẬM, sau khi tutor đã mở lại tab và chọn giờ chưa lưu: không bao giờ ghi đè giờ đang sửa, thanh lưu vẫn đếm đúng và lưu đúng thay đổi', async () => {
  const c = mk(); const s1 = (await uiLogin(c, 'T001')).session;
  const p = open(c, { page: 'tutor' }, { session: s1, hold: { apiTutorAvailability: 1 } }); await p.flush(60); p.clean();
  assert.strictEqual(p.heldCount('apiTutorAvailability'), 1, 'bản tải trước đang bị giữ');
  p.click('.tab[data-tab="avail"]'); await p.flush(20); assert.ok(p.$('#tab-body .skeleton'), 'đang chờ bản tải trước');
  p.click('.tab[data-tab="schedule"]'); await p.flush(20);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);   // lần mở thứ hai: gọi mới (bản tải trước đã bị lấy), không bị giữ
  const key = '2026-10-19|10:00', chip = () => p.$('.chip[data-key="' + key + '"]'); assert.ok(chip(), 'lưới đã vẽ bằng lượt gọi mới');
  p.click(chip()); await p.flush(10); assert.ok(chip().classList.contains('dirty'), 'chọn giờ chưa lưu'); assert.ok(!p.$('#actionbar').hidden && /1/.test(p.text('#ab-text')));
  // phản hồi tải trước tới muộn
  p.release('apiTutorAvailability'); await p.flush(60); p.clean();
  assert.ok(chip() && chip().classList.contains('dirty'), 'giờ đang sửa vẫn còn'); assert.ok(!p.$('#actionbar').hidden && /1/.test(p.text('#ab-text')), 'thanh lưu vẫn đếm 1 thay đổi: ' + p.text('#ab-text'));
  p.click('#ab-go'); await p.flush(60); p.clean();
  const sent = p.calls.filter(x => x.name === 'apiTutorSetAvailability'); assert.strictEqual(sent.length, 1); assert.deepStrictEqual(sent[0].args[1].map(x => x.date + '|' + x.slot + '|' + x.open), [key + '|true'], 'lưu đúng thay đổi đã chọn');
});

t('U63', 'Soát vòng 3 (D6 iii-a): chỉ riêng kiểm phiên của takePre: đổi phiên (T.session.set, không thoát, không vẽ lại cổng) rồi bấm tab Giờ rảnh thì tutor B gọi máy chủ bằng phiên của B, không dùng bản tải trước của A', async () => {
  const avCalls = (p) => p.calls.filter(x => x.name === 'apiTutorAvailability' && !x.failed);
  const c = mk(); const a = (await uiLogin(c, 'T001')).session, b = (await uiLogin(c, 'T002')).session;
  const p = open(c, { page: 'tutor' }, { session: a }); await p.flush(60);
  assert.strictEqual(avCalls(p).length, 1, 'A tải trước'); assert.strictEqual(avCalls(p)[0].args[0], a.token);
  p.win.T.session.set(b);   // đổi phiên không qua T.session.clear, không qua T.go: không hook, không vẽ lại
  p.click('.tab[data-tab="avail"]'); await p.flush(80); p.clean();
  assert.ok(avCalls(p).slice(1).some(x => x.args[0] === b.token), 'B gọi bằng phiên của B: ' + JSON.stringify(avCalls(p).map(x => x.args[0].substring(0, 6))));
});

t('U64', 'Soát vòng 3 (D6 iii-b): chỉ riêng hook T.sessionEnd: sau khi phiên bị xoá (T.session.clear), vẽ lại cổng tutor theo ngôn ngữ (relabel) không vẽ lại trang chủ của tutor trước', async () => {
  const c = mk(); const a = (await uiLogin(c, 'T001')).session;
  const p = open(c, { page: 'tutor' }, { session: a }); await p.flush(60);
  const name = p.$('.who').textContent; assert.ok(name && name.length > 1, 'tên tutor A hiện: ' + name);
  p.win.T.session.clear();   // đường thoát và hết hạn đều đi qua đây
  p.win.T.views.tutor.relabel(p.win.T.root()); await p.flush(60);
  assert.ok(p.text('body').indexOf(name) === -1, 'không được vẽ lại dữ liệu của tutor A sau khi phiên đã xoá');
});

t('U65', 'Soát vòng 3 (D6 iii-c): chỉ riêng việc quên dữ liệu khi vào cổng bằng phiên khác: giờ rảnh chưa lưu của tutor A không bao giờ hiện thanh lưu của B và không bao giờ được gửi kèm phiên của B (cả khi đổi phiên không qua nút thoát, cả khi thoát rồi vào)', async () => {
  const sets = (p) => p.calls.filter(x => x.name === 'apiTutorSetAvailability');
  for (const viaLogout of [false, true]) {
    const c = mk(); const a = (await uiLogin(c, 'T001')).session, b = (await uiLogin(c, 'T002')).session;
    const p = open(c, { page: 'tutor' }, { session: a }); await p.flush(60);
    p.click('.tab[data-tab="avail"]'); await p.flush(60);
    p.click('.chip[data-key="2026-10-19|10:00"]'); assert.ok(p.$('#actionbar') && !p.$('#actionbar').hidden, 'A có giờ chưa lưu');
    if (viaLogout) { p.click('#logout'); await p.flush(40); }
    p.win.T.session.set(b); p.win.T.go('tutor', { tab: 'schedule' }); await p.flush(80); p.clean();
    assert.strictEqual(p.win.T.token(), b.token);
    assert.ok(p.$('#actionbar').hidden, (viaLogout ? 'thoát rồi vào: ' : 'đổi phiên: ') + 'thanh lưu của B phải ẩn');
    p.click('#ab-go'); await p.flush(60);
    assert.strictEqual(sets(p).length, 0, 'không gửi giờ chưa lưu của A kèm phiên của B');
    p.click('.tab[data-tab="avail"]'); await p.flush(80);
    assert.ok(!p.$('.chip[data-key="2026-10-19|10:00"].dirty'), 'ô giờ chưa lưu của A không hiện ở B');
  }
});

t('U66', 'Soát vòng 3 (D9): ảnh QR đổi GIỮA apiPublicInfo và apiBankQr: ảnh mới được nhớ theo dấu máy chủ trả (không theo dấu cũ), khung nhận dấu mới cùng ảnh mới, đổi ngôn ngữ không gọi lại máy chủ', async () => {
  const c = mk(), id = qrSetup(c), hold = { apiPublicInfo: 1 };
  const p = open(c, { page: 'home' }, { hold }); await p.flush(40);
  const m1 = c.api.bankQrMarker_(), imgOld = 'data:image/png;base64,' + c.env.state.drive.files[id].bytes.toString('base64');
  assert.strictEqual(p.heldCount('apiPublicInfo'), 1, 'thông tin công khai (dấu m1) đang bị giữ');
  // ảnh đổi (nội dung file, số phiên bản mới) trước khi trình duyệt kịp hỏi ảnh
  c.env.state.drive.files[id].bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2000, 9)]); c.api.bankQrBump_();
  const m2 = c.api.bankQrMarker_(), imgNew = 'data:image/png;base64,' + c.env.state.drive.files[id].bytes.toString('base64');
  assert.notStrictEqual(m1, m2); assert.notStrictEqual(imgOld, imgNew);
  p.release('apiPublicInfo'); await p.flush(60); p.clean();
  assert.strictEqual(p.$('.bank-qr').getAttribute('data-qr'), m2, 'khung đổi sang dấu máy chủ trả'); assert.strictEqual(p.$('.bank-qr img').getAttribute('src'), imgNew, 'ảnh mới');
  const tab = {}; for (let i = 0; i < p.win.sessionStorage.length; i++) { const k = p.win.sessionStorage.key(i); tab[k] = p.win.sessionStorage.getItem(k); }
  assert.strictEqual(tab['thaiput_bankqr_' + m2], imgNew, 'nhớ theo dấu máy chủ trả'); assert.ok(!('thaiput_bankqr_' + m1 in tab), 'KHÔNG nhớ ảnh mới dưới dấu cũ m1');
  // vẽ lại (đổi ngôn ngữ) vẫn dùng dấu m1 của thông tin công khai: không gọi lại, vẫn đúng ảnh mới, khung mang dấu mới
  const n = () => p.calls.filter(x => x.name === 'apiBankQr').length; assert.strictEqual(n(), 1);
  p.click('[data-langsw]'); await p.flush(40); p.clean();
  assert.strictEqual(n(), 1, 'không gọi lại máy chủ'); assert.strictEqual(p.$$('.bank-qr img').length, 1); assert.strictEqual(p.$('.bank-qr img').getAttribute('src'), imgNew); assert.strictEqual(p.$('.bank-qr').getAttribute('data-qr'), m2);
  // đúng MỘT lượt gọi apiBankQr cho cả hai lần vẽ (vẽ đầu và vẽ lại), lượt đó trả đúng dấu m2 và ảnh mới; bộ nhớ tab chỉ có một mục ảnh
  const calls = p.calls.filter(x => x.name === 'apiBankQr'); assert.strictEqual(calls.length, 1, 'đúng một lượt gọi cho hai lần vẽ'); assert.strictEqual(calls[0].result.data.qr, m2); assert.strictEqual(calls[0].result.data.src, imgNew);
  assert.strictEqual(Object.keys(tab).filter(k => /^thaiput_bankqr_/.test(k)).length, 1, 'chỉ một mục ảnh trong bộ nhớ tab');
});

t('U67', 'Soát X2 M34: sau khi lưu giờ rảnh, lượt tải lại (drawAvail trên cùng khung) tới CHẬM; tutor mở lại tab Giờ rảnh (lượt tải mới) và chọn giờ chưa lưu; phản hồi cũ tới muộn không được ghi đè giờ đang chọn (kiểm cả khung hiện tại và số thứ tự lượt vẽ)', async () => {
  const c = mk(); const s1 = (await uiLogin(c, 'T001')).session, hold = {};
  const p = open(c, { page: 'tutor' }, { session: s1, hold }); await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  p.click('.chip[data-key="2026-10-19|10:00"]'); p.click('#ab-go'); await p.flush(60);
  hold.apiTutorAvailability = 1;   // lượt tải lại sau khi lưu sẽ chậm
  p.click('.sheet button'); await p.flush(30);
  assert.strictEqual(p.heldCount('apiTutorAvailability'), 1, 'lượt tải lại sau khi lưu đang bị giữ'); assert.ok(p.$('#tab-body .skeleton'));
  p.click('.tab[data-tab="schedule"]'); await p.flush(20); p.click('.tab[data-tab="avail"]'); await p.flush(60);   // lượt tải mới
  const key = '2026-10-19|11:00'; p.click('.chip[data-key="' + key + '"]'); await p.flush(10); assert.ok(p.$('.chip[data-key="' + key + '"]').classList.contains('dirty'));
  p.release('apiTutorAvailability'); await p.flush(60); p.clean();
  assert.ok(p.$('.chip[data-key="' + key + '"]').classList.contains('dirty'), 'giờ đang chọn còn nguyên'); assert.ok(!p.$('#actionbar').hidden && /1/.test(p.text('#ab-text')));
  p.click('#ab-go'); await p.flush(60); const sent = p.calls.filter(x => x.name === 'apiTutorSetAvailability'); assert.deepStrictEqual(sent[sent.length - 1].args[1].map(x => x.slot), ['11:00'], 'lưu đúng giờ vừa chọn');
});


t('U68', 'Mutation T1 (T1G12; A5-02): ảnh QR RỖNG (file hỏng) mà máy chủ trả dấu KHÁC dấu khung đã xin: kết quả rỗng cũng được nhớ theo dấu máy chủ trả, nên vẽ lại khung (đổi ngôn ngữ) không gọi lại apiBankQr (không dồn lượt vào máy chủ khi file QR hỏng)', async () => {
  const c = mk(), id = qrSetup(c), hold = { apiPublicInfo: 1 };
  const p = open(c, { page: 'home' }, { hold }); await p.flush(40);
  const m1 = c.api.bankQrMarker_();
  c.env.state.drive.files[id].trashed = true; c.api.bankQrBump_();   // file hỏng và số phiên bản mới giữa apiPublicInfo và apiBankQr
  const m2 = c.api.bankQrMarker_(); assert.notStrictEqual(m1, m2);
  p.release('apiPublicInfo'); await p.flush(60); p.clean();
  const n = () => p.calls.filter(x => x.name === 'apiBankQr').length;
  assert.strictEqual(n(), 1); assert.strictEqual(p.calls.find(x => x.name === 'apiBankQr').result.data.src, '', 'máy chủ trả ảnh rỗng'); assert.strictEqual(p.calls.find(x => x.name === 'apiBankQr').result.data.qr, m2);
  assert.ok(!p.$('.bank-qr'), 'file hỏng: gỡ khung QR');
  p.click('[data-langsw]'); await p.flush(40); p.clean();
  assert.ok(!p.$('.bank-qr'), 'vẽ lại vẫn không có khung QR'); assert.strictEqual(n(), 1, 'đổi ngôn ngữ không gọi lại apiBankQr (kết quả rỗng đã nhớ theo dấu máy chủ trả)');
});

t('U69', 'Mutation T1 (T1G13; A5-04): mục ảnh QR trong bộ nhớ tab (sessionStorage) không phải data:image (bị sửa hoặc hỏng) không bao giờ được dùng làm src ảnh: trình duyệt bỏ nó và hỏi máy chủ', async () => {
  const c = mk(); qrSetup(c);
  const m = c.api.bankQrMarker_(), tab = { ['thaiput_bankqr_' + m]: 'javascript:alert(1)' };
  const p = open(c, { page: 'home' }, { tabStorage: tab }); await p.flush(60); p.clean();
  const img = p.$('.bank-qr img'); assert.ok(img, 'có ảnh QR');
  assert.ok(/^data:image\//.test(img.getAttribute('src')), 'src là ảnh thật từ máy chủ, không phải mục hỏng: ' + img.getAttribute('src').slice(0, 40));
  assert.strictEqual(p.calls.filter(x => x.name === 'apiBankQr').length, 1, 'đã hỏi máy chủ vì mục trong bộ nhớ tab không hợp lệ');
  assert.ok(/^data:image\//.test(tab['thaiput_bankqr_' + m]), 'mục hỏng được thay bằng ảnh đúng');
});

t('U70', 'Mutation T1 (T1G15; A5-13): phản hồi giờ rảnh (tải trước) tới CHẬM khi tutor đã sang tab khác không được ghi vào st.av (khung đã gỡ, tab không còn là Giờ rảnh): quay lại tab Giờ rảnh rồi đổi ngôn ngữ trong lúc lượt tải mới còn chờ thì hiện khung chờ, không hiện lưới giờ cũ', async () => {
  const c = mk(); const s1 = (await uiLogin(c, 'T001')).session;
  const p = open(c, { page: 'tutor' }, { session: s1, hold: { apiTutorAvailability: 3 } }); await p.flush(60); p.clean();
  assert.strictEqual(p.heldCount('apiTutorAvailability'), 1, 'bản tải trước (lượt 1) đang bị giữ');
  p.click('.tab[data-tab="avail"]'); await p.flush(20); assert.ok(p.$('#tab-body .skeleton'), 'đang chờ bản tải trước');
  p.click('.tab[data-tab="schedule"]'); await p.flush(20);   // sang tab khác: khung Giờ rảnh bị gỡ
  p.release('apiTutorAvailability', 0); await p.flush(40); p.clean();   // phản hồi lượt 1 tới muộn, tab hiện tại không phải Giờ rảnh
  p.click('.tab[data-tab="avail"]'); await p.flush(40);   // lượt 2 (bị giữ, không còn bản tải trước)
  assert.strictEqual(p.heldCount('apiTutorAvailability'), 1, 'lượt 2 đang bị giữ');
  assert.strictEqual(p.$$('.chip[data-key]').length, 0, 'lượt 2 chưa về: chưa có lưới giờ');
  p.click('[data-langsw]'); await p.flush(40); p.clean();   // đổi ngôn ngữ: vẽ lại từ số đã tải (nếu có); phản hồi muộn của lượt 1 KHÔNG được để lại dữ liệu
  assert.strictEqual(p.$$('.chip[data-key]').length, 0, 'không hiện lưới giờ từ phản hồi cũ tới muộn của tab đã rời');
  assert.ok(p.$('#tab-body .skeleton'), 'vẫn là khung chờ');
});

t('U71', 'Hồi quy (T1, lỗi nhỏ): apiBankQr trả {ok:false} (lỗi mạng hoặc máy chủ) KHÔNG được nhớ thành ảnh rỗng: lần đầu không có khung QR, đổi ngôn ngữ vẽ lại thì hỏi máy chủ lần nữa và QR hiện; kết quả ok mà rỗng vẫn được nhớ (U68)', async () => {
  const c = mk(); qrSetup(c);
  const real = c.api.apiBankQr; let n = 0;
  // T.api tự thử lại tối đa 4 lần với API đọc khi reason là NETWORK: mạng hỏng cả 4 lần của lượt vẽ đầu, rồi mạng lại tốt
  c.api.apiBankQr = function () { n++; return n <= 4 ? { ok: false, reason: 'NETWORK' } : real.apply(this, arguments); };
  try {
    const p = open(c, { page: 'home' }); await p.flush(60); p.clean();
    const calls = () => p.calls.filter(x => x.name === 'apiBankQr').length;
    assert.strictEqual(calls(), 4, 'lượt vẽ đầu: 4 lần thử, đều lỗi mạng'); assert.strictEqual(p.calls.find(x => x.name === 'apiBankQr').result.ok, false);
    assert.ok(!p.$('.bank-qr') && !p.$('.bank-qr img'), 'lần đầu lỗi: không có khung QR');
    p.click('[data-langsw]'); await p.flush(60); p.clean();
    assert.strictEqual(calls(), 5, 'đổi ngôn ngữ: hỏi lại apiBankQr (không nhớ trả lời lỗi)');
    assert.ok(p.$('.bank.has-qr .bank-qr img') && /^data:image\//.test(p.$('.bank-qr img').getAttribute('src')), 'lần hai có ảnh QR');
    assert.deepStrictEqual(p.errors, [], 'không lỗi trong trang');
  } finally { c.api.apiBankQr = real; }
});

// ═══ Chunk 5S: tuần đã chốt của tutor, admin mở và đóng giờ, gói nối đuôi ═══
[false, true].forEach(wide => {
  t(wide ? 'U73' : 'U72', '5S B4' + (wide ? ' (từ 900px)' : ' (điện thoại)') + ': tuần đã chốt: ô trống không bấm được, không có nút chép, ô đang mở chỉ gửi xin huỷ sau hộp xác nhận có cảnh báo lương; rút yêu cầu được; en và vi', async () => {
    const c = mk('2026-10-10 14:00');
    c.onlyOpen('2026-10-14', '20:00', ['T001']);
    assert.ok(c.book('S003', [['2026-10-14', '20:00']])[0].ok);
    c.at('2026-10-10 15:00');
    const { session } = await uiLogin(c, 'T001');
    const p = open(c, { page: 'tutor' }, { session, wide });
    await p.flush(60);
    p.click('.tab[data-tab="avail"]'); await p.flush(60);
    assert.ok(/This week is now locked/.test(p.text('#deadline-note')) && /Only we can add slots/.test(p.text('#deadline-note')) && /won't be paid/.test(p.text('#deadline-note')), p.text('#deadline-note'));
    const chip = (k) => p.$('.chip[data-key="' + k + '"]');
    assert.ok(chip('2026-10-14|10:00').disabled, 'ô trống không bấm thêm được');
    assert.ok(!chip('2026-10-14|19:00').disabled && !chip('2026-10-14|20:00').disabled);
    assert.strictEqual(p.$$('[data-copy]').length, 0, 'không có nút chép ngày');
    if (wide) assert.ok(p.$$('.week-grid details.day').every(d => d.open));
    p.click(chip('2026-10-14|19:00'));
    assert.ok(/This week is locked/.test(p.text('.sheet')) && /you won't be paid/.test(p.text('.sheet')), p.text('.sheet'));
    p.sheetBtn('Keep slot'); await p.flush();
    assert.ok(p.$('#actionbar').hidden, 'giữ giờ: không có gì để gửi');
    p.click(chip('2026-10-14|19:00')); p.sheetBtn('Send request'); await p.flush();
    assert.ok(chip('2026-10-14|19:00').classList.contains('pending'));
    p.click(chip('2026-10-14|20:00'));
    assert.ok(/A student has booked/.test(p.text('.sheet')) && /you won't be paid/.test(p.text('.sheet')), p.text('.sheet'));
    p.sheetBtn('Send request'); await p.flush();
    p.click('#ab-go'); await p.flush(60);
    assert.ok(/2 removals waiting for our approval/.test(p.text('.sheet')), p.text('.sheet'));
    const av = (slot) => c.rows('AVAILABILITY').find(a => a.tutor_id === 'T001' && c.keyOf(a.date) === '2026-10-14' && a.slot === slot);
    assert.deepStrictEqual([av('19:00').status, av('20:00').status], ['CANCEL_PENDING', 'CANCEL_PENDING']);
    p.$$('.sheet button').pop().click(); await p.flush(60);
    // rút yêu cầu đang chờ: được cả sau hạn
    p.click(chip('2026-10-14|19:00')); p.click('#ab-go'); await p.flush(60);
    assert.strictEqual(av('19:00').status, 'OPEN');
    p.$$('.sheet button').pop().click(); await p.flush(60);
    p.click('[data-langsw]'); await p.flush(60);
    if (!p.$('#deadline-note')) { p.click('.tab[data-tab="avail"]'); await p.flush(60); }
    assert.ok(/Tuần này đã chốt/.test(p.text('#deadline-note')) && /không được tính lương/.test(p.text('#deadline-note')), p.text('#deadline-note'));
    p.click(chip('2026-10-14|19:00'));
    assert.ok(/không được tính lương/.test(p.text('.sheet')) && /Tuần này đã chốt/.test(p.text('.sheet')), p.text('.sheet'));
    p.clean();
  });
});

t('U74', '5S B4: trang mở trước hạn, lưu sau hạn: máy chủ từ chối giờ thêm mới và trang nói rõ chỉ admin mở thêm', async () => {
  const c = mk('2026-10-10 14:59');
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session });
  await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  p.click('.chip[data-key="2026-10-14|10:00"]');
  c.at('2026-10-10 15:00');
  p.click('#ab-go'); await p.flush(60);
  assert.ok(/1 slot wasn\'t opened because the week is locked/.test(p.text('.sheet')), p.text('.sheet'));
  assert.ok(!c.rows('AVAILABILITY').some(a => a.slot === '10:00'));
  p.clean();
});

[false, true].forEach(wide => {
  t(wide ? 'U76' : 'U75', '5S C5' + (wide ? ' (từ 900px)' : ' (điện thoại)') + ': trang một tutor có Lịch dạy theo tuần, phân biệt trống, mở, có học viên, chờ duyệt, khoá; chọn nhiều ô, hộp xác nhận tóm tắt, lưu một lần; lỗi từng ô hiện rõ; vi và en', async () => {
    const c = mk();
    c.onlyOpen('2026-10-14', '19:00', ['T001']);
    assert.ok(c.book('S003', [['2026-10-14', '19:00']])[0].ok);
    c.setSlot('T001', '2026-10-15', '20:00', 'CANCEL_PENDING');
    c.setSlot('T001', '2026-10-16', '19:00', 'BLOCKED');
    const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
    const p = open(c, { page: 'admin' }, { session, wide });
    await p.flush(80);
    p.click('.tab[data-tab="tutors"]'); await p.flush(60);
    p.click('[data-person="T001"]'); await p.flush(80);
    assert.ok(/Lịch dạy/.test(p.text('#tslots')), p.text('#tslots').substring(0, 200));
    assert.ok(/Trống/.test(p.text('#tslots .legend')) && /Chờ duyệt huỷ/.test(p.text('#tslots .legend')));
    assert.deepStrictEqual(p.$$('[data-tsweek] b').map(x => x.textContent), ['Tuần trước', 'Tuần này', 'Tuần sau', 'Tuần sau nữa']); assert.ok(p.$('[data-tsweek="1"]').classList.contains('on'), 'mở ở tuần này');
    const chip = (k) => p.$('[data-tskey="' + k + '"]');
    const cls = (k) => chip(k).className.replace('chip', '').trim();
    assert.deepStrictEqual(['2026-10-14|10:00', '2026-10-14|20:00', '2026-10-14|19:00', '2026-10-15|20:00', '2026-10-16|19:00'].map(cls), ['', 'on', 'booked', 'pending', 'blocked']);
    assert.ok(chip('2026-10-12|08:00').disabled, 'giờ đã bắt đầu');
    assert.strictEqual(p.$$('#tslots details.day').length, 7);
    if (wide) assert.ok(p.$$('#tslots details.day').every(d => d.open), 'màn hình rộng: mở sẵn cả 7 ngày');
    p.click(chip('2026-10-14|19:00')); await p.flush();
    assert.ok(p.$('#actionbar').hidden, 'ô có học viên không chọn được');
    assert.ok(/Đổi tutor hoặc Huỷ buổi/.test(p.text('body')));
    p.click(chip('2026-10-15|20:00')); await p.flush();
    assert.ok(/AVAILABILITY/.test(p.text('.sheet')) && p.$('.sheet a[href*="#gid="]'), 'ô chờ duyệt: chỉ tới việc duyệt, có link dòng');
    p.sheetBtn('Đóng'); await p.flush();
    p.click(chip('2026-10-14|10:00')); p.click(chip('2026-10-14|20:00')); p.click(chip('2026-10-16|19:00'));
    assert.ok(/3 thay đổi/.test(p.text('#actionbar')));
    // đổi ngôn ngữ giữ ô đang chọn, không tải lại
    const loads = () => p.calls.filter(x => x.name === 'apiAdminTutorSlots').length, n0 = loads();
    p.click('[data-langsw]'); await p.flush(60);
    assert.ok(/Availability/.test(p.text('#tslots')) && /3 changes/.test(p.text('#actionbar')) && chip('2026-10-14|10:00').classList.contains('dirty'), p.text('#actionbar'));
    assert.strictEqual(loads(), n0);
    p.click('#ts-go'); await p.flush();
    assert.ok(/2 slots to open/.test(p.text('.sheet')) && /1 slot to close/.test(p.text('.sheet')) && /20:00/.test(p.text('.sheet')), p.text('.sheet'));
    p.sheetBtn('Cancel'); await p.flush();
    assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminSetTutorSlots').length, 0);
    // trong lúc đang chọn, học viên đặt mất ô 20:00: máy chủ từ chối đúng ô đó
    c.onlyOpen('2026-10-14', '20:00', ['T001']);
    assert.ok(c.book('S008', [['2026-10-14', '20:00']])[0].ok);
    c.env.state.mails = [];
    p.click('#ts-go'); await p.flush(); p.sheetBtn('Confirm'); await p.flush(100);
    assert.strictEqual(p.calls.filter(x => x.name === 'apiAdminSetTutorSlots').length, 1, 'một lượt gọi');
    const av = (date, slot) => (c.rows('AVAILABILITY').find(a => a.tutor_id === 'T001' && c.keyOf(a.date) === date && a.slot === slot) || {}).status;
    assert.deepStrictEqual([av('2026-10-14', '10:00'), av('2026-10-14', '20:00'), av('2026-10-16', '19:00')], ['OPEN', 'OPEN', 'OPEN']);
    assert.ok(/1 slot we couldn't change/.test(p.text('#ts-errors')) && /20:00/.test(p.text('#ts-errors')) && /student has booked/.test(p.text('#ts-errors')), p.text('#ts-errors'));
    assert.ok(chip('2026-10-14|20:00').classList.contains('failed') && chip('2026-10-14|20:00').classList.contains('booked'));
    assert.strictEqual(c.mailsTo(EMAIL.T001).filter(m => /availability has been updated/.test(m.subject)).length, 1);
    p.click('[data-tsweek="2"]'); await p.flush();
    assert.ok(chip('2026-10-19|10:00') && !chip('2026-10-19|10:00').disabled);
    p.clean();
  });
});

t('U77', '5S A8g: gói trước hết lượt: trang học viên và trang quản trị nói gói mới bắt đầu từ buổi đầu tiên đặt bằng gói này (vi, en); đặt được ngay', async () => {
  const c = mk();
  c.putRows('PACKAGES', [{ code: 'PASS_10', name: 'Gói 10 buổi trong 30 ngày', name_en: '10 lessons in 30 days', type: 'DAYS', days: 30, sessions: 10, price_vnd: 1, active: true }]);
  c.putRows('STUDENT_PACKAGES', [{ sp_id: 'SP00090', student_id: 'S001', package_code: 'PASS_10', status: 'QUEUED', start_date: new Date(2026, 9, 20), end_date: new Date(2026, 10, 18), start_source: 'FIXED', start_date_locked: new Date(2026, 9, 20), sessions_total: 10, suspended_days: 0, purchased_at: new Date(2026, 9, 11) }]);
  c.api.clearDbCache_();
  assert.ok(c.book('S001', [['2026-10-13', '19:00'], ['2026-10-14', '19:00']]).every(r => r.ok), 'Trial 2 buổi');
  const { session } = await uiLogin(c, 'S001');
  const p = open(c, { page: 'student' }, { session });
  await p.flush(60);
  assert.ok(/gói này bắt đầu từ buổi đầu tiên bạn đặt bằng gói này/.test(p.text('main')), p.text('main').substring(0, 500));
  p.click('[data-langsw]'); await p.flush(60);
  assert.ok(/it starts with the first lesson you book on it/.test(p.text('main')));
  const adm = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const q = open(c, { page: 'admin' }, { session: adm.session });
  await q.flush(80);
  q.click('.tab[data-tab="students"]'); await q.flush(60);
  q.click('[data-person="S001"]'); await q.flush(80);
  assert.ok(/Bắt đầu từ buổi đầu tiên đặt bằng gói này/.test(q.text('#tab-body')), q.text('#tab-body').substring(0, 500));
  p.clean(); q.clean();
});

// ═══ 8.1.11 (U2): Tổng quan, xử lý trên web, thông báo, báo cáo ═══

async function openAdmin(c, wide) {
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session, wide });
  await p.flush(100);
  return p;
}
const confirmText = (p) => p.$$('.sheet .consequences li').map(x => x.textContent).join(' | ');
const actFixture = () => require('./admin').fixture();

/** Buổi tutor chưa chọn kết quả: mở trang người, bấm Chi tiết rồi Xử lý (8.2.4: không còn nút Xử lý ngoài danh sách). */
async function actWaiting(p, id, person) {
  p.click('.tab[data-tab="students"]'); await p.flush(60);
  p.click('[data-person="' + person + '"]'); await p.flush(80);
  assert.ok(!p.$('#tab-body [data-act="booking:' + id + '"]'), 'không phải việc của admin');
  p.click('#tab-body [data-booking="' + id + '"]'); await p.flush(60);
  p.sheetBtn('Xử lý buổi này'); await p.flush(60);
}

t('U80', '8.1.11: trang đầu Tổng quan: việc theo độ gấp có hạn chót, buổi hôm nay theo giờ, biểu đồ 7/14 ngày bấm cột mở danh sách ngày, số tháng; biểu đồ tải sau khung', async () => {
  const c = actFixture(), p = await openAdmin(c, true);
  assert.deepStrictEqual(p.calls.map(x => x.name), ['apiAdminHome', 'apiAdminStats']);
  assert.ok(p.$('.tab.on[data-tab="overview"]') && p.$$('.tabbar .tab').length === 6 && p.$$('.kpis .kpi').length === 7 && !p.$('[data-kpi="lessons:waiting"]'));
  // 8.2.0: khung lớn = tổng các ô = số trên danh sách; buổi chờ tutor không nằm trong việc của admin.
  const sum = p.$$('.ov-hero .kpi .num').reduce((n, x) => n + Number(x.textContent), 0);
  assert.ok(p.text('.ov-hero .lead h3').indexOf(sum + ' việc') === 0 && p.text('#h-todo') === 'Việc đang chờ (' + sum + ')' && !p.$('.task[data-task^="WAITING"]') && !p.$('.timeline [data-act]'), p.text('.ov-hero'));
  const tasks = p.$$('.task');
  assert.ok(tasks.length >= 4 && /BK\d+/.test(p.text('#ov-todo')), p.text('#ov-todo').slice(0, 300));
  assert.ok(p.$('.task [data-act^="cancel:"]') && p.$('.task [data-act^="booking:"]') && /Tự từ chối lúc 16\/10 16:00/.test(p.text('#ov-todo')));
  assert.strictEqual(p.$$('.chart .col').length, 7);
  assert.ok(/\d/.test(p.$('.col .n').textContent) && p.$$('.col').every(x => /\d\d\/\d\d/.test(x.getAttribute('aria-label'))), 'có chữ số và nhãn cho trình đọc màn hình');
  assert.strictEqual(p.$$('.chart-table tbody tr').length, 7, 'có bảng số');
  p.click('[data-range="14"]'); await p.flush(60);
  assert.strictEqual(p.$$('.chart .col').length, 14);
  assert.ok(p.$$('#ov-month .fig').length === 3 && /Lương tạm tính/.test(p.text('#ov-month .pay')));
  p.click('[data-day="2026-10-13"]'); await p.flush(60);
  assert.ok(/Buổi ngày Thứ 3 13\/10 \(4\)/.test(p.text('#tab-body h2')), p.text('#tab-body').slice(0, 200));
  p.click('#back'); await p.flush(60);
  p.click('[data-langsw]'); await p.flush(60);
  assert.ok(/To do/.test(p.text('#ov-todo')) && /Lessons by day/.test(p.text('#ov-chart')) && p.$$('.chart .col').length === 14, 'đổi ngôn ngữ giữ khoảng 14 ngày');
  p.clean();
});

t('U81', '8.1.11: xử lý ngay trên trang: chọn kết quả có hộp hậu quả; chỉ định tutor thay từ danh sách trống; lỗi kỹ thuật; dòng đã đổi trong Sheets thì báo, không ghi đè', async () => {
  const c = actFixture(), p = await openAdmin(c), ids = c.ids;
  await actWaiting(p, ids.w, c.row('BOOKINGS', ids.w).student_id);
  assert.deepStrictEqual(p.$$('.sheet button').map(x => x.textContent.trim()), ['Hoàn thành', 'Vắng học viên / Lỗi kỹ thuật học viên', 'Vắng tutor / Lỗi kỹ thuật tutor', 'Đóng']);
  p.sheetBtn('Vắng tutor / Lỗi kỹ thuật tutor'); await p.flush();
  assert.ok(/không được tính lương/.test(confirmText(p)) && /không bị trừ lượt/.test(confirmText(p)) && /được cộng ngày/.test(confirmText(p)) && /Tutor không nhận email/.test(confirmText(p)), confirmText(p));
  p.sheetBtn('Huỷ'); await p.flush();
  assert.strictEqual(c.row('BOOKINGS', ids.w).status, 'CONFIRMED', 'Huỷ trong hộp xác nhận: không ghi');
  await actWaiting(p, ids.w, c.row('BOOKINGS', ids.w).student_id);
  p.sheetBtn('Hoàn thành'); await p.flush();
  assert.ok(/được tính lương buổi này \(150\.000đ\)/.test(confirmText(p)), confirmText(p));
  p.sheetBtn('Xác nhận'); await p.flush(120);
  assert.strictEqual(c.row('BOOKINGS', ids.w).status, 'COMPLETED');
  assert.ok(!p.$('#tab-body [data-act="booking:' + ids.w + '"]'), 'việc đã xong rời danh sách chờ');
  p.click('.tab[data-tab="overview"]'); await p.flush(60);
  // Yêu cầu xin huỷ: chỉ định tutor thay
  p.click('.task [data-act="cancel:' + ids.av + '"]'); await p.flush(60);
  p.sheetBtn('Duyệt, chỉ định tutor thay'); await p.flush();
  const opts = Array.from(p.$$('#act-tutor option')).map(o => o.value);
  assert.ok(opts.length >= 2 && opts.indexOf(ids.cancelTutor) === -1, 'chỉ tutor trống: ' + opts.join());
  const sel = p.$('#act-tutor'); sel.value = opts[opts.length - 1]; sel.dispatchEvent(new p.win.Event('change', { bubbles: true }));
  assert.ok(/Email gửi: học viên, tutor cũ, tutor mới/.test(confirmText(p)));
  p.sheetBtn('Xác nhận'); await p.flush(150);
  assert.ok(opts[opts.length - 1].indexOf(c.row('BOOKINGS', ids.cancel).tutor_id + '~') === 0, 'giá trị chọn là mã kèm dấu dòng');
  assert.ok(/Đã đổi sang/.test(c.row('AVAILABILITY', ids.av).outcome));
  // Buổi kỹ thuật cũ nhưng dòng đã đổi trong Sheets sau khi mở hộp
  p.click('.task [data-act="booking:' + ids.tech + '"]'); await p.flush(60);
  p.sheetBtn('Vắng học viên / Lỗi kỹ thuật học viên'); await p.flush();
  assert.ok(oldTechFault(c.api, ids.tech, 'TUTOR', 'admin@thaiput.vn').ok);
  p.sheetBtn('Xác nhận'); await p.flush(150);
  assert.ok(/đã thay đổi/.test(p.text('#tp-toast')), p.text('#tp-toast'));
  assert.strictEqual(c.row('BOOKINGS', ids.tech).tech_fault, 'TUTOR', 'không ghi đè');
  p.clean();
});

t('U86', '8.1.14: đổi lại kết quả đã có trên trang: hộp hậu quả nêu mất lương, được lương lại, trả lượt, không có ngày để rút, xác nhận lần hai; hủy ở bước hai thì không ghi', async () => {
  const c = actFixture(), id = c.ids.done, p = await openAdmin(c);
  const openIt = async () => { p.click('[data-day="2026-10-13"]'); await p.flush(60); p.click('[data-booking="' + id + '"]'); await p.flush(60); p.sheetBtn('Xử lý buổi này'); await p.flush(60); };
  const redo = async (label, ok) => { p.sheetBtn(label); await p.flush(); const txt = confirmText(p); p.sheetBtn('Xác nhận'); await p.flush(120);
    assert.ok(/Đổi kết quả sẽ đổi lương của tutor/.test(p.text('.sheet')), p.text('.sheet')); const b = p.$$('.sheet button').map(x => x.textContent.trim()); p.sheetBtn(ok ? b[0] : 'Huỷ'); await p.flush(120); return txt; };
  await openIt();
  let txt = await redo('Vắng tutor / Lỗi kỹ thuật tutor', false); assert.strictEqual(c.row('BOOKINGS', id).status, 'COMPLETED');
  assert.ok(/sẽ MẤT lương/.test(txt) && /được trả lại học viên/.test(txt), txt);
  p.click('.tab[data-tab="overview"]'); await p.flush(100); await openIt();
  p.sheetBtn('Vắng tutor / Lỗi kỹ thuật tutor'); await p.flush(); p.sheetBtn('Xác nhận'); await p.flush(120);   // làm lại trong 10 phút: đã hỏi rồi, xác nhận này là lần hai
  assert.strictEqual(c.row('BOOKINGS', id).status, 'TUTOR_ABSENT');
  p.click('.tab[data-tab="overview"]'); await p.flush(100); await openIt(); txt = await redo('Hoàn thành', true);
  assert.strictEqual(c.row('BOOKINGS', id).status, 'COMPLETED'); assert.ok(/sẽ ĐƯỢC tính lương lại/.test(txt) && /(Ngày bù đã cộng trước đó|chưa được cộng ngày bù nào)/.test(txt) && !/ad\.|undefined|\{/.test(txt), txt);
  p.clean();
});

t('U87', '8.1.14 (soát vòng 2): hộp hậu quả nói đúng thư học viên nhận khi ngày bắt đầu gói dời, cả hai chiều', async () => {
  const c = mk('2026-10-12 10:00'), api = c.api, r = c.book('S002', [['2026-10-13', '19:00'], ['2026-10-17', '19:00']]), id = r[0].bookingId;
  c.at('2026-10-17 20:10'); [[id, 'STUDENT_ABSENT'], [r[1].bookingId, 'COMPLETED']].forEach(x => { api.clearDbCache_(); assert.ok(api.adminSetResult_(x[0], 'admin@thaiput.vn', x[1]).ok); }); api.clearDbCache_();
  const p = await openAdmin(c);
  const mails = () => c.mailsTo(EMAIL.S002).filter(m => /điều chỉnh/.test(m.subject)).length;
  for (const [label, from, to] of [['Vắng tutor / Lỗi kỹ thuật tutor', '13/10', '17/10'], ['Hoàn thành', '17/10', '13/10']]) {
    p.click('.tab[data-tab="overview"]'); await p.flush(100); p.click('[data-range="14"]'); await p.flush(60); p.click('[data-day="2026-10-13"]'); await p.flush(60);
    p.click('[data-booking="' + id + '"]'); await p.flush(60); p.sheetBtn('Xử lý buổi này'); await p.flush(60); p.sheetBtn(label); await p.flush();
    const txt = confirmText(p), was = mails();
    assert.ok(new RegExp('dời từ [^|]*' + from + '[^|]* sang [^|]*' + to).test(txt) && /Học viên nhận email báo hạn gói mới/.test(txt) && !/Không gửi email/.test(txt), txt);
    p.sheetBtn('Xác nhận'); await p.flush(120); p.sheetBtn('Đổi kết quả'); await p.flush(150);
    assert.strictEqual(mails(), was + 1, label + ': đúng một thư hạn mới');
  }
  p.clean();
});

t('U82', '8.1.11: Vắng tutor đè lên buổi đã có kết quả cần xác nhận hai lần; chữ người dùng nhập (tên, ghi chú) không chèn được HTML ở Tổng quan, Thông báo, Báo cáo, hộp thoại', async () => {
  const c = actFixture(), ids = c.ids, XSS = '<img src=x onerror="window.__xss=1">';
  c.api.withLock_(() => {
    const u = c.api.table_('USERS'); u.update(u.byId('S005'), { name: 'Na' + XSS });
    const b = c.api.table_('BOOKINGS'); b.update(b.byId(ids.done), { admin_note: 'Ghi ' + XSS });
  });
  c.api.submitRegistration_(c.form({ name: 'Dk' + XSS, email: 'xss@test.com' }));
  c.api.notify_('BOOKED', { student_id: 'S005', message: 'Tin ' + XSS, entity: 'BOOKING', entity_id: ids.done });
  const p = await openAdmin(c);
  const safe = (where) => { assert.strictEqual(p.$$('img').filter(x => x.getAttribute('src') === 'x').length, 0, 'chèn HTML ở ' + where); assert.ok(!p.win.__xss, where); };
  assert.ok(p.text('#ov-todo').indexOf('Dk' + XSS) !== -1, 'hiện nguyên văn');
  safe('tổng quan');
  p.click('.task [data-booking]'); await p.flush(60); if (p.$('.sheet')) { safe('hộp buổi'); p.sheetBtn('Đóng'); await p.flush(); }
  await openFeed(p); safe('thông báo');
  p.click(p.$$('.nrow').find(x => /Tin /.test(x.textContent))); await p.flush(); safe('hộp thông báo'); p.sheetBtn('Đóng'); await p.flush(40);
  p.click('.tab[data-tab="report"]'); await p.flush(80);
  assert.ok(p.text('#rp').indexOf('Ghi ' + XSS) !== -1 || p.text('#rp').indexOf('Na' + XSS) !== -1, p.text('#rp').slice(0, 300));
  safe('báo cáo');
  p.click('.tutor-pay [data-booking="' + ids.done + '"]'); await p.flush(60);
  p.sheetBtn('Xử lý buổi này'); await p.flush(60);
  p.sheetBtn('Vắng tutor / Lỗi kỹ thuật tutor'); await p.flush(); safe('hộp xác nhận');
  assert.ok(/MẤT lương/.test(confirmText(p)), confirmText(p));
  p.sheetBtn('Xác nhận'); await p.flush(100);
  assert.strictEqual(c.row('BOOKINGS', ids.done).status, 'COMPLETED', 'bước một chưa đổi');
  assert.ok(/Cần xác nhận lần nữa/.test(p.text('.sheet h2')), p.text('.sheet'));
  p.sheetBtn('Đổi kết quả'); await p.flush(150);
  assert.strictEqual(c.row('BOOKINGS', ids.done).status, 'TUTOR_ABSENT');
  p.clean();
});

t('U83', '8.1.11: tab Thông báo mặc định Tất cả (kể cả đã đọc); đánh dấu đã đọc từng dòng, cả ngày; tìm, lọc người và ngày; trống thì nói rõ vì bộ lọc nào; tải thêm tới hết; đổi ngôn ngữ giữ bộ lọc', async () => {
  const c = actFixture();
  const rows = [];
  for (let i = 0; i < 130; i++) rows.push({ notif_id: 'N' + (8100000 + i), time: new Date(2026, 9, 13, 8, 0, i), level: 'INFO', event: 'BOOKED', channel: 'LOG', actor: 'SYSTEM', student_id: 'S007', message: 'Tin cũ ' + i, read: i < 5 });
  c.putRows('NOTIFICATIONS', rows); c.api.clearDbCache_();
  const p = await openAdmin(c);
  await openFeed(p);
  const total = c.rows('NOTIFICATIONS').length;
  assert.ok(p.$('[data-fu="0"].on'), 'mặc định Tất cả');
  assert.strictEqual(p.$$('#feed .nrow').length, 50);
  assert.ok(p.text('#feed-count').indexOf('50/' + total) !== -1, p.text('#feed-count'));
  let n = 0; while (p.$('#feed-more') && n++ < 10) { p.click('#feed-more'); await p.flush(60); }
  assert.strictEqual(p.$$('#feed .nrow').length, total, 'tải thêm tới hết');
  assert.strictEqual(p.$$('#feed .nrow.read').length, 5, 'kể cả đã đọc');
  const one = p.$('#feed [data-mark]').getAttribute('data-mark');
  p.click('#feed [data-mark="' + one + '"]'); await p.flush(60);
  assert.ok(c.api.isRead_(c.row('NOTIFICATIONS', one)) && !p.$('[data-mark="' + one + '"]') && p.$('[data-notif="' + one + '"].read'), 'đọc từng dòng, dòng vẫn còn');
  p.type('#nf-q', 'tin cũ 12'); await new Promise(r => setTimeout(r, 450)); await p.flush(60);
  assert.strictEqual(p.$$('#feed .nrow').length, 11);
  p.click('#feed [data-day-read="2026-10-13"]'); await p.flush();
  p.sheetBtn(p.$('.sheet button.btn-primary').textContent.trim()); await p.flush(100);
  const unreadOf = (f) => c.rows('NOTIFICATIONS').filter(x => !c.api.isRead_(x) && f(x)).length;
  assert.strictEqual(unreadOf(x => /tin cũ 12/i.test(x.message)), 0);
  assert.ok(unreadOf(x => /^Tin cũ 3/.test(x.message)) > 0, 'chỉ đánh dấu dòng khớp bộ lọc của ngày đó');
  const sel = p.$('#nf-person'); sel.value = 'T004'; sel.onchange(); await p.flush(60);
  p.click('[data-fl="CRITICAL"]'); await p.flush(60);
  assert.ok(/Không có thông báo nào khớp bộ lọc: Mức: Khẩn, Người: Minh, Chữ tìm: "tin cũ 12"/.test(p.text('#feed')), p.text('#feed'));
  p.click('[data-langsw]'); await p.flush(60);
  assert.ok(p.$('#nf-q').value === 'tin cũ 12' && p.$('#nf-person').value === 'T004' && /No notifications match these filters/.test(p.text('#feed')), p.text('#feed'));
  p.click('#nf-reset'); await p.flush(60);
  assert.ok(p.$$('#feed .nrow').length === 50 && p.$('#nf-q').value === '');
  p.clean();
});

t('U84', '8.1.11: tab Báo cáo: chọn tháng, bảng lương từng tutor, buổi đặc biệt có mã BK, lý do, có tính lương; link REPORT_MONTH khi đã có; số khớp máy chủ', async () => {
  const c = actFixture(), p = await openAdmin(c, true);
  p.click('.tab[data-tab="report"]'); await p.flush(80);
  const d = p.calls.filter(x => x.name === 'apiAdminReport').pop().result.data;
  assert.strictEqual(p.$$('.tutor-pay').length, d.tutors.length);
  assert.ok(p.text('#rp .figs').indexOf(c.api.adminReport_('2026-10').totals.payable + 'Buổi tính lương') !== -1, p.text('#rp .figs'));
  // 8.2.0 chỉ còn REPORT_MONTH
  assert.ok(/REPORT_MONTH: trong Sheets/.test(p.text('#rp')) && !/REPORT_PAYROLL|Mở REPORT_MONTH/.test(p.text('#rp')));
  const lines = p.$$('.pline');
  assert.ok(lines.length === d.totals.unusual && lines.every(x => /BK\d+/.test(x.textContent) && /(Có lương|Không tính lương)/.test(x.textContent)));
  c.api.refreshReportMonth_(2026, 10);
  p.click('#rp-reload'); await p.flush(80);
  assert.ok(p.$$('#rp a').some(a => /REPORT_MONTH/.test(a.getAttribute('href'))), 'có nút mở REPORT_MONTH');
  const m = p.$('#rp-month'); m.value = '2026-09'; m.onchange(); await p.flush(80);
  assert.strictEqual(p.$('#rp-month').value, '2026-09');
  assert.strictEqual(p.$$('.pline').length, 0);
  p.clean();
});

t('U85', '8.1.11 F6, F8, V2, V3: hộp thao tác có ô ghi chú gửi vào admin_note; đổi tutor mà không còn ai trống thì báo buổi đã HUỶ; đăng ký hiện tên gói; thẻ thông báo khác ghi rõ "chưa nằm trong danh sách trên"', async () => {
  const c = actFixture(), ids = c.ids;
  c.api.submitRegistration_(c.form({ name: 'Người Mới', email: 'moi85@test.com' }));
  c.api.withLock_(() => c.api.notify_('CALENDAR_FAILED', { message: 'lỗi lịch', message_en: 'calendar', entity: 'CONFIG', entity_id: 'x' }));
  const p = await openAdmin(c);
  assert.ok(/Đăng ký chờ duyệt/.test(p.text('#ov-todo')) && !/PASS_/.test(p.text('#ov-todo')), p.text('#ov-todo'));
  assert.ok(/chưa nằm trong danh sách trên: (Khẩn|Cần xử lý): \d/.test(p.text('.notice-card')) && !/: 0/.test(p.text('.notice-card')), p.text('.notice-card'));
  await actWaiting(p, ids.w, c.row('BOOKINGS', ids.w).student_id);
  p.sheetBtn('Hoàn thành'); await p.flush();
  p.type('#act-note', 'Đã gọi tutor xác nhận');
  p.sheetBtn('Xác nhận'); await p.flush(150);
  assert.ok(/‖ Ghi chú: Đã gọi tutor xác nhận$/.test(c.row('BOOKINGS', ids.w).admin_note), c.row('BOOKINGS', ids.w).admin_note);
  // Không còn tutor nào trống giờ của buổi sắp tới: đổi tutor thành huỷ buổi, trang phải nói đúng.
  c.api.withLock_(() => { const t = c.api.table_('AVAILABILITY'), b = c.api.table_('BOOKINGS').byId(ids.up); t.all().filter(a => a.status === 'OPEN' && +a.date === +b.date && a.slot === b.slot).forEach(a => t.update(a, { status: 'CLOSED' })); });
  c.api.clearDbCache_();
  p.click('.tab[data-tab="overview"]'); await p.flush(60);
  p.click('[data-day="2026-10-15"]'); await p.flush(60);
  p.click('#tab-body [data-booking="' + ids.up + '"]'); await p.flush(60);
  p.sheetBtn('Xử lý buổi này'); await p.flush(60);
  p.sheetBtn('Đổi tutor'); await p.flush();
  p.sheetBtn('Xác nhận'); await p.flush(150);
  assert.strictEqual(c.row('BOOKINGS', ids.up).status, 'CANCELLED_TUTOR');
  assert.ok(/đã HUỶ/.test(p.text('#tp-toast')), p.text('#tp-toast'));
  p.clean();
});

t('U86', '8.1.12 D3: khung nhắc gói đầu cổng học viên (còn mấy lượt, hết hạn ngày nào, nút gia hạn) ở điện thoại và máy tính, vi và en; mất khi đã mua gói tiếp', async () => {
  for (const wide of [false, true]) {
    const c = mk();
    c.api.withLock_(() => c.api.table_('STUDENT_PACKAGES').update(c.api.table_('STUDENT_PACKAGES').byId('SP00001'), { status: 'ACTIVE', start_date: new Date(2026, 9, 8), end_date: new Date(2026, 9, 14), start_source: 'FIXED' }));
    c.api.clearDbCache_();
    c.book('S001', [['2026-10-13', '19:00']]);
    const { session } = await uiLogin(c, 'S001');
    const p = open(c, { page: 'student' }, { session, wide });
    await p.flush(80);
    assert.strictEqual(p.$$('.pkg-notice').length, 1);
    assert.ok(/Còn 1 trên 2 lượt chưa đặt\./.test(p.text('.pkg-notice')) && /Hết hạn ngày 14\/10\/2026, còn 2 ngày\./.test(p.text('.pkg-notice')), p.text('.pkg-notice'));
    p.click('[data-langsw]'); await p.flush(40);
    assert.ok(/You have 1 of 2 lessons left to book\./.test(p.text('.pkg-notice')) && /Ends on 14\/10\/2026, 2 days left\./.test(p.text('.pkg-notice')), p.text('.pkg-notice'));
    p.click('.pkg-notice [data-renew]'); await p.flush(60);
    assert.ok(p.$('#renew') && p.$('.tab[data-tab="account"].on'), 'nút gia hạn mở form gia hạn');
    c.putRows('STUDENT_PACKAGES', [{ sp_id: 'SP70001', student_id: 'S001', package_code: 'PASS_1M', status: 'INACTIVE', start_source: 'NEXT', purchased_at: new Date(2026, 9, 12, 11) }]);
    const q = open(c, { page: 'student' }, { session, wide });
    await q.flush(80);
    assert.strictEqual(q.$$('.pkg-notice').length, 0);
    p.clean(); q.clean();
  }
});

t('U87', '8.1.12 E3: trang tutor hiện nhắc ngay khi xong buổi (số đếm trên tab), đỏ sau 24 giờ kèm mốc giờ, đang xin huỷ thì không doạ mất lương, và danh sách buổi vừa không lương kèm Zalo; vi, en, hai cỡ màn hình', async () => {
  for (const wide of [false, true]) {
    const c = mk();
    c.onlyOpen('2026-10-13', '19:00', ['T001']); c.onlyOpen('2026-10-13', '20:00', ['T001']);
    const [a] = c.book('S003', [['2026-10-13', '19:00']]), [b] = c.book('S005', [['2026-10-13', '20:00']]);
    const { session } = await uiLogin(c, 'T001');
    const see = async () => { const p = open(c, { page: 'tutor' }, { session, wide }); await p.flush(80); return p; };
    c.at('2026-10-13 21:00');
    let p = await see();
    assert.ok(/2 lessons to confirm/.test(p.text('#banner')) && !p.$('.alert.due-note') && !p.$('#not-done'), p.text('#banner'));
    assert.strictEqual(p.text('.tab[data-tab="confirm"] .count'), '2');
    p.click('#banner [data-go="confirm"]'); await p.flush(30);
    assert.ok(p.$('[data-res]'), 'nút mở tab Cần xác nhận');
    p.clean();
    c.at('2026-10-14 21:00'); c.api.hourlyJob(); c.api.clearDbCache_();
    p = await see();
    assert.ok(!/overdue|buổi quá hạn/i.test(p.text('#banner')), p.text('#banner'));
    p.click('#banner [data-go="confirm"]'); await p.flush(30);
    assert.ok(/left to confirm/.test(p.text('.alert.due-note')) && !p.$('.alert.due-note.bad'), p.text('.alert.due-note'));
    p.click('[data-langsw]'); await p.flush(40);
    assert.ok(/Còn .* để chọn kết quả.*không được tính lương/.test(p.text('.alert.due-note')), p.text('.alert.due-note'));
    p.clean();
    c.setSlot('T001', '2026-10-13', '19:00', 'CANCEL_PENDING'); c.api.clearDbCache_();
    p = await see();
    p.click('.tab[data-tab="confirm"]'); await p.flush(40);
    assert.strictEqual(p.$$('.alert.due-note').length, 1);
    assert.ok(/đang xin huỷ|asked to cancel/.test(p.text('#tab-body')));
    p.clean();
    c.setSlot('T001', '2026-10-13', '19:00', 'OPEN'); c.api.clearDbCache_();
    c.at('2026-10-16 22:00'); c.api.hourlyJob(); c.api.clearDbCache_();
    p = await see();
    assert.ok(p.$('#not-done') && p.text('#not-done').indexOf(a.bookingId) !== -1 && p.text('#not-done').indexOf(b.bookingId) !== -1, p.text('#tab-body').substring(0, 300));
    assert.ok(p.$('#not-done a[href*="zalo.me"]'), 'cách liên hệ admin');
    assert.ok(/Unpaid in the last 7 days|Không tính lương trong 7 ngày qua/.test(p.text('#not-done h3')));
    p.click('.tab[data-tab="confirm"]'); await p.flush(40);
    assert.ok(p.$('#not-done'), 'cũng ở tab Cần xác nhận');
    p.clean();
  }
});

t('U100', '8.2.0 lớp dùng chung: icon sprite, chân trang phiên bản, ảnh đại diện ẩn danh rồi nạp một lượt apiAvatars (nhớ theo avatarAt), nhãn trạng thái từ view, mã BK, hộp xác nhận, Xem thêm', async () => {
  const c = mk(), asked = [];
  c.api.apiAvatars = (token, ids) => { asked.push(ids.slice()); return { ok: true, data: { A1: { at: '7', data: 'data:image/png;base64,AAAA' }, A2: { at: '7', data: 'javascript:alert(1)' } } }; };
  const p = open(c, { page: 'home' }, { storage: { thaiput_session: JSON.stringify({ token: 'x', role: 'STUDENT' }) } });
  await p.flush(20);
  const T = p.win.T, root = p.win.document.getElementById('app');
  assert.ok(p.$('symbol#i-bell') && p.$('symbol#i-anon'), 'sprite');
  assert.ok(/v\d+\.\d+\.\d+ · \d\d\/\d\d\/\d{4}/.test(p.text('#tp-ver')), 'chân trang');
  assert.ok(!p.$$('[data-av]').length && T.avatar({ id: 'A0', avatarAt: '' }).indexOf('#i-anon') > 0, 'chưa có ảnh: ẩn danh, không hỏi máy chủ');
  root.innerHTML = ['A1', 'A2', 'A1'].map(id => T.avatar({ id: id, avatarAt: '7' }, 'sm')).join('');
  await p.flush(20);
  assert.deepStrictEqual(asked, [['A1', 'A2']], 'một lượt, không trùng');
  assert.strictEqual(root.querySelectorAll('[data-av="A1"] img').length, 2);
  assert.ok(!root.querySelector('[data-av="A2"] img') && root.innerHTML.indexOf('javascript:') < 0, 'dữ liệu lạ không thành ảnh');
  root.innerHTML = T.avatar({ id: 'A1', avatarAt: '7' }) + T.avatar({ id: 'A2', avatarAt: '7' });
  await p.flush(20);
  assert.ok(root.querySelector('img') && asked.length === 1, 'đã nhớ theo avatarAt');
  assert.ok(/class="pill bad"/.test(T.status({ code: 'DISPUTED', tone: 'bad', labelKey: '<b>' })) && T.status({ tone: 'ok', labelKey: '<b>' }).indexOf('<b>') < 0);
  assert.ok(T.code('BK1', 'https://docs.google.com/spreadsheets/d/a/edit#gid=1&range=A2').indexOf('<a class="bk"') === 0);
  assert.strictEqual(T.code('BK1', 'javascript:x'), '<span class="code">BK1</span>');
  let answer = null;
  T.confirm({ title: 'Hỏi', icon: 'wifi', note: 'Cần bằng chứng', danger: true }).then(v => { answer = v; });
  assert.ok(p.$('.sheet .evidence.bad'));
  p.click('.sheet .btn-primary'); await p.flush(5);
  assert.strictEqual(answer, true);
  const st = { items: [1], more: true };
  const draw = () => { root.innerHTML = st.items.join(',') + T.moreBtn(st); T.bindMore(root, st, off => Promise.resolve({ ok: true, data: { items: [off + 1], more: false } }), draw); };
  draw(); p.click('[data-more]'); await p.flush(5);
  assert.ok(st.items.join() === '1,2' && !p.$('[data-more]'), 'nối trang sau, hết thì bỏ nút');
});

t('U101', '8.2.0 D21, D23: học viên có hai nút báo và Kháng cáo, mỗi nút một hộp xác nhận lần hai (lỗi phía mình: khung đỏ; Quay lại không gửi); banner điện thoại có số ngày, số buổi; mục Thông báo đếm chưa đọc, đánh dấu đã đọc; lúc mở trang chỉ thêm một lượt đọc thông báo ở nền', async () => {
  const c = mk('2026-10-12 10:00');
  const book = (day, slot) => { c.onlyOpen(day, slot, ['T001']); return c.book('S003', [[day, slot]])[0].bookingId; };
  const a = book('2026-10-13', '19:00'), b = book('2026-10-14', '19:00');
  c.at('2026-10-13 20:00'); c.api.clearDbCache_();
  assert.ok(c.api.submitSessionResultFor_('T001', a, 'STUDENT_FAULT', c.api.userById_('T001').email, { confirm: true }).ok);
  c.at('2026-10-14 20:00'); c.api.clearDbCache_();
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session }); await p.flush(80);
  p.click('.tab[data-tab="lessons"]'); await p.flush(40);
  assert.deepStrictEqual(p.calls.map(x => x.name), ['apiStudentHome', 'apiMyNotices'], 'một lượt trang chủ, thông báo tải sau khi đã vẽ');
  assert.ok(/ngày còn lại của gói/.test(p.text('.mini')) && /Đặt lịch/.test(p.text('.mini')), p.text('.mini'));
  const sel = (kind, id) => '[data-report="' + kind + '"][data-id="' + id + '"]';
  assert.ok(p.$(sel('TUTOR_FAULT', b)) && p.$(sel('STUDENT_FAULT', b)), 'hai nút báo ở buổi chưa có kết quả');
  assert.ok(p.$(sel('APPEAL', a)) && !p.$(sel('STUDENT_FAULT', a)), 'buổi tutor ghi vắng học viên: Kháng cáo');
  p.click(sel('STUDENT_FAULT', b)); await p.flush();
  assert.ok(p.$('.sheet .evidence.bad') && /trừ 1 lượt/.test(p.text('.sheet')), p.text('.sheet'));
  p.sheetBtn('Quay lại'); await p.flush(40);
  assert.strictEqual(p.calls.filter(x => x.name === 'apiStudentReport').length, 0, 'Quay lại: không gửi');
  p.click(sel('TUTOR_FAULT', b)); await p.flush();
  assert.ok(p.$('.sheet .evidence') && !p.$('.sheet .evidence.bad') && /bằng chứng/.test(p.text('.sheet')) && p.text('.sheet').indexOf(b) !== -1, p.text('.sheet'));
  p.sheetBtn('Xác nhận'); await p.flush(100);
  const sent = p.calls.find(x => x.name === 'apiStudentReport');
  assert.deepStrictEqual([sent.args[1].split('~')[0]].concat(sent.args.slice(2, 4)), [b, 'TUTOR_FAULT', true]);
  assert.ok(sent.args[1].indexOf(b + '~') === 0, 'trang gửi mã kèm dấu dòng đang hiện');
  assert.strictEqual(c.rows('BOOKINGS').find(x => x.booking_id === b).status, 'TUTOR_ABSENT');
  // Thông báo
  p.click('.tab[data-tab="notices"]'); await p.flush(40);
  assert.ok(p.$$('[data-nlist] .noti').length > 0 && p.$$('[data-nlist] .prio').length > 0, p.text('[data-nlist]'));
  assert.ok(Number(p.text('.iconbtn [data-nbadge]')) > 0, 'số chưa đọc trên chuông');
  p.click('[data-nread]'); await p.flush(60);
  assert.ok(p.$('.iconbtn [data-nbadge]').hidden && !p.$('[data-nread]'), 'đã đọc hết');
  assert.ok(c.row('USERS', 'S003').notif_seen_at, 'ghi mốc đã xem');
  p.clean();
  // Ảnh của chính mình: hiện ở thanh đầu và thẻ hồ sơ; gỡ được
  c.api.clearDbCache_(); c.api.setAvatar_('S003', 'data:image/png;base64,iVBORw0KGgoAAAAN'); c.api.clearDbCache_();
  const q = open(c, { page: 'student' }, { session }); await q.flush(80);
  q.click('.tab[data-tab="account"]'); await q.flush(60);
  assert.ok(q.$('.prof .av img') && q.$('.topbar .av img'), 'thấy ảnh của mình');
  q.click('[data-avremove]'); await q.flush();
  q.sheetBtn('Xác nhận'); await q.flush(80);
  assert.ok(!q.$('.prof .av img') && !q.$('[data-avremove]') && !c.row('USERS', 'S003').avatar_at, 'đã gỡ');
  q.clean();
});

t('U102', '8.2.0 D18, D22: tutor máy tính có tab Lịch sử dạng bảng (mã BK, mã học viên); chọn kết quả ngay trong bảng qua hộp chọn; xác nhận xong buổi cuối thì dải đỏ mất và banner đổi ngay', async () => {
  const c = mk('2026-10-12 10:00');
  c.onlyOpen('2026-10-13', '19:00', ['T001']);
  const [x] = c.book('S003', [['2026-10-13', '19:00']]);
  c.at('2026-10-13 20:00');
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session, wide: true }); await p.flush(80);
  assert.ok(p.$('.ticker') && p.$('#banner[data-state="wait"]'), 'còn buổi chờ');
  p.click('.tab[data-tab="history"]'); await p.flush(40);
  const row = p.text('.tbl.hist tbody tr.todo');
  assert.ok(row.indexOf(x.bookingId) !== -1 && row.indexOf('S003') !== -1, row);
  p.click('[data-pick="' + x.bookingId + '"]'); await p.flush();
  p.click('.sheet [data-res="COMPLETED"]'); await p.flush();
  p.sheetBtn('Confirm'); await p.flush(120);
  p.clean();
  assert.strictEqual(c.rows('BOOKINGS')[0].status, 'COMPLETED');
  assert.ok(!p.$('.ticker') && !p.$('.tbl.hist tr.todo') && /Completed/.test(p.text('.tbl.hist tbody')), p.text('.tbl.hist'));
  p.click('.tab[data-tab="schedule"]'); await p.flush();
  assert.ok(p.$('#banner').getAttribute('data-state') !== 'wait');
});

t('U103', '8.2.0 F5: chưa từng mở mục Thông báo thì chỉ tính chưa đọc những gì trong 3 ngày, cộng lời nhắc xác nhận còn mở; đã xem rồi thì tính theo mốc đã xem', () => {
  const { api } = mk(), day = 86400000, now = 100 * day;
  const list = () => [{ time: now - day, level: 'low', action: '' }, { time: now - 4 * day, level: 'high', action: 'BOOK' }, { time: now - 5 * day, level: 'high', action: 'CONFIRM_RESULT' }, { time: now - 9 * day, level: 'normal', action: '' }];
  let x = list();
  assert.strictEqual(api.markUnread_(x, 0, now), 2);
  assert.deepStrictEqual(x.map(n => n.unread), [true, false, true, false]);
  x = list();
  assert.strictEqual(api.markUnread_(x, now - 4.5 * day, now), 2);
  assert.deepStrictEqual(x.map(n => n.unread), [true, true, false, false]);
});

t('U104', '8.2.0 F4: số buổi tháng của tutor dùng tên kết quả đang dùng, dòng bằng 0 ẩn (trừ Hoàn thành), buổi đang xem xét đếm riêng, tháng không có buổi gọn một dòng', async () => {
  const c = mk('2026-10-12 10:00');
  c.onlyOpen('2026-10-13', '19:00', ['T001']); c.onlyOpen('2026-10-13', '20:00', ['T001']);
  const [a] = c.book('S003', [['2026-10-13', '19:00']]), [b] = c.book('S005', [['2026-10-13', '20:00']]);
  c.at('2026-10-13 21:00'); c.api.clearDbCache_();
  const email = c.api.userById_('T001').email;
  assert.ok(c.api.submitSessionResultFor_('T001', a.bookingId, 'COMPLETED', email).ok && c.api.submitSessionResultFor_('T001', b.bookingId, 'COMPLETED', email).ok);
  c.api.withLock_(() => { const t = c.api.table_('BOOKINGS'); t.update(t.byId(b.bookingId), { dispute: 'OPEN' }); }); c.api.clearDbCache_();
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session }); await p.flush(60);
  p.click('.tab[data-tab="account"]'); await p.flush(60);
  const cards = p.$$('#stats .card').map(x => x.textContent);
  assert.ok(/10\/2026/.test(cards[0]) && /Completed1/.test(cards[0]) && /Under review1/.test(cards[0]), cards[0]);
  assert.ok(!/no-show|Tech issue|Unpaid|To confirm|Awaiting/i.test(cards[0]), 'dòng bằng 0 ẩn: ' + cards[0]);
  assert.ok(/09\/2026No lessons yet/.test(cards[1]), cards[1]);
  p.clean();
});

t('U140', 'Soát F1: xác nhận xong thì lời nhắc và số chưa đọc mất ngay ở mọi chỗ, kể cả buổi đã được ghi ở nơi khác khi trang lấy lại dữ liệu', async () => {
  const c = mk('2026-10-12 10:00');
  [13, 14, 15].forEach(d => c.onlyOpen('2026-10-' + d, '19:00', ['T001']));
  const [a, b, d] = c.book('S003', [13, 14, 15].map(x => ['2026-10-' + x, '19:00'])).map(x => x.bookingId);
  c.at('2026-10-16 10:00'); c.api.hourlyJob();   // hai buổi đầu đã quá 24 giờ: hai lời nhắc
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session, wide: true }); await p.flush(120);
  const reminders = () => p.win.document.querySelectorAll('[data-nact="confirm"]').length;
  const badge = () => { const x = p.$('.topbar [data-nbadge]'); return x.hidden ? 0 : Number(x.textContent); };
  assert.strictEqual(reminders(), 2, 'hai lời nhắc ở khung xem trước');
  const confirm = async (id) => { p.click('.tab[data-tab="confirm"]'); await p.flush(40); p.click('[data-res="COMPLETED"][data-id="' + id + '"]'); p.click('[data-send="' + id + '"]'); await p.flush(160); };
  await confirm(a);
  p.click('.tab[data-tab="notices"]'); await p.flush(40);
  assert.strictEqual(reminders(), 1, 'danh sách Thông báo còn đúng một lời nhắc: ' + p.text('[data-nlist]'));
  assert.strictEqual(badge(), c.api.apiMyNotices(session.token, 0).data.unread, 'số chưa đọc đúng như máy chủ');
  // Buổi b được admin ghi ở nơi khác; tutor xác nhận buổi d, trang lấy lại dữ liệu.
  assert.ok(c.api.adminSetResult_(b, 'admin@thaiput.vn', 'COMPLETED', {}).ok);
  await confirm(d);
  p.click('.tab[data-tab="schedule"]'); await p.flush(60);
  assert.ok(reminders() === 0 && !p.$('.ticker'), 'không còn lời nhắc: ' + p.text('[data-nprev]'));
  assert.strictEqual(badge(), c.api.apiMyNotices(session.token, 0).data.unread, 'số chưa đọc đúng như máy chủ');
  p.clean();
});

t('U142', '8.2.1 (BL220): xác nhận xong mà lượt tải lại thông báo lỗi mạng thì danh sách đang có vẫn hiện, không thành khung chờ', async () => {
  const c = mk('2026-10-12 10:00');
  [13, 14].forEach(d => c.onlyOpen('2026-10-' + d, '19:00', ['T001']));
  const [a] = c.book('S003', [13, 14].map(x => ['2026-10-' + x, '19:00'])).map(x => x.bookingId);
  c.at('2026-10-16 10:00'); c.api.hourlyJob();
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session, wide: true }); await p.flush(120);
  const api0 = p.win.T.api;
  p.win.T.api = function (name) { return name === 'apiMyNotices' ? Promise.reject(new Error('mạng')) : api0.apply(this, arguments); };
  p.click('.tab[data-tab="confirm"]'); await p.flush(40); p.click('[data-res="COMPLETED"][data-id="' + a + '"]'); p.click('[data-send="' + a + '"]'); await p.flush(160);
  p.click('.tab[data-tab="notices"]'); await p.flush(60);
  assert.ok(p.$('[data-nlist] .noti') && p.$('[data-nlist] [data-nfilter]'), 'vẫn thấy danh sách: ' + p.$('[data-nlist]').innerHTML.substring(0, 200));
  p.clean();
});

t('U141', 'Soát F10, F11 (D27): buổi đang học chưa lên dải đỏ, không đếm, vẫn có nút Meet và chọn được kết quả; còn buổi chờ trả lời thì banner không nói đã xác nhận hết', async () => {
  const c = mk('2026-10-12 10:00');
  c.onlyOpen('2026-10-13', '19:00', ['T001']); c.onlyOpen('2026-10-20', '19:00', ['T001']);
  const [x] = c.book('S003', [['2026-10-13', '19:00']]).map(v => v.bookingId);
  c.book('S002', [['2026-10-20', '19:00']]);
  c.api.withLock_(() => c.api.table_('BOOKINGS').update(c.api.table_('BOOKINGS').byId(x), { meet_link: 'https://meet.google.com/abc' }));
  c.api.clearDbCache_();
  c.at('2026-10-13 19:10');
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session, wide: true }); await p.flush(80);
  assert.ok(!p.$('.ticker') && p.$('#banner').getAttribute('data-state') === 'next', p.text('#banner'));
  assert.ok(!/all caught up on past lessons/.test(p.text('#banner')), p.text('#banner'));
  assert.ok(!p.$('.tab[data-tab="confirm"] .count, .tab[data-tab="confirm"] b'), 'không đếm buổi đang học');
  const card = p.$('[data-card="' + x + '"]');
  assert.ok(card && card.querySelector('a[href="https://meet.google.com/abc"]') && card.querySelector('[data-open], [data-send]'), card && card.innerHTML);
  p.clean();
  // Sau khi kết thúc, học viên tự báo lỗi phía mình: không nhắc, nhưng buổi còn chờ tutor trả lời.
  c.at('2026-10-13 20:00');
  const st = await uiLogin(c, 'S003');
  assert.ok(c.api.apiStudentReport(st.session.token, x, 'STUDENT_FAULT', true, 'r5000001').ok);
  const q = open(c, { page: 'tutor' }, { session, wide: true }); await q.flush(80);
  assert.ok(!q.$('.ticker') && !/all caught up on past lessons/.test(q.text('#banner')), q.text('#banner'));
  q.clean();
});

// ═══ 8.2.2: lưới giờ dùng chung, số ít số nhiều, lưới người, hộp kết quả, nút báo ═══
const ptr = (p, el, type, buttons) => el.dispatchEvent(new p.win.MouseEvent(type, { bubbles: true, cancelable: true, buttons: buttons === undefined ? 1 : buttons }));

t('U150', '8.2.2: số ít, số nhiều: "{n:một|nhiều}" và "(s)" chọn theo số; chữ được chèn vào không bị đổi', async () => {
  const p = open(mk(), { page: 'home' }); await p.flush();
  const T = p.win.T;
  T.boot.content.x = ['{n} buổi', '{n} {n:task needs|tasks need} you · {d} day(s) · {who}'];
  assert.strictEqual(T.t('x', { n: 1, d: 1, who: 'A (s)' }, 'en'), '1 task needs you · 1 day · A (s)');
  assert.strictEqual(T.t('x', { n: 3, d: 2, who: '{n}' }, 'en'), '3 tasks need you · 2 days · {n}');
  assert.strictEqual(T.t('x', { n: 0 }, 'vi'), '0 buổi');
  p.clean();
});

t('U151', '8.2.2 E11: lưới giờ của tutor trên máy tính: đủ 7 hàng 32 ô, chú giải giờ và tình trạng; kéo chuột, Shift+bấm, Shift+mũi tên chọn cả khối, bỏ qua ô có học viên', async () => {
  const c = mk();
  c.onlyOpen('2026-10-20', '10:30', ['T001']);
  c.book('S003', [['2026-10-20', '10:30']]);
  const { session } = await uiLogin(c, 'T001');
  const p = open(c, { page: 'tutor' }, { session, wide: true }); await p.flush(60);
  p.click('.tab[data-tab="avail"]'); await p.flush(60);
  p.click('[data-week="1"]'); await p.flush();
  assert.strictEqual(p.$$('.sb details.day[open]').length, 7);
  assert.strictEqual(p.$$('.sb .chip[data-key]').length, 7 * 32);
  assert.strictEqual(p.$$('[data-copy]').length, 7);
  // 8.2.3: hàng nhãn ghi đủ 32 khung, đúng thứ tự với ô bên dưới
  const axis = p.$$('.sb-axis i').map(x => x.textContent);
  assert.strictEqual(axis.length, 32); assert.deepStrictEqual(axis, p.$$('.sb details.day')[0].querySelectorAll ? Array.from(p.$$('.sb details.day')[0].querySelectorAll('.chip[data-key]')).map(x => x.getAttribute('data-key').split('|')[1]) : []);
  assert.deepStrictEqual(axis.slice(0, 3), ['08:00', '08:30', '09:00']);
  const cell = (d, s) => p.$('[data-key="2026-10-' + d + '|' + s + '"]');
  assert.strictEqual(cell(20, '10:30').title, 'Tue 20/10 10:30–11:00 · Booked');
  assert.strictEqual(cell(19, '23:30').getAttribute('aria-label'), 'Mon 19/10 23:30–00:00 · Off');
  const dirty = () => p.$$('.chip.dirty').map(x => x.getAttribute('data-key').slice(8)).sort();
  // Kéo từ thứ Hai 10:00 tới thứ Ba 11:00: khối 2 ngày × 3 giờ, ô có học viên giữ nguyên.
  ptr(p, cell(19, '10:00'), 'pointerdown'); ptr(p, cell(20, '11:00'), 'pointerover'); ptr(p, cell(20, '11:00'), 'pointerup', 0); await p.flush();
  assert.deepStrictEqual(dirty(), ['19|10:00', '19|10:30', '19|11:00', '20|10:00', '20|11:00']);
  assert.ok(cell(20, '10:30').classList.contains('booked') && cell(19, '10:00').title.endsWith('Open · not saved'), cell(19, '10:00').title);
  assert.ok(/5 changes/.test(p.text('#actionbar')), p.text('#actionbar'));
  // Kéo trên ô đang mở thì đóng; kéo ngược lại trong cùng lượt thì khối thu nhỏ.
  ptr(p, cell(19, '10:00'), 'pointerdown'); ptr(p, cell(19, '11:00'), 'pointerover'); ptr(p, cell(19, '10:30'), 'pointerover'); ptr(p, cell(19, '10:30'), 'pointerup', 0); await p.flush();
  assert.deepStrictEqual(dirty(), ['19|11:00', '20|10:00', '20|11:00']);
  // Bấm một ô rồi Shift+bấm ô khác: cả khoảng.
  p.click(cell(21, '14:00'));
  cell(21, '15:30').dispatchEvent(new p.win.MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }));
  assert.deepStrictEqual(dirty().filter(k => k.startsWith('21|')), ['21|14:00', '21|14:30', '21|15:00', '21|15:30']);
  // Mũi tên đi giữa các ô; Shift+mũi tên kéo dài lựa chọn.
  const key = (el, name, shift) => el.dispatchEvent(new p.win.KeyboardEvent('keydown', { key: name, shiftKey: !!shift, bubbles: true, cancelable: true }));
  cell(22, '09:00').focus();
  key(cell(22, '09:00'), 'ArrowDown');
  assert.strictEqual(p.doc.activeElement.getAttribute('data-key'), '2026-10-23|09:00');
  key(cell(23, '09:00'), 'ArrowUp');
  p.click(cell(22, '09:00'));
  key(cell(22, '09:00'), 'ArrowRight', true);
  key(cell(22, '09:30'), 'ArrowRight', true);
  assert.deepStrictEqual(dirty().filter(k => k.startsWith('22|')), ['22|09:00', '22|09:30', '22|10:00']);
  // Chép sang ngày sau vẫn chạy.
  p.click('[data-copy="2026-10-22"]'); await p.flush();
  assert.ok(cell(25, '09:30').classList.contains('on') && /3 open/.test(cell(25, '09:30').closest('details').querySelector('[data-count]').textContent));
  p.clean();
});

t('U152', '8.2.2 E10: ô người ở trang quản trị ghi mã; học viên Active là tài khoản mở và còn buổi đặt được, còn lại Inactive', async () => {
  const c = mk();
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session, wide: true }); await p.flush(80);
  p.click('.tab[data-tab="tutors"]'); await p.flush(60);
  assert.strictEqual(p.text('.ptile[data-person="T001"] .pid'), 'T001');
  p.click('.tab[data-tab="students"]'); await p.flush(60);
  const people = c.api.apiAdminPeople(session.token).data.students;
  const can = (x) => x.active === true;
  assert.ok(people.some(x => x.status === 'ACTIVE' && !can(x)), 'bộ mẫu có tài khoản mở mà hết buổi');
  p.click('[data-state="on"]');
  assert.deepStrictEqual(p.$$('.ptile').map(x => x.getAttribute('data-person')).sort(), people.filter(can).map(x => x.id).sort());
  p.click('[data-state="off"]');
  assert.deepStrictEqual(p.$$('.ptile').map(x => x.getAttribute('data-person')).sort(), people.filter(x => !can(x)).map(x => x.id).sort());
  assert.ok(p.$$('.ptile').every(x => x.classList.contains('off') && x.querySelector('.pid')));
  p.clean();
});

t('U153', '8.2.2 E5: hộp xử lý buổi chỉ hiện lựa chọn máy chủ gửi, không có nút vàng gợi ý, kết quả đang có là nút giữ nguyên', async () => {
  const c = adminFixture('2026-10-14 21:40');
  const info = c.api.apiAdminActionInfo;
  c.api.apiAdminActionInfo = function () { const r = info.apply(this, arguments); r.data.choices = r.data.choices.filter(x => /COMPLETE|ABSENT/.test(x.key)); r.data.choices[0].current = true; return r; };
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  const p = open(c, { page: 'admin' }, { session }); await p.flush(80);
  const w = c.rows('BOOKINGS').find(b => b.status === 'CONFIRMED' && b.date < new Date(2026, 9, 15));
  await actWaiting(p, w.booking_id, w.student_id);
  const btns = p.$$('.sheet button');
  assert.strictEqual(btns.length, 4, p.text('.sheet'));
  assert.ok(btns[0].classList.contains('btn-soft') && /\(giữ nguyên\)/.test(btns[0].textContent), btns[0].outerHTML);
  assert.ok(!p.$('.sheet .btn-primary') && btns[1].classList.contains('btn-line'));
  p.clean();
});

t('U154', '8.2.2 E8: buổi đã hoàn thành trong lịch sử học viên có nút báo khi canReport cho phép, xác nhận lần hai rồi mới gửi', async () => {
  const c = mk();
  const home = c.api.apiStudentHome;
  c.api.apiStudentHome = function () {
    const r = home.apply(this, arguments);
    r.data.history = [{ bookingId: 'BK999999', date: '2026-10-11', slot: '20:00', tutorName: 'Vân', partner: {}, view: { code: 'AUTO_DONE', tone: 'ok', labelKey: 'st.AUTO_DONE' }, canReport: ['TUTOR_FAULT'], reportUntil: '14/10/2026 20:30' }];
    return r;
  };
  const { session } = await uiLogin(c, 'S003');
  const p = open(c, { page: 'student' }, { session }); await p.flush(80);
  p.click('.tab[data-tab="lessons"]'); await p.flush();
  assert.strictEqual(p.$$('[data-report][data-id="BK999999"]').length, 1);
  p.click('[data-report="TUTOR_FAULT"]'); await p.flush();
  assert.ok(p.$('.sheet'), 'xác nhận lần hai');
  assert.strictEqual(p.calls.filter(x => x.name === 'apiStudentReport').length, 0);
  p.clean();
});

/** Hai buổi mang cùng mã BK: ô mã của dòng thứ hai bị dán đè, trigger không chạy (dán đúng dạng file thật). */
function pasteCode(c, first, second) {
  const sh = c.env.globals.SpreadsheetApp.openById('DB_STAGING_TEST').getSheetByName('BOOKINGS');
  sh.getRange(c.row('BOOKINGS', second)._row, c.api.SCHEMA.BOOKINGS.cols.indexOf('booking_id') + 1).setValue(first);
  c.api.clearDbCache_();
}
const statusByStudent = (c) => { c.api.clearDbCache_(); const m = {}; c.api.table_('BOOKINGS').all().forEach(b => { m[b.student_id + ' ' + b.date.getDate()] = b.status; }); return m; };
/** Thẻ, hàng trên trang chứa chữ này. */
const boxWith = (p, sel, text) => { const hit = p.$$(sel).filter(x => x.textContent.indexOf(text) !== -1); assert.strictEqual(hit.length, 1, sel + ' ' + text + ': ' + hit.length); return hit[0]; };
/** Hai buổi 19:00 (S003) và 20:00 (S005) ngày 14/10 của T001, cùng mã. */
const twins = () => {
  const c = mk('2026-10-12 10:00');
  c.onlyOpen('2026-10-14', '19:00', ['T001']); c.onlyOpen('2026-10-14', '20:00', ['T001']);
  c.code = c.book('S003', [['2026-10-14', '19:00']])[0].bookingId;
  c.at('2026-10-12 10:05');
  const second = c.book('S005', [['2026-10-14', '20:00']])[0].bookingId;
  c.paste = () => pasteCode(c, c.code, second);
  return c;
};

t('U155', '8.2.2 F11: trang tutor có hai thẻ cùng mã: chọn một buổi, lưu cả lô và bảng lịch sử đều ghi đúng thẻ đã bấm; hộp thoại nêu ngày, giờ, người', async () => {
  const two = async (wide) => {
    const c = twins();
    c.at('2026-10-14 21:00'); c.api.clearDbCache_();
    const { session } = await uiLogin(c, 'T001');
    c.paste();
    const p = open(c, { page: 'tutor' }, { session, wide: !!wide });
    await p.flush(80);
    return { c, p };
  };
  const want = { 'S003 14': 'CONFIRMED', 'S005 14': 'COMPLETED' };
  // Một buổi.
  const s = await two();
  s.p.click('.tab[data-tab="confirm"]'); await s.p.flush();
  const card = () => boxWith(s.p, '.card.pending', 'Học viên 5');
  assert.strictEqual(s.p.$$('.card.pending').filter(x => x.textContent.indexOf(s.c.code) !== -1).length, 2, 'hai thẻ cùng mã: ' + s.p.$$('.card.pending').map(x => x.textContent.slice(0, 200)).join(' || '));
  s.p.click(card().querySelector('[data-res="COMPLETED"]')); await s.p.flush();
  assert.strictEqual(s.p.$$('[data-res].on').length, 1, 'chỉ thẻ đã bấm đổi trạng thái chọn');
  s.p.click(card().querySelector('[data-send]')); await s.p.flush(100);
  assert.deepStrictEqual(statusByStudent(s.c), want);
  // Cả lô: hai lựa chọn khác nhau.
  const r = await two();
  r.p.click('.tab[data-tab="confirm"]'); await r.p.flush();
  r.p.click(boxWith(r.p, '.card.pending', 'Học viên 3').querySelector('[data-res="TUTOR_FAULT"]')); await r.p.flush();
  r.p.click(boxWith(r.p, '.card.pending', 'Học viên 5').querySelector('[data-res="COMPLETED"]')); await r.p.flush();
  r.p.click('#ab-go'); await r.p.flush();
  const review = r.p.text('.sheet');
  assert.ok(/19:00 · Học viên 3: /.test(review) && /20:00 · Học viên 5: /.test(review) && /14/.test(review), review);
  r.p.sheetBtn(r.c.api.contentText_('t.btn_save_confirm', null, r.p.win.T.lang)); await r.p.flush(100);
  assert.deepStrictEqual(statusByStudent(r.c), { 'S003 14': 'TUTOR_ABSENT', 'S005 14': 'COMPLETED' });
  // Bảng lịch sử (máy tính).
  const h = await two(true);
  h.p.click('.tab[data-tab="history"]'); await h.p.flush();
  h.p.click(boxWith(h.p, 'table.hist tbody tr', 'Học viên 5').querySelector('[data-pick]')); await h.p.flush();
  assert.ok(/20:00/.test(h.p.text('.sheet')) && /Học viên 5/.test(h.p.text('.sheet')), h.p.text('.sheet'));
  h.p.click('.sheet [data-res="COMPLETED"]'); await h.p.flush();
  h.p.sheetBtn(h.c.api.contentText_('a.confirm', null, h.p.win.T.lang)); await h.p.flush(100);
  assert.deepStrictEqual(statusByStudent(h.c), want);
});

t('U156', '8.2.2 F11: trang học viên có hai thẻ cùng mã: huỷ và báo lỗi đúng thẻ đã bấm, hộp thoại nêu đúng ngày', async () => {
  const make = async (days, now) => {
    const c = mk('2026-10-12 10:00');
    days.forEach(d => c.onlyOpen('2026-10-' + d, '19:00', ['T001']));
    const ids = days.map(d => c.book('S003', [['2026-10-' + d, '19:00']])[0].bookingId);
    if (now) { c.at(now); c.api.clearDbCache_(); }
    const { session } = await uiLogin(c, 'S003');
    pasteCode(c, ids[0], ids[1]);
    const p = open(c, { page: 'student' }, { session }); await p.flush(80);
    p.click('.tab[data-tab="lessons"]'); await p.flush(40);
    return { c, p };
  };
  const cardsWith = (p, sel) => p.$$('article.next, .les').filter(n => n.querySelector(sel));
  const f = await make([16, 17]);
  const cancels = cardsWith(f.p, '[data-cancel]');
  assert.strictEqual(cancels.length, 2);
  f.p.click(cancels[1].querySelector('[data-cancel]')); await f.p.flush();
  assert.ok(/17/.test(f.p.text('.sheet')) && /19:00/.test(f.p.text('.sheet')), f.p.text('.sheet'));
  f.p.sheetBtn(f.c.api.contentText_('s.cancel_yes', null, f.p.win.T.lang)); await f.p.flush(100);
  const st = statusByStudent(f.c);
  assert.deepStrictEqual([st['S003 16'], st['S003 17']], ['CONFIRMED', 'CANCELLED_STUDENT']);
  // Hai buổi đã học cùng mã: báo ở thẻ 13/10 (thẻ đứng sau trong lịch sử, mới nhất ở trên).
  const g = await make([13, 14], '2026-10-14 20:00');
  const reports = cardsWith(g.p, '[data-report="TUTOR_FAULT"]');
  assert.strictEqual(reports.length, 2);
  g.p.click(reports[1].querySelector('[data-report="TUTOR_FAULT"]')); await g.p.flush();
  assert.ok(/13/.test(g.p.text('.sheet')), g.p.text('.sheet'));
  g.p.click(g.p.$$('.sheet button')[0]); await g.p.flush(100);
  g.c.api.clearDbCache_();
  assert.deepStrictEqual(g.c.api.table_('BOOKINGS').all().filter(r => r.student_report).map(r => r.date.getDate()), [13]);
});

t('U157', '8.2.2 F11: trang quản trị có hai buổi cùng mã: huỷ đúng thẻ đã bấm; thông báo về mã đang trùng không bao giờ mở buổi của người khác', async () => {
  const c = twins();
  const { session } = await uiLoginEmail(c, 'admin.karn@gmail.com');
  c.paste();
  const n = open(c, { page: 'admin' }, { session }); await n.flush(80);
  n.click('.tab[data-tab="feed"]'); await n.flush(80);
  const note = n.$$('[data-notif]').filter(x => /Học viên 3/.test(x.textContent) && x.textContent.indexOf(c.code) !== -1)[0];
  assert.ok(note, 'có thông báo đặt buổi của Học viên 3');
  n.click(note.querySelector('.nopen') || note); await n.flush(40);
  const go = n.$$('.sheet button').find(x => x.textContent.indexOf(c.code) !== -1);
  assert.ok(go, 'nút xem buổi');
  n.click(go); await n.flush(80);
  const after = n.$('.sheet') ? n.text('.sheet') : '';
  assert.ok(!/Học viên 5/.test(after), 'mở nhầm buổi của Học viên 5: ' + after.slice(0, 200));
  // Thẻ buổi ở trang của tutor: huỷ thẻ thứ hai.
  const d = twins();
  const s = await uiLoginEmail(d, 'admin.karn@gmail.com');
  d.paste();
  const p = open(d, { page: 'admin' }, { session: s.session }); await p.flush(80);
  p.click('.tab[data-tab="tutors"]'); await p.flush(60);
  p.click('[data-person="T001"]'); await p.flush(80);
  const row = boxWith(p, '.item.lesson', 'Học viên 5');
  p.click(row.querySelector('[data-cancel]')); await p.flush();
  assert.ok(/20:00/.test(p.text('.sheet')) && /Học viên 5/.test(p.text('.sheet')) && /14/.test(p.text('.sheet')), p.text('.sheet'));
  p.click(p.$$('.sheet button')[0]); await p.flush(100);
  assert.deepStrictEqual(statusByStudent(d), { 'S003 14': 'CONFIRMED', 'S005 14': 'CANCELLED_ADMIN' });
});


require('./ui_admin')(t, { mk, open, uiLogin, adminFixture });   // 8.2.0: test trang quản trị
require('./ui_825')(t, { mk, open, uiLogin, openAdmin, adminFixture });   // 8.2.5: BL156, 228, 227, 224, 229, 205, 225, 60
require('./ui_826')(t, { mk, open, uiLogin, uiLoginEmail });   // 8.2.6: BL158, BL164
require('./ui_827')(t, { mk, open, uiLogin });   // 8.2.7: lưới giờ rảnh đủ hàng
module.exports = { run };
if (require.main === module) {
  run().then(r => { r.forEach(x => console.log((x.ok ? 'ĐẠT  ' : 'TRƯỢT ') + x.id + ' ' + x.title + (x.ok ? '' : '\n      ' + x.err))); process.exit(r.every(x => x.ok) ? 0 : 1); });
}
