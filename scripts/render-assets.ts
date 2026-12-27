// Renders the shipping rasters from the real built page (no mock-ups):
//   public/img/<slug>-still.jpg  poster / no-WebGL fallback, captured from the live 3D viewer
//   public/og/<slug>.jpg        1200×630 social card built around that still
//   public/og/home.jpg          1200×630 home social card
//
// Needs the built site served (pnpm build && pnpm preview) and Playwright's Chromium:
//   node scripts/render-assets.ts            (BASE_URL overrides http://127.0.0.1:4173/bjjuke/)
//
// Provenance is recorded in public/img/PROVENANCE.md and public/og/PROVENANCE.md.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const root = new URL("..", import.meta.url).pathname;
const base = (process.env.BASE_URL ?? "http://127.0.0.1:4173/bjjuke/").replace(/\/?$/, "/");
const today = new Date().toISOString().slice(0, 10);
const slugs = readdirSync(join(root, "data/techniques"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(root, "data/techniques", f), "utf8")).slug as string);

mkdirSync(join(root, "public/img"), { recursive: true });
mkdirSync(join(root, "public/og"), { recursive: true });

const font = (file: string) =>
  `url(data:font/woff2;base64,${readFileSync(join(root, "src/assets/fonts", file)).toString("base64")}) format("woff2-variations")`;

const brandMark = `<svg width="44" height="44" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7" fill="#21356a"/><path d="M7 19.5c3.2-1 5.2-4.2 5.6-9" stroke="#F2A900" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M15.4 9.5c.4 4.8 2.4 8 5.6 9" stroke="#6f93e8" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;

function ogCard(opts: { kicker: string; title: string; foot: string; still: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:"Bricolage";src:${font("bricolage-grotesque-latin-wght.woff2")};font-weight:200 800}
    @font-face{font-family:"Instrument";src:${font("instrument-sans-latin-wght.woff2")};font-weight:400 700}
    *{box-sizing:border-box;margin:0}
    body{width:1200px;height:630px;background:#101b3b;color:#f5f7fa;font-family:"Instrument";overflow:hidden}
    .card{position:relative;width:100%;height:100%;padding:52px 56px 50px;display:grid;grid-template-columns:470px 1fr;gap:44px;align-items:center}
    .card::before{content:"";position:absolute;inset:0;background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 6px),repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 2px,transparent 2px 6px);pointer-events:none}
    .copy{position:relative;display:flex;flex-direction:column;height:100%}
    .brand{display:flex;align-items:center;gap:12px;font-family:"Bricolage";font-weight:750;font-size:28px;letter-spacing:-.03em;line-height:1}
    .brand span{color:#b9c5df;font-family:"Instrument";font-weight:600;font-size:15px;letter-spacing:0;padding-left:12px;border-left:1px solid rgba(224,233,255,.25)}
    .kicker{margin-top:auto;font-size:19px;font-weight:650;color:#b9c5df}
    h1{margin-top:12px;font-family:"Bricolage";font-weight:720;font-size:64px;line-height:.96;letter-spacing:-.036em;text-wrap:balance}
    .foot{margin-top:auto;font-size:17px;line-height:1.45;color:#b9c5df}
    .legend{display:flex;gap:18px;margin-bottom:14px;font-size:16px;font-weight:650;color:#f5f7fa}
    .legend i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;vertical-align:0}
    .you{background:#F2A900}.partner{background:#2B59C3;box-shadow:0 0 0 1.5px rgba(255,255,255,.8)}
    .still{position:relative;height:100%;border-radius:18px;overflow:hidden;border:1px solid rgba(224,233,255,.2);background:#e9eef6;box-shadow:0 30px 60px -24px rgba(0,0,0,.7)}
    .still img{width:100%;height:100%;object-fit:cover;display:block}
  </style></head><body><div class="card">
    <div class="copy">
      <div class="brand">${brandMark}BJJuke<span>Free BJJ reference</span></div>
      <p class="kicker">${opts.kicker}</p>
      <h1>${opts.title}</h1>
      <div class="foot">
        <div class="legend"><span><i class="you"></i>You</span><span><i class="partner"></i>Partner</span></div>
        ${opts.foot}
      </div>
    </div>
    <div class="still"><img src="data:image/jpeg;base64,${opts.still}" alt=""></div>
  </div></body></html>`;
}

