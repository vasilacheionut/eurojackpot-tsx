import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Radio,
  Target,
} from 'lucide-react';
import type { Draw } from '../types/eurojackpot';
import { getDrawMetrics } from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface ComparatieTabProps {
  allDraws: Draw[];
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  liveMain: number[];
  liveEuro: number[];
}

function uniqueSorted(values: number[]): number[] {
  return Array.from(new Set(values)).sort((a, b) => a - b);
}

function intersect(a: number[], b: number[]): number[] {
  const setB = new Set(b);
  return uniqueSorted(a.filter((v) => setB.has(v)));
}

function formatShortDate(date: string): string {
  return date.slice(0, 5);
}

function formatDrawLine(label: string, draw: Draw): string {
  const main = [...draw.mainNumbers].sort((a, b) => a - b).join(', ');
  const euro = [...draw.euroNumbers].sort((a, b) => a - b).join(', ');
  return `${label} (${draw.date}): ${main} + ${euro}`;
}

export const ComparatieTab: React.FC<ComparatieTabProps> = ({
  allDraws,
  cutoffDraw,
  nextTargetDraw,
  liveMain,
  liveEuro,
}) => {
  const [view, setView] = useState<'live' | 'target' | 'both'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'both' : 'live'
  );
  const [selectedPanel, setSelectedPanel] = useState<'live' | 'target'>('live');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  // Explicit user overrides (null = follow Istoric / Generator live selection automatically)
  const [manualLeftDate, setManualLeftDate] = useState<string | null>(null);
  const [manualRightDate, setManualRightDate] = useState<string | null>(null);

  // When cutoff/simulation date changes in the global Istoric bar, reset manual overrides
  const cutoffDateKey = cutoffDraw?.date ?? '';
  const targetDateKey = nextTargetDraw?.date ?? '';
  useEffect(() => {
    setManualLeftDate(null);
    setManualRightDate(null);
  }, [cutoffDateKey, targetDateKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const customLiveDraw: Draw | null = useMemo(() => {
    if (liveMain.length !== 5 || liveEuro.length !== 2) return null;
    const sortedMain = [...liveMain].sort((a, b) => a - b);
    const sortedEuro = [...liveEuro].sort((a, b) => a - b);
    const match = allDraws.find((d) => {
      const dm = [...d.mainNumbers].sort((a, b) => a - b);
      const de = [...d.euroNumbers].sort((a, b) => a - b);
      return (
        dm.every((n, i) => n === sortedMain[i]) &&
        de.every((n, i) => n === sortedEuro[i])
      );
    });
    if (match) return match;
    return {
      date: 'Live',
      year: new Date().getFullYear(),
      mainNumbers: sortedMain,
      euroNumbers: sortedEuro,
    };
  }, [allDraws, liveMain, liveEuro]);

  const leftDraw: Draw | null = useMemo(() => {
    if (manualLeftDate) {
      const found = allDraws.find((d) => d.date === manualLeftDate);
      if (found) return found;
    }
    return customLiveDraw ?? cutoffDraw ?? allDraws[0] ?? null;
  }, [manualLeftDate, allDraws, customLiveDraw, cutoffDraw]);

  const rightDraw: Draw | null = useMemo(() => {
    if (manualRightDate) {
      const found = allDraws.find((d) => d.date === manualRightDate);
      if (found) return found;
    }
    if (nextTargetDraw) return nextTargetDraw;
    // Outside Simulare, default right panel to the draw immediately preceding leftDraw
    if (leftDraw && allDraws.length > 1) {
      const idx = allDraws.findIndex((d) => d.date === leftDraw.date);
      if (idx >= 0 && idx + 1 < allDraws.length) return allDraws[idx + 1];
      return allDraws[0].date === leftDraw.date ? allDraws[1] : allDraws[0];
    }
    return allDraws[0] ?? null;
  }, [manualRightDate, allDraws, nextTargetDraw, leftDraw]);

  const leftIndex = useMemo(
    () => (leftDraw ? allDraws.findIndex((d) => d.date === leftDraw.date) : -1),
    [allDraws, leftDraw]
  );
  const rightIndex = useMemo(
    () => (rightDraw ? allDraws.findIndex((d) => d.date === rightDraw.date) : -1),
    [allDraws, rightDraw]
  );

  const leftDrawNumber = leftIndex >= 0 ? allDraws.length - leftIndex : undefined;
  const rightDrawNumber = rightIndex >= 0 ? allDraws.length - rightIndex : undefined;

  const commonHighlights = useMemo(() => {
    if (!leftDraw || !rightDraw) {
      return {
        main: [] as number[],
        euro: [] as number[],
        l1: [] as number[],
        l2: [] as number[],
        l3: [] as number[],
        matchText: null as string | null,
      };
    }
    const lm = getDrawMetrics(leftDraw);
    const rm = getDrawMetrics(rightDraw);
    const main = intersect(leftDraw.mainNumbers, rightDraw.mainNumbers);
    const euro = intersect(leftDraw.euroNumbers, rightDraw.euroNumbers);
    const l1 = intersect(lm.line1, rm.line1);
    const l2 = intersect(lm.line2, rm.line2);
    const l3 = intersect(lm.line3, rm.line3);
    return {
      main,
      euro,
      l1,
      l2,
      l3,
      matchText: `${main.length}+${euro.length}`,
    };
  }, [leftDraw, rightDraw]);

  const handleCopy = () => {
    if (!leftDraw && !rightDraw) return;
    const lines: string[] = [];
    if (leftDraw) lines.push(formatDrawLine('Live', leftDraw));
    if (rightDraw) {
      lines.push(
        formatDrawLine(nextTargetDraw && rightDraw.date === nextTargetDraw.date ? 'Țintă reală' : 'Comparație', rightDraw)
      );
    }
    if (commonHighlights.matchText) {
      lines.push(`Potriviri comune: ${commonHighlights.matchText}`);
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const stepLeft = (delta: number) => {
    if (allDraws.length === 0) return;
    const base = leftIndex >= 0 ? leftIndex : 0;
    const nextIdx = Math.max(0, Math.min(allDraws.length - 1, base + delta));
    setManualLeftDate(allDraws[nextIdx].date);
    setSelectedPanel('live');
  };

  const stepRight = (delta: number) => {
    if (allDraws.length === 0) return;
    const base = rightIndex >= 0 ? rightIndex : 0;
    const nextIdx = Math.max(0, Math.min(allDraws.length - 1, base + delta));
    setManualRightDate(allDraws[nextIdx].date);
    setSelectedPanel('target');
  };

  const showLeft = view === 'live' || view === 'both';
  const showRight = view === 'target' || view === 'both';
  const isBoth = view === 'both';

  const leftShortDate = leftDraw && leftDraw.date !== 'Live' ? formatShortDate(leftDraw.date) : null;
  const rightShortDate = rightDraw ? formatShortDate(rightDraw.date) : null;
  const isSimTarget = Boolean(nextTargetDraw && rightDraw?.date === nextTargetDraw.date);

  return (
    <section
      aria-label="Comparație față în față Live și Țintă"
      className="rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white/85 dark:bg-[#0f172a]/90 shadow-xs overflow-hidden"
    >
      {/* Simplified Header Bar (matches Generator's Live / Țintă / Ambele strip) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-slate-50/90 dark:bg-[#101829] ${
          !isCollapsed ? 'border-b border-slate-200/80 dark:border-[#22304a]' : ''
        }`}
      >
        <div
          role="tablist"
          aria-label="Alege panourile afișate"
          className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'live'}
            onClick={() => {
              setView('live');
              setSelectedPanel('live');
              setIsCollapsed(false);
            }}
            className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'live'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span>Live{leftShortDate ? ` ${leftShortDate}` : ''}</span>
            {commonHighlights.matchText && (
              <span
                className={`font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md leading-none ${
                  view === 'live'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {commonHighlights.matchText}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={view === 'target'}
            onClick={() => {
              setView('target');
              setSelectedPanel('target');
              setIsCollapsed(false);
            }}
            className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'target'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300'
            }`}
          >
            <Target className="w-3.5 h-3.5 shrink-0" />
            <span>Țintă{rightShortDate ? ` ${rightShortDate}` : ''}</span>
            {commonHighlights.matchText && (
              <span
                className={`font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md leading-none ${
                  view === 'target'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {commonHighlights.matchText}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={view === 'both'}
            onClick={() => {
              setView('both');
              setIsCollapsed(false);
            }}
            className={`hidden lg:inline-flex min-h-[32px] px-2.5 rounded-lg text-xs font-bold items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'both'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300'
            }`}
          >
            <span>Ambele</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!leftDraw && !rightDraw}
            className="h-[34px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Copiat</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span>Copiază</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((v) => !v)}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Arată panourile de comparație' : 'Ascunde panourile de comparație'}
            title={isCollapsed ? 'Arată panourile' : 'Restrânge panourile'}
            className="h-[34px] w-[34px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronUp className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Side-by-side Simplified Comparison Cards */}
      {!isCollapsed && (
        <div
          className={
            isBoth
              ? 'p-2.5 sm:p-3.5 grid grid-cols-1 lg:grid-cols-2 gap-3'
              : 'p-2.5 sm:p-3.5'
          }
        >
          {showLeft && (
            <div
              onPointerDownCapture={() => setSelectedPanel('live')}
              className={`rounded-xl p-3 sm:p-4 flex flex-col gap-3 items-center transition-[border-color,box-shadow,background-color] duration-200 ${
                isBoth && selectedPanel === 'live'
                  ? 'border border-emerald-400 dark:border-emerald-300 bg-emerald-50/55 dark:bg-emerald-950/25 ring-2 ring-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.42)]'
                  : 'border border-emerald-500/35 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/10 hover:border-emerald-500/60'
              }`}
            >
              {/* Minimal draw picker row */}
              {allDraws.length > 0 && (
                <div className="w-full max-w-[460px] flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepLeft(1)}
                    disabled={leftIndex >= allDraws.length - 1}
                    aria-label="Extragerea anterioară (Live)"
                    className="h-[34px] w-[34px] rounded-xl border border-emerald-500/40 bg-white/85 dark:bg-[#131c2e]/90 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 inline-flex items-center justify-center disabled:opacity-40 shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <select
                    aria-label="Alege extragerea pentru panoul Live"
                    value={leftIndex >= 0 ? leftDraw!.date : ''}
                    onChange={(e) => {
                      setManualLeftDate(e.target.value || null);
                      setSelectedPanel('live');
                    }}
                    className="h-[34px] flex-1 min-w-0 px-2.5 rounded-xl border border-emerald-500/40 bg-white/85 dark:bg-[#131c2e]/90 text-[12.5px] font-bold font-mono-num text-emerald-900 dark:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 cursor-pointer"
                  >
                    {leftIndex < 0 && leftDraw && (
                      <option value="">Selecție live curentă</option>
                    )}
                    {allDraws.map((d, idx) => (
                      <option key={`l-${d.date}`} value={d.date}>
                        #{allDraws.length - idx} · {d.date}
                        {idx === 0 ? ' · Ultima' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => stepLeft(-1)}
                    disabled={leftIndex <= 0}
                    aria-label="Extragerea următoare (Live)"
                    className="h-[34px] w-[34px] rounded-xl border border-emerald-500/40 bg-white/85 dark:bg-[#131c2e]/90 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 inline-flex items-center justify-center disabled:opacity-40 shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {leftDraw ? (
                <div className="w-full max-w-[460px]">
                  <DrawCard
                    draw={leftDraw}
                    drawNumber={leftDrawNumber}
                    highlightedNumbers={commonHighlights.main}
                    highlightedEuroNumbers={commonHighlights.euro}
                    highlightedLine1Diffs={commonHighlights.l1}
                    highlightedLine2Diffs={commonHighlights.l2}
                    highlightedLine3Diffs={commonHighlights.l3}
                  />
                </div>
              ) : (
                <p className="py-10 text-sm text-slate-500 dark:text-slate-400">
                  Nicio extragere disponibilă.
                </p>
              )}
            </div>
          )}

          {showRight && (
            <div
              onPointerDownCapture={() => setSelectedPanel('target')}
              className={`rounded-xl p-3 sm:p-4 flex flex-col gap-3 items-center transition-[border-color,box-shadow,background-color] duration-200 ${
                isBoth && selectedPanel === 'target'
                  ? 'border border-amber-400 dark:border-amber-300 bg-amber-50/55 dark:bg-amber-950/25 ring-2 ring-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.42)]'
                  : 'border border-amber-400/45 dark:border-amber-500/35 bg-amber-50/30 dark:bg-amber-950/10 hover:border-amber-400/75'
              }`}
            >
              {/* Minimal draw picker row */}
              {allDraws.length > 0 && (
                <div className="w-full max-w-[460px] flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepRight(1)}
                    disabled={rightIndex >= allDraws.length - 1}
                    aria-label="Extragerea anterioară (Țintă)"
                    className="h-[34px] w-[34px] rounded-xl border border-amber-500/40 bg-white/85 dark:bg-[#131c2e]/90 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 inline-flex items-center justify-center disabled:opacity-40 shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <select
                    aria-label="Alege extragerea pentru panoul Țintă"
                    value={rightIndex >= 0 ? rightDraw!.date : ''}
                    onChange={(e) => {
                      setManualRightDate(e.target.value || null);
                      setSelectedPanel('target');
                    }}
                    className="h-[34px] flex-1 min-w-0 px-2.5 rounded-xl border border-amber-500/40 bg-white/85 dark:bg-[#131c2e]/90 text-[12.5px] font-bold font-mono-num text-amber-900 dark:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50 cursor-pointer"
                  >
                    {allDraws.map((d, idx) => (
                      <option key={`r-${d.date}`} value={d.date}>
                        #{allDraws.length - idx} · {d.date}
                        {isSimTarget && nextTargetDraw?.date === d.date
                          ? ' · Țintă'
                          : idx === 0
                            ? ' · Ultima'
                            : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => stepRight(-1)}
                    disabled={rightIndex <= 0}
                    aria-label="Extragerea următoare (Țintă)"
                    className="h-[34px] w-[34px] rounded-xl border border-amber-500/40 bg-white/85 dark:bg-[#131c2e]/90 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 inline-flex items-center justify-center disabled:opacity-40 shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {rightDraw ? (
                <div className="w-full max-w-[460px]">
                  <DrawCard
                    draw={rightDraw}
                    drawNumber={rightDrawNumber}
                    highlightedNumbers={commonHighlights.main}
                    highlightedEuroNumbers={commonHighlights.euro}
                    highlightedLine1Diffs={commonHighlights.l1}
                    highlightedLine2Diffs={commonHighlights.l2}
                    highlightedLine3Diffs={commonHighlights.l3}
                  />
                </div>
              ) : (
                <p className="py-10 text-sm text-slate-500 dark:text-slate-400">
                  Nicio extragere disponibilă.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
