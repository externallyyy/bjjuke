// Unit tests for the guards/positions node records and their links (node --test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { NODES } from "../../data/nodes.ts";

const root = new URL("../..", import.meta.url).pathname;
const catalog = JSON.parse(readFileSync(join(root, "data/catalog.json"), "utf8")) as {
  groups: { id: string; items: { slug: string; name: string }[] }[];
};
const techniqueSlugs = new Set(readdirSync(join(root, "data/techniques")).map((f) => f.replace(/\.json$/, "")));
const nodeSlugs = new Set(NODES.map((n) => n.slug));

test("nodes cover the catalog positions and guards exactly once", () => {
  const positions = catalog.groups.find((g) => g.id === "positions")!.items;
  const guards = catalog.groups.find((g) => g.id === "guards")!.items;
  assert.equal(NODES.length, positions.length + guards.length);
  assert.equal(new Set(NODES.map((n) => n.slug)).size, NODES.length, "node slugs must be unique");
  for (const p of positions) assert.equal(NODES.find((n) => n.slug === p.slug)?.kind, "position", `position ${p.slug}`);
  for (const g of guards) assert.equal(NODES.find((n) => n.slug === g.slug)?.kind, "guard", `guard ${g.slug}`);
  assert.equal(NODES.filter((n) => n.kind === "position").length, 9);
  assert.equal(NODES.filter((n) => n.kind === "guard").length, 19);
});

test("every node has readable goals, key points and valid links", () => {
  for (const n of NODES) {
    assert.ok(n.name.length > 1, `${n.slug} name`);
    assert.ok(n.summary.length > 20, `${n.slug} summary`);
    assert.ok(["gi", "nogi", "both"].includes(n.gi), `${n.slug} gi`);
    assert.equal(n.goals.length, 2, `${n.slug} goals`);
    for (const g of n.goals) {
      assert.ok(g.role.length > 0 && g.text.length > 20, `${n.slug} goal`);
    }
    assert.ok(n.keyPoints.length >= 2, `${n.slug} key points`);
    assert.ok(n.related.length >= 2, `${n.slug} related nodes`);
    assert.equal(new Set(n.related).size, n.related.length, `${n.slug} duplicate related`);
    for (const r of n.related) {
      assert.ok(nodeSlugs.has(r), `${n.slug} related node ${r} must exist`);
      assert.notEqual(r, n.slug, `${n.slug} must not relate to itself`);
    }
    for (const t of n.relatedTechniques) {
      assert.ok(techniqueSlugs.has(t), `${n.slug} related technique ${t} must exist`);
    }
  }
});
