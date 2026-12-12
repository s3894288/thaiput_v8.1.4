# BACKLOG thaiput v8

*Cập nhật 12/12/2026 (lần 14). **5N, 5O đã làm trên nhánh 8.1.9 (PR 1): tới lượt anh rà toàn bộ file này (anh chốt 02/11), đề xuất rà cùng lúc gộp PR 1 để rà luôn BL150 đến BL175 của nhánh đó.** Trả lời theo mã, ví dụ "BL40 theo đề xuất". Dòng đã chốt chuyển xuống mục "Đã chốt" kèm ngày.*

## Thay đổi so với bản 12/12 (lần 13)

* Thêm **BL176 đến BL181** (6 câu) từ bộ kế hoạch v9 mới (`plan/KE_HOACH_V9.md`, `plan/V9_CLAUDE_CLOUD.md`, `plan/V9_CLAUDE_LOCAL_MAC.md`, 12/12/2026): gốc cho chunk SES, hai môi trường Claude Code, Node của CI, bảo vệ nhánh, ngày 01/03/2027 của clasp, `.gitignore` cho worktree. Hai file kế hoạch cũ (`KE_HOACH_V9_CHI_TIET.md`, `KE_HOACH_V9_TOI_UU_DIEU_PHOI.md`) đã được ba file mới thay; BL70 đến BL85 giữ nguyên số.
* Số: main dùng BL01 đến BL85, BL96 đến BL101; nhánh 8.1.9 dùng BL150 đến BL175; **BL176 đến BL181 dùng chung mọi nhánh** (bảng của nhánh 8.1.9 cũng có các dòng này). **Câu mới của main vẫn bắt đầu từ BL102; câu mới của kế hoạch v9 từ BL182.**
* Tổng còn chờ: 58 câu (mục A 54, mục B 4).

## Thay đổi so với bản 28/11 (lần 12)

* **BL99 đã quyết 12/12** (chuyển xuống "Đã chốt"): thử 8.1.9 trên STAGING, xanh hết thì gộp PR 1 vào main. Việc làm ghi ở **BL101** mới.
* **BL100** cập nhật: anh đã tự xoá `dong-bo-27-11`, `gop-814-28-11` (05/12); `claude/hopeful-galileo-xa1dv9` giữ tới khi anh ra lệnh. `backup_pr1` (bản sao PR 1) do anh tạo, giữ. `Merge-814-at-28Nov` anh lỡ xoá 05/12, Alex tạo lại đúng commit `6bb14bc`.
* Số: main dùng BL01 đến BL85, BL96 đến BL101; nhánh 8.1.9 BL150 đến BL175. **Câu mới của main bắt đầu từ BL102.**
* Tổng còn chờ: 52 câu (mục A 48, mục B 4).

## Thay đổi so với bản 27/11 (lần 11)

* Gộp tài liệu của nhánh `claude/hopeful-galileo-xa1dv9` (PR 2, kế hoạch v9, email SES) vào main ngày 28/11, giữ code 8.1.4. Thêm 16 câu của nhánh đó với **số gốc BL70 đến BL85**.
* Bảng số BACKLOG giữa các nhánh (từ 28/11): main dùng BL01 đến BL69, BL70 đến BL85 (từ PR 2), BL96 đến BL99; nhánh 8.1.9 (PR 1) đã đổi số của nó sang BL150 đến BL175 ngày 28/11. BL86 đến BL95 bỏ trống. **Câu mới của main bắt đầu từ BL101.**
* Chunk SES của PR 2 nay tên **5S** (đổi ngày 28/11 trên nhánh đó để không trùng 5R của nhánh 8.1.9). Chữ 5R hay 5S trong BL70, BL71, BL80, BL84 là đợt email SES này.
* BL80, BL84, BL85 thêm ghi chú trạng thái trên main. BL99 sửa số của nhánh 8.1.9.
* Thêm **BL100**: xoá 3 nhánh thừa bị proxy của phiên Claude chặn (lỗi 403), anh tự xoá. PR 2 đã đóng 28/11 sau khi gộp tài liệu.
* Tổng còn chờ: 52 câu (mục A 48, mục B 4).

## Thay đổi so với bản 27/11 (lần 10)

* Đánh số lại 3 câu của main: BL70 thành **BL96**, BL71 thành **BL97**, BL72 thành **BL98**, vì nhánh 8.1.9 trên GitHub (PR 1) đã dùng BL70 đến BL95 cho câu khác. Số mới nối sau số cao nhất ở mọi nhánh.
* BL97 xong 27/11 (repo main đồng bộ với project qua PR 3), chuyển xuống "Đã chốt".
* BL98: Alex thử chuyển Private bị chặn, anh tự làm.
* Thêm **BL99**: nhánh 8.1.9 (PR 1) đã làm 5O, 5N, 5R nhưng chưa gộp main.
* PR 2 (bản 8.1.5 gửi email qua Amazon SES, kế hoạch v9) đã đóng 27/11 theo lệnh anh, nhánh `claude/hopeful-galileo-xa1dv9` giữ nguyên (tới 28/11, xem lần 12).
* Tổng còn chờ: 35 câu (mục A 31, mục B 4).

