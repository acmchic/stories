# Story CMS

Quản lý quy trình: truyện → blog → 3 reel (A/B/C) → Facebook Pages → view.
Viết truyện bằng **Claude Code** cài trên cùng máy (lệnh `claude`, đăng nhập bằng gói Claude), không cần API key.
Vẫn có thể dán tay khối nội dung (tab Dán thủ công).

```
cp .env.example .env   # đặt ADMIN_PASSWORD
npm install
npm run build && npm start   # http://localhost:4400
npm test
```

## Luồng

### Tự đọc link Facebook (mới)

Mở **Viết truyện mới → Từ link Facebook**, dán URL reel rồi bấm **Run**. Sonnet điều khiển `agent-browser` qua MCP giới hạn quyền: mở caption trước, chỉ đọc vài comment đầu nếu cần, tìm link truyện và theo Next tối đa 8 chương. Chỉ các trang browser thực sự đọc mới được dùng làm nguồn; nguồn thiếu được đánh dấu.

Worker tạo một truyện mới theo số chương và giới hạn từ, kèm **một kịch bản reel Part 1 dài 30 giây** và caption. Truyện được lưu nháp. Chưa tích hợp tạo/tải MP4 từ Muse/CapCut hoặc tự deploy production; vẫn dùng nút duyệt/đăng blog hiện có.

Cài **Node >=22.23.4**, Claude Code đã đăng nhập cho user chạy dịch vụ, và browser:

```sh
npm ci
npm run browser:install
# Linux: npx agent-browser install --with-deps (cần quyền cài thư viện hệ thống)
npm run build
```

Chạy hai tiến trình **cùng thư mục cms và cùng user**, cùng volume `cms/data`:

```sh
npm start
# Terminal/process thứ hai:
npm run worker
```

Trên server dùng systemd/PM2 để giữ cả hai tiến trình hoạt động và khởi động lại khi lỗi. Cần giữ `scripts/`, `src/lib/`, `node_modules/` trong bản deploy, không chỉ copy `dist/`. Có mẫu service trong `deploy/`; sửa đường dẫn và user trước khi dùng. Dữ liệu và kết quả nguồn nằm trong `data/`, cần backup, không phục vụ công khai.

Trang job cập nhật tiến độ mỗi 5 giây, cho xem nguồn đã đọc và chạy tiếp khi lỗi. Job chờ sẽ còn nguyên sau restart. Job bị gián đoạn được worker nhận lại sau khi heartbeat cũ hơn 2 phút; nguồn và output đã lưu được tái sử dụng, lưu truyện/reel cuối cùng nằm trong một transaction chống lưu trùng. Lỗi kiểm tra số chương/từ giữ output để sửa thủ công; bấm chạy tiếp sẽ viết lại từ nguồn đã giữ (có thể phát sinh usage Claude).

Browser chạy **phiên công khai riêng cho mỗi job**, không dùng cookie trình duyệt cá nhân. Nếu Facebook bắt đăng nhập/CAPTCHA: job hiển thị `Cần đăng nhập`/`Nguồn bị chặn`, không tự điền tài khoản hay vượt chặn. Có thể dán nội dung vào tab viết thủ công hoặc thử lại khi nguồn truy cập được. Giao diện đăng nhập browser từ xa chưa được tích hợp.

Agent không có Bash/Read/Edit và không được nhập form, đăng bài, upload, download, eval. Link và mọi nội dung web được xem là dữ liệu không tin cậy. Bridge giới hạn bước, HTTPS, host công khai và domain browser; khi deploy vẫn nên chặn network nội bộ/metadata cloud ở cấp container/firewall. `CLAUDE_BROWSER_MODEL` mặc định sonnet; model viết truyện theo lựa chọn trên form.

### Viết 3 bước, nhân vật và ảnh (mới)

