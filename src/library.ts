// Library page: filters + search over the prebuilt index. Rows are server-rendered, so
// with JS or the index unavailable the full list still shows; JS only hides non-matches.
import { filterIndex, type SearchItem } from "./lib/search.ts";

const form = document.querySelector<HTMLFormElement>("[data-library-form]");
const qInput = document.querySelector<HTMLInputElement>("[data-library-q]");
const countEl = document.querySelector<HTMLElement>("[data-library-count]");
const emptyEl = document.querySelector<HTMLElement>("[data-library-empty]");
const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-lib-row]"));

if (form && qInput) {
  const field = <T extends HTMLInputElement | HTMLSelectElement>(name: string) =>
    form.elements.namedItem(name) as T | null;

  let itemsPromise: Promise<SearchItem[]> | null = null;
  const loadItems = () => {
    if (!itemsPromise) {
      const url = form.dataset.indexUrl ?? "data/search-index.json";
      itemsPromise = fetch(url).then((r) => {
        if (!r.ok) throw new Error(`search index: ${r.status}`);
        return r.json() as Promise<SearchItem[]>;
      });
    }
    return itemsPromise;
  };

  const readFilters = () => ({
    q: qInput.value.trim(),
    category: field<HTMLSelectElement>("category")?.value ?? "",
    position: field<HTMLSelectElement>("position")?.value ?? "",
    gi: field<HTMLSelectElement>("gi")?.value ?? "",
    level: field<HTMLSelectElement>("level")?.value ?? "",
    threeD: field<HTMLInputElement>("threeD")?.checked ?? false,
  });

  const syncUrl = () => {
    const f = readFilters();
    const params = new URLSearchParams();
    if (f.q) params.set("q", f.q);
    if (f.category) params.set("category", f.category);
    if (f.position) params.set("position", f.position);
    if (f.gi) params.set("gi", f.gi);
    if (f.level) params.set("level", f.level);
    if (f.threeD) params.set("threeD", "1");
    const qs = params.toString();
    history.replaceState(null, "", `${location.pathname}${qs ? `?${qs}` : ""}`);
  };

  let request = 0;
  const apply = async () => {
    syncUrl();
    const ticket = ++request;
    let items: SearchItem[];
    try {
      items = await loadItems();
    } catch {
      if (ticket === request && countEl) countEl.textContent = `Search is unavailable right now — showing all ${rows.length} sheets`;
      return;
    }
    if (ticket !== request) return;
    const visible = new Set(filterIndex(items, readFilters()).map((it) => it.slug));
    let shown = 0;
    for (const row of rows) {
      const show = visible.has(row.dataset.libRow ?? "");
      row.hidden = !show;
      if (show) shown++;
    }
    if (countEl) {
      countEl.textContent = shown === rows.length ? `Showing all ${rows.length} sheets` : `Showing ${shown} of ${rows.length} sheets`;
    }
    if (emptyEl) emptyEl.hidden = shown !== 0;
  };

  qInput.addEventListener("input", () => void apply());
  form.addEventListener("change", () => void apply());
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    void apply();
  });
  form.addEventListener("reset", () => {
    // Let the browser's native reset finish (calling form.reset() here is a no-op while the event fires), then re-filter.
    setTimeout(() => void apply(), 0);
  });

  // Prefill from a shared or submitted URL (?q=triangle&gi=both...).
  const params = new URLSearchParams(location.search);
  const keys = ["q", "category", "position", "gi", "level", "threeD"];
  if (keys.some((k) => params.has(k))) {
    qInput.value = params.get("q") ?? "";
    for (const name of ["category", "position", "gi", "level"]) {
      const el = field<HTMLSelectElement>(name);
      if (el) el.value = params.get(name) ?? "";
    }
    const threeD = field<HTMLInputElement>("threeD");
    if (threeD) threeD.checked = params.get("threeD") === "1";
    void apply();
  }
}
