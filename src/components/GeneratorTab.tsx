import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import type {
  BacktestResult,
  ColorsRule,
  Draw,
  EuroRule,
  GeneratorConfig,
  HalfRule,
  PIRule,
  ParityCategory,
  SavedGeneratorPreset,
} from '../types/eurojackpot';
import {
  analyzeGeneratedBatch,
  analyzeNumber,
  areGeneratorConfigsEqual,
  buildConfigFromDraw,
  buildOptimalConfigFromHistory,
  countHistoricalMatches,
  DEFAULT_GENERATOR_CONFIG,
  formatPresetDefaultName,
  getSuggestedPool,
  normalizeGeneratorConfig,
  PARITY_META,
  parsePoolNumbers,
  runHistoricalBacktest,
  summarizeGeneratorConfig,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface GeneratorTabProps {
  allDraws: Draw[];
  config: GeneratorConfig;
  savedPresets: SavedGeneratorPreset[];
  generatedCombos: Draw[];
  lockedIndices: Record<number, Draw>;
  statusMessage: string;
  onChangeConfig: (next: GeneratorConfig) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onRenamePreset: (id: string, name: string) => void;
  onGenerate: () => void;
  onToggleLock: (index: number) => void;
  onRegenerateOne: (index: number) => void;
}

const PARITY_CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

function clampInt(raw: string, min: number, max: number, fallback: number): number {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export const GeneratorTab: React.FC<GeneratorTabProps> = ({
  allDraws,
  config,
  savedPresets,
  generatedCombos,
  lockedIndices,
  statusMessage,
  onChangeConfig,
  onSavePreset,
  onDeletePreset,
  onRenamePreset,
  onGenerate,
  onToggleLock,
  onRegenerateOne,
}) => {
  const [copied, setCopied] = useState(false);
  const [showPoolPicker, setShowPoolPicker] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');
  const [showAdvancedRules, setShowAdvancedRules] = useState(() => {
    return (
      config.minPP > 0 ||
      config.minPI > 0 ||
      config.minIP > 0 ||
      config.minII > 0 ||
      config.l1Min > 0 ||
      config.l1Max < 9 ||
      config.l2Min > 1 ||
      config.l2Max < 49 ||
      config.l3Min > 0 ||
      config.l3Max < 9 ||
      (config.minDistinctDigits ?? 0) > 0 ||
      (config.maxDistinctDigits ?? 10) < 10 ||
      (config.excludedDigits?.length ?? 0) > 0 ||
      (config.requiredDigits?.length ?? 0) > 0
    );
  });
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

  const selectedPool = useMemo(
    () => parsePoolNumbers(config.poolText),
    [config.poolText]
  );

  const historicalMatches = useMemo(
    () => countHistoricalMatches(config, allDraws),
    [config, allDraws]
  );

  const batchSummary = useMemo(
    () => analyzeGeneratedBatch(generatedCombos, allDraws),
    [generatedCombos, allDraws]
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

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if ((config.minPP || 0) > 0) count++;
    if ((config.minPI || 0) > 0) count++;
    if ((config.minIP || 0) > 0) count++;
    if ((config.minII || 0) > 0) count++;
    if (config.l1Min > 0 || config.l1Max < 9) count++;
    if (config.l2Min > 1 || config.l2Max < 49) count++;
    if (config.l3Min > 0 || config.l3Max < 9) count++;
    if (
      (config.minDistinctDigits ?? 0) > 0 ||
      (config.maxDistinctDigits ?? 10) < 10 ||
      (config.excludedDigits?.length ?? 0) > 0 ||
      (config.requiredDigits?.length ?? 0) > 0
    ) {
      count++;
    }
    return count;
  }, [config]);

  const cycleSingularDigit = (digit: number) => {
    const req = new Set(config.requiredDigits ?? []);
    const exc = new Set(config.excludedDigits ?? []);
    if (!req.has(digit) && !exc.has(digit)) {
      req.add(digit);
    } else if (req.has(digit)) {
      req.delete(digit);
      exc.add(digit);
    } else {
      exc.delete(digit);
    }
    onChangeConfig({
      ...config,
      requiredDigits: Array.from(req).sort((a, b) => a - b),
      excludedDigits: Array.from(exc).sort((a, b) => a - b),
    });
  };

  const activePreset = useMemo(() => {
    if (
      config.piRule === 'balanced' &&
      config.halfRule === 'balanced' &&
      config.colorsRule === '3or4' &&
      config.euroRule === 'any' &&
      minClassSum === 0 &&
      config.l1Min === 0 &&
      config.l1Max === 9 &&
      config.l2Min === 1 &&
      config.l2Max === 24 &&
      config.l3Min === 0 &&
      config.l3Max === 9
    ) {
      return 'balanced';
    }
    if (
      config.piRule === 'balanced' &&
      config.halfRule === 'balanced' &&
      config.colorsRule === '4' &&
      config.euroRule === '1p1i' &&
      config.minPP === 1 &&
      config.minPI === 1 &&
      config.minIP === 1 &&
      config.minII === 1 &&
      config.l1Min === 0 &&
      config.l1Max === 9 &&
      config.l2Min === 1 &&
      config.l2Max === 49 &&
      config.l3Min === 0 &&
      config.l3Max === 9
    ) {
      return 'colors4';
    }
    if (
      config.piRule === 'balanced' &&
      config.halfRule === 'balanced' &&
      config.colorsRule === '3' &&
      config.euroRule === '1p1i' &&
      minClassSum === 0 &&
      config.l1Min === 0 &&
      config.l1Max === 7 &&
      config.l2Min === 1 &&
      config.l2Max === 15 &&
      config.l3Min === 0 &&
      config.l3Max === 5
    ) {
      return 'compact';
    }
    return null;
  }, [config, minClassSum]);

  const applyPreset = (
    preset: 'balanced' | 'optimal' | 'colors4' | 'compact' | 'latest' | 'reset'
  ) => {
    if (preset === 'reset') {
      onChangeConfig({
        ...DEFAULT_GENERATOR_CONFIG,
        count: config.count,
      });
      return;
    }

    if (preset === 'optimal') {
      onChangeConfig(buildOptimalConfigFromHistory(allDraws, config));
      setShowAdvancedRules(true);
      return;
    }

    if (preset === 'latest' && latestDraw) {
      onChangeConfig(buildConfigFromDraw(latestDraw, config));
      setShowAdvancedRules(true);
      return;
    }

    if (preset === 'balanced') {
      onChangeConfig({
        ...config,
        piRule: 'balanced',
        halfRule: 'balanced',
        colorsRule: '3or4',
        euroRule: 'any',
        minPP: 0,
        minPI: 0,
        minIP: 0,
        minII: 0,
        l1Min: 0,
        l1Max: 9,
        l2Min: 1,
        l2Max: 24,
        l3Min: 0,
        l3Max: 9,
      });
      return;
    }

    if (preset === 'colors4') {
      onChangeConfig({
        ...config,
        piRule: 'balanced',
        halfRule: 'balanced',
        colorsRule: '4',
        euroRule: '1p1i',
        minPP: 1,
        minPI: 1,
        minIP: 1,
        minII: 1,
        l1Min: 0,
        l1Max: 9,
        l2Min: 1,
        l2Max: 49,
        l3Min: 0,
        l3Max: 9,
      });
      setShowAdvancedRules(true);
      return;
    }

    if (preset === 'compact') {
      onChangeConfig({
        ...config,
        piRule: 'balanced',
        halfRule: 'balanced',
        colorsRule: '3',
        euroRule: '1p1i',
        minPP: 0,
        minPI: 0,
        minIP: 0,
        minII: 0,
        l1Min: 0,
        l1Max: 7,
        l2Min: 1,
        l2Max: 15,
        l3Min: 0,
        l3Max: 5,
      });
      setShowAdvancedRules(true);
    }
  };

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

  const setMinClass = (cat: ParityCategory, val: number) => {
    if (cat === 'PP') onChangeConfig({ ...config, minPP: val });
    else if (cat === 'PI') onChangeConfig({ ...config, minPI: val });
    else if (cat === 'IP') onChangeConfig({ ...config, minIP: val });
    else onChangeConfig({ ...config, minII: val });
  };

  const getMinClass = (cat: ParityCategory) => {
    if (cat === 'PP') return config.minPP || 0;
    if (cat === 'PI') return config.minPI || 0;
    if (cat === 'IP') return config.minIP || 0;
    return config.minII || 0;
  };

  const lockedCount = Object.keys(lockedIndices).length;

  const flashPresetFeedback = (msg: string) => {
    setPresetFeedback(msg);
    setTimeout(() => setPresetFeedback(''), 2000);
  };

  const handleSaveCurrentPreset = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreset(presetNameInput);
    setPresetNameInput('');
    flashPresetFeedback('Listă salvată');
  };

  const handleLoadSavedPreset = (preset: SavedGeneratorPreset) => {
    const normalized = normalizeGeneratorConfig(preset.config);
    onChangeConfig(normalized);
    if (
      normalized.minPP > 0 ||
      normalized.minPI > 0 ||
      normalized.minIP > 0 ||
      normalized.minII > 0 ||
      normalized.l1Min > 0 ||
      normalized.l1Max < 9 ||
      normalized.l2Min > 1 ||
      normalized.l2Max < 49 ||
      normalized.l3Min > 0 ||
      normalized.l3Max < 9 ||
      normalized.minDistinctDigits > 0 ||
      normalized.maxDistinctDigits < 10 ||
      normalized.excludedDigits.length > 0 ||
      normalized.requiredDigits.length > 0
    ) {
      setShowAdvancedRules(true);
    }
    flashPresetFeedback(`Încărcat: ${preset.name}`);
  };

  const handleCommitRename = (id: string) => {
    onRenamePreset(id, editingPresetName);
    setEditingPresetId(null);
    setEditingPresetName('');
  };

  const defaultPresetNameHint = formatPresetDefaultName();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[390px_1fr] gap-5 items-start">
      {/* Generator Controls Panel */}
      <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Generator Combinații &amp; Tipare 2D
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Solver exact pe clase PP/PI/IP/II, cele 3 linii de distanțe și excludere automată din istoric.
          </p>
        </div>

        {/* Quick Statistical Presets */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Preseturi statistice rapide
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('balanced')}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'balanced'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:border-sky-400 dark:text-sky-300'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              Echilibrat
            </button>
            <button
              type="button"
              disabled={allDraws.length === 0}
              onClick={() => applyPreset('optimal')}
              className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#243451] disabled:opacity-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Calibrat istoric
            </button>
            <button
              type="button"
              onClick={() => applyPreset('colors4')}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'colors4'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:border-sky-400 dark:text-sky-300'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              4/4 Culori
            </button>
            <button
              type="button"
              onClick={() => applyPreset('compact')}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'compact'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:border-sky-400 dark:text-sky-300'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              Compact
            </button>
            {latestDraw && (
              <button
                type="button"
                onClick={() => applyPreset('latest')}
                title={`Clonează structura extragerii din ${latestDraw.date}`}
                className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tipar ultima ({latestDraw.date.slice(0, 5)})
              </button>
            )}
            <button
              type="button"
              onClick={() => applyPreset('reset')}
              title="Resetează regulile la valorile implicite"
              className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Reusable Saved Generator Lists */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-[#22304a] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Liste setări salvate ({savedPresets.length})
            </span>
            {presetFeedback && (
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate max-w-[160px]">
                {presetFeedback}
              </span>
            )}
          </div>

          <form onSubmit={handleSaveCurrentPreset} className="flex items-center gap-1.5">
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              aria-label="Nume listă setări generator"
              placeholder={`Implicit: ${defaultPresetNameHint}`}
              className="min-w-0 flex-1 min-h-[38px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
            <button
              type="submit"
              title="Salvează setările curente într-o listă reutilizabilă"
              className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Salvează</span>
            </button>
          </form>

          {savedPresets.length > 0 && (
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-[#22304a] border-t border-slate-100 dark:border-[#22304a]">
              {savedPresets.map((preset) => {
                const isCurrent = areGeneratorConfigsEqual(config, preset.config);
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
                          onClick={() => handleLoadSavedPreset(preset)}
                          title="Apasă pentru a reutiliza aceste setări"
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
                            {summarizeGeneratorConfig(preset.config)}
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
                            onClick={() => onDeletePreset(preset.id)}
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

        {/* Live Historical Coverage Bar */}
        {allDraws.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-[#22304a] space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                Acoperire tipar în istoric
              </span>
              <span
                className={`font-mono-num font-bold ${
                  minClassSum > 5 || hasInvalidRanges || historicalMatches === 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {historicalMatches} / {allDraws.length} ({historicalPercent}%)
              </span>
            </div>
            {minClassSum > 5 && (
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Suma minimelor pe clase ({minClassSum}) depășește cele 5 bile principale.
              </p>
            )}
            {minClassSum <= 5 && hasInvalidRanges && (
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Un interval Min–Max de pe Linia 1–3 are Min mai mare decât Max.
              </p>
            )}
            {minClassSum <= 5 && !hasInvalidRanges && historicalMatches === 0 && (
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Tipar rar (0 apariții exacte în istoric) — solverul caută combinații valide sau relaxează dacă este imposibil.
              </p>
            )}
          </div>
        )}

        {/* Core Rule Selectors */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Variante</span>
            <select
              value={config.count}
              onChange={(e) =>
                onChangeConfig({ ...config, count: Number(e.target.value) })
              }
              className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-xs sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value={1}>1</option>
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={10}>10</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Filtru P/I</span>
            <select
              value={config.piRule}
              onChange={(e) =>
                onChangeConfig({ ...config, piRule: e.target.value as PIRule })
              }
              className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="balanced">Echilibrat (2P·3I / 3P·2I)</option>
              <option value="2p3i">Doar 2P · 3I</option>
              <option value="3p2i">Doar 3P · 2I</option>
              <option value="any">Orice P/I</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Jumătăți (1–25 / 26–50)</span>
            <select
              value={config.halfRule}
              onChange={(e) =>
                onChangeConfig({ ...config, halfRule: e.target.value as HalfRule })
              }
              className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="balanced">Echilibrat (2+3 / 3+2)</option>
              <option value="any">Orice</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Culori (X/4)</span>
            <select
              value={config.colorsRule}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  colorsRule: e.target.value as ColorsRule,
                })
              }
              className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="3or4">3/4 sau 4/4 (Optim)</option>
              <option value="3">3/4 (Albastru)</option>
              <option value="4">4/4 (Roșu)</option>
              <option value="2">2/4 (Galben)</option>
              <option value="any">Orice</option>
            </select>
          </label>

          <label className="col-span-2 flex flex-col gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Numere Euro (2 din 12)</span>
            <select
              value={config.euroRule}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  euroRule: e.target.value as EuroRule,
                })
              }
              className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="any">Orice combinație (2 din 12)</option>
              <option value="1p1i">Echilibrat Euro (1 Par · 1 Impar)</option>
            </select>
          </label>
        </div>

        {/* Smart Optimization Switches */}
        <div className="space-y-2 pt-1">
          <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none min-h-[32px]">
            <span className="font-medium">
              Diversitate maximă între variante (acoperire largă)
            </span>
            <input
              type="checkbox"
              checked={config.diverseSpread}
              onChange={(e) =>
                onChangeConfig({ ...config, diverseSpread: e.target.checked })
              }
              className="w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0"
            />
          </label>

          {latestDraw && (
            <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none min-h-[32px]">
              <span className="font-medium">
                Exclude ultimele 5 extrase{' '}
                <span className="font-mono-num text-[11px] text-slate-400">
                  ({latestDraw.mainNumbers.join(', ')})
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.excludeLatest}
                onChange={(e) =>
                  onChangeConfig({ ...config, excludeLatest: e.target.checked })
                }
                className="w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0"
              />
            </label>
          )}
        </div>

        {/* Collapsible 2D Classes & Distance Lines Rules */}
        <div className="border-t border-slate-100 dark:border-[#22304a] pt-3 space-y-3">
          <button
            type="button"
            onClick={() => setShowAdvancedRules((v) => !v)}
            className="w-full min-h-[40px] flex items-center justify-between gap-2 text-left text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
          >
            <span>
              Reguli 2D &amp; Linii 1–4
              {activeAdvancedCount > 0 && (
                <span className="ml-1.5 font-mono-num text-blue-600 dark:text-sky-400">
                  ({activeAdvancedCount} active)
                </span>
              )}
            </span>
            {showAdvancedRules ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {showAdvancedRules && (
            <div className="space-y-4">
              {/* Minimums per 2D parity class */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Minim bile din fiecare clasă 2D
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {PARITY_CATEGORIES.map((cat) => {
                    const meta = PARITY_META[cat];
                    return (
                      <label
                        key={cat}
                        className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                      >
                        <span className="inline-flex items-center gap-1">
                          <span
                            className={`w-2 h-2 rounded-xs ${meta.dotBgClass}`}
                          />
                          <span>{cat}</span>
                        </span>
                        <select
                          value={getMinClass(cat)}
                          onChange={(e) =>
                            setMinClass(cat, Number(e.target.value))
                          }
                          className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-xs font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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

              {/* 3 Distance Lines Min-Max Bounds */}
              <div className="space-y-2.5">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Intervale permise pe cele 3 linii de distanțe
                </span>

                <div className="grid grid-cols-[1fr_72px_72px] items-center gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Linia 1{' '}
                    <span className="text-[11px] text-slate-400 font-mono-num">
                      |c1−c2| (0–9)
                    </span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={9}
                    aria-label="Linia 1 minim"
                    value={config.l1Min}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        l1Min: clampInt(e.target.value, 0, 9, 0),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <input
                    type="number"
                    min={0}
                    max={9}
                    aria-label="Linia 1 maxim"
                    value={config.l1Max}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        l1Max: clampInt(e.target.value, 0, 9, 9),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                </div>

                <div className="grid grid-cols-[1fr_72px_72px] items-center gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Linia 2{' '}
                    <span className="text-[11px] text-slate-400 font-mono-num">
                      Pas (1–49)
                    </span>
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={49}
                    aria-label="Linia 2 minim"
                    value={config.l2Min}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        l2Min: clampInt(e.target.value, 1, 49, 1),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <input
                    type="number"
                    min={1}
                    max={49}
                    aria-label="Linia 2 maxim"
                    value={config.l2Max}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        l2Max: clampInt(e.target.value, 1, 49, 49),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                </div>

                <div className="grid grid-cols-[1fr_72px_72px] items-center gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Linia 3{' '}
                    <span className="text-[11px] text-slate-400 font-mono-num">
                      c2→c1 (0–9)
                    </span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={9}
                    aria-label="Linia 3 minim"
                    value={config.l3Min}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        l3Min: clampInt(e.target.value, 0, 9, 0),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <input
                    type="number"
                    min={0}
                    max={9}
                    aria-label="Linia 3 maxim"
                    value={config.l3Max}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        l3Max: clampInt(e.target.value, 0, 9, 9),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                </div>

                <div className="grid grid-cols-[1fr_72px_72px] items-center gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Linia 4{' '}
                    <span className="text-[11px] text-slate-400 font-mono-num">
                      Cifre 0–9 (1–10)
                    </span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    aria-label="Linia 4 cifre distincte minim"
                    value={config.minDistinctDigits ?? 0}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        minDistinctDigits: clampInt(e.target.value, 0, 10, 0),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                  <input
                    type="number"
                    min={0}
                    max={10}
                    aria-label="Linia 4 cifre distincte maxim"
                    value={config.maxDistinctDigits ?? 10}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        maxDistinctDigits: clampInt(e.target.value, 0, 10, 10),
                      })
                    }
                    className="min-h-[38px] rounded-lg bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2 text-center font-mono-num text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                </div>
              </div>

              {/* Singular Digits 0-9 Include / Exclude */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Filtru cifre singulare 0–9 (obligatorii / excluse)
                  </span>
                  {((config.requiredDigits?.length ?? 0) > 0 ||
                    (config.excludedDigits?.length ?? 0) > 0) && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          requiredDigits: [],
                          excludedDigits: [],
                        })
                      }
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Resetează cifre
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-5 min-[380px]:grid-cols-10 gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                    const isReq = config.requiredDigits?.includes(digit);
                    const isExc = config.excludedDigits?.includes(digit);
                    return (
                      <button
                        key={`dig-filter-${digit}`}
                        type="button"
                        onClick={() => cycleSingularDigit(digit)}
                        title={
                          isReq
                            ? `Cifra ${digit}: Obligatorie (click pentru Exclusă)`
                            : isExc
                              ? `Cifra ${digit}: Exclusă (click pentru Neutră)`
                              : `Cifra ${digit}: Neutră (click pentru Obligatorie)`
                        }
                        className={`h-8 rounded-lg font-mono-num text-xs font-bold border transition-colors cursor-pointer ${
                          isReq
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : isExc
                              ? 'bg-red-600/15 border-red-500/50 text-red-600 dark:text-red-400 line-through'
                              : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
                        }`}
                      >
                        {digit}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                  Apasă o cifră: Verde = obligatorie în variantă · Roșu tăiat = exclusă complet.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pool Reduction & Bankers Section */}
        <div className="border-t border-slate-100 dark:border-[#22304a] pt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="gen-pool-input"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Numere fixe (1–4) sau bază reducere (5+)
            </label>
            <button
              type="button"
              onClick={() => setShowPoolPicker((v) => !v)}
              className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showPoolPicker ? 'Ascunde panoul' : 'Alege din panou'}
            </button>
          </div>

          <input
            id="gen-pool-input"
            type="text"
            placeholder="ex: 8, 17, 23 (fixe) sau 15+ nr. (reducere)"
            value={config.poolText}
            onChange={(e) =>
              onChangeConfig({ ...config, poolText: e.target.value })
            }
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-xs sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />

          {/* Data-driven suggested pools */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={allDraws.length === 0}
              onClick={() => applySuggestedPool('top15')}
              className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[11px] font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Top 15 global
            </button>
            <button
              type="button"
              disabled={allDraws.length === 0}
              onClick={() => applySuggestedPool('hot30')}
              className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[11px] font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fierbinți (ult. 30)
            </button>
            <button
              type="button"
              disabled={allDraws.length === 0}
              onClick={() => applySuggestedPool('due15')}
              className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[11px] font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Absente (15)
            </button>
            {selectedPool.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeConfig({ ...config, poolText: '' })}
                className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Golește ({selectedPool.length})
              </button>
            )}
          </div>

          {selectedPool.length > 0 && selectedPool.length < 5 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Mod <strong className="text-slate-700 dark:text-slate-200">Numere fixe</strong>: toate cele {selectedPool.length} nr. intră obligatoriu pe fiecare variantă.
            </p>
          )}
          {selectedPool.length >= 5 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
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
                      className={`relative h-8 rounded-lg font-mono-num text-[11px] font-bold transition-all cursor-pointer ${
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
                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                  Punctul albastru marchează numerele din ultima extragere ({latestDraw.date}).
                </p>
              )}
            </div>
          )}
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onGenerate}
            className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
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
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span>Copiat</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copiază</span>
              </>
            )}
          </button>
        </div>

        {statusMessage && (
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {statusMessage}
          </p>
        )}
      </div>

      {/* Right Column: Batch Verification Summary + Generated Cards */}
      <div className="space-y-4">
        {generatedCombos.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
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
              className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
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
                <div className="px-1.5 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onToggleLock(idx)}
                    className={`min-h-[32px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isLocked
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {isLocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Păstrată</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Păstrează</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onRegenerateOne(idx)}
                    className="min-h-[32px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerează</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Walk-forward Backtest Simulation Panel */}
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                Backtest pe Istoric (Simulare Premii)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Simulare walk-forward cu filtrele curente ale generatorului, fără acces la extragerile viitoare.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Fereastră istoric</span>
              <select
                value={btWindow}
                onChange={(e) => setBtWindow(Number(e.target.value))}
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <option value={50}>Ultimele 50 extrageri</option>
                <option value={100}>Ultimele 100 extrageri</option>
                <option value={250}>Ultimele 250 extrageri</option>
                <option value={0}>Tot istoricul ({allDraws.length})</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Variante / extragere</span>
              <select
                value={btTicketsPerDraw}
                onChange={(e) => setBtTicketsPerDraw(Number(e.target.value))}
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-xs font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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
              className="col-span-2 sm:col-span-1 min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4 shrink-0" />
              <span>{isBacktesting ? 'Se simulează...' : 'Simulează Backtest'}</span>
            </button>
          </div>

          {!backtestResult ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-[#22304a]">
              Apasă <strong>Simulează Backtest</strong> pentru a vedea câte premii teoretice (Cat. 1–12) ar fi obținut regulile active pe extragerile trecute.
            </p>
          ) : (
            <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-[#22304a]">
              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">
                    Bilete simulate
                  </span>
                  <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                    {backtestResult.totalTickets}
                  </strong>
                  <span className="block text-[11px] text-slate-400 font-mono-num">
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
                  <span className="block text-[11px] text-slate-400 font-mono-num">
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
                  <span className="block text-[11px] text-slate-400 font-mono-num">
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
                  <span className="block text-[11px] text-slate-400 font-mono-num">
                    {backtestResult.windowStartDate} – {backtestResult.windowEndDate}
                  </span>
                </div>
              </div>

              {backtestResult.relaxedTickets > 0 && (
                <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Notă: {backtestResult.relaxedTickets} bilete au fost relaxate automat deoarece constrângerile alese nu au putut fi satisfăcute strict.
                </p>
              )}

              {/* 12 Prize Tiers Grid */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Distribuție premii pe categorii oficiale (Cat. 1–12)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-4 gap-y-1.5 text-xs">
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
                        <span className="font-mono-num text-[11px] opacity-80">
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
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cele mai bune potriviri simulate
                  </span>
                  <div className="divide-y divide-slate-100 dark:divide-[#22304a]">
                    {backtestResult.topHits.map((hit, idx) => {
                      const actualMainSet = new Set(hit.actualMain);
                      const actualEuroSet = new Set(hit.actualEuro);
                      return (
                        <div
                          key={`${hit.date}-${hit.tier}-${idx}`}
                          className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs"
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
                          <div className="flex flex-wrap items-center gap-1 font-mono-num text-[11px]">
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
    </div>
  );
};
