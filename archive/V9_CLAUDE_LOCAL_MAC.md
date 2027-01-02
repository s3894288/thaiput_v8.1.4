# V9, làn Claude Code chạy tại MacBook Pro (C), kèm hướng dẫn chuyển từ cloud sang local

> **Ngày 12/12/2026.** File này thay phần "môi trường chạy Claude" rải trong `plan/KE_HOACH_V9_CHI_TIET.md` và `plan/KE_HOACH_V9_TOI_UU_DIEU_PHOI.md` (hai file đó bị xoá sau khi bộ mới vào repo) và là bước 3 của lộ trình anh chốt 12/12 (`PROJECT_MEMORY.md` mục 5: "Claude Code chạy trên máy anh"). **Đọc trước:** `plan/KE_HOACH_V9.md` mục 13, rồi `plan/V9_CLAUDE_CLOUD.md` (B, cùng khung mục để so cạnh nhau), rồi file này. Anh không viết code: mục 11 là hướng dẫn từng bước, mỗi bước có việc phải làm, lệnh, kết quả đúng và lỗi hay gặp.
>
> Phạm vi: Claude Code chạy ngay trên MacBook của anh với repo GitHub và một bản clone trên máy. Codex và Gemini không đổi, xem A. Dữ kiện về Claude Code kiểm trên tài liệu chính thức ngày 12/12/2026, nguồn ở mục 12; chỗ không kiểm được ghi UNVERIFIED.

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

Claude Code chạy ngay trong terminal của MacBook; đọc và sửa file trong bản clone trên đĩa của máy. Yêu cầu: macOS 13.0 trở lên, RAM 4 GB trở lên, có mạng, ở quốc gia Anthropic hỗ trợ; tài khoản Claude gói Pro, Max, Ultra hoặc Team (gói miễn phí không có Claude Code).

Cách mở phiên:

* Terminal: vào thư mục repo rồi gõ `claude`.
* Việc một lần: `claude -p "câu hỏi"` chạy rồi thoát. Tiếp phiên gần nhất: `claude -c`. Chọn phiên cũ: `claude -r`.
* Phương án khác không cần terminal: ứng dụng **Claude Desktop**, tab **Code**, chọn môi trường **Local** rồi **Open folder** trỏ vào thư mục repo. Ứng dụng đã gồm Claude Code, không cần cài Node hay CLI để dùng tab Code (docs: Desktop quickstart). Muốn gõ lệnh `npm test`, `git` thì vẫn cần các bước ở mục 11.
* Xem và lái phiên đang chạy từ điện thoại: `/remote-control` (hoặc `claude --remote-control "Tên phiên"`). Cần đăng nhập bằng tài khoản claude.ai (không dùng khoá API); Claude vẫn chạy trên máy anh, máy phải bật.

Chế độ quyền: mặc định Claude hỏi trước khi sửa file hoặc chạy lệnh; chọn "Yes, and don't ask again" thì luật ghi vào `.claude/settings.local.json` (Claude Code giữ file này ngoài git). Việc lớn nên mở bằng chế độ lập kế hoạch: `claude --permission-mode plan` (hoặc Shift+Tab giữa phiên). Không dùng `bypassPermissions` cho repo này.

## 3. Repo, nhánh, quyền đẩy và xoá nhánh

* Bản clone cố định: `~/thaiput_v8.1.4` (bước 8). Việc đầu phiên: `git fetch --all` rồi `git switch <nhánh>`. Kiểm số bản: `node -p "require('./package.json').version"` (8.1.4 trên main, 8.1.9 trên nhánh PR 1).
* Nhánh: như B mục 3. Nhánh Claude làm việc đẩy lên với tên `claude/<việc>`: `git push -u origin HEAD:claude/<việc>`. Mỗi việc một PR dưới 300 dòng.
* **Việc song song bằng worktree:** `claude --worktree <tên>` (hoặc `-w`) tạo thư mục `.claude/worktrees/<tên>/` ở gốc repo, trên nhánh mới `worktree-<tên>`, cắt từ nhánh mặc định của remote; chạy lại với tên khác ở cửa sổ terminal thứ hai là có phiên song song, không giẫm file nhau. Thoát phiên: nếu worktree sạch thì Claude tự xoá cả nó và nhánh của nó; nếu còn việc dở thì hỏi giữ hay xoá (giữ thì mở lại bằng `claude --worktree <tên> --resume <mã phiên>`). File ẩn như `.env` không được chép sang worktree trừ khi khai trong file `.worktreeinclude`. Nên thêm `.claude/worktrees/` vào `.gitignore` (tài liệu khuyên; đề xuất BL181, cần anh duyệt vì sửa repo).
* **Xoá nhánh và đổi cài đặt repo:** làm được vì không qua proxy. Quy tắc cho repo này: Claude CHỈ xoá nhánh khi anh nêu đúng tên nhánh trong lời giao. Năm nhánh hiện có (B mục 3) đều giữ cho tới khi anh ra lệnh (BL100). Lệnh xoá một nhánh trên GitHub:

```bash
git push origin --delete <tên-nhánh>
```

  Lỡ xoá: bấm **Restore** ở trang Branches của GitHub. Bật luật chống xoá (Settings, Rules, Rulesets, Restrict deletions) cho `main`, `Merge-814-at-28Nov`, `backup_pr1` và bật Automatically delete head branches (đề xuất BL179, từ `HUONG_DAN_GITHUB_CLAUDE_CODE.md` 12/12).
