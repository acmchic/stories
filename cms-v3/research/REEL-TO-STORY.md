# Reel Facebook → truyện gốc → video drama

## Quyết định: dùng CMS v3

| Tiêu chí | v2 (Reelroom) | v3 (Drama Studio) |
|---|---|---|
| Đọc nguồn | `yt-dlp` + `rea-video`, OCR, tách cảnh, link trong mô tả/bình luận. | `yt-dlp` + FFmpeg/Codex hoặc Gemini; đã lấy link từ mô tả **và** bình luận, có fallback văn bản. |
| Truyện và blog | Soạn bản đọc, hook và prompt; chưa có workflow viết truyện nhiều chương → deploy blog. | Tạo story bible, viết/biên tập theo chương, duyệt, seed/build/deploy và kiểm tra canonical. |
| Video | fal.ai/Wan với trạng thái tác vụ và xác nhận phí. | Gói prompt/SRT cho Seedance/CapCut; animatic cục bộ; có adapter Gemini (cần key). |
| Kết luận | Giữ độc lập, tham khảo cách giữ bằng chứng và theo dõi tác vụ render. | Dùng làm sản phẩm chính. Không trộn kho dữ liệu hoặc duy trì hai pipeline viết truyện. |

## Bước 1 — intake → bản nháp (đã triển khai)

- Dán URL Reel công khai, xác nhận quyền sử dụng và bấm **Tạo truyện & bộ Reel**. Mặc định 3 chương × khoảng 650 từ, video 15 giây dọc, 3 góc hook và CTA đọc tiếp Part 2. Model mặc định Codex (cần đăng nhập trước); thông số nằm trong mục mở rộng.
- Giữ nguồn theo loại: caption, link được phát hiện, bài thực sự đọc được và timeline hình ảnh. Không biến mô tả thành bằng chứng video. Nếu link và caption kể hai chuyện khác nhau, không trộn. Không gán lời thoại khi chỉ có frame.
- Reel mẫu `1160435626468579`: tải được video 15,072 giây, `ffprobe` đọc được và FFmpeg trích được frame. Caption 7.872 ký tự; `yt-dlp` không trả comment. Tìm được một link bọc bởi Facebook ở cuối caption (dòng link dài đúng 256 ký tự, có dấu hiệu bị cắt); không đọc được bài tiếp theo. Bài smoke này không gọi model để viết truyện hay API video.
- Nếu không đọc được trang dẫn link, báo rõ và vẫn dùng caption/video nếu đủ. Nếu không còn nguồn đủ dùng, dừng thay vì bịa; dán văn bản hoặc link truyện đầy đủ. Không dùng cookie, không tự đăng nhập hay tìm cách vượt kiểm soát truy cập.

## Bước 2 — duyệt → phát hành (đã có; cập nhật đường dẫn Part 2)

- Chọn biến thể → copy prompt sang CapCut/Seedance. Tải SRT, giữ nhân vật, phục trang và trạng thái đạo cụ; kiểm bản dựng rồi tải video về Studio nếu cần. Nếu vào thẳng Part 2, caption phải đủ ngữ cảnh và Part 2 phải nhắc ngắn về quyết định còn bỏ ngỏ. Nếu Reel chỉ gợi tò mò mà chưa kể đủ Part 1, chọn CTA Part 1.
- Dùng nhịp xung đột của Reel làm cảm hứng, không bê cảnh đặc trưng, câu thoại, chuỗi sự kiện hoặc gương mặt. Thiết kế tình huống mới, lựa chọn có cái giá và kết thúc giải quyết xung đột. Ưu tiên hành động đọc được trong 2 giây, một hành động chính/shot, 9:16, subtitle ngắn ngoài vùng nút ứng dụng. Khóa continuity trước khi render.
- Giữ lần duyệt truyện, bìa gốc và quyền sử dụng trước khi đăng. Cấu hình `BLOG_ORIGIN`/`BLOG_DEPLOY_CMD` đúng dự án. Nếu đích là Part 2, cả hai trang phải có HTTP thành công và đúng canonical. Chỉ sau đó mới có URL UTM và **Copy comment có link blog**; không tự đăng Facebook.
- Đo *view → giữ 3 giây → xem hết → click → phiên đọc → đọc tiếp* bằng traffic thật. Đo đọc tiếp từ đúng chương đích; không tính việc landing thẳng vào Part 2 là bằng chứng đã đọc xong Part 1. Không tối ưu bằng clickbait hoặc cắt nhỏ chương để tăng impression.

## Bước 3 — tự động hóa thêm (đề xuất)

1. **Chạy thử 3 Reel có quyền sử dụng.** Dùng một Reel có caption dài, một có link comment thật, một thiếu video. Soát chất lượng Part 1/Part 2 và số thao tác thủ công; so sánh với mẫu v2. Nếu thiếu thoại làm thay đổi tình tiết, bổ sung FFmpeg + speech-to-text có timestamp, hoặc thử rea-video cho clip nhiều lần chuyển cảnh; không biến OCR/transcript thành câu thoại chắc chắn nếu nhận dạng không rõ.
2. **Một nút sau khi duyệt, không phí ngầm.** Gộp duyệt và xuất bản blog thành phiên thao tác ngắn nhưng vẫn giữ xác nhận quyền, bìa và cổng audit. Bổ sung tải MP4/đổi nguồn ngay trên dự án hiện có khi Facebook không trả nguồn. Chỉ phát hành link đã xác minh.
3. **Render trực tiếp qua một API có hợp đồng rõ.** Bắt đầu với một clip dọc 15 giây. CapCut hiện dùng theo luồng xuất prompt và hậu kỳ; không phụ thuộc tự động bấm UI. Có thể pilot Gemini đã nối hoặc thử API Seedance của ModelArk khi xác minh tài khoản, vùng, model, giá và quyền thương mại. Không chọn Meta Muse nếu chưa có tài liệu API tạo video, quyền truy cập và điều khoản phù hợp cho tài khoản.
4. **Nghiệm thu adapter mới:** hiện giá/hạn mức trước khi bấm render; lưu request ID để phục hồi sau restart; không tự gửi lại yêu cầu khi không rõ đã tính phí chưa; polling có giới hạn, tải và kiểm MP4 thật, preview/duyệt trước khi đăng. Test giả lập trước và chạy một clip tính phí chỉ khi được xác nhận.

### Tài liệu nhà cung cấp

- [CapCut – AI Video Generator](https://www.capcut.com/tools/ai-video-generator), [Seedance – ByteDance](https://seed.bytedance.com/en/seedance2_0), [ModelArk – API tạo tác vụ video](https://www.volcengine.com/docs/82379/1520757).
- [Tài liệu video Gemini](https://ai.google.dev/gemini-api/docs/video); tên model và quyền dùng cần kiểm tra trên tài khoản thực.
- [Meta Movie Gen – trang nghiên cứu](https://ai.meta.com/research/movie-gen/). Trang demo/nghiên cứu không phải tài liệu API thương mại; chưa xác minh được API video công khai cho Meta Muse trong luồng này.
- [Meta – ưu tiên nội dung gốc](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/), [Google – chính sách AdSense](https://support.google.com/adsense/answer/48182?hl=en).
