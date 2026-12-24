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

3. **Release hygiene**
   - Keep `package.json` version in sync with the regenerated `orca_plugin/gridfinity_label_maker/gridfinity_label_maker.py` (enforced by `npm run verify`).
   - Do not reintroduce external `<script>` tags, `webbrowser`, or `/bin/ps` subprocess calls into the OrcaSlicer plugin.