* Chuyển repo sang Private (BL98): làm trên trang GitHub, Settings, Danger Zone, Change visibility. Sau đó `git clone` cần đăng nhập GitHub (bước 5).

## 4. Cấu hình Claude Code: CLAUDE.md, AGENTS.md, settings

Claude Code đọc bốn lớp settings (docs: Settings), thứ tự ưu tiên từ cao xuống thấp: managed (tổ chức triển khai, anh không có), tham số dòng lệnh `--settings`, `.claude/settings.local.json` (riêng anh, một dự án), `.claude/settings.json` (commit, cả nhóm), `~/.claude/settings.json` (riêng anh, mọi dự án). Danh sách như `permissions.allow` được gộp, không đè. File là JSON nghiêm: không chú thích `//`, không dấu phẩy thừa. Kiểm file nào đã nạp: gõ `/status` (dòng `Setting sources`); kiểm lỗi cấu hình: chạy `claude doctor` ở shell. `~/.claude.json` là file Claude Code tự ghi (tài khoản, MCP, trạng thái tin cậy thư mục), không sửa tay.

* `CLAUDE.md` ở gốc repo và `.claude/rules/` tự nạp mỗi phiên; `CLAUDE.local.md` là ghi chú riêng của anh (nhớ thêm vào `.gitignore`). Gõ `/memory` để xem file nào đang nạp.
* AGENTS.md: như B mục 4 (repo v8 dùng `CLAUDE.md`; repo v9 dùng `CLAUDE.md` một dòng `@AGENTS.md`). Lưu ý của tài liệu: `CLAUDE.local.md` được tính là đã có `CLAUDE.md`, nên nếu anh tạo nó trong repo chỉ có `AGENTS.md` thì Claude thôi đọc `AGENTS.md`; ở v9 `CLAUDE.md` đã nhập `@AGENTS.md` nên không sao.
* Khác cloud: file ở `~/.claude/` (skills, agents, CLAUDE.md riêng, hook riêng) CHỈ có ở máy anh; cloud không thấy. Cái gì cả hai nơi cần thì commit vào repo.
* Khoá: không bao giờ dán khoá vào chat hay file trong repo. Đăng nhập Claude ở Keychain; đăng nhập clasp ở `~/.clasprc.json`; khoá dịch vụ gửi thư ở Script Properties (P0 `A8`).

## 5. MCP và kết nối Google

