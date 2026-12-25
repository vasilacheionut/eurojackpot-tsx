import type { Draw, Generator2Config } from '../types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  DEFAULT_POSITIONAL_FILTERS,
  getDrawMetrics,
  getLine3Transition,
} from './eurojackpotMath';
import {
  countGenerator2HistoricalMatches,
  normalizeGenerator2Config,
} from './generator2Solver';

export type RepeatCategory = 'B' | 'L1' | 'L2' | 'L3' | 'L4' | 'Structură' | 'Euro';

export type RepeatTier = 'very_high' | 'high' | 'moderate' | 'rare';

export interface RepeatMetricItem {
  id: string;
  label: string;
  category: RepeatCategory;
  consecHits: number;
  baseHits: number;
  totalPairs: number;
  pct: number;
  basePct: number;
  diffPct: number;
  tier: RepeatTier;
  currentHit: boolean | null;
}

export interface RepeatStatsSummary {
  totalPairs: number;
  items: RepeatMetricItem[];
  topFrequent: RepeatMetricItem[];
  rareItems: RepeatMetricItem[];
  frequentCount: number;
  rareCount: number;
  currentHitCount: number;
  maxAbsDiffPct: number;
  baselineOffset: number;
}

interface MetricVector {
  main: number[];
  euro: number[];
  l1: number[];
  el1: number[];
  l2: number[];
  l3: number[];
  el2: number;
  el3: number;
  hasEuroPair: boolean;
  digits: number[];
  culori: number;
  p: number;
  low: number;
  counts: { PP: number; PI: number; IP: number; II: number };
  l1Sum: number;
  l2Sum: number;
  l3Sum: number;
  l1Uniq: number;
  l2Uniq: number;
  l3Uniq: number;
  leftGap: number;
  rightGap: number;
  marginBal: number;
  l2Min: number;
  l2Max: number;
  consec: number;
}

function buildVector(draw: Draw): MetricVector {
  const m = getDrawMetrics(draw);
  const sortedMain = [...draw.mainNumbers].sort((a, b) => a - b);
  const gaps = sortedMain.slice(1).map((n, idx) => n - sortedMain[idx]);
  const hasEuroPair =
    draw.euroNumbers[0] !== undefined && draw.euroNumbers[1] !== undefined;
  const el2 = hasEuroPair
    ? Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0])
    : NaN;
  const el3 = hasEuroPair
    ? getLine3Transition(draw.euroNumbers[0], draw.euroNumbers[1])
    : NaN;
  const leftGap = sortedMain.length === 5 ? sortedMain[0] - 1 : NaN;
  const rightGap = sortedMain.length === 5 ? 50 - sortedMain[4] : NaN;

  return {
    main: draw.mainNumbers,
    euro: draw.euroNumbers,
    l1: m.line1,
    el1: m.euroInfo.map((info) => info.digitDiff),
    l2: m.line2,
    l3: m.line3,
    el2,
    el3,
    hasEuroPair,
    digits: m.digitCounts,
    culori: m.culori,
    p: m.p,
    low: m.lowCount,
    counts: { PP: m.pp, PI: m.pi, IP: m.ip, II: m.ii },
    l1Sum: m.line1.reduce((acc, v) => acc + v, 0),
    l2Sum: m.line2.reduce((acc, v) => acc + v, 0),
    l3Sum: m.line3.reduce((acc, v) => acc + v, 0),
    l1Uniq: new Set(m.line1).size,
    l2Uniq: new Set(m.line2).size,
    l3Uniq: new Set(m.line3).size,
    leftGap,
    rightGap,
    marginBal: Math.abs(leftGap - rightGap),
    l2Min: gaps.length > 0 ? Math.min(...gaps) : NaN,
    l2Max: gaps.length > 0 ? Math.max(...gaps) : NaN,
    consec: gaps.filter((g) => g === 1).length,
  };
}

interface MetricDef {
  id: string;
  label: string;
  category: RepeatCategory;
  check: (h: MetricVector, v: MetricVector) => boolean;
}

