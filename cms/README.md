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
