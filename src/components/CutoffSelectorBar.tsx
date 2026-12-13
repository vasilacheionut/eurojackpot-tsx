import React from 'react';
import { ChevronLeft, ChevronRight, Clock, RotateCcw } from 'lucide-react';
import type { Draw } from '../types/eurojackpot';

interface CutoffSelectorBarProps {
  allDraws: Draw[];
  cutoffIndex: number;
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  scopedCount: number;
  onSelectCutoffDate: (nextDate: string) => void;
}

export const CutoffSelectorBar: React.FC<CutoffSelectorBarProps> = ({
  allDraws,
  cutoffIndex,
  cutoffDraw,
  nextTargetDraw,
  scopedCount,
  onSelectCutoffDate,
}) => {
  if (allDraws.length === 0) return null;

  const isSimulating = cutoffIndex > 0 && nextTargetDraw !== null;
  const totalCount = allDraws.length;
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

  return (
    <section
      aria-label="Selector limită istoric pentru simulare"
      className={`rounded-2xl border px-3.5 sm:px-4 py-2.5 shadow-xs transition-colors ${
        isSimulating
          ? 'bg-amber-50/90 dark:bg-amber-950/25 border-amber-400/55 dark:border-amber-500/45'
          : 'bg-white dark:bg-[#131c2e] border-slate-200/90 dark:border-[#26354f]'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between lg:flex-col lg:items-stretch gap-2 lg:gap-2.5">
        {/* Label row */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Clock
              className={`w-4 h-4 shrink-0 ${
                isSimulating
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-sky-600 dark:text-sky-400'
              }`}
            />
            <label
              htmlFor="global-cutoff-select"
              className={`text-[13px] sm:text-sm font-semibold whitespace-nowrap ${
                isSimulating
                  ? 'text-amber-900 dark:text-amber-200'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {isSimulating ? 'Simulare până la:' : 'Istoric până la:'}
            </label>
          </div>

          {isSimulating && (
            <button
              type="button"
              onClick={() => onSelectCutoffDate('latest')}
              className="md:hidden lg:inline-flex min-h-[30px] px-2.5 rounded-lg border border-amber-500/50 bg-white/80 dark:bg-[#131c2e] text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Prezent</span>
            </button>
          )}
        </div>

        {/* Stepper + Select */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0 md:max-w-xl lg:max-w-none">
          <button
            type="button"
            disabled={cutoffIndex >= totalCount - 1}
            onClick={handleStepOlder}
            title="Coboară cu o extragere spre trecut (mai veche)"
            aria-label="Extragerea anterioară (mai veche)"
            className="min-h-[36px] min-w-[36px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            id="global-cutoff-select"
            aria-label="Alege extragerea maximă inclusă în analiză și generator"
            value={currentValue}
            onChange={(e) => onSelectCutoffDate(e.target.value)}
            className="flex-1 min-w-0 min-h-[36px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] sm:text-sm font-mono-num font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 truncate"
          >
            {allDraws.map((d, idx) => {
              const drawNo = totalCount - idx;
              if (idx === 0) {
                return (
                  <option key="latest" value="latest">
                    #{drawNo} · {d.date} — Prezent (Toate {totalCount})
                  </option>
                );
              }
              const nextTarget = allDraws[idx - 1];
              return (
                <option key={d.date} value={d.date}>
                  #{drawNo} · {d.date} ({drawNo} ext. · țintă: {nextTarget.date})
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
            className="min-h-[36px] min-w-[36px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {isSimulating && (
            <button
              type="button"
              onClick={() => onSelectCutoffDate('latest')}
              title="Revino la toate extragerile până în prezent"
              className="hidden md:inline-flex lg:hidden min-h-[36px] px-3 rounded-xl border border-amber-500/50 bg-white/85 dark:bg-[#131c2e] text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-[13px] font-bold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Prezent</span>
            </button>
          )}
        </div>
      </div>

      {isSimulating && cutoffDraw && nextTargetDraw && (
        <p className="mt-1.5 text-[12.5px] font-medium text-amber-800 dark:text-amber-200/95 leading-snug">
          Extrageri vizibile în Extrageri, Matrice și Generator:{' '}
          <strong className="font-mono-num">
            {scopedCount}/{totalCount}
          </strong>{' '}
          (până la <strong className="font-mono-num">{cutoffDraw.date}</strong>). Extragerea următoare reală (
          <strong className="font-mono-num">{nextTargetDraw.date}</strong>) este exclusă din istoric pentru testare reală.
        </p>
      )}
    </section>
  );
};
