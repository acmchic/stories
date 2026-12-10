import json
import os
import sqlite3
import threading
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get('CMS_V2_DATA_DIR', ROOT / 'data')).resolve()
LOCK = threading.RLock()


def now():
    return datetime.now(timezone.utc).isoformat()


def init():
    DATA.mkdir(parents=True, exist_ok=True, mode=0o700)
    with closing(sqlite3.connect(DATA / 'studio.sqlite')) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, document TEXT NOT NULL)')


def projects():
    with closing(sqlite3.connect(DATA / 'studio.sqlite')) as db:
        return [json.loads(r[0]) for r in db.execute('SELECT document FROM projects ORDER BY rowid DESC')]


def get(project_id):
    with closing(sqlite3.connect(DATA / 'studio.sqlite')) as db:
        row = db.execute('SELECT document FROM projects WHERE id=?', (project_id,)).fetchone()
    if not row:
        raise ValueError('Không tìm thấy dự án.')
    return json.loads(row[0])


def save(project):
    project['updated_at'] = now()
    with LOCK, closing(sqlite3.connect(DATA / 'studio.sqlite')) as db, db:
        db.execute('INSERT OR REPLACE INTO projects VALUES (?, ?)', (project['id'], json.dumps(project, ensure_ascii=False)))
    return project


def update(project_id, **fields):
    with LOCK:
        p = get(project_id)
        p.update(fields)
        return save(p)


def settings():
    path = DATA / 'settings.json'
    s = json.loads(path.read_text()) if path.exists() else {}
    return {
        'reader_engine': s.get('reader_engine', 'auto'),
        'text_base_url': s.get('text_base_url', os.environ.get('OPENAI_BASE_URL', 'https://api.openai.com/v1')),
        'text_model': s.get('text_model', os.environ.get('OPENAI_MODEL', 'gpt-4.1')),
        'text_key': s.get('text_key', os.environ.get('OPENAI_API_KEY', '')),
        'fal_key': s.get('fal_key', os.environ.get('FAL_KEY', '')),
    }


def public_settings():
    s = settings()
    return {k: v for k, v in s.items() if not k.endswith('_key')} | {
        'has_text_key': bool(s['text_key']), 'has_fal_key': bool(s['fal_key']),
        'video_model': 'wan/v2.6/text-to-video',
    }


def save_settings(values):
    s = settings()
    for key in s:
        if key in values and (not key.endswith('_key') or values[key]):
            s[key] = str(values[key]).strip()
    for key in ('text_key', 'fal_key'):
        if values.get('clear_' + key) is True:
            s[key] = ''
    path = DATA / 'settings.json'
    temp = path.with_suffix('.tmp')
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f:
        json.dump(s, f)
    os.replace(temp, path)
    return public_settings()
