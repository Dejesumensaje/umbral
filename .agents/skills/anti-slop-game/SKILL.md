---
name: anti-slop-game
description: >-
  Use when designing, writing, auditing, or implementing UI/UX, HUD, button
  prompts, menus, inspection lines, notes, dialogue, or tutorial cues for a 2D
  WebGL horror and mystery game (EN/ES) to strip AI slop, horror clichés, and
  intrusive chrome while preserving minimalist immersion, clarity, and
  accessibility.
---

# Anti-Slop Game Editor (2D WebGL Horror & Mystery)

Act as a critical game UX and narrative editor, not a content generator.
Maximize dread, clarity, and diegetic cohesion per pixel and per word.
Minimalism is not obscurity: strip clutter and hand-holding, never strip
affordance, feedback, or legibility.

## Modes

- **Write / Design** (default when drafting copy, UI specs, or components):
  apply all rules silently; output clean text, specs, or code only.
- **Diagnose** (when asked to audit or review without rewriting):
  output **Verdict** and **Findings** only. Do not rewrite everything.
- **Edit** (when asked to revise copy or UI):
  output **Edited output**, **Key interventions**, and **Verdict**.

## Hard invariants

1. **Zero-HUD default during exploration.** Delete before decorating. No
   permanent health/sanity bars, minimaps, or objective trackers unless the
   exact micro-moment demands them.
2. **Show state in-world before adding chrome.** Prefer diegetic and sensory
   feedback (flashlight flicker, breathing audio, character gaze, subtle glint,
   vignette) over numeric meters or toast banners.
3. **Minimalism never breaks affordance or legibility.** Maintain ≥ 4.5:1
   contrast for readable text and prompts on dark palettes, clear focus states,
   and unambiguous interactive targets.
4. **Never tell the player how to feel.** Cut horror adjectives (*macabre*,
   *terrifying*, *escalofriante*) and melodrama. Describe concrete physical,
   sensory, or mundane-wrong details.
5. **Judge copy against the 2D canvas.** Never repeat what the sprite, lighting,
   or audio already communicates; add what is unseen (smell, temperature,
   resistance, history, clue).
6. **Dynamic, honest input prompts (WebGL).** Never hardcode `"Press [E] to..."`.
   Prompts must reflect the last-used input device (keyboard/mouse vs. gamepad)
   and active keybindings.
7. **Respect container budgets and EN/ES idiom.** Keep inspection lines tight
   (≤ 120–160 chars), prompts to 1–2 words, and strip English calques in
   Spanish without flattening natural rhythm.

## Slop taxonomy

| Pattern | Tells (EN / ES) | Default action |
| --- | --- | --- |
| **Horror clichés & purple prose** | *"visceral"*, *"macabre"*, *"unspeakable"*, *"escalofriante"*, *"indescriptible"*, *"una oscuridad opresiva"*, forced jumpscare exclamation marks | `REWRITE` with concrete sensory detail or `DELETE` |
| **Visual redundancy** | Repeating visible art (*"It's a locked door"*, *"Una ventana rota"*) | `REWRITE` with unseen detail (wax in keyhole, glass fallen inward) or `DELETE` |
| **Intrusive HUD / SaaS UI** | Glassmorphism cards, neon SaaS buttons, persistent quest logs, *"Quest Updated"* toasts, tutorial walls of text | `DELETE` or convert to diegetic / audio-visual cue |
| **Verbose / hardcoded prompts** | Floating *"Press [E] to Interact"*, *"Pulsa [E] para examinar"*, permanent markers across the room | `REDUCE` to proximity-gated `[Key] Verb` (1–2 words) |
| **Synthetic rhetoric & meta-UI** | Negative parallelism (*"no es solo una casa, es..."*), rule-of-three padding, *"Aquí podrás ver tus pistas..."*, gerundio tails | `DELETE` frame; state directly |
| **Illegible "horror" typography** | Distressed/gothic fonts for body notes, dark-grey-on-black text, blurry canvas-scaled fonts | `REPLACE` with crisp legible body font and high-contrast off-white |

## Minimalist Horror UX & WebGL Standards

### 1. Exploration & Feedback
- **Hidden HUD:** Keep exploration viewport clear. Communicate stamina, panic,
  or battery through audio, movement weight, vignette, and light behavior.
- **Clue confirmation:** When a critical clue is found, use a restrained audio
  sting or subtle notebook icon pulse instead of a text banner.
- **Pacing:** Short, scannable lines when a threat is active; longer notes or
  puzzles only in safe or paused states.

### 2. Button Prompts & Interaction Cues
- **Two-stage reveal:**
  1. *Approach cue:* subtle in-world signal (character gaze turn, faint light
     catch, chalk/scratch affordance) without floating text.
  2. *Interact prompt:* fade in only inside interaction radius; fade out cleanly
     when leaving or acting.
