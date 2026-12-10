import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  Search,
  X,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Check,
} from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
  SavedNumberListPreset,
} from '../types/eurojackpot';
import {
  analyzeNumber,
  areNumberListsEqual,
  formatAdvancedRuleLabel,
  formatEuroSearchMatchModeLabel,
  formatPresetDefaultName,
  formatSearchMatchModeLabel,
  getActiveRuleEntries,
  PARITY_META,
  parseEuroNumbers,
  parsePoolNumbers,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface ExtrageriTabProps {
  allDraws: Draw[];
  filteredDraws: Draw[];
  availableYears: number[];
  selectedYear: string;
  searchNumber: string;
  searchMatchMode: SearchMatchMode;
  searchEuro: string;
  euroMatchMode: EuroSearchMatchMode;
  advancedRules: AdvancedFilterRules;
  savedNumberPresets: SavedNumberListPreset[];
  isLoading: boolean;
  onYearChange: (year: string) => void;
  onNumberChange: (numStr: string) => void;
  onSearchMatchModeChange: (mode: SearchMatchMode) => void;
  onEuroChange: (euroStr: string) => void;
  onEuroMatchModeChange: (mode: EuroSearchMatchMode) => void;
  onSaveNumberPreset: (name: string) => void;
  onLoadNumberPreset: (preset: SavedNumberListPreset) => void;
  onDeleteNumberPreset: (id: string) => void;
  onRenameNumberPreset: (id: string, name: string) => void;
  onOpenAdvancedModal: () => void;
  onRemoveAdvancedRule: (key: AdvancedFilterRuleKey) => void;
  onResetFilters: () => void;
}

const PAGE_SIZE = 60;

export const ExtrageriTab: React.FC<ExtrageriTabProps> = ({
  allDraws,
  filteredDraws,
  availableYears,
  selectedYear,
  searchNumber,
  searchMatchMode,
  searchEuro,
  euroMatchMode,
  advancedRules,
  savedNumberPresets,
  isLoading,
  onYearChange,
  onNumberChange,
  onSearchMatchModeChange,
  onEuroChange,
  onEuroMatchModeChange,
  onSaveNumberPreset,
  onLoadNumberPreset,
  onDeleteNumberPreset,
  onRenameNumberPreset,
  onOpenAdvancedModal,
  onRemoveAdvancedRule,
  onResetFilters,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(true);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [showSavedNumbers, setShowSavedNumbers] = useState(false);
  const [showNumberPicker, setShowNumberPicker] = useState(false);
  const [showEuroPicker, setShowEuroPicker] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedYear, searchNumber, searchMatchMode, searchEuro, euroMatchMode, advancedRules, filteredDraws.length]);

  const activeEntries = getActiveRuleEntries(advancedRules);
  const activeAdvCount = activeEntries.length;
  const searchedNums = parsePoolNumbers(searchNumber);
  const searchedEuros = parseEuroNumbers(searchEuro);

  const toggleMainBall = (num: number) => {
    const next = searchedNums.includes(num)
      ? searchedNums.filter((n) => n !== num)
      : [...searchedNums, num].sort((a, b) => a - b);
    onNumberChange(next.join(', '));
  };

  const toggleEuroBall = (num: number) => {
    const next = searchedEuros.includes(num)
      ? searchedEuros.filter((n) => n !== num)
      : [...searchedEuros, num].sort((a, b) => a - b);
    onEuroChange(next.join(', '));
  };

  const flashPresetFeedback = (msg: string) => {
    setPresetFeedback(msg);
    setTimeout(() => setPresetFeedback(''), 2000);
  };

  const handleSaveCurrentNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchedNums.length === 0 && searchedEuros.length === 0) return;
    onSaveNumberPreset(presetNameInput);
    setPresetNameInput('');
    flashPresetFeedback('Listă salvată');
  };

  const handleCommitRename = (id: string) => {
    onRenameNumberPreset(id, editingPresetName);
    setEditingPresetId(null);
    setEditingPresetName('');
  };

  const defaultPresetNameHint = formatPresetDefaultName();

  const matchModeOptions: Array<{ id: SearchMatchMode; label: string }> =
    searchedNums.length >= 5
      ? [
          { id: 'min5', label: '≥5' },
          { id: 'min4', label: '≥4' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : searchedNums.length === 4
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : searchedNums.length === 3
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const euroMatchModeOptions: Array<{ id: EuroSearchMatchMode; label: string }> =
    searchedEuros.length >= 3
      ? [
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const newest = allDraws[0]?.date;
  const oldest = allDraws[allDraws.length - 1]?.date;
  const visibleDraws = filteredDraws.slice(0, visibleCount);
  const hasMore = visibleCount < filteredDraws.length;
  const hasAnyFilterActive =
    selectedYear !== 'all' ||
    searchNumber.trim() !== '' ||
    searchEuro.trim() !== '' ||
    activeAdvCount > 0;
  const showConfirmReset = confirmResetOpen && hasAnyFilterActive;

  const collapsedActiveParts: string[] = [];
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
  if (selectedYear !== 'all') {
    collapsedActiveParts.push(`An ${selectedYear}`);
  }
  if (activeAdvCount > 0) {
    collapsedActiveParts.push(
      activeAdvCount === 1 ? '1 filtru' : `${activeAdvCount} filtre`
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar: Header + Reset + Collapse | Zone 1: Numere & Liste | Zone 2: An & Filtre */}
      <div
        className={`rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] shadow-xs ${
          isToolbarCollapsed ? 'px-4 py-2.5 space-y-1' : 'p-4 space-y-3'
        }`}
      >
        {/* Top Summary + Global Reset + Quick Collapse */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono-num whitespace-nowrap">
            Afișate: {filteredDraws.length} din {allDraws.length}
          </span>

          <div className="sm:order-3 flex items-center gap-1.5 shrink-0">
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
              className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                hasAnyFilterActive
                  ? 'border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setIsToolbarCollapsed((v) => !v)}
              aria-expanded={!isToolbarCollapsed}
              aria-label={isToolbarCollapsed ? 'Extinde panoul de filtre' : 'Pliază panoul de filtre'}
              title={isToolbarCollapsed ? 'Extinde panoul' : 'Pliază panoul'}
              className="min-h-[34px] min-w-[34px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {isToolbarCollapsed ? (
                <ChevronDown className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 shrink-0" />
              )}
            </button>
          </div>

          {!isToolbarCollapsed && newest && oldest && (
            <span className="w-full sm:w-auto sm:order-2 sm:mr-auto font-mono-num text-slate-500 dark:text-slate-400">
              <span
                className="text-slate-300 dark:text-slate-600 hidden sm:inline mr-2.5"
                aria-hidden="true"
              >
                ·
              </span>
              Interval: {newest} → {oldest}
            </span>
          )}
        </div>

        {showConfirmReset && (
          <div
            role="alertdialog"
            aria-label="Confirmare resetare filtre"
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/25 text-xs"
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
            className="w-full text-left text-[11px] font-mono-num text-sky-700 dark:text-sky-400 hover:underline truncate cursor-pointer"
          >
            Activ: {collapsedActiveParts.join(' · ')}
          </button>
        )}

        {/* Two cleanly separated functional zones: 1. Filtre | 2. Numere & Liste */}
        {!isToolbarCollapsed && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.25fr] gap-3 lg:gap-5 items-start pt-3 border-t border-slate-100 dark:border-[#22304a]">
            {/* Zone 1: Filtre (An + Filtre avansate + chip-uri active) */}
            <div className="space-y-2.5 min-w-0">
              <div className="flex items-center gap-2.5">
                <select
                  aria-label="Filtrează după an"
                  value={selectedYear}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="flex-1 lg:flex-none min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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
                  className={`flex-1 lg:flex-none min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeAdvCount > 0
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                      : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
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
                      className="min-h-[30px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-xs font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{formatAdvancedRuleLabel(key, advancedRules[key])}</span>
                      <X className="w-3 h-3 opacity-75" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Zone 2: Liste numere salvate + Caută nr. + Testare */}
            <div className="space-y-2.5 min-w-0 pt-3 border-t border-slate-100 dark:border-[#22304a] lg:pt-0 lg:border-t-0 lg:border-l lg:border-slate-100 lg:dark:border-[#22304a] lg:pl-5">
              {/* Saved Number Lists Header (always accessible, expands Implicit + list below Caută nr.) */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowSavedNumbers((v) => !v)}
                  aria-expanded={showSavedNumbers}
                  className="min-h-[34px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Liste numere salvate{' '}
                    <span className="font-mono-num text-slate-500 dark:text-slate-400">
                      ({savedNumberPresets.length})
                    </span>
                  </span>
                  {showSavedNumbers ? (
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>

                <div className="flex items-center gap-2">
                  {presetFeedback && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate max-w-[140px]">
                      {presetFeedback}
                    </span>
                  )}
                  {!showSavedNumbers && (searchedNums.length > 0 || searchedEuros.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setShowSavedNumbers(true)}
                      className="min-h-[30px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Salvează lista
                    </button>
                  )}
                </div>
              </div>

              {/* Expanded Saved Number Lists (Caută nr. + Caută Euro + Testare + Implicit + Salvează) */}
              {showSavedNumbers && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                      <Search
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        inputMode="text"
                        aria-label="Caută unul sau mai multe numere principale separate prin virgulă"
                        placeholder="Caută nr. 1–50 (ex: 7, 23)"
                        value={searchNumber}
                        onChange={(e) => onNumberChange(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-xs sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                      />
                      {searchNumber.trim() !== '' && (
                        <button
                          type="button"
                          onClick={() => onNumberChange('')}
                          aria-label="Șterge numerele căutate"
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNumberPicker((v) => !v)}
                      aria-expanded={showNumberPicker}
                      title={showNumberPicker ? 'Ascunde panoul 1–50' : 'Alege numere din panoul 1–50'}
                      className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        showNumberPicker || searchedNums.length > 0
                          ? 'border-sky-500/50 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-500/50'
                          : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
                      }`}
                    >
                      <span className="font-mono-num">1–50</span>
                      {showNumberPicker ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  </div>

                  {showNumberPicker && (
                    <div className="grid grid-cols-5 min-[380px]:grid-cols-10 gap-1 pt-0.5">
                      {Array.from({ length: 50 }, (_, idx) => idx + 1).map((num) => {
                        const active = searchedNums.includes(num);
                        const { category } = analyzeNumber(num);
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => toggleMainBall(num)}
                            aria-pressed={active}
                            title={`Numărul ${num} (${category})`}
                            className={`h-8 rounded-lg font-mono-num text-[11px] font-bold transition-all cursor-pointer ${
                              active
                                ? `${PARITY_META[category].bgClass} ring-2 ring-amber-400`
                                : 'bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#253553]'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {searchedNums.length >= 2 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        Testare{' '}
                        <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                          {searchedNums.length}
                        </strong>{' '}
                        numere (indiferent de ordine):
                      </span>
                      <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f]">
                        {matchModeOptions.map((opt) => {
                          const isActive =
                            searchMatchMode === opt.id ||
                            (searchedNums.length === 5 &&
                              searchMatchMode === 'all' &&
                              opt.id === 'min5');
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onSearchMatchModeChange(opt.id)}
                              className={`min-h-[30px] px-2.5 rounded-lg text-xs font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isActive
                                  ? 'bg-white dark:bg-[#131c2e] text-blue-600 dark:text-sky-400 shadow-xs'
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

                  {/* Euro 1-12 search input + quick ball grid toggle */}
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-4 h-4 text-[11px] font-mono-num font-bold text-amber-600 dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center pointer-events-none"
                      >
                        E
                      </span>
                      <input
                        type="text"
                        inputMode="text"
                        aria-label="Caută unul sau mai multe numere Euro 1–12 separate prin virgulă"
                        placeholder="Caută Euro 1–12 (ex: 3, 7)"
                        value={searchEuro}
                        onChange={(e) => onEuroChange(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-8 pr-8 text-xs sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                      />
                      {searchEuro.trim() !== '' && (
                        <button
                          type="button"
                          onClick={() => onEuroChange('')}
                          aria-label="Șterge numerele Euro căutate"
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEuroPicker((v) => !v)}
                      aria-expanded={showEuroPicker}
                      title={showEuroPicker ? 'Ascunde panoul Euro 1–12' : 'Alege numere Euro din panoul 1–12'}
                      className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        showEuroPicker || searchedEuros.length > 0
                          ? 'border-sky-500/50 bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-500/50'
                          : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
                      }`}
                    >
                      <span className="font-mono-num">1–12</span>
                      {showEuroPicker ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  </div>

                  {showEuroPicker && (
                    <div className="grid grid-cols-6 gap-1.5 pt-0.5">
                      {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => {
                        const active = searchedEuros.includes(num);
                        const { category } = analyzeNumber(num);
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => toggleEuroBall(num)}
                            aria-pressed={active}
                            title={`Euro ${num} (${category})`}
                            className={`h-8 rounded-lg font-mono-num text-xs font-bold transition-all cursor-pointer ${
                              active
                                ? `${PARITY_META[category].bgClass} ring-2 ring-amber-400`
                                : 'bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#253553]'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {searchedEuros.length >= 2 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        Testare{' '}
                        <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                          {searchedEuros.length}
                        </strong>{' '}
                        Euro (indiferent de ordine):
                      </span>
                      <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f]">
                        {euroMatchModeOptions.map((opt) => {
                          const isActive =
                            euroMatchMode === opt.id ||
                            (searchedEuros.length === 2 &&
                              euroMatchMode === 'min2' &&
                              opt.id === 'all');
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onEuroMatchModeChange(opt.id)}
                              className={`min-h-[30px] px-2.5 rounded-lg text-xs font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isActive
                                  ? 'bg-white dark:bg-[#131c2e] text-blue-600 dark:text-sky-400 shadow-xs'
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

                  <form onSubmit={handleSaveCurrentNumbers} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={presetNameInput}
                      onChange={(e) => setPresetNameInput(e.target.value)}
                      aria-label="Nume listă numere"
                      placeholder={`Implicit: ${defaultPresetNameHint}`}
                      className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    />
                    <button
                      type="submit"
                      disabled={searchedNums.length === 0 && searchedEuros.length === 0}
                      title={
                        searchedNums.length === 0 && searchedEuros.length === 0
                          ? 'Introdu cel puțin 1 număr principal sau Euro în casetă'
                          : 'Salvează numerele selectate într-o listă reutilizabilă'
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>Salvează</span>
                    </button>
                  </form>

                  {savedNumberPresets.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Nu ai liste salvate încă. Introdu numere în casete și apasă Salvează.
                    </p>
                  ) : (
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-[#22304a] border-t border-slate-100 dark:border-[#22304a]">
                        {savedNumberPresets.map((preset) => {
                          const effectiveMode =
                            searchedNums.length === 5 && searchMatchMode === 'all'
                              ? 'min5'
                              : searchMatchMode;
                          const presetMode =
                            preset.numbers.length === 5 && preset.matchMode === 'all'
                              ? 'min5'
                              : preset.matchMode;
                          const effectiveEuroMode: EuroSearchMatchMode =
                            searchedEuros.length === 2 && euroMatchMode === 'min2'
                              ? 'all'
                              : searchedEuros.length >= 3 && euroMatchMode === 'all'
                              ? 'min2'
                              : euroMatchMode;
                          const presetEuros = preset.euroNumbers ?? [];
                          const rawPresetEuroMode = preset.euroMatchMode ?? 'all';
                          const presetEuroMode: EuroSearchMatchMode =
                            presetEuros.length === 2 && rawPresetEuroMode === 'min2'
                              ? 'all'
                              : presetEuros.length >= 3 && rawPresetEuroMode === 'all'
                              ? 'min2'
                              : rawPresetEuroMode;
                          const isCurrent = areNumberListsEqual(
                            searchedNums,
                            effectiveMode,
                            preset.numbers,
                            presetMode,
                            searchedEuros,
                            effectiveEuroMode,
                            presetEuros,
                            presetEuroMode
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
                                    className="min-w-0 flex-1 min-h-[34px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-sky-500 px-2 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleCommitRename(preset.id)}
                                    aria-label="Confirmă redenumirea"
                                    className="min-h-[34px] min-w-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPresetId(null)}
                                    aria-label="Anulează redenumirea"
                                    className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-100 dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onLoadNumberPreset(preset);
                                      flashPresetFeedback(`Încărcat: ${preset.name}`);
                                    }}
                                    title="Apasă pentru a reutiliza această listă de numere"
                                    className="flex-1 min-w-0 text-left py-0.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1b273d]/60 px-1.5 -mx-1.5 transition-colors cursor-pointer"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span
                                        className={`text-xs font-semibold truncate ${
                                          isCurrent
                                            ? 'text-blue-600 dark:text-sky-400'
                                            : 'text-slate-800 dark:text-slate-100'
                                        }`}
                                      >
                                        {preset.name}
                                      </span>
                                      {isCurrent && (
                                        <span className="text-[10px] font-bold text-blue-600 dark:text-sky-400 shrink-0">
                                          · Activ
                                        </span>
                                      )}
                                    </div>
                                    <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                      {[
                                        preset.numbers.length > 0
                                          ? `${preset.numbers.length} nr. (${preset.numbers.join(', ')})${
                                              preset.numbers.length >= 2
                                                ? ` · ${formatSearchMatchModeLabel(preset.matchMode)}`
                                                : ''
                                            }`
                                          : '',
                                        presetEuros.length > 0
                                          ? `Euro ${presetEuros.length} (${presetEuros.join(', ')})${
                                              presetEuros.length >= 2
                                                ? ` · ${formatEuroSearchMatchModeLabel(presetEuroMode)}`
                                                : ''
                                            }`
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
                                      className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1b273d] inline-flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteNumberPreset(preset.id)}
                                      aria-label={`Șterge ${preset.name}`}
                                      title="Șterge lista"
                                      className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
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
            </div>
          </div>
        )}
      </div>

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] animate-pulse p-4"
            />
          ))}
        </div>
      ) : filteredDraws.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] p-8 text-center space-y-3">
          <p className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
            Nicio extragere nu corespunde filtrelor curente
          </p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Modifică anul selectat, numărul căutat sau condițiile din filtrele avansate pentru a vedea rezultate.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            Resetează filtrele
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleDraws.map((draw) => (
              <DrawCard
                key={draw.date}
                draw={draw}
                highlightedNumbers={searchedNums}
                highlightedEuroNumbers={searchedEuros}
                onSelectNumber={toggleMainBall}
                onSelectEuroNumber={toggleEuroBall}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-[#26354f] text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1b273d] transition-colors cursor-pointer"
              >
                Încarcă încă {Math.min(PAGE_SIZE, filteredDraws.length - visibleCount)} extrageri
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredDraws.length)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Afișează toate ({filteredDraws.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
