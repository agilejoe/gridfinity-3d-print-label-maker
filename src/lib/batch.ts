import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BatchItem, BatchLayoutOptions, LabelConfig } from '../types';
import { getIconById } from '../data/icons';
import { GeneratedLabel, LabelPart, generateLabel } from './geometry';

export interface PlatePlacement {
  item: BatchItem;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GeneratedBatchPlate {
  label: GeneratedLabel;
  placements: PlatePlacement[];
  fitsOnPlate: boolean;
  usedWidth: number;
  usedDepth: number;
  rowCount: number;
}

export const PLATE_PRESETS = [
  { id: 'a1m', label: '180×180', desc: 'A1 mini', width: 180, depth: 180 },
  { id: 'x1', label: '256×256', desc: 'X1 / P1 / A1', width: 256, depth: 256 },
  { id: 'a2l', label: '330×320', desc: 'A2L / Large', width: 330, depth: 320 },
];

export const DEFAULT_BATCH_LAYOUT: BatchLayoutOptions = {
  plateWidth: 256,
  plateDepth: 256,
  gap: 4,
};

function normalizeForMerge(input: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = input.index ? input.toNonIndexed() : input.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (g.getAttribute('uv')) g.deleteAttribute('uv');
  return g;
}

/**
 * Shelf-packs all batch items neatly into rows centered around (0, 0) on Z = 0,
 * then merges matching (part id + hex color) geometries so OrcaSlicer / Bambu Studio
 * opens the entire build plate as a clean multi-color assembly with minimal object clutter.
 */
export function generateBatchPlate(
  items: BatchItem[],
  layout: BatchLayoutOptions
): GeneratedBatchPlate {
  if (items.length === 0) {
    return {
      label: {
        parts: [],
        dimensions: { width: 0, height: 0, totalThickness: 0 },
        faceHeight: 0,
        effectivePrimaryFontSize: 0,
        effectiveSecondaryFontSize: 0,
      },
      placements: [],
      fitsOnPlate: true,
      usedWidth: 0,
      usedDepth: 0,
      rowCount: 0,
    };
  }

  const gap = Math.max(1, layout.gap);
  const maxRowW = Math.max(40, layout.plateWidth - gap * 2);

  // Build rows using simple shelf packing
  interface RowEntry {
    item: BatchItem;
    w: number;
    h: number;
    xLocal: number;
  }
  interface Row {
    entries: RowEntry[];
    width: number;
    height: number;
  }

  const rows: Row[] = [];
  let current: Row = { entries: [], width: 0, height: 0 };

  for (const item of items) {
    const w = Math.max(12, item.config.width);
    const h = Math.max(6, item.config.height);
    const nextW = current.entries.length === 0 ? w : current.width + gap + w;

    if (current.entries.length > 0 && nextW > maxRowW) {
      rows.push(current);
      current = { entries: [], width: 0, height: 0 };
    }

    const xLocal = current.entries.length === 0 ? w / 2 : current.width + gap + w / 2;
    current.entries.push({ item, w, h, xLocal });
    current.width = current.entries.length === 0 ? w : current.width + gap + w;
    current.height = Math.max(current.height, h);
  }
  if (current.entries.length > 0) rows.push(current);

  const usedWidth = rows.reduce((m, r) => Math.max(m, r.width), 0);
  const usedDepth =
    rows.reduce((sum, r) => sum + r.height, 0) + Math.max(0, rows.length - 1) * gap;

  const placements: PlatePlacement[] = [];
  let cursorY = usedDepth / 2;

  for (const row of rows) {
    const rowCenterY = cursorY - row.height / 2;
    const rowOffsetX = -row.width / 2;
    for (const entry of row.entries) {
      placements.push({
        item: entry.item,
        x: rowOffsetX + entry.xLocal,
        y: rowCenterY,
        width: entry.w,
        height: entry.h,
      });
    }
    cursorY -= row.height + gap;
  }

  // Group generated geometries by (part.id, normalizedColor, previewZOffset)
  const buckets = new Map<
    string,
    {
      id: string;
      name: string;
      color: string;
      previewZOffset: number;
      geos: THREE.BufferGeometry[];
    }
  >();

  let maxThickness = 0;

  for (const p of placements) {
    const generated = generateLabel(p.item.config);
    maxThickness = Math.max(maxThickness, generated.dimensions.totalThickness);

    for (const part of generated.parts) {
      const colorKey = part.color.toUpperCase();
      const lift = part.previewZOffset ?? 0;
      const key = `${part.id}|${colorKey}|${lift.toFixed(4)}`;

      const cloned = normalizeForMerge(part.geometry);
      cloned.translate(p.x, p.y, 0);

      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          id: part.id,
          name: part.name,
          color: part.color,
          previewZOffset: lift,
          geos: [],
        };
        buckets.set(key, bucket);
      }
      bucket.geos.push(cloned);
      part.geometry.dispose();
    }
  }

  // Keep deterministic render order: base -> border -> icon -> text
  const idOrder: Record<string, number> = { base: 0, border: 1, icon: 2, text: 3 };
  const sortedBuckets = Array.from(buckets.values()).sort(
    (a, b) => (idOrder[a.id] ?? 9) - (idOrder[b.id] ?? 9)
  );

  // Give duplicate-id buckets (different colors) distinct names for OrcaSlicer's object tree
  const idCounts = new Map<string, number>();
  for (const b of sortedBuckets) {
    idCounts.set(b.id, (idCounts.get(b.id) ?? 0) + 1);
  }

  const parts: LabelPart[] = [];
  for (const b of sortedBuckets) {
    const merged =
      b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (b.geos.length > 1) {
      b.geos.forEach((g) => g.dispose());
    }
    if (!merged) continue;
    const count = idCounts.get(b.id) ?? 1;
    parts.push({
      id: b.id,
      name: count > 1 ? `${b.name} (${b.color.toUpperCase()})` : b.name,
      color: b.color,
      geometry: merged,
      previewZOffset: b.previewZOffset,
    });
  }

  const fitsOnPlate =
    usedWidth <= layout.plateWidth - gap && usedDepth <= layout.plateDepth - gap;

  return {
    label: {
      parts,
      dimensions: {
        width: usedWidth,
        height: usedDepth,
        totalThickness: maxThickness,
      },
      faceHeight: usedDepth,
      effectivePrimaryFontSize: 0,
      effectiveSecondaryFontSize: 0,
    },
    placements,
    fitsOnPlate,
    usedWidth,
    usedDepth,
    rowCount: rows.length,
  };
}

