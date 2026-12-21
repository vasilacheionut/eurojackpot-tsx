import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdvancedFilterRules,
  Draw,
  Generator2Config,
} from '../src/types/eurojackpot.ts';
import {
  applyGenerator2QuickPreset,
  checkSimulationTargetCompatibility,
  DEFAULT_GENERATOR2_CONFIG,
  DEFAULT_SIMULATION_STOP_TARGETS,
  enumerateAllCombinationsV2,
  GENERATOR2_QUICK_PRESETS,
  generateCombinationsV2,
  getGenerator2ActiveChips,
  hasGenerator2ExtrageriSyncableRules,
  matchesGenerator2Draw,
  matchesSimulationStopTargets,
  prepareSimulationHuntContext,
  runHistoricalBacktestV2,
  summarizeGenerator2Config,
} from '../src/utils/generator2Solver.ts';
import {
  analyzeScopedHistory,
  answerAdvisorPrompt,
  buildAdvisorStrategies,
  buildShortFixCodes,
  compareUserFixWithGenerated,
  diagnoseGeneratorConfig,
  evaluateQuickBacktestSummary,
  relaxZeroPercentFixConfig,
} from '../src/utils/localAdvisor.ts';
import {
  analyzeNumber,
  areAdvancedRulesEqual,
  areNumberListsEqual,
  convertFiltersForFixMode,
  convertSingleFieldForFixMode,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEFAULT_POSITIONAL_FILTERS,
  DEMO_DRAW,
  EUROJACKPOT_PRIZE_TIERS,
  evaluateComboAgainstTarget,
  evaluateEurojackpotTier,
  evaluateLiveSelectionAgainstCombos,
  evaluateMatrixAgainstTarget,
  formatCombosExportText,
  formatEuroSearchMatchModeLabel,
  formatPositionalSlotsLabel,
  formatPresetDefaultName,
  formatSearchMatchModeLabel,
  getComboMaxHistoricalOverlap,
  getCombosMaxHistoricalOverlaps,
  getDrawMetrics,
  getLine3Transition,
  getMarginalStartDigit,
  hasActiveHeaderQuickFilters,
  hasActivePositionalFilters,
  matchesAdvancedRules,
  matchesEuroLine1Diffs,
  matchesEuroLine2Diffs,
  matchesEuroSearchNumbers,
  matchesHeaderQuickFilters,
  matchesMainLine1Diffs,
  matchesMainLine2Diffs,
  matchesMainLine3Diffs,
  matchesMainLine4Digits,
  matchesPositionalFilters,
  matchesSearchNumbers,
  normalizeAdvancedRules,
  normalizeEuroSearchMatchMode,
  normalizeHeaderQuickFilters,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parseLiveDrawInput,
  parsePoolNumbers,
  shouldAutoEnableLine4Exact,
  sliceDrawsUpToCutoff,
  summarizeAdvancedRules,
  updateClickedPositionalSlot,
  validateDrawsPayload,
} from '../src/utils/eurojackpotMath.ts';

function loadRealDraws(): Draw[] {
  const drawsPath = path.resolve(process.cwd(), 'public/draws.json');
  const raw = JSON.parse(fs.readFileSync(drawsPath, 'utf-8'));
  const result = validateDrawsPayload(raw);
  assert.equal(result.valid, true, result.error);
  return result.draws;
}

describe('analyzeNumber & getDrawMetrics', () => {
  it('classifies single-digit and two-digit numbers into PP/PI/IP/II accurately', () => {
    assert.deepEqual(analyzeNumber(2), { c1: 0, c2: 2, category: 'PP', digitDiff: 2 });
    assert.deepEqual(analyzeNumber(1), { c1: 0, c2: 1, category: 'PI', digitDiff: 1 });
    assert.deepEqual(analyzeNumber(12), { c1: 1, c2: 2, category: 'IP', digitDiff: 1 });
    assert.deepEqual(analyzeNumber(37), { c1: 3, c2: 7, category: 'II', digitDiff: 4 });
    assert.deepEqual(analyzeNumber(50), { c1: 5, c2: 0, category: 'IP', digitDiff: 5 });
  });

  it('computes exact 2D metrics and Lines 1-3 for DEMO_DRAW', () => {
    const m = getDrawMetrics(DEMO_DRAW);
    assert.equal(m.culori, 4);
    assert.equal(m.p, 2);
    assert.equal(m.i, 3);
    assert.equal(m.pp, 1);
    assert.equal(m.pi, 2);
    assert.equal(m.ip, 1);
    assert.equal(m.ii, 1);
    assert.equal(m.lowCount, 2);
    assert.equal(m.highCount, 3);
    assert.deepEqual(m.line1, [2, 3, 5, 4, 5]);
    assert.deepEqual(m.line2, [23, 2, 10, 13]);
    assert.deepEqual(m.line3, [0, 3, 4, 2]);
    // Line 4: [2, 25, 27, 37, 50] -> digits without leading zero, main numbers only (ignore Euro [2, 11])
    assert.deepEqual(m.digitCounts, [1, 0, 3, 1, 0, 2, 0, 2, 0, 0]);
    assert.equal(m.distinctDigits, 5);
    assert.equal(m.totalDigits, 9);
  });
});

describe('matchesAdvancedRules', () => {
  it('supports =, <=, >= operators and any/all scopes on Lines 1-3', () => {
    const rulesAllL1: AdvancedFilterRules = {
      ...DEFAULT_ADVANCED_RULES,
      culori: { op: '=', val: '4' },
      low: { op: '=', val: '2' },
      euroP: { op: '=', val: '1' },
      l1: { op: '>=', val: '2', scope: 'all' },
    };
    assert.equal(matchesAdvancedRules(DEMO_DRAW, rulesAllL1), true);

    const failAllL2: AdvancedFilterRules = {
      ...DEFAULT_ADVANCED_RULES,
      l2: { op: '>=', val: '5', scope: 'all' }, // DEMO_DRAW line2 has 2
    };
    assert.equal(matchesAdvancedRules(DEMO_DRAW, failAllL2), false);

    const passAnyL2: AdvancedFilterRules = {
      ...DEFAULT_ADVANCED_RULES,
      l2: { op: '>=', val: '20', scope: 'any' }, // DEMO_DRAW line2 has 23
      distinctDigits: { op: '=', val: '5' },
    };
    assert.equal(matchesAdvancedRules(DEMO_DRAW, passAnyL2), true);

    const failDigits: AdvancedFilterRules = {
      ...DEFAULT_ADVANCED_RULES,
      distinctDigits: { op: '>=', val: '6' },
    };
    assert.equal(matchesAdvancedRules(DEMO_DRAW, failDigits), false);

    // DEMO_DRAW mainNumbers = [2, 25, 27, 37, 50], euroNumbers = [2, 11]
    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        containsDigit: { op: '=', val: '0' },
      }),
      true
    );
    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        containsDigit: { op: '=', val: '2' },
      }),
      true
    );
    // Digit '1' is only in Euro 11, NOT in the 5 main numbers -> must be false
    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        containsDigit: { op: '=', val: '1' },
      }),
      false
    );
    // Comma-separated multiple digits
    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        containsDigit: { op: '=', val: '0, 2' },
      }),
      true
    );
    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        containsDigit: { op: '=', val: '0, 1' },
      }),
      false
    );
  });

  it('filters individual sorted main ball positions (bila1-bila5) and Euro positions (euro1-euro2)', () => {
    // DEMO_DRAW: mainNumbers = [2, 25, 27, 37, 50], euroNumbers = [2, 11]
    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        bila1: { op: '>=', val: '1' },
        bila2: { op: '>=', val: '10' },
        bila3: { op: '>=', val: '20' },
        bila4: { op: '>=', val: '30' },
        bila5: { op: '>=', val: '40' },
        euro1: { op: '>=', val: '1' },
        euro2: { op: '>=', val: '10' },
      }),
      true
    );

    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        bila1: { op: '=', val: '2' },
        bila5: { op: '<=', val: '50' },
        euro2: { op: '=', val: '11' },
      }),
      true
    );

    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        bila1: { op: '>=', val: '5' },
      }),
      false
    );

    assert.equal(
      matchesAdvancedRules(DEMO_DRAW, {
        ...DEFAULT_ADVANCED_RULES,
        euro2: { op: '<=', val: '9' },
      }),
      false
    );
  });

  it('matches multi-number lucky searches regardless of input order across all/min3/min2/any', () => {
    // Out-of-order 3 hits from DEMO_DRAW [2, 25, 27, 37, 50]
    const unordered3 = parsePoolNumbers('50, 2, 27');
    assert.deepEqual(unordered3, [2, 27, 50]);
    assert.equal(matchesSearchNumbers(DEMO_DRAW, unordered3, 'all'), true);

    // Out-of-order 5 lucky numbers where 3 hit (2, 25, 50) and 2 miss (7, 44)
    const lucky5 = parsePoolNumbers('44, 50, 7, 2, 25');
    assert.equal(matchesSearchNumbers(DEMO_DRAW, lucky5, 'all'), false);
    assert.equal(matchesSearchNumbers(DEMO_DRAW, lucky5, 'min3'), true);
    assert.equal(matchesSearchNumbers(DEMO_DRAW, lucky5, 'min2'), true);
    assert.equal(matchesSearchNumbers(DEMO_DRAW, lucky5, 'any'), true);

    // Only 1 hit (27) out of 4
    const luckyOneHit = parsePoolNumbers('49, 27, 8, 12');
    assert.equal(matchesSearchNumbers(DEMO_DRAW, luckyOneHit, 'min2'), false);
    assert.equal(matchesSearchNumbers(DEMO_DRAW, luckyOneHit, 'any'), true);
  });
});

