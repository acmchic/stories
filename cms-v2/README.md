# Reelroom — CMS v2

CMS độc lập: **dán URL Facebook Reel → tự tải/phân tích → tự đọc mô tả và truyện dẫn link → tự chọn cảnh/soạn prompt → duyệt một lần → tạo video 15 giây**. Không import hoặc sửa logic `../cms`.

## Chạy

```sh
cd /Users/ac/workspace/videoStories/cms-v2
./start.sh
```

Mở http://localhost:4500. Chỉ phục vụ localhost, dành cho một người dùng trên máy; chưa có đăng nhập hay cấu hình hosting công khai.

Máy mới cần Python 3.10+, Node 20.19+ hoặc 22.12+, npm, FFmpeg/FFprobe và yt-dlp:

```sh
brew install ffmpeg yt-dlp
./setup.sh
./start.sh
```

`setup.sh` tạo `.venv/` riêng và cài rea-video. Khi sửa frontend: `npm run build`, reload trang. Khi sửa Python: khởi động lại server. `start.sh` chỉ build nếu chưa có `dist/`.

## Luồng tự động

1. **Dự án mới**: chỉ bắt buộc link Reel. Tên dự án và link bài truyện bổ sung đều tùy chọn. URL được gửi là hệ thống tự chạy ngay, không cần bấm phân tích thêm lần nữa. Upload video cũng tự khởi động phân tích sau khi nhận file.
2. **Tải và tách cảnh**: yt-dlp tải video và metadata/bình luận công khai nếu lấy được; FFprobe kiểm tra; rea-video tách cảnh, lấy ảnh, OCR và tách âm thanh.
3. **Lấy văn bản nguồn**: dùng mô tả Reel, tìm URL bài truyện trong mô tả/bình luận/HTML công khai, đọc tối đa ba trang dẫn link. Lọc thân bài, bỏ script, quảng cáo và các đề xuất truyện khác. Lưu riêng từng nguồn với URL và nội dung để đối chiếu.
4. **AI tự đọc**: đọc văn bản cùng tối đa 12 bảng khung hình; tự điền tóm tắt, nhân vật, bối cảnh, mâu thuẫn, cảnh mở đầu, điểm chưa rõ; đối chiếu bài truyện với mô tả và ảnh. Tự chọn cảnh mở, mô tả cảnh, chuẩn bị prompt 15 giây, hook và caption.
5. **Bạn duyệt bản kết quả**: màn hình chính là nội dung đã soạn, không phải biểu mẫu rỗng. Chỉnh sửa và đổi cảnh nằm trong phần tùy chọn. Không cần tự điền các trường hay tick từng cảnh khi AI đã đọc cảnh được chọn. Bấm **Duyệt nguồn & dùng prompt** là có gói sản xuất chính thức ngay.
6. **Tạo video**: sau khi có FAL_KEY, chọn độ phân giải, kiểm tra prompt và xác nhận sử dụng số dư để gửi một yêu cầu tạo video. Video không được tạo trước khi duyệt nguồn.

Facebook có thể không trả bình luận hoặc chặn nguồn. Khi không lấy được bài truyện, hệ thống vẫn dùng mô tả Reel và ghi rõ thiếu nguồn; có thể dán một link truyện bổ sung để đọc lại, không cần chép nội dung hay điền biểu mẫu. Nếu bộ đọc AI mất kết nối/hết hạn mức, nguồn vẫn được lưu và có nút Đọc lại; hệ thống không bịa nội dung để lấp chỗ trống.

Mô tả bài đăng được dùng như nguồn truyện, kể cả các chi tiết không xuất hiện trong 25 giây video. AI được yêu cầu ghi rõ phần dựa trên văn bản và phần nhìn thấy trong ảnh; không gán lời thoại từ khẩu hình. Bài dẫn link có thể là chương tiếp nối; nguồn lệch nhân vật/tình tiết được cảnh báo, không tự trộn hai truyện. Chưa có chép lời audio.

## Bộ đọc AI: không bắt buộc API key riêng

Mở **Cấu hình API → Bộ đọc**:

- **Tự động (mặc định)**: nếu có API key đọc nguồn thì dùng API; nếu không thì dùng Codex CLI đã đăng nhập trên máy.
- **Codex trên máy**: dùng tài khoản CLI hiện có, không yêu cầu thêm key. Cần cài Codex CLI, `codex login`, còn hạn mức và kết nối mạng. Mô tả, truyện và ảnh được gửi đến dịch vụ Codex qua CLI, không phải model chạy offline.
- **API thị giác riêng**: Base URL tương thích OpenAI Chat Completions, API key và model hỗ trợ ảnh/JSON.

Codex được gọi non-interactive, ephemeral, JSON schema, sandbox read-only, trong thư mục tạm không có hướng dẫn dự án; bỏ config người dùng cho lần inference và tắt shell, browser, computer use, apps, hooks, skill search và web search. Chỉ nguồn đã lấy cùng ảnh được gửi vào prompt. Không dùng phiên chat đang mở để suy luận.

Hướng dẫn Codex: https://developers.openai.com/codex/noninteractive

## Tạo video

Adapter: fal.ai → `wan/v2.6/text-to-video`, 15 giây, 9:16, 720p/1080p.

