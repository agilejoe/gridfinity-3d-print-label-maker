import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_CONFIG, QUICK_TEMPLATES } from './data/presets';
import { HardwareIcon, LabelConfig } from './types';
import { generateLabel } from './lib/geometry';
import { exportTo3MF, exportToSTL } from './lib/export';
import { isRunningInOrcaSlicer, onOrcaMessage } from './lib/orcaBridge';
import { evaluatePrintability } from './lib/printability';
import { ControlsPanel } from './components/ControlsPanel';
import { LabelViewport } from './components/LabelViewport';
import {
  Download,
  Box,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Ruler,
  Printer,
} from 'lucide-react';

const STORAGE_KEY = 'gridfinity-3d-label-config-v1';

function loadInitialConfig(): LabelConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_CONFIG;
    const parsed = JSON.parse(saved) as Partial<LabelConfig>;
    const validFonts = ['atkinson_bold', 'b612_bold', 'barlow_condensed_bold'];
    const fontChoice =
      parsed.fontChoice && validFonts.includes(parsed.fontChoice)
        ? parsed.fontChoice
        : DEFAULT_CONFIG.fontChoice;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      fontChoice,
      colors: {
        ...DEFAULT_CONFIG.colors,
        ...(parsed.colors ?? {}),
      },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function App() {
  const [config, setConfig] = useState<LabelConfig>(loadInitialConfig);
  const [exporting, setExporting] = useState<'stl' | '3mf' | 'plate' | null>(null);
  const [orcaNotice, setOrcaNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const inOrca = useMemo(() => isRunningInOrcaSlicer(), []);

  useEffect(() => {
    if (!inOrca) return;
    return onOrcaMessage((msg) => {
      if (msg.type === 'saved') {
        setOrcaNotice({
          kind: 'ok',
          text: msg.opened
            ? `Added ${msg.filename} to build plate`
            : `Saved ${msg.filename} → ${msg.path}`,
        });
        setTimeout(() => setOrcaNotice(null), 5000);
      } else if (msg.type === 'save_failed') {
        setOrcaNotice({
          kind: 'error',
          text: `Save failed: ${msg.error ?? 'Unknown error'}`,
        });
        setTimeout(() => setOrcaNotice(null), 6000);
      }
    });
  }, [inOrca]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues
    }
  }, [config]);

  const generatedLabel = useMemo(() => generateLabel(config), [config]);

  // Dispose geometries when replaced or unmounted
  useEffect(() => {
    return () => {
      generatedLabel.parts.forEach((p) => p.geometry.dispose());
    };
  }, [generatedLabel]);

  const printabilityChecks = useMemo(
    () =>
      evaluatePrintability({
        ...config,
        fontSize: generatedLabel.effectivePrimaryFontSize,
        secondaryFontSize: generatedLabel.effectiveSecondaryFontSize,
      }),
    [config, generatedLabel.effectivePrimaryFontSize, generatedLabel.effectiveSecondaryFontSize]
  );

  const warningCount = printabilityChecks.filter((c) => c.level === 'warn').length;

  const updateConfig = (patch: Partial<LabelConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const updateColor = (key: keyof LabelConfig['colors'], value: string) => {
    setConfig((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: value },
    }));
  };

  const handleSelectIcon = (icon: HardwareIcon) => {
    setConfig((prev) => ({
      ...prev,
      iconId: icon.id,
      layoutMode: prev.layoutMode === 'text-only' ? 'icon-left' : prev.layoutMode,
      secondaryText: icon.standard ? icon.standard : prev.secondaryText,
      standardCode: icon.standard ?? '',
    }));
  };

  const filenameBase = `gridfinity-${config.binPreset}-${config.primaryText || 'label'}`;

  const handleExportSTL = async () => {
    setExporting('stl');
    try {
      await exportToSTL(generatedLabel, filenameBase, !inOrca);
    } finally {
      setTimeout(() => setExporting(null), 250);
    }
  };

  const handleExport3MF = async () => {
    setExporting('3mf');
    try {
      await exportTo3MF(generatedLabel, filenameBase, !inOrca);
    } finally {
      setTimeout(() => setExporting(null), 250);
    }
  };

  const handleAddToBuildPlate = async () => {
    setExporting('plate');
    try {
      await exportTo3MF(generatedLabel, filenameBase, true);
    } finally {
      setTimeout(() => setExporting(null), 350);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Top Header Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20">
            <Box className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">
              Gridfinity 3D Print Label Maker
            </h1>
            <p className="text-[11px] text-zinc-400">
              Multi-color 3MF &amp; STL generator · Tuned for {config.nozzleDiameter} mm nozzle
            </p>
          </div>
        </div>

        {/* Quick Templates */}
        <div className="hidden items-center gap-1.5 xl:flex">
          <span className="mr-1 text-[11px] font-medium text-zinc-500">Templates:</span>
          {QUICK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              onClick={() => updateConfig(tpl.patch)}
              title={tpl.description}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              {tpl.name}
            </button>
          ))}
        </div>

        {/* Export Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setConfig(DEFAULT_CONFIG)}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            title="Reset to defaults"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            onClick={handleExportSTL}
            disabled={exporting !== null}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-700 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting === 'stl' ? 'Exporting...' : 'Export STL'}
          </button>
          <button
            onClick={handleExport3MF}
            disabled={exporting !== null}
            className={
              inOrca
                ? 'flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-700 disabled:opacity-60'
                : 'flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-60'
            }
          >
            <Download className="h-3.5 w-3.5" />
            {exporting === '3mf' ? 'Building 3MF...' : inOrca ? 'Save 3MF' : 'Export 3MF (AMS)'}
          </button>
          {inOrca && (
            <button
              onClick={handleAddToBuildPlate}
              disabled={exporting !== null}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-60"
            >
              <Printer className="h-3.5 w-3.5" />
              {exporting === 'plate' ? 'Adding...' : 'Add to Build Plate'}
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <ControlsPanel
          config={config}
          effectivePrimaryFontSize={generatedLabel.effectivePrimaryFontSize}
          effectiveSecondaryFontSize={generatedLabel.effectiveSecondaryFontSize}
          onChange={updateConfig}
          onColorChange={updateColor}
          onSelectIcon={handleSelectIcon}
        />

        <main className="relative flex min-h-[360px] flex-1 flex-col overflow-hidden">
          {orcaNotice && (
            <div
              className={`absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md ${
                orcaNotice.kind === 'error'
                  ? 'border-red-500/40 bg-red-950/90 text-red-200'
                  : 'border-emerald-500/40 bg-zinc-900/95 text-emerald-300'
              }`}
            >
              {orcaNotice.text}
            </div>
          )}
          <div className="min-h-0 flex-1">
            <LabelViewport label={generatedLabel} reliefStyle={config.reliefStyle} />
          </div>

          {/* Bottom Spec & Printability Strip */}
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-900/90 px-4 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-200">
                <Ruler className="h-3.5 w-3.5 text-amber-400" />
                {generatedLabel.dimensions.width.toFixed(1)} ×{' '}
                {generatedLabel.dimensions.height.toFixed(1)} ×{' '}
                {generatedLabel.dimensions.totalThickness.toFixed(2)} mm
              </div>
              <div className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                {generatedLabel.parts.length} parts in 3MF
              </div>
              <div className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                {config.mountStyle === 'slide-tab'
                  ? 'Slide-in Tab'
                  : config.mountStyle === 'angled'
                    ? `Angled ${config.wedgeAngle}°`
                    : 'Flat Plate'}{' '}
                ·{' '}
                {config.reliefStyle === 'inlay'
                  ? 'Flush Inlay'
                  : config.reliefStyle === 'embossed'
                    ? 'Embossed'
                    : 'Debossed'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {printabilityChecks.slice(0, 3).map((check) => (
                <div
                  key={check.id}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] ${
                    check.level === 'warn'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {check.level === 'warn' ? (
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                  )}
                  <span className="max-w-[260px] truncate" title={check.message}>
                    {check.message}
                  </span>
                </div>
              ))}
              {warningCount > 0 && (
                <span className="text-[11px] font-medium text-amber-400">
                  {warningCount} tip{warningCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
