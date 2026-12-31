# BJJuke

A free Brazilian Jiu-Jitsu reference: real 3D from GrappleMap motion data where it exists, honest words where it does not, and safety first.

**Live site:** https://externallyyy.github.io/bjjuke/

> Every technique and note here is a draft until a coach reviews it (`reviewed: false`). Nothing on this site replaces your academy's instruction.

## What is built so far

Phases 1 and 2 are live: the design system, home page, 20 fundamental technique sheets, a "Start here" introduction and a searchable technique library.

- **Home** — a live 3D armbar plate you can spin and scrub, a search box that submits to the library, and what the site promises about real data.
- **Start here** (`/start-here/`) — what BJJ is, a short sourced history, gi vs no-gi, how a round works, positions and rules, belts and stripes, etiquette, hygiene, tapping and safety, first-class kit, choosing a gym and a first-three-months roadmap linking to all 20 sheets.
- **Technique library** (`/library/`) — all 20 sheets with filters for category, starting position, gi/no-gi, level and "has 3D motion", plus client-side search over a small prebuilt index (`/data/search-index.json`).
- **20 fundamental techniques** (`/techniques/<slug>/`):
  - **Armbar from Closed Guard** — the only one with a 3D plate: a real GrappleMap transition (line 5658) played through a vendored, restyled copy of [bjj3d](https://github.com/matheusmota-dev-br/bjj3d):
    - drag to rotate, pinch or scroll to zoom, camera presets (Auto, Drag, Side, Top, your eyes, partner's eyes)
    - play / pause, step, scrub, speed 0.25–1.5×, loop, mirror
    - captions and numbered steps synced to the motion; amber is **you**, cobalt is **your partner**, always with the word beside the colour
    - six written steps, key details, common mistakes, defences, related techniques, verified videos and a tap-out safety block
  - **19 text-only sheets** — triangle choke, omoplata, kimura, americana, guillotine choke, straight ankle lock, armbar from mount, scissor sweep, hip bump sweep, pendulum sweep, butterfly sweep, toreando pass, knee cut pass, bridge-and-roll escape, elbow-knee escape, side-control escape, double-leg takedown, single-leg takedown, arm drag. Each has five written steps, key details, common mistakes, defences, related techniques, three verified videos and a safety block. None fakes a 3D plate.
- **Honest limits, shown on the pages:**
  - The 3D data stops at the locked position with the elbow still bent. The finish is written only; the page says so.
  - All 60 YouTube videos are verified against YouTube's oEmbed API (title and channel) and embedded only after a click, from `youtube-nocookie.com`.
  - `reviewed` is `false` on every record; every sheet carries a "not yet coach-reviewed" note.
  - Without WebGL the 3D page shows a real still render of the plate, the steps and the safety block, and hides the 3D controls. With reduced motion the plate loads paused. Text-only sheets never include a viewer.

The planned catalog is 99 core items (positions, guards, chokes, arm and shoulder locks, leg locks, sweeps, passes, escapes, takedowns); 20 are written so far. Coverage lives in [docs/COVERAGE.md](docs/COVERAGE.md) and the full checklist in [docs/TASKS.md](docs/TASKS.md).

## Run it locally

Needs Node 24+ (Node 26 works) and pnpm 12.

```bash
pnpm install
pnpm dev            # generates data + pages, starts Vite on http://127.0.0.1:5173/bjjuke/
pnpm build          # prebuild: 3D JSON + HTML pages + sitemap; then vite build → dist/
pnpm preview        # serves dist/ at http://127.0.0.1:4173/bjjuke/
```

Checks:

```bash
pnpm typecheck      # tsc --noEmit
pnpm test           # build 3D data, validate every record, run unit tests
pnpm test:e2e       # Playwright: home, technique, library, start-here, desktop + phone, reduced motion, no WebGL
pnpm check-links    # internal links, YouTube oEmbed title/channel, external links
pnpm coverage       # rewrites docs/COVERAGE.md from data/
```

`pnpm exec playwright install chromium` once if Playwright has no browser yet. The site is always served under the base path `/bjjuke/`; override with `BASE_PATH=/other/ pnpm build`.

## Project layout

```
data/
  schema.ts                 zod schema for one technique record
  techniques/<slug>.json    one file per technique (source of truth)
  mapping.json              technique → GrappleMap transition, confidence, coverage, notes
  catalog.json              the planned catalog checklist (for docs/COVERAGE.md)
  grapplemap/GrappleMap.txt GrappleMap motion data (public domain, unmodified)
  body/capsules.json        collision capsules for the contact solver (from bjj3d)
scripts/
  build-3d-data.ts          GrappleMap → small per-technique JSON in public/data/3d/
  build-pages.ts            records → home, start-here, library, techniques/<slug>/, search index, sitemap
  validate-data.ts          schema + mapping + frame checks
  render-assets.ts          renders still poster + OG cards from the real viewer (needs preview running)
  check-links.ts            link + video audit
  coverage.ts               catalog coverage report
src/
  styles.css                design tokens, light/dark themes, all layout
  plate.ts                  lazy 3D plate controller (viewer, controls, captions, fallback)
  technique.ts, home.ts     page entry points
  library.ts                library filters, URL state and lazy search-index loading
  main.ts                   theme toggle
  lib/text.ts               colour-word tokens, step sync helpers
  lib/search.ts             pure normalise/tokenise/filter/search helpers
vendor/bjj3d/               vendored bjj3d packages (MIT OR Apache-2.0) — see Credits
public/                     fonts licences, favicon, rendered stills and OG cards
docs/                       SPEC, TASKS, HANDOFF, DECISIONS, COVERAGE
```

Generated and git-ignored: `index.html`, `start-here/`, `library/`, `techniques/`, `public/data/`, `public/sitemap.xml`, `public/robots.txt`, `dist/`.

## Add or edit a technique

1. Copy `data/techniques/armbar-from-closed-guard.json` to `data/techniques/<slug>.json`.
2. Fill it in honestly. Rules the schema and tests enforce or expect:
   - `reviewed` starts `false`; only the owner or a reviewing coach changes it.
   - A `submission` needs `attack` and `safety`, and safety text must say what it attacks, what it can injure, how to tap and to release on a tap.
   - Steps tied to the 3D clip use `frame` numbers (keyframe time; first synced step on 0, increasing); steps not in the motion data use `frame: null`.
   - Videos need a real 11-character YouTube id; the checked title and channel are verified by `pnpm check-links` and the date is recorded in `checked`.
   - Text may use `{you}` and `{partner}`; they render as amber and cobalt word chips.
3. 3D is opt-in: add a `data/mapping.json` entry with the GrappleMap line, transition name, from/to names, `confidence: "confirmed"` and `coverage` (`setup` / `partial` / `full`). Only add it after watching the clip yourself; if the motion is not the technique, leave it out and write `frame: null` steps instead.
4. Run `pnpm test`, then `pnpm build`, then `pnpm coverage`.

## Deploy

Pushing to `main` runs `.github/workflows/pages.yml`: install, typecheck, unit tests, Playwright tests, build, link check, then upload `dist/` and deploy to GitHub Pages. Live URL: https://externallyyy.github.io/bjjuke/.

Rendered assets (`public/img/`, `public/og/`) are committed and carry provenance notes. To regenerate them, start `pnpm preview` and run `node scripts/render-assets.ts`.

## Credits, licences and modifications

- **GrappleMap** — motion data by the GrappleMap project (public domain): https://github.com/Eelis/GrappleMap. `data/grapplemap/GrappleMap.txt` is unmodified. Raw community data, shown only where matched and checked; labelled raw where shown as such.
- **bjj3d** — viewer and data tooling by Matheus Mota, https://github.com/matheusmota-dev-br/bjj3d, licensed MIT OR Apache-2.0. A minimal subset (`core`, `grapplemap`, `metrics`, `three`) is vendored under `vendor/bjj3d/` with its licence files. Changes made here:
  - `packages/three/src/viewer.ts`: fighter colours default to amber `#F2A900` / cobalt `#2B59C3`, and a per-instance `colors` option was added so "you" can be either player. Rendering is on demand: frames are drawn only while playing, gliding, dragging or for a couple of frames after a state change (public `invalidate()`), so a paused plate stops costing frames.
  - `packages/three/src/materials.ts`: joint-stress colour set to `#C62828`.
  - `packages/three/src/environment.ts`: studio backdrop tones set to the site's dark `#0f1930` / light `#e9eef6`.
  - packages stripped to the sources used; their test suites are not vendored.
- **Fonts** — Bricolage Grotesque and Instrument Sans are self-hosted (SIL Open Font License 1.1; licence texts in `public/licenses/`), sourced from `@fontsource-variable` packages.
- **Videos** — linked and embedded from YouTube with `youtube-nocookie.com`; all rights remain with their creators. Titles and channels were verified via oEmbed on the date stored in each record.
- The site's own code, text and rendered images were written for BJJuke; no third-party article text or images are copied.

## Docs

- [PRODUCT.md](PRODUCT.md) — what the site is and who it is for
- [PROMPT.md](PROMPT.md) / [docs/SPEC.md](docs/SPEC.md) — the brief (single source of truth)
- [docs/TASKS.md](docs/TASKS.md) — phase checklist
- [docs/HANDOFF.md](docs/HANDOFF.md) — current state and how to resume
- [docs/DECISIONS.md](docs/DECISIONS.md) — choices and why
- [docs/COVERAGE.md](docs/COVERAGE.md) — catalog coverage, generated
- [AGENTS.md](AGENTS.md) — working rules for agents
