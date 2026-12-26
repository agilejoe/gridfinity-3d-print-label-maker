import { useMemo, useRef, useState } from 'react';
import { BatchItem, BatchLayoutOptions, LabelConfig } from '../types';
import { PLATE_PRESETS, previewBulkLabels } from '../lib/batch';
import { ColorProfile } from '../data/presets';
import { HARDWARE_ICONS, getIconById } from '../data/icons';
import {
  Plus,
  Trash2,
  Copy,
  Upload,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Sparkles,
  Check,
  Palette,
} from 'lucide-react';

interface BatchPanelProps {
  templateConfig: LabelConfig;
  items: BatchItem[];
  layout: BatchLayoutOptions;
  fitsOnPlate: boolean;
  usedWidth: number;
  usedDepth: number;
  rowCount: number;
  onAddCurrent: () => void;
  onBulkAdd: (rawText: string) => number;
  onLoadItem: (item: BatchItem) => void;
  onDuplicateItem: (item: BatchItem) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onApplyColors: (colors: LabelConfig['colors'], profileName?: string) => void;
  colorProfiles: ColorProfile[];
  onChangeLayout: (patch: Partial<BatchLayoutOptions>) => void;
}

const SAMPLE_BULK = `M3x8 | M3x12
M3x16, DIN 912, socket-head
M3 NUT, DIN 934, hex-nut
M3 WASH, DIN 125, flat-washer
NUT | WASH | SPR`;

