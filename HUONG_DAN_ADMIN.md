# Hướng dẫn vận hành thaiput cho admin

Phiên bản hệ thống: **8.2.7**

Thay đổi so với bản trước (8.2.7, 02/01/2027): lưới giờ rảnh trên điện thoại (4 ô một hàng) và máy tính bảng (8 ô một hàng) bắt đầu mỗi hàng ở giờ chẵn, có mũi tên đóng mở ngày; tên thứ viết ngắn là Mon đến Sun ở cả hai ngôn ngữ; thư chào mừng gửi sau khi duyệt đã lưu; chuyển hệ thống giữ ngày cộng tay và dấu ngày bù. Nâng từ 8.2.4: `HUONG_DAN_NANG_CAP_8.2.7.md`.

Tài liệu này dành cho người lần đầu làm admin. Không cần biết code. Đọc phần 1 đến phần 3 trong ngày đầu, các phần sau mở ra khi cần làm việc đó.

| Bạn cần | Xem phần |
|---|---|
| Hiểu hệ thống trong 5 phút | 1 |
| Bắt đầu ngày làm việc đầu tiên | 2 |
| Biết mỗi ngày, mỗi tuần, mỗi tháng làm gì | 3 |
| Dùng trang quản trị | 4 |
| Duyệt đăng ký, gia hạn | 5 |
| Xử lý buổi học: kết quả, huỷ, đổi tutor | 6 |
| Hiểu gói học, hạn gói, bù buổi | 7 |
| Quản lý học viên | 8 |
| Quản lý tutor và lịch dạy | 9 |
| Xoá hẳn một người khỏi hệ thống | 9.5 |
| Xuất dữ liệu, dòng bị ẩn | 10, 14.6 |
| Tính lương cuối tháng | 10 |
| Đọc thông báo và email | 11 |
| Đổi giá, đổi chữ, gửi email marketing | 12 |
| Đổi cài đặt (tab CONFIG) | 13 |
| Tra menu, màu dòng, trạng thái | 14 |
| Xử lý sự cố | 15 |

---

## 1. Hệ thống trong 5 phút

### 1.1. Hai nơi bạn làm việc

| Nơi | Dùng để |
|---|---|
| **Trang quản trị** (trang web, đăng nhập bằng email admin) | Xem việc đang chờ, xử lý buổi học, quyết yêu cầu của tutor, mở giờ dạy, đặt thay học viên, xem báo cáo. Dùng nơi này trước |
| **File Google Sheets** của hệ thống | Duyệt đăng ký, đổi giá, đổi cài đặt, sửa chữ, làm lương. Có menu **thaiput** trên thanh công cụ |

Hai nơi dùng chung một dữ liệu. Làm ở nơi này thì nơi kia thấy ngay.

### 1.2. Một học viên đi qua hệ thống thế nào

1. Khách mở trang đăng ký, chọn gói, chuyển khoản, gửi form kèm ảnh.
2. **Admin duyệt.** Hệ thống tạo tài khoản, gói học, và gửi email chào mừng kèm link đăng nhập.
3. Học viên tự đặt buổi. Hệ thống tự xếp tutor đang trống, gửi email và link Google Meet.
4. Sau buổi học, **tutor chọn kết quả** trên trang của mình. Học viên cũng được báo vắng, lỗi kỹ thuật hoặc kháng cáo.
5. Hai bên nói khác nhau thì buổi **Đang xem xét** và **admin quyết**.
6. Cuối tháng, hệ thống tính số buổi và lương từng tutor. **Admin kiểm và làm payslip.**

### 1.3. Luật cần thuộc

| Luật | Nội dung |
|---|---|
| Hạn đặt | Trước **15:00 ngày hôm trước**. Ví dụ buổi thứ Ba phải đặt trước 15:00 thứ Hai |
| Hạn học viên tự huỷ | Cũng trước 15:00 ngày hôm trước. Sau đó học viên phải nhắn admin, và buổi bị trừ lượt |
| Số buổi mỗi ngày | Mỗi học viên 1 buổi một ngày |
| Đặt xa nhất | 28 ngày tới |
| Tutor chốt lịch tuần sau | 15:00 **thứ Bảy**. Sau đó chỉ admin mở thêm giờ được |
| Tutor chọn kết quả | Trong **72 giờ** (3 ngày) sau buổi học. Quá hạn, buổi tính là đã học (học viên thấy Hoàn thành, bị trừ lượt), tutor **không có lương** |
| Học viên báo lỗi hoặc kháng cáo | Trong **72 giờ** sau buổi học, hoặc sau lúc tutor chọn kết quả (lấy mốc muộn hơn) |
| Admin quyết yêu cầu xin huỷ của tutor | Trước giờ học ít nhất **3 giờ**. Không kịp thì hệ thống tự từ chối, tutor vẫn phải dạy |
| Buổi kỹ thuật cũ chưa ai quyết | Chờ bạn tới hết **14 ngày** sau buổi, rồi tự ghi Vắng tutor |

Các con số này là mặc định, đổi được ở tab CONFIG (phần 13).

### 1.4. Các gói học

| Mã | Gói | Thời hạn | Số buổi |
|---|---|---|---|
| `TRIAL` | Học thử | 7 ngày | 2 |
| `PASS_10` | Gói 10 buổi | 30 ngày | 10 |
| `PASS_20` | Gói 20 buổi | 30 ngày | 20 |
| `PASS_2W` | Gói 2 tuần | 14 ngày | Không giới hạn |
| `PASS_1M` | Gói 30 ngày | 30 ngày | Không giới hạn |

Gói nào đang bán được quyết định ở cột `active` của tab PACKAGES. Theo kế hoạch, hai gói cuối không bán mới, chỉ phục vụ học viên đã mua.

---

## 2. Ngày đầu tiên

Làm lần lượt, khoảng 30 phút.

1. **Mở file Google Sheets** của hệ thống. Chờ vài giây tới khi thấy menu **thaiput** trên thanh công cụ. Không thấy thì tải lại trang.
2. **Lấy link trang web:** menu **thaiput → Xem link trang web**. Lưu dấu trang link này.
3. **Đăng nhập trang quản trị** bằng email admin của bạn: bấm nút đăng nhập bằng Google, hoặc xin link qua email. Lần đầu, trang hỏi bạn chọn tiếng Việt hay tiếng Anh.
4. **Bấm thử sáu tab:** Tổng quan, Thông báo, Báo cáo, Tutor, Học viên, Nhật ký.
5. **Kiểm hệ thống khoẻ:** trong Sheets chạy menu **2. Kiểm tra hệ thống**. Mỗi dòng ghi ĐẠT, LƯU Ý hoặc LỖI. Có LỖI thì báo người phụ trách kỹ thuật.
6. **Xem tab CONFIG**, đọc lướt cột `huong_dan`. Chưa sửa gì.
7. **Kiểm hai chỗ hay bị bỏ trống:**
   * tab PACKAGES, cột `price_vnd`: gói đang bán phải có giá. Giá 0 thì khách chỉ thấy nút Zalo, không đăng ký được;
   * tab USERS, cột `rate_vnd`: mỗi tutor phải có đơn giá một buổi. Trống thì lương ra 0.

### Bảy điều không làm

