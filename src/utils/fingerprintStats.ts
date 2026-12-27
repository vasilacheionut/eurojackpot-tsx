import type { Draw } from '../types/eurojackpot';
import { getDrawMetrics } from './eurojackpotMath';

export type FingerprintKey =
  | 'pi'
  | 'low'
  | 'culori'
  | 'cats2d'
  | 'bDigitSum'
  | 'consec'
  | 'l1Sum'
  | 'l2Sum'
  | 'l3Sum'
  | 'l1Uniq'
  | 'l2Uniq'
  | 'l3Uniq'
  | 'euroL2'
  | 'absRoot'
  | 'absUniq';

export interface FingerprintOptionMeta {
  key: FingerprintKey;
  label: string;
  hint: string;
}

export const FINGERPRINT_OPTIONS: FingerprintOptionMeta[] = [
  { key: 'pi', label: 'P/I', hint: 'Același număr de bile pare/impare' },
  { key: 'low', label: '1-25/26-50', hint: 'Aceeași împărțire pe jumătăți' },
  { key: 'culori', label: 'Culori', hint: 'Același număr de culori 2D (2/4, 3/4, 4/4)' },
  { key: 'cats2d', label: '2D exact', hint: 'Aceleași count-uri PP/PI/IP/II' },
  { key: 'bDigitSum', label: 'B Σ (±1)', hint: 'Suma cifrelor principale cu toleranță ±1' },
  { key: 'consec', label: 'Lipite', hint: 'Același număr de bile consecutive' },
  { key: 'l1Sum', label: 'L1 Σ (±1)', hint: 'Suma L1 cu toleranță ±1' },
  { key: 'l2Sum', label: 'L2 Σ (±2)', hint: 'Suma L2 cu toleranță ±2' },
  { key: 'l3Sum', label: 'L3 Σ (±1)', hint: 'Suma L3 cu toleranță ±1' },
  { key: 'l1Uniq', label: 'L1 U', hint: 'Același număr de valori unice pe L1' },
  { key: 'l2Uniq', label: 'L2 U', hint: 'Același număr de valori unice pe L2' },
  { key: 'l3Uniq', label: 'L3 U', hint: 'Același număr de valori unice pe L3' },
  { key: 'euroL2', label: 'L2 Euro', hint: 'Aceeași diferență L2 între numerele Euro' },
  { key: 'absRoot', label: 'VA Răd. Σ', hint: 'Aceeași valoare absolută (1–9) a sumei extragerii' },
  { key: 'absUniq', label: 'VA U', hint: 'Același număr de valori absolute distincte (1–9)' },
];

export const DEFAULT_FINGERPRINT_KEYS: FingerprintKey[] = ['pi', 'low', 'culori'];

export type FingerprintSourceRole = 'anterior' | 'istoric' | 'viitor';

export const STORAGE_KEY_FINGERPRINTS = 'eurojackpot_comparatie_fingerprints_v1';
const VALID_FINGERPRINT_KEYS = new Set<string>(FINGERPRINT_OPTIONS.map((o) => o.key));

export interface StoredFingerprintState {
  open: boolean;
  source: FingerprintSourceRole;
  keys: FingerprintKey[];
}

export function loadFingerprintState(): StoredFingerprintState {
  const fallback: StoredFingerprintState = {
    open: false,
    source: 'istoric',
    keys: DEFAULT_FINGERPRINT_KEYS,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_FINGERPRINTS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredFingerprintState>;
    const source: FingerprintSourceRole =
      parsed.source === 'anterior' || parsed.source === 'istoric' || parsed.source === 'viitor'
        ? parsed.source
        : 'istoric';
    const keys = Array.isArray(parsed.keys)
      ? parsed.keys.filter(
          (k): k is FingerprintKey => typeof k === 'string' && VALID_FINGERPRINT_KEYS.has(k)
        )
      : DEFAULT_FINGERPRINT_KEYS;
    return {
      open: parsed.open === true,
      source,
      keys,
    };
  } catch {
    return fallback;
  }
}

