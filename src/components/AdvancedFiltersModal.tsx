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
} from '../utils/eurojackpotMath';

interface AdvancedFiltersModalProps {
  isOpen: boolean;
  initialRules: AdvancedFilterRules;
  allDraws: Draw[];
  selectedYear: string;
  searchNumber: string;
  onClose: () => void;
  onApply: (rules: AdvancedFilterRules) => void;
}

export const AdvancedFiltersModal: React.FC<AdvancedFiltersModalProps> = ({
  isOpen,
  initialRules,
  allDraws,
  selectedYear,
  searchNumber,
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
    const parsedNum = parseInt(searchNumber, 10);
    return allDraws.filter((draw) => {
      const matchYear =
        selectedYear === 'all' || String(draw.year) === selectedYear;
      const matchNum =
        Number.isNaN(parsedNum) || draw.mainNumbers.includes(parsedNum);
      return matchYear && matchNum;
    });
  }, [allDraws, selectedYear, searchNumber]);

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

  const applyPreset = (
    preset: 'balanced' | 'colors4' | 'compact' | 'euroBalanced'
  ) => {
    if (preset === 'balanced') {
      setDraft({
        ...DEFAULT_ADVANCED_RULES,
        culori: { op: '>=', val: '3' },
        p: { op: '>=', val: '2' },
        i: { op: '>=', val: '2' },
        low: { op: '>=', val: '2' },
        high: { op: '>=', val: '2' },
      });
      return;
    }
    if (preset === 'colors4') {
      setDraft({
        ...DEFAULT_ADVANCED_RULES,
        culori: { op: '=', val: '4' },
      });
      return;
    }
    if (preset === 'compact') {
      setDraft({
        ...DEFAULT_ADVANCED_RULES,
        l2: { op: '<=', val: '15', scope: 'all' },
        l3: { op: '<=', val: '6', scope: 'all' },
      });
      return;
    }
    setDraft({
      ...DEFAULT_ADVANCED_RULES,
      euroP: { op: '=', val: '1' },
    });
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
        className="grid grid-cols-[1fr_4.25rem_4.75rem] items-center gap-2"
      >
        <div className="space-y-1">
          <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
            {label}
          </div>
          {hasScope && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-[#0f172a] border border-slate-200 dark:border-[#2a3b58]">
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
          className="min-h-[40px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-xs font-mono-num font-semibold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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
          className="min-h-[40px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filters-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] shadow-2xl overflow-hidden">
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-[#26354f]">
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

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Quick Presets */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Preseturi rapide
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('balanced')}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tipar echilibrat
              </button>
              <button
                type="button"
                onClick={() => applyPreset('colors4')}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Culori = 4/4
              </button>
              <button
                type="button"
                onClick={() => applyPreset('compact')}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Compacte (L2 ≤ 15)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('euroBalanced')}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Euro 1P · 1I
              </button>
            </div>
          </div>

          <section className="rounded-xl bg-slate-50 dark:bg-[#1b273d]/70 border border-slate-200 dark:border-[#26354f] p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Culori, Paritate &amp; Jumătăți
            </h3>
            {renderRow('culori', 'Culori (1–4)', 1, 4, 'ex: 3')}
            {renderRow('p', 'P (Pare, 0–5)', 0, 5, 'ex: 2')}
            {renderRow('i', 'I (Impare, 0–5)', 0, 5, 'ex: 3')}
            {renderRow('low', '1–25 (Mici, 0–5)', 0, 5, 'ex: 2')}
            {renderRow('high', '26–50 (Mari, 0–5)', 0, 5, 'ex: 2')}
            {renderRow('euroP', 'Euro Pare (0–2)', 0, 2, '1 = 1P·1I')}
          </section>

          <section className="rounded-xl bg-slate-50 dark:bg-[#1b273d]/70 border border-slate-200 dark:border-[#26354f] p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Paritate cifre 2D (0–5 numere)
            </h3>
            {renderRow(
              'pp',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                <span>PP (Par · Par)</span>
              </span>,
              0,
              5,
              'ex: 1'
            )}
            {renderRow(
              'pi',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                <span>PI (Par · Impar)</span>
              </span>,
              0,
              5,
              'ex: 1'
            )}
            {renderRow(
              'ip',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-purple-600 inline-block" />
                <span>IP (Impar · Par)</span>
              </span>,
              0,
              5,
              'ex: 1'
            )}
            {renderRow(
              'ii',
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" />
                <span>II (Impar · Impar)</span>
              </span>,
              0,
              5,
              'ex: 1'
            )}
          </section>

          <section className="rounded-xl bg-slate-50 dark:bg-[#1b273d]/70 border border-slate-200 dark:border-[#26354f] p-3.5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cele 4 linii (distanțe &amp; cifre 0–9)
            </h3>
            {renderRow('l1', 'Linia 1 (|c1 − c2|)', 0, 9, '0–9', true)}
            {renderRow('l2', 'Linia 2 (Alăturate)', 1, 49, '1–49', true)}
            {renderRow('l3', 'Linia 3 (Tranziții)', 0, 9, '0–9', true)}
            {renderRow('distinctDigits', 'Linia 4 (Cifre 0–9 prezente)', 1, 10, '1–10')}
            {renderRow('containsDigit', 'Conține cifra (0–9)', 0, 9, '0–9')}
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2.5 px-5 py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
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
