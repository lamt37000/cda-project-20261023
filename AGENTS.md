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
- Angular:
  - Standalone components only (no NgModules). Generate with `npx ng generate ...` so files follow the project's schematics.
  - Component selector prefix `app-` (kebab-case); directive selector prefix `app` (camelCase). ESLint enforces both.
  - Prefer signals for component state.
  - Templates must pass `angular-eslint` accessibility rules (`templateAccessibility`).
- Keep component styles small: the production budget is 4 kB (warning) / 8 kB (error) per component style.
- Add or update a `*.spec.ts` test next to the code you change.

## Git workflow

- Never commit directly to `main`. Branch names: `<type>/<short-description>` (e.g. `feat/member-list`, `chore/setup-dev-environment`).
- Commit messages follow Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- Pull requests use `.github/pull-request-template.md`; fill in every section.
- Work items are User Stories (`.github/ISSUE_TEMPLATE/us-config.md`). Link the PR to its issue (`Closes #<n>`) and check the acceptance criteria.

## Do not

- Commit secrets, `.env` files, or personal AI tool settings (`.claude/settings.local.json`, etc.).
- Edit generated or installed files (`node_modules/`, `.angular/`, `dist/`).
- Run `git push --force`, rewrite shared history, or merge PRs unless a human explicitly asks.
