# PROJECT_MEMORY · Bàn giao dự án thaiput v8 (đọc đầu tiên ở mọi chat mới)

*Bản 02/01/2027 (lần 9). Dành cho Claude ở chat mới trong project "Thai Class". Lưu tại `v8/PROJECT_MEMORY.md`.*

## Thay đổi so với bản trước

**Lần 9 (02/01/2027):** PR 20 vào main (8.2.6). Đồng bộ tài liệu theo main: mục 3, 5, 6, 9 viết lại phần đang đúng; lịch sử cũ giữ trong git. 19 đề xuất luật vào `CLAUDE.md` (PR 21).

**Lần 8 (01/01/2027):** làm bản 8.2.5 (chưa thử trên Google thật); backlog v8 đổi tên `BACKLOG_STAGING.md`, `BACKLOG.md` là backlog v9. Sửa mục 3.

**Lần 7 (30/12):** main là 8.2.4 (PR 14 đến PR 18), anh Chris thử xong trên STAGING. Anh chuyển repo sang Private và xoá các nhánh cũ. Sửa mục 3, 5, 6, 9.

**Lần 6 (24/12):** 8.1.10 đến 8.1.14 vào main bằng PR 6 đến PR 10, theo lệnh anh Chris. Anh Chris thử xong 8.1.14 trên STAGING ngày 25/12/2026. `CLAUDE.md` cập nhật luật tới 8.1.14 (PR 11).

**Lần 5 (24/12):** 8.1.9 đã gộp vào main (PR 5, commit `1034ee4`; PR 1 đóng ở trạng thái đã gộp; BL101, BL169 đóng). Chunk 5S làm bản 8.1.10 (PR 6). Chunk đổi dịch vụ gửi thư mang tên 5T. Thêm mục 3 mới, sửa mục 5.

**Lần 4 (12/12):** anh chốt lộ trình 3 bước (mục 5): thử 8.1.9 trên STAGING, xanh thì gộp PR 1 vào main; rồi kế hoạch v9; rồi Claude Code chạy trên máy anh. BL99 đã quyết. Nhánh: anh tự xoá `dong-bo-27-11`, `gop-814-28-11`; lỡ xoá `Merge-814-at-28Nov` ngày 05/12, Alex tạo lại đúng commit cũ; `backup_pr1` là bản sao PR 1 do anh tạo; `claude/hopeful-galileo-xa1dv9` giữ tới khi anh ra lệnh. Chạy lại test PR 1 (xanh) và thử gộp trên giấy: xung đột chỉ ở 8 file tài liệu và CI. Sửa mục 3, 4, 5, 6, 9.

**Lần 3 (28/11):** gộp tài liệu nhánh PR 2 vào main (kế hoạch v9, `AGENTS.md`), giữ code 8.1.4; 16 câu BACKLOG của PR 2 giữ số gốc BL70 đến BL85; tạo nhánh `Merge-814-at-28Nov`; đóng PR 2; xoá 3 nhánh thừa bị proxy chặn, anh tự xoá (BL100). Sửa mục 3, 4, 5, 6.

**Lần 2 (tối 27/11):** repo main đã đồng bộ với project (PR 3, BL97 xong); phát hiện nhánh 8.1.9 chưa gộp (PR 1, BL99: 5O, 5N, 5R đã làm ở đó); PR 2 (dịch vụ gửi thư) đã đóng; chuyển Private bị chặn (BL98, anh tự làm); đánh số lại BL70, BL71, BL72 của main thành BL96, BL97, BL98. Sửa mục 3, 4, 5, 6.

Bản trước nữa là `v8/KHOI_DONG_CHAT_MOI.md` (13/11/2026), đã gộp vào file này và xoá. Lần 1 thêm:

* Mục 4 (dòng thời gian quyết định và việc đã xong, 01/11 đến 27/11) và mục 5 (9 việc còn tồn, xếp theo thứ tự làm).
* Mục 2 trỏ tới `v8/HUONG_DAN_DOC_PROJECT.md` (bản đồ đầy đủ các file project). `v8/archive/` đã xoá khỏi project ngày 27/11, chỉ còn trên GitHub.
* Mục 3: kết quả đối chiếu repo GitHub 27/11 (thiếu 5 mục, cũ 4 file, repo đang Public) và BACKLOG còn 35 câu chờ (mục A 31, mục B 4) với BL97, BL98 mới.
* Mục 8: gộp luật giao tiếp cũ với luật làm việc của anh Chris (quy trình soát chéo, quy trình nhiều model, giới hạn chọn model của Alex).
* Mục 9: bỏ các mục đã được sửa hôm nay; memory chỉ để tham khảo, file project thắng.
* Mục 11: câu mẫu để anh mở chat mới.

