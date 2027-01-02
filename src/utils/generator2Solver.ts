import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  BacktestHit,
  BacktestResult,
  BacktestTier,
  BacktestTierCount,
  Draw,
  EuroSearchMatchMode,
  FilterOperator,
  FilterRule,
  Generator2Config,
  HeaderQuickFilters,
  L2StatFilters,
  LipiteFilterMode,
  ParityCategory,
  PositionalFilters,
  SearchMatchMode,
} from '../types/eurojackpot';
import {
  analyzeNumber,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEFAULT_L2_STAT_FILTERS,
  DEFAULT_POSITIONAL_FILTERS,
  EUROJACKPOT_PRIZE_TIERS,
  evaluateEurojackpotTier,
  formatAdvancedRuleLabel,
  formatEuroSearchMatchModeLabel,
  formatPositionalSlotsLabel,
  formatSearchMatchModeLabel,
  getActiveRuleEntries,
  getDrawMetrics,
  getLine3Transition,
  getMarginalStartDigit,
  getNormalizedLineMinCount,
  hasActiveHeaderQuickFilters,
  hasActiveL2StatFilters,
  hasActivePositionalFilters,
  matchesAdvancedRules,
  matchesEuroLine1Diffs,
  matchesEuroLine2Diffs,
  matchesEuroSearchNumbers,
  matchesHeaderQuickFilters,
  matchesL2StatFilters,
  matchesLipiteMode,
  matchesMainLine1Diffs,
  matchesMainLine2Diffs,
  matchesMainLine3Diffs,
  matchesMainLine4Digits,
  matchesPositionalFilters,
  matchesSearchNumbers,
  normalizeAdvancedRules,
  normalizeEuroSearchMatchMode,
  normalizeHeaderQuickFilters,
  normalizeL2StatFilters,
  getAbsoluteValue,
  matchesMainAbsValues,
  normalizePositionalFilters,
  normalizeSearchMatchMode,
  parseAbsValues,
  parseContainsDigits,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
} from './eurojackpotMath';

export const DEFAULT_GENERATOR2_CONFIG: Generator2Config = {
  count: 5,
  generateMode: 'batch',
  maxAllVariants: 1000,
  diverseSpread: true,
  excludeLatest: false,
  searchNumber: '',
  searchMatchMode: 'all',
  searchEuro: '',
  euroMatchMode: 'all',
  searchLine1: '',
  line1MatchMode: 'all',
  searchEuroLine1: '',
  euroLine1MatchMode: 'all',
  searchLine2: '',
  line2MatchMode: 'all',
  searchEuroLine2: '',
  searchLine3: '',
  line3MatchMode: 'all',
  searchLine4: '',
  line4MatchMode: 'all',
  line4Exact: false,
  searchAbs: '',
  absMatchMode: 'all',
  absExact: false,
  posFilters: normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS),
  headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS },
  advancedRules: { ...DEFAULT_ADVANCED_RULES },
  l2StatFilters: { ...DEFAULT_L2_STAT_FILTERS },
};

export function createDefaultGenerator2Config(
  keep?: Partial<Pick<Generator2Config, 'count' | 'generateMode' | 'maxAllVariants'>>
): Generator2Config {
  return {
    ...DEFAULT_GENERATOR2_CONFIG,
    count: keep?.count ?? DEFAULT_GENERATOR2_CONFIG.count,
    generateMode: keep?.generateMode ?? DEFAULT_GENERATOR2_CONFIG.generateMode,
    maxAllVariants: keep?.maxAllVariants ?? DEFAULT_GENERATOR2_CONFIG.maxAllVariants,
    posFilters: normalizePositionalFilters(null),
    headerFilters: normalizeHeaderQuickFilters(null),
    advancedRules: normalizeAdvancedRules(DEFAULT_ADVANCED_RULES),
    l2StatFilters: { ...DEFAULT_L2_STAT_FILTERS },
  };
}

export function normalizeGenerator2Config(
  raw?: Partial<Generator2Config> | null
): Generator2Config {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_GENERATOR2_CONFIG,
      posFilters: normalizePositionalFilters(null),
      headerFilters: normalizeHeaderQuickFilters(null),
      advancedRules: normalizeAdvancedRules(DEFAULT_ADVANCED_RULES),
      l2StatFilters: { ...DEFAULT_L2_STAT_FILTERS },
    };
  }
  const rawCount = Number(raw.count);
  const count = Number.isInteger(rawCount)
    ? Math.max(1, Math.min(50, rawCount))
    : DEFAULT_GENERATOR2_CONFIG.count;

  const generateMode = raw.generateMode === 'all' ? 'all' : 'batch';
  const rawMaxAll = Number(raw.maxAllVariants);
  const maxAllVariants = Number.isInteger(rawMaxAll)
    ? Math.max(50, Math.min(5000, rawMaxAll))
    : 1000;

  return {
    count,
    generateMode,
    maxAllVariants,
    diverseSpread:
      typeof raw.diverseSpread === 'boolean'
        ? raw.diverseSpread
        : DEFAULT_GENERATOR2_CONFIG.diverseSpread,
    excludeLatest:
      typeof raw.excludeLatest === 'boolean'
        ? raw.excludeLatest
        : DEFAULT_GENERATOR2_CONFIG.excludeLatest,
    searchNumber: typeof raw.searchNumber === 'string' ? raw.searchNumber : '',
    searchMatchMode: normalizeSearchMatchMode(raw.searchMatchMode),
    searchEuro: typeof raw.searchEuro === 'string' ? raw.searchEuro : '',
    euroMatchMode: normalizeEuroSearchMatchMode(raw.euroMatchMode),
    searchLine1: typeof raw.searchLine1 === 'string' ? raw.searchLine1 : '',
    line1MatchMode: normalizeSearchMatchMode(raw.line1MatchMode),
    searchEuroLine1:
      typeof raw.searchEuroLine1 === 'string' ? raw.searchEuroLine1 : '',
    euroLine1MatchMode: normalizeEuroSearchMatchMode(raw.euroLine1MatchMode),
    searchLine2: typeof raw.searchLine2 === 'string' ? raw.searchLine2 : '',
    line2MatchMode: normalizeSearchMatchMode(raw.line2MatchMode),
    searchEuroLine2:
      typeof raw.searchEuroLine2 === 'string' ? raw.searchEuroLine2 : '',
    searchLine3: typeof raw.searchLine3 === 'string' ? raw.searchLine3 : '',
    line3MatchMode: normalizeSearchMatchMode(raw.line3MatchMode),
    searchLine4: typeof raw.searchLine4 === 'string' ? raw.searchLine4 : '',
    line4MatchMode: normalizeSearchMatchMode(raw.line4MatchMode),
    line4Exact: Boolean(raw.line4Exact),
    searchAbs: typeof raw.searchAbs === 'string' ? raw.searchAbs : '',
    absMatchMode: normalizeSearchMatchMode(raw.absMatchMode),
    absExact: Boolean(raw.absExact),
    posFilters: normalizePositionalFilters(raw.posFilters),
    headerFilters: normalizeHeaderQuickFilters(raw.headerFilters),
    advancedRules:
      raw.advancedRules && typeof raw.advancedRules === 'object'
        ? normalizeAdvancedRules(raw.advancedRules)
        : normalizeAdvancedRules(DEFAULT_ADVANCED_RULES),
    l2StatFilters: normalizeL2StatFilters(raw.l2StatFilters),
  };
}

function compareOp(actual: number, op: FilterOperator, target: number): boolean {
  if (op === '=') return actual === target;
  return op === '<=' ? actual <= target : actual >= target;
}

function requiredMainMatchHits(len: number, mode: SearchMatchMode): number {
  if (len === 0) return 0;
  if (len === 1) return 1;
  if (mode === 'any') return 1;
  if (mode === 'min2') return Math.min(2, len);
  if (mode === 'min3') return Math.min(3, len);
  if (mode === 'min4') return Math.min(4, len);
  if (mode === 'min5') return Math.min(5, len);
  return len;
}

function requiredEuroMatchHits(len: number, mode: EuroSearchMatchMode): number {
  if (len === 0) return 0;
  if (len === 1) return 1;
  if (mode === 'any') return 1;
  if (mode === 'min2') return Math.min(2, len);
  return len;
}

export function matchesGenerator2Draw(
  draw: Draw,
  cfg: Generator2Config,
  latestMainSet?: Set<number>
): boolean {
  const searchNums = parsePoolNumbers(cfg.searchNumber);
  const pos = normalizePositionalFilters(cfg.posFilters);
  if (cfg.excludeLatest && latestMainSet && latestMainSet.size > 0) {
    const fixedSet = new Set<number>(
      pos.main.filter((n): n is number => n !== null)
    );
    if (cfg.searchMatchMode === 'all' && searchNums.length <= 5) {
      for (const n of searchNums) fixedSet.add(n);
    }
    for (const n of draw.mainNumbers) {
      if (latestMainSet.has(n) && !fixedSet.has(n)) {
        return false;
      }
    }
  }

  const searchEuros = parseEuroNumbers(cfg.searchEuro);
  const searchL1 = parseDigitDiffs(cfg.searchLine1);
  const searchEuroL1 = parseDigitDiffs(cfg.searchEuroLine1);
  const searchL2 = parseLine2MainDiffs(cfg.searchLine2);
  const searchEuroL2 = parseLine2EuroDiffs(cfg.searchEuroLine2);
  const searchL3 = parseDigitDiffs(cfg.searchLine3);
  const searchL4 = parseDigitDiffs(cfg.searchLine4);
  const searchAbs = parseAbsValues(cfg.searchAbs ?? '');

  return (
    matchesSearchNumbers(draw, searchNums, cfg.searchMatchMode) &&
    matchesEuroSearchNumbers(draw, searchEuros, cfg.euroMatchMode) &&
    matchesMainLine1Diffs(draw, searchL1, cfg.line1MatchMode) &&
    matchesEuroLine1Diffs(draw, searchEuroL1, cfg.euroLine1MatchMode) &&
    matchesMainLine2Diffs(draw, searchL2, cfg.line2MatchMode) &&
    matchesEuroLine2Diffs(draw, searchEuroL2) &&
    matchesMainLine3Diffs(draw, searchL3, cfg.line3MatchMode) &&
    matchesMainLine4Digits(draw, searchL4, cfg.line4MatchMode, cfg.line4Exact) &&
    matchesMainAbsValues(draw, searchAbs, cfg.absMatchMode ?? 'all', Boolean(cfg.absExact)) &&
    matchesPositionalFilters(draw, pos) &&
    matchesHeaderQuickFilters(draw, cfg.headerFilters) &&
    matchesAdvancedRules(draw, cfg.advancedRules) &&
    matchesL2StatFilters(draw, cfg.l2StatFilters)
  );
}

export function countGenerator2HistoricalMatches(
  cfg: Generator2Config,
  allDraws: Draw[]
): number {
  const searchNums = parsePoolNumbers(cfg.searchNumber);
  const searchEuros = parseEuroNumbers(cfg.searchEuro);
  const searchL1 = parseDigitDiffs(cfg.searchLine1);
  const searchEuroL1 = parseDigitDiffs(cfg.searchEuroLine1);
  const searchL2 = parseLine2MainDiffs(cfg.searchLine2);
  const searchEuroL2 = parseLine2EuroDiffs(cfg.searchEuroLine2);
  const searchL3 = parseDigitDiffs(cfg.searchLine3);
  const searchL4 = parseDigitDiffs(cfg.searchLine4);
  const searchAbs = parseAbsValues(cfg.searchAbs ?? '');
  const pos = normalizePositionalFilters(cfg.posFilters);

  let count = 0;
  for (const draw of allDraws) {
    if (
      matchesSearchNumbers(draw, searchNums, cfg.searchMatchMode) &&
      matchesEuroSearchNumbers(draw, searchEuros, cfg.euroMatchMode) &&
      matchesMainLine1Diffs(draw, searchL1, cfg.line1MatchMode) &&
      matchesEuroLine1Diffs(draw, searchEuroL1, cfg.euroLine1MatchMode) &&
      matchesMainLine2Diffs(draw, searchL2, cfg.line2MatchMode) &&
      matchesEuroLine2Diffs(draw, searchEuroL2) &&
      matchesMainLine3Diffs(draw, searchL3, cfg.line3MatchMode) &&
      matchesMainLine4Digits(draw, searchL4, cfg.line4MatchMode, cfg.line4Exact) &&
      matchesMainAbsValues(draw, searchAbs, cfg.absMatchMode ?? 'all', Boolean(cfg.absExact)) &&
      matchesPositionalFilters(draw, pos) &&
      matchesHeaderQuickFilters(draw, cfg.headerFilters) &&
      matchesAdvancedRules(draw, cfg.advancedRules) &&
      matchesL2StatFilters(draw, cfg.l2StatFilters)
    ) {
      count++;
    }
  }
  return count;
}

export function getValidEuroPairsV2(
  cfg: Generator2Config
): Array<[number, number]> {
  const searchEuros = parseEuroNumbers(cfg.searchEuro);
  const searchEuroL1 = parseDigitDiffs(cfg.searchEuroLine1);
  const searchEuroL2 = parseLine2EuroDiffs(cfg.searchEuroLine2);
  const pos = normalizePositionalFilters(cfg.posFilters);
  const adv = cfg.advancedRules;

  const euro1Rule = parseSingleRule(adv.euro1);
  const euro2Rule = parseSingleRule(adv.euro2);
  const euroPRule = parseSingleRule(adv.euroP);
  const euroL1Rule = parseSingleRule(adv.euroL1);
  const euroL1MinCount = euroL1Rule ? getNormalizedLineMinCount('euroL1', adv.euroL1) : 0;
  const euroL2Rule = parseSingleRule(adv.euroL2);
  const euroL3Rule = parseSingleRule(adv.euroL3);

  const reqEuroHits = requiredEuroMatchHits(searchEuros.length, cfg.euroMatchMode);
  const reqEuroL1Hits = requiredEuroMatchHits(
    searchEuroL1.length,
    cfg.euroLine1MatchMode
  );
  if (reqEuroHits > 2 || reqEuroL1Hits > 2) return [];

  const valid: Array<[number, number]> = [];
  for (let a = 1; a <= 11; a++) {
    if (pos.euro[0] !== null && a !== pos.euro[0]) continue;
    if (euro1Rule && !compareOp(a, euro1Rule.op, euro1Rule.num)) continue;
    const d1 = analyzeNumber(a).digitDiff;
    if (pos.euroLine1[0] !== null && d1 !== pos.euroLine1[0]) continue;

    for (let b = a + 1; b <= 12; b++) {
      if (pos.euro[1] !== null && b !== pos.euro[1]) continue;
      if (pos.euroLine2[0] !== null && b - a !== pos.euroLine2[0]) continue;
      if (euro2Rule && !compareOp(b, euro2Rule.op, euro2Rule.num)) continue;
      if (euroL2Rule && !compareOp(b - a, euroL2Rule.op, euroL2Rule.num)) continue;
      if (euroL3Rule && !compareOp(getLine3Transition(a, b), euroL3Rule.op, euroL3Rule.num)) continue;
      if (euroPRule) {
        const pCount = (a % 2 === 0 ? 1 : 0) + (b % 2 === 0 ? 1 : 0);
        if (!compareOp(pCount, euroPRule.op, euroPRule.num)) continue;
      }

      if (searchEuroL2.length > 0 && !searchEuroL2.includes(b - a)) continue;

      const d2 = analyzeNumber(b).digitDiff;
      if (pos.euroLine1[1] !== null && d2 !== pos.euroLine1[1]) continue;
      if (euroL1Rule) {
        const matched =
          (compareOp(d1, euroL1Rule.op, euroL1Rule.num) ? 1 : 0) +
          (compareOp(d2, euroL1Rule.op, euroL1Rule.num) ? 1 : 0);
        if (matched < euroL1MinCount) continue;
      }

      if (searchEuros.length > 0) {
        let hits = 0;
        for (const e of searchEuros) {
          if (e === a || e === b) hits++;
        }
        if (hits < reqEuroHits) continue;
      }

      if (searchEuroL1.length > 0) {
        let hits = 0;
        for (const diff of searchEuroL1) {
          if (diff === d1 || diff === d2) hits++;
        }
        if (hits < reqEuroL1Hits) continue;
      }

      valid.push([a, b]);
    }
  }
  return valid;
}