Mỗi lần viết truyện (tay hoặc từ link) chạy 3 bước: **dàn ý** (tên, tuổi, ngoại hình cố định, mốc thời gian, beat từng Part, cài/đặt) → **viết theo dàn ý** (Part 1 600–900 từ, mở bằng đúng cảnh reel) → **biên tập** (chấm điểm, kiểm tra logic/thời gian/AdSense, tự sửa lỗi nhỏ). Kết quả hiện ở thẻ **Báo cáo biên tập** trong trang truyện; nút **Biên tập** chạy lại bước này cho truyện cũ.

Thẻ **Nhân vật & ảnh**: lấy danh sách nhân vật (truyện cũ chưa có thì bấm **Lấy nhân vật**), tạo ảnh nhân vật, bìa blog; mỗi reel có **Tạo khung hình + bìa** (khung hình đầu cho từng [SHOT] để đưa vào Seedance/Muse làm ảnh đầu, cộng bìa reel 9:16). Ảnh nhân vật được gửi kèm làm tham chiếu để mặt và quần áo giống nhau giữa các ảnh. Chọn nhà cung cấp trong `.env` (`IMAGE_PROVIDER`, `GEMINI_API_KEY` hoặc `OPENAI_API_KEY`/`OPENAI_BASE_URL`, `IMAGE_MODEL`). Không có key: CMS vẫn hiện prompt để copy sang Gemini/ChatGPT và có nút tải ảnh lên. Ảnh nằm ở `data/images`.

Khi đọc link Facebook, browser chụp 2 khung hình reel gốc; model vision (`VISION_MODEL`) chỉ tả phong cách bằng chữ (góc máy, ánh sáng, màu), rồi ảnh bị xoá. Ảnh gốc không bao giờ được dùng làm tham chiếu tạo ảnh/video, và mô tả không nhắc tới mặt người thật.

1. Admin mở **Viết truyện mới**, dán mô tả reel gốc / chapter 1, bấm Viết. Claude Code chạy nền (3–10 phút) rồi CMS tự lưu truyện Nháp + 3 reel cho Part 1. Trong trang truyện có nút **Viết reel** cho Part khác.
2. Admin đọc, sửa, bấm **Duyệt + đăng lên blog**. CMS tự gợi ý Page (và worker của Page) cho từng reel.
3. Worker đăng nhập bằng tên + PIN, mở **Việc của tôi**: Bắt đầu làm → Đã có video → dán link reel (Đã đăng) → nhập view sau 24 giờ.
4. CMS chấm reel Thắng / Bình thường / Trượt so với trung bình của Page. Reel thắng hiện ở **Bảng việc** để đặt Part 2.

Trạng thái reel: `todo` Chờ làm → `doing` Đang làm → `ready` Có video → `posted` Đã đăng → `done` Có kết quả.

Luật Page: một Page không nhận 2 reel của cùng một Part (3 biến thể → 3 Page khác nhau). Reel Part 2 ưu tiên Page đã chạy cùng biến thể ở Part 1, để chuỗi truyện nằm trên một Page.
"Đăng lại" tạo một dòng reel mới với video có sẵn để giao cho Page khác.

## Định dạng khối Claude

```
---
title: The Key Under the Mat
slug: the-key-under-the-mat
description: One or two sentence teaser.
genre: Family Drama
---
## Part 1: Part title
...
## Part 2: Part title
...
=== REEL A ===
part: 1
hook: First line spoken in the first 2 seconds.
cover_text: 3-5 WORDS ON COVER
caption: Facebook caption, no link.
prompt: Muse / CapCut prompt (may be a ``` block, many lines)
=== REEL B ===
...
=== REEL C ===
...
```

Khối chỉ có front matter `slug:` + các `=== REEL ===` sẽ thêm reel vào truyện đã có (vd: reel cho Part 2).

Dữ liệu cũ: bảng `posts` (nhật ký đăng bản trước) được chuyển sang `reels` một lần khi khởi động; bảng cũ vẫn giữ nguyên.
