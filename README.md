# Stories: blog + CMS

- `blog/`: blog truyện tĩnh (Astro). Prod: Cloudflare Workers tại https://story.teebravo.com
- `cms-v3/`: Drama Studio độc lập — truyện mẫu → truyện gốc → 3 hook/storyboard → media → duyệt/đăng → đo chuyển đổi. Chạy `./dev.sh v3`, mở http://127.0.0.1:4411. Xem [hướng dẫn Studio](cms-v3/README.md).
- `cms/`: CMS (Astro server + SQLite). Prod: chạy nền trên Mac, mở qua Cloudflare Tunnel tại https://cms.teebravo.com

Cần Node >= 22.23.4 (`brew install node@22`). Script tự tìm Node đúng bản, kể cả khi ServBay đứng trước trong PATH.

## Chạy trên máy

```bash
./dev.sh          # CMS http://localhost:4400 + blog http://localhost:4321 (+ worker nếu có)
./dev.sh blog     # chỉ blog
./dev.sh cms      # chỉ CMS
```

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

Bản prod chạy ở `~/stories-prod`, tách khỏi repo dev. Lần deploy đầu copy cả dữ liệu CMS (`cms/data`) và `.env`; các lần sau chỉ cập nhật code, không đụng dữ liệu, `.env` và truyện đã đăng. Truyện duyệt trên CMS prod tự build và đẩy blog lên Cloudflare.
Dịch vụ chạy bằng launchd (`~/Library/LaunchAgents/com.teebravo.stories.*`), tự bật lại khi lỗi hoặc khởi động lại máy. Log: `~/Library/Logs/stories/`. Mac phải bật và không ngủ thì CMS mới truy cập được (blog vẫn chạy trên Cloudflare).

Đổi domain/thư mục: copy `deploy.env.example` thành `deploy.env`.
