import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, RotateCcw, Search, X } from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
} from '../types/eurojackpot';
import {
  formatAdvancedRuleLabel,
  getActiveRuleEntries,
  parsePoolNumbers,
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
  advancedRules: AdvancedFilterRules;
  isLoading: boolean;
  onYearChange: (year: string) => void;
  onNumberChange: (numStr: string) => void;
  onSearchMatchModeChange: (mode: SearchMatchMode) => void;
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
  advancedRules,
  isLoading,
  onYearChange,
  onNumberChange,
  onSearchMatchModeChange,
  onOpenAdvancedModal,
  onRemoveAdvancedRule,
  onResetFilters,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedYear, searchNumber, advancedRules, filteredDraws.length]);

  const activeEntries = getActiveRuleEntries(advancedRules);
  const activeAdvCount = activeEntries.length;
  const searchedNums = parsePoolNumbers(searchNumber);

  const newest = allDraws[0]?.date;
  const oldest = allDraws[allDraws.length - 1]?.date;
  const visibleDraws = filteredDraws.slice(0, visibleCount);
  const hasMore = visibleCount < filteredDraws.length;

  return (
    <div className="space-y-4">
      {/* Compact Toolbar + Summary Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-medium text-slate-600 dark:text-slate-300">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono-num">
              Afișate: {filteredDraws.length} din {allDraws.length}
            </span>
            {newest && oldest && (
              <>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-num text-slate-500 dark:text-slate-400">
                  Interval: {newest} → {oldest}
                </span>
              </>
            )}
            {activeAdvCount > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-sky-600 dark:text-sky-400 font-semibold">
                  {activeAdvCount} {activeAdvCount === 1 ? 'filtru avansat' : 'filtre avansate'}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filtrează după an"
            value={selectedYear}
            onChange={(e) => onYearChange(e.target.value)}
            className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <option value="all">Toți anii</option>
            {availableYears.map((yr) => (
              <option key={yr} value={String(yr)}>
                {yr}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              inputMode="text"
              aria-label="Caută unul sau mai multe numere separate prin virgulă"
              placeholder="Caută nr. (ex: 7, 23)"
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
            onClick={onOpenAdvancedModal}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeAdvCount > 0
                ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{activeAdvCount > 0 ? `Filtre (${activeAdvCount})` : 'Filtre'}</span>
          </button>

          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {searchedNums.length >= 2 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#22304a] text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              Testare{' '}
              <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                {searchedNums.length}
              </strong>{' '}
              numere (indiferent de ordine):
            </span>
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f]">
              {(
                [
                  ...(searchedNums.length <= 5
                    ? [{ id: 'all' as SearchMatchMode, label: 'Toate' }]
                    : []),
                  ...(searchedNums.length >= 3
                    ? [{ id: 'min3' as SearchMatchMode, label: '≥3' }]
                    : []),
                  { id: 'min2' as SearchMatchMode, label: '≥2' },
                  { id: 'any' as SearchMatchMode, label: '≥1' },
                ] as Array<{ id: SearchMatchMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSearchMatchModeChange(opt.id)}
                  className={`min-h-[30px] px-2.5 rounded-lg text-xs font-mono-num font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    searchMatchMode === opt.id
                      ? 'bg-white dark:bg-[#131c2e] text-blue-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeAdvCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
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
                onSelectNumber={(num) => {
                  const next = searchedNums.includes(num)
                    ? searchedNums.filter((n) => n !== num)
                    : [...searchedNums, num].sort((a, b) => a - b);
                  onNumberChange(next.join(', '));
                }}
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
