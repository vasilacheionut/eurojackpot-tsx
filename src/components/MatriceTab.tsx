import React, { useMemo, useState } from 'react';
import { Flame, Clock, Sparkles, Filter, X, Target, Eye, EyeOff, SlidersHorizontal, RotateCcw } from 'lucide-react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
import {
  analyzeNumber,
  evaluateMatrixAgainstTarget,
  getDrawMetrics,
  getSingularDigitCounts,
  PARITY_META,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';
import { MobileFilterSheet } from './MobileFilterSheet';

interface MatriceTabProps {
  scopedDraws: Draw[];
  filteredDraws: Draw[];
  selectedYear: string;
  hasActiveExtrageriFilters: boolean;
  cutoffDraw?: Draw | null;
  nextTargetDraw?: Draw | null;
  totalDrawsCount?: number;
  revealTarget: boolean;
  onToggleRevealTarget: () => void;
  onFilterByNumber: (num: number) => void;
  onSendToGenerator: (nums: number[]) => void;
  onFilterByEuroNumber: (num: number) => void;
  onSendEurosToGenerator: (euros: number[]) => void;
  onFilterByDigit: (digit: number) => void;
  onSendDigitsToGenerator: (requiredDigits: number[], excludedDigits: number[]) => void;
}

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

type HighlightMode = 'default' | 'hot' | 'due';
type InteractionMode = 'filter' | 'select';

export const MatriceTab: React.FC<MatriceTabProps> = ({
  scopedDraws,
  filteredDraws,
  selectedYear,
  hasActiveExtrageriFilters,
  cutoffDraw = null,
  nextTargetDraw = null,
  totalDrawsCount,
  revealTarget,
  onToggleRevealTarget,
  onFilterByNumber,
  onSendToGenerator,
  onFilterByEuroNumber,
  onSendEurosToGenerator,
  onFilterByDigit,
  onSendDigitsToGenerator,
}) => {
  const [useExtrageriFilter, setUseExtrageriFilter] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [highlightMode, setHighlightMode] = useState<HighlightMode>('default');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('filter');
  const [selectedForGen, setSelectedForGen] = useState<number[]>([]);

  const [euroInteractionMode, setEuroInteractionMode] = useState<InteractionMode>('filter');
  const [selectedEurosForGen, setSelectedEurosForGen] = useState<number[]>([]);

  const [digitHighlightMode, setDigitHighlightMode] = useState<HighlightMode>('default');
  const [digitInteractionMode, setDigitInteractionMode] = useState<InteractionMode>('filter');
  const [digitModes, setDigitModes] = useState<Record<number, 'required' | 'excluded'>>({});

  const hasFilterDifference =
    hasActiveExtrageriFilters ||
    selectedYear !== 'all' ||
    filteredDraws.length !== scopedDraws.length;

  const activeDraws = useMemo(
    () => (hasFilterDifference && useExtrageriFilter ? filteredDraws : scopedDraws),
    [hasFilterDifference, useExtrageriFilter, filteredDraws, scopedDraws]
  );

  const scopeLabel = useMemo(() => {
    const isCutoffActive =
      cutoffDraw !== null &&
      typeof totalDrawsCount === 'number' &&
      scopedDraws.length < totalDrawsCount;
    let base = `Toate (${scopedDraws.length})`;
    if (hasFilterDifference && useExtrageriFilter) {
      if (selectedYear !== 'all' && !hasActiveExtrageriFilters) {
        base = `Anul ${selectedYear} (${filteredDraws.length})`;
      } else {
        base = `Filtrat: ${filteredDraws.length} din ${scopedDraws.length}`;
      }
    }
    return isCutoffActive && cutoffDraw ? `${base} · ≤ ${cutoffDraw.date}` : base;
  }, [
    cutoffDraw,
    totalDrawsCount,
    scopedDraws.length,
    hasFilterDifference,
    useExtrageriFilter,
    selectedYear,
    hasActiveExtrageriFilters,
    filteredDraws.length,
  ]);

  const stats = useMemo(() => {
    const freq = Array<number>(51).fill(0);
    const lastSeen = Array<number>(51).fill(Infinity);
    const euroFreq = Array<number>(13).fill(0);
    const euroLastSeen = Array<number>(13).fill(Infinity);

    const parityDrawTotals: Record<ParityCategory, number> = {
      PP: 0,
      PI: 0,
      IP: 0,
      II: 0,
    };
    const culoriCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const euroSplit = { p1i1: 0, p2: 0, i2: 0 };
    const line1Freq = Array<number>(10).fill(0);
    const line2Buckets = { b1_5: 0, b6_10: 0, b11_15: 0, b16_25: 0, b26p: 0 };
    const line3Buckets = { b0_2: 0, b3_5: 0, b6_9: 0 };

    const digitFreq = Array<number>(10).fill(0);
    const digitDrawPresence = Array<number>(10).fill(0);
    const digitLastSeen = Array<number>(10).fill(Infinity);
    const distinctDigitsBuckets = { le4: 0, d5: 0, d6: 0, d7: 0, ge8: 0 };
    let totalDistinctDigitsSum = 0;

    activeDraws.forEach((d, idx) => {
      const m = getDrawMetrics(d);

      totalDistinctDigitsSum += m.distinctDigits;
      if (m.distinctDigits <= 4) distinctDigitsBuckets.le4++;
      else if (m.distinctDigits === 5) distinctDigitsBuckets.d5++;
      else if (m.distinctDigits === 6) distinctDigitsBuckets.d6++;
      else if (m.distinctDigits === 7) distinctDigitsBuckets.d7++;
      else distinctDigitsBuckets.ge8++;

      for (let dig = 0; dig <= 9; dig++) {
        const cnt = m.digitCounts[dig] ?? 0;
        if (cnt > 0) {
          digitFreq[dig] += cnt;
          digitDrawPresence[dig]++;
          if (digitLastSeen[dig] === Infinity) digitLastSeen[dig] = idx;
        }
      }

      culoriCounts[m.culori] = (culoriCounts[m.culori] ?? 0) + 1;
      parityDrawTotals.PP += m.pp;
      parityDrawTotals.PI += m.pi;
      parityDrawTotals.IP += m.ip;
      parityDrawTotals.II += m.ii;

      d.mainNumbers.forEach((n) => {
        if (n >= 1 && n <= 50) {
          freq[n]++;
          if (lastSeen[n] === Infinity) lastSeen[n] = idx;
        }
      });

      d.euroNumbers.forEach((e) => {
        if (e >= 1 && e <= 12) {
          euroFreq[e]++;
          if (euroLastSeen[e] === Infinity) euroLastSeen[e] = idx;
        }
      });

      const euroEvens = d.euroNumbers.filter((e) => e % 2 === 0).length;
      if (euroEvens === 1) euroSplit.p1i1++;
      else if (euroEvens === 2) euroSplit.p2++;
      else euroSplit.i2++;

      m.line1.forEach((v) => {
        if (v >= 0 && v <= 9) line1Freq[v]++;
      });

      m.line2.forEach((v) => {
        if (v <= 5) line2Buckets.b1_5++;
        else if (v <= 10) line2Buckets.b6_10++;
        else if (v <= 15) line2Buckets.b11_15++;
        else if (v <= 25) line2Buckets.b16_25++;
        else line2Buckets.b26p++;
      });

      m.line3.forEach((v) => {
        if (v <= 2) line3Buckets.b0_2++;
        else if (v <= 5) line3Buckets.b3_5++;
        else line3Buckets.b6_9++;
      });
    });

    const totalMainBalls = Math.max(1, activeDraws.length * 5);
    const totalLine2Steps = Math.max(1, activeDraws.length * 4);

    // Top 10 hot and top 10 overdue numbers
    const all50 = Array.from({ length: 50 }, (_, i) => i + 1);
    const top10Hot = new Set(
      [...all50].sort((a, b) => freq[b] - freq[a] || a - b).slice(0, 10)
    );
    const top10Due = new Set(
      [...all50]
        .sort((a, b) => {
          const ga = lastSeen[a] === Infinity ? 99999 : lastSeen[a];
          const gb = lastSeen[b] === Infinity ? 99999 : lastSeen[b];
          return gb - ga || a - b;
        })
        .slice(0, 10)
    );

    const hottestNum = [...all50].sort((a, b) => freq[b] - freq[a] || a - b)[0];
    const mostDueNum = [...all50].sort((a, b) => {
      const ga = lastSeen[a] === Infinity ? 99999 : lastSeen[a];
      const gb = lastSeen[b] === Infinity ? 99999 : lastSeen[b];
      return gb - ga || a - b;
    })[0];

    const parityGroups: Record<ParityCategory, number[]> = {
      PP: [],
      PI: [],
      IP: [],
      II: [],
    };
    const digitBuckets: Array<Array<{ n: number; category: ParityCategory }>> =
      Array.from({ length: 10 }, () => []);

    for (let n = 1; n <= 50; n++) {
      const { category, digitDiff } = analyzeNumber(n);
      parityGroups[category].push(n);
      digitBuckets[digitDiff].push({ n, category });
    }

    const all10Digits = Array.from({ length: 10 }, (_, i) => i);
    const top3HotDigits = new Set(
      [...all10Digits].sort((a, b) => digitFreq[b] - digitFreq[a] || a - b).slice(0, 3)
    );
    const top3DueDigits = new Set(
      [...all10Digits]
        .sort((a, b) => {
          const ga = digitLastSeen[a] === Infinity ? 99999 : digitLastSeen[a];
          const gb = digitLastSeen[b] === Infinity ? 99999 : digitLastSeen[b];
          return gb - ga || a - b;
        })
        .slice(0, 3)
    );
    const hottestDigit = [...all10Digits].sort((a, b) => digitFreq[b] - digitFreq[a] || a - b)[0];
    const mostDueDigit = [...all10Digits].sort((a, b) => {
      const ga = digitLastSeen[a] === Infinity ? 99999 : digitLastSeen[a];
      const gb = digitLastSeen[b] === Infinity ? 99999 : digitLastSeen[b];
      return gb - ga || a - b;
    })[0];

    return {
      freq,
      lastSeen,
      euroFreq,
      euroLastSeen,
      parityDrawTotals,
      culoriCounts,
      euroSplit,
      line1Freq,
      line2Buckets,
      line3Buckets,
      totalMainBalls,
      totalLine2Steps,
      top10Hot,
      top10Due,
      hottestNum,
      mostDueNum,
      parityGroups,
      digitBuckets,
      digitFreq,
      digitDrawPresence,
      digitLastSeen,
      distinctDigitsBuckets,
      totalDistinctDigitsSum,
      top3HotDigits,
      top3DueDigits,
      hottestDigit,
      mostDueDigit,
    };
  }, [activeDraws]);

  const handleNumberClick = (num: number) => {
    if (interactionMode === 'filter') {
      onFilterByNumber(num);
      return;
    }
    setSelectedForGen((prev) =>
      prev.includes(num)
        ? prev.filter((x) => x !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleEuroNumberClick = (num: number) => {
    if (euroInteractionMode === 'filter') {
      onFilterByEuroNumber(num);
      return;
    }
    setSelectedEurosForGen((prev) =>
      prev.includes(num)
        ? prev.filter((x) => x !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleDigitClick = (digit: number) => {
    if (digitInteractionMode === 'filter') {
      onFilterByDigit(digit);
      return;
    }
    setDigitModes((prev) => {
      const current = prev[digit];
      const next = { ...prev };
      if (!current) next[digit] = 'required';
      else if (current === 'required') next[digit] = 'excluded';
      else delete next[digit];
      return next;
    });
  };

  const requiredDigitsList = useMemo(
    () =>
      Object.entries(digitModes)
        .filter(([, mode]) => mode === 'required')
        .map(([d]) => Number(d))
        .sort((a, b) => a - b),
    [digitModes]
  );

  const excludedDigitsList = useMemo(
    () =>
      Object.entries(digitModes)
        .filter(([, mode]) => mode === 'excluded')
        .map(([d]) => Number(d))
        .sort((a, b) => a - b),
    [digitModes]
  );

  const totalDraws = Math.max(1, activeDraws.length);
  const optimalColorsPct =
    activeDraws.length > 0
      ? (
          (((stats.culoriCounts[3] ?? 0) + (stats.culoriCounts[4] ?? 0)) /
            totalDraws) *
          100
        ).toFixed(1)
      : '0.0';

  const avgDistinctDigits =
    activeDraws.length > 0
      ? (stats.totalDistinctDigitsSum / totalDraws).toFixed(1)
      : '0.0';

  const latestMainSet = useMemo(
    () => new Set(activeDraws[0]?.mainNumbers ?? []),
    [activeDraws]
  );

  const latestDigitCounts = useMemo(
    () =>
      activeDraws[0]
        ? getSingularDigitCounts(activeDraws[0].mainNumbers).digitCounts
        : Array<number>(10).fill(0),
    [activeDraws]
  );

  const targetSummary = useMemo(
    () =>
      nextTargetDraw
        ? evaluateMatrixAgainstTarget(activeDraws, nextTargetDraw)
        : null,
    [activeDraws, nextTargetDraw]
  );

  const targetMainSet = useMemo(
    () => new Set(revealTarget && nextTargetDraw ? nextTargetDraw.mainNumbers : []),
    [revealTarget, nextTargetDraw]
  );

  const targetEuroSet = useMemo(
    () => new Set(revealTarget && nextTargetDraw ? nextTargetDraw.euroNumbers : []),
    [revealTarget, nextTargetDraw]
  );

  const targetDigitCounts = useMemo(
    () =>
      revealTarget && nextTargetDraw
        ? getSingularDigitCounts(nextTargetDraw.mainNumbers).digitCounts
        : Array<number>(10).fill(0),
    [revealTarget, nextTargetDraw]
  );

  const mobileBadgeCount = useExtrageriFilter ? 1 : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-3 sm:gap-4 lg:gap-5 items-start">
      <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[128px] lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">

        {/* Matrice Scope & Quick Summary Card */}
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[13px] sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              Analizate:{' '}
              <span className="font-mono-num font-bold">
                {activeDraws.length}
                {activeDraws.length !== scopedDraws.length
                  ? ` din ${scopedDraws.length}`
                  : ' extrageri'}
              </span>
            </span>
            {cutoffDraw && (
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                ≤ {cutoffDraw.date}
              </span>
            )}
          </div>

          {hasFilterDifference && (
            <div className="space-y-2 pt-2.5 border-t border-slate-200/75 dark:border-[#22304a]">
              <p className="text-[12.5px] text-slate-600 dark:text-slate-300 leading-snug">
                {useExtrageriFilter
                  ? `Afișez doar selecția filtrată din Extrageri (${filteredDraws.length} din ${scopedDraws.length}).`
                  : `În Extrageri este activ un filtru (${filteredDraws.length}/${scopedDraws.length}); Matricea folosește tot istoricul (${scopedDraws.length}).`}
              </p>
              <div
                role="group"
                aria-label="Sursă date Matrice"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]"
              >
                <button
                  type="button"
                  onClick={() => setUseExtrageriFilter(false)}
                  className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                    !useExtrageriFilter
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tot istoricul ({scopedDraws.length})
                </button>
                <button
                  type="button"
                  onClick={() => setUseExtrageriFilter(true)}
                  className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                    useExtrageriFilter
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Filtrat ({filteredDraws.length})
                </button>
              </div>
            </div>
          )}

          {activeDraws.length > 0 && (
            <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-200/75 dark:border-[#22304a] text-[12.5px]">
              <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
                <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                  Lider frecvență
                </span>
                <strong className="font-mono-num text-amber-600 dark:text-amber-400">
                  #{stats.hottestNum} ({stats.freq[stats.hottestNum]}×)
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
                <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                  Cel mai absent
                </span>
                <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                  #{stats.mostDueNum} (
                  {stats.lastSeen[stats.mostDueNum] === Infinity
                    ? '0×'
                    : `−${stats.lastSeen[stats.mostDueNum]}`}
                  )
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
                <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                  Culori 3/4 + 4/4
                </span>
                <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                  {optimalColorsPct}%
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
                <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                  Medie cifre L4
                </span>
                <strong className="font-mono-num text-slate-800 dark:text-slate-100">
                  {avgDistinctDigits}/10
                </strong>
              </div>
            </div>
          )}
        </section>
      </aside>

      <div className="space-y-3.5 sm:space-y-5 min-w-0">
        {/* Compact Mobile Strip (shows Matrice 50 Numere immediately below) */}
        <div className="lg:hidden rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] px-3 py-2 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              Analizate:{' '}
              <strong className="font-mono-num">
                {activeDraws.length}
                {activeDraws.length !== scopedDraws.length ? `/${scopedDraws.length}` : ''}
              </strong>
            </span>
            {cutoffDraw && nextTargetDraw && (
              <p className="text-[12px] font-mono-num text-amber-700 dark:text-amber-300 truncate">
                Simulare ≤ {cutoffDraw.date}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {useExtrageriFilter && (
              <button
                type="button"
                onClick={() => setUseExtrageriFilter(false)}
                className="min-h-[38px] px-2.5 rounded-xl border border-amber-500/45 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMobileFiltersOpen(true)}
              className={`min-h-[38px] px-3 rounded-xl border text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                mobileBadgeCount > 0
                  ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>FILTRE</span>
              {mobileBadgeCount > 0 && (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white">
                  {mobileBadgeCount}
                </span>
              )}
            </button>
          </div>
        </div>

      {/* Time-Travel Target Comparison Banner */}
      {nextTargetDraw && (
        <div className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-400/50 dark:border-amber-500/40 px-4 py-3 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px] sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                <Target className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Extragerea următoare reală:{' '}
                  <span className="font-mono-num">{nextTargetDraw.date}</span>
                </span>
              </div>
              <p className="text-xs text-amber-800/90 dark:text-amber-200/80 mt-0.5">
                Statisticile de mai jos sunt calculate strict până la{' '}
                <strong className="font-mono-num">{cutoffDraw?.date}</strong> (
                <span className="font-mono-num">
                  {scopedDraws.length}/{totalDrawsCount ?? scopedDraws.length}
                </span>
                ). Dezvăluie ținta pentru a vedea pe grile câte numere din{' '}
                <span className="font-mono-num">{nextTargetDraw.date}</span> erau în Top Fierbinți sau Top Absente.
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleRevealTarget}
              className="min-h-[36px] px-3 rounded-xl border border-amber-500/50 bg-white/90 dark:bg-[#131c2e] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {revealTarget ? (
                <>
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>Ascunde ținta</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>Arată &amp; Compară</span>
                </>
              )}
            </button>
          </div>

          {revealTarget && targetSummary && (
            <div className="space-y-3 pt-2.5 border-t border-amber-400/30">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[13px]">
                <div className="rounded-xl bg-white/80 dark:bg-[#131c2e]/85 border border-amber-400/30 px-3 py-2">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Principale în Top 10 Fierbinți
                  </span>
                  <strong className="font-mono-num text-amber-700 dark:text-amber-300">
                    {targetSummary.hotMainHits.length}/5
                    {targetSummary.hotMainHits.length > 0
                      ? ` (${targetSummary.hotMainHits.join(', ')})`
                      : ' (niciunul)'}
                  </strong>
                </div>
                <div className="rounded-xl bg-white/80 dark:bg-[#131c2e]/85 border border-amber-400/30 px-3 py-2">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Principale în Top 10 Absente
                  </span>
                  <strong className="font-mono-num text-sky-700 dark:text-sky-300">
                    {targetSummary.dueMainHits.length}/5
                    {targetSummary.dueMainHits.length > 0
                      ? ` (${targetSummary.dueMainHits.join(', ')})`
                      : ' (niciunul)'}
                  </strong>
                </div>
                <div className="rounded-xl bg-white/80 dark:bg-[#131c2e]/85 border border-amber-400/30 px-3 py-2">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Cifre L4 în Top 3 Fierbinți / Absente
                  </span>
                  <strong className="font-mono-num text-emerald-700 dark:text-emerald-300">
                    {targetSummary.hotDigitHits.length} Fierb.
                    {targetSummary.hotDigitHits.length > 0
                      ? ` (${targetSummary.hotDigitHits.join(', ')})`
                      : ''}{' '}
                    · {targetSummary.dueDigitHits.length} Abs.
                    {targetSummary.dueDigitHits.length > 0
                      ? ` (${targetSummary.dueDigitHits.join(', ')})`
                      : ''}
                  </strong>
                </div>
              </div>
              <div className="max-w-[440px]">
                <DrawCard draw={nextTargetDraw} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main 50-Number Matrix */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
        {/* Header + Key Takeaways */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Matrice 50 Numere (1–50)
              </h2>
              <span className="text-[13px] font-semibold font-mono-num text-slate-500 dark:text-slate-400">
                · {scopeLabel}
              </span>
            </div>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Frecvența (<span className="font-mono-num font-semibold">×</span>) și absența (<span className="font-mono-num font-semibold">−N</span> extrageri de la ultima apariție).
            </p>
          </div>

          {activeDraws.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                Lider:{' '}
                <strong className="font-mono-num text-amber-600 dark:text-amber-400">
                  #{stats.hottestNum} ({stats.freq[stats.hottestNum]}×)
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Cel mai absent:{' '}
                <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                  #{stats.mostDueNum} (
                  {stats.lastSeen[stats.mostDueNum] === Infinity
                    ? '0×'
                    : `−${stats.lastSeen[stats.mostDueNum]}`}
                  )
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Culori 3/4+4/4:{' '}
                <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                  {optimalColorsPct}%
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Controls Strip: Click Mode + Highlight Mode */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
            <button
              type="button"
              onClick={() => setInteractionMode('filter')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                interactionMode === 'filter'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Filter className="w-4 h-4 shrink-0" />
              <span className="truncate">Filtrează</span>
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode('select')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                interactionMode === 'select'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">Pt. Generator</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setHighlightMode((m) => (m === 'hot' ? 'default' : 'hot'))
              }
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                highlightMode === 'hot'
                  ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 10 Fierbinți</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setHighlightMode((m) => (m === 'due' ? 'default' : 'due'))
              }
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                highlightMode === 'due'
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 10 Absente</span>
            </button>
          </div>
        </div>

        {/* Selection Bar when in Generator Select Mode */}
        {interactionMode === 'select' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <div className="text-[13px] text-slate-600 dark:text-slate-300">
              {selectedForGen.length === 0 ? (
                <span>Apasă numerele de mai jos pentru a le trimite în Generator (1–4 fixe sau 5+ bază).</span>
              ) : (
                <span>
                  Selectate (<strong className="font-mono-num">{selectedForGen.length}</strong>):{' '}
                  <strong className="font-mono-num text-slate-900 dark:text-white">
                    {selectedForGen.join(', ')}
                  </strong>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedForGen.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedForGen([])}
                  className="min-h-[38px] px-2.5 rounded-lg text-[13px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Golește</span>
                </button>
              )}
              <button
                type="button"
                disabled={selectedForGen.length === 0}
                onClick={() => onSendToGenerator(selectedForGen)}
                className="min-h-[38px] flex-1 sm:flex-none px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Trimite în Generator ({selectedForGen.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* 50-Number Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
          {Array.from({ length: 50 }, (_, idx) => idx + 1).map((n) => {
            const { category } = analyzeNumber(n);
            const count = stats.freq[n];
            const gap = stats.lastSeen[n];
            const isSelected =
              interactionMode === 'select' && selectedForGen.includes(n);
            const isTargetHit = targetMainSet.has(n);
            const isHot = highlightMode === 'hot' && stats.top10Hot.has(n);
            const isDue = highlightMode === 'due' && stats.top10Due.has(n);
            const isDimmed =
              !isTargetHit &&
              ((highlightMode === 'hot' && !stats.top10Hot.has(n)) ||
                (highlightMode === 'due' && !stats.top10Due.has(n)));
            const isLatest = latestMainSet.has(n);

            const gapText =
              gap === Infinity ? '—' : gap === 0 ? 'Acum' : `−${gap}`;

            return (
              <button
                key={n}
                type="button"
                aria-pressed={interactionMode === 'select' ? isSelected : undefined}
                onClick={() => handleNumberClick(n)}
                title={`Numărul ${n} (${category}) · ${count} apariții · ${
                  gap === 0
                    ? 'apărut în ultima extragere'
                    : gap === Infinity
                    ? 'neextras în selecție'
                    : `absent de ${gap} extrageri`
                }${isTargetHit ? ` · extras în ținta ${nextTargetDraw?.date}` : ''}`}
                className={`relative rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/40'
                    : isHot
                    ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600/70'
                    : isDue
                    ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-400 dark:border-sky-600/70'
                    : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                } ${isTargetHit && !isSelected ? 'ring-2 ring-emerald-500 dark:ring-emerald-400' : ''} ${isDimmed ? 'opacity-40' : ''}`}
              >
                {isTargetHit && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
                  />
                )}
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] font-bold ${PARITY_META[category].bgClass}`}
                >
                  {n}
                </span>
                <span className="font-mono-num text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-tight mt-0.5">
                  {count}×
                </span>
                <span
                  className={`font-mono-num text-xs leading-tight ${
                    isLatest
                      ? 'font-bold text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {gapText}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Singular Digits 0-9 Matrix (Line 4) */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Matrice Cifre 0–9 (Linia 4)
              </h2>
              <span className="text-[13px] font-semibold font-mono-num text-slate-500 dark:text-slate-400">
                · {scopeLabel}
              </span>
            </div>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Strict pe cele 5 numere principale (fără <span className="font-mono-num font-semibold">0</span> în față): apariții (<span className="font-mono-num font-semibold">×</span>), prezență (<span className="font-mono-num font-semibold">%</span>) și absență (<span className="font-mono-num font-semibold">−N</span>).
            </p>
          </div>

          {activeDraws.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                Lider:{' '}
                <strong className="font-mono-num text-amber-600 dark:text-amber-400">
                  Cifra {stats.hottestDigit} ({stats.digitFreq[stats.hottestDigit]}×)
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Cea mai absentă:{' '}
                <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                  Cifra {stats.mostDueDigit} (
                  {stats.digitLastSeen[stats.mostDueDigit] === Infinity
                    ? '0×'
                    : stats.digitLastSeen[stats.mostDueDigit] === 0
                    ? 'Acum'
                    : `−${stats.digitLastSeen[stats.mostDueDigit]}`}
                  )
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Medie prezente:{' '}
                <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                  {avgDistinctDigits}/10
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Controls Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
            <button
              type="button"
              onClick={() => setDigitInteractionMode('filter')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                digitInteractionMode === 'filter'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Filter className="w-4 h-4 shrink-0" />
              <span className="truncate">Filtrează</span>
            </button>
            <button
              type="button"
              onClick={() => setDigitInteractionMode('select')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                digitInteractionMode === 'select'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">Pt. Generator</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setDigitHighlightMode((m) => (m === 'hot' ? 'default' : 'hot'))
              }
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                digitHighlightMode === 'hot'
                  ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 3 Fierbinți</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setDigitHighlightMode((m) => (m === 'due' ? 'default' : 'due'))
              }
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                digitHighlightMode === 'due'
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 3 Absente</span>
            </button>
          </div>
        </div>

        {/* Selection Bar when in Generator Select Mode */}
        {digitInteractionMode === 'select' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <div className="text-[13px] text-slate-600 dark:text-slate-300">
              {requiredDigitsList.length === 0 && excludedDigitsList.length === 0 ? (
                <span>
                  Apasă o cifră pentru <strong className="text-emerald-600 dark:text-emerald-400">Obligatorie (+)</strong>, încă o dată pentru <strong className="text-red-600 dark:text-red-400">Exclusă (×)</strong>.
                </span>
              ) : (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {requiredDigitsList.length > 0 && (
                    <span>
                      Obligatorii (+):{' '}
                      <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                        {requiredDigitsList.join(', ')}
                      </strong>
                    </span>
                  )}
                  {excludedDigitsList.length > 0 && (
                    <span>
                      Excluse (×):{' '}
                      <strong className="font-mono-num text-red-600 dark:text-red-400">
                        {excludedDigitsList.join(', ')}
                      </strong>
                    </span>
                  )}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(requiredDigitsList.length > 0 || excludedDigitsList.length > 0) && (
                <button
                  type="button"
                  onClick={() => setDigitModes({})}
                  className="min-h-[38px] px-2.5 rounded-lg text-[13px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Golește</span>
                </button>
              )}
              <button
                type="button"
                disabled={requiredDigitsList.length === 0 && excludedDigitsList.length === 0}
                onClick={() => onSendDigitsToGenerator(requiredDigitsList, excludedDigitsList)}
                className="min-h-[38px] flex-1 sm:flex-none px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  Trimite în Generator ({requiredDigitsList.length + excludedDigitsList.length})
                </span>
              </button>
            </div>
          </div>
        )}

        {/* 10-Digit Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
          {Array.from({ length: 10 }, (_, d) => d).map((dig) => {
            const count = stats.digitFreq[dig];
            const presenceDraws = stats.digitDrawPresence[dig];
            const presencePct =
              activeDraws.length > 0
                ? Math.round((presenceDraws / totalDraws) * 100)
                : 0;
            const gap = stats.digitLastSeen[dig];
            const mode = digitInteractionMode === 'select' ? digitModes[dig] : undefined;
            const isRequired = mode === 'required';
            const isExcluded = mode === 'excluded';
            const isTargetHit = targetDigitCounts[dig] > 0;
            const isHot = digitHighlightMode === 'hot' && stats.top3HotDigits.has(dig);
            const isDue = digitHighlightMode === 'due' && stats.top3DueDigits.has(dig);
            const isDimmed =
              !isTargetHit &&
              ((digitHighlightMode === 'hot' && !stats.top3HotDigits.has(dig)) ||
                (digitHighlightMode === 'due' && !stats.top3DueDigits.has(dig)));
            const isLatest = latestDigitCounts[dig] > 0;
            const gapText =
              gap === Infinity ? '—' : gap === 0 ? 'Acum' : `−${gap}`;

            return (
              <button
                key={dig}
                type="button"
                aria-pressed={digitInteractionMode === 'select' ? Boolean(mode) : undefined}
                onClick={() => handleDigitClick(dig)}
                title={`Cifra ${dig} · ${count} apariții în ${presenceDraws} extrageri (${presencePct}%) · ${
                  gap === 0
                    ? 'prezentă în ultima extragere'
                    : gap === Infinity
                    ? 'absentă în selecție'
                    : `absentă de ${gap} extrageri`
                }${isTargetHit ? ` · prezentă în ținta ${nextTargetDraw?.date}` : ''}`}
                className={`relative rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isRequired
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/35'
                    : isExcluded
                    ? 'bg-red-50 dark:bg-red-950/60 border-red-500 ring-2 ring-red-500/35'
                    : isHot
                    ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600/70'
                    : isDue
                    ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-400 dark:border-sky-600/70'
                    : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                } ${isTargetHit && !isRequired && !isExcluded ? 'ring-2 ring-emerald-500 dark:ring-emerald-400' : ''} ${isDimmed ? 'opacity-40' : ''}`}
              >
                {isTargetHit && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
                  />
                )}
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] font-bold ${
                    isRequired
                      ? 'bg-emerald-600 text-white'
                      : isExcluded
                      ? 'bg-red-600 text-white line-through'
                      : dig % 2 === 0
                      ? 'bg-blue-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {dig}
                </span>
                <span className="font-mono-num text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-tight mt-0.5">
                  {count}×
                </span>
                <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 leading-tight">
                  {presencePct}%
                </span>
                <span
                  className={`font-mono-num text-xs leading-tight ${
                    isLatest
                      ? 'font-bold text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {gapText}
                </span>
              </button>
            );
          })}
        </div>

        {/* Distinct Digits Distribution Strip */}
        {activeDraws.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-[#22304a] space-y-1.5">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cifre distincte 0–9 pe extragere
            </span>
            <div className="grid grid-cols-5 gap-2 text-center text-[13px]">
              {[
                { label: '≤4 cifre', val: stats.distinctDigitsBuckets.le4 },
                { label: '5 cifre', val: stats.distinctDigitsBuckets.d5 },
                { label: '6 cifre', val: stats.distinctDigitsBuckets.d6 },
                { label: '7 cifre', val: stats.distinctDigitsBuckets.d7 },
                { label: '8+ cifre', val: stats.distinctDigitsBuckets.ge8 },
              ].map((b) => (
                <div key={b.label}>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {b.label}
                  </div>
                  <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                    {((b.val / totalDraws) * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Euro 1-12 Panel + Structural Distributions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* Euro 1-12 Matrix */}
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Matrice Euro (1–12)
              </h2>
              <p className="text-[13px] text-slate-500 dark:text-slate-400">
                Frecvența și absența numerelor Euro în aceleași {activeDraws.length} extrageri.
              </p>
            </div>
            {activeDraws.length > 0 && (
              <span className="text-[13px] font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
                1P·1I: {((stats.euroSplit.p1i1 / totalDraws) * 100).toFixed(1)}%
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
              <button
                type="button"
                onClick={() => setEuroInteractionMode('filter')}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                  euroInteractionMode === 'filter'
                    ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Filter className="w-4 h-4 shrink-0" />
                <span className="truncate">Filtrează</span>
              </button>
              <button
                type="button"
                onClick={() => setEuroInteractionMode('select')}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                  euroInteractionMode === 'select'
                    ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">Pt. Generator</span>
              </button>
            </div>
          </div>

          {euroInteractionMode === 'select' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
              <div className="text-[13px] text-slate-600 dark:text-slate-300">
                {selectedEurosForGen.length === 0 ? (
                  <span>Apasă numere Euro pentru Generator (1 fix sau 2+ bază).</span>
                ) : (
                  <span>
                    Selectate Euro (<strong className="font-mono-num">{selectedEurosForGen.length}</strong>):{' '}
                    <strong className="font-mono-num text-slate-900 dark:text-white">
                      {selectedEurosForGen.join(', ')}
                    </strong>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedEurosForGen.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedEurosForGen([])}
                    className="min-h-[36px] px-2.5 rounded-lg text-[13px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Golește</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={selectedEurosForGen.length === 0}
                  onClick={() => onSendEurosToGenerator(selectedEurosForGen)}
                  className="min-h-[36px] flex-1 sm:flex-none px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Trimite Euro ({selectedEurosForGen.length})</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((e) => {
              const { category } = analyzeNumber(e);
              const count = stats.euroFreq[e];
              const gap = stats.euroLastSeen[e];
              const isSelected =
                euroInteractionMode === 'select' && selectedEurosForGen.includes(e);
              const isTargetEuro = targetEuroSet.has(e);
              const gapText =
                gap === Infinity ? '—' : gap === 0 ? 'Acum' : `−${gap}`;
              return (
                <button
                  key={e}
                  type="button"
                  aria-pressed={euroInteractionMode === 'select' ? isSelected : undefined}
                  onClick={() => handleEuroNumberClick(e)}
                  title={`Euro ${e} (${category}) · ${count} apariții · ${
                    gap === 0
                      ? 'apărut în ultima extragere'
                      : gap === Infinity
                      ? 'neextras în selecție'
                      : `absent de ${gap} extrageri`
                  }${isTargetEuro ? ` · extras în ținta ${nextTargetDraw?.date}` : ''}`}
                  className={`relative rounded-xl border p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/40'
                      : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                  } ${isTargetEuro && !isSelected ? 'ring-2 ring-amber-500 dark:ring-amber-400' : ''}`}
                >
                  {isTargetEuro && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400"
                    />
                  )}
                  <span
                    className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] font-bold ${PARITY_META[category].bgClass}`}
                  >
                    {e}
                  </span>
                  <span className="font-mono-num text-[13px] font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                    {count}×
                  </span>
                  <span
                    className={`font-mono-num text-xs ${
                      gap === 0
                        ? 'font-bold text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {gapText}
                  </span>
                </button>
              );
            })}
          </div>

          {activeDraws.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-[#22304a] grid grid-cols-3 gap-2 text-center text-[13px]">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  1P · 1I (Mixt)
                </div>
                <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {((stats.euroSplit.p1i1 / totalDraws) * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  2P · 0I (Pare)
                </div>
                <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {((stats.euroSplit.p2 / totalDraws) * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  0P · 2I (Impare)
                </div>
                <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {((stats.euroSplit.i2 / totalDraws) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Empirical Distributions: Culori X/4 & Line 2 / Line 3 */}
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Distribuția Tiparelor în Istoric
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400">
              Cum se împart extragerile reale pe Culori (X/4) și distanțele Linia 2 &amp; Linia 3.
            </p>
          </div>

          {/* Culori X/4 bars */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Culori distincte pe extragere (X/4)
            </span>
            {[3, 4, 2, 1].map((c) => {
              const cnt = stats.culoriCounts[c] ?? 0;
              const pct =
                activeDraws.length > 0 ? (cnt / totalDraws) * 100 : 0;
              const barColor =
                c === 4
                  ? 'bg-red-500'
                  : c === 3
                  ? 'bg-sky-500'
                  : c === 2
                  ? 'bg-amber-400'
                  : 'bg-slate-400';
              return (
                <div
                  key={c}
                  className="grid grid-cols-[5rem_1fr_5.75rem] items-center gap-2.5 text-[13px]"
                >
                  <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                    Culori {c}/4
                  </span>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-[#1b273d] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-right text-slate-600 dark:text-slate-300">
                    {cnt} ({pct.toFixed(1)}%)
                  </span>
                </div>
              );
            })}
          </div>

          {/* Line 2 & Line 3 empirical intervals */}
          <div className="pt-3 border-t border-slate-100 dark:border-[#22304a] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Linia 2 · Pași alăturați
              </span>
              {[
                { label: '1–5', val: stats.line2Buckets.b1_5 },
                { label: '6–10', val: stats.line2Buckets.b6_10 },
                { label: '11–15', val: stats.line2Buckets.b11_15 },
                { label: '16–25', val: stats.line2Buckets.b16_25 },
                { label: '26+', val: stats.line2Buckets.b26p },
              ].map((item) => {
                const pct =
                  activeDraws.length > 0
                    ? ((item.val / stats.totalLine2Steps) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between text-[13px] font-mono-num"
                  >
                    <span className="text-slate-600 dark:text-slate-300">
                      Pas {item.label}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Linia 3 · Tranziții |c2 − c1|
              </span>
              {[
                { label: '0–2 (Mici)', val: stats.line3Buckets.b0_2 },
                { label: '3–5 (Medii)', val: stats.line3Buckets.b3_5 },
                { label: '6–9 (Mari)', val: stats.line3Buckets.b6_9 },
              ].map((item) => {
                const pct =
                  activeDraws.length > 0
                    ? ((item.val / stats.totalLine2Steps) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between text-[13px] font-mono-num"
                  >
                    <span className="text-slate-600 dark:text-slate-300">
                      {item.label}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Parity Legend & Digit Distance Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Clase Paritate Cifre (PP / PI / IP / II)
            </h2>
            <span className="text-[13px] text-slate-500 dark:text-slate-400">
              Pondere reală în extrageri
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CATEGORIES.map((cat) => {
              const meta = PARITY_META[cat];
              const nums = stats.parityGroups[cat];
              const drawnCount = stats.parityDrawTotals[cat];
              const drawnPct =
                activeDraws.length > 0
                  ? ((drawnCount / stats.totalMainBalls) * 100).toFixed(1)
                  : '0.0';
              return (
                <div
                  key={cat}
                  className="rounded-xl bg-slate-50 dark:bg-[#1b273d] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[13px] font-bold">
                    <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
                      <span
                        className={`w-2.5 h-2.5 rounded-xs ${meta.dotBgClass}`}
                        aria-hidden="true"
                      />
                      <span>{cat}</span>
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        · {meta.colorName}
                      </span>
                    </span>
                    <span className="font-mono-num text-slate-600 dark:text-slate-300">
                      {drawnPct}% ({nums.length} nr.)
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {nums.map((n) => {
                      const isSelected =
                        interactionMode === 'select' &&
                        selectedForGen.includes(n);
                      const isTargetHit = targetMainSet.has(n);
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleNumberClick(n)}
                          title={`${n} · ${stats.freq[n]} apariții`}
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center font-mono-num text-sm font-bold cursor-pointer hover:scale-105 transition-transform ${
                            meta.bgClass
                          } ${
                            isSelected
                              ? 'ring-2 ring-amber-400'
                              : isTargetHit
                              ? 'ring-2 ring-emerald-500 dark:ring-emerald-400'
                              : ''
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Linia 1 · Distanța |c1 − c2| (0–9)
            </h2>
            <span className="text-[13px] font-mono-num text-slate-500 dark:text-slate-400">
              Pondere reală
            </span>
          </div>

          <div className="space-y-2">
            {stats.digitBuckets.map((items, dist) => {
              const distCount = stats.line1Freq[dist];
              const distPct =
                activeDraws.length > 0
                  ? ((distCount / stats.totalMainBalls) * 100).toFixed(1)
                  : '0.0';
              return (
                <div
                  key={dist}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#1b273d] px-3 py-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="min-w-[1.5rem] font-mono-num font-bold text-sm text-sky-600 dark:text-sky-400">
                      {dist}:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {items.map(({ n, category }) => {
                        const isSelected =
                          interactionMode === 'select' &&
                          selectedForGen.includes(n);
                        const isTargetHit = targetMainSet.has(n);
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => handleNumberClick(n)}
                            title={`${n} · ${stats.freq[n]} apariții`}
                            className={`w-8 h-8 rounded-full inline-flex items-center justify-center font-mono-num text-sm font-bold cursor-pointer hover:scale-105 transition-transform ${
                              PARITY_META[category].bgClass
                            } ${
                              isSelected
                                ? 'ring-2 ring-amber-400'
                                : isTargetHit
                                ? 'ring-2 ring-emerald-500 dark:ring-emerald-400'
                                : ''
                            }`}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <span className="font-mono-num text-[13px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                    {distPct}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      </div>

      {/* Mobile Bottom Sheet for Cutoff, Scope & Matrix Stats */}
      <MobileFilterSheet
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        title="Filtre & Sumar Matrice"
        subtitle={`${activeDraws.length} extrageri analizate`}
        activeCount={mobileBadgeCount}
        canReset={useExtrageriFilter}
        onReset={() => setUseExtrageriFilter(false)}
        primaryActionLabel="Vezi Matrice"
      >
        {hasFilterDifference && (
          <div className="space-y-2">
            <p className="text-[12.5px] text-slate-600 dark:text-slate-300 leading-snug">
              {useExtrageriFilter
                ? `Afișez doar selecția filtrată din Extrageri (${filteredDraws.length} din ${scopedDraws.length}).`
                : `În Extrageri este activ un filtru (${filteredDraws.length}/${scopedDraws.length}); Matricea folosește tot istoricul (${scopedDraws.length}).`}
            </p>
            <div
              role="group"
              aria-label="Sursă date Matrice"
              className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]"
            >
              <button
                type="button"
                onClick={() => setUseExtrageriFilter(false)}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                  !useExtrageriFilter
                    ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Tot istoricul ({scopedDraws.length})
              </button>
              <button
                type="button"
                onClick={() => setUseExtrageriFilter(true)}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                  useExtrageriFilter
                    ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Filtrat ({filteredDraws.length})
              </button>
            </div>
          </div>
        )}

        {activeDraws.length > 0 && (
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/75 dark:border-[#22304a] text-[12.5px]">
            <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
              <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                Lider frecvență
              </span>
              <strong className="font-mono-num text-amber-600 dark:text-amber-400">
                #{stats.hottestNum} ({stats.freq[stats.hottestNum]}×)
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
              <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                Cel mai absent
              </span>
              <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                #{stats.mostDueNum} (
                {stats.lastSeen[stats.mostDueNum] === Infinity
                  ? '0×'
                  : `−${stats.lastSeen[stats.mostDueNum]}`}
                )
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
              <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                Culori 3/4 + 4/4
              </span>
              <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                {optimalColorsPct}%
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2">
              <span className="block text-[11.5px] text-slate-500 dark:text-slate-400">
                Medie cifre L4
              </span>
              <strong className="font-mono-num text-slate-800 dark:text-slate-100">
                {avgDistinctDigits}/10
              </strong>
            </div>
          </div>
        )}
      </MobileFilterSheet>
    </div>
  );
};
