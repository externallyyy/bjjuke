// Small client-side search over the technique index: plain substring-free prefix matching
// on normalised words, plus the library filters. Shared by the library page and unit tests.

export interface SearchItem {
  slug: string;
  title: string;
  summary: string;
  category: string;
  categoryLabel: string;
  startingPosition: { slug: string; name: string };
  gi: "gi" | "nogi" | "both";
  level: { belt: string; label: string };
  has3d: boolean;
  /** Lower-case searchable words built at page-build time (title, summary, steps, details). */
  text: string;
}

export interface SearchFilters {
  q?: string;
  category?: string;
  position?: string;
  gi?: string;
  level?: string;
  threeD?: boolean;
}

/** Lower-case and strip accents so "guillotine" matches "guillotíne"-style input. */
export function normalizeText(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function tokenize(q: string): string[] {
  return normalizeText(q).split(/[^a-z0-9]+/).filter(Boolean);
}

/** Every query token must match the start of some word in `text`. Empty query matches all. */
export function matchesQuery(text: string, q: string): boolean {
  const tokens = tokenize(q);
  if (tokens.length === 0) return true;
  const words = normalizeText(text).split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.every((t) => words.some((w) => w.startsWith(t)));
}

/** gi filter "gi" or "nogi" means "can be trained that way", so "both" matches either. */
export function filterIndex(items: SearchItem[], f: SearchFilters): SearchItem[] {
  return items.filter((it) => {
    if (f.category && it.category !== f.category) return false;
    if (f.position && it.startingPosition.slug !== f.position) return false;
    if (f.gi === "gi" && it.gi === "nogi") return false;
    if (f.gi === "nogi" && it.gi === "gi") return false;
    if (f.level && it.level.belt !== f.level) return false;
    if (f.threeD && !it.has3d) return false;
    if (f.q && !matchesQuery(it.text, f.q)) return false;
    return true;
  });
}

/** Builds the searchable word bag for one record (kept pure so tests can call it). */
export function searchTextFor(t: {
  title: string;
  summary: string;
  categoryLabel: string;
  startingPosition: { name: string };
  gi: string;
  level: { belt: string; label: string };
  steps: { title: string }[];
  keyDetails: { title: string }[];
  attack?: { name: string; targets: string[] };
}): string {
  const giLabel = t.gi === "both" ? "gi nogi" : t.gi === "gi" ? "gi" : "nogi";
  return normalizeText(
    [
      t.title,
      t.summary,
      t.categoryLabel,
      t.startingPosition.name,
      giLabel,
      t.level.belt,
      t.level.label,
      ...t.steps.map((s) => s.title),
      ...t.keyDetails.map((d) => d.title),
      ...(t.attack ? [t.attack.name, ...t.attack.targets] : []),
    ].join(" "),
  );
}
