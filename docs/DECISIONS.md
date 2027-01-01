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

## Phase 2 decisions (2026-12-29)

- **20 fundamentals, one with 3D:** the existing `armbar-from-closed-guard` plus 19 new records
  (triangle-choke, omoplata, kimura, americana, guillotine-choke, straight-ankle-lock,
  armbar-from-mount, scissor-sweep, hip-bump-sweep, pendulum-sweep, butterfly-sweep,
  toreando-pass, knee-cut-pass, bridge-and-roll-escape, elbow-knee-escape, side-control-escape,
  double-leg-takedown, single-leg-takedown, arm-drag). All 19 are text + video only, steps
  `frame: null`, `reviewed: false`, updated `2026-12-29`. No compression of safety fields: each
  of the 19 carries a safety block (what it attacks / can injure / tap / release) even when it is
  not a submission. Every video title/channel was fetched through YouTube oEmbed before writing.
- **Text-only technique sheet:** when `frame3d(slug)` is null there is no `[data-plate]`, no
  canvas, no frame buttons and no steps JSON. The dark header plate says plainly "Text and video
  only — no 3D yet"; steps say "Every step is written out." Title pattern is `… — steps, key
  details and safety | BJJuke` (3D pages keep `… — steps, 3D and safety`). The page still shows
  the safety block (heading names what it attacks), the review note, and the org/video credits.
- **Safety wording:** safety strings may use `{you}`/`{partner}` and now render through
  `renderText`, so the colour chips always keep their word labels. Headings are generated from
  `attack.name` and `attack.targets` (e.g. "Safety: Triangle choke attacks the carotid arteries
  and the neck"); records without an attack get "Safety: read before you drill".
- **Start here:** `/start-here/` covers every SPEC §5 item 2 topic and cites only links checked
  on 2026-12-29: Wikipedia (BJJ overview), BJJ Heroes, IBJJF rulebooks
  (`https://ibjjf.com/books-videos`) and ADCC rules (`https://adcombat.com/adcc-rules-regulations/`).
  Point values and legality are described qualitatively and the reader is sent to the official
  rulebooks — no numbers were invented. The page is not coach-reviewed either (`General
  introduction · not coach-reviewed · updated 2026-12-29`).
- **Library and search:** `/library/` is server-rendered (20 rows, filters work only with JS
  enhancement; without JS all 20 rows stay visible). Filters: category, starting position,
  gi/no-gi, level, has 3D; `gi`/`nogi` match a `both` record because it can be trained that way.
  The index is built at page-build time to `public/data/search-index.json` (title, summary,
  category, position, gi, belt, 3D flag, plus a normalised word bag of steps/details/attack
  targets) and fetched lazily on first interaction. Query tokens are prefix-matched on whole
  words; filters/query sync to the URL (`?q=&category=&position=&gi=&level=&threeD=1`) and
  direct URLs prefill controls. If the index fetch fails the page says search is unavailable and
  keeps all rows visible (no console error).
- **Navigation:** header has a compact `Main` nav (Start here, Library) on home, technique and
  static pages; on narrow phones the theme button drops its visible label (keeps `aria-label`)
  and the brand tag hides so one row fits at 390px. Home hero search submits GET to
  `/library/?q=…`. Home "New to BJJ?" block replaced the static "Being drafted next" list; the
  "On the sheet now" list now shows all 20 sheets with "Real 3D setup" / "Text + video" and
  "Not yet coach-reviewed" tags. Catalog copy says 20 sheets rather than a catalog total.
- **Link checks:** `scripts/check-links.ts` now sends a browser-like user agent and falls back
  to `curl` when Node fetch gets 403/429 (Cloudflare rejects Node's TLS fingerprint on
  bjjheroes.com and adcombat.com). YouTube watch links are not re-fetched (YouTube rate-limits
  bulk page GETs with 429); each video is still verified through oEmbed, and watch links to
  video IDs not present in the records are still fetched. Two records had drifted oEmbed titles
  and were corrected (armbar-from-mount `DrCp_RLXpG8`, single-leg-takedown `4HBVdF5AXc0`).
- **Build:** `vite.config.ts` input now includes `start-here/index.html` and
  `library/index.html` in addition to home and every `techniques/<slug>/index.html`. The home
  hero explicitly picks `armbar-from-closed-guard` (alphabetical first is now `americana`).
- **Unit + e2e tests:** `tests/unit/search.test.ts` covers normalizeText/tokenize, prefix
  matching, every filter dimension and `searchTextFor`. Playwright adds a desktop text-only
  technique check, library search/filter/URL/reset check, start-here check, and phone no-overflow
  checks for library, start-here and text-only technique.

## Phase 3 decisions (2026-12-31)

