# Handoff — BJJ reference site

_Last updated: 2026-12-31 (Phase 3 in progress: 29 technique sheets, 5 with real GrappleMap 3D)_

## Live site

- **Live URL:** https://externallyyy.github.io/bjjuke/
- **Repo:** https://github.com/externallyyy/bjjuke (public, `main`)
- **Pages:** GitHub Actions (`Deploy to GitHub Pages`, `.github/workflows/pages.yml`), build type
  `workflow`, enabled via API. Latest pushed commit `c1c50b4` (CI run `52939930026`) deploys
  home, `/start-here/`, `/library/`, technique sheets and `/data/search-index.json`.
- **Auth note:** the `gh` CLI token needed the `workflow` scope to push the workflow file
  (`gh auth refresh -s workflow`); it now has `gist, read:org, repo, workflow`.
- **Generated HTML is not tracked:** `/index.html`, `/techniques/`, `/library/`,
  `/start-here/`, `/public/sitemap.xml`, `/public/robots.txt`, `/public/data/` are built by
  `scripts/build-pages.ts` / `scripts/build-3d-data.ts` and git-ignored.

## What works now (Phase 2 done; Phase 3 partial)

- **Home** (`/bjjuke/`) — live 3D armbar plate as hero, hero search form (GET `/library/?q=`),
  links to Start here + Library, "How this stays honest", `On the sheet now` lists all
  sheets with 3D/text badge, review tag, step/video counts; "New to BJJ?" block.
- **Start here** (`/start-here/`) — intro covering what BJJ is, short cited history, gi vs
  no-gi, how a round works, positions/scoring (links IBJJF rulebook + ADCC rules, no invented
  point values), belts & stripes, etiquette, hygiene, tap/release safety block, first class
  gear, choosing a gym, first-three-months roadmap linking all 20 sheets, sources & credits.
- **Library** (`/library/`) — server-rendered list of all sheets with filters (category,
  starting position, gi/no-gi, level, has 3D) and client-side search over
  `/data/search-index.json`; URL state (`?q=&category=&position=&gi=&level=&threeD=1`), count
  live region, empty state, fetch-failure fallback; clear-filters resets via native reset then
  re-filters.
- **Technique sheets** — 29 total: 5 with 3D (`armbar-from-closed-guard` line 5658,
  `triangle-choke` 5336, `pendulum-sweep` 5594, `butterfly-sweep` 7215, `knee-cut-pass` 13057)
  + 24 text-only sheets (no `[data-plate]`, no canvas, note "Text and video only — no 3D yet"). Every sheet: numbered steps, key details, mistakes,
  defences, related, 3 oEmbed-verified YouTube videos, red safety block (heading generated from
  `attack.name` + `attack.targets`, e.g. "Safety: Triangle choke attacks the carotid arteries
  and the neck"; `renderText` so `{you}`/`{partner}` label colour words work), draft banner,
  "not yet coach-reviewed" note, unique title/description/OG (text-only pages have no OG image).
  Text-only title suffix: `— steps, key details and safety | BJJuke`; 3D: `— steps, 3D and
  safety | BJJuke`.
- **Header/footer** — brand + nav (Start here, Library) + theme toggle (icon-only on phones,
  `aria-label`); footer links + draft disclaimer.
- **Data pipeline:** `data/techniques/*.json` (zod schema in `data/schema.ts`) →
  `scripts/build-3d-data.ts` (GrappleMap → small per-technique JSON) + `scripts/build-pages.ts`
  (home, start-here, library, 20 technique pages, `public/data/search-index.json`, sitemap 32
  URLs, robots) → `vite build`. `scripts/render-assets.ts` regenerates the committed poster + OG
  cards from the real viewer.
- **Checks:** `pnpm typecheck` clean; `pnpm test` 14/14 (schema validation + unit tests incl.
  `tests/unit/search.test.ts`); `pnpm test:e2e` 14 passed / 14 skipped (desktop + phone; text-only
  page, library search/filters/URL/reset, start-here, phone header/overflow/44px controls);
  `pnpm check-links` OK (87 videos by oEmbed, 126 link targets × 32 pages; 403/429 external
  fallback uses curl with browser UA; self-hosted YouTube watch URLs of already oEmbed-verified
  videos don't refetch); `pnpm coverage` → 29/99 items with text, 29 videos, 5 with 3D, 0
  reviewed.
- **CI:** push to `main` runs typecheck → Playwright → unit tests → e2e → build → link check →
  deploy to Pages. Software-GL runner, 150 s timeout, on-demand viewer rendering.
- **Docs:** `README.md` (Phase 2), `docs/TASKS.md` (Phase 2 ticked except live verify +
  screenshots), `docs/DECISIONS.md` (Phase 2 decisions appended), `docs/COVERAGE.md`
  (regenerated 2026-12-31), `.impeccable/` (brief + captures).

## How to run

```bash
export PATH="$HOME/.nvm/versions/node/v26.15.1/bin:$PATH"   # Node v26.15.1, pnpm 12.31.0
cd /home/jocko/bjj-site
pnpm test && pnpm build && pnpm check-links
pnpm preview --port 4173 --strictPort    # http://127.0.0.1:4173/bjjuke/
```

Preview server may already be running on 4173. `pnpm build` refreshes the `dist/` it serves.
`gh` is at `$HOME/.local/bin`; run `gh`/`git` from inside the repo directory.

## Next: Phase 3 — full catalog, guards, positions, position map

1. Add remaining 43 technique sheets in batches (chokes, arm/shoulder, legs, sweeps,
   passes, escapes, takedowns — full minimum list in `docs/SPEC.md` §5); each batch:
   verified videos via oEmbed, safety fields, schema + link checks, commit + push.
   `scratch/oembed-p3.mjs` verifies ids into `/tmp/opencode/oembed-p3.json`;
   `scratch/lib-rec.mjs` emits records; candidates in `/tmp/opencode/yt-candidates-p3.json`.
   Also keep adding confirmed real GrappleMap 3D mappings (view candidate clips first).
2. Guards pages (what it's for, goals for top/bottom, links to attacks and passes).
3. Positions pages (same structure).
4. Position map: explorable graph of positions + "all motion data" explorer for every
   GrappleMap entry, clearly labelled raw community data.
5. Screenshots 390/1440, critique, fix; publish; verify live; commit + push.

## Open items carried over

- Impeccable finish flow: recaptured `.impeccable/review/webgl/` shots (home, technique,
  triangle text-only, start-here, library; dark+light, desktop+phone; stitched full pages with
  fixed scroll-height clipping) go to the reviewer; then documenter writes `DESIGN.md` +
  `.impeccable/design.json`. Final owner reply must end with the Impeccable doctor line.
- Optional polish noted earlier: favicon cobalt arc low contrast on indigo; home phone hero sits
  below the fold.
