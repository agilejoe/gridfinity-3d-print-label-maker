---
name: ux-review
description: Inductive UI and progressive-disclosure review checklist for designing or updating any screen, modal, control, or help dialog in Gridfinity 3D Print Label Maker. Use before implementing new UI features or reviewing UX changes.
---

# Inductive UI & Progressive Disclosure Checklist

**Core Guiding Principle:** Every screen, label, hint, toast, and error message defaults to a **novice who has never 3D printed** and **progressively discloses** detail for intermediate and expert makers.

## 0. The Three Disclosure Layers (Always Map Every Feature)
| Layer | Audience | What Belongs Here | Examples |
| --- | --- | --- | --- |
| **1. Surface** | Complete beginner | Real-world outcomes (time, plastic, look, ease), plain English, visual previews, 1 clear action | *"Much slower"*, *"Raised letters"*, *"Try 2-Color to save time"* |
| **2. `?` HelpTip** | Curious / intermediate | Why it matters, trade-offs, quick tips | *"Most printers push every color through one nozzle..."* |
| **3. Collapsed / Advanced** | Expert / power user | Exact mm, tolerances, slicer override keys, raw IDs | `Dimensions & Geometry`, `Arachne`, `elephant_foot_compensation`, `socket-head` |

### Jargon Translation Table (Use Left Column on Surface)
- `purge waste / filament swaps` → **extra plastic & longer print time**
- `single-nozzle AMS/MMU` → **most home printers (1 nozzle)**
- `multi-tool / tool-changer` → **printers with multiple nozzles**
- `Embossed` / `Debossed` / `Flush Inlay` → pair with **Raised** / **Carved in** / **Flat & smooth**
- `1U / 2U / 3U` → pair with **1 bin wide / 2 bins wide / 3 bins wide**
- `non-manifold edges` → **mesh gap / print warning**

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
