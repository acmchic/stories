# Short drama → đọc truyện → doanh thu: playbook

Đối chiếu tài liệu chính thức ngày **09/12/2026**. Đây là nghiên cứu tính năng và quy trình, **không phải benchmark chất lượng video thực nghiệm**. Chưa mua gói hay render trả phí ở các nền tảng. URL, redirect và kết quả truy cập được lưu trong `sources.json`; model, giá và điều khoản có thể đổi.

## 1. Quyết định sản phẩm

**Không clone nguyên truyện/reel.** Học cơ chế cảm xúc: bất công cụ thể → lựa chọn có cái giá → manh mối → đảo chiều có chuẩn bị → payoff. Đổi tên/mặt đơn thuần không tạo tác phẩm nguyên bản. Chỉ tham khảo tài liệu bạn có quyền sử dụng.

**Một canonical story.** Video KHÔNG tái dựng reel nguồn trong khi blog viết một câu chuyện khác. Cả hook, summary, narration, 4 shot, đạo cụ và CTA đều sinh từ **Part 1 của truyện mới**. Mỗi shot và lời hứa có trích đoạn nguyên văn; kiểm tra tự động chỉ chứng minh câu trích tồn tại, không thay thế đọc hiểu/người duyệt.

**Kết quả kinh doanh cuối là phiên đọc có giá trị**, không phải số lần phát Reel. Không dùng lời kêu gọi click quảng cáo, traffic giả, bình luận rác hoặc chia chương vụn chỉ để tạo ad impression.

## 2. Công cụ và mức tích hợp thực tế

| Công cụ | Dùng cho | Studio hiện hỗ trợ | Điều phải kiểm tra |
|---|---|---|---|
| Seedance + CapCut | Tạo cảnh bằng tham chiếu, dựng cuối | Xuất character sheet, image prompt, prompt từng clip, SRT | Model thực có trong tài khoản, watermark, quyền thương mại, audio và vùng hỗ trợ |
| Kling | Chuyển động, phản ứng nhân vật | Xuất prompt; chưa nối API Kling | Không đồng nhất model web và model API; Runway docs nêu Kling 3.0 Pro 3–15s |
| Runway | Pipeline video/API có tài liệu | Xuất prompt; chưa nối API Runway | Giá theo giây/model, retry, tham chiếu, tỷ lệ đầu ra |
| Gemini Omni Flash | Clip có audio qua Interactions | **Đã nối API** clip đầu ≤15s, ảnh tham chiếu đầu nếu có | Cần Gemini key và quyền truy cập. API chưa được gọi tính phí trong kiểm thử này |
| Luma | Phương án dự phòng | Nghiên cứu, chưa nối | Tài liệu generation cũ dẫn đến nền tảng API mới; xác minh model trước khi triển khai |
| ElevenLabs / voice tự thu | Voiceover tiếng Mỹ | Copy narration, tải MP3/WAV/M4A | Commercial rights và sự đồng ý của người sở hữu giọng; không mạo danh |
| FFmpeg + Sharp | Thử nhịp tiết kiệm | **Dựng MP4 thật cục bộ** từ 4 ảnh gốc + caption + voiceover tùy chọn | Đây là motion storyboard/animatic, không phải phim diễn xuất AI |

### Tại sao không mặc định Veo 3.1?

