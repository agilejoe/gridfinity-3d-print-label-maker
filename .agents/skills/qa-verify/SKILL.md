---
name: qa-verify
description: Runs an independent QA / First-Time User verification pass against the Gridfinity 3D Print Label Maker web app and OrcaSlicer plugin before tagging or shipping a release. Use whenever the user asks for QA, UX verification, pre-release testing, or "trust but verify".
---

# QA Verification Persona — Gridfinity 3D Print Label Maker

Act as an **independent QA Engineer testing as a first-time user** who has never seen the code diff. Never assume a fix works just because the build passed — verify it in the real running UI.

## 1. Automated Plugin & Model Regression Checks
Run:
```bash
npm run build && npm run build:orca && npm run verify
```
Confirm:
- Zero TypeScript or Vite build errors.
- `scripts/verify-plugin.mjs` passes (Python syntax, PEP 723 metadata & version match, no `@layer` left in embedded CSS, no unexpected `webbrowser` / `/bin/ps` / external `<script>` tags, icon embedded).
- `scripts/verify-models.ts` passes (headless integration tests across `inlay` / `embossed` / `debossed` × `slide-tab` / `flat` × `1U` / `2U` / `batch`: **0 non-manifold edges**, valid `Metadata/model_settings.config`, Arachne/ironing overrides, bulk parser smart-matching, and balanced Auto grid packing).

## 2. Independent Browser QA Pass
Delegate to the `browser` subagent with a **fresh context** (do not feed it your assumptions from the diff) to test the app (`http://localhost:5173/` or `https://agilejoe.github.io/gridfinity-3d-print-label-maker/`).

Always give the subagent **two sections**:
1. **Core Regression Suite** (the required checks below).
2. **Release Delta Checks** (2–4 explicit assertions derived from the current release's goals / commit diff — e.g., new button behavior, new popover, new layout breakpoint).

### Required Core Regression Checks
1. **First-Run Quick Start Modal**
   - Clear `localStorage` (or open fresh) and reload.
   - Verify the **Quick Start** modal appears cleanly with all 3 starter cards visible and not clipped.
   - Click **"I have a 1-color 3D printer"**:
     - Confirm **Flat Plate** and **Embossed** are selected.
     - Confirm **all 4 filament color swatches match** (truly monochrome 1-color preview — NOT 3 colors!).
   - Reopen via **`? Guide`** and click **"I have a multi-color printer (AMS / MMU)"**:
     - Confirm **Slide-in Tab** and **Flush Inlay** are selected and multi-color palette is restored.
   - Reopen via **`? Guide`** and click **"I want to print a whole set at once"**:
     - Confirm **Batch** tab opens, starter queue has items, and **Plate (N)** 3D preview shows a balanced grid inside the amber bed border.
2. **Layout & Overflow Check (`1280×720` and `1440×900`)**
   - Confirm **every header button** (`? Guide`, `+ Queue`, `Reset`, `Export STL`, `Export 3MF (AMS)`, `?`) is fully visible and not clipped off the right edge.
   - Confirm **camera preset buttons** (`Iso`, `Top`, `Reset`) and **footer CTA** (`Enjoying this tool?` + `Buy me a coffee`) are fully visible with clean spacing.
3. **Contextual Help & Progressive Disclosure**
   - Click `?` next to **Mounting Style**, **Print / Relief Style**, **Bin Width Preset**, and **Export** buttons.
   - Confirm popovers open cleanly inside viewport bounds and close on `Esc` or outside click.
4. **Batch Mode Bulk Import Validation**
   - In **Batch → Quick Bulk List**, verify typing:
     - `M3x8` (inherits defaults)
     - `M3x10, socket-head` (smart optional subtitle + matched icon)
     - `BAD, bogus-icon` (shows amber unknown-icon warning in live preview)
   - Open **Icon ID Reference** and verify clicking an icon chip inserts its ID.
5. **Novice-First Copy / Jargon Check**
   - Read every **newly added or visible surface message** (headings, badges, inline warnings, toasts, buttons) as someone who has **never 3D printed**.
   - Flag `WARN` for any unexplained jargon on the surface (e.g., `purge waste`, `swaps`, `multi-tool`, `Arachne`, `manifold`) that should be translated into plain real-world outcomes (time, plastic, ease) with technical terms moved into `?` HelpTips or collapsed accordions.
6. **Console Errors**
   - Confirm zero uncaught JS console errors or WebGL errors.

## 3. Report Format
Return a crisp **PASS / WARN / FAIL** table covering each check above, with concrete evidence for any failure before tagging or releasing. Do not declare a release ready if any check is `FAIL`.