- API key: https://fal.ai/dashboard/keys
- Model/schema/giá: https://fal.ai/models/wan/v2.6/text-to-video/api
- Queue: https://fal.ai/docs/documentation/model-apis/inference/queue

Chỉ gửi prompt văn bản sang model video; chưa gửi ảnh nhân vật hoặc video tham chiếu nên không bảo đảm giống mặt/chuyển động gốc. Cần kiểm tra thành phẩm. Hook, caption và comment là văn bản đi kèm, chưa tự chèn lên hình.

Không hard-code báo giá. Mỗi yêu cầu tạo video có xác nhận dùng số dư. Request ID và URL trạng thái được lưu để kiểm tra lại cùng yêu cầu; không tự submit lại khi lỗi mạng. Nếu POST chưa rõ kết quả, kiểm tra lịch sử fal trước khi chủ động gửi lại để tránh tính phí trùng. Không thể bảo đảm exactly-once nếu mạng đứt trước khi nhận request ID.

URL thành phẩm của provider có thể hết hạn; tải video sau khi duyệt. Chưa tự lưu video thành phẩm về ổ đĩa. Chưa có FAL_KEY nên kiểm thử tạo video dùng mock, không gọi tạo video có tính phí thật.

## Chỉnh sửa và duyệt

Thay đổi nội dung nguồn/mô tả cảnh/cảnh được chọn sẽ hủy duyệt và prompt cũ; duyệt lại sẽ soạn prompt từ bản chỉnh sửa hoặc có thể bấm Đọc lại để AI soạn mới. Chỉ đổi hook/link blog sẽ cập nhật gói đăng bài và giữ nguyên bản đọc/prompt. Không nhầm link bài truyện nguồn với link blog của chính bạn: hai trường riêng biệt.

Bản nháp prompt có thể xem trước ở tab Sản xuất Reel; nút tạo video chỉ hoạt động sau khi bạn duyệt. Chưa có API video vẫn sao chép prompt sang công cụ khác được.

## Dữ liệu và bảo mật cục bộ

- `data/studio.sqlite`: dự án, văn bản nguồn, bản đọc, phân cảnh, bản nháp/đã duyệt, trạng thái tác vụ, prompt/request video.
- `data/projects/<id>/source.mp4`: video nguồn.
- `data/projects/<id>/analysis/`: gói rea-video gốc, báo cáo, ảnh và âm thanh.
- `data/projects/<id>/worker.log`: nhật ký tải/phân tích.
- `data/settings.json`: cấu hình và API key, quyền `0600`, nằm trong gitignore, không trả key về frontend. File không được mã hóa; bảo vệ tài khoản/ổ đĩa máy.

Xuất JSON gồm các nguồn gốc, bản đọc và prompt nhưng không có API key. Chỉ lắng nghe 127.0.0.1, kiểm tra Origin/Host, ngăn path traversal, chặn URL nguồn nội bộ và kiểm tra redirect khi tải bài. Báo cáo HTML native được phục vụ với CSP sandbox.

Worker chạy tối đa hai dự án. Giữ server chạy đến khi hoàn tất. Khi khởi động lại, tác vụ đang chạy được đánh dấu gián đoạn; yêu cầu video tính phí không tự gửi mới. Đọc nguồn có timeout 10 phút, phân tích tối đa 30 phút.

Biến môi trường tùy chọn: `OPENAI_BASE_URL`, `OPENAI_MODEL`, `OPENAI_API_KEY`, `FAL_KEY`, `REA_VIDEO_BIN`, `CMS_V2_DATA_DIR`, `PORT`. Cấu hình lưu trong UI có ưu tiên hơn env. `.env.example` chỉ là tài liệu mẫu, app không tự nạp `.env`.

## Phạm vi

Đã có: intake một URL, tải video/metadata, phân tích nền, tự lấy bài dẫn link, tự đọc và chọn cảnh, nguồn và bằng chứng đối chiếu, duyệt một lần, prompt/hook/caption/comment, video adapter/polling, báo cáo/audio/export, desktop/mobile.

Để sau: viết truyện mới nhiều phần, ảnh bìa, đăng blog/Facebook, tìm nguồn hot, tạo ảnh nhân vật, reference-to-video, lip sync/giọng, chèn chữ trên video tự động và thư viện nhiều bản render. Nhận diện AI/quay thật hay nguồn nhạc vẫn chỉ là suy luận cần kiểm tra. CMS lưu duyệt riêng, chưa tự hợp nhất nó trở lại báo cáo native rea-video.

## Kiểm thử

```sh
npm test
npm run build
```

Test database tạm/HTTP localhost: thu thập nguồn và lọc thân bài, bài không truy cập được, lấy link bình luận và bỏ tracking, URL nội bộ, adapter Codex read-only/schema, tự đọc→chọn cảnh→prompt, intake tự khởi động, duyệt một lần không cần tick cảnh, giữ prompt khi thêm link blog, hủy duyệt khi sửa nội dung, bảo vệ khóa/Origin/path, byte-range, chống gửi video trùng và phục hồi tác vụ.

Đã chạy thật bộ đọc Codex với Reel `2159815228234269`: tự lấy mô tả, tìm bài `chapter-1-the-bracelet-in-her-hand`, đọc thân bài và đối chiếu bảy cảnh. Bộ đọc API riêng và tạo video trả phí chưa được gọi thật vì chưa có key.