* **Connector claude.ai tự có.** Đăng nhập Claude Code bằng tài khoản claude.ai thì các connector anh đã thêm ở claude.ai/customize/connectors (Google Calendar, Gmail, Drive) tự hiện trong Claude Code. Gõ `/mcp` để xem, kết nối lại, tắt. Chúng KHÔNG nạp khi đang dùng `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `apiKeyHelper`, nhà cung cấp bên thứ ba, hoặc token từ `claude setup-token`; thấy thiếu thì chạy `/status` xem đang dùng cách đăng nhập nào. Gmail, Calendar, Microsoft 365 của Anthropic không hỗ trợ OAuth cục bộ: nếu tự thêm bằng `claude mcp add` sẽ báo lỗi và chỉ về claude.ai/customize/connectors.
* **Thêm MCP tại máy.** Ba kiểu, ba phạm vi:

```bash
claude mcp add --transport http <tên> <địa-chỉ-https>
```

  Mặc định phạm vi `local` (chỉ anh, chỉ dự án này, ghi `~/.claude.json`). `--scope user` là mọi dự án của anh. `--scope project` ghi vào `.mcp.json` ở gốc repo để commit và dùng chung, kể cả phiên cloud. Server chạy bằng lệnh cục bộ: `claude mcp add [tuỳ chọn] <tên> -- <lệnh> [tham số]`; truyền khoá bằng `--env KHOÁ=giá-trị`; đầu HTTP thì `--header "Tên: giá trị"`. Quản lý: `claude mcp list`, `claude mcp get <tên>`, `claude mcp remove <tên>`, trong phiên gõ `/mcp`. Đăng nhập OAuth từ shell: `claude mcp login <tên>`.
* `.mcp.json` đã commit: lần đầu Claude Code hỏi duyệt trước khi dùng; quên lựa chọn bằng `claude mcp reset-project-choices`. Repo clone về không tự duyệt cho mình được.
* v8 hiện chưa cần MCP riêng. Bộ MCP của v9 (Supabase chỉ đọc cho staging, Playwright, Context7, Cloudflare chỉ đọc) xem A mục 13.3; không MCP nào cầm khoá production.
* `claude mcp add --web <tên> <địa-chỉ>` thêm một server từ xa thành connector của tài khoản claude.ai (cần Claude Code 2.1.330 trở lên), kết thúc ở trang claude.ai.

## 6. Subagent, hook, worktree

**Claude chính điều phối, cùng cách như cloud** (B mục 6): Claude chính nhận việc, tách việc con, mỗi việc con giao một subagent Sonnet (thợ) kèm bản giao việc và tiêu chí chấp nhận, một subagent Opus (người soát) soát từng báo cáo, Claude chính chỉ đem quyết định thật lên cho anh. File mẫu: `.claude/agents/worker-sonnet.md` (`model: sonnet`), `.claude/agents/supervisor-opus.md` (`model: opus`), có trên nhánh PR 1, sẽ có trên main sau BL101. Khác cloud: ở máy anh còn có `~/.claude/agents/` cho subagent riêng (ưu tiên thấp hơn `.claude/agents/` của dự án khi trùng tên), cờ `claude --agents '<JSON>'` định nghĩa subagent chỉ cho một phiên, và `claude --agent <tên>` chạy cả phiên như một subagent. Chọn mô hình cho cả phiên: `claude --model sonnet` (hoặc `opus`, `haiku`) và mức suy nghĩ `--effort` (`low`, `medium`, `high`, `xhigh`, `max`).

**Worktree cho subagent:** thêm `isolation: worktree` vào phần đầu của file subagent (hoặc nói "dùng worktree cho các agent") để mỗi subagent sửa trong thư mục riêng, khỏi đè file nhau khi nhiều thợ chạy cùng lúc. Worktree của subagent sạch thì được dọn; còn việc dở thì giữ lại cho tới đợt quét định kỳ.

**Hook** (như B mục 6, nhưng hook ở `~/.claude/settings.json` của anh cũng chạy tại máy): ba lớp sự kiện, nhóm khớp, lệnh; mã thoát 0 qua, mã 2 chặn. Hook đã commit trong `.claude/settings.json` chạy ở cả hai nơi.

## 7. Chạy test, build, clasp và đẩy STAGING

Chạy trong thư mục repo, Node 22:

```bash
npm ci
```

```bash
npm test
```

```bash
npm run build
```

Kết quả đúng và thời gian: xem bước 10 đến 12 ở mục 11. Lệnh clasp: `npm run clasp:login`, `npm run clasp:status`, `npm run clasp:push` (script trong `package.json` gọi `@google/clasp@2.4.2`).

**Điều kiện trước:** `HUONG_DAN_GITHUB_CLAUDE_CODE.md` ghi cách B (clasp) là "sau go live", "chưa thử trên dự án thật của thaiput: thử trên STAGING trước", và không trộn dán tay với clasp trên cùng một dự án. Hiện STAGING đang cập nhật bằng dán tay (cách A). Chuyển STAGING sang `clasp push` là đổi cách làm: chỉ làm khi anh chốt BL177 (a); chưa chốt thì tiếp tục dán `dist/` theo `HUONG_DAN_PHAT_HANH.md` mục 2 và dùng local chỉ để chạy test, build, git.

Thứ tự mỗi lần cập nhật STAGING khi đã chuyển, theo `HUONG_DAN_GITHUB_CLAUDE_CODE.md` mục 3 (cách B): đặt **Bảo trì: chỉ xem**, `npm run clasp:push`, F5 Sheets, chạy menu 1, rồi menu 2, rồi **Triển khai phiên bản mới** (sửa bản triển khai cũ), rồi **Bảo trì: tắt**. Luật 38: dán hoặc đẩy code, lưu, chạy menu 1, rồi mới triển khai. **Lần đẩy đầu tiên** thay TOÀN BỘ file của dự án Apps Script bằng các file trong `src/` (clasp tài liệu: push luôn thay cả nội dung bản trên mạng); dự án đang dán tay có `Code.gs` gộp nên phải xoá `Code.gs` gộp ngay sau đó, nếu không mọi hàm bị khai báo hai lần. Chỉ đẩy STAGING; PRODUCTION chỉ sau chunk 6. STAGING và PRODUCTION là hai Script ID khác nhau: đổi trong `.clasp.json` trước khi đẩy.

## 8. Theo dõi PR và vòng đời việc

Vòng đời một việc giữ nguyên như A mục 13.2. Phần riêng của làn Claude ở máy anh:

1. Giao việc kèm `NEXT.md`; Claude làm trên nhánh `claude/<việc>` (hoặc worktree), chạy `npm test` và `npm run build`, commit cả `src/`, `test/`, `dist/`, rồi mở PR nháp bằng `gh`.
2. Tìm lại phiên của một PR: `claude --from-pr <số PR>`. Theo dõi CI và review: `gh pr view`, `gh pr checks` (UNVERIFIED). Bình luận review đọc trên GitHub rồi dán hoặc nhờ Claude đọc bằng `gh`. Auto-fix (Claude tự sửa theo review, CI) chỉ có ở cloud.
3. Codex review tự động trên PR (hoặc `@codex review`); Claude sửa tới khi hết mục CAO và VỪA. CI kiểm làn. Anh merge, Claude không merge.
4. Muốn theo dõi lâu mà máy không phải ngồi canh: mở phiên cloud cho việc đó (B), hoặc `/loop` trong phiên (chỉ sống khi phiên mở).

## 9. Giới hạn dùng gói và cách tiết kiệm

Giống B mục 9: cùng hạn mức gói, hạn 5 giờ, hạn tuần, dùng chung với claude.ai; chạm giới hạn thì chờ, bật usage credits hoặc nâng gói; kiểm bằng `/status`. Khác cloud: máy anh phải bật và có mạng suốt lúc chạy (máy ngủ hoặc mất mạng thì phiên không chạy tiếp); vì vậy việc dài để cloud, việc cần chính xác, xoá nhánh, clasp để local.

Nếu biến `ANTHROPIC_API_KEY` đang đặt trong máy, Claude Code dùng khoá đó thay vì gói của anh và tính tiền API: chạy `echo "${ANTHROPIC_API_KEY:-trống}"`, phải in `trống`; nếu không thì `unset ANTHROPIC_API_KEY` và đăng nhập lại.

## 10. Lỗi hay gặp

| Dấu hiệu | Nguyên nhân | Cách xử |
|---|---|---|
| `command not found: claude` sau khi cài | Thư mục `~/.local/bin` chưa trong PATH | Bước 6 (hai lệnh `echo`, `source`), rồi mở cửa sổ terminal mới |
| `dyld: cannot load` hoặc `built for Mac OS X 13.0` | macOS cũ hơn 13.0 | Menu Apple, About This Mac, cập nhật macOS |
| `Login expired · Please run /login` | Đăng nhập hết hạn | Gõ `/login` trong phiên; kiểm đồng hồ máy đúng; đừng chép `.credentials.json` sang máy khác |
| Claude dùng khoá API thay vì gói | `ANTHROPIC_API_KEY` còn đặt | `unset ANTHROPIC_API_KEY`, `/status` xem lại |
| `npm test` đỏ ngay dòng đầu | Node cũ | `node -v` phải từ v22 trở lên (package.json ghi `>=18`, CI hiện dùng 20, BL178) |
| `npm audit` báo 1 lỗ hổng mức cao sau `npm ci` | Gói phụ thuộc của bộ test (jsdom), không chạy trên hệ thống thật | Không chạy `npm audit fix` (sẽ sửa `package-lock.json`) |
| `--teleport` báo `was not checked out` | Nhánh của phiên cloud chưa có ở máy | Chạy các lệnh git mà thông báo in ra (bước 17) |
| `--teleport` báo sai repo | Chạy ở bản clone của repo khác hoặc fork | `cd` vào đúng `thaiput_v8.1.4` |
| `--teleport` không dùng được | Đang đăng nhập bằng khoá API hoặc Console | `claude auth login` rồi chọn claude.ai |
| `git fetch` treo hoặc báo cần mật khẩu, passphrase | SSH hoặc HTTPS hỏi tương tác, teleport không chờ được | Tải khoá vào `ssh-agent`, chạy `git fetch` tay một lần; hoặc dùng HTTPS với `gh auth login` |
| Connector claude.ai không hiện trong `/mcp` | Đang dùng khoá API hoặc cách đăng nhập khác | `/status`; bỏ `ANTHROPIC_API_KEY`; đăng nhập lại bằng claude.ai |
| `zsh: permission denied: ~/.zshrc` khi thêm PATH | File cấu hình chỉ đọc | Tài liệu cài đặt, mục "permission denied when adding to your PATH" |
| `clasp push` làm mọi hàm khai báo hai lần | Dự án còn `Code.gs` gộp | Xoá `Code.gs` gộp trong trình soạn (mục 7) |

## 11. Hướng dẫn chuyển từ cloud sang local (từng bước)

Thời gian ước: 60 đến 90 phút lần đầu (phần lớn là chờ cài đặt). Làm tuần tự; mỗi bước có "Kết quả đúng" để anh tự kiểm. Lệnh nào ghi UNVERIFIED là tài liệu chính thức chưa mở được trong lần soạn này (mạng chặn): làm theo, nhưng nếu kết quả khác mô tả thì dừng và chụp màn hình gửi Claude.

**Trước khi bắt đầu, anh cần:**

* MacBook chạy macOS 13.0 trở lên (menu Apple, About This Mac).
* Tài khoản GitHub của anh (tài khoản có quyền với repo `thaiput_v8.1.4`) và tài khoản Claude gói Pro hoặc Max (cùng tài khoản đang dùng ở claude.ai/code).
* Tài khoản Google chạy hệ thống (cho clasp, bước 14).
* Phiên cloud đang dở: đẩy hết việc lên GitHub trước (nhờ Claude trong phiên đó: "đẩy nhánh và ghi NEXT.md"). Không làm cùng một nhánh ở cả hai nơi cùng lúc.

### Bước 1. Mở Terminal

* Làm gì: bấm Cmd + Space, gõ `Terminal`, bấm Enter. Từ đây mọi lệnh gõ (hoặc dán bằng Cmd + V) vào cửa sổ này rồi bấm Enter.
* Kết quả đúng: cửa sổ có con trỏ nhấp nháy và một dòng chờ lệnh kết thúc bằng `%`.
* Lỗi hay gặp: dán lệnh mà không thấy gì xảy ra. Chưa bấm Enter, hoặc dán thiếu dòng. Dán lại nguyên khối, rồi Enter.

### Bước 2. Cài Homebrew (công cụ cài phần mềm)

* Làm gì: dán lệnh dưới. Máy hỏi mật khẩu đăng nhập Mac (gõ không hiện ký tự) và có thể nhắc cài "Command Line Tools".

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

* Kết quả đúng: chạy vài phút rồi kết thúc bằng phần hướng dẫn cuối (Next steps, UNVERIFIED chi tiết) bảo thêm Homebrew vào PATH: làm đúng các dòng nó in ra, rồi mở cửa sổ Terminal mới.
* Kiểm:

```bash
brew --version
```

* Kết quả đúng: một dòng bắt đầu bằng `Homebrew` kèm số bản.
* Lỗi hay gặp: `brew: command not found` do chưa làm các dòng "Next steps" hoặc chưa mở cửa sổ mới. Installer dừng vì thiếu Git: cài Command Line Tools theo hộp thoại của macOS rồi chạy lại.
* Nguồn: github.com/Homebrew/install (tài liệu chính thức của Homebrew, trang brew.sh bị chặn).

### Bước 3. Kiểm git

* Làm gì:

```bash
git --version
```

* Kết quả đúng: `git version 2.` kèm số. Claude Code cần git 2.31 trở lên cho các tính năng tải repo lên cloud và kiểm plugin; thấp hơn thì nâng bằng `brew install git` (UNVERIFIED).
* Lỗi hay gặp: macOS hiện hộp thoại "command line developer tools": bấm Install, chờ xong, chạy lại lệnh.

### Bước 4. Cài Node.js 22

* Làm gì: vào nodejs.org/en/download, chọn macOS, chọn **phiên bản 22 (LTS)** và tải bộ cài `.pkg`, mở và bấm Continue tới hết. (Trang mặc định có thể gợi ý bản mới hơn; dùng 22 vì repo được kiểm trên Node 22, và clasp bản mới yêu cầu Node 22 trở lên. Dùng bản mới hơn thì bước 11 phải xanh mới giữ.) Node 20 đã hết hỗ trợ từ 24/03/2026, đừng dùng.
* Mở cửa sổ Terminal mới rồi kiểm:

```bash
node -v
```

```bash
npm -v
```

* Kết quả đúng: `v22.` kèm số; `npm -v` in một số bản (10.x là đúng). Đừng làm theo thông báo "New major version of npm available" (đừng nâng npm lên 12).
* Lỗi hay gặp: `node: command not found`: chưa mở cửa sổ Terminal mới sau khi cài.
* Nguồn: package.json ghi `engines.node >= 18`; nodejs.org/en/about/previous-releases ghi v22, v24, v26 là LTS và v20 là EOL.

### Bước 5. Cài GitHub CLI (`gh`) và đăng nhập GitHub

* Làm gì (UNVERIFIED cả bước này, chưa mở được tài liệu `gh`):

```bash
brew install gh
```

```bash
gh auth login
```

* Trả lời các câu hỏi: GitHub.com; giao thức HTTPS; cho phép dùng thông tin đăng nhập GitHub cho git (Yes); đăng nhập bằng trình duyệt (Login with a web browser). Máy in mã 8 ký tự: dán vào trang GitHub mở ra rồi bấm Authorize.
* Kiểm:

```bash
gh auth status
```

* Kết quả đúng: báo `Logged in to github.com` kèm tên tài khoản của anh (UNVERIFIED lời chính xác).
* Lỗi hay gặp: trình duyệt không mở: copy đường dẫn máy in ra, dán vào trình duyệt.

### Bước 6. Cài Claude Code

* Làm gì: dán lệnh (trình cài chính thức, tự cập nhật nền):

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

* Kết quả đúng: không hiện tiến trình khi đang tải; xong in `Claude Code successfully installed!`. Mở cửa sổ Terminal mới và kiểm:

```bash
claude --version
```

* Kết quả đúng: một số bản, ví dụ `2.1.211 (Claude Code)` (số mẫu của tài liệu; số thật của anh sẽ lớn hơn). Cần từ 2.1.277 trở lên (đọc `AGENTS.md`; `claude mcp add --web` cần 2.1.330 trở lên): thấp hơn thì chạy `claude update`. Chẩn đoán đầy đủ:

```bash
claude doctor
```

* Lỗi hay gặp: `command not found: claude`. Thêm thư mục vào PATH (macOS dùng zsh):

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
```

