import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  RotateCcw,
  Ruler,
  Sparkles,
} from 'lucide-react';
import type { Generator2Config } from '../types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  normalizeHeaderQuickFilters,
  normalizePositionalFilters,
} from '../utils/eurojackpotMath';
import {
  type L2ReconstructedVariant,
  reconstructVariantsFromL2,
} from '../utils/generator2Solver';

interface ReconstructieTabProps {
  config: Generator2Config;
  onChangeConfig: (next: Generator2Config) => void;
  onOpenGenerator: () => void;
  onOpenComparatie: () => void;
}

const L2_PRESETS: Array<{ label: string; value: string; hint: string }> = [
  { label: '1 14 14 12', value: '1 14 14 12', hint: 'S=41 · 9 var.' },
  { label: '1 1 1 1', value: '1 1 1 1', hint: 'S=4 · 46 var.' },
  { label: '46 1 1 1', value: '46 1 1 1', hint: 'S=49 · 1 var.' },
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

export const ReconstructieTab: React.FC<ReconstructieTabProps> = ({
  config,
  onChangeConfig,
  onOpenGenerator,
  onOpenComparatie,
}) => {
  const [l2Input, setL2Input] = useState('1 14 14 12');
  const [optBSum, setOptBSum] = useState('');
  const [optAbsRoot, setOptAbsRoot] = useState('');
  const [optL1Sum, setOptL1Sum] = useState('');
  const [optL3Sum, setOptL3Sum] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [downloadedFlash, setDownloadedFlash] = useState(false);
  const [appliedFlash, setAppliedFlash] = useState<'gen' | 'compare' | null>(null);

  const reconstructResult = useMemo(() => {
    const dists = parseL2Distances(l2Input);
    return reconstructVariantsFromL2(dists, {
      bDigitSum: parseOptionalInt(optBSum),
      absRoot: parseOptionalInt(optAbsRoot),
      l1Sum: parseOptionalInt(optL1Sum),
      l3Sum: parseOptionalInt(optL3Sum),
    });
  }, [l2Input, optBSum, optAbsRoot, optL1Sum, optL3Sum]);

  const l2Summary = useMemo(() => {
    const dists = parseL2Distances(l2Input);
    if (dists.length !== 4 || !dists.every((d) => Number.isInteger(d) && d > 0)) {
      return null;
    }
    const sum = dists[0] + dists[1] + dists[2] + dists[3];
    if (sum > 49) return null;
    return {
      sum,
      min: Math.min(...dists),
      max: Math.max(...dists),
      lipite: dists.filter((d) => d === 1).length,
    };
  }, [l2Input]);

  const hasOptFilters = Boolean(
    optBSum.trim() || optAbsRoot.trim() || optL1Sum.trim() || optL3Sum.trim()
  );

  const stepL2 = (delta: -1 | 1) => {
    const parsed = parseL2Distances(l2Input);
    const base =
      parsed.length === 4 && parsed.every((d) => Number.isInteger(d) && d > 0)
        ? [...parsed]
        : [1, 14, 14, 12];
    let sum = base[0] + base[1] + base[2] + base[3];
    if (sum > 49) {
      setL2Input('46 1 1 1');
      return;
    }
    if (delta > 0) {
      for (let i = 3; i >= 0; i--) {
        if (sum < 49) {
          base[i] += 1;
          sum += 1;
          break;
        } else if (base[i] > 1) {
          base[i] -= 1;
          sum -= 1;
        }
      }
    } else {
      for (let i = 3; i >= 0; i--) {
        if (base[i] > 1) {
          base[i] -= 1;
          break;
        }
      }
    }
    setL2Input(base.join(' '));
  };

  const clearOptFilters = () => {
    setOptBSum('');
    setOptAbsRoot('');
    setOptL1Sum('');
    setOptL3Sum('');
  };

  const handleCopyText = async (text: string, which: 'all' | number) => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (!copied) return;
    if (which === 'all') {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1400);
    } else {
      setCopiedIdx(which);
      window.setTimeout(() => setCopiedIdx(null), 1400);
    }
  };

  const handleDownloadTxt = (variants: L2ReconstructedVariant[]) => {
    if (variants.length === 0) return;
    const content = variants
      .map((v) => v.mainNumbers.map((n) => String(n).padStart(2, '0')).join(' '))
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'variante_l2_5_50.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadedFlash(true);
    window.setTimeout(() => setDownloadedFlash(false), 1400);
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

  const handleSendToGenerator = (variant?: L2ReconstructedVariant) => {
    onChangeConfig(buildConfigWithL2(variant));
    setAppliedFlash('gen');
    window.setTimeout(() => setAppliedFlash(null), 1200);
    onOpenGenerator();
  };

  const handleSendToComparatie = (variant?: L2ReconstructedVariant) => {
    onChangeConfig(buildConfigWithL2(variant));
    setAppliedFlash('compare');
    window.setTimeout(() => setAppliedFlash(null), 1200);
    onOpenComparatie();
  };

  const inputCls =
    'w-full h-[38px] px-2.5 sm:px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#0f1728] text-slate-900 dark:text-slate-100 font-mono-num text-[13px] sm:text-[13.5px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
  const optInputCls =
    'w-full h-[34px] sm:h-[38px] px-1 sm:px-2.5 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#0f1728] text-slate-900 dark:text-slate-100 font-mono-num text-[12.5px] sm:text-[13.5px] font-bold text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & Controls Card */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e] shadow-sm p-3 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-300/60 dark:border-indigo-700/50 flex items-center justify-center shrink-0">
              <Ruler className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-[18px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                Reconstrucție L2 → Variante
              </h1>
              <p className="text-[11.5px] sm:text-[12px] text-slate-500 dark:text-slate-400 leading-snug">
                Introdu cele 4 distanțe L2 pentru a lista toate variantele exacte (n₁ = 1..50).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 w-full sm:w-auto">
            {L2_PRESETS.map((preset) => {
              const isActive = l2Input.trim() === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setL2Input(preset.value)}
                  title={preset.hint}
                  className={`h-[28px] sm:h-[30px] px-1.5 sm:px-2.5 rounded-lg border font-mono-num text-[11px] sm:text-[11.5px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-indigo-300/70 dark:border-indigo-700/60 bg-indigo-50/70 dark:bg-indigo-950/35 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/70'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          {/* L2 input with arrows */}
          <div className="lg:col-span-5 space-y-1">
            <label className="block text-[11px] sm:text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
              Cele 4 distanțe L2 (d1 d2 d3 d4)
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepL2(-1)}
                aria-label="Scade L2"
                title="Pas L2 anterior"
                className="h-[38px] w-[36px] sm:w-[38px] shrink-0 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#0f1728] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1d2b44] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={l2Input}
                onChange={(e) => setL2Input(e.target.value)}
                placeholder="ex: 1 14 14 12"
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => stepL2(1)}
                aria-label="Crește L2"
                title="Pas L2 următor"
                className="h-[38px] w-[36px] sm:w-[38px] shrink-0 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#0f1728] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1d2b44] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>
            </div>
          </div>

          {/* Optional sums */}
          <div className="lg:col-span-7 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                Filtre opționale
              </span>
              {hasOptFilters && (
                <button
                  type="button"
                  onClick={clearOptFilters}
                  className="h-[22px] px-2 rounded-md border border-rose-400/50 bg-rose-50 text-rose-700 dark:bg-rose-950/35 dark:text-rose-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Curăță</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              <label className="space-y-0.5 min-w-0">
                <span className="block text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  B Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="opt."
                  aria-label="B Σ opțional"
                  value={optBSum}
                  onChange={(e) => setOptBSum(e.target.value)}
                  className={optInputCls}
                />
              </label>
              <label className="space-y-0.5 min-w-0">
                <span className="block text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  VA Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={9}
                  placeholder="1–9"
                  aria-label="VA Σ opțional"
                  value={optAbsRoot}
                  onChange={(e) => setOptAbsRoot(e.target.value)}
                  className={optInputCls}
                />
              </label>
              <label className="space-y-0.5 min-w-0">
                <span className="block text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  L1 Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="opt."
                  aria-label="L1 Σ opțional"
                  value={optL1Sum}
                  onChange={(e) => setOptL1Sum(e.target.value)}
                  className={optInputCls}
                />
              </label>
              <label className="space-y-0.5 min-w-0">
                <span className="block text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  L3 Σ
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="opt."
                  aria-label="L3 Σ opțional"
                  value={optL3Sum}
                  onChange={(e) => setOptL3Sum(e.target.value)}
                  className={optInputCls}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Formula note */}
        <p className="text-[10.5px] sm:text-[11px] leading-snug text-slate-500 dark:text-slate-400">
          <strong className="text-slate-700 dark:text-slate-200">L1 Σ</strong> (cu zero în față) ·{' '}
          <strong className="text-slate-700 dark:text-slate-200">L3 Σ</strong> (fără zero) ·{' '}
          <strong className="text-slate-700 dark:text-slate-200">VA Σ</strong> = rădăcina 1–9 a sumei{' '}
          <strong className="text-slate-700 dark:text-slate-200">B Σ</strong>.
        </p>

        {!reconstructResult.validInput && (
          <div className="rounded-xl border border-rose-400/50 bg-rose-50/80 dark:bg-rose-950/35 px-3 py-2 text-[12px] font-semibold text-rose-700 dark:text-rose-300">
            {reconstructResult.error}
          </div>
        )}

        {/* Stats Strip */}
        {reconstructResult.validInput && l2Summary && (
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-center font-mono-num">
            <div className="min-w-0 px-1 py-1.5 sm:px-2 sm:py-2 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50/80 dark:bg-[#0f1728] flex flex-col justify-center">
              <div className="text-[9.5px] sm:text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                <span className="sm:hidden">Suma</span>
                <span className="hidden sm:inline">Suma S</span>
              </div>
              <div className="text-[13.5px] sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight mt-0.5 whitespace-nowrap">
                {l2Summary.sum}
              </div>
            </div>
            <div className="min-w-0 px-1 py-1.5 sm:px-2 sm:py-2 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50/80 dark:bg-[#0f1728] flex flex-col justify-center">
              <div className="text-[9.5px] sm:text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                <span className="sm:hidden">Max</span>
                <span className="hidden sm:inline">Max teo.</span>
              </div>
              <div className="text-[13.5px] sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight mt-0.5 whitespace-nowrap">
                {reconstructResult.totalByL2}
              </div>
            </div>
            <div className="min-w-0 px-1 py-1.5 sm:px-2 sm:py-2 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50/80 dark:bg-[#0f1728] flex flex-col justify-center">
              <div className="text-[9.5px] sm:text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                Min/Max
              </div>
              <div className="text-[13px] sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight mt-0.5 whitespace-nowrap">
                {l2Summary.min}/{l2Summary.max}
              </div>
            </div>
            <div className="min-w-0 px-1 py-1.5 sm:px-2 sm:py-2 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50/80 dark:bg-[#0f1728] flex flex-col justify-center">
              <div className="text-[9.5px] sm:text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
                Lipite
              </div>
              <div className="text-[13.5px] sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight mt-0.5 whitespace-nowrap">
                {l2Summary.lipite}
              </div>
            </div>
            <div className="min-w-0 px-1 py-1.5 sm:px-2 sm:py-2 rounded-xl border border-indigo-400/70 dark:border-indigo-600/70 bg-indigo-50 dark:bg-indigo-950/50 flex flex-col justify-center">
              <div className="text-[9.5px] sm:text-[10px] font-bold text-indigo-600 dark:text-indigo-300 whitespace-nowrap truncate">
                <span className="sm:hidden">Potr.</span>
                <span className="hidden sm:inline">Potrivite</span>
              </div>
              <div className="text-[13.5px] sm:text-[15px] font-extrabold text-indigo-700 dark:text-indigo-200 leading-tight mt-0.5 whitespace-nowrap">
                {reconstructResult.variants.length}
              </div>
            </div>
          </div>
        )}

        {/* Primary Action Bar */}
        {reconstructResult.validInput && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={reconstructResult.variants.length === 0}
              onClick={() =>
                handleCopyText(
                  reconstructResult.variants
                    .map((v) => v.mainNumbers.map((n) => String(n).padStart(2, '0')).join(' '))
                    .join('\n'),
                  'all'
                )
              }
              className="h-[36px] px-2 sm:px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#0f1728] hover:bg-slate-50 dark:hover:bg-[#1a263e] text-slate-800 dark:text-slate-100 text-[11.5px] sm:text-[12px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
              <span>{copiedAll ? 'Copiat' : 'Copiază tot'}</span>
            </button>

            <button
              type="button"
              disabled={reconstructResult.variants.length === 0}
              onClick={() => handleDownloadTxt(reconstructResult.variants)}
              className="h-[36px] px-2 sm:px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#0f1728] hover:bg-slate-50 dark:hover:bg-[#1a263e] text-slate-800 dark:text-slate-100 text-[11.5px] sm:text-[12px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              {downloadedFlash ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <Download className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{downloadedFlash ? 'Descărcat' : 'Descarcă .txt'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSendToGenerator()}
              className="h-[36px] px-2 sm:px-3 rounded-xl border border-indigo-500/50 bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] sm:text-[12px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              {appliedFlash === 'gen' ? (
                <span>Trimis</span>
              ) : (
                <>
                  <span className="sm:hidden">În Generator</span>
                  <span className="hidden sm:inline">Trimite în Generator</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={reconstructResult.variants.length === 0}
              onClick={() => handleSendToComparatie(reconstructResult.variants[0])}
              className="h-[36px] px-2 sm:px-3 rounded-xl border border-sky-500/50 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/45 dark:hover:bg-sky-950/75 text-sky-800 dark:text-sky-300 text-[11.5px] sm:text-[12px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              <span>{appliedFlash === 'compare' ? 'Deschis' : 'Compară #1'}</span>
            </button>
          </div>
        )}
      </section>

      {/* Results Grid */}
      {reconstructResult.validInput && (
        <section className="rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e] shadow-sm p-3 sm:p-5 space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] sm:text-[13.5px] font-bold text-slate-800 dark:text-slate-100">
              Variante rezultate ({reconstructResult.variants.length} / {reconstructResult.totalByL2})
            </h2>
            <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
              n₁ = 1..{reconstructResult.totalByL2}
            </span>
          </div>

          {reconstructResult.variants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5">
              {reconstructResult.variants.map((v, idx) => (
                <article
                  key={v.mainNumbers.join('-')}
                  className="rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#0f1728] p-2.5 sm:p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-num text-[11px] font-bold text-slate-400 dark:text-slate-500 shrink-0 w-5 sm:w-6">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                      {v.mainNumbers.map((num) => (
                        <span
                          key={num}
                          className="w-[28px] h-[28px] sm:w-[30px] sm:h-[30px] rounded-full bg-blue-600 dark:bg-sky-600 text-white font-mono-num text-[11.5px] sm:text-[12px] font-extrabold inline-flex items-center justify-center shadow-xs"
                        >
                          {num}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/70 dark:border-[#22304a]">
                    <div className="flex items-center gap-1 sm:gap-1.5 font-mono-num text-[10px] sm:text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 flex-wrap">
                      <span className="px-1 sm:px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-[#1a263e]">BΣ{v.bDigitSum}</span>
                      <span className="px-1 sm:px-1.5 py-0.5 rounded bg-teal-100/80 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                        VAΣ{v.absRoot}
                      </span>
                      <span className="px-1 sm:px-1.5 py-0.5 rounded bg-violet-100/80 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                        L1Σ{v.l1Sum}
                      </span>
                      <span className="px-1 sm:px-1.5 py-0.5 rounded bg-amber-100/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        L3Σ{v.l3Sum}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyText(v.mainNumbers.join(' '), idx)}
                        aria-label={`Copiază varianta ${v.mainNumbers.join(' ')}`}
                        title="Copiază"
                        className="h-[26px] w-[26px] rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1d2b44] inline-flex items-center justify-center cursor-pointer"
                      >
                        {copiedIdx === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendToGenerator(v)}
                        aria-label={`Trimite varianta ${v.mainNumbers.join(' ')} în Generator`}
                        title="Trimite în Generator"
                        className="h-[26px] w-[26px] rounded-lg border border-indigo-400/50 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendToComparatie(v)}
                        aria-label={`Compară varianta ${v.mainNumbers.join(' ')}`}
                        title="Compară"
                        className="h-[26px] w-[26px] rounded-lg border border-sky-400/50 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 inline-flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#2a3b58] py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">
              0 variante satisfac această combinație L2 și filtrele opționale introduse.
            </div>
          )}
        </section>
      )}
    </div>
  );
};