1. **Không tự tay xoá dòng** ở BOOKINGS, PAYMENTS, STUDENT_PACKAGES, AUTH, ACTIVITY_LOG. Muốn huỷ thì chọn trong ô có danh sách. Muốn xoá hẳn một người thì dùng menu **Admin xóa users** (mục 9.5).
2. **Không đổi tên tab, không đổi tên cột, không xoá cột.** Hệ thống sẽ ngừng chạy đúng.
3. **Không dán nhiều ô cùng lúc** vào cột có danh sách chọn. Chọn từng ô một.
4. **Không tự gõ trạng thái** SUSPENDED hay DISABLED để khoá người. Dùng menu **Người dùng**.
5. **Không sửa ô CONFIG** có giải thích bắt đầu bằng "KHÔNG SỬA".
6. **Không chạy** các menu **Chuyển hệ thống**, **Xoá dữ liệu test**, **Tắt hết trigger tự động** khi chưa có người phụ trách kỹ thuật.
7. **Không gửi khoá bí mật, link đăng nhập** của người khác qua Zalo hay email.

Lỡ sửa sai: **Tệp → Nhật ký phiên bản** trong Google Sheets để lấy lại bản trước. Mọi thao tác đều được ghi ở tab **Nhật ký** của trang quản trị.

---

## 3. Lịch làm việc

### Mỗi ngày (10 đến 20 phút)

1. Mở trang quản trị, tab **Tổng quan**.
2. Làm hết danh sách **Việc đang chờ**, từ trên xuống. Việc **Quá hạn** nằm trên cùng.
3. Bấm ô **Đăng ký chờ duyệt**, duyệt trong Sheets (phần 5).
4. Bấm ô **Khẩn chưa đọc** và **Cần xử lý**, đọc từng thông báo.
5. Khoảng 12:00 và 21:00, đọc email tổng hợp nếu có. Không có email nghĩa là không có việc quan trọng.

### Mỗi tuần

| Khi nào | Việc |
|---|---|
| Thứ Sáu 15:00 | Hệ thống tự nhắc tutor chưa mở lịch tuần sau. Bạn không cần làm gì |
| Thứ Bảy sau 15:00 | Đọc thông báo tutor nào chưa mở giờ. Nhắn Zalo tutor đó, cần thì mở giờ hộ (mục 9.2) |

### Mỗi tháng

| Khi nào | Việc |
|---|---|
| Ngày 2 hoặc 3 sau khi qua 3 ngày | Làm lương tháng trước (phần 10) |
| Một lần bất kỳ | Menu **Lưu trữ → Lưu trữ: xem tình trạng**. Không có lỗi là được |

---

## 4. Trang quản trị

Trên điện thoại, sáu tab nằm ở thanh dưới. Trên máy tính, chúng nằm ở cột trái. Nút **VI | EN** đổi ngôn ngữ bất cứ lúc nào.

### 4.1. Tổng quan

**Khung lớn trên cùng** ghi còn bao nhiêu việc cần bạn xử lý, có nút **Xử lý việc đầu tiên** và các ô:

| Ô | Mở ra |
|---|---|
| Đăng ký chờ duyệt | Tab REGISTRATIONS trong Sheets |
| Tutor xin huỷ | Tab AVAILABILITY trong Sheets. Cũng quyết được ngay ở danh sách việc bên dưới |
| Buổi đang xem xét | Hộp quyết định của buổi đầu tiên |
| Buổi cần xử lý khác | Chỉ hiện khi có. Xem trong danh sách bên dưới |

Dưới khung là ba số: buổi hôm nay, thông báo khẩn chưa đọc, buổi hoàn thành trong tháng. Bấm số nào thì mở danh sách đó.

**Việc đang chờ:** mỗi thẻ ghi ai, giờ nào, hạn chót và nút xử lý. Buổi đang chờ tutor chọn kết quả **không phải việc của bạn**: hệ thống tự nhắc tutor và tự chốt khi hết hạn.

| Thẻ | Bấm nút | Xem thêm |
|---|---|---|
| Buổi đang xem xét | Quyết định | Mục 6.3 |
| Tutor xin huỷ | Quyết định | Mục 9.3 |
| Buổi chưa có tutor | Đổi tutor | Mục 6.5 |
| Buổi kỹ thuật cũ chưa quyết | Chọn kết quả | Mục 6.2 |
| Buổi Không hoàn thành | Xử lý | Mục 6.1 |
| Đăng ký chờ duyệt | Duyệt trong Sheets | Phần 5 |

Bên dưới là lịch hôm nay, biểu đồ buổi học theo ngày (bấm một cột để xem ngày đó) và số liệu tháng.

Mã buổi dạng `BK000123` là đường dẫn: bấm thì mở đúng dòng trong Google Sheets. Mã hiện chữ xám là lúc đó không lấy được đường dẫn, hãy tìm mã trong tab BOOKINGS.

### 4.2. Cách xử lý một việc trên trang

1. Bấm nút trên thẻ việc, hoặc mở một buổi rồi bấm **Xử lý buổi này**.
2. Chọn việc cần làm.
3. **Đọc phần Hậu quả.** Phần này nói rõ tutor có lương không, học viên có bị trừ lượt không, hạn gói đổi ra sao, ai nhận email.
4. Gõ lý do vào ô **Ghi chú**. Ghi chú hiện trong báo cáo lương, giúp bạn nhớ lại sau này.
5. Bấm **Xác nhận**.

Trang báo **Dòng này đã thay đổi**: có người vừa sửa cùng buổi đó. Hệ thống không ghi gì. Đọc lại rồi làm lại.

### 4.3. Các tab khác

| Tab | Dùng để |
|---|---|
| **Thông báo** | Mọi thông báo, kể cả đã đọc. Lọc theo mức, loại, người, ngày. Bấm một dòng để xem chi tiết và mở đúng dòng trong Sheets |
| **Báo cáo** | Số buổi và tiền lương từng tutor theo tháng, các buổi đặc biệt, và nút xuất dữ liệu thô |
| **Tutor** | Chia nhóm A-Z theo số người đang hiện. Hai cách hiện: **danh sách** (mỗi người một dòng, mặc định trên điện thoại) hoặc **ô vuông** có ảnh. Lọc Active, Inactive, **Chưa mở giờ tuần sau**; tìm theo tên, email, mã. Bấm một người để xem lịch dạy bốn tuần (tuần trước, tuần này, tuần sau, tuần sau nữa), mở và đóng giờ, thoát mọi thiết bị |
| **Học viên** | Cùng hai cách hiện, xếp A-Z theo **tên** (cột `ten` ở USERS). **Active** là tài khoản mở và còn đặt được buổi, **Inactive** là còn lại. Nút lọc theo việc: **Sắp hết gói** (nhắn gia hạn), **Chưa đặt buổi** (nhắn đặt lịch), **Chưa bắt đầu**, **Đang học**, **Hết gói**. Bấm một người để xem gói, buổi học, thoát mọi thiết bị, hoặc **Đặt thay**: góc mỗi khung giờ ghi số tutor còn trống |
| **Nhật ký** | Ai đã làm gì, lúc nào. Dùng khi có tranh chấp |

---

## 5. Duyệt đăng ký và gia hạn

Làm trong Sheets, tab **REGISTRATIONS**. Dòng vàng là đơn đang chờ.

Cột `kind`: `NEW` là khách mới, `RENEW` là học viên cũ gia hạn.

1. Mở ảnh ở cột `screenshot_url`.
2. Đối chiếu tiền **thật sự đã về tài khoản** với giá gói lúc học viên gửi đơn (cột `price_vnd`; đơn cũ để trống, hoặc đơn bạn đã đổi `package_code`, thì theo giá hiện tại của gói) và nội dung chuyển khoản (số điện thoại hoặc WhatsApp của học viên). Không duyệt chỉ dựa vào ảnh.
3. Chọn ở cột `admin_action`:

| Tình huống | Làm |
|---|---|
| Đủ tiền | Chọn **Duyệt**. Hệ thống tự tạo tài khoản, gói, ghi khoản thu và gửi email chào mừng kèm link đăng nhập |
| Thiếu tiền, ảnh mờ, chưa thấy tiền | Ghi lý do ở cột `note` **trước**, rồi chọn **Từ chối**. Học viên nhận email kèm lý do đó |
| Gửi trùng hai đơn | Duyệt một đơn. Đơn kia ghi "Gửi trùng" ở `note` rồi từ chối |
| Email gõ sai | Sửa ô `email` rồi mới duyệt |

