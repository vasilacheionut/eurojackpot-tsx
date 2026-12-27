import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, Fingerprint, RotateCcw } from 'lucide-react';
import type { Draw } from '../types/eurojackpot';
import { analyzeNumber, PARITY_META } from '../utils/eurojackpotMath';
import {
  computeExclusion25Analysis,
  computeFingerprintAnalysis,
  computeWalkForwardRealityCheck,
  DEFAULT_FINGERPRINT_KEYS,
  FINGERPRINT_OPTIONS,
  formatFingerprintValue,
  type ExclusionRuleKey,
  type FingerprintKey,
  type FingerprintSourceRole,
} from '../utils/fingerprintStats';

export type { FingerprintSourceRole };

interface FingerprintPanelProps {
  allDraws: Draw[];
  anteriorDraw: Draw | null;
  istoricDraw: Draw | null;
  viitorDraw: Draw | null;
  anteriorIndex: number;
  istoricIndex: number;
  viitorIndex: number;
  sourceRole: FingerprintSourceRole;
  onChangeSourceRole: (role: FingerprintSourceRole) => void;
  selectedKeys: FingerprintKey[];
  onChangeSelectedKeys: (next: FingerprintKey[]) => void;
}

function formatShortDate(date: string): string {
  return date.slice(0, 5);
}

