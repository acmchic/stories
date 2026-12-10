#!/usr/bin/env bash
# Deploy production:
#   Mac:   blog → Cloudflare Workers tại https://$BLOG_DOMAIN; CMS → launchd + Cloudflare Tunnel tại https://$CMS_DOMAIN
#   Linux: blog → nginx phục vụ blog/dist; CMS → pm2, nginx proxy; SSL bằng certbot (chạy bằng root)
#
#   ./deploy.sh          deploy cả CMS và blog
#   ./deploy.sh blog     chỉ build + đẩy blog
#   ./deploy.sh cms      chỉ cập nhật CMS (+ tunnel)
#   ./deploy.sh status   xem trạng thái dịch vụ
#   ./deploy.sh stop     dừng CMS, worker, tunnel trên Mac
#
# Bản prod nằm ở $PROD_DIR (mặc định ~/stories-prod), tách khỏi repo dev:
#   - lần đầu: copy toàn bộ repo, kể cả stories/ (truyện), cms/.env, blog/.env
#   - các lần sau: chỉ cập nhật code; KHÔNG đụng stories/, .env, truyện đã đăng (blog/seed, blog/src/content, covers)
# Không có bí mật nào trong repo: mật khẩu ở cms/.env, đăng nhập Cloudflare do wrangler/cloudflared tự lưu trong ~.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
. "$ROOT/scripts/node.sh"
[ -f "$ROOT/deploy.env" ] && . "$ROOT/deploy.env"

BLOG_DOMAIN="${BLOG_DOMAIN:-story.teebravo.com}"
CMS_DOMAIN="${CMS_DOMAIN:-cms.teebravo.com}"
PROD_DIR="${PROD_DIR:-$HOME/stories-prod}"
CMS_PROD_PORT="${CMS_PROD_PORT:-4410}"
WORKER_NAME="${WORKER_NAME:-velvet-tales-blog}"
TUNNEL_NAME="${TUNNEL_NAME:-stories-cms}"
LABEL="com.teebravo.stories"
AGENTS="$HOME/Library/LaunchAgents"
LOGS="$HOME/Library/Logs/stories"
WRANGLER="${WRANGLER:-npx --yes wrangler@4}"
WHAT="${1:-all}"

