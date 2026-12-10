# ClaudeKit đã cài trong AROFINE

Ngày cài: 08/12/2026. Chủ dự án đã xác nhận mua license và được cấp hai repo private. Đã cài toàn bộ skill ở thư mục chính thức `claude/skills/`: **88 Engineer + 103 Marketing = 191 skill**. Hai workflow AROFINE viết riêng trước đây vẫn giữ để nối các skill gốc với bối cảnh thương hiệu và website.

## Những gì đã cài

| Bộ | Commit được ghim | Skill | File nguồn trong `claude/` đã xác minh |
|---|---|---:|---:|
| Engineer | `ed8a1fa7a9dbc7135311fdd334c762dbe63e2c91` | 88 | 1.562 |
| Marketing | `11c5eb055e7b0e6061bbaccfd0a468a8dac73c0c` | 103 | 1.672 |

Bản gốc nằm trong `.local/claudekit/engineer/` và `.local/claudekit/marketing/`, giữ thư mục `claude/`, script, references, template, dữ liệu, ảnh/font và tài nguyên đi kèm, cùng README/LICENSE/guide. Git xác nhận đúng commit và kiểm tra hash nội dung của **3.234 file nguồn**. Không coi việc cài file là đã đọc sâu mọi skill.

Mỗi skill có điểm vào riêng ở `.agents/skills/ck-engineer-*/SKILL.md` hoặc `.agents/skills/ck-marketing-*/SKILL.md`. Điểm vào chứa toàn bộ nội dung skill gốc, chỉ đổi tên frontmatter để tránh đụng tên và thêm ghi chú đường dẫn/cách áp dụng trong môi trường này. File gốc trong checkout vẫn giữ byte nguyên bản. Các tham chiếu tương đối và script được đọc từ thư mục nguồn nêu trong ghi chú cài đặt; đường dẫn `.claude/` trong ví dụ upstream tương ứng với `claude/` của checkout được bảo toàn.

## Cách dùng

Tra [danh mục skill](CLAUDEKIT-SKILLS.md), đọc SKILL.md phù hợp và các references cần cho nhiệm vụ. AGENTS.md đã nối quy trình này vào dự án. Không cần nhắc lại hai repo ở các lần làm tiếp theo trong cùng dự án.

Ví dụ: `ck-engineer-cook`, `ck-engineer-ck-code-review`, `ck-engineer-web-testing`; `ck-marketing-brand`, `ck-marketing-marketing-planning`, `ck-marketing-copywriting`, `ck-marketing-seo`, `ck-marketing-analytics`. Tên trong thư mục là tên cục bộ dùng để tìm và đọc; không giả định các lệnh slash của Claude Code được đăng ký trong Codex.

Yêu cầu người dùng và hướng dẫn môi trường vẫn áp dụng: mobile trước; bảng màu A; thế mạnh cold brew; ảnh có nguồn; trang khách công khai và quản trị riêng. Các workflow upstream không tự cấp quyền đăng bài, nhắn tin, chi tiền, dùng nhiều agent, thay browser hoặc tạo thêm bước xin duyệt cho việc đã được cho phép.

## Phạm vi vận hành

Đây là cài skill vào dự án, không phải cài Claude Code CLI toàn máy. Không chạy installer/hook của upstream, không tự cài mọi dependency của mọi script, không bật server/dashboard chạy nền và không yêu cầu khóa dịch vụ. Node, Python và Git hiện có; những skill dùng công cụ/gói hoặc API bên ngoài cần kiểm tra dependency và cấu hình đúng khi thực sự được dùng. Vì vậy không tuyên bố cả 191 tích hợp dịch vụ đã chạy thử.

File bộ skill và bản gốc được giữ cục bộ, gitignored để không đưa mã được cấp phép vào Git của website hoặc bản build công khai. Repository của AROFINE lưu script khôi phục, danh mục và manifest phiên bản/hash, không công khai bộ skill riêng tư.

## Kiểm tra và khôi phục

```bash
node scripts/install-claudekit-skills.mjs --verify
```

Lệnh kiểm tra hash file nguồn và toàn bộ điểm vào đã cài, không chạy script upstream hoặc gọi dịch vụ ngoài. Đã thực hiện thành công sau cài.

Ở checkout mới chưa có file bị ignore, dùng quyền đọc GitHub đã được cấp của chủ quán:

```bash
node scripts/install-claudekit-skills.mjs
```

Installer lấy đúng hai remote được cho phép và commit ghim trong `data/claudekit-sources.lock.json`, giữ nguyên checkout có chỉnh sửa bằng cách dừng trước khi ghi đè. Ghi `data/claudekit-installed.lock.json` sau khi xác minh. Không cần token viết vào source hay cấu hình client.

## Lịch sử và nguồn

Lần đầu chỉ đọc README/LICENSE, bốn module kỹ thuật và năm module marketing, rồi viết hai workflow tóm lược. Sau khi chủ quán xác nhận license, lần này đã tải và cài đầy đủ các skill gốc; trạng thái “chưa cài skill gốc” trước đó đã được thay thế.

Nguồn: [Engineer](https://github.com/claudekit/claudekit-engineer), [Marketing](https://github.com/claudekit/claudekit-marketing). Nguồn/ref/blob SHA và phạm vi đã đọc được lưu trong source lock; danh sách skill thực tế và hash điểm vào nằm trong installed lock.
