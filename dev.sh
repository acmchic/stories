#!/usr/bin/env bash
# Chạy CMS + blog trên máy để phát triển.
#   ./dev.sh          CMS http://localhost:4400 , blog http://localhost:4321 (+ worker đọc link Facebook nếu có)
#   ./dev.sh blog     chỉ blog
#   ./dev.sh cms      chỉ CMS (+ worker)
#   ./dev.sh v3       Drama Studio v3 http://127.0.0.1:4411
# Ctrl+C dừng tất cả. Bản dev dùng cms/data và blog/ của repo này; bản prod (deploy.sh) chạy ở thư mục riêng.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
. "$ROOT/scripts/node.sh"
pick_node
echo "Node $(node -v) ($NODE_BIN)"

WHAT="${1:-all}"
if [ "$WHAT" = v3 ] || [ "$WHAT" = studio ]; then
  ensure_deps "$ROOT/cms-v3"
  if [ ! -f "$ROOT/cms-v3/.env" ]; then cp "$ROOT/cms-v3/.env.example" "$ROOT/cms-v3/.env"; fi
  cd "$ROOT/cms-v3"
  exec node --env-file-if-exists=.env server.mjs
fi
BLOG_PORT="${BLOG_PORT:-4321}"
CMS_PORT="${CMS_PORT:-4400}"

# Ctrl+C / lỗi: dừng mọi tiến trình con (cùng process group với script).
# Astro 7 có thể tự chạy dev server ở chế độ nền (khi không có terminal), nên gọi thêm `astro dev stop`.
stop() {
  trap - INT TERM EXIT; echo; echo "Dừng..."
  for d in blog cms; do [ -d "$ROOT/$d/node_modules" ] && (cd "$ROOT/$d" && npx astro dev stop >/dev/null 2>&1 || true); done
  kill 0 2>/dev/null || true
}
trap stop INT TERM EXIT

port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }

# run <name> <dir> <cmd...>: start in background with a coloured prefix on every line
run() {
  local name="$1" dir="$2"; shift 2
  # Bỏ biến môi trường của AI agent: khi thấy chúng Astro 7 tự chạy nền và script mất log.
  ( cd "$dir" && exec env -u CLAUDECODE -u AI_AGENT -u CLAUDE_CODE_ENTRYPOINT "$@" ) 2>&1 | sed -u "s/^/[$name] /" &
}

if [ "$WHAT" = all ] || [ "$WHAT" = blog ]; then
  ensure_deps "$ROOT/blog"
  if port_busy "$BLOG_PORT"; then echo "! Cổng $BLOG_PORT đang bận, bỏ qua blog (đã chạy sẵn?)"; else
    run blog "$ROOT/blog" npx astro dev --host --port "$BLOG_PORT"
  fi
fi

if [ "$WHAT" = all ] || [ "$WHAT" = cms ]; then
  ensure_deps "$ROOT/cms"
  if [ ! -f "$ROOT/cms/.env" ]; then
    cp "$ROOT/cms/.env.example" "$ROOT/cms/.env"
    echo "! Đã tạo cms/.env từ mẫu. Đặt ADMIN_PASSWORD trong cms/.env rồi chạy lại."; exit 1
  fi
  # Ép chế độ dev cho phiên này (cms/.env không ghi đè biến đã export): truyện duyệt xong hiện ngay trên blog dev.
  export BLOG_ENV=dev BLOG_URL_DEV="http://localhost:$BLOG_PORT"
  if port_busy "$CMS_PORT"; then
    echo "! Cổng $CMS_PORT đã có CMS khác chạy sẵn (vd: npm start cũ), dùng luôn bản đó. Muốn chạy bản dev: tắt nó, hoặc CMS_PORT=4401 ./dev.sh"
    echo "  Xem tiến trình đang giữ cổng: lsof -nP -iTCP:$CMS_PORT -sTCP:LISTEN"
  else
    run cms "$ROOT/cms" npx astro dev --host --port "$CMS_PORT"
    if grep -q '"worker"' "$ROOT/cms/package.json"; then run worker "$ROOT/cms" npm run --silent worker; fi
  fi
fi

if [ -z "$(jobs -p)" ]; then echo "Không có gì mới để chạy (các cổng đều đang bận)."; trap - INT TERM EXIT; exit 0; fi
sleep 4
echo
echo "  CMS : http://localhost:$CMS_PORT"
echo "  Blog: http://localhost:$BLOG_PORT"
echo "  Ctrl+C để dừng."
wait
