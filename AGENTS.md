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

3. **UI / UX design model (applies to every UI enhancement)**
   Read and follow [.agents/skills/ux-review/SKILL.md](.agents/skills/ux-review/SKILL.md):
   - One clear question/task per dialog; **no false steppers** that aren't active wizards.
   - Clickable cards must look interactive **at rest** (radio/checkbox cues, crisp borders, pre-selected default) and pair with **one unmistakable primary CTA** whose label matches what actually happens.
   - Prefer **plain English + mini visual previews** over jargon (`Embossed`, `3MF`, `Arachne`) before the user chooses.
   - All `?` popovers must close on `Escape` and outside click; toasts must never cover camera or header controls.

4. **Release hygiene**
   - Keep `package.json` version in sync with the regenerated `orca_plugin/gridfinity_label_maker/gridfinity_label_maker.py` (enforced by `npm run verify`).
   - Do not reintroduce external `<script>` tags, `webbrowser`, or `/bin/ps` subprocess calls into the OrcaSlicer plugin.
