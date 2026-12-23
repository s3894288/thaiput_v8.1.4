# Kế hoạch v9 (bản gộp, tự đủ): gỡ điểm nghẽn Apps Script, email SES sớm, chuyển lên Next.js + Supabase + Cloudflare

> **Ngày 12/12/2026.** File này THAY `plan/KE_HOACH_V9_CHI_TIET.md` (bản 1) và `plan/KE_HOACH_V9_TOI_UU_DIEU_PHOI.md` (bản 2); hai file đó bị xoá khỏi repo sau khi bộ mới vào. **Đọc trước:** `PROJECT_MEMORY.md` mục 3 và 5, `BACKLOG.md` (BL70 đến BL85, BL99 đến BL101), rồi mục 1 và mục 18 của file này. Môi trường chạy Claude Code tách ra hai file: `plan/V9_CLAUDE_CLOUD.md` (B, cloud claude.ai/code) và `plan/V9_CLAUDE_LOCAL_MAC.md` (C, MacBook của anh, kèm hướng dẫn chuyển từ cloud sang local). `plan/P0_BUOC_TUNG_BUOC.md` (anh làm từng bước cài AWS SES) giữ nguyên, đọc cùng mục 6.
>
> Trạng thái: kế hoạch v9 **chưa duyệt** (BACKLOG BL70 đến BL85). Hai nguồn gốc lập ngày 05/11/2026 và gộp tài liệu vào main ngày 28/11/2026 (main giữ code 8.1.4; code SES chưa áp). Giá và hạn mức kiểm 10 đến 11/2026, phải mở lại trang giá chính thức trước khi đăng ký từng dịch vụ. Điều kiện bắt đầu v9 giữ như cũ (mục 2, điểm 1).

## Thay đổi so với bản trước

24/12/2026: tên chunk email SES đổi từ 5S thành **5T**, vì 5S nay là chunk gói học và lịch tutor của bản 8.1.10. Bản 8.1.10 đã thêm đường gửi qua Resend, không đưa SES vào; số bản của chunk SES phải lấy sau 8.1.10. Phần còn lại của kế hoạch không đổi và vẫn chưa duyệt.

## Thay đổi so với bản 1 và bản 2

Mọi con số (giá, hạn mức, ngày, số lượng) giữ nguyên như hai bản gốc, trừ các chỗ nêu dưới đây, mỗi chỗ có lý do.

1. **Gộp.** Nơi bản 2 ghi đè bản 1 thì theo bản 2: hosting Cloudflare Workers thay Vercel (web qua vinext, dự phòng OpenNext; Worker `jobs` riêng bằng Hono; Hyperdrive, KV, R2, Turnstile); email Amazon SES ngay từ 5T thay Resend (Resend thành dự phòng); bỏ Google AI Pro, dùng Gemini CLI miễn phí; hạ tầng chạy thật 65 USD thành 35 USD mỗi tháng; công cụ AI lúc xây 60 USD thành 40 USD mỗi tháng. Các số của bản 1 vẫn nằm ở mục 4 để so. Các mục đã đổi theo bản 2 (chữ bản 1 giữ nguyên ở 5.5 cho Vercel, Cloudflare và SES, ở 6.5 cho Resend): mục 3 (hàng 1, 5, 8, 9, 10, 11), 5.1, 5.4, 7 (`registrations`, `mail_log`, `metrics`), 8.1 và 8.3, 9, 10 (bước 3 và 4), 12 (hàng 5T, S0, S2 S3, S10), 14 (điểm 1 và 4), 15 (hàng 3 và 6).
2. **Mốc v8 (lý do: PR 1 và PR 2 đã tách từ 27/11 và 28/11).** Bản 1 và bản 2 viết khi chỉ có một dòng v8 và gọi chunk email là "bản 8.1.5". Nay có hai gốc v8 (8.1.4 trên main, 8.1.9 trên nhánh PR 1) và các số 8.1.5 đến 8.1.9 đã dùng cho 5O, 5N, bản vá 8.1.8 và 5R của PR 1. Chunk email tên **5T**. Bản vá SES áp được lên 8.1.4 nhưng không áp được lên 8.1.9. Chi tiết ở mục 1.
3. **Tách môi trường Claude Code (lý do: anh yêu cầu 12/12).** Cột "Cách gọi" của làn Claude và các chỗ nói về phiên cloud chuyển sang B (cloud) và C (local Mac). Mục 13 giữ nguyên vai, quyền sửa file, kiểm làn bằng CI, vòng đời việc, nhịp tuần của bản 2.
4. **Cập nhật tình trạng đã đổi từ 05/11 (lý do: thực tế repo).** `test/unit.js`, `.gitignore`, GitHub Actions, `AGENTS.md`, `.clasp.json.example` đã có trên main (27/11 và 28/11), nên các dòng "việc ngay" và rủi ro nói thiếu `test/unit.js` được đánh dấu xong (mục 15, mục 17). Lịch ngày của `P0_BUOC_TUNG_BUOC.md` đã cũ, theo ghi chú đầu file đó.
5. **Mục 8.4 mới (lý do: gốc 8.1.9 có 59 luật).** Bản 1 ánh xạ 57 luật. `CLAUDE.md` của nhánh PR 1 thêm luật 58 (tô màu Sheets) và 59 (ảnh QR, gộp key trùng, tóm tắt nâng cấp, bộ thử nâng cấp). Mục 8.4 đề xuất cách ánh xạ hai luật đó bằng các cơ chế có sẵn của v9, không thêm công cụ.
6. **Chỗ hai nguồn nói khác nhau, ghi lại thay vì đổi số:** khởi đầu warm up email là 200 thư ngày đầu (mục 6.2, từ bản 2) và `MAIL_DAILY_CAP` 300 (P0, bước A10). Giữ cả hai; khi làm thật theo P0 vì là hướng dẫn thao tác viết sau (10/11); cả hai cùng tăng gấp đôi mỗi 2 ngày. Mốc tháng của kế hoạch tổng (mục 11) giữ nguyên số; vì P0 chưa chạy tới 12/12/2026, tính lại từ ngày anh duyệt, không đổi độ dài giai đoạn.
7. **Quan hệ với bản 01/11 (bản 1 ghi lại, giữ):** file này không thay `plan/KE_HOACH_SAU_GO_LIVE.md` (anh đã duyệt 01/11, BL12); nó chi tiết hoá từng sprint, thêm bước 0 làm ngay trong v8 (nay là SES), liệt kê 14 điểm nghẽn (mục 3), chốt kiến trúc ở mức bắt tay viết (mục 5 đến 10), giữ lộ trình S0 đến S16 (mục 12), ghi rõ những gì của v8 không chuyển (mục 8.3).
8. **Câu cần anh chốt:** BL70 đến BL85 giữ nguyên số; chữ trong bảng mục 16 là bản rút gọn, chữ đầy đủ ở `BACKLOG.md` main (chờ duyệt). Câu mới từ BL176 (mục 16, chép vào `BACKLOG.md` mục A; sau khi chép, câu mới của nhánh 8.1.9 và của kế hoạch v9 lấy từ BL182, câu mới của main vẫn từ BL102): gốc cho chunk SES, hai môi trường Claude, Node của CI, bảo vệ nhánh, ngày 01/03/2027 của clasp, `.gitignore` cho worktree.

## 1. Gốc v8 và mốc phiên bản

v9 lấy v8 làm đặc tả: hàm thuần, 40 kịch bản, tài liệu quyết định (`docs/01`, `docs/03`). Gốc v8 là một trong hai:

| Gốc | Trạng thái | Test (`npm test`) | Ghi chú |
|---|---|---|---|
| **8.1.4** | Đang chạy thật, nhánh `main`, gửi thư bằng GmailApp | 34/34, 46/46, 134/134, 48/48, 2/2 | Nguồn chuẩn tới khi PR 1 gộp |
| **8.1.9** | Nhánh PR 1 `claude/wizardly-gates-8xzfbn` (5O, 5N, vá 8.1.8, 5R), chưa chạy trên Google thật. Thành gốc chính thức SAU KHI thử STAGING không lỗi và gộp vào main (BACKLOG BL101 của main, anh chốt 12/12) | 34/34, 46/46, 228/228, 71/71, 2/2; `dist/` trùng `src/` | `CLAUDE.md` có 59 luật; BACKLOG riêng BL150 đến BL175; main dùng BL01 đến BL85 và BL96 đến BL101, câu mới của main từ BL102 (kế hoạch này dùng từ BL176 để không trùng nhánh nào) |

**Chunk SES (5T) và số phiên bản.** Bản 1 và bản 2 ghi "5T, bản 8.1.5". Số 8.1.5 đến 8.1.9 đã bị PR 1 dùng (5O 8.1.5 và 8.1.6, 5N 8.1.7, vá 8.1.8, 5R 8.1.9), nên câu đó không còn đúng với mọi gốc. Bản vá `handoff/EMAIL_SES_RESEND/01_code_5R_ses.patch` (tên file giữ 5R vì xuất trước khi đổi tên thành 5T) kiểm ngày 12/12/2026 bằng `git apply --check`:

| Gốc | Kết quả | Việc phải làm cho 5T |
|---|---|---|
| 8.1.4 | Áp được | Áp bản vá, mang số 8.1.5. Số này trùng 5O của PR 1: khi sau đó gộp PR 1 sẽ xung đột số bản và mã test (BL169 của nhánh PR 1) |
| 8.1.9 | KHÔNG áp được: hỏng ở `src/Config.gs`, `test/gas_mock.js`, `test/integration.js` | Viết lại chunk SES trên gốc 8.1.9, lấy số bản sau 8.1.9 (đề xuất 8.1.10; `PROJECT_MEMORY.md` mục 5 số 10 ghi "không dùng lại 8.1.5 đến 8.1.9"), mã test lấy mã trống kế tiếp; dùng bản vá và `handoff/EMAIL_SES_RESEND/README.md` mục 4 làm đặc tả |

Đề xuất (BL176): làm 5T trên gốc 8.1.9, sau khi PR 1 gộp, để khỏi gộp hai nhánh cùng sửa `MailTransport.gs`, `Setup.gs`, `integration.js`. Vì anh đã chốt 12/12 "bước 1: thử 8.1.9 và gộp, rồi kế hoạch v9", thứ tự này khớp. Tên dùng: chunk **5T**; không ghi "5R" cho SES (5R là gộp key trùng và QR của PR 1).

Số lượng test của v9: chép từ gốc nào thì lấy số của gốc đó (S2, S3 và các sprint sau). Gốc 8.1.9 có thêm test nâng cấp 8.1.4 lên 8.1.9 (I151 đến I158), không cần chuyển sang v9 (xem 8.4).

## 2. Nói thẳng trước khi làm (giữ nguyên 3 điểm của bản 01/11, thêm 2)

1. **Không chuyển chỉ vì muốn "xịn hơn".** Điều kiện bắt đầu v9 không đổi: v8 chạy ổn ít nhất 8 tuần sau chunk 9, hoặc chạm một ngưỡng trong mục 4.2, 4.4 của tư vấn 16/10 (`archive/TU_VAN_VA_KIEN_TRUC.md`): trên 300 học viên hoạt động mỗi tháng, trên 1.000 người nhận email mỗi ngày, p95 xem slot trên 3 giây trong 3 ngày, lỗi bận trên 0,5% lượt đặt mỗi tuần.
2. **Hạn mức công cụ AI là nút thắt thật** (Claude Pro bằng khoảng một phần năm Max). 16 tuần với Max, 20 đến 24 tuần với Pro.
3. **Người không viết code tự xây hệ thống có dữ liệu cá nhân là rủi ro:** bắt buộc test tự động, một vòng soát bảo mật bởi người thật, chạy bóng song song trước khi cắt chuyển.
4. **Mới:** riêng email thì **không cần chờ v9**. Điểm nghẽn hạn mức thư là điểm duy nhất chặn tăng trưởng ngay bây giờ (tài khoản dùng thử khoảng 100 thư mỗi ngày, trả phí 1.500) và v8 đã có chỗ cắm đường gửi khác. Làm ở 5T, khoảng 2 cửa sổ Claude, không đụng luật nghiệp vụ.
5. **Mới:** `CLAUDE.md` hiện ghi "không thêm máy chủ ngoài" (quyết định 16/10). Bước 0 chỉ thêm một dịch vụ gửi thư (không phải máy chủ chạy code), vẫn hợp luật 19 và BL31. Khi vào S0 của v9 mới sửa dòng chiến lược đó; tới lúc ấy v8 vẫn là hệ thống thật và `CLAUDE.md` của repo v8 giữ nguyên.

## 3. Điểm nghẽn của Apps Script + Sheets và cách gỡ trong v9

