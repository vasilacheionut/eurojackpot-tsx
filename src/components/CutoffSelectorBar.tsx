import React from 'react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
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
  if (allDraws.length === 0) return null;

  const isSimulating = cutoffIndex > 0 && nextTargetDraw !== null;
  const totalCount = allDraws.length;
  const latestDraw = allDraws[0];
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

  const statusContent = (
    <>
      {!isSimulating ? (
        <>
          Bază completă{' '}
          <strong className="font-mono-num text-slate-900 dark:text-white">
            #{totalCount} · {latestDraw?.date}
          </strong>{' '}
          — Generare și verificare pentru extragerea viitoare.
        </>
      ) : (
        cutoffDraw &&
        nextTargetDraw && (
          <>
            Istoric oprit la{' '}
            <strong className="font-mono-num">
              {scopedCount}/{totalCount} ({cutoffDraw.date})
            </strong>
            {' · '}Extragerea{' '}
            <strong className="font-mono-num">{nextTargetDraw.date}</strong>{' '}
            este scoasă pentru testare.
          </>
        )
      )}
      {displayedStats && (
        <span className="lg:hidden">
          {' · '}
          <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">
            Afișate: {displayedStats.shown}/{displayedStats.total}
          </strong>
        </span>
      )}
    </>
  );

  return (
    <>
      <section
        aria-label="Selector istoric extrageri (Left / Right)"
        className={`sticky top-[48px] md:top-16 z-20 border-b border-slate-200/80 dark:border-[#22314a] backdrop-blur-md transition-colors ${
          isSimulating
            ? 'bg-amber-50/95 dark:bg-[#1f180e]/95'
            : 'bg-white/95 dark:bg-[#0e1729]/95'
        }`}
      >
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-2 sm:px-6 h-[45px] md:h-[51px] flex items-center">
          <div className="w-full flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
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
              onClick={handleStepOlder}
              title="Coboară cu o extragere spre trecut (mai veche)"
              aria-label="Extragerea anterioară (mai veche)"
              className="h-[34px] w-[34px] md:h-[36px] md:w-[36px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white/90 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              id="global-cutoff-select"
              aria-label="Alege extragerea maximă inclusă în istoric"
              value={currentValue}
              onChange={(e) => onSelectCutoffDate(e.target.value)}
              className={`flex-1 min-w-0 md:max-w-[430px] h-[34px] md:h-[36px] rounded-xl border border-slate-300 dark:border-[#2a3b58] px-2 sm:px-2.5 text-[11.5px] min-[390px]:text-[12px] sm:text-[13px] font-mono-num font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 truncate transition-colors ${
                isSimulating
                  ? 'bg-white/95 dark:bg-[#171f2e] text-amber-950 dark:text-amber-100'
                  : 'bg-slate-50/90 dark:bg-[#1b273d] text-slate-900 dark:text-slate-100'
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

            <button
              type="button"
              disabled={cutoffIndex <= 0}
              onClick={handleStepNewer}
              title="Urcă cu o extragere spre prezent (mai nouă)"
              aria-label="Extragerea următoare (spre prezent)"
              className="h-[34px] w-[34px] md:h-[36px] md:w-[36px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white/90 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="hidden lg:flex flex-1 min-w-0 items-center justify-end text-right">
              <p
                className={`text-xs truncate ${
                  isSimulating
                    ? 'font-medium text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {statusContent}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile & Tablet non-sticky status line: integrates Afișate on Extrageri and saves a dedicated row */}
      <div className="lg:hidden w-full max-w-7xl mx-auto px-3 pt-1.5">
        <p
          className={`text-[11.5px] leading-snug ${
            isSimulating
              ? 'font-medium text-amber-700 dark:text-amber-300'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {statusContent}
        </p>
      </div>
    </>
  );
};
