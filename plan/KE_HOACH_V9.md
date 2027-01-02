# Kế hoạch v9 (bản 4): viết lại thaiput trên nền tảng mới, giữ đúng hành vi v8.2.x

> **Trạng thái: CHỜ ANH DUYỆT.** Câu cần chốt ở mục 14 (cũng ghi trong `BACKLOG.md`).
> **Phạm vi xin duyệt: chỉ S0 đến S3** (mục 12). Phần sau duyệt tiếp khi đã có số đo.
> Hai file môi trường Claude Code của bản 12/12 đã chuyển sang `archive/` (viết cho 8.1.x), sẽ viết lại ở S0.
> Gốc đối chiếu: `APP.VERSION` 8.2.7 (PR 22, **chưa gộp vào `main`**, 02/01/2027). Khi go live, gốc chuyển sang tag của đúng bản đang chạy PRODUCTION (8.2.x).

## Thay đổi so với bản trước

02/01/2027 (bản 4): gốc lên 8.2.7 (PR 20, PR 22). Đường gửi Resend đã bị gỡ ở 8.2.5, dịch vụ thư chọn sau go live (BL232). Câu mới đánh số lại từ BL235 vì BL230 đến BL234 đã dùng cho việc khác. Thêm tính năng 8.2.5 đến 8.2.7 vào mục 4, cột mới vào mục 6, luật 78 vào mục 7.

31/12/2026 (bản 3, thay bản gộp 12/12; bản cũ còn trong lịch sử git):

1. Gốc đổi từ 8.1.4 và 8.1.9 sang 8.2.x. `CLAUDE.md` nay có 78 luật (bản cũ ánh xạ 57 và 59). Test tích hợp 394 (bản cũ 134 trên gốc 8.1.4).
2. Thêm danh sách tính năng phải tương đương (mục 4), bảng ánh xạ đủ 78 luật (mục 7), đủ 20 tab dữ liệu (mục 6).
3. Bỏ chunk email 5T khỏi đường tới v9.
4. Sửa 3 giả định đã sai: bước duyệt tay deploy trên repo private (mục 9), luật dữ liệu cá nhân (mục 11), vinext vẫn là beta (mục 5).
5. Lịch 16 đến 24 tuần của bản cũ không còn dùng được (mục 12).
6. Thêm cách chuyển repo (mục 2), quay lui sau cắt chuyển (mục 10).
7. Bỏ các khối chép nguyên văn "bản 1", bảng giá và phần điều phối ba công cụ.

## 1. Tình trạng và giả định

| | |
|---|---|
| Sự thật (02/01/2027) | `main` là 8.2.6, 8.2.7 chờ gộp. **STAGING đang chạy 8.2.4; 8.2.5 đến 8.2.7 chưa thử trên Google thật; chưa có PRODUCTION.** `npm test` xanh: hàm thuần 43/43, kịch bản 46/46, tích hợp 434/434, giao diện 129/129, thử tải 2/2 (Google giả lập) |
| Giả định của anh | v8 go live trong 24 giờ, coi như đã chạy ổn 8 tuần, sắp chạm ngưỡng |
| Chưa rõ | Chạm ngưỡng nào (học viên, thư mỗi ngày, tốc độ, lỗi bận): câu BL235 |

Giả định chỉ dùng để lập kế hoạch. Trước khi cắt chuyển (mục 10) phải có số đo thật của v8.

**Việc không chờ được v9.** v9 cần nhiều tuần. Nếu ngưỡng là thư: nâng hạn mức Google Workspace; v8 chỉ còn GmailApp và MailApp (luật 19). Nếu là tốc độ hay khoá bận: xem trang đo tốc độ và lưu trữ (luật 46). Đây là sửa trong v8, theo quy trình v8.

## 2. Repo

**Repo mới `thaiput_v9`, private, bắt đầu trống.** Không dùng branch, không duplicate code Apps Script. Viết lại thay gần hết cây file, và `CLAUDE.md` v8 (Sheets là database, không thêm máy chủ ngoài) trái hẳn với v9.

Repo v8 giữ nguyên, là **nguồn đối chiếu** và nơi sửa lỗi production. Phiên làm v9 gắn thêm repo v8 để đọc, không ghi.

