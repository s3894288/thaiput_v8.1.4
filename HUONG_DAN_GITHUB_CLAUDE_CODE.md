# Hướng dẫn dùng repo GitHub với Claude Code (bản 8.2.7)

*Cập nhật 05/11/2026, bổ sung 28/11, 12/12, 24/12 và 30/12/2026. Dành cho admin không viết code. Chiến lược: sau go live, sửa hệ thống bằng Claude Code (gói Pro) trên repo này; code JavaScript trong `src/` được kiểm bằng bộ test Node rồi đưa lên Apps Script.*

## Thay đổi so với bản trước

* **02/01/2027:** bản 8.2.7. PR 20 (8.2.5, 8.2.6) đã gộp vào `main`; 8.2.7 đi bằng một PR mới. Xoá nhánh sau khi gộp: `PROGRESS.md` mục "Nhánh GitHub sau khi gộp". Câu chờ nay ghi ở `BACKLOG.md`. Repo còn **Public** (02/01/2027): chuyển Private (Settings, Danger Zone).
* **30/12/2026:** `main` là 8.2.4 (PR 14, 15, 18), đã thử trên STAGING. Repo đã là **Private**. Anh Chris đã xoá các nhánh cũ (kể cả `claude/hopeful-galileo-xa1dv9`, `backup_pr1`, `Merge-814-at-28Nov`); còn `main` và vài nhánh đã gộp. Các dòng dưới là lịch sử.
* **24/12/2026:** `main` là 8.1.14 (PR 6 đến PR 10). Anh Chris thử xong 8.1.14 trên STAGING ngày 25/12/2026. Trước đó 8.1.9 vào main bằng PR 5 (commit `1034ee4`; PR 1 đóng ở trạng thái đã gộp). Còn giữ `Merge-814-at-28Nov` (dự phòng 8.1.4), `claude/wizardly-gates-8xzfbn`, `backup_pr1`, `claude/hopeful-galileo-xa1dv9`. Các dòng 28/11 và 12/12 dưới đây là lịch sử. 8.1.10 thêm quyền trong `appsscript.json`: sau `clasp push` phải cấp quyền lại trước mọi bước khác.
* **12/12/2026:** nhánh nay là `main` (8.1.4), `Merge-814-at-28Nov`, `claude/wizardly-gates-8xzfbn` (PR 1, 8.1.9; thử trên STAGING rồi gộp, BL101), `backup_pr1` (bản sao PR 1 anh tạo), `claude/hopeful-galileo-xa1dv9` (giữ tới khi anh ra lệnh, BL100). Phiên Claude trên đám mây không xoá được nhánh và không đổi được cài đặt repo (proxy chặn, lỗi 403); Claude Code chạy trên máy anh thì làm được. Lỡ xoá nhánh: bấm **Restore** ngay trên trang Branches. Nên bật Settings, General, **Automatically delete head branches** (nhánh tự xoá sau khi gộp PR) và Settings, Rules, Rulesets, **Restrict deletions** cho nhánh cần giữ.
* **28/11/2026:** repo đã có từ 05/11: `s3894288/thaiput_v8.1.4`; mục 1 chỉ dùng khi dựng lại repo từ đầu. Repo còn để **Public**: chuyển Private ngay (Settings, Danger Zone, Change visibility, Make private; BACKLOG BL98). Nhánh: `main` (8.1.4, nguồn chuẩn), `Merge-814-at-28Nov` (bản chụp 28/11), `claude/wizardly-gates-8xzfbn` (PR 1, bản 8.1.9 chưa gộp, BL99); 3 nhánh thừa chờ anh xoá (BL100: tab **Code**, **Branches**, thùng rác). Làm việc trên main; làm tiếp bản 8.1.9 thì làm trên nhánh của PR 1 và đọc BACKLOG, PROGRESS của chính nhánh đó. Dùng thêm Codex hoặc Gemini CLI: đọc `AGENTS.md`. 2 bundle trong claude.ai project (`v8/repo/`) giữ làm bản dự phòng.
* Bản đầu tiên (05/11): thay cho cách cũ chỉ dùng 2 file bundle trong claude.ai project.

## 1. Đưa repo lên GitHub (1 lần, khoảng 15 phút)

1. github.com → **New repository** → tên ví dụ `thaiput-v8` → chọn **Private** (bắt buộc: repo có tài liệu nội bộ) → **Create repository**. Không tick "Add a README".
2. Giải nén file zip trên máy tính.
3. Trang repo vừa tạo → **uploading an existing file** → kéo **toàn bộ nội dung bên trong** thư mục `thaiput_v8` (không kéo chính thư mục) vào trang → **Commit changes**. Thư mục ẩn `.github` và các file `.gitignore`, `.clasp.json.example` phải lên cùng: trên Mac bấm Cmd + Shift + . trong Finder để thấy file ẩn; trên Windows bật "Hidden items" trong File Explorer.
4. Kiểm: tab **Actions** có lượt chạy "test" màu xanh sau vài phút. Đỏ: chụp màn hình cho Claude Code.

Phương án khác: cài GitHub Desktop, chọn thư mục đã giải nén, **Publish repository** (đưa cả file ẩn, không lo sót).

## 2. Mở repo bằng Claude Code

