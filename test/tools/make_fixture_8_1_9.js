/**
 * make_fixture_8_1_9.js · Dựng "cơ sở dữ liệu của bản 8.1.9 đang chạy" để thử nâng cấp lên 8.1.10 (chunk 5S)
 *
 * Đi đúng đường thật: lấy fixture 8.1.4 (test/fixtures/db_8_1_4.json), dán NGUYÊN mã 8.1.9 (git commit d9bf282) lên, chạy menu 1
 * của bản đó, rồi tạo thêm dữ liệu bằng API của 8.1.9:
 *   TRIAL admin sửa thành 14 ngày; TUTOR_DEADLINE_AT về mặc định cũ 'SAT 22'; học viên đã dùng hết 2 buổi Trial và đã mua thêm
 *   PASS_2W (đang QUEUED); hai đăng ký PASS_2W, PASS_1M đang chờ duyệt.
 * Chạy lại (cần lịch sử git; test KHÔNG cần): TZ=Asia/Ho_Chi_Minh node test/tools/make_fixture_8_1_9.js
 */
'use strict';
process.env.TZ = 'Asia/Ho_Chi_Minh';
const fs = require('fs');
const path = require('path');
const { dump, restore, stringify, parse, rebaseRealClock } = require('./fixture_io');
const { loadCommit } = require('./make_fixture_8_1_4');

const COMMIT = 'd9bf282';
const FIXTURES = path.join(__dirname, '..', 'fixtures');
const OUT = path.join(FIXTURES, 'db_8_1_9.json');

function main() {
  const { api, env } = loadCommit(COMMIT);
  if (api.APP.VERSION !== '8.1.9') throw new Error('Mã nạp không phải 8.1.9: ' + api.APP.VERSION);
  const data = parse(fs.readFileSync(path.join(FIXTURES, 'db_8_1_4.json'), 'utf8'));
  rebaseRealClock(data, Date.now());
  restore(env, data);
  const st = env.state, ADMIN = 'admin@example.com', SHOT = { name: 'ck.jpg', mimeType: 'image/jpeg', base64: Buffer.from('anh-chup-gia').toString('base64') };
  const withL = (fn) => api.withLock_(fn), fresh = () => { api.clearDbCache_(); api.clearConfigCache_(); };
  const must = (r, what) => { if (!r || r.ok === false) throw new Error(what + ': ' + JSON.stringify(r)); return r; };

  st.activeUserEmail = st.effectiveUserEmail;
  api.setSimNow_('2026-11-16 09:00');
  api.setupFirstRun();
  fresh();
  withL(() => {
    const c = api.table_('CONFIG'), p = api.table_('PACKAGES');
    c.update(c.byId('TUTOR_DEADLINE_AT'), { value: 'SAT 22', note: 'Admin để lại mặc định' });
    p.update(p.byId('TRIAL'), { days: 14 });
  });
  fresh();

  const register = (name, email, code) => must(api.submitRegistration_({ email, name, phone: '0912 000 0' + name.length, level_self: 'A1', package_code: code, consent: true, screenshot: SHOT }), 'đăng ký ' + email);
  const r1 = register('Gia Hạn', 'giahan@example.com', 'TRIAL');
  const uid = must(api.approveRegistration_(r1.regId, ADMIN), 'duyệt').userId;
  fresh();
  must(api.setAvailabilityFor_('T001', ['2026-11-18', '2026-11-19'].map(d => ({ date: d, slot: '10:00', open: true })), 'x')[0], 'mở giờ');
  api.bookSessionsFor_(uid, [{ date: '2026-11-18', slot: '10:00' }, { date: '2026-11-19', slot: '10:00' }], 'giahan@example.com').forEach(x => must(x, 'đặt'));
  must(api.approveRegistration_(register('Gia Hạn', 'giahan@example.com', 'PASS_2W').regId, ADMIN), 'duyệt gói 2 tuần');
  register('Chờ Hai Tuần', 'cho2w@example.com', 'PASS_2W');
  register('Chờ Một Tháng', 'cho1m@example.com', 'PASS_1M');
  fresh();
  api.setSimNow_('2026-11-16 12:00');
  api.calendarJob({ triggerUid: 'x' });
  st.mails = []; st.calendarCalls = []; st.cache = {};
  if (st.props.APP_VERSION_LAST !== '8.1.9') throw new Error('APP_VERSION_LAST = ' + st.props.APP_VERSION_LAST);
  fs.writeFileSync(OUT, stringify(dump(env)) + '\n');
  console.log('Đã ghi', OUT, Math.round(fs.statSync(OUT).size / 1024) + ' KB');
}

if (require.main === module) main();
