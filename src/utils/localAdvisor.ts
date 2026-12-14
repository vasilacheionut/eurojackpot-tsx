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

export interface ShortFixCode {
  id: string;
  title: string;
  codeSignature: string;
  explanation: string;
  historicalMatches: number;
  historicalPercent: string;
  config: Generator2Config;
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
      'Combină numerele cu cea mai mare întârziere din Matrice cu toate cele 4 clase cromatice și minim 5 cifre distincte pe Linia 4.',
      dueChromCfg,
      draws
    ),
    makeStrategyEntry(
      'dispersie_l2',
      'Dispersie L2 ≥ 3 + Cifre L4 Fierbinți',
      `Pas L2 ≥ 3 · Cifre L4: ${stats.top3DigitsHot.slice(0, 2).join(', ')}`,
      'Evită aglomerările de numere consecutive (pas minim 3 între bile alăturate) și include cele mai active 2 cifre din Linia 4.',
      dispersionCfg,
      draws
    ),
  ];
}

function getTopKey(freqMap: Map<string, number>, excludeKeys?: Set<string>): [string, number] | null {
  let bestKey: string | null = null;
  let bestCount = -1;
  for (const [k, cnt] of freqMap.entries()) {
    if (excludeKeys?.has(k)) continue;
    if (cnt > bestCount || (cnt === bestCount && bestKey !== null && k < bestKey)) {
      bestKey = k;
      bestCount = cnt;
    }
  }
  return bestKey !== null ? [bestKey, bestCount] : null;
}

function formatPosLabel4(vals: Array<number | null>): string {
  return vals.map((v) => (v === null ? '_' : String(v))).join(' · ');
}

