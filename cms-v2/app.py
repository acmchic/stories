"""Local-only CMS. The browser and worker share a small SQLite document store."""
import json
import mimetypes
import os
import re
import shutil
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

import pipeline
import providers
import store
import sources

POOL = ThreadPoolExecutor(max_workers=2)
ACTIVE = set()
JOB_LOCK = threading.RLock()
PORT = int(os.environ.get('PORT', '4500'))
ID = r'[a-f0-9]{12}'


def create_project(title, source='', story_url=''):
    return store.save({'id': uuid.uuid4().hex[:12], 'title': str(title or 'Reel chưa đặt tên')[:180],
                       'source_url': source, 'created_at': store.now(), 'status': 'draft', 'stage': 'Chưa phân tích',
                       'progress': 0, 'shots': [], 'review': {}, 'approved': False, 'plan': None,
                       'generation': None, 'blog_url': '', 'hook': '', 'selected_shot': '', 'error': None,
                       'source_story_url': story_url, 'analysis_draft': None})


def launch(project_id, job):
    with JOB_LOCK:
        if project_id in ACTIVE:
            raise ValueError('Dự án đang xử lý. Chờ tác vụ hiện tại hoàn tất.')
        p = store.get(project_id)
        if job == 'render' and (p.get('generation') or {}).get('status') == 'submission_unknown':
            raise ValueError('Lần gửi trước chưa rõ kết quả. Kiểm tra lịch sử fal trước khi xóa yêu cầu và gửi lại.')
        ACTIVE.add(project_id)
        store.update(project_id, status='processing', stage='Đang xếp hàng', progress=1, error=None, active_job=job)
    def worker():
        try:
            {'analysis': pipeline.analysis, 'read': pipeline.ai_read, 'render': pipeline.render}[job](project_id)
        except Exception as error:
            message = str(error)
            for k, v in store.settings().items():
                if k.endswith('_key') and v:
                    message = message.replace(v, '[REDACTED]')
            store.update(project_id, status='error', stage='Cần kiểm tra', error=message[:1200])
        finally:
            with JOB_LOCK:
                ACTIVE.discard(project_id)
                store.update(project_id, active_job=None)
    POOL.submit(worker)
    return store.get(project_id)


def recover():
    for p in store.projects():
        if p['status'] == 'processing':
            g = p.get('generation') or {}
            if g.get('status') == 'submitting':
                g['status'] = 'submission_unknown'
            store.update(p['id'], status='error', active_job=None, generation=g or None,
                         stage='Tác vụ bị gián đoạn', error='CMS đã khởi động lại. Có thể tiếp tục cùng request video hoặc chạy lại phân tích.')