describe('Eurojackpot Prize Tiers', () => {
  it('maps all 12 official Eurojackpot match combinations accurately', () => {
    assert.equal(EUROJACKPOT_PRIZE_TIERS.length, 12);
    assert.equal(evaluateEurojackpotTier(5, 2), 1);
    assert.equal(evaluateEurojackpotTier(5, 1), 2);
    assert.equal(evaluateEurojackpotTier(5, 0), 3);
    assert.equal(evaluateEurojackpotTier(4, 2), 4);
    assert.equal(evaluateEurojackpotTier(4, 1), 5);
    assert.equal(evaluateEurojackpotTier(3, 2), 6);
    assert.equal(evaluateEurojackpotTier(4, 0), 7);
    assert.equal(evaluateEurojackpotTier(2, 2), 8);
    assert.equal(evaluateEurojackpotTier(3, 1), 9);
    assert.equal(evaluateEurojackpotTier(3, 0), 10);
    assert.equal(evaluateEurojackpotTier(1, 2), 11);
    assert.equal(evaluateEurojackpotTier(2, 1), 12);

    // Non-winning combinations
    assert.equal(evaluateEurojackpotTier(2, 0), null);
    assert.equal(evaluateEurojackpotTier(1, 1), null);
    assert.equal(evaluateEurojackpotTier(0, 2), null);
    assert.equal(evaluateEurojackpotTier(0, 0), null);
  });
});

describe('validateDrawsPayload', () => {
  it('rejects duplicate dates and invalid numbers cleanly', () => {
    const dup = validateDrawsPayload({
      draws: [DEMO_DRAW, DEMO_DRAW],
    });
    assert.equal(dup.valid, false);

    const badRange = validateDrawsPayload({
      draws: [{ ...DEMO_DRAW, mainNumbers: [1, 2, 3, 4, 51] }],
    });
    assert.equal(badRange.valid, false);
  });
});

describe('Saved Preset & Filter Helpers', () => {
  it('formats default [Data si Ora] label and parses pool text safely', () => {
    const sampleDate = new Date(2026, 11, 7, 6, 9); // 07.12.2026 06:09
    assert.equal(formatPresetDefaultName(sampleDate), '07.12.2026 06:09');
    assert.deepEqual(parsePoolNumbers('50, 0, 51, 7; 7 12'), [7, 12, 50]);
  });

  it('supports >=4 and >=5 search modes and saved number/filter list helpers', () => {
    // DEMO_DRAW: [2, 25, 27, 37, 50]
    const pool4Hits = parsePoolNumbers('50, 1, 27, 25, 2, 19, 33');
    assert.equal(matchesSearchNumbers(DEMO_DRAW, pool4Hits, 'min4'), true);
    assert.equal(matchesSearchNumbers(DEMO_DRAW, pool4Hits, 'min5'), false);

    const pool5Hits = parsePoolNumbers('50, 37, 27, 25, 2, 1, 8, 9');
    assert.equal(matchesSearchNumbers(DEMO_DRAW, pool5Hits, 'min5'), true);
    assert.equal(formatSearchMatchModeLabel('min4'), '≥4');
    assert.equal(formatSearchMatchModeLabel('min5'), '≥5');

    assert.equal(areNumberListsEqual([12, 5, 12], 'min2', [5, 12], 'min2'), true);
    assert.equal(areNumberListsEqual([5, 12], 'min2', [5, 12], 'any'), false);

    const normRules = normalizeAdvancedRules({
      bila1: { op: '>=', val: '15' },
      euro2: { op: '>=', val: '10' },
      containsDigit: { op: '=', val: '7, 2' },
    });
    const sameRules = normalizeAdvancedRules({
      bila1: { op: '>=', val: '15' },
      euro2: { op: '>=', val: '10' },
      containsDigit: { op: '=', val: '2, 7' },
    });
    assert.equal(areAdvancedRulesEqual(normRules, sameRules), true);
    const rulesSummary = summarizeAdvancedRules(normRules);
    assert.ok(rulesSummary.includes('Bila 1 >= 15'));
    assert.ok(rulesSummary.includes('Euro 2 >= 10'));
    assert.ok(rulesSummary.includes('Conține cifra: 2, 7'));
  });

  it('evaluates per-digit repetition bounds (digit0..digit9)', () => {
    // 04.12.2026 example: [16, 22, 23, 42, 49] -> digits: 1x1, 2x4, 3x1, 4x2, 6x1, 9x1, and 0/5/7/8 = 0
    const sampleDraw: Draw = {
      year: 2026,
      date: '04.12.2026',
      mainNumbers: [16, 22, 23, 42, 49],
      euroNumbers: [1, 5],
    };

    assert.equal(
      matchesAdvancedRules(sampleDraw, {
        ...DEFAULT_ADVANCED_RULES,
        digit2: { op: '=', val: '4' },
        digit4: { op: '>=', val: '2' },
        digit5: { op: '=', val: '0' },
      }),
      true
    );
    assert.equal(
      matchesAdvancedRules(sampleDraw, {
        ...DEFAULT_ADVANCED_RULES,
        digit2: { op: '>=', val: '5' },
      }),
      false
    );
  });

  it('parses, filters, and compares Euro 1-12 search numbers and saved lists', () => {
    assert.deepEqual(parseEuroNumbers('12, 0, 13, 3; 3 7'), [3, 7, 12]);
    assert.equal(normalizeEuroSearchMatchMode('min2'), 'min2');
    assert.equal(normalizeEuroSearchMatchMode('invalid'), 'all');
    assert.equal(formatEuroSearchMatchModeLabel('min2'), '≥2');
    assert.equal(formatEuroSearchMatchModeLabel('any'), '≥1');
    assert.equal(formatEuroSearchMatchModeLabel('all'), 'Toate');

    // DEMO_DRAW euroNumbers = [2, 11]
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [11], 'all'), true);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [7], 'all'), false);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [11, 2], 'all'), true);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [2, 7], 'all'), false);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [2, 7], 'any'), true);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [2, 7, 11], 'min2'), true);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [2, 7, 9], 'min2'), false);
    assert.equal(matchesEuroSearchNumbers(DEMO_DRAW, [2, 7, 9], 'any'), true);

    assert.equal(
      areNumberListsEqual([1, 4], 'all', [4, 1], 'all', [7, 3], 'any', [3, 7], 'any'),
      true
    );
    assert.equal(
      areNumberListsEqual([1, 4], 'all', [1, 4], 'all', [3, 7], 'all', [3, 7], 'any'),
      false
    );
  });

  it('parses, matches, and compares Line 1 main and Euro digit differences (|c1 - c2|)', () => {
    assert.deepEqual(parseDigitDiffs('1, 4, 6, 12, -1, 0; 2 3 3'), [0, 1, 2, 3, 4, 6]);

    // 08.12.2026 example: main [1, 4, 17, 24, 47] -> L1 [1, 4, 6, 2, 3]; euro [7, 8] -> E-L1 [7, 8]
    const draw: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };

    assert.equal(matchesMainLine1Diffs(draw, [1], 'all'), true);
    assert.equal(matchesMainLine1Diffs(draw, [9], 'all'), false);
    assert.equal(matchesMainLine1Diffs(draw, [1, 2, 3, 4, 6], 'min5'), true);
    assert.equal(matchesMainLine1Diffs(draw, [1, 2, 3, 4, 9], 'min4'), true);
    assert.equal(matchesMainLine1Diffs(draw, [1, 2, 3, 4, 9], 'min5'), false);
    assert.equal(matchesMainLine1Diffs(draw, [0, 5, 6], 'any'), true);
    assert.equal(matchesMainLine1Diffs(draw, [0, 5, 9], 'any'), false);

    assert.equal(matchesEuroLine1Diffs(draw, [7], 'all'), true);
    assert.equal(matchesEuroLine1Diffs(draw, [7, 8], 'all'), true);
    assert.equal(matchesEuroLine1Diffs(draw, [7, 9], 'all'), false);
    assert.equal(matchesEuroLine1Diffs(draw, [7, 9], 'any'), true);
    assert.equal(matchesEuroLine1Diffs(draw, [0, 7, 8], 'min2'), true);

    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [1, 4, 6],
        'min2',
        [6, 1, 4],
        'min2',
        [7, 8],
        'all',
        [8, 7],
        'all'
      ),
      true
    );
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [1, 4],
        'all',
        [1, 4],
        'any'
      ),
      false
    );
  });

  it('parses, matches, and compares Line 2 main and Euro adjacent differences (|n_{i+1} - n_i|)', () => {
    assert.deepEqual(
      parseLine2MainDiffs('23, 0, 50, 3, 13; 7, 3'),
      [3, 7, 13, 23]
    );
    assert.deepEqual(parseLine2EuroDiffs('1, 0, 12, 5, 1'), [1, 5]);

    // 08.12.2026 example: main [1, 4, 17, 24, 47] -> L2 [3, 13, 7, 23]; euro [7, 8] -> E-L2 [1]
    const draw: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };

    assert.equal(matchesMainLine2Diffs(draw, [3], 'all'), true);
    assert.equal(matchesMainLine2Diffs(draw, [9], 'all'), false);
    assert.equal(matchesMainLine2Diffs(draw, [3, 7, 13, 23], 'min4'), true);
    assert.equal(matchesMainLine2Diffs(draw, [3, 7, 13, 23], 'min5'), true);
    assert.equal(matchesMainLine2Diffs(draw, [3, 7, 13, 40], 'min3'), true);
    assert.equal(matchesMainLine2Diffs(draw, [3, 7, 13, 40], 'min4'), false);
    assert.equal(matchesMainLine2Diffs(draw, [2, 23, 40], 'any'), true);
    assert.equal(matchesMainLine2Diffs(draw, [2, 40], 'any'), false);

    assert.equal(matchesEuroLine2Diffs(draw, [1]), true);
    assert.equal(matchesEuroLine2Diffs(draw, [1, 5]), true);
    assert.equal(matchesEuroLine2Diffs(draw, [2, 5]), false);

    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [3, 7, 13, 23],
        'min4',
        [23, 3, 13, 7],
        'min4',
        [1, 5],
        [5, 1]
      ),
      true
    );
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [3, 7],
        'all',
        [3, 7],
        'any',
        [1],
        [2]
      ),
      false
    );
  });

  it('parses, matches, and compares Line 3 marginal transitions without leading zero for 1-9 while preserving PP/PI/IP/II and L1 leading zeros', () => {
    // 08.12.2026 example: main [1, 4, 17, 24, 47] -> L3 [3, 3, 5, 0] (|1-4|=3, |4-1|=3, |7-2|=5, |4-4|=0)
    const draw: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };

    const metrics = getDrawMetrics(draw);
    assert.deepEqual(metrics.line3, [3, 3, 5, 0]);
    // PP/PI/IP/II and L1 still keep leading zero for 1-9
    assert.equal(analyzeNumber(1).c1, 0);
    assert.equal(analyzeNumber(1).category, 'PI');
    assert.equal(analyzeNumber(1).digitDiff, 1);
    assert.equal(analyzeNumber(4).c1, 0);
    assert.equal(analyzeNumber(4).category, 'PP');
    assert.equal(analyzeNumber(4).digitDiff, 4);
    assert.equal(getMarginalStartDigit(4), 4);
    assert.equal(getMarginalStartDigit(17), 1);
    assert.equal(getLine3Transition(1, 4), 3);
    assert.equal(getLine3Transition(2, 9), 7);

    assert.equal(matchesMainLine3Diffs(draw, [0], 'all'), true);
    assert.equal(matchesMainLine3Diffs(draw, [1], 'all'), false);
    assert.equal(matchesMainLine3Diffs(draw, [0, 3, 5], 'min3'), true);
    assert.equal(matchesMainLine3Diffs(draw, [0, 3, 5], 'all'), true);
    assert.equal(matchesMainLine3Diffs(draw, [0, 3, 5, 9], 'min3'), true);
    assert.equal(matchesMainLine3Diffs(draw, [0, 3, 5, 9], 'min4'), false);
    assert.equal(matchesMainLine3Diffs(draw, [2, 5, 9], 'any'), true);
    assert.equal(matchesMainLine3Diffs(draw, [2, 9], 'any'), false);

    // Distinct 4 transitions including two single-digit numbers: [2, 9, 14, 27, 43] -> [7, 8, 2, 3]
    const distinctDraw: Draw = {
      year: 2026,
      date: '01.01.2026',
      mainNumbers: [2, 9, 14, 27, 43],
      euroNumbers: [1, 2],
    };
    assert.deepEqual(getDrawMetrics(distinctDraw).line3, [7, 8, 2, 3]);
    assert.equal(matchesMainLine3Diffs(distinctDraw, [2, 3, 7, 8], 'min4'), true);
    assert.equal(matchesMainLine3Diffs(distinctDraw, [2, 3, 7, 9], 'min4'), false);

    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [0, 1, 3, 5],
        'min4',
        [5, 3, 1, 0],
        'min4'
      ),
      true
    );
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [1, 3, 5],
        'all',
        [1, 3, 5],
        'any'
      ),
      false
    );
  });

  it('parses, matches, and compares Line 4 singular digits (0-9)', () => {
    // 08.12.2026 example: main [1, 4, 17, 24, 47] -> singular digits {1, 2, 4, 7} (ignores Euro [7, 8] and leading zeros)
    const draw: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };

    assert.equal(matchesMainLine4Digits(draw, [], 'all'), true);
    assert.equal(matchesMainLine4Digits(draw, [1, 7], 'all'), true);
    assert.equal(matchesMainLine4Digits(draw, [0, 1], 'all'), false);
    assert.equal(matchesMainLine4Digits(draw, [8], 'all'), false);
    assert.equal(matchesMainLine4Digits(draw, [1, 2, 4, 7], 'all'), true);
    assert.equal(matchesMainLine4Digits(draw, [1, 2, 4, 7, 9], 'min4'), true);
    assert.equal(matchesMainLine4Digits(draw, [1, 2, 4, 7, 9], 'min5'), false);
    assert.equal(matchesMainLine4Digits(draw, [1, 2, 4, 7, 9], 'all'), false);

    // Draw with 5+ distinct main digits including 0: [10, 23, 35, 46, 49] -> digits {0, 1, 2, 3, 4, 5, 6, 9}
    const drawWithManyDigits: Draw = {
      year: 2026,
      date: '01.01.2026',
      mainNumbers: [10, 23, 35, 46, 49],
      euroNumbers: [7, 8],
    };
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [0, 1, 3, 5, 9], 'all'), true);
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [0, 1, 3, 5, 7, 9], 'min5'), true);
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [0, 1, 3, 5, 7, 9], 'all'), false);
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [0, 2, 7, 8], 'min2'), true);
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [0, 2, 7, 8], 'min3'), false);
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [4, 7, 8], 'any'), true);
    assert.equal(matchesMainLine4Digits(drawWithManyDigits, [7, 8], 'any'), false);

    // Saved number list comparison with trailing Line 4 parameters
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [1, 4, 7],
        'min2',
        [7, 1, 4],
        'min2'
      ),
      true
    );
    // Count=5 equivalence between 'min5' and 'all'
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [0, 1, 2, 3, 4],
        'min5',
        [4, 3, 2, 1, 0],
        'all'
      ),
      true
    );
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [1, 4, 7],
        'all',
        [1, 4, 7],
        'any'
      ),
      false
    );
  });

  it('normalizes, matches, and compares header quick filters (P/I, halves, Culori, PP/PI/IP/II)', () => {
    // 08.12.2026 example: main [1, 4, 17, 24, 47]
    // -> p=2 (i=3), lowCount=4 (highCount=1), culori=3, pp=2 (4,24), pi=2 (1,47), ip=0, ii=1 (17)
    const draw: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };

    assert.equal(hasActiveHeaderQuickFilters(DEFAULT_HEADER_QUICK_FILTERS), false);
    assert.equal(matchesHeaderQuickFilters(draw, DEFAULT_HEADER_QUICK_FILTERS), true);

    const normalized = normalizeHeaderQuickFilters({
      piEvenCounts: [3, 2, -1, 6, 2],
      halvesLowCounts: [4, 4, 9],
      culoriCounts: [0, 3, 5, 4],
      ppCounts: [2],
      piCounts: [2, 1],
      ipCounts: [0],
      iiCounts: [1],
    });
    assert.deepEqual(normalized, {
      piEvenCounts: [2, 3],
      halvesLowCounts: [4],
      culoriCounts: [3, 4],
      ppCounts: [2],
      piCounts: [1, 2],
      ipCounts: [0],
      iiCounts: [1],
      l1Sums: [],
      l2Sums: [],
      l3Sums: [],
      l1Uniques: [],
      l2Uniques: [],
      l3Uniques: [],
    });
    assert.equal(hasActiveHeaderQuickFilters(normalized), true);
    assert.equal(matchesHeaderQuickFilters(draw, normalized), true);

    // Individual mismatches
    assert.equal(matchesHeaderQuickFilters(draw, { piEvenCounts: [3] }), false);
    assert.equal(matchesHeaderQuickFilters(draw, { halvesLowCounts: [2, 3] }), false);
    assert.equal(matchesHeaderQuickFilters(draw, { culoriCounts: [4] }), false);
    assert.equal(matchesHeaderQuickFilters(draw, { ppCounts: [1] }), false);
    assert.equal(matchesHeaderQuickFilters(draw, { piCounts: [3] }), false);
    assert.equal(matchesHeaderQuickFilters(draw, { ipCounts: [1] }), false);
    assert.equal(matchesHeaderQuickFilters(draw, { iiCounts: [2] }), false);

    // Cross-category AND: selecting 2PP + 2PI requires BOTH PP=2 and PI=2
    assert.equal(
      matchesHeaderQuickFilters(draw, { ppCounts: [2], piCounts: [2] }),
      true
    );
    assert.equal(
      matchesHeaderQuickFilters(draw, { ppCounts: [2], piCounts: [1] }),
      false
    );

    // Saved number preset equality checks headerFilters structurally
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        { piEvenCounts: [3, 2], ppCounts: [2], piCounts: [2] },
        { piEvenCounts: [2, 3], ppCounts: [2], piCounts: [2], iiCounts: [] }
      ),
      true
    );
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        { ppCounts: [2] },
        { piCounts: [2] }
      ),
      false
    );
  });
});