function parseSingleRule(
  rule?: FilterRule
): { op: FilterOperator; num: number } | null {
  if (!rule || !rule.val.trim()) return null;
  const num = Number(rule.val.trim());
  if (Number.isNaN(num)) return null;
  return { op: rule.op, num };
}

function buildAllowedSet(
  maxVal: number,
  minVal: number,
  quickList: number[],
  advRule?: FilterRule | null,
  inverseAdvRule?: FilterRule | null
): Set<number> {
  const allowed = new Set<number>();
  const quickSet = quickList.length > 0 ? new Set(quickList) : null;
  const parsedAdv = advRule ? parseSingleRule(advRule) : null;
  const parsedInv = inverseAdvRule ? parseSingleRule(inverseAdvRule) : null;

  for (let v = minVal; v <= maxVal; v++) {
    if (quickSet && !quickSet.has(v)) continue;
    if (parsedAdv && !compareOp(v, parsedAdv.op, parsedAdv.num)) continue;
    if (parsedInv && !compareOp(5 - v, parsedInv.op, parsedInv.num)) continue;
    allowed.add(v);
  }
  return allowed;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOrderedCandidates(
  domain: number[],
  usedFreq: Map<number, number>,
  diverseSpread: boolean
): number[] {
  if (!diverseSpread || usedFreq.size === 0) {
    return shuffleArray(domain);
  }
  const byFreq = new Map<number, number[]>();
  for (const n of domain) {
    const f = usedFreq.get(n) ?? 0;
    let bucket = byFreq.get(f);
    if (!bucket) {
      bucket = [];
      byFreq.set(f, bucket);
    }
    bucket.push(n);
  }
  const sortedFreqs = Array.from(byFreq.keys()).sort((a, b) => a - b);
  const out: number[] = [];
  for (const f of sortedFreqs) {
    const shuffled = shuffleArray(byFreq.get(f)!);
    for (const n of shuffled) out.push(n);
  }
  return out;
}

interface CompiledMainSolverSpec {
  impossible: boolean;
  posDomains: number[][];
  unionDomain: number[];
  fixedNumbers: number[];
  posFilters: PositionalFilters;
  searchNums: number[];
  searchNumsBitSet: Uint8Array;
  reqMainHits: number;
  searchL1Mask: number;
  reqL1Hits: number;
  l2IdxMap: Int8Array;
  reqL2Hits: number;
  searchL3Mask: number;
  reqL3Hits: number;
  searchL4Mask: number;
  reqL4Hits: number;
  searchAbs: number[];
  absMatchMode: SearchMatchMode;
  absExact: boolean;
  absAllowedSet: Set<number> | null;
  allowedP: Set<number>;
  allowedL1P: Set<number>;
  allowedLow: Set<number>;
  allowedML1: Set<number>;
  allowedML2: Set<number>;
  allowedML3: Set<number>;
  allowedML4: Set<number>;
  allowedCulori: Set<number>;
  allowedPP: Set<number>;
  allowedPI: Set<number>;
  allowedIP: Set<number>;
  allowedII: Set<number>;
  minDigitOcc: number[];
  maxDigitOcc: number[];
  minDistinctDigits: number;
  maxDistinctDigits: number;
  distinctAbsRule: { op: FilterOperator; num: number } | null;
  absRootRule: { op: FilterOperator; num: number } | null;
  l1Adv: { op: FilterOperator; num: number; scope: 'any' | 'all'; minCount: number } | null;
  l2Adv: { op: FilterOperator; num: number; scope: 'any' | 'all'; minCount: number } | null;
  l3Adv: { op: FilterOperator; num: number; scope: 'any' | 'all'; minCount: number } | null;
  l1SumRule: { op: FilterOperator; num: number } | null;
  l2SumRule: { op: FilterOperator; num: number } | null;
  l3SumRule: { op: FilterOperator; num: number } | null;
  l1DistinctRule: { op: FilterOperator; num: number } | null;
  l2DistinctRule: { op: FilterOperator; num: number } | null;
  l3DistinctRule: { op: FilterOperator; num: number } | null;
  l2MinRule: { op: FilterOperator; num: number } | null;
  l2MaxRule: { op: FilterOperator; num: number } | null;
  consecutivePairsRule: { op: FilterOperator; num: number } | null;
  leftGapRule: { op: FilterOperator; num: number } | null;
  rightGapRule: { op: FilterOperator; num: number } | null;
  marginBalanceRule: { op: FilterOperator; num: number } | null;
  l1SumAllowed: Set<number> | null;
  l2SumAllowed: Set<number> | null;
  l3SumAllowed: Set<number> | null;
  l1UniqAllowed: Set<number> | null;
  l2UniqAllowed: Set<number> | null;
  l3UniqAllowed: Set<number> | null;
  bDigitSumAllowed: Set<number> | null;
  l2Stat: L2StatFilters;
  hasL2Stat: boolean;
}

function getNumberDigits(n: number): [number] | [number, number] {
  if (n < 10) return [n];
  return [Math.floor(n / 10), n % 10];
}

function compileMainSolverSpec(
  cfg: Generator2Config,
  latestMainSet: Set<number>
): CompiledMainSolverSpec {
  const adv = cfg.advancedRules;
  const header = normalizeHeaderQuickFilters(cfg.headerFilters);
  const posFilters = normalizePositionalFilters(cfg.posFilters);

  const searchNums = parsePoolNumbers(cfg.searchNumber);
  const searchL1 = parseDigitDiffs(cfg.searchLine1);
  const searchL2 = parseLine2MainDiffs(cfg.searchLine2);
  const searchL3 = parseDigitDiffs(cfg.searchLine3);
  const searchL4 = parseDigitDiffs(cfg.searchLine4);
  const searchAbs = parseAbsValues(cfg.searchAbs ?? '');
  const absMatchMode = normalizeSearchMatchMode(cfg.absMatchMode);
  const absExact = Boolean(cfg.absExact);

  const reqMainHits = requiredMainMatchHits(searchNums.length, cfg.searchMatchMode);
  const reqL1Hits = requiredMainMatchHits(searchL1.length, cfg.line1MatchMode);
  const reqL2Hits = requiredMainMatchHits(searchL2.length, cfg.line2MatchMode);
  const reqL3Hits = requiredMainMatchHits(searchL3.length, cfg.line3MatchMode);
  const reqL4Hits = requiredMainMatchHits(searchL4.length, cfg.line4MatchMode);
  const reqAbsHits = requiredMainMatchHits(searchAbs.length, absMatchMode);

  const fixedNumbers =
    cfg.searchMatchMode === 'all' && searchNums.length <= 5 ? searchNums : [];
  const exemptLatestSet = new Set<number>([
    ...fixedNumbers,
    ...posFilters.main.filter((n): n is number => n !== null),
  ]);

  let impossible =
    reqMainHits > 5 ||
    reqL1Hits > 5 ||
    reqL2Hits > 4 ||
    reqL3Hits > 4 ||
    reqL4Hits > 10 ||
    reqAbsHits > 5;

  let prevFixedMain = 0;
  for (let i = 0; i < 5; i++) {
    const val = posFilters.main[i];
    if (val !== null) {
      if (val <= prevFixedMain) impossible = true;
      prevFixedMain = val;
    }
  }

  const allowedP = buildAllowedSet(5, 0, header.piEvenCounts, adv.p, adv.i);
  const allowedL1P = buildAllowedSet(5, 0, [], adv.l1P, adv.l1I);
  const allowedLow = buildAllowedSet(
    5,
    0,
    header.halvesLowCounts,
    adv.low,
    adv.high
  );
  const allowedML1 = buildAllowedSet(5, 0, [], adv.ml1);
  const allowedML2 = buildAllowedSet(5, 0, [], adv.ml2);
  const allowedML3 = buildAllowedSet(5, 0, [], adv.ml3);
  const allowedML4 = buildAllowedSet(5, 0, [], adv.ml4);
  const allowedCulori = buildAllowedSet(4, 1, header.culoriCounts, adv.culori);
  const allowedPP = buildAllowedSet(5, 0, header.ppCounts, adv.pp);
  const allowedPI = buildAllowedSet(5, 0, header.piCounts, adv.pi);
  const allowedIP = buildAllowedSet(5, 0, header.ipCounts, adv.ip);
  const allowedII = buildAllowedSet(5, 0, header.iiCounts, adv.ii);

  if (
    allowedP.size === 0 ||
    allowedL1P.size === 0 ||
    allowedLow.size === 0 ||
    allowedML1.size === 0 ||
    allowedML2.size === 0 ||
    allowedML3.size === 0 ||
    allowedML4.size === 0 ||
    allowedCulori.size === 0 ||
    allowedPP.size === 0 ||
    allowedPI.size === 0 ||
    allowedIP.size === 0 ||
    allowedII.size === 0
  ) {
    impossible = true;
  }

  const minSumML =
    Math.min(...allowedML1) +
    Math.min(...allowedML2) +
    Math.min(...allowedML3) +
    Math.min(...allowedML4);
  const maxSumML =
    Math.max(...allowedML1) +
    Math.max(...allowedML2) +
    Math.max(...allowedML3) +
    Math.max(...allowedML4);
  if (minSumML > 5 || maxSumML < 5) {
    impossible = true;
  }

  // Cross-check min/max sum across PP, PI, IP, II
  const minSumCats =
    Math.min(...allowedPP) +
    Math.min(...allowedPI) +
    Math.min(...allowedIP) +
    Math.min(...allowedII);
  const maxSumCats =
    Math.max(...allowedPP) +
    Math.max(...allowedPI) +
    Math.max(...allowedIP) +
    Math.max(...allowedII);
  if (minSumCats > 5 || maxSumCats < 5) {
    impossible = true;
  }

  const minDigitOcc = Array<number>(10).fill(0);
  const maxDigitOcc = Array<number>(10).fill(10);

  const containsDigits = parseContainsDigits(adv.containsDigit?.val ?? '');
  for (const d of containsDigits) {
    minDigitOcc[d] = Math.max(minDigitOcc[d], 1);
  }
  if (cfg.line4Exact && searchL4.length > 0) {
    const allowedL4 = new Set(searchL4);
    for (let d = 0; d < 10; d++) {
      if (allowedL4.has(d)) {
        minDigitOcc[d] = Math.max(minDigitOcc[d], 1);
      } else {
        maxDigitOcc[d] = 0;
      }
    }
  } else if (cfg.line4MatchMode === 'all') {
    for (const d of searchL4) {
      minDigitOcc[d] = Math.max(minDigitOcc[d], 1);
    }
  }
  for (let d = 0; d < 10; d++) {
    const rule = parseSingleRule(adv[`digit${d}` as AdvancedFilterRuleKey]);
    if (!rule) continue;
    if (rule.op === '=') {
      minDigitOcc[d] = Math.max(minDigitOcc[d], rule.num);
      maxDigitOcc[d] = Math.min(maxDigitOcc[d], rule.num);
    } else if (rule.op === '>=') {
      minDigitOcc[d] = Math.max(minDigitOcc[d], rule.num);
    } else {
      maxDigitOcc[d] = Math.min(maxDigitOcc[d], rule.num);
    }
  }

  let minDistinctDigits = 0;
  let maxDistinctDigits = 10;
  const distRule = parseSingleRule(adv.distinctDigits);
  if (distRule) {
    if (distRule.op === '=') {
      minDistinctDigits = distRule.num;
      maxDistinctDigits = distRule.num;
    } else if (distRule.op === '>=') {
      minDistinctDigits = Math.max(0, distRule.num);
    } else {
      maxDistinctDigits = Math.min(10, distRule.num);
    }
  }
  if (minDistinctDigits > maxDistinctDigits || minDistinctDigits > 10) {
    impossible = true;
  }
  const distinctAbsRule = parseSingleRule(adv.distinctAbs);
  const absRootRule = parseSingleRule(adv.absRoot);

  for (let d = 0; d < 10; d++) {
    if (minDigitOcc[d] > maxDigitOcc[d]) {
      impossible = true;
    }
  }
  const minTotalDigitsNeeded = minDigitOcc.reduce((a, b) => a + b, 0);
  if (minTotalDigitsNeeded > 10) {
    impossible = true;
  }

  const l1Parsed = parseSingleRule(adv.l1);
  const l1Min = l1Parsed ? getNormalizedLineMinCount('l1', adv.l1) : 1;
  const l1Adv = l1Parsed
    ? { ...l1Parsed, scope: (l1Min >= 5 ? 'all' : 'any') as 'any' | 'all', minCount: l1Min }
    : null;
  const l2Parsed = parseSingleRule(adv.l2);
  const l2Min = l2Parsed ? getNormalizedLineMinCount('l2', adv.l2) : 1;
  const l2Adv = l2Parsed
    ? { ...l2Parsed, scope: (l2Min >= 4 ? 'all' : 'any') as 'any' | 'all', minCount: l2Min }
    : null;
  const l3Parsed = parseSingleRule(adv.l3);
  const l3Min = l3Parsed ? getNormalizedLineMinCount('l3', adv.l3) : 1;
  const l3Adv = l3Parsed
    ? { ...l3Parsed, scope: (l3Min >= 4 ? 'all' : 'any') as 'any' | 'all', minCount: l3Min }
    : null;
  const l1SumRule = parseSingleRule(adv.l1Sum);
  const l2SumRule = parseSingleRule(adv.l2Sum);
  const l3SumRule = parseSingleRule(adv.l3Sum);
  const l1DistinctRule = parseSingleRule(adv.l1Distinct);
  const l2DistinctRule = parseSingleRule(adv.l2Distinct);
  const l3DistinctRule = parseSingleRule(adv.l3Distinct);
  const l2MinRule = parseSingleRule(adv.l2Min);
  const l2MaxRule = parseSingleRule(adv.l2Max);
  const consecutivePairsRule = parseSingleRule(adv.consecutivePairs);
  const leftGapRule = parseSingleRule(adv.leftGap);
  const rightGapRule = parseSingleRule(adv.rightGap);
  const marginBalanceRule = parseSingleRule(adv.marginBalance);
  const l1SumAllowed = header.l1Sums.length > 0 ? new Set(header.l1Sums) : null;
  const l2SumAllowed = header.l2Sums.length > 0 ? new Set(header.l2Sums) : null;
  const l3SumAllowed = header.l3Sums.length > 0 ? new Set(header.l3Sums) : null;
  const l1UniqAllowed = header.l1Uniques.length > 0 ? new Set(header.l1Uniques) : null;
  const l2UniqAllowed = header.l2Uniques.length > 0 ? new Set(header.l2Uniques) : null;
  const l3UniqAllowed = header.l3Uniques.length > 0 ? new Set(header.l3Uniques) : null;
  const bDigitSumAllowed =
    header.bDigitSums.length > 0 ? new Set(header.bDigitSums) : null;
  const l2Stat = normalizeL2StatFilters(cfg.l2StatFilters);
  const hasL2Stat = hasActiveL2StatFilters(l2Stat);
  if (
    (l2Stat.spanMin !== null && l2Stat.spanMax !== null && l2Stat.spanMin > l2Stat.spanMax) ||
    (l2Stat.minLow !== null && l2Stat.minHigh !== null && l2Stat.minLow > l2Stat.minHigh) ||
    (l2Stat.maxLow !== null && l2Stat.maxHigh !== null && l2Stat.maxLow > l2Stat.maxHigh)
  ) {
    impossible = true;
  }

  const onlyLowHalf = allowedLow.size === 1 && allowedLow.has(5);
  const onlyHighHalf = allowedLow.size === 1 && allowedLow.has(0);
  const onlyEvenBalls = allowedP.size === 1 && allowedP.has(5);
  const onlyOddBalls = allowedP.size === 1 && allowedP.has(0);

  const bilaRules = [0, 1, 2, 3, 4].map((idx) =>
    parseSingleRule(adv[`bila${idx + 1}` as AdvancedFilterRuleKey])
  );

  const posDomains: number[][] = [];

  for (let pos = 0; pos < 5; pos++) {
    const bRule = bilaRules[pos];
    const fixedMainPos = posFilters.main[pos];
    const fixedL1Pos = posFilters.line1[pos];
    const domain: number[] = [];
    for (let n = 1 + pos; n <= 50 - (4 - pos); n++) {
      if (fixedMainPos !== null && n !== fixedMainPos) continue;
      if (cfg.excludeLatest && latestMainSet.has(n) && !exemptLatestSet.has(n)) {
        continue;
      }
      if (bRule && !compareOp(n, bRule.op, bRule.num)) continue;
      if (pos === 0 && leftGapRule && !compareOp(n - 1, leftGapRule.op, leftGapRule.num)) continue;
      if (pos === 4 && rightGapRule && !compareOp(50 - n, rightGapRule.op, rightGapRule.num)) continue;
      if (onlyLowHalf && n > 25) continue;
      if (onlyHighHalf && n <= 25) continue;
      if (onlyEvenBalls && n % 2 !== 0) continue;
      if (onlyOddBalls && n % 2 === 0) continue;
      if (n <= 25) {
        if (n % 2 === 0) {
          if (allowedML1.size === 1 && allowedML1.has(0)) continue;
        } else {
          if (allowedML2.size === 1 && allowedML2.has(0)) continue;
        }
      } else if (n % 2 === 0) {
        if (allowedML3.size === 1 && allowedML3.has(0)) continue;
      } else if (allowedML4.size === 1 && allowedML4.has(0)) {
        continue;
      }

      const info = analyzeNumber(n);
      if (fixedL1Pos !== null && info.digitDiff !== fixedL1Pos) continue;
      if (l1Adv && l1Adv.scope === 'all' && !compareOp(info.digitDiff, l1Adv.op, l1Adv.num)) {
        continue;
      }

      if (info.category === 'PP' && allowedPP.size === 1 && allowedPP.has(0)) continue;
      if (info.category === 'PI' && allowedPI.size === 1 && allowedPI.has(0)) continue;
      if (info.category === 'IP' && allowedIP.size === 1 && allowedIP.has(0)) continue;
      if (info.category === 'II' && allowedII.size === 1 && allowedII.has(0)) continue;

      const digs = getNumberDigits(n);
      if (digs.length === 1) {
        if (maxDigitOcc[digs[0]] < 1) continue;
      } else if (digs[0] === digs[1]) {
        if (maxDigitOcc[digs[0]] < 2) continue;
      } else {
        if (maxDigitOcc[digs[0]] < 1 || maxDigitOcc[digs[1]] < 1) continue;
      }

      domain.push(n);
    }

    if (domain.length === 0) impossible = true;
    posDomains.push(domain);
  }

  // Edge arc-consistency across adjacent positions (order + L2/L3 positional & all-scope constraints)
  if (!impossible) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let edge = 0; edge < 4; edge++) {
        const fixedL2 = posFilters.line2[edge];
        const fixedL3 = posFilters.line3[edge];
        const leftDom = posDomains[edge];
        const rightDom = posDomains[edge + 1];

        const nextRight = rightDom.filter((x) => {
          return leftDom.some((y) => {
            if (y >= x) return false;
            const d2 = x - y;
            if (fixedL2 !== null && d2 !== fixedL2) return false;
            if (l2Adv && l2Adv.scope === 'all' && !compareOp(d2, l2Adv.op, l2Adv.num)) {
              return false;
            }
            const d3 = getLine3Transition(y, x);
            if (fixedL3 !== null && d3 !== fixedL3) return false;
            if (l3Adv && l3Adv.scope === 'all' && !compareOp(d3, l3Adv.op, l3Adv.num)) {
              return false;
            }
            return true;
          });
        });
        if (nextRight.length !== rightDom.length) {
          posDomains[edge + 1] = nextRight;
          changed = true;
        }

        const nextLeft = leftDom.filter((y) => {
          return posDomains[edge + 1].some((x) => {
            if (y >= x) return false;
            const d2 = x - y;
            if (fixedL2 !== null && d2 !== fixedL2) return false;
            if (l2Adv && l2Adv.scope === 'all' && !compareOp(d2, l2Adv.op, l2Adv.num)) {
              return false;
            }
            const d3 = getLine3Transition(y, x);
            if (fixedL3 !== null && d3 !== fixedL3) return false;
            if (l3Adv && l3Adv.scope === 'all' && !compareOp(d3, l3Adv.op, l3Adv.num)) {
              return false;
            }
            return true;
          });
        });
        if (nextLeft.length !== leftDom.length) {
          posDomains[edge] = nextLeft;
          changed = true;
        }
      }
    }
  }

  const unionSet = new Set<number>();
  for (let pos = 0; pos < 5; pos++) {
    if (posDomains[pos].length === 0) impossible = true;
    for (const n of posDomains[pos]) unionSet.add(n);
  }

  for (const f of fixedNumbers) {
    if (!unionSet.has(f)) {
      impossible = true;
    }
  }

  const searchNumsBitSet = new Uint8Array(51);
  for (const n of searchNums) searchNumsBitSet[n] = 1;

  let searchL1Mask = 0;
  for (const d of searchL1) searchL1Mask |= 1 << d;

  const l2IdxMap = new Int8Array(50).fill(-1);
  searchL2.forEach((d, idx) => {
    l2IdxMap[d] = idx;
  });

  let searchL3Mask = 0;
  for (const d of searchL3) searchL3Mask |= 1 << d;

  let searchL4Mask = 0;
  for (const d of searchL4) searchL4Mask |= 1 << d;
  const absAllowedSet =
    absExact && searchAbs.length > 0 ? new Set<number>(searchAbs) : null;

  return {
    impossible,
    posDomains,
    unionDomain: Array.from(unionSet).sort((a, b) => a - b),
    fixedNumbers,
    posFilters,
    searchNums,
    searchNumsBitSet,
    reqMainHits,
    searchL1Mask,
    reqL1Hits,
    l2IdxMap,
    reqL2Hits,
    searchL3Mask,
    reqL3Hits,
    searchL4Mask,
    reqL4Hits,
    searchAbs,
    absMatchMode,
    absExact,
    absAllowedSet,
    allowedP,
    allowedL1P,
    allowedLow,
    allowedML1,
    allowedML2,
    allowedML3,
    allowedML4,
    allowedCulori,
    allowedPP,
    allowedPI,
    allowedIP,
    allowedII,
    minDigitOcc,
    maxDigitOcc,
    minDistinctDigits,
    maxDistinctDigits,
    distinctAbsRule,
    absRootRule,
    l1Adv,
    l2Adv,
    l3Adv,
    l1SumRule,
    l2SumRule,
    l3SumRule,
    l1DistinctRule,
    l2DistinctRule,
    l3DistinctRule,
    l2MinRule,
    l2MaxRule,
    consecutivePairsRule,
    leftGapRule,
    rightGapRule,
    marginBalanceRule,
    l1SumAllowed,
    l2SumAllowed,
    l3SumAllowed,
    l1UniqAllowed,
    l2UniqAllowed,
    l3UniqAllowed,
    bDigitSumAllowed,
    l2Stat,
    hasL2Stat,
  };
}

