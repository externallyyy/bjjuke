// Generates the HTML pages, sitemap and robots.txt from data/ before Vite builds.
//   node scripts/build-pages.ts
// Outputs (all git-ignored build inputs):
//   index.html, techniques/<slug>/index.html, public/sitemap.xml, public/robots.txt
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BELTS, CATEGORIES, techniqueSchema, type Technique } from "../data/schema.ts";
import { escapeHtml, renderText, youtubeWatchUrl } from "../src/lib/text.ts";
import { searchTextFor, type SearchItem } from "../src/lib/search.ts";
import { NODES, type NodeRecord } from "../data/nodes.ts";
import { buildGraph, parse } from "@bjj3d/grapplemap";

const root = new URL("..", import.meta.url).pathname;
const base = (process.env.BASE_PATH ?? "/bjjuke/").replace(/\/?$/, "/");
const SITE = "https://externallyyy.github.io/bjjuke/";
const updated = "2026-12-29";

interface SourceSegment {
  line: number;
  transition: string;
  from: string | null;
  to: string | null;
}

interface Frame3d {
  id: string;
  source: { dataset: string; license: string; line: number; transition: string; from: string | null; to: string | null; segments?: SourceSegment[] };
  end?: { line: number; to: string | null };
  coverage: string;
  checked: string;
  you: 0 | 1;
  kind: string | null;
  substeps: number;
  last: number;
  frames: number;
  poses: string[];
  next: { line: number; name: string; from: string | null; to: string | null; mover: string | null; last: number; frames: number }[];
}

