# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static site generated at build time by Vite + TypeScript from `data/` records and hand-written
templates; vanilla TS client code, CSS, no UI framework, no server/database. Three.js is loaded
only on pages that show 3D. Published on GitHub Pages under `https://externallyyy.github.io/bjjuke/`.
Delegated: chosen per owner brief (`PROMPT.md`), not negotiated.

## Users

- **Primary:** a complete beginner (0–10 classes) trying to understand how a technique actually
  works and what it is called.
- **Secondary:** a training student on a phone between rounds or after class, looking up one
  technique quickly before drilling it.
- **Future reviewer:** a brown/black belt checking technique text for accuracy.

## Product Purpose

The best free place to learn and review Brazilian Jiu-Jitsu technique. Each technique has its
own page with honest, real-data 3D where motion data exists, clear written steps, safety notes
and verified videos. Success means a beginner can see the movement, read the steps, and know
what could go wrong before trying it on a partner.

## Positioning

Real motion-capture-like 3D from the public-domain GrappleMap dataset, shown only for the exact
technique where that data exists, and labelled honestly when it does not ("3D not yet
available" plus a verified video). Colour is a teaching device: **you are amber, your partner is
cobalt**, in the figures, the step text and diagrams, always backed by a word label.

## Operating Context

Phone first (one hand, in a gym or on the bus, 390px wide), then desktop. Technique text is
written for someone who has never seen the move; safety is not optional content. The owner’s
brief (`PROMPT.md`, mirrored `docs/SPEC.md`) is the single source of truth for scope, catalog,
phases and design constraints.

## Capabilities and Constraints

- Never invent techniques, rules, links, video IDs, statistics or animation. 3D only when real
  GrappleMap data exists for that exact technique; never stretch a similar move to cover it.
- Every technique record starts `reviewed: false` with a visible “not yet coach-reviewed” note;
  only the owner flips that flag.
- Submissions must say what they attack, what can be injured, and to tap early / release on a
  tap. Competition legality only from official IBJJF/ADCC rulebooks with link + date checked.
- Verified videos only (YouTube oEmbed title + channel checked, recorded in data). No copied
  text, images or video. Third-party licenses kept (bjj3d MIT/Apache-2.0, GrappleMap public
  domain, font OFL).
- Per-technique JSON is lazy-loaded; the 4.47 MB GrappleMap graph is never shipped as one file;
  three.js loads only on 3D pages; no-WebGL still image + written steps fallback; respects
  `prefers-reduced-motion`; disposes WebGL resources on page change.
- Colour: you = amber `#F2A900`, partner = cobalt `#2B59C3`; red `#C62828` only for joint
  stress / safety warnings; gi indigo `#16234A`, canvas `#F5F7FA`, ink `#11151F`; dark theme
  required; WCAG AA contrast. Belt colours only encode difficulty, accompanied by the level in
  words. Type: Bricolage Grotesque headings, Instrument Sans text, self-hosted.
- Site structure, full catalog and later phases (library, guards, positions, position map,
  exercises, media hub, glossary, quiz, progress, About) are specified in `docs/SPEC.md` §5 and
  `docs/TASKS.md`. No accounts, no server, progress is localStorage (Phase 4).
- 3D limitation on the first technique (armbar from closed guard): the GrappleMap transition
  covers only the setup and stops with the arm still bent; the page must say so.

## Brand Commitments

- Name: working title “bjjuke” (repo name chosen by owner). Tone: calm, direct, no hype, no
  sales language; a good training partner explaining, safety first.
- Colour semantics (amber = you, cobalt = partner) and the palette above are binding from the
  owner brief. Headline/body typefaces are binding. Signature moments: home hero is a real
  technique the visitor can spin and scrub; position map is the second.
- Avoid: identical card grids everywhere, gradient blobs, fade-in on every section, stock
  photos, all-caps labels above every heading.

## Evidence on Hand

- `docs/SPEC.md` / `PROMPT.md`: complete owner brief (goal, catalog, pages, viewer, design,
  phases, done criteria).
- `docs/DECISIONS.md`: Phase 0 spike results, verified GrappleMap transition indices and
  screenshots in `docs/spike/*.jpg` (armbar, triangle, pendulum sweep, knee-slice pass).
- `scratch/bjj3d` (git-ignored spike clone): built data — 601 positions, 1,485 transitions;
  `data/techniques/armlock-from-closed-guard.json` reviewed source (setup-only note).
- No coach-reviewed technique text, no chosen videos yet, no owned photography. Do not
  fabricate any of these.

## Product Principles

1. Show the real movement, or say plainly that we cannot yet.
2. A beginner should never be surprised by an injury risk; put it in front of them.
3. Colour is meaning, never decoration; the words must work without it.
4. Adding a technique means adding one verified data file, nothing hard-coded.
5. The phone in the gym bag is the first screen, not a shrunk desktop.

## Accessibility & Inclusion

WCAG AA contrast (4.5:1 body, 3:1 large/UI), full keyboard operation, visible focus, semantic
HTML, real text for everything 3D shows, word labels wherever colour carries meaning, touch
targets ≥44px, reduced-motion respected (no autoplay), no WebGL still-image + text fallback.
