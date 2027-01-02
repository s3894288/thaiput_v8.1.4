# V9, làn Claude Code trên đám mây (B)

> **Ngày 12/12/2026.** File này thay phần "môi trường chạy Claude" rải trong `plan/KE_HOACH_V9_CHI_TIET.md` và `plan/KE_HOACH_V9_TOI_UU_DIEU_PHOI.md` (hai file đó bị xoá sau khi bộ mới vào repo). **Đọc trước:** `plan/KE_HOACH_V9.md` mục 13 (ba làn Claude, Codex, Gemini), rồi file này. File song song cho máy anh: `plan/V9_CLAUDE_LOCAL_MAC.md` (C), cùng khung mục để so cạnh nhau.
>
> Phạm vi: Claude Code chạy trên đám mây như hiện nay (claude.ai/code), là bản mới nhất và đúng nhất của làn Claude. Codex và Gemini không đổi, xem A. Mọi dữ kiện về Claude Code kiểm trên tài liệu chính thức ngày 12/12/2026, nguồn ở mục 12; chỗ không kiểm được ghi UNVERIFIED.

## 1. Khác nhau giữa cloud và local

Bảng này giống hệt trong B và C.

| Hạng mục | B. Cloud (claude.ai/code) | C. Local (MacBook Pro) |
|---|---|---|
| Nơi chạy | Máy ảo do Anthropic quản lý. Phiên chạy tiếp khi anh đóng laptop. Mở từ trình duyệt claude.ai/code, ứng dụng Claude trên điện thoại hoặc máy tính, hoặc từ terminal bằng `claude --cloud "việc cần làm"` | Terminal của MacBook (hoặc ứng dụng Claude Desktop, tab Code, chọn Local). Tắt máy hoặc đóng terminal thì phiên dừng. Muốn xem hoặc lái từ điện thoại thì bật Remote Control (`/remote-control`) |
| Repo và nhánh | Mỗi phiên bắt đầu từ một bản clone mới lấy từ GitHub. Claude làm trên nhánh `claude/<việc>`. Nhánh chưa đẩy lên GitHub thì phiên bắt đầu từ commit đã đẩy hoặc từ nhánh mặc định | Một bản clone cố định trên máy. Anh chọn nhánh bằng `git switch`, nhớ `git fetch` trước. Việc song song: `claude --worktree <tên>` (mỗi việc một thư mục và một nhánh riêng) |
| Quyền đẩy và xoá nhánh | Đi qua proxy GitHub của Anthropic: đẩy nhánh, mở, gộp, đóng PR được. XOÁ NHÁNH và đổi cài đặt repo bị chặn, lỗi 403 (BACKLOG BL100 của main); tài liệu ghi proxy từ chối xoá nhánh và đẩy tag. Thử lại vô ích, anh tự xoá trên GitHub | Không qua proxy. Quyền bằng đúng quyền của tài khoản GitHub anh đăng nhập ở máy (`gh auth login`). Xoá nhánh được (`git push origin --delete <nhánh>`), đổi cài đặt repo bằng trang Settings của GitHub. Vẫn nên bật luật chống xoá nhánh quan trọng (BL179) |
| MCP và kết nối Google | Connector Google Calendar, Gmail, Drive kết nối ở claude.ai/customize/connectors, dùng được trong phiên. GitHub MCP đã gỡ: dùng `gh api` (REST); GraphQL bị từ chối nên `gh pr`, `gh issue` lỗi. MCP thêm bằng `claude mcp add` ở máy anh không có trong cloud; chỉ file `.mcp.json` đã commit mới có | `claude mcp add` ngay tại máy. Connector claude.ai tự hiện trong `/mcp` khi đăng nhập bằng tài khoản claude.ai (không dùng khoá API). `gh pr`, `gh issue` chạy bình thường vì không qua proxy |
| Khoá bí mật | Khoá dịch vụ ngoài thêm vào môi trường cloud dạng network secret (proxy gắn vào yêu cầu, khoá không vào máy ảo). Biến môi trường của môi trường ai dùng cũng đọc được nên không để khoá ở đó. Không bao giờ đưa khoá production vào phiên | Đăng nhập Claude nằm trong Keychain của macOS. Đăng nhập clasp nằm ở `.clasprc.json` trong thư mục home, ngoài repo. `.clasp.json` bị `.gitignore` chặn. Khoá dịch vụ gửi thư chỉ ở Script Properties và GitHub Secrets, không bao giờ trên máy hay trong repo |
| clasp | Chưa cấu hình trong phiên cloud (UNVERIFIED: chưa thử đăng nhập clasp ở cloud). Mặc định đưa code lên Apps Script bằng dán `dist/` (cách A của `HUONG_DAN_GITHUB_CLAUDE_CODE.md`) | `npm run clasp:login`, `.clasp.json` trỏ STAGING (không commit), `npm run clasp:push` (cách B của `HUONG_DAN_GITHUB_CLAUDE_CODE.md`, tài liệu ghi là "sau go live"; chuyển STAGING từ dán tay sang đây chỉ khi anh chốt BL177 (a); không trộn hai cách trên một dự án) |
| Chạy test | Máy ảo có sẵn Node 22 (mặc định) và 24. `npm ci` rồi `npm test`. Cài sẵn phụ thuộc bằng setup script của môi trường (cache nếu xong trong khoảng 5 phút) hoặc hook SessionStart | `npm ci` rồi `npm test` với Node 22. Xanh trên 8.1.9: 34/34, 46/46, 228/228, 71/71, 2/2 (trên 8.1.4: 34/34, 46/46, 134/134, 48/48, 2/2) |
| Theo dõi PR | Công cụ `subscribe_pr_activity` của phiên đưa bình luận và kết quả CI vào phiên (UNVERIFIED trong tài liệu chính thức). Auto-fix PR cần cài Claude GitHub App. Đọc luồng review bằng `gh api repos/{owner}/{repo}/pulls/{n}/...` | `gh pr view`, `gh pr checks` (UNVERIFIED, chưa mở được tài liệu gh). `claude --from-pr <số PR>` mở lại phiên đã gắn với PR. Auto-fix chỉ có ở cloud. Codex review trên GitHub chạy ở cả hai |
| Giới hạn dùng | Dùng chung hạn mức gói với mọi việc khác của Claude; không tính phí riêng cho máy ảo. Chạy nhiều phiên song song thì tốn hạn mức tỷ lệ thuận. Gói Pro và Max có hạn 5 giờ và hạn tuần | Cùng một hạn mức gói, cùng hạn 5 giờ và hạn tuần. Kiểm bằng `/status`. Máy anh phải bật và có mạng suốt lúc chạy |

