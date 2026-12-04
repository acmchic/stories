# Velvet Tales: blog truyện drama (Astro 7)

Blog tĩnh, tối ưu mobile, mỗi truyện chia nhiều part, mỗi part là một trang riêng:
`/stories/<ten-truyen>/part-1/`, `/stories/<ten-truyen>/part-2/`, ...

## Chạy trên máy

Cần Node.js 22.23.4 trở lên (`node -v` để kiểm tra; cài bản mới bằng `brew install node` hoặc từ nodejs.org).

```bash
npm install
npm run dev        # mở http://localhost:4321
```

Xem trên điện thoại cùng mạng Wi-Fi: `npm run dev -- --host` rồi mở địa chỉ "Network" mà lệnh in ra.

## Thêm truyện mới

1. Tạo file `seed/<ten-truyen>.md` (xem 3 file mẫu). Mỗi part bắt đầu bằng dòng `## Part N: Tiêu đề`.
2. Chạy `npm run seed`. Script sẽ:
   - tách truyện thành từng trang part trong `src/content/parts/`
   - cảnh báo part nào vượt 2000 từ
   - tạo ảnh thumbnail tạm (bỏ qua nếu đã có). Muốn dùng ảnh thật: thêm `cover: "covers/anh.jpg"` vào đầu file seed (đường dẫn tính từ thư mục `seed/`).
   - chèn sẵn chỗ quảng cáo trong bài (sau đoạn 3, rồi mỗi 6 đoạn, tối đa 3 chỗ)
3. `npm run dev` để xem, `npm run build` để xuất site tĩnh ra `dist/`.

`npm run seed:covers` tạo lại toàn bộ ảnh thumbnail.

## Quảng cáo AdSense

Tạo file `.env`:

```
PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
PUBLIC_ADSENSE_SLOT=1234567890
SITE_URL=https://ten-mien-cua-ban.com
```

Khi chưa có mã, các ô quảng cáo hiện khung xám "Advertisement" để xem bố cục.
Mỗi ô đã giữ sẵn chiều cao 280px nên khi quảng cáo tải xong, chữ không bị đẩy (CLS = 0).
Script quảng cáo chỉ tải sau khi trang hiện xong, nên không làm chậm tốc độ hiển thị chữ.

## Cấu trúc

- `seed/` truyện gốc, mỗi file một truyện (định dạng pipeline AI nên xuất ra)
- `scripts/seed.mjs` chuyển seed thành trang; `scripts/cover.mjs` tạo ảnh thumbnail
- `src/pages/stories/[story]/[part].astro` trang đọc từng part
- `src/layouts/Base.astro` SEO (canonical, Open Graph cho Facebook, JSON-LD), script quảng cáo
- `src/styles/global.css` giao diện, chế độ tối tự động
- `src/config.ts` tên site, mã AdSense
