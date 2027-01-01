# Handoff — BJJ reference site

_Last updated: 2026-12-31 (Phase 3 built: 72 technique sheets, 11 with real GrappleMap 3D, 19 guard pages, 9 position pages, position map + raw GrappleMap explorer)_

## Live site

- **Live URL:** https://externallyyy.github.io/bjjuke/
- **Repo:** https://github.com/externallyyy/bjjuke (public, `main`)
- **Pages:** GitHub Actions (`Deploy to GitHub Pages`, `.github/workflows/pages.yml`), build type
  `workflow`. Pushes to `main` build and deploy home, `/start-here/`, `/library/`, 72 technique
  sheets, `/guards/`, `/positions/`, `/map/` and the data indexes.
- **Auth note:** the `gh` CLI token needed the `workflow` scope to push the workflow file
  (`gh auth refresh -s workflow`); it now has `gist, read:org, repo, workflow`.
- **Generated HTML is not tracked:** `/index.html`, `/techniques/`, `/library/`, `/start-here/`,
  `/guards/`, `/positions/`, `/map/`, `/public/sitemap.xml`, `/public/robots.txt`,
  `/public/data/` are built by `scripts/build-pages.ts` / `scripts/build-3d-data.ts` and
  git-ignored.

## What works now (Phase 3 built and checked; live deploy after push)

- **Home** (`/bjjuke/`) — live 3D armbar plate as hero, hero search form (GET `/library/?q=`),
  links to Start here + Library, "How this stays honest", "On the sheet now" lists all 72
  sheets with 3D/text badge, review tag, step/video counts; "New to BJJ?" block.
- **Start here** (`/start-here/`) — intro covering what BJJ is, short cited history, gi vs
  no-gi, how a round works, positions/scoring (links IBJJF rulebook + ADCC rules, no invented
  point values), belts & stripes, etiquette, hygiene, tap/release safety block, first class
  gear, choosing a gym, first-three-months roadmap linking the technique sheets, sources.
- **Library** (`/library/`) — server-rendered list of all 72 sheets with filters (category,
  starting position, gi/no-gi, level, has 3D) and client-side search over
  `/data/search-index.json`; URL state (`?q=&category=&position=&gi=&level=&threeD=1`), count
  live region, empty state, fetch-failure fallback; clear-filters resets via native reset then
  re-filters.
- **Technique sheets** — 72 total (all catalog techniques): 11 with real GrappleMap 3D and 61
  text-only. Every sheet: numbered steps, key details, mistakes, defences, related, 1–3
  oEmbed-verified YouTube videos, draft banner, "not yet coach-reviewed" note, unique
  title/description/OG (text-only pages have no OG image). Text-only title suffix:
  `— steps, key details and safety | BJJuke`; 3D: `— steps, 3D and safety | BJJuke`.
- **3D step sync** — 11 sheets carry real 3D motion: armbar-from-closed-guard (line 5658),
  triangle-choke (5943→5336), pendulum-sweep (5571→5594), butterfly-sweep (6866→7278→7215,
  `you:0`), knee-cut-pass (13045→13057), rear-naked-choke (22587→18237), arm-triangle-choke
  (22861→9034), arm-in-guillotine (13238→13170), toe-hold (4118→4159→4174), hip-bump-sweep
  (5708→6762), double-leg-takedown (11416→38656→13760→30164, `you:0`, ends in low mount).
  Adjacent genuine GrappleMap transitions are baked into one continuous clip at build time
  (`before`/`after` segments in `data/mapping.json`, reoriented and faded at the join). Step
  frames point at real keyframes of the chain; steps the data does not show remain
  `frame:null` and are labelled written only. Butterfly step 2 was broadened to say the clip
  shows the no-gi double-under version; armbar stops at the locked position with no fabricated
  finish. Text-only sheets still never fake 3D.
- **Guards** (`/guards/`, `/guards/<slug>/`) and **Positions** (`/positions/`, `/positions/<slug>/`)
  — all 19 guards and 9 positions from `data/nodes.ts`: what it is for, goals for both roles,
  key points, technique sheets starting there plus curated related sheets, connected nodes,
  draft/not-coach-reviewed note. Every page links back to the library and map.