const METRIC_DEFS: MetricDef[] = [
  {
    id: 'l4_3',
    label: 'L4: ≥3 cifre comune',
    category: 'L4',
    check: (h, v) =>
      h.digits.reduce((acc, c, d) => acc + (c > 0 && v.digits[d] > 0 ? 1 : 0), 0) >= 3,
  },
  {
    id: 'l4_4',
    label: 'L4: ≥4 cifre comune',
    category: 'L4',
    check: (h, v) =>
      h.digits.reduce((acc, c, d) => acc + (c > 0 && v.digits[d] > 0 ? 1 : 0), 0) >= 4,
  },
  {
    id: 'cat_any',
    label: '≥1 categorie PP/PI/IP/II egală',
    category: 'Structură',
    check: (h, v) =>
      (['PP', 'PI', 'IP', 'II'] as const).some(
        (c) => h.counts[c] > 0 && h.counts[c] === v.counts[c]
      ),
  },
  {
    id: 'l2_uniq',
    label: 'L2 Unice (U)',
    category: 'L2',
    check: (h, v) => h.l2Uniq === v.l2Uniq,
  },
  {
    id: 'consec',
    label: 'Lipite (exact)',
    category: 'L2',
    check: (h, v) => h.consec === v.consec,
  },
  {
    id: 'l1_pos',
    label: '≥1 L1 aceeași poziție',
    category: 'L1',
    check: (h, v) => h.l1.some((x, idx) => x === v.l1[idx]),
  },
  {
    id: 'l3_pos',
    label: '≥1 L3 aceeași poziție',
    category: 'L3',
    check: (h, v) => h.l3.some((x, idx) => x === v.l3[idx]),
  },
  {
    id: 'main_any',
    label: '≥1 Principal comun',
    category: 'B',
    check: (h, v) => h.main.some((x) => v.main.includes(x)),
  },
  {
    id: 'culori',
    label: 'Culori exact (X/4)',
    category: 'Structură',
    check: (h, v) => h.culori === v.culori,
  },
  {
    id: 'l3_uniq',
    label: 'L3 Unice (U)',
    category: 'L3',
    check: (h, v) => h.l3Uniq === v.l3Uniq,
  },
  {
    id: 'l1_uniq',
    label: 'L1 Unice (U)',
    category: 'L1',
    check: (h, v) => h.l1Uniq === v.l1Uniq,
  },
  {
    id: 'euro_any',
    label: '≥1 Euro comun',
    category: 'Euro',
    check: (h, v) => h.euro.some((x) => v.euro.includes(x)),
  },
  {
    id: 'el1_pos',
    label: '≥1 L1 Euro aceeași poz.',
    category: 'Euro',
    check: (h, v) => h.el1.some((x, idx) => x === v.el1[idx]),
  },
  {
    id: 'pi',
    label: 'P/I (paritate 5 nr)',
    category: 'Structură',
    check: (h, v) => h.p === v.p,
  },
  {
    id: 'euro_pos',
    label: '≥1 Euro aceeași poz.',
    category: 'Euro',
    check: (h, v) => h.euro.some((x, idx) => x === v.euro[idx]),
  },
  {
    id: 'halves',
    label: 'Jumătăți (1–25 / 26–50)',
    category: 'Structură',
    check: (h, v) => h.low === v.low,
  },
  {
    id: 'l2_min',
    label: 'L2 Min (exact)',
    category: 'L2',
    check: (h, v) => h.l2Min === v.l2Min,
  },
  {
    id: 'l2_pos',
    label: '≥1 L2 aceeași poziție',
    category: 'L2',
    check: (h, v) => h.l2.some((x, idx) => x === v.l2[idx]),
  },
  {
    id: 'main_pos',
    label: '≥1 Principal aceeași poz.',
    category: 'B',
    check: (h, v) => h.main.some((x, idx) => x === v.main[idx]),
  },
  {
    id: 'el2',
    label: 'L2 Euro (exact)',
    category: 'Euro',
    check: (h, v) => h.hasEuroPair && v.hasEuroPair && h.el2 === v.el2,
  },
  {
    id: 'el3',
    label: 'L3 Euro (exact)',
    category: 'Euro',
    check: (h, v) => h.hasEuroPair && v.hasEuroPair && h.el3 === v.el3,
  },
  {
    id: 'l1_sum',
    label: 'L1 Sumă (Σ)',
    category: 'L1',
    check: (h, v) => h.l1Sum === v.l1Sum,
  },
  {
    id: 'left_gap',
    label: 'Spațiu stânga (←)',
    category: 'L2',
    check: (h, v) => h.leftGap === v.leftGap,
  },
  {
    id: 'right_gap',
    label: 'Spațiu dreapta (→)',
    category: 'L2',
    check: (h, v) => h.rightGap === v.rightGap,
  },
  {
    id: 'l3_sum',
    label: 'L3 Sumă (Σ)',
    category: 'L3',
    check: (h, v) => h.l3Sum === v.l3Sum,
  },
  {
    id: 'l2_max',
    label: 'L2 Max (exact)',
    category: 'L2',
    check: (h, v) => h.l2Max === v.l2Max,
  },
  {
    id: 'margin_bal',
    label: 'Echilibru margini (±)',
    category: 'L2',
    check: (h, v) => h.marginBal === v.marginBal,
  },
  {
    id: 'l2_sum',
    label: 'L2 Sumă (anvergură)',
    category: 'L2',
    check: (h, v) => h.l2Sum === v.l2Sum,
  },
];

