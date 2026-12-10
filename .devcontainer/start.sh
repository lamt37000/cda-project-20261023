#!/bin/bash
# Runs on every container start, from the compose `command` (docker-compose.yaml) only:
# 1. reinstall dependencies only if package-lock.json changed
# 2. start the Angular dev server in the background if it is not already running
# Never blocks the container: failures are logged, not fatal.
set -uo pipefail

cd /workspace/frontend

stamp="node_modules/.package-lock.sha256"
current="$(sha256sum package-lock.json | cut -d' ' -f1)"

if [ "$(cat "$stamp" 2>/dev/null)" != "$current" ]; then
  echo "[start] Installing dependencies..."
  # `npm install` rather than `npm ci`: node_modules is a Docker volume mount point,
  # and `npm ci` removing the directory itself can fail with EBUSY.
  if npm install --no-audit --no-fund; then
    echo "$current" > "$stamp"
  else
    echo "[start] npm install failed, see output above."
  fi
fi

if pgrep -f "ng serve" > /dev/null; then
  echo "[start] Dev server already running."
else
  echo "[start] Starting dev server (logs: /tmp/ng-serve.log)..."
  setsid nohup npm start > /tmp/ng-serve.log 2>&1 < /dev/null &
fi
