import { useState } from 'react';
import {
  BatchItem,
  BatchLayoutOptions,
  BinSizePreset,
  FontChoice,
  HardwareIcon,
  LabelConfig,
  LayoutMode,
  MountStyle,
  ReliefStyle,
} from '../types';
import { ColorProfile, FILAMENT_SWATCHES, SIZE_PRESETS } from '../data/presets';
import { IconPicker } from './IconPicker';
import { BatchPanel } from './BatchPanel';
import { HelpTip } from './HelpTip';
import {
  Layers,
  Wrench,
  Type,
  Palette,
  Sliders,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  X,
  LayoutGrid,
  Plus,
} from 'lucide-react';

interface ControlsPanelProps {
  config: LabelConfig;
  effectivePrimaryFontSize: number;
  effectiveSecondaryFontSize: number;
  onChange: (patch: Partial<LabelConfig>) => void;
  onColorChange: (key: keyof LabelConfig['colors'], value: string) => void;
  onSelectIcon: (icon: HardwareIcon) => void;
  batchItems: BatchItem[];
  batchLayout: BatchLayoutOptions;
  batchFitsOnPlate: boolean;
  batchUsedWidth: number;
  batchUsedDepth: number;
  batchRowCount: number;
  onAddCurrentToBatch: () => void;
  onBulkAddBatch: (rawText: string) => number;
  onLoadBatchItem: (item: BatchItem) => void;
  onDuplicateBatchItem: (item: BatchItem) => void;
  onRemoveBatchItem: (id: string) => void;
  onClearBatch: () => void;
  onApplyColorsToBatch: (colors: LabelConfig['colors'], profileName?: string) => void;
  colorProfiles: ColorProfile[];
  onSaveColorProfile: (name: string, colors: LabelConfig['colors']) => void;
  onDeleteColorProfile: (id: string) => void;
  onChangeBatchLayout: (patch: Partial<BatchLayoutOptions>) => void;
  onViewModeChange: (mode: 'single' | 'batch') => void;
  activeTab?: TabId;
  onTabChange?: (tab: TabId) => void;
}

export type TabId = 'type' | 'color' | 'hardware' | 'label' | 'batch';