describe('Generator Solver (Extrageri-based singular & combined rules)', () => {
  it('supports every rule layer singularly when all other rules are Oricare', () => {
    const singularConfigs: Array<{ name: string; cfg: Generator2Config }> = [
      {
        name: 'L3 singular',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 3,
          searchLine3: '1, 3, 5, 0',
          line3MatchMode: 'min4',
        },
      },
      {
        name: 'L2 + Euro L2 singular',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 3,
          searchLine2: '3, 7, 13, 23',
          line2MatchMode: 'min4',
          searchEuroLine2: '1',
        },
      },
      {
        name: 'L1 + Euro L1 singular',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 3,
          searchLine1: '1, 2, 3, 4, 6',
          line1MatchMode: 'min5',
          searchEuroLine1: '7, 8',
          euroLine1MatchMode: 'all',
        },
      },
      {
        name: 'Main min3 + Euro fixed pair',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 4,
          searchNumber: '1, 4, 17, 24, 47',
          searchMatchMode: 'min3',
          searchEuro: '7, 8',
          euroMatchMode: 'all',
        },
      },
      {
        name: 'Header P/I singular (2P·3I)',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 4,
          headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS, piEvenCounts: [2] },
        },
      },
      {
        name: 'Header halves singular (1-25: 4)',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 4,
          headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS, halvesLowCounts: [4] },
        },
      },
      {
        name: 'Header culori singular (3/4)',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 4,
          headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS, culoriCounts: [3] },
        },
      },
      {
        name: 'Header categories singular (2PP) and combined (2PP 2PI 1II)',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 4,
          headerFilters: {
            ...DEFAULT_HEADER_QUICK_FILTERS,
            ppCounts: [2],
            piCounts: [2],
            iiCounts: [1],
          },
        },
      },
      {
        name: 'L4 singular digits (1, 2, 4, 7)',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 4,
          searchLine4: '1, 2, 4, 7',
          line4MatchMode: 'all',
        },
      },
      {
        name: 'Advanced rule singular (bila1 <= 5, l1 >= 5 all, digit2 = 3)',
        cfg: {
          ...DEFAULT_GENERATOR2_CONFIG,
          count: 3,
          advancedRules: {
            ...DEFAULT_ADVANCED_RULES,
            bila1: { op: '<=', val: '5' },
            l1: { op: '>=', val: '5', scope: 'all' },
            digit2: { op: '=', val: '3' },
          },
        },
      },
    ];

    for (const { name, cfg } of singularConfigs) {
      const res = generateCombinationsV2(cfg, [DEMO_DRAW]);
      assert.equal(res.impossible, false, `${name} should not be impossible`);
      assert.equal(res.combos.length, cfg.count, `${name} should fill requested count`);
      for (const combo of res.combos) {
        assert.equal(
          matchesGenerator2Draw(combo, cfg),
          true,
          `${name} generated combo must strictly match rules`
        );
      }
    }
  });

  it('detects impossible combinations cleanly without returning rule-violating variants', () => {
    const impossibleCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 5,
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        ppCounts: [3],
        piCounts: [3], // 3 + 3 > 5 balls
      },
    };
    const res = generateCombinationsV2(impossibleCfg, []);
    assert.equal(res.impossible, true);
    assert.equal(res.combos.length, 0);
    assert.equal(res.unfilledCount, 5);

    const impossibleEuroCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 3,
      searchEuro: '1, 3',
      euroMatchMode: 'all',
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        euroP: { op: '=', val: '2' }, // 1 and 3 are odd, euroP = 2 requires 2 even Euro balls
      },
    };
    const euroRes = generateCombinationsV2(impossibleEuroCfg, []);
    assert.equal(euroRes.impossible, true);
    assert.equal(euroRes.combos.length, 0);
  });

  it('builds individual removable chips per singular rule and avoids historical duplicates', () => {
    const realDraws = loadRealDraws();
    const historicalKeys = new Set(realDraws.map((d) => d.mainNumbers.join(',')));

    const cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 6,
      excludeLatest: true,
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2],
        ppCounts: [2],
      },
      searchLine4: '7',
      line4MatchMode: 'all',
    };

    const chips = getGenerator2ActiveChips(cfg);
    assert.deepEqual(
      chips.map((c) => c.id),
      ['searchLine4', 'hf_pi', 'hf_PP', 'excludeLatest']
    );
    const afterClearOne = chips[1].clear(cfg);
    assert.deepEqual(afterClearOne.headerFilters.piEvenCounts, []);
    assert.deepEqual(afterClearOne.headerFilters.ppCounts, [2]);
    assert.ok(summarizeGenerator2Config(DEFAULT_GENERATOR2_CONFIG).includes('Oricare'));

    const latestMain = new Set(realDraws[0].mainNumbers);
    const res = generateCombinationsV2(cfg, realDraws);
    assert.equal(res.combos.length, 6);
    assert.equal(res.impossible, false);

    for (const c of res.combos) {
      assert.equal(historicalKeys.has(c.mainNumbers.join(',')), false);
      assert.equal(matchesGenerator2Draw(c, cfg, latestMain), true);
    }
  });

  it('runs a strict walk-forward backtest on real historical draws with Extrageri rules', () => {
    const realDraws = loadRealDraws();
    const cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      excludeLatest: true,
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2, 3],
        culoriCounts: [3, 4],
      },
      searchLine4: '7',
      line4MatchMode: 'all',
    };

    const res = runHistoricalBacktestV2(cfg, realDraws, {
      windowSize: 40,
      ticketsPerDraw: 3,
    });

    assert.equal(res.drawsTested, 40);
    assert.equal(res.ticketsPerDraw, 3);
    assert.equal(res.totalTickets, 120);
    assert.equal(res.relaxedTickets, 0);
    assert.equal(res.unfilledTickets, 0);
    assert.equal(res.tierCounts.length, 12);

    const sumTiers = res.tierCounts.reduce((acc, t) => acc + t.count, 0);
    assert.equal(sumTiers, res.winningTickets);
    assert.ok(res.drawsWithAnyPrize <= res.drawsTested);
    assert.ok(res.filterMatchDraws >= 0 && res.filterMatchDraws <= res.drawsTested);

    for (const hit of res.topHits) {
      assert.equal(
        matchesGenerator2Draw(
          {
            year: 2026,
            date: hit.date,
            mainNumbers: hit.ticketMain,
            euroNumbers: hit.ticketEuro,
          },
          cfg
        ),
        true
      );
    }

    // Impossible strict rules report unfilledTickets without relaxing
    const impossibleRes = runHistoricalBacktestV2(
      {
        ...DEFAULT_GENERATOR2_CONFIG,
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          ppCounts: [3],
          piCounts: [3],
        },
      },
      realDraws,
      { windowSize: 10, ticketsPerDraw: 2 }
    );
    assert.equal(impossibleRes.totalTickets, 0);
    assert.equal(impossibleRes.unfilledTickets, 20);
    assert.equal(impossibleRes.winningTickets, 0);
  });

  it('supports Matrice-style reduced pools (min5) and Euro wheels (min2)', () => {
    const wheelPool = [3, 9, 14, 22, 28, 35, 44];
    const euroPool = [2, 5, 9, 11];
    const cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 4,
      searchNumber: wheelPool.join(', '),
      searchMatchMode: 'min5',
      searchEuro: euroPool.join(', '),
      euroMatchMode: 'min2',
    };
    const res = generateCombinationsV2(cfg, []);
    assert.equal(res.impossible, false);
    assert.equal(res.combos.length, 4);
    for (const c of res.combos) {
      assert.equal(matchesGenerator2Draw(c, cfg), true);
      for (const n of c.mainNumbers) {
        assert.equal(wheelPool.includes(n), true);
      }
      for (const e of c.euroNumbers) {
        assert.equal(euroPool.includes(e), true);
      }
    }
  });

  it('enforces strict Fix positional column matching and exact Line 4 digit sets', () => {
    // Draw from 11.12.2026: main [1, 21, 22, 27, 43]
    // L1: [1, 1, 0, 5, 1], L2: [20, 1, 5, 16], L3: [1, 1, 0, 3], L4 digits: {1, 2, 3, 4, 7}
    const drawTarget: Draw = {
      year: 2026,
      date: '11.12.2026',
      mainNumbers: [1, 21, 22, 27, 43],
      euroNumbers: [1, 2],
    };
    // Reordered L2 [16, 1, 5, 20]
    const drawSwappedL2: Draw = {
      year: 2015,
      date: '01.05.2015',
      mainNumbers: [8, 24, 25, 30, 50],
      euroNumbers: [4, 6],
    };
    // L3 [1, 3, 5, 0]
    const drawAltL3A: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };
    // L3 [3, 0, 1, 0]
    const drawAltL3B: Draw = {
      year: 2026,
      date: '18.08.2026',
      mainNumbers: [15, 22, 24, 34, 42],
      euroNumbers: [4, 7],
    };
    // Extra digit 5 on Line 4 ({1, 2, 3, 4, 5, 7}) and L1 [5, 1, 5, 2, 0]
    const drawExtraDigit5: Draw = {
      year: 2026,
      date: '13.11.2026',
      mainNumbers: [5, 12, 27, 35, 44],
      euroNumbers: [4, 12],
    };

    assert.equal(hasActivePositionalFilters(DEFAULT_POSITIONAL_FILTERS), false);

    // L2: 20, 1, 5, 16 strictly column-by-column
    const posL2 = { ...DEFAULT_POSITIONAL_FILTERS, line2: [20, 1, 5, 16] };
    assert.equal(matchesPositionalFilters(drawTarget, posL2), true);
    assert.equal(matchesPositionalFilters(drawSwappedL2, posL2), false);

    // Partial L2: [20, null, 5, null]
    const posPartialL2 = { ...DEFAULT_POSITIONAL_FILTERS, line2: [20, null, 5, null] };
    assert.equal(matchesPositionalFilters(drawTarget, posPartialL2), true);
    assert.equal(matchesPositionalFilters(drawSwappedL2, posPartialL2), false);

    // L3: 1, 1, 0, 3 strictly column-by-column
    const posL3 = { ...DEFAULT_POSITIONAL_FILTERS, line3: [1, 1, 0, 3] };
    assert.equal(matchesPositionalFilters(drawTarget, posL3), true);
    assert.equal(matchesPositionalFilters(drawAltL3A, posL3), false);
    assert.equal(matchesPositionalFilters(drawAltL3B, posL3), false);

    // L1: 1, 1, 0, 5, 1 strictly column-by-column
    const posL1 = { ...DEFAULT_POSITIONAL_FILTERS, line1: [1, 1, 0, 5, 1] };
    assert.equal(matchesPositionalFilters(drawTarget, posL1), true);
    assert.equal(matchesPositionalFilters(drawExtraDigit5, posL1), false);

    // Line 4 exact digit set {1, 2, 3, 4, 7} rejects extra [5]
    assert.equal(matchesMainLine4Digits(drawTarget, [1, 2, 3, 4, 7], 'all', true), true);
    assert.equal(matchesMainLine4Digits(drawExtraDigit5, [1, 2, 3, 4, 7], 'all', true), false);
    assert.equal(matchesMainLine4Digits(drawExtraDigit5, [1, 2, 3, 4, 7], 'all', false), true);

    // Progressive clicks in Fix ON mode keep partial subsets non-exact until all card digits match
    const cardPresentDigits = [1, 2, 3, 4, 7];
    assert.equal(shouldAutoEnableLine4Exact([1], cardPresentDigits), false);
    assert.equal(shouldAutoEnableLine4Exact([1, 2], cardPresentDigits), false);
    assert.equal(shouldAutoEnableLine4Exact([1, 2, 3], cardPresentDigits), false);
    assert.equal(shouldAutoEnableLine4Exact([1, 2, 3, 4], cardPresentDigits), false);
    assert.equal(shouldAutoEnableLine4Exact([1, 2, 3, 4, 7], cardPresentDigits), true);
    assert.equal(shouldAutoEnableLine4Exact([1, 2, 3, 4, 5, 7], cardPresentDigits), false);

    // Saved list equality respects positional & exact Line 4 differences
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [1, 2, 3, 4, 7],
        'all',
        [1, 2, 3, 4, 7],
        'all',
        undefined,
        undefined,
        posL2,
        posPartialL2,
        true,
        true
      ),
      false
    );
    assert.equal(
      areNumberListsEqual(
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        'all',
        [],
        [],
        [],
        'all',
        [],
        'all',
        [1, 2, 3, 4, 7],
        'all',
        [1, 2, 3, 4, 7],
        'all',
        undefined,
        undefined,
        posL2,
        posL2,
        true,
        false
      ),
      false
    );

    // Generator solver strictly builds tickets matching positional Fix + exact Line 4
    const genCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 3,
      searchLine4: '1, 2, 3, 4, 7',
      line4MatchMode: 'all',
      line4Exact: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        line2: [20, null, null, null],
        euro: [1, null],
      },
    };
    const chips = getGenerator2ActiveChips(genCfg);
    assert.ok(chips.some((c) => c.id === 'pos_line2'));
    assert.ok(chips.some((c) => c.id === 'pos_euro'));
    assert.ok(chips.some((c) => c.id === 'searchLine4' && c.label.includes('Fix exact')));

    const genRes = generateCombinationsV2(genCfg, [drawTarget]);
    assert.equal(genRes.impossible, false);
    assert.equal(genRes.combos.length, 3);
    for (const combo of genRes.combos) {
      assert.equal(matchesGenerator2Draw(combo, genCfg), true);
      const m = getDrawMetrics(combo);
      assert.equal(m.line2[0], 20);
      assert.equal(combo.euroNumbers[0], 1);
      // Must not have any digit outside {1, 2, 3, 4, 7}
      for (const d of [0, 5, 6, 8, 9]) {
        assert.equal(m.digitCounts[d], 0);
      }
    }
  });

  it('converts active filters bidirectionally between Fix ON and Fix OFF across Main, Euro, L1, L2, L3, and L4', () => {
    const drawPanou1: Draw = {
      year: 2026,
      date: '11.12.2026',
      mainNumbers: [1, 21, 22, 27, 43],
      euroNumbers: [1, 2],
    };
    const drawPanou2: Draw = {
      year: 2025,
      date: '05.08.2025',
      mainNumbers: [1, 18, 21, 22, 34],
      euroNumbers: [1, 6],
    };

    // 1. Fix ON -> Fix OFF converts positional slots (including duplicates on L1/L3 and L2 20,1,5,16) into unordered lists
    const fixOnState = {
      searchNumber: '',
      searchMatchMode: 'all' as const,
      searchEuro: '',
      euroMatchMode: 'all' as const,
      searchLine1: '',
      line1MatchMode: 'all' as const,
      searchEuroLine1: '',
      euroLine1MatchMode: 'all' as const,
      searchLine2: '',
      line2MatchMode: 'all' as const,
      searchEuroLine2: '',
      searchLine3: '',
      line3MatchMode: 'all' as const,
      searchLine4: '1, 2, 3, 4, 7',
      line4MatchMode: 'all' as const,
      line4Exact: true,
      posFilters: {
        main: [1, 21, 22, null, null],
        euro: [1, 2],
        line1: [1, 1, 0, 5, 1],
        euroLine1: [1, 2],
        line2: [20, 1, 5, 16],
        euroLine2: [1],
        line3: [1, 1, 0, 3],
      },
    };

    const toOff = convertFiltersForFixMode(fixOnState, false);
    assert.equal(toOff.state.searchNumber, '1, 21, 22');
    assert.equal(toOff.state.searchMatchMode, 'all');
    assert.equal(toOff.state.searchEuro, '1, 2');
    assert.equal(toOff.state.searchLine1, '0, 1, 5');
    assert.equal(toOff.state.searchEuroLine1, '1, 2');
    assert.equal(toOff.state.searchLine2, '1, 5, 16, 20');
    assert.equal(toOff.state.line2MatchMode, 'min4');
    assert.equal(toOff.state.searchEuroLine2, '1');
    assert.equal(toOff.state.searchLine3, '0, 1, 3');
    assert.equal(toOff.state.line4Exact, false);
    assert.equal(hasActivePositionalFilters(toOff.state.posFilters), false);
    assert.equal(matchesSearchNumbers(drawPanou2, parsePoolNumbers(toOff.state.searchNumber), toOff.state.searchMatchMode), true);

    // Toggling back Fix OFF -> Fix ON restores exact positional columns including duplicate L1 & L3 slots
    const backToOn = convertFiltersForFixMode(toOff.state, true, toOff.rememberedPosSlots, drawPanou1);
    assert.deepEqual(backToOn.state.posFilters.main, [1, 21, 22, null, null]);
    assert.deepEqual(backToOn.state.posFilters.line1, [1, 1, 0, 5, 1]);
    assert.deepEqual(backToOn.state.posFilters.line2, [20, 1, 5, 16]);
    assert.deepEqual(backToOn.state.posFilters.line3, [1, 1, 0, 3]);
    assert.equal(backToOn.state.searchNumber, '');
    assert.equal(backToOn.state.searchLine2, '');
    assert.equal(backToOn.state.line4Exact, true);
    assert.equal(matchesPositionalFilters(drawPanou2, backToOn.state.posFilters), false);

    // 2. Selecting 1, 21, 22 in Fix OFF on Panou 2 (slots 0, 2, 3) then switching to Fix ON preserves columns 1 · _ · 21 · 22 · _
    let panou2Mem: Array<number | null> = [null, null, null, null, null];
    panou2Mem = updateClickedPositionalSlot(panou2Mem, 0, 1, true, [1]);
    panou2Mem = updateClickedPositionalSlot(panou2Mem, 2, 21, true, [1, 21]);
    panou2Mem = updateClickedPositionalSlot(panou2Mem, 3, 22, true, [1, 21, 22]);
    const panou2OffState = {
      ...toOff.state,
      searchNumber: '1, 21, 22',
      searchEuro: '',
      searchLine1: '',
      searchEuroLine1: '',
      searchLine2: '',
      searchEuroLine2: '',
      searchLine3: '',
      searchLine4: '',
      line4Exact: false,
      posFilters: DEFAULT_POSITIONAL_FILTERS,
    };
    const panou2ToOn = convertFiltersForFixMode(
      panou2OffState,
      true,
      { ...DEFAULT_POSITIONAL_FILTERS, main: panou2Mem },
      drawPanou1
    );
    assert.deepEqual(panou2ToOn.state.posFilters.main, [1, null, 21, 22, null]);
    assert.equal(matchesPositionalFilters(drawPanou2, panou2ToOn.state.posFilters), true);
    assert.equal(matchesPositionalFilters(drawPanou1, panou2ToOn.state.posFilters), false);

    // 3. Large unordered pools (> maxSlots, e.g. 6 numbers) are preserved cleanly without truncation
    const largePoolOff = {
      ...panou2OffState,
      searchNumber: '1, 5, 12, 21, 22, 27',
    };
    const largePoolToOn = convertFiltersForFixMode(largePoolOff, true);
    assert.equal(largePoolToOn.state.searchNumber, '1, 5, 12, 21, 22, 27');
    assert.deepEqual(largePoolToOn.state.posFilters.main, [null, null, null, null, null]);

    // 4. Compact slot formatting removes spaces around middle dots and per-line Aleatoriu <-> Exact keeps other lines intact
    assert.equal(formatPositionalSlotsLabel([1, 21, 22, 27, 43]), '1·21·22·27·43');
    const singleL1ToAleatoriu = convertSingleFieldForFixMode(
      fixOnState,
      'line1',
      false,
      DEFAULT_POSITIONAL_FILTERS,
      drawPanou1
    );
    assert.equal(singleL1ToAleatoriu.state.searchLine1, '0, 1, 5');
    assert.deepEqual(singleL1ToAleatoriu.state.posFilters.line1, [null, null, null, null, null]);
    assert.deepEqual(singleL1ToAleatoriu.state.posFilters.main, [1, 21, 22, null, null]);
    assert.equal(singleL1ToAleatoriu.state.line4Exact, true);
    const singleL1BackToExact = convertSingleFieldForFixMode(
      singleL1ToAleatoriu.state,
      'line1',
      true,
      singleL1ToAleatoriu.rememberedPosSlots,
      drawPanou1
    );
    assert.equal(singleL1BackToExact.state.searchLine1, '');
    assert.deepEqual(singleL1BackToExact.state.posFilters.line1, [1, 1, 0, 5, 1]);
  });

  it('computes per-combo historical overlap, export formats, quick presets, and Extrageri syncability', () => {
    const sampleDraws: Draw[] = [
      {
        year: 2026,
        date: '11.12.2026',
        mainNumbers: [1, 21, 22, 27, 43],
        euroNumbers: [1, 2],
      },
      {
        year: 2025,
        date: '05.08.2025',
        mainNumbers: [1, 18, 21, 22, 34],
        euroNumbers: [1, 6],
      },
    ];
    const generated: Draw[] = [
      {
        year: 2026,
        date: 'Varianta #1',
        mainNumbers: [1, 21, 22, 30, 40], // 3/5 overlap with both
        euroNumbers: [3, 9],
      },
      {
        year: 2026,
        date: 'Varianta #2',
        mainNumbers: [2, 5, 8, 12, 49], // 0/5 overlap
        euroNumbers: [4, 7],
      },
    ];

    assert.deepEqual(getCombosMaxHistoricalOverlaps(generated, sampleDraws), [3, 0]);
    assert.equal(getComboMaxHistoricalOverlap(generated[0], sampleDraws), 3);

    assert.equal(
      formatCombosExportText(generated, 'detailed'),
      'Varianta #1: 1 - 21 - 22 - 30 - 40 + Euro 3 - 9\nVarianta #2: 2 - 5 - 8 - 12 - 49 + Euro 4 - 7'
    );
    assert.equal(
      formatCombosExportText(generated, 'simple'),
      '1 21 22 30 40 + 3 9\n2 5 8 12 49 + 4 7'
    );

    assert.equal(hasGenerator2ExtrageriSyncableRules(DEFAULT_GENERATOR2_CONFIG), false);
    assert.equal(
      hasGenerator2ExtrageriSyncableRules({ ...DEFAULT_GENERATOR2_CONFIG, excludeLatest: true }),
      false
    );

    for (const preset of GENERATOR2_QUICK_PRESETS) {
      const cfg = applyGenerator2QuickPreset(preset, 4);
      assert.equal(cfg.count, 4);
      const res = generateCombinationsV2(cfg, sampleDraws);
      assert.equal(res.impossible, false, `Preset ${preset.id} should stay solvable`);
      assert.equal(res.combos.length, 4);
      const latestSet = new Set(sampleDraws[0].mainNumbers);
      for (const combo of res.combos) {
        assert.equal(matchesGenerator2Draw(combo, cfg, latestSet), true);
      }
    }
  });
});