**Lưu ý**

* Đơn đã duyệt thì **không đổi lại được**. Lỡ duyệt nhầm: tạm khoá học viên, huỷ các buổi đã đặt, rồi báo người phụ trách kỹ thuật.
* Khoản thu ghi theo giá **lúc học viên gửi đơn**. Đổi giá không ảnh hưởng đơn đang chờ. Đơn cũ để trống `price_vnd`, hoặc đơn bạn đã đổi `package_code`, thì theo giá hiện tại của gói.
* Học viên gia hạn khi gói cũ còn lượt thì gói mới **chờ**, không mất ngày.
* Hoàn tiền làm ngoài hệ thống. Ghi lại ở cột `note` của học viên trong tab USERS.

---

## 6. Buổi học

Các việc dưới đây làm được trên trang quản trị (bấm **Xử lý**), hoặc trong tab **BOOKINGS** bằng cột `admin_action`. Kết quả như nhau.

### 6.1. Kết quả do tutor và học viên ghi

**Tutor** có ba lựa chọn: **Hoàn thành**; **Vắng học viên / Lỗi kỹ thuật học viên** (phải xác nhận lần hai, cần có bằng chứng); **Vắng tutor / Lỗi kỹ thuật tutor**.

**Học viên** có trên mỗi buổi đã bắt đầu hai nút báo: **Vắng tutor / Lỗi kỹ thuật tutor** và **Vắng học viên / Lỗi kỹ thuật học viên**. Buổi tutor đã ghi Vắng học viên hoặc Hoàn thành, và buổi hệ thống tự ghi Hoàn thành, chỉ có một nút **Kháng cáo**. Đều phải xác nhận lần hai, và mỗi buổi chỉ báo một lần.

| Học viên làm | Buổi lúc đó | Kết quả |
|---|---|---|
| Báo lỗi tutor | Chưa có kết quả | Ghi Vắng tutor ngay. Tutor trả lời khác thì Đang xem xét. Tutor không trả lời thì giữ Vắng tutor |
| Báo lỗi của chính mình | Chưa có kết quả | Ghi Vắng học viên ngay (trừ lượt, tutor có lương). Sau đó tutor chọn Vắng tutor thì Đang xem xét |
| Kháng cáo | Tutor ghi Vắng học viên hoặc Hoàn thành, hay buổi tự hoàn thành | Đang xem xét |

Buổi do admin ghi kết quả thì học viên không báo được nữa. Buổi tự hoàn thành vì tutor không chọn: học viên nhận email và trong hạn vẫn kháng cáo được, khi đó buổi chuyển sang Đang xem xét.

Tutor quên chọn: sau 24 giờ trang của tutor hiện đỏ và tutor được email nhắc; còn 24 giờ tới hạn thì nhắc lần cuối. Bạn không bị nhắc và không phải làm gì. Muốn ghi thay tutor: mở buổi đó, bấm **Chi tiết**, rồi **Xử lý buổi này**.

**Hết 72 giờ** không ai chọn: buổi tính là đã học. Học viên thấy **Hoàn thành** và bị trừ lượt. Tutor thấy **Không tính lương vì không cập nhật kết quả buổi học** (trên web và email). Trang quản trị ghi **Hoàn thành, không lương: không cập nhật kết quả**. Tutor dạy thật thì bạn vẫn đổi được thành Hoàn thành.

### 6.2. Lỗi kỹ thuật (từ 8.2.2)

Không còn loại "Vấn đề kỹ thuật" và không còn "lỗi khách quan". Bạn chỉ có ba kết quả:

| Chuyện gì xảy ra | Chọn |
|---|---|
| Buổi học diễn ra | Hoàn thành |
| Học viên không vào, hoặc lỗi kỹ thuật phía học viên | Vắng học viên / Lỗi kỹ thuật học viên |
| Tutor không vào, hoặc lỗi kỹ thuật phía tutor | Vắng tutor / Lỗi kỹ thuật tutor |

Buổi kỹ thuật cũ chưa ai quyết vẫn nằm trong việc cần làm tới hết 14 ngày sau buổi (`TECH_TASK_DAYS`), hệ thống tạm tính lỗi tutor. Quá hạn thì tự ghi Vắng tutor và hết nhắc. Buổi cũ đã quyết thì tiền và lượt giữ nguyên.

### 6.3. Buổi Đang xem xét

Lương của buổi này **tạm giữ**. Bạn nhận email ngay, và báo cáo lương cảnh báo chưa nên chốt.

1. Mở thẻ **Buổi đang xem xét**. Hộp ghi học viên nói gì, tutor nói gì.
2. Hỏi hai bên, yêu cầu bằng chứng (ảnh, video, tin nhắn).
3. Chọn kết quả đúng. Muốn giữ kết quả đang có thì chọn lại đúng kết quả đó (nút ghi **giữ nguyên**).
4. Đọc Hậu quả, ghi lý do, xác nhận.

Sau khi bạn quyết, cả học viên và tutor nhận email. Lương tính theo kết quả cuối.

### 6.4. Đổi lại kết quả đã có

Dùng khi học viên phản ánh ngoài web, hoặc bạn chọn nhầm.

1. Hỏi cả hai bên.
2. Mở buổi học, bấm **Xử lý buổi này**, chọn kết quả đúng.
3. Đọc phần Hậu quả, gõ lý do vào ô Ghi chú, xác nhận **hai lần**.

Trong Sheets: chọn ở cột `admin_action`, rồi chọn **lại đúng lựa chọn đó** trong 10 phút. Ô `admin_note` báo trước điều gì sẽ thay đổi.

Sau khi admin đổi, tutor và học viên không tự sửa lại được. **Tutor không nhận email** khi bạn đổi một buổi không ở trạng thái xem xét, nên hãy nhắn cho tutor biết.

#### Bảng quan trọng nhất: kết quả nào thì ai được gì

| Kết quả cuối cùng | Tutor có lương | Học viên bị trừ lượt | Học viên được bù |
|---|---|---|---|
| Hoàn thành | Có | Có | Không |
| Vắng học viên / Lỗi kỹ thuật học viên | Có | Có | Không |
| Vắng tutor / Lỗi kỹ thuật tutor | **Không** | Không | **Có** |
| Hết 72 giờ không cập nhật | **Không** | Có | Không |
| Đang xem xét | Tạm giữ | Theo trạng thái hiện tại | Theo trạng thái hiện tại |
| Huỷ muộn | **Không** | Có | Không |
| Trường huỷ trước hạn, hoặc huỷ vì không có tutor | **Không** | Không | **Có** |
| Học viên tự huỷ đúng hạn | **Không** | Không | Không |

Đổi kết quả thì lương, lượt và ngày bù được tính lại ngay theo bảng này.

### 6.5. Tutor không dạy được

| Tình huống | Làm |
|---|---|
| Biết trước giờ học | Chọn **Đổi tutor**. Để hệ thống tự chọn, hoặc chọn tên trong danh sách tutor đang trống. Không còn ai trống thì buổi bị huỷ, học viên không mất lượt và được bù |
| Đã qua giờ học, tutor không vào | Chọn **Vắng tutor / Lỗi kỹ thuật tutor** |

**Không dùng "Huỷ bởi admin" khi tutor bận.** Nếu đã qua 15:00 hôm trước, học viên sẽ bị trừ lượt oan.

### 6.6. Học viên muốn huỷ hoặc đổi giờ

