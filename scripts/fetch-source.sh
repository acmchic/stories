#!/usr/bin/env bash
# Read a reel so Claude can see it: frames as grid images + spoken lines as text. No API, runs on the Mac.
#   scripts/fetch-source.sh <dir> [reel-url]
# <dir>/video.<ext> may already be there (uploaded by hand when Facebook blocks the download).
# Writes into <dir>: video.info.json (caption etc., when downloaded), grid-NN.jpg, transcript.txt. The video is deleted at the end.
set -euo pipefail
dir="$1"; url="${2:-}"
cd "$dir"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

find_video() { ls video.* 2>/dev/null | grep -v '\.json$' | head -1 || true; }
video="$(find_video)"
if [ -z "$video" ]; then
  [ -n "$url" ] || { echo "Không có link reel hay file video" >&2; exit 2; }
  dl() { yt-dlp -q --no-warnings --no-playlist -f 'b[height<=720]/bv*[height<=720]+ba/b' --write-info-json -o 'video.%(ext)s' "$@" "$url"; }
  # Public first; Facebook often wants a login, then use the Chrome session on this Mac.
  dl 2>/dev/null || dl --cookies-from-browser chrome \
    || { echo "yt-dlp không tải được reel (Facebook chặn hoặc cần đăng nhập Chrome). Tải video về máy rồi tải lên ở form." >&2; exit 3; }
  video="$(find_video)"
fi
[ -n "$video" ] || { echo "Không thấy file video sau khi tải" >&2; exit 3; }
trap 'rm -f "$video" audio.wav' EXIT

# About 1 frame every 2 s, at most 48 frames, 12 per grid (4 across, 3 down, read left to right, top to bottom).
dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$video" 2>/dev/null || echo 60)"
fps="$(awk -v d="${dur:-60}" 'BEGIN { f = 0.5; if (d * f > 48) f = 48 / d; print f }')"
rm -f grid-*.jpg
ffmpeg -v error -y -i "$video" -vf "fps=$fps,scale=320:-2,tile=4x3" -q:v 4 grid-%02d.jpg

# Spoken lines. A reel without an audio track gets an empty transcript (Claude then relies on frames and caption).
: > transcript.txt
if ffmpeg -v error -y -i "$video" -vn -ac 1 -ar 16000 audio.wav 2>/dev/null && [ -s audio.wav ]; then
  whisper="${WHISPER_BIN:-$(command -v mlx_whisper || echo "$HOME/.venvs/mlx-whisper/bin/mlx_whisper")}"
  [ -x "$whisper" ] || { echo "Thiếu mlx_whisper. Cài: python3 -m venv ~/.venvs/mlx-whisper && ~/.venvs/mlx-whisper/bin/pip install mlx-whisper" >&2; exit 4; }
  "$whisper" audio.wav --model "${WHISPER_MODEL:-mlx-community/whisper-small-mlx}" -f txt -o . --verbose False >/dev/null
  mv -f audio.txt transcript.txt
fi
echo "ok: $(ls grid-*.jpg | wc -l | tr -d ' ') grid, $(wc -w < transcript.txt | tr -d ' ') từ lời thoại, ${dur%.*}s"
