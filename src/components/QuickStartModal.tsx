import { Layers, LayoutGrid, Sparkles, X, ArrowRight, Box } from 'lucide-react';

export type StarterChoice = 'single-color' | 'multi-color' | 'batch';

interface QuickStartModalProps {
  onChoose: (choice: StarterChoice) => void;
  onDismiss: (dontShowAgain: boolean) => void;
}

/**
 * Calm, dismissible first-run card designed for newcomers who may be new to
 * 3D printing or Gridfinity. Picks sensible defaults in one click and never
 * forces a multi-step tour.
 */
export function QuickStartModal({ onChoose, onDismiss }: QuickStartModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickstart-title"
    >
      <div className="relative w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => onDismiss(true)}
          aria-label="Close quick start guide"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20">
            <Box className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 id="quickstart-title" className="text-base font-bold text-white">
              Welcome! Make your first Gridfinity label
            </h2>
            <p className="text-xs text-zinc-400">
              No CAD needed. Gridfinity bins use 42 mm squares — pick a starting point below.
            </p>
          </div>
        </div>

        {/* 3 simple steps strip */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-2.5 text-center text-[11px]">
          <div>
            <span className="font-semibold text-amber-400">1. Style</span>
            <div className="text-[10px] text-zinc-500">Pick size &amp; print type</div>
          </div>
          <div>
            <span className="font-semibold text-amber-400">2. Content</span>
            <div className="text-[10px] text-zinc-500">Choose icon &amp; text</div>
          </div>
          <div>
            <span className="font-semibold text-amber-400">3. Export</span>
            <div className="text-[10px] text-zinc-500">Slice &amp; 3D print</div>
          </div>
        </div>

        {/* Goal starter cards */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => onChoose('single-color')}
            className="group flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-left transition hover:border-amber-500/60 hover:bg-zinc-800/70"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 group-hover:bg-amber-500/20 group-hover:text-amber-300">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white">
                  I have a 1-color 3D printer
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  Sets <strong className="text-zinc-200">Embossed + Flat Plate</strong> — easiest
                  beginner print. Export as <strong className="text-zinc-200">STL</strong> (optional
                  pause for a 2nd color).
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-amber-400" />
          </button>

          <button
            type="button"
            onClick={() => onChoose('multi-color')}
            className="group flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-left transition hover:border-amber-500/60 hover:bg-zinc-800/70"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 group-hover:bg-amber-500/20 group-hover:text-amber-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white">
                  I have a multi-color printer (AMS / MMU)
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  Sets <strong className="text-zinc-200">Flush Inlay + Slide-in Tab</strong> —
                  smooth top face with crisp colors. Export as{' '}
                  <strong className="text-zinc-200">3MF</strong>.
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-amber-400" />
          </button>

          <button
            type="button"
            onClick={() => onChoose('batch')}
            className="group flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-left transition hover:border-amber-500/60 hover:bg-zinc-800/70"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 group-hover:bg-amber-500/20 group-hover:text-amber-300">
                <LayoutGrid className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white">
                  I want to print a whole set at once
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  Opens <strong className="text-zinc-200">Batch Mode</strong> with a starter list of
                  screw, nut, and washer labels arranged on one plate.
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-amber-400" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3 text-[11px]">
          <span className="text-zinc-500">
            You can reopen this anytime via <strong className="text-zinc-300">? Guide</strong> in
            the top bar.
          </span>
          <button
            type="button"
            onClick={() => onDismiss(true)}
            className="font-medium text-zinc-400 transition hover:text-white"
          >
            Skip &amp; explore
          </button>
        </div>
      </div>
    </div>
  );
}
