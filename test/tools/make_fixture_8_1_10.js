/**
 * make_fixture_8_1_10.js · Dựng "cơ sở dữ liệu của bản 8.1.10 đang chạy" để thử nâng cấp lên 8.1.11
 *
 * Đi đúng đường thật: lấy fixture 8.1.9, dán NGUYÊN mã 8.1.10 (git commit df105f1) lên, chạy menu 1 của bản đó, rồi tạo thêm
 * dữ liệu bằng API của 8.1.10: một email tổng hợp 21:00 đã gửi (digest_at), sau đó vài sự kiện chưa vào email tổng hợp nào.
 * Chạy lại (cần lịch sử git; test KHÔNG cần): TZ=Asia/Ho_Chi_Minh node test/tools/make_fixture_8_1_10.js
 */
'use strict';
process.env.TZ = 'Asia/Ho_Chi_Minh';
const fs = require('fs');
const path = require('path');
const { dump, restore, stringify, parse, rebaseRealClock } = require('./fixture_io');
const { loadCommit } = require('./make_fixture_8_1_4');

const COMMIT = 'df105f1';
const FIXTURES = path.join(__dirname, '..', 'fixtures');
const OUT = path.join(FIXTURES, 'db_8_1_10.json');

function main() {
  const { api, env } = loadCommit(COMMIT);
  if (api.APP.VERSION !== '8.1.10') throw new Error('Mã nạp không phải 8.1.10: ' + api.APP.VERSION);
  const data = parse(fs.readFileSync(path.join(FIXTURES, 'db_8_1_9.json'), 'utf8'));
  rebaseRealClock(data, Date.now());
  restore(env, data);
  const st = env.state, fresh = () => { api.clearDbCache_(); api.clearConfigCache_(); };
  const must = (r, what) => { if (!r || r.ok === false) throw new Error(what + ': ' + JSON.stringify(r)); return r; };
  st.activeUserEmail = st.effectiveUserEmail;
  api.setSimNow_('2026-11-17 09:00');
  api.setupFirstRun();
  fresh();
  const uid = api.table_('USERS').all().filter(u => u.email === 'giahan@example.com')[0].user_id;
  const mine = () => { fresh(); return api.table_('BOOKINGS').all().filter(b => b.student_id === uid && b.status === 'CONFIRMED'); };
  api.setSimNow_('2026-11-18 11:00');
  must(api.submitSessionResultFor_('T001', mine()[0].booking_id, 'COMPLETED', 't1@example.com'), 'kết quả');
  api.setSimNow_('2026-11-18 21:10');
  api.hourlyJob({ triggerUid: 'x' });
  fresh();
  if (!api.table_('NOTIFICATIONS').all().some(n => n.digest_at)) throw new Error('chưa có email tổng hợp nào được gửi');
  api.setSimNow_('2026-11-18 22:00');
  must(api.adminCancelBooking_(mine()[0].booking_id, 'admin@example.com', 'Lớp bận'), 'huỷ');
  fresh();
  st.mails = []; st.calendarCalls = []; st.cache = {};
  if (st.props.APP_VERSION_LAST !== '8.1.10') throw new Error('APP_VERSION_LAST = ' + st.props.APP_VERSION_LAST);
  fs.writeFileSync(OUT, stringify(dump(env)) + '\n');
  console.log('Đã ghi', OUT, Math.round(fs.statSync(OUT).size / 1024) + ' KB');
}

if (require.main === module) main();
