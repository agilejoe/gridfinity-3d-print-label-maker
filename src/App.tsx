import { useEffect, useMemo, useState } from 'react';
import pkg from '../package.json';
import { COLOR_PROFILES, ColorProfile, DEFAULT_CONFIG, QUICK_TEMPLATES } from './data/presets';
import { BatchItem, BatchLayoutOptions, HardwareIcon, LabelConfig } from './types';
import { generateLabel } from './lib/geometry';
import {
  DEFAULT_BATCH_LAYOUT,
  cloneConfig,
  createBatchId,
  generateBatchPlate,
  parseBulkLabels,
} from './lib/batch';
import { exportTo3MF, exportToSTL } from './lib/export';
import { isRunningInOrcaSlicer, onOrcaMessage } from './lib/orcaBridge';
import { evaluatePrintability } from './lib/printability';
import { ControlsPanel, TabId } from './components/ControlsPanel';
import { LabelViewport } from './components/LabelViewport';
import { QuickStartModal, StarterChoice } from './components/QuickStartModal';
import {
  Download,
  Box,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Ruler,
  Printer,
  Plus,
  HelpCircle,
  Copy,
  Check,
  X,
} from 'lucide-react';

function CoffeeCupIcon({ className = 'h-5 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 30" className={className} fill="none" aria-hidden="true">
      {/* Lid top */}
      <path
        d="M6.5 6.5C6.5 5.1 8.5 4 12 4C15.5 4 17.5 5.1 17.5 6.5"
        stroke="#0d0e11"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Lid brim */}
      <rect
        x="3.5"
        y="6.8"
        width="17"
        height="3.4"
        rx="1.7"
        fill="#FFFFFF"
        stroke="#0d0e11"
        strokeWidth="1.9"
      />
      {/* Cup body */}
      <path
        d="M5.6 10.4L7.2 25.5C7.3 26.5 8.1 27.2 9.1 27.2H14.9C15.9 27.2 16.7 26.5 16.8 25.5L18.4 10.4H5.6Z"
        fill="#FFFFFF"
        stroke="#0d0e11"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Yellow coffee fill */}
      <path
        d="M6.9 15.8C8.3 15.1 10 15.1 12 15.8C14 16.5 15.6 16.4 17 15.6L16.1 24.8C16 25.4 15.5 25.9 14.9 25.9H9.1C8.5 25.9 8 25.4 7.9 24.8L6.9 15.8Z"
        fill="#FFDD00"
      />
    </svg>
  );
}

const STORAGE_KEY = 'gridfinity-3d-label-config-v1';
const BATCH_STORAGE_KEY = 'gridfinity-3d-label-batch-v1';
const BATCH_LAYOUT_KEY = 'gridfinity-3d-label-batch-layout-v1';
const CUSTOM_COLORS_KEY = 'gridfinity-3d-label-custom-colors-v1';
const ONBOARDING_SEEN_KEY = 'gridfinity-3d-label-onboarding-seen-v1';

const STARTER_BATCH_TEXT = `M3x8, DIN 912, socket-head
M3x10, DIN 912, socket-head
M3x12, DIN 912, socket-head
M3 NUT, DIN 934, hex-nut
M3 WASH, DIN 125, flat-washer`;

function shouldShowQuickStart(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_SEEN_KEY) !== '1';
  } catch {
    return false;
  }
}

