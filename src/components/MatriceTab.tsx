import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Clock,
  Sparkles,
  Filter,
  Target,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  RotateCcw,
} from 'lucide-react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
import {
  analyzeNumber,
  evaluateMatrixAgainstTarget,
  getDrawMetrics,
  getLine3Transition,
  getSingularDigitCounts,
  PARITY_META,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';
import { MatriceHalvesAndAbsSection } from './MatriceHalvesAndAbsSection';
import { MatricePatternDistributions } from './MatricePatternDistributions';

export interface MatrixGeneratorBundle {
  mainNumbers: number[];
  euroNumbers: number[];
  requiredDigits: number[];
  excludedDigits: number[];
}

interface MatriceTabProps {
  scopedDraws: Draw[];
  cutoffDraw?: Draw | null;
  nextTargetDraw?: Draw | null;
  totalDrawsCount?: number;
  revealTarget: boolean;
  onToggleRevealTarget: () => void;
  onFilterByNumber: (num: number) => void;
  onSendToGenerator: (nums: number[]) => void;
  onFilterByEuroNumber: (num: number) => void;
  onSendEurosToGenerator: (euros: number[]) => void;
  onFilterByDigit: (digit: number) => void;
  onSendDigitsToGenerator: (requiredDigits: number[], excludedDigits: number[]) => void;
  onFilterByAbsValue?: (va: number) => void;
  onSendAbsToGenerator?: (absValues: number[]) => void;
  onSendBundleToGenerator?: (bundle: MatrixGeneratorBundle) => void;
  markedNumbers?: number[];
  onMarkedNumbersChange?: (nums: number[]) => void;
}

const STORAGE_KEY_MATRICE = 'ej_matrice_state_v14';
const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];
const WINDOW_OPTIONS: Array<'all' | 100 | 50 | 25 | 10> = ['all', 100, 50, 25, 10];

type WindowOption = 'all' | 100 | 50 | 25 | 10;
type HighlightMode = 'default' | 'hot' | 'due';
type InteractionMode = 'filter' | 'select';
type SortMode = 'order' | 'freq' | 'due';

interface PersistedMatriceState {
  windowSize: WindowOption;
  interactionMode: InteractionMode;
  highlightMode: HighlightMode;
  mainSortMode: SortMode;
  selectedForGen: number[];
  digitHighlightMode: HighlightMode;
  digitSortMode: SortMode;
  digitModes: Record<number, 'required' | 'excluded'>;
  euroHighlightMode: HighlightMode;
  euroSortMode: SortMode;
  selectedEurosForGen: number[];
}

const DEFAULT_MATRICE_STATE: PersistedMatriceState = {
  windowSize: 'all',
  interactionMode: 'filter',
  highlightMode: 'default',
  mainSortMode: 'order',
  selectedForGen: [],
  digitHighlightMode: 'default',
  digitSortMode: 'order',
  digitModes: {},
  euroHighlightMode: 'default',
  euroSortMode: 'order',
  selectedEurosForGen: [],
};

const isHighlightMode = (v: unknown): v is HighlightMode =>
  v === 'default' || v === 'hot' || v === 'due';

const isSortMode = (v: unknown): v is SortMode =>
  v === 'order' || v === 'freq' || v === 'due';

const isWindowOption = (v: unknown): v is WindowOption =>
  v === 'all' || v === 100 || v === 50 || v === 25 || v === 10;

const sanitizeIntList = (v: unknown, min: number, max: number): number[] => {
  if (!Array.isArray(v)) return [];
  const set = new Set<number>();
  for (const item of v) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= min && item <= max) {
      set.add(item);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
};

const loadMatriceState = (): PersistedMatriceState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MATRICE);
    if (!raw) return DEFAULT_MATRICE_STATE;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_MATRICE_STATE;

    const digitModes: Record<number, 'required' | 'excluded'> = {};
    if (parsed.digitModes && typeof parsed.digitModes === 'object') {
      for (const [k, mode] of Object.entries(parsed.digitModes as Record<string, unknown>)) {
        const d = Number(k);
        if (Number.isInteger(d) && d >= 0 && d <= 9 && (mode === 'required' || mode === 'excluded')) {
          digitModes[d] = mode;
        }
      }
    }

    return {
      windowSize: isWindowOption(parsed.windowSize) ? parsed.windowSize : 'all',
      interactionMode: parsed.interactionMode === 'select' ? 'select' : 'filter',
      highlightMode: isHighlightMode(parsed.highlightMode) ? parsed.highlightMode : 'default',
      mainSortMode: isSortMode(parsed.mainSortMode) ? parsed.mainSortMode : 'order',
      selectedForGen: sanitizeIntList(parsed.selectedForGen, 1, 50),
      digitHighlightMode: isHighlightMode(parsed.digitHighlightMode) ? parsed.digitHighlightMode : 'default',
      digitSortMode: isSortMode(parsed.digitSortMode) ? parsed.digitSortMode : 'order',
      digitModes,
      euroHighlightMode: isHighlightMode(parsed.euroHighlightMode) ? parsed.euroHighlightMode : 'default',
      euroSortMode: isSortMode(parsed.euroSortMode) ? parsed.euroSortMode : 'order',
      selectedEurosForGen: sanitizeIntList(parsed.selectedEurosForGen, 1, 12),
    };
  } catch {
    return DEFAULT_MATRICE_STATE;
  }
};

