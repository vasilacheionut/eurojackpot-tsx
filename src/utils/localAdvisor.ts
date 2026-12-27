import type {
  Draw,
  Generator2Config,
  SimulationJournalEntry,
  TabId,
} from '../types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEFAULT_POSITIONAL_FILTERS,
  evaluateLiveSelectionAgainstCombos,
  getDrawMetrics,
  getSingularDigitCounts,
  hasActivePositionalFilters,
} from './eurojackpotMath';
import {
  countGenerator2HistoricalMatches,
  DEFAULT_GENERATOR2_CONFIG,
  enumerateAllCombinationsV2,
  generateCombinationsV2,
  getGenerator2ActiveChips,
  normalizeGenerator2Config,
  runHistoricalBacktestV2,
} from './generator2Solver';
import {
  buildBalancedRepeatAnchorConfig,
  buildRepeatAnchorProfiles,
  computeRepeatStats,
} from './repeatStats';

export interface ScopedHistorySummary {
  totalDraws: number;
  top10Hot: number[];
  top10Due: number[];
  top4EuroHot: number[];
  top4EuroDue: number[];
  top3DigitsHot: number[];
  top3DigitsDue: number[];
  pctCulori34: number;
  pctBalancedPI: number;
  pctBalancedHalves: number;
  avgDistinctDigits: number;
  avgL2: number;
  avgSpan: number;
  avgLeftGap: number;
  avgRightGap: number;
  avgMarginBalance: number;
  avgL2Min: number;
  avgL2Max: number;
  pctLipite0: number;
  pctLipite1: number;
  pctLipite2Plus: number;
  pctCentered5: number;
}

export interface AdvisorStrategy {
  id: string;
  title: string;
  tagline: string;
  explanation: string;
  historicalMatches: number;
  historicalPercent: string;
  config: Generator2Config;
}

export type FixRiskLevel = 'lejer' | 'hibrid' | 'mediu' | 'sniper';

export interface BuildShortFixOptions {
  batchIndex?: number;
  anchorMainB1?: number | null;
  anchorMainB5?: number | null;
  anchorEuroDiff?: number | null;
  minB5?: number | null;
}

export interface ShortFixCode {
  id: string;
  title: string;
  riskLevel: FixRiskLevel;
  riskLabel: string;
  compressionText: string;
  codeSignature: string;
  explanation: string;
  historicalMatches: number;
  historicalPercent: string;
  config: Generator2Config;
}

export interface RelaxedFixResult {
  config: Generator2Config;
  matches: number;
  percent: string;
  summary: string;
}

export interface UserFixComparison {
  hasUserFix: boolean;
  userMatches: number;
  userPercent: string;
  verdict: 'dead' | 'tight' | 'balanced' | 'none';
  message: string;
  relaxedSuggestion?: RelaxedFixResult;
}

export interface AdvisorDiagnosis {
  status: 'ok' | 'warning' | 'impossible';
  headline: string;
  details: string[];
  historicalMatches: number;
  historicalPercent: string;
  suggestedConfig?: Generator2Config;
  suggestedLabel?: string;
}

export interface AdvisorReply {
  text: string;
  recommendedConfig?: Generator2Config;
  actionLabel?: string;
  statsLine?: string;
}

export function normalizeRomanianText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function analyzeScopedHistory(draws: Draw[]): ScopedHistorySummary {
  const total = draws.length;
  const freq = Array<number>(51).fill(0);
  const lastSeen = Array<number>(51).fill(Infinity);
  const euroFreq = Array<number>(13).fill(0);
  const euroLastSeen = Array<number>(13).fill(Infinity);
  const digitFreq = Array<number>(10).fill(0);
  const digitLastSeen = Array<number>(10).fill(Infinity);

  let culori34 = 0;
  let balancedPI = 0;
  let balancedHalves = 0;
  let sumDistinctDigits = 0;
  let sumL2 = 0;
  let countL2 = 0;
  let sumSpan = 0;
  let sumLeftGap = 0;
  let sumRightGap = 0;
  let sumMarginBalance = 0;
  let sumL2Min = 0;
  let sumL2Max = 0;
  let lipite0 = 0;
  let lipite1 = 0;
  let lipite2Plus = 0;
  let centered5 = 0;

  draws.forEach((draw, idx) => {
    draw.mainNumbers.forEach((n) => {
      if (n >= 1 && n <= 50) {
        freq[n]++;
        if (lastSeen[n] === Infinity) lastSeen[n] = idx;
      }
    });
    draw.euroNumbers.forEach((e) => {
      if (e >= 1 && e <= 12) {
        euroFreq[e]++;
        if (euroLastSeen[e] === Infinity) euroLastSeen[e] = idx;
      }
    });

    const m = getDrawMetrics(draw);
    if (m.culori >= 3) culori34++;
    if (m.p === 2 || m.p === 3) balancedPI++;
    if (m.lowCount === 2 || m.lowCount === 3) balancedHalves++;
    sumDistinctDigits += m.distinctDigits;

    const sorted = [...draw.mainNumbers].sort((a, b) => a - b);
    const leftGap = sorted[0] - 1;
    const rightGap = 50 - sorted[4];
    const span = sorted[4] - sorted[0];
    const marginBalance = Math.abs(leftGap - rightGap);
    let drawMin = Infinity;
    let drawMax = 0;
    let consec = 0;
    for (const step of m.line2) {
      sumL2 += step;
      countL2++;
      if (step < drawMin) drawMin = step;
      if (step > drawMax) drawMax = step;
      if (step === 1) consec++;
    }
    sumSpan += span;
    sumLeftGap += leftGap;
    sumRightGap += rightGap;
    sumMarginBalance += marginBalance;
    if (drawMin !== Infinity) sumL2Min += drawMin;
    sumL2Max += drawMax;
    if (consec === 0) lipite0++;
    else if (consec === 1) lipite1++;
    else lipite2Plus++;
    if (marginBalance <= 5) centered5++;

    const { digitCounts } = getSingularDigitCounts(draw.mainNumbers);
    for (let d = 0; d <= 9; d++) {
      if (digitCounts[d] > 0) {
        digitFreq[d] += digitCounts[d];
        if (digitLastSeen[d] === Infinity) digitLastSeen[d] = idx;
      }
    }
  });

  const all50 = Array.from({ length: 50 }, (_, i) => i + 1);
  const all12 = Array.from({ length: 12 }, (_, i) => i + 1);
  const all10 = Array.from({ length: 10 }, (_, i) => i);

  const top10Hot = [...all50].sort((a, b) => freq[b] - freq[a] || a - b).slice(0, 10);
  const top10Due = [...all50]
    .sort((a, b) => {
      const ga = lastSeen[a] === Infinity ? 99999 : lastSeen[a];
      const gb = lastSeen[b] === Infinity ? 99999 : lastSeen[b];
      return gb - ga || a - b;
    })
    .slice(0, 10);

  const top4EuroHot = [...all12]
    .sort((a, b) => euroFreq[b] - euroFreq[a] || a - b)
    .slice(0, 4);
  const top4EuroDue = [...all12]
    .sort((a, b) => {
      const ga = euroLastSeen[a] === Infinity ? 99999 : euroLastSeen[a];
      const gb = euroLastSeen[b] === Infinity ? 99999 : euroLastSeen[b];
      return gb - ga || a - b;
    })
    .slice(0, 4);

  const top3DigitsHot = [...all10]
    .sort((a, b) => digitFreq[b] - digitFreq[a] || a - b)
    .slice(0, 3);
  const top3DigitsDue = [...all10]
    .sort((a, b) => {
      const ga = digitLastSeen[a] === Infinity ? 99999 : digitLastSeen[a];
      const gb = digitLastSeen[b] === Infinity ? 99999 : digitLastSeen[b];
      return gb - ga || a - b;
    })
    .slice(0, 3);

  const denom = Math.max(1, total);

  return {
    totalDraws: total,
    top10Hot,
    top10Due,
    top4EuroHot,
    top4EuroDue,
    top3DigitsHot,
    top3DigitsDue,
    pctCulori34: Math.round((culori34 / denom) * 1000) / 10,
    pctBalancedPI: Math.round((balancedPI / denom) * 1000) / 10,
    pctBalancedHalves: Math.round((balancedHalves / denom) * 1000) / 10,
    avgDistinctDigits: Math.round((sumDistinctDigits / denom) * 10) / 10,
    avgL2: Math.round((sumL2 / Math.max(1, countL2)) * 10) / 10,
    avgSpan: Math.round((sumSpan / denom) * 10) / 10,
    avgLeftGap: Math.round((sumLeftGap / denom) * 10) / 10,
    avgRightGap: Math.round((sumRightGap / denom) * 10) / 10,
    avgMarginBalance: Math.round((sumMarginBalance / denom) * 10) / 10,
    avgL2Min: Math.round((sumL2Min / denom) * 10) / 10,
    avgL2Max: Math.round((sumL2Max / denom) * 10) / 10,
    pctLipite0: Math.round((lipite0 / denom) * 1000) / 10,
    pctLipite1: Math.round((lipite1 / denom) * 1000) / 10,
    pctLipite2Plus: Math.round((lipite2Plus / denom) * 1000) / 10,
    pctCentered5: Math.round((centered5 / denom) * 1000) / 10,
  };
}

function makeStrategyEntry(
  id: string,
  title: string,
  tagline: string,
  explanation: string,
  config: Generator2Config,
  draws: Draw[]
): AdvisorStrategy {
  const historicalMatches = countGenerator2HistoricalMatches(config, draws);
  const historicalPercent =
    draws.length > 0 ? ((historicalMatches / draws.length) * 100).toFixed(1) : '0.0';
  return {
    id,
    title,
    tagline,
    explanation,
    historicalMatches,
    historicalPercent,
    config,
  };
}

export function buildAdvisorStrategies(
  draws: Draw[],
  currentCount = 5
): AdvisorStrategy[] {
  const count = Math.max(1, Math.min(20, currentCount));
  const stats = analyzeScopedHistory(draws);

  const balancedCfg = normalizeGenerator2Config({
    ...DEFAULT_GENERATOR2_CONFIG,
    count,
    diverseSpread: true,
    excludeLatest: true,
    headerFilters: {
      ...DEFAULT_HEADER_QUICK_FILTERS,
      piEvenCounts: [2, 3],
      halvesLowCounts: [2, 3],
      culoriCounts: [3, 4],
    },
  });

  const hotDuePool = Array.from(
    new Set([...stats.top10Hot.slice(0, 8), ...stats.top10Due.slice(0, 6)])
  ).sort((a, b) => a - b);

  const matrixHotCfg = normalizeGenerator2Config({
    ...DEFAULT_GENERATOR2_CONFIG,
    count,
    diverseSpread: true,
    excludeLatest: false,
    searchNumber: hotDuePool.join(', '),
    searchMatchMode: hotDuePool.length >= 3 ? 'min3' : 'any',
    searchEuro: stats.top4EuroHot.slice(0, 3).join(', '),
    euroMatchMode: 'any',
    headerFilters: {
      ...DEFAULT_HEADER_QUICK_FILTERS,
      piEvenCounts: [2, 3],
      culoriCounts: [3, 4],
    },
  });

  const dueChromCfg = normalizeGenerator2Config({
    ...DEFAULT_GENERATOR2_CONFIG,
    count,
    diverseSpread: true,
    excludeLatest: true,
    searchNumber: stats.top10Due.slice(0, 6).join(', '),
    searchMatchMode: stats.top10Due.length >= 2 ? 'min2' : 'any',
    searchEuro: stats.top4EuroDue.slice(0, 3).join(', '),
    euroMatchMode: 'any',
    headerFilters: {
      ...DEFAULT_HEADER_QUICK_FILTERS,
      culoriCounts: [4],
    },
    advancedRules: {
      ...DEFAULT_ADVANCED_RULES,
      distinctDigits: { op: '>=', val: '5' },
    },
  });

  const dispersionCfg = normalizeGenerator2Config({
    ...DEFAULT_GENERATOR2_CONFIG,
    count,
    diverseSpread: true,
    excludeLatest: true,
    searchLine4: stats.top3DigitsHot.slice(0, 2).join(', '),
    line4MatchMode: 'all',
    headerFilters: {
      ...DEFAULT_HEADER_QUICK_FILTERS,
      piEvenCounts: [2, 3],
      culoriCounts: [3, 4],
    },
    advancedRules: {
      ...DEFAULT_ADVANCED_RULES,
      l2: { op: '>=', val: '3', scope: 'all' },
    },
  });

  return [
    makeStrategyEntry(
      'echilibru_optim',
      'Echilibru Structural Maxim',
      '2–3 Pare · 1–25: 2–3 · Culori 3–4/4 · Fără ultima',
      `Acoperă zona cu cea mai mare densitate din istoric (${stats.pctCulori34}% au Culori 3–4/4, ${stats.pctBalancedPI}% au 2–3 pare, ${stats.pctBalancedHalves}% au jumătăți echilibrate).`,
      balancedCfg,
      draws
    ),
    makeStrategyEntry(
      'pool_matrice',
      'Pool Redus Matrice (Fierbinți + Absente)',
      `Min 3 din 14 numere (${stats.top10Hot.slice(0, 4).join(', ')}... + absente)`,
      `Combină Top 8 Fierbinți și Top 6 Absente calculate strict până la extragerea curentă, cu Euro din Top 3 Fierbinți (${stats.top4EuroHot.slice(0, 3).join(', ')}).`,
      matrixHotCfg,
      draws
    ),
    makeStrategyEntry(
      'revenire_absente',
      'Revenire Absente + 4/4 Culori',
      `Min 2 din Top 6 Absente (${stats.top10Due.slice(0, 6).join(', ')}) · Culori 4/4`,
      'Combină numerele cu cea mai mare întârziere din Matrice cu toate cele 4 clase cromatice și cel puțin 5 cifre distincte pe Linia 4.',
      dueChromCfg,
      draws
    ),
    makeStrategyEntry(
      'dispersie_l2',
      'Dispersie L2 ≥ 3 + Cifre L4 Fierbinți',
      `Pas L2 ≥ 3 · Cifre L4: ${stats.top3DigitsHot.slice(0, 2).join(', ')}`,
      'Evită aglomerările de numere consecutive (pas de cel puțin 3 între bile alăturate) și include cele mai active 2 cifre din Linia 4.',
      dispersionCfg,
      draws
    ),
  ];
}

