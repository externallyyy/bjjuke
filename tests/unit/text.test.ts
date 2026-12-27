// Unit tests for the pure text/timing helpers (node --test, TypeScript run directly).
import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, keyframeAt, renderText, stepIndexAt, youtubeEmbedUrl, youtubeWatchUrl } from "../../src/lib/text.ts";

test("escapeHtml neutralises markup characters", () => {
  assert.equal(escapeHtml(`<img src="x" onerror='y'>&`), "&lt;img src=&quot;x&quot; onerror=&#39;y&#39;&gt;&amp;");
  assert.equal(escapeHtml("plain text"), "plain text");
});

test("renderText keeps words beside the colour and escapes first", () => {
  assert.equal(
    renderText("{you} grip {partner}'s sleeve."),
    `<span class="who who--you">you</span> grip <span class="who who--partner">partner</span>\u2060’s sleeve.`,
  );
  assert.equal(renderText("{partner}’s hand"), `<span class="who who--partner">partner</span>\u2060’s hand`);
  assert.equal(renderText("<script>{you}</script>"), `&lt;script&gt;<span class="who who--you">you</span>&lt;/script&gt;`);
  assert.equal(renderText("no tokens here"), "no tokens here");
});

test("stepIndexAt follows the last synced keyframe reached", () => {
  const steps = [{ frame: 0 }, { frame: 2 }, { frame: 4 }, { frame: 6 }, { frame: null }, { frame: null }];
  assert.equal(stepIndexAt(steps, 0), 0);
  assert.equal(stepIndexAt(steps, 1.99), 0);
  assert.equal(stepIndexAt(steps, 2), 1);
  assert.equal(stepIndexAt(steps, 3.5), 1);
  assert.equal(stepIndexAt(steps, 4), 2);
  assert.equal(stepIndexAt(steps, 5.99), 2);
  assert.equal(stepIndexAt(steps, 6), 3);
  assert.equal(stepIndexAt(steps, 9), 3);
  // unwritten/unsynced steps are never chosen by playback
  assert.equal(stepIndexAt(steps, -1), 0);
  assert.equal(stepIndexAt([{ frame: null }, { frame: 3 }], 0), 0);
});

test("keyframeAt clamps and floors playback time", () => {
  assert.equal(keyframeAt(0, 6), 0);
  assert.equal(keyframeAt(0.9, 6), 0);
  assert.equal(keyframeAt(1.0, 6), 1);
  assert.equal(keyframeAt(5.99, 6), 5);
  assert.equal(keyframeAt(6, 6), 6);
  assert.equal(keyframeAt(99, 6), 6);
  assert.equal(keyframeAt(-3, 6), 0);
});

test("youtube helpers build watch and privacy-friendly embed URLs", () => {
  assert.equal(youtubeWatchUrl("ncWSVEKII9s"), "https://www.youtube.com/watch?v=ncWSVEKII9s");
  assert.equal(youtubeEmbedUrl("ncWSVEKII9s"), "https://www.youtube-nocookie.com/embed/ncWSVEKII9s?autoplay=1&rel=0");
});
