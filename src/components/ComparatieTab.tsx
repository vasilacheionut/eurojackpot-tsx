import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Fingerprint,
  History,
  Pin,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  Draw,
  Generator2Config,
  HeaderQuickFilters,
  ParityCategory,
  PositionalFilters,
} from '../types/eurojackpot';
import {
  adjustEuroModeForCount,
  adjustLine2MainModeForCount,
  adjustLine4ModeForCount,
  adjustMainModeForCount,
  DEFAULT_ADVANCED_RULES,
  getDrawMetrics,
  getLine3Transition,
  normalizePositionalFilters,
  parseAbsValues,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  shouldAutoEnableLine4Exact,
} from '../utils/eurojackpotMath';
import {
  createDefaultGenerator2Config,
  isGenerator2Modified,
} from '../utils/generator2Solver';
import { DrawCard, type CompareMatchTone, type DrawCompareMatches } from './DrawCard';
import {
  DrawLabelInfoModal,
  type DrawLabelInfoPayload,
} from './DrawLabelInfoModal';
import {
  buildBalancedRepeatAnchorConfig,
  buildCompactFixRepeatAnchorConfig,
  computeRepeatStats,
  type RepeatCategory,
} from '../utils/repeatStats';
import {
  loadFingerprintState,
  saveFingerprintState,
  type FingerprintKey,
  type FingerprintSourceRole,
  type StoredFingerprintState,
} from '../utils/fingerprintStats';
import { FingerprintPanel } from './FingerprintPanel';

interface SessionComparatieUiState {
  view?: 'anterior' | 'istoric' | 'viitor' | 'all';
  selectedPanel: 'anterior' | 'istoric' | 'viitor';
  isCollapsed: boolean;
  showRepeatStats: boolean;
  repeatFilter: 'all' | 'now' | 'frequent' | 'rare';
}

const sessionComparatieUiState: SessionComparatieUiState = {
  selectedPanel: 'istoric',
  isCollapsed: false,
  showRepeatStats: false,
  repeatFilter: 'all',
};

const REPEAT_CAT_DOT: Record<RepeatCategory, string> = {
  B: 'bg-sky-500',
  L1: 'bg-violet-500',
  L2: 'bg-blue-500',
  L3: 'bg-orange-500',
  L4: 'bg-emerald-500',
  Structură: 'bg-amber-500',
  Euro: 'bg-teal-500',
};

interface ComparatieTabProps {
  allDraws: Draw[];
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  config: Generator2Config;
  fixMode: boolean;
  onChangeConfig: (next: Generator2Config) => void;
  onApplyRepeatAnchors?: (next: Generator2Config) => void;
  markedNumbers?: number[];
  onClearMarkedNumbers?: () => void;
}

function uniqueSorted(values: number[]): number[] {
  return Array.from(new Set(values)).sort((a, b) => a - b);
}

function intersect(a: number[], b: number[]): number[] {
  const setB = new Set(b);
  return uniqueSorted(a.filter((v) => setB.has(v)));
}

function formatShortDate(date: string): string {
  return date.slice(0, 5);
}

function formatDrawLine(label: string, draw: Draw): string {
  const main = [...draw.mainNumbers].sort((a, b) => a - b).join(', ');
  const euro = [...draw.euroNumbers].sort((a, b) => a - b).join(', ');
  return `${label} (${draw.date}): ${main} + ${euro}`;
}

interface PairBoolMatches {
  main: boolean[];
  euro: boolean[];
  line1: boolean[];
  euroLine1: boolean[];
  line2: boolean[];
  euroLine2: boolean;
  line3: boolean[];
  euroLine3: boolean;
  line4: boolean[];
  abs: boolean[];
  pi: boolean;
  halves: boolean;
  culori: boolean;
  parityCategories: Record<ParityCategory, boolean>;
  l1Sum: boolean;
  l2Sum: boolean;
  l3Sum: boolean;
  l1Uniq: boolean;
  l2Uniq: boolean;
  l3Uniq: boolean;
  bDigitSum: boolean;
  leftGap: boolean;
  rightGap: boolean;
  marginBalance: boolean;
  l2Min: boolean;
  l2Max: boolean;
  consecutivePairs: boolean;
}