export function saveFingerprintState(state: StoredFingerprintState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_FINGERPRINTS, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

interface DrawFingerprintVector {
  p: number;
  low: number;
  culori: number;
  pp: number;
  pi: number;
  ip: number;
  ii: number;
  bSum: number;
  bDigitSum: number;
  consec: number;
  l1Sum: number;
  l2Sum: number;
  l3Sum: number;
  l1Uniq: number;
  l2Uniq: number;
  l3Uniq: number;
  euroL2: number;
  absRoot: number;
  absUniq: number;
}

function buildVector(draw: Draw): DrawFingerprintVector {
  const m = getDrawMetrics(draw);
  const sortedMain = [...draw.mainNumbers].sort((a, b) => a - b);
  const gaps = sortedMain.slice(1).map((n, i) => n - sortedMain[i]);
  const euroL2 =
    draw.euroNumbers.length >= 2
      ? Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0])
      : NaN;

  return {
    p: m.p,
    low: m.lowCount,
    culori: m.culori,
    pp: m.pp,
    pi: m.pi,
    ip: m.ip,
    ii: m.ii,
    bSum: sortedMain.reduce((acc, v) => acc + v, 0),
    bDigitSum: m.bDigitSum,
    consec: gaps.filter((g) => g === 1).length,
    l1Sum: m.line1.reduce((acc, v) => acc + v, 0),
    l2Sum: m.line2.reduce((acc, v) => acc + v, 0),
    l3Sum: m.line3.reduce((acc, v) => acc + v, 0),
    l1Uniq: new Set(m.line1).size,
    l2Uniq: new Set(m.line2).size,
    l3Uniq: new Set(m.line3).size,
    euroL2,
    absRoot: m.absRoot,
    absUniq: m.distinctAbs,
  };
}

function matchesByKeys(
  target: DrawFingerprintVector,
  candidate: DrawFingerprintVector,
  keys: FingerprintKey[]
): boolean {
  for (const key of keys) {
    switch (key) {
      case 'pi':
        if (target.p !== candidate.p) return false;
        break;
      case 'low':
        if (target.low !== candidate.low) return false;
        break;
      case 'culori':
        if (target.culori !== candidate.culori) return false;
        break;
      case 'cats2d':
        if (
          target.pp !== candidate.pp ||
          target.pi !== candidate.pi ||
          target.ip !== candidate.ip ||
          target.ii !== candidate.ii
        ) {
          return false;
        }
        break;
      case 'bDigitSum':
        if (Math.abs(target.bDigitSum - candidate.bDigitSum) > 1) return false;
        break;
      case 'consec':
        if (target.consec !== candidate.consec) return false;
        break;
      case 'l1Sum':
        if (Math.abs(target.l1Sum - candidate.l1Sum) > 1) return false;
        break;
      case 'l2Sum':
        if (Math.abs(target.l2Sum - candidate.l2Sum) > 2) return false;
        break;
      case 'l3Sum':
        if (Math.abs(target.l3Sum - candidate.l3Sum) > 1) return false;
        break;
      case 'l1Uniq':
        if (target.l1Uniq !== candidate.l1Uniq) return false;
        break;
      case 'l2Uniq':
        if (target.l2Uniq !== candidate.l2Uniq) return false;
        break;
      case 'l3Uniq':
        if (target.l3Uniq !== candidate.l3Uniq) return false;
        break;
      case 'euroL2':
        if (Number.isNaN(target.euroL2) || target.euroL2 !== candidate.euroL2) {
          return false;
        }
        break;
      case 'absRoot':
        if (target.absRoot !== candidate.absRoot) return false;
        break;
      case 'absUniq':
        if (target.absUniq !== candidate.absUniq) return false;
        break;
    }
  }
  return true;
}