## 2. Nơi chạy và cách mở phiên

Phiên cloud là phiên Claude Code chạy trên hạ tầng đám mây, mặc định do Anthropic quản lý. Có năm cách mở (docs: Use Claude Code in the cloud):

* Trình duyệt: claude.ai/code.
* Điện thoại: tab **Code** trong ứng dụng Claude.
* Ứng dụng Claude Desktop: chọn môi trường trong nhóm **Cloud**.
* Terminal: `claude --cloud "việc cần làm"` (tên cũ `--remote` vẫn chạy nhưng đã bị bỏ dần).
* Việc theo lịch (cloud scheduled tasks), mỗi lượt chạy là một phiên cloud.

Gói cần có: Pro, Max, Ultra hoặc Team (Enterprise cần ghế có Claude Code). Nối GitHub bằng một trong hai cách: cài Claude GitHub App khi làm quen (onboarding), hoặc chạy `/web-setup` ở terminal để gửi token `gh` của máy sang tài khoản Claude.

**Môi trường (environment).** Mỗi phiên chạy trong một môi trường đã lưu: mức mạng, biến môi trường, setup script. Môi trường đầu tiên là **Default** với mạng **Limited** (chỉ tới kho gói như npm, PyPI và các tên miền trong danh sách cho phép). Ví dụ thật của phiên soạn file này: `brew.sh`, `cli.github.com`, `docs.github.com` không mở được vì ngoài danh sách (lỗi `ENOTFOUND`). Muốn mở: sửa môi trường, thêm tên miền ở ô **Allowed domains**; phiên đang chạy theo cài đặt mới trong khoảng một phút, sau đó vẫn chặn thì mở phiên mới.