function computePairBoolMatches(drawA: Draw, drawB: Draw): PairBoolMatches {
  const am = getDrawMetrics(drawA);
  const bm = getDrawMetrics(drawB);

  const aSorted = [...drawA.mainNumbers].sort((a, b) => a - b);
  const bSorted = [...drawB.mainNumbers].sort((a, b) => a - b);
  const aLeftGap = aSorted.length === 5 ? aSorted[0] - 1 : NaN;
  const bLeftGap = bSorted.length === 5 ? bSorted[0] - 1 : NaN;
  const aRightGap = aSorted.length === 5 ? 50 - aSorted[4] : NaN;
  const bRightGap = bSorted.length === 5 ? 50 - bSorted[4] : NaN;
  const aMarginBal = Math.abs(aLeftGap - aRightGap);
  const bMarginBal = Math.abs(bLeftGap - bRightGap);
  const aGaps = aSorted.slice(1).map((n, idx) => n - aSorted[idx]);
  const bGaps = bSorted.slice(1).map((n, idx) => n - bSorted[idx]);
  const aMin = aGaps.length > 0 ? Math.min(...aGaps) : NaN;
  const bMin = bGaps.length > 0 ? Math.min(...bGaps) : NaN;
  const aMax = aGaps.length > 0 ? Math.max(...aGaps) : NaN;
  const bMax = bGaps.length > 0 ? Math.max(...bGaps) : NaN;
  const aConsec = aGaps.filter((g) => g === 1).length;
  const bConsec = bGaps.filter((g) => g === 1).length;

  const aEuroL2 = Math.abs((drawA.euroNumbers[1] ?? 0) - (drawA.euroNumbers[0] ?? 0));
  const bEuroL2 = Math.abs((drawB.euroNumbers[1] ?? 0) - (drawB.euroNumbers[0] ?? 0));
  const aHasEuroL3 = drawA.euroNumbers[0] !== undefined && drawA.euroNumbers[1] !== undefined;
  const bHasEuroL3 = drawB.euroNumbers[0] !== undefined && drawB.euroNumbers[1] !== undefined;
  const aEuroL3 = aHasEuroL3 ? getLine3Transition(drawA.euroNumbers[0], drawA.euroNumbers[1]) : NaN;
  const bEuroL3 = bHasEuroL3 ? getLine3Transition(drawB.euroNumbers[0], drawB.euroNumbers[1]) : NaN;

  const l1SumA = am.line1.reduce((acc, v) => acc + v, 0);
  const l1SumB = bm.line1.reduce((acc, v) => acc + v, 0);
  const l2SumA = am.line2.reduce((acc, v) => acc + v, 0);
  const l2SumB = bm.line2.reduce((acc, v) => acc + v, 0);
  const l3SumA = am.line3.reduce((acc, v) => acc + v, 0);
  const l3SumB = bm.line3.reduce((acc, v) => acc + v, 0);

  return {
    main: drawA.mainNumbers.map((v, i) => v === drawB.mainNumbers[i]),
    euro: drawA.euroNumbers.map((v, i) => v === drawB.euroNumbers[i]),
    line1: am.line1.map((v, i) => v === bm.line1[i]),
    euroLine1: am.euroInfo.map((info, i) => info.digitDiff === bm.euroInfo[i]?.digitDiff),
    line2: am.line2.map((v, i) => v === bm.line2[i]),
    euroLine2: aHasEuroL3 && bHasEuroL3 && aEuroL2 === bEuroL2,
    line3: am.line3.map((v, i) => v === bm.line3[i]),
    euroLine3:
      aHasEuroL3 &&
      bHasEuroL3 &&
      aEuroL3 !== aEuroL2 &&
      bEuroL3 !== bEuroL2 &&
      aEuroL3 === bEuroL3,
    line4: am.digitCounts.map((cnt, d) => cnt > 0 && bm.digitCounts[d] > 0),
    abs: am.absCounts.map((cnt, v) => v >= 1 && cnt > 0 && (bm.absCounts[v] ?? 0) > 0),
    pi: am.p === bm.p,
    halves: am.lowCount === bm.lowCount,
    culori: am.culori === bm.culori,
    parityCategories: {
      PP: am.pp > 0 && am.pp === bm.pp,
      PI: am.pi > 0 && am.pi === bm.pi,
      IP: am.ip > 0 && am.ip === bm.ip,
      II: am.ii > 0 && am.ii === bm.ii,
    },
    l1Sum: l1SumA === l1SumB,
    l2Sum: l2SumA === l2SumB,
    l3Sum: l3SumA === l3SumB,
    l1Uniq: new Set(am.line1).size === new Set(bm.line1).size,
    l2Uniq: new Set(am.line2).size === new Set(bm.line2).size,
    l3Uniq: new Set(am.line3).size === new Set(bm.line3).size,
    bDigitSum: am.bDigitSum === bm.bDigitSum,
    leftGap: aLeftGap === bLeftGap,
    rightGap: aRightGap === bRightGap,
    marginBalance: aMarginBal === bMarginBal,
    l2Min: aMin === bMin,
    l2Max: aMax === bMax,
    consecutivePairs: aConsec === bConsec,
  };
}

function combineCompareMatches(
  pair12: PairBoolMatches | null,
  pair23: PairBoolMatches | null,
  role: 'anterior' | 'istoric' | 'viitor'
): DrawCompareMatches | undefined {
  if (!pair12 && !pair23) return undefined;
  const resolveTone = (m12: boolean, m23: boolean): CompareMatchTone => {
    if (role === 'anterior') return m12 && m23 ? 'both' : m12 ? 'prev' : false;
    if (role === 'viitor') return m12 && m23 ? 'both' : m23 ? 'curr' : false;
    return m12 && m23 ? 'both' : m12 ? 'prev' : m23 ? 'curr' : false;
  };
  const mapArr = (a: boolean[] | undefined, b: boolean[] | undefined, len: number) =>
    Array.from({ length: len }, (_, i) => resolveTone(Boolean(a?.[i]), Boolean(b?.[i])));

  return {
    main: mapArr(pair12?.main, pair23?.main, 5),
    euro: mapArr(pair12?.euro, pair23?.euro, 2),
    line1: mapArr(pair12?.line1, pair23?.line1, 5),
    euroLine1: mapArr(pair12?.euroLine1, pair23?.euroLine1, 2),
    line2: mapArr(pair12?.line2, pair23?.line2, 4),
    euroLine2: resolveTone(Boolean(pair12?.euroLine2), Boolean(pair23?.euroLine2)),
    line3: mapArr(pair12?.line3, pair23?.line3, 4),
    euroLine3: resolveTone(Boolean(pair12?.euroLine3), Boolean(pair23?.euroLine3)),
    line4: mapArr(pair12?.line4, pair23?.line4, 10),
    abs: mapArr(pair12?.abs, pair23?.abs, 10),
    pi: resolveTone(Boolean(pair12?.pi), Boolean(pair23?.pi)),
    halves: resolveTone(Boolean(pair12?.halves), Boolean(pair23?.halves)),
    culori: resolveTone(Boolean(pair12?.culori), Boolean(pair23?.culori)),
    parityCategories: {
      PP: resolveTone(Boolean(pair12?.parityCategories.PP), Boolean(pair23?.parityCategories.PP)),
      PI: resolveTone(Boolean(pair12?.parityCategories.PI), Boolean(pair23?.parityCategories.PI)),
      IP: resolveTone(Boolean(pair12?.parityCategories.IP), Boolean(pair23?.parityCategories.IP)),
      II: resolveTone(Boolean(pair12?.parityCategories.II), Boolean(pair23?.parityCategories.II)),
    },
    l1Sum: resolveTone(Boolean(pair12?.l1Sum), Boolean(pair23?.l1Sum)),
    l2Sum: resolveTone(Boolean(pair12?.l2Sum), Boolean(pair23?.l2Sum)),
    l3Sum: resolveTone(Boolean(pair12?.l3Sum), Boolean(pair23?.l3Sum)),
    l1Uniq: resolveTone(Boolean(pair12?.l1Uniq), Boolean(pair23?.l1Uniq)),
    l2Uniq: resolveTone(Boolean(pair12?.l2Uniq), Boolean(pair23?.l2Uniq)),
    l3Uniq: resolveTone(Boolean(pair12?.l3Uniq), Boolean(pair23?.l3Uniq)),
    bDigitSum: resolveTone(Boolean(pair12?.bDigitSum), Boolean(pair23?.bDigitSum)),
    leftGap: resolveTone(Boolean(pair12?.leftGap), Boolean(pair23?.leftGap)),
    rightGap: resolveTone(Boolean(pair12?.rightGap), Boolean(pair23?.rightGap)),
    marginBalance: resolveTone(Boolean(pair12?.marginBalance), Boolean(pair23?.marginBalance)),
    l2Min: resolveTone(Boolean(pair12?.l2Min), Boolean(pair23?.l2Min)),
    l2Max: resolveTone(Boolean(pair12?.l2Max), Boolean(pair23?.l2Max)),
    consecutivePairs: resolveTone(
      Boolean(pair12?.consecutivePairs),
      Boolean(pair23?.consecutivePairs)
    ),
  };
}