## 1. Hai điều cần nhớ ngay

* Chat mới KHÔNG thấy chat cũ. Mọi thứ cần biết nằm trong file của project và memory. Memory có hồ sơ, sở thích của anh Chris và vài ghi chú về dự án, nhưng chỉ để tham khảo. Memory và file project nói khác nhau thì tin file project (PROGRESS.md, BACKLOG_STAGING.md, file này), rồi báo anh.
* Chỉ làm đúng việc anh giao ở tin nhắn đầu. Kế hoạch chưa được anh ra lệnh thì không tự thực thi. Tin nhắn đầu chỉ có câu "đọc file này" mà không có việc cụ thể: tóm tắt tình hình cho anh rồi hỏi làm gì tiếp.

Đọc file project bằng `project_read` hoặc `project_search`. Không tìm file project trên ổ đĩa bằng Glob hay Grep.

## 2. Thứ tự đọc để nắm việc (đọc xong mới trả lời)

Bản đồ đầy đủ các file project nằm ở `v8/HUONG_DAN_DOC_PROJECT.md`. Từ 27/11/2026 thư mục `v8/archive/` không còn trong project (7 file lịch sử, bản gốc còn ở thư mục `archive/` trên GitHub, đã so trùng). Cần tra lịch sử cũ: đọc thư mục `archive/` của repo GitHub (`archive/MANIFEST.md` là bảng tra), không đoán.

1. File này.
2. `v8/PROGRESS.md`, chỉ phần đầu: từ đầu file tới trước tiêu đề "Chunk 5Q phần A". Phần đó có trạng thái mới nhất, xếp từ mới nhất xuống cũ hơn. Các mục chunk phía sau là lịch sử, tra khi cần bằng `project_search` (ví dụ tìm "5Q.2 Kết quả test"). File rất dài, không cần đọc hết.
3. `v8/BACKLOG_STAGING.md`: các dòng "Thay đổi so với bản" ở đầu, và mục A (câu hỏi chờ anh). Đọc kỹ các dòng có cột "Chặn" trùng sub chunk được giao.
4. File plan của sub chunk được giao: `v8/plan/KE_HOACH_5J_5P.md`, mục 0 (luật cho mọi chunk), phần của sub chunk ở mục 2, mục 4 (bảng lỗ hổng), mục 5 (chunk 6 go live).
5. Chỉ khi sửa code: `v8/CLAUDE.md` (các luật đánh số và mục "Quy ước làm việc") và `v8/repo/BOOTSTRAP.md`.
6. Chỉ khi cần tra: `v8/docs/01_QUYET_DINH_50_CAU.md` (quyết định nghiệp vụ), `v8/docs/03_KICH_BAN_TEST_40.md` (không tự sửa kết quả mong đợi để test qua; chỉ đổi khi anh duyệt, luật 15 trong `CLAUDE.md`), `v8/HUONG_DAN_VAN_HANH.md`. Không đọc `v8/dist/` và hai bundle trừ khi cần tra (rất lớn).

## 3. Trạng thái tại 02/01/2027

*Mục này và mục 5 phải được ghi đè (không ghi nối thêm) ở cuối mỗi việc, xem mục 7.*