say()  { printf '\n\033[1m▸ %s\033[0m\n' "$*"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$*"; }
die()  { printf '  \033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
is_mac() { [ "$(uname)" = Darwin ]; }

# ---------- launchd ----------
# bootout returns before launchd has fully removed the job; bootstrapping too soon fails with "5: Input/output error".
agent_stop() {
  is_mac || { pm2 delete "stories-$1" >/dev/null 2>&1 || true; return 0; }
  local t="gui/$(id -u)/$LABEL.$1" i
  launchctl bootout "$t" 2>/dev/null || true
  for i in 1 2 3 4 5 6 7 8 9 10; do launchctl print "$t" >/dev/null 2>&1 || return 0; sleep 1; done
}
# agent_start <name> <workdir> <program> [args...]  (env: AGENT_ENV="K=V K=V")
agent_start() {
  local name="$1" dir="$2"; shift 2
  if ! is_mac; then
    agent_stop "$name"
    (cd "$dir" && env PATH="$NODE_DIR:$PATH" ${AGENT_ENV:-} pm2 start "$1" --name "stories-$name" --interpreter none -- "${@:2}" >/dev/null)
    pm2 save >/dev/null
    ok "$name chạy nền (pm2 logs stories-$name)"; return
  fi
  local plist="$AGENTS/$LABEL.$name.plist" args="" envs="" kv
  for a in "$@"; do args+="    <string>$a</string>"$'\n'; done
  for kv in PATH="$NODE_DIR:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" ${AGENT_ENV:-}; do
    envs+="    <key>${kv%%=*}</key><string>${kv#*=}</string>"$'\n'
  done
  mkdir -p "$AGENTS" "$LOGS"
  cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL.$name</string>
  <key>WorkingDirectory</key><string>$dir</string>
  <key>ProgramArguments</key><array>
$args  </array>
  <key>EnvironmentVariables</key><dict>
$envs  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$LOGS/$name.log</string>
  <key>StandardErrorPath</key><string>$LOGS/$name.log</string>
</dict></plist>
PLIST
  agent_stop "$name"
  local i
  for i in 1 2 3; do
    launchctl bootstrap "gui/$(id -u)" "$plist" 2>/dev/null && break
    [ "$i" = 3 ] && die "launchd không nạp được $name. Xem: launchctl print gui/$(id -u)/$LABEL.$name; log: $LOGS/$name.log"
    agent_stop "$name"; sleep 2
  done
  ok "$name chạy nền (log: $LOGS/$name.log)"
}

# ---------- code sync ----------
sync_prod() {
  say "Đồng bộ code sang $PROD_DIR"
  command -v rsync >/dev/null || die "Thiếu rsync"
  local dirty; dirty="$(git -C "$ROOT" status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
  if [ "$dirty" != 0 ]; then warn "Repo có $dirty file chưa commit, vẫn deploy đúng bản đang có trên máy."; fi
  local common=(--exclude .git/ --exclude node_modules/ --exclude dist/ --exclude .astro/ --exclude .wrangler/ --exclude deploy.env)
  if [ ! -d "$PROD_DIR" ]; then
    warn "Lần deploy đầu: copy cả stories/ và .env từ repo dev."
    mkdir -p "$PROD_DIR"
    rsync -a "${common[@]}" "$ROOT/" "$PROD_DIR/"
  else
    rsync -a --delete "${common[@]}" \
      --exclude /stories/ --exclude /cms/data/ --exclude /cms/.env --exclude /blog/.env --exclude /blog/wrangler.jsonc \
      --exclude /blog/seed/ --exclude /blog/src/content/ --exclude /blog/src/assets/covers/ \
      "$ROOT/" "$PROD_DIR/"
  fi
  ok "code đã cập nhật"
}

# ---------- blog ----------
deploy_blog() {
  local B="$PROD_DIR/blog"
  say "Blog → https://$BLOG_DOMAIN"
  ensure_deps "$B"
  env_set "$B/.env" SITE_URL "https://$BLOG_DOMAIN"
  if [ -z "$(env_get "$B/.env" PUBLIC_CONTACT_EMAIL)" ]; then
    read -r -p "  Email liên hệ hiện trên trang Contact/Privacy (AdSense bắt buộc): " mail
    [ -n "$mail" ] || die "Cần email liên hệ (PUBLIC_CONTACT_EMAIL trong $B/.env)"
    env_set "$B/.env" PUBLIC_CONTACT_EMAIL "$mail"
  fi
  if [ -z "$(env_get "$B/.env" PUBLIC_ADSENSE_CLIENT)" ]; then warn "Chưa có PUBLIC_ADSENSE_CLIENT trong $B/.env: chưa hiện quảng cáo, ads.txt để trống."; fi

  if is_mac; then
  cat > "$B/wrangler.jsonc" <<JSON
// Sinh bởi deploy.sh. Blog tĩnh: Worker chỉ phục vụ file trong dist/ (không có code server).
{
  "name": "$WORKER_NAME",
  "compatibility_date": "2026-12-01",
  "assets": { "directory": "./dist", "not_found_handling": "404-page", "html_handling": "force-trailing-slash" },
  "routes": [{ "pattern": "$BLOG_DOMAIN", "custom_domain": true }],
  "workers_dev": false
}
JSON
  (cd "$B" && $WRANGLER whoami 2>/dev/null | grep -qi "logged in") || { warn "Đăng nhập Cloudflare (mở trình duyệt)..."; (cd "$B" && $WRANGLER login); }
  fi
  rm -rf "$B/dist"
  (cd "$B" && npm run --silent seed && npm run --silent build) | grep -E "✓|⚠|✗|error|page\(s\) built" || true
  [ -f "$B/dist/index.html" ] || die "Build blog lỗi"
  if is_mac; then (cd "$B" && $WRANGLER deploy); else setup_nginx; fi
  ok "blog đã lên https://$BLOG_DOMAIN"
}

# ---------- cms ----------
deploy_cms() {
  local C="$PROD_DIR/cms"
  say "CMS → https://$CMS_DOMAIN (cổng nội bộ $CMS_PROD_PORT)"
  [ -f "$C/.env" ] || cp "$C/.env.example" "$C/.env"
  local pw; pw="$(env_get "$C/.env" ADMIN_PASSWORD)"
  { [ -z "$pw" ] || [ "$pw" = change-me ]; } && die "Đặt ADMIN_PASSWORD mạnh trong $C/.env rồi chạy lại (CMS sẽ mở ra Internet)."
  if [ "${#pw}" -lt 12 ]; then warn "ADMIN_PASSWORD ngắn hơn 12 ký tự. CMS mở ra Internet, nên đổi mật khẩu dài hơn."; fi
  env_set "$C/.env" BLOG_DIR ../blog
  env_set "$C/.env" BLOG_ENV live
  env_set "$C/.env" BLOG_URL_LIVE "https://$BLOG_DOMAIN"
  if is_mac; then env_set "$C/.env" BLOG_DEPLOY_CMD "$WRANGLER deploy"; else env_set "$C/.env" BLOG_DEPLOY_CMD ""; fi
  local cl; cl="$(env_get "$C/.env" CLAUDE_BIN)"; cl="${cl:-claude}"
  command -v "$cl" >/dev/null 2>&1 || [ -x "$cl" ] || warn "Không thấy Claude Code ($cl): CMS sẽ không viết truyện được. Đặt CLAUDE_BIN trong $C/.env."

  ensure_deps "$C"
  (cd "$C" && npm run --silent build) | tail -3
  [ -f "$C/dist/server/entry.mjs" ] || die "Build CMS lỗi"

  for t in yt-dlp ffmpeg; do command -v "$t" >/dev/null || warn "Thiếu $t: CMS không đọc được reel. Cài: brew install $t"; done
  command -v mlx_whisper >/dev/null || [ -x "$HOME/.venvs/mlx-whisper/bin/mlx_whisper" ] \
    || warn "Thiếu mlx-whisper: python3 -m venv ~/.venvs/mlx-whisper && ~/.venvs/mlx-whisper/bin/pip install mlx-whisper"
  agent_stop worker # the old source worker (agent-browser) is gone; the CMS runs every step itself
  AGENT_ENV="HOST=127.0.0.1 PORT=$CMS_PROD_PORT NODE_ENV=production" agent_start cms "$C" "$NODE_BIN" dist/server/entry.mjs
  for i in $(seq 1 20); do curl -fsS -o /dev/null "http://127.0.0.1:$CMS_PROD_PORT/login" && break; sleep 1; done
  curl -fsS -o /dev/null "http://127.0.0.1:$CMS_PROD_PORT/login" && ok "CMS trả lời tại 127.0.0.1:$CMS_PROD_PORT" || die "CMS không lên, xem $LOGS/cms.log"
  if is_mac; then setup_tunnel; else setup_nginx; fi
}

# Linux: one nginx file for both domains. Written once; certbot then adds SSL to it, so later deploys leave it alone.
setup_nginx() {
  local conf=/etc/nginx/conf.d/stories.conf
  if [ ! -f "$conf" ]; then
    say "nginx $BLOG_DOMAIN + $CMS_DOMAIN"
    cat > "$conf" <<NGINX
server {
  listen 80;
  server_name $BLOG_DOMAIN;
  root $PROD_DIR/blog/dist;
  error_page 404 /404.html;
  location / { try_files \$uri \$uri/ =404; }
}
server {
  listen 80;
  server_name $CMS_DOMAIN;
  client_max_body_size 50m;
  location / {
    proxy_pass http://127.0.0.1:$CMS_PROD_PORT;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 900s;
  }
}
NGINX
    nginx -t && systemctl reload nginx || { rm -f "$conf"; die "nginx config lỗi"; }
  fi
  grep -q ssl_certificate "$conf" && return 0
  certbot --nginx --non-interactive --agree-tos --redirect -d "$BLOG_DOMAIN" -d "$CMS_DOMAIN" \
    && ok "SSL đã cấp" || warn "certbot lỗi: kiểm tra DNS $BLOG_DOMAIN/$CMS_DOMAIN trỏ về server (Cloudflare để DNS only khi cấp lần đầu) rồi chạy lại."
}

setup_tunnel() {
  say "Cloudflare Tunnel $TUNNEL_NAME → $CMS_DOMAIN"
  if ! command -v cloudflared >/dev/null; then
    command -v brew >/dev/null || die "Cài cloudflared: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
    brew install cloudflared
  fi
  [ -f "$HOME/.cloudflared/cert.pem" ] || { warn "Đăng nhập Cloudflare cho tunnel, chọn zone teebravo.com..."; cloudflared tunnel login; }
  cloudflared tunnel info "$TUNNEL_NAME" >/dev/null 2>&1 || cloudflared tunnel create "$TUNNEL_NAME"
  local id; id="$(cloudflared tunnel list -o json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const t=JSON.parse(s).find(t=>t.name===process.argv[1]);console.log(t?t.id:"")})' "$TUNNEL_NAME")"
  [ -n "$id" ] || die "Không lấy được ID tunnel"
  cloudflared tunnel route dns "$TUNNEL_NAME" "$CMS_DOMAIN" 2>&1 | tail -1 || warn "Không tạo được DNS $CMS_DOMAIN (đã có bản ghi khác?). Xoá bản ghi cũ trên Cloudflare rồi chạy lại."
  local cfg="$HOME/.cloudflared/$TUNNEL_NAME.yml"
  cat > "$cfg" <<YML
tunnel: $id
credentials-file: $HOME/.cloudflared/$id.json
ingress:
  - hostname: $CMS_DOMAIN
    service: http://127.0.0.1:$CMS_PROD_PORT
  - service: http_status:404
YML
  agent_start tunnel "$HOME" "$(command -v cloudflared)" tunnel --no-autoupdate --config "$cfg" run
  sleep 5
  curl -fsS -o /dev/null "https://$CMS_DOMAIN/login" && ok "https://$CMS_DOMAIN đã mở" || warn "Chưa vào được https://$CMS_DOMAIN (DNS có thể cần 1-2 phút). Log: $LOGS/tunnel.log"
}

status() {
  if ! is_mac; then pm2 ls | grep stories- || echo "  (không có dịch vụ nào đang chạy)"; else launchctl list | grep "$LABEL" || echo "  (không có dịch vụ nào đang chạy)"; fi
  for u in "http://127.0.0.1:$CMS_PROD_PORT/login" "https://$CMS_DOMAIN/login" "https://$BLOG_DOMAIN/"; do
    printf '  %-45s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 8 "$u" || echo lỗi)"
  done
}

pick_node
echo "Node $(node -v) ($NODE_BIN)"
case "$WHAT" in
  all)    sync_prod; deploy_cms; deploy_blog ;;
  blog)   sync_prod; deploy_blog ;;
  cms)    sync_prod; deploy_cms ;;
  status) status; exit 0 ;;
  stop)   for n in tunnel worker cms; do agent_stop "$n"; done; ok "đã dừng"; exit 0 ;;
  *)      sed -n '2,12p' "$0"; exit 1 ;;
esac

say "Xong"
echo "  Blog: https://$BLOG_DOMAIN"
echo "  CMS : https://$CMS_DOMAIN   (bản prod ở $PROD_DIR, log: launchd $LOGS / pm2 logs)"
echo "  Truyện duyệt trên CMS prod sẽ tự build + đẩy blog (BLOG_ENV=live)."
