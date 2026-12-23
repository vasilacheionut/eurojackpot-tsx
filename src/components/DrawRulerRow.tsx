import React from 'react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  Draw,
} from '../types/eurojackpot';
import { getDrawMetrics, PARITY_META } from '../utils/eurojackpotMath';
import {
  computeBlockSeparatorGaps,
  type BlockGapFilter,
  type BlockGapLayer,
  type BlockGapSide,
} from '../hooks/useExtrageriFilters';
import type {
  RulerEliminatedMode,
  RulerMatrixCells,
  RulerNumbersMode,
  RulerType,
} from './SettingsModal';

const LEFT_HALF_NUMS = Array.from({ length: 25 }, (_, i) => i + 1);
const RIGHT_HALF_NUMS = Array.from({ length: 25 }, (_, i) => i + 26);
const LEFT_HALF_MID_NUMS = LEFT_HALF_NUMS.filter((n) => n % 5 !== 1 && n % 5 !== 0);
const RIGHT_HALF_MID_NUMS = RIGHT_HALF_NUMS.filter((n) => n % 5 !== 1 && n % 5 !== 0);
const LEFT_HALF_CENTER_NUMS = LEFT_HALF_NUMS.filter((n) => n % 5 === 3);
const RIGHT_HALF_CENTER_NUMS = RIGHT_HALF_NUMS.filter((n) => n % 5 === 3);
const LEFT_DIVIDERS: Array<{ key: string; style: React.CSSProperties }> = [
  { key: '0', style: { left: '0%' } },
  { key: '20', style: { left: '20%' } },
  { key: '40', style: { left: '40%' } },
  { key: '60', style: { left: '60%' } },
  { key: '80', style: { left: '80%' } },
];
const RIGHT_DIVIDERS: Array<{ key: string; style: React.CSSProperties }> = [
  { key: '20', style: { left: '20%' } },
  { key: '40', style: { left: '40%' } },
  { key: '60', style: { left: '60%' } },
  { key: '80', style: { left: '80%' } },
  { key: '100', style: { right: '0px' } },
];

function getBlockEdgePosCls(n: number): string {
  const mod = n % 5;
  if (mod === 1) return 'sm:justify-start sm:pl-[2px]';
  if (mod === 0) return 'sm:justify-end sm:pr-[2px]';
  return 'sm:justify-center';
}

interface DrawRulerRowProps {
  draw: Draw;
  drawNumber?: number;
  highlightedAdvancedRules?: AdvancedFilterRules;
  highlightedPIEvenCounts?: number[];
  blockGapFilters?: BlockGapFilter[];
  isActive?: boolean;
  rulerType?: RulerType;
  showMidline?: boolean;
  numbersMode?: RulerNumbersMode;
  matrixCells?: RulerMatrixCells;
  eliminatedMode?: RulerEliminatedMode;
  showPI?: boolean;
  onActivate?: (date: string) => void;
  onOpenPreview?: (draw: Draw) => void;
  onSelectPIEvenCount?: (evenCount: number) => void;
  onToggleAdvancedExactRule?: (key: AdvancedFilterRuleKey, value: number) => void;
  onToggleBlockGapFilter?: (
    blockIndex: number,
    side: BlockGapSide,
    value: number | null,
    layer?: BlockGapLayer
  ) => void;
}

