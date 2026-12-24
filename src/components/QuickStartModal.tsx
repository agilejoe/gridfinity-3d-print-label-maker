import { useEffect, useState } from 'react';
import { X, ArrowRight, Box } from 'lucide-react';

export type StarterChoice = 'single-color' | 'multi-color' | 'batch';

interface QuickStartModalProps {
  onChoose: (choice: StarterChoice) => void;
  onDismiss: (dontShowAgain: boolean) => void;
}

function MiniPreview({ kind }: { kind: StarterChoice }) {
  if (kind === 'single-color') {
    return (
      <svg viewBox="0 0 64 32" className="h-9 w-16 shrink-0" aria-hidden="true">
        <rect x="2" y="6" width="60" height="20" rx="4" fill="#475569" stroke="#64748b" strokeWidth="1.5" />
        <rect x="6" y="10" width="52" height="12" rx="2" fill="#64748b" />
        <rect x="10" y="13" width="8" height="6" rx="1" fill="#cbd5e1" />
        <rect x="22" y="13" width="20" height="3.2" rx="1" fill="#e2e8f0" />
        <rect x="22" y="18" width="12" height="2.2" rx="1" fill="#94a3b8" />
      </svg>
    );
  }
  if (kind === 'multi-color') {
    return (
      <svg viewBox="0 0 64 32" className="h-9 w-16 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="56" height="24" rx="4" fill="#3f444d" />
        <rect x="2" y="6" width="60" height="20" rx="4" fill="#f59e0b" />
        <rect x="5" y="9" width="54" height="14" rx="2.5" fill="#1e1f22" />
        <rect x="9" y="13" width="8" height="6" rx="1" fill="#f59e0b" />
        <rect x="21" y="12.5" width="22" height="3.5" rx="1" fill="#f4f4f5" />
        <rect x="21" y="17.8" width="14" height="2.4" rx="1" fill="#a1a1aa" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 32" className="h-9 w-16 shrink-0" aria-hidden="true">
      <rect x="4" y="3" width="26" height="11" rx="2.5" fill="#f59e0b" />
      <rect x="6" y="5" width="22" height="7" rx="1.2" fill="#1e1f22" />
      <rect x="10" y="7.5" width="12" height="2.2" rx="0.8" fill="#f4f4f5" />

      <rect x="34" y="3" width="26" height="11" rx="2.5" fill="#f59e0b" />
      <rect x="36" y="5" width="22" height="7" rx="1.2" fill="#1e1f22" />
      <rect x="40" y="7.5" width="12" height="2.2" rx="0.8" fill="#f4f4f5" />

      <rect x="4" y="18" width="26" height="11" rx="2.5" fill="#f59e0b" />
      <rect x="6" y="20" width="22" height="7" rx="1.2" fill="#1e1f22" />
      <rect x="10" y="22.5" width="12" height="2.2" rx="0.8" fill="#f4f4f5" />

      <rect x="34" y="18" width="26" height="11" rx="2.5" fill="#f59e0b" />
      <rect x="36" y="20" width="22" height="7" rx="1.2" fill="#1e1f22" />
      <rect x="40" y="22.5" width="12" height="2.2" rx="0.8" fill="#f4f4f5" />
    </svg>
  );
}

const OPTIONS: {
  id: StarterChoice;
  title: string;
  desc: string;
  cta: string;
}[] = [
  {
    id: 'multi-color',
    title: 'Multiple colors',
    desc: 'For printers that swap colors automatically (AMS / MMU). Smooth, flat finish.',
    cta: 'Start with multiple colors',
  },
  {
    id: 'single-color',
    title: 'One color',
    desc: 'For any standard 3D printer. Raised letters that are easy to read.',
    cta: 'Start with one color',
  },
  {
    id: 'batch',
    title: 'A full set at once',
    desc: 'Load a starter plate of screw, nut, and washer labels ready to customize.',
    cta: 'Open starter set',
  },
];

/**
 * Inductive first-run dialog:
 * - One clear question ("How will you print?")
 * - Unmistakably clickable radio cards with mini visual previews and a pre-selected default
 * - Single high-contrast primary CTA matching the active selection
 */
export function QuickStartModal({ onChoose, onDismiss }: QuickStartModalProps) {
  const [selected, setSelected] = useState<StarterChoice>('multi-color');
  const activeOption = OPTIONS.find((o) => o.id === selected) ?? OPTIONS[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickstart-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-zinc-700/80 bg-zinc-900 p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => onDismiss(true)}
          aria-label="Close quick start guide"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20">
            <Box className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 id="quickstart-title" className="text-base font-bold text-white">
              How will you print?
            </h2>
            <p className="text-xs text-zinc-400">
              Choose one option below to set up your label automatically.
            </p>
          </div>
        </div>

        {/* Unmistakably selectable radio cards with visual previews */}
        <div role="radiogroup" aria-label="Printing setup" className="mt-5 space-y-2.5">
          {OPTIONS.map((opt) => {
            const isActive = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setSelected(opt.id)}
                className={`flex w-full cursor-pointer items-center gap-3.5 rounded-xl border p-3.5 text-left transition ${
                  isActive
                    ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/50'
                    : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-500 hover:bg-zinc-800/90'
                }`}
              >
                {/* Radio indicator */}
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    isActive ? 'border-amber-400 bg-amber-500/20' : 'border-zinc-500 bg-zinc-900'
                  }`}
                >
                  {isActive && <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />}
                </span>

                {/* Mini visual preview */}
                <MiniPreview kind={opt.id} />

                {/* Plain-English copy */}
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-semibold ${isActive ? 'text-white' : 'text-zinc-100'}`}>
                    {opt.title}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-zinc-400">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Single clear primary CTA + quiet skip */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <button
            type="button"
            onClick={() => onDismiss(true)}
            className="text-xs font-medium text-zinc-400 transition hover:text-zinc-200"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={() => onChoose(selected)}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.99]"
          >
            {activeOption.cta}
            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <p className="mt-3 text-center text-[10px] text-zinc-500">
          You can reopen this anytime via <strong className="text-zinc-400">? Guide</strong> in the top bar.
        </p>
      </div>
    </div>
  );
}
