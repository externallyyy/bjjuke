// The 3D plate: lazy-loads three.js + the per-technique JSON only when a plate nears the
// viewport, wires the transport to the vendored bjj3d Viewer, and keeps the live caption
// in step with playback. Everything here is optional-safe so the home plate (no steps,
// no "next" transitions) uses the same controller.
import { keyframeAt, renderText, stepIndexAt } from "./lib/text.ts";
import type { Viewer, CameraMode } from "@bjj3d/three";

/** Amber = you, cobalt = your partner (docs/SPEC.md §7). */
const AMBER = "#F2A900";
const COBALT = "#2B59C3";

type ClipPoses = Parameters<Viewer["show"]>[0]["poses"];
type ClipKind = Parameters<Viewer["show"]>[0]["kind"];
type Decode = (encoded: string) => ClipPoses[number];

interface ClipData {
  substeps: number;
  last: number;
  frames: number;
  poses: string[];
}

export interface Frame3d extends ClipData {
  id: string;
  source: {
    dataset: string;
    license: string;
    line: number;
    transition: string;
    from: string | null;
    to: string | null;
    segments?: { line: number; transition: string; from: string | null; to: string | null }[];
  };
  end?: { line: number; to: string | null };
  coverage: "setup" | "full" | "partial";
  checked: string;
  you: 0 | 1;
  kind: string | null;
  next: (ClipData & { line: number; name: string; from: string | null; to: string | null; mover: string | null; kind: string | null })[];
}

interface StepInfo {
  frame: number | null;
  title: string;
  text: string;
}

type SemCamera = "directed" | "free" | "side" | "top" | "you" | "partner";