function sortMapEntries(freqMap: Map<string, number>): Array<[string, number]> {
  return [...freqMap.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function pickRankedCandidate(
  entries: Array<[string, number]>,
  rankIndex: number,
  shouldSkip?: (key: string) => boolean
): [string, number] | null {
  if (entries.length === 0) return null;
  const preferred = shouldSkip
    ? entries.filter(([k]) => !shouldSkip(k))
    : entries;
  const pool = preferred.length > 0 ? preferred : entries;
  const idx = ((rankIndex % pool.length) + pool.length) % pool.length;
  return pool[idx];
}

function formatPosLabel4(vals: Array<number | null>): string {
  return vals.map((v) => (v === null ? '_' : String(v))).join(' · ');
}

function clampOptionalAnchor(
  val: number | null | undefined,
  min: number,
  max: number
): number | null {
  if (typeof val !== 'number' || !Number.isInteger(val)) return null;
  if (val < min || val > max) return null;
  return val;
}

export function buildShortFixCodes(
  draws: Draw[],
  currentCount = 5,
  options: BuildShortFixOptions = {}
): ShortFixCode[] {
  const count = Math.max(1, Math.min(20, currentCount));
  const total = draws.length;
  const batchIndex = Math.max(0, Math.floor(options.batchIndex ?? 0));
  const anchorB1 = clampOptionalAnchor(options.anchorMainB1, 1, 46);
  const anchorB5 = clampOptionalAnchor(options.anchorMainB5, 5, 50);
  const anchorED = clampOptionalAnchor(options.anchorEuroDiff, 1, 11);
  const requestedMinB5 = clampOptionalAnchor(options.minB5, 20, 49);

  const makeEntry = (
    id: string,
    title: string,
    riskLevel: FixRiskLevel,
    riskLabel: string,
    codeSignature: string,
    explanation: string,
    config: Generator2Config
  ): ShortFixCode => {
    const matches = countGenerator2HistoricalMatches(config, draws);
    const pctNum = total > 0 ? (matches / total) * 100 : 0;
    const pct = pctNum.toFixed(1);
    const compPct = Math.max(0, Math.min(99.9, 100 - pctNum)).toFixed(1);
    return {
      id,
      title,
      riskLevel,
      riskLabel,
      compressionText: total > 0 ? `Restrânge cu ~${compPct}%` : 'Ancoră compactă',
      codeSignature,
      explanation,
      historicalMatches: matches,
      historicalPercent: pct,
      config,
    };
  };

  // Fallback if no draws loaded
  if (total === 0) {
    const b1Val = anchorB1 ?? 1;
    const b5Val = anchorB5 ?? null;
    const edVal = anchorED ?? 1;
    const fallbackCfg = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [b1Val, null, null, null, b5Val],
        line3: [1, null, null, null],
        euroLine2: [edVal],
      },
    });
    return [
      makeEntry(
        'fix_fallback',
        'Cod Fix Scurt Clasic',
        'sniper',
        'Sniper (țintit)',
        `B1: ${b1Val}${b5Val !== null ? ` · B5: ${b5Val}` : ''} · L3: 1 · _ · _ · _ · L2 Euro: ${edVal}`,
        'Ancoră compactă pe Bila 1, prima tranziție L3 și pasul Euro.',
        fallbackCfg
      ),
    ];
  }

  // Filter draws matching user's optional anchors for frequency mining, falling back to full draws if empty
  const anchoredDraws = draws.filter((d) => {
    if (anchorB1 !== null && d.mainNumbers[0] !== anchorB1) return false;
    if (anchorB5 !== null && d.mainNumbers[4] !== anchorB5) return false;
    if (anchorED !== null && Math.abs(d.euroNumbers[1] - d.euroNumbers[0]) !== anchorED) {
      return false;
    }
    return true;
  });
  const miningDraws = anchoredDraws.length >= 3 ? anchoredDraws : draws;

  const l3Pos0Map = new Map<string, number>();
  const l3Pos3Map = new Map<string, number>();
  const b5L33Map = new Map<string, number>();
  const l10EuroMap = new Map<string, number>();
  const l20DigitMap = new Map<string, number>();
  const b1L30EuroMap = new Map<string, number>();
  const recentL323EuroMap = new Map<string, number>();

  miningDraws.forEach((draw, idx) => {
    const m = getDrawMetrics(draw);
    const b1 = draw.mainNumbers[0];
    const b5 = draw.mainNumbers[4];
    const euroDiff = Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0]);
    const l10 = m.line1[0];
    const l20 = m.line2[0];
    const l30 = m.line3[0];
    const l32 = m.line3[2];
    const l33 = m.line3[3];

    l3Pos0Map.set(`${l30}`, (l3Pos0Map.get(`${l30}`) ?? 0) + 1);
    l3Pos3Map.set(`${l33}`, (l3Pos3Map.get(`${l33}`) ?? 0) + 1);
    b5L33Map.set(`${b5}|${l33}`, (b5L33Map.get(`${b5}|${l33}`) ?? 0) + 1);
    l10EuroMap.set(`${l10}|${euroDiff}`, (l10EuroMap.get(`${l10}|${euroDiff}`) ?? 0) + 1);

    const kB1L30E = `${b1}|${l30}|${euroDiff}`;
    b1L30EuroMap.set(kB1L30E, (b1L30EuroMap.get(kB1L30E) ?? 0) + 1);

    if (idx < 80) {
      const kRec = `${l32}|${l33}|${euroDiff}`;
      recentL323EuroMap.set(kRec, (recentL323EuroMap.get(kRec) ?? 0) + 1);
    }

    const { digitCounts } = getSingularDigitCounts(draw.mainNumbers);
    for (let dig = 0; dig <= 9; dig++) {
      if (digitCounts[dig] > 0) {
        const k = `${l20}|${dig}|${euroDiff}`;
        l20DigitMap.set(k, (l20DigitMap.get(k) ?? 0) + 1);
      }
    }
  });

  const out: ShortFixCode[] = [];
  const usedL3Values = new Set<string>();
  const usedEuroDiffs = new Set<number>();
  const usedL3EndPairs = new Set<string>();

  const buildMainAnchors = (extraB1?: number | null, extraB5?: number | null): Array<number | null> => [
    anchorB1 ?? extraB1 ?? null,
    null,
    null,
    null,
    anchorB5 ?? extraB5 ?? null,
  ];

  // CARD 1 — LEJER (1-2 anchors, broad coverage ~5%–15%)
  if (anchorB1 !== null || anchorB5 !== null || anchorED !== null) {
    // Anchor-driven Lejer card
    const l3Candidates = sortMapEntries(batchIndex % 2 === 0 ? l3Pos0Map : l3Pos3Map);
    const l3Pick = pickRankedCandidate(l3Candidates, Math.floor(batchIndex / 2));
    const useEndPos = batchIndex % 2 === 1;
    const pickedL3Val = l3Pick ? Number(l3Pick[0]) : null;
    const line3Arr: Array<number | null> =
      anchorB1 !== null && anchorB5 !== null
        ? [null, null, null, null]
        : pickedL3Val !== null
          ? useEndPos
            ? [null, null, null, pickedL3Val]
            : [pickedL3Val, null, null, null]
          : [null, null, null, null];

    const cfgLejer = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: buildMainAnchors(null, null),
        line3: line3Arr,
        euroLine2: [anchorED],
      },
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        culoriCounts: [3, 4],
      },
    });
    if (!generateCombinationsV2({ ...cfgLejer, count: 1 }, draws).impossible) {
      if (pickedL3Val !== null) usedL3Values.add(`${useEndPos ? 3 : 0}:${pickedL3Val}`);
      if (anchorED !== null) usedEuroDiffs.add(anchorED);
      const parts: string[] = [];
      if (anchorB1 !== null) parts.push(`B1: ${anchorB1}`);
      if (anchorB5 !== null) parts.push(`B5: ${anchorB5}`);
      if (line3Arr.some((v) => v !== null)) parts.push(`L3: ${formatPosLabel4(line3Arr)}`);
      if (anchorED !== null) parts.push(`L2 Euro: ${anchorED}`);
      parts.push('Culori 3–4');
      out.push(
        makeEntry(
          'fix_tier_lejer',
          'Lejer · Ancora Ta + Acoperire Largă',
          'lejer',
          'Lejer (acoperire largă)',
          parts.join(' · '),
          'Păstrează ancora aleasă cu restricție ușoară (Culori 3–4/4), lăsând restul biletului liber pentru acoperire mare.',
          cfgLejer
        )
      );
    }
  } else {
    const useEndPos = batchIndex % 2 === 1;
    const l3Candidates = sortMapEntries(useEndPos ? l3Pos3Map : l3Pos0Map);
    const l3Pick = pickRankedCandidate(l3Candidates, Math.floor(batchIndex / 2));
    if (l3Pick) {
      const l3Val = Number(l3Pick[0]);
      const line3Arr: Array<number | null> = useEndPos
        ? [null, null, null, l3Val]
        : [l3Val, null, null, null];
      const cfgLejer = normalizeGenerator2Config({
        ...DEFAULT_GENERATOR2_CONFIG,
        count,
        diverseSpread: true,
        posFilters: {
          ...DEFAULT_POSITIONAL_FILTERS,
          line3: line3Arr,
        },
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          culoriCounts: [3, 4],
        },
      });
      if (!generateCombinationsV2({ ...cfgLejer, count: 1 }, draws).impossible) {
        usedL3Values.add(`${useEndPos ? 3 : 0}:${l3Val}`);
        out.push(
          makeEntry(
            'fix_tier_lejer',
            useEndPos ? 'Lejer · Tranziție Finală L3[4]' : 'Lejer · Tranziție Start L3[1]',
            'lejer',
            'Lejer (acoperire largă)',
            `L3: ${formatPosLabel4(line3Arr)} · Culori 3–4`,
            `Fixează o singură tranziție portocalie (${l3Val}) combinată cu Culori 3–4/4 — lasă ~85–92% dintre biletele posibile libere pentru acoperire largă.`,
            cfgLejer
          )
        );
      }
    }
  }

  // CARD 2 — HIBRID (Coș Combinat stil B1 + 1-2 L3 + Bila 5 >= 35/40 + L2 Euro, garantat > 0%)
  const minB5Default = batchIndex % 2 === 0 ? 40 : 35;
  const targetMinB5 = requestedMinB5 ?? minB5Default;
  const hybridThresholds = anchorB5 !== null ? [null] : [targetMinB5, 35, 30];

  let hybridBuilt = false;
  for (const b5MinVal of hybridThresholds) {
    if (hybridBuilt) break;
    const subDraws =
      b5MinVal !== null
        ? miningDraws.filter((d) => d.mainNumbers[4] >= b5MinVal)
        : miningDraws;
    if (subDraws.length < 3 && miningDraws.length >= 10) continue;

    const hDraws = subDraws.length >= 3 ? subDraws : miningDraws;
    const hB1L3Euro = new Map<string, number>();
    const hL3Euro = new Map<string, number>();
    hDraws.forEach((d) => {
      const m = getDrawMetrics(d);
      const b1 = d.mainNumbers[0];
      const ed = Math.abs(d.euroNumbers[1] - d.euroNumbers[0]);
      const l30 = m.line3[0];
      const kFull = `${b1}|${l30}|${ed}`;
      const kShort = `${l30}|${ed}`;
      hB1L3Euro.set(kFull, (hB1L3Euro.get(kFull) ?? 0) + 1);
      hL3Euro.set(kShort, (hL3Euro.get(kShort) ?? 0) + 1);
    });

    const fullList = sortMapEntries(hB1L3Euro);
    const pickFull = pickRankedCandidate(fullList, batchIndex, (k) => {
      const [b1, l30, ed] = k.split('|').map(Number);
      if (anchorB1 !== null && b1 !== anchorB1) return true;
      if (anchorED !== null && ed !== anchorED) return true;
      return usedL3Values.has(`0:${l30}`) || usedEuroDiffs.has(ed);
    });

    const b5Rule =
      b5MinVal !== null
        ? { ...DEFAULT_ADVANCED_RULES, bila5: { op: '>=' as const, val: String(b5MinVal) } }
        : { ...DEFAULT_ADVANCED_RULES };

    const minHistTarget = total >= 100 ? 4 : 1;

    if (pickFull) {
      const [b1, l30, ed] = pickFull[0].split('|').map(Number);
      const finalB1 = anchorB1 ?? b1;
      const finalED = anchorED ?? ed;
      const candidateCfgs: Array<{
        cfg: Generator2Config;
        sig: string;
        usedL3?: string;
        usedEd?: number;
      }> = [
        {
          cfg: normalizeGenerator2Config({
            ...DEFAULT_GENERATOR2_CONFIG,
            count,
            diverseSpread: true,
            posFilters: {
              ...DEFAULT_POSITIONAL_FILTERS,
              main: buildMainAnchors(finalB1, null),
              line3: [l30, null, null, null],
              euroLine2: [finalED],
            },
            advancedRules: b5Rule,
          }),
          sig: `B1: ${finalB1}${anchorB5 !== null ? ` · B5: ${anchorB5}` : b5MinVal !== null ? ` · Bila 5 ≥ ${b5MinVal}` : ''} · L3: ${formatPosLabel4([l30, null, null, null])} · L2 Euro: ${finalED}`,
          usedL3: `0:${l30}`,
          usedEd: finalED,
        },
        {
          cfg: normalizeGenerator2Config({
            ...DEFAULT_GENERATOR2_CONFIG,
            count,
            diverseSpread: true,
            posFilters: {
              ...DEFAULT_POSITIONAL_FILTERS,
              main: buildMainAnchors(null, null),
              line3: [l30, null, null, null],
              euroLine2: [finalED],
            },
            advancedRules: b5Rule,
          }),
          sig: `${anchorB1 !== null ? `B1: ${anchorB1} · ` : ''}${anchorB5 !== null ? `B5: ${anchorB5} · ` : b5MinVal !== null ? `Bila 5 ≥ ${b5MinVal} · ` : ''}L3: ${formatPosLabel4([l30, null, null, null])} · L2 Euro: ${finalED}`,
          usedL3: `0:${l30}`,
          usedEd: finalED,
        },
        {
          cfg: normalizeGenerator2Config({
            ...DEFAULT_GENERATOR2_CONFIG,
            count,
            diverseSpread: true,
            posFilters: {
              ...DEFAULT_POSITIONAL_FILTERS,
              main: buildMainAnchors(finalB1, null),
              euroLine2: [finalED],
            },
            advancedRules: b5Rule,
          }),
          sig: `B1: ${finalB1}${anchorB5 !== null ? ` · B5: ${anchorB5}` : b5MinVal !== null ? ` · Bila 5 ≥ ${b5MinVal}` : ''} · L2 Euro: ${finalED}`,
          usedEd: finalED,
        },
      ];

      for (const cand of candidateCfgs) {
        const mCnt = countGenerator2HistoricalMatches(cand.cfg, draws);
        if (
          mCnt >= minHistTarget &&
          !generateCombinationsV2({ ...cand.cfg, count: 1 }, draws).impossible
        ) {
          if (cand.usedL3) usedL3Values.add(cand.usedL3);
          if (cand.usedEd !== undefined) usedEuroDiffs.add(cand.usedEd);
          out.push(
            makeEntry(
              'fix_tier_hibrid_b5min',
              b5MinVal !== null
                ? `Hibrid · Coș Combinat (Bila 5 ≥ ${b5MinVal})`
                : 'Hibrid · Coș Combinat cu Ancore',
              'hibrid',
              'Hibrid (B5 ≥ + Fix)',
              cand.sig,
              `Combină ancore Fix reale cu condiția de zonă înaltă (${b5MinVal !== null ? `Bila 5 ≥ ${b5MinVal}` : `B5 = ${anchorB5}`}), fără a bloca biletul cu 4 tranziții L3 fixe simultan.`,
              cand.cfg
            )
          );
          hybridBuilt = true;
          break;
        }
      }
    }
  }

  // CARD 3 — MEDIU (Start/Final or L1 + L2 Euro, ~1.5%–5%)
  const useFinalB5 = batchIndex % 2 === 0;
  if (useFinalB5) {
    const b5List = sortMapEntries(b5L33Map);
    const pick = pickRankedCandidate(b5List, Math.floor(batchIndex / 2), (k) => {
      const [b5, l33] = k.split('|').map(Number);
      if (anchorB5 !== null && b5 !== anchorB5) return true;
      return usedL3Values.has(`3:${l33}`);
    });
    if (pick) {
      const [b5, l33] = pick[0].split('|').map(Number);
      const finalB5 = anchorB5 ?? b5;
      const line3Arr: Array<number | null> = [null, null, null, l33];
      const cfgMedEnd = normalizeGenerator2Config({
        ...DEFAULT_GENERATOR2_CONFIG,
        count,
        diverseSpread: true,
        posFilters: {
          ...DEFAULT_POSITIONAL_FILTERS,
          main: buildMainAnchors(null, finalB5),
          line3: line3Arr,
          euroLine2: [anchorED],
        },
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          piEvenCounts: [2, 3],
        },
      });
      if (!generateCombinationsV2({ ...cfgMedEnd, count: 1 }, draws).impossible) {
        usedL3Values.add(`3:${l33}`);
        const sig = `${anchorB1 !== null ? `B1: ${anchorB1} · ` : ''}B5: ${finalB5} · L3: ${formatPosLabel4(line3Arr)}${anchorED !== null ? ` · L2 Euro: ${anchorED}` : ''} · 2–3P`;
        out.push(
          makeEntry(
            'fix_tier_mediu_final',
            'Mediu · Final Bilet (B5 + L3[4])',
            'mediu',
            'Mediu (echilibrat)',
            sig,
            `Ancorează capătul biletului (ultima bilă B5=${finalB5} și tranziția finală L3[4]=${l33}) cu paritate 2–3 Pare.`,
            cfgMedEnd
          )
        );
      }
    }
  } else {
    const l1EuroList = sortMapEntries(l10EuroMap);
    const pick = pickRankedCandidate(l1EuroList, Math.floor(batchIndex / 2), (k) => {
      const [, ed] = k.split('|').map(Number);
      if (anchorED !== null && ed !== anchorED) return true;
      return usedEuroDiffs.has(ed);
    });
    if (pick) {
      const [l10, ed] = pick[0].split('|').map(Number);
      const finalED = anchorED ?? ed;
      const cfgMedL1 = normalizeGenerator2Config({
        ...DEFAULT_GENERATOR2_CONFIG,
        count,
        diverseSpread: true,
        posFilters: {
          ...DEFAULT_POSITIONAL_FILTERS,
          main: buildMainAnchors(null, null),
          line1: [l10, null, null, null, null],
          euroLine2: [finalED],
        },
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          culoriCounts: [3, 4],
        },
      });
      if (!generateCombinationsV2({ ...cfgMedL1, count: 1 }, draws).impossible) {
        usedEuroDiffs.add(finalED);
        const sig = `${anchorB1 !== null ? `B1: ${anchorB1} · ` : ''}${anchorB5 !== null ? `B5: ${anchorB5} · ` : ''}L1: ${l10} · _ · _ · _ · _ · L2 Euro: ${finalED} · Culori 3–4`;
        out.push(
          makeEntry(
            'fix_tier_mediu_l1',
            'Mediu · Diferență Cifre L1[1] + Euro',
            'mediu',
            'Mediu (echilibrat)',
            sig,
            `Fixează diferența de cifre a primei bile (L1=${l10}) și pasul Euro (${finalED}) împreună cu Culori 3–4/4.`,
            cfgMedL1
          )
        );
      }
    }
  }

  // CARD 3 — MEDIU (Pas L2 + Cifră L4 + L2 Euro distinct, ~1.5%–4%)
  const l2DigitList = sortMapEntries(l20DigitMap);
  const pickL2Dig = pickRankedCandidate(l2DigitList, batchIndex, (k) => {
    const [, , ed] = k.split('|').map(Number);
    if (anchorED !== null && ed !== anchorED) return true;
    return usedEuroDiffs.has(ed);
  });
  if (pickL2Dig) {
    const [l20, dig, ed] = pickL2Dig[0].split('|').map(Number);
    const finalED = anchorED ?? ed;
    const cfgMedL2L4 = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      searchLine4: String(dig),
      line4MatchMode: 'all',
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: buildMainAnchors(null, null),
        line2: [l20, null, null, null],
        euroLine2: [finalED],
      },
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        culoriCounts: [3, 4],
      },
    });
    if (!generateCombinationsV2({ ...cfgMedL2L4, count: 1 }, draws).impossible) {
      usedEuroDiffs.add(finalED);
      const sig = `${anchorB1 !== null ? `B1: ${anchorB1} · ` : ''}${anchorB5 !== null ? `B5: ${anchorB5} · ` : ''}L2: ${l20} · _ · _ · _ · Cifră L4: ${dig} · L2 Euro: ${finalED}`;
      out.push(
        makeEntry(
          'fix_tier_mediu_l2_l4',
          'Mediu · Pas L2[1] + Cifră L4 + Euro',
          'mediu',
          'Mediu (echilibrat)',
          sig,
          `Combină cel mai activ pas între Bila 1 și Bila 2 (L2=${l20}) cu cifra obligatorie ${dig} pe Linia 4 și pas Euro=${finalED}.`,
          cfgMedL2L4
        )
      );
    }
  }

  // CARD 4 — SNIPER (3 strict anchors rotating via batchIndex, distinct L3 & Euro)
  const sniperModeRecent = batchIndex % 2 === 1;
  if (!sniperModeRecent) {
    const b1L30List = sortMapEntries(b1L30EuroMap);
    const pick = pickRankedCandidate(b1L30List, Math.floor(batchIndex / 2), (k) => {
      const [b1, l30, ed] = k.split('|').map(Number);
      if (anchorB1 !== null && b1 !== anchorB1) return true;
      if (anchorED !== null && ed !== anchorED) return true;
      return usedL3Values.has(`0:${l30}`) || usedEuroDiffs.has(ed);
    });
    if (pick) {
      const [b1, l30, ed] = pick[0].split('|').map(Number);
      const finalB1 = anchorB1 ?? b1;
      const finalED = anchorED ?? ed;
      const cfgSniper = normalizeGenerator2Config({
        ...DEFAULT_GENERATOR2_CONFIG,
        count,
        diverseSpread: true,
        posFilters: {
          ...DEFAULT_POSITIONAL_FILTERS,
          main: buildMainAnchors(finalB1, null),
          line3: [l30, null, null, null],
          euroLine2: [finalED],
        },
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          culoriCounts: [3, 4],
        },
      });
      if (!generateCombinationsV2({ ...cfgSniper, count: 1 }, draws).impossible) {
        usedL3Values.add(`0:${l30}`);
        usedEuroDiffs.add(finalED);
        out.push(
          makeEntry(
            'fix_tier_sniper_b1',
            'Sniper · Ancoră B1 + L3[1] + L2 Euro',
            'sniper',
            'Sniper (țintit)',
            `B1: ${finalB1}${anchorB5 !== null ? ` · B5: ${anchorB5}` : ''} · L3: ${formatPosLabel4([l30, null, null, null])} · L2 Euro: ${finalED} · Culori 3–4`,
            `Țintă îngustă pe Bila 1=${finalB1}, tranziția L3=${l30} și pasul Euro=${finalED} — comprimă la maximum căutarea păstrând tipar istoric real.`,
            cfgSniper
          )
        );
      }
    }
  } else {
    const recList = sortMapEntries(recentL323EuroMap);
    const pick = pickRankedCandidate(recList, Math.floor(batchIndex / 2), (k) => {
      const [l32, l33, ed] = k.split('|').map(Number);
      if (anchorED !== null && ed !== anchorED) return true;
      return usedL3EndPairs.has(`${l32}|${l33}`) || usedEuroDiffs.has(ed);
    });
    if (pick) {
      const [l32, l33, ed] = pick[0].split('|').map(Number);
      const finalED = anchorED ?? ed;
      usedL3EndPairs.add(`${l32}|${l33}`);
      usedEuroDiffs.add(finalED);
      const cfgSniperRec = normalizeGenerator2Config({
        ...DEFAULT_GENERATOR2_CONFIG,
        count,
        diverseSpread: true,
        excludeLatest: true,
        posFilters: {
          ...DEFAULT_POSITIONAL_FILTERS,
          main: buildMainAnchors(null, null),
          line3: [null, null, l32, l33],
          euroLine2: [finalED],
        },
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          culoriCounts: [3, 4],
        },
      });
      if (!generateCombinationsV2({ ...cfgSniperRec, count: 1 }, draws).impossible) {
        out.push(
          makeEntry(
            'fix_tier_sniper_recent',
            'Sniper Recent · L3 Final [3–4] + Euro',
            'sniper',
            'Sniper (țintit)',
            `${anchorB1 !== null ? `B1: ${anchorB1} · ` : ''}${anchorB5 !== null ? `B5: ${anchorB5} · ` : ''}L3: ${formatPosLabel4([null, null, l32, l33])} · L2 Euro: ${finalED} · Fără ultima`,
            `Fixează ultimele două tranziții L3 (${l32}, ${l33}) și pasul Euro (${finalED}) cele mai active din ultimele ${Math.min(80, total)} extrageri.`,
            cfgSniperRec
          )
        );
      }
    }
  }

  return out;
}