| Tình huống | Làm |
|---|---|
| Còn trước 15:00 hôm trước | Bảo học viên tự huỷ trên web rồi đặt lại. Admin huỷ hộ lúc này được tính là lỗi phía trường và học viên có thể được cộng ngày |
| Đã qua 15:00 hôm trước | Mở buổi học, bấm **Huỷ**. Buổi thành Huỷ muộn: trừ lượt, không bù |
| Có lý do chính đáng, muốn đền ngày | Huỷ như trên, rồi cộng ngày bằng tay (mục 7.4) |

### 6.7. Đặt thay học viên

1. Tab **Học viên** → bấm học viên → **Đặt thay**.
2. Chọn ngày, giờ, tutor. Số ở góc mỗi khung giờ là **số tutor còn trống** ở giờ đó; màu cam là chỉ còn một người.

Đặt thay bỏ qua hạn 15:00. Vẫn giữ luật 1 buổi mỗi ngày, hạn gói và số lượt.

Báo **không còn tutor**: giờ đó tutor chưa mở hoặc đã có buổi. Hỏi tutor, mở giờ hộ (mục 9.2), rồi đặt lại.

---

## 7. Gói học

Xem ở tab **STUDENT_PACKAGES**, hoặc bấm tên học viên trên trang quản trị.

### 7.1. Gói bắt đầu tính hạn khi nào

* Gói bắt đầu từ **buổi đầu tiên được tính**, không phải từ ngày mua.
* Mua mà 30 ngày không đặt buổi nào thì gói tự bắt đầu.
* Mua thêm gói khi gói cũ còn lượt và còn hạn: gói mới chờ. Gói cũ hết lượt thì gói mới bắt đầu từ buổi đầu đặt bằng gói mới.

### 7.2. Trạng thái gói

| Trạng thái | Nghĩa |
|---|---|
| `INACTIVE` | Đã mua, chưa bắt đầu |
| `QUEUED` | Đang chờ gói trước hết hạn |
| `ACTIVE` | Đang dùng |
| `EXPIRED` | Hết hạn |

### 7.3. Hệ thống tự bù khi lỗi phía trường

| Gói | Mỗi buổi được bù |
|---|---|
| Gói 10, 20 buổi | Trả lại 1 lượt và cộng 3 ngày. Không giới hạn số lần |
| Học thử | Trả lại 1 lượt. Cộng 3 ngày, chỉ một lần |
| Gói 2 tuần, 30 ngày | Cộng 1 ngày |

* Học viên tự nhận email khi được cộng ngày.
* Buổi lỗi xảy ra trước khi gói bắt đầu thì không cộng ngày, vì gói chưa tính hạn.
* Gói đã hết hạn quá 7 ngày: hệ thống không tự cộng mà báo bạn quyết.

**Khi bạn đổi kết quả của buổi đầu tiên**, ngày bắt đầu gói tự dời cho đúng và học viên nhận email hạn mới. Ví dụ gói 2 tuần:

* buổi đầu 13/10 bị ghi nhầm Vắng học viên, gói chạy 13/10 đến 26/10;
* bạn sửa thành Vắng tutor, buổi kế tiếp là 17/10;
* gói thành 17/10 đến 30/10, đủ 14 ngày.

Sửa theo chiều ngược lại thì hạn ngắn lại. Hộp xác nhận luôn ghi ngày cũ và ngày mới trước khi bạn bấm.

### 7.4. Cộng hoặc trừ ngày bằng tay

1. Mở tab **STUDENT_PACKAGES**, tìm dòng gói của học viên.
2. Ở cột `comp_days_admin`, gõ số ngày muốn cộng. Số âm để trừ. Ô đã có số thì gõ **tổng mới**.
3. Hệ thống tự tính lại hạn và gửi email cho học viên.

Chỉ người có tên trong ô `PKG_EDITORS` của CONFIG làm được. Các cột khác của tab này do hệ thống tính. Sửa tay sẽ bị trả lại.

---

## 8. Học viên

| Việc | Làm |
|---|---|
| Có người muốn học | Gửi link trang đăng ký. Khách tự chọn gói, chuyển khoản, gửi form |
| Không nhận được link đăng nhập | Bảo tìm trong Thư rác. Không có: tab USERS, chọn dòng của người đó, menu **Người dùng → Gửi link đăng nhập** |
| Link báo hết hạn | Link sống 15 phút. Gửi link mới như trên |
| Thông báo "Thư bị trả về" | Địa chỉ trong thông báo bị hỏng hoặc hộp thư từ chối. Sửa email ở USERS hoặc REGISTRATIONS rồi gửi lại link |
| Đổi email | Tab USERS, sửa ô `email`, rồi gửi link đăng nhập |
| Đổi tên, số điện thoại, trình độ | Học viên tự sửa ở tab **Tài khoản**, hoặc bạn sửa trong USERS |
| Tạm nghỉ (ốm, đi xa) | Huỷ các buổi đã đặt. Rồi chọn dòng ở USERS, menu **Tạm khoá học viên**. Gói ngừng tính ngày |
| Học lại sau khi nghỉ | Menu **Mở khoá học viên**. Hạn gói tự cộng số ngày đã nghỉ |
| Nợ phí, vi phạm | **Tạm khoá học viên** |
| Báo không đặt được giờ | Hỏi trang báo lý do gì. Thường là: quá 15:00 hôm trước, đã có buổi ngày đó, hết lượt, gói hết hạn, đơn chưa duyệt |
| Không thấy gói muốn mua | Tab PACKAGES: `active` phải là TRUE và `price_vnd` lớn hơn 0 |
| Muốn dùng tiếng Anh | Học viên bấm **VI \| EN**, hoặc bạn gõ `en` ở cột `lang` của USERS |
| Không muốn nhận email quảng cáo | Cột `marketing_opt_out` của USERS ghi `TRUE` |
| Mất điện thoại, nghi lộ link | Trang quản trị, bấm tên người đó, **Thoát mọi thiết bị** |

Học viên mới **không thêm tay** vào USERS. Luôn qua form đăng ký và duyệt.

---

## 9. Tutor

### 9.1. Thêm và khoá

**Thêm tutor mới**

1. Menu **Người dùng → Thêm tutor**, nhập tên, email, mã nước (để trống = 66, Thái Lan), số điện thoại.
2. Tab USERS, dòng của tutor: điền `rate_vnd` (lương một buổi, gõ số liền như `150000`).
3. Chọn dòng đó, menu **Người dùng → Gửi link đăng nhập**.
4. Nhắc tutor mở giờ dạy trước 15:00 thứ Bảy.

**Tutor nghỉ hẳn**

1. Nhắc tutor chọn kết quả mọi buổi đã dạy.
2. Chọn dòng ở USERS, menu **Người dùng → Khoá tutor**.
3. Đọc bản xem trước: buổi nào đổi được sang người khác, buổi nào phải huỷ. Đồng ý hai lần.

Học viên của các buổi đó tự nhận email.

### 9.2. Mở và đóng giờ dạy

Tutor tự làm trên trang của mình tới 15:00 thứ Bảy. Sau đó admin làm giúp:

1. Trang quản trị, tab **Tutor**, bấm tên tutor, mục **Lịch dạy**. Có bốn tuần: tuần trước, tuần này, tuần sau, tuần sau nữa. Tutor nào chưa mở giờ: bấm nút lọc **Chưa mở giờ tuần sau** ở tab Tutor.
2. Bấm ô **Trống** để mở, ô **Đang mở** để đóng. Chọn nhiều ô được.
3. Bấm **Xác nhận**, đọc hộp xác nhận, bấm **Xác nhận**.

Tutor nhận một email cho mỗi lần lưu. Giờ đã có học viên thì không đóng được, phải đổi tutor hoặc huỷ buổi trước.