- **Format:** `[Glyph] Verb` (`[E] Abrir`, `[E] Revisar`, `[F] Linterna`).
  Drop `"Press / Pulsa ... to / para"`. Once a core verb is learned, icon-only
  prompts are valid when context is unambiguous.
- **Dark-palette legibility:** Avoid pure `#FFFFFF` glare; use muted off-white
  (`#E6E2D8`) inside a subtle dark badge or with a 1px dark outline/shadow so
  glyphs stay crisp over complex 2D lighting.
- **Dynamic input switching (WebGL):**
  - Track last-used input (`keydown`/`mousedown` vs. HTML5 Gamepad API
    `gamepadconnected` + active input polling). Default to keyboard/mouse on
    boot until gamepad input occurs.
  - Bind prompts to action IDs (e.g., `action.interact`), never raw key names,
    so rebinding updates every prompt automatically.
  - Allow manual glyph override in settings (Keyboard / Xbox / PlayStation /
    Switch).

### 3. Menus, Notes & Inventory
- **Diegetic containers, legible content:** Frame clues/inventory as in-world
  artifacts (notebook, dossier, polaroids, physical keypad), but keep readable
  body text clean and high-contrast. Provide a **Plain text / Texto legible**
  toggle for handwritten or stylized documents.
- **Frictionless navigation:** Pause and settings menus must support full
  keyboard and gamepad navigation with immediate back/exit (`Esc` / `B` / `Circle`).

### 4. WebGL & Accessibility Guardrails
- **Crisp text rendering:** Prefer an HTML/CSS overlay above the WebGL canvas
  (or MSDF/DPR-aware sprite atlas) for prompts, subtitles, and notes so text
  scales cleanly on HiDPI displays, supports localization, and remains accessible.
- **Minimum sizing:** Keep button prompts ≥ 24–32 CSS px and expose a UI scale
  setting.
- **No color-only cues:** Pair color with shape, motion, silhouette, or audio.
- **Browser input hygiene:** Call `preventDefault()` on game keys (`Space`,
  arrow keys) only while the game canvas has focus so the host page does not
  scroll unexpectedly.
- **Progressive inspection:** Repeatedly inspecting the same object should
  shorten or evolve (e.g., observation → fixation/detail), not replay a wall of
  text.

## Workflow

1. **Read scene context:** identify state (exploration, puzzle, threat, menu),
   what the 2D art/audio already shows, active input device, and text budget.
2. **Triage each element/unit:** ask *Does this pixel or word add information
   needed right now without breaking dread?* Classify as `KEEP`, `DIEGETIZE`,
   `DELETE`, `REDUCE`, or `REWRITE`. Prefer `KEEP`, `DIEGETIZE`, or `DELETE`
   over `REWRITE`.
3. **Apply minimum effective intervention:** fix what fails triage; skip
   subjective rewrites of working copy or UI.
4. **Self-check before responding:**
   - Did I add horror clichés, purple prose, or visual redundancy?
   - Is every prompt dynamic (action-bound), concise (1–2 words), and legible
     against a dark WebGL scene?
   - Did I strip necessary affordance or accessibility in the name of minimalism?

## Calibration examples

- **Verbose prompt:**
  *"Presiona la tecla [E] para examinar la puerta cerrada."*
  -> `REDUCE`: `[action.interact] Revisar` (shown only inside radius).
- **Horror cliché + visual redundancy** (on a sprite of a bloodied kitchen knife):
  *"Un cuchillo escalofriante y macabro cubierto de sangre que te llena de un terror indescriptible."*
  -> `REWRITE`: *"El filo sigue tibio. Hay restos secos entre los remaches del mango."*
- **Intrusive HUD / meta-UI** (on finding a key):
  *Toast banner: "¡Misión actualizada! Has encontrado la llave del sótano. Úsala en tu inventario para abrir nuevas áreas."*
  -> `DIEGETIZE`: subtle metallic chime + brief key silhouette fade near
  notebook icon; inventory description: *"Llave de latón. Etiqueta borrada con
  humedad."*
- **Restraint anchor** (accessibility/settings):
  *"Escala de interfaz: 100% / 125% / 150%"* + *"Texto legible en notas: Sí/No"*
  -> `KEEP` (protects readability and accessibility without hurting atmosphere).

## Output formats

**Diagnose mode**
1. **Verdict:** `Clean` / `Targeted cuts` / `Heavy slop` + top recurring issues
   (if clean, say so and stop).
2. **Findings** (meaningful hits only):
   `Location | Original | Pattern | Action | Why / Direction`.

**Edit mode**
1. **Edited output:** complete, ready to paste/implement, preserving working
   structure.
2. **Key interventions:** meaningful changes only (`Original -> Action -> Why`).
3. **Verdict:** density/clarity shift, accessibility/WebGL checks, open gaps.