const techniques: Technique[] = readdirSync(join(root, "data/techniques"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => techniqueSchema.parse(JSON.parse(readFileSync(join(root, "data/techniques", f), "utf8"))));
const bySlug = new Map(techniques.map((t) => [t.slug, t]));
const nodesBySlug = new Map(NODES.map((n) => [n.slug, n]));
const nodeHref = (n: NodeRecord) => `${base}${n.kind === "guard" ? "guards" : "positions"}/${n.slug}/`;
const nodeKindLabel = (n: NodeRecord) => (n.kind === "guard" ? "Guard" : "Position");
const techniquesStartingAt = (slug: string) => techniques.filter((t) => t.startingPosition.slug === slug);

const mapping = JSON.parse(readFileSync(join(root, "data/mapping.json"), "utf8")) as {
  entries: Record<string, { coverage: string; viewerNote?: string; confidence: string }>;
};
const manifestPath = join(root, "public/data/3d/manifest.json");
const manifest = existsSync(manifestPath)
  ? (JSON.parse(readFileSync(manifestPath, "utf8")) as { mapping: Record<string, { json: string }> })
  : { mapping: {} };

function frame3d(slug: string): Frame3d | null {
  const m = manifest.mapping[slug];
  if (!m) return null;
  return JSON.parse(readFileSync(join(root, "public/data/3d", m.json), "utf8")) as Frame3d;
}

// ---------------------------------------------------------------- shared pieces

const ICON_PLAY = `<svg class="ico ico--play" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M8 5.3v13.4L19 12z" fill="currentColor"/></svg>`;
const ICON_PAUSE = `<svg class="ico ico--pause" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>`;
const ICON_PREV = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_NEXT = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_WATCH = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M8 5.3v13.4L19 12z" fill="currentColor"/></svg>`;
const BRAND_MARK = `<svg class="brand__mark" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false"><rect width="28" height="28" rx="7" fill="#1d2f61"/><path d="M7 19.5c3.2-1 5.2-4.2 5.6-9" stroke="#F2A900" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M15.4 9.5c.4 4.8 2.4 8 5.6 9" stroke="#2B59C3" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;

const THEME_BOOT = `<script>(function(){try{var t=localStorage.getItem("bjjuke.theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="light";}})();</script>`;

function head(opts: { title: string; description: string; canonical: string; image?: string; imageAlt?: string; scripts: string[] }): string {
  const { title, description, canonical, image, imageAlt, scripts } = opts;
  const meta = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    `<meta name="theme-color" content="#0f1930">`,
    `<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">`,
    `<meta property="og:site_name" content="BJJuke">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    image ? `<meta property="og:image" content="${escapeHtml(image)}">` : "",
    image ? `<meta property="og:image:width" content="1200">` : "",
    image ? `<meta property="og:image:height" content="630">` : "",
    image && imageAlt ? `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}">` : "",
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    image ? `<meta name="twitter:image" content="${escapeHtml(image)}">` : "",
    THEME_BOOT,
    `<link rel="stylesheet" href="/src/styles.css">`,
    `<script type="module" src="/src/main.ts"></script>`,
    ...scripts.map((s) => `<script type="module" src="${s}"></script>`),
  ];
  return meta.filter(Boolean).join("\n  ");
}

function header(): string {
  return `<a class="skip" href="#main">Skip to content</a>
<header class="topbar">
  <div class="topbar__inner">
    <a class="brand" href="${base}" aria-label="BJJuke home">
      ${BRAND_MARK}
      <span class="brand__name">BJJuke</span>
      <span class="brand__tag">Free BJJ reference</span>
    </a>
    <nav class="topnav" aria-label="Main">
      <a href="${base}start-here/">Start here</a>
      <a href="${base}library/">Library</a>
      <a href="${base}map/">Map</a>
    </nav>
    <button class="themebtn" type="button" data-theme-toggle aria-pressed="false" aria-label="Toggle dark theme">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
      <span>Dark theme</span>
    </button>
  </div>
</header>`;
}

function footer(): string {
  return `<div class="weave weave--foot" aria-hidden="true"></div>
<footer class="foot">
  <div class="foot__inner">
    <div class="foot__about">
      <p class="foot__name">BJJuke</p>
      <p>Free Brazilian Jiu-Jitsu reference. No account, no ads, no invented data.</p>
    </div>
    <ul class="foot__links">
      <li><a href="${base}guards/">Guards</a></li>
      <li><a href="${base}positions/">Positions</a></li>
      <li><a href="${base}map/">Position map</a></li>
      <li><a href="https://github.com/externallyyy/bjjuke" rel="noopener">Source on GitHub</a></li>
      <li><a href="https://github.com/Eelis/GrappleMap" rel="noopener">GrappleMap (public domain)</a></li>
      <li><a href="https://github.com/matheusmota-dev-br/bjj3d" rel="noopener">bjj3d viewer (MIT OR Apache-2.0)</a></li>
    </ul>
  </div>
  <p class="foot__fine">Draft content, not yet coach-reviewed. Train with a qualified instructor, and tap early.</p>
</footer>`;
}

function page(opts: { title: string; description: string; canonical: string; image?: string; imageAlt?: string; scripts: string[]; bodyClass: string; body: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
  ${head(opts)}
</head>
<body class="${opts.bodyClass}">
${header()}
${opts.body}
${footer()}
</body>
</html>
`;
}

// ---------------------------------------------------------------- the 3D plate

interface PlateOpts {
  variant: "technique" | "home";
  base: string;
  data: Frame3d;
  title: string;
  poster: boolean;
  scrubMax: number;
  stepFrames: number[];
  steps?: Technique["steps"];
}

function stageAndControls(o: PlateOpts): string {
  const { data, base: b, variant } = o;
  const posterImg = `img/${data.id}-still.jpg`;
  const hasPoster = o.poster && existsSync(join(root, "public", posterImg));
  const poster = hasPoster
    ? `<img class="plate__poster-img" src="${b}${posterImg}" alt="" width="1200" height="900" decoding="async">`
    : `<div class="plate__poster-empty" aria-hidden="true"><span>3D plate</span></div>`;
  const ticks = Array.from({ length: o.scrubMax + 1 }, (_, k) => {
    const step = o.stepFrames.includes(k);
    return `<i class="tick${step ? " tick--step" : ""}" style="left:${((k / Math.max(1, o.scrubMax)) * 100).toFixed(2)}%"></i>`;
  }).join("");
  const scrubId = `scrub-${variant}`;
  const speeds = ["0.25", "0.5", "0.75", "1", "1.25", "1.5"]
    .map((v) => `<option value="${v}"${v === "1" ? " selected" : ""}>${v}×</option>`)
    .join("");
  const cam = (sem: string, label: string, pressed = false) =>
    `<button type="button" data-cam="${sem}" aria-pressed="${pressed}">${label}</button>`;

  return `<div class="plate__stagecol">
  <div class="plate__stage" data-plate-stage aria-busy="true">
    <canvas class="plate__canvas" data-plate-canvas role="img" aria-label="3D motion plate of ${escapeHtml(o.title)}. Amber is you, cobalt is your partner. Every move is also written out in the steps below."></canvas>
    <div class="plate__poster" data-plate-poster>${poster}</div>
    <ul class="plate__legend" aria-label="Figure colours">
      <li><i class="dot dot--you" aria-hidden="true"></i>You</li>
      <li><i class="dot dot--partner" aria-hidden="true"></i>Partner</li>
    </ul>
    ${
      variant === "technique" && o.steps
        ? `<p class="plate__scope">3D shows ${
            o.stepFrames.length === o.steps.length ? `all ${o.steps.length}` : `${o.stepFrames.length} of ${o.steps.length}`
          } written steps</p>`
        : ""
    }
    <p class="plate__loading" data-plate-loading>Loading 3D motion…</p>
    <div class="plate__fallback">
      <p class="plate__fallback-title">3D isn’t available here</p>
      <p class="plate__fallback-text">The browser or device couldn’t start WebGL. The written steps below cover the same ground.</p>
    </div>
  </div>
  <div class="plate__controls" data-plate-controls>
    <div class="transport">
      <button class="btn btn--play" type="button" data-plate-play data-playing="false" aria-label="Play the 3D animation">
        ${ICON_PLAY}${ICON_PAUSE}<span data-play-label>Play</span>
      </button>
      <div class="stepper" role="group" aria-label="Step one keyframe">
        <button class="btn btn--icon" type="button" data-plate-prev aria-label="Previous keyframe">${ICON_PREV}</button>
        <span class="count"><output data-plate-count aria-label="Keyframe 0 of ${o.scrubMax}">0 / ${o.scrubMax}</output></span>
        <button class="btn btn--icon" type="button" data-plate-next aria-label="Next keyframe">${ICON_NEXT}</button>
      </div>
      <label class="speed"><span class="sr-only">Playback speed</span><select data-plate-speed>${speeds}</select></label>
      <button class="btn btn--toggle" type="button" data-plate-loop aria-pressed="false">Loop</button>
      <button class="btn btn--toggle" type="button" data-plate-mirror aria-pressed="false">Mirror</button>
    </div>
    <div class="scrub">
      <label class="sr-only" for="${scrubId}">Scrub through the animation</label>
      <input id="${scrubId}" class="scrub__range" type="range" min="0" max="${o.scrubMax}" step="0.01" value="0" data-plate-scrub>
      <div class="scrub__ticks" aria-hidden="true">${ticks}</div>
    </div>
    <div class="views" role="group" aria-label="Camera view">
      <span class="views__label" aria-hidden="true">View</span>
      ${cam("directed", "Auto", true)}${cam("free", "Drag")}${cam("side", "Side")}${cam("top", "Top")}${cam("you", "Your eyes")}${cam("partner", "Partner’s eyes")}
    </div>
    <p class="plate__hint" data-plate-hint hidden>Drag to rotate the view. Scroll or pinch to zoom.</p>
  </div>
</div>`;
}

function plateStepsJson(steps: Technique["steps"]): string {
  const minimal = steps.map((s) => ({ frame: s.frame, title: s.title, text: s.text }));
  return JSON.stringify(minimal).replace(/</g, "\\u003c");
}

// ---------------------------------------------------------------- technique page

function frameLabel(frame: number, last: number): string {
  return frame >= last ? `frame ${frame} · end of 3D` : `frame ${frame} in 3D`;
}

function techniquePage(t: Technique): string {
  const data = frame3d(t.slug);
  const entry = mapping.entries[t.slug];
  const url = `${SITE}techniques/${t.slug}/`;
  const og = existsSync(join(root, "public/og", `${t.slug}.jpg`)) ? `${SITE}og/${t.slug}.jpg` : undefined;
  const synced = t.steps.filter((s) => s.frame !== null);
  const unsynced = t.steps.length - synced.length;
  const unsyncedNums = t.steps.map((s, i) => (s.frame === null ? i + 1 : null)).filter((n): n is number => n !== null);
  const writtenOnly = unsyncedNums.length <= 1 ? unsyncedNums.map((n) => `Step ${n}`).join("") : `Steps ${unsyncedNums.slice(0, -1).join(", ")} and ${unsyncedNums.at(-1)}`;

  const safetyHeading = t.attack
    ? `Safety: ${escapeHtml(t.attack.name)} attacks ${escapeHtml(joinThe(t.attack.targets))}`
    : "Safety: read before you drill";
  const draftLead = data ? "public GrappleMap motion data and the videos" : "the reference videos";

  const intro = `<header class="plate__intro">
      <p class="plate__crumb"><span>${escapeHtml(t.categoryLabel)}</span> · starting in ${escapeHtml(t.startingPosition.name)}</p>
      <h1 id="tech-title">${escapeHtml(t.title)}</h1>
      <ul class="plate__meta" aria-label="Technique facts">
        <li><span class="belt belt--${t.level.belt}" aria-hidden="true"></span>${escapeHtml(cap(t.level.belt))} belt · ${escapeHtml(t.level.label)}</li>
        <li>${escapeHtml(t.gi === "both" ? "Gi or no-gi" : t.gi === "gi" ? "Gi" : "No-gi")}</li>
      </ul>
      <p class="plate__review"><span class="review-dot" aria-hidden="true"></span>Not yet coach-reviewed · draft</p>
    </header>`;

  const plate = data
    ? `<section class="plate" data-plate data-slug="${t.slug}" data-you="${data.you}" data-src="${base}data/3d/${t.slug}.json" aria-labelledby="tech-title">
  <div class="plate__grid">
    ${intro}
    ${stageAndControls({ variant: "technique", base, data, title: t.title, poster: true, scrubMax: data.last, stepFrames: synced.map((s) => s.frame as number), steps: t.steps })}
    <div class="plate__now">
      <div class="now" data-cap-main>
        <p class="now__label">Now showing</p>
        <p class="now__title"><span class="now__num" data-cap-num>1</span> <span data-cap-title>${escapeHtml(t.steps[0].title)}</span></p>
        <p class="now__text" data-cap-text>${renderText(t.steps[0].text)}</p>
      </div>
      <div class="now now--next" data-cap-next>
        <p class="now__label">Raw GrappleMap transition</p>
        <p class="now__title" data-next-title>Next transition</p>
        <p class="now__text" data-next-meta></p>
        <p class="now__text">This plays the raw community motion, not a checked lesson.</p>
        <button class="btn btn--ghost" type="button" data-back>← Back to the main transition</button>
      </div>
    </div>
    <aside class="plate__note" aria-label="What the 3D shows">
      <p class="plate__aside-title">Real motion, real limit</p>
      <p>${renderText(entry?.viewerNote ?? "3D is shown only where GrappleMap has real motion for this technique.")}</p>
    </aside>
    ${
      data?.next.length
        ? `<aside class="plate__next" aria-labelledby="next-h">
      <h2 id="next-h" class="plate__aside-title">Where can I go from here?</h2>
      <p class="plate__next-lead">From the final position (<em>${escapeHtml((data.end?.to ?? data.source.to) ?? "end")}</em>), GrappleMap has ${data.next.length === 1 ? "one outgoing transition" : `${data.next.length} outgoing transitions`}:</p>
      ${data.next
        .map(
          (n, i) =>
            `<button class="nextmove" type="button" data-show-next="${i}"><span class="nextmove__name">${escapeHtml(cap(n.name))} → ${escapeHtml(n.to ?? "next position")}</span><span class="nextmove__meta">line ${n.line} · moved by ${n.mover ? `${(n.mover === "top") === (data.you === 0) ? "you" : "your partner"} (${n.mover})` : "the mover"}</span></button>`,
        )
        .join("\n      ")}
      <p class="plate__fine">Raw community data, not yet checked as a lesson. It plays in the plate above.</p>
    </aside>`
        : ""
    }
    <aside class="plate__prov" aria-label="Data provenance">
      <dl>
        <div><dt>Motion</dt><dd>GrappleMap · public domain · ${
          data?.source.segments
            ? `lines ${data.source.segments.map((s) => s.line).join(" → ")} (chained)`
            : `line ${data?.source.line ?? "—"}`
        }</dd></div>
        <div><dt>Solved</dt><dd>${data?.frames ?? 0} solved frames · ${(data?.last ?? 0) + 1} keyframes</dd></div>
        <div><dt>Checked</dt><dd>${escapeHtml(data?.checked ?? t.updated)}</dd></div>
      </dl>
    </aside>
  </div>
  <script type="application/json" data-plate-steps>${plateStepsJson(t.steps)}</script>
  <p class="sr-only" data-plate-status role="status" aria-live="polite"></p>
</section>`
    : `<section class="plate plate--textonly" aria-labelledby="tech-title">
  <div class="plate__grid">
    ${intro}
    <aside class="plate__note" aria-label="No 3D for this technique">
      <p class="plate__aside-title">Text and video only — no 3D yet</p>
      <p>GrappleMap has no checked motion clip for ${escapeHtml(t.title)} yet, so this sheet has no 3D plate. The numbered steps, key details, mistakes, defences and videos below cover it.</p>
    </aside>
    <aside class="plate__prov" aria-label="Data provenance">
      <dl>
        <div><dt>Motion</dt><dd>No matched GrappleMap clip · text and video only</dd></div>
        <div><dt>Checked</dt><dd>${escapeHtml(t.updated)}</dd></div>
      </dl>
    </aside>
  </div>
</section>`;

  const steps = t.steps
    .map((s, i) => {
      const frame = s.frame;
      const action = !data
        ? ""
        : frame !== null
          ? `<button class="frame-btn" type="button" data-step-jump data-frame="${frame}" aria-label="Show step ${i + 1}: ${frameLabel(frame, data.last)} on the plate">${ICON_WATCH}<span>${frameLabel(frame, data.last)}</span></button>`
          : `<span class="frame-static">Not in the 3D data — written step</span>`;
      return `<li class="step${frame === null ? " step--unframed" : ""}" data-step="${i}" data-frame="${frame ?? ""}" id="step-${i + 1}">
        <span class="step__num" aria-hidden="true">${i + 1}</span>
        <div class="step__body">
          <h3 class="step__title">${escapeHtml(s.title)}</h3>
          <p class="step__text">${renderText(s.text)}</p>
          ${action}
        </div>
      </li>`;
    })
    .join("\n      ");

  const details = t.keyDetails
    .map((d) => `<li class="ledger__row"><h3>${escapeHtml(d.title)}</h3><p>${renderText(d.text)}</p></li>`)
    .join("\n        ");

  const mistakes = t.mistakes
    .map(
      (m) => `<li class="mistake">
          <p class="mistake__wrong"><span class="mistake__tag">Mistake</span>${escapeHtml(m.mistake)}</p>
          <p class="mistake__fix"><span class="mistake__tag">Fix</span>${renderText(m.fix)}</p>
        </li>`,
    )
    .join("\n        ");

  const defences = t.defences
    .map((d) => `<li class="ledger__row"><h3>${escapeHtml(d.title)}</h3><p>${renderText(d.text)}</p></li>`)
    .join("\n        ");

  const related = t.related
    .map((r) => {
      const target = bySlug.get(r.slug);
      const node = target ? undefined : nodesBySlug.get(r.slug);
      const name = target
        ? `<a class="related__name" href="${base}techniques/${r.slug}/">${escapeHtml(target.title)}</a>`
        : node
          ? `<a class="related__name" href="${nodeHref(node)}">${escapeHtml(node.name)}</a>`
          : `<span class="related__name">${escapeHtml(r.name)}</span>`;
      const status = target ? "" : node ? `<span class="related__status">${nodeKindLabel(node)}</span>` : `<span class="related__status">Not built yet</span>`;
      return `<li class="related__row${target || node ? "" : " related__row--planned"}">${name}<span class="related__note">${renderText(r.note)}</span>${status}</li>`;
    })
    .join("\n        ");

  const videos = t.videos
    .map(
      (v) => `<li class="video">
          <button class="video__facade" type="button" data-youtube="${v.youtubeId}" data-video-title="${escapeHtml(v.title)} — ${escapeHtml(v.channel)}">
            <span class="sr-only">Play video:</span>
            <span class="video__play" aria-hidden="true">${ICON_WATCH}</span>
            <span class="video__text">
              <span class="video__focus">${escapeHtml(v.focus)}</span>
              <span class="video__title">${escapeHtml(v.title)}</span>
              <span class="video__meta">${escapeHtml(v.channel)} · YouTube</span>
              <span class="video__note">${escapeHtml(v.note)}</span>
            </span>
          </button>
          <a class="video__ext" href="${youtubeWatchUrl(v.youtubeId)}" target="_blank" rel="noopener">Open on YouTube<span class="sr-only">: ${escapeHtml(v.title)}</span> <span aria-hidden="true">↗</span></a>
        </li>`,
    )
    .join("\n        ");

  const checked = [...new Set(t.videos.map((v) => v.checked))].join(", ");
  const body = `<main id="main" class="page page--technique">
${plate}
<div class="weave" aria-hidden="true"></div>
<article class="sheet">
  <aside class="draft" aria-label="Review status">
    <p class="draft__flag"><span class="draft__dot" aria-hidden="true"></span>Draft · not yet coach-reviewed</p>
    <p>This sheet was built from ${draftLead} listed below. A qualified coach has not checked the text yet. Where this page and your coach disagree, your coach is the authority.</p>
  </aside>

  ${
    t.safety
      ? `<section class="safety" aria-labelledby="safety-title">
    <div class="safety__head">
      <span class="safety__bang" aria-hidden="true">!</span>
      <h2 id="safety-title">${safetyHeading}</h2>
    </div>
    <dl class="safety__facts">
      <div><dt>What it attacks</dt><dd>${renderText(t.safety.attacks)}</dd></div>
      <div><dt>What it can injure</dt><dd><ul class="injury-list">${t.safety.canInjure.map((x) => `<li>${renderText(x)}</li>`).join("")}</ul></dd></div>
      <div><dt>Tap</dt><dd>${renderText(t.safety.tap)}</dd></div>
      <div><dt>Release</dt><dd>${renderText(t.safety.release)}</dd></div>
    </dl>
  </section>`
      : ""
  }

  <section class="block" id="steps" aria-labelledby="steps-title">
    <header class="block__head">
      <h2 id="steps-title">Steps</h2>
      <p class="block__sub">${
        data
          ? `Steps with a frame button play on the 3D plate above. ${writtenOnly ? `${writtenOnly} ${unsynced === 1 ? "is" : "are"} written only — not shown in the 3D motion.` : ""}`
          : "Every step is written out. There is no 3D plate for this technique yet."
      }</p>
    </header>
    <ol class="steps">
      ${steps}
    </ol>
  </section>

  <div class="weave weave--in" aria-hidden="true"></div>

  <section class="block" aria-labelledby="details-title">
    <header class="block__head"><h2 id="details-title">Key details</h2></header>
    <ul class="ledger">
      ${details}
    </ul>
  </section>

  <section class="block" aria-labelledby="mistakes-title">
    <header class="block__head">
      <h2 id="mistakes-title">Common mistakes</h2>
    </header>
    <ul class="mistakes">
      ${mistakes}
    </ul>
  </section>

  <section class="block" aria-labelledby="defences-title">
    <header class="block__head">
      <h2 id="defences-title">If someone does this to you</h2>
      <p class="block__sub">Defences and escapes, in the order to try them.</p>
    </header>
    <ul class="ledger ledger--defence">
      ${defences}
    </ul>
  </section>

  <section class="block" aria-labelledby="related-title">
    <header class="block__head">
      <h2 id="related-title">Related &amp; follow-ups</h2>
      <p class="block__sub">Where this position usually goes next. Planned sheets are not written yet — nothing here pretends to be a finished guide.</p>
    </header>
    <ul class="related">
      ${related}
    </ul>
  </section>

  <section class="block" aria-labelledby="videos-title">
    <header class="block__head">
      <h2 id="videos-title">Watch it</h2>
      <p class="block__sub">Titles and channels were checked against YouTube on ${escapeHtml(checked)}. Nothing loads from YouTube until you press play.</p>
    </header>
    <ul class="videos">
      ${videos}
    </ul>
  </section>

  <section class="block block--credits" aria-labelledby="credits-title">
    <h2 id="credits-title">Sources &amp; credits</h2>
    <ul class="credits">
      ${
        data
          ? `<li><span>Motion</span><p>${escapeHtml(t.credits.motion)}. ${
              data.source.segments
                ? `The clip chains ${data.source.segments.length} GrappleMap transitions in order: ${data.source.segments
                    .map((s) => `“${escapeHtml(s.transition)}” (line ${s.line}, ${escapeHtml(s.from ?? "start")} → ${escapeHtml(s.to ?? "end")})`)
                    .join("; ")}.`
                : `The transition is stored as “${escapeHtml(data.source.transition)}” from “${escapeHtml(data.source.from ?? "")}” to “${escapeHtml(data.source.to ?? "")}”.`
            }</p></li>`
          : `<li><span>Motion</span><p>${escapeHtml(t.credits.motion)}.</p></li>`
      }
      <li><span>Viewer</span><p>${escapeHtml(t.credits.viewer)}.${data ? " Changes: palette, per-figure colours, tension colour." : ""}</p></li>
      <li><span>Videos</span><p>Owned by their channels and embedded from YouTube only after a click. Titles and channels checked ${escapeHtml(checked)}.</p></li>
      <li><span>Fonts</span><p>Bricolage Grotesque and Instrument Sans, SIL Open Font License 1.1 (licence texts ship at <code>licenses/</code>).</p></li>
    </ul>
    <p class="credits__review">Review status: <strong>not yet coach-reviewed</strong> · sheet updated ${escapeHtml(t.updated)}</p>
  </section>
</article>
</main>`;

  return page({
    title: data ? `${t.title} — steps, 3D and safety | BJJuke` : `${t.title} — steps, key details and safety | BJJuke`,
    description: t.summary,
    canonical: url,
    image: data ? og : undefined,
    imageAlt: data ? `${t.title} on the BJJuke 3D plate: amber figure is you, cobalt is your partner` : undefined,
    scripts: ["/src/technique.ts"],
    bodyClass: "page-technique",
    body,
  });
}

/** "the elbow joint" / "the shoulder joint and the rotator cuff" / "a, b and c" */
function joinThe(targets: string[]): string {
  const parts = targets.map((x) => `the ${x.charAt(0).toLowerCase()}${x.slice(1)}`);
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

// ---------------------------------------------------------------- home page

function homePage(): string {
  const t = bySlug.get("armbar-from-closed-guard")!;
  const data = frame3d(t.slug)!;
  const og = existsSync(join(root, "public/og/home.jpg")) ? `${SITE}og/home.jpg` : undefined;

  const plate = `<div class="plate plate--hero" data-plate data-slug="${t.slug}" data-you="${data?.you ?? 1}" data-src="${base}data/3d/${t.slug}.json" role="region" aria-label="Live 3D plate: ${escapeHtml(t.title)}">
  ${stageAndControls({ variant: "home", base, data: data!, title: t.title, poster: true, scrubMax: data?.last ?? 0, stepFrames: [] })}
  <p class="sr-only" data-plate-status role="status" aria-live="polite"></p>
</div>`;

  const body = `<main id="main" class="page page--home">
<section class="hero">
  <div class="hero__inner">
    <div class="hero__copy">
      <p class="hero__line">BJJuke · free Brazilian Jiu-Jitsu reference</p>
      <h1>See the move before you read the steps.</h1>
      <p class="hero__lede">A real 3D armbar from public GrappleMap motion data, plus ${techniques.length - 1} more technique sheets with checked videos, mistakes and safety. No account, no ads, no made-up motion.</p>
      <p class="hero__cta">
        <a class="btn btn--power" href="${base}techniques/${t.slug}/">Open the armbar sheet</a>
        <a class="btn btn--text" href="${base}start-here/">Start here</a>
        <a class="btn btn--text" href="#honest">How this stays honest</a>
      </p>
      <form class="searchform" action="${base}library/" method="get" role="search">
        <label class="sr-only" for="hero-q">Search the technique library</label>
        <input id="hero-q" name="q" type="search" placeholder="Search techniques: triangle, mount, sweep…" autocomplete="off">
        <button class="btn btn--power" type="submit">Search</button>
      </form>
      <p class="hero__legend"><i class="dot dot--you" aria-hidden="true"></i>Amber is you. <i class="dot dot--partner" aria-hidden="true"></i>Cobalt is your partner. The words stay with the colours.</p>
    </div>
    <div class="hero__plate">
      ${plate}
    </div>
  </div>
</section>
<div class="weave" aria-hidden="true"></div>
<section class="homeblock" id="honest" aria-labelledby="honest-title">
  <header class="homeblock__head">
    <h2 id="honest-title">How this stays honest</h2>
    <p>Three rules decide what can appear on a sheet.</p>
  </header>
  <ul class="honest">
    <li class="honest__row">
      <p class="honest__kicker">Motion</p>
      <h3>Real motion, or no 3D at all</h3>
      <p>3D appears only where GrappleMap has real recorded motion for that exact technique, watched frame by frame first. No hand-animated stand-ins. This armbar plate stops where the data stops: at the locked position, before the finish.</p>
    </li>
    <li class="honest__row">
      <p class="honest__kicker">Safety</p>
      <h3>Safety before technique</h3>
      <p>Every joint lock says what it attacks, what it can injure, when to tap and how to release. Anything that can hurt a training partner is written in plain words and marked in red, not buried in fine print.</p>
    </li>
    <li class="honest__row">
      <p class="honest__kicker">Sources</p>
      <h3>Every video and claim checked</h3>
      <p>Videos are linked or embedded from YouTube, never copied. Title and channel are checked against YouTube’s public data before they go on a page, and nothing loads from YouTube until you press play. Draft sheets say plainly that a coach has not reviewed them yet.</p>
    </li>
  </ul>
</section>
<section class="homeblock homeblock--next" aria-labelledby="live-title">
  <div class="homeblock__live">
    <header class="homeblock__head">
      <h2 id="live-title">On the sheet now</h2>
    </header>
    <ul class="live-list">
      ${techniques
        .map((x) => {
          const d = frame3d(x.slug);
          return `<li class="live-row">
        <a class="live-row__name" href="${base}techniques/${x.slug}/">${escapeHtml(x.title)}</a>
        <span class="live-row__meta">${escapeHtml(x.startingPosition.name)} · ${escapeHtml(cap(x.level.belt))} belt · ${d ? `3D covers ${x.steps.filter((s) => s.frame !== null).length} steps, ` : ""}${x.steps.filter((s) => s.frame === null).length} written steps · ${x.videos.length} videos</span>
        <span class="live-row__tags">${d ? `<span class="tag tag--3d">Real 3D motion</span>` : `<span class="tag">Text + video</span>`}<span class="tag tag--draft">Not yet coach-reviewed</span></span>
      </li>`;
        })
        .join("\n      ")}
    </ul>
  </div>
  <div class="homeblock__drafting">
    <h2>New to BJJ?</h2>
    <p>Start with the basics before you drill a single move: how a roll works, belts, etiquette, hygiene, tapping, what to bring, choosing a gym and a first-three-months plan.</p>
    <p><a class="homeblock__link" href="${base}start-here/">Start here: your first months in BJJ</a></p>
    <p>Want to look something up? <a class="homeblock__link" href="${base}library/">Search and filter all ${techniques.length} sheets in the library</a>.</p>
  </div>
</section>
</main>`;

  return page({
    title: "BJJuke — Free Brazilian Jiu-Jitsu reference with real 3D motion",
    description:
      "Free Brazilian Jiu-Jitsu reference. Watch real 3D motion from GrappleMap, then read the steps, key details, common mistakes, safety and checked videos.",
    canonical: SITE,
    image: og,
    imageAlt: "BJJuke: a live 3D plate of the armbar from closed guard, amber figure for you and cobalt for your partner",
    scripts: ["/src/home.ts"],
    bodyClass: "page-home",
    body,
  });
}

// ---------------------------------------------------------------- library page

const giLabel = (gi: Technique["gi"]) => (gi === "both" ? "Gi or no-gi" : gi === "gi" ? "Gi" : "No-gi");

function searchIndex(): SearchItem[] {
  return techniques.map((t) => ({
    slug: t.slug,
    title: t.title,
    summary: t.summary,
    category: t.category,
    categoryLabel: t.categoryLabel,
    startingPosition: t.startingPosition,
    gi: t.gi,
    level: t.level,
    has3d: Boolean(frame3d(t.slug)),
    text: searchTextFor(t),
  }));
}

function libraryPage(): string {
  const cats = CATEGORIES.filter((c) => techniques.some((t) => t.category === c));
  const catLabel = (c: string) => techniques.find((t) => t.category === c)?.categoryLabel ?? c;
  const positions = [...new Map(techniques.map((t) => [t.startingPosition.slug, t.startingPosition.name])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1]),
  );
  const belts = BELTS.filter((b) => techniques.some((t) => t.level.belt === b));
  const opt = (v: string, label: string) => `<option value="${escapeHtml(v)}">${escapeHtml(label)}</option>`;

  const rows = techniques
    .map((t) => {
      const d = frame3d(t.slug);
      return `<li class="lib-row" data-lib-row="${t.slug}">
        <div class="lib-row__body">
          <a class="lib-row__name" href="${base}techniques/${t.slug}/">${escapeHtml(t.title)}</a>
          <p class="lib-row__meta">${escapeHtml(t.categoryLabel)} · ${escapeHtml(t.startingPosition.name)} · ${escapeHtml(cap(t.level.belt))} belt · ${escapeHtml(giLabel(t.gi))}</p>
          <p class="lib-row__summary">${escapeHtml(t.summary)}</p>
        </div>
        <div class="lib-row__tags">
          ${d ? `<span class="tag tag--3d">Real 3D motion</span>` : `<span class="tag">Text + video</span>`}
          <span class="tag tag--draft">Not yet coach-reviewed</span>
        </div>
      </li>`;
    })
    .join("\n      ");

  const body = `<main id="main" class="page page--library">
<section class="pagehead">
  <div class="pagehead__inner">
    <p class="hero__line">BJJuke · Technique library</p>
    <h1>Technique library</h1>
    <p class="pagehead__lede">Search ${techniques.length} draft sheets by name, position or detail, or filter by category, starting position, gi/no-gi, level and whether the sheet has real 3D motion. Sheets with real GrappleMap motion show 3D; the rest are text and checked video.</p>
    <div class="searchform">
      <label class="sr-only" for="lib-q">Search the technique library</label>
      <input id="lib-q" name="q" type="search" form="library-filters" data-library-q placeholder="Search: triangle, mount, sweep…" autocomplete="off">
      <button class="btn btn--power" type="submit" form="library-filters">Search</button>
    </div>
  </div>
</section>
<div class="weave" aria-hidden="true"></div>
<div class="libbody">
  <form class="libfilters" id="library-filters" data-library-form data-index-url="${base}data/search-index.json" action="${base}library/" method="get" role="search" aria-label="Search and filter techniques">
    <label class="filt"><span>Category</span><select name="category">${opt("", "All categories")}${cats.map((c) => opt(c, catLabel(c))).join("")}</select></label>
    <label class="filt"><span>Starting position</span><select name="position">${opt("", "Any position")}${positions.map(([slug, name]) => opt(slug, name)).join("")}</select></label>
    <label class="filt"><span>Style</span><select name="gi">${opt("", "Gi or no-gi")}${opt("gi", "Can train in gi")}${opt("nogi", "Can train no-gi")}</select></label>
    <label class="filt"><span>Level</span><select name="level">${opt("", "Any level")}${belts.map((b) => opt(b, `${cap(b)} belt`)).join("")}</select></label>
    <label class="filt filt--check"><input type="checkbox" name="threeD" value="1"><span>Has 3D motion</span></label>
    <button class="btn libfilters__reset" type="reset">Clear filters</button>
  </form>
  <p class="libcount" data-library-count role="status" aria-live="polite">Showing all ${techniques.length} sheets</p>
  <ul class="liblist" data-library-list>
      ${rows}
  </ul>
  <div class="lib-empty" data-library-empty hidden>
    <p class="lib-empty__title">No sheet matches that yet.</p>
    <p>Try fewer words or clear a filter. There are ${techniques.length} sheets here so far.</p>
  </div>
</div>
</main>`;

  return page({
    title: `Technique library — search and filter ${techniques.length} BJJ techniques | BJJuke`,
    description: `Search and filter BJJuke’s ${techniques.length} draft BJJ technique sheets by name, position, gi or no-gi, belt level and real 3D motion. Videos checked, nothing invented.`,
    canonical: `${SITE}library/`,
    scripts: ["/src/library.ts"],
    bodyClass: "page-library",
    body,
  });
}

// ---------------------------------------------------------------- start here page

function docLink(slug: string, label?: string): string {
  const t = bySlug.get(slug);
  if (!t) return escapeHtml(label ?? slug);
  return `<a href="${base}techniques/${slug}/">${escapeHtml(label ?? t.title)}</a>`;
}

function startHerePage(): string {
  const body = `<main id="main" class="page page--doc">
<section class="pagehead">
  <div class="pagehead__inner">
    <p class="hero__line">BJJuke · Start here</p>
    <h1>Start here: your first months in Brazilian Jiu-Jitsu</h1>
    <p class="pagehead__lede">What BJJ is, how a roll works, what to bring and how to stay safe — a plain-English on-ramp before your first class.</p>
  </div>
</section>
<div class="weave" aria-hidden="true"></div>
<article class="sheet">
  <aside class="draft" aria-label="Review status">
    <p class="draft__flag"><span class="draft__dot" aria-hidden="true"></span>General introduction · not yet coach-reviewed</p>
    <p>This page is plain beginner guidance, not a substitute for a qualified instructor. Your gym’s rules and your coach come first. It is also not medical advice.</p>
  </aside>

  <section class="block doc" aria-labelledby="what-title">
    <header class="block__head"><h2 id="what-title">What is Brazilian Jiu-Jitsu?</h2></header>
    <p>Brazilian Jiu-Jitsu (BJJ) is a grappling martial art. In training and competition the aim is to control your partner, take them to the mat, hold a dominant position or make them submit — using leverage, grips, body position and timing rather than punches or kicks.</p>
    <p>Submissions are joint locks (such as an armbar or a shoulder lock) and chokes. You signal defeat by tapping, and the round stops. Most classes mix technique drilling with sparring, which BJJ calls rolling.</p>
    <p>You do not need to be strong, fast or flexible to start. BJJ is built so a smaller, weaker person can defend against a bigger one, which is why technique and position matter more than muscle.</p>
  </section>

  <section class="block doc" aria-labelledby="history-title">
    <header class="block__head"><h2 id="history-title">A short history</h2></header>
    <p>Jiu-Jitsu in Brazil grew out of judo. Mitsuyo Maeda, a Japanese judo teacher, travelled to Brazil in the early twentieth century; Carlos Gracie learned from him, and Carlos, his brother Hélio and their students developed a style that emphasised ground fighting and submissions.</p>
    <p>The Gracie family opened academies in Rio de Janeiro, and from the 1990s BJJ spread worldwide, helped by early mixed martial arts events. Today it is practised with and without the gi, and IBJJF and ADCC are among the best-known competition circuits. For fuller histories and biographies, see <a href="https://en.wikipedia.org/wiki/Brazilian_jiu-jitsu" rel="noopener">Wikipedia’s overview</a> and <a href="https://www.bjjheroes.com/" rel="noopener">BJJ Heroes</a>.</p>
  </section>

  <section class="block doc" aria-labelledby="gi-title">
    <header class="block__head"><h2 id="gi-title">Gi or no-gi?</h2></header>
    <ul>
      <li><strong>Gi:</strong> a thick cotton jacket and trousers tied with a belt. You can grip the collar, sleeves and trousers, so the game is slower and grips matter a lot. Ask your gym whether beginners need a gi and which colour.</li>
      <li><strong>No-gi:</strong> a rashguard and shorts or spats. There are no collars or sleeves to hold, grips slip more easily, and the pace is often faster.</li>
      <li>Many gyms teach both. Most techniques work in either; collar chokes and some guards are gi-only. Every sheet on BJJuke is labelled Gi, No-gi or Gi or no-gi.</li>
    </ul>
  </section>

  <section class="block doc" aria-labelledby="roll-title">
    <header class="block__head"><h2 id="roll-title">How a round works</h2></header>
    <p>Before rolling, partners usually shake hands or bump fists. One person starts in a position — both kneeling, one standing, or one playing guard — and the round runs for a few minutes. You try to pass your partner’s legs, pin them or submit them; they try the same to you.</p>
    <p>When someone taps, the round stops: release immediately and reset from a fresh position. Rolling is practice, not a fight. Agree the intensity before you start, do not crank submissions or slam your partner, and sit out when you are tired or hurt.</p>
  </section>

  <section class="block doc" aria-labelledby="positions-title">
    <header class="block__head"><h2 id="positions-title">Positions, points and rules</h2></header>
    <p>Coaches often think about positions in a rough order. It is a guide, not a law — positions have trade-offs, and one sweep can flip the order in a second.</p>
    <ul>
      <li><strong>Back control</strong> — chest to your partner’s back, often with your legs hooked in. Usually considered the strongest position.</li>
      <li><strong>Mount</strong> — sitting on top of your partner’s torso with your knees around them.</li>
      <li><strong>Side control</strong> — chest across your partner, past their legs.</li>
      <li><strong>Guards</strong> — you are on your back or seated with your legs between you and your partner: closed guard, open guard, half guard, butterfly guard.</li>
      <li><strong>Under side control or mount</strong> — the positions you most need to escape.</li>
    </ul>
    <p>In IBJJF competition, points are awarded for takedowns, sweeps, guard passes, knee-on-belly, mount and back control, with advantages and penalties for other actions. The exact values — and which submissions or grips are legal at your belt and age — change with the ruleset. Check the current official rulebooks rather than a video or memory: <a href="https://ibjjf.com/books-videos" rel="noopener">IBJJF rulebooks</a> and <a href="https://adcombat.com/adcc-rules-regulations/" rel="noopener">ADCC rules and regulations</a> (links checked 2026-12-29).</p>
  </section>

  <section class="block doc" aria-labelledby="belts-title">
    <header class="block__head"><h2 id="belts-title">Belts, stripes and progress</h2></header>
    <p>Adults usually wear one of five belts: white, blue, purple, brown and black. Children and teenagers have additional belt colours. Stripes are strips of tape or cloth added to a belt to mark progress between promotions, and how many you get and how often differs from gym to gym.</p>
    <p>Promotion schedules vary between coaches and gyms. The IBJJF rulebook sets minimum ages and time-in-grade for its own rankings, but your coach decides when you are promoted in your gym. Treat the level on each BJJuke sheet as a rough “good place to start”, not a requirement.</p>
  </section>

  <section class="block doc" aria-labelledby="etiquette-title">
    <header class="block__head"><h2 id="etiquette-title">Mat etiquette</h2></header>
    <ul>
      <li>Arrive clean, with trimmed nails. No jewellery, watches or piercings.</li>
      <li>No shoes on the mat; wear flip-flops off it.</li>
      <li>Meet your partner and agree the intensity before you start. A handshake or fist bump starts most rolls.</li>
      <li>If you have not seen a technique before, ask before drilling it.</li>
      <li>Tap early, and release the moment your partner taps.</li>
      <li>Tell your coach and partner about injuries before you train.</li>
      <li>Keep coaching positive, and do not teach unless you are asked.</li>
    </ul>
  </section>

  <section class="block doc" aria-labelledby="hygiene-title">
    <header class="block__head"><h2 id="hygiene-title">Hygiene and skin</h2></header>
    <ul>
      <li>Wash your gi, belt, rashguard and shorts after every class and let them dry completely.</li>
      <li>Shower as soon as you can after training, and keep cuts covered.</li>
      <li>Check your skin for ringworm, boils or sores. Stay off the mats until a doctor or coach clears you — skin infections spread fast in a gym.</li>
      <li>Wear flip-flops off the mats, keep your gear clean and bring a towel. If a skin problem does not settle, see a doctor.</li>
    </ul>
  </section>

  <div class="weave weave--in" aria-hidden="true"></div>

  <section class="safety" aria-labelledby="tap-title">
    <div class="safety__head">
      <span class="safety__bang" aria-hidden="true">!</span>
      <h2 id="tap-title">Safety: tap early and release at once</h2>
    </div>
    <ul class="safety__list">
      <li><strong>Tap with your hand or your voice.</strong> Tap your partner or the mat, or say “tap” clearly if your hands are trapped.</li>
      <li><strong>Release immediately.</strong> When your partner taps or says tap, let go at once and give them space.</li>
      <li><strong>Joint locks hurt before they injure.</strong> Tap when the lock is tight and you have lost the position, not when it starts to hurt. <strong>Chokes can be quick:</strong> a blood choke can make you light-headed or put you to sleep within seconds, with little pain warning. Tap early, and if a partner goes out, release, let them wake with space and stop the round.</li>
      <li><strong>Start slowly.</strong> New people should do controlled positional sparring before hard rounds. No neck cranks or slams while you are learning.</li>
      <li><strong>Say something about injuries.</strong> Tell your coach and partner about old or new problems before you roll.</li>
    </ul>
  </section>

  <section class="block doc" aria-labelledby="bring-title">
    <header class="block__head"><h2 id="bring-title">Your first class: what to bring</h2></header>
    <ul>
      <li>Comfortable athletic clothes if you do not have a gi yet. Ask the gym first — many keep a loaner gi for beginners.</li>
      <li>Water, a towel, flip-flops, a hair tie and a clean change of clothes. A mouthguard is optional but useful once you start sparring.</li>
      <li>Arrive 10–15 minutes early, tell the coach it is your first class, and mention any injuries.</li>
      <li>Expect a warm-up, technique, drilling and maybe some light positional rounds. You can watch or sit out at any point.</li>
    </ul>
  </section>

  <section class="block doc" aria-labelledby="gym-title">
    <header class="block__head"><h2 id="gym-title">Choosing a gym</h2></header>
    <ul>
      <li>Visit two or three gyms and ask for a trial class. Watch how the coach treats the least experienced people in the room.</li>
      <li>Look for a beginners’ class, clean mats and clear safety rules.</li>
      <li>Ask what a beginner’s first month looks like, and who teaches the beginner classes.</li>
      <li>Get pricing, contracts, cancellation and any uniform requirements in writing.</li>
      <li>Ask whether the gym is competition-focused; competing is optional, not a requirement for training.</li>
      <li>Trust the atmosphere. You should feel safe asking questions and sitting out a round.</li>
    </ul>
  </section>

  <section class="block doc" aria-labelledby="months-title">
    <header class="block__head">
      <h2 id="months-title">Your first three months</h2>
      <p class="block__sub">A suggestion, not a race. Your coach’s curriculum comes first. Take these sheets to class and check them with your instructor.</p>
    </header>
    <h3>Weeks 1–2: learn the room</h3>
    <ul>
      <li>Learn how to tap, how to start a roll and the basic positions: closed guard, mount, side control and back control.</li>
      <li>Practise shrimping and bridging, and the first two escapes: ${docLink("bridge-and-roll-escape")} and ${docLink("elbow-knee-escape")}.</li>
      <li>Watch the ${docLink("armbar-from-closed-guard", "armbar from closed guard")} sheet to get used to the format; hunting submissions comes later.</li>
    </ul>
    <h3>Weeks 3–4: escapes come first</h3>
    <ul>
      <li>Add ${docLink("side-control-escape")} and keep drilling the two mount escapes.</li>
      <li>Start your first sweeps: ${docLink("hip-bump-sweep")} and ${docLink("scissor-sweep")}.</li>
      <li>Use light positional rounds: start under mount and try to escape, then swap.</li>
    </ul>
    <h3>Month 2: connect guard, attacks and passes</h3>
    <ul>
      <li>Closed guard: ${docLink("triangle-choke")}, ${docLink("kimura")}, ${docLink("omoplata")} and ${docLink("guillotine-choke")}.</li>
      <li>More sweeps: ${docLink("pendulum-sweep")} and ${docLink("butterfly-sweep")}.</li>
      <li>Your first passes: ${docLink("toreando-pass")} and ${docLink("knee-cut-pass")}.</li>
    </ul>
    <h3>Month 3: link the pieces</h3>
    <ul>
      <li>Standing: ${docLink("double-leg-takedown")}, ${docLink("single-leg-takedown")} and ${docLink("arm-drag")}.</li>
      <li>From mount: ${docLink("armbar-from-mount")} and ${docLink("americana")}.</li>
      <li>Leave ${docLink("straight-ankle-lock")} to a coach’s supervision — leg locks need careful instruction and control.</li>
      <li>Start rounds from the positions you like least. Escaping is progress too.</li>
    </ul>
  </section>

  <section class="block doc" aria-labelledby="next-title">
    <header class="block__head"><h2 id="next-title">Where to go next</h2></header>
    <p>Browse all ${techniques.length} written sheets in the <a href="${base}library/">technique library</a>, or filter the library to the ${techniques.filter((t) => frame3d(t.slug)).length} sheets with <a href="${base}library/?threeD=1">real 3D motion</a>. Every technique sheet is a draft that a qualified coach has not yet reviewed — use it as a study aid and check it on the mat.</p>
  </section>

  <section class="block block--credits" aria-labelledby="start-sources-title">
    <h2 id="start-sources-title">Sources</h2>
    <ul class="credits">
      <li><span>Overview</span><p><a href="https://en.wikipedia.org/wiki/Brazilian_jiu-jitsu" rel="noopener">Wikipedia: Brazilian jiu-jitsu</a> · <a href="https://www.bjjheroes.com/" rel="noopener">BJJ Heroes</a></p></li>
      <li><span>Rules</span><p><a href="https://ibjjf.com/books-videos" rel="noopener">IBJJF rulebooks</a> · <a href="https://adcombat.com/adcc-rules-regulations/" rel="noopener">ADCC rules and regulations</a>. Links checked 2026-12-29.</p></li>
    </ul>
    <p class="credits__review">General introduction · <strong>not coach-reviewed</strong> · updated ${updated}</p>
  </section>
</article>
</main>`;

  return page({
    title: "Start here — Brazilian Jiu-Jitsu basics for your first months | BJJuke",
    description:
      "New to Brazilian Jiu-Jitsu? What BJJ is, how a roll works, gi vs no-gi, belts, etiquette, hygiene, tapping safely, choosing a gym, what to bring and a first three months plan.",
    canonical: `${SITE}start-here/`,
    scripts: [],
    bodyClass: "page-doc",
    body,
  });
}

// ---------------------------------------------------------------- nodes + position map

function techniqueMiniList(list: Technique[]): string {
  if (!list.length) return "";
  return `<ul class="related">
        ${list
          .map(
            (t) =>
              `<li class="related__row"><a class="related__name" href="${base}techniques/${t.slug}/">${escapeHtml(t.title)}</a><span class="related__note">${escapeHtml(t.summary)}</span>${frame3d(t.slug) ? `<span class="related__status">Real 3D</span>` : ""}</li>`,
          )
          .join("\n        ")}
      </ul>`;
}

function nodePage(n: NodeRecord): string {
  const starting = techniquesStartingAt(n.slug);
  const extra = n.relatedTechniques
    .map((slug) => bySlug.get(slug))
    .filter((t): t is Technique => Boolean(t) && !starting.some((s) => s.slug === t!.slug));
  const relatedNodes = n.related.map((slug) => nodesBySlug.get(slug)).filter((x): x is NodeRecord => Boolean(x));
  const body = `<main id="main" class="page page--node">
<section class="pagehead">
  <div class="pagehead__inner">
    <p class="hero__line">BJJuke · ${nodeKindLabel(n)}</p>
    <h1>${escapeHtml(n.name)}</h1>
    <p class="pagehead__lede">${escapeHtml(n.summary)}</p>
    <p class="node-meta"><span class="tag">${escapeHtml(giLabel(n.gi))}</span> <span class="tag tag--draft">Draft · not yet coach-reviewed</span></p>
  </div>
</section>
<div class="weave" aria-hidden="true"></div>
<article class="sheet sheet--node">
  <aside class="draft" aria-label="Review status">
    <p class="draft__flag"><span class="draft__dot" aria-hidden="true"></span>Draft ${nodeKindLabel(n).toLowerCase()} note · not yet coach-reviewed</p>
    <p>This is a plain-language study note, not a substitute for a qualified instructor. Check the details with your coach before drilling.</p>
  </aside>

  <section class="block" aria-labelledby="goals-title">
    <header class="block__head"><h2 id="goals-title">Goals from each side</h2></header>
    <ul class="ledger node-goals">
      ${n.goals.map((g) => `<li class="ledger__row"><h3 class="ledger__term">${escapeHtml(g.role)}</h3><p class="ledger__text">${renderText(g.text)}</p></li>`).join("\n      ")}
    </ul>
  </section>

  <section class="block" aria-labelledby="points-title">
    <header class="block__head"><h2 id="points-title">Key points</h2></header>
    <ul class="node-points">
      ${n.keyPoints.map((p) => `<li>${renderText(p)}</li>`).join("\n      ")}
    </ul>
  </section>

  <section class="block" aria-labelledby="starts-title">
    <header class="block__head">
      <h2 id="starts-title">Technique sheets starting here</h2>
      <p class="block__sub">Sheets whose starting position is written as ${escapeHtml(n.name)}.${starting.length ? "" : " None yet."}</p>
    </header>
    ${techniqueMiniList(starting) || `<p>No technique sheet starts from ${escapeHtml(n.name)} yet. Related sheets are listed below.</p>`}
  </section>

  ${
    extra.length
      ? `<section class="block" aria-labelledby="alongside-title">
    <header class="block__head"><h2 id="alongside-title">Sheets to read alongside</h2></header>
    ${techniqueMiniList(extra)}
  </section>`
      : ""
  }

  <section class="block" aria-labelledby="connected-title">
    <header class="block__head"><h2 id="connected-title">Connected positions and guards</h2></header>
    <ul class="related">
      ${relatedNodes
        .map(
          (r) =>
            `<li class="related__row"><a class="related__name" href="${nodeHref(r)}">${escapeHtml(r.name)}</a><span class="related__note">${escapeHtml(r.summary)}</span><span class="related__status">${nodeKindLabel(r)}</span></li>`,
        )
        .join("\n      ")}
    </ul>
  </section>

  <section class="block block--credits" aria-labelledby="node-credits-title">
    <h2 id="node-credits-title">Notes &amp; status</h2>
    <p class="credits__review">Draft ${nodeKindLabel(n).toLowerCase()} note · <strong>not coach-reviewed</strong> · updated ${updated}</p>
    <p><a href="${base}map/">See every position and guard on the position map</a>.</p>
  </section>
</article>
</main>`;
  return page({
    title: `${n.name} — BJJ ${nodeKindLabel(n).toLowerCase()} | BJJuke`,
    description: `${n.summary} Goals, key points and technique sheets for ${n.name}. Draft, not yet coach-reviewed.`,
    canonical: `${SITE}${n.kind === "guard" ? "guards" : "positions"}/${n.slug}/`,
    scripts: [],
    bodyClass: "page-node",
    body,
  });
}

function nodeIndexPage(kind: NodeRecord["kind"]): string {
  const list = NODES.filter((n) => n.kind === kind);
  const isGuard = kind === "guard";
  const title = isGuard ? "Guards" : "Positions";
  const lede = isGuard
    ? "What each guard is trying to do, the goals for the guard player and the passer, and the technique sheets that start there. Draft notes, not yet coach-reviewed."
    : "What each position is for, the goals for the player on top and underneath, and the technique sheets that start there. Draft notes, not yet coach-reviewed.";
  return page({
    title: `${title} — BJJ ${isGuard ? "guards" : "positions"} and their goals | BJJuke`,
    description: lede,
    canonical: `${SITE}${isGuard ? "guards" : "positions"}/`,
    scripts: [],
    bodyClass: "page-index",
    body: `<main id="main" class="page page--index">
<section class="pagehead">
  <div class="pagehead__inner">
    <p class="hero__line">BJJuke · ${title}</p>
    <h1>${title}</h1>
    <p class="pagehead__lede">${escapeHtml(lede)}</p>
  </div>
</section>
<div class="weave" aria-hidden="true"></div>
<div class="libbody">
  <ul class="nodegrid">
    ${list
      .map((n) => {
        const starts = techniquesStartingAt(n.slug).length;
        return `<li><a class="nodecard" href="${nodeHref(n)}">
      <p class="nodecard__kind">${nodeKindLabel(n)} · ${escapeHtml(giLabel(n.gi))}</p>
      <h2 class="nodecard__name">${escapeHtml(n.name)}</h2>
      <p class="nodecard__summary">${escapeHtml(n.summary)}</p>
      <p class="nodecard__meta">${starts === 0 ? "No sheets start here yet" : `${starts} technique sheet${starts === 1 ? "" : "s"} start here`}</p>
    </a></li>`;
      })
      .join("\n    ")}
  </ul>
  <p class="mapback"><a href="${base}map/">Open the position map →</a></p>
</div>
</main>`,
  });
}

function mapPage(): string {
  const g = buildGraph(parse(readFileSync(join(root, "data/grapplemap/GrappleMap.txt"), "utf8")));
  const sections = (["position", "guard"] as const)
    .map((kind) => {
      const list = NODES.filter((n) => n.kind === kind);
      return `<section class="block" aria-labelledby="map-${kind}s-title">
    <header class="block__head">
      <h2 id="map-${kind}s-title">${kind === "position" ? "Positions" : "Guards"}</h2>
      <p class="block__sub">${kind === "position" ? "Where the match can be. Follow a connection to see the position or guard it leads to." : "Guards are positions played from underneath or at distance. Follow a connection to see where it links."}</p>
    </header>
    <div class="mapwrap">
      <ul class="mapgraph">
        ${list
          .map((n) => {
            const rel = n.related.map((s) => nodesBySlug.get(s)).filter((x): x is NodeRecord => Boolean(x));
            return `<li class="mapnode">
          <a class="mapnode__name" href="${nodeHref(n)}">${escapeHtml(n.name)}</a>
          <p class="mapnode__summary">${escapeHtml(n.summary)}</p>
          <p class="mapnode__links"><span>Connects to:</span> ${rel.map((r) => `<a href="${nodeHref(r)}">${escapeHtml(r.name)}</a>`).join(" · ")}</p>
        </li>`;
          })
          .join("\n        ")}
      </ul>
    </div>
  </section>`;
    })
    .join("\n  ");

  const body = `<main id="main" class="page page--map">
<section class="pagehead">
  <div class="pagehead__inner">
    <p class="hero__line">BJJuke · Position map</p>
    <h1>Position map</h1>
    <p class="pagehead__lede">How BJJ positions and guards connect, with links to the technique sheets that start there. Below it, browse every raw GrappleMap entry without pretending it is a checked lesson.</p>
  </div>
</section>
<div class="weave" aria-hidden="true"></div>
<article class="sheet sheet--map">
  <aside class="draft" aria-label="Review status">
    <p class="draft__flag"><span class="draft__dot" aria-hidden="true"></span>Draft map · not yet coach-reviewed</p>
    <p>Connections are study signposts, not a complete game tree. Every position and guard is one possible route.</p>
  </aside>
  ${sections}
  <section class="block" id="raw-data" aria-labelledby="raw-title">
    <header class="block__head">
      <h2 id="raw-title">All motion data</h2>
      <p class="block__sub">Every GrappleMap position (${g.positions.length}) and transition (${g.transitions.length}), searchable. Raw community motion data, labelled honestly — not a checked lesson and not all of it is jiu-jitsu technique.</p>
    </header>
    <form class="libfilters mapfilters" data-map-form data-index-url="${base}data/grapplemap-index.json" role="search" aria-label="Search raw GrappleMap motion data">
      <label class="filt filt--grow"><span>Search raw data</span><input name="q" type="search" data-map-q placeholder="Search: mount, sweep, armbar…" autocomplete="off"></label>
      <label class="filt"><span>Type</span><select name="kind" data-map-kind>
        <option value="">All entries</option>
        <option value="position">Positions (${g.positions.length})</option>
        <option value="transition">Transitions (${g.transitions.length})</option>
      </select></label>
      <button class="btn libfilters__reset" type="reset">Clear filters</button>
    </form>
    <p class="libcount" data-map-count role="status" aria-live="polite">Loading raw GrappleMap entries…</p>
    <ul class="liblist maprows" data-map-list></ul>
    <p class="lib-empty" data-map-empty hidden>No raw entry matches that yet. Try a simpler word.</p>
    <noscript><p>The raw explorer needs JavaScript to search ${g.positions.length + g.transitions.length} entries. You can read the <a href="https://github.com/Eelis/GrappleMap" rel="noopener">GrappleMap source data</a> directly.</p></noscript>
    <p class="plate__fine">Raw GrappleMap community data (public domain), shown for exploration. It is not a curriculum and names are not edited into lessons.</p>
  </section>
</article>
</main>`;
  return page({
    title: "Position map — BJJ positions, guards and raw GrappleMap motion | BJJuke",
    description: "An accessible map of BJJ positions and guards and how they connect, plus a searchable explorer of every raw GrappleMap motion entry.",
    canonical: `${SITE}map/`,
    scripts: ["/src/map.ts"],
    bodyClass: "page-map",
    body,
  });
}

// ---------------------------------------------------------------- utils + write

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

mkdirSync(join(root, "public"), { recursive: true });
writeFileSync(join(root, "index.html"), homePage());
for (const pageDir of [
  ["start-here", startHerePage()],
  ["library", libraryPage()],
] as const) {
  mkdirSync(join(root, pageDir[0]), { recursive: true });
  writeFileSync(join(root, pageDir[0], "index.html"), pageDir[1]);
}
writeFileSync(join(root, "public/data/search-index.json"), JSON.stringify(searchIndex()));
for (const t of techniques) {
  const dir = join(root, "techniques", t.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), techniquePage(t));
}
for (const kind of ["guard", "position"] as const) {
  const dir = join(root, kind === "guard" ? "guards" : "positions");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), nodeIndexPage(kind));
}
for (const n of NODES) {
  const dir = join(root, n.kind === "guard" ? "guards" : "positions", n.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), nodePage(n));
}
mkdirSync(join(root, "map"), { recursive: true });
writeFileSync(join(root, "map", "index.html"), mapPage());
{
  const g = buildGraph(parse(readFileSync(join(root, "data/grapplemap/GrappleMap.txt"), "utf8")));
  const entries = [
    ...g.positions.map((p) => ({ kind: "position" as const, line: p.line, name: p.name, from: null, to: null, tags: p.tags, properties: p.properties })),
    ...g.transitions.map((t) => ({
      kind: "transition" as const,
      line: t.block.line,
      name: t.block.name,
      from: t.from === null ? null : g.positions[t.from].name,
      to: t.to === null ? null : g.positions[t.to].name,
      tags: t.block.tags,
      properties: t.block.properties,
    })),
  ];
  writeFileSync(join(root, "public/data/grapplemap-index.json"), JSON.stringify({ entries }));
}

const urls = [
  `  <url><loc>${SITE}</loc><lastmod>${updated}</lastmod><priority>1.0</priority></url>`,
  `  <url><loc>${SITE}start-here/</loc><lastmod>${updated}</lastmod><priority>0.9</priority></url>`,
  `  <url><loc>${SITE}library/</loc><lastmod>${updated}</lastmod><priority>0.9</priority></url>`,
  ...techniques.map((t) => `  <url><loc>${SITE}techniques/${t.slug}/</loc><lastmod>${t.updated}</lastmod><priority>0.8</priority></url>`),
  `  <url><loc>${SITE}guards/</loc><lastmod>${updated}</lastmod><priority>0.8</priority></url>`,
  ...NODES.filter((n) => n.kind === "guard").map((n) => `  <url><loc>${SITE}guards/${n.slug}/</loc><lastmod>${updated}</lastmod><priority>0.7</priority></url>`),
  `  <url><loc>${SITE}positions/</loc><lastmod>${updated}</lastmod><priority>0.8</priority></url>`,
  ...NODES.filter((n) => n.kind === "position").map((n) => `  <url><loc>${SITE}positions/${n.slug}/</loc><lastmod>${updated}</lastmod><priority>0.7</priority></url>`),
  `  <url><loc>${SITE}map/</loc><lastmod>${updated}</lastmod><priority>0.8</priority></url>`,
].join("\n");
writeFileSync(
  join(root, "public/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
writeFileSync(join(root, "public/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(
  `Pages: index.html, start-here/, library/, ${techniques.length} techniques, ${NODES.length} guards/positions, map/ (+ sitemap.xml, robots.txt, search-index.json, grapplemap-index.json)`,
);