```bash
source ~/.zshrc
```

  Rồi chạy lại `claude --version`. Lỗi `syntax error near unexpected token '<'` hoặc có chữ HTML: chạy lại; còn lỗi thì cài bằng Homebrew (không tự cập nhật, phải chạy `brew upgrade claude-code` định kỳ):

```bash
brew install --cask claude-code
```

* Nguồn: code.claude.com/docs/en/setup, terminal-guide, troubleshoot-install.

### Bước 7. Đăng nhập Claude

* Làm gì:

```bash
claude
```

* Kết quả đúng: trình duyệt mở trang đăng nhập; đăng nhập đúng tài khoản claude.ai gói Pro hoặc Max. Terminal hiện `Login successful`, bấm Enter. Nếu trình duyệt hỏi mã: dán mã vào dòng `Paste code here if prompted`. Nếu không tự mở: bấm phím `c` để chép đường dẫn. Thoát Claude: gõ `exit`.
* Kiểm cách đăng nhập:

```bash
claude auth status --text
```

* Kết quả đúng: hiện tài khoản claude.ai của anh, không phải khoá API hay Console. Sai: `claude auth logout` rồi `claude auth login`.
* Kiểm không có khoá API đang đè:

```bash
echo "${ANTHROPIC_API_KEY:-trống}"
```

