# Quy trình kỹ thuật AROFINE

Áp dụng cho thay đổi website, checkout, backend và admin. Quy trình này được viết riêng cho dự án sau khi đọc các phần lập kế hoạch, triển khai, review và bảo mật của ClaudeKit Engineer; không sao chép bộ vận hành Claude Code.

## Hiểu việc trước khi sửa

Đọc yêu cầu hiện tại cùng các quyết định đã chốt trong PRODUCT.md và DESIGN.md. Kiểm tra git diff và các file liên quan để giữ công việc đang có. Ghi rõ kết quả khách sẽ thấy, tiêu chí hoàn thành, phần không thuộc lần sửa và các điểm ảnh hưởng. Dùng thông tin đã có; chỉ hỏi khi thiếu dữ kiện thật sự làm thay đổi quyết định.

Với sửa nhỏ, một đoạn định hướng và danh sách file là đủ. Với tính năng nhiều bước, lưu kế hoạch trong `plans/` hoặc tài liệu tính năng hiện hành, nêu phụ thuộc và cách kiểm chứng. Không tạo kế hoạch trùng cho cùng một việc.

## Triển khai đúng nền tảng hiện có

- Storefront: HTML/CSS/JavaScript hiện hành; các slot nội dung nối CMS. Mobile trước, desktop sau. Không scaffold lại ứng dụng cho một thay đổi cục bộ.
- Backend: Worker ESM, D1 và R2. Giữ hợp đồng API/schema; thay đổi có chủ đích phải mô tả tác động và đường chuyển dữ liệu.
- Website khách công khai. Admin, API admin, nháp và dữ liệu đơn yêu cầu quyền phù hợp phía server. Không dùng việc giấu liên kết thay cho phân quyền.
- Giá và tổng tiền tính từ dữ liệu máy chủ. Không nhận giá do client gửi làm giá thanh toán. Việc mở Messenger chưa chứng minh khách đã gửi hoặc quán đã nhận đơn.
- Giữ dữ liệu CMS/menu do chủ quán quản lý. Khi cần đổi một trường đã được yêu cầu, cập nhật đúng trường đó và giữ nháp không liên quan.

Chọn cách sửa đơn giản, khớp cấu trúc hiện có và có thể đọc lại. Sửa nguyên nhân quan sát được; tránh thêm thư viện, agent, cấu hình hay dịch vụ cho nhu cầu chưa có.

## Hai lượt review

Lượt đầu đối chiếu yêu cầu: đủ hành vi cần làm, không bỏ sót và không thêm việc ngoài phạm vi. Lượt sau rà đường ảnh hưởng: caller, trạng thái lỗi/rỗng/tải, dữ liệu dài, khả năng truy cập, đồng thời và quyền dữ liệu nếu phần đó bị tác động. Khi phát hiện lỗi thuộc phạm vi được giao, sửa và kiểm chứng tiếp; không tự dừng ở một báo cáo lỗi có thể xử lý.

Với thay đổi xác thực, dữ liệu hay giao dịch, kiểm tra khả năng giả mạo danh tính, sửa dữ liệu, lộ thông tin, lạm dụng tài nguyên và tăng quyền. Không chạy một cuộc audit rộng chỉ vì vừa sửa chữ hoặc CSS. Không đưa giá trị bí mật hoặc dữ liệu khách vào log, tài liệu hay ảnh chụp.

## Bằng chứng hoàn thành

Với code thay đổi, chạy các kiểm tra repository yêu cầu: `npm run check`, `npm test`, `npm run build`, và kiểm tra bổ sung phù hợp với phần sửa. Không thêm test chỉ chép lại implementation. Chỉ lặp lại kiểm tra khi có thay đổi mới, lỗi hoặc lo ngại chưa giải quyết.

Với UI, ưu tiên nhìn và thao tác ở 320/360/390/430 CSS px qua công cụ được phép: tên món dài, giá, nút chạm, dialog cuộn, bàn phím và safe area. Ghi riêng những kích thước/thiết bị đã thật sự kiểm tra. HTTP 200, parse CSS và test backend không chứng minh bố cục mobile đạt.

Với phát hành, giữ audience public và admin riêng, dùng quy trình Sites hiện hành, lưu SHA/version/deployment. Sau thay đổi có ảnh hưởng dữ liệu hiển thị, đối chiếu CMS/menu trước-sau và kiểm tra quyền truy cập liên quan. Không cài browser khác hoặc đổi đường truy cập để vượt lỗi preview hay đăng nhập.

Handoff ngắn: kết quả, file hoặc URL, kiểm tra đã đạt và phần chưa xác minh. Không nói “đã kiểm tra mobile” nếu chỉ xem desktop.

## Mẫu ghi việc

```text
Kết quả cần đạt:
Tiêu chí hoàn thành:
File/hợp đồng bị tác động:
Giới hạn phạm vi:
Cách sửa:
Bằng chứng xác minh:
Phần còn chưa xác minh:
```
