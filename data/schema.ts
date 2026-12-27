// Schema for one technique record in data/techniques/. Adding a technique = adding one file
// that passes this schema. See docs/SPEC.md §5 and AGENTS.md ground rules.
import { z } from "zod";

export const BELTS = ["white", "blue", "purple", "brown", "black"] as const;
export const CATEGORIES = [
  "submission",
  "sweep",
  "pass",
  "escape",
  "takedown",
  "guard",
  "position",
  "concept",
] as const;

/** Text may carry `{you}` and `{partner}` tokens; the site renders them as colour-marked, word-labelled spans. */
export const textSchema = z.string().min(1).max(1200);

export const stepSchema = z.object({
  /** Keyframe in the mapped 3D transition, or null when the step is not in the motion data. */
  frame: z.number().int().min(0).nullable(),
  title: z.string().min(2).max(120),
  text: textSchema,
});

export const safetySchema = z.object({
  attacks: z.string().min(10),
  canInjure: z.array(z.string().min(2)).min(1),
  tap: z.string().min(10),
  release: z.string().min(10),
});

export const videoSchema = z.object({
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "YouTube video id must be 11 URL-safe characters"),
  title: z.string().min(1),
  channel: z.string().min(1),
  focus: z.string().min(2).max(40),
  note: z.string().min(1).max(300),
  /** Date the oEmbed title and channel were checked. */
  checked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD"),
});

export const techniqueSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lowercase words joined by hyphens"),
    title: z.string().min(3).max(90),
    summary: z.string().min(40).max(200),
    category: z.enum(CATEGORIES),
    categoryLabel: z.string().min(2),
    startingPosition: z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(2) }),
    gi: z.enum(["gi", "nogi", "both"]),
    level: z.object({ belt: z.enum(BELTS), label: z.string().min(2) }),
    reviewed: z.boolean(),
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD"),
    attack: z
      .object({ name: z.string().min(2), targets: z.array(z.string().min(2)).min(1), mechanism: z.string().min(3) })
      .optional(),
    safety: safetySchema.optional(),
    steps: z.array(stepSchema).min(3),
    keyDetails: z.array(z.object({ title: z.string().min(2), text: textSchema })).min(1),
    mistakes: z.array(z.object({ mistake: z.string().min(3), fix: textSchema })).min(1),
    defences: z.array(z.object({ title: z.string().min(2), text: textSchema })).min(1),
    related: z.array(z.object({ name: z.string().min(2), slug: z.string().regex(/^[a-z0-9-]+$/), note: z.string().min(3) })),
    videos: z.array(videoSchema).min(1).max(3),
    credits: z.object({ motion: z.string().min(1), viewer: z.string().min(1) }),
  })
  .superRefine((t, ctx) => {
    // Safety first: a submission must say what it attacks and what it can injure.
    if (t.category === "submission") {
      if (!t.attack) ctx.addIssue({ code: "custom", path: ["attack"], message: "submissions need an attack description" });
      if (!t.safety) ctx.addIssue({ code: "custom", path: ["safety"], message: "submissions need a safety note" });
    }
    const firstFrames = t.steps.filter((s) => s.frame !== null).map((s) => s.frame as number);
    if (firstFrames.length && firstFrames[0] !== 0) {
      ctx.addIssue({ code: "custom", path: ["steps"], message: "the first 3D-synced step must sit on frame 0" });
    }
    if (firstFrames.some((f, i) => i > 0 && f <= firstFrames[i - 1])) {
      ctx.addIssue({ code: "custom", path: ["steps"], message: "step frames must increase" });
    }
  });

export type Technique = z.infer<typeof techniqueSchema>;
export type TechniqueStep = z.infer<typeof stepSchema>;
export type Video = z.infer<typeof videoSchema>;