Tài liệu [Gemini video](https://ai.google.dev/gemini-api/docs/video) hiện ghi Veo 3.1 **Preview trên Gemini API** đã ngừng ngày 22/10/2026 và dẫn sang [Omni](https://aistudio.google.com/docs/omni). Không suy rộng thành mọi bản Veo ở mọi nền tảng đều ngừng. Studio gọi Interactions REST, đọc `steps[].content[]` có `type: video`, không dùng trường `output_video` vốn là tiện ích SDK. Duration là chuỗi `15s`, tỷ lệ `9:16`/`16:9`.

### Giá: cách đánh giá không tự đánh lừa

Không hard-code mức giá vì trang pricing và credit có thể đổi. Ghi **chi phí thật**: mọi lần tạo ảnh, mọi lần render hỏng, voice, nhạc được cấp phép và công dựng. Benchmark cùng một storyboard, cùng aspect, độ dài và cast. Chấm: mặt/tay/đạo cụ, diễn xuất, nhân quả hình ảnh, hook đọc được khi tắt tiếng, thời gian sửa và tổng chi phí cho **một bản dùng được**. Không gọi nhận định từ trang bán hàng là kết quả benchmark.

## 3. Checklist dựng video

1. Chọn một sự kiện liên tục có ngay ở đầu Part 1, không thêm cảnh bạo lực bên ngoài truyện để câu view.
2. **0–2s**: hành động + bất công nhìn thấy. Không intro logo. Câu hook cụ thể; tránh ALL CAPS, fake urgency và “comment YES”.
3. Tối đa 4 shot, mỗi shot một hành động. Rõ ai làm, phản ứng của ai, đạo cụ từ trạng thái nào sang trạng thái nào.
4. Character bible khóa tuổi người lớn, gương mặt hư cấu, áo, tóc, địa điểm và vật thể. Tạo reference sheet gốc, không dùng mặt nguồn.
5. Reel >15s chia segment ≤15s để dùng linh hoạt giữa công cụ. Giữ trạng thái ở đầu/cuối mỗi clip. Studio xuất riêng prompt cho từng segment, không giả vờ API tạo được 60s trong một lần.
6. Thử lời đọc khoảng 2 từ/giây; nghe thực tế, chừa khoảng thở. Phụ đề ngắn, tương phản, không che nét mặt hoặc nút UI Facebook. Safe zone phải kiểm tra lại trên app và vị trí đăng thật.
7. Cho một mini-payoff trong Reel rồi dừng trước hậu quả, không hứa “xem kết thúc ở Part 1”.
8. Xem lại khi có tiếng và tắt tiếng; kiểm tra clip đầu không bị nhầm là bản hoàn chỉnh khi target >15s.
9. Đọc đúng landing bằng trình duyệt trên điện thoại trước khi đăng. Đăng thủ công; một truyện không đăng hai biến thể lên cùng Page.

## 4. Viết truyện để giữ người đọc

- Outline toàn truyện và kết thúc trước, viết từng chương riêng thay vì yêu cầu 8 × 2.000 từ trong một lần trả lời.
- Story bible + continuity summary + đoạn kết chương trước đi vào bước viết kế tiếp. Biên tập mỗi chương trước khi lưu checkpoint.
- Nhân vật có agency; bằng chứng và luật pháp có nguyên nhân, không “thẩm phán xử trong năm phút” hoặc nhân vật phụ cứu hết vấn đề.
- Thay câu hỏi tu từ lặp lại bằng hành động, đối thoại có subtext và chi tiết cụ thể. Không lặp cảnh bị sỉ nhục ở mọi chương.
- 350–2.800 từ mục tiêu/chương, trần cứng 3.000 theo blog hiện tại. Chương cuối có kết thúc thỏa mãn; không cắt dở để ép sang truyện sau.
- Prompt và kiểm duyệt AI không chứng minh bản quyền hay độ hay. Duyệt người vẫn bắt buộc.

## 5. Đo funnel và thử A/B/C

UTM: `utm_source=facebook`, `utm_medium=organic_reel`, campaign = slug truyện, content = biến thể + tên Page.

Các số liệu trong Studio là **nhập thủ công**, chưa có đồng bộ Meta/GA4/AdSense:

- Giữ 3 giây = lượt xem ≥3 giây / lượt xem Reel. Meta có thể dùng mẫu số/định nghĩa khác ở từng báo cáo; ghi lại nguồn số liệu.
- Completion = xem hết / lượt xem.
- Click/view = click link / lượt xem, **không phải ad CTR**.
- Đọc tiếp = người đọc Part 2 / phiên vào Part 1. Để so sánh đáng tin cần cùng cửa sổ thời gian, thống nhất user/session và attribution; tỷ lệ nhập tay chỉ mang tính vận hành.
- Page RPM = doanh thu / pageviews × 1.000.
- Thu − chi sản xuất = doanh thu − chi phí, chưa trừ thuế/phí khác, không gọi là lợi nhuận ròng.

Không có chuẩn “giữ 3s X% là chắc viral”. Chốt trước ngân sách và khoảng đo. Đọc tiếp thấp có thể do tốc độ site, lệch promise, giọng truyện, hoặc chất lượng traffic—not just hook. Không tự reupload khi vượt 1.000 hay 1 triệu view.

## 6. Đính chính các giả định dễ gây hiểu lầm

- **Không có lệnh cấm chung trong trang AdSense Program policies đối với traffic Facebook organic.** Google cấm tự click, tạo impression giả, paid-to-click và điều hướng lừa dối; nội dung landing phải thực hiện điều quảng bá hứa.
- **Chưa xác minh quy tắc chung “mọi Page chỉ được 2 link/tháng”.** Không đưa giới hạn này vào phần mềm. Kiểm tra tính năng trên chính Page; nếu link không click được, không nói với khán giả rằng họ sẽ mở được.
- Meta mô tả ưu tiên original content và hạ nội dung sao chép/chỉnh sửa ít giá trị. Thêm subtitle, border hay voiceover mô tả lại không mặc nhiên đủ tính nguyên bản.
- AI không bảo đảm AdSense approval, monetization, reach, RPM hay thu nhập. Quyền sử dụng tài sản và chính sách cần kiểm tra theo tài khoản/khu vực.

## Nguồn chính thức

- [Meta — Rewarding Original Creators](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/)
- [AdSense Program policies](https://support.google.com/adsense/answer/48182?hl=en)
- [Google Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938?hl=en)
- [Seedance](https://seed.bytedance.com/en/seedance2_0), [CapCut AI video](https://www.capcut.com/tools/ai-video-generator)
- [Runway models](https://docs.dev.runwayml.com/guides/models/), [Kling](https://kling.ai/)
- [Gemini video](https://ai.google.dev/gemini-api/docs/video), [Omni API](https://aistudio.google.com/docs/omni)
- [Luma video generation](https://docs.lumalabs.ai/docs/video-generation)
- [ElevenLabs TTS](https://elevenlabs.io/docs/overview/capabilities/text-to-speech)
- [FFmpeg filters](https://ffmpeg.org/ffmpeg-filters.html)