export function BatchPanel({
  templateConfig,
  items,
  layout,
  fitsOnPlate,
  usedWidth,
  usedDepth,
  rowCount,
  onAddCurrent,
  onBulkAdd,
  onLoadItem,
  onDuplicateItem,
  onRemoveItem,
  onClearAll,
  onApplyColors,
  colorProfiles,
  onChangeLayout,
}: BatchPanelProps) {
  const [bulkOpen, setBulkOpen] = useState(items.length === 0);
  const [iconRefOpen, setIconRefOpen] = useState(false);
  const [iconRefQuery, setIconRefQuery] = useState('');
  const [copiedIconId, setCopiedIconId] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const previewRows = useMemo(
    () => (bulkText.trim().length > 0 ? previewBulkLabels(bulkText, templateConfig) : []),
    [bulkText, templateConfig]
  );

  const unknownIconCount = previewRows.filter(
    (r) => (r.iconToken && !r.iconMatched) || r.tooManySections
  ).length;
  const hasReadyBulk = bulkOpen && previewRows.length > 0;

  const filteredRefIcons = useMemo(() => {
    const q = iconRefQuery.trim().toLowerCase();
    if (!q) return HARDWARE_ICONS;
    return HARDWARE_ICONS.filter(
      (i) =>
        i.id.toLowerCase().includes(q) ||
        i.shortName.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q)
    );
  }, [iconRefQuery]);

  const insertIconId = (iconId: string) => {
    navigator.clipboard?.writeText(iconId).catch(() => {});
    setCopiedIconId(iconId);
    setTimeout(() => setCopiedIconId((prev) => (prev === iconId ? null : prev)), 1200);

    const ta = textareaRef.current;
    if (!ta) {
      setBulkText((prev) => (prev ? `${prev}, ${iconId}` : `LABEL, ${iconId}`));
      return;
    }

    const start = ta.selectionStart ?? bulkText.length;
    const end = ta.selectionEnd ?? bulkText.length;
    const before = bulkText.slice(0, start);
    const after = bulkText.slice(end);
    const needsComma = before.length > 0 && !/[\n,;\t]\s*$/.test(before);
    const insertion = `${needsComma ? ', ' : ''}${iconId}`;
    const next = before + insertion + after;
    setBulkText(next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + insertion.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const handleBulkSubmit = () => {
    const count = onBulkAdd(bulkText);
    if (count > 0) {
      setBulkText('');
      setBulkFeedback(`Added ${count} label${count === 1 ? '' : 's'} to plate`);
      setTimeout(() => setBulkFeedback(null), 3000);
    }
  };

  return (
    <div className="space-y-4">
      {/* Primary Add Action (demotes when Quick Bulk List has ready rows so only one amber CTA shows) */}
      <button
        type="button"
        onClick={onAddCurrent}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs transition ${
          hasReadyBulk
            ? 'border border-zinc-700 bg-zinc-900 font-semibold text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800'
            : 'bg-amber-500 font-bold text-zinc-950 shadow-lg shadow-amber-500/15 hover:bg-amber-400'
        }`}
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        Add Current Label to Plate
      </button>

      {/* Bulk List Import (collapsible) */}
      <section className="rounded-xl border border-zinc-800/80 bg-zinc-950/40">
        <button
          type="button"
          onClick={() => setBulkOpen((v) => !v)}
          aria-expanded={bulkOpen}
          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-zinc-900/50"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Upload className="h-3.5 w-3.5" />
            Quick Bulk List
          </span>
          {bulkOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
          )}
        </button>

        {bulkOpen && (
          <div className="space-y-2.5 border-t border-zinc-800/70 p-3">
            <div className="space-y-0.5 text-[10px] leading-relaxed text-zinc-500">
              <div>One label per line (use <span className="font-mono text-zinc-300">|</span> for divided bins):</div>
              <div className="font-mono text-zinc-400">
                M3x8 · M3x8, socket-head · M3x8, DIN 912, socket-head · M3x8 | M3x12
              </div>
            </div>

            <textarea
              ref={textareaRef}
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={SAMPLE_BULK}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-2 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
            />

            {/* Clickable Icon Reference Strip */}
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40">
              <button
                type="button"
                onClick={() => setIconRefOpen((v) => !v)}
                aria-expanded={iconRefOpen}
                className="flex w-full items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold text-zinc-300 transition hover:text-amber-300"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-amber-400" />
                  Icon ID Reference (click to insert)
                </span>
                {iconRefOpen ? (
                  <ChevronDown className="h-3 w-3 text-zinc-400" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-zinc-400" />
                )}
              </button>

              {iconRefOpen && (
                <div className="space-y-2 border-t border-zinc-800/70 p-2">
                  <input
                    type="text"
                    value={iconRefQuery}
                    onChange={(e) => setIconRefQuery(e.target.value)}
                    placeholder="Filter icon IDs..."
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/50 focus:outline-none"
                  />
                  <div className="grid max-h-[150px] grid-cols-2 gap-1 overflow-y-auto pr-0.5">
                    <button
                      type="button"
                      onClick={() => insertIconId('none')}
                      className="flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950/70 px-1.5 py-1 text-left transition hover:border-amber-500/60 hover:bg-zinc-800"
                      title="No icon (text-only)"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[8px] text-zinc-400">
                        ∅
                      </span>
                      <span className="truncate font-mono text-[9.5px] text-zinc-300">
                        {copiedIconId === 'none' ? 'copied!' : 'none'}
                      </span>
                    </button>
                    {filteredRefIcons.map((icon) => (
                      <button
                        key={icon.id}
                        type="button"
                        onClick={() => insertIconId(icon.id)}
                        title={`${icon.name} — click to insert "${icon.id}"`}
                        className="flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950/70 px-1.5 py-1 text-left transition hover:border-amber-500/60 hover:bg-zinc-800"
                      >
                        <svg
                          viewBox={icon.viewBox}
                          className="h-4 w-4 shrink-0 text-amber-400"
                          dangerouslySetInnerHTML={{ __html: icon.svgContent }}
                        />
                        <span className="truncate font-mono text-[9.5px] text-zinc-200">
                          {copiedIconId === icon.id ? 'copied!' : icon.id}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Live Parsed Preview */}
            {previewRows.length > 0 && (
              <div className="space-y-1 rounded-lg border border-zinc-800/70 bg-zinc-950/60 p-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-zinc-400">
                    Preview ({previewRows.length} row{previewRows.length === 1 ? '' : 's'})
                  </span>
                  {unknownIconCount > 0 ? (
                    <span className="flex items-center gap-1 text-amber-400">
                      <AlertTriangle className="h-3 w-3" />
                      {unknownIconCount} warning{unknownIconCount === 1 ? '' : 's'}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-emerald-400">
                      <Check className="h-3 w-3" />
                      Ready
                    </span>
                  )}
                </div>
                <div className="max-h-[110px] space-y-1 overflow-y-auto pr-0.5">
                  {previewRows.map((row) => {
                    const ic =
                      row.item.config.iconId !== 'none' && row.item.config.iconId !== 'custom'
                        ? getIconById(row.item.config.iconId)
                        : undefined;
                    return (
                      <div
                        key={row.lineNumber}
                        className="flex items-center justify-between gap-2 rounded bg-zinc-900/70 px-1.5 py-1 text-[10px]"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-amber-400">
                            {ic ? (
                              <svg
                                viewBox={ic.viewBox}
                                className="h-3 w-3"
                                dangerouslySetInnerHTML={{ __html: ic.svgContent }}
                              />
                            ) : (
                              <span className="text-[8px] text-zinc-500">Aa</span>
                            )}
                          </span>
                          <span className="truncate font-semibold text-zinc-200">
                            {row.sectionCount > 1
                              ? (row.item.config.sectionTexts ?? []).join(' | ')
                              : row.item.config.primaryText}
                          </span>
                          {row.item.config.showStandardCode && row.item.config.secondaryText && (
                            <span className="truncate text-zinc-500">
                              {row.item.config.secondaryText}
                            </span>
                          )}
                        </div>
                        {row.sectionCount > 1 && !row.tooManySections && (
                          <span className="shrink-0 rounded bg-zinc-800 px-1 font-mono text-[9px] text-zinc-300">
                            {row.sectionCount}-sec
                          </span>
                        )}
                        {row.tooManySections && (
                          <span className="shrink-0 rounded bg-amber-500/20 px-1 font-mono text-[9px] text-amber-300">
                            max 4
                          </span>
                        )}
                        {row.iconToken && !row.iconMatched && (
                          <span className="shrink-0 rounded bg-amber-500/20 px-1 font-mono text-[9px] text-amber-300">
                            ? {row.iconToken}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBulkSubmit}
                disabled={previewRows.length === 0}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  hasReadyBulk
                    ? 'bg-amber-500 font-bold text-zinc-950 shadow-lg shadow-amber-500/15 hover:bg-amber-400'
                    : 'bg-zinc-800 font-semibold text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                {hasReadyBulk && <Plus className="h-3.5 w-3.5 stroke-[2.5]" />}
                {previewRows.length > 0
                  ? `Add ${previewRows.length} Label${previewRows.length === 1 ? '' : 's'} to Plate`
                  : 'Add Lines to Plate'}
              </button>
              <button
                type="button"
                onClick={() => setBulkText(SAMPLE_BULK)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
              >
                Example
              </button>
            </div>
            {bulkFeedback && (
              <div className="text-[11px] font-medium text-emerald-400">{bulkFeedback}</div>
            )}
          </div>
        )}
      </section>

      {/* Plate Colors (bulk update all queued labels) */}
      {items.length > 0 && (
        <section className="space-y-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Palette className="h-3.5 w-3.5" />
              Plate Colors
            </span>
            <span className="text-[10px] text-zinc-500">All {items.length} labels</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {colorProfiles.map((profile) => {
              const allMatch = items.every(
                (it) =>
                  it.config.colors.base.toLowerCase() === profile.colors.base.toLowerCase() &&
                  it.config.colors.text.toLowerCase() === profile.colors.text.toLowerCase() &&
                  it.config.colors.icon.toLowerCase() === profile.colors.icon.toLowerCase() &&
                  it.config.colors.border.toLowerCase() === profile.colors.border.toLowerCase()
              );
              return (
                <button
                  key={profile.id}
                  type="button"
                  title={`${profile.description} — apply to all ${items.length} queued labels`}
                  onClick={() => onApplyColors(profile.colors, profile.name)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${
                    allMatch
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                  }`}
                >
                  <span className="flex shrink-0 -space-x-1">
                    {[profile.colors.base, profile.colors.text, profile.colors.icon].map(
                      (hex, idx) => (
                        <span
                          key={`${profile.id}-${idx}`}
                          style={{ backgroundColor: hex }}
                          className="h-3 w-3 rounded-full border border-zinc-950 ring-1 ring-white/15"
                        />
                      )
                    )}
                  </span>
                  <span className="truncate text-[10px] font-semibold">{profile.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onApplyColors(templateConfig.colors)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-200"
          >
            <span className="flex shrink-0 -space-x-1">
              {[templateConfig.colors.base, templateConfig.colors.text, templateConfig.colors.icon].map(
                (hex, idx) => (
                  <span
                    key={`batch-curr-${idx}`}
                    style={{ backgroundColor: hex }}
                    className="h-3 w-3 rounded-full border border-zinc-950 ring-1 ring-white/15"
                  />
                )
              )}
            </span>
            Match Current Label Colors
          </button>
        </section>
      )}

      {/* Plate Size & Spacing */}
      <section className="space-y-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <LayoutGrid className="h-3.5 w-3.5" />
            Build Plate Layout
          </span>
          {items.length > 0 && (
            <span
              className={`flex items-center gap-1 text-[10px] font-medium ${
                fitsOnPlate ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {fitsOnPlate ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <AlertTriangle className="h-3 w-3" />
              )}
              {fitsOnPlate ? 'Fits plate' : 'Exceeds plate'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {PLATE_PRESETS.map((preset) => {
            const active =
              layout.plateWidth === preset.width && layout.plateDepth === preset.depth;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onChangeLayout({ plateWidth: preset.width, plateDepth: preset.depth })
                }
                className={`rounded-lg border py-1.5 text-center transition ${
                  active
                    ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="font-mono text-[10px] font-bold">{preset.label}</div>
                <div className="text-[9px] text-zinc-500">{preset.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Columns per Row</span>
            <span className="font-mono text-[11px] font-medium text-zinc-200">
              {!layout.maxColumns || layout.maxColumns === 0 ? 'Auto' : layout.maxColumns}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {[0, 1, 2, 3, 4, 5].map((cols) => {
              const active = (layout.maxColumns ?? 0) === cols;
              return (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onChangeLayout({ maxColumns: cols })}
                  className={`rounded-md border py-1 text-[10px] font-semibold transition ${
                    active
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {cols === 0 ? 'Auto' : cols}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Spacing Gap</span>
            <span className="font-mono text-[11px] font-medium text-zinc-200">
              {layout.gap.toFixed(1)} mm
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={layout.gap}
            onChange={(e) => onChangeLayout({ gap: parseFloat(e.target.value) })}
            className="h-1.5 w-full cursor-pointer rounded-full bg-zinc-800"
          />
        </div>

        {items.length > 0 && (
          <div className="flex items-center justify-between border-t border-zinc-800/70 pt-2 text-[10px] text-zinc-400">
            <span>
              {items.length} label{items.length === 1 ? '' : 's'} · {rowCount} row
              {rowCount === 1 ? '' : 's'}
            </span>
            <span className="font-mono text-zinc-300">
              {usedWidth.toFixed(0)} × {usedDepth.toFixed(0)} mm
            </span>
          </div>
        )}
      </section>

      {/* Queue List */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Queue ({items.length})
          </h3>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11px] font-medium text-zinc-500 transition hover:text-red-400"
            >
              Clear All
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/30 p-4 text-center text-xs text-zinc-500">
            No labels queued yet. Click <strong className="text-zinc-300">Add Current Label</strong>{' '}
            or paste a list above.
          </div>
        ) : (
          <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
            {items.map((item) => {
              const icon =
                item.config.iconId !== 'none' && item.config.iconId !== 'custom'
                  ? getIconById(item.config.iconId)
                  : undefined;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/60 px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onLoadItem(item)}
                    title="Load into editor"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left transition hover:text-amber-200"
                  >
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10"
                      style={{
                        backgroundColor: item.config.colors.base,
                        color: item.config.colors.icon,
                      }}
                    >
                      {icon ? (
                        <svg
                          viewBox={icon.viewBox}
                          className="h-4 w-4"
                          dangerouslySetInnerHTML={{ __html: icon.svgContent }}
                        />
                      ) : (
                        <span className="text-[9px] font-bold">Aa</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-zinc-100">
                        {(item.config.sections ?? 1) > 1
                          ? (item.config.sectionTexts ?? [])
                              .slice(0, item.config.sections)
                              .filter(Boolean)
                              .join(' | ') ||
                            item.config.primaryText ||
                            '(Untitled)'
                          : item.config.primaryText || '(Untitled)'}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                        <span className="font-mono">{item.config.binPreset}</span>
                        {(item.config.sections ?? 1) > 1 && (
                          <span className="rounded bg-zinc-800 px-1 font-mono text-[9px] text-zinc-300">
                            {item.config.sections}-sec
                          </span>
                        )}
                        {(item.config.sections ?? 1) === 1 &&
                          item.config.showStandardCode &&
                          item.config.secondaryText && (
                            <span className="truncate">· {item.config.secondaryText}</span>
                          )}
                      </div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                  </button>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onDuplicateItem(item)}
                      title="Duplicate label"
                      className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      title="Remove label"
                      className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
