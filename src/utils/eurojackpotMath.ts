import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  BacktestTier,
  Draw,
  DrawMetrics,
  EuroSearchMatchMode,
  FilterOperator,
  FilterRule,
  FilterScope,
  HeaderQuickFilters,
  L2StatFilters,
  LipiteFilterMode,
  NumberAnalysis,
  ParityCategory,
  PositionalFilters,
  SearchMatchMode,
} from '../types/eurojackpot';
export type {
  EuroSearchMatchMode,
  HeaderQuickFilters,
  L2StatFilters,
  LipiteFilterMode,
  PositionalFilters,
  SearchMatchMode,
};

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
    description: 'Ambele cifre pare (ex. 02, 20, 28, 46)',
    bgClass: 'bg-blue-600 text-white',
    textClass: 'text-blue-600 dark:text-blue-400',
    borderClass: 'border-blue-500/30',
    dotBgClass: 'bg-blue-600',
  },
  PI: {
    code: 'PI',
    label: 'Par · Impar',
    colorName: 'Verde',
    description: 'Prima cifră pară, a doua impară (ex. 01, 25, 47)',
    bgClass: 'bg-emerald-600 text-white',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    borderClass: 'border-emerald-500/30',
    dotBgClass: 'bg-emerald-600',
  },
  IP: {
    code: 'IP',
    label: 'Impar · Par',
    colorName: 'Violet',
    description: 'Prima cifră impară, a doua pară (ex. 12, 34, 50)',
    bgClass: 'bg-purple-600 text-white',
    textClass: 'text-purple-600 dark:text-purple-400',
    borderClass: 'border-purple-500/30',
    dotBgClass: 'bg-purple-600',
  },
  II: {
    code: 'II',
    label: 'Impar · Impar',
    colorName: 'Roșu',
    description: 'Ambele cifre impare (ex. 11, 19, 37)',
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
  ml1: { op: '>=', val: '' },
  ml2: { op: '>=', val: '' },
  ml3: { op: '>=', val: '' },
  ml4: { op: '>=', val: '' },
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
  l1P: { op: '>=', val: '' },
  l1I: { op: '>=', val: '' },
  l2: { op: '>=', val: '', scope: 'any' },
  l3: { op: '>=', val: '', scope: 'any' },
  euroL1: { op: '>=', val: '', scope: 'any' },
  euroL2: { op: '>=', val: '' },
  euroL3: { op: '>=', val: '' },
  l1Sum: { op: '>=', val: '' },
  l2Sum: { op: '>=', val: '' },
  l3Sum: { op: '>=', val: '' },
  l1Distinct: { op: '>=', val: '' },
  l2Distinct: { op: '>=', val: '' },
  l3Distinct: { op: '>=', val: '' },
  l2Min: { op: '>=', val: '' },
  l2Max: { op: '<=', val: '' },
  consecutivePairs: { op: '=', val: '' },
  leftGap: { op: '>=', val: '' },
  rightGap: { op: '>=', val: '' },
  marginBalance: { op: '<=', val: '' },
  distinctDigits: { op: '>=', val: '' },
  distinctAbs: { op: '>=', val: '' },
  absRoot: { op: '>=', val: '' },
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

export const ABS_VALUES_1_9 = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/**
 * Valoare absolută (rădăcină digitală / reducere teosofică) 1–9:
 * ex. 1, 10, 19, 28, 37, 46 -> 1; 50 -> 5; 11 -> 2; 12 -> 3.
 */
export function getAbsoluteValue(num: number): number {
  const n = Math.abs(Math.trunc(num));
  if (n === 0) return 0;
  return ((n - 1) % 9) + 1;
}

export const ABS_GROUPS_50: Record<number, number[]> = ABS_VALUES_1_9.reduce(
  (acc, v) => {
    acc[v] = [];
    for (let n = 1; n <= 50; n++) {
      if (getAbsoluteValue(n) === v) acc[v].push(n);
    }
    return acc;
  },
  {} as Record<number, number[]>
);

export const ABS_GROUPS_EURO: Record<number, number[]> = ABS_VALUES_1_9.reduce(
  (acc, v) => {
    acc[v] = [];
    for (let n = 1; n <= 12; n++) {
      if (getAbsoluteValue(n) === v) acc[v].push(n);
    }
    return acc;
  },
  {} as Record<number, number[]>
);

/**
 * First digit of a number for Line 3 (marginal transitions) WITHOUT leading zero for 1-9.
 * Note: PP/PI/IP/II parity classes and L1 intentionally retain leading zero via analyzeNumber().
 */
export function getMarginalStartDigit(num: number): number {
  return num < 10 ? num : Math.floor(num / 10);
}

/**
 * Line 3 marginal digit transition between two consecutive numbers:
 * |lastDigit(leftNum) - firstDigitWithoutLeadingZero(rightNum)|.
 */
export function getLine3Transition(leftNum: number, rightNum: number): number {
  return Math.abs((leftNum % 10) - getMarginalStartDigit(rightNum));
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
  const ml1Count = main.filter((n) => n <= 25 && n % 2 === 0).length;
  const ml2Count = main.filter((n) => n <= 25 && n % 2 !== 0).length;
  const ml3Count = main.filter((n) => n >= 26 && n % 2 === 0).length;
  const ml4Count = main.filter((n) => n >= 26 && n % 2 !== 0).length;

  const line1 = mainInfo.map((info) => info.digitDiff);
  const l1EvenCount = line1.filter((d) => d % 2 === 0).length;
  const l1OddCount = line1.length - l1EvenCount;
  const line2: number[] = [];
  const line3: number[] = [];

  for (let idx = 0; idx < 4; idx++) {
    line2.push(Math.abs(main[idx + 1] - main[idx]));
    line3.push(getLine3Transition(main[idx], main[idx + 1]));
  }

  const { digitCounts, distinctDigits, totalDigits } = getSingularDigitCounts(main);
  let bDigitSum = 0;
  for (let d = 1; d < 10; d++) {
    bDigitSum += digitCounts[d] * d;
  }

  const absValues = main.map(getAbsoluteValue);
  const euroAbsValues = euro.map(getAbsoluteValue);
  const absCounts = new Array<number>(10).fill(0);
  let absSum = 0;
  for (const v of absValues) {
    if (v >= 1 && v <= 9) {
      absCounts[v]++;
      absSum += v;
    }
  }
  let distinctAbs = 0;
  for (let v = 1; v <= 9; v++) {
    if (absCounts[v] > 0) distinctAbs++;
  }
  const absRoot = getAbsoluteValue(main.reduce((acc, n) => acc + n, 0));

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
    ml1Count,
    ml2Count,
    ml3Count,
    ml4Count,
    line1,
    l1EvenCount,
    l1OddCount,
    line2,
    line3,
    digitCounts,
    distinctDigits,
    totalDigits,
    bDigitSum,
    absValues,
    euroAbsValues,
    absCounts,
    distinctAbs,
    absSum,
    absRoot,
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

export const SCOPED_LINE_MAX_COUNTS: Partial<Record<AdvancedFilterRuleKey, number>> = {
  l1: 5,
  l2: 4,
  l3: 4,
  euroL1: 2,
};

export function isScopedLineRuleKey(key: AdvancedFilterRuleKey): boolean {
  return key in SCOPED_LINE_MAX_COUNTS;
}

export function getNormalizedLineMinCount(
  key: AdvancedFilterRuleKey,
  rule?: FilterRule
): number {
  const maxCount = SCOPED_LINE_MAX_COUNTS[key] ?? 1;
  if (!rule) return 1;
  if (rule.scope === 'all') return maxCount;
  const raw = rule.minCount;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(1, Math.min(maxCount, Math.floor(raw)));
  }
  return 1;
}

export function getActiveRuleEntries(
  rules: AdvancedFilterRules
): Array<
  [
    AdvancedFilterRuleKey,
    { op: FilterOperator; num: number; scope: FilterScope; minCount: number }
  ]
> {
  const active: Array<
    [
      AdvancedFilterRuleKey,
      { op: FilterOperator; num: number; scope: FilterScope; minCount: number }
    ]
  > = [];
  (Object.keys(DEFAULT_ADVANCED_RULES) as AdvancedFilterRuleKey[]).forEach((key) => {
    const rule = rules[key];
    const raw = rule?.val?.trim();
    if (!raw) return;

    if (key === 'containsDigit') {
      const digits = parseContainsDigits(raw);
      if (digits.length > 0) {
        active.push([key, { op: '=', num: digits[0], scope: 'any', minCount: 1 }]);
      }
      return;
    }

    const num = Number(raw);
    if (!Number.isNaN(num)) {
      const op: FilterOperator =
        rule.op === '=' || rule.op === '<=' || rule.op === '>='
          ? rule.op
          : '>=';
      const isScoped = isScopedLineRuleKey(key);
      const maxCount = SCOPED_LINE_MAX_COUNTS[key] ?? 1;
      const rawMin = isScoped ? getNormalizedLineMinCount(key, rule) : 1;
      const scope: FilterScope =
        isScoped && (rule.scope === 'all' || rawMin >= maxCount) ? 'all' : 'any';
      const minCount = isScoped ? (scope === 'all' ? maxCount : rawMin) : 1;
      active.push([key, { op, num, scope, minCount }]);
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
  ml1: 'ML1 Pare (1–25)',
  ml2: 'ML2 Impare (1–25)',
  ml3: 'ML3 Pare (26–50)',
  ml4: 'ML4 Impare (26–50)',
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
  l1P: 'dP (L1 Pare)',
  l1I: 'dI (L1 Impare)',
  l2: 'L2',
  l3: 'L3',
  euroL1: 'L1 Euro',
  euroL2: 'L2 Euro',
  euroL3: 'L3 Euro',
  l1Sum: 'Suma L1',
  l2Sum: 'Anvergură (ΣL2)',
  l3Sum: 'Suma L3',
  l1Distinct: 'Unice L1',
  l2Distinct: 'Unice L2',
  l3Distinct: 'Unice L3',
  l2Min: 'Pas min L2',
  l2Max: 'Gol max L2',
  consecutivePairs: 'Bile lipite',
  leftGap: 'Gol stânga',
  rightGap: 'Gol dreapta',
  marginBalance: 'Echilibru margini',
  distinctDigits: 'Cifre 0–9',
  distinctAbs: 'VA Prezente',
  absRoot: 'Răd. Σ (VA)',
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
  const isLine = isScopedLineRuleKey(key);
  let scopeTag = '';
  if (isLine) {
    const maxCount = SCOPED_LINE_MAX_COUNTS[key] ?? 1;
    const minCount = getNormalizedLineMinCount(key, rule);
    scopeTag = rule.scope === 'all' || minCount >= maxCount ? ' (Toate)' : ` (≥${minCount})`;
  }
  return `${base}${scopeTag} ${rule.op} ${rule.val.trim()}`;
}

function matchesScopedValues(
  values: number[],
  op: FilterOperator,
  num: number,
  scope: FilterScope,
  minCount: number
): boolean {
  const needed = scope === 'all' ? values.length : Math.max(1, Math.min(values.length, minCount));
  let matched = 0;
  for (let idx = 0; idx < values.length; idx++) {
    if (compareOp(values[idx], op, num)) {
      matched++;
      if (matched >= needed) return true;
    }
  }
  return false;
}

export function matchesAdvancedRules(draw: Draw, rules: AdvancedFilterRules): boolean {
  const entries = getActiveRuleEntries(rules);
  if (entries.length === 0) return true;

  const m = getDrawMetrics(draw);
  for (const [key, { op, num, scope, minCount }] of entries) {
    if (key === 'l1') {
      if (!matchesScopedValues(m.line1, op, num, scope, minCount)) return false;
    } else if (key === 'l2') {
      if (!matchesScopedValues(m.line2, op, num, scope, minCount)) return false;
    } else if (key === 'l3') {
      if (!matchesScopedValues(m.line3, op, num, scope, minCount)) return false;
    } else if (key === 'euroL1') {
      const euroL1 = m.euroInfo.map((info) => info.digitDiff);
      if (!matchesScopedValues(euroL1, op, num, scope, minCount)) return false;
    } else if (key === 'euroL2') {
      const diff = Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0]);
      if (!compareOp(diff, op, num)) return false;
    } else if (key === 'euroL3') {
      const diff = getLine3Transition(draw.euroNumbers[0], draw.euroNumbers[1]);
      if (!compareOp(diff, op, num)) return false;
    } else if (key === 'l1Sum') {
      const sum = m.line1.reduce((a, b) => a + b, 0);
      if (!compareOp(sum, op, num)) return false;
    } else if (key === 'l2Sum') {
      const sum = m.line2.reduce((a, b) => a + b, 0);
      if (!compareOp(sum, op, num)) return false;
    } else if (key === 'l3Sum') {
      const sum = m.line3.reduce((a, b) => a + b, 0);
      if (!compareOp(sum, op, num)) return false;
    } else if (key === 'l1Distinct') {
      if (!compareOp(new Set(m.line1).size, op, num)) return false;
    } else if (key === 'l1P') {
      if (!compareOp(m.l1EvenCount, op, num)) return false;
    } else if (key === 'l1I') {
      if (!compareOp(m.l1OddCount, op, num)) return false;
    } else if (key === 'l2Distinct') {
      if (!compareOp(new Set(m.line2).size, op, num)) return false;
    } else if (key === 'l3Distinct') {
      if (!compareOp(new Set(m.line3).size, op, num)) return false;
    } else if (key === 'l2Min') {
      const minGap = m.line2.length > 0 ? Math.min(...m.line2) : 0;
      if (!compareOp(minGap, op, num)) return false;
    } else if (key === 'l2Max') {
      const maxGap = m.line2.length > 0 ? Math.max(...m.line2) : 0;
      if (!compareOp(maxGap, op, num)) return false;
    } else if (key === 'consecutivePairs') {
      const pairs = m.line2.filter((g) => g === 1).length;
      if (!compareOp(pairs, op, num)) return false;
    } else if (key === 'leftGap') {
      const left = draw.mainNumbers[0] - 1;
      if (!compareOp(left, op, num)) return false;
    } else if (key === 'rightGap') {
      const right = 50 - draw.mainNumbers[draw.mainNumbers.length - 1];
      if (!compareOp(right, op, num)) return false;
    } else if (key === 'marginBalance') {
      const left = draw.mainNumbers[0] - 1;
      const right = 50 - draw.mainNumbers[draw.mainNumbers.length - 1];
      if (!compareOp(Math.abs(left - right), op, num)) return false;
    } else if (key === 'low') {
      if (!compareOp(m.lowCount, op, num)) return false;
    } else if (key === 'high') {
      if (!compareOp(m.highCount, op, num)) return false;
    } else if (key === 'ml1') {
      if (!compareOp(m.ml1Count, op, num)) return false;
    } else if (key === 'ml2') {
      if (!compareOp(m.ml2Count, op, num)) return false;
    } else if (key === 'ml3') {
      if (!compareOp(m.ml3Count, op, num)) return false;
    } else if (key === 'ml4') {
      if (!compareOp(m.ml4Count, op, num)) return false;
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
    } else if (key === 'distinctAbs') {
      if (!compareOp(m.distinctAbs, op, num)) return false;
    } else if (key === 'absRoot') {
      if (!compareOp(m.absRoot, op, num)) return false;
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

export function parseAbsValues(rawText: string): number[] {
  if (!rawText.trim()) return [];
  const parts = rawText.split(/[\s,;.\-/]+/);
  const seen = new Set<number>();
  for (const p of parts) {
    if (!/^\d+$/.test(p)) continue;
    const n = parseInt(p, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 9) {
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
  mode: SearchMatchMode = 'all',
  exactSet: boolean = false
): boolean {
  if (searchDigits.length === 0) return true;
  const digitCounts = getDrawMetrics(draw).digitCounts;
  if (exactSet) {
    const allowed = new Set(searchDigits);
    for (let d = 0; d <= 9; d++) {
      const present = (digitCounts[d] ?? 0) > 0;
      if (allowed.has(d) !== present) return false;
    }
    return true;
  }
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

export function matchesMainAbsValues(
  draw: Draw,
  searchAbs: number[],
  mode: SearchMatchMode = 'all',
  exactSet: boolean = false
): boolean {
  if (searchAbs.length === 0) return true;
  const absCounts = getDrawMetrics(draw).absCounts;
  if (exactSet) {
    const allowed = new Set(searchAbs);
    for (let v = 1; v <= 9; v++) {
      const present = (absCounts[v] ?? 0) > 0;
      if (allowed.has(v) !== present) return false;
    }
    return true;
  }
  if (searchAbs.length === 1) {
    return (absCounts[searchAbs[0]] ?? 0) > 0;
  }
  let hits = 0;
  for (const v of searchAbs) {
    if ((absCounts[v] ?? 0) > 0) hits++;
  }
  if (mode === 'any') return hits >= 1;
  if (mode === 'min2') return hits >= Math.min(2, searchAbs.length);
  if (mode === 'min3') return hits >= Math.min(3, searchAbs.length);
  if (mode === 'min4') return hits >= Math.min(4, searchAbs.length);
  if (mode === 'min5') return hits >= Math.min(5, searchAbs.length);
  return hits === searchAbs.length;
}

export const DEFAULT_POSITIONAL_FILTERS: PositionalFilters = {
  main: [null, null, null, null, null],
  euro: [null, null],
  line1: [null, null, null, null, null],
  euroLine1: [null, null],
  line2: [null, null, null, null],
  euroLine2: [null],
  line3: [null, null, null, null],
};

function normalizePosSlotArray(
  raw: unknown,
  length: number,
  min: number,
  max: number
): Array<number | null> {
  const out: Array<number | null> = Array(length).fill(null);
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i < length; i++) {
    const v = raw[i];
    if (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max) {
      out[i] = v;
    }
  }
  return out;
}

export function normalizePositionalFilters(
  raw?: Partial<PositionalFilters> | null
): PositionalFilters {
  if (!raw || typeof raw !== 'object') {
    return {
      main: [null, null, null, null, null],
      euro: [null, null],
      line1: [null, null, null, null, null],
      euroLine1: [null, null],
      line2: [null, null, null, null],
      euroLine2: [null],
      line3: [null, null, null, null],
    };
  }
  return {
    main: normalizePosSlotArray(raw.main, 5, 1, 50),
    euro: normalizePosSlotArray(raw.euro, 2, 1, 12),
    line1: normalizePosSlotArray(raw.line1, 5, 0, 9),
    euroLine1: normalizePosSlotArray(raw.euroLine1, 2, 0, 9),
    line2: normalizePosSlotArray(raw.line2, 4, 1, 49),
    euroLine2: normalizePosSlotArray(raw.euroLine2, 1, 1, 11),
    line3: normalizePosSlotArray(raw.line3, 4, 0, 9),
  };
}

export function hasActivePositionalFilters(
  pos?: Partial<PositionalFilters> | null
): boolean {
  if (!pos) return false;
  const groups = [
    pos.main,
    pos.euro,
    pos.line1,
    pos.euroLine1,
    pos.line2,
    pos.euroLine2,
    pos.line3,
  ];
  return groups.some((arr) => Array.isArray(arr) && arr.some((v) => v !== null));
}

export function formatPositionalSlotsLabel(slots: Array<number | null>): string {
  return slots.map((v) => (v === null ? '_' : String(v))).join('·');
}

export function matchesPositionalFilters(
  draw: Draw,
  pos?: Partial<PositionalFilters> | null
): boolean {
  if (!hasActivePositionalFilters(pos)) return true;
  const norm = normalizePositionalFilters(pos);

  for (let i = 0; i < 5; i++) {
    if (norm.main[i] !== null && draw.mainNumbers[i] !== norm.main[i]) {
      return false;
    }
  }
  for (let i = 0; i < 2; i++) {
    if (norm.euro[i] !== null && draw.euroNumbers[i] !== norm.euro[i]) {
      return false;
    }
  }

  const m = getDrawMetrics(draw);
  for (let i = 0; i < 5; i++) {
    if (norm.line1[i] !== null && m.line1[i] !== norm.line1[i]) {
      return false;
    }
  }
  for (let i = 0; i < 2; i++) {
    if (
      norm.euroLine1[i] !== null &&
      m.euroInfo[i]?.digitDiff !== norm.euroLine1[i]
    ) {
      return false;
    }
  }
  for (let i = 0; i < 4; i++) {
    if (norm.line2[i] !== null && m.line2[i] !== norm.line2[i]) {
      return false;
    }
  }
  if (
    norm.euroLine2[0] !== null &&
    Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0]) !== norm.euroLine2[0]
  ) {
    return false;
  }
  for (let i = 0; i < 4; i++) {
    if (norm.line3[i] !== null && m.line3[i] !== norm.line3[i]) {
      return false;
    }
  }
  return true;
}

export const DEFAULT_L2_STAT_FILTERS: L2StatFilters = {
  spanMin: null,
  spanMax: null,
  minLow: null,
  minHigh: null,
  maxLow: null,
  maxHigh: null,
  lipiteMode: 'all',
};

function normalizeOptionalBound(
  raw: unknown,
  minAllowed: number,
  maxAllowed: number
): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const intVal = Math.round(n);
  if (intVal < minAllowed || intVal > maxAllowed) {
    return Math.max(minAllowed, Math.min(maxAllowed, intVal));
  }
  return intVal;
}

export function normalizeL2StatFilters(
  raw?: Partial<L2StatFilters> | null
): L2StatFilters {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_L2_STAT_FILTERS };
  }
  const lipiteMode: LipiteFilterMode =
    raw.lipiteMode === '0' ||
    raw.lipiteMode === '1' ||
    raw.lipiteMode === '2' ||
    raw.lipiteMode === '0-1'
      ? raw.lipiteMode
      : 'all';
  return {
    spanMin: normalizeOptionalBound(raw.spanMin, 4, 49),
    spanMax: normalizeOptionalBound(raw.spanMax, 4, 49),
    minLow: normalizeOptionalBound(raw.minLow, 1, 49),
    minHigh: normalizeOptionalBound(raw.minHigh, 1, 49),
    maxLow: normalizeOptionalBound(raw.maxLow, 1, 49),
    maxHigh: normalizeOptionalBound(raw.maxHigh, 1, 49),
    lipiteMode,
  };
}

export function hasActiveL2StatFilters(
  f?: Partial<L2StatFilters> | null
): boolean {
  if (!f) return false;
  return (
    f.spanMin !== null && f.spanMin !== undefined ||
    f.spanMax !== null && f.spanMax !== undefined ||
    f.minLow !== null && f.minLow !== undefined ||
    f.minHigh !== null && f.minHigh !== undefined ||
    f.maxLow !== null && f.maxLow !== undefined ||
    f.maxHigh !== null && f.maxHigh !== undefined ||
    (f.lipiteMode !== undefined && f.lipiteMode !== 'all')
  );
}

export function matchesLipiteMode(pairs: number, mode: LipiteFilterMode): boolean {
  if (mode === 'all') return true;
  if (mode === '0') return pairs === 0;
  if (mode === '1') return pairs === 1;
  if (mode === '2') return pairs === 2;
  if (mode === '0-1') return pairs === 0 || pairs === 1;
  return true;
}

export function matchesL2StatFilters(
  draw: Draw,
  filters?: Partial<L2StatFilters> | null
): boolean {
  if (!hasActiveL2StatFilters(filters)) return true;
  const f = normalizeL2StatFilters(filters);
  const m = getDrawMetrics(draw);
  if (m.line2.length < 4) return false;
  const span = m.line2[0] + m.line2[1] + m.line2[2] + m.line2[3];
  if (f.spanMin !== null && span < f.spanMin) return false;
  if (f.spanMax !== null && span > f.spanMax) return false;
  const l2Min = Math.min(...m.line2);
  if (f.minLow !== null && l2Min < f.minLow) return false;
  if (f.minHigh !== null && l2Min > f.minHigh) return false;
  const l2Max = Math.max(...m.line2);
  if (f.maxLow !== null && l2Max < f.maxLow) return false;
  if (f.maxHigh !== null && l2Max > f.maxHigh) return false;
  const lipite = m.line2.filter((g) => g === 1).length;
  if (!matchesLipiteMode(lipite, f.lipiteMode)) return false;
  return true;
}

export const DEFAULT_HEADER_QUICK_FILTERS: HeaderQuickFilters = {
  piEvenCounts: [],
  halvesLowCounts: [],
  culoriCounts: [],
  ppCounts: [],
  piCounts: [],
  ipCounts: [],
  iiCounts: [],
  l1Sums: [],
  l2Sums: [],
  l3Sums: [],
  l1Uniques: [],
  l2Uniques: [],
  l3Uniques: [],
  bDigitSums: [],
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
      l1Sums: [],
      l2Sums: [],
      l3Sums: [],
      l1Uniques: [],
      l2Uniques: [],
      l3Uniques: [],
      bDigitSums: [],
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
    l1Sums: normalizeCountArray(raw.l1Sums, 0, 45),
    l2Sums: normalizeCountArray(raw.l2Sums, 4, 49),
    l3Sums: normalizeCountArray(raw.l3Sums, 0, 36),
    l1Uniques: normalizeCountArray(raw.l1Uniques, 1, 5),
    l2Uniques: normalizeCountArray(raw.l2Uniques, 1, 4),
    l3Uniques: normalizeCountArray(raw.l3Uniques, 1, 4),
    bDigitSums: normalizeCountArray(raw.bDigitSums, 9, 59),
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
    (filters.iiCounts?.length ?? 0) > 0 ||
    (filters.l1Sums?.length ?? 0) > 0 ||
    (filters.l2Sums?.length ?? 0) > 0 ||
    (filters.l3Sums?.length ?? 0) > 0 ||
    (filters.l1Uniques?.length ?? 0) > 0 ||
    (filters.l2Uniques?.length ?? 0) > 0 ||
    (filters.l3Uniques?.length ?? 0) > 0 ||
    (filters.bDigitSums?.length ?? 0) > 0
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
  if (norm.l1Sums.length > 0) {
    const l1Sum = m.line1.reduce((acc, v) => acc + v, 0);
    if (!norm.l1Sums.includes(l1Sum)) return false;
  }
  if (norm.l2Sums.length > 0) {
    const l2Sum = m.line2.reduce((acc, v) => acc + v, 0);
    if (!norm.l2Sums.includes(l2Sum)) return false;
  }
  if (norm.l3Sums.length > 0) {
    const l3Sum = m.line3.reduce((acc, v) => acc + v, 0);
    if (!norm.l3Sums.includes(l3Sum)) return false;
  }
  if (norm.l1Uniques.length > 0) {
    if (!norm.l1Uniques.includes(new Set(m.line1).size)) return false;
  }
  if (norm.l2Uniques.length > 0) {
    if (!norm.l2Uniques.includes(new Set(m.line2).size)) return false;
  }
  if (norm.l3Uniques.length > 0) {
    if (!norm.l3Uniques.includes(new Set(m.line3).size)) return false;
  }
  if (norm.bDigitSums.length > 0 && !norm.bDigitSums.includes(m.bDigitSum)) {
    return false;
  }
  return true;
}

export type ComboExportFormat = 'detailed' | 'simple';

export function formatCombosExportText(
  combos: Draw[],
  format: ComboExportFormat = 'detailed'
): string {
  return combos
    .map((c) =>
      format === 'simple'
        ? `${c.mainNumbers.join(' ')} + ${c.euroNumbers.join(' ')}`
        : `${c.date}: ${c.mainNumbers.join(' - ')} + Euro ${c.euroNumbers.join(' - ')}`
    )
    .join('\n');
}

export function getCombosMaxHistoricalOverlaps(
  combos: Draw[],
  historicalDraws: Draw[]
): number[] {
  if (combos.length === 0 || historicalDraws.length === 0) {
    return combos.map(() => 0);
  }
  const histSets = historicalDraws.map((d) => new Set(d.mainNumbers));
  return combos.map((combo) => {
    let best = 0;
    for (const hSet of histSets) {
      let overlap = 0;
      for (const n of combo.mainNumbers) {
        if (hSet.has(n)) overlap++;
      }
      if (overlap > best) best = overlap;
      if (best === 5) break;
    }
    return best;
  });
}

export function getComboMaxHistoricalOverlap(
  combo: Draw,
  historicalDraws: Draw[]
): number {
  return getCombosMaxHistoricalOverlaps([combo], historicalDraws)[0] ?? 0;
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

  for (const combo of combos) {
    for (const n of combo.mainNumbers) uniqueMain.add(n);
    for (const e of combo.euroNumbers) uniqueEuro.add(e);
  }

  const overlaps = getCombosMaxHistoricalOverlaps(combos, historicalDraws);
  let maxHistOverlap = 0;
  for (const ov of overlaps) {
    if (ov > maxHistOverlap) maxHistOverlap = ov;
  }

  return {
    uniqueMainCount: uniqueMain.size,
    uniqueEuroCount: uniqueEuro.size,
    maxHistOverlap,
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

export interface CutoffSliceResult {
  scopedDraws: Draw[];
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  cutoffIndex: number;
  cutoffDrawNumber: number;
}

export function sliceDrawsUpToCutoff(
  allDraws: Draw[],
  cutoffDate: string
): CutoffSliceResult {
  if (allDraws.length === 0) {
    return {
      scopedDraws: [],
      cutoffDraw: null,
      nextTargetDraw: null,
      cutoffIndex: 0,
      cutoffDrawNumber: 0,
    };
  }
  if (!cutoffDate || cutoffDate === 'latest') {
    return {
      scopedDraws: allDraws,
      cutoffDraw: allDraws[0],
      nextTargetDraw: null,
      cutoffIndex: 0,
      cutoffDrawNumber: allDraws.length,
    };
  }
  const idx = allDraws.findIndex((d) => d.date === cutoffDate);
  if (idx <= 0) {
    return {
      scopedDraws: allDraws,
      cutoffDraw: allDraws[0],
      nextTargetDraw: null,
      cutoffIndex: 0,
      cutoffDrawNumber: allDraws.length,
    };
  }
  return {
    scopedDraws: allDraws.slice(idx),
    cutoffDraw: allDraws[idx],
    nextTargetDraw: allDraws[idx - 1] ?? null,
    cutoffIndex: idx,
    cutoffDrawNumber: allDraws.length - idx,
  };
}

export interface TargetComboEvaluation {
  mainMatches: number;
  euroMatches: number;
  tier: BacktestTier | null;
  pattern: string;
}

export function evaluateComboAgainstTarget(
  combo: Draw,
  target: Draw
): TargetComboEvaluation {
  const mainSet = new Set(target.mainNumbers);
  const euroSet = new Set(target.euroNumbers);
  let mainMatches = 0;
  for (const n of combo.mainNumbers) {
    if (mainSet.has(n)) mainMatches++;
  }
  let euroMatches = 0;
  for (const e of combo.euroNumbers) {
    if (euroSet.has(e)) euroMatches++;
  }
  const tier = evaluateEurojackpotTier(mainMatches, euroMatches);
  return {
    mainMatches,
    euroMatches,
    tier,
    pattern: `${mainMatches}+${euroMatches}`,
  };
}

export function parseLiveDrawInput(raw: string): {
  main: number[];
  euro: number[];
} {
  const trimmed = raw.trim();
  if (!trimmed) return { main: [], euro: [] };

  const sepIdx = trimmed.search(/[+/]/);
  if (sepIdx !== -1) {
    const leftPart = trimmed.slice(0, sepIdx);
    const rightPart = trimmed.slice(sepIdx + 1);
    const main: number[] = [];
    const mainSeen = new Set<number>();
    for (const m of leftPart.match(/\d+/g) ?? []) {
      const n = Number(m);
      if (n >= 1 && n <= 50 && !mainSeen.has(n)) {
        mainSeen.add(n);
        main.push(n);
        if (main.length === 5) break;
      }
    }
    const euro: number[] = [];
    const euroSeen = new Set<number>();
    for (const m of rightPart.match(/\d+/g) ?? []) {
      const n = Number(m);
      if (n >= 1 && n <= 12 && !euroSeen.has(n)) {
        euroSeen.add(n);
        euro.push(n);
        if (euro.length === 2) break;
      }
    }
    return {
      main: main.sort((a, b) => a - b),
      euro: euro.sort((a, b) => a - b),
    };
  }

  const main: number[] = [];
  const mainSeen = new Set<number>();
  const euro: number[] = [];
  const euroSeen = new Set<number>();
  for (const m of trimmed.match(/\d+/g) ?? []) {
    const n = Number(m);
    if (main.length < 5) {
      if (n >= 1 && n <= 50 && !mainSeen.has(n)) {
        mainSeen.add(n);
        main.push(n);
      }
    } else if (euro.length < 2) {
      if (n >= 1 && n <= 12 && !euroSeen.has(n)) {
        euroSeen.add(n);
        euro.push(n);
      }
    } else {
      break;
    }
  }
  return {
    main: main.sort((a, b) => a - b),
    euro: euro.sort((a, b) => a - b),
  };
}

export interface LiveBatchEvaluationResult {
  evaluations: TargetComboEvaluation[];
  bestScore: number;
  bestIndex: number;
  bestPattern: string;
  bestTier: BacktestTier | null;
  bestCount: number;
  winningCount: number;
  isCompleteDraw: boolean;
  tierBreakdown: Array<{ tier: BacktestTier; pattern: string; count: number }>;
}

export function evaluateLiveSelectionAgainstCombos(
  combos: Draw[],
  liveMain: number[],
  liveEuro: number[]
): LiveBatchEvaluationResult {
  const mainSet = new Set(liveMain);
  const euroSet = new Set(liveEuro);
  const isCompleteDraw = liveMain.length === 5 && liveEuro.length === 2;

  const evaluations: TargetComboEvaluation[] = [];
  const tierCounts = new Map<BacktestTier, number>();
  let bestScore = -1;
  let bestIndex = -1;
  let bestPattern = '0+0';
  let bestTier: BacktestTier | null = null;
  let bestCount = 0;
  let winningCount = 0;

  for (let i = 0; i < combos.length; i++) {
    const c = combos[i];
    let mainMatches = 0;
    for (const n of c.mainNumbers) {
      if (mainSet.has(n)) mainMatches++;
    }
    let euroMatches = 0;
    for (const e of c.euroNumbers) {
      if (euroSet.has(e)) euroMatches++;
    }
    const tier = evaluateEurojackpotTier(mainMatches, euroMatches);
    const pattern = `${mainMatches}+${euroMatches}`;
    const ev: TargetComboEvaluation = { mainMatches, euroMatches, tier, pattern };
    evaluations.push(ev);

    if (tier !== null) {
      winningCount++;
      tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + 1);
    }

    const score = mainMatches * 10 + euroMatches;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
      bestPattern = pattern;
      bestTier = tier;
      bestCount = 1;
    } else if (score === bestScore) {
      bestCount++;
    }
  }

  const tierBreakdown: Array<{ tier: BacktestTier; pattern: string; count: number }> = [];
  for (const def of EUROJACKPOT_PRIZE_TIERS) {
    const count = tierCounts.get(def.tier) ?? 0;
    if (count > 0) {
      tierBreakdown.push({ tier: def.tier, pattern: def.pattern, count });
    }
  }

  return {
    evaluations,
    bestScore,
    bestIndex,
    bestPattern,
    bestTier,
    bestCount,
    winningCount,
    isCompleteDraw,
    tierBreakdown,
  };
}

export interface MatrixTargetEvaluation {
  top10HotNumbers: number[];
  top10DueNumbers: number[];
  top3HotDigits: number[];
  top3DueDigits: number[];
  hotMainHits: number[];
  dueMainHits: number[];
  hotDigitHits: number[];
  dueDigitHits: number[];
}

export function evaluateMatrixAgainstTarget(
  draws: Draw[],
  target: Draw
): MatrixTargetEvaluation {
  const freq = Array<number>(51).fill(0);
  const lastSeen = Array<number>(51).fill(Infinity);
  const digitFreq = Array<number>(10).fill(0);
  const digitLastSeen = Array<number>(10).fill(Infinity);

  draws.forEach((d, idx) => {
    d.mainNumbers.forEach((n) => {
      if (n >= 1 && n <= 50) {
        freq[n]++;
        if (lastSeen[n] === Infinity) lastSeen[n] = idx;
      }
    });
    const { digitCounts } = getSingularDigitCounts(d.mainNumbers);
    for (let dig = 0; dig <= 9; dig++) {
      const cnt = digitCounts[dig] ?? 0;
      if (cnt > 0) {
        digitFreq[dig] += cnt;
        if (digitLastSeen[dig] === Infinity) digitLastSeen[dig] = idx;
      }
    }
  });

  const all50 = Array.from({ length: 50 }, (_, i) => i + 1);
  const top10HotNumbers = [...all50]
    .sort((a, b) => freq[b] - freq[a] || a - b)
    .slice(0, 10);
  const top10DueNumbers = [...all50]
    .sort((a, b) => {
      const ga = lastSeen[a] === Infinity ? 99999 : lastSeen[a];
      const gb = lastSeen[b] === Infinity ? 99999 : lastSeen[b];
      return gb - ga || a - b;
    })
    .slice(0, 10);

  const all10Digits = Array.from({ length: 10 }, (_, i) => i);
  const top3HotDigits = [...all10Digits]
    .sort((a, b) => digitFreq[b] - digitFreq[a] || a - b)
    .slice(0, 3);
  const top3DueDigits = [...all10Digits]
    .sort((a, b) => {
      const ga = digitLastSeen[a] === Infinity ? 99999 : digitLastSeen[a];
      const gb = digitLastSeen[b] === Infinity ? 99999 : digitLastSeen[b];
      return gb - ga || a - b;
    })
    .slice(0, 3);

  const hotSet = new Set(top10HotNumbers);
  const dueSet = new Set(top10DueNumbers);
  const hotDigitSet = new Set(top3HotDigits);
  const dueDigitSet = new Set(top3DueDigits);

  const targetDigits: number[] = [];
  const targetDigitCounts = getSingularDigitCounts(target.mainNumbers).digitCounts;
  for (let dig = 0; dig <= 9; dig++) {
    if ((targetDigitCounts[dig] ?? 0) > 0) targetDigits.push(dig);
  }

  return {
    top10HotNumbers,
    top10DueNumbers,
    top3HotDigits,
    top3DueDigits,
    hotMainHits: target.mainNumbers.filter((n) => hotSet.has(n)),
    dueMainHits: target.mainNumbers.filter((n) => dueSet.has(n)),
    hotDigitHits: targetDigits.filter((d) => hotDigitSet.has(d)),
    dueDigitHits: targetDigits.filter((d) => dueDigitSet.has(d)),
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
      const isScoped = isScopedLineRuleKey(key);
      let scopeFields: { scope?: FilterScope; minCount?: number } = {};
      if (isScoped) {
        const maxCount = SCOPED_LINE_MAX_COUNTS[key] ?? 1;
        const parsedMin =
          typeof rec.minCount === 'number' && Number.isFinite(rec.minCount)
            ? Math.max(1, Math.min(maxCount, Math.floor(rec.minCount)))
            : 1;
        const isAll = rec.scope === 'all' || parsedMin >= maxCount;
        scopeFields = isAll
          ? { scope: 'all' }
          : parsedMin > 1
            ? { scope: 'any', minCount: parsedMin }
            : { scope: 'any' };
      }
      merged[key] = {
        ...DEFAULT_ADVANCED_RULES[key],
        op:
          rec.op === '=' || rec.op === '<=' || rec.op === '>='
            ? (rec.op as FilterOperator)
            : DEFAULT_ADVANCED_RULES[key].op,
        val: typeof rec.val === 'string' ? rec.val : '',
        ...scopeFields,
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
      const scopeMatch = isScopedLineRuleKey(key)
        ? (ra.scope ?? 'any') === (rb.scope ?? 'any') &&
          getNormalizedLineMinCount(key, ra) === getNormalizedLineMinCount(key, rb)
        : true;
      return va === vb && ra.op === rb.op && scopeMatch;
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
  bHeader?: Partial<HeaderQuickFilters> | null,
  aPos?: Partial<PositionalFilters> | null,
  bPos?: Partial<PositionalFilters> | null,
  aL4Exact: boolean = false,
  bL4Exact: boolean = false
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
  if (normL4A.length > 0 && aL4Exact !== bL4Exact) return false;
  const effL4ModeA = normL4A.length === 5 && aL4Mode === 'min5' ? 'all' : aL4Mode;
  const effL4ModeB = normL4B.length === 5 && bL4Mode === 'min5' ? 'all' : bL4Mode;
  if (!aL4Exact && normL4A.length > 1 && effL4ModeA !== effL4ModeB) return false;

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
    'l1Sums',
    'l2Sums',
    'l3Sums',
    'l1Uniques',
    'l2Uniques',
    'l3Uniques',
    'bDigitSums',
  ];
  for (const hk of headerKeys) {
    if (ha[hk].length !== hb[hk].length) return false;
    if (!ha[hk].every((v, idx) => v === hb[hk][idx])) return false;
  }

  const pa = normalizePositionalFilters(aPos);
  const pb = normalizePositionalFilters(bPos);
  const posKeys: Array<keyof PositionalFilters> = [
    'main',
    'euro',
    'line1',
    'euroLine1',
    'line2',
    'euroLine2',
    'line3',
  ];
  for (const pk of posKeys) {
    if (!pa[pk].every((v, idx) => v === pb[pk][idx])) return false;
  }
  return true;
}

export function shouldAutoEnableLine4Exact(
  nextDigits: number[],
  drawPresentDigits?: number[]
): boolean {
  if (nextDigits.length < 2) return false;
  if (!drawPresentDigits || drawPresentDigits.length === 0) return false;
  return (
    drawPresentDigits.every((d) => nextDigits.includes(d)) &&
    nextDigits.every((d) => drawPresentDigits.includes(d))
  );
}

export interface FixModeConvertibleState {
  searchNumber: string;
  searchMatchMode: SearchMatchMode;
  searchEuro: string;
  euroMatchMode: EuroSearchMatchMode;
  searchLine1: string;
  line1MatchMode: SearchMatchMode;
  searchEuroLine1: string;
  euroLine1MatchMode: EuroSearchMatchMode;
  searchLine2: string;
  line2MatchMode: SearchMatchMode;
  searchEuroLine2: string;
  searchLine3: string;
  line3MatchMode: SearchMatchMode;
  searchLine4: string;
  line4MatchMode: SearchMatchMode;
  line4Exact: boolean;
  posFilters: PositionalFilters;
}

function pruneSlotArray(
  slots: Array<number | null>,
  validValues: number[]
): Array<number | null> {
  const validSet = new Set(validValues);
  return slots.map((v) => (v !== null && validSet.has(v) ? v : null));
}

export function prunePositionalMemory(
  remembered: PositionalFilters,
  state: Pick<
    FixModeConvertibleState,
    | 'searchNumber'
    | 'searchEuro'
    | 'searchLine1'
    | 'searchEuroLine1'
    | 'searchLine2'
    | 'searchEuroLine2'
    | 'searchLine3'
  >
): PositionalFilters {
  const norm = normalizePositionalFilters(remembered);
  return {
    main: pruneSlotArray(norm.main, parsePoolNumbers(state.searchNumber)),
    euro: pruneSlotArray(norm.euro, parseEuroNumbers(state.searchEuro)),
    line1: pruneSlotArray(norm.line1, parseDigitDiffs(state.searchLine1)),
    euroLine1: pruneSlotArray(norm.euroLine1, parseDigitDiffs(state.searchEuroLine1)),
    line2: pruneSlotArray(norm.line2, parseLine2MainDiffs(state.searchLine2)),
    euroLine2: pruneSlotArray(norm.euroLine2, parseLine2EuroDiffs(state.searchEuroLine2)),
    line3: pruneSlotArray(norm.line3, parseDigitDiffs(state.searchLine3)),
  };
}

export function updateClickedPositionalSlot(
  currentSlots: Array<number | null>,
  idx: number,
  value: number,
  added: boolean,
  nextValidValues: number[]
): Array<number | null> {
  const next = pruneSlotArray(currentSlots, nextValidValues);
  if (!added) {
    return next.map((v) => (v === value ? null : v));
  }
  if (idx >= 0 && idx < next.length) {
    if (next[idx] === null || next[idx] === value) {
      next[idx] = value;
      return next;
    }
  }
  if (!next.includes(value)) {
    const emptyIdx = next.indexOf(null);
    if (emptyIdx !== -1) {
      next[emptyIdx] = value;
    }
  }
  return next;
}

function assignUnorderedToSlots(
  unordered: number[],
  currentSlots: Array<number | null>,
  rememberedSlots: Array<number | null>,
  drawSlots: number[] | null
): { slots: Array<number | null>; converted: boolean } {
  const maxSlots = currentSlots.length;
  if (unordered.length === 0) {
    return { slots: [...currentSlots], converted: true };
  }
  if (unordered.length > maxSlots) {
    return { slots: [...currentSlots], converted: false };
  }

  const next = [...currentSlots];
  const validSet = new Set(unordered);

  for (let i = 0; i < maxSlots; i++) {
    const remVal = rememberedSlots[i];
    if (next[i] === null && remVal !== null && validSet.has(remVal)) {
      next[i] = remVal;
    }
  }

  for (const val of unordered) {
    if (next.includes(val)) continue;
    let placed = false;
    if (drawSlots) {
      for (let i = 0; i < maxSlots && i < drawSlots.length; i++) {
        if (drawSlots[i] === val && next[i] === null) {
          next[i] = val;
          placed = true;
          break;
        }
      }
    }
    if (!placed) {
      const emptyIdx = next.indexOf(null);
      if (emptyIdx !== -1) {
        next[emptyIdx] = val;
      }
    }
  }

  return { slots: next, converted: true };
}

export function convertFiltersForFixMode(
  state: FixModeConvertibleState,
  targetFixMode: boolean,
  rememberedPosSlots?: PositionalFilters | null,
  referenceDraw?: Draw | null
): { state: FixModeConvertibleState; rememberedPosSlots: PositionalFilters } {
  const curPos = normalizePositionalFilters(state.posFilters);
  const remPos = normalizePositionalFilters(rememberedPosSlots);

  if (!targetFixMode) {
    const nextRemembered: PositionalFilters = {
      main: curPos.main.some((v) => v !== null) ? [...curPos.main] : [...remPos.main],
      euro: curPos.euro.some((v) => v !== null) ? [...curPos.euro] : [...remPos.euro],
      line1: curPos.line1.some((v) => v !== null) ? [...curPos.line1] : [...remPos.line1],
      euroLine1: curPos.euroLine1.some((v) => v !== null)
        ? [...curPos.euroLine1]
        : [...remPos.euroLine1],
      line2: curPos.line2.some((v) => v !== null) ? [...curPos.line2] : [...remPos.line2],
      euroLine2: curPos.euroLine2.some((v) => v !== null)
        ? [...curPos.euroLine2]
        : [...remPos.euroLine2],
      line3: curPos.line3.some((v) => v !== null) ? [...curPos.line3] : [...remPos.line3],
    };

    const mergeInto = (
      existing: number[],
      slots: Array<number | null>
    ): number[] => {
      const nonNull = slots.filter((v): v is number => v !== null);
      if (nonNull.length === 0) return existing;
      return Array.from(new Set([...existing, ...nonNull])).sort((a, b) => a - b);
    };

    const nextMain = curPos.main.some((v) => v !== null)
      ? mergeInto(parsePoolNumbers(state.searchNumber), curPos.main)
      : parsePoolNumbers(state.searchNumber);
    const nextEuro = curPos.euro.some((v) => v !== null)
      ? mergeInto(parseEuroNumbers(state.searchEuro), curPos.euro)
      : parseEuroNumbers(state.searchEuro);
    const nextL1 = curPos.line1.some((v) => v !== null)
      ? mergeInto(parseDigitDiffs(state.searchLine1), curPos.line1)
      : parseDigitDiffs(state.searchLine1);
    const nextEuroL1 = curPos.euroLine1.some((v) => v !== null)
      ? mergeInto(parseDigitDiffs(state.searchEuroLine1), curPos.euroLine1)
      : parseDigitDiffs(state.searchEuroLine1);
    const nextL2 = curPos.line2.some((v) => v !== null)
      ? mergeInto(parseLine2MainDiffs(state.searchLine2), curPos.line2)
      : parseLine2MainDiffs(state.searchLine2);
    const nextEuroL2 = curPos.euroLine2.some((v) => v !== null)
      ? mergeInto(parseLine2EuroDiffs(state.searchEuroLine2), curPos.euroLine2)
      : parseLine2EuroDiffs(state.searchEuroLine2);
    const nextL3 = curPos.line3.some((v) => v !== null)
      ? mergeInto(parseDigitDiffs(state.searchLine3), curPos.line3)
      : parseDigitDiffs(state.searchLine3);

    return {
      state: {
        ...state,
        searchNumber: nextMain.join(', '),
        searchMatchMode: curPos.main.some((v) => v !== null)
          ? adjustMainModeForCount(nextMain.length, 'all')
          : state.searchMatchMode,
        searchEuro: nextEuro.join(', '),
        euroMatchMode: curPos.euro.some((v) => v !== null)
          ? adjustEuroModeForCount(nextEuro.length, 'all')
          : state.euroMatchMode,
        searchLine1: nextL1.join(', '),
        line1MatchMode: curPos.line1.some((v) => v !== null)
          ? adjustMainModeForCount(nextL1.length, 'all')
          : state.line1MatchMode,
        searchEuroLine1: nextEuroL1.join(', '),
        euroLine1MatchMode: curPos.euroLine1.some((v) => v !== null)
          ? adjustEuroModeForCount(nextEuroL1.length, 'all')
          : state.euroLine1MatchMode,
        searchLine2: nextL2.join(', '),
        line2MatchMode: curPos.line2.some((v) => v !== null)
          ? adjustLine2MainModeForCount(nextL2.length, 'all')
          : state.line2MatchMode,
        searchEuroLine2: nextEuroL2.join(', '),
        searchLine3: nextL3.join(', '),
        line3MatchMode: curPos.line3.some((v) => v !== null)
          ? adjustLine2MainModeForCount(nextL3.length, 'all')
          : state.line3MatchMode,
        line4Exact: false,
        posFilters: normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS),
      },
      rememberedPosSlots: nextRemembered,
    };
  }

  const metrics = referenceDraw ? getDrawMetrics(referenceDraw) : null;
  const mainRes = assignUnorderedToSlots(
    parsePoolNumbers(state.searchNumber),
    curPos.main,
    remPos.main,
    referenceDraw ? referenceDraw.mainNumbers : null
  );
  const euroRes = assignUnorderedToSlots(
    parseEuroNumbers(state.searchEuro),
    curPos.euro,
    remPos.euro,
    referenceDraw ? referenceDraw.euroNumbers : null
  );
  const line1Res = assignUnorderedToSlots(
    parseDigitDiffs(state.searchLine1),
    curPos.line1,
    remPos.line1,
    metrics ? metrics.line1 : null
  );
  const euroLine1Res = assignUnorderedToSlots(
    parseDigitDiffs(state.searchEuroLine1),
    curPos.euroLine1,
    remPos.euroLine1,
    metrics ? metrics.euroInfo.map((info) => info.digitDiff) : null
  );
  const line2Res = assignUnorderedToSlots(
    parseLine2MainDiffs(state.searchLine2),
    curPos.line2,
    remPos.line2,
    metrics ? metrics.line2 : null
  );
  const euroLine2Res = assignUnorderedToSlots(
    parseLine2EuroDiffs(state.searchEuroLine2),
    curPos.euroLine2,
    remPos.euroLine2,
    referenceDraw
      ? [Math.abs(referenceDraw.euroNumbers[1] - referenceDraw.euroNumbers[0])]
      : null
  );
  const line3Res = assignUnorderedToSlots(
    parseDigitDiffs(state.searchLine3),
    curPos.line3,
    remPos.line3,
    metrics ? metrics.line3 : null
  );

  const nextPosFilters: PositionalFilters = {
    main: mainRes.slots,
    euro: euroRes.slots,
    line1: line1Res.slots,
    euroLine1: euroLine1Res.slots,
    line2: line2Res.slots,
    euroLine2: euroLine2Res.slots,
    line3: line3Res.slots,
  };

  return {
    state: {
      ...state,
      searchNumber: mainRes.converted ? '' : state.searchNumber,
      searchMatchMode: mainRes.converted ? 'all' : state.searchMatchMode,
      searchEuro: euroRes.converted ? '' : state.searchEuro,
      euroMatchMode: euroRes.converted ? 'all' : state.euroMatchMode,
      searchLine1: line1Res.converted ? '' : state.searchLine1,
      line1MatchMode: line1Res.converted ? 'all' : state.line1MatchMode,
      searchEuroLine1: euroLine1Res.converted ? '' : state.searchEuroLine1,
      euroLine1MatchMode: euroLine1Res.converted ? 'all' : state.euroLine1MatchMode,
      searchLine2: line2Res.converted ? '' : state.searchLine2,
      line2MatchMode: line2Res.converted ? 'all' : state.line2MatchMode,
      searchEuroLine2: euroLine2Res.converted ? '' : state.searchEuroLine2,
      searchLine3: line3Res.converted ? '' : state.searchLine3,
      line3MatchMode: line3Res.converted ? 'all' : state.line3MatchMode,
      line4Exact: parseDigitDiffs(state.searchLine4).length >= 2,
      posFilters: nextPosFilters,
    },
    rememberedPosSlots: nextPosFilters,
  };
}

export function convertSingleFieldForFixMode(
  state: FixModeConvertibleState,
  field: keyof PositionalFilters,
  targetExact: boolean,
  rememberedPosSlots?: PositionalFilters | null,
  referenceDraw?: Draw | null
): { state: FixModeConvertibleState; rememberedPosSlots: PositionalFilters } {
  const curPos = normalizePositionalFilters(state.posFilters);
  const remPos = normalizePositionalFilters(rememberedPosSlots);

  const nextState: FixModeConvertibleState = {
    ...state,
    posFilters: {
      main: [...curPos.main],
      euro: [...curPos.euro],
      line1: [...curPos.line1],
      euroLine1: [...curPos.euroLine1],
      line2: [...curPos.line2],
      euroLine2: [...curPos.euroLine2],
      line3: [...curPos.line3],
    },
  };
  const nextRem: PositionalFilters = {
    main: [...remPos.main],
    euro: [...remPos.euro],
    line1: [...remPos.line1],
    euroLine1: [...remPos.euroLine1],
    line2: [...remPos.line2],
    euroLine2: [...remPos.euroLine2],
    line3: [...remPos.line3],
  };

  const mergeInto = (
    existing: number[],
    slots: Array<number | null>
  ): number[] => {
    const nonNull = slots.filter((v): v is number => v !== null);
    if (nonNull.length === 0) return existing;
    return Array.from(new Set([...existing, ...nonNull])).sort((a, b) => a - b);
  };

  if (!targetExact) {
    const curSlots = curPos[field];
    if (!curSlots.some((v) => v !== null)) {
      return { state: nextState, rememberedPosSlots: nextRem };
    }
    nextRem[field] = [...curSlots];
    nextState.posFilters[field] = Array(curSlots.length).fill(null);

    if (field === 'main') {
      const merged = mergeInto(parsePoolNumbers(state.searchNumber), curSlots);
      nextState.searchNumber = merged.join(', ');
      nextState.searchMatchMode = adjustMainModeForCount(merged.length, 'all');
    } else if (field === 'euro') {
      const merged = mergeInto(parseEuroNumbers(state.searchEuro), curSlots);
      nextState.searchEuro = merged.join(', ');
      nextState.euroMatchMode = adjustEuroModeForCount(merged.length, 'all');
    } else if (field === 'line1') {
      const merged = mergeInto(parseDigitDiffs(state.searchLine1), curSlots);
      nextState.searchLine1 = merged.join(', ');
      nextState.line1MatchMode = adjustMainModeForCount(merged.length, 'all');
    } else if (field === 'euroLine1') {
      const merged = mergeInto(parseDigitDiffs(state.searchEuroLine1), curSlots);
      nextState.searchEuroLine1 = merged.join(', ');
      nextState.euroLine1MatchMode = adjustEuroModeForCount(merged.length, 'all');
    } else if (field === 'line2') {
      const merged = mergeInto(parseLine2MainDiffs(state.searchLine2), curSlots);
      nextState.searchLine2 = merged.join(', ');
      nextState.line2MatchMode = adjustLine2MainModeForCount(merged.length, 'all');
    } else if (field === 'euroLine2') {
      const merged = mergeInto(parseLine2EuroDiffs(state.searchEuroLine2), curSlots);
      nextState.searchEuroLine2 = merged.join(', ');
    } else if (field === 'line3') {
      const merged = mergeInto(parseDigitDiffs(state.searchLine3), curSlots);
      nextState.searchLine3 = merged.join(', ');
      nextState.line3MatchMode = adjustLine2MainModeForCount(merged.length, 'all');
    }

    return { state: nextState, rememberedPosSlots: nextRem };
  }

  const metrics = referenceDraw ? getDrawMetrics(referenceDraw) : null;
  if (field === 'main') {
    const res = assignUnorderedToSlots(
      parsePoolNumbers(state.searchNumber),
      curPos.main,
      remPos.main,
      referenceDraw ? referenceDraw.mainNumbers : null
    );
    if (res.converted) {
      nextState.posFilters.main = res.slots;
      nextRem.main = [...res.slots];
      nextState.searchNumber = '';
      nextState.searchMatchMode = 'all';
    }
  } else if (field === 'euro') {
    const res = assignUnorderedToSlots(
      parseEuroNumbers(state.searchEuro),
      curPos.euro,
      remPos.euro,
      referenceDraw ? referenceDraw.euroNumbers : null
    );
    if (res.converted) {
      nextState.posFilters.euro = res.slots;
      nextRem.euro = [...res.slots];
      nextState.searchEuro = '';
      nextState.euroMatchMode = 'all';
    }
  } else if (field === 'line1') {
    const res = assignUnorderedToSlots(
      parseDigitDiffs(state.searchLine1),
      curPos.line1,
      remPos.line1,
      metrics ? metrics.line1 : null
    );
    if (res.converted) {
      nextState.posFilters.line1 = res.slots;
      nextRem.line1 = [...res.slots];
      nextState.searchLine1 = '';
      nextState.line1MatchMode = 'all';
    }
  } else if (field === 'euroLine1') {
    const res = assignUnorderedToSlots(
      parseDigitDiffs(state.searchEuroLine1),
      curPos.euroLine1,
      remPos.euroLine1,
      metrics ? metrics.euroInfo.map((info) => info.digitDiff) : null
    );
    if (res.converted) {
      nextState.posFilters.euroLine1 = res.slots;
      nextRem.euroLine1 = [...res.slots];
      nextState.searchEuroLine1 = '';
      nextState.euroLine1MatchMode = 'all';
    }
  } else if (field === 'line2') {
    const res = assignUnorderedToSlots(
      parseLine2MainDiffs(state.searchLine2),
      curPos.line2,
      remPos.line2,
      metrics ? metrics.line2 : null
    );
    if (res.converted) {
      nextState.posFilters.line2 = res.slots;
      nextRem.line2 = [...res.slots];
      nextState.searchLine2 = '';
      nextState.line2MatchMode = 'all';
    }
  } else if (field === 'euroLine2') {
    const res = assignUnorderedToSlots(
      parseLine2EuroDiffs(state.searchEuroLine2),
      curPos.euroLine2,
      remPos.euroLine2,
      referenceDraw
        ? [Math.abs(referenceDraw.euroNumbers[1] - referenceDraw.euroNumbers[0])]
        : null
    );
    if (res.converted) {
      nextState.posFilters.euroLine2 = res.slots;
      nextRem.euroLine2 = [...res.slots];
      nextState.searchEuroLine2 = '';
    }
  } else if (field === 'line3') {
    const res = assignUnorderedToSlots(
      parseDigitDiffs(state.searchLine3),
      curPos.line3,
      remPos.line3,
      metrics ? metrics.line3 : null
    );
    if (res.converted) {
      nextState.posFilters.line3 = res.slots;
      nextRem.line3 = [...res.slots];
      nextState.searchLine3 = '';
      nextState.line3MatchMode = 'all';
    }
  }

  return { state: nextState, rememberedPosSlots: nextRem };
}



