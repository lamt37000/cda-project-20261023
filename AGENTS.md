# AGENTS.md

Instructions for AI coding agents (Claude Code, GitHub Copilot, etc.) working in this repository.
Human-oriented setup is in [README.md](README.md).

## Project

- CDA training project of Greta Centre Val de Loire.
- Specifications: `docs/CAHIER DES CHARGES V4 - 1er novembre 2026.pdf` (French).
- Data model: `docs/DataDiagramV2.mmd` (Mermaid ER diagram). Check it before adding entities, fields or forms.
- The team and product domain are French-speaking. Code, identifiers and commit messages are in English; user-facing UI text is in French unless an issue says otherwise.

## Repository layout

```
.devcontainer/   Dev Container (Docker Compose, Node 22)
.github/         PR template and User Story issue template
docs/            Specifications and data diagram
frontend/        Angular 22 application (standalone components, signals)
```

There is no backend yet. Do not invent API endpoints or a database layer unless the task asks for it.

## Environment

- Everything runs inside the Dev Container. Run commands from `/workspace/frontend`.
- `node_modules` lives in a Docker volume. Install packages with `npm install <pkg>` inside the container, never on the host.
- Use `npm` only (`packageManager: npm@10`). Do not add `yarn.lock` or `pnpm-lock.yaml`.
- Do not change `.devcontainer/` unless the task is about the dev environment; changes there need a container rebuild for every team member.

## Commands (in `frontend/`)

| Purpose | Command |
| --- | --- |
| Dev server (http://localhost:4200) | `npm start` |
| Build | `npm run build` |
| Unit tests (Vitest) | `npm test` |
| Lint (ESLint + angular-eslint) | `npm run lint` |
| Format | `npx prettier --write <files>` |

Before you consider a change done, run `npm run lint`, `npm test` and `npm run build` and make sure they pass.

## Code conventions

- Follow the existing config: `.editorconfig` (2 spaces, LF, UTF-8) and `.prettierrc` (single quotes, `printWidth` 100).
- Keep component styles small: the production budget is 4 kB (warning) / 8 kB (error) per component style.
- Add or update a `*.spec.ts` test next to the code you change.

### TypeScript

- Use strict type checking.
- `type` and `interface` are both allowed (the ESLint rule `consistent-type-definitions` is off). Use `interface` for contracts that are implemented by classes (e.g. `CrudService`), `type` otherwise.
- Prefer type inference when the type is obvious.
- Avoid `any`; use `unknown` when the type is uncertain.

### Angular

- Standalone components only (no NgModules). Generate with `npx ng generate ...` so files follow the project's schematics.
- Selector prefix `app-` (kebab-case) for components, `app` (camelCase) for directives. ESLint enforces both.
- Do NOT set `standalone: true` in decorators (default since Angular v20).
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` (default since Angular v22).
- Lazy-load feature routes.
- Do NOT use `@HostBinding` / `@HostListener`; use the `host` object of `@Component` / `@Directive`.
- Use `NgOptimizedImage` for static images (it does not work with inline base64 images).
- When using external templates/styles, use paths relative to the component TS file.

### Accessibility

- Must pass all AXE checks and follow WCAG AA minimums (focus management, color contrast, ARIA).
- Templates must pass `angular-eslint` accessibility rules (`templateAccessibility`).

### Components

- Keep components small, with a single responsibility. Prefer inline templates for small components.
- Use `input()` / `output()` functions, not decorators. Use `model()` for two-way bindings.
- Use signals for state, `computed()` for derived state, `linkedSignal()` for state derived from several reactive sources. Never use `mutate`; use `update` or `set`.
- Prefer Signal Forms (`@angular/forms/signals`, stable in v22+) for new forms; otherwise Reactive forms over Template-driven.
- Do NOT use `ngClass` / `ngStyle`; use `class` / `style` bindings.
- Do NOT import `CommonModule`; import only the directives and pipes the template uses.

### Templates

- Keep templates simple and free of complex logic.
- Use native control flow (`@if`, `@for`, `@switch`), not `*ngIf`, `*ngFor`, `*ngSwitch`.
- Use the async pipe for observables.
- Do not assume globals such as `new Date()` are available in templates.

### Locale (dates, numbers, prices)

- The source locale is French: `"i18n": { "sourceLocale": "fr" }` in `angular.json`. The CLI registers the locale data, sets `LOCALE_ID` to `fr` (in the app and in unit tests) and sets `<html lang="fr">`. Do not provide `LOCALE_ID` or call `registerLocaleData` for French.
- Format dates, numbers and prices with Angular pipes (`date`, `currency`, `number`, `percent`) or `formatDate` / `formatCurrency`. Do not write custom date or number formatting helpers.
- Pass raw values (ISO date strings, numbers) to the template and format them there, e.g. `{{ start | date: 'EEE d MMM · HH:mm' }}` → `lun. 9 nov. · 09:00`.
- A page that needs another locale passes it to the pipe (`date: 'short' : undefined : 'en-US'`) or provides its own `LOCALE_ID`.
- To read the active locale in code, inject `LOCALE_ID`.

### Services

- Single responsibility per service.
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singletons (Angular v22+).
- Use `inject()` instead of constructor injection.

## MCP servers

Project MCP servers are declared once per tool, with the same content (keep them in sync):

| Agent | File | Root key |
| --- | --- | --- |
| Claude Code | `.mcp.json` | `mcpServers` |
| GitHub Copilot (VS Code) | `.vscode/mcp.json` | `servers` |
| Cursor | `.cursor/mcp.json` | `mcpServers` |

Current servers:

- `angular-cli`: official Angular CLI MCP (`ng mcp --read-only`). Use it for Angular best practices, documentation search and project listing. It runs from `frontend/` whatever directory the agent was started in.
- `serena`: semantic code navigation and editing (symbols, references) through language servers. Installed in the Dev Container, so it only works inside it. Its project is `frontend/` (config in `frontend/.serena/project.yml`).

To add a server, add it to all three files and update this list.

## Git workflow

- Never commit directly to `main`. Branch names: `<type>/<short-description>` (e.g. `feat/member-list`, `chore/setup-dev-environment`).
- Commit messages follow Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- Pull requests use `.github/pull-request-template.md`; fill in every section.
- Work items are User Stories (`.github/ISSUE_TEMPLATE/us-config.md`). Link the PR to its issue (`Closes #<n>`) and check the acceptance criteria.

## Do not

- Commit secrets, `.env` files, or personal AI tool settings (`.claude/settings.local.json`, etc.).
- Edit generated or installed files (`node_modules/`, `.angular/`, `dist/`).
- Run `git push --force`, rewrite shared history, or merge PRs unless a human explicitly asks.
