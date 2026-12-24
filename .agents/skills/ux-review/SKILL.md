---
name: ux-review
description: Inductive UI and progressive-disclosure review checklist for designing or updating any screen, modal, control, or help dialog in Gridfinity 3D Print Label Maker. Use before implementing new UI features or reviewing UX changes.
---

# Inductive UI & Progressive Disclosure Checklist

Design every screen for a **first-time user** who has never heard of Gridfinity, `1U`, `AMS`, `DIN 912`, or `Arachne` — while keeping power users fast.

## 1. One Clear Task Per View or Dialog
- State the exact question or goal in the heading (e.g., *"How will you print?"*).
- **No decorative or false steppers.** Never display numbered steps (`1. … · 2. … · 3. …`) unless the user is literally inside an active multi-step wizard where the current step is clearly highlighted and progresses interactively.

## 2. Unmistakable Affordances (No Hover Discovery)
- Every clickable card or option must look interactive **at rest** (before hover): elevated fill, crisp border (`zinc-700+`), cursor pointer, and explicit selection cues (radio circle, checkbox, or active amber highlight ring).
- Pre-select a sensible default in choice dialogs so the interaction pattern is immediately visible.
- Provide **one unmistakable primary CTA button** (solid amber `#F59E0B`) whose label matches the action/selection (e.g., *"Start with one color →"*, *"Open as 3MF"*). Never use misleading labels like *"Add to Build Plate"* if the action opens a new window.

## 3. Show, Don't Tell
- Pair choices with small inline visual previews (mini SVGs, color swatches, live parse preview) rather than paragraphs describing geometry or formats.
- Lead with **plain-English outcomes** (*"One color — raised letters"*); tuck technical jargon (*`Embossed`*, *`Flush Inlay`*, *`STL`*, *`3MF`*, *`Arachne`*) into secondary labels, collapsed accordions, or `?` help popovers.

## 4. Honest Progressive Disclosure & Dismissal
- Every `?` help popover must open cleanly inside the viewport and close on **`Escape`**, outside click, and the **`×`** button.
- Confirmation toasts must never occlude primary navigation or camera controls.
- Verify no buttons clip off the right edge at laptop widths (`1280×720` / `1440×900`).