**Tài nguyên và thời gian** (con số xấp xỉ theo tài liệu, có thể đổi): 4 vCPU, 16 GB RAM, 30 GB đĩa. Lệnh Claude chạy ở tiền cảnh chờ mặc định 2 phút, tối đa 10 phút; quá hạn thì chuyển nền và chạy thêm tối đa 30 phút. Setup script chỉ được cache khi chạy xong trong khoảng 5 phút. Hook SessionStart bị huỷ sau 600 giây nếu không đặt `timeout`.

**Phiên hết hạn.** Phiên cloud dừng sau một thời gian không hoạt động và máy ảo bị thu hồi. Mở lại phiên từ claude.ai/code để cấp máy ảo mới: lịch sử hội thoại còn; lệnh shell đang chạy dở và subagent đang chạy không còn, nhờ Claude chạy lại hoặc cho subagent tiếp tục.

## 3. Repo, nhánh, quyền đẩy và xoá nhánh

* Mỗi phiên bắt đầu từ bản clone mới của repo trên GitHub. Việc chưa đẩy lên GitHub thì phiên sau không thấy. Quy tắc: cuối mỗi cửa sổ Claude phải đẩy nhánh và ghi `NEXT.md` (A mục 13.1 điểm 4).
* Nhánh làm việc: `claude/<việc>`. Hiện repo có `main` (8.1.4), `Merge-814-at-28Nov`, `claude/wizardly-gates-8xzfbn` (PR 1, 8.1.9), `backup_pr1`, `claude/hopeful-galileo-xa1dv9` (giữ tới khi anh ra lệnh, BL100). Muốn làm tiếp trên 8.1.9 thì mở phiên trên nhánh PR 1 và đọc `PROGRESS.md`, `BACKLOG.md` của chính nhánh đó.
* **Proxy GitHub.** Mọi thao tác GitHub từ máy ảo đi qua proxy giữ khoá thật ngoài máy ảo. Tài liệu ghi proxy: từ chối xoá nhánh và đẩy thứ không phải nhánh (như tag); không giới hạn nhánh nào được cập nhật (muốn giới hạn thì dùng branch protection hoặc ruleset trên GitHub); chỉ phục vụ repo đã gắn vào phiên (repo khác bị 403 `is not enabled for this session`); từ chối GraphQL bằng 403 và chỉ đường `gh api repos/{owner}/{repo}/...`.
* **Hệ quả đã gặp (BACKLOG BL100 của main):** phiên cloud không xoá được nhánh và không đổi được cài đặt repo (ví dụ chuyển Private, BL98). Cách làm: anh tự xoá trên GitHub (tab Code, Branches, thùng rác), hoặc dùng Claude Code ở máy (C). Lỡ xoá nhầm: bấm **Restore** ngay trên trang Branches. Để khỏi lỡ tay, bật luật chống xoá cho nhánh cần giữ (đề xuất BL179).
* `gh` đã cài sẵn trong máy ảo và không cần `gh auth login`. Dùng `gh api` cho REST; `gh workflow list` chạy được; `gh pr`, `gh issue` không chạy (dùng GraphQL). Review thread, auto merge, trạng thái nháp: `gh api repos/{owner}/{repo}/pulls/{n}/ccr/` (chỉ dẫn của phiên này, UNVERIFIED trong tài liệu chính thức). CI: `gh api repos/{owner}/{repo}/commits/{sha}/check-runs`.

