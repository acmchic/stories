# Story CMS

Web để làm truyện từ một reel viral: **đọc nguồn → bạn duyệt → viết → đăng blog → prompt reel**.
Claude Code trên máy này (lệnh `claude`, đăng nhập bằng gói Claude) làm mọi bước, không cần API key.

```
cp .env.example .env   # đặt ADMIN_PASSWORD
npm install
npm run dev            # http://localhost:4400  (hoặc ./dev.sh ở thư mục gốc)
npm test
```

## Luồng

1. **Truyện mới** (trang chủ): dán link reel, link chương 1 (tuỳ chọn), hoặc tải video reel lên khi Facebook chặn tải.
2. **Đọc nguồn** (nền): `scripts/fetch-source.sh` tải reel bằng yt-dlp (thử công khai trước, rồi cookie Chrome trên Mac), cắt ~1 khung hình/2 giây thành lưới ảnh, mlx-whisper chép lời thoại, xoá video. Link chương được đọc tiếp theo nút Next (tối đa 20 chương). Claude xem lưới ảnh + lời thoại + caption + chương 1 rồi viết `source.md`; phần suy ra được ghi “(inferred)”. Không có nguồn thì dừng, không bao giờ bịa truyện.
3. **Bạn duyệt `source.md`**: sửa chỗ sai, bấm *Duyệt nguồn + viết truyện*.
4. **Viết** (nền, 3 lượt Claude): dàn ý → viết → biên tập tự sửa lỗi nhỏ. Từ 2 chương nguồn trở lên: Part N bám chương N (đổi tên, bối cảnh, câu chữ). Kết quả: `story.md`, `reel-prompt.md` (hook, comment kèm link Part 1, caption, prompt Seedance six-beat), báo cáo biên tập.
5. **Duyệt + đăng blog**: ghi `blog/seed/<slug>.md`, seed; bản live thì build và chạy `BLOG_DEPLOY_CMD`.
6. **Reel**: copy hook / comment / caption / prompt dán vào CapCut. *Viết lại prompt video* nếu tự kiểm còn lỗi.

Luật viết truyện và prompt nằm ở `src/lib/prompts.ts`; kiểm tra tự động ở `src/lib/story.ts`.

## Dữ liệu

`../stories/<id>/` (đổi bằng `STORIES_DIR`): `job.json` (cài đặt + trạng thái), `source/` (lưới ảnh, lời thoại, caption, chương, log), `source.md`, `story.md`, `reel-prompt.md`, `outline.json`, `review.json`.
Các bước chạy trong tiến trình CMS; khởi động lại khi đang chạy thì truyện hiện *Lỗi* với nút *Chạy lại*.

Bản cũ (SQLite, worker/PIN, Pages & báo cáo, ảnh Gemini, agent-browser) ở git tag `cms-v1-sqlite`; 4 truyện cũ đã chuyển sang `stories/old-*`. `cms/data/` không còn dùng.
