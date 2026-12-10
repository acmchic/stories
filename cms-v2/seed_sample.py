"""Import the real sample previously analyzed in this workspace, never auto-approve it."""
import json
import shutil

import store
from app import create_project
from pipeline import folder


def seed():
    store.init()
    if any(p.get('sample') for p in store.projects()):
        return
    source = store.ROOT.parent / 'out/facebook-1247119564644725'
    video = store.ROOT.parent / 'samples/facebook-1247119564644725.mp4'
    if not (source / 'breakdown.json').exists() or not video.exists():
        print('Không có video mẫu đã phân tích; bỏ qua import.')
        return
    p = create_project('Cuộc gặp ở hành lang bệnh viện', 'https://www.facebook.com/reel/1247119564644725')
    target = folder(p['id'])
    shutil.copy2(video, target / 'source.mp4')
    shutil.copytree(source, target / 'analysis')
    raw = json.loads((source / 'breakdown.json').read_text())
    descriptions = [
        'Người đàn ông vest đen nhìn xuống trước người phụ nữ mang thai mặc cardigan kem.',
        'Cận mặt người phụ nữ nhìn lên, mắt ướt và có giọt nước mắt trên má.',
        'Góc toàn thân bên cửa kính: người đàn ông bước đến rồi hạ xuống quỳ một gối trước người phụ nữ.',
        'Cận bàn tay xăm tiến đến và đặt lên bụng bầu qua lớp váy kem; tay người phụ nữ ở phía trên.',
        'Nụ cười nhẹ của người phụ nữ chuyển thành nhíu mày; môi bắt đầu chuyển động.',
        'Cận người đàn ông nhìn lên, nhíu mày và chuyển động môi.',
        'Cận người phụ nữ mở to mắt, chân mày căng, môi chuyển động.',
        'Qua vai người phụ nữ, người đàn ông đứng dậy; vệ sĩ ở phía sau.',
        'Người đàn ông quay đầu và thân về phía vệ sĩ.',
        'Cận vệ sĩ mặc cà vạt đen, đeo tai nghe trong suốt; nhắm mắt rồi hạ ánh nhìn.',
        'Góc ngược: người đàn ông đối diện vệ sĩ, nhíu mày và môi chuyển động. Người phụ nữ ở phía sau.',
        'Khung đen kết thúc clip.',
    ]
    shots = [{'id': s['id'], 'start': s['start'], 'end': s['end'], 'description': descriptions[i] if i<len(descriptions) else '',
              'evidence': 'Đã xem bảng khung hình bằng Codex; chưa nghe và xác minh lời thoại. Bạn cần kiểm tra lại trước khi duyệt.', 'reviewed': False}
             for i, s in enumerate(raw['shots'])]
    store.update(p['id'], sample=True, status='review', stage='Video mẫu đã phân tích — chờ bạn duyệt', progress=100,
                 duration=25.042, width=1080, height=1920, shots=shots, selected_shot='shot_003',
                 review={'summary': 'Một người đàn ông gặp lại người phụ nữ mang thai trong hành lang. Anh quỳ xuống và chạm bụng cô. Sau các phản ứng căng thẳng, anh đứng dậy, quay sang vệ sĩ rồi đối diện người này. Clip dừng khi cuộc đối chất chưa có kết quả.',
                         'characters': 'Người đàn ông tóc đen, râu ngắn, vest đen và sơ mi trắng mở cổ, bàn tay xăm. Người phụ nữ mang thai, tóc nâu dài, váy và cardigan màu kem. Vệ sĩ tóc ngắn, vest và cà vạt đen, tai nghe trong suốt. Quan hệ và tên cụ thể chưa được xác minh bằng lời thoại.',
                         'setting': 'Hành lang sáng với cửa kính lớn, tường màu kem, sàn phản chiếu. Mô tả bài đăng gọi là bệnh viện; hình ảnh tự nó chưa xác minh chức năng tòa nhà.',
                         'twist': 'Trọng tâm chuyển từ cuộc gặp xúc động sang sự căng thẳng hướng về vệ sĩ. Nguyên nhân cụ thể chưa được xác minh trong âm thanh.',
                         'opening': 'Người đàn ông vest đen hạ xuống quỳ trước người phụ nữ mang thai, rồi bàn tay xăm đặt lên bụng cô.',
                         'uncertainties': 'Nghiêng về video AI nhưng chưa có chứng cứ nguồn gốc. Chưa xác minh lời thoại, quan hệ nhân vật, giọng TTS và nguồn nhạc. Mô tả bài đăng dài hơn clip. Bản này là ghi chú mẫu của Codex, chưa được bạn duyệt.'})
    print('Imported sample:', p['id'])


if __name__ == '__main__':
    seed()
