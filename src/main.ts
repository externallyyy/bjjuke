// Shared chrome for every page: theme toggle. The initial theme is set by a tiny inline
// script in <head> so the page never flashes the wrong colours.
const root = document.documentElement;
const toggles = document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]");

function currentTheme(): "light" | "dark" {
  return root.dataset.theme === "dark" ? "dark" : "light";
}

function paint(theme: "light" | "dark") {
  root.dataset.theme = theme;
  for (const b of toggles) b.setAttribute("aria-pressed", String(theme === "dark"));
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#0a1022" : "#0f1930";
}

paint(currentTheme());

for (const button of toggles) {
  button.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    paint(next);
    try {
      localStorage.setItem("bjjuke.theme", next);
    } catch {
      // Private mode: the choice just doesn't persist.
    }
    window.dispatchEvent(new CustomEvent("bjjuke:theme", { detail: next }));
  });
}
