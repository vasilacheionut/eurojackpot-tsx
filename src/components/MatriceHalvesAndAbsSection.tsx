import React, { useMemo, useState } from 'react';
import type { Draw } from '../types/eurojackpot';
import {
  ABS_GROUPS_50,
  ABS_GROUPS_EURO,
  ABS_VALUES_1_9,
  analyzeNumber,
  getDrawMetrics,
  PARITY_META,
} from '../utils/eurojackpotMath';

interface MatriceHalvesAndAbsSectionProps {
  activeDraws: Draw[];
  scopedDraws: Draw[];
  scopeLabel: string;
  mainFreq: number[];
  mainGap: number[];
  selectedForGen: number[];
  revealTarget: boolean;
  nextTargetDraw?: Draw | null;
  onClickBall: (num: number) => void;
  onFilterByAbsValue?: (va: number) => void;
  onSendAbsToGenerator?: (absValues: number[]) => void;
}

const ALL_50 = Array.from({ length: 50 }, (_, idx) => idx + 1);

function formatGap(gap: number): string {
  if (gap === Infinity) return '0×';
  if (gap === 0) return 'Acum';
  return `−${gap}`;
}

function getGapTextClass(gap: number, fallbackClass: string): string {
  if (gap === 0) return 'font-bold text-emerald-600 dark:text-emerald-400';
  return fallbackClass;
}

function nCr(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  const kk = Math.min(k, n - k);
  for (let i = 1; i <= kk; i++) {
    r = (r * (n - kk + i)) / i;
  }
  return Math.round(r);
}

