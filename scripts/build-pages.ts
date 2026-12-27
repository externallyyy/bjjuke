// Generates the HTML pages, sitemap and robots.txt from data/ before Vite builds.
//   node scripts/build-pages.ts
// Outputs (all git-ignored build inputs):
//   index.html, techniques/<slug>/index.html, public/sitemap.xml, public/robots.txt
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { techniqueSchema, type Technique } from "../data/schema.ts";
import { escapeHtml, renderText, youtubeWatchUrl } from "../src/lib/text.ts";

const root = new URL("..", import.meta.url).pathname;
const base = (process.env.BASE_PATH ?? "/bjjuke/").replace(/\/?$/, "/");
const SITE = "https://externallyyy.github.io/bjjuke/";
const updated = "2026-12-26";

interface Frame3d {
  id: string;
  source: { dataset: string; license: string; line: number; transition: string; from: string | null; to: string | null };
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
    <button class="themebtn" type="button" data-theme-toggle aria-pressed="false">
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
    ${variant === "technique" ? `<p class="plate__scope">3D shows the setup only</p>` : ""}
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

  const plate = `<section class="plate" data-plate data-slug="${t.slug}" data-you="${data?.you ?? 1}" data-src="${base}data/3d/${t.slug}.json" aria-labelledby="tech-title">
  <div class="plate__grid">
    <header class="plate__intro">
      <p class="plate__crumb"><span>${escapeHtml(t.categoryLabel)}</span> · starting in ${escapeHtml(t.startingPosition.name)}</p>
      <h1 id="tech-title">${escapeHtml(t.title)}</h1>
      <ul class="plate__meta" aria-label="Technique facts">
        <li><span class="belt belt--${t.level.belt}" aria-hidden="true"></span>${escapeHtml(cap(t.level.belt))} belt · ${escapeHtml(t.level.label)}</li>
        <li>${escapeHtml(t.gi === "both" ? "Gi or no-gi" : t.gi === "gi" ? "Gi" : "No-gi")}</li>
      </ul>
      <p class="plate__review"><span class="review-dot" aria-hidden="true"></span>Not yet coach-reviewed · draft</p>
    </header>
    ${stageAndControls({ variant: "technique", base, data: data!, title: t.title, poster: true, scrubMax: data?.last ?? 0, stepFrames: synced.map((s) => s.frame as number), steps: t.steps })}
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
      <p class="plate__next-lead">From the final position (<em>${escapeHtml(data.source.to ?? "end")}</em>), GrappleMap has ${data.next.length === 1 ? "one outgoing transition" : `${data.next.length} outgoing transitions`}:</p>
      ${data.next
        .map(
          (n, i) =>
            `<button class="nextmove" type="button" data-show-next="${i}"><span class="nextmove__name">${escapeHtml(cap(n.name))} → ${escapeHtml(n.to ?? "next position")}</span><span class="nextmove__meta">line ${n.line} · moved by ${n.mover === "top" ? "your partner (top)" : n.mover === "bottom" ? "you (bottom)" : "the mover"}</span></button>`,
        )
        .join("\n      ")}
      <p class="plate__fine">Raw community data, not yet checked as a lesson. It plays in the plate above.</p>
    </aside>`
        : ""
    }
    <aside class="plate__prov" aria-label="Data provenance">
      <dl>
        <div><dt>Motion</dt><dd>GrappleMap · public domain · line ${data?.source.line ?? "—"}</dd></div>
        <div><dt>Solved</dt><dd>${data?.frames ?? 0} frames from ${(data?.last ?? 0) + 1} stored poses</dd></div>
        <div><dt>Checked</dt><dd>${escapeHtml(data?.checked ?? t.updated)}</dd></div>
      </dl>
    </aside>
  </div>
  <script type="application/json" data-plate-steps>${plateStepsJson(t.steps)}</script>
  <p class="sr-only" data-plate-status role="status" aria-live="polite"></p>
