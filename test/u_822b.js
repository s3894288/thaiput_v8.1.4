/**
 * u_822b.js · Test các lỗi F1, F2, F9 (E16) của bản soát 8.2.2 (I464 trở đi). Được u_822.js gọi.
 */
'use strict';
const assert = require('assert');
const { mk, K, EMAIL } = require('./scenarios');

module.exports = (t, h) => {
  const { login, cellOf, sheetOf, edit, paste, legacy, incident, done } = h;
  const admin = (api) => login(api, 'A01');
  const status = (c) => { c.api.clearDbCache_(); return c.api.table_('BOOKINGS').all().map(b => [b.student_id, b.date.getDate(), b.slot, b.status].join(' ')).sort(); };
  /** Số thư về buổi gửi người dùng (thư Khẩn báo tách mã cho admin không tính). */
  const mails = (c) => c.env.state.mails.filter(m => /@student\.test|@tutor\.test|@gmail/.test(m.to)).length;
  /** Buổi của học viên như trang người của admin đang hiện (mã kèm dấu dòng). */
  const shown = (s, sid, token) => s.api.apiAdminPerson(token, sid).data.upcoming[0];
  const code = (key) => key.split('~')[0];

  t('I464', '8.2.2 F1: admin web huỷ khi hai dòng đang trùng mã: chỉ đúng buổi trang đang hiện; gọi không có dấu dòng thì từ chối, không ghi, không thư', () => {
    const s = incident('legacy'), { c, api } = s, tk = admin(api), view = shown(s, 'S005', tk);
    assert.strictEqual(view.id, s.first, 'trang của S005 hiện mã đang trùng');
    const n0 = mails(c), before = status(c);
    const bare = api.apiAdminCancel(tk, s.first, '', 'rid_464_0001');
    assert.ok(!bare.ok && bare.reason === 'STALE' && bare.msg.vi && bare.msg.en, JSON.stringify(bare));
    assert.deepStrictEqual([status(c), mails(c)], [before, n0]);
    const s2 = incident('legacy'), tk2 = admin(s2.api), v2 = shown(s2, 'S005', tk2), m2 = mails(s2.c);
    const r = s2.api.apiAdminCancel(tk2, v2.key, '', 'rid_464_0002');
    assert.ok(r.ok, JSON.stringify(r));
    assert.deepStrictEqual(status(s2.c), ['S003 14 19:00 CONFIRMED', 'S005 14 20:00 CANCELLED_ADMIN']);
    const to = s2.c.env.state.mails.slice(m2).map(m => m.to);
    assert.ok(to.indexOf('s005@student.test') !== -1 && to.indexOf('s003@student.test') === -1, to.join());
  });

  t('I465', '8.2.2 F1: trang admin cũ sau khi mã đã được tách: huỷ, mở hộp xử lý, mở chi tiết đều làm đúng buổi đã hiện hoặc từ chối; dòng đã bị sửa thì từ chối', () => {
    const open = () => {
      const s = incident('legacy'), tk = admin(s.api), v = shown(s, 'S005', tk);
      s.api.hourlyJob(); s.api.clearDbCache_();
      assert.strictEqual(s.c.row('BOOKINGS', code(v.key)).student_id, 'S003', 'mã trên trang cũ nay chỉ còn thuộc học viên khác');
      return { s, tk, v, m: mails(s.c) };
    };
    const a = open();
    ['apiAdminBooking', 'apiAdminActionInfo'].forEach(fn => {
      const bare = fn === 'apiAdminBooking' ? a.s.api[fn](a.tk, a.s.first) : a.s.api[fn](a.tk, 'booking', a.s.first);
      assert.ok(!bare.ok && bare.reason === 'STALE', fn + ' ' + JSON.stringify(bare).slice(0, 300));
      const good = fn === 'apiAdminBooking' ? a.s.api[fn](a.tk, a.v.key) : a.s.api[fn](a.tk, 'booking', a.v.key);
      assert.strictEqual(good.data.student.id, 'S005', fn);
    });
    assert.ok(!a.s.api.apiAdminCancel(a.tk, a.s.first, '', 'rid_465_0001').ok);
    assert.deepStrictEqual([status(a.s.c), mails(a.s.c)], [['S003 14 19:00 CONFIRMED', 'S005 14 20:00 CONFIRMED'], a.m]);
    assert.ok(a.s.api.apiAdminCancel(a.tk, a.v.key, '', 'rid_465_0002').ok);
    assert.deepStrictEqual(status(a.s.c), ['S003 14 19:00 CONFIRMED', 'S005 14 20:00 CANCELLED_ADMIN']);
    // Admin sửa giờ buổi trong Sheets sau khi trang đã tải: trang cũ không được huỷ.
    const b = open(), row = b.s.c.rows('BOOKINGS').find(x => x.student_id === 'S005');
    cellOf(b.s.c, 'BOOKINGS', row._row, 'slot').setValue('21:00'); b.s.api.clearDbCache_();
    const r = b.s.api.apiAdminCancel(b.tk, b.v.key, '', 'rid_465_0003');
    assert.ok(!r.ok && r.reason === 'STALE', JSON.stringify(r));
    assert.ok(b.s.c.rows('BOOKINGS').every(x => x.status === 'CONFIRMED'));
  });

  t('I466', '8.2.2 F1: học viên huỷ, báo lỗi và tutor ghi kết quả bằng trang cũ: theo đúng buổi đã hiện kể cả khi mã đó nay là buổi khác của chính mình; không khớp thì từ chối có giải thích', () => {
    const two = () => {
      const c = mk('2026-10-12 10:00');
      [14, 15].forEach(d => c.onlyOpen(K(d, 10), '19:00', ['T001']));
      c.ids = c.book('S003', [14, 15].map(d => [K(d, 10), '19:00'])).map(x => x.bookingId);
      c.st = login(c.api, 'S003');
      const view = c.api.apiStudentHome(c.st).data.upcoming;
      c.keys = c.ids.map(id => view.find(l => l.bookingId === id).key);
      return c;
    };
    // Mã trên trang (buổi 15/10) nay là mã của buổi 14/10: dấu dòng vẫn chỉ đúng buổi 15/10.
    const swapped = (c) => c.ids[0] + '~' + c.keys[1].split('~')[1];
    const a = two();
    assert.ok(a.api.apiStudentCancel(a.st, swapped(a), 'rid_466_0001').ok);
    assert.deepStrictEqual(status(a), ['S003 14 19:00 CONFIRMED', 'S003 15 19:00 CANCELLED_STUDENT']);
    const b = two();
    b.at('2026-10-15 20:30');
    const tt = login(b.api, 'T001'), sk = swapped(b);
    const res = b.api.apiTutorSubmitResults(tt, [{ bookingId: sk, result: 'COMPLETED', confirm: true }], 'rid_466_0002');
    assert.deepStrictEqual([res.data.saved, res.data.items[0].bookingId], [1, b.ids[0]]);
    assert.ok(b.api.apiStudentReport(login(b.api, 'S003'), sk, 'TUTOR_FAULT', true, 'rid_466_0003').ok);
    assert.deepStrictEqual(b.rows('BOOKINGS').map(x => [x.status === 'COMPLETED', x.student_report || '']), [[false, ''], [true, 'TUTOR_FAULT']]);
    // Trang tutor gửi đúng dấu dòng.
    assert.ok(b.api.apiTutorHome(tt).data.schedule.toConfirm.every(l => l.key && l.key.indexOf(l.bookingId + '~') === 0));
    // Dòng không còn khớp (ngày đã sửa trong Sheets): từ chối, có câu hai thứ tiếng.
    const d = two();
    cellOf(d, 'BOOKINGS', d.row('BOOKINGS', d.ids[1])._row, 'slot').setValue('20:00'); d.api.clearDbCache_();
    const r = d.api.apiStudentCancel(d.st, d.keys[1], 'rid_466_0004');
    assert.ok(!r.ok && r.reason === 'STALE_PAGE' && /out of date/.test(r.msg.en) && r.msg.vi, JSON.stringify(r));
    assert.ok(d.rows('BOOKINGS').every(x => x.status === 'CONFIRMED'));
  });

  /** USERS: ghi thẳng mã vào ô (như file bản cũ: không trigger, không bản sao mã). */
  const setCode = (c, row, id) => { cellOf(c, 'USERS', row, 'user_id').setValue(id); c.api.clearDbCache_(); };
  const userRow = (c, email) => { c.api.clearDbCache_(); return c.api.table_('USERS').all().find(u => u.email === email); };
  const urgent = (c) => c.rows('NOTIFICATIONS').filter(n => n.event === 'ID_DUPLICATE');

  t('I467', '8.2.2 F1: admin web đặt thay, mở giờ, thoát thiết bị bằng trang người đã cũ sau khi USERS đổi mã: theo đúng người trang đang hiện', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    const tk = admin(api), p = api.apiAdminPerson(tk, 'T002').data, mail = p.email;
    // Người khác được gõ trùng T002 rồi mã tách ra: T002 nay có thể là người khác, hay người này mang mã mới.
    const other = userRow(c, userRow(c, mail).email)._row;
    setCode(c, other, 'T009');
    const wrong = c.rows('USERS').find(u => u.role === 'TUTOR' && u.email !== mail);
    setCode(c, wrong._row, 'T002');
    const r = api.apiAdminSetTutorSlots(tk, p.key, [{ date: K(20, 10), slot: '19:00', open: true }], 'rid_467_0001');
    assert.ok(r.ok, JSON.stringify(r));
    assert.ok(c.rows('AVAILABILITY').some(a => a.tutor_id === 'T009' && a.date.getDate() === 20 && a.status === 'OPEN'), 'mở giờ cho đúng người');
    assert.ok(!c.rows('AVAILABILITY').some(a => a.tutor_id === 'T002' && a.date.getDate() === 20 && a.status === 'OPEN'));
    const out = api.apiAdminLogoutUser(tk, 'T777~' + p.key.split('~')[1].split('').reverse().join(''));
    assert.ok(!out.ok && out.reason === 'STALE_PAGE', JSON.stringify(out));
    // Đặt thay: học viên và tutor được chọn đều theo dấu dòng.
    const s = api.apiAdminPerson(tk, 'S003').data;
    const swapped = 'S005~' + s.key.split('~')[1];
    assert.ok(api.apiAdminBook(tk, swapped, [{ date: K(20, 10), slot: '19:00', tutorId: p.key }], 'rid_467_0002').data[0].ok);
    const made = c.rows('BOOKINGS').filter(b => b.date.getDate() === 20)[0];
    assert.deepStrictEqual([made.student_id, made.tutor_id], ['S003', 'T009']);
  });

  t('I468', '8.2.2 F9, E16: USERS trùng mã từ trước: dòng được dữ liệu trỏ tới giữ mã; không chứng minh được thì không đổi, báo Khẩn một lần, chặn thao tác; admin gõ mã để sửa thì được nhận', () => {
    // a) Dòng sau mới là người có buổi (bản cũ cho dòng trên giữ mã).
    const make = (proof) => {
      const c = mk('2026-10-12 10:00');
      c.onlyOpen(K(14, 10), '19:00', ['T002']);
      c.id = c.book('S003', [[K(14, 10), '19:00']])[0].bookingId;
      c.real = c.row('USERS', 'T002'); c.fake = c.row('USERS', 'T001');
      if (proof) { c.at('2026-10-14 20:30'); assert.ok(c.api.apiTutorSubmitResult(login(c.api, 'T002'), c.id, 'COMPLETED', false, 'rid_468_0001').ok); }
      else c.api.withLock_(() => { ['ACTIVITY_LOG', 'MAIL_LOG'].forEach(tab => { const tb = c.api.table_(tab); tb.all().forEach(x => tb.update(x, tab === 'MAIL_LOG' ? { to: 'x@x.test' } : { actor: 'SYSTEM' })); }); });
      legacy(c);
      c.tokReal = login(c.api, 'T002');
      setCode(c, c.fake._row, 'T002');
      return c;
    };
    const a = make(true);
    a.api.hourlyJob(); a.api.clearDbCache_();
    assert.deepStrictEqual([userRow(a, a.real.email).user_id, userRow(a, a.fake.email).user_id !== 'T002'], ['T002', true], 'người có dữ liệu giữ mã');
    assert.strictEqual(a.api.apiTutorHome(a.tokReal).ok, false, 'phiên mang mã từng trùng bị huỷ');
    // b) Không chứng minh được.
    const b = make(false);
    b.api.hourlyJob(); b.api.hourlyJob(); b.api.clearDbCache_();
    assert.deepStrictEqual([userRow(b, b.real.email).user_id, userRow(b, b.fake.email).user_id], ['T002', 'T002']);
    assert.strictEqual(urgent(b).length, 1, 'một thông báo');
    assert.ok(/user_id/.test(urgent(b)[0].message) && urgent(b)[0].level === 'CRITICAL', urgent(b)[0].message);
    const blocked = b.api.apiTutorHome(b.tokReal);
    assert.ok(!blocked.ok && blocked.reason === 'DUPLICATE_ACCOUNT' && blocked.msg.en && blocked.msg.vi, JSON.stringify(blocked));
    assert.ok(b.api.userById_('T002'), 'đọc vẫn được, job không gãy');
    const next = urgent(b)[0].message.match(/ví dụ (T\d+)/)[1], cell = cellOf(b, 'USERS', b.fake._row, 'user_id');
    cell.setValue(next);
    assert.ok(edit(b, cell, { value: next, oldValue: 'T002' }).ok);
    assert.deepStrictEqual([userRow(b, b.fake.email).user_id, userRow(b, b.real.email).user_id], [next, 'T002']);
    b.api.hourlyJob();
    assert.ok(b.api.apiTutorHome(login(b.api, 'T002')).ok);
    // c) F9: dòng đã bị đổi nhầm thành T005 trong khi buổi vẫn ghi T002: gõ lại T002 được nhận.
    const x = make(true);
    setCode(x, x.fake._row, x.fake.user_id);
    setCode(x, x.real._row, 'T005');
    x.api.hourlyJob(); x.api.clearDbCache_();
    const c2 = cellOf(x, 'USERS', x.real._row, 'user_id');
    c2.setValue('T002');
    const res = edit(x, c2, { value: 'T002', oldValue: 'T005' });
    assert.ok(res.ok, JSON.stringify(res));
    x.api.hourlyJob(); x.api.clearDbCache_();
    assert.strictEqual(userRow(x, x.real.email).user_id, 'T002');
    // Mã không ai trỏ tới và không trùng thì vẫn bị trả lại như trước.
    c2.setValue('T088');
    assert.ok(!edit(x, c2, { value: 'T088', oldValue: 'T002' }).ok);
    assert.strictEqual(userRow(x, x.real.email).user_id, 'T002');
  });

  // ── F2: chỉ dấu vết của việc chép mới là bản chép ──
  const events = (c) => Object.keys(c.env.state.events).filter(k => c.env.state.events[k].status !== 'cancelled');
  const col = (c, tab, name) => c.api.SCHEMA[tab].cols.indexOf(name) + 1;
  /** Ba buổi 14, 15, 16/10 của S003 (một lượt đặt hoặc từng lượt). */
  const three = (oneRequest) => {
    const c = mk('2026-10-12 10:00');
    [14, 15, 16].forEach(d => c.onlyOpen(K(d, 10), '19:00', ['T001', 'T002']));
    const reqs = [14, 15, 16].map(d => [K(d, 10), '19:00']);
    if (oneRequest) c.api.bookSessionsFor_('S003', reqs.map(x => ({ date: x[0], slot: x[1] })), EMAIL.S003, { requestId: 'req_f2_000001' });
    else reqs.forEach((x, i) => { c.at('2026-10-12 10:0' + (i + 1)); c.api.bookSessionsFor_('S003', [{ date: x[0], slot: x[1] }], EMAIL.S003, { requestId: 'req_f2_00000' + i }); });
    c.api.clearDbCache_();
    c.lessons = c.rows('BOOKINGS').slice().sort((a, b) => a.date - b.date);
    assert.strictEqual(new Set(c.lessons.map(b => b.request_id)).size, oneRequest ? 1 : 3);
    assert.ok(c.lessons.every(b => b.event_id), 'các buổi có sự kiện lịch');
    return c;
  };

  t('I469', '8.2.2 F2: dán, kéo ô mã đè lên buổi thật (một hay hai lượt đặt, số còn trống hay đã cấp lại, đã đổi tutor hay chưa, kéo một ô hay nhiều ô): buổi giữ sự kiện, link Meet, nhật ký, không bị coi là bản chép', () => {
    let cases = 0;
    [true, false].forEach(oneRequest => [true, false].forEach(taken => [true, false].forEach(changed => ['one', 'rows', 'cols'].forEach(drag => {
      const label = JSON.stringify({ oneRequest, taken, changed, drag }), c = three(oneRequest), { api } = c;
      const [first, second, third] = c.lessons.map(b => b.booking_id);
      if (changed) {
        const cell = cellOf(c, 'BOOKINGS', c.row('BOOKINGS', second)._row, 'admin_action');
        cell.setValue('Đổi tutor'); api.clearDbCache_(); assert.ok(edit(c, cell, { value: 'Đổi tutor' }).ok, label);
      }
      const before = [second, third].map(id => c.row('BOOKINGS', id));
      const src = c.row('BOOKINGS', first);
      if (taken) legacy(c);
      const hit = drag === 'rows' ? before : before.slice(0, 1);
      hit.forEach(b => {
        paste(c, 'BOOKINGS', b._row, 'booking_id', first, false);
        if (drag === 'cols') ['student_id', 'sp_id'].forEach(n => paste(c, 'BOOKINGS', b._row, n, src[n], false));
      });
      let other = '';
      if (taken) {
        c.at('2026-10-13 09:00'); c.onlyOpen(K(19, 10), '19:00', ['T004']);
        other = c.book('S007', [[K(19, 10), '19:00']])[0].bookingId;
      }
      const live = events(c).length;
      api.hourlyJob(); api.clearDbCache_(); api.calendarJob(); api.clearDbCache_();
      assert.strictEqual(events(c).length, live, label + ': không thêm, không mất sự kiện');
      hit.forEach(was => {
        const now = c.rows('BOOKINGS').find(x => x._row === was._row);
        assert.deepStrictEqual([now.status, now.tutor_id, now.event_id, now.meet_link, now.date.getDate()],
          ['CONFIRMED', was.tutor_id, was.event_id, was.meet_link, was.date.getDate()], label);
        assert.ok(now.booking_id !== first, label);
        if (!taken) assert.strictEqual(now.booking_id, was.booking_id, label + ': số còn trống thì trả lại');
        const acts = c.rows('ACTIVITY_LOG').filter(l => String(l.entity_id) === now.booking_id).map(l => l.action);
        assert.ok(acts.indexOf('BOOKED') !== -1, label + ': nhật ký đặt đi theo dòng ' + was.booking_id + '>' + now.booking_id + ' ' + JSON.stringify(c.rows('ACTIVITY_LOG').filter(l => /BOOKED|ID_REPAIRED|REASSIGNED/.test(l.action)).map(l => [l.action, l.entity_id])));
        if (changed && was.booking_id === second) assert.ok(acts.indexOf('REASSIGNED') !== -1, label + ': nhật ký đổi tutor đi theo dòng ' + acts);
      });
      if (other) assert.strictEqual(c.row('BOOKINGS', other).student_id, 'S007', label);
      assert.strictEqual(c.row('BOOKINGS', first).event_id, src.event_id, label);
      assert.ok(c.rows('NOTIFICATIONS').filter(n => n.event === 'ID_DUPLICATE').every(n => !/chép|removed/.test(n.message + n.message_en)), label + ': câu báo không nói đã gỡ sự kiện');
      cases++;
    }))));
    assert.strictEqual(cases, 24);
  });

  t('I470', '8.2.2 F2: chép cả dòng (nguyên hay đã đổi ngày, tutor, học viên; có hay chưa có sự kiện; lượt đặt nhiều ngày): vẫn nhận ra bản chép, các buổi thật nguyên', () => {
    [true, false].forEach(withEvent => [{}, { slot: '20:00' }, { tutor_id: 'T002' }, { student_id: 'S005' }].forEach(change => {
      const label = JSON.stringify({ withEvent, change }), c = three(true), { api } = c;
      const src = c.lessons[1];
      if (change.tutor_id) change = { tutor_id: src.tutor_id === 'T001' ? 'T002' : 'T001' };
      if (!withEvent) c.api.withLock_(() => { const tb = api.table_('BOOKINGS'); tb.update(tb.byId(src.booking_id), { event_id: '', meet_link: '' }); });
      const sh = sheetOf(c, 'BOOKINGS'), raw = c.env.state.spreadsheets.DB_STAGING_TEST.sheets.BOOKINGS.values, to = sh.getLastRow() + 1;
      api.clearDbCache_();
      const keep = c.rows('BOOKINGS').map(b => [b.booking_id, b.event_id, b.status, b.date.getDate(), b.slot]);
      sh.getRange(to, 1, 1, raw[0].length).setValues([raw[src._row - 1].slice()]);
      Object.keys(change).forEach(k => sh.getRange(to, col(c, 'BOOKINGS', k)).setValue(change[k]));
      api.clearDbCache_(); api.hourlyJob(); api.clearDbCache_();
      const rows = c.rows('BOOKINGS'), copy = rows.find(x => x._row === to);
      assert.deepStrictEqual(rows.filter(x => x._row !== to).map(b => [b.booking_id, b.event_id, b.status, b.date.getDate(), b.slot]), keep, label);
      assert.ok(copy.booking_id !== src.booking_id && !copy.request_id, label);
      if (Object.keys(change).length) assert.ok(copy.status === 'CONFIRMED' && (!copy.event_id || copy.event_id !== src.event_id), label + ': buổi khác, sự kiện riêng');
      else assert.strictEqual(copy.status, 'CANCELLED_ADMIN', label);
    }));
  });

  t('I472', '8.2.2 E17, F6: buổi tự hoàn thành: giữ nguyên thì câu trả lời và hộp xử lý nói tutor vẫn không lương; chọn Hoàn thành khi không còn xem xét phải xác nhận rồi mới tính lương', () => {
    const make = (dispute) => {
      const c = mk('2026-10-12 10:00');
      c.onlyOpen(K(13, 10), '19:00', ['T001']);
      c.id = c.book('S003', [[K(13, 10), '19:00']])[0].bookingId;
      c.at('2026-10-16 21:00'); c.api.hourlyJob(); c.at('2026-10-17 21:00'); c.api.hourlyJob();
      if (dispute) assert.ok(c.api.apiStudentReport(login(c.api, 'S003'), c.id, 'TUTOR_FAULT', true, 'rid_472_0001').ok);
      return c;
    };
    const pick = (c) => { const cell = cellOf(c, 'BOOKINGS', c.row('BOOKINGS', c.id)._row, 'admin_action'); cell.setValue('Hoàn thành'); return edit(c, cell, { value: 'Hoàn thành' }); };
    const units = (c) => c.api.payUnits_(c.row('BOOKINGS', c.id), c.api.cfgList_('PAYROLL_STATUSES'));
    // Trang quản trị: buổi đang xem xét, "giữ nguyên" nói rõ không lương.
    const w = make(true), info = w.api.apiAdminActionInfo(admin(w.api), 'booking', w.id).data, keep = info.choices.find(x => x.key === 'COMPLETE');
    assert.ok(keep.current && keep.unpaidKeep && !keep.out.paid, JSON.stringify(keep));
    // Sheets: giữ nguyên.
    const s = make(true), r = pick(s);
    assert.ok(r.ok && /KHÔNG có lương/.test(r.message) && /Hoàn thành/.test(r.message), JSON.stringify(r));
    assert.strictEqual(units(s), 0);
    // Chọn lại khi không còn xem xét: hỏi xác nhận, nêu tutor được lương; lần hai mới trả.
    const ask = pick(s);
    assert.ok(!ask.ok && ask.reason === 'NEED_CONFIRM', JSON.stringify(ask));
    assert.ok(/tutor ĐƯỢC tính lương/.test(s.row('BOOKINGS', s.id).admin_note), s.row('BOOKINGS', s.id).admin_note);
    assert.strictEqual(units(s), 0);
    assert.ok(pick(s).ok);
    assert.deepStrictEqual([s.row('BOOKINGS', s.id).status, units(s)], ['COMPLETED', 1]);
    // Buổi tự hoàn thành chưa ai báo: web cũng nói được lương lại và cần xác nhận.
    const p = make(false), tk = admin(p.api), i2 = p.api.apiAdminActionInfo(tk, 'booking', p.id).data, done2 = i2.choices.find(x => x.key === 'COMPLETE');
    assert.ok(done2.overwrite && done2.out.paid && !done2.out.wasPaid, JSON.stringify(done2));
    assert.strictEqual(p.api.apiAdminAct(tk, 'booking', i2.key, 'COMPLETE', '', i2.state, '', 'rid_472_0002').reason, 'NEED_CONFIRM');
    assert.strictEqual(units(p), 0);
  });

  t('I473', '8.2.2 F5, F7, F8, F10, sự kiện lịch: tên gói tiếng Anh dùng "package" (menu 1 đổi tên gốc cũ, giữ chữ admin sửa); câu hướng dẫn gọi đúng tên lựa chọn; bỏ chữ thừa; mô tả sự kiện hai thứ tiếng', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    api.withLock_(() => { const tb = api.table_('PACKAGES'); tb.update(tb.byId('PASS_1M'), { name: 'Gói 1 tháng', name_en: '1 month pass' }); tb.update(tb.byId('PASS_2W'), { name: 'Gói 2 tuần', name_en: 'My two weeks' }); });
    env.state.activeUserEmail = env.state.effectiveUserEmail = 'admin.karn@gmail.com';
    env.state.activeSpreadsheetId = 'DB_STAGING_TEST';
    api.setupFirstRun(); api.clearDbCache_();
    assert.deepStrictEqual(['PASS_1M', 'PASS_2W'].map(k => api.table_('PACKAGES').byId(k).name_en), ['1-month package', 'My two weeks']);
    assert.ok(!/\bpass\b/i.test(api.defaultPackages_().map(x => x[7]).join(' ') + api.sampleTplVars_('X').package_en));
    c.onlyOpen(K(14, 10), '19:00', ['T001']);
    c.book('S003', [[K(14, 10), '19:00']]);
    api.calendarJob();
    const desc = Object.keys(env.state.events).map(k => env.state.events[k].description).filter(x => x).join('\n');
    assert.ok(/1:1 speaking lesson/.test(desc) && /Buổi luyện nói 1:1/.test(desc) && /cancel until 15:00/i.test(desc), desc);
    ['ad.ch.TECH', 'ad.ch.MARK_DONE', 'ad.ch.FAULT_TUTOR', 'ad.ch.FAULT_STUDENT', 'ad.ch.FAULT_OBJECTIVE', 'ad.cq.tech_next', 'ad.slots_more', 'ad.slots_less']
      .forEach(k => assert.ok(!(k in api.DEFAULT_CONTENT_), k));
    const src = require('fs').readdirSync(__dirname + '/../src').filter(f => /\.gs$/.test(f)).map(f => require('fs').readFileSync(__dirname + '/../src/' + f, 'utf8')).join('\n');
    assert.ok(!/chọn "Tính lương buổi kỹ thuật"|chọn Vắng tutor\./.test(src), 'hướng dẫn còn tên lựa chọn cũ');
    assert.strictEqual(require('../package.json').version, api.APP.VERSION);
  });

  t('I474', '8.2.2 F1: đánh dấu đã đọc, menu và dropdown USERS theo mã: thông báo trùng mã chỉ đánh dấu đúng dòng đã hiện; mã tài khoản còn trùng thì menu và dropdown không làm gì', () => {
    const c = mk('2026-10-12 10:00'), { api, env } = c;
    const row = (id, event, at) => ({ notif_id: id, time: at, level: 'INFO', event, channel: 'LOG', message: event, message_en: event, read: false });
    c.putRows('NOTIFICATIONS', [row('N0000001', 'SYSTEM_ERROR', new Date(2026, 9, 12, 9)), row('N0000002', 'STUDENT_CANCELLED', new Date(2026, 9, 12, 9, 30))]);
    api.clearDbCache_();
    const tk = admin(api), shownItem = api.apiAdminNotifications(tk, {}).data.items.find(n => n.event === 'STUDENT_CANCELLED');
    const first = c.rows('NOTIFICATIONS').find(n => n.event === 'SYSTEM_ERROR')._row;
    cellOf(c, 'NOTIFICATIONS', first, 'notif_id').setValue('N0000002'); api.clearDbCache_();
    assert.ok(api.apiAdminMarkRead(tk, [shownItem.key]).ok);
    const read = c.rows('NOTIFICATIONS').filter(n => api.isRead_(n)).map(n => n.event);
    assert.deepStrictEqual(read, ['STUDENT_CANCELLED']);
    const gone = api.apiAdminMarkRead(tk, ['N0000001~zzz']);
    assert.ok(!gone.ok && gone.reason === 'STALE', JSON.stringify(gone));
    // Mã tutor còn trùng mà không chứng minh được.
    c.onlyOpen(K(14, 10), '19:00', ['T002']); c.book('S003', [[K(14, 10), '19:00']]);
    api.withLock_(() => ['ACTIVITY_LOG', 'MAIL_LOG'].forEach(tab => { const tb = api.table_(tab); tb.all().forEach(x => tb.update(x, tab === 'MAIL_LOG' ? { to: 'x@x.test' } : { actor: 'SYSTEM' })); }));
    legacy(c);
    const fake = c.row('USERS', 'T001')._row;
    cellOf(c, 'USERS', fake, 'user_id').setValue('T002'); api.clearDbCache_(); api.hourlyJob(); api.clearDbCache_();
    env.state.activeUserEmail = env.state.effectiveUserEmail = 'admin.karn@gmail.com';
    env.state.activeSpreadsheetId = 'DB_STAGING_TEST'; env.state.activeSheetName = 'USERS'; env.state.activeRow = fake;
    env.state.uiScript = [{ button: 'YES' }, { button: 'YES' }];
    assert.throws(() => api.menuLockTutor(), /đang trùng/);
    const st = cellOf(c, 'USERS', fake, 'status'); st.setValue('DISABLED');
    const r = edit(c, st, { value: 'DISABLED', oldValue: 'ACTIVE' });
    assert.ok(r && !r.ok && /đang trùng/.test(r.message), JSON.stringify(r));
  });

  t('I475', '8.2.2 F12: gõ lại mã một người: mã đang ghi có dữ liệu riêng thì từ chối và giải thích, dù mã mới đang không có ai giữ', () => {
    const c = mk('2026-10-12 10:00');
    c.onlyOpen(K(14, 10), '19:00', ['T001']); c.onlyOpen(K(15, 10), '19:00', ['T002']);
    c.book('S003', [[K(14, 10), '19:00']]); const other = c.book('S005', [[K(15, 10), '19:00']])[0].bookingId;
    // T099 có buổi mà không dòng USERS nào giữ.
    c.api.withLock_(() => { const tb = c.api.table_('BOOKINGS'); tb.update(tb.byId(other), { tutor_id: 'T099' }); });
    const row = c.row('USERS', 'T001')._row, cell = cellOf(c, 'USERS', row, 'user_id');
    cell.setValue('T099');
    const r = edit(c, cell, { value: 'T099', oldValue: 'T001' });
    assert.ok(r && !r.ok && /T099/.test(r.message) && /T001/.test(r.message) && /buổi, gói hoặc giờ rảnh/.test(r.message), JSON.stringify(r));
    assert.strictEqual(userRow(c, 'van@tutor.test').user_id, 'T001');
  });

  t('I476', '8.2.2 F13: báo cáo lương và câu trong thư dùng tên trạng thái mới, không còn "Không hoàn thành"', () => {
    const c = mk('2026-10-12 10:00'), { api } = c;
    c.onlyOpen(K(13, 10), '19:00', ['T001']);
    const id = c.book('S003', [[K(13, 10), '19:00']])[0].bookingId;
    c.at('2026-10-16 21:00'); api.hourlyJob(); c.at('2026-10-17 21:00'); api.hourlyJob();
    const pick = () => { const cell = cellOf(c, 'BOOKINGS', c.row('BOOKINGS', id)._row, 'admin_action'); cell.setValue('Hoàn thành'); return edit(c, cell, { value: 'Hoàn thành' }); };
    pick(); assert.ok(pick().ok); api.clearDbCache_();
    const line = api.payrollFor_(2026, 10).detail.lines.find(l => l.bookingId === id);
    assert.ok(/trước đó là Hoàn thành, không tính lương/.test(line.reasonVi) && /previously Completed, unpaid/.test(line.reasonEn), line.reasonVi + ' | ' + line.reasonEn);
    const texts = JSON.stringify(api.DEFAULT_EMAIL_TEMPLATES_) + api.DEFAULT_CONTENT_['ad.rp_counts'].join() + api.REPORT_MONTH_HEAD_.join();
    assert.ok(!/Không hoàn thành/.test(texts), (texts.match(/.{80}Không hoàn thành/) || [''])[0]);
    assert.ok(['ad.cancel_started', 'ad.act_resulted'].every(k => /Vắng tutor \/ Lỗi kỹ thuật tutor/.test(api.DEFAULT_CONTENT_[k][0])) && /Vắng tutor \/ Lỗi kỹ thuật tutor/.test(api.REASON_TEXT_VI.SLOT_STARTED));
  });
};
