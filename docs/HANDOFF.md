# Handoff — BJJ reference site

_Last updated: 2026-12-29 (Phase 1 complete and live; Phase 2 starting)_

## Live site

- **Live URL:** https://externallyyy.github.io/bjjuke/
- **Repo:** https://github.com/externallyyy/bjjuke (public, `main`)
- **Pages:** GitHub Actions (`Deploy to GitHub Pages`, `.github/workflows/pages.yml`), build type
  `workflow`, enabled via API. Current deploy: run 52614347052 on `fd08b34` — build + deploy
  success; home, `/techniques/armbar-from-closed-guard/`, `/data/3d/armbar-from-closed-guard.json`,
  `/og/armbar-from-closed-guard.jpg`, `/sitemap.xml` all return 200.
- **Auth note:** the `gh` CLI token needed the `workflow` scope to push the workflow file
  (`gh auth refresh -s workflow`); it now has `gist, read:org, repo, workflow`.

## What works now (Phase 1, done)

- **Home** (`/bjjuke/`) — live 3D armbar plate as hero, "Start here" path, honesty rules, list
  of techniques on the sheet. `/start-here/` and `/library/` do not exist yet (Phase 2).
- **Technique page** — `/techniques/armbar-from-closed-guard/`: vendored bjj3d viewer (line 5658,
  setup only, elbow still bent at the end — the finish is written only and the page says so),
  transport (play/pause, step, scrub, speed 0.25–1.5×, loop, mirror), 6 camera views, captions
  synced to keyframes, numbered steps, key details, mistakes, defences, related, 3 videos
  (oEmbed-verified 2026-12-26, click-to-load `youtube-nocookie.com`), tap-out safety block,
  "not yet coach-reviewed" note, unique title/description/OG card.
  - Without WebGL: still render + written steps + safety, controls hidden. Reduced motion: loads
    paused. Phones: plate on top, no sideways scroll, controls ≥44px.
- **Data pipeline:** `data/techniques/*.json` (zod schema in `data/schema.ts`) →
  `scripts/build-3d-data.ts` (GrappleMap → small per-technique JSON) + `scripts/build-pages.ts`
  (HTML, sitemap, robots) → `vite build`. `scripts/render-assets.ts` regenerates the committed
  poster + OG cards from the real viewer (needs `pnpm preview` running).
- **Checks:** `pnpm typecheck`, `pnpm test` (schema + unit), `pnpm test:e2e` (Playwright
  desktop + phone; 8 tests), `pnpm check-links` (oEmbed + all links), `pnpm coverage`
  (rewrites `docs/COVERAGE.md`; currently 1/99).
- **CI:** push to `main` runs typecheck → Playwright → unit tests → e2e → build → link check →
  deploy to Pages. E2E runs on a software-GL runner, so `playwright.config.ts` timeout is 150 s
  and the vendored viewer renders on demand (paused plates draw no frames).
- **Lighthouse** (local preview, mobile, software GL): home 71 / a11y 100 / BP 100 / SEO 100;
  technique 71 / 100 / 100 / 100. Perf is TBT from three.js + software WebGL on 3D pages; text
  pages in later phases are the ones held to 90+.
- **Docs:** `README.md` (run/build/deploy/credits), `docs/TASKS.md` (Phase 1 ticked),
  `docs/DECISIONS.md`, `docs/COVERAGE.md` (generated), `PRODUCT.md`, `.impeccable/` (brief +
  review captures).

## How to run

```bash
export PATH="$HOME/.nvm/versions/node/v26.15.1/bin:$PATH"   # Node v26.15.1, pnpm 12.31.0
cd /home/jocko/bjj-site
pnpm test && pnpm build && pnpm check-links
pnpm preview --port 4173 --strictPort    # http://127.0.0.1:4173/bjjuke/
```

Preview server may already be running on 4173. `pnpm build` refreshes the `dist/` it serves.
`gh` is at `$HOME/.local/bin`; run `gh`/`git` from inside the repo directory.

## Next: Phase 2 — 20 fundamentals, "Start here", library

1. Text-only technique variant in `scripts/build-pages.ts` (19 new records are text + videos,
   no confirmed GrappleMap mapping yet → all steps `frame: null`; no `[data-plate]`).
2. Write 19 more fundamental technique records (list + slugs in `data/catalog.json`; plan and
   video candidates in `docs/DECISIONS.md` / `scratch/find-videos.mjs`; candidates cached at
   `/tmp/opencode/yt-candidates.json` — verify every chosen id via oEmbed, `checked: 2026-12-29`).
3. `/start-here/` introduction (all SPEC §5 item 2 topics, cited sources).
4. `/library/` with filters (category, starting position, gi/no-gi, level, has 3D) + small
   prebuilt search index + client-side search, unit-tested.
5. Header nav/footer/home search entry; sitemap; OG handling for text-only pages.
6. Update tests, run all checks, screenshots 390/1440 critique, push (CI deploys), verify live.
7. Docs: tick Phase 2 boxes, regenerate coverage, update DECISIONS/HANDOFF/README.

## Open items carried over

- Impeccable finish flow: reviewer round 2 was in flight on recaptured `.impeccable/review/webgl/`
  shots; DESIGN.md (documenter) still to write after a `ship` verdict. Final reply must end with
  the Impeccable doctor line.
- Optional polish noted earlier: favicon cobalt arc low contrast on indigo; home phone hero sits
  below the fold.
