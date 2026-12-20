import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
import {
  analyzeNumber,
  getDrawMetrics,
  PARITY_META,
} from '../utils/eurojackpotMath';

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];
const COUNT_COLS = [0, 1, 2, 3, 4, 5] as const;
const CULORI_ORDER = [1, 2, 3, 4] as const;
const DIGITS_0_9 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const EURO_STEPS_1_11 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

const MAIN_L1_NUMBERS: number[][] = (() => {
  const buckets = Array.from({ length: 10 }, () => [] as number[]);
  for (let n = 1; n <= 50; n++) {
    buckets[analyzeNumber(n).digitDiff].push(n);
  }
  return buckets;
})();

const EURO_L1_NUMBERS: number[][] = (() => {
  const buckets = Array.from({ length: 10 }, () => [] as number[]);
  for (let e = 1; e <= 12; e++) {
    buckets[analyzeNumber(e).digitDiff].push(e);
  }
  return buckets;
})();

export interface ColorTupleStat {
  key: string;
  counts: Record<ParityCategory, number>;
  count: number;
}

export interface PatternDistributions {
  drawCount: number;
  totalMainBalls: number;
  totalEuroBalls: number;
  totalMainSteps: number;
  piCounts: number[];
  halvesLowCounts: number[];
  culoriCounts: Record<number, number>;
  categoryCountsPerDraw: Record<ParityCategory, number[]>;
  colorTuples: ColorTupleStat[];
  mainColorTotals: Record<ParityCategory, number>;
  euroColorTotals: Record<ParityCategory, number>;
  euroDistinctColors: { one: number; two: number };
  euroSplit: { p1i1: number; p2: number; i2: number };
  line1Main: number[];
  line1Euro: number[];
  line2Buckets: {
    b1_5: number;
    b6_10: number;
    b11_15: number;
    b16_25: number;
    b26p: number;
  };
  line2Exact: Map<number, number>;
  line2MaxObserved: number;
  line2Avg: number;
  line2Euro: number[];
  line2EuroAvg: number;
  line3Buckets: {
    b0_2: number;
    b3_5: number;
    b6_9: number;
  };
  line3Exact: number[];
  l1SumStats: { min: number; max: number; avg: number };
  l2SumStats: { min: number; max: number; avg: number };
  l3SumStats: { min: number; max: number; avg: number };
  l1UniqueCounts: number[];
  l2UniqueCounts: number[];
  l3UniqueCounts: number[];
  distinctDigitsExact: number[];
  avgDistinctDigits: number;
  digitDrawPresence: number[];
  digitFreq: number[];
}