function describeKeptAnchors(cfg: Generator2Config): string {
  const parts: string[] = [];
  if (cfg.posFilters.main[0] !== null) parts.push(`B1=${cfg.posFilters.main[0]}`);
  if (cfg.posFilters.main[4] !== null) parts.push(`B5=${cfg.posFilters.main[4]}`);
  if (cfg.advancedRules.bila5.val.trim() !== '') {
    parts.push(`Bila 5 ${cfg.advancedRules.bila5.op} ${cfg.advancedRules.bila5.val}`);
  }
  if (cfg.advancedRules.bila1.val.trim() !== '') {
    parts.push(`Bila 1 ${cfg.advancedRules.bila1.op} ${cfg.advancedRules.bila1.val}`);
  }
  if (cfg.posFilters.euroLine2[0] !== null) {
    parts.push(`L2 Euro=${cfg.posFilters.euroLine2[0]}`);
  }
  const activeL3 = cfg.posFilters.line3
    .map((v, i) => (v !== null ? `L3[${i + 1}]=${v}` : null))
    .filter(Boolean);
  if (activeL3.length > 0) parts.push(activeL3.join(', '));
  return parts.length > 0 ? parts.join(', ') : 'filtrele de structură principale';
}

export function relaxZeroPercentFixConfig(
  cfg: Generator2Config,
  draws: Draw[]
): RelaxedFixResult | null {
  if (draws.length === 0) return null;
  const base = normalizeGenerator2Config(cfg);
  const origMatches = countGenerator2HistoricalMatches(base, draws);
  const minDesired = draws.length >= 100 ? 3 : 1;

  if (
    origMatches >= minDesired &&
    !generateCombinationsV2({ ...base, count: 1 }, draws).impossible
  ) {
    return null;
  }

  const makeRelaxedResult = (cand: Generator2Config, matches: number): RelaxedFixResult => {
    const pct = ((matches / draws.length) * 100).toFixed(1);
    const keptDesc = describeKeptAnchors(cand);
    return {
      config: cand,
      matches,
      percent: pct,
      summary: `Am păstrat ${keptDesc} și am relaxat pozițiile excedentare → ${matches}/${draws.length} (${pct}%)`,
    };
  };

  const evaluatePool = (candidates: Generator2Config[]): RelaxedFixResult | null => {
    let bestHealthy: { cfg: Generator2Config; matches: number } | null = null;
    let bestAny: { cfg: Generator2Config; matches: number } | null = null;

    for (const c of candidates) {
      const norm = normalizeGenerator2Config(c);
      const m = countGenerator2HistoricalMatches(norm, draws);
      if (m <= 0) continue;
      if (generateCombinationsV2({ ...norm, count: 1 }, draws).impossible) continue;

      if (m >= minDesired) {
        if (!bestHealthy || m > bestHealthy.matches) {
          bestHealthy = { cfg: norm, matches: m };
        }
      } else if (!bestAny || m > bestAny.matches) {
        bestAny = { cfg: norm, matches: m };
      }
    }

    if (bestHealthy) return makeRelaxedResult(bestHealthy.cfg, bestHealthy.matches);
    if (bestAny) return makeRelaxedResult(bestAny.cfg, bestAny.matches);
    return null;
  };

  // Step 1: Keep core anchors (B1, B5, Euro, Bila5 rule, etc.), relax line3 subsets (2 -> 1 -> 0 slots)
  const activeL3Indices = base.posFilters.line3
    .map((v, idx) => (v !== null ? idx : -1))
    .filter((idx) => idx >= 0);

  if (activeL3Indices.length > 0) {
    // Try keeping 2 L3 slots
    if (activeL3Indices.length >= 3) {
      const twoSlotCands: Generator2Config[] = [];
      for (let i = 0; i < activeL3Indices.length; i++) {
        for (let j = i + 1; j < activeL3Indices.length; j++) {
          const nextL3: Array<number | null> = [null, null, null, null];
          nextL3[activeL3Indices[i]] = base.posFilters.line3[activeL3Indices[i]];
          nextL3[activeL3Indices[j]] = base.posFilters.line3[activeL3Indices[j]];
          twoSlotCands.push({
            ...base,
            posFilters: { ...base.posFilters, line3: nextL3 },
          });
        }
      }
      const res2 = evaluatePool(twoSlotCands);
      if (res2 && res2.matches >= minDesired) return res2;
    }

    // Try keeping 1 L3 slot
    if (activeL3Indices.length >= 2) {
      const oneSlotCands: Generator2Config[] = activeL3Indices.map((idx) => {
        const nextL3: Array<number | null> = [null, null, null, null];
        nextL3[idx] = base.posFilters.line3[idx];
        return {
          ...base,
          posFilters: { ...base.posFilters, line3: nextL3 },
        };
      });
      const res1 = evaluatePool(oneSlotCands);
      if (res1 && res1.matches >= minDesired) return res1;
    }

    // Try clearing all L3 slots while keeping B1/B5/Euro/Bila5
    const zeroL3Res = evaluatePool([
      {
        ...base,
        posFilters: { ...base.posFilters, line3: [null, null, null, null] },
      },
    ]);
    if (zeroL3Res && zeroL3Res.matches >= minDesired) return zeroL3Res;
  }

  // Step 2: Keep B1, B5, EuroL2 and Bila5 while relaxing secondary positional layers (L1, L2, EuroL1, middle main balls) and L4Exact
  const coreOnlyCands: Generator2Config[] = [
    {
      ...base,
      line4Exact: false,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [base.posFilters.main[0], null, null, null, base.posFilters.main[4]],
        line3: [base.posFilters.line3[0], null, null, null],
        euroLine2: [...base.posFilters.euroLine2],
      },
    },
    {
      ...base,
      line4Exact: false,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [base.posFilters.main[0], null, null, null, base.posFilters.main[4]],
        euroLine2: [...base.posFilters.euroLine2],
      },
    },
    {
      ...base,
      line4Exact: false,
      headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS, culoriCounts: [3, 4] },
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [base.posFilters.main[0], null, null, null, null],
        euroLine2: [...base.posFilters.euroLine2],
      },
    },
    {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: base.count,
      diverseSpread: true,
      advancedRules: base.advancedRules,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [base.posFilters.main[0], null, null, null, null],
      },
    },
    {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: base.count,
      diverseSpread: true,
      advancedRules: base.advancedRules,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        euroLine2: [...base.posFilters.euroLine2],
      },
    },
  ];
  const step2Res = evaluatePool(coreOnlyCands);
  if (step2Res) return step2Res;

  // Step 3: Ultimate fallback preserving B5 rule or Culori 3-4
  return evaluatePool([
    {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: base.count,
      diverseSpread: true,
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        bila5: base.advancedRules.bila5,
      },
      headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS, culoriCounts: [3, 4] },
    },
  ]);
}

export function compareUserFixWithGenerated(
  currentConfig: Generator2Config,
  draws: Draw[]
): UserFixComparison {
  if (!hasActivePositionalFilters(currentConfig.posFilters)) {
    return {
      hasUserFix: false,
      userMatches: 0,
      userPercent: '0.0',
      verdict: 'none',
      message: '',
    };
  }
  const total = draws.length;
  const userMatches = countGenerator2HistoricalMatches(currentConfig, draws);
  const pctNum = total > 0 ? (userMatches / total) * 100 : 0;
  const pct = pctNum.toFixed(1);
  const relaxed =
    userMatches === 0 || (total >= 100 && pctNum < 0.4)
      ? relaxZeroPercentFixConfig(currentConfig, draws) ?? undefined
      : undefined;

  if (total > 0 && userMatches === 0) {
    return {
      hasUserFix: true,
      userMatches,
      userPercent: pct,
      verdict: 'dead',
      message: `Codul tău Fix activ are 0/${total} potriviri în istoric (prea multe constrângeri simultan). Poți păstra ancorele principale relaxând automat pozițiile excedentare sau alege un cod Hibrid / Mediu de mai jos.`,
      relaxedSuggestion: relaxed,
    };
  }

  if (total > 0 && pctNum < 0.4) {
    return {
      hasUserFix: true,
      userMatches,
      userPercent: pct,
      verdict: 'tight',
      message: `Codul tău Fix activ are ${userMatches}/${total} potriviri (${pct}%) — foarte strict. Poți relaxa ușor pozițiile sau încerca varianta Hibrid / Lejer.`,
      relaxedSuggestion: relaxed,
    };
  }

  return {
    hasUserFix: true,
    userMatches,
    userPercent: pct,
    verdict: 'balanced',
    message: `Codul tău Fix activ are ${userMatches}/${total} potriviri reale (${pct}%) în istoricul curent.`,
  };
}

