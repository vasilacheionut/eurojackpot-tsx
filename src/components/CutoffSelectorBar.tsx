import React from 'react';
import { ChevronLeft, ChevronRight, Clock, Sparkles } from 'lucide-react';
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

  const handleActivateSimulation = () => {
    if (isSimulating || allDraws.length < 2) return;
    onSelectCutoffDate(allDraws[1].date);
  };

  return (
    <section
      aria-label="Mod funcționare: Prezent sau Simulare istorică"
      className={`rounded-2xl border px-3.5 sm:px-4 py-3 shadow-xs transition-colors space-y-2.5 ${
        isSimulating
          ? 'bg-amber-50/90 dark:bg-amber-950/25 border-amber-400/55 dark:border-amber-500/45'
          : 'bg-white dark:bg-[#131c2e] border-slate-200/90 dark:border-[#26354f]'
      }`}
    >
      {/* Clear 2-mode switch: Prezent (Future) vs Simulare istorică */}
      <div
        role="group"
        aria-label="Comută între Prezent și Simulare istorică"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-100/90 dark:bg-[#182338]"
      >
        <button
          type="button"
          aria-pressed={!isSimulating}
          onClick={() => onSelectCutoffDate('latest')}
          className={`min-h-[38px] px-2.5 rounded-lg text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
            !isSimulating
              ? 'bg-white dark:bg-[#131c2e] text-sky-700 dark:text-sky-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Prezent (Viitor)</span>
        </button>

        <button
          type="button"
          disabled={allDraws.length < 2}
          aria-pressed={isSimulating}
          onClick={handleActivateSimulation}
          className={`min-h-[38px] px-2.5 rounded-lg text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
            isSimulating
              ? 'bg-amber-500 text-slate-950 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Simulare istorică</span>
        </button>
      </div>

      {!isSimulating ? (
        <p className="text-[12.5px] text-slate-600 dark:text-slate-300 leading-snug">
          Bază completă:{' '}
          <strong className="font-mono-num text-slate-900 dark:text-white">
            #{totalCount} · {latestDraw?.date}
          </strong>{' '}
          ({totalCount}/{totalCount} extrageri). Generare și verificare live pentru extragerea viitoare.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              disabled={cutoffIndex >= totalCount - 1}
              onClick={handleStepOlder}
              title="Coboară cu o extragere spre trecut (mai veche)"
              aria-label="Extragerea anterioară (mai veche)"
              className="min-h-[36px] min-w-[36px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white/85 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              id="global-cutoff-select"
              aria-label="Alege extragerea maximă inclusă în simulare"
              value={currentValue}
              onChange={(e) => onSelectCutoffDate(e.target.value)}
              className="flex-1 min-w-0 min-h-[36px] rounded-xl bg-white/90 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] font-mono-num font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 truncate"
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
              className="min-h-[36px] min-w-[36px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white/85 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {cutoffDraw && nextTargetDraw && (
            <p className="text-[12.5px] font-medium text-amber-800 dark:text-amber-200/95 leading-snug">
              Istoric oprit la{' '}
              <strong className="font-mono-num">
                {scopedCount}/{totalCount}
              </strong>{' '}
              (<strong className="font-mono-num">{cutoffDraw.date}</strong>). Extragerea{' '}
              <strong className="font-mono-num">{nextTargetDraw.date}</strong> este scoasă din bază pentru testare reală.
            </p>
          )}
        </div>
      )}
    </section>
  );
};