## 4. Cấu hình Claude Code: CLAUDE.md, AGENTS.md, settings

**Cái gì có trong phiên cloud, cái gì không** (docs: Cloud environments, mục What carries over):

| Mục | Có trong cloud | Vì sao |
|---|---|---|
| `CLAUDE.md` của repo, `.claude/rules/` | Có | nằm trong bản clone |
| `.claude/settings.json` của repo: hook, luật `deny`, `ask` | Có (phiên một repo) | nằm trong bản clone |
| `.claude/settings.json`: luật `allow`, `additionalDirectories` | Không (môi trường do Anthropic quản lý) | cần workspace trust, phiên bắt đầu khi chưa có |
| `.claude/agents/`, `.claude/skills/`, `.claude/commands/` của repo | Có | nằm trong bản clone |
| `.mcp.json` của repo | Có (phiên một repo) | nằm trong bản clone |
| `~/.claude/CLAUDE.md`, `~/.claude/agents/`, `~/.claude/settings.json` ở máy anh | Không | nằm trên máy anh, không trong repo |
| MCP thêm bằng `claude mcp add` ở phạm vi local hoặc user | Không | ghi vào `~/.claude.json` trên máy anh |

Nguyên tắc: **muốn cloud dùng thì commit vào repo.**

**AGENTS.md.** Tài liệu ghi Claude Code đọc `AGENTS.md` khi thư mục làm việc và các thư mục trên nó không có `CLAUDE.md` (cần Claude Code 2.1.277 trở lên); nếu có cả hai mà `CLAUDE.md` không nhập `AGENTS.md` thì chỉ đọc `CLAUDE.md`. Repo v8 hiện có `CLAUDE.md` đầy đủ nên Claude đọc file đó; `AGENTS.md` v8 dành cho Codex và Gemini (luật làn). Ở repo v9 (A mục 13.1 điểm 2), `CLAUDE.md` chỉ gồm một dòng `@AGENTS.md`: cú pháp nhập `@đường/dẫn` được tài liệu xác nhận, sâu tối đa bốn lớp, đường dẫn tương đối tính từ file chứa dòng nhập.

**Biến môi trường và khoá.** Biến môi trường và setup script của môi trường ai dùng cũng đọc được, nên không để khoá ở đó. Khoá dịch vụ ngoài: thêm dạng network secret (proxy gắn vào yêu cầu tới tên miền anh liệt kê, khoá không vào máy ảo). Biến `ANTHROPIC_API_KEY` đặt trong môi trường cloud không đè đăng nhập gói của anh.

## 5. MCP và kết nối Google

* **Connector claude.ai.** Google Calendar, Gmail, Drive kết nối ở claude.ai/customize/connectors (đăng nhập Google ở đó, không làm được từ trong phiên). Kết nối xong, phiên cloud dùng được; lưu lượng connector đi qua máy chủ Anthropic nên không cần thêm tên miền vào **Allowed domains**. Phiên chờ anh duyệt một lượt gọi connector có thể hết hạn trong lúc chờ.
* **Vai trò:** kiểm sự kiện Meet trên lịch thử, đọc Sheets v8 khi viết `import_sheets` (A mục 13.3).
* **GitHub:** GitHub MCP đã gỡ khỏi phiên này; công cụ có sẵn là `gh api` (REST) và `subscribe_pr_activity` (xem mục 8).
* **Thêm MCP cho v9** (Supabase chỉ đọc, Playwright, Context7, Cloudflare, xem A mục 13.3): cloud chỉ thấy MCP khai trong `.mcp.json` đã commit. Lệnh tạo file đó chạy ở máy (xem C mục 5): `claude mcp add --scope project ...`. Cloud nạp server của `.mcp.json` mà không hỏi duyệt, nên chỉ commit server anh tin, và không bao giờ để khoá production trong đó. Khoá chèn bằng biến dạng `${TÊN_BIẾN}` đặt ở môi trường.

## 6. Subagent, hook, worktree

