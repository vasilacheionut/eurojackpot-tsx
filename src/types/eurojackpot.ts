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
  line1: number[];
  line2: number[];
  line3: number[];
  digitCounts: number[];
  distinctDigits: number;
  totalDigits: number;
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
  | 'l2'
  | 'l3'
  | 'distinctDigits'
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
}

export type AdvancedFilterRules = Record<AdvancedFilterRuleKey, FilterRule>;

export type PIRule = 'balanced' | '2p3i' | '3p2i' | 'any';
export type HalfRule = 'balanced' | 'any';
export type ColorsRule = 'any' | '2' | '3' | '4' | '3or4';
export type EuroRule = 'any' | '1p1i';

export interface DigitRepeatRule {
  op: FilterOperator;
  count: number;
}

export interface GeneratorConfig {
  count: number;
  piRule: PIRule;
  halfRule: HalfRule;
  colorsRule: ColorsRule;
  euroRule: EuroRule;
  minPP: number;
  minPI: number;
  minIP: number;
  minII: number;
  l1Min: number;
  l1Max: number;
  l2Min: number;
  l2Max: number;
  l3Min: number;
  l3Max: number;
  minDistinctDigits: number;
  maxDistinctDigits: number;
  excludedDigits: number[];
  requiredDigits: number[];
  digitRules?: Partial<Record<number, DigitRepeatRule>>;
  excludeLatest: boolean;
  diverseSpread: boolean;
  poolText: string;
  euroPoolText: string;
}

export type SearchMatchMode = 'all' | 'min5' | 'min4' | 'min3' | 'min2' | 'any';
export type EuroSearchMatchMode = 'all' | 'min2' | 'any';

export interface SavedGeneratorPreset {
  id: string;
  name: string;
  createdAt: string;
  config: GeneratorConfig;
}

export interface HeaderQuickFilters {
  piEvenCounts: number[];
  halvesLowCounts: number[];
  culoriCounts: number[];
  ppCounts: number[];
  piCounts: number[];
  ipCounts: number[];
  iiCounts: number[];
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
  headerFilters?: Partial<HeaderQuickFilters>;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  createdAt: string;
  rules: AdvancedFilterRules;
}

export interface SavedGeneratorFilterPreset {
  id: string;
  name: string;
  createdAt: string;
  config: GeneratorConfig;
}

export interface Generator2Config {
  count: number;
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
  headerFilters: HeaderQuickFilters;
  advancedRules: AdvancedFilterRules;
}

export type TabId =
  | 'extrageri'
  | 'generator'
  | 'generator2'
  | 'matrice'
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

