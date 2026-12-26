import JSZip from 'jszip';
import { DEFAULT_CONFIG } from '../src/data/presets';
import { generateLabel } from '../src/lib/geometry';
import { generate3MFBlob } from '../src/lib/export';
import { DEFAULT_BATCH_LAYOUT, generateBatchPlate, previewBulkLabels } from '../src/lib/batch';
import { LabelConfig } from '../src/types';

let passed = 0;
let failed = 0;

function assert(name: string, ok: boolean, detail = '') {
  if (ok) {
    passed++;
    console.log(`PASS  ${name}${detail ? ` (${detail})` : ''}`);
  } else {
    failed++;
    console.error(`FAIL  ${name}${detail ? `: ${detail}` : ''}`);
  }
}

function countNonManifoldEdges(xmlMesh: string): { total: number; open: number; over: number } {
  const tris = [...xmlMesh.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].map((t) => [
    +t[1],
    +t[2],
    +t[3],
  ]);
  const counts = new Map<string, number>();
  for (const [a, b, c] of tris) {
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = u < v ? `${u},${v}` : `${v},${u}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
  }
  let open = 0;
  let over = 0;
  for (const c of counts.values()) {
    if (c === 1) open++;
    else if (c > 2) over++;
  }
  return { total: open + over, open, over };
}

async function inspect3MF(label: ReturnType<typeof generateLabel>, name: string, cfg: LabelConfig) {
  const blob = await generate3MFBlob(label, name, {
    embedPrintSettings: cfg.embedPrintSettings,
    reliefStyle: cfg.reliefStyle,
  });
  const ab = await blob.arrayBuffer();
  const zip = await JSZip.loadAsync(ab);
  const modelXml = await zip.file('3D/3dmodel.model')?.async('string');
  const settingsXml = await zip.file('Metadata/model_settings.config')?.async('string');

  const meshes: { id: string; partName: string; bad: { total: number; open: number; over: number } }[] = [];
  if (modelXml) {
    const objRe = /<object id="(\d+)" name="([^"]+)"[^>]*>[\s\S]*?<mesh>([\s\S]*?)<\/mesh>/g;
    let m: RegExpExecArray | null;
    while ((m = objRe.exec(modelXml)) !== null) {
      meshes.push({
        id: m[1],
        partName: m[2],
        bad: countNonManifoldEdges(m[3]),
      });
    }
  }
  return { modelXml, settingsXml, meshes };
}

async function main() {
  // 1. Geometry + 3MF regression matrix
  const matrix: { label: string; patch: Partial<LabelConfig> }[] = [
    { label: 'Default 1U Slide-in Flush Inlay (M3x12 / DIN 912)', patch: {} },
    { label: '1U Flat Plate Flush Inlay', patch: { mountStyle: 'flat', reliefStyle: 'inlay' } },
    { label: '1U Slide-in Debossed', patch: { mountStyle: 'slide-tab', reliefStyle: 'debossed' } },
    { label: '1U Flat Plate Debossed', patch: { mountStyle: 'flat', reliefStyle: 'debossed' } },
    {
      label: '1U Flat Plate Embossed (1-color)',
      patch: {
        mountStyle: 'flat',
        reliefStyle: 'embossed',
        colors: { base: '#64748b', text: '#64748b', icon: '#64748b', border: '#64748b' },
      },
    },
    {
      label: '2U Slide-in Inlay (HEX KEYS / hex-key)',
      patch: {
        binPreset: '2U',
        width: 78,
        height: 12,
        iconId: 'hex-key',
        primaryText: 'HEX KEYS',
        secondaryText: '1.5 - 6mm',
      },
    },
    {
      label: '1U Hex Nut Inlay (island preservation)',
      patch: { iconId: 'hex-nut', primaryText: 'M3 NUT', secondaryText: 'DIN 934' },
    },
    {
      label: '1U Flat Washer Debossed (island preservation)',
      patch: {
        reliefStyle: 'debossed',
        iconId: 'flat-washer',
        primaryText: 'M3 WASH',
        secondaryText: 'DIN 125',
      },
    },
    {
      label: '1U Split 2 Sections Flush Inlay (M3x8 | M3x12)',
      patch: {
        sections: 2,
        sectionTexts: ['M3x8', 'M3x12'],
        showDividers: true,
        reliefStyle: 'inlay',
      },
    },
    {
      label: '1U Split 2 Sections Raised (NUT | WASH)',
      patch: {
        sections: 2,
        sectionTexts: ['NUT', 'WASH'],
        showDividers: true,
        reliefStyle: 'embossed',
        mountStyle: 'flat',
      },
    },
    {
      label: '1U Split 2 Sections Carved In',
      patch: {
        sections: 2,
        sectionTexts: ['M3', 'M4'],
        showDividers: true,
        reliefStyle: 'debossed',
        mountStyle: 'slide-tab',
      },
    },
    {
      label: '2U Split 3 Sections Flush Inlay',
      patch: {
        binPreset: '2U',
        width: 78,
        sections: 3,
        sectionTexts: ['M3x8', 'M3x12', 'M3x16'],
        showDividers: true,
        reliefStyle: 'inlay',
      },
    },
  ];

  for (const tc of matrix) {
    const cfg: LabelConfig = {
      ...DEFAULT_CONFIG,
      ...tc.patch,
      colors: { ...DEFAULT_CONFIG.colors, ...(tc.patch.colors ?? {}) },
    };
    const generated = generateLabel(cfg);
    assert(`${tc.label}: generates parts`, generated.parts.length >= 2, `${generated.parts.length} parts`);
    assert(
      `${tc.label}: Z-up non-negative bounds`,
      generated.parts.every((p) => {
        p.geometry.computeBoundingBox();
        return (p.geometry.boundingBox?.min.z ?? -1) >= -0.05;
      })
    );

    const { modelXml, settingsXml, meshes } = await inspect3MF(generated, tc.label, cfg);
    assert(`${tc.label}: 3MF contains model & model_settings.config`, Boolean(modelXml && settingsXml));

    const badSummary = meshes
      .filter((m) => m.bad.total > 0)
      .map((m) => `${m.partName}=${m.bad.total}(open:${m.bad.open},over:${m.bad.over})`)
      .join(', ');
    assert(
      `${tc.label}: 0 non-manifold edges`,
      badSummary.length === 0,
      badSummary || `${meshes.length} clean meshes`
    );

    // Check embedded print settings behavior
    if (settingsXml && cfg.embedPrintSettings) {
      assert(
        `${tc.label}: embeds Arachne & wall_loops`,
        settingsXml.includes('key="wall_generator" value="arachne"') &&
          settingsXml.includes('key="wall_loops" value="3"')
      );
      if (cfg.reliefStyle === 'embossed') {
        assert(`${tc.label}: embossed skips ironing`, !settingsXml.includes('key="ironing_type"'));
      } else {
        assert(
          `${tc.label}: ${cfg.reliefStyle} includes top ironing`,
          settingsXml.includes('key="ironing_type" value="top"')
        );
      }
    }

    generated.parts.forEach((p) => p.geometry.dispose());
  }

  // 2. Check embedPrintSettings=false omits overrides
  {
    const cfg: LabelConfig = { ...DEFAULT_CONFIG, embedPrintSettings: false };
    const generated = generateLabel(cfg);
    const { settingsXml } = await inspect3MF(generated, 'no-overrides', cfg);
    assert(
      'embedPrintSettings=false omits overrides',
      Boolean(settingsXml && !settingsXml.includes('wall_generator') && !settingsXml.includes('ironing_type'))
    );
    generated.parts.forEach((p) => p.geometry.dispose());
  }

  // 3. Batch bulk parser regression tests
  const sample = [
    'M3x8',
    'M3x10, DIN 912',
    'M3x12, socket-head',
    'M3x16, , hex-bolt',
    'M3 NUT, DIN 934, hex-nut',
    'BAD, nonexistent-icon-id',
  ].join('\n');
  const rows = previewBulkLabels(sample, DEFAULT_CONFIG);
  assert('Bulk parser parses all 6 lines', rows.length === 6, `got ${rows.length}`);
  assert(
    'Smart 2-col icon match (M3x12, socket-head)',
    rows[2].iconMatched &&
      rows[2].item.config.iconId === 'socket-head' &&
      rows[2].item.config.showStandardCode === false
  );
  assert(
    'Explicit empty subtitle (M3x16, , hex-bolt)',
    rows[3].iconMatched &&
      rows[3].item.config.iconId === 'hex-bolt' &&
      rows[3].item.config.secondaryText === ''
  );
  assert(
    'Unknown icon token flagged in 3rd-column format',
    previewBulkLabels('BAD, , nonexistent-icon-id', DEFAULT_CONFIG)[0].iconMatched === false
  );

  // Pipe-delimited multi-section bulk syntax
  const splitRows = previewBulkLabels(
    ['M3x8 | M3x12', 'M3x8|M3x12|', 'A | B | C | D | E', 'M3x16, DIN 912, socket-head'].join('\n'),
    { ...DEFAULT_CONFIG, sections: 2 }
  );
  assert(
    'Pipe split parses 2 sections (M3x8 | M3x12) with dividers on and clean primaryText',
    splitRows[0].sectionCount === 2 &&
      splitRows[0].item.config.sections === 2 &&
      splitRows[0].item.config.primaryText === 'M3x8' &&
      splitRows[0].item.config.sectionTexts?.[0] === 'M3x8' &&
      splitRows[0].item.config.sectionTexts?.[1] === 'M3x12' &&
      splitRows[0].item.config.showDividers === true &&
      splitRows[0].item.config.iconId === 'none'
  );
  assert(
    'Trailing empty pipe ignored (M3x8|M3x12| -> 2 sections)',
    splitRows[1].sectionCount === 2 && !splitRows[1].tooManySections
  );
  assert(
    'More than 4 pipe sections capped at 4 and flagged',
    splitRows[2].sectionCount === 4 && splitRows[2].tooManySections
  );
  assert(
    'Whole label stays 1 section even when editor is set to 2 sections',
    splitRows[3].sectionCount === 1 && splitRows[3].item.config.sections === 1
  );

  // 4. Batch plate packing (6x 1U labels on 330x320 Auto should NOT collapse to 1 skinny row)
  const sixItems = previewBulkLabels(
    [
      'M3x8, DIN 912, socket-head',
      'M3x10, DIN 912, socket-head',
      'M3x12, DIN 912, socket-head',
      'M3x16, DIN 912, socket-head',
      'M3 NUT, DIN 934, hex-nut',
      'M3 WASH, DIN 125, flat-washer',
    ].join('\n'),
    DEFAULT_CONFIG
  ).map((r) => r.item);

  const plate = generateBatchPlate(sixItems, {
    ...DEFAULT_BATCH_LAYOUT,
    plateWidth: 330,
    plateDepth: 320,
    maxColumns: 0,
  });
  assert('Batch Auto packing uses multiple rows for 6x 1U', plate.rowCount >= 2, `${plate.rowCount} rows`);
  assert('Batch Auto packing fits plate', plate.fitsOnPlate, `${plate.usedWidth}x${plate.usedDepth} mm`);
  plate.label.parts.forEach((p) => p.geometry.dispose());

  console.log(`\nModel verification summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
