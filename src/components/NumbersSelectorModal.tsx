import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdvancedFilterRules,
  Draw,
  HeaderQuickFilters,
  ParityCategory,
  PositionalFilters,
  SavedNumberListPreset,
} from '../types/eurojackpot';
import {
  adjustEuroModeForCount,
  adjustLine2MainModeForCount,
  adjustLine4ModeForCount,
  adjustMainModeForCount,
  analyzeNumber,
  areNumberListsEqual,
  convertFiltersForFixMode,
  convertSingleFieldForFixMode,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEFAULT_POSITIONAL_FILTERS,
  formatEuroSearchMatchModeLabel,
  formatPositionalSlotsLabel,
  formatPresetDefaultName,
  formatSearchMatchModeLabel,
  getDrawMetrics,
  hasActiveHeaderQuickFilters,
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
  normalizeHeaderQuickFilters,
  normalizePositionalFilters,
  PARITY_META,
  ABS_GROUPS_50,
  ABS_VALUES_1_9,
  parseAbsValues,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';

interface NumbersSelectorModalProps {
  isOpen: boolean;
  allDraws: Draw[];
  selectedYear: string;
  advancedRules: AdvancedFilterRules;
  fixMode?: boolean;
  onToggleFixMode?: () => void;
  initialSearchNumber: string;
  initialSearchMatchMode: SearchMatchMode;
  initialSearchEuro: string;
  initialEuroMatchMode: EuroSearchMatchMode;
  initialSearchLine1: string;
  initialLine1MatchMode: SearchMatchMode;
  initialSearchEuroLine1: string;
  initialEuroLine1MatchMode: EuroSearchMatchMode;
  initialSearchLine2: string;
  initialLine2MatchMode: SearchMatchMode;
  initialSearchEuroLine2: string;
  initialSearchLine3: string;
  initialLine3MatchMode: SearchMatchMode;
  initialSearchLine4: string;
  initialLine4MatchMode: SearchMatchMode;
  initialLine4Exact?: boolean;
  initialSearchAbs?: string;
  initialAbsMatchMode?: SearchMatchMode;
  initialAbsExact?: boolean;
  initialPosFilters?: PositionalFilters;
  initialHeaderFilters: HeaderQuickFilters;
  savedNumberPresets: SavedNumberListPreset[];
  onSaveNumberPreset: (
    name: string,
    overrideNumbers?: number[],
    overrideEuros?: number[],
    overrideMatchMode?: SearchMatchMode,
    overrideEuroMatchMode?: EuroSearchMatchMode,
    overrideLine1Diffs?: number[],
    overrideLine1MatchMode?: SearchMatchMode,
    overrideEuroLine1Diffs?: number[],
    overrideEuroLine1MatchMode?: EuroSearchMatchMode,
    overrideLine2Diffs?: number[],
    overrideLine2MatchMode?: SearchMatchMode,
    overrideEuroLine2Diffs?: number[],
    overrideLine3Diffs?: number[],
    overrideLine3MatchMode?: SearchMatchMode,
    overrideLine4Digits?: number[],
    overrideLine4MatchMode?: SearchMatchMode,
    overrideHeaderFilters?: HeaderQuickFilters,
    overridePosFilters?: PositionalFilters,
    overrideLine4Exact?: boolean
  ) => void;
  onDeleteNumberPreset: (id: string) => void;
  onRenameNumberPreset: (id: string, name: string) => void;
  onClose: () => void;
  onApply: (
    searchNumber: string,
    searchMatchMode: SearchMatchMode,
    searchEuro: string,
    euroMatchMode: EuroSearchMatchMode,
    searchLine1: string,
    line1MatchMode: SearchMatchMode,
    searchEuroLine1: string,
    euroLine1MatchMode: EuroSearchMatchMode,
    searchLine2: string,
    line2MatchMode: SearchMatchMode,
    searchEuroLine2: string,
    searchLine3: string,
    line3MatchMode: SearchMatchMode,
    searchLine4: string,
    line4MatchMode: SearchMatchMode,
    headerFilters: HeaderQuickFilters,
    posFilters: PositionalFilters,
    line4Exact: boolean,
    absState?: {
      searchAbs: string;
      absMatchMode: SearchMatchMode;
      absExact: boolean;
    }
  ) => void;
  extrageriSync?: {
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
    searchAbs?: string;
    absMatchMode?: SearchMatchMode;
    absExact?: boolean;
    posFilters: PositionalFilters;
    headerFilters: HeaderQuickFilters;
    isPrepopulated?: boolean;
    hasExtraAdvancedRules?: boolean;
    onSyncAdvancedRulesFromExtrageri?: () => void;
  } | null;
}

type SelectorFixPanelKey = keyof PositionalFilters | 'line4' | 'abs';

const POS_PANEL_KEYS: Array<keyof PositionalFilters> = [
  'main',
  'euro',
  'line1',
  'euroLine1',
  'line2',
  'euroLine2',
  'line3',
];

function computeInitialPanelFixMap(
  posFilters: PositionalFilters,
  counts: Record<keyof PositionalFilters, number>,
  l4Count: number,
  l4Exact: boolean,
  masterFix: boolean
): Record<SelectorFixPanelKey, boolean> {
  const norm = normalizePositionalFilters(posFilters);
  const map = {} as Record<SelectorFixPanelKey, boolean>;
  for (const field of POS_PANEL_KEYS) {
    if (norm[field].some((v) => v !== null)) {
      map[field] = true;
    } else if (counts[field] > 0) {
      map[field] = false;
    } else {
      map[field] = Boolean(masterFix);
    }
  }
  map.line4 = l4Exact ? true : l4Count > 0 ? false : Boolean(masterFix);
  map.abs = Boolean(masterFix);
  return map;
}

export const NumbersSelectorModal: React.FC<NumbersSelectorModalProps> = ({
  isOpen,
  allDraws,
  selectedYear,
  advancedRules,
  fixMode = true,
  onToggleFixMode,
  initialSearchNumber,
  initialSearchMatchMode,
  initialSearchEuro,
  initialEuroMatchMode,
  initialSearchLine1,
  initialLine1MatchMode,
  initialSearchEuroLine1,
  initialEuroLine1MatchMode,
  initialSearchLine2,
  initialLine2MatchMode,
  initialSearchEuroLine2,
  initialSearchLine3,
  initialLine3MatchMode,
  initialSearchLine4,
  initialLine4MatchMode,
  initialLine4Exact = false,
  initialSearchAbs = '',
  initialAbsMatchMode = 'all',
  initialAbsExact = false,
  initialPosFilters,
  initialHeaderFilters,
  savedNumberPresets,
  onSaveNumberPreset,
  onDeleteNumberPreset,
  onRenameNumberPreset,
  onClose,
  onApply,
  extrageriSync = null,
}) => {
  const [draftNumber, setDraftNumber] = useState(initialSearchNumber);
  const [draftMatchMode, setDraftMatchMode] = useState<SearchMatchMode>(
    initialSearchMatchMode
  );
  const [draftEuro, setDraftEuro] = useState(initialSearchEuro);
  const [draftEuroMatchMode, setDraftEuroMatchMode] =
    useState<EuroSearchMatchMode>(initialEuroMatchMode);
  const [draftLine1, setDraftLine1] = useState(initialSearchLine1);
  const [draftLine1MatchMode, setDraftLine1MatchMode] =
    useState<SearchMatchMode>(initialLine1MatchMode);
  const [draftEuroLine1, setDraftEuroLine1] = useState(initialSearchEuroLine1);
  const [draftEuroLine1MatchMode, setDraftEuroLine1MatchMode] =
    useState<EuroSearchMatchMode>(initialEuroLine1MatchMode);
  const [draftLine2, setDraftLine2] = useState(initialSearchLine2);
  const [draftLine2MatchMode, setDraftLine2MatchMode] =
    useState<SearchMatchMode>(initialLine2MatchMode);
  const [draftEuroLine2, setDraftEuroLine2] = useState(initialSearchEuroLine2);
  const [draftLine3, setDraftLine3] = useState(initialSearchLine3);
  const [draftLine3MatchMode, setDraftLine3MatchMode] =
    useState<SearchMatchMode>(initialLine3MatchMode);
  const [draftLine4, setDraftLine4] = useState(initialSearchLine4);
  const [draftLine4MatchMode, setDraftLine4MatchMode] =
    useState<SearchMatchMode>(initialLine4MatchMode);
  const [draftLine4Exact, setDraftLine4Exact] = useState<boolean>(
    Boolean(initialLine4Exact)
  );
  const [draftAbs, setDraftAbs] = useState(initialSearchAbs);
  const [draftAbsMatchMode, setDraftAbsMatchMode] = useState<SearchMatchMode>(
    initialAbsMatchMode
  );
  const [draftAbsExact, setDraftAbsExact] = useState<boolean>(
    Boolean(initialAbsExact)
  );
  const [draftPosFilters, setDraftPosFilters] = useState<PositionalFilters>(() =>
    normalizePositionalFilters(initialPosFilters)
  );
  const [panelFixMap, setPanelFixMap] = useState<Record<SelectorFixPanelKey, boolean>>(() =>
    computeInitialPanelFixMap(
      normalizePositionalFilters(initialPosFilters),
      {
        main: parsePoolNumbers(initialSearchNumber).length,
        euro: parseEuroNumbers(initialSearchEuro).length,
        line1: parseDigitDiffs(initialSearchLine1).length,
        euroLine1: parseDigitDiffs(initialSearchEuroLine1).length,
        line2: parseLine2MainDiffs(initialSearchLine2).length,
        euroLine2: parseLine2EuroDiffs(initialSearchEuroLine2).length,
        line3: parseDigitDiffs(initialSearchLine3).length,
      },
      parseDigitDiffs(initialSearchLine4).length,
      Boolean(initialLine4Exact),
      fixMode
    )
  );
  const [activePosTarget, setActivePosTarget] = useState<{
    field: keyof PositionalFilters;
    idx: number;
  } | null>(null);
  const [draftHeaderFilters, setDraftHeaderFilters] =
    useState<HeaderQuickFilters>(() =>
      normalizeHeaderQuickFilters(initialHeaderFilters)
    );
  const [draftLineSumInputs, setDraftLineSumInputs] = useState<{
    l1: string;
    l2: string;
    l3: string;
  }>({ l1: '', l2: '', l3: '' });

  const [showSavedLists, setShowSavedLists] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  const prevIsOpenRef = useRef(false);
  const modalBodyRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<'nr' | 'l1' | 'l2' | 'l3' | 'l4' | 'va' | 'tipare', HTMLDivElement | null>>({
    nr: null,
    l1: null,
    l2: null,
    l3: null,
    l4: null,
    va: null,
    tipare: null,
  });
  const [activeNavSection, setActiveNavSection] = useState<'nr' | 'l1' | 'l2' | 'l3' | 'l4' | 'va' | 'tipare'>('nr');
  const draftRememberedPosRef = useRef<PositionalFilters>(
    normalizePositionalFilters(initialPosFilters)
  );

  useEffect(() => {
    const justOpened = isOpen && !prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;
    if (justOpened) {
      const normInitPos = normalizePositionalFilters(initialPosFilters);
      const initL4Digits = parseDigitDiffs(initialSearchLine4);
      const initL4Exact = Boolean(initialLine4Exact) && initL4Digits.length >= 2;
      const initAbsValues = parseAbsValues(initialSearchAbs);
      const initAbsExact = Boolean(initialAbsExact) && initAbsValues.length >= 2;
      setDraftNumber(initialSearchNumber);
      setDraftMatchMode(initialSearchMatchMode);
      setDraftEuro(initialSearchEuro);
      setDraftEuroMatchMode(initialEuroMatchMode);
      setDraftLine1(initialSearchLine1);
      setDraftLine1MatchMode(initialLine1MatchMode);
      setDraftEuroLine1(initialSearchEuroLine1);
      setDraftEuroLine1MatchMode(initialEuroLine1MatchMode);
      setDraftLine2(initialSearchLine2);
      setDraftLine2MatchMode(initialLine2MatchMode);
      setDraftEuroLine2(initialSearchEuroLine2);
      setDraftLine3(initialSearchLine3);
      setDraftLine3MatchMode(initialLine3MatchMode);
      setDraftLine4(initialSearchLine4);
      setDraftLine4MatchMode(initialLine4MatchMode);
      setDraftLine4Exact(initL4Exact);
      setDraftAbs(initialSearchAbs);
      setDraftAbsMatchMode(initialAbsMatchMode);
      setDraftAbsExact(initAbsExact);
      setDraftPosFilters(normInitPos);
      draftRememberedPosRef.current = normInitPos;
      setPanelFixMap({
        ...computeInitialPanelFixMap(
          normInitPos,
          {
            main: parsePoolNumbers(initialSearchNumber).length,
            euro: parseEuroNumbers(initialSearchEuro).length,
            line1: parseDigitDiffs(initialSearchLine1).length,
            euroLine1: parseDigitDiffs(initialSearchEuroLine1).length,
            line2: parseLine2MainDiffs(initialSearchLine2).length,
            euroLine2: parseLine2EuroDiffs(initialSearchEuroLine2).length,
            line3: parseDigitDiffs(initialSearchLine3).length,
          },
          initL4Digits.length,
          initL4Exact,
          fixMode
        ),
        abs: initAbsExact ? true : initAbsValues.length > 0 ? false : Boolean(fixMode),
      });
      setActivePosTarget(null);
      setDraftHeaderFilters(normalizeHeaderQuickFilters(initialHeaderFilters));
      setDraftLineSumInputs({ l1: '', l2: '', l3: '' });
      setShowSavedLists(savedNumberPresets.length > 0);
      setPresetNameInput('');
      setEditingPresetId(null);
      setEditingPresetName('');
      setPresetFeedback('');
    }
  }, [
    isOpen,
    fixMode,
    initialSearchNumber,
    initialSearchMatchMode,
    initialSearchEuro,
    initialEuroMatchMode,
    initialSearchLine1,
    initialLine1MatchMode,
    initialSearchEuroLine1,
    initialEuroLine1MatchMode,
    initialSearchLine2,
    initialLine2MatchMode,
    initialSearchEuroLine2,
    initialSearchLine3,
    initialLine3MatchMode,
    initialSearchLine4,
    initialLine4MatchMode,
    initialLine4Exact,
    initialSearchAbs,
    initialAbsMatchMode,
    initialAbsExact,
    initialPosFilters,
    initialHeaderFilters,
    savedNumberPresets.length,
  ]);

  const baseScopeDraws = useMemo(() => {
    if (!isOpen) return [];
    return allDraws.filter((draw) => {
      const matchYear =
        selectedYear === 'all' || String(draw.year) === selectedYear;
      const matchAdv = matchesAdvancedRules(draw, advancedRules);
      return matchYear && matchAdv;
    });
  }, [isOpen, allDraws, selectedYear, advancedRules]);

  const draftNums = useMemo(() => parsePoolNumbers(draftNumber), [draftNumber]);
  const draftEuros = useMemo(() => parseEuroNumbers(draftEuro), [draftEuro]);
  const draftLine1Diffs = useMemo(() => parseDigitDiffs(draftLine1), [draftLine1]);
  const draftEuroLine1Diffs = useMemo(
    () => parseDigitDiffs(draftEuroLine1),
    [draftEuroLine1]
  );
  const draftLine2Diffs = useMemo(
    () => parseLine2MainDiffs(draftLine2),
    [draftLine2]
  );
  const draftEuroLine2Diffs = useMemo(
    () => parseLine2EuroDiffs(draftEuroLine2),
    [draftEuroLine2]
  );
  const draftLine3Diffs = useMemo(() => parseDigitDiffs(draftLine3), [draftLine3]);
  const draftLine4Digits = useMemo(() => parseDigitDiffs(draftLine4), [draftLine4]);
  const draftAbsValues = useMemo(() => parseAbsValues(draftAbs), [draftAbs]);

  const sectionGroupCounts = useMemo(() => {
    const posCount = (arr: (number | null)[]) => arr.filter((v) => v !== null).length;
    const hf = draftHeaderFilters;
    return {
      nr:
        (draftNums.length > 0 || posCount(draftPosFilters.main) > 0 ? 1 : 0) +
        (draftEuros.length > 0 || posCount(draftPosFilters.euro) > 0 ? 1 : 0),
      l1:
        (draftLine1Diffs.length > 0 || posCount(draftPosFilters.line1) > 0 ? 1 : 0) +
        (draftEuroLine1Diffs.length > 0 || posCount(draftPosFilters.euroLine1) > 0 ? 1 : 0) +
        (hf.l1Sums.length > 0 ? 1 : 0) +
        (hf.l1Uniques.length > 0 ? 1 : 0),
      l2:
        (draftLine2Diffs.length > 0 || posCount(draftPosFilters.line2) > 0 ? 1 : 0) +
        (draftEuroLine2Diffs.length > 0 || posCount(draftPosFilters.euroLine2) > 0 ? 1 : 0) +
        (hf.l2Sums.length > 0 ? 1 : 0) +
        (hf.l2Uniques.length > 0 ? 1 : 0),
      l3:
        (draftLine3Diffs.length > 0 || posCount(draftPosFilters.line3) > 0 ? 1 : 0) +
        (hf.l3Sums.length > 0 ? 1 : 0) +
        (hf.l3Uniques.length > 0 ? 1 : 0),
      l4: draftLine4Digits.length > 0 ? 1 : 0,
      va: draftAbsValues.length > 0 ? 1 : 0,
      tipare:
        (hf.piEvenCounts.length > 0 ? 1 : 0) +
        (hf.halvesLowCounts.length > 0 ? 1 : 0) +
        (hf.culoriCounts.length > 0 ? 1 : 0) +
        (hf.ppCounts.length > 0 ? 1 : 0) +
        (hf.piCounts.length > 0 ? 1 : 0) +
        (hf.ipCounts.length > 0 ? 1 : 0) +
        (hf.iiCounts.length > 0 ? 1 : 0) +
        (hf.bDigitSums.length > 0 ? 1 : 0),
    };
  }, [
    draftNums,
    draftEuros,
    draftLine1Diffs,
    draftEuroLine1Diffs,
    draftLine2Diffs,
    draftEuroLine2Diffs,
    draftLine3Diffs,
    draftLine4Digits,
    draftAbsValues,
    draftPosFilters,
    draftHeaderFilters,
  ]);

  const scrollToModalSection = (id: 'nr' | 'l1' | 'l2' | 'l3' | 'l4' | 'va' | 'tipare') => {
    const body = modalBodyRef.current;
    const target = sectionRefs.current[id];
    if (!body || !target) return;
    setActiveNavSection(id);
    const top =
      target.getBoundingClientRect().top -
      body.getBoundingClientRect().top +
      body.scrollTop -
      10;
    body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const handleModalBodyScroll = () => {
    const body = modalBodyRef.current;
    if (!body) return;
    const threshold = body.getBoundingClientRect().top + 80;
    const order: Array<'nr' | 'l1' | 'l2' | 'l3' | 'l4' | 'va' | 'tipare'> = [
      'nr',
      'l1',
      'l2',
      'l3',
      'l4',
      'va',
      'tipare',
    ];
    let current: 'nr' | 'l1' | 'l2' | 'l3' | 'l4' | 'va' | 'tipare' = 'nr';
    for (const id of order) {
      const el = sectionRefs.current[id];
      if (el && el.getBoundingClientRect().top <= threshold) {
        current = id;
      }
    }
    setActiveNavSection(current);
  };

  const renderGroupHeader = (
    title: string,
    activeCount: number,
    accentTextClass: string,
    dotClass: string,
    badgeBgClass: string
  ) => (
    <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
      <div className="min-w-0 flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
        <span
          className={`text-[11px] font-bold uppercase tracking-wider truncate ${accentTextClass}`}
        >
          {title}
        </span>
      </div>
      {activeCount > 0 && (
        <span
          className={`shrink-0 font-mono-num tabular-nums text-[10.5px] font-bold px-2 py-0.5 rounded-full text-white leading-none ${badgeBgClass}`}
        >
          {activeCount} {activeCount === 1 ? 'activă' : 'active'}
        </span>
      )}
    </div>
  );

  const liveMatchedDraws = useMemo(() => {
    if (!isOpen) return [];
    return baseScopeDraws.filter(
      (draw) =>
        matchesSearchNumbers(draw, draftNums, draftMatchMode) &&
        matchesEuroSearchNumbers(draw, draftEuros, draftEuroMatchMode) &&
        matchesMainLine1Diffs(draw, draftLine1Diffs, draftLine1MatchMode) &&
        matchesEuroLine1Diffs(draw, draftEuroLine1Diffs, draftEuroLine1MatchMode) &&
        matchesMainLine2Diffs(draw, draftLine2Diffs, draftLine2MatchMode) &&
        matchesEuroLine2Diffs(draw, draftEuroLine2Diffs) &&
        matchesMainLine3Diffs(draw, draftLine3Diffs, draftLine3MatchMode) &&
        matchesMainLine4Digits(
          draw,
          draftLine4Digits,
          draftLine4MatchMode,
          draftLine4Exact
        ) &&
        matchesMainAbsValues(
          draw,
          draftAbsValues,
          draftAbsMatchMode,
          draftAbsExact
        ) &&
        matchesPositionalFilters(draw, draftPosFilters) &&
        matchesHeaderQuickFilters(draw, draftHeaderFilters)
    );
  }, [
    isOpen,
    baseScopeDraws,
    draftNums,
    draftMatchMode,
    draftEuros,
    draftEuroMatchMode,
    draftLine1Diffs,
    draftLine1MatchMode,
    draftEuroLine1Diffs,
    draftEuroLine1MatchMode,
    draftLine2Diffs,
    draftLine2MatchMode,
    draftEuroLine2Diffs,
    draftLine3Diffs,
    draftLine3MatchMode,
    draftLine4Digits,
    draftLine4MatchMode,
    draftLine4Exact,
    draftAbsValues,
    draftAbsMatchMode,
    draftAbsExact,
    draftPosFilters,
    draftHeaderFilters,
  ]);
  const liveMatchCount = liveMatchedDraws.length;

  const latestMetrics = useMemo(
    () => (allDraws[0] ? getDrawMetrics(allDraws[0]) : null),
    [allDraws]
  );
  const latestMainSet = useMemo(
    () => new Set(allDraws[0]?.mainNumbers ?? []),
    [allDraws]
  );
  const latestEuroSet = useMemo(
    () => new Set(allDraws[0]?.euroNumbers ?? []),
    [allDraws]
  );
  const latestMainLine1Set = useMemo(
    () => new Set(latestMetrics ? latestMetrics.line1 : []),
    [latestMetrics]
  );
  const latestEuroLine1Set = useMemo(
    () =>
      new Set(
        latestMetrics ? latestMetrics.euroInfo.map((info) => info.digitDiff) : []
      ),
    [latestMetrics]
  );
  const latestMainLine2Set = useMemo(
    () => new Set(latestMetrics ? latestMetrics.line2 : []),
    [latestMetrics]
  );
  const latestEuroLine2Set = useMemo(
    () =>
      new Set(
        allDraws[0]
          ? [Math.abs(allDraws[0].euroNumbers[1] - allDraws[0].euroNumbers[0])]
          : []
      ),
    [allDraws]
  );
  const latestMainLine3Set = useMemo(
    () => new Set(latestMetrics ? latestMetrics.line3 : []),
    [latestMetrics]
  );
  const latestMainLine4Set = useMemo(() => {
    const counts = latestMetrics?.digitCounts ?? [];
    const present = new Set<number>();
    counts.forEach((cnt, digit) => {
      if (cnt > 0) present.add(digit);
    });
    return present;
  }, [latestMetrics]);
  const latestMainAbsSet = useMemo(
    () => new Set(latestMetrics?.absValues ?? []),
    [latestMetrics]
  );

  if (!isOpen) return null;

  const livePercent =
    baseScopeDraws.length > 0
      ? ((liveMatchCount / baseScopeDraws.length) * 100).toFixed(1)
      : '0.0';

  const clearPosField = (field: keyof PositionalFilters) => {
    setDraftPosFilters((prev) =>
      normalizePositionalFilters({
        ...prev,
        [field]: Array(prev[field].length).fill(null),
      })
    );
    if (activePosTarget?.field === field) {
      setActivePosTarget(null);
    }
  };

  const clearPosIfNeededOnUnorderedInput = (
    field: keyof PositionalFilters,
    nextVal: string
  ) => {
    if (nextVal.trim() !== '') {
      if (draftPosFilters[field].some((v) => v !== null)) {
        clearPosField(field);
      }
      setPanelFixMap((prev) => (prev[field] ? { ...prev, [field]: false } : prev));
    }
  };

  const handleDraftNumberChange = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('main', nextVal);
    setDraftNumber(nextVal);
    setDraftMatchMode((prev) =>
      adjustMainModeForCount(parsePoolNumbers(nextVal).length, prev)
    );
  };

  const handleDraftEuroChange = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('euro', nextVal);
    setDraftEuro(nextVal);
    setDraftEuroMatchMode((prev) =>
      adjustEuroModeForCount(parseEuroNumbers(nextVal).length, prev)
    );
  };

  const handleDraftLine1Change = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('line1', nextVal);
    setDraftLine1(nextVal);
    setDraftLine1MatchMode((prev) =>
      adjustMainModeForCount(parseDigitDiffs(nextVal).length, prev)
    );
  };

  const handleDraftEuroLine1Change = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('euroLine1', nextVal);
    setDraftEuroLine1(nextVal);
    setDraftEuroLine1MatchMode((prev) =>
      adjustEuroModeForCount(parseDigitDiffs(nextVal).length, prev)
    );
  };

  const handleDraftLine2Change = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('line2', nextVal);
    setDraftLine2(nextVal);
    setDraftLine2MatchMode((prev) =>
      adjustLine2MainModeForCount(parseLine2MainDiffs(nextVal).length, prev)
    );
  };

  const handleDraftEuroLine2Change = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('euroLine2', nextVal);
    setDraftEuroLine2(nextVal);
  };

  const handleDraftLine3Change = (nextVal: string) => {
    clearPosIfNeededOnUnorderedInput('line3', nextVal);
    setDraftLine3(nextVal);
    setDraftLine3MatchMode((prev) =>
      adjustLine2MainModeForCount(parseDigitDiffs(nextVal).length, prev)
    );
  };

  const handleDraftLine4Change = (nextVal: string) => {
    setDraftLine4(nextVal);
    const nextDigits = parseDigitDiffs(nextVal);
    setDraftLine4MatchMode((prev) => adjustLine4ModeForCount(nextDigits.length, prev));
    if (nextDigits.length < 2) {
      setDraftLine4Exact(false);
    } else if (panelFixMap.line4) {
      setDraftLine4Exact(true);
    }
  };

  const handleDraftAbsChange = (nextVal: string) => {
    setDraftAbs(nextVal);
    const nextVals = parseAbsValues(nextVal);
    setDraftAbsMatchMode((prev) => adjustLine4ModeForCount(nextVals.length, prev));
    if (nextVals.length < 2) {
      setDraftAbsExact(false);
    } else if (panelFixMap.abs) {
      setDraftAbsExact(true);
    }
  };

  const resetPositionalPanel = (field: keyof PositionalFilters) => {
    clearPosField(field);
    if (field === 'main') handleDraftNumberChange('');
    else if (field === 'euro') handleDraftEuroChange('');
    else if (field === 'line1') handleDraftLine1Change('');
    else if (field === 'euroLine1') handleDraftEuroLine1Change('');
    else if (field === 'line2') handleDraftLine2Change('');
    else if (field === 'euroLine2') handleDraftEuroLine2Change('');
    else if (field === 'line3') handleDraftLine3Change('');
  };

  const getDraftSnapshotForConversion = () => ({
    searchNumber: draftNumber,
    searchMatchMode: draftMatchMode,
    searchEuro: draftEuro,
    euroMatchMode: draftEuroMatchMode,
    searchLine1: draftLine1,
    line1MatchMode: draftLine1MatchMode,
    searchEuroLine1: draftEuroLine1,
    euroLine1MatchMode: draftEuroLine1MatchMode,
    searchLine2: draftLine2,
    line2MatchMode: draftLine2MatchMode,
    searchEuroLine2: draftEuroLine2,
    searchLine3: draftLine3,
    line3MatchMode: draftLine3MatchMode,
    searchLine4: draftLine4,
    line4MatchMode: draftLine4MatchMode,
    line4Exact: draftLine4Exact,
    posFilters: draftPosFilters,
  });

  const handleTogglePanelFix = (
    field: keyof PositionalFilters,
    targetFix: boolean
  ) => {
    setPanelFixMap((prev) => ({ ...prev, [field]: targetFix }));
    const converted = convertSingleFieldForFixMode(
      getDraftSnapshotForConversion(),
      field,
      targetFix,
      draftRememberedPosRef.current,
      liveMatchedDraws[0] ?? allDraws[0] ?? null
    );
    draftRememberedPosRef.current = converted.rememberedPosSlots;
    setDraftPosFilters(converted.state.posFilters);

    if (field === 'main') {
      setDraftNumber(converted.state.searchNumber);
      setDraftMatchMode(converted.state.searchMatchMode);
    } else if (field === 'euro') {
      setDraftEuro(converted.state.searchEuro);
      setDraftEuroMatchMode(converted.state.euroMatchMode);
    } else if (field === 'line1') {
      setDraftLine1(converted.state.searchLine1);
      setDraftLine1MatchMode(converted.state.line1MatchMode);
    } else if (field === 'euroLine1') {
      setDraftEuroLine1(converted.state.searchEuroLine1);
      setDraftEuroLine1MatchMode(converted.state.euroLine1MatchMode);
    } else if (field === 'line2') {
      setDraftLine2(converted.state.searchLine2);
      setDraftLine2MatchMode(converted.state.line2MatchMode);
    } else if (field === 'euroLine2') {
      setDraftEuroLine2(converted.state.searchEuroLine2);
    } else if (field === 'line3') {
      setDraftLine3(converted.state.searchLine3);
      setDraftLine3MatchMode(converted.state.line3MatchMode);
    }

    if (targetFix) {
      const nextNullIdx = converted.state.posFilters[field].indexOf(null);
      setActivePosTarget(nextNullIdx !== -1 ? { field, idx: nextNullIdx } : null);
    } else if (activePosTarget?.field === field) {
      setActivePosTarget(null);
    }
  };

  const handleToggleL4PanelFix = (targetFix: boolean) => {
    setPanelFixMap((prev) => ({ ...prev, line4: targetFix }));
    if (!targetFix) {
      setDraftLine4Exact(false);
    } else {
      setDraftLine4Exact(draftLine4Digits.length >= 2);
    }
  };

  const handleToggleAbsPanelFix = (targetFix: boolean) => {
    setPanelFixMap((prev) => ({ ...prev, abs: targetFix }));
    if (!targetFix) {
      setDraftAbsExact(false);
    } else {
      setDraftAbsExact(draftAbsValues.length >= 2);
    }
  };

  const renderPanelFixToggle = (
    isFixOn: boolean,
    onSelect: (nextFix: boolean) => void,
    ariaLabel: string,
    disableFixOnReason?: string
  ) => {
    const isDisabled = !isFixOn && Boolean(disableFixOnReason);
    return (
      <button
        type="button"
        aria-pressed={isFixOn}
        aria-label={ariaLabel}
        disabled={isDisabled}
        onClick={() => {
          if (!isDisabled) onSelect(!isFixOn);
        }}
        title={
          isDisabled
            ? disableFixOnReason
            : isFixOn
            ? 'Fix ON (poziții / valori exacte) — apasă pentru Fix OFF'
            : 'Fix OFF (orice poziție / ordine) — apasă pentru Fix ON'
        }
        className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[11.5px] font-mono-num font-bold inline-flex items-center justify-center gap-1 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
          isFixOn
            ? 'border-indigo-500 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950/80'
            : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
        }`}
      >
        {isFixOn ? (
          <Pin className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <PinOff className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>
          Fix{' '}
          <span className="inline-block w-[3ch] text-center">
            {isFixOn ? 'ON' : 'OFF'}
          </span>
        </span>
      </button>
    );
  };

  const assignPosValue = (field: keyof PositionalFilters, val: number) => {
    const arr = [...draftPosFilters[field]];
    if (field === 'main' || field === 'euro') {
      const existingIdx = arr.indexOf(val);
      if (existingIdx !== -1 && (activePosTarget?.field !== field || activePosTarget.idx !== existingIdx)) {
        arr[existingIdx] = null;
        const normPos = normalizePositionalFilters({ ...draftPosFilters, [field]: arr });
        setDraftPosFilters(normPos);
        draftRememberedPosRef.current = normPos;
        setActivePosTarget({ field, idx: existingIdx });
        return;
      }
    }
    let targetIdx =
      activePosTarget?.field === field ? activePosTarget.idx : arr.indexOf(null);
    if (targetIdx === -1) {
      const existingIdx = arr.lastIndexOf(val);
      if (existingIdx !== -1) {
        arr[existingIdx] = null;
        const normPos = normalizePositionalFilters({ ...draftPosFilters, [field]: arr });
        setDraftPosFilters(normPos);
        draftRememberedPosRef.current = normPos;
        setActivePosTarget({ field, idx: existingIdx });
        return;
      }
      targetIdx = arr.length - 1;
    }
    arr[targetIdx] = arr[targetIdx] === val ? null : val;
    const normPos = normalizePositionalFilters({ ...draftPosFilters, [field]: arr });
    setDraftPosFilters(normPos);
    draftRememberedPosRef.current = normPos;
    const nextNull = arr.indexOf(null);
    setActivePosTarget(nextNull !== -1 ? { field, idx: nextNull } : null);
  };

  const renderPosSlotsBar = (
    field: keyof PositionalFilters,
    label: string,
    accentRing: string
  ) => {
    const slots = draftPosFilters[field];
    const hasAny = slots.some((v) => v !== null);
    const showBar = panelFixMap[field] || hasAny;
    if (!showBar) return null;
    const isTargetField = activePosTarget?.field === field;
    const defaultNextIdx = slots.indexOf(null);
    return (
      <div className="rounded-xl border border-indigo-500/35 dark:border-indigo-400/35 bg-indigo-50/75 dark:bg-indigo-950/30 px-2.5 py-2 space-y-1.5 transition-[background-color,border-color] duration-[160ms] ease-out">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-indigo-800 dark:text-indigo-200">
            <Pin className="w-3.5 h-3.5 shrink-0" />
            <span>Fix pe coloane ({label}):</span>
          </span>
          {hasAny && (
            <button
              type="button"
              onClick={() => clearPosField(field)}
              className="font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-100 cursor-pointer"
            >
              Reset Fix
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {slots.map((val, idx) => {
            const isSelectedTarget = isTargetField
              ? activePosTarget.idx === idx
              : panelFixMap[field] && defaultNextIdx === idx;
            return (
              <button
                key={`${field}-pos-${idx}`}
                type="button"
                onClick={() => {
                  if (activePosTarget?.field === field && activePosTarget.idx === idx && val !== null) {
                    const nextArr = [...slots];
                    nextArr[idx] = null;
                    const normPos = normalizePositionalFilters({ ...draftPosFilters, [field]: nextArr });
                    setDraftPosFilters(normPos);
                    draftRememberedPosRef.current = normPos;
                  } else {
                    setActivePosTarget({ field, idx });
                  }
                }}
                title={
                  val !== null
                    ? `Poz ${idx + 1} = ${val} (apasă pentru a selecta sau goli)`
                    : `Selectează Poz ${idx + 1} apoi alege din grilă`
                }
                className={`min-h-[30px] px-2 rounded-lg border font-mono-num text-xs font-bold inline-flex items-center gap-1 transition-[background-color,border-color,color] duration-[160ms] ease-out cursor-pointer ${
                  val !== null
                    ? `bg-indigo-500/20 border-indigo-500 text-indigo-900 dark:border-indigo-400/80 dark:text-indigo-200 ${
                        isSelectedTarget ? `ring-2 ${accentRing}` : ''
                      }`
                    : isSelectedTarget
                    ? `bg-white dark:bg-[#0f172a] border-indigo-500 dark:border-indigo-400 ring-2 ${accentRing} text-indigo-700 dark:text-indigo-200`
                    : 'bg-white/80 dark:bg-[#0f172a] border-slate-300 dark:border-[#2a3b58] text-slate-500 dark:text-slate-400 hover:border-indigo-400'
                }`}
              >
                <span className="opacity-70">P{idx + 1}:</span>
                <span>{val !== null ? val : '_'}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const isFieldPosMode = (field: keyof PositionalFilters) =>
    panelFixMap[field] || activePosTarget?.field === field;

  const toggleMainBall = (num: number) => {
    if (isFieldPosMode('main')) {
      assignPosValue('main', num);
      return;
    }
    const next = draftNums.includes(num)
      ? draftNums.filter((n) => n !== num)
      : [...draftNums, num].sort((a, b) => a - b);
    handleDraftNumberChange(next.join(', '));
  };

  const toggleEuroBall = (num: number) => {
    if (isFieldPosMode('euro')) {
      assignPosValue('euro', num);
      return;
    }
    const next = draftEuros.includes(num)
      ? draftEuros.filter((n) => n !== num)
      : [...draftEuros, num].sort((a, b) => a - b);
    handleDraftEuroChange(next.join(', '));
  };

  const toggleLine1Ball = (diff: number) => {
    if (isFieldPosMode('line1')) {
      assignPosValue('line1', diff);
      return;
    }
    const next = draftLine1Diffs.includes(diff)
      ? draftLine1Diffs.filter((d) => d !== diff)
      : [...draftLine1Diffs, diff].sort((a, b) => a - b);
    handleDraftLine1Change(next.join(', '));
  };

  const toggleEuroLine1Ball = (diff: number) => {
    if (isFieldPosMode('euroLine1')) {
      assignPosValue('euroLine1', diff);
      return;
    }
    const next = draftEuroLine1Diffs.includes(diff)
      ? draftEuroLine1Diffs.filter((d) => d !== diff)
      : [...draftEuroLine1Diffs, diff].sort((a, b) => a - b);
    handleDraftEuroLine1Change(next.join(', '));
  };

  const toggleLine2Ball = (diff: number) => {
    if (isFieldPosMode('line2')) {
      assignPosValue('line2', diff);
      return;
    }
    const next = draftLine2Diffs.includes(diff)
      ? draftLine2Diffs.filter((d) => d !== diff)
      : [...draftLine2Diffs, diff].sort((a, b) => a - b);
    handleDraftLine2Change(next.join(', '));
  };

  const toggleEuroLine2Ball = (diff: number) => {
    if (isFieldPosMode('euroLine2')) {
      assignPosValue('euroLine2', diff);
      return;
    }
    const next = draftEuroLine2Diffs.includes(diff)
      ? draftEuroLine2Diffs.filter((d) => d !== diff)
      : [...draftEuroLine2Diffs, diff].sort((a, b) => a - b);
    handleDraftEuroLine2Change(next.join(', '));
  };

  const toggleLine3Ball = (diff: number) => {
    if (isFieldPosMode('line3')) {
      assignPosValue('line3', diff);
      return;
    }
    const next = draftLine3Diffs.includes(diff)
      ? draftLine3Diffs.filter((d) => d !== diff)
      : [...draftLine3Diffs, diff].sort((a, b) => a - b);
    handleDraftLine3Change(next.join(', '));
  };

  const toggleLine4Digit = (digit: number) => {
    const next = draftLine4Digits.includes(digit)
      ? draftLine4Digits.filter((d) => d !== digit)
      : [...draftLine4Digits, digit].sort((a, b) => a - b);
    handleDraftLine4Change(next.join(', '));
  };

  const toggleAbsValue = (val: number) => {
    const next = draftAbsValues.includes(val)
      ? draftAbsValues.filter((v) => v !== val)
      : [...draftAbsValues, val].sort((a, b) => a - b);
    handleDraftAbsChange(next.join(', '));
  };

  const toggleHeaderCount = (
    key: keyof HeaderQuickFilters,
    value: number
  ) => {
    setDraftHeaderFilters((prev) => {
      const cur = prev[key];
      const next = cur.includes(value)
        ? cur.filter((v) => v !== value)
        : [...cur, value].sort((a, b) => a - b);
      return { ...prev, [key]: next };
    });
  };

  const applyLineSumInput = (
    inputKey: 'l1' | 'l2' | 'l3',
    filterKey: 'l1Sums' | 'l2Sums' | 'l3Sums',
    min: number,
    max: number
  ) => {
    const raw = draftLineSumInputs[inputKey].trim();
    if (!raw) return;
    const added: number[] = [];
    const tokens = raw.split(/[\s,;]+/).filter(Boolean);
    for (const token of tokens) {
      const rangeMatch = token.match(/^(\d+)\s*[-–]\s*(\d+)$/);
      if (rangeMatch) {
        let start = Number(rangeMatch[1]);
        let end = Number(rangeMatch[2]);
        if (Number.isFinite(start) && Number.isFinite(end)) {
          if (start > end) [start, end] = [end, start];
          const lo = Math.max(min, Math.floor(start));
          const hi = Math.min(max, Math.floor(end));
          for (let v = lo; v <= hi; v++) added.push(v);
        }
      } else if (/^\d+$/.test(token)) {
        const val = Number(token);
        if (val >= min && val <= max) added.push(val);
      }
    }
    if (added.length > 0) {
      setDraftHeaderFilters((prev) => ({
        ...prev,
        [filterKey]: Array.from(new Set([...prev[filterKey], ...added])).sort((a, b) => a - b),
      }));
      setDraftLineSumInputs((prev) => ({ ...prev, [inputKey]: '' }));
    }
  };

  const renderLineSumUniquePanel = (cfg: {
    id: 'l1' | 'l2' | 'l3';
    label: string;
    sumKey: 'l1Sums' | 'l2Sums' | 'l3Sums';
    uniqKey: 'l1Uniques' | 'l2Uniques' | 'l3Uniques';
    sumMin: number;
    sumMax: number;
    sumPlaceholder: string;
    uniqValues: number[];
    activeBtnCls: string;
    chipCls: string;
    ringCls: string;
  }) => {
    const selectedSums = draftHeaderFilters[cfg.sumKey];
    const selectedUniqs = draftHeaderFilters[cfg.uniqKey];
    const inputVal = draftLineSumInputs[cfg.id];
    const hasAny = selectedSums.length > 0 || selectedUniqs.length > 0;

    return (
      <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3 py-3 sm:px-3.5 sm:py-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200">
            {cfg.label} · Sumă (Σ) &amp; Unice (U)
          </span>
          {hasAny && (
            <button
              type="button"
              onClick={() =>
                setDraftHeaderFilters((prev) => ({
                  ...prev,
                  [cfg.sumKey]: [],
                  [cfg.uniqKey]: [],
                }))
              }
              className="text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Unice (U) direct pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 pr-0.5 whitespace-nowrap">
            Unice (U):
          </span>
          {cfg.uniqValues.map((u) => {
            const active = selectedUniqs.includes(u);
            return (
              <button
                key={`${cfg.id}-u-${u}`}
                type="button"
                aria-pressed={active}
                onClick={() => toggleHeaderCount(cfg.uniqKey, u)}
                className={`min-w-[34px] h-8 px-2 rounded-lg font-mono-num text-[12.5px] font-bold transition-all cursor-pointer ${
                  active
                    ? `${cfg.activeBtnCls} ring-2 ${cfg.ringCls}`
                    : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                }`}
              >
                U{u}
              </button>
            );
          })}
        </div>

        {/* Sumă (Σ) single / range input + chips */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
              Sumă (Σ):
            </span>
            <input
              type="text"
              inputMode="text"
              value={inputVal}
              onChange={(e) =>
                setDraftLineSumInputs((prev) => ({
                  ...prev,
                  [cfg.id]: e.target.value,
                }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyLineSumInput(cfg.id, cfg.sumKey, cfg.sumMin, cfg.sumMax);
                }
              }}
              placeholder={cfg.sumPlaceholder}
              aria-label={`Sumă ${cfg.label}`}
              className="flex-1 min-w-0 h-8 rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[12.5px] font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
            <button
              type="button"
              onClick={() =>
                applyLineSumInput(cfg.id, cfg.sumKey, cfg.sumMin, cfg.sumMax)
              }
              disabled={!inputVal.trim()}
              className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:pointer-events-none shrink-0 ${cfg.activeBtnCls}`}
            >
              Adaugă
            </button>
          </div>
          {selectedSums.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {selectedSums.map((s) => (
                <button
                  key={`${cfg.id}-s-${s}`}
                  type="button"
                  onClick={() => toggleHeaderCount(cfg.sumKey, s)}
                  title={`Elimină Σ${s}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11.5px] font-mono-num font-semibold cursor-pointer ${cfg.chipCls}`}
                >
                  <span>Σ{s}</span>
                  <X className="w-3 h-3 opacity-75" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const getMainMatchModeOptions = (
    count: number
  ): Array<{ id: SearchMatchMode; label: string }> =>
    count >= 5
      ? [
          { id: 'min5', label: '≥5' },
          { id: 'min4', label: '≥4' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : count === 4
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : count === 3
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const getMainLine2MatchModeOptions = (
    count: number
  ): Array<{ id: SearchMatchMode; label: string }> =>
    count >= 4
      ? [
          { id: 'min4', label: '≥4' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : count === 3
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const getEuroMatchModeOptions = (
    count: number
  ): Array<{ id: EuroSearchMatchMode; label: string }> =>
    count >= 3
      ? [
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const getMainLine4MatchModeOptions = (
    count: number
  ): Array<{ id: SearchMatchMode; label: string }> =>
    count >= 6
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min5', label: '≥5' },
          { id: 'min4', label: '≥4' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : count === 5
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min4', label: '≥4' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : count === 4
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : count === 3
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const matchModeOptions = getMainMatchModeOptions(draftNums.length);
  const euroMatchModeOptions = getEuroMatchModeOptions(draftEuros.length);
  const line1MatchModeOptions = getMainMatchModeOptions(draftLine1Diffs.length);
  const euroLine1MatchModeOptions = getEuroMatchModeOptions(
    draftEuroLine1Diffs.length
  );
  const line2MatchModeOptions = getMainLine2MatchModeOptions(
    draftLine2Diffs.length
  );
  const line3MatchModeOptions = getMainLine2MatchModeOptions(
    draftLine3Diffs.length
  );
  const line4MatchModeOptions = getMainLine4MatchModeOptions(
    draftLine4Digits.length
  );
  const absMatchModeOptions = getMainLine4MatchModeOptions(
    draftAbsValues.length
  );

  const effectiveDraftMode: SearchMatchMode =
    draftNums.length === 5 && draftMatchMode === 'all' ? 'min5' : draftMatchMode;
  const effectiveDraftEuroMode: EuroSearchMatchMode =
    draftEuros.length === 2 && draftEuroMatchMode === 'min2'
      ? 'all'
      : draftEuros.length >= 3 && draftEuroMatchMode === 'all'
      ? 'min2'
      : draftEuroMatchMode;
  const effectiveDraftLine1Mode: SearchMatchMode =
    draftLine1Diffs.length === 5 && draftLine1MatchMode === 'all'
      ? 'min5'
      : draftLine1MatchMode;
  const effectiveDraftEuroLine1Mode: EuroSearchMatchMode =
    draftEuroLine1Diffs.length === 2 && draftEuroLine1MatchMode === 'min2'
      ? 'all'
      : draftEuroLine1Diffs.length >= 3 && draftEuroLine1MatchMode === 'all'
      ? 'min2'
      : draftEuroLine1MatchMode;
  const effectiveDraftLine2Mode: SearchMatchMode =
    draftLine2Diffs.length === 4 && draftLine2MatchMode === 'all'
      ? 'min4'
      : draftLine2MatchMode;
  const effectiveDraftLine3Mode: SearchMatchMode =
    draftLine3Diffs.length === 4 && draftLine3MatchMode === 'all'
      ? 'min4'
      : draftLine3MatchMode;
  const effectiveDraftLine4Mode: SearchMatchMode =
    draftLine4Digits.length === 5 && draftLine4MatchMode === 'min5'
      ? 'all'
      : draftLine4MatchMode;

  const hasAnyDraftSelection =
    draftNums.length > 0 ||
    draftEuros.length > 0 ||
    draftLine1Diffs.length > 0 ||
    draftEuroLine1Diffs.length > 0 ||
    draftLine2Diffs.length > 0 ||
    draftEuroLine2Diffs.length > 0 ||
    draftLine3Diffs.length > 0 ||
    draftLine4Digits.length > 0 ||
    draftAbsValues.length > 0 ||
    hasActivePositionalFilters(draftPosFilters) ||
    hasActiveHeaderQuickFilters(draftHeaderFilters);

  const canResetSelection =
    hasAnyDraftSelection ||
    Boolean(
      draftNumber.trim() ||
        draftEuro.trim() ||
        draftLine1.trim() ||
        draftEuroLine1.trim() ||
        draftLine2.trim() ||
        draftEuroLine2.trim() ||
        draftLine3.trim() ||
        draftLine4.trim() ||
        draftLine4Exact ||
        draftAbs.trim() ||
        draftAbsExact ||
        initialSearchNumber.trim() ||
        initialSearchEuro.trim() ||
        initialSearchLine1.trim() ||
        initialSearchEuroLine1.trim() ||
        initialSearchLine2.trim() ||
        initialSearchEuroLine2.trim() ||
        initialSearchLine3.trim() ||
        initialSearchLine4.trim() ||
        initialLine4Exact ||
        initialSearchAbs.trim() ||
        initialAbsExact
    ) ||
    (initialPosFilters ? hasActivePositionalFilters(initialPosFilters) : false) ||
    (initialHeaderFilters ? hasActiveHeaderQuickFilters(initialHeaderFilters) : false);

  const isDraftMatchingExtrageriSync = useMemo(() => {
    if (!extrageriSync) return false;
    const extPos = normalizePositionalFilters(extrageriSync.posFilters);
    const extHeader = normalizeHeaderQuickFilters(extrageriSync.headerFilters);
    const extL4Digits = parseDigitDiffs(extrageriSync.searchLine4);
    const extL4Exact = Boolean(extrageriSync.line4Exact) && extL4Digits.length >= 2;
    return (
      areNumberListsEqual(
        draftNums,
        effectiveDraftMode,
        parsePoolNumbers(extrageriSync.searchNumber),
        extrageriSync.searchMatchMode,
        draftEuros,
        effectiveDraftEuroMode,
        parseEuroNumbers(extrageriSync.searchEuro),
        extrageriSync.euroMatchMode,
        draftLine1Diffs,
        effectiveDraftLine1Mode,
        parseDigitDiffs(extrageriSync.searchLine1),
        extrageriSync.line1MatchMode,
        draftEuroLine1Diffs,
        effectiveDraftEuroLine1Mode,
        parseDigitDiffs(extrageriSync.searchEuroLine1),
        extrageriSync.euroLine1MatchMode,
        draftLine2Diffs,
        effectiveDraftLine2Mode,
        parseLine2MainDiffs(extrageriSync.searchLine2),
        extrageriSync.line2MatchMode,
        draftEuroLine2Diffs,
        parseLine2EuroDiffs(extrageriSync.searchEuroLine2),
        draftLine3Diffs,
        effectiveDraftLine3Mode,
        parseDigitDiffs(extrageriSync.searchLine3),
        extrageriSync.line3MatchMode,
        draftLine4Digits,
        effectiveDraftLine4Mode,
        extL4Digits,
        extrageriSync.line4MatchMode,
        draftHeaderFilters,
        extHeader,
        draftPosFilters,
        extPos,
        draftLine4Exact,
        extL4Exact
      )
    );
  }, [
    extrageriSync,
    draftNums,
    effectiveDraftMode,
    draftEuros,
    effectiveDraftEuroMode,
    draftLine1Diffs,
    effectiveDraftLine1Mode,
    draftEuroLine1Diffs,
    effectiveDraftEuroLine1Mode,
    draftLine2Diffs,
    effectiveDraftLine2Mode,
    draftEuroLine2Diffs,
    draftLine3Diffs,
    effectiveDraftLine3Mode,
    draftLine4Digits,
    effectiveDraftLine4Mode,
    draftHeaderFilters,
    draftPosFilters,
    draftLine4Exact,
  ]);

  const handleLoadExtrageriIntoDraft = () => {
    if (!extrageriSync) return;
    const extPos = normalizePositionalFilters(extrageriSync.posFilters);
    const extL4Digits = parseDigitDiffs(extrageriSync.searchLine4);
    const extL4Exact = Boolean(extrageriSync.line4Exact) && extL4Digits.length >= 2;
    setDraftNumber(extrageriSync.searchNumber);
    setDraftMatchMode(extrageriSync.searchMatchMode);
    setDraftEuro(extrageriSync.searchEuro);
    setDraftEuroMatchMode(extrageriSync.euroMatchMode);
    setDraftLine1(extrageriSync.searchLine1);
    setDraftLine1MatchMode(extrageriSync.line1MatchMode);
    setDraftEuroLine1(extrageriSync.searchEuroLine1);
    setDraftEuroLine1MatchMode(extrageriSync.euroLine1MatchMode);
    setDraftLine2(extrageriSync.searchLine2);
    setDraftLine2MatchMode(extrageriSync.line2MatchMode);
    setDraftEuroLine2(extrageriSync.searchEuroLine2);
    setDraftLine3(extrageriSync.searchLine3);
    setDraftLine3MatchMode(extrageriSync.line3MatchMode);
    setDraftLine4(extrageriSync.searchLine4);
    setDraftLine4MatchMode(extrageriSync.line4MatchMode);
    setDraftLine4Exact(extL4Exact);
    const extAbsValues = parseAbsValues(extrageriSync.searchAbs ?? '');
    const extAbsExact = Boolean(extrageriSync.absExact) && extAbsValues.length >= 2;
    setDraftAbs(extrageriSync.searchAbs ?? '');
    setDraftAbsMatchMode(extrageriSync.absMatchMode ?? 'all');
    setDraftAbsExact(extAbsExact);
    setDraftPosFilters(extPos);
    draftRememberedPosRef.current = extPos;
    setPanelFixMap({
      ...computeInitialPanelFixMap(
        extPos,
        {
          main: parsePoolNumbers(extrageriSync.searchNumber).length,
          euro: parseEuroNumbers(extrageriSync.searchEuro).length,
          line1: parseDigitDiffs(extrageriSync.searchLine1).length,
          euroLine1: parseDigitDiffs(extrageriSync.searchEuroLine1).length,
          line2: parseLine2MainDiffs(extrageriSync.searchLine2).length,
          euroLine2: parseLine2EuroDiffs(extrageriSync.searchEuroLine2).length,
          line3: parseDigitDiffs(extrageriSync.searchLine3).length,
        },
        extL4Digits.length,
        extL4Exact,
        fixMode
      ),
      abs: extAbsExact ? true : extAbsValues.length > 0 ? false : Boolean(fixMode),
    });
    setActivePosTarget(null);
    setDraftHeaderFilters(normalizeHeaderQuickFilters(extrageriSync.headerFilters));
    extrageriSync.onSyncAdvancedRulesFromExtrageri?.();
  };

  const defaultPresetNameHint = formatPresetDefaultName();

  const flashPresetFeedback = (msg: string) => {
    setPresetFeedback(msg);
    setTimeout(() => setPresetFeedback(''), 2000);
  };

  const handleSaveCurrentNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnyDraftSelection) return;
    onSaveNumberPreset(
      presetNameInput,
      draftNums,
      draftEuros,
      effectiveDraftMode,
      effectiveDraftEuroMode,
      draftLine1Diffs,
      effectiveDraftLine1Mode,
      draftEuroLine1Diffs,
      effectiveDraftEuroLine1Mode,
      draftLine2Diffs,
      effectiveDraftLine2Mode,
      draftEuroLine2Diffs,
      draftLine3Diffs,
      effectiveDraftLine3Mode,
      draftLine4Digits,
      effectiveDraftLine4Mode,
      draftHeaderFilters,
      draftPosFilters,
      draftLine4Exact && draftLine4Digits.length > 0
    );
    setPresetNameInput('');
    setShowSavedLists(true);
    flashPresetFeedback('Listă salvată');
  };

  const handleCommitRename = (id: string) => {
    onRenameNumberPreset(id, editingPresetName);
    setEditingPresetId(null);
    setEditingPresetName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="numbers-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full h-[100dvh] sm:h-auto sm:max-w-xl sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl bg-white dark:bg-[#131c2e] border-0 sm:border sm:border-slate-200 sm:dark:border-[#26354f] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 dark:border-[#26354f]">
          <div className="min-w-0 flex-1">
            <h2
              id="numbers-modal-title"
              className="font-display font-bold text-base text-slate-900 dark:text-white truncate"
            >
              Selecție numere salvate
            </h2>
            <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              Se potrivesc:{' '}
              <span
                className={`font-mono-num font-bold ${
                  liveMatchCount === 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {liveMatchCount} din {baseScopeDraws.length} ({livePercent}%)
              </span>
            </p>
          </div>
          {onToggleFixMode && (
            <button
              type="button"
              onClick={() => {
                const nextFix = !fixMode;
                onToggleFixMode();
                const converted = convertFiltersForFixMode(
                  getDraftSnapshotForConversion(),
                  nextFix,
                  draftRememberedPosRef.current,
                  liveMatchedDraws[0] ?? allDraws[0] ?? null
                );
                draftRememberedPosRef.current = converted.rememberedPosSlots;
                setDraftNumber(converted.state.searchNumber);
                setDraftMatchMode(converted.state.searchMatchMode);
                setDraftEuro(converted.state.searchEuro);
                setDraftEuroMatchMode(converted.state.euroMatchMode);
                setDraftLine1(converted.state.searchLine1);
                setDraftLine1MatchMode(converted.state.line1MatchMode);
                setDraftEuroLine1(converted.state.searchEuroLine1);
                setDraftEuroLine1MatchMode(converted.state.euroLine1MatchMode);
                setDraftLine2(converted.state.searchLine2);
                setDraftLine2MatchMode(converted.state.line2MatchMode);
                setDraftEuroLine2(converted.state.searchEuroLine2);
                setDraftLine3(converted.state.searchLine3);
                setDraftLine3MatchMode(converted.state.line3MatchMode);
                setDraftLine4Exact(converted.state.line4Exact);
                setDraftPosFilters(converted.state.posFilters);
                setPanelFixMap(
                  computeInitialPanelFixMap(
                    converted.state.posFilters,
                    {
                      main: parsePoolNumbers(converted.state.searchNumber).length,
                      euro: parseEuroNumbers(converted.state.searchEuro).length,
                      line1: parseDigitDiffs(converted.state.searchLine1).length,
                      euroLine1: parseDigitDiffs(converted.state.searchEuroLine1).length,
                      line2: parseLine2MainDiffs(converted.state.searchLine2).length,
                      euroLine2: parseLine2EuroDiffs(converted.state.searchEuroLine2).length,
                      line3: parseDigitDiffs(converted.state.searchLine3).length,
                    },
                    parseDigitDiffs(converted.state.searchLine4).length,
                    converted.state.line4Exact,
                    nextFix
                  )
                );
                setActivePosTarget(null);
              }}
              aria-pressed={fixMode}
              title={
                fixMode
                  ? 'Mod Fix: ON (selectare strictă pe coloane + L4 exact)'
                  : 'Mod Fix: OFF (Aleator, indiferent de ordine)'
              }
              className={`h-[36px] px-2.5 rounded-xl border text-xs font-mono-num font-bold inline-flex items-center gap-1.5 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer ${
                fixMode
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950/80'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
              }`}
            >
              {fixMode ? (
                <Pin className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <PinOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Fix {fixMode ? 'ON' : 'OFF'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="shrink-0 min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#243451] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick-jump section bar */}
        <nav
          aria-label="Secțiuni selecție"
          className="shrink-0 px-3.5 sm:px-5 py-2 border-b border-slate-200/80 dark:border-[#22304a] bg-slate-50/90 dark:bg-[#0e1525]/95 flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain"
        >
          {(
            [
              {
                id: 'nr',
                label: 'Nr.',
                count: sectionGroupCounts.nr,
                dot: 'bg-blue-500',
                activeClass:
                  'border-blue-500 bg-blue-50 text-blue-800 dark:border-blue-400/75 dark:bg-blue-950/60 dark:text-blue-200',
              },
              {
                id: 'l1',
                label: 'L1',
                count: sectionGroupCounts.l1,
                dot: 'bg-violet-500',
                activeClass:
                  'border-violet-500 bg-violet-50 text-violet-800 dark:border-violet-400/75 dark:bg-violet-950/60 dark:text-violet-200',
              },
              {
                id: 'l2',
                label: 'L2',
                count: sectionGroupCounts.l2,
                dot: 'bg-sky-500',
                activeClass:
                  'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400/75 dark:bg-sky-950/60 dark:text-sky-200',
              },
              {
                id: 'l3',
                label: 'L3',
                count: sectionGroupCounts.l3,
                dot: 'bg-orange-500',
                activeClass:
                  'border-orange-500 bg-orange-50 text-orange-800 dark:border-orange-400/75 dark:bg-orange-950/60 dark:text-orange-200',
              },
              {
                id: 'l4',
                label: 'L4',
                count: sectionGroupCounts.l4,
                dot: 'bg-emerald-500',
                activeClass:
                  'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400/75 dark:bg-emerald-950/60 dark:text-emerald-200',
              },
              {
                id: 'va',
                label: 'VA',
                count: sectionGroupCounts.va,
                dot: 'bg-teal-500',
                activeClass:
                  'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-400/75 dark:bg-teal-950/60 dark:text-teal-200',
              },
              {
                id: 'tipare',
                label: 'Tipare',
                count: sectionGroupCounts.tipare,
                dot: 'bg-amber-500',
                activeClass:
                  'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-400/75 dark:bg-amber-950/60 dark:text-amber-200',
              },
            ] as const
          ).map((item) => {
            const isActive = activeNavSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'location' : undefined}
                onClick={() => scrollToModalSection(item.id)}
                className={`shrink-0 min-h-[30px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? item.activeClass
                    : 'border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#162135] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1f2e48]'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.dot}`} aria-hidden="true" />
                <span>{item.label}</span>
                {item.count > 0 && (
                  <span className="font-mono-num tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white leading-none">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Body */}
        <div
          ref={modalBodyRef}
          onScroll={handleModalBodyScroll}
          className="flex-1 min-w-0 p-3.5 sm:p-5 overflow-y-auto overflow-x-hidden space-y-3"
        >
          {extrageriSync && (!isDraftMatchingExtrageriSync || extrageriSync.isPrepopulated || extrageriSync.hasExtraAdvancedRules) && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-50/80 dark:bg-sky-950/30 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="text-sky-900 dark:text-sky-200 font-medium min-w-0 basis-[190px] grow leading-snug">
                {isDraftMatchingExtrageriSync
                  ? extrageriSync.hasExtraAdvancedRules
                    ? 'Selecția din Extrageri este încărcată. Există și filtre avansate în Extrageri.'
                    : 'Prepopulat cu selecția activă din Extrageri — apasă Aplică pentru confirmare.'
                  : 'Există o selecție activă în pagina Extrageri.'}
              </span>
              {(!isDraftMatchingExtrageriSync || extrageriSync.hasExtraAdvancedRules) && (
                <button
                  type="button"
                  onClick={handleLoadExtrageriIntoDraft}
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ml-auto cursor-pointer transition-colors"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isDraftMatchingExtrageriSync && extrageriSync.hasExtraAdvancedRules
                      ? 'Preia și filtrele avansate'
                      : 'Preia din Extrageri'}
                  </span>
                </button>
              )}
            </div>
          )}
          {/* Group 1: Liste numere salvate */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowSavedLists((v) => !v)}
                aria-expanded={showSavedLists}
                className="min-w-0 min-h-[34px] inline-flex items-center gap-1.5 text-left text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Liste numere salvate{' '}
                  <span className="font-mono-num text-slate-500 dark:text-slate-400">
                    ({savedNumberPresets.length})
                  </span>
                </span>
                {showSavedLists ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {presetFeedback && (
                  <span className="text-[13px] font-semibold text-emerald-600 dark:text-emerald-400 truncate max-w-[140px]">
                    {presetFeedback}
                  </span>
                )}
                {!showSavedLists && hasAnyDraftSelection && (
                  <button
                    type="button"
                    onClick={() => setShowSavedLists(true)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Salvează
                  </button>
                )}
              </div>
            </div>

            {showSavedLists && (
              <div className="space-y-2 pt-1">
                <form
                  onSubmit={handleSaveCurrentNumbers}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={presetNameInput}
                    onChange={(e) => setPresetNameInput(e.target.value)}
                    aria-label="Nume listă numere"
                    placeholder={`Implicit: ${defaultPresetNameHint}`}
                    className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={!hasAnyDraftSelection}
                    title={
                      !hasAnyDraftSelection
                        ? 'Selectează cel puțin 1 număr sau o distanță pentru a salva lista'
                        : 'Salvează selecția curentă într-o listă reutilizabilă'
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkPlus className="w-4 h-4 shrink-0" />
                    <span>Salvează</span>
                  </button>
                </form>

                {savedNumberPresets.length === 0 ? (
                  <p className="text-[13px] text-slate-500 dark:text-slate-400">
                    Nu ai liste salvate încă. Selectează numere, distanțe sau cifre mai jos și apasă Salvează.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto divide-y divide-slate-200/80 dark:divide-[#22304a] border-t border-slate-200/80 dark:border-[#22304a]">
                    {savedNumberPresets.map((preset) => {
                      const presetMode: SearchMatchMode =
                        preset.numbers.length === 5 && preset.matchMode === 'all'
                          ? 'min5'
                          : preset.matchMode;
                      const presetEuros = preset.euroNumbers ?? [];
                      const rawPresetEuroMode = preset.euroMatchMode ?? 'all';
                      const presetEuroMode: EuroSearchMatchMode =
                        presetEuros.length === 2 && rawPresetEuroMode === 'min2'
                          ? 'all'
                          : presetEuros.length >= 3 && rawPresetEuroMode === 'all'
                          ? 'min2'
                          : rawPresetEuroMode;
                      const presetL1 = preset.line1Diffs ?? [];
                      const rawPresetL1Mode = preset.line1MatchMode ?? 'all';
                      const presetL1Mode: SearchMatchMode =
                        presetL1.length === 5 && rawPresetL1Mode === 'all'
                          ? 'min5'
                          : rawPresetL1Mode;
                      const presetEuroL1 = preset.euroLine1Diffs ?? [];
                      const rawPresetEuroL1Mode = preset.euroLine1MatchMode ?? 'all';
                      const presetEuroL1Mode: EuroSearchMatchMode =
                        presetEuroL1.length === 2 && rawPresetEuroL1Mode === 'min2'
                          ? 'all'
                          : presetEuroL1.length >= 3 && rawPresetEuroL1Mode === 'all'
                          ? 'min2'
                          : rawPresetEuroL1Mode;
                      const presetL2 = preset.line2Diffs ?? [];
                      const rawPresetL2Mode = preset.line2MatchMode ?? 'all';
                      const presetL2Mode: SearchMatchMode =
                        presetL2.length === 4 && rawPresetL2Mode === 'all'
                          ? 'min4'
                          : rawPresetL2Mode;
                      const presetEuroL2 = preset.euroLine2Diffs ?? [];
                      const presetL3 = preset.line3Diffs ?? [];
                      const rawPresetL3Mode = preset.line3MatchMode ?? 'all';
                      const presetL3Mode: SearchMatchMode =
                        presetL3.length === 4 && rawPresetL3Mode === 'all'
                          ? 'min4'
                          : rawPresetL3Mode;
                      const presetL4 = preset.line4Digits ?? [];
                      const rawPresetL4Mode = preset.line4MatchMode ?? 'all';
                      const presetL4Mode: SearchMatchMode =
                        presetL4.length === 5 && rawPresetL4Mode === 'min5'
                          ? 'all'
                          : rawPresetL4Mode;
                      const presetHeader = normalizeHeaderQuickFilters(preset.headerFilters);
                      const presetPos = normalizePositionalFilters(preset.posFilters);
                      const presetL4Exact = Boolean(preset.line4Exact);
                      const isCurrent = areNumberListsEqual(
                        draftNums,
                        effectiveDraftMode,
                        preset.numbers,
                        presetMode,
                        draftEuros,
                        effectiveDraftEuroMode,
                        presetEuros,
                        presetEuroMode,
                        draftLine1Diffs,
                        effectiveDraftLine1Mode,
                        presetL1,
                        presetL1Mode,
                        draftEuroLine1Diffs,
                        effectiveDraftEuroLine1Mode,
                        presetEuroL1,
                        presetEuroL1Mode,
                        draftLine2Diffs,
                        effectiveDraftLine2Mode,
                        presetL2,
                        presetL2Mode,
                        draftEuroLine2Diffs,
                        presetEuroL2,
                        draftLine3Diffs,
                        effectiveDraftLine3Mode,
                        presetL3,
                        presetL3Mode,
                        draftLine4Digits,
                        effectiveDraftLine4Mode,
                        presetL4,
                        presetL4Mode,
                        draftHeaderFilters,
                        presetHeader,
                        draftPosFilters,
                        presetPos,
                        draftLine4Exact,
                        presetL4Exact
                      );
                      const isEditing = editingPresetId === preset.id;

                      return (
                        <div
                          key={preset.id}
                          className="py-1.5 flex items-center justify-between gap-2"
                        >
                          {isEditing ? (
                            <div className="flex-1 min-w-0 flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingPresetName}
                                onChange={(e) => setEditingPresetName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleCommitRename(preset.id);
                                  } else if (e.key === 'Escape') {
                                    setEditingPresetId(null);
                                  }
                                }}
                                aria-label="Redenumește lista de numere"
                                placeholder={defaultPresetNameHint}
                                autoFocus
                                className="min-w-0 flex-1 min-h-[34px] rounded-lg bg-white dark:bg-[#0f172a] border border-sky-500 px-2 text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleCommitRename(preset.id)}
                                aria-label="Confirmă redenumirea"
                                className="min-h-[34px] min-w-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPresetId(null)}
                                aria-label="Anulează redenumirea"
                                className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-200 dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setDraftNumber(preset.numbers.join(', '));
                                  setDraftMatchMode(preset.matchMode);
                                  setDraftEuro(presetEuros.join(', '));
                                  setDraftEuroMatchMode(presetEuroMode);
                                  setDraftLine1(presetL1.join(', '));
                                  setDraftLine1MatchMode(presetL1Mode);
                                  setDraftEuroLine1(presetEuroL1.join(', '));
                                  setDraftEuroLine1MatchMode(presetEuroL1Mode);
                                  setDraftLine2(presetL2.join(', '));
                                  setDraftLine2MatchMode(presetL2Mode);
                                  setDraftEuroLine2(presetEuroL2.join(', '));
                                  setDraftLine3(presetL3.join(', '));
                                  setDraftLine3MatchMode(presetL3Mode);
                                  setDraftLine4(presetL4.join(', '));
                                  setDraftLine4MatchMode(presetL4Mode);
                                  setDraftLine4Exact(presetL4Exact);
                                  setDraftPosFilters(presetPos);
                                  draftRememberedPosRef.current = presetPos;
                                  setPanelFixMap(
                                    computeInitialPanelFixMap(
                                      presetPos,
                                      {
                                        main: preset.numbers.length,
                                        euro: presetEuros.length,
                                        line1: presetL1.length,
                                        euroLine1: presetEuroL1.length,
                                        line2: presetL2.length,
                                        euroLine2: presetEuroL2.length,
                                        line3: presetL3.length,
                                      },
                                      presetL4.length,
                                      presetL4Exact,
                                      fixMode
                                    )
                                  );
                                  setActivePosTarget(null);
                                  setDraftHeaderFilters(presetHeader);
                                  flashPresetFeedback(`Încărcat: ${preset.name}`);
                                }}
                                title="Apasă pentru a încărca această listă de numere"
                                className="flex-1 min-w-0 text-left py-0.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-[#1b273d]/60 px-1.5 -mx-1.5 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`text-[13px] font-semibold truncate ${
                                      isCurrent
                                        ? 'text-blue-600 dark:text-sky-400'
                                        : 'text-slate-800 dark:text-slate-100'
                                    }`}
                                  >
                                    {preset.name}
                                  </span>
                                  {isCurrent && (
                                    <span className="text-xs font-bold text-blue-600 dark:text-sky-400 shrink-0">
                                      · Activ
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono-num text-[13px] text-slate-500 dark:text-slate-400 truncate">
                                  {[
                                    preset.numbers.length > 0
                                      ? `${preset.numbers.length} nr. (${preset.numbers.join(', ')})${
                                          preset.numbers.length >= 2
                                            ? ` · ${formatSearchMatchModeLabel(preset.matchMode)}`
                                            : ''
                                        }`
                                      : '',
                                    presetPos.main.some((v) => v !== null)
                                      ? `Nr. Fix (${formatPositionalSlotsLabel(presetPos.main)})`
                                      : '',
                                    presetEuros.length > 0
                                      ? `Euro ${presetEuros.length} (${presetEuros.join(', ')})${
                                          presetEuros.length >= 2
                                            ? ` · ${formatEuroSearchMatchModeLabel(presetEuroMode)}`
                                            : ''
                                        }`
                                      : '',
                                    presetPos.euro.some((v) => v !== null)
                                      ? `Euro Fix (${formatPositionalSlotsLabel(presetPos.euro)})`
                                      : '',
                                    presetL1.length > 0
                                      ? `L1 (${presetL1.join(', ')})${
                                          presetL1.length >= 2
                                            ? ` · ${formatSearchMatchModeLabel(presetL1Mode)}`
                                            : ''
                                        }`
                                      : '',
                                    presetPos.line1.some((v) => v !== null)
                                      ? `L1 Fix (${formatPositionalSlotsLabel(presetPos.line1)})`
                                      : '',
                                    presetEuroL1.length > 0
                                      ? `E·L1 (${presetEuroL1.join(', ')})${
                                          presetEuroL1.length >= 2
                                            ? ` · ${formatEuroSearchMatchModeLabel(presetEuroL1Mode)}`
                                            : ''
                                        }`
                                      : '',
                                    presetPos.euroLine1.some((v) => v !== null)
                                      ? `E·L1 Fix (${formatPositionalSlotsLabel(presetPos.euroLine1)})`
                                      : '',
                                    presetL2.length > 0
                                      ? `L2 (${presetL2.join(', ')})${
                                          presetL2.length >= 2
                                            ? ` · ${formatSearchMatchModeLabel(presetL2Mode)}`
                                            : ''
                                        }`
                                      : '',
                                    presetPos.line2.some((v) => v !== null)
                                      ? `L2 Fix (${formatPositionalSlotsLabel(presetPos.line2)})`
                                      : '',
                                    presetEuroL2.length > 0
                                      ? `E·L2 (${presetEuroL2.join(', ')})`
                                      : '',
                                    presetPos.euroLine2.some((v) => v !== null)
                                      ? `E·L2 Fix (${formatPositionalSlotsLabel(presetPos.euroLine2)})`
                                      : '',
                                    presetL3.length > 0
                                      ? `L3 (${presetL3.join(', ')})${
                                          presetL3.length >= 2
                                            ? ` · ${formatSearchMatchModeLabel(presetL3Mode)}`
                                            : ''
                                        }`
                                      : '',
                                    presetPos.line3.some((v) => v !== null)
                                      ? `L3 Fix (${formatPositionalSlotsLabel(presetPos.line3)})`
                                      : '',
                                    presetL4.length > 0
                                      ? presetL4Exact
                                        ? `L4 Fix (${presetL4.join(', ')})`
                                        : `L4 (${presetL4.join(', ')})${
                                            presetL4.length >= 2
                                              ? ` · ${formatSearchMatchModeLabel(presetL4Mode)}`
                                              : ''
                                          }`
                                      : '',
                                    presetHeader.piEvenCounts.length > 0
                                      ? `P/I (${presetHeader.piEvenCounts
                                          .map((p) => `${p}P·${5 - p}I`)
                                          .join(', ')})`
                                      : '',
                                    presetHeader.halvesLowCounts.length > 0
                                      ? `Jum. (${presetHeader.halvesLowCounts
                                          .map((l) => `${l}/${5 - l}`)
                                          .join(', ')})`
                                      : '',
                                    presetHeader.culoriCounts.length > 0
                                      ? `Culori (${presetHeader.culoriCounts
                                          .map((c) => `${c}/4`)
                                          .join(', ')})`
                                      : '',
                                    presetHeader.ppCounts.length > 0
                                      ? `PP (${presetHeader.ppCounts.join(', ')})`
                                      : '',
                                    presetHeader.piCounts.length > 0
                                      ? `PI (${presetHeader.piCounts.join(', ')})`
                                      : '',
                                    presetHeader.ipCounts.length > 0
                                      ? `IP (${presetHeader.ipCounts.join(', ')})`
                                      : '',
                                    presetHeader.iiCounts.length > 0
                                      ? `II (${presetHeader.iiCounts.join(', ')})`
                                      : '',
                                    presetHeader.l1Sums.length > 0
                                      ? `L1 Σ (${presetHeader.l1Sums.join(', ')})`
                                      : '',
                                    presetHeader.l1Uniques.length > 0
                                      ? `L1 U (${presetHeader.l1Uniques.map((u) => `U${u}`).join(', ')})`
                                      : '',
                                    presetHeader.l2Sums.length > 0
                                      ? `L2 Σ (${presetHeader.l2Sums.join(', ')})`
                                      : '',
                                    presetHeader.l2Uniques.length > 0
                                      ? `L2 U (${presetHeader.l2Uniques.map((u) => `U${u}`).join(', ')})`
                                      : '',
                                    presetHeader.l3Sums.length > 0
                                      ? `L3 Σ (${presetHeader.l3Sums.join(', ')})`
                                      : '',
                                    presetHeader.l3Uniques.length > 0
                                      ? `L3 U (${presetHeader.l3Uniques.map((u) => `U${u}`).join(', ')})`
                                      : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' + ')}
                                </div>
                              </button>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPresetId(preset.id);
                                    setEditingPresetName(preset.name);
                                  }}
                                  aria-label={`Redenumește ${preset.name}`}
                                  title="Redenumește lista"
                                  className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#1b273d] inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteNumberPreset(preset.id)}
                                  aria-label={`Șterge ${preset.name}`}
                                  title="Șterge lista"
                                  className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          <div
            ref={(el) => {
              sectionRefs.current.nr = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-blue-500/45 bg-blue-50/35 dark:border-blue-400/35 dark:bg-blue-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Numere extrase · 1–50 & Euro',
              sectionGroupCounts.nr,
              'text-blue-700 dark:text-blue-300',
              'bg-blue-500',
              'bg-blue-600'
            )}

            {/* Group 2: Numere principale (1–50) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                Numere principale (1–50){' '}
                {(draftNums.length > 0 || draftPosFilters.main.some((v) => v !== null)) && (
                  <span className="font-mono-num text-blue-600 dark:text-sky-400 whitespace-nowrap">
                    · {draftNums.length + draftPosFilters.main.filter((v) => v !== null).length} alese
                  </span>
                )}
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftNums.length > 0 || draftPosFilters.main.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('main')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.main,
                  (nextFix) => handleTogglePanelFix('main', nextFix),
                  'Mod potrivire Numere principale',
                  draftNums.length > 5 ? 'Fix ON necesită max 5 numere principale' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                inputMode="text"
                aria-label="Caută unul sau mai multe numere principale 1–50 separate prin virgulă"
                placeholder="Caută nr. 1–50 (ex. 7, 23)"
                value={draftNumber}
                onChange={(e) => handleDraftNumberChange(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              {draftNumber.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftNumberChange('')}
                  aria-label="Șterge numerele principale"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('main', 'Poz 1–5', 'ring-indigo-400')}

            <div className="grid grid-cols-5 min-[380px]:grid-cols-10 gap-1.5">
              {Array.from({ length: 50 }, (_, idx) => idx + 1).map((num) => {
                const active = draftNums.includes(num);
                const posActive = draftPosFilters.main.includes(num);
                const { category } = analyzeNumber(num);
                const isLatest = latestMainSet.has(num);
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => toggleMainBall(num)}
                    aria-pressed={active || posActive}
                    title={`Numărul ${num} (${category})${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? `${PARITY_META[category].bgClass} ring-2 ring-amber-400`
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {num}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-sky-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftNums.length >= 2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Testare{' '}
                  <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                    {draftNums.length}
                  </strong>{' '}
                  numere (indiferent de ordine):
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                  {matchModeOptions.map((opt) => {
                    const isActive =
                      draftMatchMode === opt.id ||
                      (draftNums.length === 5 &&
                        draftMatchMode === 'all' &&
                        opt.id === 'min5');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftMatchMode(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1e2d47] text-blue-600 dark:text-sky-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Group 3: Numere Euro (1–12) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                Numere Euro (1–12){' '}
                {(draftEuros.length > 0 || draftPosFilters.euro.some((v) => v !== null)) && (
                  <span className="font-mono-num text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    · {draftEuros.length + draftPosFilters.euro.filter((v) => v !== null).length} alese
                  </span>
                )}
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftEuros.length > 0 || draftPosFilters.euro.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('euro')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.euro,
                  (nextFix) => handleTogglePanelFix('euro', nextFix),
                  'Mod potrivire Numere Euro',
                  draftEuros.length > 2 ? 'Fix ON necesită max 2 numere Euro' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="w-4 h-4 text-xs font-mono-num font-bold text-amber-600 dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center pointer-events-none"
              >
                E
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută unul sau mai multe numere Euro 1–12 separate prin virgulă"
                placeholder="Caută Euro 1–12 (ex. 3, 7)"
                value={draftEuro}
                onChange={(e) => handleDraftEuroChange(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-8 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              {draftEuro.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftEuroChange('')}
                  aria-label="Șterge numerele Euro"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('euro', 'Euro 1–2', 'ring-indigo-400')}

            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => {
                const active = draftEuros.includes(num);
                const posActive = draftPosFilters.euro.includes(num);
                const { category } = analyzeNumber(num);
                const isLatest = latestEuroSet.has(num);
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => toggleEuroBall(num)}
                    aria-pressed={active || posActive}
                    title={`Euro ${num} (${category})${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? `${PARITY_META[category].bgClass} ring-2 ring-amber-400`
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {num}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-sky-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftEuros.length >= 2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Testare{' '}
                  <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                    {draftEuros.length}
                  </strong>{' '}
                  Euro (indiferent de ordine):
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                  {euroMatchModeOptions.map((opt) => {
                    const isActive =
                      draftEuroMatchMode === opt.id ||
                      (draftEuros.length === 2 &&
                        draftEuroMatchMode === 'min2' &&
                        opt.id === 'all');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftEuroMatchMode(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1e2d47] text-blue-600 dark:text-sky-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          </div>

          <div
            ref={(el) => {
              sectionRefs.current.l1 = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-violet-500/45 bg-violet-50/35 dark:border-violet-400/35 dark:bg-violet-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Linia 1 · Distanțe |c1−c2| (Main & Euro)',
              sectionGroupCounts.l1,
              'text-violet-700 dark:text-violet-300',
              'bg-violet-500',
              'bg-violet-600'
            )}

            {/* Group 4: Distanțe cifre |c1−c2| · Principale (Linia 1, 0–9) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-violet-100 text-violet-800 border border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-800">
                  L1
                </span>
                <span className="min-w-0">
                  Distanțe |c1−c2| · Principale (0–9){' '}
                  {(draftLine1Diffs.length > 0 || draftPosFilters.line1.some((v) => v !== null)) && (
                    <span className="font-mono-num text-violet-600 dark:text-violet-400 whitespace-nowrap">
                      · {draftLine1Diffs.length + draftPosFilters.line1.filter((v) => v !== null).length} alese
                    </span>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftLine1Diffs.length > 0 || draftPosFilters.line1.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('line1')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.line1,
                  (nextFix) => handleTogglePanelFix('line1', nextFix),
                  'Mod potrivire Linia 1',
                  draftLine1Diffs.length > 5 ? 'Fix ON necesită max 5 valori L1' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="text-xs font-mono-num font-bold text-violet-600 dark:text-violet-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                L1
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută distanțe cifre |c1−c2| 0–9 pentru numerele principale separate prin virgulă"
                placeholder="Distanțe L1 principale 0–9 (ex. 1, 4, 6)"
                value={draftLine1}
                onChange={(e) => handleDraftLine1Change(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              />
              {draftLine1.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftLine1Change('')}
                  aria-label="Șterge distanțele L1 principale"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('line1', 'L1 · Poz 1–5', 'ring-indigo-400')}

            <div className="grid grid-cols-10 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((diff) => {
                const active = draftLine1Diffs.includes(diff);
                const posActive = draftPosFilters.line1.includes(diff);
                const isLatest = latestMainLine1Set.has(diff);
                return (
                  <button
                    key={`l1-${diff}`}
                    type="button"
                    onClick={() => toggleLine1Ball(diff)}
                    aria-pressed={active || posActive}
                    title={`Distanță L1 ${diff}${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? 'bg-violet-600 text-white ring-2 ring-amber-400'
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {diff}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-violet-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftLine1Diffs.length >= 2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Testare{' '}
                  <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                    {draftLine1Diffs.length}
                  </strong>{' '}
                  distanțe L1 (indiferent de ordine):
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                  {line1MatchModeOptions.map((opt) => {
                    const isActive =
                      draftLine1MatchMode === opt.id ||
                      (draftLine1Diffs.length === 5 &&
                        draftLine1MatchMode === 'all' &&
                        opt.id === 'min5');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftLine1MatchMode(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1e2d47] text-violet-600 dark:text-violet-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Group 5: Distanțe cifre |c1−c2| · Euro (Linia 1 Euro, 0–9) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-300 dark:bg-[#0c383a] dark:text-teal-300 dark:border-teal-800">
                  E
                </span>
                <span className="min-w-0">
                  Distanțe |c1−c2| · Euro (0–9){' '}
                  {(draftEuroLine1Diffs.length > 0 || draftPosFilters.euroLine1.some((v) => v !== null)) && (
                    <span className="font-mono-num text-teal-600 dark:text-teal-400 whitespace-nowrap">
                      · {draftEuroLine1Diffs.length + draftPosFilters.euroLine1.filter((v) => v !== null).length} alese
                    </span>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftEuroLine1Diffs.length > 0 || draftPosFilters.euroLine1.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('euroLine1')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.euroLine1,
                  (nextFix) => handleTogglePanelFix('euroLine1', nextFix),
                  'Mod potrivire Linia 1 Euro',
                  draftEuroLine1Diffs.length > 2 ? 'Fix ON necesită max 2 valori E·L1' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="text-xs font-mono-num font-bold text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                E·L1
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută distanțe cifre |c1−c2| 0–9 pentru numerele Euro separate prin virgulă"
                placeholder="Distanțe L1 Euro 0–9 (ex. 7, 8)"
                value={draftEuroLine1}
                onChange={(e) => handleDraftEuroLine1Change(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-12 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              />
              {draftEuroLine1.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftEuroLine1Change('')}
                  aria-label="Șterge distanțele L1 Euro"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('euroLine1', 'E·L1 · Poz 1–2', 'ring-indigo-400')}

            <div className="grid grid-cols-10 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((diff) => {
                const active = draftEuroLine1Diffs.includes(diff);
                const posActive = draftPosFilters.euroLine1.includes(diff);
                const isLatest = latestEuroLine1Set.has(diff);
                return (
                  <button
                    key={`euro-l1-${diff}`}
                    type="button"
                    onClick={() => toggleEuroLine1Ball(diff)}
                    aria-pressed={active || posActive}
                    title={`Distanță Euro L1 ${diff}${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? 'bg-teal-600 text-white ring-2 ring-amber-400'
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {diff}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-teal-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftEuroLine1Diffs.length >= 2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Testare{' '}
                  <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                    {draftEuroLine1Diffs.length}
                  </strong>{' '}
                  distanțe Euro (indiferent de ordine):
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                  {euroLine1MatchModeOptions.map((opt) => {
                    const isActive =
                      draftEuroLine1MatchMode === opt.id ||
                      (draftEuroLine1Diffs.length === 2 &&
                        draftEuroLine1MatchMode === 'min2' &&
                        opt.id === 'all');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftEuroLine1MatchMode(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1e2d47] text-teal-600 dark:text-teal-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {renderLineSumUniquePanel({
            id: 'l1',
            label: 'Linia 1',
            sumKey: 'l1Sums',
            uniqKey: 'l1Uniques',
            sumMin: 0,
            sumMax: 45,
            sumPlaceholder: 'ex. 19 sau 15-25 (0–45)',
            uniqValues: [1, 2, 3, 4, 5],
            activeBtnCls: 'bg-violet-600 text-white hover:bg-violet-500',
            chipCls:
              'bg-violet-100/90 border-violet-300 text-violet-900 dark:bg-violet-950/50 dark:border-violet-700/70 dark:text-violet-200',
            ringCls: 'ring-amber-400',
          })}

          </div>

          <div
            ref={(el) => {
              sectionRefs.current.l2 = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-sky-500/45 bg-sky-50/35 dark:border-sky-400/35 dark:bg-sky-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Linia 2 · Pași alăturați (Main & Euro)',
              sectionGroupCounts.l2,
              'text-sky-700 dark:text-sky-300',
              'bg-sky-500',
              'bg-sky-600'
            )}

            {/* Group 6: Distanțe alăturate |nᵢ₊₁−nᵢ| · Principale (Linia 2, 1–49) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-800">
                  L2
                </span>
                <span className="min-w-0">
                  Distanțe alăturate |nᵢ₊₁−nᵢ| · Principale (1–49){' '}
                  {(draftLine2Diffs.length > 0 || draftPosFilters.line2.some((v) => v !== null)) && (
                    <span className="font-mono-num text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      · {draftLine2Diffs.length + draftPosFilters.line2.filter((v) => v !== null).length} alese
                    </span>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftLine2Diffs.length > 0 || draftPosFilters.line2.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('line2')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.line2,
                  (nextFix) => handleTogglePanelFix('line2', nextFix),
                  'Mod potrivire Linia 2',
                  draftLine2Diffs.length > 4 ? 'Fix ON necesită max 4 valori L2' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="text-xs font-mono-num font-bold text-blue-600 dark:text-blue-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                L2
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută distanțe alăturate |nᵢ₊₁−nᵢ| 1–49 pentru numerele principale separate prin virgulă"
                placeholder="Distanțe L2 principale 1–49 (ex. 3, 7, 13, 23)"
                value={draftLine2}
                onChange={(e) => handleDraftLine2Change(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              {draftLine2.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftLine2Change('')}
                  aria-label="Șterge distanțele L2 principale"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('line2', 'L2 · Poz 1–4', 'ring-indigo-400')}

            <div className="grid grid-cols-5 min-[380px]:grid-cols-10 gap-1.5">
              {Array.from({ length: 49 }, (_, idx) => idx + 1).map((diff) => {
                const active = draftLine2Diffs.includes(diff);
                const posActive = draftPosFilters.line2.includes(diff);
                const isLatest = latestMainLine2Set.has(diff);
                return (
                  <button
                    key={`l2-${diff}`}
                    type="button"
                    onClick={() => toggleLine2Ball(diff)}
                    aria-pressed={active || posActive}
                    title={`Distanță L2 ${diff}${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? 'bg-blue-600 text-white ring-2 ring-amber-400'
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {diff}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-sky-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftLine2Diffs.length >= 2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Testare{' '}
                  <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                    {draftLine2Diffs.length}
                  </strong>{' '}
                  distanțe L2 (indiferent de ordine):
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                  {line2MatchModeOptions.map((opt) => {
                    const isActive =
                      draftLine2MatchMode === opt.id ||
                      (draftLine2Diffs.length === 4 &&
                        draftLine2MatchMode === 'all' &&
                        opt.id === 'min4');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftLine2MatchMode(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1e2d47] text-blue-600 dark:text-blue-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Group 7: Distanță alăturată Euro |e2−e1| (Linia 2 Euro, 1–11) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-[#3b2608] dark:text-amber-300 dark:border-amber-800">
                  E
                </span>
                <span className="min-w-0">
                  Distanță alăturată Euro |e2−e1| (1–11){' '}
                  {(draftEuroLine2Diffs.length > 0 || draftPosFilters.euroLine2.some((v) => v !== null)) && (
                    <span className="font-mono-num text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      · {draftEuroLine2Diffs.length + draftPosFilters.euroLine2.filter((v) => v !== null).length} alese
                    </span>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftEuroLine2Diffs.length > 0 || draftPosFilters.euroLine2.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('euroLine2')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.euroLine2,
                  (nextFix) => handleTogglePanelFix('euroLine2', nextFix),
                  'Mod potrivire Linia 2 Euro',
                  draftEuroLine2Diffs.length > 1 ? 'Fix ON necesită max 1 valoare E·L2' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="text-xs font-mono-num font-bold text-amber-600 dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                E·L2
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută distanță alăturată Euro |e2−e1| 1–11 separată prin virgulă"
                placeholder="Distanță L2 Euro 1–11 (ex. 1, 3)"
                value={draftEuroLine2}
                onChange={(e) => handleDraftEuroLine2Change(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-12 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              />
              {draftEuroLine2.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftEuroLine2Change('')}
                  aria-label="Șterge distanțele L2 Euro"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('euroLine2', 'E·L2 · Poz 1', 'ring-indigo-400')}

            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 11 }, (_, idx) => idx + 1).map((diff) => {
                const active = draftEuroLine2Diffs.includes(diff);
                const posActive = draftPosFilters.euroLine2.includes(diff);
                const isLatest = latestEuroLine2Set.has(diff);
                return (
                  <button
                    key={`euro-l2-${diff}`}
                    type="button"
                    onClick={() => toggleEuroLine2Ball(diff)}
                    aria-pressed={active || posActive}
                    title={`Distanță Euro L2 ${diff}${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? 'bg-amber-600 text-white ring-2 ring-amber-400'
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {diff}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftEuroLine2Diffs.length >= 2 && (
              <p className="pt-1 text-[13px] text-slate-500 dark:text-slate-400 font-medium">
                Potrivire dacă distanța Euro este oricare dintre cele{' '}
                <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                  {draftEuroLine2Diffs.length}
                </strong>{' '}
                alese (≥1).
              </p>
            )}
          </section>

          {renderLineSumUniquePanel({
            id: 'l2',
            label: 'Linia 2',
            sumKey: 'l2Sums',
            uniqKey: 'l2Uniques',
            sumMin: 4,
            sumMax: 49,
            sumPlaceholder: 'ex. 48 sau 25-40 (4–49)',
            uniqValues: [1, 2, 3, 4],
            activeBtnCls: 'bg-blue-600 text-white hover:bg-blue-500',
            chipCls:
              'bg-blue-100/90 border-blue-300 text-blue-900 dark:bg-blue-950/50 dark:border-blue-700/70 dark:text-blue-200',
            ringCls: 'ring-amber-400',
          })}

          </div>

          <div
            ref={(el) => {
              sectionRefs.current.l3 = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-orange-500/45 bg-orange-50/35 dark:border-orange-400/35 dark:bg-orange-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Linia 3 · Tranziții |c2ᵢ−c1ᵢ₊₁| (0–9)',
              sectionGroupCounts.l3,
              'text-orange-700 dark:text-orange-300',
              'bg-orange-500',
              'bg-orange-600'
            )}

            {/* Group 8: Tranziții marginale |c2ᵢ−c1ᵢ₊₁| · Principale (Linia 3, 0–9) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-800">
                  L3
                </span>
                <span className="min-w-0">
                  Tranziții |c2ᵢ−c1ᵢ₊₁| · Principale (0–9){' '}
                  {(draftLine3Diffs.length > 0 || draftPosFilters.line3.some((v) => v !== null)) && (
                    <span className="font-mono-num text-orange-600 dark:text-orange-400 whitespace-nowrap">
                      · {draftLine3Diffs.length + draftPosFilters.line3.filter((v) => v !== null).length} alese
                    </span>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {(draftLine3Diffs.length > 0 || draftPosFilters.line3.some((v) => v !== null)) && (
                  <button
                    type="button"
                    onClick={() => resetPositionalPanel('line3')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.line3,
                  (nextFix) => handleTogglePanelFix('line3', nextFix),
                  'Mod potrivire Linia 3',
                  draftLine3Diffs.length > 4 ? 'Fix ON necesită max 4 valori L3' : undefined
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="text-xs font-mono-num font-bold text-orange-600 dark:text-orange-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                L3
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută tranziții marginale |c2ᵢ−c1ᵢ₊₁| 0–9 separate prin virgulă"
                placeholder="Tranziții L3 0–9 (ex. 1, 3, 5, 8)"
                value={draftLine3}
                onChange={(e) => handleDraftLine3Change(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              />
              {draftLine3.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftLine3Change('')}
                  aria-label="Șterge tranzițiile L3"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {renderPosSlotsBar('line3', 'L3 · Poz 1–4', 'ring-indigo-400')}

            <div className="grid grid-cols-10 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((diff) => {
                const active = draftLine3Diffs.includes(diff);
                const posActive = draftPosFilters.line3.includes(diff);
                const isLatest = latestMainLine3Set.has(diff);
                return (
                  <button
                    key={`l3-${diff}`}
                    type="button"
                    onClick={() => toggleLine3Ball(diff)}
                    aria-pressed={active || posActive}
                    title={`Tranziție L3 ${diff}${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active || posActive
                        ? 'bg-orange-600 text-white ring-2 ring-amber-400'
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {diff}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-orange-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {draftLine3Diffs.length >= 2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Testare{' '}
                  <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                    {draftLine3Diffs.length}
                  </strong>{' '}
                  tranziții L3 (indiferent de ordine):
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                  {line3MatchModeOptions.map((opt) => {
                    const isActive =
                      draftLine3MatchMode === opt.id ||
                      (draftLine3Diffs.length === 4 &&
                        draftLine3MatchMode === 'all' &&
                        opt.id === 'min4');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftLine3MatchMode(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1e2d47] text-orange-600 dark:text-orange-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {renderLineSumUniquePanel({
            id: 'l3',
            label: 'Linia 3',
            sumKey: 'l3Sums',
            uniqKey: 'l3Uniques',
            sumMin: 0,
            sumMax: 36,
            sumPlaceholder: 'ex. 9 sau 8-16 (0–36)',
            uniqValues: [1, 2, 3, 4],
            activeBtnCls: 'bg-orange-600 text-white hover:bg-orange-500',
            chipCls:
              'bg-orange-100/90 border-orange-300 text-orange-900 dark:bg-orange-950/50 dark:border-orange-700/70 dark:text-orange-200',
            ringCls: 'ring-amber-400',
          })}

          </div>

          <div
            ref={(el) => {
              sectionRefs.current.l4 = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-emerald-500/45 bg-emerald-50/35 dark:border-emerald-400/35 dark:bg-emerald-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Linia 4 · Cifre prezente (0–9)',
              sectionGroupCounts.l4,
              'text-emerald-700 dark:text-emerald-300',
              'bg-emerald-500',
              'bg-emerald-600'
            )}

            {/* Group 9: Cifre singulare 0–9 · Principale (Linia 4, 0–9) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700">
                  L4
                </span>
                <span className="min-w-0">
                  Cifre prezente · Principale (0–9){' '}
                  {draftLine4Digits.length > 0 && (
                    <span className="font-mono-num text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      · {draftLine4Digits.length} alese
                    </span>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {draftLine4Digits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleDraftLine4Change('')}
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
                {renderPanelFixToggle(
                  panelFixMap.line4,
                  handleToggleL4PanelFix,
                  'Mod potrivire Linia 4'
                )}
              </div>
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="text-xs font-mono-num font-bold text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                L4
              </span>
              <input
                type="text"
                inputMode="text"
                aria-label="Caută cifre prezente pe Linia 4 0–9 separate prin virgulă"
                placeholder="Cifre L4 0–9 (ex. 1, 2, 4, 7)"
                value={draftLine4}
                onChange={(e) => handleDraftLine4Change(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
              {draftLine4.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleDraftLine4Change('')}
                  aria-label="Șterge cifrele L4"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-10 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                const active = draftLine4Digits.includes(digit);
                const isLatest = latestMainLine4Set.has(digit);
                return (
                  <button
                    key={`l4-${digit}`}
                    type="button"
                    onClick={() => toggleLine4Digit(digit)}
                    aria-pressed={active}
                    title={`Cifra L4 ${digit}${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white ring-2 ring-amber-400'
                        : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                    }`}
                  >
                    {digit}
                    {isLatest && (
                      <span
                        className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {panelFixMap.line4 ? (
              <p className="pt-1 text-[12.5px] font-medium text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {draftLine4Digits.length >= 2
                    ? `Fix ON: doar aceste ${draftLine4Digits.length} cifre (fără alte cifre în plus).`
                    : 'Fix ON activ — alege cel puțin 2 cifre pentru potrivire exactă.'}
                </span>
              </p>
            ) : (
              draftLine4Digits.length >= 2 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    Testare{' '}
                    <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                      {draftLine4Digits.length}
                    </strong>{' '}
                    cifre L4 (pot apărea și altele):
                  </span>
                  <div className="inline-flex flex-wrap items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                    {line4MatchModeOptions.map((opt) => {
                      const isActive =
                        draftLine4MatchMode === opt.id ||
                        (draftLine4Digits.length === 5 &&
                          draftLine4MatchMode === 'min5' &&
                          opt.id === 'all');
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDraftLine4MatchMode(opt.id)}
                          className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'bg-white dark:bg-[#1e2d47] text-emerald-600 dark:text-emerald-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            )}
          </section>
          </div>

          <div
            ref={(el) => {
              sectionRefs.current.va = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-teal-500/45 bg-teal-50/35 dark:border-teal-400/35 dark:bg-teal-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Valoare absolută · Reducere teosofică (1–9)',
              sectionGroupCounts.va,
              'text-teal-700 dark:text-teal-300',
              'bg-teal-500',
              'bg-teal-600'
            )}

            <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
                <span className="min-w-0 basis-[200px] grow inline-flex items-start gap-1.5 font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                  <span className="w-6 h-5 mt-0.5 shrink-0 rounded-full inline-flex items-center justify-center font-mono-num text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-300 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-700">
                    VA
                  </span>
                  <span className="min-w-0">
                    Grupuri VA · Principale (1–9){' '}
                    {draftAbsValues.length > 0 && (
                      <span className="font-mono-num text-teal-600 dark:text-teal-400 whitespace-nowrap">
                        · {draftAbsValues.length} alese
                      </span>
                    )}
                  </span>
                </span>
                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {draftAbsValues.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleDraftAbsChange('')}
                      className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Resetează
                    </button>
                  )}
                  {renderPanelFixToggle(
                    panelFixMap.abs,
                    handleToggleAbsPanelFix,
                    'Mod potrivire Valoare absolută'
                  )}
                </div>
              </div>

              <div className="relative">
                <span
                  aria-hidden="true"
                  className="text-xs font-mono-num font-bold text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                >
                  VA
                </span>
                <input
                  type="text"
                  inputMode="text"
                  aria-label="Caută valori absolute 1–9 separate prin virgulă"
                  placeholder="Valori absolute 1–9 (ex. 1, 3, 5, 8)"
                  value={draftAbs}
                  onChange={(e) => handleDraftAbsChange(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                />
                {draftAbs.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => handleDraftAbsChange('')}
                    aria-label="Șterge valorile absolute"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-9 gap-1">
                {ABS_VALUES_1_9.map((val) => {
                  const active = draftAbsValues.includes(val);
                  const isLatest = latestMainAbsSet.has(val);
                  const nums = ABS_GROUPS_50[val].join(', ');
                  return (
                    <button
                      key={`va-${val}`}
                      type="button"
                      onClick={() => toggleAbsValue(val)}
                      aria-pressed={active}
                      title={`VA ${val} (${nums})${isLatest ? ' · Ultima extragere' : ''}`}
                      className={`relative h-9 rounded-lg font-mono-num text-[13px] sm:text-sm font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-teal-600 text-white ring-2 ring-amber-400'
                          : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                      }`}
                    >
                      {val}
                      {isLatest && (
                        <span
                          className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-teal-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {draftAbsValues.length > 0 && (
                <div className="text-[11.5px] font-mono-num text-slate-600 dark:text-slate-300 space-y-0.5">
                  {draftAbsValues.map((v) => (
                    <div key={`va-hint-${v}`}>
                      <span className="font-bold text-teal-700 dark:text-teal-300">VA {v}:</span>{' '}
                      {ABS_GROUPS_50[v].join(', ')}
                    </div>
                  ))}
                </div>
              )}

              {panelFixMap.abs ? (
                <p className="pt-1 text-[12.5px] font-medium text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
                  <Pin className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {draftAbsValues.length >= 2
                      ? `Fix ON: doar aceste ${draftAbsValues.length} valori absolute (fără altele).`
                      : 'Fix ON activ — alege cel puțin 2 valori VA pentru potrivire exactă.'}
                  </span>
                </p>
              ) : (
                draftAbsValues.length >= 2 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      Testare{' '}
                      <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                        {draftAbsValues.length}
                      </strong>{' '}
                      valori VA (pot apărea și altele):
                    </span>
                    <div className="inline-flex flex-wrap items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-[#0b1220] border border-slate-200 dark:border-[#26354f]">
                      {absMatchModeOptions.map((opt) => {
                        const isActive =
                          draftAbsMatchMode === opt.id ||
                          (draftAbsValues.length === 5 &&
                            draftAbsMatchMode === 'min5' &&
                            opt.id === 'all');
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDraftAbsMatchMode(opt.id)}
                            className={`min-h-[32px] px-2.5 rounded-lg text-[13px] font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isActive
                                ? 'bg-white dark:bg-[#1e2d47] text-teal-600 dark:text-teal-400 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </section>
          </div>

          <div
            ref={(el) => {
              sectionRefs.current.tipare = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-amber-500/45 bg-amber-50/35 dark:border-amber-400/35 dark:bg-amber-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Tipare din antet · P·I, Jumătăți, Culori & 2D',
              sectionGroupCounts.tipare,
              'text-amber-700 dark:text-amber-300',
              'bg-amber-500',
              'bg-amber-600'
            )}

            {/* Group 10: Paritate (P · I) & Jumătăți (1–25 : 26–50) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-3">
            {/* Paritate P · I */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
                <span className="min-w-0 basis-[200px] grow font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                  Paritate (P · I){' '}
                  {draftHeaderFilters.piEvenCounts.length > 0 && (
                    <span className="font-mono-num text-sky-600 dark:text-sky-400 whitespace-nowrap">
                      · {draftHeaderFilters.piEvenCounts.length} alese
                    </span>
                  )}
                </span>
                {draftHeaderFilters.piEvenCounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftHeaderFilters((prev) => ({ ...prev, piEvenCounts: [] }))
                    }
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 ml-auto cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {[0, 1, 2, 3, 4, 5].map((pCount) => {
                  const active = draftHeaderFilters.piEvenCounts.includes(pCount);
                  const isLatest = latestMetrics?.p === pCount;
                  return (
                    <button
                      key={`pi-pat-${pCount}`}
                      type="button"
                      onClick={() => toggleHeaderCount('piEvenCounts', pCount)}
                      aria-pressed={active}
                      title={`Paritate ${pCount}P · ${5 - pCount}I${isLatest ? ' · Ultima extragere' : ''}`}
                      className={`relative h-9 rounded-lg font-mono-num text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-sky-600 text-white ring-2 ring-amber-400'
                          : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                      }`}
                    >
                      {pCount}P·{5 - pCount}I
                      {isLatest && (
                        <span
                          className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-sky-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Jumătăți 1–25 : 26–50 */}
            <div className="pt-2.5 border-t border-slate-200/80 dark:border-[#22304a] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
                <span className="min-w-0 basis-[200px] grow font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                  Jumătăți (1–25 · 26–50){' '}
                  {draftHeaderFilters.halvesLowCounts.length > 0 && (
                    <span className="font-mono-num text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      · {draftHeaderFilters.halvesLowCounts.length} alese
                    </span>
                  )}
                </span>
                {draftHeaderFilters.halvesLowCounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftHeaderFilters((prev) => ({
                        ...prev,
                        halvesLowCounts: [],
                      }))
                    }
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 ml-auto cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {[0, 1, 2, 3, 4, 5].map((lowCount) => {
                  const active = draftHeaderFilters.halvesLowCounts.includes(lowCount);
                  const isLatest = latestMetrics?.lowCount === lowCount;
                  return (
                    <button
                      key={`halves-${lowCount}`}
                      type="button"
                      onClick={() => toggleHeaderCount('halvesLowCounts', lowCount)}
                      aria-pressed={active}
                      title={`Jumătăți 1–25:${lowCount} · 26–50:${5 - lowCount}${isLatest ? ' · Ultima extragere' : ''}`}
                      className={`relative h-9 px-2 rounded-lg font-mono-num text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white ring-2 ring-amber-400'
                          : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                      }`}
                    >
                      1–25:{lowCount} · 26–50:{5 - lowCount}
                      {isLatest && (
                        <span
                          className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-indigo-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Group 11: Culori & Clase 2D (PP · PI · IP · II) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-3">
            {/* Culori X/4 */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm">
                <span className="min-w-0 basis-[200px] grow font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                  Culori distincte (1–4){' '}
                  {draftHeaderFilters.culoriCounts.length > 0 && (
                    <span className="font-mono-num text-blue-600 dark:text-sky-400 whitespace-nowrap">
                      · {draftHeaderFilters.culoriCounts.length} alese
                    </span>
                  )}
                </span>
                {draftHeaderFilters.culoriCounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftHeaderFilters((prev) => ({ ...prev, culoriCounts: [] }))
                    }
                    className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 ml-auto cursor-pointer"
                  >
                    Resetează
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((cVal) => {
                  const active = draftHeaderFilters.culoriCounts.includes(cVal);
                  const isLatest = latestMetrics?.culori === cVal;
                  return (
                    <button
                      key={`culori-${cVal}`}
                      type="button"
                      onClick={() => toggleHeaderCount('culoriCounts', cVal)}
                      aria-pressed={active}
                      title={`Culori ${cVal}/4${isLatest ? ' · Ultima extragere' : ''}`}
                      className={`relative h-9 rounded-lg font-mono-num text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white ring-2 ring-amber-400'
                          : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                      }`}
                    >
                      {cVal}/4
                      {isLatest && (
                        <span
                          className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-sky-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Parity Classes: PP, PI, IP, II */}
            {(
              [
                { cat: 'PP' as ParityCategory, key: 'ppCounts' as const, latestVal: latestMetrics?.pp },
                { cat: 'PI' as ParityCategory, key: 'piCounts' as const, latestVal: latestMetrics?.pi },
                { cat: 'IP' as ParityCategory, key: 'ipCounts' as const, latestVal: latestMetrics?.ip },
                { cat: 'II' as ParityCategory, key: 'iiCounts' as const, latestVal: latestMetrics?.ii },
              ] as const
            ).map(({ cat, key, latestVal }) => {
              const selectedArr = draftHeaderFilters[key];
              const meta = PARITY_META[cat];
              return (
                <div
                  key={`cat-grid-${cat}`}
                  className="pt-2.5 border-t border-slate-200/80 dark:border-[#22304a] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                      <span
                        className={`w-2.5 h-2.5 rounded-[2px] inline-block shrink-0 ${meta.dotBgClass}`}
                        aria-hidden="true"
                      />
                      <span>
                        {cat} ({meta.label})
                      </span>
                      {selectedArr.length > 0 && (
                        <span className={`font-mono-num ${meta.textClass} whitespace-nowrap`}>
                          · {selectedArr.map((v) => `${v}${cat}`).join(', ')}
                        </span>
                      )}
                    </span>
                    {selectedArr.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftHeaderFilters((prev) => ({ ...prev, [key]: [] }))
                        }
                        className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Resetează
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((cnt) => {
                      const active = selectedArr.includes(cnt);
                      const isLatest = latestVal === cnt;
                      return (
                        <button
                          key={`${cat}-${cnt}`}
                          type="button"
                          onClick={() => toggleHeaderCount(key, cnt)}
                          aria-pressed={active}
                          title={`${cnt}${cat} (${meta.label})${isLatest ? ' · Ultima extragere' : ''}`}
                          className={`relative h-9 rounded-lg font-mono-num text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                            active
                              ? `${meta.bgClass} ring-2 ring-amber-400`
                              : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#253553]'
                          }`}
                        >
                          {cnt}
                          {cat}
                          {isLatest && (
                            <span
                              className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${meta.dotBgClass}`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
          <button
            type="button"
            disabled={!canResetSelection}
            onClick={() => {
              const emptyPos = normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS);
              setDraftNumber('');
              setDraftMatchMode('all');
              setDraftEuro('');
              setDraftEuroMatchMode('all');
              setDraftLine1('');
              setDraftLine1MatchMode('all');
              setDraftEuroLine1('');
              setDraftEuroLine1MatchMode('all');
              setDraftLine2('');
              setDraftLine2MatchMode('all');
              setDraftEuroLine2('');
              setDraftLine3('');
              setDraftLine3MatchMode('all');
              setDraftLine4('');
              setDraftLine4MatchMode('all');
              setDraftLine4Exact(false);
              setDraftAbs('');
              setDraftAbsMatchMode('all');
              setDraftAbsExact(false);
              setDraftPosFilters(emptyPos);
              draftRememberedPosRef.current = emptyPos;
              setPanelFixMap(
                computeInitialPanelFixMap(
                  emptyPos,
                  {
                    main: 0,
                    euro: 0,
                    line1: 0,
                    euroLine1: 0,
                    line2: 0,
                    euroLine2: 0,
                    line3: 0,
                  },
                  0,
                  false,
                  fixMode
                )
              );
              setActivePosTarget(null);
              setDraftHeaderFilters(DEFAULT_HEADER_QUICK_FILTERS);
              onApply(
                '',
                'all',
                '',
                'all',
                '',
                'all',
                '',
                'all',
                '',
                'all',
                '',
                '',
                'all',
                '',
                'all',
                DEFAULT_HEADER_QUICK_FILTERS,
                emptyPos,
                false,
                { searchAbs: '', absMatchMode: 'all', absExact: false }
              );
              onClose();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(
                draftNumber,
                draftMatchMode,
                draftEuro,
                draftEuroMatchMode,
                draftLine1,
                draftLine1MatchMode,
                draftEuroLine1,
                draftEuroLine1MatchMode,
                draftLine2,
                draftLine2MatchMode,
                draftEuroLine2,
                draftLine3,
                draftLine3MatchMode,
                draftLine4,
                draftLine4MatchMode,
                draftHeaderFilters,
                draftPosFilters,
                draftLine4Exact && draftLine4Digits.length > 0,
                {
                  searchAbs: draftAbs,
                  absMatchMode: draftAbsMatchMode,
                  absExact: draftAbsExact && draftAbsValues.length > 0,
                }
              );
              onClose();
            }}
            title={`Aplică selecția (${liveMatchCount.toLocaleString('ro-RO')} ${
              liveMatchCount === 1 ? 'extragere potrivită' : 'extrageri potrivite'
            })`}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-[13px] sm:text-sm font-bold text-white inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer"
          >
            Aplică
          </button>
        </div>
      </div>
    </div>
  );
};
