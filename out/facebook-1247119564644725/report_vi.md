# Kiểm tra rea-video và phân tích video Facebook mẫu

## Kết quả cài đặt

Plugin rea-video 0.1.0 đã được Codex nhận diện. Lệnh cài marketplace/plugin chỉ cung cấp skill; CLI chưa có trên PATH lúc kiểm tra. Đã cài CLI và OCR vào môi trường riêng tại `/Users/ac/workspace/videoStories/.venv-rea-video`. Python 3.14.5, FFmpeg và FFprobe hoạt động; `pip check` không phát hiện dependency hỏng. Quy trình survey → decompose → review → apply-review → summary đã chạy thành công trên video mẫu.

Chạy trong workspace:

```sh
source .venv-rea-video/bin/activate
rea-video --help
```

CLI chưa được thêm vào PATH toàn hệ thống. Có thể gọi trực tiếp `.venv-rea-video/bin/rea-video` khi chưa kích hoạt môi trường.

## Kết luận

Video có hình thức phim tình cảm ngắn, nghiêng về video AI có dựng hậu kỳ. Đây là suy luận với độ chắc chắn vừa phải, không phải xác minh nguồn gốc. Không tìm thấy chứng cứ xuất xứ AIGC để xác định nhà cung cấp hay model. Bản tải Facebook có thể đã qua nén, nên da mịn, độ sắc nét và 24 fps không đủ để chứng minh AI.

Công cụ gán 98% thời lượng cho nhóm AI và 2% cho khung đen. **98% là tỷ lệ thời lượng được phân loại, không phải xác suất video là AI.** Sau khi hợp nhất xem ảnh, confidence chung của công cụ khoảng 0,686. Một số câu hỏi cũ của công cụ vẫn còn trong báo cáo tiếng Anh; đã xem khung hình của cả 12 đoạn, nhưng nghi vấn nguồn gốc vẫn tồn tại.

Không gọi VLM bên ngoài. Codex trực tiếp xem các bảng khung hình rồi hợp nhất nhận xét. Chưa nghe trực tiếp âm thanh; chưa kiểm chứng TTS, nguồn nhạc, nội dung thoại và danh sách hiệu ứng âm thanh.

## Video và nhân vật

Nguồn: https://www.facebook.com/reel/1247119564644725

- Khoảng 25,05 giây, dọc 1080 × 1920, 24 fps; hình AV1, tiếng AAC.
- Một hành lang sáng với cửa kính lớn, tường kem và sàn phản chiếu. Bài đăng gọi đây là bệnh viện.
- Người đàn ông tóc đen vuốt ngược, râu ngắn, vest đen, sơ mi trắng mở cổ, bàn tay xăm.
- Người phụ nữ mang thai, tóc nâu dài, váy và cardigan màu kem.
- Vệ sĩ tóc ngắn, vest và cà vạt đen, tai nghe trong suốt.

Tên Alexander, Isabella và Marcus lấy từ mô tả bài đăng, không phải lời thoại đã nghe hoặc nhận diện diễn viên. Mô tả bài đăng dài hơn rất nhiều so với clip 25 giây; không xem toàn bộ phần mô tả là nội dung thực sự xuất hiện trong video.

## Mạch kể chuyện

Gặp lại và nhìn thấy thai kỳ → phản ứng xúc động → quỳ xuống, chạm bụng → trao đổi căng thẳng → đứng dậy, quay sang vệ sĩ → phản ứng của vệ sĩ → đối chất và cắt kết thúc. Cốt lõi là chuyển từ dịu dàng sang nghi ngờ. Nếu làm một câu chuyện mới, nên giữ nhịp chuyển cảm xúc này và viết lại tình huống bằng nhân vật, nội dung của mình.

## Phân cảnh

| Đoạn | Thời gian | Hình ảnh quan sát được | Vai trò |
|---|---|---|---|
| 1 | 0–2,58s | Người đàn ông nhìn xuống trước người phụ nữ | Mở câu hỏi về mối quan hệ |
| 2 | 2,58–4,71s | Cận mặt người phụ nữ, nước mắt trên má | Xây cảm xúc |
| 3 | 4,71–7,38s | Toàn thân, người đàn ông hạ xuống quỳ một gối | Đảo vị thế nhân vật |
| 4 | 7,38–10,04s | Bàn tay xăm tiến đến và đặt lên bụng bầu | Chi tiết kết nối |
| 5 | 10,04–11,96s | Nụ cười nhẹ chuyển thành nhíu mày, môi chuyển động | Chuyển sang mâu thuẫn |
| 6 | 11,96–14,33s | Cận người đàn ông nhìn lên, môi chuyển động | Phản ứng bối rối |
| 7 | 14,33–16,38s | Người phụ nữ mở to mắt, chân mày căng | Tăng căng thẳng |
| 8 | 16,38–17,88s | Người đàn ông đứng dậy, vệ sĩ ở phía sau | Chuyển thế cảnh |
| 9 | 17,88–19,62s | Người đàn ông quay về phía vệ sĩ | Đổi đối tượng chú ý |
| 10 | 19,62–21,88s | Cận vệ sĩ, nhắm mắt rồi hạ ánh nhìn | Gợi nghi vấn |
| 11 | 21,88–24,54s | Góc ngược, người đàn ông đối diện vệ sĩ | Để ngỏ đối chất |
| 12 | 24,54–25,04s | Khung đen | Kết thúc |

11 đoạn nội dung đều nghiêng về AI, nhưng phim quay thật vẫn là khả năng cần giữ lại. Mốc 17,88s là ranh giới quy ước theo khảo sát: cần xem phát lại để chắc chắn đây là một cú cắt thay vì hành động liên tục.

