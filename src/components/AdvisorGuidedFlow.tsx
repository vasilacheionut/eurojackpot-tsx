import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  Grid3X3,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import type {
  BacktestResult,
  Draw,
  Generator2Config,
  SimulationJournalEntry,
  TabId,
} from '../types/eurojackpot';
import {
  evaluateComboAgainstTarget,
  hasActivePositionalFilters,
} from '../utils/eurojackpotMath';
import {
  countGenerator2HistoricalMatches,
  getGenerator2ActiveChips,
  normalizeGenerator2Config,
} from '../utils/generator2Solver';
import {
  EUROJACKPOT_RANDOM_BASELINE_PCT,
  evaluateQuickBacktestSummary,
  type AdvisorDiagnosis,
  type AdvisorStrategy,
  type ScopedHistorySummary,
  type SumUniqueRecommendation,
  type UserFixComparison,
} from '../utils/localAdvisor';

interface AdvisorGuidedFlowProps {
  allDraws: Draw[];
  scopedDraws: Draw[];
  cutoffIndex: number;
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  currentConfig: Generator2Config;
  isImpossible: boolean;
  generatedCombos: Draw[];
  historySummary: ScopedHistorySummary;
  diagnosis: AdvisorDiagnosis;
  strategies: AdvisorStrategy[];
  sumUniqueRec: SumUniqueRecommendation;
  userFixComparison: UserFixComparison;
  simulationJournal: SimulationJournalEntry[];
  onSelectCutoffDate?: (nextDate: string) => void;
  onNavigateTab?: (tab: TabId) => void;
  onOpenGeneratorFilters?: () => void;
  onOpenGeneratorNumbers?: () => void;
  onUpdateConfigKeepOpen: (nextCfg: Generator2Config) => void;
  onSaveSimulationStep?: (entry: SimulationJournalEntry) => void;
  onGenerateAndClose: (cfgOverride?: Generator2Config) => void;
}

interface StepMeta {
  id: number;
  shortLabel: string;
  title: string;
  subtitle: string;
}

const STEPS: StepMeta[] = [
  {
    id: 0,
    shortLabel: 'Istoric',
    title: 'Alegere Istoric',
    subtitle: 'Decide dacă generezi pentru viitoarea extragere (Prezent) sau testezi o simulare în trecut.',
  },
  {
    id: 1,
    shortLabel: 'Tipare',
    title: 'Verificare tipare & extrageri',
    subtitle: 'Observă distribuția reală (fierbinți, absente, paritate, culori, lipite) din istoricul selectat.',
  },
  {
    id: 2,
    shortLabel: 'L1–L4',
    title: 'Reglare L1–L4 & riglă L2',
    subtitle: 'Aplică rapid filtre structurale echilibrate sau ajustează manual regulile și selecția.',
  },
  {
    id: 3,
    shortLabel: 'Reguli',
    title: 'Verificare reguli active',
    subtitle: 'Asigură-te că filtrele nu se blochează între ele și au acoperire istorică realistă.',
  },
  {
    id: 4,
    shortLabel: 'Backtest',
    title: 'Testare Backtest vs. ~2.85%',
    subtitle: 'Rulează rapid un test walk-forward ca să compari rata obținută cu reperul aleator.',
  },
  {
    id: 5,
    shortLabel: 'Jurnal',
    title: 'Salvare în jurnal',
    subtitle: 'În modul Simulare poți salva pasul curent pentru a urmări rezultatele în timp.',
  },
  {
    id: 6,
    shortLabel: 'Generează',
    title: 'Generare variante',
    subtitle: 'Alege numărul de variante și modul de generare, apoi deschide rezultatele în Generator.',
  },
];

