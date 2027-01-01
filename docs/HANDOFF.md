# Handoff — BJJ reference site

_Last updated: 2026-12-31 (Phase 3 in progress: all 72 technique sheets written, 11 with real GrappleMap 3D)_

## Live site

- **Live URL:** https://externallyyy.github.io/bjjuke/
- **Repo:** https://github.com/externallyyy/bjjuke (public, `main`)
- **Pages:** GitHub Actions (`Deploy to GitHub Pages`, `.github/workflows/pages.yml`), build type
  `workflow`. Pushes to `main` build and deploy home, `/start-here/`, `/library/`, 72 technique
  sheets and `/data/search-index.json`.
- **Auth note:** the `gh` CLI token needed the `workflow` scope to push the workflow file
  (`gh auth refresh -s workflow`); it now has `gist, read:org, repo, workflow`.
- **Generated HTML is not tracked:** `/index.html`, `/techniques/`, `/library/`,
  `/start-here/`, `/public/sitemap.xml`, `/public/robots.txt`, `/public/data/` are built by
  `scripts/build-pages.ts` / `scripts/build-3d-data.ts` and git-ignored.

## What works now (Phase 2 live; Phase 3 techniques done, guards/positions/map pending)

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
- **Header/footer** — brand + nav (Start here, Library) + theme toggle (icon-only on phones,
  `aria-label`); footer links + draft disclaimer.
- **Data pipeline:** `data/techniques/*.json` (zod schema in `data/schema.ts`) →
  `scripts/build-3d-data.ts` (GrappleMap → small per-technique JSON) + `scripts/build-pages.ts`
  (home, start-here, library, 72 technique pages, search index, sitemap 75 URLs, robots) →
  `vite build`. `scripts/render-assets.ts` regenerates committed poster + OG cards.
- **Checks:** `pnpm typecheck` clean; `pnpm test` 14/14; `pnpm test:e2e` 14 passed / 14 skipped
  (desktop + phone, 3D and text-only, library, start-here, reduced motion, no-WebGL);
  `pnpm check-links` OK (214 videos by oEmbed, 296 link targets × 75 pages); `pnpm coverage`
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

## Next: finish Phase 3

1. Guards pages (19): what each is for, goals for top and bottom, links to attacks/passes
   (catalog list in `data/catalog.json`, SPEC §5).
2. Positions pages (9): same structure.
3. Position map: explorable graph of positions connecting techniques, plus an "all motion data"
   explorer for every GrappleMap entry, clearly labelled raw community data.
4. Screenshots 390/1440, critique, fix; publish; verify live; commit + push.
5. Optional: more confirmed real GrappleMap 3D mappings where genuine motion exists. Never
   fabricate or stretch a clip; many gi techniques have no GrappleMap data, so most sheets stay
   text + video honestly.

## Open items carried over

- Impeccable finish flow: `.impeccable/review/webgl/` shots go to the reviewer; then
  documenter writes `DESIGN.md` + `.impeccable/design.json`. Final owner reply must end with
  the Impeccable doctor line.
- Optional polish noted earlier: favicon cobalt arc low contrast on indigo; home phone hero sits
  below the fold.
- Existing records' `related` slugs may point at guards not yet built (e.g.
  fifty-fifty-guard, lockdown, turtle-escape, side-control-escape). Add those pages in Phase 3
  or fix references before final launch.