export function buildShortFixCodes(
  draws: Draw[],
  currentCount = 5
): ShortFixCode[] {
  const count = Math.max(1, Math.min(20, currentCount));
  const total = draws.length;

  const b1L30EuroMap = new Map<string, number>();
  const l301EuroMap = new Map<string, number>();
  const b1L31EuroMap = new Map<string, number>();
  const recentL301EuroMap = new Map<string, number>();
  const l30Freq = new Map<number, number>();
  const euroDiffFreq = new Map<number, number>();
  const b1Freq = new Map<number, number>();

  draws.forEach((draw, idx) => {
    const m = getDrawMetrics(draw);
    const b1 = draw.mainNumbers[0];
    const euroDiff = Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0]);
    const l30 = m.line3[0];
    const l31 = m.line3[1];

    b1Freq.set(b1, (b1Freq.get(b1) ?? 0) + 1);
    l30Freq.set(l30, (l30Freq.get(l30) ?? 0) + 1);
    euroDiffFreq.set(euroDiff, (euroDiffFreq.get(euroDiff) ?? 0) + 1);

    const k1 = `${b1}|${l30}|${euroDiff}`;
    b1L30EuroMap.set(k1, (b1L30EuroMap.get(k1) ?? 0) + 1);

    const k2 = `${l30}|${l31}|${euroDiff}`;
    l301EuroMap.set(k2, (l301EuroMap.get(k2) ?? 0) + 1);

    const k3 = `${b1}|${l31}|${euroDiff}`;
    b1L31EuroMap.set(k3, (b1L31EuroMap.get(k3) ?? 0) + 1);

    if (idx < 60) {
      recentL301EuroMap.set(k2, (recentL301EuroMap.get(k2) ?? 0) + 1);
    }
  });

  const makeEntry = (
    id: string,
    title: string,
    codeSignature: string,
    explanation: string,
    config: Generator2Config
  ): ShortFixCode => {
    const matches = countGenerator2HistoricalMatches(config, draws);
    const pct = total > 0 ? ((matches / total) * 100).toFixed(1) : '0.0';
    return {
      id,
      title,
      codeSignature,
      explanation,
      historicalMatches: matches,
      historicalPercent: pct,
      config,
    };
  };

  // Fallback if no draws loaded
  if (total === 0) {
    const fallbackCfg = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [1, null, null, null, null],
        line3: [1, null, null, null],
        euroLine2: [1],
      },
    });
    return [
      makeEntry(
        'fix_fallback',
        'Cod Fix Scurt Clasic',
        'B1: 1 · L3: 1 · _ · _ · _ · L2 Euro: 1',
        'Ancoră compactă pe Bila 1, prima tranziție L3 și pasul Euro.',
        fallbackCfg
      ),
    ];
  }

  const out: ShortFixCode[] = [];

  // 1. Most frequent real triple: (Bila 1, L3[0], L2 Euro) + Culori 3-4/4 or 2-3P
  const topB1L30Euro = getTopKey(b1L30EuroMap);
  if (topB1L30Euro) {
    const [b1, l30, ed] = topB1L30Euro[0].split('|').map(Number);
    const cfg1 = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [b1, null, null, null, null],
        line3: [l30, null, null, null],
        euroLine2: [ed],
      },
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        culoriCounts: [3, 4],
      },
    });
    if (!generateCombinationsV2({ ...cfg1, count: 1 }, draws).impossible) {
      out.push(
        makeEntry(
          'fix_b1_l30_euro',
          'Ancoră B1 + L3[1] + L2 Euro',
          `B1: ${b1} · L3: ${formatPosLabel4([l30, null, null, null])} · L2 Euro: ${ed} · Culori 3–4`,
          `Cea mai frecventă ancoră reală (Bila 1=${b1}, prima tranziție L3=${l30}, distanță Euro=${ed}) din istoricul curent, comprimând căutarea păstrând tipar istoric real.`,
          cfg1
        )
      );
    }
  }

  // 2. Most frequent real L3 pair + L2 Euro: (L3[0], L3[1], L2 Euro) + 2-3 Pare
  const topL301Euro = getTopKey(l301EuroMap);
  const usedL3Pairs = new Set<string>();
  if (topL301Euro) {
    usedL3Pairs.add(topL301Euro[0]);
    const [l30, l31, ed] = topL301Euro[0].split('|').map(Number);
    const cfg2 = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        line3: [l30, l31, null, null],
        euroLine2: [ed],
      },
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2, 3],
      },
    });
    if (!generateCombinationsV2({ ...cfg2, count: 1 }, draws).impossible) {
      out.push(
        makeEntry(
          'fix_l3_pair_euro',
          'Pereche L3 Dominantă + L2 Euro',
          `L3: ${formatPosLabel4([l30, l31, null, null])} · L2 Euro: ${ed} · 2–3P`,
          `Fixează doar primele două tranziții portocalii (${l30}, ${l31}) și pasul Euro (${ed}) care au ieșit cel mai des împreună, lăsând restul numerelor libere.`,
          cfg2
        )
      );
    }
  }

  // 3. Most frequent real (Bila 1, L3[1], L2 Euro) + 2-3P & Culori 3-4
  const topB1L31Euro = getTopKey(b1L31EuroMap);
  if (topB1L31Euro) {
    const [b1, l31, ed] = topB1L31Euro[0].split('|').map(Number);
    const cfg3 = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [b1, null, null, null, null],
        line3: [null, l31, null, null],
        euroLine2: [ed],
      },
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2, 3],
        culoriCounts: [3, 4],
      },
    });
    if (!generateCombinationsV2({ ...cfg3, count: 1 }, draws).impossible) {
      out.push(
        makeEntry(
          'fix_b1_l31_balanced',
          'Ancoră B1 + L3[2] + Echilibru',
          `B1: ${b1} · L3: ${formatPosLabel4([null, l31, null, null])} · L2 Euro: ${ed} · 2–3P`,
          `Combină cea mai activă legătură B1=${b1} + L3 poziția 2=${l31} cu echilibru 2–3 Pare și 3–4 Culori.`,
          cfg3
        )
      );
    }
  }

  // 4. Recent 60 draws hot short Fix code (distinct from #2)
  const topRecent = getTopKey(recentL301EuroMap, usedL3Pairs) ?? getTopKey(recentL301EuroMap);
  if (topRecent) {
    const [l30, l31, ed] = topRecent[0].split('|').map(Number);
    const cfg4 = normalizeGenerator2Config({
      ...DEFAULT_GENERATOR2_CONFIG,
      count,
      diverseSpread: true,
      excludeLatest: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        line3: [l30, l31, null, null],
        euroLine2: [ed],
      },
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        culoriCounts: [3, 4],
      },
    });
    if (!generateCombinationsV2({ ...cfg4, count: 1 }, draws).impossible) {
      out.push(
        makeEntry(
          'fix_recent_trend',
          'Cod Fix Scurt Recent (Ultimele 60 ext.)',
          `L3: ${formatPosLabel4([l30, l31, null, null])} · L2 Euro: ${ed} · Fără ultima`,
          `Extrage cea mai activă pereche L3 + Euro L2 din ultimele ${Math.min(60, total)} extrageri, cu excluderea ultimei trageri și Culori 3–4/4.`,
          cfg4
        )
      );
    }
  }

  return out;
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
    details.push(
      'Nicio extragere istorică nu a îndeplinit simultan toate aceste filtre (0 potriviri). Dacă rezultatele sunt prea restrânse, relaxează o regulă de pe L1–L4 sau poziții.'
    );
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
    status: matches === 0 ? 'warning' : 'ok',
    headline:
      matches === 0
        ? 'Reguli foarte restrictive (0 potriviri în istoric).'
        : `Configurație validă (${matches}/${draws.length} extrageri · ${pct}%).`,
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

  // 0. Check Short Fix Code intent before general strategy intent
  const wantsFixCode =
    /(cod\s*fix|coduri\s*fix|fix\s*scurt|l3\s*fix|ancora\s*fix|b1\s*\+\s*l3|tipar\s*fix)/.test(
      norm
    );
  if (wantsFixCode) {
    const count = parseRequestedCount(norm, ctx.currentConfig.count);
    const fixCodes = buildShortFixCodes(ctx.scopedDraws, count);
    const chosenFix = fixCodes[0];
    return {
      text: `Am calculat codul Fix scurt „${chosenFix.title}” (${chosenFix.codeSignature}) strict din istoricul ${scopeLabel}: apare real de ${chosenFix.historicalMatches}/${ctx.scopedDraws.length} ori (${chosenFix.historicalPercent}%), comprimând căutarea fără a bloca șansa cu 0% istoric.`,
      recommendedConfig: chosenFix.config,
      actionLabel: `Aplică cod Fix (${count} var.)`,
      statsLine: `Alternative disponibile în tab-ul „Coduri Fix”: ${fixCodes.length} coduri verificate`,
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
      text: 'Linia 3 (bilele portocalii) măsoară diferența dintre ultima cifră a unui număr și prima cifră REALĂ a numărului următor, FĂRĂ 0 în față la 1–9 (ex: între 1 și 4 este |1 − 4| = 3). Scrierea cu 0 în față (01–09) rămâne activă doar pentru culorile PP/PI/IP/II și pentru Linia 1 (bilele violet).',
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
        ? `Când ești în simulare (acum ținta ascunsă este ${ctx.nextTargetDraw.date}), activează opțiunea „Auto-stop pe țintă” deasupra butonului Generează și bifează pragurile dorite (ex: 5+2, 5+1, 5+0, 4+2). Apoi apasă Generează: generatorul rulează continuu fără să blocheze ecranul și se oprește automat la prima potrivire (sau când apeși Oprește), avertizându-te din start dacă regulile curente exclud 5/5.`
        : 'Opțiunea „Auto-stop pe țintă” (5+2, 5+1, 5+0, 4+2) devine activă imediat ce alegi o dată din trecut în bara „Istoric până la”, ca să existe o extragere următoare ascunsă pe care să o testezi.',
    };
  }

  if (/(cutoff|trecut|pana la|1000|compara|arata|verific|simulare in timp)/.test(norm)) {
    return {
      text: ctx.nextTargetDraw
        ? `Istoricul este oprit acum la ${ctx.cutoffDraw?.date} (${ctx.scopedDraws.length} extrageri). Extragerea următoare (${ctx.nextTargetDraw.date}) este ascunsă pentru Matrice și Generator. Mergi în Matrice sau Generator și apasă „Arată & Compară” ca să vezi câte numere din Top 10 Fierbinți/Absente sau din biletele generate au ieșit real.`
        : 'Bara „Istoric până la” din stânga îți permite să dai timpul înapoi la orice extragere (ex: #1000). Toate calculele din Extrageri, Matrice și Generator se limitează strict la trecutul până la acea dată, apoi butonul „Arată & Compară” dezvăluie extragerea următoare (#1001) ca să verifici rezultatul.',
    };
  }

  // 7. Matrice
  if (/(matrice|fierbint|absent|top 10)/.test(norm)) {
    return {
      text: `În Matrice vezi frecvența și absența fiecărui număr 1–50, Euro 1–12 și cifră 0–9 strict pe ${scopeLabel}. Acum Top 10 Fierbinți sunt [${stats.top10Hot.join(', ')}], iar Top 10 Absente sunt [${stats.top10Due.join(', ')}]. Poți da click pe orice număr să îl filtrezi în Extrageri sau să îl trimiți în Generator.`,
    };
  }

  // 8. Backtest
  if (/(backtest|simulare premii|cat)/.test(norm)) {
    return {
      text: 'Backtest-ul simulează cronologic (walk-forward) ce premii Cat. 1–12 ar fi obținut regulile curente din Generator în trecut. La fiecare extragere t folosește doar istoricul t−1 (fără trișare cu viitorul). Folosește-l ca să compari filtrele între ele, nu ca să joci biletele vechi simulate.',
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