export const MatriceTab: React.FC<MatriceTabProps> = ({
  scopedDraws,
  cutoffDraw = null,
  nextTargetDraw = null,
  totalDrawsCount,
  revealTarget,
  onToggleRevealTarget,
  onFilterByNumber,
  onSendToGenerator,
  onFilterByEuroNumber,
  onSendEurosToGenerator,
  onFilterByDigit,
  onSendDigitsToGenerator,
  onFilterByAbsValue,
  onSendAbsToGenerator,
  onSendBundleToGenerator,
  markedNumbers,
  onMarkedNumbersChange,
}) => {
  const [initialSaved] = useState<PersistedMatriceState>(loadMatriceState);
  const [windowSize, setWindowSize] = useState<WindowOption>(initialSaved.windowSize);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>(initialSaved.interactionMode);

  const [highlightMode, setHighlightMode] = useState<HighlightMode>(initialSaved.highlightMode);
  const [mainSortMode, setMainSortMode] = useState<SortMode>(initialSaved.mainSortMode);
  const [localSelectedForGen, setLocalSelectedForGen] = useState<number[]>(initialSaved.selectedForGen);
  const selectedForGen = markedNumbers ?? localSelectedForGen;
  const setSelectedForGen = React.useCallback(
    (updater: number[] | ((prev: number[]) => number[])) => {
      if (onMarkedNumbersChange) {
        const next = typeof updater === 'function' ? updater(markedNumbers ?? []) : updater;
        onMarkedNumbersChange(next);
      } else {
        setLocalSelectedForGen(updater);
      }
    },
    [markedNumbers, onMarkedNumbersChange]
  );

  const [digitHighlightMode, setDigitHighlightMode] = useState<HighlightMode>(initialSaved.digitHighlightMode);
  const [digitSortMode, setDigitSortMode] = useState<SortMode>(initialSaved.digitSortMode);
  const [digitModes, setDigitModes] = useState<Record<number, 'required' | 'excluded'>>(initialSaved.digitModes);

  const [euroHighlightMode, setEuroHighlightMode] = useState<HighlightMode>(initialSaved.euroHighlightMode);
  const [euroSortMode, setEuroSortMode] = useState<SortMode>(initialSaved.euroSortMode);
  const [selectedEurosForGen, setSelectedEurosForGen] = useState<number[]>(initialSaved.selectedEurosForGen);

  useEffect(() => {
    const isDefault =
      windowSize === 'all' &&
      interactionMode === 'filter' &&
      highlightMode === 'default' &&
      mainSortMode === 'order' &&
      selectedForGen.length === 0 &&
      digitHighlightMode === 'default' &&
      digitSortMode === 'order' &&
      Object.keys(digitModes).length === 0 &&
      euroHighlightMode === 'default' &&
      euroSortMode === 'order' &&
      selectedEurosForGen.length === 0;
    try {
      if (isDefault) {
        localStorage.removeItem(STORAGE_KEY_MATRICE);
      } else {
        const payload: PersistedMatriceState = {
          windowSize,
          interactionMode,
          highlightMode,
          mainSortMode,
          selectedForGen,
          digitHighlightMode,
          digitSortMode,
          digitModes,
          euroHighlightMode,
          euroSortMode,
          selectedEurosForGen,
        };
        localStorage.setItem(STORAGE_KEY_MATRICE, JSON.stringify(payload));
      }
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [
    windowSize,
    interactionMode,
    highlightMode,
    mainSortMode,
    selectedForGen,
    digitHighlightMode,
    digitSortMode,
    digitModes,
    euroHighlightMode,
    euroSortMode,
    selectedEurosForGen,
  ]);

  const [showDistributions, setShowDistributions] = useState(true);
  const [showParitySection, setShowParitySection] = useState(true);
  const [activeSection, setActiveSection] = useState<'main' | 'digits' | 'euro' | 'dist' | 'parity' | 'line1'>('main');
  const [isStickyElevated, setIsStickyElevated] = useState(false);

  const mainSectionRef = useRef<HTMLElement | null>(null);
  const digitSectionRef = useRef<HTMLElement | null>(null);
  const euroSectionRef = useRef<HTMLElement | null>(null);
  const distSectionRef = useRef<HTMLDivElement | null>(null);
  const paritySectionRef = useRef<HTMLDivElement | null>(null);
  const line1SectionRef = useRef<HTMLElement | null>(null);
  const lockSpyUntilRef = useRef<number>(0);

  useEffect(() => {
    const updateScrollState = () => {
      setIsStickyElevated(window.scrollY > 110);
      if (Date.now() < lockSpyUntilRef.current) return;
      const anchorOffset =
        window.innerWidth >= 1024
          ? 210
          : window.innerWidth >= 768
          ? 215
          : 192;
      const candidates: Array<{
        id: 'main' | 'digits' | 'euro' | 'dist' | 'parity' | 'line1';
        el: HTMLElement | null;
      }> = [
        { id: 'main', el: mainSectionRef.current },
        { id: 'digits', el: digitSectionRef.current },
        { id: 'euro', el: euroSectionRef.current },
        { id: 'dist', el: distSectionRef.current },
        { id: 'parity', el: paritySectionRef.current },
        { id: 'line1', el: line1SectionRef.current },
      ];
      let current: 'main' | 'digits' | 'euro' | 'dist' | 'parity' | 'line1' = 'main';
      let currentTop = -Infinity;
      for (const item of candidates) {
        if (!item.el) continue;
        const rect = item.el.getBoundingClientRect();
        if (rect.top <= anchorOffset && rect.top > currentTop + 4) {
          current = item.id;
          currentTop = rect.top;
        }
      }
      // On desktop xl+, Paritate and Linia 1 share the same top row:
      // highlight Paritate first, then switch to Linia 1 once scrolled past Paritate's bottom.
      const parityEl = paritySectionRef.current;
      const line1El = line1SectionRef.current;
      if (current === 'parity' && parityEl && line1El) {
        const pRect = parityEl.getBoundingClientRect();
        const lRect = line1El.getBoundingClientRect();
        const sameRow = Math.abs(pRect.top - lRect.top) <= 8;
        if (sameRow && pRect.bottom < anchorOffset && lRect.bottom > anchorOffset) {
          current = 'line1';
        }
      }
      setActiveSection(current);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, [showDistributions, showParitySection]);

  const effectiveWindow =
    windowSize === 'all' || windowSize >= scopedDraws.length ? 'all' : windowSize;

  const activeDraws = useMemo(
    () =>
      effectiveWindow === 'all' ? scopedDraws : scopedDraws.slice(0, effectiveWindow),
    [scopedDraws, effectiveWindow]
  );

  const availableWindows = useMemo(
    () =>
      WINDOW_OPTIONS.filter(
        (opt) => opt === 'all' || scopedDraws.length > opt
      ),
    [scopedDraws.length]
  );

  const scopeLabel = useMemo(() => {
    const isCutoffActive =
      cutoffDraw !== null &&
      typeof totalDrawsCount === 'number' &&
      scopedDraws.length < totalDrawsCount;
    const base =
      effectiveWindow === 'all'
        ? `Toate (${activeDraws.length})`
        : `Ultimele ${activeDraws.length}`;
    return isCutoffActive && cutoffDraw ? `${base} · ≤ ${cutoffDraw.date}` : base;
  }, [cutoffDraw, totalDrawsCount, scopedDraws.length, activeDraws.length, effectiveWindow]);

  const dateSpanLabel = useMemo(() => {
    if (activeDraws.length === 0) return '';
    const newest = activeDraws[0]?.date;
    const oldest = activeDraws[activeDraws.length - 1]?.date;
    if (!newest || !oldest || newest === oldest) return newest ?? '';
    return `${oldest} → ${newest}`;
  }, [activeDraws]);

  // Real absence gaps computed on the full scoped history so rolling windows never lose true gap counts
  const scopedGaps = useMemo(() => {
    const mainGap = Array<number>(51).fill(Infinity);
    const euroGap = Array<number>(13).fill(Infinity);
    const digitGap = Array<number>(10).fill(Infinity);

    scopedDraws.forEach((d, idx) => {
      d.mainNumbers.forEach((n) => {
        if (n >= 1 && n <= 50 && mainGap[n] === Infinity) mainGap[n] = idx;
      });
      d.euroNumbers.forEach((e) => {
        if (e >= 1 && e <= 12 && euroGap[e] === Infinity) euroGap[e] = idx;
      });
      const { digitCounts } = getSingularDigitCounts(d.mainNumbers);
      for (let dig = 0; dig <= 9; dig++) {
        if ((digitCounts[dig] ?? 0) > 0 && digitGap[dig] === Infinity) {
          digitGap[dig] = idx;
        }
      }
    });

    return { mainGap, euroGap, digitGap };
  }, [scopedDraws]);

  const stats = useMemo(() => {
    const freq = Array<number>(51).fill(0);
    const lastSeen = Array<number>(51).fill(Infinity);
    const euroFreq = Array<number>(13).fill(0);
    const euroLastSeen = Array<number>(13).fill(Infinity);

    const parityDrawTotals: Record<ParityCategory, number> = {
      PP: 0,
      PI: 0,
      IP: 0,
      II: 0,
    };
    const culoriCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const euroSplit = { p1i1: 0, p2: 0, i2: 0 };
    const line1Freq = Array<number>(10).fill(0);
    const euroLine1Freq = Array<number>(10).fill(0);
    const euroLine3Freq = Array<number>(10).fill(0);
    const posSums = [0, 0, 0, 0, 0];
    let leftMarginSum = 0;
    let rightMarginSum = 0;
    let spreadSum = 0;
    let maxGapSum = 0;
    let minGapSum = 0;
    let consecutiveDraws = 0;
    let euroL3DistinctFromL2Draws = 0;

    const digitFreq = Array<number>(10).fill(0);
    const digitDrawPresence = Array<number>(10).fill(0);
    const digitLastSeen = Array<number>(10).fill(Infinity);
    const distinctDigitsBuckets = { le4: 0, d5: 0, d6: 0, d7: 0, ge8: 0 };
    let totalDistinctDigitsSum = 0;

    activeDraws.forEach((d, idx) => {
      const m = getDrawMetrics(d);

      totalDistinctDigitsSum += m.distinctDigits;
      if (m.distinctDigits <= 4) distinctDigitsBuckets.le4++;
      else if (m.distinctDigits === 5) distinctDigitsBuckets.d5++;
      else if (m.distinctDigits === 6) distinctDigitsBuckets.d6++;
      else if (m.distinctDigits === 7) distinctDigitsBuckets.d7++;
      else distinctDigitsBuckets.ge8++;

      for (let dig = 0; dig <= 9; dig++) {
        const cnt = m.digitCounts[dig] ?? 0;
        if (cnt > 0) {
          digitFreq[dig] += cnt;
          digitDrawPresence[dig]++;
          if (digitLastSeen[dig] === Infinity) digitLastSeen[dig] = idx;
        }
      }

      culoriCounts[m.culori] = (culoriCounts[m.culori] ?? 0) + 1;
      parityDrawTotals.PP += m.pp;
      parityDrawTotals.PI += m.pi;
      parityDrawTotals.IP += m.ip;
      parityDrawTotals.II += m.ii;

      if (d.mainNumbers.length === 5) {
        const sortedMain = [...d.mainNumbers].sort((a, b) => a - b);
        for (let i = 0; i < 5; i++) posSums[i] += sortedMain[i];
        leftMarginSum += sortedMain[0] - 1;
        rightMarginSum += 50 - sortedMain[4];
        spreadSum += sortedMain[4] - sortedMain[0];
        if (m.line2.length > 0) {
          maxGapSum += Math.max(...m.line2);
          minGapSum += Math.min(...m.line2);
          if (m.line2.some((g) => g === 1)) consecutiveDraws++;
        }
      }

      d.mainNumbers.forEach((n) => {
        if (n >= 1 && n <= 50) {
          freq[n]++;
          if (lastSeen[n] === Infinity) lastSeen[n] = idx;
        }
      });

      d.euroNumbers.forEach((e) => {
        if (e >= 1 && e <= 12) {
          euroFreq[e]++;
          euroLine1Freq[analyzeNumber(e).digitDiff]++;
          if (euroLastSeen[e] === Infinity) euroLastSeen[e] = idx;
        }
      });

      if (d.euroNumbers.length === 2) {
        const sortedEuro = [...d.euroNumbers].sort((a, b) => a - b);
        const l3Bridge = getLine3Transition(sortedEuro[0], sortedEuro[1]);
        if (l3Bridge >= 0 && l3Bridge <= 9) {
          euroLine3Freq[l3Bridge]++;
        }
        if (sortedEuro[1] >= 10) {
          euroL3DistinctFromL2Draws++;
        }
      }

      const euroEvens = d.euroNumbers.filter((e) => e % 2 === 0).length;
      if (euroEvens === 1) euroSplit.p1i1++;
      else if (euroEvens === 2) euroSplit.p2++;
      else euroSplit.i2++;

      m.line1.forEach((v) => {
        if (v >= 0 && v <= 9) line1Freq[v]++;
      });
    });

    const totalMainBalls = Math.max(1, activeDraws.length * 5);

    // Top 10 hot and top 10 overdue main numbers
    const all50 = Array.from({ length: 50 }, (_, i) => i + 1);
    const top10Hot = new Set(
      [...all50].sort((a, b) => freq[b] - freq[a] || a - b).slice(0, 10)
    );
    const top10Due = new Set(
      [...all50]
        .sort((a, b) => {
          const ga = lastSeen[a] === Infinity ? 99999 : lastSeen[a];
          const gb = lastSeen[b] === Infinity ? 99999 : lastSeen[b];
          return gb - ga || a - b;
        })
        .slice(0, 10)
    );

    const hottestNum = [...all50].sort((a, b) => freq[b] - freq[a] || a - b)[0];
    const mostDueNum = [...all50].sort((a, b) => {
      const ga =
        scopedGaps.mainGap[a] === Infinity ? 99999 : scopedGaps.mainGap[a];
      const gb =
        scopedGaps.mainGap[b] === Infinity ? 99999 : scopedGaps.mainGap[b];
      return gb - ga || a - b;
    })[0];
    const maxMainFreq = Math.max(1, ...freq);

    const parityGroups: Record<ParityCategory, number[]> = {
      PP: [],
      PI: [],
      IP: [],
      II: [],
    };
    const digitBuckets: Array<Array<{ n: number; category: ParityCategory }>> =
      Array.from({ length: 10 }, () => []);

    const euroDigitBuckets: Array<Array<{ n: number; category: ParityCategory }>> =
      Array.from({ length: 10 }, () => []);

    for (let n = 1; n <= 50; n++) {
      const { category, digitDiff } = analyzeNumber(n);
      parityGroups[category].push(n);
      digitBuckets[digitDiff].push({ n, category });
    }
    for (let e = 1; e <= 12; e++) {
      const { category, digitDiff } = analyzeNumber(e);
      euroDigitBuckets[digitDiff].push({ n: e, category });
    }

    const all10Digits = Array.from({ length: 10 }, (_, i) => i);
    const top3HotDigits = new Set(
      [...all10Digits].sort((a, b) => digitFreq[b] - digitFreq[a] || a - b).slice(0, 3)
    );
    const top3DueDigits = new Set(
      [...all10Digits]
        .sort((a, b) => {
          const ga = digitLastSeen[a] === Infinity ? 99999 : digitLastSeen[a];
          const gb = digitLastSeen[b] === Infinity ? 99999 : digitLastSeen[b];
          return gb - ga || a - b;
        })
        .slice(0, 3)
    );
    const hottestDigit = [...all10Digits].sort((a, b) => digitFreq[b] - digitFreq[a] || a - b)[0];
    const mostDueDigit = [...all10Digits].sort((a, b) => {
      const ga =
        scopedGaps.digitGap[a] === Infinity ? 99999 : scopedGaps.digitGap[a];
      const gb =
        scopedGaps.digitGap[b] === Infinity ? 99999 : scopedGaps.digitGap[b];
      return gb - ga || a - b;
    })[0];
    const maxDigitFreq = Math.max(1, ...digitFreq);

    const all12Euros = Array.from({ length: 12 }, (_, i) => i + 1);
    const top3HotEuros = new Set(
      [...all12Euros].sort((a, b) => euroFreq[b] - euroFreq[a] || a - b).slice(0, 3)
    );
    const top3DueEuros = new Set(
      [...all12Euros]
        .sort((a, b) => {
          const ga = euroLastSeen[a] === Infinity ? 99999 : euroLastSeen[a];
          const gb = euroLastSeen[b] === Infinity ? 99999 : euroLastSeen[b];
          return gb - ga || a - b;
        })
        .slice(0, 3)
    );
    const hottestEuro = [...all12Euros].sort((a, b) => euroFreq[b] - euroFreq[a] || a - b)[0];
    const mostDueEuro = [...all12Euros].sort((a, b) => {
      const ga =
        scopedGaps.euroGap[a] === Infinity ? 99999 : scopedGaps.euroGap[a];
      const gb =
        scopedGaps.euroGap[b] === Infinity ? 99999 : scopedGaps.euroGap[b];
      return gb - ga || a - b;
    })[0];
    const maxEuroFreq = Math.max(1, ...euroFreq);

    const drawsDenom = Math.max(1, activeDraws.length);
    const totalEuroBalls = Math.max(1, activeDraws.length * 2);
    const latestDraw = activeDraws[0];
    const sampleDraw =
      latestDraw && latestDraw.mainNumbers.length === 5
        ? (() => {
            const balls = [...latestDraw.mainNumbers].sort((a, b) => a - b);
            const gaps = balls.slice(1).map((b, i) => b - balls[i]);
            return {
              date: latestDraw.date,
              balls,
              gaps,
              leftGap: balls[0] - 1,
              rightGap: 50 - balls[4],
              spread: balls[4] - balls[0],
              minGap: Math.min(...gaps),
              maxGap: Math.max(...gaps),
              hasConsecutive: gaps.some((g) => g === 1),
            };
          })()
        : null;

    return {
      freq,
      lastSeen,
      euroFreq,
      euroLastSeen,
      parityDrawTotals,
      culoriCounts,
      euroSplit,
      line1Freq,
      euroLine1Freq,
      euroLine3Freq,
      euroDigitBuckets,
      euroL3DistinctFromL2Draws,
      totalEuroBalls,
      marginStats: {
        leftAvg: activeDraws.length > 0 ? leftMarginSum / drawsDenom : 0,
        rightAvg: activeDraws.length > 0 ? rightMarginSum / drawsDenom : 0,
        spreadAvg: activeDraws.length > 0 ? spreadSum / drawsDenom : 0,
        maxGapAvg: activeDraws.length > 0 ? maxGapSum / drawsDenom : 0,
        minGapAvg: activeDraws.length > 0 ? minGapSum / drawsDenom : 0,
        consecutiveDraws,
        consecutivePct:
          activeDraws.length > 0 ? (consecutiveDraws / drawsDenom) * 100 : 0,
        posAvg: posSums.map((s) => (activeDraws.length > 0 ? s / drawsDenom : 0)),
        sampleDraw,
      },
      totalMainBalls,
      top10Hot,
      top10Due,
      hottestNum,
      mostDueNum,
      maxMainFreq,
      parityGroups,
      digitBuckets,
      digitFreq,
      digitDrawPresence,
      digitLastSeen,
      distinctDigitsBuckets,
      totalDistinctDigitsSum,
      top3HotDigits,
      top3DueDigits,
      hottestDigit,
      mostDueDigit,
      maxDigitFreq,
      top3HotEuros,
      top3DueEuros,
      hottestEuro,
      mostDueEuro,
      maxEuroFreq,
    };
  }, [activeDraws, scopedGaps]);

  const orderedMainNumbers = useMemo(() => {
    const arr = Array.from({ length: 50 }, (_, idx) => idx + 1);
    if (mainSortMode === 'freq') {
      return arr.sort((a, b) => stats.freq[b] - stats.freq[a] || a - b);
    }
    if (mainSortMode === 'due') {
      return arr.sort((a, b) => {
        const ga =
          scopedGaps.mainGap[a] === Infinity ? 99999 : scopedGaps.mainGap[a];
        const gb =
          scopedGaps.mainGap[b] === Infinity ? 99999 : scopedGaps.mainGap[b];
        return gb - ga || a - b;
      });
    }
    return arr;
  }, [mainSortMode, stats.freq, scopedGaps.mainGap]);

  const orderedDigits = useMemo(() => {
    const arr = Array.from({ length: 10 }, (_, d) => d);
    if (digitSortMode === 'freq') {
      return arr.sort((a, b) => stats.digitFreq[b] - stats.digitFreq[a] || a - b);
    }
    if (digitSortMode === 'due') {
      return arr.sort((a, b) => {
        const ga =
          scopedGaps.digitGap[a] === Infinity ? 99999 : scopedGaps.digitGap[a];
        const gb =
          scopedGaps.digitGap[b] === Infinity ? 99999 : scopedGaps.digitGap[b];
        return gb - ga || a - b;
      });
    }
    return arr;
  }, [digitSortMode, stats.digitFreq, scopedGaps.digitGap]);

  const orderedEuros = useMemo(() => {
    const arr = Array.from({ length: 12 }, (_, idx) => idx + 1);
    if (euroSortMode === 'freq') {
      return arr.sort((a, b) => stats.euroFreq[b] - stats.euroFreq[a] || a - b);
    }
    if (euroSortMode === 'due') {
      return arr.sort((a, b) => {
        const ga =
          scopedGaps.euroGap[a] === Infinity ? 99999 : scopedGaps.euroGap[a];
        const gb =
          scopedGaps.euroGap[b] === Infinity ? 99999 : scopedGaps.euroGap[b];
        return gb - ga || a - b;
      });
    }
    return arr;
  }, [euroSortMode, stats.euroFreq, scopedGaps.euroGap]);

  const handleNumberClick = (num: number) => {
    if (interactionMode === 'filter') {
      onFilterByNumber(num);
      return;
    }
    setSelectedForGen((prev) =>
      prev.includes(num)
        ? prev.filter((x) => x !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleEuroNumberClick = (num: number) => {
    if (interactionMode === 'filter') {
      onFilterByEuroNumber(num);
      return;
    }
    setSelectedEurosForGen((prev) =>
      prev.includes(num)
        ? prev.filter((x) => x !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleDigitClick = (digit: number) => {
    if (interactionMode === 'filter') {
      onFilterByDigit(digit);
      return;
    }
    setDigitModes((prev) => {
      const current = prev[digit];
      const next = { ...prev };
      if (!current) next[digit] = 'required';
      else if (current === 'required') next[digit] = 'excluded';
      else delete next[digit];
      return next;
    });
  };

  const requiredDigitsList = useMemo(
    () =>
      Object.entries(digitModes)
        .filter(([, mode]) => mode === 'required')
        .map(([d]) => Number(d))
        .sort((a, b) => a - b),
    [digitModes]
  );

  const excludedDigitsList = useMemo(
    () =>
      Object.entries(digitModes)
        .filter(([, mode]) => mode === 'excluded')
        .map(([d]) => Number(d))
        .sort((a, b) => a - b),
    [digitModes]
  );

  const totalBasketCount =
    selectedForGen.length +
    selectedEurosForGen.length +
    requiredDigitsList.length +
    excludedDigitsList.length;

  const hasAnySelectionOrHighlight =
    totalBasketCount > 0 ||
    highlightMode !== 'default' ||
    digitHighlightMode !== 'default' ||
    euroHighlightMode !== 'default';

  const hasAnyMatrixChange =
    hasAnySelectionOrHighlight ||
    windowSize !== 'all' ||
    mainSortMode !== 'order' ||
    digitSortMode !== 'order' ||
    euroSortMode !== 'order';

  const clearAllSelections = () => {
    setSelectedForGen([]);
    setSelectedEurosForGen([]);
    setDigitModes({});
    setHighlightMode('default');
    setDigitHighlightMode('default');
    setEuroHighlightMode('default');
  };

  const resetAllMatrix = () => {
    clearAllSelections();
    setMainSortMode('order');
    setDigitSortMode('order');
    setEuroSortMode('order');
    setWindowSize('all');
  };

  const handleSwitchInteractionMode = (nextMode: InteractionMode) => {
    setInteractionMode(nextMode);
    if (nextMode === 'select') {
      if (selectedForGen.length === 0 && highlightMode !== 'default') {
        const src = highlightMode === 'hot' ? stats.top10Hot : stats.top10Due;
        setSelectedForGen(Array.from(src).sort((a, b) => a - b));
      }
      if (selectedEurosForGen.length === 0 && euroHighlightMode !== 'default') {
        const src =
          euroHighlightMode === 'hot' ? stats.top3HotEuros : stats.top3DueEuros;
        setSelectedEurosForGen(Array.from(src).sort((a, b) => a - b));
      }
      if (Object.keys(digitModes).length === 0 && digitHighlightMode !== 'default') {
        const src =
          digitHighlightMode === 'hot' ? stats.top3HotDigits : stats.top3DueDigits;
        const next: Record<number, 'required' | 'excluded'> = {};
        src.forEach((d) => {
          next[d] = 'required';
        });
        setDigitModes(next);
      }
    }
  };

  const handleToggleMainHighlight = (target: 'hot' | 'due') => {
    const isTurningOff = highlightMode === target;
    const targetSet = target === 'hot' ? stats.top10Hot : stats.top10Due;
    setHighlightMode(isTurningOff ? 'default' : target);
    if (interactionMode === 'select') {
      if (isTurningOff) {
        setSelectedForGen((prev) => prev.filter((n) => !targetSet.has(n)));
      } else {
        setSelectedForGen(Array.from(targetSet).sort((a, b) => a - b));
      }
    }
  };

  const handleToggleDigitHighlight = (target: 'hot' | 'due') => {
    const isTurningOff = digitHighlightMode === target;
    const targetSet = target === 'hot' ? stats.top3HotDigits : stats.top3DueDigits;
    setDigitHighlightMode(isTurningOff ? 'default' : target);
    if (interactionMode === 'select') {
      if (isTurningOff) {
        setDigitModes((prev) => {
          const next = { ...prev };
          targetSet.forEach((d) => delete next[d]);
          return next;
        });
      } else {
        const next: Record<number, 'required' | 'excluded'> = {};
        targetSet.forEach((d) => {
          next[d] = 'required';
        });
        setDigitModes(next);
      }
    }
  };

  const handleToggleEuroHighlight = (target: 'hot' | 'due') => {
    const isTurningOff = euroHighlightMode === target;
    const targetSet = target === 'hot' ? stats.top3HotEuros : stats.top3DueEuros;
    setEuroHighlightMode(isTurningOff ? 'default' : target);
    if (interactionMode === 'select') {
      if (isTurningOff) {
        setSelectedEurosForGen((prev) => prev.filter((e) => !targetSet.has(e)));
      } else {
        setSelectedEurosForGen(Array.from(targetSet).sort((a, b) => a - b));
      }
    }
  };

  const sendCombinedToGenerator = () => {
    if (totalBasketCount === 0) return;
    if (onSendBundleToGenerator) {
      onSendBundleToGenerator({
        mainNumbers: selectedForGen,
        euroNumbers: selectedEurosForGen,
        requiredDigits: requiredDigitsList,
        excludedDigits: excludedDigitsList,
      });
      return;
    }
    if (selectedForGen.length > 0) {
      onSendToGenerator(selectedForGen);
    } else if (selectedEurosForGen.length > 0) {
      onSendEurosToGenerator(selectedEurosForGen);
    } else {
      onSendDigitsToGenerator(requiredDigitsList, excludedDigitsList);
    }
  };

  const jumpToSection = (target: 'main' | 'digits' | 'euro' | 'dist' | 'parity' | 'line1') => {
    lockSpyUntilRef.current = Date.now() + 750;
    setActiveSection(target);
    if (target === 'dist') {
      setShowDistributions(true);
    }
    if (target === 'parity' || target === 'line1') {
      setShowParitySection(true);
    }
    const scrollNow = () => {
      const el =
        target === 'main'
          ? mainSectionRef.current
          : target === 'digits'
          ? digitSectionRef.current
          : target === 'euro'
          ? euroSectionRef.current
          : target === 'parity'
          ? paritySectionRef.current
          : target === 'line1'
          ? line1SectionRef.current
          : distSectionRef.current;
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (((target === 'parity' || target === 'line1') && !showParitySection) || (target === 'dist' && !showDistributions)) {
      requestAnimationFrame(() => requestAnimationFrame(scrollNow));
    } else {
      scrollNow();
    }
  };

  const totalDraws = Math.max(1, activeDraws.length);
  const optimalColorsPct =
    activeDraws.length > 0
      ? (
          (((stats.culoriCounts[3] ?? 0) + (stats.culoriCounts[4] ?? 0)) /
            totalDraws) *
          100
        ).toFixed(1)
      : '0.0';

  const avgDistinctDigits =
    activeDraws.length > 0
      ? (stats.totalDistinctDigitsSum / totalDraws).toFixed(1)
      : '0.0';

  const latestMainSet = useMemo(
    () => new Set(scopedDraws[0]?.mainNumbers ?? []),
    [scopedDraws]
  );

  const latestEuroSet = useMemo(
    () => new Set(scopedDraws[0]?.euroNumbers ?? []),
    [scopedDraws]
  );

  const latestDigitCounts = useMemo(
    () =>
      scopedDraws[0]
        ? getSingularDigitCounts(scopedDraws[0].mainNumbers).digitCounts
        : Array<number>(10).fill(0),
    [scopedDraws]
  );

  const targetSummary = useMemo(
    () =>
      nextTargetDraw
        ? evaluateMatrixAgainstTarget(activeDraws, nextTargetDraw)
        : null,
    [activeDraws, nextTargetDraw]
  );

  const targetMainSet = useMemo(
    () => new Set(revealTarget && nextTargetDraw ? nextTargetDraw.mainNumbers : []),
    [revealTarget, nextTargetDraw]
  );

  const targetEuroSet = useMemo(
    () => new Set(revealTarget && nextTargetDraw ? nextTargetDraw.euroNumbers : []),
    [revealTarget, nextTargetDraw]
  );

  const targetDigitCounts = useMemo(
    () =>
      revealTarget && nextTargetDraw
        ? getSingularDigitCounts(nextTargetDraw.mainNumbers).digitCounts
        : Array<number>(10).fill(0),
    [revealTarget, nextTargetDraw]
  );

  const showFloatingBasket = interactionMode === 'select' && totalBasketCount > 0;

  return (
    <div
      className={`space-y-3.5 sm:space-y-5 min-w-0 ${
        showFloatingBasket ? 'pb-24 md:pb-20' : ''
      }`}
    >
      {/* Time-Travel Target Comparison Banner */}
      {nextTargetDraw && (
        <div className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-400/50 dark:border-amber-500/40 px-4 py-3 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px] sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                <Target className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Extragerea următoare reală:{' '}
                  <span className="font-mono-num">{nextTargetDraw.date}</span>
                </span>
              </div>
              <p className="text-xs text-amber-800/90 dark:text-amber-200/80 mt-0.5">
                Statisticile sunt calculate strict până la{' '}
                <strong className="font-mono-num">{cutoffDraw?.date}</strong> (
                <span className="font-mono-num">
                  {scopedDraws.length}/{totalDrawsCount ?? scopedDraws.length}
                </span>
                ). Dezvăluie ținta pentru a verifica pe grile câte numere din{' '}
                <span className="font-mono-num">{nextTargetDraw.date}</span> erau în Top Fierbinți sau Top Absente
                {effectiveWindow !== 'all' ? ` (ultimele ${activeDraws.length})` : ''}.
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleRevealTarget}
              className="min-h-[36px] px-3 rounded-xl border border-amber-500/50 bg-white/90 dark:bg-[#131c2e] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {revealTarget ? (
                <>
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>Ascunde ținta</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>Arată &amp; Compară</span>
                </>
              )}
            </button>
          </div>

          {revealTarget && targetSummary && (
            <div className="pt-2.5 border-t border-amber-400/30 grid grid-cols-1 lg:grid-cols-[minmax(0,410px)_1fr] gap-3 items-start">
              <div className="max-w-[440px] w-full">
                <DrawCard draw={nextTargetDraw} accentTheme="amber" isActive />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 text-[13px]">
                <div className="rounded-xl bg-white/80 dark:bg-[#131c2e]/85 border border-amber-400/30 px-3 py-2">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Principale în Top 10 Fierbinți
                  </span>
                  <strong className="font-mono-num text-orange-600 dark:text-orange-300">
                    {targetSummary.hotMainHits.length}/5
                    {targetSummary.hotMainHits.length > 0
                      ? ` (${targetSummary.hotMainHits.join(', ')})`
                      : ' (niciunul)'}
                  </strong>
                </div>
                <div className="rounded-xl bg-white/80 dark:bg-[#131c2e]/85 border border-amber-400/30 px-3 py-2">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Principale în Top 10 Absente
                  </span>
                  <strong className="font-mono-num text-sky-700 dark:text-sky-300">
                    {targetSummary.dueMainHits.length}/5
                    {targetSummary.dueMainHits.length > 0
                      ? ` (${targetSummary.dueMainHits.join(', ')})`
                      : ' (niciunul)'}
                  </strong>
                </div>
                <div className="rounded-xl bg-white/80 dark:bg-[#131c2e]/85 border border-amber-400/30 px-3 py-2">
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Cifre L4 din țintă găsite în Top 3
                  </span>
                  <strong className="font-mono-num text-emerald-700 dark:text-emerald-300">
                    {targetSummary.hotDigitHits.length} Fierb.
                    {targetSummary.hotDigitHits.length > 0
                      ? ` (${targetSummary.hotDigitHits.join(', ')})`
                      : ''}{' '}
                    · {targetSummary.dueDigitHits.length} Abs.
                    {targetSummary.dueDigitHits.length > 0
                      ? ` (${targetSummary.dueDigitHits.join(', ')})`
                      : ''}
                  </strong>
                  <span className="block text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                    Top 3 Fierb.: {targetSummary.top3HotDigits.join(', ')} · Top 3 Abs.:{' '}
                    {targetSummary.top3DueDigits.join(', ')}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Summary + Unified Interaction Mode (non-sticky) */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] px-3 py-2 sm:px-4 sm:py-2.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center justify-between sm:justify-start gap-2 text-xs font-mono-num text-slate-500 dark:text-slate-400">
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {activeDraws.length}/{scopedDraws.length} extrageri
          </strong>
          {dateSpanLabel && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>{dateSpanLabel}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
          <div className="flex-1 min-w-0 grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:inline-flex sm:w-auto items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
            <button
              type="button"
              onClick={() => handleSwitchInteractionMode('filter')}
              className={`min-h-[32px] px-1.5 sm:px-2.5 rounded-lg text-[11.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                interactionMode === 'filter'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>Filtrează</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchInteractionMode('select')}
              className={`min-h-[32px] px-1.5 sm:px-2.5 rounded-lg text-[11.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                interactionMode === 'select'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Pt. Generator{totalBasketCount > 0 ? ` (${totalBasketCount})` : ''}
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={!hasAnyMatrixChange}
            onClick={resetAllMatrix}
            aria-label="Resetează tot în Matrice"
            title={
              hasAnyMatrixChange
                ? 'Resetează selecția, evidențierile Top, sortarea și fereastra'
                : 'Nu există modificări de resetat'
            }
            className="min-h-[36px] px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[11.5px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* Sticky Rolling Window + Quick Section Navigation Strip */}
      <div
        className={`sticky top-[94px] md:top-[116px] z-[15] px-2.5 sm:px-3 py-2 rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white/95 dark:bg-[#131c2e]/95 backdrop-blur-md transition-shadow duration-[160ms] ease-out ${
          isStickyElevated
            ? 'shadow-[0_10px_24px_-8px_rgba(15,23,42,0.16)] dark:shadow-[0_10px_24px_-8px_rgba(2,6,23,0.72)]'
            : 'shadow-xs'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5 lg:gap-3">
          {/* Row 1: Rolling Window (Extrageri) */}
          <div className="flex items-center gap-1.5 min-w-0 w-full lg:w-auto">
            <span className="w-[58px] lg:w-auto text-[11px] font-bold leading-none text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
              Extrageri:
            </span>
            <div className="flex-1 lg:flex-initial flex items-center p-0.5 rounded-xl bg-slate-100/85 dark:bg-[#0f172a]/85 border border-slate-200/80 dark:border-[#22304a] gap-0.5 min-w-0">
              {availableWindows.map((opt) => {
                const isActive = effectiveWindow === opt;
                return (
                  <button
                    key={String(opt)}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setWindowSize(opt)}
                    title={
                      opt === 'all'
                        ? `Analizează toate cele ${scopedDraws.length} extrageri`
                        : `Analizează ultimele ${opt} extrageri`
                    }
                    className={`flex-1 lg:flex-none min-w-0 h-[30px] px-1 sm:px-2.5 rounded-lg text-[11.5px] sm:text-xs font-semibold font-mono-num inline-flex items-center justify-center transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt === 'all' ? (
                      <>
                        <span className="sm:hidden">Toate</span>
                        <span className="hidden sm:inline">Toate ({scopedDraws.length})</span>
                      </>
                    ) : (
                      `${opt}`
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Quick Section Jump (Secțiuni) */}
          <div className="flex items-center gap-1.5 min-w-0 w-full lg:w-auto">
            <span className="w-[58px] lg:w-auto text-[11px] font-bold leading-none text-sky-700 dark:text-sky-400 whitespace-nowrap shrink-0">
              Secțiuni:
            </span>
            <nav
              aria-label="Navigare rapidă secțiuni Matrice"
              className="flex-1 lg:flex-initial grid grid-cols-6 lg:flex lg:items-center p-0.5 rounded-xl bg-slate-100/85 dark:bg-[#0f172a]/85 border border-slate-200/80 dark:border-[#22304a] gap-0.5 min-w-0"
            >
              {[
                { id: 'main' as const, label: '1–50', mobileLabel: '1–50' },
                { id: 'digits' as const, label: 'Cifre L4', mobileLabel: 'L4' },
                { id: 'euro' as const, label: 'Euro 1–12', mobileLabel: 'Euro' },
                { id: 'dist' as const, label: 'Tipare', mobileLabel: 'Tipare' },
                { id: 'parity' as const, label: 'Paritate', mobileLabel: 'Paritate' },
                { id: 'line1' as const, label: 'Linia 1 (L1)', mobileLabel: 'L1' },
              ].map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => jumpToSection(item.id)}
                    title={`Mergi la secțiunea ${item.label}`}
                    className={`min-w-0 h-[30px] px-0.5 sm:px-2.5 rounded-lg text-[10px] min-[375px]:text-[10.5px] min-[400px]:text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="sm:hidden">{item.mobileLabel}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Main 50-Number Matrix */}
      <section
        ref={mainSectionRef}
        className="scroll-mt-[184px] md:scroll-mt-[206px] lg:scroll-mt-[170px] rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4"
      >
        {/* Header + Key Takeaways */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Matrice 50 Numere (1–50)
              </h2>
              <span className="text-[13px] sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                Analizate:{' '}
                <strong className="font-mono-num">
                  {activeDraws.length}
                  {activeDraws.length !== scopedDraws.length
                    ? ` din ${scopedDraws.length}`
                    : ' extrageri'}
                </strong>
                {cutoffDraw &&
                  typeof totalDrawsCount === 'number' &&
                  scopedDraws.length < totalDrawsCount && (
                    <span className="font-mono-num text-amber-700 dark:text-amber-300">
                      {' '}
                      · ≤ {cutoffDraw.date}
                    </span>
                  )}
              </span>
            </div>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Frecvența (<span className="font-mono-num font-semibold">×</span>) și absența reală (<span className="font-mono-num font-semibold">−N</span> extrageri de la ultima apariție).
            </p>
          </div>

          {activeDraws.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                Lider:{' '}
                <strong className="font-mono-num text-orange-600 dark:text-orange-400">
                  #{stats.hottestNum} ({stats.freq[stats.hottestNum]}×)
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Cel mai absent:{' '}
                <strong
                  className={`font-mono-num ${
                    scopedGaps.mainGap[stats.mostDueNum] === 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  #{stats.mostDueNum} (
                  {scopedGaps.mainGap[stats.mostDueNum] === Infinity
                    ? '0×'
                    : scopedGaps.mainGap[stats.mostDueNum] === 0
                    ? 'Acum'
                    : `−${scopedGaps.mainGap[stats.mostDueNum]}`}
                  )
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Culori 3/4+4/4:{' '}
                <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                  {optimalColorsPct}%
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Controls Strip: Sort + Highlight */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
            <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
              {[
                { id: 'order' as const, label: '1–50' },
                { id: 'freq' as const, label: 'Dese' },
                { id: 'due' as const, label: 'Absente' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setMainSortMode(s.id)}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap cursor-pointer ${
                    mainSortMode === s.id
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
            {(() => {
              const latestNums = Array.from(latestMainSet).sort((a, b) => a - b);
              const allLatestMarked =
                latestNums.length > 0 &&
                latestNums.every((n) => selectedForGen.includes(n));
              const handleToggleMarkNow = () => {
                if (latestNums.length === 0) return;
                if (allLatestMarked) {
                  setSelectedForGen((prev) => prev.filter((n) => !latestMainSet.has(n)));
                } else {
                  setSelectedForGen((prev) =>
                    Array.from(new Set([...prev, ...latestNums])).sort((a, b) => a - b)
                  );
                }
              };
              return (
                <button
                  type="button"
                  onClick={handleToggleMarkNow}
                  aria-pressed={allLatestMarked}
                  title={
                    allLatestMarked
                      ? 'Debifează numerele din extragerea curentă (Acum)'
                      : 'Marchează toate numerele cu eticheta Acum (ultima extragere)'
                  }
                  className={`col-span-2 sm:col-span-1 min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                    allLatestMarked
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/55 dark:text-emerald-300 dark:border-emerald-500/70'
                      : 'border-emerald-500/40 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/25 dark:text-emerald-300 dark:border-emerald-500/40 dark:hover:bg-emerald-950/45'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      allLatestMarked ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                  />
                  <span className="truncate">
                    {allLatestMarked ? 'Acum marcate' : 'Selectează Acum'}
                  </span>
                </button>
              );
            })()}
            <button
              type="button"
              onClick={() => handleToggleMainHighlight('hot')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                highlightMode === 'hot'
                  ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/45 dark:text-orange-300 dark:border-orange-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 10 Fierbinți</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleMainHighlight('due')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                highlightMode === 'due'
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 10 Absente</span>
            </button>
          </div>
        </div>

        {/* Marked summary bar when in Filter mode */}
        {interactionMode === 'filter' && selectedForGen.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#22304a] text-[13px]">
            <span className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-200">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
              />
              <span>
                Marcate pentru istoric (<strong className="font-mono-num">{selectedForGen.length}</strong>):{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {selectedForGen.join(', ')}
                </strong>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedForGen([])}
              className="min-h-[30px] px-2.5 rounded-lg border border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/35 dark:text-amber-200 dark:border-amber-400/40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Șterge marcajele</span>
            </button>
          </div>
        )}

        {/* Selection Bar when in Generator Select Mode */}
        {interactionMode === 'select' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <div className="text-[13px] text-slate-600 dark:text-slate-300">
              {selectedForGen.length === 0 ? (
                <span>
                  Apasă numerele 1–50 sau <strong>Selectează Acum / Top 10</strong> pentru a le marca în istoric și adăuga în coș.
                </span>
              ) : (
                <span>
                  Principale marcate (<strong className="font-mono-num">{selectedForGen.length}</strong>):{' '}
                  <strong className="font-mono-num text-slate-900 dark:text-white">
                    {selectedForGen.join(', ')}
                  </strong>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!hasAnySelectionOrHighlight}
                onClick={clearAllSelections}
                title="Resetează toată selecția pentru Generator"
                className="min-h-[36px] px-2.5 sm:px-3 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[12.5px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                disabled={totalBasketCount === 0}
                onClick={sendCombinedToGenerator}
                className="min-h-[36px] flex-1 sm:flex-none px-3 sm:px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:pointer-events-none text-white text-[12.5px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Trimite în Generator ({totalBasketCount})</span>
              </button>
            </div>
          </div>
        )}

        {/* 50-Number Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
          {orderedMainNumbers.map((n) => {
            const { category } = analyzeNumber(n);
            const count = stats.freq[n];
            const heatPct = Math.round((count / stats.maxMainFreq) * 100);
            const realGap = scopedGaps.mainGap[n];
            const windowGap = stats.lastSeen[n];
            const isSelected = selectedForGen.includes(n);
            const isTargetHit = targetMainSet.has(n);
            const isHot = highlightMode === 'hot' && stats.top10Hot.has(n);
            const isDue = highlightMode === 'due' && stats.top10Due.has(n);
            const isDimmed =
              !isTargetHit &&
              !isSelected &&
              ((highlightMode === 'hot' && !stats.top10Hot.has(n)) ||
                (highlightMode === 'due' && !stats.top10Due.has(n)));
            const isLatest = latestMainSet.has(n);

            const gapText =
              realGap === Infinity ? '—' : realGap === 0 ? 'Acum' : `−${realGap}`;

            const heatBarClass = isSelected
              ? 'bg-amber-400'
              : isHot
              ? 'bg-orange-500'
              : isDue
              ? 'bg-sky-500'
              : isLatest
              ? 'bg-emerald-500'
              : 'bg-slate-500/80 dark:bg-slate-300/60';

            return (
              <button
                key={n}
                type="button"
                aria-pressed={interactionMode === 'select' ? isSelected : undefined}
                onClick={() => handleNumberClick(n)}
                title={`Numărul ${n} (${category}) · ${count} apariții în ${activeDraws.length} extrageri · ${
                  realGap === 0
                    ? 'apărut în ultima extragere'
                    : realGap === Infinity
                    ? 'neextras'
                    : `absent de ${realGap} extrageri`
                }${
                  windowGap === Infinity && effectiveWindow !== 'all'
                    ? ` (0 în ultimele ${activeDraws.length})`
                    : ''
                }${isSelected ? ' · Marcat' : ''}${isTargetHit ? ` · extras în ținta ${nextTargetDraw?.date}` : ''}`}
                className={`relative rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isSelected
                    ? 'bg-yellow-50/80 dark:bg-yellow-500/12 border-yellow-500 dark:border-yellow-400 outline-[2.5px] outline-solid outline-offset-[1px] outline-yellow-500 dark:outline-yellow-400 z-10'
                    : isHot
                    ? 'bg-orange-50/85 dark:bg-orange-950/30 border-orange-400 dark:border-orange-500/70'
                    : isDue
                    ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-400 dark:border-sky-600/70'
                    : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                } ${
                  !isSelected && isTargetHit
                    ? 'outline-[2.5px] outline-solid outline-offset-[1px] outline-emerald-500 dark:outline-emerald-400 z-10'
                    : !isSelected && isLatest
                    ? 'outline-2 outline-solid outline-offset-[1px] outline-slate-900 dark:outline-white z-10'
                    : ''
                } ${isDimmed ? 'opacity-40' : ''}`}
              >
                {isTargetHit && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
                  />
                )}
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] font-bold ${PARITY_META[category].bgClass}`}
                >
                  {n}
                </span>
                <span className="font-mono-num text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-tight mt-0.5">
                  {count}×
                </span>
                <span
                  className={`font-mono-num text-xs leading-tight ${
                    isLatest
                      ? 'font-bold text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {gapText}
                </span>
                <div
                  aria-hidden="true"
                  className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden mt-0.5"
                >
                  <div
                    className={`h-full rounded-full ${heatBarClass}`}
                    style={{ width: `${heatPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Singular Digits 0-9 Matrix (Line 4) */}
      <section
        ref={digitSectionRef}
        className="scroll-mt-[176px] md:scroll-mt-[198px] lg:scroll-mt-[170px] rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Matrice Cifre 0–9 (Linia 4)
              </h2>
              <span className="text-[13px] font-semibold font-mono-num text-slate-500 dark:text-slate-400">
                · {scopeLabel}
              </span>
            </div>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Strict pe cele 5 numere principale (fără <span className="font-mono-num font-semibold">0</span> în față): apariții (<span className="font-mono-num font-semibold">×</span>), prezență (<span className="font-mono-num font-semibold">%</span>) și absență (<span className="font-mono-num font-semibold">−N</span>).
            </p>
          </div>

          {activeDraws.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                Lider:{' '}
                <strong className="font-mono-num text-orange-600 dark:text-orange-400">
                  Cifra {stats.hottestDigit} ({stats.digitFreq[stats.hottestDigit]}×)
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Cea mai absentă:{' '}
                <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                  Cifra {stats.mostDueDigit} (
                  {scopedGaps.digitGap[stats.mostDueDigit] === Infinity
                    ? '0×'
                    : scopedGaps.digitGap[stats.mostDueDigit] === 0
                    ? 'Acum'
                    : `−${scopedGaps.digitGap[stats.mostDueDigit]}`}
                  )
                </strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Medie prezente:{' '}
                <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                  {avgDistinctDigits}/10
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Controls Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
            <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
              {[
                { id: 'order' as const, label: '0–9' },
                { id: 'freq' as const, label: 'Dese' },
                { id: 'due' as const, label: 'Absente' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDigitSortMode(s.id)}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap cursor-pointer ${
                    digitSortMode === s.id
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleDigitHighlight('hot')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                digitHighlightMode === 'hot'
                  ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/45 dark:text-orange-300 dark:border-orange-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 3 Fierbinți</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleDigitHighlight('due')}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                digitHighlightMode === 'due'
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">Top 3 Absente</span>
            </button>
          </div>
        </div>

        {/* Selection Bar when in Generator Select Mode */}
        {interactionMode === 'select' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <div className="text-[13px] text-slate-600 dark:text-slate-300">
              {requiredDigitsList.length === 0 && excludedDigitsList.length === 0 ? (
                <span>
                  Apasă o cifră pentru <strong className="text-emerald-600 dark:text-emerald-400">Obligatorie (+)</strong>, încă o dată pentru <strong className="text-red-600 dark:text-red-400">Exclusă (×)</strong>.
                </span>
              ) : (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {requiredDigitsList.length > 0 && (
                    <span>
                      Obligatorii (+):{' '}
                      <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                        {requiredDigitsList.join(', ')}
                      </strong>
                    </span>
                  )}
                  {excludedDigitsList.length > 0 && (
                    <span>
                      Excluse (×):{' '}
                      <strong className="font-mono-num text-red-600 dark:text-red-400">
                        {excludedDigitsList.join(', ')}
                      </strong>
                    </span>
                  )}
                </span>
              )}
            </div>
            {(requiredDigitsList.length > 0 ||
              excludedDigitsList.length > 0 ||
              digitHighlightMode !== 'default') && (
              <button
                type="button"
                onClick={() => {
                  setDigitModes({});
                  setDigitHighlightMode('default');
                }}
                className="min-h-[34px] px-2.5 rounded-lg border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[12.5px] font-bold inline-flex items-center gap-1 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset cifre</span>
              </button>
            )}
          </div>
        )}

        {/* 10-Digit Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
          {orderedDigits.map((dig) => {
            const count = stats.digitFreq[dig];
            const heatPct = Math.round((count / stats.maxDigitFreq) * 100);
            const presenceDraws = stats.digitDrawPresence[dig];
            const presencePct =
              activeDraws.length > 0
                ? Math.round((presenceDraws / totalDraws) * 100)
                : 0;
            const realGap = scopedGaps.digitGap[dig];
            const mode = interactionMode === 'select' ? digitModes[dig] : undefined;
            const isRequired = mode === 'required';
            const isExcluded = mode === 'excluded';
            const isTargetHit = targetDigitCounts[dig] > 0;
            const isHot = digitHighlightMode === 'hot' && stats.top3HotDigits.has(dig);
            const isDue = digitHighlightMode === 'due' && stats.top3DueDigits.has(dig);
            const isDimmed =
              !isTargetHit &&
              !isRequired &&
              !isExcluded &&
              ((digitHighlightMode === 'hot' && !stats.top3HotDigits.has(dig)) ||
                (digitHighlightMode === 'due' && !stats.top3DueDigits.has(dig)));
            const isLatest = latestDigitCounts[dig] > 0;
            const gapText =
              realGap === Infinity ? '—' : realGap === 0 ? 'Acum' : `−${realGap}`;

            const heatBarClass = isRequired
              ? 'bg-emerald-500'
              : isExcluded
              ? 'bg-red-500'
              : isHot
              ? 'bg-orange-500'
              : isDue
              ? 'bg-sky-500'
              : isLatest
              ? 'bg-emerald-500'
              : 'bg-slate-500/80 dark:bg-slate-300/60';

            return (
              <button
                key={dig}
                type="button"
                aria-pressed={interactionMode === 'select' ? Boolean(mode) : undefined}
                onClick={() => handleDigitClick(dig)}
                title={`Cifra ${dig} · ${count} apariții în ${presenceDraws} extrageri (${presencePct}%) · ${
                  realGap === 0
                    ? 'prezentă în ultima extragere'
                    : realGap === Infinity
                    ? 'absentă'
                    : `absentă de ${realGap} extrageri`
                }${isTargetHit ? ` · prezentă în ținta ${nextTargetDraw?.date}` : ''}`}
                className={`relative rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isRequired
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/35'
                    : isExcluded
                    ? 'bg-red-50 dark:bg-red-950/60 border-red-500 ring-2 ring-red-500/35'
                    : isHot
                    ? 'bg-orange-50/85 dark:bg-orange-950/30 border-orange-400 dark:border-orange-500/70'
                    : isDue
                    ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-400 dark:border-sky-600/70'
                    : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                } ${isTargetHit && !isRequired && !isExcluded ? 'ring-2 ring-emerald-500 dark:ring-emerald-400' : ''} ${isDimmed ? 'opacity-40' : ''}`}
              >
                {isTargetHit && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
                  />
                )}
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] font-bold ${
                    isRequired
                      ? 'bg-emerald-600 text-white'
                      : isExcluded
                      ? 'bg-red-600 text-white line-through'
                      : dig % 2 === 0
                      ? 'bg-blue-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {dig}
                </span>
                <span className="font-mono-num text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-tight mt-0.5">
                  {count}×
                </span>
                <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 leading-tight">
                  {presencePct}%
                </span>
                <span
                  className={`font-mono-num text-xs leading-tight ${
                    isLatest
                      ? 'font-bold text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {gapText}
                </span>
                <div
                  aria-hidden="true"
                  className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden mt-0.5"
                >
                  <div
                    className={`h-full rounded-full ${heatBarClass}`}
                    style={{ width: `${heatPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Distinct Digits Distribution Strip */}
        {activeDraws.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-[#22304a] space-y-1.5">
            <span className="block text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
              Cifre distincte 0–9 pe extragere
            </span>
            <div className="grid grid-cols-5 gap-2 text-center text-[13px]">
              {[
                { label: '≤4 cifre', val: stats.distinctDigitsBuckets.le4 },
                { label: '5 cifre', val: stats.distinctDigitsBuckets.d5 },
                { label: '6 cifre', val: stats.distinctDigitsBuckets.d6 },
                { label: '7 cifre', val: stats.distinctDigitsBuckets.d7 },
                { label: '8+ cifre', val: stats.distinctDigitsBuckets.ge8 },
              ].map((b) => (
                <div key={b.label}>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {b.label}
                  </div>
                  <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                    {((b.val / totalDraws) * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Euro 1-12 Matrix */}
      <section
        ref={euroSectionRef}
        className="scroll-mt-[176px] md:scroll-mt-[198px] lg:scroll-mt-[170px] rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3.5"
      >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Matrice Euro (1–12)
              </h2>
              <p className="text-[13px] text-slate-500 dark:text-slate-400">
                Frecvența și absența numerelor Euro în aceleași {activeDraws.length} extrageri.
              </p>
            </div>
            {activeDraws.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                <span className="text-slate-500 dark:text-slate-400">
                  Lider:{' '}
                  <strong className="font-mono-num text-orange-600 dark:text-orange-400">
                    E{stats.hottestEuro} ({stats.euroFreq[stats.hottestEuro]}×)
                  </strong>
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Absent:{' '}
                  <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                    E{stats.mostDueEuro} (
                    {scopedGaps.euroGap[stats.mostDueEuro] === Infinity
                      ? '0×'
                      : scopedGaps.euroGap[stats.mostDueEuro] === 0
                      ? 'Acum'
                      : `−${scopedGaps.euroGap[stats.mostDueEuro]}`}
                    )
                  </strong>
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
              <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-xl bg-slate-100 dark:bg-[#1b273d]">
                {[
                  { id: 'order' as const, label: '1–12' },
                  { id: 'freq' as const, label: 'Dese' },
                  { id: 'due' as const, label: 'Absente' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setEuroSortMode(s.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap cursor-pointer ${
                      euroSortMode === s.id
                        ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleEuroHighlight('hot')}
                className={`min-h-[34px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                  euroHighlightMode === 'hot'
                    ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/45 dark:text-orange-300 dark:border-orange-500/60'
                    : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Top 3 Fierbinți</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleEuroHighlight('due')}
                className={`min-h-[34px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                  euroHighlightMode === 'due'
                    ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                    : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#243451]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Top 3 Absente</span>
              </button>
            </div>
          </div>

          {interactionMode === 'select' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#22304a]">
              <div className="text-[13px] text-slate-600 dark:text-slate-300">
                {selectedEurosForGen.length === 0 ? (
                  <span>Apasă numere Euro pentru Generator (1 fix sau 2+ bază).</span>
                ) : (
                  <span>
                    Euro alese (<strong className="font-mono-num">{selectedEurosForGen.length}</strong>):{' '}
                    <strong className="font-mono-num text-slate-900 dark:text-white">
                      {selectedEurosForGen.join(', ')}
                    </strong>
                  </span>
                )}
              </div>
              {(selectedEurosForGen.length > 0 || euroHighlightMode !== 'default') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEurosForGen([]);
                    setEuroHighlightMode('default');
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[12.5px] font-bold inline-flex items-center gap-1 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset Euro</span>
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 sm:gap-2">
            {orderedEuros.map((e) => {
              const { category } = analyzeNumber(e);
              const count = stats.euroFreq[e];
              const heatPct = Math.round((count / stats.maxEuroFreq) * 100);
              const realGap = scopedGaps.euroGap[e];
              const isSelected =
                interactionMode === 'select' && selectedEurosForGen.includes(e);
              const isTargetEuro = targetEuroSet.has(e);
              const isHot = euroHighlightMode === 'hot' && stats.top3HotEuros.has(e);
              const isDue = euroHighlightMode === 'due' && stats.top3DueEuros.has(e);
              const isDimmed =
                !isTargetEuro &&
                !isSelected &&
                ((euroHighlightMode === 'hot' && !stats.top3HotEuros.has(e)) ||
                  (euroHighlightMode === 'due' && !stats.top3DueEuros.has(e)));
              const isLatest = latestEuroSet.has(e);
              const gapText =
                realGap === Infinity ? '—' : realGap === 0 ? 'Acum' : `−${realGap}`;

              const heatBarClass = isSelected
                ? 'bg-blue-500'
                : isHot
                ? 'bg-orange-500'
                : isDue
                ? 'bg-sky-500'
                : isLatest
                ? 'bg-emerald-500'
                : 'bg-slate-500/80 dark:bg-slate-300/60';

              return (
                <button
                  key={e}
                  type="button"
                  aria-pressed={interactionMode === 'select' ? isSelected : undefined}
                  onClick={() => handleEuroNumberClick(e)}
                  title={`Euro ${e} (${category}) · ${count} apariții · ${
                    realGap === 0
                      ? 'apărut în ultima extragere'
                      : realGap === Infinity
                      ? 'neextras'
                      : `absent de ${realGap} extrageri`
                  }${isTargetEuro ? ` · extras în ținta ${nextTargetDraw?.date}` : ''}`}
                  className={`relative rounded-xl border p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    isSelected
                      ? 'bg-yellow-50/80 dark:bg-yellow-500/12 border-yellow-500 dark:border-yellow-400 outline-[2.5px] outline-solid outline-offset-[1px] outline-yellow-500 dark:outline-yellow-400 z-10'
                      : isHot
                      ? 'bg-orange-50/85 dark:bg-orange-950/30 border-orange-400 dark:border-orange-500/70'
                      : isDue
                      ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-400 dark:border-sky-600/70'
                      : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                  } ${
                    !isSelected && isTargetEuro
                      ? 'outline-[2.5px] outline-solid outline-offset-[1px] outline-emerald-500 dark:outline-emerald-400 z-10'
                      : !isSelected && isLatest
                      ? 'outline-2 outline-solid outline-offset-[1px] outline-slate-900 dark:outline-white z-10'
                      : ''
                  } ${isDimmed ? 'opacity-40' : ''}`}
                >
                  {isTargetEuro && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
                    />
                  )}
                  <span
                    className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] font-bold ${PARITY_META[category].bgClass}`}
                  >
                    {e}
                  </span>
                  <span className="font-mono-num text-[13px] font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                    {count}×
                  </span>
                  <span
                    className={`font-mono-num text-xs ${
                      isLatest
                        ? 'font-bold text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-400'
                    }`}
                  >
                    {gapText}
                  </span>
                  <div
                    aria-hidden="true"
                    className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden mt-0.5"
                  >
                    <div
                      className={`h-full rounded-full ${heatBarClass}`}
                      style={{ width: `${heatPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {activeDraws.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-[#22304a] grid grid-cols-3 gap-2 text-center text-[13px]">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  1P · 1I (Mixt)
                </div>
                <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {((stats.euroSplit.p1i1 / totalDraws) * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  2P · 0I (Pare)
                </div>
                <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {((stats.euroSplit.p2 / totalDraws) * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  0P · 2I (Impare)
                </div>
                <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {((stats.euroSplit.i2 / totalDraws) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          )}
      </section>

      {/* 1–25 / 26–50 Pare/Impare + Valoare absolută (1–9) */}
      <MatriceHalvesAndAbsSection
        activeDraws={activeDraws}
        scopedDraws={scopedDraws}
        scopeLabel={scopeLabel}
        mainFreq={stats.freq}
        mainGap={scopedGaps.mainGap}
        selectedForGen={selectedForGen}
        revealTarget={revealTarget}
        nextTargetDraw={nextTargetDraw}
        onClickBall={handleNumberClick}
        onFilterByAbsValue={onFilterByAbsValue}
        onSendAbsToGenerator={onSendAbsToGenerator}
      />

      {/* Complete Historical Pattern Distributions (all DrawCard indicators) */}
      <div
        ref={distSectionRef}
        className="scroll-mt-[176px] md:scroll-mt-[198px] lg:scroll-mt-[170px]"
      >
        <MatricePatternDistributions
          activeDraws={activeDraws}
          scopeLabel={scopeLabel}
          nextTargetDraw={nextTargetDraw}
          revealTarget={revealTarget}
          isExpanded={showDistributions}
          onToggleExpanded={() => setShowDistributions((v) => !v)}
        />
      </div>

      {/* Parity Legend & Digit Distance Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
            Structură pe Paritate Cifre &amp; Linia 1
          </span>
          <button
            type="button"
            aria-expanded={showParitySection}
            onClick={() => setShowParitySection((v) => !v)}
            className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#131c2e] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{showParitySection ? 'Restrânge' : 'Arată'}</span>
            {showParitySection ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {showParitySection && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5 items-start">
            <div
              ref={paritySectionRef}
              className="scroll-mt-[176px] md:scroll-mt-[198px] lg:scroll-mt-[170px] space-y-4 sm:space-y-5"
            >
            <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Clase Paritate Cifre (PP / PI / IP / II)
                </h2>
                <span className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                  Pondere reală în extrageri
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {CATEGORIES.map((cat) => {
                  const meta = PARITY_META[cat];
                  const nums = stats.parityGroups[cat];
                  const drawnCount = stats.parityDrawTotals[cat];
                  const drawnPct =
                    activeDraws.length > 0
                      ? ((drawnCount / stats.totalMainBalls) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <div
                      key={cat}
                      className="rounded-xl bg-slate-50 dark:bg-[#1b273d] p-2.5 sm:p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[13px] font-bold">
                        <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
                          <span
                            className={`w-2.5 h-2.5 rounded-xs ${meta.dotBgClass}`}
                            aria-hidden="true"
                          />
                          <span>{cat}</span>
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            · {meta.colorName}
                          </span>
                        </span>
                        <span className="font-mono-num text-slate-600 dark:text-slate-300">
                          {drawnPct}% ({nums.length})
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 py-0.5">
                        {nums.map((n) => {
                          const isSelected = selectedForGen.includes(n);
                          const isLatest = latestMainSet.has(n);
                          const isTargetHit = targetMainSet.has(n);
                          return (
                            <button
                              key={n}
                              type="button"
                              onClick={() => handleNumberClick(n)}
                              title={`${n} · ${stats.freq[n]} apariții${
                                isLatest ? ' · Acum' : ''
                              }${isSelected ? ' · Marcat' : ''}`}
                              className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] sm:text-sm font-bold cursor-pointer hover:scale-105 transition-transform ${
                                meta.bgClass
                              } ${
                                isSelected
                                  ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-yellow-500 dark:outline-yellow-400 z-10'
                                  : isTargetHit
                                  ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-emerald-500 dark:outline-emerald-400 z-10'
                                  : isLatest
                                  ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-slate-900 dark:outline-white z-10'
                                  : ''
                              }`}
                            >
                              {n}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Margini & Anvergură (1–50) */}
            <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Margini &amp; Anvergură (1–50)
                </h2>
                <span className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                  Unde cad de obicei cele 5 bile pe rigla 1–50
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-full bg-slate-300 dark:bg-slate-600 inline-block" />
                  Gol (fără bile la capete)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-full bg-blue-500 dark:bg-sky-400 inline-block" />
                  Lățimea ocupată de bile (B5 − B1)
                </span>
              </div>

              {(() => {
                const { posAvg, leftAvg, rightAvg, spreadAvg, sampleDraw } = stats.marginStats;
                const toPct = (v: number) => Math.max(0, Math.min(100, ((v - 1) / 49) * 100));
                const spreadPct = (rawPcts: number[], minGap = 10): number[] => {
                  const arr = rawPcts.map((p) => Math.max(3, Math.min(97, p)));
                  for (let i = 1; i < arr.length; i++) {
                    if (arr[i] - arr[i - 1] < minGap) arr[i] = arr[i - 1] + minGap;
                  }
                  if (arr.length > 0 && arr[arr.length - 1] > 97) {
                    arr[arr.length - 1] = 97;
                    for (let i = arr.length - 2; i >= 0; i--) {
                      if (arr[i + 1] - arr[i] < minGap) arr[i] = arr[i + 1] - minGap;
                    }
                  }
                  if (arr.length > 0 && arr[0] < 3) {
                    arr[0] = 3;
                    for (let i = 1; i < arr.length; i++) {
                      if (arr[i] - arr[i - 1] < minGap) arr[i] = arr[i - 1] + minGap;
                    }
                  }
                  return arr;
                };
                const ticks = [1, 10, 20, 30, 40, 50];
                const avgStartPct = toPct(posAvg[0] || 1);
                const avgWidthPct = Math.max(0, toPct(posAvg[4] || 1) - avgStartPct);
                const avgRawPcts = posAvg.map((pos) => toPct(pos));
                const avgDisplayPcts = spreadPct(avgRawPcts, 10);
                const lastRawPcts = sampleDraw ? sampleDraw.balls.map((n) => toPct(n)) : [];
                const lastDisplayPcts = sampleDraw ? spreadPct(lastRawPcts, 10.5) : [];

                return (
                  <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-200/70 dark:border-[#2a3a57] px-3 py-3 sm:px-4 space-y-4">
                    {/* Rigla 1: Media istorica */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          Media ({activeDraws.length} extrageri)
                        </span>
                        <span className="font-mono-num text-[11px] text-slate-600 dark:text-slate-300">
                          Gol stânga: <strong className="text-slate-900 dark:text-white">{leftAvg.toFixed(1)}</strong>
                          {' · '}
                          <span className="text-blue-600 dark:text-sky-400">
                            Lățime: <strong>{spreadAvg.toFixed(1)}</strong>
                          </span>
                          {' · '}
                          Gol dreapta: <strong className="text-slate-900 dark:text-white">{rightAvg.toFixed(1)}</strong>
                        </span>
                      </div>

                      <div className="px-3 sm:px-3.5">
                        {/* Non-overlapping average balls */}
                        {activeDraws.length > 0 && (
                          <div className="relative h-7 sm:h-8">
                            {posAvg.map((pos, idx) => (
                              <div
                                key={`avg-ball-${idx}`}
                                title={`Bila ${idx + 1} (B${idx + 1}): în medie ${pos.toFixed(1)}`}
                                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white dark:bg-[#0f172a] border-2 border-blue-500 dark:border-sky-400 shadow-xs flex items-center justify-center font-mono-num text-[10px] sm:text-xs font-bold text-slate-900 dark:text-white hover:z-20 transition-transform hover:scale-110 cursor-default"
                                style={{ left: `${avgDisplayPcts[idx]}%`, zIndex: idx + 1 }}
                              >
                                {Math.round(pos)}
                              </div>
                            ))}
                          </div>
                        )}
                        {/* SVG connectors from displayed ball to true ruler position */}
                        {activeDraws.length > 0 && (
                          <svg
                            viewBox="0 0 100 10"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="w-full h-2.5 overflow-visible text-blue-400/65 dark:text-sky-400/55"
                          >
                            {avgDisplayPcts.map((dp, idx) => (
                              <line
                                key={`avg-conn-${idx}`}
                                x1={dp}
                                y1={0}
                                x2={avgRawPcts[idx]}
                                y2={10}
                                stroke="currentColor"
                                strokeWidth="0.6"
                                vectorEffect="non-scaling-stroke"
                              />
                            ))}
                          </svg>
                        )}
                        <div className="relative h-3.5 flex items-center">
                          {ticks.map((t) => (
                            <span
                              key={`avg-tick-${t}`}
                              aria-hidden="true"
                              className="absolute top-0 bottom-0 w-px bg-slate-200/90 dark:bg-slate-600/35"
                              style={{ left: `${toPct(t)}%` }}
                            />
                          ))}
                          <span
                            aria-hidden="true"
                            title="Jumătate: 1–25 | 26–50"
                            style={{ left: 'calc(50% - 1px)' }}
                            className="pointer-events-none absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] dark:shadow-[0_0_0_1px_rgba(27,39,61,0.95)] z-[2]"
                          />
                          <div className="relative w-full h-2 rounded-full bg-slate-300/75 dark:bg-slate-600/60 overflow-hidden z-[1]">
                            <div
                              className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85"
                              style={{
                                left: `${avgStartPct}%`,
                                width: `${avgWidthPct}%`,
                              }}
                            />
                          </div>
                          {activeDraws.length > 0 &&
                            avgRawPcts.map((rp, idx) => (
                              <span
                                key={`avg-dot-${idx}`}
                                aria-hidden="true"
                                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white dark:bg-[#0f172a] border border-blue-500 dark:border-sky-400"
                                style={{ left: `${rp}%` }}
                              />
                            ))}
                        </div>

                        {activeDraws.length > 0 && (
                          <div className="relative h-4 mt-0.5">
                            {posAvg.map((pos, idx) => (
                              <span
                                key={`avg-lbl-${idx}`}
                                className="absolute top-0 -translate-x-1/2 text-[9px] sm:text-[10px] font-mono-num font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
                                style={{ left: `${avgDisplayPcts[idx]}%` }}
                              >
                                {pos.toFixed(1)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rigla 2: Ultima extragere vizibila */}
                    {sampleDraw && (
                      <div className="space-y-1.5 pt-3 border-t border-slate-200/80 dark:border-slate-700/60">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            Ultima extragere ({sampleDraw.date})
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-600 dark:text-slate-300">
                            Gol stânga: <strong className="text-slate-900 dark:text-white">{sampleDraw.leftGap}</strong>
                            {' · '}
                            <span className="text-blue-600 dark:text-sky-400">
                              Lățime: <strong>{sampleDraw.spread}</strong>
                            </span>
                            {' · '}
                            Gol dreapta: <strong className="text-slate-900 dark:text-white">{sampleDraw.rightGap}</strong>
                          </span>
                        </div>

                        <div className="px-3 sm:px-3.5">
                          {/* Non-overlapping actual balls (all 5 always legible & clickable) */}
                          <div className="relative h-8 sm:h-9">
                            {sampleDraw.balls.map((n, idx) => {
                              const cat = analyzeNumber(n).category;
                              const meta = PARITY_META[cat];
                              const isSelected = selectedForGen.includes(n);
                              const prevGap = idx > 0 ? sampleDraw.gaps[idx - 1] : null;
                              const nextGap = idx < 4 ? sampleDraw.gaps[idx] : null;
                              const tip = [
                                `Bila ${n} (${cat})`,
                                prevGap !== null ? `pas din stânga: ${prevGap}` : `gol stânga: ${sampleDraw.leftGap}`,
                                nextGap !== null ? `pas spre dreapta: ${nextGap}` : `gol dreapta: ${sampleDraw.rightGap}`,
                                isSelected ? 'Marcat' : '',
                              ]
                                .filter(Boolean)
                                .join(' · ');
                              return (
                                <button
                                  key={`last-ball-${n}`}
                                  type="button"
                                  onClick={() => handleNumberClick(n)}
                                  title={tip}
                                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full ${meta.bgClass} ${
                                    isSelected
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-yellow-500 dark:outline-yellow-400'
                                      : 'outline-2 outline-solid outline-offset-[1.5px] outline-slate-900 dark:outline-white'
                                  } shadow-sm flex items-center justify-center font-mono-num text-[10px] sm:text-xs font-bold text-white hover:z-30 transition-transform hover:scale-110 cursor-pointer`}
                                  style={{ left: `${lastDisplayPcts[idx]}%`, zIndex: idx + 1 }}
                                >
                                  {n}
                                </button>
                              );
                            })}
                          </div>
                          {/* SVG connectors from displayed ball to true ruler tick */}
                          <svg
                            viewBox="0 0 100 10"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="w-full h-3 overflow-visible text-slate-400/75 dark:text-slate-400/60"
                          >
                            {lastDisplayPcts.map((dp, idx) => (
                              <line
                                key={`last-conn-${idx}`}
                                x1={dp}
                                y1={0}
                                x2={lastRawPcts[idx]}
                                y2={10}
                                stroke="currentColor"
                                strokeWidth="0.65"
                                vectorEffect="non-scaling-stroke"
                              />
                            ))}
                          </svg>
                          <div className="relative h-3.5 flex items-center">
                            {ticks.map((t) => (
                              <span
                                key={`last-tick-${t}`}
                                aria-hidden="true"
                                className="absolute top-0 bottom-0 w-px bg-slate-200/90 dark:bg-slate-600/35"
                                style={{ left: `${toPct(t)}%` }}
                              />
                            ))}
                            <span
                              aria-hidden="true"
                              title="Jumătate: 1–25 | 26–50"
                              style={{ left: 'calc(50% - 1px)' }}
                              className="pointer-events-none absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] dark:shadow-[0_0_0_1px_rgba(27,39,61,0.95)] z-[2]"
                            />
                            <div className="relative w-full h-2 rounded-full bg-slate-300/75 dark:bg-slate-600/60 overflow-hidden z-[1]">
                              <div
                                className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85"
                                style={{
                                  left: `${lastRawPcts[0]}%`,
                                  width: `${Math.max(0, lastRawPcts[4] - lastRawPcts[0])}%`,
                                }}
                              />
                            </div>
                            {sampleDraw.balls.map((n, idx) => {
                              const cat = analyzeNumber(n).category;
                              const meta = PARITY_META[cat];
                              return (
                                <span
                                  key={`last-dot-${n}`}
                                  aria-hidden="true"
                                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ${meta.dotBgClass} ring-1 ring-white dark:ring-[#1b273d]`}
                                  style={{ left: `${lastRawPcts[idx]}%` }}
                                />
                              );
                            })}
                          </div>
                        </div>

                        {/* Distanta pas cu pas (L2) pentru ultima extragere */}
                        <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-[11px] font-mono-num text-slate-600 dark:text-slate-300 pt-0.5">
                          {sampleDraw.balls.map((n, idx) => (
                            <React.Fragment key={`chain-${n}`}>
                              <strong className="text-slate-900 dark:text-white">{n}</strong>
                              {idx < 4 && (
                                <span
                                  className={`px-1 rounded text-[10px] ${
                                    sampleDraw.gaps[idx] === 1
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                                      : 'text-blue-600 dark:text-sky-400'
                                  }`}
                                >
                                  +{sampleDraw.gaps[idx]}
                                </span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Scala comuna 1 - 50 */}
                    <div className="px-3 sm:px-3.5 pt-1">
                      <div className="relative h-4 border-t border-slate-300/80 dark:border-slate-600/70">
                        {ticks.map((t) => (
                          <span
                            key={`scale-${t}`}
                            className={`absolute top-1 text-[10px] font-mono-num font-semibold text-slate-500 dark:text-slate-400 ${
                              t === 1
                                ? 'left-0'
                                : t === 50
                                  ? 'right-0'
                                  : '-translate-x-1/2'
                            }`}
                            style={t === 1 || t === 50 ? undefined : { left: `${toPct(t)}%` }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 3 indicatori simpli */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-3 py-2.5">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Bile lipite (L2 = 1)
                  </span>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5">
                    <strong className="font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {stats.marginStats.consecutivePct.toFixed(1)}%
                    </strong>
                    {stats.marginStats.sampleDraw && (
                      <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        Ult.:{' '}
                        <strong
                          className={
                            stats.marginStats.sampleDraw.hasConsecutive
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-700 dark:text-slate-300'
                          }
                        >
                          {stats.marginStats.sampleDraw.hasConsecutive ? 'Da' : 'Nu'}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-3 py-2.5">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Cel mai mic pas
                  </span>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5">
                    <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                      {stats.marginStats.minGapAvg.toFixed(1)}
                    </strong>
                    {stats.marginStats.sampleDraw && (
                      <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        Ult.: <strong className="text-slate-800 dark:text-slate-200">{stats.marginStats.sampleDraw.minGap}</strong>
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-3 py-2.5">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Cel mai mare gol
                  </span>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5">
                    <strong className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                      {stats.marginStats.maxGapAvg.toFixed(1)}
                    </strong>
                    {stats.marginStats.sampleDraw && (
                      <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        Ult.: <strong className="text-slate-800 dark:text-slate-200">{stats.marginStats.sampleDraw.maxGap}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Euro · Distanța L1 & Punte L3 */}
            <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Euro · Distanța L1 &amp; Punte L3
                </h2>
                <span className="text-xs sm:text-[13px] font-mono-num text-slate-500 dark:text-slate-400">
                  Euro 1–12
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                {stats.euroDigitBuckets.map((items, dist) => {
                  if (items.length === 0) return null;
                  const distCount = stats.euroLine1Freq[dist];
                  const distPctNum =
                    activeDraws.length > 0
                      ? (distCount / stats.totalEuroBalls) * 100
                      : 0;
                  return (
                    <div
                      key={`el1-${dist}`}
                      className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="min-w-[1rem] font-mono-num font-bold text-xs text-teal-600 dark:text-teal-400 shrink-0">
                            {dist}:
                          </span>
                          <div className="flex flex-wrap gap-2 py-0.5">
                            {items.map(({ n, category }) => {
                              const isSelected = selectedEurosForGen.includes(n);
                              const isLatest = latestEuroSet.has(n);
                              const isTargetHit = targetEuroSet.has(n);
                              return (
                                <button
                                  key={`el1-b-${n}`}
                                  type="button"
                                  onClick={() => handleEuroNumberClick(n)}
                                  title={`Euro ${n} · ${stats.euroFreq[n]} apariții${
                                    isLatest ? ' · Acum' : ''
                                  }${isSelected ? ' · Marcat' : ''}`}
                                  className={`relative w-6 h-6 sm:w-7 sm:h-7 rounded-full inline-flex items-center justify-center font-mono-num text-xs font-bold cursor-pointer hover:scale-105 transition-transform ${
                                    PARITY_META[category].bgClass
                                  } ${
                                    isSelected
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-yellow-500 dark:outline-yellow-400 z-10'
                                      : isTargetHit
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-emerald-500 dark:outline-emerald-400 z-10'
                                      : isLatest
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-slate-900 dark:outline-white z-10'
                                      : ''
                                  }`}
                                >
                                  {n}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <span className="font-mono-num text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                          {distPctNum.toFixed(1)}%
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full bg-teal-500/80 dark:bg-teal-400/75"
                          style={{ width: `${Math.min(100, distPctNum * 3.5)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-3 py-2.5 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Punte L3 Euro <span className="font-mono-num font-normal text-slate-500 dark:text-slate-400">|c2(E1) − c1(E2)|</span>
                  </span>
                  <span className="text-[11px] font-mono-num text-amber-700 dark:text-amber-300">
                    E2 ≥ 10: {stats.euroL3DistinctFromL2Draws}/{activeDraws.length}
                  </span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {stats.euroLine3Freq.map((cnt, val) => {
                    const pct =
                      activeDraws.length > 0 ? (cnt / activeDraws.length) * 100 : 0;
                    return (
                      <div
                        key={`el3-${val}`}
                        title={`Punte L3 Euro = ${val} · ${cnt} extrageri (${pct.toFixed(1)}%)`}
                        className={`rounded-lg border px-1.5 py-1 text-center font-mono-num ${
                          cnt > 0
                            ? 'border-orange-500/35 bg-orange-50/70 dark:bg-orange-950/25'
                            : 'border-slate-200/80 dark:border-[#2a3b58] bg-white/60 dark:bg-[#131c2e]/50 opacity-60'
                        }`}
                      >
                        <div className="text-xs font-bold text-orange-600 dark:text-orange-400">
                          {val}
                        </div>
                        <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                          {pct.toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
            </div>

            <section
              ref={line1SectionRef}
              className="scroll-mt-[176px] md:scroll-mt-[198px] lg:scroll-mt-[170px] rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Linia 1 · Distanța |c1 − c2| (0–9)
                </h2>
                <span className="text-xs sm:text-[13px] font-mono-num text-slate-500 dark:text-slate-400">
                  Pondere reală
                </span>
              </div>

              <div className="space-y-2">
                {stats.digitBuckets.map((items, dist) => {
                  const distCount = stats.line1Freq[dist];
                  const distPctNum =
                    activeDraws.length > 0
                      ? (distCount / stats.totalMainBalls) * 100
                      : 0;
                  return (
                    <div
                      key={dist}
                      className="rounded-xl bg-slate-50 dark:bg-[#1b273d] px-2.5 sm:px-3 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                          <span className="min-w-[1.25rem] font-mono-num font-bold text-sm text-sky-600 dark:text-sky-400 shrink-0">
                            {dist}:
                          </span>
                          <div className="flex flex-wrap gap-2 py-0.5">
                            {items.map(({ n, category }) => {
                              const isSelected = selectedForGen.includes(n);
                              const isLatest = latestMainSet.has(n);
                              const isTargetHit = targetMainSet.has(n);
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => handleNumberClick(n)}
                                  title={`${n} · ${stats.freq[n]} apariții${
                                    isLatest ? ' · Acum' : ''
                                  }${isSelected ? ' · Marcat' : ''}`}
                                  className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center font-mono-num text-[13px] sm:text-sm font-bold cursor-pointer hover:scale-105 transition-transform ${
                                    PARITY_META[category].bgClass
                                  } ${
                                    isSelected
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-yellow-500 dark:outline-yellow-400 z-10'
                                      : isTargetHit
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-emerald-500 dark:outline-emerald-400 z-10'
                                      : isLatest
                                      ? 'outline-[2.5px] outline-solid outline-offset-[2px] outline-slate-900 dark:outline-white z-10'
                                      : ''
                                  }`}
                                >
                                  {n}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                          {distPctNum.toFixed(1)}%
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full bg-sky-500/80 dark:bg-sky-400/75"
                          style={{ width: `${Math.min(100, distPctNum * 4)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Floating Combined Generator Basket Bar */}
      {showFloatingBasket && (
        <div className="fixed bottom-[70px] md:bottom-5 left-3 right-3 md:left-auto md:right-6 md:min-w-[420px] md:max-w-xl z-30 rounded-2xl bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border border-blue-500/45 dark:border-blue-400/40 shadow-lg px-3.5 py-2.5 flex items-center justify-between gap-2.5">
          <div className="min-w-0 text-xs font-mono-num text-slate-700 dark:text-slate-200 truncate">
            {[
              selectedForGen.length > 0 ? `Nr: ${selectedForGen.join(',')}` : null,
              selectedEurosForGen.length > 0
                ? `Euro: ${selectedEurosForGen.join(',')}`
                : null,
              requiredDigitsList.length > 0
                ? `L4+: ${requiredDigitsList.join(',')}`
                : null,
              excludedDigitsList.length > 0
                ? `L4×: ${excludedDigitsList.join(',')}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={clearAllSelections}
              title="Resetează toată selecția pentru Generator"
              className="min-h-[36px] px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={sendCombinedToGenerator}
              className="min-h-[36px] px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Generator ({totalBasketCount})</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