* Kết quả đúng: `trống`.
* Lỗi hay gặp: mỗi lần mở lại bị hỏi đăng nhập: gõ `/login` (đăng nhập hết hạn hoặc đồng hồ máy sai).

### Bước 8. Tải repo về máy (clone)

* Làm gì: về thư mục home rồi clone (repo hiện Public, BL98; nếu đã Private thì cần bước 5 xong):

```bash
cd ~
```

```bash
git clone https://github.com/s3894288/thaiput_v8.1.4.git
```

```bash
cd thaiput_v8.1.4
```

* Kết quả đúng: `Cloning into 'thaiput_v8.1.4'...` kết thúc bằng `done.`; `ls` thấy `CLAUDE.md`, `src`, `test`, `dist`, `package.json`.
* Lỗi hay gặp: `Authentication failed` hoặc hỏi mật khẩu: repo đã Private mà chưa làm bước 5; làm xong chạy `gh auth setup-git` (UNVERIFIED) rồi clone lại.

### Bước 9. Chọn nhánh

* Làm gì: lấy danh sách nhánh:

```bash
git fetch --all
```

```bash
git branch -a
```

* Kết quả đúng: thấy `remotes/origin/main`, `remotes/origin/claude/wizardly-gates-8xzfbn`, `remotes/origin/backup_pr1`, `remotes/origin/Merge-814-at-28Nov`, `remotes/origin/claude/hopeful-galileo-xa1dv9`.
* Chọn một:
  * Việc v8 hiện hành (bản đang chạy thật là 8.1.4): `git switch main`.
  * Làm tiếp trên 8.1.9 trước khi gộp PR 1 (BL101): `git switch claude/wizardly-gates-8xzfbn`.
  * Sau khi PR 1 gộp xong, `main` chính là 8.1.9.