function canReachSetCount(
  current: number,
  remaining: number,
  allowed: Set<number>
): boolean {
  const maxReach = current + remaining;
  for (const v of allowed) {
    if (v >= current && v <= maxReach) return true;
  }
  return false;
}

function runBacktrackPass(
  spec: CompiledMainSolverSpec,
  historicalKeys: Set<string>,
  generatedKeys: Set<string>,
  usedFreq: Map<number, number>,
  diverseSpread: boolean,
  maxSteps: number,
  searchAbove: Uint8Array,
  digitOccAbove: Uint8Array[],
  oddDigitOccAbove: Uint8Array[],
  evenDigitOccAbove: Uint8Array[],
  enumerateOptions?: {
    collectOut: number[][];
    collectLimit: number;
    leafValidator?: (nums: number[]) => boolean;
    stepRef: { steps: number };
    totalCountRef?: { count: number };
    countLimit?: number;
  }
): number[] | null {
  const isEnumerating = Boolean(enumerateOptions);
  const orderedPosDomains = spec.posDomains.map((dom) =>
    isEnumerating
      ? [...dom].sort((a, b) => a - b)
      : buildOrderedCandidates(dom, usedFreq, diverseSpread)
  );

  const minP = Math.min(...spec.allowedP);
  const maxP = Math.max(...spec.allowedP);
  const maxI = 5 - minP;
  const minPP = Math.min(...spec.allowedPP);
  const minPI = Math.min(...spec.allowedPI);
  const minIP = Math.min(...spec.allowedIP);
  const minII = Math.min(...spec.allowedII);
  const hasMLFilter =
    spec.allowedML1.size < 6 ||
    spec.allowedML2.size < 6 ||
    spec.allowedML3.size < 6 ||
    spec.allowedML4.size < 6;
  const minML1 = Math.min(...spec.allowedML1);
  const minML2 = Math.min(...spec.allowedML2);
  const minML3 = Math.min(...spec.allowedML3);
  const minML4 = Math.min(...spec.allowedML4);

  const chosen = [0, 0, 0, 0, 0];
  const digitCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let curDigitSum = 0;
  let steps = 0;
  const fixedSet = new Set(spec.fixedNumbers);

  let minDSAbove: Int16Array[] | null = null;
  let maxDSAbove: Int16Array[] | null = null;
  if (spec.bDigitSumAllowed) {
    minDSAbove = Array.from({ length: 5 }, () => new Int16Array(51));
    maxDSAbove = Array.from({ length: 5 }, () => new Int16Array(51));
    for (let n = 0; n <= 50; n++) {
      const dsList: number[] = [];
      for (let v = n + 1; v <= 50; v++) {
        dsList.push(v < 10 ? v : Math.floor(v / 10) + (v % 10));
      }
      dsList.sort((a, b) => a - b);
      for (let rem = 1; rem <= 4; rem++) {
        if (dsList.length < rem) {
          minDSAbove[rem][n] = 999;
          maxDSAbove[rem][n] = -1;
        } else {
          let minS = 0;
          let maxS = 0;
          for (let k = 0; k < rem; k++) {
            minS += dsList[k];
            maxS += dsList[dsList.length - 1 - k];
          }
          minDSAbove[rem][n] = minS;
          maxDSAbove[rem][n] = maxS;
        }
      }
    }
  }

  const dfs = (
    pos: number,
    prevNum: number,
    prevC2: number,
    curP: number,
    curLow: number,
    curPP: number,
    curPI: number,
    curIP: number,
    curII: number,
    curMainHits: number,
    curL1Mask: number,
    curL1Hits: number,
    curL2Mask: bigint,
    curL2Hits: number,
    curL3Mask: number,
    curL3Hits: number,
    curL4Mask: number,
    curL4Hits: number,
    curDistinctDigits: number,
    curFixedMatched: number,
    l1AdvMatches: number,
    l2AdvMatches: number,
    l3AdvMatches: number
  ): number[] | null => {
    if (steps >= maxSteps) return null;
    if (pos === 5) {
      if (curFixedMatched < spec.fixedNumbers.length) return null;
      if (spec.l1Adv && spec.l1Adv.scope === 'any' && l1AdvMatches < spec.l1Adv.minCount) {
        return null;
      }
      if (spec.l2Adv && spec.l2Adv.scope === 'any' && l2AdvMatches < spec.l2Adv.minCount) {
        return null;
      }
      if (spec.l3Adv && spec.l3Adv.scope === 'any' && l3AdvMatches < spec.l3Adv.minCount) {
        return null;
      }
      if (
        spec.l1SumRule ||
        spec.l2SumRule ||
        spec.l3SumRule ||
        spec.l1DistinctRule ||
        spec.l2DistinctRule ||
        spec.l3DistinctRule ||
        spec.l2MinRule ||
        spec.l2MaxRule ||
        spec.consecutivePairsRule ||
        spec.leftGapRule ||
        spec.rightGapRule ||
        spec.marginBalanceRule ||
        spec.l1SumAllowed ||
        spec.l2SumAllowed ||
        spec.l3SumAllowed ||
        spec.l1UniqAllowed ||
        spec.l2UniqAllowed ||
        spec.l3UniqAllowed ||
        spec.hasL2Stat
      ) {
        const l1Vals = [
          analyzeNumber(chosen[0]).digitDiff,
          analyzeNumber(chosen[1]).digitDiff,
          analyzeNumber(chosen[2]).digitDiff,
          analyzeNumber(chosen[3]).digitDiff,
          analyzeNumber(chosen[4]).digitDiff,
        ];
        if (spec.l1SumRule || spec.l1SumAllowed) {
          const s1 = l1Vals[0] + l1Vals[1] + l1Vals[2] + l1Vals[3] + l1Vals[4];
          if (spec.l1SumRule && !compareOp(s1, spec.l1SumRule.op, spec.l1SumRule.num)) {
            return null;
          }
          if (spec.l1SumAllowed && !spec.l1SumAllowed.has(s1)) return null;
        }
        if (spec.l1DistinctRule || spec.l1UniqAllowed) {
          const u1 = new Set(l1Vals).size;
          if (spec.l1DistinctRule && !compareOp(u1, spec.l1DistinctRule.op, spec.l1DistinctRule.num)) {
            return null;
          }
          if (spec.l1UniqAllowed && !spec.l1UniqAllowed.has(u1)) return null;
        }
        if (spec.l2SumRule || spec.l2SumAllowed || spec.hasL2Stat) {
          const s2 = chosen[4] - chosen[0];
          if (spec.l2SumRule && !compareOp(s2, spec.l2SumRule.op, spec.l2SumRule.num)) {
            return null;
          }
          if (spec.l2SumAllowed && !spec.l2SumAllowed.has(s2)) return null;
          if (spec.l2Stat.spanMin !== null && s2 < spec.l2Stat.spanMin) return null;
          if (spec.l2Stat.spanMax !== null && s2 > spec.l2Stat.spanMax) return null;
        }
        if (
          spec.l2DistinctRule ||
          spec.l2UniqAllowed ||
          spec.l2MinRule ||
          spec.l2MaxRule ||
          spec.consecutivePairsRule ||
          spec.hasL2Stat
        ) {
          const l2Vals = [
            chosen[1] - chosen[0],
            chosen[2] - chosen[1],
            chosen[3] - chosen[2],
            chosen[4] - chosen[3],
          ];
          if (spec.l2DistinctRule || spec.l2UniqAllowed) {
            const u2 = new Set(l2Vals).size;
            if (spec.l2DistinctRule && !compareOp(u2, spec.l2DistinctRule.op, spec.l2DistinctRule.num)) {
              return null;
            }
            if (spec.l2UniqAllowed && !spec.l2UniqAllowed.has(u2)) return null;
          }
          if (spec.l2MinRule || spec.l2Stat.minLow !== null || spec.l2Stat.minHigh !== null) {
            const minG = Math.min(...l2Vals);
            if (spec.l2MinRule && !compareOp(minG, spec.l2MinRule.op, spec.l2MinRule.num)) return null;
            if (spec.l2Stat.minLow !== null && minG < spec.l2Stat.minLow) return null;
            if (spec.l2Stat.minHigh !== null && minG > spec.l2Stat.minHigh) return null;
          }
          if (spec.l2MaxRule || spec.l2Stat.maxLow !== null || spec.l2Stat.maxHigh !== null) {
            const maxG = Math.max(...l2Vals);
            if (spec.l2MaxRule && !compareOp(maxG, spec.l2MaxRule.op, spec.l2MaxRule.num)) return null;
            if (spec.l2Stat.maxLow !== null && maxG < spec.l2Stat.maxLow) return null;
            if (spec.l2Stat.maxHigh !== null && maxG > spec.l2Stat.maxHigh) return null;
          }
          if (spec.consecutivePairsRule || spec.l2Stat.lipiteMode !== 'all') {
            let pairs = 0;
            for (let gIdx = 0; gIdx < 4; gIdx++) {
              if (l2Vals[gIdx] === 1) pairs++;
            }
            if (
              spec.consecutivePairsRule &&
              !compareOp(pairs, spec.consecutivePairsRule.op, spec.consecutivePairsRule.num)
            ) {
              return null;
            }
            if (!matchesLipiteMode(pairs, spec.l2Stat.lipiteMode)) {
              return null;
            }
          }
        }
        if (spec.leftGapRule || spec.rightGapRule || spec.marginBalanceRule) {
          const leftG = chosen[0] - 1;
          const rightG = 50 - chosen[4];
          if (spec.leftGapRule && !compareOp(leftG, spec.leftGapRule.op, spec.leftGapRule.num)) {
            return null;
          }
          if (spec.rightGapRule && !compareOp(rightG, spec.rightGapRule.op, spec.rightGapRule.num)) {
            return null;
          }
          if (
            spec.marginBalanceRule &&
            !compareOp(Math.abs(leftG - rightG), spec.marginBalanceRule.op, spec.marginBalanceRule.num)
          ) {
            return null;
          }
        }
        if (spec.l3SumRule || spec.l3DistinctRule || spec.l3SumAllowed || spec.l3UniqAllowed) {
          const l3Vals = [
            getLine3Transition(chosen[0], chosen[1]),
            getLine3Transition(chosen[1], chosen[2]),
            getLine3Transition(chosen[2], chosen[3]),
            getLine3Transition(chosen[3], chosen[4]),
          ];
          if (spec.l3SumRule || spec.l3SumAllowed) {
            const s3 = l3Vals[0] + l3Vals[1] + l3Vals[2] + l3Vals[3];
            if (spec.l3SumRule && !compareOp(s3, spec.l3SumRule.op, spec.l3SumRule.num)) {
              return null;
            }
            if (spec.l3SumAllowed && !spec.l3SumAllowed.has(s3)) return null;
          }
          if (spec.l3DistinctRule || spec.l3UniqAllowed) {
            const u3 = new Set(l3Vals).size;
            if (spec.l3DistinctRule && !compareOp(u3, spec.l3DistinctRule.op, spec.l3DistinctRule.num)) {
              return null;
            }
            if (spec.l3UniqAllowed && !spec.l3UniqAllowed.has(u3)) return null;
          }
        }
      }

      if (spec.bDigitSumAllowed && !spec.bDigitSumAllowed.has(curDigitSum)) {
        return null;
      }

      if (spec.searchAbs.length > 0 || spec.distinctAbsRule || spec.absRootRule) {
        if (spec.absRootRule) {
          const rootVal = getAbsoluteValue(
            chosen[0] + chosen[1] + chosen[2] + chosen[3] + chosen[4]
          );
          if (!compareOp(rootVal, spec.absRootRule.op, spec.absRootRule.num)) {
            return null;
          }
        }
        if (spec.searchAbs.length > 0 || spec.distinctAbsRule) {
          const presentAbs = new Set<number>();
          for (let idx = 0; idx < 5; idx++) {
            presentAbs.add(getAbsoluteValue(chosen[idx]));
          }
          if (
            spec.distinctAbsRule &&
            !compareOp(presentAbs.size, spec.distinctAbsRule.op, spec.distinctAbsRule.num)
          ) {
            return null;
          }
          if (spec.searchAbs.length > 0) {
            if (spec.absExact && spec.absAllowedSet) {
              if (presentAbs.size !== spec.absAllowedSet.size) return null;
              for (const v of spec.absAllowedSet) {
                if (!presentAbs.has(v)) return null;
              }
            } else {
              let hits = 0;
              for (const v of spec.searchAbs) {
                if (presentAbs.has(v)) hits++;
              }
              const need = requiredMainMatchHits(spec.searchAbs.length, spec.absMatchMode);
              if (hits < need) return null;
            }
          }
        }
      }

      const key = chosen.join(',');
      if (generatedKeys.has(key) || historicalKeys.has(key)) return null;
      if (enumerateOptions) {
        const shouldCollect =
          enumerateOptions.collectOut.length < enumerateOptions.collectLimit;
        if (enumerateOptions.leafValidator && !enumerateOptions.leafValidator(chosen)) {
          return null;
        }
        if (enumerateOptions.totalCountRef) {
          enumerateOptions.totalCountRef.count++;
        }
        if (shouldCollect) {
          enumerateOptions.collectOut.push([...chosen]);
        }
        if (enumerateOptions.countLimit !== undefined && enumerateOptions.totalCountRef) {
          if (enumerateOptions.totalCountRef.count >= enumerateOptions.countLimit) {
            return [...chosen];
          }
          return null;
        }
        if (enumerateOptions.collectOut.length >= enumerateOptions.collectLimit) {
          return [...chosen];
        }
        return null;
      }
      return [...chosen];
    }

    const rem = 4 - pos;
    const domain = orderedPosDomains[pos];

    for (let i = 0; i < domain.length; i++) {
      steps++;
      if (steps >= maxSteps) return null;

      const n = domain[i];
      if (n <= prevNum) continue;
      if (spec.absAllowedSet && !spec.absAllowedSet.has(getAbsoluteValue(n))) continue;

      const nextFixedMatched = curFixedMatched + (fixedSet.has(n) ? 1 : 0);
      if (nextFixedMatched + rem < spec.fixedNumbers.length) continue;

      const nextMainHits = curMainHits + spec.searchNumsBitSet[n];
      if (
        spec.reqMainHits > 0 &&
        nextMainHits + Math.min(rem, searchAbove[n]) < spec.reqMainHits
      ) {
        continue;
      }

      const info = analyzeNumber(n);

      // Line 1 & L1 adv
      let nextL1AdvMatches = l1AdvMatches;
      if (spec.l1Adv) {
        const ok1 = compareOp(info.digitDiff, spec.l1Adv.op, spec.l1Adv.num);
        if (spec.l1Adv.scope === 'all' && !ok1) continue;
        if (ok1) nextL1AdvMatches++;
        if (spec.l1Adv.scope === 'any' && nextL1AdvMatches + rem < spec.l1Adv.minCount) {
          continue;
        }
      }

      const l1Bit = 1 << info.digitDiff;
      const isNewL1Target =
        (spec.searchL1Mask & l1Bit) !== 0 && (curL1Mask & l1Bit) === 0;
      const nextL1Mask = curL1Mask | l1Bit;
      const nextL1Hits = curL1Hits + (isNewL1Target ? 1 : 0);
      if (spec.reqL1Hits > 0 && nextL1Hits + rem < spec.reqL1Hits) continue;

      // Line 2 & Line 3 (edges when pos > 0)
      let nextL2Mask = curL2Mask;
      let nextL2Hits = curL2Hits;
      let nextL3Mask = curL3Mask;
      let nextL3Hits = curL3Hits;
      let nextL2AdvMatches = l2AdvMatches;
      let nextL3AdvMatches = l3AdvMatches;

      // Early feasibility pruning for distance, span & margin rules
      if (pos === 0 && spec.l2Stat.spanMin !== null && n + spec.l2Stat.spanMin > 50) {
        continue;
      }
      if (pos === 0 && spec.l2Stat.spanMax !== null && n + 4 > 50) {
        continue;
      }
      if (pos > 0 && spec.l2Stat.spanMax !== null && n - chosen[0] + rem > spec.l2Stat.spanMax) {
        continue;
      }
      if (pos === 4 && spec.l2Stat.spanMin !== null && n - chosen[0] < spec.l2Stat.spanMin) {
        continue;
      }
      if (spec.l2MinRule && (spec.l2MinRule.op === '>=' || spec.l2MinRule.op === '=')) {
        const minGap = spec.l2MinRule.num;
        if (n + rem * minGap > 50) continue;
      }
      if (spec.l2Stat.minLow !== null && n + rem * spec.l2Stat.minLow > 50) {
        continue;
      }
      if (pos === 4 && spec.marginBalanceRule) {
        const leftG = chosen[0] - 1;
        const rightG = 50 - n;
        if (!compareOp(Math.abs(leftG - rightG), spec.marginBalanceRule.op, spec.marginBalanceRule.num)) {
          continue;
        }
      }

      if (pos > 0) {
        const d2 = n - prevNum;
        if (spec.l2MinRule) {
          if ((spec.l2MinRule.op === '>=' || spec.l2MinRule.op === '=') && d2 < spec.l2MinRule.num) {
            continue;
          }
        }
        if (spec.l2Stat.minLow !== null && d2 < spec.l2Stat.minLow) {
          continue;
        }
        if (spec.l2MaxRule) {
          if ((spec.l2MaxRule.op === '<=' || spec.l2MaxRule.op === '=') && d2 > spec.l2MaxRule.num) {
            continue;
          }
        }
        if (spec.l2Stat.maxHigh !== null && d2 > spec.l2Stat.maxHigh) {
          continue;
        }
        if (
          spec.consecutivePairsRule &&
          spec.consecutivePairsRule.num === 0 &&
          (spec.consecutivePairsRule.op === '=' || spec.consecutivePairsRule.op === '<=') &&
          d2 === 1
        ) {
          continue;
        }
        if (spec.l2Stat.lipiteMode === '0' && d2 === 1) {
          continue;
        }
        if (
          spec.posFilters.line2[pos - 1] !== null &&
          d2 !== spec.posFilters.line2[pos - 1]
        ) {
          continue;
        }
        if (spec.l2Adv) {
          const ok2 = compareOp(d2, spec.l2Adv.op, spec.l2Adv.num);
          if (spec.l2Adv.scope === 'all' && !ok2) continue;
          if (ok2) nextL2AdvMatches++;
          if (spec.l2Adv.scope === 'any' && nextL2AdvMatches + rem < spec.l2Adv.minCount) {
            continue;
          }
        }

        if (spec.l2IdxMap[d2] !== -1) {
          const bit2 = 1n << BigInt(d2);
          if ((curL2Mask & bit2) === 0n) {
            nextL2Mask = curL2Mask | bit2;
            nextL2Hits = curL2Hits + 1;
          }
        }
        if (spec.reqL2Hits > 0 && nextL2Hits + rem < spec.reqL2Hits) continue;

        const d3 = Math.abs(prevC2 - getMarginalStartDigit(n));
        if (
          spec.posFilters.line3[pos - 1] !== null &&
          d3 !== spec.posFilters.line3[pos - 1]
        ) {
          continue;
        }
        if (spec.l3Adv) {
          const ok3 = compareOp(d3, spec.l3Adv.op, spec.l3Adv.num);
          if (spec.l3Adv.scope === 'all' && !ok3) continue;
          if (ok3) nextL3AdvMatches++;
          if (spec.l3Adv.scope === 'any' && nextL3AdvMatches + rem < spec.l3Adv.minCount) {
            continue;
          }
        }

        const l3Bit = 1 << d3;
        if ((spec.searchL3Mask & l3Bit) !== 0 && (curL3Mask & l3Bit) === 0) {
          nextL3Mask = curL3Mask | l3Bit;
          nextL3Hits = curL3Hits + 1;
        }
        if (spec.reqL3Hits > 0 && nextL3Hits + rem < spec.reqL3Hits) continue;
      }

      // Parity & Halves & Categories & Culori bounds
      const nextP = curP + (n % 2 === 0 ? 1 : 0);
      if (!canReachSetCount(nextP, rem, spec.allowedP)) continue;
      const nextI = pos + 1 - nextP;

      const nextLow = curLow + (n <= 25 ? 1 : 0);
      if (!canReachSetCount(nextLow, rem, spec.allowedLow)) continue;

      if (hasMLFilter) {
        let ml1 = 0;
        let ml2 = 0;
        let ml3 = 0;
        let ml4 = 0;
        for (let k = 0; k < pos; k++) {
          const prev = chosen[k];
          if (prev <= 25) {
            if (prev % 2 === 0) ml1++;
            else ml2++;
          } else if (prev % 2 === 0) ml3++;
          else ml4++;
        }
        if (n <= 25) {
          if (n % 2 === 0) ml1++;
          else ml2++;
        } else if (n % 2 === 0) ml3++;
        else ml4++;
        if (
          !canReachSetCount(ml1, rem, spec.allowedML1) ||
          !canReachSetCount(ml2, rem, spec.allowedML2) ||
          !canReachSetCount(ml3, rem, spec.allowedML3) ||
          !canReachSetCount(ml4, rem, spec.allowedML4)
        ) {
          continue;
        }
        const defML =
          (ml1 < minML1 ? minML1 - ml1 : 0) +
          (ml2 < minML2 ? minML2 - ml2 : 0) +
          (ml3 < minML3 ? minML3 - ml3 : 0) +
          (ml4 < minML4 ? minML4 - ml4 : 0);
        if (defML > rem) continue;
      }

      const nextPP = curPP + (info.category === 'PP' ? 1 : 0);
      if (!canReachSetCount(nextPP, rem, spec.allowedPP)) continue;

      const nextPI = curPI + (info.category === 'PI' ? 1 : 0);
      if (!canReachSetCount(nextPI, rem, spec.allowedPI)) continue;

      const nextIP = curIP + (info.category === 'IP' ? 1 : 0);
      if (!canReachSetCount(nextIP, rem, spec.allowedIP)) continue;

      const nextII = curII + (info.category === 'II' ? 1 : 0);
      if (!canReachSetCount(nextII, rem, spec.allowedII)) continue;
      // L1 distance is even iff c1 and c2 share parity (PP or II)
      if (!canReachSetCount(nextPP + nextII, rem, spec.allowedL1P)) continue;

      // Joint deficit checks across PP/PI/IP/II and P/I
      const defPP = nextPP < minPP ? minPP - nextPP : 0;
      const defPI = nextPI < minPI ? minPI - nextPI : 0;
      const defIP = nextIP < minIP ? minIP - nextIP : 0;
      const defII = nextII < minII ? minII - nextII : 0;
      if (defPP + defPI + defIP + defII > rem) continue;
      if (nextP + defPP + defIP > maxP) continue;
      if (nextI + defPI + defII > maxI) continue;

      const nextCulori =
        (nextPP > 0 ? 1 : 0) +
        (nextPI > 0 ? 1 : 0) +
        (nextIP > 0 ? 1 : 0) +
        (nextII > 0 ? 1 : 0);
      if (!canReachSetCount(nextCulori, Math.min(rem, 4 - nextCulori), spec.allowedCulori)) {
        continue;
      }

      // Line 4 singular digits & repetition limits
      const digs = getNumberDigits(n);
      const dA = digs[0];
      const dB = digs.length === 2 ? digs[1] : -1;

      digitCounts[dA]++;
      if (dB !== -1) digitCounts[dB]++;

      let digitBad = digitCounts[dA] > spec.maxDigitOcc[dA];
      if (!digitBad && dB !== -1 && digitCounts[dB] > spec.maxDigitOcc[dB]) {
        digitBad = true;
      }

      let nextDistinct = curDistinctDigits;
      let nextL4Mask = curL4Mask;
      let nextL4Hits = curL4Hits;

      if (!digitBad) {
        if (digitCounts[dA] === 1) nextDistinct++;
        else if (dB === dA && digitCounts[dA] === 2) nextDistinct++;
        if (dB !== -1 && dB !== dA && digitCounts[dB] === 1) nextDistinct++;

        if (nextDistinct > spec.maxDistinctDigits) digitBad = true;
        if (!digitBad && nextDistinct + rem * 2 < spec.minDistinctDigits) {
          digitBad = true;
        }

        if (!digitBad) {
          const bitA = 1 << dA;
          if ((spec.searchL4Mask & bitA) !== 0 && (nextL4Mask & bitA) === 0) {
            nextL4Mask |= bitA;
            nextL4Hits++;
          }
          if (dB !== -1) {
            const bitB = 1 << dB;
            if ((spec.searchL4Mask & bitB) !== 0 && (nextL4Mask & bitB) === 0) {
              nextL4Mask |= bitB;
              nextL4Hits++;
            }
          }
          if (spec.reqL4Hits > 0 && nextL4Hits + rem * 2 < spec.reqL4Hits) {
            digitBad = true;
          }
        }

        if (!digitBad) {
          const maxRemDig = rem * 2;
          const mustAllBeOdd = nextP === maxP && nextPP >= minPP && nextIP >= minIP;
          const mustAllBeEven = nextI === maxI && nextPI >= minPI && nextII >= minII;
          const occLookup = mustAllBeOdd
            ? oddDigitOccAbove
            : mustAllBeEven
              ? evenDigitOccAbove
              : digitOccAbove;
          for (let d = 0; d < 10; d++) {
            const need = spec.minDigitOcc[d] - digitCounts[d];
            if (need > 0 && (need > maxRemDig || occLookup[d][n] < need)) {
              digitBad = true;
              break;
            }
          }
        }
      }

      if (!digitBad && spec.bDigitSumAllowed && minDSAbove && maxDSAbove) {
        const dsVal = dB === -1 ? dA : dA + dB;
        const nextDS = curDigitSum + dsVal;
        const lo = nextDS + (rem > 0 ? minDSAbove[rem][n] : 0);
        const hi = nextDS + (rem > 0 ? maxDSAbove[rem][n] : 0);
        let reachable = false;
        for (const t of spec.bDigitSumAllowed) {
          if (t >= lo && t <= hi) {
            reachable = true;
            break;
          }
        }
        if (!reachable) digitBad = true;
      }

      if (!digitBad) {
        const dsVal = dB === -1 ? dA : dA + dB;
        curDigitSum += dsVal;
        chosen[pos] = n;
        const found = dfs(
          pos + 1,
          n,
          info.c2,
          nextP,
          nextLow,
          nextPP,
          nextPI,
          nextIP,
          nextII,
          nextMainHits,
          nextL1Mask,
          nextL1Hits,
          nextL2Mask,
          nextL2Hits,
          nextL3Mask,
          nextL3Hits,
          nextL4Mask,
          nextL4Hits,
          nextDistinct,
          nextFixedMatched,
          nextL1AdvMatches,
          nextL2AdvMatches,
          nextL3AdvMatches
        );
        curDigitSum -= dsVal;
        if (found) return found;
      }

      digitCounts[dA]--;
      if (dB !== -1) digitCounts[dB]--;
    }

    if (enumerateOptions) {
      enumerateOptions.stepRef.steps = steps;
    }
    return null;
  };

  const res = dfs(
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0n,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
  );
  if (enumerateOptions) {
    enumerateOptions.stepRef.steps = steps;
  }
  return res;
}