export function computePatternDistributions(draws: Draw[]): PatternDistributions {
  const piCounts = Array<number>(6).fill(0);
  const halvesLowCounts = Array<number>(6).fill(0);
  const culoriCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const categoryCountsPerDraw: Record<ParityCategory, number[]> = {
    PP: Array<number>(6).fill(0),
    PI: Array<number>(6).fill(0),
    IP: Array<number>(6).fill(0),
    II: Array<number>(6).fill(0),
  };
  const tupleMap = new Map<string, ColorTupleStat>();
  const mainColorTotals: Record<ParityCategory, number> = {
    PP: 0,
    PI: 0,
    IP: 0,
    II: 0,
  };
  const euroColorTotals: Record<ParityCategory, number> = {
    PP: 0,
    PI: 0,
    IP: 0,
    II: 0,
  };
  const euroDistinctColors = { one: 0, two: 0 };
  const euroSplit = { p1i1: 0, p2: 0, i2: 0 };

  const line1Main = Array<number>(10).fill(0);
  const line1Euro = Array<number>(10).fill(0);

  const line2Buckets = { b1_5: 0, b6_10: 0, b11_15: 0, b16_25: 0, b26p: 0 };
  const line2Exact = new Map<number, number>();
  let line2MaxObserved = 0;
  let line2Sum = 0;
  let totalMainSteps = 0;

  const line2Euro = Array<number>(12).fill(0);
  let line2EuroSum = 0;
  let euroStepCount = 0;

  const line3Buckets = { b0_2: 0, b3_5: 0, b6_9: 0 };
  const line3Exact = Array<number>(10).fill(0);

  let l1SumTotal = 0;
  let l1SumMin = Number.POSITIVE_INFINITY;
  let l1SumMax = 0;
  let l2SumTotal = 0;
  let l2SumMin = Number.POSITIVE_INFINITY;
  let l2SumMax = 0;
  let l3SumTotal = 0;
  let l3SumMin = Number.POSITIVE_INFINITY;
  let l3SumMax = 0;
  const l1UniqueCounts = Array<number>(6).fill(0);
  const l2UniqueCounts = Array<number>(5).fill(0);
  const l3UniqueCounts = Array<number>(5).fill(0);

  const distinctDigitsExact = Array<number>(11).fill(0);
  const digitDrawPresence = Array<number>(10).fill(0);
  const digitFreq = Array<number>(10).fill(0);
  let distinctDigitsSum = 0;

  let totalMainBalls = 0;
  let totalEuroBalls = 0;

  for (const d of draws) {
    const m = getDrawMetrics(d);

    if (m.p >= 0 && m.p <= 5) piCounts[m.p]++;
    if (m.lowCount >= 0 && m.lowCount <= 5) halvesLowCounts[m.lowCount]++;
    if (m.culori >= 1 && m.culori <= 4) {
      culoriCounts[m.culori] = (culoriCounts[m.culori] ?? 0) + 1;
    }

    if (m.pp >= 0 && m.pp <= 5) categoryCountsPerDraw.PP[m.pp]++;
    if (m.pi >= 0 && m.pi <= 5) categoryCountsPerDraw.PI[m.pi]++;
    if (m.ip >= 0 && m.ip <= 5) categoryCountsPerDraw.IP[m.ip]++;
    if (m.ii >= 0 && m.ii <= 5) categoryCountsPerDraw.II[m.ii]++;

    mainColorTotals.PP += m.pp;
    mainColorTotals.PI += m.pi;
    mainColorTotals.IP += m.ip;
    mainColorTotals.II += m.ii;

    const tupleKey = `${m.pp}-${m.pi}-${m.ip}-${m.ii}`;
    const existingTuple = tupleMap.get(tupleKey);
    if (existingTuple) {
      existingTuple.count++;
    } else {
      tupleMap.set(tupleKey, {
        key: tupleKey,
        counts: { PP: m.pp, PI: m.pi, IP: m.ip, II: m.ii },
        count: 1,
      });
    }

    for (const v of m.line1) {
      if (v >= 0 && v <= 9) {
        line1Main[v]++;
        totalMainBalls++;
      }
    }

    for (const info of m.euroInfo) {
      euroColorTotals[info.category]++;
      const v = info.digitDiff;
      if (v >= 0 && v <= 9) {
        line1Euro[v]++;
        totalEuroBalls++;
      }
    }

    if (m.euroInfo.length >= 2) {
      if (m.euroInfo[0].category === m.euroInfo[1].category) {
        euroDistinctColors.one++;
      } else {
        euroDistinctColors.two++;
      }
    }

    if (d.euroNumbers.length >= 2) {
      const euroEvens = d.euroNumbers.filter((e) => e % 2 === 0).length;
      if (euroEvens === 1) euroSplit.p1i1++;
      else if (euroEvens === 2) euroSplit.p2++;
      else euroSplit.i2++;

      const eDiff = Math.abs(d.euroNumbers[1] - d.euroNumbers[0]);
      if (eDiff >= 1 && eDiff <= 11) {
        line2Euro[eDiff]++;
        line2EuroSum += eDiff;
        euroStepCount++;
      }
    }

    for (const v of m.line2) {
      if (Number.isFinite(v) && v >= 1) {
        totalMainSteps++;
        line2Sum += v;
        if (v > line2MaxObserved) line2MaxObserved = v;
        line2Exact.set(v, (line2Exact.get(v) ?? 0) + 1);
        if (v <= 5) line2Buckets.b1_5++;
        else if (v <= 10) line2Buckets.b6_10++;
        else if (v <= 15) line2Buckets.b11_15++;
        else if (v <= 25) line2Buckets.b16_25++;
        else line2Buckets.b26p++;
      }
    }

    for (const v of m.line3) {
      if (v >= 0 && v <= 9) {
        line3Exact[v]++;
        if (v <= 2) line3Buckets.b0_2++;
        else if (v <= 5) line3Buckets.b3_5++;
        else line3Buckets.b6_9++;
      }
    }

    const l1DrawSum = m.line1.reduce((acc, v) => acc + v, 0);
    const l2DrawSum = m.line2.reduce((acc, v) => acc + v, 0);
    const l3DrawSum = m.line3.reduce((acc, v) => acc + v, 0);
    l1SumTotal += l1DrawSum;
    if (l1DrawSum < l1SumMin) l1SumMin = l1DrawSum;
    if (l1DrawSum > l1SumMax) l1SumMax = l1DrawSum;
    l2SumTotal += l2DrawSum;
    if (l2DrawSum < l2SumMin) l2SumMin = l2DrawSum;
    if (l2DrawSum > l2SumMax) l2SumMax = l2DrawSum;
    l3SumTotal += l3DrawSum;
    if (l3DrawSum < l3SumMin) l3SumMin = l3DrawSum;
    if (l3DrawSum > l3SumMax) l3SumMax = l3DrawSum;

    const l1DrawUniq = new Set(m.line1).size;
    const l2DrawUniq = new Set(m.line2).size;
    const l3DrawUniq = new Set(m.line3).size;
    if (l1DrawUniq >= 1 && l1DrawUniq <= 5) l1UniqueCounts[l1DrawUniq]++;
    if (l2DrawUniq >= 1 && l2DrawUniq <= 4) l2UniqueCounts[l2DrawUniq]++;
    if (l3DrawUniq >= 1 && l3DrawUniq <= 4) l3UniqueCounts[l3DrawUniq]++;

    if (m.distinctDigits >= 0 && m.distinctDigits <= 10) {
      distinctDigitsExact[m.distinctDigits]++;
      distinctDigitsSum += m.distinctDigits;
    }

    for (let dig = 0; dig <= 9; dig++) {
      const cnt = m.digitCounts[dig] ?? 0;
      if (cnt > 0) {
        digitDrawPresence[dig]++;
        digitFreq[dig] += cnt;
      }
    }
  }

  const colorTuples = Array.from(tupleMap.values()).sort(
    (a, b) => b.count - a.count || a.key.localeCompare(b.key)
  );

  return {
    drawCount: draws.length,
    totalMainBalls,
    totalEuroBalls,
    totalMainSteps,
    piCounts,
    halvesLowCounts,
    culoriCounts,
    categoryCountsPerDraw,
    colorTuples,
    mainColorTotals,
    euroColorTotals,
    euroDistinctColors,
    euroSplit,
    line1Main,
    line1Euro,
    line2Buckets,
    line2Exact,
    line2MaxObserved,
    line2Avg: totalMainSteps > 0 ? line2Sum / totalMainSteps : 0,
    line2Euro,
    line2EuroAvg: euroStepCount > 0 ? line2EuroSum / euroStepCount : 0,
    line3Buckets,
    line3Exact,
    l1SumStats: {
      min: Number.isFinite(l1SumMin) ? l1SumMin : 0,
      max: l1SumMax,
      avg: draws.length > 0 ? l1SumTotal / draws.length : 0,
    },
    l2SumStats: {
      min: Number.isFinite(l2SumMin) ? l2SumMin : 0,
      max: l2SumMax,
      avg: draws.length > 0 ? l2SumTotal / draws.length : 0,
    },
    l3SumStats: {
      min: Number.isFinite(l3SumMin) ? l3SumMin : 0,
      max: l3SumMax,
      avg: draws.length > 0 ? l3SumTotal / draws.length : 0,
    },
    l1UniqueCounts,
    l2UniqueCounts,
    l3UniqueCounts,
    distinctDigitsExact,
    avgDistinctDigits: draws.length > 0 ? distinctDigitsSum / draws.length : 0,
    digitDrawPresence,
    digitFreq,
  };
}

interface HorizontalBarRowProps {
  label: React.ReactNode;
  count: number;
  denominator: number;
  barClass: string;
  isLeader?: boolean;
  isTarget?: boolean;
  labelWidthClass?: string;
  relativeMax?: number;
  title?: string;
}

