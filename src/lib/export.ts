import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import JSZip from 'jszip';
import { GeneratedLabel, LabelPart } from './geometry';
import { sendFileToOrcaHost } from './orcaBridge';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'gridfinity-label';
}

/** Export combined binary STL (Z-up, millimeters, flat on Z=0) */
export async function exportToSTL(
  label: GeneratedLabel,
  filenameBase: string,
  openInOrca = true
): Promise<void> {
  const group = new THREE.Group();
  for (const part of label.parts) {
    const mesh = new THREE.Mesh(part.geometry);
    group.add(mesh);
  }
  const exporter = new STLExporter();
  const dataView = exporter.parse(group, { binary: true });
  const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength).slice();
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const filename = `${sanitizeFilename(filenameBase)}.stl`;

  if (await sendFileToOrcaHost(blob, filename, 'stl', openInOrca)) {
    return;
  }
  triggerDownload(blob, filename);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hexTo3mfColor(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 6) return `#${clean.toUpperCase()}FF`;
  if (clean.length === 3) {
    const [r, g, b] = clean;
    return `#${r}${r}${g}${g}${b}${b}FF`.toUpperCase();
  }
  return '#CCCCCCFF';
}

function extractIndexedMesh(geometry: THREE.BufferGeometry): {
  vertices: [number, number, number][];
  triangles: [number, number, number][];
} {
  const pos = geometry.getAttribute('position');
  const index = geometry.getIndex();

  const vertices: [number, number, number][] = [];
  const vertMap = new Map<string, number>();

  const getOrAdd = (x: number, y: number, z: number): number => {
    const rx = Math.round(x * 10000) / 10000;
    const ry = Math.round(y * 10000) / 10000;
    const rz = Math.round(z * 10000) / 10000;
    const key = `${rx},${ry},${rz}`;
    const existing = vertMap.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push([rx, ry, rz]);
    vertMap.set(key, idx);
    return idx;
  };

  const triangles: [number, number, number][] = [];
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);

  for (let i = 0; i < triCount; i++) {
    const a = index ? index.getX(i * 3) : i * 3;
    const b = index ? index.getX(i * 3 + 1) : i * 3 + 1;
    const c = index ? index.getX(i * 3 + 2) : i * 3 + 2;

    const v1 = getOrAdd(pos.getX(a), pos.getY(a), pos.getZ(a));
    const v2 = getOrAdd(pos.getX(b), pos.getY(b), pos.getZ(b));
    const v3 = getOrAdd(pos.getX(c), pos.getY(c), pos.getZ(c));

    // Skip degenerate triangles
    if (v1 !== v2 && v2 !== v3 && v3 !== v1) {
      triangles.push([v1, v2, v3]);
    }
  }

  return { vertices, triangles };
}

function build3mfXml(parts: LabelPart[], assemblyName: string): string {
  const matId = 1;
  const baseMaterialsXml = parts
    .map(
      (part) =>
        `      <base name="${escapeXml(part.name)}" displaycolor="${hexTo3mfColor(part.color)}" />`
    )
    .join('\n');

  const objectXmlBlocks: string[] = [];
  const componentRefs: string[] = [];

  parts.forEach((part, idx) => {
    const objectId = idx + 2;
    const { vertices, triangles } = extractIndexedMesh(part.geometry);
    if (triangles.length === 0) return;

    const vertsXml = vertices
      .map(([x, y, z]) => `          <vertex x="${x}" y="${y}" z="${z}" />`)
      .join('\n');
    const trisXml = triangles
      .map(([v1, v2, v3]) => `          <triangle v1="${v1}" v2="${v2}" v3="${v3}" />`)
      .join('\n');

    objectXmlBlocks.push(`    <object id="${objectId}" name="${escapeXml(part.name)}" type="model" pid="${matId}" pindex="${idx}">
      <mesh>
        <vertices>
${vertsXml}
        </vertices>
        <triangles>
${trisXml}
        </triangles>
      </mesh>
    </object>`);

    componentRefs.push(`        <component objectid="${objectId}" />`);
  });

  const assemblyId = parts.length + 10;

  return `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
  <metadata name="Title">${escapeXml(assemblyName)}</metadata>
  <metadata name="Application">Gridfinity 3D Print Label Maker</metadata>
  <resources>
    <basematerials id="${matId}">
${baseMaterialsXml}
    </basematerials>
${objectXmlBlocks.join('\n')}
    <object id="${assemblyId}" name="${escapeXml(assemblyName)}" type="model">
      <components>
${componentRefs.join('\n')}
      </components>
    </object>
  </resources>
  <build>
    <item objectid="${assemblyId}" />
  </build>
</model>`;
}