export const ComparatieTab: React.FC<ComparatieTabProps> = ({
  allDraws,
  cutoffDraw,
  nextTargetDraw,
  config,
  fixMode,
  onChangeConfig,
  onApplyRepeatAnchors,
  markedNumbers = [],
  onClearMarkedNumbers,
}) => {
  const [view, setView] = useState<'anterior' | 'istoric' | 'viitor' | 'all'>(() =>
    sessionComparatieUiState.view ??
    (typeof window !== 'undefined' && window.innerWidth >= 768 ? 'all' : 'istoric')
  );
  const [selectedPanel, setSelectedPanel] = useState<'anterior' | 'istoric' | 'viitor'>(
    sessionComparatieUiState.selectedPanel
  );
  const [isCollapsed, setIsCollapsed] = useState(sessionComparatieUiState.isCollapsed);
  const [showRepeatStats, setShowRepeatStats] = useState(
    sessionComparatieUiState.showRepeatStats
  );
  const [initialFingerprintState] = useState<StoredFingerprintState>(() => loadFingerprintState());
  const [showFingerprints, setShowFingerprints] = useState<boolean>(initialFingerprintState.open);
  const [fingerprintSource, setFingerprintSource] = useState<FingerprintSourceRole>(
    initialFingerprintState.source
  );
  const [fingerprintKeys, setFingerprintKeys] = useState<FingerprintKey[]>(
    initialFingerprintState.keys
  );
  const [repeatFilter, setRepeatFilter] = useState<'all' | 'now' | 'frequent' | 'rare'>(
    sessionComparatieUiState.repeatFilter
  );
  const [copied, setCopied] = useState(false);
  const [infoModalPayload, setInfoModalPayload] = useState<DrawLabelInfoPayload | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    sessionComparatieUiState.view = view;
    sessionComparatieUiState.selectedPanel = selectedPanel;
    sessionComparatieUiState.isCollapsed = isCollapsed;
    sessionComparatieUiState.showRepeatStats = showRepeatStats;
    sessionComparatieUiState.repeatFilter = repeatFilter;
  }, [view, selectedPanel, isCollapsed, showRepeatStats, repeatFilter]);

  useEffect(() => {
    saveFingerprintState({
      open: showFingerprints,
      source: fingerprintSource,
      keys: fingerprintKeys,
    });
  }, [showFingerprints, fingerprintSource, fingerprintKeys]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Parsed active Generator rules so clicks & highlights mirror Generator2Tab 1:1
  const searchedNums = useMemo(
    () => parsePoolNumbers(config.searchNumber),
    [config.searchNumber]
  );
  const searchedEuros = useMemo(
    () => parseEuroNumbers(config.searchEuro),
    [config.searchEuro]
  );
  const searchedLine1 = useMemo(
    () => parseDigitDiffs(config.searchLine1),
    [config.searchLine1]
  );
  const searchedEuroLine1 = useMemo(
    () => parseDigitDiffs(config.searchEuroLine1),
    [config.searchEuroLine1]
  );
  const searchedLine2 = useMemo(
    () => parseLine2MainDiffs(config.searchLine2),
    [config.searchLine2]
  );
  const searchedEuroLine2 = useMemo(
    () => parseLine2EuroDiffs(config.searchEuroLine2),
    [config.searchEuroLine2]
  );
  const searchedLine3 = useMemo(
    () => parseDigitDiffs(config.searchLine3),
    [config.searchLine3]
  );
  const searchedLine4 = useMemo(
    () => parseDigitDiffs(config.searchLine4),
    [config.searchLine4]
  );
  const searchedAbs = useMemo(
    () => parseAbsValues(config.searchAbs ?? ''),
    [config.searchAbs]
  );

  const parityCategoryCounts = useMemo<Partial<Record<ParityCategory, number[]>>>(
    () => ({
      PP: config.headerFilters.ppCounts,
      PI: config.headerFilters.piCounts,
      IP: config.headerFilters.ipCounts,
      II: config.headerFilters.iiCounts,
    }),
    [
      config.headerFilters.ppCounts,
      config.headerFilters.piCounts,
      config.headerFilters.ipCounts,
      config.headerFilters.iiCounts,
    ]
  );

  const toggleFixSlot = useCallback(
    (field: keyof PositionalFilters, index: number, value: number) => {
      const arr = [...config.posFilters[field]];
      if (index < 0 || index >= arr.length) return;
      arr[index] = arr[index] === value ? null : value;
      const nextPos = normalizePositionalFilters({ ...config.posFilters, [field]: arr });
      onChangeConfig({ ...config, posFilters: nextPos });
    },
    [config, onChangeConfig]
  );

  const handleSelectNumber = useCallback(
    (num: number, idx: number) => {
      const hasPos = config.posFilters.main.some((v) => v !== null);
      if (hasPos || (searchedNums.length === 0 && fixMode)) {
        toggleFixSlot('main', idx, num);
        return;
      }
      const next = searchedNums.includes(num)
        ? searchedNums.filter((n) => n !== num)
        : [...searchedNums, num].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchNumber: next.join(', '),
        searchMatchMode: adjustMainModeForCount(next.length, config.searchMatchMode),
      });
    },
    [config, fixMode, onChangeConfig, searchedNums, toggleFixSlot]
  );

  const handleSelectEuroNumber = useCallback(
    (num: number, idx: number) => {
      const hasPos = config.posFilters.euro.some((v) => v !== null);
      if (hasPos || (searchedEuros.length === 0 && fixMode)) {
        toggleFixSlot('euro', idx, num);
        return;
      }
      const next = searchedEuros.includes(num)
        ? searchedEuros.filter((n) => n !== num)
        : [...searchedEuros, num].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchEuro: next.join(', '),
        euroMatchMode: adjustEuroModeForCount(next.length, config.euroMatchMode),
      });
    },
    [config, fixMode, onChangeConfig, searchedEuros, toggleFixSlot]
  );

  const handleSelectLine1Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.line1.some((v) => v !== null);
      if (hasPos || (searchedLine1.length === 0 && fixMode)) {
        toggleFixSlot('line1', idx, diff);
        return;
      }
      const next = searchedLine1.includes(diff)
        ? searchedLine1.filter((d) => d !== diff)
        : [...searchedLine1, diff].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchLine1: next.join(', '),
        line1MatchMode: adjustMainModeForCount(next.length, config.line1MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, searchedLine1, toggleFixSlot]
  );

  const handleSelectEuroLine1Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.euroLine1.some((v) => v !== null);
      if (hasPos || (searchedEuroLine1.length === 0 && fixMode)) {
        toggleFixSlot('euroLine1', idx, diff);
        return;
      }
      const next = searchedEuroLine1.includes(diff)
        ? searchedEuroLine1.filter((d) => d !== diff)
        : [...searchedEuroLine1, diff].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchEuroLine1: next.join(', '),
        euroLine1MatchMode: adjustEuroModeForCount(next.length, config.euroLine1MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, searchedEuroLine1, toggleFixSlot]
  );

  const handleSelectLine2Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.line2.some((v) => v !== null);
      if (hasPos || (searchedLine2.length === 0 && fixMode)) {
        toggleFixSlot('line2', idx, diff);
        return;
      }
      const next = searchedLine2.includes(diff)
        ? searchedLine2.filter((d) => d !== diff)
        : [...searchedLine2, diff].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchLine2: next.join(', '),
        line2MatchMode: adjustLine2MainModeForCount(next.length, config.line2MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, searchedLine2, toggleFixSlot]
  );

  const handleSelectEuroLine2Diff = useCallback(
    (diff: number) => {
      const hasPos = config.posFilters.euroLine2.some((v) => v !== null);
      if (hasPos || (searchedEuroLine2.length === 0 && fixMode)) {
        toggleFixSlot('euroLine2', 0, diff);
        return;
      }
      const next = searchedEuroLine2.includes(diff)
        ? searchedEuroLine2.filter((d) => d !== diff)
        : [...searchedEuroLine2, diff].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchEuroLine2: next.join(', '),
      });
    },
    [config, fixMode, onChangeConfig, searchedEuroLine2, toggleFixSlot]
  );

  const handleSelectLine3Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.line3.some((v) => v !== null);
      if (hasPos || (searchedLine3.length === 0 && fixMode)) {
        toggleFixSlot('line3', idx, diff);
        return;
      }
      const next = searchedLine3.includes(diff)
        ? searchedLine3.filter((d) => d !== diff)
        : [...searchedLine3, diff].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        searchLine3: next.join(', '),
        line3MatchMode: adjustLine2MainModeForCount(next.length, config.line3MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, searchedLine3, toggleFixSlot]
  );

  const handleSelectLine4Digit = useCallback(
    (digit: number, drawPresentDigits?: number[]) => {
      const next = searchedLine4.includes(digit)
        ? searchedLine4.filter((d) => d !== digit)
        : [...searchedLine4, digit].sort((a, b) => a - b);
      const nextExact =
        next.length === 0
          ? false
          : fixMode
            ? shouldAutoEnableLine4Exact(next, drawPresentDigits)
            : next.length >= 2 && config.line4Exact;
      onChangeConfig({
        ...config,
        searchLine4: next.join(', '),
        line4MatchMode: adjustLine4ModeForCount(next.length, config.line4MatchMode),
        line4Exact: nextExact,
      });
    },
    [config, fixMode, onChangeConfig, searchedLine4]
  );

  const handleSelectAbsValue = useCallback(
    (val: number, drawPresentValues?: number[]) => {
      const next = searchedAbs.includes(val)
        ? searchedAbs.filter((v) => v !== val)
        : [...searchedAbs, val].sort((a, b) => a - b);
      const nextExact =
        next.length === 0
          ? false
          : fixMode
            ? shouldAutoEnableLine4Exact(next, drawPresentValues)
            : next.length >= 2 && Boolean(config.absExact);
      onChangeConfig({
        ...config,
        searchAbs: next.join(', '),
        absMatchMode: adjustLine4ModeForCount(next.length, config.absMatchMode ?? 'all'),
        absExact: nextExact,
      });
    },
    [config, fixMode, onChangeConfig, searchedAbs]
  );

  const toggleHeaderCount = useCallback(
    (key: keyof HeaderQuickFilters, value: number) => {
      const cur = config.headerFilters[key];
      const next = cur.includes(value)
        ? cur.filter((v) => v !== value)
        : [...cur, value].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        headerFilters: { ...config.headerFilters, [key]: next },
      });
    },
    [config, onChangeConfig]
  );

  const handleSelectPIEvenCount = useCallback(
    (p: number) => toggleHeaderCount('piEvenCounts', p),
    [toggleHeaderCount]
  );
  const handleSelectHalvesLowCount = useCallback(
    (l: number) => toggleHeaderCount('halvesLowCounts', l),
    [toggleHeaderCount]
  );
  const handleSelectCuloriCount = useCallback(
    (c: number) => toggleHeaderCount('culoriCounts', c),
    [toggleHeaderCount]
  );
  const handleSelectParityCategoryCount = useCallback(
    (cat: ParityCategory, count: number) => {
      const keyMap: Record<ParityCategory, keyof HeaderQuickFilters> = {
        PP: 'ppCounts',
        PI: 'piCounts',
        IP: 'ipCounts',
        II: 'iiCounts',
      };
      toggleHeaderCount(keyMap[cat], count);
    },
    [toggleHeaderCount]
  );
  const handleSelectL1Sum = useCallback(
    (s: number) => toggleHeaderCount('l1Sums', s),
    [toggleHeaderCount]
  );
  const handleSelectL2Sum = useCallback(
    (s: number) => toggleHeaderCount('l2Sums', s),
    [toggleHeaderCount]
  );
  const handleSelectL3Sum = useCallback(
    (s: number) => toggleHeaderCount('l3Sums', s),
    [toggleHeaderCount]
  );
  const handleSelectL1Unique = useCallback(
    (u: number) => toggleHeaderCount('l1Uniques', u),
    [toggleHeaderCount]
  );
  const handleSelectL2Unique = useCallback(
    (u: number) => toggleHeaderCount('l2Uniques', u),
    [toggleHeaderCount]
  );
  const handleSelectL3Unique = useCallback(
    (u: number) => toggleHeaderCount('l3Uniques', u),
    [toggleHeaderCount]
  );
  const handleSelectBDigitSum = useCallback(
    (s: number) => toggleHeaderCount('bDigitSums', s),
    [toggleHeaderCount]
  );
  const handleToggleAdvancedExactRule = useCallback(
    (key: AdvancedFilterRuleKey, value: number) => {
      const cur = config.advancedRules[key];
      const strVal = String(value);
      const nextRule =
        cur && cur.op === '=' && cur.val.trim() === strVal
          ? { ...DEFAULT_ADVANCED_RULES[key] }
          : { ...DEFAULT_ADVANCED_RULES[key], op: '=' as const, val: strVal };
      onChangeConfig({
        ...config,
        advancedRules: {
          ...config.advancedRules,
          [key]: nextRule,
        },
      });
    },
    [config, onChangeConfig]
  );

  // Always preserve chronological order: Anterior (1, oldest) -> Istoric (2) -> Viitor (3, newest)
  // - Simulare ON:  Anterior = before cutoffDraw, Istoric = cutoffDraw, Viitor = nextTargetDraw
  // - Simulare OFF: Anterior = baseIdx + 2, Istoric = baseIdx + 1, Viitor = cutoffDraw (baseIdx)
  const { anteriorDraw, istoricDraw, viitorDraw } = useMemo(() => {
    if (allDraws.length === 0) {
      return {
        anteriorDraw: null as Draw | null,
        istoricDraw: null as Draw | null,
        viitorDraw: null as Draw | null,
      };
    }
    if (nextTargetDraw && cutoffDraw) {
      const cutoffIdx = allDraws.findIndex((d) => d.date === cutoffDraw.date);
      return {
        anteriorDraw:
          cutoffIdx >= 0 && cutoffIdx + 1 < allDraws.length ? allDraws[cutoffIdx + 1] : null,
        istoricDraw: cutoffDraw,
        viitorDraw: nextTargetDraw,
      };
    }
    const baseDraw = cutoffDraw ?? allDraws[0];
    const baseIdx = allDraws.findIndex((d) => d.date === baseDraw.date);
    return {
      anteriorDraw: baseIdx >= 0 && baseIdx + 2 < allDraws.length ? allDraws[baseIdx + 2] : null,
      istoricDraw: baseIdx >= 0 && baseIdx + 1 < allDraws.length ? allDraws[baseIdx + 1] : null,
      viitorDraw: baseDraw,
    };
  }, [allDraws, cutoffDraw, nextTargetDraw]);

  const anteriorIndex = useMemo(
    () => (anteriorDraw ? allDraws.findIndex((d) => d.date === anteriorDraw.date) : -1),
    [allDraws, anteriorDraw]
  );
  const istoricIndex = useMemo(
    () => (istoricDraw ? allDraws.findIndex((d) => d.date === istoricDraw.date) : -1),
    [allDraws, istoricDraw]
  );
  const viitorIndex = useMemo(
    () => (viitorDraw ? allDraws.findIndex((d) => d.date === viitorDraw.date) : -1),
    [allDraws, viitorDraw]
  );

  const anteriorDrawNumber = anteriorIndex >= 0 ? allDraws.length - anteriorIndex : undefined;
  const istoricDrawNumber = istoricIndex >= 0 ? allDraws.length - istoricIndex : undefined;
  const viitorDrawNumber = viitorIndex >= 0 ? allDraws.length - viitorIndex : undefined;

  const repeatHistoryDraws = useMemo(() => {
    if (istoricIndex >= 0) return allDraws.slice(istoricIndex);
    return allDraws;
  }, [allDraws, istoricIndex]);

  const repeatStats = useMemo(
    () =>
      computeRepeatStats(repeatHistoryDraws, {
        istoric: istoricDraw,
        viitor: viitorDraw,
      }),
    [repeatHistoryDraws, istoricDraw, viitorDraw]
  );

  const visibleRepeatItems = useMemo(() => {
    if (repeatFilter === 'now') {
      return repeatStats.items.filter((i) => i.currentHit === true);
    }
    if (repeatFilter === 'frequent') {
      return repeatStats.items.filter((i) => i.pct >= 40);
    }
    if (repeatFilter === 'rare') {
      return repeatStats.items.filter((i) => i.pct < 15);
    }
    return repeatStats.items;
  }, [repeatFilter, repeatStats.items]);

  const match12Text = useMemo<string | null>(() => {
    if (!anteriorDraw || !istoricDraw) return null;
    const main = intersect(anteriorDraw.mainNumbers, istoricDraw.mainNumbers);
    const euro = intersect(anteriorDraw.euroNumbers, istoricDraw.euroNumbers);
    return `${main.length}+${euro.length}`;
  }, [anteriorDraw, istoricDraw]);

  const match23Text = useMemo<string | null>(() => {
    if (!istoricDraw || !viitorDraw) return null;
    const main = intersect(istoricDraw.mainNumbers, viitorDraw.mainNumbers);
    const euro = intersect(istoricDraw.euroNumbers, viitorDraw.euroNumbers);
    return `${main.length}+${euro.length}`;
  }, [istoricDraw, viitorDraw]);

  // Exact same-position matches across 3 consecutive draws:
  // - 1 ↔ 2 (prev):   yellow outline
  // - 2 ↔ 3 (curr):   white outline (emerald when actively filtered)
  // - 1 ↔ 2 ↔ 3 (both): violet outline
  const { anteriorMatchedCompare, istoricMatchedCompare, viitorMatchedCompare } = useMemo(() => {
    const pair12 =
      anteriorDraw && istoricDraw ? computePairBoolMatches(anteriorDraw, istoricDraw) : null;
    const pair23 =
      istoricDraw && viitorDraw ? computePairBoolMatches(istoricDraw, viitorDraw) : null;
    return {
      anteriorMatchedCompare: combineCompareMatches(pair12, pair23, 'anterior'),
      istoricMatchedCompare: combineCompareMatches(pair12, pair23, 'istoric'),
      viitorMatchedCompare: combineCompareMatches(pair12, pair23, 'viitor'),
    };
  }, [anteriorDraw, istoricDraw, viitorDraw]);

  const renderInteractiveCard = (
    draw: Draw,
    drawNumber: number | undefined,
    accentTheme: 'sky' | 'emerald' | 'amber',
    isPanelActive: boolean,
    cardMatches: DrawCompareMatches | undefined
  ) => (
    <DrawCard
      draw={draw}
      drawNumber={drawNumber}
      markedNumbers={markedNumbers}
      accentTheme={accentTheme}
      isActive={isPanelActive}
      highlightedNumbers={searchedNums}
      highlightedEuroNumbers={searchedEuros}
      highlightedLine1Diffs={searchedLine1}
      highlightedEuroLine1Diffs={searchedEuroLine1}
      highlightedLine2Diffs={searchedLine2}
      highlightedEuroLine2Diffs={searchedEuroLine2}
      highlightedLine3Diffs={searchedLine3}
      highlightedLine4Digits={searchedLine4}
      highlightedAbsValues={searchedAbs}
      matchedCompare={cardMatches}
      highlightedMainPositions={config.posFilters.main}
      highlightedEuroPositions={config.posFilters.euro}
      highlightedLine1Positions={config.posFilters.line1}
      highlightedEuroLine1Positions={config.posFilters.euroLine1}
      highlightedLine2Positions={config.posFilters.line2}
      highlightedEuroLine2Positions={config.posFilters.euroLine2}
      highlightedLine3Positions={config.posFilters.line3}
      highlightedPIEvenCounts={config.headerFilters.piEvenCounts}
      highlightedHalvesLowCounts={config.headerFilters.halvesLowCounts}
      highlightedCuloriCounts={config.headerFilters.culoriCounts}
      highlightedParityCategoryCounts={parityCategoryCounts}
      highlightedL1Sums={config.headerFilters.l1Sums}
      highlightedL2Sums={config.headerFilters.l2Sums}
      highlightedL3Sums={config.headerFilters.l3Sums}
      highlightedL1Uniques={config.headerFilters.l1Uniques}
      highlightedL2Uniques={config.headerFilters.l2Uniques}
      highlightedL3Uniques={config.headerFilters.l3Uniques}
      highlightedBDigitSums={config.headerFilters.bDigitSums}
      highlightedAdvancedRules={config.advancedRules}
      onSelectNumber={handleSelectNumber}
      onSelectEuroNumber={handleSelectEuroNumber}
      onSelectLine1Diff={handleSelectLine1Diff}
      onSelectEuroLine1Diff={handleSelectEuroLine1Diff}
      onSelectLine2Diff={handleSelectLine2Diff}
      onSelectEuroLine2Diff={handleSelectEuroLine2Diff}
      onSelectLine3Diff={handleSelectLine3Diff}
      onSelectLine4Digit={handleSelectLine4Digit}
      onSelectAbsValue={handleSelectAbsValue}
      onSelectPIEvenCount={handleSelectPIEvenCount}
      onSelectHalvesLowCount={handleSelectHalvesLowCount}
      onSelectCuloriCount={handleSelectCuloriCount}
      onSelectParityCategoryCount={handleSelectParityCategoryCount}
      onSelectL1Sum={handleSelectL1Sum}
      onSelectL2Sum={handleSelectL2Sum}
      onSelectL3Sum={handleSelectL3Sum}
      onSelectL1Unique={handleSelectL1Unique}
      onSelectL2Unique={handleSelectL2Unique}
      onSelectL3Unique={handleSelectL3Unique}
      onSelectBDigitSum={handleSelectBDigitSum}
      onToggleAdvancedExactRule={handleToggleAdvancedExactRule}
      onLongPressInfo={setInfoModalPayload}
    />
  );

  const handleCopy = () => {
    if (!anteriorDraw && !istoricDraw && !viitorDraw) return;
    const lines: string[] = [];
    if (anteriorDraw) lines.push(formatDrawLine('Anterior', anteriorDraw));
    if (istoricDraw) lines.push(formatDrawLine('Istoric', istoricDraw));
    if (viitorDraw) lines.push(formatDrawLine('Viitor', viitorDraw));
    if (match12Text) lines.push(`Potriviri 1↔2: ${match12Text}`);
    if (match23Text) lines.push(`Potriviri 2↔3: ${match23Text}`);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const isModified = useMemo(() => isGenerator2Modified(config), [config]);

  const handleReset = useCallback(() => {
    onChangeConfig(
      createDefaultGenerator2Config({
        count: config.count,
        generateMode: config.generateMode ?? 'batch',
        maxAllVariants: config.maxAllVariants ?? 1000,
      })
    );
  }, [config.count, config.generateMode, config.maxAllVariants, onChangeConfig]);

  const showAnterior = view === 'anterior' || view === 'all';
  const showIstoric = view === 'istoric' || view === 'all';
  const showViitor = view === 'viitor' || view === 'all';
  const isAll = view === 'all';

  const anteriorShortDate = anteriorDraw ? formatShortDate(anteriorDraw.date) : null;
  const istoricShortDate = istoricDraw ? formatShortDate(istoricDraw.date) : null;
  const viitorShortDate = viitorDraw ? formatShortDate(viitorDraw.date) : null;

  return (
    <section
      aria-label="Compară ultimele 3 extrageri: Anterior, Istoric și Viitor"
      className="space-y-3"
    >
      {/* Header Bar with horizontal scroll for draw switcher tabs */}
      <div
        className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/90 dark:bg-[#101829] shadow-xs overflow-hidden"
      >
        <div className="flex-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div
            role="tablist"
            aria-label="Alege panourile afișate"
            className="inline-flex flex-nowrap items-center gap-0.5 sm:gap-1 p-0.5 rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e] w-max"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'anterior'}
              onClick={() => {
                setView('anterior');
                setSelectedPanel('anterior');
                setIsCollapsed(false);
              }}
              className={`min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                view === 'anterior'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300'
              }`}
            >
              <Clock className="hidden sm:block w-3.5 h-3.5 shrink-0" />
              <span>Anterior{anteriorShortDate ? ` ${anteriorShortDate}` : ''}</span>
              {match12Text && (
                <span
                  className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                    view === 'anterior'
                      ? 'bg-white/20 text-white'
                      : 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300'
                  }`}
                >
                  {match12Text}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={view === 'istoric'}
              onClick={() => {
                setView('istoric');
                setSelectedPanel('istoric');
                setIsCollapsed(false);
              }}
              className={`min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                view === 'istoric'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
              }`}
            >
              <History className="hidden sm:block w-3.5 h-3.5 shrink-0" />
              <span>Istoric{istoricShortDate ? ` ${istoricShortDate}` : ''}</span>
              {match23Text && (
                <span
                  className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                    view === 'istoric'
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {match23Text}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={view === 'viitor'}
              onClick={() => {
                setView('viitor');
                setSelectedPanel('viitor');
                setIsCollapsed(false);
              }}
              className={`min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                view === 'viitor'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300'
              }`}
            >
              <Target className="hidden sm:block w-3.5 h-3.5 shrink-0" />
              <span>Viitor{viitorShortDate ? ` ${viitorShortDate}` : ''}</span>
              {match23Text && (
                <span
                  className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                    view === 'viitor'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {match23Text}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={view === 'all'}
              onClick={() => {
                setView('all');
                setIsCollapsed(false);
              }}
              className={`hidden md:inline-flex min-h-[32px] px-2.5 rounded-lg text-xs font-bold items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                view === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300'
              }`}
            >
              <span>Toate 3</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setShowRepeatStats((v) => {
                const next = !v;
                if (next) setShowFingerprints(false);
                return next;
              })
            }
            aria-expanded={showRepeatStats}
            aria-label="Arată sau ascunde statistica repetărilor"
            title="Analiză filtre repetate între extrageri consecutive"
            className={`h-[32px] w-[32px] sm:h-[34px] sm:w-auto sm:px-2.5 rounded-xl border text-[12px] sm:text-[13px] font-bold inline-flex items-center justify-center sm:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showRepeatStats
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400/70 dark:bg-emerald-950/50 dark:text-emerald-200'
                : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Repetări</span>
            {repeatStats.totalPairs > 0 && (
              <span
                className={`hidden sm:inline-flex font-mono-num tabular-nums text-[10px] font-bold px-1 py-0.5 rounded-md leading-none ${
                  showRepeatStats
                    ? 'bg-emerald-600/15 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200'
                    : 'bg-slate-200/80 text-slate-700 dark:bg-slate-700/70 dark:text-slate-200'
                }`}
              >
                {repeatStats.currentHitCount}/{repeatStats.items.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setShowFingerprints((v) => {
                const next = !v;
                if (next) setShowRepeatStats(false);
                return next;
              })
            }
            aria-expanded={showFingerprints}
            aria-label="Arată sau ascunde amprentele istorice"
            title="Caută în istoric extrageri cu aceeași amprentă și verifică ce a urmat"
            className={`h-[32px] w-[32px] sm:h-[34px] sm:w-auto sm:px-2.5 rounded-xl border text-[12px] sm:text-[13px] font-bold inline-flex items-center justify-center sm:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showFingerprints
                ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400/70 dark:bg-sky-950/50 dark:text-sky-200'
                : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Amprente</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={!isModified}
            title="Resetează selecțiile și regulile active"
            aria-label="Resetează selecțiile și regulile active"
            className="h-[32px] w-[32px] sm:h-[34px] sm:w-auto sm:px-3 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[13px] font-bold inline-flex items-center justify-center sm:gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!anteriorDraw && !istoricDraw && !viitorDraw}
            title={copied ? 'Copiat' : 'Copiază extragerile'}
            aria-label={copied ? 'Copiat' : 'Copiază extragerile'}
            className="h-[32px] w-[32px] sm:h-[34px] sm:w-auto sm:px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center sm:gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="hidden sm:inline">Copiat</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Copiază</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((v) => !v)}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Arată panourile de comparație' : 'Ascunde panourile de comparație'}
            title={isCollapsed ? 'Arată panourile' : 'Restrânge panourile'}
            className="h-[32px] w-[32px] sm:h-[34px] sm:w-[34px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronUp className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Repeat Analysis Panel */}
      {showRepeatStats && repeatStats.totalPairs > 0 && (
        <div className="rounded-2xl border border-emerald-500/30 dark:border-emerald-500/25 bg-white/95 dark:bg-[#10192b] p-3 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Statistică repetări ({repeatStats.totalPairs.toLocaleString('ro-RO')} perechi consecutive)
                </span>
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                  Repetate acum: {repeatStats.currentHitCount}/{repeatStats.items.length}
                </span>
              </div>
              <p className="text-[11.5px] sm:text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Δ față de perechi aleatorii la distanță (+{repeatStats.baselineOffset} ext.) este max ±{repeatStats.maxAbsDiffPct}% — deci valorile ridicate arată <span className="font-semibold text-slate-700 dark:text-slate-200">frecvență structurală stabilă</span>, nu copiere a ultimei extrageri.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 shrink-0">
              {onApplyRepeatAnchors && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const anchor = buildBalancedRepeatAnchorConfig(repeatHistoryDraws, config);
                      onApplyRepeatAnchors(anchor.config);
                    }}
                    title="Aplică ancorele stabile (structurale) din statistica repetărilor în Generator"
                    className="h-[28px] px-2.5 rounded-lg border border-blue-500 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Generează cu ancore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const fixAnchor = buildCompactFixRepeatAnchorConfig(repeatHistoryDraws, config);
                      onApplyRepeatAnchors(fixAnchor.config);
                    }}
                    title="Aplică 3 selecții Fix reale (L1[1], L3[1], L2 Euro) + Culori și Lipite ≤1 pentru mai puține variante"
                    className="h-[28px] px-2.5 rounded-lg border border-violet-500 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors mr-1"
                  >
                    <Pin className="w-3 h-3 shrink-0" />
                    <span>Cu Fix scurt</span>
                  </button>
                </>
              )}
              {([
                { id: 'all', label: `Toate (${repeatStats.items.length})` },
                { id: 'now', label: `Acum (${repeatStats.currentHitCount})` },
                { id: 'frequent', label: `≥40% (${repeatStats.frequentCount})` },
                { id: 'rare', label: `<15% (${repeatStats.rareCount})` },
              ] as const).map((tab) => {
                const active = repeatFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRepeatFilter(tab.id)}
                    className={`h-[28px] px-2 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                        : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#172236] text-slate-600 dark:text-slate-300 hover:border-emerald-400/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[320px] overflow-y-auto pr-0.5">
            {visibleRepeatItems.map((item) => {
              const barCls =
                item.tier === 'very_high'
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : item.tier === 'high'
                    ? 'bg-sky-500 dark:bg-sky-400'
                    : item.tier === 'moderate'
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : 'bg-slate-400 dark:bg-slate-500';
              const diffText = `${item.diffPct > 0 ? '+' : ''}${item.diffPct.toFixed(1)}%`;
              const diffCls =
                item.diffPct >= 1.5
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : item.diffPct <= -1.5
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400';

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border px-2.5 py-2 transition-colors ${
                    item.currentHit
                      ? 'border-emerald-500/45 bg-emerald-50/55 dark:border-emerald-400/40 dark:bg-emerald-950/25'
                      : 'border-slate-200/80 bg-slate-50/70 dark:border-[#22304a] dark:bg-[#141f33]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${REPEAT_CAT_DOT[item.category]}`}
                        title={item.category}
                      />
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {item.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono-num tabular-nums">
                      {item.currentHit && (
                        <span className="px-1 py-0.5 rounded text-[9.5px] font-bold leading-none bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950">
                          Acum
                        </span>
                      )}
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.pct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barCls}`}
                      style={{ width: `${Math.min(100, Math.max(2, item.pct))}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono-num tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      {item.consecHits}/{item.totalPairs} perechi
                    </span>
                    <span className={`font-semibold ${diffCls}`}>
                      Δ bază {diffText}
                    </span>
                  </div>
                </div>
              );
            })}
            {visibleRepeatItems.length === 0 && (
              <p className="col-span-full py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Niciun filtru în această categorie pentru perechea selectată.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Historical Fingerprint Explorer Panel */}
      {showFingerprints && (
        <FingerprintPanel
          allDraws={allDraws}
          anteriorDraw={anteriorDraw}
          istoricDraw={istoricDraw}
          viitorDraw={viitorDraw}
          anteriorIndex={anteriorIndex}
          istoricIndex={istoricIndex}
          viitorIndex={viitorIndex}
          sourceRole={fingerprintSource}
          onChangeSourceRole={setFingerprintSource}
          selectedKeys={fingerprintKeys}
          onChangeSelectedKeys={setFingerprintKeys}
        />
      )}

      {/* Interactive 3-Draw Comparison Cards (Anterior → Istoric → Viitor) */}
      {!isCollapsed && (
        <div className="space-y-2.5">
          {markedNumbers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-50/75 dark:bg-amber-950/30 dark:border-amber-400/35 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <span>
                  Marcate (<strong className="font-mono-num">{markedNumbers.length}</strong>):{' '}
                  <strong className="font-mono-num">{markedNumbers.join(', ')}</strong>
                </span>
              </span>
              {onClearMarkedNumbers && (
                <button
                  type="button"
                  onClick={onClearMarkedNumbers}
                  className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:text-amber-950 dark:text-amber-300 dark:hover:text-amber-100 cursor-pointer"
                >
                  <span>Șterge</span>
                </button>
              )}
            </div>
          )}
          <div
            className={
              isAll
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 lg:gap-4'
                : 'w-full'
            }
          >
            {showAnterior && (
              <div
                onPointerDownCapture={() => setSelectedPanel('anterior')}
                className="flex flex-col items-center"
              >
                {anteriorDraw ? (
                  <div className="w-full max-w-[460px]">
                    {renderInteractiveCard(
                      anteriorDraw,
                      anteriorDrawNumber,
                      'sky',
                      isAll && selectedPanel === 'anterior',
                      anteriorMatchedCompare
                    )}
                  </div>
                ) : (
                  <p className="py-10 text-sm text-slate-500 dark:text-slate-400">
                    Nicio extragere anterioară disponibilă.
                  </p>
                )}
              </div>
            )}

            {showIstoric && (
              <div
                onPointerDownCapture={() => setSelectedPanel('istoric')}
                className="flex flex-col items-center"
              >
                {istoricDraw ? (
                  <div className="w-full max-w-[460px]">
                    {renderInteractiveCard(
                      istoricDraw,
                      istoricDrawNumber,
                      'emerald',
                      isAll && selectedPanel === 'istoric',
                      istoricMatchedCompare
                    )}
                  </div>
                ) : (
                  <p className="py-10 text-sm text-slate-500 dark:text-slate-400">
                    Nicio extragere disponibilă.
                  </p>
                )}
              </div>
            )}

            {showViitor && (
              <div
                onPointerDownCapture={() => setSelectedPanel('viitor')}
                className="flex flex-col items-center"
              >
                {viitorDraw ? (
                  <div className="w-full max-w-[460px]">
                    {renderInteractiveCard(
                      viitorDraw,
                      viitorDrawNumber,
                      'amber',
                      isAll && selectedPanel === 'viitor',
                      viitorMatchedCompare
                    )}
                  </div>
                ) : (
                  <p className="py-10 text-sm text-slate-500 dark:text-slate-400">
                    Nicio extragere disponibilă.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/75 dark:bg-[#0f1727]/90 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-yellow-500 dark:border-yellow-400 shrink-0" />
              <span>
                1↔2{anteriorShortDate && istoricShortDate ? ` (${anteriorShortDate}–${istoricShortDate})` : ''}: Galben
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-900 dark:border-white shrink-0" />
              <span>
                2↔3{istoricShortDate && viitorShortDate ? ` (${istoricShortDate}–${viitorShortDate})` : ''}: Alb
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-violet-500 dark:border-violet-400 shrink-0" />
              <span>1↔2↔3 suprapuse: Violet</span>
            </span>
          </div>
        </div>
      )}

      <DrawLabelInfoModal
        payload={infoModalPayload}
        onClose={() => setInfoModalPayload(null)}
      />
    </section>
  );
};