describe('Global Historical Cutoff & Target Comparison', () => {
  it('slices draws chronologically without leaking future draws and evaluates prize tiers against target', () => {
    const emptySlice = sliceDrawsUpToCutoff([], 'latest');
    assert.deepEqual(emptySlice.scopedDraws, []);
    assert.equal(emptySlice.cutoffDraw, null);
    assert.equal(emptySlice.nextTargetDraw, null);

    const realDraws = loadRealDraws();
    const latestSlice = sliceDrawsUpToCutoff(realDraws, 'latest');
    assert.equal(latestSlice.scopedDraws.length, realDraws.length);
    assert.equal(latestSlice.cutoffIndex, 0);
    assert.equal(latestSlice.nextTargetDraw, null);
    assert.equal(latestSlice.cutoffDrawNumber, realDraws.length);

    // Unknown date falls back safely to latest
    const unknownSlice = sliceDrawsUpToCutoff(realDraws, '99.99.2099');
    assert.equal(unknownSlice.cutoffIndex, 0);
    assert.equal(unknownSlice.scopedDraws.length, realDraws.length);

    // Cutoff at 08.12.2026 hides 11.12.2026 as nextTargetDraw (works as newer draws are appended)
    const dec08Index = realDraws.findIndex((d) => d.date === '08.12.2026');
    assert.ok(dec08Index >= 1);
    const dec08Slice = sliceDrawsUpToCutoff(realDraws, '08.12.2026');
    assert.equal(dec08Slice.cutoffIndex, dec08Index);
    assert.equal(dec08Slice.cutoffDraw?.date, '08.12.2026');
    assert.equal(dec08Slice.nextTargetDraw?.date, '11.12.2026');
    assert.equal(dec08Slice.scopedDraws.length, realDraws.length - dec08Index);
    assert.equal(dec08Slice.cutoffDrawNumber, realDraws.length - dec08Index);
    assert.equal(
      dec08Slice.scopedDraws.some((d) => d.date === '11.12.2026'),
      false
    );

    // Oldest draw (#1 · 23.03.2012)
    const oldest = realDraws[realDraws.length - 1];
    const oldestSlice = sliceDrawsUpToCutoff(realDraws, oldest.date);
    assert.equal(oldestSlice.scopedDraws.length, 1);
    assert.equal(oldestSlice.cutoffDrawNumber, 1);
    assert.equal(oldestSlice.nextTargetDraw?.date, realDraws[realDraws.length - 2].date);

    // Evaluate generated combos against hidden target 11.12.2026 ([1, 21, 22, 27, 43] + [1, 2])
    const target = dec08Slice.nextTargetDraw!;
    const evalCat1 = evaluateComboAgainstTarget(
      { year: 2026, date: 'V1', mainNumbers: [1, 21, 22, 27, 43], euroNumbers: [1, 2] },
      target
    );
    assert.equal(evalCat1.mainMatches, 5);
    assert.equal(evalCat1.euroMatches, 2);
    assert.equal(evalCat1.tier, 1);
    assert.equal(evalCat1.pattern, '5+2');

    const evalCat5 = evaluateComboAgainstTarget(
      { year: 2026, date: 'V2', mainNumbers: [1, 21, 22, 27, 44], euroNumbers: [1, 9] },
      target
    );
    assert.equal(evalCat5.tier, 5);
    assert.equal(evalCat5.pattern, '4+1');

    const evalNoWin = evaluateComboAgainstTarget(
      { year: 2026, date: 'V3', mainNumbers: [1, 5, 6, 7, 8], euroNumbers: [1, 9] },
      target
    );
    assert.equal(evalNoWin.tier, null);
    assert.equal(evalNoWin.pattern, '1+1');
  });

  it('allows generating 11.12.2026 ([1, 21, 22, 27, 43]) when cutoff stops at 08.12.2026', () => {
    const realDraws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(realDraws, '08.12.2026');

    const cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 1,
      excludeLatest: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [1, 21, 22, 27, null],
      },
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        bila5: { op: '=', val: '43' },
      },
    };

    // With full history including 11.12.2026, [1, 21, 22, 27, 43] is blocked as an already-drawn historical combination
    const fullHistoryRes = generateCombinationsV2(cfg, realDraws);
    assert.equal(fullHistoryRes.impossible, true);

    // With cutoff at 08.12.2026 (future hidden), [1, 21, 22, 27, 43] is generated cleanly!
    const cutoffRes = generateCombinationsV2(cfg, dec08Slice.scopedDraws);
    assert.equal(cutoffRes.impossible, false);
    assert.equal(cutoffRes.combos.length, 1);
    assert.deepEqual(cutoffRes.combos[0].mainNumbers, [1, 21, 22, 27, 43]);
    const targetEval = evaluateComboAgainstTarget(
      cutoffRes.combos[0],
      dec08Slice.nextTargetDraw!
    );
    assert.equal(targetEval.mainMatches, 5);
  });

  it('supports running walk-forward backtest with 20 variants per draw', () => {
    const realDraws = loadRealDraws();
    const res20 = runHistoricalBacktestV2(
      {
        ...DEFAULT_GENERATOR2_CONFIG,
        headerFilters: {
          ...DEFAULT_HEADER_QUICK_FILTERS,
          piEvenCounts: [2, 3],
        },
      },
      realDraws,
      { windowSize: 10, ticketsPerDraw: 20 }
    );
    assert.equal(res20.drawsTested, 10);
    assert.equal(res20.ticketsPerDraw, 20);
    assert.equal(res20.totalTickets, 200);
    assert.equal(res20.unfilledTickets, 0);
  });

  it('evaluates Matrice Top 10 Hot/Due and Top 3 Digits against nextTargetDraw across historical cutoffs', () => {
    const realDraws = loadRealDraws();

    // Cutoff at #1000 (30.10.2026) -> target #1001 (03.11.2026: [2, 5, 12, 32, 43])
    const slice1000 = sliceDrawsUpToCutoff(realDraws, '30.10.2026');
    assert.equal(slice1000.cutoffDrawNumber, 1000);
    assert.equal(slice1000.scopedDraws.length, 1000);
    assert.equal(slice1000.nextTargetDraw?.date, '03.11.2026');

    const eval1000 = evaluateMatrixAgainstTarget(
      slice1000.scopedDraws,
      slice1000.nextTargetDraw!
    );
    assert.deepEqual(eval1000.top10HotNumbers, [20, 17, 35, 21, 34, 11, 16, 30, 18, 23]);
    assert.deepEqual(eval1000.top10DueNumbers, [44, 8, 1, 3, 13, 40, 9, 31, 14, 49]);
    assert.deepEqual(eval1000.hotMainHits, []);
    assert.deepEqual(eval1000.dueMainHits, []);

    // Cutoff at #1011 (08.12.2026) -> target #1012 (11.12.2026: [1, 21, 22, 27, 43])
    const slice1011 = sliceDrawsUpToCutoff(realDraws, '08.12.2026');
    const eval1011 = evaluateMatrixAgainstTarget(
      slice1011.scopedDraws,
      slice1011.nextTargetDraw!
    );
    assert.equal(eval1011.top10HotNumbers.length, 10);
    assert.equal(eval1011.top10DueNumbers.length, 10);
    assert.equal(eval1011.top3HotDigits.length, 3);
    assert.equal(eval1011.top3DueDigits.length, 3);
    // 21 is in Top 10 Hot up to 08.12.2026 and hits in 11.12.2026
    assert.equal(eval1011.hotMainHits.includes(21), true);
  });

  it('enforces unpadded Line 3 transitions in Generator solver domain pruning and backtracking', () => {
    const cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 4,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [1, null, null, null, null],
        line3: [3, null, null, null],
      },
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        bila2: { op: '<=', val: '9' },
      },
    };
    const res = generateCombinationsV2(cfg, []);
    assert.equal(res.impossible, false);
    assert.equal(res.combos.length, 4);
    for (const combo of res.combos) {
      assert.equal(combo.mainNumbers[0], 1);
      // With bila1=1, bila2<=9 and L3[0]=3, only bila2=4 satisfies |1 - 4| = 3
      assert.equal(combo.mainNumbers[1], 4);
      assert.equal(getDrawMetrics(combo).line3[0], 3);
    }

    // Confirm 1 -> 2 with L3[0] = 1 (old padded behavior for 1->2 would give |1-0|=1, real is |1-2|=1; test 1 -> 4 with L3[0] = 1 is now impossible!)
    const impossibleOldL3Cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 1,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [1, 4, null, null, null],
        line3: [1, null, null, null],
      },
    };
    assert.equal(generateCombinationsV2(impossibleOldL3Cfg, []).impossible, true);
  });
});