* **`main`: 8.2.6.** Số bản đúng ở `src/Config.gs` (`APP.VERSION`). 8.2.5 và 8.2.6 vào main 02/01/2027 bằng PR 20, **chưa thử trên Google thật**.
* **STAGING:** đang chạy 8.2.4, anh Chris báo xanh 30/12/2026. **PRODUCTION chưa có.**
* **Việc của admin cho 8.2.5, 8.2.6:** `PROGRESS.md` mục Bản 8.2.5 và 8.2.6. Bản 8.2.6 thêm quyền `gmail.readonly`: phải cấp lại quyền ngay sau khi dán, nếu không job tự động ngừng chạy.
* **Email:** GmailApp (dự phòng MailApp). Dịch vụ khác chọn sau go live.
* **Backlog:** v8 ở `BACKLOG_STAGING.md` (chờ anh: BL230, BL231), v9 ở `BACKLOG.md` (gồm BL233 đến BL238 của kế hoạch bản 4). Câu mới từ BL239.
* **Kế hoạch v9:** `plan/KE_HOACH_V9.md` bản 4, chờ anh duyệt S0 đến S3.
* **Repo GitHub `s3894288/thaiput_v8.1.4`:** ngày 02/01/2027 vẫn **Public** (anh định chuyển Private, chưa chuyển). Năm nhánh đã gộp còn đó, anh xoá được: `claude/cap-nhat-claude-md`, `claude/huong-dan-admin`, `claude/docs-8.2.4`, `claude/v8.2.4`, `claude/keen-knuth-tribzv`.
* **Giới hạn phiên Claude trên đám mây:** không xoá được nhánh và không đổi được cài đặt repo.

## 4. Dòng thời gian quyết định và việc đã xong

* **01/11:** anh chốt tối 01/11: KHÔNG tách STAGING và PRODUCTION tới hết chunk 5, mọi bản chỉ dán STAGING. Chunk 6 go live: đơn giản nhất, không mất dữ liệu, 2 bản chức năng tương đương chạy song song, có hướng dẫn tắt hết trigger STAGING.
* **02/11:** giao bản 8.1.4 (5Q phần A): email cố định qua `src/MailTransport.gs` (GmailApp mặc định, CONFIG `MAIL_TRANSPORT`, thiếu quyền thì tự gửi lại bằng MailApp và báo 1 lần mỗi giờ), bỏ hẳn MailFix; đăng nhập Google cho admin (`dist_google_login/`, `HUONG_DAN_VAN_HANH.md` Phần M); xuất 4 hướng dẫn (vận hành, phát hành, thử tải, triển khai Workspace) và 2 chính sách (học viên, tutor); hướng dẫn nâng STAGING từ 8.0.10 lên 8.1.4 (`HUONG_DAN_PHAT_HANH.md` mục 3). Anh dời 5N, 5O sang tuần sau; chốt rà BACKLOG ở lượt cuối chunk 5, sau 5N và 5O, và muốn được nhắc lúc đó; nói sẽ cần thêm một bản thử song song để cập nhật code (chưa làm).
* **05/11:** xuất repo đầy đủ (zip 120 file) để làm việc bằng Claude Code gói Pro. Chiến lược sau go live: JavaScript trên Apps Script, kiểm bằng Node, đưa lên bằng clasp hoặc dán `dist/`. Tạo `HUONG_DAN_GITHUB_CLAUDE_CODE.md`, viết lại README.md, thêm mục "Làm việc bằng Claude Code" vào CLAUDE.md. Anh tải lên GitHub repo `s3894288/thaiput_v8.1.4` (4 commit, 13:43 đến 13:53, commit cuối "Delete thaiput_v8_github.zip").
* **12/11:** anh hỏi admin có tạo được buổi học vào giờ tutor chưa mở không. Trả lời (đã kiểm code và test giả lập): KHÔNG. "Đặt thay" (`apiAdminBook`) chỉ bỏ qua hạn 15:00 hôm trước, vẫn đòi dòng AVAILABILITY `OPEN` và tutor rảnh (báo `NO_TUTOR`); chỉ tutor tự mở giờ (`apiTutorSetAvailability`). Cách làm: nhờ tutor mở giờ (mở thêm được kể cả sau hạn thứ Bảy 22:00, giờ chưa bắt đầu, trong `BOOKING_HORIZON_DAYS` 28 ngày) rồi admin Đặt thay; cách phụ gõ tay dòng AVAILABILITY (chưa thử trên Google thật). Ghi vào `HUONG_DAN_VAN_HANH.md` Phần L4 và BACKLOG BL96. Đóng lại 2 bundle 8.1.4, viết lại `v8/repo/BOOTSTRAP.md`, sửa `test/tools/bundle.js`, ghi 41 file vào project. BACKLOG còn 33 câu chờ (A 29, B 4).
* **13/11:** tạo `v8/KHOI_DONG_CHAT_MOI.md` qua quy trình nhiều agent (agent soát chéo sửa 9 lỗi). Phát hiện memory `overview.md` lỗi thời; anh chưa trả lời có sửa không.
* **27/11:** anh yêu cầu sửa memory cho khớp, rà đồng bộ, tóm tắt cả chuỗi hội thoại thành tài liệu bàn giao, gộp vào KHOI_DONG_CHAT_MOI rồi đổi tên thành PROJECT_MEMORY, tạo md hướng dẫn đọc file project, đối chiếu repo GitHub, tối ưu dung lượng. Anh duyệt xoá 7 file `v8/archive/` khỏi project (bản gốc còn trên GitHub, đã so trùng; không nằm trong bundle). Việc sửa GitHub ghi vào BACKLOG (BL97, BL98), chưa làm. Memory (`overview.md`, `ways-of-working.md` của project) đã sửa cho khớp 8.1.4. CLAUDE.md sửa quy ước 6 (rà BACKLOG sau 5N, 5O) và 7 (bundle giữ làm dự phòng). Không đổi code; test chạy lại xanh hết.
* **27/11 tối:** anh lệnh làm các việc bị chặn. Đồng bộ main qua PR 3 (đã gộp). Phát hiện 2 PR cũ từ phiên Claude Code mà tài liệu project chưa biết: PR 1 (8.1.9) và PR 2 (8.1.5 email). Anh chốt: giữ main 8.1.4, không đụng nhánh khác, đóng PR 2 giữ nhánh. Chuyển Private bị chặn. Đánh số lại BL96, BL97, BL98; thêm BL99.

