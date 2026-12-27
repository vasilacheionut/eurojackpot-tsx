import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AdvancedFilterRules,
  Draw,
  HeaderQuickFilters,
  PositionalFilters,
} from '../types/eurojackpot';
import {
  adjustEuroModeForCount,
  adjustLine2MainModeForCount,
  adjustLine4ModeForCount,
  adjustMainModeForCount,
  convertFiltersForFixMode,
  convertSingleFieldForFixMode,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEFAULT_POSITIONAL_FILTERS,
  hasActivePositionalFilters,
  matchesAdvancedRules,
  matchesEuroLine1Diffs,
  matchesEuroLine2Diffs,
  matchesEuroSearchNumbers,
  matchesHeaderQuickFilters,
  matchesMainLine1Diffs,
  matchesMainLine2Diffs,
  matchesMainLine3Diffs,
  matchesMainLine4Digits,
  matchesMainAbsValues,
  matchesPositionalFilters,
  matchesSearchNumbers,
  normalizeAdvancedRules,
  normalizeEuroSearchMatchMode,
  normalizeHeaderQuickFilters,
  normalizePositionalFilters,
  normalizeSearchMatchMode,
  parseAbsValues,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  prunePositionalMemory,
  updateClickedPositionalSlot,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';

export interface ClickedSlotHint {
  index: number;
  value: number;
  added: boolean;
}

export type BlockGapSide = 'left' | 'right';
export type BlockGapLayer = 'g5' | 'g3';

export interface BlockGapFilter {
  /** Block index 0..9 corresponding to blocks 1–5 … 46–50 (or 2–4 … 47–49 for g3) */
  blockIndex: number;
  /** 'left' = from block start forward; 'right' = from block end backward */
  side: BlockGapSide;
  /** Exact distance (0..24) to nearest drawn ball in the same half, or null for '—' (none) */
  value: number | null;
  /** Separator layer: 'g5' (default: 1,5..46,50) or 'g3' (2,4..47,49) */
  layer?: BlockGapLayer;
}

export function computeBlockSeparatorGaps(
  sortedMain: number[],
  blockIndex: number,
  layer: BlockGapLayer = 'g5'
): { leftGap: number | null; rightGap: number | null } {
  const start = layer === 'g3' ? blockIndex * 5 + 2 : blockIndex * 5 + 1;
  const end = layer === 'g3' ? blockIndex * 5 + 4 : start + 4;
  const halfStart = blockIndex < 5 ? 1 : 26;
  const halfEnd = blockIndex < 5 ? 25 : 50;
  const halfNums = sortedMain.filter((n) => n >= halfStart && n <= halfEnd);

  const nextBall = halfNums.find((n) => n >= start);
  const leftGap = nextBall !== undefined ? nextBall - start : null;

  let prevBall: number | undefined;
  for (let i = halfNums.length - 1; i >= 0; i--) {
    if (halfNums[i] <= end) {
      prevBall = halfNums[i];
      break;
    }
  }
  const rightGap = prevBall !== undefined ? end - prevBall : null;

  return { leftGap, rightGap };
}

function normalizeBlockGapFilters(raw: unknown): BlockGapFilter[] {
  if (!Array.isArray(raw)) return [];
  const valid: BlockGapFilter[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<BlockGapFilter>;
    if (
      typeof obj.blockIndex !== 'number' ||
      !Number.isInteger(obj.blockIndex) ||
      obj.blockIndex < 0 ||
      obj.blockIndex > 9
    ) {
      continue;
    }
    if (obj.side !== 'left' && obj.side !== 'right') continue;
    const layer: BlockGapLayer = obj.layer === 'g3' ? 'g3' : 'g5';
    if (obj.value === null) {
      valid.push({ blockIndex: obj.blockIndex, side: obj.side, value: null, layer });
    } else if (
      typeof obj.value === 'number' &&
      Number.isInteger(obj.value) &&
      obj.value >= 0 &&
      obj.value <= 24
    ) {
      valid.push({
        blockIndex: obj.blockIndex,
        side: obj.side,
        value: obj.value,
        layer,
      });
    }
  }
  return valid;
}

function matchesBlockGapFilters(draw: Draw, filters: BlockGapFilter[]): boolean {
  if (filters.length === 0) return true;
  if (draw.mainNumbers.length !== 5) return false;
  const sorted = [...draw.mainNumbers].sort((a, b) => a - b);
  for (const f of filters) {
    const layer: BlockGapLayer = f.layer === 'g3' ? 'g3' : 'g5';
    const { leftGap, rightGap } = computeBlockSeparatorGaps(
      sorted,
      f.blockIndex,
      layer
    );
    const actual = f.side === 'left' ? leftGap : rightGap;
    if (actual !== f.value) return false;
  }
  return true;
}

const STORAGE_KEY_FILTERS = 'ej_filters_state_v14';

interface StoredFiltersSnapshot {
  selectedYear: string;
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
  searchAbs: string;
  absMatchMode: SearchMatchMode;
  absExact: boolean;
  posFilters: PositionalFilters;
  headerFilters: HeaderQuickFilters;
  advancedRules: AdvancedFilterRules;
  blockGapFilters: BlockGapFilter[];
}

function loadSavedFiltersSnapshot(): StoredFiltersSnapshot {
  const defaults: StoredFiltersSnapshot = {
    selectedYear: 'all',
    searchNumber: '',
    searchMatchMode: 'all',
    searchEuro: '',
    euroMatchMode: 'all',
    searchLine1: '',
    line1MatchMode: 'all',
    searchEuroLine1: '',
    euroLine1MatchMode: 'all',
    searchLine2: '',
    line2MatchMode: 'all',
    searchEuroLine2: '',
    searchLine3: '',
    line3MatchMode: 'all',
    searchLine4: '',
    line4MatchMode: 'all',
    line4Exact: false,
    searchAbs: '',
    absMatchMode: 'all',
    absExact: false,
    posFilters: normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS),
    headerFilters: DEFAULT_HEADER_QUICK_FILTERS,
    advancedRules: DEFAULT_ADVANCED_RULES,
    blockGapFilters: [],
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY_FILTERS);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return defaults;

    return {
      selectedYear: typeof saved.year === 'string' ? saved.year : 'all',
      searchNumber: typeof saved.number === 'string' ? saved.number : '',
      searchMatchMode: normalizeSearchMatchMode(saved.matchMode),
      searchEuro: typeof saved.euro === 'string' ? saved.euro : '',
      euroMatchMode: normalizeEuroSearchMatchMode(saved.euroMatchMode),
      searchLine1: typeof saved.line1 === 'string' ? saved.line1 : '',
      line1MatchMode: normalizeSearchMatchMode(saved.line1MatchMode),
      searchEuroLine1:
        typeof saved.euroLine1 === 'string' ? saved.euroLine1 : '',
      euroLine1MatchMode: normalizeEuroSearchMatchMode(saved.euroLine1MatchMode),
      searchLine2: typeof saved.line2 === 'string' ? saved.line2 : '',
      line2MatchMode: normalizeSearchMatchMode(saved.line2MatchMode),
      searchEuroLine2:
        typeof saved.euroLine2 === 'string' ? saved.euroLine2 : '',
      searchLine3: typeof saved.line3 === 'string' ? saved.line3 : '',
      line3MatchMode: normalizeSearchMatchMode(saved.line3MatchMode),
      searchLine4: typeof saved.line4 === 'string' ? saved.line4 : '',
      line4MatchMode: normalizeSearchMatchMode(saved.line4MatchMode),
      line4Exact: Boolean(saved.line4Exact),
      searchAbs: typeof saved.abs === 'string' ? saved.abs : '',
      absMatchMode: normalizeSearchMatchMode(saved.absMatchMode),
      absExact: Boolean(saved.absExact),
      posFilters: normalizePositionalFilters(saved.posFilters),
      headerFilters: normalizeHeaderQuickFilters(saved.headerFilters),
      advancedRules:
        saved.modalRules && typeof saved.modalRules === 'object'
          ? normalizeAdvancedRules(saved.modalRules)
          : DEFAULT_ADVANCED_RULES,
      blockGapFilters: normalizeBlockGapFilters(saved.blockGapFilters),
    };
  } catch {
    return defaults;
  }
}