```bash
git switch main
```

* Kiểm số bản:

```bash
node -p "require('./package.json').version"
```

* Kết quả đúng: `8.1.4` trên main hoặc `8.1.9` trên nhánh PR 1. Kiểm cây sạch:

```bash
git status
```

* Kết quả đúng: `nothing to commit, working tree clean`.
* Lỗi hay gặp: `invalid reference` do gõ sai tên nhánh: chép đúng từ danh sách `git branch -a`, bỏ phần `remotes/origin/`.

### Bước 10. Cài gói phụ thuộc: `npm ci`

* Làm gì:

```bash
npm ci
```

* Kết quả đúng (đo trên 8.1.9): `added 63 packages, and audited 64 packages` trong vài giây; có thể kèm cảnh báo `deprecated`, `1 high severity vulnerability` và dòng nhắc nâng npm: đều bình thường, bỏ qua. Số gói trên 8.1.4 có thể lệch chút.
* `npm install` (ghi trong README) cũng chạy được; dùng `npm ci` vì nó cài đúng phiên bản trong `package-lock.json` và không sửa file đó.
* Lỗi hay gặp: `EBADENGINE`: Node cũ, làm lại bước 4. Không chạy `npm audit fix`.

### Bước 11. Chạy test: `npm test` (phải xanh)

* Làm gì (mất khoảng 3 phút; đo ở máy ảo cloud: 2 phút 38 giây):

```bash
npm test
```

* Kết quả đúng trên 8.1.9, năm dòng cuối:

```text
Hàm thuần và Db: 34/34 đạt
40 kịch bản:     46/46 đạt, 0 chưa cài
Tích hợp:        228/228 đạt
Giao diện web:   71/71 đạt
Bộ thử tải:      2/2 đạt
```

  Trên main 8.1.4: tích hợp `134/134`, giao diện `48/48` (các dòng khác như nhau).
* Lỗi hay gặp: có dòng "Không đạt" (trong `test/REPORT.md`) hoặc số khác: dừng, KHÔNG sửa test; gửi Claude toàn bộ dòng đỏ (luật 15 của `CLAUDE.md`). Test đỏ ngay đầu: kiểm Node (`node -v`).

### Bước 12. Dựng bản dán tay: `npm run build`

* Làm gì:

```bash
npm run build
```

* Kết quả đúng: một dòng dạng `dist/: Code.gs (912 KB), appsscript.json, Index.html (285 KB, đã gộp 7 file giao diện), dist_google_login/: GoogleLogin.gs, appsscript.json (dự án phụ)` (kích thước có thể lệch chút). Rồi:

```bash
git status --short
```

* Kết quả đúng: không in gì (`dist/` dựng lại trùng bản đã commit; nếu có file đổi nghĩa là `src/` và `dist/` đang lệch, báo Claude, không commit tay).

### Bước 13. Tạo `.clasp.json` trỏ STAGING (file này KHÔNG commit)

* Điều kiện: làm bước 13 và 14 sau khi anh chốt BL177 (a) (mục 7); chưa chốt thì bỏ qua cả hai bước và các ô clasp ở bước 19.
* Làm gì: chép file mẫu:

```bash
cp .clasp.json.example .clasp.json
```

  Lấy Script ID của dự án STAGING: mở trình soạn Apps Script của STAGING, **Cài đặt dự án**, mục **ID tập lệnh**, bấm chép. Mở `.clasp.json` bằng TextEdit:

```bash
open -e .clasp.json
```

  Thay chữ `DIEN_SCRIPT_ID_CUA_DU_AN_APPS_SCRIPT` bằng ID vừa chép (giữ nguyên dấu nháy), lưu (Cmd + S). Giữ nguyên dòng `rootDir`. Bật Apps Script API một lần ở script.google.com/home/usersettings (công tắc **Google Apps Script API: Bật**, bằng tài khoản chạy hệ thống).
* Kiểm file không bị đưa lên git:

```bash
git status --short
```

* Kết quả đúng: không in gì (`.clasp.json` nằm trong `.gitignore`). Nếu thấy `?? .clasp.json`: dừng, không commit, báo Claude.
* Quy tắc: không dán Script ID vào chat hay tài liệu; chỉ STAGING; PRODUCTION là Script ID khác và chỉ dùng sau chunk 6.
* Lỗi hay gặp: dán nhầm Script ID của PRODUCTION: đọc lại tên dự án trong trình soạn trước khi chép.

### Bước 14. Đăng nhập clasp

* Không cần cài clasp riêng: các script `npm run clasp:*` trong `package.json` gọi `npx @google/clasp@2.4.2`, tự tải clasp lần đầu (có thể hỏi `Ok to proceed? (y)`: gõ `y`, UNVERIFIED).
* Làm gì:

```bash
npm run clasp:login
```

* Kết quả đúng: trình duyệt mở trang đồng ý của Google; đăng nhập đúng tài khoản chạy hệ thống, bấm cho phép; terminal báo đăng nhập xong (UNVERIFIED lời báo) và tạo file `.clasprc.json` trong thư mục home (README clasp xác nhận vị trí file). Kiểm:

```bash
npm run clasp:status
```