function classifyTier(pct: number): RepeatTier {
  if (pct >= 50) return 'very_high';
  if (pct >= 40) return 'high';
  if (pct >= 15) return 'moderate';
  return 'rare';
}

export function computeRepeatStats(
  draws: Draw[],
  currentPair?: { istoric: Draw | null; viitor: Draw | null }
): RepeatStatsSummary {
  const totalPairs = Math.max(0, draws.length - 1);
  if (totalPairs === 0) {
    return {
      totalPairs: 0,
      items: [],
      topFrequent: [],
      rareItems: [],
      frequentCount: 0,
      rareCount: 0,
      currentHitCount: 0,
      maxAbsDiffPct: 0,
      baselineOffset: 0,
    };
  }

  const vectors = draws.map(buildVector);
  const baselineOffset =
    draws.length > 200 ? 137 : Math.max(2, Math.floor(draws.length / 3));

  const counts = METRIC_DEFS.map(() => ({ consec: 0, base: 0 }));

  for (let i = 0; i < totalPairs; i++) {
    const v = vectors[i];
    const h = vectors[i + 1];
    const b = vectors[(i + baselineOffset) % vectors.length];
    for (let mIdx = 0; mIdx < METRIC_DEFS.length; mIdx++) {
      const fn = METRIC_DEFS[mIdx].check;
      if (fn(h, v)) counts[mIdx].consec++;
      if (fn(b, v)) counts[mIdx].base++;
    }
  }

  const currentVecI = currentPair?.istoric ? buildVector(currentPair.istoric) : null;
  const currentVecV = currentPair?.viitor ? buildVector(currentPair.viitor) : null;

  const items: RepeatMetricItem[] = METRIC_DEFS.map((def, mIdx) => {
    const consecHits = counts[mIdx].consec;
    const baseHits = counts[mIdx].base;
    const pct = Number(((100 * consecHits) / totalPairs).toFixed(1));
    const basePct = Number(((100 * baseHits) / totalPairs).toFixed(1));
    const diffPct = Number((pct - basePct).toFixed(1));
    const currentHit =
      currentVecI && currentVecV ? def.check(currentVecI, currentVecV) : null;

    return {
      id: def.id,
      label: def.label,
      category: def.category,
      consecHits,
      baseHits,
      totalPairs,
      pct,
      basePct,
      diffPct,
      tier: classifyTier(pct),
      currentHit,
    };
  }).sort((a, b) => b.pct - a.pct || Math.abs(b.diffPct) - Math.abs(a.diffPct));

  const topFrequent = items.filter((item) => item.pct >= 40);
  const rareItems = items.filter((item) => item.pct < 15);
  const currentHitCount = items.filter((item) => item.currentHit === true).length;
  const maxAbsDiffPct = items.reduce(
    (max, item) => Math.max(max, Math.abs(item.diffPct)),
    0
  );

  return {
    totalPairs,
    items,
    topFrequent,
    rareItems,
    frequentCount: topFrequent.length,
    rareCount: rareItems.length,
    currentHitCount,
    maxAbsDiffPct: Number(maxAbsDiffPct.toFixed(1)),
    baselineOffset,
  };
}