export function diagnoseGeneratorConfig(
  cfg: Generator2Config,
  draws: Draw[],
  isImpossible: boolean
): AdvisorDiagnosis {
  const matches = countGenerator2HistoricalMatches(cfg, draws);
  const pct = draws.length > 0 ? ((matches / draws.length) * 100).toFixed(1) : '0.0';
  const activeChips = getGenerator2ActiveChips(cfg);
  const strategies = buildAdvisorStrategies(draws, cfg.count);

  if (isImpossible) {
    return {
      status: 'impossible',
      headline: 'Regulile actuale se contrazic între ele (0 combinații posibile).',
      details: [
        'Ai o combinație de constrângeri care nu poate fi satisfăcută simultan (de ex. L4 Exact cu prea puține cifre sau poziții Fix incompatibile cu L2/L3).',
        'Aplică strategia de Echilibru Structural Maxim pentru a păstra variante curate fără blocaj.',
      ],
      historicalMatches: matches,
      historicalPercent: pct,
      suggestedConfig: strategies[0].config,
      suggestedLabel: `Aplică: ${strategies[0].title}`,
    };
  }

  if (activeChips.length === 0) {
    return {
      status: 'warning',
      headline: 'Generatorul are toate regulile libere (Oricare — 100% din istoric).',
      details: [
        'Fără reguli structurale, biletele generate pot include tipare rare (de ex. 5 pare sau doar 1–2 culori).',
        'Poți aplica strategia echilibrată din Matrice pentru a filtra automat în zona optimă istorică.',
      ],
      historicalMatches: matches,
      historicalPercent: pct,
      suggestedConfig: strategies[0].config,
      suggestedLabel: `Aplică: ${strategies[0].title}`,
    };
  }

  const details: string[] = [];
  if (!cfg.diverseSpread) {
    details.push(
      '„Diversitate maximă” este oprită — biletele pot repeta aceleași numere în lot. Recomand activarea ei pentru acoperire mai bună.'
    );
  }
  const rulerStats = draws.length > 0 ? analyzeScopedHistory(draws) : null;
  const consecVal = cfg.advancedRules.consecutivePairs.val.trim();
  if (rulerStats && consecVal !== '') {
    const parsedConsec = Number(consecVal);
    if (
      Number.isFinite(parsedConsec) &&
      ((cfg.advancedRules.consecutivePairs.op === '=' && parsedConsec >= 2) ||
        (cfg.advancedRules.consecutivePairs.op === '>=' && parsedConsec >= 2))
    ) {
      details.push(
        `Atenție: „lipite” ${cfg.advancedRules.consecutivePairs.op} ${parsedConsec} numără pașii L2 = 1 și apare doar în ${rulerStats.pctLipite2Plus}% din extrageri (față de ${rulerStats.pctLipite0}% fără bile lipite și ${rulerStats.pctLipite1}% cu exact 1 pas).`
      );
    }
  }
  const mbVal = cfg.advancedRules.marginBalance.val.trim();
  if (rulerStats && mbVal !== '') {
    const parsedMb = Number(mbVal);
    if (
      Number.isFinite(parsedMb) &&
      parsedMb <= 1 &&
      cfg.advancedRules.marginBalance.op !== '>='
    ) {
      details.push(
        `Echilibrul marginilor ±${parsedMb} este foarte îngust; în istoric media este ±${rulerStats.avgMarginBalance}, iar Centrate ±5 acoperă ${rulerStats.pctCentered5}% din extrageri.`
      );
    }
  }
  if (draws.length > 0 && matches === 0) {
    const relaxed = relaxZeroPercentFixConfig(cfg, draws);
    details.push(
      relaxed
        ? `Nicio extragere istorică nu a îndeplinit simultan toate aceste filtre (0/${draws.length}). Relaxarea automată păstrează ancorele tale de bază și urcă la ${relaxed.matches}/${draws.length} (${relaxed.percent}%).`
        : 'Nicio extragere istorică nu a îndeplinit simultan toate aceste filtre (0 potriviri). Dacă rezultatele sunt prea restrânse, relaxează o regulă de pe L1–L4 sau poziții.'
    );
    return {
      status: 'warning',
      headline: `Reguli foarte restrictive (0/${draws.length} potriviri în istoric).`,
      details,
      historicalMatches: matches,
      historicalPercent: pct,
      suggestedConfig: relaxed ? relaxed.config : strategies[0].config,
      suggestedLabel: relaxed
        ? `Relaxează automat (${relaxed.matches}/${draws.length} · ${relaxed.percent}%)`
        : `Aplică: ${strategies[0].title}`,
    };
  } else if (draws.length > 0 && matches / draws.length < 0.03) {
    details.push(
      `Filtrul este foarte strict (${matches} extrageri din ${draws.length}, ${pct}%). Verifică în Backtest dacă oferă o rată bună înainte de a juca.`
    );
  } else {
    details.push(
      `Filtrul are acoperire echilibrată în istoric (${matches}/${draws.length}, ${pct}%) și este gata de verificare în Backtest.`
    );
  }

  return {
    status: 'ok',
    headline: `Configurație validă (${matches}/${draws.length} extrageri · ${pct}%).`,
    details,
    historicalMatches: matches,
    historicalPercent: pct,
    suggestedConfig: !cfg.diverseSpread
      ? { ...cfg, diverseSpread: true }
      : undefined,
    suggestedLabel: !cfg.diverseSpread ? 'Activează Diversitate maximă' : undefined,
  };
}

export interface SumUniqueLineRec {
  line: 'L1' | 'L2' | 'L3';
  label: string;
  sums: number[];
  sumMin: number;
  sumMax: number;
  sumCoveragePct: number;
  uniques: number[];
  uniqueCoveragePct: number;
}

export interface SumUniqueRecommendation {
  lines: SumUniqueLineRec[];
  combinedConfig: Generator2Config;
  combinedMatches: number;
  combinedPercent: string;
  sumsOnlyConfig: Generator2Config;
  sumsOnlyMatches: number;
  sumsOnlyPercent: string;
  summaryText: string;
}

function pickTightestContiguousRange(
  freq: Map<number, number>,
  total: number,
  targetCoverage = 0.68
): { values: number[]; min: number; max: number; pct: number } {
  const keys = Array.from(freq.keys()).sort((a, b) => a - b);
  if (keys.length === 0 || total <= 0) {
    return { values: [], min: 0, max: 0, pct: 0 };
  }
  const targetCount = Math.ceil(total * targetCoverage);
  let bestStart = keys[0];
  let bestEnd = keys[keys.length - 1];
  let bestSpan = bestEnd - bestStart;
  let bestSum = total;

  let running = 0;
  let l = 0;
  for (let r = 0; r < keys.length; r++) {
    running += freq.get(keys[r]) ?? 0;
    while (l <= r && running >= targetCount) {
      const span = keys[r] - keys[l];
      const count = running;
      if (span < bestSpan || (span === bestSpan && count > bestSum)) {
        bestSpan = span;
        bestStart = keys[l];
        bestEnd = keys[r];
        bestSum = count;
      }
      running -= freq.get(keys[l]) ?? 0;
      l++;
    }
  }

  const values: number[] = [];
  for (let v = bestStart; v <= bestEnd; v++) {
    values.push(v);
  }
  return {
    values,
    min: bestStart,
    max: bestEnd,
    pct: Math.round((bestSum / total) * 1000) / 10,
  };
}

function pickTopUniqueCounts(
  freq: Map<number, number>,
  total: number,
  targetCoverage = 0.72
): { values: number[]; pct: number } {
  const entries = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  if (entries.length === 0 || total <= 0) {
    return { values: [], pct: 0 };
  }
  const chosen: number[] = [];
  let sum = 0;
  for (const [val, cnt] of entries) {
    chosen.push(val);
    sum += cnt;
    if (sum / total >= targetCoverage) break;
  }
  chosen.sort((a, b) => a - b);
  return {
    values: chosen,
    pct: Math.round((sum / total) * 1000) / 10,
  };
}

export function computeSumUniqueRecommendations(
  draws: Draw[],
  currentConfig: Generator2Config
): SumUniqueRecommendation {
  const total = draws.length;
  const s1Freq = new Map<number, number>();
  const s2Freq = new Map<number, number>();
  const s3Freq = new Map<number, number>();
  const u1Freq = new Map<number, number>();
  const u2Freq = new Map<number, number>();
  const u3Freq = new Map<number, number>();

  for (const draw of draws) {
    const m = getDrawMetrics(draw);
    const s1 = m.line1.reduce((acc, v) => acc + v, 0);
    const s2 = m.line2.reduce((acc, v) => acc + v, 0);
    const s3 = m.line3.reduce((acc, v) => acc + v, 0);
    const u1 = new Set(m.line1).size;
    const u2 = new Set(m.line2).size;
    const u3 = new Set(m.line3).size;

    s1Freq.set(s1, (s1Freq.get(s1) ?? 0) + 1);
    s2Freq.set(s2, (s2Freq.get(s2) ?? 0) + 1);
    s3Freq.set(s3, (s3Freq.get(s3) ?? 0) + 1);
    u1Freq.set(u1, (u1Freq.get(u1) ?? 0) + 1);
    u2Freq.set(u2, (u2Freq.get(u2) ?? 0) + 1);
    u3Freq.set(u3, (u3Freq.get(u3) ?? 0) + 1);
  }

  const rS1 = pickTightestContiguousRange(s1Freq, total, 0.7);
  const rS2 = pickTightestContiguousRange(s2Freq, total, 0.7);
  const rS3 = pickTightestContiguousRange(s3Freq, total, 0.7);
  const rU1 = pickTopUniqueCounts(u1Freq, total, 0.75);
  const rU2 = pickTopUniqueCounts(u2Freq, total, 0.75);
  const rU3 = pickTopUniqueCounts(u3Freq, total, 0.75);

  const lines: SumUniqueLineRec[] = [
    {
      line: 'L1',
      label: 'L1 (|c1−c2|)',
      sums: rS1.values,
      sumMin: rS1.min,
      sumMax: rS1.max,
      sumCoveragePct: rS1.pct,
      uniques: rU1.values,
      uniqueCoveragePct: rU1.pct,
    },
    {
      line: 'L2',
      label: 'L2 (Pași)',
      sums: rS2.values,
      sumMin: rS2.min,
      sumMax: rS2.max,
      sumCoveragePct: rS2.pct,
      uniques: rU2.values,
      uniqueCoveragePct: rU2.pct,
    },
    {
      line: 'L3',
      label: 'L3 (Tranziții)',
      sums: rS3.values,
      sumMin: rS3.min,
      sumMax: rS3.max,
      sumCoveragePct: rS3.pct,
      uniques: rU3.values,
      uniqueCoveragePct: rU3.pct,
    },
  ];

  const baseNorm = normalizeGenerator2Config(currentConfig);
  const sumsOnlyConfig = normalizeGenerator2Config({
    ...baseNorm,
    headerFilters: {
      ...baseNorm.headerFilters,
      l1Sums: rS1.values,
      l2Sums: rS2.values,
      l3Sums: rS3.values,
    },
  });

  const combinedConfig = normalizeGenerator2Config({
    ...baseNorm,
    headerFilters: {
      ...baseNorm.headerFilters,
      l1Sums: rS1.values,
      l2Sums: rS2.values,
      l3Sums: rS3.values,
      l1Uniques: rU1.values,
      l2Uniques: rU2.values,
      l3Uniques: rU3.values,
    },
  });

  const sumsOnlyMatches = countGenerator2HistoricalMatches(sumsOnlyConfig, draws);
  const combinedMatches = countGenerator2HistoricalMatches(combinedConfig, draws);
  const denom = Math.max(1, total);

  const fmtU = (arr: number[]) =>
    arr.length === 0 ? '—' : arr.length === 1 ? `U${arr[0]}` : `U${arr.join('/')}`;

  return {
    lines,
    combinedConfig,
    combinedMatches,
    combinedPercent: ((combinedMatches / denom) * 100).toFixed(1),
    sumsOnlyConfig,
    sumsOnlyMatches,
    sumsOnlyPercent: ((sumsOnlyMatches / denom) * 100).toFixed(1),
    summaryText: `L1 Σ${rS1.min}–${rS1.max} (${fmtU(rU1.values)}) · L2 Σ${rS2.min}–${rS2.max} (${fmtU(rU2.values)}) · L3 Σ${rS3.min}–${rS3.max} (${fmtU(rU3.values)})`,
  };
}

export interface TightenSuggestion {
  id: string;
  title: string;
  addedRulesLabel: string;
  historicalMatches: number;
  historicalPercent: string;
  fitsTargetLimit: boolean;
  estimatedCount: number;
  isComplete: boolean;
  config: Generator2Config;
}

export interface TightenAnalysisResult {
  targetLimit: number;
  currentFitsLimit: boolean;
  currentCount: number;
  currentComplete: boolean;
  suggestions: TightenSuggestion[];
}

export function buildTightenToLimitSuggestions(
  currentConfig: Generator2Config,
  draws: Draw[],
  targetLimit?: number
): TightenAnalysisResult {
  const norm = normalizeGenerator2Config(currentConfig);
  const limit = Math.max(
    1000,
    Math.min(2000, Math.floor(targetLimit ?? norm.maxAllVariants ?? 2000))
  );

  const currentProbe = enumerateAllCombinationsV2(
    { ...norm, generateMode: 'all', maxAllVariants: limit },
    draws,
    { maxVariants: limit + 1, maxBacktrackSteps: 45000 }
  );

  const currentFitsLimit =
    currentProbe.isComplete &&
    !currentProbe.mainsTruncated &&
    !currentProbe.hitStepCap &&
    currentProbe.combos.length <= limit;

  const su = computeSumUniqueRecommendations(draws, norm);
  const hf = norm.headerFilters;

  const withConfig = (
    id: string,
    title: string,
    addedRulesLabel: string,
    patch: Partial<Generator2Config>
  ): TightenSuggestion | null => {
    const nextCfg = normalizeGenerator2Config({
      ...norm,
      ...patch,
      generateMode: 'all',
      maxAllVariants: limit,
      headerFilters: {
        ...hf,
        ...(patch.headerFilters ?? {}),
      },
      advancedRules: {
        ...norm.advancedRules,
        ...(patch.advancedRules ?? {}),
      },
    });
    const probe = enumerateAllCombinationsV2(nextCfg, draws, {
      maxVariants: limit + 1,
      maxBacktrackSteps: 45000,
    });
    if (probe.impossible || probe.combos.length === 0) return null;
    const matches = countGenerator2HistoricalMatches(nextCfg, draws);
    const pct =
      draws.length > 0 ? ((matches / draws.length) * 100).toFixed(1) : '0.0';
    const fits =
      probe.isComplete &&
      !probe.mainsTruncated &&
      !probe.hitStepCap &&
      probe.combos.length <= limit;
    return {
      id,
      title,
      addedRulesLabel,
      historicalMatches: matches,
      historicalPercent: pct,
      fitsTargetLimit: fits,
      estimatedCount: probe.totalPossibleEstimate,
      isComplete: probe.isComplete && !probe.hitStepCap,
      config: nextCfg,
    };
  };

  const candidatesRaw: Array<TightenSuggestion | null> = [];

  // Build progressive, realistic structural tightenings layered on currentConfig
  const coreSumPatch = {
    l1Sums: hf.l1Sums.length > 0 ? hf.l1Sums : su.lines[0].sums,
    l2Sums: hf.l2Sums.length > 0 ? hf.l2Sums : su.lines[1].sums,
    l3Sums: hf.l3Sums.length > 0 ? hf.l3Sums : su.lines[2].sums,
  };
  const tightL1 = su.lines[0].sums.slice(
    Math.floor(su.lines[0].sums.length * 0.2),
    Math.max(Math.ceil(su.lines[0].sums.length * 0.8), 1)
  );
  const tightL2 = su.lines[1].sums.slice(
    Math.floor(su.lines[1].sums.length * 0.25),
    Math.max(Math.ceil(su.lines[1].sums.length * 0.75), 1)
  );
  const tightL3 = su.lines[2].sums.slice(
    Math.floor(su.lines[2].sums.length * 0.2),
    Math.max(Math.ceil(su.lines[2].sums.length * 0.8), 1)
  );

  // 1. Structural balanced filter (high coverage)
  if (hf.culoriCounts.length === 0 || hf.piEvenCounts.length === 0 || hf.halvesLowCounts.length === 0) {
    candidatesRaw.push(
      withConfig(
        'tight-balanced',
        'Echilibru structural',
        'Culori 3–4/4 · 2–3 Pare · 2–3 în 1–25',
        {
          headerFilters: {
            ...hf,
            culoriCounts: hf.culoriCounts.length > 0 ? hf.culoriCounts : [3, 4],
            piEvenCounts: hf.piEvenCounts.length > 0 ? hf.piEvenCounts : [2, 3],
            halvesLowCounts: hf.halvesLowCounts.length > 0 ? hf.halvesLowCounts : [2, 3],
          },
        }
      )
    );
  }

  // 2. Core Σ L1–L3 + Balanced
  candidatesRaw.push(
    withConfig(
      'tight-balanced-sum',
      'Echilibru + Σ L1–L3 (nucleu)',
      `Culori 3–4/4 · 2–3P · L1 Σ${coreSumPatch.l1Sums[0]}–${coreSumPatch.l1Sums[coreSumPatch.l1Sums.length - 1]} · L2 Σ${coreSumPatch.l2Sums[0]}–${coreSumPatch.l2Sums[coreSumPatch.l2Sums.length - 1]} · L3 Σ${coreSumPatch.l3Sums[0]}–${coreSumPatch.l3Sums[coreSumPatch.l3Sums.length - 1]}`,
      {
        excludeLatest: true,
        headerFilters: {
          ...hf,
          culoriCounts: hf.culoriCounts.length > 0 ? hf.culoriCounts : [3, 4],
          piEvenCounts: hf.piEvenCounts.length > 0 ? hf.piEvenCounts : [2, 3],
          halvesLowCounts: hf.halvesLowCounts.length > 0 ? hf.halvesLowCounts : [2, 3],
          ...coreSumPatch,
        },
      }
    )
  );

  // 3. Culori 4/4 + 2–3P + 2–3 Mici + Fără ultima + Σ/U nucleu
  candidatesRaw.push(
    withConfig(
      'tight-c4-su',
      'Culori 4/4 + Σ & U L1–L3',
      'Culori 4/4 · 2–3P · Fără ultima · Σ/U L1–L3',
      {
        excludeLatest: true,
        headerFilters: {
          ...hf,
          culoriCounts: hf.culoriCounts.length > 0 && hf.culoriCounts.length <= 1 ? hf.culoriCounts : [4],
          piEvenCounts: hf.piEvenCounts.length > 0 ? hf.piEvenCounts : [2, 3],
          halvesLowCounts: hf.halvesLowCounts.length > 0 ? hf.halvesLowCounts : [2, 3],
          ...coreSumPatch,
          l1Uniques: hf.l1Uniques.length > 0 ? hf.l1Uniques : su.lines[0].uniques,
          l2Uniques: hf.l2Uniques.length > 0 ? hf.l2Uniques : su.lines[1].uniques,
          l3Uniques: hf.l3Uniques.length > 0 ? hf.l3Uniques : su.lines[2].uniques,
        },
      }
    )
  );

  // 4. Tighter Σ + Pas L2 ≥ 4 (good chance of hitting ≤ 2.000 if anchors or lists exist)
  const hasEuroFilter =
    Boolean(norm.searchEuro.trim()) ||
    Boolean(norm.searchEuroLine1.trim()) ||
    Boolean(norm.searchEuroLine2.trim()) ||
    norm.posFilters.euro.some((v) => v !== null) ||
    norm.posFilters.euroLine1.some((v) => v !== null) ||
    norm.posFilters.euroLine2.some((v) => v !== null);

  candidatesRaw.push(
    withConfig(
      'tight-focus',
      'Focalizat (Σ restrâns + Pas L2 ≥ 4)',
      `Culori 4/4 · 2–3P · Pas L2 ≥ 4 · Σ strâns${hasEuroFilter ? '' : ' · Euro echilibrat (1P+1I)'}`,
      {
        excludeLatest: true,
        headerFilters: {
          ...hf,
          culoriCounts: hf.culoriCounts.length > 0 && hf.culoriCounts.length <= 1 ? hf.culoriCounts : [4],
          piEvenCounts: hf.piEvenCounts.length > 0 && hf.piEvenCounts.length <= 2 ? hf.piEvenCounts : [2, 3],
          halvesLowCounts: hf.halvesLowCounts.length > 0 && hf.halvesLowCounts.length <= 2 ? hf.halvesLowCounts : [2, 3],
          l1Sums: hf.l1Sums.length > 0 ? hf.l1Sums : tightL1,
          l2Sums: hf.l2Sums.length > 0 ? hf.l2Sums : tightL2,
          l3Sums: hf.l3Sums.length > 0 ? hf.l3Sums : tightL3,
        },
        advancedRules: {
          ...norm.advancedRules,
          l2: norm.advancedRules.l2.val.trim()
            ? norm.advancedRules.l2
            : { op: '>=', val: '4', scope: 'all' },
          euroP:
            !hasEuroFilter && !norm.advancedRules.euroP.val.trim()
              ? { op: '=', val: '1' }
              : norm.advancedRules.euroP,
        },
      }
    )
  );

  // Deduplicate by signature and keep top 3 ordered by (fitsTargetLimit desc, smallest estimatedCount when oversized, best historicalMatches)
  const seen = new Set<string>();
  const valid: TightenSuggestion[] = [];
  for (const item of candidatesRaw) {
    if (!item) continue;
    const key = `${item.historicalMatches}|${item.estimatedCount}|${item.fitsTargetLimit}`;
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push(item);
  }

  valid.sort((a, b) => {
    if (a.fitsTargetLimit !== b.fitsTargetLimit) {
      return a.fitsTargetLimit ? -1 : 1;
    }
    if (a.fitsTargetLimit) {
      return b.historicalMatches - a.historicalMatches;
    }
    return a.estimatedCount - b.estimatedCount || b.historicalMatches - a.historicalMatches;
  });

  return {
    targetLimit: limit,
    currentFitsLimit,
    currentCount: currentProbe.totalPossibleEstimate,
    currentComplete: currentProbe.isComplete && !currentProbe.hitStepCap,
    suggestions: valid.slice(0, 3),
  };
}

