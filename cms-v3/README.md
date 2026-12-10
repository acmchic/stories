# Drama Studio · CMS v3

Studio độc lập, **không thay thế hoặc sửa dữ liệu CMS cũ**. Mục tiêu: truyện gốc có payoff → Reel có hook mạnh nhưng đúng lời hứa → trang đọc khớp nội dung → đo số người đọc và doanh thu thật.

## Chạy ngay

```bash
# Từ repo root: tự cài dependencies và tìm Node phù hợp
./dev.sh v3
# http://127.0.0.1:4411
```

Hoặc:

```bash
cd cms-v3
npm ci
cp .env.example .env   # chỉ khi chưa có .env; không ghi đè cấu hình đang dùng
npm run doctor
npm start
```

- Node **≥22.23.4**, FFmpeg + ffprobe (`brew install ffmpeg`). Không cần bản FFmpeg có libass/drawtext: Sharp rasterize caption, FFmpeg ghép lớp ảnh.
- `yt-dlp` chỉ cần cho nhập link Reel (`brew install yt-dlp`). Không cần nếu dán truyện mẫu.
- **Codex**: dùng tài khoản ChatGPT đã đăng nhập (`codex login status`). Studio tự tìm CLI bundled trong ChatGPT trên macOS, hoặc `STUDIO_CODEX_BIN`. Không đọc cấu hình/rules dự án; sandbox read-only, không cho phép tool ở prompt. Hạn mức phụ thuộc tài khoản. CLI phải hỗ trợ các cờ `exec --ephemeral --ignore-user-config --ignore-rules --json`.
- Hoặc cấu hình Gemini/OpenAI/Claude/Grok API trong `.env`. Tên model có thể nhập trên form. Mức suy luận áp dụng cho Codex/OpenAI; provider khác dùng mặc định API.
- Cổng **4411** để không xung đột CMS production cũ trên 4410. Chạy local có thể mở bằng `http://127.0.0.1:4411` hoặc `http://localhost:4411`; nếu đổi cổng, dùng đúng cổng đang chạy. Basic Auth: username **`studio`**, mật khẩu `STUDIO_PASSWORD` trong `.env`.

## Luồng sử dụng

1. **Tạo dự án**: dán truyện mẫu/Part 1 (200–80.000 ký tự), hoặc nhập URL công khai `https://www.facebook.com/reel/123/`. Xác nhận quyền dùng nguồn. Học nhịp cảm xúc, không sao chép văn bản, chuỗi cảnh đặc trưng hoặc gương mặt.
2. Chọn **1–10 chương**, mục tiêu **350–2.800 từ/chương**; mỗi chương bị chặn nếu >3.000 từ. Trên màn hình tạo nhanh: 3 × 650 từ, 15s dọc, Seedance/CapCut, CTA Part 2 cho nguồn Reel (đổi trong **Tùy chọn sản xuất**). Chọn Reel 15/30/45/60s, 9:16/16:9, công cụ đích và bản dịch nếu cần.
3. Pipeline: phân tích → ba premise → chọn và khóa bible/outline → viết + biên tập từng chương → ba campaign A/B/C theo từng lần gọi riêng → kiểm duyệt. Có checkpoint sau từng chương/biến thể, không cần giữ tab mở. Nếu audit có lỗi chặn riêng của campaign, Studio sửa đúng biến thể tối đa một vòng rồi audit lại; không tự sửa truyện đã duyệt hoặc coi lỗi quyền sử dụng là lỗi có thể chữa bằng hook.
4. **Truyện**: đọc, sửa metadata và từng chương. Lưu thay đổi sẽ vô hiệu hóa campaign, duyệt, bản dịch và gỡ liên kết media cũ. Các file media cũ không bị xóa, để tránh mất tài sản.
5. **Hook & prompt**: A = bất công, B = bằng chứng, C = lựa chọn có cái giá. Có hook, caption ngắn, summary dài, narration, CTA, character sheet, 4 shot và prompt từng segment ≤15s. Mọi shot và landing promise cần câu trích thật trong Part 1. AI audit + duyệt người kiểm tra nghĩa, không chỉ trùng chữ.
6. **Ảnh & video**: tải bìa gốc và 4 ảnh cho từng biến thể; tải voiceover nếu có. Dựng animatic MP4 cục bộ, hoặc tạo ngoài bằng Seedance/Kling/Runway/CapCut rồi tải video hoàn chỉnh. Chỉ Gemini media có API nối sẵn; cần `GEMINI_API_KEY`. Tạo clip AI chỉ là clip đầu ≤15s, không giả vờ đã tạo toàn bộ Reel dài.
7. **Duyệt & đăng**: không có blocker audit, có bìa gốc và đủ 6 xác nhận thủ công mới được xuất bản. Tải `.md`, campaign `.json`, `.srt` bất kỳ lúc nào có nội dung. Không lấy bìa từ khung hình nguồn để vượt cổng duyệt. Nhãn hư cấu được thêm cố định vào description/caption, mọi shot animatic, clip AI và video tải lên; blog cũng có nhãn ngay trên trang đọc.
8. **Đo lường**: sau publish, ghi Page, biến thể, giờ dự kiến, link Reel và metrics thực. Studio gắn UTM và tính hold/completion/click/read-through/Page RPM/thu−chi sản xuất. Một truyện không có hai biến thể cùng Page. Đây là sổ phát hành thủ công, **không tự đăng Facebook** và không tự lấy analytics.

