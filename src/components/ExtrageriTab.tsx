import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  X,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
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
import type { ClickedSlotHint } from '../hooks/useExtrageriFilters';

interface ExtrageriTabProps {
  allDraws: Draw[];
  filteredDraws: Draw[];
  availableYears: number[];
  selectedYear: string;
  fixMode: boolean;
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
  onToggleFixSlot: (
    field: keyof PositionalFilters,
    index: number,
    value: number
  ) => void;
  onClearPositionalField: (field: keyof PositionalFilters) => void;
  onHeaderFiltersChange: (next: HeaderQuickFilters) => void;
  onOpenNumbersModal: () => void;
  onOpenAdvancedModal: () => void;
  onRemoveAdvancedRule: (key: AdvancedFilterRuleKey) => void;
  onResetFilters: () => void;
}

const PAGE_SIZE = 60;

export const ExtrageriTab: React.FC<ExtrageriTabProps> = React.memo(({
  allDraws,
  filteredDraws,
  availableYears,
  selectedYear,
  fixMode,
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
  onToggleFixSlot,
  onClearPositionalField,
  onHeaderFiltersChange,
  onOpenNumbersModal,
  onOpenAdvancedModal,
  onRemoveAdvancedRule,
  onResetFilters,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(true);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isMobileRulesCollapsed, setIsMobileRulesCollapsed] = useState(false);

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

  const toggleMainBall = useCallback(
    (num: number, idx: number) => {
      if (fixMode) {
        onToggleFixSlot('main', idx, num);
        return;
      }
      const alreadySelected = searchedNums.includes(num);
      const next = alreadySelected
        ? searchedNums.filter((n) => n !== num)
        : [...searchedNums, num].sort((a, b) => a - b);
      onNumberChange(next.join(', '), { index: idx, value: num, added: !alreadySelected });
    },
    [fixMode, searchedNums, onNumberChange, onToggleFixSlot]
  );

  const toggleEuroBall = useCallback(
    (num: number, idx: number) => {
      if (fixMode) {
        onToggleFixSlot('euro', idx, num);
        return;
      }
      const alreadySelected = searchedEuros.includes(num);
      const next = alreadySelected
        ? searchedEuros.filter((n) => n !== num)
        : [...searchedEuros, num].sort((a, b) => a - b);
      onEuroChange(next.join(', '), { index: idx, value: num, added: !alreadySelected });
    },
    [fixMode, searchedEuros, onEuroChange, onToggleFixSlot]
  );

  const toggleMainLine1Ball = useCallback(
    (diff: number, idx: number) => {
      if (fixMode) {
        onToggleFixSlot('line1', idx, diff);
        return;
      }
      const alreadySelected = searchedLine1.includes(diff);
      const next = alreadySelected
        ? searchedLine1.filter((d) => d !== diff)
        : [...searchedLine1, diff].sort((a, b) => a - b);
      onLine1Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, searchedLine1, onLine1Change, onToggleFixSlot]
  );

  const toggleEuroLine1Ball = useCallback(
    (diff: number, idx: number) => {
      if (fixMode) {
        onToggleFixSlot('euroLine1', idx, diff);
        return;
      }
      const alreadySelected = searchedEuroLine1.includes(diff);
      const next = alreadySelected
        ? searchedEuroLine1.filter((d) => d !== diff)
        : [...searchedEuroLine1, diff].sort((a, b) => a - b);
      onEuroLine1Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, searchedEuroLine1, onEuroLine1Change, onToggleFixSlot]
  );

  const toggleMainLine2Ball = useCallback(
    (diff: number, idx: number) => {
      if (fixMode) {
        onToggleFixSlot('line2', idx, diff);
        return;
      }
      const alreadySelected = searchedLine2.includes(diff);
      const next = alreadySelected
        ? searchedLine2.filter((d) => d !== diff)
        : [...searchedLine2, diff].sort((a, b) => a - b);
      onLine2Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, searchedLine2, onLine2Change, onToggleFixSlot]
  );

  const toggleEuroLine2Ball = useCallback(
    (diff: number) => {
      if (fixMode) {
        onToggleFixSlot('euroLine2', 0, diff);
        return;
      }
      const alreadySelected = searchedEuroLine2.includes(diff);
      const next = alreadySelected
        ? searchedEuroLine2.filter((d) => d !== diff)
        : [...searchedEuroLine2, diff].sort((a, b) => a - b);
      onEuroLine2Change(next.join(', '), { index: 0, value: diff, added: !alreadySelected });
    },
    [fixMode, searchedEuroLine2, onEuroLine2Change, onToggleFixSlot]
  );

  const toggleMainLine3Ball = useCallback(
    (diff: number, idx: number) => {
      if (fixMode) {
        onToggleFixSlot('line3', idx, diff);
        return;
      }
      const alreadySelected = searchedLine3.includes(diff);
      const next = alreadySelected
        ? searchedLine3.filter((d) => d !== diff)
        : [...searchedLine3, diff].sort((a, b) => a - b);
      onLine3Change(next.join(', '), { index: idx, value: diff, added: !alreadySelected });
    },
    [fixMode, searchedLine3, onLine3Change, onToggleFixSlot]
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
      : searchedNums.length <= 4
      ? `Nr. ${searchedNums.join(', ')} (${formatSearchMatchModeLabel(searchMatchMode)})`
      : `${searchedNums.length} nr. (${formatSearchMatchModeLabel(
          searchedNums.length === 5 && searchMatchMode === 'all'
            ? 'min5'
            : searchMatchMode
        )})`;

  const euroSelectionChipLabel =
    searchedEuros.length === 1
      ? `Euro ${searchedEuros[0]}`
      : searchedEuros.length <= 3
      ? `Euro ${searchedEuros.join(', ')} (${formatEuroSearchMatchModeLabel(
          searchedEuros.length >= 3 && euroMatchMode === 'all'
            ? 'min2'
            : euroMatchMode
        )})`
      : `${searchedEuros.length} Euro (${formatEuroSearchMatchModeLabel(
          euroMatchMode === 'all' ? 'min2' : euroMatchMode
        )})`;

  const line1ChipLabel =
    searchedLine1.length === 1
      ? `L1: ${searchedLine1[0]}`
      : searchedLine1.length <= 5
      ? `L1: ${searchedLine1.join(', ')} (${formatSearchMatchModeLabel(
          searchedLine1.length === 5 && line1MatchMode === 'all'
            ? 'min5'
            : line1MatchMode
        )})`
      : `L1: ${searchedLine1.length} dif. (${formatSearchMatchModeLabel(line1MatchMode)})`;

  const euroLine1ChipLabel =
    searchedEuroLine1.length === 1
      ? `L1 Euro: ${searchedEuroLine1[0]}`
      : searchedEuroLine1.length <= 3
      ? `L1 Euro: ${searchedEuroLine1.join(', ')} (${formatEuroSearchMatchModeLabel(
          searchedEuroLine1.length >= 3 && euroLine1MatchMode === 'all'
            ? 'min2'
            : euroLine1MatchMode
        )})`
      : `L1 Euro: ${searchedEuroLine1.length} dif. (${formatEuroSearchMatchModeLabel(
          euroLine1MatchMode === 'all' ? 'min2' : euroLine1MatchMode
        )})`;

  const line2ChipLabel =
    searchedLine2.length === 1
      ? `L2: ${searchedLine2[0]}`
      : searchedLine2.length <= 4
      ? `L2: ${searchedLine2.join(', ')} (${formatSearchMatchModeLabel(
          searchedLine2.length === 4 && line2MatchMode === 'all'
            ? 'min4'
            : line2MatchMode
        )})`
      : `L2: ${searchedLine2.length} dif. (${formatSearchMatchModeLabel(
          line2MatchMode === 'all' ? 'min2' : line2MatchMode
        )})`;

  const euroLine2ChipLabel =
    searchedEuroLine2.length === 1
      ? `L2 Euro: ${searchedEuroLine2[0]}`
      : `L2 Euro: ${searchedEuroLine2.join(', ')} (≥1)`;

  const line3ChipLabel =
    searchedLine3.length === 1
      ? `L3: ${searchedLine3[0]}`
      : searchedLine3.length <= 4
      ? `L3: ${searchedLine3.join(', ')} (${formatSearchMatchModeLabel(
          searchedLine3.length === 4 && line3MatchMode === 'all'
            ? 'min4'
            : line3MatchMode
        )})`
      : `L3: ${searchedLine3.length} dif. (${formatSearchMatchModeLabel(
          line3MatchMode === 'all' ? 'min2' : line3MatchMode
        )})`;

  const line4ChipLabel =
    searchedLine4.length === 1
      ? `L4: ${searchedLine4[0]}${line4Exact ? ' (Exact)' : ''}`
      : searchedLine4.length <= 5
        ? line4Exact || line4MatchMode === 'all' || (searchedLine4.length === 5 && line4MatchMode === 'min5')
          ? `L4: ${searchedLine4.join(', ')}`
          : `L4: ${searchedLine4.join(', ')} (${formatSearchMatchModeLabel(line4MatchMode)})`
        : `L4: ${searchedLine4.length} cif. (${
            line4Exact ? 'Exact' : formatSearchMatchModeLabel(line4MatchMode)
          })`;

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
    hasActivePositionalFilters(posFilters) ||
    hasActiveHeaderQuickFilters(headerFilters);
  const hasAnyFilterActive =
    selectedYear !== 'all' ||
    hasQuickNumberSelection ||
    activeAdvCount > 0;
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
        ? `L4: ${searchedLine4.join(', ')} (Exact)`
        : searchedLine4.length >= 2
          ? `L4 ${searchedLine4.length} cif. (${formatSearchMatchModeLabel(
              searchedLine4.length === 5 && line4MatchMode === 'min5' ? 'all' : line4MatchMode
            )})`
          : `L4: ${searchedLine4[0]}`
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
        : `Culori (${headerFilters.culoriCounts.join(', ')})`
    );
  }
  if (headerFilters.ppCounts.length > 0) {
    collapsedActiveParts.push(`PP: ${headerFilters.ppCounts.join(', ')}`);
  }
  if (headerFilters.piCounts.length > 0) {
    collapsedActiveParts.push(`PI: ${headerFilters.piCounts.join(', ')}`);
  }
  if (headerFilters.ipCounts.length > 0) {
    collapsedActiveParts.push(`IP: ${headerFilters.ipCounts.join(', ')}`);
  }
  if (headerFilters.iiCounts.length > 0) {
    collapsedActiveParts.push(`II: ${headerFilters.iiCounts.join(', ')}`);
  }
  if (selectedYear !== 'all') {
    collapsedActiveParts.push(`An ${selectedYear}`);
  }
  if (activeAdvCount > 0) {
    collapsedActiveParts.push(
      activeAdvCount === 1 ? '1 filtru' : `${activeAdvCount} filtre`
    );
  }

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
    (headerFilters.iiCounts.length > 0 ? 1 : 0);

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
    (headerFilters.iiCounts.length > 0 ? 1 : 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-3 sm:gap-4 lg:gap-5 items-start">
      <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[128px] lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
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
                className={`min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-[13px] sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                  hasAnyFilterActive
                    ? 'border-amber-500/50 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60'
                    : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200'
                }`}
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
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/25 text-[13px] sm:text-sm"
          >
            <span className="font-medium text-amber-800 dark:text-amber-200">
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
                className="min-h-[32px] px-3 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                <select
                  aria-label="Filtrează după an"
                  value={selectedYear}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="flex-1 md:flex-none lg:flex-1 min-h-[44px] rounded-xl bg-slate-100/80 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <option value="all">Toți anii</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}
                    </option>
                  ))}
                </select>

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

              {activeAdvCount > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeEntries.map(([key]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onRemoveAdvancedRule(key)}
                      title="Elimină acest filtru"
                      className="min-h-[32px] px-2.5 rounded-lg border border-sky-500/35 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                <span>
                  Liste &amp; Selecție{' '}
                  <span className="font-mono-num opacity-80">
                    ({savedNumberPresets.length})
                  </span>
                </span>
              </button>

              {hasQuickNumberSelection && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activePosItems.map((item) => (
                    <button
                      key={`pos-chip-${item.field}`}
                      type="button"
                      onClick={() => onClearPositionalField(item.field)}
                      title={`Elimină filtrul pozițional ${item.prefix}`}
                      className="min-h-[32px] px-2.5 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{`${item.prefix}: ${formatPositionalSlotsLabel(item.slots)}`}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  ))}
                  {searchedNums.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onNumberChange('')}
                      title="Elimină numerele principale selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{mainSelectionChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedEuros.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onEuroChange('')}
                      title="Elimină numerele Euro selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{euroSelectionChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedLine1.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onLine1Change('')}
                      title="Elimină distanțele L1 principale selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-violet-500/30 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{line1ChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedEuroLine1.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onEuroLine1Change('')}
                      title="Elimină distanțele L1 Euro selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-teal-500/30 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{euroLine1ChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedLine2.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onLine2Change('')}
                      title="Elimină distanțele L2 principale selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{line2ChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedEuroLine2.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onEuroLine2Change('')}
                      title="Elimină distanțele L2 Euro selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{euroLine2ChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedLine3.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onLine3Change('')}
                      title="Elimină tranzițiile L3 selectate"
                      className="min-h-[32px] px-2.5 rounded-lg border border-orange-500/30 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{line3ChipLabel}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {searchedLine4.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onLine4Change('')}
                        title="Elimină cifrele L4 selectate"
                        className="min-h-[32px] px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{line4ChipLabel}</span>
                        <X className="w-3.5 h-3.5 opacity-75" />
                      </button>
                      {searchedLine4.length >= 2 && (
                        <div
                          role="group"
                          aria-label="Mod potrivire Linia 4"
                          className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-100/90 dark:bg-[#182338] shrink-0"
                        >
                          <button
                            type="button"
                            aria-pressed={!line4Exact}
                            onClick={() => {
                              if (line4Exact) onLine4ExactChange(false);
                            }}
                            title="Conține toate cifrele selectate (pot apărea și altele)"
                            className={`min-h-[26px] px-2 rounded-md text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              !line4Exact
                                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            Toate
                          </button>
                          <button
                            type="button"
                            aria-pressed={line4Exact}
                            onClick={() => {
                              if (!line4Exact) onLine4ExactChange(true);
                            }}
                            title="Doar aceste cifre, fără alte cifre în plus"
                            className={`min-h-[26px] px-2 rounded-md text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              line4Exact
                                ? 'bg-amber-500 text-white dark:bg-amber-500 dark:text-slate-950 font-bold shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            Exact
                          </button>
                        </div>
                      )}
                    </>
                  )}
                  {headerFilters.piEvenCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, piEvenCounts: [] })
                      }
                      title="Elimină filtrul de paritate P · I"
                      className="min-h-[32px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>
                        {headerFilters.piEvenCounts.length === 1
                          ? `${headerFilters.piEvenCounts[0]}P · ${5 - headerFilters.piEvenCounts[0]}I`
                          : `P/I: ${headerFilters.piEvenCounts
                              .map((p) => `${p}P·${5 - p}I`)
                              .join(', ')}`}
                      </span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {headerFilters.halvesLowCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, halvesLowCounts: [] })
                      }
                      title="Elimină filtrul de jumătăți 1–25 / 26–50"
                      className="min-h-[32px] px-2.5 rounded-lg border border-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>
                        {headerFilters.halvesLowCounts.length === 1
                          ? `1–25:${headerFilters.halvesLowCounts[0]} · 26–50:${5 - headerFilters.halvesLowCounts[0]}`
                          : `Jum.: ${headerFilters.halvesLowCounts
                              .map((l) => `${l}/${5 - l}`)
                              .join(', ')}`}
                      </span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {headerFilters.culoriCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, culoriCounts: [] })
                      }
                      title="Elimină filtrul Culori"
                      className="min-h-[32px] px-2.5 rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>
                        Culori:{' '}
                        {headerFilters.culoriCounts.map((c) => `${c}/4`).join(', ')}
                      </span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {headerFilters.ppCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, ppCounts: [] })
                      }
                      title="Elimină filtrul PP"
                      className="min-h-[32px] px-2.5 rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>PP: {headerFilters.ppCounts.join(', ')}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {headerFilters.piCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, piCounts: [] })
                      }
                      title="Elimină filtrul PI"
                      className="min-h-[32px] px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>PI: {headerFilters.piCounts.join(', ')}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {headerFilters.ipCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, ipCounts: [] })
                      }
                      title="Elimină filtrul IP"
                      className="min-h-[32px] px-2.5 rounded-lg border border-purple-500/30 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>IP: {headerFilters.ipCounts.join(', ')}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                  {headerFilters.iiCounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onHeaderFiltersChange({ ...headerFilters, iiCounts: [] })
                      }
                      title="Elimină filtrul II"
                      className="min-h-[32px] px-2.5 rounded-lg border border-red-500/30 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>II: {headerFilters.iiCounts.join(', ')}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </aside>

      {/* Right Column: Sticky Action Row + Chips + Draw cards */}
      <div className="space-y-2.5 sm:space-y-3 min-w-0">
        {/* Sticky Action Row (Year, Filtre, Selecție & Reset) directly under Istoric */}
        <div className="lg:hidden sticky top-[94px] md:top-[116px] z-[15] -mx-3 sm:-mx-6 px-3 sm:px-6 py-1.5 bg-[#eef2f7]/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#1c2940]">
          <div
            className={`grid items-center gap-1 min-[390px]:gap-1.5 ${
              hasAnyFilterActive
                ? 'grid-cols-[minmax(0,1fr)_auto_auto_auto]'
                : 'grid-cols-[minmax(0,1fr)_auto_auto]'
            }`}
          >
            <select
              aria-label="Filtrează după an"
              value={selectedYear}
              onChange={(e) => onYearChange(e.target.value)}
              className={`h-[38px] w-full min-w-0 rounded-xl border px-2 min-[390px]:px-2.5 text-[12px] min-[390px]:text-[12.5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 transition-colors cursor-pointer ${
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

            <button
              type="button"
              onClick={onOpenAdvancedModal}
              className={`h-[38px] px-2 min-[390px]:px-3 rounded-xl border text-[12px] min-[390px]:text-[12.5px] font-bold inline-flex items-center justify-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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
              className={`h-[38px] px-2 min-[390px]:px-3 rounded-xl border text-[12px] min-[390px]:text-[12.5px] font-bold inline-flex items-center justify-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                hasQuickNumberSelection
                  ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] text-slate-800 dark:text-slate-100'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
              <span>
                Selecție{' '}
                <span className="font-mono-num opacity-80">
                  ({savedNumberPresets.length})
                </span>
              </span>
            </button>

            {hasAnyFilterActive && (
              <button
                type="button"
                onClick={onResetFilters}
                aria-label="Resetează toate filtrele"
                className="h-[38px] px-2 min-[390px]:px-2.5 rounded-xl border border-amber-500/45 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 text-[12px] min-[390px]:text-[12.5px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Collapsible & Scrollable Active Rules Panel (1 rule per row, >= 3 rows visible) */}
        {mobileActiveRowCount > 0 && (
          <section
            aria-label="Filtre active Extrageri"
            className="lg:hidden rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs overflow-hidden"
          >
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsMobileRulesCollapsed((v) => !v)}
                aria-expanded={!isMobileRulesCollapsed}
                className="min-w-0 flex-1 text-left flex items-center gap-2 cursor-pointer"
              >
                <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0">
                  Filtre active ({mobileActiveRowCount})
                </span>
                {isMobileRulesCollapsed && collapsedActiveParts.length > 0 && (
                  <span className="text-[11.5px] font-mono-num text-sky-700 dark:text-sky-400 truncate">
                    · {collapsedActiveParts.join(' · ')}
                  </span>
                )}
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
              <div className="px-3 pb-2.5 pt-1.5 border-t border-slate-100 dark:border-[#22304a]">
                <div className="max-h-[126px] overflow-y-auto overscroll-contain pr-1 space-y-1.5">
                  {activePosItems.map((item) => (
                    <div key={`mob-pos-${item.field}`} className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onClearPositionalField(item.field)}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{`${item.prefix}: ${formatPositionalSlotsLabel(item.slots)}`}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  ))}
                  {searchedNums.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onNumberChange('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{mainSelectionChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedEuros.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onEuroChange('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{euroSelectionChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedLine1.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onLine1Change('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-violet-500/30 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{line1ChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedEuroLine1.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onEuroLine1Change('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-teal-500/30 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{euroLine1ChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedLine2.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onLine2Change('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{line2ChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedEuroLine2.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onEuroLine2Change('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{euroLine2ChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedLine3.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onLine3Change('')}
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-orange-500/30 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{line3ChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {searchedLine4.length > 0 && (
                    <div className="flex items-center justify-between gap-2 min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onLine4Change('')}
                        className="min-w-0 min-h-[30px] px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{line4ChipLabel}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                      {searchedLine4.length >= 2 && (
                        <div
                          role="group"
                          aria-label="Mod potrivire Linia 4"
                          className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-100/90 dark:bg-[#182338] shrink-0"
                        >
                          <button
                            type="button"
                            aria-pressed={!line4Exact}
                            onClick={() => {
                              if (line4Exact) onLine4ExactChange(false);
                            }}
                            title="Conține toate cifrele selectate (pot apărea și altele)"
                            className={`min-h-[26px] px-2 rounded-md text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              !line4Exact
                                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            Toate
                          </button>
                          <button
                            type="button"
                            aria-pressed={line4Exact}
                            onClick={() => {
                              if (!line4Exact) onLine4ExactChange(true);
                            }}
                            title="Doar aceste cifre, fără alte cifre în plus"
                            className={`min-h-[26px] px-2 rounded-md text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              line4Exact
                                ? 'bg-amber-500 text-white dark:bg-amber-500 dark:text-slate-950 font-bold shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            Exact
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  {headerFilters.piEvenCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, piEvenCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">
                          {headerFilters.piEvenCounts.length === 1
                            ? `${headerFilters.piEvenCounts[0]}P · ${5 - headerFilters.piEvenCounts[0]}I`
                            : `P/I: ${headerFilters.piEvenCounts
                                .map((p) => `${p}P·${5 - p}I`)
                                .join(', ')}`}
                        </span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {headerFilters.halvesLowCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, halvesLowCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">
                          {headerFilters.halvesLowCounts.length === 1
                            ? `1–25:${headerFilters.halvesLowCounts[0]} · 26–50:${5 - headerFilters.halvesLowCounts[0]}`
                            : `Jum.: ${headerFilters.halvesLowCounts
                                .map((l) => `${l}/${5 - l}`)
                                .join(', ')}`}
                        </span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {headerFilters.culoriCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, culoriCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">
                          Culori: {headerFilters.culoriCounts.map((c) => `${c}/4`).join(', ')}
                        </span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {headerFilters.ppCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, ppCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-blue-500/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">PP: {headerFilters.ppCounts.join(', ')}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {headerFilters.piCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, piCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">PI: {headerFilters.piCounts.join(', ')}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {headerFilters.ipCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, ipCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-purple-500/30 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">IP: {headerFilters.ipCounts.join(', ')}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {headerFilters.iiCounts.length > 0 && (
                    <div className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() =>
                          onHeaderFiltersChange({ ...headerFilters, iiCounts: [] })
                        }
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-red-500/30 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">II: {headerFilters.iiCounts.join(', ')}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  )}
                  {activeEntries.map(([key]) => (
                    <div key={`mob-${key}`} className="flex items-center min-h-[30px]">
                      <button
                        type="button"
                        onClick={() => onRemoveAdvancedRule(key)}
                        title="Elimină acest filtru"
                        className="max-w-full min-h-[30px] px-2.5 rounded-lg border border-sky-500/35 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 truncate cursor-pointer"
                      >
                        <span className="truncate">{formatAdvancedRuleLabel(key, advancedRules[key])}</span>
                        <X className="w-3 h-3 opacity-75 shrink-0" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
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
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
            {visibleDraws.map((draw) => (
              <DrawCard
                key={draw.date}
                draw={draw}
                highlightedNumbers={searchedNums}
                highlightedEuroNumbers={searchedEuros}
                highlightedLine1Diffs={searchedLine1}
                highlightedEuroLine1Diffs={searchedEuroLine1}
                highlightedLine2Diffs={searchedLine2}
                highlightedEuroLine2Diffs={searchedEuroLine2}
                highlightedLine3Diffs={searchedLine3}
                highlightedLine4Digits={searchedLine4}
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
                onSelectNumber={toggleMainBall}
                onSelectEuroNumber={toggleEuroBall}
                onSelectLine1Diff={toggleMainLine1Ball}
                onSelectEuroLine1Diff={toggleEuroLine1Ball}
                onSelectLine2Diff={toggleMainLine2Ball}
                onSelectEuroLine2Diff={toggleEuroLine2Ball}
                onSelectLine3Diff={toggleMainLine3Ball}
                onSelectLine4Digit={toggleMainLine4Digit}
                onSelectPIEvenCount={handleSelectPIEvenCount}
                onSelectHalvesLowCount={handleSelectHalvesLowCount}
                onSelectCuloriCount={handleSelectCuloriCount}
                onSelectParityCategoryCount={toggleParityCategoryCount}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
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

    </div>
  );
});