function buildSolverLookupTables(spec: CompiledMainSolverSpec) {
  const searchAbove = new Uint8Array(51);
  for (let n = 0; n <= 50; n++) {
    let c = 0;
    for (const s of spec.searchNums) {
      if (s > n) c++;
    }
    searchAbove[n] = c;
  }

  const digitOccAbove = Array.from({ length: 10 }, () => new Uint8Array(51));
  const oddDigitOccAbove = Array.from({ length: 10 }, () => new Uint8Array(51));
  const evenDigitOccAbove = Array.from({ length: 10 }, () => new Uint8Array(51));

  for (const cand of spec.unionDomain) {
    const digs = getNumberDigits(cand);
    const isEven = cand % 2 === 0;
    for (const d of digs) {
      for (let prev = 0; prev < cand; prev++) {
        digitOccAbove[d][prev]++;
        if (isEven) evenDigitOccAbove[d][prev]++;
        else oddDigitOccAbove[d][prev]++;
      }
    }
  }

  return { searchAbove, digitOccAbove, oddDigitOccAbove, evenDigitOccAbove };
}

function solveMainBacktrackingV2(
  spec: CompiledMainSolverSpec,
  cfg: Generator2Config,
  historicalKeys: Set<string>,
  generatedKeys: Set<string>,
  usedFreq: Map<number, number>,
  maxSteps: number
): number[] | null {
  if (spec.impossible) return null;

  const { searchAbove, digitOccAbove, oddDigitOccAbove, evenDigitOccAbove } =
    buildSolverLookupTables(spec);

  const firstTry = runBacktrackPass(
    spec,
    historicalKeys,
    generatedKeys,
    usedFreq,
    cfg.diverseSpread,
    maxSteps,
    searchAbove,
    digitOccAbove,
    oddDigitOccAbove,
    evenDigitOccAbove
  );
  if (firstTry || !cfg.diverseSpread) return firstTry;

  // Fallback pass without strict frequency ordering so valid sparse combinations are never missed
  return runBacktrackPass(
    spec,
    historicalKeys,
    generatedKeys,
    usedFreq,
    false,
    maxSteps,
    searchAbove,
    digitOccAbove,
    oddDigitOccAbove,
    evenDigitOccAbove
  );
}