function theme(): "light" | "dark" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function initPlate(root: HTMLElement): void {
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel);
  const canvasEl = q<HTMLCanvasElement>("[data-plate-canvas]");
  const src = root.dataset.src;
  if (!canvasEl || !src) return;
  const canvas = canvasEl;
  const srcUrl = src;

  const stage = q<HTMLElement>("[data-plate-stage]");
  const controls = q<HTMLElement>("[data-plate-controls]");
  const playBtn = q<HTMLButtonElement>("[data-plate-play]");
  const playLabel = q<HTMLElement>("[data-play-label]");
  const prevBtn = q<HTMLButtonElement>("[data-plate-prev]");
  const nextBtn = q<HTMLButtonElement>("[data-plate-next]");
  const scrub = q<HTMLInputElement>("[data-plate-scrub]");
  const count = q<HTMLElement>("[data-plate-count]");
  const speedSel = q<HTMLSelectElement>("[data-plate-speed]");
  const loopBtn = q<HTMLButtonElement>("[data-plate-loop]");
  const mirrorBtn = q<HTMLButtonElement>("[data-plate-mirror]");
  const hint = q<HTMLElement>("[data-plate-hint]");
  const status = q<HTMLElement>("[data-plate-status]");
  const capNum = q<HTMLElement>("[data-cap-num]");
  const capTitle = q<HTMLElement>("[data-cap-title]");
  const capText = q<HTMLElement>("[data-cap-text]");
  const nextTitle = q<HTMLElement>("[data-next-title]");
  const nextMeta = q<HTMLElement>("[data-next-meta]");
  const camButtons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cam]"));
  // Step buttons live in the reading sheet below, outside the plate root.
  const jumpButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-step-jump]"));
  const showNextButtons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-show-next]"));
  const backBtn = q<HTMLButtonElement>("[data-back]");

  const steps: StepInfo[] = JSON.parse(q<HTMLScriptElement>("[data-plate-steps]")?.textContent ?? "[]");
  const you: 0 | 1 = root.dataset.you === "0" ? 0 : 1;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let viewer: Viewer | null = null;
  let data: Frame3d | null = null;
  let decode: Decode | null = null;
  let ready: Promise<void> | null = null;
  let disposed = false;
  let mode: "main" | "next" = "main";
  let nextIndex = 0;
  let scrubbing = false;
  let lastStep = -2;
  let lastPlaying: boolean | null = null;
  let speed = speedSel ? Number(speedSel.value) || 1 : 1;
  let loopOn = loopBtn?.getAttribute("aria-pressed") === "true";
  let mirrorOn = mirrorBtn?.getAttribute("aria-pressed") === "true";
  let wantedPlay = false;
  let wantedCam: SemCamera = "directed";
  let lastAnnounced = "";

  const camMap = (sem: SemCamera): CameraMode => {
    if (sem === "you") return you === 0 ? "eyes0" : "eyes1";
    if (sem === "partner") return you === 0 ? "eyes1" : "eyes0";
    return sem;
  };

  function setState(state: "loading" | "ready" | "fallback") {
    root.dataset.state = state;
    if (stage) stage.setAttribute("aria-busy", String(state === "loading"));
  }
  setState("loading");

  function announce(text: string) {
    if (!status || text === lastAnnounced) return;
    lastAnnounced = text;
    status.textContent = text;
  }

  function setCameraUi(sem: SemCamera) {
    wantedCam = sem;
    for (const b of camButtons) b.setAttribute("aria-pressed", String(b.dataset.cam === sem));
    if (hint) hint.hidden = sem !== "free";
    // Drag rotates only in drag mode; otherwise vertical swipes keep scrolling the page.
    canvas.style.touchAction = sem === "free" ? "none" : "pan-y";
  }

  function setPlayUi(playing: boolean) {
    if (!playBtn) return;
    playBtn.dataset.playing = String(playing);
    if (playLabel) playLabel.textContent = playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-label", playing ? "Pause the 3D animation" : "Play the 3D animation");
  }
  setPlayUi(false);

  function clipFor(which: "main" | "next") {
    if (!data) return null;
    if (which === "main") return { ...data, kind: data.kind };
    return data.next[nextIndex] ?? null;
  }

  function paintNextCaption() {
    const clip = data?.next[nextIndex];
    if (!clip) return;
    if (nextTitle) nextTitle.textContent = `${clip.name.charAt(0).toUpperCase()}${clip.name.slice(1)} → ${clip.to ?? "next position"}`;
    if (nextMeta) {
      const you = data?.you ?? 1;
      const moverIsYou = (clip.mover === "top" && you === 0) || (clip.mover === "bottom" && you === 1);
      const mover = clip.mover ? `${moverIsYou ? "you" : "your partner"} (${clip.mover})` : "the moving player";
      nextMeta.textContent = `GrappleMap line ${clip.line} · moved by ${mover} · ${clip.last + 1} keyframes`;
    }
  }

  function sync(t: number, force = false) {
    if (!data) return;
    const clip = clipFor(mode);
    if (!clip) return;
    const k = keyframeAt(t, clip.last);
    if (scrub) {
      if (!scrubbing || force) scrub.value = String(t);
      scrub.setAttribute("aria-valuetext", `Keyframe ${k} of ${clip.last}`);
    }
    if (count) {
      count.textContent = `${k} / ${clip.last}`;
      count.setAttribute("aria-label", `Keyframe ${k} of ${clip.last}`);
    }
    if (viewer) {
      const playing = viewer.playing;
      if (playing !== lastPlaying) {
        lastPlaying = playing;
        setPlayUi(playing);
      }
    }
    if (mode === "main" && steps.length) {
      const idx = stepIndexAt(steps, t);
      if (idx !== lastStep) {
        lastStep = idx;
        const step = steps[idx];
        if (capNum) capNum.textContent = String(idx + 1);
        if (capTitle) capTitle.textContent = step.title;
        if (capText) capText.innerHTML = renderText(step.text);
        // The steps live in the reading sheet below the plate, outside the plate root.
        for (const li of document.querySelectorAll<HTMLElement>("[data-step]")) {
          const on = Number(li.dataset.step) === idx;
          li.classList.toggle("is-now", on);
          if (on) li.setAttribute("aria-current", "step");
          else li.removeAttribute("aria-current");
        }
      }
    }
  }

  async function showClip(which: "main" | "next", autoplay: boolean) {
    if (!viewer || !data || !decode) return;
    const clip = clipFor(which);
    if (!clip) return;
    mode = which;
    root.dataset.mode = which;
    viewer.loop = loopOn;
    viewer.speed = speed;
    viewer.mirrored = mirrorOn;
    const poses = (clip.poses as string[]).map((p) => decode!(p));
    viewer.show({ poses, substeps: clip.substeps, kind: which === "main" ? ((clip.kind ?? null) as ClipKind) : null, chain: false });
    const target = camMap(wantedCam);
    if (viewer.cameraMode !== target) viewer.setCamera(target);
    setCameraUi(wantedCam);
    viewer.playing = autoplay && !reduced.matches;
    if (scrub) {
      scrub.min = "0";
      scrub.max = String(clip.last);
      scrub.step = "0.01";
    }
    lastStep = -2;
    lastPlaying = null;
    if (which === "next") paintNextCaption();
    sync(0, true);
  }

  function fallback(reason: unknown) {
    if (disposed) return;
    setState("fallback");
    if (controls) controls.hidden = true;
    for (const b of jumpButtons) b.hidden = true;
    announce("The 3D viewer is not available here. A still image and the written steps are below.");
    if (location.hash === "#debug-3d") console.warn("3D viewer unavailable:", reason);
  }

  function boot(): Promise<void> {
    setState("loading");
    announce("Loading the 3D viewer.");
    return (async () => {
      try {
        if (!webglAvailable()) throw new Error("WebGL is not available in this browser");
        const [threeMod, gmMod, response] = await Promise.all([
          import("@bjj3d/three"),
          import("@bjj3d/grapplemap"),
          fetch(srcUrl),
        ]);
        if (!response.ok) throw new Error(`3D data request failed (${response.status})`);
        const json = (await response.json()) as Frame3d;
        if (disposed) return;
        data = json;
        decode = gmMod.decodePose as Decode;
        const ViewerCtor = threeMod.Viewer;
        // GrappleMap's mover is player 0 (top) or 1 (bottom). "You" sits in the mover's seat,
        // so amber always marks the person learning the move (docs/SPEC.md §7).
        const colors: readonly [string, string] = data.you === 0 ? [AMBER, COBALT] : [COBALT, AMBER];
        viewer = new ViewerCtor(canvas, { colors, preserveDrawingBuffer: false });
        viewer.setEnvironment("studio", theme());
        viewer.impactEffect = !reduced.matches;
        viewer.onFrame = (f) => sync(f.time);
        viewer.onGrab = () => {
          if (!viewer) return;
          viewer.setCamera("free");
          setCameraUi("free");
        };
        viewer.loop = loopOn;
        viewer.speed = speed;
        await showClip("main", !reduced.matches || wantedPlay);
        wantedPlay = false;
        setState("ready");
        announce("3D viewer ready.");
      } catch (err) {
        fallback(err);
      }
    })();
  }

  function ensure(): Promise<void> {
    if (!ready) ready = boot();
    return ready;
  }

  // --- transport

  playBtn?.addEventListener("click", () => {
    if (root.dataset.state === "fallback") return;
    if (!viewer) {
      wantedPlay = true;
      void ensure();
      return;
    }
    if (viewer.playing) {
      viewer.playing = false;
    } else {
      if (viewer.time >= viewer.last - 0.02) viewer.time = 0;
      viewer.playing = true;
    }
    lastPlaying = null;
    sync(viewer.time, true);
  });

  const stepBy = (dir: number) => {
    if (root.dataset.state === "fallback") return;
    if (!viewer) {
      void ensure();
      return;
    }
    viewer.playing = false;
    // Step relative to the keyframe number the counter shows, even mid-frame.
    const cur = keyframeAt(viewer.time, viewer.last);
    const k = Math.min(viewer.last, Math.max(0, cur + dir));
    viewer.time = k;
    viewer.invalidate();
    lastPlaying = null;
    sync(k, true);
  };
  prevBtn?.addEventListener("click", () => stepBy(-1));
  nextBtn?.addEventListener("click", () => stepBy(1));

  scrub?.addEventListener("pointerdown", () => {
    scrubbing = true;
  });
  scrub?.addEventListener("pointerup", () => {
    scrubbing = false;
  });
  scrub?.addEventListener("pointercancel", () => {
    scrubbing = false;
  });
  scrub?.addEventListener("input", () => {
    if (root.dataset.state === "fallback") return;
    if (!viewer) {
      void ensure();
      return;
    }
    viewer.playing = false;
    viewer.time = Number(scrub.value);
    viewer.invalidate();
    lastPlaying = null;
    sync(viewer.time, false);
  });
  scrub?.addEventListener("change", () => {
    scrubbing = false;
  });

  speedSel?.addEventListener("change", () => {
    speed = Number(speedSel.value) || 1;
    if (viewer) viewer.speed = speed;
  });

  loopBtn?.addEventListener("click", () => {
    loopOn = loopBtn.getAttribute("aria-pressed") !== "true";
    loopBtn.setAttribute("aria-pressed", String(loopOn));
    if (viewer) viewer.loop = loopOn;
  });

  mirrorBtn?.addEventListener("click", () => {
    mirrorOn = mirrorBtn.getAttribute("aria-pressed") !== "true";
    mirrorBtn.setAttribute("aria-pressed", String(mirrorOn));
    if (viewer) viewer.setMirrored(mirrorOn);
  });

  for (const b of camButtons) {
    b.addEventListener("click", () => {
      const sem = (b.dataset.cam ?? "directed") as SemCamera;
      setCameraUi(sem);
      if (viewer) viewer.setCamera(camMap(sem));
    });
  }

  for (const b of jumpButtons) {
    b.addEventListener("click", async () => {
      if (root.dataset.state === "fallback") return;
      await ensure();
      if (!viewer || !data) return;
      const frame = Math.min(data.last, Math.max(0, Number(b.dataset.frame ?? 0)));
      if (mode !== "main") {
        await showClip("main", false);
        if (!viewer) return;
      }
      viewer.playing = false;
      viewer.time = frame;
      viewer.invalidate();
      viewer.playing = !reduced.matches && frame < data.last;
      lastPlaying = null;
      sync(frame, true);
      if (window.matchMedia("(max-width: 959px)").matches) {
        root.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
      }
    });
  }

  for (const b of showNextButtons) {
    b.addEventListener("click", async () => {
      nextIndex = Number(b.dataset.showNext ?? 0) || 0;
      await ensure();
      if (!viewer) return;
      await showClip("next", !reduced.matches);
    });
  }
  backBtn?.addEventListener("click", async () => {
    if (!viewer) return;
    await showClip("main", false);
  });

  const onTheme = (event: Event) => {
    const next = (event as CustomEvent<string>).detail === "dark" ? "dark" : "light";
    viewer?.setEnvironment("studio", next);
  };
  window.addEventListener("bjjuke:theme", onTheme);

  const onReducedChange = () => {
    if (!viewer) return;
    viewer.impactEffect = !reduced.matches;
    if (reduced.matches && viewer.playing) viewer.playing = false;
  };
  reduced.addEventListener("change", onReducedChange);

  const onPageHide = () => {
    if (viewer) {
      disposed = true;
      viewer.dispose();
      viewer = null;
    }
    window.removeEventListener("bjjuke:theme", onTheme);
    window.removeEventListener("pagehide", onPageHide);
  };
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          void ensure();
        }
      },
      { rootMargin: "320px 0px" },
    );
    io.observe(root);
  } else {
    void ensure();
  }
}

export function initPlates(): void {
  for (const el of document.querySelectorAll<HTMLElement>("[data-plate]")) initPlate(el);
}