def require_idle(project_id):
    with JOB_LOCK:
        if project_id in ACTIVE:
            raise ValueError('Dự án đang xử lý, chưa thể chỉnh sửa.')


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Do not log bodies or configuration secrets.
        print('%s %s' % (self.log_date_time_string(), fmt % args))

    def json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        size = int(self.headers.get('Content-Length', '0'))
        if not 0 < size <= 512_000:
            raise ValueError('Dữ liệu gửi lên quá lớn hoặc rỗng.')
        value = json.loads(self.rfile.read(size))
        if not isinstance(value, dict):
            raise ValueError('Yêu cầu phải là JSON object.')
        return value

    def guard(self):
        host = self.headers.get('Host', '')
        if host not in (f'127.0.0.1:{PORT}', f'localhost:{PORT}'):
            raise ValueError('CMS chỉ hỗ trợ truy cập qua localhost.')
        origin = self.headers.get('Origin')
        if origin and origin not in (f'http://localhost:{PORT}', f'http://127.0.0.1:{PORT}', 'http://localhost:4501', 'http://127.0.0.1:4501'):
            raise ValueError('Origin không được phép.')
        if self.headers.get('Sec-Fetch-Site') == 'cross-site':
            raise ValueError('Không nhận yêu cầu từ website khác.')

    def do_GET(self):
        try:
            self.guard()
            path = unquote(urlparse(self.path).path)
            if path == '/api/health':
                return self.json({'ok': True, 'rea_video': Path(pipeline.REA).exists() or bool(shutil.which(pipeline.REA)),
                                  'ffmpeg': bool(shutil.which('ffmpeg')), 'yt_dlp': bool(shutil.which('yt-dlp')),
                                  'codex': bool(shutil.which('codex'))})
            if path == '/api/settings':
                return self.json(store.public_settings())
            if path == '/api/projects':
                return self.json(store.projects())
            match = re.fullmatch('/api/projects/(' + ID + ')', path)
            if match:
                return self.json(store.get(match[1]))
            match = re.fullmatch('/api/projects/(' + ID + ')/export', path)
            if match:
                p = store.get(match[1])
                return self.json({k: p.get(k) for k in ('title', 'source_url', 'source_story_url', 'metadata', 'source_bundle',
                                                      'source_comparison', 'reader_used', 'review', 'shots',
                                                      'analysis_draft', 'plan', 'generation', 'blog_url')})
            match = re.fullmatch('/api/projects/(' + ID + ')/files/(.+)', path)
            if match:
                base = pipeline.folder(match[1])
                target = (base / match[2]).resolve()
                if not target.is_relative_to(base.resolve()) or target.suffix.lower() not in ('.mp4', '.jpg', '.jpeg', '.png', '.wav', '.html', '.md', '.txt', '.json', '.log', '.srt', '.ass'):
                    return self.json({'error': 'Không được truy cập file này.'}, 403)
                return self.file(target, sandbox=target.suffix == '.html')
            dist = store.ROOT / 'dist'
            target = (dist / path.lstrip('/')).resolve()
            if not target.is_relative_to(dist.resolve()):
                return self.json({'error': 'Đường dẫn không hợp lệ.'}, 403)
            if not target.is_file():
                target = dist / 'index.html'
            return self.file(target)
        except (ValueError, json.JSONDecodeError) as error:
            self.json({'error': str(error)}, 400)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def file(self, path, sandbox=False):
        if not path.is_file():
            return self.json({'error': 'Chưa có file này.'}, 404)
        size = path.stat().st_size
        start, end = 0, size - 1
        partial = False
        byte_range = self.headers.get('Range')
        if byte_range:
            m = re.fullmatch(r'bytes=(\d*)-(\d*)', byte_range)
            if m and (m[1] or m[2]):
                if not m[1]:
                    start = max(0, size - int(m[2]))
                else:
                    start = int(m[1])
                    end = min(int(m[2]), size-1) if m[2] else size-1
                partial = True
            if not m or start > end or start >= size:
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{size}')
                self.send_header('Content-Length', '0')
                self.end_headers()
                return
        self.send_response(206 if partial else 200)
        mime = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
        if path.suffix in ('.md', '.log', '.ass', '.srt'):
            mime = 'text/plain; charset=utf-8'
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(end-start+1))
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('X-Content-Type-Options', 'nosniff')
        if partial:
            self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        if sandbox:
            self.send_header('Content-Security-Policy', "sandbox; default-src 'self' data:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; script-src 'none'")
        self.end_headers()
        with path.open('rb') as f:
            f.seek(start)
            remaining = end-start+1
            while remaining > 0:
                chunk = f.read(min(256*1024, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def do_POST(self):
        try:
            self.guard()
            path = urlparse(self.path).path
            data = self.read_json()
            if path == '/api/settings':
                if data.get('reader_engine', 'auto') not in ('auto', 'codex', 'api'):
                    raise ValueError('Bộ đọc nguồn không hợp lệ.')
                if 'text_base_url' in data:
                    providers.validate_base(str(data['text_base_url']))
                return self.json(store.save_settings(data))
            if path == '/api/projects':
                source = str(data.get('source_url', '')).strip()
                if source:
                    pipeline.source_url(source)
                story_url = str(data.get('source_story_url', '')).strip()
                if story_url:
                    story_url = sources.clean_url(story_url)
                    if urlparse(story_url).scheme != 'https' or not urlparse(story_url).hostname:
                        raise ValueError('Link truyện bổ sung cần là HTTPS.')
                p = create_project(data.get('title'), source, story_url)
                if source:
                    return self.json(launch(p['id'], 'analysis'), 202)
                return self.json(p, 201)
            match = re.fullmatch('/api/projects/(' + ID + ')/(analyze|read|review|approve|plan|generate|resume|reset-generation)', path)
            if not match:
                return self.json({'error': 'Không có endpoint này.'}, 404)
            project_id, action = match.groups()
            with JOB_LOCK:
                require_idle(project_id)
                p = store.get(project_id)
                if action == 'analyze':
                    if p.get('generation'):
                        raise ValueError('Tạo dự án mới để phân tích lại nguồn đã có yêu cầu video.')
                    if not p.get('source_url') and not (pipeline.folder(project_id) / 'source.mp4').exists():
                        raise ValueError('Nhập URL hoặc tải video trước.')
                    return self.json(launch(project_id, 'analysis'), 202)
                if action == 'read':
                    if not p.get('shots'):
                        raise ValueError('Phân tích video trước khi đọc nguồn.')
                    if p.get('generation'):
                        raise ValueError('Dự án đã gửi tạo video. Tạo dự án mới nếu cần đọc lại nguồn.')
                    if 'source_story_url' in data:
                        url = sources.clean_url(str(data['source_story_url'])) if data['source_story_url'] else ''
                        if url and (urlparse(url).scheme != 'https' or not urlparse(url).hostname):
                            raise ValueError('Link truyện bổ sung cần là HTTPS.')
                        store.update(project_id, source_story_url=url)
                    return self.json(launch(project_id, 'read'), 202)
                if action == 'review':
                    if p.get('generation'):
                        raise ValueError('Đã có yêu cầu video. Tạo dự án mới để thay đổi nội dung nguồn.')
                    review = pipeline.valid_review(data.get('review'), data.get('shots'))
                    incoming = {s.get('id'): s for s in data['shots'] if isinstance(s, dict)}
                    shots = p['shots']
                    previous_notes = [(s['id'], s.get('description'), s.get('evidence')) for s in shots]
                    for s in shots:
                        note = incoming.get(s['id'], {})
                        for key in ('description', 'evidence'):
                            s[key] = str(note.get(key, s.get(key, '')))[:4000]
                        s['reviewed'] = note.get('reviewed') is True
                    selected = str(data.get('selected_shot', ''))
                    if selected and selected not in {s['id'] for s in shots}:
                        raise ValueError('Cảnh được chọn không thuộc video.')
                    blog = str(data.get('blog_url', '')).strip()[:2000]
                    if blog and (urlparse(blog).scheme not in ('http', 'https') or not urlparse(blog).hostname):
                        raise ValueError('Link blog không hợp lệ.')
                    content_changed = review != p['review'] or selected != p.get('selected_shot') or previous_notes != [(s['id'], s.get('description'), s.get('evidence')) for s in shots]
                    hook = str(data.get('hook', ''))[:500]
                    approved = p.get('approved', False) and not content_changed
                    plan = p.get('plan') if approved else None
                    proposal = None if content_changed else p.get('analysis_draft')
                    for package in (plan, proposal):
                        if package:
                            package['comment'] = 'Đọc tiếp Phần 1: ' + (blog or '[Thêm link bài Phần 1 trước khi đăng]')
                            if hook:
                                package['hook'] = hook
                    return self.json(store.update(project_id, review=review, shots=shots, selected_shot=selected,
                                                  blog_url=blog, hook=hook, approved=approved,
                                                  plan=plan, analysis_draft=proposal, status='planned' if approved else 'review',
                                                  stage='Đã lưu thông tin' if approved else 'Bản đọc nguồn đã lưu', error=None))
                if action == 'approve':
                    if not all(p['review'].get(k, '').strip() for k in ('summary', 'characters', 'setting', 'twist', 'opening')):
                        raise ValueError('CMS chưa đọc xong nguồn. Bấm Tự đọc nguồn để hệ thống chuẩn bị bản đọc, không cần nhập lại.')
                    selected = next((s for s in p['shots'] if s['id'] == p['selected_shot']), None)
                    if not selected or not (selected.get('reviewed') or selected.get('ai_checked')) or not selected.get('description', '').strip():
                        raise ValueError('CMS chưa xác định được cảnh mở đầu. Bấm Tự đọc nguồn để hệ thống chọn cảnh.')
                    p['approved'] = True
                    plan = pipeline.make_plan(p)
                    return self.json(store.update(project_id, approved=True, approved_at=store.now(), plan=plan,
                                                  status='planned', stage='Nguồn đã duyệt — prompt sẵn sàng tạo video'))
                if action == 'plan':
                    if p.get('generation'):
                        raise ValueError('Prompt đã được gửi tạo video, chưa thể thay đổi.')
                    plan = pipeline.make_plan(p)
                    return self.json(store.update(project_id, plan=plan, status='planned', stage='Bộ prompt đã sẵn sàng'))
                if action == 'generate':
                    if not p.get('approved') or not p.get('plan'):
                        raise ValueError('Duyệt nguồn và tạo prompt trước.')
                    if not store.settings()['fal_key']:
                        raise ValueError('Thêm FAL_KEY trong Cấu hình trước khi tạo video.')
                    if data.get('accept_cost') is not True:
                        raise ValueError('Xác nhận sử dụng số dư fal trước khi gửi.')
                    if p.get('generation'):
                        raise ValueError('Dự án đã có yêu cầu video. Dùng Kiểm tra lại để tránh gửi trùng.')
                    resolution = data.get('resolution', '720p')
                    if resolution not in ('720p', '1080p'):
                        raise ValueError('Độ phân giải không hợp lệ.')
                    prompt = str(data.get('prompt', p['plan']['prompt'])).strip()
                    if not 20 <= len(prompt) <= 5000:
                        raise ValueError('Prompt video cần 20–5.000 ký tự.')
                    p['plan']['prompt'] = prompt
                    store.update(project_id, resolution=resolution, plan=p['plan'])
                    return self.json(launch(project_id, 'render'), 202)
                if action == 'resume':
                    if not (p.get('generation') or {}).get('request_id'):
                        raise ValueError('Chưa có request ID để kiểm tra lại.')
                    return self.json(launch(project_id, 'render'), 202)
                if action == 'reset-generation':
                    if data.get('checked_provider_history') is not True:
                        raise ValueError('Kiểm tra lịch sử provider trước khi cho phép tạo mới.')
                    if (p.get('generation') or {}).get('status') != 'submission_unknown':
                        raise ValueError('Chỉ xóa yêu cầu chưa xác định được lúc gửi.')
                    return self.json(store.update(project_id, generation=None, status='planned', error=None, stage='Có thể gửi yêu cầu mới'))
        except (ValueError, json.JSONDecodeError, TypeError) as error:
            self.json({'error': str(error)}, 400)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_PUT(self):
        try:
            self.guard()
            match = re.fullmatch('/api/projects/(' + ID + ')/upload', urlparse(self.path).path)
            if not match:
                return self.json({'error': 'Không có endpoint này.'}, 404)
            project_id = match[1]
            with JOB_LOCK:
                require_idle(project_id)
                p = store.get(project_id)
                if p.get('shots') or p.get('generation'):
                    raise ValueError('Tạo dự án mới cho file nguồn khác.')
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 300*1024*1024:
                    raise ValueError('Video cần nhỏ hơn 300 MB.')
                path = pipeline.folder(project_id)
                temp = path / 'upload.tmp'
                self.connection.settimeout(120)
                try:
                    with temp.open('wb') as f:
                        remaining = size
                        while remaining:
                            chunk = self.rfile.read(min(1024*1024, remaining))
                            if not chunk:
                                raise ValueError('Upload bị gián đoạn.')
                            f.write(chunk)
                            remaining -= len(chunk)
                    os.replace(temp, path / 'source.mp4')
                finally:
                    temp.unlink(missing_ok=True)
                store.update(project_id, stage='Đã tải file video', uploaded=True, error=None)
                return self.json(launch(project_id, 'analysis'), 202)
        except (ValueError, TimeoutError) as error:
            self.json({'error': str(error)}, 400)
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == '__main__':
    store.init()
    recover()
    server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    server.daemon_threads = True
    print(f'Reelroom CMS v2 → http://localhost:{PORT}', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()
