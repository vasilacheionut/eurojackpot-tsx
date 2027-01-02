import React from 'react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
  ParityCategory,
} from '../types/eurojackpot';
import {
  getDrawMetrics,
  getLine3Transition,
  getMarginalStartDigit,
  PARITY_META,
} from '../utils/eurojackpotMath';
import type { DrawLabelInfoPayload } from './DrawLabelInfoModal';

export type CompareMatchTone = boolean | 'prev' | 'curr' | 'both';

export interface DrawCompareMatches {
  main?: CompareMatchTone[];
  euro?: CompareMatchTone[];
  line1?: CompareMatchTone[];
  euroLine1?: CompareMatchTone[];
  line2?: CompareMatchTone[];
  euroLine2?: CompareMatchTone;
  line3?: CompareMatchTone[];
  euroLine3?: CompareMatchTone;
  line4?: CompareMatchTone[];
  abs?: CompareMatchTone[];
  pi?: CompareMatchTone;
  halves?: CompareMatchTone;
  culori?: CompareMatchTone;
  parityCategories?: Partial<Record<ParityCategory, CompareMatchTone>>;
  l1Sum?: CompareMatchTone;
  l2Sum?: CompareMatchTone;
  l3Sum?: CompareMatchTone;
  l1Uniq?: CompareMatchTone;
  l1P?: CompareMatchTone;
  l1I?: CompareMatchTone;
  l2Uniq?: CompareMatchTone;
  l3Uniq?: CompareMatchTone;
  bDigitSum?: CompareMatchTone;
  leftGap?: CompareMatchTone;
  rightGap?: CompareMatchTone;
  marginBalance?: CompareMatchTone;
  l2Min?: CompareMatchTone;
  l2Max?: CompareMatchTone;
  consecutivePairs?: CompareMatchTone;
  ml1?: CompareMatchTone;
  ml2?: CompareMatchTone;
  ml3?: CompareMatchTone;
  ml4?: CompareMatchTone;
}

interface DrawCardProps {
  draw: Draw;
  drawNumber?: number;
  highlightedNumber?: number | null;
  highlightedNumbers?: number[];
  highlightedEuroNumbers?: number[];
  highlightedLine1Diffs?: number[];
  highlightedEuroLine1Diffs?: number[];
  highlightedLine2Diffs?: number[];
  highlightedEuroLine2Diffs?: number[];
  highlightedLine3Diffs?: number[];
  highlightedLine4Digits?: number[];
  highlightedAbsValues?: number[];
  markedNumbers?: number[];
  highlightedMainPositions?: Array<number | null>;
  highlightedEuroPositions?: Array<number | null>;
  highlightedLine1Positions?: Array<number | null>;
  highlightedEuroLine1Positions?: Array<number | null>;
  highlightedLine2Positions?: Array<number | null>;
  highlightedEuroLine2Positions?: Array<number | null>;
  highlightedLine3Positions?: Array<number | null>;
  highlightedPIEvenCounts?: number[];
  highlightedHalvesLowCounts?: number[];
  highlightedCuloriCounts?: number[];
  highlightedParityCategoryCounts?: Partial<Record<ParityCategory, number[]>>;
  highlightedL1Sums?: number[];
  highlightedL2Sums?: number[];
  highlightedL3Sums?: number[];
  highlightedL1Uniques?: number[];
  highlightedL2Uniques?: number[];
  highlightedL3Uniques?: number[];
  highlightedBDigitSums?: number[];
  highlightedAdvancedRules?: AdvancedFilterRules;
  matchedCompare?: DrawCompareMatches;
  onSelectNumber?: (num: number, idx: number) => void;
  onSelectEuroNumber?: (num: number, idx: number) => void;
  onSelectLine1Diff?: (diff: number, idx: number) => void;
  onSelectEuroLine1Diff?: (diff: number, idx: number) => void;
  onSelectLine2Diff?: (diff: number, idx: number) => void;
  onSelectEuroLine2Diff?: (diff: number) => void;
  onSelectLine3Diff?: (diff: number, idx: number) => void;
  onSelectLine4Digit?: (digit: number, drawPresentDigits: number[]) => void;
  onSelectAbsValue?: (val: number, drawPresentValues: number[]) => void;
  onSelectPIEvenCount?: (evenCount: number) => void;
  onSelectHalvesLowCount?: (lowCount: number) => void;
  onSelectCuloriCount?: (culoriCount: number) => void;
  onSelectParityCategoryCount?: (category: ParityCategory, count: number) => void;
  onSelectL1Sum?: (sum: number) => void;
  onSelectL2Sum?: (sum: number) => void;
  onSelectL3Sum?: (sum: number) => void;
  onSelectL1Unique?: (uniq: number) => void;
  onSelectL2Unique?: (uniq: number) => void;
  onSelectL3Unique?: (uniq: number) => void;
  onSelectBDigitSum?: (sum: number) => void;
  onToggleAdvancedExactRule?: (key: AdvancedFilterRuleKey, value: number) => void;
  onLongPressInfo?: (info: DrawLabelInfoPayload) => void;
  isActive?: boolean;
  accentTheme?: 'default' | 'sky' | 'emerald' | 'amber';
  onActivate?: (date: string) => void;
  stickyMainRow?: boolean;
}

function resolveOutlineColor(tone: CompareMatchTone | undefined, isActive: boolean): string {
  if (!tone) return '';
  if (tone === 'both') return 'outline-violet-500 dark:outline-violet-400';
  if (tone === 'prev') return 'outline-yellow-500 dark:outline-yellow-400';
  return isActive
    ? 'outline-emerald-500 dark:outline-emerald-400'
    : 'outline-slate-900 dark:outline-white';
}

const getBallMatchCls = (tone: CompareMatchTone | undefined, isActive: boolean): string => {
  const color = resolveOutlineColor(tone, isActive);
  return color
    ? `outline-[2px] outline-solid outline-offset-[1.5px] sm:outline-[2.5px] sm:outline-offset-[2.5px] ${color} relative z-10`
    : '';
};
const getPillMatchCls = (tone: CompareMatchTone | undefined, isActive: boolean): string => {
  const color = resolveOutlineColor(tone, isActive);
  return color
    ? `outline-[1.5px] outline-solid outline-offset-[1px] sm:outline-2 sm:outline-offset-[2px] ${color} relative z-10`
    : '';
};
const getSumMatchCls = (tone: CompareMatchTone | undefined, isActive: boolean): string => {
  const color = resolveOutlineColor(tone, isActive);
  return color
    ? `outline-[1.5px] outline-solid outline-offset-[1px] sm:outline-2 sm:outline-offset-[1.5px] ${color} relative z-10`
    : '';
};
const getRulerMatchCls = (tone: CompareMatchTone | undefined, isActive: boolean): string => {
  const color = resolveOutlineColor(tone, isActive);
  return color ? `outline-[1.5px] outline-solid outline-offset-[1px] ${color} relative z-10` : '';
};
const getL4MatchCls = (tone: CompareMatchTone | undefined, isActive: boolean): string => {
  const color = resolveOutlineColor(tone, isActive);
  return color ? `outline-[1.5px] outline-solid outline-offset-[1px] ${color} relative z-10` : '';
};

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

