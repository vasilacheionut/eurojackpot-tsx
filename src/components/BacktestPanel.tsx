import React from 'react';
import { ChevronDown, History } from 'lucide-react';
import type { BacktestResult } from '../types/eurojackpot';
import { EUROJACKPOT_RANDOM_BASELINE_PCT } from '../utils/localAdvisor';

interface BacktestPanelProps {
  allDrawsLength: number;
  subtitle: string;
  btWindow: number;
  btTicketsPerDraw: number;
  isBacktesting: boolean;
  backtestResult: BacktestResult | null;
  strictMode?: boolean;
  onWindowChange: (next: number) => void;
  onTicketsPerDrawChange: (next: number) => void;
  onRunBacktest: () => void;
}

export const BacktestPanel: React.FC<BacktestPanelProps> = ({
  allDrawsLength,
  subtitle,
  btWindow,
  btTicketsPerDraw,
  isBacktesting,
  backtestResult,
  strictMode = false,
  onWindowChange,
  onTicketsPerDrawChange,
  onRunBacktest,
}) => {
  return (
    <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
            Backtest pe Istoric (Simulare Premii)
          </h3>
          <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
          <span>Fereastră istoric</span>
          <div className="relative">
            <select
              value={btWindow}
              onChange={(e) => onWindowChange(Number(e.target.value))}
              className="w-full min-h-[42px] appearance-none rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-3 pr-9 text-[13px] sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer truncate"
            >
              <option value={50}>Ultimele 50 extrageri</option>
              <option value={100}>Ultimele 100 extrageri</option>
              <option value={250}>Ultimele 250 extrageri</option>
              <option value={0}>Tot istoricul ({allDrawsLength})</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
          <span>Variante / extragere</span>
          <div className="relative">
            <select
              value={btTicketsPerDraw}
              onChange={(e) => onTicketsPerDrawChange(Number(e.target.value))}
              className="w-full min-h-[42px] appearance-none rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-3 pr-9 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer truncate"
            >
              <option value={1}>1 variantă</option>
              <option value={3}>3 variante</option>
              <option value={5}>5 variante</option>
              <option value={10}>10 variante</option>
              <option value={20}>20 variante</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400"
            />
          </div>
        </label>

        <button
          type="button"
          disabled={allDrawsLength === 0 || isBacktesting}
          onClick={onRunBacktest}
          className="col-span-2 sm:col-span-1 min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <History className="w-4 h-4 shrink-0" />
          <span>{isBacktesting ? 'Se simulează...' : 'Simulează Backtest'}</span>
        </button>
      </div>

      {!backtestResult ? (
        <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-[#22304a]">
          Apasă <strong>Simulează Backtest</strong> pentru a vedea câte premii teoretice (Cat. 1–12) ar fi obținut regulile active pe extragerile trecute.
        </p>
      ) : (
        <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-[#22304a]">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Bilete simulate
              </span>
              <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                {backtestResult.totalTickets}
              </strong>
              <span className="block text-xs text-slate-400 font-mono-num">
                {backtestResult.drawsTested} ext. × {backtestResult.ticketsPerDraw}
              </span>
            </div>

            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Bilete premiate
              </span>
              <strong className="font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                {backtestResult.winningTickets}
              </strong>
              {(() => {
                const winRateNum =
                  backtestResult.totalTickets > 0
                    ? (backtestResult.winningTickets / backtestResult.totalTickets) * 100
                    : 0;
                const delta = winRateNum - EUROJACKPOT_RANDOM_BASELINE_PCT;
                const sign = delta >= 0 ? '+' : '−';
                return (
                  <div className="space-y-0.5">
                    <span className="block text-xs text-slate-400 font-mono-num">
                      {winRateNum.toFixed(2)}% rată premiu
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono-num font-semibold ${
                        delta >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <span>
                        {sign}
                        {Math.abs(delta).toFixed(2)} pp
                      </span>
                      <span className="text-slate-400 font-normal">
                        vs ~{EUROJACKPOT_RANDOM_BASELINE_PCT}% aleator
                      </span>
                    </span>
                  </div>
                );
              })()}
            </div>

            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Extrageri prinse
              </span>
              <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                {backtestResult.drawsWithAnyPrize} / {backtestResult.drawsTested}
              </strong>
              <span className="block text-xs text-slate-400 font-mono-num">
                Tipar potrivit: {backtestResult.filterMatchDraws}
              </span>
            </div>

            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                Cel mai bun scor
              </span>
              <strong className="font-mono-num text-base font-bold text-blue-600 dark:text-sky-400">
                {backtestResult.bestHit
                  ? `Cat. ${backtestResult.bestHit.tier} (${backtestResult.bestHit.pattern})`
                  : 'Niciun premiu'}
              </strong>
              <span className="block text-xs text-slate-400 font-mono-num">
                {backtestResult.windowStartDate} – {backtestResult.windowEndDate}
              </span>
            </div>
          </div>

          {!strictMode && backtestResult.relaxedTickets > 0 && (
            <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
              Notă: {backtestResult.relaxedTickets} bilete au fost relaxate automat deoarece constrângerile alese nu au putut fi satisfăcute strict.
            </p>
          )}

          {strictMode && (backtestResult.unfilledTickets ?? 0) > 0 && (
            <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
              Notă: {backtestResult.unfilledTickets} sloturi nu au putut fi generate fără a încălca regulile stricte selectate (generatorul nu relaxează constrângerile).
            </p>
          )}

          {/* 12 Prize Tiers Grid */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Distribuție premii pe categorii oficiale (Cat. 1–12)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-4 gap-y-1.5 text-[13px]">
              {backtestResult.tierCounts.map((t) => (
                <div
                  key={t.tier}
                  className="flex items-center justify-between py-1 border-b border-slate-100/80 dark:border-[#22304a]/70"
                >
                  <span
                    className={
                      t.count > 0
                        ? 'font-semibold text-slate-800 dark:text-slate-100'
                        : 'text-slate-400 dark:text-slate-500'
                    }
                  >
                    Cat. {t.tier}{' '}
                    <span className="font-mono-num text-xs opacity-80">
                      ({t.pattern})
                    </span>
                  </span>
                  <span
                    className={`font-mono-num font-bold ${
                      t.count > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {t.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Best Simulated Hits */}
          {backtestResult.topHits.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
              <div className="space-y-0.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Cele mai bune potriviri simulate
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Variante de control pe date trecute (pentru verificarea filtrului). Pentru următoarea extragere, joacă variantele generate sus cu <strong className="text-slate-700 dark:text-slate-200">Prezent</strong> activ.
                </p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-[#22304a]">
                {backtestResult.topHits.map((hit, idx) => {
                  const actualMainSet = new Set(hit.actualMain);
                  const actualEuroSet = new Set(hit.actualEuro);
                  return (
                    <div
                      key={`${hit.date}-${hit.tier}-${idx}`}
                      className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[13px]"
                    >
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-mono-num">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {hit.date}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          Cat. {hit.tier} ({hit.pattern})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 font-mono-num text-[13px]">
                        {hit.ticketMain.map((n) => (
                          <span
                            key={`m-${n}`}
                            className={
                              actualMainSet.has(n)
                                ? 'font-bold text-emerald-600 dark:text-emerald-400 underline decoration-emerald-500/60 underline-offset-2'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {String(n).padStart(2, '0')}
                          </span>
                        ))}
                        <span className="text-slate-400 px-0.5">+</span>
                        {hit.ticketEuro.map((e) => (
                          <span
                            key={`e-${e}`}
                            className={
                              actualEuroSet.has(e)
                                ? 'font-bold text-amber-600 dark:text-amber-400 underline decoration-amber-500/60 underline-offset-2'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            E{String(e).padStart(2, '0')}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