export interface BatchContextInput {
  generatedCombos: Draw[];
  currentConfig: Generator2Config;
  liveMain: number[];
  liveEuro: number[];
  revealTarget: boolean;
  nextTargetDraw: Draw | null;
  statusMessage?: string;
}

export interface BatchContextDiagnosis {
  count: number;
  mainCovered: number;
  euroCovered: number;
  isTruncated: boolean;
  maxAllVariants: number;
  liveBest: { pattern: string; tier: number | null; winningCount: number; isComplete: boolean } | null;
  targetBest: {
    date: string;
    pattern: string;
    tier: number | null;
    winningCount: number;
  } | null;
  hints: string[];
}

export function analyzeBatchContext(input: BatchContextInput): BatchContextDiagnosis | null {
  const { generatedCombos, currentConfig, liveMain, liveEuro, revealTarget, nextTargetDraw, statusMessage } = input;
  if (generatedCombos.length === 0) return null;

  const mainSet = new Set<number>();
  const euroSet = new Set<number>();
  for (const c of generatedCombos) {
    for (const n of c.mainNumbers) mainSet.add(n);
    for (const e of c.euroNumbers) euroSet.add(e);
  }

  const maxAllVariants = currentConfig.maxAllVariants ?? 2000;
  const statusNorm = normalizeRomanianText(statusMessage ?? '');
  const isTruncated =
    currentConfig.generateMode === 'all' &&
    (generatedCombos.length >= maxAllVariants ||
      /peste prag|primele|trunchiat|limita/.test(statusNorm));

  let liveBest: BatchContextDiagnosis['liveBest'] = null;
  if (liveMain.length > 0 || liveEuro.length > 0) {
    const ev = evaluateLiveSelectionAgainstCombos(generatedCombos, liveMain, liveEuro);
    liveBest = {
      pattern: ev.bestPattern,
      tier: ev.bestTier,
      winningCount: ev.winningCount,
      isComplete: ev.isCompleteDraw,
    };
  }

  let targetBest: BatchContextDiagnosis['targetBest'] = null;
  if (revealTarget && nextTargetDraw) {
    const ev = evaluateLiveSelectionAgainstCombos(
      generatedCombos,
      nextTargetDraw.mainNumbers,
      nextTargetDraw.euroNumbers
    );
    targetBest = {
      date: nextTargetDraw.date,
      pattern: ev.bestPattern,
      tier: ev.bestTier,
      winningCount: ev.winningCount,
    };
  }

  const hints: string[] = [];
  if (isTruncated) {
    hints.push(
      `Lotul atinge limita (${generatedCombos.length.toLocaleString('ro-RO')} var. din modul Toate) — folosește „Strânge spre ≤ ${maxAllVariants.toLocaleString('ro-RO')}” pentru un set complet, fără trunchiere.`
    );
  } else if (mainSet.size < 25 && generatedCombos.length >= 5) {
    hints.push(
      `Acoperirea principală este îngustă (${mainSet.size}/50 nr.). Activează „Diversitate maximă” sau relaxează un filtru fix.`
    );
  } else if (mainSet.size >= 45 && euroSet.size >= 11) {
    hints.push(`Acoperire excelentă pe lot (${mainSet.size}/50 nr. · ${euroSet.size}/12 Euro).`);
  }

  if (liveBest && liveBest.isComplete) {
    if (liveBest.winningCount > 0) {
      hints.push(
        `Față de Live: ${liveBest.winningCount}/${generatedCombos.length} variante premiate (cel mai bun: ${liveBest.pattern}${liveBest.tier ? ` · Cat. ${liveBest.tier}` : ''}).`
      );
    } else {
      hints.push(
        `Față de Live: 0 premii în lot (cel mai bun scor: ${liveBest.pattern}). Încearcă reguli structurale mai largi (3–4/4 culori, 2–3P).`
      );
    }
  }

  if (targetBest) {
    if (targetBest.winningCount > 0) {
      hints.push(
        `Față de Ținta ${targetBest.date}: ${targetBest.winningCount}/${generatedCombos.length} premii (cel mai bun: ${targetBest.pattern}${targetBest.tier ? ` · Cat. ${targetBest.tier}` : ''}).`
      );
    } else {
      hints.push(
        `Față de Ținta ${targetBest.date}: 0 premii (cel mai bun: ${targetBest.pattern}). Poți testa în Backtest o strategie cu acoperire mai mare.`
      );
    }
  }

  if (hints.length === 0) {
    hints.push(
      `Lot activ cu ${generatedCombos.length.toLocaleString('ro-RO')} variante (${mainSet.size}/50 nr. · ${euroSet.size}/12 Euro).`
    );
  }

  return {
    count: generatedCombos.length,
    mainCovered: mainSet.size,
    euroCovered: euroSet.size,
    isTruncated,
    maxAllVariants,
    liveBest,
    targetBest,
    hints,
  };
}

export const EUROJACKPOT_RANDOM_BASELINE_PCT = 2.85;

export interface StrategyComparisonRow {
  strategy: AdvisorStrategy;
  drawsTested: number;
  winningTickets: number;
  totalTickets: number;
  winRateNum: number;
  winRateText: string;
  deltaVsBaselineText: string;
  drawsWithAnyPrize: number;
  bestHitLabel: string;
}

export function compareTopStrategies(
  strategies: AdvisorStrategy[],
  draws: Draw[],
  windowSize: 50 | 100 = 50
): StrategyComparisonRow[] {
  const usableWindow = Math.min(windowSize, Math.max(0, draws.length));
  if (usableWindow < 2) return [];

  const rows: StrategyComparisonRow[] = strategies.map((strategy) => {
    const bt = runHistoricalBacktestV2(strategy.config, draws, {
      windowSize: usableWindow,
      ticketsPerDraw: Math.min(5, Math.max(1, strategy.config.count)),
    });
    const winRateNum =
      bt.totalTickets > 0 ? (bt.winningTickets / bt.totalTickets) * 100 : 0;
    const delta = winRateNum - EUROJACKPOT_RANDOM_BASELINE_PCT;
    return {
      strategy,
      drawsTested: bt.drawsTested,
      winningTickets: bt.winningTickets,
      totalTickets: bt.totalTickets,
      winRateNum,
      winRateText: winRateNum.toFixed(1),
      deltaVsBaselineText: `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} pp`,
      drawsWithAnyPrize: bt.drawsWithAnyPrize,
      bestHitLabel: bt.bestHit ? `Cat. ${bt.bestHit.tier} (${bt.bestHit.pattern})` : '—',
    };
  });

  rows.sort(
    (a, b) =>
      b.winRateNum - a.winRateNum ||
      b.drawsWithAnyPrize - a.drawsWithAnyPrize ||
      b.strategy.historicalMatches - a.strategy.historicalMatches
  );
  return rows.slice(0, 3);
}

export interface TabContextualInsight {
  tabLabel: string;
  title: string;
  summary: string;
  badge?: string;
}

export function buildTabContextualInsight(
  activeTab: TabId,
  scopedDraws: Draw[],
  extra?: {
    currentConfig?: Generator2Config;
    generatedCombos?: Draw[];
    filteredDrawsCount?: number;
    cutoffDraw?: Draw | null;
    nextTargetDraw?: Draw | null;
    revealTarget?: boolean;
  }
): TabContextualInsight {
  const stats = analyzeScopedHistory(scopedDraws);
  const recent10 = scopedDraws.slice(0, Math.min(10, scopedDraws.length));
  let recentC34 = 0;
  let recentPI = 0;
  const digitRecent10 = Array<number>(10).fill(0);
  for (const d of recent10) {
    const m = getDrawMetrics(d);
    if (m.culori >= 3) recentC34++;
    if (m.p === 2 || m.p === 3) recentPI++;
    const { digitCounts } = getSingularDigitCounts(d.mainNumbers);
    for (let i = 0; i <= 9; i++) {
      if (digitCounts[i] > 0) digitRecent10[i]++;
    }
  }
  const hottestDigitRecent = digitRecent10
    .map((cnt, digit) => ({ digit, cnt }))
    .sort((a, b) => b.cnt - a.cnt || a.digit - b.digit)[0];

  if (activeTab === 'matrice') {
    const dueMain = stats.top10Due.slice(0, 4).join(', ');
    const dueEuro = stats.top4EuroDue.slice(0, 2).join(', ');
    return {
      tabLabel: 'Matrice',
      badge: `${scopedDraws.length} ext.`,
      title: 'Anomalii, VA 1–9 & întârzieri în Matrice',
      summary: `Cele mai întârziate numere: [${dueMain}] · Euro absente: [${dueEuro}]. În ultimele ${recent10.length} extrageri: Culori 3–4/4 (${recentC34}/${recent10.length}), 2–3 Pare (${recentPI}/${recent10.length}), cifra L4 lider: ${hottestDigitRecent?.digit ?? 0} (${hottestDigitRecent?.cnt ?? 0}/${recent10.length}). Folosește „Selectează Acum” (contur galben Marcat vs. alb/închis Acum), comutatorul 1–25 / 26–50 & Pare / Impare și secțiunea VA (1–9).`,
    };
  }

  if (activeTab === 'extrageri') {
    const filtered = extra?.filteredDrawsCount;
    if (typeof filtered === 'number' && filtered < scopedDraws.length) {
      const pct =
        scopedDraws.length > 0 ? ((filtered / scopedDraws.length) * 100).toFixed(1) : '0.0';
      return {
        tabLabel: 'Extrageri',
        badge: `${filtered}/${scopedDraws.length}`,
        title: 'Filtru activ în Extrageri',
        summary: `Vezi ${filtered} din ${scopedDraws.length} extrageri (${pct}%). Cipurile active sunt grupate L1 (violet) · L2 (albastru) · L3 (portocaliu), cardul afișează rândul VA (1–9), iar pe [L2] Riglă 1–50 bilele numerotate nu se suprapun și au marcator central de 2px (1–25 | 26–50). Pe mobil vertical filtrele pornesc ascunse implicit pentru ecran mai mare.`,
      };
    }
    const latest = scopedDraws[0];
    return {
      tabLabel: 'Extrageri',
      badge: latest ? latest.date : undefined,
      title: 'Pulsul istoricului curent',
      summary: latest
        ? `Ultima extragere vizibilă este ${latest.date} (${latest.mainNumbers.join(', ')} + ${latest.euroNumbers.join(', ')}). În istoric: lipite = 0 (${stats.pctLipite0}%), lipite = 1 (${stats.pctLipite1}%), anvergură medie ↔ ${stats.avgSpan}. Pe card poți filtra instant prin click pe bile, L1–L4, VA (1–9), [L2] Riglă 1–50 sau Σ/U.`
        : 'Încarcă arhiva JSON pentru a activa analiza locală.',
    };
  }

  if (activeTab === 'comparatie') {
    const rep = computeRepeatStats(scopedDraws);
    const topStr = rep.topFrequent
      .slice(0, 4)
      .map((i) => `${i.label} (${i.pct.toFixed(1)}%)`)
      .join(' · ');
    return {
      tabLabel: 'Compară',
      badge: `${rep.totalPairs} perechi`,
      title: 'Repetări, Amprente & Excludere 25 din 50',
      summary:
        rep.totalPairs > 0
          ? `Top filtre repetate frecvent: ${topStr} (±${rep.maxAbsDiffPct}% față de bază aleatorie). Deschide și „Amprente” pentru test orb pe trecut (Top-5 frecvente, Top-5 tranziții, χ²) și modul „Excludere 25 din 50” (calde / reci / întârziate pe 1–25 / 26–50 și Pare / Impare).`
          : 'Sunt necesare cel puțin 2 extrageri pentru analiza repetărilor.',
    };
  }

  if (activeTab === 'backtest') {
    return {
      tabLabel: 'Backtest',
      badge: `Repere ~${EUROJACKPOT_RANDOM_BASELINE_PCT}%`,
      title: 'Cum interpretezi rata de câștig',
      summary: `Bilet aleator Eurojackpot câștigă orice premiu (Cat. 1–12) cu o probabilitate teoretică de ~${EUROJACKPOT_RANDOM_BASELINE_PCT}%. Folosește „Compară Top 3” de mai jos pentru a testa rapid strategiile pe 50 sau 100 de extrageri fără acces la viitor.`,
    };
  }

  if (activeTab === 'generator') {
    const chips = extra?.currentConfig ? getGenerator2ActiveChips(extra.currentConfig).length : 0;
    const batchLen = extra?.generatedCombos?.length ?? 0;
    const simNote =
      extra?.nextTargetDraw && !extra?.revealTarget
        ? ` Simulare ON (ținta ${extra.nextTargetDraw.date} este ascunsă).`
        : '';
    return {
      tabLabel: 'Generator',
      badge: batchLen > 0 ? `${batchLen.toLocaleString('ro-RO')} var.` : `${chips} reguli`,
      title: 'Optimizare activă pentru Generator',
      summary:
        batchLen > 0
          ? `Ai ${batchLen.toLocaleString('ro-RO')} variante generate și ${chips} reguli active (grupate L1/L2/L3 în panoul FILTRE).${simNote} Verifică mai jos diagnosticul lotului, intervalele Σ/U și strângerea spre ≤ ${(extra?.currentConfig?.maxAllVariants ?? 2000).toLocaleString('ro-RO')}.`
          : `Ai ${chips} reguli active în Generator.${simNote} Poți aplica o strategie structurată, intervalele Σ/U pe L1–L3 sau filtrele rapide „0 bile lipite” (${stats.pctLipite0}%) și „Centrate ±5” (${stats.pctCentered5}%).`,
    };
  }

  if (activeTab === 'json') {
    const seenDates = new Set<string>();
    let dupCount = 0;
    for (const d of scopedDraws) {
      if (seenDates.has(d.date)) dupCount++;
      seenDates.add(d.date);
    }
    const oldest = scopedDraws[scopedDraws.length - 1]?.date ?? '—';
    const newest = scopedDraws[0]?.date ?? '—';
    return {
      tabLabel: 'Arhivă',
      badge: dupCount === 0 ? 'Arhivă curată' : `${dupCount} duplicate`,
      title: 'Verificare integritate Arhivă',
      summary: `Arhiva activă conține ${scopedDraws.length} extrageri între ${oldest} și ${newest} (${dupCount === 0 ? 'fără date duplicate' : `${dupCount} date duplicate detectate`}). Datele sunt păstrate 100% local în browser.`,
    };
  }

  return {
    tabLabel: 'Despre',
    badge: '100% Offline',
    title: 'Asistent local disponibil din orice tab',
    summary: `Analizează instant ${scopedDraws.length} extrageri locale fără internet și fără API extern. Deschide tab-ul „Întreabă Asistentul” pentru comenzi rapide de tip „Lipite (L2 = 1)”, „Rigla L2 & Centrate”, „Amprentă L1 (5+2)”, „Σ/U L1–L3” sau „Compară Top 3”.`,
  };
}

