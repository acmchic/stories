> **Cập nhật kiểm chứng 09/12/2026:** Đọc [playbook và nguồn chính thức mới](cms-v3/research/PLAYBOOK.md) trước khi áp dụng bài này. Chưa xác minh được giới hạn “mọi Page chỉ có 2 link/tháng”; AdSense không cấm chung traffic Facebook organic. Các phát biểu về RPM, giới hạn link và traffic arbitrage bên dưới là ghi chép nghiên cứu cũ, không phải quy tắc đã được xác nhận.

# Nghiên cứu 30 ngày (03/11 – 03/12/2026): Reels drama AI trên Facebook + blog AdSense

## Tóm tắt nhanh

Có một thay đổi lớn đánh thẳng vào mô hình này: **Facebook đang giới hạn Page chỉ được đăng 2 link/tháng, và từ tháng 11/2026 link trong comment cũng bị tính vào giới hạn đó**, theo các nguồn tổng hợp (Press Gazette, Social Media Examiner). Nghĩa là dù reel có lên xu hướng, phần lớn bài vẫn không thể dẫn người xem về blog bằng link bấm được. Thêm vào đó là việc Meta ưu tiên nội dung gốc, và AdSense mạnh tay với traffic arbitrage từ Facebook. Vì vậy mô hình "reel AI → link comment → blog AdSense" hiện yếu hơn hẳn so với năm 2024–2025.

## Cách tôi tìm hiểu

- Đã chạy skill `last30days` trên máy bạn. Do skill chưa được cài đặt xong (chưa có X/Twitter, TikTok, Instagram), nó chỉ quét được YouTube, Hacker News và GitHub. Reddit không có kết quả nào phù hợp. Dữ liệu cộng đồng nói thẳng về mô hình này trong 30 ngày qua **rất mỏng**.
- Phần lớn kết luận bên dưới lấy từ tìm kiếm web. Nhiều nguồn là blog marketing hoặc agency chứ không phải Meta/Google trực tiếp, nên tôi ghi rõ mức độ tin cậy ở từng mục.

## 1. Giới hạn link trên Facebook Page (ảnh hưởng lớn nhất)

- Page doanh nghiệp, creator và thương hiệu chỉ được **2 bài có link mỗi tháng**. Giới hạn reset vào ngày 1, phần chưa dùng không cộng dồn.
- Theo các nguồn tổng hợp, **link trong comment cũng bị tính** kể từ tháng 11/2026. Lúc Meta mới thử nghiệm (12/2025), họ nói với TechCrunch là link trong comment không bị ảnh hưởng, nên quy định đã thay đổi.
- Khi hết lượt, link hiện ra dưới dạng chữ thường, không bấm được.
- Có ngoại lệ: link trong quảng cáo, link về app của Meta, và các link thêm trong comment của một bài **đã có sẵn link**.
- Gói trả phí Meta One nâng giới hạn: Advanced ($49.99/tháng) được 8 link, Expert được 20, Max không giới hạn. Gói Essential ($14.99) không nâng.
- Meta nói giới hạn này "có thể không áp dụng cho mọi Page" và vẫn gọi là thử nghiệm.
- Độ tin cậy: trung bình. Nhiều blog cùng nói như vậy nhưng tôi chưa thấy trang Help Center của Meta. **Bạn nên tự kiểm tra trên Page của mình** bằng cách đăng link ở comment thứ 3 trong tháng và xem link có bấm được không.

