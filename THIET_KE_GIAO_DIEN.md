# Thiết kế giao diện thaiput (bản 5O, 05/11/2026, thay bản 19/10)

> **Bản 8.2.7 (bản hiện tại):** lưới giờ rảnh ở điện thoại giữ mỗi ngày một khối, 4 cột (2 giờ mỗi hàng); máy tính bảng cảm ứng từ 560px có 8 cột (4 giờ mỗi hàng); mỗi hàng bắt đầu giờ chẵn, hàng ngày cao 48px, có mũi tên đóng mở, chú thích một hàng ở 390px, nút Chép tiếp gọn trên máy tính bảng. Lưới chuột trên máy tính không đổi. Kiểu lưới giống lịch đã thử và bỏ theo yêu cầu. Tên thứ viết ngắn là Mon đến Sun ở cả hai ngôn ngữ, không dùng T2, CN.

> **Bản 8.2.0:** giao diện web đã làm lại theo lớp chung. Màu, cỡ, bo góc là biến CSS ở `src/ui/Styles.html`; thành phần dùng chung `T.*` ở `src/ui/App.html`. Nút chính màu vàng thương hiệu, mỗi màn hình một nút. Chỗ nào dưới đây khác với code thì code đúng (CLAUDE.md luật 73). Phần dưới là thiết kế của bản trước, giữ để tham khảo.

> **Bản 8.2.5:** số điện thoại là ô chọn mã nước cộng ô số (mục cuối "Line, Zalo ID"); lưới giờ một hàng mỗi ngày chỉ dành cho chuột, màn cảm ứng rộng giữ khối theo ngày (BL224).

> **Bản 8.2.4, thêm các mẫu dùng chung:** số tutor còn trống ở góc ô giờ (`T.freeAttr`, `T.freeKey`: xanh là còn nhiều, cam là còn một, vàng khi đang chọn, xám khi ngày đã có buổi); nút việc của học viên chỉ có biểu tượng và viền 44px, câu giải thích chữ thường ở bên cạnh (`.fn`, `.fn-btn`: đỏ lỗi tutor, vàng lỗi học viên, xanh kháng cáo); danh sách người một dòng (`.prow`) với chấm màu theo nhóm việc (`.gdot`); lưới giờ rảnh máy tính có nhãn nghiêng đủ 32 khung và dấu trạng thái nằm giữa ô (`.sb`).

## Nguyên tắc rút từ ảnh thương hiệu

Nền trắng, nét đen theo ảnh thương hiệu (nhân vật line-art đen trên nền trắng, điểm vàng). Màu chính là ĐEN TRẮNG: nút chính và mục đang chọn là viên thuốc đen chữ trắng. Vàng thương hiệu (vàng chùa Thái trong logo) chỉ dùng cho dấu nhận diện: ô chữ Thái của logo, viên chữ Thái trang chủ, thẻ gói học. Màu phụ là xanh lá, tím, vàng, xanh dương dạng phấn cho trạng thái. Khối bo góc, ĐỔ BÓNG THAY VIỀN (bóng mềm tách khối khỏi nền trắng). Tiêu đề lớn, đậm, chữ khít; chữ phụ nhỏ, xám. Bộ lọc là các viên thuốc rời. Danh sách là các dòng trắng bo tròn trên khay xám. Nhiều khoảng trống.

## Màu

| Tên | Mã | Dùng cho |
|---|---|---|
| Nền | `#ffffff` | Nền trang |
| Bề mặt | `#ffffff` | Khối, thẻ, ô nhập (tách khỏi nền bằng bóng) |
| Bề mặt 2 | `#f6f6f3` | Khay danh sách, ô giờ, khối phụ, alert thường |
| Chữ | `#141414` | Chữ chính, nút chính, mục đang chọn |
| Chữ phụ | `#63635d` | Ghi chú, giờ, nhãn nhỏ |
| Vàng thương hiệu | `#ffc933` (chữ `#141414`, chữ vàng đậm `#6e5300`) | Ô logo, viên chữ Thái trang chủ |
| Vàng bơ | `#ffefb8` | Thẻ gói học, gói đang chọn, lưu ý, giờ chờ duyệt |
| Bạc hà | `#d9f0d2` | Ô số liệu trang chủ, giờ đã đặt |
| Oải hương | `#e6e0fa` (chữ `#4c3fb0`, số đếm `#5b4ed6`) | Ô ngày giờ của buổi học, số đếm |
| Hồng phấn | `#fbe2de` (chữ `#b3261e`) | Khẩn, lỗi, giờ bị khoá |
| Xanh dương phấn | `#dcecfa` | Buổi được bù, thông tin |
| Zalo | `#0068ff` | Chỉ nút Zalo |