function SliderField({
  label,
  value,
  min,
  max,
  step,
  unit = 'mm',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono text-[11px] font-medium text-zinc-200">
          {value.toFixed(step < 0.1 ? 2 : 1)} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer rounded-full bg-zinc-800"
      />
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-400">{label}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase text-zinc-400">{value}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-6 w-8 rounded bg-transparent"
          />
        </div>
      </div>
      <div className="flex gap-1.5">
        {FILAMENT_SWATCHES.map((swatch) => (
          <button
            key={swatch.hex}
            onClick={() => onChange(swatch.hex)}
            title={swatch.name}
            style={{ backgroundColor: swatch.hex }}
            className={`h-5 flex-1 rounded-md border transition ${
              value.toLowerCase() === swatch.hex.toLowerCase()
                ? 'scale-105 border-amber-400 ring-1 ring-amber-400/60'
                : 'border-white/15 hover:scale-105'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function ControlsPanel({
  config,
  effectivePrimaryFontSize,
  effectiveSecondaryFontSize,
  onChange,
  onColorChange,
  onSelectIcon,
  batchItems,
  batchLayout,
  batchFitsOnPlate,
  batchUsedWidth,
  batchUsedDepth,
  batchRowCount,
  onAddCurrentToBatch,
  onBulkAddBatch,
  onLoadBatchItem,
  onDuplicateBatchItem,
  onRemoveBatchItem,
  onClearBatch,
  onApplyColorsToBatch,
  colorProfiles,
  onSaveColorProfile,
  onDeleteColorProfile,
  onChangeBatchLayout,
  onViewModeChange,
  activeTab: controlledTab,
  onTabChange,
}: ControlsPanelProps) {
  const [internalTab, setInternalTab] = useState<TabId>('type');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: TabId) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [fontHelpOpen, setFontHelpOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');

  const switchTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'batch' && batchItems.length > 0) {
      onViewModeChange('batch');
    } else if (tab !== 'batch') {
      onViewModeChange('single');
    }
  };

  const mountOptions: { id: MountStyle; title: string; desc: string }[] = [
    { id: 'slide-tab', title: 'Slide-in Tab', desc: 'Fits bin slot' },
    { id: 'flat', title: 'Flat Plate', desc: 'Tape or glue on' },
    { id: 'angled', title: 'Angled', desc: 'Tilted easy-read' },
  ];

  const reliefOptions: { id: ReliefStyle; title: string; desc: string }[] = [
    { id: 'inlay', title: 'Flat & Smooth', desc: 'Inlay · multi-color' },
    { id: 'embossed', title: 'Raised Letters', desc: 'Embossed · 1 color ok' },
    { id: 'debossed', title: 'Carved In', desc: 'Debossed · recessed' },
  ];

  const layoutOptions: { id: LayoutMode; title: string }[] = [
    { id: 'icon-left', title: 'Icon Left' },
    { id: 'icon-right', title: 'Icon Right' },
    { id: 'stacked', title: 'Stacked' },
    { id: 'text-only', title: 'Text Only' },
  ];

  const fontOptions: { id: FontChoice; label: string }[] = [
    { id: 'atkinson_bold', label: 'Atkinson Hyperlegible Bold' },
    { id: 'b612_bold', label: 'B612 Bold (Cockpit)' },
    { id: 'barlow_condensed_bold', label: 'Barlow Condensed Bold (1U Fit)' },
  ];

  const handleSizePreset = (presetId: BinSizePreset) => {
    if (presetId === 'custom') {
      onChange({ binPreset: 'custom' });
      return;
    }
    const preset = SIZE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      onChange({
        binPreset: preset.id,
        width: preset.width,
        height: preset.height,
      });
    }
  };

  return (
    <aside className="flex h-full w-full flex-col border-r border-zinc-800 bg-zinc-900/95 lg:w-[390px] lg:shrink-0">
      {/* Five tabs */}
      <div className="grid grid-cols-5 gap-1 border-b border-zinc-800 bg-zinc-950/60 p-1.5">
        <button
          type="button"
          onClick={() => switchTab('type')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'type'
              ? 'bg-zinc-800 text-amber-400 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Type
        </button>
        <button
          type="button"
          onClick={() => switchTab('color')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'color'
              ? 'bg-zinc-800 text-amber-400 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          Color
        </button>
        <button
          type="button"
          onClick={() => switchTab('hardware')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'hardware'
              ? 'bg-zinc-800 text-amber-400 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Icon
        </button>
        <button
          type="button"
          onClick={() => switchTab('label')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'label'
              ? 'bg-zinc-800 text-amber-400 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          Label
        </button>
        <button
          type="button"
          onClick={() => switchTab('batch')}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'batch'
              ? 'bg-zinc-800 text-amber-400 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Batch
          {batchItems.length > 0 && (
            <span className="absolute right-1 top-1 rounded-full bg-amber-500/25 px-1 text-[9px] font-bold leading-tight text-amber-300">
              {batchItems.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {activeTab === 'type' && (
          <>
            {/* Mounting Profile */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Mounting Style
                </h3>
                <HelpTip title="Which mount fits my bin?" align="right" widthClass="w-64">
                  <p>
                    <strong className="text-zinc-200">Slide-in Tab:</strong> For Gridfinity bins
                    with a front label slot — prints flat with no supports.
                  </p>
                  <p>
                    <strong className="text-zinc-200">Flat Plate:</strong> Works on <em>any</em>{' '}
                    bin using double-sided tape or glue.
                  </p>
                  <p>
                    <strong className="text-zinc-200">Angled:</strong> Slightly tilted face for
                    drawers viewed from above.
                  </p>
                </HelpTip>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {mountOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onChange({ mountStyle: opt.id })}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      config.mountStyle === opt.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.title}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Text & Icon Relief Style */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Print / Relief Style
                </h3>
                <HelpTip title="1-color vs. multi-color" align="right" widthClass="w-64">
                  <p>
                    <strong className="text-zinc-200">Flush Inlay:</strong> Best for multi-color
                    printers (AMS/MMU). Print face-down for a smooth finish.
                  </p>
                  <p>
                    <strong className="text-zinc-200">Embossed:</strong> Easiest for 1-color
                    printers. Optionally pause right above the base to swap filament color.
                  </p>
                  <p>
                    <strong className="text-zinc-200">Debossed:</strong> Letters are carved into
                    the plate — works in 1 color or multi-color.
                  </p>
                </HelpTip>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {reliefOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onChange({ reliefStyle: opt.id })}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      config.reliefStyle === opt.id
                        ? 'border-amber-500 bg-amber-500/10 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.title}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Gridfinity Bin Size Preset */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Bin Width Preset
                </h3>
                <HelpTip title="What does 1U / 2U / 3U mean?" align="right" widthClass="w-64">
                  <p>
                    Gridfinity bins are sized in <strong className="text-zinc-200">42 mm</strong>{' '}
                    squares called units (<strong className="text-zinc-200">U</strong>).
                  </p>
                  <p>
                    A <strong className="text-zinc-200">1U</strong> bin is 1 square wide (42 mm)
                    and fits a <strong className="text-zinc-200">36 mm</strong> label. Choose{' '}
                    <strong className="text-zinc-200">Custom</strong> to measure any other bin.
                  </p>
                </HelpTip>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SIZE_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSizePreset(preset.id)}
                    title={`${preset.label} (${preset.description})`}
                    className={`rounded-lg border py-2 text-center transition ${
                      config.binPreset === preset.id
                        ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <div className="text-[11px] font-bold">
                      {idx === 0 ? '1 bin' : `${idx + 1} bins`}
                    </div>
                    <div className="text-[9px] text-zinc-500">{preset.width}mm</div>
                  </button>
                ))}
                <button
                  onClick={() => handleSizePreset('custom')}
                  className={`rounded-lg border py-2 text-center transition ${
                    config.binPreset === 'custom'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="text-xs font-bold">Custom</div>
                  <div className="text-[9px] text-zinc-500">mm</div>
                </button>
              </div>
            </section>

            {/* Split Sections for Multi-Compartment Bins */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Sections (Divided Bins)
                </h3>
                <HelpTip title="Have a bin with dividers inside?" align="right" widthClass="w-64">
                  <p>
                    If your bin is split into multiple compartments underneath one label shelf,
                    pick <strong className="text-zinc-200">2, 3, or 4</strong> to divide a single
                    label cleanly above each spot.
                  </p>
                  <p>
                    Narrow sections automatically switch to{' '}
                    <strong className="text-zinc-200">text only</strong> so letters stay readable.
                  </p>
                </HelpTip>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([1, 2, 3, 4] as const).map((count) => {
                  const active = (config.sections ?? 1) === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onChange({ sections: count })}
                      className={`rounded-lg border py-2 text-center transition ${
                        active
                          ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                          : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-xs font-bold">{count}</div>
                      <div className="text-[9px] text-zinc-500">
                        {count === 1 ? 'Whole' : 'Split'}
                      </div>
                    </button>
                  );
                })}
              </div>
              {(config.sections ?? 1) > 1 && (
                <p className="text-[10px] leading-snug text-zinc-400">
                  Edit each section&apos;s text in the <strong className="text-zinc-200">Label</strong>{' '}
                  tab. Text-only is used so narrow sections stay easy to read.
                </p>
              )}
            </section>

            {/* Dimensions (collapsible, collapsed by default) */}
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-950/40">
              <button
                type="button"
                onClick={() => setDimensionsOpen((prev) => !prev)}
                aria-expanded={dimensionsOpen}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left transition hover:bg-zinc-900/50 rounded-xl"
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  <Sliders className="h-3.5 w-3.5" />
                  Dimensions &amp; Geometry
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-500">
                    {config.width}×{config.height}×{config.baseThickness.toFixed(1)}mm
                  </span>
                  {dimensionsOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
                  )}
                </span>
              </button>

              {dimensionsOpen && (
                <div className="space-y-3 border-t border-zinc-800/70 p-3.5 pt-3">

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-zinc-400">Width (mm)</span>
                  <input
                    type="number"
                    min={12}
                    max={220}
                    step={0.5}
                    value={config.width}
                    onChange={(e) =>
                      onChange({
                        width: Math.max(12, parseFloat(e.target.value) || 36),
                        binPreset: 'custom',
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-zinc-400">Height (mm)</span>
                  <input
                    type="number"
                    min={6}
                    max={60}
                    step={0.5}
                    value={config.height}
                    onChange={(e) =>
                      onChange({
                        height: Math.max(6, parseFloat(e.target.value) || 12),
                        binPreset: 'custom',
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  />
                </label>
              </div>

              <SliderField
                label="Base Thickness"
                value={config.baseThickness}
                min={1.0}
                max={5.0}
                step={0.2}
                onChange={(baseThickness) => onChange({ baseThickness })}
              />
              <SliderField
                label={config.reliefStyle === 'inlay' ? 'Inlay Depth' : 'Relief Depth'}
                value={config.reliefDepth}
                min={0.2}
                max={1.6}
                step={0.1}
                onChange={(reliefDepth) => onChange({ reliefDepth })}
              />
              <SliderField
                label="Corner Radius"
                value={config.cornerRadius}
                min={0}
                max={4.0}
                step={0.2}
                onChange={(cornerRadius) => onChange({ cornerRadius })}
              />

              {config.mountStyle === 'slide-tab' && (
                <div className="space-y-2.5 border-t border-zinc-800/80 pt-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/90">
                    Slide-in Rail Settings
                  </div>
                  <SliderField
                    label="Rail Lip Height"
                    value={config.tabLipDepth}
                    min={0.6}
                    max={2.4}
                    step={0.1}
                    onChange={(tabLipDepth) => onChange({ tabLipDepth })}
                  />
                  <SliderField
                    label="Flange Thickness"
                    value={config.tabLipThickness}
                    min={0.4}
                    max={1.6}
                    step={0.2}
                    onChange={(tabLipThickness) => onChange({ tabLipThickness })}
                  />
                </div>
              )}

              {config.mountStyle === 'angled' && (
                <div className="space-y-2 border-t border-zinc-800/80 pt-2.5">
                  <SliderField
                    label="Wedge Tilt Angle"
                    value={config.wedgeAngle}
                    min={2}
                    max={18}
                    step={1}
                    unit="°"
                    onChange={(wedgeAngle) => onChange({ wedgeAngle })}
                  />
                </div>
              )}

              {/* Border toggle */}
              <div className="space-y-2 border-t border-zinc-800/80 pt-2.5">
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">Show Border Frame</span>
                  <input
                    type="checkbox"
                    checked={config.showBorder}
                    onChange={(e) => onChange({ showBorder: e.target.checked })}
                    className="h-4 w-4 rounded accent-amber-500"
                  />
                </label>
                {config.showBorder && (
                  <SliderField
                    label="Border Width"
                    value={config.borderWidth}
                    min={0.4}
                    max={2.0}
                    step={0.1}
                    onChange={(borderWidth) => onChange({ borderWidth })}
                  />
                )}
              </div>

              {/* Nozzle size */}
              <div className="flex items-center justify-between border-t border-zinc-800/80 pt-2.5">
                <span className="text-xs text-zinc-400">Printer Nozzle</span>
                <div className="flex gap-1">
                  {[0.2, 0.4, 0.6].map((n) => (
                    <button
                      key={n}
                      onClick={() => onChange({ nozzleDiameter: n })}
                      className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition ${
                        config.nozzleDiameter === n
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      {n}mm
                    </button>
                  ))}
                </div>
              </div>

              {/* Embed recommended 3MF object print settings */}
              <div className="space-y-1 border-t border-zinc-800/80 pt-2.5">
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Embed 3MF Print Settings
                  </span>
                  <input
                    type="checkbox"
                    checked={config.embedPrintSettings}
                    onChange={(e) => onChange({ embedPrintSettings: e.target.checked })}
                    className="h-4 w-4 rounded accent-amber-500"
                  />
                </label>
                <p className="text-[10px] leading-relaxed text-zinc-500">
                  Per-object overrides only (won&apos;t change your printer/filament presets):
                  Arachne walls, thin-wall detection, 3 loops, 4 top layers, monotonic top,
                  0.15 mm elephant foot comp{config.reliefStyle !== 'embossed' ? ', top ironing (10%)' : ''}.
                </p>
              </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'color' && (
          <>
            {/* Filament Colors */}
            <section className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
              {(() => {
                const activeColors = [
                  config.colors.base,
                  config.colors.text,
                  ...(config.iconId !== 'none' && config.layoutMode !== 'text-only'
                    ? [config.colors.icon]
                    : []),
                  ...(config.showBorder ? [config.colors.border] : []),
                ].map((c) => c.toUpperCase());
                const colorCount = new Set(activeColors).size;
                const badgeClass =
                  colorCount <= 1
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : colorCount === 2
                      ? 'border-zinc-700 bg-zinc-800 text-zinc-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-300';
                const badgeLabel =
                  colorCount <= 1
                    ? '1 color · Fastest'
                    : colorCount === 2
                      ? '2 colors · Balanced'
                      : colorCount === 3
                        ? '3 colors · Slower'
                        : `${colorCount} colors · Much slower`;

                return (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        <Palette className="h-3.5 w-3.5" />
                        Filament Colors
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badgeClass}`}
                        >
                          {badgeLabel}
                        </span>
                        <HelpTip title="More colors = more time & plastic" align="right" widthClass="w-64">
                          <p>
                            Most 3D printers push every color through <strong className="text-zinc-200">one nozzle</strong>,
                            so the printer has to flush out the old color every time it switches.
                          </p>
                          <p>
                            <strong className="text-zinc-200">1–2 colors:</strong> Fast prints and
                            very little leftover plastic.
                          </p>
                          <p>
                            <strong className="text-zinc-200">3–4 colors:</strong> Often takes{' '}
                            <strong className="text-zinc-200">3–4× longer</strong> with noticeably
                            more leftover plastic on a single label.
                          </p>
                          <p>
                            <strong className="text-zinc-200">Tip:</strong> Printing a full{' '}
                            <strong className="text-zinc-200">Batch Plate</strong> shares those
                            color changes across every label. Multi-nozzle printers barely slow down
                            at all.
                          </p>
                        </HelpTip>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const mono = config.colors.base;
                          onChange({
                            colors: { base: mono, text: mono, icon: mono, border: mono },
                          });
                        }}
                        title="Match all parts to Base Plate color for 1-color printing"
                        className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-300"
                      >
                        1-Color
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const accent =
                            config.colors.text.toUpperCase() !== config.colors.base.toUpperCase()
                              ? config.colors.text
                              : '#f4f4f5';
                          onChange({
                            colors: {
                              base: config.colors.base,
                              text: accent,
                              icon: accent,
                              border: accent,
                            },
                          });
                        }}
                        title="Keep Base Plate color and match Text, Icon & Border to one accent color"
                        className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-300"
                      >
                        2-Color
                      </button>
                    </div>

                    {colorCount >= 3 && (
                      <p className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-1.5 text-[10px] leading-snug text-amber-200/90">
                        {colorCount === 3
                          ? '3 colors prints slower and uses extra plastic on most 1-nozzle printers. Try 2-Color to save time (or ignore if yours has multiple nozzles).'
                          : '4 colors can take 3–4× longer and waste extra plastic on most 1-nozzle printers. Try 2-Color — or print a Batch Plate so labels share the changes.'}
                      </p>
                    )}
                  </div>
                );
              })()}
              <ColorRow
                label="Base Plate"
                value={config.colors.base}
                onChange={(hex) => onColorChange('base', hex)}
              />
              <ColorRow
                label="Text"
                value={config.colors.text}
                onChange={(hex) => onColorChange('text', hex)}
              />
              <ColorRow
                label="Hardware Icon"
                value={config.colors.icon}
                onChange={(hex) => onColorChange('icon', hex)}
              />
              {config.showBorder && (
                <ColorRow
                  label="Border"
                  value={config.colors.border}
                  onChange={(hex) => onColorChange('border', hex)}
                />
              )}
            </section>

            {/* Quick Color Profiles */}
            <section className="space-y-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Color Profiles
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSavingProfile((v) => !v);
                    setProfileName('');
                  }}
                  className="flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 transition hover:border-amber-500/60 hover:text-amber-300"
                >
                  {savingProfile ? (
                    <>
                      <X className="h-3 w-3" />
                      Cancel
                    </>
                  ) : (
                    <>
                      <Plus className="h-3 w-3" />
                      Save Current
                    </>
                  )}
                </button>
              </div>

              {savingProfile && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!profileName.trim()) return;
                    onSaveColorProfile(profileName, config.colors);
                    setProfileName('');
                    setSavingProfile(false);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-zinc-900/80 p-2"
                >
                  <input
                    type="text"
                    autoFocus
                    maxLength={28}
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setSavingProfile(false);
                        setProfileName('');
                      }
                    }}
                    placeholder="Profile name (e.g. Workshop Red)"
                    className="min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!profileName.trim()}
                    className="shrink-0 rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {colorProfiles.some(
                      (p) => p.isCustom && p.name.toLowerCase() === profileName.trim().toLowerCase()
                    )
                      ? 'Update'
                      : 'Save'}
                  </button>
                </form>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {colorProfiles.map((profile) => {
                  const isActive =
                    config.colors.base.toLowerCase() === profile.colors.base.toLowerCase() &&
                    config.colors.text.toLowerCase() === profile.colors.text.toLowerCase() &&
                    config.colors.icon.toLowerCase() === profile.colors.icon.toLowerCase() &&
                    config.colors.border.toLowerCase() === profile.colors.border.toLowerCase();
                  return (
                    <div
                      key={profile.id}
                      className={`group flex items-center rounded-lg border transition ${
                        isActive
                          ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                          : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                      }`}
                    >
                      <button
                        type="button"
                        title={profile.description}
                        onClick={() => onChange({ colors: { ...profile.colors } })}
                        className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left"
                      >
                        <span className="flex shrink-0 -space-x-1">
                          {[profile.colors.base, profile.colors.text, profile.colors.icon].map(
                            (hex, idx) => (
                              <span
                                key={`${profile.id}-${idx}`}
                                style={{ backgroundColor: hex }}
                                className="h-3.5 w-3.5 rounded-full border border-zinc-950 ring-1 ring-white/15"
                              />
                            )
                          )}
                        </span>
                        <span className="truncate text-[11px] font-semibold">{profile.name}</span>
                      </button>
                      {profile.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteColorProfile(profile.id)}
                          aria-label={`Delete ${profile.name}`}
                          title={`Delete "${profile.name}"`}
                          className="mr-1 rounded p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-red-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {batchItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => onApplyColorsToBatch(config.colors)}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  <span className="flex shrink-0 -space-x-1">
                    {[config.colors.base, config.colors.text, config.colors.icon].map(
                      (hex, idx) => (
                        <span
                          key={`apply-curr-${idx}`}
                          style={{ backgroundColor: hex }}
                          className="h-3 w-3 rounded-full border border-zinc-950 ring-1 ring-white/15"
                        />
                      )
                    )}
                  </span>
                  Apply to All {batchItems.length} Queued Label{batchItems.length === 1 ? '' : 's'}
                </button>
              )}
            </section>
          </>
        )}

        {activeTab === 'hardware' && (
          <>
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Choose Hardware / Icon
                </h3>
                <HelpTip title="About icons & IDs" align="right" widthClass="w-60">
                  <p>
                    Icons are completely optional — choose <strong className="text-zinc-200">No Icon</strong>{' '}
                    for text-only labels.
                  </p>
                  <p>
                    Hover any card and click <strong className="text-zinc-200">Copy</strong> to
                    grab its short ID for <strong className="text-zinc-200">Batch Mode</strong>.
                  </p>
                </HelpTip>
              </div>
              <IconPicker
                selectedId={config.iconId}
                customSvg={config.customSvg}
                customSvgName={config.customSvgName}
                onSelectIcon={onSelectIcon}
                onSelectNone={() => onChange({ iconId: 'none' })}
                onUploadCustomSvg={(svgMarkup, fileName) =>
                  onChange({
                    iconId: 'custom',
                    customSvg: svgMarkup,
                    customSvgName: fileName,
                    layoutMode: config.layoutMode === 'text-only' ? 'icon-left' : config.layoutMode,
                  })
                }
              />
            </section>

            <section className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
              <SliderField
                label="Icon Scale"
                value={config.iconScale}
                min={0.5}
                max={1.25}
                step={0.05}
                unit="×"
                onChange={(iconScale) => onChange({ iconScale })}
              />
              <div className="space-y-2 border-t border-zinc-800/80 pt-2.5">
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Show ISO / DIN / Subtitle Line
                  </span>
                  <input
                    type="checkbox"
                    checked={config.showStandardCode}
                    onChange={(e) => onChange({ showStandardCode: e.target.checked })}
                    className="h-4 w-4 rounded accent-amber-500"
                  />
                </label>
                {config.showStandardCode && (
                  <input
                    type="text"
                    value={config.secondaryText}
                    onChange={(e) => onChange({ secondaryText: e.target.value })}
                    placeholder="e.g., DIN 912 / ISO 4762"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
                  />
                )}
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-500">
                Built-in silhouettes are drawn with bold solid geometry so details stay crisp when
                printed with a {config.nozzleDiameter} mm nozzle.
              </p>
            </section>
          </>
        )}

        {activeTab === 'label' && (
          <>
            {(config.sections ?? 1) > 1 ? (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Section Labels ({config.sections})
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-400">
                    <input
                      type="checkbox"
                      checked={config.showDividers ?? true}
                      onChange={(e) => onChange({ showDividers: e.target.checked })}
                      className="h-3.5 w-3.5 accent-amber-500"
                    />
                    Dividers
                  </label>
                </div>

                <div className="space-y-2">
                  {Array.from({ length: config.sections ?? 1 }).map((_, idx) => {
                    const currentTexts = config.sectionTexts ?? ['M3x8', 'M3x12', 'NUT', 'WASH'];
                    const value = currentTexts[idx] ?? '';
                    return (
                      <div key={idx} className="space-y-1">
                        <span className="text-[10px] font-medium text-zinc-400">
                          Section {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={value}
                          onChange={(e) => {
                            const next = [...currentTexts];
                            while (next.length < (config.sections ?? 1)) next.push('');
                            next[idx] = e.target.value;
                            onChange({ sectionTexts: next });
                          }}
                          placeholder={`e.g., ${['M3x8', 'M3x12', 'NUT', 'WASH'][idx] ?? 'Label'}`}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold tracking-wide text-white placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>

                <p className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-2.5 py-1.5 text-[10px] leading-snug text-zinc-400">
                  Short labels work best on split bins (text only — icons are hidden so letters stay
                  easy to read).
                </p>
              </section>
            ) : (
            <section className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Primary Label Text
                </label>
                <input
                  type="text"
                  value={config.primaryText}
                  onChange={(e) => onChange({ primaryText: e.target.value })}
                  placeholder="e.g., M3x12"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base font-bold tracking-wide text-white placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                />
                <p className="text-[10px] text-zinc-500">
                  Characters like × are cleanly rendered as &quot;x&quot; for solid 3D extrusion.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Secondary Line (DIN / Specs)
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-400">
                    <input
                      type="checkbox"
                      checked={config.showStandardCode}
                      onChange={(e) => onChange({ showStandardCode: e.target.checked })}
                      className="h-3.5 w-3.5 accent-amber-500"
                    />
                    Show
                  </label>
                </div>
                <input
                  type="text"
                  value={config.secondaryText}
                  disabled={!config.showStandardCode}
                  onChange={(e) => onChange({ secondaryText: e.target.value })}
                  placeholder="e.g., DIN 912 · SS304"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none disabled:opacity-40"
                />
              </div>
            </section>
            )}

            {/* Layout Mode */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Layout
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {layoutOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onChange({ layoutMode: opt.id })}
                    className={`rounded-lg border py-2 text-xs font-medium transition ${
                      config.layoutMode === opt.id
                        ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {opt.title}
                  </button>
                ))}
              </div>
            </section>

            {/* Typography */}
            <section className="relative space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">Font (Easy to print)</span>
                  <button
                    type="button"
                    onClick={() => setFontHelpOpen((prev) => !prev)}
                    aria-expanded={fontHelpOpen}
                    aria-label="Why only these fonts?"
                    title="Why only these fonts?"
                    className={`rounded-full p-0.5 transition ${
                      fontHelpOpen
                        ? 'text-amber-400'
                        : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                </div>

                {fontHelpOpen && (
                  <div className="relative rounded-lg border border-amber-500/30 bg-zinc-900 p-3 text-[11px] leading-relaxed text-zinc-300 shadow-lg">
                    <button
                      type="button"
                      onClick={() => setFontHelpOpen(false)}
                      aria-label="Close font help"
                      className="absolute right-2 top-2 rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <p className="pr-4 font-semibold text-amber-300">
                      Why is this font list curated?
                    </p>
                    <p className="mt-1 text-zinc-400">
                      Decorative and serif fonts have thin strokes and tight gaps that break up or
                      blob together on a <span className="font-mono text-zinc-200">0.4 mm</span>{' '}
                      nozzle. These three bold sans-serifs keep uniform stroke widths and wide open
                      counters so small Gridfinity labels stay readable:
                    </p>
                    <ul className="mt-1.5 space-y-1 text-zinc-400">
                      <li>
                        <span className="font-medium text-zinc-200">Atkinson Hyperlegible:</span>{' '}
                        Open apertures &amp; distinct <span className="font-mono">0/O</span>,{' '}
                        <span className="font-mono">1/I</span>, <span className="font-mono">6/9</span>.
                      </li>
                      <li>
                        <span className="font-medium text-zinc-200">B612 Bold:</span> Designed for
                        Airbus cockpit displays at small sizes.
                      </li>
                      <li>
                        <span className="font-medium text-zinc-200">Barlow Condensed:</span> Fits
                        longer names on 1U (36 mm) labels without shrinking height.
                      </li>
                    </ul>
                    <p className="mt-1.5 border-t border-zinc-800 pt-1.5 text-[10px] text-zinc-500">
                      Slicer tip: enable <strong className="text-zinc-300">Arachne</strong> wall
                      generator in Bambu Studio / OrcaSlicer / PrusaSlicer for sharpest corners.
                    </p>
                  </div>
                )}

                <select
                  value={config.fontChoice}
                  onChange={(e) => onChange({ fontChoice: e.target.value as FontChoice })}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
                >
                  {fontOptions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center justify-between pt-1">
                <span className="text-xs font-medium text-zinc-300">Auto-Fit Text Inside Label</span>
                <input
                  type="checkbox"
                  checked={config.autoFitText}
                  onChange={(e) => onChange({ autoFitText: e.target.checked })}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>

              <SliderField
                label={`Primary Size${config.autoFitText && effectivePrimaryFontSize < config.fontSize ? ` (fit: ${effectivePrimaryFontSize.toFixed(1)}mm)` : ''}`}
                value={config.fontSize}
                min={2.0}
                max={9.0}
                step={0.1}
                onChange={(fontSize) => onChange({ fontSize })}
              />

              {config.showStandardCode && (
                <SliderField
                  label={`Subtitle Size${config.autoFitText && effectiveSecondaryFontSize < config.secondaryFontSize ? ` (fit: ${effectiveSecondaryFontSize.toFixed(1)}mm)` : ''}`}
                  value={config.secondaryFontSize}
                  min={1.4}
                  max={4.5}
                  step={0.1}
                  onChange={(secondaryFontSize) => onChange({ secondaryFontSize })}
                />
              )}
            </section>
          </>
        )}

        {activeTab === 'batch' && (
          <BatchPanel
            templateConfig={config}
            items={batchItems}
            layout={batchLayout}
            fitsOnPlate={batchFitsOnPlate}
            usedWidth={batchUsedWidth}
            usedDepth={batchUsedDepth}
            rowCount={batchRowCount}
            onAddCurrent={onAddCurrentToBatch}
            onBulkAdd={onBulkAddBatch}
            onLoadItem={(item) => {
              onLoadBatchItem(item);
              setActiveTab('label');
              onViewModeChange('single');
            }}
            onDuplicateItem={onDuplicateBatchItem}
            onRemoveItem={onRemoveBatchItem}
            onClearAll={onClearBatch}
            onApplyColors={onApplyColorsToBatch}
            colorProfiles={colorProfiles}
            onChangeLayout={onChangeBatchLayout}
          />
        )}
      </div>
    </aside>
  );
}
