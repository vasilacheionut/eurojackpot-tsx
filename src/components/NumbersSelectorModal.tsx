import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdvancedFilterRules,
  Draw,
  SavedNumberListPreset,
} from '../types/eurojackpot';
import {
  analyzeNumber,
  areNumberListsEqual,
  formatEuroSearchMatchModeLabel,
  formatPresetDefaultName,
  formatSearchMatchModeLabel,
  matchesAdvancedRules,
  matchesEuroSearchNumbers,
  matchesSearchNumbers,
  PARITY_META,
  parseEuroNumbers,
  parsePoolNumbers,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from '../utils/eurojackpotMath';

interface NumbersSelectorModalProps {
  isOpen: boolean;
  allDraws: Draw[];
  selectedYear: string;
  advancedRules: AdvancedFilterRules;
  initialSearchNumber: string;
  initialSearchMatchMode: SearchMatchMode;
  initialSearchEuro: string;
  initialEuroMatchMode: EuroSearchMatchMode;
  savedNumberPresets: SavedNumberListPreset[];
  onSaveNumberPreset: (
    name: string,
    overrideNumbers?: number[],
    overrideEuros?: number[],
    overrideMatchMode?: SearchMatchMode,
    overrideEuroMatchMode?: EuroSearchMatchMode
  ) => void;
  onDeleteNumberPreset: (id: string) => void;
  onRenameNumberPreset: (id: string, name: string) => void;
  onClose: () => void;
  onApply: (
    searchNumber: string,
    searchMatchMode: SearchMatchMode,
    searchEuro: string,
    euroMatchMode: EuroSearchMatchMode
  ) => void;
}

export const NumbersSelectorModal: React.FC<NumbersSelectorModalProps> = ({
  isOpen,
  allDraws,
  selectedYear,
  advancedRules,
  initialSearchNumber,
  initialSearchMatchMode,
  initialSearchEuro,
  initialEuroMatchMode,
  savedNumberPresets,
  onSaveNumberPreset,
  onDeleteNumberPreset,
  onRenameNumberPreset,
  onClose,
  onApply,
}) => {
  const [draftNumber, setDraftNumber] = useState(initialSearchNumber);
  const [draftMatchMode, setDraftMatchMode] = useState<SearchMatchMode>(
    initialSearchMatchMode
  );
  const [draftEuro, setDraftEuro] = useState(initialSearchEuro);
  const [draftEuroMatchMode, setDraftEuroMatchMode] =
    useState<EuroSearchMatchMode>(initialEuroMatchMode);

  const [showSavedLists, setShowSavedLists] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraftNumber(initialSearchNumber);
      setDraftMatchMode(initialSearchMatchMode);
      setDraftEuro(initialSearchEuro);
      setDraftEuroMatchMode(initialEuroMatchMode);
      setShowSavedLists(savedNumberPresets.length > 0);
      setPresetNameInput('');
      setEditingPresetId(null);
      setEditingPresetName('');
      setPresetFeedback('');
    }
  }, [
    isOpen,
    initialSearchNumber,
    initialSearchMatchMode,
    initialSearchEuro,
    initialEuroMatchMode,
    savedNumberPresets.length,
  ]);

  const baseScopeDraws = useMemo(() => {
    return allDraws.filter((draw) => {
      const matchYear =
        selectedYear === 'all' || String(draw.year) === selectedYear;
      const matchAdv = matchesAdvancedRules(draw, advancedRules);
      return matchYear && matchAdv;
    });
  }, [allDraws, selectedYear, advancedRules]);

  const draftNums = useMemo(() => parsePoolNumbers(draftNumber), [draftNumber]);
  const draftEuros = useMemo(() => parseEuroNumbers(draftEuro), [draftEuro]);

  const liveMatchCount = useMemo(() => {
    if (!isOpen) return 0;
    return baseScopeDraws.filter(
      (draw) =>
        matchesSearchNumbers(draw, draftNums, draftMatchMode) &&
        matchesEuroSearchNumbers(draw, draftEuros, draftEuroMatchMode)
    ).length;
  }, [
    isOpen,
    baseScopeDraws,
    draftNums,
    draftMatchMode,
    draftEuros,
    draftEuroMatchMode,
  ]);

  const latestMainSet = useMemo(
    () => new Set(allDraws[0]?.mainNumbers ?? []),
    [allDraws]
  );
  const latestEuroSet = useMemo(
    () => new Set(allDraws[0]?.euroNumbers ?? []),
    [allDraws]
  );

  if (!isOpen) return null;

  const livePercent =
    baseScopeDraws.length > 0
      ? ((liveMatchCount / baseScopeDraws.length) * 100).toFixed(1)
      : '0.0';

  const handleDraftNumberChange = (nextVal: string) => {
    setDraftNumber(nextVal);
    const count = parsePoolNumbers(nextVal).length;
    if (count > 5 && draftMatchMode === 'all') {
      setDraftMatchMode('min2');
    } else if (count === 5 && draftMatchMode === 'all') {
      setDraftMatchMode('min5');
    } else if (
      (count < 5 && draftMatchMode === 'min5') ||
      (count <= 4 && draftMatchMode === 'min4') ||
      (count <= 3 && draftMatchMode === 'min3') ||
      (count <= 2 && draftMatchMode === 'min2')
    ) {
      setDraftMatchMode('all');
    }
  };

  const handleDraftEuroChange = (nextVal: string) => {
    setDraftEuro(nextVal);
    const count = parseEuroNumbers(nextVal).length;
    if (count > 2 && draftEuroMatchMode === 'all') {
      setDraftEuroMatchMode('min2');
    } else if (count <= 2 && draftEuroMatchMode === 'min2') {
      setDraftEuroMatchMode('all');
    }
  };

  const toggleMainBall = (num: number) => {
    const next = draftNums.includes(num)
      ? draftNums.filter((n) => n !== num)
      : [...draftNums, num].sort((a, b) => a - b);
    handleDraftNumberChange(next.join(', '));
  };

  const toggleEuroBall = (num: number) => {
    const next = draftEuros.includes(num)
      ? draftEuros.filter((n) => n !== num)
      : [...draftEuros, num].sort((a, b) => a - b);
    handleDraftEuroChange(next.join(', '));
  };

  const matchModeOptions: Array<{ id: SearchMatchMode; label: string }> =
    draftNums.length >= 5
      ? [
          { id: 'min5', label: '≥5' },
          { id: 'min4', label: '≥4' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : draftNums.length === 4
      ? [
          { id: 'all', label: 'Toate' },
          { id: 'min3', label: '≥3' },
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : draftNums.length === 3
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
    draftEuros.length >= 3
      ? [
          { id: 'min2', label: '≥2' },
          { id: 'any', label: '≥1' },
        ]
      : [
          { id: 'all', label: 'Toate' },
          { id: 'any', label: '≥1' },
        ];

  const effectiveDraftMode: SearchMatchMode =
    draftNums.length === 5 && draftMatchMode === 'all' ? 'min5' : draftMatchMode;
  const effectiveDraftEuroMode: EuroSearchMatchMode =
    draftEuros.length === 2 && draftEuroMatchMode === 'min2'
      ? 'all'
      : draftEuros.length >= 3 && draftEuroMatchMode === 'all'
      ? 'min2'
      : draftEuroMatchMode;

  const defaultPresetNameHint = formatPresetDefaultName();

  const flashPresetFeedback = (msg: string) => {
    setPresetFeedback(msg);
    setTimeout(() => setPresetFeedback(''), 2000);
  };

  const handleSaveCurrentNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftNums.length === 0 && draftEuros.length === 0) return;
    onSaveNumberPreset(
      presetNameInput,
      draftNums,
      draftEuros,
      effectiveDraftMode,
      effectiveDraftEuroMode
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
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 dark:border-[#26354f]">
          <div>
            <h2
              id="numbers-modal-title"
              className="font-display font-bold text-base text-slate-900 dark:text-white"
            >
              Liste numere salvate &amp; Selecție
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
        <div className="flex-1 p-3.5 sm:p-5 overflow-y-auto space-y-3">
          {/* Group 1: Liste numere salvate */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowSavedLists((v) => !v)}
                aria-expanded={showSavedLists}
                className="min-h-[34px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Liste numere salvate{' '}
                  <span className="font-mono-num text-slate-500 dark:text-slate-400">
                    ({savedNumberPresets.length})
                  </span>
                </span>
                {showSavedLists ? (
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
                {!showSavedLists && (draftNums.length > 0 || draftEuros.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setShowSavedLists(true)}
                    className="min-h-[30px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Salvează lista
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
                    className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={draftNums.length === 0 && draftEuros.length === 0}
                    title={
                      draftNums.length === 0 && draftEuros.length === 0
                        ? 'Selectează cel puțin 1 număr principal sau Euro pentru a salva lista'
                        : 'Salvează selecția curentă într-o listă reutilizabilă'
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                    <span>Salvează</span>
                  </button>
                </form>

                {savedNumberPresets.length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Nu ai liste salvate încă. Selectează numere mai jos și apasă Salvează.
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
                      const isCurrent = areNumberListsEqual(
                        draftNums,
                        effectiveDraftMode,
                        preset.numbers,
                        presetMode,
                        draftEuros,
                        effectiveDraftEuroMode,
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
                                className="min-w-0 flex-1 min-h-[34px] rounded-lg bg-white dark:bg-[#0f172a] border border-sky-500 px-2 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none"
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
                                className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-200 dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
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
                                  flashPresetFeedback(`Încărcat: ${preset.name}`);
                                }}
                                title="Apasă pentru a încărca această listă de numere"
                                className="flex-1 min-w-0 text-left py-0.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-[#1b273d]/60 px-1.5 -mx-1.5 transition-colors cursor-pointer"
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
                                  className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#1b273d] inline-flex items-center justify-center transition-colors cursor-pointer"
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
          </section>

          {/* Group 2: Numere principale (1–50) */}
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Numere principale (1–50){' '}
                {draftNums.length > 0 && (
                  <span className="font-mono-num text-blue-600 dark:text-sky-400">
                    · {draftNums.length} alese
                  </span>
                )}
              </span>
              {draftNums.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDraftNumberChange('')}
                  className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  Resetează
                </button>
              )}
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
                placeholder="Caută nr. 1–50 (ex: 7, 23)"
                value={draftNumber}
                onChange={(e) => handleDraftNumberChange(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-9 pr-8 text-xs sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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

            <div className="grid grid-cols-5 min-[380px]:grid-cols-10 gap-1.5">
              {Array.from({ length: 50 }, (_, idx) => idx + 1).map((num) => {
                const active = draftNums.includes(num);
                const { category } = analyzeNumber(num);
                const isLatest = latestMainSet.has(num);
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => toggleMainBall(num)}
                    aria-pressed={active}
                    title={`Numărul ${num} (${category})${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-8 rounded-lg font-mono-num text-xs font-bold transition-all cursor-pointer ${
                      active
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
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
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
                        className={`min-h-[30px] px-2.5 rounded-lg text-xs font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          <section className="rounded-2xl bg-slate-50/80 dark:bg-[#101829]/90 border border-slate-200 dark:border-[#26354f] px-3.5 py-3 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Numere Euro (1–12){' '}
                {draftEuros.length > 0 && (
                  <span className="font-mono-num text-amber-600 dark:text-amber-400">
                    · {draftEuros.length} alese
                  </span>
                )}
              </span>
              {draftEuros.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDraftEuroChange('')}
                  className="font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  Resetează
                </button>
              )}
            </div>

            <div className="relative">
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
                value={draftEuro}
                onChange={(e) => handleDraftEuroChange(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0f172a] border border-slate-300 dark:border-[#2a3b58] pl-8 pr-8 text-xs sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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

            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => {
                const active = draftEuros.includes(num);
                const { category } = analyzeNumber(num);
                const isLatest = latestEuroSet.has(num);
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => toggleEuroBall(num)}
                    aria-pressed={active}
                    title={`Euro ${num} (${category})${isLatest ? ' · Ultima extragere' : ''}`}
                    className={`relative h-8 rounded-lg font-mono-num text-xs font-bold transition-all cursor-pointer ${
                      active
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
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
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
                        className={`min-h-[30px] px-2.5 rounded-lg text-xs font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#101829]">
          <button
            type="button"
            onClick={() => {
              setDraftNumber('');
              setDraftMatchMode('all');
              setDraftEuro('');
              setDraftEuroMatchMode('all');
              onApply('', 'all', '', 'all');
              onClose();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] transition-colors cursor-pointer"
          >
            Curăță
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(
                draftNumber,
                draftMatchMode,
                draftEuro,
                draftEuroMatchMode
              );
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