- **All 72 technique sheets written, none reviewed:** after the first 29 sheets, 25 more
  (sweeps, passes, escapes, takedowns, plus a summary concept page) and 18 arm/leg submissions
  were added, each with verified oEmbed videos, safety fields, steps, mistakes, defences and
  related links. Every record remains `reviewed: false`; every submission requires attack +
  safety (tap early, release on tap); leg locks and neck attacks carry extra caution; no
  competition legality claims beyond official rulebooks.
- **3D is only genuine GrappleMap motion:** text-only sheets get no canvas, no frame buttons
  and say "Text and video only — no 3D yet". No hand-posed or fabricated substitute motion is
  used. Where the real clip stops before the finish or tap (for example the closed-guard armbar
  at the locked position), those steps stay `frame: null` and the page says they are written
  only.
- **Chained real transitions for fuller step coverage:** GrappleMap positions link transitions
  by shared endpoints, so adjacent verified transitions are baked into one continuous clip at
  build time. `data/mapping.json` entries may add `before`/`after` segments (each verified by
  line, transition name, from and to). `scripts/build-3d-data.ts` solves each transition,
  reorients the next onto the previous final pose with `isReoriented` (failing loudly if it
  does not connect), fades the solver join mismatch over the first keyframe, concatenates
  poses sharing the boundary keyframe, and emits `source.segments` plus the final `end`.
  `next` transitions now start from the true final position. `you` is XORed when a `before`
  segment swaps the two GrappleMap players during reorientation.
- **Actor checks:** raw GrappleMap viewer colors do not reliably identify the mover, so every
  mapping's `you` was verified from poses/captures. `butterfly-sweep` needed a `you: 0`
  override; its clip also uses double unders rather than the gi underhook + belt grip, so step
  2 was reworded to mention both and the sheet says the 3D shows the double-under version.
- **Double Leg Takedown 3D:** chain 11416 (symmetric staggered standing → wrist control to
  double) → 38656 → 13760 (takedown → double leg takedown finish) → 30164 (finish → mount low →
  low mount), raw player 0 attacker so `you: 0`, coverage full. The finish settles in low mount
  rather than side control; note says so. 19 keyframes, step frames `[0,2,4,10,19]`.
- **Chained step frames (keyframes):** triangle `[0,3,10,null,null]`; pendulum `[0,2,4,5,12]`;
  butterfly `[0,2,4,6,12]`; knee-cut `[null,null,0,2,5]`; RNC `[0,6,7,10,null]`;
  arm-triangle `[0,3,6,8,null]`; arm-in-guillotine `[0,1,4,6,null]`; toe-hold
  `[0,5,7,9,null]`; hip-bump `[null,0,2,3,7]`; armbar stays `[0,2,4,6,null,null]`.
- **Page copy and coverage:** the technique plate scope pill now counts synced written steps
  ("3D shows all N written steps" / "M of N"); unsynced steps say "written only — not shown in
  the 3D motion"; provenance lists chained lines and frame counts; credits list every chained
  transition. `scripts/coverage.ts` labels 3D as full/partial/setup only and excludes the
  `submission-defences` summary row from totals (catalog has 100 items; 72 technique records).
- **Verification at this step:** typecheck clean, `pnpm test` 14/14, `pnpm build` OK,
  `pnpm check-links` OK (214 videos, 296 link targets, 75 pages), `pnpm coverage` 71 counted
  items with text / 71 videos / 11 3D / 0 reviewed; e2e updated for 11 3D rows and re-run.


## Phase 3 guards, positions and position map (2026-12-31)

- **Node content lives in `data/nodes.ts`** (28 typed records: 19 guards, 9 positions), with a
  summary, goals for both roles, key points, related nodes and curated related technique slugs.
  Pages are generated at `/guards/<slug>/` and `/positions/<slug>/`; technique sheets starting
  at that node are computed from `startingPosition.slug` so they never drift. A unit test checks
  all 28 catalog nodes exist, links resolve and no node links to itself.
- **Positions with roles:** positions use "Top"/"Bottom" goals except standing, which uses
  "You"/"Partner"; guard pages use "Bottom"/"Top". All wording is a draft, not coach-reviewed.
- **Position map at `/map/`** is server-rendered cards grouped into positions and guards with
  links to each node and related nodes, so it works without JavaScript. The "all motion data"
  explorer lazy-loads `public/data/grapplemap-index.json` (601 positions + 1,485 transitions,
  built from `data/grapplemap/GrappleMap.txt` at build time, ~320 KB) and filters client-side by
  query and kind. It is labelled raw community data, not checked lessons; list capped at 200
  displayed rows with a refine prompt and full count.
- **Navigation:** header adds a third compact link `Map` beside Start here and Library (fits a
  360 px phone); footer links Guards, Positions and Position map. Vite inputs include all
  generated guard/position/map HTML entries so links are emitted in the build.
- **Related links:** technique related lists now also resolve known guard/position slugs to
  their pages; the two invalid armbar slugs were corrected to `triangle-choke` and `omoplata`.
