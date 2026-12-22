import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  RotateCcw,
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
import { DrawCard, type DrawCompareMatches } from './DrawCard';
import {
  DrawLabelInfoModal,
  type DrawLabelInfoPayload,
} from './DrawLabelInfoModal';

interface ComparatieTabProps {
  allDraws: Draw[];
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  config: Generator2Config;
  fixMode: boolean;
  onChangeConfig: (next: Generator2Config) => void;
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

export const ComparatieTab: React.FC<ComparatieTabProps> = ({
  allDraws,
  cutoffDraw,
  nextTargetDraw,
  config,
  fixMode,
  onChangeConfig,
}) => {
  const [view, setView] = useState<'istoric' | 'viitor' | 'both'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'both' : 'istoric'
  );
  const [selectedPanel, setSelectedPanel] = useState<'istoric' | 'viitor'>('istoric');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [infoModalPayload, setInfoModalPayload] = useState<DrawLabelInfoPayload | null>(null);
  const copyTimerRef = useRef<number | null>(null);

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

  // Always preserve chronological order: Istoric (left, older) -> Viitor (right, newer)
  // - Simulare ON:  Istoric = cutoffDraw, Viitor = nextTargetDraw
  // - Simulare OFF: Istoric = previous draw, Viitor = latest draw (cutoffDraw)
  const { istoricDraw, viitorDraw } = useMemo(() => {
    if (allDraws.length === 0) {
      return { istoricDraw: null as Draw | null, viitorDraw: null as Draw | null };
    }
    if (nextTargetDraw && cutoffDraw) {
      return { istoricDraw: cutoffDraw, viitorDraw: nextTargetDraw };
    }
    const baseDraw = cutoffDraw ?? allDraws[0];
    const baseIdx = allDraws.findIndex((d) => d.date === baseDraw.date);
    if (baseIdx >= 0 && baseIdx + 1 < allDraws.length) {
      return { istoricDraw: allDraws[baseIdx + 1], viitorDraw: baseDraw };
    }
    return { istoricDraw: baseDraw, viitorDraw: allDraws[0] ?? baseDraw };
  }, [allDraws, cutoffDraw, nextTargetDraw]);

  const istoricIndex = useMemo(
    () => (istoricDraw ? allDraws.findIndex((d) => d.date === istoricDraw.date) : -1),
    [allDraws, istoricDraw]
  );
  const viitorIndex = useMemo(
    () => (viitorDraw ? allDraws.findIndex((d) => d.date === viitorDraw.date) : -1),
    [allDraws, viitorDraw]
  );

  const istoricDrawNumber = istoricIndex >= 0 ? allDraws.length - istoricIndex : undefined;
  const viitorDrawNumber = viitorIndex >= 0 ? allDraws.length - viitorIndex : undefined;

  const commonHighlights = useMemo(() => {
    if (!istoricDraw || !viitorDraw) {
      return {
        main: [] as number[],
        euro: [] as number[],
        l1: [] as number[],
        l2: [] as number[],
        l3: [] as number[],
        matchText: null as string | null,
      };
    }
    const im = getDrawMetrics(istoricDraw);
    const vm = getDrawMetrics(viitorDraw);
    const main = intersect(istoricDraw.mainNumbers, viitorDraw.mainNumbers);
    const euro = intersect(istoricDraw.euroNumbers, viitorDraw.euroNumbers);
    const l1 = intersect(im.line1, vm.line1);
    const l2 = intersect(im.line2, vm.line2);
    const l3 = intersect(im.line3, vm.line3);
    return {
      main,
      euro,
      l1,
      l2,
      l3,
      matchText: `${main.length}+${euro.length}`,
    };
  }, [istoricDraw, viitorDraw]);

