// Builds the small per-technique 3D files the site lazy-loads (public/data/3d/).
// Source motion: GrappleMap.txt (public domain). Poses are solved with bjj3d's contact
// solver (MIT OR Apache-2.0, vendored in vendor/bjj3d) exactly as bjj3d's build-data does,
// but only the transitions mapped in data/mapping.json are emitted, so no page ever loads
// the whole 4.47 MB graph.
//
//   node scripts/build-3d-data.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ContactSolver, SUBSTEPS } from "@bjj3d/core/contact";
import { buildGraph, encodePose, parse, type Block } from "@bjj3d/grapplemap";
import { submissionKind } from "@bjj3d/metrics";

const root = new URL("..", import.meta.url).pathname;
const text = readFileSync(join(root, "data/grapplemap/GrappleMap.txt"), "utf8");
const graph = buildGraph(parse(text));
const solver = new ContactSolver(JSON.parse(readFileSync(join(root, "data/body/capsules.json"), "utf8")));

interface MappingEntry {
  grapplemap: { line: number; transition: string; from: string | null; to: string | null };
  /** Which GrappleMap player is "you" (0|1). Defaults to the top/bottom mover property; set it when GrappleMap has the role backwards. */
  you?: 0 | 1;
  confidence: "confirmed" | "unconfirmed";
  coverage: "setup" | "full" | "partial";
  checked: string;
  notes?: string;
}
const mapping = JSON.parse(readFileSync(join(root, "data/mapping.json"), "utf8")) as {
  version: number;
  entries: Record<string, MappingEntry>;
};
const known = new Set(
  readdirSync(join(root, "data/techniques"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(root, "data/techniques", f), "utf8")).slug as string),
);

/** Solved, encoded poses for one GrappleMap block, plus the timing the viewer needs. */
function clip(block: Block) {
  return {
    substeps: SUBSTEPS,
    /** Last keyframe (viewer time runs 0..last). Keyframe k is poses[k * substeps]. */
    last: block.poses.length - 1,
    /** Solved poses, including the substeps between keyframes. */
    frames: block.poses.length * SUBSTEPS - 1,
    poses: solver.transition(block.poses).map(encodePose),
  };
}

const outDir = join(root, "public/data/3d");
mkdirSync(outDir, { recursive: true });
const manifest: Record<
  string,
  { json: string; last: number; frames: number; kind: string | null; coverage: string; you: 0 | 1; next: number }
> = {};

for (const [slug, entry] of Object.entries(mapping.entries)) {
  if (!known.has(slug)) throw new Error(`mapping.json: ${slug} has no record in data/techniques/`);
  if (entry.confidence !== "confirmed") continue;
  const index = graph.transitions.findIndex((t) => t.block.line === entry.grapplemap.line);
  if (index < 0) throw new Error(`mapping.json: no GrappleMap transition starts at line ${entry.grapplemap.line}`);
  const { block, from, to } = graph.transitions[index];
  const fromName = from === null ? null : graph.positions[from].name;
  const toName = to === null ? null : graph.positions[to].name;
  if (block.name !== entry.grapplemap.transition || fromName !== entry.grapplemap.from || toName !== entry.grapplemap.to) {
    throw new Error(
      `mapping.json: ${slug} expects line ${entry.grapplemap.line} to be "${entry.grapplemap.from}" -> "${block.name}" -> "${entry.grapplemap.to}", ` +
        `but GrappleMap has "${fromName}" -> "${block.name}" -> "${toName}"`,
    );
  }
  const fromTags = from === null ? [] : graph.positions[from].tags;
  const toTags = to === null ? [] : graph.positions[to].tags;
  const kind = submissionKind(block.tags, fromTags, toTags);
  // GrappleMap properties name the player who demonstrates the move: top = player 0, bottom = player 1.
  // "You" in our site is that player, so amber stays on the person learning the move.
  const you: 0 | 1 = entry.you ?? (block.properties.includes("bottom") ? 1 : block.properties.includes("top") ? 0 : 1);

  // "Where can I go from here?": every GrappleMap transition that leaves the end position.
  // Shipped inside the same small file (raw community data, labelled as such on the page).
  const next =
    to === null
      ? []
      : graph.transitions
          .filter((t) => t.from === to)
          .slice(0, 4)
          .map((t) => {
            const c = clip(t.block);
            return {
              line: t.block.line,
              name: t.block.name,
              from: toName,
              to: t.to === null ? null : graph.positions[t.to].name,
              mover: t.block.properties.includes("bottom") ? "bottom" : t.block.properties.includes("top") ? "top" : null,
              kind: submissionKind(t.block.tags, toTags, t.to === null ? [] : graph.positions[t.to].tags),
              ...c,
            };
          });

  const frame = {
    id: slug,
    source: { dataset: "GrappleMap", license: "Public domain", line: block.line, transition: block.name, from: fromName, to: toName },
    coverage: entry.coverage,
    checked: entry.checked,
    you,
    kind,
    ...clip(block),
    next,
  };
  const json = JSON.stringify(frame);
  const file = `${slug}.json`;
  writeFileSync(join(outDir, file), json);
  manifest[slug] = {
    json: file,
    last: frame.last,
    frames: frame.frames,
    kind: frame.kind,
    coverage: frame.coverage,
    you: frame.you,
    next: next.length,
  };
  console.log(
    `3d/${file}: last keyframe ${frame.last}, ${frame.frames} solved frames, kind=${frame.kind}, you=player ${frame.you}, ` +
      `next=${next.length}, ${json.length} bytes`,
  );
}

writeFileSync(join(outDir, "manifest.json"), JSON.stringify({ mapping: manifest }, null, 2) + "\n");
