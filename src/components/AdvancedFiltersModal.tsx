import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
  FilterOperator,
  FilterScope,
} from '../types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  matchesAdvancedRules,
  matchesSearchNumbers,
  parseContainsDigits,
  parsePoolNumbers,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';

interface AdvancedFiltersModalProps {
  isOpen: boolean;
  initialRules: AdvancedFilterRules;
  allDraws: Draw[];
  selectedYear: string;
  searchNumber: string;
  searchMatchMode?: SearchMatchMode;
  onClose: () => void;
  onApply: (rules: AdvancedFilterRules) => void;
}

export const AdvancedFiltersModal: React.FC<AdvancedFiltersModalProps> = ({
  isOpen,
  initialRules,
  allDraws,
  selectedYear,
  searchNumber,
  searchMatchMode = 'all',
  onClose,
  onApply,
}) => {
  const [draft, setDraft] = useState<AdvancedFilterRules>(initialRules);

  useEffect(() => {
    if (isOpen) {
      setDraft(initialRules);
    }
  }, [isOpen, initialRules]);

  const baseScopeDraws = useMemo(() => {
    const searchNums = parsePoolNumbers(searchNumber);
    return allDraws.filter((draw) => {
      const matchYear =
        selectedYear === 'all' || String(draw.year) === selectedYear;
      const matchNum = matchesSearchNumbers(draw, searchNums, searchMatchMode);
      return matchYear && matchNum;
    });
  }, [allDraws, selectedYear, searchNumber, searchMatchMode]);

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
      },
    }));
  };

  const selectedDigits = parseContainsDigits(draft.containsDigit?.val ?? '');

  const toggleDigitFilter = (digit: number) => {
    const next = selectedDigits.includes(digit)
      ? selectedDigits.filter((d) => d !== digit)
      : [...selectedDigits, digit].sort((a, b) => a - b);
    updateRule('containsDigit', 'val', next.join(', '));
  };

  const renderRow = (
    key: AdvancedFilterRuleKey,
    label: React.ReactNode,
    min: number,
    max: number,
    placeholder: string,
    hasScope = false
  ) => {
    const rule = draft[key] ?? DEFAULT_ADVANCED_RULES[key];
    const scope: FilterScope = rule.scope === 'all' ? 'all' : 'any';

    return (
      <div
        key={key}
        className="grid grid-cols-[1fr_4rem_4.5rem] items-center gap-2"
      >
        <div className="space-y-1 min-w-0">
          <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
            {label}
          </div>
          {hasScope && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-[#0b1220] border border-slate-200 dark:border-[#2a3b58]">
              <button
                type="button"
                onClick={() => updateRule(key, 'scope', 'any')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  scope === 'any'
                    ? 'bg-white dark:bg-[#1e2d47] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Măcar 1
              </button>
              <button
                type="button"
                onClick={() => updateRule(key, 'scope', 'all')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  scope === 'all'
                    ? 'bg-white dark:bg-[#1e2d47] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Toate
              </button>
            </div>
          )}
        </div>

        <select
          aria-label={`Operator ${key}`}
          value={rule.op}
          onChange={(e) => updateRule(key, 'op', e.target.value)}
          className="min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-xs font-mono-num font-semibold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <option value=">=">&gt;=</option>
          <option value="<=">&lt;=</option>
          <option value="=">=</option>
        </select>

        <input
          type="number"
          min={min}
          max={max}
          placeholder={placeholder}
          value={rule.val}
          onChange={(e) => updateRule(key, 'val', e.target.value)}
          className="min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        />
      </div>
    );
  };

  const mainBallBadge = (num: number) => (
    <span className="w-5 h-5 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[10px] font-bold bg-slate-200 text-slate-800 border border-slate-300 dark:bg-[#1e2d47] dark:text-slate-200 dark:border-[#324668]">
      B{num}
    </span>
  );

  const euroBadge = (text: string) => (
    <span className="w-5 h-5 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[10px] font-bold bg-emerald-600 text-white">
      {text}
    </span>
  );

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
              Filtre Avansate Extrageri
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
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

        {/* Body — 6 cleanly separated DrawCard-aligned groups */}
        <div className="flex-1 p-3.5 sm:p-5 overflow-y-auto space-y-3">
          {/* Group 1a: Paritate (P · I) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Paritate
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                P · I
              </span>
            </div>
            {renderRow('p', 'P (Pare, 0–5)', 0, 5, 'ex: 3')}
            {renderRow('i', 'I (Impare, 0–5)', 0, 5, 'ex: 2')}
          </section>

          {/* Group 1b: Jumătăți (1–25 / 26–50) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Jumătăți
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                1–25 / 26–50
              </span>
            </div>
            {renderRow('low', '1–25 (Mici, 0–5)', 0, 5, 'ex: 3')}
            {renderRow('high', '26–50 (Mari, 0–5)', 0, 5, 'ex: 2')}
          </section>

          {/* Group 2: Culori & Clase cifre 2D (DrawCard row 2) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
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

            {renderRow('culori', 'Culori (1–4)', 1, 4, 'ex: 3')}
            {renderRow(
              'pp',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-600 inline-block shrink-0" />
                <span>PP (Par · Par)</span>
              </span>,
              0,
              5,
              'ex: 2'
            )}
            {renderRow(
              'pi',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600 inline-block shrink-0" />
                <span>PI (Par · Impar)</span>
              </span>,
              0,
              5,
              'ex: 2'
            )}
            {renderRow(
              'ip',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-purple-600 inline-block shrink-0" />
                <span>IP (Impar · Par)</span>
              </span>,
              0,
              5,
              'ex: 1'
            )}
            {renderRow(
              'ii',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-red-600 inline-block shrink-0" />
                <span>II (Impar · Impar)</span>
              </span>,
              0,
              5,
              'ex: 1'
            )}
          </section>

          {/* Group 3: Poziția bilelor (Principale 1–50 & Euro 1–12) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Poziția bilelor
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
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
              'ex: 1'
            )}
            {renderRow(
              'bila2',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(2)}
                <span>Bila 2 (1–50)</span>
              </span>,
              1,
              50,
              'ex: 10'
            )}
            {renderRow(
              'bila3',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(3)}
                <span>Bila 3 (1–50)</span>
              </span>,
              1,
              50,
              'ex: 20'
            )}
            {renderRow(
              'bila4',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(4)}
                <span>Bila 4 (1–50)</span>
              </span>,
              1,
              50,
              'ex: 30'
            )}
            {renderRow(
              'bila5',
              <span className="inline-flex items-center gap-2">
                {mainBallBadge(5)}
                <span>Bila 5 (1–50)</span>
              </span>,
              1,
              50,
              'ex: 40'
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
                'ex: 1'
              )}
              {renderRow(
                'euro2',
                <span className="inline-flex items-center gap-2">
                  {euroBadge('E2')}
                  <span>Euro 2 (1–12)</span>
                </span>,
                1,
                12,
                'ex: 10'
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

          {/* Group 4: Liniile de distanțe (Linia 1–3) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Liniile de distanțe (L1–L3)
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                |c1−c2| · Δ · Tranziții
              </span>
            </div>

            {renderRow(
              'l1',
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-800">
                  L1
                </span>
                <span>Linia 1 (|c1 − c2|)</span>
              </span>,
              0,
              9,
              '0–9',
              true
            )}

            {renderRow(
              'l2',
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-800">
                  L2
                </span>
                <span>Linia 2 (Alăturate)</span>
              </span>,
              1,
              49,
              '1–49',
              true
            )}

            {renderRow(
              'l3',
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-800">
                  L3
                </span>
                <span>Linia 3 (Tranziții)</span>
              </span>,
              0,
              9,
              '0–9',
              true
            )}
          </section>

          {/* Group 5: Linia 4 · Cifre 0–9 + Interactive 0–9 Grid */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Linia 4 · Cifre 0–9
              </span>
              {selectedDigits.length > 0 && (
                <button
                  type="button"
                  onClick={() => updateRule('containsDigit', 'val', '')}
                  className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  Resetează cifre
                </button>
              )}
            </div>

            {renderRow('distinctDigits', 'Prezente (1–10)', 1, 10, 'ex: 6')}

            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Cifre obligatorii în extragere (apasă pentru selecție):
              </span>
              <div className="grid grid-cols-10 gap-1 text-center">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                  const isSelected = selectedDigits.includes(digit);
                  return (
                    <button
                      key={`filter-d4-${digit}`}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleDigitFilter(digit)}
                      title={
                        isSelected
                          ? `Cifra ${digit} selectată (click pentru eliminare)`
                          : `Filtrează extragerile care conțin cifra ${digit}`
                      }
                      className={`rounded-lg py-1.5 font-mono-num select-none transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:bg-emerald-500/20 dark:border-emerald-500/60 dark:text-emerald-300'
                          : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-300 dark:bg-[#1a253a]/80 dark:border-[#26354f] dark:text-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] leading-none font-bold">
                        {digit}
                      </div>
                      <div className="text-[10px] leading-tight mt-0.5 font-bold">
                        {isSelected ? '✓' : '·'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_ADVANCED_RULES);
              onApply(DEFAULT_ADVANCED_RULES);
              onClose();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] transition-colors cursor-pointer"
          >
            Curăță
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            Aplică ({liveMatchCount})
          </button>
        </div>
      </div>
    </div>
  );
};