export interface BalancedRepeatAnchorResult {
  config: Generator2Config;
  label: string;
  description: string;
  matches: number;
  totalDraws: number;
  matchPct: string;
}

/**
 * Builds a realistic, high-coverage structural preset using the most stable
 * repeating families (Culori, L2 Unice, L1/L3 Unice, Lipite) computed strictly
 * from the visible history — WITHOUT blindly copying rare last-draw coincidences.
 */
export function buildBalancedRepeatAnchorConfig(
  scopedDraws: Draw[],
  currentConfig: Generator2Config
): BalancedRepeatAnchorResult {
  const culoriCounts = new Map<number, number>();
  const l2UniqCounts = new Map<number, number>();
  const l1UniqCounts = new Map<number, number>();
  const l3UniqCounts = new Map<number, number>();

  for (const d of scopedDraws) {
    const m = getDrawMetrics(d);
    culoriCounts.set(m.culori, (culoriCounts.get(m.culori) ?? 0) + 1);
    const l2u = new Set(m.line2).size;
    const l1u = new Set(m.line1).size;
    const l3u = new Set(m.line3).size;
    l2UniqCounts.set(l2u, (l2UniqCounts.get(l2u) ?? 0) + 1);
    l1UniqCounts.set(l1u, (l1UniqCounts.get(l1u) ?? 0) + 1);
    l3UniqCounts.set(l3u, (l3UniqCounts.get(l3u) ?? 0) + 1);
  }

  const pickTopKeys = (map: Map<number, number>, take: number, fallback: number[]) => {
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, take)
      .map(([k]) => k)
      .sort((a, b) => a - b);
    return sorted.length > 0 ? sorted : fallback;
  };

  const topCulori = pickTopKeys(culoriCounts, 2, [3, 4]);
  const topL2Uniq = pickTopKeys(l2UniqCounts, 2, [3, 4]);
  const topL1Uniq = pickTopKeys(l1UniqCounts, 2, [3, 4]);
  const topL3Uniq = pickTopKeys(l3UniqCounts, 2, [3, 4]);

  const config = normalizeGenerator2Config({
    ...currentConfig,
    headerFilters: {
      ...currentConfig.headerFilters,
      culoriCounts: topCulori,
      l2Uniques: topL2Uniq,
      l1Uniques: topL1Uniq,
      l3Uniques: topL3Uniq,
    },
    advancedRules: {
      ...currentConfig.advancedRules,
      consecutivePairs: {
        ...DEFAULT_ADVANCED_RULES.consecutivePairs,
        op: '<=' as const,
        val: '1',
      },
    },
  });

  const matches = countGenerator2HistoricalMatches(config, scopedDraws);
  const totalDraws = scopedDraws.length;
  const matchPct =
    totalDraws > 0 ? ((matches / totalDraws) * 100).toFixed(1) : '0.0';

  const label = `Ancore stabile (${matchPct}%)`;
  const description = `Culori ${topCulori.join('/')} · L2 U${topL2Uniq.join('/')} · L1 U${topL1Uniq.join('/')} · L3 U${topL3Uniq.join('/')} · Lipite ≤1`;

  return {
    config,
    label,
    description,
    matches,
    totalDraws,
    matchPct,
  };
}

export interface RepeatAnchorProfile {
  id: 'ancore_stabile' | 'ancore_stranse' | 'ecou_ultima';
  title: string;
  badge: string;
  tagline: string;
  explanation: string;
  metricLabel: string;
  metricValue: string;
  supportsStaticBacktest: boolean;
  config: Generator2Config;
}

