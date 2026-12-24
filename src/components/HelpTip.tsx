import { useEffect, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface HelpTipProps {
  title: string;
  children: React.ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
}

/**
 * Lightweight, accessible click-to-toggle "?" popover for progressive disclosure.
 * Never auto-opens, never blocks the UI, and closes on outside click or Escape.
 */
export function HelpTip({
  title,
  children,
  align = 'right',
  widthClass = 'w-64',
}: HelpTipProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={title}
        title={title}
        className={`rounded-full p-0.5 transition ${
          open ? 'text-amber-400' : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
        }`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          className={`absolute top-6 z-40 ${widthClass} rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-left text-[11px] font-normal normal-case leading-relaxed tracking-normal text-zinc-300 shadow-2xl ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close help"
            className="absolute right-2 top-2 rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-3 w-3" />
          </button>
          <p className="pr-4 font-semibold text-amber-300">{title}</p>
          <div className="mt-1.5 space-y-1.5 text-zinc-400">{children}</div>
        </div>
      )}
    </div>
  );
}
