// Raw GrappleMap explorer on the position map page: lazily loads a compact index and
// renders matches as plain DOM rows. The static node map above works without JS.
import { matchesQuery } from "./lib/search.ts";

interface RawEntry {
  kind: "position" | "transition";
  line: number;
  name: string;
  from: string | null;
  to: string | null;
  tags: string[];
  properties: string[];
}

const form = document.querySelector<HTMLFormElement>("[data-map-form]");
const qInput = document.querySelector<HTMLInputElement>("[data-map-q]");
const kindInput = document.querySelector<HTMLSelectElement>("[data-map-kind]");
const countEl = document.querySelector<HTMLElement>("[data-map-count]");
const listEl = document.querySelector<HTMLUListElement>("[data-map-list]");
const emptyEl = document.querySelector<HTMLElement>("[data-map-empty]");

if (form && qInput && listEl) {
  const LIMIT = 200;
  let entriesPromise: Promise<RawEntry[]> | null = null;
  const loadEntries = () => {
    if (!entriesPromise) {
      const url = form.dataset.indexUrl ?? "data/grapplemap-index.json";
      entriesPromise = fetch(url).then((r) => {
        if (!r.ok) throw new Error(`GrappleMap index: ${r.status}`);
        return r.json().then((j: { entries: RawEntry[] }) => j.entries);
      });
    }
    return entriesPromise;
  };

  const syncUrl = () => {
    const params = new URLSearchParams();
    const q = qInput.value.trim();
    const kind = kindInput?.value ?? "";
    if (q) params.set("q", q);
    if (kind) params.set("kind", kind);
    const qs = params.toString();
    history.replaceState(null, "", `${location.pathname}${qs ? `?${qs}` : ""}`);
  };

  let request = 0;
  const apply = async () => {
    syncUrl();
    const ticket = ++request;
    let entries: RawEntry[];
    try {
      entries = await loadEntries();
    } catch {
      if (ticket === request && countEl) countEl.textContent = "The raw GrappleMap explorer is unavailable right now.";
      return;
    }
    if (ticket !== request) return;
    const q = qInput.value.trim();
    const kind = kindInput?.value ?? "";
    const matches = entries.filter((e) => {
      if (kind && e.kind !== kind) return false;
      if (!q) return true;
      return matchesQuery(`${e.name} ${e.from ?? ""} ${e.to ?? ""} ${e.tags.join(" ")} ${e.properties.join(" ")}`, q);
    });
    const shown = matches.slice(0, LIMIT);
    listEl.replaceChildren(
      ...shown.map((e) => {
        const li = document.createElement("li");
        li.className = "lib-row map-row";
        const body = document.createElement("div");
        body.className = "lib-row__body";
        const name = document.createElement("p");
        name.className = "lib-row__name";
        name.textContent = e.name;
        const meta = document.createElement("p");
        meta.className = "lib-row__meta";
        meta.textContent =
          e.kind === "position"
            ? `Position · raw line ${e.line}`
            : `Transition · raw line ${e.line} · ${e.from ?? "start"} → ${e.to ?? "end"}`;
        body.append(name, meta);
        const details = [e.tags.length ? `tags: ${e.tags.join(", ")}` : "", e.properties.length ? `properties: ${e.properties.join(", ")}` : ""]
          .filter(Boolean)
          .join(" · ");
        if (details) {
          const summary = document.createElement("p");
          summary.className = "lib-row__summary";
          summary.textContent = details;
          body.append(summary);
        }
        const tags = document.createElement("div");
        tags.className = "lib-row__tags";
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = e.kind === "position" ? "Position" : "Transition";
        tags.append(tag);
        li.append(body, tags);
        return li;
      }),
    );
    if (countEl) {
      countEl.textContent =
        matches.length === 0
          ? `No raw entries match “${q}”.`
          : matches.length > LIMIT
            ? `Showing first ${LIMIT} of ${matches.length} raw entries — type more to narrow.`
            : `Showing ${matches.length} raw entr${matches.length === 1 ? "y" : "ies"}.`;
    }
    if (emptyEl) emptyEl.hidden = matches.length !== 0;
  };

  qInput.addEventListener("input", () => void apply());
  form.addEventListener("change", () => void apply());
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    void apply();
  });
  form.addEventListener("reset", () => {
    setTimeout(() => void apply(), 0);
  });

  const params = new URLSearchParams(location.search);
  if (params.has("q") || params.has("kind")) {
    qInput.value = params.get("q") ?? "";
    if (kindInput) kindInput.value = params.get("kind") ?? "";
  }
  void apply();
}
