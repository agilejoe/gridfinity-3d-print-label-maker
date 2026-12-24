# Gridfinity 3D Print Label Maker — Agent Verification Rules

Before declaring any change complete:

1. **Every code, style, or plugin change**
   Run:
   ```bash
   npm run build && npm run build:orca && npm run verify
   ```
   Do not commit, tag, or install the plugin if any check fails.

2. **Before tagging or releasing UI/UX changes**
   Read and follow [.agents/skills/qa-verify/SKILL.md](.agents/skills/qa-verify/SKILL.md): delegate an independent `browser` QA pass (fresh context, first-time-user persona) against the local dev server or live GitHub Pages site. Report the `PASS / WARN / FAIL` table and fix any `FAIL` before declaring the release ready.

3. **Guiding Principle — Novice-First, Progressively Enhanced to Expert**
   Read and follow [.agents/skills/ux-review/SKILL.md](.agents/skills/ux-review/SKILL.md) on **every** UI, copy, help, or error-message change:
   - **Default all surface copy to a complete beginner**: describe **real-world outcomes** (print time, plastic used, ease of printing, appearance) — never raw slicer/CAD jargon (`purge waste`, `swaps`, `multi-tool`, `Arachne`, `elephant foot`, `manifold`, `Embossed`, `3MF`).
   - **Progressive disclosure layers**:
     1. *Surface*: plain English + mini visual preview + 1 unmistakable primary action.
     2. *`?` HelpTip*: why it matters & practical trade-offs (closes on `Escape` and outside click).
     3. *Collapsed sections* (`Dimensions & Geometry`, etc.): exact mm, nozzle, and slicer overrides for power users.
   - **Inductive UI**: one clear question/task per dialog; **no false steppers**; clickable cards must look interactive **at rest** (radio/checkbox cues, crisp borders, pre-selected default); toasts must never cover camera or header controls.

4. **Release hygiene**
   - Keep `package.json` version in sync with the regenerated `orca_plugin/gridfinity_label_maker/gridfinity_label_maker.py` (enforced by `npm run verify`).
   - Do not reintroduce external `<script>` tags, `webbrowser`, or `/bin/ps` subprocess calls into the OrcaSlicer plugin.