export function formatFingerprintValue(draw: Draw, key: FingerprintKey): string {
  const v = buildVector(draw);
  switch (key) {
    case 'pi':
      return `${v.p}P/${5 - v.p}I`;
    case 'low':
      return `${v.low}/${5 - v.low}`;
    case 'culori':
      return `${v.culori}/4`;
    case 'cats2d':
      return `${v.pp}-${v.pi}-${v.ip}-${v.ii}`;
    case 'bDigitSum':
      return `${v.bDigitSum}`;
    case 'consec':
      return `${v.consec}`;
    case 'l1Sum':
      return `${v.l1Sum}`;
    case 'l2Sum':
      return `${v.l2Sum}`;
    case 'l3Sum':
      return `${v.l3Sum}`;
    case 'l1Uniq':
      return `${v.l1Uniq}`;
    case 'l2Uniq':
      return `${v.l2Uniq}`;
    case 'l3Uniq':
      return `${v.l3Uniq}`;
    case 'euroL2':
      return Number.isNaN(v.euroL2) ? '—' : `${v.euroL2}`;
    case 'absRoot':
      return `${v.absRoot}`;
    case 'absUniq':
      return `${v.absUniq}`;
  }
}

export interface FingerprintMatchPair {
  source: Draw;
  sourceNumber: number;
  next: Draw;
  nextNumber: number;
  mainOverlap: number;
  euroOverlap: number;
}

export interface FingerprintBallStat {
  ball: number;
  count: number;
  pct: number;
  hitActualNext: boolean;
}

export interface FingerprintAnalysisResult {
  totalHistoryPairs: number;
  matchCount: number;
  avgSumB: number;
  baseAvgSumB: number;
  avgP: number;
  baseAvgP: number;
  avgLow: number;
  baseAvgLow: number;
  avgCulori: number;
  baseAvgCulori: number;
  avgMainOverlap: number;
  baseAvgMainOverlap: number;
  topMainBalls: FingerprintBallStat[];
  topEuroBalls: FingerprintBallStat[];
  actualNextTopMainHits: number | null;
  actualNextTopEuroHits: number | null;
  matches: FingerprintMatchPair[];
}

export interface WalkForwardRealityCheck {
  totalDraws: number;
  testPairs: number;
  topFreqHitPct: number;
  topTransHitPct: number;
  repeatMainPct: number;
  chi2: number;
  chi2Critical: number;
  isUniform: boolean;
}

/**
 * Searches `historyDrawsDesc` (newest -> oldest, starting at or strictly before `sourceDraw`)
 * for draws sharing the selected fingerprint keys, then summarizes what ACTUALLY followed next.
 * Guaranteed zero data leakage: only pairs `(historyDrawsDesc[idx], historyDrawsDesc[idx - 1])`
 * for `idx >= 1` are used.
 */
