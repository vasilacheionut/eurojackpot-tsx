import React, { useEffect } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';

interface MobileFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  subtitleClassName?: string;
  activeCount?: number;
  canReset?: boolean;
  onReset?: () => void;
  primaryActionLabel?: string;
  primaryActionIcon?: React.ReactNode;
  onPrimaryAction?: () => void;
  children: React.ReactNode;
}

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  subtitleClassName,
  activeCount = 0,
  canReset = false,
  onReset,
  primaryActionLabel = 'Vezi rezultate',
  primaryActionIcon,
  onPrimaryAction,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[45] lg:hidden flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Închide panoul de filtre"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs cursor-pointer"
      />

      {/* Slide-up Bottom Sheet */}
      <div className="relative z-10 w-full max-h-[90dvh] rounded-t-3xl bg-white dark:bg-[#131c2e] border-t border-slate-200 dark:border-[#26354f] shadow-2xl flex flex-col overflow-hidden">
        {/* Drag Handle */}
        <div className="flex justify-center pt-2 pb-1 shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600"
          />
        </div>

        {/* Sheet Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 pb-2.5 pt-0.5 border-b border-slate-200/80 dark:border-[#22304a]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-blue-600 dark:text-sky-400" />
              <h2 className="font-display font-bold text-[15px] sm:text-base text-slate-900 dark:text-white truncate">
                {title}
              </h2>
              {activeCount > 0 && (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                  {activeCount}
                </span>
              )}
            </div>
            {subtitle && (
              <p
                className={`text-xs mt-0.5 truncate ${
                  subtitleClassName ?? 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canReset && onReset && (
              <button
                type="button"
                onClick={onReset}
                className="min-h-[36px] px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Închide"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Filter Controls */}
        <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-3 space-y-3.5 overscroll-contain">
          {children}
        </div>

        {/* Fixed Bottom Action */}
        <div className="shrink-0 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200/80 dark:border-[#22304a] bg-slate-50/95 dark:bg-[#0f172a]/95 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => {
              if (onPrimaryAction) {
                onPrimaryAction();
              } else {
                onClose();
              }
            }}
            className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            {primaryActionIcon}
            <span>{primaryActionLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
