import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ColorsRule,
  Draw,
  EuroRule,
  FilterOperator,
  GeneratorConfig,
  HalfRule,
  PIRule,
  ParityCategory,
  SavedGeneratorFilterPreset,
} from '../types/eurojackpot';
import {
  applyGeneratorFilterRules,
  areGeneratorFilterRulesEqual,
  clearGeneratorFilterRules,
  countHistoricalMatches,
  formatPresetDefaultName,
  getEffectiveGeneratorDigitRules,
  getGeneratorActiveRuleChips,
  getGeneratorDigitBounds,
  PARITY_META,
  setGeneratorDigitRule,
  summarizeGeneratorFilterRules,
} from '../utils/eurojackpotMath';

interface GeneratorFiltersModalProps {
  isOpen: boolean;
  initialConfig: GeneratorConfig;
  allDraws: Draw[];
  savedFilterPresets: SavedGeneratorFilterPreset[];
  onSaveFilterPreset: (name: string, config: GeneratorConfig) => void;
  onDeleteFilterPreset: (id: string) => void;
  onRenameFilterPreset: (id: string, name: string) => void;
  onClose: () => void;
  onApply: (next: GeneratorConfig) => void;
}

const PARITY_CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

function clampInt(raw: string, min: number, max: number, fallback: number): number {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export const GeneratorFiltersModal: React.FC<GeneratorFiltersModalProps> = ({
  isOpen,
  initialConfig,
  allDraws,
  savedFilterPresets,
  onSaveFilterPreset,
  onDeleteFilterPreset,
  onRenameFilterPreset,
  onClose,
  onApply,
}) => {
  const [draft, setDraft] = useState<GeneratorConfig>(initialConfig);
  const [showSavedFilters, setShowSavedFilters] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraft(initialConfig);
      setShowSavedFilters(false);
      setPresetNameInput('');
      setEditingPresetId(null);
      setEditingPresetName('');
      setPresetFeedback('');
    }
  }, [isOpen, initialConfig]);

  const liveMatchCount = useMemo(() => {
    if (!isOpen) return 0;
    return countHistoricalMatches(draft, allDraws);
  }, [isOpen, draft, allDraws]);

  if (!isOpen) return null;

  const latestDraw = allDraws[0] ?? null;
  const livePercent =
    allDraws.length > 0
      ? ((liveMatchCount / allDraws.length) * 100).toFixed(1)
      : '0.0';

  const minClassSum =
    (draft.minPP || 0) +
    (draft.minPI || 0) +
    (draft.minIP || 0) +
    (draft.minII || 0);

  const digitBounds = getGeneratorDigitBounds(draft);
  const hasContradictoryDigits = digitBounds.minOcc.some(
    (min, d) => min > digitBounds.maxOcc[d]
  );

  const hasInvalidRanges =
    draft.l1Min > draft.l1Max ||
    draft.l2Min > draft.l2Max ||
    draft.l3Min > draft.l3Max ||
    (draft.minDistinctDigits ?? 0) > (draft.maxDistinctDigits ?? 10);

  const activeDraftCount = getGeneratorActiveRuleChips(draft).length;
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

  const getMinClass = (cat: ParityCategory) => {
    if (cat === 'PP') return draft.minPP || 0;
    if (cat === 'PI') return draft.minPI || 0;
    if (cat === 'IP') return draft.minIP || 0;
    return draft.minII || 0;
  };

  const setMinClass = (cat: ParityCategory, val: number) => {
    if (cat === 'PP') setDraft((p) => ({ ...p, minPP: val }));
    else if (cat === 'PI') setDraft((p) => ({ ...p, minPI: val }));
    else if (cat === 'IP') setDraft((p) => ({ ...p, minIP: val }));
    else setDraft((p) => ({ ...p, minII: val }));
  };

  const effectiveDigitRules = getEffectiveGeneratorDigitRules(draft);
  const activeDigitNumbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) =>
    Boolean(effectiveDigitRules[d])
  );

  const cycleDigitFilter = (digit: number) => {
    const current = effectiveDigitRules[digit];
    if (!current) {
      setDraft((p) => setGeneratorDigitRule(p, digit, { op: '>=', count: 1 }));
    } else if (current.op === '>=' && current.count === 1) {
      setDraft((p) => setGeneratorDigitRule(p, digit, { op: '=', count: 0 }));
    } else {
      setDraft((p) => setGeneratorDigitRule(p, digit, null));
    }
  };

  const euroBadge = (text: string) => (
    <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-emerald-600 text-white">
      {text}
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-filters-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full h-[100dvh] sm:h-auto sm:max-w-xl sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl bg-white dark:bg-[#131c2e] border-0 sm:border sm:border-slate-200 sm:dark:border-[#26354f] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 dark:border-[#26354f]">
          <div>
            <h2
              id="gen-filters-modal-title"
              className="font-display font-bold text-base text-slate-900 dark:text-white"
            >
              Filtre Generator Combinații
            </h2>
            <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              Acoperire în istoric:{' '}
              <span
                className={`font-mono-num font-bold ${
                  minClassSum > 5 ||
                  hasInvalidRanges ||
                  hasContradictoryDigits ||
                  liveMatchCount === 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {liveMatchCount} din {allDraws.length} ({livePercent}%)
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

        {/* Body — Saved Filter Lists + DrawCard-aligned filter groups matching Extrageri -> Filtre */}
        <div className="flex-1 min-w-0 p-3.5 sm:p-5 overflow-y-auto overflow-x-hidden space-y-3">
          {/* Saved Filter Lists — compact collapsible bar matching Extrageri -> Filtre */}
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
                    aria-label="Nume listă filtre generator"
                    placeholder={`Implicit: ${defaultPresetNameHint}`}
                    className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={activeDraftCount === 0}
                    title={
                      activeDraftCount === 0
                        ? 'Configurează cel puțin un filtru pentru a salva lista'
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
                    Nu ai liste de filtre salvate încă. Configurează filtrele dorite și apasă Salvează.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/80 dark:divide-[#22304a] border-t border-slate-200/80 dark:border-[#22304a]">
                    {savedFilterPresets.map((preset) => {
                      const isCurrent = areGeneratorFilterRulesEqual(draft, preset.config);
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
                                aria-label="Redenumește lista de filtre generator"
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
                                  setDraft((prev) => applyGeneratorFilterRules(prev, preset.config));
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
                                  {summarizeGeneratorFilterRules(preset.config)}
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

          {minClassSum > 5 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2 text-[13px] font-medium text-amber-800 dark:text-amber-300">
              Suma minimelor pe clase 2D ({minClassSum}) depășește cele 5 bile principale.
            </div>
          )}
          {hasInvalidRanges && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2 text-[13px] font-medium text-amber-800 dark:text-amber-300">
              Un interval Min–Max de pe Linia 1–4 are Min mai mare decât Max.
            </div>
          )}
          {hasContradictoryDigits && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2 text-[13px] font-medium text-amber-800 dark:text-amber-300">
              Regulile pe cifrele 0–9 conțin o contradicție (minimul depășește maximul).
            </div>
          )}

          {/* Group 1a: Paritate (P · I) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm font-semibold">
              <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Paritate
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                P · I
              </span>
            </div>

            <select
              aria-label="Paritate P / I"
              value={draft.piRule}
              onChange={(e) =>
                setDraft((p) => ({ ...p, piRule: e.target.value as PIRule }))
              }
              className="w-full min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="any">Orice P/I</option>
              <option value="balanced">Echilibrat (2P·3I / 3P·2I)</option>
              <option value="2p3i">Doar 2P · 3I</option>
              <option value="3p2i">Doar 3P · 2I</option>
            </select>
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

            <select
              aria-label="Jumătăți 1–25 / 26–50"
              value={draft.halfRule}
              onChange={(e) =>
                setDraft((p) => ({ ...p, halfRule: e.target.value as HalfRule }))
              }
              className="w-full min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="any">Orice</option>
              <option value="balanced">Echilibrat (2+3 / 3+2)</option>
            </select>
          </section>

          {/* Group 2: Culori & Clase 2D */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-3">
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

            <select
              aria-label="Culori (1–4)"
              value={draft.colorsRule}
              onChange={(e) =>
                setDraft((p) => ({ ...p, colorsRule: e.target.value as ColorsRule }))
              }
              className="w-full min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="any">Orice culori (1–4)</option>
              <option value="3or4">3/4 sau 4/4 (Optim)</option>
              <option value="3">3/4 (Albastru)</option>
              <option value="4">4/4 (Roșu)</option>
              <option value="2">2/4 (Galben)</option>
            </select>

            <div className="pt-2 border-t border-slate-200/80 dark:border-[#22304a] space-y-2">
              <span className="block text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                Minim bile din fiecare clasă 2D
              </span>
              <div className="grid grid-cols-4 gap-2">
                {PARITY_CATEGORIES.map((cat) => {
                  const meta = PARITY_META[cat];
                  return (
                    <label
                      key={cat}
                      className="flex flex-col gap-1 text-[13px] font-semibold text-slate-700 dark:text-slate-300"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-[2px] ${meta.dotBgClass}`} />
                        <span>{cat}</span>
                      </span>
                      <select
                        value={getMinClass(cat)}
                        onChange={(e) => setMinClass(cat, Number(e.target.value))}
                        className="min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-[13px] font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                      >
                        <option value={0}>0+</option>
                        <option value={1}>1+</option>
                        <option value={2}>2+</option>
                        <option value={3}>3+</option>
                      </select>
                    </label>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Group 3: Numere Euro */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {euroBadge('+E')}
                <span>Numere Euro</span>
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
                2 din 12
              </span>
            </div>

            <select
              aria-label="Numere Euro (2 din 12)"
              value={draft.euroRule}
              onChange={(e) =>
                setDraft((p) => ({ ...p, euroRule: e.target.value as EuroRule }))
              }
              className="w-full min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="any">Orice combinație</option>
              <option value="1p1i">Echilibrat (1 Par · 1 Impar)</option>
            </select>
          </section>

          {/* Group 4: Liniile de distanțe (Linia 1–3) */}
          <section className="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13px] sm:text-sm font-semibold">
              <span className="text-slate-700 dark:text-slate-200">
                Liniile de distanțe (L1–L3)
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400">
                Min · Max
              </span>
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem] sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1.5 sm:gap-2 text-[13px] sm:text-sm">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 min-w-0">
                <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-violet-100 text-violet-800 border border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-800">
                  L1
                </span>
                <span className="truncate">Linia 1 (|c1−c2|, 0–9)</span>
              </span>
              <input
                type="number"
                min={0}
                max={9}
                aria-label="Linia 1 minim"
                value={draft.l1Min}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, l1Min: clampInt(e.target.value, 0, 9, 0) }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <input
                type="number"
                min={0}
                max={9}
                aria-label="Linia 1 maxim"
                value={draft.l1Max}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, l1Max: clampInt(e.target.value, 0, 9, 9) }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem] sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1.5 sm:gap-2 text-[13px] sm:text-sm">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 min-w-0">
                <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-800">
                  L2
                </span>
                <span className="truncate">Linia 2 (Pas, 1–49)</span>
              </span>
              <input
                type="number"
                min={1}
                max={49}
                aria-label="Linia 2 minim"
                value={draft.l2Min}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, l2Min: clampInt(e.target.value, 1, 49, 1) }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <input
                type="number"
                min={1}
                max={49}
                aria-label="Linia 2 maxim"
                value={draft.l2Max}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, l2Max: clampInt(e.target.value, 1, 49, 49) }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem] sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1.5 sm:gap-2 text-[13px] sm:text-sm">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 min-w-0">
                <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-800">
                  L3
                </span>
                <span className="truncate">Linia 3 (Tranziții, 0–9)</span>
              </span>
              <input
                type="number"
                min={0}
                max={9}
                aria-label="Linia 3 minim"
                value={draft.l3Min}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, l3Min: clampInt(e.target.value, 0, 9, 0) }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <input
                type="number"
                min={0}
                max={9}
                aria-label="Linia 3 maxim"
                value={draft.l3Max}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, l3Max: clampInt(e.target.value, 0, 9, 9) }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>
          </section>

          {/* Group 5: Linia 4 · Cifre 0–9 + Compact Per-Digit Repetition Filters */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm">
              <span className="font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Linia 4 · Cifre 0–9
              </span>
              {activeDigitNumbers.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      requiredDigits: [],
                      excludedDigits: [],
                      digitRules: {},
                    }))
                  }
                  className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Resetează cifre
                </button>
              )}
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem] sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1.5 sm:gap-2 text-[13px] sm:text-sm">
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                Prezente (0–10)
              </span>
              <input
                type="number"
                min={0}
                max={10}
                aria-label="Linia 4 cifre distincte minim"
                value={draft.minDistinctDigits ?? 0}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    minDistinctDigits: clampInt(e.target.value, 0, 10, 0),
                  }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <input
                type="number"
                min={0}
                max={10}
                aria-label="Linia 4 cifre distincte maxim"
                value={draft.maxDistinctDigits ?? 10}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    maxDistinctDigits: clampInt(e.target.value, 0, 10, 10),
                  }))
                }
                className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] font-medium text-slate-500 dark:text-slate-400">
                Cifre 0–9 și repetări (apasă: Activ ≥1 · Exclus =0 · Neutru):
              </span>
              <div className="grid grid-cols-10 gap-1 text-center">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                  const rule = effectiveDigitRules[digit];
                  const isSelected = Boolean(rule);
                  const isZeroRule =
                    Boolean(rule) &&
                    (rule!.op === '=' || rule!.op === '<=') &&
                    rule!.count === 0;
                  const opSymbol =
                    rule?.op === '=' ? '=' : rule?.op === '<=' ? '≤' : '≥';
                  return (
                    <button
                      key={`gen-modal-d4-${digit}`}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => cycleDigitFilter(digit)}
                      title={
                        isSelected
                          ? `Cifra ${digit} (${opSymbol}${rule!.count}) — apasă pentru următorul mod`
                          : `Cifra ${digit}: Neutră (apasă pentru ≥1)`
                      }
                      className={`rounded-lg py-1.5 font-mono-num select-none transition-colors cursor-pointer ${
                        isZeroRule
                          ? 'bg-red-600/15 border border-red-500/50 text-red-600 dark:text-red-400'
                          : isSelected
                          ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:bg-emerald-500/20 dark:border-emerald-500/60 dark:text-emerald-300'
                          : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-300 dark:bg-[#1a253a]/80 dark:border-[#26354f] dark:text-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[13px] leading-none font-bold">{digit}</div>
                      <div className="text-xs leading-tight mt-0.5 font-bold">
                        {isSelected ? `${opSymbol}${rule!.count}` : '·'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeDigitNumbers.length > 0 && (
                <div className="pt-2 border-t border-slate-200/80 dark:border-[#22304a] space-y-2">
                  {activeDigitNumbers.map((digit) => {
                    const rule = effectiveDigitRules[digit]!;
                    return (
                      <div
                        key={`gen-digit-repeat-row-${digit}`}
                        className="grid grid-cols-[minmax(0,1fr)_3.75rem_4rem_2rem] items-center gap-1.5"
                      >
                        <div className="inline-flex items-center gap-2 min-w-0 text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                          <span className="w-[22px] h-[22px] rounded-full shrink-0 inline-flex items-center justify-center font-mono-num text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700">
                            C{digit}
                          </span>
                          <span className="truncate">Cifra {digit} (0–10)</span>
                        </div>

                        <select
                          aria-label={`Operator Cifra ${digit}`}
                          value={rule.op}
                          onChange={(e) =>
                            setDraft((p) =>
                              setGeneratorDigitRule(p, digit, {
                                op: e.target.value as FilterOperator,
                                count: rule.count,
                              })
                            )
                          }
                          className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-1.5 text-[13px] font-mono-num font-semibold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        >
                          <option value=">=">&gt;=</option>
                          <option value="<=">&lt;=</option>
                          <option value="=">=</option>
                        </select>

                        <input
                          type="number"
                          min={0}
                          max={10}
                          placeholder="0–10"
                          aria-label={`Repetări Cifra ${digit}`}
                          value={rule.count}
                          onChange={(e) =>
                            setDraft((p) =>
                              setGeneratorDigitRule(p, digit, {
                                op: rule.op,
                                count: clampInt(e.target.value, 0, 10, 0),
                              })
                            )
                          }
                          className="w-full min-w-0 min-h-[38px] rounded-lg bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2 text-center text-[13px] font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => setGeneratorDigitRule(p, digit, null))
                          }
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

          {/* Group 6: Opțiuni de generare */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2">
            <label className="flex items-center justify-between gap-2 text-[13px] text-slate-700 dark:text-slate-300 cursor-pointer select-none min-h-[32px]">
              <span className="font-medium">
                Diversitate maximă între variante (acoperire largă)
              </span>
              <input
                type="checkbox"
                checked={draft.diverseSpread}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, diverseSpread: e.target.checked }))
                }
                className="w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0"
              />
            </label>

            {latestDraw && (
              <label className="flex items-center justify-between gap-2 text-[13px] text-slate-700 dark:text-slate-300 cursor-pointer select-none min-h-[32px]">
                <span className="font-medium">
                  Exclude ultimele 5 extrase{' '}
                  <span className="font-mono-num text-xs text-slate-400">
                    ({latestDraw.mainNumbers.join(', ')})
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={draft.excludeLatest}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, excludeLatest: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0"
                />
              </label>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
          <button
            type="button"
            disabled={activeDraftCount === 0}
            onClick={() => {
              const cleared = clearGeneratorFilterRules(draft);
              setDraft(cleared);
              onApply(cleared);
              onClose();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] text-[13px] sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            Curăță
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-[13px] sm:text-sm font-bold text-white transition-colors cursor-pointer"
          >
            Aplică ({liveMatchCount})
          </button>
        </div>
      </div>
    </div>
  );
};