export const DrawCard: React.FC<DrawCardProps> = React.memo(({
  draw,
  drawNumber,
  highlightedNumber = null,
  highlightedNumbers,
  highlightedEuroNumbers,
  highlightedLine1Diffs,
  highlightedEuroLine1Diffs,
  highlightedLine2Diffs,
  highlightedEuroLine2Diffs,
  highlightedLine3Diffs,
  highlightedLine4Digits,
  highlightedAbsValues,
  markedNumbers,
  highlightedMainPositions,
  highlightedEuroPositions,
  highlightedLine1Positions,
  highlightedEuroLine1Positions,
  highlightedLine2Positions,
  highlightedEuroLine2Positions,
  highlightedLine3Positions,
  highlightedPIEvenCounts,
  highlightedHalvesLowCounts,
  highlightedCuloriCounts,
  highlightedParityCategoryCounts,
  highlightedL1Sums,
  highlightedL2Sums,
  highlightedL3Sums,
  highlightedL1Uniques,
  highlightedL2Uniques,
  highlightedL3Uniques,
  highlightedBDigitSums,
  highlightedAdvancedRules,
  matchedCompare,
  onSelectNumber,
  onSelectEuroNumber,
  onSelectLine1Diff,
  onSelectEuroLine1Diff,
  onSelectLine2Diff,
  onSelectEuroLine2Diff,
  onSelectLine3Diff,
  onSelectLine4Digit,
  onSelectAbsValue,
  onSelectPIEvenCount,
  onSelectHalvesLowCount,
  onSelectCuloriCount,
  onSelectParityCategoryCount,
  onSelectL1Sum,
  onSelectL2Sum,
  onSelectL3Sum,
  onSelectL1Unique,
  onSelectL2Unique,
  onSelectL3Unique,
  onSelectBDigitSum,
  onToggleAdvancedExactRule,
  onLongPressInfo,
  isActive = false,
  accentTheme = 'default',
  onActivate,
  stickyMainRow = false,
}) => {
  const lpTimerRef = React.useRef<number | null>(null);
  const lpResetRef = React.useRef<number | null>(null);
  const lpStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const lpFiredRef = React.useRef(false);

  const clearLpTimer = () => {
    if (lpTimerRef.current !== null) {
      window.clearTimeout(lpTimerRef.current);
      lpTimerRef.current = null;
    }
    lpStartRef.current = null;
  };

  React.useEffect(() => {
    return () => {
      clearLpTimer();
      if (lpResetRef.current !== null) {
        window.clearTimeout(lpResetRef.current);
        lpResetRef.current = null;
      }
    };
  }, []);

  const makeLongPress = (
    topic: DrawLabelInfoPayload['topic'],
    extra?: { category?: ParityCategory; line?: 'L1' | 'L2' | 'L3' }
  ) => {
    if (!onLongPressInfo) return {};
    return {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (lpResetRef.current !== null) {
          window.clearTimeout(lpResetRef.current);
          lpResetRef.current = null;
        }
        lpFiredRef.current = false;
        clearLpTimer();
        lpStartRef.current = { x: e.clientX, y: e.clientY };
        lpTimerRef.current = window.setTimeout(() => {
          lpTimerRef.current = null;
          lpStartRef.current = null;
          lpFiredRef.current = true;
          onLongPressInfo({
            topic,
            draw,
            drawNumber,
            category: extra?.category,
            line: extra?.line,
          });
          lpResetRef.current = window.setTimeout(() => {
            lpFiredRef.current = false;
            lpResetRef.current = null;
          }, 900);
        }, 500);
      },
      onPointerMove: (e: React.PointerEvent) => {
        const s = lpStartRef.current;
        if (!s) return;
        if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8) {
          clearLpTimer();
        }
      },
      onPointerUp: clearLpTimer,
      onPointerCancel: clearLpTimer,
      onPointerLeave: clearLpTimer,
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
      },
    };
  };

  const isAdvExactActive = (key: AdvancedFilterRuleKey, value: number): boolean => {
    const r = highlightedAdvancedRules?.[key];
    return Boolean(r && r.op === '=' && r.val.trim() === String(value));
  };
  const m = getDrawMetrics(draw);
  const countsMap: Record<ParityCategory, number> = {
    PP: m.pp,
    PI: m.pi,
    IP: m.ip,
    II: m.ii,
  };

  const activeCategories = CATEGORIES.filter((cat) => countsMap[cat] > 0);
  const culoriColorClass =
    m.culori === 1
      ? 'text-emerald-600 dark:text-emerald-400'
      : m.culori === 2
        ? 'text-amber-600 dark:text-amber-400'
        : m.culori === 3
          ? 'text-blue-600 dark:text-blue-400'
          : 'text-red-600 dark:text-red-400';

  const renderMainBall = (num: number, idx: number) => {
    const info = m.mainInfo[idx];
    const meta = PARITY_META[info.category];
    const isHighlighted =
      (highlightedNumbers ? highlightedNumbers.includes(num) : false) ||
      highlightedNumber === num ||
      (highlightedMainPositions ? highlightedMainPositions[idx] === num : false);
    const isMarked =
      markedNumbers && markedNumbers.length > 0 ? markedNumbers.includes(num) : false;
    const matchTone = matchedCompare?.main?.[idx];
    const baseCls = `relative w-[30px] h-[30px] min-[350px]:w-[34px] min-[350px]:h-[34px] sm:w-[38px] sm:h-[38px] md:w-[34px] md:h-[34px] lg:w-[38px] lg:h-[38px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num font-bold text-[13px] min-[350px]:text-[15px] sm:text-base md:text-[15px] lg:text-base leading-none select-none transition-transform duration-150 ${meta.bgClass} ${
      isHighlighted
        ? `ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : isMarked && !matchTone
          ? 'outline-[2.5px] outline-solid outline-offset-[3.5px] outline-yellow-500 dark:outline-yellow-400 relative z-10'
          : matchTone
            ? `${getBallMatchCls(matchTone, false)} scale-105`
            : ''
    }`;
    const markedDot =
      isMarked && matchTone ? (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-yellow-400 border border-slate-900 dark:border-[#131c2e] shadow-2xs pointer-events-none"
        />
      ) : null;

    if (onSelectNumber) {
      return (
        <button
          key={`main-${idx}`}
          type="button"
          onClick={() => onSelectNumber(num, idx)}
          title={`Filtrează după numărul ${num} (${info.category}) · Poz. ${idx + 1}${
            isMarked ? ' · Marcat' : ''
          }`}
          className={`${baseCls} cursor-pointer hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {num}
          {markedDot}
        </button>
      );
    }

    return (
      <span
        key={`main-${idx}`}
        title={isMarked ? `Număr marcat: ${num}` : undefined}
        className={baseCls}
      >
        {num}
        {markedDot}
      </span>
    );
  };

  const renderEuroBall = (num: number, idx: number) => {
    const info = m.euroInfo[idx];
    const meta = PARITY_META[info.category];
    const isHighlighted =
      (highlightedEuroNumbers ? highlightedEuroNumbers.includes(num) : false) ||
      (highlightedEuroPositions ? highlightedEuroPositions[idx] === num : false);
    const matchTone = matchedCompare?.euro?.[idx];
    const baseCls = `w-[30px] h-[30px] min-[350px]:w-[34px] min-[350px]:h-[34px] sm:w-[38px] sm:h-[38px] md:w-[34px] md:h-[34px] lg:w-[38px] lg:h-[38px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num font-bold text-[13px] min-[350px]:text-[15px] sm:text-base md:text-[15px] lg:text-base leading-none select-none transition-transform duration-150 ${meta.bgClass} ${
      isHighlighted
        ? `ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : matchTone
          ? `${getBallMatchCls(matchTone, false)} scale-105`
          : ''
    }`;

    if (onSelectEuroNumber) {
      return (
        <button
          key={`euro-${idx}`}
          type="button"
          onClick={() => onSelectEuroNumber(num, idx)}
          title={`Filtrează după numărul Euro ${num} (${info.category}) · Poz. ${idx + 1}`}
          className={`${baseCls} cursor-pointer hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {num}
        </button>
      );
    }

    return (
      <span key={`euro-${idx}`} className={baseCls}>
        {num}
      </span>
    );
  };

  const renderMainLine1Ball = (info: (typeof m.mainInfo)[number], idx: number) => {
    const isHighlighted =
      (highlightedLine1Diffs ? highlightedLine1Diffs.includes(info.digitDiff) : false) ||
      (highlightedLine1Positions ? highlightedLine1Positions[idx] === info.digitDiff : false);
    const matchTone = matchedCompare?.line1?.[idx];
    const baseCls = `w-[25px] h-[25px] min-[350px]:w-[28px] min-[350px]:h-[28px] sm:w-[30px] sm:h-[30px] md:w-[28px] md:h-[28px] lg:w-[30px] lg:h-[30px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-xs min-[350px]:text-[13px] sm:text-sm md:text-[13px] lg:text-sm leading-none font-bold border select-none transition-transform duration-150 ${
      isHighlighted
        ? `bg-violet-600 text-white border-violet-600 ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:bg-violet-600 dark:text-white dark:border-violet-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : `bg-violet-100/90 text-violet-900 border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-800 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
    }`;
    const title = `Distanță cifre ${draw.mainNumbers[idx]}: |${info.c1} − ${info.c2}| = ${info.digitDiff}`;

    if (onSelectLine1Diff) {
      return (
        <button
          type="button"
          {...makeLongPress('l1')}
          onClick={() => onSelectLine1Diff(info.digitDiff, idx)}
          title={`Filtrează după distanța L1 ${info.digitDiff} · Poz. ${idx + 1} (${draw.mainNumbers[idx]}: |${info.c1} − ${info.c2}|)`}
          className={`${baseCls} cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {info.digitDiff}
        </button>
      );
    }

    return (
      <span {...makeLongPress('l1')} title={title} className={baseCls}>
        {info.digitDiff}
      </span>
    );
  };

  const renderEuroLine1Ball = (info: (typeof m.euroInfo)[number], idx: number) => {
    const isHighlighted =
      (highlightedEuroLine1Diffs
        ? highlightedEuroLine1Diffs.includes(info.digitDiff)
        : false) ||
      (highlightedEuroLine1Positions
        ? highlightedEuroLine1Positions[idx] === info.digitDiff
        : false);
    const matchTone = matchedCompare?.euroLine1?.[idx];
    const baseCls = `w-[25px] h-[25px] min-[350px]:w-[28px] min-[350px]:h-[28px] sm:w-[30px] sm:h-[30px] md:w-[28px] md:h-[28px] lg:w-[30px] lg:h-[30px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-xs min-[350px]:text-[13px] sm:text-sm md:text-[13px] lg:text-sm leading-none font-bold border select-none transition-transform duration-150 ${
      isHighlighted
        ? `bg-teal-600 text-white border-teal-600 ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:bg-teal-600 dark:text-white dark:border-teal-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : `bg-teal-100/90 text-teal-900 border-teal-300 dark:bg-[#0c383a] dark:text-teal-300 dark:border-teal-800 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
    }`;
    const title = `Distanță cifre Euro ${draw.euroNumbers[idx]}: ${info.digitDiff}`;

    if (onSelectEuroLine1Diff) {
      return (
        <button
          type="button"
          {...makeLongPress('l1')}
          onClick={() => onSelectEuroLine1Diff(info.digitDiff, idx)}
          title={`Filtrează după distanța L1 Euro ${info.digitDiff} · Poz. ${idx + 1} (Euro ${draw.euroNumbers[idx]})`}
          className={`${baseCls} cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {info.digitDiff}
        </button>
      );
    }

    return (
      <span {...makeLongPress('l1')} title={title} className={baseCls}>
        {info.digitDiff}
      </span>
    );
  };

  const renderMainLine2Ball = (diff: number, idx: number) => {
    const isHighlighted =
      (highlightedLine2Diffs ? highlightedLine2Diffs.includes(diff) : false) ||
      (highlightedLine2Positions ? highlightedLine2Positions[idx] === diff : false);
    const matchTone = matchedCompare?.line2?.[idx];
    const isConsecutive = diff === 1;
    const baseCls = `w-[25px] h-[25px] min-[350px]:w-[28px] min-[350px]:h-[28px] sm:w-[30px] sm:h-[30px] md:w-[28px] md:h-[28px] lg:w-[30px] lg:h-[30px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-xs min-[350px]:text-[13px] sm:text-sm md:text-[13px] lg:text-sm leading-none font-bold border select-none transition-transform duration-150 ${
      isHighlighted
        ? `bg-blue-600 text-white border-blue-600 ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:bg-blue-600 dark:text-white dark:border-blue-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : isConsecutive
          ? `bg-emerald-100/95 text-emerald-900 border-emerald-400/90 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/55 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
          : `bg-blue-100/90 text-blue-900 border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-800 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
    }`;
    const title = `Distanță alăturată: |${draw.mainNumbers[idx + 1]} − ${draw.mainNumbers[idx]}| = ${diff}${isConsecutive ? ' (bile lipite)' : ''}`;

    if (onSelectLine2Diff) {
      return (
        <button
          type="button"
          {...makeLongPress('l2')}
          onClick={() => onSelectLine2Diff(diff, idx)}
          title={`Filtrează după distanța L2 ${diff} · Poz. ${idx + 1} (|${draw.mainNumbers[idx + 1]} − ${draw.mainNumbers[idx]}|)`}
          className={`${baseCls} cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {diff}
        </button>
      );
    }

    return (
      <span {...makeLongPress('l2')} title={title} className={baseCls}>
        {diff}
      </span>
    );
  };

  const renderEuroLine2Ball = (euroDiff: number) => {
    const isHighlighted =
      (highlightedEuroLine2Diffs
        ? highlightedEuroLine2Diffs.includes(euroDiff)
        : false) ||
      (highlightedEuroLine2Positions
        ? highlightedEuroLine2Positions[0] === euroDiff
        : false);
    const matchTone = matchedCompare?.euroLine2;
    const baseCls = `w-[25px] h-[25px] min-[350px]:w-[28px] min-[350px]:h-[28px] sm:w-[30px] sm:h-[30px] md:w-[28px] md:h-[28px] lg:w-[30px] lg:h-[30px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-xs min-[350px]:text-[13px] sm:text-sm md:text-[13px] lg:text-sm leading-none font-bold border select-none transition-transform duration-150 ${
      isHighlighted
        ? `bg-amber-600 text-white border-amber-700 ring-2 ring-offset-[1.5px] ring-amber-400 ring-offset-white dark:bg-amber-600 dark:text-white dark:border-amber-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : `bg-amber-100/90 text-amber-900 border-amber-400/80 dark:bg-[#3b2608] dark:text-amber-300 dark:border-amber-800 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
    }`;
    const title = `Distanță Euro: |${draw.euroNumbers[1]} − ${draw.euroNumbers[0]}| = ${euroDiff}`;

    if (onSelectEuroLine2Diff) {
      return (
        <button
          type="button"
          {...makeLongPress('l2')}
          onClick={() => onSelectEuroLine2Diff(euroDiff)}
          title={`Filtrează după distanța L2 Euro ${euroDiff} (|${draw.euroNumbers[1]} − ${draw.euroNumbers[0]}|)`}
          className={`${baseCls} cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {euroDiff}
        </button>
      );
    }

    return (
      <span {...makeLongPress('l2')} title={title} className={baseCls}>
        {euroDiff}
      </span>
    );
  };

  const renderMainLine3Ball = (edgeDiff: number, idx: number) => {
    const isHighlighted =
      (highlightedLine3Diffs ? highlightedLine3Diffs.includes(edgeDiff) : false) ||
      (highlightedLine3Positions ? highlightedLine3Positions[idx] === edgeDiff : false);
    const matchTone = matchedCompare?.line3?.[idx];
    const baseCls = `w-[25px] h-[25px] min-[350px]:w-[28px] min-[350px]:h-[28px] sm:w-[30px] sm:h-[30px] md:w-[28px] md:h-[28px] lg:w-[30px] lg:h-[30px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-xs min-[350px]:text-[13px] sm:text-sm md:text-[13px] lg:text-sm leading-none font-bold border select-none transition-transform duration-150 ${
      isHighlighted
        ? `bg-orange-600 text-white border-orange-600 ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:bg-orange-600 dark:text-white dark:border-orange-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
        : `bg-orange-100/90 text-orange-900 border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-800 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
    }`;
    const leftDigit = m.mainInfo[idx].c2;
    const rightDigit = getMarginalStartDigit(draw.mainNumbers[idx + 1]);
    const title = `Tranziție marginală: |${leftDigit} − ${rightDigit}| = ${edgeDiff}`;

    if (onSelectLine3Diff) {
      return (
        <button
          type="button"
          {...makeLongPress('l3')}
          onClick={() => onSelectLine3Diff(edgeDiff, idx)}
          title={`Filtrează după tranziția L3 ${edgeDiff} · Poz. ${idx + 1} (|${leftDigit} − ${rightDigit}|)`}
          className={`${baseCls} cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
        >
          {edgeDiff}
        </button>
      );
    }

    return (
      <span {...makeLongPress('l3')} title={title} className={baseCls}>
        {edgeDiff}
      </span>
    );
  };

  return (
    <article
      onClickCapture={(e) => {
        if (lpFiredRef.current) {
          lpFiredRef.current = false;
          if (lpResetRef.current !== null) {
            window.clearTimeout(lpResetRef.current);
            lpResetRef.current = null;
          }
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (onActivate) onActivate(draw.date);
      }}
      data-draw-date={draw.date}
      data-active-card={isActive ? 'true' : undefined}
      className={`snap-start rounded-2xl border px-2 py-1.5 sm:p-4 md:p-2.5 lg:p-3.5 transition-[background-color,border-color,box-shadow] duration-200 overflow-x-clip ${
        accentTheme === 'sky'
          ? isActive
            ? 'bg-sky-50/75 dark:bg-sky-950/35 border-sky-400 dark:border-sky-300 ring-2 ring-sky-400/50 shadow-[0_0_24px_rgba(14,165,233,0.38)]'
            : 'bg-sky-50/30 dark:bg-sky-950/15 border-sky-500/40 dark:border-sky-500/35 hover:border-sky-500/65 shadow-sm dark:shadow-xs'
          : accentTheme === 'emerald'
            ? isActive
              ? 'bg-emerald-50/65 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-300 ring-2 ring-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.42)]'
              : 'bg-emerald-50/25 dark:bg-emerald-950/15 border-emerald-500/40 dark:border-emerald-500/35 hover:border-emerald-500/65 shadow-sm dark:shadow-xs'
            : accentTheme === 'amber'
              ? isActive
                ? 'bg-amber-50/65 dark:bg-amber-950/30 border-amber-400 dark:border-amber-300 ring-2 ring-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.42)]'
                : 'bg-amber-50/25 dark:bg-amber-950/15 border-amber-400/50 dark:border-amber-500/35 hover:border-amber-400/75 shadow-sm dark:shadow-xs'
              : isActive
                ? 'bg-sky-50/75 dark:bg-[#15243e] border-sky-500 dark:border-sky-400 ring-2 ring-sky-500/30 dark:ring-sky-400/35 shadow-md shadow-sky-500/15 dark:shadow-sky-950/50'
                : 'bg-white dark:bg-[#131c2e] border-slate-200/90 dark:border-[#26354f] shadow-sm dark:shadow-xs'
      }`}
    >
      {/* Line 1: Date · #draw · P/I · Interval halves (single consistent row) */}
      <div className="flex items-center justify-between gap-1 min-[390px]:gap-1.5 md:gap-1 lg:gap-1.5 py-0 sm:py-0.5 whitespace-nowrap">
        <div className="inline-flex items-center gap-1 min-[390px]:gap-1.5 md:gap-1 lg:gap-1.5 min-w-0 shrink-0">
          <span className="font-display font-bold text-[12.5px] min-[390px]:text-[13.5px] sm:text-[15px] md:text-[12.5px] lg:text-[14px] xl:text-[15px] 2xl:text-[14px] text-slate-900 dark:text-slate-100 tabular-nums">
            {draw.date}
          </span>
          {drawNumber !== undefined && (
            <span
              className={`font-mono-num text-[9.5px] min-[390px]:text-[10.5px] 2xl:text-[10px] px-1 py-0.5 rounded-md border leading-none transition-colors ${
                accentTheme === 'sky'
                  ? isActive
                    ? 'bg-sky-500 text-white border-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400 font-bold shadow-2xs'
                    : 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30 font-semibold'
                  : accentTheme === 'emerald'
                    ? isActive
                      ? 'bg-emerald-500 text-white border-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-400 font-bold shadow-2xs'
                      : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 font-semibold'
                    : accentTheme === 'amber'
                      ? isActive
                        ? 'bg-amber-500 text-white border-amber-500 dark:bg-amber-400 dark:text-slate-950 dark:border-amber-400 font-bold shadow-2xs'
                        : 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 font-semibold'
                      : isActive
                        ? 'bg-sky-500 text-white border-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400 font-bold shadow-2xs'
                        : 'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-[#1a253a] dark:text-slate-400 dark:border-[#26354f] font-semibold'
              }`}
            >
              #{drawNumber}
            </span>
          )}
          {markedNumbers &&
            markedNumbers.length > 0 &&
            (() => {
              const markedHits = draw.mainNumbers.filter((n) => markedNumbers.includes(n));
              return (
                <span
                  title={
                    markedHits.length > 0
                      ? `Bile marcate găsite: ${markedHits.join(', ')}`
                      : 'Nicio bilă marcată în această extragere'
                  }
                  className={`font-mono-num text-[9.5px] min-[390px]:text-[10.5px] 2xl:text-[10px] px-1.5 py-0.5 rounded-md border leading-none font-bold inline-flex items-center gap-0.5 shrink-0 ${
                    markedHits.length > 0
                      ? 'bg-yellow-400/20 text-yellow-800 border-yellow-500/70 dark:bg-yellow-400/15 dark:text-yellow-200 dark:border-yellow-400/70'
                      : 'bg-slate-100/70 text-slate-400 border-slate-200/70 dark:bg-[#1a253a]/60 dark:text-slate-500 dark:border-[#26354f]/70'
                  }`}
                >
                  ★ {markedHits.length}/5
                </span>
              );
            })()}
        </div>

        <div className="inline-flex items-center gap-1 min-[390px]:gap-1.5 md:gap-1 lg:gap-1.5 shrink-0 ml-auto">
          {(() => {
            const isPIHighlighted = highlightedPIEvenCounts?.includes(m.p) ?? false;
            const piTone = matchedCompare?.pi;
            const piCls = `font-mono-num text-[11px] min-[390px]:text-xs sm:text-[12px] md:text-[10.5px] lg:text-[12px] font-semibold shrink-0 select-none transition-all ${
              onSelectPIEvenCount || isPIHighlighted || piTone
                ? `px-1 min-[390px]:px-1.5 md:px-1 lg:px-1.5 py-0.5 rounded-md border ${
                    isPIHighlighted
                      ? `bg-sky-600 text-white border-sky-600 ring-2 ring-offset-[1px] ring-amber-500 ring-offset-white dark:bg-sky-600 dark:text-white dark:border-sky-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] ${getPillMatchCls(piTone, true)}`
                      : `bg-slate-100/90 text-slate-700 border-slate-200/90 hover:border-sky-400 dark:bg-[#1a253a]/80 dark:text-slate-200 dark:border-[#26354f] dark:hover:border-sky-500/60 ${getPillMatchCls(piTone, false)}`
                  }`
                : 'text-slate-700 dark:text-slate-300'
            }`;

            if (onSelectPIEvenCount) {
              return (
                <button
                  type="button"
                  {...makeLongPress('pi')}
                  onClick={() => onSelectPIEvenCount(m.p)}
                  aria-pressed={isPIHighlighted}
                  title={`Filtrează după paritate ${m.p}P · ${m.i}I (ține apăsat pentru detalii)`}
                  className={`${piCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
                >
                  {m.p}P · {m.i}I
                </button>
              );
            }

            return (
              <span {...makeLongPress('pi')} className={piCls}>
                {m.p}P · {m.i}I
              </span>
            );
          })()}

          {(() => {
            const isHalvesHighlighted =
              highlightedHalvesLowCounts?.includes(m.lowCount) ?? false;
            const halvesTone = matchedCompare?.halves;
            const halvesCls = `font-mono-num text-[11px] min-[390px]:text-xs sm:text-[12px] md:text-[10.5px] lg:text-[12px] shrink-0 select-none transition-all ${
              onSelectHalvesLowCount || isHalvesHighlighted || halvesTone
                ? `px-1 min-[390px]:px-1.5 md:px-1 lg:px-1.5 py-0.5 rounded-md border ${
                    isHalvesHighlighted
                      ? `bg-indigo-600 text-white border-indigo-600 font-semibold ring-2 ring-offset-[1px] ring-amber-500 ring-offset-white dark:bg-indigo-600 dark:text-white dark:border-indigo-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] ${getPillMatchCls(halvesTone, true)}`
                      : `bg-slate-100/90 text-slate-700 border-slate-200/90 font-medium hover:border-indigo-400 dark:bg-[#1a253a]/80 dark:text-slate-300 dark:border-[#26354f] dark:hover:border-indigo-500/60 ${getPillMatchCls(halvesTone, false)}`
                  }`
                : 'font-medium text-slate-600 dark:text-slate-400'
            }`;

            if (onSelectHalvesLowCount) {
              return (
                <button
                  type="button"
                  {...makeLongPress('halves')}
                  onClick={() => onSelectHalvesLowCount(m.lowCount)}
                  aria-pressed={isHalvesHighlighted}
                  title={`Filtrează după jumătăți 1–25:${m.lowCount} · 26–50:${m.highCount} (ține apăsat pentru detalii)`}
                  className={`${halvesCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
                >
                  1–25:{m.lowCount} · 26–50:{m.highCount}
                </button>
              );
            }

            return (
              <span {...makeLongPress('halves')} className={halvesCls}>
                1–25:{m.lowCount} · 26–50:{m.highCount}
              </span>
            );
          })()}
        </div>
      </div>

      {/* Line 2: Culori X/4 · Parity category counts (single consistent row) */}
      <div className="flex items-center justify-between gap-2 mt-0.5 pt-0.5 pb-1 mb-1 sm:mt-1 sm:pt-1.5 sm:pb-2.5 sm:mb-3 border-b border-slate-200/75 dark:border-[#22304a] text-xs min-[350px]:text-[13px] font-semibold whitespace-nowrap overflow-x-auto">
        <div className="flex items-center gap-2 sm:gap-2.5 px-1.5">
          {(() => {
            const isCuloriHighlighted =
              highlightedCuloriCounts?.includes(m.culori) ?? false;
            const culoriTone = matchedCompare?.culori;
            const culoriCls = `select-none transition-all shrink-0 ${
              onSelectCuloriCount || isCuloriHighlighted || culoriTone
                ? `px-1.5 py-0.5 rounded-md border ${
                    isCuloriHighlighted
                      ? `bg-blue-600 text-white border-blue-600 ${
                          culoriTone
                            ? getPillMatchCls(culoriTone, true)
                            : 'ring-1 ring-offset-[1px] ring-amber-500 ring-offset-white dark:ring-amber-400 dark:ring-offset-[#131c2e]'
                        }`
                      : `${culoriColorClass} bg-slate-100/90 border-slate-200/90 hover:border-blue-400 dark:bg-[#1a253a]/80 dark:border-[#26354f] dark:hover:border-sky-500/60 ${getPillMatchCls(culoriTone, false)}`
                  }`
                : culoriColorClass
            }`;

            if (onSelectCuloriCount) {
              return (
                <button
                  type="button"
                  {...makeLongPress('culori')}
                  onClick={() => onSelectCuloriCount(m.culori)}
                  aria-pressed={isCuloriHighlighted}
                  title={`Filtrează după Culori ${m.culori}/4 (ține apăsat pentru detalii)`}
                  className={`${culoriCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
                >
                  Culori {m.culori}/4
                </button>
              );
            }

            return (
              <span {...makeLongPress('culori')} className={culoriCls}>
                Culori {m.culori}/4
              </span>
            );
          })()}

          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            ·
          </span>

          <span className="flex items-center gap-2 font-mono-num">
            {activeCategories.map((cat) => {
              const countVal = countsMap[cat];
              const isCatHighlighted =
                highlightedParityCategoryCounts?.[cat]?.includes(countVal) ?? false;
              const catTone = matchedCompare?.parityCategories?.[cat];
              const catCls = `inline-flex items-center gap-1 select-none transition-all ${
                onSelectParityCategoryCount || isCatHighlighted || catTone
                  ? `px-1.5 py-0.5 rounded-md border ${
                      isCatHighlighted
                        ? `${PARITY_META[cat].bgClass} border-transparent ${
                            catTone
                              ? getPillMatchCls(catTone, true)
                              : 'ring-1 ring-offset-[1px] ring-amber-500 ring-offset-white dark:ring-amber-400 dark:ring-offset-[#131c2e]'
                          }`
                        : `bg-slate-100/90 text-slate-700 border-slate-200/90 hover:border-slate-300 dark:bg-[#1a253a]/80 dark:text-slate-200 dark:border-[#26354f] dark:hover:border-slate-500 ${getPillMatchCls(catTone, false)}`
                    }`
                  : 'text-slate-700 dark:text-slate-200'
              }`;
              const dotCls = isCatHighlighted
                ? 'bg-white/90'
                : PARITY_META[cat].dotBgClass;

              if (onSelectParityCategoryCount) {
                return (
                  <button
                    key={cat}
                    type="button"
                    {...makeLongPress('category', { category: cat })}
                    onClick={() => onSelectParityCategoryCount(cat, countVal)}
                    aria-pressed={isCatHighlighted}
                    title={`Filtrează după ${countVal}${cat} (${PARITY_META[cat].label})`}
                    className={`${catCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
                  >
                    <span
                      className={`w-2 h-2 rounded-[2px] inline-block shrink-0 ${dotCls}`}
                      aria-hidden="true"
                    />
                    <span>
                      {countVal}
                      {cat}
                    </span>
                  </button>
                );
              }

              return (
                <span
                  key={cat}
                  {...makeLongPress('category', { category: cat })}
                  className={catCls}
                >
                  <span
                    className={`w-2 h-2 rounded-[2px] inline-block shrink-0 ${dotCls}`}
                    aria-hidden="true"
                  />
                  <span>
                    {countVal}
                    {cat}
                  </span>
                </span>
              );
            })}
          </span>
        </div>
      </div>

      {/* Sticky Row B (5 Main Balls + '+' + 2 Euro Balls) on mobile/tablet until next draw card */}
      <div
        className={`grid items-center justify-items-center ${
          stickyMainRow
            ? `landscape-sticky-ball-row sticky top-[137px] md:top-[167px] z-[10] lg:static lg:w-full -mx-2.5 px-2.5 py-1 mb-1 sm:-mx-4 sm:px-4 sm:py-2 sm:mb-1.5 lg:mx-0 lg:px-0 lg:py-0 lg:mb-3 backdrop-blur-md border-b border-slate-200/60 dark:border-[#22304a]/70 lg:border-b-0 ${
                accentTheme === 'sky'
                  ? isActive
                    ? 'bg-sky-50/95 dark:bg-sky-950/90'
                    : 'bg-sky-50/85 dark:bg-[#0f1d2f]/95'
                  : accentTheme === 'emerald'
                    ? isActive
                      ? 'bg-emerald-50/95 dark:bg-emerald-950/90'
                      : 'bg-emerald-50/85 dark:bg-[#101e20]/95'
                    : accentTheme === 'amber'
                      ? isActive
                        ? 'bg-amber-50/95 dark:bg-amber-950/90'
                        : 'bg-amber-50/85 dark:bg-[#1d1c16]/95'
                      : isActive
                        ? 'bg-sky-50/95 dark:bg-[#15243e]/95'
                        : 'bg-white/95 dark:bg-[#131c2e]/95'
              }`
            : 'w-full mb-2 sm:mb-3'
        }`}
        style={{
          gridTemplateColumns:
            '22px minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.42fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr)',
        }}
      >
        <span
          title="Bile extrase (5 principale + 2 Euro)"
          className="justify-self-start w-[21px] h-[20px] rounded-md border border-slate-300/90 bg-slate-100 text-slate-700 dark:border-slate-600/80 dark:bg-[#1b273d] dark:text-slate-200 font-mono-num text-[10.5px] font-bold leading-none inline-flex items-center justify-center select-none"
        >
          B
        </span>
        {draw.mainNumbers.map((num, idx) => (
          <React.Fragment key={`r1-${idx}`}>
            {renderMainBall(num, idx)}
            {idx < 4 && <span />}
          </React.Fragment>
        ))}
        <span className="font-bold text-sm sm:text-base text-slate-500 dark:text-slate-300 select-none">
          +
        </span>
        {renderEuroBall(draw.euroNumbers[0], 0)}
        <span />
        {renderEuroBall(draw.euroNumbers[1], 1)}
      </div>

      {/* 14-Column Centered Analytical Ball Matrix (L1, L2, L3) */}
      <div
        className="grid w-full items-center justify-items-center gap-y-1.5 sm:gap-y-3"
        style={{
          gridTemplateColumns:
            '22px minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr) minmax(0,0.42fr) minmax(0,1fr) minmax(0,0.18fr) minmax(0,1fr)',
        }}
      >
        {/* Row 2: Digit differences |c1 - c2| */}
        <span
          {...makeLongPress('l1')}
          title="Linia 1 — diferența între cifrele fiecărui număr |c1 − c2| (ține apăsat pentru detalii)"
          className="justify-self-start w-[21px] h-[20px] rounded-md bg-violet-600/90 dark:bg-violet-600 text-white font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center select-none"
        >
          L1
        </span>
        {m.mainInfo.map((info, idx) => (
          <React.Fragment key={`r2-${idx}`}>
            {renderMainLine1Ball(info, idx)}
            {idx < 4 && <span />}
          </React.Fragment>
        ))}
        <span />
        {renderEuroLine1Ball(m.euroInfo[0], 0)}
        <span />
        {renderEuroLine1Ball(m.euroInfo[1], 1)}

        {/* Row 3: Adjacent number differences |n_{i+1} - n_i| */}
        <span
          {...makeLongPress('l2')}
          title="Linia 2 — distanțe între bile alăturate |nᵢ₊₁ − nᵢ| (ține apăsat pentru detalii)"
          className="justify-self-start w-[21px] h-[20px] rounded-md bg-blue-600/90 dark:bg-blue-600 text-white font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center select-none"
        >
          L2
        </span>
        {m.line2.map((diff, idx) => (
          <React.Fragment key={`r3-${idx}`}>
            <span />
            {renderMainLine2Ball(diff, idx)}
          </React.Fragment>
        ))}
        <span />
        <span />
        <span />
        {renderEuroLine2Ball(Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0]))}
        <span />

        {/* Row 4: Marginal digit transitions |c2_i - c1_{i+1}| (+ Euro L3 bridge when distinct from L2) */}
        <span
          {...makeLongPress('l3')}
          title="Linia 3 — tranziții între cifre marginale |c2ᵢ − c1ᵢ₊₁| (ține apăsat pentru detalii)"
          className="justify-self-start w-[21px] h-[20px] rounded-md bg-orange-600/90 dark:bg-orange-600 text-white font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center select-none"
        >
          L3
        </span>
        {m.line3.map((edgeDiff, idx) => (
          <React.Fragment key={`r4-${idx}`}>
            <span />
            {renderMainLine3Ball(edgeDiff, idx)}
          </React.Fragment>
        ))}
        <span />
        {(() => {
          const e1 = draw.euroNumbers[0];
          const e2 = draw.euroNumbers[1];
          const hasDistinctEuroL3 = (() => {
            if (e1 === undefined || e2 === undefined) return false;
            return getLine3Transition(e1, e2) !== Math.abs(e2 - e1);
          })();

          if (!hasDistinctEuroL3) {
            return (
              <>
                <span />
                <span />
                <span />
                <span />
              </>
            );
          }

          const euroL2 = Math.abs(e2 - e1);
          const euroL3 = getLine3Transition(e1, e2);
          const leftDigit = m.euroInfo[0].c2;
          const rightDigit = getMarginalStartDigit(e2);
          const isActive = isAdvExactActive('euroL3', euroL3);
          const matchTone = matchedCompare?.euroLine3;
          const cls = `w-[24px] h-[24px] min-[380px]:w-[26px] min-[380px]:h-[26px] sm:w-[30px] sm:h-[30px] md:w-[27px] md:h-[27px] lg:w-[30px] lg:h-[30px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11.5px] min-[380px]:text-xs sm:text-sm md:text-[12.5px] lg:text-sm leading-none font-bold border select-none transition-transform duration-150 ${
            isActive
              ? `bg-orange-600 text-white border-orange-600 ring-2 ring-offset-[1.5px] ring-amber-500 ring-offset-white dark:bg-orange-600 dark:text-white dark:border-orange-500 dark:ring-amber-400 dark:ring-offset-[#131c2e] scale-105 ${getBallMatchCls(matchTone, true)}`
              : `bg-orange-100/90 text-orange-900 border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-800 ${matchTone ? `${getBallMatchCls(matchTone, false)} scale-105` : ''}`
          }`;
          const tip = onToggleAdvancedExactRule
            ? `Filtrează după L3 Euro = ${euroL3} (|${leftDigit} − ${rightDigit}|, diferă de L2 = ${euroL2})`
            : `Punte marginală Euro: |${leftDigit} − ${rightDigit}| = ${euroL3} (diferă de L2 = ${euroL2})`;
          const euroL3Node = onToggleAdvancedExactRule ? (
            <button
              type="button"
              {...makeLongPress('l3')}
              aria-pressed={isActive}
              onClick={() => onToggleAdvancedExactRule('euroL3', euroL3)}
              title={tip}
              className={`${cls} cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
            >
              {euroL3}
            </button>
          ) : (
            <span {...makeLongPress('l3')} title={tip} className={cls}>
              {euroL3}
            </span>
          );

          return (
            <>
              <span />
              <span />
              {euroL3Node}
              <span />
            </>
          );
        })()}
      </div>

      {/* Grouped Line Controls (L1 → L2 → L3) + Draw Summary (B Σ, Σ [absRoot]) */}
      {(() => {
        const l1Sum = m.line1.reduce((acc, v) => acc + v, 0);
        const l2Sum = m.line2.reduce((acc, v) => acc + v, 0);
        const l3Sum = m.line3.reduce((acc, v) => acc + v, 0);
        const l1Uniq = new Set(m.line1).size;
        const l2Uniq = new Set(m.line2).size;
        const l3Uniq = new Set(m.line3).size;

        const l1SumActive = highlightedL1Sums?.includes(l1Sum) ?? false;
        const l1UniqActive = highlightedL1Uniques?.includes(l1Uniq) ?? false;
        const l2UniqActive = highlightedL2Uniques?.includes(l2Uniq) ?? false;
        const l3SumActive = highlightedL3Sums?.includes(l3Sum) ?? false;
        const l3UniqActive = highlightedL3Uniques?.includes(l3Uniq) ?? false;

        const evenVals = m.line1.filter((d) => d % 2 === 0);
        const oddVals = m.line1.filter((d) => d % 2 !== 0);
        const dpActive = isAdvExactActive('l1P', m.l1EvenCount);
        const diActive = isAdvExactActive('l1I', m.l1OddCount);
        const dpTone = matchedCompare?.l1P;
        const diTone = matchedCompare?.l1I;

        const renderDistBall = (
          key: 'l1P' | 'l1I',
          tag: 'dP' | 'dI',
          count: number,
          vals: number[],
          active: boolean,
          tone: CompareMatchTone | undefined,
          descLabel: string,
          inactivePillCls: string,
          inactiveBallCls: string
        ) => {
          const pillCls = `inline-flex items-center gap-1 pl-2 pr-0.5 py-0.5 rounded-full border font-mono-num leading-none select-none transition-all duration-150 shrink-0 ${
            active
              ? `bg-violet-600 text-white border-violet-500 ${tone ? '' : 'ring-2 ring-amber-400'} shadow-xs ${getBallMatchCls(tone, true)}`
              : `${inactivePillCls} ${tone ? getBallMatchCls(tone, false) : ''}`
          }`;
          const ballCls = `w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] rounded-full inline-flex items-center justify-center font-mono-num font-bold text-[11px] sm:text-[12px] leading-none border shrink-0 ${
            active ? 'bg-white/20 text-white border-white/40' : inactiveBallCls
          }`;
          const listText = vals.length > 0 ? vals.join(', ') : 'niciuna';
          const title = onToggleAdvancedExactRule
            ? `Filtrează exact ${tag} = ${count} (distanțe L1 ${descLabel}: ${listText})`
            : `${tag} = ${count} (distanțe L1 ${descLabel}: ${listText})`;

          const content = (
            <>
              <span className="text-[10.5px] sm:text-[11px] font-bold tracking-tight">{tag}</span>
              <span className={ballCls}>{count}</span>
            </>
          );

          if (onToggleAdvancedExactRule) {
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleAdvancedExactRule(key, count)}
                aria-pressed={active}
                title={title}
                className={`${pillCls} cursor-pointer hover:brightness-105 dark:hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400`}
              >
                {content}
              </button>
            );
          }

          return (
            <span key={key} title={title} className={pillCls}>
              {content}
            </span>
          );
        };

        const renderSumUniqBtn = (
          kind: 'sum' | 'unique',
          line: 'L1' | 'L3',
          value: number,
          active: boolean,
          tone: CompareMatchTone | undefined,
          onClick: ((v: number) => void) | undefined,
          activeCls: string,
          inactiveCls: string,
          title: string
        ) => {
          const text = kind === 'sum' ? `Σ${value}` : `U${value}`;
          const baseCls = `min-h-[24px] sm:min-h-[26px] px-1.5 min-[390px]:px-2 rounded-lg border inline-flex items-center justify-center font-mono-num text-[11px] min-[380px]:text-[12px] leading-none font-bold transition-all select-none shrink-0`;
          if (onClick) {
            return (
              <button
                type="button"
                {...makeLongPress(kind, { line })}
                aria-pressed={active}
                title={`${title} (ține apăsat pentru detalii)`}
                onClick={() => onClick(value)}
                className={`${baseCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? `${activeCls} ${tone ? '' : 'ring-2 ring-amber-400'} ${getSumMatchCls(tone, true)}`
                    : `${inactiveCls} ${getSumMatchCls(tone, false)}`
                }`}
              >
                {text}
              </button>
            );
          }
          return (
            <span
              {...makeLongPress(kind, { line })}
              title={`${title} (ține apăsat pentru detalii)`}
              className={`${baseCls} ${inactiveCls}`}
            >
              {text}
            </span>
          );
        };

        const bDigitSumActive = highlightedBDigitSums?.includes(m.bDigitSum) ?? false;
        const bDigitSumTone = matchedCompare?.bDigitSum;
        const bPillCls = `min-h-[24px] sm:min-h-[26px] px-1.5 sm:px-2 gap-1 rounded-lg border inline-flex items-center justify-center font-mono-num text-[11px] sm:text-[12px] leading-none font-bold whitespace-nowrap select-none transition-all duration-150 shrink-0 ${
          bDigitSumActive
            ? `bg-slate-700 text-white border-slate-500 ${bDigitSumTone ? '' : 'ring-2 ring-amber-400'} shadow-xs dark:bg-sky-600 dark:text-white dark:border-sky-400 ${getSumMatchCls(bDigitSumTone, true)}`
            : `bg-slate-100/95 text-slate-800 border-slate-300/90 hover:bg-slate-200/80 dark:bg-[#1b273d] dark:text-slate-100 dark:border-slate-500/60 dark:hover:bg-[#233350] ${getSumMatchCls(bDigitSumTone, false)}`
        }`;
        const bTip = onSelectBDigitSum
          ? `Filtrează după suma cifrelor extragerii B Σ = ${m.bDigitSum} (ține apăsat pentru detalii)`
          : `Suma cifrelor din bilele principale (B): Σ = ${m.bDigitSum} (ține apăsat pentru detalii)`;

        const bSumNode = onSelectBDigitSum ? (
          <button
            type="button"
            {...makeLongPress('bDigitSum')}
            aria-pressed={bDigitSumActive}
            onClick={() => onSelectBDigitSum(m.bDigitSum)}
            title={bTip}
            className={`${bPillCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
          >
            <span className="text-[10px] opacity-75">B</span>
            <span>Σ{m.bDigitSum}</span>
          </button>
        ) : (
          <span {...makeLongPress('bDigitSum')} title={bTip} className={bPillCls}>
            <span className="text-[10px] opacity-75">B</span>
            <span>Σ{m.bDigitSum}</span>
          </span>
        );

        const isRootActive = isAdvExactActive('absRoot', m.absRoot);
        const rootCls = `inline-flex items-center gap-1 pl-1.5 pr-[3px] min-h-[24px] sm:min-h-[26px] rounded-lg border font-mono-num text-[11px] sm:text-[12px] leading-none font-semibold transition-all select-none shadow-2xs shrink-0 ${
          isRootActive
            ? 'bg-teal-600 text-white border-teal-500 ring-2 ring-amber-400 shadow-xs'
            : 'bg-teal-50/95 text-teal-900 border-teal-400/90 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-200 dark:border-teal-500/60 dark:hover:bg-teal-500/25'
        }`;
        const rootBadgeCls = `min-w-[17px] h-[17px] px-1 rounded-[5px] inline-flex items-center justify-center font-bold text-[10.5px] sm:text-[11px] leading-none ${
          isRootActive
            ? 'bg-white/25 text-white'
            : 'bg-teal-500/20 text-teal-900 dark:bg-teal-400/25 dark:text-teal-100'
        }`;
        const rootTip = `Filtrează exact Rădăcina sumei (Răd. Σ) = ${m.absRoot} (din B Σ${m.bDigitSum})`;

        return (
          <>
            {/* Grup L1: [L1] Σ U | dP dI */}
            <div className="mt-1.5 sm:mt-3 flex items-center justify-between gap-1.5 sm:gap-2 px-1.5 py-1 rounded-xl border border-violet-200/80 bg-violet-50/55 dark:border-violet-800/55 dark:bg-[#191a30]/80">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span
                  {...makeLongPress('l1')}
                  title="Linia 1 — sumă (Σ), valori unice (U) și paritatea distanțelor (dP / dI)"
                  className="w-[21px] h-[20px] rounded-md bg-violet-600/90 dark:bg-violet-600 text-white font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center shrink-0 select-none"
                >
                  L1
                </span>
                {renderSumUniqBtn(
                  'sum',
                  'L1',
                  l1Sum,
                  l1SumActive,
                  matchedCompare?.l1Sum,
                  onSelectL1Sum,
                  'bg-violet-600 text-white border-violet-500 shadow-xs',
                  'bg-violet-100 text-violet-900 border-violet-300/90 hover:bg-violet-200/80 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/45 dark:hover:bg-violet-500/35',
                  `Filtrează după Suma L1 = ${l1Sum}`
                )}
                {renderSumUniqBtn(
                  'unique',
                  'L1',
                  l1Uniq,
                  l1UniqActive,
                  matchedCompare?.l1Uniq,
                  onSelectL1Unique,
                  'bg-violet-600 text-white border-violet-500 shadow-xs',
                  'bg-violet-100 text-violet-900 border-violet-300/90 hover:bg-violet-200/80 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/45 dark:hover:bg-violet-500/35',
                  `Filtrează după Unice L1 = ${l1Uniq}`
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span
                  aria-hidden="true"
                  className="w-px h-5 bg-violet-300/80 dark:bg-violet-700/70"
                />
                {renderDistBall(
                  'l1P',
                  'dP',
                  m.l1EvenCount,
                  evenVals,
                  dpActive,
                  dpTone,
                  'pare',
                  'bg-violet-100/75 border-violet-300/90 text-violet-900 dark:bg-[#23243b] dark:border-violet-700/80 dark:text-violet-200',
                  'bg-white text-violet-900 border-violet-300 dark:bg-[#2d2f4d] dark:text-violet-200 dark:border-violet-500/80'
                )}
                {renderDistBall(
                  'l1I',
                  'dI',
                  m.l1OddCount,
                  oddVals,
                  diActive,
                  diTone,
                  'impare',
                  'bg-fuchsia-100/75 border-fuchsia-300/90 text-fuchsia-900 dark:bg-[#2e1b36] dark:border-fuchsia-700/75 dark:text-fuchsia-200',
                  'bg-white text-fuchsia-900 border-fuchsia-300 dark:bg-[#3f2449] dark:text-fuchsia-200 dark:border-fuchsia-500/80'
                )}
              </div>
            </div>

            {/* Grup L2: Compact 1–50 Mini-Ruler with Σ, U, Left/Right Margins & L2 min/max/lipite */}
            {draw.mainNumbers.length === 5 &&
              (() => {
                const sortedMain = [...draw.mainNumbers].sort((a, b) => a - b);
                const leftGap = sortedMain[0] - 1;
                const rightGap = 50 - sortedMain[4];
                const marginBalance = Math.abs(leftGap - rightGap);
                const span = sortedMain[4] - sortedMain[0];
                const gaps = sortedMain.slice(1).map((n, i) => n - sortedMain[i]);
                const l2Min = Math.min(...gaps);
                const l2Max = Math.max(...gaps);
                const consecPairs = gaps.filter((g) => g === 1).length;
                const hasConsecutive = consecPairs > 0;
                const toPct = (v: number) => Math.max(0, Math.min(100, ((v - 1) / 49) * 100));
                const spreadPct = (rawPcts: number[], minGap = 11.5): number[] => {
                  const lo = 4;
                  const hi = 96;
                  const arr = rawPcts.map((p) => Math.max(lo, Math.min(hi, p)));
                  for (let i = 1; i < arr.length; i++) {
                    if (arr[i] - arr[i - 1] < minGap) arr[i] = arr[i - 1] + minGap;
                  }
                  if (arr.length > 0 && arr[arr.length - 1] > hi) {
                    arr[arr.length - 1] = hi;
                    for (let i = arr.length - 2; i >= 0; i--) {
                      if (arr[i + 1] - arr[i] < minGap) arr[i] = arr[i + 1] - minGap;
                    }
                  }
                  if (arr.length > 0 && arr[0] < lo) {
                    arr[0] = lo;
                    for (let i = 1; i < arr.length; i++) {
                      if (arr[i] - arr[i - 1] < minGap) arr[i] = arr[i - 1] + minGap;
                    }
                  }
                  return arr;
                };
                const rawPcts = sortedMain.map((n) => toPct(n));
                const displayPcts = spreadPct(rawPcts, 11.5);
                const spanLeft = toPct(sortedMain[0]);
                const spanWidth = Math.max(0, toPct(sortedMain[4]) - spanLeft);

                const leftActive = isAdvExactActive('leftGap', leftGap);
                const rightActive = isAdvExactActive('rightGap', rightGap);
                const balRule = highlightedAdvancedRules?.marginBalance;
                const balValStr = balRule?.val.trim() ?? '';
                const balNum = balValStr !== '' ? Number(balValStr) : NaN;
                const balanceActive = Boolean(
                  balRule &&
                    Number.isFinite(balNum) &&
                    ((balRule.op === '=' && marginBalance === balNum) ||
                      (balRule.op === '<=' && marginBalance <= balNum) ||
                      (balRule.op === '>=' && marginBalance >= balNum))
                );
                const spanActive =
                  (highlightedL2Sums?.includes(span) ?? false) || isAdvExactActive('l2Sum', span);
                const minActive = isAdvExactActive('l2Min', l2Min);
                const maxActive = isAdvExactActive('l2Max', l2Max);
                const consecActive = isAdvExactActive('consecutivePairs', consecPairs);

                const capBtnCls = (active: boolean, matched?: CompareMatchTone) =>
                  `font-mono-num text-[10.5px] sm:text-[11px] font-semibold shrink-0 tabular-nums px-1 py-0.5 rounded-md border transition-colors self-end ${
                    active
                      ? `bg-sky-600 text-white border-sky-600 ${matched ? '' : 'ring-1 ring-amber-400'} ${getRulerMatchCls(matched, true)}`
                      : `border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:border-slate-300 dark:hover:bg-[#1a253a] dark:hover:border-slate-600 hover:text-slate-800 dark:hover:text-slate-100 ${getRulerMatchCls(matched, false)}`
                  } cursor-pointer`;

                const spanBtnCls = (
                  active: boolean,
                  tone: 'blue' | 'sky' = 'blue',
                  matched?: CompareMatchTone
                ) =>
                  `font-mono-num text-[10px] sm:text-[10.5px] leading-none font-bold tabular-nums px-1.5 py-0.5 rounded-md border transition-colors select-none ${
                    active
                      ? tone === 'sky'
                        ? `bg-sky-600 text-white border-sky-600 ${matched ? '' : 'ring-1 ring-amber-400'} shadow-2xs ${getRulerMatchCls(matched, true)}`
                        : `bg-blue-600 text-white border-blue-600 ${matched ? '' : 'ring-1 ring-amber-400'} shadow-2xs ${getRulerMatchCls(matched, true)}`
                      : tone === 'sky'
                        ? `border-blue-300/60 bg-white/60 text-slate-700 dark:border-blue-600/35 dark:bg-sky-500/10 dark:text-slate-200 hover:bg-sky-500/15 hover:border-sky-400/50 ${getRulerMatchCls(matched, false)}`
                        : `border-blue-300/70 bg-blue-100/80 text-blue-900 dark:border-blue-500/45 dark:bg-blue-500/20 dark:text-blue-200 hover:bg-blue-200/75 dark:hover:bg-blue-500/30 ${getRulerMatchCls(matched, false)}`
                  } cursor-pointer`;

                const statBtnCls = (
                  active: boolean,
                  tone: 'neutral' | 'emerald' = 'neutral',
                  matched?: CompareMatchTone
                ) =>
                  `min-w-[20px] px-1 py-0.5 rounded border text-center leading-none tabular-nums transition-colors cursor-pointer ${
                    active
                      ? tone === 'emerald'
                        ? `bg-emerald-600 text-white border-emerald-600 ${matched ? '' : 'ring-1 ring-amber-400'} font-bold ${getRulerMatchCls(matched, true)}`
                        : `bg-blue-600 text-white border-blue-600 ${matched ? '' : 'ring-1 ring-amber-400'} font-bold ${getRulerMatchCls(matched, true)}`
                      : tone === 'emerald'
                        ? `border-emerald-400/55 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-300 font-bold hover:bg-emerald-500/20 ${getRulerMatchCls(matched, false)}`
                        : `border-blue-300/70 bg-white/85 text-slate-700 dark:border-blue-500/35 dark:bg-[#17284a]/80 dark:text-slate-200 font-bold hover:bg-blue-50 dark:hover:bg-[#1e3561] ${getRulerMatchCls(matched, false)}`
                  }`;

                return (
                  <div className="mt-1.5 sm:mt-2 rounded-xl border border-blue-200/80 dark:border-blue-800/60 bg-blue-50/45 dark:bg-[#101e3b]/65 px-2 sm:px-2.5 py-1 sm:py-2 space-y-0.5 sm:space-y-1.5">
                    {/* Row 1: Panel Identity ([L2] Riglă 1–50) + Σ (Anvergură), U (Unice) & ± (Echilibru) */}
                    <div className="flex items-center justify-between gap-2 leading-none">
                      <span
                        {...makeLongPress('ruler')}
                        className="inline-flex items-center gap-1.5 min-w-0 select-none"
                      >
                        <span
                          {...makeLongPress('l2')}
                          title="Aparține liniei L2 (distanțe, unice și poziție pe rigla 1–50)"
                          className="w-[21px] h-[18px] rounded-md bg-blue-600/90 dark:bg-blue-600 text-white font-mono-num text-[9.5px] font-bold leading-none inline-flex items-center justify-center shrink-0 select-none"
                        >
                          L2
                        </span>
                        <span className="text-[11px] font-semibold text-blue-900/85 dark:text-blue-200/90 whitespace-nowrap truncate">
                          Riglă 1–50
                          <span className="hidden min-[390px]:inline font-normal text-slate-500 dark:text-slate-400">
                            {' '}
                            · B1–B5
                          </span>
                        </span>
                      </span>
                      <div className="inline-flex items-center gap-1.5 shrink-0 leading-none">
                        {onSelectL2Sum ? (
                          <button
                            type="button"
                            {...makeLongPress('sum', { line: 'L2' })}
                            aria-pressed={spanActive}
                            onClick={() => onSelectL2Sum(span)}
                            title={`Filtrează după Suma L2 / Anvergură (ΣL2) = ${span} (${sortedMain[4]} − ${sortedMain[0]})`}
                            className={spanBtnCls(spanActive, 'blue', matchedCompare?.l2Sum)}
                          >
                            Σ{span}
                          </button>
                        ) : (
                          <span
                            {...makeLongPress('sum', { line: 'L2' })}
                            title={`Anvergură (ΣL2): ${sortedMain[4]} − ${sortedMain[0]} = ${span}`}
                            className={`font-mono-num text-[10px] sm:text-[10.5px] leading-none font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                              spanActive
                                ? `bg-blue-600 text-white ${matchedCompare?.l2Sum ? '' : 'ring-1 ring-amber-400'} ${getRulerMatchCls(matchedCompare?.l2Sum, true)}`
                                : `text-blue-700 dark:text-sky-300 ${getRulerMatchCls(matchedCompare?.l2Sum, false)}`
                            }`}
                          >
                            Σ{span}
                          </span>
                        )}
                        {onSelectL2Unique ? (
                          <button
                            type="button"
                            {...makeLongPress('unique', { line: 'L2' })}
                            aria-pressed={l2UniqActive}
                            onClick={() => onSelectL2Unique(l2Uniq)}
                            title={`Filtrează după Unice L2 = ${l2Uniq}`}
                            className={spanBtnCls(l2UniqActive, 'blue', matchedCompare?.l2Uniq)}
                          >
                            U{l2Uniq}
                          </button>
                        ) : (
                          <span
                            {...makeLongPress('unique', { line: 'L2' })}
                            title={`Valori unice L2: ${l2Uniq}`}
                            className={`font-mono-num text-[10px] sm:text-[10.5px] leading-none font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                              l2UniqActive
                                ? `bg-blue-600 text-white ${matchedCompare?.l2Uniq ? '' : 'ring-1 ring-amber-400'} ${getRulerMatchCls(matchedCompare?.l2Uniq, true)}`
                                : `text-blue-700 dark:text-sky-300 ${getRulerMatchCls(matchedCompare?.l2Uniq, false)}`
                            }`}
                          >
                            U{l2Uniq}
                          </span>
                        )}
                        {onToggleAdvancedExactRule ? (
                          <button
                            type="button"
                            aria-pressed={balanceActive}
                            onClick={() =>
                              onToggleAdvancedExactRule('marginBalance', marginBalance)
                            }
                            title={`Filtrează după Echilibru margini = ${marginBalance} (|${leftGap} − ${rightGap}|)`}
                            className={spanBtnCls(
                              balanceActive,
                              'sky',
                              matchedCompare?.marginBalance
                            )}
                          >
                            ±{marginBalance}
                          </button>
                        ) : (
                          <span
                            title={`Echilibru margini: |${leftGap} − ${rightGap}| = ${marginBalance}`}
                            className={`font-mono-num text-[10px] sm:text-[10.5px] leading-none font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                              balanceActive
                                ? `bg-sky-600 text-white ${matchedCompare?.marginBalance ? '' : 'ring-1 ring-amber-400'} ${getRulerMatchCls(matchedCompare?.marginBalance, true)}`
                                : `text-slate-600 dark:text-slate-300 ${getRulerMatchCls(matchedCompare?.marginBalance, false)}`
                            }`}
                          >
                            ±{marginBalance}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Left Margin + Non-overlapping Balls + Ruler Bar + Right Margin */}
                    <div className="flex items-end gap-1.5">
                      {onToggleAdvancedExactRule ? (
                        <button
                          type="button"
                          aria-pressed={leftActive}
                          onClick={() => onToggleAdvancedExactRule('leftGap', leftGap)}
                          title={`Filtrează după Gol stânga = ${leftGap} (${sortedMain[0]} − 1)`}
                          className={`${capBtnCls(leftActive, matchedCompare?.leftGap)} mb-[-1px]`}
                        >
                          ← {leftGap}
                        </button>
                      ) : (
                        <span
                          title={`Gol stânga: ${sortedMain[0]} − 1 = ${leftGap}`}
                          className="font-mono-num text-[10.5px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 tabular-nums self-end pb-0.5"
                        >
                          ← {leftGap}
                        </span>
                      )}
                      <div className="flex-1 min-w-0">
                        {/* Spread non-overlapping mini-balls */}
                        <div className="relative h-[19px]">
                          {sortedMain.map((n, idx) => {
                            const origIdx = draw.mainNumbers.indexOf(n);
                            const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
                            const meta = PARITY_META[info.category];
                            const prevGap = idx > 0 ? gaps[idx - 1] : null;
                            const nextGap = idx < 4 ? gaps[idx] : null;
                            const tip = [
                              `Bila ${n} (${info.category})`,
                              prevGap !== null ? `pas ← ${prevGap}` : `gol stânga ${leftGap}`,
                              nextGap !== null ? `pas → ${nextGap}` : `gol dreapta ${rightGap}`,
                            ].join(' · ');
                            const ballCls = `absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] rounded-full ${meta.bgClass} font-mono-num tabular-nums text-[8.5px] sm:text-[9px] font-bold leading-none inline-flex items-center justify-center shadow-2xs ring-[1px] ring-white/80 dark:ring-[#101e3b]`;
                            return onSelectNumber && origIdx >= 0 ? (
                              <button
                                key={`mini-ball-${n}-${idx}`}
                                type="button"
                                onClick={() => onSelectNumber(n, origIdx)}
                                title={tip}
                                className={`${ballCls} cursor-pointer hover:scale-110 hover:z-20 transition-transform`}
                                style={{ left: `${displayPcts[idx]}%`, zIndex: idx + 3 }}
                              >
                                {n}
                              </button>
                            ) : (
                              <span
                                key={`mini-ball-${n}-${idx}`}
                                title={tip}
                                className={ballCls}
                                style={{ left: `${displayPcts[idx]}%`, zIndex: idx + 3 }}
                              >
                                {n}
                              </span>
                            );
                          })}
                        </div>
                        {/* Thin SVG connectors to exact ruler ticks */}
                        <svg
                          viewBox="0 0 100 10"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className="w-full h-2 overflow-visible text-slate-400/75 dark:text-slate-400/55 block"
                        >
                          {displayPcts.map((dp, idx) => (
                            <line
                              key={`mini-conn-${idx}`}
                              x1={dp}
                              y1={0}
                              x2={rawPcts[idx]}
                              y2={10}
                              stroke="currentColor"
                              strokeWidth="0.7"
                              vectorEffect="non-scaling-stroke"
                            />
                          ))}
                        </svg>
                        {/* Exact 1–50 ruler track with tiny dots at true positions */}
                        <div className="relative h-2.5 flex items-center min-w-0">
                          <span
                            aria-hidden="true"
                            title="Jumătate: 1–25 | 26–50"
                            style={{ left: 'calc(50% - 1px)' }}
                            className="pointer-events-none absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] dark:shadow-[0_0_0_1px_rgba(16,30,59,0.95)] z-[2]"
                          />
                          <div className="relative w-full h-1.5 rounded-full bg-slate-300/95 ring-1 ring-inset ring-slate-400/55 dark:bg-slate-600/80 dark:ring-slate-500/45 overflow-hidden z-[1]">
                            <div
                              className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85 rounded-full"
                              style={{ left: `${spanLeft}%`, width: `${spanWidth}%` }}
                            />
                          </div>
                          {sortedMain.map((n, idx) => {
                            const origIdx = draw.mainNumbers.indexOf(n);
                            const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
                            const meta = PARITY_META[info.category];
                            return (
                              <span
                                key={`mini-dot-${n}-${idx}`}
                                aria-hidden="true"
                                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[5px] h-[5px] rounded-full ${meta.dotBgClass} ring-[1px] ring-white dark:ring-[#101e3b]`}
                                style={{ left: `${rawPcts[idx]}%`, zIndex: idx + 3 }}
                              />
                            );
                          })}
                        </div>
                      </div>
                      {onToggleAdvancedExactRule ? (
                        <button
                          type="button"
                          aria-pressed={rightActive}
                          onClick={() => onToggleAdvancedExactRule('rightGap', rightGap)}
                          title={`Filtrează după Gol dreapta = ${rightGap} (50 − ${sortedMain[4]})`}
                          className={`${capBtnCls(rightActive, matchedCompare?.rightGap)} mb-[-1px]`}
                        >
                          {rightGap} →
                        </button>
                      ) : (
                        <span
                          title={`Gol dreapta: 50 − ${sortedMain[4]} = ${rightGap}`}
                          className="font-mono-num text-[10.5px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 tabular-nums self-end pb-0.5"
                        >
                          {rightGap} →
                        </span>
                      )}
                    </div>

                    {/* Row 3: Scale Bounds (mini-balls 1 & 50) + Clickable L2 min / max / lipite */}
                    <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-num text-slate-500 dark:text-slate-400 leading-none">
                      <span
                        title="Capătul minim al intervalului 1–50"
                        className="w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] rounded-full border border-slate-300/90 dark:border-slate-600/80 bg-white/85 dark:bg-[#131c2e]/85 text-[9.5px] font-bold text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 tabular-nums select-none shadow-2xs"
                      >
                        1
                      </span>
                      <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
                        <span>min</span>
                        {onToggleAdvancedExactRule ? (
                          <button
                            type="button"
                            aria-pressed={minActive}
                            onClick={() => onToggleAdvancedExactRule('l2Min', l2Min)}
                            title={`Filtrează după Pas min L2 = ${l2Min}`}
                            className={statBtnCls(minActive, 'neutral', matchedCompare?.l2Min)}
                          >
                            {l2Min}
                          </button>
                        ) : (
                          <strong className="text-slate-700 dark:text-slate-200">{l2Min}</strong>
                        )}
                        <span>· max</span>
                        {onToggleAdvancedExactRule ? (
                          <button
                            type="button"
                            aria-pressed={maxActive}
                            onClick={() => onToggleAdvancedExactRule('l2Max', l2Max)}
                            title={`Filtrează după Gol max L2 = ${l2Max}`}
                            className={statBtnCls(maxActive, 'neutral', matchedCompare?.l2Max)}
                          >
                            {l2Max}
                          </button>
                        ) : (
                          <strong className="text-slate-700 dark:text-slate-200">{l2Max}</strong>
                        )}
                        <span>·</span>
                        <span
                          className={
                            hasConsecutive
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : undefined
                          }
                        >
                          lipite
                        </span>
                        {onToggleAdvancedExactRule ? (
                          <button
                            type="button"
                            aria-pressed={consecActive}
                            onClick={() =>
                              onToggleAdvancedExactRule('consecutivePairs', consecPairs)
                            }
                            title={
                              hasConsecutive
                                ? `Filtrează după Bile lipite = ${consecPairs}`
                                : 'Filtrează după extrageri fără bile lipite (0)'
                            }
                            className={statBtnCls(
                              consecActive,
                              hasConsecutive ? 'emerald' : 'neutral',
                              matchedCompare?.consecutivePairs
                            )}
                          >
                            {consecPairs}
                          </button>
                        ) : (
                          <strong
                            className={
                              hasConsecutive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-700 dark:text-slate-200'
                            }
                          >
                            {consecPairs}
                          </strong>
                        )}
                      </span>
                      <span
                        title="Capătul maxim al intervalului 1–50"
                        className="w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] rounded-full border border-slate-300/90 dark:border-slate-600/80 bg-white/85 dark:bg-[#131c2e]/85 text-[9.5px] font-bold text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 tabular-nums select-none shadow-2xs"
                      >
                        50
                      </span>
                    </div>
                  </div>
                );
              })()}

            {/* Grup L3: [L3] Σ U | B Σ Σ[absRoot] */}
            <div className="mt-1.5 sm:mt-2 flex items-center justify-between gap-1.5 sm:gap-2 px-1.5 py-1 rounded-xl border border-orange-200/85 bg-orange-50/55 dark:border-orange-800/55 dark:bg-[#2a180d]/70">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span
                  {...makeLongPress('l3')}
                  title="Linia 3 — sumă (Σ) și valori unice (U) ale punților dintre numere"
                  className="w-[21px] h-[20px] rounded-md bg-orange-600/90 dark:bg-orange-600 text-white font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center shrink-0 select-none"
                >
                  L3
                </span>
                {renderSumUniqBtn(
                  'sum',
                  'L3',
                  l3Sum,
                  l3SumActive,
                  matchedCompare?.l3Sum,
                  onSelectL3Sum,
                  'bg-orange-600 text-white border-orange-500 shadow-xs',
                  'bg-orange-100 text-orange-900 border-orange-300/90 hover:bg-orange-200/80 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/45 dark:hover:bg-orange-500/35',
                  `Filtrează după Suma L3 = ${l3Sum}`
                )}
                {renderSumUniqBtn(
                  'unique',
                  'L3',
                  l3Uniq,
                  l3UniqActive,
                  matchedCompare?.l3Uniq,
                  onSelectL3Unique,
                  'bg-orange-600 text-white border-orange-500 shadow-xs',
                  'bg-orange-100 text-orange-900 border-orange-300/90 hover:bg-orange-200/80 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/45 dark:hover:bg-orange-500/35',
                  `Filtrează după Unice L3 = ${l3Uniq}`
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span
                  aria-hidden="true"
                  className="w-px h-5 bg-orange-300/80 dark:bg-orange-700/70"
                />
                {bSumNode}
                {onToggleAdvancedExactRule ? (
                  <button
                    type="button"
                    onClick={() => onToggleAdvancedExactRule('absRoot', m.absRoot)}
                    aria-pressed={isRootActive}
                    title={rootTip}
                    className={`${rootCls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400`}
                  >
                    <span>Σ</span>
                    <span className={rootBadgeCls}>{m.absRoot}</span>
                  </button>
                ) : (
                  <span title={rootTip} className={rootCls}>
                    <span>Σ</span>
                    <span className={rootBadgeCls}>{m.absRoot}</span>
                  </span>
                )}
              </div>
            </div>
          </>
        );
      })()}

      {/* Line 4: Singular Digits 0–9 Spectrum (5 main numbers only, no leading zero) */}
      <div className="mt-1.5 pt-1 sm:mt-3 sm:pt-2.5 border-t border-slate-200/75 dark:border-[#22304a] space-y-0.5 sm:space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] min-[380px]:text-[12.5px] sm:text-[13px] text-slate-600 dark:text-slate-400">
          <span
            {...makeLongPress('l4')}
            className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap select-none"
          >
            <span
              title="Linia 4 — frecvența cifrelor 0–9 în cele 5 numere principale (ține apăsat pentru detalii)"
              className="w-[21px] h-[20px] rounded-md bg-emerald-600/90 dark:bg-emerald-600 text-white font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center select-none shrink-0"
            >
              L4
            </span>
            <span>Cifre 0–9</span>
          </span>
          <span className="font-mono-num whitespace-nowrap inline-flex items-center gap-1.5">
            <span>
              Prezente: <strong className="text-slate-900 dark:text-slate-200">{m.distinctDigits}/10</strong>
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            {(() => {
              const missingL4 = 10 - m.distinctDigits;
              const isMissingL4Active = isAdvExactActive('distinctDigits', m.distinctDigits);
              const cls = `inline-flex items-center gap-1 pl-1.5 pr-[3px] min-h-[22px] rounded-md border leading-none font-semibold transition-all select-none shadow-2xs ${
                isMissingL4Active
                  ? 'bg-emerald-600 text-white border-emerald-500 ring-2 ring-amber-400 shadow-xs'
                  : 'bg-emerald-50/95 text-emerald-900 border-emerald-400/90 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-500/60 dark:hover:bg-emerald-500/25'
              }`;
              const badgeCls = `min-w-[16px] h-[16px] px-1 rounded-[4px] inline-flex items-center justify-center font-bold text-[10.5px] leading-none ${
                isMissingL4Active
                  ? 'bg-white/25 text-white'
                  : 'bg-emerald-500/20 text-emerald-900 dark:bg-emerald-400/25 dark:text-emerald-100'
              }`;
              const tip = `Filtrează exact Lipsă: ${missingL4} (Prezente: ${m.distinctDigits}/10 cifre L4)`;
              return onToggleAdvancedExactRule ? (
                <button
                  type="button"
                  onClick={() => onToggleAdvancedExactRule('distinctDigits', m.distinctDigits)}
                  aria-pressed={isMissingL4Active}
                  title={tip}
                  className={`${cls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400`}
                >
                  <span>Lipsă</span>
                  <span className={badgeCls}>{missingL4}</span>
                </button>
              ) : (
                <span title={tip} className={cls}>
                  <span>Lipsă</span>
                  <span className={badgeCls}>{missingL4}</span>
                </span>
              );
            })()}
          </span>
        </div>

        <div className="grid grid-cols-10 gap-1 text-center">
          {(() => {
            const drawPresentDigits = m.digitCounts
              .map((cnt, d) => (cnt > 0 ? d : -1))
              .filter((d) => d >= 0);

            return m.digitCounts.map((count, digit) => {
              const isPresent = count > 0;
              const isHighlighted = highlightedLine4Digits
                ? highlightedLine4Digits.includes(digit)
                : false;
              const matchTone = matchedCompare?.line4?.[digit];
              const tileCls = `rounded-lg py-0.5 sm:py-1 font-mono-num select-none transition-all ${
                isHighlighted
                  ? matchTone
                    ? `bg-emerald-600 text-white border border-emerald-600 ring-[1.5px] ring-amber-400 dark:border-emerald-500 dark:ring-amber-400 ${getL4MatchCls(matchTone, true)}`
                    : 'bg-emerald-600 text-white border border-emerald-600 ring-2 ring-offset-[1px] ring-amber-500 ring-offset-white dark:border-emerald-500 dark:ring-amber-400 dark:ring-offset-[#131c2e]'
                  : isPresent
                    ? `bg-emerald-50 border border-emerald-300 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-500/35 dark:text-emerald-300 ${getL4MatchCls(matchTone, false)}`
                    : `bg-slate-100 border border-slate-200/90 text-slate-500 dark:bg-[#1a253a]/80 dark:border-[#24324c] dark:text-slate-500 ${getL4MatchCls(matchTone, false)}`
              }`;
              const title = onSelectLine4Digit
                ? isPresent
                  ? `Filtrează după cifra L4 ${digit} (${count} ${count === 1 ? 'apariție' : 'apariții'})`
                  : `Filtrează după cifra L4 ${digit} (lipsește din această extragere)`
                : isPresent
                  ? `Cifra ${digit}: ${count} ${count === 1 ? 'apariție' : 'apariții'} în cele 5 numere principale`
                  : `Cifra ${digit}: lipsește (0 apariții)`;
              const content = (
                <>
                  <div className="text-[11px] sm:text-xs leading-none font-semibold opacity-90">
                    {digit}
                  </div>
                  <div
                    className={`text-[12px] sm:text-[13px] leading-tight mt-0 sm:mt-0.5 ${
                      isPresent || isHighlighted ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {count}
                  </div>
                </>
              );

              if (onSelectLine4Digit) {
                return (
                  <button
                    key={`d4-${digit}`}
                    type="button"
                    {...makeLongPress('l4')}
                    onClick={() => onSelectLine4Digit(digit, drawPresentDigits)}
                    aria-pressed={isHighlighted}
                    title={title}
                    className={`${tileCls} cursor-pointer hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div
                  key={`d4-${digit}`}
                  {...makeLongPress('l4')}
                  title={title}
                  className={tileCls}
                >
                  {content}
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* Valoare absolută (1–9 digital root / reducere teosofică) */}
      <div className="mt-1.5 pt-1 sm:mt-2.5 sm:pt-2 border-t border-slate-200/75 dark:border-[#22304a] space-y-0.5 sm:space-y-1.5">
        <div className="flex items-center justify-between gap-x-2 text-[10.5px] min-[380px]:text-[11px] sm:text-[12.5px] text-slate-600 dark:text-slate-400 min-w-0">
          <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap select-none min-w-0 overflow-hidden">
            <span
              title="Valoare absolută (1–9) — reducerea teosofică a fiecărui număr (ex: 1, 10, 19, 28, 37, 46 → 1)"
              className="w-[21px] h-[18px] sm:h-[20px] rounded-md bg-teal-600/90 dark:bg-teal-600 text-white font-mono-num text-[9.5px] font-bold leading-none inline-flex items-center justify-center select-none shrink-0"
            >
              VA
            </span>
            <span className="lg:hidden">VA 1–9</span>
            <span className="hidden lg:inline truncate">Valoare absolută 1–9</span>
            <span className="hidden xl:inline font-mono-num text-[11px] text-teal-700 dark:text-teal-300 font-semibold truncate">
              {m.absValues.join('·')}
              {m.euroAbsValues.length > 0 ? ` + ${m.euroAbsValues.join('·')}` : ''}
            </span>
          </span>
          <span className="font-mono-num whitespace-nowrap shrink-0 inline-flex items-center gap-1.5">
            <span>
              Prezente: <strong className="text-slate-900 dark:text-slate-200">{m.distinctAbs}/9</strong>
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            {(() => {
              const missingAbs = 9 - m.distinctAbs;
              const isMissingAbsActive = isAdvExactActive('distinctAbs', m.distinctAbs);
              const cls = `inline-flex items-center gap-1 pl-1.5 pr-[3px] min-h-[22px] rounded-md border leading-none font-semibold transition-all select-none shadow-2xs ${
                isMissingAbsActive
                  ? 'bg-teal-600 text-white border-teal-500 ring-2 ring-amber-400 shadow-xs'
                  : 'bg-teal-50/95 text-teal-900 border-teal-400/90 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-200 dark:border-teal-500/60 dark:hover:bg-teal-500/25'
              }`;
              const badgeCls = `min-w-[16px] h-[16px] px-1 rounded-[4px] inline-flex items-center justify-center font-bold text-[10.5px] leading-none ${
                isMissingAbsActive
                  ? 'bg-white/25 text-white'
                  : 'bg-teal-500/20 text-teal-900 dark:bg-teal-400/25 dark:text-teal-100'
              }`;
              const tip = `Filtrează exact Lipsă: ${missingAbs} (Prezente: ${m.distinctAbs}/9 valori VA 1–9)`;
              return onToggleAdvancedExactRule ? (
                <button
                  type="button"
                  onClick={() => onToggleAdvancedExactRule('distinctAbs', m.distinctAbs)}
                  aria-pressed={isMissingAbsActive}
                  title={tip}
                  className={`${cls} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400`}
                >
                  <span>Lipsă</span>
                  <span className={badgeCls}>{missingAbs}</span>
                </button>
              ) : (
                <span title={tip} className={cls}>
                  <span>Lipsă</span>
                  <span className={badgeCls}>{missingAbs}</span>
                </span>
              );
            })()}
          </span>
        </div>

        <div className="grid grid-cols-9 gap-1 text-center">
          {(() => {
            const drawPresentAbs = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
              (v) => (m.absCounts[v] ?? 0) > 0
            );
            return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((val) => {
              const count = m.absCounts[val] ?? 0;
              const isPresent = count > 0;
              const isHighlighted = highlightedAbsValues
                ? highlightedAbsValues.includes(val)
                : false;
              const matchTone = matchedCompare?.abs?.[val];
              const tileCls = `rounded-lg py-0.5 sm:py-1 font-mono-num select-none transition-all ${
                isHighlighted
                  ? matchTone
                    ? `bg-teal-600 text-white border border-teal-600 ring-[1.5px] ring-amber-400 dark:border-teal-500 dark:ring-amber-400 ${getL4MatchCls(matchTone, true)}`
                    : 'bg-teal-600 text-white border border-teal-600 ring-2 ring-offset-[1px] ring-amber-500 ring-offset-white dark:border-teal-500 dark:ring-amber-400 dark:ring-offset-[#131c2e]'
                  : isPresent
                    ? `bg-teal-50 border border-teal-300 text-teal-800 dark:bg-teal-500/15 dark:border-teal-500/35 dark:text-teal-300 ${getL4MatchCls(matchTone, false)}`
                    : `bg-slate-100 border border-slate-200/90 text-slate-500 dark:bg-[#1a253a]/80 dark:border-[#24324c] dark:text-slate-500 ${getL4MatchCls(matchTone, false)}`
              }`;
              const title = onSelectAbsValue
                ? isPresent
                  ? `Filtrează după valoarea absolută ${val} (${count} ${count === 1 ? 'apariție' : 'apariții'})`
                  : `Filtrează după valoarea absolută ${val} (lipsește din această extragere)`
                : isPresent
                  ? `Valoarea absolută ${val}: ${count} ${count === 1 ? 'apariție' : 'apariții'}`
                  : `Valoarea absolută ${val}: lipsește (0 apariții)`;
              const content = (
                <>
                  <div className="text-[11px] sm:text-xs leading-none font-semibold opacity-90">
                    {val}
                  </div>
                  <div
                    className={`text-[12px] sm:text-[13px] leading-tight mt-0 sm:mt-0.5 ${
                      isPresent || isHighlighted ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {count}
                  </div>
                </>
              );

              if (onSelectAbsValue) {
                return (
                  <button
                    key={`va-${val}`}
                    type="button"
                    onClick={() => onSelectAbsValue(val, drawPresentAbs)}
                    aria-pressed={isHighlighted}
                    title={title}
                    className={`${tileCls} cursor-pointer hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400`}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div key={`va-${val}`} title={title} className={tileCls}>
                  {content}
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* Matrice ML1–ML4 (1–25 / 26–50 & Pare / Impare) — compact single row */}
      <div className="mt-1.5 pt-1 sm:mt-2 sm:pt-2 border-t border-slate-200/75 dark:border-[#22304a]">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <span
            title="Matrice 1–25 / 26–50 · P/I (ML1–ML2: 1–25 | ML3–ML4: 26–50)"
            className="w-[21px] h-[22px] sm:h-[24px] rounded-md bg-emerald-600/90 dark:bg-emerald-600 text-white font-mono-num text-[9.5px] font-bold leading-none inline-flex items-center justify-center select-none shrink-0"
          >
            ML
          </span>

          <div className="flex-1 min-w-0 grid grid-cols-[1fr_1fr_auto_1fr_1fr] items-center gap-1 sm:gap-1.5">
            {(
              [
                { key: 'ml1', short: 'ML1', pi: 'P', full: 'ML1 Pare (1–25)', count: m.ml1Count },
                { key: 'ml2', short: 'ML2', pi: 'I', full: 'ML2 Impare (1–25)', count: m.ml2Count },
                null,
                { key: 'ml3', short: 'ML3', pi: 'P', full: 'ML3 Pare (26–50)', count: m.ml3Count },
                { key: 'ml4', short: 'ML4', pi: 'I', full: 'ML4 Impare (26–50)', count: m.ml4Count },
              ] as const
            ).map((item) => {
              if (!item) {
                return (
                  <span
                    key="ml-sep"
                    aria-hidden="true"
                    className="w-[2px] h-5 sm:h-6 rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_0_1px_rgba(255,255,255,0.75)] dark:shadow-[0_0_0_1px_rgba(19,28,46,0.9)] mx-0.5 shrink-0"
                  />
                );
              }
              const { key, short, pi, full, count } = item;
              const isPresent = count > 0;
              const isActiveRule = isAdvExactActive(key, count);
              const matchTone = matchedCompare?.[key];
              const cellCls = `h-[24px] sm:h-[26px] rounded-md px-1 sm:px-2 border font-mono-num tabular-nums flex items-center justify-between gap-0.5 sm:gap-1 transition-all select-none min-w-0 ${
                isActiveRule
                  ? matchTone
                    ? `bg-emerald-600 text-white border-emerald-600 ring-[1.5px] ring-amber-400 dark:border-emerald-500 dark:ring-amber-400 ${getL4MatchCls(matchTone, true)}`
                    : 'bg-emerald-600 text-white border-emerald-600 ring-[1.5px] ring-amber-400 dark:border-emerald-500 dark:ring-amber-400'
                  : isPresent
                    ? `bg-emerald-50/90 border-emerald-300 text-emerald-900 dark:bg-emerald-500/12 dark:border-emerald-500/35 dark:text-emerald-200 ${getL4MatchCls(matchTone, false)}`
                    : `bg-slate-100/90 border-slate-200/90 text-slate-500 dark:bg-[#1a253a]/80 dark:border-[#24324c] dark:text-slate-400 ${getL4MatchCls(matchTone, false)}`
              }`;
              const title = onToggleAdvancedExactRule
                ? `Filtrează exact ${full} = ${count}`
                : `${full}: ${count}`;
              const inner = (
                <>
                  <span className="inline-flex items-center gap-0.5 min-w-0 truncate leading-none">
                    <span className="text-[10px] sm:text-[10.5px] font-bold">{short}</span>
                    <span className="text-[9px] sm:text-[9.5px] font-semibold opacity-75">
                      ·{pi}
                    </span>
                  </span>
                  <span
                    className={`min-w-[16px] h-[16px] px-0.5 rounded text-[10.5px] sm:text-[11px] leading-none font-bold inline-flex items-center justify-center shrink-0 ${
                      isActiveRule
                        ? 'bg-white/25 text-white'
                        : isPresent
                          ? 'bg-emerald-500/20 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                          : 'bg-slate-200/80 text-slate-600 dark:bg-[#131c2e] dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </>
              );
              if (onToggleAdvancedExactRule) {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleAdvancedExactRule(key, count)}
                    aria-pressed={isActiveRule}
                    title={title}
                    className={`${cellCls} w-full cursor-pointer hover:brightness-105 dark:hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400`}
                  >
                    {inner}
                  </button>
                );
              }
              return (
                <div key={key} title={title} className={cellCls}>
                  {inner}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
});