export const EUROJACKPOT_TOTAL_COMBINATIONS = 139_838_160;

export type L1Tuple5 = [number, number, number, number, number];
export type EuroL1Tuple2 = [number, number];

export interface L1FingerprintStats {
  totalDraws: number;
  uniqueL1Count: number;
  repeatedL1Count: number;
  uniqueEuroL1Count: number;
  repeatedEuroL1Count: number;
  uniqueFullCount: number;
  repeatedFullCount: number;
  topEuroL1: Array<{ el1: EuroL1Tuple2; key: string; count: number; euroPairs: number }>;
}

export interface L1FingerprintEvaluation {
  id: string;
  title: string;
  badge: string;
  l1: L1Tuple5;
  el1: EuroL1Tuple2;
  codeSignature: string;
  mainComboCount: number;
  euroPairCount: number;
  totalVariants: number;
  reductionPctText: string;
  fitsMax2000: boolean;
  fitsMax1000: boolean;
  l1HistMatches: number;
  euroL1HistMatches: number;
  fullHistMatches: number;
  lastSeenL1Date: string | null;
  lastSeenFullDate: string | null;
  fullConfig: Generator2Config;
  mainOnlyConfig: Generator2Config;
}

export interface L1FingerprintsResult {
  stats: L1FingerprintStats;
  presets: L1FingerprintEvaluation[];
}

export function getL1Digit(n: number): number {
  const padded = String(n).padStart(2, '0');
  return Math.abs(Number(padded[0]) - Number(padded[1]));
}

const MAIN_NUMS_BY_L1: number[][] = (() => {
  const groups: number[][] = Array.from({ length: 10 }, () => []);
  for (let n = 1; n <= 50; n++) groups[getL1Digit(n)].push(n);
  return groups;
})();

const EURO_NUMS_BY_L1: number[][] = (() => {
  const groups: number[][] = Array.from({ length: 10 }, () => []);
  for (let n = 1; n <= 12; n++) groups[getL1Digit(n)].push(n);
  return groups;
})();

export function countExactMainCombosForL1(l1: L1Tuple5): number {
  const g0 = MAIN_NUMS_BY_L1[l1[0]] ?? [];
  const g1 = MAIN_NUMS_BY_L1[l1[1]] ?? [];
  const g2 = MAIN_NUMS_BY_L1[l1[2]] ?? [];
  const g3 = MAIN_NUMS_BY_L1[l1[3]] ?? [];
  const g4 = MAIN_NUMS_BY_L1[l1[4]] ?? [];
  let cnt = 0;
  for (const a of g0) {
    for (const b of g1) {
      if (b <= a) continue;
      for (const c of g2) {
        if (c <= b) continue;
        for (const d of g3) {
          if (d <= c) continue;
          for (const e of g4) {
            if (e <= d) continue;
            cnt++;
          }
        }
      }
    }
  }
  return cnt;
}

export function countExactEuroPairsForL1(el1: EuroL1Tuple2): number {
  const g0 = EURO_NUMS_BY_L1[el1[0]] ?? [];
  const g1 = EURO_NUMS_BY_L1[el1[1]] ?? [];
  let cnt = 0;
  for (const a of g0) {
    for (const b of g1) {
      if (b <= a) continue;
      cnt++;
    }
  }
  return cnt;
}

function buildL1FingerprintConfig(
  baseConfig: Generator2Config,
  l1: L1Tuple5,
  el1: EuroL1Tuple2 | null,
  totalVariants: number
): Generator2Config {
  const maxLimit = totalVariants > 0 && totalVariants <= 1000 ? 1000 : 2000;
  return normalizeGenerator2Config({
    ...DEFAULT_GENERATOR2_CONFIG,
    count: baseConfig.count,
    generateMode: 'all',
    maxAllVariants: maxLimit,
    diverseSpread: true,
    excludeLatest: false,
    posFilters: {
      ...DEFAULT_POSITIONAL_FILTERS,
      line1: [...l1],
      euroLine1: el1 ? [...el1] : [null, null],
    },
    headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS },
    advancedRules: { ...DEFAULT_ADVANCED_RULES },
  });
}

export function evaluateL1Fingerprint(
  l1: L1Tuple5,
  el1: EuroL1Tuple2,
  draws: Draw[],
  currentConfig: Generator2Config,
  meta?: { id?: string; title?: string; badge?: string }
): L1FingerprintEvaluation {
  const l1Key = l1.join('-');
  const el1Key = el1.join('-');
  const mainComboCount = countExactMainCombosForL1(l1);
  const euroPairCount = countExactEuroPairsForL1(el1);
  const totalVariants = mainComboCount * euroPairCount;
  const reductionRaw =
    totalVariants > 0
      ? ((EUROJACKPOT_TOTAL_COMBINATIONS - totalVariants) / EUROJACKPOT_TOTAL_COMBINATIONS) * 100
      : 100;
  const reductionPctText =
    totalVariants === 0
      ? '100%'
      : reductionRaw >= 99.999
        ? reductionRaw.toFixed(4)
        : reductionRaw.toFixed(3);

  let l1HistMatches = 0;
  let euroL1HistMatches = 0;
  let fullHistMatches = 0;
  let lastSeenL1Date: string | null = null;
  let lastSeenFullDate: string | null = null;

  for (const d of draws) {
    const dL1 = d.mainNumbers.map(getL1Digit).join('-');
    const dEl1 = d.euroNumbers.map(getL1Digit).join('-');
    const l1Ok = dL1 === l1Key;
    const el1Ok = dEl1 === el1Key;
    if (l1Ok) {
      l1HistMatches++;
      if (!lastSeenL1Date) lastSeenL1Date = d.date;
    }
    if (el1Ok) {
      euroL1HistMatches++;
    }
    if (l1Ok && el1Ok) {
      fullHistMatches++;
      if (!lastSeenFullDate) lastSeenFullDate = d.date;
    }
  }

  return {
    id: meta?.id ?? `amp-${l1Key}-${el1Key}`,
    title: meta?.title ?? `Amprentă ${l1Key} + ${el1Key}`,
    badge: meta?.badge ?? (fullHistMatches >= 2 ? `Repetată ${fullHistMatches}×` : fullHistMatches === 1 ? 'Istoric 1×' : 'Personalizată'),
    l1: [...l1] as L1Tuple5,
    el1: [...el1] as EuroL1Tuple2,
    codeSignature: `L1 ${l1Key} + E ${el1Key}`,
    mainComboCount,
    euroPairCount,
    totalVariants,
    reductionPctText,
    fitsMax2000: totalVariants > 0 && totalVariants <= 2000,
    fitsMax1000: totalVariants > 0 && totalVariants <= 1000,
    l1HistMatches,
    euroL1HistMatches,
    fullHistMatches,
    lastSeenL1Date,
    lastSeenFullDate,
    fullConfig: buildL1FingerprintConfig(currentConfig, l1, el1, totalVariants),
    mainOnlyConfig: buildL1FingerprintConfig(currentConfig, l1, null, mainComboCount),
  };
}

export function buildL1Fingerprints(
  draws: Draw[],
  currentConfig: Generator2Config,
  batchIndex = 0
): L1FingerprintsResult {
  const l1Map = new Map<string, { l1: L1Tuple5; count: number; lastDate: string }>();
  const el1Map = new Map<string, { el1: EuroL1Tuple2; count: number }>();
  const fullMap = new Map<string, { l1: L1Tuple5; el1: EuroL1Tuple2; count: number; lastDate: string }>();

  for (const d of draws) {
    if (d.mainNumbers.length !== 5 || d.euroNumbers.length !== 2) continue;
    const l1 = d.mainNumbers.map(getL1Digit) as L1Tuple5;
    const el1 = d.euroNumbers.map(getL1Digit) as EuroL1Tuple2;
    const l1Key = l1.join('-');
    const el1Key = el1.join('-');
    const fullKey = `${l1Key}|${el1Key}`;

    const prevL1 = l1Map.get(l1Key);
    if (prevL1) {
      prevL1.count++;
    } else {
      l1Map.set(l1Key, { l1, count: 1, lastDate: d.date });
    }

    const prevEl1 = el1Map.get(el1Key);
    if (prevEl1) {
      prevEl1.count++;
    } else {
      el1Map.set(el1Key, { el1, count: 1 });
    }

    const prevFull = fullMap.get(fullKey);
    if (prevFull) {
      prevFull.count++;
    } else {
      fullMap.set(fullKey, { l1, el1, count: 1, lastDate: d.date });
    }
  }

  const repeatedL1Entries = Array.from(l1Map.values())
    .filter((x) => x.count > 1)
    .sort((a, b) => b.count - a.count || countExactMainCombosForL1(a.l1) - countExactMainCombosForL1(b.l1));
  const topEuroEntries = Array.from(el1Map.entries())
    .map(([key, v]) => ({
      el1: v.el1,
      key,
      count: v.count,
      euroPairs: countExactEuroPairsForL1(v.el1),
    }))
    .sort((a, b) => b.count - a.count || a.euroPairs - b.euroPairs);
  const repeatedFullEntries = Array.from(fullMap.values())
    .filter((x) => x.count > 1)
    .sort((a, b) => b.count - a.count);

  const stats: L1FingerprintStats = {
    totalDraws: draws.length,
    uniqueL1Count: l1Map.size,
    repeatedL1Count: repeatedL1Entries.length,
    uniqueEuroL1Count: el1Map.size,
    repeatedEuroL1Count: topEuroEntries.filter((x) => x.count > 1).length,
    uniqueFullCount: fullMap.size,
    repeatedFullCount: repeatedFullEntries.length,
    topEuroL1: topEuroEntries.slice(0, 6),
  };

  if (draws.length === 0) {
    return { stats, presets: [] };
  }

  const presets: L1FingerprintEvaluation[] = [];
  const seen = new Set<string>();
  const addPreset = (
    id: string,
    title: string,
    badge: string,
    l1: L1Tuple5,
    el1: EuroL1Tuple2
  ) => {
    const key = `${l1.join('-')}|${el1.join('-')}`;
    if (seen.has(key)) return;
    const ev = evaluateL1Fingerprint(l1, el1, draws, currentConfig, { id, title, badge });
    if (ev.totalVariants <= 0) return;
    seen.add(key);
    presets.push(ev);
  };

  const primaryEuro = topEuroEntries[batchIndex % Math.max(1, Math.min(5, topEuroEntries.length))]?.el1 ?? [5, 1];
  const altEuro = topEuroEntries[(batchIndex + 1) % Math.max(1, Math.min(5, topEuroEntries.length))]?.el1 ?? [7, 8];

  // 1. Repeated full 5+2 fingerprint (if any exists in scopedDraws)
  if (repeatedFullEntries.length > 0) {
    const pick = repeatedFullEntries[batchIndex % repeatedFullEntries.length];
    addPreset(
      'amp-full-repeat',
      'Repetată complet în istoric (5+2)',
      `Apărută ${pick.count}×`,
      pick.l1,
      pick.el1
    );
  }

  // 2. Repeated L1 (5 pos) × top Euro L1
  if (repeatedL1Entries.length > 0) {
    const pick = repeatedL1Entries[batchIndex % repeatedL1Entries.length];
    addPreset(
      'amp-l1-repeat-top-e',
      'L1 repetată + Top Euro L1',
      `L1 ${pick.count}×`,
      pick.l1,
      primaryEuro
    );
  }

  // 3. Compact bucket (≤ 500 exact variants) from real historical draws
  const allL1WithSize = Array.from(l1Map.values()).map((x) => ({
    ...x,
    mainCount: countExactMainCombosForL1(x.l1),
  }));
  const compactPool = allL1WithSize
    .filter((x) => x.mainCount >= 60 && x.mainCount <= 300)
    .sort((a, b) => b.count - a.count || a.mainCount - b.mainCount);
  if (compactPool.length > 0) {
    const pick = compactPool[batchIndex % Math.min(24, compactPool.length)];
    addPreset(
      'amp-compact',
      'Compactă (Toate ≤ 500 var.)',
      'Spațiu mic',
      pick.l1,
      altEuro
    );
  }

  // 4. Balanced wider bucket (500–1.500 exact variants) from real historical draws
  const widePool = allL1WithSize
    .filter((x) => x.mainCount >= 350 && x.mainCount <= 1200)
    .sort((a, b) => b.count - a.count || b.mainCount - a.mainCount);
  if (widePool.length > 0) {
    const pick = widePool[batchIndex % Math.min(24, widePool.length)];
    addPreset(
      'amp-wide',
      'Acoperire mai largă (≤ 2.000 var.)',
      'Echilibrată',
      pick.l1,
      topEuroEntries[0]?.el1 ?? [5, 1]
    );
  }

  return { stats, presets };
}

export function evaluateQuickBacktestSummary(
  cfg: Generator2Config,
  draws: Draw[],
  windowSize = 50
) {
  const bt = runHistoricalBacktestV2(cfg, draws, {
    windowSize: Math.min(windowSize, draws.length),
    ticketsPerDraw: Math.min(5, cfg.count),
  });
  const winRate =
    bt.totalTickets > 0
      ? ((bt.winningTickets / bt.totalTickets) * 100).toFixed(1)
      : '0.0';
  return { bt, winRate };
}

function parseRequestedCount(normText: string, fallback: number): number {
  const m = normText.match(/\b(\d{1,2})\s*(?:var|variante|bilete|combinatii)\b/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 20) return n;
  }
  return fallback;
}

