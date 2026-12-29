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
- **Repo name:** `bjjuke`, chosen by the owner 2026-12-26. Public repo created with
  `gh repo create bjjuke --public --source=. --remote=origin --push`; live URL will be
  `https://externallyyy.github.io/bjjuke/`; Vite `base` is `/bjjuke/` (overridable via
  `BASE_PATH`).

## 2026-12-26 — Phase 0.2: 3D spike results

Spike done on a clone of `bjj3d` (commit as cloned 2026-12-26, default branch) in `scratch/bjj3d`,
Node v26.15.1, pnpm 11.15.1 (selected via its `packageManager` field; pnpm 12 auto-switched).
Evidence screenshots committed in `docs/spike/` (armbar, triangle, pendulum sweep, knee-slice pass).

### What works

- **Install/build:** `pnpm install` clean; `pnpm typecheck` clean (only a harmless "wanted node
  24.x, current v26.15.1" warning); `pnpm build` succeeds. Data build produces `graph.json`
  with **601 positions, 1,485 transitions (216 with a submission kind), 2 reviewed-technique
  files** in ~36 s (cold, no solved-pose cache). Vite build ~0.8 s:
  `index-*.js` 680.77 kB raw / 199.06 kB gzip, CSS 14.95 kB raw / 4.02 kB gzip.
- **Tests:** `pnpm test` = 23 files / **238 tests passed, 100% statements/branches/functions/lines**.
  Needed Playwright Chromium first (`pnpm exec playwright install chromium` → cached in
  `~/.cache/ms-playwright`, Chromium headless shell 156); browser-mode unit tests run there.
- **Viewer (`@bjj3d/three` + packages):** solid mannequins, amber vs blue, 23 joints per player;
  contact solver; looks (solid/wood/x-ray); places (mat/gym/studio/night); directed camera with
  Free toggle; filmstrip with per-step thumbnails; click/drag scrub; next-move card; play button;
  captions; joint-load ring in red on the attacked joint with an injury banner
  ("From here on, the lock can injure the elbow (hyperextension)", "the choke can cause loss of
  consciousness"); `#t/<transitionIndex>` and `#p/<positionIndex>` deep links, `?frame=<k>`
  opens paused at a keyframe. `dispose()` exists on Viewer. Packages: `@bjj3d/core` (skeleton,
  contact solver), `@bjj3d/grapplemap` (parser/writer of GrappleMap text format),
  `@bjj3d/metrics` (joint-load readings), `@bjj3d/data` (graph build/validate scripts + JSON
  schemas), `@bjj3d/three`, `@bjj3d/editor`, `@bjj3d/ui`. Not published on npm — must be
  vendored as workspace packages (pnpm workspace / local file deps).
- **Techniques viewed and judged (all read clearly):**
  - Armbar: `t#458` line 14237 "arm bar" (knee on belly vs underhook → arm bar w/ single leg
    over, 17 frames, reviewed in bjj3d) — clear elbow extension, ring + hyperextension warning.
    `t#92` line 5658 (distance closed guard → arm lock, 13 frames, reviewed) — clear setup.
  - Triangle: `t#78` line 5336 "lock" (triangle threat → locked triangle, 7 frames) — clear,
    neck ring + loss-of-consciousness warning. `t#81` line 5380 (threatened triangle w/ hands
    clasped → perpendicular triangle, 21 frames) — also clear.
  - Sweep: `t#90` line 5594 "finish" (halfway pendulum sweep → mount, 17 frames) — clear
    reversal to mount. `t#157` line 7215 (butterflies w/ double unders → mount, 17 frames,
    `butterfly_sweep`) — clear.
  - Guard pass: `t#407` line 13057 "pass successful" (knee inside pass → side control elbow
    level, 9 frames, `pass_through,knee_slice`) — clear. `t#194` line 8108 "complete pass"
    (over/under pass w/ leg trapped → low side control, 7 frames, `pass_split`) — clear.

### What breaks / limits

- **`graph.json` is one 4.47 MB file** loaded wholesale by bjj3d — conflicts with our rule
  "one small JSON per technique, never the whole database on page load". We must split data
  per technique/transition (and an index manifest) in our own build.
- bjj3d colours are amber vs sky-blue (not our cobalt `#2B59C3`); we restyle figures with our
  tokens. Player 0/1 ↔ "you/partner" may vary per transition; mapping must record who is "you".
- Node engine wants 24.x; Node 26 works (typecheck/tests/build all pass). Keep note for CI
  (pin Node 24 in the Pages workflow to match `engines`).
- bjj3d's own e2e suite (`pnpm e2e`) not run in the spike (heavy, needs GPU/software WebGL
  many minutes; unit suite + manual Playwright screenshots covered the spike).
- Some deep-link/screenshot runs hung waiting for `#thumbs .thumb` on a late frame
  (`pass-overunder-t194-f6`, clean-UI repeats); earlier frames fine — likely a frame-index
  edge case; irrelevant if we drive the viewer API directly.
- GrappleMap is **no-gi only** (confirms PLAN.md limits: gi-dependent techniques get text +
  video, no 3D).

### GrappleMap facts (read from source, not guessed)

- **License:** public domain. `scratch/GrappleMap/LICENSE`: "All authors involved in the creation
  of the contents of this package have agreed to release their respective contributions into the
  Public Domain." bjj3d's `data/grapplemap/GrappleMap.txt` is unchanged from Eelis/GrappleMap
  commit of 2020-03-14 (2.67 MB). License files to keep when vendoring: bjj3d `LICENSE-MIT` and
  `LICENSE-APACHE` (all 7 packages: `"license": "MIT OR Apache-2.0"`), plus GrappleMap `LICENSE`.
- **Joint order (23 per player, 46 per pose), from `src/players.hpp`:** LeftToe, RightToe,
  LeftHeel, RightHeel, LeftAnkle, RightAnkle, LeftKnee, RightKnee, LeftHip, RightHip,
  LeftShoulder, RightShoulder, LeftElbow, RightElbow, LeftWrist, RightWrist, LeftHand,
  RightHand, LeftFingers, RightFingers, Core, Neck, Head.
- **Format (`src/persistence.cpp`, reader `@bjj3d/grapplemap`):** file = list of blocks. Block =
  description lines (first = name, `\n` escapes), optional `tags:` / `properties:` / `ref:`
  lines, then one or more poses. **1 pose = position, 2+ poses = transition.** A pose encodes
  both players' 23 joints; each coordinate is two base-62 digits (`value / 1000` m, x and z
  offset by 2), so 2 × 23 × 3 × 2 = 276 chars per pose (written 4 lines of 68 + 4).

