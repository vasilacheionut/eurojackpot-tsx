import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  BacktestHit,
  BacktestResult,
  BacktestTier,
  BacktestTierCount,
  DigitRepeatRule,
  Draw,
  DrawMetrics,
  EuroSearchMatchMode,
  FilterOperator,
  FilterRule,
  FilterScope,
  GeneratorConfig,
  HeaderQuickFilters,
  NumberAnalysis,
  ParityCategory,
  SearchMatchMode,
} from '../types/eurojackpot';
export type { EuroSearchMatchMode, HeaderQuickFilters, SearchMatchMode };

export const PARITY_META: Record<
  ParityCategory,
  {
    code: ParityCategory;
    label: string;
    colorName: string;
    description: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    dotBgClass: string;
  }
> = {
  PP: {
    code: 'PP',
    label: 'Par · Par',
    colorName: 'Bleumarin',
    description: 'Ambele cifre pare (ex: 02, 20, 28, 46)',
    bgClass: 'bg-blue-600 text-white',
    textClass: 'text-blue-600 dark:text-blue-400',
    borderClass: 'border-blue-500/30',
    dotBgClass: 'bg-blue-600',
  },
  PI: {
    code: 'PI',
    label: 'Par · Impar',
    colorName: 'Verde',
    description: 'Prima cifră pară, a doua impară (ex: 01, 25, 47)',
    bgClass: 'bg-emerald-600 text-white',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    borderClass: 'border-emerald-500/30',
    dotBgClass: 'bg-emerald-600',
  },
  IP: {
    code: 'IP',
    label: 'Impar · Par',
    colorName: 'Violet',
    description: 'Prima cifră impară, a doua pară (ex: 12, 34, 50)',
    bgClass: 'bg-purple-600 text-white',
    textClass: 'text-purple-600 dark:text-purple-400',
    borderClass: 'border-purple-500/30',
    dotBgClass: 'bg-purple-600',
  },
  II: {
    code: 'II',
    label: 'Impar · Impar',
    colorName: 'Roșu',
    description: 'Ambele cifre impare (ex: 11, 19, 37)',
    bgClass: 'bg-red-600 text-white',
    textClass: 'text-red-600 dark:text-red-400',
    borderClass: 'border-red-500/30',
    dotBgClass: 'bg-red-600',
  },
};

export const DEFAULT_ADVANCED_RULES: AdvancedFilterRules = {
  culori: { op: '>=', val: '' },
  p: { op: '>=', val: '' },
  i: { op: '>=', val: '' },
  low: { op: '>=', val: '' },
  high: { op: '>=', val: '' },
  euroP: { op: '>=', val: '' },
  pp: { op: '>=', val: '' },
  pi: { op: '>=', val: '' },
  ip: { op: '>=', val: '' },
  ii: { op: '>=', val: '' },
  bila1: { op: '>=', val: '' },
  bila2: { op: '>=', val: '' },
  bila3: { op: '>=', val: '' },
  bila4: { op: '>=', val: '' },
  bila5: { op: '>=', val: '' },
  euro1: { op: '>=', val: '' },
  euro2: { op: '>=', val: '' },
  l1: { op: '>=', val: '', scope: 'any' },
  l2: { op: '>=', val: '', scope: 'any' },
  l3: { op: '>=', val: '', scope: 'any' },
  distinctDigits: { op: '>=', val: '' },
  containsDigit: { op: '=', val: '' },
  digit0: { op: '>=', val: '' },
  digit1: { op: '>=', val: '' },
  digit2: { op: '>=', val: '' },
  digit3: { op: '>=', val: '' },
  digit4: { op: '>=', val: '' },
  digit5: { op: '>=', val: '' },
  digit6: { op: '>=', val: '' },
  digit7: { op: '>=', val: '' },
  digit8: { op: '>=', val: '' },
  digit9: { op: '>=', val: '' },
};

export const DEFAULT_GENERATOR_CONFIG: GeneratorConfig = {
  count: 5,
  piRule: 'any',
  halfRule: 'any',
  colorsRule: 'any',
  euroRule: 'any',
  minPP: 0,
  minPI: 0,
  minIP: 0,
  minII: 0,
  l1Min: 0,
  l1Max: 9,
  l2Min: 1,
  l2Max: 49,
  l3Min: 0,
  l3Max: 9,
  minDistinctDigits: 0,
  maxDistinctDigits: 10,
  excludedDigits: [],
  requiredDigits: [],
  digitRules: {},
  excludeLatest: false,
  diverseSpread: true,
  poolText: '',
  euroPoolText: '',
};

export const DEMO_DRAW: Draw = {
  year: 2025,
  date: '12.12.2025',
  mainNumbers: [2, 25, 27, 37, 50],
  euroNumbers: [2, 11],
};

function computeNumberAnalysis(num: number): NumberAnalysis {
  const c1 = Math.floor(num / 10);
  const c2 = num % 10;
  const p1 = c1 % 2 === 0 ? 'P' : 'I';
  const p2 = c2 % 2 === 0 ? 'P' : 'I';
  return {
    c1,
    c2,
    category: `${p1}${p2}` as ParityCategory,
    digitDiff: Math.abs(c1 - c2),
  };
}

const NUMBER_ANALYSIS_LUT: NumberAnalysis[] = Array.from(
  { length: 51 },
  (_, n) => computeNumberAnalysis(n)
);

export function analyzeNumber(num: number): NumberAnalysis {
  if (Number.isInteger(num) && num >= 0 && num <= 50) {
    return NUMBER_ANALYSIS_LUT[num];
  }
  return computeNumberAnalysis(num);
}

export function getSingularDigitCounts(mainNumbers: number[]): {
  digitCounts: number[];
  distinctDigits: number;
  totalDigits: number;
} {
  const digitCounts = Array<number>(10).fill(0);
  let totalDigits = 0;
  for (const num of mainNumbers) {
    if (num < 10) {
      digitCounts[num]++;
      totalDigits++;
    } else {
      const d1 = Math.floor(num / 10);
      const d2 = num % 10;
      digitCounts[d1]++;
      digitCounts[d2]++;
      totalDigits += 2;
    }
  }
  let distinctDigits = 0;
  for (let d = 0; d < 10; d++) {
    if (digitCounts[d] > 0) distinctDigits++;
  }
  return { digitCounts, distinctDigits, totalDigits };
}

interface CachedDrawMetrics {
  mainRef: number[];
  euroRef: number[];
  metrics: DrawMetrics;
}

const DRAW_METRICS_CACHE = new WeakMap<Draw, CachedDrawMetrics>();

export function getDrawMetrics(draw: Draw): DrawMetrics {
  const cached = DRAW_METRICS_CACHE.get(draw);
  if (
    cached &&
    cached.mainRef === draw.mainNumbers &&
    cached.euroRef === draw.euroNumbers
  ) {
    return cached.metrics;
  }

  const main = draw.mainNumbers;
  const euro = draw.euroNumbers;
  const mainInfo = main.map(analyzeNumber);
  const euroInfo = euro.map(analyzeNumber);

  const counts: Record<ParityCategory, number> = { PP: 0, PI: 0, IP: 0, II: 0 };
  for (const info of mainInfo) {
    counts[info.category]++;
  }

  const culori = Object.values(counts).filter((c) => c > 0).length;
  const p = main.filter((n) => n % 2 === 0).length;
  const i = main.length - p;
  const lowCount = main.filter((n) => n <= 25).length;
  const highCount = main.length - lowCount;

  const line1 = mainInfo.map((info) => info.digitDiff);
  const line2: number[] = [];
  const line3: number[] = [];

  for (let idx = 0; idx < 4; idx++) {
    line2.push(Math.abs(main[idx + 1] - main[idx]));
    line3.push(Math.abs(mainInfo[idx].c2 - mainInfo[idx + 1].c1));
  }

  const { digitCounts, distinctDigits, totalDigits } = getSingularDigitCounts(main);

  const metrics: DrawMetrics = {
    culori,
    p,
    i,
    pp: counts.PP,
    pi: counts.PI,
    ip: counts.IP,
    ii: counts.II,
    lowCount,
    highCount,
    line1,
    line2,
    line3,
    digitCounts,
    distinctDigits,
    totalDigits,
    mainInfo,
    euroInfo,
  };

  DRAW_METRICS_CACHE.set(draw, {
    mainRef: main,
    euroRef: euro,
    metrics,
  });

  return metrics;
}

function compareOp(actual: number, op: FilterOperator, target: number): boolean {
  if (op === '=') return actual === target;
  return op === '<=' ? actual <= target : actual >= target;
}

