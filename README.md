# Gridfinity 3D Print Label Maker

**Live Web App:** https://agilejoe.github.io/gridfinity-3d-print-label-maker/

A 100% client-side web app for designing and exporting **3D-printable Gridfinity bin labels** with live interactive 3D preview, **multi-color 3MF (AMS/MMU)** export, and **binary STL** export — tuned for a **0.4 mm nozzle**.

## Features

- **1. Label Type & Geometry**
  - **Mounting styles**: **Slide-in Tab** (prints flat with zero supports using top/bottom retention flanges), **Flat Plate** (glue or double-sided tape), and **Angled Wedge**.
  - **Print / Relief styles**:
    - **Flush Inlay** — real 2D pockets carved into the base top layer so inlay text, icons, and borders fit with zero overlapping volumes in Bambu Studio, OrcaSlicer, and PrusaSlicer.
    - **Embossed** — raised text/icon/border ideal for single-color printers with a filament swap at layer height.
    - **Debossed** — real recessed cavities carved into the base plate (preserving inner counters on letters like `O`, `D`, `A`, `8` and icons like hex nuts and washers).
  - **Size presets**: `1U` (36×12 mm), `2U` (78×12 mm), `3U` (120×12 mm), `4U` (162×12 mm), plus **Custom** width/height.
  - **Collapsible Dimensions & Geometry** panel for base thickness, relief/inlay depth, corner radius, border frame width, slide-in rail lip settings, wedge angle, and nozzle diameter (`0.2 / 0.4 / 0.6 mm`).
  - **Filament color swatches** for Base Plate, Text, Hardware Icon, and Border (mapped directly to 3MF materials).

- **2. Hardware & Icon Library**
  - **32 bold, solid silhouettes** designed to extrude cleanly on a `0.4 mm` nozzle across:
    - Screws & Bolts (Socket Head Cap, Button Head, Countersunk/Flat, Hex Bolt, Grub/Set Screw, Wood/Self-Tapping)
    - Nuts (Hex, Nyloc/Lock, Square, Hammer T-Nut)
    - Washers (Flat, Spring/Split)
    - Inserts & Fasteners (Heat-set brass insert, Neodymium magnet, Ball bearing, Hex standoff, Dowel pin, O-ring)
    - Electronics (Resistor, Capacitor, LED, Tactile switch, IC/Pin header, Battery)
    - Tools (Hex key, Wrench, Driver bit, 3D printer nozzle)
    - General (Power, Star, Gear, Spare Parts box)
  - Searchable category filter, **custom SVG upload**, icon scaling, and **no-icon** mode.

- **3. Actual Label & 0.4 mm-Friendly Typography**
  - Curated bundled bold fonts (with native `×`, `Ω`, `µ`, `Ø`, `°`, `±`, `½`, `¼`, `¾` glyphs):
    - **Atkinson Hyperlegible Bold** *(default)* — open apertures and distinct `0/O`, `1/I`, `6/9`.
    - **B612 Bold** — designed for Airbus cockpit displays for small-size legibility.
    - **Barlow Condensed Bold** — fits longer names on `1U` (36 mm) labels without shrinking height.
  - Primary + optional secondary line (ISO/DIN code or specs), auto-fit sizing, and 4 layouts (`Icon Left`, `Icon Right`, `Stacked`, `Text Only`).

- **Live 3D Preview, Batch Plate & Export**
  - Interactive Z-up Three.js viewport with build-plate grid (`Z = 0`), studio lighting, shadows, auto-framing, and camera presets (`Iso`, `Top`, `Front`, `Side`, `Reset`).
  - **Batch Mode (v0.3)**: Queue multiple labels with **+ Queue** or paste a **bulk list** (`Label, Subtitle, icon-id`), preview the packed **build plate grid** in 3D (`180×180`, `256×256`, `330×320 mm` with configurable spacing), load/duplicate/remove items, and export the entire plate as one multi-color **3MF** or **STL**.
  - Live dimensions, part count, and nozzle-aware printability checks.
  - **Export 3MF (AMS)** — valid Core 3MF archive with separate named objects (`Base Plate`, `Border Frame`, `Hardware Icon`, `Label Text`), filament display colors, and `Metadata/model_settings.config` extruder assignments for OrcaSlicer/Bambu Studio.
  - **Export STL** — combined binary STL flat on `Z = 0` in millimeters.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## OrcaSlicer 2.5+ Plugin (v0.2)

