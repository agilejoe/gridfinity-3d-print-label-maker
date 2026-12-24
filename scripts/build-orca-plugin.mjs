import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version || '0.2.0';

const htmlPath = path.join(root, 'dist-orca', 'index.html');
if (!fs.existsSync(htmlPath)) {
  console.error('Missing dist-orca/index.html — run vite build --config vite.config.orca.ts first.');
  process.exit(1);
}

let htmlRaw = fs.readFileSync(htmlPath, 'utf8');

/**
 * OrcaSlicer 2.5+ injects unlayered global WebView styles (e.g. `button { background: #009688; }`).
 * In the CSS Cascade, ANY unlayered rule automatically overrides Tailwind v4's `@layer utilities`.
 * Unwrapping `@layer ... { ... }` inside the single-file Orca bundle elevates class selectors
 * (0,1,0) back above OrcaSlicer's element selectors (0,0,1).
 */
function unwrapCssLayers(css) {
  // Drop layer order declarations like `@layer theme, base, components, utilities;`
  let out = css.replace(/@layer\s+[^{;]+;/g, '');
  let result = '';
  let i = 0;

  while (i < out.length) {
    const idx = out.indexOf('@layer ', i);
    if (idx === -1) {
      result += out.slice(i);
      break;
    }
    const braceStart = out.indexOf('{', idx);
    if (braceStart === -1) {
      result += out.slice(i);
      break;
    }
    // Check there's no semicolon before braceStart
    const semi = out.indexOf(';', idx);
    if (semi !== -1 && semi < braceStart) {
      result += out.slice(i, semi + 1);
      i = semi + 1;
      continue;
    }
    result += out.slice(i, idx);
    let depth = 0;
    let j = braceStart;
    while (j < out.length) {
      if (out[j] === '{') depth++;
      else if (out[j] === '}') {
        depth--;
        if (depth === 0) break;
      }
      j++;
    }
    if (depth === 0) {
      const inner = out.slice(braceStart + 1, j);
      result += unwrapCssLayers(inner);
      i = j + 1;
    } else {
      result += out.slice(idx);
      break;
    }
  }
  return result;
}

let unwrappedCount = 0;
htmlRaw = htmlRaw.replace(/<style([^>]*)>([\s\S]*?)<\/style>/gi, (full, attrs, css) => {
  if (!css.includes('@layer')) return full;
  unwrappedCount++;
  return `<style${attrs}>${unwrapCssLayers(css)}</style>`;
});
if (unwrappedCount > 0) {
  console.log(`Unwrapped @layer rules in ${unwrappedCount} inline <style> block(s) for OrcaSlicer WebView`);
}

// Guard against OrcaSlicer's injected unlayered `button` styles on buttons without explicit bg/border classes
htmlRaw = htmlRaw.replace(
  '</style>',
  '\nhtml,body,#root{background-color:#09090b!important;color:#f4f4f5;}' +
    '\nbutton{appearance:none;-webkit-appearance:none;}' +
    '\nbutton:not([class*="bg-"]){background-color:transparent;}' +
    '\nbutton:not([class*="border-"]){border-color:transparent;}' +
    '\n</style>'
);

const iconPath = path.join(root, 'public', 'icon.svg');
const iconSvg = fs.existsSync(iconPath) ? fs.readFileSync(iconPath, 'utf8') : '';
const iconB64 = Buffer.from(iconSvg, 'utf8').toString('base64');

const htmlB64 = Buffer.from(htmlRaw, 'utf8').toString('base64');

// Wrap base64 neatly so the generated Python file stays readable in editors/git
const wrappedB64 = htmlB64.match(/.{1,100}/g).join('\n');

const outDir = path.join(root, 'orca_plugin', 'gridfinity_label_maker');
fs.mkdirSync(outDir, { recursive: true });

const pySource = `# -*- coding: utf-8 -*-
# /// script
# requires-python = ">=3.12"
# dependencies = []
#
# [tool.orcaslicer.plugin]
# name = "Gridfinity 3D Print Label Maker"
# description = "Design 3D-printable Gridfinity bin labels with live 3D preview, 0.4 mm nozzle-friendly fonts, real carved flush-inlay/debossed pockets, and multi-color 3MF/STL export."
# author = "agilejoe"
# version = "${version}"
# ///
"""Gridfinity 3D Print Label Maker plugin for OrcaSlicer 2.5+.

Registers two capabilities:
  * Pages capability  -- adds a "Gridfinity Labels" tab in the main window
  * Script capability -- opens the same UI as a floating window from Plugins

Permissions & privacy:
  * 100% self-contained and offline -- no network calls or external JS.
  * Only clicking "Add to Build Plate" invokes the OS file launcher to hand
    the generated .3mf to OrcaSlicer (macOS: /usr/bin/open, Windows: os.startfile,
    Linux: xdg-open), which triggers OrcaSlicer's standard permission prompt.
  * "Save 3MF" and "Export STL" write only to plugin storage without launching
    any external command.

GENERATED FILE. Edit src/ and run \`npm run build:orca\` to regenerate.
"""

import base64
import os
import re
import subprocess
import sys

import orca

OUTPUT_DIRNAME = "gridfinity_labels_output"
VERSION = "${version}"

IS_WINDOWS = sys.platform.startswith("win")
IS_MACOS = sys.platform == "darwin"

_HTML_B64 = """
${wrappedB64}
"""

_ICON_B64 = "${iconB64}"

_PAGE_HTML = None


def _get_page_html() -> str:
    global _PAGE_HTML
    if _PAGE_HTML is None:
        _PAGE_HTML = base64.b64decode(_HTML_B64).decode("utf-8")
    return _PAGE_HTML


def _get_icon_path() -> str:
    if not _ICON_B64:
        return ""
    try:
        out_dir = _get_output_dir()
        icon_file = os.path.join(out_dir, "gridfinity_labels_icon.svg")
        raw = base64.b64decode(_ICON_B64)
        should_write = not os.path.exists(icon_file)
        if not should_write:
            with open(icon_file, "rb") as f:
                should_write = f.read() != raw
        if should_write:
            with open(icon_file, "wb") as f:
                f.write(raw)
        return icon_file
    except Exception:
        return ""


def _safe_filename(name: str, fallback: str = "gridfinity-label.3mf") -> str:
    cleaned = os.path.basename(str(name or "").strip())
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", cleaned).strip("-.")
    if not cleaned:
        return fallback
    return cleaned


def _get_output_dir() -> str:
    # Prefer plugin-scoped storage if available, fallback alongside plugin file
    base = None
    try:
        storage_fn = getattr(getattr(orca.host, "plugin", None), "storage", None)
        if callable(storage_fn):
            base = str(storage_fn())
    except Exception:
        base = None
    if not base:
        base = os.path.dirname(os.path.abspath(__file__))
    out_dir = os.path.join(base, OUTPUT_DIRNAME)
    os.makedirs(out_dir, exist_ok=True)
    return out_dir


def _find_macos_app():
    if sys.executable:
        p = os.path.abspath(sys.executable)
        while p and p != "/" and not p.endswith(".app"):
            p = os.path.dirname(p)
        if p.endswith(".app") and os.path.exists(p):
            return p
    return "OrcaSlicer"


def _open_in_os(file_path: str) -> bool:
    try:
        if IS_MACOS:
            app = _find_macos_app()
            open_bin = "/usr/bin/open" if os.path.exists("/usr/bin/open") else "open"
            subprocess.Popen([open_bin, "-a", app, file_path])
            return True
        if IS_WINDOWS:
            os.startfile(file_path)  # type: ignore[attr-defined]
            return True
        subprocess.Popen(["xdg-open", file_path])
        return True
    except Exception as exc:
        print(f"[gridfinity-labels] could not open file: {exc}", file=sys.stderr, flush=True)
        return False


class _GridfinityLabelsCore:
    def _handle(self, message, reply):
        if not isinstance(message, dict):
            return
        msg_type = message.get("type")

        if msg_type == "ping":
            reply({"type": "host_info", "version": VERSION})
            return

        if msg_type == "save_file":
            filename = _safe_filename(message.get("filename"))
            data_b64 = message.get("dataBase64") or ""
            open_in_orca = bool(message.get("openInOrca", True))
            try:
                raw = base64.b64decode(data_b64)
                out_dir = _get_output_dir()
                out_path = os.path.join(out_dir, filename)
                with open(out_path, "wb") as f:
                    f.write(raw)
                opened = _open_in_os(out_path) if open_in_orca else False
                reply({
                    "type": "saved",
                    "filename": filename,
                    "path": out_path,
                    "opened": opened,
                })
            except Exception as exc:
                reply({
                    "type": "save_failed",
                    "filename": filename,
                    "error": str(exc),
                })


_PAGES = getattr(orca, "pages", None)
_PAGE_CAPABILITY_BASE = getattr(_PAGES, "PagesPluginCapabilityBase", None)

if _PAGE_CAPABILITY_BASE is not None:
    class GridfinityLabelPage(_PAGE_CAPABILITY_BASE, _GridfinityLabelsCore):
        def __init__(self):
            super().__init__()

        def get_name(self):
            return "Gridfinity Labels"

        def get_icon(self):
            return _get_icon_path()

        def get_ui(self):
            return _get_page_html()

        def on_message(self, message):
            self._handle(message, self.post_message)
else:
    GridfinityLabelPage = None


class GridfinityLabelWindow(orca.script.ScriptPluginCapabilityBase, _GridfinityLabelsCore):
    def __init__(self):
        super().__init__()
        self._win = None

    def get_name(self):
        return "Gridfinity 3D Print Label Maker"

    def execute(self):
        if self._win is not None:
            try:
                if self._win.is_open():
                    return orca.ExecutionResult.success("Gridfinity Label Maker is already open.")
            except Exception:
                self._win = None
        try:
            self._win = orca.host.ui.create_window(
                html=_get_page_html(),
                title="Gridfinity 3D Print Label Maker",
                on_message=self._on_message,
                on_close=self._on_close,
            )
        except Exception as exc:
            return orca.ExecutionResult.failure(
                orca.PluginResult.RecoverableError,
                f"Could not open Gridfinity Label Maker: {exc}",
            )
        return orca.ExecutionResult.success("Gridfinity Label Maker opened.")

    def _on_close(self, *_args):
        self._win = None

    def _on_message(self, message):
        self._handle(message, self._post)

    def _post(self, payload):
        if self._win is None:
            return
        try:
            self._win.post(payload)
        except Exception:
            pass


@orca.plugin
class GridfinityLabelPlugin(orca.base):
    def register_capabilities(self):
        if GridfinityLabelPage is not None:
            try:
                orca.register_capability(GridfinityLabelPage)
            except Exception as exc:
                print(f"[gridfinity-labels] page registration error: {exc}", file=sys.stderr, flush=True)
        try:
            orca.register_capability(GridfinityLabelWindow)
        except Exception as exc:
            print(f"[gridfinity-labels] window registration error: {exc}", file=sys.stderr, flush=True)
`;

const outFile = path.join(outDir, 'gridfinity_label_maker.py');
fs.writeFileSync(outFile, pySource, 'utf8');
const kb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`Built OrcaSlicer plugin: ${outFile} (${kb} KB)`);