### 9.3. Tutor xin huỷ giờ

Quyết **trước giờ học ít nhất 3 giờ**. Hỏi lý do trước, rồi bấm **Quyết định** trên thẻ việc:

| Chọn | Kết quả khi giờ đó có học viên |
|---|---|
| Duyệt, tự chọn tutor thay | Hệ thống tìm người thay. Không ai trống thì huỷ buổi, học viên được bù |
| Duyệt, chỉ định tutor thay | Bạn chọn người thay |
| Duyệt, huỷ buổi | Huỷ, học viên không mất lượt và được bù |
| Từ chối | Tutor vẫn phải dạy |

Được duyệt huỷ thì tutor không có lương buổi đó. Bị từ chối mà vẫn không dạy: sau giờ học, chọn **Vắng tutor / Lỗi kỹ thuật tutor**.

### 9.4. Tutor không xác nhận kết quả

| Mốc sau buổi học | Hệ thống tự làm | Bạn làm |
|---|---|---|
| 24 giờ | Báo đỏ, email nhắc tutor | Nhắn Zalo tutor |
| 48 giờ | Email nhắc lần cuối | Nhắn lại nếu cần |
| 72 giờ | Buổi tính là đã học, tutor không lương, email cho tutor | Tutor dạy thật thì chọn **Hoàn thành** (mục 6.1) |

Đang bảo trì thì các mốc dời lại để tutor còn đủ giờ.

### 9.5. Admin xóa users

Dùng khi muốn **xoá hẳn** một người và mọi dữ liệu của người đó, ví dụ tài khoản bạn tạo để thử. Người thật nghỉ học hay nghỉ dạy thì **tạm khoá hoặc khoá tutor**, đừng xoá.

1. Tab **USERS**, chọn một hoặc nhiều dòng.
2. Menu **thaiput → Người dùng → Admin xóa users**.
3. Đọc bản xem trước: tên người, số dòng sẽ mất ở từng tab, số ảnh chuyển khoản, số sự kiện lịch.
4. Bấm Có, rồi gõ đúng câu hệ thống yêu cầu (dạng `XOA 1 USER STAGING`).

Xoá gì: tài khoản, phiên đăng nhập, ảnh đại diện, giờ rảnh, buổi học, khoản thu, gói, đơn đăng ký, thông báo, email, nhật ký của người đó. Ảnh chuyển khoản vào thùng rác Drive. Sự kiện lịch sắp tới bị gỡ, **không gửi thư**.

Người đã đổi email vẫn được xoá cả đơn và thư dưới địa chỉ cũ ghi trong đơn đăng ký. Địa chỉ cũ không có trong đơn nào (thường là tutor) thì dòng nhật ký thư ở tab MAIL_LOG còn lại, bạn tìm địa chỉ đó và xoá tay. Đọc kỹ mục **CHƯA GẮN ĐƯỢC** ở bản xem trước (nếu có): đó là đơn hay thư hệ thống không dám xoá, bạn kiểm tay.

Cảnh báo:

* **Không hoàn tác trên Sheets.** Hệ thống sao lưu trước; sao lưu hỏng thì không xoá gì.
* Khoản thu bị xoá, nên doanh thu tháng cũ sẽ khác.
* Không xoá được admin. Tutor còn buổi với học viên không được chọn cùng thì bị chặn: chọn cả học viên đó, hoặc dùng khoá tutor.
* Xoá học viên đang có buổi sắp tới: buổi biến mất khỏi lịch của tutor mà tutor không nhận thư. Hãy nhắn tutor.
* File lưu trữ, bản sao lưu và file xuất đã tạo vẫn còn dữ liệu của người đó.
* Bị ngắt giữa chừng thì chạy lại menu, hệ thống làm tiếp.
* Xong thì chạy menu Báo cáo để số liệu mới.

---

## 10. Tính lương cuối tháng

Làm ngày 2 hoặc 3 tháng sau, và sau khi mọi buổi cuối tháng đã qua 72 giờ.

### Từng bước

1. **Xử lý hết việc còn treo** của tháng trước: buổi chưa có kết quả, buổi Đang xem xét, buổi kỹ thuật chưa chọn lỗi.
2. Menu **Báo cáo → Báo cáo tháng trước**.
3. Mở tab **REPORT_MONTH**, đọc các dòng cảnh báo trên cùng:

| Cảnh báo | Làm |
|---|---|
| CHƯA NÊN CHỐT LƯƠNG | Còn buổi treo hoặc đang xem xét. Xử lý xong, chạy lại menu |
| CHƯA CÓ ĐƠN GIÁ | Điền `rate_vnd` của tutor đó ở USERS |

4. Đọc mục **Buổi đặc biệt** của từng tutor. Mỗi dòng ghi lý do, có lương hay không, ai quyết.
5. Đọc mục **Buổi tháng trước được ghi hoặc đổi kết quả trong tháng này**. So với payslip cũ, rồi bù hoặc trừ vào kỳ này.
6. Payslip lấy cột **Thành tiền**. Cũng xem được từng tutor ở tab **Báo cáo** của trang quản trị.
7. **Tạo bản sao tab** REPORT_MONTH (chuột phải vào tên tab → **Tạo bản sao**) để giữ số đã chốt.

### Cần nhớ

* Tab REPORT_MONTH **chỉ làm mới khi bạn bấm menu Báo cáo** (tháng này hoặc tháng trước). Kết quả đổi sau đó thì bấm lại.
* Trang quản trị luôn tính từ dữ liệu hiện tại.
* Lương tính theo đơn giá **hiện tại**. Muốn tăng giá từ tháng sau thì chốt tháng trước xong rồi mới đổi.
* Chỉ gõ vào cột **Ghi chú của admin** ở bên phải bảng. Chữ gõ trong bảng bị ghi đè.

### Xuất dữ liệu thô

Dùng khi muốn dựng bảng tổng hợp riêng. Menu **Báo cáo → Xuất dữ liệu thô tháng này** (hoặc tháng trước), hoặc tab **Báo cáo** của trang quản trị, nút **Xuất dữ liệu tháng**.

Kết quả là một file Sheets riêng trong thư mục Export, gồm bốn tab: `BUOI_HOC`, `TUTOR`, `DOANH_THU`, `GOI_HOC`. Không màu, không công thức. Xuất lại cùng tháng thì ghi đè file đó. Tổng khớp REPORT_MONTH.

---

## 11. Thông báo và email

### 11.1. Ba mức thông báo

| Mức | Nghĩa | Làm |
|---|---|---|
| **Khẩn** | Hệ thống hỏng, buổi sắp học chưa có tutor hoặc chưa có link | Xử lý ngay |
| **Cần xử lý** | Chờ bạn quyết | Trong ngày |
| **Thông tin** | Để biết | Không cần làm gì |

### 11.2. Email admin nhận

| Email | Khi nào |
|---|---|
| **Email riêng từng việc** | Ngay khi có đăng ký mới, tutor xin huỷ, học viên huỷ, lỗi kỹ thuật, buổi Đang xem xét, kháng cáo, việc khẩn |
| **Email tổng hợp trưa** | Khoảng 12:00, gồm việc từ sau 21:00 hôm trước |
| **Email tổng hợp tối** | Khoảng 21:00, gồm việc từ sau 12:00 |

Email tổng hợp chỉ gửi khi có việc quan trọng. Số việc ở tiêu đề bằng đúng số "Việc đang chờ" trên trang quản trị. Đọc phần **Việc cần xử lý** trước, rồi **Thông báo chưa đọc** (không tính là việc). Mỗi sự kiện một dòng, mã BK bấm được, cuối thư có nút mở trang quản trị. Làm xong thì bấm **Đã đọc hết** trên trang quản trị để email lần sau gọn lại.