## Thay đổi so với bản 12/11 (lần 9)

* Thêm BL97: repo GitHub `s3894288/thaiput_v8.1.4` lệch project (đối chiếu 27/11). Thêm BL98: repo đang Public, phải chuyển Private. Chưa sửa gì trên GitHub. Tổng còn chờ: 35 câu (mục A 31, mục B 4).

## Thay đổi so với bản 02/11 (lần 8)

* Thêm BL96: admin không mở được giờ rảnh hộ tutor, nên "Đặt thay" không xếp được buổi vào giờ tutor chưa mở. Chưa đổi code. Tổng còn chờ: 33 câu (mục A 29, mục B 4).

## Thay đổi so với bản 01/11 lần 7

* 5Q phần gửi email xong (bản 8.1.4): GmailApp cố định trong code, bỏ MailFix. Phần còn lại của 5Q (Gmail API, bảng hạn mức 5 dòng, kiểm 5 loại hộp thư, BL51) ghi thành BL64 đến BL69.
* 5N, 5O dời sang tuần sau. Lượt rà BACKLOG của anh dời theo (sau 5N, 5O).
* Thêm BL64 đến BL69.

## Thay đổi so với bản 01/11 lần 6

* 5K, 5L làm theo đề xuất các câu BL02, BL03, BL04, BL05, BL06, BL49 (anh chưa trả lời): các dòng giữ ở mục A, ghi "đã làm theo đề xuất", chờ anh duyệt ở 5Q.
* Thêm BL60 đến BL63 (quyết định coder chọn ở 5K, 5L).

## Thay đổi so với bản 01/11 lần 5

* Thêm BL53 đến BL59: quyết định coder tự chọn ở 5M và 5J chưa được duyệt.
* Đã chốt 01/11 tối: chưa tách STAGING và PRODUCTION tới hết chunk 5, go live ở chunk 6; mọi mục chưa duyệt để ở file này, rà ở 5Q; luật thông báo ghi vào Hướng dẫn vận hành (Phần J). BL11 (go live trên 8.0.10) bị thay. BL52 dời sang chunk 6.

## Thay đổi so với bản 01/11 lần 4

* Gửi email cố định dời xuống chunk cuối 5Q; giữ MailFix tìm và thay tới đó. BL51 chuyển sang chặn 5Q.
* Sửa dòng BL52 thiếu cột.

## Thay đổi so với bản 01/11 lần 3

* Chốt BL10, BL11, BL50. Thêm BL51, BL52. Go live PRODUCTION trên 8.0.10.

## Thay đổi so với bản 01/11 lần 2

* Chuyển xuống "Đã chốt": BL40, BL42 (đổi: Trial bù ngày 1 lần, trần 3), BL43, BL44 (đổi: không email, thông báo trên web), BL45, BL46, BL47 (thay Q6), BL48.
* BL41 chuyển sang "Việc để sau".
* Thêm BL50.

## Thay đổi so với bản 29/10

* Chuyển xuống "Đã chốt": BL01 (8 câu bù buổi), BL12, BL32 (lỗi khách quan đưa vào 5M), và quyết định bỏ LEGACY, lưu trữ 60 ngày, duyệt kế hoạch sau go live.
* Thêm BL40 đến BL49 (BL46 đến BL49 từ soát chéo 01/11).
* Sửa BL10 theo phương án email mới.

## A. Câu hỏi chờ anh trả lời

