import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type {
  Draw,
  Generator2Config,
  L2StatFilters,
  LipiteFilterMode,
} from '../types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  DEFAULT_L2_STAT_FILTERS,
  hasActiveL2StatFilters,
  normalizeHeaderQuickFilters,
  normalizeL2StatFilters,
  normalizePositionalFilters,
} from '../utils/eurojackpotMath';
import {
  type L2ReconstructedVariant,
  reconstructVariantsFromL2,
} from '../utils/generator2Solver';

interface GeneratorL2ToolsPanelProps {
  config: Generator2Config;
  generatedCombos: Draw[];
  samplingStats?: {
    attempts: number;
    accepted: number;
    acceptRatePct: number;
  } | null;
  onChangeConfig: (next: Generator2Config) => void;
  onCopyOne?: (idx: number, combo: Draw) => void;
  onCopyAll?: () => void;
  onOpenComparatie?: () => void;
  onCloseParentSheet?: () => void;
}

const LIPITE_OPTIONS: Array<{ value: LipiteFilterMode; label: string }> = [
  { value: 'all', label: 'Oricare' },
  { value: '0', label: '0' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '0-1', label: '0–1' },
];

function parseOptionalInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return null;
  return Math.round(n);
}

function parseL2Distances(raw: string): number[] {
  return raw
    .trim()
    .split(/[\s,;.\-/]+/)
    .filter(Boolean)
    .map((p) => Number(p));
}