## Bằng chứng và giới hạn

Các chi tiết cần kiểm tra thêm là hình xăm/chữ trên ngón tay khi bàn tay chuyển động ở 7,38–10,04s, tư thế chân khi quỳ ở 4,71–7,38s và khuôn mặt nền bị che ở đoạn cuối. Các chi tiết trông hơi thiếu ổn định, nhưng thay đổi phối cảnh, mất nét và nén video cũng có thể gây hiện tượng tương tự.

Bằng chứng ngược: nhân vật, trang phục và bối cảnh tương đối nhất quán; nhiều chuyển động khuôn mặt và tay vẫn hợp lý. Không nhận diện được phim, diễn viên hay nguồn gốc dự án. Không thể chỉ dựa vào diện mạo điện ảnh để kết luận dùng model nào.

Đoạn vệ sĩ có chuyển động mí mắt và ánh nhìn độc lập; vì vậy nhận diện ban đầu của công cụ là ảnh tĩnh có pan/zoom chưa thuyết phục. Đã ghi nhận điều này khi xem lại.

## Dựng và lớp phủ

Dùng góc rộng, cận phản ứng, cảnh chi tiết bàn tay và góc qua vai; chủ yếu là cắt trực tiếp. Các cảnh dài khoảng 1,5–2,7 giây. Không thấy phụ đề, tiêu đề, logo hay sticker rõ ràng trong những khung hình đã xem; OCR cũng không tìm thấy chữ phủ.

Hai sticker công cụ báo ban đầu thực ra là crop vùng râu và da mặt, đã sửa thành không phải lớp phủ. Không có bằng chứng chắc chắn về đồ họa tĩnh dù câu kết luận tự động vẫn còn nhắc tới nhóm này. Hình ảnh có ánh sáng cửa sổ mềm, màu kem trung tính hơi ấm, vest đen tương phản và nền mờ. Đây là mô tả diện mạo, không xác minh được thiết bị hoặc sơ đồ đèn thực tế.

## Âm thanh

Đã tách thành `stems/original.wav`, `vocals.wav`, `music.wav` và `effects.wav`. Công cụ ước lượng nhịp khoảng 120 BPM, cũng có thể được đếm ở 60/240 BPM; đây là kết quả đo chưa nghe kiểm tra. Chỉ khoảng 27% điểm cắt gần nhịp, xấp xỉ mức ngẫu nhiên 24%, nên không có bằng chứng mạnh rằng clip dựng theo beat.

Công cụ nghiêng về TTS nhưng waveform không đủ xác định giọng người hay tổng hợp. Nguồn nhạc chưa rõ; không xác nhận nhạc thư viện hay AI. Chín tín hiệu âm thanh dạng hiệu ứng do công cụ tìm thấy chỉ là ứng viên, không phải chín hiệu ứng đã nghe xác thực. Chưa có bản chép thoại đã kiểm tra.

## Cách làm một video tương tự

Đây là phương án đề xuất, không phải xác định quy trình của tác giả:

1. Viết kịch bản 25 giây theo nhịp gặp lại → dịu dàng → hiểu lầm → đối chất; chuẩn bị thoại và nhịp cảm xúc trước.
2. Chuẩn bị ảnh tham chiếu cố định cho ba nhân vật, trang phục và hành lang để giữ tính nhất quán.
3. Tạo từng cảnh hoặc các nhóm cảnh liên tục, gồm cảnh gặp lại, quỳ/chạm bụng và đối chất. Cảnh bàn tay và quỳ cần kiểm tra kỹ giải phẫu, hình xăm, tiếp xúc và chuyển động.
4. Nếu có thoại, tạo/thu thoại trước khi đồng bộ môi. Chưa có lời thoại xác thực của clip gốc nên không dùng mô tả bài đăng thay lời thoại.
5. Dựng theo bảng thời gian, bổ sung nhạc và âm thanh phù hợp, kiểm tra nét mặt, mắt, bàn tay, tính nhất quán rồi xuất dọc 1080 × 1920.

Báo cáo tự động có phương án mặc định MiniMax H3; đó là lựa chọn mặc định của công cụ, không phải model đã được xác định của bản gốc. Prompt tiếng Anh theo từng cảnh đã được bổ sung trong gói báo cáo; cần điều chỉnh theo hướng dẫn chính thức của model chọn sử dụng trước khi tạo. Chưa chạy tạo video hoặc API trả phí.

Không thấy ảnh chụp màn hình, logo hay tư liệu thật riêng biệt bắt buộc phải cung cấp. Để làm bản mới, vẫn cần ảnh nhân vật/bối cảnh tham chiếu và quyền sử dụng âm thanh, hình ảnh mình chọn. Nếu cần tái tạo chính xác, phải có nguồn gốc nhân vật và âm thanh thay vì chỉ bản Facebook.

## Tệp kết quả

- `report.html`: báo cáo tự động tiếng Anh, đã hợp nhất xem ảnh.
- `report_vi.md`: bản đọc tiếng Việt này, ghi rõ giới hạn và sửa các nhận định quá chắc chắn.
- `VIDEO.md` và `video/`: gói phân tích theo lớp, gồm cảnh, nhân vật, prompt và kế hoạch.
- `storyboard.jpg`: tổng quan khung hình.
- `shots/`: bảng khung hình mỗi đoạn.
- `review_answers.json`: nhận xét Codex đã hợp nhất.
- `stems/`: các track âm thanh đã tách.