/**
 * Turns consecutive-draw repeat statistics into 3 actionable, honest Generator
 * presets calculated strictly from `scopedDraws` (newest first, zero lookahead).
 */
export function buildRepeatAnchorProfiles(
  scopedDraws: Draw[],
  currentConfig: Generator2Config
): RepeatAnchorProfile[] {
  if (scopedDraws.length === 0) return [];

  const culoriCounts = new Map<number, number>();
  const l2UniqCounts = new Map<number, number>();
  const l1UniqCounts = new Map<number, number>();
  const l3UniqCounts = new Map<number, number>();
  const pCounts = new Map<number, number>();
  const lowCounts = new Map<number, number>();

  for (const d of scopedDraws) {
    const m = getDrawMetrics(d);
    culoriCounts.set(m.culori, (culoriCounts.get(m.culori) ?? 0) + 1);
    const l2u = new Set(m.line2).size;
    const l1u = new Set(m.line1).size;
    const l3u = new Set(m.line3).size;
    l2UniqCounts.set(l2u, (l2UniqCounts.get(l2u) ?? 0) + 1);
    l1UniqCounts.set(l1u, (l1UniqCounts.get(l1u) ?? 0) + 1);
    l3UniqCounts.set(l3u, (l3UniqCounts.get(l3u) ?? 0) + 1);
    pCounts.set(m.p, (pCounts.get(m.p) ?? 0) + 1);
    lowCounts.set(m.lowCount, (lowCounts.get(m.lowCount) ?? 0) + 1);
  }

  const pickTopKeys = (map: Map<number, number>, take: number, fallback: number[]) => {
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, take)
      .map(([k]) => k)
      .sort((a, b) => a - b);
    return sorted.length > 0 ? sorted : fallback;
  };

  const topCulori = pickTopKeys(culoriCounts, 2, [3, 4]);
  const topL2Uniq = pickTopKeys(l2UniqCounts, 2, [3, 4]);
  const topL1Uniq = pickTopKeys(l1UniqCounts, 2, [3, 4]);
  const topL3Uniq = pickTopKeys(l3UniqCounts, 2, [3, 4]);
  const topPI = pickTopKeys(pCounts, 2, [2, 3]);
  const topLow = pickTopKeys(lowCounts, 2, [2, 3]);

  const totalDraws = scopedDraws.length;

  // 1. Ancore stabile (broad structural core)
  const stableRes = buildBalancedRepeatAnchorConfig(scopedDraws, currentConfig);

  // 2. Ancore strânse (core + P/I + Jumătăți + L4 ≥ 5 cifre distincte)
  const tightConfig = normalizeGenerator2Config({
    ...currentConfig,
    excludeLatest: true,
    headerFilters: {
      ...currentConfig.headerFilters,
      culoriCounts: topCulori,
      l2Uniques: topL2Uniq,
      l1Uniques: topL1Uniq,
      l3Uniques: topL3Uniq,
      piEvenCounts: topPI,
      halvesLowCounts: topLow,
    },
    advancedRules: {
      ...currentConfig.advancedRules,
      consecutivePairs: {
        ...DEFAULT_ADVANCED_RULES.consecutivePairs,
        op: '<=' as const,
        val: '1',
      },
      distinctDigits: {
        ...DEFAULT_ADVANCED_RULES.distinctDigits,
        op: '>=' as const,
        val: '5',
      },
    },
  });
  const tightMatches = countGenerator2HistoricalMatches(tightConfig, scopedDraws);
  const tightPct = totalDraws > 0 ? ((tightMatches / totalDraws) * 100).toFixed(1) : '0.0';

  // 3. Ecou ultima extragere (uses exact consecutive-pair stats for ≥1 Main AND ≥1 Euro + Culori + Lipite ≤1)
  const latestDraw = scopedDraws[0];
  const latestMainSorted = [...latestDraw.mainNumbers].sort((a, b) => a - b);
  const latestEuroSorted = [...latestDraw.euroNumbers].sort((a, b) => a - b);
  const totalPairs = Math.max(0, scopedDraws.length - 1);
  let bothEchoHits = 0;
  let fullEchoHits = 0;
  let mainEchoHits = 0;
  let euroEchoHits = 0;
  for (let i = 0; i < totalPairs; i++) {
    // scopedDraws is newest-first: i is next, i+1 is previous
    const next = scopedDraws[i];
    const prev = scopedDraws[i + 1];
    const hasMain = next.mainNumbers.some((n) => prev.mainNumbers.includes(n));
    const hasEuro = next.euroNumbers.some((e) => prev.euroNumbers.includes(e));
    if (hasMain) mainEchoHits++;
    if (hasEuro) euroEchoHits++;
    if (hasMain && hasEuro) {
      bothEchoHits++;
      const nm = getDrawMetrics(next);
      const nextConsec = nm.line2.filter((g) => g === 1).length;
      if (topCulori.includes(nm.culori) && nextConsec <= 1) {
        fullEchoHits++;
      }
    }
  }
  const mainEchoPct = totalPairs > 0 ? ((mainEchoHits / totalPairs) * 100).toFixed(1) : '0.0';
  const euroEchoPct = totalPairs > 0 ? ((euroEchoHits / totalPairs) * 100).toFixed(1) : '0.0';
  const bothEchoPct = totalPairs > 0 ? ((bothEchoHits / totalPairs) * 100).toFixed(1) : '0.0';
  const fullEchoPct = totalPairs > 0 ? ((fullEchoHits / totalPairs) * 100).toFixed(1) : '0.0';

  const echoConfig = normalizeGenerator2Config({
    ...currentConfig,
    excludeLatest: false,
    searchNumber: latestMainSorted.join(', '),
    searchMatchMode: 'any',
    searchEuro: latestEuroSorted.join(', '),
    euroMatchMode: 'any',
    headerFilters: {
      ...currentConfig.headerFilters,
      culoriCounts: topCulori,
    },
    advancedRules: {
      ...currentConfig.advancedRules,
      consecutivePairs: {
        ...DEFAULT_ADVANCED_RULES.consecutivePairs,
        op: '<=' as const,
        val: '1',
      },
    },
  });

  return [
    {
      id: 'ancore_stabile',
      title: 'Ancore stabile (structură)',
      badge: 'Recomandat',
      tagline: stableRes.description,
      explanation:
        'Păstrează familiile cu cea mai mare rată stabilă din analiza repetărilor (Culori, L1–L3 Unice și Lipite ≤1), fără să copieze ultima extragere.',
      metricLabel: 'Istoric',
      metricValue: `${stableRes.matches}/${totalDraws} (${stableRes.matchPct}%)`,
      supportsStaticBacktest: true,
      config: stableRes.config,
    },
    {
      id: 'ancore_stranse',
      title: 'Ancore strânse + echilibru',
      badge: 'Focusat',
      tagline: `${stableRes.description} · ${topPI.join('/')}P · 1–25: ${topLow.join('/')} · L4 ≥5 · Fără ultima`,
      explanation:
        'Restrânge spațiul combinând ancorele stabile cu paritate echilibrată, jumătăți 1–25 / 26–50 și cel puțin 5 cifre distincte pe Linia 4.',
      metricLabel: 'Istoric',
      metricValue: `${tightMatches}/${totalDraws} (${tightPct}%)`,
      supportsStaticBacktest: true,
      config: tightConfig,
    },
    {
      id: 'ecou_ultima',
      title: `Ecou din ultima (#${totalDraws} · ${latestDraw.date.slice(0, 5)})`,
      badge: 'Contextual',
      tagline: `≥1 din [${latestMainSorted.join(', ')}] · ≥1 Euro din [${latestEuroSorted.join(', ')}] · Culori ${topCulori.join('/')} · Lipite ≤1`,
      explanation: `Perechi consecutive: ≥1 principal (${mainEchoPct}%), ≥1 Euro (${euroEchoPct}%), ambele (${bothEchoPct}%). Rata de mai sus include și Culori ${topCulori.join('/')} + Lipite ≤1. Destinat exclusiv extragerii următoare.`,
      metricLabel: 'Toate cond.',
      metricValue: `${fullEchoHits}/${totalPairs} (${fullEchoPct}%)`,
      supportsStaticBacktest: false,
      config: echoConfig,
    },
  ];
}

