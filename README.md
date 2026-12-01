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

### 3. Shared agent instructions

Project rules for AI agents (commands, conventions, Git workflow) are in [AGENTS.md](AGENTS.md). GitHub Copilot reads `AGENTS.md` directly; `CLAUDE.md` imports it for Claude Code. Update `AGENTS.md` only, so every tool uses the same rules.

Instruction files are split by scope:

| File | Scope |
| --- | --- |
| `AGENTS.md` (imported by `/CLAUDE.md`) | Project-wide rules: Git workflow, language, commands, "Do not" list |
| `frontend/CLAUDE.md` | Angular / TypeScript coding rules only |

Do not write the same rule in both files; duplicated rules drift apart.

### 4. Where to start Claude Code

Claude Code treats the directory you start it in as the project root. That choice decides which settings, MCP servers and skills are loaded.

| | Started in `frontend/` | Started in `/workspace` (root) |
| --- | --- | --- |
| Root `CLAUDE.md` (→ `AGENTS.md`) | Loaded (parent directories are read too) | Loaded |
| `frontend/CLAUDE.md` | Loaded at startup | Loaded only when the agent touches files in `frontend/` |
| `frontend/.mcp.json` (angular-cli, serena) | Available | Not available |
| `frontend/.claude/skills/` (Angular skills) | Available | Not available |
| `.claude/settings.local.json` | Created in `frontend/.claude/` | Created in `/workspace/.claude/` |
| Memory and session history (`claude --resume`) | Stored for `frontend/` | Stored for the root (separate) |

Recommended usage:

- **Frontend development**: start in `frontend/` (`cd /workspace/frontend && claude`). Both the project rules and the Angular rules apply, and the MCP servers and skills are available. Root files such as `docs/DataDiagramV2.mmd` can still be read (you are asked for permission the first time).
- **Docs, `.github/`, `.devcontainer/`**: start in `/workspace`. The Angular tools are not needed there.
- **Tasks that touch both**: start in `frontend/`. Git works from either directory (same repository), so branches, commits and PRs can be done from there.
- To resume a previous session with `claude --resume`, start Claude Code in the same directory as that session.
- `.claude/settings.local.json` holds personal settings (e.g. approved MCP servers). Never commit it, wherever it is created.
