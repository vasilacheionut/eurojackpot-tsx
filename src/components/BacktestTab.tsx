import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
  X,
} from 'lucide-react';
import type {
  BacktestResult,
  Draw,
  Generator2Config,
  SimulationJournalEntry,
} from '../types/eurojackpot';
import { getActiveRuleEntries } from '../utils/eurojackpotMath';
import {
  countGenerator2HistoricalMatches,
  DEFAULT_GENERATOR2_CONFIG,
  getGenerator2ActiveChips,
  isGenerator2Modified,
} from '../utils/generator2Solver';
import { BacktestPanel } from './BacktestPanel';
import { SimulationJournalPanel } from './SimulationJournalPanel';

interface BacktestTabProps {
  allDraws: Draw[];
  cutoffDraw?: Draw | null;
  nextTargetDraw?: Draw | null;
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
  simulationJournal?: SimulationJournalEntry[];
  onJumpToCutoffDate?: (cutoffDate: string) => void;
  onDeleteJournalEntry?: (id: string) => void;
  onClearSimulationJournal?: () => void;
  onIncludeNextTarget?: () => void;
}

export const BacktestTab: React.FC<BacktestTabProps> = ({
  allDraws,
  cutoffDraw = null,
  nextTargetDraw = null,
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
  simulationJournal = [],
  onJumpToCutoffDate,
  onDeleteJournalEntry,
  onClearSimulationJournal,
  onIncludeNextTarget,
}) => {
  const activeChips = useMemo(() => getGenerator2ActiveChips(config), [config]);
  const advancedActiveCount = useMemo(
    () => getActiveRuleEntries(config.advancedRules).length,
    [config.advancedRules]
  );
  const selectorActiveCount = activeChips.length;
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

  const renderFilterButtons = (compact = false) => (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={onOpenAdvancedModal}
        className={`${
          compact ? 'h-[38px] text-[12.5px]' : 'min-h-[42px] text-[13px]'
        } px-3 rounded-xl border font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
          advancedActiveCount > 0
            ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
            : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] lg:bg-slate-50 lg:dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
        }`}
      >
        <SlidersHorizontal className="w-4 h-4 shrink-0" />
        <span>{advancedActiveCount > 0 ? `Filtre (${advancedActiveCount})` : 'Filtre'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenNumbersModal}
        className={`${
          compact ? 'h-[38px] text-[12.5px]' : 'min-h-[42px] text-[13px]'
        } px-3 rounded-xl border font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
          selectorActiveCount > 0
            ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
            : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] lg:bg-slate-50 lg:dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
        }`}
      >
        <Wand2 className="w-4 h-4 shrink-0" />
        <span className="truncate">
          {selectorActiveCount > 0 ? `Selecție (${selectorActiveCount})` : 'Liste & Selecție'}
        </span>
      </button>
    </div>
  );

  const renderActiveChips = () =>
    activeChips.length > 0 ? (
      <div className="flex flex-wrap items-center gap-1.5">
        {activeChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => onChangeConfig(chip.clear(config))}
            title="Elimină această regulă (se aplică și în Generator)"
            className="min-h-[32px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[12.5px] sm:text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{chip.label}</span>
            <X className="w-3.5 h-3.5 opacity-75" />
          </button>
        ))}
      </div>
    ) : (
      <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
        Fără reguli restrânse: backtest-ul testează variante aleatorii cu aceleași reguli active ca în Generator.
      </p>
    );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-3 sm:gap-4 lg:gap-5 items-start">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[136px] lg:max-h-[calc(100vh-158px)] lg:overflow-y-auto">
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                Reguli active · Generator
              </h2>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
                Sincronizate automat cu pagina Generator.
              </p>
            </div>
            {isModified && (
              <button
                type="button"
                onClick={handleResetRules}
                className="min-h-[32px] px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[13px] pt-1 border-t border-slate-100 dark:border-[#22304a]">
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

          {renderFilterButtons(false)}

          <div className="pt-2 border-t border-slate-100 dark:border-[#22304a]">
            {renderActiveChips()}
          </div>

          {onOpenGenerator && (
            <button
              type="button"
              onClick={onOpenGenerator}
              className="w-full min-h-[38px] px-3 rounded-xl border border-sky-500/35 bg-sky-50/70 hover:bg-sky-100/80 dark:border-sky-500/40 dark:bg-sky-950/35 dark:hover:bg-sky-950/60 text-sky-800 dark:text-sky-300 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Înapoi la Generator</span>
            </button>
          )}
        </section>
      </aside>

      {/* Main Content */}
      <div className="space-y-3 sm:space-y-3.5 min-w-0">
        {/* Mobile Direct Controls (Summary + Direct Filtre/Selecție + Inline Chips) */}
        <div className="lg:hidden space-y-2">
          <div className="flex items-center justify-between gap-2 px-0.5 min-h-[28px]">
            <div className="min-w-0 flex items-center gap-1.5 text-[12.5px]">
              <span className="font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Tipar:
              </span>
              <strong
                className={`font-mono-num whitespace-nowrap ${
                  isImpossible || historicalMatches === 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {allDraws.length > 0
                  ? `${historicalMatches}/${allDraws.length} (${historicalPercent}%)`
                  : '—'}
              </strong>
              {cutoffDraw && (
                <span className="text-[11.5px] font-mono-num text-amber-700 dark:text-amber-300 truncate">
                  · ≤ {cutoffDraw.date}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isModified && (
                <button
                  type="button"
                  onClick={handleResetRules}
                  aria-label="Resetează regulile"
                  className="h-[28px] px-2.5 rounded-lg border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>Reset</span>
                </button>
              )}

              {onOpenGenerator && (
                <button
                  type="button"
                  onClick={onOpenGenerator}
                  className="h-[28px] px-2.5 rounded-lg border border-sky-500/40 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-500/45 dark:bg-sky-950/45 dark:text-sky-300 text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3 shrink-0" />
                  <span>Generator</span>
                </button>
              )}
            </div>
          </div>

          {renderFilterButtons(true)}

          {activeChips.length > 0 && <div className="pt-0.5">{renderActiveChips()}</div>}
        </div>

        {nextTargetDraw && (
          <div
            role="status"
            className="rounded-2xl border border-amber-500/45 dark:border-amber-400/40 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12.5px] sm:text-[13px] text-amber-950 dark:text-amber-100"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="leading-snug min-w-0">
                <strong>Simulare activă:</strong> Backtest testează doar până la{' '}
                <strong className="font-mono-num">{cutoffDraw?.date}</strong>. Extragerea țintă{' '}
                <strong className="font-mono-num">{nextTargetDraw.date}</strong> nu intră în
                fereastra testată până nu avansezi cu <strong className="font-mono-num">&gt;</strong>.
              </p>
            </div>
            {onIncludeNextTarget && (
              <button
                type="button"
                onClick={onIncludeNextTarget}
                className="min-h-[34px] px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span>Include ținta ({nextTargetDraw.date})</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        )}

        {/* Immediate Backtest Panel */}
        <BacktestPanel
          allDrawsLength={allDraws.length}
          subtitle="Simulare walk-forward cu regulile active din Generator, fără acces la extragerile viitoare."
          btWindow={btWindow}
          btTicketsPerDraw={btTicketsPerDraw}
          isBacktesting={isBacktesting}
          backtestResult={backtestResult}
          strictMode
          onWindowChange={onWindowChange}
          onTicketsPerDrawChange={onTicketsPerDrawChange}
          onRunBacktest={onRunBacktest}
        />

        {onJumpToCutoffDate && onDeleteJournalEntry && onClearSimulationJournal && (
          <SimulationJournalPanel
            entries={simulationJournal}
            onJumpToCutoffDate={onJumpToCutoffDate}
            onDeleteEntry={onDeleteJournalEntry}
            onClearAll={onClearSimulationJournal}
          />
        )}

        {/* Secondary navigation links */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          {onOpenGenerator ? (
            <button
              type="button"
              onClick={onOpenGenerator}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#131c2e] text-[13px] font-semibold text-sky-700 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#1b273d] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Înapoi la Generator</span>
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
    </div>
  );
};
