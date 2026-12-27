// Tiny pure helpers shared by the page generator (Node) and the browser bundle.
// No DOM, no imports: tests/unit can import this file directly.

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/**
 * Escapes plain text and turns `{you}` / `{partner}` into word-labelled colour spans.
 * Colour never carries meaning alone: the words "you" and "partner" stay in the sentence.
 */
export function renderText(text: string): string {
  return escapeHtml(text).replace(
    /\{(you|partner)\}(?:&#39;s|’s)?/g,
    (match, who: "you" | "partner") => {
      const chip = `<span class="who who--${who}">${who}</span>`;
      // A word joiner keeps "partner’s" together when the line wraps.
      return /s$/.test(match) ? chip + "\u2060’s" : chip;
    },
  );
}

/** Index of the last 3D-synced step whose keyframe has been reached at playback time `t`. */
export function stepIndexAt(steps: readonly { frame: number | null }[], t: number): number {
  const key = Math.floor(t + 1e-6);
  let index = -1;
  for (let i = 0; i < steps.length; i++) {
    const f = steps[i].frame;
    if (f !== null && f <= key) index = i;
  }
  return index < 0 ? 0 : index;
}

/** Keyframe shown for playback time `t` (viewer time is measured in keyframes). */
export function keyframeAt(t: number, last: number): number {
  return Math.min(last, Math.max(0, Math.floor(t + 1e-6)));
}

/** "https://..." record of the YouTube video id. */
export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}
