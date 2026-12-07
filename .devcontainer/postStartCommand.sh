#!/bin/bash
# Runs on every container start (postStartCommand):
# 1. reinstall dependencies only if package-lock.json changed
# 2. start the Angular dev server in the background if it is not already running
# Never blocks the container: failures are logged, not fatal.
set -uo pipefail

cd /workspace/frontend

# Serialize runs: docker compose and the IDE can both trigger this script at start.
exec 9> /tmp/post-start.lock
flock 9

stamp="node_modules/.package-lock.sha256"
current="$(sha256sum package-lock.json | cut -d' ' -f1)"

if [ "$(cat "$stamp" 2>/dev/null)" != "$current" ]; then
  echo "[postStart] Installing dependencies..."
  # `npm install` rather than `npm ci`: node_modules is a Docker volume mount point,
  # and `npm ci` removing the directory itself can fail with EBUSY.
  if npm install --no-audit --no-fund; then
    echo "$current" > "$stamp"
  else
    echo "[postStart] npm install failed, see output above."
  fi
fi

if pgrep -f "ng serve" > /dev/null; then
  echo "[postStart] Dev server already running."
else
  echo "[postStart] Starting dev server (logs: /tmp/ng-serve.log)..."
  # 9>&- : the dev server must not inherit (and keep holding) the lock
  setsid nohup npm start 9>&- > /tmp/ng-serve.log 2>&1 < /dev/null &
fi
