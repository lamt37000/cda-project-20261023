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
3. On first launch, the image is built and dependencies are installed automatically (`.devcontainer/start.sh`). Wait for it to finish.
4. The dev server starts by itself (same script), so you do not need to run `npm start`. Its logs are in `/tmp/ng-serve.log` inside the container.
5. Open http://localhost:4200 in your browser

### Getting started with Docker Compose (no IDE needed)

From the repository root:

```bash
docker compose -f .devcontainer/docker-compose.yaml up -d --build
```

The container installs the dependencies if `frontend/package-lock.json` changed, then starts `ng serve` on its own. Wait a minute on the first run, then open http://localhost:4200.

```bash
# Follow the start-up logs
docker compose -f .devcontainer/docker-compose.yaml logs -f app

# Follow the Angular dev server logs
docker compose -f .devcontainer/docker-compose.yaml exec app tail -f /tmp/ng-serve.log

# Open a shell in the container (run lint, tests, build here)
docker compose -f .devcontainer/docker-compose.yaml exec app bash

# Stop (keeps node_modules)
docker compose -f .devcontainer/docker-compose.yaml down
```

On Linux, your user must be in the `docker` group, otherwise prefix the commands with `sudo`. Port 4200 must be free on your machine.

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
| `postCreateCommand.sh` | Runs once after the container is created (restores Angular skills from `skills-lock.json`) |
| `start.sh` | Runs on every start from the compose `command`: `npm install` if the lockfile changed, then `ng serve` |

### Common tasks

- **After changing `devcontainer.json` or `Dockerfile`**: run "Dev Containers: Rebuild Container"
- **To reset `node_modules`**: stop the container, delete the `frontend-node-modules` volume, then rebuild
- **Line endings**: `.gitattributes` enforces LF (also on Windows)

## Browser database (SQL)

There is no backend yet. Until the API exists, the front reads a **SQLite database that runs in the browser** ([sql.js](https://sql.js.org), WebAssembly). Angular cannot talk to MySQL directly (no TCP from a browser, credentials exposed to every user), so this is SQLite, not MySQL.

- **Dump**: `frontend/public/db/dump.sql` holds the schema (22 tables) and fictional seed data taken from the mocks in `src/app/services/mock/`. It is the single source of truth for the browser database.
- **Generation**: nothing to run. At first use, `SqlDatabase` (`frontend/src/app/services/data/sql/sql-database.ts`) fetches `db/dump.sql`, loads `sql-wasm.wasm` (copied from `node_modules/sql.js` by `angular.json`) and builds an in-memory database.
- **Reset**: the database lives in memory, so reloading the page rebuilds it from the dump. To change the schema or the data, edit `dump.sql` and reload.
- **Data access contract**: each entity gets an abstract class (e.g. `RoomService`) describing its operations from `CrudService<T>` (`frontend/src/app/services/data/crud.service.ts`, methods return `Promise`), with two implementations (`RoomSqlService`, `RoomApiService`) that extend it. Two functions, `provideSqlData()` and `provideApiData()` (`services/data/provide-data.ts`), map each abstract class to its implementation: `app.config.ts` calls one of them (SQL today, API with `HttpClient` + `firstValueFrom()` later) and components call `inject(RoomService)`, with no change when the implementation changes.
- **SQL rules**: always bind values with `?` and the `params` argument, never concatenate them into the query.
- **Updating the schema**: the schema comes from a `mysqldump --no-data` export of the MySQL database. To refresh it, export again and convert for SQLite: drop `ENGINE=`/`CHARSET`/`COLLATE`, turn `AUTO_INCREMENT` ids into `INTEGER PRIMARY KEY`, `tinyint(1)` into `BOOLEAN`, `UNIQUE KEY` into `UNIQUE`, drop plain `KEY` indexes and `flyway_schema_history`. Keep the seed `INSERT`s (parents before children: foreign keys are enforced at load time).
- **Limits (SQLite is not MySQL)**: types are loosely enforced (a `varchar(10)` accepts longer text), and JSON columns (`tags`, `recommendations`) are plain text. Foreign keys are enforced (`PRAGMA foreign_keys = ON`) and the schema has no `ON DELETE CASCADE`, so deleting a row that is still referenced is rejected. Never put real personal data or password hashes in the dump.

### Test accounts

There is no authentication yet: nobody logs in, and the seed accounts have no password (their hash is `'!'`, which matches nothing; never put real or hard-coded passwords in the dump or here). The signed-in user is mocked by `UserMock` (`frontend/src/app/services/user-mock.ts`, Ludovic FORESTIER, `MANAGER` by default), and its **role** decides which layout and pages are reachable (`roleGuard`). To test another role, change the `role` in the initial `signal<User>(...)` of `UserMock` (or call `setUser(...)`) and reload.

The seed persons below cover every role; they are what `/backoffice/users` lists.

| Role (`UserMock`) | Seed account | Email |
| --- | --- | --- |
| `OWNER` (Patron) | Garnier Hélène (10) | `helene.garnier@mail.fr` |
| `MANAGER` | Petit Thomas (3) | `thomas.petit@mail.fr` |
| `ADMIN` (Administrateur) | Admin Alex (31) | `alex.admin@mail.fr` |
| `COACH` | Martin Sophie (2) | `sophie.martin@mail.fr` |
| `MEMBER` (Adhérent) | Dupont Jean (1) | `jean.dupont@mail.fr` |

Edge cases for the users page (person ids in brackets):

| Case | Seed persons |
| --- | --- |
| Inactive person (and account) | Leroy Paul (5) |
| Inactive person, active account | Girard Hugo (13), Mathieu Zoé (24) |
| Active person, inactive account | Muller Manon (18) |
| Person without account (no role) | Lopez Julie (28) |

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

Angular skills (`frontend/.claude/skills/`) are not committed: the Dev Container's `postCreateCommand.sh` restores them at the versions pinned in `frontend/skills-lock.json` (`npx skills install`). To upgrade them, run `npx skills update` in `frontend/` and commit `skills-lock.json`.
