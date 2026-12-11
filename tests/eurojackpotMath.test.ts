import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdvancedFilterRules,
  Draw,
  Generator2Config,
  GeneratorConfig,
} from '../src/types/eurojackpot.ts';
import {
  DEFAULT_GENERATOR2_CONFIG,
  generateCombinationsV2,
  getGenerator2ActiveChips,
  matchesGenerator2Draw,
  runHistoricalBacktestV2,
  summarizeGenerator2Config,
} from '../src/utils/generator2Solver.ts';
import {
  analyzeNumber,
  applyGeneratorFilterRules,
  areAdvancedRulesEqual,
  areGeneratorConfigsEqual,
  areGeneratorFilterRulesEqual,
  areNumberListsEqual,
  buildConfigFromDraw,
  buildOptimalConfigFromHistory,
  clearGeneratorFilterRules,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_GENERATOR_CONFIG,
  DEFAULT_HEADER_QUICK_FILTERS,
  DEMO_DRAW,
  EUROJACKPOT_PRIZE_TIERS,
  evaluateEurojackpotTier,
  formatEuroSearchMatchModeLabel,
  formatPresetDefaultName,
  formatSearchMatchModeLabel,
  generateCombinations,
  getDrawMetrics,
  getEffectiveGeneratorDigitRules,
  getGeneratorActiveRuleChips,
  getGeneratorDigitBounds,
  getSingularDigitCounts,
  hasActiveHeaderQuickFilters,
  matchesAdvancedRules,
  matchesEuroLine1Diffs,
  matchesEuroLine2Diffs,
  matchesEuroSearchNumbers,
  matchesGeneratorFilters,
  matchesHeaderQuickFilters,
  matchesMainLine1Diffs,
  matchesMainLine2Diffs,
  matchesMainLine3Diffs,
  matchesMainLine4Digits,
  matchesSearchNumbers,
  normalizeAdvancedRules,
  normalizeEuroSearchMatchMode,
  normalizeGeneratorConfig,
  normalizeHeaderQuickFilters,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  runHistoricalBacktest,
  setGeneratorDigitRule,
  summarizeAdvancedRules,
  summarizeGeneratorConfig,
  summarizeGeneratorFilterRules,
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

describe('Combinatorial Generator Rules & Backtracking Solver', () => {
  it('enforces 2P3I, balanced halves, 4/4 colors, and Euro 1P1I', () => {
    const cfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 10,
      piRule: '2p3i',
      halfRule: 'balanced',
      colorsRule: '4',
      euroRule: '1p1i',
      minPP: 1,
      minPI: 1,
      minIP: 1,
      minII: 1,
    };

    const { combos, relaxedCount } = generateCombinations(cfg, [DEMO_DRAW]);
    assert.equal(combos.length, 10);
    assert.equal(relaxedCount, 0);

    for (const combo of combos) {
      assert.equal(combo.mainNumbers.length, 5);
      assert.equal(new Set(combo.mainNumbers).size, 5);
      assert.equal(matchesGeneratorFilters(combo.mainNumbers, cfg), true);

      const m = getDrawMetrics(combo);
      assert.equal(m.p, 2);
      assert.equal(m.culori, 4);
      assert.ok(m.lowCount === 2 || m.lowCount === 3);

      const euroEvens = combo.euroNumbers.filter((n) => n % 2 === 0).length;
      assert.equal(euroEvens, 1);
    }
  });

  it('solves tight Line 1-3 bounds via backtracking without relaxing', () => {
    const tightCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 5,
      piRule: 'balanced',
      halfRule: 'balanced',
      colorsRule: '3',
      l1Min: 1,
      l1Max: 5,
      l2Min: 3,
      l2Max: 12,
      l3Min: 0,
      l3Max: 4,
    };

    const { combos, relaxedCount } = generateCombinations(tightCfg, [DEMO_DRAW]);
    assert.equal(combos.length, 5);
    assert.equal(relaxedCount, 0);
    for (const combo of combos) {
      assert.equal(matchesGeneratorFilters(combo.mainNumbers, tightCfg), true);
    }
  });

  it('handles fixed numbers (1-4), reduced wheel (5+), excludeLatest, and locked variants', () => {
    // Fixed numbers mode
    const fixedCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 4,
      piRule: 'any',
      halfRule: 'any',
      colorsRule: 'any',
      l2Min: 1,
      l2Max: 49,
      poolText: '8, 17, 23',
      excludeLatest: true,
    };
    const fixedRes = generateCombinations(fixedCfg, [DEMO_DRAW]);
    assert.equal(fixedRes.fixedCount, 3);
    assert.equal(fixedRes.poolCount, 0);
    for (const c of fixedRes.combos) {
      for (const f of [8, 17, 23]) {
        assert.equal(c.mainNumbers.includes(f), true);
      }
      // Latest DEMO_DRAW numbers [2, 25, 27, 37, 50] must be excluded
      for (const latestNum of DEMO_DRAW.mainNumbers) {
        assert.equal(c.mainNumbers.includes(latestNum), false);
      }
    }

    // Reduced wheel mode (7 numbers)
    const wheelPool = [3, 9, 14, 22, 28, 35, 44];
    const wheelCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 3,
      piRule: 'any',
      halfRule: 'any',
      colorsRule: 'any',
      l2Min: 1,
      l2Max: 49,
      poolText: wheelPool.join(', '),
    };
    const wheelRes = generateCombinations(wheelCfg, []);
    assert.equal(wheelRes.poolCount, 7);
    assert.equal(wheelRes.fixedCount, 0);
    for (const c of wheelRes.combos) {
      for (const n of c.mainNumbers) {
        assert.equal(wheelPool.includes(n), true);
      }
    }

    // Locked combo preservation & duplicate avoidance
    const lockedCombo: Draw = {
      year: 2026,
      date: 'Varianta #1',
      mainNumbers: [3, 9, 14, 22, 28],
      euroNumbers: [1, 4],
    };
    const lockedRes = generateCombinations(wheelCfg, [], { 0: lockedCombo });
    assert.deepEqual(lockedRes.combos[0].mainNumbers, lockedCombo.mainNumbers);
    assert.notDeepEqual(lockedRes.combos[1].mainNumbers, lockedCombo.mainNumbers);
  });

  it('never generates an exact historical duplicate when matching rules allow fresh combos', () => {
    const realDraws = loadRealDraws();
    const historicalKeys = new Set(realDraws.map((d) => d.mainNumbers.join(',')));
    const { combos } = generateCombinations(
      { ...DEFAULT_GENERATOR_CONFIG, count: 10 },
      realDraws
    );
    for (const c of combos) {
      assert.equal(historicalKeys.has(c.mainNumbers.join(',')), false);
    }
  });

  it('reports relaxedCount cleanly when constraints are mathematically impossible', () => {
    const impossibleCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 2,
      minPP: 3,
      minPI: 3, // 3 + 3 > 5 main balls
    };
    const { combos, relaxedCount } = generateCombinations(impossibleCfg, []);
    assert.equal(combos.length, 2);
    assert.equal(relaxedCount, 2);
  });

  it('builds valid configs from history and reference draws, and parses pool text safely', () => {
    const realDraws = loadRealDraws();
    const opt = buildOptimalConfigFromHistory(realDraws, DEFAULT_GENERATOR_CONFIG);
    assert.ok(opt.l1Min <= opt.l1Max);
    assert.ok(opt.l2Min <= opt.l2Max);
    assert.ok(opt.l3Min <= opt.l3Max);

    const cloned = buildConfigFromDraw(DEMO_DRAW, DEFAULT_GENERATOR_CONFIG);
    assert.equal(matchesGeneratorFilters(DEMO_DRAW.mainNumbers, cloned), true);

    assert.deepEqual(parsePoolNumbers('50, 0, 51, 7; 7 12'), [7, 12, 50]);
  });

  it('enforces Line 4 singular digit bounds, required digits, and excluded digits', () => {
    const digitCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 5,
      minDistinctDigits: 5,
      maxDistinctDigits: 6,
      requiredDigits: [7, 9],
      excludedDigits: [0, 4],
    };

    const { combos, relaxedCount } = generateCombinations(digitCfg, [DEMO_DRAW]);
    assert.equal(combos.length, 5);
    assert.equal(relaxedCount, 0);

    for (const c of combos) {
      assert.equal(matchesGeneratorFilters(c.mainNumbers, digitCfg), true);
      const { digitCounts, distinctDigits } = getSingularDigitCounts(c.mainNumbers);
      assert.ok(distinctDigits >= 5 && distinctDigits <= 6);
      assert.equal(digitCounts[0], 0);
      assert.equal(digitCounts[4], 0);
      assert.ok(digitCounts[7] >= 1);
      assert.ok(digitCounts[9] >= 1);
    }
  });
});

