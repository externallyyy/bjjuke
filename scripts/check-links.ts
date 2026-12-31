// Link check: every video in data/techniques is confirmed through YouTube oEmbed (title,
// channel and video id must match the record), and every external + internal link on the
// built pages resolves. Run after `pnpm build`:
//
//   node scripts/check-links.ts
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { techniqueSchema } from "../data/schema.ts";

const root = new URL("..", import.meta.url).pathname;
const SITE = "https://externallyyy.github.io/bjjuke/";
const BASE = "/bjjuke/";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.error(`✗ ${msg}`);
};
const ok = (msg: string) => console.log(`✓ ${msg}`);

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 20000): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(ms), headers: { "user-agent": "bjjuke-link-check", ...(init.headers ?? {}) } });
}

// Some sites (Cloudflare) reject Node's fetch fingerprint with 403/429; curl with a browser UA works.
function curlStatus(url: string): number | null {
  try {
    const out = execFileSync(
      "curl",
      [
        "-sS",
        "-o",
        "/dev/null",
        "-w",
        "%{http_code}",
        "-L",
        "--max-time",
        "20",
        "-A",
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        url,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    const code = Number(out);
    return Number.isFinite(code) && code > 0 ? code : null;
  } catch {
    return null;
  }
}

// ---------- 1. videos via oEmbed
const techDir = join(root, "data/techniques");
const checkedVideos = new Set<string>();
const recordedVideoIds = new Set<string>();
for (const file of readdirSync(techDir).filter((f) => f.endsWith(".json")).sort()) {
  const t = techniqueSchema.parse(JSON.parse(readFileSync(join(techDir, file), "utf8")));
  for (const v of t.videos) {
    recordedVideoIds.add(v.youtubeId);
    const key = `${v.youtubeId}|${v.title}|${v.channel}`;
    if (checkedVideos.has(key)) continue;
    checkedVideos.add(key);
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.youtubeId}`)}&format=json`;
    try {
      const res = await fetchWithTimeout(url);
      if (!res.ok) {
        fail(`video ${v.youtubeId} (${t.slug}): oEmbed returned HTTP ${res.status}`);
        continue;
      }
      const data = (await res.json()) as { title?: string; author_name?: string };
      if (data.title !== v.title) fail(`video ${v.youtubeId}: title is "${data.title}" but the record says "${v.title}"`);
      else if (data.author_name !== v.channel) fail(`video ${v.youtubeId}: channel is "${data.author_name}" but the record says "${v.channel}"`);
      else ok(`video ${v.youtubeId}: "${data.title}" — ${data.author_name}`);
    } catch (e) {
      fail(`video ${v.youtubeId}: oEmbed check failed (${(e as Error).message})`);
    }
  }
}

// ---------- 2. links on built pages
const htmlFiles: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".html")) htmlFiles.push(p);
  }
};
if (!existsSync(join(root, "dist"))) {
  console.error("dist/ not found — run `pnpm build` first.");
  process.exit(1);
}
walk(join(root, "dist"));

const external = new Map<string, string[]>(); // url -> pages
const internal = new Map<string, string[]>();
for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, "&");
    if (/^(mailto:|tel:)/.test(href)) continue;
    if (href.startsWith("#")) {
      if (href.length > 1 && !html.includes(`id="${href.slice(1)}"`)) fail(`${file}: anchor ${href} has no target on the page`);
      continue;
    }
    if (/^https?:\/\//.test(href)) {
      if (href.startsWith(SITE)) internal.set(href, [...(internal.get(href) ?? []), file]);
      else external.set(href, [...(external.get(href) ?? []), file]);
    } else if (href.startsWith("/")) {
      // rewrite with base to a dist path
      const path = href.split("#")[0].split("?")[0];
      internal.set(path, [...(internal.get(path) ?? []), file]);
    } else {
      fail(`${file}: unexpected relative link ${href}`);
    }
  }
}

for (const [href, pages] of internal) {
  let path: string;
  if (href.startsWith("http")) {
    if (!href.startsWith(SITE)) continue;
    path = href.slice(SITE.length);
  } else if (href.startsWith(BASE)) {
    path = href.slice(BASE.length);
  } else {
    fail(`internal link ${href} (on ${pages[0]}) does not start with the base ${BASE} — it would break on GitHub Pages`);
    continue;
  }
  if (href.includes("#")) {
    const [basePath, anchor] = href.split("#");
    const file = pathFor(basePath);
    if (!file || !anchor || !readFileSync(file, "utf8").includes(`id="${anchor}"`)) fail(`internal link ${href} (on ${pages[0]}) has no matching id`);
    continue;
  }
  path = path.split("#")[0];
  const file = pathFor(path);
  if (!file) fail(`internal link ${href} (on ${pages[0]}) does not resolve to a file in dist/`);
  else ok(`internal ${href}`);
}
function pathFor(p: string): string | null {
  const clean = p.replace(/^\/+/, "");
  const candidates = clean === "" || clean.endsWith("/") ? [join(root, "dist", clean, "index.html")] : [join(root, "dist", clean), join(root, "dist", clean, "index.html")];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

for (const [url, pages] of external) {
  if (url.includes("{") || url.includes("}")) {
    fail(`external link ${url} (on ${pages[0]}) still has a template placeholder`);
    continue;
  }
  // Watch links point at videos already confirmed via oEmbed above; YouTube rate-limits bulk page fetches.
  const watch = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]+)$/.exec(url);
  if (watch && recordedVideoIds.has(watch[1])) {
    ok(`external ${url} (video confirmed by oEmbed)`);
    continue;
  }
  let res: Response | null = null;
  try {
    for (let attempt = 0; attempt < 2 && !res; attempt++) {
      try {
        res = await fetchWithTimeout(url, { method: "GET", redirect: "follow", headers: { range: "bytes=0-2048" } });
      } catch {
        res = null;
      }
    }
    if (!res) fail(`external link ${url} (on ${pages[0]}): network error`);
    else if (res.status >= 400) {
      const curl = res.status === 403 || res.status === 429 ? curlStatus(url) : null;
      if (curl !== null && curl < 400) ok(`external ${url} → ${curl} (via curl)`);
      else fail(`external link ${url} (on ${pages[0]}): HTTP ${res.status}`);
    } else ok(`external ${url} → ${res.status}`);
  } catch (e) {
    fail(`external link ${url}: ${(e as Error).message}`);
  }
}

console.log(`\nChecked ${checkedVideos.size} video(s), ${internal.size + external.size} link target(s) across ${htmlFiles.length} page(s).`);
if (failures) {
  console.error(`${failures} link check failure(s).`);
  process.exit(1);
}
console.log("All links OK.");