export function parseContainsDigits(raw: string): number[] {
  if (!raw.trim()) return [];
  const parts = raw.split(/[\s,;]+/);
  const seen = new Set<number>();
  for (const part of parts) {
    if (!/^\d+$/.test(part)) continue;
    const n = Number(part);
    if (n >= 0 && n <= 9) seen.add(n);
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function getActiveRuleEntries(
  rules: AdvancedFilterRules
): Array<
  [
    AdvancedFilterRuleKey,
    { op: FilterOperator; num: number; scope: FilterScope }
  ]
> {
  const active: Array<
    [
      AdvancedFilterRuleKey,
      { op: FilterOperator; num: number; scope: FilterScope }
    ]
  > = [];
  (Object.keys(DEFAULT_ADVANCED_RULES) as AdvancedFilterRuleKey[]).forEach((key) => {
    const rule = rules[key];
    const raw = rule?.val?.trim();
    if (!raw) return;

    if (key === 'containsDigit') {
      const digits = parseContainsDigits(raw);
      if (digits.length > 0) {
        active.push([key, { op: '=', num: digits[0], scope: 'any' }]);
      }
      return;
    }

    const num = Number(raw);
    if (!Number.isNaN(num)) {
      const op: FilterOperator =
        rule.op === '=' || rule.op === '<=' || rule.op === '>='
          ? rule.op
          : '>=';
      const scope: FilterScope = rule.scope === 'all' ? 'all' : 'any';
      active.push([key, { op, num, scope }]);
    }
  });
  return active;
}

const RULE_LABELS: Record<AdvancedFilterRuleKey, string> = {
  culori: 'Culori',
  p: 'P',
  i: 'I',
  low: '1–25',
  high: '26–50',
  euroP: 'Euro P',
  pp: 'PP',
  pi: 'PI',
  ip: 'IP',
  ii: 'II',
  bila1: 'Bila 1',
  bila2: 'Bila 2',
  bila3: 'Bila 3',
  bila4: 'Bila 4',
  bila5: 'Bila 5',
  euro1: 'Euro 1',
  euro2: 'Euro 2',
  l1: 'L1',
  l2: 'L2',
  l3: 'L3',
  distinctDigits: 'Cifre 0–9',
  containsDigit: 'Conține cifra',
  digit0: 'Cifra 0',
  digit1: 'Cifra 1',
  digit2: 'Cifra 2',
  digit3: 'Cifra 3',
  digit4: 'Cifra 4',
  digit5: 'Cifra 5',
  digit6: 'Cifra 6',
  digit7: 'Cifra 7',
  digit8: 'Cifra 8',
  digit9: 'Cifra 9',
};

export function formatAdvancedRuleLabel(
  key: AdvancedFilterRuleKey,
  rule: FilterRule
): string {
  const base = RULE_LABELS[key];
  if (key === 'containsDigit') {
    const digits = parseContainsDigits(rule.val);
    return `${base}: ${digits.join(', ')}`;
  }
  const isLine = key === 'l1' || key === 'l2' || key === 'l3';
  const scopeTag = isLine ? (rule.scope === 'all' ? ' (Toate)' : ' (≥1)') : '';
  return `${base}${scopeTag} ${rule.op} ${rule.val.trim()}`;
}

export function matchesAdvancedRules(draw: Draw, rules: AdvancedFilterRules): boolean {
  const entries = getActiveRuleEntries(rules);
  if (entries.length === 0) return true;

  const m = getDrawMetrics(draw);
  for (const [key, { op, num, scope }] of entries) {
    if (key === 'l1') {
      const pass =
        scope === 'all'
          ? m.line1.every((v) => compareOp(v, op, num))
          : m.line1.some((v) => compareOp(v, op, num));
      if (!pass) return false;
    } else if (key === 'l2') {
      const pass =
        scope === 'all'
          ? m.line2.every((v) => compareOp(v, op, num))
          : m.line2.some((v) => compareOp(v, op, num));
      if (!pass) return false;
    } else if (key === 'l3') {
      const pass =
        scope === 'all'
          ? m.line3.every((v) => compareOp(v, op, num))
          : m.line3.some((v) => compareOp(v, op, num));
      if (!pass) return false;
    } else if (key === 'low') {
      if (!compareOp(m.lowCount, op, num)) return false;
    } else if (key === 'high') {
      if (!compareOp(m.highCount, op, num)) return false;
    } else if (key === 'euroP') {
      const euroEvens = draw.euroNumbers.filter((n) => n % 2 === 0).length;
      if (!compareOp(euroEvens, op, num)) return false;
    } else if (key === 'bila1') {
      if (!compareOp(draw.mainNumbers[0], op, num)) return false;
    } else if (key === 'bila2') {
      if (!compareOp(draw.mainNumbers[1], op, num)) return false;
    } else if (key === 'bila3') {
      if (!compareOp(draw.mainNumbers[2], op, num)) return false;
    } else if (key === 'bila4') {
      if (!compareOp(draw.mainNumbers[3], op, num)) return false;
    } else if (key === 'bila5') {
      if (!compareOp(draw.mainNumbers[4], op, num)) return false;
    } else if (key === 'euro1') {
      if (!compareOp(draw.euroNumbers[0], op, num)) return false;
    } else if (key === 'euro2') {
      if (!compareOp(draw.euroNumbers[1], op, num)) return false;
    } else if (key === 'distinctDigits') {
      if (!compareOp(m.distinctDigits, op, num)) return false;
    } else if (key === 'containsDigit') {
      const digits = parseContainsDigits(rules.containsDigit?.val ?? '');
      if (digits.length === 0 || !digits.every((d) => m.digitCounts[d] > 0)) {
        return false;
      }
    } else if (key.startsWith('digit') && key.length === 6) {
      const d = Number(key.slice(5));
      if (!compareOp(m.digitCounts[d] ?? 0, op, num)) return false;
    } else {
      const metricKey = key as 'culori' | 'p' | 'i' | 'pp' | 'pi' | 'ip' | 'ii';
      if (!compareOp(m[metricKey], op, num)) return false;
    }
  }
  return true;
}

export function parsePoolNumbers(rawText: string): number[] {
  if (!rawText.trim()) return [];
  const parts = rawText.split(/[\s,;.\-/]+/);
  const seen = new Set<number>();
  for (const p of parts) {
    const n = parseInt(p, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 50) {
      seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function parseEuroNumbers(rawText: string): number[] {
  if (!rawText.trim()) return [];
  const parts = rawText.split(/[\s,;.\-/]+/);
  const seen = new Set<number>();
  for (const p of parts) {
    const n = parseInt(p, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 12) {
      seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function parseDigitDiffs(rawText: string): number[] {
  if (!rawText.trim()) return [];
  const parts = rawText.split(/[\s,;.\-/]+/);
  const seen = new Set<number>();
  for (const p of parts) {
    if (!/^\d+$/.test(p)) continue;
    const n = parseInt(p, 10);
    if (!Number.isNaN(n) && n >= 0 && n <= 9) {
      seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function parseLine2MainDiffs(rawText: string): number[] {
  if (!rawText.trim()) return [];
  const parts = rawText.split(/[\s,;.\-/]+/);
  const seen = new Set<number>();
  for (const p of parts) {
    if (!/^\d+$/.test(p)) continue;
    const n = parseInt(p, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 49) {
      seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function parseLine2EuroDiffs(rawText: string): number[] {
  if (!rawText.trim()) return [];
  const parts = rawText.split(/[\s,;.\-/]+/);
  const seen = new Set<number>();
  for (const p of parts) {
    if (!/^\d+$/.test(p)) continue;
    const n = parseInt(p, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 11) {
      seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function normalizeSearchMatchMode(raw: unknown): SearchMatchMode {
  if (
    typeof raw === 'string' &&
    ['all', 'min5', 'min4', 'min3', 'min2', 'any'].includes(raw)
  ) {
    return raw as SearchMatchMode;
  }
  return 'all';
}

export function normalizeEuroSearchMatchMode(raw: unknown): EuroSearchMatchMode {
  if (typeof raw === 'string' && ['all', 'min2', 'any'].includes(raw)) {
    return raw as EuroSearchMatchMode;
  }
  return 'all';
}

export function adjustMainModeForCount(
  count: number,
  prevMode: SearchMatchMode
): SearchMatchMode {
  if (count > 5 && prevMode === 'all') return 'min2';
  if (count === 5 && prevMode === 'all') return 'min5';
  if (
    (count < 5 && prevMode === 'min5') ||
    (count <= 4 && prevMode === 'min4') ||
    (count <= 3 && prevMode === 'min3') ||
    (count <= 2 && prevMode === 'min2')
  ) {
    return 'all';
  }
  return prevMode;
}

export function adjustLine2MainModeForCount(
  count: number,
  prevMode: SearchMatchMode
): SearchMatchMode {
  if (count > 4 && prevMode === 'all') return 'min2';
  if (count === 4 && prevMode === 'all') return 'min4';
  if (
    (count < 4 && (prevMode === 'min4' || prevMode === 'min5')) ||
    (count <= 3 && prevMode === 'min3') ||
    (count <= 2 && prevMode === 'min2')
  ) {
    return 'all';
  }
  return prevMode;
}

export function adjustLine4ModeForCount(
  count: number,
  prevMode: SearchMatchMode
): SearchMatchMode {
  if (count === 5 && prevMode === 'min5') return 'all';
  if (
    (count < 5 && prevMode === 'min5') ||
    (count <= 4 && prevMode === 'min4') ||
    (count <= 3 && prevMode === 'min3') ||
    (count <= 2 && prevMode === 'min2')
  ) {
    return 'all';
  }
  return prevMode;
}

export function adjustEuroModeForCount(
  count: number,
  prevMode: EuroSearchMatchMode
): EuroSearchMatchMode {
  if (count > 2 && prevMode === 'all') return 'min2';
  if (count <= 2 && prevMode === 'min2') return 'all';
  return prevMode;
}

export function matchesSearchNumbers(
  draw: Draw,
  searchNums: number[],
  mode: SearchMatchMode = 'all'
): boolean {
  if (searchNums.length === 0) return true;
  if (searchNums.length === 1) {
    return draw.mainNumbers.includes(searchNums[0]);
  }
  let hits = 0;
  for (const n of searchNums) {
    if (draw.mainNumbers.includes(n)) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchNums.length);
  if (mode === 'min3') return hits >= Math.min(3, searchNums.length);
  if (mode === 'min4') return hits >= Math.min(4, searchNums.length);
  if (mode === 'min5') return hits >= Math.min(5, searchNums.length);
  return hits === searchNums.length;
}

export function matchesEuroSearchNumbers(
  draw: Draw,
  searchEuros: number[],
  mode: EuroSearchMatchMode = 'all'
): boolean {
  if (searchEuros.length === 0) return true;
  if (searchEuros.length === 1) {
    return draw.euroNumbers.includes(searchEuros[0]);
  }
  let hits = 0;
  for (const n of searchEuros) {
    if (draw.euroNumbers.includes(n)) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchEuros.length);
  return hits === searchEuros.length;
}

export function matchesMainLine1Diffs(
  draw: Draw,
  searchDiffs: number[],
  mode: SearchMatchMode = 'all'
): boolean {
  if (searchDiffs.length === 0) return true;
  const drawDiffs = getDrawMetrics(draw).line1;
  if (searchDiffs.length === 1) {
    return drawDiffs.includes(searchDiffs[0]);
  }
  let hits = 0;
  for (const d of searchDiffs) {
    if (drawDiffs.includes(d)) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchDiffs.length);
  if (mode === 'min3') return hits >= Math.min(3, searchDiffs.length);
  if (mode === 'min4') return hits >= Math.min(4, searchDiffs.length);
  if (mode === 'min5') return hits >= Math.min(5, searchDiffs.length);
  return hits === searchDiffs.length;
}

export function matchesEuroLine1Diffs(
  draw: Draw,
  searchDiffs: number[],
  mode: EuroSearchMatchMode = 'all'
): boolean {
  if (searchDiffs.length === 0) return true;
  const drawDiffs = getDrawMetrics(draw).euroInfo.map((info) => info.digitDiff);
  if (searchDiffs.length === 1) {
    return drawDiffs.includes(searchDiffs[0]);
  }
  let hits = 0;
  for (const d of searchDiffs) {
    if (drawDiffs.includes(d)) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchDiffs.length);
  return hits === searchDiffs.length;
}

export function matchesMainLine2Diffs(
  draw: Draw,
  searchDiffs: number[],
  mode: SearchMatchMode = 'all'
): boolean {
  if (searchDiffs.length === 0) return true;
  const drawDiffs = getDrawMetrics(draw).line2;
  if (searchDiffs.length === 1) {
    return drawDiffs.includes(searchDiffs[0]);
  }
  let hits = 0;
  for (const d of searchDiffs) {
    if (drawDiffs.includes(d)) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchDiffs.length);
  if (mode === 'min3') return hits >= Math.min(3, searchDiffs.length);
  if (mode === 'min4' || mode === 'min5') return hits >= Math.min(4, searchDiffs.length);
  return hits === searchDiffs.length;
}

export function matchesEuroLine2Diffs(
  draw: Draw,
  searchDiffs: number[]
): boolean {
  if (searchDiffs.length === 0) return true;
  const euroDiff = Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0]);
  return searchDiffs.includes(euroDiff);
}

export function matchesMainLine3Diffs(
  draw: Draw,
  searchDiffs: number[],
  mode: SearchMatchMode = 'all'
): boolean {
  if (searchDiffs.length === 0) return true;
  const drawDiffs = getDrawMetrics(draw).line3;
  if (searchDiffs.length === 1) {
    return drawDiffs.includes(searchDiffs[0]);
  }
  let hits = 0;
  for (const d of searchDiffs) {
    if (drawDiffs.includes(d)) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchDiffs.length);
  if (mode === 'min3') return hits >= Math.min(3, searchDiffs.length);
  if (mode === 'min4' || mode === 'min5') return hits >= Math.min(4, searchDiffs.length);
  return hits === searchDiffs.length;
}

export function matchesMainLine4Digits(
  draw: Draw,
  searchDigits: number[],
  mode: SearchMatchMode = 'all'
): boolean {
  if (searchDigits.length === 0) return true;
  const digitCounts = getDrawMetrics(draw).digitCounts;
  if (searchDigits.length === 1) {
    return (digitCounts[searchDigits[0]] ?? 0) > 0;
  }
  let hits = 0;
  for (const d of searchDigits) {
    if ((digitCounts[d] ?? 0) > 0) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchDigits.length);
  if (mode === 'min3') return hits >= Math.min(3, searchDigits.length);
  if (mode === 'min4') return hits >= Math.min(4, searchDigits.length);
  if (mode === 'min5') return hits >= Math.min(5, searchDigits.length);
  return hits === searchDigits.length;
}

export const DEFAULT_HEADER_QUICK_FILTERS: HeaderQuickFilters = {
  piEvenCounts: [],
  halvesLowCounts: [],
  culoriCounts: [],
  ppCounts: [],
  piCounts: [],
  ipCounts: [],
  iiCounts: [],
};

function normalizeCountArray(raw: unknown, min: number, max: number): number[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (n: unknown): n is number =>
          typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
      )
    )
  ).sort((a, b) => a - b);
}

export function normalizeHeaderQuickFilters(
  raw?: Partial<HeaderQuickFilters> | null
): HeaderQuickFilters {
  if (!raw || typeof raw !== 'object') {
    return {
      piEvenCounts: [],
      halvesLowCounts: [],
      culoriCounts: [],
      ppCounts: [],
      piCounts: [],
      ipCounts: [],
      iiCounts: [],
    };
  }
  return {
    piEvenCounts: normalizeCountArray(raw.piEvenCounts, 0, 5),
    halvesLowCounts: normalizeCountArray(raw.halvesLowCounts, 0, 5),
    culoriCounts: normalizeCountArray(raw.culoriCounts, 1, 4),
    ppCounts: normalizeCountArray(raw.ppCounts, 0, 5),
    piCounts: normalizeCountArray(raw.piCounts, 0, 5),
    ipCounts: normalizeCountArray(raw.ipCounts, 0, 5),
    iiCounts: normalizeCountArray(raw.iiCounts, 0, 5),
  };
}

export function hasActiveHeaderQuickFilters(
  filters?: Partial<HeaderQuickFilters> | null
): boolean {
  if (!filters) return false;
  return (
    (filters.piEvenCounts?.length ?? 0) > 0 ||
    (filters.halvesLowCounts?.length ?? 0) > 0 ||
    (filters.culoriCounts?.length ?? 0) > 0 ||
    (filters.ppCounts?.length ?? 0) > 0 ||
    (filters.piCounts?.length ?? 0) > 0 ||
    (filters.ipCounts?.length ?? 0) > 0 ||
    (filters.iiCounts?.length ?? 0) > 0
  );
}

export function matchesHeaderQuickFilters(
  draw: Draw,
  filters?: Partial<HeaderQuickFilters> | null
): boolean {
  if (!hasActiveHeaderQuickFilters(filters)) return true;
  const norm = normalizeHeaderQuickFilters(filters);
  const m = getDrawMetrics(draw);

  if (norm.piEvenCounts.length > 0 && !norm.piEvenCounts.includes(m.p)) {
    return false;
  }
  if (
    norm.halvesLowCounts.length > 0 &&
    !norm.halvesLowCounts.includes(m.lowCount)
  ) {
    return false;
  }
  if (norm.culoriCounts.length > 0 && !norm.culoriCounts.includes(m.culori)) {
    return false;
  }
  if (norm.ppCounts.length > 0 && !norm.ppCounts.includes(m.pp)) {
    return false;
  }
  if (norm.piCounts.length > 0 && !norm.piCounts.includes(m.pi)) {
    return false;
  }
  if (norm.ipCounts.length > 0 && !norm.ipCounts.includes(m.ip)) {
    return false;
  }
  if (norm.iiCounts.length > 0 && !norm.iiCounts.includes(m.ii)) {
    return false;
  }
  return true;
}

function pickUniqueRandom(k: number, candidates: number[]): number[] {
  const copy = [...candidates];
  const picked: number[] = [];
  while (picked.length < k && copy.length > 0) {
    const idx = Math.floor(Math.random() * copy.length);
    picked.push(copy.splice(idx, 1)[0]);
  }
  return picked.sort((a, b) => a - b);
}

function pickEuroNumbers(
  euroRule: GeneratorConfig['euroRule'],
  euroPool: number[] = []
): number[] {
  const allEuro = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  if (euroPool.length === 1) {
    const fixed = euroPool[0];
    const others = allEuro.filter((n) => n !== fixed);
    if (euroRule === '1p1i') {
      const oppParity = others.filter((n) => n % 2 !== fixed % 2);
      const partnerPool = oppParity.length > 0 ? oppParity : others;
      const partner = partnerPool[Math.floor(Math.random() * partnerPool.length)];
      return [fixed, partner].sort((a, b) => a - b);
    }
    const partner = others[Math.floor(Math.random() * others.length)];
    return [fixed, partner].sort((a, b) => a - b);
  }

  if (euroPool.length >= 2) {
    if (euroRule === '1p1i') {
      const evens = euroPool.filter((n) => n % 2 === 0);
      const odds = euroPool.filter((n) => n % 2 !== 0);
      if (evens.length > 0 && odds.length > 0) {
        const a = evens[Math.floor(Math.random() * evens.length)];
        const b = odds[Math.floor(Math.random() * odds.length)];
        return [a, b].sort((x, y) => x - y);
      }
    }
    return pickUniqueRandom(2, euroPool);
  }

  if (euroRule === '1p1i') {
    const evens = [2, 4, 6, 8, 10, 12];
    const odds = [1, 3, 5, 7, 9, 11];
    const a = evens[Math.floor(Math.random() * evens.length)];
    const b = odds[Math.floor(Math.random() * odds.length)];
    return [a, b].sort((x, y) => x - y);
  }
  return pickUniqueRandom(2, allEuro);
}

function pickFromCandidates(
  k: number,
  fixedNumbers: number[],
  candidates: number[]
): number[] {
  if (fixedNumbers.length > 0 && fixedNumbers.length < k) {
    const set = new Set<number>(fixedNumbers);
    const remainingPool = candidates.filter((n) => !set.has(n));
    const needed = k - set.size;
    const extra = pickUniqueRandom(needed, remainingPool);
    for (const n of extra) set.add(n);
    // Fallback if remainingPool was smaller than needed
    if (set.size < k) {
      for (let n = 1; n <= 50 && set.size < k; n++) {
        set.add(n);
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  }
  return pickUniqueRandom(k, candidates);
}

export function matchesGeneratorFilters(
  mainCombo: number[],
  config: GeneratorConfig
): boolean {
  const sorted = [...mainCombo].sort((a, b) => a - b);
  const evens = sorted.filter((n) => n % 2 === 0).length;
  if (config.piRule === 'balanced' && !(evens === 2 || evens === 3)) return false;
  if (config.piRule === '2p3i' && evens !== 2) return false;
  if (config.piRule === '3p2i' && evens !== 3) return false;

  const low = sorted.filter((n) => n <= 25).length;
  if (config.halfRule === 'balanced' && !(low === 2 || low === 3)) return false;

  const info = sorted.map(analyzeNumber);
  const counts: Record<ParityCategory, number> = { PP: 0, PI: 0, IP: 0, II: 0 };
  for (const item of info) {
    counts[item.category]++;
  }

  const distinctColors = Object.values(counts).filter((c) => c > 0).length;
  if (config.colorsRule === '3or4') {
    if (distinctColors !== 3 && distinctColors !== 4) return false;
  } else if (config.colorsRule !== 'any') {
    const targetColors = parseInt(config.colorsRule, 10);
    if (distinctColors !== targetColors) return false;
  }

  if (counts.PP < (config.minPP || 0)) return false;
  if (counts.PI < (config.minPI || 0)) return false;
  if (counts.IP < (config.minIP || 0)) return false;
  if (counts.II < (config.minII || 0)) return false;

  // Line 1: |c1 - c2|
  const l1Min = config.l1Min ?? 0;
  const l1Max = config.l1Max ?? 9;
  for (const item of info) {
    if (item.digitDiff < l1Min || item.digitDiff > l1Max) return false;
  }

  // Line 2: adjacent diffs & Line 3: marginal transitions
  const l2Min = config.l2Min ?? 1;
  const l2Max = config.l2Max ?? 49;
  const l3Min = config.l3Min ?? 0;
  const l3Max = config.l3Max ?? 9;

  for (let i = 0; i < 4; i++) {
    const adj = sorted[i + 1] - sorted[i];
    if (adj < l2Min || adj > l2Max) return false;

    const edge = Math.abs(info[i].c2 - info[i + 1].c1);
    if (edge < l3Min || edge > l3Max) return false;
  }

  // Line 4: Singular digits 0-9 (no leading zero on 1-9, main numbers only)
  const minDistinctDigits = config.minDistinctDigits ?? 0;
  const maxDistinctDigits = config.maxDistinctDigits ?? 10;
  const excludedDigits = config.excludedDigits ?? [];
  const requiredDigits = config.requiredDigits ?? [];
  const digitRuleEntries = Object.entries(config.digitRules ?? {});
  if (
    minDistinctDigits > 0 ||
    maxDistinctDigits < 10 ||
    excludedDigits.length > 0 ||
    requiredDigits.length > 0 ||
    digitRuleEntries.length > 0
  ) {
    const { digitCounts, distinctDigits } = getSingularDigitCounts(sorted);
    if (distinctDigits < minDistinctDigits || distinctDigits > maxDistinctDigits) {
      return false;
    }
    const { minOcc, maxOcc } = getGeneratorDigitBounds(config);
    for (let d = 0; d < 10; d++) {
      if (digitCounts[d] < minOcc[d] || digitCounts[d] > maxOcc[d]) {
        return false;
      }
    }
  }

  return true;
}

export function getGeneratorDigitBounds(config: GeneratorConfig): {
  minOcc: number[];
  maxOcc: number[];
} {
  const minOcc = Array<number>(10).fill(0);
  const maxOcc = Array<number>(10).fill(10);

  for (const d of config.excludedDigits ?? []) {
    if (d >= 0 && d <= 9) maxOcc[d] = 0;
  }
  for (const d of config.requiredDigits ?? []) {
    if (d >= 0 && d <= 9) minOcc[d] = Math.max(minOcc[d], 1);
  }
  for (const [rawKey, rule] of Object.entries(config.digitRules ?? {})) {
    const d = Number(rawKey);
    if (!Number.isInteger(d) || d < 0 || d > 9 || !rule) continue;
    const count = Math.max(0, Math.min(10, Math.round(rule.count)));
    if (rule.op === '=') {
      minOcc[d] = Math.max(minOcc[d], count);
      maxOcc[d] = Math.min(maxOcc[d], count);
    } else if (rule.op === '>=') {
      minOcc[d] = Math.max(minOcc[d], count);
    } else if (rule.op === '<=') {
      maxOcc[d] = Math.min(maxOcc[d], count);
    }
  }

  return { minOcc, maxOcc };
}

function getNumberDigitMask(n: number): number {
  if (n < 10) return 1 << n;
  return (1 << Math.floor(n / 10)) | (1 << (n % 10));
}

function popcount10(mask: number): number {
  let c = 0;
  let m = mask;
  while (m > 0) {
    c += m & 1;
    m >>= 1;
  }
  return c;
}

function solveComboBacktracking(
  candidates: number[],
  fixedNumbers: number[],
  config: GeneratorConfig,
  historicalKeys: Set<string>,
  generatedKeys: Set<string>,
  usedFreq: Map<number, number>,
  maxSteps = 35000
): number[] | null {
  const l1Min = config.l1Min ?? 0;
  const l1Max = config.l1Max ?? 9;
  const l2Min = config.l2Min ?? 1;
  const l2Max = config.l2Max ?? 49;
  const l3Min = config.l3Min ?? 0;
  const l3Max = config.l3Max ?? 9;
  const minDistinctDigits = config.minDistinctDigits ?? 0;
  const maxDistinctDigits = config.maxDistinctDigits ?? 10;

  if (
    l1Min > l1Max ||
    l2Min > l2Max ||
    l3Min > l3Max ||
    minDistinctDigits > maxDistinctDigits
  ) {
    return null;
  }

  const { minOcc, maxOcc } = getGeneratorDigitBounds(config);
  let excludedMask = 0;
  let requiredMask = 0;
  for (let d = 0; d < 10; d++) {
    if (minOcc[d] > maxOcc[d]) return null;
    if (maxOcc[d] === 0) excludedMask |= 1 << d;
    if (minOcc[d] >= 1) requiredMask |= 1 << d;
  }

  const minPP = config.minPP || 0;
  const minPI = config.minPI || 0;
  const minIP = config.minIP || 0;
  const minII = config.minII || 0;
  if (minPP + minPI + minIP + minII > 5) return null;

  let minEvens = 0;
  let maxEvens = 5;
  if (config.piRule === 'balanced') {
    minEvens = 2;
    maxEvens = 3;
  } else if (config.piRule === '2p3i') {
    minEvens = 2;
    maxEvens = 2;
  } else if (config.piRule === '3p2i') {
    minEvens = 3;
    maxEvens = 3;
  }

  let minLow = 0;
  let maxLow = 5;
  if (config.halfRule === 'balanced') {
    minLow = 2;
    maxLow = 3;
  }

  // Merge fixed numbers into candidate list cleanly and check fixed numbers pass l1 & excludedDigits
  const candidateSet = new Set<number>(candidates);
  for (const f of fixedNumbers) {
    candidateSet.add(f);
  }
  const eligible = Array.from(candidateSet)
    .filter((n) => {
      if ((getNumberDigitMask(n) & excludedMask) !== 0) return false;
      const { digitDiff } = analyzeNumber(n);
      return digitDiff >= l1Min && digitDiff <= l1Max;
    })
    .sort((a, b) => a - b);

  const eligibleSet = new Set(eligible);
  for (const f of fixedNumbers) {
    if (!eligibleSet.has(f)) return null;
  }
  if (eligible.length < 5) return null;

  const infoMap = new Map<number, NumberAnalysis>();
  const maskMap = new Map<number, number>();
  const numDigitListMap = new Map<number, number[]>();
  for (const n of eligible) {
    infoMap.set(n, analyzeNumber(n));
    maskMap.set(n, getNumberDigitMask(n));
    numDigitListMap.set(n, n < 10 ? [n] : [Math.floor(n / 10), n % 10]);
  }
  const maxGainPerNum = [1, 2, 2, 2, 2, 1, 1, 1, 1, 1];
  const runningDigitCounts = Array<number>(10).fill(0);

  let steps = 0;
  const MAX_STEPS = maxSteps;
  const picked: number[] = [];

  function dfs(
    startIdx: number,
    fixedIdx: number,
    evens: number,
    lows: number,
    cPP: number,
    cPI: number,
    cIP: number,
    cII: number,
    digitMask: number
  ): number[] | null {
    if (steps >= MAX_STEPS) return null;
    steps++;

    const depth = picked.length;
    if (depth === 5) {
      if (fixedIdx < fixedNumbers.length) return null;
      if ((requiredMask & ~digitMask) !== 0) return null;
      for (let d = 0; d < 10; d++) {
        if (runningDigitCounts[d] < minOcc[d] || runningDigitCounts[d] > maxOcc[d]) {
          return null;
        }
      }
      const distinctCount = popcount10(digitMask);
      if (distinctCount < minDistinctDigits || distinctCount > maxDistinctDigits) {
        return null;
      }
      const key = picked.join(',');
      if (generatedKeys.has(key) || historicalKeys.has(key)) return null;
      if (!matchesGeneratorFilters(picked, config)) return null;
      return [...picked];
    }

    const remSlots = 5 - depth;
    const nextFixed =
      fixedIdx < fixedNumbers.length ? fixedNumbers[fixedIdx] : Infinity;

    const options: number[] = [];
    for (let i = startIdx; i < eligible.length; i++) {
      const n = eligible[i];
      if (n > nextFixed) break; // cannot skip a required fixed number
      if (eligible.length - i < remSlots) break;

      if (depth > 0) {
        const prev = picked[depth - 1];
        const diff = n - prev;
        if (diff < l2Min) continue;
        if (diff > l2Max) break; // eligible is sorted ascending

        const prevInfo = infoMap.get(prev)!;
        const currInfo = infoMap.get(n)!;
        const edge = Math.abs(prevInfo.c2 - currInfo.c1);
        if (edge < l3Min || edge > l3Max) continue;
      }

      const nextEvens = evens + (n % 2 === 0 ? 1 : 0);
      const nextLows = lows + (n <= 25 ? 1 : 0);
      const remAfter = remSlots - 1;
      if (nextEvens > maxEvens || nextEvens + remAfter < minEvens) continue;
      if (nextLows > maxLow || nextLows + remAfter < minLow) continue;

      const cat = infoMap.get(n)!.category;
      const nPP = cPP + (cat === 'PP' ? 1 : 0);
      const nPI = cPI + (cat === 'PI' ? 1 : 0);
      const nIP = cIP + (cat === 'IP' ? 1 : 0);
      const nII = cII + (cat === 'II' ? 1 : 0);
      const needed =
        Math.max(0, minPP - nPP) +
        Math.max(0, minPI - nPI) +
        Math.max(0, minIP - nIP) +
        Math.max(0, minII - nII);
      if (needed > remAfter) continue;

      const distinctNow =
        (nPP > 0 ? 1 : 0) +
        (nPI > 0 ? 1 : 0) +
        (nIP > 0 ? 1 : 0) +
        (nII > 0 ? 1 : 0);
      if (config.colorsRule === '2' && (distinctNow > 2 || distinctNow + remAfter < 2)) {
        continue;
      }
      if (config.colorsRule === '3' && (distinctNow > 3 || distinctNow + remAfter < 3)) {
        continue;
      }
      if (config.colorsRule === '4' && distinctNow + remAfter < 4) {
        continue;
      }
      if (config.colorsRule === '3or4' && distinctNow + remAfter < 3) {
        continue;
      }

      const nextDigitMask = digitMask | maskMap.get(n)!;
      const distinctDigitsNow = popcount10(nextDigitMask);
      if (distinctDigitsNow > maxDistinctDigits) continue;
      if (distinctDigitsNow + remAfter * 2 < minDistinctDigits) continue;
      if (requiredMask !== 0 && popcount10(requiredMask & ~nextDigitMask) > remAfter * 2) {
        continue;
      }

      // Per-digit repetition feasibility check
      const digs = numDigitListMap.get(n)!;
      for (const d of digs) runningDigitCounts[d]++;
      let digitOk = true;
      let remDigitOccNeeded = 0;
      for (let d = 0; d < 10; d++) {
        const cnt = runningDigitCounts[d];
        if (cnt > maxOcc[d]) {
          digitOk = false;
          break;
        }
        if (cnt < minOcc[d]) {
          const deficit = minOcc[d] - cnt;
          if (deficit > remAfter * maxGainPerNum[d]) {
            digitOk = false;
            break;
          }
          remDigitOccNeeded += deficit;
        }
      }
      for (const d of digs) runningDigitCounts[d]--;
      if (!digitOk || remDigitOccNeeded > remAfter * 2) continue;

      options.push(n);
    }

    if (options.length === 0) return null;

    // Randomized ordering, gently favoring less-used numbers when diverseSpread is on
    if (config.diverseSpread) {
      options.sort((a, b) => {
        const fa = usedFreq.get(a) ?? 0;
        const fb = usedFreq.get(b) ?? 0;
        if (fa !== fb) return fa - fb;
        return Math.random() - 0.5;
      });
    } else {
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
    }

    for (const n of options) {
      const idxInEligible = eligible.indexOf(n);
      const cat = infoMap.get(n)!.category;
      const digs = numDigitListMap.get(n)!;
      for (const d of digs) runningDigitCounts[d]++;
      picked.push(n);
      const res = dfs(
        idxInEligible + 1,
        n === nextFixed ? fixedIdx + 1 : fixedIdx,
        evens + (n % 2 === 0 ? 1 : 0),
        lows + (n <= 25 ? 1 : 0),
        cPP + (cat === 'PP' ? 1 : 0),
        cPI + (cat === 'PI' ? 1 : 0),
        cIP + (cat === 'IP' ? 1 : 0),
        cII + (cat === 'II' ? 1 : 0),
        digitMask | maskMap.get(n)!
      );
      if (res) return res;
      picked.pop();
      for (const d of digs) runningDigitCounts[d]--;
    }

    return null;
  }

  return dfs(0, 0, 0, 0, 0, 0, 0, 0, 0);
}

export function countHistoricalMatches(
  config: GeneratorConfig,
  historicalDraws: Draw[]
): number {
  let matches = 0;
  for (const d of historicalDraws) {
    if (!matchesGeneratorFilters(d.mainNumbers, config)) continue;
    if (config.euroRule === '1p1i') {
      const euroEvens = d.euroNumbers.filter((n) => n % 2 === 0).length;
      if (euroEvens !== 1) continue;
    }
    matches++;
  }
  return matches;
}

export function getSuggestedPool(
  mode: 'top15' | 'hot30' | 'due15',
  historicalDraws: Draw[]
): number[] {
  if (!historicalDraws.length) return [];

  if (mode === 'due15') {
    const lastSeen = Array<number>(51).fill(Infinity);
    historicalDraws.forEach((d, idx) => {
      for (const n of d.mainNumbers) {
        if (lastSeen[n] === Infinity) lastSeen[n] = idx;
      }
    });
    return Array.from({ length: 50 }, (_, i) => i + 1)
      .sort((a, b) => lastSeen[b] - lastSeen[a])
      .slice(0, 15)
      .sort((a, b) => a - b);
  }

  const slice = mode === 'hot30' ? historicalDraws.slice(0, 30) : historicalDraws;
  const freq = Array<number>(51).fill(0);
  for (const d of slice) {
    for (const n of d.mainNumbers) {
      freq[n]++;
    }
  }
  return Array.from({ length: 50 }, (_, i) => i + 1)
    .sort((a, b) => freq[b] - freq[a] || a - b)
    .slice(0, 15)
    .sort((a, b) => a - b);
}

export function buildOptimalConfigFromHistory(
  historicalDraws: Draw[],
  baseConfig: GeneratorConfig
): GeneratorConfig {
  if (!historicalDraws.length) {
    return {
      ...baseConfig,
      piRule: 'balanced',
      halfRule: 'balanced',
      colorsRule: '3or4',
      euroRule: '1p1i',
      minPP: 0,
      minPI: 0,
      minIP: 0,
      minII: 0,
      l1Min: 0,
      l1Max: 7,
      l2Min: 1,
      l2Max: 22,
      l3Min: 0,
      l3Max: 6,
    };
  }

  const allL1: number[] = [];
  const allL2: number[] = [];
  const allL3: number[] = [];

  for (const draw of historicalDraws) {
    const m = getDrawMetrics(draw);
    allL1.push(...m.line1);
    allL2.push(...m.line2);
    allL3.push(...m.line3);
  }

  allL1.sort((a, b) => a - b);
  allL2.sort((a, b) => a - b);
  allL3.sort((a, b) => a - b);

  const p = (arr: number[], q: number) =>
    arr[Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * q)))];

  return {
    ...baseConfig,
    piRule: 'balanced',
    halfRule: 'balanced',
    colorsRule: '3or4',
    euroRule: '1p1i',
    minPP: 0,
    minPI: 0,
    minIP: 0,
    minII: 0,
    l1Min: p(allL1, 0.02),
    l1Max: p(allL1, 0.94),
    l2Min: Math.max(1, p(allL2, 0.03)),
    l2Max: p(allL2, 0.92),
    l3Min: p(allL3, 0.02),
    l3Max: p(allL3, 0.94),
  };
}

export function buildConfigFromDraw(
  draw: Draw,
  baseConfig: GeneratorConfig
): GeneratorConfig {
  const m = getDrawMetrics(draw);
  const piRule: GeneratorConfig['piRule'] =
    m.p === 2 ? '2p3i' : m.p === 3 ? '3p2i' : 'any';
  const halfRule: GeneratorConfig['halfRule'] =
    m.lowCount === 2 || m.lowCount === 3 ? 'balanced' : 'any';
  const colorsRule: GeneratorConfig['colorsRule'] =
    m.culori === 2 || m.culori === 3 || m.culori === 4
      ? (String(m.culori) as GeneratorConfig['colorsRule'])
      : 'any';
  const euroEvens = draw.euroNumbers.filter((n) => n % 2 === 0).length;
  const euroRule: GeneratorConfig['euroRule'] = euroEvens === 1 ? '1p1i' : 'any';

  return {
    ...baseConfig,
    piRule,
    halfRule,
    colorsRule,
    euroRule,
    minPP: m.pp,
    minPI: m.pi,
    minIP: m.ip,
    minII: m.ii,
    l1Min: Math.min(...m.line1),
    l1Max: Math.max(...m.line1),
    l2Min: Math.min(...m.line2),
    l2Max: Math.max(...m.line2),
    l3Min: Math.min(...m.line3),
    l3Max: Math.max(...m.line3),
  };
}

export function analyzeGeneratedBatch(
  combos: Draw[],
  historicalDraws: Draw[]
): {
  uniqueMainCount: number;
  uniqueEuroCount: number;
  maxHistOverlap: number;
} {
  const uniqueMain = new Set<number>();
  const uniqueEuro = new Set<number>();
  let maxHistOverlap = 0;

  const histSets = historicalDraws.map((d) => new Set(d.mainNumbers));

  for (const combo of combos) {
    for (const n of combo.mainNumbers) uniqueMain.add(n);
    for (const e of combo.euroNumbers) uniqueEuro.add(e);

    for (const hSet of histSets) {
      let overlap = 0;
      for (const n of combo.mainNumbers) {
        if (hSet.has(n)) overlap++;
      }
      if (overlap > maxHistOverlap) maxHistOverlap = overlap;
      if (maxHistOverlap === 5) break;
    }
  }

  return {
    uniqueMainCount: uniqueMain.size,
    uniqueEuroCount: uniqueEuro.size,
    maxHistOverlap,
  };
}

export interface GenerateOptions {
  precomputedHistoricalKeys?: Set<string>;
  latestMainNumbers?: number[];
  maxBacktrackSteps?: number;
}

export function generateCombinations(
  config: GeneratorConfig,
  historicalDraws: Draw[],
  lockedMap?: Record<number, Draw>,
  options?: GenerateOptions
): {
  combos: Draw[];
  poolCount: number;
  fixedCount: number;
  euroPoolCount: number;
  euroFixedCount: number;
  relaxedCount: number;
} {
  const historicalKeys =
    options?.precomputedHistoricalKeys ??
    new Set(
      historicalDraws.map((d) =>
        [...d.mainNumbers].sort((a, b) => a - b).join(',')
      )
    );

  const pool = parsePoolNumbers(config.poolText);
  const euroPool = parseEuroNumbers(config.euroPoolText);
  const fixedNumbers = pool.length > 0 && pool.length < 5 ? pool : [];
  const latestSource =
    options?.latestMainNumbers ??
    (historicalDraws.length > 0 ? historicalDraws[0].mainNumbers : []);
  const latestSet =
    config.excludeLatest && latestSource.length > 0
      ? new Set(latestSource)
      : new Set<number>();

  let candidates: number[];
  if (pool.length >= 5) {
    // When using a reduced wheel, exclude latest only if enough remain (>= 5)
    const filtered = pool.filter((n) => !latestSet.has(n));
    candidates = filtered.length >= 5 ? filtered : pool;
  } else {
    const fixedSet = new Set(fixedNumbers);
    candidates = Array.from({ length: 50 }, (_, i) => i + 1).filter(
      (n) => !latestSet.has(n) || fixedSet.has(n)
    );
  }

  const results: Draw[] = [];
  const generatedKeys = new Set<string>();
  const usedFreq = new Map<number, number>();
  let relaxedCount = 0;

  // Register locked combos first so newly generated variants avoid duplicating them
  if (lockedMap) {
    for (let i = 0; i < config.count; i++) {
      const locked = lockedMap[i];
      if (locked) {
        generatedKeys.add([...locked.mainNumbers].sort((a, b) => a - b).join(','));
        for (const n of locked.mainNumbers) {
          usedFreq.set(n, (usedFreq.get(n) ?? 0) + 1);
        }
      }
    }
  }

  for (let i = 0; i < config.count; i++) {
    if (lockedMap && lockedMap[i]) {
      results.push({
        ...lockedMap[i],
        date: `Varianta #${i + 1}`,
      });
      continue;
    }

    let main: number[] = [];
    let found = false;

    // 1. Fast randomized sampling (pick lowest-overlap candidate if diverseSpread is enabled)
    let bestCandidate: number[] | null = null;
    let bestOverlapScore = Infinity;
    const sampleLimit = config.diverseSpread ? 1200 : 1000;

    for (let guard = 0; guard < sampleLimit; guard++) {
      const candidate = pickFromCandidates(5, fixedNumbers, candidates);
      const comboKey = candidate.join(',');
      if (generatedKeys.has(comboKey) || historicalKeys.has(comboKey)) continue;
      if (!matchesGeneratorFilters(candidate, config)) continue;

      if (!config.diverseSpread) {
        bestCandidate = candidate;
        found = true;
        break;
      }

      const overlapScore = candidate.reduce(
        (acc, n) => acc + (usedFreq.get(n) ?? 0),
        0
      );
      if (overlapScore < bestOverlapScore) {
        bestOverlapScore = overlapScore;
        bestCandidate = candidate;
        if (overlapScore === 0) {
          found = true;
          break;
        }
      }
      // Accept early after scanning 40 valid matches
      if (guard > 250 && bestCandidate) {
        found = true;
        break;
      }
    }

    if (bestCandidate) {
      main = bestCandidate;
      found = true;
    }

    // 2. Exact constructive backtracking solver if random sampling struggled (e.g. tight Line 2/3 or small pool)
    if (!found) {
      const solved = solveComboBacktracking(
        candidates,
        fixedNumbers,
        config,
        historicalKeys,
        generatedKeys,
        usedFreq,
        options?.maxBacktrackSteps ?? 35000
      );
      if (solved) {
        main = solved;
        found = true;
      }
    }

    // 3. Last-resort relaxed fallback if constraints are mathematically impossible
    if (!found) {
      relaxedCount++;
      let fallbackGuard = 0;
      do {
        fallbackGuard++;
        main = pickFromCandidates(5, fixedNumbers, candidates);
      } while (
        (generatedKeys.has(main.join(',')) || historicalKeys.has(main.join(','))) &&
        fallbackGuard < 200
      );
    }

    generatedKeys.add(main.join(','));
    for (const n of main) {
      usedFreq.set(n, (usedFreq.get(n) ?? 0) + 1);
    }

    const euro = pickEuroNumbers(config.euroRule, euroPool);
    results.push({
      year: new Date().getFullYear(),
      date: `Varianta #${i + 1}`,
      mainNumbers: main,
      euroNumbers: euro,
    });
  }

  return {
    combos: results,
    poolCount: pool.length >= 5 ? pool.length : 0,
    fixedCount: fixedNumbers.length,
    euroPoolCount: euroPool.length >= 2 ? euroPool.length : 0,
    euroFixedCount: euroPool.length === 1 ? 1 : 0,
    relaxedCount,
  };
}

export function validateDrawsPayload(payload: unknown): {
  valid: boolean;
  draws: Draw[];
  error?: string;
} {
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { draws?: unknown }).draws)) {
    return { valid: false, draws: [], error: 'Structură JSON invalidă: lipsește lista "draws".' };
  }

  const rawDraws = (payload as { draws: unknown[] }).draws;
  if (rawDraws.length === 0) {
    return { valid: false, draws: [], error: 'Lista "draws" este goală.' };
  }

  const seenDates = new Set<string>();
  const validated: Draw[] = [];

  for (const item of rawDraws) {
    if (!item || typeof item !== 'object') {
      return { valid: false, draws: [], error: 'Element invalid în lista de extrageri.' };
    }
    const d = item as Record<string, unknown>;
    const dt = String(d.date ?? '').trim();
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dt)) {
      return { valid: false, draws: [], error: `Format de dată invalid: "${dt}" (așteptat ZZ.LL.AAAA).` };
    }
    if (seenDates.has(dt)) {
      return { valid: false, draws: [], error: `Dată duplicat detectată: ${dt}.` };
    }
    seenDates.add(dt);

    const calYear = parseInt(dt.slice(-4), 10);
    const year = Number(d.year) || calYear;
    if (year !== calYear) {
      return { valid: false, draws: [], error: `An nepotrivit pentru data ${dt}: ${year}.` };
    }

    const mainNums = d.mainNumbers;
    if (
      !Array.isArray(mainNums) ||
      mainNums.length !== 5 ||
      new Set(mainNums).size !== 5 ||
      mainNums.some((n) => typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 50)
    ) {
      return { valid: false, draws: [], error: `Numere principale invalide la data ${dt}.` };
    }

    const euroNums = d.euroNumbers;
    if (
      !Array.isArray(euroNums) ||
      euroNums.length !== 2 ||
      new Set(euroNums).size !== 2 ||
      euroNums.some((n) => typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 12)
    ) {
      return { valid: false, draws: [], error: `Numere Euro invalide la data ${dt}.` };
    }

    validated.push({
      year,
      date: dt,
      mainNumbers: [...(mainNums as number[])].sort((a, b) => a - b),
      euroNumbers: [...(euroNums as number[])].sort((a, b) => a - b),
    });
  }

  return { valid: true, draws: validated };
}

export const EUROJACKPOT_PRIZE_TIERS: Array<{
  tier: BacktestTier;
  main: number;
  euro: number;
  label: string;
  pattern: string;
}> = [
  { tier: 1, main: 5, euro: 2, label: 'Cat. 1 (Jackpot)', pattern: '5 + 2' },
  { tier: 2, main: 5, euro: 1, label: 'Cat. 2', pattern: '5 + 1' },
  { tier: 3, main: 5, euro: 0, label: 'Cat. 3', pattern: '5 + 0' },
  { tier: 4, main: 4, euro: 2, label: 'Cat. 4', pattern: '4 + 2' },
  { tier: 5, main: 4, euro: 1, label: 'Cat. 5', pattern: '4 + 1' },
  { tier: 6, main: 3, euro: 2, label: 'Cat. 6', pattern: '3 + 2' },
  { tier: 7, main: 4, euro: 0, label: 'Cat. 7', pattern: '4 + 0' },
  { tier: 8, main: 2, euro: 2, label: 'Cat. 8', pattern: '2 + 2' },
  { tier: 9, main: 3, euro: 1, label: 'Cat. 9', pattern: '3 + 1' },
  { tier: 10, main: 3, euro: 0, label: 'Cat. 10', pattern: '3 + 0' },
  { tier: 11, main: 1, euro: 2, label: 'Cat. 11', pattern: '1 + 2' },
  { tier: 12, main: 2, euro: 1, label: 'Cat. 12', pattern: '2 + 1' },
];

export function evaluateEurojackpotTier(
  mainMatches: number,
  euroMatches: number
): BacktestTier | null {
  for (const def of EUROJACKPOT_PRIZE_TIERS) {
    if (def.main === mainMatches && def.euro === euroMatches) {
      return def.tier;
    }
  }
  return null;
}

export function runHistoricalBacktest(
  config: GeneratorConfig,
  historicalDraws: Draw[],
  options?: {
    windowSize?: number;
    ticketsPerDraw?: number;
  }
): BacktestResult {
  const totalAvailable = historicalDraws.length;
  const requestedWindow = options?.windowSize ?? 100;
  const drawsTested =
    requestedWindow <= 0
      ? totalAvailable
      : Math.min(totalAvailable, requestedWindow);
  const ticketsPerDraw = Math.max(1, Math.min(10, options?.ticketsPerDraw ?? config.count));

  const tierMap = new Map<BacktestTier, BacktestTierCount>();
  for (const def of EUROJACKPOT_PRIZE_TIERS) {
    tierMap.set(def.tier, {
      tier: def.tier,
      label: def.label,
      pattern: def.pattern,
      count: 0,
    });
  }

  if (drawsTested === 0) {
    return {
      drawsTested: 0,
      ticketsPerDraw,
      totalTickets: 0,
      winningTickets: 0,
      drawsWithAnyPrize: 0,
      filterMatchDraws: 0,
      relaxedTickets: 0,
      tierCounts: Array.from(tierMap.values()),
      bestHit: null,
      topHits: [],
      windowStartDate: '',
      windowEndDate: '',
    };
  }

  // historicalDraws is sorted newest-first ([0] newest .. [N-1] oldest).
  // Walk chronologically from oldest draw in test window up to newest (0),
  // maintaining strictly prior draws in priorKeys to prevent look-ahead bias.
  const priorKeys = new Set<string>();
  for (let i = totalAvailable - 1; i >= drawsTested; i--) {
    priorKeys.add([...historicalDraws[i].mainNumbers].sort((a, b) => a - b).join(','));
  }

  const simConfig: GeneratorConfig = { ...config, count: ticketsPerDraw };
  let winningTickets = 0;
  let drawsWithAnyPrize = 0;
  let filterMatchDraws = 0;
  let relaxedTickets = 0;
  const allHits: BacktestHit[] = [];

  for (let idx = drawsTested - 1; idx >= 0; idx--) {
    const draw = historicalDraws[idx];

    const mainFilterMatch = matchesGeneratorFilters(draw.mainNumbers, simConfig);
    const euroFilterMatch =
      simConfig.euroRule !== '1p1i' ||
      draw.euroNumbers.filter((n) => n % 2 === 0).length === 1;
    if (mainFilterMatch && euroFilterMatch) {
      filterMatchDraws++;
    }

    const prevDraw = idx + 1 < totalAvailable ? historicalDraws[idx + 1] : undefined;
    const { combos, relaxedCount } = generateCombinations(simConfig, [], undefined, {
      precomputedHistoricalKeys: priorKeys,
      latestMainNumbers: prevDraw?.mainNumbers ?? [],
      maxBacktrackSteps: 6000,
    });
    relaxedTickets += relaxedCount;

    const actualMainSet = new Set(draw.mainNumbers);
    const actualEuroSet = new Set(draw.euroNumbers);
    let drawWon = false;

    for (const ticket of combos) {
      let mainMatches = 0;
      for (const n of ticket.mainNumbers) {
        if (actualMainSet.has(n)) mainMatches++;
      }
      let euroMatches = 0;
      for (const e of ticket.euroNumbers) {
        if (actualEuroSet.has(e)) euroMatches++;
      }

      const tier = evaluateEurojackpotTier(mainMatches, euroMatches);
      if (tier !== null) {
        winningTickets++;
        drawWon = true;
        const entry = tierMap.get(tier)!;
        entry.count++;

        const def = EUROJACKPOT_PRIZE_TIERS.find((t) => t.tier === tier)!;
        allHits.push({
          date: draw.date,
          tier,
          pattern: def.pattern,
          mainMatches,
          euroMatches,
          ticketMain: ticket.mainNumbers,
          ticketEuro: ticket.euroNumbers,
          actualMain: draw.mainNumbers,
          actualEuro: draw.euroNumbers,
        });
      }
    }

    if (drawWon) drawsWithAnyPrize++;

    priorKeys.add([...draw.mainNumbers].sort((a, b) => a - b).join(','));
  }

  allHits.sort((a, b) => a.tier - b.tier);

  return {
    drawsTested,
    ticketsPerDraw,
    totalTickets: drawsTested * ticketsPerDraw,
    winningTickets,
    drawsWithAnyPrize,
    filterMatchDraws,
    relaxedTickets,
    tierCounts: Array.from(tierMap.values()),
    bestHit: allHits[0] ?? null,
    topHits: allHits.slice(0, 8),
    windowStartDate: historicalDraws[drawsTested - 1]?.date ?? '',
    windowEndDate: historicalDraws[0]?.date ?? '',
  };
}

export function formatPresetDefaultName(date: Date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

export function normalizeGeneratorConfig(raw: unknown): GeneratorConfig {
  const merged: GeneratorConfig = {
    ...DEFAULT_GENERATOR_CONFIG,
    excludedDigits: [],
    requiredDigits: [],
    digitRules: {},
  };
  if (!raw || typeof raw !== 'object') return merged;

  const saved = raw as Record<string, unknown>;
  if (typeof saved.count === 'number' && [1, 3, 5, 10].includes(saved.count)) {
    merged.count = saved.count;
  }
  if (
    typeof saved.piRule === 'string' &&
    ['balanced', '2p3i', '3p2i', 'any'].includes(saved.piRule)
  ) {
    merged.piRule = saved.piRule as GeneratorConfig['piRule'];
  }
  if (
    typeof saved.halfRule === 'string' &&
    ['balanced', 'any'].includes(saved.halfRule)
  ) {
    merged.halfRule = saved.halfRule as GeneratorConfig['halfRule'];
  }
  if (
    typeof saved.colorsRule === 'string' &&
    ['any', '2', '3', '4', '3or4'].includes(saved.colorsRule)
  ) {
    merged.colorsRule = saved.colorsRule as GeneratorConfig['colorsRule'];
  }
  if (
    typeof saved.euroRule === 'string' &&
    ['any', '1p1i'].includes(saved.euroRule)
  ) {
    merged.euroRule = saved.euroRule as GeneratorConfig['euroRule'];
  }
  if (typeof saved.minPP === 'number') merged.minPP = saved.minPP;
  if (typeof saved.minPI === 'number') merged.minPI = saved.minPI;
  if (typeof saved.minIP === 'number') merged.minIP = saved.minIP;
  if (typeof saved.minII === 'number') merged.minII = saved.minII;
  if (typeof saved.l1Min === 'number') merged.l1Min = saved.l1Min;
  if (typeof saved.l1Max === 'number') merged.l1Max = saved.l1Max;
  if (typeof saved.l2Min === 'number') merged.l2Min = saved.l2Min;
  if (typeof saved.l2Max === 'number') merged.l2Max = saved.l2Max;
  if (typeof saved.l3Min === 'number') merged.l3Min = saved.l3Min;
  if (typeof saved.l3Max === 'number') merged.l3Max = saved.l3Max;
  if (typeof saved.minDistinctDigits === 'number') {
    merged.minDistinctDigits = saved.minDistinctDigits;
  }
  if (typeof saved.maxDistinctDigits === 'number') {
    merged.maxDistinctDigits = saved.maxDistinctDigits;
  }
  if (Array.isArray(saved.excludedDigits)) {
    merged.excludedDigits = Array.from(
      new Set(
        saved.excludedDigits.filter(
          (d: unknown): d is number =>
            typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 9
        )
      )
    ).sort((a, b) => a - b);
  }
  if (Array.isArray(saved.requiredDigits)) {
    merged.requiredDigits = Array.from(
      new Set(
        saved.requiredDigits.filter(
          (d: unknown): d is number =>
            typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 9
        )
      )
    ).sort((a, b) => a - b);
  }
  if (saved.digitRules && typeof saved.digitRules === 'object') {
    const cleanRules: Partial<Record<number, DigitRepeatRule>> = {};
    for (const [k, v] of Object.entries(saved.digitRules as Record<string, unknown>)) {
      const d = Number(k);
      if (!Number.isInteger(d) || d < 0 || d > 9 || !v || typeof v !== 'object') continue;
      const rec = v as Record<string, unknown>;
      const op: FilterOperator =
        rec.op === '=' || rec.op === '<=' || rec.op === '>=' ? rec.op : '>=';
      const count =
        typeof rec.count === 'number' && Number.isFinite(rec.count)
          ? Math.max(0, Math.min(10, Math.round(rec.count)))
          : 1;
      cleanRules[d] = { op, count };
    }
    merged.digitRules = cleanRules;
  }
  if (typeof saved.excludeLatest === 'boolean') {
    merged.excludeLatest = saved.excludeLatest;
  }
  if (typeof saved.diverseSpread === 'boolean') {
    merged.diverseSpread = saved.diverseSpread;
  }
  if (typeof saved.poolText === 'string') {
    merged.poolText = saved.poolText;
  }
  if (typeof saved.euroPoolText === 'string') {
    merged.euroPoolText = saved.euroPoolText;
  }
  return merged;
}

export function getEffectiveGeneratorDigitRules(
  cfg: GeneratorConfig
): Partial<Record<number, DigitRepeatRule>> {
  const map: Partial<Record<number, DigitRepeatRule>> = {};
  for (const d of cfg.excludedDigits ?? []) {
    if (d >= 0 && d <= 9) map[d] = { op: '=', count: 0 };
  }
  for (const d of cfg.requiredDigits ?? []) {
    if (d >= 0 && d <= 9) map[d] = { op: '>=', count: 1 };
  }
  for (const [k, rule] of Object.entries(cfg.digitRules ?? {})) {
    const d = Number(k);
    if (Number.isInteger(d) && d >= 0 && d <= 9 && rule) {
      map[d] = {
        op: rule.op,
        count: Math.max(0, Math.min(10, Math.round(rule.count))),
      };
    }
  }
  return map;
}

export function setGeneratorDigitRule(
  cfg: GeneratorConfig,
  digit: number,
  rule: DigitRepeatRule | null
): GeneratorConfig {
  const nextRules: Partial<Record<number, DigitRepeatRule>> = {
    ...(cfg.digitRules ?? {}),
  };
  const nextReq = (cfg.requiredDigits ?? []).filter((d) => d !== digit);
  const nextExc = (cfg.excludedDigits ?? []).filter((d) => d !== digit);

  if (rule) {
    nextRules[digit] = {
      op: rule.op,
      count: Math.max(0, Math.min(10, Math.round(rule.count))),
    };
  } else {
    delete nextRules[digit];
  }

  return {
    ...cfg,
    requiredDigits: nextReq,
    excludedDigits: nextExc,
    digitRules: nextRules,
  };
}

function serializeDigitRulesCanonical(cfg: GeneratorConfig): string {
  const eff = getEffectiveGeneratorDigitRules(cfg);
  return Object.keys(eff)
    .map(Number)
    .sort((a, b) => a - b)
    .map((d) => `${d}:${eff[d]!.op}${eff[d]!.count}`)
    .join('|');
}

export function areGeneratorConfigsEqual(
  a: GeneratorConfig,
  b: GeneratorConfig
): boolean {
  const normA = normalizeGeneratorConfig(a);
  const normB = normalizeGeneratorConfig(b);
  return (
    normA.count === normB.count &&
    normA.piRule === normB.piRule &&
    normA.halfRule === normB.halfRule &&
    normA.colorsRule === normB.colorsRule &&
    normA.euroRule === normB.euroRule &&
    normA.minPP === normB.minPP &&
    normA.minPI === normB.minPI &&
    normA.minIP === normB.minIP &&
    normA.minII === normB.minII &&
    normA.l1Min === normB.l1Min &&
    normA.l1Max === normB.l1Max &&
    normA.l2Min === normB.l2Min &&
    normA.l2Max === normB.l2Max &&
    normA.l3Min === normB.l3Min &&
    normA.l3Max === normB.l3Max &&
    normA.minDistinctDigits === normB.minDistinctDigits &&
    normA.maxDistinctDigits === normB.maxDistinctDigits &&
    normA.excludeLatest === normB.excludeLatest &&
    normA.diverseSpread === normB.diverseSpread &&
    parsePoolNumbers(normA.poolText).join(',') ===
      parsePoolNumbers(normB.poolText).join(',') &&
    parseEuroNumbers(normA.euroPoolText).join(',') ===
      parseEuroNumbers(normB.euroPoolText).join(',') &&
    serializeDigitRulesCanonical(normA) === serializeDigitRulesCanonical(normB)
  );
}

export function summarizeGeneratorConfig(cfg: GeneratorConfig): string {
  const parts: string[] = [`${cfg.count} var.`];
  const piLabel =
    cfg.piRule === 'balanced'
      ? 'P/I echil.'
      : cfg.piRule === '2p3i'
      ? '2P·3I'
      : cfg.piRule === '3p2i'
      ? '3P·2I'
      : 'P/I orice';
  parts.push(piLabel);

  const colorLabel =
    cfg.colorsRule === '3or4'
      ? 'Culori 3–4/4'
      : cfg.colorsRule === 'any'
      ? 'Culori orice'
      : `Culori ${cfg.colorsRule}/4`;
  parts.push(colorLabel);

  if (cfg.euroRule === '1p1i') {
    parts.push('Euro 1P·1I');
  }

  const poolNums = parsePoolNumbers(cfg.poolText);
  if (poolNums.length >= 5) {
    parts.push(`Bază ${poolNums.length} nr.`);
  } else if (poolNums.length > 0) {
    parts.push(`Fixe: ${poolNums.join(',')}`);
  }

  const euroNums = parseEuroNumbers(cfg.euroPoolText);
  if (euroNums.length === 1) {
    parts.push(`Euro fix: ${euroNums[0]}`);
  } else if (euroNums.length >= 2) {
    parts.push(`Bază Euro ${euroNums.length}`);
  }

  const reqLen = cfg.requiredDigits?.length ?? 0;
  const excLen = cfg.excludedDigits?.length ?? 0;
  const ruleKeys = Object.keys(cfg.digitRules ?? {});
  if (reqLen > 0 || excLen > 0 || ruleKeys.length > 0) {
    const eff = getEffectiveGeneratorDigitRules(cfg);
    const total = Object.keys(eff).length;
    if (ruleKeys.length > 0) {
      parts.push(`Cifre (${total})`);
    } else {
      parts.push(`Cifre +${reqLen}/−${excLen}`);
    }
  }

  return parts.join(' · ');
}

export function normalizeAdvancedRules(raw: unknown): AdvancedFilterRules {
  const merged: AdvancedFilterRules = { ...DEFAULT_ADVANCED_RULES };
  (Object.keys(DEFAULT_ADVANCED_RULES) as AdvancedFilterRuleKey[]).forEach((key) => {
    merged[key] = { ...DEFAULT_ADVANCED_RULES[key] };
  });

  if (!raw || typeof raw !== 'object') return merged;
  const saved = raw as Record<string, unknown>;

  (Object.keys(DEFAULT_ADVANCED_RULES) as AdvancedFilterRuleKey[]).forEach((key) => {
    const item = saved[key];
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      merged[key] = {
        ...DEFAULT_ADVANCED_RULES[key],
        op:
          rec.op === '=' || rec.op === '<=' || rec.op === '>='
            ? (rec.op as FilterOperator)
            : DEFAULT_ADVANCED_RULES[key].op,
        val: typeof rec.val === 'string' ? rec.val : '',
        ...(key === 'l1' || key === 'l2' || key === 'l3'
          ? { scope: rec.scope === 'all' ? 'all' : 'any' }
          : {}),
      };
    }
  });

  return merged;
}

export function areAdvancedRulesEqual(
  a: AdvancedFilterRules,
  b: AdvancedFilterRules
): boolean {
  const normA = normalizeAdvancedRules(a);
  const normB = normalizeAdvancedRules(b);
  return (Object.keys(DEFAULT_ADVANCED_RULES) as AdvancedFilterRuleKey[]).every(
    (key) => {
      const ra = normA[key];
      const rb = normB[key];
      if (key === 'containsDigit') {
        return (
          parseContainsDigits(ra.val).join(',') ===
          parseContainsDigits(rb.val).join(',')
        );
      }
      const va = ra.val.trim();
      const vb = rb.val.trim();
      if (va === '' && vb === '') return true;
      return (
        va === vb &&
        ra.op === rb.op &&
        (ra.scope ?? 'any') === (rb.scope ?? 'any')
      );
    }
  );
}

export function summarizeAdvancedRules(rules: AdvancedFilterRules): string {
  const entries = getActiveRuleEntries(rules);
  if (entries.length === 0) return 'Fără filtre active';
  return entries
    .map(([key]) => formatAdvancedRuleLabel(key, rules[key]))
    .join(' · ');
}

export function formatSearchMatchModeLabel(mode: SearchMatchMode): string {
  if (mode === 'min5') return '≥5';
  if (mode === 'min4') return '≥4';
  if (mode === 'min3') return '≥3';
  if (mode === 'min2') return '≥2';
  if (mode === 'any') return '≥1';
  return 'Toate';
}

export function formatEuroSearchMatchModeLabel(mode: EuroSearchMatchMode): string {
  if (mode === 'min2') return '≥2';
  if (mode === 'any') return '≥1';
  return 'Toate';
}

export function areNumberListsEqual(
  aNums: number[],
  aMode: SearchMatchMode,
  bNums: number[],
  bMode: SearchMatchMode,
  aEuros: number[] = [],
  aEuroMode: EuroSearchMatchMode = 'all',
  bEuros: number[] = [],
  bEuroMode: EuroSearchMatchMode = 'all',
  aL1Diffs: number[] = [],
  aL1Mode: SearchMatchMode = 'all',
  bL1Diffs: number[] = [],
  bL1Mode: SearchMatchMode = 'all',
  aEuroL1Diffs: number[] = [],
  aEuroL1Mode: EuroSearchMatchMode = 'all',
  bEuroL1Diffs: number[] = [],
  bEuroL1Mode: EuroSearchMatchMode = 'all',
  aL2Diffs: number[] = [],
  aL2Mode: SearchMatchMode = 'all',
  bL2Diffs: number[] = [],
  bL2Mode: SearchMatchMode = 'all',
  aEuroL2Diffs: number[] = [],
  bEuroL2Diffs: number[] = [],
  aL3Diffs: number[] = [],
  aL3Mode: SearchMatchMode = 'all',
  bL3Diffs: number[] = [],
  bL3Mode: SearchMatchMode = 'all',
  aL4Digits: number[] = [],
  aL4Mode: SearchMatchMode = 'all',
  bL4Digits: number[] = [],
  bL4Mode: SearchMatchMode = 'all',
  aHeader?: Partial<HeaderQuickFilters> | null,
  bHeader?: Partial<HeaderQuickFilters> | null
): boolean {
  const normA = [...new Set(aNums)].sort((x, y) => x - y);
  const normB = [...new Set(bNums)].sort((x, y) => x - y);
  if (normA.length !== normB.length) return false;
  if (!normA.every((n, idx) => n === normB[idx])) return false;
  if (normA.length > 1 && aMode !== bMode) return false;

  const normEA = [...new Set(aEuros)].sort((x, y) => x - y);
  const normEB = [...new Set(bEuros)].sort((x, y) => x - y);
  if (normEA.length !== normEB.length) return false;
  if (!normEA.every((n, idx) => n === normEB[idx])) return false;
  if (normEA.length > 1 && aEuroMode !== bEuroMode) return false;

  const normL1A = [...new Set(aL1Diffs)].sort((x, y) => x - y);
  const normL1B = [...new Set(bL1Diffs)].sort((x, y) => x - y);
  if (normL1A.length !== normL1B.length) return false;
  if (!normL1A.every((n, idx) => n === normL1B[idx])) return false;
  if (normL1A.length > 1 && aL1Mode !== bL1Mode) return false;

  const normEL1A = [...new Set(aEuroL1Diffs)].sort((x, y) => x - y);
  const normEL1B = [...new Set(bEuroL1Diffs)].sort((x, y) => x - y);
  if (normEL1A.length !== normEL1B.length) return false;
  if (!normEL1A.every((n, idx) => n === normEL1B[idx])) return false;
  if (normEL1A.length > 1 && aEuroL1Mode !== bEuroL1Mode) return false;

  const normL2A = [...new Set(aL2Diffs)].sort((x, y) => x - y);
  const normL2B = [...new Set(bL2Diffs)].sort((x, y) => x - y);
  if (normL2A.length !== normL2B.length) return false;
  if (!normL2A.every((n, idx) => n === normL2B[idx])) return false;
  if (normL2A.length > 1 && aL2Mode !== bL2Mode) return false;

  const normEL2A = [...new Set(aEuroL2Diffs)].sort((x, y) => x - y);
  const normEL2B = [...new Set(bEuroL2Diffs)].sort((x, y) => x - y);
  if (normEL2A.length !== normEL2B.length) return false;
  if (!normEL2A.every((n, idx) => n === normEL2B[idx])) return false;

  const normL3A = [...new Set(aL3Diffs)].sort((x, y) => x - y);
  const normL3B = [...new Set(bL3Diffs)].sort((x, y) => x - y);
  if (normL3A.length !== normL3B.length) return false;
  if (!normL3A.every((n, idx) => n === normL3B[idx])) return false;
  if (normL3A.length > 1 && aL3Mode !== bL3Mode) return false;

  const normL4A = [...new Set(aL4Digits)].sort((x, y) => x - y);
  const normL4B = [...new Set(bL4Digits)].sort((x, y) => x - y);
  if (normL4A.length !== normL4B.length) return false;
  if (!normL4A.every((n, idx) => n === normL4B[idx])) return false;
  const effL4ModeA = normL4A.length === 5 && aL4Mode === 'min5' ? 'all' : aL4Mode;
  const effL4ModeB = normL4B.length === 5 && bL4Mode === 'min5' ? 'all' : bL4Mode;
  if (normL4A.length > 1 && effL4ModeA !== effL4ModeB) return false;

  const ha = normalizeHeaderQuickFilters(aHeader);
  const hb = normalizeHeaderQuickFilters(bHeader);
  const headerKeys: Array<keyof HeaderQuickFilters> = [
    'piEvenCounts',
    'halvesLowCounts',
    'culoriCounts',
    'ppCounts',
    'piCounts',
    'ipCounts',
    'iiCounts',
  ];
  for (const hk of headerKeys) {
    if (ha[hk].length !== hb[hk].length) return false;
    if (!ha[hk].every((v, idx) => v === hb[hk][idx])) return false;
  }
  return true;
}

export interface GeneratorActiveRuleChip {
  key: string;
  label: string;
  clear: (cfg: GeneratorConfig) => GeneratorConfig;
}

export function clearGeneratorFilterRules(cfg: GeneratorConfig): GeneratorConfig {
  return {
    ...cfg,
    piRule: 'any',
    halfRule: 'any',
    colorsRule: 'any',
    euroRule: 'any',
    minPP: 0,
    minPI: 0,
    minIP: 0,
    minII: 0,
    l1Min: 0,
    l1Max: 9,
    l2Min: 1,
    l2Max: 49,
    l3Min: 0,
    l3Max: 9,
    minDistinctDigits: 0,
    maxDistinctDigits: 10,
    requiredDigits: [],
    excludedDigits: [],
    digitRules: {},
    excludeLatest: false,
    diverseSpread: true,
  };
}

export function getGeneratorActiveRuleChips(
  cfg: GeneratorConfig
): GeneratorActiveRuleChip[] {
  const chips: GeneratorActiveRuleChip[] = [];

  if (cfg.piRule !== 'any') {
    const label =
      cfg.piRule === 'balanced'
        ? 'P/I: 2P·3I / 3P·2I'
        : cfg.piRule === '2p3i'
        ? 'P/I: 2P·3I'
        : 'P/I: 3P·2I';
    chips.push({
      key: 'piRule',
      label,
      clear: (c) => ({ ...c, piRule: 'any' }),
    });
  }

  if (cfg.halfRule !== 'any') {
    chips.push({
      key: 'halfRule',
      label: 'Jumătăți: 2+3 / 3+2',
      clear: (c) => ({ ...c, halfRule: 'any' }),
    });
  }

  if (cfg.colorsRule !== 'any') {
    const label =
      cfg.colorsRule === '3or4' ? 'Culori: 3–4/4' : `Culori: ${cfg.colorsRule}/4`;
    chips.push({
      key: 'colorsRule',
      label,
      clear: (c) => ({ ...c, colorsRule: 'any' }),
    });
  }

  if ((cfg.minPP || 0) > 0) {
    chips.push({
      key: 'minPP',
      label: `PP ≥ ${cfg.minPP}`,
      clear: (c) => ({ ...c, minPP: 0 }),
    });
  }
  if ((cfg.minPI || 0) > 0) {
    chips.push({
      key: 'minPI',
      label: `PI ≥ ${cfg.minPI}`,
      clear: (c) => ({ ...c, minPI: 0 }),
    });
  }
  if ((cfg.minIP || 0) > 0) {
    chips.push({
      key: 'minIP',
      label: `IP ≥ ${cfg.minIP}`,
      clear: (c) => ({ ...c, minIP: 0 }),
    });
  }
  if ((cfg.minII || 0) > 0) {
    chips.push({
      key: 'minII',
      label: `II ≥ ${cfg.minII}`,
      clear: (c) => ({ ...c, minII: 0 }),
    });
  }

  if (cfg.euroRule !== 'any') {
    chips.push({
      key: 'euroRule',
      label: 'Euro: 1P·1I',
      clear: (c) => ({ ...c, euroRule: 'any' }),
    });
  }

  if (cfg.l1Min > 0 || cfg.l1Max < 9) {
    chips.push({
      key: 'l1',
      label: `L1: ${cfg.l1Min}–${cfg.l1Max}`,
      clear: (c) => ({ ...c, l1Min: 0, l1Max: 9 }),
    });
  }

  if (cfg.l2Min > 1 || cfg.l2Max < 49) {
    chips.push({
      key: 'l2',
      label: `L2: ${cfg.l2Min}–${cfg.l2Max}`,
      clear: (c) => ({ ...c, l2Min: 1, l2Max: 49 }),
    });
  }

  if (cfg.l3Min > 0 || cfg.l3Max < 9) {
    chips.push({
      key: 'l3',
      label: `L3: ${cfg.l3Min}–${cfg.l3Max}`,
      clear: (c) => ({ ...c, l3Min: 0, l3Max: 9 }),
    });
  }

  const minDig = cfg.minDistinctDigits ?? 0;
  const maxDig = cfg.maxDistinctDigits ?? 10;
  if (minDig > 0 || maxDig < 10) {
    chips.push({
      key: 'distinctDigits',
      label: `L4 prez.: ${minDig}–${maxDig}`,
      clear: (c) => ({ ...c, minDistinctDigits: 0, maxDistinctDigits: 10 }),
    });
  }

  const digitRuleEntries = Object.entries(cfg.digitRules ?? {})
    .map(([k, v]) => [Number(k), v] as const)
    .filter(([d, v]) => Number.isInteger(d) && d >= 0 && d <= 9 && Boolean(v))
    .sort(([a], [b]) => a - b);
  const customRuleDigits = new Set(digitRuleEntries.map(([d]) => d));

  const plainReq = (cfg.requiredDigits ?? []).filter((d) => !customRuleDigits.has(d));
  const plainExc = (cfg.excludedDigits ?? []).filter((d) => !customRuleDigits.has(d));

  if (plainReq.length > 0) {
    chips.push({
      key: 'requiredDigits',
      label: `Cifre +: ${plainReq.join(',')}`,
      clear: (c) => ({ ...c, requiredDigits: [] }),
    });
  }

  if (plainExc.length > 0) {
    chips.push({
      key: 'excludedDigits',
      label: `Cifre −: ${plainExc.join(',')}`,
      clear: (c) => ({ ...c, excludedDigits: [] }),
    });
  }

  for (const [digit, rule] of digitRuleEntries) {
    if (!rule) continue;
    chips.push({
      key: `digit_${digit}`,
      label: `Cifra ${digit} ${rule.op} ${rule.count}`,
      clear: (c) => setGeneratorDigitRule(c, digit, null),
    });
  }

  if (cfg.excludeLatest) {
    chips.push({
      key: 'excludeLatest',
      label: 'Fără ultima extragere',
      clear: (c) => ({ ...c, excludeLatest: false }),
    });
  }

  if (!cfg.diverseSpread) {
    chips.push({
      key: 'diverseSpread',
      label: 'Diversitate: Oricare',
      clear: (c) => ({ ...c, diverseSpread: true }),
    });
  }

  return chips;
}

export function applyGeneratorFilterRules(
  target: GeneratorConfig,
  source: GeneratorConfig
): GeneratorConfig {
  const norm = normalizeGeneratorConfig(source);
  return {
    ...target,
    piRule: norm.piRule,
    halfRule: norm.halfRule,
    colorsRule: norm.colorsRule,
    euroRule: norm.euroRule,
    minPP: norm.minPP,
    minPI: norm.minPI,
    minIP: norm.minIP,
    minII: norm.minII,
    l1Min: norm.l1Min,
    l1Max: norm.l1Max,
    l2Min: norm.l2Min,
    l2Max: norm.l2Max,
    l3Min: norm.l3Min,
    l3Max: norm.l3Max,
    minDistinctDigits: norm.minDistinctDigits,
    maxDistinctDigits: norm.maxDistinctDigits,
    excludedDigits: [...norm.excludedDigits],
    requiredDigits: [...norm.requiredDigits],
    digitRules: { ...(norm.digitRules ?? {}) },
    excludeLatest: norm.excludeLatest,
    diverseSpread: norm.diverseSpread,
  };
}

export function areGeneratorFilterRulesEqual(
  a: GeneratorConfig,
  b: GeneratorConfig
): boolean {
  const normA = normalizeGeneratorConfig(a);
  const normB = normalizeGeneratorConfig(b);
  return (
    normA.piRule === normB.piRule &&
    normA.halfRule === normB.halfRule &&
    normA.colorsRule === normB.colorsRule &&
    normA.euroRule === normB.euroRule &&
    normA.minPP === normB.minPP &&
    normA.minPI === normB.minPI &&
    normA.minIP === normB.minIP &&
    normA.minII === normB.minII &&
    normA.l1Min === normB.l1Min &&
    normA.l1Max === normB.l1Max &&
    normA.l2Min === normB.l2Min &&
    normA.l2Max === normB.l2Max &&
    normA.l3Min === normB.l3Min &&
    normA.l3Max === normB.l3Max &&
    normA.minDistinctDigits === normB.minDistinctDigits &&
    normA.maxDistinctDigits === normB.maxDistinctDigits &&
    normA.excludeLatest === normB.excludeLatest &&
    normA.diverseSpread === normB.diverseSpread &&
    serializeDigitRulesCanonical(normA) === serializeDigitRulesCanonical(normB)
  );
}

export function summarizeGeneratorFilterRules(cfg: GeneratorConfig): string {
  const chips = getGeneratorActiveRuleChips(cfg);
  if (chips.length === 0) return 'Fără filtre active';
  return chips.map((c) => c.label).join(' · ');
}