## Đọc Reel tự động

Studio lấy mô tả và thử lấy tối đa 20 bình luận công khai bằng `yt-dlp`. Link truyện có thể xuất hiện trong **mô tả hoặc bình luận**; Studio bỏ link mạng xã hội, chuẩn hóa link chuyển hướng Facebook và thử tối đa 3 ứng viên, ưu tiên **link bài truyện mẫu** bạn nhập. Không đăng nhập Facebook hay vượt hạn chế nguồn.

Phân tích hình ảnh bằng Codex/FFmpeg hoặc Gemini. Nếu không tải hoặc phân tích được video, Studio chỉ tiếp tục khi còn mô tả hoặc truyện đủ dùng; xem cảnh báo ở **Tổng quan**. Nếu thiếu cả hai, bổ sung link chính xác hoặc dán truyện mẫu. Không nhận diện lời thoại từ các khung hình; không dùng lại cảnh hay khuôn mặt từ Reel.

Ở **Hook & prompt**, dùng **Copy prompt 15s** + **Mở CapCut**, chọn chế độ có âm thanh nếu công cụ hỗ trợ. Bản mới có thoại ngắn mở hook trong 0–2s, lời thoại theo mốc và SRT trùng lời; voiceover chỉ là lựa chọn hậu kỳ. Nếu dự án cũ có prompt im lặng, bấm **Tạo lại 3 biến thể có thoại** (giữ truyện; gỡ liên kết media cũ khỏi campaign, không xóa file). Sau khi xác minh blog, nút **Copy comment có link blog** hiện cùng prompt.

## Tạo ảnh/video: đâu là tự động, đâu là thủ công?

| Tính năng | Trạng thái |
|---|---|
| Text bằng Codex / 4 API providers | Đã tích hợp |
| Đọc Reel bằng Codex (12 frame, **không nghe audio**) / Gemini vision | Đã tích hợp; Facebook có thể chặn |
| Ảnh bìa Gemini | Đã tích hợp; cần API key/hạn mức |
| Clip Gemini Omni Flash | Đã tích hợp theo REST docs hiện tại, ≤15s; chưa gọi API trả phí trong smoke test |
| Animatic từ 4 ảnh + caption + optional voiceover | Dựng MP4 thật trên máy, không phí API |
| Seedance / Kling / Runway / Luma | **Xuất prompt**, chưa có API adapter, không tự đăng nhập hoặc mua credits |
| ElevenLabs | Xuất narration; tạo voice ngoài, tải audio vào Studio |
| Facebook posting / Meta, GA4, AdSense analytics | Thủ công; chưa tích hợp OAuth/sync |

Animatic là **motion storyboard**, không phải phim AI có chuyển động diễn xuất. Cần kiểm tra mặt/tay/đạo cụ, quyền thương mại, nhạc/giọng và subtitle trên bản dựng cuối.

## Publish blog

Publish bị tắt khi `BLOG_DEPLOY_CMD` trống. Không tự đoán lệnh production hay ghi đè cấu hình CMS cũ.

```dotenv
BLOG_DIR=../blog
BLOG_ORIGIN=https://secret.gameofdrama.com
BLOG_DEPLOY_CMD=... # lệnh deploy thật của ĐÚNG dự án, chạy trong BLOG_DIR
```

Sau duyệt, tác vụ nền:

1. Ghi bìa gốc vào `blog/seed/images`, ghi truyện theo `## Part N: Title`.
2. Chạy `npm run seed`, `npm run build`, sau đó lệnh deploy do bạn cấu hình.
3. Nếu CTA là Part 1, xác minh Part 1; nếu mở Part 2, xác minh **cả Part 1 và Part 2**. HTTP phải thành công và canonical phải khớp chính xác trước khi ghi `published`.
4. Chỉ sau đó mới cấp link UTM/comment `View full story here (continue with Part 2): …` (hoặc `start with Part 1`).