export const DrawRulerRow: React.FC<DrawRulerRowProps> = React.memo(({
  draw,
  drawNumber,
  highlightedAdvancedRules,
  highlightedPIEvenCounts,
  blockGapFilters,
  isActive = false,
  rulerType = 'standard',
  showMidline = true,
  numbersMode = 'off',
  matrixCells = 'dots',
  eliminatedMode = 'click',
  showPI = true,
  onActivate,
  onOpenPreview,
  onSelectPIEvenCount,
  onToggleAdvancedExactRule,
  onToggleBlockGapFilter,
}) => {
  const [showG5Details, setShowG5Details] = React.useState(false);
  const [showG3Details, setShowG3Details] = React.useState(false);

  if (draw.mainNumbers.length !== 5) return null;

  const m = getDrawMetrics(draw);
  const sortedMain = [...draw.mainNumbers].sort((a, b) => a - b);
  const leftGap = sortedMain[0] - 1;
  const rightGap = 50 - sortedMain[4];
  const gaps = sortedMain.slice(1).map((n, i) => n - sortedMain[i]);
  const toPct = (v: number) => Math.max(0, Math.min(100, ((v - 1) / 49) * 100));
  const spanLeft = toPct(sortedMain[0]);
  const spanWidth = Math.max(0, toPct(sortedMain[4]) - spanLeft);

  const isSplit = rulerType === 'split';
  const lowNums = isSplit ? sortedMain.filter((n) => n <= 25) : [];
  const highNums = isSplit ? sortedMain.filter((n) => n > 25) : [];
  const lowLeftGap = lowNums.length > 0 ? lowNums[0] - 1 : null;
  const lowRightGap = lowNums.length > 0 ? 25 - lowNums[lowNums.length - 1] : null;
  const highLeftGap = highNums.length > 0 ? highNums[0] - 26 : null;
  const highRightGap = highNums.length > 0 ? 50 - highNums[highNums.length - 1] : null;
  const toLowPct = (v: number) => Math.max(0, Math.min(100, ((v - 1) / 24) * 100));
  const toHighPct = (v: number) => Math.max(0, Math.min(100, ((v - 26) / 24) * 100));

  const isAdvExactActive = (key: AdvancedFilterRuleKey, value: number): boolean => {
    const r = highlightedAdvancedRules?.[key];
    return Boolean(r && r.op === '=' && r.val.trim() === String(value));
  };

  const leftActive = isAdvExactActive('leftGap', leftGap);
  const rightActive = isAdvExactActive('rightGap', rightGap);

  const marginBtnCls = (active: boolean) =>
    `font-mono-num text-[10.5px] sm:text-[11px] font-bold tabular-nums px-1 py-0 rounded border transition-colors select-none cursor-pointer leading-tight ${
      active
        ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
        : 'border-transparent text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/15 hover:text-cyan-900 dark:hover:bg-cyan-400/15 dark:hover:text-cyan-200'
    }`;

  const handleIdClick = (e: React.MouseEvent) => {
    if (!onOpenPreview) return;
    if (isActive) {
      e.stopPropagation();
      onOpenPreview(draw);
    }
  };

  if (
    numbersMode === 'matrix_ip' ||
    numbersMode === 'matrix_ip_gaps' ||
    numbersMode === 'matrix_ip_g5' ||
    numbersMode === 'matrix_ip_g5_mid' ||
    numbersMode === 'matrix_ip_g5_mid40'
  ) {
    const showGapsLayer = numbersMode === 'matrix_ip_gaps';
    const showMidOnlyMatrix = numbersMode === 'matrix_ip_g5_mid';
    const showCenterOnlyMatrix = numbersMode === 'matrix_ip_g5_mid40';
    const showG3Layer = showCenterOnlyMatrix;
    const showBlockGapsLayer =
      numbersMode === 'matrix_ip_g5' || showMidOnlyMatrix || showCenterOnlyMatrix;
    const mainIndexMap = new Map<number, number>();
    draw.mainNumbers.forEach((n, i) => mainIndexMap.set(n, i));
    const isPIActive = highlightedPIEvenCounts?.includes(m.p) ?? false;

    // Exact 4 boundary gaps + consecutive steps (pas) inside each half (1–25 | 26–50)
    const mLowNums = sortedMain.filter((n) => n <= 25);
    const mHighNums = sortedMain.filter((n) => n > 25);
    const mLowL = mLowNums.length > 0 ? mLowNums[0] - 1 : null;
    const mLowR = mLowNums.length > 0 ? 25 - mLowNums[mLowNums.length - 1] : null;
    const mHighL = mHighNums.length > 0 ? mHighNums[0] - 26 : null;
    const mHighR = mHighNums.length > 0 ? 50 - mHighNums[mHighNums.length - 1] : null;

    const renderCountLabel = (tag: 'I' | 'P', count: number) => {
      const text = showPI ? `${count}${tag}` : tag;
      const toneCls =
        tag === 'I'
          ? isPIActive
            ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
            : `border-transparent text-rose-700 dark:text-rose-300 hover:bg-slate-200/70 dark:hover:bg-[#1a253a] ${count === 0 ? 'opacity-45' : ''}`
          : isPIActive
            ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
            : `border-transparent text-sky-700 dark:text-sky-300 hover:bg-slate-200/70 dark:hover:bg-[#1a253a] ${count === 0 ? 'opacity-45' : ''}`;
      const cls = `font-mono-num text-[9px] sm:text-[9.5px] font-bold tabular-nums leading-none h-[16px] px-0.5 rounded border inline-flex items-center justify-center transition-colors select-none whitespace-nowrap ${toneCls}`;
      const tip =
        tag === 'I'
          ? `${count} Impare (rândul de sus: 1, 3, 5…49)`
          : `${count} Pare (rândul de jos: 2, 4, 6…50)`;

      if (onSelectPIEvenCount) {
        return (
          <button
            type="button"
            aria-pressed={isPIActive}
            onClick={(e) => {
              e.stopPropagation();
              onActivate?.(draw.date);
              onSelectPIEvenCount(m.p);
            }}
            title={`${tip} — click pentru filtrare ${m.p}P·${m.i}I`}
            className={`${cls} cursor-pointer`}
          >
            {text}
          </button>
        );
      }
      return (
        <span title={tip} className={cls}>
          {text}
        </span>
      );
    };

    const renderHalfGapStrip = (nums: number[], side: 'low' | 'high') => {
      if (nums.length === 0) {
        return (
          <div
            className="h-[16px] flex items-center justify-center rounded-[2px] border-t border-slate-300/60 dark:border-slate-700/55 bg-slate-100/75 dark:bg-slate-900/50 font-mono-num text-[8.5px] font-semibold text-slate-400/75 dark:text-slate-500/75 leading-none select-none"
            title={side === 'low' ? 'Niciun număr în 1–25' : 'Niciun număr în 26–50'}
          >
            —
          </div>
        );
      }

      const startGap = side === 'low' ? mLowL! : mHighL!;
      const endGap = side === 'low' ? mLowR! : mHighR!;

      return (
        <div className="h-[16px] px-1 flex items-center justify-between gap-1 rounded-[2px] border-t border-slate-300/60 dark:border-slate-700/55 bg-slate-100/75 dark:bg-slate-900/50 font-mono-num text-[8.5px] sm:text-[9px] leading-none tabular-nums select-none overflow-hidden">
          {/* Outer left (clickable leftGap filter) or midline gap from 26 */}
          {side === 'low' && onToggleAdvancedExactRule ? (
            <button
              type="button"
              aria-pressed={leftActive}
              onClick={(e) => {
                e.stopPropagation();
                onActivate?.(draw.date);
                onToggleAdvancedExactRule('leftGap', leftGap);
              }}
              title={`Filtrează Gol stânga = ${leftGap} (${nums[0]} − 1)`}
              className={`shrink-0 px-0.5 rounded font-bold cursor-pointer transition-colors ${
                leftActive
                  ? 'bg-sky-600 text-white'
                  : 'text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/15 dark:hover:bg-cyan-400/15'
              }`}
            >
              ←{startGap}
            </button>
          ) : (
            <span
              title={
                side === 'low'
                  ? `Gol stânga 1–25: ${nums[0]} − 1 = ${startGap}`
                  : `Gol de la 26: ${nums[0]} − 26 = ${startGap}`
              }
              className={`shrink-0 font-bold ${
                side === 'high'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-cyan-700 dark:text-cyan-300'
              }`}
            >
              {side === 'low' ? `←${startGap}` : startGap}
            </span>
          )}

          {/* Ball refs (sm+) & exact consecutive steps (pas) */}
          <div className="flex-1 min-w-0 flex items-center justify-center gap-0.5 sm:gap-1">
            {nums.map((n, idx) => {
              const origIdx = mainIndexMap.get(n);
              const meta =
                origIdx !== undefined
                  ? PARITY_META[m.mainInfo[origIdx].category]
                  : PARITY_META.PP;
              const step = idx > 0 ? n - nums[idx - 1] : null;
              return (
                <React.Fragment key={`gs-${side}-${n}`}>
                  {step !== null && (
                    <span
                      title={`Pas între ${nums[idx - 1]} și ${n}: ${n} − ${nums[idx - 1]} = ${step}`}
                      className="inline-flex items-center justify-center px-[3px] py-[1px] rounded-[2px] border border-slate-300/75 dark:border-slate-600/70 bg-white/85 dark:bg-slate-800/85 text-slate-800 dark:text-slate-100 font-bold leading-none shrink-0"
                    >
                      {step}
                    </span>
                  )}
                  <span
                    title={`Bila ${n}`}
                    className={`hidden sm:inline-flex min-w-[13px] h-[12px] px-[2px] rounded-[2px] items-center justify-center text-white text-[7.5px] font-bold leading-none shrink-0 ${meta.bgClass}`}
                  >
                    {n}
                  </span>
                </React.Fragment>
              );
            })}
          </div>

          {/* Midline gap to 25 or outer right (clickable rightGap filter) */}
          {side === 'high' && onToggleAdvancedExactRule ? (
            <button
              type="button"
              aria-pressed={rightActive}
              onClick={(e) => {
                e.stopPropagation();
                onActivate?.(draw.date);
                onToggleAdvancedExactRule('rightGap', rightGap);
              }}
              title={`Filtrează Gol dreapta = ${rightGap} (50 − ${nums[nums.length - 1]})`}
              className={`shrink-0 px-0.5 rounded font-bold cursor-pointer transition-colors ${
                rightActive
                  ? 'bg-sky-600 text-white'
                  : 'text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/15 dark:hover:bg-cyan-400/15'
              }`}
            >
              {endGap}→
            </button>
          ) : (
            <span
              title={
                side === 'low'
                  ? `Gol până la 25: 25 − ${nums[nums.length - 1]} = ${endGap}`
                  : `Gol dreapta 26–50: 50 − ${nums[nums.length - 1]} = ${endGap}`
              }
              className={`shrink-0 font-bold ${
                side === 'low'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-cyan-700 dark:text-cyan-300'
              }`}
            >
              {side === 'high' ? `${endGap}→` : endGap}
            </span>
          )}
        </div>
      );
    };

    const isBlockFilterActive = (
      blockIndex: number,
      side: BlockGapSide,
      value: number | null,
      layer: BlockGapLayer = 'g5'
    ) =>
      Boolean(
        blockGapFilters?.some(
          (f) =>
            (f.layer ?? 'g5') === layer &&
            f.blockIndex === blockIndex &&
            f.side === side &&
            f.value === value
        )
      );

    const renderHalfBlockGapStrip = (
      side: 'low' | 'high',
      layer: BlockGapLayer = 'g5'
    ) => {
      const startBlock = side === 'low' ? 0 : 5;
      const isG3 = layer === 'g3';
      return (
        <div
          className={`grid grid-cols-5 h-[16px] rounded-[2px] border-t border-slate-300/60 dark:border-slate-700/55 font-mono-num text-[7.5px] sm:text-[9px] leading-none tabular-nums select-none ${
            isG3
              ? 'bg-slate-200/55 dark:bg-slate-800/45'
              : 'bg-slate-100/75 dark:bg-slate-900/50'
          }`}
        >
          {Array.from({ length: 5 }, (_, offset) => {
            const blockIdx = startBlock + offset;
            const start = isG3 ? blockIdx * 5 + 2 : blockIdx * 5 + 1;
            const end = isG3 ? blockIdx * 5 + 4 : start + 4;
            const halfStart = blockIdx < 5 ? 1 : 26;
            const halfEnd = blockIdx < 5 ? 25 : 50;
            const { leftGap: bLeft, rightGap: bRight } =
              computeBlockSeparatorGaps(sortedMain, blockIdx, layer);

            const leftIsOuter = blockIdx === 0;
            const leftIsMid = blockIdx === 5;
            const rightIsMid = blockIdx === 4;
            const rightIsOuter = blockIdx === 9;
            const lActive = isBlockFilterActive(blockIdx, 'left', bLeft, layer);
            const rActive = isBlockFilterActive(blockIdx, 'right', bRight, layer);

            const edgePillTone = (
              active: boolean,
              value: number | null,
              isOuter: boolean,
              isMid: boolean
            ) => {
              if (active) {
                return 'bg-sky-600 text-white ring-1 ring-amber-400';
              }
              if (value === null) {
                return 'text-slate-400/75 dark:text-slate-500/75 group-hover:bg-slate-200/75 dark:group-hover:bg-[#1a253a]';
              }
              if (value === 0) {
                if (isOuter) {
                  return 'bg-cyan-500/25 text-cyan-800 ring-1 ring-cyan-500/75 shadow-[0_0_5px_rgba(34,211,238,0.35)] dark:bg-cyan-400/25 dark:text-cyan-200 dark:ring-cyan-400/80';
                }
                if (isMid) {
                  return 'bg-amber-500/25 text-amber-800 ring-1 ring-amber-500/75 shadow-[0_0_5px_rgba(251,191,36,0.35)] dark:bg-amber-400/25 dark:text-amber-200 dark:ring-amber-400/80';
                }
                return 'bg-emerald-500/20 text-emerald-800 ring-1 ring-emerald-500/70 shadow-[0_0_5px_rgba(52,211,153,0.3)] dark:bg-emerald-400/20 dark:text-emerald-200 dark:ring-emerald-400/75';
              }
              if (isOuter) {
                return 'text-cyan-700 dark:text-cyan-300 group-hover:bg-cyan-500/15 dark:group-hover:bg-cyan-400/15';
              }
              if (isMid) {
                return 'text-amber-700 dark:text-amber-300 group-hover:bg-amber-500/15 dark:group-hover:bg-amber-400/15';
              }
              return 'text-slate-700 dark:text-slate-200 group-hover:bg-slate-200/80 dark:group-hover:bg-[#1a253a]';
            };

            const pillBase =
              'h-[13px] min-w-[11px] sm:min-w-[13px] px-[1.5px] sm:px-[2px] rounded-[3px] inline-flex items-center justify-center font-bold leading-none transition-colors';

            const leftLabel = bLeft !== null ? String(bLeft) : '—';
            const rightLabel = bRight !== null ? String(bRight) : '—';
            const layerTag = isG3 ? 'G3' : 'G5';
            const leftTitle =
              bLeft === 0
                ? `${layerTag} Separator ${start}: bila ${start} a ieșit! (dist. 0) — click pentru filtrare`
                : bLeft !== null
                  ? `${layerTag} Separator ${start}: ${bLeft} până la prima bilă ≥ ${start} (în ${halfStart}–${halfEnd}) — click pentru filtrare`
                  : `${layerTag} Separator ${start}: nicio bilă în ${start}–${halfEnd} — click pentru filtrare`;
            const rightTitle =
              bRight === 0
                ? `${layerTag} Separator ${end}: bila ${end} a ieșit! (dist. 0) — click pentru filtrare`
                : bRight !== null
                  ? `${layerTag} Separator ${end}: ${bRight} de la ultima bilă ≤ ${end} (în ${halfStart}–${halfEnd}) — click pentru filtrare`
                  : `${layerTag} Separator ${end}: nicio bilă în ${halfStart}–${end} — click pentru filtrare`;

            const leftSideAlign = leftIsMid
              ? '-ml-[3px] sm:-ml-[4.5px] justify-start pl-[1px]'
              : 'justify-start pl-[1.5px] sm:pl-[2px]';
            const rightSideAlign = rightIsMid
              ? '-mr-[3px] sm:-mr-[4.5px] justify-end pr-[1px]'
              : 'justify-end pr-[1.5px] sm:pr-[2px]';

            return (
              <div
                key={`${layer}-${blockIdx}`}
                className="h-full min-w-0 flex items-stretch overflow-visible"
              >
                {onToggleBlockGapFilter ? (
                  <button
                    type="button"
                    aria-pressed={lActive}
                    onClick={(e) => {
                      e.stopPropagation();
                      onActivate?.(draw.date);
                      onToggleBlockGapFilter(blockIdx, 'left', bLeft, layer);
                    }}
                    title={leftTitle}
                    className={`group flex-1 min-w-0 h-full flex items-center cursor-pointer focus:outline-none ${leftSideAlign}`}
                  >
                    <span
                      className={`${pillBase} ${edgePillTone(
                        lActive,
                        bLeft,
                        leftIsOuter,
                        leftIsMid
                      )}`}
                    >
                      {leftLabel}
                    </span>
                  </button>
                ) : (
                  <span
                    title={leftTitle}
                    className={`group flex-1 min-w-0 h-full flex items-center ${leftSideAlign}`}
                  >
                    <span
                      className={`${pillBase} ${edgePillTone(
                        false,
                        bLeft,
                        leftIsOuter,
                        leftIsMid
                      )}`}
                    >
                      {leftLabel}
                    </span>
                  </span>
                )}

                {onToggleBlockGapFilter ? (
                  <button
                    type="button"
                    aria-pressed={rActive}
                    onClick={(e) => {
                      e.stopPropagation();
                      onActivate?.(draw.date);
                      onToggleBlockGapFilter(blockIdx, 'right', bRight, layer);
                    }}
                    title={rightTitle}
                    className={`group flex-1 min-w-0 h-full flex items-center cursor-pointer focus:outline-none ${rightSideAlign}`}
                  >
                    <span
                      className={`${pillBase} ${edgePillTone(
                        rActive,
                        bRight,
                        rightIsOuter,
                        rightIsMid
                      )}`}
                    >
                      {rightLabel}
                    </span>
                  </button>
                ) : (
                  <span
                    title={rightTitle}
                    className={`group flex-1 min-w-0 h-full flex items-center ${rightSideAlign}`}
                  >
                    <span
                      className={`${pillBase} ${edgePillTone(
                        false,
                        bRight,
                        rightIsOuter,
                        rightIsMid
                      )}`}
                    >
                      {rightLabel}
                    </span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );
    };

    const renderHalfMatrixRow = (nums: number[], rowParity: 'odd' | 'even') => (
      <div
        className={`grid h-[18px] sm:h-[19px] items-center rounded-[2px] bg-slate-200/70 dark:bg-slate-800/45 ${
          showCenterOnlyMatrix
            ? 'grid-cols-5'
            : showMidOnlyMatrix
              ? 'grid-cols-[repeat(15,minmax(0,1fr))]'
              : 'grid-cols-[repeat(25,minmax(0,1fr))]'
        }`}
      >
        {nums.map((n) => {
          const matchesRow = (n % 2 !== 0) === (rowParity === 'odd');
          const origIdx = matchesRow ? mainIndexMap.get(n) : undefined;
          const edgeCls =
            showMidOnlyMatrix || showCenterOnlyMatrix
              ? 'justify-center'
              : getBlockEdgePosCls(n);

          if (origIdx !== undefined) {
            const info = m.mainInfo[origIdx];
            const meta = PARITY_META[info.category];
            return (
              <span
                key={`mx-${n}`}
                title={`Bila ${n} (${info.category}) · poziția ${n}/50`}
                className={`relative h-full flex items-center justify-center overflow-visible ${edgeCls}`}
              >
                {/* Narrow portrait dot */}
                <span
                  className={`sm:hidden w-2 h-2 rounded-[2px] ring-1 ring-white dark:ring-[#131c2e] shadow-2xs z-[4] shrink-0 ${meta.bgClass}`}
                />
                {/* Crisp square badge centered cleanly inside its 5-column box */}
                <span
                  className={`hidden sm:inline-flex w-[15px] h-[15px] lg:w-[16px] lg:h-[16px] rounded-[3px] items-center justify-center text-center text-white font-mono-num text-[8.5px] lg:text-[9px] font-bold leading-none tabular-nums shadow-2xs z-[5] shrink-0 ${meta.bgClass}`}
                >
                  {n}
                </span>
              </span>
            );
          }

          return (
            <span
              key={`mx-${n}`}
              className={`relative h-full flex items-center justify-center overflow-visible ${edgeCls}`}
            >
              {matchesRow && (
                matrixCells === 'numbers' ? (
                  <>
                    {/* Keep crisp dots on narrow portrait (< 640px) */}
                    <span
                      aria-hidden="true"
                      className="sm:hidden w-[2.5px] h-[2.5px] rounded-full bg-slate-400/55 dark:bg-slate-500/50"
                    />
                    {/* Faint number in its exact matrix slot on landscape / tablet / desktop */}
                    <span
                      aria-hidden="true"
                      className="hidden sm:inline-flex w-[15px] lg:w-[16px] items-center justify-center text-center font-mono-num text-[8px] lg:text-[8.5px] font-medium leading-none tabular-nums text-slate-500/60 dark:text-slate-400/45 select-none whitespace-nowrap shrink-0"
                    >
                      {n}
                    </span>
                  </>
                ) : (
                  <span
                    aria-hidden="true"
                    className="sm:hidden w-[2.5px] h-[2.5px] rounded-full bg-slate-400/55 dark:bg-slate-500/50"
                  />
                )
              )}
              {matchesRow && matrixCells !== 'numbers' && (
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-flex w-[15px] lg:w-[16px] items-center justify-center shrink-0"
                >
                  <span className="w-[3px] h-[3px] rounded-full bg-slate-400/55 dark:bg-slate-500/50" />
                </span>
              )}
            </span>
          );
        })}
      </div>
    );

    const renderEliminatedHalfStrip = (
      side: 'low' | 'high',
      layer: BlockGapLayer
    ) => {
      const startBlock = side === 'low' ? 0 : 5;
      const isG3 = layer === 'g3';
      return (
        <div
          className={`grid grid-cols-5 h-[19px] sm:h-[21px] items-center rounded-[2px] border-t border-slate-300/60 dark:border-slate-700/55 font-mono-num leading-none tabular-nums select-none ${
            isG3
              ? 'bg-emerald-500/[0.06] dark:bg-emerald-400/[0.06]'
              : 'bg-slate-200/55 dark:bg-slate-800/50'
          }`}
        >
          {Array.from({ length: 5 }, (_, offset) => {
            const blockIdx = startBlock + offset;
            const leftNum = isG3 ? blockIdx * 5 + 2 : blockIdx * 5 + 1;
            const rightNum = isG3 ? blockIdx * 5 + 4 : blockIdx * 5 + 5;
            const leftIsOuter = blockIdx === 0;
            const leftIsMid = blockIdx === 5;
            const rightIsMid = blockIdx === 4;
            const rightIsOuter = blockIdx === 9;

            const renderElimNum = (
              n: number,
              isOuter: boolean,
              isMid: boolean,
              align: 'left' | 'right'
            ) => {
              const origIdx = mainIndexMap.get(n);
              const isHit = origIdx !== undefined;
              const hitRing = isOuter
                ? 'ring-1 ring-cyan-400 shadow-[0_0_5px_rgba(34,211,238,0.45)]'
                : isMid
                  ? 'ring-1 ring-amber-400 shadow-[0_0_5px_rgba(251,191,36,0.45)]'
                  : 'ring-1 ring-emerald-400/90';
              const mutedTone = isOuter
                ? 'text-cyan-700/80 dark:text-cyan-300/70 font-semibold'
                : isMid
                  ? 'text-amber-700/85 dark:text-amber-300/75 font-semibold'
                  : isG3
                    ? 'text-emerald-800/70 dark:text-emerald-200/60 font-medium'
                    : 'text-slate-600/75 dark:text-slate-400/65 font-medium';

              return (
                <span
                  key={`elim-${layer}-${n}`}
                  title={
                    isHit
                      ? `Bila ${n} (${m.mainInfo[origIdx].category}) — extrasă din stratul ${isG3 ? 'G3' : 'G5'}`
                      : `Număr eliminat ${n} (strat ${isG3 ? 'G3' : 'G5'})`
                  }
                  className={`flex-1 min-w-0 h-full inline-flex items-center ${
                    align === 'left'
                      ? 'justify-start pl-[1px] sm:pl-[2px]'
                      : 'justify-end pr-[1px] sm:pr-[2px]'
                  }`}
                >
                  {isHit ? (
                    <span
                      className={`inline-flex items-center justify-center min-w-[11px] min-[380px]:min-w-[12px] sm:min-w-[15px] h-[13px] sm:h-[15px] px-[1px] rounded-[3px] text-white text-[7px] min-[380px]:text-[7.5px] sm:text-[8.5px] font-bold leading-none tracking-tighter sm:tracking-normal ${PARITY_META[m.mainInfo[origIdx].category].bgClass} ${hitRing}`}
                    >
                      {n}
                    </span>
                  ) : (
                    <span
                      className={`text-[7px] min-[380px]:text-[7.5px] sm:text-[9px] leading-none tracking-tighter sm:tracking-normal ${mutedTone}`}
                    >
                      {n}
                    </span>
                  )}
                </span>
              );
            };

            return (
              <div
                key={`elim-blk-${layer}-${blockIdx}`}
                className="h-full min-w-0 flex items-center"
              >
                {renderElimNum(leftNum, leftIsOuter, leftIsMid, 'left')}
                {renderElimNum(rightNum, rightIsOuter, rightIsMid, 'right')}
              </div>
            );
          })}
        </div>
      );
    };

    const g5HitCount = sortedMain.filter((n) => n % 5 === 1 || n % 5 === 0).length;
    const g3HitCount = sortedMain.filter((n) => n % 5 === 2 || n % 5 === 4).length;
    const alwaysShowElim = eliminatedMode === 'always';
    const isG5Open = showBlockGapsLayer && (alwaysShowElim || showG5Details);
    const isG3Open = showG3Layer && (alwaysShowElim || showG3Details);
    const anyElimOpen = isG5Open || isG3Open;
    const bothElimOpen = showG3Layer && isG5Open && isG3Open;

    return (
      <div
        data-draw-date={draw.date}
        data-active-card={isActive ? 'true' : undefined}
        onClick={() => onActivate?.(draw.date)}
        onDoubleClick={() => onOpenPreview?.(draw)}
        className={`snap-start flex flex-col border-b border-slate-200/55 dark:border-slate-700/35 transition-colors cursor-pointer select-none ${
          isActive
            ? 'bg-sky-500/[0.18] dark:bg-sky-400/20 ring-1 ring-inset ring-sky-500/55 dark:ring-sky-400/60 shadow-[inset_3px_0_0_0_#0ea5e9] dark:shadow-[inset_3px_0_0_0_#38bdf8]'
            : 'odd:bg-transparent even:bg-slate-900/[0.03] dark:even:bg-white/[0.025] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.04]'
        }`}
      >
        <div className="flex items-stretch gap-1 sm:gap-1.5 px-1 sm:px-2 py-[3px]">
        {/* Fixed #ID + amber date */}
        <div className="w-[42px] sm:w-[48px] shrink-0 flex flex-col items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={handleIdClick}
            title={
              isActive
                ? `${draw.date}${drawNumber !== undefined ? ` · #${drawNumber}` : ''} — apasă din nou pentru biletul complet`
                : `${draw.date}${drawNumber !== undefined ? ` · #${drawNumber}` : ''} (dublu-click pentru biletul complet)`
            }
            className={`w-full inline-flex items-center justify-center rounded-md border py-[2px] font-mono-num text-[9.5px] sm:text-[10.5px] leading-none tabular-nums select-none transition-colors cursor-pointer ${
              isActive
                ? 'bg-sky-500 text-white border-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400 font-bold hover:brightness-105'
                : 'bg-slate-100/90 text-slate-600 border-slate-200/70 dark:bg-[#1a253a]/90 dark:text-slate-400 dark:border-[#26354f]/80 font-semibold'
            }`}
          >
            {drawNumber !== undefined ? `#${drawNumber}` : draw.date.slice(0, 5)}
          </button>
          <span className="font-mono-num text-[9px] font-semibold text-amber-700 dark:text-amber-300 leading-none tabular-nums">
            {draw.date.slice(0, 5)}
          </span>
        </div>

        {/* I (top) / P (bottom) count labels + optional G (goluri & pași) */}
        <div className="w-[26px] sm:w-[30px] shrink-0 flex flex-col items-end justify-between py-[1px]">
          {renderCountLabel('I', m.i)}
          {renderCountLabel('P', m.p)}
          {showGapsLayer && (
            <span
              title="Goluri capete (1/50: cyan · 25|26: galben) și pași între bilele consecutive"
              className="font-mono-num text-[8.5px] sm:text-[9px] font-bold leading-none h-[16px] px-0.5 inline-flex items-center justify-end text-slate-600 dark:text-slate-300 select-none whitespace-nowrap"
            >
              G
            </span>
          )}
          {showG3Layer && (
            alwaysShowElim ? (
              <span
                title="Strat 2 (G3): lista completă de 20 numere eliminate (2,4 | 7,9 | … | 47,49)"
                className="font-mono-num text-[8.5px] sm:text-[9px] font-bold leading-none h-[16px] px-0.5 rounded border border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/45 dark:bg-emerald-400/15 dark:text-emerald-300 inline-flex items-center justify-end select-none whitespace-nowrap"
              >
                G3
              </span>
            ) : (
              <button
                type="button"
                aria-expanded={isG3Open}
                onClick={(e) => {
                  e.stopPropagation();
                  onActivate?.(draw.date);
                  setShowG3Details((prev) => !prev);
                }}
                title="Click pentru a vedea toate cele 20 de numere eliminate din stratul G3 (2,4 | 7,9 | … | 47,49)"
                className={`font-mono-num text-[8.5px] sm:text-[9px] font-bold leading-none h-[16px] px-0.5 rounded border inline-flex items-center justify-end transition-colors cursor-pointer select-none whitespace-nowrap ${
                  isG3Open
                    ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-400 ring-1 ring-amber-400/70'
                    : 'border-transparent text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 dark:hover:bg-emerald-400/15'
                }`}
              >
                G3
              </button>
            )
          )}
          {showBlockGapsLayer && (
            alwaysShowElim ? (
              <span
                title="Strat 1 (G5): lista completă de 20 numere eliminate (1,5 | 6,10 | … | 46,50)"
                className="font-mono-num text-[8.5px] sm:text-[9px] font-bold leading-none h-[16px] px-0.5 rounded border border-slate-400/45 bg-slate-200/70 text-slate-700 dark:border-slate-500/45 dark:bg-slate-700/40 dark:text-slate-200 inline-flex items-center justify-end select-none whitespace-nowrap"
              >
                G5
              </span>
            ) : (
              <button
                type="button"
                aria-expanded={isG5Open}
                onClick={(e) => {
                  e.stopPropagation();
                  onActivate?.(draw.date);
                  setShowG5Details((prev) => !prev);
                }}
                title="Click pentru a vedea toate cele 20 de numere eliminate din stratul G5 (1,5 | 6,10 | … | 46,50)"
                className={`font-mono-num text-[8.5px] sm:text-[9px] font-bold leading-none h-[16px] px-0.5 rounded border inline-flex items-center justify-end transition-colors cursor-pointer select-none whitespace-nowrap ${
                  isG5Open
                    ? 'bg-slate-700 text-white border-slate-700 dark:bg-slate-200 dark:text-slate-900 dark:border-slate-200 ring-1 ring-amber-400/70'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-[#1a253a]'
                }`}
              >
                G5
              </button>
            )
          )}
        </div>

        {/* Staggered matrix split at 1–25 | 26–50 (I top, P bottom) */}
        <div
          className="relative flex-1 min-w-0 flex items-stretch"
          title={`${draw.date}${drawNumber !== undefined ? ` #${drawNumber}` : ''} · ${sortedMain.join('–')}`}
        >
          <div className="flex-1 min-w-0 pr-[4px] sm:pr-[6px]">
            <div className="relative flex flex-col justify-between gap-[2px]">
              {LEFT_DIVIDERS.map(({ key, style }) => (
                <span
                  key={`gd-l-${key}`}
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[3px] -bottom-[3px] w-[1px] z-[2] ${
                    (showMidOnlyMatrix || showCenterOnlyMatrix) && key === '0'
                      ? 'bg-cyan-600/80 dark:bg-cyan-400/80'
                      : 'bg-slate-400/75 dark:bg-slate-500/65'
                  }`}
                  style={style}
                />
              ))}
              {renderHalfMatrixRow(
                showCenterOnlyMatrix
                  ? LEFT_HALF_CENTER_NUMS
                  : showMidOnlyMatrix
                    ? LEFT_HALF_MID_NUMS
                    : LEFT_HALF_NUMS,
                'odd'
              )}
              {renderHalfMatrixRow(
                showCenterOnlyMatrix
                  ? LEFT_HALF_CENTER_NUMS
                  : showMidOnlyMatrix
                    ? LEFT_HALF_MID_NUMS
                    : LEFT_HALF_NUMS,
                'even'
              )}
              {showGapsLayer && renderHalfGapStrip(mLowNums, 'low')}
              {showG3Layer && renderHalfBlockGapStrip('low', 'g3')}
              {showBlockGapsLayer && renderHalfBlockGapStrip('low', 'g5')}
            </div>
          </div>

          <span
            aria-hidden="true"
            className={`pointer-events-none relative w-[1.5px] shrink-0 -my-[3px] z-[2] ${
              showMidline
                ? 'bg-amber-600/80 dark:bg-amber-400/80'
                : 'bg-slate-400/45 dark:bg-slate-500/45'
            }`}
          />

          <div className="flex-1 min-w-0 pl-[4px] sm:pl-[6px]">
            <div className="relative flex flex-col justify-between gap-[2px]">
              {RIGHT_DIVIDERS.map(({ key, style }) => (
                <span
                  key={`gd-r-${key}`}
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[3px] -bottom-[3px] w-[1px] z-[2] ${
                    (showMidOnlyMatrix || showCenterOnlyMatrix) && key === '100'
                      ? 'bg-cyan-600/80 dark:bg-cyan-400/80'
                      : 'bg-slate-400/75 dark:bg-slate-500/65'
                  }`}
                  style={style}
                />
              ))}
              {renderHalfMatrixRow(
                showCenterOnlyMatrix
                  ? RIGHT_HALF_CENTER_NUMS
                  : showMidOnlyMatrix
                    ? RIGHT_HALF_MID_NUMS
                    : RIGHT_HALF_NUMS,
                'odd'
              )}
              {renderHalfMatrixRow(
                showCenterOnlyMatrix
                  ? RIGHT_HALF_CENTER_NUMS
                  : showMidOnlyMatrix
                    ? RIGHT_HALF_MID_NUMS
                    : RIGHT_HALF_NUMS,
                'even'
              )}
              {showGapsLayer && renderHalfGapStrip(mHighNums, 'high')}
              {showG3Layer && renderHalfBlockGapStrip('high', 'g3')}
              {showBlockGapsLayer && renderHalfBlockGapStrip('high', 'g5')}
            </div>
          </div>
        </div>

        {/* Fixed right Euro column */}
        <span className="w-[36px] sm:w-[42px] shrink-0 inline-flex items-center justify-center gap-[2px] sm:gap-1 self-center">
          {draw.euroNumbers.map((n, idx) => {
            const info = m.euroInfo[idx];
            const meta = PARITY_META[info.category];
            return (
              <span
                key={`mxe-${n}-${idx}`}
                title={`Euro E${idx + 1}: ${n} (${info.category})`}
                className={`min-w-[16px] sm:min-w-[18px] h-[16px] px-0.5 rounded-full inline-flex items-center justify-center text-white font-mono-num text-[9.5px] sm:text-[10px] font-bold leading-none shrink-0 ${meta.bgClass}`}
              >
                {n}
              </span>
            );
          })}
        </span>
        </div>

        {/* Inline full list of eliminated numbers (20 per layer / 40 combined) aligned directly under the 5+5 columns */}
        {anyElimOpen && (
          <div
            onClick={(e) => {
              if (!alwaysShowElim) e.stopPropagation();
            }}
            className={`flex items-stretch gap-1 sm:gap-1.5 px-1 sm:px-2 pb-[3px] pt-[1px] ${
              alwaysShowElim ? '' : 'cursor-default'
            }`}
          >
            {/* Left summary spacer matching #ID width */}
            <div className="w-[42px] sm:w-[48px] shrink-0 flex flex-col items-center justify-center gap-[2px]">
              {showG3Layer ? (
                alwaysShowElim ? (
                  <>
                    <span className="font-mono-num text-[7.5px] sm:text-[8px] font-bold text-amber-700 dark:text-amber-300 leading-none tabular-nums">
                      40 nr
                    </span>
                    <span className="font-mono-num text-[7.5px] font-semibold text-slate-500 dark:text-slate-400 leading-none tabular-nums">
                      {g3HitCount + g5HitCount}/40
                    </span>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (bothElimOpen) {
                          setShowG3Details(false);
                          setShowG5Details(false);
                        } else {
                          setShowG3Details(true);
                          setShowG5Details(true);
                        }
                      }}
                      title={
                        bothElimOpen
                          ? 'Ascunde ambele liste (40 numere)'
                          : 'Arată toate cele 40 de numere eliminate (G3 + G5)'
                      }
                      className={`w-full py-[2px] px-0.5 rounded border font-mono-num text-[8px] sm:text-[8.5px] font-bold leading-none tabular-nums transition-colors cursor-pointer ${
                        bothElimOpen
                          ? 'bg-amber-500/20 text-amber-800 border-amber-500/50 dark:bg-amber-400/20 dark:text-amber-200 dark:border-amber-400/50'
                          : 'bg-slate-200/70 text-slate-700 border-slate-300/80 hover:bg-slate-300/70 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700/80 dark:hover:bg-slate-700/80'
                      }`}
                    >
                      {bothElimOpen ? '40 nr' : '+40'}
                    </button>
                    {bothElimOpen && (
                      <span className="font-mono-num text-[7.5px] font-semibold text-slate-500 dark:text-slate-400 leading-none tabular-nums">
                        {g3HitCount + g5HitCount}/40
                      </span>
                    )}
                  </>
                )
              ) : (
                <span className="font-mono-num text-[8px] sm:text-[8.5px] font-bold text-slate-600 dark:text-slate-300 leading-none tabular-nums">
                  G5 · 20
                </span>
              )}
            </div>

            {/* Layer labels matching I/P/G3/G5 column */}
            <div className="w-[26px] sm:w-[30px] shrink-0 flex flex-col justify-around py-[1px]">
              {isG3Open && (
                <span
                  title={`${g3HitCount} bile ieșite din cele 20 eliminate (strat G3)`}
                  className="font-mono-num text-[7.5px] sm:text-[8px] font-bold leading-none h-[19px] sm:h-[21px] inline-flex items-center justify-end text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap"
                >
                  {g3HitCount}/20
                </span>
              )}
              {isG5Open && (
                <span
                  title={`${g5HitCount} bile ieșite din cele 20 eliminate (strat G5)`}
                  className="font-mono-num text-[7.5px] sm:text-[8px] font-bold leading-none h-[19px] sm:h-[21px] inline-flex items-center justify-end text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap"
                >
                  {g5HitCount}/20
                </span>
              )}
            </div>

            {/* Aligned 5+5 eliminated numbers grid */}
            <div className="relative flex-1 min-w-0 flex items-stretch">
              <div className="flex-1 min-w-0 pr-[4px] sm:pr-[6px]">
                <div className="relative flex flex-col gap-[2px]">
                  {LEFT_DIVIDERS.map(({ key, style }) => (
                    <span
                      key={`ed-l-${key}`}
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-[1px] -bottom-[2px] w-[1px] z-[2] ${
                        (showMidOnlyMatrix || showCenterOnlyMatrix) && key === '0'
                          ? 'bg-cyan-600/80 dark:bg-cyan-400/80'
                          : 'bg-slate-400/65 dark:bg-slate-500/55'
                      }`}
                      style={style}
                    />
                  ))}
                  {isG3Open && renderEliminatedHalfStrip('low', 'g3')}
                  {isG5Open && renderEliminatedHalfStrip('low', 'g5')}
                </div>
              </div>

              <span
                aria-hidden="true"
                className={`pointer-events-none relative w-[1.5px] shrink-0 -my-[1px] z-[2] ${
                  showMidline
                    ? 'bg-amber-600/80 dark:bg-amber-400/80'
                    : 'bg-slate-400/45 dark:bg-slate-500/45'
                }`}
              />

              <div className="flex-1 min-w-0 pl-[4px] sm:pl-[6px]">
                <div className="relative flex flex-col gap-[2px]">
                  {RIGHT_DIVIDERS.map(({ key, style }) => (
                    <span
                      key={`ed-r-${key}`}
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-[1px] -bottom-[2px] w-[1px] z-[2] ${
                        (showMidOnlyMatrix || showCenterOnlyMatrix) && key === '100'
                          ? 'bg-cyan-600/80 dark:bg-cyan-400/80'
                          : 'bg-slate-400/65 dark:bg-slate-500/55'
                      }`}
                      style={style}
                    />
                  ))}
                  {isG3Open && renderEliminatedHalfStrip('high', 'g3')}
                  {isG5Open && renderEliminatedHalfStrip('high', 'g5')}
                </div>
              </div>
            </div>

            {/* Right close button (only when manually opened in 'click' mode) matching E column width */}
            <div className="w-[36px] sm:w-[42px] shrink-0 flex items-center justify-center">
              {!alwaysShowElim && (
                <button
                  type="button"
                  onClick={() => {
                    setShowG3Details(false);
                    setShowG5Details(false);
                  }}
                  title="Închide lista numerelor eliminate"
                  className="w-[22px] h-[18px] rounded border border-slate-300/75 dark:border-slate-600/70 bg-white/70 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono-num text-[10px] font-bold leading-none inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-draw-date={draw.date}
      data-active-card={isActive ? 'true' : undefined}
      onClick={() => onActivate?.(draw.date)}
      onDoubleClick={() => onOpenPreview?.(draw)}
      className={`snap-start flex flex-col px-1.5 sm:px-2 py-0.5 transition-colors cursor-pointer select-none ${
        isActive
          ? 'bg-sky-500/[0.18] dark:bg-sky-400/20 ring-1 ring-inset ring-sky-500/55 dark:ring-sky-400/60 shadow-[inset_3px_0_0_0_#0ea5e9] dark:shadow-[inset_3px_0_0_0_#38bdf8]'
          : 'odd:bg-transparent even:bg-slate-900/[0.03] dark:even:bg-white/[0.025] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.04]'
      }`}
    >
      <div className="flex items-center gap-1.5 min-h-[21px]">
        {/* Fixed-width #ID column (tap when active opens full ticket preview) */}
        <span className="w-[46px] sm:w-[50px] shrink-0 flex">
          <button
            type="button"
            onClick={handleIdClick}
            title={
              isActive
                ? `${draw.date}${drawNumber !== undefined ? ` · #${drawNumber}` : ''} — apasă din nou pentru biletul complet`
                : `${draw.date}${drawNumber !== undefined ? ` · #${drawNumber}` : ''} (dublu-click pentru biletul complet)`
            }
            className={`w-full inline-flex items-center justify-center rounded-md border py-[3px] font-mono-num text-[10px] sm:text-[10.5px] leading-none tabular-nums select-none transition-colors cursor-pointer ${
              isActive
                ? 'bg-sky-500 text-white border-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400 font-bold hover:brightness-105'
                : 'bg-slate-100/90 text-slate-600 border-slate-200/70 dark:bg-[#1a253a]/90 dark:text-slate-400 dark:border-[#26354f]/80 font-semibold'
            }`}
          >
            {drawNumber !== undefined ? `#${drawNumber}` : draw.date.slice(0, 5)}
          </button>
        </span>

        {/* Fixed-width left margin column so all tracks align vertically */}
        <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-end">
          {isSplit && lowLeftGap === null ? (
            <span
              title="Niciun număr în 1–25"
              className="font-mono-num text-[10.5px] sm:text-[11px] font-semibold text-slate-400/70 dark:text-slate-500/70 tabular-nums select-none leading-tight"
            >
              ← —
            </span>
          ) : onToggleAdvancedExactRule ? (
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
              className="font-mono-num text-[10.5px] sm:text-[11px] font-bold text-cyan-700 dark:text-cyan-300 tabular-nums select-none leading-tight"
            >
              ← {leftGap}
            </span>
          )}
        </span>

        {/* Ruler track: either Standard (1–50) or compact 2-group (1–25 | 26–50 with inner gaps) */}
        {isSplit ? (
          <div
            className="relative flex-1 h-3.5 flex items-center gap-1.5 min-w-0"
            title={`${draw.date}${drawNumber !== undefined ? ` #${drawNumber}` : ''} · 1–25: ${lowNums.length ? lowNums.join('–') : '—'} | 26–50: ${highNums.length ? highNums.join('–') : '—'}`}
          >
            {/* Left mini-track (1–25) */}
            <div className="relative flex-1 h-3.5 flex items-center min-w-0">
              <div className="relative w-full h-1.5 rounded-full bg-slate-300/95 ring-1 ring-inset ring-slate-400/55 dark:bg-slate-600/80 dark:ring-slate-500/45 overflow-hidden z-[1]">
                {lowNums.length > 1 && (
                  <div
                    className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85 rounded-full"
                    style={{
                      left: `${toLowPct(lowNums[0])}%`,
                      width: `${Math.max(0, toLowPct(lowNums[lowNums.length - 1]) - toLowPct(lowNums[0]))}%`,
                    }}
                  />
                )}
              </div>
              {lowNums.map((n, idx) => {
                const origIdx = draw.mainNumbers.indexOf(n);
                const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
                const meta = PARITY_META[info.category];
                const tip = [
                  `Bila ${n} (${info.category}) · 1–25`,
                  idx === 0 ? `gol stânga ${lowLeftGap}` : `pas ← ${n - lowNums[idx - 1]}`,
                  idx === lowNums.length - 1
                    ? `gol până la 25: ${lowRightGap}`
                    : `pas → ${lowNums[idx + 1] - n}`,
                ].join(' · ');
                return (
                  <span
                    key={`rrs-l-${n}-${idx}`}
                    title={tip}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ${meta.bgClass} ring-[1.5px] ring-white dark:ring-[#131c2e] shadow-2xs`}
                    style={{ left: `${toLowPct(n)}%`, zIndex: idx + 3 }}
                  />
                );
              })}
            </div>

            {/* Center inner gaps (25−maxLow │ minHigh−26) anchored strictly on the 50% midline */}
            <div className="relative w-[42px] sm:w-[48px] shrink-0 h-3.5 flex items-center font-mono-num text-[10.5px] sm:text-[11px] font-bold tabular-nums leading-none select-none">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -top-1 -bottom-1.5 left-1/2 -translate-x-1/2 z-[2] ${
                  showMidline
                    ? 'w-[1.5px] bg-amber-600/80 dark:bg-amber-400/80'
                    : 'w-[1px] bg-slate-400/50 dark:bg-slate-500/50'
                }`}
              />
              <span
                title={
                  lowRightGap !== null
                    ? `Gol dreapta 1–25: 25 − ${lowNums[lowNums.length - 1]} = ${lowRightGap}`
                    : 'Niciun număr în 1–25'
                }
                className={`w-1/2 text-right pr-1 ${
                  lowRightGap === null
                    ? 'text-slate-400/70 dark:text-slate-500/70'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {lowRightGap !== null ? lowRightGap : '—'}
              </span>
              <span
                title={
                  highLeftGap !== null
                    ? `Gol stânga 26–50: ${highNums[0]} − 26 = ${highLeftGap}`
                    : 'Niciun număr în 26–50'
                }
                className={`w-1/2 text-left pl-1 ${
                  highLeftGap === null
                    ? 'text-slate-400/70 dark:text-slate-500/70'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {highLeftGap !== null ? highLeftGap : '—'}
              </span>
            </div>

            {/* Right mini-track (26–50) */}
            <div className="relative flex-1 h-3.5 flex items-center min-w-0">
              <div className="relative w-full h-1.5 rounded-full bg-slate-300/95 ring-1 ring-inset ring-slate-400/55 dark:bg-slate-600/80 dark:ring-slate-500/45 overflow-hidden z-[1]">
                {highNums.length > 1 && (
                  <div
                    className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85 rounded-full"
                    style={{
                      left: `${toHighPct(highNums[0])}%`,
                      width: `${Math.max(0, toHighPct(highNums[highNums.length - 1]) - toHighPct(highNums[0]))}%`,
                    }}
                  />
                )}
              </div>
              {highNums.map((n, idx) => {
                const origIdx = draw.mainNumbers.indexOf(n);
                const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
                const meta = PARITY_META[info.category];
                const tip = [
                  `Bila ${n} (${info.category}) · 26–50`,
                  idx === 0
                    ? `gol de la 26: ${highLeftGap}`
                    : `pas ← ${n - highNums[idx - 1]}`,
                  idx === highNums.length - 1
                    ? `gol dreapta ${highRightGap}`
                    : `pas → ${highNums[idx + 1] - n}`,
                ].join(' · ');
                return (
                  <span
                    key={`rrs-h-${n}-${idx}`}
                    title={tip}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ${meta.bgClass} ring-[1.5px] ring-white dark:ring-[#131c2e] shadow-2xs`}
                    style={{ left: `${toHighPct(n)}%`, zIndex: idx + 3 }}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className="relative flex-1 h-3.5 flex items-center min-w-0"
            title={`${draw.date}${drawNumber !== undefined ? ` #${drawNumber}` : ''} · ${sortedMain.join('–')}`}
          >
            {/* Continuous vertical midline dividing 1–25 vs 26–50 (x = 25.5 -> 50%) */}
            {showMidline && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -bottom-1.5 left-1/2 -translate-x-1/2 w-[1.5px] bg-amber-600/80 dark:bg-amber-400/80 z-[2]"
              />
            )}
            <div className="relative w-full h-1.5 rounded-full bg-slate-300/95 ring-1 ring-inset ring-slate-400/55 dark:bg-slate-600/80 dark:ring-slate-500/45 overflow-hidden z-[1]">
              <div
                className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85 rounded-full"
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
                  style={{ left: `${toPct(n)}%`, zIndex: idx + 3 }}
                />
              );
            })}
          </div>
        )}

        {/* Fixed-width right margin column so all tracks align vertically */}
        <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-start">
          {isSplit && highRightGap === null ? (
            <span
              title="Niciun număr în 26–50"
              className="font-mono-num text-[10.5px] sm:text-[11px] font-semibold text-slate-400/70 dark:text-slate-500/70 tabular-nums select-none leading-tight"
            >
              — →
            </span>
          ) : onToggleAdvancedExactRule ? (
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
              className="font-mono-num text-[10.5px] sm:text-[11px] font-bold text-cyan-700 dark:text-cyan-300 tabular-nums select-none leading-tight"
            >
              {rightGap} →
            </span>
          )}
        </span>
      </div>

      {/* Optional P/I ratio slot (fits cleanly in the empty 38px column under ← gap) */}
      {(() => {
        const renderPISlot = () => {
          if (!showPI) {
            return <span className="w-[38px] sm:w-[40px] shrink-0" aria-hidden="true" />;
          }
          const isPIActive = highlightedPIEvenCounts?.includes(m.p) ?? false;
          const label = `${m.p}P·${m.i}I`;
          const cls = `font-mono-num text-[9px] sm:text-[9.5px] font-bold tabular-nums px-0.5 py-[1px] rounded border leading-none whitespace-nowrap select-none transition-colors ${
            isPIActive
              ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
              : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-[#1a253a] dark:hover:text-white'
          }`;
          if (onSelectPIEvenCount) {
            return (
              <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-end">
                <button
                  type="button"
                  aria-pressed={isPIActive}
                  onClick={(e) => {
                    e.stopPropagation();
                    onActivate?.(draw.date);
                    onSelectPIEvenCount(m.p);
                  }}
                  title={`Filtrează după paritate ${m.p}P · ${m.i}I`}
                  className={`${cls} cursor-pointer`}
                >
                  {label}
                </button>
              </span>
            );
          }
          return (
            <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-end">
              <span className={cls}>{label}</span>
            </span>
          );
        };

        const renderMainChip = (n: number, keyPrefix: string, idx: number) => {
          const origIdx = draw.mainNumbers.indexOf(n);
          const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
          const meta = PARITY_META[info.category];
          return (
            <span
              key={`${keyPrefix}-${n}-${idx}`}
              className={`min-w-[17px] sm:min-w-[19px] h-[16px] px-0.5 rounded inline-flex items-center justify-center text-white text-[9.5px] sm:text-[10px] font-bold leading-none shrink-0 ${meta.bgClass}`}
            >
              {n}
            </span>
          );
        };

        if (numbersMode === 'compact') {
          return (
            <div className="flex items-center gap-1.5 pt-0.5 pb-0.5 leading-none font-mono-num tabular-nums">
              <span className="w-[46px] sm:w-[50px] shrink-0 text-[9.5px] font-semibold text-amber-700 dark:text-amber-300 text-center">
                {draw.date.slice(0, 5)}
              </span>
              {renderPISlot()}
              <div className="flex-1 flex items-center justify-center gap-1.5 min-w-0 text-[10.5px] sm:text-[11px] font-bold">
                <span className="inline-flex items-center gap-1">
                  {sortedMain.map((n, idx) => renderMainChip(n, 'rn', idx))}
                </span>
                <span className="text-slate-400 dark:text-slate-500 font-semibold text-[10px]">
                  +
                </span>
                <span className="inline-flex items-center gap-1">
                  {draw.euroNumbers.map((n, idx) => {
                    const info = m.euroInfo[idx];
                    const meta = PARITY_META[info.category];
                    return (
                      <span
                        key={`re-${n}-${idx}`}
                        className={`min-w-[18px] h-[16px] px-0.5 rounded-full inline-flex items-center justify-center text-white text-[10px] leading-none ${meta.bgClass}`}
                      >
                        {n}
                      </span>
                    );
                  })}
                </span>
              </div>
              <span className="w-[38px] sm:w-[40px] shrink-0" aria-hidden="true" />
            </div>
          );
        }

        if (numbersMode === 'halves') {
          const lowNums = sortedMain.filter((n) => n <= 25);
          const highNums = sortedMain.filter((n) => n > 25);

          return (
            <div className="flex items-center gap-1.5 pt-0.5 pb-0.5 leading-none font-mono-num tabular-nums">
              <span className="w-[46px] sm:w-[50px] shrink-0 text-[9.5px] font-semibold text-amber-700 dark:text-amber-300 text-center">
                {draw.date.slice(0, 5)}
              </span>
              {renderPISlot()}
              <div className="relative flex-1 flex items-center min-w-0">
                {showMidline && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1.5 -bottom-1 left-1/2 -translate-x-1/2 w-[1.5px] bg-amber-600/80 dark:bg-amber-400/80"
                  />
                )}
                {/* 1–25 right-aligned to midline */}
                <div className="w-1/2 flex items-center justify-end gap-[2px] sm:gap-1 pr-1.5 overflow-visible">
                  {lowNums.map((n, idx) => renderMainChip(n, 'hl', idx))}
                </div>
                {/* 26–50 left-aligned from midline */}
                <div className="w-1/2 flex items-center justify-start gap-[2px] sm:gap-1 pl-1.5 overflow-visible">
                  {highNums.map((n, idx) => renderMainChip(n, 'hh', idx))}
                </div>
              </div>
              {/* Fixed right column for Euro balls (e1 e2) */}
              <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-start gap-[2px] sm:gap-1">
                {draw.euroNumbers.map((n, idx) => {
                  const info = m.euroInfo[idx];
                  const meta = PARITY_META[info.category];
                  return (
                    <span
                      key={`he-${n}-${idx}`}
                      title={`Euro E${idx + 1}: ${n} (${info.category})`}
                      className={`min-w-[16px] sm:min-w-[18px] h-[16px] px-0.5 rounded-full inline-flex items-center justify-center text-white text-[9.5px] sm:text-[10px] font-bold leading-none shrink-0 ${meta.bgClass}`}
                    >
                      {n}
                    </span>
                  );
                })}
              </span>
            </div>
          );
        }

        if (numbersMode === 'halves_pi') {
          const lowEven = sortedMain.filter((n) => n <= 25 && n % 2 === 0);
          const lowOdd = sortedMain.filter((n) => n <= 25 && n % 2 !== 0);
          const highEven = sortedMain.filter((n) => n > 25 && n % 2 === 0);
          const highOdd = sortedMain.filter((n) => n > 25 && n % 2 !== 0);

          const renderSplitRow = (
            rowTag: 'P' | 'I',
            left: number[],
            right: number[],
            prefix: string
          ) => (
            <div className="relative flex items-center min-h-[17px]">
              {showMidline && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[1.5px] bg-amber-600/80 dark:bg-amber-400/80 ${
                    rowTag === 'P' ? '-top-1.5 -bottom-0.5' : '-top-0.5 -bottom-1'
                  }`}
                />
              )}
              <div className="w-1/2 flex items-center justify-end gap-[2px] sm:gap-1 pr-1.5 overflow-visible">
                {left.map((n, idx) => renderMainChip(n, `${prefix}l`, idx))}
              </div>
              <div className="w-1/2 flex items-center justify-start gap-[2px] sm:gap-1 pl-1.5 overflow-visible">
                {right.map((n, idx) => renderMainChip(n, `${prefix}h`, idx))}
              </div>
            </div>
          );

          const totalEven = lowEven.length + highEven.length;
          const totalOdd = lowOdd.length + highOdd.length;
          const isPIActive = highlightedPIEvenCounts?.includes(m.p) ?? false;

          const renderRowLabel = (tag: 'P' | 'I', count: number) => {
            const text = showPI ? `${count}${tag}` : tag;
            const toneCls =
              tag === 'P'
                ? isPIActive
                  ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
                  : `border-transparent text-sky-700 dark:text-sky-300 hover:bg-slate-200/70 dark:hover:bg-[#1a253a] ${count === 0 ? 'opacity-45' : ''}`
                : isPIActive
                  ? 'bg-sky-600 text-white border-sky-600 ring-1 ring-amber-400'
                  : `border-transparent text-rose-700 dark:text-rose-300 hover:bg-slate-200/70 dark:hover:bg-[#1a253a] ${count === 0 ? 'opacity-45' : ''}`;
            const cls = `font-mono-num text-[9.5px] sm:text-[10px] font-bold tabular-nums leading-none h-[16px] px-1 rounded border inline-flex items-center justify-center transition-colors select-none whitespace-nowrap ${toneCls}`;
            const tip =
              tag === 'P'
                ? `${count} Pare în total (1–25: ${lowEven.length} · 26–50: ${highEven.length})`
                : `${count} Impare în total (1–25: ${lowOdd.length} · 26–50: ${highOdd.length})`;

            if (onSelectPIEvenCount) {
              return (
                <button
                  type="button"
                  aria-pressed={isPIActive}
                  onClick={(e) => {
                    e.stopPropagation();
                    onActivate?.(draw.date);
                    onSelectPIEvenCount(m.p);
                  }}
                  title={`${tip} — click pentru filtrare ${m.p}P·${m.i}I`}
                  className={`${cls} cursor-pointer`}
                >
                  {text}
                </button>
              );
            }
            return (
              <span title={tip} className={cls}>
                {text}
              </span>
            );
          };

          return (
            <div className="flex items-stretch gap-1.5 pt-0.5 pb-0.5 leading-none font-mono-num tabular-nums">
              {/* Date cleanly centered under #ID */}
              <div className="w-[46px] sm:w-[50px] shrink-0 flex items-center justify-center">
                <span className="text-[9.5px] font-semibold text-amber-700 dark:text-amber-300 leading-none">
                  {draw.date.slice(0, 5)}
                </span>
              </div>

              {/* Count + P / I row labels under ← margin (e.g. 4P / 1I) */}
              <div className="w-[38px] sm:w-[40px] shrink-0 flex flex-col items-end justify-between py-[1px]">
                {renderRowLabel('P', totalEven)}
                {renderRowLabel('I', totalOdd)}
              </div>

              {/* Two rows (P then I), BOTH strictly aligned to the 1–25 | 26–50 golden midline */}
              <div className="flex-1 flex flex-col gap-[2px] min-w-0">
                {renderSplitRow('P', lowEven, highEven, 'hpe')}
                {renderSplitRow('I', lowOdd, highOdd, 'hpo')}
              </div>

              {/* Fixed right column for Euro balls (e1 e2), vertically centered */}
              <span className="w-[38px] sm:w-[40px] shrink-0 inline-flex items-center justify-start gap-[2px] sm:gap-1 self-center">
                {draw.euroNumbers.map((n, idx) => {
                  const info = m.euroInfo[idx];
                  const meta = PARITY_META[info.category];
                  return (
                    <span
                      key={`hpeu-${n}-${idx}`}
                      title={`Euro E${idx + 1}: ${n} (${info.category})`}
                      className={`min-w-[16px] sm:min-w-[18px] h-[16px] px-0.5 rounded-full inline-flex items-center justify-center text-white text-[9.5px] sm:text-[10px] font-bold leading-none shrink-0 ${meta.bgClass}`}
                    >
                      {n}
                    </span>
                  );
                })}
              </span>
            </div>
          );
        }

        return null;
      })()}
    </div>
  );
});
