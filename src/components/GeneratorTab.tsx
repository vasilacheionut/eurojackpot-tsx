import React, { Suspense, useMemo, useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Lock,
  Unlock,
  RefreshCw,
  Download,
  History,
  BookmarkPlus,
  Trash2,
  Pencil,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  BacktestResult,
  Draw,
  GeneratorConfig,
  SavedGeneratorFilterPreset,
  SavedNumberListPreset,
} from '../types/eurojackpot';
import {
  analyzeGeneratedBatch,
  analyzeNumber,
  areGeneratorConfigsEqual,
  areNumberListsEqual,
  countHistoricalMatches,
  DEFAULT_GENERATOR_CONFIG,
  formatEuroSearchMatchModeLabel,
  formatPresetDefaultName,
  formatSearchMatchModeLabel,
  getGeneratorActiveRuleChips,
  getSuggestedPool,
  PARITY_META,
  parseEuroNumbers,
  parsePoolNumbers,
  runHistoricalBacktest,
  summarizeGeneratorConfig,
  type EuroSearchMatchMode,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

const GeneratorFiltersModal = React.lazy(() =>
  import('./GeneratorFiltersModal').then((m) => ({
    default: m.GeneratorFiltersModal,
  }))
);

interface GeneratorTabProps {
  allDraws: Draw[];
  config: GeneratorConfig;
  savedNumberPresets: SavedNumberListPreset[];
  savedFilterPresets: SavedGeneratorFilterPreset[];
  generatedCombos: Draw[];
  lockedIndices: Record<number, Draw>;
  statusMessage: string;
  onChangeConfig: (next: GeneratorConfig) => void;
  onSaveNumberPreset: (
    name: string,
    numbers: number[],
    euroNumbers?: number[]
  ) => void;
  onLoadNumberPreset: (preset: SavedNumberListPreset) => void;
  onDeleteNumberPreset: (id: string) => void;
  onRenameNumberPreset: (id: string, name: string) => void;
  onSaveFilterPreset: (name: string, config: GeneratorConfig) => void;
  onDeleteFilterPreset: (id: string) => void;
  onRenameFilterPreset: (id: string, name: string) => void;
  onGenerate: () => void;
  onToggleLock: (index: number) => void;
  onRegenerateOne: (index: number) => void;
}

export const GeneratorTab: React.FC<GeneratorTabProps> = ({
  allDraws,
  config,
  savedNumberPresets,
  savedFilterPresets,
  generatedCombos,
  lockedIndices,
  statusMessage,
  onChangeConfig,
  onSaveNumberPreset,
  onLoadNumberPreset,
  onDeleteNumberPreset,
  onRenameNumberPreset,
  onSaveFilterPreset,
  onDeleteFilterPreset,
  onRenameFilterPreset,
  onGenerate,
  onToggleLock,
  onRegenerateOne,
}) => {
  const [copied, setCopied] = useState(false);
  const [isControlsCollapsed, setIsControlsCollapsed] = useState(true);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const [showPoolPicker, setShowPoolPicker] = useState(false);
  const [showEuroPoolPicker, setShowEuroPoolPicker] = useState(false);
  const [showSavedPresets, setShowSavedPresets] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');
  const [btWindow, setBtWindow] = useState<number>(100);
  const [btTicketsPerDraw, setBtTicketsPerDraw] = useState<number>(5);
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [isBacktesting, setIsBacktesting] = useState(false);

  const handleRunBacktest = () => {
    if (allDraws.length === 0) return;
    setIsBacktesting(true);
    setTimeout(() => {
      const result = runHistoricalBacktest(config, allDraws, {
        windowSize: btWindow,
        ticketsPerDraw: btTicketsPerDraw,
      });
      setBacktestResult(result);
      setIsBacktesting(false);
    }, 10);
  };

  const latestDraw = allDraws[0] ?? null;
  const latestMainSet = useMemo(
    () => new Set(latestDraw ? latestDraw.mainNumbers : []),
    [latestDraw]
  );
  const latestEuroSet = useMemo(
    () => new Set(latestDraw ? latestDraw.euroNumbers : []),
    [latestDraw]
  );

  const selectedPool = useMemo(
    () => parsePoolNumbers(config.poolText),
    [config.poolText]
  );
  const selectedEuroPool = useMemo(
    () => parseEuroNumbers(config.euroPoolText),
    [config.euroPoolText]
  );

  const historicalMatches = useMemo(
    () => countHistoricalMatches(config, allDraws),
    [config, allDraws]
  );

  const batchSummary = useMemo(
    () => analyzeGeneratedBatch(generatedCombos, allDraws),
    [generatedCombos, allDraws]
  );

  const activeRuleChips = useMemo(
    () => getGeneratorActiveRuleChips(config),
    [config]
  );

  const historicalPercent =
    allDraws.length > 0
      ? ((historicalMatches / allDraws.length) * 100).toFixed(1)
      : '0.0';

  const minClassSum =
    (config.minPP || 0) +
    (config.minPI || 0) +
    (config.minIP || 0) +
    (config.minII || 0);

  const hasInvalidRanges =
    config.l1Min > config.l1Max ||
    config.l2Min > config.l2Max ||
    config.l3Min > config.l3Max ||
    (config.minDistinctDigits ?? 0) > (config.maxDistinctDigits ?? 10);

  const isModifiedFromDefault = useMemo(
    () =>
      !areGeneratorConfigsEqual(
        { ...config, count: DEFAULT_GENERATOR_CONFIG.count },
        DEFAULT_GENERATOR_CONFIG
      ),
    [config]
  );
  const showConfirmReset = confirmResetOpen && isModifiedFromDefault;

  const applySuggestedPool = (mode: 'top15' | 'hot30' | 'due15') => {
    const suggested = getSuggestedPool(mode, allDraws);
    if (suggested.length > 0) {
      onChangeConfig({ ...config, poolText: suggested.join(', ') });
    }
  };

  const togglePoolNumber = (num: number) => {
    const set = new Set(selectedPool);
    if (set.has(num)) {
      set.delete(num);
    } else {
      set.add(num);
    }
    const nextText = Array.from(set)
      .sort((a, b) => a - b)
      .join(', ');
    onChangeConfig({ ...config, poolText: nextText });
  };

  const toggleEuroPoolNumber = (num: number) => {
    const set = new Set(selectedEuroPool);
    if (set.has(num)) {
      set.delete(num);
    } else {
      set.add(num);
    }
    const nextText = Array.from(set)
      .sort((a, b) => a - b)
      .join(', ');
    onChangeConfig({ ...config, euroPoolText: nextText });
  };

  const formatCombosText = () =>
    generatedCombos
      .map(
        (c) =>
          `${c.date}: ${c.mainNumbers.join(' - ')} + Euro ${c.euroNumbers.join(' - ')}`
      )
      .join('\n');

  const handleCopy = async () => {
    if (!generatedCombos.length) return;
    try {
      await navigator.clipboard.writeText(formatCombosText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExportTxt = () => {
    if (!generatedCombos.length) return;
    const blob = new Blob([formatCombosText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eurojackpot-variante-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const lockedCount = Object.keys(lockedIndices).length;

  const flashPresetFeedback = (msg: string) => {
    setPresetFeedback(msg);
    setTimeout(() => setPresetFeedback(''), 2000);
  };

  const handleSaveCurrentPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPool.length === 0 && selectedEuroPool.length === 0) return;
    onSaveNumberPreset(presetNameInput, selectedPool, selectedEuroPool);
    setPresetNameInput('');
    flashPresetFeedback('Listă salvată');
  };

  const handleLoadSavedPreset = (preset: SavedNumberListPreset) => {
    onLoadNumberPreset(preset);
    flashPresetFeedback(`Încărcat: ${preset.name}`);
  };

  const handleCommitRename = (id: string) => {
    onRenameNumberPreset(id, editingPresetName);
    setEditingPresetId(null);
    setEditingPresetName('');
  };

  const defaultPresetNameHint = formatPresetDefaultName();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[410px_1fr] gap-5 items-start">
      {/* Left/Top: Compact Collapsible Generator Controls Card (Extrageri-style) */}
      <div
        className={`rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs ${
          isControlsCollapsed ? 'px-3.5 sm:px-4 py-2.5 space-y-2' : 'p-3.5 sm:p-4 space-y-3'
        }`}
      >
        {/* Top Summary + Reset + Quick Collapse */}
        <div className="flex items-center justify-between gap-2 flex-nowrap">
          <div className="min-w-0 flex items-center gap-1 truncate text-xs min-[350px]:text-[13px] sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">
              Tipar istoric:
            </span>
            <span
              className={`tabular-nums font-bold whitespace-nowrap ${
                minClassSum > 5 || hasInvalidRanges || historicalMatches === 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {allDraws.length > 0
                ? `${historicalMatches}/${allDraws.length} (${historicalPercent}%)`
                : '—'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!isModifiedFromDefault}
              onClick={() => setConfirmResetOpen((v) => !v)}
              aria-expanded={showConfirmReset}
              title={
                isModifiedFromDefault
                  ? 'Resetează filtrele și numerele la setările implicite'
                  : 'Setările sunt deja la valorile implicite'
              }
              className={`min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-[13px] sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                isModifiedFromDefault
                  ? 'border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60'
                  : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200'
              }`}
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setIsControlsCollapsed((v) => !v)}
              aria-expanded={!isControlsCollapsed}
              aria-label={
                isControlsCollapsed
                  ? 'Extinde panoul de setări generator'
                  : 'Pliază panoul de setări generator'
              }
              title={isControlsCollapsed ? 'Extinde panoul' : 'Pliază panoul'}
              className="min-h-[34px] min-w-[34px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {isControlsCollapsed ? (
                <ChevronDown className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <ChevronUp className="w-[18px] h-[18px] shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Inline Reset Confirmation */}
        {showConfirmReset && (
          <div
            role="alertdialog"
            aria-label="Confirmare resetare setări generator"
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/25 text-[13px]"
          >
            <span className="font-medium text-amber-800 dark:text-amber-200">
              Resetezi filtrele și numerele la valorile implicite?
            </span>
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nu
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onChangeConfig({
                    ...DEFAULT_GENERATOR_CONFIG,
                    count: config.count,
                  });
                }}
                className="min-h-[34px] px-3 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Da, resetează
              </button>
            </div>
          </div>
        )}

        {/* Collapsed 1-line Summary */}
        {isControlsCollapsed && isModifiedFromDefault && (
          <button
            type="button"
            onClick={() => setIsControlsCollapsed(false)}
            className="w-full text-left text-[13px] font-mono-num text-sky-700 dark:text-sky-400 hover:underline truncate cursor-pointer"
          >
            Activ: {summarizeGeneratorConfig(config)}
          </button>
        )}

        {/* Collapsible 2-Zone Config (Zone 1: Filtre | Zone 2: Numere & Liste salvate) */}
        {!isControlsCollapsed && (
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#22304a]">
            {minClassSum > 5 && (
              <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
                Suma minimelor pe clase ({minClassSum}) depășește cele 5 bile principale.
              </p>
            )}
            {minClassSum <= 5 && hasInvalidRanges && (
              <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
                Un interval Min–Max de pe Linia 1–4 are Min mai mare decât Max.
              </p>
            )}
            {minClassSum <= 5 && !hasInvalidRanges && allDraws.length > 0 && historicalMatches === 0 && (
              <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
                Tipar rar (0 apariții exacte în istoric) — solverul caută combinații valide sau relaxează dacă este imposibil.
              </p>
            )}

            {/* Zone 1: Variante + Filtre Generator + Active Rule Chips */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <select
                  aria-label="Număr de variante generate"
                  value={config.count}
                  onChange={(e) =>
                    onChangeConfig({ ...config, count: Number(e.target.value) })
                  }
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <option value={1}>1 variantă</option>
                  <option value={3}>3 variante</option>
                  <option value={5}>5 variante</option>
                  <option value={10}>10 variante</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIsFiltersModalOpen(true)}
                  className={`flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeRuleChips.length > 0
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                      : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#233350]'
                  }`}
                >
                  <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" />
                  <span>
                    {activeRuleChips.length > 0
                      ? `Filtre (${activeRuleChips.length})`
                      : 'Filtre'}
                  </span>
                </button>
              </div>

              {activeRuleChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeRuleChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => onChangeConfig(chip.clear(config))}
                      title="Elimină acest filtru"
                      className="min-h-[32px] px-2.5 rounded-lg border border-sky-500/30 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-[13px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{chip.label}</span>
                      <X className="w-3.5 h-3.5 opacity-75" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Zone 2: Liste numere salvate (header above input) + Numere fixe (1–4) / Bază reducere (5+) + Expanded Implicit & list below */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-[#22304a]">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowSavedPresets((v) => !v)}
                  aria-expanded={showSavedPresets}
                  className="min-w-0 min-h-[34px] inline-flex items-center gap-1.5 text-left text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Liste numere salvate{' '}
                    <span className="font-mono-num text-slate-500 dark:text-slate-400">
                      ({savedNumberPresets.length})
                    </span>
                  </span>
                  {showSavedPresets ? (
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
                  {!showSavedPresets && (selectedPool.length > 0 || selectedEuroPool.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setShowSavedPresets(true)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Salvează
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="gen-pool-input"
                  className="text-[13px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  Numere fixe (1–4) sau bază (5+)
                </label>
                <button
                  type="button"
                  onClick={() => setShowPoolPicker((v) => !v)}
                  className="text-[13px] font-semibold text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showPoolPicker ? 'Ascunde panoul' : 'Alege din panou'}
                </button>
              </div>

              <div className="relative w-full">
                <input
                  id="gen-pool-input"
                  type="text"
                  inputMode="text"
                  placeholder="ex: 8, 17, 23 (fixe) sau 15+ nr. (reducere)"
                  value={config.poolText}
                  onChange={(e) =>
                    onChangeConfig({ ...config, poolText: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-3 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
                {config.poolText.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, poolText: '' })}
                    aria-label="Șterge numerele selectate"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={allDraws.length === 0}
                  onClick={() => applySuggestedPool('top15')}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Top 15 global
                </button>
                <button
                  type="button"
                  disabled={allDraws.length === 0}
                  onClick={() => applySuggestedPool('hot30')}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Fierbinți (ult. 30)
                </button>
                <button
                  type="button"
                  disabled={allDraws.length === 0}
                  onClick={() => applySuggestedPool('due15')}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Absente (15)
                </button>
              </div>

              {selectedPool.length > 0 && selectedPool.length < 5 && (
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  Mod <strong className="text-slate-700 dark:text-slate-200">Numere fixe</strong>: toate cele {selectedPool.length} nr. intră obligatoriu pe fiecare variantă.
                </p>
              )}
              {selectedPool.length >= 5 && (
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  Mod <strong className="text-slate-700 dark:text-slate-200">Bază reducere</strong>: variantele se formează strict din cele {selectedPool.length} numere selectate.
                </p>
              )}

              {showPoolPicker && (
                <div className="pt-1 space-y-1.5">
                  <div className="grid grid-cols-5 min-[380px]:grid-cols-10 gap-1">
                    {Array.from({ length: 50 }, (_, idx) => idx + 1).map((num) => {
                      const active = selectedPool.includes(num);
                      const isLatest = latestMainSet.has(num);
                      const { category } = analyzeNumber(num);
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => togglePoolNumber(num)}
                          title={
                            isLatest
                              ? `${num} (${category}) · apărut la ultima extragere`
                              : `${num} (${category})`
                          }
                          className={`relative h-9 rounded-lg font-mono-num text-[13px] font-bold transition-all cursor-pointer ${
                            active
                              ? `${PARITY_META[category].bgClass} ring-2 ring-amber-400`
                              : 'bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#253553]'
                          }`}
                        >
                          {num}
                          {isLatest && (
                            <span
                              aria-hidden="true"
                              className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                                active ? 'bg-amber-300' : 'bg-sky-500 dark:bg-sky-400'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {latestDraw && (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Punctul albastru marchează numerele din ultima extragere ({latestDraw.date}).
                    </p>
                  )}
                </div>
              )}

              {/* Euro fixe (1) sau bază (2+) */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="gen-euro-pool-input"
                    className="text-[13px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Euro fixe (1) sau bază (2+)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowEuroPoolPicker((v) => !v)}
                    className="text-[13px] font-semibold text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showEuroPoolPicker ? 'Ascunde 1–12' : 'Alege 1–12'}
                  </button>
                </div>

                <div className="relative w-full">
                  <input
                    id="gen-euro-pool-input"
                    type="text"
                    inputMode="text"
                    placeholder="ex: 3 (fix) sau 3, 7, 11 (bază 1–12)"
                    value={config.euroPoolText}
                    onChange={(e) =>
                      onChangeConfig({ ...config, euroPoolText: e.target.value })
                    }
                    className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] pl-3 pr-8 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  {config.euroPoolText.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ ...config, euroPoolText: '' })}
                      aria-label="Șterge numerele Euro selectate"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#243451] cursor-pointer"
                    >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {selectedEuroPool.length === 1 && (
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  Mod <strong className="text-slate-700 dark:text-slate-200">Euro fix</strong>: numărul{' '}
                  <strong className="font-mono-num text-slate-700 dark:text-slate-200">
                    {selectedEuroPool[0]}
                  </strong>{' '}
                  intră pe fiecare variantă.
                </p>
              )}
              {selectedEuroPool.length >= 2 && (
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  Mod <strong className="text-slate-700 dark:text-slate-200">Bază Euro</strong>: cele 2 bile Euro se aleg strict din cele {selectedEuroPool.length} selectate.
                </p>
              )}

                {showEuroPoolPicker && (
                  <div className="pt-0.5 space-y-1.5">
                    <div className="grid grid-cols-6 gap-1">
                      {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => {
                        const active = selectedEuroPool.includes(num);
                        const isLatest = latestEuroSet.has(num);
                        const { category } = analyzeNumber(num);
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => toggleEuroPoolNumber(num)}
                            title={
                              isLatest
                                ? `Euro ${num} (${category}) · apărut la ultima extragere`
                                : `Euro ${num} (${category})`
                            }
                            className={`relative h-9 rounded-lg font-mono-num text-[13px] font-bold transition-all cursor-pointer ${
                              active
                                ? `${PARITY_META[category].bgClass} ring-2 ring-amber-400`
                                : 'bg-slate-100 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#253553]'
                            }`}
                          >
                            {num}
                            {isLatest && (
                              <span
                                aria-hidden="true"
                                className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                                  active ? 'bg-amber-300' : 'bg-sky-500 dark:bg-sky-400'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Expanded Saved Number Lists (Implicit + Salvează directly below Numere fixe) */}
              {showSavedPresets && (
                <div className="space-y-2 pt-1">
                  <form onSubmit={handleSaveCurrentPreset} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={presetNameInput}
                      onChange={(e) => setPresetNameInput(e.target.value)}
                      aria-label="Nume listă numere"
                      placeholder={`Implicit: ${defaultPresetNameHint}`}
                      className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    />
                    <button
                      type="submit"
                      disabled={selectedPool.length === 0 && selectedEuroPool.length === 0}
                      title={
                        selectedPool.length === 0 && selectedEuroPool.length === 0
                          ? 'Introdu cel puțin 1 număr principal sau Euro în casetă'
                          : 'Salvează numerele selectate într-o listă reutilizabilă'
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookmarkPlus className="w-4 h-4 shrink-0" />
                      <span>Salvează</span>
                    </button>
                  </form>

                  {savedNumberPresets.length === 0 ? (
                    <p className="text-[13px] text-slate-500 dark:text-slate-400">
                      Nu ai liste salvate încă. Introdu numere în casete și apasă Salvează.
                    </p>
                  ) : (
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-[#22304a] border-t border-slate-100 dark:border-[#22304a]">
                      {savedNumberPresets.map((preset) => {
                        const presetEuros = preset.euroNumbers ?? [];
                        const rawPresetEuroMode = preset.euroMatchMode ?? 'all';
                        const presetEuroMode: EuroSearchMatchMode =
                          presetEuros.length === 2 && rawPresetEuroMode === 'min2'
                            ? 'all'
                            : presetEuros.length >= 3 && rawPresetEuroMode === 'all'
                            ? 'min2'
                            : rawPresetEuroMode;
                        const isCurrent = areNumberListsEqual(
                          selectedPool,
                          'all',
                          preset.numbers,
                          'all',
                          selectedEuroPool,
                          'all',
                          presetEuros,
                          'all'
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
                                  aria-label="Redenumește lista"
                                  placeholder={defaultPresetNameHint}
                                  autoFocus
                                  className="min-w-0 flex-1 min-h-[34px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-sky-500 px-2 text-[13px] text-slate-900 dark:text-slate-100 focus-visible:outline-none"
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
                                  className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-100 dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleLoadSavedPreset(preset)}
                                  title="Apasă pentru a încărca această listă de numere"
                                  className="flex-1 min-w-0 text-left py-0.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1b273d]/60 px-1.5 -mx-1.5 transition-colors cursor-pointer"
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
                                            preset.numbers.length >= 2 &&
                                            preset.matchMode !== 'all'
                                              ? ` · ${formatSearchMatchModeLabel(preset.matchMode)}`
                                              : ''
                                          }`
                                        : '',
                                      presetEuros.length > 0
                                        ? `Euro ${presetEuros.length} (${presetEuros.join(', ')})${
                                            presetEuros.length >= 2 &&
                                            presetEuroMode !== 'all'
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
            </div>
          </div>
        )}

        {/* Primary Action Buttons (Always visible even when controls are collapsed) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          <button
            type="button"
            onClick={onGenerate}
            className="min-h-[44px] flex-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-[18px] h-[18px] shrink-0" />
            <span>
              {lockedCount > 0
                ? `Regenerează (${config.count - lockedCount} libere)`
                : 'Generează'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={generatedCombos.length === 0}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-[18px] h-[18px] text-emerald-500 shrink-0" />
                <span>Copiat</span>
              </>
            ) : (
              <>
                <Copy className="w-[18px] h-[18px] shrink-0" />
                <span>Copiază</span>
              </>
            )}
          </button>
        </div>

        {statusMessage && (
          <p className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">
            {statusMessage}
          </p>
        )}
      </div>

      {/* Right Column: Batch Verification Summary + Generated Cards + Backtest */}
      <div className="space-y-4">
        {generatedCombos.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                Acoperire lot:{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {batchSummary.uniqueMainCount}/50
                </strong>{' '}
                nr. ·{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {batchSummary.uniqueEuroCount}/12
                </strong>{' '}
                Euro
              </span>
              {allDraws.length > 0 && (
                <span className="text-slate-500 dark:text-slate-400">
                  Max potrivire istoric:{' '}
                  <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                    {batchSummary.maxHistOverlap}/5
                  </strong>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportTxt}
              className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export .txt</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
          {generatedCombos.map((combo, idx) => {
            const isLocked = Boolean(lockedIndices[idx]);
            return (
              <div key={`${combo.date}-${idx}`} className="space-y-1.5">
                <DrawCard draw={combo} />
                <div className="px-1.5 flex items-center justify-between gap-2 text-[13px]">
                  <button
                    type="button"
                    onClick={() => onToggleLock(idx)}
                    className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isLocked
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {isLocked ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Păstrată</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4" />
                        <span>Păstrează</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onRegenerateOne(idx)}
                    className="min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Regenerează</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Walk-forward Backtest Simulation Panel */}
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                Backtest pe Istoric (Simulare Premii)
              </h3>
              <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Simulare walk-forward cu filtrele curente ale generatorului, fără acces la extragerile viitoare.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
              <span>Fereastră istoric</span>
              <select
                value={btWindow}
                onChange={(e) => setBtWindow(Number(e.target.value))}
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-[13px] sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <option value={50}>Ultimele 50 extrageri</option>
                <option value={100}>Ultimele 100 extrageri</option>
                <option value={250}>Ultimele 250 extrageri</option>
                <option value={0}>Tot istoricul ({allDraws.length})</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
              <span>Variante / extragere</span>
              <select
                value={btTicketsPerDraw}
                onChange={(e) => setBtTicketsPerDraw(Number(e.target.value))}
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <option value={1}>1 variantă</option>
                <option value={3}>3 variante</option>
                <option value={5}>5 variante</option>
                <option value={10}>10 variante</option>
              </select>
            </label>

            <button
              type="button"
              disabled={allDraws.length === 0 || isBacktesting}
              onClick={handleRunBacktest}
              className="col-span-2 sm:col-span-1 min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4 shrink-0" />
              <span>{isBacktesting ? 'Se simulează...' : 'Simulează Backtest'}</span>
            </button>
          </div>

          {!backtestResult ? (
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-[#22304a]">
              Apasă <strong>Simulează Backtest</strong> pentru a vedea câte premii teoretice (Cat. 1–12) ar fi obținut regulile active pe extragerile trecute.
            </p>
          ) : (
            <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-[#22304a]">
              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">
                    Bilete simulate
                  </span>
                  <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                    {backtestResult.totalTickets}
                  </strong>
                  <span className="block text-xs text-slate-400 font-mono-num">
                    {backtestResult.drawsTested} ext. × {backtestResult.ticketsPerDraw}
                  </span>
                </div>

                <div>
                  <span className="block text-slate-500 dark:text-slate-400">
                    Bilete premiate
                  </span>
                  <strong className="font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {backtestResult.winningTickets}
                  </strong>
                  <span className="block text-xs text-slate-400 font-mono-num">
                    {backtestResult.totalTickets > 0
                      ? ((backtestResult.winningTickets / backtestResult.totalTickets) * 100).toFixed(2)
                      : '0.00'}
                    % rată premiu
                  </span>
                </div>

                <div>
                  <span className="block text-slate-500 dark:text-slate-400">
                    Extrageri prinse
                  </span>
                  <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                    {backtestResult.drawsWithAnyPrize} / {backtestResult.drawsTested}
                  </strong>
                  <span className="block text-xs text-slate-400 font-mono-num">
                    Tipar potrivit: {backtestResult.filterMatchDraws}
                  </span>
                </div>

                <div>
                  <span className="block text-slate-500 dark:text-slate-400">
                    Cel mai bun scor
                  </span>
                  <strong className="font-mono-num text-base font-bold text-blue-600 dark:text-sky-400">
                    {backtestResult.bestHit
                      ? `Cat. ${backtestResult.bestHit.tier} (${backtestResult.bestHit.pattern})`
                      : 'Niciun premiu'}
                  </strong>
                  <span className="block text-xs text-slate-400 font-mono-num">
                    {backtestResult.windowStartDate} – {backtestResult.windowEndDate}
                  </span>
                </div>
              </div>

              {backtestResult.relaxedTickets > 0 && (
                <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
                  Notă: {backtestResult.relaxedTickets} bilete au fost relaxate automat deoarece constrângerile alese nu au putut fi satisfăcute strict.
                </p>
              )}

              {/* 12 Prize Tiers Grid */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Distribuție premii pe categorii oficiale (Cat. 1–12)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-4 gap-y-1.5 text-[13px]">
                  {backtestResult.tierCounts.map((t) => (
                    <div
                      key={t.tier}
                      className="flex items-center justify-between py-1 border-b border-slate-100/80 dark:border-[#22304a]/70"
                    >
                      <span
                        className={
                          t.count > 0
                            ? 'font-semibold text-slate-800 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        Cat. {t.tier}{' '}
                        <span className="font-mono-num text-xs opacity-80">
                          ({t.pattern})
                        </span>
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          t.count > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      >
                        {t.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Best Simulated Hits */}
              {backtestResult.topHits.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cele mai bune potriviri simulate
                  </span>
                  <div className="divide-y divide-slate-100 dark:divide-[#22304a]">
                    {backtestResult.topHits.map((hit, idx) => {
                      const actualMainSet = new Set(hit.actualMain);
                      const actualEuroSet = new Set(hit.actualEuro);
                      return (
                        <div
                          key={`${hit.date}-${hit.tier}-${idx}`}
                          className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[13px]"
                        >
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-mono-num">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {hit.date}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              Cat. {hit.tier} ({hit.pattern})
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 font-mono-num text-[13px]">
                            {hit.ticketMain.map((n) => (
                              <span
                                key={`m-${n}`}
                                className={
                                  actualMainSet.has(n)
                                    ? 'font-bold text-emerald-600 dark:text-emerald-400 underline decoration-emerald-500/60 underline-offset-2'
                                    : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                {String(n).padStart(2, '0')}
                              </span>
                            ))}
                            <span className="text-slate-400 px-0.5">+</span>
                            {hit.ticketEuro.map((e) => (
                              <span
                                key={`e-${e}`}
                                className={
                                  actualEuroSet.has(e)
                                    ? 'font-bold text-amber-600 dark:text-amber-400 underline decoration-amber-500/60 underline-offset-2'
                                    : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                E{String(e).padStart(2, '0')}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {isFiltersModalOpen && (
        <Suspense fallback={null}>
          <GeneratorFiltersModal
            isOpen={isFiltersModalOpen}
            initialConfig={config}
            allDraws={allDraws}
            savedFilterPresets={savedFilterPresets}
            onSaveFilterPreset={onSaveFilterPreset}
            onDeleteFilterPreset={onDeleteFilterPreset}
            onRenameFilterPreset={onRenameFilterPreset}
            onClose={() => setIsFiltersModalOpen(false)}
            onApply={(next) => onChangeConfig(next)}
          />
        </Suspense>
      )}
    </div>
  );
};
