# Handoff — BJJ reference site

_Last updated: 2026-12-26 (end of Phase 0 — spike done, Phase 1 not started)_

## Current phase and task

**Phase 0 complete.** Next: **Phase 1 — design system and first technique page, published.**
First step is blocked on the owner: ask for the **GitHub repo name** before `gh repo create`.

## What works now, and how to run it

- Repository at `/home/jocko/bjj-site` on `main`; memory files: `AGENTS.md`, `docs/SPEC.md`,
  `docs/TASKS.md`, `docs/DECISIONS.md`, `docs/HANDOFF.md`; spike evidence `docs/spike/*.jpg`.
- Tools: git, Node v26.15.1 (nvm), pnpm 12.31.0, gh CLI logged in as `externallyyy`, Playwright
  Chromium cached in `~/.cache/ms-playwright`.
- No site code yet. `scratch/bjj3d` (cloned, installed, built, tested — 238 tests / 100% cov)
  and `scratch/GrappleMap` are git-ignored spike clones; `scratch/shots/` has raw screenshots.
  A `vite preview` of bjj3d may still be running on `127.0.0.1:4173` from the spike.
- **Decision (see `docs/DECISIONS.md`):** reuse bjj3d's packages + GrappleMap data (MIT/Apache-2.0
  + public domain; keep license files), build our own site/interface around them, split the
  4.47 MB `graph.json` into one small JSON per technique + manifest.

## Exactly what to do next

1. **Ask the owner for the repo name** (needed for `gh repo create` and the Vite `base`).
2. Phase 1 (SPEC sections 5, 7, 9, 10):
   - create public repo, scaffold Vite + TypeScript static site in `/home/jocko/bjj-site`
     (base path support for `https://externallyyy.github.io/REPO/`);
   - vendor needed `@bjj3d/*` packages (`core`, `grapplemap`, `metrics`, `three`, data
     scripts/schemas), `data/body/capsules.json`, GrappleMap data, license files; add a build
     step emitting per-technique JSON;
   - design tokens (palette/dark theme/contrast, self-hosted Bricolage Grotesque + Instrument
     Sans), base layout, reusable 3D viewer (rotate, zoom presets, play/pause/scrub/step,
     0.25–1.5x, loop, mirror, synced captions, amber=you / cobalt=partner, next links, lazy
     three.js + JSON, no-WebGL fallback, reduced-motion, dispose);
   - one perfect technique page: armbar from closed guard (`data/mapping.json` with confidence);
   - screenshots at 390px and 1440px, critique, fix; sitemap + social meta;
   - GitHub Actions Pages deploy, publish, verify live URL;
   - tick `docs/TASKS.md` Phase 1 boxes as each is verified, rewrite this file, commit/push.

## Known bugs and failed approaches

- bjj3d `pnpm find` via pnpm 12 got intercepted by pnpm's own search; use
  `node packages/data/scripts/find.ts "<q>"` or query `graph.json` directly.
- bjj3d wants Node 24.x (`engines`); Node 26 works but pin Node 24 in CI to match.
- Don't load bjj3d's 4.47 MB `graph.json` wholesale on pages — split per technique.
- Deep-linking bjj3d to a late keyframe (`?frame=6` on a 7-frame transition) hung awaiting
  thumbnails in the spike; drive the viewer API instead of relying on that URL edge case.

## Open questions for the owner

- **Repo name** for the GitHub repository (Phase 1, before `gh repo create`).