  // Compute exact same-position matches (Fix ON semantics) between Istoric and Viitor.
  // DrawCard only shows the green outer ring when an item is ALSO selected/highlighted.
  const matchedCompare = useMemo<DrawCompareMatches | undefined>(() => {
    if (!istoricDraw || !viitorDraw) return undefined;
    const im = getDrawMetrics(istoricDraw);
    const vm = getDrawMetrics(viitorDraw);

    const iSorted = [...istoricDraw.mainNumbers].sort((a, b) => a - b);
    const vSorted = [...viitorDraw.mainNumbers].sort((a, b) => a - b);
    const iLeftGap = iSorted.length === 5 ? iSorted[0] - 1 : NaN;
    const vLeftGap = vSorted.length === 5 ? vSorted[0] - 1 : NaN;
    const iRightGap = iSorted.length === 5 ? 50 - iSorted[4] : NaN;
    const vRightGap = vSorted.length === 5 ? 50 - vSorted[4] : NaN;
    const iMarginBal = Math.abs(iLeftGap - iRightGap);
    const vMarginBal = Math.abs(vLeftGap - vRightGap);
    const iGaps = iSorted.slice(1).map((n, idx) => n - iSorted[idx]);
    const vGaps = vSorted.slice(1).map((n, idx) => n - vSorted[idx]);
    const iMin = iGaps.length > 0 ? Math.min(...iGaps) : NaN;
    const vMin = vGaps.length > 0 ? Math.min(...vGaps) : NaN;
    const iMax = iGaps.length > 0 ? Math.max(...iGaps) : NaN;
    const vMax = vGaps.length > 0 ? Math.max(...vGaps) : NaN;
    const iConsec = iGaps.filter((g) => g === 1).length;
    const vConsec = vGaps.filter((g) => g === 1).length;

    const iEuroL2 = Math.abs(
      (istoricDraw.euroNumbers[1] ?? 0) - (istoricDraw.euroNumbers[0] ?? 0)
    );
    const vEuroL2 = Math.abs(
      (viitorDraw.euroNumbers[1] ?? 0) - (viitorDraw.euroNumbers[0] ?? 0)
    );
    const iHasEuroL3 =
      istoricDraw.euroNumbers[0] !== undefined && istoricDraw.euroNumbers[1] !== undefined;
    const vHasEuroL3 =
      viitorDraw.euroNumbers[0] !== undefined && viitorDraw.euroNumbers[1] !== undefined;
    const iEuroL3 = iHasEuroL3
      ? getLine3Transition(istoricDraw.euroNumbers[0], istoricDraw.euroNumbers[1])
      : NaN;
    const vEuroL3 = vHasEuroL3
      ? getLine3Transition(viitorDraw.euroNumbers[0], viitorDraw.euroNumbers[1])
      : NaN;

    const l1SumI = im.line1.reduce((acc, v) => acc + v, 0);
    const l1SumV = vm.line1.reduce((acc, v) => acc + v, 0);
    const l2SumI = im.line2.reduce((acc, v) => acc + v, 0);
    const l2SumV = vm.line2.reduce((acc, v) => acc + v, 0);
    const l3SumI = im.line3.reduce((acc, v) => acc + v, 0);
    const l3SumV = vm.line3.reduce((acc, v) => acc + v, 0);

    return {
      main: istoricDraw.mainNumbers.map((v, i) => v === viitorDraw.mainNumbers[i]),
      euro: istoricDraw.euroNumbers.map((v, i) => v === viitorDraw.euroNumbers[i]),
      line1: im.line1.map((v, i) => v === vm.line1[i]),
      euroLine1: im.euroInfo.map((info, i) => info.digitDiff === vm.euroInfo[i]?.digitDiff),
      line2: im.line2.map((v, i) => v === vm.line2[i]),
      euroLine2: iHasEuroL3 && vHasEuroL3 && iEuroL2 === vEuroL2,
      line3: im.line3.map((v, i) => v === vm.line3[i]),
      euroLine3:
        iHasEuroL3 &&
        vHasEuroL3 &&
        iEuroL3 !== iEuroL2 &&
        vEuroL3 !== vEuroL2 &&
        iEuroL3 === vEuroL3,
      line4: im.digitCounts.map((cnt, d) => cnt > 0 && vm.digitCounts[d] > 0),
      pi: im.p === vm.p,
      halves: im.lowCount === vm.lowCount,
      culori: im.culori === vm.culori,
      parityCategories: {
        PP: im.pp > 0 && im.pp === vm.pp,
        PI: im.pi > 0 && im.pi === vm.pi,
        IP: im.ip > 0 && im.ip === vm.ip,
        II: im.ii > 0 && im.ii === vm.ii,
      },
      l1Sum: l1SumI === l1SumV,
      l2Sum: l2SumI === l2SumV,
      l3Sum: l3SumI === l3SumV,
      l1Uniq: new Set(im.line1).size === new Set(vm.line1).size,
      l2Uniq: new Set(im.line2).size === new Set(vm.line2).size,
      l3Uniq: new Set(im.line3).size === new Set(vm.line3).size,
      leftGap: iLeftGap === vLeftGap,
      rightGap: iRightGap === vRightGap,
      marginBalance: iMarginBal === vMarginBal,
      l2Min: iMin === vMin,
      l2Max: iMax === vMax,
      consecutivePairs: iConsec === vConsec,
    };
  }, [istoricDraw, viitorDraw]);