const HorizontalBarRow: React.FC<HorizontalBarRowProps> = ({
  label,
  count,
  denominator,
  barClass,
  isLeader = false,
  isTarget = false,
  labelWidthClass = 'w-[5.25rem]',
  relativeMax,
  title,
}) => {
  const pct = denominator > 0 ? (count / denominator) * 100 : 0;
  const barWidthPct =
    relativeMax && relativeMax > 0
      ? (count / relativeMax) * 100
      : Math.min(100, pct);

  return (
    <div
      title={title}
      className={`flex items-center gap-2 text-xs sm:text-[13px] rounded-md px-1 py-0.5 -mx-1 ${
        isTarget
          ? 'bg-emerald-500/12 ring-1 ring-emerald-500/50 dark:bg-emerald-500/15'
          : ''
      }`}
    >
      <span
        className={`${labelWidthClass} shrink-0 font-mono-num flex items-center gap-1 whitespace-nowrap ${
          isLeader
            ? 'font-bold text-slate-900 dark:text-white'
            : 'font-medium text-slate-700 dark:text-slate-200'
        }`}
      >
        {isTarget && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"
          />
        )}
        <span className="truncate inline-flex items-center gap-1.5">{label}</span>
      </span>
      <div className="flex-1 h-2 rounded-full bg-slate-200/80 dark:bg-[#0f172a] overflow-hidden min-w-[28px]">
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${barClass} ${
            count > 0 ? 'min-w-[2px]' : ''
          } ${count === 0 ? 'opacity-25' : ''}`}
          style={{ width: `${Math.min(100, barWidthPct)}%` }}
        />
      </div>
      <span
        className={`w-[4.85rem] sm:w-[5.5rem] shrink-0 font-mono-num text-[11px] sm:text-[13px] text-right whitespace-nowrap ${
          isLeader
            ? 'font-bold text-slate-900 dark:text-white'
            : count === 0
            ? 'text-slate-400 dark:text-slate-500'
            : 'text-slate-600 dark:text-slate-300'
        }`}
      >
        {count} ({pct.toFixed(1)}%)
      </span>
    </div>
  );
};

interface MatricePatternDistributionsProps {
  activeDraws: Draw[];
  scopeLabel: string;
  nextTargetDraw?: Draw | null;
  revealTarget: boolean;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

export const MatricePatternDistributions: React.FC<
  MatricePatternDistributionsProps
> = ({
  activeDraws,
  scopeLabel,
  nextTargetDraw = null,
  revealTarget,
  isExpanded,
  onToggleExpanded,
}) => {
  const [showAllTuples, setShowAllTuples] = useState(false);
  const [line2View, setLine2View] = useState<'buckets' | 'exact'>('buckets');

  const dist = useMemo(
    () => computePatternDistributions(activeDraws),
    [activeDraws]
  );

  const targetMetrics = useMemo(() => {
    if (!revealTarget || !nextTargetDraw) return null;
    const m = getDrawMetrics(nextTargetDraw);
    const euroDiff =
      nextTargetDraw.euroNumbers.length >= 2
        ? Math.abs(nextTargetDraw.euroNumbers[1] - nextTargetDraw.euroNumbers[0])
        : null;
    const euroEvens = nextTargetDraw.euroNumbers.filter((e) => e % 2 === 0).length;
    const euroSameColor =
      m.euroInfo.length >= 2
        ? m.euroInfo[0].category === m.euroInfo[1].category
        : null;
    return {
      m,
      tupleKey: `${m.pp}-${m.pi}-${m.ip}-${m.ii}`,
      euroDiff,
      euroEvens,
      euroSameColor,
      line1MainSet: new Set(m.line1),
      line1EuroSet: new Set(m.euroInfo.map((info) => info.digitDiff)),
      line2Set: new Set(m.line2),
      line3Set: new Set(m.line3),
      l1Sum: m.line1.reduce((acc, v) => acc + v, 0),
      l2Sum: m.line2.reduce((acc, v) => acc + v, 0),
      l3Sum: m.line3.reduce((acc, v) => acc + v, 0),
      l1Unique: new Set(m.line1).size,
      l2Unique: new Set(m.line2).size,
      l3Unique: new Set(m.line3).size,
    };
  }, [revealTarget, nextTargetDraw]);

  const totalDraws = dist.drawCount;
  const maxPI = Math.max(0, ...dist.piCounts);
  const maxHalves = Math.max(0, ...dist.halvesLowCounts);
  const maxCulori = Math.max(0, ...Object.values(dist.culoriCounts));
  const maxMainColor = Math.max(0, ...Object.values(dist.mainColorTotals));
  const maxEuroSplit = Math.max(
    dist.euroSplit.p1i1,
    dist.euroSplit.p2,
    dist.euroSplit.i2
  );
  const maxL1Main = Math.max(0, ...dist.line1Main);
  const maxL1Euro = Math.max(0, ...dist.line1Euro);
  const maxL2Bucket = Math.max(0, ...Object.values(dist.line2Buckets));
  const maxL2Exact = useMemo(() => {
    let m = 0;
    for (const v of dist.line2Exact.values()) {
      if (v > m) m = v;
    }
    return m;
  }, [dist.line2Exact]);
  const maxL2Euro = Math.max(0, ...dist.line2Euro);
  const maxL3Bucket = Math.max(0, ...Object.values(dist.line3Buckets));
  const maxL3Exact = Math.max(0, ...dist.line3Exact);
  const maxDistinct = Math.max(0, ...dist.distinctDigitsExact);
  const maxDigitPresence = Math.max(0, ...dist.digitDrawPresence);
  const maxTupleCount = dist.colorTuples[0]?.count ?? 0;

  const optimalColorsCount =
    (dist.culoriCounts[3] ?? 0) + (dist.culoriCounts[4] ?? 0);
  const optimalColorsPct =
    totalDraws > 0 ? ((optimalColorsCount / totalDraws) * 100).toFixed(1) : '0.0';

  const visibleTuples = showAllTuples
    ? dist.colorTuples
    : dist.colorTuples.slice(0, 8);

  const visibleDistinctDigits = useMemo(() => {
    const rows: number[] = [];
    for (let d = 2; d <= 10; d++) {
      if ((d >= 3 && d <= 9) || dist.distinctDigitsExact[d] > 0) {
        rows.push(d);
      }
    }
    return rows;
  }, [dist.distinctDigitsExact]);

  const line2ExactValues = useMemo(() => {
    const vals: number[] = [];
    const upper = Math.max(1, dist.line2MaxObserved);
    for (let v = 1; v <= upper; v++) {
      if ((dist.line2Exact.get(v) ?? 0) > 0) {
        vals.push(v);
      }
    }
    return vals;
  }, [dist.line2Exact, dist.line2MaxObserved]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Distribuția Tiparelor în Istoric
            </h2>
            <span className="text-[13px] font-semibold font-mono-num text-slate-500 dark:text-slate-400">
              · {scopeLabel}
            </span>
          </div>
          <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Ordonate exact ca în cardul de extragere: antet (P·I &amp; jumătăți, Culori &amp; PP/PI/IP/II), bile 5+2, Linia 1, Linia 2, Linia 3 și Linia 4.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={onToggleExpanded}
          className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <span>{isExpanded ? 'Restrânge' : 'Arată'}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {isExpanded && totalDraws === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
          Nu există extrageri disponibile în intervalul selectat.
        </p>
      )}

      {isExpanded && totalDraws > 0 && (
        <div className="space-y-3.5">
          {/* 1. Antet rândul 1: [2P · 3I]  [1–25:4 · 26–50:1] */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2">
              <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                  Paritate (P · I)
                </h3>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  5 principale · {totalDraws} extrageri
                </span>
              </div>
              <div className="space-y-1">
                {COUNT_COLS.map((p) => {
                  const cnt = dist.piCounts[p];
                  const i = 5 - p;
                  return (
                    <HorizontalBarRow
                      key={p}
                      label={`${p}P · ${i}I`}
                      count={cnt}
                      denominator={totalDraws}
                      barClass="bg-sky-500"
                      labelWidthClass="w-[4.75rem]"
                      isLeader={cnt === maxPI && cnt > 0}
                      isTarget={targetMetrics?.m.p === p}
                      title={`${p} pare și ${i} impare: ${cnt} din ${totalDraws} extrageri (${((cnt / totalDraws) * 100).toFixed(1)}%)`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2">
              <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                  Jumătăți (1–25 · 26–50)
                </h3>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  5 principale · {totalDraws} extrageri
                </span>
              </div>
              <div className="space-y-1">
                {COUNT_COLS.map((low) => {
                  const cnt = dist.halvesLowCounts[low];
                  const high = 5 - low;
                  return (
                    <HorizontalBarRow
                      key={low}
                      label={`1–25:${low} · 26–50:${high}`}
                      count={cnt}
                      denominator={totalDraws}
                      barClass="bg-indigo-500"
                      labelWidthClass="w-[7.25rem] sm:w-[8rem] text-[10.5px] sm:text-xs"
                      isLeader={cnt === maxHalves && cnt > 0}
                      isTarget={targetMetrics?.m.lowCount === low}
                      title={`1–25: ${low}, 26–50: ${high}: ${cnt} din ${totalDraws} extrageri (${((cnt / totalDraws) * 100).toFixed(1)}%)`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Antet rândul 2: [Culori X/4] · [1PP] [2PI] [1IP] [1II] */}
          <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-2.5 sm:p-3.5 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left: Culori X/4 */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                    <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                      Culori distincte (X/4)
                    </h3>
                    <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      {totalDraws} extrageri
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {CULORI_ORDER.map((c) => {
                      const cnt = dist.culoriCounts[c] ?? 0;
                      const barColor =
                        c === 4
                          ? 'bg-red-500'
                          : c === 3
                          ? 'bg-sky-500'
                          : c === 2
                          ? 'bg-amber-400'
                          : 'bg-emerald-500';
                      return (
                        <HorizontalBarRow
                          key={c}
                          label={`Culori ${c}/4`}
                          count={cnt}
                          denominator={totalDraws}
                          barClass={barColor}
                          labelWidthClass="w-[5.25rem]"
                          isLeader={cnt === maxCulori && cnt > 0}
                          isTarget={targetMetrics?.m.culori === c}
                          title={`Culori ${c}/4: ${cnt} din ${totalDraws} extrageri (${((cnt / totalDraws) * 100).toFixed(1)}%)`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/70 dark:border-[#26354f] flex items-center justify-between text-xs font-mono-num text-slate-600 dark:text-slate-300">
                  <span>Cumulat 3/4 + 4/4</span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {optimalColorsCount} ({optimalColorsPct}%)
                  </strong>
                </div>
              </div>

              {/* Right: PP / PI / IP / II (0–5 per draw) */}
              <div className="lg:col-span-7 space-y-2 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                  <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                    Clase PP / PI / IP / II pe extragere (0×–5×)
                  </h3>
                  <span className="text-[10.5px] sm:text-[11px] font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                    % din extrageri
                  </span>
                </div>

                <div className="overflow-x-auto no-scrollbar touch-scroll-x">
                  <div className="grid min-w-[264px] grid-cols-[2.35rem_repeat(6,minmax(0,1fr))] min-[400px]:grid-cols-[2.75rem_repeat(6,minmax(0,1fr))] sm:grid-cols-[3.25rem_repeat(6,minmax(0,1fr))] gap-[3px] min-[400px]:gap-1 sm:gap-1.5 items-center text-center">
                    <div className="text-left text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Clasă
                    </div>
                    {COUNT_COLS.map((k) => (
                      <div
                        key={k}
                        className="text-[10px] sm:text-[11px] font-mono-num font-bold text-slate-500 dark:text-slate-400"
                      >
                        {k}×
                      </div>
                    ))}

                    {CATEGORIES.map((cat) => {
                      const meta = PARITY_META[cat];
                      const rowCounts = dist.categoryCountsPerDraw[cat];
                      const rowMax = Math.max(1, ...rowCounts);
                      const targetCatCount = targetMetrics
                        ? cat === 'PP'
                          ? targetMetrics.m.pp
                          : cat === 'PI'
                          ? targetMetrics.m.pi
                          : cat === 'IP'
                          ? targetMetrics.m.ip
                          : targetMetrics.m.ii
                        : null;

                      return (
                        <React.Fragment key={cat}>
                          <div className="flex items-center gap-1 sm:gap-1.5 text-left font-mono-num text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100">
                            <span
                              className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-[2px] shrink-0 ${meta.dotBgClass}`}
                              aria-hidden="true"
                            />
                            <span>{cat}</span>
                          </div>
                          {COUNT_COLS.map((k) => {
                            const cnt = rowCounts[k];
                            const pct = (cnt / totalDraws) * 100;
                            const isLeader = cnt === rowMax && cnt > 0;
                            const isTarget = targetCatCount === k;
                            const fillPct = (cnt / rowMax) * 100;
                            return (
                              <div
                                key={`${cat}-${k}`}
                                title={`${k}${cat} (${meta.label}): ${cnt} din ${totalDraws} extrageri (${pct.toFixed(1)}%)`}
                                className={`min-w-0 rounded-md sm:rounded-lg px-0.5 sm:px-1 py-1 sm:py-1.5 font-mono-num border transition-colors ${
                                  isTarget
                                    ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40'
                                    : isLeader
                                    ? 'bg-white dark:bg-[#131c2e] border-slate-300 dark:border-slate-500 shadow-2xs'
                                    : cnt > 0
                                    ? 'bg-white/60 dark:bg-[#131c2e]/55 border-slate-200/70 dark:border-[#24324c]'
                                    : 'bg-slate-100/60 dark:bg-[#131c2e]/25 border-transparent opacity-55'
                                }`}
                              >
                                <div
                                  className={`text-[9px] min-[360px]:text-[9.5px] min-[400px]:text-[10.5px] sm:text-xs tracking-[-0.03em] sm:tracking-normal whitespace-nowrap leading-tight ${
                                    isLeader
                                      ? 'font-bold text-slate-900 dark:text-white'
                                      : cnt > 0
                                      ? 'font-semibold text-slate-700 dark:text-slate-200'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {pct.toFixed(1)}%
                                </div>
                                <div className="text-[9px] min-[400px]:text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                                  {cnt}
                                </div>
                                <div className="px-0.5 mt-1">
                                  <div
                                    aria-hidden="true"
                                    className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-[#0b1220] overflow-hidden"
                                  >
                                    <div
                                      className={`h-full rounded-full ${meta.dotBgClass} ${
                                        isLeader ? 'opacity-100' : 'opacity-65'
                                      }`}
                                      style={{ width: `${Math.min(100, fillPct)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom of Row 2: Top exact PP/PI/IP/II combinations */}
            <div className="pt-3 border-t border-slate-200/70 dark:border-[#26354f] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                  Combinații exacte PP · PI · IP · II ({dist.colorTuples.length} întâlnite)
                </h3>
                {dist.colorTuples.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTuples((v) => !v)}
                    className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    {showAllTuples
                      ? 'Doar top 8'
                      : `Arată toate (${dist.colorTuples.length})`}
                  </button>
                )}
              </div>

              <div
                className={`grid grid-cols-1 lg:grid-cols-2 gap-x-5 gap-y-1 ${
                  showAllTuples ? 'max-h-[260px] overflow-y-auto pr-1 thin-scrollbar' : ''
                }`}
              >
                {visibleTuples.map((tuple) => {
                  const pct = (tuple.count / totalDraws) * 100;
                  const barPct =
                    maxTupleCount > 0 ? (tuple.count / maxTupleCount) * 100 : 0;
                  const isLeader = tuple.count === maxTupleCount;
                  const isTarget = targetMetrics?.tupleKey === tuple.key;
                  const activeCats = CATEGORIES.filter(
                    (cat) => tuple.counts[cat] > 0
                  );
                  const textDesc = activeCats
                    .map((cat) => `${tuple.counts[cat]}${cat}`)
                    .join(' · ');

                  return (
                    <div
                      key={tuple.key}
                      title={`${textDesc}: ${tuple.count} din ${totalDraws} extrageri (${pct.toFixed(1)}%)`}
                      className={`flex items-center gap-1.5 sm:gap-2 rounded-md px-1 py-0.5 -mx-1 ${
                        isTarget
                          ? 'bg-emerald-500/12 ring-1 ring-emerald-500/50 dark:bg-emerald-500/15'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-[3px] sm:gap-1 w-[9.25rem] sm:w-[11.25rem] shrink-0 font-mono-num text-[10px] sm:text-[11px] font-semibold">
                        {isTarget && (
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"
                          />
                        )}
                        {activeCats.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-0.5 px-[3px] sm:px-1 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200/80 dark:border-[#26354f] text-slate-700 dark:text-slate-200 leading-none"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-[1px] shrink-0 ${PARITY_META[cat].dotBgClass}`}
                              aria-hidden="true"
                            />
                            <span>
                              {tuple.counts[cat]}
                              {cat}
                            </span>
                          </span>
                        ))}
                      </div>
                      <div className="flex-1 h-2 rounded-full bg-slate-200/80 dark:bg-[#0f172a] overflow-hidden min-w-[20px]">
                        <div
                          className="h-full rounded-full bg-blue-500/80 dark:bg-sky-400/80"
                          style={{ width: `${Math.min(100, barPct)}%` }}
                        />
                      </div>
                      <span
                        className={`w-[4.75rem] sm:w-[5.25rem] shrink-0 font-mono-num text-[11px] sm:text-xs text-right whitespace-nowrap ${
                          isLeader
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {tuple.count} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Divider + Bile principale (5/50)  +  Bile Euro (2/12) */}
          <div className="pt-3.5 border-t border-slate-200/80 dark:border-[#22304a] grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Main 5 balls color share */}
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2">
              <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                  Bile principale (1–50) · Pondere culori
                </h3>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  {dist.totalMainBalls} bile (5/ext.)
                </span>
              </div>
              <div className="space-y-1.5">
                {CATEGORIES.map((cat) => {
                  const meta = PARITY_META[cat];
                  const cnt = dist.mainColorTotals[cat];
                  return (
                    <HorizontalBarRow
                      key={cat}
                      label={
                        <>
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotBgClass}`}
                            aria-hidden="true"
                          />
                          <span>
                            {cat} · {meta.colorName}
                          </span>
                        </>
                      }
                      count={cnt}
                      denominator={dist.totalMainBalls}
                      barClass={meta.dotBgClass}
                      labelWidthClass="w-[7.25rem]"
                      isLeader={cnt === maxMainColor && cnt > 0}
                      title={`${cat} (${meta.label}): ${cnt} din ${dist.totalMainBalls} bile principale (${((cnt / Math.max(1, dist.totalMainBalls)) * 100).toFixed(1)}%)`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Euro 2 balls parity & colors */}
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 flex flex-col justify-between gap-2.5">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                  <h3 className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                    Bile Euro (1–12) · Paritate (P · I) &amp; culori
                  </h3>
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {dist.totalEuroBalls} bile (2/ext.)
                  </span>
                </div>
                <HorizontalBarRow
                  label="1P · 1I (Mixt)"
                  count={dist.euroSplit.p1i1}
                  denominator={totalDraws}
                  barClass="bg-teal-500"
                  labelWidthClass="w-[6.75rem]"
                  isLeader={dist.euroSplit.p1i1 === maxEuroSplit && dist.euroSplit.p1i1 > 0}
                  isTarget={targetMetrics?.euroEvens === 1}
                />
                <HorizontalBarRow
                  label="2P · 0I (Pare)"
                  count={dist.euroSplit.p2}
                  denominator={totalDraws}
                  barClass="bg-blue-500"
                  labelWidthClass="w-[6.75rem]"
                  isLeader={dist.euroSplit.p2 === maxEuroSplit && dist.euroSplit.p2 > 0}
                  isTarget={targetMetrics?.euroEvens === 2}
                />
                <HorizontalBarRow
                  label="0P · 2I (Impare)"
                  count={dist.euroSplit.i2}
                  denominator={totalDraws}
                  barClass="bg-emerald-500"
                  labelWidthClass="w-[6.75rem]"
                  isLeader={dist.euroSplit.i2 === maxEuroSplit && dist.euroSplit.i2 > 0}
                  isTarget={targetMetrics?.euroEvens === 0}
                />
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-[#26354f] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num">
                <span className="text-slate-600 dark:text-slate-300">
                  Culori Euro:{' '}
                  <strong
                    className={
                      targetMetrics?.euroSameColor === false
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-800 dark:text-slate-100'
                    }
                  >
                    2/2 diferite {dist.euroDistinctColors.two} (
                    {((dist.euroDistinctColors.two / totalDraws) * 100).toFixed(1)}%)
                  </strong>
                  {' · '}
                  <strong
                    className={
                      targetMetrics?.euroSameColor === true
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-800 dark:text-slate-100'
                    }
                  >
                    1/2 la fel {dist.euroDistinctColors.one} (
                    {((dist.euroDistinctColors.one / totalDraws) * 100).toFixed(1)}%)
                  </strong>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORIES.map((cat) => {
                    const cnt = dist.euroColorTotals[cat];
                    const pct =
                      dist.totalEuroBalls > 0
                        ? ((cnt / dist.totalEuroBalls) * 100).toFixed(0)
                        : '0';
                    return (
                      <span
                        key={cat}
                        title={`Euro ${cat} (${PARITY_META[cat].label}): ${cnt} bile (${((cnt / Math.max(1, dist.totalEuroBalls)) * 100).toFixed(1)}%)`}
                        className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${PARITY_META[cat].dotBgClass}`}
                          aria-hidden="true"
                        />
                        <span>
                          {cat} {pct}%
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Linia 1: Principale |c1 − c2| (violet)  +  Euro |c1 − c2| (teal) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <h3 className="text-xs font-bold tracking-wide text-violet-700 dark:text-violet-300">
                  Linia 1 · Principale |c1 − c2| (0–9)
                </h3>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  {dist.totalMainBalls} bile (5/ext.)
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center">
                {DIGITS_0_9.map((d) => {
                  const cnt = dist.line1Main[d];
                  const pct =
                    dist.totalMainBalls > 0
                      ? (cnt / dist.totalMainBalls) * 100
                      : 0;
                  const fillPct = maxL1Main > 0 ? (cnt / maxL1Main) * 100 : 0;
                  const isLeader = cnt === maxL1Main && cnt > 0;
                  const isTarget = targetMetrics?.line1MainSet.has(d) ?? false;
                  return (
                    <div
                      key={d}
                      title={`L1 principal = ${d}: ${cnt} apariții (${pct.toFixed(1)}%) · Numere: ${MAIN_L1_NUMBERS[d].join(', ')}`}
                      className={`rounded-lg border p-1.5 flex flex-col items-center gap-1 ${
                        isTarget
                          ? 'border-emerald-500 bg-emerald-500/12 ring-1 ring-emerald-500/40'
                          : isLeader
                          ? 'bg-white dark:bg-[#131c2e] border-violet-400 dark:border-violet-500/70'
                          : 'bg-white/70 dark:bg-[#131c2e]/60 border-slate-200/75 dark:border-[#24324c]'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full inline-flex items-center justify-center font-mono-num text-xs font-bold border bg-violet-100/90 text-violet-900 border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-800">
                        {d}
                      </span>
                      <div className="w-2.5 h-10 rounded-full bg-slate-200/80 dark:bg-[#0b1220] flex items-end overflow-hidden">
                        <div
                          className={`w-full rounded-full bg-violet-500 ${
                            cnt > 0 ? 'min-h-[2px]' : ''
                          }`}
                          style={{ height: `${Math.min(100, fillPct)}%` }}
                        />
                      </div>
                      <span
                        className={`font-mono-num text-[11px] leading-none ${
                          isLeader
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                      <span className="font-mono-num text-[10px] leading-none text-slate-500 dark:text-slate-400">
                        {cnt}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-slate-200/70 dark:border-[#26354f] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono-num text-violet-800 dark:text-violet-200 inline-flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950/60 border border-violet-300/80 dark:border-violet-700/60 font-bold">
                    Σ {dist.l1SumStats.avg.toFixed(1)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    ({dist.l1SumStats.min}–{dist.l1SumStats.max}
                    {targetMetrics ? ` · țintă Σ${targetMetrics.l1Sum}` : ''})
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-1 font-mono-num">
                  {[1, 2, 3, 4, 5].map((u) => {
                    const cnt = dist.l1UniqueCounts[u] ?? 0;
                    const pct = totalDraws > 0 ? (cnt / totalDraws) * 100 : 0;
                    const isTargetU = targetMetrics?.l1Unique === u;
                    return (
                      <span
                        key={u}
                        title={`L1 U${u} (${u} ${u === 1 ? 'valoare unică' : 'valori unice'}): ${cnt} extrageri (${pct.toFixed(1)}%)`}
                        className={`px-1.5 py-0.5 rounded border leading-tight ${
                          isTargetU
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold ring-1 ring-emerald-500/40'
                            : 'border-violet-300/70 dark:border-violet-700/50 bg-white/80 dark:bg-[#131c2e]/70 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <strong className="text-violet-700 dark:text-violet-300">U{u}</strong> {pct.toFixed(0)}%
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <h3 className="text-xs font-bold tracking-wide text-teal-700 dark:text-teal-300">
                  Linia 1 · Euro |c1 − c2| (0–9)
                </h3>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  {dist.totalEuroBalls} bile (2/ext.)
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center">
                {DIGITS_0_9.map((d) => {
                  const cnt = dist.line1Euro[d];
                  const pct =
                    dist.totalEuroBalls > 0
                      ? (cnt / dist.totalEuroBalls) * 100
                      : 0;
                  const fillPct = maxL1Euro > 0 ? (cnt / maxL1Euro) * 100 : 0;
                  const isLeader = cnt === maxL1Euro && cnt > 0;
                  const isTarget = targetMetrics?.line1EuroSet.has(d) ?? false;
                  return (
                    <div
                      key={d}
                      title={`L1 Euro = ${d}: ${cnt} apariții (${pct.toFixed(1)}%) · Euro: ${EURO_L1_NUMBERS[d].join(', ')}`}
                      className={`rounded-lg border p-1.5 flex flex-col items-center gap-1 ${
                        isTarget
                          ? 'border-emerald-500 bg-emerald-500/12 ring-1 ring-emerald-500/40'
                          : isLeader
                          ? 'bg-white dark:bg-[#131c2e] border-teal-400 dark:border-teal-500/70'
                          : 'bg-white/70 dark:bg-[#131c2e]/60 border-slate-200/75 dark:border-[#24324c]'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full inline-flex items-center justify-center font-mono-num text-xs font-bold border bg-teal-100/90 text-teal-900 border-teal-300 dark:bg-[#0c383a] dark:text-teal-300 dark:border-teal-800">
                        {d}
                      </span>
                      <div className="w-2.5 h-10 rounded-full bg-slate-200/80 dark:bg-[#0b1220] flex items-end overflow-hidden">
                        <div
                          className={`w-full rounded-full bg-teal-500 ${
                            cnt > 0 ? 'min-h-[2px]' : ''
                          }`}
                          style={{ height: `${Math.min(100, fillPct)}%` }}
                        />
                      </div>
                      <span
                        className={`font-mono-num text-[11px] leading-none ${
                          isLeader
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                      <span className="font-mono-num text-[10px] leading-none text-slate-500 dark:text-slate-400">
                        {cnt}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Linia 2: Pași principale |nᵢ₊₁ − nᵢ| (blue)  +  Pas Euro |e₂ − e₁| (amber) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <div>
                  <h3 className="text-xs font-bold tracking-wide text-blue-700 dark:text-blue-300">
                    Linia 2 · Pași principale |nᵢ₊₁ − nᵢ|
                  </h3>
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {dist.totalMainSteps} pași (4/ext.) · medie {dist.line2Avg.toFixed(1)} · max {dist.line2MaxObserved}
                  </span>
                </div>
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-[#0f172a] text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setLine2View('buckets')}
                    className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                      line2View === 'buckets'
                        ? 'bg-white dark:bg-[#1b273d] text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Intervale
                  </button>
                  <button
                    type="button"
                    onClick={() => setLine2View('exact')}
                    className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                      line2View === 'exact'
                        ? 'bg-white dark:bg-[#1b273d] text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Valori ({line2ExactValues.length})
                  </button>
                </div>
              </div>

              {line2View === 'buckets' ? (
                <div className="space-y-1.5">
                  {[
                    {
                      label: 'Pas 1–5',
                      val: dist.line2Buckets.b1_5,
                      hasTarget:
                        targetMetrics !== null &&
                        targetMetrics.m.line2.some((v) => v <= 5),
                    },
                    {
                      label: 'Pas 6–10',
                      val: dist.line2Buckets.b6_10,
                      hasTarget:
                        targetMetrics !== null &&
                        targetMetrics.m.line2.some((v) => v >= 6 && v <= 10),
                    },
                    {
                      label: 'Pas 11–15',
                      val: dist.line2Buckets.b11_15,
                      hasTarget:
                        targetMetrics !== null &&
                        targetMetrics.m.line2.some((v) => v >= 11 && v <= 15),
                    },
                    {
                      label: 'Pas 16–25',
                      val: dist.line2Buckets.b16_25,
                      hasTarget:
                        targetMetrics !== null &&
                        targetMetrics.m.line2.some((v) => v >= 16 && v <= 25),
                    },
                    {
                      label: 'Pas 26+',
                      val: dist.line2Buckets.b26p,
                      hasTarget:
                        targetMetrics !== null &&
                        targetMetrics.m.line2.some((v) => v >= 26),
                    },
                  ].map((item) => (
                    <HorizontalBarRow
                      key={item.label}
                      label={item.label}
                      count={item.val}
                      denominator={dist.totalMainSteps}
                      barClass="bg-blue-500"
                      labelWidthClass="w-[5.25rem]"
                      isLeader={item.val === maxL2Bucket && item.val > 0}
                      isTarget={item.hasTarget}
                      title={`${item.label}: ${item.val} din ${dist.totalMainSteps} pași (${((item.val / Math.max(1, dist.totalMainSteps)) * 100).toFixed(1)}%)`}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5 text-center max-h-[210px] overflow-y-auto pr-1 thin-scrollbar">
                  {line2ExactValues.map((v) => {
                    const cnt = dist.line2Exact.get(v) ?? 0;
                    const pct =
                      dist.totalMainSteps > 0
                        ? (cnt / dist.totalMainSteps) * 100
                        : 0;
                    const fillPct = maxL2Exact > 0 ? (cnt / maxL2Exact) * 100 : 0;
                    const isLeader = cnt === maxL2Exact;
                    const isTarget = targetMetrics?.line2Set.has(v) ?? false;
                    return (
                      <div
                        key={v}
                        title={`Pas L2 = ${v}: ${cnt} din ${dist.totalMainSteps} pași (${pct.toFixed(1)}%)`}
                        className={`rounded-lg border p-1 flex flex-col items-center gap-0.5 ${
                          isTarget
                            ? 'border-emerald-500 bg-emerald-500/12 ring-1 ring-emerald-500/40'
                            : isLeader
                            ? 'bg-white dark:bg-[#131c2e] border-blue-400 dark:border-blue-500/70'
                            : 'bg-white/70 dark:bg-[#131c2e]/60 border-slate-200/75 dark:border-[#24324c]'
                        }`}
                      >
                        <span className="w-5 h-5 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold border bg-blue-100/90 text-blue-900 border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-800">
                          {v}
                        </span>
                        <span className="font-mono-num text-[10px] font-semibold text-slate-700 dark:text-slate-200 leading-tight">
                          {pct.toFixed(1)}%
                        </span>
                        <span className="font-mono-num text-[9.5px] text-slate-500 dark:text-slate-400 leading-none">
                          {cnt}
                        </span>
                        <div className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-[#0b1220] overflow-hidden mt-0.5">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: `${Math.min(100, fillPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="pt-2 border-t border-slate-200/70 dark:border-[#26354f] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono-num text-blue-800 dark:text-blue-200 inline-flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 border border-blue-300/80 dark:border-blue-700/60 font-bold">
                    Σ {dist.l2SumStats.avg.toFixed(1)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    (b5−b1: {dist.l2SumStats.min}–{dist.l2SumStats.max}
                    {targetMetrics ? ` · țintă Σ${targetMetrics.l2Sum}` : ''})
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-1 font-mono-num">
                  {[1, 2, 3, 4].map((u) => {
                    const cnt = dist.l2UniqueCounts[u] ?? 0;
                    const pct = totalDraws > 0 ? (cnt / totalDraws) * 100 : 0;
                    const isTargetU = targetMetrics?.l2Unique === u;
                    return (
                      <span
                        key={u}
                        title={`L2 U${u} (${u} ${u === 1 ? 'valoare unică' : 'valori unice'}): ${cnt} extrageri (${pct.toFixed(1)}%)`}
                        className={`px-1.5 py-0.5 rounded border leading-tight ${
                          isTargetU
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold ring-1 ring-emerald-500/40'
                            : 'border-blue-300/70 dark:border-blue-700/50 bg-white/80 dark:bg-[#131c2e]/70 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <strong className="text-blue-700 dark:text-blue-300">U{u}</strong> {pct.toFixed(0)}%
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <div>
                  <h3 className="text-xs font-bold tracking-wide text-amber-700 dark:text-amber-300">
                    Linia 2 · Pas Euro |e₂ − e₁| (1–11)
                  </h3>
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {totalDraws} pași (1/ext.) · medie {dist.line2EuroAvg.toFixed(1)}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 text-center">
                {EURO_STEPS_1_11.map((step) => {
                  const cnt = dist.line2Euro[step];
                  const pct = (cnt / totalDraws) * 100;
                  const fillPct = maxL2Euro > 0 ? (cnt / maxL2Euro) * 100 : 0;
                  const isLeader = cnt === maxL2Euro && cnt > 0;
                  const isTarget = targetMetrics?.euroDiff === step;
                  return (
                    <div
                      key={step}
                      title={`Pas Euro |e₂ − e₁| = ${step}: ${cnt} din ${totalDraws} extrageri (${pct.toFixed(1)}%)`}
                      className={`rounded-lg border p-1.5 flex flex-col items-center gap-0.5 ${
                        isTarget
                          ? 'border-emerald-500 bg-emerald-500/12 ring-1 ring-emerald-500/40'
                          : isLeader
                          ? 'bg-white dark:bg-[#131c2e] border-amber-400 dark:border-amber-500/70'
                          : cnt > 0
                          ? 'bg-white/70 dark:bg-[#131c2e]/60 border-slate-200/75 dark:border-[#24324c]'
                          : 'bg-slate-100/60 dark:bg-[#131c2e]/25 border-transparent opacity-55'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full inline-flex items-center justify-center font-mono-num text-xs font-bold border bg-amber-100/90 text-amber-900 border-amber-400/80 dark:bg-[#3b2608] dark:text-amber-300 dark:border-amber-800">
                        {step}
                      </span>
                      <span
                        className={`font-mono-num text-[11px] leading-tight mt-0.5 ${
                          isLeader
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                      <span className="font-mono-num text-[10px] text-slate-500 dark:text-slate-400 leading-none">
                        {cnt}
                      </span>
                      <div className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-[#0b1220] overflow-hidden mt-0.5">
                        <div
                          className="h-full rounded-full bg-amber-500"
                          style={{ width: `${Math.min(100, fillPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 6. Linia 3: Tranziții marginale |c2 − c1| (orange, own row like card) */}
          <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
              <h3 className="text-xs font-bold tracking-wide text-orange-700 dark:text-orange-300">
                Linia 3 · Tranziții |c2 − c1| (principale)
              </h3>
              <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                {dist.totalMainSteps} tranziții (4/ext.)
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center">
              <div className="lg:col-span-5 space-y-1.5">
                {[
                  {
                    label: '0–2 (Mici)',
                    val: dist.line3Buckets.b0_2,
                    hasTarget:
                      targetMetrics !== null &&
                      targetMetrics.m.line3.some((v) => v <= 2),
                  },
                  {
                    label: '3–5 (Medii)',
                    val: dist.line3Buckets.b3_5,
                    hasTarget:
                      targetMetrics !== null &&
                      targetMetrics.m.line3.some((v) => v >= 3 && v <= 5),
                  },
                  {
                    label: '6–9 (Mari)',
                    val: dist.line3Buckets.b6_9,
                    hasTarget:
                      targetMetrics !== null &&
                      targetMetrics.m.line3.some((v) => v >= 6),
                  },
                ].map((item) => (
                  <HorizontalBarRow
                    key={item.label}
                    label={item.label}
                    count={item.val}
                    denominator={dist.totalMainSteps}
                    barClass="bg-orange-500"
                    labelWidthClass="w-[5.75rem]"
                    isLeader={item.val === maxL3Bucket && item.val > 0}
                    isTarget={item.hasTarget}
                    title={`L3 ${item.label}: ${item.val} din ${dist.totalMainSteps} tranziții (${((item.val / Math.max(1, dist.totalMainSteps)) * 100).toFixed(1)}%)`}
                  />
                ))}
              </div>

              <div className="lg:col-span-7 grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center">
                {DIGITS_0_9.map((d) => {
                  const cnt = dist.line3Exact[d];
                  const pct =
                    dist.totalMainSteps > 0
                      ? (cnt / dist.totalMainSteps) * 100
                      : 0;
                  const fillPct = maxL3Exact > 0 ? (cnt / maxL3Exact) * 100 : 0;
                  const isLeader = cnt === maxL3Exact && cnt > 0;
                  const isTarget = targetMetrics?.line3Set.has(d) ?? false;
                  return (
                    <div
                      key={d}
                      title={`Tranziție L3 = ${d}: ${cnt} din ${dist.totalMainSteps} (${pct.toFixed(1)}%)`}
                      className={`rounded-lg border p-1.5 flex flex-col items-center gap-0.5 ${
                        isTarget
                          ? 'border-emerald-500 bg-emerald-500/12 ring-1 ring-emerald-500/40'
                          : isLeader
                          ? 'bg-white dark:bg-[#131c2e] border-orange-400 dark:border-orange-500/70'
                          : 'bg-white/70 dark:bg-[#131c2e]/60 border-slate-200/75 dark:border-[#24324c]'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full inline-flex items-center justify-center font-mono-num text-xs font-bold border bg-orange-100/90 text-orange-900 border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-800">
                        {d}
                      </span>
                      <span
                        className={`font-mono-num text-[10.5px] leading-tight mt-0.5 ${
                          isLeader
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                      <span className="font-mono-num text-[9.5px] text-slate-500 dark:text-slate-400 leading-none">
                        {cnt}
                      </span>
                      <div className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-[#0b1220] overflow-hidden mt-0.5">
                        <div
                          className="h-full rounded-full bg-orange-500"
                          style={{ width: `${Math.min(100, fillPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200/70 dark:border-[#26354f] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-num text-orange-800 dark:text-orange-200 inline-flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/60 border border-orange-300/80 dark:border-orange-700/60 font-bold">
                  Σ {dist.l3SumStats.avg.toFixed(1)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  ({dist.l3SumStats.min}–{dist.l3SumStats.max}
                  {targetMetrics ? ` · țintă Σ${targetMetrics.l3Sum}` : ''})
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1 font-mono-num">
                {[1, 2, 3, 4].map((u) => {
                  const cnt = dist.l3UniqueCounts[u] ?? 0;
                  const pct = totalDraws > 0 ? (cnt / totalDraws) * 100 : 0;
                  const isTargetU = targetMetrics?.l3Unique === u;
                  return (
                    <span
                      key={u}
                      title={`L3 U${u} (${u} ${u === 1 ? 'valoare unică' : 'valori unice'}): ${cnt} extrageri (${pct.toFixed(1)}%)`}
                      className={`px-1.5 py-0.5 rounded border leading-tight ${
                        isTargetU
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold ring-1 ring-emerald-500/40'
                          : 'border-orange-300/70 dark:border-orange-700/50 bg-white/80 dark:bg-[#131c2e]/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <strong className="text-orange-700 dark:text-orange-300">U{u}</strong> {pct.toFixed(0)}%
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 7. Divider + Linia 4 · Cifre 0–9 (full width bottom like card) */}
          <div className="pt-3.5 border-t border-slate-200/80 dark:border-[#22304a]">
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#1b273d]/75 border border-slate-200/75 dark:border-[#26354f] p-3.5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-[#26354f]">
                <h3 className="text-xs font-bold tracking-wide text-emerald-700 dark:text-emerald-300">
                  Linia 4 · Cifre 0–9 (Prezente / Lipsă)
                </h3>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  5 principale (fără 0 în față) · medie{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {dist.avgDistinctDigits.toFixed(1)}/10
                  </strong>{' '}
                  prezente ·{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {(10 - dist.avgDistinctDigits).toFixed(1)}
                  </strong>{' '}
                  lipsă
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {/* Exact Prezente X/10 · Lipsă Y counts */}
                <div className="lg:col-span-6 space-y-1">
                  {visibleDistinctDigits.map((d) => {
                    const cnt = dist.distinctDigitsExact[d];
                    const missing = 10 - d;
                    return (
                      <HorizontalBarRow
                        key={d}
                        label={`${d}/10 · ${missing} lipsă`}
                        count={cnt}
                        denominator={totalDraws}
                        barClass="bg-emerald-500"
                        labelWidthClass="w-[7rem]"
                        isLeader={cnt === maxDistinct && cnt > 0}
                        isTarget={targetMetrics?.m.distinctDigits === d}
                        title={`Prezente: ${d}/10, Lipsă: ${missing}: ${cnt} din ${totalDraws} extrageri (${((cnt / totalDraws) * 100).toFixed(1)}%)`}
                      />
                    );
                  })}
                </div>

                {/* 0–9 presence % tiles mirroring the 10-box card footer */}
                <div className="lg:col-span-6 space-y-1.5">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Prezență pe cifră 0–9 (% extrageri / apariții totale)
                  </span>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center font-mono-num">
                    {DIGITS_0_9.map((dig) => {
                      const presence = dist.digitDrawPresence[dig];
                      const freq = dist.digitFreq[dig];
                      const pct = (presence / totalDraws) * 100;
                      const fillPct =
                        maxDigitPresence > 0
                          ? (presence / maxDigitPresence) * 100
                          : 0;
                      const isLeader =
                        presence === maxDigitPresence && presence > 0;
                      const isTarget =
                        (targetMetrics?.m.digitCounts[dig] ?? 0) > 0;
                      return (
                        <div
                          key={dig}
                          title={`Cifra ${dig}: prezentă în ${presence}/${totalDraws} extrageri (${pct.toFixed(1)}%) · ${freq} apariții totale`}
                          className={`rounded-lg border py-1.5 px-1 flex flex-col items-center gap-0.5 ${
                            isTarget
                              ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40'
                              : isLeader
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-500/70 dark:text-emerald-200'
                              : 'bg-white/75 border-slate-200/80 text-slate-700 dark:bg-[#131c2e]/70 dark:border-[#24324c] dark:text-slate-200'
                          }`}
                        >
                          <span className="text-xs font-bold leading-none text-emerald-700 dark:text-emerald-300">
                            {dig}
                          </span>
                          <span className="text-[10.5px] font-bold leading-tight mt-0.5">
                            {pct.toFixed(0)}%
                          </span>
                          <span className="text-[9.5px] text-slate-500 dark:text-slate-400 leading-none">
                            {freq}×
                          </span>
                          <div className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-[#0b1220] overflow-hidden mt-0.5">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${Math.min(100, fillPct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