| # | Điểm nghẽn hiện tại (v8 đã phải né bằng gì) | Cách gỡ ở v9 |
|---|---|---|
| 1 | **Hạn mức email** MailApp 1.500 người nhận mỗi ngày, dùng thử khoảng 100; `sendMail_` ưu tiên `low` tự bỏ thư nhắc khi gần hết; marketing dừng ở `MARKETING_QUOTA_RESERVE` | Amazon SES từ 5T (bản 2, mục 6 của file này): 0,10 USD mỗi 1.000 thư, 1.500 thư mỗi ngày khoảng 5 USD mỗi tháng; thư trả về qua SNS. v9 dùng tiếp. Resend Pro 20 USD (50.000 thư mỗi tháng, không trần ngày; có báo đã tới, bị trả về, báo spam) là dự phòng (bản 1) |
| 2 | **Một khoá toàn hệ thống** `LockService` 30 giây: mọi lượt đặt, huỷ, duyệt xếp hàng; lỗi "hệ thống đang bận"; phải gom ghi `afterLock_`, `deferWrite_`, tối đa 2 lần lấy khoá | Giao dịch Postgres: khoá theo dòng (`SELECT ... FOR UPDATE` gói của học viên), chỉ mục duy nhất chống trùng slot và trùng ngày. Hai học viên đặt hai tutor khác nhau chạy song song |
| 3 | **Giới hạn 6 phút mỗi lần chạy:** lưu trữ cắt lô 3,5 phút, marketing dừng 4,5 phút, nhắc tutor có giới hạn giờ, `DONE_<việc>` để làm bù | Việc nền chạy theo hàng đợi (bảng `outbox`), mỗi lượt cron xử lý một lô, không có trần 6 phút ở mức hệ thống; việc dài chia lô tự nhiên |
| 4 | **Sheets làm database:** đọc cả tab mỗi lần (`table_`), không giao dịch, không kiểu dữ liệu (luật 22, 26: cột text, dấu nháy), 10 triệu ô, phải lưu trữ 60 ngày để tab nhỏ, `purgeRows_` phức tạp, admin sửa tay làm hỏng (onEdit trả lại, `pkgHealAllInLock_`) | PostgreSQL: kiểu dữ liệu, ràng buộc `CHECK`, khoá ngoại, chỉ mục; hàng triệu dòng không cần lưu trữ; không ai sửa tay vì mọi việc qua trang admin; nhật ký chỉ ghi thêm bằng quyền và trigger |
| 5 | **Trigger:** tối đa 20 mỗi tài khoản, nhịp tối thiểu 1 phút, lệch giờ, "Completed" chỉ là không ném lỗi (luật 9), 8 trigger phải tạo bằng menu 3 | Cron Triggers của Cloudflare Worker `jobs` gọi hàm việc nền; mỗi lượt ghi bảng `job_runs` (bắt đầu, kết thúc, số dòng, lỗi); trang health đọc bảng này; không cần tạo tay (bản 1 dùng Vercel Cron gọi `/api/jobs/<tên>` có khoá bí mật, bản 2 thay bằng Cloudflare) |
| 6 | **Web app HtmlService:** nhúng khung Google Sites, mỗi `google.script.run` mất 1 đến 3 giây, khởi động lạnh, không định tuyến thật, không SEO, phiên bằng token trong trình duyệt, Google Sites chặn chuyển trang (BL67) | Next.js trên tên miền riêng: trang render ở máy chủ, cookie phiên httpOnly, đường dẫn thật (`/hoc-vien`, `/tutor`, `/admin`), điện thoại tốt |
| 7 | **Đăng nhập tự viết:** link email, `AUTH` băm token, dự án phụ `companion/` ký chữ ký Google, `sessionLookup_` qua CacheService | Supabase Auth: link email và Google OAuth có sẵn, phiên và làm mới token đã được kiểm chứng; vai trò nằm ở bảng `profiles`; máy chủ Next.js vẫn là nơi duy nhất quyết định quyền (luật 6) |
| 8 | **Bộ đệm và hàng chờ bằng CacheService, Script Properties** (`LOGQ_`, `DONE_`, `MKT_RUN_`, `slots_v`, `cfg_ver`, hạn 21.600 giây) | Bảng Postgres (`job_marks`, `outbox`) và KV của Cloudflare (bộ đệm lưới slot theo tutor và tuần, bản 2); cần tốc độ hơn thì thêm Upstash Redis sau, không bắt buộc |
| 9 | **Idempotency** `idem_` + `rid` giữ trong CacheService (mất là gửi trùng) | Bảng `idempotency_keys (scope, rid) UNIQUE` và cột `bookings.request_id UNIQUE`: chống trùng ở mức dữ liệu; KV chỉ giữ lớp ngắn hạn (bản 2) |
| 10 | **Giám sát:** trang Executions, email lỗi cho admin 1 lần mỗi giờ, tab METRICS, nhịp tim `HB_<job>`, `?page=health` | Sentry (lỗi có ngữ nguyên vẹn), Workers Logs và Analytics của Cloudflare, log của Supabase, Better Stack hoặc UptimeRobot gọi `/api/health` mỗi phút, bảng `job_runs`; vẫn gửi email và thông báo cho admin như NOTIFY_RULES |
| 11 | **Phát hành:** dán `dist/` hoặc `clasp push`, chạy menu 1 bằng tay, thứ tự luật 38, sao lưu Releases, STAGING và PRODUCTION là hai file Sheets | Git: nhánh `main` lên production, nhánh `staging` lên staging; migration SQL chạy bằng GitHub Actions có bước duyệt tay cho production; Actions cũng là nơi duy nhất deploy Worker; rollback bằng deploy lại bản trước. Bản xem thử mỗi PR có sẵn ở Vercel; ở Cloudflare chưa kiểm, đo ở thử nghiệm S0 |
| 12 | **Test:** harness tự viết giả lập Google (`gas_mock.js`), luật 14 "không tốt bụng hơn Google" | Vitest cho hàm thuần (chép nguyên test vector và 40 kịch bản), test tích hợp chạy trên Postgres thật trong CI (`supabase start`), Playwright cho 3 cổng |
| 13 | **Ngôn ngữ:** V8 runtime nhưng viết kiểu ES5 (`var`, không module, không gói npm, không kiểu), 38 file gộp thành một `Code.gs` 12.000 dòng | TypeScript, module, gói npm, kiểu dữ liệu sinh từ schema (`supabase gen types`), lint và typecheck trong CI |
| 14 | **Sao lưu:** bản sao file Sheets hằng đêm vào Drive, file lưu trữ theo năm | Supabase: sao lưu hằng ngày (Pro), PITR tuỳ chọn; thêm `pg_dump` hằng đêm đẩy lên Google Drive của admin@ để giữ thói quen và có bản ngoài Supabase |

Giữ nguyên, không phải điểm nghẽn: Google Calendar và Meet (sự kiện trên `LESSON_CALENDAR_ID`, mã sự kiện cố định `lessonEventId_`, khách mời học viên và tutor), tài khoản admin@ Workspace, tên miền.

## 4. Tối ưu chi phí: bản 2 thắng bản 1

*Lập 05/11/2026, trả lời câu hỏi "đã tối ưu performance per price theo chuẩn pro chưa". Trả lời thẳng: **bản 1 (`KE_HOACH_V9_CHI_TIET.md`, đã gộp vào file này) chưa.** Nó an toàn cho người không viết code nhưng trả đắt ở 3 chỗ: hosting (gấp 4), email (gấp 4), công cụ AI (thừa 1 gói). Bản 2 sửa 3 chỗ đó và thêm phần điều phối ba công cụ; file này đã gộp cả hai. Giá kiểm 05/11/2026 bằng tìm kiếm web, nguồn ở mục 18.1; vẫn phải mở trang giá chính thức trước khi đăng ký.*

### 4.1 Bảng so sánh thẳng (bản 2 mục 1)

| Khoản | Bản 1 | Bản 2 (đề xuất) | Tiết kiệm mỗi tháng | Đánh đổi |
|---|---|---|---|---|
| Hosting web | Vercel Pro 20 USD **mỗi ghế** (2 đồng sáng lập vào dashboard = 40) | Cloudflare Workers Paid **5 USD cả tài khoản**, không tính ghế; gồm 10 triệu request, Cron Triggers, KV, Hyperdrive (pool kết nối Postgres), R2 10 GB miễn phí | 15 đến 35 | Next.js trên Cloudflare đi qua bộ chuyển (OpenNext hoặc vinext, Cloudflare khuyên vinext từ 02/2026, còn thực nghiệm). Cần 1 cửa sổ thử ở S0; thất bại thì về Vercel Pro |
| Database | Supabase Pro 25 | **Giữ Supabase Pro 25** cho production (sao lưu ngày, không tạm dừng, Auth, 10 USD compute credit, bật spend cap); **staging dùng dự án Free** (tạm dừng sau 7 ngày không dùng, bấm là chạy lại) | 0 (staging 0 thay vì 25) | Phương án tột cùng: Cloudflare D1 (có sẵn trong 5 USD) + tự viết đăng nhập: tổng 10 USD mỗi tháng nhưng mất Auth, Postgres, sao lưu có sẵn; xem 4.2 (bản 2 ghi 1.1) |
| Email | Resend Pro 20 (50.000 thư) | **Amazon SES: 0,10 USD mỗi 1.000 thư**; 1.500 thư mỗi ngày = 45.000 thư = khoảng 5 USD; vùng Singapore; không còn tầng miễn phí cho tài khoản mới | 15 | Cài đặt nhiều bước hơn (tài khoản AWS, xin ra khỏi sandbox 1 ngày, DKIM, SNS cho thư trả về); từ Apps Script phải ký SigV4 (khoảng 60 dòng, `Utilities.computeHmacSha256Signature`) |
| Ảnh chuyển khoản | Supabase Storage | Cloudflare R2 (10 GB miễn phí) hoặc Supabase Storage (Pro có 100 GB) | 0 | |
| DNS, chống bot, WAF | Namecheap DNS, tự đếm trong CacheService | DNS chuyển về Cloudflare (miễn phí): WAF, rate limit cơ bản, Turnstile chống bot ở form đăng ký và xin link (thay một nửa luật 37) | 0 | Một lần đổi nameserver |
| Giám sát | Sentry, Better Stack free | Giữ, cộng Workers Logs và Analytics có sẵn | 0 | |
| **Hạ tầng v9 chạy thật** | **65 USD** | **35 USD** (Cloudflare 5 + Supabase 25 + SES 5) | **30** | |
| Công cụ AI lúc xây | Claude Pro 20 + ChatGPT Plus 20 + Google AI Pro 20 = 60 | Claude Pro 20 + ChatGPT Plus 20 + **Gemini CLI miễn phí** (1.000 lượt mỗi ngày với tài khoản Google cá nhân, đủ cho vai đọc dài và viết chữ) = **40** | 20 | Gemini app trong gói AI Pro không cần cho việc này; nếu anh dùng AI Pro cho việc khác thì giữ |
| Nâng Claude Max | tuỳ chọn cả kỳ (+80) | Chỉ nâng Max 5x trong 2 tháng nặng nhất (S4 đến S10), +160 USD một lần | | Max không "rẻ hơn mỗi lượt", chỉ rút ngắn lịch; là quyết định về thời gian, không phải giá |

### 4.2 Ba mức để anh chọn (BL79, bản 2 mục 1.1)

| Mức | Hạ tầng mỗi tháng | Gồm | Hợp với |
|---|---|---|---|
| **Pro gọn (đề xuất)** | 35 USD | Cloudflare Workers + Supabase Pro + SES | Dữ liệu có tiền, cần sao lưu và đăng nhập có sẵn, người không viết code vận hành |
| An toàn tối đa | 65 USD (85 với 2 ghế) | Vercel Pro + Supabase Pro + Resend Pro | Không muốn thử bộ chuyển Cloudflare, muốn dashboard email đẹp |
| Tột cùng | 10 USD | Cloudflare Workers + D1 (SQLite) + SES, tự viết đăng nhập bằng link | Chỉ khi ngân sách là ràng buộc cứng; mất Auth, sao lưu ngày, Postgres, và tự chịu rủi ro đăng nhập (điểm 3 của "nói thẳng") |

Hiệu năng ở quy mô dự kiến (10 tutor, 400 học viên, khoảng 170 buổi mỗi ngày) là như nhau ở cả ba mức; chênh nhau ở độ an toàn và công sức vận hành, không ở tốc độ.

### 4.3 Cái gì KHÔNG nên tiết kiệm (bản 2 mục 1.2)

* Sao lưu ngày của Supabase Pro (lý do duy nhất không chọn Free cho production).
* Soát bảo mật bởi người thật một lần trước cắt chuyển (300 đến 800 USD).
* Spend cap Supabase bật; AWS Budget 10 USD có báo động; Cloudflare không có hoá đơn bất ngờ ở mức này.

### 4.4 Chi phí hằng tháng của bản 1 (giữ để so, KHÔNG còn là đề xuất)

*Bản 1 kiểm 11/2026, chưa gồm Workspace và tên miền đang trả. Con số hiện hành là cột "Bản 2" ở 4.1.*

| Khoản | Từ khi nào | USD mỗi tháng |
|---|---|---|
| Resend Pro | bước 0 (5T), chỉ khi cần trên 100 thư mỗi ngày | 20 |
| Supabase Pro (1 dự án production; staging có thể Free nhưng tự dừng sau 1 tuần không dùng) | S0 | 25 (PITR thêm nếu chọn, BL76) |
| Vercel Pro (1 ghế) | S0 | 20 |
| Sentry, Better Stack | S11 | 0 (gói free đủ) |
| Soát bảo mật người thật | S14, một lần | 300 đến 800 một lần |
| 3 công cụ AI trong lúc xây | S0 đến S16 | 60 (Pro) hoặc 140 đến 240 nếu nâng Claude lên Max |

Tổng hạ tầng chạy thật sau S15: khoảng 65 USD mỗi tháng. Trong lúc xây thêm 60 đến 240 USD mỗi tháng tiền công cụ.

## 5. Kiến trúc v9 (bản 2 thay hình của bản 1)

### 5.1 Sơ đồ

```
Cloudflare (1 tài khoản, 5 USD)
  ├── Worker "web":   Next.js qua vinext (dự phòng OpenNext), tên miền chính và staging.<tên miền>
  ├── Worker "jobs":  Hono + TypeScript thuần: Cron Triggers (outbox mỗi phút, reminder 15 phút, hourly, daily 06:00),
  │                   webhook SES (SNS: delivered, bounce, complaint), /health
  ├── Hyperdrive:     pool kết nối tới Postgres của Supabase (Workers không giữ kết nối lâu)
  ├── KV:             idempotency ngắn hạn, bộ đệm lưới slot theo tutor và tuần (tag để xoá)
  ├── R2:             ảnh chuyển khoản (bucket riêng tư, link ký thời hạn)
  ├── Turnstile, WAF, rate limiting: form công khai
  └── DNS
Supabase Pro: Postgres + Auth (link email, Google) + sao lưu ngày
Amazon SES (ap-southeast-1): email giao dịch và marketing; SNS → webhook jobs
Google Workspace admin@: Calendar API (service account uỷ quyền toàn miền), gọi bằng fetch + JWT ký WebCrypto, không dùng gói googleapis nặng
Sentry, Better Stack: miễn phí
```

**Vì sao tách Worker "jobs" khỏi Worker "web":** bộ chuyển Next.js trên Cloudflare còn đổi nhanh; việc nền (tiền, email, Calendar) không được phụ thuộc vào nó. Worker jobs là TypeScript thuần, chạy ổn định bất kể web dùng vinext, OpenNext hay chuyển về Vercel. Cả hai dùng chung `packages/core` và `packages/db`.

### 5.2 Nguyên tắc kiến trúc (chuyển từ luật v8, bản 1 mục 3)

**Nguyên tắc kiến trúc (chuyển từ luật v8):**

1. **Trình duyệt không bao giờ gọi Supabase trực tiếp.** Mọi đọc ghi qua máy chủ Next.js với khoá service role nằm ở biến môi trường máy chủ. RLS vẫn bật và viết chính sách cho từng vai trò để nếu một ngày có app điện thoại gọi thẳng thì vẫn an toàn. Đây là cách giữ luật 6 (không nhận `student_id` từ trình duyệt) đơn giản nhất.
2. **Luật nghiệp vụ là hàm thuần trong `packages/core`** (luật 7): nhận dữ liệu, trả kết quả, có `clock` truyền vào thay `getNow_` (luật 1), ngày là chuỗi `YYYY-MM-DD` và giờ là `HH:MM` (hết chuyện nửa đêm và 12:00 của luật 2, 3; timezone cố định `Asia/Ho_Chi_Minh` ở một chỗ).
3. **Một lượt ghi = một giao dịch.** Trong giao dịch: khoá dòng cần, đọc, kiểm luật bằng core, ghi, ghi `activity_log`, ghi `outbox`. Ngoài giao dịch không có gì chạy. Việc chậm (Calendar, email) do worker đọc `outbox` (thay `afterLock_`, `deferWrite_`, CalendarQueue). Luật 39 thành tự nhiên: dữ liệu đã commit thì không gì đổi kết quả được.
4. **Kết quả API** vẫn `{ ok, reason, message: { vi, en }, data }` (luật 23, 33) để chép lại test và mẫu chữ.
5. **Cấu hình, chữ, mẫu email ở bảng** (`config`, `content`, `email_templates`, `notify_rules`) với mặc định trong code như v8 (luật 13, 32, 33, 34); trang admin có màn sửa thay tab Sheets.

