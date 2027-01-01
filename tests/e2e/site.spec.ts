// End-to-end checks for the Phase 1 pages. Every test fails on uncaught page errors and
// on console errors (three.js deprecation notices are warnings and are allowed).
import { expect, test, type Page } from "@playwright/test";

const TECH = "techniques/armbar-from-closed-guard/";

function watchErrors(page: Page, allow: RegExp[] = []): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (allow.some((re) => re.test(text))) return;
    errors.push(`console.error: ${text}`);
  });
  return errors;
}

async function waitPlate(page: Page, scope = "[data-plate]") {
  const plate = page.locator(scope).first();
  await plate.scrollIntoViewIfNeeded();
  await expect(plate).toHaveAttribute("data-state", "ready", { timeout: 45_000 });
  return plate;
}

test.describe("desktop", () => {
  test.skip(({ isMobile }) => isMobile, "desktop project only");

  test("home: hero plate loads, plays and leads to the technique", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("./");
    await expect(page).toHaveTitle(/BJJuke/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("See the move");
    const plate = await waitPlate(page);
    // the hero demonstrates the move on its own: playing progresses
    await expect(page.locator("[data-plate-count]")).not.toHaveText("0 / 6", { timeout: 15_000 });
    await expect(page.locator(".plate__poster-img")).toBeHidden();
    await expect(plate.locator("canvas")).toBeVisible();
    await page.getByRole("link", { name: /Armbar from Closed Guard/i }).first().click();
    await expect(page).toHaveURL(new RegExp(`${TECH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Armbar from Closed Guard");
    expect(errors).toEqual([]);
  });

  test("technique: metadata, 3D viewer, transport and captions", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(TECH);
    await expect(page).toHaveTitle("Armbar from Closed Guard — steps, 3D and safety | BJJuke");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /armbar from closed guard/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/techniques\/armbar-from-closed-guard\/$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\/armbar-from-closed-guard\.jpg$/);
    // honesty notes are on the page
    await expect(page.getByText("Not yet coach-reviewed").first()).toBeVisible();

    const plate = await waitPlate(page);
    await expect(plate).toHaveAttribute("data-mode", "main");
    await expect(page.locator(".plate__poster-img")).toBeHidden();
    const box = await plate.locator("canvas").boundingBox();
    expect(box!.width).toBeGreaterThan(300);
    expect(box!.height).toBeGreaterThan(250);
    // the plate is on screen at load without scrolling
    const top = await plate.evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeLessThan(80);

    // it plays on load (the clip is short, so it may already have reached the end by now)
    const count = page.locator("[data-plate-count]");
    await expect(count).not.toHaveText("0 / 6", { timeout: 10_000 });

    // scrub to frame 2 (scrubbing pauses), then play, pause and step frame by frame
    const play = page.locator("[data-plate-play]");
    await page.locator("[data-plate-scrub]").evaluate((el) => {
      (el as HTMLInputElement).value = "2";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(play).toHaveAttribute("data-playing", "false");
    await expect(count).toHaveText("2 / 6");
    await play.click();
    await expect(play).toHaveAttribute("data-playing", "true");
    await play.click();
    await expect(play).toHaveAttribute("data-playing", "false");
    await expect(page.locator("[data-play-label]")).toHaveText("Play");
    // the clock moved while it played, so step relative to where it paused
    const pausedAt = Number((await count.textContent())!.split(" ")[0]);
    expect(pausedAt).toBeGreaterThanOrEqual(2);
    expect(pausedAt).toBeLessThan(6);
    await page.locator("[data-plate-next]").click();
    await expect(count).toHaveText(`${pausedAt + 1} / 6`);
    await page.locator("[data-plate-prev]").click();
    await expect(count).toHaveText(`${pausedAt} / 6`);
    // scrub to the last keyframe
    await page.locator("[data-plate-scrub]").evaluate((el) => {
      (el as HTMLInputElement).value = "6";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(count).toHaveText("6 / 6");
    await expect(page.locator("[data-cap-title]")).toHaveText("Locked position — this is where the 3D ends");
    await expect(page.locator("[data-cap-text]")).toContainText("The next two steps are written only");
    // the step in the sheet below is marked as current
    await expect(page.locator('[data-step="3"]')).toHaveClass(/is-now/);

    // "Play in 3D" on a step jumps the plate there
    await page.locator('[data-step="1"] [data-step-jump]').click();
    await expect(page.locator("[data-cap-title]")).toHaveText("Control one arm and turn your hips");
    await expect(page.locator("[data-cap-text] .who--you, [data-cap-text] .who--partner").first()).toBeVisible();

    // speed, loop, mirror
    await page.locator("[data-plate-speed]").selectOption("0.25");
    await expect(page.locator("[data-plate-speed]")).toHaveValue("0.25");
    await page.locator("[data-plate-loop]").click();
    await expect(page.locator("[data-plate-loop]")).toHaveAttribute("aria-pressed", "true");
    await page.locator("[data-plate-mirror]").click();
    await expect(page.locator("[data-plate-mirror]")).toHaveAttribute("aria-pressed", "true");

    // camera presets
    const topCam = page.locator('[data-cam="top"]');
    await topCam.click();
    await expect(topCam).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-cam="directed"]')).toHaveAttribute("aria-pressed", "false");
    await page.locator('[data-cam="free"]').click();
    await expect(page.locator("[data-plate-hint]")).toBeVisible();
    await expect(plate.locator("canvas")).toHaveCSS("touch-action", "none");
    await page.locator('[data-cam="directed"]').click();
    await expect(page.locator("[data-plate-hint]")).toBeHidden();

    // theme toggle switches the environment and persists
    await page.locator("[data-theme-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const stored = await page.evaluate(() => localStorage.getItem("bjjuke.theme"));
    expect(stored).toBe("dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.locator("[data-theme-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    expect(errors).toEqual([]);
  });

  test("technique: next GrappleMap transition and back", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(TECH);
    const plate = await waitPlate(page);
    const nextBtn = page.locator("[data-show-next]").first();
    await expect(nextBtn).toContainText("Escape → triangle threat");
    await nextBtn.click();
    await expect(plate).toHaveAttribute("data-mode", "next");
    await expect(page.locator("[data-cap-next]")).toBeVisible();
    await expect(page.locator("[data-cap-title]", { hasText: /^1$/ })).toBeHidden();
    await expect(page.locator("[data-plate-count]")).toContainText("/ 3");
    await expect(page.locator("[data-cap-next]")).toContainText("your partner (top)");
    await page.locator("[data-back]").click();
    await expect(plate).toHaveAttribute("data-mode", "main");
    await expect(page.locator("[data-plate-count]")).toContainText("/ 6");
    expect(errors).toEqual([]);
  });

  test("technique: videos load only after a click, from youtube-nocookie", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(TECH);
    await expect(page.locator("iframe")).toHaveCount(0);
    const facades = page.locator("[data-youtube]");
    await expect(facades).toHaveCount(3);
    await expect(page.locator(".video__facade").first()).toContainText("Mauricio Gomes BJJ");
    await facades.first().click();
    const iframe = page.locator(".video__frame iframe");
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/ncWSVEKII9s?autoplay=1&rel=0");
    await expect(page.locator('a[href="https://www.youtube.com/watch?v=ncWSVEKII9s"]')).toBeVisible();
    // a facade button is replaced, the others stay closed
    await expect(page.locator("[data-youtube]")).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test("reduced motion: the plate loads ready but never autoplays", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(`http://127.0.0.1:4173/bjjuke/${TECH}`);
    const plate = page.locator("[data-plate]");
    await plate.scrollIntoViewIfNeeded();
    await expect(plate).toHaveAttribute("data-state", "ready", { timeout: 45_000 });
    await expect(page.locator("[data-play-label]")).toHaveText("Play");
    await page.waitForTimeout(1200);
    await expect(page.locator("[data-plate-count]")).toHaveText("0 / 6");
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test("no WebGL: still image and written steps instead of a broken viewer", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test shim
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (typeof type === "string" && /webgl/i.test(type)) return null;
        return orig.call(this, type, ...args);
      };
    });
    const page = await ctx.newPage();
    const errors = watchErrors(page, [/webgl/i]);
    await page.goto(`http://127.0.0.1:4173/bjjuke/${TECH}`);
    const plate = page.locator("[data-plate]");
    await expect(plate).toHaveAttribute("data-state", "fallback", { timeout: 30_000 });
    await expect(page.locator(".plate__fallback")).toBeVisible();
    await expect(page.locator("[data-plate-controls]")).toBeHidden();
    await expect(page.locator("[data-step-jump]").first()).toBeHidden();
    const poster = page.locator(".plate__poster-img");
    await expect(poster).toBeVisible();
    expect(await poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 500)).toBe(true);
    // the written steps and safety are still there
    await expect(page.locator("[data-step]")).toHaveCount(6);
    await expect(page.locator(".safety")).toBeVisible();
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test("text-only technique: no fake 3D, safety and steps render in full", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("techniques/omoplata/");
    await expect(page).toHaveTitle("Omoplata — steps, key details and safety | BJJuke");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Omoplata");
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-plate]")).toHaveCount(0);
    await expect(page.locator(".plate--textonly")).toBeVisible();
    await expect(page.locator(".plate--textonly")).toContainText("Text and video only");
    await expect(page.locator(".plate--textonly")).not.toContainText("Loading 3D");
    // safety heading names what it attacks, and token colours keep their word labels
    await expect(page.locator("#safety-title")).toContainText("Omoplata attacks");
    await expect(page.locator(".safety .injury-list li").first()).toBeVisible();
    await expect(page.locator(".safety .who").first()).toBeVisible();
    // every step is written, none claims a 3D frame
    await expect(page.locator("[data-step]")).toHaveCount(5);
    await expect(page.locator("[data-step-jump]")).toHaveCount(0);
    await expect(page.locator(".frame-static")).toHaveCount(0);
    await expect(page.getByText("There is no 3D plate for this technique yet")).toBeVisible();
    // pictures/videos still load only on demand
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.locator("[data-youtube]")).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test("library: search, filters, URL state and direct links", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("library/");
    await expect(page).toHaveTitle(/Technique library/);
    const rows = page.locator("[data-lib-row]");
    const total = await rows.count();
    expect(total).toBeGreaterThanOrEqual(29);
    await expect(page.locator("[data-library-count]")).toHaveText(`Showing all ${total} sheets`);

    // text search on the prebuilt index
    await page.locator("#lib-q").fill("triangle");
    await expect(page.locator("[data-library-count]")).toHaveText(`Showing 2 of ${total} sheets`);
    await expect(page.locator("[data-lib-row]:visible")).toHaveCount(2);
    await expect(page.locator("[data-lib-row]:visible").first()).toContainText("Arm Triangle Choke");
    await expect(page.locator("[data-lib-row]:visible").nth(1)).toContainText("Triangle Choke");
    await expect(page).toHaveURL(/q=triangle/);

    // clear search, filter by category
    await page.locator("#lib-q").fill("");
    await expect(page.locator("[data-library-count]")).toHaveText(`Showing all ${total} sheets`);
    await page.locator('select[name="category"]').selectOption("sweep");
    await expect(page.locator("[data-library-count]")).toHaveText(new RegExp(`Showing [1-9]\\d* of ${total} sheets`));
    const sweepCount = await page.locator("[data-lib-row]:visible").count();
    expect(sweepCount).toBeLessThan(total);
    expect(await page.locator("[data-lib-row]:visible .lib-row__meta").allTextContents()).toEqual(
      Array.from({ length: sweepCount }, () => expect.stringContaining("Sweep")),
    );

    // combine with gi and 3D filters, then add a category with no 3D and reset
    await page.locator('select[name="gi"]').selectOption("gi");
    await page.locator('input[name="threeD"]').check();
    // gi means "can train in gi" (gi or both); the three 3D sweeps are gi or both
    await expect(page.locator("[data-library-count]")).toHaveText(new RegExp(`Showing 3 of ${total} sheets`));
    const gi3d = await page.locator("[data-lib-row]:visible").allTextContents();
    for (const name of ["Pendulum Sweep", "Butterfly Sweep", "Hip Bump Sweep"]) {
      expect(gi3d.join(" ")).toContain(name);
    }
    // no escape sheet has real 3D yet, so this combination is empty
    await page.locator('select[name="category"]').selectOption("escape");
    await expect(page.locator("[data-library-empty]")).toBeVisible();
    await expect(page.locator("[data-library-count]")).toHaveText(`Showing 0 of ${total} sheets`);
    await page.getByRole("button", { name: /clear filters/i }).click();
    await expect(page.locator("[data-library-count]")).toHaveText(`Showing all ${total} sheets`);
    await expect(page.locator('select[name="category"]')).toHaveValue("");

    // direct URL with query pre-fills and filters; 3D-only filter finds the armbar
    await page.goto("library/?q=kimura");
    await expect(page.locator("#lib-q")).toHaveValue("kimura");
    await expect(page.locator("[data-lib-row]:visible")).toHaveCount(1);
    await expect(page.locator("[data-lib-row]:visible")).toContainText("Kimura");
    await page.goto("library/?threeD=1");
    await expect(page.locator('input[name="threeD"]')).toBeChecked();
    await expect(page.locator("[data-library-count]")).toHaveText(new RegExp(`Showing 11 of ${total} sheets`));
    await expect(page.locator("[data-lib-row]:visible")).toHaveCount(11);
    const threeDNames = await page.locator("[data-lib-row]:visible .lib-row__name").allTextContents();
    expect(threeDNames).toContain("Armbar from Closed Guard");
    expect(threeDNames).toContain("Triangle Choke");
    expect(threeDNames).toContain("Double Leg Takedown");
    expect(errors).toEqual([]);
  });

  test("start here: intro, safety and working roadmap links", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("start-here/");
    await expect(page).toHaveTitle(/Start here/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Start here");
    await expect(page.locator(".safety")).toBeVisible();
    await expect(page.locator("#tap-title")).toContainText("tap early");
    await expect(page.getByRole("link", { name: "Technique library" }).first()).toBeVisible();
    const roadmapTargets = await page.locator('.doc a[href*="/techniques/"]').evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute("href")))]);
    expect(roadmapTargets).toHaveLength(20);
    await page.locator('a[href*="/techniques/triangle-choke/"]').first().click();
    await expect(page).toHaveURL(/techniques\/triangle-choke\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Triangle Choke");
    // header nav is present and works
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Library" }).click();
    await expect(page).toHaveURL(/library\/$/);
    expect(errors).toEqual([]);
  });
});

