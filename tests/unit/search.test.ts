// Unit tests for the pure library search/filter helpers (node --test, TypeScript run directly).
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterIndex, matchesQuery, normalizeText, searchTextFor, tokenize, type SearchItem } from "../../src/lib/search.ts";

function item(over: Partial<SearchItem> & { slug: string }): SearchItem {
  return {
    title: over.slug,
    summary: "",
    category: "submission",
    categoryLabel: "Submission",
    startingPosition: { slug: "closed-guard", name: "Closed guard" },
    gi: "both",
    level: { belt: "white", label: "Fundamentals" },
    has3d: false,
    text: "",
    ...over,
  };
}

test("normalizeText strips accents and case; tokenize splits punctuation", () => {
  assert.equal(normalizeText("Guillotíne Choke"), "guillotine choke");
  assert.deepEqual(tokenize("  Arm-bar, FROM closed guard! "), ["arm", "bar", "from", "closed", "guard"]);
  assert.deepEqual(tokenize("   "), []);
});

test("matchesQuery requires every token to prefix a word", () => {
  const text = "armbar from closed guard elbow joint";
  assert.equal(matchesQuery(text, ""), true);
  assert.equal(matchesQuery(text, "arm"), true);
  assert.equal(matchesQuery(text, "arm gua"), true);
  assert.equal(matchesQuery(text, "arm mounted"), false);
  assert.equal(matchesQuery(text, "elb"), true);
  assert.equal(matchesQuery(text, "bow"), false);
});

test("filterIndex combines category, position, gi, level, 3D and query", () => {
  const items = [
    item({ slug: "a", category: "submission", gi: "both", has3d: true, text: "armbar arm" }),
    item({ slug: "b", category: "sweep", gi: "gi", startingPosition: { slug: "closed-guard", name: "Closed guard" }, text: "scissor sweep gi" }),
    item({ slug: "c", category: "sweep", gi: "nogi", startingPosition: { slug: "butterfly-guard", name: "Butterfly guard" }, level: { belt: "blue", label: "Intermediate" }, text: "butterfly sweep" }),
  ];
  assert.deepEqual(filterIndex(items, {}).map((x) => x.slug), ["a", "b", "c"]);
  assert.deepEqual(filterIndex(items, { category: "sweep" }).map((x) => x.slug), ["b", "c"]);
  assert.deepEqual(filterIndex(items, { position: "closed-guard" }).map((x) => x.slug), ["a", "b"]);
  // "both" matches either gi choice
  assert.deepEqual(filterIndex(items, { gi: "gi" }).map((x) => x.slug), ["a", "b"]);
  assert.deepEqual(filterIndex(items, { gi: "nogi" }).map((x) => x.slug), ["a", "c"]);
  assert.deepEqual(filterIndex(items, { level: "blue" }).map((x) => x.slug), ["c"]);
  assert.deepEqual(filterIndex(items, { threeD: true }).map((x) => x.slug), ["a"]);
  assert.deepEqual(filterIndex(items, { q: "butter" }).map((x) => x.slug), ["c"]);
  assert.deepEqual(filterIndex(items, { category: "sweep", gi: "nogi", q: "sweep" }).map((x) => x.slug), ["c"]);
});

test("searchTextFor includes title, steps, details and attack targets", () => {
  const text = searchTextFor({
    title: "Armbar from Closed Guard",
    summary: "Straight arm lock from the bottom.",
    categoryLabel: "Submission",
    startingPosition: { name: "Closed guard" },
    gi: "both",
    level: { belt: "white", label: "Fundamentals" },
    steps: [{ title: "Break the posture" }],
    keyDetails: [{ title: "Hips tight" }],
    attack: { name: "Armbar", targets: ["Elbow joint"] },
  });
  for (const word of ["armbar", "posture", "hips", "elbow", "nogi", "white", "submission"]) {
    assert.equal(matchesQuery(text, word), true, word);
  }
});
