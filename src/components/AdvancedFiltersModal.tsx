import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
  FilterOperator,
  FilterRule,
  FilterScope,
  HeaderQuickFilters,
  PositionalFilters,
  SavedFilterPreset,
} from '../types/eurojackpot';
import {
  areAdvancedRulesEqual,
  DEFAULT_ADVANCED_RULES,
  formatPresetDefaultName,
  getActiveRuleEntries,
  getNormalizedLineMinCount,
  matchesAdvancedRules,
  matchesEuroLine1Diffs,
  matchesEuroLine2Diffs,
  matchesEuroSearchNumbers,
  matchesHeaderQuickFilters,
  matchesMainLine1Diffs,
  matchesMainLine2Diffs,
  matchesMainLine3Diffs,
  matchesMainLine4Digits,
  matchesPositionalFilters,
  matchesSearchNumbers,
  normalizeAdvancedRules,
  parseContainsDigits,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  summarizeAdvancedRules,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';

interface AdvancedFiltersModalProps {
  isOpen: boolean;
  title?: string;
  initialRules: AdvancedFilterRules;
  allDraws: Draw[];
  selectedYear: string;
  searchNumber: string;
  searchMatchMode?: SearchMatchMode;
  searchEuro?: string;
  euroMatchMode?: EuroSearchMatchMode;
  searchLine1?: string;
  line1MatchMode?: SearchMatchMode;
  searchEuroLine1?: string;
  euroLine1MatchMode?: EuroSearchMatchMode;
  searchLine2?: string;
  line2MatchMode?: SearchMatchMode;
  searchEuroLine2?: string;
  searchLine3?: string;
  line3MatchMode?: SearchMatchMode;
  searchLine4?: string;
  line4MatchMode?: SearchMatchMode;
  line4Exact?: boolean;
  posFilters?: PositionalFilters;
  headerFilters?: HeaderQuickFilters;
  savedFilterPresets: SavedFilterPreset[];
  onSaveFilterPreset: (name: string, rules: AdvancedFilterRules) => void;
  onDeleteFilterPreset: (id: string) => void;
  onRenameFilterPreset: (id: string, name: string) => void;
  onClose: () => void;
  onApply: (rules: AdvancedFilterRules) => void;
}

export const AdvancedFiltersModal: React.FC<AdvancedFiltersModalProps> = ({
  isOpen,
  title = 'Filtre Avansate Extrageri',
  initialRules,
  allDraws,
  selectedYear,
  searchNumber,
  searchMatchMode = 'all',
  searchEuro = '',
  euroMatchMode = 'all',
  searchLine1 = '',
  line1MatchMode = 'all',
  searchEuroLine1 = '',
  euroLine1MatchMode = 'all',
  searchLine2 = '',
  line2MatchMode = 'all',
  searchEuroLine2 = '',
  searchLine3 = '',
  line3MatchMode = 'all',
  searchLine4 = '',
  line4MatchMode = 'all',
  line4Exact = false,
  posFilters,
  headerFilters,
  savedFilterPresets,
  onSaveFilterPreset,
  onDeleteFilterPreset,
  onRenameFilterPreset,
  onClose,
  onApply,
}) => {
  const [draft, setDraft] = useState<AdvancedFilterRules>(initialRules);
  const [showSavedFilters, setShowSavedFilters] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');
  const modalBodyRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<
    Record<'tipare' | 'bile' | 'l1' | 'l2' | 'l3' | 'l4', HTMLElement | null>
  >({
    tipare: null,
    bile: null,
    l1: null,
    l2: null,
    l3: null,
    l4: null,
  });
  const [activeNavSection, setActiveNavSection] = useState<
    'tipare' | 'bile' | 'l1' | 'l2' | 'l3' | 'l4'
  >('tipare');

  const migrateContainsDigitToPerDigit = (rules: AdvancedFilterRules): AdvancedFilterRules => {
    const legacy = parseContainsDigits(rules.containsDigit?.val ?? '');
    if (legacy.length === 0) return rules;
    const next: AdvancedFilterRules = {
      ...rules,
      containsDigit: { op: '=', val: '' },
    };
    for (const d of legacy) {
      const dKey = `digit${d}` as AdvancedFilterRuleKey;
      if (!next[dKey]?.val.trim()) {
        next[dKey] = { op: '>=', val: '1' };
      }
    }
    return next;
  };

  useEffect(() => {
    if (isOpen) {
      setDraft(migrateContainsDigitToPerDigit(initialRules));
      setShowSavedFilters(false);
      setPresetNameInput('');
      setEditingPresetId(null);
      setEditingPresetName('');
      setPresetFeedback('');
    }
  }, [isOpen, initialRules]);

  const baseScopeDraws = useMemo(() => {
    if (!isOpen) return [];
    const searchNums = parsePoolNumbers(searchNumber);
    const searchEuros = parseEuroNumbers(searchEuro);
    const searchL1 = parseDigitDiffs(searchLine1);
    const searchEuroL1 = parseDigitDiffs(searchEuroLine1);
    const searchL2 = parseLine2MainDiffs(searchLine2);
    const searchEuroL2 = parseLine2EuroDiffs(searchEuroLine2);
    const searchL3 = parseDigitDiffs(searchLine3);
    const searchL4 = parseDigitDiffs(searchLine4);
    return allDraws.filter((draw) => {
      const matchYear =
        selectedYear === 'all' || String(draw.year) === selectedYear;
      const matchNum = matchesSearchNumbers(draw, searchNums, searchMatchMode);
      const matchEuro = matchesEuroSearchNumbers(draw, searchEuros, euroMatchMode);
      const matchL1 = matchesMainLine1Diffs(draw, searchL1, line1MatchMode);
      const matchEuroL1 = matchesEuroLine1Diffs(draw, searchEuroL1, euroLine1MatchMode);
      const matchL2 = matchesMainLine2Diffs(draw, searchL2, line2MatchMode);
      const matchEuroL2 = matchesEuroLine2Diffs(draw, searchEuroL2);
      const matchL3 = matchesMainLine3Diffs(draw, searchL3, line3MatchMode);
      const matchL4 = matchesMainLine4Digits(
        draw,
        searchL4,
        line4MatchMode,
        line4Exact
      );
      const matchPos = matchesPositionalFilters(draw, posFilters);
      const matchHeader = matchesHeaderQuickFilters(draw, headerFilters);
      return (
        matchYear &&
        matchNum &&
        matchEuro &&
        matchL1 &&
        matchEuroL1 &&
        matchL2 &&
        matchEuroL2 &&
        matchL3 &&
        matchL4 &&
        matchPos &&
        matchHeader
      );
    });
  }, [
    isOpen,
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
    posFilters,
    headerFilters,
  ]);

  const liveMatchCount = useMemo(() => {
    if (!isOpen) return 0;
    return baseScopeDraws.filter((draw) => matchesAdvancedRules(draw, draft)).length;
  }, [isOpen, baseScopeDraws, draft]);

  if (!isOpen) return null;

  const livePercent =
    baseScopeDraws.length > 0
      ? ((liveMatchCount / baseScopeDraws.length) * 100).toFixed(1)
      : '0.0';

  const updateRule = (
    key: AdvancedFilterRuleKey,
    field: 'op' | 'val' | 'scope',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]:
          field === 'op'
            ? (value as FilterOperator)
            : field === 'scope'
            ? (value as FilterScope)
            : value,
        ...(field === 'scope' ? { minCount: undefined } : {}),
      },
    }));
  };

  const updateRulePatch = (key: AdvancedFilterRuleKey, patch: Partial<FilterRule>) => {
    setDraft((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        ...patch,
      },
    }));
  };

  const getDigitRuleKey = (d: number): AdvancedFilterRuleKey =>
    `digit${d}` as AdvancedFilterRuleKey;

  const activeDigitNumbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
    (d) => (draft[getDigitRuleKey(d)]?.val ?? '').trim() !== ''
  );

  const sectionRuleCounts = useMemo(() => {
    const countKeys = (keys: AdvancedFilterRuleKey[]) =>
      keys.filter((k) => (draft[k]?.val ?? '').trim() !== '').length;
    const l1 = countKeys(['l1', 'euroL1', 'l1Sum', 'l1Distinct', 'l1P', 'l1I']);
    const l2 = countKeys([
      'l2',
      'euroL2',
      'l2Min',
      'l2Max',
      'consecutivePairs',
      'l2Distinct',
      'leftGap',
      'l2Sum',
      'rightGap',
      'marginBalance',
    ]);
    const l3 = countKeys(['l3', 'euroL3', 'l3Sum', 'l3Distinct']);
    return {
      tipare: countKeys(['p', 'i', 'low', 'high', 'ml1', 'ml2', 'ml3', 'ml4', 'culori', 'pp', 'pi', 'ip', 'ii']),
      bile: countKeys(['bila1', 'bila2', 'bila3', 'bila4', 'bila5', 'euro1', 'euro2', 'euroP']),
      l1,
      l2,
      l3,
      l13: l1 + l2 + l3,
      l4:
        ((draft.distinctDigits?.val ?? '').trim() !== '' ? 1 : 0) +
        ((draft.distinctAbs?.val ?? '').trim() !== '' ? 1 : 0) +
        ((draft.absRoot?.val ?? '').trim() !== '' ? 1 : 0) +
        activeDigitNumbers.length,
    };
  }, [draft, activeDigitNumbers.length]);

  const scrollToModalSection = (id: 'tipare' | 'bile' | 'l1' | 'l2' | 'l3' | 'l4') => {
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
    const order: Array<'tipare' | 'bile' | 'l1' | 'l2' | 'l3' | 'l4'> = [
      'tipare',
      'bile',
      'l1',
      'l2',
      'l3',
      'l4',
    ];
    let current: 'tipare' | 'bile' | 'l1' | 'l2' | 'l3' | 'l4' = 'tipare';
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

  const toggleDigitFilter = (digit: number) => {
    const dKey = getDigitRuleKey(digit);
    const current = draft[dKey]?.val.trim() ?? '';
    if (current === '') {
      setDraft((prev) => ({
        ...prev,
        [dKey]: { op: '>=', val: '1' },
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        [dKey]: { op: '>=', val: '' },
      }));
    }
  };

  const resetAllDigitFilters = () => {
    setDraft((prev) => {
      const next: AdvancedFilterRules = {
        ...prev,
        containsDigit: { op: '=', val: '' },
      };
      for (let d = 0; d <= 9; d++) {
        next[getDigitRuleKey(d)] = { op: '>=', val: '' };
      }
      return next;
    });
  };

  const renderRow = (
    key: AdvancedFilterRuleKey,
    label: React.ReactNode,
    min: number,
    max: number,
    placeholder: string,
    hasScope = false,
    scopeMaxCount = 2
  ) => {
    const rule = draft[key] ?? DEFAULT_ADVANCED_RULES[key];
    const currentMinCount = hasScope ? getNormalizedLineMinCount(key, rule) : 1;
    const isAllScope = hasScope && (rule.scope === 'all' || currentMinCount >= scopeMaxCount);

    return (
      <div
        key={key}
        className="grid grid-cols-[minmax(0,1fr)_3.75rem_4.75rem] sm:grid-cols-[minmax(0,1fr)_4rem_5.25rem] items-center gap-x-1.5 sm:gap-x-2 gap-y-1.5"
      >
        <div className="min-w-0 text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-200 leading-snug">
          {label}
        </div>

        <div className="relative w-full min-w-0">
          <select
            aria-label={`Operator ${key}`}
            value={rule.op}
            onChange={(e) => updateRule(key, 'op', e.target.value)}
            className="w-full min-w-0 min-h-[38px] appearance-none rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-2 pr-6 text-[13px] font-mono-num font-semibold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
          >
            <option value=">=">&gt;=</option>
            <option value="<=">&lt;=</option>
            <option value="=">=</option>
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
          />
        </div>

        <input
          type="number"
          min={min}
          max={max}
          placeholder={placeholder}
          value={rule.val}
          onChange={(e) => updateRule(key, 'val', e.target.value)}
          className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-[13px] font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        />

        {hasScope && (
          <div className="col-span-full flex flex-wrap items-center gap-1.5 pl-0.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Prag:
            </span>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-[#0b1220] border border-slate-200 dark:border-[#2a3b58]">
              {Array.from({ length: scopeMaxCount - 1 }, (_, idx) => idx + 1).map((k) => {
                const selected = !isAllScope && currentMinCount === k;
                const chipText = scopeMaxCount === 2 ? 'Măcar 1' : `≥${k}`;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-label={`${key} măcar ${k}`}
                    onClick={() =>
                      updateRulePatch(key, {
                        scope: 'any',
                        minCount: k > 1 ? k : undefined,
                      })
                    }
                    className={`px-2 py-0.5 rounded-md text-[11.5px] font-semibold font-mono-num transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-[#1e2d47] text-violet-700 dark:text-violet-200 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {chipText}
                  </button>
                );
              })}
              <button
                type="button"
                aria-label={`${key} toate`}
                onClick={() => updateRulePatch(key, { scope: 'all', minCount: undefined })}
                className={`px-2 py-0.5 rounded-md text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isAllScope
                    ? 'bg-white dark:bg-[#1e2d47] text-violet-700 dark:text-violet-200 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Toate
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const mainBallBadge = (num: number) => (
    <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-slate-200 text-slate-800 border border-slate-300 dark:bg-[#1e2d47] dark:text-slate-200 dark:border-[#324668]">
      B{num}
    </span>
  );

  const euroBadge = (text: string) => (
    <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-emerald-600 text-white">
      {text}
    </span>
  );

  const activeDraftCount = getActiveRuleEntries(draft).length;
  const defaultPresetNameHint = formatPresetDefaultName();

  const flashPresetFeedback = (msg: string) => {
    setPresetFeedback(msg);
    setTimeout(() => setPresetFeedback(''), 2000);
  };

  const handleSaveCurrentFilterList = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeDraftCount === 0) return;
    onSaveFilterPreset(presetNameInput, draft);
    setPresetNameInput('');
    flashPresetFeedback('Listă salvată');
  };

  const handleCommitRename = (id: string) => {
    onRenameFilterPreset(id, editingPresetName);
    setEditingPresetId(null);
    setEditingPresetName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filters-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full h-[100dvh] sm:h-auto sm:max-w-xl sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl bg-white dark:bg-[#131c2e] border-0 sm:border sm:border-slate-200 sm:dark:border-[#26354f] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 dark:border-[#26354f]">
          <div>
            <h2
              id="filters-modal-title"
              className="font-display font-bold text-base text-slate-900 dark:text-white"
            >
              {title}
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#243451] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick-jump section bar */}
        <nav
          aria-label="Secțiuni filtre avansate"
          className="shrink-0 px-3.5 sm:px-5 py-2 border-b border-slate-200/80 dark:border-[#22304a] bg-slate-50/90 dark:bg-[#0e1525]/95 flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain"
        >
          {(
            [
              {
                id: 'tipare',
                label: 'Tipare',
                count: sectionRuleCounts.tipare,
                dot: 'bg-amber-500',
                badgeClass: 'bg-amber-500 text-slate-950',
                activeClass:
                  'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-400/75 dark:bg-amber-950/60 dark:text-amber-200',
              },
              {
                id: 'bile',
                label: 'Bile',
                count: sectionRuleCounts.bile,
                dot: 'bg-blue-500',
                badgeClass: 'bg-blue-600 text-white',
                activeClass:
                  'border-blue-500 bg-blue-50 text-blue-800 dark:border-blue-400/75 dark:bg-blue-950/60 dark:text-blue-200',
              },
              {
                id: 'l1',
                label: 'L1',
                count: sectionRuleCounts.l1,
                dot: 'bg-violet-500',
                badgeClass: 'bg-violet-600 text-white',
                activeClass:
                  'border-violet-500 bg-violet-50 text-violet-800 dark:border-violet-400/75 dark:bg-violet-950/60 dark:text-violet-200',
              },
              {
                id: 'l2',
                label: 'L2',
                count: sectionRuleCounts.l2,
                dot: 'bg-blue-500',
                badgeClass: 'bg-blue-600 text-white',
                activeClass:
                  'border-blue-500 bg-blue-50 text-blue-800 dark:border-blue-400/75 dark:bg-blue-950/60 dark:text-blue-200',
              },
              {
                id: 'l3',
                label: 'L3',
                count: sectionRuleCounts.l3,
                dot: 'bg-orange-500',
                badgeClass: 'bg-orange-600 text-white',
                activeClass:
                  'border-orange-500 bg-orange-50 text-orange-800 dark:border-orange-400/75 dark:bg-orange-950/60 dark:text-orange-200',
              },
              {
                id: 'l4',
                label: 'L4',
                count: sectionRuleCounts.l4,
                dot: 'bg-emerald-500',
                badgeClass: 'bg-emerald-600 text-white',
                activeClass:
                  'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400/75 dark:bg-emerald-950/60 dark:text-emerald-200',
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
                  <span
                    className={`font-mono-num tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${item.badgeClass}`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Body — Saved Filter Lists + 4 color-coded groups */}
        <div
          ref={modalBodyRef}
          onScroll={handleModalBodyScroll}
          className="flex-1 min-w-0 p-3.5 sm:p-5 overflow-y-auto overflow-x-hidden space-y-3"
        >
          {/* Saved Filter Lists — compact collapsible bar matching Liste numere salvate */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowSavedFilters((v) => !v)}
                aria-expanded={showSavedFilters}
                className="min-w-0 min-h-[34px] inline-flex items-center gap-1.5 text-left text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Liste filtre salvate{' '}
                  <span className="font-mono-num text-slate-500 dark:text-slate-400">
                    ({savedFilterPresets.length})
                  </span>
                </span>
                {showSavedFilters ? (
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
                {!showSavedFilters && activeDraftCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSavedFilters(true)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Salvează
                  </button>
                )}
              </div>
            </div>

            {showSavedFilters && (
              <div className="space-y-2 pt-1">
                <form onSubmit={handleSaveCurrentFilterList} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={presetNameInput}
                    onChange={(e) => setPresetNameInput(e.target.value)}
                    aria-label="Nume listă filtre"
                    placeholder={`Implicit: ${defaultPresetNameHint}`}
                    className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={activeDraftCount === 0}
                    title={
                      activeDraftCount === 0
                        ? 'Completează cel puțin un filtru pentru a salva lista'
                        : 'Salvează filtrele curente într-o listă reutilizabilă'
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkPlus className="w-4 h-4 shrink-0" />
                    <span>Salvează</span>
                  </button>
                </form>

                {savedFilterPresets.length === 0 ? (
                  <p className="text-[13px] text-slate-500 dark:text-slate-400">
                    Nu ai liste de filtre salvate încă. Completează filtrele dorite și apasă Salvează.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/80 dark:divide-[#22304a] border-t border-slate-200/80 dark:border-[#22304a]">
                    {savedFilterPresets.map((preset) => {
                      const isCurrent = areAdvancedRulesEqual(draft, preset.rules);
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
                                aria-label="Redenumește lista de filtre"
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
                                  setDraft(
                                    migrateContainsDigitToPerDigit(
                                      normalizeAdvancedRules(preset.rules)
                                    )
                                  );
                                  flashPresetFeedback(`Încărcat: ${preset.name}`);
                                }}
                                title="Apasă pentru a încărca aceste filtre"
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
                                  {summarizeAdvancedRules(preset.rules)}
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
                                  onClick={() => onDeleteFilterPreset(preset.id)}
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

          {/* Group 1a: Paritate (P · I) */}
          <div
            ref={(el) => {
              sectionRefs.current.tipare = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-amber-500/45 bg-amber-50/35 dark:border-amber-400/35 dark:bg-amber-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Tipare · Paritate, Jumătăți, Culori & 2D',
              sectionRuleCounts.tipare,
              'text-amber-700 dark:text-amber-300',
              'bg-amber-500',
              'bg-amber-600'
            )}

            <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Paritate
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                P · I
              </span>
            </div>
            {renderRow('p', 'P (Pare, 0–5)', 0, 5, 'ex. 3')}
            {renderRow('i', 'I (Impare, 0–5)', 0, 5, 'ex. 2')}
          </section>

          {/* Group 1b: Jumătăți (1–25 / 26–50) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Jumătăți
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                1–25 / 26–50
              </span>
            </div>
            {renderRow('low', '1–25 (Mici, 0–5)', 0, 5, 'ex. 3')}
            {renderRow('high', '26–50 (Mari, 0–5)', 0, 5, 'ex. 2')}
            <div className="pt-2 mt-1 border-t border-slate-200/75 dark:border-[#22304a] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[12px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono-num text-[10px] font-bold leading-none">
                    ML
                  </span>
                  <span>Matrice · Jumătăți × Paritate</span>
                </span>
                <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  ML1–ML4 (0–5)
                </span>
              </div>
              {renderRow('ml1', 'ML1 Pare (1–25)', 0, 5, 'ex. 1')}
              {renderRow('ml2', 'ML2 Impare (1–25)', 0, 5, 'ex. 0')}
              {renderRow('ml3', 'ML3 Pare (26–50)', 0, 5, 'ex. 2')}
              {renderRow('ml4', 'ML4 Impare (26–50)', 0, 5, 'ex. 2')}
            </div>
          </section>

          {/* Group 2: Culori & Clase cifre 2D (DrawCard row 2) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm font-semibold">
              <span className="text-blue-600 dark:text-sky-400 whitespace-nowrap">
                Culori &amp; Clase 2D
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2 h-2 rounded-[2px] bg-blue-600 inline-block" />
                <span className="w-2 h-2 rounded-[2px] bg-emerald-600 inline-block" />
                <span className="w-2 h-2 rounded-[2px] bg-purple-600 inline-block" />
                <span className="w-2 h-2 rounded-[2px] bg-red-600 inline-block" />
              </span>
            </div>

            {renderRow('culori', 'Culori (1–4)', 1, 4, 'ex. 3')}
            {renderRow(
              'pp',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-600 inline-block shrink-0" />
                <span>PP (Par · Par)</span>
              </span>,
              0,
              5,
              'ex. 2'
            )}
            {renderRow(
              'pi',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600 inline-block shrink-0" />
                <span>PI (Par · Impar)</span>
              </span>,
              0,
              5,
              'ex. 2'
            )}
            {renderRow(
              'ip',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-purple-600 inline-block shrink-0" />
                <span>IP (Impar · Par)</span>
              </span>,
              0,
              5,
              'ex. 1'
            )}
            {renderRow(
              'ii',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-red-600 inline-block shrink-0" />
                <span>II (Impar · Impar)</span>
              </span>,
              0,
              5,
              'ex. 1'
            )}
          </section>

          </div>

          <div
            ref={(el) => {
              sectionRefs.current.bile = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-blue-500/45 bg-blue-50/35 dark:border-blue-400/35 dark:bg-blue-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Poziția bilelor · 1–50 & Euro 1–12',
              sectionRuleCounts.bile,
              'text-blue-700 dark:text-blue-300',
              'bg-blue-500',
              'bg-blue-600'
            )}

            {/* Group 3: Poziția bilelor (Principale 1–50 & Euro 1–12) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px] sm:text-sm font-semibold">
              <span className="text-slate-700 dark:text-slate-200">
                Poziția bilelor
              </span>
              <span className="font-mono-num text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                1–50 · +Euro 1–12
              </span>
            </div>

            {renderRow(
              'bila1',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(1)}
                <span>Bila 1 (1–50)</span>
              </span>,
              1,
              50,
              'ex. 1'
            )}
            {renderRow(
              'bila2',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(2)}
                <span>Bila 2 (1–50)</span>
              </span>,
              1,
              50,
              'ex. 10'
            )}
            {renderRow(
              'bila3',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(3)}
                <span>Bila 3 (1–50)</span>
              </span>,
              1,
              50,
              'ex. 20'
            )}
            {renderRow(
              'bila4',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(4)}
                <span>Bila 4 (1–50)</span>
              </span>,
              1,
              50,
              'ex. 30'
            )}
            {renderRow(
              'bila5',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(5)}
                <span>Bila 5 (1–50)</span>
              </span>,
              1,
              50,
              'ex. 40'
            )}

            <div className="pt-2.5 border-t border-slate-200/80 dark:border-[#22304a] space-y-2.5">
              {renderRow(
                'euro1',
                <span className="inline-flex items-center gap-2">
                  {euroBadge('E1')}
                  <span>Euro 1 (1–12)</span>
                </span>,
                1,
                12,
                'ex. 1'
              )}
              {renderRow(
                'euro2',
                <span className="inline-flex items-center gap-2">
                  {euroBadge('E2')}
                  <span>Euro 2 (1–12)</span>
                </span>,
                1,
                12,
                'ex. 10'
              )}
              <div className="pt-2.5 border-t border-slate-200/80 dark:border-[#22304a]">
                {renderRow(
                  'euroP',
                  <span className="inline-flex items-center gap-2">
                    {euroBadge('+E')}
                    <span>Euro Pare (0–2)</span>
                  </span>,
                  0,
                  2,
                  '0–2'
                )}
              </div>
            </div>
          </section>

          </div>

          <div className="min-w-0 rounded-2xl border-2 border-violet-500/45 bg-violet-50/35 dark:border-violet-400/35 dark:bg-violet-950/15 p-2.5 sm:p-3 space-y-2.5">
            {renderGroupHeader(
              'Liniile de distanțe · L1, L2 & L3',
              sectionRuleCounts.l13,
              'text-violet-700 dark:text-violet-300',
              'bg-violet-500',
              'bg-violet-600'
            )}

            {/* Preseturi rapide */}
            <section className="min-w-0 rounded-2xl bg-slate-50/90 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3 py-2.5 sm:px-3.5 sm:py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Preseturi rapide
                </span>
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  1 tap activare
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    id: 'no-doubles',
                    label: 'Fără dublete cifre',
                    dotCls: 'bg-violet-500',
                    activeCls: 'bg-violet-600 text-white border-violet-600 shadow-xs',
                    key: 'l1' as AdvancedFilterRuleKey,
                    rule: { op: '>=' as FilterOperator, val: '1', scope: 'all' as FilterScope },
                    isActive:
                      draft.l1.val.trim() === '1' &&
                      draft.l1.op === '>=' &&
                      (draft.l1.scope === 'all' ||
                        getNormalizedLineMinCount('l1', draft.l1) >= 5),
                  },
                  {
                    id: 'l1-unique-4',
                    label: 'L1 U ≥ 4',
                    dotCls: 'bg-violet-500',
                    activeCls: 'bg-violet-600 text-white border-violet-600 shadow-xs',
                    key: 'l1Distinct' as AdvancedFilterRuleKey,
                    rule: { op: '>=' as FilterOperator, val: '4' },
                    isActive:
                      draft.l1Distinct.val.trim() === '4' && draft.l1Distinct.op === '>=',
                  },
                  {
                    id: 'no-consec',
                    label: 'Fără consecutive',
                    dotCls: 'bg-blue-500',
                    activeCls: 'bg-blue-600 text-white border-blue-600 shadow-xs',
                    key: 'l2' as AdvancedFilterRuleKey,
                    rule: { op: '>=' as FilterOperator, val: '2', scope: 'all' as FilterScope },
                    isActive:
                      draft.l2.val.trim() === '2' &&
                      draft.l2.op === '>=' &&
                      (draft.l2.scope === 'all' ||
                        getNormalizedLineMinCount('l2', draft.l2) >= 4),
                  },
                  {
                    id: 'tight-gaps',
                    label: 'Distanțe ≤ 15',
                    dotCls: 'bg-blue-500',
                    activeCls: 'bg-blue-600 text-white border-blue-600 shadow-xs',
                    key: 'l2' as AdvancedFilterRuleKey,
                    rule: { op: '<=' as FilterOperator, val: '15', scope: 'all' as FilterScope },
                    isActive:
                      draft.l2.val.trim() === '15' &&
                      draft.l2.op === '<=' &&
                      (draft.l2.scope === 'all' ||
                        getNormalizedLineMinCount('l2', draft.l2) >= 4),
                  },
                  {
                    id: 'span-25',
                    label: 'Anvergură Σ ≥ 25',
                    dotCls: 'bg-blue-500',
                    activeCls: 'bg-blue-600 text-white border-blue-600 shadow-xs',
                    key: 'l2Sum' as AdvancedFilterRuleKey,
                    rule: { op: '>=' as FilterOperator, val: '25' },
                    isActive:
                      draft.l2Sum.val.trim() === '25' && draft.l2Sum.op === '>=',
                  },
                  {
                    id: 'no-lipite',
                    label: '0 bile lipite',
                    dotCls: 'bg-emerald-500',
                    activeCls: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
                    key: 'consecutivePairs' as AdvancedFilterRuleKey,
                    rule: { op: '=' as FilterOperator, val: '0' },
                    isActive:
                      draft.consecutivePairs.val.trim() === '0' &&
                      draft.consecutivePairs.op === '=',
                  },
                  {
                    id: 'centered-5',
                    label: 'Centrate ±5',
                    dotCls: 'bg-sky-500',
                    activeCls: 'bg-sky-600 text-white border-sky-600 shadow-xs',
                    key: 'marginBalance' as AdvancedFilterRuleKey,
                    rule: { op: '<=' as FilterOperator, val: '5' },
                    isActive:
                      draft.marginBalance.val.trim() === '5' &&
                      draft.marginBalance.op === '<=',
                  },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (preset.isActive) {
                        updateRulePatch(preset.key, {
                          ...DEFAULT_ADVANCED_RULES[preset.key],
                          minCount: undefined,
                        });
                      } else {
                        updateRulePatch(preset.key, {
                          ...preset.rule,
                          minCount: undefined,
                        });
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                      preset.isActive
                        ? preset.activeCls
                        : 'bg-white dark:bg-[#0f172a] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#2a3b58] hover:border-violet-400 dark:hover:border-violet-500/70'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        preset.isActive ? 'bg-white/90' : preset.dotCls
                      }`}
                      aria-hidden="true"
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Mini-card helper: per-line grouped layout */}
            {(() => {
              const countLineKeys = (keys: AdvancedFilterRuleKey[]) =>
                keys.filter((k) => (draft[k]?.val ?? '').trim() !== '').length;
              const resetLineKeys = (keys: AdvancedFilterRuleKey[]) => {
                setDraft((prev) => {
                  const next = { ...prev };
                  for (const k of keys) {
                    next[k] = { ...DEFAULT_ADVANCED_RULES[k] };
                  }
                  return next;
                });
              };

              const l1Keys: AdvancedFilterRuleKey[] = ['l1', 'euroL1', 'l1Sum', 'l1Distinct', 'l1P', 'l1I'];
              const l2Keys: AdvancedFilterRuleKey[] = [
                'l2',
                'euroL2',
                'l2Sum',
                'l2Distinct',
                'l2Min',
                'l2Max',
                'consecutivePairs',
                'leftGap',
                'rightGap',
                'marginBalance',
              ];
              const l3Keys: AdvancedFilterRuleKey[] = ['l3', 'euroL3', 'l3Sum', 'l3Distinct'];

              const l1Count = countLineKeys(l1Keys);
              const l2Count = countLineKeys(l2Keys);
              const l3Count = countLineKeys(l3Keys);

              return (
                <>
                  {/* Card L1 (violet) */}
                  <section
                    ref={(el) => {
                      sectionRefs.current.l1 = el;
                    }}
                    className="min-w-0 rounded-2xl border border-violet-300/90 dark:border-violet-700/60 bg-white/90 dark:bg-[#101829]/95 px-3 py-3 sm:px-3.5 sm:py-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-violet-200/75 dark:border-violet-800/50">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-violet-100 text-violet-800 border border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-700">
                          L1
                        </span>
                        <span className="text-[13px] sm:text-sm font-bold text-violet-900 dark:text-violet-200 truncate">
                          Linia 1 · |c1−c2|
                        </span>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {l1Count > 0 && (
                          <>
                            <span className="font-mono-num text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-violet-600 text-white leading-none">
                              {l1Count}
                            </span>
                            <button
                              type="button"
                              onClick={() => resetLineKeys(l1Keys)}
                              className="text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {renderRow('l1', <span>Valori L1 (0–9)</span>, 0, 9, '0–9', true, 5)}
                      {renderRow(
                        'euroL1',
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/70">
                            Euro
                          </span>
                          <span>L1 Euro (0–9)</span>
                        </span>,
                        0,
                        9,
                        '0–9',
                        true,
                        2
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-dashed border-violet-200/80 dark:border-violet-800/50 space-y-2.5">
                      {renderRow('l1Sum', <span className="font-mono-num">Σ Suma L1 (0–45)</span>, 0, 45, 'ex. 19')}
                      {renderRow('l1Distinct', <span className="font-mono-num">U Unice L1 (1–5)</span>, 1, 5, '1–5')}
                      {renderRow(
                        'l1P',
                        <span className="inline-flex items-center gap-1.5 font-mono-num">
                          <span className="px-1.5 py-0.5 rounded-full text-[10.5px] font-bold bg-violet-100 text-violet-900 border border-violet-300 dark:bg-[#27293d] dark:text-violet-200 dark:border-violet-700 leading-none">
                            dP
                          </span>
                          <span>Distanțe L1 Pare (0–5)</span>
                        </span>,
                        0,
                        5,
                        'ex. 2'
                      )}
                      {renderRow(
                        'l1I',
                        <span className="inline-flex items-center gap-1.5 font-mono-num">
                          <span className="px-1.5 py-0.5 rounded-full text-[10.5px] font-bold bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300 dark:bg-[#351f3a] dark:text-fuchsia-200 dark:border-fuchsia-700 leading-none">
                            dI
                          </span>
                          <span>Distanțe L1 Impare (0–5)</span>
                        </span>,
                        0,
                        5,
                        'ex. 3'
                      )}
                    </div>
                  </section>

                  {/* Card L2 (blue/sky) */}
                  <section
                    ref={(el) => {
                      sectionRefs.current.l2 = el;
                    }}
                    className="min-w-0 rounded-2xl border border-blue-300/90 dark:border-blue-700/60 bg-white/90 dark:bg-[#101829]/95 px-3 py-3 sm:px-3.5 sm:py-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/75 dark:border-blue-800/50">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-700">
                          L2
                        </span>
                        <span className="text-[13px] sm:text-sm font-bold text-blue-900 dark:text-blue-200 truncate">
                          Linia 2 · Pași (Δ)
                        </span>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {l2Count > 0 && (
                          <>
                            <span className="font-mono-num text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white leading-none">
                              {l2Count}
                            </span>
                            <button
                              type="button"
                              onClick={() => resetLineKeys(l2Keys)}
                              className="text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {renderRow('l2', <span>Valori L2 (1–49)</span>, 1, 49, '1–49', true, 4)}
                      {renderRow(
                        'euroL2',
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/70">
                            Euro
                          </span>
                          <span>L2 Euro (e2−e1)</span>
                        </span>,
                        1,
                        11,
                        '1–11'
                      )}
                    </div>

                    {/* Sub-group 1: Steps between adjacent balls (L2) */}
                    <div className="rounded-xl border border-blue-200/80 dark:border-blue-800/55 bg-blue-50/45 dark:bg-[#12203b]/65 p-2.5 space-y-2.5">
                      <div className="pb-1.5 border-b border-blue-200/70 dark:border-blue-800/45">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">
                          Pași între bile (L2)
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          Distanțele dintre 2 bile vecine și varietatea lor
                        </span>
                      </div>
                      {renderRow('l2Min', <span>Pas min L2 (1–12)</span>, 1, 12, 'ex. 2')}
                      {renderRow('l2Max', <span>Gol max L2 (1–46)</span>, 1, 46, 'ex. 15')}
                      {renderRow(
                        'consecutivePairs',
                        <span className="block leading-tight">
                          <span>Bile lipite (L2=1)</span>
                          <span className="block text-[10.5px] font-normal text-slate-500 dark:text-slate-400">
                            perechi consecutive, ex. 24–25
                          </span>
                        </span>,
                        0,
                        4,
                        '0–4'
                      )}
                      {renderRow('l2Distinct', <span className="font-mono-num">U Unice L2 (1–4)</span>, 1, 4, '1–4')}
                    </div>

                    {/* Sub-group 2: 1–50 Ruler margins & span */}
                    <div className="rounded-xl border border-sky-200/85 dark:border-sky-800/55 bg-sky-50/45 dark:bg-[#0e2036]/70 p-2.5 space-y-2.5">
                      <div className="pb-1.5 border-b border-sky-200/70 dark:border-sky-800/45">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                          Rigla 1–50 · Margini &amp; Anvergură
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          Unde cad cele 5 bile între capetele 1 și 50
                        </span>
                      </div>
                      {renderRow('leftGap', <span className="font-mono-num">← Gol stânga (B1−1)</span>, 0, 45, 'ex. 5')}
                      {renderRow('l2Sum', <span className="font-mono-num">↔ Anvergură (ΣL2 · B5−B1)</span>, 4, 49, 'ex. 35')}
                      {renderRow('rightGap', <span className="font-mono-num">Gol dreapta → (50−B5)</span>, 0, 45, 'ex. 5')}
                      {renderRow('marginBalance', <span className="font-mono-num">Echilibru |st−dr|</span>, 0, 45, 'ex. 5')}
                    </div>
                  </section>

                  {/* Card L3 (orange) */}
                  <section
                    ref={(el) => {
                      sectionRefs.current.l3 = el;
                    }}
                    className="min-w-0 rounded-2xl border border-orange-300/90 dark:border-orange-700/60 bg-white/90 dark:bg-[#101829]/95 px-3 py-3 sm:px-3.5 sm:py-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-orange-200/75 dark:border-orange-800/50">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-700">
                          L3
                        </span>
                        <span className="text-[13px] sm:text-sm font-bold text-orange-900 dark:text-orange-200 truncate">
                          Linia 3 · Tranziții
                        </span>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {l3Count > 0 && (
                          <>
                            <span className="font-mono-num text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-orange-600 text-white leading-none">
                              {l3Count}
                            </span>
                            <button
                              type="button"
                              onClick={() => resetLineKeys(l3Keys)}
                              className="text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {renderRow('l3', <span>Valori L3 (0–9)</span>, 0, 9, '0–9', true, 4)}
                      {renderRow(
                        'euroL3',
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/70">
                            Euro
                          </span>
                          <span>L3 Euro (0–8)</span>
                        </span>,
                        0,
                        8,
                        '0–8'
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-dashed border-orange-200/80 dark:border-orange-800/50 space-y-2.5">
                      {renderRow('l3Sum', <span className="font-mono-num">Σ Suma L3 (0–36)</span>, 0, 36, 'ex. 12')}
                      {renderRow('l3Distinct', <span className="font-mono-num">U Unice L3 (1–4)</span>, 1, 4, '1–4')}
                    </div>
                  </section>
                </>
              );
            })()}
          </div>

          <div
            ref={(el) => {
              sectionRefs.current.l4 = el;
            }}
            className="min-w-0 rounded-2xl border-2 border-emerald-500/45 bg-emerald-50/35 dark:border-emerald-400/35 dark:bg-emerald-950/15 p-2.5 sm:p-3 space-y-2.5"
          >
            {renderGroupHeader(
              'Linia 4 · Cifre prezente (0–9)',
              sectionRuleCounts.l4,
              'text-emerald-700 dark:text-emerald-300',
              'bg-emerald-500',
              'bg-emerald-600'
            )}

            {/* Group 5: Linia 4 · Cifre 0–9 + Compact Per-Digit Repetition Filters */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Linia 4 · Cifre 0–9
              </span>
              {activeDigitNumbers.length > 0 && (
                <button
                  type="button"
                  onClick={resetAllDigitFilters}
                  className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Resetează cifre
                </button>
              )}
            </div>

            {renderRow('distinctDigits', 'Prezente (1–10)', 1, 10, 'ex. 6')}
            {renderRow(
              'distinctAbs',
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-teal-600 text-white font-mono-num text-[10px] font-bold leading-none">
                  VA
                </span>
                <span>VA 1–9 Prezente (1–9)</span>
              </span>,
              1,
              9,
              'ex. 5'
            )}
            {renderRow(
              'absRoot',
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-teal-600 text-white font-mono-num text-[10px] font-bold leading-none">
                  Σ
                </span>
                <span>Răd. Σ (1–9)</span>
              </span>,
              1,
              9,
              'ex. 8'
            )}

            <div className="space-y-2">
              <span className="block text-[13px] font-medium text-slate-500 dark:text-slate-400">
                Cifre 0–9 și repetări (apasă o cifră pentru a-i seta aparițiile):
              </span>
              <div className="grid grid-cols-10 gap-1 text-center">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                  const dKey = getDigitRuleKey(digit);
                  const rule = draft[dKey];
                  const valTrim = rule?.val.trim() ?? '';
                  const isSelected = valTrim !== '';
                  const isZeroRule =
                    isSelected && (rule.op === '=' || rule.op === '<=') && Number(valTrim) === 0;
                  const opSymbol =
                    rule?.op === '=' ? '=' : rule?.op === '<=' ? '≤' : '≥';
                  return (
                    <button
                      key={`filter-d4-${digit}`}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleDigitFilter(digit)}
                      title={
                        isSelected
                          ? `Cifra ${digit} (${opSymbol}${valTrim}) — clic pentru eliminare`
                          : `Filtrează extragerile după aparițiile cifrei ${digit}`
                      }
                      className={`rounded-lg py-1.5 font-mono-num select-none transition-colors cursor-pointer ${
                        isZeroRule
                          ? 'bg-red-600/15 border border-red-500/50 text-red-600 dark:text-red-400'
                          : isSelected
                          ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:bg-emerald-500/20 dark:border-emerald-500/60 dark:text-emerald-300'
                          : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-300 dark:bg-[#1a253a]/80 dark:border-[#26354f] dark:text-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[13px] leading-none font-bold">
                        {digit}
                      </div>
                      <div className="text-xs leading-tight mt-0.5 font-bold">
                        {isSelected ? `${opSymbol}${valTrim}` : '·'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeDigitNumbers.length > 0 && (
                <div className="pt-2 border-t border-slate-200/80 dark:border-[#22304a] space-y-2">
                  {activeDigitNumbers.map((digit) => {
                    const dKey = getDigitRuleKey(digit);
                    const rule = draft[dKey];
                    return (
                      <div
                        key={`digit-repeat-row-${digit}`}
                        className="grid grid-cols-[minmax(0,1fr)_3.75rem_4rem_2rem] items-center gap-1.5"
                      >
                        <div className="inline-flex items-center gap-2 min-w-0 text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                          <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700">
                            C{digit}
                          </span>
                          <span className="truncate">Cifra {digit} (0–10)</span>
                        </div>

                        <div className="relative w-full min-w-0">
                          <select
                            aria-label={`Operator Cifra ${digit}`}
                            value={rule.op}
                            onChange={(e) => updateRule(dKey, 'op', e.target.value)}
                            className="w-full min-w-0 min-h-[38px] appearance-none rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-2 pr-6 text-[13px] font-mono-num font-semibold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
                          >
                            <option value=">=">&gt;=</option>
                            <option value="<=">&lt;=</option>
                            <option value="=">=</option>
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                          />
                        </div>

                        <input
                          type="number"
                          min={0}
                          max={10}
                          placeholder="0–10"
                          aria-label={`Repetări Cifra ${digit}`}
                          value={rule.val}
                          onChange={(e) => updateRule(dKey, 'val', e.target.value)}
                          className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center text-[13px] font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        />

                        <button
                          type="button"
                          onClick={() => updateRule(dKey, 'val', '')}
                          aria-label={`Elimină filtru Cifra ${digit}`}
                          title={`Elimină filtrul pentru cifra ${digit}`}
                          className="min-h-[38px] rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
        {(() => {
          const canResetAdvanced =
            !areAdvancedRulesEqual(draft, DEFAULT_ADVANCED_RULES) ||
            !areAdvancedRulesEqual(initialRules, DEFAULT_ADVANCED_RULES);
          return (
            <button
              type="button"
              disabled={!canResetAdvanced}
              onClick={() => {
                setDraft(DEFAULT_ADVANCED_RULES);
                onApply(DEFAULT_ADVANCED_RULES);
                onClose();
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Reset</span>
            </button>
          );
        })()}
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            title={`Aplică filtrele (${liveMatchCount.toLocaleString('ro-RO')} ${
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