export function useExtrageriFilters(allDraws: Draw[]) {
  const initial = useMemo(() => loadSavedFiltersSnapshot(), []);

  const [selectedYear, setSelectedYear] = useState<string>(initial.selectedYear);
  const [searchNumber, setSearchNumber] = useState<string>(initial.searchNumber);
  const [searchMatchMode, setSearchMatchMode] = useState<SearchMatchMode>(
    initial.searchMatchMode
  );
  const [searchEuro, setSearchEuro] = useState<string>(initial.searchEuro);
  const [euroMatchMode, setEuroMatchMode] = useState<EuroSearchMatchMode>(
    initial.euroMatchMode
  );
  const [searchLine1, setSearchLine1] = useState<string>(initial.searchLine1);
  const [line1MatchMode, setLine1MatchMode] = useState<SearchMatchMode>(
    initial.line1MatchMode
  );
  const [searchEuroLine1, setSearchEuroLine1] = useState<string>(
    initial.searchEuroLine1
  );
  const [euroLine1MatchMode, setEuroLine1MatchMode] =
    useState<EuroSearchMatchMode>(initial.euroLine1MatchMode);
  const [searchLine2, setSearchLine2] = useState<string>(initial.searchLine2);
  const [line2MatchMode, setLine2MatchMode] = useState<SearchMatchMode>(
    initial.line2MatchMode
  );
  const [searchEuroLine2, setSearchEuroLine2] = useState<string>(
    initial.searchEuroLine2
  );
  const [searchLine3, setSearchLine3] = useState<string>(initial.searchLine3);
  const [line3MatchMode, setLine3MatchMode] = useState<SearchMatchMode>(
    initial.line3MatchMode
  );
  const [searchLine4, setSearchLine4] = useState<string>(initial.searchLine4);
  const [line4MatchMode, setLine4MatchMode] = useState<SearchMatchMode>(
    initial.line4MatchMode
  );
  const [line4Exact, setLine4Exact] = useState<boolean>(initial.line4Exact);
  const [searchAbs, setSearchAbs] = useState<string>(initial.searchAbs);
  const [absMatchMode, setAbsMatchMode] = useState<SearchMatchMode>(
    initial.absMatchMode
  );
  const [absExact, setAbsExact] = useState<boolean>(initial.absExact);
  const [posFilters, setPosFilters] = useState<PositionalFilters>(
    initial.posFilters
  );
  const [headerFilters, setHeaderFilters] = useState<HeaderQuickFilters>(
    initial.headerFilters
  );
  const [advancedRules, setAdvancedRules] = useState<AdvancedFilterRules>(
    initial.advancedRules
  );
  const [blockGapFilters, setBlockGapFilters] = useState<BlockGapFilter[]>(
    initial.blockGapFilters
  );
  const rememberedPosRef = useRef<PositionalFilters>(
    normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS)
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_FILTERS,
        JSON.stringify({
          year: selectedYear,
          number: searchNumber,
          matchMode: searchMatchMode,
          euro: searchEuro,
          euroMatchMode,
          line1: searchLine1,
          line1MatchMode,
          euroLine1: searchEuroLine1,
          euroLine1MatchMode,
          line2: searchLine2,
          line2MatchMode,
          euroLine2: searchEuroLine2,
          line3: searchLine3,
          line3MatchMode,
          line4: searchLine4,
          line4MatchMode,
          line4Exact,
          abs: searchAbs,
          absMatchMode,
          absExact,
          posFilters,
          headerFilters,
          modalRules: advancedRules,
          blockGapFilters,
        })
      );
    } catch {
      // ignore
    }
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
    searchAbs,
    absMatchMode,
    absExact,
    posFilters,
    headerFilters,
    advancedRules,
    blockGapFilters,
  ]);

  const updateFieldMemory = (
    field: keyof PositionalFilters,
    nextValues: number[],
    slotHint?: ClickedSlotHint
  ) => {
    const cur = rememberedPosRef.current[field];
    const nextSlots = slotHint
      ? updateClickedPositionalSlot(
          cur,
          slotHint.index,
          slotHint.value,
          slotHint.added,
          nextValues
        )
      : cur.map((v) => (v !== null && nextValues.includes(v) ? v : null));
    rememberedPosRef.current = {
      ...rememberedPosRef.current,
      [field]: nextSlots,
    };
  };

  const handleNumberChange = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchNumber(nextVal);
      const parsed = parsePoolNumbers(nextVal);
      setSearchMatchMode((prev) => adjustMainModeForCount(parsed.length, prev));
      updateFieldMemory('main', parsed, slotHint);
    },
    []
  );

  const handleEuroChange = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchEuro(nextVal);
      const parsed = parseEuroNumbers(nextVal);
      setEuroMatchMode((prev) => adjustEuroModeForCount(parsed.length, prev));
      updateFieldMemory('euro', parsed, slotHint);
    },
    []
  );

  const handleLine1Change = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchLine1(nextVal);
      const parsed = parseDigitDiffs(nextVal);
      setLine1MatchMode((prev) => adjustMainModeForCount(parsed.length, prev));
      updateFieldMemory('line1', parsed, slotHint);
    },
    []
  );

  const handleEuroLine1Change = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchEuroLine1(nextVal);
      const parsed = parseDigitDiffs(nextVal);
      setEuroLine1MatchMode((prev) => adjustEuroModeForCount(parsed.length, prev));
      updateFieldMemory('euroLine1', parsed, slotHint);
    },
    []
  );

  const handleLine2Change = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchLine2(nextVal);
      const parsed = parseLine2MainDiffs(nextVal);
      setLine2MatchMode((prev) => adjustLine2MainModeForCount(parsed.length, prev));
      updateFieldMemory('line2', parsed, slotHint);
    },
    []
  );

  const handleEuroLine2Change = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchEuroLine2(nextVal);
      const parsed = parseLine2EuroDiffs(nextVal);
      updateFieldMemory('euroLine2', parsed, slotHint);
    },
    []
  );

  const handleLine3Change = useCallback(
    (nextVal: string, slotHint?: ClickedSlotHint) => {
      setSearchLine3(nextVal);
      const parsed = parseDigitDiffs(nextVal);
      setLine3MatchMode((prev) => adjustLine2MainModeForCount(parsed.length, prev));
      updateFieldMemory('line3', parsed, slotHint);
    },
    []
  );

  const handleLine4Change = useCallback((nextVal: string) => {
    setSearchLine4(nextVal);
    const count = parseDigitDiffs(nextVal).length;
    setLine4MatchMode((prev) => adjustLine4ModeForCount(count, prev));
    if (count < 2) setLine4Exact(false);
  }, []);

  const handleAbsChange = useCallback((nextVal: string) => {
    setSearchAbs(nextVal);
    const count = parseAbsValues(nextVal).length;
    setAbsMatchMode((prev) => adjustLine4ModeForCount(count, prev));
    if (count < 2) setAbsExact(false);
  }, []);

  const togglePositionalSlot = useCallback(
    (field: keyof PositionalFilters, index: number, value: number) => {
      setPosFilters((prev) => {
        const arr = [...prev[field]];
        if (index < 0 || index >= arr.length) return prev;
        arr[index] = arr[index] === value ? null : value;
        const nextPos = normalizePositionalFilters({ ...prev, [field]: arr });
        rememberedPosRef.current = {
          ...rememberedPosRef.current,
          [field]: nextPos[field],
        };
        return nextPos;
      });
    },
    []
  );

  const clearPositionalField = useCallback((field: keyof PositionalFilters) => {
    setPosFilters((prev) => {
      const nextPos = normalizePositionalFilters({
        ...prev,
        [field]: Array(prev[field].length).fill(null),
      });
      rememberedPosRef.current = {
        ...rememberedPosRef.current,
        [field]: nextPos[field],
      };
      return nextPos;
    });
  }, []);

  const handleApplyNumbersSelection = useCallback(
    (
      nextNumber: string,
      nextMatchMode: SearchMatchMode,
      nextEuro: string,
      nextEuroMatchMode: EuroSearchMatchMode,
      nextLine1: string,
      nextLine1MatchMode: SearchMatchMode,
      nextEuroLine1: string,
      nextEuroLine1MatchMode: EuroSearchMatchMode,
      nextLine2: string,
      nextLine2MatchMode: SearchMatchMode,
      nextEuroLine2: string,
      nextLine3: string,
      nextLine3MatchMode: SearchMatchMode,
      nextLine4: string,
      nextLine4MatchMode: SearchMatchMode,
      nextHeaderFilters: HeaderQuickFilters,
      nextPosFilters?: PositionalFilters,
      nextLine4Exact?: boolean
    ) => {
      setSearchNumber(nextNumber);
      setSearchMatchMode(nextMatchMode);
      setSearchEuro(nextEuro);
      setEuroMatchMode(nextEuroMatchMode);
      setSearchLine1(nextLine1);
      setLine1MatchMode(nextLine1MatchMode);
      setSearchEuroLine1(nextEuroLine1);
      setEuroLine1MatchMode(nextEuroLine1MatchMode);
      setSearchLine2(nextLine2);
      setLine2MatchMode(nextLine2MatchMode);
      setSearchEuroLine2(nextEuroLine2);
      setSearchLine3(nextLine3);
      setLine3MatchMode(nextLine3MatchMode);
      setSearchLine4(nextLine4);
      setLine4MatchMode(nextLine4MatchMode);
      setHeaderFilters(normalizeHeaderQuickFilters(nextHeaderFilters));
      if (nextPosFilters !== undefined) {
        const normPos = normalizePositionalFilters(nextPosFilters);
        setPosFilters(normPos);
        rememberedPosRef.current = hasActivePositionalFilters(normPos)
          ? normPos
          : prunePositionalMemory(rememberedPosRef.current, {
              searchNumber: nextNumber,
              searchEuro: nextEuro,
              searchLine1: nextLine1,
              searchEuroLine1: nextEuroLine1,
              searchLine2: nextLine2,
              searchEuroLine2: nextEuroLine2,
              searchLine3: nextLine3,
            });
      } else {
        rememberedPosRef.current = prunePositionalMemory(rememberedPosRef.current, {
          searchNumber: nextNumber,
          searchEuro: nextEuro,
          searchLine1: nextLine1,
          searchEuroLine1: nextEuroLine1,
          searchLine2: nextLine2,
          searchEuroLine2: nextEuroLine2,
          searchLine3: nextLine3,
        });
      }
      if (nextLine4Exact !== undefined) {
        setLine4Exact(Boolean(nextLine4Exact) && parseDigitDiffs(nextLine4).length >= 2);
      } else if (parseDigitDiffs(nextLine4).length < 2) {
        setLine4Exact(false);
      }
    },
    []
  );

  const applyFixModeTransition = useCallback(
    (nextFixMode: boolean, referenceDraw?: Draw | null) => {
      const converted = convertFiltersForFixMode(
        {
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
        },
        nextFixMode,
        rememberedPosRef.current,
        referenceDraw
      );
      rememberedPosRef.current = converted.rememberedPosSlots;
      setSearchNumber(converted.state.searchNumber);
      setSearchMatchMode(converted.state.searchMatchMode);
      setSearchEuro(converted.state.searchEuro);
      setEuroMatchMode(converted.state.euroMatchMode);
      setSearchLine1(converted.state.searchLine1);
      setLine1MatchMode(converted.state.line1MatchMode);
      setSearchEuroLine1(converted.state.searchEuroLine1);
      setEuroLine1MatchMode(converted.state.euroLine1MatchMode);
      setSearchLine2(converted.state.searchLine2);
      setLine2MatchMode(converted.state.line2MatchMode);
      setSearchEuroLine2(converted.state.searchEuroLine2);
      setSearchLine3(converted.state.searchLine3);
      setLine3MatchMode(converted.state.line3MatchMode);
      setLine4Exact(converted.state.line4Exact);
      setPosFilters(converted.state.posFilters);
    },
    [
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
    ]
  );

  const togglePositionalFieldExact = useCallback(
    (
      field: keyof PositionalFilters,
      targetExact: boolean,
      referenceDraw?: Draw | null
    ) => {
      const refDraw = referenceDraw ?? allDraws[0] ?? null;
      const converted = convertSingleFieldForFixMode(
        {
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
        },
        field,
        targetExact,
        rememberedPosRef.current,
        refDraw
      );
      rememberedPosRef.current = converted.rememberedPosSlots;
      setSearchNumber(converted.state.searchNumber);
      setSearchMatchMode(converted.state.searchMatchMode);
      setSearchEuro(converted.state.searchEuro);
      setEuroMatchMode(converted.state.euroMatchMode);
      setSearchLine1(converted.state.searchLine1);
      setLine1MatchMode(converted.state.line1MatchMode);
      setSearchEuroLine1(converted.state.searchEuroLine1);
      setEuroLine1MatchMode(converted.state.euroLine1MatchMode);
      setSearchLine2(converted.state.searchLine2);
      setLine2MatchMode(converted.state.line2MatchMode);
      setSearchEuroLine2(converted.state.searchEuroLine2);
      setSearchLine3(converted.state.searchLine3);
      setLine3MatchMode(converted.state.line3MatchMode);
      setPosFilters(converted.state.posFilters);
    },
    [
      allDraws,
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
    ]
  );

  const handleResetFilters = useCallback(() => {
    setSelectedYear('all');
    setSearchNumber('');
    setSearchMatchMode('all');
    setSearchEuro('');
    setEuroMatchMode('all');
    setSearchLine1('');
    setLine1MatchMode('all');
    setSearchEuroLine1('');
    setEuroLine1MatchMode('all');
    setSearchLine2('');
    setLine2MatchMode('all');
    setSearchEuroLine2('');
    setSearchLine3('');
    setLine3MatchMode('all');
    setSearchLine4('');
    setLine4MatchMode('all');
    setLine4Exact(false);
    setSearchAbs('');
    setAbsMatchMode('all');
    setAbsExact(false);
    setPosFilters(normalizePositionalFilters(null));
    rememberedPosRef.current = normalizePositionalFilters(null);
    setHeaderFilters(DEFAULT_HEADER_QUICK_FILTERS);
    setAdvancedRules(DEFAULT_ADVANCED_RULES);
    setBlockGapFilters([]);
    try {
      localStorage.removeItem(STORAGE_KEY_FILTERS);
    } catch {
      // ignore
    }
  }, []);

  const toggleBlockGapFilter = useCallback(
    (
      blockIndex: number,
      side: BlockGapSide,
      value: number | null,
      layer: BlockGapLayer = 'g5'
    ) => {
      setBlockGapFilters((prev) => {
        const matchLayer = (f: BlockGapFilter) => (f.layer ?? 'g5') === layer;
        const isSame = prev.some(
          (f) =>
            matchLayer(f) &&
            f.blockIndex === blockIndex &&
            f.side === side &&
            f.value === value
        );
        if (isSame) {
          return prev.filter(
            (f) => !(matchLayer(f) && f.blockIndex === blockIndex && f.side === side)
          );
        }
        const filtered = prev.filter(
          (f) => !(matchLayer(f) && f.blockIndex === blockIndex && f.side === side)
        );
        const nextEntry: BlockGapFilter = { blockIndex, side, value, layer };
        return [...filtered, nextEntry].sort((a, b) => {
          const la = a.layer ?? 'g5';
          const lb = b.layer ?? 'g5';
          if (la !== lb) return la === 'g3' ? -1 : 1;
          if (a.blockIndex !== b.blockIndex) return a.blockIndex - b.blockIndex;
          return a.side === 'left' ? -1 : b.side === 'left' ? 1 : 0;
        });
      });
    },
    []
  );

  const clearBlockGapFilters = useCallback(() => {
    setBlockGapFilters([]);
  }, []);

  const filteredDraws = useMemo(() => {
    const searchNums = parsePoolNumbers(searchNumber);
    const searchEuros = parseEuroNumbers(searchEuro);
    const searchL1 = parseDigitDiffs(searchLine1);
    const searchEuroL1 = parseDigitDiffs(searchEuroLine1);
    const searchL2 = parseLine2MainDiffs(searchLine2);
    const searchEuroL2 = parseLine2EuroDiffs(searchEuroLine2);
    const searchL3 = parseDigitDiffs(searchLine3);
    const searchL4 = parseDigitDiffs(searchLine4);
    const searchAbsVals = parseAbsValues(searchAbs);
    return allDraws.filter((draw) => {
      if (selectedYear !== 'all' && String(draw.year) !== selectedYear) return false;
      if (!matchesSearchNumbers(draw, searchNums, searchMatchMode)) return false;
      if (!matchesEuroSearchNumbers(draw, searchEuros, euroMatchMode)) return false;
      if (!matchesMainLine1Diffs(draw, searchL1, line1MatchMode)) return false;
      if (!matchesEuroLine1Diffs(draw, searchEuroL1, euroLine1MatchMode)) return false;
      if (!matchesMainLine2Diffs(draw, searchL2, line2MatchMode)) return false;
      if (!matchesEuroLine2Diffs(draw, searchEuroL2)) return false;
      if (!matchesMainLine3Diffs(draw, searchL3, line3MatchMode)) return false;
      if (!matchesMainLine4Digits(draw, searchL4, line4MatchMode, line4Exact)) {
        return false;
      }
      if (!matchesMainAbsValues(draw, searchAbsVals, absMatchMode, absExact)) {
        return false;
      }
      if (!matchesPositionalFilters(draw, posFilters)) return false;
      if (!matchesHeaderQuickFilters(draw, headerFilters)) return false;
      if (!matchesBlockGapFilters(draw, blockGapFilters)) return false;
      return matchesAdvancedRules(draw, advancedRules);
    });
  }, [
    allDraws,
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
    searchAbs,
    absMatchMode,
    absExact,
    posFilters,
    headerFilters,
    blockGapFilters,
    advancedRules,
  ]);

  return {
    selectedYear,
    setSelectedYear,
    searchNumber,
    setSearchNumber,
    searchMatchMode,
    searchEuro,
    setSearchEuro,
    euroMatchMode,
    setEuroMatchMode,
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
    setLine4Exact,
    searchAbs,
    setSearchAbs,
    absMatchMode,
    setAbsMatchMode,
    absExact,
    setAbsExact,
    posFilters,
    setPosFilters,
    headerFilters,
    setHeaderFilters,
    advancedRules,
    setAdvancedRules,
    blockGapFilters,
    toggleBlockGapFilter,
    clearBlockGapFilters,
    filteredDraws,
    handleNumberChange,
    handleEuroChange,
    handleLine1Change,
    handleEuroLine1Change,
    handleLine2Change,
    handleEuroLine2Change,
    handleLine3Change,
    handleLine4Change,
    handleAbsChange,
    togglePositionalSlot,
    clearPositionalField,
    applyFixModeTransition,
    togglePositionalFieldExact,
    handleApplyNumbersSelection,
    handleResetFilters,
  };
}
