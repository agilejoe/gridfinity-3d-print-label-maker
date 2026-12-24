import * as THREE from 'three';
import { FontLoader, Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import atkinsonBoldJson from '../assets/fonts/atkinson_hyperlegible_bold.typeface.json';
import b612BoldJson from '../assets/fonts/b612_bold.typeface.json';
import barlowCondensedBoldJson from '../assets/fonts/barlow_condensed_bold.typeface.json';

import { FontChoice, LabelConfig } from '../types';
import { getIconById } from '../data/icons';

export interface LabelPart {
  id: string;
  name: string;
  color: string;
  geometry: THREE.BufferGeometry;
  /** Optional preview-only Z offset (mm) to avoid WebGL Z-fighting without altering exported geometry */
  previewZOffset?: number;
}

export interface GeneratedLabel {
  parts: LabelPart[];
  dimensions: {
    width: number;
    height: number;
    totalThickness: number;
  };
  faceHeight: number;
  effectivePrimaryFontSize: number;
  effectiveSecondaryFontSize: number;
}

const fontLoader = new FontLoader();
const fontCache: Partial<Record<FontChoice, Font>> = {};

function getFont(choice: FontChoice): Font {
  if (!fontCache[choice]) {
    const raw =
      choice === 'b612_bold'
        ? b612BoldJson
        : choice === 'barlow_condensed_bold'
          ? barlowCondensedBoldJson
          : atkinsonBoldJson;
    fontCache[choice] = fontLoader.parse(raw as unknown as Parameters<FontLoader['parse']>[0]);
  }
  return fontCache[choice]!;
}

/** Replace characters only if missing from the active typeface */
function sanitizeTextForFont(text: string, font?: Font): string {
  const glyphs = (font?.data as { glyphs?: Record<string, unknown> } | undefined)?.glyphs;
  const fallbackMap: Record<string, string> = {
    '×': 'x',
    '–': '-',
    '—': '-',
    '“': '"',
    '”': '"',
    '‘': "'",
    '’': "'",
    'Ω': 'OHM',
    'µ': 'u',
    'Ø': 'D',
    'ø': 'd',
    '°': 'deg',
  };
  let out = '';
  for (const ch of text) {
    if (glyphs && glyphs[ch]) {
      out += ch;
    } else if (fallbackMap[ch] !== undefined) {
      out += fallbackMap[ch];
    } else {
      out += ch;
    }
  }
  return out;
}

function normalizeGeometry(input: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = input.index ? input.toNonIndexed() : input.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  // Remove extraneous uv attributes so mergeGeometries never complains
  if (g.getAttribute('uv')) {
    g.deleteAttribute('uv');
  }
  return g;
}

function mergeSafe(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  const normalized = geometries
    .filter((g) => g.getAttribute('position') && g.getAttribute('position').count > 0)
    .map(normalizeGeometry);

  if (normalized.length === 0) return null;
  if (normalized.length === 1) return normalized[0];

  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(Math.max(0, radius), hw - 0.05, hh - 0.05);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  if (r > 0) shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  if (r > 0) shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  if (r > 0) shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  if (r > 0) shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function createBorderShape(
  width: number,
  height: number,
  radius: number,
  borderWidth: number
): THREE.Shape | null {
  const bw = Math.max(0.2, borderWidth);
  if (width <= bw * 2.5 || height <= bw * 2.5) return null;

  const outer = createRoundedRectShape(width, height, radius);
  const innerW = width - bw * 2;
  const innerH = height - bw * 2;
  const innerR = Math.max(0, radius - bw);

  const hole = new THREE.Path();
  const hw = innerW / 2;
  const hh = innerH / 2;
  const r = Math.min(innerR, hw - 0.05, hh - 0.05);

  hole.moveTo(-hw + r, -hh);
  hole.lineTo(hw - r, -hh);
  if (r > 0) hole.quadraticCurveTo(hw, -hh, hw, -hh + r);
  hole.lineTo(hw, hh - r);
  if (r > 0) hole.quadraticCurveTo(hw, hh, hw - r, hh);
  hole.lineTo(-hw + r, hh);
  if (r > 0) hole.quadraticCurveTo(-hw, hh, -hw, hh - r);
  hole.lineTo(-hw, -hh + r);
  if (r > 0) hole.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  outer.holes.push(hole);
  return outer;
}

/** Build an angled wedge plate centered in X/Y with flat bottom at Z=0 */
function createAngledBaseGeometry(
  width: number,
  height: number,
  baseThickness: number,
  wedgeAngleDeg: number
): THREE.BufferGeometry {
  const clampedAngle = Math.min(Math.max(wedgeAngleDeg, 0), 20);
  const rise = Math.tan((clampedAngle * Math.PI) / 180) * height;
  const frontThickness = Math.max(0.8, baseThickness);
  const backThickness = frontThickness + rise;

  // Profile in Y-Z plane, then extruded along X
  const profile = new THREE.Shape();
  const hh = height / 2;
  profile.moveTo(-hh, 0);
  profile.lineTo(hh, 0);
  profile.lineTo(hh, backThickness);
  profile.lineTo(-hh, frontThickness);
  profile.closePath();

  const geo = new THREE.ExtrudeGeometry(profile, {
    depth: width,
    bevelEnabled: false,
    curveSegments: 1,
  });

  // Rotate so extrusion axis (Z) becomes X, shape X becomes Y, shape Y becomes Z
  geo.rotateZ(Math.PI / 2);
  geo.rotateY(Math.PI / 2);
  // Center along X
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const center = new THREE.Vector3();
    geo.boundingBox.getCenter(center);
    geo.translate(-center.x, -center.y, -geo.boundingBox.min.z);
  }
  return geo;
}

/** Build extruded SVG icon geometry centered in X/Y and normalized to targetBoxSize */
function createIconGeometry(
  svgMarkup: string,
  targetSize: number,
  depth: number
): THREE.BufferGeometry | null {
  const loader = new SVGLoader();
  const wrapped = svgMarkup.includes('<svg')
    ? svgMarkup
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${svgMarkup}</svg>`;

  const svgData = loader.parse(wrapped);
  const rawGeos: THREE.BufferGeometry[] = [];

  for (const path of svgData.paths) {
    const shapes = SVGLoader.createShapes(path);
    for (const shape of shapes) {
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 12,
      });
      rawGeos.push(geo);
    }
  }

  const merged = mergeSafe(rawGeos);
  rawGeos.forEach((g) => g.dispose());
  if (!merged) return null;

  // SVG Y axis points downward; flip Y and Z together so determinant stays +1
  // and triangle winding remains outward-facing (not inside-out).
  merged.scale(1, -1, -1);

  merged.computeBoundingBox();
  const box = merged.boundingBox!;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, 0.001);
  const s = targetSize / maxDim;

  merged.translate(-center.x, -center.y, -box.min.z);
  merged.scale(s, s, 1);
  merged.computeBoundingBox();
  merged.computeVertexNormals();
  return merged;
}

function createTextMeshGeometry(
  text: string,
  font: Font,
  size: number,
  depth: number
): { geometry: THREE.BufferGeometry; width: number; height: number } | null {
  const clean = sanitizeTextForFont(text.trim(), font);
  if (!clean) return null;

  const geo = new TextGeometry(clean, {
    font,
    size: Math.max(0.5, size),
    depth,
    curveSegments: 6,
    bevelEnabled: false,
  });

  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const bSize = new THREE.Vector3();
  const bCenter = new THREE.Vector3();
  box.getSize(bSize);
  box.getCenter(bCenter);

  geo.translate(-bCenter.x, -bCenter.y, -box.min.z);
  geo.computeVertexNormals();
  return {
    geometry: geo,
    width: bSize.x,
    height: bSize.y,
  };
}

function shapeToContour(
  pts: THREE.Vector2[],
  transform: (p: THREE.Vector2) => THREE.Vector2
): THREE.Vector2[] {
  const transformed = pts.map(transform);
  // Remove consecutive duplicate points that can confuse Earcut triangulation
  const clean: THREE.Vector2[] = [];
  for (let i = 0; i < transformed.length; i++) {
    const p = transformed[i];
    const prev = clean[clean.length - 1];
    if (!prev || prev.distanceToSquared(p) > 1e-6) {
      clean.push(p);
    }
  }
  if (clean.length > 2 && clean[0].distanceToSquared(clean[clean.length - 1]) < 1e-6) {
    clean.pop();
  }

  // Remove collinear intermediate vertices so Earcut (top/bottom caps) and
  // ExtrudeGeometry (side walls) agree on the exact same edges (0 non-manifold T-junctions).
  let changed = true;
  while (changed && clean.length > 3) {
    changed = false;
    for (let i = clean.length - 1; i >= 0; i--) {
      if (clean.length <= 3) break;
      const prev = clean[(i - 1 + clean.length) % clean.length];
      const curr = clean[i];
      const next = clean[(i + 1) % clean.length];
      const abx = next.x - prev.x;
      const aby = next.y - prev.y;
      const abLen = Math.hypot(abx, aby);
      if (abLen < 1e-6) continue;
      const cross = Math.abs((curr.x - prev.x) * aby - (curr.y - prev.y) * abx);
      const dot = (curr.x - prev.x) * abx + (curr.y - prev.y) * aby;
      if (cross / abLen < 1e-4 && dot >= 0 && dot <= abLen * abLen) {
        clean.splice(i, 1);
        changed = true;
      }
    }
  }

  return clean;
}

function makePathFromPoints(pts: THREE.Vector2[], wantClockwise: boolean): THREE.Path | null {
  if (pts.length < 3) return null;
  const oriented = pts.slice();
  if (THREE.ShapeUtils.isClockWise(oriented) !== wantClockwise) {
    oriented.reverse();
  }
  const path = new THREE.Path();
  path.setFromPoints(oriented);
  return path;
}

function makeShapeFromPoints(pts: THREE.Vector2[], wantClockwise: boolean): THREE.Shape | null {
  if (pts.length < 3) return null;
  const oriented = pts.slice();
  if (THREE.ShapeUtils.isClockWise(oriented) !== wantClockwise) {
    oriented.reverse();
  }
  const shape = new THREE.Shape();
  shape.setFromPoints(oriented);
  return shape;
}

interface CutoutShapes {
  holes: THREE.Path[];
  islands: THREE.Shape[];
}

function collectShapesAsCutouts(
  shapes: THREE.Shape[],
  transform: (p: THREE.Vector2) => THREE.Vector2,
  curveSegments = 8,
  staggerBaselines = false
): CutoutShapes {
  const holes: THREE.Path[] = [];
  const islands: THREE.Shape[] = [];

  shapes.forEach((s, idx) => {
    // Adjacent glyphs (e.g., "DIN 912", "M3x12") share exact horizontal baselines.
    // A tiny sub-2-micron Y stagger prevents Earcut from creating collinear zero-height
    // hole bridges that slicers report as non-manifold T-junction edges.
    const yJitter = staggerBaselines ? (idx + 1) * 0.0003 : 0;
    const tx = yJitter === 0 ? transform : (p: THREE.Vector2) => {
      const q = transform(p);
      q.y += yJitter;
      return q;
    };

    const outerPts = shapeToContour(s.getPoints(curveSegments), tx);
    // Outer contour of a letter/icon becomes a CW hole inside the CCW top slab
    const hole = makePathFromPoints(outerPts, true);
    if (hole) holes.push(hole);

    // Any inner counter/hole (e.g., center of 'O', 'D', 'A', hex nut, washer)
    // becomes a positive CCW island extruded back up to the top surface!
    for (const h of s.holes) {
      const islandPts = shapeToContour(h.getPoints(curveSegments), tx);
      const island = makeShapeFromPoints(islandPts, false);
      if (island) islands.push(island);
    }
  });

  return { holes, islands };
}

/** Extract transformed 2D icon shapes matching createIconGeometry placement */
function getIconCutouts(
  svgMarkup: string,
  targetSize: number,
  offsetX: number,
  offsetY: number
): CutoutShapes {
  const loader = new SVGLoader();
  const wrapped = svgMarkup.includes('<svg')
    ? svgMarkup
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${svgMarkup}</svg>`;
  const svgData = loader.parse(wrapped);

  const allShapes: THREE.Shape[] = [];
  const box = new THREE.Box2();
  for (const path of svgData.paths) {
    const shapes = SVGLoader.createShapes(path);
    for (const s of shapes) {
      allShapes.push(s);
      for (const p of s.getPoints(10)) {
        // Note: SVG Y is inverted into Z-up XY space
        box.expandByPoint(new THREE.Vector2(p.x, -p.y));
      }
    }
  }

  if (allShapes.length === 0 || box.isEmpty()) {
    return { holes: [], islands: [] };
  }

  const size = new THREE.Vector2();
  const center = new THREE.Vector2();
  box.getSize(size);
  box.getCenter(center);
  const scale = targetSize / Math.max(size.x, size.y, 0.001);

  return collectShapesAsCutouts(
    allShapes,
    (p) =>
      new THREE.Vector2(
        (p.x - center.x) * scale + offsetX,
        (-p.y - center.y) * scale + offsetY
      ),
    10
  );
}

/** Extract transformed 2D text shapes matching createTextMeshGeometry placement */
function getTextCutouts(
  text: string,
  font: Font,
  fontSize: number,
  offsetX: number,
  offsetY: number
): CutoutShapes {
  const clean = sanitizeTextForFont(text.trim(), font);
  if (!clean) return { holes: [], islands: [] };

  const shapes = font.generateShapes(clean, Math.max(0.5, fontSize));
  if (shapes.length === 0) return { holes: [], islands: [] };

  const box = new THREE.Box2();
  for (const s of shapes) {
    for (const p of s.getPoints(6)) {
      box.expandByPoint(p);
    }
  }
  if (box.isEmpty()) return { holes: [], islands: [] };

  const center = new THREE.Vector2();
  box.getCenter(center);

  return collectShapesAsCutouts(
    shapes,
    (p) => new THREE.Vector2(p.x - center.x + offsetX, p.y - center.y + offsetY),
    6,
    true
  );
}

export function generateLabel(config: LabelConfig): GeneratedLabel {
  const width = Math.max(12, config.width);
  const height = Math.max(6, config.height);
  const baseThickness = Math.max(0.8, config.baseThickness);
  const reliefDepth = Math.max(0.2, Math.min(config.reliefDepth, baseThickness - 0.2));
  const radius = Math.max(0, Math.min(config.cornerRadius, Math.min(width, height) / 2 - 0.2));

  // Determine usable face height (slide-tab has top/bottom retention flanges)
  const isSlideTab = config.mountStyle === 'slide-tab';
  const lipDepth = isSlideTab ? Math.min(Math.max(0.4, config.tabLipDepth), height * 0.22) : 0;
  const lipThickness = isSlideTab
    ? Math.min(Math.max(0.4, config.tabLipThickness), baseThickness - 0.4)
    : 0;
  const faceHeight = Math.max(4, height - lipDepth * 2);

  // 1. BASE GEOMETRY
  let baseGeo: THREE.BufferGeometry;
  let wedgeMidZ = baseThickness;
  let wedgeTiltRad = 0;

  if (config.mountStyle === 'slide-tab') {
    const flangeShape = createRoundedRectShape(width, height, radius);
    const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
      depth: lipThickness,
      bevelEnabled: false,
      curveSegments: 12,
    });

    const faceRadius = Math.max(0.2, radius - 0.3);
    const faceShape = createRoundedRectShape(width, faceHeight, faceRadius);
    const faceGeo = new THREE.ExtrudeGeometry(faceShape, {
      depth: baseThickness - lipThickness,
      bevelEnabled: false,
      curveSegments: 12,
    });
    faceGeo.translate(0, 0, lipThickness);

    baseGeo = mergeSafe([flangeGeo, faceGeo])!;
    flangeGeo.dispose();
    faceGeo.dispose();
  } else if (config.mountStyle === 'angled') {
    baseGeo = createAngledBaseGeometry(width, height, baseThickness, config.wedgeAngle);
    const clampedAngle = Math.min(Math.max(config.wedgeAngle, 0), 20);
    wedgeTiltRad = (clampedAngle * Math.PI) / 180;
    wedgeMidZ = baseThickness + (Math.tan(wedgeTiltRad) * height) / 2;
  } else {
    const plateShape = createRoundedRectShape(width, height, radius);
    baseGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: baseThickness,
      bevelEnabled: false,
      curveSegments: 12,
    });
  }

  const isRealDeboss = config.reliefStyle === 'debossed' && config.mountStyle !== 'angled';
  const isRealInlay = config.reliefStyle === 'inlay' && config.mountStyle !== 'angled';
  const carvesTopLayer = isRealDeboss || isRealInlay;

  // Feature Z offset relative to top surface of face
  let featureStartZ = baseThickness;
  let featureDepth = reliefDepth;
  let featurePreviewLift = 0;
  if (config.reliefStyle === 'embossed') {
    featureStartZ = baseThickness - 0.02;
    featureDepth = reliefDepth + 0.02;
    featurePreviewLift = 0;
  } else if (isRealInlay) {
    // Flush multi-color inlay: fits inside carved pockets in base top layer (ZERO Z-fighting in Bambu/Orca!)
    const floorZ = Math.max(0.4, baseThickness - reliefDepth);
    featureStartZ = floorZ;
    featureDepth = baseThickness - floorZ;
    featurePreviewLift = 0.005;
  } else if (config.reliefStyle === 'inlay') {
    // Angled inlay fallback
    featureStartZ = baseThickness - reliefDepth;
    featureDepth = reliefDepth;
    featurePreviewLift = 0.025;
  } else if (isRealDeboss) {
    // Real carved cavity: colored floor sits at the very bottom of the recess
    const floorZ = Math.max(0.4, baseThickness - reliefDepth);
    featureStartZ = floorZ;
    featureDepth = Math.min(0.18, (baseThickness - floorZ) * 0.35);
    featurePreviewLift = 0.015;
  } else {
    // Angled debossed fallback
    featureStartZ = baseThickness - reliefDepth;
    featureDepth = Math.max(0.15, reliefDepth * 0.45);
    featurePreviewLift = baseThickness - (featureStartZ + featureDepth) + 0.025;
  }

  // Helper to place a flat XY feature geometry onto the top surface (handling angled wedge!)
  const seatOnSurface = (geo: THREE.BufferGeometry) => {
    if (config.mountStyle === 'angled' && wedgeTiltRad > 0) {
      const localZOffset = featureStartZ - baseThickness;
      geo.translate(0, 0, localZOffset);
      geo.rotateX(wedgeTiltRad);
      geo.translate(0, 0, wedgeMidZ);
    } else {
      geo.translate(0, 0, featureStartZ);
    }
    return geo;
  };

  // Track cutouts for real 3D debossing
  const debossHoles: THREE.Path[] = [];
  const debossIslands: THREE.Shape[] = [];

  const sections = Math.min(4, Math.max(1, config.sections ?? 1)) as 1 | 2 | 3 | 4;
  const isSplit = sections > 1;
  const showDividers = isSplit && (config.showDividers ?? true);
  const dividerW = showDividers ? Math.max(0.6, Math.min(1.6, config.borderWidth)) : 0;

  const parts: LabelPart[] = [
    {
      id: 'base',
      name: 'Base Plate',
      color: config.colors.base,
      geometry: baseGeo,
    },
  ];

  // 2. BORDER & DIVIDER GEOMETRY
  const borderPad = config.showBorder ? config.borderWidth : 0;
  const borderGeos: THREE.BufferGeometry[] = [];
  if (config.showBorder) {
    const borderShape = createBorderShape(
      width - 0.2,
      faceHeight - 0.2,
      Math.max(0.2, radius - 0.2),
      config.borderWidth
    );
    if (borderShape) {
      const innerW = width - 0.2 - config.borderWidth * 2;
      const innerH = faceHeight - 0.2 - config.borderWidth * 2;
      if (!carvesTopLayer || (innerW > 2 && innerH > 2)) {
        const borderGeo = new THREE.ExtrudeGeometry(borderShape, {
          depth: featureDepth,
          bevelEnabled: false,
          curveSegments: 10,
        });
        borderGeos.push(borderGeo);
      }
    }
  }

  // Split section geometry coordinates (equal zones inside inner face)
  const splitOuterW = config.showBorder ? width - 0.2 - config.borderWidth * 2 : width;
  const splitOuterH = config.showBorder ? faceHeight - 0.2 - config.borderWidth * 2 : faceHeight;
  const splitZoneW = isSplit ? (splitOuterW - dividerW * (sections - 1)) / sections : splitOuterW;
  const perSectionHoles: THREE.Path[][] = Array.from({ length: sections }, () => []);
  const perSectionIslands: THREE.Shape[][] = Array.from({ length: sections }, () => []);

  // Add vertical divider bars when split
  if (showDividers) {
    const divH = Math.max(2, splitOuterH);
    for (let i = 1; i < sections; i++) {
      const divX = -splitOuterW / 2 + i * splitZoneW + (i - 0.5) * dividerW;
      const divShape = createRoundedRectShape(dividerW, divH, 0);
      const divGeo = new THREE.ExtrudeGeometry(divShape, {
        depth: featureDepth,
        bevelEnabled: false,
        curveSegments: 1,
      });
      divGeo.translate(divX, 0, 0);
      borderGeos.push(divGeo);
    }
  }

  if (borderGeos.length > 0) {
    const mergedBorder = mergeSafe(borderGeos);
    borderGeos.forEach((g) => g.dispose());
    if (mergedBorder) {
      seatOnSurface(mergedBorder);
      parts.push({
        id: 'border',
        name: 'Border Frame',
        color: config.colors.border,
        geometry: mergedBorder,
        previewZOffset: featurePreviewLift,
      });
    }
  }

  // 3. CONTENT LAYOUT (single section OR multi-section split)
  const font = getFont(config.fontChoice);
  let effectivePrimaryFontSize = config.fontSize;
  let effectiveSecondaryFontSize = config.secondaryFontSize;

  if (isSplit) {
    const padSectionX = 1.0;
    const padSectionY = 0.8;
    const textGeos: THREE.BufferGeometry[] = [];
    const zoneAvailW = Math.max(3, splitZoneW - padSectionX * 2);
    const zoneAvailH = Math.max(3, splitOuterH - padSectionY * 2);
    const fallbackTexts = ['A', 'B', 'C', 'D'];
    const labels = config.sectionTexts ?? [];

    let minEffectiveSize = config.fontSize;

    for (let i = 0; i < sections; i++) {
      const zoneCenterX = -splitOuterW / 2 + i * (splitZoneW + dividerW) + splitZoneW / 2;
      const text = (labels[i] ?? fallbackTexts[i] ?? '').trim();
      if (!text) continue;

      let targetSize = config.autoFitText
        ? Math.min(config.fontSize, zoneAvailH * 0.78)
        : config.fontSize;
      let obj = createTextMeshGeometry(text, font, targetSize, featureDepth);
      if (obj && config.autoFitText && obj.width > zoneAvailW) {
        const ratio = zoneAvailW / obj.width;
        targetSize = Math.max(1.2, targetSize * ratio);
        obj.geometry.dispose();
        obj = createTextMeshGeometry(text, font, targetSize, featureDepth);
      }
      if (obj) {
        minEffectiveSize = Math.min(minEffectiveSize, targetSize);
        obj.geometry.translate(zoneCenterX, 0, 0);
        textGeos.push(obj.geometry);
        if (carvesTopLayer) {
          // Cutouts are kept in zone-local coordinates (x=0) because zoneGeo translates by zoneCenterX
          const cut = getTextCutouts(text, font, targetSize, 0, 0);
          perSectionHoles[i].push(...cut.holes);
          perSectionIslands[i].push(...cut.islands);
        }
      }
    }

    effectivePrimaryFontSize = minEffectiveSize;
    effectiveSecondaryFontSize = config.secondaryFontSize;

    const mergedText = mergeSafe(textGeos);
    textGeos.forEach((g) => g.dispose());
    if (mergedText) {
      seatOnSurface(mergedText);
      parts.push({
        id: 'text',
        name: 'Label Text',
        color: config.colors.text,
        geometry: mergedText,
        previewZOffset: featurePreviewLift,
      });
    }
  } else {
  const padX = Math.max(1.6, borderPad + 1.1);
  const padY = Math.max(1.0, borderPad + 0.7);
  const availW = Math.max(6, width - padX * 2);
  const availH = Math.max(3, faceHeight - padY * 2);

  const activeSvg =
    config.iconId === 'custom'
      ? config.customSvg
      : config.iconId !== 'none'
        ? getIconById(config.iconId)?.svgContent ?? null
        : null;

  const hasIcon = Boolean(activeSvg) && config.layoutMode !== 'text-only';

  const primaryStr = config.primaryText.trim();
  const secondaryStr =
    config.showStandardCode && config.secondaryText.trim().length > 0
      ? config.secondaryText.trim()
      : '';

  const isStacked = config.layoutMode === 'stacked';
  const gap = hasIcon && (primaryStr || secondaryStr) ? 1.8 : 0;

  let iconBoxSize = 0;
  let iconX = 0;
  let iconY = 0;
  let textAreaW = availW;
  let textCenterX = 0;
  let textAreaH = availH;
  let textCenterY = 0;

  if (hasIcon) {
    if (isStacked) {
      iconBoxSize = Math.min(availH * 0.48, availW * 0.7) * config.iconScale;
      iconY = availH * 0.24;
      textAreaH = Math.max(2, availH - iconBoxSize - 0.6);
      textCenterY = -availH * 0.24;
    } else {
      iconBoxSize = Math.min(availH * 0.92, availW * 0.34) * config.iconScale;
      iconBoxSize = Math.max(2.2, Math.min(iconBoxSize, availH));
      textAreaW = Math.max(4, availW - iconBoxSize - gap);
      if (config.layoutMode === 'icon-left') {
        iconX = -availW / 2 + iconBoxSize / 2;
        textCenterX = -availW / 2 + iconBoxSize + gap + textAreaW / 2;
      } else {
        iconX = availW / 2 - iconBoxSize / 2;
        textCenterX = -availW / 2 + textAreaW / 2;
      }
    }
  }

  // Create Icon geometry
  if (hasIcon && activeSvg) {
    try {
      const iconGeo = createIconGeometry(activeSvg, iconBoxSize, featureDepth);
      if (iconGeo) {
        iconGeo.translate(iconX, iconY, 0);
        seatOnSurface(iconGeo);
        parts.push({
          id: 'icon',
          name: 'Hardware Icon',
          color: config.colors.icon,
          geometry: iconGeo,
          previewZOffset: featurePreviewLift,
        });
      }
      if (carvesTopLayer) {
        const iconCut = getIconCutouts(activeSvg, iconBoxSize, iconX, iconY);
        debossHoles.push(...iconCut.holes);
        debossIslands.push(...iconCut.islands);
      }
    } catch {
      // Gracefully skip malformed custom SVGs without breaking preview
    }
  }

  // Create Text geometry (primary + optional secondary)
  const textGeos: THREE.BufferGeometry[] = [];
  const hasPrimary = primaryStr.length > 0;
  const hasSecondary = secondaryStr.length > 0;

  if (hasPrimary || hasSecondary) {
    const lineGap = hasPrimary && hasSecondary ? 0.65 : 0;

    let primaryObj: { geometry: THREE.BufferGeometry; width: number; height: number } | null = null;
    let secondaryObj: { geometry: THREE.BufferGeometry; width: number; height: number } | null = null;

    if (hasPrimary) {
      let targetSize = config.fontSize;
      if (config.autoFitText) {
        const maxH = hasSecondary ? textAreaH * 0.62 : textAreaH * 0.85;
        targetSize = Math.min(targetSize, maxH);
      }
      primaryObj = createTextMeshGeometry(primaryStr, font, targetSize, featureDepth);
      if (primaryObj && config.autoFitText && primaryObj.width > textAreaW) {
        const ratio = textAreaW / primaryObj.width;
        targetSize = Math.max(1.2, targetSize * ratio);
        primaryObj.geometry.dispose();
        primaryObj = createTextMeshGeometry(primaryStr, font, targetSize, featureDepth);
      }
      effectivePrimaryFontSize = targetSize;
    }

    if (hasSecondary) {
      let targetSub = config.secondaryFontSize;
      if (config.autoFitText) {
        const maxSubH = hasPrimary ? textAreaH * 0.28 : textAreaH * 0.7;
        targetSub = Math.min(targetSub, maxSubH);
      }
      secondaryObj = createTextMeshGeometry(secondaryStr, font, targetSub, featureDepth);
      if (secondaryObj && config.autoFitText && secondaryObj.width > textAreaW) {
        const ratio = textAreaW / secondaryObj.width;
        targetSub = Math.max(1.0, targetSub * ratio);
        secondaryObj.geometry.dispose();
        secondaryObj = createTextMeshGeometry(secondaryStr, font, targetSub, featureDepth);
      }
      effectiveSecondaryFontSize = targetSub;
    }

    if (primaryObj && secondaryObj) {
      const totalH = primaryObj.height + lineGap + secondaryObj.height;
      const primaryY = textCenterY + totalH / 2 - primaryObj.height / 2;
      const secondaryY = textCenterY - totalH / 2 + secondaryObj.height / 2;

      primaryObj.geometry.translate(textCenterX, primaryY, 0);
      secondaryObj.geometry.translate(textCenterX, secondaryY, 0);
      textGeos.push(primaryObj.geometry, secondaryObj.geometry);

      if (carvesTopLayer) {
        const pCut = getTextCutouts(primaryStr, font, effectivePrimaryFontSize, textCenterX, primaryY);
        const sCut = getTextCutouts(
          secondaryStr,
          font,
          effectiveSecondaryFontSize,
          textCenterX,
          secondaryY
        );
        debossHoles.push(...pCut.holes, ...sCut.holes);
        debossIslands.push(...pCut.islands, ...sCut.islands);
      }
    } else if (primaryObj) {
      primaryObj.geometry.translate(textCenterX, textCenterY, 0);
      textGeos.push(primaryObj.geometry);

      if (carvesTopLayer) {
        const pCut = getTextCutouts(
          primaryStr,
          font,
          effectivePrimaryFontSize,
          textCenterX,
          textCenterY
        );
        debossHoles.push(...pCut.holes);
        debossIslands.push(...pCut.islands);
      }
    } else if (secondaryObj) {
      secondaryObj.geometry.translate(textCenterX, textCenterY, 0);
      textGeos.push(secondaryObj.geometry);

      if (carvesTopLayer) {
        const sCut = getTextCutouts(
          secondaryStr,
          font,
          effectiveSecondaryFontSize,
          textCenterX,
          textCenterY
        );
        debossHoles.push(...sCut.holes);
        debossIslands.push(...sCut.islands);
      }
    }

    const mergedText = mergeSafe(textGeos);
    textGeos.forEach((g) => g.dispose());

    if (mergedText) {
      seatOnSurface(mergedText);
      parts.push({
        id: 'text',
        name: 'Label Text',
        color: config.colors.text,
        geometry: mergedText,
        previewZOffset: featurePreviewLift,
      });
    }
  }
  } // end single-section layout

  // If real 3D inlay or debossing, rebuild baseGeo with actual carved pockets in the top relief layer!
  if (carvesTopLayer) {
    const floorZ = Math.max(0.4, baseThickness - reliefDepth);
    const carveDepth = baseThickness - floorZ;
    const debossBaseGeos: THREE.BufferGeometry[] = [];

    if (config.mountStyle === 'slide-tab') {
      const flangeShape = createRoundedRectShape(width, height, radius);
      const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
        depth: lipThickness,
        bevelEnabled: false,
        curveSegments: 12,
      });
      debossBaseGeos.push(flangeGeo);

      const faceRadius = Math.max(0.2, radius - 0.3);
      if (floorZ > lipThickness) {
        const floorFaceShape = createRoundedRectShape(width, faceHeight, faceRadius);
        const floorFaceGeo = new THREE.ExtrudeGeometry(floorFaceShape, {
          depth: floorZ - lipThickness + 0.01,
          bevelEnabled: false,
          curveSegments: 12,
        });
        floorFaceGeo.translate(0, 0, Math.max(0, lipThickness - 0.01));
        debossBaseGeos.push(floorFaceGeo);
      }

      if (isSplit) {
        // Build one separate top slab per section leaving clean channels for divider bars
        for (let i = 0; i < sections; i++) {
          const zoneCenterX = -splitOuterW / 2 + i * (splitZoneW + dividerW) + splitZoneW / 2;
          const zoneShape = createRoundedRectShape(splitZoneW, splitOuterH, 0.2);
          zoneShape.holes.push(...perSectionHoles[i]);
          const zoneGeo = new THREE.ExtrudeGeometry(zoneShape, {
            depth: carveDepth + 0.01,
            bevelEnabled: false,
            curveSegments: 8,
          });
          zoneGeo.translate(zoneCenterX, 0, Math.max(0, floorZ - 0.01));
          debossBaseGeos.push(zoneGeo);

          for (const island of perSectionIslands[i]) {
            const islandGeo = new THREE.ExtrudeGeometry(island, {
              depth: carveDepth + 0.01,
              bevelEnabled: false,
              curveSegments: 8,
            });
            islandGeo.translate(zoneCenterX, 0, Math.max(0, floorZ - 0.01));
            debossBaseGeos.push(islandGeo);
          }
        }
      } else {
        const topW = config.showBorder ? width - 0.2 - config.borderWidth * 2 : width;
        const topH = config.showBorder ? faceHeight - 0.2 - config.borderWidth * 2 : faceHeight;
        const topR = Math.max(0.1, faceRadius - (config.showBorder ? config.borderWidth : 0));
        const topFaceShape = createRoundedRectShape(topW, topH, topR);
        topFaceShape.holes.push(...debossHoles);

        const topFaceGeo = new THREE.ExtrudeGeometry(topFaceShape, {
          depth: carveDepth + 0.01,
          bevelEnabled: false,
          curveSegments: 10,
        });
        topFaceGeo.translate(0, 0, Math.max(0, floorZ - 0.01));
        debossBaseGeos.push(topFaceGeo);
      }
    } else {
      // flat plate
      const floorShape = createRoundedRectShape(width, height, radius);
      const floorGeo = new THREE.ExtrudeGeometry(floorShape, {
        depth: floorZ,
        bevelEnabled: false,
        curveSegments: 12,
      });
      debossBaseGeos.push(floorGeo);

      if (isSplit) {
        for (let i = 0; i < sections; i++) {
          const zoneCenterX = -splitOuterW / 2 + i * (splitZoneW + dividerW) + splitZoneW / 2;
          const zoneShape = createRoundedRectShape(splitZoneW, splitOuterH, 0.2);
          zoneShape.holes.push(...perSectionHoles[i]);
          const zoneGeo = new THREE.ExtrudeGeometry(zoneShape, {
            depth: carveDepth + 0.01,
            bevelEnabled: false,
            curveSegments: 8,
          });
          zoneGeo.translate(zoneCenterX, 0, Math.max(0, floorZ - 0.01));
          debossBaseGeos.push(zoneGeo);

          for (const island of perSectionIslands[i]) {
            const islandGeo = new THREE.ExtrudeGeometry(island, {
              depth: carveDepth + 0.01,
              bevelEnabled: false,
              curveSegments: 8,
            });
            islandGeo.translate(zoneCenterX, 0, Math.max(0, floorZ - 0.01));
            debossBaseGeos.push(islandGeo);
          }
        }
      } else {
        const topW = config.showBorder ? width - 0.2 - config.borderWidth * 2 : width;
        const topH = config.showBorder ? height - 0.2 - config.borderWidth * 2 : height;
        const topR = Math.max(0.1, radius - (config.showBorder ? config.borderWidth : 0));
        const topFaceShape = createRoundedRectShape(topW, topH, topR);
        topFaceShape.holes.push(...debossHoles);

        const topFaceGeo = new THREE.ExtrudeGeometry(topFaceShape, {
          depth: carveDepth,
          bevelEnabled: false,
          curveSegments: 10,
        });
        topFaceGeo.translate(0, 0, floorZ);
        debossBaseGeos.push(topFaceGeo);
      }
    }

    // Add positive islands (centers of O, D, A, hex nut, washer, etc.)
    for (const island of debossIslands) {
      const islandGeo = new THREE.ExtrudeGeometry(island, {
        depth: carveDepth,
        bevelEnabled: false,
        curveSegments: 8,
      });
      islandGeo.translate(0, 0, floorZ);
      debossBaseGeos.push(islandGeo);
    }

    const carvedBase = mergeSafe(debossBaseGeos);
    debossBaseGeos.forEach((g) => g.dispose());
    if (carvedBase) {
      baseGeo.dispose();
      parts[0].geometry = carvedBase;
    }
  }

  const totalThickness =
    config.mountStyle === 'angled'
      ? baseThickness + Math.tan(wedgeTiltRad) * height + (config.reliefStyle === 'embossed' ? reliefDepth : 0)
      : config.reliefStyle === 'embossed'
        ? baseThickness + reliefDepth
        : baseThickness;

  return {
    parts,
    dimensions: { width, height, totalThickness },
    faceHeight,
    effectivePrimaryFontSize,
    effectiveSecondaryFontSize,
  };
}
