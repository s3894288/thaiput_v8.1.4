# BACKLOG thaiput v9

Câu hỏi để dành cho v9 và việc sau go live. Backlog của v8 (bản đang chạy trên STAGING) ở `BACKLOG_STAGING.md`. Chữ câu hỏi là nguyên văn, bỏ tên nhà cung cấp thư. Kế hoạch v9 bản 4 (`plan/KE_HOACH_V9.md`) chưa duyệt; bản 4 đề xuất BL72 là (b), khác đề xuất ghi dưới.

| Mã | Câu hỏi | Đề xuất | Chặn |
|---|---|---|---|
| BL72 | Đăng nhập v9: (a) Supabase Auth (link email hạn chung, ví dụ 15 phút; Google cho admin), bỏ hạn link theo vai trò của luật 36; (b) giữ bảng link tự viết như v8 | (a) | v9 S4 |
| BL73 | Repo v9: (a) repo GitHub riêng `thaiput_v9`, repo v8 giữ làm đặc tả và sửa lỗi tới khi đóng; (b) thư mục trong repo v8 | (a) | v9 S0 |
| BL74 | Ảnh chuyển khoản ở v9: (a) Supabase Storage bucket riêng tư; (b) giữ Google Drive | (a) | v9 S1 |
| BL75 | Số đo tốc độ ở v9: (a) bỏ bảng METRICS, dùng Sentry và Vercel; (b) giữ bảng để báo cáo riêng | (a) | v9 S11 |
| BL76 | Sao lưu v9: (a) sao lưu ngày của Supabase Pro + `pg_dump` đêm lên Drive; (b) thêm PITR (thêm phí) | (a) giai đoạn đầu | v9 S11 |
| BL78 | Dòng "không thêm máy chủ ngoài" trong `CLAUDE.md`: (a) chỉ sửa trong `CLAUDE.md` của repo v9 khi vào S0, repo v8 giữ nguyên; (b) sửa ngay | (a) | v9 S0 |
| BL79 | Mức hạ tầng v9: (a) Pro gọn 35 USD mỗi tháng (Cloudflare Workers 5 + Supabase Pro 25 + dịch vụ thư 5); (b) An toàn 65 USD (Vercel Pro mỗi ghế + Supabase Pro + dịch vụ thư trả phí); (c) Tột cùng 10 USD (Workers + D1 + dịch vụ thư, tự viết đăng nhập) | (a), thử nghiệm S0 đỏ thì web về Vercel | v9 S0 |
| BL81 | Công cụ AI: (a) bỏ Google AI Pro, dùng Gemini CLI miễn phí 1.000 lượt mỗi ngày cho vai đọc dài và viết chữ; (b) giữ AI Pro | (a) trừ khi anh dùng AI Pro cho việc khác | v9 S0 |
| BL82 | Nâng Claude Max 5x chỉ trong 2 tháng nặng nhất của v9 (P2, P3), khoảng +160 USD một lần | Có | v9 P2 |
| BL83 | Tách Worker "jobs" (Hono, TypeScript thuần: cron, outbox, webhook dịch vụ thư) khỏi Worker "web" (Next.js qua vinext hoặc OpenNext) | Có | v9 S0 |
| BL177 | Hai môi trường chạy Claude Code (`archive/V9_CLAUDE_CLOUD.md`, `archive/V9_CLAUDE_LOCAL_MAC.md`): (a) cloud là mặc định, local cho việc cần xoá nhánh, đổi cài đặt repo, `clasp push` STAGING, MCP riêng, worktree song song; (b) chỉ dùng cloud; (c) chuyển hẳn sang local | (a) | v9 S0 |
| BL232 | Chọn dịch vụ gửi thư sau go live. Hiện vẫn dùng Gmail và Google Workspace. (a) chọn sau chunk 6, theo số thư thật mỗi ngày; (b) ở lại Gmail | (a) | Sau go live |
| BL233 | Sắp chạm ngưỡng nào (học viên, thư mỗi ngày, tốc độ, lỗi bận), số đo là bao nhiêu | Trả lời trước S0 | v9 S0 |
| BL234 | Đóng băng tính năng v8 trong lúc làm v9, chỉ sửa lỗi | Có | v9 S0 |
| BL235 | Nơi chạy web v9: (a) Cloudflare với OpenNext; (b) Vercel | (a), S0 đỏ thì (b) | v9 S0 |
| BL236 | Hạn quay lui sau cắt chuyển v8 sang v9 | 48 giờ | v9 S15 |
| BL237 | Trần thời gian và tiền cho S0 đến S3 | Anh đặt con số; vượt thì dừng | v9 S0 |
| BL238 | Xoá user ở v9: (a) xoá thật như v8; (b) ẩn danh, giữ dòng tiền | (a), sau khi người làm pháp lý xác nhận | v9 S1 |
