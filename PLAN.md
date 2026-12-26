# BJJ site: plan and setup

## The plan

| Phase | What gets built | Check before moving on |
|---|---|---|
| 0 | Project memory files and a 3D test using GrappleMap and bjj3d | Armbar, triangle, a sweep and a pass look understandable |
| 1 | Design system and one complete technique page, published | The live link works on your phone |
| 2 | 20 fundamentals, introduction, searchable library | You can find and follow a technique |
| 3 | Full catalog, guards, positions, position map | No fake or mismatched animations |
| 4 | Exercises, watch/read/listen, glossary, quiz, progress | All links pass the checker |
| 5 | Polish, accessibility, speed, final publish | The definition of done in PROMPT.md |

## What I improved in your request

- **Real 3D data.** An AI animating two tangled bodies from nothing tends to produce nonsense. The prompt uses GrappleMap (public domain) and tests the bjj3d viewer before relying on it. I read about both but haven't run either.
- **"All techniques" became a checklist** with honest status for each, because no list is ever complete.
- **Guards against invented content**, especially made-up YouTube links.
- **Safety and accuracy:** submission warnings, rules taken from official rulebooks and a "not yet coach-reviewed" label.
- **A specific design idea:** amber is you, cobalt is your partner, everywhere.
- **Publishing early**, and handoff files so any model can continue.

## Limits to expect

- GrappleMap is **no-gi only**, so spider, lasso, lapel guards and most collar chokes will probably have video and text but no 3D.
- The figures are mannequins, not lifelike people.
- Have a brown or black belt check the technique pages before you treat them as instruction.

## Setup

1. Install Git, Node.js, pnpm, GitHub CLI and OpenCode (`npm install -g opencode-ai`).
2. Run `gh auth login`.
3. Make an empty folder, for example `bjj-site`, and put `PROMPT.md` in it.
4. Run `opencode` in that folder, connect your model providers with `/connect`, and pick your best model with `/models`.
5. Set up automatic switching (below).
6. Type: `Read PROMPT.md and follow it.`

## Automatic model switching

A community plugin can move to your next model when one hits a rate limit or quota: [opencode-model-fallback](https://github.com/Smart-Coders-HQ/opencode-model-fallback). It is a small third-party project and plugins run code on your computer, so look it over first.

Add to `~/.config/opencode/opencode.jsonc`:

```json
{
  "plugin": ["@smart-coders-hq/opencode-model-fallback"]
}
```

Create `bjj-site/.opencode/model-fallback.json`. Run `opencode models` and replace the placeholders with real IDs, best first:

```json
{
  "enabled": true,
  "defaults": {
    "fallbackOn": ["rate_limit", "quota_exceeded", "5xx", "timeout", "overloaded"],
    "cooldownMs": 300000,
    "retryOriginalAfterMs": 900000,
    "maxFallbackDepth": 3
  },
  "agents": {
    "*": {
      "fallbackModels": [
        "PROVIDER/SECOND-BEST-MODEL",
        "PROVIDER/THIRD-BEST-MODEL",
        "PROVIDER/BACKUP-MODEL"
      ]
    }
  },
  "logging": true
}
```

Use models from more than one provider, so one account running out doesn't stop everything.

**If it doesn't switch:** choose another model with `/models` and type:

`Follow the resume procedure in AGENTS.md and continue.`

If `AGENTS.md` doesn't exist yet, type `Read PROMPT.md and follow it.` instead.

## Tips while it builds

- After Phase 1, open the site on your phone and say what you dislike. Changing the design is cheapest then.
- Ask for one phase at a time if your quota is small: `Do Phase 2 only, then stop.`