* Kết quả đúng: liệt kê các file sẽ được đẩy (các file trong `src/`, kể cả `ui/` và `appsscript.json`); không báo lỗi quyền.
* **KHÔNG chạy `npm run clasp:push` ở bước này.** Chỉ làm bước 13 và 14 khi anh đã chốt BL177 (a): chuyển STAGING từ dán tay sang clasp là đổi cách làm (mục 7); chưa chốt thì dừng ở `clasp:status` hoặc bỏ qua bước 13 và 14. Lần đẩy đầu thay toàn bộ dự án; làm đúng theo mục 7 và `HUONG_DAN_GITHUB_CLAUDE_CODE.md` mục 3 (bật Bảo trì chỉ xem trước, kiểm trình soạn sau đó).
* Lỗi hay gặp: báo chưa bật Apps Script API (UNVERIFIED lời báo): làm lại phần cuối bước 13. Lưu ý ngày 01/03/2027: README clasp ghi "default OAuth client will be disabled on March 1st, 2027" và khuyên dùng Client ID riêng; chưa rõ có áp cho bản 2.4.2 mà dự án dùng (UNVERIFIED); đề xuất kiểm trước ngày đó (BL180).

### Bước 15. Mở Claude Code trong repo, kiểm `CLAUDE.md` đã nạp

* Làm gì (đang ở thư mục repo):

```bash
claude
```

* Kết quả đúng: lần đầu hỏi có tin tưởng thư mục này không (workspace trust): chọn Yes. Gõ:

```text
/memory
```

  phải thấy `CLAUDE.md` của repo trong danh sách file đang nạp. Gõ `/status`: dòng `Setting sources` liệt kê nguồn đang dùng. Thử câu đầu:

```text
Đọc PROGRESS.md mục đầu và BACKLOG_STAGING.md rồi tóm tắt tình hình cho anh, chưa sửa gì.
```

* Kết quả đúng: Claude xin phép đọc file (bấm Enter chọn Yes) rồi tóm tắt bằng tiếng Việt. Thoát: `exit`.
* Lỗi hay gặp: Claude không biết luật repo: `/memory` không thấy `CLAUDE.md` thì anh đang đứng sai thư mục; `cd ~/thaiput_v8.1.4` rồi mở lại.

### Bước 16. MCP tại máy

* Làm gì: trong phiên gõ `/mcp`. Kết quả đúng: nếu đã kết nối Google ở claude.ai/customize/connectors, danh sách có Google Calendar, Gmail, Drive kèm dấu "từ claude.ai". Ngoài phiên:

```bash
claude mcp list
```

* Kết quả đúng: liệt kê server đã cấu hình (có thể trống ở lần đầu; bình thường). v8 chưa cần thêm MCP. Khi cần thêm ở v9: cú pháp ở mục 5; `--scope project` ghi `.mcp.json` để cả phiên cloud dùng.
* Lỗi hay gặp: không thấy connector Google: chạy `/status` xem đang dùng khoá API; nếu connector còn "cần đăng nhập" thì kết nối ở claude.ai/customize/connectors.

### Bước 17. Chuyển phiên đang dở từ cloud sang máy (teleport)

Tài liệu chính thức có đường này (docs: Use Claude Code in the cloud, mục "Continue a cloud session in your terminal"). Yêu cầu: cây git sạch (commit hoặc stash trước), đứng trong bản clone của ĐÚNG repo (không phải fork), nhánh của phiên cloud đã đẩy lên GitHub, cùng tài khoản claude.ai ở cả hai nơi.

* Cách 1, từ terminal:

```bash
claude --teleport
```

  Hiện danh sách phiên cloud để chọn. Biết mã phiên thì: `claude --teleport <mã-phiên>`.
* Cách 2, trong phiên đang mở ở máy: gõ `/teleport` (hoặc `/tp`) để mở cùng danh sách.
* Cách 3, từ trang claude.ai/code: menu của phiên, chọn **Open in**, rồi **Terminal (copy command)**, dán lệnh vào terminal (đứng trong thư mục repo).
* Cách 4, từ chính phiên cloud: gõ `/teleport`, Claude trả lại đúng lệnh `claude --teleport <mã-phiên>` để chép.
* Kết quả đúng: Claude Code kiểm repo đúng, lấy nhánh của phiên về, nạp hội thoại vào terminal. Phiên ở máy là BẢN SAO: việc mới làm ở máy không hiện lại trong phiên cloud trên claude.ai. Nếu phiên cloud đã bị nén tự động (compact) thì tin cũ chỉ còn bản tóm tắt; đọc bản đầy đủ trên claude.ai.
* Lỗi hay gặp: `was not checked out`: dừng lệnh Claude còn chạy rồi tự chạy các lệnh git mà thông báo in ra. Sai repo: `cd` vào đúng thư mục. Đang đăng nhập bằng khoá API hoặc Console: `claude auth login` rồi chọn claude.ai. Hỏi mật khẩu SSH: xem mục 10.
* **Cách thủ công (khi teleport không chạy):** nhờ Claude trong phiên cloud đẩy nhánh và ghi `NEXT.md`, rồi ở máy:

```bash
git fetch origin
```

```bash
git switch claude/<tên-nhánh-của-phiên>
```

```bash
git pull
```

```bash
claude
```

  Câu đầu: "Đọc NEXT.md, PROGRESS.md và `git log -5`, rồi tiếp tục việc dở." Kết quả đúng: Claude tóm tắt đúng việc đang làm dở. Mất phần hội thoại cũ nhưng không mất việc đã đẩy.

### Bước 18. Subagent tại máy

