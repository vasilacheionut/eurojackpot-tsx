import React, { useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import type { Draw } from '../types/eurojackpot';

interface CutoffSelectorBarProps {
  allDraws: Draw[];
  cutoffIndex: number;
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  scopedCount: number;
  displayedStats?: { shown: number; total: number } | null;
  onSelectCutoffDate: (nextDate: string) => void;
}

export const CutoffSelectorBar: React.FC<CutoffSelectorBarProps> = ({
  allDraws,
  cutoffIndex,
  cutoffDraw,
  nextTargetDraw,
  scopedCount,
  displayedStats = null,
  onSelectCutoffDate,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onWindowScroll = () => {
      setIsScrolled(window.scrollY > 6);
    };
    onWindowScroll();
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWindowScroll);
  }, []);

  if (allDraws.length === 0) return null;

  const isSimulating = cutoffIndex > 0 && nextTargetDraw !== null;
  const totalCount = allDraws.length;
  const latestDraw = allDraws[0];
  const cutoffDrawNo = totalCount - cutoffIndex;
  const currentValue =
    cutoffIndex <= 0 ? 'latest' : (allDraws[cutoffIndex]?.date ?? 'latest');

  const handleStepOlder = () => {
    const nextIdx = Math.min(totalCount - 1, cutoffIndex + 1);
    if (nextIdx !== cutoffIndex) {
      onSelectCutoffDate(allDraws[nextIdx].date);
    }
  };

  const handleStepNewer = () => {
    const nextIdx = Math.max(0, cutoffIndex - 1);
    onSelectCutoffDate(nextIdx === 0 ? 'latest' : allDraws[nextIdx].date);
  };

  const handleStepDelta = (deltaOlder: number) => {
    const nextIdx = Math.min(totalCount - 1, Math.max(0, cutoffIndex + deltaOlder));
    if (nextIdx !== cutoffIndex) {
      onSelectCutoffDate(nextIdx === 0 ? 'latest' : allDraws[nextIdx].date);
    }
  };

  const mainStatusText = !isSimulating ? (
    <>
      Bază completă{' '}
      <strong className="font-mono-num text-slate-900 dark:text-white">
        #{totalCount} · {latestDraw?.date}
      </strong>{' '}
      <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">
        ({scopedCount}/{totalCount})
      </strong>{' '}
      — Extragere viitoare
    </>
  ) : (
    cutoffDraw &&
    nextTargetDraw && (
      <>
        Simulare{' '}
        <strong className="font-mono-num text-amber-950 dark:text-amber-100">
          #{cutoffDrawNo} · {cutoffDraw.date}
        </strong>{' '}
        <strong className="font-mono-num text-amber-700 dark:text-amber-300">
          ({scopedCount}/{totalCount})
        </strong>
        {' · '}Țintă:{' '}
        <strong className="font-mono-num text-amber-950 dark:text-amber-100">
          {nextTargetDraw.date}
        </strong>
      </>
    )
  );

  const stepBtnClass = isSimulating
    ? 'border-amber-500/60 dark:border-amber-400/50 bg-amber-50/90 dark:bg-[#241b0d] hover:bg-amber-100/90 dark:hover:bg-[#2f2311] text-amber-800 dark:text-amber-300 focus-visible:ring-amber-500'
    : 'border-slate-300 dark:border-[#2a3b58] bg-white/90 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 focus-visible:ring-sky-500';

  return (
    <>
      <section
        aria-label="Selector istoric extrageri (Left / Right)"
        className={`sticky top-[48px] md:top-16 z-20 w-full overflow-x-clip border-b backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-[160ms] ease-out ${
          isSimulating
            ? 'bg-amber-50/95 dark:bg-[#1f180e]/95 border-amber-500/40 dark:border-amber-500/35'
            : 'bg-white/95 dark:bg-[#0e1729]/95 border-slate-200/80 dark:border-[#22314a]'
        } ${
          isScrolled
            ? 'lg:shadow-[0_8px_20px_-6px_rgba(15,23,42,0.12)] lg:dark:shadow-[0_8px_20px_-6px_rgba(2,6,23,0.65)]'
            : ''
        }`}
      >
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-2 sm:px-6 h-[45px] md:h-[51px] flex items-center">
          <div className="w-full flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors duration-[160ms] ease-out ${
                isSimulating
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Istoric:</span>
            </span>

            <button
              type="button"
              disabled={cutoffIndex >= totalCount - 1}
              onClick={() => handleStepDelta(10)}
              title="Coboară cu 10 extrageri spre trecut"
              aria-label="Înapoi cu 10 extrageri"
              className={`hidden sm:inline-flex h-[34px] md:h-[36px] px-2 rounded-xl border text-[11.5px] font-mono-num font-bold items-center justify-center transition-[background-color,border-color,color] duration-[160ms] ease-out disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${stepBtnClass}`}
            >
              −10
            </button>

            <button
              type="button"
              disabled={cutoffIndex >= totalCount - 1}
              onClick={handleStepOlder}
              title="Coboară cu o extragere spre trecut (mai veche)"
              aria-label="Extragerea anterioară (mai veche)"
              className={`h-[34px] w-[34px] md:h-[36px] md:w-[36px] rounded-xl border inline-flex items-center justify-center transition-[background-color,border-color,color] duration-[160ms] ease-out disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${stepBtnClass}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative flex-1 min-w-0 md:max-w-[400px]">
              <select
                id="global-cutoff-select"
                aria-label="Alege extragerea maximă inclusă în istoric"
                value={currentValue}
                onChange={(e) => onSelectCutoffDate(e.target.value)}
                className={`w-full h-[34px] md:h-[36px] appearance-none rounded-xl border pl-2.5 sm:pl-3 pr-8 sm:pr-9 text-[11.5px] min-[390px]:text-[12px] sm:text-[13px] font-mono-num font-semibold focus-visible:outline-none focus-visible:ring-2 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out ${
                  isSimulating
                    ? 'border-amber-500/75 dark:border-amber-400/65 ring-1 ring-amber-400/25 bg-amber-50/75 dark:bg-[#231a0d] text-amber-950 dark:text-amber-100 focus-visible:ring-amber-500'
                    : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50/90 dark:bg-[#1b273d] text-slate-900 dark:text-slate-100 focus-visible:ring-sky-500'
                }`}
              >
                {allDraws.map((d, idx) => {
                  const drawNo = totalCount - idx;
                  if (idx === 0) {
                    return (
                      <option key="latest" value="latest">
                        #{drawNo} · {d.date} · Prezent
                      </option>
                    );
                  }
                  const nextTarget = allDraws[idx - 1];
                  return (
                    <option key={d.date} value={d.date}>
                      #{drawNo} · {d.date} → {nextTarget.date}
                    </option>
                  );
                })}
              </select>
              <ChevronDown
                aria-hidden="true"
                className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 ${
                  isSimulating
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
            </div>

            <button
              type="button"
              disabled={cutoffIndex <= 0}
              onClick={handleStepNewer}
              title="Urcă cu o extragere spre prezent (mai nouă)"
              aria-label="Extragerea următoare (spre prezent)"
              className={`h-[34px] w-[34px] md:h-[36px] md:w-[36px] rounded-xl border inline-flex items-center justify-center transition-[background-color,border-color,color] duration-[160ms] ease-out disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${stepBtnClass}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={cutoffIndex <= 0}
              onClick={() => handleStepDelta(-10)}
              title="Urcă cu 10 extrageri spre prezent"
              aria-label="Înainte cu 10 extrageri"
              className={`hidden sm:inline-flex h-[34px] md:h-[36px] px-2 rounded-xl border text-[11.5px] font-mono-num font-bold items-center justify-center transition-[background-color,border-color,color] duration-[160ms] ease-out disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${stepBtnClass}`}
            >
              +10
            </button>

            {isSimulating && (
              <button
                type="button"
                onClick={() => onSelectCutoffDate('latest')}
                title="Revino instant la ultima extragere (Prezent)"
                aria-label="Revino la Prezent"
                className="hidden sm:inline-flex h-[34px] md:h-[36px] px-2.5 rounded-xl border border-emerald-500/55 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-[12px] font-bold items-center justify-center whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Prezent
              </button>
            )}

            <div className="hidden lg:flex flex-1 min-w-0 items-center justify-end text-right">
              {isSimulating ? (
                <div
                  role="status"
                  className="inline-flex items-center gap-1.5 max-w-full rounded-lg border border-amber-500/45 dark:border-amber-400/40 bg-amber-100/80 dark:bg-amber-950/50 px-2.5 py-1 text-xs text-amber-900 dark:text-amber-200 transition-[background-color,border-color,color] duration-[160ms] ease-out"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <p className="truncate font-medium">{mainStatusText}</p>
                </div>
              ) : (
                <p className="text-xs truncate text-slate-600 dark:text-slate-300 transition-colors duration-[160ms] ease-out">
                  {mainStatusText}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile & Tablet non-sticky status line / compact simulation banner */}
      <div className="lg:hidden w-full max-w-7xl mx-auto px-3 pt-1.5">
        {isSimulating ? (
          <div
            role="status"
            className="rounded-xl border border-amber-500/45 dark:border-amber-400/40 bg-amber-50/95 dark:bg-amber-950/40 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] min-[390px]:text-[11.5px] leading-snug text-amber-900 dark:text-amber-200 transition-[background-color,border-color,color] duration-[160ms] ease-out"
          >
            <div className="flex items-start gap-1.5 min-w-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="font-medium min-w-0">{mainStatusText}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {displayedStats && (
                <span className="font-mono-num font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 whitespace-nowrap">
                  {displayedStats.shown}/{displayedStats.total}
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelectCutoffDate('latest')}
                className="sm:hidden px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer"
              >
                Prezent
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[11px] min-[390px]:text-[11.5px] leading-snug text-slate-600 dark:text-slate-400 transition-colors duration-[160ms] ease-out">
            <p className="min-w-0 truncate">{mainStatusText}</p>
            {displayedStats && (
              <strong className="shrink-0 font-mono-num text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                Afișate: {displayedStats.shown}/{displayedStats.total}
              </strong>
            )}
          </div>
        )}
      </div>
    </>
  );
};

