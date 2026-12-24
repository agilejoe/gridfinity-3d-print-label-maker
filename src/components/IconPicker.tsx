import { useMemo, useRef, useState } from 'react';
import { HARDWARE_ICONS, ICON_CATEGORIES } from '../data/icons';
import { HardwareIcon, IconCategory } from '../types';
import { Search, Upload, Ban, Check, Copy } from 'lucide-react';

interface IconPickerProps {
  selectedId: string;
  customSvg: string | null;
  customSvgName: string | null;
  onSelectIcon: (icon: HardwareIcon) => void;
  onSelectNone: () => void;
  onUploadCustomSvg: (svgMarkup: string, fileName: string) => void;
}

export function IconPicker({
  selectedId,
  customSvg,
  customSvgName,
  onSelectIcon,
  onSelectNone,
  onUploadCustomSvg,
}: IconPickerProps) {
  const [category, setCategory] = useState<IconCategory>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1400);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HARDWARE_ICONS.filter((icon) => {
      if (category !== 'all' && icon.category !== category) return false;
      if (!q) return true;
      return (
        icon.name.toLowerCase().includes(q) ||
        icon.shortName.toLowerCase().includes(q) ||
        (icon.standard?.toLowerCase().includes(q) ?? false) ||
        icon.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomSvg(reader.result, file.name);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      {/* Search + Upload */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search screws, nuts, DIN 912..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 pl-8 pr-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-500/60 hover:bg-zinc-800"
          title="Upload custom SVG icon"
        >
          <Upload className="h-3.5 w-3.5" />
          SVG
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-1.5">
        {ICON_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              category === cat.id
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Icon grid */}
      <div className="grid max-h-[280px] grid-cols-3 gap-2 overflow-y-auto pr-1">
        {/* None option */}
        <button
          onClick={onSelectNone}
          className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2.5 text-center transition ${
            selectedId === 'none'
              ? 'border-amber-500 bg-amber-500/10 text-amber-300'
              : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
        >
          <Ban className="h-5 w-5" />
          <span className="text-[10px] font-medium">No Icon</span>
        </button>

        {/* Custom uploaded SVG slot */}
        {customSvg && (
          <button
            onClick={() => onUploadCustomSvg(customSvg, customSvgName ?? 'custom.svg')}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition ${
              selectedId === 'custom'
                ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            <div
              className="flex h-6 w-6 items-center justify-center [&>svg]:h-5 [&>svg]:w-5"
              dangerouslySetInnerHTML={{ __html: customSvg }}
            />
            <span className="max-w-full truncate text-[10px] font-medium">
              {customSvgName ?? 'Custom'}
            </span>
          </button>
        )}

        {/* Built-in library */}
        {filtered.map((icon) => {
          const isSelected = selectedId === icon.id;
          const isCopied = copiedId === icon.id;
          return (
            <button
              key={icon.id}
              onClick={() => onSelectIcon(icon)}
              title={`${icon.name}${icon.standard ? ` (${icon.standard})` : ''} — Batch ID: ${icon.id}`}
              className={`group relative flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-center transition ${
                isSelected
                  ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800/80'
              }`}
            >
              {isSelected && (
                <Check className="absolute right-1.5 top-1.5 h-3 w-3 text-amber-400" />
              )}
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => handleCopyId(e, icon.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    handleCopyId(e as unknown as React.MouseEvent, icon.id);
                  }
                }}
                title={`Copy icon ID "${icon.id}" for Batch mode`}
                className="absolute left-1 top-1 rounded p-0.5 text-zinc-500 opacity-0 transition hover:bg-zinc-800 hover:text-amber-300 group-hover:opacity-100"
              >
                {isCopied ? (
                  <Check className="h-2.5 w-2.5 text-emerald-400" />
                ) : (
                  <Copy className="h-2.5 w-2.5" />
                )}
              </span>
              <svg
                viewBox={icon.viewBox}
                className="h-6 w-6"
                dangerouslySetInnerHTML={{ __html: icon.svgContent }}
              />
              <span className="w-full truncate text-[10px] font-medium leading-tight">
                {icon.shortName}
              </span>
              <span className="w-full truncate rounded bg-zinc-950/60 px-1 py-px font-mono text-[8.5px] text-zinc-400">
                {isCopied ? 'copied!' : icon.id}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