function pickRandomMainSample(
  spec: CompiledMainSolverSpec,
  usedFreq: Map<number, number>,
  diverseSpread: boolean
): number[] | null {
  if (spec.unionDomain.length < 5) return null;
  const picked = [...spec.fixedNumbers];
  const pickedSet = new Set(picked);

  // If searchNums exists with >=K mode, pre-pick required hits when helpful
  if (
    spec.searchNums.length > 0 &&
    picked.length < 5 &&
    spec.reqMainHits > picked.length
  ) {
    const eligPool = spec.searchNums.filter(
      (n) => !pickedSet.has(n) && spec.unionDomain.includes(n)
    );
    if (eligPool.length < spec.reqMainHits - picked.length) return null;
    const ordered = buildOrderedCandidates(eligPool, usedFreq, diverseSpread);
    for (let i = 0; i < spec.reqMainHits - spec.fixedNumbers.length; i++) {
      picked.push(ordered[i]);
      pickedSet.add(ordered[i]);
    }
  }

  // Ensure required singular digits (minDigitOcc) are seeded early when possible
  for (let d = 0; d < 10 && picked.length < 5; d++) {
    if (spec.minDigitOcc[d] <= 0) continue;
    let have = 0;
    for (const n of picked) {
      for (const dg of getNumberDigits(n)) {
        if (dg === d) have++;
      }
    }
    if (have >= spec.minDigitOcc[d]) continue;
    const matching = spec.unionDomain.filter(
      (n) => !pickedSet.has(n) && getNumberDigits(n).includes(d)
    );
    if (matching.length === 0) break;
    const orderedMatch = buildOrderedCandidates(matching, usedFreq, diverseSpread);
    const chosen =
      orderedMatch[Math.floor(Math.random() * Math.min(orderedMatch.length, 6))];
    picked.push(chosen);
    pickedSet.add(chosen);
  }

  const remainingCandidates = buildOrderedCandidates(
    spec.unionDomain.filter((n) => !pickedSet.has(n)),
    usedFreq,
    diverseSpread
  );

  if (remainingCandidates.length < 5 - picked.length) return null;
  if (!diverseSpread) {
    for (let i = 0; picked.length < 5; i++) {
      picked.push(remainingCandidates[i]);
    }
  } else {
    // Soft low-frequency preference while keeping ALL domain elements reachable
    const pool = [...remainingCandidates];
    while (picked.length < 5 && pool.length > 0) {
      // Bias index toward lower-frequency front while preserving full reachability
      const u = Math.random();
      const idx = Math.floor(u * u * pool.length);
      picked.push(pool[idx]);
      pool.splice(idx, 1);
    }
  }

  return picked.sort((a, b) => a - b);
}

function chooseEuroPairForVariant(
  validPairs: Array<[number, number]>,
  usedEuroFreq: Map<number, number>,
  diverseSpread: boolean
): [number, number] {
  if (!diverseSpread || validPairs.length <= 1) {
    return validPairs[Math.floor(Math.random() * validPairs.length)];
  }
  const scored = shuffleArray(validPairs).sort((a, b) => {
    const scoreA = (usedEuroFreq.get(a[0]) ?? 0) + (usedEuroFreq.get(a[1]) ?? 0);
    const scoreB = (usedEuroFreq.get(b[0]) ?? 0) + (usedEuroFreq.get(b[1]) ?? 0);
    return scoreA - scoreB;
  });
  return scored[0];
}

export function generateCombinationsV2(
  config: Generator2Config,
  historicalDraws: Draw[],
  lockedMap?: Record<number, Draw>,
  options?: {
    maxBacktrackSteps?: number;
    sampleLimit?: number;
    precomputedHistoricalKeys?: Set<string>;
    latestMainNumbers?: number[];
    precomputedValidEuroPairs?: Array<[number, number]>;
    precomputedSpec?: CompiledMainSolverSpec;
  }
): {
  combos: Draw[];
  impossible: boolean;
  unfilledCount: number;
  samplingStats: {
    attempts: number;
    accepted: number;
    acceptRatePct: number;
  };
} {
  const norm = normalizeGenerator2Config(config);
  const validEuroPairs =
    options?.precomputedValidEuroPairs ?? getValidEuroPairsV2(norm);
  if (validEuroPairs.length === 0) {
    const lockedOnly: Draw[] = [];
    if (lockedMap) {
      for (let i = 0; i < norm.count; i++) {
        if (lockedMap[i]) {
          lockedOnly.push({ ...lockedMap[i], date: `Varianta #${i + 1}` });
        }
      }
    }
    return {
      combos: lockedOnly,
      impossible: true,
      unfilledCount: norm.count - lockedOnly.length,
      samplingStats: {
        attempts: 0,
        accepted: lockedOnly.length,
        acceptRatePct: 0,
      },
    };
  }

  const latestMainNums =
    options?.latestMainNumbers ??
    (historicalDraws.length > 0 ? historicalDraws[0].mainNumbers : []);
  const latestMainSet = new Set(latestMainNums);
  const spec =
    options?.precomputedSpec ?? compileMainSolverSpec(norm, latestMainSet);

  const historicalKeys =
    options?.precomputedHistoricalKeys ??
    new Set(
      historicalDraws.map((d) =>
        [...d.mainNumbers].sort((a, b) => a - b).join(',')
      )
    );
  const generatedKeys = new Set<string>();
  const usedFreq = new Map<number, number>();
  const usedEuroFreq = new Map<number, number>();

  if (lockedMap) {
    for (let i = 0; i < norm.count; i++) {
      const locked = lockedMap[i];
      if (locked) {
        generatedKeys.add([...locked.mainNumbers].sort((a, b) => a - b).join(','));
        for (const n of locked.mainNumbers) {
          usedFreq.set(n, (usedFreq.get(n) ?? 0) + 1);
        }
        for (const e of locked.euroNumbers) {
          usedEuroFreq.set(e, (usedEuroFreq.get(e) ?? 0) + 1);
        }
      }
    }
  }

  const results: Draw[] = [];
  let unfilledCount = 0;
  let totalAttempts = 0;

  // Use random fast-path only when strict positional/L2/L3/L4-exact constraints aren't active
  const searchL2 = parseLine2MainDiffs(norm.searchLine2);
  const searchL3 = parseDigitDiffs(norm.searchLine3);
  const searchL4 = parseDigitDiffs(norm.searchLine4);
  const searchAbs = parseAbsValues(norm.searchAbs ?? '');
  const allowRandomFastPath =
    !spec.impossible &&
    !hasActivePositionalFilters(norm.posFilters) &&
    !(norm.line4Exact && searchL4.length > 0) &&
    searchAbs.length === 0 &&
    searchL2.length === 0 &&
    searchL3.length === 0 &&
    !spec.l2Adv &&
    !spec.l3Adv &&
    !spec.l1SumRule &&
    !spec.l2SumRule &&
    !spec.l3SumRule &&
    !spec.l1DistinctRule &&
    !spec.l2DistinctRule &&
    !spec.l3DistinctRule &&
    !spec.l2MinRule &&
    !spec.l2MaxRule &&
    !spec.consecutivePairsRule &&
    !spec.leftGapRule &&
    !spec.rightGapRule &&
    !spec.marginBalanceRule &&
    !spec.l1SumAllowed &&
    !spec.l2SumAllowed &&
    !spec.l3SumAllowed &&
    !spec.l1UniqAllowed &&
    !spec.l2UniqAllowed &&
    !spec.l3UniqAllowed &&
    !spec.bDigitSumAllowed &&
    !spec.distinctAbsRule &&
    !spec.absRootRule &&
    !spec.hasL2Stat &&
    spec.allowedL1P.size === 6 &&
    spec.allowedML1.size === 6 &&
    spec.allowedML2.size === 6 &&
    spec.allowedML3.size === 6 &&
    spec.allowedML4.size === 6;

  for (let i = 0; i < norm.count; i++) {
    if (lockedMap && lockedMap[i]) {
      results.push({
        ...lockedMap[i],
        date: `Varianta #${i + 1}`,
      });
      continue;
    }

    if (spec.impossible) {
      unfilledCount++;
      continue;
    }

    let main: number[] | null = null;
    const euro = chooseEuroPairForVariant(
      validEuroPairs,
      usedEuroFreq,
      norm.diverseSpread
    );

    if (allowRandomFastPath) {
      const sampleLimit = options?.sampleLimit ?? 900;
      let bestCandidate: number[] | null = null;
      let bestScore = Infinity;

      for (let guard = 0; guard < sampleLimit; guard++) {
        totalAttempts++;
        const candMain = pickRandomMainSample(spec, usedFreq, norm.diverseSpread);
        if (!candMain) break;
        const key = candMain.join(',');
        if (generatedKeys.has(key) || historicalKeys.has(key)) continue;

        const testDraw: Draw = {
          year: new Date().getFullYear(),
          date: 'temp',
          mainNumbers: candMain,
          euroNumbers: euro,
        };
        if (!matchesGenerator2Draw(testDraw, norm, latestMainSet)) continue;

        if (!norm.diverseSpread) {
          bestCandidate = candMain;
          break;
        }
        const score = candMain.reduce((acc, n) => acc + (usedFreq.get(n) ?? 0), 0);
        if (score < bestScore) {
          bestScore = score;
          bestCandidate = candMain;
          if (score === 0) break;
        }
        if (guard > 200 && bestCandidate) break;
      }

      if (bestCandidate) {
        main = bestCandidate;
      }
    }

    if (!main) {
      totalAttempts++;
      main = solveMainBacktrackingV2(
        spec,
        norm,
        historicalKeys,
        generatedKeys,
        usedFreq,
        options?.maxBacktrackSteps ?? 60000
      );
    }

    if (!main) {
      unfilledCount++;
      continue;
    }

    // Final exact verification guarantee
    const finalDraw: Draw = {
      year: new Date().getFullYear(),
      date: `Varianta #${i + 1}`,
      mainNumbers: main,
      euroNumbers: euro,
    };
    if (!matchesGenerator2Draw(finalDraw, norm, latestMainSet)) {
      unfilledCount++;
      continue;
    }

    generatedKeys.add(main.join(','));
    for (const n of main) {
      usedFreq.set(n, (usedFreq.get(n) ?? 0) + 1);
    }
    for (const e of euro) {
      usedEuroFreq.set(e, (usedEuroFreq.get(e) ?? 0) + 1);
    }
    results.push(finalDraw);
  }

  const accepted = results.length;
  const attemptsSafe = Math.max(totalAttempts, accepted);
  const acceptRatePct =
    attemptsSafe > 0 ? Math.min(100, (accepted / attemptsSafe) * 100) : 0;

  return {
    combos: results,
    impossible: results.length === 0 && unfilledCount > 0,
    unfilledCount,
    samplingStats: {
      attempts: totalAttempts,
      accepted,
      acceptRatePct,
    },
  };
}

export interface EnumerateAllResult {
  combos: Draw[];
  impossible: boolean;
  unfilledCount: number;
  uniqueMainCount: number;
  exactTotalMains: number;
  euroPairsCount: number;
  totalPossibleEstimate: number;
  isComplete: boolean;
  mainsTruncated: boolean;
  countTruncated: boolean;
  hitStepCap: boolean;
}