describe('Local Advisor & Strategy Optimizer', () => {
  it('computes scoped history summary and 4 solvable strategies strictly within cutoff', () => {
    const realDraws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(realDraws, '08.12.2026');
    const summary = analyzeScopedHistory(dec08Slice.scopedDraws);

    assert.equal(summary.totalDraws, dec08Slice.scopedDraws.length);
    assert.equal(summary.top10Hot.length, 10);
    assert.equal(summary.top10Due.length, 10);
    assert.equal(summary.top4EuroHot.length, 4);
    assert.equal(summary.top3DigitsHot.length, 3);
    assert.ok(summary.pctCulori34 > 50);

    const strategies = buildAdvisorStrategies(dec08Slice.scopedDraws, 4);
    assert.equal(strategies.length, 4);
    for (const strat of strategies) {
      assert.equal(strat.config.count, 4);
      const res = generateCombinationsV2(strat.config, dec08Slice.scopedDraws);
      assert.equal(res.impossible, false, `Strategy ${strat.id} must be solvable`);
      assert.equal(res.combos.length, 4);
      for (const combo of res.combos) {
        assert.equal(
          matchesGenerator2Draw(
            combo,
            strat.config,
            new Set(dec08Slice.scopedDraws[0].mainNumbers)
          ),
          true
        );
      }
    }

    const { bt, winRate } = evaluateQuickBacktestSummary(
      strategies[0].config,
      dec08Slice.scopedDraws,
      15
    );
    assert.equal(bt.drawsTested, 15);
    assert.ok(Number(winRate) >= 0);
  });

  it('diagnoses impossible, completely free, and missing-diversity configurations', () => {
    const realDraws = loadRealDraws();
    const sampleDraws = realDraws.slice(0, 60);

    const impossibleDiag = diagnoseGeneratorConfig(
      DEFAULT_GENERATOR2_CONFIG,
      sampleDraws,
      true
    );
    assert.equal(impossibleDiag.status, 'impossible');
    assert.ok(impossibleDiag.suggestedConfig);

    const freeDiag = diagnoseGeneratorConfig(
      DEFAULT_GENERATOR2_CONFIG,
      sampleDraws,
      false
    );
    assert.equal(freeDiag.status, 'warning');
    assert.ok(freeDiag.suggestedConfig);

    const noDiversityDiag = diagnoseGeneratorConfig(
      {
        ...DEFAULT_GENERATOR2_CONFIG,
        diverseSpread: false,
        headerFilters: { ...DEFAULT_HEADER_QUICK_FILTERS, piEvenCounts: [2, 3] },
      },
      sampleDraws,
      false
    );
    assert.equal(noDiversityDiag.status, 'ok');
    assert.equal(noDiversityDiag.suggestedConfig?.diverseSpread, true);
  });

  it('parses Romanian Generator commands and answers methodology/honesty questions offline', () => {
    const realDraws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(realDraws, '08.12.2026');

    const cmdReply = answerAdvisorPrompt(
      'Fă-mi 8 variante cu culori 4/4 și fără ultima extragere',
      {
        activeTab: 'generator',
        scopedDraws: dec08Slice.scopedDraws,
        currentConfig: DEFAULT_GENERATOR2_CONFIG,
        isImpossible: false,
        cutoffDraw: dec08Slice.cutoffDraw,
        nextTargetDraw: dec08Slice.nextTargetDraw,
      }
    );
    assert.ok(cmdReply.recommendedConfig);
    assert.equal(cmdReply.recommendedConfig?.count, 8);
    assert.deepEqual(cmdReply.recommendedConfig?.headerFilters.culoriCounts, [4]);
    assert.equal(cmdReply.recommendedConfig?.excludeLatest, true);
    const cmdGen = generateCombinationsV2(
      cmdReply.recommendedConfig!,
      dec08Slice.scopedDraws
    );
    assert.equal(cmdGen.impossible, false);
    assert.equal(cmdGen.combos.length, 8);

    const l3Reply = answerAdvisorPrompt('Explică regula L3 fără 0 în față', {
      activeTab: 'despre',
      scopedDraws: dec08Slice.scopedDraws,
      currentConfig: DEFAULT_GENERATOR2_CONFIG,
      isImpossible: false,
      cutoffDraw: dec08Slice.cutoffDraw,
      nextTargetDraw: dec08Slice.nextTargetDraw,
    });
    assert.match(l3Reply.text, /Linia 3/i);
    assert.match(l3Reply.text, /01–09/);

    const oddsReply = answerAdvisorPrompt('Cum pot avea șanse mai mari?', {
      activeTab: 'extrageri',
      scopedDraws: dec08Slice.scopedDraws,
      currentConfig: DEFAULT_GENERATOR2_CONFIG,
      isImpossible: false,
      cutoffDraw: dec08Slice.cutoffDraw,
      nextTargetDraw: dec08Slice.nextTargetDraw,
    });
    assert.match(oddsReply.text, /aleatorii independente/i);
    assert.ok(oddsReply.recommendedConfig);

    const stopReply = answerAdvisorPrompt('Cum se oprește generatorul la 5+2 sau 4+2?', {
      activeTab: 'generator',
      scopedDraws: dec08Slice.scopedDraws,
      currentConfig: DEFAULT_GENERATOR2_CONFIG,
      isImpossible: false,
      cutoffDraw: dec08Slice.cutoffDraw,
      nextTargetDraw: dec08Slice.nextTargetDraw,
    });
    assert.match(stopReply.text, /Auto-stop pe țintă/i);
  });

  it('checks simulation target compatibility (detecting blocked 5/5 vs reachable 4+2) and precomputes fast hunt batches', () => {
    const realDraws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(realDraws, '08.12.2026');
    const target = dec08Slice.nextTargetDraw!; // 11.12.2026: [1, 21, 22, 27, 43] + [1, 2]

    // With Balanced + ExcludeLatest, 11.12.2026 shares #1 with 08.12.2026 and has 1P·4I, Culori 2/4
    // -> 5+2/5+1/5+0 are blocked, while 4+2 remains reachable!
    const balancedCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      excludeLatest: true,
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        piEvenCounts: [2, 3],
        halvesLowCounts: [2, 3],
        culoriCounts: [3, 4],
      },
    };
    const report = checkSimulationTargetCompatibility(
      balancedCfg,
      dec08Slice.scopedDraws,
      target,
      DEFAULT_SIMULATION_STOP_TARGETS
    );
    assert.equal(report.solverImpossible, false);
    assert.equal(report.canHit5Main, false);
    assert.equal(report.canHit4Main, true);
    assert.deepEqual(report.blockedTargets, ['5+2', '5+1', '5+0']);
    assert.deepEqual(report.reachableTargets, ['4+2']);
    assert.ok(report.reasons.length > 0);

    // With open rules, all default targets are reachable
    const openReport = checkSimulationTargetCompatibility(
      DEFAULT_GENERATOR2_CONFIG,
      dec08Slice.scopedDraws,
      target,
      DEFAULT_SIMULATION_STOP_TARGETS
    );
    assert.equal(openReport.canHit5Main, true);
    assert.deepEqual(openReport.reachableTargets, DEFAULT_SIMULATION_STOP_TARGETS);

    assert.equal(matchesSimulationStopTargets(5, 2, DEFAULT_SIMULATION_STOP_TARGETS), true);
    assert.equal(matchesSimulationStopTargets(5, 0, DEFAULT_SIMULATION_STOP_TARGETS), true);
    assert.equal(matchesSimulationStopTargets(4, 2, DEFAULT_SIMULATION_STOP_TARGETS), true);
    assert.equal(matchesSimulationStopTargets(4, 1, DEFAULT_SIMULATION_STOP_TARGETS), false);

    // Precomputed hunt context produces valid rule-compliant batches
    const ctx = prepareSimulationHuntContext(balancedCfg, dec08Slice.scopedDraws);
    const batch = generateCombinationsV2(ctx.norm, [], undefined, {
      precomputedHistoricalKeys: ctx.historicalKeys,
      latestMainNumbers: ctx.latestMainNumbers,
      precomputedValidEuroPairs: ctx.validEuroPairs,
      precomputedSpec: ctx.spec,
      sampleLimit: 120,
    });
    assert.equal(batch.impossible, false);
    assert.equal(batch.combos.length, 5);
  });

  it('generates realistic short Fix codes strictly from scopedDraws with positive historical match and solvability', () => {
    const draws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(draws, '08.12.2026');

    const fixCodes = buildShortFixCodes(dec08Slice.scopedDraws, 4);
    assert.ok(fixCodes.length >= 3);

    for (const fc of fixCodes) {
      assert.equal(fc.config.count, 4);
      assert.ok(fc.historicalMatches > 0, `${fc.id} should match > 0 historical draws`);
      assert.equal(hasActivePositionalFilters(fc.config.posFilters), true);
      const gen = generateCombinationsV2(fc.config, dec08Slice.scopedDraws);
      assert.equal(gen.impossible, false, `${fc.id} should be solvable`);
      assert.equal(gen.combos.length, 4);
    }

    const reply = answerAdvisorPrompt('Generează un cod Fix scurt din istoric', {
      activeTab: 'generator',
      scopedDraws: dec08Slice.scopedDraws,
      currentConfig: DEFAULT_GENERATOR2_CONFIG,
      isImpossible: false,
      cutoffDraw: dec08Slice.cutoffDraw,
      nextTargetDraw: dec08Slice.nextTargetDraw,
    });
    assert.ok(reply.recommendedConfig);
    assert.equal(
      hasActivePositionalFilters(reply.recommendedConfig.posFilters),
      true
    );
    assert.ok(reply.text.includes('%'));

    // Verifies 3-tier spread (lejer, mediu, sniper), rotation batchIndex, and user anchor B1=1
    const riskLevels = new Set(fixCodes.map((fc) => fc.riskLevel));
    assert.equal(riskLevels.has('lejer'), true);
    assert.equal(riskLevels.has('mediu'), true);
    assert.equal(riskLevels.has('sniper'), true);

    const batch2 = buildShortFixCodes(dec08Slice.scopedDraws, 4, { batchIndex: 1 });
    assert.ok(batch2.length >= 3);
    assert.notDeepEqual(
      batch2.map((b) => b.codeSignature),
      fixCodes.map((a) => a.codeSignature)
    );

    const anchored = buildShortFixCodes(dec08Slice.scopedDraws, 4, {
      anchorMainB1: 1,
    });
    assert.ok(anchored.length >= 3);
    for (const fc of anchored) {
      assert.equal(fc.config.posFilters.main[0], 1);
      assert.ok(fc.historicalMatches > 0);
    }

    const anchoredPromptReply = answerAdvisorPrompt('Cod fix cu B1=1 lejer', {
      activeTab: 'generator',
      scopedDraws: dec08Slice.scopedDraws,
      currentConfig: DEFAULT_GENERATOR2_CONFIG,
      isImpossible: false,
      cutoffDraw: dec08Slice.cutoffDraw,
      nextTargetDraw: dec08Slice.nextTargetDraw,
    });
    assert.ok(anchoredPromptReply.recommendedConfig);
    assert.equal(anchoredPromptReply.recommendedConfig.posFilters.main[0], 1);

    const cmpNone = compareUserFixWithGenerated(
      DEFAULT_GENERATOR2_CONFIG,
      dec08Slice.scopedDraws
    );
    assert.equal(cmpNone.hasUserFix, false);

    const cmpDead = compareUserFixWithGenerated(
      {
        ...DEFAULT_GENERATOR2_CONFIG,
        posFilters: {
          ...DEFAULT_POSITIONAL_FILTERS,
          main: [46, 47, 48, 49, 50],
        },
      },
      dec08Slice.scopedDraws
    );
    assert.equal(cmpDead.hasUserFix, true);
    assert.equal(cmpDead.verdict, 'dead');
    assert.ok(cmpDead.relaxedSuggestion);
    assert.ok(cmpDead.relaxedSuggestion.matches > 0);
  });

  it('supports Hybrid B5>= Fix codes and relaxes a 0%-match user basket while preserving core anchors', () => {
    const draws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(draws, '08.12.2026');

    // Hybrid card generated with Bila 5 >= 40
    const codes = buildShortFixCodes(dec08Slice.scopedDraws, 5, { minB5: 40 });
    const hybrid = codes.find((c) => c.riskLevel === 'hibrid');
    assert.ok(hybrid, 'Expected a hibrid Fix card');
    assert.equal(hybrid.config.advancedRules.bila5.val, '40');
    assert.ok(hybrid.historicalMatches >= 4);
    const hybridGen = generateCombinationsV2(hybrid.config, dec08Slice.scopedDraws);
    assert.equal(hybridGen.impossible, false);
    assert.equal(hybridGen.combos.length, 5);

    // Exact user 0/1011 basket: B1=1, L2 Euro=1, L3: 1·1·0·3, Bila 5 >= 40
    const userZeroBasket: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 5,
      diverseSpread: true,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [1, null, null, null, null],
        line3: [1, 1, 0, 3],
        euroLine2: [1],
      },
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        bila5: { op: '>=', val: '40' },
      },
    };
    const relaxed = relaxZeroPercentFixConfig(userZeroBasket, dec08Slice.scopedDraws);
    assert.ok(relaxed, 'Expected relaxation for 0/1011 basket');
    assert.ok(relaxed.matches >= 3);
    assert.equal(relaxed.config.advancedRules.bila5.val, '40');
    assert.equal(relaxed.config.posFilters.main[0], 1);
    assert.equal(relaxed.config.posFilters.euroLine2[0], 1);
    const relaxedGen = generateCombinationsV2(relaxed.config, dec08Slice.scopedDraws);
    assert.equal(relaxedGen.impossible, false);

    // Prompt command for relaxing current basket
    const relaxReply = answerAdvisorPrompt('Relaxează coșul meu activ din 0%', {
      activeTab: 'generator',
      scopedDraws: dec08Slice.scopedDraws,
      currentConfig: userZeroBasket,
      isImpossible: false,
      cutoffDraw: dec08Slice.cutoffDraw,
      nextTargetDraw: dec08Slice.nextTargetDraw,
    });
    assert.ok(relaxReply.recommendedConfig);
    assert.equal(relaxReply.recommendedConfig.posFilters.main[0], 1);
    assert.equal(relaxReply.recommendedConfig.advancedRules.bila5.val, '40');
  });
});