  const renderInteractiveCard = (draw: Draw, drawNumber?: number) => (
    <DrawCard
      draw={draw}
      drawNumber={drawNumber}
      highlightedNumbers={searchedNums}
      highlightedEuroNumbers={searchedEuros}
      highlightedLine1Diffs={searchedLine1}
      highlightedEuroLine1Diffs={searchedEuroLine1}
      highlightedLine2Diffs={searchedLine2}
      highlightedEuroLine2Diffs={searchedEuroLine2}
      highlightedLine3Diffs={searchedLine3}
      highlightedLine4Digits={searchedLine4}
      matchedCompare={matchedCompare}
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
      highlightedAdvancedRules={config.advancedRules}
      onSelectNumber={handleSelectNumber}
      onSelectEuroNumber={handleSelectEuroNumber}
      onSelectLine1Diff={handleSelectLine1Diff}
      onSelectEuroLine1Diff={handleSelectEuroLine1Diff}
      onSelectLine2Diff={handleSelectLine2Diff}
      onSelectEuroLine2Diff={handleSelectEuroLine2Diff}
      onSelectLine3Diff={handleSelectLine3Diff}
      onSelectLine4Digit={handleSelectLine4Digit}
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
      onToggleAdvancedExactRule={handleToggleAdvancedExactRule}
      onLongPressInfo={setInfoModalPayload}
    />
  );

