# thaiput v8

## Thay đổi so với bản trước

02/01/2027 (bản 8.2.7, chưa thử trên Google thật): lưới giờ rảnh trên điện thoại và máy tính bảng xếp đều; tên thứ viết ngắn là Mon đến Sun; thư chào mừng gửi sau khi dữ liệu đã lưu; chuyển hệ thống giữ ngày cộng tay. Câu chờ ghi ở `BACKLOG.md`. Nâng STAGING: `HUONG_DAN_NANG_CAP_8.2.7.md`.

02/01/2027 (bản 8.2.6, chưa thử trên Google thật): trang mở nhanh hơn, tự phát hiện thư bị trả về; xem PROGRESS.md.

01/01/2027 (bản 8.2.5, chưa thử trên Google thật): số điện thoại có mã nước và WhatsApp, chữ chuyển khoản và mã đăng ký, hộp huỷ buổi, trang Báo cáo gọn; xem PROGRESS.md.

30/12/2026 (bản 8.2.4, PR 18, anh Chris thử xong trên STAGING): số tutor còn trống ở mỗi khung giờ, học viên kháng cáo được buổi Hoàn thành, lưới người theo việc, USERS có cột `ho`, `ten`, buổi chờ tutor không còn là việc của admin. Cùng đợt: 8.2.3 (nhãn giờ đủ từng khung), 8.2.2 (mã dòng không trùng, admin còn ba kết quả, tiếng Anh viết lại). Repo đã chuyển Private.

26/12/2026 (bản 8.2.1, PR 15): mức thông báo khi huỷ buổi.

25/12/2026 (bản 8.2.0, PR 14): kết quả buổi học do tutor và học viên, xoá user, ẩn dòng, giao diện mới; xem PROGRESS.md. Trước đó, 24/12/2026 (bản 8.1.14, vào main bằng PR 10, cùng 8.1.10 đến 8.1.13; anh Chris thử xong trên STAGING 25/12): admin duyệt lại và đổi được kết quả của buổi đã có kết quả; ngày bắt đầu gói tự dời theo; tab CONFIG có cột `huong_dan` giải thích từng khoá.

24/12/2026 (bản 8.1.13, PR 9): báo cáo tháng tự làm mới khi tutor xác nhận. Bản 8.1.12: email tổng hợp một thư mỗi mốc chỉ việc quan trọng, báo cáo payslip dựng lại ở menu 1, giá gói gõ tự do, nhắc học viên sắp hết gói, nhắc tutor ghi kết quả (`HUONG_DAN_VAN_HANH.md` Phần O, P, Q).

24/12/2026 (bản 8.1.11, PR 7): email tổng hợp trưa và tối, báo cáo lương theo buổi, trang quản trị mới (Tổng quan, Thông báo giữ đủ, xử lý việc ngay trên web, Báo cáo; `HUONG_DAN_VAN_HANH.md` Phần I, O, P).

24/12/2026: bản 8.1.10 (chunk 5S, PR 6); 8.1.9 gộp trước đó (PR 5); cập nhật trạng thái nhánh và kết quả test.

Hệ thống đặt lịch luyện nói tiếng Thái 1:1, bản **8.2.7** (02/01/2027, chưa thử trên Google thật; STAGING đang chạy 8.2.4; chưa có PRODUCTION). Google Sheets làm database, Google Apps Script làm máy chủ (web app), một trang web cho học viên, tutor và admin (nhúng được vào Google Sites).

Repo này là bản đầy đủ của dự án: mã nguồn, bộ test chạy bằng Node (giả lập Google), bản dán tay, tài liệu, kế hoạch, lịch sử. Từ 05/11/2026 repo GitHub là nguồn chính; 2 file bundle trong claude.ai project (`v8/repo/`) giữ làm bản dự phòng. Bàn giao giữa các chat: `PROJECT_MEMORY.md` (đọc đầu tiên); bản đồ file: `HUONG_DAN_DOC_PROJECT.md`.