export function computeFingerprintAnalysis(
  historyDrawsDesc: Draw[],
  sourceDraw: Draw,
  selectedKeys: FingerprintKey[],
  totalDrawsCount: number,
  historyStartOffset: number,
  actualNextDraw?: Draw | null
): FingerprintAnalysisResult {
  const targetVec = buildVector(sourceDraw);
  const totalHistoryPairs = Math.max(0, historyDrawsDesc.length - 1);

  let baseSumB = 0;
  let baseP = 0;
  let baseLow = 0;
  let baseCulori = 0;
  let baseOverlap = 0;

  let mSumB = 0;
  let mP = 0;
  let mLow = 0;
  let mCulori = 0;
  let mOverlap = 0;

  const nextMainCounts = new Uint16Array(51);
  const nextEuroCounts = new Uint16Array(13);
  const matches: FingerprintMatchPair[] = [];

  for (let idx = 1; idx < historyDrawsDesc.length; idx++) {
    const candidate = historyDrawsDesc[idx];
    const next = historyDrawsDesc[idx - 1];
    const candVec = buildVector(candidate);
    const nextVec = buildVector(next);

    const candMainSet = new Set(candidate.mainNumbers);
    let mainOverlap = 0;
    for (const n of next.mainNumbers) if (candMainSet.has(n)) mainOverlap++;

    baseSumB += nextVec.bSum;
    baseP += nextVec.p;
    baseLow += nextVec.low;
    baseCulori += nextVec.culori;
    baseOverlap += mainOverlap;

    if (selectedKeys.length === 0 || matchesByKeys(targetVec, candVec, selectedKeys)) {
      const candEuroSet = new Set(candidate.euroNumbers);
      let euroOverlap = 0;
      for (const e of next.euroNumbers) if (candEuroSet.has(e)) euroOverlap++;

      mSumB += nextVec.bSum;
      mP += nextVec.p;
      mLow += nextVec.low;
      mCulori += nextVec.culori;
      mOverlap += mainOverlap;

      for (const n of next.mainNumbers) {
        if (n >= 1 && n <= 50) nextMainCounts[n]++;
      }
      for (const e of next.euroNumbers) {
        if (e >= 1 && e <= 12) nextEuroCounts[e]++;
      }

      matches.push({
        source: candidate,
        sourceNumber: totalDrawsCount - (historyStartOffset + idx),
        next,
        nextNumber: totalDrawsCount - (historyStartOffset + idx - 1),
        mainOverlap,
        euroOverlap,
      });
    }
  }

  const denomBase = totalHistoryPairs || 1;
  const matchCount = matches.length;
  const denomMatch = matchCount || 1;

  const actualMainSet = actualNextDraw ? new Set(actualNextDraw.mainNumbers) : null;
  const actualEuroSet = actualNextDraw ? new Set(actualNextDraw.euroNumbers) : null;

  const topMainBalls: FingerprintBallStat[] = Array.from({ length: 50 }, (_, i) => ({
    ball: i + 1,
    count: nextMainCounts[i + 1],
    pct: matchCount > 0 ? (nextMainCounts[i + 1] / matchCount) * 100 : 0,
    hitActualNext: actualMainSet ? actualMainSet.has(i + 1) : false,
  }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || a.ball - b.ball)
    .slice(0, 5);

  const topEuroBalls: FingerprintBallStat[] = Array.from({ length: 12 }, (_, i) => ({
    ball: i + 1,
    count: nextEuroCounts[i + 1],
    pct: matchCount > 0 ? (nextEuroCounts[i + 1] / matchCount) * 100 : 0,
    hitActualNext: actualEuroSet ? actualEuroSet.has(i + 1) : false,
  }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || a.ball - b.ball)
    .slice(0, 4);

  return {
    totalHistoryPairs,
    matchCount,
    avgSumB: matchCount > 0 ? mSumB / denomMatch : 0,
    baseAvgSumB: totalHistoryPairs > 0 ? baseSumB / denomBase : 0,
    avgP: matchCount > 0 ? mP / denomMatch : 0,
    baseAvgP: totalHistoryPairs > 0 ? baseP / denomBase : 0,
    avgLow: matchCount > 0 ? mLow / denomMatch : 0,
    baseAvgLow: totalHistoryPairs > 0 ? baseLow / denomBase : 0,
    avgCulori: matchCount > 0 ? mCulori / denomMatch : 0,
    baseAvgCulori: totalHistoryPairs > 0 ? baseCulori / denomBase : 0,
    avgMainOverlap: matchCount > 0 ? mOverlap / denomMatch : 0,
    baseAvgMainOverlap: totalHistoryPairs > 0 ? baseOverlap / denomBase : 0,
    topMainBalls,
    topEuroBalls,
    actualNextTopMainHits:
      actualMainSet && topMainBalls.length > 0
        ? topMainBalls.filter((b) => b.hitActualNext).length
        : null,
    actualNextTopEuroHits:
      actualEuroSet && topEuroBalls.length > 0
        ? topEuroBalls.filter((b) => b.hitActualNext).length
        : null,
    matches: matches.slice(0, 40),
  };
}

/**
 * Out-of-sample walk-forward check:
 * Trains simple frequency & lag-1 transition signals on the older 50% of draws
 * and measures exact hit rate on the newer 50% blindly (expected random rate = 10.0%).
 */
export function computeWalkForwardRealityCheck(
  historyDrawsDesc: Draw[]
): WalkForwardRealityCheck | null {
  if (historyDrawsDesc.length < 40) return null;
  const chrono = historyDrawsDesc.slice().reverse(); // oldest -> newest
  const n = chrono.length;
  const split = Math.floor(n / 2);

  // Uniformity chi-square (df=49, p=0.05 critical = 66.34)
  const bFreq = new Uint16Array(51);
  for (const d of chrono) {
    for (const b of d.mainNumbers) {
      if (b >= 1 && b <= 50) bFreq[b]++;
    }
  }
  const expected = (n * 5) / 50;
  let chi2 = 0;
  for (let b = 1; b <= 50; b++) {
    const diff = bFreq[b] - expected;
    chi2 += (diff * diff) / expected;
  }

  // Train on older half [0 .. split - 1]
  const trainFreq = new Uint16Array(51);
  const trainCnt = new Uint16Array(51);
  const trainTrans = Array.from({ length: 51 }, () => new Uint16Array(51));
  for (let i = 0; i < split; i++) {
    for (const b of chrono[i].mainNumbers) trainFreq[b]++;
    if (i < split - 1) {
      for (const a of chrono[i].mainNumbers) {
        trainCnt[a]++;
        for (const b of chrono[i + 1].mainNumbers) trainTrans[a][b]++;
      }
    }
  }

  const top5Freq = Array.from({ length: 50 }, (_, i) => i + 1)
    .sort((a, b) => trainFreq[b] - trainFreq[a] || a - b)
    .slice(0, 5);

  let freqHits = 0;
  let transHits = 0;
  let repeatHits = 0;
  let totalPred = 0;

  for (let i = split; i < n - 1; i++) {
    const nextSet = new Set(chrono[i + 1].mainNumbers);
    for (const b of top5Freq) if (nextSet.has(b)) freqHits++;

    const transPick = Array.from({ length: 50 }, (_, idx) => {
      const b = idx + 1;
      let score = 0;
      for (const a of chrono[i].mainNumbers) {
        score += trainTrans[a][b] / Math.max(1, trainCnt[a]);
      }
      return { b, score };
    })
      .sort((x, y) => y.score - x.score || x.b - y.b)
      .slice(0, 5);
    for (const p of transPick) if (nextSet.has(p.b)) transHits++;

    for (const a of chrono[i].mainNumbers) if (nextSet.has(a)) repeatHits++;
    totalPred += 5;
  }

  const denom = totalPred || 1;
  return {
    totalDraws: n,
    testPairs: Math.max(0, n - 1 - split),
    topFreqHitPct: (freqHits / denom) * 100,
    topTransHitPct: (transHits / denom) * 100,
    repeatMainPct: (repeatHits / denom) * 100,
    chi2,
    chi2Critical: 66.34,
    isUniform: chi2 < 66.34,
  };
}

export type ExclusionRuleKey = 'hottest' | 'coldest' | 'overdue';

export interface ExclusionRuleSummary {
  key: ExclusionRuleKey;
  label: string;
  hint: string;
  keptBalls: number[];
  excludedBalls: number[];
  actualHits: number | null;
  actualHitBalls: number[];
  historyTested: number;
  avgHits: number;
  all5Count: number;
  all5Pct: number;
}

export interface Exclusion25Analysis {
  historyDraws: number;
  expectedAvgHits: number;
  expectedAll5Pct: number;
  rules: ExclusionRuleSummary[];
}

const ALL_MAIN_BALLS_50 = Array.from({ length: 50 }, (_, idx) => idx + 1);

/**
 * Strictly leak-free 25-from-50 exclusion test.
 * `historyDrawsDesc` must be newest-first ending at the decision draw (`sourceDraw`).
 */
export function computeExclusion25Analysis(
  historyDrawsDesc: Draw[],
  actualNextDraw: Draw | null
): Exclusion25Analysis {
  const chrono = [...historyDrawsDesc].reverse(); // oldest -> sourceDraw
  const n = chrono.length;
  const freq = new Array<number>(51).fill(0);
  const lastSeen = new Array<number>(51).fill(-1);

  const warmup = n >= 250 ? 200 : n >= 30 ? Math.min(50, Math.floor(n * 0.4)) : n;
  const accum: Record<ExclusionRuleKey, { hits: number; all5: number }> = {
    hottest: { hits: 0, all5: 0 },
    coldest: { hits: 0, all5: 0 },
    overdue: { hits: 0, all5: 0 },
  };
  let tested = 0;

  for (let i = 0; i < n; i++) {
    const nums = chrono[i].mainNumbers;
    if (i >= warmup) {
      const hot25 = new Set(
        [...ALL_MAIN_BALLS_50].sort((a, b) => freq[b] - freq[a] || a - b).slice(0, 25)
      );
      const cold25 = new Set(
        [...ALL_MAIN_BALLS_50].sort((a, b) => freq[a] - freq[b] || a - b).slice(0, 25)
      );
      const over25 = new Set(
        [...ALL_MAIN_BALLS_50].sort((a, b) => lastSeen[a] - lastSeen[b] || a - b).slice(0, 25)
      );
      const sets: Array<[ExclusionRuleKey, Set<number>]> = [
        ['hottest', hot25],
        ['coldest', cold25],
        ['overdue', over25],
      ];
      for (const [key, kept] of sets) {
        let h = 0;
        for (const ball of nums) {
          if (kept.has(ball)) h++;
        }
        accum[key].hits += h;
        if (h === 5) accum[key].all5++;
      }
      tested++;
    }
    for (const ball of nums) {
      if (ball >= 1 && ball <= 50) {
        freq[ball]++;
        lastSeen[ball] = i;
      }
    }
  }

  const nextSet = actualNextDraw ? new Set(actualNextDraw.mainNumbers) : null;

  const buildRule = (
    key: ExclusionRuleKey,
    label: string,
    hint: string,
    comparator: (a: number, b: number) => number
  ): ExclusionRuleSummary => {
    const ranked = [...ALL_MAIN_BALLS_50].sort(comparator);
    const keptBalls = ranked.slice(0, 25).sort((a, b) => a - b);
    const excludedBalls = ranked.slice(25).sort((a, b) => a - b);
    const actualHitBalls = nextSet ? keptBalls.filter((b) => nextSet.has(b)) : [];
    return {
      key,
      label,
      hint,
      keptBalls,
      excludedBalls,
      actualHits: nextSet ? actualHitBalls.length : null,
      actualHitBalls,
      historyTested: tested,
      avgHits: tested > 0 ? accum[key].hits / tested : 0,
      all5Count: accum[key].all5,
      all5Pct: tested > 0 ? (accum[key].all5 / tested) * 100 : 0,
    };
  };

  // Exact hypergeometric probability: C(25,5) / C(50,5) = 53130 / 2118760
  const expectedAll5Pct = (53130 / 2118760) * 100;

  return {
    historyDraws: n,
    expectedAvgHits: 2.5,
    expectedAll5Pct,
    rules: [
      buildRule(
        'hottest',
        '25 calde',
        'Excludi cele 25 mai rare din trecut',
        (a, b) => freq[b] - freq[a] || a - b
      ),
      buildRule(
        'coldest',
        '25 reci',
        'Excludi cele 25 mai dese din trecut',
        (a, b) => freq[a] - freq[b] || a - b
      ),
      buildRule(
        'overdue',
        '25 întârziate',
        'Excludi ultimele 25 ieșite',
        (a, b) => lastSeen[a] - lastSeen[b] || a - b
      ),
    ],
  };
}