describe('enumerateAllCombinationsV2 exhaustive enumeration', () => {
  it('enumerates all unique combinations completely for a narrow filter and prevents historical duplicates', () => {
    const draws = loadRealDraws();
    const narrowCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      generateMode: 'all',
      maxAllVariants: 1000,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        line1: [1, 1, 0, 5, 1],
        euro: [1, 2],
      },
    };
    const res = enumerateAllCombinationsV2(narrowCfg, draws);
    assert.equal(res.impossible, false);
    assert.equal(res.isComplete, true);
    assert.equal(res.mainsTruncated, false);
    assert.equal(res.euroPairsCount, 1);
    assert.ok(res.uniqueMainCount > 5);
    assert.equal(res.combos.length, res.uniqueMainCount);

    const histMainKeys = new Set(
      draws.map((d) => [...d.mainNumbers].sort((a, b) => a - b).join(','))
    );
    const seenKeys = new Set<string>();
    for (const combo of res.combos) {
      const mainKey = combo.mainNumbers.join(',');
      assert.equal(histMainKeys.has(mainKey), false);
      const fullKey = `${mainKey}+${combo.euroNumbers.join(',')}`;
      assert.equal(seenKeys.has(fullKey), false);
      seenKeys.add(fullKey);
      assert.equal(matchesGenerator2Draw(combo, narrowCfg, new Set()), true);
    }
  });

  it('interleaves Euro pairs so every unique 5/50 main set appears first and computes total estimate', () => {
    const draws = loadRealDraws();
    const dec08Slice = sliceDrawsUpToCutoff(draws, '08.12.2026');
    const narrowOpenEuroCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      generateMode: 'all',
      maxAllVariants: 1000,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [1, null, null, null, null],
        line1: [1, 1, 0, 5, 1],
      },
    };
    const res = enumerateAllCombinationsV2(narrowOpenEuroCfg, dec08Slice.scopedDraws);
    assert.equal(res.impossible, false);
    assert.equal(res.euroPairsCount, 66);
    assert.ok(res.uniqueMainCount >= 2);
    assert.equal(res.totalPossibleEstimate, res.uniqueMainCount * 66);

    const firstPassMains = new Set(
      res.combos
        .slice(0, res.uniqueMainCount)
        .map((c) => c.mainNumbers.join(','))
    );
    assert.equal(firstPassMains.size, res.uniqueMainCount);
  });

  it('detects wide filter truncation at maxVariants cap and impossible filters cleanly', () => {
    const draws = loadRealDraws();
    const wideCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      generateMode: 'all',
      maxAllVariants: 150,
      headerFilters: {
        ...DEFAULT_HEADER_QUICK_FILTERS,
        culoriCounts: [3, 4],
      },
    };
    const wideRes = enumerateAllCombinationsV2(wideCfg, draws, { maxVariants: 150 });
    assert.equal(wideRes.impossible, false);
    assert.equal(wideRes.isComplete, false);
    assert.equal(wideRes.mainsTruncated, true);
    assert.equal(wideRes.combos.length, 150);

    const impossibleCfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      generateMode: 'all',
      maxAllVariants: 1000,
      posFilters: {
        ...DEFAULT_POSITIONAL_FILTERS,
        main: [50, 1, null, null, null],
      },
    };
    const impRes = enumerateAllCombinationsV2(impossibleCfg, draws);
    assert.equal(impRes.impossible, true);
    assert.equal(impRes.combos.length, 0);
  });
});