test.describe("phone", () => {
  test.skip(({ isMobile }) => !isMobile, "phone project only");

  test("technique: viewer on top, no sideways scroll, thumb-sized controls", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(TECH);
    const plate = await waitPlate(page);
    const viewport = page.viewportSize()!;
    expect(viewport.width).toBeLessThan(500);
    // no horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    // heading and the stage both start inside the first screen (watch first, read right below)
    const stage = await plate.locator("[data-plate-stage]").boundingBox();
    const controls = await plate.locator("[data-plate-controls]").boundingBox();
    expect(stage!.y).toBeLessThan(viewport.height * 0.8);
    expect(controls!.y).toBeLessThan(viewport.height);
    const canvas = await plate.locator("canvas").boundingBox();
    expect(canvas!.width).toBeGreaterThan(viewport.width * 0.85);
    await expect(page.locator(".plate__legend")).toBeVisible();

    // every visible control in the plate is at least 44px tall (or wide, for the slider thumb area)
    const small = await page.evaluate(() => {
      const bad: string[] = [];
      const root = document.querySelector("[data-plate]")!;
      for (const el of root.querySelectorAll<HTMLElement>("button, select, input, a")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none") continue;
        if (r.height < 43.5 || (el.tagName === "BUTTON" && r.width < 43.5)) bad.push(`${el.tagName}.${el.className}: ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
      return bad;
    });
    expect(small).toEqual([]);

    // step buttons below the plate also clear 44px and jump back up to the plate
    await page.locator('[data-step="2"] [data-step-jump]').scrollIntoViewIfNeeded();
    const h = await page.locator('[data-step="2"] [data-step-jump]').evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThanOrEqual(43.5);
    await page.locator('[data-step="2"] [data-step-jump]').click();
    await expect(page.locator("[data-cap-title]")).toHaveText("Leg over the head, knees together");
    await page.waitForTimeout(900);
    const plateTop = await plate.evaluate((el) => el.getBoundingClientRect().top);
    expect(plateTop).toBeLessThan(40); // scrolled the viewer back into view
    expect(errors).toEqual([]);
  });

  test("home: nothing overflows on a phone", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("./");
    await waitPlate(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // header stays on one row with both nav links and the theme toggle reachable
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Start here" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Library" })).toBeVisible();
    const themeBox = await page.locator("[data-theme-toggle]").boundingBox();
    expect(themeBox!.x + themeBox!.width).toBeLessThanOrEqual(390);
    expect(themeBox!.height).toBeGreaterThanOrEqual(43.5);
    expect(errors).toEqual([]);
  });

  for (const path of ["library/", "start-here/", "techniques/omoplata/"]) {
    test(`phone: ${path} fits and keeps controls tappable`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (path === "library/") {
        const total = await page.locator("[data-lib-row]").count();
        await expect(page.locator("[data-lib-row]:visible")).toHaveCount(total);
        await page.locator("#lib-q").fill("sweep");
        await expect(page.locator("[data-library-count]")).toHaveText(new RegExp(`Showing [1-9]\\d* of ${total} sheets`));
        const small = await page.evaluate(() => {
          const bad: string[] = [];
          for (const el of document.querySelectorAll<HTMLElement>(".libfilters select, .libfilters label.filt--check, .libfilters button, .searchform input, .searchform button")) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.height < 43.5) bad.push(`${el.tagName}.${el.className}: ${Math.round(r.height)}`);
          }
          return bad;
        });
        expect(small).toEqual([]);
      }
      if (path === "techniques/omoplata/") {
        await expect(page.locator(".plate--textonly")).toBeVisible();
        await expect(page.locator(".safety")).toBeVisible();
        const small = await page.evaluate(() => {
          const bad: string[] = [];
          for (const el of document.querySelectorAll<HTMLElement>(".plate button, .plate a, .video__facade")) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.height < 43.5) bad.push(`${el.tagName}.${el.className}: ${Math.round(r.height)}`);
          }
          return bad;
        });
        expect(small).toEqual([]);
      }
      if (path === "start-here/") {
        await expect(page.locator(".safety")).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }
});