let nextBatchCounter = 1;
export function createBatchId(): string {
  return `lbl-${Date.now()}-${nextBatchCounter++}`;
}

export function cloneConfig(config: LabelConfig): LabelConfig {
  return {
    ...config,
    colors: { ...config.colors },
  };
}

/**
 * Parses a quick newline-delimited list into BatchItems inheriting the base config.
 * Supported formats per line:
 *   M3x12
 *   M3x12, DIN 912
 *   M3x12, DIN 912, socket-head
 */
export function parseBulkLabels(rawText: string, templateConfig: LabelConfig): BatchItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const results: BatchItem[] = [];
  for (const line of lines) {
    const cols = line.split(/[,\t;]/).map((c) => c.trim());
    const primaryText = cols[0] ?? '';
    if (!primaryText) continue;

    const secondaryText = cols[1] ?? templateConfig.secondaryText;
    const rawIcon = cols[2]?.toLowerCase();

    let iconId = templateConfig.iconId;
    if (rawIcon === 'none' || rawIcon === 'off') {
      iconId = 'none';
    } else if (rawIcon) {
      const found = getIconById(rawIcon);
      if (found) iconId = found.id;
    }

    const cfg = cloneConfig(templateConfig);
    cfg.primaryText = primaryText;
    cfg.secondaryText = cols.length >= 2 ? secondaryText : templateConfig.secondaryText;
    cfg.showStandardCode = cols.length >= 2 ? secondaryText.length > 0 : templateConfig.showStandardCode;
    cfg.iconId = iconId;
    if (iconId === 'none') {
      cfg.layoutMode = 'text-only';
    } else if (cfg.layoutMode === 'text-only') {
      cfg.layoutMode = 'icon-left';
    }

    results.push({ id: createBatchId(), config: cfg });
  }
  return results;
}