* **28/11:** anh lệnh gộp nhánh PR 2 vào main thành bản 8.1.4 cập nhật. Alex phát hiện PR 2 có đổi code (8.1.5 email, `test/unit.js` viết lại); anh chốt chỉ lấy tài liệu, giữ code 8.1.4. Trong lúc làm, 2 nhánh PR có commit mới cùng sáng (PR 2 đổi tên chunk email thành 5T, PR 1 đổi số BACKLOG sang BL150 đến BL175), nên giữ số gốc BL70 đến BL85 của PR 2. Gộp qua PR 4 (GitHub Actions xanh); tạo `Merge-814-at-28Nov`; đóng PR 2. Xoá 3 nhánh thừa bị proxy chặn bằng cả git lẫn API (lỗi 403), ghi BL100 cho anh tự xoá. Nhánh 8.1.9 (PR 1) không đụng.
* **05/12:** "Try again": xoá nhánh vẫn bị chặn (403). Đồng bộ project (40 file và 2 bundle), memory. Anh tự xoá `dong-bo-27-11`, `gop-814-28-11`; lỡ xoá `Merge-814-at-28Nov`, Alex tạo lại đúng commit `6bb14bc`.
* **12/12:** anh xác nhận `backup_pr1` do anh tạo; `claude/hopeful-galileo-xa1dv9` chờ lệnh. Anh chốt lộ trình 3 bước (mục 5), BL99 đã quyết: thử 8.1.9 trên STAGING trước, xanh hết thì gộp vào main. Alex chạy lại test PR 1 (xanh) và thử gộp trên giấy (mục 3). Chưa làm bước nào của lộ trình, chờ lệnh.

## 5. Việc còn tồn, xếp theo thứ tự làm

Chỉ làm khi anh ra lệnh.

1. Thử 8.2.6 trên STAGING theo `PROGRESS.md` (gồm cả việc của 8.2.5).
2. Trả lời BL230, BL231 (`BACKLOG_STAGING.md`). BL230 nên quyết trước chuyển hệ thống ở chunk 6.
3. Hướng dẫn go live chunk 6 (chưa viết): `plan/KE_HOACH_5J_5P.md` mục 5, `plan/LO_TRINH_V8_TOI_CUOI.md`, BL52.
4. Kế hoạch v9: duyệt bản 4, trả lời câu ở mục 14.
5. GitHub: chuyển Private; bật "Automatically delete head branches"; bảo vệ `main`; xoá năm nhánh đã gộp.

6. Còn nợ từ trước: soát tổng và thử tải lại (5P); hướng dẫn bản thử song song để cập nhật code.

**Chưa sẵn sàng go live** cho tới khi có hướng dẫn chunk 6 và checklist theo 8.2.x.