export const AdvisorGuidedFlow: React.FC<AdvisorGuidedFlowProps> = ({
  allDraws,
  scopedDraws,
  cutoffIndex,
  cutoffDraw,
  nextTargetDraw,
  currentConfig,
  isImpossible,
  generatedCombos,
  historySummary,
  diagnosis,
  strategies,
  sumUniqueRec,
  userFixComparison,
  simulationJournal,
  onSelectCutoffDate,
  onNavigateTab,
  onOpenGeneratorFilters,
  onOpenGeneratorNumbers,
  onUpdateConfigKeepOpen,
  onSaveSimulationStep,
  onGenerateAndClose,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [appliedNote, setAppliedNote] = useState<string | null>(null);
  const [btWindow, setBtWindow] = useState<50 | 100>(50);
  const [btRunning, setBtRunning] = useState(false);
  const [btResult, setBtResult] = useState<{ bt: BacktestResult; winRate: string } | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  const isSimulating = cutoffIndex > 0 && nextTargetDraw !== null;
  const totalCount = allDraws.length;
  const activeChips = useMemo(
    () => getGenerator2ActiveChips(currentConfig),
    [currentConfig]
  );

  const currentMatches = useMemo(
    () => countGenerator2HistoricalMatches(currentConfig, scopedDraws),
    [currentConfig, scopedDraws]
  );
  const currentMatchPct =
    scopedDraws.length > 0
      ? ((currentMatches / scopedDraws.length) * 100).toFixed(1)
      : '0.0';

  const existingJournalEntry = useMemo(
    () =>
      nextTargetDraw
        ? simulationJournal.find((e) => e.targetDate === nextTargetDraw.date) ?? null
        : null,
    [nextTargetDraw, simulationJournal]
  );

  const currentStep = STEPS[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const showApplied = (label: string) => {
    setAppliedNote(label);
    window.setTimeout(() => {
      setAppliedNote((prev) => (prev === label ? null : prev));
    }, 2600);
  };

  const applyKeepOpen = (nextCfg: Generator2Config, label: string) => {
    onUpdateConfigKeepOpen(normalizeGenerator2Config(nextCfg));
    setBtResult(null);
    showApplied(label);
  };

  const handleStepDelta = (deltaOlder: number) => {
    if (!onSelectCutoffDate || totalCount === 0) return;
    const nextIdx = Math.min(totalCount - 1, Math.max(0, cutoffIndex + deltaOlder));
    if (nextIdx !== cutoffIndex) {
      onSelectCutoffDate(nextIdx === 0 ? 'latest' : allDraws[nextIdx].date);
      setBtResult(null);
    }
  };

  const handleRunInlineBacktest = (win: 50 | 100 = btWindow) => {
    setBtWindow(win);
    if (scopedDraws.length < 2) return;
    setBtRunning(true);
    window.setTimeout(() => {
      const res = evaluateQuickBacktestSummary(currentConfig, scopedDraws, win);
      setBtResult(res);
      setBtRunning(false);
    }, 15);
  };

  const handleSaveStep = () => {
    if (!onSaveSimulationStep || !cutoffDraw || !nextTargetDraw) return;
    const filterMatchedTarget =
      countGenerator2HistoricalMatches(currentConfig, [nextTargetDraw]) > 0;
    const cutoffDrawNo = scopedDraws.length;
    const targetDrawNo = cutoffDrawNo + 1;

    let bestPattern: string | null = null;
    let bestTier: SimulationJournalEntry['bestTier'] = null;
    let bestCount = 0;
    let prizesCount = 0;

    if (generatedCombos.length > 0) {
      let bestScore = -1;
      for (const combo of generatedCombos) {
        const ev = evaluateComboAgainstTarget(combo, nextTargetDraw);
        if (ev.tier !== null) prizesCount++;
        const score = ev.mainMatches * 10 + ev.euroMatches;
        if (score > bestScore) {
          bestScore = score;
          bestPattern = ev.pattern;
          bestTier = ev.tier;
          bestCount = 1;
        } else if (score === bestScore) {
          bestCount++;
        }
      }
    }

    const rulesSummary =
      activeChips.length > 0
        ? activeChips
            .slice(0, 6)
            .map((c) => c.label)
            .join(' · ') + (activeChips.length > 6 ? ` (+${activeChips.length - 6})` : '')
        : 'Fără filtre active';

    const entry: SimulationJournalEntry = {
      id: `sim-${nextTargetDraw.date}`,
      cutoffDate: cutoffDraw.date,
      cutoffDrawNo,
      targetDate: nextTargetDraw.date,
      targetDrawNo,
      variantCount: generatedCombos.length,
      filterMatchedTarget,
      bestPattern,
      bestTier,
      bestCount,
      prizesCount,
      rulesSummary,
      savedAt: new Date().toISOString(),
    };

    onSaveSimulationStep(entry);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 2400);
  };

  const isStepDone = (idx: number): boolean => {
    if (idx === 0) return stepIndex > 0;
    if (idx === 1) return stepIndex > 1;
    if (idx === 2) return activeChips.length > 0 && stepIndex > 2;
    if (idx === 3) return !isImpossible && currentMatches > 0 && stepIndex > 3;
    if (idx === 4) return btResult !== null;
    if (idx === 5) return existingJournalEntry !== null || stepIndex > 5;
    return false;
  };

  const currentValue =
    cutoffIndex <= 0 ? 'latest' : (allDraws[cutoffIndex]?.date ?? 'latest');

  const centered5Active =
    currentConfig.advancedRules.marginBalance.op === '<=' &&
    currentConfig.advancedRules.marginBalance.val.trim() === '5';

  const hasFixActive = hasActivePositionalFilters(currentConfig.posFilters);

  const btWinRateNum = btResult ? parseFloat(btResult.winRate) : null;
  const btDeltaNum =
    btWinRateNum !== null
      ? Math.round((btWinRateNum - EUROJACKPOT_RANDOM_BASELINE_PCT) * 100) / 100
      : null;

  return (
    <div className="space-y-3.5">
      {/* Live State Summary Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50/90 dark:bg-[#101827] px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-mono-num">
        <span
          className={`inline-flex items-center gap-1 font-bold ${
            isSimulating
              ? 'text-amber-700 dark:text-amber-300'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {isSimulating ? `Simulare ON · ${cutoffDraw?.date}` : 'Prezent (bază completă)'}
        </span>
        <span className="text-slate-600 dark:text-slate-300">
          Reguli: <strong className="text-slate-900 dark:text-slate-100">{activeChips.length}</strong>
        </span>
        <span
          className={
            isImpossible || (scopedDraws.length > 0 && currentMatches === 0)
              ? 'text-rose-600 dark:text-rose-400 font-bold'
              : 'text-slate-600 dark:text-slate-300'
          }
        >
          Acoperire:{' '}
          <strong>
            {currentMatches}/{scopedDraws.length} ({currentMatchPct}%)
          </strong>
        </span>
        {isSimulating && nextTargetDraw && (
          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
            <Target className="w-3.5 h-3.5 shrink-0" />
            Țintă: {nextTargetDraw.date}
          </span>
        )}
      </div>

      {/* Stepper Header + Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            Pasul {stepIndex + 1} din {STEPS.length}: {currentStep.title}
          </span>
          <span className="font-mono-num font-semibold text-blue-600 dark:text-sky-400">
            {progressPct}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#1e2c45] overflow-hidden">
          <div
            className="h-full rounded-full bg-blue-600 dark:bg-sky-400 transition-[width] duration-200 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="grid grid-cols-7 gap-1">
          {STEPS.map((s) => {
            const active = s.id === stepIndex;
            const done = isStepDone(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIndex(s.id)}
                title={`${s.id + 1}. ${s.title}`}
                className={`min-h-[34px] px-1 rounded-lg border text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                    : done
                      ? 'border-emerald-500/45 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#233350]'
                }`}
              >
                <span className="font-mono-num leading-none inline-flex items-center gap-0.5">
                  {done && !active ? <Check className="w-2.5 h-2.5" /> : s.id + 1}
                </span>
                <span className="hidden sm:block truncate max-w-full leading-none text-[10px]">
                  {s.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Step Body */}
      <section className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 sm:p-4 space-y-3">
        <div>
          <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
            {stepIndex + 1}. {currentStep.title}
          </h3>
          <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
            {currentStep.subtitle}
          </p>
        </div>

        {appliedNote && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{appliedNote}</span>
          </div>
        )}

        {/* STEP 1: Alegere Istoric */}
        {stepIndex === 0 && (
          <div className="space-y-3">
            {onSelectCutoffDate && totalCount > 0 && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={cutoffIndex >= totalCount - 1}
                    onClick={() => handleStepDelta(10)}
                    className="h-[36px] px-2.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-mono-num font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    −10
                  </button>
                  <button
                    type="button"
                    disabled={cutoffIndex >= totalCount - 1}
                    onClick={() => handleStepDelta(1)}
                    aria-label="O extragere mai veche"
                    className="h-[36px] w-[34px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="relative flex-1 min-w-[160px]">
                    <select
                      aria-label="Selectează data de cutoff"
                      value={currentValue}
                      onChange={(e) => {
                        onSelectCutoffDate(e.target.value);
                        setBtResult(null);
                      }}
                      className="w-full h-[36px] appearance-none rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] pl-3 pr-8 text-xs font-mono-num font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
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
                        return (
                          <option key={d.date} value={d.date}>
                            #{drawNo} · {d.date} → {allDraws[idx - 1].date}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                  </div>
                  <button
                    type="button"
                    disabled={cutoffIndex <= 0}
                    onClick={() => handleStepDelta(-1)}
                    aria-label="O extragere mai nouă"
                    className="h-[36px] w-[34px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={cutoffIndex <= 0}
                    onClick={() => handleStepDelta(-10)}
                    className="h-[36px] px-2.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-mono-num font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    +10
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCutoffDate('latest');
                      setBtResult(null);
                    }}
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      !isSimulating
                        ? 'border-emerald-500 bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/55'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Prezent (Viitoarea extragere)</span>
                  </button>
                  {totalCount >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCutoffDate(allDraws[1].date);
                        setBtResult(null);
                      }}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isSimulating
                          ? 'border-amber-500 bg-amber-500 text-slate-950'
                          : 'border-amber-500/50 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/55'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>Simulare ({allDraws[1].date} → {allDraws[0].date})</span>
                    </button>
                  )}
                </div>
              </>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isSimulating && nextTargetDraw
                ? `În modul Simulare, toate calculele văd doar cele ${scopedDraws.length} extrageri până la ${cutoffDraw?.date}, iar ${nextTargetDraw.date} este ținută secret ca țintă.`
                : `Folosești toate cele ${scopedDraws.length} extrageri disponibile pentru a pregăti viitoarea extragere.`}
            </p>
          </div>
        )}

        {/* STEP 2: Verificare tipare / extrageri */}
        {stepIndex === 1 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-num">
              <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Culori 3–4/4</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {historySummary.pctCulori34}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">2–3 Pare</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {historySummary.pctBalancedPI}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Centrate ±5</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {historySummary.pctCentered5}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Lipite (0 / 1 / 2+)</div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {historySummary.pctLipite0}% / {historySummary.pctLipite1}% / {historySummary.pctLipite2Plus}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Top 5 Fierbinți</div>
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                  {historySummary.top10Hot.slice(0, 5).join(', ')}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Top 5 Absente</div>
                <div className="text-xs font-bold text-amber-700 dark:text-amber-400 mt-1">
                  {historySummary.top10Due.slice(0, 5).join(', ')}
                </div>
              </div>
            </div>

            {onNavigateTab && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('extrageri')}
                  className="min-h-[36px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Deschide Extrageri</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('matrice')}
                  className="min-h-[36px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Grid3X3 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  <span>Deschide Matrice</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Reglare L1–L4 și riglă L2 */}
        {stepIndex === 2 && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-2.5 text-xs">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Reguli active acum: <strong className="font-mono-num">{activeChips.length}</strong>
              </div>
              {activeChips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {activeChips.slice(0, 6).map((c) => (
                    <span
                      key={c.id}
                      className="px-2 py-0.5 rounded-md border border-sky-500/35 bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-200 font-mono-num font-semibold text-[11px]"
                    >
                      {c.label}
                    </span>
                  ))}
                  {activeChips.length > 6 && (
                    <span className="px-1.5 py-0.5 text-[11px] font-mono-num text-slate-500">
                      +{activeChips.length - 6}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1">
                  Toate filtrele sunt libere (Oricare). Alege o bază echilibrată de mai jos.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {strategies[0] && (
                <button
                  type="button"
                  onClick={() =>
                    applyKeepOpen(strategies[0].config, 'Echilibru Structural aplicat ✓')
                  }
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Aplică Echilibru ({strategies[0].historicalPercent}%)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  applyKeepOpen(
                    sumUniqueRec.combinedConfig,
                    'Σ + U L1–L3 aplicate ✓'
                  )
                }
                className="min-h-[42px] px-3 py-2 rounded-xl border border-violet-500/45 bg-violet-50 dark:bg-violet-950/35 hover:bg-violet-100 dark:hover:bg-violet-950/55 text-violet-800 dark:text-violet-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>Aplică Σ + U L1–L3 ({sumUniqueRec.combinedPercent}%)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  applyKeepOpen(
                    {
                      ...currentConfig,
                      advancedRules: {
                        ...currentConfig.advancedRules,
                        marginBalance: centered5Active
                          ? { op: '<=', val: '' }
                          : { op: '<=', val: '5' },
                      },
                    },
                    centered5Active ? 'Filtru Centrate ±5 scos' : 'Centrate ±5 activat ✓'
                  )
                }
                className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  centered5Active
                    ? 'border-sky-500 bg-sky-600 text-white'
                    : 'border-sky-500/40 bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-950/55'
                }`}
              >
                <span>
                  {centered5Active
                    ? 'Riglă L2: Centrate ±5 ON ✓'
                    : `Riglă L2: Centrate ±5 (${historySummary.pctCentered5}%)`}
                </span>
              </button>

              <div className="flex gap-2">
                {onOpenGeneratorFilters && (
                  <button
                    type="button"
                    onClick={onOpenGeneratorFilters}
                    className="flex-1 min-h-[38px] px-2.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Filtre avansate
                  </button>
                )}
                {onOpenGeneratorNumbers && (
                  <button
                    type="button"
                    onClick={onOpenGeneratorNumbers}
                    className="flex-1 min-h-[38px] px-2.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Selecție / Fix
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Verificare reguli */}
        {stepIndex === 3 && (
          <div className="space-y-3">
            <div
              className={`rounded-xl border p-3 space-y-1.5 ${
                diagnosis.status === 'ok'
                  ? 'border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/25'
                  : 'border-amber-500/45 bg-amber-50/75 dark:bg-amber-950/25'
              }`}
            >
              <div className="flex items-start gap-2">
                {diagnosis.status === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 space-y-1">
                  <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    {diagnosis.headline}
                  </p>
                  <p className="text-xs font-mono-num text-slate-600 dark:text-slate-300">
                    Potriviri istorice: <strong>{currentMatches}/{scopedDraws.length}</strong> ({currentMatchPct}%)
                    {hasFixActive ? ' · Fix pozițional ON' : ''}
                  </p>
                </div>
              </div>
              <ul className="pl-6 list-disc space-y-0.5 text-xs text-slate-700 dark:text-slate-300">
                {diagnosis.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            {userFixComparison.hasUserFix && userFixComparison.relaxedSuggestion && (
              <button
                type="button"
                onClick={() =>
                  applyKeepOpen(
                    userFixComparison.relaxedSuggestion!.config,
                    `Cod Fix relaxat → ${userFixComparison.relaxedSuggestion!.percent}% ✓`
                  )
                }
                className="w-full sm:w-auto min-h-[38px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Relaxează din 0% ({userFixComparison.relaxedSuggestion.matches}/{scopedDraws.length})
                </span>
              </button>
            )}

            {diagnosis.suggestedConfig && diagnosis.suggestedLabel && (
              <button
                type="button"
                onClick={() =>
                  applyKeepOpen(diagnosis.suggestedConfig!, 'Configurație optimizată aplicată ✓')
                }
                className="w-full sm:w-auto min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>{diagnosis.suggestedLabel}</span>
              </button>
            )}
          </div>
        )}

        {/* STEP 5: Testare Backtest vs. ~2.85% */}
        {stepIndex === 4 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#101827] p-0.5 text-xs font-mono-num">
                {([50, 100] as const).map((win) => (
                  <button
                    key={win}
                    type="button"
                    onClick={() => setBtWindow(win)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                      btWindow === win
                        ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {win} ext.
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={btRunning || scopedDraws.length < 2}
                onClick={() => handleRunInlineBacktest(btWindow)}
                className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span>{btRunning ? 'Rulez...' : `Rulează Backtest (${btWindow})`}</span>
              </button>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('backtest')}
                  className="min-h-[36px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Deschide tabul Backtest
                </button>
              )}
            </div>

            {btResult ? (
              <div className="rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] p-3 space-y-1.5 text-xs font-mono-num">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Rată bilete premiate:{' '}
                    <strong className="text-sm text-slate-900 dark:text-slate-100">
                      {btResult.winRate}%
                    </strong>
                  </span>
                  <span
                    className={`font-bold ${
                      btDeltaNum !== null && btDeltaNum >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {btDeltaNum !== null && btDeltaNum >= 0 ? '+' : ''}
                    {btDeltaNum?.toFixed(2)}% vs. ~{EUROJACKPOT_RANDOM_BASELINE_PCT}% aleator
                  </span>
                </div>
                <div className="text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                  <span>
                    Premiate: <strong>{btResult.bt.winningTickets}/{btResult.bt.totalTickets}</strong>
                  </span>
                  <span>
                    Ext. prinse: <strong>{btResult.bt.drawsWithAnyPrize}/{btResult.bt.drawsTested}</strong>
                  </span>
                  {btResult.bt.bestHit && (
                    <span>
                      Cel mai bun:{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        Cat. {btResult.bt.bestHit.tier} ({btResult.bt.bestHit.pattern})
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Apasă „Rulează Backtest” pentru a testa regulile curente fără acces la viitor și a compara rezultatul cu media aleatoare de ~{EUROJACKPOT_RANDOM_BASELINE_PCT}% premiu per bilet.
              </p>
            )}
          </div>
        )}

        {/* STEP 6: Salvare în jurnal */}
        {stepIndex === 5 && (
          <div className="space-y-3">
            {isSimulating && nextTargetDraw && onSaveSimulationStep ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-amber-500/40 bg-amber-50/75 dark:bg-amber-950/25 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <p className="font-bold">
                    Pas activ: Cutoff {cutoffDraw?.date} → Țintă {nextTargetDraw.date}
                  </p>
                  <p>
                    Lot curent: <strong className="font-mono-num">{generatedCombos.length}</strong> variante ·{' '}
                    {existingJournalEntry
                      ? `Deja salvat (cel mai bun: ${existingJournalEntry.bestPattern ?? '—'})`
                      : 'Nesalvat încă în jurnal'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSaveStep}
                  className="min-h-[38px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {savedFlash
                      ? 'Pas salvat în Jurnal ✓'
                      : existingJournalEntry
                        ? 'Actualizează pasul în Jurnal'
                        : 'Salvează pasul în Jurnal'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Ești în modul <strong>Prezent</strong> (pregătești viitoarea extragere). Jurnalul păstrează pașii de <strong>Simulare istorică</strong> ({simulationJournal.length} {simulationJournal.length === 1 ? 'pas salvat' : 'pași salvați'}). Poți trece direct la pasul 7 pentru generare!
                </p>
                {onSelectCutoffDate && totalCount >= 2 && (
                  <button
                    type="button"
                    onClick={() => onSelectCutoffDate(allDraws[1].date)}
                    className="min-h-[36px] px-3 rounded-xl border border-amber-500/45 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Sau intră în Simulare ({allDraws[1].date})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 7: Generare variante */}
        {stepIndex === 6 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Mod generare
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#101827] p-0.5 text-xs font-bold">
                  {(['batch', 'all'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        onUpdateConfigKeepOpen({ ...currentConfig, generateMode: mode })
                      }
                      className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        (currentConfig.generateMode ?? 'batch') === mode
                          ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mode === 'batch' ? 'Lot rapid' : 'Toate posibile'}
                    </button>
                  ))}
                </div>
              </div>

              {(currentConfig.generateMode ?? 'batch') === 'batch' && (
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Număr variante
                  </span>
                  <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#101827] p-0.5 text-xs font-mono-num font-bold">
                    {[1, 5, 10, 20].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() =>
                          onUpdateConfigKeepOpen({ ...currentConfig, count: cnt })
                        }
                        className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                          currentConfig.count === cnt
                            ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={currentConfig.diverseSpread}
                  onChange={(e) =>
                    onUpdateConfigKeepOpen({
                      ...currentConfig,
                      diverseSpread: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-blue-600 focus:ring-sky-500"
                />
                <span>Diversitate maximă</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() => onGenerateAndClose(currentConfig)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {(currentConfig.generateMode ?? 'batch') === 'all'
                  ? 'Generează toate variantele & Deschide Generator'
                  : `Generează ${currentConfig.count} ${
                      currentConfig.count === 1 ? 'variantă' : 'variante'
                    } & Deschide Generator`}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Step Footer Navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="min-h-[38px] px-3.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Înapoi</span>
        </button>

        {stepIndex < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
            className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Pasul următor</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onGenerateAndClose(currentConfig)}
            className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generează &amp; Închide</span>
          </button>
        )}
      </div>
    </div>
  );
};
