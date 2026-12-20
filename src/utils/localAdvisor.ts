import type {
  Draw,
  Generator2Config,
  TabId,
} from '../types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEFAULT_POSITIONAL_FILTERS,
  getDrawMetrics,
  getSingularDigitCounts,
  hasActivePositionalFilters,
} from './eurojackpotMath';
import {
  countGenerator2HistoricalMatches,
  DEFAULT_GENERATOR2_CONFIG,
  generateCombinationsV2,
  getGenerator2ActiveChips,
  normalizeGenerator2Config,
  runHistoricalBacktestV2,
} from './generator2Solver';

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
    for (const step of m.line2) {
      sumL2 += step;
      countL2++;
    }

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
  }
): AdvisorReply {
  const norm = normalizeRomanianText(promptText);
  const stats = analyzeScopedHistory(ctx.scopedDraws);
  const scopeLabel = ctx.cutoffDraw
    ? `până la ${ctx.cutoffDraw.date} (${ctx.scopedDraws.length} extrageri)`
    : `${ctx.scopedDraws.length} extrageri`;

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

  // 4. L3 / L1 / L2 / L4 / PP PI IP II rules
  if (/(l3|linia 3|tranzit|cifre marginale|01|04)/.test(norm)) {
    return {
      text: 'Linia 3 (bilele portocalii) măsoară diferența dintre ultima cifră a unui număr și prima cifră REALĂ a numărului următor, FĂRĂ 0 în față la 1–9 (ex. între 1 și 4 este |1 − 4| = 3). Scrierea cu 0 în față (01–09) rămâne activă doar pentru culorile PP/PI/IP/II și pentru Linia 1 (bilele violet).',
    };
  }

  if (/(l1|l2|l4|culori|paritate|pp|pi|ip|ii|linia 1|linia 2|linia 4)/.test(norm)) {
    return {
      text: `Fiecare extragere are 4 straturi sub bile: Rândul 1 = culorile 2D (PP bleumarin, PI verde, IP violet, II roșu, cu 01–09); Linia 1 (violet) = |c1 − c2|; Linia 2 (albastru) = pasul |nᵢ₊₁ − nᵢ|; Linia 3 (portocaliu) = tranziția marginală fără 0 la 1–9; Linia 4 (verde) = frecvența cifrelor 0–9 pe cele 5 bile principale (media istorică este ${stats.avgDistinctDigits} cifre distincte).`,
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

  // 8. Backtest
  if (/(backtest|simulare premii|cat)/.test(norm)) {
    return {
      text: 'Backtest-ul simulează cronologic (walk-forward) ce premii Cat. 1–12 ar fi obținut regulile curente din Generator în trecut. La fiecare extragere t folosește doar istoricul t−1 (fără acces la extragerile viitoare). Folosește-l ca să compari filtrele între ele, nu ca să joci biletele vechi simulate.',
    };
  }

  // 9. General step-by-step guide (default fallback)
  return {
    text: `Flux recomandat în 4 pași (pe datele ${scopeLabel}): 1) În Matrice identifici numerele fierbinți (${stats.top10Hot.slice(0, 4).join(', ')}) și absente (${stats.top10Due.slice(0, 4).join(', ')}); 2) În Extrageri explorezi tiparele istorice; 3) În Generator aplici filtre structurale (Culori 3–4/4, 2–3P) cu „Diversitate maximă”; 4) Testezi strategia în Backtest înainte de a genera variantele finale.`,
    recommendedConfig: buildAdvisorStrategies(ctx.scopedDraws, ctx.currentConfig.count)[0]
      .config,
    actionLabel: 'Aplică strategia recomandată în Generator',
  };
}
