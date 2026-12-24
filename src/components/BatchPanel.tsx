import { useState } from 'react';
import { BatchItem, BatchLayoutOptions } from '../types';
import { PLATE_PRESETS } from '../lib/batch';
import { getIconById } from '../data/icons';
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
} from 'lucide-react';

interface BatchPanelProps {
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
  onChangeLayout: (patch: Partial<BatchLayoutOptions>) => void;
}

const SAMPLE_BULK = `M3x8, DIN 912, socket-head
M3x10, DIN 912, socket-head
M3x12, DIN 912, socket-head
M3x16, DIN 912, socket-head
M3 NUT, DIN 934, hex-nut
M3 WASH, DIN 125, flat-washer`;

export function BatchPanel({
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
  onChangeLayout,
}: BatchPanelProps) {
  const [bulkOpen, setBulkOpen] = useState(items.length === 0);
  const [bulkText, setBulkText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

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
      {/* Primary Add Action */}
      <button
        type="button"
        onClick={onAddCurrent}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-400"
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
          <div className="space-y-2 border-t border-zinc-800/70 p-3">
            <p className="text-[10px] leading-relaxed text-zinc-500">
              One label per line using current style &amp; colors:
              <br />
              <span className="font-mono text-zinc-400">Label, Subtitle, icon-id</span> (optional)
            </p>
            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={SAMPLE_BULK}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-2 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBulkSubmit}
                disabled={bulkText.trim().length === 0}
                className="flex-1 rounded-lg bg-zinc-800 py-1.5 text-xs font-semibold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-40"
              >
                Import Lines
              </button>
              <button
                type="button"
                onClick={() => setBulkText(SAMPLE_BULK)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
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
                        {item.config.primaryText || '(Untitled)'}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                        <span className="font-mono">{item.config.binPreset}</span>
                        {item.config.showStandardCode && item.config.secondaryText && (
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
