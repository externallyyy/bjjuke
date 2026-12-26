# Handoff — BJJ reference site

_Last updated: 2026-12-26 (Phase 1 in progress — repo created, scaffolding next)_

## Current phase and task

**Phase 1 — design system and first technique page, published.** Repo name chosen by the owner:
`bjjuke`. Public repo created and Phase 0 commits pushed to
https://github.com/externallyyy/bjjuke. Live URL: https://externallyyy.github.io/bjjuke/.
Next: scaffold Vite + TypeScript static site, vendor bjj3d packages, design tokens, viewer,
armbar-from-closed-guard page, screenshots/critique, Pages workflow, publish.

## What works now, and how to run it

- Repository at `/home/jocko/bjj-site` on `main`, remote `origin` set, clean.
- Memory files: `AGENTS.md`, `docs/SPEC.md`, `docs/TASKS.md`, `docs/DECISIONS.md`,
  `docs/HANDOFF.md`; spike evidence `docs/spike/*.jpg`.
- Tools: git, Node v26.15.1 (nvm), pnpm 12.31.0, gh CLI logged in as `externallyyy`, Playwright
  Chromium cached in `~/.cache/ms-playwright`. Node is not on PATH in fresh shells — prepend
  `$HOME/.nvm/versions/node/v26.15.1/bin`.
- No site code yet. `scratch/bjj3d` and `scratch/GrappleMap` are git-ignored spike clones.
- **Decision (see `docs/DECISIONS.md`):** reuse bjj3d's packages + GrappleMap data
  (MIT/Apache-2.0 + public domain; keep license files), build our own site/interface around
  them, split the 4.47 MB `graph.json` into one small JSON per technique + manifest.

## Exactly what to do next (Phase 1 checklist in `docs/TASKS.md`)

1. Scaffold Vite + TypeScript static site (base `/bjjuke/`, overridable via `BASE_PATH`);
   scripts dev/build/preview/test/test:e2e/check-links/coverage.
2. Vendor needed `@bjj3d/*` packages (`core`, `grapplemap`, `metrics`, `three`, plus data
   scripts/schemas as needed), `data/body/capsules.json`, GrappleMap data, license files; add a
   build step emitting per-technique JSON (only mapped transition + endpoints + kind/substeps).
3. Design tokens (palette, dark theme, contrast), self-hosted Bricolage Grotesque + Instrument
   Sans, base layout.
4. Reusable 3D viewer: rotate, zoom presets, play/pause/scrub/step, 0.25–1.5x, loop, mirror,
   synced captions, amber `#F2A900`=you / cobalt `#2B59C3`=partner, next links, lazy three.js +
   JSON, no-WebGL fallback, reduced-motion, dispose.
5. `data/mapping.json` + armbar-from-closed-guard record (3D is SETUP ONLY: GrappleMap stops
   with elbow ~50° bent — say so honestly), schema + validator, verified videos via oEmbed.
6. Technique page + minimal home; screenshots 390/1440, critique, fix; sitemap + social meta;
   Lighthouse 90+; Playwright tests; Pages workflow; publish; verify live URL.
7. Tick `docs/TASKS.md`, rewrite this file, commit and push after each verified step.

## Known bugs and failed approaches

- bjj3d `pnpm find` via pnpm 12 got intercepted by pnpm's own search; use
  `node packages/data/scripts/find.ts "<q>"` or query `graph.json` directly.
- bjj3d wants Node 24.x (`engines`); Node 26 works locally, pin Node 24 in CI.
- Don't load bjj3d's 4.47 MB `graph.json` wholesale — split per technique.
- bjj3d viewer colours are hardcoded amber/sky-blue (`COLORS`), not our cobalt — restyle.
- `pkill -f "<pattern>"` where the pattern matches the shell command itself kills the shell.
- Impeccable skill loaded: must write `PRODUCT.md` (init flow), then design flow; final reply
  must end with the exact "Impeccable found setup issues…" sentence.

## Open questions for the owner

- None blocking. Coach review of technique text is pending by design (`reviewed: false`).