| Mang sang | Từ đâu | Cách mang |
|---|---|---|
| Luật nghiệp vụ | `CLAUDE.md` (78 luật, số 1 đến 79, bỏ 61), `docs/01` | Viết thành `docs/SPEC.md`, mỗi câu ghi số luật gốc. Không chép nguyên văn |
| Kịch bản | `docs/03`, `test/scenarios.js`, ca trong `test/unit.js` và `test/integration.js` | Đổi thành vector vào và ra (mục 8) |
| Chữ web, mẫu email, thông báo mặc định | `src/Content.gs`, `src/EmailTemplates.gs`, `src/Notifications.gs` | Xuất bằng script thành file seed |
| Cấu hình mặc định và giải thích | `src/Config.gs` (`DEFAULTS_`), `src/ConfigGuide.gs` | Xuất bằng script; bỏ khoá chỉ dành cho Sheets |
| Giao diện và thuật ngữ | `THIET_KE_GIAO_DIEN.md`, `docs/THUAT_NGU_TIENG_ANH.md`, `src/ui/Styles.html` | Chép làm tài liệu tham chiếu |
| Chính sách, hướng dẫn vận hành | `policy/`, `HUONG_DAN_VAN_HANH.md` | Chính sách chép; hướng dẫn là danh sách việc admin phải làm được |
| Quyết định còn mở | `BACKLOG.md` (`BACKLOG_STAGING.md` đã đóng) | Chép `BACKLOG.md`, giữ nguyên số |
| Chữ và giá trị **đang chạy thật** (admin đã sửa ở CONFIG, CONTENT, EMAIL_TEMPLATES, PACKAGES) | File Sheets PRODUCTION | Script xuất; mặc định trong code không phải thứ người dùng đang thấy |
| Database giả 8.2.x để thử script nhập | Dựng bằng code v8 đúng tag (fixture mới nhất hiện là 8.1.11, thiếu `price_vnd`, `comp_pending_days`) | Dữ liệu giả, không phải dữ liệu thật |
| Cách làm việc | `CLAUDE.md` mục quy ước | Viết `CLAUDE.md` mới, ngắn (dưới 200 dòng), trỏ tới `docs/SPEC.md` |

**Bỏ lại:** `src/` (đọc qua repo v8), `dist/`, `dist_google_login/`, `companion/`, `archive/`, `handoff/`, `loadtest/` (viết lại), `plan/` cũ, `HUONG_DAN_*` chỉ dành cho Apps Script, `PROGRESS.md`, `PROJECT_MEMORY.md`, fixture `db_8_*.json`, và mọi bí mật.

**Khi v8 còn thay đổi:** mỗi bản vá v8 sau tag gốc ghi một dòng vào `docs/DELTA.md` của repo v9 (bản, luật, đã chuyển chưa); CI của v9 đỏ khi còn dòng chưa chuyển. Trong lúc làm v9, v8 chỉ sửa lỗi, không thêm tính năng (câu BL236).

## 3. Nói thẳng

1. Đây là viết lại **toàn bộ** một hệ thống có tiền, lương và dữ liệu cá nhân, do một người không viết code điều hành. Rủi ro lớn nhất là v9 tính sai lượt, ngày bù hoặc lương mà không ai nhận ra.
2. v9 không thêm tính năng trước khi tương đương v8. Mỗi "cải tiến nhân tiện" làm việc so sánh bóng (mục 10) mất tác dụng.
3. AI viết được code, nhưng bộ test do chính AI chuyển đổi có thể sai cùng một kiểu với code. Vì vậy vector phải **sinh từ code v8 đang chạy**, không gõ lại bằng tay.
4. Cần một người thật soát bảo mật trước khi cắt chuyển.

## 4. Phạm vi tương đương (mọi mục phải có ở v9 trước khi cắt chuyển)