const browser = await chromium.launch();
const errors: string[] = [];

for (const slug of slugs) {
  const record = JSON.parse(readFileSync(join(root, "data/techniques", `${slug}.json`), "utf8")) as {
    title: string;
    summary: string;
    categoryLabel: string;
  };
  const built = JSON.parse(readFileSync(join(root, "public/data/3d", `${slug}.json`), "utf8")) as { last: number };

  // 1. Still from the real viewer, paused on the last keyframe (the locked position).
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.5 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${slug}: ${e.message}`));
  await page.goto(`${base}techniques/${slug}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector("[data-plate]")?.getAttribute("data-state") === "ready", null, { timeout: 30000 });
  await page.waitForTimeout(600); // let the first frames settle, then freeze
  await page.click("[data-plate-play]");
  await page.locator("[data-plate-scrub]").evaluate((el, v) => {
    (el as HTMLInputElement).value = String(v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, built.last);
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    for (const sel of [".plate__legend", ".plate__scope", "[data-plate-loading]", "[data-plate-fallback]"]) {
      const el = document.querySelector(sel);
      if (el) (el as HTMLElement).style.visibility = "hidden";
    }
    document.querySelector<HTMLElement>(".plate")?.classList.remove("is-interacted");
  });
  const stillPath = join(root, "public/img", `${slug}-still.jpg`);
  const stillBuf = await page.locator(".plate__stage").screenshot({ path: stillPath, type: "jpeg", quality: 82 });
  await ctx.close();
  const still = stillBuf.toString("base64");
  const dims = await browser.newPage().then(async (p) => {
    await p.setContent(`<img id="i" src="data:image/jpeg;base64,${still}">`);
    const d = await p.locator("#i").evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
    await p.close();
    return d;
  });

  // 2. Social cards.
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const techniqueCard = join(root, "public/og", `${slug}.jpg`);
  await card.setContent(ogCard({ kicker: `${record.categoryLabel} · from closed guard`, title: record.title, foot: `Real GrappleMap motion. 3D shows the setup only; the finish is in the written steps.`, still }), { waitUntil: "load" });
  await card.waitForTimeout(250);
  await card.screenshot({ path: techniqueCard, type: "jpeg", quality: 86 });
  const homeCard = join(root, "public/og/home.jpg");
  await card.setContent(ogCard({ kicker: "Technique sheets for beginners", title: "See the move before you read the steps.", foot: "Real motion from GrappleMap. Written steps, mistakes, defences and safety on every sheet.", still }), { waitUntil: "load" });
  await card.waitForTimeout(250);
  await card.screenshot({ path: homeCard, type: "jpeg", quality: 86 });
  await card.close();

  console.log(`${slug}: still ${dims[0]}×${dims[1]} (${(stillBuf.length / 1024).toFixed(0)} KB), og cards 1200×630`);
}

await browser.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

writeFileSync(
  join(root, "public/img/PROVENANCE.md"),
  `# Image provenance\n\nRendered ${today} by \`scripts/render-assets.ts\` from the live built technique page: the real bjj3d viewer (vendored, restyled) showing GrappleMap transition data on the last keyframe, light studio backdrop, overlays hidden.\n\n- \`armbar-from-closed-guard-still.jpg\` — viewer capture, viewport 1280×860 at 1.5×, JPEG q82. Used as the viewer poster and the no-WebGL fallback.\n`,
);
writeFileSync(
  join(root, "public/og/PROVENANCE.md"),
  `# Social card provenance\n\nRendered ${today} by \`scripts/render-assets.ts\` from the same real viewer capture as \`public/img/*-still.jpg\` (data URI, no external images), self-hosted Bricolage Grotesque and Instrument Sans, built-in indigo ground #101b3b, 1200×630 JPEG q86.\n`,
);
console.log("Wrote PROVENANCE.md files.");