Nguồn: [Switcher Studio](https://www.switcherstudio.com/whats-new/facebooks-2-link-limit), [Evokad](https://evokad.com/facebook-2-link-limit-business-pages/), [Stellar Media](https://www.stellarmediamarketing.com/post/facebook-pages-2-link-limit-what-to-do-instead), [Third Street Digital](https://thirdstreetdigital.com/facebook-page-link-limits/), [Davide Cosmai về Meta One](https://davidecosmai.com/en/notes/meta-one-limite-link-facebook/)

## 2. Thuật toán và chính sách nội dung gốc của Meta

- Từ 3/2026, Meta định nghĩa lại "nội dung gốc" và ưu tiên loại này trong Feed và Reels. Meta cho biết view và watch time của Reels gốc tăng khoảng gấp đôi trong nửa cuối 2025 sau khi họ giảm phân phối nội dung không gốc.
- Bị giảm reach: repost, compilation, video chỉ thêm voiceover lên clip có sẵn mà không thay đổi gì.
- Tài khoản dùng lại nội dung của người khác nhiều lần sẽ **mất quyền kiếm tiền** và bị giảm phân phối.
- Meta **không cấm AI**. Tiêu chí là tính nguyên bản. Reel drama AI do bạn tự viết kịch bản và tự dựng vẫn được tính là gốc. Còn reel làm hàng loạt theo template, giống hệt nhau, thì có nguy cơ bị xếp vào nhóm "unoriginal".
- Tháng 9–11/2026 không có thông báo thay đổi thuật toán đáng kể nào.
- Nhiều blog nói Meta dùng "fingerprint" video để phát hiện reel tái sử dụng, nhưng tôi chưa xác minh được thông tin này từ Meta.

Nguồn: [MediaPost](https://www.mediapost.com/publications/article/413530/meta-defines-original-content-tests-content-pro.html), [AdHeart](https://adheart.me/en/blog/meta-original-content/), [Social Media Today](https://www.socialmediatoday.com/news/facebook-cracking-down-unoriginal-content-ai-replicas/753001/), [Tubefilter](https://www.tubefilter.com/2025/07/15/ai-slop-unoriginal-repetitive-content-monetization-facebook-meta/), [SocialPilot](https://www.socialpilot.co/blog/facebook-algorithm)

## 3. RPM và doanh thu thực tế

- **RPM của Reels không có con số chuẩn.** Meta không công bố. Các blog đưa ra những con số rất khác nhau: $0.02–$0.20, $0.30–$5, hay $4–$6 cho mỗi 1.000 view. Traffic US và nhóm nước giàu có RPM cao hơn nhiều.
- **RPM AdSense cho blog truyện nhiều part lấy traffic từ Facebook:** tôi không tìm được báo cáo đáng tin nào trong 30 ngày qua. Các con số như "$2.000–10.000/tháng mỗi page" đều đến từ bên bán khóa học hoặc dịch vụ, không kiểm chứng được.
- **Kinh tế phim drama AI nói chung:** đa số creator kiếm được rất ít.
  - Video drama kiểu truyện tranh AI trên YouTube năm 2026 trung bình chỉ khoảng 5.815 view, so với 95.871 view của phim người đóng.
  - Một creator ở Florida có clip AI đạt 100.000 đến hơn 900.000 view nhưng tính đến 8/2026 vẫn chưa kiếm được tiền.
  - "The Persian Revenge" đạt $500.000 GMV trong 72 giờ, nhưng đó là doanh thu bán vé trên app trả phí, không phải tiền creator nhận, và cũng không phải mô hình AdSense.
  - Một blog (nguồn yếu) cho rằng thể loại tỷ phú/CEO có tỷ lệ chuyển đổi trả phí cao nhất (11,2%), còn trả thù đô thị đạt 8,1%. Điều này cho thấy thể loại bạn chọn đúng là thể loại người xem thích.

Nguồn: [Fluxnote](https://fluxnote.io/guides/facebook-reels-monetization-earnings-2026), [ClipSpeed](https://www.clipspeed.ai/blog/facebook-reels-monetization-2026.html), [36Kr](https://eu.36kr.com/en/p/3820173345017993), [Catalora](https://catalora.ai/articles/make-money-ai-short-drama), [EIN Presswire](https://www.einpresswire.com/article/907112431/chinese-ai-creator-s-the-persian-revenge-reaches-500-000-gmv-in-72-hours-on-yourchannel), [Lollipop](https://www.lollipop.im/blog/ai-short-drama-studio-economics-break-even-profit/)

## 4. Rủi ro AdSense (invalid traffic)

- Google xếp loại publisher kéo traffic từ Facebook/TikTok về để chạy quảng cáo (arbitrage) vào nhóm rủi ro cao. Các hình thức xử lý gồm thu hồi doanh thu (clawback), giới hạn hiển thị quảng cáo, hoặc khóa hẳn tài khoản, kể cả khi traffic xấu không phải do bạn tạo ra.
- Có báo cáo cho biết khoản bị trừ có thể lên tới 75% doanh thu ước tính. Con số này mang tính giai thoại.
- Sau khi bị khóa thì khó mở lại tài khoản bằng cùng danh tính, phương thức thanh toán hoặc website. Thông tin này chưa được xác minh từ Google.
- Kiểu blog "chia nhiều part, bắt người đọc bấm qua nhiều trang" làm tăng số lượt xem trang. Google có thể coi đây là hành vi ép tăng impression, nên cần thận trọng.

Nguồn: [Fraudlogix](https://www.fraudlogix.com/glossary/what-are-google-clawbacks-and-how-to-prevent-them/), [AdSense Audit](https://adsenseaudit.net/guides/adsense-invalid-traffic), [ArbHunter](https://arbhunter.dev/blog/ad-arbitrage-mistakes-10-things-to-avoid)

## 5. Mua bán Page và các case bị khóa

- Điều khoản của Meta cấm mua bán hoặc chuyển nhượng Page khi chưa được cho phép bằng văn bản. Page bị phát hiện có thể bị hạn chế hoặc xóa.
- Thay đổi đột ngột về chủ sở hữu, tên hoặc kiểu nội dung (ví dụ page cũ đăng nội dung khác, mua về đổi sang drama AI) là tín hiệu rủi ro.
- Kiểm duyệt bằng AI của Meta bị phàn nàn nhiều vì khóa nhầm. Hơn 30.000 người đã ký kiến nghị đòi Meta có người thật xem xét khiếu nại.
- Tôi không tìm được case cụ thể nào trong 30 ngày qua về một page drama AI bị khóa vì mô hình này. Thông tin hiện có chỉ ở mức chính sách chung.
- Bối cảnh: CNN (26/11/2026) đưa tin nghệ sĩ bỏ Instagram và Facebook vì tràn ngập "AI slop". Bài này được thảo luận trên Hacker News. Thái độ của người dùng với nội dung AI làm hàng loạt đang tiêu cực hơn.

Nguồn: [ClimbTheLadder](https://climbtheladder.com/can-you-sell-a-facebook-page-the-rules-and-risks/), [GetAssist](https://getassist.net/where-to-buy-facebook-pages), [CO/AI](https://getcoai.com/news/meta-cracks-down-on-ai-spam-with-new-monetization-penalties/), [CNN](https://www.cnn.com/2026/11/26/tech/artists-meta-ai-slop-instagram-facebook)

## 6. Áp dụng vào trường hợp của bạn (reel đang có 1–154 view)

1. **Kiểm tra giới hạn link ngay trên page của bạn.** Nếu link ở comment bị tính, mỗi page chỉ có 2 lần dẫn về blog mỗi tháng. Hãy dành 2 lượt đó cho những reel đang tăng view tốt nhất. Với các comment phụ, đặt thêm link vào bài đã có link (link thêm ở bài đó được miễn).
2. **Cân nhắc kiếm tiền ngay trên Facebook** bằng chương trình Content Monetization thay vì đẩy về blog. Cách này tránh được giới hạn link và rủi ro invalid traffic của AdSense, nhưng bắt buộc nội dung phải đạt chuẩn "gốc".
3. **Tăng tính nguyên bản cho reel.** Tự viết kịch bản, nhân vật nhất quán qua các tập, hook mạnh trong 3 giây đầu. Tránh dùng template giống hệt nhau giữa các video và giữa các page.
4. **Hạn chế mua page.** Nếu đã mua, đừng đổi ngay toàn bộ tên và nội dung cùng lúc.
5. Muốn có dữ liệu cộng đồng sâu hơn (X, TikTok, Instagram), cần hoàn tất cài đặt skill `last30days` trên máy rồi chạy lại.