### 5.3 Thử nghiệm S0 và hiệu năng kỹ thuật (bản 2 mục 2)

**Thử nghiệm S0 (1 cửa sổ, quyết định hosting):** (1) dựng Next.js rỗng có Server Action lên Worker web bằng vinext; (2) Worker jobs gọi Postgres Supabase qua Hyperdrive trong giao dịch; (3) tạo 1 sự kiện Calendar bằng JWT ký WebCrypto; (4) gửi 1 thư SES bằng `@aws-sdk/client-sesv2`. Bốn việc xanh thì chốt Cloudflare; việc 1 đỏ sau 1 cửa sổ thì web về Vercel Pro (+20 USD), jobs vẫn ở Cloudflare.

**Hiệu năng kỹ thuật (mục tiêu đo ở S14):** p95 xem lưới slot dưới 500 ms (KV cache 60 giây theo tutor và tuần, xoá khi có booking), p95 đặt dưới 1,5 giây (1 giao dịch, 2 lần đi tới Postgres), 50 người đặt cùng lúc không lỗi bận (khoá dòng thay khoá toàn cục), cron lệch dưới 1 phút. Chỉ mục: `bookings (tutor_id, date, slot)`, `bookings (student_id, date)`, `student_packages (student_id, status)`, `outbox (run_after) WHERE done_at IS NULL`.

### 5.4 Lựa chọn kỹ thuật cụ thể (chốt để không bàn lại mỗi sprint)

| Việc | Chọn | Không chọn, vì |
|---|---|---|
| Hosting web | Cloudflare Worker `web`: Next.js qua vinext (dự phòng OpenNext), tên miền chính và `staging.<tên miền>` | Vercel Pro (20 USD mỗi ghế): chỉ khi thử nghiệm S0 đỏ |
| Việc nền | Cloudflare Worker `jobs` (Hono, TypeScript thuần): Cron Triggers + bảng `outbox`, `job_runs` | pg_cron trong Supabase: khó debug; Inngest, Trigger.dev: thêm dịch vụ |
| Next.js | bản ổn định mới nhất tại S0, App Router, TypeScript strict | Pages Router: cũ |
| Giao diện | Tailwind CSS + shadcn/ui, thiết kế đen trắng của 5O | Thư viện nặng (MUI) |
| Kiểm đầu vào | Zod ở mọi Server Action và Route Handler | Tin trình duyệt |
| Database | SQL migration trong `supabase/migrations`, kiểu sinh bằng `supabase gen types` | ORM (Prisma, Drizzle): thêm một lớp phải học; cân nhắc lại khi đội có người viết code |
| Giao dịch | hàm `withTx` dùng `pg` (node-postgres) qua Hyperdrive tới Postgres của Supabase (bản 1 ghi qua connection pooler, transaction mode; Hyperdrive là bộ gộp kết nối của Cloudflare, bản 2) | PostgREST của supabase-js: không có giao dịch nhiều câu |
| Đăng nhập | Supabase Auth: link email cho mọi vai trò, Google cho admin; cookie qua `@supabase/ssr` | Tự viết lại AUTH như v8 (BL72 nếu anh muốn giữ hạn link theo vai trò) |
| Email | Amazon SES (`@aws-sdk/client-sesv2`), SNS gửi delivered, bounce, complaint về webhook của Worker `jobs` | Resend: dự phòng, cùng chỗ cắm |
| Calendar | `fetch` + JWT ký WebCrypto với service account uỷ quyền toàn miền trên admin@ (một lần cài ở Admin Console); không dùng gói `googleapis` nặng | OAuth tay của admin@: token hết hạn khi đổi mật khẩu |
| Ảnh chuyển khoản | Cloudflare R2 (bucket riêng tư, link ký thời hạn) hoặc Supabase Storage (BL74) | |
| Chống bot, WAF, DNS | DNS chuyển về Cloudflare (miễn phí): WAF, rate limit cơ bản, Turnstile ở form đăng ký và xin link (thay một nửa luật 37) | |
| Lỗi, log | Sentry (Next.js SDK), Workers Logs, log cấu trúc JSON | |
| Thử tải | k6 chạy trên staging, kịch bản chép từ `loadtest/` | |
| Test | Vitest (core, server), Playwright (3 cổng), Postgres thật trong CI | jsdom giả lập như `test/ui.js` |

### 5.5 Phương án dự phòng Vercel (nguyên văn bản 1)

*Bản 2 thay Vercel bằng Cloudflare Workers; nếu thử nghiệm S0 (5.3) đỏ thì web về Vercel Pro (+20 USD mỗi tháng), Worker `jobs` vẫn ở Cloudflare. Phần dưới giữ nguyên chữ của bản 1 ở mọi chỗ mà các mục 3, 5.1, 5.4, 7, 8.1, 9, 10, 12, 14, 15 đã đổi sang Cloudflare và SES; dùng khi quay về Vercel (Resend dự phòng ở 6.5).*

#### 5.5.1 Sơ đồ kiến trúc của bản 1 (bản 1 mục 3)

```
Trình duyệt (học viên, tutor, admin)
    │  HTTPS, cookie phiên httpOnly
    ▼
Next.js (TypeScript, App Router) trên Vercel Pro, tên miền riêng
    ├── Server Components, Server Actions, Route Handlers: NƠI DUY NHẤT kiểm quyền và gọi database
    ├── packages/core: luật nghiệp vụ thuần (chuyển từ v8), không biết database
    ├── /api/jobs/*: cron (Vercel Cron) có khoá bí mật
    └── /api/webhooks/resend: báo thư tới, trả về
Supabase Pro
    ├── PostgreSQL: dữ liệu, ràng buộc, chỉ mục, trigger chỉ ghi thêm, RLS (lớp phòng vệ thứ hai)
    ├── Auth: link email, Google OAuth
    └── Storage: ảnh chuyển khoản (thay screenshot_url trên Drive)
Google Workspace admin@
    └── Calendar API (service account uỷ quyền toàn miền hoặc OAuth admin@): sự kiện, Meet, khách mời
Resend: email giao dịch và marketing (đã dùng từ bước 0)
Sentry, Better Stack: lỗi và nhịp sống; GitHub Actions: test, migration, deploy
```

#### 5.5.2 Bảng lựa chọn kỹ thuật của bản 1 (bản 1 mục 3)

**Lựa chọn kỹ thuật cụ thể (chốt để không bàn lại mỗi sprint):**

| Việc | Chọn | Không chọn, vì |
|---|---|---|
| Next.js | bản ổn định mới nhất tại S0, App Router, TypeScript strict | Pages Router: cũ |
| Giao diện | Tailwind CSS + shadcn/ui, thiết kế đen trắng của 5O | Thư viện nặng (MUI) |
| Kiểm đầu vào | Zod ở mọi Server Action và Route Handler | Tin trình duyệt |
| Database | SQL migration trong `supabase/migrations`, kiểu sinh bằng `supabase gen types` | ORM (Prisma, Drizzle): thêm một lớp phải học; cân nhắc lại khi đội có người viết code |
| Giao dịch | hàm `withTx` dùng `pg` (node-postgres) qua Supabase connection pooler (transaction mode) | PostgREST của supabase-js: không có giao dịch nhiều câu |
| Đăng nhập | Supabase Auth: link email cho mọi vai trò, Google cho admin; cookie qua `@supabase/ssr` | Tự viết lại AUTH như v8 (BL72 nếu anh muốn giữ hạn link theo vai trò) |
| Việc nền | Vercel Cron gọi `/api/jobs/*` + bảng `outbox`, `job_runs` | pg_cron trong Supabase: khó debug; Inngest, Trigger.dev: thêm dịch vụ |
| Email | Resend SDK, webhook `email.delivered`, `email.bounced`, `email.complained` | |
| Calendar | `googleapis` với service account và uỷ quyền toàn miền trên admin@ (một lần cài ở Admin Console) | OAuth tay của admin@: token hết hạn khi đổi mật khẩu |
| Lỗi, log | Sentry (Next.js SDK), log cấu trúc JSON | |
| Thử tải | k6 chạy trên staging, kịch bản chép từ `loadtest/` | |
| Test | Vitest (core, server), Playwright (3 cổng), Postgres thật trong CI | jsdom giả lập như `test/ui.js` |

#### 5.5.3 Repo, ba môi trường, CI/CD của bản 1 (bản 1 mục 6)

**Repo mới `thaiput_v9`** (giữ repo v8 nguyên làm bản đặc tả và để sửa lỗi v8 tới khi đóng):

```
apps/web/            Next.js (app/, components/, server/ (actions, jobs, webhooks), lib/)
packages/core/       luật thuần: time, slots, packages, compensation, assign, phone, content, templates, config
packages/db/         withTx, truy vấn có kiểu, kiểu sinh từ Supabase
supabase/            config.toml, migrations/*.sql, seed.sql (dữ liệu test), policies.sql
scripts/             import_sheets.ts (nhập từ v8), shadow_compare.ts (chạy bóng), export_sheets.ts (xuất xem)
tests/               core (Vitest, kèm 40 kịch bản), server (Postgres thật), e2e (Playwright), load (k6)
docs/                đặc tả chép từ v8 (01, 03), hướng dẫn vận hành v9, sổ tay sự cố
CLAUDE.md, PROGRESS.md, BACKLOG.md, NEXT.md
```

**Ba môi trường:**

| | Local | Staging | Production |
|---|---|---|---|
| Database | `supabase start` (Docker) | dự án Supabase riêng | dự án Supabase riêng (Pro) |
| Web | `next dev` | Vercel, nhánh `staging`, tên miền `staging.<tên miền>` | Vercel, nhánh `main`, tên miền chính |
| Email | Resend chế độ test (không gửi thật) hoặc hộp thư giả | Resend tên miền phụ `staging-mail.` chỉ gửi tới `@<tên miền>` và danh sách cho phép | Resend `mail.<tên miền>` |
| Calendar | giả lập | lịch thử trên admin@ | `LESSON_CALENDAR_ID` thật |
| Đăng nhập | tài khoản seed | thật | thật |

**GitHub Actions trên mỗi PR:** lint, typecheck, Vitest core và server (khởi động Postgres bằng `supabase start`), Playwright trên bản build, `supabase db diff` để chắc migration khớp. **Merge vào `staging`:** Vercel deploy, workflow chạy `supabase db push` lên staging. **Merge vào `main`:** workflow chờ duyệt tay (environment protection của GitHub) rồi `db push` production và Vercel deploy. Bí mật chỉ ở GitHub Secrets, Vercel và Supabase, không bao giờ trong repo (quy ước 6 của v8).

#### 5.5.4 Các dòng khác của bản 1 đã đổi sang bản 2 (chép nguyên, kèm vị trí)

Mỗi khối là nguyên văn các dòng bảng hoặc đoạn của bản 1; vị trí tương ứng trong file này ghi ở tiêu đề khối.

Bản 1 mục 1 (A mục 3), hàng 1, 5, 8, 9, 10, 11:

```text
| 1 | **Hạn mức email** MailApp 1.500 người nhận mỗi ngày, dùng thử khoảng 100; `sendMail_` ưu tiên `low` tự bỏ thư nhắc khi gần hết; marketing dừng ở `MARKETING_QUOTA_RESERVE` | Resend (bước 0, làm ngay trong v8): Pro 20 USD được 50.000 thư mỗi tháng, không trần ngày; có báo đã tới, bị trả về, báo spam. v9 dùng tiếp |
| 5 | **Trigger:** tối đa 20 mỗi tài khoản, nhịp tối thiểu 1 phút, lệch giờ, "Completed" chỉ là không ném lỗi (luật 9), 8 trigger phải tạo bằng menu 3 | Cron của Vercel gọi `/api/jobs/<tên>` có khoá bí mật; mỗi lượt ghi bảng `job_runs` (bắt đầu, kết thúc, số dòng, lỗi); trang health đọc bảng này; không cần tạo tay |
| 8 | **Bộ đệm và hàng chờ bằng CacheService, Script Properties** (`LOGQ_`, `DONE_`, `MKT_RUN_`, `slots_v`, `cfg_ver`, hạn 21.600 giây) | Bảng Postgres (`job_marks`, `outbox`) và bộ đệm của Next.js; cần tốc độ hơn thì thêm Upstash Redis sau, không bắt buộc |
| 9 | **Idempotency** `idem_` + `rid` giữ trong CacheService (mất là gửi trùng) | Bảng `idempotency_keys (scope, rid) UNIQUE` và cột `bookings.request_id UNIQUE`: chống trùng ở mức dữ liệu |
| 10 | **Giám sát:** trang Executions, email lỗi cho admin 1 lần mỗi giờ, tab METRICS, nhịp tim `HB_<job>`, `?page=health` | Sentry (lỗi có ngữ nguyên vẹn), log của Vercel và Supabase, Better Stack hoặc UptimeRobot gọi `/api/health` mỗi phút, bảng `job_runs`; vẫn gửi email và thông báo cho admin như NOTIFY_RULES |
| 11 | **Phát hành:** dán `dist/` hoặc `clasp push`, chạy menu 1 bằng tay, thứ tự luật 38, sao lưu Releases, STAGING và PRODUCTION là hai file Sheets | Git: nhánh `main` lên production, nhánh `staging` lên staging, mỗi PR có bản xem thử; migration SQL chạy bằng GitHub Actions có bước duyệt tay cho production; rollback bằng redeploy bản trước |
```

Bản 1 mục 4 (A mục 7), hàng `registrations`, `mail_log`, `metrics`:

```text
| `registrations` | REGISTRATIONS | `kind`, `admin_action`, ảnh chuyển khoản là đường dẫn trong Storage bucket riêng tư |
| `mail_log` | MAIL_LOG | thêm `provider_id`, `delivered_at`, `bounced_at`, `complained_at` (webhook Resend); `kind` giữ `MKT:<mã>` cho sổ chống gửi trùng marketing |
| `metrics` | METRICS | có thể bỏ, Sentry và Vercel đo thay; giữ nếu anh muốn báo cáo riêng |
```

Bản 1 mục 5 (A mục 8.1 và 8.3), hàng luật 6 24 35 36 37, luật 12 19 27 32 51, luật 41, và đoạn "Của v8 không chuyển":