describe('Eurojackpot Prize Tiers & Walk-Forward Backtest', () => {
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

  it('runs a consistent walk-forward backtest on real historical draws', () => {
    const realDraws = loadRealDraws();
    const cfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      piRule: 'balanced',
      halfRule: 'balanced',
      colorsRule: '3or4',
      euroRule: '1p1i',
    };

    const res = runHistoricalBacktest(cfg, realDraws, {
      windowSize: 60,
      ticketsPerDraw: 5,
    });

    assert.equal(res.drawsTested, 60);
    assert.equal(res.ticketsPerDraw, 5);
    assert.equal(res.totalTickets, 300);
    assert.equal(res.tierCounts.length, 12);
    assert.equal(res.relaxedTickets, 0);

    const sumTiers = res.tierCounts.reduce((acc, t) => acc + t.count, 0);
    assert.equal(sumTiers, res.winningTickets);
    assert.ok(res.drawsWithAnyPrize <= res.drawsTested);
    assert.ok(res.drawsWithAnyPrize <= res.winningTickets);
    assert.ok(res.filterMatchDraws >= 0 && res.filterMatchDraws <= res.drawsTested);

    if (res.bestHit) {
      assert.ok(res.topHits.length >= 1);
      assert.equal(res.bestHit.tier, res.topHits[0].tier);
    }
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

describe('Saved Generator Preset Helpers', () => {
  it('formats default [Data si Ora] label, normalizes partial configs, and compares equality accurately', () => {
    const sampleDate = new Date(2026, 11, 7, 6, 9); // 07.12.2026 06:09
    assert.equal(formatPresetDefaultName(sampleDate), '07.12.2026 06:09');

    const normalized = normalizeGeneratorConfig({
      count: 10,
      colorsRule: '4',
      requiredDigits: [9, 2, 9, 15],
      excludedDigits: [0, -1],
      poolText: '12, 5, 23',
    });
    assert.equal(normalized.count, 10);
    assert.equal(normalized.colorsRule, '4');
    assert.deepEqual(normalized.requiredDigits, [2, 9]);
    assert.deepEqual(normalized.excludedDigits, [0]);

    const equivalent = normalizeGeneratorConfig({
      count: 10,
      colorsRule: '4',
      requiredDigits: [2, 9],
      excludedDigits: [0],
      poolText: '5 12 23',
    });
    assert.equal(areGeneratorConfigsEqual(normalized, equivalent), true);

    const summary = summarizeGeneratorConfig(normalized);
    assert.ok(summary.includes('10 var.'));
    assert.ok(summary.includes('Culori 4/4'));
    assert.ok(summary.includes('Fixe: 5,12,23'));
    assert.ok(summary.includes('Cifre +2/−1'));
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

    const defaultChips = getGeneratorActiveRuleChips(DEFAULT_GENERATOR_CONFIG);
    assert.equal(defaultChips.length, 0);

    const activeCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      piRule: 'balanced',
      halfRule: 'balanced',
      colorsRule: '3or4',
      poolText: '7, 14',
      excludeLatest: true,
      requiredDigits: [3],
    };
    assert.deepEqual(
      getGeneratorActiveRuleChips(activeCfg).map((c) => c.key),
      ['piRule', 'halfRule', 'colorsRule', 'requiredDigits', 'excludeLatest']
    );
    const clearedCfg = clearGeneratorFilterRules(activeCfg);
    assert.equal(getGeneratorActiveRuleChips(clearedCfg).length, 0);
    assert.equal(clearedCfg.poolText, '7, 14');

    const targetWithPool: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 10,
      poolText: '8, 17, 23',
    };
    const appliedOnlyFilters = applyGeneratorFilterRules(targetWithPool, activeCfg);
    assert.equal(appliedOnlyFilters.count, 10);
    assert.equal(appliedOnlyFilters.poolText, '8, 17, 23');
    assert.equal(areGeneratorFilterRulesEqual(appliedOnlyFilters, activeCfg), true);
    assert.ok(summarizeGeneratorFilterRules(activeCfg).includes('P/I: 2P·3I / 3P·2I'));
    assert.equal(summarizeGeneratorFilterRules(DEFAULT_GENERATOR_CONFIG), 'Fără filtre active');
  });

  it('evaluates and solves per-digit repetition bounds (digit0..digit9 and generator digitRules)', () => {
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

    let cfg = setGeneratorDigitRule(DEFAULT_GENERATOR_CONFIG, 2, { op: '=', count: 4 });
    cfg = setGeneratorDigitRule(cfg, 5, { op: '=', count: 0 });
    cfg = { ...cfg, count: 3 };

    const eff = getEffectiveGeneratorDigitRules(cfg);
    assert.deepEqual(eff[2], { op: '=', count: 4 });
    assert.deepEqual(eff[5], { op: '=', count: 0 });

    const bounds = getGeneratorDigitBounds(cfg);
    assert.equal(bounds.minOcc[2], 4);
    assert.equal(bounds.maxOcc[2], 4);
    assert.equal(bounds.minOcc[5], 0);
    assert.equal(bounds.maxOcc[5], 0);

    const chips = getGeneratorActiveRuleChips(cfg);
    assert.ok(chips.some((c) => c.key === 'digit_2' && c.label === 'Cifra 2 = 4'));
    assert.ok(chips.some((c) => c.key === 'digit_5' && c.label === 'Cifra 5 = 0'));

    const { combos, relaxedCount } = generateCombinations(cfg, [DEMO_DRAW]);
    assert.equal(combos.length, 3);
    assert.equal(relaxedCount, 0);
    for (const c of combos) {
      assert.equal(matchesGeneratorFilters(c.mainNumbers, cfg), true);
      const { digitCounts } = getSingularDigitCounts(c.mainNumbers);
      assert.equal(digitCounts[2], 4);
      assert.equal(digitCounts[5], 0);
    }
  });

  it('parses, filters, and generates fixed (1) or base (2+) Euro 1-12 numbers', () => {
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

    // Fixed 1 Euro number + 1P·1I rule
    const fixedEuroCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 6,
      euroRule: '1p1i',
      euroPoolText: '7',
    };
    const fixedEuroRes = generateCombinations(fixedEuroCfg, []);
    assert.equal(fixedEuroRes.euroFixedCount, 1);
    assert.equal(fixedEuroRes.euroPoolCount, 0);
    for (const c of fixedEuroRes.combos) {
      assert.equal(c.euroNumbers.includes(7), true);
      assert.equal(c.euroNumbers.length, 2);
      assert.equal(new Set(c.euroNumbers).size, 2);
      assert.equal(c.euroNumbers.filter((n) => n % 2 === 0).length, 1);
    }

    // Base of 3 Euro numbers [2, 4, 7] + 1P·1I rule
    const baseEuroPool = [2, 4, 7];
    const baseEuroCfg: GeneratorConfig = {
      ...DEFAULT_GENERATOR_CONFIG,
      count: 6,
      euroRule: '1p1i',
      euroPoolText: '7, 2, 4',
    };
    const baseEuroRes = generateCombinations(baseEuroCfg, []);
    assert.equal(baseEuroRes.euroPoolCount, 3);
    assert.equal(baseEuroRes.euroFixedCount, 0);
    for (const c of baseEuroRes.combos) {
      assert.equal(c.euroNumbers.length, 2);
      assert.equal(new Set(c.euroNumbers).size, 2);
      for (const e of c.euroNumbers) {
        assert.equal(baseEuroPool.includes(e), true);
      }
      assert.equal(c.euroNumbers.filter((n) => n % 2 === 0).length, 1);
    }

    // Config equality & summary & saved number list comparison with Euro numbers
    const cfgA = normalizeGeneratorConfig({ euroPoolText: '11, 3' });
    const cfgB = normalizeGeneratorConfig({ euroPoolText: '3 11' });
    assert.equal(areGeneratorConfigsEqual(cfgA, cfgB), true);
    assert.ok(summarizeGeneratorConfig(cfgA).includes('Bază Euro 2'));
    assert.ok(
      summarizeGeneratorConfig(
        normalizeGeneratorConfig({ euroPoolText: '9' })
      ).includes('Euro fix: 9')
    );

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

  it('parses, matches, and compares Line 3 marginal transitions (|c2_i - c1_{i+1}|)', () => {
    // 08.12.2026 example: main [1, 4, 17, 24, 47] -> L3 [1, 3, 5, 0]
    const draw: Draw = {
      year: 2026,
      date: '08.12.2026',
      mainNumbers: [1, 4, 17, 24, 47],
      euroNumbers: [7, 8],
    };

    assert.equal(matchesMainLine3Diffs(draw, [0], 'all'), true);
    assert.equal(matchesMainLine3Diffs(draw, [9], 'all'), false);
    assert.equal(matchesMainLine3Diffs(draw, [0, 1, 3, 5], 'min4'), true);
    assert.equal(matchesMainLine3Diffs(draw, [0, 1, 3, 5], 'min5'), true);
    assert.equal(matchesMainLine3Diffs(draw, [0, 1, 3, 9], 'min3'), true);
    assert.equal(matchesMainLine3Diffs(draw, [0, 1, 3, 9], 'min4'), false);
    assert.equal(matchesMainLine3Diffs(draw, [2, 5, 9], 'any'), true);
    assert.equal(matchesMainLine3Diffs(draw, [2, 9], 'any'), false);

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

describe('Generator 2 Solver (Extrageri-based singular & combined rules)', () => {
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
});

