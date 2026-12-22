# A Five Focus: design system (Stage 1 spec)

Status: specification only. Nothing here is applied to the live CSS yet. Stage 2 applies it.

## Product truth (Impeccable-style PRODUCT block)

- Platform: website, no build step, no backend. Data in `localStorage` (`studyPlanner.v1`).
- User: a medical student in semester seven. Daily use on a phone, often at night.
- Purpose: track lectures, exams and progress. STREAK makes finishing work feel like a comic beat.
- Two modes, per surface:
  - **Persuade / Experience** (cover, World of STREAK): the artwork leads.
  - **Operate** (lectures, missions, exams, timer): scanability and speed lead. Comic styling must never slow reading.
- Not in scope: planners, calendars, invented stats, fake testimonials.

## Character rules (fixed)

Change how STREAK is drawn, never what he looks like.
Mask, costume, colours, proportions and the lightning-S mark stay as supplied. Light/fair skin. No cape, scarf or loose fabric.
Reference set: `assets/world/streak-v2/` (primary, flatter navy look) and `assets/world/{scenes,streak}/` (first set).
No redrawing, no text-editing of supplied art.

## Colour

Brand identity is red and blue. Green is for success states only.

| Token | Value | Use |
| --- | --- | --- |
| `--night-0` | `#070b1f` | page background |
| `--night-1` | `#0d1433` | panels |
| `--night-2` | `#16214a` | raised panels |
| `--streak-blue` | `#2456a8` | primary action, STREAK suit |
| `--streak-red` | `#d2342b` | emphasis, urgent, the S sash |
| `--cyan` | `#35d6ff` | focus ring, highlights |
| `--violet` | `#7a4dff` | world backdrop, secondary |
| `--magenta` | `#ff3d9a` | impact accents, halftone |
| `--sun` | `#ffd23f` | rare accent (SFX lettering) |
| `--ok` | `#2fbf71` | success only |
| `--text` | `#f3f5ff` | body on dark |
| `--text-2` | `#aab3d6` | secondary (checked for AA on `--night-1`) |

Remove the cream/paper look. No sepia, no retro halftone-on-yellow. Contrast: body text 4.5:1 minimum, verified with a script before shipping, not by eye.

## Type

- Display (headings, SFX, bubbles): Bangers (OFL). Komika Axis is the closer match but is not freely licensed, so Bangers is the default; swap only if the owner supplies a licence.
- Content: Inter, 16px minimum on mobile. Academic text never uses the display face.
- Arabic UI strings, if added, need their own font check. Not verified yet.

## Motion (rules taken from Emil Kowalski's animation skills, as read)

Gate first: does it animate at all?

| How often the user sees it | Decision |
| --- | --- |
| Tens of times a day (tick a lecture, switch tab) | very short or none |
| Occasional (open exam form, finish a mission) | standard motion |
| Rare (stage evolution, first-run) | this is where the comic beats live |

Rules:
- Animate `transform` and `opacity` only. `clip-path` is allowed for reveals.
- Entrances use ease-out. Never `ease-in`. Never `scale(0)`: start at 0.92–0.97 with opacity 0.
- Curves: `--ease-out: cubic-bezier(.23,1,.32,1)`, `--ease-in-out: cubic-bezier(.77,0,.175,1)`.
- UI durations stay under 300 ms. Press feedback 100–160 ms (`scale(.97)` on `:active`).
- Use CSS transitions for anything that can be interrupted (toggles, toasts). Keyframes restart from zero.
- Reduced motion: remove movement, keep the end state. Ships with each animation, not after.
- Hover effects only under `@media (hover: hover)`.

Comic-specific additions (mine, not from the skills):
- Character art animates by pose swap on twos (about 12 fps, `steps()`), with ink boil on the outline.
- Impact frames (flash, shake, SFX word) last under 400 ms and never cover academic text.

## Layout and copy (rules taken from Taste Skill and Impeccable, as read)

- One dominant subject per screen. On the cover it is STREAK.
- Plain words. No eyebrow labels, no 01/02 numbering, no card trios, no glow-on-everything, no badges for decoration.
- Never invent claims or numbers. Every figure on screen comes from the user's own data.
- Check every screen at phone width first, then desktop.
- Medical emblems in the artwork are a crescent, never a cross.
- Visible keyboard focus, semantic HTML, WCAG 2.1 AA.

## Components to build in Stage 2

Button (primary, quiet, danger), chip, panel, lecture row, progress ring, stage badge, speech bubble, SFX word, toast, dialog, tab bar.
Each gets: default, hover, focus-visible, active, disabled, reduced-motion.

## What was and was not done with the three skill repos

- Read: Emil's `animate` skill and `review-animations/STANDARDS.md`; Taste Skill's `SKILL.md`; Impeccable's `PRODUCT.md` and `SKILL.md`.
- Not read yet: Emil's `choreograph`, `animation-vocabulary`, `apple-design`; Impeccable's `reference/*.md` playbooks; Taste Skill's guides.
- Not run: none of the skills' scripts (`look.mjs`, `style.mjs`, `impeccable context`, the Stop hook). They are cloned as reference text only, not installed as skills in this session.