```text
| 6, 24, 35, 36, 37 (requireRole_, hàm công khai, phiên, link, endpoint công khai) | `requireRole(role)` ở đầu mọi Server Action và Route Handler (test quét như I12); Supabase Auth; endpoint công khai (đăng ký, xin link) có rate limit theo IP và email trong bảng `rate_limits` hoặc Vercel WAF, không ghi gì khi đầu vào sai |
| 12, 19, 27, 32, 51 (email lô, sendMail_, mẫu, marketing) | `sendTpl(key, to, vars)` ghi một dòng `outbox` kind MAIL; worker gọi Resend; gom lô như v8; marketing là job đọc `marketing_emails` |
| 41 (bộ đệm) | cache của Next.js (`revalidateTag`) cho slot công khai; mọi quyết định ghi đọc trong giao dịch |
`DbTable`, `purgeRows_`, `purgeRecover_`, `appendRowsRaw_`, lưu trữ sang file theo năm (Archive.gs; thay bằng chính sách giữ nhật ký 12 tháng nếu muốn), `onEdit` trả lại ô hệ thống và `pkgHealAllInLock_` (không ai sửa tay), SystemMove.gs (thay bằng script nhập Sheets → Postgres một lần), Reset.gs (staging có lệnh `supabase db reset`), Release.gs sao lưu Releases, LoadTest.gs `doPost` (k6 gọi thẳng API staging bằng tài khoản `@loadtest.invalid`), `companion/` đăng nhập Google, `dist/` và `build_dist.js`, `MAIL_TRANSPORT` MAILAPP, GMAILAPP (chỉ còn Resend; muốn dự phòng thì thêm SES sau).
```

Bản 1 mục 7 (A mục 10), bước 3 và 4 của cắt chuyển:

```text
3. Đổi DNS tên miền sang Vercel; Google Sites giữ trang thông báo có link mới.
4. Bật cron v9, gửi email song ngữ "hệ thống mới, đăng nhập lại" cho ACTIVE (mẫu NEW_SYSTEM).
```

Bản 1 mục 8 (A mục 12), hàng 5T, S0, S2 S3, S10:

```text
| **5T** (trước v9, trong v8) | Email Resend (mục 2) | U mới, I133 mở rộng | 1.500 thư mỗi ngày trên PRODUCTION, 5 hộp thư nhận được |
| **S0** | Tài khoản Supabase, Vercel, Resend, Sentry, Better Stack; repo v9 theo mục 6; CI chạy test rỗng; `CLAUDE.md` v9 (chép luật mục 5); đo hạn mức 3 công cụ | | Trang "Xin chào" trên `staging.<tên miền>`, CI xanh |
| **S2, S3** | Chuyển core: Time, Phone, Packages (`pkgPlan_`, `pkgDailyTransition_`, `pkgPlanNewPurchase_`), Compensation, Assign (`buildTutorCandidates_`, `pickTutor_`), trạng thái buổi, `tutorSchedule_`; `config` mặc định; `content` và `email_templates` mặc định chuyển nguyên | `test/unit.js` (34, hiện thiếu trong repo, mục 11), `scenarios.js` 46 kịch bản | 46 kịch bản xanh trên core v9 |
| **S10** | `outbox` worker; Resend SDK + webhook; Calendar API với service account, `lessonEventId`, khách mời, Meet, admin khách `sendUpdates: 'none'`; cron: reminder 15 phút, hourly, daily 06:00, outbox mỗi phút; nhắc tutor và học viên theo tuần | I nhóm CalendarQueue, Jobs, Notify | Email Delivered trên webhook; Meet tạo đúng trên lịch thử; chạy lại job không tạo trùng |
```

Bản 1 mục 9 (A mục 14), điểm 1 và 4:

```text
1. **Giám sát và báo động:** Better Stack gọi `/api/health` mỗi phút (OK, STALE như 5G); Sentry gửi email khi có lỗi mới; `notify_` giữ NOTIFY_RULES; Resend báo bounce rate trên 2% là ngừng marketing tự động.
4. **Sổ tay sự cố một trang** (từ mục GĐ3 của tư vấn 16/10): cron ngừng, Resend từ chối, Calendar hết hạn mức, Supabase tạm dừng, Vercel lỗi deploy; mỗi mục: dấu hiệu, lệnh kiểm, cách tạm, ai gọi.
```

Bản 1 mục 11 (A mục 15), hàng 3 và 6:

```text
| Hai hệ thống cùng gửi email và mời Calendar trong lúc chạy bóng | v9 staging chặn gửi ra ngoài (danh sách cho phép ở Resend, Calendar lịch thử); v8 vẫn là nguồn tới S15 |
| Resend tên miền mới bị coi là spam tuần đầu | Warm up 2 tuần ngay ở 5T (sớm hơn v9 nhiều tháng), DMARC `p=none` rồi `quarantine` |
```

## 6. Bước 0 (ngay trong v8): email qua bên thứ ba, chunk 5T, làm SES một lần

**Mục tiêu (bản 1):** hệ thống gửi được 1.500 thư mỗi ngày trở lên ngay, không phụ thuộc tuổi tài khoản Workspace; thư đi từ tên miền riêng có SPF, DKIM, DMARC; biết thư nào bị trả về.

Bản 1 đề xuất Resend ở 5T rồi có thể đổi SES ở v9: trả 20 USD mỗi tháng và chuyển hai lần. Bản 2: **SES một lần, dùng từ 5T tới hết v9** (BL80 thay BL70).

### 6.1 So sánh dịch vụ

| | Amazon SES (chọn) | Resend (dự phòng) | Postmark |
|---|---|---|---|
| Giá cho khoảng 1.500 thư mỗi ngày (45.000 mỗi tháng) | 0,10 USD mỗi 1.000 thư, khoảng 5 USD; không còn tầng miễn phí cho tài khoản mới | Pro 20 USD, 50.000 thư mỗi tháng, không trần ngày; Free 3.000 thư mỗi tháng nhưng trần 100 mỗi ngày (chỉ thử trên STAGING) | 15 USD cho 10.000 thư; deliverability rất tốt |
| Cài đặt | Nhiều bước: tài khoản AWS, ra khỏi sandbox (khoảng 24 giờ), IAM, DKIM, SNS | Ít bước: tài khoản, 3 bản ghi DNS, khoá API | |
| Gọi từ Apps Script | Phải ký SigV4 (khoảng 60 dòng, `Utilities.computeHmacSha256Signature`) | Một lệnh HTTP, `Authorization: Bearer <khoá>` | |
| Báo thư tới, trả về | SNS gửi email về admin (v8); webhook ở v9 | Trang quản lý có sẵn; webhook ở v9 | |
| Dùng tiếp ở v9 | Có (Worker `jobs` gọi SES) | Có | |

### 6.2 Việc của anh Chris (bản 2 mục 3; lệnh và hình từng bước ở `plan/P0_BUOC_TUNG_BUOC.md` A2 đến A12)

| Bước | Ai | Thời gian |
|---|---|---|
| Tạo tài khoản AWS bằng admin@, bật MFA, AWS Budget 10 USD có email báo | anh Chris | 30 phút |
| SES vùng ap-southeast-1: Verified identity cho `mail.<tên miền>` (Easy DKIM 3 bản ghi CNAME + MAIL FROM `bounce.mail.<tên miền>` 2 bản ghi), DMARC `p=none` | anh Chris, DNS ở Namecheap hoặc Cloudflare | 30 phút, chờ xác minh tới 72 giờ |
| Xin ra khỏi sandbox: ghi mục đích "thư xác nhận và nhắc lịch học cho học viên đã đăng ký, có opt out", ước 2.000 thư mỗi ngày | anh Chris | 1 ngày chờ |
| IAM user chỉ quyền `ses:SendEmail` cho identity đó; khoá vào Script Properties `SES_KEY`, `SES_SECRET` | anh Chris | 10 phút |
| `MailTransport.gs`: transport `SES`, ký SigV4 (hàm thuần `sesSign_` có test với vector mẫu của AWS), gọi `UrlFetchApp` tới `email.ap-southeast-1.amazonaws.com/v2/email/outbound-emails`; lỗi thì tự gửi lại GmailApp + MAIL_FALLBACK; `mailBudget_` = `MAIL_DAILY_CAP` trừ số MAIL_LOG hôm nay transport SES; I133 quét thêm `amazonaws.com` | Claude | 2 cửa sổ |
| Thư trả về trong v8: SNS topic → đăng ký email tới admin@ (không cần webhook, luật 48); v9 nhận SNS qua Worker jobs | anh Chris | 10 phút |
| Kiểm 5 loại hộp thư (BL69), warm up: ngày đầu 200 thư, tăng gấp đôi mỗi 2 ngày | anh Chris | 1 tuần |

Dự phòng nếu AWS từ chối ra khỏi sandbox (hiếm với mục đích rõ): Resend Pro 20 USD theo 6.5, cùng chỗ cắm, đổi 1 ô CONFIG. Giữ `GMAILAPP` làm đường lùi: đổi lại một ô CONFIG là quay về, không cần dán lại code.

### 6.3 Việc của code (Claude, khoảng 2 cửa sổ)

* `src/MailTransport.gs`: thêm transport `SES`. Chữ ký AWS Signature V4 viết thành hàm thuần (có test với vector mẫu của AWS), gọi `UrlFetchApp` tới `email.ap-southeast-1.amazonaws.com/v2/email/outbound-emails` (API SES v2). Giờ ký lấy từ `realNowMs_()` (ngoại lệ luật 1, vì AWS từ chối chữ ký lệch quá 15 phút). Lỗi (mạng, mã khác 2xx, thiếu khoá) thì tự gửi lại bằng GmailApp và ghi `MAIL_FALLBACK`, thông báo `MAIL_FAILED` tối đa 1 lần mỗi giờ; cả hai hỏng thì `MAIL_FAILED`, không ném lỗi (luật 27, 39).
* Khoá ở Script Properties `SES_KEY`, `SES_SECRET`, `SES_REGION` (mặc định `ap-southeast-1`), KHÔNG ở CONFIG. CONFIG mới: `MAIL_TRANSPORT` nhận thêm `SES`; `MAIL_FROM_ADDRESS` (trống = `no-reply@mail.<tên miền của ADMIN_EMAIL>`); `MAIL_DAILY_CAP` mặc định 1400 (0 = không giới hạn).
* `mailBudget_()` với SES = `MAIL_DAILY_CAP` trừ số thư đã gửi qua SES hôm nay (bộ đếm theo ngày trong CacheService, mất thì đếm lại MAIL_LOG cột `transport = SES` một lần). `MAIL_LOW_QUOTA_RESERVE` và `MARKETING_QUOTA_RESERVE` tự tính trên số này. Hạn mức này cũng là bảng 5 dòng ở menu 2 mà BL69 đang chờ: làm chung.
* Menu 2: LỖI khi `MAIL_TRANSPORT = SES` mà thiếu khoá; menu Email, Kiểm tra gửi email hiện đường gửi thật. Quyền `script.external_request` thêm vào `appsscript.json` (quyền đổi: báo trong PROGRESS theo quy ước 1, Google hỏi cấp lại ở menu 1).
* Không làm webhook trong v8: `doPost` theo luật 48 chỉ dành cho cổng thử tải STAGING. Thư trả về đi qua SNS tới email admin@ (anh sửa email học viên bằng tay); v9 mới nhận webhook qua Worker `jobs`.
* Email marketing (Marketing.gs) đi cùng đường, giữ `MARKETING_QUOTA_RESERVE`; với SES có thể hạ reserve vì hạn mức rộng.
* Test: `sigV4_` khớp vector mẫu của AWS, gửi qua SES với máy chủ giả (mã 200, 400, 429, 500, mất mạng, thiếu khoá), hạn mức và bộ đếm, menu 2 báo LỖI thiếu khoá; I133 mở rộng quét thêm `amazonaws.com` (ngoài `MailTransport.gs` không file nào gọi `UrlFetchApp`). Bản vá cũ dùng I136 đến I138; nhánh đích đã dùng mã nào thì lấy mã trống kế tiếp.
* **Giới hạn đã biết:** chưa gửi thật qua AWS lần nào; lần gửi đầu trên STAGING là lần kiểm thật (lỗi thì thư tự đi GmailApp, không mất thư). Thêm `REMINDER_MODE = PER_LESSON | MORNING_ONLY` giảm khoảng 40% thư nhắc làm ở v9, không bắt buộc (BL80).

### 6.4 Cách đưa 5T vào từng gốc v8

Gốc 8.1.4 (nếu anh chọn làm ngay trên main, BL176 phương án b):

```bash
git checkout -b <nhánh-mới> origin/main
```

```bash
git apply --check handoff/EMAIL_SES_RESEND/01_code_5R_ses.patch
```

```bash
git apply handoff/EMAIL_SES_RESEND/01_code_5R_ses.patch
```

```bash
npm ci && npm test && npm run build
```

Sau khi áp: số bản thành 8.1.5 (sửa tay nếu nhánh đích đã khác; luật 49), commit cả `dist/` (luật 28). Gốc 8.1.9 (đề xuất): `git apply --check` hỏng như mục 1, nên viết lại trên gốc 8.1.9 với số bản sau 8.1.9. Bản vá thứ hai `02_test_unit_js.patch` KHÔNG áp (main dùng `test/unit.js` gốc, BL85).

### 6.5 Phương án dự phòng Resend (nguyên văn bản 1 mục 2, dùng khi AWS từ chối)

*Bản 2 đổi đề xuất sang SES; phần dưới giữ để có đường lùi. "Việc của code" ở đây cùng chỗ cắm với SES; cũng có thể bổ sung `RESEND` vào `MAIL_TRANSPORTS_` như mô tả.*

**Chọn dịch vụ (BL70):** đề xuất **Resend**. Lý do: API một lệnh HTTP, tài liệu dễ, gói Free 3.000 thư mỗi tháng nhưng trần 100 mỗi ngày (chỉ để thử trên STAGING); gói Pro 20 USD mỗi tháng 50.000 thư, không trần ngày, dùng cho PRODUCTION. Phương án khác: Postmark (giá theo 10.000 thư, deliverability rất tốt), Amazon SES (rẻ nhất, cài đặt khó hơn cho người mới). Cả ba đều dùng được cùng một chỗ cắm.

**Việc của code (Claude, khoảng 2 cửa sổ):**

