import React from 'react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
} from '../types/eurojackpot';
import { getDrawMetrics, PARITY_META } from '../utils/eurojackpotMath';

interface DrawRulerRowProps {
  draw: Draw;
  drawNumber?: number;
  highlightedAdvancedRules?: AdvancedFilterRules;
  isActive?: boolean;
  onActivate?: (date: string) => void;
  onToggleAdvancedExactRule?: (key: AdvancedFilterRuleKey, value: number) => void;
}

export const DrawRulerRow: React.FC<DrawRulerRowProps> = React.memo(({
  draw,
  drawNumber,
  highlightedAdvancedRules,
  isActive = false,
  onActivate,
  onToggleAdvancedExactRule,
}) => {
  if (draw.mainNumbers.length !== 5) return null;

  const m = getDrawMetrics(draw);
  const sortedMain = [...draw.mainNumbers].sort((a, b) => a - b);
  const leftGap = sortedMain[0] - 1;
  const rightGap = 50 - sortedMain[4];
  const gaps = sortedMain.slice(1).map((n, i) => n - sortedMain[i]);
  const toPct = (v: number) => Math.max(0, Math.min(100, ((v - 1) / 49) * 100));
  const spanLeft = toPct(sortedMain[0]);
  const spanWidth = Math.max(0, toPct(sortedMain[4]) - spanLeft);

  const isAdvExactActive = (key: AdvancedFilterRuleKey, value: number): boolean => {
    const r = highlightedAdvancedRules?.[key];
    return Boolean(r && r.op === '=' && r.val.trim() === String(value));
  };

  const leftActive = isAdvExactActive('leftGap', leftGap);
  const rightActive = isAdvExactActive('rightGap', rightGap);

  const marginBtnCls = (active: boolean) =>
    `font-mono-num text-[10.5px] sm:text-[11px] font-semibold tabular-nums px-1 py-0 rounded border transition-colors select-none cursor-pointer leading-tight ${
      active
        ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
        : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-[#1a253a] dark:hover:text-slate-100'
    }`;

  return (
    <div
      data-draw-date={draw.date}
      data-active-card={isActive ? 'true' : undefined}
      onClick={() => onActivate?.(draw.date)}
      className={`flex items-center gap-1.5 px-1.5 sm:px-2 py-0.5 min-h-[22px] transition-colors cursor-pointer ${
        isActive
          ? 'bg-sky-500/12 dark:bg-sky-400/15'
          : 'odd:bg-transparent even:bg-slate-900/[0.03] dark:even:bg-white/[0.025] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.04]'
      }`}
    >
      {/* Fixed-width #ID column */}
      <span
        title={`${draw.date}${drawNumber !== undefined ? ` · #${drawNumber}` : ''}`}
        className="w-[46px] sm:w-[50px] shrink-0 flex"
      >
        <span
          className={`w-full inline-flex items-center justify-center rounded-md border py-[3px] font-mono-num text-[10px] sm:text-[10.5px] leading-none tabular-nums select-none transition-colors ${
            isActive
              ? 'bg-sky-500 text-white border-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400 font-bold'
              : 'bg-slate-100/90 text-slate-600 border-slate-200/70 dark:bg-[#1a253a]/90 dark:text-slate-400 dark:border-[#26354f]/80 font-semibold'
          }`}
        >
          {drawNumber !== undefined ? `#${drawNumber}` : draw.date.slice(0, 5)}
        </span>
      </span>

      {/* Fixed-width left margin column so all 1–50 tracks align vertically */}
      <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-end">
        {onToggleAdvancedExactRule ? (
          <button
            type="button"
            aria-pressed={leftActive}
            onClick={(e) => {
              e.stopPropagation();
              onActivate?.(draw.date);
              onToggleAdvancedExactRule('leftGap', leftGap);
            }}
            title={`Filtrează după Gol stânga = ${leftGap} (${sortedMain[0]} − 1)`}
            className={marginBtnCls(leftActive)}
          >
            ← {leftGap}
          </button>
        ) : (
          <span
            title={`Gol stânga: ${sortedMain[0]} − 1 = ${leftGap}`}
            className="font-mono-num text-[10.5px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums select-none leading-tight"
          >
            ← {leftGap}
          </span>
        )}
      </span>

      {/* 1–50 Ruler track matching DrawCard exactly */}
      <div
        className="relative flex-1 h-3.5 flex items-center min-w-0"
        title={`${draw.date}${drawNumber !== undefined ? ` #${drawNumber}` : ''} · ${sortedMain.join('–')}`}
      >
        <div className="relative w-full h-1.5 rounded-full bg-slate-200/90 dark:bg-slate-700/75 overflow-hidden">
          <div
            className="absolute top-0 bottom-0 bg-blue-500/80 dark:bg-sky-400/80 rounded-full"
            style={{ left: `${spanLeft}%`, width: `${spanWidth}%` }}
          />
        </div>
        {sortedMain.map((n, idx) => {
          const origIdx = draw.mainNumbers.indexOf(n);
          const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
          const meta = PARITY_META[info.category];
          const prevGap = idx > 0 ? gaps[idx - 1] : null;
          const nextGap = idx < 4 ? gaps[idx] : null;
          const tip = [
            `Bila ${n} (${info.category})`,
            prevGap !== null ? `pas ← ${prevGap}` : `gol stânga ${leftGap}`,
            nextGap !== null ? `pas → ${nextGap}` : `gol dreapta ${rightGap}`,
          ].join(' · ');
          return (
            <span
              key={`rr-${n}-${idx}`}
              title={tip}
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ${meta.bgClass} ring-[1.5px] ring-white dark:ring-[#131c2e] shadow-2xs`}
              style={{ left: `${toPct(n)}%`, zIndex: idx + 1 }}
            />
          );
        })}
      </div>

      {/* Fixed-width right margin column so all 1–50 tracks align vertically */}
      <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-start">
        {onToggleAdvancedExactRule ? (
          <button
            type="button"
            aria-pressed={rightActive}
            onClick={(e) => {
              e.stopPropagation();
              onActivate?.(draw.date);
              onToggleAdvancedExactRule('rightGap', rightGap);
            }}
            title={`Filtrează după Gol dreapta = ${rightGap} (50 − ${sortedMain[4]})`}
            className={marginBtnCls(rightActive)}
          >
            {rightGap} →
          </button>
        ) : (
          <span
            title={`Gol dreapta: 50 − ${sortedMain[4]} = ${rightGap}`}
            className="font-mono-num text-[10.5px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums select-none leading-tight"
          >
            {rightGap} →
          </span>
        )}
      </span>
    </div>
  );
});
