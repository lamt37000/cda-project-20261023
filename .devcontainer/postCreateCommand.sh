#!/bin/bash
set -euo pipefail

cd /workspace/frontend

# Restore Angular skills at the versions pinned in skills-lock.json (never upgrades them).
# To upgrade: `npx skills update` in frontend/, then commit skills-lock.json.
npx --yes skills install --frozen-lockfile --agent claude-code

# Serena MCP server is pre-installed in the Dockerfile (`uv tool install`)
# and registered in frontend/.mcp.json (committed to git).