| Khu vực | Phải có | Luật |
|---|---|---|
| Công khai | Thông tin, đăng ký, ảnh chuyển khoản, khung chuyển khoản và QR, xin link, trang chủ hiện gói ngay, chọn mã nước cho điện thoại hoặc WhatsApp | 16, 37, 59, 78 |
| Đăng nhập | Link email theo vai trò, Google, phiên, thoát mọi thiết bị, ngôn ngữ lần đầu | 35, 36, 50 |
| Học viên | Gói, lưới slot kèm số tutor trống, đặt nhiều ngày, huỷ, gia hạn, hồ sơ, lịch sử, báo vắng, lỗi, kháng cáo | 54, 60, 67, 77 |
| Tutor | Giờ rảnh theo tuần và hạn chốt (điện thoại 4 ô, máy tính bảng 8 ô một hàng), xin huỷ, chọn kết quả (một và nhiều), thống kê | 55, 60, 67, 69 |
| Admin | Duyệt đăng ký, đặt thay, đổi và huỷ buổi, đổi kết quả hai lần xác nhận, xem xét, giờ rảnh tutor, lưới người, nhật ký, thông báo | 63, 66, 68, 77, 78 |
| Việc thay menu Sheets | Tạm khoá, khoá tutor, thêm tutor và admin, xoá user, gói, báo cáo tháng và xuất thô, lương, marketing, bảo trì, kiểm email, sửa CONFIG, CONTENT, mẫu email | 51, 56, 57, 62, 65, 70 |
| Thông báo | Email giao dịch, nhắc buổi, nhắc gói, nhắc tutor, email tổng hợp trưa và tối, mục Thông báo, ảnh đại diện, phát hiện thư bị trả về (`MAIL_BOUNCED`) | 31, 32, 62, 64, 72, 74 |
| Lịch | Sự kiện, Meet, khách mời, hàng đợi, mã sự kiện cố định | 17, 18, 20, 29 |
| Tiền và gói (8.2.5) | Giá theo lúc gửi đơn, ngày bù đang chờ admin, sửa tay ảnh hưởng lương có thông báo, không giao lại buổi sau giờ bắt đầu | 54, 78 |
| Chung (8.2.7) | Tên thứ viết ngắn Mon đến Sun ở cả hai ngôn ngữ; thư chào mừng gửi sau khi ghi xong | 33, 36 |
| Chung | Song ngữ, điện thoại và 900px, chống gửi trùng, chống thao tác trên trang cũ | 33, 40, 43, 75, 76 |

v8 hiện có 48 hàm công khai `api*` và 54 mục menu (`src/Admin.gs`). S0 lập `docs/PARITY.md`: mỗi hàm và mỗi mục menu một dòng, ghi màn hình hoặc việc v9 tương ứng, hoặc lý do bỏ.

## 5. Kiến trúc đề xuất