export const MatriceHalvesAndAbsSection: React.FC<MatriceHalvesAndAbsSectionProps> = ({
  activeDraws,
  scopedDraws,
  scopeLabel,
  mainFreq,
  mainGap,
  selectedForGen,
  revealTarget,
  nextTargetDraw = null,
  onClickBall,
  onFilterByAbsValue,
  onSendAbsToGenerator,
}) => {
  const [splitMode, setSplitMode] = useState<'halves' | 'parity'>('halves');
  const [selectedAbs, setSelectedAbs] = useState<number[]>([]);

  const selectedSet = useMemo(() => new Set(selectedForGen), [selectedForGen]);
  const targetMainSet = useMemo(
    () => (revealTarget && nextTargetDraw ? new Set(nextTargetDraw.mainNumbers) : null),
    [revealTarget, nextTargetDraw]
  );

  const absStats = useMemo(() => {
    const occ = new Array<number>(10).fill(0);
    const drawPres = new Array<number>(10).fill(0);
    const gap = new Array<number>(10).fill(Infinity);
    let sumDistinct = 0;

    for (const d of activeDraws) {
      const m = getDrawMetrics(d);
      sumDistinct += m.distinctAbs;
      for (let v = 1; v <= 9; v++) {
        const cnt = m.absCounts[v] ?? 0;
        occ[v] += cnt;
        if (cnt > 0) drawPres[v]++;
      }
    }

    scopedDraws.forEach((d, idx) => {
      const m = getDrawMetrics(d);
      for (let v = 1; v <= 9; v++) {
        if ((m.absCounts[v] ?? 0) > 0 && gap[v] === Infinity) {
          gap[v] = idx;
        }
      }
    });

    const orderedByOcc = [...ABS_VALUES_1_9].sort((a, b) => occ[b] - occ[a] || a - b);
    const orderedByGap = [...ABS_VALUES_1_9].sort((a, b) => {
      const ga = gap[a] === Infinity ? 1e9 : gap[a];
      const gb = gap[b] === Infinity ? 1e9 : gap[b];
      return gb - ga || a - b;
    });

    return {
      occ,
      drawPres,
      gap,
      maxOcc: Math.max(1, ...occ),
      avgDistinct: activeDraws.length > 0 ? sumDistinct / activeDraws.length : 0,
      leader: orderedByOcc[0],
      mostDue: orderedByGap[0],
    };
  }, [activeDraws, scopedDraws]);

  const toggleAbsSelection = (va: number) => {
    setSelectedAbs((prev) =>
      prev.includes(va) ? prev.filter((x) => x !== va) : [...prev, va].sort((a, b) => a - b)
    );
  };

  const renderBallGrid = (nums: number[]) => (
    <div className="flex flex-wrap gap-2">
      {nums.map((n) => {
        const cat = analyzeNumber(n).category;
        const meta = PARITY_META[cat];
        const count = mainFreq[n] ?? 0;
        const gap = mainGap[n] ?? Infinity;
        const isLatest = gap === 0;
        const isSelected = selectedSet.has(n);
        const isTargetHit = targetMainSet ? targetMainSet.has(n) : false;

        const outlineCls = isSelected
          ? 'outline-[2.5px] outline-solid outline-offset-[1.5px] outline-yellow-500 dark:outline-yellow-400 relative z-10'
          : isTargetHit
            ? 'outline-[2.5px] outline-solid outline-offset-[1.5px] outline-emerald-500 dark:outline-emerald-400 relative z-10'
            : isLatest
              ? 'outline-[2.5px] outline-solid outline-offset-[1.5px] outline-slate-900 dark:outline-white relative z-10'
              : '';

        return (
          <button
            key={n}
            type="button"
            onClick={() => onClickBall(n)}
            title={`${n} (${cat} · ${meta.label}) · ${count}× · ${formatGap(gap)}${
              isSelected ? ' · Marcat' : ''
            }`}
            className={`relative min-w-[44px] px-1.5 py-1 rounded-lg border text-center transition-all cursor-pointer ${
              isSelected
                ? 'border-yellow-500/80 dark:border-yellow-400/80 bg-yellow-50/80 dark:bg-yellow-500/12'
                : isTargetHit
                  ? 'border-emerald-500 bg-emerald-500/15'
                  : 'border-slate-200/80 dark:border-[#24344e] bg-slate-50/75 dark:bg-[#0f1727] hover:border-slate-300 dark:hover:border-[#365078]'
            } ${outlineCls}`}
          >
            <div
              className={`mx-auto w-6 h-6 rounded-full font-mono-num tabular-nums text-[11px] font-bold inline-flex items-center justify-center ${meta.bgClass}`}
            >
              {n}
            </div>
            <div className="mt-0.5 font-mono-num tabular-nums text-[9.5px] leading-tight text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">{count}×</strong>{' '}
              <span className={getGapTextClass(gap, 'text-slate-400 dark:text-slate-500')}>
                {formatGap(gap)}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );

  const lowEven = ALL_50.filter((n) => n <= 25 && n % 2 === 0);
  const lowOdd = ALL_50.filter((n) => n <= 25 && n % 2 !== 0);
  const highEven = ALL_50.filter((n) => n >= 26 && n % 2 === 0);
  const highOdd = ALL_50.filter((n) => n >= 26 && n % 2 !== 0);
  const allEven = ALL_50.filter((n) => n % 2 === 0);
  const allOdd = ALL_50.filter((n) => n % 2 !== 0);

  const totalLowEven = lowEven.reduce((acc, n) => acc + (mainFreq[n] ?? 0), 0);
  const totalLowOdd = lowOdd.reduce((acc, n) => acc + (mainFreq[n] ?? 0), 0);
  const totalHighEven = highEven.reduce((acc, n) => acc + (mainFreq[n] ?? 0), 0);
  const totalHighOdd = highOdd.reduce((acc, n) => acc + (mainFreq[n] ?? 0), 0);

  const currentDraw = scopedDraws[0] ?? null;
  const currentLineStats = useMemo(() => {
    const nums = currentDraw ? [...currentDraw.mainNumbers].sort((a, b) => a - b) : [];
    const l1 = nums.filter((n) => n <= 25 && n % 2 === 0);
    const l2 = nums.filter((n) => n <= 25 && n % 2 !== 0);
    const l3 = nums.filter((n) => n >= 26 && n % 2 === 0);
    const l4 = nums.filter((n) => n >= 26 && n % 2 !== 0);
    return {
      hasDraw: currentDraw !== null,
      date: currentDraw?.date ?? '',
      l1,
      l2,
      l3,
      l4,
      lowTotal: l1.length + l2.length,
      highTotal: l3.length + l4.length,
    };
  }, [currentDraw]);

  const renderLineSummaryRow = (
    label: string,
    poolSize: number,
    matchedNums: number[]
  ) => {
    const count = matchedNums.length;
    const isHit = count > 0;
    const comb = nCr(poolSize, count);
    return (
      <div
        className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
          isHit
            ? 'border-emerald-500/70 bg-emerald-50/70 dark:border-emerald-400/50 dark:bg-emerald-500/10'
            : 'border-slate-200/80 bg-white/75 dark:border-[#22304a] dark:bg-[#0d1423]'
        }`}
      >
        <div className="min-w-0 leading-tight">
          <div className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
            {label}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono-num tabular-nums text-slate-500 dark:text-slate-400">
            <span>
              C({poolSize},{count}) = {comb.toLocaleString('ro-RO')}
            </span>
            {isHit && (
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                · {matchedNums.join(', ')}
              </span>
            )}
          </div>
        </div>
        <span
          className={`min-w-[38px] h-[34px] px-2.5 rounded-lg border font-mono-num tabular-nums text-sm font-bold inline-flex items-center justify-center shrink-0 ${
            isHit
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:border-emerald-400/55 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-[#26354f] dark:bg-[#131c2e] dark:text-slate-400'
          }`}
        >
          {count}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1–25 / 26–50 split into Pare/Impare + Pare/Impare separate */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                1–25 / 26–50 &amp; Pare / Impare
              </h2>
              <span className="text-[13px] font-semibold font-mono-num text-slate-500 dark:text-slate-400">
                · {scopeLabel}
              </span>
            </div>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
              Bilele colorate standard <strong>PP / PI / IP / II</strong>, cu apariții (<strong>×</strong>) și absență reală (<strong>−N</strong>).{' '}
              <span className="inline-flex items-center gap-1 ml-1">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-900 dark:border-white inline-block align-middle" />
                <span>Acum</span>
              </span>
              <span className="inline-flex items-center gap-1 ml-2">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-yellow-500 dark:border-yellow-400 inline-block align-middle" />
                <span>Marcat</span>
              </span>
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f1727] p-0.5 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSplitMode('halves')}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                splitMode === 'halves'
                  ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              1–25 / 26–50 (P/I)
            </button>
            <button
              type="button"
              onClick={() => setSplitMode('parity')}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                splitMode === 'parity'
                  ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Pare / Impare
            </button>
          </div>
        </div>

        {splitMode === 'halves' ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {/* 1-25 */}
            <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101827] p-3 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-num tabular-nums">
                <span className="font-bold text-slate-900 dark:text-white">
                  Jumătatea 1–25 (25 bile)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {totalLowEven}P · {totalLowOdd}I
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  ML1 · Pare ({lowEven.length} bile · {totalLowEven}×)
                </div>
                {renderBallGrid(lowEven)}
              </div>
              <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-[#1e2c45]">
                <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  ML2 · Impare ({lowOdd.length} bile · {totalLowOdd}×)
                </div>
                {renderBallGrid(lowOdd)}
              </div>
            </div>

            {/* 26-50 */}
            <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101827] p-3 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-num tabular-nums">
                <span className="font-bold text-slate-900 dark:text-white">
                  Jumătatea 26–50 (25 bile)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {totalHighEven}P · {totalHighOdd}I
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  ML3 · Pare ({highEven.length} bile · {totalHighEven}×)
                </div>
                {renderBallGrid(highEven)}
              </div>
              <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-[#1e2c45]">
                <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  ML4 · Impare ({highOdd.length} bile · {totalHighOdd}×)
                </div>
                {renderBallGrid(highOdd)}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101827] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-num tabular-nums">
                <span className="font-bold text-sky-700 dark:text-sky-300">
                  Toate bilele Pare (25)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {totalLowEven + totalHighEven}×
                </span>
              </div>
              {renderBallGrid(allEven)}
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101827] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-num tabular-nums">
                <span className="font-bold text-amber-700 dark:text-amber-300">
                  Toate bilele Impare (25)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {totalLowOdd + totalHighOdd}×
                </span>
              </div>
              {renderBallGrid(allOdd)}
            </div>
          </div>
        )}

        {currentLineStats.hasDraw && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101827] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-num tabular-nums">
                <span className="font-bold text-slate-900 dark:text-white">
                  Jumătatea 1–25
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-800 dark:text-slate-200">
                    {currentLineStats.lowTotal}
                  </strong>{' '}
                  din 5
                </span>
              </div>
              {renderLineSummaryRow('ML1 · Pare (1–25)', 12, currentLineStats.l1)}
              {renderLineSummaryRow('ML2 · Impare (1–25)', 13, currentLineStats.l2)}
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101827] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-num tabular-nums">
                <span className="font-bold text-slate-900 dark:text-white">
                  Jumătatea 26–50
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-800 dark:text-slate-200">
                    {currentLineStats.highTotal}
                  </strong>{' '}
                  din 5
                </span>
              </div>
              {renderLineSummaryRow('ML3 · Pare (26–50)', 13, currentLineStats.l3)}
              {renderLineSummaryRow('ML4 · Impare (26–50)', 12, currentLineStats.l4)}
            </div>
          </div>
        )}
      </section>

      {/* Valoare absolută 1–9 (digital root / reducere teosofică) */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-teal-600 text-white font-mono-num text-[11px] font-bold leading-none">
                VA
              </span>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Valoare absolută (1–9)
              </h2>
              <span className="text-[13px] font-semibold font-mono-num text-slate-500 dark:text-slate-400">
                · {scopeLabel}
              </span>
            </div>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
              Reducerea teosofică a fiecărui număr până la o singură cifră (1–9), ex.{' '}
              <span className="font-mono-num font-semibold">1 → 1, 10, 19, 28, 37, 46</span>.{' '}
              <span className="inline-flex items-center gap-1 ml-1">
                <span className="w-2.5 h-2.5 rounded-sm border-2 border-slate-900 dark:border-white inline-block align-middle" />
                <span>Acum</span>
              </span>
              <span className="inline-flex items-center gap-1 ml-2">
                <span className="w-2.5 h-2.5 rounded-sm border-2 border-yellow-500 dark:border-yellow-400 inline-block align-middle" />
                <span>Marcat</span>
              </span>
            </p>
          </div>

          {activeDraws.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]">
              <span className="text-slate-500 dark:text-slate-400">
                Lider:{' '}
                <strong className="font-mono-num text-teal-600 dark:text-teal-400">
                  VA {absStats.leader} ({absStats.occ[absStats.leader]}×)
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Cea mai absentă:{' '}
                <strong
                  className={`font-mono-num ${getGapTextClass(
                    absStats.gap[absStats.mostDue],
                    'text-sky-600 dark:text-sky-400'
                  )}`}
                >
                  VA {absStats.mostDue} ({formatGap(absStats.gap[absStats.mostDue])})
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Medie prezente:{' '}
                <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                  {absStats.avgDistinct.toFixed(1)}/9
                </strong>
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {ABS_VALUES_1_9.map((va) => {
            const group50 = ABS_GROUPS_50[va];
            const groupEuro = ABS_GROUPS_EURO[va];
            const count = absStats.occ[va];
            const presencePct =
              activeDraws.length > 0 ? (absStats.drawPres[va] / activeDraws.length) * 100 : 0;
            const gap = absStats.gap[va];
            const isSel = selectedAbs.includes(va);
            const pctWidth = Math.min(100, (count / absStats.maxOcc) * 100);

            return (
              <div
                key={`abs-card-${va}`}
                className={`rounded-xl border p-3 space-y-2 transition-colors ${
                  isSel
                    ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30 ring-1 ring-teal-500/35'
                    : 'border-slate-200/80 dark:border-[#22304a] bg-slate-50/55 dark:bg-[#101827]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleAbsSelection(va);
                      if (onFilterByAbsValue) onFilterByAbsValue(va);
                    }}
                    title={
                      onFilterByAbsValue
                        ? `Filtrează Extrageri după Valoarea absolută ${va}`
                        : `Selectează Valoarea absolută ${va}`
                    }
                    className="inline-flex items-center gap-2 text-left cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-teal-600 text-white font-mono-num text-sm font-bold inline-flex items-center justify-center group-hover:brightness-110 transition-all">
                      {va}
                    </span>
                    <div className="leading-tight">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Valoare {va}
                      </div>
                      <div className="text-[10.5px] font-mono-num tabular-nums text-slate-500 dark:text-slate-400">
                        {group50.length} bile · Euro:{' '}
                        {groupEuro.length > 0 ? groupEuro.join(', ') : '—'}
                      </div>
                    </div>
                  </button>

                  <div className="text-right font-mono-num tabular-nums leading-tight shrink-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {count}×{' '}
                      <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                        ({presencePct.toFixed(1)}%)
                      </span>
                    </div>
                    <div
                      className={`text-[10px] font-semibold ${getGapTextClass(
                        gap,
                        'text-sky-600 dark:text-sky-400'
                      )}`}
                    >
                      {formatGap(gap)}
                    </div>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-[#1e2c45] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-teal-500/85"
                    style={{ width: `${pctWidth}%` }}
                  />
                </div>

                <div className="flex flex-wrap gap-2 py-0.5">
                  {group50.map((n) => {
                    const cat = analyzeNumber(n).category;
                    const meta = PARITY_META[cat];
                    const nCount = mainFreq[n] ?? 0;
                    const isBallSel = selectedSet.has(n);
                    const isLatestBall = (mainGap[n] ?? Infinity) === 0;
                    const isTargetHit = targetMainSet ? targetMainSet.has(n) : false;

                    const chipOutline = isBallSel
                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-yellow-500 dark:outline-yellow-400 relative z-10'
                      : isTargetHit
                        ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-emerald-500 dark:outline-emerald-400 relative z-10'
                        : isLatestBall
                          ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-slate-900 dark:outline-white relative z-10'
                          : 'hover:brightness-110';

                    return (
                      <button
                        key={`va-${va}-n-${n}`}
                        type="button"
                        onClick={() => onClickBall(n)}
                        title={`${n} (${cat} · VA=${va}) · ${nCount}×${
                          isLatestBall ? ' · Acum' : ''
                        }${isBallSel ? ' · Marcat' : ''}`}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-mono-num tabular-nums text-[10.5px] font-bold transition-all cursor-pointer ${meta.bgClass} ${chipOutline}`}
                      >
                        <span>{n}</span>
                        <span className="text-[9px] opacity-85 font-normal">{nCount}×</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {(selectedAbs.length > 0 || onSendAbsToGenerator) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/75 dark:border-[#22304a] text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              {selectedAbs.length > 0 ? (
                <>
                  Selectate pentru Generator:{' '}
                  <strong className="font-mono-num text-teal-700 dark:text-teal-300">
                    VA {selectedAbs.join(', ')}
                  </strong>
                </>
              ) : (
                'Apasă pe titlul unui grup (1–9) pentru a-l filtra în Extrageri sau selecta.'
              )}
            </span>
            {selectedAbs.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedAbs([])}
                  className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Golește
                </button>
                {onSendAbsToGenerator && (
                  <button
                    type="button"
                    onClick={() => onSendAbsToGenerator(selectedAbs)}
                    className="min-h-[32px] px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold cursor-pointer"
                  >
                    Trimite în Generator
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