This project also builds as a self-contained **OrcaSlicer 2.5+ Python plugin** with both:
- A **Pages** capability — adds a **Gridfinity Labels** tab directly in OrcaSlicer's main window (next to *Prepare*, *Preview*, *Device*).
- A **Script** capability — opens the same UI as a floating window from **File → Plugins**.

### Build the Plugin

```bash
npm run build:orca
```

This bundles the entire React + Three.js + font app into a single self-contained HTML file and embeds it into:

```text
orca_plugin/gridfinity_label_maker/gridfinity_label_maker.py
```

### Install Locally in OrcaSlicer

Copy `orca_plugin/gridfinity_label_maker/` into your OrcaSlicer `orca_plugins` directory:
- **macOS**: `~/Library/Application Support/OrcaSlicer/orca_plugins/gridfinity_label_maker/`
- **Windows**: `%APPDATA%\OrcaSlicer\orca_plugins\gridfinity_label_maker\`
- **Linux**: `~/.config/OrcaSlicer/orca_plugins/gridfinity_label_maker/`

Then open **OrcaSlicer → File → Plugins** to enable **Gridfinity 3D Print Label Maker**.

### Permissions & Privacy (What to Expect)

OrcaSlicer 2.5+ uses a built-in CPython audit hook to ask for consent before plugins write files outside the app or invoke OS commands:

- **Zero network / telemetry / external scripts**: The plugin is 100% self-contained and works completely offline. Clicking **Buy me a coffee** opens a copy-link popover instead of making network or browser-launch calls.
- **When clicking `Open as 3MF` (new OrcaSlicer window)**: OrcaSlicer treats opened `.3mf` files as new projects (preserving multi-color filament slots and per-object print settings). To add labels to an **existing** Gridfinity project plate, click **Save 3MF** and drag the saved file onto your current plate. Opening via **Open as 3MF** asks the OS to launch the file you just created:
  - **macOS**: `/usr/bin/open -a <OrcaSlicer.app> <file.3mf>`
  - **Windows**: `os.startfile(<file.3mf>)`
  - **Linux**: `xdg-open <file.3mf>`
  - On first use, OrcaSlicer will show a **Plugin permission request** dialog. This is expected — you can safely approve it and manage it anytime under **File → Plugins → Permissions**.
- **If you prefer not to allow OS-open commands**: Use **Save 3MF** or **Export STL** to save directly to plugin storage and drag the file onto your build plate manually.

## 3D Printing Tips (0.4 mm Nozzle)

By default (**Embed 3MF Print Settings** under *Dimensions & Geometry*), exported `.3mf` files include safe **per-object overrides** in `Metadata/model_settings.config` (without changing your global printer, filament, or bed presets):
- **Wall Generator**: `arachne` (sharp corners & crisp small text)
- **Detect Thin Wall**: enabled
- **Wall Loops**: `3` · **Top Shell Layers**: `4` (prevents dark base bleed-through)
- **Top Surface Pattern**: `monotonic`
- **Elephant Foot Compensation**: `0.15 mm` (keeps slide-in tab flanges clean)
- **Top Surface Ironing**: `top` at `10%` flow / `0.15 mm` spacing *(enabled for Flush Inlay & Debossed; skipped for Embossed)*

Other quick tips:
- **Flush Inlay (AMS/MMU)**: Export **3MF**, map parts to your filament slots, and optionally flip the label **face-down on a textured PEI sheet** for an ultra-smooth multi-color finish.
- **Single-Color Printers**: Choose **Embossed** and export **STL**, then add a **Pause at Layer / Filament Swap** right above the base thickness.
- **Layer Height**: `0.2 mm` layers with `0.6 mm` relief/inlay depth give ~3 solid color layers.

## Tech Stack

- React 19 + TypeScript + Vite 6
- Tailwind CSS v4
- Three.js (`ExtrudeGeometry`, `TextGeometry`, `SVGLoader`, `STLExporter`, `OrbitControls`)
- JSZip (client-side 3MF archive generation)
- Lucide React

## Support

This project and OrcaSlicer plugin are completely free. If you find it useful and want to support development:

- [Buy me a coffee](https://www.buymeacoffee.com/ocampoj)

## License & Font Credits

Licensed under the [MIT License](LICENSE).

Bundled 3D-printable fonts are licensed under the **SIL Open Font License 1.1**:
- **Atkinson Hyperlegible** — Braille Institute
- **B612** — Airbus / Intactile Design
- **Barlow Condensed** — Jeremy Tribby