### Decision

**Reuse bjj3d's data and 3D packages; build our own site and interface around them.**
(SPEC section 4 option 1.) Concretely, in Phase 1: vendor the needed packages
(`core`, `grapplemap`, `metrics`, `three`, `data` scripts/schemas as needed) + `data/body/
capsules.json` + GrappleMap data + license files into our repo, keep our own Vite site/design
(our tokens, amber/cobalt, our page templates), and add build tooling that emits one small JSON
per technique (plus index/sitemap) instead of bjj3d's single 4.47 MB `graph.json`. Lazy-load
`three` only on 3D pages. Do **not** ship bjj3d's app/UI/locales as-is.

## Phase 1 decisions (2026-12-26/27)

- **Owner side notes (standing):** "please make the site contain all that is needed in bjj" — the catalog in `data/catalog.json` / `docs/COVERAGE.md` is the checklist; later phases must fill it, not shrink it. "dont forget to constantly update my github repo" — commit and push after every verified step. Owner also asked for a README at the end of the current task.
- **Owner design answers:** first 10 seconds on the armbar page = watch first, read right below; "flashy / fight-night hype" must be avoided. From the three presented directions the owner chose **Technique sheet** (candidate 7 of 7, the assigned seed). Brief: `.impeccable/surfaces/technique.md`; seed ref `seed:4d0819c7f966537a`.
- **Layout of the technique page:** deep gi-indigo plate (title, viewer, transport, live caption, scope note, "where next", provenance) above a bright reading sheet (draft note, red-boxed tap-out safety block, numbered steps synced to keyframes, key details, mistakes, defences, related, videos, credits). Amber/cobalt are used only for the two people and always with the word; UI stays indigo/ink; red only in safety. Home uses the same real viewer as its hero.
- **"You" in the 3D clip:** GrappleMap properties name the demonstrating player (`top` = player 0, `bottom` = player 1). For closed-guard armbar `bottom` is you, so the wrapper passes `colors: [COBALT, AMBER]`; vendored viewer got a per-instance `colors` option for this.
- **Vendored viewer changes:** default colours amber `#F2A900` / cobalt `#2B59C3`; stress colour `#C62828`; studio backdrop `#0f1930` (dark) / `#e9eef6` (light); on-demand rendering (`invalidate()`, idle frames skipped) so paused pages cost no frames and software-GL test runners are not saturated. The rendered images in `public/img` and `public/og` come from this modified viewer (provenance in `public/*/PROVENANCE.md`).
- **Real data, honest gaps:** the GrappleMap transition at line 5658 is literally named `"..."`; it is stored for `armbar-from-closed-guard` with proper notes. GrappleMap has 7 poses and the solved clip stops with the elbow still bent — the page says "3D shows the setup only" and the finish/tap steps are written-only steps (`frame: null`). The one outgoing GrappleMap transition from `arm lock` (line 5689, escape → triangle threat) is offered under "Where can I go from here?" and labelled raw community data.
- **Videos:** verified through YouTube oEmbed on 2026-12-26 (title + channel compared): `ncWSVEKII9s` (Mauricio Gomes BJJ), `WnhJERWQvcg` (Stephan Kesting), `2QiK3X2d_iE` (Danny Fung). Facades load `youtube-nocookie.com` only on click.
- **Lighthouse baseline (local preview, mobile preset, software GL):** home 69 / a11y 100 / best-practices 100 / SEO 100; technique page 68 / 100 / 100 / 100. The performance score is dominated by TBT from three.js evaluation and software-WebGL drawing of the live 3D plate in headless SwiftShader; both Phase 1 pages carry a 3D plate by design. Text-only pages in later phases are the ones held to 90+ performance.
- **Testing environment:** Playwright Chromium 1260 (installed via `pnpm exec playwright install chromium`); e2e runs against `vite preview` on 127.0.0.1:4173 with `/bjjuke/`. Because the 3D page renders in software GL in headless CI, transport tests wait for states instead of fixed sleeps.

## Phase 1 publish verified (2026-12-29)

- GitHub Pages workflow live and green: run 52614347052 on `fd08b34` built and deployed.
  https://externallyyy.github.io/bjjuke/ returns 200; technique page, 3D JSON, OG image and
  sitemap all 200. The workflow needed the `gh` CLI token to be refreshed with the `workflow`
  scope before the file could be pushed.
- Lighthouse 13.9.1 after on-demand rendering (local preview, mobile preset, software GL):
  home 71 / a11y 100 / best-practices 100 / SEO 100 (LCP 1.2 s, TBT 2.9 s); technique page
  71 / 100 / 100 / 100 (LCP 1.2 s, TBT 2.7 s). Remaining performance gap is headless SwiftShader
  work for three.js; real GPUs do not pay it. Text-only pages in later phases are the ones to
  hold at 90+.
- CI e2e on GitHub's software-GL runner needed a 150 s per-test timeout (one transport test hit
  60 s there while passing locally); local full e2e is 8 passed in ~58 s.