**Claude chính điều phối** (cùng cách ở cloud và local, khác chỗ chạy): anh giao một việc cho Claude chính; Claude chính tách việc, mỗi việc con giao cho một subagent chạy bằng Sonnet với bản giao việc đầy đủ và tiêu chí chấp nhận (thợ), một subagent chạy bằng Opus soát từng báo cáo của thợ (người soát), Claude chính chỉ đem lên cho anh những quyết định thật. Subagent là file Markdown có phần đầu YAML trong `.claude/agents/` (repo) hoặc `~/.claude/agents/` (máy anh). Chỉ `name` và `description` là bắt buộc; `model` nhận `sonnet`, `opus`, `haiku`, `fable`, mã đầy đủ hoặc `inherit`. Repo đã có hai file mẫu của anh trên nhánh PR 1: `.claude/agents/worker-sonnet.md` (`model: sonnet`) và `.claude/agents/supervisor-opus.md` (`model: opus`); trên `main` chưa có, sẽ vào cùng PR 1 (BL101). Gọi: nói thẳng trong lời giao ("dùng subagent worker-sonnet để ...") hoặc nhắc tên; cả phiên chạy như một subagent bằng `claude --agent <tên>`. Theo tài liệu, subagent mặc định được tạo subagent con tới ba lớp dưới hội thoại chính (đổi bằng `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, đặt 1 là tắt).

**Ở cloud:** file `.claude/agents/` đã commit tự có trong phiên. Subagent đang chạy mà máy ảo bị thu hồi thì dừng (xem mục 2). Mỗi phiên cloud là một máy ảo cô lập nên chạy song song bằng cách mở nhiều phiên (`claude --cloud` nhiều lần, mỗi lần một phiên riêng); không cần `git worktree`.

**Hook.** Khai trong `.claude/settings.json` (commit được, cloud đọc) hoặc `.claude/settings.local.json` (riêng anh, không commit). Cấu trúc ba lớp: sự kiện (`SessionStart`, `PreToolUse`, `PostToolUse`, `Stop`, ...), nhóm khớp (`matcher`, ví dụ `Edit|Write`), lệnh (`type: command` và các loại khác). Thoát mã 0 là qua, mã 2 là chặn (với `PreToolUse` chặn lệnh gọi công cụ). Ví dụ dùng cho repo này: hook `SessionStart` chạy `npm ci` để phiên nào cũng có node_modules.

## 7. Chạy test, build, clasp và đẩy STAGING

```bash
npm ci
```

```bash
npm test
```

```bash
npm run build
```

Kết quả đúng trên 8.1.9: năm dòng `34/34`, `46/46`, `228/228`, `71/71`, `2/2` đạt; `npm run build` in một dòng liệt kê `dist/` và không làm `git status` đổi (nếu `dist/` đổi tức `src/` đã đổi mà chưa commit `dist/`). Trên 8.1.4: `134/134` tích hợp và `48/48` giao diện.

* Lệnh dài: `npm test` đo ở máy ảo cloud mất khoảng 2 phút 38 giây, quá mức chờ tiền cảnh mặc định 2 phút, nên Claude Code chuyển lệnh sang nền và báo lại kết quả khi xong; không phải lỗi.
* **STAGING:** cloud không có đăng nhập clasp (UNVERIFIED), nên đưa code lên STAGING bằng dán `dist/Code.gs`, `dist/Index.html` theo `HUONG_DAN_PHAT_HANH.md` mục 2 (anh làm), hoặc chuyển sang local (C) để dùng `npm run clasp:push`; việc chuyển STAGING từ dán tay sang `clasp push` chỉ làm sau khi anh chốt BL177 (a), vì `HUONG_DAN_GITHUB_CLAUDE_CODE.md` ghi cách B là "sau go live". Không trộn hai cách trên cùng một dự án Apps Script.
* Thứ tự phát hành luật 38: dán code, lưu, chạy menu 1, rồi mới Triển khai phiên bản mới. Không đẩy PRODUCTION khi chưa xong chunk 6 (quy ước 5 của `CLAUDE.md`).

## 8. Theo dõi PR và vòng đời việc

Vòng đời một việc giữ nguyên như A mục 13.2. Phần riêng của làn Claude ở cloud:

1. Anh (hoặc phiên kế hoạch thứ Hai) giao việc kèm `NEXT.md`; Claude mở nhánh `claude/<việc>`, code và test, mở PR nháp.
2. Theo dõi: gọi `subscribe_pr_activity` cho PR để bình luận review và kết quả CI đi thẳng vào phiên (công cụ của phiên này, UNVERIFIED trong tài liệu chính thức). Cài Claude GitHub App thì có thêm Auto-fix: Claude nhận bình luận review và CI hỏng của PR rồi sửa; GitHub không báo xung đột khi nhánh gốc đi tiếp, nên xung đột phải nhờ Claude rebase. Bản trả lời của Claude trên GitHub đăng dưới tên tài khoản anh, có ghi nhãn là Claude Code.
3. Codex review tự động trên PR (hoặc `@codex review`); Claude sửa theo review tới khi hết mục CAO và VỪA.
4. CI chạy kiểm làn (A mục 13.1 điểm 3). Anh merge, Claude không merge.
5. Cuối cửa sổ: cập nhật `PROGRESS.md`, `NEXT.md`, `BACKLOG.md`, đẩy nhánh. PR dưới 300 dòng, test xanh mới kết thúc.

Tìm lại phiên của một PR: `claude --from-pr <số>` ở terminal, hoặc claude.ai/code.

## 9. Giới hạn dùng gói và cách tiết kiệm

* Gói Pro và Max có hạn **5 giờ** và hạn **tuần**; Claude và Claude Code dùng chung hạn mức, nên chat ở claude.ai cũng trừ vào đây. Phiên cloud tính vào hạn mức gói, không tính phí máy ảo riêng; chạy nhiều phiên song song tốn hạn mức tương ứng.
* Chạm hạn 5 giờ giữa chừng, Claude Code có thể hoàn thành bước đang làm rồi dừng ("Usage limit reached · wrapping up"); phần dư nhỏ, tính vào hạn tuần, chỉ áp cho câu trả lời đang chạy. Khi chạm hạn: chờ đặt lại, bật usage credits, hoặc nâng gói (Pro lên Max).
* Bội số Max 5x và 20x so với Pro: bài hỗ trợ chính thức không nêu con số (UNVERIFIED); câu "Pro bằng khoảng một phần năm Max" của bản 1 giữ nguyên, dùng số đo thật của tuần S0 (A mục 13.4).
* Tiết kiệm: mỗi cửa sổ một việc, một PR dưới 300 dòng; dặn Claude không đọc `archive/` và `dist/` (file rất lớn); việc nhỏ dùng thợ Sonnet, chỉ việc lớn mới soát bằng Opus; giữ 20% trần tuần cho sửa lỗi v8.
* Kiểm lượng còn lại bằng `/status` ở terminal; ở cloud xem trên claude.ai (bài hỗ trợ chỉ nêu `/status`, UNVERIFIED cho giao diện web).

## 10. Lỗi hay gặp

| Dấu hiệu | Nguyên nhân | Cách xử |
|---|---|---|
| `403` khi xoá nhánh, hoặc khi đổi cài đặt repo | Proxy GitHub chặn (BL100, BL98) | Anh tự làm trên GitHub, hoặc dùng C |
| `GitHub GraphQL is not available from Claude Code sessions` khi chạy `gh pr` hoặc `gh issue` | Proxy từ chối GraphQL | Dùng `gh api repos/{owner}/{repo}/...` (REST) |
| `GitHub access to ... is not enabled for this session` | Repo chưa gắn vào phiên | Mở phiên mới và chọn đúng repo |
| `ENOTFOUND` khi tải trang hoặc gói | Tên miền ngoài danh sách của môi trường | Thêm vào **Allowed domains**, chờ khoảng một phút, thử lại; còn lỗi thì mở phiên mới |
| `Branch <tên> is not on GitHub` khi chạy `claude --cloud` | Nhánh chưa đẩy hoặc đã bị GitHub xoá sau khi gộp PR | Đẩy nhánh rồi mở phiên mới, hoặc dùng điểm xuất phát mà dòng báo nêu |
| Phiên "hết hạn" khi quay lại sau lâu | VM bị thu hồi | Mở lại từ claude.ai/code; nhờ Claude chạy lại lệnh và subagent đã dừng |
| MCP không thấy trong phiên | MCP thêm ở máy bằng `claude mcp add` không lên cloud | Ghi vào `.mcp.json` rồi commit |
| Connector claude.ai chưa kết nối | Phải kết nối ở claude.ai/customize/connectors | Làm ở đó, không làm trong phiên |

## 11. Khi nào chuyển sang local, và quay lại

Chuyển sang C khi cần: xoá nhánh hoặc đổi cài đặt repo; `clasp push` lên STAGING (sau khi anh chốt BL177 (a)); thêm MCP riêng; chạy việc quá giới hạn máy ảo (4 vCPU, 16 GB RAM, 30 GB đĩa, xấp xỉ); mở nhiều worktree song song; dùng `gh pr`, `gh issue` đầy đủ. Hướng dẫn từng bước: `plan/V9_CLAUDE_LOCAL_MAC.md` mục 11. Chuyển một phiên cloud đang dở sang terminal là `claude --teleport` (xem C mục 11, bước 17); chiều ngược lại từ terminal lên cloud không đẩy được phiên đang chạy, chỉ mở phiên cloud MỚI bằng `claude --cloud "..."` sau khi đã đẩy nhánh. Ứng dụng Claude Desktop có nút **Continue in cloud** trong menu phiên cho phiên local của nó.

Quay lại cloud khi việc nhỏ, cần làm từ điện thoại, hoặc muốn phiên chạy tiếp lúc máy tắt. Bản sao hai bên chỉ đồng bộ qua GitHub: đẩy nhánh bên này, `git fetch` bên kia. Không làm cùng một nhánh ở hai nơi cùng lúc.

## 12. Nguồn đã mở và ngày kiểm

Kiểm ngày 12/12/2026 (WebFetch):

* https://code.claude.com/docs/en/claude-code-on-the-web (cloud sessions, `--cloud`, `--teleport`, `/teleport`, Auto-fix, hết hạn phiên, giới hạn)
* https://code.claude.com/docs/en/cloud-environments (môi trường, mạng, GitHub proxy, network secrets, setup script, Node 22 và 24, tài nguyên, thời gian)
* https://code.claude.com/docs/en/memory (CLAUDE.md, AGENTS.md, nhập `@path`)
* https://code.claude.com/docs/en/settings (các file settings, phiên cloud đọc gì)
* https://code.claude.com/docs/en/sub-agents (file subagent, `model`, vị trí, độ sâu)
* https://code.claude.com/docs/en/hooks (cấu trúc hook, sự kiện, mã thoát)
* https://code.claude.com/docs/en/mcp (`claude mcp add`, phạm vi, `.mcp.json`, connector claude.ai)
* https://code.claude.com/docs/en/cli-reference (lệnh và cờ)
* https://code.claude.com/docs/en/remote-control
* https://code.claude.com/docs/en/desktop-quickstart
* https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan (hạn 5 giờ, hạn tuần, `/status`)

Chưa kiểm được trong lần này: tài liệu `gh` (cli.github.com và docs.github.com bị mạng môi trường chặn), giao diện xem hạn mức trên web, clasp trong phiên cloud, `subscribe_pr_activity` và `.../pulls/{n}/ccr/` (công cụ và chỉ dẫn của phiên, không có trong tài liệu chính thức).
