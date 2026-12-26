# Decisions log

Dated decisions and their reasons. Newest at the bottom.

## 2026-12-26 — Phase 0 setup

- **Project location:** `/home/jocko/bjj-site` (empty folder created per PLAN.md setup steps;
  `PROMPT.md` and `PLAN.md` copied in as read-only inputs).
- **Node without interactive shell PATH:** Node is installed via nvm (v26.15.1). Non-interactive
  shells must source `$HOME/.nvm/nvm.sh` or prepend
  `$HOME/.nvm/versions/node/v26.15.1/bin` to `PATH`. Recorded in `AGENTS.md`.
- **pnpm:** not installed with Node 26 (no corepack); installed with `npm install -g pnpm`
  → pnpm 12.31.0.
- **Git identity:** no global git user configured. Set repo-local identity to
  `externallyyy <311181526+externallyyy@users.noreply.github.com>` (GitHub account id + noreply
  pattern; the account exposes no public email).
- **Branch:** `main` (default branch for new repos; GitHub Pages workflow will target it).
- **Scratch area:** `scratch/` is git-ignored and holds the bjj3d/GrappleMap spike clones.
- **Repo name:** deferred — ask the owner before `gh repo create` (Phase 1).