Build/deploy lỗi không được đánh dấu thành công. Seed có thể đã được ghi khi deploy lỗi; sửa cấu hình rồi bấm lại. Build blog xử lý toàn bộ `seed/`, nên giữ nguồn seed của các truyện khác đầy đủ. Studio không tự mua domain, đăng ký AdSense hoặc chỉnh ad slots.

## Prompt Lab & nghiên cứu

- `/templates`: chỉnh 5 template, lưu localStorage **của trình duyệt**. Khi tạo dự án, bật dùng tùy chỉnh. Snapshot/templateVersion được lưu cùng dự án. Guardrails và kiểm tra cấu trúc không bị template override bỏ qua.
- `/tools`: bảng công cụ, cách dùng, mức tích hợp thật và link tài liệu chính thức.
- [Kế hoạch Reel → truyện → video](research/REEL-TO-STORY.md): lý do dùng v3, kết quả Reel mẫu, phương án tự động hóa và tiêu chí nghiệm thu.
- [Research playbook](research/PLAYBOOK.md): workflow, thử nghiệm, công thức funnel và các giả định chính sách đã đính chính. Không lấy số RPM/giá hoặc lời hứa viral không kiểm chứng làm mặc định.

## Dữ liệu, an toàn và phục hồi

- Mặc định `cms-v3/data/<uuid>/job.json` + media, override bằng đường dẫn tuyệt đối `STUDIO_DATA_DIR`. File job ghi atomic, serialize để tránh race. Không dùng SQLite/worker CMS cũ.
- `.env`, `data/`, `node_modules/` và screenshot kiểm thử **không vào Git**. Nguồn truyện và prompt được gửi đến provider bạn chọn. Bản dịch tăng số lần gọi model.
- Bản đang chạy nếu server tắt sẽ thành lỗi khi khởi động lại. Bấm **Tiếp tục từ checkpoint** cho dự án định dạng mới; nội dung đã lưu không viết lại. Tác vụ đang chạy chưa có cancel; giới hạn hai tác vụ.
- Dự án CMS-v3 cũ vẫn đọc được, nhưng cần tạo lại campaign bám truyện và thay bìa nguồn trước khi publish. Không tự rewrite truyện cũ.
- File upload kiểm tra chữ ký định dạng, ffprobe, dung lượng, thời lượng; chỉ nhận ảnh JPEG/PNG/WebP, audio MP3/WAV/M4A, video MP4/MOV có container hỗ trợ. Studio transcode, không phục vụ file tùy ý. Media lớn dùng streaming và HTTP Range.
- Server chỉ bind `127.0.0.1`. Khi dùng HTTPS proxy, **bắt buộc** `STUDIO_PASSWORD` mạnh và `STUDIO_ORIGIN` đúng URL ngoài. Dùng HTTPS, không mở port trực tiếp. POST có kiểm tra Origin; CSP, no-sniff và X-Frame-Options được bật. Không phải ứng dụng multi-tenant.
- Chương truyện không nhận HTML hoặc Markdown link để tránh nhúng nội dung tùy ý khi build blog. File hỏng khi khởi động được bỏ qua, không khiến cả Studio dừng.
- Sao lưu: dừng Studio, sao chép **toàn bộ `data/` + `.env`** vào nơi an toàn. Khôi phục nguyên thư mục rồi chạy `npm run doctor`. Không xóa checkpoint khi model lỗi.

## Kiểm thử

```bash
npm run check
npm test                 # unit + HTTP + upload/transcode + MP4 thật + auth + gates + distribution
npm run test:browser     # Playwright: desktop + 390/768/1024px, tabs, forms, no overflow/JS errors
npm run doctor           # chẩn đoán công cụ và cấu hình, không in API keys
```

Browser test dùng Google Chrome trên macOS. Máy khác: `npx playwright install chromium`, hoặc `PLAYWRIGHT_CHROME_PATH=/path/to/chrome npm run test:browser`. Screenshot ở `test-results/` (gitignored). Lần smoke test Codex thật có truyện và campaign tại `test-results/real-smoke/`. Test dùng thư mục tạm, không chỉnh `data/`, không deploy production, không gọi API tính phí.

**Không có bảo đảm viral, được AdSense chấp thuận hay có doanh thu.** Tạo và phân phối nội dung gốc, landing đúng lời hứa và traffic thật là nền tảng; kết quả phải đo bằng dữ liệu thực.
