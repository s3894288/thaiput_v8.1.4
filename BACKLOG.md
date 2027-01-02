# BACKLOG thaiput v9

*Cập nhật tới v8.2.7 (02/01/2027): BL230 (chuyển hệ thống làm mất ngày cộng tay) và BL231 (thư chào mừng khi duyệt còn gửi trong khoá) đã xong ở 8.2.7. Từ 02/01/2027 mọi câu mới, câu chờ và câu để sau ghi vào file này; `BACKLOG_STAGING.md` đã đóng, chỉ để tra, không cập nhật nữa. Câu mới tiếp theo từ BL235.*

Câu hỏi để dành cho v9 và việc sau go live. Chữ câu hỏi là nguyên văn, bỏ tên nhà cung cấp thư. Kế hoạch v9 bản 4 (`plan/KE_HOACH_V9.md`) chưa duyệt; bản 4 đề xuất BL72 là (b), khác đề xuất ghi dưới.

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
| BL177 | Hai môi trường chạy Claude Code (`plan/V9_CLAUDE_CLOUD.md`, `plan/V9_CLAUDE_LOCAL_MAC.md`): (a) cloud là mặc định, local cho việc cần xoá nhánh, đổi cài đặt repo, `clasp push` STAGING, MCP riêng, worktree song song; (b) chỉ dùng cloud; (c) chuyển hẳn sang local | (a) | v9 S0 |
| BL232 | Chọn dịch vụ gửi thư sau go live. Hiện vẫn dùng Gmail và Google Workspace. (a) chọn sau chunk 6, theo số thư thật mỗi ngày; (b) ở lại Gmail | (a) | Sau go live |
| BL233 | Thư xác nhận đã nhận đăng ký (`REG_RECEIVED`) và thư từ chối đăng ký (`REG_REJECTED`) còn gửi trong lúc giữ khoá, nên lúc thư đi chậm người khác phải chờ. (a) gửi sau khi nhả khoá như thư chào mừng; (b) giữ. Thư tổng hợp cho admin cố ý gửi trong khoá, thư nhắc buổi sáng mặc định tắt | (a) | Không chặn |
| BL234 | Duyệt đăng ký ở tab REGISTRATIONS mà giá ghi sai dạng (ô `price_vnd` của đơn hoặc của gói) thì đơn KHÔNG được duyệt, nhưng Sheets vẫn hiện "Đã duyệt ..." (`handleAdminEdit_`, Admin.gs; có từ trước 8.2.7). Đơn vẫn nằm ở việc chờ duyệt. (a) báo đúng là chưa duyệt, kèm lý do; (b) giữ | (a) | Nên sửa trước go live |
| BL235 | Sắp chạm ngưỡng nào (học viên, thư mỗi ngày, tốc độ, lỗi bận), số đo là bao nhiêu | Trả lời trước S0 | v9 S0 |
| BL236 | Đóng băng tính năng v8 trong lúc làm v9, chỉ sửa lỗi | Có | v9 S0 |
| BL237 | Nơi chạy web v9: (a) Cloudflare với OpenNext; (b) Vercel | (a), S0 đỏ thì (b) | v9 S0 |
| BL238 | Hạn quay lui sau cắt chuyển v8 sang v9 | 48 giờ | v9 S15 |
| BL239 | Trần thời gian và tiền cho S0 đến S3 | Anh đặt con số; vượt thì dừng | v9 S0 |
| BL240 | Xoá user ở v9: (a) xoá thật như v8; (b) ẩn danh, giữ dòng tiền | (a), sau khi người làm pháp lý xác nhận | v9 S1 |

## Câu chuyển từ backlog v8 (02/01/2027)

Nội dung gốc chép nguyên văn từ `BACKLOG_STAGING.md`.

| Mã | Nội dung gốc | Đề xuất gốc | Tình trạng |
|---|---|---|---|
| BL30 | **Học viên từ chối nhận email marketing:** link "Ngừng nhận" một bấm, nhãn quảng cáo trong tiêu đề nếu luật đòi, tra luật Việt Nam về thư điện tử quảng cáo trước chiến dịch lớn | Anh yêu cầu để backlog 29/10 | Để sau, sang v9 |
| BL33 | Nút học viên tự báo tutor vắng, đánh giá buổi học, tutor đề xuất level | `docs/02_PLAN_CODE.md` mục 10 | Nút báo tutor vắng: xong từ 8.2.0. Đánh giá buổi học, tutor đề xuất level: sang v9 |
| BL34 | Khoá đổi quyết định lỗi kỹ thuật sau ngày chốt lương tháng | Chưa có khái niệm chốt lương | Để sau, sang v9 |
| BL41 | Buổi admin huỷ muộn (CANCELLED_LATE) có trả lương tutor không | Để sau (01/11). Không cần code: thêm `CANCELLED_LATE` vào ô `PAYROLL_STATUSES` khi chốt "có". Mặc định không tính | Để sau, sang v9 |

### BL41 (buổi admin huỷ muộn: trả lương tutor không) nói dễ hiểu

Nội dung câu: buổi admin huỷ muộn (CANCELLED_LATE) có trả lương tutor không.

Ví dụ: Lan có buổi học với tutor Nok lúc 09:00 thứ Ba. Hạn huỷ là 15:00 thứ Hai (hôm trước). 20:00 thứ Hai, Lan nhắn xin nghỉ, admin huỷ hộ Lan. Hiện nay:

* Lan **mất 1 lượt học** vì báo quá muộn.
* Tutor Nok **không được trả lương** buổi đó, dù Nok đã giữ giờ cho Lan.

Câu cần anh quyết: có trả lương cho Nok không?

* **Có:** thêm `CANCELLED_LATE` vào ô `PAYROLL_STATUSES` ở tab CONFIG, không cần sửa code. Khi đó **mọi** buổi huỷ muộn đều trả lương, không chọn riêng từng buổi.
* **Không:** giữ như hiện nay, không phải làm gì.
