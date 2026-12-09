#!/bin/bash
set -euo pipefail

cd /workspace/frontend

npx --yes skills add https://github.com/angular/skills --agent claude-code --yes

# Serena MCP server is pre-installed in the Dockerfile (`uv tool install`)
# and registered in frontend/.mcp.json (committed to git).