export const FingerprintPanel: React.FC<FingerprintPanelProps> = ({
  allDraws,
  anteriorDraw,
  istoricDraw,
  viitorDraw,
  anteriorIndex,
  istoricIndex,
  viitorIndex,
  sourceRole,
  onChangeSourceRole,
  selectedKeys,
  onChangeSelectedKeys,
}) => {
  const { sourceDraw, sourceIndex, actualNextDraw, actualNextLabel } = useMemo(() => {
    if (sourceRole === 'anterior' && anteriorDraw) {
      return {
        sourceDraw: anteriorDraw,
        sourceIndex: anteriorIndex,
        actualNextDraw: istoricDraw,
        actualNextLabel: istoricDraw ? `Istoric ${formatShortDate(istoricDraw.date)}` : null,
      };
    }
    if (sourceRole === 'viitor' && viitorDraw) {
      return {
        sourceDraw: viitorDraw,
        sourceIndex: viitorIndex,
        actualNextDraw: null as Draw | null,
        actualNextLabel: null as string | null,
      };
    }
    const fallback = istoricDraw ?? viitorDraw ?? anteriorDraw;
    const fallbackIdx =
      fallback === istoricDraw
        ? istoricIndex
        : fallback === viitorDraw
          ? viitorIndex
          : anteriorIndex;
    return {
      sourceDraw: fallback,
      sourceIndex: fallbackIdx,
      actualNextDraw: fallback === istoricDraw ? viitorDraw : null,
      actualNextLabel:
        fallback === istoricDraw && viitorDraw
          ? `Viitor ${formatShortDate(viitorDraw.date)}`
          : null,
    };
  }, [
    sourceRole,
    anteriorDraw,
    istoricDraw,
    viitorDraw,
    anteriorIndex,
    istoricIndex,
    viitorIndex,
  ]);

  const historySlice = useMemo(() => {
    if (sourceIndex >= 0) return allDraws.slice(sourceIndex);
    return allDraws;
  }, [allDraws, sourceIndex]);

  const historyOffset = sourceIndex >= 0 ? sourceIndex : 0;

  const [expandedExclusionRule, setExpandedExclusionRule] = useState<ExclusionRuleKey>('hottest');

  const exclusion25 = useMemo(() => {
    if (!sourceDraw || historySlice.length === 0) return null;
    return computeExclusion25Analysis(historySlice, actualNextDraw);
  }, [sourceDraw, historySlice, actualNextDraw]);

  const analysis = useMemo(() => {
    if (!sourceDraw) return null;
    return computeFingerprintAnalysis(
      historySlice,
      sourceDraw,
      selectedKeys,
      allDraws.length,
      historyOffset,
      actualNextDraw
    );
  }, [historySlice, sourceDraw, selectedKeys, allDraws.length, historyOffset, actualNextDraw]);

  const realityCheck = useMemo(
    () => computeWalkForwardRealityCheck(historySlice),
    [historySlice]
  );

  const toggleKey = (key: FingerprintKey) => {
    if (selectedKeys.includes(key)) {
      onChangeSelectedKeys(selectedKeys.filter((k) => k !== key));
    } else {
      onChangeSelectedKeys([...selectedKeys, key]);
    }
  };

  if (!sourceDraw || !analysis) {
    return null;
  }

  const formatDelta = (val: number, base: number, decimals = 1) => {
    const diff = val - base;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff.toFixed(decimals)}`;
  };

  const roles: Array<{ id: FingerprintSourceRole; label: string; draw: Draw | null }> = [
    { id: 'anterior', label: 'Anterior', draw: anteriorDraw },
    { id: 'istoric', label: 'Istoric', draw: istoricDraw },
    { id: 'viitor', label: 'Viitor', draw: viitorDraw },
  ];

  return (
    <div className="rounded-2xl border border-sky-500/35 dark:border-sky-400/30 bg-white/95 dark:bg-[#10192b] p-3 sm:p-4 shadow-xs space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Fingerprint className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Amprente istorice
            </span>
            <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/25">
              {analysis.matchCount}/{analysis.totalHistoryPairs} perechi
            </span>
          </div>
          <p className="text-[11.5px] sm:text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Caută strict în trecutul anterior extragerii sursă (fără date din viitor) și arată ce a urmat concret imediat după.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 shrink-0">
          {roles.map((r) => {
            if (!r.draw) return null;
            const active = sourceRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSourceRole(r.id)}
                className={`h-[28px] px-2 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-sky-500 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                    : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#172236] text-slate-600 dark:text-slate-300 hover:border-sky-400/60'
                }`}
              >
                {r.label} {formatShortDate(r.draw.date)}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onChangeSelectedKeys(DEFAULT_FINGERPRINT_KEYS)}
            title="Resetează criteriile amprentei"
            className="h-[28px] px-2 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#172236] text-slate-600 dark:text-slate-300 hover:border-slate-400 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Fingerprint criteria chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {FINGERPRINT_OPTIONS.map((opt) => {
          const active = selectedKeys.includes(opt.key);
          const valText = formatFingerprintValue(sourceDraw, opt.key);
          return (
            <button
              key={opt.key}
              type="button"
              aria-pressed={active}
              title={opt.hint}
              onClick={() => toggleKey(opt.key)}
              className={`min-h-[28px] px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'border-sky-500 bg-sky-500/15 text-sky-900 dark:border-sky-400/70 dark:bg-sky-500/20 dark:text-sky-100'
                  : 'border-slate-200/90 dark:border-[#24334d] bg-slate-50/70 dark:bg-[#141f33] text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
              }`}
            >
              <span>{opt.label}</span>
              <span className="font-mono-num tabular-nums text-[10px] font-bold opacity-85">
                {valText}
              </span>
            </button>
          );
        })}
      </div>

      {/* Match summary & next-draw distributions */}
      {analysis.matchCount > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {/* Averages after this fingerprint */}
          <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#141f33] p-2.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Media extragerii următoare (vs media totală)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] font-mono-num tabular-nums">
              {[
                {
                  label: 'Sumă B',
                  val: analysis.avgSumB.toFixed(1),
                  base: analysis.baseAvgSumB.toFixed(1),
                  delta: formatDelta(analysis.avgSumB, analysis.baseAvgSumB, 1),
                },
                {
                  label: 'Pare (P)',
                  val: analysis.avgP.toFixed(2),
                  base: analysis.baseAvgP.toFixed(2),
                  delta: formatDelta(analysis.avgP, analysis.baseAvgP, 2),
                },
                {
                  label: '1–25',
                  val: analysis.avgLow.toFixed(2),
                  base: analysis.baseAvgLow.toFixed(2),
                  delta: formatDelta(analysis.avgLow, analysis.baseAvgLow, 2),
                },
                {
                  label: 'Culori',
                  val: analysis.avgCulori.toFixed(2),
                  base: analysis.baseAvgCulori.toFixed(2),
                  delta: formatDelta(analysis.avgCulori, analysis.baseAvgCulori, 2),
                },
                {
                  label: 'Bile comune',
                  val: analysis.avgMainOverlap.toFixed(2),
                  base: analysis.baseAvgMainOverlap.toFixed(2),
                  delta: formatDelta(analysis.avgMainOverlap, analysis.baseAvgMainOverlap, 2),
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-slate-200/70 dark:border-[#22304a] bg-white dark:bg-[#0f1727] px-2 py-1.5"
                >
                  <div className="text-[10px] font-sans font-medium text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white leading-tight">
                    {stat.val}
                  </div>
                  <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                    bază {stat.base} ({stat.delta})
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top balls appearing in next draws */}
          <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#141f33] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Top bile apărute imediat după
              </span>
              {analysis.actualNextTopMainHits !== null && actualNextLabel && (
                <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  {actualNextLabel}: {analysis.actualNextTopMainHits}/{analysis.topMainBalls.length} B
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 w-9 shrink-0">
                  B (10%)
                </span>
                {analysis.topMainBalls.map((item) => (
                  <span
                    key={item.ball}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border font-mono-num tabular-nums text-[11px] font-bold ${
                      item.hitActualNext
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-[#2a3b58] bg-white dark:bg-[#0f1727] text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <span>{item.ball}</span>
                    <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                      {item.pct.toFixed(0)}%
                    </span>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 w-9 shrink-0">
                  Euro
                </span>
                {analysis.topEuroBalls.map((item) => (
                  <span
                    key={item.ball}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border font-mono-num tabular-nums text-[11px] font-bold ${
                      item.hitActualNext
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                        : 'border-amber-300/60 dark:border-amber-500/35 bg-white dark:bg-[#0f1727] text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <span>{item.ball}</span>
                    <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                      {item.pct.toFixed(0)}%
                    </span>
                  </span>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Pe eșantioane mici, procentele par mari pur din întâmplare. Verifică mai jos testul orb pe tot istoricul.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#141f33] px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Nicio extragere anterioară nu are exact combinația selectată de criterii. Dezactivează 1–2 criterii pentru a lărgi amprenta.
        </div>
      )}

      {/* Out-of-sample walk-forward verification strip */}
      {realityCheck && (
        <div className="rounded-xl border border-amber-500/30 dark:border-amber-400/25 bg-amber-50/55 dark:bg-amber-950/20 px-3 py-2 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-amber-900 dark:text-amber-200">
              Test orb real ({realityCheck.testPairs} extrageri testate din {realityCheck.totalDraws})
            </span>
            <span className="font-mono-num tabular-nums text-[10px] font-semibold text-amber-800 dark:text-amber-300">
              Așteptat la întâmplare: 10.0%
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono-num tabular-nums text-slate-700 dark:text-slate-200">
            <span>
              Top-5 frecvente: <strong>{realityCheck.topFreqHitPct.toFixed(2)}%</strong>
            </span>
            <span>
              Top-5 tranziții t→t+1: <strong>{realityCheck.topTransHitPct.toFixed(2)}%</strong>
            </span>
            <span>
              Repetare bilă trecută: <strong>{realityCheck.repeatMainPct.toFixed(2)}%</strong>
            </span>
            <span>
              Uniformitate χ²: <strong>{realityCheck.chi2.toFixed(1)}</strong>{' '}
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                (prag {realityCheck.chi2Critical.toFixed(1)} — {realityCheck.isUniform ? 'uniform' : 'abateri'})
              </span>
            </span>
          </div>
        </div>
      )}

      {/* Leak-free 25-from-50 exclusion test */}
      {exclusion25 && (
        <div className="rounded-xl border border-slate-200/80 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#141f33] p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              Excludere 25 din 50 (test orb, fără viitor)
            </span>
            <span className="font-mono-num tabular-nums text-[10px] text-slate-500 dark:text-slate-400">
              Aleator: {exclusion25.expectedAvgHits.toFixed(2)}/5 · 5/5 în 25:{' '}
              {exclusion25.expectedAll5Pct.toFixed(2)}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {exclusion25.rules.map((rule) => {
              const isSelected = expandedExclusionRule === rule.key;
              const missedCount = rule.actualHits !== null ? 5 - rule.actualHits : null;
              return (
                <button
                  key={rule.key}
                  type="button"
                  onClick={() => setExpandedExclusionRule(rule.key)}
                  className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/35 ring-1 ring-sky-500/30'
                      : 'border-slate-200/80 dark:border-[#22304a] bg-white dark:bg-[#0f1727] hover:border-slate-300 dark:hover:border-[#324669]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {rule.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {rule.actualHits !== null && missedCount !== null && (
                        <>
                          <span
                            className={`font-mono-num tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              rule.actualHits === 5
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-200/75 dark:bg-slate-700/70 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            +{rule.actualHits}/5
                          </span>
                          {missedCount > 0 && (
                            <span className="font-mono-num tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300">
                              −{missedCount}/5
                            </span>
                          )}
                        </>
                      )}
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                          isSelected ? 'rotate-180 text-sky-500' : ''
                        }`}
                      />
                    </div>
                  </div>
                  <div className="text-[9.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {rule.hint}
                  </div>
                  {rule.historyTested > 0 ? (
                    <div className="mt-1.5 font-mono-num tabular-nums text-[10.5px] text-slate-700 dark:text-slate-200 space-y-0.5">
                      <div>
                        Medie: <strong>{rule.avgHits.toFixed(2)}/5</strong>
                      </div>
                      <div>
                        5/5: <strong>{rule.all5Pct.toFixed(2)}%</strong>{' '}
                        <span className="text-[9.5px] text-slate-500 dark:text-slate-400">
                          ({rule.all5Count}/{rule.historyTested})
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[9.5px] text-slate-500 dark:text-slate-400">
                      Minim 30 extrageri pentru test istoric.
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {(() => {
            const activeRule = exclusion25.rules.find((r) => r.key === expandedExclusionRule);
            if (!activeRule) return null;
            const hitSet = new Set(activeRule.actualHitBalls);
            const actualNextSet = actualNextDraw ? new Set(actualNextDraw.mainNumbers) : null;
            const missedBalls = actualNextSet
              ? activeRule.excludedBalls.filter((ball) => actualNextSet.has(ball))
              : [];

            const exclLow = activeRule.excludedBalls.filter((b) => b <= 25);
            const exclHigh = activeRule.excludedBalls.filter((b) => b >= 26);
            const keptLow = activeRule.keptBalls.filter((b) => b <= 25);
            const keptHigh = activeRule.keptBalls.filter((b) => b >= 26);

            const renderBallChip = (
              ball: number,
              isMarked: boolean,
              variant: 'excluded' | 'kept'
            ) => {
              const cat = analyzeNumber(ball).category;
              const parityMeta = PARITY_META[cat];
              const markedCls = `${parityMeta.bgClass} border-transparent ring-1 ring-black/10 dark:ring-white/25 font-bold shadow-xs`;
              const unmarkedCls =
                variant === 'excluded'
                  ? 'border-slate-200/80 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#141f33]/70 text-slate-500 dark:text-slate-400'
                  : 'border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#141f33] text-slate-700 dark:text-slate-200 font-semibold';
              return (
                <span
                  key={`${variant}-${ball}`}
                  title={isMarked ? `${ball} (${cat} · ${parityMeta.label})` : String(ball)}
                  className={`min-w-[24px] text-center px-1 py-0.5 rounded border ${
                    isMarked ? markedCls : unmarkedCls
                  }`}
                >
                  {ball}
                </span>
              );
            };

            const renderHalfCard = (
              label: string,
              nums: number[],
              markedSet: Set<number> | null,
              variant: 'excluded' | 'kept'
            ) => {
              const evens = nums.filter((b) => b % 2 === 0);
              const odds = nums.filter((b) => b % 2 !== 0);
              return (
                <div className="rounded-md border border-slate-200/70 dark:border-[#1f2e48] bg-slate-50/50 dark:bg-[#111b2d]/60 p-1.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num tabular-nums">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {label} ({nums.length})
                    </span>
                    <span className="text-[9.5px] text-slate-500 dark:text-slate-400">
                      {evens.length}P · {odds.length}I
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-start gap-1.5">
                      <span className="text-[9.5px] font-mono-num tabular-nums font-semibold text-sky-700 dark:text-sky-300 w-[44px] shrink-0 pt-0.5">
                        P ({evens.length})
                      </span>
                      <div className="flex flex-wrap gap-1 font-mono-num tabular-nums text-[10.5px] min-h-[20px] items-center">
                        {evens.length > 0 ? (
                          evens.map((ball) =>
                            renderBallChip(ball, markedSet ? markedSet.has(ball) : false, variant)
                          )
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">—</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5 pt-1 border-t border-slate-200/50 dark:border-[#1c2942]">
                      <span className="text-[9.5px] font-mono-num tabular-nums font-semibold text-amber-700 dark:text-amber-300 w-[44px] shrink-0 pt-0.5">
                        I ({odds.length})
                      </span>
                      <div className="flex flex-wrap gap-1 font-mono-num tabular-nums text-[10.5px] min-h-[20px] items-center">
                        {odds.length > 0 ? (
                          odds.map((ball) =>
                            renderBallChip(ball, markedSet ? markedSet.has(ball) : false, variant)
                          )
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            };

            const renderHalves = (
              low: number[],
              high: number[],
              markedSet: Set<number> | null,
              variant: 'excluded' | 'kept'
            ) => (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {renderHalfCard('1–25', low, markedSet, variant)}
                {renderHalfCard('26–50', high, markedSet, variant)}
              </div>
            );

            return (
              <div className="rounded-lg border border-slate-200/80 dark:border-[#22304a] bg-white dark:bg-[#0f1727] p-2.5 space-y-2.5">
                {actualNextSet && actualNextLabel && activeRule.actualHits !== null && (
                  <div className="rounded-md bg-slate-100/80 dark:bg-[#141f33] px-2 py-1.5 text-[10.5px] text-slate-700 dark:text-slate-200 leading-snug flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Pe <strong>{actualNextLabel}</strong> cu regula{' '}
                      <strong>{activeRule.label}</strong>: ai păstrat{' '}
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {activeRule.actualHits}/5 bile
                      </strong>{' '}
                      și ai exclus din greșeală{' '}
                      <strong className="text-rose-700 dark:text-rose-300">
                        {missedBalls.length}/5 bile bune
                      </strong>
                      {missedBalls.length > 0 ? ` (${missedBalls.join(', ')}).` : '.'}
                    </span>
                    <span className="inline-flex items-center gap-2 text-[9.5px] font-mono-num font-bold text-slate-500 dark:text-slate-400 shrink-0">
                      {(['PP', 'PI', 'IP', 'II'] as const).map((code) => (
                        <span key={code} className="inline-flex items-center gap-1">
                          <span
                            className={`w-2 h-2 rounded-full ${PARITY_META[code].dotBgClass}`}
                          />
                          {code}
                        </span>
                      ))}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
                    <span className="font-bold text-rose-700 dark:text-rose-300">
                      Excluse (25)
                    </span>
                    {actualNextLabel && actualNextSet && (
                      <span className="font-mono-num tabular-nums text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                        {missedBalls.length}/5 ieșite în {actualNextLabel}
                      </span>
                    )}
                  </div>
                  {renderHalves(exclLow, exclHigh, actualNextSet, 'excluded')}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#1d2a42]">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {activeRule.label} păstrate (25)
                    </span>
                    {actualNextLabel && activeRule.actualHits !== null && (
                      <span className="font-mono-num tabular-nums text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {activeRule.actualHits}/5 prinse în {actualNextLabel}
                      </span>
                    )}
                  </div>
                  {renderHalves(keptLow, keptHigh, hitSet, 'kept')}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Matched historical pairs list */}
      {analysis.matches.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
            Ultimele cazuri găsite în istoric (amprentă → extragerea imediat următoare)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-[220px] overflow-y-auto pr-0.5">
            {analysis.matches.map((pair) => (
              <div
                key={`${pair.source.date}-${pair.next.date}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#141f33] px-2.5 py-1.5 text-[11px] font-mono-num tabular-nums"
              >
                <div className="min-w-0">
                  <span className="text-slate-500 dark:text-slate-400">
                    #{pair.sourceNumber} ({formatShortDate(pair.source.date)}) →
                  </span>{' '}
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    #{pair.nextNumber} ({pair.next.date.slice(0, 5)}.{pair.next.year})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sky-700 dark:text-sky-300 font-semibold">
                    {[...pair.next.mainNumbers].sort((a, b) => a - b).join('-')}
                  </span>
                  <span className="text-amber-700 dark:text-amber-300 font-semibold">
                    +{[...pair.next.euroNumbers].sort((a, b) => a - b).join(',')}
                  </span>
                  <span className="px-1 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700/70 text-[9.5px] font-bold text-slate-700 dark:text-slate-200">
                    {pair.mainOverlap}+{pair.euroOverlap}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
