export type ParityCategory = 'PP' | 'PI' | 'IP' | 'II';

export interface Draw {
  year: number;
  date: string;
  mainNumbers: number[];
  euroNumbers: number[];
}

export interface NumberAnalysis {
  c1: number;
  c2: number;
  category: ParityCategory;
  digitDiff: number;
}

export interface DrawMetrics {
  culori: number;
  p: number;
  i: number;
  pp: number;
  pi: number;
  ip: number;
  ii: number;
  lowCount: number;
  highCount: number;
  ml1Count: number;
  ml2Count: number;
  ml3Count: number;
  ml4Count: number;
  line1: number[];
  l1EvenCount: number;
  l1OddCount: number;
  line2: number[];
  line3: number[];
  digitCounts: number[];
  distinctDigits: number;
  totalDigits: number;
  bDigitSum: number;
  absValues: number[];
  euroAbsValues: number[];
  absCounts: number[];
  distinctAbs: number;
  absSum: number;
  absRoot: number;
  mainInfo: NumberAnalysis[];
  euroInfo: NumberAnalysis[];
}

export type FilterOperator = '>=' | '<=' | '=';
export type FilterScope = 'any' | 'all';

export type AdvancedFilterRuleKey =
  | 'culori'
  | 'p'
  | 'i'
  | 'low'
  | 'high'
  | 'ml1'
  | 'ml2'
  | 'ml3'
  | 'ml4'
  | 'euroP'
  | 'pp'
  | 'pi'
  | 'ip'
  | 'ii'
  | 'bila1'
  | 'bila2'
  | 'bila3'
  | 'bila4'
  | 'bila5'
  | 'euro1'
  | 'euro2'
  | 'l1'
  | 'l1P'
  | 'l1I'
  | 'l2'
  | 'l3'
  | 'euroL1'
  | 'euroL2'
  | 'euroL3'
  | 'l1Sum'
  | 'l2Sum'
  | 'l3Sum'
  | 'l1Distinct'
  | 'l2Distinct'
  | 'l3Distinct'
  | 'l2Min'
  | 'l2Max'
  | 'consecutivePairs'
  | 'leftGap'
  | 'rightGap'
  | 'marginBalance'
  | 'distinctDigits'
  | 'distinctAbs'
  | 'absRoot'
  | 'containsDigit'
  | 'digit0'
  | 'digit1'
  | 'digit2'
  | 'digit3'
  | 'digit4'
  | 'digit5'
  | 'digit6'
  | 'digit7'
  | 'digit8'
  | 'digit9';

export interface FilterRule {
  op: FilterOperator;
  val: string;
  scope?: FilterScope;
  minCount?: number;
}

export type AdvancedFilterRules = Record<AdvancedFilterRuleKey, FilterRule>;

export type SearchMatchMode = 'all' | 'min5' | 'min4' | 'min3' | 'min2' | 'any';
export type EuroSearchMatchMode = 'all' | 'min2' | 'any';

export interface HeaderQuickFilters {
  piEvenCounts: number[];
  halvesLowCounts: number[];
  culoriCounts: number[];
  ppCounts: number[];
  piCounts: number[];
  ipCounts: number[];
  iiCounts: number[];
  l1Sums: number[];
  l2Sums: number[];
  l3Sums: number[];
  l1Uniques: number[];
  l2Uniques: number[];
  l3Uniques: number[];
  bDigitSums: number[];
}

export interface PositionalFilters {
  main: Array<number | null>;
  euro: Array<number | null>;
  line1: Array<number | null>;
  euroLine1: Array<number | null>;
  line2: Array<number | null>;
  euroLine2: Array<number | null>;
  line3: Array<number | null>;
}

export interface SavedNumberListPreset {
  id: string;
  name: string;
  createdAt: string;
  numbers: number[];
  matchMode: SearchMatchMode;
  euroNumbers?: number[];
  euroMatchMode?: EuroSearchMatchMode;
  line1Diffs?: number[];
  line1MatchMode?: SearchMatchMode;
  euroLine1Diffs?: number[];
  euroLine1MatchMode?: EuroSearchMatchMode;
  line2Diffs?: number[];
  line2MatchMode?: SearchMatchMode;
  euroLine2Diffs?: number[];
  line3Diffs?: number[];
  line3MatchMode?: SearchMatchMode;
  line4Digits?: number[];
  line4MatchMode?: SearchMatchMode;
  line4Exact?: boolean;
  absValues?: number[];
  absMatchMode?: SearchMatchMode;
  absExact?: boolean;
  posFilters?: Partial<PositionalFilters>;
  headerFilters?: Partial<HeaderQuickFilters>;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  createdAt: string;
  rules: AdvancedFilterRules;
}

export type Generator2Mode = 'batch' | 'all';

export type LipiteFilterMode = 'all' | '0' | '1' | '2' | '0-1';

export interface L2StatFilters {
  spanMin: number | null;
  spanMax: number | null;
  minLow: number | null;
  minHigh: number | null;
  maxLow: number | null;
  maxHigh: number | null;
  lipiteMode: LipiteFilterMode;
}

export interface Generator2Config {
  count: number;
  generateMode?: Generator2Mode;
  maxAllVariants?: number;
  diverseSpread: boolean;
  excludeLatest: boolean;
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
  searchAbs?: string;
  absMatchMode?: SearchMatchMode;
  absExact?: boolean;
  posFilters: PositionalFilters;
  headerFilters: HeaderQuickFilters;
  advancedRules: AdvancedFilterRules;
  l2StatFilters?: L2StatFilters;
}

export type TabId =
  | 'extrageri'
  | 'reconstructie'
  | 'generator'
  | 'comparatie'
  | 'matrice'
  | 'backtest'
  | 'despre'
  | 'json';

export type BacktestTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface BacktestTierCount {
  tier: BacktestTier;
  label: string;
  pattern: string;
  count: number;
}

export interface BacktestHit {
  date: string;
  tier: BacktestTier;
  pattern: string;
  mainMatches: number;
  euroMatches: number;
  ticketMain: number[];
  ticketEuro: number[];
  actualMain: number[];
  actualEuro: number[];
}

export interface BacktestResult {
  drawsTested: number;
  ticketsPerDraw: number;
  totalTickets: number;
  winningTickets: number;
  drawsWithAnyPrize: number;
  filterMatchDraws: number;
  relaxedTickets: number;
  unfilledTickets?: number;
  tierCounts: BacktestTierCount[];
  bestHit: BacktestHit | null;
  topHits: BacktestHit[];
  windowStartDate: string;
  windowEndDate: string;
}

export interface SimulationJournalEntry {
  id: string;
  cutoffDate: string;
  cutoffDrawNo: number;
  targetDate: string;
  targetDrawNo: number;
  variantCount: number;
  filterMatchedTarget: boolean;
  bestPattern: string | null;
  bestTier: BacktestTier | null;
  bestCount: number;
  prizesCount: number;
  rulesSummary: string;
  savedAt: string;
}