/**
 * Builds a compact Fix preset from the most frequent real co-occurring
 * repeating positional triple (L1[1], L3[1], L2 Euro) + top Culori + Lipite ≤1.
 * Strictly uses `scopedDraws` (zero future leakage) and falls back cleanly if
 * a small subset has too few matches.
 */
export function buildCompactFixRepeatAnchorConfig(
  scopedDraws: Draw[],
  currentConfig: Generator2Config
): BalancedRepeatAnchorResult {
  const culoriCounts = new Map<number, number>();
  const tripleCounts = new Map<string, number>();
  const pairCounts = new Map<string, number>();

  for (const d of scopedDraws) {
    const m = getDrawMetrics(d);
    const l10 = m.line1[0];
    const l30 = m.line3[0];
    const el2 =
      d.euroNumbers[0] !== undefined && d.euroNumbers[1] !== undefined
        ? Math.abs(d.euroNumbers[1] - d.euroNumbers[0])
        : null;
    culoriCounts.set(m.culori, (culoriCounts.get(m.culori) ?? 0) + 1);
    const pk = `${l10}|${l30}`;
    pairCounts.set(pk, (pairCounts.get(pk) ?? 0) + 1);
    if (el2 !== null) {
      const tk = `${l10}|${l30}|${el2}`;
      tripleCounts.set(tk, (tripleCounts.get(tk) ?? 0) + 1);
    }
  }

  const topCulori = Array.from(culoriCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, 2)
    .map(([k]) => k)
    .sort((a, b) => a - b);
  const culori = topCulori.length > 0 ? topCulori : [3, 4];

  const sortedTriples = Array.from(tripleCounts.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );
  const sortedPairs = Array.from(pairCounts.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );

  const buildCandidate = (
    l10: number | null,
    l30: number | null,
    el2: number | null
  ) => {
    const cfg = normalizeGenerator2Config({
      ...currentConfig,
      headerFilters: {
        ...currentConfig.headerFilters,
        culoriCounts: culori,
      },
      advancedRules: {
        ...currentConfig.advancedRules,
        consecutivePairs: {
          ...DEFAULT_ADVANCED_RULES.consecutivePairs,
          op: '<=' as const,
          val: '1',
        },
      },
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        line1: [l10, null, null, null, null],
        line3: [l30, null, null, null],
        euroLine2: [el2],
      },
    });
    return {
      cfg,
      matches: countGenerator2HistoricalMatches(cfg, scopedDraws),
    };
  };

  let chosen = buildCandidate(null, null, null);
  let descParts: string[] = [];

  for (const [key] of sortedTriples.slice(0, 8)) {
    const [l10, l30, el2] = key.split('|').map(Number);
    const cand = buildCandidate(l10, l30, el2);
    if (cand.matches >= Math.min(3, scopedDraws.length)) {
      chosen = cand;
      descParts = [`L1[1]=${l10}`, `L3[1]=${l30}`, `L2 Euro=${el2}`];
      break;
    }
  }

  if (descParts.length === 0) {
    for (const [key] of sortedPairs.slice(0, 5)) {
      const [l10, l30] = key.split('|').map(Number);
      const cand = buildCandidate(l10, l30, null);
      if (cand.matches > 0) {
        chosen = cand;
        descParts = [`L1[1]=${l10}`, `L3[1]=${l30}`];
        break;
      }
    }
  }

  const totalDraws = scopedDraws.length;
  const matchPct =
    totalDraws > 0 ? ((chosen.matches / totalDraws) * 100).toFixed(1) : '0.0';

  return {
    config: chosen.cfg,
    label: `Fix scurt (${matchPct}%)`,
    description: `${descParts.join(' · ')} · Culori ${culori.join('/')} · Lipite ≤1`,
    matches: chosen.matches,
    totalDraws,
    matchPct,
  };
}
