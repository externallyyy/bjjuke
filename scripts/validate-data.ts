// Validates every technique record against data/schema.ts and the cross-file rules:
// a record with 3D must be mapped and have a built 3D file whose frames cover its steps.
//
//   node scripts/validate-data.ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { techniqueSchema, type Technique } from "../data/schema.ts";

const root = new URL("..", import.meta.url).pathname;
const dir = join(root, "data/techniques");
const mapping = JSON.parse(readFileSync(join(root, "data/mapping.json"), "utf8")) as {
  entries: Record<string, { confidence: string; coverage: string }>;
};

let failed = false;
const fail = (file: string, msg: string) => {
  failed = true;
  console.error(`✗ ${file}: ${msg}`);
};

export function validateTechnique(raw: unknown, file = "technique"): string[] {
  const parsed = techniqueSchema.safeParse(raw);
  if (!parsed.success) {
    return parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
  }
  const t = parsed.data;
  const problems: string[] = [];
  const entry = mapping.entries[t.slug];
  if (entry?.confidence === "confirmed") {
    const built = join(root, "public/data/3d", `${t.slug}.json`);
    if (!existsSync(built)) {
      problems.push(`mapped as confirmed but public/data/3d/${t.slug}.json has not been built`);
    } else {
      const data = JSON.parse(readFileSync(built, "utf8")) as { last: number; poses: string[]; source: { line: number }; next: unknown[] };
      for (const step of t.steps) {
        if (step.frame !== null && step.frame > data.last) {
          problems.push(`step "${step.title}" is on frame ${step.frame} but the 3D clip ends at keyframe ${data.last}`);
        }
      }
      if (!data.poses?.length) problems.push("3D file has no poses");
    }
  } else if (t.steps.some((s) => s.frame !== null)) {
    problems.push("has frame-synced steps but no confirmed 3D mapping in data/mapping.json");
  }
  const ids = t.videos.map((v) => v.youtubeId);
  if (new Set(ids).size !== ids.length) problems.push("duplicate video ids");
  return problems;
}

const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const seen = new Set<string>();
for (const file of files) {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (e) {
    fail(file, `invalid JSON: ${(e as Error).message}`);
    continue;
  }
  const problems = validateTechnique(raw, file);
  for (const p of problems) fail(file, p);
  const slug = (raw as Technique).slug;
  if (slug && slug !== file.replace(/\.json$/, "")) fail(file, `slug "${slug}" does not match the file name`);
  if (slug && seen.has(slug)) fail(file, `duplicate slug "${slug}"`);
  if (slug) seen.add(slug);
  if (!problems.length) {
    const t = raw as Technique;
    const synced = t.steps.filter((s) => s.frame !== null).length;
    const mapped = mapping.entries[t.slug]?.confidence === "confirmed";
    console.log(`✓ ${file}: ${t.category}, ${t.steps.length} steps (${synced} synced), ${t.videos.length} videos, 3D ${mapped ? "yes" : "no"}, reviewed=${t.reviewed}`);
  }
}
for (const slug of Object.keys(mapping.entries)) {
  if (!seen.has(slug)) fail("data/mapping.json", `entry "${slug}" has no technique record`);
}
if (failed) {
  console.error("Data validation failed.");
  process.exit(1);
}
console.log(`Validated ${files.length} technique record(s).`);
