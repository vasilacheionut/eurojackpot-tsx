import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  X,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Pin,
  PinOff,
} from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
  HeaderQuickFilters,
  ParityCategory,
  PositionalFilters,
  SavedNumberListPreset,
} from '../types/eurojackpot';
import {
  formatAdvancedRuleLabel,
  formatEuroSearchMatchModeLabel,
  formatPositionalSlotsLabel,
  formatSearchMatchModeLabel,
  getActiveRuleEntries,
  hasActiveHeaderQuickFilters,
  hasActivePositionalFilters,
  parseAbsValues,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  shouldAutoEnableLine4Exact,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';
import { DrawRulerRow } from './DrawRulerRow';
import type {
  ExtrageriViewMode,
  RulerEliminatedMode,
  RulerMatrixCells,
  RulerNumbersMode,
  RulerType,
} from './SettingsModal';
import {
  DrawLabelInfoModal,
  type DrawLabelInfoPayload,
} from './DrawLabelInfoModal';
import type {
  BlockGapFilter,
  BlockGapLayer,
  BlockGapSide,
  ClickedSlotHint,
} from '../hooks/useExtrageriFilters';

interface ExtrageriTabProps {
  allDraws: Draw[];
  filteredDraws: Draw[];
  availableYears: number[];
  selectedYear: string;
  fixMode: boolean;
  viewMode?: ExtrageriViewMode;
  mobileSnap?: boolean;
  rulerType?: RulerType;
  rulerShowMidline?: boolean;
  rulerNumbersMode?: RulerNumbersMode;
  rulerMatrixCells?: RulerMatrixCells;
  rulerEliminatedMode?: RulerEliminatedMode;
  onChangeRulerEliminatedMode?: (mode: RulerEliminatedMode) => void;
  rulerShowPI?: boolean;
  stickyMainNumbers?: boolean;
  searchNumber: string;
  searchMatchMode: SearchMatchMode;
  searchEuro: string;
  euroMatchMode: EuroSearchMatchMode;
  searchLine1: string;
  line1MatchMode: SearchMatchMode;
  searchEuroLine1: string;
  euroLine1MatchMode: EuroSearchMatchMode;
  searchLine2: string;
  line2MatchMode: SearchMatchMode;
  searchEuroLine2: string;
  searchLine3: string;
  line3MatchMode: SearchMatchMode;
  searchLine4: string;
  line4MatchMode: SearchMatchMode;
  line4Exact: boolean;
  posFilters: PositionalFilters;
  headerFilters: HeaderQuickFilters;
  advancedRules: AdvancedFilterRules;
  blockGapFilters?: BlockGapFilter[];
  savedNumberPresets: SavedNumberListPreset[];
  isLoading: boolean;
  onYearChange: (year: string) => void;
  onNumberChange: (numStr: string, slotHint?: ClickedSlotHint) => void;
  onEuroChange: (euroStr: string, slotHint?: ClickedSlotHint) => void;
  onLine1Change: (l1Str: string, slotHint?: ClickedSlotHint) => void;
  onEuroLine1Change: (euroL1Str: string, slotHint?: ClickedSlotHint) => void;
  onLine2Change: (l2Str: string, slotHint?: ClickedSlotHint) => void;
  onEuroLine2Change: (euroL2Str: string, slotHint?: ClickedSlotHint) => void;
  onLine3Change: (l3Str: string, slotHint?: ClickedSlotHint) => void;
  onLine4Change: (l4Str: string) => void;
  onLine4ExactChange: (exact: boolean) => void;
  searchAbs?: string;
  absMatchMode?: SearchMatchMode;
  absExact?: boolean;
  onAbsChange?: (vaStr: string) => void;
  onAbsExactChange?: (exact: boolean) => void;
  onToggleFixSlot: (
    field: keyof PositionalFilters,
    index: number,
    value: number
  ) => void;
  onClearPositionalField: (field: keyof PositionalFilters) => void;
  onToggleFieldExact: (field: keyof PositionalFilters, exact: boolean) => void;
  onHeaderFiltersChange: (next: HeaderQuickFilters) => void;
  onOpenNumbersModal: () => void;
  onOpenAdvancedModal: () => void;
  onRemoveAdvancedRule: (key: AdvancedFilterRuleKey) => void;
  onToggleAdvancedExactRule?: (key: AdvancedFilterRuleKey, value: number) => void;
  onToggleBlockGapFilter?: (
    blockIndex: number,
    side: BlockGapSide,
    value: number | null,
    layer?: BlockGapLayer
  ) => void;
  onClearBlockGapFilters?: () => void;
  onResetFilters: () => void;
  markedNumbers?: number[];
  onClearMarkedNumbers?: () => void;
}

const PAGE_SIZE = 60;

type LineGroupId = 'L1' | 'L2' | 'L3';

const LINE_GROUP_ORDER: LineGroupId[] = ['L1', 'L2', 'L3'];

const getAdvRuleLineGroup = (key: AdvancedFilterRuleKey): LineGroupId | null => {
  if (key === 'l1' || key === 'euroL1' || key === 'l1Sum' || key === 'l1Distinct') return 'L1';
  if (
    key === 'l2' ||
    key === 'euroL2' ||
    key === 'l2Sum' ||
    key === 'l2Distinct' ||
    key === 'l2Min' ||
    key === 'l2Max' ||
    key === 'consecutivePairs' ||
    key === 'leftGap' ||
    key === 'rightGap' ||
    key === 'marginBalance'
  ) {
    return 'L2';
  }
  if (key === 'l3' || key === 'euroL3' || key === 'l3Sum' || key === 'l3Distinct') return 'L3';
  return null;
};

const LINE_GROUP_META: Record<
  LineGroupId,
  { badge: string; chip: string; box: string }
> = {
  L1: {
    badge: 'bg-violet-600 text-white',
    chip: 'border-violet-500/35 bg-violet-50 dark:bg-violet-950/45 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/55',
    box: 'border-violet-500/25 bg-violet-50/45 dark:bg-violet-950/15',
  },
  L2: {
    badge: 'bg-blue-600 text-white',
    chip: 'border-blue-500/35 bg-blue-50 dark:bg-blue-950/45 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/55',
    box: 'border-blue-500/25 bg-blue-50/45 dark:bg-blue-950/15',
  },
  L3: {
    badge: 'bg-orange-600 text-white',
    chip: 'border-orange-500/35 bg-orange-50 dark:bg-orange-950/45 text-orange-800 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-orange-900/55',
    box: 'border-orange-500/25 bg-orange-50/45 dark:bg-orange-950/15',
  },
};

export const ExtrageriTab: React.FC<ExtrageriTabProps> = React.memo(({
  allDraws,
  filteredDraws,
  availableYears,
  selectedYear,
  fixMode,
  viewMode = 'full',
  mobileSnap = true,
  rulerType = 'standard',
  rulerShowMidline = true,
  rulerNumbersMode = 'off',
  rulerMatrixCells = 'dots',
  rulerEliminatedMode = 'always',
  onChangeRulerEliminatedMode,
  rulerShowPI = true,
  stickyMainNumbers = true,
  searchNumber,
  searchMatchMode,
  searchEuro,
  euroMatchMode,
  searchLine1,
  line1MatchMode,
  searchEuroLine1,
  euroLine1MatchMode,
  searchLine2,
  line2MatchMode,
  searchEuroLine2,
  searchLine3,
  line3MatchMode,
  searchLine4,
  line4MatchMode,
  line4Exact,
  posFilters,
  headerFilters,
  advancedRules,
  blockGapFilters = [],
  savedNumberPresets,
  isLoading,
  onYearChange,
  onNumberChange,
  onEuroChange,
  onLine1Change,
  onEuroLine1Change,
  onLine2Change,
  onEuroLine2Change,
  onLine3Change,
  onLine4Change,
  onLine4ExactChange,
  searchAbs = '',
  absMatchMode = 'all',
  absExact = false,
  onAbsChange,
  onAbsExactChange,
  onToggleFixSlot,
  onClearPositionalField,
  onToggleFieldExact,
  onHeaderFiltersChange,
  onOpenNumbersModal,
  onOpenAdvancedModal,
  onRemoveAdvancedRule,
  onToggleAdvancedExactRule,
  onToggleBlockGapFilter,
  onClearBlockGapFilters,
  onResetFilters,
  markedNumbers = [],
  onClearMarkedNumbers,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isMobileRulesCollapsed, setIsMobileRulesCollapsed] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeDrawDate, setActiveDrawDate] = useState<string | null>(null);
  const [infoModalPayload, setInfoModalPayload] = useState<DrawLabelInfoPayload | null>(null);
  const [previewDraw, setPreviewDraw] = useState<Draw | null>(null);
  const pinnedClickRef = useRef<{
    date: string;
    scrollY: number;
    rowTopDate: string | null;
  } | null>(null);
  const cardsGridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('extrageri-snap', mobileSnap && viewMode === 'full');
    root.classList.toggle('extrageri-ruler-snap', mobileSnap && viewMode === 'ruler');
    return () => {
      root.classList.remove('extrageri-snap', 'extrageri-ruler-snap');
    };
  }, [mobileSnap, viewMode]);

  useEffect(() => {
    if (!previewDraw) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDraw(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDraw]);

  const getStickyRowDates = useCallback((): string[] => {
    const grid = cardsGridRef.current;
    if (!grid) return [];
    const isPortraitBarsHidden =
      document.documentElement.classList.contains('portrait-hide-bars') &&
      window.innerWidth < 768;
    const isLandscapeBarsHidden =
      document.documentElement.classList.contains('landscape-hide-bars') &&
      window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
    const stickyLine = isLandscapeBarsHidden
      ? window.innerWidth >= 768
        ? 64
        : 48
      : isPortraitBarsHidden
        ? 94
        : window.innerWidth >= 768
          ? 167
          : 137;
    const minBottom = stickyLine + 44;
    const articles = grid.querySelectorAll<HTMLElement>('[data-draw-date]');
    let bestTop = Infinity;
    let bestDist = Infinity;
    const spanningDates: string[] = [];

    articles.forEach((el) => {
      const date = el.dataset.drawDate;
      if (!date) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < minBottom) return;
      if (rect.top <= stickyLine + 24) {
        spanningDates.push(date);
        return;
      }
      const dist = rect.top - stickyLine;
      if (dist < bestDist - 8) {
        bestDist = dist;
        bestTop = rect.top;
      }
    });

    if (spanningDates.length > 0) return spanningDates;

    // At the very top before the first card crosses the sticky line, pick the top row
    if (bestTop !== Infinity) {
      const topRowDates: string[] = [];
      articles.forEach((el) => {
        const date = el.dataset.drawDate;
        if (!date) return;
        const rect = el.getBoundingClientRect();
        if (Math.abs(rect.top - bestTop) <= 12) {
          topRowDates.push(date);
        }
      });
      return topRowDates;
    }

    return [];
  }, []);

  const handleActivateDraw = useCallback(
    (date: string) => {
      setActiveDrawDate(date);
      const rowDates = getStickyRowDates();
      pinnedClickRef.current = {
        date,
        scrollY: window.scrollY,
        rowTopDate: rowDates[0] ?? null,
      };
    },
    [getStickyRowDates]
  );

  useEffect(() => {
    let rafId: number | null = null;

    const syncActiveCardOnScroll = () => {
      setIsScrolled(window.scrollY > 6);
      if (window.innerWidth >= 1024) return;
      const rowDates = getStickyRowDates();
      if (rowDates.length === 0) return;

      const pinned = pinnedClickRef.current;
      if (pinned) {
        const stillInRow = rowDates.includes(pinned.date);
        const scrollDelta = Math.abs(window.scrollY - pinned.scrollY);
        const sameTopRow = rowDates[0] === pinned.rowTopDate;
        if (stillInRow || scrollDelta < 90 || sameTopRow) {
          return;
        }
        pinnedClickRef.current = null;
      }

      const nextDate = rowDates[0];
      setActiveDrawDate((prev) => (prev === nextDate ? prev : nextDate));
    };

    const handleScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncActiveCardOnScroll();
      });
    };

    syncActiveCardOnScroll();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [getStickyRowDates, filteredDraws]);

  useEffect(() => {
    if (
      activeDrawDate &&
      !filteredDraws.slice(0, visibleCount).some((d) => d.date === activeDrawDate)
    ) {
      pinnedClickRef.current = null;
      if (window.innerWidth < 1024) {
        const rowDates = getStickyRowDates();
        setActiveDrawDate(rowDates[0] ?? null);
      } else {
        setActiveDrawDate(null);
      }
    }
  }, [activeDrawDate, filteredDraws, visibleCount, getStickyRowDates]);

  const drawNumberByDate = useMemo(() => {
    const map = new Map<string, number>();
    const total = allDraws.length;
    allDraws.forEach((d, idx) => {
      map.set(d.date, total - idx);
    });
    return map;
  }, [allDraws]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedYear,
    searchNumber,
    searchMatchMode,
    searchEuro,
    euroMatchMode,
    searchLine1,
    line1MatchMode,
    searchEuroLine1,
    euroLine1MatchMode,
    searchLine2,
    line2MatchMode,
    searchEuroLine2,
    searchLine3,
    line3MatchMode,
    searchLine4,
    line4MatchMode,
    line4Exact,
    posFilters,
    headerFilters,
    advancedRules,
    filteredDraws.length,
  ]);

  const activeEntries = useMemo(
    () => getActiveRuleEntries(advancedRules),
    [advancedRules]
  );
  const activeAdvCount = activeEntries.length;
  const searchedNums = useMemo(() => parsePoolNumbers(searchNumber), [searchNumber]);
  const searchedEuros = useMemo(() => parseEuroNumbers(searchEuro), [searchEuro]);
  const searchedLine1 = useMemo(() => parseDigitDiffs(searchLine1), [searchLine1]);
  const searchedEuroLine1 = useMemo(
    () => parseDigitDiffs(searchEuroLine1),
    [searchEuroLine1]
  );
  const searchedLine2 = useMemo(() => parseLine2MainDiffs(searchLine2), [searchLine2]);
  const searchedEuroLine2 = useMemo(
    () => parseLine2EuroDiffs(searchEuroLine2),
    [searchEuroLine2]
  );
  const searchedLine3 = useMemo(() => parseDigitDiffs(searchLine3), [searchLine3]);
  const searchedLine4 = useMemo(() => parseDigitDiffs(searchLine4), [searchLine4]);
  const searchedAbs = useMemo(() => parseAbsValues(searchAbs), [searchAbs]);

  const highlightedParityCategoryCounts = useMemo(
    () => ({
      PP: headerFilters.ppCounts,
      PI: headerFilters.piCounts,
      IP: headerFilters.ipCounts,
      II: headerFilters.iiCounts,
    }),
    [
      headerFilters.ppCounts,
      headerFilters.piCounts,
      headerFilters.ipCounts,
      headerFilters.iiCounts,
    ]
  );

  const hasPosMain = useMemo(() => posFilters.main.some((v) => v !== null), [posFilters.main]);
  const hasPosEuro = useMemo(() => posFilters.euro.some((v) => v !== null), [posFilters.euro]);
  const hasPosLine1 = useMemo(() => posFilters.line1.some((v) => v !== null), [posFilters.line1]);
  const hasPosEuroLine1 = useMemo(
    () => posFilters.euroLine1.some((v) => v !== null),
    [posFilters.euroLine1]
  );
  const hasPosLine2 = useMemo(() => posFilters.line2.some((v) => v !== null), [posFilters.line2]);
  const hasPosEuroLine2 = useMemo(
    () => posFilters.euroLine2.some((v) => v !== null),
    [posFilters.euroLine2]
  );
  const hasPosLine3 = useMemo(() => posFilters.line3.some((v) => v !== null), [posFilters.line3]);

  const toggleMainBall = useCallback(
    (num: number, idx: number) => {
      const usePos = hasPosMain || (searchedNums.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('main', idx, num);
        return;
      }
      const alreadySelected = searchedNums.includes(num);
      const next = alreadySelected
        ? searchedNums.filter((n) => n !== num)
        : [...searchedNums, num].sort((a, b) => a - b);
      onNumberChange(next.join(', '), { index: idx, value: num, added: !alreadySelected });
    },
    [fixMode, hasPosMain, searchedNums, onNumberChange, onToggleFixSlot]
  );

  const toggleEuroBall = useCallback(
    (num: number, idx: number) => {
      const usePos = hasPosEuro || (searchedEuros.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('euro', idx, num);
        return;
      }
      const alreadySelected = searchedEuros.includes(num);
      const next = alreadySelected
        ? searchedEuros.filter((n) => n !== num)
        : [...searchedEuros, num].sort((a, b) => a - b);
      onEuroChange(next.join(', '), { index: idx, value: num, added: !alreadySelected });
    },
    [fixMode, hasPosEuro, searchedEuros, onEuroChange, onToggleFixSlot]
  );

  const toggleMainLine1Ball = useCallback(
    (diff: number, idx: number) => {
      const usePos = hasPosLine1 || (searchedLine1.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('line1', idx, diff);
        return;
      }
      const alreadySelected = searchedLine1.includes(diff);
      const next = alreadySelected
        ? searchedLine1.filter((d) => d !== diff)
        : [...searchedLine1, diff].sort((a, b) => a - b);
      onLine1Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, hasPosLine1, searchedLine1, onLine1Change, onToggleFixSlot]
  );

  const toggleEuroLine1Ball = useCallback(
    (diff: number, idx: number) => {
      const usePos = hasPosEuroLine1 || (searchedEuroLine1.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('euroLine1', idx, diff);
        return;
      }
      const alreadySelected = searchedEuroLine1.includes(diff);
      const next = alreadySelected
        ? searchedEuroLine1.filter((d) => d !== diff)
        : [...searchedEuroLine1, diff].sort((a, b) => a - b);
      onEuroLine1Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, hasPosEuroLine1, searchedEuroLine1, onEuroLine1Change, onToggleFixSlot]
  );

  const toggleMainLine2Ball = useCallback(
    (diff: number, idx: number) => {
      const usePos = hasPosLine2 || (searchedLine2.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('line2', idx, diff);
        return;
      }
      const alreadySelected = searchedLine2.includes(diff);
      const next = alreadySelected
        ? searchedLine2.filter((d) => d !== diff)
        : [...searchedLine2, diff].sort((a, b) => a - b);
      onLine2Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, hasPosLine2, searchedLine2, onLine2Change, onToggleFixSlot]
  );

  const toggleEuroLine2Ball = useCallback(
    (diff: number) => {
      const usePos = hasPosEuroLine2 || (searchedEuroLine2.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('euroLine2', 0, diff);
        return;
      }
      const alreadySelected = searchedEuroLine2.includes(diff);
      const next = alreadySelected
        ? searchedEuroLine2.filter((d) => d !== diff)
        : [...searchedEuroLine2, diff].sort((a, b) => a - b);
      onEuroLine2Change(next.join(', '), { index: 0, value: diff, added: !alreadySelected });
    },
    [fixMode, hasPosEuroLine2, searchedEuroLine2, onEuroLine2Change, onToggleFixSlot]
  );

  const toggleMainLine3Ball = useCallback(
    (diff: number, idx: number) => {
      const usePos = hasPosLine3 || (searchedLine3.length === 0 && fixMode);
      if (usePos) {
        onToggleFixSlot('line3', idx, diff);
        return;
      }
      const alreadySelected = searchedLine3.includes(diff);
      const next = alreadySelected
        ? searchedLine3.filter((d) => d !== diff)
        : [...searchedLine3, diff].sort((a, b) => a - b);
      onLine3Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, hasPosLine3, searchedLine3, onLine3Change, onToggleFixSlot]
  );

  const toggleMainLine4Digit = useCallback(
    (digit: number, drawPresentDigits?: number[]) => {
      const next = searchedLine4.includes(digit)
        ? searchedLine4.filter((d) => d !== digit)
        : [...searchedLine4, digit].sort((a, b) => a - b);
      onLine4Change(next.join(', '));
      if (next.length === 0) {
        onLine4ExactChange(false);
      } else if (fixMode) {
        onLine4ExactChange(shouldAutoEnableLine4Exact(next, drawPresentDigits));
      }
    },
    [fixMode, searchedLine4, onLine4Change, onLine4ExactChange]
  );

  const toggleMainAbsValue = useCallback(
    (val: number, drawPresentValues?: number[]) => {
      if (!onAbsChange) return;
      const next = searchedAbs.includes(val)
        ? searchedAbs.filter((v) => v !== val)
        : [...searchedAbs, val].sort((a, b) => a - b);
      onAbsChange(next.join(', '));
      if (onAbsExactChange) {
        if (next.length === 0) {
          onAbsExactChange(false);
        } else if (fixMode) {
          onAbsExactChange(shouldAutoEnableLine4Exact(next, drawPresentValues));
        }
      }
    },
    [fixMode, searchedAbs, onAbsChange, onAbsExactChange]
  );

  const toggleHeaderCount = useCallback(
    (key: keyof HeaderQuickFilters, value: number) => {
      const cur = headerFilters[key];
      const next = cur.includes(value)
        ? cur.filter((v) => v !== value)
        : [...cur, value].sort((a, b) => a - b);
      onHeaderFiltersChange({ ...headerFilters, [key]: next });
    },
    [headerFilters, onHeaderFiltersChange]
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

  const toggleParityCategoryCount = useCallback(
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

  const mainSelectionChipLabel =
    searchedNums.length === 1
      ? `Nr. ${searchedNums[0]}`
      : searchedNums.length <= 5
        ? searchMatchMode === 'all' || (searchedNums.length === 5 && searchMatchMode === 'min5')
          ? `Nr. ${searchedNums.join(',')}`
          : `Nr. ${searchedNums.join(',')} (${formatSearchMatchModeLabel(searchMatchMode)})`
        : `${searchedNums.length} nr. (${formatSearchMatchModeLabel(searchMatchMode)})`;

  const euroSelectionChipLabel =
    searchedEuros.length === 1
      ? `Euro ${searchedEuros[0]}`
      : searchedEuros.length <= 2
        ? euroMatchMode === 'all'
          ? `Euro ${searchedEuros.join(',')}`
          : `Euro ${searchedEuros.join(',')} (${formatEuroSearchMatchModeLabel(euroMatchMode)})`
        : `${searchedEuros.length} Euro (${formatEuroSearchMatchModeLabel(
            euroMatchMode === 'all' ? 'min2' : euroMatchMode
          )})`;

  const line1ChipLabel =
    searchedLine1.length === 1
      ? `L1: ${searchedLine1[0]}`
      : searchedLine1.length <= 5
        ? line1MatchMode === 'all' || (searchedLine1.length === 5 && line1MatchMode === 'min5')
          ? `L1: ${searchedLine1.join(',')}`
          : `L1: ${searchedLine1.join(',')} (${formatSearchMatchModeLabel(line1MatchMode)})`
        : `L1: ${searchedLine1.length} dif. (${formatSearchMatchModeLabel(line1MatchMode)})`;

  const euroLine1ChipLabel =
    searchedEuroLine1.length === 1
      ? `L1 Euro: ${searchedEuroLine1[0]}`
      : searchedEuroLine1.length <= 2
        ? euroLine1MatchMode === 'all'
          ? `L1 Euro: ${searchedEuroLine1.join(',')}`
          : `L1 Euro: ${searchedEuroLine1.join(',')} (${formatEuroSearchMatchModeLabel(
              euroLine1MatchMode
            )})`
        : `L1 Euro: ${searchedEuroLine1.length} dif. (${formatEuroSearchMatchModeLabel(
            euroLine1MatchMode === 'all' ? 'min2' : euroLine1MatchMode
          )})`;

  const line2ChipLabel =
    searchedLine2.length === 1
      ? `L2: ${searchedLine2[0]}`
      : searchedLine2.length <= 4
        ? line2MatchMode === 'all' || (searchedLine2.length === 4 && line2MatchMode === 'min4')
          ? `L2: ${searchedLine2.join(',')}`
          : `L2: ${searchedLine2.join(',')} (${formatSearchMatchModeLabel(line2MatchMode)})`
        : `L2: ${searchedLine2.length} dif. (${formatSearchMatchModeLabel(
            line2MatchMode === 'all' ? 'min2' : line2MatchMode
          )})`;

  const euroLine2ChipLabel =
    searchedEuroLine2.length === 1
      ? `L2 Euro: ${searchedEuroLine2[0]}`
      : `L2 Euro: ${searchedEuroLine2.join(',')} (≥1)`;

  const line3ChipLabel =
    searchedLine3.length === 1
      ? `L3: ${searchedLine3[0]}`
      : searchedLine3.length <= 4
        ? line3MatchMode === 'all' || (searchedLine3.length === 4 && line3MatchMode === 'min4')
          ? `L3: ${searchedLine3.join(',')}`
          : `L3: ${searchedLine3.join(',')} (${formatSearchMatchModeLabel(line3MatchMode)})`
        : `L3: ${searchedLine3.length} dif. (${formatSearchMatchModeLabel(
            line3MatchMode === 'all' ? 'min2' : line3MatchMode
          )})`;

  const line4ChipLabel =
    line4Exact && searchedLine4.length > 0
      ? `L4 Fix: ${searchedLine4.join(',')}`
      : searchedLine4.length === 1
      ? `L4: ${searchedLine4[0]}`
      : searchedLine4.length <= 5
        ? line4MatchMode === 'all' || (searchedLine4.length === 5 && line4MatchMode === 'min5')
          ? `L4: ${searchedLine4.join(',')}`
          : `L4: ${searchedLine4.join(',')} (${formatSearchMatchModeLabel(line4MatchMode)})`
        : `L4: ${searchedLine4.length} cif.${
            line4MatchMode !== 'all'
              ? ` (${formatSearchMatchModeLabel(line4MatchMode)})`
              : ''
          }`;

  const activePosItems: Array<{
    field: keyof PositionalFilters;
    prefix: string;
    slots: Array<number | null>;
  }> = [
    { field: 'main', prefix: 'Nr. Fix', slots: posFilters.main },
    { field: 'euro', prefix: 'Euro Fix', slots: posFilters.euro },
    { field: 'line1', prefix: 'L1 Fix', slots: posFilters.line1 },
    { field: 'euroLine1', prefix: 'L1 Euro Fix', slots: posFilters.euroLine1 },
    { field: 'line2', prefix: 'L2 Fix', slots: posFilters.line2 },
    { field: 'euroLine2', prefix: 'L2 Euro Fix', slots: posFilters.euroLine2 },
    { field: 'line3', prefix: 'L3 Fix', slots: posFilters.line3 },
  ].filter((item) => item.slots.some((v) => v !== null)) as Array<{
    field: keyof PositionalFilters;
    prefix: string;
    slots: Array<number | null>;
  }>;

  const newest = allDraws[0]?.date;
  const oldest = allDraws[allDraws.length - 1]?.date;
  const visibleDraws = filteredDraws.slice(0, visibleCount);
  const hasMore = visibleCount < filteredDraws.length;
  const hasQuickNumberSelection =
    searchedNums.length > 0 ||
    searchedEuros.length > 0 ||
    searchedLine1.length > 0 ||
    searchedEuroLine1.length > 0 ||
    searchedLine2.length > 0 ||
    searchedEuroLine2.length > 0 ||
    searchedLine3.length > 0 ||
    searchedLine4.length > 0 ||
    searchedAbs.length > 0 ||
    hasActivePositionalFilters(posFilters) ||
    hasActiveHeaderQuickFilters(headerFilters);
  const hasAnyFilterActive =
    selectedYear !== 'all' ||
    hasQuickNumberSelection ||
    activeAdvCount > 0 ||
    blockGapFilters.length > 0;
  const showConfirmReset = confirmResetOpen && hasAnyFilterActive;

  const collapsedActiveParts: string[] = [];
  for (const item of activePosItems) {
    collapsedActiveParts.push(
      `${item.prefix}: ${formatPositionalSlotsLabel(item.slots)}`
    );
  }
  if (searchedNums.length > 0) {
    collapsedActiveParts.push(
      searchedNums.length >= 2
        ? `${searchedNums.length} nr. (${formatSearchMatchModeLabel(
            searchedNums.length === 5 && searchMatchMode === 'all' ? 'min5' : searchMatchMode
          )})`
        : `Nr. ${searchedNums[0]}`
    );
  }
  if (searchedEuros.length > 0) {
    collapsedActiveParts.push(
      searchedEuros.length >= 2
        ? `${searchedEuros.length} Euro (${formatEuroSearchMatchModeLabel(
            searchedEuros.length >= 3 && euroMatchMode === 'all'
              ? 'min2'
              : euroMatchMode
          )})`
        : `Euro ${searchedEuros[0]}`
    );
  }
  if (searchedLine1.length > 0) {
    collapsedActiveParts.push(
      searchedLine1.length >= 2
        ? `L1 ${searchedLine1.length} dif. (${formatSearchMatchModeLabel(
            searchedLine1.length === 5 && line1MatchMode === 'all' ? 'min5' : line1MatchMode
          )})`
        : `L1: ${searchedLine1[0]}`
    );
  }
  if (searchedEuroLine1.length > 0) {
    collapsedActiveParts.push(
      searchedEuroLine1.length >= 2
        ? `L1 Euro ${searchedEuroLine1.length} dif. (${formatEuroSearchMatchModeLabel(
            searchedEuroLine1.length >= 3 && euroLine1MatchMode === 'all'
              ? 'min2'
              : euroLine1MatchMode
          )})`
        : `L1 Euro: ${searchedEuroLine1[0]}`
    );
  }
  if (searchedLine2.length > 0) {
    collapsedActiveParts.push(
      searchedLine2.length >= 2
        ? `L2 ${searchedLine2.length} dif. (${formatSearchMatchModeLabel(
            searchedLine2.length === 4 && line2MatchMode === 'all' ? 'min4' : line2MatchMode
          )})`
        : `L2: ${searchedLine2[0]}`
    );
  }
  if (searchedEuroLine2.length > 0) {
    collapsedActiveParts.push(
      searchedEuroLine2.length >= 2
        ? `L2 Euro ${searchedEuroLine2.length} dif. (≥1)`
        : `L2 Euro: ${searchedEuroLine2[0]}`
    );
  }
  if (searchedLine3.length > 0) {
    collapsedActiveParts.push(
      searchedLine3.length >= 2
        ? `L3 ${searchedLine3.length} dif. (${formatSearchMatchModeLabel(
            searchedLine3.length === 4 && line3MatchMode === 'all' ? 'min4' : line3MatchMode
          )})`
        : `L3: ${searchedLine3[0]}`
    );
  }
  if (searchedLine4.length > 0) {
    collapsedActiveParts.push(
      line4Exact
        ? `L4 Fix: ${searchedLine4.join(',')}`
        : searchedLine4.length >= 2
          ? `L4 ${searchedLine4.length} cif. (${formatSearchMatchModeLabel(
              searchedLine4.length === 5 && line4MatchMode === 'min5' ? 'all' : line4MatchMode
            )})`
          : `L4: ${searchedLine4[0]}`
    );
  }
  if (searchedAbs.length > 0) {
    collapsedActiveParts.push(
      absExact
        ? `VA Fix: ${searchedAbs.join(',')}`
        : searchedAbs.length >= 2
          ? `VA ${searchedAbs.length} val. (${formatSearchMatchModeLabel(
              searchedAbs.length === 5 && absMatchMode === 'min5' ? 'all' : absMatchMode
            )})`
          : `VA: ${searchedAbs[0]}`
    );
  }
  if (headerFilters.piEvenCounts.length > 0) {
    collapsedActiveParts.push(
      headerFilters.piEvenCounts.length === 1
        ? `${headerFilters.piEvenCounts[0]}P·${5 - headerFilters.piEvenCounts[0]}I`
        : `P/I (${headerFilters.piEvenCounts.length})`
    );
  }
  if (headerFilters.halvesLowCounts.length > 0) {
    collapsedActiveParts.push(
      headerFilters.halvesLowCounts.length === 1
        ? `1–25:${headerFilters.halvesLowCounts[0]}·26–50:${5 - headerFilters.halvesLowCounts[0]}`
        : `Jum. (${headerFilters.halvesLowCounts.length})`
    );
  }
  if (headerFilters.culoriCounts.length > 0) {
    collapsedActiveParts.push(
      headerFilters.culoriCounts.length === 1
        ? `Culori ${headerFilters.culoriCounts[0]}/4`
        : `Culori (${headerFilters.culoriCounts.join(',')})`
    );
  }
  if (headerFilters.ppCounts.length > 0) {
    collapsedActiveParts.push(`PP: ${headerFilters.ppCounts.join(',')}`);
  }
  if (headerFilters.piCounts.length > 0) {
    collapsedActiveParts.push(`PI: ${headerFilters.piCounts.join(',')}`);
  }
  if (headerFilters.ipCounts.length > 0) {
    collapsedActiveParts.push(`IP: ${headerFilters.ipCounts.join(',')}`);
  }
  if (headerFilters.iiCounts.length > 0) {
    collapsedActiveParts.push(`II: ${headerFilters.iiCounts.join(',')}`);
  }
  if (headerFilters.l1Sums.length > 0) {
    collapsedActiveParts.push(`L1 Σ: ${headerFilters.l1Sums.join(',')}`);
  }
  if (headerFilters.l1Uniques.length > 0) {
    collapsedActiveParts.push(`L1 U: ${headerFilters.l1Uniques.join(',')}`);
  }
  if (headerFilters.l2Sums.length > 0) {
    collapsedActiveParts.push(`L2 Σ: ${headerFilters.l2Sums.join(',')}`);
  }
  if (headerFilters.l2Uniques.length > 0) {
    collapsedActiveParts.push(`L2 U: ${headerFilters.l2Uniques.join(',')}`);
  }
  if (headerFilters.l3Sums.length > 0) {
    collapsedActiveParts.push(`L3 Σ: ${headerFilters.l3Sums.join(',')}`);
  }
  if (headerFilters.l3Uniques.length > 0) {
    collapsedActiveParts.push(`L3 U: ${headerFilters.l3Uniques.join(',')}`);
  }
  if (headerFilters.bDigitSums.length > 0) {
    collapsedActiveParts.push(`B Σ: ${headerFilters.bDigitSums.join(',')}`);
  }
  if (selectedYear !== 'all') {
    collapsedActiveParts.push(`An ${selectedYear}`);
  }
  if (activeAdvCount > 0) {
    collapsedActiveParts.push(
      activeAdvCount === 1 ? '1 filtru' : `${activeAdvCount} filtre`
    );
  }

  const lineSummaryFilterCount =
    (headerFilters.l1Sums.length > 0 ? 1 : 0) +
    (headerFilters.l1Uniques.length > 0 ? 1 : 0) +
    (headerFilters.l2Sums.length > 0 ? 1 : 0) +
    (headerFilters.l2Uniques.length > 0 ? 1 : 0) +
    (headerFilters.l3Sums.length > 0 ? 1 : 0) +
    (headerFilters.l3Uniques.length > 0 ? 1 : 0);

  const totalActiveFilterCount =
    activeAdvCount +
    (selectedYear !== 'all' ? 1 : 0) +
    activePosItems.length +
    (searchedNums.length > 0 ? 1 : 0) +
    (searchedEuros.length > 0 ? 1 : 0) +
    (searchedLine1.length > 0 ? 1 : 0) +
    (searchedEuroLine1.length > 0 ? 1 : 0) +
    (searchedLine2.length > 0 ? 1 : 0) +
    (searchedEuroLine2.length > 0 ? 1 : 0) +
    (searchedLine3.length > 0 ? 1 : 0) +
    (searchedLine4.length > 0 ? 1 : 0) +
    (headerFilters.piEvenCounts.length > 0 ? 1 : 0) +
    (headerFilters.halvesLowCounts.length > 0 ? 1 : 0) +
    (headerFilters.culoriCounts.length > 0 ? 1 : 0) +
    (headerFilters.ppCounts.length > 0 ? 1 : 0) +
    (headerFilters.piCounts.length > 0 ? 1 : 0) +
    (headerFilters.ipCounts.length > 0 ? 1 : 0) +
    (headerFilters.iiCounts.length > 0 ? 1 : 0) +
    (headerFilters.bDigitSums.length > 0 ? 1 : 0) +
    lineSummaryFilterCount;

  const mobileActiveRowCount =
    activeAdvCount +
    activePosItems.length +
    (searchedNums.length > 0 ? 1 : 0) +
    (searchedEuros.length > 0 ? 1 : 0) +
    (searchedLine1.length > 0 ? 1 : 0) +
    (searchedEuroLine1.length > 0 ? 1 : 0) +
    (searchedLine2.length > 0 ? 1 : 0) +
    (searchedEuroLine2.length > 0 ? 1 : 0) +
    (searchedLine3.length > 0 ? 1 : 0) +
    (searchedLine4.length > 0 ? 1 : 0) +
    (headerFilters.piEvenCounts.length > 0 ? 1 : 0) +
    (headerFilters.halvesLowCounts.length > 0 ? 1 : 0) +
    (headerFilters.culoriCounts.length > 0 ? 1 : 0) +
    (headerFilters.ppCounts.length > 0 ? 1 : 0) +
    (headerFilters.piCounts.length > 0 ? 1 : 0) +
    (headerFilters.ipCounts.length > 0 ? 1 : 0) +
    (headerFilters.iiCounts.length > 0 ? 1 : 0) +
    (headerFilters.bDigitSums.length > 0 ? 1 : 0) +
    lineSummaryFilterCount;

  const activeSelectionCount = mobileActiveRowCount - activeAdvCount;

  const renderFixToggle = (
    isFixOn: boolean,
    onSelect: (nextFix: boolean) => void,
    ariaLabel: string
  ) => (
    <button
      type="button"
      aria-pressed={isFixOn}
      aria-label={ariaLabel}
      onClick={() => onSelect(!isFixOn)}
      title={
        isFixOn
          ? 'Fix ON (poziții / valori exacte) — apasă pentru Fix OFF'
          : 'Fix OFF (orice poziție / ordine) — apasă pentru Fix ON'
      }
      className={`h-6 px-2 rounded-md border text-[10px] font-mono-num font-bold inline-flex items-center justify-center gap-1 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer ${
        isFixOn
          ? 'border-indigo-500 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950/80'
          : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-600 dark:text-slate-300'
      }`}
    >
      {isFixOn ? (
        <Pin className="w-3 h-3 shrink-0" />
      ) : (
        <PinOff className="w-3 h-3 shrink-0" />
      )}
      <span>
        Fix{' '}
        <span className="inline-block w-[3ch] text-center">
          {isFixOn ? 'ON' : 'OFF'}
        </span>
      </span>
    </button>
  );

  const renderOrderedRuleRows = (
    isMobileLayout: boolean,
    extraBottomRows?: React.ReactNode[],
    options?: {
      omitLineSummaries?: boolean;
      extraLineRows?: Partial<Record<LineGroupId, React.ReactNode[]>>;
    }
  ) => {
    const chipBtnPad = isMobileLayout
      ? 'min-h-[28px] px-2 text-[11.5px] min-[390px]:text-[12px]'
      : 'min-h-[30px] px-2.5 text-[12.5px]';
    const xIconCls = isMobileLayout ? 'w-3 h-3 opacity-75 shrink-0' : 'w-3.5 h-3.5 opacity-75 shrink-0';
    const neutralChipCls =
      'border-slate-300/80 bg-slate-100/90 text-slate-700 hover:bg-slate-200/80 dark:border-[#2a3b58] dark:bg-[#1a253a] dark:text-slate-300 dark:hover:bg-[#243451]';

    const groups: Array<{ key: string; rows: React.ReactNode[] }> = [];

    // Group 1: Nr. + Euro
    const mainEuroRows: React.ReactNode[] = [];
    if (hasPosMain) {
      mainEuroRows.push(
        <div key="pos-main" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('main')}
            title="Elimină filtrul pozițional Nr. Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`Nr. Fix: ${formatPositionalSlotsLabel(posFilters.main)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('main', exact),
            'Mod potrivire Numere principale'
          )}
        </div>
      );
    }
    if (searchedNums.length > 0) {
      mainEuroRows.push(
        <div key="num-main" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onNumberChange('')}
            title="Elimină numerele principale selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{mainSelectionChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosMain &&
            searchedNums.length <= 5 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('main', exact),
              'Mod potrivire Numere principale'
            )}
        </div>
      );
    }
    if (hasPosEuro) {
      mainEuroRows.push(
        <div key="pos-euro" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('euro')}
            title="Elimină filtrul pozițional Euro Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`Euro Fix: ${formatPositionalSlotsLabel(posFilters.euro)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('euro', exact),
            'Mod potrivire Numere Euro'
          )}
        </div>
      );
    }
    if (searchedEuros.length > 0) {
      mainEuroRows.push(
        <div key="num-euro" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onEuroChange('')}
            title="Elimină numerele Euro selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{euroSelectionChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosEuro &&
            searchedEuros.length <= 2 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('euro', exact),
              'Mod potrivire Numere Euro'
            )}
        </div>
      );
    }
    if (mainEuroRows.length > 0) groups.push({ key: 'main-euro', rows: mainEuroRows });

    // Group 2: L1 + L1 Euro
    const l1Rows: React.ReactNode[] = [];
    if (hasPosLine1) {
      l1Rows.push(
        <div key="pos-l1" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('line1')}
            title="Elimină filtrul pozițional L1 Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`L1 Fix: ${formatPositionalSlotsLabel(posFilters.line1)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('line1', exact),
            'Mod potrivire Linia 1'
          )}
        </div>
      );
    }
    if (searchedLine1.length > 0) {
      l1Rows.push(
        <div key="num-l1" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onLine1Change('')}
            title="Elimină distanțele L1 principale selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{line1ChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosLine1 &&
            searchedLine1.length <= 5 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('line1', exact),
              'Mod potrivire Linia 1'
            )}
        </div>
      );
    }
    if (hasPosEuroLine1) {
      l1Rows.push(
        <div key="pos-el1" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('euroLine1')}
            title="Elimină filtrul pozițional L1 Euro Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`L1 Euro Fix: ${formatPositionalSlotsLabel(posFilters.euroLine1)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('euroLine1', exact),
            'Mod potrivire Linia 1 Euro'
          )}
        </div>
      );
    }
    if (searchedEuroLine1.length > 0) {
      l1Rows.push(
        <div key="num-el1" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onEuroLine1Change('')}
            title="Elimină distanțele L1 Euro selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{euroLine1ChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosEuroLine1 &&
            searchedEuroLine1.length <= 2 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('euroLine1', exact),
              'Mod potrivire Linia 1 Euro'
            )}
        </div>
      );
    }
    if (!options?.omitLineSummaries) {
      if (headerFilters.l1Sums.length > 0) {
        l1Rows.push(
          <div key="hf-l1Sums" className="flex items-center min-h-[30px]">
            <button
              type="button"
              onClick={() => onHeaderFiltersChange({ ...headerFilters, l1Sums: [] })}
              title="Elimină filtrul L1 Σ"
              className={`max-w-full ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${LINE_GROUP_META.L1.chip}`}
            >
              <span className="truncate">L1 Σ: {headerFilters.l1Sums.join(',')}</span>
              <X className={xIconCls} />
            </button>
          </div>
        );
      }
      if (headerFilters.l1Uniques.length > 0) {
        l1Rows.push(
          <div key="hf-l1Uniques" className="flex items-center min-h-[30px]">
            <button
              type="button"
              onClick={() => onHeaderFiltersChange({ ...headerFilters, l1Uniques: [] })}
              title="Elimină filtrul L1 U"
              className={`max-w-full ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${LINE_GROUP_META.L1.chip}`}
            >
              <span className="truncate">L1 U: {headerFilters.l1Uniques.join(',')}</span>
              <X className={xIconCls} />
            </button>
          </div>
        );
      }
    }
    if (options?.extraLineRows?.L1?.length) {
      l1Rows.push(...options.extraLineRows.L1);
    }
    if (l1Rows.length > 0) groups.push({ key: 'line1', rows: l1Rows });

    // Group 3: L2 + L2 Euro
    const l2Rows: React.ReactNode[] = [];
    if (hasPosLine2) {
      l2Rows.push(
        <div key="pos-l2" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('line2')}
            title="Elimină filtrul pozițional L2 Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`L2 Fix: ${formatPositionalSlotsLabel(posFilters.line2)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('line2', exact),
            'Mod potrivire Linia 2'
          )}
        </div>
      );
    }
    if (searchedLine2.length > 0) {
      l2Rows.push(
        <div key="num-l2" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onLine2Change('')}
            title="Elimină distanțele L2 principale selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{line2ChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosLine2 &&
            searchedLine2.length <= 4 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('line2', exact),
              'Mod potrivire Linia 2'
            )}
        </div>
      );
    }
    if (hasPosEuroLine2) {
      l2Rows.push(
        <div key="pos-el2" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('euroLine2')}
            title="Elimină filtrul pozițional L2 Euro Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`L2 Euro Fix: ${formatPositionalSlotsLabel(posFilters.euroLine2)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('euroLine2', exact),
            'Mod potrivire Linia 2 Euro'
          )}
        </div>
      );
    }
    if (searchedEuroLine2.length > 0) {
      l2Rows.push(
        <div key="num-el2" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onEuroLine2Change('')}
            title="Elimină distanțele L2 Euro selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{euroLine2ChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosEuroLine2 &&
            searchedEuroLine2.length <= 1 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('euroLine2', exact),
              'Mod potrivire Linia 2 Euro'
            )}
        </div>
      );
    }
    if (!options?.omitLineSummaries) {
      if (headerFilters.l2Sums.length > 0) {
        l2Rows.push(
          <div key="hf-l2Sums" className="flex items-center min-h-[30px]">
            <button
              type="button"
              onClick={() => onHeaderFiltersChange({ ...headerFilters, l2Sums: [] })}
              title="Elimină filtrul L2 Σ"
              className={`max-w-full ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${LINE_GROUP_META.L2.chip}`}
            >
              <span className="truncate">L2 Σ: {headerFilters.l2Sums.join(',')}</span>
              <X className={xIconCls} />
            </button>
          </div>
        );
      }
      if (headerFilters.l2Uniques.length > 0) {
        l2Rows.push(
          <div key="hf-l2Uniques" className="flex items-center min-h-[30px]">
            <button
              type="button"
              onClick={() => onHeaderFiltersChange({ ...headerFilters, l2Uniques: [] })}
              title="Elimină filtrul L2 U"
              className={`max-w-full ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${LINE_GROUP_META.L2.chip}`}
            >
              <span className="truncate">L2 U: {headerFilters.l2Uniques.join(',')}</span>
              <X className={xIconCls} />
            </button>
          </div>
        );
      }
    }
    if (options?.extraLineRows?.L2?.length) {
      l2Rows.push(...options.extraLineRows.L2);
    }
    if (l2Rows.length > 0) groups.push({ key: 'line2', rows: l2Rows });

    // Group 4: L3
    const l3Rows: React.ReactNode[] = [];
    if (hasPosLine3) {
      l3Rows.push(
        <div key="pos-l3" className="flex items-center justify-between gap-1.5 min-h-[30px]">
          <button
            type="button"
            onClick={() => onClearPositionalField('line3')}
            title="Elimină filtrul pozițional L3 Fix"
            className={`min-w-0 ${chipBtnPad} rounded-lg border border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out`}
          >
            <span className="truncate">{`L3 Fix: ${formatPositionalSlotsLabel(posFilters.line3)}`}</span>
            <X className={xIconCls} />
          </button>
          {renderFixToggle(
            true,
            (exact) => onToggleFieldExact('line3', exact),
            'Mod potrivire Linia 3'
          )}
        </div>
      );
    }
    if (searchedLine3.length > 0) {
      l3Rows.push(
        <div key="num-l3" className="flex items-center justify-between gap-1.5 min-h-[28px] opacity-75 transition-opacity">
          <button
            type="button"
            onClick={() => onLine3Change('')}
            title="Elimină tranzițiile L3 selectate"
            className={`min-w-0 ${chipBtnPad} rounded-lg border ${neutralChipCls} font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-colors`}
          >
            <span className="truncate">{line3ChipLabel}</span>
            <X className={xIconCls} />
          </button>
          {!hasPosLine3 &&
            searchedLine3.length <= 4 &&
            renderFixToggle(
              false,
              (exact) => onToggleFieldExact('line3', exact),
              'Mod potrivire Linia 3'
            )}
        </div>
      );
    }
    if (!options?.omitLineSummaries) {
      if (headerFilters.l3Sums.length > 0) {
        l3Rows.push(
          <div key="hf-l3Sums" className="flex items-center min-h-[30px]">
            <button
              type="button"
              onClick={() => onHeaderFiltersChange({ ...headerFilters, l3Sums: [] })}
              title="Elimină filtrul L3 Σ"
              className={`max-w-full ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${LINE_GROUP_META.L3.chip}`}
            >
              <span className="truncate">L3 Σ: {headerFilters.l3Sums.join(',')}</span>
              <X className={xIconCls} />
            </button>
          </div>
        );
      }
      if (headerFilters.l3Uniques.length > 0) {
        l3Rows.push(
          <div key="hf-l3Uniques" className="flex items-center min-h-[30px]">
            <button
              type="button"
              onClick={() => onHeaderFiltersChange({ ...headerFilters, l3Uniques: [] })}
              title="Elimină filtrul L3 U"
              className={`max-w-full ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${LINE_GROUP_META.L3.chip}`}
            >
              <span className="truncate">L3 U: {headerFilters.l3Uniques.join(',')}</span>
              <X className={xIconCls} />
            </button>
          </div>
        );
      }
    }
    if (options?.extraLineRows?.L3?.length) {
      l3Rows.push(...options.extraLineRows.L3);
    }
    if (l3Rows.length > 0) groups.push({ key: 'line3', rows: l3Rows });

    // Group 5: L4
    if (searchedLine4.length > 0) {
      groups.push({
        key: 'line4',
        rows: [
          <div
            key="num-l4"
            className={`flex items-center justify-between gap-1.5 min-h-[28px] ${
              !line4Exact ? 'opacity-75 transition-opacity' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => onLine4Change('')}
              title={line4Exact ? 'Elimină filtrul L4 Fix' : 'Elimină cifrele L4 selectate'}
              className={`min-w-0 ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out ${
                line4Exact
                  ? 'border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/55'
                  : neutralChipCls
              }`}
            >
              <span className="truncate">{line4ChipLabel}</span>
              <X className={xIconCls} />
            </button>
            {searchedLine4.length >= 2 &&
              renderFixToggle(
                line4Exact,
                onLine4ExactChange,
                'Mod potrivire Linia 4'
              )}
          </div>,
        ],
      });
    }

    if (searchedAbs.length > 0 && onAbsChange) {
      const vaChipLabel =
        absExact && searchedAbs.length > 0
          ? `VA Fix: ${searchedAbs.join(',')}`
          : searchedAbs.length === 1
            ? `VA: ${searchedAbs[0]}`
            : `VA: ${searchedAbs.join(',')}${
                absMatchMode !== 'all' ? ` (${formatSearchMatchModeLabel(absMatchMode)})` : ''
              }`;
      groups.push({
        key: 'va',
        rows: [
          <div
            key="num-va"
            className={`flex items-center justify-between gap-1.5 min-h-[28px] ${
              !absExact ? 'opacity-75 transition-opacity' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => onAbsChange('')}
              title={absExact ? 'Elimină filtrul VA Fix' : 'Elimină valorile absolute selectate'}
              className={`min-w-0 ${chipBtnPad} rounded-lg border font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer transition-[background-color,border-color,color] duration-[160ms] ease-out ${
                absExact
                  ? 'border-teal-500/45 bg-teal-50 dark:border-teal-400/40 dark:bg-teal-950/45 text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/55'
                  : neutralChipCls
              }`}
            >
              <span className="truncate">{vaChipLabel}</span>
              <X className={xIconCls} />
            </button>
            {searchedAbs.length >= 2 &&
              onAbsExactChange &&
              renderFixToggle(absExact, onAbsExactChange, 'Mod potrivire Valoare absolută')}
          </div>,
        ],
      });
    }

    // Group 6: Header Quick Filters + Optional Extra Advanced Items
    const otherRows: React.ReactNode[] = [];
    if (headerFilters.piEvenCounts.length > 0) {
      otherRows.push(
        <div key="hf-pi-even" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, piEvenCounts: [] })
            }
            title="Elimină filtrul de paritate P·I"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">
              {headerFilters.piEvenCounts.length === 1
                ? `${headerFilters.piEvenCounts[0]}P·${5 - headerFilters.piEvenCounts[0]}I`
                : `P/I: ${headerFilters.piEvenCounts
                    .map((p) => `${p}P·${5 - p}I`)
                    .join(',')}`}
            </span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.halvesLowCounts.length > 0) {
      otherRows.push(
        <div key="hf-halves" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, halvesLowCounts: [] })
            }
            title="Elimină filtrul de jumătăți 1–25 / 26–50"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">
              {headerFilters.halvesLowCounts.length === 1
                ? `1–25:${headerFilters.halvesLowCounts[0]}·26–50:${5 - headerFilters.halvesLowCounts[0]}`
                : `Jum.: ${headerFilters.halvesLowCounts
                    .map((l) => `${l}/${5 - l}`)
                    .join(',')}`}
            </span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.culoriCounts.length > 0) {
      otherRows.push(
        <div key="hf-culori" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, culoriCounts: [] })
            }
            title="Elimină filtrul Culori"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">
              Culori: {headerFilters.culoriCounts.map((c) => `${c}/4`).join(',')}
            </span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.ppCounts.length > 0) {
      otherRows.push(
        <div key="hf-pp" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, ppCounts: [] })
            }
            title="Elimină filtrul PP"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">PP: {headerFilters.ppCounts.join(',')}</span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.piCounts.length > 0) {
      otherRows.push(
        <div key="hf-pi" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, piCounts: [] })
            }
            title="Elimină filtrul PI"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">PI: {headerFilters.piCounts.join(',')}</span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.ipCounts.length > 0) {
      otherRows.push(
        <div key="hf-ip" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, ipCounts: [] })
            }
            title="Elimină filtrul IP"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-purple-500/30 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">IP: {headerFilters.ipCounts.join(',')}</span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.iiCounts.length > 0) {
      otherRows.push(
        <div key="hf-ii" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, iiCounts: [] })
            }
            title="Elimină filtrul II"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-red-500/30 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">II: {headerFilters.iiCounts.join(',')}</span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (headerFilters.bDigitSums.length > 0) {
      otherRows.push(
        <div key="hf-bDigitSums" className="flex items-center min-h-[30px]">
          <button
            type="button"
            onClick={() =>
              onHeaderFiltersChange({ ...headerFilters, bDigitSums: [] })
            }
            title="Elimină filtrul B Σ (suma cifrelor extragerii)"
            className={`max-w-full ${chipBtnPad} rounded-lg border border-slate-400/50 bg-slate-100 dark:border-sky-500/40 dark:bg-[#1b273d] text-slate-800 dark:text-sky-200 hover:bg-slate-200/80 dark:hover:bg-[#233350] font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer`}
          >
            <span className="truncate">B Σ: {headerFilters.bDigitSums.join(',')}</span>
            <X className={xIconCls} />
          </button>
        </div>
      );
    }
    if (otherRows.length > 0) {
      otherRows.forEach((row, rIdx) => {
        groups.push({ key: `header-quick-${rIdx}`, rows: [row] });
      });
    }
    if (extraBottomRows && extraBottomRows.length > 0) {
      extraBottomRows.forEach((row, rIdx) => {
        groups.push({ key: `advanced-extra-${rIdx}`, rows: [row] });
      });
    }

    return (
      <div className="divide-y divide-slate-200/80 dark:divide-[#243450]">
        {groups.map((grp, idx) => (
          <div
            key={grp.key}
            className={`space-y-1.5 ${
              idx === 0 ? 'pb-2' : idx === groups.length - 1 ? 'pt-2' : 'py-2'
            } ${groups.length === 1 ? 'pb-0 pt-0' : ''}`}
          >
            {grp.rows}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr] gap-3 sm:gap-4 lg:gap-5 items-start">
      <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[136px] lg:max-h-[calc(100vh-158px)] lg:overflow-y-auto">
        {/* Toolbar: Header + Reset + Collapse | Zone 1: An & Filtre | Zone 2: Liste numere salvate */}
        <div
          className={`rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-sm dark:shadow-xs ${
            isToolbarCollapsed ? 'px-3.5 sm:px-4 py-2.5 space-y-1.5' : 'p-3.5 sm:p-4 space-y-3'
          }`}
        >
        {/* Top Summary + Global Reset + Quick Collapse */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-stretch gap-x-3 gap-y-1">
          <div className="flex items-center justify-between gap-2 sm:flex-1 min-w-0">
            <div className="min-w-0 flex items-baseline gap-x-2.5 truncate">
              <span className="text-[13px] min-[350px]:text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                Afișate:{' '}
                <span className="font-mono-num font-bold">
                  {filteredDraws.length} din {allDraws.length}
                </span>
              </span>

              {!isToolbarCollapsed && newest && oldest && (
                <span className="hidden sm:inline lg:hidden font-mono-num text-[13px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  <span
                    className="text-slate-300 dark:text-slate-600 mr-2.5"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  Interval: {newest} → {oldest}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={!hasAnyFilterActive}
                onClick={() => setConfirmResetOpen((v) => !v)}
                aria-expanded={showConfirmReset}
                title={
                  hasAnyFilterActive
                    ? 'Resetează numerele căutate, anul și filtrele avansate'
                    : 'Nu există filtre active de resetat'
                }
                className="min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[13px] sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={() => setIsToolbarCollapsed((v) => !v)}
                aria-expanded={!isToolbarCollapsed}
                aria-label={isToolbarCollapsed ? 'Extinde panoul de filtre' : 'Pliază panoul de filtre'}
                title={isToolbarCollapsed ? 'Extinde panoul' : 'Pliază panoul'}
                className="min-h-[34px] min-w-[34px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#233350] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                {isToolbarCollapsed ? (
                  <ChevronDown className="w-[18px] h-[18px] shrink-0" />
                ) : (
                  <ChevronUp className="w-[18px] h-[18px] shrink-0" />
                )}
              </button>
            </div>
          </div>

          {!isToolbarCollapsed && newest && oldest && (
            <div className="sm:hidden lg:block font-mono-num text-[12.5px] sm:text-[13px] text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
              Interval: {newest} → {oldest}
            </div>
          )}
        </div>

        {showConfirmReset && (
          <div
            role="alertdialog"
            aria-label="Confirmare resetare filtre"
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rose-500/25 text-[13px] sm:text-sm"
          >
            <span className="font-medium text-rose-800 dark:text-rose-200">
              Resetezi anul, numerele și filtrele active?
            </span>
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[32px] px-3 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nu
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onResetFilters();
                }}
                className="min-h-[32px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Da, resetează
              </button>
            </div>
          </div>
        )}

        {isToolbarCollapsed && collapsedActiveParts.length > 0 && (
          <button
            type="button"
            onClick={() => setIsToolbarCollapsed(false)}
            className="w-full text-left text-[13px] sm:text-sm font-mono-num text-sky-700 dark:text-sky-400 hover:underline truncate cursor-pointer"
          >
            Activ: {collapsedActiveParts.join(' · ')}
          </button>
        )}

        {/* Two cleanly separated functional zones: 1. Filtre | 2. Numere & Liste */}
        {!isToolbarCollapsed && (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1.25fr] lg:grid-cols-1 gap-3 md:gap-5 lg:gap-3 items-start pt-3 border-t border-slate-200/75 dark:border-[#22304a]">
            {/* Zone 1: Filtre (An + Filtre avansate + chip-uri active) */}
            <div className="space-y-2.5 min-w-0">
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1 md:flex-none lg:flex-1 min-w-0">
                  <select
                    aria-label="Filtrează după an"
                    value={selectedYear}
                    onChange={(e) => onYearChange(e.target.value)}
                    className="w-full min-h-[44px] appearance-none rounded-xl bg-slate-100/80 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-3 pr-9 text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer truncate"
                  >
                    <option value="all">Toți anii</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={String(yr)}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={onOpenAdvancedModal}
                  className={`flex-1 md:flex-none lg:flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeAdvCount > 0
                      ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                      : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-[#233350]'
                  }`}
                >
                  <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" />
                  <span>{activeAdvCount > 0 ? `Filtre (${activeAdvCount})` : 'Filtre'}</span>
                </button>
              </div>

              {activeEntries.some(([key]) => getAdvRuleLineGroup(key) === null) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeEntries
                    .filter(([key]) => getAdvRuleLineGroup(key) === null)
                    .map(([key]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onRemoveAdvancedRule(key)}
                        title="Elimină acest filtru"
                        className="min-h-[30px] px-2.5 rounded-lg border border-sky-500/35 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[12.5px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{formatAdvancedRuleLabel(key, advancedRules[key])}</span>
                        <X className="w-3.5 h-3.5 opacity-75" />
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Zone 2: Liste numere salvate (deschide panoul pe tot ecranul ca la Filtre) */}
            <div className="space-y-2.5 min-w-0 pt-3 border-t border-slate-200/75 dark:border-[#22304a] md:pt-0 md:border-t-0 md:border-l md:border-slate-200/75 md:dark:border-[#22304a] md:pl-5 lg:pt-3 lg:border-t lg:border-l-0 lg:pl-0">
              <button
                type="button"
                onClick={onOpenNumbersModal}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  hasQuickNumberSelection
                    ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                    : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-[#233350]'
                }`}
              >
                <BookmarkPlus className="w-[18px] h-[18px] shrink-0" />
                <span>Liste &amp; Selecție</span>
                {activeSelectionCount > 0 && (
                  <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white leading-none">
                    {activeSelectionCount}
                  </span>
                )}
              </button>

              {hasQuickNumberSelection && (
                <div className="space-y-1.5">
                  {renderOrderedRuleRows(false, undefined, { omitLineSummaries: true })}
                </div>
              )}
            </div>

            {/* Zone 3: Filtre & Σ/U grupate pe linii (L1 violet · L2 albastru · L3 portocaliu) */}
            {(() => {
              const groupedNodes: Record<LineGroupId, React.ReactNode[]> = {
                L1: [],
                L2: [],
                L3: [],
              };
              const chipCls = (line: LineGroupId) =>
                `min-h-[28px] px-2 rounded-lg border text-[12px] font-mono-num font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${LINE_GROUP_META[line].chip}`;

              for (const [key] of activeEntries) {
                const g = getAdvRuleLineGroup(key);
                if (!g) continue;
                groupedNodes[g].push(
                  <button
                    key={`adv-${key}`}
                    type="button"
                    onClick={() => onRemoveAdvancedRule(key)}
                    title="Elimină acest filtru"
                    className={chipCls(g)}
                  >
                    <span>{formatAdvancedRuleLabel(key, advancedRules[key])}</span>
                    <X className="w-3 h-3 opacity-75 shrink-0" />
                  </button>
                );
              }

              const hfLineDefs: Array<{
                line: LineGroupId;
                key: 'l1Sums' | 'l1Uniques' | 'l2Sums' | 'l2Uniques' | 'l3Sums' | 'l3Uniques';
                label: string;
              }> = [
                { line: 'L1', key: 'l1Sums', label: 'Σ' },
                { line: 'L1', key: 'l1Uniques', label: 'U' },
                { line: 'L2', key: 'l2Sums', label: 'Σ' },
                { line: 'L2', key: 'l2Uniques', label: 'U' },
                { line: 'L3', key: 'l3Sums', label: 'Σ' },
                { line: 'L3', key: 'l3Uniques', label: 'U' },
              ];
              for (const def of hfLineDefs) {
                if (headerFilters[def.key].length === 0) continue;
                groupedNodes[def.line].push(
                  <button
                    key={`hf-${def.key}`}
                    type="button"
                    onClick={() =>
                      onHeaderFiltersChange({ ...headerFilters, [def.key]: [] })
                    }
                    title={`Elimină filtrul ${def.line} ${def.label}`}
                    className={chipCls(def.line)}
                  >
                    <span>
                      {def.label}: {headerFilters[def.key].join(',')}
                    </span>
                    <X className="w-3 h-3 opacity-75 shrink-0" />
                  </button>
                );
              }

              const activeLines = LINE_GROUP_ORDER.filter((l) => groupedNodes[l].length > 0);
              if (activeLines.length === 0) return null;

              return (
                <div className="md:col-span-2 lg:col-span-1 pt-2.5 border-t border-slate-200/75 dark:border-[#22304a] space-y-2">
                  {activeLines.map((line) => (
                    <div
                      key={line}
                      className={`rounded-xl border p-2 flex flex-wrap items-center gap-1.5 ${LINE_GROUP_META[line].box}`}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-mono-num font-bold leading-none shrink-0 ${LINE_GROUP_META[line].badge}`}
                      >
                        {line}
                      </span>
                      {groupedNodes[line]}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
        </div>
      </aside>

      {/* Right Column: Sticky Action Row + Chips + Draw cards */}
      <div
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 6 || window.scrollY > 6)}
        className="space-y-1.5 sm:space-y-2.5 min-w-0"
      >
        {/* Sticky Action Row (Year, Filtre, Selecție & Reset) directly under Istoric */}
        <div
          className={`landscape-collapsible-bar lg:hidden sticky top-[94px] md:top-[116px] z-[15] -mx-3 sm:-mx-6 px-3 sm:px-6 py-1 md:py-1.5 bg-[#eef2f7]/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#1c2940] transition-shadow duration-[160ms] ease-out ${
            isScrolled
              ? 'shadow-[0_8px_20px_-6px_rgba(15,23,42,0.14)] dark:shadow-[0_8px_20px_-6px_rgba(2,6,23,0.65)]'
              : ''
          }`}
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-1 min-[390px]:gap-1.5">
            <div className="relative w-full min-w-0">
              <select
                aria-label="Filtrează după an"
                value={selectedYear}
                onChange={(e) => onYearChange(e.target.value)}
                className={`h-[34px] md:h-[38px] w-full min-w-0 appearance-none rounded-xl border pl-2.5 min-[390px]:pl-3 pr-7 min-[390px]:pr-8 text-[12px] min-[390px]:text-[12.5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 transition-colors cursor-pointer truncate ${
                  selectedYear !== 'all'
                    ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                    : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100'
                }`}
              >
                <option value="all">Toți anii</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className={`pointer-events-none absolute right-2 min-[390px]:right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${
                  selectedYear !== 'all'
                    ? 'text-sky-700 dark:text-sky-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={onOpenAdvancedModal}
              className={`h-[34px] md:h-[38px] px-2 min-[390px]:px-3 rounded-xl border text-[12px] min-[390px]:text-[12.5px] font-bold inline-flex items-center justify-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeAdvCount > 0
                  ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] text-slate-800 dark:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Filtre</span>
              {activeAdvCount > 0 && (
                <span className="font-mono-num tabular-nums text-[10.5px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white leading-none">
                  {activeAdvCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenNumbersModal}
              className={`h-[34px] md:h-[38px] px-2 min-[390px]:px-3 rounded-xl border text-[12px] min-[390px]:text-[12.5px] font-bold inline-flex items-center justify-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                hasQuickNumberSelection
                  ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] text-slate-800 dark:text-slate-100'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Selecție</span>
              {activeSelectionCount > 0 && (
                <span className="font-mono-num tabular-nums text-[10.5px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white leading-none">
                  {activeSelectionCount}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={!hasAnyFilterActive}
              onClick={onResetFilters}
              aria-label="Resetează toate filtrele"
              title={
                hasAnyFilterActive
                  ? 'Resetează numerele căutate, anul și filtrele active'
                  : 'Nu există filtre active de resetat'
              }
              className="h-[34px] md:h-[38px] px-2 min-[390px]:px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[12px] min-[390px]:text-[12.5px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Mobile Collapsible & Scrollable Active Rules Panel (1 rule per row, >= 3 rows visible) */}
        {mobileActiveRowCount > 0 && (
          <section
            aria-label="Filtre active Extrageri"
            className="landscape-collapsible-bar lg:hidden snap-start rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs overflow-hidden"
          >
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsMobileRulesCollapsed((v) => !v)}
                aria-expanded={!isMobileRulesCollapsed}
                className="min-w-0 flex-1 text-left flex items-center cursor-pointer"
              >
                <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0">
                  Filtre active ({mobileActiveRowCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsMobileRulesCollapsed((v) => !v)}
                aria-expanded={!isMobileRulesCollapsed}
                aria-label={
                  isMobileRulesCollapsed
                    ? 'Extinde lista de filtre active'
                    : 'Restrânge lista de filtre active'
                }
                className="min-h-[28px] px-2 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isMobileRulesCollapsed ? 'Arată' : 'Restrânge'}</span>
                {isMobileRulesCollapsed ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            </div>

            {!isMobileRulesCollapsed && (
              <div className="px-2.5 sm:px-3 pb-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
                <div className="max-h-[122px] overflow-y-auto overscroll-contain pr-1 thin-scrollbar">
                  {(() => {
                    const extraLineRows: Partial<Record<LineGroupId, React.ReactNode[]>> = {};
                    const extraOtherRows: React.ReactNode[] = [];
                    for (const [key] of activeEntries) {
                      const g = getAdvRuleLineGroup(key);
                      const btn = (
                        <div key={`mob-${key}`} className="flex items-center min-h-[30px]">
                          <button
                            type="button"
                            onClick={() => onRemoveAdvancedRule(key)}
                            title="Elimină acest filtru"
                            className={`max-w-full min-h-[29px] px-2 rounded-lg border text-[11.5px] min-[390px]:text-[12px] font-mono-num font-semibold inline-flex items-center gap-1 truncate cursor-pointer ${
                              g
                                ? LINE_GROUP_META[g].chip
                                : 'border-sky-500/35 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300'
                            }`}
                          >
                            <span className="truncate">
                              {formatAdvancedRuleLabel(key, advancedRules[key])}
                            </span>
                            <X className="w-3 h-3 opacity-75 shrink-0" />
                          </button>
                        </div>
                      );
                      if (g) {
                        if (!extraLineRows[g]) extraLineRows[g] = [];
                        extraLineRows[g]!.push(btn);
                      } else {
                        extraOtherRows.push(btn);
                      }
                    }
                    return renderOrderedRuleRows(
                      true,
                      extraOtherRows.length > 0 ? extraOtherRows : undefined,
                      { extraLineRows }
                    );
                  })()}
                </div>
              </div>
            )}
          </section>
        )}

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-2.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-sm dark:shadow-xs animate-pulse p-4"
            />
          ))}
        </div>
      ) : filteredDraws.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-sm dark:shadow-xs p-8 text-center space-y-3">
          <p className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
            Nicio extragere nu corespunde filtrelor curente
          </p>
          <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Modifică anul selectat, numărul căutat sau condițiile din filtrele avansate pentru a vedea rezultate.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] sm:text-sm font-bold transition-colors cursor-pointer"
          >
            Resetează filtrele
          </button>
        </div>
      ) : viewMode === 'ruler' ? (
        <>
          {blockGapFilters.length > 0 && (() => {
            const hasG3 = blockGapFilters.some((f) => f.layer === 'g3');
            const hasG5 = blockGapFilters.some((f) => (f.layer ?? 'g5') === 'g5');
            const barTitle = hasG3 && hasG5 ? 'G3/G5:' : hasG3 ? 'G3:' : 'G5:';
            return (
              <div className="-mx-3 sm:mx-0 flex flex-wrap items-center gap-1 px-1.5 sm:px-2 py-1 bg-slate-100/90 dark:bg-[#0f1729]/90 border-b border-slate-300/70 dark:border-[#26354f] font-mono-num text-[10px] font-bold">
                <span className="text-slate-500 dark:text-slate-400 mr-0.5 select-none">
                  {barTitle}
                </span>
                {blockGapFilters.map((f) => {
                  const layer: BlockGapLayer = f.layer === 'g3' ? 'g3' : 'g5';
                  const start =
                    layer === 'g3' ? f.blockIndex * 5 + 2 : f.blockIndex * 5 + 1;
                  const end = layer === 'g3' ? f.blockIndex * 5 + 4 : start + 4;
                  const isOuter =
                    (f.blockIndex === 0 && f.side === 'left') ||
                    (f.blockIndex === 9 && f.side === 'right');
                  const isMid =
                    (f.blockIndex === 4 && f.side === 'right') ||
                    (f.blockIndex === 5 && f.side === 'left');
                  const toneCls = isOuter
                    ? 'border-cyan-500/50 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-400/50 dark:bg-cyan-950/50 dark:text-cyan-200 dark:hover:bg-cyan-900/60'
                    : isMid
                      ? 'border-amber-500/50 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400/50 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/60'
                      : layer === 'g3'
                        ? 'border-emerald-500/45 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/45 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                        : 'border-sky-500/45 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-400/45 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-900/60';
                  const sep = f.side === 'left' ? start : end;
                  const label =
                    f.value === null
                      ? `${sep}: —`
                      : f.side === 'left'
                        ? `${sep}: ←${f.value}`
                        : `${sep}: ${f.value}→`;
                  return (
                    <button
                      key={`${layer}chip-${f.blockIndex}-${f.side}`}
                      type="button"
                      onClick={() =>
                        onToggleBlockGapFilter?.(f.blockIndex, f.side, f.value, layer)
                      }
                      title={`Elimină filtrul ${layer.toUpperCase()}`}
                      className={`inline-flex items-center gap-1 px-1.5 py-[2px] rounded border transition-colors cursor-pointer ${toneCls}`}
                    >
                      {hasG3 && hasG5 && (
                        <span className="opacity-65 text-[8.5px]">
                          {layer.toUpperCase()}
                        </span>
                      )}
                      <span>{label}</span>
                      <X className="w-2.5 h-2.5 opacity-80" />
                    </button>
                  );
                })}
                {blockGapFilters.length >= 2 && onClearBlockGapFilters && (
                  <button
                    type="button"
                    onClick={onClearBlockGapFilters}
                    className="ml-auto px-1.5 py-[2px] rounded text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    Șterge
                  </button>
                )}
              </div>
            );
          })()}
          {(rulerNumbersMode === 'matrix_ip' ||
            rulerNumbersMode === 'matrix_ip_gaps' ||
            rulerNumbersMode === 'matrix_ip_g5' ||
            rulerNumbersMode === 'matrix_ip_g5_mid' ||
            rulerNumbersMode === 'matrix_ip_g5_mid40') && (
            <div
              className="landscape-matrix-header sticky top-[137px] md:top-[167px] lg:top-[115px] z-[12] -mx-3 sm:mx-0 flex items-center gap-1 sm:gap-1.5 px-1 sm:px-2 py-1 bg-[#eef2f7]/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-b border-slate-300/80 dark:border-[#26354f] font-mono-num text-[8.5px] sm:text-[9px] font-bold text-slate-500 dark:text-slate-400 leading-none select-none"
            >
              {(rulerNumbersMode === 'matrix_ip_g5' ||
                rulerNumbersMode === 'matrix_ip_g5_mid' ||
                rulerNumbersMode === 'matrix_ip_g5_mid40') &&
              onChangeRulerEliminatedMode ? (
                <div className="w-[42px] sm:w-[48px] shrink-0 flex items-center justify-center">
                  <button
                    type="button"
                    aria-pressed={rulerEliminatedMode === 'always'}
                    onClick={() =>
                      onChangeRulerEliminatedMode(
                        rulerEliminatedMode === 'always' ? 'click' : 'always'
                      )
                    }
                    title={
                      rulerEliminatedMode === 'always'
                        ? `Listele ${
                            rulerNumbersMode === 'matrix_ip_g5_mid40' ? 'G3/G5 (40 nr.)' : 'G5 (20 nr.)'
                          } sunt afișate mereu — click pentru mod compact (la click)`
                        : `Arată permanent listele ${
                            rulerNumbersMode === 'matrix_ip_g5_mid40' ? 'G3/G5 (40 nr.)' : 'G5 (20 nr.)'
                          } pe toate extragerile`
                    }
                    className={`w-full py-[3px] px-1 rounded border font-mono-num text-[8px] sm:text-[8.5px] font-bold leading-none tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      rulerEliminatedMode === 'always'
                        ? 'bg-amber-500/20 text-amber-800 border-amber-500/60 dark:bg-amber-400/20 dark:text-amber-200 dark:border-amber-400/60'
                        : 'bg-slate-200/75 text-slate-600 border-slate-300/80 hover:bg-slate-300/75 dark:bg-[#1a253a] dark:text-slate-300 dark:border-[#26354f] dark:hover:bg-[#243451]'
                    }`}
                  >
                    {rulerNumbersMode === 'matrix_ip_g5_mid40' ? '40 nr' : 'G5 nr'}
                  </button>
                </div>
              ) : (
                <span className="w-[42px] sm:w-[48px] shrink-0 text-center">#</span>
              )}
              <span className="w-[26px] sm:w-[30px] shrink-0 flex flex-col items-end justify-center gap-[3px] pr-0.5 leading-none">
                <span className="hidden sm:inline text-rose-700 dark:text-rose-300">I</span>
                <span className="hidden sm:inline text-sky-700 dark:text-sky-300">P</span>
                <span className="sm:hidden">
                  <span className="text-rose-700 dark:text-rose-300">I</span>
                  <span className="opacity-50">/</span>
                  <span className="text-sky-700 dark:text-sky-300">P</span>
                </span>
              </span>
              <div className="flex-1 min-w-0 flex items-stretch">
                {/* Compact milestone header on narrow portrait (< 640px) */}
                <div className="sm:hidden flex-1 min-w-0 flex items-center">
                  <div className="flex-1 min-w-0 grid grid-cols-[repeat(25,minmax(0,1fr))] pr-[4px]">
                    {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => (
                      <span
                        key={`mh-sl-${n}`}
                        className="flex items-center justify-center overflow-visible whitespace-nowrap"
                      >
                        {n === 1 || n === 5 || n === 10 || n === 15 || n === 20 || n === 25 ? (
                          <span
                            className={
                              n === 1
                                ? 'text-cyan-700 dark:text-cyan-300'
                                : n === 25
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-slate-900 dark:text-white'
                            }
                          >
                            {n}
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                  <span
                    className={`w-[1.5px] h-3 shrink-0 ${
                      rulerShowMidline
                        ? 'bg-amber-600/80 dark:bg-amber-400/80'
                        : 'bg-slate-400/45 dark:bg-slate-500/45'
                    }`}
                  />
                  <div className="flex-1 min-w-0 grid grid-cols-[repeat(25,minmax(0,1fr))] pl-[4px]">
                    {Array.from({ length: 25 }, (_, i) => i + 26).map((n) => (
                      <span
                        key={`mh-sr-${n}`}
                        className="flex items-center justify-center overflow-visible whitespace-nowrap"
                      >
                        {n === 26 || n === 30 || n === 35 || n === 40 || n === 45 || n === 50 ? (
                          <span
                            className={
                              n === 50
                                ? 'text-cyan-700 dark:text-cyan-300'
                                : n === 26
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-slate-900 dark:text-white'
                            }
                          >
                            {n}
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Full staggered header on landscape / tablet / desktop (I top, P bottom) */}
                {rulerNumbersMode === 'matrix_ip_g5_mid40' ? (
                  <div className="hidden sm:flex flex-1 min-w-0 items-stretch">
                    <div className="flex-1 min-w-0 pr-[6px]">
                      <div className="relative flex flex-col gap-[3px]">
                        {(['0%', '20%', '40%', '60%', '80%'] as const).map((pct) => (
                          <span
                            key={`mhg-cl-${pct}`}
                            aria-hidden="true"
                            className={`pointer-events-none absolute -top-1 -bottom-1 w-[1px] ${
                              pct === '0%'
                                ? 'bg-cyan-600/80 dark:bg-cyan-400/80'
                                : 'bg-slate-400/75 dark:bg-slate-500/65'
                            }`}
                            style={{ left: pct }}
                          />
                        ))}
                        <div className="grid grid-cols-5">
                          {[3, 8, 13, 18, 23].map((n) => (
                            <span
                              key={`mh-col-${n}`}
                              className="flex items-center justify-center overflow-visible whitespace-nowrap text-rose-700/95 dark:text-rose-300"
                            >
                              {n % 2 !== 0 ? n : null}
                            </span>
                          ))}
                        </div>
                        <div className="grid grid-cols-5">
                          {[3, 8, 13, 18, 23].map((n) => (
                            <span
                              key={`mh-cel-${n}`}
                              className="flex items-center justify-center overflow-visible whitespace-nowrap text-sky-700/95 dark:text-sky-300"
                            >
                              {n % 2 === 0 ? n : null}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`w-[1.5px] shrink-0 -my-1 ${
                        rulerShowMidline
                          ? 'bg-amber-600/80 dark:bg-amber-400/80'
                          : 'bg-slate-400/45 dark:bg-slate-500/45'
                      }`}
                    />
                    <div className="flex-1 min-w-0 pl-[6px]">
                      <div className="relative flex flex-col gap-[3px]">
                        {(['20%', '40%', '60%', '80%'] as const).map((pct) => (
                          <span
                            key={`mhg-cr-${pct}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-1 -bottom-1 w-[1px] bg-slate-400/75 dark:bg-slate-500/65"
                            style={{ left: pct }}
                          />
                        ))}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1 -bottom-1 right-0 w-[1px] bg-cyan-600/80 dark:bg-cyan-400/80"
                        />
                        <div className="grid grid-cols-5">
                          {[28, 33, 38, 43, 48].map((n) => (
                            <span
                              key={`mh-cor-${n}`}
                              className="flex items-center justify-center overflow-visible whitespace-nowrap text-rose-700/95 dark:text-rose-300"
                            >
                              {n % 2 !== 0 ? n : null}
                            </span>
                          ))}
                        </div>
                        <div className="grid grid-cols-5">
                          {[28, 33, 38, 43, 48].map((n) => (
                            <span
                              key={`mh-cer-${n}`}
                              className="flex items-center justify-center overflow-visible whitespace-nowrap text-sky-700/95 dark:text-sky-300"
                            >
                              {n % 2 === 0 ? n : null}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : rulerNumbersMode === 'matrix_ip_g5_mid' ? (
                  <div className="hidden sm:flex flex-1 min-w-0 items-stretch">
                    <div className="flex-1 min-w-0 pr-[6px]">
                      <div className="relative flex flex-col gap-[3px]">
                        {(['0%', '20%', '40%', '60%', '80%'] as const).map((pct) => (
                          <span
                            key={`mhg-ml-${pct}`}
                            aria-hidden="true"
                            className={`pointer-events-none absolute -top-1 -bottom-1 w-[1px] ${
                              pct === '0%'
                                ? 'bg-cyan-600/80 dark:bg-cyan-400/80'
                                : 'bg-slate-400/75 dark:bg-slate-500/65'
                            }`}
                            style={{ left: pct }}
                          />
                        ))}
                        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 1)
                            .filter((n) => n % 5 !== 1 && n % 5 !== 0)
                            .map((n) => (
                              <span
                                key={`mh-mol-${n}`}
                                className="flex items-center justify-center overflow-visible whitespace-nowrap text-rose-700/90 dark:text-rose-300/85"
                              >
                                {n % 2 !== 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            ))}
                        </div>
                        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 1)
                            .filter((n) => n % 5 !== 1 && n % 5 !== 0)
                            .map((n) => (
                              <span
                                key={`mh-mel-${n}`}
                                className="flex items-center justify-center overflow-visible whitespace-nowrap text-sky-700/90 dark:text-sky-300/85"
                              >
                                {n % 2 === 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            ))}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`w-[1.5px] shrink-0 -my-1 ${
                        rulerShowMidline
                          ? 'bg-amber-600/80 dark:bg-amber-400/80'
                          : 'bg-slate-400/45 dark:bg-slate-500/45'
                      }`}
                    />
                    <div className="flex-1 min-w-0 pl-[6px]">
                      <div className="relative flex flex-col gap-[3px]">
                        {(['20%', '40%', '60%', '80%'] as const).map((pct) => (
                          <span
                            key={`mhg-mr-${pct}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-1 -bottom-1 w-[1px] bg-slate-400/75 dark:bg-slate-500/65"
                            style={{ left: pct }}
                          />
                        ))}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1 -bottom-1 right-0 w-[1px] bg-cyan-600/80 dark:bg-cyan-400/80"
                        />
                        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 26)
                            .filter((n) => n % 5 !== 1 && n % 5 !== 0)
                            .map((n) => (
                              <span
                                key={`mh-mor-${n}`}
                                className="flex items-center justify-center overflow-visible whitespace-nowrap text-rose-700/90 dark:text-rose-300/85"
                              >
                                {n % 2 !== 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            ))}
                        </div>
                        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 26)
                            .filter((n) => n % 5 !== 1 && n % 5 !== 0)
                            .map((n) => (
                              <span
                                key={`mh-mer-${n}`}
                                className="flex items-center justify-center overflow-visible whitespace-nowrap text-sky-700/90 dark:text-sky-300/85"
                              >
                                {n % 2 === 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="hidden sm:flex flex-1 min-w-0 items-stretch">
                    <div className="flex-1 min-w-0 pr-[6px]">
                      <div className="relative flex flex-col gap-[3px]">
                        {(['0%', '20%', '40%', '60%', '80%'] as const).map((pct) => (
                          <span
                            key={`mhg-l-${pct}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-1 -bottom-1 w-[1px] bg-slate-400/75 dark:bg-slate-500/65"
                            style={{ left: pct }}
                          />
                        ))}
                        <div className="grid grid-cols-[repeat(25,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
                            const mod = n % 5;
                            const edgeCls =
                              mod === 1
                                ? 'justify-start pl-[2px]'
                                : mod === 0
                                  ? 'justify-end pr-[2px]'
                                  : 'justify-center';
                            return (
                              <span
                                key={`mh-ol-${n}`}
                                className={`flex items-center overflow-visible whitespace-nowrap ${edgeCls} ${
                                  n === 1
                                    ? 'text-cyan-700 dark:text-cyan-300'
                                    : n === 25
                                      ? 'text-amber-700 dark:text-amber-300'
                                      : mod === 1 || mod === 0
                                        ? 'text-slate-900 dark:text-white'
                                        : 'text-rose-700/85 dark:text-rose-300/80'
                                }`}
                              >
                                {n % 2 !== 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-[repeat(25,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
                            const mod = n % 5;
                            const edgeCls =
                              mod === 1
                                ? 'justify-start pl-[2px]'
                                : mod === 0
                                  ? 'justify-end pr-[2px]'
                                  : 'justify-center';
                            return (
                              <span
                                key={`mh-el-${n}`}
                                className={`flex items-center overflow-visible whitespace-nowrap ${edgeCls} ${
                                  mod === 1 || mod === 0
                                    ? 'text-slate-900 dark:text-white'
                                    : 'text-sky-700/85 dark:text-sky-300/80'
                                }`}
                              >
                                {n % 2 === 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`w-[1.5px] shrink-0 -my-1 ${
                        rulerShowMidline
                          ? 'bg-amber-600/80 dark:bg-amber-400/80'
                          : 'bg-slate-400/45 dark:bg-slate-500/45'
                      }`}
                    />
                    <div className="flex-1 min-w-0 pl-[6px]">
                      <div className="relative flex flex-col gap-[3px]">
                        {(['20%', '40%', '60%', '80%'] as const).map((pct) => (
                          <span
                            key={`mhg-r-${pct}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-1 -bottom-1 w-[1px] bg-slate-400/75 dark:bg-slate-500/65"
                            style={{ left: pct }}
                          />
                        ))}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1 -bottom-1 right-0 w-[1px] bg-slate-400/75 dark:bg-slate-500/65"
                        />
                        <div className="grid grid-cols-[repeat(25,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 26).map((n) => {
                            const mod = n % 5;
                            const edgeCls =
                              mod === 1
                                ? 'justify-start pl-[2px]'
                                : mod === 0
                                  ? 'justify-end pr-[2px]'
                                  : 'justify-center';
                            return (
                              <span
                                key={`mh-or-${n}`}
                                className={`flex items-center overflow-visible whitespace-nowrap ${edgeCls} ${
                                  mod === 1 || mod === 0
                                    ? 'text-slate-900 dark:text-white'
                                    : 'text-rose-700/85 dark:text-rose-300/80'
                                }`}
                              >
                                {n % 2 !== 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-[repeat(25,minmax(0,1fr))]">
                          {Array.from({ length: 25 }, (_, i) => i + 26).map((n) => {
                            const mod = n % 5;
                            const edgeCls =
                              mod === 1
                                ? 'justify-start pl-[2px]'
                                : mod === 0
                                  ? 'justify-end pr-[2px]'
                                  : 'justify-center';
                            return (
                              <span
                                key={`mh-er-${n}`}
                                className={`flex items-center overflow-visible whitespace-nowrap ${edgeCls} ${
                                  n === 50
                                    ? 'text-cyan-700 dark:text-cyan-300'
                                    : n === 26
                                      ? 'text-amber-700 dark:text-amber-300'
                                      : mod === 1 || mod === 0
                                        ? 'text-slate-900 dark:text-white'
                                        : 'text-sky-700/85 dark:text-sky-300/80'
                                }`}
                              >
                                {n % 2 === 0 ? (
                                  <span className="inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0">
                                    {n}
                                  </span>
                                ) : null}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <span className="w-[36px] sm:w-[42px] shrink-0 text-center">E</span>
            </div>
          )}
          <div
            ref={cardsGridRef}
            className="flex flex-col gap-0 -mx-3 sm:mx-0"
          >
            {visibleDraws.map((draw) => (
              <DrawRulerRow
                key={draw.date}
                draw={draw}
                drawNumber={drawNumberByDate.get(draw.date)}
                highlightedAdvancedRules={advancedRules}
                highlightedPIEvenCounts={headerFilters.piEvenCounts}
                blockGapFilters={blockGapFilters}
                isActive={activeDrawDate === draw.date}
                rulerType={rulerType}
                showMidline={rulerShowMidline}
                numbersMode={rulerNumbersMode}
                matrixCells={rulerMatrixCells}
                eliminatedMode={rulerEliminatedMode}
                showPI={rulerShowPI}
                onActivate={handleActivateDraw}
                onOpenPreview={setPreviewDraw}
                onSelectPIEvenCount={handleSelectPIEvenCount}
                onToggleAdvancedExactRule={onToggleAdvancedExactRule}
                onToggleBlockGapFilter={onToggleBlockGapFilter}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-[#26354f] shadow-sm dark:shadow-xs text-[13px] font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1b273d] transition-colors cursor-pointer"
              >
                Încarcă încă {Math.min(PAGE_SIZE, filteredDraws.length - visibleCount)} extrageri
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredDraws.length)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-[13px] font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Afișează toate ({filteredDraws.length})
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {markedNumbers.length > 0 && (
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-50/75 dark:bg-amber-950/30 dark:border-amber-400/35 px-3 py-2 text-xs">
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
                  <X className="w-3.5 h-3.5" />
                  <span>Șterge</span>
                </button>
              )}
            </div>
          )}
          <div
            ref={cardsGridRef}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-2.5"
          >
            {visibleDraws.map((draw) => (
              <DrawCard
                key={draw.date}
                draw={draw}
                drawNumber={drawNumberByDate.get(draw.date)}
                markedNumbers={markedNumbers}
                highlightedNumbers={searchedNums}
                highlightedEuroNumbers={searchedEuros}
                highlightedLine1Diffs={searchedLine1}
                highlightedEuroLine1Diffs={searchedEuroLine1}
                highlightedLine2Diffs={searchedLine2}
                highlightedEuroLine2Diffs={searchedEuroLine2}
                highlightedLine3Diffs={searchedLine3}
                highlightedLine4Digits={searchedLine4}
                highlightedAbsValues={searchedAbs}
                highlightedMainPositions={posFilters.main}
                highlightedEuroPositions={posFilters.euro}
                highlightedLine1Positions={posFilters.line1}
                highlightedEuroLine1Positions={posFilters.euroLine1}
                highlightedLine2Positions={posFilters.line2}
                highlightedEuroLine2Positions={posFilters.euroLine2}
                highlightedLine3Positions={posFilters.line3}
                highlightedPIEvenCounts={headerFilters.piEvenCounts}
                highlightedHalvesLowCounts={headerFilters.halvesLowCounts}
                highlightedCuloriCounts={headerFilters.culoriCounts}
                highlightedParityCategoryCounts={highlightedParityCategoryCounts}
                highlightedL1Sums={headerFilters.l1Sums}
                highlightedL2Sums={headerFilters.l2Sums}
                highlightedL3Sums={headerFilters.l3Sums}
                highlightedL1Uniques={headerFilters.l1Uniques}
                highlightedL2Uniques={headerFilters.l2Uniques}
                highlightedL3Uniques={headerFilters.l3Uniques}
                highlightedBDigitSums={headerFilters.bDigitSums}
                highlightedAdvancedRules={advancedRules}
                onSelectNumber={toggleMainBall}
                onSelectEuroNumber={toggleEuroBall}
                onSelectLine1Diff={toggleMainLine1Ball}
                onSelectEuroLine1Diff={toggleEuroLine1Ball}
                onSelectLine2Diff={toggleMainLine2Ball}
                onSelectEuroLine2Diff={toggleEuroLine2Ball}
                onSelectLine3Diff={toggleMainLine3Ball}
                onSelectLine4Digit={toggleMainLine4Digit}
                onSelectAbsValue={onAbsChange ? toggleMainAbsValue : undefined}
                onSelectPIEvenCount={handleSelectPIEvenCount}
                onSelectHalvesLowCount={handleSelectHalvesLowCount}
                onSelectCuloriCount={handleSelectCuloriCount}
                onSelectParityCategoryCount={toggleParityCategoryCount}
                onSelectL1Sum={handleSelectL1Sum}
                onSelectL2Sum={handleSelectL2Sum}
                onSelectL3Sum={handleSelectL3Sum}
                onSelectL1Unique={handleSelectL1Unique}
                onSelectL2Unique={handleSelectL2Unique}
                onSelectL3Unique={handleSelectL3Unique}
                onSelectBDigitSum={handleSelectBDigitSum}
                onToggleAdvancedExactRule={onToggleAdvancedExactRule}
                onLongPressInfo={setInfoModalPayload}
                isActive={activeDrawDate === draw.date}
                onActivate={handleActivateDraw}
                stickyMainRow={stickyMainNumbers}
              />
            ))}
          </div>

          {hasMore && (
            <div className="snap-end flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-[#26354f] shadow-sm dark:shadow-xs text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1b273d] transition-colors cursor-pointer"
              >
                Încarcă încă {Math.min(PAGE_SIZE, filteredDraws.length - visibleCount)} extrageri
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredDraws.length)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-[13px] sm:text-sm font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Afișează toate ({filteredDraws.length})
              </button>
            </div>
          )}
        </>
      )}
      </div>

      <DrawLabelInfoModal
        payload={infoModalPayload}
        onClose={() => setInfoModalPayload(null)}
      />

      {previewDraw && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Bilet complet ${previewDraw.date}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewDraw(null);
          }}
        >
          <div className="w-full max-w-md max-h-[92vh] flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="font-display font-bold text-sm text-white drop-shadow-xs">
                Bilet complet{' '}
                {drawNumberByDate.get(previewDraw.date) !== undefined
                  ? `#${drawNumberByDate.get(previewDraw.date)}`
                  : ''}{' '}
                · {previewDraw.date}
              </span>
              <button
                type="button"
                onClick={() => setPreviewDraw(null)}
                aria-label="Închide biletul"
                className="min-h-[34px] min-w-[34px] rounded-lg inline-flex items-center justify-center bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-600/70 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto thin-scrollbar rounded-2xl">
              <DrawCard
                draw={previewDraw}
                drawNumber={drawNumberByDate.get(previewDraw.date)}
                markedNumbers={markedNumbers}
                highlightedNumbers={searchedNums}
                highlightedEuroNumbers={searchedEuros}
                highlightedLine1Diffs={searchedLine1}
                highlightedEuroLine1Diffs={searchedEuroLine1}
                highlightedLine2Diffs={searchedLine2}
                highlightedEuroLine2Diffs={searchedEuroLine2}
                highlightedLine3Diffs={searchedLine3}
                highlightedLine4Digits={searchedLine4}
                highlightedAbsValues={searchedAbs}
                highlightedMainPositions={posFilters.main}
                highlightedEuroPositions={posFilters.euro}
                highlightedLine1Positions={posFilters.line1}
                highlightedEuroLine1Positions={posFilters.euroLine1}
                highlightedLine2Positions={posFilters.line2}
                highlightedEuroLine2Positions={posFilters.euroLine2}
                highlightedLine3Positions={posFilters.line3}
                highlightedPIEvenCounts={headerFilters.piEvenCounts}
                highlightedHalvesLowCounts={headerFilters.halvesLowCounts}
                highlightedCuloriCounts={headerFilters.culoriCounts}
                highlightedParityCategoryCounts={highlightedParityCategoryCounts}
                highlightedL1Sums={headerFilters.l1Sums}
                highlightedL2Sums={headerFilters.l2Sums}
                highlightedL3Sums={headerFilters.l3Sums}
                highlightedL1Uniques={headerFilters.l1Uniques}
                highlightedL2Uniques={headerFilters.l2Uniques}
                highlightedL3Uniques={headerFilters.l3Uniques}
                highlightedBDigitSums={headerFilters.bDigitSums}
                highlightedAdvancedRules={advancedRules}
                onSelectNumber={toggleMainBall}
                onSelectEuroNumber={toggleEuroBall}
                onSelectLine1Diff={toggleMainLine1Ball}
                onSelectEuroLine1Diff={toggleEuroLine1Ball}
                onSelectLine2Diff={toggleMainLine2Ball}
                onSelectEuroLine2Diff={toggleEuroLine2Ball}
                onSelectLine3Diff={toggleMainLine3Ball}
                onSelectLine4Digit={toggleMainLine4Digit}
                onSelectAbsValue={onAbsChange ? toggleMainAbsValue : undefined}
                onSelectPIEvenCount={handleSelectPIEvenCount}
                onSelectHalvesLowCount={handleSelectHalvesLowCount}
                onSelectCuloriCount={handleSelectCuloriCount}
                onSelectParityCategoryCount={toggleParityCategoryCount}
                onSelectL1Sum={handleSelectL1Sum}
                onSelectL2Sum={handleSelectL2Sum}
                onSelectL3Sum={handleSelectL3Sum}
                onSelectL1Unique={handleSelectL1Unique}
                onSelectL2Unique={handleSelectL2Unique}
                onSelectL3Unique={handleSelectL3Unique}
                onSelectBDigitSum={handleSelectBDigitSum}
                onToggleAdvancedExactRule={onToggleAdvancedExactRule}
                onLongPressInfo={setInfoModalPayload}
                isActive
                stickyMainRow={false}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