export function enumerateAllCombinationsV2(
  config: Generator2Config,
  historicalDraws: Draw[],
  options?: {
    maxVariants?: number;
    maxBacktrackSteps?: number;
    maxCountLimit?: number;
  }
): EnumerateAllResult {
  const norm = normalizeGenerator2Config(config);
  const limit = Math.max(
    1,
    Math.min(5000, Math.floor(options?.maxVariants ?? norm.maxAllVariants ?? 1000))
  );
  const maxCount = Math.max(
    limit,
    Math.floor(options?.maxCountLimit ?? limit)
  );
  const maxSteps = options?.maxBacktrackSteps ?? 800000;
  const validEuroPairs = getValidEuroPairsV2(norm);

  if (validEuroPairs.length === 0) {
    return {
      combos: [],
      impossible: true,
      unfilledCount: 1,
      uniqueMainCount: 0,
      exactTotalMains: 0,
      euroPairsCount: 0,
      totalPossibleEstimate: 0,
      isComplete: true,
      mainsTruncated: false,
      countTruncated: false,
      hitStepCap: false,
    };
  }

  const latestMainNums =
    historicalDraws.length > 0 ? historicalDraws[0].mainNumbers : [];
  const latestMainSet = new Set(latestMainNums);
  const spec = compileMainSolverSpec(norm, latestMainSet);

  if (spec.impossible) {
    return {
      combos: [],
      impossible: true,
      unfilledCount: 1,
      uniqueMainCount: 0,
      exactTotalMains: 0,
      euroPairsCount: validEuroPairs.length,
      totalPossibleEstimate: 0,
      isComplete: true,
      mainsTruncated: false,
      countTruncated: false,
      hitStepCap: false,
    };
  }

  const historicalKeys = new Set(
    historicalDraws.map((d) => [...d.mainNumbers].sort((a, b) => a - b).join(','))
  );

  const { searchAbove, digitOccAbove, oddDigitOccAbove, evenDigitOccAbove } =
    buildSolverLookupTables(spec);

  const currentYear = new Date().getFullYear();
  const sampleEuro = validEuroPairs[0];
  const collectOut: number[][] = [];
  const stepRef = { steps: 0 };
  const totalCountRef = { count: 0 };

  runBacktrackPass(
    spec,
    historicalKeys,
    new Set<string>(),
    new Map<number, number>(),
    false,
    maxSteps,
    searchAbove,
    digitOccAbove,
    oddDigitOccAbove,
    evenDigitOccAbove,
    {
      collectOut,
      collectLimit: limit,
      stepRef,
      totalCountRef,
      countLimit: maxCount + 1,
      leafValidator: (mainNums) =>
        matchesGenerator2Draw(
          {
            year: currentYear,
            date: 'temp',
            mainNumbers: mainNums,
            euroNumbers: sampleEuro,
          },
          norm,
          latestMainSet
        ),
    }
  );

  const totalFound = totalCountRef.count;
  const countTruncated = totalFound > maxCount;
  const exactTotalMains = countTruncated ? maxCount : totalFound;
  const mainsTruncated = totalFound > limit;
  const hitStepCap = stepRef.steps >= maxSteps && !countTruncated;
  const effectiveMains = collectOut;
  const M = effectiveMains.length;
  const E = validEuroPairs.length;

  if (M === 0) {
    return {
      combos: [],
      impossible: !hitStepCap,
      unfilledCount: 1,
      uniqueMainCount: 0,
      exactTotalMains: 0,
      euroPairsCount: E,
      totalPossibleEstimate: 0,
      isComplete: !hitStepCap,
      mainsTruncated: false,
      countTruncated: false,
      hitStepCap,
    };
  }

  const totalPossibleEstimate = exactTotalMains * E;
  const combos: Draw[] = [];

  // Interleave passes over valid Euro pairs so every unique 5-main combination appears first before repeating Euro pairings
  for (let pass = 0; pass < E && combos.length < limit; pass++) {
    for (let mIdx = 0; mIdx < M && combos.length < limit; mIdx++) {
      const euroIdx = (mIdx + pass) % E;
      combos.push({
        year: currentYear,
        date: `Varianta #${combos.length + 1}`,
        mainNumbers: effectiveMains[mIdx],
        euroNumbers: validEuroPairs[euroIdx],
      });
    }
  }

  const isComplete = !countTruncated && !hitStepCap && totalPossibleEstimate <= limit;

  return {
    combos,
    impossible: false,
    unfilledCount: 0,
    uniqueMainCount: M,
    exactTotalMains,
    euroPairsCount: E,
    totalPossibleEstimate,
    isComplete,
    mainsTruncated,
    countTruncated,
    hitStepCap,
  };
}

export interface Generator2ActiveChip {
  id: string;
  label: string;
  clear: (cfg: Generator2Config) => Generator2Config;
}

export function getGenerator2ActiveChips(
  cfg: Generator2Config
): Generator2ActiveChip[] {
  const chips: Generator2ActiveChip[] = [];

  const nums = parsePoolNumbers(cfg.searchNumber);
  if (nums.length > 0) {
    const label =
      nums.length === 1
        ? `Nr. ${nums[0]}`
        : nums.length <= 4
          ? `Nr. ${nums.join(', ')} (${formatSearchMatchModeLabel(cfg.searchMatchMode)})`
          : `${nums.length} nr. (${formatSearchMatchModeLabel(
              nums.length === 5 && cfg.searchMatchMode === 'all'
                ? 'min5'
                : cfg.searchMatchMode
            )})`;
    chips.push({
      id: 'searchNumber',
      label,
      clear: (c) => ({ ...c, searchNumber: '', searchMatchMode: 'all' }),
    });
  }

  const euros = parseEuroNumbers(cfg.searchEuro);
  if (euros.length > 0) {
    const label =
      euros.length === 1
        ? `Euro ${euros[0]}`
        : euros.length <= 3
          ? `Euro ${euros.join(', ')} (${formatEuroSearchMatchModeLabel(
              euros.length >= 3 && cfg.euroMatchMode === 'all'
                ? 'min2'
                : cfg.euroMatchMode
            )})`
          : `${euros.length} Euro (${formatEuroSearchMatchModeLabel(
              cfg.euroMatchMode === 'all' ? 'min2' : cfg.euroMatchMode
            )})`;
    chips.push({
      id: 'searchEuro',
      label,
      clear: (c) => ({ ...c, searchEuro: '', euroMatchMode: 'all' }),
    });
  }

  const l1 = parseDigitDiffs(cfg.searchLine1);
  if (l1.length > 0) {
    const label =
      l1.length === 1
        ? `L1: ${l1[0]}`
        : `L1: ${l1.join(', ')} (${formatSearchMatchModeLabel(
            l1.length === 5 && cfg.line1MatchMode === 'all'
              ? 'min5'
              : cfg.line1MatchMode
          )})`;
    chips.push({
      id: 'searchLine1',
      label,
      clear: (c) => ({ ...c, searchLine1: '', line1MatchMode: 'all' }),
    });
  }

  const el1 = parseDigitDiffs(cfg.searchEuroLine1);
  if (el1.length > 0) {
    const label =
      el1.length === 1
        ? `L1 Euro: ${el1[0]}`
        : `L1 Euro: ${el1.join(', ')} (${formatEuroSearchMatchModeLabel(
            el1.length >= 3 && cfg.euroLine1MatchMode === 'all'
              ? 'min2'
              : cfg.euroLine1MatchMode
          )})`;
    chips.push({
      id: 'searchEuroLine1',
      label,
      clear: (c) => ({ ...c, searchEuroLine1: '', euroLine1MatchMode: 'all' }),
    });
  }

  const l2 = parseLine2MainDiffs(cfg.searchLine2);
  if (l2.length > 0) {
    const label =
      l2.length === 1
        ? `L2: ${l2[0]}`
        : `L2: ${l2.join(', ')} (${formatSearchMatchModeLabel(
            l2.length === 4 && cfg.line2MatchMode === 'all'
              ? 'min4'
              : cfg.line2MatchMode
          )})`;
    chips.push({
      id: 'searchLine2',
      label,
      clear: (c) => ({ ...c, searchLine2: '', line2MatchMode: 'all' }),
    });
  }

  const el2 = parseLine2EuroDiffs(cfg.searchEuroLine2);
  if (el2.length > 0) {
    chips.push({
      id: 'searchEuroLine2',
      label: `L2 Euro: ${el2.join(', ')}`,
      clear: (c) => ({ ...c, searchEuroLine2: '' }),
    });
  }

  const l3 = parseDigitDiffs(cfg.searchLine3);
  if (l3.length > 0) {
    const label =
      l3.length === 1
        ? `L3: ${l3[0]}`
        : `L3: ${l3.join(', ')} (${formatSearchMatchModeLabel(
            l3.length === 4 && cfg.line3MatchMode === 'all'
              ? 'min4'
              : cfg.line3MatchMode
          )})`;
    chips.push({
      id: 'searchLine3',
      label,
      clear: (c) => ({ ...c, searchLine3: '', line3MatchMode: 'all' }),
    });
  }

  const l4 = parseDigitDiffs(cfg.searchLine4);
  if (l4.length > 0) {
    const label = cfg.line4Exact
      ? `L4: ${l4.join(', ')} (Fix exact)`
      : l4.length === 1
        ? `L4: ${l4[0]}`
        : `L4: ${l4.join(', ')} (${formatSearchMatchModeLabel(cfg.line4MatchMode)})`;
    chips.push({
      id: 'searchLine4',
      label,
      clear: (c) => ({
        ...c,
        searchLine4: '',
        line4MatchMode: 'all',
        line4Exact: false,
      }),
    });
  }

  const absVals = parseAbsValues(cfg.searchAbs ?? '');
  if (absVals.length > 0) {
    const label = cfg.absExact
      ? `VA: ${absVals.join(', ')} (Fix exact)`
      : absVals.length === 1
        ? `VA: ${absVals[0]}`
        : `VA: ${absVals.join(', ')} (${formatSearchMatchModeLabel(cfg.absMatchMode ?? 'all')})`;
    chips.push({
      id: 'searchAbs',
      label,
      clear: (c) => ({
        ...c,
        searchAbs: '',
        absMatchMode: 'all',
        absExact: false,
      }),
    });
  }

  const pos = normalizePositionalFilters(cfg.posFilters);
  if (pos.main.some((v) => v !== null)) {
    chips.push({
      id: 'pos_main',
      label: `Nr. Fix: ${formatPositionalSlotsLabel(pos.main)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, main: [null, null, null, null, null] },
      }),
    });
  }
  if (pos.euro.some((v) => v !== null)) {
    chips.push({
      id: 'pos_euro',
      label: `Euro Fix: ${formatPositionalSlotsLabel(pos.euro)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, euro: [null, null] },
      }),
    });
  }
  if (pos.line1.some((v) => v !== null)) {
    chips.push({
      id: 'pos_line1',
      label: `L1 Fix: ${formatPositionalSlotsLabel(pos.line1)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, line1: [null, null, null, null, null] },
      }),
    });
  }
  if (pos.euroLine1.some((v) => v !== null)) {
    chips.push({
      id: 'pos_euroLine1',
      label: `L1 Euro Fix: ${formatPositionalSlotsLabel(pos.euroLine1)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, euroLine1: [null, null] },
      }),
    });
  }
  if (pos.line2.some((v) => v !== null)) {
    chips.push({
      id: 'pos_line2',
      label: `L2 Fix: ${formatPositionalSlotsLabel(pos.line2)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, line2: [null, null, null, null] },
      }),
    });
  }
  if (pos.euroLine2.some((v) => v !== null)) {
    chips.push({
      id: 'pos_euroLine2',
      label: `L2 Euro Fix: ${formatPositionalSlotsLabel(pos.euroLine2)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, euroLine2: [null] },
      }),
    });
  }
  if (pos.line3.some((v) => v !== null)) {
    chips.push({
      id: 'pos_line3',
      label: `L3 Fix: ${formatPositionalSlotsLabel(pos.line3)}`,
      clear: (c) => ({
        ...c,
        posFilters: { ...c.posFilters, line3: [null, null, null, null] },
      }),
    });
  }

  const hf = cfg.headerFilters;
  if (hf.piEvenCounts.length > 0) {
    chips.push({
      id: 'hf_pi',
      label: `P/I: ${hf.piEvenCounts.map((p) => `${p}P·${5 - p}I`).join(', ')}`,
      clear: (c) => ({
        ...c,
        headerFilters: { ...c.headerFilters, piEvenCounts: [] },
      }),
    });
  }
  if (hf.halvesLowCounts.length > 0) {
    chips.push({
      id: 'hf_halves',
      label: `Jum.: ${hf.halvesLowCounts.map((l) => `${l}/${5 - l}`).join(', ')}`,
      clear: (c) => ({
        ...c,
        headerFilters: { ...c.headerFilters, halvesLowCounts: [] },
      }),
    });
  }
  if (hf.culoriCounts.length > 0) {
    chips.push({
      id: 'hf_culori',
      label: `Culori: ${hf.culoriCounts.map((n) => `${n}/4`).join(', ')}`,
      clear: (c) => ({
        ...c,
        headerFilters: { ...c.headerFilters, culoriCounts: [] },
      }),
    });
  }

  const catKeys: Array<{ cat: ParityCategory; field: keyof HeaderQuickFilters }> = [
    { cat: 'PP', field: 'ppCounts' },
    { cat: 'PI', field: 'piCounts' },
    { cat: 'IP', field: 'ipCounts' },
    { cat: 'II', field: 'iiCounts' },
  ];
  for (const { cat, field } of catKeys) {
    if (hf[field].length > 0) {
      chips.push({
        id: `hf_${cat}`,
        label: `${cat}: ${hf[field].join(', ')}`,
        clear: (c) => ({
          ...c,
          headerFilters: { ...c.headerFilters, [field]: [] },
        }),
      });
    }
  }

  const lineSummaryChipDefs: Array<{ field: keyof HeaderQuickFilters; label: string }> = [
    { field: 'l1Sums', label: 'L1 Σ' },
    { field: 'l1Uniques', label: 'L1 U' },
    { field: 'l2Sums', label: 'L2 Σ' },
    { field: 'l2Uniques', label: 'L2 U' },
    { field: 'l3Sums', label: 'L3 Σ' },
    { field: 'l3Uniques', label: 'L3 U' },
    { field: 'bDigitSums', label: 'B Σ' },
  ];
  for (const { field, label } of lineSummaryChipDefs) {
    if (hf[field].length > 0) {
      chips.push({
        id: `hf_${field}`,
        label: `${label}: ${hf[field].join(', ')}`,
        clear: (c) => ({
          ...c,
          headerFilters: { ...c.headerFilters, [field]: [] },
        }),
      });
    }
  }

  for (const [key] of getActiveRuleEntries(cfg.advancedRules)) {
    chips.push({
      id: `adv_${key}`,
      label: formatAdvancedRuleLabel(key, cfg.advancedRules[key]),
      clear: (c) => ({
        ...c,
        advancedRules: {
          ...c.advancedRules,
          [key]: { ...DEFAULT_ADVANCED_RULES[key] },
        },
      }),
    });
  }

  if (cfg.excludeLatest) {
    chips.push({
      id: 'excludeLatest',
      label: 'Fără ultima extragere',
      clear: (c) => ({ ...c, excludeLatest: false }),
    });
  }

  if (!cfg.diverseSpread) {
    chips.push({
      id: 'diverseSpread',
      label: 'Diversitate: Oricare',
      clear: (c) => ({ ...c, diverseSpread: true }),
    });
  }

  const l2s = normalizeL2StatFilters(cfg.l2StatFilters);
  if (l2s.spanMin !== null || l2s.spanMax !== null) {
    const label =
      l2s.spanMin !== null && l2s.spanMax !== null
        ? `L2 Σ: ${l2s.spanMin}–${l2s.spanMax}`
        : l2s.spanMin !== null
          ? `L2 Σ ≥ ${l2s.spanMin}`
          : `L2 Σ ≤ ${l2s.spanMax}`;
    chips.push({
      id: 'l2s_span',
      label,
      clear: (c) => ({
        ...c,
        l2StatFilters: {
          ...normalizeL2StatFilters(c.l2StatFilters),
          spanMin: null,
          spanMax: null,
        },
      }),
    });
  }
  if (l2s.minLow !== null || l2s.minHigh !== null) {
    const label =
      l2s.minLow !== null && l2s.minHigh !== null
        ? `L2 min: ${l2s.minLow}–${l2s.minHigh}`
        : l2s.minLow !== null
          ? `L2 min ≥ ${l2s.minLow}`
          : `L2 min ≤ ${l2s.minHigh}`;
    chips.push({
      id: 'l2s_min',
      label,
      clear: (c) => ({
        ...c,
        l2StatFilters: {
          ...normalizeL2StatFilters(c.l2StatFilters),
          minLow: null,
          minHigh: null,
        },
      }),
    });
  }
  if (l2s.maxLow !== null || l2s.maxHigh !== null) {
    const label =
      l2s.maxLow !== null && l2s.maxHigh !== null
        ? `L2 max: ${l2s.maxLow}–${l2s.maxHigh}`
        : l2s.maxLow !== null
          ? `L2 max ≥ ${l2s.maxLow}`
          : `L2 max ≤ ${l2s.maxHigh}`;
    chips.push({
      id: 'l2s_max',
      label,
      clear: (c) => ({
        ...c,
        l2StatFilters: {
          ...normalizeL2StatFilters(c.l2StatFilters),
          maxLow: null,
          maxHigh: null,
        },
      }),
    });
  }
  if (l2s.lipiteMode !== 'all') {
    chips.push({
      id: 'l2s_lipite',
      label: `Lipite: ${l2s.lipiteMode}`,
      clear: (c) => ({
        ...c,
        l2StatFilters: {
          ...normalizeL2StatFilters(c.l2StatFilters),
          lipiteMode: 'all',
        },
      }),
    });
  }

  return chips;
}