function buildModelSettingsConfig(
  parts: LabelPart[],
  assemblyId: number,
  assemblyName: string,
  extruderByPartIdx: number[],
  embedPrintSettings: boolean,
  reliefStyle: 'embossed' | 'inlay' | 'debossed' = 'inlay'
): string {
  const partBlocks = parts
    .map((part, idx) => {
      const objectId = idx + 2;
      const extruder = extruderByPartIdx[idx] ?? 1;
      return `    <part id="${objectId}" subtype="normal_part">
      <metadata key="name" value="${escapeXml(part.name)}"/>
      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
      <metadata key="extruder" value="${extruder}"/>
    </part>`;
    })
    .join('\n');

  const printOverrides = embedPrintSettings
    ? `
    <metadata key="wall_generator" value="arachne"/>
    <metadata key="detect_thin_wall" value="1"/>
    <metadata key="wall_loops" value="3"/>
    <metadata key="top_shell_layers" value="4"/>
    <metadata key="top_surface_pattern" value="monotonic"/>
    <metadata key="elefant_foot_compensation" value="0.15"/>${
      reliefStyle !== 'embossed'
        ? `
    <metadata key="ironing_type" value="top"/>
    <metadata key="ironing_flow" value="10%"/>
    <metadata key="ironing_spacing" value="0.15"/>`
        : ''
    }`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="${assemblyId}">
    <metadata key="name" value="${escapeXml(assemblyName)}"/>
    <metadata key="extruder" value="1"/>${printOverrides}
${partBlocks}
  </object>
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value=""/>
    <metadata key="locked" value="false"/>
    <model_instance>
      <metadata key="object_id" value="${assemblyId}"/>
      <metadata key="instance_id" value="0"/>
      <metadata key="identify_id" value="1"/>
    </model_instance>
  </plate>
</config>`;
}

/** Assign 1-based extruder slot numbers grouped by unique hex color */
function assignExtrudersByColor(parts: LabelPart[]): {
  extruderByPartIdx: number[];
  filamentColors: string[];
} {
  const colorToExtruder = new Map<string, number>();
  const filamentColors: string[] = [];
  const extruderByPartIdx: number[] = [];

  for (const part of parts) {
    const hex = part.color.toUpperCase();
    let slot = colorToExtruder.get(hex);
    if (slot === undefined) {
      slot = filamentColors.length + 1;
      colorToExtruder.set(hex, slot);
      filamentColors.push(hex);
    }
    extruderByPartIdx.push(slot);
  }

  return { extruderByPartIdx, filamentColors };
}

/**
 * Generate a multi-part 3MF Blob ready for OrcaSlicer / Bambu Studio / PrusaSlicer
 * with separate named objects, assigned filament colors, and Metadata/model_settings.config
 * so multi-color extruders map automatically on import.
 */
export interface Export3MFOptions {
  embedPrintSettings?: boolean;
  reliefStyle?: 'embossed' | 'inlay' | 'debossed';
}

export async function generate3MFBlob(
  label: GeneratedLabel,
  assemblyName: string,
  options: Export3MFOptions = {}
): Promise<Blob> {
  const zip = new JSZip();

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />
  <Default Extension="config" ContentType="text/xml" />
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />
</Relationships>`;

  const modelXml = build3mfXml(label.parts, assemblyName);
  const assemblyId = label.parts.length + 10;
  const { extruderByPartIdx } = assignExtrudersByColor(label.parts);
  const modelSettingsXml = buildModelSettingsConfig(
    label.parts,
    assemblyId,
    assemblyName,
    extruderByPartIdx,
    options.embedPrintSettings ?? true,
    options.reliefStyle ?? 'inlay'
  );

  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('3D/3dmodel.model', modelXml);
  zip.file('Metadata/model_settings.config', modelSettingsXml);

  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    mimeType: 'model/3mf',
  });
}

export async function exportTo3MF(
  label: GeneratedLabel,
  filenameBase: string,
  openInOrca = true,
  options: Export3MFOptions = {}
): Promise<void> {
  const blob = await generate3MFBlob(label, filenameBase, options);
  const filename = `${sanitizeFilename(filenameBase)}.3mf`;

  if (await sendFileToOrcaHost(blob, filename, '3mf', openInOrca)) {
    return;
  }
  triggerDownload(blob, filename);
}