1. claude.ai → Claude Code (web hoặc ứng dụng) → kết nối GitHub → chọn repo `thaiput-v8`.
2. Claude Code tự đọc `CLAUDE.md` (luật kỹ thuật, quy trình). Không cần dán bundle như trước.
3. Câu lệnh mẫu đầu phiên: "Đọc PROGRESS.md mục đầu và BACKLOG.md, làm BL233 (thư xác nhận và thư từ chối đăng ký còn gửi trong khoá), chạy npm test, npm run build, cập nhật PROGRESS.md, commit."

**Tiết kiệm lượt dùng gói Pro:**
* Mỗi phiên giao một việc rõ ràng (một sub chunk, một lỗi).
* Dặn "không đọc archive/ và dist/" (file rất lớn) trừ khi cần tra.
* Đầu phiên mới không cần kể lại bối cảnh: `CLAUDE.md`, `PROGRESS.md` đã có.
* Việc lớn mới yêu cầu 2 agent soát chéo; việc nhỏ 1 agent.

## 3. Đưa code lên Apps Script

### Cách A: dán tay (đang dùng, không cần cài gì)

Sau mỗi việc Claude Code commit `dist/`. Mở `dist/Code.gs`, `dist/Index.html` trên GitHub → nút **Copy raw file** → dán theo `HUONG_DAN_PHAT_HANH.md` mục 2.

### Cách B: clasp (đẩy thẳng `src/`, sau go live)

Chưa thử trên dự án thật của thaiput: thử trên STAGING trước.

1. Bật Apps Script API: script.google.com/home/usersettings → **Google Apps Script API: Bật**, bằng tài khoản chạy hệ thống.
2. Máy cài Node 20 trở lên (clasp bản 3). Trong thư mục repo: `npm install`.
3. Tạo OAuth client riêng, làm một lần. Client mặc định của clasp sẽ bị tắt từ 01/03/2027 nên phải dùng client của mình.
   1. Mở console.cloud.google.com bằng tài khoản chạy hệ thống, bấm **New project**, đặt tên ví dụ `thaiput clasp`.
   2. Trong project đó, vào **APIs & Services**, **Library**, bật **Apps Script API** (script.googleapis.com, bắt buộc). Nên bật thêm **Google Drive API**, **Service Usage API**, **Cloud Logging API** để dùng đủ lệnh.
   3. Vào **APIs & Services**, **OAuth consent screen**, điền tên ứng dụng và email. Tài khoản Workspace thì chọn **Internal**.
   4. Vào **Credentials**, **Create credentials**, **OAuth client ID**, loại **Desktop app**, bấm **Create**, rồi **Download JSON**.
   5. Đổi tên file tải về thành `client_secret.json`, đặt ở thư mục gốc của repo. File này là bí mật: `.gitignore` đã chặn, không gửi cho ai.
4. Đăng nhập: `npm run clasp:login` (lệnh đã kèm `--creds client_secret.json`). Trình duyệt mở, đăng nhập đúng tài khoản chạy hệ thống. Máy đang đăng nhập bằng client cũ thì chạy lại lệnh này một lần.
5. Lấy Script ID: trình soạn Apps Script → **Cài đặt dự án** → **ID tập lệnh**. Chép `.clasp.json.example` thành `.clasp.json`, thay `DIEN_SCRIPT_ID_CUA_DU_AN_APPS_SCRIPT` bằng ID đó. File `.clasp.json` không lên GitHub (đã chặn trong `.gitignore`).
6. **Cảnh báo lần đầu:** dự án đang dùng cách A có `Code.gs` gộp và `Index.html` gộp. `npm run clasp:push` thay toàn bộ file của dự án bằng 60 file trong `src/` (50 file `.gs`, 9 file `ui/*.html`, `appsscript.json`). Sau lần đẩy đầu mở trình soạn kiểm: không còn `Code.gs`, `Index`; có `Config`, `Api`, `ui/Index`... Còn `Code.gs` gộp thì xoá tay ngay (để lại thì mọi hàm bị khai báo hai lần).
7. Mỗi lần cập nhật: **Bảo trì: chỉ xem** → `npm run clasp:push` → F5 Sheets → menu 1 → menu 2 → **Triển khai phiên bản mới** (sửa bản triển khai cũ) → **Bảo trì: tắt**. Thứ tự như `HUONG_DAN_PHAT_HANH.md` mục 2, chỉ thay bước dán bằng `clasp push`.
8. STAGING và PRODUCTION là 2 Script ID khác nhau: đổi ID trong `.clasp.json` trước khi đẩy; luôn đẩy STAGING trước.

Không trộn hai cách trên cùng một dự án. Quay về cách A: xoá hết file `.gs` riêng trong trình soạn, dán lại `dist/Code.gs`.

## 4. Những gì không có trong repo

* `demo/` (bản demo giao diện chunk 4): không có trong bản lưu của project; `test/build_demo.js` không chạy được. Không ảnh hưởng hệ thống.
* Script ID, khoá đăng nhập Google, link `/exec`, dữ liệu học viên: không bao giờ commit.
* Claude.ai project vẫn giữ tài liệu để đọc trong chat; nguồn đúng của code từ nay là GitHub.
