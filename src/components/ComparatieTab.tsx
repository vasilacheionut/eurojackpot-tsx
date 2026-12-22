import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  Target,
} from 'lucide-react';
import type { Draw } from '../types/eurojackpot';
import { getDrawMetrics } from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface ComparatieTabProps {
  allDraws: Draw[];
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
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
}) => {
  const [view, setView] = useState<'istoric' | 'viitor' | 'both'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'both' : 'istoric'
  );
  const [selectedPanel, setSelectedPanel] = useState<'istoric' | 'viitor'>('istoric');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Always preserve chronological order: Istoric (left, older) -> Viitor (right, newer)
  // - Simulare ON:  Istoric = cutoffDraw, Viitor = nextTargetDraw
  // - Simulare OFF: Istoric = previous draw, Viitor = latest draw (cutoffDraw)
  const { istoricDraw, viitorDraw } = useMemo(() => {
    if (allDraws.length === 0) {
      return { istoricDraw: null as Draw | null, viitorDraw: null as Draw | null };
    }
    if (nextTargetDraw && cutoffDraw) {
      return { istoricDraw: cutoffDraw, viitorDraw: nextTargetDraw };
    }
    const baseDraw = cutoffDraw ?? allDraws[0];
    const baseIdx = allDraws.findIndex((d) => d.date === baseDraw.date);
    if (baseIdx >= 0 && baseIdx + 1 < allDraws.length) {
      return { istoricDraw: allDraws[baseIdx + 1], viitorDraw: baseDraw };
    }
    return { istoricDraw: baseDraw, viitorDraw: allDraws[0] ?? baseDraw };
  }, [allDraws, cutoffDraw, nextTargetDraw]);

  const istoricIndex = useMemo(
    () => (istoricDraw ? allDraws.findIndex((d) => d.date === istoricDraw.date) : -1),
    [allDraws, istoricDraw]
  );
  const viitorIndex = useMemo(
    () => (viitorDraw ? allDraws.findIndex((d) => d.date === viitorDraw.date) : -1),
    [allDraws, viitorDraw]
  );

  const istoricDrawNumber = istoricIndex >= 0 ? allDraws.length - istoricIndex : undefined;
  const viitorDrawNumber = viitorIndex >= 0 ? allDraws.length - viitorIndex : undefined;

  const commonHighlights = useMemo(() => {
    if (!istoricDraw || !viitorDraw) {
      return {
        main: [] as number[],
        euro: [] as number[],
        l1: [] as number[],
        l2: [] as number[],
        l3: [] as number[],
        matchText: null as string | null,
      };
    }
    const im = getDrawMetrics(istoricDraw);
    const vm = getDrawMetrics(viitorDraw);
    const main = intersect(istoricDraw.mainNumbers, viitorDraw.mainNumbers);
    const euro = intersect(istoricDraw.euroNumbers, viitorDraw.euroNumbers);
    const l1 = intersect(im.line1, vm.line1);
    const l2 = intersect(im.line2, vm.line2);
    const l3 = intersect(im.line3, vm.line3);
    return {
      main,
      euro,
      l1,
      l2,
      l3,
      matchText: `${main.length}+${euro.length}`,
    };
  }, [istoricDraw, viitorDraw]);

  const handleCopy = () => {
    if (!istoricDraw && !viitorDraw) return;
    const lines: string[] = [];
    if (istoricDraw) lines.push(formatDrawLine('Istoric', istoricDraw));
    if (viitorDraw) lines.push(formatDrawLine('Viitor', viitorDraw));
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

  const showIstoric = view === 'istoric' || view === 'both';
  const showViitor = view === 'viitor' || view === 'both';
  const isBoth = view === 'both';

  const istoricShortDate = istoricDraw ? formatShortDate(istoricDraw.date) : null;
  const viitorShortDate = viitorDraw ? formatShortDate(viitorDraw.date) : null;

  return (
    <section
      aria-label="Compară față în față Istoric și Viitor"
      className="rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white/85 dark:bg-[#0f172a]/90 shadow-xs overflow-hidden"
    >
      {/* Simplified Header Bar */}
      <div
        className={`flex flex-nowrap sm:flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 bg-slate-50/90 dark:bg-[#101829] ${
          !isCollapsed ? 'border-b border-slate-200/80 dark:border-[#22304a]' : ''
        }`}
      >
        <div
          role="tablist"
          aria-label="Alege panourile afișate"
          className="inline-flex flex-nowrap sm:flex-wrap items-center gap-0.5 sm:gap-1 p-0.5 rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e] min-w-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'istoric'}
            onClick={() => {
              setView('istoric');
              setSelectedPanel('istoric');
              setIsCollapsed(false);
            }}
            className={`min-h-[30px] sm:min-h-[32px] px-1.5 min-[390px]:px-2 sm:px-2.5 rounded-lg text-[11px] min-[390px]:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'istoric'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
            }`}
          >
            <History className="hidden sm:block w-3.5 h-3.5 shrink-0" />
            <span>Istoric{istoricShortDate ? ` ${istoricShortDate}` : ''}</span>
            {commonHighlights.matchText && (
              <span
                className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                  view === 'istoric'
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
            aria-selected={view === 'viitor'}
            onClick={() => {
              setView('viitor');
              setSelectedPanel('viitor');
              setIsCollapsed(false);
            }}
            className={`min-h-[30px] sm:min-h-[32px] px-1.5 min-[390px]:px-2 sm:px-2.5 rounded-lg text-[11px] min-[390px]:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              view === 'viitor'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300'
            }`}
          >
            <Target className="hidden sm:block w-3.5 h-3.5 shrink-0" />
            <span>Viitor{viitorShortDate ? ` ${viitorShortDate}` : ''}</span>
            {commonHighlights.matchText && (
              <span
                className={`font-mono-num tabular-nums text-[10px] sm:text-[11px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md leading-none ${
                  view === 'viitor'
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

        <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!istoricDraw && !viitorDraw}
            title={copied ? 'Copiat' : 'Copiază extragerile'}
            aria-label={copied ? 'Copiat' : 'Copiază extragerile'}
            className="h-[32px] w-[32px] sm:h-[34px] sm:w-auto sm:px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center sm:gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="hidden sm:inline">Copiat</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Copiază</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((v) => !v)}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Arată panourile de comparație' : 'Ascunde panourile de comparație'}
            title={isCollapsed ? 'Arată panourile' : 'Restrânge panourile'}
            className="h-[32px] w-[32px] sm:h-[34px] sm:w-[34px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronUp className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Side-by-side Clean Comparison Cards (driven solely by top Istoric bar) */}
      {!isCollapsed && (
        <div
          className={
            isBoth
              ? 'p-2.5 sm:p-3.5 grid grid-cols-1 lg:grid-cols-2 gap-3'
              : 'p-2.5 sm:p-3.5'
          }
        >
          {showIstoric && (
            <div
              onPointerDownCapture={() => setSelectedPanel('istoric')}
              className={`rounded-xl p-3 sm:p-4 flex flex-col items-center transition-[border-color,box-shadow,background-color] duration-200 ${
                isBoth && selectedPanel === 'istoric'
                  ? 'border border-emerald-400 dark:border-emerald-300 bg-emerald-50/55 dark:bg-emerald-950/25 ring-2 ring-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.42)]'
                  : 'border border-emerald-500/35 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/10 hover:border-emerald-500/60'
              }`}
            >
              {istoricDraw ? (
                <div className="w-full max-w-[460px]">
                  <DrawCard
                    draw={istoricDraw}
                    drawNumber={istoricDrawNumber}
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

          {showViitor && (
            <div
              onPointerDownCapture={() => setSelectedPanel('viitor')}
              className={`rounded-xl p-3 sm:p-4 flex flex-col items-center transition-[border-color,box-shadow,background-color] duration-200 ${
                isBoth && selectedPanel === 'viitor'
                  ? 'border border-amber-400 dark:border-amber-300 bg-amber-50/55 dark:bg-amber-950/25 ring-2 ring-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.42)]'
                  : 'border border-amber-400/45 dark:border-amber-500/35 bg-amber-50/30 dark:bg-amber-950/10 hover:border-amber-400/75'
              }`}
            >
              {viitorDraw ? (
                <div className="w-full max-w-[460px]">
                  <DrawCard
                    draw={viitorDraw}
                    drawNumber={viitorDrawNumber}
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
