# Phase checklist — BJJ reference site

Tick a box only after the step is done **and verified**. One checkbox = one sitting-sized,
verifiable step. Rules and full requirements live in `docs/SPEC.md` (copy of `PROMPT.md`).

## Phase 0 — Setup and 3D spike

### 0.1 Setup (SPEC section 3)
- [x] Check tools: `git`, `node`, `pnpm`, `gh auth status` (node via nvm v26.15.1; pnpm 12.31.0
      installed; gh logged in as `externallyyy`)
- [x] Create project folder `bjj-site/` with `PROMPT.md` copied in
- [x] Write `AGENTS.md` (ground rules, stack, commands, layout, resume procedure)
- [x] Write `docs/SPEC.md` (copy of `PROMPT.md`)
- [x] Write `docs/TASKS.md` (this file)
- [x] Write `docs/HANDOFF.md`
- [x] Write `docs/DECISIONS.md`
- [x] Initialise git repository and make first commit

### 0.2 3D spike (SPEC section 4)
- [x] Clone `bjj3d` (https://github.com/matheusmota-dev-br/bjj3d) into `scratch/` and inspect its
      README, license, package layout and data format
- [x] Install dependencies and run the bjj3d build (601 positions, 1,485 transitions, 2 reviewed
      techniques; Vite build OK; needed `pnpm exec playwright install chromium` for tests)
- [x] Run bjj3d tests and record what passes/fails (238/238 pass, 100% coverage; needed Playwright
      Chromium)
- [x] Load and view an armbar; judge whether it reads clearly (`t#458` KOB armbar, `t#92` closed
      guard armbar setup — clear, ring + hyperextension warning)
- [x] Load and view a triangle; judge (`t#78` lock, `t#81` perpendicular triangle — clear, neck
      ring + choke warning)
- [x] Load and view a sweep; judge (`t#90` pendulum sweep→mount, `t#157` butterfly sweep — clear)
- [x] Load and view a guard pass; judge (`t#407` knee slice pass, `t#194` over/under pass — clear)
- [x] Inspect `GrappleMap` (https://github.com/Eelis/GrappleMap): license, file format, joint
      order from source code (not guessed), rough size
- [x] Take a screenshot/record evidence of the spike views for the decision record
      (`docs/spike/*.jpg`)
- [x] Write the spike findings (what works, what breaks, chosen path) in `docs/DECISIONS.md`
- [x] Commit

## Phase 1 — Design system and first technique page, published

- [x] Decide repo name with owner (`bjjuke`); create public repo with `gh repo create`; push
      → https://github.com/externallyyy/bjjuke (live URL https://externallyyy.github.io/bjjuke/)
- [x] Scaffold Vite + TypeScript static-site project (`package.json`, `tsconfig`, `vite.config`
      with base path support, folder layout from AGENTS.md)
- [x] Add scripts: dev, build, preview, test, test:e2e, check-links, coverage
- [x] Design tokens: palette (gi indigo `#16234A`, canvas `#F5F7FA`, ink `#11151F`, amber
      `#F2A900`, cobalt `#2B59C3`, red `#C62828` for stress/safety only), dark theme, spacing,
      radii, type scale; check contrast WCAG AA
- [x] Self-host fonts: Bricolage Grotesque (headings), Instrument Sans (text), with fallbacks
- [x] Define data schema for a technique record (slug, title, category, position, gi, level,
      steps, details, mistakes, defences, related, safety, videos, mapping, reviewed:false)
- [x] Write the armbar-from-closed-guard technique record (verified video links only)
- [x] Build base layout: header/nav, footer, phone-first, skip link, focus styles, theme toggle
- [x] Build reusable 3D viewer component from the Phase 0 spike path: rotate, zoom presets,
      play/pause/scrub/step/0.25–1.5x/loop/mirror, synced captions, amber/cobalt figures,
      "where next" links, lazy JSON + lazy three.js, no-WebGL fallback, reduced-motion,
      dispose on page change
- [x] Build `data/mapping.json` with the armbar-from-closed-guard mapping + confidence
- [x] Build the one complete technique page (armbar from closed guard) with viewer, numbered
      steps, key details, mistakes, escapes, related, safety note, verified video(s),
      "not yet coach-reviewed" note, unique title/description/social preview
- [x] Capture screenshots at 390px and 1440px, critique, fix problems
- [x] Add sitemap + social preview meta
- [x] Add GitHub Actions Pages workflow; first publish; check live URL on phone/desktop
      (pages, assets, 3D load — verified live 2026-12-29: home/technique/data/og/sitemap all 200)
- [x] Commit and push

## Phase 2 — 20 fundamentals, introduction, library

- [x] Verify + write the 20 fundamental technique records (verified videos, safety notes,
      reviewed:false)
- [x] Build the "Start here" introduction covering every topic listed in SPEC section 5 item 2
      (cite sources for history/rules/belts)
- [x] Build the technique library page: filter by category, starting position, gi/no-gi, level,
      has-3D; small prebuilt search index; client-side search
- [ ] Screenshots at 390/1440, critique, fix
- [x] Tests: schema validation, search unit test, Playwright checks (home, search, technique
      page with 3D, phone viewport), console-error fail
- [ ] Publish to GitHub Pages; verify live
- [x] Commit and push

## Phase 3 — Full catalog, guards, positions, position map

- [x] Add all 72 catalog technique sheets in batches (chokes, arm/shoulder, legs, sweeps,
      passes, escapes, takedowns — full list in SPEC section 5); verify each batch (schema,
      links, safety fields, 3D mapping only where confirmed); 11 have real GrappleMap 3D
      while 61 stay text + video honestly; all `reviewed:false`
- [x] `docs/COVERAGE.md` generated from data
- [x] Guards pages (what it's for, goals for top/bottom, links to attacks and passes)
- [x] Positions pages (same structure)
- [x] Position map: explorable graph of positions + "all motion data" explorer for every
      GrappleMap entry, clearly labelled raw community data
- [x] Screenshots at 390/1440, critique, fix (Phase 3 pages)
- [x] Phase 3 built and verified (72 sheets, 11 with 3D, 19 guards, 9 positions, map + explorer); publish checked after push
- [x] Commit and push

## Phase 4 — Exercises, watch/read/listen, glossary, quiz, progress

- [ ] Write 30+ exercises with purpose, skills, steps, sets/duration, easier/harder, common
      mistakes; sources cited
- [ ] Three sample plans (beginner, intermediate, competitor) with rest days + medical note
- [ ] Curated "Watch, read, listen" list with verified links (check-links), sections per SPEC
      section 8, each entry with what/who/free-or-paid/date checked
- [ ] Glossary (with Portuguese and Japanese names)
- [ ] Quiz
- [ ] My progress (localStorage, export/import)
- [ ] About page (credits, licenses, disclaimer, how to report an error)
- [ ] Screenshots at 390/1440, critique, fix
- [ ] Publish; verify live
- [ ] Commit and push

## Phase 5 — Polish, accessibility, speed, final publish

- [ ] Accessibility pass: keyboard-only use, visible focus, semantic HTML, captions for 3D-only
      info, reduced motion, contrast
- [ ] Performance pass: Lighthouse 90+ for performance/accessibility/best-practices/SEO on text
      pages; 3D pages show text immediately, viewer loads after
- [ ] Full link audit (`pnpm check-links`), zero broken links, zero console errors
- [ ] README: how to run, add a technique, deploy; credits + licenses
- [ ] Final publish to GitHub Pages; verify phone + desktop
- [ ] Final report: live URL, repo URL, everything still incomplete (link `docs/TASKS.md` +
      `docs/COVERAGE.md`)

## Open questions / blocked items log

- [x] **Repo name** — ask owner before `gh repo create` (owner chose `bjjuke`)
- (add new items here as they come up)