function loadInitialBatch(): BatchItem[] {
  try {
    const saved = localStorage.getItem(BATCH_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved) as BatchItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialBatchLayout(): BatchLayoutOptions {
  try {
    const saved = localStorage.getItem(BATCH_LAYOUT_KEY);
    if (!saved) return DEFAULT_BATCH_LAYOUT;
    const parsed = JSON.parse(saved) as Partial<BatchLayoutOptions>;
    return { ...DEFAULT_BATCH_LAYOUT, ...parsed };
  } catch {
    return DEFAULT_BATCH_LAYOUT;
  }
}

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

function loadInitialCustomColorProfiles(): ColorProfile[] {
  try {
    const saved = localStorage.getItem(CUSTOM_COLORS_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved) as ColorProfile[];
    return Array.isArray(parsed)
      ? parsed.filter((p) => p && typeof p.name === 'string' && p.colors?.base).map((p) => ({
          ...p,
          isCustom: true,
        }))
      : [];
  } catch {
    return [];
  }
}

export function App() {
  const [config, setConfig] = useState<LabelConfig>(loadInitialConfig);
  const [batchItems, setBatchItems] = useState<BatchItem[]>(loadInitialBatch);
  const [batchLayout, setBatchLayout] = useState<BatchLayoutOptions>(loadInitialBatchLayout);
  const [customColorProfiles, setCustomColorProfiles] = useState<ColorProfile[]>(
    loadInitialCustomColorProfiles
  );
  const [viewMode, setViewMode] = useState<'single' | 'batch'>('single');
  const [activeTab, setActiveTab] = useState<TabId>('type');
  const [showQuickStart, setShowQuickStart] = useState<boolean>(shouldShowQuickStart);
  const [exporting, setExporting] = useState<'stl' | '3mf' | 'plate' | null>(null);
  const [orcaNotice, setOrcaNotice] = useState<{
    kind: 'ok' | 'error';
    text: string;
    undoAction?: () => void;
    extraAction?: { label: string; onClick: () => void };
  } | null>(null);
  const [exportHelpOpen, setExportHelpOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportCopied, setSupportCopied] = useState(false);
  const inOrca = useMemo(() => isRunningInOrcaSlicer(), []);
  const SUPPORT_URL = 'https://www.buymeacoffee.com/ocampoj';

  // Close header/footer popovers on Escape
  useEffect(() => {
    if (!exportHelpOpen && !supportOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportHelpOpen(false);
        setSupportOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [exportHelpOpen, supportOpen]);

  const dismissQuickStart = (dontShowAgain: boolean) => {
    setShowQuickStart(false);
    if (dontShowAgain) {
      try {
        localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleQuickStartChoice = (choice: StarterChoice) => {
    dismissQuickStart(true);
    if (choice === 'single-color') {
      const monoColor = '#64748b'; // Cool Gray makes embossed shadows pop clearly
      setConfig((prev) => ({
        ...prev,
        mountStyle: 'flat',
        reliefStyle: 'embossed',
        colors: {
          base: monoColor,
          text: monoColor,
          icon: monoColor,
          border: monoColor,
        },
      }));
      setActiveTab('type');
      setViewMode('single');
      setOrcaNotice({
        kind: 'ok',
        text: 'Set up for 1 color! Pick your icon & text, then click Export STL.',
      });
      setTimeout(() => setOrcaNotice(null), 5000);
    } else if (choice === 'multi-color') {
      setConfig((prev) => ({
        ...prev,
        mountStyle: 'slide-tab',
        reliefStyle: 'inlay',
        colors: {
          base: '#1e1f22',
          text: '#f4f4f5',
          icon: '#f59e0b',
          border: '#f59e0b',
        },
      }));
      setActiveTab('type');
      setViewMode('single');
      setOrcaNotice({
        kind: 'ok',
        text: 'Set up for multiple colors! Pick your icon & text, then export 3MF.',
      });
      setTimeout(() => setOrcaNotice(null), 5000);
    } else {
      if (batchItems.length === 0) {
        const starter = parseBulkLabels(STARTER_BATCH_TEXT, config);
        setBatchItems(starter);
      }
      setActiveTab('batch');
      setViewMode('batch');
      setOrcaNotice({
        kind: 'ok',
        text: 'Starter set loaded — click any row to edit, or export the whole plate.',
      });
      setTimeout(() => setOrcaNotice(null), 5000);
    }
  };

  const showWebNextStepToast = (format: 'stl' | '3mf') => {
    if (inOrca) return;
    const tip =
      config.reliefStyle === 'inlay'
        ? `Downloaded .${format} — open in your slicer, assign colors, and print face-down.`
        : config.reliefStyle === 'embossed'
          ? `Downloaded .${format} — add a pause/color swap right above the base layer for 2 colors.`
          : `Downloaded .${format} — open in your slicer and print as-is (carved letters).`;
    setOrcaNotice({ kind: 'ok', text: tip });
    setTimeout(() => setOrcaNotice(null), 6000);
  };

  const handleCopySupportUrl = () => {
    navigator.clipboard?.writeText(SUPPORT_URL).catch(() => {});
    setSupportCopied(true);
    setTimeout(() => setSupportCopied(false), 1800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(BATCH_STORAGE_KEY, JSON.stringify(batchItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [batchItems]);

  useEffect(() => {
    try {
      localStorage.setItem(BATCH_LAYOUT_KEY, JSON.stringify(batchLayout));
    } catch {
      // Ignore storage quota issues
    }
  }, [batchLayout]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(customColorProfiles));
    } catch {
      // Ignore storage quota issues
    }
  }, [customColorProfiles]);

  useEffect(() => {
    if (!inOrca) return;
    return onOrcaMessage((msg) => {
      if (msg.type === 'saved') {
        setOrcaNotice({
          kind: 'ok',
          text: msg.opened
            ? `Opened ${msg.filename} in a new OrcaSlicer window`
            : `Saved ${msg.filename} — drag it onto an existing plate to merge`,
        });
        setTimeout(() => setOrcaNotice(null), 5500);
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

  const batchPlate = useMemo(
    () => (viewMode === 'batch' ? generateBatchPlate(batchItems, batchLayout) : null),
    [viewMode, batchItems, batchLayout]
  );

  useEffect(() => {
    if (!batchPlate) return;
    return () => {
      batchPlate.label.parts.forEach((p) => p.geometry.dispose());
    };
  }, [batchPlate]);

  const activeLabel =
    viewMode === 'batch' && batchPlate && batchItems.length > 0
      ? batchPlate.label
      : generatedLabel;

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
    const prevSections = config.sections ?? 1;
    const nextSections = patch.sections ?? prevSections;
    if (prevSections > 1 && nextSections === 1 && patch.primaryText === undefined) {
      const previous = cloneConfig(config);
      const secTexts = (config.sectionTexts ?? []).slice(0, prevSections).filter(Boolean);
      const joinedLegacy = secTexts.join(' | ');
      const hadPipeText = config.primaryText.includes('|');
      const fallbackText = secTexts[0] || config.primaryText;

      if (hadPipeText && secTexts.length > 0) {
        const pipeText = config.primaryText;
        setConfig((prev) => ({ ...prev, ...patch, primaryText: fallbackText }));
        setOrcaNotice({
          kind: 'ok',
          text: `Switched to 1 label (${fallbackText}). Split sections saved.`,
          extraAction: {
            label: `Keep "${pipeText}"`,
            onClick: () => {
              setConfig((prev) => ({ ...prev, sections: 1, primaryText: pipeText }));
              setOrcaNotice(null);
            },
          },
          undoAction: () => {
            setConfig(previous);
            setOrcaNotice(null);
          },
        });
        setTimeout(() => setOrcaNotice((curr) => (curr?.undoAction ? null : curr)), 8000);
        return;
      }

      if (joinedLegacy && secTexts.length > 1) {
        setConfig((prev) => ({ ...prev, ...patch }));
        setOrcaNotice({
          kind: 'ok',
          text: `Switched to 1 label. Your ${prevSections} split sections are saved.`,
          undoAction: () => {
            setConfig(previous);
            setOrcaNotice(null);
          },
        });
        setTimeout(() => setOrcaNotice((curr) => (curr?.undoAction ? null : curr)), 6000);
        return;
      }
    }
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

  const handleAddCurrentToBatch = () => {
    setBatchItems((prev) => [...prev, { id: createBatchId(), config: cloneConfig(config) }]);
    setOrcaNotice({
      kind: 'ok',
      text: `Added "${config.primaryText || 'label'}" to batch (${batchItems.length + 1} queued)`,
    });
    setTimeout(() => setOrcaNotice(null), 2200);
  };

  const handleBulkAddBatch = (rawText: string): number => {
    const parsed = parseBulkLabels(rawText, config);
    if (parsed.length > 0) {
      setBatchItems((prev) => [...prev, ...parsed]);
      setViewMode('batch');
    }
    return parsed.length;
  };

  const handleLoadBatchItem = (item: BatchItem) => {
    setConfig(cloneConfig(item.config));
  };

  const handleDuplicateBatchItem = (item: BatchItem) => {
    setBatchItems((prev) => {
      const idx = prev.findIndex((x) => x.id === item.id);
      const copy: BatchItem = { id: createBatchId(), config: cloneConfig(item.config) };
      if (idx === -1) return [...prev, copy];
      const next = prev.slice();
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const handleRemoveBatchItem = (id: string) => {
    setBatchItems((prev) => {
      const next = prev.filter((x) => x.id !== id);
      if (next.length === 0) setViewMode('single');
      return next;
    });
  };

  const handleClearBatch = () => {
    const previous = batchItems;
    const prevMode = viewMode;
    setBatchItems([]);
    setViewMode('single');
    if (previous.length > 0) {
      setOrcaNotice({
        kind: 'ok',
        text: `Cleared ${previous.length} label${previous.length === 1 ? '' : 's'} from queue.`,
        undoAction: () => {
          setBatchItems(previous);
          setViewMode(prevMode);
          setOrcaNotice(null);
        },
      });
      setTimeout(() => setOrcaNotice((curr) => (curr?.undoAction ? null : curr)), 6000);
    }
  };

  const handleApplyColorsToBatch = (
    colors: LabelConfig['colors'],
    profileName?: string
  ) => {
    if (batchItems.length === 0) return;
    const previous = batchItems;
    setBatchItems((prev) =>
      prev.map((item) => ({
        ...item,
        config: {
          ...item.config,
          colors: { ...colors },
        },
      }))
    );
    setOrcaNotice({
      kind: 'ok',
      text: profileName
        ? `Updated ${previous.length} label${previous.length === 1 ? '' : 's'} to ${profileName}.`
        : `Applied colors to all ${previous.length} label${previous.length === 1 ? '' : 's'}.`,
      undoAction: () => {
        setBatchItems(previous);
        setOrcaNotice(null);
      },
    });
    setTimeout(() => setOrcaNotice((curr) => (curr?.undoAction ? null : curr)), 6000);
  };

  const handleResetConfig = () => {
    const previous = cloneConfig(config);
    setConfig(DEFAULT_CONFIG);
    setOrcaNotice({
      kind: 'ok',
      text: 'Reset label to defaults.',
      undoAction: () => {
        setConfig(previous);
        setOrcaNotice(null);
      },
    });
    setTimeout(() => setOrcaNotice((curr) => (curr?.undoAction ? null : curr)), 6000);
  };

  const handleSaveColorProfile = (name: string, colors: LabelConfig['colors']) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const existing = customColorProfiles.find((p) => p.name.toLowerCase() === lower);
    if (existing) {
      setCustomColorProfiles((prev) =>
        prev.map((p) =>
          p.id === existing.id ? { ...p, name: trimmed, colors: { ...colors }, isCustom: true } : p
        )
      );
      setOrcaNotice({ kind: 'ok', text: `Updated color profile "${trimmed}".` });
    } else {
      const profile: ColorProfile = {
        id: `custom-${Date.now()}`,
        name: trimmed,
        description: 'Custom saved profile',
        colors: { ...colors },
        isCustom: true,
      };
      setCustomColorProfiles((prev) => [...prev, profile]);
      setOrcaNotice({ kind: 'ok', text: `Saved color profile "${trimmed}".` });
    }
    setTimeout(() => setOrcaNotice(null), 3500);
  };

  const handleDeleteColorProfile = (id: string) => {
    const target = customColorProfiles.find((p) => p.id === id);
    if (!target) return;
    const previous = customColorProfiles;
    setCustomColorProfiles((prev) => prev.filter((p) => p.id !== id));
    setOrcaNotice({
      kind: 'ok',
      text: `Deleted profile "${target.name}".`,
      undoAction: () => {
        setCustomColorProfiles(previous);
        setOrcaNotice(null);
      },
    });
    setTimeout(() => setOrcaNotice((curr) => (curr?.undoAction ? null : curr)), 6000);
  };

  const allColorProfiles = useMemo(
    () => [...COLOR_PROFILES, ...customColorProfiles],
    [customColorProfiles]
  );

  const handleChangeBatchLayout = (patch: Partial<BatchLayoutOptions>) => {
    setBatchLayout((prev) => ({ ...prev, ...patch }));
  };

  const isBatchExport = viewMode === 'batch' && batchItems.length > 0;
  const isSplitLabel = (config.sections ?? 1) > 1;
  const splitSlug = (config.sectionTexts ?? [])
    .slice(0, config.sections ?? 1)
    .filter(Boolean)
    .join('-');
  const filenameBase = isBatchExport
    ? `gridfinity-batch-${batchItems.length}-labels`
    : `gridfinity-${config.binPreset}-${isSplitLabel ? `${config.sections}sec-${splitSlug || 'split'}` : config.primaryText || 'label'}`;

  const handleExportSTL = async () => {
    setExporting('stl');
    try {
      await exportToSTL(activeLabel, filenameBase, !inOrca);
      showWebNextStepToast('stl');
    } finally {
      setTimeout(() => setExporting(null), 250);
    }
  };

  const handleExport3MF = async () => {
    setExporting('3mf');
    try {
      await exportTo3MF(activeLabel, filenameBase, !inOrca, {
        embedPrintSettings: config.embedPrintSettings,
        reliefStyle: config.reliefStyle,
      });
      showWebNextStepToast('3mf');
    } finally {
      setTimeout(() => setExporting(null), 250);
    }
  };

  const handleAddToBuildPlate = async () => {
    setExporting('plate');
    try {
      await exportTo3MF(activeLabel, filenameBase, true, {
        embedPrintSettings: config.embedPrintSettings,
        reliefStyle: config.reliefStyle,
      });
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
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-white">
                Gridfinity 3D Print Label Maker
              </h1>
              <span className="rounded-md border border-zinc-700/80 bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                v{pkg.version}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Create printable bin labels · Ready for most home printers
            </p>
          </div>
        </div>

        {/* Quick Templates (only on extra-wide displays so export buttons never clip) */}
        <div className="hidden items-center gap-1.5 min-[1920px]:flex">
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
            type="button"
            onClick={() => setShowQuickStart(true)}
            className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-300"
            title="Open beginner Quick Start guide"
          >
            <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
            Guide
          </button>
          <button
            onClick={handleAddCurrentToBatch}
            className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
            title="Add current label to batch plate"
          >
            <Plus className="h-3.5 w-3.5" />
            Queue{batchItems.length > 0 ? ` (${batchItems.length})` : ''}
          </button>
          <button
            onClick={handleResetConfig}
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
            {exporting === 'stl' ? 'Exporting...' : isBatchExport ? 'Plate STL' : 'Export STL'}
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
            {exporting === '3mf'
              ? 'Building 3MF...'
              : inOrca
                ? isBatchExport
                  ? 'Save Plate 3MF'
                  : 'Save 3MF'
                : isBatchExport
                  ? `Export Plate (${batchItems.length})`
                  : 'Export 3MF'}
          </button>
          <div className="relative flex items-center gap-1">
            {inOrca && (
              <button
                onClick={handleAddToBuildPlate}
                disabled={exporting !== null}
                title="Opens the multi-color 3MF as a new OrcaSlicer project window"
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-60"
              >
                <Printer className="h-3.5 w-3.5" />
                {exporting === 'plate'
                  ? 'Opening...'
                  : isBatchExport
                    ? `Open Plate (${batchItems.length})`
                    : 'Open as 3MF'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setExportHelpOpen((prev) => !prev)}
              aria-expanded={exportHelpOpen}
              aria-label="Export options help"
              title="Which export option should I use?"
              className={`rounded-lg border p-1.5 transition ${
                exportHelpOpen
                  ? 'border-amber-500/60 bg-zinc-800 text-amber-400'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>

            {exportHelpOpen && (
              <div className="absolute right-0 top-10 z-40 w-80 rounded-xl border border-zinc-700 bg-zinc-900 p-3.5 text-left text-[11px] leading-relaxed text-zinc-300 shadow-2xl">
                <button
                  type="button"
                  onClick={() => setExportHelpOpen(false)}
                  aria-label="Close export help"
                  className="absolute right-2.5 top-2.5 rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <p className="pr-5 text-xs font-semibold text-amber-300">
                  Which file should I export?
                </p>
                <ul className="mt-2 space-y-2 text-zinc-400">
                  {inOrca && (
                    <li>
                      <span className="font-semibold text-zinc-100">Open as 3MF</span>{' '}
                      <span className="text-[10px] text-amber-400">(New window)</span>
                      <br />
                      Best for printing labels by themselves. Keeps multi-color filament slots and
                      per-object Arachne/ironing settings.
                    </li>
                  )}
                  <li>
                    <span className="font-semibold text-zinc-100">
                      {inOrca ? 'Save 3MF' : 'Export 3MF'}
                    </span>{' '}
                    <span className="text-[10px] text-emerald-400">(Multi-color)</span>
                    <br />
                    {inOrca
                      ? 'Already have a Gridfinity plate open? Save the file and drag it onto your existing plate to merge cleanly.'
                      : 'Best for multi-color printers (Bambu Studio, OrcaSlicer, PrusaSlicer). Keeps your colors and recommended print settings.'}
                  </li>
                  <li>
                    <span className="font-semibold text-zinc-100">Export STL</span>{' '}
                    <span className="text-[10px] text-zinc-400">(1 color / universal)</span>
                    <br />
                    Simple single-color mesh. Works with every slicer, filament-swap pauses, or CAD
                    remixing.
                  </li>
                </ul>
                {inOrca && (
                  <p className="mt-2.5 border-t border-zinc-800 pt-2 text-[10px] text-zinc-500">
                    Why a new window? OrcaSlicer treats opened{' '}
                    <code className="text-zinc-400">.3mf</code> files as new projects rather than
                    merging into the active tab.
                  </p>
                )}
              </div>
            )}
          </div>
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
          batchItems={batchItems}
          batchLayout={batchLayout}
          batchFitsOnPlate={batchPlate?.fitsOnPlate ?? true}
          batchUsedWidth={batchPlate?.usedWidth ?? 0}
          batchUsedDepth={batchPlate?.usedDepth ?? 0}
          batchRowCount={batchPlate?.rowCount ?? 0}
          onAddCurrentToBatch={handleAddCurrentToBatch}
          onBulkAddBatch={handleBulkAddBatch}
          onLoadBatchItem={handleLoadBatchItem}
          onDuplicateBatchItem={handleDuplicateBatchItem}
          onRemoveBatchItem={handleRemoveBatchItem}
          onClearBatch={handleClearBatch}
          onApplyColorsToBatch={handleApplyColorsToBatch}
          colorProfiles={allColorProfiles}
          onSaveColorProfile={handleSaveColorProfile}
          onDeleteColorProfile={handleDeleteColorProfile}
          onChangeBatchLayout={handleChangeBatchLayout}
          onViewModeChange={setViewMode}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        <main className="relative flex min-h-[360px] flex-1 flex-col overflow-hidden">
          {batchItems.length > 0 && (
            <div className="absolute left-4 top-12 z-10 flex items-center gap-1 rounded-xl border border-zinc-800/90 bg-zinc-900/85 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  viewMode === 'single'
                    ? 'bg-zinc-800 text-amber-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Single
              </button>
              <button
                type="button"
                onClick={() => setViewMode('batch')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  viewMode === 'batch'
                    ? 'bg-zinc-800 text-amber-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Plate ({batchItems.length})
              </button>
            </div>
          )}
          <div className="relative min-h-0 flex-1">
            <LabelViewport
              label={activeLabel}
              reliefStyle={config.reliefStyle}
              plateSize={
                isBatchExport
                  ? { width: batchLayout.plateWidth, depth: batchLayout.plateDepth }
                  : undefined
              }
            />
            {orcaNotice && (
              <div
                className={`absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md ${
                  orcaNotice.kind === 'error'
                    ? 'border-red-500/40 bg-red-950/90 text-red-200'
                    : 'border-emerald-500/40 bg-zinc-900/95 text-emerald-300'
                }`}
              >
                <span>{orcaNotice.text}</span>
                {orcaNotice.extraAction && (
                  <button
                    type="button"
                    onClick={orcaNotice.extraAction.onClick}
                    className="rounded-md border border-zinc-700 bg-zinc-800/80 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-200"
                  >
                    {orcaNotice.extraAction.label}
                  </button>
                )}
                {orcaNotice.undoAction && (
                  <button
                    type="button"
                    onClick={orcaNotice.undoAction}
                    className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-amber-300 transition hover:bg-zinc-700"
                  >
                    Undo
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bottom Spec & Printability Strip */}
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-900/90 px-4 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-200">
                <Ruler className="h-3.5 w-3.5 text-amber-400" />
                {activeLabel.dimensions.width.toFixed(0)} × {activeLabel.dimensions.height.toFixed(0)} mm
                <span className="text-zinc-500">
                  ({(activeLabel.dimensions.width / 25.4).toFixed(1)} ×{' '}
                  {(activeLabel.dimensions.height / 25.4).toFixed(1)} in)
                </span>
              </div>
              <div className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                {(() => {
                  const uniqueColors = new Set(activeLabel.parts.map((p) => p.color.toUpperCase()))
                    .size;
                  return `${uniqueColors} color${uniqueColors === 1 ? '' : 's'}`;
                })()}
              </div>
              <div className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                {isBatchExport
                  ? `Plate · ${batchItems.length} labels`
                  : `${
                      isSplitLabel ? `${config.sections} sections · ` : ''
                    }${
                      config.mountStyle === 'slide-tab'
                        ? 'Slide-in Tab'
                        : config.mountStyle === 'angled'
                          ? `Angled ${config.wedgeAngle}°`
                          : 'Flat Plate'
                    } · ${
                      config.reliefStyle === 'inlay'
                        ? 'Flat & Smooth'
                        : config.reliefStyle === 'embossed'
                          ? 'Raised Letters'
                          : 'Carved In'
                    }`}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {warningCount === 0 ? (
                <div className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  Ready to print
                </div>
              ) : (
                printabilityChecks
                  .filter((c) => c.level === 'warn')
                  .slice(0, 2)
                  .map((check) => (
                    <div
                      key={check.id}
                      className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] text-amber-300"
                    >
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      <span className="max-w-[260px] truncate" title={check.message}>
                        {check.message}
                      </span>
                    </div>
                  ))
              )}
              <div className="ml-1 flex items-center gap-2 border-l border-zinc-700/80 pl-3">
                <span className="hidden text-[11px] font-medium text-zinc-300 sm:inline">
                  {inOrca ? 'Enjoying this plugin?' : 'Enjoying this tool?'}
                </span>
                {inOrca ? (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSupportOpen((prev) => !prev)}
                      className="flex items-center gap-2 rounded-xl bg-[#FF5F5F] px-3.5 py-1.5 text-[13px] font-bold tracking-wide text-white shadow-md shadow-[#FF5F5F]/20 transition hover:bg-[#ff4b4b] active:scale-[0.98]"
                      title="Voluntary support — this plugin is free"
                    >
                      <CoffeeCupIcon className="h-5 w-4 shrink-0" />
                      <span className="italic">Buy me a coffee</span>
                    </button>
                    {supportOpen && (
                      <div className="absolute bottom-11 right-0 z-30 w-64 rounded-xl border border-zinc-700 bg-zinc-900 p-3 shadow-2xl">
                        <button
                          type="button"
                          onClick={() => setSupportOpen(false)}
                          aria-label="Close support dialog"
                          className="absolute right-2 top-2 rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FF8585]">
                          <CoffeeCupIcon className="h-4 w-3.5" />
                          Buy me a coffee
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                          100% free &amp; open source. Copy the link below to open it in your
                          browser (no extra plugin permissions needed):
                        </p>
                        <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1.5">
                          <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-zinc-300">
                            {SUPPORT_URL}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopySupportUrl}
                            className="flex shrink-0 items-center gap-1 rounded bg-[#FF5F5F] px-2 py-1 text-[10px] font-bold text-white transition hover:bg-[#ff4b4b]"
                          >
                            {supportCopied ? (
                              <>
                                <Check className="h-3 w-3" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <a
                    href={SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl bg-[#FF5F5F] px-3.5 py-1.5 text-[13px] font-bold tracking-wide text-white shadow-md shadow-[#FF5F5F]/20 transition hover:bg-[#ff4b4b] active:scale-[0.98]"
                    title="Voluntary support — this tool is free"
                  >
                    <CoffeeCupIcon className="h-5 w-4 shrink-0" />
                    <span className="italic">Buy me a coffee</span>
                  </a>
                )}
              </div>
            </div>
          </footer>
        </main>
      </div>

      {showQuickStart && (
        <QuickStartModal onChoose={handleQuickStartChoice} onDismiss={dismissQuickStart} />
      )}
    </div>
  );
}

export default App;
