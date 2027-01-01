// Builds the small per-technique 3D files the site lazy-loads (public/data/3d/).
// Source motion: GrappleMap.txt (public domain). Poses are solved with bjj3d's contact
// solver (MIT OR Apache-2.0, vendored in vendor/bjj3d) exactly as bjj3d's build-data does,
// but only the transitions mapped in data/mapping.json are emitted, so no page ever loads
// the whole 4.47 MB graph.
//
//   node scripts/build-3d-data.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isReoriented, JOINTS, reorient, type Pose } from "@bjj3d/core";
import { ContactSolver, SUBSTEPS } from "@bjj3d/core/contact";
import { buildGraph, encodePose, parse, type Block } from "@bjj3d/grapplemap";
import { submissionKind } from "@bjj3d/metrics";

const root = new URL("..", import.meta.url).pathname;
const text = readFileSync(join(root, "data/grapplemap/GrappleMap.txt"), "utf8");
const graph = buildGraph(parse(text));
const solver = new ContactSolver(JSON.parse(readFileSync(join(root, "data/body/capsules.json"), "utf8")));

interface Segment {
  line: number;
  transition: string;
  from: string | null;
  to: string | null;
}

interface MappingEntry {
  grapplemap: Segment;
  /** Genuine GrappleMap transitions leading into the mapped one, in order (same actors, checked). */
  before?: Segment[];
  /** Genuine GrappleMap transitions continuing after the mapped one, in order (same actors, checked). */
  after?: Segment[];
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

interface Resolved {
  index: number;
  block: Block;
  from: number | null;
  to: number | null;
  fromName: string | null;
  toName: string | null;
}

function resolveSegment(seg: Segment, slug: string): Resolved {
  const index = graph.transitions.findIndex((t) => t.block.line === seg.line);
  if (index < 0) throw new Error(`mapping.json: ${slug}: no GrappleMap transition starts at line ${seg.line}`);
  const { block, from, to } = graph.transitions[index];
  const fromName = from === null ? null : graph.positions[from].name;
  const toName = to === null ? null : graph.positions[to].name;
  if (block.name !== seg.transition || fromName !== seg.from || toName !== seg.to) {
    throw new Error(
      `mapping.json: ${slug}: expects line ${seg.line} to be "${seg.from}" -> "${seg.transition}" -> "${seg.to}", ` +
        `but GrappleMap has "${fromName}" -> "${block.name}" -> "${toName}"`,
    );
  }
  return { index, block, from, to, fromName, toName };
}

/** Solves consecutive GrappleMap transitions as one continuous clip, reorienting each to the last pose. */
function chainClip(parts: Resolved[], slug: string) {
  let poses: Pose[] = [];
  const swaps: boolean[] = [];
  let prev: Pose | null = null;
  for (const part of parts) {
    let solved = solver.transition(part.block.poses);
    let swapped = false;
    if (prev) {
      const r = isReoriented(solved[0], prev, 0.1);
      if (!r) throw new Error(`mapping.json: ${slug}: line ${part.block.line} does not continue from the previous pose`);
      solved = solved.map((p) => reorient(p, r));
      swapped = r.swapPlayers;
      // Fade out the few-centimetre solver join mismatch over the first keyframe, like bjj3d's viewer.
      const delta: Pose = solved[0].map((pl, p) => {
        const q = {} as Pose[number];
        for (const j of JOINTS) q[j] = [prev![p][j][0] - pl[j][0], prev![p][j][1] - pl[j][1], prev![p][j][2] - pl[j][2]];
        return q;
      }) as Pose;
      for (let k = 1; k <= Math.min(SUBSTEPS, solved.length - 1); k++) {
        const f = 1 - k / SUBSTEPS;
        if (f === 0) continue;
        solved[k] = solved[k].map((pl, p) => {
          const q = { ...pl };
          for (const j of JOINTS) q[j] = [pl[j][0] + delta[p][j][0] * f, pl[j][1] + delta[p][j][1] * f, pl[j][2] + delta[p][j][2] * f];
          return q;
        }) as Pose;
      }
      solved = solved.slice(1);
    }
    poses = poses.concat(solved);
    swaps.push(swapped);
    prev = poses[poses.length - 1];
  }
  if ((poses.length - 1) % SUBSTEPS !== 0) throw new Error(`mapping.json: ${slug}: chained poses do not land on keyframes`);
  return {
    substeps: SUBSTEPS,
    last: (poses.length - 1) / SUBSTEPS,
    frames: poses.length,
    poses: poses.map(encodePose),
    swaps,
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
  const segments = [...(entry.before ?? []), entry.grapplemap, ...(entry.after ?? [])];
  const resolved = segments.map((s) => resolveSegment(s, slug));
  for (let i = 1; i < resolved.length; i++) {
    const a = resolved[i - 1];
    const b = resolved[i];
    if (a.to !== b.from) {
      throw new Error(
        `mapping.json: ${slug}: line ${a.block.line} ends at "${a.toName}" but line ${b.block.line} starts at "${b.fromName}"`,
      );
    }
  }
  const mainIndex = entry.before?.length ?? 0;
  const main = resolved[mainIndex];
  const lastPart = resolved[resolved.length - 1];
  const { block, from, to, fromName, toName } = main;
  const fromTags = from === null ? [] : graph.positions[from].tags;
  const toTags = to === null ? [] : graph.positions[to].tags;
  const kind = submissionKind(block.tags, fromTags, toTags);
  const chain = chainClip(resolved, slug);
  // GrappleMap properties name the player who demonstrates the move: top = player 0, bottom = player 1.
  // "You" in our site is that player, so amber stays on the person learning the move.
  const youMain: 0 | 1 = entry.you ?? (block.properties.includes("bottom") ? 1 : block.properties.includes("top") ? 0 : 1);
  // A predecessor is reoriented onto the main clip's pose, which may swap the two players.
  const you = (youMain ^ (chain.swaps[mainIndex] ? 1 : 0)) as 0 | 1;
  const endTags = lastPart.to === null ? [] : graph.positions[lastPart.to].tags;

  // "Where can I go from here?": every GrappleMap transition that leaves the final position.
  // Shipped inside the same small file (raw community data, labelled as such on the page).
  const next =
    lastPart.to === null
      ? []
      : graph.transitions
          .filter((t) => t.from === lastPart.to)
          .slice(0, 4)
          .map((t) => {
            const c = clip(t.block);
            return {
              line: t.block.line,
              name: t.block.name,
              from: lastPart.toName,
              to: t.to === null ? null : graph.positions[t.to].name,
              mover: t.block.properties.includes("bottom") ? "bottom" : t.block.properties.includes("top") ? "top" : null,
              kind: submissionKind(t.block.tags, endTags, t.to === null ? [] : graph.positions[t.to].tags),
              ...c,
            };
          });

  const frame = {
    id: slug,
    source: {
      dataset: "GrappleMap",
      license: "Public domain",
      line: block.line,
      transition: block.name,
      from: fromName,
      to: toName,
      ...(resolved.length > 1
        ? {
            segments: resolved.map((r) => ({
              line: r.block.line,
              transition: r.block.name,
              from: r.fromName,
              to: r.toName,
            })),
          }
        : {}),
    },
    end: { line: lastPart.block.line, to: lastPart.toName },
    coverage: entry.coverage,
    checked: entry.checked,
    you,
    kind,
    ...chain,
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
      `lines=${segments.map((s) => s.line).join("+")}, next=${next.length}, ${json.length} bytes`,
  );
}

writeFileSync(join(outDir, "manifest.json"), JSON.stringify({ mapping: manifest }, null, 2) + "\n");
