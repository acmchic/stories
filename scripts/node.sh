# Sourced by dev.sh and deploy.sh: put a Node >= 22.23.4 first on PATH (Astro 7 needs it).
# ServBay / old Homebrew shims are often first on PATH with an older Node, so look in the usual places.
NODE_MIN="22.23.4"

_node_ok() { # $1 = node binary
  [ -x "$1" ] || return 1
  local v; v="$("$1" -v 2>/dev/null | sed 's/^v//')" || return 1
  [ "$(printf '%s\n%s\n' "$NODE_MIN" "$v" | sort -V | head -1)" = "$NODE_MIN" ]
}

pick_node() {
  local c
  for c in "${NODE_BIN:-}" "$(command -v node 2>/dev/null)" \
           /opt/homebrew/opt/node@22/bin/node /opt/homebrew/bin/node /usr/local/opt/node@22/bin/node /usr/local/bin/node \
           $(ls -d "$HOME"/.nvm/versions/node/v2*/bin/node 2>/dev/null | sort -rV); do
    if [ -n "$c" ] && _node_ok "$c"; then
      NODE_BIN="$c"; NODE_DIR="$(dirname "$c")"; export PATH="$NODE_DIR:$PATH"
      return 0
    fi
  done
  echo "✗ Cần Node >= $NODE_MIN. Cài: brew install node@22  (hoặc đặt NODE_BIN=/duong/dan/node)" >&2
  return 1
}

# Install deps when node_modules is missing or older than package-lock.json.
ensure_deps() { # $1 = dir
  if [ ! -d "$1/node_modules" ] || [ "$1/package-lock.json" -nt "$1/node_modules" ]; then
    echo "→ npm install ($1)"
    (cd "$1" && npm install --no-audit --no-fund) && touch "$1/node_modules"
  fi
}

# Set KEY=VALUE in an env file (replace if present, append if not). Values are written as-is.
env_set() { # $1 file, $2 key, $3 value
  local f="$1" k="$2" v="$3" tmp
  touch "$f"; tmp="$(mktemp)"
  awk -v k="$k" -v v="$v" 'BEGIN{d=0} $0 ~ "^"k"=" {print k"="v; d=1; next} {print} END{if(!d) print k"="v}' "$f" > "$tmp"
  cat "$tmp" > "$f"; rm -f "$tmp"
}
env_get() { # $1 file, $2 key
  [ -f "$1" ] && sed -n "s/^$2=//p" "$1" | tail -1 | sed -e 's/^"//' -e 's/"$//'
}