  const handleCopy = () => {
    if (!istoricDraw && !viitorDraw) return;
    const lines: string[] = [];
    if (istoricDraw) lines.push(formatDrawLine('Istoric', istoricDraw));
    if (viitorDraw) lines.push(formatDrawLine('Viitor', viitorDraw));
    if (commonHighlights.matchText) {
      lines.push(`Potriviri comune: ${commonHighlights.matchText}`);
    }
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

  const showIstoric = view === 'istoric' || view === 'both';
  const showViitor = view === 'viitor' || view === 'both';
  const isBoth = view === 'both';

  const istoricShortDate = istoricDraw ? formatShortDate(istoricDraw.date) : null;
  const viitorShortDate = viitorDraw ? formatShortDate(viitorDraw.date) : null;

  return (
    <section
      aria-label="Compară față în față Istoric și Viitor"
      className="rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white/85 dark:bg-[#0f172a]/90 shadow-xs overflow-hidden"
    >
      {/* Simplified Header Bar */}
      <div
        className={`flex flex-nowrap sm:flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 bg-slate-50/90 dark:bg-[#101829] ${
          !isCollapsed ? 'border-b border-slate-200/80 dark:border-[#22304a]' : ''
        }`}
      >
        <div
          role="tablist"
          aria-label="Alege panourile afișate"
          className="inline-flex flex-nowrap sm:flex-wrap items-center gap-0.5 sm:gap-1 p-0.5 rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e] min-w-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'istoric'}
            onClick={() => {
              setView('istoric');
              setSelectedPanel('istoric');
              setIsCollapsed(false);
            }}
            className={`min-h-[30px] sm:min-h-[32px] px-1.5 min-[390px]:px-2 sm:px-2.5 rounded-lg text-[11px] min-[390px]:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'istoric'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
            }`}
          >
            <History className="hidden sm:block w-3.5 h-3.5 shrink-0" />
            <span>Istoric{istoricShortDate ? ` ${istoricShortDate}` : ''}</span>
            {commonHighlights.matchText && (
              <span
                className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                  view === 'istoric'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {commonHighlights.matchText}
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
            className={`min-h-[30px] sm:min-h-[32px] px-1.5 min-[390px]:px-2 sm:px-2.5 rounded-lg text-[11px] min-[390px]:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'viitor'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300'
            }`}
          >
            <Target className="hidden sm:block w-3.5 h-3.5 shrink-0" />
            <span>Viitor{viitorShortDate ? ` ${viitorShortDate}` : ''}</span>
            {commonHighlights.matchText && (
              <span
                className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                  view === 'viitor'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {commonHighlights.matchText}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={view === 'both'}
            onClick={() => {
              setView('both');
              setIsCollapsed(false);
            }}
            className={`hidden lg:inline-flex min-h-[32px] px-2.5 rounded-lg text-xs font-bold items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'both'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300'
            }`}
          >
            <span>Ambele</span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto">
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
            disabled={!istoricDraw && !viitorDraw}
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

      {/* Side-by-side Interactive Comparison Cards (wired directly to Generator rules & Fix ON/OFF) */}
      {!isCollapsed && (
        <div
          className={
            isBoth
              ? 'p-2.5 sm:p-3.5 grid grid-cols-1 lg:grid-cols-2 gap-3'
              : 'p-2.5 sm:p-3.5'
          }
        >
          {showIstoric && (
            <div
              onPointerDownCapture={() => setSelectedPanel('istoric')}
              className={`rounded-xl p-3 sm:p-4 flex flex-col items-center transition-[border-color,box-shadow,background-color] duration-200 ${
                isBoth && selectedPanel === 'istoric'
                  ? 'border border-emerald-400 dark:border-emerald-300 bg-emerald-50/55 dark:bg-emerald-950/25 ring-2 ring-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.42)]'
                  : 'border border-emerald-500/35 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/10 hover:border-emerald-500/60'
              }`}
            >
              {istoricDraw ? (
                <div className="w-full max-w-[460px]">
                  {renderInteractiveCard(istoricDraw, istoricDrawNumber)}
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
              className={`rounded-xl p-3 sm:p-4 flex flex-col items-center transition-[border-color,box-shadow,background-color] duration-200 ${
                isBoth && selectedPanel === 'viitor'
                  ? 'border border-amber-400 dark:border-amber-300 bg-amber-50/55 dark:bg-amber-950/25 ring-2 ring-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.42)]'
                  : 'border border-amber-400/45 dark:border-amber-500/35 bg-amber-50/30 dark:bg-amber-950/10 hover:border-amber-400/75'
              }`}
            >
              {viitorDraw ? (
                <div className="w-full max-w-[460px]">
                  {renderInteractiveCard(viitorDraw, viitorDrawNumber)}
                </div>
              ) : (
                <p className="py-10 text-sm text-slate-500 dark:text-slate-400">
                  Nicio extragere disponibilă.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <DrawLabelInfoModal
        payload={infoModalPayload}
        onClose={() => setInfoModalPayload(null)}
      />
    </section>
  );
};