export function answerAdvisorPrompt(
  promptText: string,
  ctx: {
    activeTab: TabId;
    scopedDraws: Draw[];
    currentConfig: Generator2Config;
    isImpossible: boolean;
    cutoffDraw: Draw | null;
    nextTargetDraw: Draw | null;
    generatedCombos?: Draw[];
    liveMain?: number[];
    liveEuro?: number[];
    revealTarget?: boolean;
    statusMessage?: string;
    simulationJournal?: SimulationJournalEntry[];
  }
): AdvisorReply {
  const norm = normalizeRomanianText(promptText);
  const stats = analyzeScopedHistory(ctx.scopedDraws);
  const scopeLabel = ctx.cutoffDraw
    ? `până la ${ctx.cutoffDraw.date} (${ctx.scopedDraws.length} extrageri)`
    : `${ctx.scopedDraws.length} extrageri`;

  // 00-repeat. Consecutive draw repeat analysis & balanced anchors intent
  if (
    /(repet[aă]r|se\s*repet[aă]|ancore\s*stabile|ce\s*filtre\s*se\s*repet|rat[aă]\s*de\s*repet|comparati[ae]\s*extrager|compararea\s*extrager|filtre\s*repetate)/.test(
      norm
    )
  ) {
    const rep = computeRepeatStats(ctx.scopedDraws);
    if (rep.totalPairs > 0) {
      const profiles = buildRepeatAnchorProfiles(ctx.scopedDraws, ctx.currentConfig);
      const anchors = buildBalancedRepeatAnchorConfig(ctx.scopedDraws, ctx.currentConfig);
      const top5 = rep.topFrequent
        .slice(0, 5)
        .map((i) => `${i.label} (${i.pct.toFixed(1)}%)`)
        .join(', ');
      const rare3 = rep.rareItems
        .slice(-3)
        .map((i) => `${i.label} (${i.pct.toFixed(1)}%)`)
        .join(', ');
      const echoProfile = profiles.find((p) => p.id === 'ecou_ultima');
      return {
        text: `Pe ${scopeLabel} (${rep.totalPairs} perechi consecutive), cel mai des se repetă: ${top5}. Cele mai rare (<15%): ${rare3}. Diferența față de perechi aleatorii la distanță este max ±${rep.maxAbsDiffPct}% — deci recomand să le folosești ca ancore structurale stabile. În tab-ul „Strategii & Diagnostic” găsești secțiunea dedicată „Statistică repetări & Ancore” cu toate 3 variantele (${profiles.map((p) => `${p.title}: ${p.metricValue}`).join(' · ')}).`,
        recommendedConfig: anchors.config,
        actionLabel: `Aplică ${anchors.label}`,
        statsLine: echoProfile
          ? `Preset principal: ${anchors.description} — acoperă ${anchors.matches}/${anchors.totalDraws} extrageri (${anchors.matchPct}%). Variantă ecou (≥1 Pr. & ≥1 E.): ${echoProfile.metricValue}.`
          : `Preset propus: ${anchors.description} — acoperă ${anchors.matches}/${anchors.totalDraws} extrageri (${anchors.matchPct}%).`,
      };
    }
  }

  // 00-extra. Amprenta L1 (5 fixed positions + E1/E2 fixed) intent
  if (
    /(amprent|l1\s*(?:5|toate|fix|complet)|5\s*pozitii\s*fixe|e1\s*e2\s*fix|toate\s*5\s*poz|euro\s*l1\s*fix)/.test(
      norm
    )
  ) {
    const fp = buildL1Fingerprints(ctx.scopedDraws, ctx.currentConfig, 0);
    const chosen = fp.presets[0];
    if (chosen) {
      return {
        text: `Pe ${scopeLabel} există ${fp.stats.uniqueL1Count} amprente L1 unice (${fp.stats.repeatedL1Count} repetate) și ${fp.stats.uniqueFullCount} amprente complete 5+2 (${fp.stats.repeatedFullCount} repetate). Exemplu recomandat: „${chosen.title}” (${chosen.codeSignature}) — reduce spațiul de la 139.838.160 la exact ${chosen.totalVariants.toLocaleString('ro-RO')} variante (${chosen.reductionPctText}% reducere, ${chosen.mainComboCount} principale × ${chosen.euroPairCount} perechi Euro). Notă onestă: reducerea este uriașă pentru acoperire completă în „Toate”, dar probabilitatea matematică per bilet rămâne 1/139.838.160.`,
        recommendedConfig: chosen.fullConfig,
        actionLabel: `Aplică ${chosen.codeSignature} (${chosen.totalVariants} var.)`,
        statsLine: `În sub-tab-ul „Coduri Fix” găsești constructorul interactiv 5+2 și amprentele repetate din istoric.`,
      };
    }
  }

  // 0a-extra. Σ / U L1–L3 recommendation intent
  if (
    /(sigma|sum[ae]\s*l[1-3]|intervale?\s*l[1-3]|unice|\bu\s*l[1-3]|s\/u|sigma\s*si\s*u|recomand.*sum)/.test(
      norm
    )
  ) {
    const su = computeSumUniqueRecommendations(ctx.scopedDraws, ctx.currentConfig);
    return {
      text: `Intervalele optime calculate strict pe ${scopeLabel} (~70% acoperire pe fiecare linie): ${su.summaryText}. Împreună, aceste 6 filtre (Σ + U pe L1–L3) se potrivesc istoric cu ${su.combinedMatches}/${ctx.scopedDraws.length} extrageri (${su.combinedPercent}%). Doar sumele Σ acoperă ${su.sumsOnlyMatches}/${ctx.scopedDraws.length} (${su.sumsOnlyPercent}%).`,
      recommendedConfig: su.combinedConfig,
      actionLabel: `Aplică Σ + U L1–L3 (${su.combinedPercent}%)`,
      statsLine: su.lines
        .map(
          (l) => `${l.line}: Σ${l.sumMin}–${l.sumMax} (${l.sumCoveragePct}%) · U${l.uniques.join('/')} (${l.uniqueCoveragePct}%)`
        )
        .join(' | '),
    };
  }

  // 0b-extra. Tighten toward ≤ 1.000 / 2.000 ("Toate posibile")
  if (
    /(strange|sub\s*2\s*\.?\s*000|sub\s*1\s*\.?\s*000|sub\s*prag|toate\s*posibile|trunchia|prea\s*multe\s*variante)/.test(
      norm
    )
  ) {
    const reqLimit = /1\s*\.?\s*000/.test(norm)
      ? 1000
      : /2\s*\.?\s*000/.test(norm)
        ? 2000
        : (ctx.currentConfig.maxAllVariants ?? 2000);
    const tightened = buildTightenToLimitSuggestions(
      ctx.currentConfig,
      ctx.scopedDraws,
      reqLimit
    );
    if (tightened.currentFitsLimit) {
      return {
        text: `Configurația ta curentă încape deja complet în pragul de ${reqLimit.toLocaleString('ro-RO')} variante (${tightened.currentCount.toLocaleString('ro-RO')} variante unice posibile pe ${scopeLabel}). Poți apăsa „Generează toate”.`,
      };
    }
    const best = tightened.suggestions[0];
    if (best) {
      const estLabel = best.fitsTargetLimit
        ? `${best.estimatedCount.toLocaleString('ro-RO')} var. (set complet)`
        : `≈ ${best.estimatedCount.toLocaleString('ro-RO')}+ var. (mult mai restrâns)`;
      return {
        text: `Pentru a strânge spațiul spre ≤ ${reqLimit.toLocaleString('ro-RO')} variante (modul „Toate”), recomand „${best.title}”: adaugă ${best.addedRulesLabel}. Acoperire istorică: ${best.historicalMatches}/${ctx.scopedDraws.length} (${best.historicalPercent}%), volum: ${estLabel}.`,
        recommendedConfig: best.config,
        actionLabel: `Aplică „${best.title}”`,
        statsLine: `În tab-ul „Strategii & Diagnostic” vezi toate cele ${tightened.suggestions.length} variante de strângere.`,
      };
    }
  }

  // 0c-extra. Compare Top 3 strategies
  if (/(compara\s*strateg|top\s*3|care\s*strategie|cea\s*mai\s*buna\s*strategie)/.test(norm)) {
    const strategies = buildAdvisorStrategies(ctx.scopedDraws, ctx.currentConfig.count);
    const winSize: 50 | 100 = /100/.test(norm) ? 100 : 50;
    const rows = compareTopStrategies(strategies, ctx.scopedDraws, winSize);
    if (rows.length > 0) {
      const top = rows[0];
      const lines = rows
        .map(
          (r, i) =>
            `${i + 1}) ${r.strategy.title}: ${r.winRateText}% (${r.deltaVsBaselineText} vs ~${EUROJACKPOT_RANDOM_BASELINE_PCT}%), ${r.drawsWithAnyPrize}/${r.drawsTested} ext.`
        )
        .join(' · ');
      return {
        text: `Comparație rapidă walk-forward pe ultimele ${top.drawsTested} extrageri (${scopeLabel}): ${lines}.`,
        recommendedConfig: top.strategy.config,
        actionLabel: `Aplică #1: ${top.strategy.title}`,
        statsLine: `Repere Eurojackpot aleator: ~${EUROJACKPOT_RANDOM_BASELINE_PCT}% șansă premiu / bilet.`,
      };
    }
  }

  // 0d-extra. Batch / Live / Target diagnosis
  if (
    /(analizeaza\s*lot|lotul\s*meu|biletel[ea]\s*generate|scor\s*live|compara\s*cu\s*tinta|acoperirea\s*lotului)/.test(
      norm
    )
  ) {
    const batch = analyzeBatchContext({
      generatedCombos: ctx.generatedCombos ?? [],
      currentConfig: ctx.currentConfig,
      liveMain: ctx.liveMain ?? [],
      liveEuro: ctx.liveEuro ?? [],
      revealTarget: Boolean(ctx.revealTarget),
      nextTargetDraw: ctx.nextTargetDraw,
      statusMessage: ctx.statusMessage,
    });
    if (!batch) {
      return {
        text: 'Nu există încă un lot generat în Generator. Apasă mai întâi „Generează” (sau aplică o strategie din tab-ul „Strategii & Diagnostic”), apoi pot analiza acoperirea și scorul față de Live/Țintă.',
      };
    }
    return {
      text: `Lot activ: ${batch.count.toLocaleString('ro-RO')} variante · Acoperire ${batch.mainCovered}/50 nr. și ${batch.euroCovered}/12 Euro. ${batch.hints.join(' ')}`,
    };
  }

  // 0a. Check explicit 0%-relaxation intent for active user Fix / basket
  const wantsRelaxCurrent =
    /(relaxeaz|din 0%|de ce are 0|repara cos|imbunatateste cos|cosul meu)/.test(norm);
  if (wantsRelaxCurrent) {
    const relaxed = relaxZeroPercentFixConfig(ctx.currentConfig, ctx.scopedDraws);
    if (relaxed) {
      return {
        text: `${relaxed.summary}. Această variantă păstrează nucleul coșului tău și îl aduce într-o zonă statistică realistă pe ${scopeLabel}.`,
        recommendedConfig: relaxed.config,
        actionLabel: `Aplică coș relaxat (${relaxed.matches}/${ctx.scopedDraws.length})`,
      };
    }
  }

  // 0b. Check Short Fix Code / Hybrid B5>= intent before general strategy intent
  const wantsFixCode =
    /(cod\s*fix|coduri\s*fix|fix\s*scurt|l3\s*fix|ancora\s*fix|hibrid|cos\s*combinat|b1\s*=|b5\s*(?:>=|=)|bila\s*5\s*>=|b1\s*\+\s*l3|tipar\s*fix)/.test(
      norm
    );
  if (wantsFixCode) {
    const count = parseRequestedCount(norm, ctx.currentConfig.count);
    const b1Match = norm.match(/\bb1\s*(?:=|:)?\s*(\d{1,2})\b/);
    const b5MinMatch = norm.match(/\b(?:bila\s*5|b5)\s*>=\s*(\d{1,2})\b/);
    const b5Match = !b5MinMatch ? norm.match(/\bb5\s*(?:=|:)?\s*(\d{1,2})\b/) : null;
    const edMatch = norm.match(/\b(?:l2\s*euro|pas\s*euro|euro)\s*(?:=|:)?\s*(\d{1,2})\b/);
    const anchorMainB1 = b1Match ? Number(b1Match[1]) : null;
    const anchorMainB5 = b5Match ? Number(b5Match[1]) : null;
    const minB5 = b5MinMatch ? Number(b5MinMatch[1]) : null;
    const anchorEuroDiff = edMatch ? Number(edMatch[1]) : null;

    const fixCodes = buildShortFixCodes(ctx.scopedDraws, count, {
      anchorMainB1,
      anchorMainB5,
      anchorEuroDiff,
      minB5,
    });
    const wantsLejer = /(lejer|usor|larg)/.test(norm);
    const wantsHibrid = /(hibrid|cos|b5\s*>=|bila\s*5\s*>=)/.test(norm);
    const wantsMediu = /(mediu|echilibrat)/.test(norm);
    const wantsSniper = /(sniper|strict|ingust)/.test(norm);

    const chosenFix =
      (wantsHibrid && fixCodes.find((f) => f.riskLevel === 'hibrid')) ||
      (wantsLejer && fixCodes.find((f) => f.riskLevel === 'lejer')) ||
      (wantsMediu && fixCodes.find((f) => f.riskLevel === 'mediu')) ||
      (wantsSniper && fixCodes.find((f) => f.riskLevel === 'sniper')) ||
      fixCodes.find((f) => f.riskLevel === 'hibrid') ||
      fixCodes[0];

    return {
      text: `Am calculat codul Fix [${chosenFix.riskLabel}] „${chosenFix.title}” (${chosenFix.codeSignature}) strict din istoricul ${scopeLabel}: apare real de ${chosenFix.historicalMatches}/${ctx.scopedDraws.length} ori (${chosenFix.historicalPercent}%, ${chosenFix.compressionText}).`,
      recommendedConfig: chosenFix.config,
      actionLabel: `Aplică cod Fix (${count} var.)`,
      statsLine: `În tab-ul „Coduri Fix” ai variante Lejer, Hibrid (B5 ≥), Mediu și Sniper + Relaxare automată din 0%`,
    };
  }

  // 1. Check generator command / strategy intent
  const wantsStrategyBuild =
    /(genereaz|fa-mi|fami|configureaz|propune|strategie|reguli|optim|preset|echilibrat|fierbint|absent|culori\s*4|4\/4|pare|fara ultima|matricea in generator)/.test(
      norm
    );

  if (wantsStrategyBuild && !/(cum functioneaza|ce inseamna|ce este)/.test(norm)) {
    const count = parseRequestedCount(norm, ctx.currentConfig.count);
    const strategies = buildAdvisorStrategies(ctx.scopedDraws, count);

    const wantsHot = /(fierbint|hot|dese|frecvente)/.test(norm);
    const wantsDue = /(absent|due|intarziat|uitate)/.test(norm);
    const wants4Colors = /(culori\s*4|4\/4|patru culori)/.test(norm);
    const wantsExcludeLatest = /(fara ultima|exclude ultima|fara data trecuta)/.test(norm);
    const wantsL2Spread = /(pas|dispersie|departat|l2)/.test(norm);

    let chosen = strategies[0];
    if (wantsDue && !wantsHot) {
      chosen = strategies[2];
    } else if (wantsHot) {
      chosen = strategies[1];
    } else if (wantsL2Spread) {
      chosen = strategies[3];
    }

    let customCfg = normalizeGenerator2Config({
      ...chosen.config,
      count,
    });
    if (wants4Colors) {
      customCfg = normalizeGenerator2Config({
        ...customCfg,
        headerFilters: { ...customCfg.headerFilters, culoriCounts: [4] },
      });
    }
    if (wantsExcludeLatest) {
      customCfg = normalizeGenerator2Config({ ...customCfg, excludeLatest: true });
    }

    // Verify solvability quickly
    const probe = generateCombinationsV2(
      { ...customCfg, count: Math.min(2, customCfg.count) },
      ctx.scopedDraws
    );
    const matches = countGenerator2HistoricalMatches(customCfg, ctx.scopedDraws);
    const pct =
      ctx.scopedDraws.length > 0
        ? ((matches / ctx.scopedDraws.length) * 100).toFixed(1)
        : '0.0';

    if (probe.impossible) {
      customCfg = strategies[0].config;
    }

    return {
      text: `Am pregătit configurația „${chosen.title}” calculată strict pe istoricul ${scopeLabel} (${matches}/${ctx.scopedDraws.length} extrageri potrivite, ${pct}%). Include Diversitate maximă pentru acoperire mai bună pe bilete. Apasă butonul de mai jos ca să o aplici direct în Generator.`,
      recommendedConfig: customCfg,
      actionLabel: `Aplică ${count} variante în Generator`,
      statsLine: `Top fierbinți: ${stats.top10Hot.slice(0, 5).join(', ')} · Top absente: ${stats.top10Due.slice(0, 5).join(', ')}`,
    };
  }

  // 2. Probability / "sanse mai mari" / AI honesty
  if (/(sanse|castig|predict|ghic|sigur|garantat|probabilitat|bilet castigator)/.test(norm)) {
    return {
      text: `Eurojackpot are extrageri aleatorii independente, deci niciun AI nu poate ghici numerele exacte viitoare. Cum îți crești calitatea jocului cu aplicația: 1) eviți combinații statistic extrem de rare (păstrând Culori 3–4/4 și 2–3 Pare — prezente în ${stats.pctCulori34}% și ${stats.pctBalancedPI}% din istoric); 2) activezi „Diversitate maximă” ca biletele să acopere numere variate; 3) validezi filtrele cu Backtest înainte de a juca.`,
      recommendedConfig: buildAdvisorStrategies(ctx.scopedDraws, ctx.currentConfig.count)[0]
        .config,
      actionLabel: 'Aplică strategia Echilibru Structural',
    };
  }

  // 3. Diagnose current config
  if (/(analizeaz|verifica|diagnost|de ce nu|0 variante|imposibil|regulile mele|configuratia mea)/.test(norm)) {
    const diag = diagnoseGeneratorConfig(
      ctx.currentConfig,
      ctx.scopedDraws,
      ctx.isImpossible
    );
    return {
      text: `${diag.headline} ${diag.details.join(' ')}`,
      recommendedConfig: diag.suggestedConfig,
      actionLabel: diag.suggestedLabel,
    };
  }

  // 4. Lipite (consecutive L2 = 1 steps) & [L2] Riglă 1–50 panel
  if (/(lipit|consecutiv|l2\s*=\s*1|adiacent)/.test(norm)) {
    const noLipiteCfg = normalizeGenerator2Config({
      ...ctx.currentConfig,
      advancedRules: {
        ...ctx.currentConfig.advancedRules,
        consecutivePairs: { op: '=', val: '0' },
      },
    });
    const matchesNoLipite = countGenerator2HistoricalMatches(noLipiteCfg, ctx.scopedDraws);
    const pctNoLipite =
      ctx.scopedDraws.length > 0
        ? ((matchesNoLipite / ctx.scopedDraws.length) * 100).toFixed(1)
        : '0.0';
    return {
      text: `„lipite [N]” din subsolul panoului [L2] Riglă 1–50 · B1–B5 numără de câte ori apare pasul L2 = 1 între două bile vecine (nu numărul total de bile dintr-un grup). Exemplu: 31·32·33·34 are 3 pași de 1 → lipite [3]; la fel, 4·5 + 20·21·22 dau tot 1 + 2 = 3 pași (lipite [3]). Pe ${scopeLabel}: 0 bile lipite = ${stats.pctLipite0}%, exact 1 = ${stats.pctLipite1}%, ≥ 2 = ${stats.pctLipite2Plus}%. Butonul „lipite” rămâne mereu vizibil și clicabil pe card, inclusiv când valoarea este 0.`,
      recommendedConfig: noLipiteCfg,
      actionLabel: `Aplică „0 bile lipite” (${matchesNoLipite}/${ctx.scopedDraws.length} · ${pctNoLipite}%)`,
      statsLine: `lipite 0: ${stats.pctLipite0}% · 1: ${stats.pctLipite1}% · ≥2: ${stats.pctLipite2Plus}%`,
    };
  }

  if (/(rigl|anvergur|echilibru|margin|gol stang|gol dreapt|centrat|mini-bil|b1-b5|b1–b5)/.test(norm)) {
    const centeredCfg = normalizeGenerator2Config({
      ...ctx.currentConfig,
      advancedRules: {
        ...ctx.currentConfig.advancedRules,
        marginBalance: { op: '<=', val: '5' },
      },
    });
    const matchesCentered = countGenerator2HistoricalMatches(centeredCfg, ctx.scopedDraws);
    const pctCentered =
      ctx.scopedDraws.length > 0
        ? ((matchesCentered / ctx.scopedDraws.length) * 100).toFixed(1)
        : '0.0';
    return {
      text: `Chenarul albastru [L2] Riglă 1–50 · B1–B5 aparține liniei L2 și are 3 rânduri clare: 1) Antet cu [L2] Riglă 1–50 · B1–B5 și butoanele ↔ anvergură (B5−B1) / ±echilibru (|st−dr|); 2) Rigla cu golurile ← stânga / dreapta → și pozițiile celor 5 bile; 3) Subsolul cu mini-bilele neutre conturate (1) și (50) + butoanele clicabile min, max și lipite [N]. Medii pe ${scopeLabel}: anvergură ↔ ${stats.avgSpan}, gol ← ${stats.avgLeftGap} / ${stats.avgRightGap} →, echilibru ±${stats.avgMarginBalance}, pas min ${stats.avgL2Min}, gol max ${stats.avgL2Max}. Centrate ±5 acoperă ${stats.pctCentered5}% din extrageri.`,
      recommendedConfig: centeredCfg,
      actionLabel: `Aplică „Centrate ±5” (${matchesCentered}/${ctx.scopedDraws.length} · ${pctCentered}%)`,
      statsLine: `↔ ${stats.avgSpan} · ← ${stats.avgLeftGap} / ${stats.avgRightGap} → · ±${stats.avgMarginBalance} · Centrate ±5: ${stats.pctCentered5}%`,
    };
  }

  // 5. L3 / L1 / L2 / L4 / PP PI IP II rules
  if (/(l3|linia 3|tranzit|cifre marginale|01|04)/.test(norm)) {
    return {
      text: 'Linia 3 (eticheta portocalie L3) măsoară diferența dintre ultima cifră a unui număr și prima cifră REALĂ a numărului următor, FĂRĂ 0 în față la 1–9 (ex. între 1 și 4 este |1 − 4| = 3). Scrierea cu 0 în față (01–09) rămâne activă doar pentru culorile PP/PI/IP/II și pentru Linia 1 (violet). Sub bila aurie Euro L2 apare puntea portocalie Euro L3 doar când E2 ∈ {10, 11, 12} și diferă de L2.',
    };
  }

  if (/(l1|l2|l4|culori|paritate|pp|pi|ip|ii|linia 1|linia 2|linia 4|card|etichet)/.test(norm)) {
    return {
      text: `Fiecare card începe la stânga cu etichete scurte aliniate (fără „:”): B = bilele 5+2 (culori 2D PP/PI/IP/II cu 01–09); L1 (violet) = |c1 − c2|; L2 (albastru) = pasul |nᵢ₊₁ − nᵢ| (verde la L2 = 1); L3 (portocaliu) = tranziția marginală fără 0 la 1–9; sub ele stă panoul albastru [L2] Riglă 1–50 · B1–B5 cu (1) · min · max · lipite · (50); apoi casetele Σ/U; și L4 (verde) = frecvența cifrelor 0–9 pe cele 5 bile principale (media istorică: ${stats.avgDistinctDigits} cifre distincte). Filtrele active de pe linii sunt grupate automat pe culori L1 / L2 / L3 în Extrageri și Generator.`,
    };
  }

  // 5. Fix ON/OFF
  if (/(fix|pozition|coloan|exact)/.test(norm)) {
    return {
      text: 'Butonul „Fix ON / OFF” din bara de sus comută modul de filtrare: pe OFF (Aleator) cauți numere oriunde în cele 5 bile; pe ON (Fix) filtrezi strict pe coloana exactă (Bila 1..5, L1..L3 Poz 1..4) și poți activa „L4 Exact” (doar cifrele selectate, fără alte cifre în plus). La comutare între ON și OFF, numerele alese se păstrează automat.',
    };
  }

  // 6. Auto-stop simulation target search & Cutoff / time simulation
  if (/(5\+2|5\+1|4\+2|oprest|opreasca|auto-stop|autostop|cauta tinta)/.test(norm)) {
    return {
      text: ctx.nextTargetDraw
        ? `Când ești în simulare (acum ținta ascunsă este ${ctx.nextTargetDraw.date}), activează opțiunea „Auto-stop pe țintă” deasupra butonului Generează și bifează pragurile dorite (ex. 5+2, 5+1, 5+0, 4+2). Apoi apasă Generează: generatorul rulează continuu fără să blocheze ecranul și se oprește automat la prima potrivire (sau când apeși Oprește), avertizându-te din start dacă regulile curente exclud 5/5.`
        : 'Opțiunea „Auto-stop pe țintă” (5+2, 5+1, 5+0, 4+2) devine activă imediat ce alegi o dată din trecut în bara „Istoric până la”, ca să existe o extragere următoare ascunsă pe care să o testezi.',
    };
  }

  // 6a. Step-by-step Cutoff simulation guide (must precede Jurnal & Cutoff branches)
  if (/(pas-cu-pas|pas cu pas.*simular|simulare pas|navigare rapida|-10|\+10)/.test(norm)) {
    return {
      text: 'Fluxul de simulare pas-cu-pas spre Prezent: 1) Din bara „Istoric” apasă −10 / < (sau alege o dată) ca să ascunzi viitorul; 2) Analizează în Extrageri și Matrice strict trecutul vizibil; 3) În Generator generează variante și verifică în „Live | Țintă | Ambele”; 4) Apasă „Salvează pasul” pentru a nota rezultatul real în Jurnal; 5) Avansează cu > (sau +10) până la Prezent (#1016). În tab-ul Backtest vezi Jurnalul complet și comparația automată cu ~2.85% aleator.',
    };
  }

  // 6b. Simulation Journal live summary
  if (/(jurnal|pasi salvati|salveaza pas|progres simulare|rezultate salvate)/.test(norm)) {
    const journal = ctx.simulationJournal ?? [];
    if (journal.length === 0) {
      return {
        text: 'Jurnalul de simulare este gol momentan. Activează „Simulare” (sau alege o dată din trecut cu −10 / < / lista Istoric), generează variante în Generator, apoi apasă „Salvează pasul” din panoul „Țintă reală”. Vei vedea toate rezultatele adunate și comparate automat cu ~2.85% aleator în tab-ul Backtest.',
      };
    }
    const filterHits = journal.filter((e) => e.filterMatchedTarget).length;
    const totalVars = journal.reduce((s, e) => s + e.variantCount, 0);
    const totalPrizes = journal.reduce((s, e) => s + e.prizesCount, 0);
    const rate = totalVars > 0 ? (totalPrizes / totalVars) * 100 : 0;
    const delta = rate - EUROJACKPOT_RANDOM_BASELINE_PCT;
    const sign = delta >= 0 ? '+' : '−';
    let best: SimulationJournalEntry | null = null;
    for (const e of journal) {
      if (e.bestTier === null) continue;
      if (!best || best.bestTier === null || e.bestTier < best.bestTier) best = e;
    }
    return {
      text: `Ai ${journal.length} pași salvați în Jurnalul de simulare: ${filterHits}/${journal.length} ținte au trecut prin filtru (${((filterHits / journal.length) * 100).toFixed(1)}%), ${totalPrizes}/${totalVars} bilete premiate${totalVars > 0 ? ` (${rate.toFixed(2)}%, ${sign}${Math.abs(delta).toFixed(2)} pp vs ~${EUROJACKPOT_RANDOM_BASELINE_PCT}% aleator)` : ''}. Cel mai bun scor: ${best && best.bestTier !== null ? `Cat. ${best.bestTier} (${best.bestPattern}) la #${best.targetDrawNo} · ${best.targetDate}` : 'niciun premiu încă'}. Găsești lista completă (cu salt direct la fiecare dată) în tab-ul Backtest.`,
      statsLine: `${journal.length} pași · Tipar: ${filterHits}/${journal.length} · Premii: ${totalPrizes}/${totalVars}`,
    };
  }

  // 6c. Backtest & random baseline ~2.85% (must precede broad compara regex)
  if (/(backtest|simulare premii|cat\.|2\.85|2,85|aleator|baseline)/.test(norm)) {
    return {
      text: `Backtest-ul simulează cronologic (walk-forward) ce premii Cat. 1–12 ar fi obținut regulile curente în trecut, folosind la fiecare extragere t doar istoricul t−1 (fără viitor). Lângă rata ta de premiu afișăm reperul aleatoriu Eurojackpot (~${EUROJACKPOT_RANDOM_BASELINE_PCT}%, adică ~1 din 35 bilete). Atenție onestă: pe eșantioane mici (50–100 bilete), variația întâmplătoare poate trece ușor peste sau sub ~${EUROJACKPOT_RANDOM_BASELINE_PCT}% — folosește-l pentru disciplină și comparare corectă, nu ca garanție.`,
      statsLine: `Reper teoretic Cat. 1–12: ~${EUROJACKPOT_RANDOM_BASELINE_PCT}% / bilet aleatoriu.`,
    };
  }

  if (/(cutoff|trecut|pana la|1000|compara|arata|verific|simulare in timp)/.test(norm)) {
    return {
      text: ctx.nextTargetDraw
        ? `Istoricul este oprit acum la ${ctx.cutoffDraw?.date} (${ctx.scopedDraws.length} extrageri). Extragerea următoare (${ctx.nextTargetDraw.date}) este ascunsă pentru Matrice și Generator. Mergi în Matrice sau Generator și apasă „Arată & Compară” ca să vezi câte numere din Top 10 Fierbinți/Absente sau din biletele generate au ieșit real.`
        : 'Bara „Istoric până la” din stânga îți permite să dai timpul înapoi la orice extragere (ex. #1000). Toate calculele din Extrageri, Matrice și Generator se limitează strict la trecutul până la acea dată, apoi butonul „Arată & Compară” dezvăluie extragerea următoare (#1001) ca să verifici rezultatul.',
    };
  }

  // 7. Matrice
  if (/(matrice|fierbint|absent|top 10)/.test(norm)) {
    return {
      text: `În Matrice vezi frecvența și absența fiecărui număr 1–50, fiecărui Euro 1–12 și fiecărei cifre 0–9 strict pe ${scopeLabel}. Acum Top 10 Fierbinți sunt [${stats.top10Hot.join(', ')}], iar Top 10 Absente sunt [${stats.top10Due.join(', ')}]. Poți da clic pe orice număr ca să îl filtrezi în Extrageri sau să îl trimiți în Generator.`,
    };
  }

  // 7b. Valoare absolută (VA 1–9 / reducere teosofică)
  if (/(valoare\s*absolut|\bva\b|teosofic|radacin|digital\s*root)/.test(norm)) {
    return {
      text: `Valoarea absolută (VA 1–9) reduce fiecare număr la o singură cifră prin adunarea repetată a cifrelor (ex. 19 → 1+9=10 → 1, 38 → 3+8=11 → 2). Pe card găsești rândul teal VA cu valorile B1–B5 + E1–E2, spectrul 1–9, Prezente/9, Lipsă și Răd. Σ (poți da click direct pentru filtrare). În Matrice → VA 1–9 vezi liderul, valoarea cea mai absentă, media prezentelor și poți trimite grupurile direct în Extrageri sau Generator.`,
    };
  }

  // 7c. Excludere 25 din 50 / Amprente istorice
  if (/(excluder|25\s*calde|25\s*reci|25\s*intarziat|25\/50|25\s*din\s*50|amprent\s*istoric|amprente)/.test(norm)) {
    return {
      text: `Secțiunea „Amprente” (în Compară și în sub-tab-ul „Amprente” din Optimizatorul Local) caută strict în trecutul anterior extragerii sursă (test orb: Top-5 frecvente, Top-5 tranziții și test χ²). Modul „Excludere 25 din 50” împarte bilele 1–50 în 25 calde / 25 reci / 25 întârziate, separate vizual în Excluse (25) și Păstrate (25) pe 1–25 / 26–50 și Pare (P) / Impare (I); bilele ieșite în Viitor sunt colorate în stilul standard PP / PI / IP / II. Reține: excluderea a jumătate din bile nu schimbă șansa matematică 1 / 139.838.160 per bilet.`,
    };
  }

  // 7d. Marcate, contur alb/galben, Selectează Acum & mobil vertical Ascunde Filtre
  if (/(marcat|contur\s*alb|contur\s*galben|selecteaza\s*acum|ascunde\s*filtr|arata\s*filtr|mobil\s*vertical)/.test(norm)) {
    return {
      text: `Evidențierea este aliniată unitar în stil Compară: contur gros alb / închis = valoare din ultima extragere (Acum), iar contur gros galben + insigna ★ X/5 = număr marcat persistent de tine (prin butonul „Selectează Acum” din Matrice sau bara „Marcate (X)” cu buton Șterge din Extrageri și Compară). Pe mobil vertical (< 768px), aplicația pornește implicit cu bara de Filtre / Selecție ascunsă pentru ecran mai mare (păstrând bara Istoric vizibilă); o poți arăta sau ascunde oricând din butonul dedicat din bara de sus.`,
    };
  }

  // 9. General step-by-step guide (default fallback)
  return {
    text: `Flux recomandat în 4 pași (pe datele ${scopeLabel}): 1) În Matrice identifici numerele fierbinți (${stats.top10Hot.slice(0, 4).join(', ')}), absente (${stats.top10Due.slice(0, 4).join(', ')}), grupurile 1–25 / 26–50 & P/I și VA 1–9; 2) În Extrageri & Compară explorezi tiparele, Amprentele și Excluderea 25/50; 3) În Generator aplici filtre structurale (Culori 3–4/4, 2–3P) cu „Diversitate maximă”; 4) Testezi strategia în Backtest înainte de a genera variantele finale.`,
    recommendedConfig: buildAdvisorStrategies(ctx.scopedDraws, ctx.currentConfig.count)[0]
      .config,
    actionLabel: 'Aplică strategia recomandată în Generator',
  };
}