Mọi email này chỉ tới địa chỉ ở ô `ADMIN_EMAIL` của CONFIG. Thư cho admin **chỉ tiếng Việt**. Thư cho tutor **chỉ tiếng Anh**. Thư cho học viên có cả hai thứ tiếng. Tiêu đề quá dài tự được cắt còn 200 ký tự.

### 11.3. Nhận nhiều hay ít email hơn

Mở tab **NOTIFY_RULES**, tìm dòng sự kiện, đổi cột `channel`:

| Giá trị | Kết quả |
|---|---|
| `EMAIL` | Gửi email riêng ngay |
| `DIGEST` hoặc `LOG` | Không gửi riêng, chỉ vào thông báo và email tổng hợp |

Ví dụ: bớt email học viên huỷ thì đổi `STUDENT_CANCELLED` thành `DIGEST`. Không nên tắt email của việc Khẩn.

### 11.4. Email hệ thống tự gửi

| Người nhận | Khi nào |
|---|---|
| Học viên | Chào mừng, link đăng nhập, xác nhận đặt, huỷ, đổi tutor, nhắc trước giờ học 60 phút, sắp hết lượt (còn 2), sắp hết hạn (còn 3 ngày), được cộng ngày |
| Tutor | Có buổi mới, buổi huỷ, nhắc mở lịch, nhắc chọn kết quả hai lần, buổi không tính lương, kết quả xem xét, admin đổi giờ dạy |

---

## 12. Giá, chữ trên web, email marketing

### 12.1. Đổi giá, thêm gói, ngừng bán

Làm ở tab **PACKAGES**.

| Việc | Làm |
|---|---|
| Đổi giá | Sửa ô `price_vnd`. Đơn đang chờ giữ giá lúc gửi. **Gõ số liền: `850000`.** Không gõ `850.000` hay `850,000` |
| Ngừng bán một gói | Cột `active` ghi `FALSE`. Học viên đã mua vẫn học bình thường |
| Thêm gói mới | Menu **Gói học → Thêm gói** |
| Gói chỉ bán qua Zalo | Để giá 0 |

Sửa xong, chạy menu **2. Kiểm tra hệ thống**. Giá gõ sai thì gói tự ẩn khỏi trang đăng ký và hệ thống báo ngay.

Không đổi `code` của gói đã có người mua.

### 12.2. Đổi thông tin chuyển khoản

Ở tab CONFIG, sửa đủ bốn ô: `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER`, `BANK_QR_IMAGE`.

Trang đăng ký và gia hạn hiện ngân hàng, số tài khoản, chủ tài khoản (in đậm), nút chép số tài khoản. Ghi đúng tên đầy đủ, ví dụ `Ngân hàng Tiên Phong TPBank`.

Ảnh QR: ảnh vuông 600 x 600, dưới 300 KB, tải lên Google Drive của tài khoản chủ hệ thống, dán link vào `BANK_QR_IMAGE`. Rồi chạy menu 2 để kiểm, và **mở trang đăng ký, quét thử bằng ứng dụng ngân hàng**.

### 12.3. Sửa chữ trên trang web

1. Mở tab **CONTENT**, bấm Ctrl+F, tìm vài chữ đang thấy trên web.
2. Sửa ô `vi` (tiếng Việt) hoặc `en` (tiếng Anh). **Giữ nguyên các chỗ có ngoặc nhọn** như `{n}`, `{date}`.
3. Menu **Email → Cập nhật nội dung web và email**. Đọc báo lỗi nếu có.

Để trống ô là dùng lại chữ gốc. Gõ một dấu `-` là ẩn chữ đó.

### 12.4. Sửa email hệ thống

1. Tab **EMAIL_TEMPLATES**, tìm dòng theo cột `key`.
2. Sửa cột `subject_`, `title_`, `body_` của tiếng Việt và tiếng Anh. Giữ nguyên các chỗ có `{{...}}`.
3. Menu **Email → Cập nhật nội dung web và email**.
4. Menu **Email → Gửi thử một mẫu email cho tôi**, mở hộp thư kiểm lại.

Viết `**chữ**` để in đậm. Cột `active` ghi `FALSE` là ngừng gửi loại email đó.

### 12.5. Gửi email marketing

1. Tab **MARKETING_EMAILS**, thêm một dòng:
   * `campaign_id`: mã viết liền không dấu, ví dụ `TET2027`;
   * `status`: `DRAFT`;
   * `audience`: nhóm nhận, xem bảng dưới;
   * tiêu đề và nội dung.
2. Menu **Email → Email marketing: gửi thử một chiến dịch cho tôi**. Kiểm trong hộp thư.
3. Ưng ý thì đổi `status` thành `READY`.
4. Menu **Email → Email marketing: gửi chiến dịch**. Đọc số người nhận, bấm **Có**.

| Nhóm nhận | Ai |
|---|---|
| `ALL_STUDENTS` | Mọi học viên đang hoạt động |
| `ACTIVE_STUDENTS` | Học viên còn gói |
| `EXPIRED_STUDENTS` | Học viên đã hết gói, để mời gia hạn |
| `TUTORS` | Mọi tutor (phải điền phần tiếng Anh, thiếu thì tutor không được gửi) |
| `ALL` | Học viên và tutor |

* Mỗi người chỉ nhận một lần cho mỗi mã. Chạy lại menu chỉ gửi người chưa nhận.
* Cột `last_result` ghi vì sao dừng. Dừng vì hết hạn mức thì hôm sau chạy lại.
* Muốn dừng giữa chừng: đổi `status` thành `DRAFT`.

---

## 13. Cài đặt (tab CONFIG)

### 13.1. Cách sửa

1. Tìm dòng theo cột `key`.
2. **Đọc cột `huong_dan`**: ý nghĩa, cách điền và giá trị mặc định của ô đó.
3. Sửa cột `value`. Sửa tay có hiệu lực ngay; cách khác tối đa 5 phút.
4. Sửa nhiều ô thì chạy menu **2. Kiểm tra hệ thống**.

Ghi chú riêng của bạn để ở cột `note`. Đừng gõ vào cột `huong_dan`, chữ ở đó bị ghi lại mỗi lần chạy menu 1.

### 13.2. Cách điền

| Loại | Ví dụ |
|---|---|
| Bật, tắt | `TRUE`, `FALSE` |
| Giờ học | `08:00` |
| Giờ trong ngày | `15` |
| Thứ và giờ | `SAT 15` là 15:00 thứ Bảy. Các thứ: MON TUE WED THU FRI SAT SUN |
| Danh sách | `ADMIN,TUTOR`, cách nhau dấu phẩy |
| Tắt một mốc nhắc, mốc gửi email | `-1` |

### 13.3. Những ô hay dùng