describe('Live Draw Verification helpers', () => {
  it('parses separated, unseparated, and partial live draw strings cleanly', () => {
    assert.deepEqual(parseLiveDrawInput('43 1 27 21 22 + 2 1'), {
      main: [1, 21, 22, 27, 43],
      euro: [1, 2],
    });
    assert.deepEqual(parseLiveDrawInput('5, 12, 18, 30, 44 / 9, 3'), {
      main: [5, 12, 18, 30, 44],
      euro: [3, 9],
    });
    assert.deepEqual(parseLiveDrawInput('1 21 22 27 43 2 1'), {
      main: [1, 21, 22, 27, 43],
      euro: [1, 2],
    });
    assert.deepEqual(parseLiveDrawInput('10 25 99 0 25'), {
      main: [10, 25],
      euro: [],
    });
  });

  it('evaluates partial and complete live draws across a batch and builds tier breakdown', () => {
    const combos: Draw[] = [
      { year: 2026, date: 'Varianta #1', mainNumbers: [1, 10, 11, 16, 21], euroNumbers: [1, 3] },
      { year: 2026, date: 'Varianta #2', mainNumbers: [1, 21, 22, 27, 43], euroNumbers: [1, 2] },
      { year: 2026, date: 'Varianta #3', mainNumbers: [1, 21, 22, 33, 44], euroNumbers: [1, 8] },
      { year: 2026, date: 'Varianta #4', mainNumbers: [4, 5, 6, 7, 8], euroNumbers: [11, 12] },
    ];

    const partial = evaluateLiveSelectionAgainstCombos(combos, [1, 21, 22], [1]);
    assert.equal(partial.isCompleteDraw, false);
    assert.equal(partial.bestIndex, 1);
    assert.equal(partial.bestPattern, '3+1');
    assert.equal(partial.bestCount, 2);

    const complete = evaluateLiveSelectionAgainstCombos(
      combos,
      [1, 21, 22, 27, 43],
      [1, 2]
    );
    assert.equal(complete.isCompleteDraw, true);
    assert.equal(complete.bestIndex, 1);
    assert.equal(complete.bestPattern, '5+2');
    assert.equal(complete.bestTier, 1);
    assert.equal(complete.winningCount, 3);
    assert.deepEqual(complete.tierBreakdown, [
      { tier: 1, pattern: '5 + 2', count: 1 },
      { tier: 9, pattern: '3 + 1', count: 1 },
      { tier: 12, pattern: '2 + 1', count: 1 },
    ]);
  });
});

