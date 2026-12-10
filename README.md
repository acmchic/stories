# Stories: blog + CMS

- `cms-v3/`: Drama Studio độc lập — truyện mẫu → truyện gốc → 3 hook/storyboard → media → duyệt/đăng → đo chuyển đổi. Chạy `./dev.sh v3`, mở http://127.0.0.1:4411. Xem [hướng dẫn Studio](cms-v3/README.md).
- `cms/`: CMS web (Astro server, không DB). Prod: chạy nền trên Mac, mở qua Cloudflare Tunnel tại https://cms.teebravo.com
- `stories/<id>/`: mỗi truyện một thư mục (nguồn đã đọc, `source.md`, `story.md`, `reel-prompt.md`). Không nằm trong git.
- `scripts/fetch-source.sh`: tải reel (yt-dlp), cắt lưới khung hình (ffmpeg), chép lời thoại (mlx-whisper)

>>>>>>> Stashed changes
>>>>>>>
>>>>>>
>>>>>
>>>>
>>>
>>

Cần Node >= 22.23.4 (`brew install node@22`), `brew install yt-dlp ffmpeg`, và mlx-whisper (một lần):

```bash
python3 -m venv ~/.venvs/mlx-whisper && ~/.venvs/mlx-whisper/bin/pip install mlx-whisper
```

 Script tự tìm Node đúng bản, kể cả khi ServBay đứng trước trong PATH.

## Chạy trên máy

```bash
./dev.sh          # cả 3 CMS + blog
./dev.sh blog     # chỉ blog (4321)
./dev.sh cms      # chỉ CMS v1 (4400), alias: v1
./dev.sh v2       # chỉ CMS v2 / Reelroom (4500), alias: cms-v2
./dev.sh v3       # chỉ CMS v3 / Drama Studio (4411), alias: cms-v3, studio
```

Khi chạy `./dev.sh`, mở:

- CMS v1: http://localhost:4400
- CMS v2 (Reelroom): http://localhost:4500
- CMS v3 (Drama Studio): http://127.0.0.1:4411
- Blog: http://localhost:4321

Đổi cổng bằng `CMS_PORT`, `CMS_V2_PORT`, `CMS_V3_PORT`, `BLOG_PORT`, ví dụ:
`CMS_V2_PORT=4502 CMS_V3_PORT=4412 ./dev.sh`.
Script bỏ qua cổng đang bận; Ctrl+C chỉ dừng các tiến trình vừa khởi động.
CMS v2 dùng Python >= 3.10 (ưu tiên `cms-v2/.venv/bin/python`) và tự build giao diện mỗi lần chạy;
để cài công cụ phân tích video lần đầu, xem `cms-v2/setup.sh`.
CMS v3 tự tạo `.env` từ mẫu nếu chưa có; `CMS_V3_PORT` của script được ưu tiên hơn `PORT` trong file này.

Lần đầu: đặt `ADMIN_PASSWORD` trong `cms/.env` (script tạo file từ mẫu nếu chưa có).

## Deploy production

```bash
./deploy.sh           # CMS + blog
./deploy.sh blog      # chỉ blog
./deploy.sh cms       # chỉ CMS
./deploy.sh status    # xem dịch vụ / mã HTTP
./deploy.sh stop      # dừng CMS, worker, tunnel
```

Cần trước (một lần):

1. Domain `teebravo.com` nằm trong tài khoản Cloudflare của bạn.
2. Lần chạy đầu, script mở trình duyệt để đăng nhập Cloudflare 2 lần: `wrangler login` (deploy blog) và `cloudflared tunnel login` (chọn zone teebravo.com). Tự `brew install cloudflared` nếu chưa có.
3. `ADMIN_PASSWORD` mạnh (>= 12 ký tự) vì CMS mở ra Internet. Email liên hệ cho blog: script hỏi và lưu vào `blog/.env` của bản prod.

Bản prod chạy ở `~/stories-prod`, tách khỏi repo dev. Lần deploy đầu copy cả `stories/` và `.env`; các lần sau chỉ cập nhật code, không đụng `stories/`, `.env` và truyện đã đăng. Truyện duyệt trên CMS prod tự build và đẩy blog lên Cloudflare.
Dịch vụ chạy bằng launchd (`~/Library/LaunchAgents/com.teebravo.stories.*`), tự bật lại khi lỗi hoặc khởi động lại máy. Log: `~/Library/Logs/stories/`. Mac phải bật và không ngủ thì CMS mới truy cập được (blog vẫn chạy trên Cloudflare).

Đổi domain/thư mục: copy `deploy.env.example` thành `deploy.env`.