**Số phiên bản:** main là 8.2.6, làm tiếp từ 8.2.7. Không dùng lại số cũ.

## 6. Khi cần sửa code

Làm trên repo GitHub bằng Claude Code, nhánh mới từ `main`, theo `CLAUDE.md` mục "Làm việc bằng Claude Code". Bundle trong claude.ai project là bản 8.1.4, **không dùng làm gốc sửa code**. Mọi thay đổi code có test mới và tăng `VERSION`; không sửa `dist/` bằng tay (luật 28).

## 7. Cuối mỗi việc

`npm test` xanh, `npm run build`, commit, mở PR (anh merge). Ghi `PROGRESS.md`, `BACKLOG_STAGING.md`, và ghi đè mục 3, mục 5 của file này.

## 8. Luật làm việc của anh Chris

* Trả lời bằng tiếng Việt. Gọi trợ lý là Alex. Gọi anh Chris là "anh". Anh không viết code: giải thích bằng ngôn ngữ đơn giản, tránh thuật ngữ nặng, nêu rõ từng bước anh phải làm trên Google.
* Không dùng dấu gạch nối làm dấu câu trong câu trả lời và văn bản. Gạch đầu dòng markdown thì được.
* Nói thẳng, harsh, không fluff, không bịa. Con số nào cũng phải lấy từ file hoặc từ kết quả chạy thật. Không biết thì nói không biết. Chủ động nêu giới hạn và rủi ro còn lại.
* Luôn đưa phương án khác khi đề xuất một hướng.
* Soát chéo bằng agent độc lập: việc lớn 2 agent và thử phá, việc nhỏ 1 agent.
* Anh hay chỉ định quy trình nhiều model (orchestrator, worker, supervisor) và mức effort. Alex chỉ chọn được dòng model (sonnet, opus, haiku) và effort cho agent con, không chọn được số phiên bản; Haiku không có effort.
* Mỗi sub chunk giao `PROGRESS.md` (kết quả test, việc của admin, số câu BACKLOG còn chờ) cùng file code đổi (Code.gs, Index.html, appsscript.json khi đổi quyền). Code.gs và Index.html là MỘT file gộp mỗi loại. Gửi file lẻ từng cái, không zip (trừ khi anh yêu cầu xuất cả repo). Không gửi lại md không đổi.
* Hướng dẫn và chính sách chỉ xuất khi anh yêu cầu; mở đầu bằng "Thay đổi so với bản trước"; viết độc lập, không dùng đại từ nhân xưng.
* Kế hoạch chưa được anh ra lệnh thì không làm. Mục chưa duyệt để ở `BACKLOG_STAGING.md`.
* Sau mỗi việc cập nhật file mới nhất vào claude.ai project (`v8/`) bằng `project_write`, gồm cả 2 bundle; xoá bản thay thế, giữ project gọn.

## 9. Chỗ tài liệu còn lệch (biết trước để khỏi vấp)

* Bảng phiên bản ở `plan/KE_HOACH_5J_5P.md` mục 1 là số cũ.
* claude.ai project (`v8/`) và `HUONG_DAN_DOC_PROJECT.md` phản ánh bản 8.1.4. Nguồn đúng là `main` trên GitHub.
* `docs/`, `policy/`, các `HUONG_DAN_*` có thể còn câu viết theo bản cũ: khi lệch, `src/` và `CLAUDE.md` thắng.

## 10. Nếu bí

Hỏi anh một câu ngắn, kèm 2 đến 3 phương án để anh chọn. Không đoán, không tự mở rộng phạm vi.

## 11. Câu mẫu cho anh Chris mở chat mới

Ba câu đầu tiên mẫu:

* "Đọc v8/PROJECT_MEMORY.md rồi cho anh biết việc kế tiếp để go live (mục 5)."
* "Đọc v8/PROJECT_MEMORY.md rồi cho anh biết tình hình, chưa làm gì."
* "Đọc v8/PROJECT_MEMORY.md rồi rà BACKLOG với anh."

Dòng tuỳ chọn cho Project instructions (để chat mới tự đọc file này):

* "Khi bắt đầu chat mới, đọc v8/PROJECT_MEMORY.md trước khi làm bất cứ việc gì. Trả lời tiếng Việt, gọi trợ lý là Alex."