| Mã | Câu hỏi | Đề xuất | Chặn |
|---|---|---|---|
| BL64 | Gửi email: (a) giữ GmailApp làm đường chính lâu dài (đang chạy, giống MailFix); (b) thêm chế độ Gmail API (`MAIL_TRANSPORT = GMAIL_API`, quyền hẹp `gmail.send`, phải dựng thư MIME) và chỉ đổi sau khi qua 6 bước kiểm thư tới nơi | (a) tới khi GmailApp có vấn đề; (b) làm khi cần | Tuần sau (rà) |
| BL65 | Quyền `https://mail.google.com/` (tài liệu Google ghi GmailApp cần; lần thử 22/10 chỉ với `gmail.send` vẫn gửi được): (a) không thêm, có tự gửi lại bằng MailApp khi thiếu quyền; (b) thêm cố định (màn hình cấp quyền ghi "đọc, soạn, gửi, xoá vĩnh viễn thư") | (a) | Tuần sau (rà) |
| BL66 | GmailApp báo thiếu quyền: (a) tự gửi lại bằng MailApp (dễ bị trả về trên tên miền trường), ghi MAIL_FALLBACK, báo admin tối đa 1 lần mỗi giờ; (b) không gửi lại, chỉ ghi MAIL_FAILED | (a), đã làm | Tuần sau (rà) |
| BL67 | Nút Đăng nhập Google mở thẻ mới (Google Sites có thể chặn chuyển trang trong khung nhúng); trang quản trị mở ở link `/exec`, không trong Sites. (a) giữ; (b) mở cùng thẻ | (a), đã làm | Tuần sau (rà) |
| BL68 | Nâng 8.0.10 lên 8.1.4: ô cũ `ARCHIVE_LOG_KEEP_MONTHS` không chép sang `LOG_KEEP_DAYS`, nên email, thông báo cũ hơn 60 ngày sang file lưu trữ ở đêm đầu (không mất). (a) giữ; (b) chép (đổi tháng ra ngày) | (a) | Tuần sau (rà) |
| BL69 | Phần còn lại của 5Q: bảng hạn mức 5 dòng ở menu 2 và ô `MAIL_DAILY_CAP`; kiểm thư tới 5 loại hộp thư (Gmail, Outlook, Yahoo, tên miền trường, Workspace khác) trên STAGING | Làm cùng 5N | Tuần sau |
| BL96 | Admin không mở được giờ rảnh hộ tutor. "Đặt thay" chỉ chọn giờ tutor đã mở (`OPEN` ở AVAILABILITY; test I48 xác nhận lý do `NO_TUTOR`); hiện chỉ tutor tự mở giờ của mình (`apiTutorSetAvailability`). Học viên nhắn riêng xin giờ tutor chưa mở thì admin phải nhờ tutor mở trước (Phần L4 đã ghi cách làm), hoặc gõ tay một dòng AVAILABILITY (chưa thử trên Google thật). (a) giữ cách hiện tại; (b) trang Đặt thay thêm bước "Mở giờ cho tutor": chọn tutor và giờ, ghi dòng `OPEN` kèm nhật ký `AVAIL_OPEN` do admin làm, tutor nhận email, rồi đặt luôn; vẫn chặn giờ đã bắt đầu, ngoài `BOOKING_HORIZON_DAYS`, giờ BLOCKED, tutor bị khoá | (b), chưa làm; anh duyệt vì đổi quyền mở giờ (hiện chỉ tutor) | Tuần sau (rà) |
| BL98 | Repo GitHub `s3894288/thaiput_v8.1.4` đang Public (đọc được không cần đăng nhập), trong khi `HUONG_DAN_GITHUB_CLAUDE_CODE.md` mục 1 ghi bắt buộc Private vì có tài liệu nội bộ. Alex thử chuyển ngày 27/11 bằng quyền admin của repo nhưng bị chặn (proxy của phiên Claude cấm sửa cài đặt repo, lỗi 403). Anh tự làm: github.com, repo, Settings, kéo xuống Danger Zone, Change visibility, Make private | Làm ngay | Ngay |
| BL70 | Dịch vụ email bên thứ ba cho bước 0 (5S, trước v9) để có hơn 1.500 thư mỗi ngày không chờ Workspace qua 60 ngày: (a) Resend Pro 20 USD, 50.000 thư mỗi tháng, không trần ngày; (b) Postmark; (c) Amazon SES | (a) | 5S |
| BL71 | Làm 5S khi nào: (a) ngay sau 5N, 5O, trước chunk 6 để go live đã có hạn mức rộng; (b) sau chunk 7 | (a) | 5S |
| BL72 | Đăng nhập v9: (a) Supabase Auth (link email hạn chung, ví dụ 15 phút; Google cho admin), bỏ hạn link theo vai trò của luật 36; (b) giữ bảng link tự viết như v8 | (a) | v9 S4 |
| BL73 | Repo v9: (a) repo GitHub riêng `thaiput_v9`, repo v8 giữ làm đặc tả và sửa lỗi tới khi đóng; (b) thư mục trong repo v8 | (a) | v9 S0 |
| BL74 | Ảnh chuyển khoản ở v9: (a) Supabase Storage bucket riêng tư; (b) giữ Google Drive | (a) | v9 S1 |
| BL75 | Số đo tốc độ ở v9: (a) bỏ bảng METRICS, dùng Sentry và Vercel; (b) giữ bảng để báo cáo riêng | (a) | v9 S11 |
| BL76 | Sao lưu v9: (a) sao lưu ngày của Supabase Pro + `pg_dump` đêm lên Drive; (b) thêm PITR (thêm phí) | (a) giai đoạn đầu | v9 S11 |
| BL77 | Nâng Claude lên Max trong các tháng xây v9 (16 tuần thay vì 20 đến 24) | Có, nếu muốn 16 tuần | v9 S0 |
| BL78 | Dòng "không thêm máy chủ ngoài" trong `CLAUDE.md`: (a) chỉ sửa trong `CLAUDE.md` của repo v9 khi vào S0, repo v8 giữ nguyên; (b) sửa ngay | (a) | v9 S0 |
| BL79 | Mức hạ tầng v9: (a) Pro gọn 35 USD mỗi tháng (Cloudflare Workers 5 + Supabase Pro 25 + SES 5); (b) An toàn 65 USD (Vercel Pro mỗi ghế + Supabase Pro + Resend Pro); (c) Tột cùng 10 USD (Workers + D1 + SES, tự viết đăng nhập) | (a), thử nghiệm S0 đỏ thì web về Vercel | v9 S0 |
| BL80 | Email: (a) Amazon SES ngay từ 5S (0,10 USD mỗi 1.000 thư, một lần cài, dùng tới hết v9; thay đề xuất Resend ở BL70); (b) Resend Pro 20 USD ở 5S rồi đổi SES ở v9. Kèm: thêm `REMINDER_MODE` giảm khoảng 40% thư ở v9. Ghi chú 28/11: code SES CHƯA vào main (anh chốt 28/11 giữ code 8.1.4); bản vá ở `handoff/EMAIL_SES_RESEND/01_code_5R_ses.patch`. | (a); `REMINDER_MODE` làm ở v9 | 5S |
| BL81 | Công cụ AI: (a) bỏ Google AI Pro, dùng Gemini CLI miễn phí 1.000 lượt mỗi ngày cho vai đọc dài và viết chữ; (b) giữ AI Pro | (a) trừ khi anh dùng AI Pro cho việc khác | v9 S0 |
| BL82 | Nâng Claude Max 5x chỉ trong 2 tháng nặng nhất của v9 (P2, P3), khoảng +160 USD một lần | Có | v9 P2 |
| BL83 | Tách Worker "jobs" (Hono, TypeScript thuần: cron, outbox, webhook SES) khỏi Worker "web" (Next.js qua vinext hoặc OpenNext) | Có | v9 S0 |
| BL84 | Làm P0 ngay trong tháng 11 xen kẽ chunk 6, 7: lấy lại `test/unit.js`, `.gitignore`, GitHub Actions, `AGENTS.md` dùng chung, 5S email. Ghi chú 28/11: phần repo của P0 đã có trên main (`.gitignore`, GitHub Actions, `AGENTS.md`, `.clasp.json.example`, `test/unit.js` bản gốc); phần email SES chưa (BL80). | Có | P0 |
| BL85 | `test/unit.js` viết lại 10/11 vì bản gốc không lên repo. (a) giữ bản viết lại; (b) anh gửi `TEST_BUNDLE.txt`, coder gộp test bản gốc có mà bản mới thiếu. Ghi chú 28/11: main dùng bản GỐC `test/unit.js` (khôi phục từ project 27/11); bản viết lại chỉ còn ở `handoff/EMAIL_SES_RESEND/02_test_unit_js.patch`. Việc còn lại: so hai bản, thêm vào bản gốc test nào bản viết lại có mà bản gốc thiếu. | (b) nếu còn file, không thì (a) | Không chặn |
| BL100 | Nhánh thừa trên repo. Đã xong: anh tự xoá `dong-bo-27-11` (PR 3, đã gộp) và `gop-814-28-11` (PR 4, đã gộp) ngày 05/12. Còn `claude/hopeful-galileo-xa1dv9` (PR 2 đã đóng; tài liệu đã gộp vào main; code SES chỉ còn trong nhánh này và `handoff/EMAIL_SES_RESEND/01_code_5R_ses.patch`). Anh chốt 12/12: giữ tới khi anh ra lệnh. Phiên Claude trên đám mây không xoá được nhánh (proxy chặn, lỗi 403); Claude Code trên máy anh thì xoá được. Nhánh đích hiện tại: `main`, `Merge-814-at-28Nov`, `claude/wizardly-gates-8xzfbn`, `backup_pr1` (bản sao PR 1 anh tạo) | Xoá sau khi quyết BL80 (SES): nếu không dùng SES thì bản vá trong `handoff/` vẫn giữ được code | Khi anh ra lệnh |
| BL101 | Lộ trình bước 1 (anh chốt 12/12): thử bản 8.1.9 của PR 1 trên STAGING; xanh hết thì gộp vào main (main thành 8.1.9). Đã chạy lại test PR 1 ngày 12/12: 34/34, 46/46, 228/228, 71/71, 2/2, `dist/` trùng `src/`. Thử gộp trên giấy: không xung đột ở `src/`, `test/`; xung đột 8 file tài liệu và CI (`.github/workflows/test.yml`, `.gitignore`, `BACKLOG.md`, `CLAUDE.md`, `HUONG_DAN_VAN_HANH.md`, `PROGRESS.md`, `README.md`, `THIET_KE_GIAO_DIEN.md`). Thứ tự: hỏi STAGING đang chạy bản nào (8.0.10 thì lên 8.1.4 trước); nâng 8.1.4 lên 8.1.9 theo `HUONG_DAN_PHAT_HANH.md` mục 3A của nhánh PR 1; kiểm các mục chỉ kiểm được trên Google thật (`PROJECT_MEMORY.md` mục 5); quyết BL156, BL174, BL169 của nhánh PR 1; gộp qua PR. Chi tiết: `PROJECT_MEMORY.md` mục 3 và mục 5 | Làm theo thứ tự trên; gộp xong rà BACKLOG hai nhánh cùng lúc | Trước kế hoạch v9 |
| BL176 | Chunk email SES (5S) làm trên gốc nào. Bản vá `handoff/EMAIL_SES_RESEND/01_code_5R_ses.patch` áp được lên 8.1.4 nhưng `git apply --check` hỏng trên 8.1.9 (`src/Config.gs`, `test/gas_mock.js`, `test/integration.js`; kiểm 12/12/2026). Số 8.1.5 đến 8.1.9 đã dùng cho 5O, 5N, vá 8.1.8, 5R của PR 1. (a) Viết lại SES trên gốc 8.1.9 sau khi PR 1 gộp (BL101), số bản sau 8.1.9 (đề xuất 8.1.10), dùng bản vá làm đặc tả; (b) áp bản vá lên main 8.1.4 ngay (bản 8.1.5, trùng số với 5O của PR 1, xung đột khi gộp PR 1 sau đó) | (a) | 5S (cùng BL80, BL101) |
| BL177 | Hai môi trường chạy Claude Code (`plan/V9_CLAUDE_CLOUD.md`, `plan/V9_CLAUDE_LOCAL_MAC.md`): (a) cloud là mặc định, local cho việc cần xoá nhánh, đổi cài đặt repo, `clasp push` STAGING, MCP riêng, worktree song song; (b) chỉ dùng cloud; (c) chuyển hẳn sang local | (a) | v9 S0 |
| BL178 | CI `.github/workflows/test.yml` đang dùng Node 20, đã hết hỗ trợ từ 24/03/2026 (nodejs.org, trang previous releases); `package.json` ghi `engines.node >= 18`; hướng dẫn máy anh dùng Node 22. (a) nâng CI lên Node 22 (sửa một dòng, chạy lại `npm test` trên Actions); (b) giữ Node 20 | (a) | Không chặn |
| BL179 | Bảo vệ nhánh trên GitHub (việc của anh, phiên cloud không làm được vì proxy chặn, BL100): (a) bật Settings, Rules, Rulesets, Restrict deletions cho `main`, `Merge-814-at-28Nov`, `backup_pr1`, và Settings, General, Automatically delete head branches; (b) không bật | (a) | Không chặn |
| BL180 | clasp: README `github.com/google/clasp` ghi OAuth client mặc định "will be disabled on March 1st, 2027" và khuyên dùng Client ID riêng; chưa rõ có áp cho `@google/clasp@2.4.2` mà `package.json` dùng. (a) kiểm `npm run clasp:login` và `clasp:push` trước 01/03/2027; lỗi thì tạo Client ID riêng hoặc nâng clasp; (b) chờ tới khi lỗi | (a) | Trước 01/03/2027 |
| BL181 | Thêm dòng `.claude/worktrees/` vào `.gitignore` của repo, vì `claude --worktree` tạo worktree ở đó và tài liệu Claude Code khuyên ignore. (a) thêm (sửa repo, cần anh duyệt); (b) không | (a) | Không chặn |
| BL60 | Số điện thoại nước ngoài gõ không có + và mã nước (ví dụ số Thái `081 234 5678`) bị hiểu là số Việt Nam và lưu `+84812345678`, có link Zalo sai người. (a) giữ, gợi ý trên form đã ghi "số nước ngoài ghi + và mã nước"; (b) chỉ chuẩn hoá khi bắt đầu bằng 0 hoặc +84 hoặc 84 và đủ 10 hay 11 số | (a) | 5Q (rà) |
| BL61 | Gói giá 0 chỉ đăng ký qua Zalo: nếu TRIAL để giá 0 thì Trial thành chỉ qua Zalo. Bản cài mới có giá mặc định 0, menu 2 báo LƯU Ý (không phải LỖI). (a) giữ LƯU Ý; (b) báo LỖI khi mọi gói đang bán đều giá 0 | (a) | 5Q (rà) |
| BL62 | Khoá tutor huỷ giờ rảnh tương lai; mở khoá không tự mở lại giờ rảnh (tutor mở lại trên trang). (a) giữ; (b) mở khoá tự mở lại các giờ đã huỷ khi khoá mà còn ở tương lai | (a) | 5Q (rà) |
| BL63 | Chuyển hệ thống: hệ thống mới có tài khoản trùng email với hệ thống cũ (khác mã) thì Bước 3 dừng, chưa chép gì, admin sửa rồi chạy lại. (a) giữ; (b) tự gộp vào tài khoản ở hệ thống mới | (a) | 5Q (rà) |
| BL53 | Buổi Không hoàn thành (tutor không chọn kết quả sau 48 giờ), phía học viên: hiện tạm tính đã dùng (trừ 1 lượt Trial), chưa khoá ngày bắt đầu, nhãn "Trường đang kiểm tra". (a) giữ; (b) không trừ lượt tới khi admin làm rõ; (c) coi như Vắng tutor (bù luôn) | (a) | 5Q (rà) |
| BL54 | Kênh báo đỏ RESULT_OVERDUE: (a) chỉ web (LOG); (b) email tổng hợp 21:00; (c) email từng buổi. Đổi được ở NOTIFY_RULES không cần coder | (a) | 5Q (rà) |
| BL55 | 3 lựa chọn admin mới ở BOOKINGS `admin_action`: Hoàn thành, Vắng học viên, Vấn đề kỹ thuật (admin chọn). (a) giữ; (b) chỉ cho "Vắng tutor" | (a) | 5Q (rà) |
| BL56 | Link admin 24 giờ bấm không giới hạn: thư bị chuyển tiếp thì người nhận vào quyền admin cả ngày. (a) giữ; (b) 1 lần bấm (`ADMIN_LINK_MAX_USES` = 1) | (b) | 5Q (rà) |
| BL57 | Thời gian chờ xin link 60 phút dài hơn hạn link 15 phút: mở thư trễ là kẹt tới 45 phút. (a) giữ 60; (b) 15 (`LOGIN_LINK_COOLDOWN_MINUTES`, đổi trong CONFIG) | (b) | 5Q (rà) |
| BL58 | (5M.6) Buổi bù của gói vừa hết hạn mà gói gia hạn đã chạy: (a) tự cộng ngày vào gói sau, email học viên; (b) chỉ báo admin cộng tay | (a) | 5Q (rà) |
| BL59 | (5M.6) Ngày bù tay `comp_days_admin` có bản lưu riêng trong Script Properties để lấy lại khi bị dán đè; xoá dữ liệu test xoá luôn bản lưu. (a) giữ; (b) bỏ bản lưu | (a) | 5Q (rà) |
| BL51 | Tự phát hiện thư bị trả về: (a) thêm quyền đọc thư `gmail.readonly`, job hằng ngày khớp thư báo lỗi với MAIL_LOG và báo admin; (b) admin tự xem Email log search mỗi tuần | (a) | 5Q |
| BL52 | STAGING đang chạy dưới tài khoản nào? Khi có PRODUCTION (chunk 6), nếu cùng admin@: hạn mức email và thời gian trigger dùng chung. (a) tắt trigger STAGING lúc không thử; (b) chuyển STAGING sang admintest@ | (a) | Chunk 6 |
| BL49 | Sửa kịch bản dòng 29 file 03 (dùng gói LEGACY) sang gói theo buổi mới, giữ ý kiểm tra | Đồng ý | 5L (đã làm theo đề xuất ở 5L, chờ duyệt ở 5Q) |
| BL02 | "Không ghi lượt xem trang": code không có hành động này. Dòng anh thấy có thể là LOGIN, NOTIF_READ hoặc SHEET_CHANGE kiểu OTHER. Chụp 1 dòng | Bỏ NOTIF_READ, giữ LOGIN | 5K (đã làm theo đề xuất ở 5K, chờ duyệt ở 5Q) |
| BL03 | Link rút gọn: (a) URL Redirect trên Namecheap; (b) trang con Google Sites; (c) dịch vụ rút gọn ngoài | (a). Quan trọng hơn trước: đổi hệ thống hay tài khoản chỉ cần đổi đích link | 5K (đã làm theo đề xuất ở 5K, chờ duyệt ở 5Q) |
| BL04 | Khoá tutor còn buổi sắp tới: (a) tự đổi tutor, không đổi được thì huỷ và bù; (b) chặn khoá | (a), có xem trước | 5L (đã làm theo đề xuất ở 5L, chờ duyệt ở 5Q) |
| BL05 | Ngoài "Chuyển dữ liệu từ v6", mục menu nào bỏ hẳn? | Không xoá thêm, chỉ gom vào "Công cụ kỹ thuật" | 5K (đã làm theo đề xuất ở 5K, chờ duyệt ở 5Q) |
| BL06 | Gói giá 0: (a) vẫn chọn được trong form, kèm nút Zalo; (b) không chọn được, chỉ nút Zalo | (b) | 5K (đã làm theo đề xuất ở 5K, chờ duyệt ở 5Q) |
| BL08 | Thiết kế đen trắng, có đổ bóng, đảo quyết định 19/10. Gửi lại ảnh tham chiếu nếu cần | Đổi theo yêu cầu 29/10 | 5O |
| BL09 | Email hiện bản phẳng ở Outlook và ứng dụng không hỗ trợ màu chuyển, đổ bóng | Chấp nhận | 5O |
| BL13 | Màu vàng "Vắng học viên": (a) bỏ; (b) giữ tới khi admin chọn "Đã xử lý" | (b) | 5N |

