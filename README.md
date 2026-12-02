# CDA project of Greta Centre val de Loire.

## Development environment (Dev Container)

Development happens inside a Dev Container, so every member uses the same Node.js and package versions.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or a compatible Docker environment)
- [VS Code](https://code.visualstudio.com/)
- The VS Code extension [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)

### Getting started

1. Clone the repository and open it in VS Code
   ```bash
   git clone <repository-url>
   code <repository-name>
   ```
2. Open the Command Palette (`Ctrl/Cmd + Shift + P`) and run **"Dev Containers: Reopen in Container"**
3. On first launch, the image is built and `npm ci` runs automatically (`.devcontainer/postCreateCommand.sh`). Wait for it to finish.
4. Start the frontend from a terminal inside the container
   ```bash
   cd /workspace/frontend
   npm start
   ```
5. Open http://localhost:4200 in your browser

### Container overview

| Item | Value |
| --- | --- |
| Base image | `node:22-bookworm-slim` |
| User | `node` |
| Workspace | `/workspace` (the whole repository is mounted) |
| `node_modules` | Stored in the Docker volume `frontend-node-modules` (not created on the host) |
| Forwarded port | `4200` (Angular dev server) |
| VS Code extensions | Angular Language Service, ESLint, Prettier, Git Graph |

Configuration files live in `.devcontainer/`:

| File | Purpose |
| --- | --- |
| `devcontainer.json` | Main Dev Container settings (extensions, env vars, mounts) |
| `docker-compose.yaml` | Service, volume and port definitions |
| `Dockerfile` | Image definition |
| `postCreateCommand.sh` | Runs after the container is created (`npm ci`) |

### Common tasks

- **After changing `devcontainer.json` or `Dockerfile`**: run "Dev Containers: Rebuild Container"
- **To reset `node_modules`**: stop the container, delete the `frontend-node-modules` volume, then rebuild
- **Line endings**: `.gitattributes` enforces LF (also on Windows)

## AI tools setup (Claude Code / GitHub Copilot, etc.)

AI tools are **not installed in the project's Dev Container**. Since each member uses different tools, everyone adds their own through their VS Code **user settings**.

### 1. Add your tools

Add what you need to your VS Code user settings (`settings.json` — Command Palette → "Preferences: Open User Settings (JSON)"). Features and extensions listed here are installed automatically in every Dev Container you open.

**Example for Claude Code:**

```jsonc
{
  "dev.containers.defaultFeatures": {
    "ghcr.io/anthropics/devcontainer-features/claude-code:1": {}
  },
  "dev.containers.defaultExtensions": [
    "anthropic.claude-code"
  ]
}
```

**Example for GitHub Copilot:**

```jsonc
{
  "dev.containers.defaultExtensions": [
    "GitHub.copilot",
    "GitHub.copilot-chat"
  ]
}
```

The Copilot extension signs in with your GitHub account through VS Code on the host, so you don't need to log in again inside the container. If you also want the Copilot CLI, run `npm install -g @github/copilot` inside the container.

After adding or changing these settings, run "Dev Containers: Rebuild Container" to apply them.

### 2. Persisting credentials

To avoid logging in again every time the container is rebuilt, each tool's config directory is stored in a Docker volume (see `mounts` / `containerEnv` in `devcontainer.json`).

| Tool | Env variable | Path in container | Volume name |
| --- | --- | --- | --- |
| Claude Code | `CLAUDE_CONFIG_DIR` | `/home/node/.claude` | `claude-code-config-<devcontainerId>` |
| GitHub Copilot CLI | – | `/home/node/.copilot` | `copilot-config-<devcontainerId>` |

- Log in once inside the container on first use (e.g. run `claude` and follow the prompts)
- Volumes for tools you don't use simply stay empty and have no effect
- To reset your login, delete the corresponding volume in Docker
- Credentials are stored only in the volumes and are never committed to the repository

### 3. Shared agent instructions and MCP servers

All AI context (project rules, Angular / TypeScript conventions, MCP list) lives in [AGENTS.md](AGENTS.md). GitHub Copilot, Cursor and Claude Code read it directly. Claude Code only does so when there is no `CLAUDE.md` in the working directory or above it, and it requires Claude Code v2.1.277 or later, so **do not add a `CLAUDE.md`** and keep Claude Code up to date. **Edit `AGENTS.md` only.**

MCP servers are configured at the repository root, one file per tool (same content, keep them in sync):

| Tool | File |
| --- | --- |
| Claude Code | `.mcp.json` |
| GitHub Copilot (VS Code) | `.vscode/mcp.json` |
| Cursor | `.cursor/mcp.json` |

Current servers: `angular-cli` (official Angular CLI MCP, read-only) and `serena` (code navigation, installed in the Dev Container). Both target `frontend/`, so they work wherever the agent is started. Claude Code asks you to approve project MCP servers the first time.

Angular skills (`frontend/.claude/skills/`) are installed by the Dev Container's `postCreateCommand.sh`.
