import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkCheck,
  CheckCircle2,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { SimulationJournalEntry } from '../types/eurojackpot';
import { EUROJACKPOT_RANDOM_BASELINE_PCT } from '../utils/localAdvisor';

interface SimulationJournalPanelProps {
  entries: SimulationJournalEntry[];
  onJumpToCutoffDate: (cutoffDate: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export const SimulationJournalPanel: React.FC<SimulationJournalPanelProps> = ({
  entries,
  onJumpToCutoffDate,
  onDeleteEntry,
  onClearAll,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = useMemo(() => {
    const totalSteps = entries.length;
    const filterMatches = entries.filter((e) => e.filterMatchedTarget).length;
    const totalVariants = entries.reduce((sum, e) => sum + e.variantCount, 0);
    const totalPrizes = entries.reduce((sum, e) => sum + e.prizesCount, 0);
    const stepsWithPrize = entries.filter((e) => e.prizesCount > 0).length;
    const winRatePct =
      totalVariants > 0 ? (totalPrizes / totalVariants) * 100 : 0;
    const deltaPct = winRatePct - EUROJACKPOT_RANDOM_BASELINE_PCT;

    let bestEntry: SimulationJournalEntry | null = null;
    for (const e of entries) {
      if (e.bestTier === null) continue;
      if (!bestEntry || bestEntry.bestTier === null || e.bestTier < bestEntry.bestTier) {
        bestEntry = e;
      }
    }

    return {
      totalSteps,
      filterMatches,
      filterPct: totalSteps > 0 ? ((filterMatches / totalSteps) * 100).toFixed(1) : '0.0',
      totalVariants,
      totalPrizes,
      stepsWithPrize,
      winRatePct,
      deltaPct,
      bestEntry,
    };
  }, [entries]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white inline-flex items-center gap-2">
            <BookmarkCheck className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Jurnal de simulare pas-cu-pas</span>
            {entries.length > 0 && (
              <span className="text-xs font-mono-num font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300">
                {entries.length}
              </span>
            )}
          </h3>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Salvează fiecare pas din Generator (în modul <strong>Simulare</strong>) și urmărește rezultatele reale pe măsură ce urci spre <strong>Prezent</strong>.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-1.5 shrink-0">
            {confirmClear ? (
              <>
                <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  Ștergi tot?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Da
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Nu
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[34px] px-2.5 rounded-xl border border-rose-500/40 bg-rose-50 hover:bg-rose-100 dark:border-rose-400/35 dark:bg-rose-950/35 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Șterge jurnalul</span>
              </button>
            )}
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="text-[13px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          Încă nu ai pași salvați. Activează <strong>Simulare</strong> în bara de sus, generează variante în <strong>Generator</strong>, apoi apasă <strong>Salvează pasul</strong> din panoul <strong>Țintă reală</strong>. Datele rămân salvate local pe acest dispozitiv.
        </p>
      ) : (
        <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-[#22304a]">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Pași salvați
              </span>
              <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                {summary.totalSteps}
              </strong>
              <span className="block text-xs text-slate-400 font-mono-num">
                {summary.stepsWithPrize} cu premiu
              </span>
            </div>

            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Ținte în filtru
              </span>
              <strong className="font-mono-num text-base font-bold text-sky-700 dark:text-sky-400">
                {summary.filterMatches}/{summary.totalSteps}
              </strong>
              <span className="block text-xs text-slate-400 font-mono-num">
                {summary.filterPct}% potrivire tipar
              </span>
            </div>

            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Premii / variante
              </span>
              <strong className="font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                {summary.totalPrizes}/{summary.totalVariants}
              </strong>
              {summary.totalVariants > 0 ? (
                <span
                  className={`block text-[11px] font-mono-num font-semibold ${
                    summary.deltaPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {summary.winRatePct.toFixed(2)}% ({summary.deltaPct >= 0 ? '+' : '−'}
                  {Math.abs(summary.deltaPct).toFixed(2)} pp vs ~{EUROJACKPOT_RANDOM_BASELINE_PCT}%)
                </span>
              ) : (
                <span className="block text-xs text-slate-400 font-mono-num">
                  Fără variante salvate
                </span>
              )}
            </div>

            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Cel mai bun scor
              </span>
              <strong className="font-mono-num text-base font-bold text-blue-600 dark:text-sky-400">
                {summary.bestEntry && summary.bestEntry.bestTier !== null
                  ? `Cat. ${summary.bestEntry.bestTier} (${summary.bestEntry.bestPattern})`
                  : 'Niciun premiu'}
              </strong>
              {summary.bestEntry && (
                <span className="block text-xs text-slate-400 font-mono-num">
                  #{summary.bestEntry.targetDrawNo} · {summary.bestEntry.targetDate}
                </span>
              )}
            </div>
          </div>

          {/* Entries list */}
          <div className="divide-y divide-slate-100 dark:divide-[#22304a]">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[13px]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <button
                      type="button"
                      onClick={() => onJumpToCutoffDate(entry.cutoffDate)}
                      title="Sari la acest pas în bara Istoric"
                      className="font-mono-num font-bold text-amber-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>
                        #{entry.cutoffDrawNo} → #{entry.targetDrawNo} ({entry.targetDate})
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    </button>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded-md border ${
                        entry.filterMatchedTarget
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100 dark:bg-[#1b273d] text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {entry.filterMatchedTarget ? (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      ) : (
                        <XCircle className="w-3 h-3 shrink-0" />
                      )}
                      <span>Tipar {entry.filterMatchedTarget ? 'DA' : 'NU'}</span>
                    </span>
                  </div>

                  {entry.rulesSummary && (
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                      {entry.rulesSummary}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="flex items-center gap-3 font-mono-num text-[12.5px]">
                    <span className="text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {entry.variantCount} var.
                    </span>
                    <span
                      className={`font-bold whitespace-nowrap ${
                        entry.bestTier !== null
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {entry.bestPattern
                        ? `${entry.bestPattern}${entry.bestTier !== null ? ` · C${entry.bestTier}` : ''}`
                        : '—'}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      Premii:{' '}
                      <strong className={entry.prizesCount > 0 ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                        {entry.prizesCount}
                      </strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Șterge pasul #${entry.targetDrawNo}`}
                    title="Șterge acest pas"
                    className="h-[30px] w-[30px] rounded-lg border border-transparent hover:border-rose-500/35 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
