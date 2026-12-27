// Unit tests for the technique schema and the shipped data (node --test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { techniqueSchema, type Technique } from "../../data/schema.ts";

const root = new URL("../..", import.meta.url).pathname;
const good = JSON.parse(readFileSync(join(root, "data/techniques/armbar-from-closed-guard.json"), "utf8")) as Technique;
const clone = (): Record<string, any> => structuredClone(good) as Record<string, any>;

test("the shipped armbar record is valid and honest about 3D scope", () => {
  const parsed = techniqueSchema.parse(good);
  assert.equal(parsed.reviewed, false);
  assert.deepEqual(
    parsed.steps.map((s) => s.frame),
    [0, 2, 4, 6, null, null],
  );
  assert.equal(parsed.videos.length, 3);
  assert.ok(parsed.safety && parsed.attack, "submission must carry attack and safety");
});

test("a submission without attack or safety is rejected", () => {
  const noSafety = clone();
  delete noSafety.safety;
  const r1 = techniqueSchema.safeParse(noSafety);
  assert.equal(r1.success, false);
  assert.ok(r1.error!.issues.some((i) => i.path.join(".") === "safety"));

  const noAttack = clone();
  delete noAttack.attack;
  const r2 = techniqueSchema.safeParse(noAttack);
  assert.equal(r2.success, false);
  assert.ok(r2.error!.issues.some((i) => i.path.join(".") === "attack"));
});

test("step frames must start at 0 and increase", () => {
  const late = clone();
  late.steps[0].frame = 1;
  assert.equal(techniqueSchema.safeParse(late).success, false);

  const backwards = clone();
  backwards.steps[2].frame = 2;
  assert.equal(techniqueSchema.safeParse(backwards).success, false);
});

test("identifiers and dates are validated", () => {
  const badSlug = clone();
  badSlug.slug = "Armbar From Guard!";
  assert.equal(techniqueSchema.safeParse(badSlug).success, false);

  const badVideo = clone();
  badVideo.videos[0].youtubeId = "not-an-id<>";
  assert.equal(techniqueSchema.safeParse(badVideo).success, false);

  const badDate = clone();
  badDate.updated = "26/12/2026";
  assert.equal(techniqueSchema.safeParse(badDate).success, false);

  const noVideos = clone();
  noVideos.videos = [];
  assert.equal(techniqueSchema.safeParse(noVideos).success, false);

  const tooManyVideos = clone();
  tooManyVideos.videos = [...good.videos, ...good.videos];
  assert.equal(techniqueSchema.safeParse(tooManyVideos).success, false);
});

test("every shipped record parses and its synced steps fit the built 3D clip", () => {
  const dir = join(root, "data/techniques");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const t = techniqueSchema.parse(JSON.parse(readFileSync(join(dir, file), "utf8")));
    assert.equal(`${t.slug}.json`, file);
    const frames = t.steps.filter((s) => s.frame !== null).map((s) => s.frame as number);
    if (!frames.length) continue;
    const clip = join(root, "public/data/3d", `${t.slug}.json`);
    assert.ok(existsSync(clip), `${clip} should exist for a 3D technique (run scripts/build-3d-data.ts)`);
    const data = JSON.parse(readFileSync(clip, "utf8")) as { last: number; frames: number; poses: string[]; you: 0 | 1 };
    assert.ok(frames.every((f) => f <= data.last), "step frames must not exceed the clip's last keyframe");
    assert.equal(data.poses.length, data.frames, "frames counts solved poses");
    assert.ok(data.you === 0 || data.you === 1);
  }
});