1. `MailTransport.gs`: thêm `RESEND` vào `MAIL_TRANSPORTS_`; `mailDeliver_` gọi `UrlFetchApp.fetch('https://api.resend.com/emails')` với khoá `RESEND_API_KEY` trong Script Properties (không ghi vào CONFIG vì CONFIG tutor không xem nhưng admin chép tab dễ lộ), `from` là `MAIL_FROM_NAME <booking@mail.<tên miền>>`, `reply_to` là `ADMIN_EMAIL`, gửi cả HTML và bản chữ thuần (`mailPlainText_` đã có), gắn `tags` = kind để tra trong Resend. Resend trả lỗi (mạng, 4xx, 5xx) thì tự gửi lại bằng GmailApp và ghi MAIL_FALLBACK như cơ chế thiếu quyền hiện có (1 thông báo mỗi giờ). Chỉ file này được gọi `UrlFetchApp` tới dịch vụ thư; test I133 mở rộng quét thêm `api.resend.com`.
2. `mailBudget_` khi transport là RESEND: hạn mức = `MAIL_DAILY_CAP` (CONFIG, mặc định 1.400 cho Pro, 90 cho Free) trừ số dòng MAIL_LOG hôm nay có cột `transport = RESEND` (đếm qua `logAppend_` không được, cần đếm nhanh: giữ bộ đếm theo ngày trong CacheService, mất thì đếm lại MAIL_LOG một lần). Hạn mức này cũng là bảng 5 dòng ở menu 2 mà BL69 đang chờ: làm chung.
3. Menu Email → Kiểm tra gửi email: hiện đường gửi thật (đã có `LAST_MAIL_TRANSPORT_`), thêm mục "Kiểm Resend" gửi 1 thư tới ADMIN_EMAIL và đọc trạng thái qua API `GET /emails/{id}` (delivered, bounced).
4. Không làm webhook trong v8: `doPost` theo luật 48 chỉ dành cho cổng thử tải STAGING. Thư bị trả về đọc bằng API khi admin bấm kiểm (hoặc `hourlyJob` đọc 20 thư gần nhất, ghi MAIL_BOUNCED vào NOTIFICATIONS). v9 mới nhận webhook.
5. Email marketing (Marketing.gs) đi cùng đường, giữ `MARKETING_QUOTA_RESERVE`; với Resend có thể hạ reserve vì hạn mức rộng.
6. Test: U mới cho `mailDeliver_` RESEND (mock `UrlFetchApp` trả 200, 429, 500, mất mạng), I mới cho fallback và MAIL_LOG ghi `transport = RESEND`, I133 mở rộng. `appsscript.json` đã có quyền `script.external_request`? Nếu chưa thì thêm (đổi quyền, báo trong PROGRESS theo quy ước 1).

**Việc của admin (anh Chris, khoảng 1 giờ, theo mẫu mục 4 của `docs/06_HUONG_DAN_TEN_MIEN_WORKSPACE.md`):**

1. Đăng ký resend.com bằng admin@, chọn Pro khi lên PRODUCTION.
2. Domains → Add → `mail.<tên miền>` (tên miền phụ, để tiếng xấu nếu có không ảnh hưởng thư tay của admin@). Chép 3 bản ghi DNS (MX cho bounce, TXT SPF, TXT DKIM) sang Namecheap. Thêm DMARC `_dmarc.mail.<tên miền>` với `p=none` trước, sau 2 tuần đổi `p=quarantine`.
3. Chờ Verified (vài phút tới vài giờ). API Keys → tạo khoá "Sending access" chỉ cho tên miền đó, dán vào Script Properties `RESEND_API_KEY` (hướng dẫn có hình).
4. STAGING: CONFIG `MAIL_TRANSPORT = RESEND`, chạy Kiểm tra gửi email, kiểm thư tới 5 loại hộp thư (BL69). Rồi PRODUCTION.
5. Giữ `GMAILAPP` làm dự phòng; đổi lại một ô CONFIG là quay về.

**Rủi ro:** thư từ tên miền phụ mới có "tuổi" 0, hai tuần đầu nên gửi dần (Resend có hướng dẫn warm up); `reply_to` về admin@ nên học viên trả lời vẫn vào hộp admin; Calendar vẫn mời khách bằng Google (hạn mức lời mời ra ngoài tên miền riêng, không liên quan Resend).

## 7. Mô hình dữ liệu Postgres (ánh xạ từ `src/Schema.gs`)

Mã cũ (`S0001`, `T001`, `SP00012`, `BK000123`, `AV000045`) **giữ nguyên ở cột `code`** duy nhất, vì: học viên và tutor quen, email và Calendar đã ghi mã, `lessonEventId_` suy từ mã buổi nên v9 cập nhật đúng sự kiện Calendar cũ không tạo trùng. Khoá chính kỹ thuật là `bigint identity`. Mã mới sinh bằng sequence theo tiền tố (`ID_FORMAT` v8), không bao giờ cấp lại số cũ (luật 46, ID_FLOOR_).

| Bảng v9 | Từ tab v8 | Điểm chính |
|---|---|---|
| `profiles` | USERS | `role` enum (STUDENT, TUTOR, ADMIN), `email citext UNIQUE`, `status` enum, `lang`, `marketing_opt_out`, `color_id`, `meet_room`, `rate_vnd`, liên kết `auth.users.id` khi người đó đã đăng nhập lần đầu. Số điện thoại lưu `E.164` hoặc nguyên văn như luật 16 (hàm `normalizePhone` chuyển sang core) |
| `packages` | PACKAGES | `type` enum (DAYS, SESSIONS), `CHECK (days > 0 OR sessions > 0)`, `active`, `price_vnd`; giá 0 vẫn là "liên hệ Zalo" (5K) |
| `registrations` | REGISTRATIONS | `kind`, `admin_action`, ảnh chuyển khoản là đường dẫn trong bucket riêng tư (Cloudflare R2 hoặc Supabase Storage, BL74) |
| `student_packages` | STUDENT_PACKAGES | `status` enum (INACTIVE, ACTIVE, QUEUED, EXPIRED), `start_date`, `end_date`, `start_date_locked`, `start_booking_id`, `suspended_days`, `comp_days`, `comp_days_admin`; `CHECK (end_date >= start_date)`; chỉ mục `(student_id, status)` |
| `payments` | PAYMENTS | chỉ ghi thêm: trigger `BEFORE UPDATE OR DELETE` ném lỗi (luật 10) |
| `availability` | AVAILABILITY | `slot time`, `status` enum (OPEN, CANCEL_PENDING, CANCELLED, BLOCKED); `UNIQUE (tutor_id, date, slot)` |
| `bookings` | BOOKINGS | `status` enum 11 giá trị như `BOOKING_STATUS`; `request_id UNIQUE`; `tech_fault` enum; cột Calendar `event_id`, `meet_link`, `cal_state`; **chỉ mục duy nhất một phần** `(tutor_id, date, slot) WHERE status IN (HOLDING_STATUSES)` và `(student_id, date) WHERE status IN (CONSUMING_STATUSES)` (khi `MAX_BOOKINGS_PER_DAY` giữ 1; nếu anh đổi thành nhiều hơn thì kiểm trong giao dịch thay cho chỉ mục); không xoá (trigger như payments, chỉ đổi trạng thái) |
| `activity_log` | ACTIVITY_LOG | chỉ ghi thêm, `detail jsonb`, chỉ mục `(time)`, `(entity, entity_id)`; con trỏ phân trang `(time, id)` thay `{ ts, sig, n }` |
| `mail_log` | MAIL_LOG | thêm `provider_id`, `delivered_at`, `bounced_at`, `complained_at` (webhook SES qua SNS; Resend nếu dùng dự phòng); `kind` giữ `MKT:<mã>` cho sổ chống gửi trùng marketing |
| `notifications`, `notify_rules` | NOTIFICATIONS, NOTIFY_RULES | như v8, `read boolean` |
| `config`, `meta` | CONFIG, META | `value text`, mặc định trong `packages/core/config.ts`; `cfg()` ép kiểu theo khai báo (hết luật 22) |
| `content`, `email_templates`, `marketing_emails` | CONTENT, EMAIL_TEMPLATES, MARKETING_EMAILS | như v8; quy ước "trống = mặc định, `-` = cố ý trống" (luật 34) giữ để admin không học lại |
| `metrics` | METRICS | có thể bỏ, Sentry và Workers Logs, Analytics đo thay (bản 1 ghi Sentry và Vercel); giữ nếu anh muốn báo cáo riêng |
| `outbox` | (afterLock_, deferWrite_, CalendarQueue, LOGQ_) | `kind` (MAIL, CALENDAR_CREATE, CALENDAR_UPDATE, CALENDAR_CANCEL, NOTIFY), `payload jsonb`, `run_after`, `attempts`, `last_error`, `done_at`; worker lấy bằng `FOR UPDATE SKIP LOCKED` |
| `idempotency_keys` | (idem_ trong CacheService) | `(scope, rid) UNIQUE`, `response jsonb`, hết hạn 24 giờ |
| `job_runs`, `job_marks` | (HB_, DONE_ trong Script Properties) | lượt chạy cron và dấu "đã làm việc tuần này" |
| `login_links` | AUTH | chỉ cần nếu chọn BL72 phương án giữ hạn link theo vai trò; mặc định dùng Supabase Auth, không có bảng này |

Cột sinh từ công thức (`contact_link`, HYPERLINK) không còn: trang web dựng link Zalo lúc hiển thị.

## 8. Ánh xạ luật `CLAUDE.md` sang v9

*Bản 1 ánh xạ 57 luật của 8.1.4. Gốc 8.1.9 có 59 luật; hai luật thêm xem 8.4.*

### 8.1 Luật giữ nguyên nghĩa, đổi cơ chế

| Luật v8 | Cơ chế v9 |
|---|---|
| 1, 2, 3, 4 (getNow_, ngày nửa đêm, tháng từ 0, timezone) | `clock` truyền vào core; kiểu `date` và `time` của Postgres; mọi so sánh ngày bằng chuỗi `YYYY-MM-DD`; `SIM_NOW` của STAGING thành biến môi trường `SIM_NOW` chỉ nhận ở staging |
| 5, 25, 42, 53 (khoá, gom ghi, ghi theo số hàng, mở lại DB trong khoá) | một giao dịch `withTx`; khoá dòng `FOR UPDATE`; không còn số hàng |
| 6, 24, 35, 36, 37 (requireRole_, hàm công khai, phiên, link, endpoint công khai) | `requireRole(role)` ở đầu mọi Server Action và Route Handler (test quét như I12); Supabase Auth; endpoint công khai (đăng ký, xin link) có rate limit theo IP và email trong bảng `rate_limits` hoặc Cloudflare WAF và Turnstile (bản 2; bản 1 ghi Vercel WAF), không ghi gì khi đầu vào sai |
| 8, 23, 27, 39 (ném lỗi, apiWrap_, email không ném, pha sau không đổi kết quả) | `apiWrap` ghi Sentry và trả `{ ok: false, reason: 'INTERNAL' }`; mọi pha sau qua `outbox` |
| 10, 11, 45, 52 (không xoá, ACTIVITY_LOG, logAppend_, logMenu_) | trigger chống xoá; `activity_log` ghi trong cùng giao dịch, hết chuyện hàng chờ LOGQ_ |
| 12, 19, 27, 32, 51 (email lô, sendMail_, mẫu, marketing) | `sendTpl(key, to, vars)` ghi một dòng `outbox` kind MAIL; worker gọi SES (bản 1: Resend); gom lô như v8; marketing là job đọc `marketing_emails` |
| 13, 22, 34 (cfg_, cột text, trống và `-`) | `cfg()` có kiểu; không còn ô Sheets |
| 17, 18, 20, 29 (Calendar: hàng đợi, không ghi email học viên, guestsCanSeeOtherGuests, admin khách Meet) | `outbox` kind CALENDAR_*; `lessonEventId` giữ nguyên công thức; cùng tham số `sendUpdates`, `guestsCanSeeOtherGuests: false` |
| 31, 33, 50 (notify_, T.t song ngữ, ngôn ngữ người dùng) | `notify()` ghi `notifications` + `outbox`; i18n đọc từ `content` với mặc định trong code; `profiles.lang` |
| 40 (rid, idem_) | `idempotency_keys` + `request_id UNIQUE`; trình duyệt vẫn gửi `rid` |
| 41 (bộ đệm) | KV cache của Cloudflare (bản 2; bản 1: cache của Next.js `revalidateTag`) cho slot công khai; mọi quyết định ghi đọc trong giao dịch |
| 43 (điện thoại và 900px) | giữ, test Playwright hai cỡ |
| 47 (bảo trì OFF, READONLY, CLOSED) | `config.MAINTENANCE_MODE` đọc ở middleware; admin không bị chặn |
| 49 (phát hành, health) | GitHub Actions, migration; `/api/health` đọc `job_runs` |
| 54, 55, 57 (gói theo ngày, lịch tutor, khoá tutor) | chuyển nguyên hàm thuần `pkgPlan_`, `recomputeCompFor_`, `tutorWeekDeadline_`, `lockTutor_` sang core với cùng test |
| 56 (menu gọn, link rút gọn) | trang admin thay menu; `SHORT_URL_*` giữ ở `config` |

### 8.2 Luật mới của v9

* Không gọi database ngoài `withTx` hoặc `db.read`; không có service role ở phía client; test quét `apps/web` tìm `createClient(` sai chỗ.
* Mọi migration có bước `down` hoặc ghi rõ "không quay lại được" và cách sao lưu trước.
* Mỗi job có `job_runs` và có thể chạy lại không tạo trùng (idempotent), như hàng đợi Calendar v8.
* Không bao giờ ghi dữ liệu cá nhân vào Sentry (dùng `beforeSend` xoá email, số điện thoại).

### 8.3 Của v8 không chuyển (Postgres và máy chủ thật lo)

`DbTable`, `purgeRows_`, `purgeRecover_`, `appendRowsRaw_`, lưu trữ sang file theo năm (Archive.gs; thay bằng chính sách giữ nhật ký 12 tháng nếu muốn), `onEdit` trả lại ô hệ thống và `pkgHealAllInLock_` (không ai sửa tay), SystemMove.gs (thay bằng script nhập Sheets → Postgres một lần), Reset.gs (staging có lệnh `supabase db reset`), Release.gs sao lưu Releases, LoadTest.gs `doPost` (k6 gọi thẳng API staging bằng tài khoản `@loadtest.invalid`), `companion/` đăng nhập Google, `dist/` và `build_dist.js`, `MAIL_TRANSPORT` MAILAPP, GMAILAPP (chỉ còn SES; Resend dự phòng, bản 1 ghi ngược lại).

### 8.4 Luật 58 và 59 (chỉ có từ gốc 8.1.9), đề xuất ánh xạ