| Muốn đổi | Ô | Mặc định |
|---|---|---|
| Hạn đặt buổi | `BOOKING_CUTOFF_HOUR` | 15 |
| Hạn học viên tự huỷ | `CANCEL_CUTOFF_HOUR` | 15 |
| Tạm dừng nhận đặt lịch | `BOOKING_ENABLED` | TRUE |
| Đặt xa nhất bao nhiêu ngày | `BOOKING_HORIZON_DAYS` | 28 |
| Hạn tutor chốt lịch | `TUTOR_DEADLINE_AT` | SAT 15 |
| Lúc nhắc tutor mở lịch | `TUTOR_REMIND_AT` | FRI 15 |
| Số ngày bù gói 10, 20 buổi | `COMP_DAYS_COUNTED` | 3 |
| Số ngày bù gói 2 tuần, 30 ngày | `COMP_DAYS_PER_SESSION` | 1 |
| Nhắc học viên khi còn mấy lượt | `LOW_SESSIONS_NOTICE` | 2 |
| Nhắc học viên trước hạn mấy ngày | `EXPIRY_NOTICE_DAYS` | 3 |
| Nhắc trước giờ học bao nhiêu phút | `REMINDER_BEFORE_MINUTES` | 60 |
| Hạn tutor chọn kết quả | `RESULT_EXPIRE_AFTER_HOURS` | 72 |
| Nhắc tutor lần cuối trước hạn mấy giờ | `RESULT_LAST_CALL_HOURS` | 24 |
| Hạn học viên báo, kháng cáo | `STUDENT_REPORT_HOURS` | 72 |
| Lịch sử trên web hiện mấy ngày | `HISTORY_SHOW_DAYS` | 60 |
| Ẩn dòng BOOKINGS khi đủ | `HIDE_BOOKINGS_AT`, `HIDE_BOOKINGS_COUNT` | 500, 200 |
| Giờ email tổng hợp | `DIGEST_NOON_HOUR`, `DIGEST_HOUR` | 12, 21 |
| Ai được sửa hạn gói | `PKG_EDITORS` | Trống, nghĩa là chỉ `ADMIN_EMAIL` |
| Link Zalo admin | `ADMIN_ZALO_URL` | Trống |

### 13.4. Ô phải cẩn thận

| Ô | Vì sao |
|---|---|
| `PAYROLL_STATUSES` | Quyết định buổi nào có lương. Ảnh hưởng mọi tutor |
| `WEBAPP_URL` | Sai thì mọi link trong email đều hỏng |
| `ADMIN_EMAIL` | Nơi nhận mọi thông báo. Phải trùng tài khoản chạy hệ thống |
| `ADMIN_LINK_LOGIN` | Đặt FALSE khi đăng nhập Google chưa chạy ổn thì tự khoá mình ở ngoài |
| `ALLOW_DATA_RESET` | Luôn để FALSE khi có học viên thật |
| `SLOT_START`, `SLOT_LAST`, `SLOT_MINUTES` | Đang có buổi học thì hỏi người phụ trách kỹ thuật trước |

---

## 14. Bảng tra

### 14.1. Menu thaiput

| Menu | Dùng khi |
|---|---|
| **1. Cài đặt lần đầu / cập nhật cấu trúc** | Chỉ khi người phụ trách kỹ thuật yêu cầu. Chủ file mới chạy được |
| **2. Kiểm tra hệ thống** | Nghi có lỗi, hoặc vừa sửa giá, cài đặt. Chạy bao nhiêu lần cũng được |
| **3. Tạo lại trigger tự động** | Khi menu 2 báo thiếu trigger. Chủ file mới chạy được |
| **Xem link trang web** | Lấy link gửi học viên, tutor |
| **Người dùng** | Tạm khoá, mở khoá, gửi link đăng nhập, thêm tutor, thêm admin, khoá tutor, mở khoá tutor, **Admin xóa users** |
| **Gói học** | Thêm gói |
| **Báo cáo** | Làm mới báo cáo tháng này, báo cáo tháng trước, xuất dữ liệu thô |
| **Email** | Cập nhật chữ sau khi sửa, làm mới ảnh QR, gửi thử, kiểm tra gửi email, marketing |
| **Cập nhật phiên bản** | Bật, tắt bảo trì; sao lưu ngay |
| **Lưu trữ** | Xem tình trạng, mở file dữ liệu cũ |
| **Công cụ kỹ thuật** | Hay dùng nhất: **Calendar: tạo sự kiện đang chờ ngay**, khi cần link Meet gấp |
| **Chuyển hệ thống**, **Test** | Không dùng khi vận hành hằng ngày |

### 14.2. Màu dòng

**Tab BOOKINGS**

| Màu | Nghĩa | Làm |
|---|---|---|
| Đỏ | Buổi Đang xem xét | Mục 6.3 |
| Cam đậm | Buổi **chưa có tutor dạy** | Mục 6.5, làm ngay |
| Hồng | Buổi kỹ thuật cũ chưa quyết | Mục 6.2 |
| Xanh dương nhạt | Buổi đã được bù ngày | Để biết |
| Xám | Huỷ muộn | Để biết |

**Tab STUDENT_PACKAGES**

| Màu | Nghĩa | Làm |
|---|---|---|
| Đỏ | Có ngày bù đang chờ bạn (`comp_pending_days`) vì gói đã hết hạn | Cộng ngày (mục 7.4), ô chờ tự trừ; không bù thì xoá ô `comp_pending_days` |
| Vàng | Sắp hết hạn | Để biết |
| Tím | Admin đã cộng ngày bằng tay | Để biết |
| Xanh dương | Có ngày bù tự động | Để biết |
| Xám | Đã hết hạn | Để biết |

**Tab khác:** REGISTRATIONS dòng vàng là đơn chờ duyệt. AVAILABILITY dòng đỏ là tutor đang xin huỷ.

### 14.3. Trạng thái buổi học

| Mã | Nghĩa |
|---|---|
| `CONFIRMED` | Đã đặt, chưa có kết quả |
| `PENDING_REASSIGN` | Đang chờ đổi tutor |
| `COMPLETED` | Hoàn thành |
| `STUDENT_ABSENT` | Vắng học viên / Lỗi kỹ thuật học viên |
| `TUTOR_ABSENT` | Vắng tutor / Lỗi kỹ thuật tutor |
| `TECH_ISSUE` | Vấn đề kỹ thuật (chỉ còn ở dữ liệu cũ) |
| `NOT_COMPLETED` | Hết hạn không cập nhật kết quả (xem cột `auto_reason`), hoặc dòng Không hoàn thành cần admin xử lý |
| `CANCELLED_STUDENT`, `CANCELLED_TUTOR`, `CANCELLED_ADMIN` | Huỷ bởi học viên, tutor, admin |
| `CANCELLED_LATE` | Huỷ muộn |

### 14.4. Các tab trong Sheets

| Tab | Chứa gì | Bạn sửa được |
|---|---|---|
| REGISTRATIONS | Đơn đăng ký, gia hạn | Cột `admin_action`, `note` |
| BOOKINGS | Mọi buổi học | Cột `admin_action`, `admin_note` |
| AVAILABILITY | Giờ dạy của tutor | Cột `admin_decision`, `admin_note` |
| STUDENT_PACKAGES | Gói của từng học viên | Cột `comp_days_admin`, `end_date` |
| USERS | Tài khoản | Email, tên, điện thoại, ghi chú, `rate_vnd`, ngôn ngữ |
| PACKAGES | Gói đang bán | Có |
| CONFIG | Cài đặt | Cột `value`, `note` |
| CONTENT, EMAIL_TEMPLATES | Chữ web, mẫu email | Cột tiếng Việt, tiếng Anh |
| MARKETING_EMAILS | Chiến dịch email | Có |
| NOTIFY_RULES | Luật thông báo | Cột `level`, `channel` |
| REPORT_MONTH | Báo cáo lương | Chỉ cột Ghi chú của admin |
| AVATARS | Ảnh đại diện người dùng tự tải lên | Không sửa |
| PAYMENTS, NOTIFICATIONS, ACTIVITY_LOG, MAIL_LOG, AUTH, META, METRICS, RELEASE_LOG | Hệ thống tự ghi | Chỉ xem |

### 14.5. Mã người và mã dòng

| Mã | Là |
|---|---|
| `S0001` | Học viên |
| `T001` | Tutor |
| `A01` | Admin |
| `BK000123` | Buổi học |
| `SP00012` | Gói của học viên |
| `R00012` | Đơn đăng ký |

---

### 14.6. Dòng bị ẩn

Để tab đỡ dài, hệ thống tự **ẩn** (không xoá) dòng cũ:

| Tab | Ẩn gì |
|---|---|
| BOOKINGS | Khi đang hiện đủ 500 dòng thì ẩn 200 dòng đầu |
| AVAILABILITY, NOTIFICATIONS, ACTIVITY_LOG, AUTH, MAIL_LOG, RELEASE_LOG | Dòng của các tháng trước |

Dòng còn việc chờ không bị ẩn. **Cách xem lại:** bôi đen các số hàng quanh chỗ bị đứt (ví dụ 1 và 202), chuột phải → **Hiện hàng**. Hoặc bấm mũi tên nhỏ giữa hai số hàng. Hàng bạn tự hiện thì hệ thống để nguyên.

Ngoài ra, tab **METRICS** không ẩn mà chuyển dòng tháng trước sang file lưu trữ.

---

## 15. Xử lý sự cố

**Cột `ho`, `ten` ở USERS (từ 8.2.4).** Công thức tự tách từ cột `name`, dùng để xếp A-Z. Nếu tách sai (tên có biệt danh, tên nước ngoài) thì gõ đè tên đúng vào ô `ten`; muốn trở lại tự tách thì xoá trắng ô, hệ thống điền lại công thức trong vòng một giờ.

**Mã dòng (BK, S, T, SP, R, PM, AV, N).** Đừng sửa: hệ thống trả lại ngay và hiện thông báo nhỏ. Mã đã cấp không cấp lại. Nếu hai dòng từng trùng mã, hệ thống tự tách và báo Khẩn nêu hai buổi: kiểm kết quả và lương của cả hai. Chép nguyên một dòng BOOKINGS thì bản chép bị Huỷ bởi admin (không tính buổi, lượt, lương); muốn thêm buổi hãy dùng **Đặt thay** ở trang quản trị.

**Trang quản trị báo dòng đã thay đổi.** Trang đang mở đã cũ so với Sheets (mã vừa bị tách, hay dòng vừa bị sửa). Không có gì được ghi: tải lại trang rồi chọn lại.

**Hai tài khoản trùng mã mà hệ thống không tự sửa.** Thông báo Khẩn nêu hai người và một mã mới gợi ý. Trong lúc đó cả hai không thao tác được. Mở tab USERS, ở dòng của người KHÔNG phải chủ các buổi và gói đang ghi mã đó, gõ mã mới vào cột user_id. Nếu một người đã bị đổi sang mã khác trong khi các buổi vẫn ghi mã cũ, gõ lại mã cũ vào dòng của người đó (được nhận vì không dòng nào đang giữ mã ấy). Nếu mã đang ghi ở dòng đó đã có buổi, gói hoặc giờ rảnh riêng thì hệ thống không nhận và giải thích lý do, để người đó không mất dữ liệu mới.

**Trả lương cho buổi tự hoàn thành.** Buổi đang xem xét: chọn Hoàn thành là giữ nguyên, tutor không có lương. Sau đó muốn trả lương thì chọn Hoàn thành lần nữa và xác nhận (trong Sheets: chọn lại trong 10 phút).

Chưa chắc phải làm gì: menu **Cập nhật phiên bản → Bảo trì: chỉ xem** để tạm dừng đặt và huỷ. Chụp màn hình, ghi giờ xảy ra, gửi người phụ trách kỹ thuật. Xong nhớ bấm **Bảo trì: tắt**.

### 15.1. Email và link Meet

| Sự cố | Làm |
|---|---|
| Có người không nhận được email | Bảo tìm Thư rác. Rồi menu **Email → Kiểm tra gửi email**, nhập địa chỉ của họ, làm theo hướng dẫn trong hộp thoại |
| Nhiều người cùng không nhận được | Chạy menu 2, xem hạn mức email còn lại. Hết hạn mức thì hôm sau tự hết lỗi |
| Buổi chưa có link Meet | Link được tạo khoảng 5 phút sau khi đặt. Từ 22:00 đến 07:00 thì chờ tới sáng, trừ buổi sắp học. Cần gấp: menu **Công cụ kỹ thuật → Calendar: tạo sự kiện đang chờ ngay** |
| Thông báo lỗi Calendar | Gửi link Meet tay cho học viên và tutor trước, rồi chạy menu 2 |

### 15.2. Đăng nhập

| Sự cố | Làm |
|---|---|
| Nút Google không nhận đúng tài khoản | Mở cửa sổ ẩn danh, chỉ đăng nhập tài khoản admin |
| Nút Google báo hết hạn | Bấm lại nút Google, rồi bấm **Tiếp tục** trong 2 phút |
| Không vào được bằng Google | Xin link qua email. Không được nữa: mở Sheets, CONFIG đặt `ADMIN_LINK_LOGIN` là `TRUE`, chờ 1 phút, xin link lại |
| Nhận email "Có đăng nhập mới" mà không phải bạn | Bấm **Thoát mọi thiết bị** cho tài khoản admin, đổi mật khẩu Google ngay |

### 15.3. Dữ liệu

| Sự cố | Làm |
|---|---|
| Lỡ xoá hoặc đổi tên tab | Đổi lại đúng tên ngay, hoặc khôi phục bằng **Tệp → Nhật ký phiên bản** |
| Lỡ sửa sai nhiều ô | **Tệp → Nhật ký phiên bản**. Hệ thống còn có bản sao mỗi đêm trong thư mục Backup trên Drive |
| Chọn trong ô mà không thấy gì xảy ra | Đọc ô `admin_note` (hoặc `outcome` ở AVAILABILITY). Có chữ "Lỗi:" kèm lý do thì làm theo |
| Một ô gói vừa sửa tự về giá trị cũ | Đó là ô hệ thống. Muốn đổi hạn thì dùng `comp_days_admin` |
| Cần tìm buổi, nhật ký rất cũ | Menu **Lưu trữ → Lưu trữ: mở file** |
| Trang chậm | Menu **Công cụ kỹ thuật → Đo tốc độ**, chụp kết quả gửi kỹ thuật |

### 15.4. Thông báo khó và cách làm

| Thông báo | Nghĩa | Làm |
|---|---|---|
| Buổi kẹt chờ đổi tutor | Buổi chưa có ai dạy | Đổi tutor ngay. Đã qua giờ học thì chọn Vắng tutor |
| Bù cho gói đã hết hạn | Học viên đáng được bù nhưng gói hết hạn đã lâu | Đồng ý thì cộng ngày (mục 7.4), không bù thì xoá ô `comp_pending_days` |
| Chưa rút được ngày bù | Buổi không còn được bù, nhưng học viên đã đặt vào những ngày bù | Huỷ buổi đó, hoặc giữ ngày cho học viên bằng `comp_days_admin` |
| Gói quá số lượt | Học viên đã dùng nhiều buổi hơn gói, sau khi bạn đổi kết quả | Quyết giữ hay huỷ buổi thừa, nhắn học viên |
| Buổi nằm ngoài hạn gói | Hạn gói đổi, buổi đã đặt rơi ra ngoài | Huỷ buổi, hoặc cộng ngày |
| Còn lượt mà hết ngày | Gói còn buổi nhưng không còn ngày đặt | Cộng ngày nếu muốn |
| Dữ liệu sai luật | Hai học viên cùng một tutor cùng giờ | Mở dòng theo link, đổi tutor một buổi |
| Lỗi hệ thống | Lỗi không lường trước | Chụp email, gửi người phụ trách kỹ thuật |

### 15.5. Khi cần gọi kỹ thuật, gửi kèm

1. Ảnh chụp màn hình.
2. Giờ xảy ra.
3. Mã buổi (BK), mã học viên (S) hoặc mã tutor (T).
4. Bạn vừa bấm gì ngay trước đó.
5. Kết quả menu **2. Kiểm tra hệ thống**.