export function summarizeGenerator2Config(cfg: Generator2Config): string {
  const chips = getGenerator2ActiveChips(cfg);
  const head =
    cfg.generateMode === 'all'
      ? `Toate (max ${(cfg.maxAllVariants ?? 1000).toLocaleString('ro-RO')})`
      : `${cfg.count} var.`;
  if (chips.length === 0) return `${head} · Toate regulile libere (Oricare)`;
  return `${head} · ${chips.map((c) => c.label).join(' · ')}`;
}

export function isGenerator2Modified(cfg: Generator2Config): boolean {
  return (
    cfg.excludeLatest ||
    !cfg.diverseSpread ||
    cfg.searchNumber.trim() !== '' ||
    cfg.searchEuro.trim() !== '' ||
    cfg.searchLine1.trim() !== '' ||
    cfg.searchEuroLine1.trim() !== '' ||
    cfg.searchLine2.trim() !== '' ||
    cfg.searchEuroLine2.trim() !== '' ||
    cfg.searchLine3.trim() !== '' ||
    cfg.searchLine4.trim() !== '' ||
    Boolean(cfg.line4Exact) ||
    (cfg.searchAbs ?? '').trim() !== '' ||
    Boolean(cfg.absExact) ||
    hasActivePositionalFilters(cfg.posFilters) ||
    hasActiveHeaderQuickFilters(cfg.headerFilters) ||
    hasActiveL2StatFilters(cfg.l2StatFilters) ||
    getActiveRuleEntries(cfg.advancedRules).length > 0
  );
}

export function hasGenerator2ExtrageriSyncableRules(cfg: Generator2Config): boolean {
  return (
    cfg.searchNumber.trim() !== '' ||
    cfg.searchEuro.trim() !== '' ||
    cfg.searchLine1.trim() !== '' ||
    cfg.searchEuroLine1.trim() !== '' ||
    cfg.searchLine2.trim() !== '' ||
    cfg.searchEuroLine2.trim() !== '' ||
    cfg.searchLine3.trim() !== '' ||
    cfg.searchLine4.trim() !== '' ||
    (cfg.searchAbs ?? '').trim() !== '' ||
    hasActivePositionalFilters(cfg.posFilters) ||
    hasActiveHeaderQuickFilters(cfg.headerFilters) ||
    getActiveRuleEntries(cfg.advancedRules).length > 0
  );
}

export interface Generator2QuickPreset {
  id: string;
  label: string;
  description: string;
  patch: Partial<Generator2Config>;
}

export const GENERATOR2_QUICK_PRESETS: Generator2QuickPreset[] = [
  {
    id: 'balanced',
    label: 'Echilibrat (2–3P · Culori 3–4)',
    description: '2–3 pare, 2–3 numere în 1–25 și 3–4 culori cromatice',
    patch: {
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2, 3],
        halvesLowCounts: [2, 3],
        culoriCounts: [3, 4],
      },
    },
  },
  {
    id: 'fresh4',
    label: 'Fără ultima + 4/4 culori',
    description: 'Exclude bilele de la ultima extragere și cere toate cele 4 clase 2D',
    patch: {
      excludeLatest: true,
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        culoriCounts: [4],
      },
    },
  },
  {
    id: 'spread_l2',
    label: 'Pas ≥ 4 + 2–3P',
    description: 'Distanțe alăturate L2 >= 4 între toate bilele și 2–3 pare',
    patch: {
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2, 3],
      },
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        l2: { op: '>=', val: '4', scope: 'all' },
      },
    },
  },
];

export function applyGenerator2QuickPreset(
  preset: Generator2QuickPreset,
  currentCount: number
): Generator2Config {
  return normalizeGenerator2Config({
    ...DEFAULT_GENERATOR2_CONFIG,
    count: currentCount,
    ...preset.patch,
  });
}

export function runHistoricalBacktestV2(
  config: Generator2Config,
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
  const ticketsPerDraw = Math.max(
    1,
    Math.min(20, options?.ticketsPerDraw ?? config.count)
  );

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
      unfilledTickets: 0,
      tierCounts: Array.from(tierMap.values()),
      bestHit: null,
      topHits: [],
      windowStartDate: '',
      windowEndDate: '',
    };
  }

  // historicalDraws is sorted newest-first ([0] newest .. [N-1] oldest).
  // Walk chronologically from oldest draw in test window up to newest (0),
  // keeping strictly prior draws in priorKeys to prevent look-ahead bias.
  const priorKeys = new Set<string>();
  for (let i = totalAvailable - 1; i >= drawsTested; i--) {
    priorKeys.add([...historicalDraws[i].mainNumbers].sort((a, b) => a - b).join(','));
  }

  const simConfig = normalizeGenerator2Config({
    ...config,
    count: ticketsPerDraw,
  });
  const precomputedValidEuroPairs = getValidEuroPairsV2(simConfig);
  const staticSpec = !simConfig.excludeLatest
    ? compileMainSolverSpec(simConfig, new Set<number>())
    : undefined;

  let totalTickets = 0;
  let winningTickets = 0;
  let drawsWithAnyPrize = 0;
  let filterMatchDraws = 0;
  let unfilledTickets = 0;
  const allHits: BacktestHit[] = [];

  for (let idx = drawsTested - 1; idx >= 0; idx--) {
    const draw = historicalDraws[idx];
    const prevDraw = idx + 1 < totalAvailable ? historicalDraws[idx + 1] : undefined;
    const prevLatestSet = prevDraw ? new Set(prevDraw.mainNumbers) : undefined;

    if (matchesGenerator2Draw(draw, simConfig, prevLatestSet)) {
      filterMatchDraws++;
    }

    const { combos, unfilledCount } = generateCombinationsV2(
      simConfig,
      [],
      undefined,
      {
        precomputedHistoricalKeys: priorKeys,
        latestMainNumbers: prevDraw?.mainNumbers ?? [],
        precomputedValidEuroPairs,
        precomputedSpec: staticSpec,
        sampleLimit: 350,
        maxBacktrackSteps: 12000,
      }
    );

    totalTickets += combos.length;
    unfilledTickets += unfilledCount;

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
    totalTickets,
    winningTickets,
    drawsWithAnyPrize,
    filterMatchDraws,
    relaxedTickets: 0,
    unfilledTickets,
    tierCounts: Array.from(tierMap.values()),
    bestHit: allHits[0] ?? null,
    topHits: allHits.slice(0, 8),
    windowStartDate: historicalDraws[drawsTested - 1]?.date ?? '',
    windowEndDate: historicalDraws[0]?.date ?? '',
  };
}

export type SimulationTargetPattern =
  | '5+2'
  | '5+1'
  | '5+0'
  | '4+2'
  | '4+1'
  | '4+0';

export const ALL_SIMULATION_STOP_TARGETS: SimulationTargetPattern[] = [
  '5+2',
  '5+1',
  '5+0',
  '4+2',
  '4+1',
  '4+0',
];

export const DEFAULT_SIMULATION_STOP_TARGETS: SimulationTargetPattern[] = [
  '5+2',
  '5+1',
  '5+0',
  '4+2',
];

export interface TargetCompatibilityReport {
  solverImpossible: boolean;
  canHit5Main: boolean;
  canHit4Main: boolean;
  maxEuroOverlap: number;
  reachableTargets: SimulationTargetPattern[];
  blockedTargets: SimulationTargetPattern[];
  reasons: string[];
}

export function matchesSimulationStopTargets(
  mainMatches: number,
  euroMatches: number,
  targets: SimulationTargetPattern[]
): boolean {
  const key = `${mainMatches}+${euroMatches}` as SimulationTargetPattern;
  return targets.includes(key);
}

export function checkSimulationTargetCompatibility(
  config: Generator2Config,
  scopedDraws: Draw[],
  targetDraw: Draw,
  selectedTargets: SimulationTargetPattern[]
): TargetCompatibilityReport {
  const norm = normalizeGenerator2Config(config);
  const latestMainNums = scopedDraws.length > 0 ? scopedDraws[0].mainNumbers : [];
  const latestMainSet = new Set(latestMainNums);
  const spec = compileMainSolverSpec(norm, latestMainSet);
  const validEuroPairs = getValidEuroPairsV2(norm);
  const solverImpossible = spec.impossible || validEuroPairs.length === 0;

  if (solverImpossible) {
    return {
      solverImpossible: true,
      canHit5Main: false,
      canHit4Main: false,
      maxEuroOverlap: 0,
      reachableTargets: [],
      blockedTargets: [...selectedTargets],
      reasons: ['Combinația curentă de reguli nu permite nicio variantă validă.'],
    };
  }

  const targetEuroSet = new Set(targetDraw.euroNumbers);
  let maxEuroOverlap = 0;
  let canHitEuro0 = false;
  let canHitEuro1 = false;
  let canHitEuro2 = false;
  for (const [e1, e2] of validEuroPairs) {
    const hit = (targetEuroSet.has(e1) ? 1 : 0) + (targetEuroSet.has(e2) ? 1 : 0);
    if (hit > maxEuroOverlap) maxEuroOverlap = hit;
    if (hit === 0) canHitEuro0 = true;
    if (hit === 1) canHitEuro1 = true;
    if (hit === 2) canHitEuro2 = true;
  }

  const mainOnlyConfig: Generator2Config = {
    ...norm,
    searchEuro: '',
    euroMatchMode: 'all',
    searchEuroLine1: '',
    euroLine1MatchMode: 'all',
    searchEuroLine2: '',
    posFilters: {
      ...norm.posFilters,
      euro: [null, null],
      euroLine1: [null, null],
      euroLine2: [null],
    },
  };
  const canHit5Main = matchesGenerator2Draw(targetDraw, mainOnlyConfig, latestMainSet);

  const unionSet = new Set(spec.unionDomain);
  let mainInDomain = 0;
  for (const n of targetDraw.mainNumbers) {
    if (unionSet.has(n)) mainInDomain++;
  }
  const canHit4Main = mainInDomain >= 4;

  const isTargetReachable = (pattern: SimulationTargetPattern): boolean => {
    const [mStr, eStr] = pattern.split('+');
    const reqM = Number(mStr);
    const reqE = Number(eStr);
    if (reqM === 5 && !canHit5Main) return false;
    if (reqM === 4 && !canHit4Main) return false;
    if (reqE === 2 && !canHitEuro2) return false;
    if (reqE === 1 && !canHitEuro1) return false;
    if (reqE === 0 && !canHitEuro0) return false;
    return true;
  };

  const reachableTargets = selectedTargets.filter(isTargetReachable);
  const blockedTargets = selectedTargets.filter((t) => !isTargetReachable(t));

  const reasons: string[] = [];
  if (!canHit5Main) {
    const tm = getDrawMetrics(targetDraw);
    if (norm.excludeLatest) {
      const overlap = targetDraw.mainNumbers.filter((n) => latestMainSet.has(n));
      if (overlap.length > 0) {
        reasons.push(
          `„Fără ultima extragere” exclude nr. ${overlap.join(', ')} (prezent în ${targetDraw.date}).`
        );
      }
    }
    const hf = norm.headerFilters;
    if (hf.piEvenCounts.length > 0 && !hf.piEvenCounts.includes(tm.p)) {
      reasons.push(`Regula P/I cere ${hf.piEvenCounts.map((p) => `${p}P`).join('/')}, dar ${targetDraw.date} are ${tm.p}P·${tm.i}I.`);
    }
    if (hf.halvesLowCounts.length > 0 && !hf.halvesLowCounts.includes(tm.lowCount)) {
      reasons.push(
        `Regula Jumătăți exclude distribuția ${tm.lowCount}/${5 - tm.lowCount} din ${targetDraw.date}.`
      );
    }
    if (hf.culoriCounts.length > 0 && !hf.culoriCounts.includes(tm.culori)) {
      reasons.push(
        `Regula Culori cere ${hf.culoriCounts.map((c) => `${c}/4`).join('/')}, dar ${targetDraw.date} are Culori ${tm.culori}/4.`
      );
    }
    const targetL1Sum = tm.line1.reduce((acc, v) => acc + v, 0);
    const targetL2Sum = tm.line2.reduce((acc, v) => acc + v, 0);
    const targetL3Sum = tm.line3.reduce((acc, v) => acc + v, 0);
    const targetL1Uniq = new Set(tm.line1).size;
    const targetL2Uniq = new Set(tm.line2).size;
    const targetL3Uniq = new Set(tm.line3).size;
    if (hf.l1Sums.length > 0 && !hf.l1Sums.includes(targetL1Sum)) {
      reasons.push(`Regula L1 Σ cere ${hf.l1Sums.join('/')}, dar ${targetDraw.date} are Σ${targetL1Sum}.`);
    }
    if (hf.l2Sums.length > 0 && !hf.l2Sums.includes(targetL2Sum)) {
      reasons.push(`Regula L2 Σ cere ${hf.l2Sums.join('/')}, dar ${targetDraw.date} are Σ${targetL2Sum}.`);
    }
    if (hf.l3Sums.length > 0 && !hf.l3Sums.includes(targetL3Sum)) {
      reasons.push(`Regula L3 Σ cere ${hf.l3Sums.join('/')}, dar ${targetDraw.date} are Σ${targetL3Sum}.`);
    }
    if (hf.l1Uniques.length > 0 && !hf.l1Uniques.includes(targetL1Uniq)) {
      reasons.push(`Regula L1 U cere ${hf.l1Uniques.join('/')}, dar ${targetDraw.date} are U${targetL1Uniq}.`);
    }
    if (hf.l2Uniques.length > 0 && !hf.l2Uniques.includes(targetL2Uniq)) {
      reasons.push(`Regula L2 U cere ${hf.l2Uniques.join('/')}, dar ${targetDraw.date} are U${targetL2Uniq}.`);
    }
    if (hf.l3Uniques.length > 0 && !hf.l3Uniques.includes(targetL3Uniq)) {
      reasons.push(`Regula L3 U cere ${hf.l3Uniques.join('/')}, dar ${targetDraw.date} are U${targetL3Uniq}.`);
    }
    if (hf.bDigitSums.length > 0 && !hf.bDigitSums.includes(tm.bDigitSum)) {
      reasons.push(`Regula B Σ cere ${hf.bDigitSums.join('/')}, dar ${targetDraw.date} are Σ${tm.bDigitSum}.`);
    }
    if (reasons.length === 0) {
      reasons.push(
        `Alte filtre active (numere, L1–L4, Fix sau Avansate) exclud combinația exactă 5/5 din ${targetDraw.date}.`
      );
    }
  }

  if (!canHitEuro2 && selectedTargets.some((t) => t.endsWith('+2'))) {
    reasons.push(
      `Regulile Euro curente nu permit ambele numere Euro (${targetDraw.euroNumbers.join(', ')}) simultan.`
    );
  }

  return {
    solverImpossible: false,
    canHit5Main,
    canHit4Main,
    maxEuroOverlap,
    reachableTargets,
    blockedTargets,
    reasons,
  };
}

export function prepareSimulationHuntContext(
  config: Generator2Config,
  historicalDraws: Draw[]
) {
  const norm = normalizeGenerator2Config(config);
  const latestMainNumbers =
    historicalDraws.length > 0 ? historicalDraws[0].mainNumbers : [];
  const latestMainSet = new Set(latestMainNumbers);
  const historicalKeys = new Set(
    historicalDraws.map((d) => [...d.mainNumbers].sort((a, b) => a - b).join(','))
  );
  const validEuroPairs = getValidEuroPairsV2(norm);
  const spec = compileMainSolverSpec(norm, latestMainSet);
  return {
    norm,
    latestMainNumbers,
    historicalKeys,
    validEuroPairs,
    spec,
  };
}

