#!/bin/sh
set -eu
cd "$(dirname "$0")"
command -v ffmpeg >/dev/null || { echo 'Cần cài FFmpeg trước: brew install ffmpeg'; exit 1; }
command -v yt-dlp >/dev/null || { echo 'Cần cài yt-dlp trước: brew install yt-dlp'; exit 1; }
python3 -m venv .venv
.venv/bin/python -m pip install 'rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video'
npm ci
npm run build
.venv/bin/rea-video --help >/dev/null
echo 'Cài đặt hoàn tất. Chạy ./start.sh rồi mở http://localhost:4500'