| Luật 8.1.9 | Nội dung | Ở v9 |
|---|---|---|
| 58 | Tô màu Sheets (`highlightSpecs_`), "chưa xử lý" = `admin_done_at` trống hoặc nhỏ hơn `result_at`, hàm thuần `adminHandled_`, báo buổi kẹt `PENDING_REASSIGN` | Không còn Sheets: màu và bộ lọc thành trạng thái trên trang admin. Hàm thuần `adminHandled_` chuyển sang `packages/core` với cùng test; báo buổi kẹt thành `notify()` (luật 31) |
| 59 | Ảnh QR chuyển khoản qua `BANK_QR_IMAGE`; gộp key trùng EMAIL_TEMPLATES, CONTENT (`dedupeDuplicateKeys_`); tóm tắt nâng cấp `RELEASE_NOTES_`, tab RELEASE_LOG, giao bền `RELEASE_PENDING`; bộ thử nâng cấp từ fixture 8.1.4 | Ảnh QR là tệp trong bucket (R2 hoặc Supabase Storage), URL ký thời hạn; key trùng bị chặn ở mức dữ liệu (`UNIQUE` trên cột key, như `idempotency_keys`); tóm tắt nâng cấp thành CHANGELOG song ngữ (mục 14, điểm 2) và migration có bước `down` (8.2); bộ thử nâng cấp thay bằng migration thử trên bản sao staging; không chuyển `RELEASE_LOG` sang v9 (luật 59 và luật 57 của 8.1.9 cũng không chép nó sang hệ thống mới) |

Khi gốc là 8.1.4 thì mục này không áp dụng.

## 9. Repo, môi trường, CI/CD

**Repo mới `thaiput_v9`** (giữ repo v8 nguyên làm bản đặc tả và để sửa lỗi v8 tới khi đóng):

```
apps/web/            Next.js (app/, components/, server/ (actions), lib/); chạy ở Worker "web"
apps/jobs/           Worker "jobs" (Hono, TypeScript thuần): cron, outbox, webhook SES, /health
packages/core/       luật thuần: time, slots, packages, compensation, assign, phone, content, templates, config
packages/db/         withTx, truy vấn có kiểu, kiểu sinh từ Supabase
supabase/            config.toml, migrations/*.sql, seed.sql (dữ liệu test), policies.sql
scripts/             import_sheets.ts (nhập từ v8), shadow_compare.ts (chạy bóng), export_sheets.ts (xuất xem)
tests/               core (Vitest, kèm 40 kịch bản), server (Postgres thật), e2e (Playwright), load (k6)
docs/                đặc tả chép từ v8 (01, 03), hướng dẫn vận hành v9, sổ tay sự cố
CLAUDE.md, PROGRESS.md, BACKLOG.md, NEXT.md
```

**Ba môi trường:**

| | Local | Staging | Production |
|---|---|---|---|
| Database | `supabase start` (Docker) | dự án Supabase riêng | dự án Supabase riêng (Pro) |
| Web | `next dev` | Cloudflare Worker, nhánh `staging`, tên miền `staging.<tên miền>` (Vercel nếu thử nghiệm S0 đỏ) | Cloudflare Worker, nhánh `main`, tên miền chính |
| Email | hộp thư giả (không gửi thật) | SES tên miền phụ `staging-mail.` chỉ gửi tới `@<tên miền>` và danh sách cho phép (bản 1 ghi cho Resend; cơ chế tương ứng ở SES là UNVERIFIED, kiểm ở S0) | SES `mail.<tên miền>` |
| Calendar | giả lập | lịch thử trên admin@ | `LESSON_CALENDAR_ID` thật |
| Đăng nhập | tài khoản seed | thật | thật |

**GitHub Actions trên mỗi PR:** lint, typecheck, Vitest core và server (khởi động Postgres bằng `supabase start`), Playwright trên bản build, `supabase db diff` để chắc migration khớp. **Merge vào `staging`:** workflow deploy Worker lên staging và chạy `supabase db push` lên staging. **Merge vào `main`:** workflow chờ duyệt tay (environment protection của GitHub) rồi `db push` production và deploy Worker. Deploy chỉ qua GitHub Actions. Bí mật chỉ ở GitHub Secrets, Cloudflare Secrets và Supabase, không bao giờ trong repo (quy ước 6 của v8).

## 10. Chuyển dữ liệu, chạy bóng, cắt chuyển (chi tiết S1, S12 đến S15)

**Nhập (`scripts/import_sheets.ts`):** đọc file Sheets v8 bằng Google Sheets API (service account chỉ đọc), ánh xạ cột theo tên, chuẩn hoá (ngày nửa đêm → `date`, giờ `'08:00'` → `time`, số điện thoại qua `normalizePhone`, `TRUE/FALSE` → boolean), upsert theo `code` (chạy lại không nhân đôi, như luật của SystemMove), ghi báo cáo đếm từng bảng và tổng kiểm (số buổi theo trạng thái, tổng tiền PAYMENTS, số gói ACTIVE) so với số đếm trên Sheets. Dòng không hợp lệ ghi vào `import_issues`, không bỏ qua im lặng (luật 8). Nhập cả file lưu trữ theo năm để nhật ký liền mạch.

**Chạy bóng 14 đêm (S12, S13):** mỗi đêm nhập lại bản sao v8, rồi `shadow_compare.ts` tính trên v9 và so với v8: hạn gói từng học viên (`pkgPlan`), slot còn trống 14 ngày tới cho từng tutor, báo cáo lương tháng, danh sách buổi cần nhắc hôm sau. Chênh lệch ghi ra bảng để Codex đọc, Gemini tổng hợp. Điều kiện: 7 đêm liền không chênh (giữ nguyên bản 01/11).

**Cắt chuyển (S15, cuối tuần, 3 giờ):**

1. v8 bật `MAINTENANCE_MODE = READONLY` (đã có ở 5G), tắt 8 trigger bằng menu 3 (hướng dẫn chunk 6).
2. Nhập lần cuối, kiểm đếm, chạy `shadow_compare` lần cuối phải bằng 0.
3. Đổi DNS tên miền sang Cloudflare Worker `web` (DNS đã ở Cloudflare từ P0; bản 1 ghi Vercel); Google Sites giữ trang thông báo có link mới.
4. Bật Cron Triggers của Worker `jobs`, gửi email song ngữ "hệ thống mới, đăng nhập lại" cho ACTIVE (mẫu NEW_SYSTEM).
5. Sự kiện Calendar đang có: không tạo lại; v9 chỉ cập nhật khi buổi đổi (cùng `lessonEventId`).
6. v8 giữ READONLY 30 ngày; quay lại = đổi DNS về Sites, tắt bảo trì, bật trigger. Không xoá file Sheets, file lưu trữ, Releases trong 12 tháng.

## 11. Kế hoạch tổng P0 đến P5 (gắn với lộ trình v8, bản 2 mục 4)

| Giai đoạn | Thời gian (ước, Claude Pro) | Việc | Điều kiện sang giai đoạn sau |
|---|---|---|---|
| **P0 · Trong v8** | 11 đến 12/2026, xen kẽ chunk 6, 7 | ~~Lấy lại `test/unit.js`, thêm `.gitignore`, GitHub Actions cho v8~~ (xong trên main 27/11 và 28/11); **5T email SES**; `AGENTS.md` dùng chung 3 công cụ (mục 13); đăng ký Cloudflare, Supabase, AWS, Sentry (chưa trả tiền); Gemini viết "bản luật v9" từ file 01, 03 và hàm thuần | v8 PRODUCTION chạy ổn 2 tuần (chunk 8); bản luật v9 anh duyệt |
| **P1 · Nền** | 01/2027, 4 tuần (S0 đến S3) | Thử nghiệm S0 chốt hosting; repo v9; migration; `import_sheets`; core TypeScript + 46 kịch bản | 46 kịch bản xanh; nhập đủ dữ liệu v8 |
| **P2 · Sản phẩm** | 02 đến 03/2027, 8 tuần (S4 đến S9) | Đăng nhập; cổng học viên; cổng tutor; trang admin | Mọi việc của hướng dẫn vận hành làm được trên web |
| **P3 · Nền tảng** | 04/2027, 3 tuần (S10, S11) | Worker jobs: outbox, SES, Calendar, cron; giám sát, sao lưu, health | Email Delivered qua SNS; Meet tạo đúng; báo động trong 5 phút |
| **P4 · Chạy bóng và cắt chuyển** | 05/2027, 5 tuần (S12 đến S15) | 14 đêm so sánh; k6; soát bảo mật người thật; cắt chuyển cuối tuần | 7 đêm không chênh; không lỗi CAO |
| **P5 · Chăm sóc** | 06/2027 | Đóng v8 sau 30 ngày; sổ tay sự cố; bàn giao đồng sáng lập thứ hai | 2 tuần không lỗi CAO |

Tổng khoảng 22 tuần từ 01/2027 với Claude Pro; nâng Max trong P2 và P3 thì khoảng 16 tuần, cắt chuyển cuối 04/2027. Điều kiện bắt đầu P1 giữ như bản 01/11: v8 ổn định hoặc chạm ngưỡng; P0 làm được ngay vì không đụng v8 đang chạy (trừ 5T, là một sub chunk bình thường của v8).

*Các mốc tháng là mốc của bản 2 (lập 05/11/2026). P0 chưa chạy tới 12/12/2026: tính lại từ ngày anh duyệt, giữ nguyên độ dài từng giai đoạn. Thứ tự anh chốt 12/12 trước P0 (`PROJECT_MEMORY.md` mục 5): (1) thử 8.1.9 trên STAGING rồi gộp PR 1 (BL101); (2) kế hoạch v9 này; (3) Claude Code chạy trên máy anh (C).*

## 12. Lộ trình sprint (giữ S0 đến S16 của bản 01/11, thêm việc cụ thể)

Thời gian như bản 01/11: 16 tuần với Claude Max, 20 đến 24 tuần với Pro. Vai trò: Claude viết, Codex soát và thử phá, Gemini đọc dài và viết chữ. Mỗi sprint kết thúc bằng bản chạy trên staging và một dòng `PROGRESS.md`.

| Sprint | Việc cụ thể | Test chép từ v8 | Điều kiện xong |
|---|---|---|---|
| **5T** (trước v9, trong v8) | Email SES (mục 6), gốc theo BL176 (đề xuất 8.1.9, mục 1) | U mới, I133 mở rộng | 1.500 thư mỗi ngày trên PRODUCTION, 5 hộp thư nhận được |
| **S0** | Tài khoản Supabase, Cloudflare, AWS (SES), Sentry, Better Stack; thử nghiệm S0 chốt hosting (mục 5.3); repo v9 theo mục 9; CI chạy test rỗng; `CLAUDE.md` v9 (chép luật mục 8); đo hạn mức 3 công cụ | | Trang "Xin chào" trên `staging.<tên miền>`, CI xanh |
| **S1** | Migration đầy đủ mục 7, RLS, trigger chống xoá, sequence mã; `import_sheets.ts`; kiểu sinh | Kiểm ràng buộc bằng dữ liệu bẩn (Codex) | Nhập đủ v8, số đếm khớp, chỉ mục duy nhất chặn trùng slot |
| **S2, S3** | Chuyển core: Time, Phone, Packages (`pkgPlan_`, `pkgDailyTransition_`, `pkgPlanNewPurchase_`), Compensation, Assign (`buildTutorCandidates_`, `pickTutor_`), trạng thái buổi, `tutorSchedule_`; `config` mặc định; `content` và `email_templates` mặc định chuyển nguyên | `test/unit.js` (34; có lại trên main từ 27/11, BL85 còn so hai bản), `scenarios.js` 46 kịch bản | 46 kịch bản xanh trên core v9 |
| **S4** | Supabase Auth: link email, Google; `profiles` liên kết; `requireRole`; cookie; đăng xuất mọi thiết bị; rate limit đăng ký và xin link; trang chọn ngôn ngữ lần đầu | I về phiên, DISABLED, link hết hạn | Test chứng minh học viên không đọc được dữ liệu người khác (cả qua API lẫn RLS) |
| **S5, S6** | Cổng học viên: trang chủ gói, lưới slot 14 ngày, đặt nhiều ngày trong một giao dịch, huỷ, gia hạn, hồ sơ, song ngữ, `rid` | I đặt và huỷ (I1 đến I40 nhóm đặt), UI 48 chuyển sang Playwright | Đặt, huỷ đúng luật trên điện thoại và 900px; hai người đặt cùng slot thì một thành công |
| **S7** | Cổng tutor: giờ rảnh theo tuần, xin huỷ, xác nhận kết quả (một và nhiều), thống kê | I nhóm tutor | Hạn tuần `tutorWeekDeadline` đúng |
| **S8, S9** | Trang admin thay mọi menu và dropdown Sheets: duyệt đăng ký và thanh toán (ảnh từ Storage), người dùng (khoá tutor, tạm khoá, đổi tutor), buổi (kết quả, lỗi kỹ thuật, bù), gói (sửa `comp_days_admin`), duyệt tutor huỷ, thông báo, nhật ký có con trỏ, CONFIG, CONTENT, EMAIL_TEMPLATES, marketing, báo cáo lương, bảo trì, kiểm tra gửi email | I nhóm admin (AdminApi), I106 quét `ad.act.*` | Làm được mọi việc của `HUONG_DAN_VAN_HANH.md` Phần C và I |
| **S10** | `outbox` worker; SES + webhook SNS; Calendar API với service account, `lessonEventId`, khách mời, Meet, admin khách `sendUpdates: 'none'`; cron: reminder 15 phút, hourly, daily 06:00, outbox mỗi phút; nhắc tutor và học viên theo tuần | I nhóm CalendarQueue, Jobs, Notify | Email Delivered qua SNS; Meet tạo đúng trên lịch thử; chạy lại job không tạo trùng |
| **S11** | `activity_log` đầy đủ, `job_runs`, `/api/health`, Sentry, Better Stack, `pg_dump` đêm lên Drive, chính sách giữ nhật ký, trang trạng thái nội bộ | | Báo động tới admin trong 5 phút khi cron ngừng |
| **S12, S13** | Chạy bóng 14 đêm (mục 10) | `shadow_compare` | 7 đêm liền không chênh |
| **S14** | k6 trên staging theo `HUONG_DAN_THU_TAI.md`; **soát bảo mật bởi người thật** thuê theo giờ (OWASP Top 10, RLS, rate limit, bí mật); sửa | | Không lỗi mức CAO; p95 xem slot dưới 1 giây, đặt dưới 2 giây ở 50 người đồng thời |
| **S15** | Cắt chuyển (mục 10) | | Mọi người đăng nhập được, buổi tuần đầu có Meet, email tới |
| **S16+** | Chăm sóc, đóng v8 sau 30 ngày, viết sổ tay sự cố, bàn giao đồng sáng lập thứ hai | | 2 tuần không lỗi CAO |

## 13. Điều phối ba công cụ: một repo, một luật, ba làn (bản 2 mục 5)

### 13.1 Nguyên tắc