## B. Câu hỏi cũ chưa thấy trả lời

| Mã | Câu hỏi | Nguồn | Đề xuất |
|---|---|---|---|
| BL20 | Giám sát trang health: (A) Google Cloud; (B) UptimeRobot khoảng 9 đến 10 USD/tháng; (C) Better Stack; (D) chưa giám sát | mục `TU_VAN_GIAM_SAT_16_10.md` trong `archive/TU_VAN_VA_KIEN_TRUC.md` | B cho PRODUCTION |
| BL21 | "Vắng học viên" báo admin ngay bằng email (đổi NOTIFY_RULES, không cần code) hay giữ email tổng hợp 21 giờ | Trả lời 22/10 | Giữ tổng hợp |
| BL22 | Form đăng ký: viền đỏ đúng ô nhập sai | Soát giao diện 20/10 | Làm ở 5O |
| BL23 | Tutor không dùng Gmail vào thẳng Meet: (1) mở Meet cho người chưa đăng nhập; (2) tutor tạo tài khoản Google bằng email đang có; (3) cấp Workspace | Chat tên miền 22/10 | (1) ngay, (2) song song |

## C. Việc để sau

| Mã | Việc | Ghi chú |
|---|---|---|
| BL30 | **Học viên từ chối nhận email marketing:** link "Ngừng nhận" một bấm, nhãn quảng cáo trong tiêu đề nếu luật đòi, tra luật Việt Nam về thư điện tử quảng cáo trước chiến dịch lớn | Anh yêu cầu để backlog 29/10 |
| BL31 | Gửi email qua dịch vụ ngoài (Resend, Postmark) | MailTransport ở 5J đã chừa chế độ RESEND; làm khi cần |
| BL33 | Nút học viên tự báo tutor vắng, đánh giá buổi học, tutor đề xuất level | `docs/02_PLAN_CODE.md` mục 10 |
| BL34 | Khoá đổi quyết định lỗi kỹ thuật sau ngày chốt lương tháng | Chưa có khái niệm chốt lương |
| BL35 | Dữ liệu mẫu demo: vài dòng nhật ký cũ chi tiết tiếng Việt | Nhỏ |
| BL36 | Mật khẩu admin | Bỏ: admin dùng Đăng nhập Google (01/11) |
| BL41 | Buổi admin huỷ muộn (CANCELLED_LATE) có trả lương tutor không | Để sau (01/11). Không cần code: thêm `CANCELLED_LATE` vào ô `PAYROLL_STATUSES` khi chốt "có". Mặc định không tính |

