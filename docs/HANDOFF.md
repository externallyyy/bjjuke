# Handoff — BJJ reference site

_Last updated: 2026-12-26 (end of Phase 0 setup step)_

## Current phase and task

**Phase 0 — Setup and 3D spike.**
Setup (SPEC section 3) is done. Next: the 3D spike (SPEC section 4) — clone and test bjj3d.

## What works now, and how to run it

- Repository initialised at `/home/jocko/bjj-site` with first commit on `main`.
- Memory files in place: `AGENTS.md`, `docs/SPEC.md`, `docs/TASKS.md`, `docs/HANDOFF.md`,
  `docs/DECISIONS.md`.
- Tools verified: git 2.53, Node v26.15.1 via nvm, pnpm 12.31.0, gh CLI logged in as
  `externallyyy`.
- No site code yet — there is nothing to build or run until Phase 1 scaffolding.

## Exactly what to do next

1. Run the 3D spike in `scratch/`:
   - `git clone https://github.com/matheusmota-dev-br/bjj3d scratch/bjj3d`
   - Read its README and license, install, build, run tests.
   - View an armbar, a triangle, a sweep and a guard pass; judge whether they read clearly.
   - Also inspect GrappleMap (https://github.com/Eelis/GrappleMap) — license, format, joint
     order from its source.
2. Record what works and what breaks in `docs/DECISIONS.md`; choose "reuse bjj3d packages/data"
   or "parse GrappleMap + three.js directly".
3. Tick the Phase 0.2 boxes in `docs/TASKS.md`, rewrite this file, commit.
4. Then Phase 1 — **ask the owner for the repo name before `gh repo create`**.

## Known bugs and failed approaches

- None yet.

## Open questions for the owner

- **Repo name** for the GitHub repository (needed in Phase 1; will be served from
  `https://externallyyy.github.io/REPO/`).