export const GeneratorL2ToolsPanel: React.FC<GeneratorL2ToolsPanelProps> = ({
  config,
  generatedCombos,
  samplingStats = null,
  onChangeConfig,
  onCopyOne,
  onCopyAll,
  onOpenComparatie,
  onCloseParentSheet,
}) => {
  const l2s = normalizeL2StatFilters(config.l2StatFilters);
  const l2Active = hasActiveL2StatFilters(l2s);

  const [isL2Open, setIsL2Open] = useState(l2Active);
  const [isReconstructOpen, setIsReconstructOpen] = useState(false);

  // Reconstruction state
  const [l2Input, setL2Input] = useState('1 14 14 12');
  const [optBSum, setOptBSum] = useState('');
  const [optAbsRoot, setOptAbsRoot] = useState('');
  const [optL1Sum, setOptL1Sum] = useState('');
  const [optL3Sum, setOptL3Sum] = useState('');
  const [copiedRecAll, setCopiedRecAll] = useState(false);
  const [copiedRecIdx, setCopiedRecIdx] = useState<number | null>(null);
  const [appliedFlash, setAppliedFlash] = useState<'l2' | 'compare' | null>(null);

  const updateL2Stat = (patch: Partial<L2StatFilters>) => {
    onChangeConfig({
      ...config,
      l2StatFilters: normalizeL2StatFilters({
        ...l2s,
        ...patch,
      }),
    });
  };

  const resetL2Stat = () => {
    onChangeConfig({
      ...config,
      l2StatFilters: { ...DEFAULT_L2_STAT_FILTERS },
    });
  };

  const reconstructResult = useMemo(() => {
    if (!isReconstructOpen) return null;
    const dists = parseL2Distances(l2Input);
    return reconstructVariantsFromL2(dists, {
      bDigitSum: parseOptionalInt(optBSum),
      absRoot: parseOptionalInt(optAbsRoot),
      l1Sum: parseOptionalInt(optL1Sum),
      l3Sum: parseOptionalInt(optL3Sum),
    });
  }, [isReconstructOpen, l2Input, optBSum, optAbsRoot, optL1Sum, optL3Sum]);

  const handleCopyText = async (text: string, which: 'all' | number) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard blocked in sandbox
    }
    if (which === 'all') {
      setCopiedRecAll(true);
      window.setTimeout(() => setCopiedRecAll(false), 1400);
    } else {
      setCopiedRecIdx(which);
      window.setTimeout(() => setCopiedRecIdx(null), 1400);
    }
  };

  const buildConfigWithL2 = (variant?: L2ReconstructedVariant): Generator2Config => {
    const dists = parseL2Distances(l2Input);
    const nextPos = normalizePositionalFilters(config.posFilters);
    const nextHeader = normalizeHeaderQuickFilters(config.headerFilters);
    const nextAdv = { ...config.advancedRules };

    if (dists.length === 4 && dists.every((d) => Number.isInteger(d) && d > 0)) {
      nextPos.line2 = [dists[0], dists[1], dists[2], dists[3]];
    }
    if (variant) {
      nextPos.main = [...variant.mainNumbers];
    }

    const bVal = parseOptionalInt(optBSum);
    if (bVal !== null) nextHeader.bDigitSums = [bVal];
    const l1Val = parseOptionalInt(optL1Sum);
    if (l1Val !== null) nextHeader.l1Sums = [l1Val];
    const l3Val = parseOptionalInt(optL3Sum);
    if (l3Val !== null) nextHeader.l3Sums = [l3Val];
    const absVal = parseOptionalInt(optAbsRoot);
    if (absVal !== null && absVal >= 1 && absVal <= 9) {
      nextAdv.absRoot = { op: '=', val: String(absVal) };
    } else if (absVal === null && optAbsRoot.trim() === '') {
      nextAdv.absRoot = nextAdv.absRoot ?? { ...DEFAULT_ADVANCED_RULES.absRoot };
    }

    return {
      ...config,
      posFilters: nextPos,
      headerFilters: nextHeader,
      advancedRules: nextAdv,
    };
  };

  const handleApplyToGenerator = (variant?: L2ReconstructedVariant) => {
    const next = buildConfigWithL2(variant);
    onChangeConfig(next);
    setAppliedFlash('l2');
    window.setTimeout(() => setAppliedFlash(null), 1500);
  };

  const handleSendToComparatie = (variant?: L2ReconstructedVariant) => {
    const next = buildConfigWithL2(variant);
    onChangeConfig(next);
    setAppliedFlash('compare');
    window.setTimeout(() => setAppliedFlash(null), 1200);
    onCloseParentSheet?.();
    onOpenComparatie?.();
  };

  const hasRangeError =
    (l2s.spanMin !== null && l2s.spanMax !== null && l2s.spanMin > l2s.spanMax) ||
    (l2s.minLow !== null && l2s.minHigh !== null && l2s.minLow > l2s.minHigh) ||
    (l2s.maxLow !== null && l2s.maxHigh !== null && l2s.maxLow > l2s.maxHigh);

  const inputCls =
    'w-full h-[32px] px-2 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#11192a] text-slate-900 dark:text-slate-100 font-mono-num text-[12px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';

  return (
    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]">
      {/* 1. Collapsible Statistical L2 Filters (L2 Σ, min, max, lipite) */}
      <div
        className={`rounded-xl border transition-colors ${
          l2Active
            ? 'border-blue-500/45 bg-blue-50/55 dark:border-blue-500/45 dark:bg-blue-950/25'
            : 'border-slate-200/85 bg-slate-50/70 dark:border-[#26354f] dark:bg-[#182338]'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsL2Open((v) => !v)}
          aria-expanded={isL2Open}
          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
              Filtre L2 (min / max / lipite)
            </span>
            {l2Active && (
              <span className="px-1.5 py-0.5 rounded-md bg-blue-600 text-white font-mono-num text-[10px] font-bold shrink-0">
                Activ
              </span>
            )}
          </span>
          {isL2Open ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {isL2Open && (
          <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-slate-200/60 dark:border-[#24344f]">
            {/* L2 Σ (span) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>L2 Σ · Anvergură (b5 − b1)</span>
                <span className="font-mono-num text-slate-400">4–49</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={4}
                  max={49}
                  placeholder="Min (ex. 28)"
                  value={l2s.spanMin ?? ''}
                  onChange={(e) => updateL2Stat({ spanMin: parseOptionalInt(e.target.value) })}
                  className={inputCls}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={4}
                  max={49}
                  placeholder="Max (ex. 44)"
                  value={l2s.spanMax ?? ''}
                  onChange={(e) => updateL2Stat({ spanMax: parseOptionalInt(e.target.value) })}
                  className={inputCls}
                />
              </div>
            </div>

            {/* L2 min */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>L2 min (distanța minimă)</span>
                <span className="font-mono-num text-slate-400">1–49</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={49}
                  placeholder="De la"
                  value={l2s.minLow ?? ''}
                  onChange={(e) => updateL2Stat({ minLow: parseOptionalInt(e.target.value) })}
                  className={inputCls}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={49}
                  placeholder="Până la"
                  value={l2s.minHigh ?? ''}
                  onChange={(e) => updateL2Stat({ minHigh: parseOptionalInt(e.target.value) })}
                  className={inputCls}
                />
              </div>
            </div>

            {/* L2 max */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>L2 max (golul maxim)</span>
                <span className="font-mono-num text-slate-400">1–49</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={49}
                  placeholder="De la"
                  value={l2s.maxLow ?? ''}
                  onChange={(e) => updateL2Stat({ maxLow: parseOptionalInt(e.target.value) })}
                  className={inputCls}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={49}
                  placeholder="Până la"
                  value={l2s.maxHigh ?? ''}
                  onChange={(e) => updateL2Stat({ maxHigh: parseOptionalInt(e.target.value) })}
                  className={inputCls}
                />
              </div>
            </div>

            {/* Lipite */}
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Lipite (perechi consecutive L2 = 1)
              </span>
              <div className="grid grid-cols-5 gap-1">
                {LIPITE_OPTIONS.map((opt) => {
                  const active = l2s.lipiteMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateL2Stat({ lipiteMode: opt.value })}
                      className={`h-[28px] px-1 rounded-lg border font-mono-num text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-white dark:bg-[#11192a] border-slate-300 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1d2b44]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasRangeError && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                Interval inversat: limita minimă depășește limita maximă.
              </p>
            )}

            {/* Sampling indicator + quick copy + reset */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/60 dark:border-[#24344f]">
              {samplingStats ? (
                <span className="text-[11px] font-mono-num text-slate-600 dark:text-slate-300">
                  Eșantionare:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {samplingStats.accepted}/{samplingStats.attempts}
                  </strong>{' '}
                  ({samplingStats.acceptRatePct.toFixed(1)}%)
                </span>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Eșantionare: —
                </span>
              )}

              {l2Active && (
                <button
                  type="button"
                  onClick={resetL2Stat}
                  className="h-[24px] px-2 rounded-md border border-rose-500/40 bg-rose-50 text-rose-700 dark:bg-rose-950/35 dark:text-rose-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset L2</span>
                </button>
              )}
            </div>

            {generatedCombos.length > 0 && (onCopyOne || onCopyAll) && (
              <div className="grid grid-cols-2 gap-1.5">
                {onCopyOne && (
                  <button
                    type="button"
                    onClick={() => onCopyOne(0, generatedCombos[0])}
                    className="h-[30px] px-2 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#11192a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1d2b44] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3 shrink-0" />
                    <span>Copiază #1</span>
                  </button>
                )}
                {onCopyAll && (
                  <button
                    type="button"
                    onClick={onCopyAll}
                    className="h-[30px] px-2 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#11192a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1d2b44] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3 shrink-0" />
                    <span>Copiază toate</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Collapsible L2 → Variante Reverse Reconstruction */}
      <div className="rounded-xl border border-indigo-300/60 bg-indigo-50/45 dark:border-indigo-700/50 dark:bg-indigo-950/20">
        <button
          type="button"
          onClick={() => setIsReconstructOpen((v) => !v)}
          aria-expanded={isReconstructOpen}
          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
              Reconstrucție L2 → Variante
            </span>
          </span>
          {isReconstructOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {isReconstructOpen && (
          <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-indigo-200/70 dark:border-indigo-800/45">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Cele 4 distanțe L2 (ex. 1 14 14 12)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={l2Input}
                onChange={(e) => setL2Input(e.target.value)}
                placeholder="ex: 1 14 14 12"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <label className="space-y-0.5">
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  B Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="opt."
                  value={optBSum}
                  onChange={(e) => setOptBSum(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="space-y-0.5">
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  VA Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={9}
                  placeholder="1–9"
                  value={optAbsRoot}
                  onChange={(e) => setOptAbsRoot(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="space-y-0.5">
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  L1 Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="opt."
                  value={optL1Sum}
                  onChange={(e) => setOptL1Sum(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="space-y-0.5">
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  L3 Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="opt."
                  value={optL3Sum}
                  onChange={(e) => setOptL3Sum(e.target.value)}
                  className={inputCls}
                />
              </label>
            </div>

            {reconstructResult && !reconstructResult.validInput && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {reconstructResult.error}
              </p>
            )}

            {reconstructResult && reconstructResult.validInput && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                  <span className="text-slate-600 dark:text-slate-300">
                    Potrivite:{' '}
                    <strong className="text-indigo-700 dark:text-indigo-300">
                      {reconstructResult.variants.length}
                    </strong>{' '}
                    / {reconstructResult.totalByL2} (n1 = 1..50)
                  </span>
                  {reconstructResult.variants.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          reconstructResult.variants
                            .map((v) => v.mainNumbers.join(' '))
                            .join('\n'),
                          'all'
                        )
                      }
                      className="h-[24px] px-2 rounded-md border border-indigo-400/50 bg-white dark:bg-[#11192a] text-indigo-700 dark:text-indigo-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedRecAll ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedRecAll ? 'Copiat' : 'Copiază tot'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyToGenerator()}
                    className="h-[30px] px-2 rounded-lg border border-indigo-500/45 bg-indigo-100/80 hover:bg-indigo-200/80 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50 text-indigo-900 dark:text-indigo-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {appliedFlash === 'l2' ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Aplicat</span>
                      </>
                    ) : (
                      <span className="truncate">Trimite în selecție</span>
                    )}
                  </button>
                  {onOpenComparatie && (
                    <button
                      type="button"
                      onClick={() => handleSendToComparatie(reconstructResult.variants[0])}
                      disabled={reconstructResult.variants.length === 0}
                      className="h-[30px] px-2 rounded-lg border border-sky-500/45 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-950/70 text-sky-800 dark:text-sky-300 text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {appliedFlash === 'compare' ? 'Deschis' : 'Compară'}
                      </span>
                    </button>
                  )}
                </div>

                {reconstructResult.variants.length > 0 ? (
                  <div className="max-h-[168px] overflow-y-auto thin-scrollbar divide-y divide-indigo-200/50 dark:divide-indigo-900/50 rounded-lg border border-indigo-200/70 dark:border-indigo-800/50 bg-white/90 dark:bg-[#11192a]">
                    {reconstructResult.variants.map((v, idx) => (
                      <div
                        key={v.mainNumbers.join('-')}
                        className="px-2 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-num"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white tracking-tight">
                            {v.mainNumbers.map((n) => String(n).padStart(2, '0')).join(' ')}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            BΣ{v.bDigitSum} · VAΣ{v.absRoot} · L1Σ{v.l1Sum} · L3Σ{v.l3Sum}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyText(v.mainNumbers.join(' '), idx)}
                          aria-label={`Copiază varianta ${v.mainNumbers.join(' ')}`}
                          className="h-[24px] px-1.5 rounded-md border border-slate-300 dark:border-[#2a3b58] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1d2b44] inline-flex items-center shrink-0 cursor-pointer"
                        >
                          {copiedRecIdx === idx ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center py-1">
                    0 variante satisfac această combinație L2 + sume opționale.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
