# P0 từng bước: việc của anh, việc của Claude

## Thay đổi so với bản trước

8.2.5: bỏ phần cài dịch vụ gửi thư. Chọn dịch vụ gửi thư sau go live; trước đó giữ Gmail và Google Workspace, không đổi code. Các bước còn lại giữ số cũ.

*P0 là phần của `plan/KE_HOACH_V9.md` mục 11 làm ngay trong v8. Không đụng hệ thống đang chạy.*

## 1. Việc của anh, từng bước

### A7. Gemini CLI và Codex review (20 phút)
1. Máy có Node 18 trở lên: chạy `npm install -g @google/gemini-cli`, rồi `gemini`, đăng nhập Google cá nhân (miễn phí 1.000 lượt mỗi ngày).
2. ChatGPT Plus → Codex → Settings → Connect GitHub → chọn repo `thaiput_v8.1.4` → bật Code review cho PR. Codex đọc `AGENTS.md` trong repo để biết luật.

### A11. Gemini viết bản luật v9 (15 phút, chạy một lần)
Clone repo về máy, mở thư mục repo, chạy `gemini` và dán:
```
Đọc docs/01_QUYET_DINH_50_CAU.md, docs/03_KICH_BAN_TEST_40.md, CLAUDE.md, AGENTS.md, src/Packages.gs, src/Compensation.gs, src/Time.gs, src/Assign.gs, src/Phone.gs, src/Schema.gs.
Viết docs/SPEC_V9.md bằng tiếng Việt, không dùng dấu gạch nối: mỗi luật nghiệp vụ một mục có số, nêu nguồn (số câu file 01, tên hàm), đầu vào, đầu ra, ví dụ ngày cụ thể lấy từ test. Không bỏ luật nào trong CLAUDE.md có liên quan nghiệp vụ. Không sửa file khác.
```
Commit lên nhánh `gemini/spec-v9`, mở PR. Claude soát ở C5.

## 2. Việc của Claude

| Mã | Việc | Trạng thái |
|---|---|---|
| C1 | `.gitignore`, `.clasp.json.example`, `.github/workflows/test.yml`, `AGENTS.md` | ✅ 05/11 |
| C3 | `test/unit.js` viết lại 34 test, thử phá 25 đột biến | ✅ 10/11 |
| C5 | Soát PR `docs/SPEC_V9.md` của Gemini, đối chiếu hàm thuần | Chờ A11 |

## 3. Điều kiện P0 xong

* [x] GitHub Actions xanh (unit.js có lại, `dist/` khớp `src/`).
* [ ] Codex review bật, Gemini CLI chạy được, `docs/SPEC_V9.md` có PR.
* [ ] Anh duyệt BL84 (P0), BL85 (`test/unit.js` viết lại).
