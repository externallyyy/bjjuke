# AGENTS.md — operating handbook for this repository

This repository builds a free Brazilian Jiu-Jitsu reference site with real-data 3D technique
animations, published to GitHub Pages. `PROMPT.md` (mirrored at `docs/SPEC.md`) is the single
source of truth. Read this file, then the resume procedure at the bottom.

## Ground rules (never break these)

1. **Never fake content.** No invented techniques, animations, links, video IDs, book details,
   rules or statistics. If something cannot be verified, leave it out and log it in
   `docs/TASKS.md`.
2. **Never fake an animation.** A technique shows 3D only if real motion data for that technique
   exists. Otherwise it says "3D not yet available" and offers a verified video. Never stretch a
   similar move to cover it.
3. **Technique text is a draft** until a qualified coach reviews it. Every technique record has
   `reviewed: false`, and the page shows a small "not yet coach-reviewed" note. Only the owner
   changes that flag.
4. **Safety first.** Every submission page says what it attacks, what can be injured, and to tap
   early and release immediately on a tap. Leg locks and neck attacks get a clear caution.
   Competition legality by belt and age comes only from the current official rulebooks
   (IBJJF, ADCC), with a link and the date checked.
5. **Respect other people's work.** Link to or embed content; never copy text, images or video.
   Keep license files and attribution for any code or data you reuse.
6. **Work in small verified steps** and commit after each one.

## Owner facts

- GitHub account: `externallyyy` (gh CLI authenticated).
- Site is served from `https://externallyyy.github.io/bjjuke/` — every asset and link must
  respect the Vite `base` path (`/bjjuke/`, overridable with `BASE_PATH`). Repo name: `bjjuke`
  (chosen by the owner 2026-12-26); repo: https://github.com/externallyyy/bjjuke.
- Git identity is repo-local (set in Phase 0 commit), using GitHub's noreply address.

## Stack

- **Site:** static site, real HTML pages generated at build time from `data/` by Vite +
  TypeScript. No server, no database, no heavy UI framework. Vanilla TS client code.
- **Content:** JSON/Markdown under `data/` with a schema; adding a technique = adding one file.
- **3D:** GrappleMap public-domain motion data, viewed through packages/data from bjj3d
  (MIT/Apache-2.0) if the Phase 0 spike succeeds; fallback plan is to parse `GrappleMap.txt`
  directly and render with three.js. Three.js is loaded only on pages that show 3D.
- **Search:** client-side with a small prebuilt index.
- **Tests:** schema validation, link check (`scripts/check-links`), unit tests for data/parsing,
  Playwright checks (home, search, a technique page with 3D, phone viewport) — fail on console
  errors.
- **CI/publish:** GitHub Actions Pages workflow.
- **Toolchain:** git, Node via nvm (`nvm use default`; v26.15.1), pnpm 12.x, gh CLI, Playwright.
  If Node is not on PATH in a fresh shell: `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"`.
  For non-interactive shells, prepend `$HOME/.nvm/versions/node/v26.15.1/bin` to `PATH`.

## Commands (kept current as the project is scaffolded)

| Command | What it does |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Local dev server |
| `pnpm build` | Production build (static output in `dist/`) |
| `pnpm preview` | Serve the production build locally |
| `pnpm test` | Schema validation + unit tests |
| `pnpm test:e2e` | Playwright checks |
| `pnpm check-links` | Verify every external URL and YouTube video via oEmbed |
| `pnpm coverage` | Regenerate `docs/COVERAGE.md` from `data/` |

Commands marked "to be added in Phase 1" do not exist yet; update this table when they do.

## Folder layout

```
bjj-site/
  AGENTS.md              this file
  PROMPT.md / PLAN.md    owner's brief and plan (read-only inputs)
  docs/
    SPEC.md              copy of PROMPT.md
    TASKS.md             phase checklist, one tick per verified step
    HANDOFF.md           always-current short handoff (see below)
    DECISIONS.md         dated decisions + spike results
    COVERAGE.md          generated: every catalog item × text/video/3D/reviewed
  data/                  content files + data/mapping.json + schema
  src/                   site source: templates, components, viewer, search, styles
  public/                static assets (fonts, favicons)
  scripts/               check-links, build-search-index, coverage, etc.
  tests/                 unit, schema and e2e tests
  scratch/               spike clones and throwaway work (git-ignored)
  .github/workflows/     Pages deploy workflow
```

## Working rules

- Finish and verify a phase before starting the next.
- After **every** task: run the checks, tick `docs/TASKS.md`, rewrite `docs/HANDOFF.md`, then
  commit (and push once the remote exists).
- Ask the owner only when blocked (login, repo name, a paid service). Otherwise make a sensible
  choice, record it in `docs/DECISIONS.md`, and keep going.
- Safety/accuracy: see ground rules; submission warnings, rules with source + date checked,
  "not yet coach-reviewed" note on technique records.
- Design: colour carries meaning — **amber = you, cobalt = your partner** everywhere (3D figures,
  step text, diagrams), plus a word label for colour-blind readers.

## Resume procedure

1. Read `AGENTS.md`, `docs/HANDOFF.md`, `docs/TASKS.md` and `docs/DECISIONS.md`.
2. Run `git status` and `git log --oneline -15`.
3. Run the build and the tests.
4. Finish any half-done work.
5. Continue with the next unticked task.

Do not restart or redesign finished work.
