import React, { useEffect } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

interface MobileFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  subtitleClassName?: string;
  icon?: React.ReactNode;
  activeCount?: number;
  stickySubHeader?: React.ReactNode;
  bodyRef?: React.RefObject<HTMLDivElement | null>;
  canReset?: boolean;
  resetLabel?: string;
  resetIcon?: React.ReactNode;
  resetButtonClassName?: string;
  onReset?: () => void;
  primaryActionLabel?: string;
  primaryActionIcon?: React.ReactNode;
  onPrimaryAction?: () => void;
  mobileOnly?: boolean;
  maxWidthClass?: string;
  zIndexClass?: string;
  children: React.ReactNode;
}

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  subtitleClassName,
  icon,
  activeCount = 0,
  stickySubHeader,
  bodyRef,
  canReset = false,
  resetLabel = 'Reset',
  resetIcon,
  resetButtonClassName,
  onReset,
  primaryActionLabel = 'Vezi rezultate',
  primaryActionIcon,
  onPrimaryAction,
  mobileOnly = true,
  maxWidthClass = 'sm:max-w-xl',
  zIndexClass = 'z-[45]',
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
      className={`fixed inset-0 ${zIndexClass} ${
        mobileOnly ? 'lg:hidden ' : ''
      }flex items-stretch sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Full-screen modal on mobile, centered dialog on sm+ (matches Extrageri Filtre modal) */}
      <div
        className={`w-full h-[100dvh] sm:h-auto ${maxWidthClass} sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl bg-white dark:bg-[#131c2e] border-0 sm:border sm:border-slate-200 sm:dark:border-[#26354f] shadow-2xl overflow-hidden`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 dark:border-[#26354f]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {icon ?? (
                <SlidersHorizontal className="w-4 h-4 shrink-0 text-blue-600 dark:text-sky-400" />
              )}
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
                {title}
              </h2>
              {activeCount > 0 && (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 shrink-0">
                  {activeCount}
                </span>
              )}
            </div>
            {subtitle && (
              <p
                className={`text-[13px] font-medium truncate mt-0.5 ${
                  subtitleClassName ?? 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#243451] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Optional Sticky Sub-Header (pinned between header and scroll body) */}
        {stickySubHeader && (
          <div className="shrink-0 px-3.5 sm:px-5 py-2.5 border-b border-slate-200 dark:border-[#26354f] bg-slate-50/95 dark:bg-[#101829]/95">
            {stickySubHeader}
          </div>
        )}

        {/* Scrollable Body */}
        <div
          ref={bodyRef}
          className="flex-1 min-w-0 p-3.5 sm:p-5 overflow-y-auto overflow-x-hidden thin-scrollbar overscroll-contain space-y-3"
        >
          {children}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
          {onReset && (
            <button
              type="button"
              disabled={!canReset}
              onClick={onReset}
              className={`min-h-[42px] px-3.5 sm:px-4 py-2 rounded-xl border text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${
                canReset
                  ? (resetButtonClassName ??
                    'border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65')
                  : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] text-slate-500 dark:text-slate-400'
              }`}
            >
              {resetIcon}
              <span>{resetLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (onPrimaryAction) {
                onPrimaryAction();
              } else {
                onClose();
              }
            }}
            className={`${
              onReset ? 'flex-1 sm:flex-initial' : 'w-full'
            } min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-[13px] sm:text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer`}
          >
            {primaryActionIcon}
            <span className="truncate">{primaryActionLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
