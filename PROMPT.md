# Build brief: a complete Brazilian Jiu-Jitsu reference site with 3D technique animations

You are the lead engineer, designer and content editor for this project. Build it, test it and publish it to GitHub Pages. This file is the single source of truth. Read all of it before acting.

## 1. Goal and audience

The best free place to learn and review BJJ. Two readers matter most:

- A beginner who has had zero to ten classes and needs to know what they are looking at, how to stay safe and what to learn first.
- A training student who wants to look up a technique quickly on a phone, watch it from any angle and see where it leads.

When a choice is unclear, pick what helps these two.

## 2. Ground rules

1. **Never fake content.** No invented techniques, animations, links, video IDs, book details, rules or statistics. If something cannot be verified, leave it out and log it in `docs/TASKS.md`.
2. **Never fake an animation.** A technique shows 3D only if real motion data for that technique exists. Otherwise it says "3D not yet available" and offers a verified video. Do not stretch a similar move to cover it.
3. **Technique text is a draft** until a qualified coach reviews it. Every technique record has `reviewed: false` and the page shows a small "not yet coach-reviewed" note. Only the owner changes that flag.
4. **Safety first.** Every submission page says what it attacks, what can be injured, and to tap early and release immediately on a tap. Leg locks and neck attacks get a clear caution. Competition legality by belt and age comes only from the current official rulebooks (IBJJF, ADCC), with a link and the date checked.
5. **Respect other people's work.** Link to or embed content; never copy text, images or video. Keep license files and attribution for any code or data you reuse.
6. **Work in small verified steps** and commit after each one.

## 3. First actions (before any site code)

1. Check the tools: `git`, `node`, `pnpm`, `gh auth status`. If `gh` is not logged in, stop and ask the owner to run `gh auth login`.
2. Create these files:
   - `AGENTS.md`: the ground rules above, the stack, the commands, the folder layout, and the resume procedure in section 11.
   - `docs/SPEC.md`: a copy of this brief.
   - `docs/TASKS.md`: every phase in section 10 broken into checkbox tasks, each small enough to finish and verify in one sitting.
   - `docs/HANDOFF.md`: see section 11.
3. Initialise git and commit.

## 4. 3D animation: the core feature

Do not hand-author two-person grappling animation from scratch. Use real data:

- **GrappleMap** (https://github.com/Eelis/GrappleMap): public-domain database of grappling positions and transitions as two 3D skeletons. About 600 positions and 1,500 transitions. It is **no-gi only**.
- **bjj3d** (https://github.com/matheusmota-dev-br/bjj3d): a viewer built on GrappleMap with mannequins, a contact solver to reduce limbs passing through each other, joint-stress highlighting and camera direction. Code is MIT or Apache-2.0.

**Spike first.** Clone bjj3d into a scratch folder, install, run its build and tests, and view an armbar, a triangle, a sweep and a guard pass. Write what works and what breaks in `docs/DECISIONS.md`.

- If it works, reuse its data and 3D packages (keep the license and credits) and build our own site and interface around them.
- If it does not, parse `GrappleMap.txt` yourself. Read the format and joint order from the GrappleMap source code. Do not guess them. Render with three.js.

**Viewer requirements**

- Drag to rotate, pinch or scroll to zoom; preset camera angles including top-down and "your own eyes" if practical.
- Play, pause, scrub, step frame by frame, 0.25x to 1.5x speed, loop, mirror left/right.
- Step captions synced to the frames.
- The two fighters always keep the same two colours (section 7).
- "Where can I go from here?" links to the next transitions.
- Lazy-load: one small JSON file per technique, never the whole database on page load. Load three.js only on pages that show 3D.
- A still-image fallback and written steps when WebGL is unavailable. Respect `prefers-reduced-motion` by not autoplaying.
- Dispose of WebGL resources on page change. Aim for smooth playback on a mid-range phone.

**Mapping.** Keep `data/mapping.json` linking each catalog technique to a GrappleMap transition, with a confidence value. View each match before marking it confirmed. Unconfirmed matches are not shown as that technique.

## 5. Site map

1. **Home**: a live, draggable 3D transition; a "New here?" path; search.
2. **Start here (introduction)**: what BJJ is, history (cite sources), gi vs no-gi, how a roll works, scoring and positional hierarchy, belts and stripes, etiquette, hygiene, tapping and safety, what to bring to class, how to choose a gym, first-three-months roadmap.
3. **Technique library**: filter by category, starting position, gi/no-gi, level and "has 3D".
4. **Technique page**: viewer, numbered steps, key details, common mistakes, defences and escapes, related and follow-up techniques, safety note, one to three verified videos.
5. **Guards** and **Positions**: what each is for, goals for top and bottom, and links to attacks and passes.
6. **Position map**: an explorable graph of how positions connect, plus an "all motion data" explorer for every GrappleMap entry, clearly labelled as raw community data.
7. **Exercises**: see section 6.
8. **Watch, read, listen**: see section 8.
9. **Glossary** (include Portuguese and Japanese names), **Quiz**, **My progress** (saved in localStorage, with export/import), **About** (credits, licenses, disclaimer, how to report an error).

### Catalog checklist (minimum; add more when well established)

No list contains every technique. This is the required core. Track each item's status (text, video, 3D, reviewed) in `docs/COVERAGE.md`, generated from the data.

- **Positions:** standing, side control, mount, back control, knee on belly, north-south, turtle, crucifix, headquarters.
- **Guards:** closed, half, deep half, knee shield / Z, lockdown, butterfly, seated, sit-up, De La Riva, reverse De La Riva, spider, lasso, collar-sleeve, lapel and worm, X, single-leg X, K, 50/50, rubber.
- **Chokes:** rear naked, guillotine (arm-in and high-elbow), triangle, arm triangle, D'Arce, anaconda, north-south, Ezekiel, cross collar, bow and arrow, baseball bat, loop, clock, paper cutter, Von Flue, gogoplata, Peruvian necktie.
- **Arm and shoulder:** armbar (guard, mount, side), kimura, americana, omoplata, straight armlock, biceps slicer, wrist lock.
- **Legs:** straight ankle lock, inside and outside heel hook, kneebar, toe hold, calf slicer, Estima lock.
- **Sweeps:** scissor, hip bump, pendulum, butterfly, tripod, sickle, elevator, old school, waiter, berimbolo.
- **Passes:** toreando, knee cut, over-under, double under, stack, leg drag, X-pass, long step, smash.
- **Escapes:** mount (bridge and roll, elbow-knee), side control, back, knee on belly, turtle, and a defence for each major submission.
- **Takedowns:** double leg, single leg, ankle pick, collar drag, arm drag, osoto gari, seoi nage, uchi mata, tomoe nage, sprawl, safe guard pull.

Gi-dependent techniques will mostly lack 3D because the data is no-gi. That is expected: publish them with text and video.

## 6. Exercises

At least 30, each with purpose, which BJJ skills it helps, steps, sets or duration, easier and harder versions, and common mistakes.

- Solo movement: shrimp, reverse shrimp, bridge, technical stand-up, forward and backward breakfalls and rolls, granby roll, sit-outs, hip switches, leg pummelling.
- Partner drills: positional sparring, pummelling, guard retention, pass-and-reset.
- Strength, grip, conditioning, mobility and recovery.
- Injury prevention for neck, shoulders, knees, lower back and fingers.
- Three sample plans (beginner, intermediate, competitor) with rest days, and a note to check with a doctor if injured or new to exercise.

Base training and health claims on reputable sources and cite them. Animate solo exercises only if you have accurate motion data; otherwise use a verified video.

## 7. Design

Sleek and premium, clearly about grappling, not a generic template.

- **Core idea: colour carries meaning.** "You" are amber and your partner is cobalt, in the 3D figures, in the step text and in diagrams. A reader always knows whose arm is meant (also label it in words, for colour-blind readers).
- **Palette:** gi indigo `#16234A`, canvas `#F5F7FA`, ink `#11151F`, amber `#F2A900`, cobalt `#2B59C3`, red `#C62828` only for joint stress and safety warnings. Provide a dark theme. Check contrast to WCAG AA; amber needs dark text on it.
- **Belt colours** appear only to show difficulty level, with the level written too.
- **Type:** Bricolage Grotesque for headings, Instrument Sans for text, self-hosted, with fallbacks.
- **Signature moments:** the hero is a real technique the visitor can spin and scrub. The position map is the second. Keep everything else calm.
- **Texture:** a very subtle gi-weave detail in section breaks, drawn in CSS or SVG.
- **Avoid:** identical card grids everywhere, gradient blobs, fade-in on every section, stock photos, all-caps labels above every heading.
- **Phone first.** On technique pages the viewer is on top and controls are thumb-reachable, at least 44px.
- Full keyboard use, visible focus, semantic HTML, captions for anything shown only in 3D.

After building each main template, take screenshots at 390px and 1440px wide, critique them, fix the problems and only then continue.

## 8. Watch, read, listen

A curated list, not a dump. Sections: beginner start, YouTube channels, instructionals, books, podcasts, competitions and where to watch, documentaries, websites and apps. Each entry has: what it is, who it suits, free or paid, and the date checked.

Candidates to verify (add or drop based on what you find): Lachlan Giles and Submeta; Stephan Kesting (Grapplearts); Chewjitsu; Knight Jiu-Jitsu; B-Team; BJJ Fanatics; FloGrappling; IBJJF and ADCC events; *Jiu-Jitsu University* by Saulo Ribeiro; *Mastering Jujitsu* by Renzo Gracie and John Danaher; the documentary *Choke*.

**Link verification is mandatory.** Write `scripts/check-links` that requests every URL and checks every YouTube video through `https://www.youtube.com/oembed?url=VIDEO_URL&format=json`. Confirm the returned title and channel match the technique. Run it in CI. Embed with `youtube-nocookie.com`, and load the player only when clicked.

## 9. Technical

- Static site: real HTML pages, CSS and JavaScript, no server and no database. Vite for building; TypeScript where it helps or where reused code needs it. No heavy UI framework.
- Content lives in JSON or Markdown under `data/` with a schema; pages are generated from it, so adding a technique means adding one file.
- Each technique gets its own URL, title, description and social preview. Add a sitemap.
- Client-side search with a small prebuilt index.
- The site will be served from `https://USERNAME.github.io/REPO/`, so every asset and link must respect that base path.
- Tests: schema validation, link check, unit tests for data parsing, Playwright checks for home, search, a technique page with 3D, and a phone viewport. Fail on console errors.
- Budgets: Lighthouse 90+ for performance, accessibility, best practices and SEO on text pages; 3D pages show text immediately and load the viewer after.

## 10. Phases

Finish and verify each phase before the next.

- **Phase 0:** setup (section 3) and the 3D spike (section 4).
- **Phase 1:** design tokens, layout, one perfect technique page (armbar from closed guard) with 3D, then **publish to GitHub Pages immediately** so problems show early.
- **Phase 2:** 20 fundamental techniques complete, introduction, library with filters and search. Publish.
- **Phase 3:** full catalog, guards, positions, position map. Add in batches of 10 and verify each batch.
- **Phase 4:** exercises, media hub, glossary, quiz, progress tracker.
- **Phase 5:** accessibility, performance, link audit, README, final publish.

**Publishing:** create a public repo with `gh repo create`, push, and deploy with a GitHub Actions Pages workflow. Then open the live URL and check that pages, assets and 3D load. Ask the owner for the repo name before creating it. Never commit secrets or API keys.

## 11. Continuity: another model may take over at any moment

Assume your session can end without warning. The repository must hold everything needed to continue.

After **every** task: run the checks, tick `docs/TASKS.md`, rewrite `docs/HANDOFF.md`, then commit and push (once the remote exists).

`docs/HANDOFF.md` is short and always current:

- Current phase and task
- What works now, and how to run it
- Exactly what to do next
- Known bugs and failed approaches (so they are not retried)
- Open questions for the owner

**Resume procedure** (put this in `AGENTS.md`): read `AGENTS.md`, `docs/HANDOFF.md`, `docs/TASKS.md` and `docs/DECISIONS.md`; run `git status` and `git log --oneline -15`; run the build and tests; finish any half-done work; continue with the next unticked task. Do not restart or redesign finished work.

## 12. Definition of done

- Live on GitHub Pages and loading correctly on phone and desktop.
- Every catalog item has a page; `docs/COVERAGE.md` states honestly which have 3D, video and coach review.
- No broken links, no console errors, all tests pass.
- README explains how to run it, add a technique and deploy, with credits and licenses.
- Your final message lists the live URL, the repo URL and everything that is still incomplete.

Ask the owner only when blocked (login, repo name, a paid service). Otherwise make a sensible choice, record it in `docs/DECISIONS.md` and keep going.

**Start now with Phase 0.**