describe('Distance, ruler margin, and Euro L3 filters (47 total)', () => {
  const sample: Draw = {
    year: 2012,
    date: '03.08.2012',
    mainNumbers: [12, 15, 18, 24, 25], // left=11, right=25, bal=14, L2=[3,3,6,1], min=1, max=6, consec=1
    euroNumbers: [4, 12], // L2=8, L3=|4-1|=3
  };
  const centered: Draw = {
    year: 2026,
    date: '01.01.2026',
    mainNumbers: [6, 15, 25, 35, 45], // left=5, right=5, bal=0, L2=[9,10,10,10], min=9, max=10, consec=0
    euroNumbers: [3, 9], // L2=6, L3=|3-9|=6
  };

  it('matches l2Min, l2Max, consecutivePairs, leftGap, rightGap, marginBalance, and euroL3 accurately', () => {
    assert.equal(
      matchesAdvancedRules(sample, {
        ...DEFAULT_ADVANCED_RULES,
        l2Min: { op: '=', val: '1' },
        l2Max: { op: '=', val: '6' },
        consecutivePairs: { op: '=', val: '1' },
        leftGap: { op: '=', val: '11' },
        rightGap: { op: '=', val: '25' },
        marginBalance: { op: '=', val: '14' },
        euroL3: { op: '=', val: '3' },
      }),
      true
    );
    assert.equal(
      matchesAdvancedRules(centered, {
        ...DEFAULT_ADVANCED_RULES,
        consecutivePairs: { op: '=', val: '0' },
        marginBalance: { op: '<=', val: '5' },
        l2Min: { op: '>=', val: '5' },
        l2Max: { op: '<=', val: '12' },
        euroL3: { op: '=', val: '6' },
      }),
      true
    );
    assert.equal(
      matchesAdvancedRules(sample, {
        ...DEFAULT_ADVANCED_RULES,
        consecutivePairs: { op: '=', val: '0' },
      }),
      false
    );
  });

  it('enforces the new distance, margin, and Euro L3 filters inside the CSP generator solver', () => {
    const cfg: Generator2Config = {
      ...DEFAULT_GENERATOR2_CONFIG,
      count: 5,
      advancedRules: {
        ...DEFAULT_ADVANCED_RULES,
        l2Min: { op: '>=', val: '3' },
        l2Max: { op: '<=', val: '15' },
        consecutivePairs: { op: '=', val: '0' },
        leftGap: { op: '>=', val: '3' },
        rightGap: { op: '>=', val: '3' },
        marginBalance: { op: '<=', val: '6' },
        euroL3: { op: '=', val: '3' },
      },
    };
    const res = generateCombinationsV2(cfg, [sample, centered]);
    assert.equal(res.impossible, false);
    assert.equal(res.combos.length, 5);
    for (const combo of res.combos) {
      assert.equal(matchesAdvancedRules(combo, cfg.advancedRules), true);
    }
  });
});