* Làm gì: hai file này nằm trên nhánh PR 1 `claude/wizardly-gates-8xzfbn` (đã commit) và CHƯA có trên `main`. Đang đứng ở bản clone của `main` (trước khi PR 1 gộp) thì thư mục `.claude/agents` không tồn tại: chạy `git switch claude/wizardly-gates-8xzfbn` rồi kiểm, hoặc đợi PR 1 gộp (BL101):

```bash
ls .claude/agents
```

* Kết quả đúng: `supervisor-opus.md` và `worker-sonnet.md`. Dùng thử trong phiên: "Dùng subagent worker-sonnet để đọc `docs/01_QUYET_DINH_50_CAU.md` và liệt kê 5 quyết định về gói; rồi dùng subagent supervisor-opus soát báo cáo đó." Kết quả đúng: Claude báo đang giao việc cho subagent, rồi trả báo cáo đã soát.
* Lỗi hay gặp: `ls` báo không có thư mục `.claude/agents`: anh đang ở `main` chưa gộp PR 1; `git switch claude/wizardly-gates-8xzfbn` (bước 9) hoặc đợi gộp. Muốn thử ngay trên main: `claude --agents '<JSON>'` định nghĩa subagent chỉ cho một phiên (mục 6).

### Bước 19. Kiểm tra cuối (tích từng ô)

* [ ] `claude --version` in số bản; `claude doctor` không báo lỗi.
* [ ] `claude auth status --text` cho thấy tài khoản claude.ai; `echo "${ANTHROPIC_API_KEY:-trống}"` in `trống`.
* [ ] `gh auth status` báo đã đăng nhập GitHub (UNVERIFIED lời báo).
* [ ] `node -v` bắt đầu bằng `v22`.
* [ ] `git status` sạch trên đúng nhánh; số bản đúng (8.1.4 hoặc 8.1.9).
* [ ] `npm test` ra năm dòng đạt như bước 11.
* [ ] `npm run build` xong và `git status --short` không in gì.
* [ ] (nếu đã chốt BL177 (a)) `.clasp.json` tồn tại, trỏ STAGING, và KHÔNG xuất hiện trong `git status`.
* [ ] (nếu đã chốt BL177 (a)) `npm run clasp:status` không báo lỗi quyền; chưa chạy `clasp:push`.
* [ ] Trong phiên `claude`: `/memory` thấy `CLAUDE.md`; `/mcp` hiện connector Google.
* [ ] `claude --teleport` mở được danh sách phiên cloud (hoặc cách thủ công của bước 17 chạy được).
* [ ] Biết cách quay lại cloud (bước 20).

### Bước 20. Quay lại cloud khi cần

* Làm gì: đẩy việc ở máy lên GitHub trước:

```bash
git push -u origin HEAD:claude/<việc>
```

  Rồi mở claude.ai/code, chọn repo và nhánh, giao việc; hoặc từ terminal mở một phiên cloud MỚI:

```bash
claude --cloud "Tiếp tục việc ghi trong NEXT.md"
```

* Kết quả đúng: máy in đường dẫn tới phiên mới trên claude.ai; phiên đó chạy từ nhánh đã đẩy. Lưu ý (tài liệu): từ terminal không đẩy được phiên đang chạy lên cloud, chỉ tạo phiên mới; trong ứng dụng Claude Desktop có nút **Continue in cloud** cho phiên local của nó.
* Lỗi hay gặp: dòng `Branch <tên> is not on GitHub`: nhánh chưa đẩy; đẩy rồi chạy lại. Quên đẩy thì phiên cloud không thấy việc ở máy.

## 12. Nguồn đã mở và ngày kiểm

Kiểm ngày 12/12/2026 (WebFetch):

* https://code.claude.com/docs/en/setup (cài macOS: trình cài chính thức, Homebrew, npm; `claude --version`, `claude doctor`, `claude update`; yêu cầu hệ thống)
* https://code.claude.com/docs/en/terminal-guide (mở Terminal trên Mac, cài, PATH)
* https://code.claude.com/docs/en/troubleshoot-install (PATH, đăng nhập hết hạn)
* https://code.claude.com/docs/en/authentication (đăng nhập, `claude auth status --text`, Keychain, thứ tự ưu tiên khoá API)
* https://code.claude.com/docs/en/claude-code-on-the-web (`--cloud`, `--teleport`, `/teleport`, yêu cầu teleport)
* https://code.claude.com/docs/en/cloud-environments (khác biệt cloud và local)
* https://code.claude.com/docs/en/cli-reference (lệnh và cờ)
* https://code.claude.com/docs/en/memory, settings, sub-agents, hooks, mcp, worktrees, common-workflows (cấu hình, subagent, hook, MCP, worktree, `--permission-mode plan`, `--continue`)
* https://code.claude.com/docs/en/remote-control, desktop-quickstart
* https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan (hạn mức)
* https://github.com/Homebrew/install (lệnh cài Homebrew), https://github.com/google/clasp (clasp: cài, `.clasprc.json`, `.clasp.json`, cảnh báo push, ngày 01/03/2027), https://nodejs.org/en/about/previous-releases (v22 LTS, v20 EOL), https://nodejs.org/en/download

Chưa kiểm được: tài liệu `gh` (cli.github.com, docs.github.com bị mạng chặn), trang brew.sh, lời báo chính xác của `gh auth login` và `clasp login`, `brew install gh`, `brew install git`, `gh auth setup-git`, `gh pr checks`. Các chỗ đó ghi UNVERIFIED trong file.