1. **GitHub là bus điều phối duy nhất.** Không chat chuyển tay giữa công cụ. Việc = Issue; kết quả = PR; nhận xét = review trên PR. Người duy nhất bấm Merge là anh Chris.
2. **Một file luật cho cả ba:** `AGENTS.md` ở gốc repo (Codex đọc tên này mặc định). `CLAUDE.md` chỉ chứa một dòng `@AGENTS.md` (Claude Code nạp file nhập). Gemini CLI đặt `context.fileName = "AGENTS.md"` trong `.gemini/settings.json`. Sửa luật một chỗ, ba công cụ cùng thấy.
3. **Mỗi công cụ một làn, không giẫm file nhau cùng lúc:**

| | Claude Code | Codex (ChatGPT Plus) | Gemini CLI (miễn phí) |
|---|---|---|---|
| Vai | Thợ chính: code, test, migration | Người soát độc lập: review PR, thử phá, viết test đột biến | Người đọc dài và viết chữ: so đặc tả, tài liệu, song ngữ, mẫu email, hướng dẫn |
| Được sửa | `apps/`, `packages/`, `supabase/`, `tests/` | chỉ `tests/` (thêm test phá) trong PR riêng | chỉ `docs/`, `content/` (chữ song ngữ, mẫu email mặc định), `*.md` |
| Không được | merge; sửa luật trong `AGENTS.md` khi chưa có Issue | sửa code sản phẩm | sửa code, test |
| Cách gọi | phiên Claude Code, nhánh `claude/<việc>`: trên cloud (B, `plan/V9_CLAUDE_CLOUD.md`) hoặc tại MacBook (C, `plan/V9_CLAUDE_LOCAL_MAC.md`), mục 13.6 | Codex cloud nối GitHub: review tự động mỗi PR, hoặc bình luận `@codex review` ; Codex CLI tại máy cho thử phá | `gemini` tại máy hoặc GitHub Action hằng đêm (free tier 1.000 lượt mỗi ngày) |
| Kiểm được bằng CI | CI kiểm Claude PR không đụng `docs/` quá 20% dòng | CI kiểm Codex PR chỉ đụng `tests/` | CI kiểm Gemini PR chỉ đụng `docs/`, `content/`, `*.md` |

4. **Một cửa sổ Claude = một PR dưới 300 dòng, test xanh mới kết thúc.** `NEXT.md` ghi việc kế tiếp một dòng, file liên quan, test phải xanh (giữ luật 3 của bản 01/11).
5. **Việc lớn (đổi luật nghiệp vụ, đăng nhập, tiền, dữ liệu):** Codex review bắt buộc + 1 PR test phá trước khi anh merge. Việc nhỏ: CI xanh là đủ.

### 13.2 Vòng đời một việc

```
Issue (anh Chris hoặc Claude ở phiên kế hoạch, theo bảng sprint)
  → Claude Code: nhánh, code + test, PR nháp, tự theo dõi PR (cloud: B mục 8; local: C mục 8)
  → CI: typecheck, Vitest core, Vitest server trên Postgres thật (supabase start), Playwright, kiểm làn
  → Codex: review tự động trên PR; Claude sửa theo review; lặp tới khi Codex không còn mục đỏ
  → (việc lớn) Codex CLI mở PR "tests: thử phá <việc>" vào nhánh của Claude; Claude sửa cho xanh
  → Gemini (hằng đêm): đọc diff ngày, đối chiếu docs/SPEC_V9.md, mở PR docs nếu lệch; cập nhật hướng dẫn vận hành
  → anh Chris merge vào staging → tự deploy staging → anh thử 10 phút theo checklist của Issue
  → cuối tuần: PR staging → main (production), workflow chờ anh duyệt migration
```

### 13.3 MCP và quyền cho từng công cụ

| MCP | Claude Code | Codex | Gemini | Ghi chú |
|---|---|---|---|---|
| GitHub | đọc, tạo PR, bình luận (cloud: `gh api` REST vì GitHub MCP đã gỡ và GraphQL bị chặn, B mục 3; local: `gh` đầy đủ, C mục 3) | review, bình luận | tạo PR docs | Không công cụ nào có quyền merge |
| Supabase MCP `read_only=true`, `project_ref` = staging | có | có | không | Chỉ staging; Supabase ghi rõ MCP là công cụ phát triển, không trỏ vào production |
| Cloudflare MCP (logs, deploy status) | có (chỉ đọc) | không | không | Deploy chỉ qua GitHub Actions |
| Playwright MCP | có | có | không | Gỡ lỗi e2e trên staging |
| Context7 (tài liệu thư viện đúng phiên bản) | có | có | có | Giảm viết sai API Next.js, Supabase |
| Google Calendar, Gmail, Drive | có: connector claude.ai, có sẵn trong phiên cloud (B mục 5) và tự hiện ở máy khi đăng nhập bằng claude.ai (C mục 5) | không | không | Kiểm sự kiện Meet trên lịch thử; đọc Sheets v8 khi viết `import_sheets` |

Bí mật: không MCP nào cầm khoá production. Khoá SES, service account Calendar, Supabase service role chỉ nằm ở GitHub Secrets và Cloudflare Secrets.

*Cách thêm MCP cho Claude Code: `claude mcp add ...` tại máy; muốn phiên cloud cũng thấy thì ghi vào `.mcp.json` (`--scope project`) rồi commit (C mục 5, B mục 5). Phần MCP của Codex và Gemini giữ như bản 2.*

### 13.4 Nhịp tuần (gói Pro, mỗi công cụ hạn 5 giờ và trần tuần)

| Ngày | Claude | Codex | Gemini | anh Chris |
|---|---|---|---|---|
| Thứ Hai | Phiên kế hoạch 30 phút: đọc `PROGRESS.md`, tách 4 đến 6 Issue từ bảng sprint, ghi `NEXT.md` | | Tóm tắt tuần trước, cập nhật `docs/` | Duyệt Issue, trả BACKLOG |
| Thứ Ba đến Thứ Năm | 1 đến 2 cửa sổ mỗi ngày, mỗi cửa sổ 1 PR | Review mỗi PR khi mở; thứ Năm: thử phá việc lớn | Hằng đêm: quét lệch đặc tả | Merge vào staging, thử 10 phút mỗi PR |
| Thứ Sáu | Sửa theo review, đóng PR tồn | Review cuối | Viết hướng dẫn cho tính năng vừa xong | PR staging → main, duyệt migration |
| Cuối tuần | Nghỉ; giữ 20% trần tuần cho sửa lỗi v8 | | | |

Tuần S0 là tuần đo: ghi số cửa sổ và số PR thực làm được của từng công cụ, từ tuần 2 xếp việc theo số đo thật.

### 13.5 Mẫu file (chép vào repo v9 ở S0)

**`AGENTS.md` (khung, luật đầy đủ lấy từ mục 8 của file này, tức mục 5 bản 1):**

```
# AGENTS.md · Luật cho Claude Code, Codex, Gemini CLI trên repo thaiput_v9
1. Đọc NEXT.md trước. Một việc một PR dưới 300 dòng. Không kết thúc khi test đỏ.
2. Làn: Claude sửa apps/ packages/ supabase/ tests/. Codex chỉ tests/. Gemini chỉ docs/ content/ *.md. Không ai merge.
3. Luật nghiệp vụ ở packages/core, hàm thuần, clock truyền vào. Không gọi database ngoài withTx hoặc db.read.
4. Mọi Server Action và Route Handler bắt đầu bằng requireRole(). Không nhận student_id hay tutor_id từ trình duyệt.
5. Một lượt ghi là một giao dịch: khoá dòng, kiểm luật, ghi, activity_log, outbox. Ngoài giao dịch không làm gì.
6. API trả { ok, reason, message: { vi, en }, data }. Chữ qua content, email qua email_templates, cấu hình qua cfg().
7. Không ghi email, số điện thoại vào Calendar, Sentry, log.
8. Không sửa kết quả mong đợi trong docs/SPEC_V9.md và 46 kịch bản để test qua.
9. Lệnh: pnpm test, pnpm e2e, pnpm typecheck, pnpm db:reset. Trả lời và viết tài liệu bằng tiếng Việt, không dùng dấu gạch nối.
```

**`NEXT.md`:**

```
Việc: <một dòng>   Issue: #<số>   Sprint: S<n>
File: <danh sách>
Test phải xanh: <tên test hoặc kịch bản>
Điều kiện xong: <một dòng kiểm được>
```

**Prompt cho Codex review (đặt ở `.github/codex/review.md` hoặc dán khi gọi `@codex review`):**

```
Soát PR này theo AGENTS.md. Tìm: luật nghiệp vụ sai so với docs/SPEC_V9.md (dẫn số câu), thiếu requireRole, ghi ngoài giao dịch,
dữ liệu cá nhân lọt vào log hay Calendar, test thiếu nhánh lỗi, chạy lại tạo trùng. Mỗi mục: mức CAO, VỪA, THẤP; chỉ CAO và VỪA mới chặn.
Không khen. Không đề xuất đổi kiến trúc. Trả lời tiếng Việt.
```

**Prompt cho Codex thử phá (Codex CLI, mỗi việc lớn):**

```
Đọc packages/core/<module>.ts và test hiện có. Viết thêm test làm vỡ code: biên ngày (cuối tháng, năm nhuận, 23:59 ngày đặt),
gói hết hạn đúng ngày, hai booking cùng slot, request_id trùng, tutor bị khoá giữa chừng. Chỉ thêm file trong tests/. Mở PR vào nhánh hiện tại.
```

**Prompt cho Gemini quét đêm (GitHub Action, free tier):**

```
Đọc docs/SPEC_V9.md, docs/01_QUYET_DINH_50_CAU.md và diff của ngày hôm nay. Liệt kê chỗ code hoặc chữ song ngữ lệch đặc tả,
key content thiếu tiếng Anh, mẫu email thiếu biến. Ghi vào docs/REVIEW_GEMINI_<ngày>.md. Không sửa code. Nếu không có gì lệch thì không tạo file.
```

### 13.6 Làm việc của làn Claude ở hai môi trường

Claude Code chạy được ở hai nơi, cùng repo, cùng `AGENTS.md`, cùng luật làn ở 13.1. Chi tiết, lệnh và lỗi hay gặp nằm ở B và C; bảng "khác nhau giữa cloud và local" là mục 1 của cả hai file.

| | B. Cloud (`plan/V9_CLAUDE_CLOUD.md`) | C. Local Mac (`plan/V9_CLAUDE_LOCAL_MAC.md`) |
|---|---|---|
| Hợp với | việc nhỏ đến vừa, làm từ điện thoại, chạy tiếp khi máy tắt, PR tự theo dõi | xoá nhánh, đổi cài đặt repo, `clasp push` STAGING (sau BL177 a), MCP riêng, nhiều worktree song song, `gh pr` đầy đủ |
| Không làm được | xoá nhánh, đổi cài đặt repo (proxy chặn, 403, BL100) | chạy khi máy tắt hoặc ngủ |
| Điều phối subagent | Claude chính giao thợ Sonnet và người soát Opus (file trong `.claude/agents/`) | Cùng cách, cùng file; thêm `~/.claude/agents/` riêng và worktree cho từng subagent |
| Chuyển qua lại | `claude --teleport` kéo phiên cloud về máy (C mục 11, bước 17) | `claude --cloud "..."` mở phiên cloud MỚI; phiên đang chạy ở máy không đẩy lên cloud được |

Quy tắc chung: không làm cùng một nhánh ở hai nơi cùng lúc; đồng bộ chỉ qua GitHub; việc nào cuối cửa sổ cũng đẩy nhánh và ghi `NEXT.md`. Chọn mặc định hai môi trường là câu BL177.

## 14. Vận hành chuyên nghiệp (những gì v8 chưa có)

1. **Giám sát và báo động:** Better Stack gọi `/api/health` mỗi phút (OK, STALE như 5G); Sentry gửi email khi có lỗi mới; `notify_` giữ NOTIFY_RULES; tỷ lệ thư trả về (SES báo qua SNS; bản 1: Resend báo) trên 2% là ngừng marketing tự động.
2. **Phát hành theo chuyến:** mỗi tuần một lần ngày cố định (như chunk 8), phiên bản `9.x.y` trong `package.json` và bảng `meta`, CHANGELOG song ngữ, mỗi PR một việc, review bởi Codex trước merge.
3. **Sao lưu và khôi phục:** sao lưu hằng ngày của Supabase + `pg_dump` lên Drive; **tập khôi phục thử mỗi quý** vào staging (v8 chưa từng thử khôi phục).
4. **Sổ tay sự cố một trang** (từ mục GĐ3 của tư vấn 16/10): cron ngừng, SES từ chối (Resend nếu dùng dự phòng), Calendar hết hạn mức, Supabase tạm dừng, Cloudflare Worker lỗi deploy (bản 1 ghi Vercel; Vercel nếu dùng dự phòng); mỗi mục: dấu hiệu, lệnh kiểm, cách tạm, ai gọi.
5. **Tài khoản và bí mật:** mọi dịch vụ đăng ký bằng admin@, bật xác thực 2 bước, bí mật xoay 6 tháng, ghi danh sách dịch vụ và chủ sở hữu trong `docs/DICH_VU.md` (không ghi khoá).
6. **Dữ liệu cá nhân:** ghi rõ mục đích và thời hạn lưu trong chính sách học viên (`policy/`), nút xin xoá dữ liệu cho học viên đã nghỉ (ẩn danh hoá, không xoá dòng kế toán), kiểm với Nghị định 13/2023 về bảo vệ dữ liệu cá nhân trước S15 (nhờ người thật, không tự kết luận).
7. **Tài liệu:** 4 hướng dẫn v8 viết lại cho v9 (Gemini), có hình; `CLAUDE.md` v9 giữ cấu trúc "luật không được phá" để Claude Code làm tiếp.
8. **Người thứ hai:** đồng sáng lập thứ hai làm được toàn bộ Phần H "việc hằng ngày" của hướng dẫn vận hành trên trang admin mà không mở Sheets; kiểm ở S16.

## 15. Rủi ro và cách giảm

