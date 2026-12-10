#!/usr/bin/env bash
# Chạy cả 3 CMS + blog trên máy để phát triển.
#   ./dev.sh          CMS v1 :4400, CMS v2 :4500, CMS v3 :4411, blog :4321
#   ./dev.sh blog     chỉ blog
#   ./dev.sh cms      chỉ CMS v1 (hoặc: v1)
#   ./dev.sh v2       chỉ Reelroom CMS v2 (hoặc: cms-v2)
#   ./dev.sh v3       chỉ Drama Studio v3 (hoặc: cms-v3, studio)
# Đổi cổng: CMS_PORT, CMS_V2_PORT, CMS_V3_PORT, BLOG_PORT.
# Ctrl+C dừng các tiến trình do script này khởi động, không dừng server đã chạy sẵn.
# Bản dev dùng dữ liệu trong repo; bản prod (deploy.sh) chạy ở thư mục riêng.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
WHAT="${1:-all}"
case "$WHAT" in
  cms|v1) WHAT=cms ;;
  v2|cms-v2) WHAT=v2 ;;
  v3|cms-v3|studio) WHAT=v3 ;;
  all|blog) ;;
  *) echo "Cách dùng: $0 [all|blog|cms|v2|v3]" >&2; exit 1 ;;
esac
. "$ROOT/scripts/node.sh"
pick_node
echo "Node $(node -v) ($NODE_BIN)"
BLOG_PORT="${BLOG_PORT:-4321}"
CMS_PORT="${CMS_PORT:-4400}"
CMS_V2_PORT="${CMS_V2_PORT:-4500}"
CMS_V3_PORT="${CMS_V3_PORT:-4411}"
PIDS=()
URLS=()

# Chỉ dừng cây tiến trình do lần chạy này tạo ra (kể cả npx và bộ lọc log).
stop_tree() {
  local pid="$1" child
  for child in $(pgrep -P "$pid" 2>/dev/null || true); do stop_tree "$child"; done
  kill -TERM "$pid" 2>/dev/null || true
}
stop() {
  trap - INT TERM EXIT
  if [ "${#PIDS[@]}" -gt 0 ]; then
    echo; echo "Dừng..."
    for pid in "${PIDS[@]}"; do stop_tree "$pid"; done
    wait 2>/dev/null || true
  fi
}
trap stop EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
selected() { [ "$WHAT" = all ] || [ "$WHAT" = "$1" ]; }
available() {
  if port_busy "$2"; then
    echo "! Cổng $2 đang bận, bỏ qua $1 (đã chạy sẵn?). Đổi cổng bằng $3."
    return 1
  fi
}

# run <name> <dir> <cmd...>: chạy nền và thêm tên dịch vụ vào từng dòng log.
run() {
  local name="$1" dir="$2"; shift 2
  (
    # Không để Astro 7 tự chạy nền khi phát hiện môi trường AI agent.
    ( cd "$dir" && exec env -u CLAUDECODE -u AI_AGENT -u CLAUDE_CODE_ENTRYPOINT "$@" ) 2>&1 | sed -u "s/^/[$name] /"
  ) &
  PIDS+=("$!")
}

# Chuẩn bị trước khi khởi động bất kỳ server nào.
if selected cms && available 'CMS v1' "$CMS_PORT" CMS_PORT; then
  ensure_deps "$ROOT/cms"
  if [ ! -f "$ROOT/cms/.env" ]; then
    cp "$ROOT/cms/.env.example" "$ROOT/cms/.env"
    echo "! Đã tạo cms/.env từ mẫu. Đặt ADMIN_PASSWORD trong cms/.env rồi chạy lại."
    exit 1
  fi
fi
if selected v2 && available 'CMS v2' "$CMS_V2_PORT" CMS_V2_PORT; then
  ensure_deps "$ROOT/cms-v2"
  # Server Python phục vụ dist/: build lại để nhận thay đổi frontend mới nhất.
  (cd "$ROOT/cms-v2" && npm run build)
  V2_PYTHON=python3
  if [ -x "$ROOT/cms-v2/.venv/bin/python" ]; then V2_PYTHON="$ROOT/cms-v2/.venv/bin/python"; fi
  "$V2_PYTHON" -c 'import sys; assert sys.version_info >= (3, 10), "CMS v2 cần Python >= 3.10"'
fi
if selected v3 && available 'CMS v3' "$CMS_V3_PORT" CMS_V3_PORT; then
  ensure_deps "$ROOT/cms-v3"
  if [ ! -f "$ROOT/cms-v3/.env" ]; then cp "$ROOT/cms-v3/.env.example" "$ROOT/cms-v3/.env"; fi
fi
if selected blog && available blog "$BLOG_PORT" BLOG_PORT; then
  ensure_deps "$ROOT/blog"
fi

if selected blog; then
  URLS+=("Blog  : http://localhost:$BLOG_PORT")
  if ! port_busy "$BLOG_PORT"; then
    run blog "$ROOT/blog" npx astro dev --host --port "$BLOG_PORT"
  fi
fi
if selected cms; then
  URLS+=("CMS v1: http://localhost:$CMS_PORT")
  if ! port_busy "$CMS_PORT"; then
    # Truyện duyệt xong hiện ngay trên blog dev, không dùng cấu hình prod trong .env.
    run cms "$ROOT/cms" env BLOG_ENV=dev BLOG_URL_DEV="http://localhost:$BLOG_PORT" npx astro dev --host --port "$CMS_PORT"
  fi
fi
if selected v2; then
  URLS+=("CMS v2: http://localhost:$CMS_V2_PORT")
  if ! port_busy "$CMS_V2_PORT"; then
    run cms-v2 "$ROOT/cms-v2" env PORT="$CMS_V2_PORT" "$V2_PYTHON" -u app.py
  fi
fi
if selected v3; then
  URLS+=("CMS v3: http://127.0.0.1:$CMS_V3_PORT")
  if ! port_busy "$CMS_V3_PORT"; then
    run cms-v3 "$ROOT/cms-v3" env PORT="$CMS_V3_PORT" node --env-file-if-exists=.env server.mjs
  fi
fi

echo
printf '  %s\n' "${URLS[@]}"
if [ "${#PIDS[@]}" -eq 0 ]; then
  echo "Không có gì mới để chạy (các cổng đều đang bận)."
  exit 0
fi
echo "  Ctrl+C để dừng."
wait