Chỉ có giao diện sáng: máy đặt chế độ tối vẫn hiện đúng các màu trên.

## Chữ

Một phông: **Be Vietnam Pro** (thiết kế cho dấu tiếng Việt), số dùng chữ số đều cột. Chữ Thái: Noto Sans Thai Looped (đầu tròn, nhận ra ngay là chữ Thái). Bỏ phông đơn cách IBM Plex Mono.

| Cỡ | Điện thoại | Máy tính |
|---|---|---|
| Tiêu đề trang chủ | 34px, 700 | 44px |
| Tiêu đề trang (h1) | 30px, 700 | 37px |
| Tiêu đề mục (h2) | 21px, 700 | 23px |
| Chữ thường | 15px, 400 | 15.5px |
| Chữ phụ | 12 đến 13px | như cũ |

## Khoảng cách và bo góc

Khoảng cách theo bước 4: 4, 8, 12, 16, 20, 24, 32. Lề hai bên 16px trên điện thoại, 32px trên máy tính.

Bo góc: khối lớn 24px, thẻ 18px, ô nhập và lưu ý 14px, ô giờ 12px, nút và nhãn tròn hẳn (viên thuốc).

## Thành phần

- **Nút:** viên thuốc cao 46px. Nút chính tô đen, chữ trắng. Nút phụ nền trắng, viền mảnh. Nút huỷ chữ đỏ.
- **Nhãn trạng thái:** viên thuốc màu phấn, chữ đậm cùng tông.
- **Đổ bóng:** bóng mềm cho mọi khối trên nền trắng (thay viền); bóng lớn cho thứ nổi: hộp thoại, thanh tab trên điện thoại, thanh hành động, thông báo nhỏ.
- **Thanh tab:** trên điện thoại là thanh nổi bo tròn ở đáy; trên máy tính là khối trắng bên trái. Mục đang chọn tô đen.
- **Form:** ô nhập sai có viền đỏ đúng ô (`input.invalid`).

## Biểu tượng

Nét mảnh 1,75, đầu nét tròn, khung 20px, cùng màu chữ. Trang quản trị có thêm 4 biểu tượng tab: chuông, người, mũ tốt nghiệp, trang ghi.

## Điểm nhận diện

Ô logo vàng thương hiệu chữ Thái đen; thẻ gói học màu vàng bơ có chữ Thái พูด (nói) chìm phía sau.

## Trang quản trị (bản 8.1.11)

Giữ nguyên thương hiệu ở trên; mọi quy tắc mới gắn `.admin` hoặc `body[data-page=admin]`, trang học viên và tutor không đổi.

* **Bố cục:** 6 tab (Tổng quan, Thông báo, Báo cáo, Tutor, Học viên, Nhật ký). Từ 900px: cột trái, khung rộng tối đa 1180px, Tổng quan chia hai cột (việc cần xử lý, buổi hôm nay); biểu đồ và số tháng trọn bề ngang.
* **Vùng chạm** tối thiểu 44px (nút nhỏ, nút lọc, VI | EN, ô giờ admin).
* **Thẻ việc:** thẻ trắng, vạch trái đỏ (quá hạn), vàng đậm `#b07800` (trong 24 giờ), xám (còn lại); luôn kèm nhãn chữ.
* **Dòng thời gian:** giờ bên trái, vạch màu theo giai đoạn, luôn kèm nhãn chữ.
* **Biểu đồ:** tự vẽ bằng HTML và CSS. Màu: đã xong `#2e8b57`, đã đặt `#5b4ed6`, chưa có kết quả `#c98500`, vắng và lỗi `#c2362b` (bốn màu đã kiểm mù màu và tương phản 3:1), đã huỷ xám `#8c8c85`. Đoạn chồng cách 2px, đầu cột bo 4px, số tổng trên cột, chú thích, dòng đọc số khi rê hoặc chọn bằng bàn phím, bảng số. Mỗi cột là một nút có nhãn đọc đủ số.
* **Thông báo:** chưa đọc có vạch đen trái, chữ đậm, nút ✓ riêng; mức ghi bằng chữ cạnh chấm màu.
* **Trạng thái tải, trống, lỗi:** khung xương khi tải; `.panel.empty` khi trống (nói lý do); lỗi là `.alert.bad` kèm nút Thử lại tại chỗ.
* **Hộp xác nhận thao tác:** tiêu đề là việc đã chọn, đối tượng, danh sách Hậu quả, nút Xác nhận (viền đỏ khi huỷ buổi).
* Tôn trọng `prefers-reduced-motion`.