## D. Còn phải kiểm trên Google thật

* Thư kiểm tra có mã tới Gmail cá nhân và tutor; Email log search.
* Đặt cùng lúc từ 2 máy.
* Thêm, xoá tab thử: nhật ký ghi đúng tên tab.
* Đo tốc độ.
* Vùng tô màu khi tab tự thêm hàng (sửa ở 5N).
* **Mới:**
  * Gmail API có trừ vào bộ đếm hạn mức của Apps Script không (đo ở 5J);
  * GmailApp (8.1.4) trừ cùng hạn mức: menu Kiểm tra gửi email, số "trước → sau" giảm 1;
  * thư GmailApp tới hộp thư cùng tên miền trường (lý do có MailFix);
  * chuyển chủ sở hữu file sang tài khoản ở tên miền khác (chỉ khi đổi tài khoản).

## Đã chốt

| Ngày | Mã | Kết quả |
|---|---|---|
| 12/12 | BL99 | Không làm lại 5N, 5O trên main. Thử 8.1.9 (PR 1) trên STAGING, xanh hết thì gộp vào main (BL101). Lộ trình sau đó: kế hoạch v9 (BL70 đến BL85, vẫn chờ duyệt từng câu), rồi Claude Code chạy trên máy anh với repo GitHub |
| 12/12 | Mới | `backup_pr1` là bản sao PR 1 anh tạo, giữ. `claude/hopeful-galileo-xa1dv9` giữ tới khi anh ra lệnh xoá |
| 27/11 | BL97 | Repo GitHub main đồng bộ với project (PR 3): thêm `.github/`, `.gitignore`, `.clasp.json.example`, `THIET_KE_GIAO_DIEN.md`, `test/unit.js`; cập nhật `BACKLOG.md`, `CLAUDE.md`, `HUONG_DAN_VAN_HANH.md`, `PROGRESS.md`, `test/tools/bundle.js`; thêm `PROJECT_MEMORY.md`, `HUONG_DAN_DOC_PROJECT.md`. Không đổi code |
| 27/11 | Mới | Giữ main 8.1.4, không gộp PR 1 (8.1.9), không đụng các nhánh khác; đóng PR 2 (SES), giữ nhánh |
| 01/11 tối | Mới | 5K, 5L soát chéo 1 agent mỗi sub chunk; từ 5P lại 2 agent |
| 01/11 tối | Mới | Chưa tách STAGING và PRODUCTION tới hết chunk 5; mọi bản chỉ dán STAGING. Chunk 6: chuyển PRODUCTION đơn giản nhất, không mất dữ liệu, 2 bản chức năng tương đương chạy song song, hướng dẫn tắt hết trigger STAGING khi PRODUCTION chạy chính thức. Thay BL11 |
| 01/11 tối | Mới | Mục chưa duyệt, chưa trả lời, chưa xử lý giữ ở BACKLOG; anh rà ở sub chunk cuối chunk 5 (5Q), coder nhắc |
| 01/11 tối | Mới | Luật thông báo chi tiết ghi vào `HUONG_DAN_VAN_HANH.md` (Phần J), xuất khi anh yêu cầu |
| 01/11 chiều | Câu 29 | Không tự Hoàn thành: báo đỏ sau 24 giờ, Không hoàn thành sau 48 giờ, không lương |
| 01/11 | BL10 | Gửi thư: Gmail API làm chính sau khi qua 6 bước kiểm thư tới nơi trên cả 2 môi trường; GmailApp (MailFix) giữ tới lúc đó; MailApp dự phòng. **Làm ở 5Q, cuối cùng trước v9** |
| 01/11 | Mới | Tới 5Q: giữ MailFix như đang chạy (file MailFix riêng, tìm và thay sau mỗi lần dán Code.gs); mỗi `PROGRESS.md` nhắc lại các bước (`HUONG_DAN_MAILFIX.md`) |
| 01/11 | BL11 | Chưa có học viên thật; go live ngay trên 8.0.10 theo `HUONG_DAN_GO_LIVE_8010.md`: cách A (file PRODUCTION mới, STAGING giữ làm nơi thử) hoặc cách B (bản hiện tại thành PRODUCTION, bản sao làm nơi thử) |
| 01/11 | BL50 | Không đặt trần gửi link cho cả hệ thống |
| 01/11 | BL01 Q1 | Cộng n ngày, kèm bảo đảm ngày cộng thêm đặt được |
| 01/11 | BL01 Q2 | Ngày bắt đầu = buổi học hoàn chỉnh đầu tiên; học viên vắng thì khoá ở buổi đó; đã khoá thì không đổi |
| 01/11 | BL01 Q3 | Bù mọi lúc |
| 01/11 | BL01 Q4 | Lỗi kỹ thuật "Tính lương" (lỗi học viên): trừ lượt Trial |
| 01/11 | BL01 Q5 | Một lựa chọn "Huỷ bởi admin": trước 15:00 hôm trước thì bù, sau đó thì trừ; ghi hướng dẫn chi tiết |
| 01/11 | BL01 Q6, BL47 | Buổi được bù nằm trong hạn gói, gói vừa hết hạn chưa quá 7 ngày: tự cộng và mở lại gói; ngoài ra admin cộng tay |
| 01/11 | BL01 Q7 | Gói nối đuôi dời theo, chuyển buổi đã đặt sang gói trước |
| 01/11 | BL01 Q8 | `PKG_EDITORS` = admin@ |
| 01/11 | BL42 | Trial: bù ngày **một lần**, +3 ngày, trần tổng 3 ngày (phần chênh để đặt được không tính vào trần); lần bù sau chỉ trả lượt |
| 01/11 | BL40 | Khoá ngày bắt đầu khi học viên xin huỷ muộn (admin huỷ hộ từ 15:00 hôm trước); huỷ đúng hạn trên web thì không khoá, giữ B11, B12 |
| 01/11 | BL46 | Admin huỷ từ 15:00 hôm trước: trừ lượt, không cộng ngày |
| 01/11 | BL48 | "Bảo đảm đặt được" là kịp hạn đặt, không bảo đảm tutor có giờ trống |
| 01/11 | BL43 | Admin dùng Đăng nhập Google ngay; link email 24 giờ dự phòng, tắt được; không làm mật khẩu |
| 01/11 | BL44 | Bỏ email nhắc học viên Chủ nhật; thông báo trên trang học viên từ 00:00 thứ Bảy, khi tuần sau đã có giờ trống |
| 01/11 | BL45 | Không chặn tutor mở lịch sớm |
| 01/11 | Mới | Mỗi email xin link đăng nhập 1 lần mỗi giờ, mọi vai trò |
| 01/11 | Mới | Mỗi chunk chỉ giao PROGRESS.md; hướng dẫn và chính sách xuất khi anh yêu cầu |
| 01/11 | Mới | Sửa mọi lỗ hổng đã tìm ra (34 mục, bảng ở `plan/KE_HOACH_5J_5P.md` mục 4) |
| 01/11 | Mới | Ô ngày bắt đầu chỉ hệ thống ghi; admin sửa ngày kết thúc và ô ngày bù tay; sửa ô bị khoá hiện "Không thể chỉnh sửa" |
| 01/11 | BL32 | Lỗi kỹ thuật thêm lựa chọn "lỗi khách quan": trả lương và bù (5M) |
| 01/11 | Mới | Bỏ hẳn LEGACY (không học viên nào giữ); admin tự thêm gói; mang gói sang hệ thống mới, tự tạo mã còn thiếu |
| 01/11 | Mới | Lưu trữ 60 ngày cho mọi tab nhật ký và thông báo |
| 01/11 | Mới | Menu Chuyển hệ thống và đổi tài khoản admin@ |
| 01/11 | Mới | Đầu mọi file hướng dẫn ghi thay đổi so với bản trước |
| 01/11 | Mới | Đăng nhập: học viên, tutor link 15 phút bấm không giới hạn, phiên 30 ngày; admin link 24 giờ (dự phòng cho Đăng nhập Google); tất cả chỉnh được trong CONFIG |
| 01/11 | Mới | Nhắc tutor thứ Sáu 15:00, hạn thứ Bảy 22:00, đều chỉnh được |
| 01/11 | BL12 | Kế hoạch sau go live đã duyệt (Gemini 4 Argon qua Google AI Pro) |
| 29/10 | 5I mục 8 câu 1 | Xoá 2 hướng dẫn cũ khỏi project |
| 29/10 | Trả lời 22/10 | Làm cơ chế bù buổi thật; Hướng dẫn vận hành phủ mọi tình huống |
| 16/10 | `TU_VAN_15_10` Q4, Q5 | Không đóng băng; go live trên file PRODUCTION mới |
| 16/10 | 5G câu 2, 3 | Phiên tutor 30 ngày; email "Có đăng nhập mới" chỉ cho ADMIN |
| 18/10 | 5I | Trang quản trị song ngữ; ngày đã có buổi gập sẵn |