| Rủi ro | Giảm |
|---|---|
| ~~`test/unit.js` (34 test hàm thuần) không có trong repo GitHub: `npm test` đỏ ngay dòng nạp~~ **Đã xử lý 27/11**: main có `test/unit.js` bản gốc (khôi phục từ project), GitHub Actions xanh; còn việc so với bản viết lại (BL85) | Giữ: so hai bản, thêm vào bản gốc test nào bản viết lại có mà bản gốc thiếu |
| Hạn mức AI làm sprint kéo dài, dở dang giữa chừng | `NEXT.md` một dòng mỗi cửa sổ; không dừng khi test đỏ; dừng ở 80% trần tuần |
| Hai hệ thống cùng gửi email và mời Calendar trong lúc chạy bóng | v9 staging chặn gửi ra ngoài (bản 1: danh sách cho phép ở Resend, Calendar lịch thử; cơ chế tương ứng ở SES là UNVERIFIED, kiểm ở S0); v8 vẫn là nguồn tới S15 |
| Supabase Auth không có hạn link theo vai trò như luật 36 | BL72: chấp nhận một hạn chung (15 phút) hoặc giữ bảng `login_links` tự viết; đề xuất chấp nhận |
| Service account Calendar cần Admin Console uỷ quyền toàn miền (bước admin, dễ sai) | Hướng dẫn có hình ở S10; phương án dự phòng OAuth admin@ với refresh token |
| Email từ tên miền mới bị coi là spam tuần đầu | Warm up ngay ở 5T (sớm hơn v9 nhiều tháng): bản 2 ghi ngày đầu 200 thư, `MAIL_DAILY_CAP` theo P0 là 300 rồi 600 rồi 1.400, gấp đôi mỗi 2 ngày; DMARC `p=none` rồi `quarantine` sau 2 tuần |
| Một người hiểu hệ thống | Mục 14, điểm 8; sổ tay sự cố; mỗi sprint Gemini cập nhật hướng dẫn |

## 16. Quyết định cần anh chốt

Các câu BL70 đến BL85 là của nhánh PR 2, đã gộp vào BACKLOG của main ngày 28/11 và **giữ nguyên số**. Tất cả đang **chờ duyệt**. Số của main: BL01 đến BL85, BL96 đến BL101; nhánh 8.1.9: BL150 đến BL175.

| Mã | Câu hỏi (chữ ngắn) | Đề xuất | Chặn | Trạng thái |
|---|---|---|---|---|
| BL70 | Dịch vụ email bước 0: Resend Pro 20 USD, Postmark, hay Amazon SES | Resend (bản 1); bản 2 đổi sang SES, xem BL80 | 5T | chờ duyệt |
| BL71 | Làm 5T khi nào: ngay sau 5N, 5O (trước chunk 6) hay sau chunk 7 | Ngay sau 5N, 5O (5N, 5O đã xong trên PR 1; nay nghĩa là ngay sau khi PR 1 gộp, BL101) | 5T | chờ duyệt |
| BL72 | Đăng nhập v9: Supabase Auth (hạn link chung, ví dụ 15 phút) hay giữ link theo vai trò tự viết | Supabase Auth | v9 S4 | chờ duyệt |
| BL73 | Repo v9: repo riêng `thaiput_v9` hay thư mục trong repo v8 | Tách riêng | v9 S0 | chờ duyệt |
| BL74 | Ảnh chuyển khoản v9: Supabase Storage hay giữ Google Drive (bản 2: thêm lựa chọn Cloudflare R2) | Storage | v9 S1 | chờ duyệt |
| BL75 | Số đo tốc độ v9: bỏ bảng METRICS dùng Sentry và Vercel (BACKLOG main; theo bản 2 là Workers Logs thay Vercel) hay giữ | Bỏ, dùng Sentry | v9 S11 | chờ duyệt |
| BL76 | Sao lưu v9: sao lưu ngày Supabase Pro + `pg_dump` đêm lên Drive, hay thêm PITR (thêm phí) | Sao lưu ngày + `pg_dump` ở giai đoạn đầu | v9 S11 | chờ duyệt |
| BL77 | Nâng Claude lên Max trong các tháng xây v9 (16 tuần thay vì 20 đến 24) | Có, nếu muốn 16 tuần; bản 2 thu hẹp còn 2 tháng nặng (BL82) | v9 S0 | chờ duyệt |
| BL78 | Dòng "không thêm máy chủ ngoài" trong `CLAUDE.md`: sửa trong repo v9 khi vào S0, hay sửa ngay | Khi vào S0, trong repo v9; repo v8 giữ nguyên | v9 S0 | chờ duyệt |
| BL79 | Mức hạ tầng: Pro gọn 35 USD, An toàn 65 USD, Tột cùng 10 USD | Pro gọn; thử nghiệm S0 đỏ thì web về Vercel | v9 S0 | chờ duyệt |
| BL80 | Email: Amazon SES ngay từ 5T (thay BL70) hay Resend ở 5T rồi đổi SES; kèm `REMINDER_MODE` giảm khoảng 40% thư ở v9. Ghi chú 28/11: code SES CHƯA vào main (giữ 8.1.4) | SES; `REMINDER_MODE` làm ở v9 | 5T | chờ duyệt |
| BL81 | Công cụ AI: bỏ Google AI Pro dùng Gemini CLI miễn phí (1.000 lượt mỗi ngày), hay giữ AI Pro | Bỏ, trừ khi anh dùng AI Pro việc khác | v9 S0 | chờ duyệt |
| BL82 | Nâng Claude Max 5x chỉ trong 2 tháng nặng nhất (P2, P3), khoảng +160 USD một lần | Có | v9 P2 | chờ duyệt |
| BL83 | Tách Worker `jobs` (Hono, cron, outbox, webhook SES) khỏi Worker `web` (Next.js qua vinext hoặc OpenNext) | Có | v9 S0 | chờ duyệt |
| BL84 | Làm P0 ngay trong tháng 11 xen kẽ chunk 6, 7 (`test/unit.js`, `.gitignore`, Actions, `AGENTS.md`, 5T). Ghi chú 28/11: phần repo của P0 đã có trên main; phần SES chưa. Lịch tháng 11 đã qua: tính lại (mục 11) | Có | P0 | chờ duyệt |
| BL85 | `test/unit.js` viết lại 10/11: giữ bản viết lại, hay lấy bản gốc rồi gộp test còn thiếu. Ghi chú 28/11: main dùng bản gốc; bản viết lại chỉ ở `02_test_unit_js.patch` | (b) nếu còn file, không thì (a) | Không chặn | chờ duyệt |

**Câu mới từ BL176** (chi tiết và cột như `BACKLOG.md` mục A; khi bộ file vào repo, chép sáu dòng BL176 đến BL181 vào mục A). Nhánh 8.1.9 dừng ở BL175, nên số kế tiếp tự nhiên của nhánh đó trùng BL176: sau khi chép, câu mới của nhánh 8.1.9 và của kế hoạch v9 lấy từ BL182; câu mới của main vẫn từ BL102 (BL102 đến BL149 còn trống, không trùng nhánh nào).

| Mã | Câu hỏi (chữ ngắn) | Đề xuất | Chặn | Trạng thái |
|---|---|---|---|---|
| BL176 | Chunk SES (5T): (a) viết lại trên gốc 8.1.9 sau khi PR 1 gộp, số bản sau 8.1.9; (b) áp bản vá lên main 8.1.4 ngay (bản 8.1.5, trùng số 5O của PR 1) | (a) | 5T | chờ duyệt |
| BL177 | Hai môi trường Claude Code: (a) cloud là mặc định, local cho việc xoá nhánh, clasp, MCP riêng; (b) chỉ cloud; (c) chuyển hẳn sang local | (a) | v9 S0 | chờ duyệt |
| BL178 | CI (`.github/workflows/test.yml`) dùng Node 20, đã hết hỗ trợ từ 24/03/2026; máy anh dùng Node 22. (a) nâng CI lên Node 22; (b) giữ | (a) | Không chặn | chờ duyệt |
| BL179 | Bảo vệ nhánh: (a) bật luật chống xoá (Restrict deletions) cho `main`, `Merge-814-at-28Nov`, `backup_pr1` và Automatically delete head branches; (b) không | (a) | Không chặn | chờ duyệt |
| BL180 | Trước 01/03/2027: README clasp ghi OAuth client mặc định bị tắt; chưa rõ có áp cho clasp 2.4.2 của dự án. (a) kiểm trước ngày đó, nếu lỗi thì tạo Client ID riêng; (b) chờ | (a) | Trước 01/03/2027 | chờ duyệt |
| BL181 | Thêm `.claude/worktrees/` vào `.gitignore` của repo (tài liệu Claude Code khuyên khi dùng `claude --worktree`). (a) thêm; (b) không | (a) | Không chặn | chờ duyệt |

## 17. Việc làm được ngay, không chờ chốt

Gộp bản 1 mục 13 và bản 2 mục 8, cập nhật tình trạng 12/12/2026:

1. ~~Lấy lại `test/unit.js`, thêm `.gitignore`, GitHub Actions `npm test` và kiểm `dist/` khớp `src/`.~~ **Xong trên main** (27/11 và 28/11). Còn BL85.
2. Đăng ký Cloudflare (free), chuyển DNS tên miền về Cloudflare; đăng ký AWS và xin SES ra khỏi sandbox (mất 1 ngày chờ, làm sớm): theo `plan/P0_BUOC_TUNG_BUOC.md` A2 đến A6, không đổi code. Đăng ký Resend (dự phòng): thêm `mail.<tên miền>`, chờ Verified, không tốn tiền.
3. Cài Gemini CLI đăng nhập Google cá nhân (free); bật Codex code review trên repo GitHub (trong ChatGPT Plus).
4. Gemini viết `docs/SPEC_V9.md` từ `docs/01`, `docs/03` và 6 file hàm thuần (`Packages.gs`, `Compensation.gs`, `Time.gs`, `Assign.gs`, `Phone.gs`, `Schema.gs`); file này cũng là đầu ra của chunk 9. Gốc 8.1.9: đọc cả hàm thuần mới nếu có (`adminHandled_` trong `Packages.gs`).
5. Đọc lại `KE_HOACH_SAU_GO_LIVE.md` mục 3 (luật hạn mức 5 giờ) và bắt đầu tuần đo S0 khi có hiệu lệnh.
6. Mới: dựng Claude Code ở máy anh theo `plan/V9_CLAUDE_LOCAL_MAC.md` mục 11 (bước 3 của lộ trình 12/12; không chặn việc nào ở trên).

## 18. Nguồn

### 18.1 Nguồn của bản 1 và bản 2 (kiểm 05/11/2026, CHƯA kiểm lại trong lần này)

* `plan/KE_HOACH_SAU_GO_LIVE.md` (01/11, đã duyệt), `archive/TU_VAN_VA_KIEN_TRUC.md` mục 4 và 7, `CLAUDE.md` 57 luật, `src/Schema.gs`, `src/MailTransport.gs`, `BACKLOG.md` BL31, BL64 đến BL69.
* [Resend pricing](https://resend.com/pricing), [Resend: gửi email bằng HTTP API](https://resend.com/docs/api-reference/emails/send-email), [Resend webhooks](https://resend.com/docs/dashboard/webhooks/introduction)
* [Supabase pricing](https://supabase.com/pricing), [Supabase connection pooler và giao dịch](https://supabase.com/docs/guides/database/connecting-to-postgres), [Supabase Auth với Next.js (`@supabase/ssr`)](https://supabase.com/docs/guides/auth/server-side/nextjs)
* [Vercel Cron Jobs](https://vercel.com/docs/cron-jobs), [Vercel pricing](https://vercel.com/pricing)
* [Google Calendar API: uỷ quyền toàn miền cho service account](https://developers.google.com/workspace/guides/create-credentials#optional_set_up_domain-wide_delegation_for_a_service_account)
* [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)

* Cloudflare Workers giá và giới hạn: [developers.cloudflare.com/workers/platform/pricing](https://developers.cloudflare.com/workers/platform/pricing/), [limits](https://developers.cloudflare.com/workers/platform/limits)
* vinext và OpenNext trên Cloudflare: [developers.cloudflare.com/workers/framework-guides/web-apps/nextjs](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/index.md), [opennext.js.org/cloudflare](https://opennext.js.org/cloudflare), [IT Brief: Cloudflare unveils vinext](https://itbrief.co.uk/story/cloudflare-unveils-vinext-a-vite-based-next-js-rival)
* Vercel Pro 20 USD mỗi ghế, Hobby cấm thương mại, cron: [vercel.com/docs/limits/fair-use-guidelines](https://vercel.com/docs/limits/fair-use-guidelines), [vercel.com/docs/cron-jobs/usage-and-pricing](https://vercel.com/docs/cron-jobs/usage-and-pricing)
* Supabase: [supabase.com/pricing](https://supabase.com/pricing), [database only cost](https://supabase.com/kb/faqs/platform/database-only-cost), [Supabase pricing 2026 (jetadmin)](https://www.jetadmin.io/blog/supabase-pricing-2026-guide-to-plans-limits-and-real-world-costs/)
* Amazon SES 0,10 USD mỗi 1.000 thư, hết tầng miễn phí cho tài khoản mới: [SES pricing 2026 (usecarly)](https://www.usecarly.com/blog/amazon-ses-pricing/), [SES pricing (costbench)](https://www.costbench.com/software/email-api/amazon-ses/)
* Resend Free 3.000 thư mỗi tháng và 100 mỗi ngày, Pro 20 USD 50.000 thư: [Resend pricing 2026 (usecarly)](https://www.usecarly.com/blog/resend-pricing/), [automationatlas](https://automationatlas.io/answers/resend-pricing-explained-2026/)
* Postmark 15 USD cho 10.000 thư: [automationatlas](https://automationatlas.io/answers/postmark-pricing-explained-2026/)
* Gemini CLI 1.000 lượt mỗi ngày miễn phí: [geminicli.com/docs/resources/quota-and-pricing](https://geminicli.com/docs/resources/quota-and-pricing/)
* Codex trong ChatGPT Plus (CLI, review trên GitHub, hạn 5 giờ và tuần): [uibakery: Codex pricing 2026](https://uibakery.io/blog/openai-codex-pricing), [developersdigest: Codex usage limits 2026](https://www.developersdigest.tech/blog/codex-usage-limits-pricing-2026)
* Supabase MCP chỉ đọc: [dev.to: Supabase MCP for Claude Code read only](https://dev.to/juholee/supabase-mcp-for-claude-code-a-read-only-one-project-setup-in-2-minutes-3ha)

### 18.2 Nguồn đã mở lần này (12/12/2026) cho các câu về Claude Code trong file này

* https://code.claude.com/docs/en/memory (AGENTS.md, `CLAUDE.md` nhập `@AGENTS.md`)
* https://code.claude.com/docs/en/claude-code-on-the-web và https://code.claude.com/docs/en/cloud-environments (phiên cloud, proxy GitHub, chặn xoá nhánh và GraphQL)
* https://code.claude.com/docs/en/sub-agents, https://code.claude.com/docs/en/mcp
* https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan (hạn 5 giờ và hạn tuần; bài không nêu bội số Max 5x, 20x: UNVERIFIED, nên câu "Pro bằng khoảng một phần năm Max" của bản 1 giữ nguyên)
* https://nodejs.org/en/about/previous-releases (Node 20 hết hỗ trợ 24/03/2026; 22, 24, 26 là LTS) cho BL178
* Danh sách đầy đủ ở cuối B và C. Giá và hạn mức dịch vụ ngoài (Cloudflare, Supabase, SES, Resend, Gemini, Codex): chưa kiểm lại, đúng như hai bản gốc.