- **Position map** (`/map/`) — static sections for positions, guards and their connections,
  plus a lazy-loaded "all motion data" explorer over `/data/grapplemap-index.json` (all 601
  GrappleMap positions + 1,485 transitions with search and kind filter), clearly labelled raw
  community data. No large inline payload; no-JS fallback note.
- **Header/footer** — brand + nav (Start here, Library, Map) + theme toggle (icon-only on
  phones, `aria-label`); footer links to Guards, Positions, Position map, GitHub, GrappleMap,
  bjj3d + draft disclaimer.
- **Data pipeline:** `data/techniques/*.json` (zod schema in `data/schema.ts`) →
  `scripts/build-3d-data.ts` (GrappleMap → small per-technique JSON) + `scripts/build-pages.ts`
  (home, start-here, library, 72 technique pages, guards/positions indexes + 28 node pages,
  map, search index, GrappleMap raw index, sitemap 106 URLs, robots) → `vite build`.
  `scripts/render-assets.ts` regenerates committed poster + OG cards.
- **Checks:** `pnpm typecheck` clean; `pnpm test` 16/16; `pnpm test:e2e` 14 passed / 14 skipped
  (desktop + phone, 3D and text-only, library, start-here, reduced motion, no-WebGL);
  `pnpm check-links` OK (214 videos by oEmbed, 327 link targets × 106 pages); `pnpm coverage`
  reports 71/99 counted items with text, 71 with videos, 11 with 3D, 0 reviewed (catalog has
  100 items; the script excludes the `submission-defences` summary row from totals).
- **CI:** push to `main` runs typecheck → Playwright → unit tests → e2e → build → link check →
  deploy to Pages. Software-GL runner, 150 s timeout, on-demand viewer rendering.
- **Docs:** `README.md` updated for 72 sheets/11 3D; `docs/TASKS.md`; `docs/DECISIONS.md`;
  `docs/COVERAGE.md` (regenerated); `.impeccable/` captures + pending review.

## How to run

```bash
export PATH="$HOME/.nvm/versions/node/v26.15.1/bin:$PATH"   # Node v26.15.1, pnpm 12.31.0
cd /home/jocko/bjj-site
pnpm test && pnpm build && pnpm check-links
pnpm preview --port 4173 --strictPort    # http://127.0.0.1:4173/bjjuke/
```

`pnpm build` refreshes the `dist/` that preview serves. `gh` is at `$HOME/.local/bin`; run
`gh`/`git` from inside the repo directory. Scratch record writers: `scratch/lib-rec.mjs` +
`scratch/batch-*.mjs`; YouTube oEmbed helper `scratch/oembed-p3.mjs` (cache
`/tmp/opencode/oembed-p3.json`); GrappleMap captures via `scratch/bjj3d/cap-frames.mjs` or
`cap-many.mjs` against bjj3d preview on 4174.

## Next: finish docs, verify live, polish

1. Commit + push this guards/positions/map batch; check CI and live `/guards/`, `/positions/`,
   `/map/`.
2. Optional: more confirmed real GrappleMap 3D mappings where genuine motion exists. Never
   fabricate or stretch a clip; many gi techniques have no GrappleMap data, so most sheets stay
   text + video honestly.
3. Phase 4+ items in `docs/TASKS.md`: exercises, watch/read/listen, glossary, quiz, progress,
   about page; then accessibility/performance/quotes passes and Impeccable finish.

## Open items carried over

- Impeccable finish flow: `.impeccable/review/webgl/` shots go to the reviewer; then
  documenter writes `DESIGN.md` + `.impeccable/design.json`. Final owner reply must end with
  the Impeccable doctor line.
- Optional polish noted earlier: favicon cobalt arc low contrast on indigo; home phone hero sits
  below the fold.
- Technique related slugs now link to built technique sheets and known guard/position nodes;
  invalid armbar related slugs (`triangle-from-closed-guard`, `omoplata-from-closed-guard`) were
  corrected to `triangle-choke` and `omoplata`.
