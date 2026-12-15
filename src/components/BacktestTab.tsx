import React, { useMemo, useState } from 'react';
import { BookOpen, RotateCcw, SlidersHorizontal, Wand2, X } from 'lucide-react';
import type { BacktestResult, Draw, Generator2Config } from '../types/eurojackpot';
import { getActiveRuleEntries } from '../utils/eurojackpotMath';
import {
  countGenerator2HistoricalMatches,
  DEFAULT_GENERATOR2_CONFIG,
  getGenerator2ActiveChips,
  isGenerator2Modified,
} from '../utils/generator2Solver';
import { BacktestPanel } from './BacktestPanel';
import { MobileFilterSheet } from './MobileFilterSheet';

interface BacktestTabProps {
  allDraws: Draw[];
  cutoffDraw?: Draw | null;
  config: Generator2Config;
  isImpossible: boolean;
  btWindow: number;
  btTicketsPerDraw: number;
  isBacktesting: boolean;
  backtestResult: BacktestResult | null;
  onWindowChange: (next: number) => void;
  onTicketsPerDrawChange: (next: number) => void;
  onRunBacktest: () => void;
  onChangeConfig: (next: Generator2Config) => void;
  onOpenNumbersModal: () => void;
  onOpenAdvancedModal: () => void;
  onOpenGuide: () => void;
  onOpenGenerator?: () => void;
}

export const BacktestTab: React.FC<BacktestTabProps> = ({
  allDraws,
  cutoffDraw = null,
  config,
  isImpossible,
  btWindow,
  btTicketsPerDraw,
  isBacktesting,
  backtestResult,
  onWindowChange,
  onTicketsPerDrawChange,
  onRunBacktest,
  onChangeConfig,
  onOpenNumbersModal,
  onOpenAdvancedModal,
  onOpenGuide,
  onOpenGenerator,
}) => {
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const activeChips = useMemo(() => getGenerator2ActiveChips(config), [config]);
  const advancedActiveCount = useMemo(
    () => getActiveRuleEntries(config.advancedRules).length,
    [config.advancedRules]
  );
  const selectorActiveCount = activeChips.length;
  const totalActiveFiltersCount = advancedActiveCount + selectorActiveCount;
  const isModified = useMemo(() => isGenerator2Modified(config), [config]);

  const historicalMatches = useMemo(
    () => countGenerator2HistoricalMatches(config, allDraws),
    [config, allDraws]
  );
  const historicalPercent =
    allDraws.length > 0
      ? ((historicalMatches / allDraws.length) * 100).toFixed(1)
      : '0.0';

  const handleResetRules = () => {
    onChangeConfig({
      ...DEFAULT_GENERATOR2_CONFIG,
      count: config.count,
      generateMode: config.generateMode ?? 'batch',
      maxAllVariants: config.maxAllVariants ?? 1000,
    });
  };

  const rulesControlsContent = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="text-slate-500 dark:text-slate-400 font-semibold">
          Tipar istoric activ:
        </span>
        <span
          className={`font-mono-num font-bold ${
            isImpossible || historicalMatches === 0
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {allDraws.length > 0
            ? `${historicalMatches}/${allDraws.length} (${historicalPercent}%)`
            : '—'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenAdvancedModal}
          className={`min-h-[42px] px-3 py-2 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            advancedActiveCount > 0
              ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
              : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>{advancedActiveCount > 0 ? `Filtre (${advancedActiveCount})` : 'Filtre'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenNumbersModal}
          className={`min-h-[42px] px-3 py-2 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            selectorActiveCount > 0
              ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
              : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
          }`}
        >
          <Wand2 className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {selectorActiveCount > 0 ? `Selecție (${selectorActiveCount})` : 'Liste & Selecție'}
          </span>
        </button>
      </div>

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          {activeChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onChangeConfig(chip.clear(config))}
              title="Elimină această regulă"
              className="min-h-[32px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="w-3.5 h-3.5 opacity-75" />
            </button>
          ))}
        </div>
      ) : (
        <p className="text-[12.5px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-[#22304a]">
          Fără reguli restrânse: backtest-ul va testa variante aleatorii pe istoricul ales.
        </p>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-4 lg:gap-5 items-start">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[128px] lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">

        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Reguli pentru Backtest
            </h2>
            {isModified && (
              <button
                type="button"
                onClick={handleResetRules}
                className="min-h-[32px] px-2.5 rounded-xl border border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {rulesControlsContent}
        </section>
      </aside>

      {/* Main Content */}
      <div className="space-y-3.5 min-w-0">
        {/* Mobile Compact Header Strip */}
        <div className="lg:hidden flex items-center justify-between gap-2 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] px-3 py-2 shadow-xs">
          <div className="min-w-0 flex items-center gap-2 text-[13px]">
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
              Backtest ·{' '}
              <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">
                {allDraws.length} ext.
              </strong>
            </span>
            {cutoffDraw && (
              <span className="text-xs font-mono-num text-amber-700 dark:text-amber-300 truncate">
                ≤ {cutoffDraw.date}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isModified && (
              <button
                type="button"
                onClick={handleResetRules}
                aria-label="Resetează regulile"
                className="min-h-[38px] px-2.5 rounded-xl border border-amber-500/45 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMobileFiltersOpen(true)}
              className={`min-h-[38px] px-3 rounded-xl border text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                totalActiveFiltersCount > 0
                  ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>FILTRE</span>
              {totalActiveFiltersCount > 0 && (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white">
                  {totalActiveFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Immediate Backtest Panel */}
        <BacktestPanel
          allDrawsLength={allDraws.length}
          subtitle="Simulare walk-forward cu regulile curente din Generator, fără acces la extragerile viitoare."
          btWindow={btWindow}
          btTicketsPerDraw={btTicketsPerDraw}
          isBacktesting={isBacktesting}
          backtestResult={backtestResult}
          strictMode
          onWindowChange={onWindowChange}
          onTicketsPerDrawChange={onTicketsPerDrawChange}
          onRunBacktest={onRunBacktest}
        />

        {/* Quiet secondary navigation links */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          {onOpenGenerator ? (
            <button
              type="button"
              onClick={onOpenGenerator}
              className="min-h-[36px] px-2.5 text-[13px] font-semibold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>← Înapoi la Generator</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onOpenGuide}
            className="min-h-[36px] px-2.5 text-[13px] font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Cum funcționează metoda (Ghid)</span>
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <MobileFilterSheet
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        title="Filtre & Istoric Backtest"
        subtitle={`${allDraws.length} extrageri în baza activă`}
        activeCount={totalActiveFiltersCount}
        canReset={isModified}
        onReset={handleResetRules}
        primaryActionLabel="Aplică & Revino la Backtest"
      >
        {rulesControlsContent}
      </MobileFilterSheet>
    </div>
  );
};
