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
    expect(errors).toEqual([]);
  });
});
