/**
 * make_fixture_8_1_11.js · Dựng "cơ sở dữ liệu của bản 8.1.11 đang chạy" để thử nâng cấp lên 8.1.12
 *
 * Đi đúng đường thật: lấy fixture 8.1.10, dán NGUYÊN mã 8.1.11 (git commit e53ee76) lên, chạy menu 1 của bản đó, rồi tạo thêm
 * dữ liệu bằng API của 8.1.11: báo cáo tháng, một email tổng hợp đã gửi, buổi đã xong chưa có kết quả, sự kiện chưa vào email.
 * Chạy lại (cần lịch sử git; test KHÔNG cần): TZ=Asia/Ho_Chi_Minh node test/tools/make_fixture_8_1_11.js
 */
'use strict';
process.env.TZ = 'Asia/Ho_Chi_Minh';
const fs = require('fs');
const path = require('path');
const { dump, restore, stringify, parse, rebaseRealClock } = require('./fixture_io');
const { loadCommit } = require('./make_fixture_8_1_4');

const COMMIT = 'e53ee76';
const FIXTURES = path.join(__dirname, '..', 'fixtures');
const OUT = path.join(FIXTURES, 'db_8_1_11.json');

function main() {
  const { api, env } = loadCommit(COMMIT);
  if (api.APP.VERSION !== '8.1.11') throw new Error('Mã nạp không phải 8.1.11: ' + api.APP.VERSION);
  const data = parse(fs.readFileSync(path.join(FIXTURES, 'db_8_1_10.json'), 'utf8'));
  rebaseRealClock(data, Date.now());
  restore(env, data);
  const st = env.state, fresh = () => { api.clearDbCache_(); api.clearConfigCache_(); };
  const must = (r, what) => { if (!r || r.ok === false) throw new Error(what + ': ' + JSON.stringify(r)); return r; };
  st.activeUserEmail = st.effectiveUserEmail;
  api.setSimNow_('2026-11-19 09:00');
  must(api.setupFirstRun(), 'menu 1');
  fresh();
  api.refreshReportMonth_(2026, 10);
  api.setSimNow_('2026-11-19 12:10');
  api.hourlyJob({ triggerUid: 'x' });
  fresh();
  if (!api.table_('NOTIFICATIONS').all().some(n => n.digest_at)) throw new Error('chưa có email tổng hợp nào được gửi');
  api.setSimNow_('2026-11-20 14:00');
  api.hourlyJob({ triggerUid: 'x' });
  fresh();
  must(api.submitRegistration_({ email: 'moi8111@example.com', name: 'Người Mới', phone: '0912345678', package_code: 'PASS_1M', consent: true,
    screenshot: { name: 'a.png', mimeType: 'image/png', base64: 'aGVsbG8=' } }), 'đăng ký');
  fresh();
  st.mails = []; st.calendarCalls = []; st.cache = {};
  if (st.props.APP_VERSION_LAST !== '8.1.11') throw new Error('APP_VERSION_LAST = ' + st.props.APP_VERSION_LAST);
  fs.writeFileSync(OUT, stringify(dump(env)) + '\n');
  console.log('Đã ghi', OUT, Math.round(fs.statSync(OUT).size / 1024) + ' KB');
}

if (require.main === module) main();