* **Web:** Next.js, TypeScript strict. **Database:** Postgres của Supabase, migration SQL. **Đăng nhập:** BL72. **Việc nền:** một Worker riêng, bảng `outbox` và `job_runs`. **Ảnh:** bucket riêng tư, link ký có hạn. **Lịch:** Calendar API bằng service account trên admin@. **Email:** một lớp gửi đổi được nhà cung cấp; chọn dịch vụ sau go live (BL232). Phát hiện thư bị trả về của v8 đọc hộp thư Gmail; ở v9 dùng webhook của dịch vụ được chọn.
* **Nơi chạy web (BL237):** Cloudflare Workers hoặc Vercel. Tài liệu Cloudflare hiện khuyên vinext nhưng vẫn ghi beta; OpenNext là đường ổn định cho ứng dụng có sẵn ([so sánh](https://whoooop.co.uk/blog/nextjs-on-cloudflare-workers), [InfoQ](https://infoq.com/news/2026/03/cloudflare-vinext-experimental)). Đề xuất: S0 thử OpenNext, đỏ thì dùng Vercel. Không dùng vinext cho bản đầu.
* **Nguyên tắc:** trình duyệt không gọi database trực tiếp; luật nghiệp vụ là hàm thuần nhận `clock`; một lượt ghi là một giao dịch (khoá dòng, kiểm, ghi, `activity_log`, `outbox`); việc chậm chạy sau qua `outbox` và không đổi kết quả đã ghi; API giữ dạng `{ ok, reason, message: { vi, en }, data }`; RLS bật làm lớp thứ hai.
* **Giá:** bản cũ ước 35 đến 65 USD mỗi tháng (kiểm 05/11/2026, **chưa kiểm lại**). Mở trang giá chính thức trước khi đăng ký.

## 6. Dữ liệu (20 tab của `src/Schema.gs`)

| Tab v8 | v9 | Lưu ý khi chuyển |
|---|---|---|
| USERS, AVATARS | `profiles`, `avatars` | Giữ mã `S`, `T`, `A` ở cột `code`; `ho`, `ten` tính bằng hàm, giữ chữ admin đã gõ đè |
| PACKAGES, STUDENT_PACKAGES | `packages`, `student_packages` | Giữ `start_date_locked`, `comp_days`, `comp_days_admin`, `suspended_days`, `comp_pending_days`; dấu `PKGADM_` của ngày cộng tay (8.2.7 đã sửa việc chuyển hệ thống theo BL230) |
| REGISTRATIONS, PAYMENTS | `registrations`, `payments` | Giữ `price_vnd` (trống = giá hiện tại của gói); ảnh trên Drive phải tải sang bucket; `payments` không sửa, chỉ xoá qua đường xoá user (luật 10, 70; BL240) |
| AVAILABILITY, BOOKINGS | `availability`, `bookings` | Giữ `event_id`, các cột kết quả, tranh chấp, dấu đã gửi thư (thiếu dấu là gửi lại thư), `created_at` đúng tới giây, `cal_state`; ràng buộc trùng xem dưới |
| ACTIVITY_LOG, MAIL_LOG | `activity_log`, `mail_log` | Giữ sổ `MKT:` chống gửi trùng marketing |
| NOTIFICATIONS, NOTIFY_RULES | cùng tên | |
| CONFIG, CONTENT, EMAIL_TEMPLATES, MARKETING_EMAILS | cùng tên | Giữ chữ và giá trị admin đã sửa; trống là mặc định, `-` là cố ý trống |
| META | `meta`, sequence | Mốc mã đã cấp, không cấp lại |
| AUTH | không chuyển | Mọi người đăng nhập lại |
| RELEASE_LOG, METRICS | không chuyển | Giữ trong file Sheets cũ |

**Ràng buộc trùng:** v8 có nhiều tập trạng thái khác nhau (`CONSUMING_STATUSES`, `HOLDING_STATUSES`, `bookingDeducts_`, `bookingAtSlot_`), và `MAX_BOOKINGS_PER_DAY` đổi được. Chỉ mục duy nhất chỉ đặt cho `(tutor, ngày, slot)` với `CONFIRMED`, `PENDING_REASSIGN` (đúng `bookingAtSlot_`). Các luật còn lại kiểm trong giao dịch. Dữ liệu nhập có thể đã trùng: báo vào `import_issues`, không tự sửa.

**Mã sự kiện lịch:** `lessonEventId_` băm **mã file DB v8**, mã buổi và `created_at` theo giây. v9 lưu `event_id` sẵn có; buổi chưa có `event_id` thì tính theo đúng công thức này với mã file cũ. Trước cắt chuyển phải xả hết hàng đợi Calendar.

Ngoài tab: file lưu trữ theo năm (nhập BOOKINGS, AVAILABILITY và nhật ký), Script Properties (bí mật đặt lại bằng tay; `PKGADM_`, `COMPPEND_`, `COMPNEXT_` là dữ liệu nghiệp vụ, phải xuất từ v8 trước khi nhập), sự kiện Calendar đang có (không tạo lại).

## 7. 78 luật sang v9

| Nhóm | Luật | Ở v9 |
|---|---|---|
| Giữ nguyên hành vi (30) | 10, 11, 12, 13, 15, 16, 18, 20, 30, 31, 32, 33, 34, 50, 51, 54, 55, 60, 62, 64, 66, 67, 68, 69, 70, 72, 74, 76, 77, 78 | Ghi vào `docs/SPEC.md`, có test |
| Giữ ý, đổi cơ chế (37) | 1, 2, 3, 4, 5, 6, 7, 8, 14, 17, 19, 23, 24, 25, 26, 27, 29, 35, 36, 37, 39, 40, 41, 42, 43, 47, 49, 52, 56, 57, 58, 59, 63, 65, 73, 75, 79 | Giao dịch, khoá dòng, `requireRole`, `outbox`, migration, sequence, trang admin |
| Bỏ (11) | 9, 21, 22, 28, 38, 44, 45, 46, 48, 53, 71 | Chỉ liên quan Sheets hoặc Apps Script. Luật 61 đã bỏ ở 8.2.5. Riêng 46: viết lại thành thời hạn giữ nhật ký (mục 11) |

Chú ý khi đổi cơ chế: 26 vẫn phải chống công thức khi xuất CSV; 58 bỏ tô màu nhưng giữ nghĩa "đã xử lý"; 63 bỏ ô dropdown nhưng giữ dấu trạng thái; 75 sequence thay chống trùng mã nhưng vẫn giữ chống thao tác trên trang cũ.

## 8. Cách chứng minh v9 giống v8

1. Script chạy trong repo v8 (trên `test/gas_mock.js`, đúng tag gốc) sinh **vector**: đầu vào và đầu ra của luật gói, ngày bù, gán tutor, kết quả buổi, hạn đặt và huỷ, lương.
2. Luật ghi trên trạng thái (ví dụ `recomputeCompFor_`) không phải hàm thuần: ghi thêm **vết kịch bản** gồm database đầu, thao tác, dòng sau cùng, thư và việc lịch sinh ra. Phủ đặt, huỷ, kết quả, tranh chấp, duyệt đăng ký, hai người đặt cùng lúc.
3. Core TypeScript phải khớp toàn bộ vector. Lệch thì dừng và hỏi, không sửa vector (luật 15).
4. 46 kịch bản và các ca tích hợp nghiệp vụ viết lại trên Postgres thật.
5. Chạy bóng trên dữ liệu thật (mục 10).

Luật mâu thuẫn giữa `docs/01` và `CLAUDE.md` thì giải một lần trong `SPEC.md`. Anh duyệt bằng ví dụ có số (lượt, ngày bù, lương), không phải đọc 78 luật kỹ thuật.

## 9. Môi trường và phát hành

* Local, STAGING, PRODUCTION tách database, khoá, lịch Calendar, tên miền gửi thư. STAGING chỉ gửi thư tới danh sách cho phép.
* Mỗi PR: typecheck, test core, test trên Postgres, Playwright hai cỡ màn hình.
* **Deploy PRODUCTION:** repo private trên gói Free, Pro, Team không dùng được "Required reviewers" của environment (cần Enterprise, [tài liệu GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)). Dùng workflow chạy tay (`workflow_dispatch`): merge không tự lên PRODUCTION, anh bấm chạy, migration và deploy đi cùng.
* Sao lưu hằng ngày và tập khôi phục **trước** cắt chuyển, không phải sau.

## 10. Chuyển dữ liệu, chạy bóng, cắt chuyển, quay lui

1. `import` đọc file Sheets chỉ đọc, chạy lại không nhân đôi, dòng lỗi vào `import_issues`, đối chiếu số đếm và tổng tiền.
2. Chạy bóng tới khi **7 đêm liền không lệch**: hạn gói, lượt còn, slot trống 14 ngày, lương tháng, việc nhắc hôm sau. v9 không gửi thư hay mời lịch thật. Chạy bóng chỉ kiểm phép tính đọc, **không kiểm đường ghi**: phải phát lại trên v9 các thao tác trong ACTIVITY_LOG của những ngày đó và so kết quả.
3. Tập cắt chuyển một lần trên STAGING.
4. Cắt: v8 bảo trì READONLY, tắt trigger; nhập lần cuối; so sánh bằng 0; mở v9 cho admin kiểm; rồi mới mở cho học viên và tutor.
5. **Quay lui:** trước khi mở cho người dùng thì chỉ cần bật lại v8. Sau khi đã mở, dữ liệu mới chỉ nằm ở v9: phải có script xuất **mọi thay đổi** từ lúc cắt (buổi, huỷ, kết quả, tranh chấp, gói, đăng ký, thanh toán, giờ rảnh, người dùng, sự kiện lịch) để nhập tay vào v8. Hạn quay lui 48 giờ (BL238). Lần tập ở bước 3 phải tập cả quay lui.
6. Giữ file Sheets v8 ít nhất 12 tháng.

## 11. Bảo mật và dữ liệu cá nhân

* Từ 01/01/2026 Việt Nam áp dụng Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP, thay Nghị định 13/2023 ([Tilleke](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/82/), [PwC](https://www.pwc.com/vn/en/publications/legal-news-brief/20260128-new-rules-personal-data-protection.html)). Đặt database và gửi thư ở nước ngoài có thể kéo theo thủ tục chuyển dữ liệu xuyên biên giới. **Người có chuyên môn pháp lý phải xác nhận** trước S0 chọn vùng và trước cắt chuyển. Việc này cũng áp cho v8.
* Có đồng ý khi đăng ký, thời hạn lưu từng loại dữ liệu, cách xoá theo yêu cầu (luật 70).
* Không đưa dữ liệu cá nhân vào log, Sentry, sự kiện lịch, repo, hay prompt cho AI. Test dùng dữ liệu giả.
* Công cụ AI không giữ khoá PRODUCTION và không nối vào database PRODUCTION.

## 12. Lộ trình theo cổng, chưa ghi số tuần

Bản cũ ước 16 tuần (Max) hoặc 20 đến 24 tuần (Pro) khi gốc có 57 luật và 134 test tích hợp. Nay gốc lớn hơn nhiều; tôi không có số đo để ước lại. **Đo sau S2 rồi mới hứa ngày.** Duyệt lần này chỉ S0 đến S3, có trần thời gian và tiền (BL239). Trước khi v8 lên PRODUCTION và chạy ổn, repo v9 chỉ chứa đặc tả, `PARITY.md` và script sinh vector, chưa viết code sản phẩm.

| Chặng | Việc | Cổng qua |
|---|---|---|
| S0 | Repo, `CLAUDE.md`, `SPEC.md`, `PARITY.md`, chốt nơi chạy, ý kiến pháp lý | Anh duyệt SPEC; trang trống lên STAGING, CI xanh |
| S1 | Schema, ràng buộc, script nhập | Nhập đủ bản sao dữ liệu, số đếm khớp |
| S2, S3 | Core và vector | 100% vector và 46 kịch bản xanh. **Ước lại lịch ở đây** |
| S4 | Đăng nhập, phân quyền | Test chứng minh không đọc được dữ liệu người khác; **soát bảo mật người thật vòng 1** |
| S5 đến S7 | Cổng học viên, tutor | PARITY phần đó đủ |
| S8, S9 | Trang admin | Làm được mọi việc trong hướng dẫn vận hành |
| S10, S11 | Email, lịch, cron, giám sát, sao lưu | Khôi phục thử thành công |
| S12 đến S14 | Chạy bóng, thử tải, soát bảo mật người thật | 7 đêm không lệch, không lỗi mức cao |
| S15 | Cắt chuyển | Mục 10 |

Mỗi việc một PR nhỏ, test xanh mới xong. Việc đụng tiền, lượt, lương, đăng nhập, dữ liệu: một agent soát độc lập trước khi anh merge. Anh là người duy nhất merge.

## 13. Điều kiện dừng

Dừng và xem lại nếu: sau S3 còn vector lệch không giải thích được; lịch ước lại quá gấp đôi mức anh chấp nhận; hoặc v8 đã gỡ được ngưỡng bằng sửa nhỏ (khi đó lý do làm v9 không còn gấp).

## 14. Câu cần anh chốt

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| BL235 | Sắp chạm ngưỡng nào, số đo là bao nhiêu | Trả lời trước S0 |
| BL236 | Đóng băng tính năng v8 trong lúc làm v9 (chỉ sửa lỗi) | Có |
| BL237 | Nơi chạy web: (a) Cloudflare với OpenNext; (b) Vercel | (a), S0 đỏ thì (b) |
| BL238 | Hạn quay lui sau cắt chuyển | 48 giờ |
| BL239 | Trần thời gian và tiền cho S0 đến S3 | Anh đặt con số; vượt thì dừng |
| BL240 | Xoá user ở v9: (a) xoá thật như v8, một đường có nhật ký; (b) ẩn danh, giữ dòng tiền | (a) để giống v8, sau khi người làm pháp lý xác nhận |
| BL72 | Đăng nhập: (a) Supabase Auth, một hạn link chung; (b) giữ hạn theo vai trò (luật 36) | **(b)**: v9 phải giống v8 |
| BL73 | Repo riêng hay thư mục | Repo riêng |
| BL74 | Ảnh chuyển khoản | Bucket riêng tư |
| BL79 | Mức hạ tầng | Mức có sao lưu ngày |
| BL232 | Dịch vụ gửi thư, chọn sau go live | Chọn theo số thư thật mỗi ngày |

BL75, BL76, BL78, BL81 đến BL83, BL177: không chặn việc duyệt, giữ ở `BACKLOG.md`.