Nhánh (02/01/2027): `main` là nguồn chuẩn (8.2.6, PR 20). 8.2.7 ở `claude/keen-knuth-tribzv`, chờ anh Chris review và gộp. Kế hoạch v9 ở `claude/ke-hoach-v9-theo-8.2.4` (PR 21). Nhánh nào xoá được sau khi gộp: `PROGRESS.md`, mục Bản 8.2.7.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/` | Mã nguồn thật: 49 file `.gs`, `appsscript.json`, `ui/` (9 file `.html`). **Chỉ sửa ở đây** |
| `test/` | Bộ giả lập Google (`gas_mock.js`, `load.js`), test hàm, 46 kịch bản, 397 test tích hợp, 110 test giao diện, test công cụ thử tải; `build_dist.js` dựng bản dán tay; `tools/bundle.js` đóng gói cho chat (không cần khi dùng GitHub) |
| `dist/` | Bản dán tay sinh từ `src/`: `Code.gs` (gộp 49 file), `Index.html` (gộp giao diện), `appsscript.json`. Không sửa tay |
| `companion/`, `dist_google_login/` | Dự án phụ đăng nhập Google cho admin (nguồn và bản dán tay) |
| `loadtest/` | Công cụ thử tải STAGING (`run.js`, `browser.js`) |
| `CLAUDE.md` | Luật kỹ thuật và quy trình cho Claude Code (đọc trước khi sửa code) |
| `AGENTS.md` | Luật làn khi nhiều công cụ AI (Claude Code, Codex, Gemini CLI) cùng làm trên repo |
| `PROJECT_MEMORY.md`, `HUONG_DAN_DOC_PROJECT.md` | Bàn giao trạng thái giữa các chat; bản đồ file và cách đọc |
| `PROGRESS.md`, `BACKLOG_STAGING.md` | Tiến độ từng chunk; backlog v8 đã đóng, chỉ để tra |
| `BACKLOG.md` | Backlog v9: mọi câu đang chờ, câu để dành cho v9 và việc sau go live |
| `HUONG_DAN_ADMIN.md` | Hướng dẫn cho admin mới (8.2.7): ngắn, xếp theo việc cần làm |
| `HUONG_DAN_NANG_CAP_8.2.7.md` | Các bước nâng STAGING từ 8.2.4 lên 8.2.7 một lần |
| `HUONG_DAN_TIEP_NHAN_8.1.9.md` | Bàn giao trạng thái 8.1.9 cho một chat mới (claude.ai Project hoặc Claude Code): cách dùng, danh sách file, prompt dán sẵn, câu hỏi kiểm tra |
| `HUONG_DAN_*.md` | 4 hướng dẫn cho admin: vận hành, phát hành và nâng cấp, thử tải, triển khai Workspace; thêm `HUONG_DAN_GITHUB_CLAUDE_CODE.md` (làm việc với repo này) |
| `policy/` | Chính sách học viên, tutor (bản nháp) |
| `docs/` | Đặc tả đã chốt: 50 quyết định, plan code, 40 kịch bản test, checklist, tên miền và Workspace, bảng thuật ngữ tiếng Anh (`THUAT_NGU_TIENG_ANH.md`), danh sách thử STAGING từng bản |
| `plan/` | Kế hoạch 5J đến 5Q, lộ trình, kế hoạch sau go live, luật bù buổi, trả lời 29/10 và 01/11; kế hoạch v9 chưa duyệt (`KE_HOACH_V9.md`: Next.js, Supabase, Cloudflare, điều phối Claude, Codex, Gemini; `V9_CLAUDE_CLOUD.md` và `V9_CLAUDE_LOCAL_MAC.md`: Claude Code trên cloud và trên MacBook) và `P0_BUOC_TUNG_BUOC.md` (việc làm ngay trong v8) |
| `archive/` | Lịch sử đã gộp (giải thích chunk, báo cáo, soát, tư vấn, spec v7, hồ sơ v6, bảng tra `MANIFEST.md`) |
| `THIET_KE_GIAO_DIEN.md`, `CLEANUP_REPORT.md` | Thiết kế giao diện (phần đầu theo 8.2.7, phần sau là bản 5O, 05/11); báo cáo dọn dẹp 30/10 |

## Lệnh (Node 18 trở lên)

```
npm install            cài jsdom (test giao diện)
npm test               chạy toàn bộ test (bắt buộc xanh trước khi đẩy code)
npm run build          dựng lại dist/ và dist_google_login/ sau khi sửa src/
npm run build:prod     dist_production/: mỗi file src/*.gs một file, kèm MANIFEST.txt
npm run clasp:push     đẩy src/ lên dự án Apps Script ghi trong .clasp.json
```

Kết quả bản 8.2.7: hàm thuần 43/43, kịch bản 46/46, tích hợp 434/434, giao diện 129/129, thử tải 2/2; chưa thử trên Google thật (bản thử xong gần nhất trên STAGING là 8.2.4, ngày 30/12). `npm test` mất khoảng 5 phút. Kết quả bản 8.1.9 và soát chéo (lịch sử):

Kết quả bản 8.1.9 (tới commit `5292935`, rà lại ngày 26 đến 27/11, sau soát chéo): hàm thuần 34/34, kịch bản 46/46, tích hợp 228/228 (211 tới `5292935`; I213 đến I229 thêm ở lượt rà lần 2), giao diện 71/71 (67 tới `5292935`; U68 đến U71 thêm ở lượt rà lần 2), thử tải 2/2. `npm test` mất khoảng 2,5 phút.

**Soát chéo 5R (14 đến 15/11):** bản giao đầu của 8.1.9 chỉ có test và 13 đột biến tự làm. Anh yêu cầu soát gắt: hai agent độc lập (X1, X2; X2 chạy 102 đột biến: 69 bị bắt, 33 sống sót, 9 tương đương), ba vòng sửa, supervisor soát từng vòng (vòng soát 3 tìm ra thêm lỗi hai lượt chạy chen nhau có thể làm hai email tóm tắt, đã sửa) và một lượt soát xác nhận cuối do supervisor (Opus) làm trên commit `5292935`: kết luận ĐẠT (PASS), kèm một cuộc đua thấp, không chặn, có từ trước (hai lượt menu 1 bấm sát nhau có thể giao tóm tắt hai lần, BL174; cách tránh: bấm menu 1 một lần và chờ hộp thoại). Soát tìm ra lỗi thật (mất chữ admin khi gộp key trùng, `active` của mẫu email đổi theo dòng sai, ảnh QR cũ tới 6 giờ, tóm tắt nâng cấp mất khi bị ngắt, email có thể gửi hai lần, khoá CONFIG có khoảng trắng thừa) và đã sửa; câu "156/156 xanh" và "13 đột biến bắt cả 13" của bản giao đầu được rút lại. Chi tiết và kết luận soát xác nhận: `PROGRESS.md` mục "Soát chéo và sửa (14 đến 15/11)". Vẫn chưa chạy trên Google thật.

## Hai cách đưa code lên Apps Script

1. **Dán tay (đang dùng):** dán `dist/Code.gs`, `dist/Index.html`, `dist/appsscript.json` vào trình soạn. Từng bước: `HUONG_DAN_PHAT_HANH.md`.
2. **clasp (sau go live, dùng với Claude Code):** `src/` đẩy thẳng lên dự án bằng `clasp push`. Từng bước, kèm cảnh báo lần đầu: `HUONG_DAN_GITHUB_CLAUDE_CODE.md`.

Hai cách không trộn trên cùng một dự án: dự án dán tay có `Code.gs` gộp, dự án clasp có 49 file `.gs` riêng; để cả hai thì mọi hàm bị khai báo hai lần.

## GitHub Actions

`.github/workflows/test.yml` chạy `npm test` mỗi lần đẩy code và báo đỏ khi `dist/` chưa dựng lại sau khi sửa `src/`.

## Không có trong repo

* `demo/` (bản demo giao diện của chunk 4) không nằm trong bản lưu của project nên `test/build_demo.js` không chạy được. Không ảnh hưởng hệ thống và test.
* Script ID, khoá bí mật, link `/exec`: không commit. `.clasp.json` bị bỏ qua (mẫu: `.clasp.json.example`).
