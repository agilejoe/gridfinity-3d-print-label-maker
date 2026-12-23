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

/**
 * Generate a multi-part 3MF Blob ready for Bambu Studio / OrcaSlicer / PrusaSlicer
 * with separate named objects and assigned filament colors.
 */
export async function generate3MFBlob(label: GeneratedLabel, assemblyName: string): Promise<Blob> {
  const zip = new JSZip();

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />
</Relationships>`;

  const modelXml = build3mfXml(label.parts, assemblyName);

  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('3D/3dmodel.model', modelXml);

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
  openInOrca = true
): Promise<void> {
  const blob = await generate3MFBlob(label, filenameBase);
  const filename = `${sanitizeFilename(filenameBase)}.3mf`;

  if (await sendFileToOrcaHost(blob, filename, '3mf', openInOrca)) {
    return;
  }
  triggerDownload(blob, filename);
}