export interface L2ReconstructFilters {
  bDigitSum?: number | null;
  absRoot?: number | null;
  l1Sum?: number | null;
  l3Sum?: number | null;
}

export interface L2ReconstructedVariant {
  mainNumbers: [number, number, number, number, number];
  line1: number[];
  line2: [number, number, number, number];
  line3: number[];
  bDigitSum: number;
  absRoot: number;
  l1Sum: number;
  l2Sum: number;
  l3Sum: number;
  l2Min: number;
  l2Max: number;
  lipite: number;
}

export interface L2ReconstructResult {
  validInput: boolean;
  error?: string;
  totalByL2: number;
  variants: L2ReconstructedVariant[];
}

export function reconstructVariantsFromL2(
  distances: number[],
  filters?: L2ReconstructFilters
): L2ReconstructResult {
  if (
    !Array.isArray(distances) ||
    distances.length !== 4 ||
    distances.some((d) => !Number.isInteger(d) || d <= 0)
  ) {
    return {
      validInput: false,
      error: 'Introdu exact 4 distanțe L2 întregi pozitive (ex: 1 14 14 12).',
      totalByL2: 0,
      variants: [],
    };
  }
  const [d1, d2, d3, d4] = distances as [number, number, number, number];
  const totalSpan = d1 + d2 + d3 + d4;
  if (totalSpan > 49) {
    return {
      validInput: false,
      error: `Suma distanțelor L2 este ${totalSpan} (maxim posibil pentru 5/50 este 49).`,
      totalByL2: 0,
      variants: [],
    };
  }

  const l2Min = Math.min(d1, d2, d3, d4);
  const l2Max = Math.max(d1, d2, d3, d4);
  const lipite = distances.filter((g) => g === 1).length;
  const maxStart = 50 - totalSpan;
  const variants: L2ReconstructedVariant[] = [];

  for (let n1 = 1; n1 <= maxStart; n1++) {
    const n2 = n1 + d1;
    const n3 = n2 + d2;
    const n4 = n3 + d3;
    const n5 = n4 + d4;
    const mainNumbers: [number, number, number, number, number] = [n1, n2, n3, n4, n5];
    const m = getDrawMetrics({
      year: 2026,
      date: 'reconstruct',
      mainNumbers,
      euroNumbers: [1, 2],
    });
    const l1Sum = m.line1[0] + m.line1[1] + m.line1[2] + m.line1[3] + m.line1[4];
    const l3Sum = m.line3[0] + m.line3[1] + m.line3[2] + m.line3[3];

    if (
      filters?.bDigitSum !== null &&
      filters?.bDigitSum !== undefined &&
      m.bDigitSum !== filters.bDigitSum
    ) {
      continue;
    }
    if (
      filters?.absRoot !== null &&
      filters?.absRoot !== undefined &&
      m.absRoot !== filters.absRoot
    ) {
      continue;
    }
    if (
      filters?.l1Sum !== null &&
      filters?.l1Sum !== undefined &&
      l1Sum !== filters.l1Sum
    ) {
      continue;
    }
    if (
      filters?.l3Sum !== null &&
      filters?.l3Sum !== undefined &&
      l3Sum !== filters.l3Sum
    ) {
      continue;
    }

    variants.push({
      mainNumbers,
      line1: m.line1,
      line2: [d1, d2, d3, d4],
      line3: m.line3,
      bDigitSum: m.bDigitSum,
      absRoot: m.absRoot,
      l1Sum,
      l2Sum: totalSpan,
      l3Sum,
      l2Min,
      l2Max,
      lipite,
    });
  }

  return {
    validInput: true,
    totalByL2: maxStart,
    variants,
  };
}

function getPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.round((sorted.length - 1) * p)));
  return sorted[idx];
}

export interface BacktestCalibrationResult {
  config: Generator2Config;
  action: 'relaxed' | 'tightened' | 'balanced';
  coveragePct: number;
  windowCount: number;
  unfilledTickets: number;
  changes: string[];
  summary: string;
}

/**
 * Calibrează acoperirea / strictețea filtrelor folosind strict fereastra vizibilă
 * scopedDraws.slice(0, windowSize) și rezultatul walk-forward Backtest (fără look-ahead).
 * Nu modifică șansa matematică intrinsecă per bilet (~2.85% aleator Cat. 1–12).
 */
export function calibrateConfigFromBacktest(
  config: Generator2Config,
  result: BacktestResult,
  scopedDraws: Draw[],
  windowSize?: number
): BacktestCalibrationResult {
  const norm = normalizeGenerator2Config(config);
  const effectiveWindow =
    windowSize && windowSize > 0
      ? Math.min(scopedDraws.length, windowSize)
      : scopedDraws.length;
  const windowDraws = scopedDraws.slice(0, effectiveWindow);
  const coveragePct =
    result.drawsTested > 0
      ? (result.filterMatchDraws / result.drawsTested) * 100
      : 0;
  const unfilledTickets = result.unfilledTickets ?? 0;

  if (windowDraws.length === 0) {
    return {
      config: norm,
      action: 'balanced',
      coveragePct,
      windowCount: 0,
      unfilledTickets,
      changes: [],
      summary: 'Nu există extrageri disponibile în fereastra selectată pentru calibrare.',
    };
  }

  const spans: number[] = [];
  const mins: number[] = [];
  const maxs: number[] = [];
  const bSums: number[] = [];
  const l1Sums: number[] = [];
  const l3Sums: number[] = [];
  let lipite01Count = 0;

  for (const d of windowDraws) {
    const m = getDrawMetrics(d);
    if (m.line2.length < 4) continue;
    spans.push(m.line2[0] + m.line2[1] + m.line2[2] + m.line2[3]);
    mins.push(Math.min(...m.line2));
    maxs.push(Math.max(...m.line2));
    bSums.push(m.bDigitSum);
    l1Sums.push(m.line1.reduce((a, b) => a + b, 0));
    l3Sums.push(m.line3.reduce((a, b) => a + b, 0));
    const lip = m.line2.filter((g) => g === 1).length;
    if (lip <= 1) lipite01Count++;
  }

  spans.sort((a, b) => a - b);
  mins.sort((a, b) => a - b);
  maxs.sort((a, b) => a - b);
  bSums.sort((a, b) => a - b);
  l1Sums.sort((a, b) => a - b);
  l3Sums.sort((a, b) => a - b);

  const nextL2: L2StatFilters = { ...normalizeL2StatFilters(norm.l2StatFilters) };
  const nextHeader: HeaderQuickFilters = normalizeHeaderQuickFilters(norm.headerFilters);
  const nextAdv: AdvancedFilterRules = normalizeAdvancedRules(norm.advancedRules);
  const changes: string[] = [];

  const tooRestrictive = unfilledTickets > 0 || coveragePct < 15;
  const tooBroad = unfilledTickets === 0 && coveragePct > 65;

  if (tooRestrictive) {
    const p05Span = getPercentile(spans, 0.05);
    const p95Span = getPercentile(spans, 0.95);
    const p05Min = getPercentile(mins, 0.05);
    const p95Min = getPercentile(mins, 0.95);
    const p05Max = getPercentile(maxs, 0.05);
    const p95Max = getPercentile(maxs, 0.95);

    if (nextL2.spanMin !== null && nextL2.spanMin > p05Span) {
      const target = Math.max(4, Math.min(nextL2.spanMin - 3, p05Span));
      changes.push(`L2 Σ min: ${nextL2.spanMin} → ${target}`);
      nextL2.spanMin = target;
    }
    if (nextL2.spanMax !== null && nextL2.spanMax < p95Span) {
      const target = Math.min(49, Math.max(nextL2.spanMax + 3, p95Span));
      changes.push(`L2 Σ max: ${nextL2.spanMax} → ${target}`);
      nextL2.spanMax = target;
    }
    if (nextL2.minLow !== null && nextL2.minLow > p05Min) {
      const target = Math.max(1, Math.min(nextL2.minLow - 1, p05Min));
      changes.push(`L2 min (jos): ${nextL2.minLow} → ${target}`);
      nextL2.minLow = target;
    }
    if (nextL2.minHigh !== null && nextL2.minHigh < p95Min) {
      const target = Math.min(49, Math.max(nextL2.minHigh + 1, p95Min));
      changes.push(`L2 min (sus): ${nextL2.minHigh} → ${target}`);
      nextL2.minHigh = target;
    }
    if (nextL2.maxLow !== null && nextL2.maxLow > p05Max) {
      const target = Math.max(1, Math.min(nextL2.maxLow - 2, p05Max));
      changes.push(`L2 max (jos): ${nextL2.maxLow} → ${target}`);
      nextL2.maxLow = target;
    }
    if (nextL2.maxHigh !== null && nextL2.maxHigh < p95Max) {
      const target = Math.min(49, Math.max(nextL2.maxHigh + 2, p95Max));
      changes.push(`L2 max (sus): ${nextL2.maxHigh} → ${target}`);
      nextL2.maxHigh = target;
    }
    if (nextL2.lipiteMode !== 'all') {
      const relaxedMode: LipiteFilterMode =
        nextL2.lipiteMode === '0-1' ? 'all' : '0-1';
      changes.push(`Lipite: ${nextL2.lipiteMode} → ${relaxedMode}`);
      nextL2.lipiteMode = relaxedMode;
    }

    // Relax narrow header sum selections progressively (without touching explicit ball locks)
    const relaxHeaderSums = (
      field: 'bDigitSums' | 'l1Sums' | 'l2Sums' | 'l3Sums',
      label: string,
      minBound: number,
      maxBound: number
    ) => {
      const arr = nextHeader[field];
      if (arr.length === 0) return;
      if (unfilledTickets > 0 && arr.length === 1) {
        nextHeader[field] = [];
        changes.push(`${label} eliberat (blocaj strict)`);
        return;
      }
      const lo = Math.max(minBound, arr[0] - 2);
      const hi = Math.min(maxBound, arr[arr.length - 1] + 2);
      const expanded = new Set<number>(arr);
      expanded.add(lo);
      expanded.add(hi);
      for (let v = arr[0]; v <= arr[arr.length - 1]; v++) {
        expanded.add(v);
      }
      const nextArr = Array.from(expanded).sort((a, b) => a - b);
      if (nextArr.length > arr.length) {
        nextHeader[field] = nextArr;
        changes.push(`${label}: ${arr.length} → ${nextArr.length} valori`);
      }
    };
    relaxHeaderSums('l2Sums', 'L2 Σ', 4, 49);
    relaxHeaderSums('bDigitSums', 'B Σ', 9, 59);
    relaxHeaderSums('l1Sums', 'L1 Σ', 0, 45);
    relaxHeaderSums('l3Sums', 'L3 Σ', 0, 36);

    // Relax advanced sum / L2 rules progressively if present
    const relaxAdvRule = (
      key: 'l2Sum' | 'l1Sum' | 'l3Sum' | 'l2Min' | 'l2Max' | 'consecutivePairs',
      label: string,
      step: number,
      floorVal: number,
      ceilVal: number
    ) => {
      const r = nextAdv[key];
      const raw = r.val.trim();
      if (!raw) return;
      const num = Number(raw);
      if (!Number.isFinite(num)) return;
      if (r.op === '=' && (unfilledTickets > 0 || coveragePct < 10)) {
        nextAdv[key] = { ...DEFAULT_ADVANCED_RULES[key] };
        changes.push(`${label} (= ${num}) eliberat`);
      } else if (r.op === '>=' && num > floorVal) {
        const nextNum = Math.max(floorVal, num - step);
        nextAdv[key] = { ...r, val: String(nextNum) };
        changes.push(`${label}: ≥ ${num} → ≥ ${nextNum}`);
      } else if (r.op === '<=' && num < ceilVal) {
        const nextNum = Math.min(ceilVal, num + step);
        nextAdv[key] = { ...r, val: String(nextNum) };
        changes.push(`${label}: ≤ ${num} → ≤ ${nextNum}`);
      }
    };
    relaxAdvRule('l2Sum', 'Suma L2', 3, 4, 49);
    relaxAdvRule('l1Sum', 'Suma L1', 2, 0, 45);
    relaxAdvRule('l3Sum', 'Suma L3', 2, 0, 36);
    relaxAdvRule('l2Min', 'Pas min L2', 1, 1, 12);
    relaxAdvRule('l2Max', 'Gol max L2', 2, 1, 49);
    relaxAdvRule('consecutivePairs', 'Bile lipite', 1, 0, 4);

    if (changes.length === 0) {
      return {
        config: norm,
        action: 'balanced',
        coveragePct,
        windowCount: windowDraws.length,
        unfilledTickets,
        changes: [],
        summary: `Acoperire ${coveragePct.toFixed(1)}% (n=${windowDraws.length}): regulile L2/Σ sunt deja libere; eventualele blocaje vin din selecții fixe păstrate intenționat.`,
      };
    }

    return {
      config: normalizeGenerator2Config({
        ...norm,
        l2StatFilters: nextL2,
        headerFilters: nextHeader,
        advancedRules: nextAdv,
      }),
      action: 'relaxed',
      coveragePct,
      windowCount: windowDraws.length,
      unfilledTickets,
      changes,
      summary: `Calibrare relaxată (${coveragePct.toFixed(1)}% acoperire, ${unfilledTickets} necompletate pe ${windowDraws.length} ext.): ${changes.slice(0, 4).join(' · ')}.`,
    };
  }

  if (tooBroad) {
    const p10Span = getPercentile(spans, 0.1);
    const p90Span = getPercentile(spans, 0.9);
    const p10Min = getPercentile(mins, 0.1);
    const p90Min = getPercentile(mins, 0.9);
    const p10Max = getPercentile(maxs, 0.1);
    const p90Max = getPercentile(maxs, 0.9);

    if (nextL2.spanMin !== p10Span || nextL2.spanMax !== p90Span) {
      nextL2.spanMin = p10Span;
      nextL2.spanMax = p90Span;
      changes.push(`L2 Σ: ${p10Span}–${p90Span}`);
    }
    if (nextL2.minLow !== p10Min || nextL2.minHigh !== p90Min) {
      nextL2.minLow = p10Min;
      nextL2.minHigh = p90Min;
      changes.push(`L2 min: ${p10Min}–${p90Min}`);
    }
    if (nextL2.maxLow !== p10Max || nextL2.maxHigh !== p90Max) {
      nextL2.maxLow = p10Max;
      nextL2.maxHigh = p90Max;
      changes.push(`L2 max: ${p10Max}–${p90Max}`);
    }
    if (windowDraws.length > 0 && lipite01Count / windowDraws.length >= 0.85 && nextL2.lipiteMode === 'all') {
      nextL2.lipiteMode = '0-1';
      changes.push('Lipite: 0-1');
    }

    if (changes.length === 0) {
      return {
        config: norm,
        action: 'balanced',
        coveragePct,
        windowCount: windowDraws.length,
        unfilledTickets,
        changes: [],
        summary: `Acoperire ${coveragePct.toFixed(1)}% pe ${windowDraws.length} ext. — intervalele L2 sunt deja aliniate la percentilele dominante (P10–P90).`,
      };
    }

    return {
      config: normalizeGenerator2Config({
        ...norm,
        l2StatFilters: nextL2,
      }),
      action: 'tightened',
      coveragePct,
      windowCount: windowDraws.length,
      unfilledTickets,
      changes,
      summary: `Calibrare restrânsă spre P10–P90 (de la ${coveragePct.toFixed(1)}% acoperire pe ${windowDraws.length} ext.): ${changes.join(' · ')}.`,
    };
  }

  return {
    config: norm,
    action: 'balanced',
    coveragePct,
    windowCount: windowDraws.length,
    unfilledTickets,
    changes: [],
    summary: `Acoperire echilibrată (${coveragePct.toFixed(1)}%, 0 necompletate pe ${windowDraws.length} ext.). Nicio ajustare necesară.`,
  };
}