</section>`;

  const steps = t.steps
    .map((s, i) => {
      const frame = s.frame;
      const action = frame !== null
        ? `<button class="frame-btn" type="button" data-step-jump data-frame="${frame}" aria-label="Show step ${i + 1}: ${frameLabel(frame, data?.last ?? frame)} on the plate">${ICON_WATCH}<span>${frameLabel(frame, data?.last ?? frame)}</span></button>`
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
      const name = target ? `<a class="related__name" href="${base}techniques/${r.slug}/">${escapeHtml(target.title)}</a>` : `<span class="related__name">${escapeHtml(r.name)}</span>`;
      const status = target ? "" : `<span class="related__status">Not built yet</span>`;
      return `<li class="related__row${target ? "" : " related__row--planned"}">${name}<span class="related__note">${renderText(r.note)}</span>${status}</li>`;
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
    <p>This sheet was built from public GrappleMap motion data and the videos listed below. A qualified coach has not checked the text yet. Where this page and your coach disagree, your coach is the authority.</p>
  </aside>

  <section class="safety" aria-labelledby="safety-title">
    <div class="safety__head">
      <span class="safety__bang" aria-hidden="true">!</span>
      <h2 id="safety-title">Safety: this locks the elbow</h2>
    </div>
    <dl class="safety__facts">
      <div><dt>What it attacks</dt><dd>${escapeHtml(t.safety!.attacks)}</dd></div>
      <div><dt>What it can injure</dt><dd><ul class="injury-list">${t.safety!.canInjure.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></dd></div>
      <div><dt>Tap</dt><dd>${escapeHtml(t.safety!.tap)}</dd></div>
      <div><dt>Release</dt><dd>${escapeHtml(t.safety!.release)}</dd></div>
    </dl>
  </section>

  <section class="block" id="steps" aria-labelledby="steps-title">
    <header class="block__head">
      <h2 id="steps-title">Steps</h2>
      <p class="block__sub">Steps with a frame button play on the 3D plate above. ${writtenOnly ? `${writtenOnly} ${unsynced === 1 ? "is" : "are"} written only — the motion data stops before ${unsynced === 1 ? "it" : "them"}.` : ""}</p>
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
      <li><span>Motion</span><p>${escapeHtml(t.credits.motion)}. The transition is stored as “${escapeHtml(data?.source.transition ?? "...")}” (unnamed) from “${escapeHtml(data?.source.from ?? "")}” to “${escapeHtml(data?.source.to ?? "")}”.</p></li>
      <li><span>Viewer</span><p>${escapeHtml(t.credits.viewer)}. Changes: palette, per-figure colours, tension colour.</p></li>
      <li><span>Videos</span><p>Owned by their channels and embedded from YouTube only after a click. Titles and channels checked ${escapeHtml(checked)}.</p></li>
      <li><span>Fonts</span><p>Bricolage Grotesque and Instrument Sans, SIL Open Font License 1.1 (licence texts ship at <code>licenses/</code>).</p></li>
    </ul>
    <p class="credits__review">Review status: <strong>not yet coach-reviewed</strong> · sheet updated ${escapeHtml(t.updated)}</p>
  </section>
</article>
</main>`;

  return page({
    title: `${t.title} — steps, 3D and safety | BJJuke`,
    description: t.summary,
    canonical: url,
    image: og,
    imageAlt: `${t.title} on the BJJuke 3D plate: amber figure is you, cobalt is your partner`,
    scripts: ["/src/technique.ts"],
    bodyClass: "page-technique",
    body,
  });
}

// ---------------------------------------------------------------- home page

function homePage(): string {
  const t = techniques[0];
  const data = frame3d(t.slug);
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
      <p class="hero__lede">A real 3D armbar from public GrappleMap motion data, with the steps, mistakes and safety written beside it. No account, no ads, no made-up motion.</p>
      <p class="hero__cta">
        <a class="btn btn--power" href="${base}techniques/${t.slug}/">Open the armbar sheet</a>
        <a class="btn btn--text" href="#honest">How this stays honest</a>
      </p>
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
        <span class="live-row__tags"><span class="tag tag--draft">Not yet coach-reviewed</span></span>
      </li>`;
        })
        .join("\n      ")}
    </ul>
  </div>
  <div class="homeblock__drafting">
    <h2>Being drafted next</h2>
    <p>Same format, same rules. These are planned, not written — they are listed so you can see where the reference is going.</p>
    <ul class="drafting-list">
      <li>Triangle choke from closed guard</li>
      <li>Omoplata from closed guard</li>
      <li>Armbar from mount</li>
      <li>Hip bump sweep</li>
    </ul>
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

// ---------------------------------------------------------------- utils + write

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

mkdirSync(join(root, "public"), { recursive: true });
writeFileSync(join(root, "index.html"), homePage());
for (const t of techniques) {
  const dir = join(root, "techniques", t.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), techniquePage(t));
}

const urls = [
  `  <url><loc>${SITE}</loc><lastmod>${updated}</lastmod><priority>1.0</priority></url>`,
  ...techniques.map((t) => `  <url><loc>${SITE}techniques/${t.slug}/</loc><lastmod>${t.updated}</lastmod><priority>0.8</priority></url>`),
].join("\n");
writeFileSync(
  join(root, "public/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
writeFileSync(join(root, "public/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`Pages: index.html, ${techniques.map((t) => `techniques/${t.slug}/index.html`).join(", ")} (+ sitemap.xml, robots.txt)`);
