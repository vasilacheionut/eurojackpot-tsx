import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpRight,
  BookmarkCheck,
  BookmarkPlus,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  Lock,
  Pin,
  PinOff,
  Radio,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Target,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  BacktestResult,
  Draw,
  Generator2Config,
  HeaderQuickFilters,
  ParityCategory,
  PositionalFilters,
  SimulationJournalEntry,
} from '../types/eurojackpot';
import {
  adjustEuroModeForCount,
  adjustLine2MainModeForCount,
  adjustLine4ModeForCount,
  adjustMainModeForCount,
  analyzeNumber,
  type ComboExportFormat,
  convertSingleFieldForFixMode,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_POSITIONAL_FILTERS,
  evaluateComboAgainstTarget,
  evaluateLiveSelectionAgainstCombos,
  formatCombosExportText,
  getActiveRuleEntries,
  getCombosMaxHistoricalOverlaps,
  hasActiveHeaderQuickFilters,
  hasActivePositionalFilters,
  normalizePositionalFilters,
  PARITY_META,
  parseAbsValues,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parseLiveDrawInput,
  parsePoolNumbers,
  shouldAutoEnableLine4Exact,
  updateClickedPositionalSlot,
} from '../utils/eurojackpotMath';
import {
  ALL_SIMULATION_STOP_TARGETS,
  applyGenerator2QuickPreset,
  checkSimulationTargetCompatibility,
  countGenerator2HistoricalMatches,
  createDefaultGenerator2Config,
  DEFAULT_GENERATOR2_CONFIG,
  DEFAULT_SIMULATION_STOP_TARGETS,
  GENERATOR2_QUICK_PRESETS,
  getGenerator2ActiveChips,
  hasGenerator2ExtrageriSyncableRules,
  isGenerator2Modified,
  type SimulationTargetPattern,
  summarizeGenerator2Config,
} from '../utils/generator2Solver';
import { DrawCard } from './DrawCard';
import {
  DrawLabelInfoModal,
  type DrawLabelInfoPayload,
} from './DrawLabelInfoModal';
import { GeneratorL2ToolsPanel } from './GeneratorL2ToolsPanel';
import { MobileFilterSheet } from './MobileFilterSheet';
import { EUROJACKPOT_RANDOM_BASELINE_PCT } from '../utils/localAdvisor';

interface Generator2TabProps {
  allDraws: Draw[];
  cutoffDraw?: Draw | null;
  nextTargetDraw?: Draw | null;
  totalDrawsCount?: number;
  config: Generator2Config;
  generatedCombos: Draw[];
  lockedIndices: Record<number, Draw>;
  statusMessage: string;
  isImpossible: boolean;
  unfilledCount: number;
  hasActiveExtrageriFilters: boolean;
  fixMode?: boolean;
  onChangeConfig: (next: Generator2Config) => void;
  onClearLocks?: () => void;
  onClearCombos?: () => void;
  onResetAll?: () => void;
  onOpenNumbersModal: () => void;
  onOpenAdvancedModal: () => void;
  onOpenAdvisor?: () => void;
  onImportFromExtrageri: () => void;
  onSendToExtrageri: () => void;
  onGenerate: (mode?: 'normal' | 'target') => void;
  onToggleLock: (index: number) => void;
  onRegenerateOne: (index: number) => void;
  autoStopOnTarget?: boolean;
  stopTargets?: SimulationTargetPattern[];
  isHuntingTarget?: boolean;
  huntStats?: {
    attempts: number;
    variantsChecked: number;
    bestScore: number;
    bestPattern: string;
    bestTier: number | null;
    matchedPattern: string | null;
    matchedTier: number | null;
    statusNote: string | null;
  };
  onToggleAutoStopOnTarget?: (enabled: boolean) => void;
  onToggleStopTarget?: (pattern: SimulationTargetPattern) => void;
  onStartTargetHunt?: () => void;
  onStopTargetHunt?: () => void;
  revealTarget: boolean;
  onToggleRevealTarget: () => void;
  isLiveCheckOpen: boolean;
  liveMain: number[];
  liveEuro: number[];
  livePasteText: string;
  liveViewFilter: 'default' | 'best' | 'winners';
  onChangeLiveCheckOpen: (open: boolean) => void;
  onChangeLiveMain: (next: number[]) => void;
  onChangeLiveEuro: (next: number[]) => void;
  onChangeLivePasteText: (next: string) => void;
  onChangeLiveViewFilter: (next: 'default' | 'best' | 'winners') => void;
  verifyView?: 'live' | 'target' | 'both';
  onChangeVerifyView?: React.Dispatch<React.SetStateAction<'live' | 'target' | 'both'>>;
  samplingStats?: {
    attempts: number;
    accepted: number;
    acceptRatePct: number;
  } | null;
  backtestResult?: BacktestResult | null;
  isCalibratingBacktest?: boolean;
  onCalibrateFromBacktest?: () => void;
  onOpenComparatie?: () => void;
  onOpenBacktest?: () => void;
  savedJournalEntryForTarget?: SimulationJournalEntry | null;
  onSaveSimulationStep?: (entry: SimulationJournalEntry) => void;
}

const PAGE_SIZE = 20;

export const Generator2Tab: React.FC<Generator2TabProps> = ({
  allDraws,
  cutoffDraw = null,
  nextTargetDraw = null,
  totalDrawsCount,
  config,
  generatedCombos,
  lockedIndices,
  statusMessage,
  isImpossible,
  unfilledCount,
  hasActiveExtrageriFilters,
  fixMode = true,
  onChangeConfig,
  onClearLocks,
  onClearCombos,
  onResetAll,
  onOpenNumbersModal,
  onOpenAdvancedModal,
  onOpenAdvisor,
  onImportFromExtrageri,
  onSendToExtrageri,
  onGenerate,
  onToggleLock,
  onRegenerateOne,
  autoStopOnTarget = false,
  stopTargets = ['5+2', '5+1', '5+0', '4+2'],
  isHuntingTarget = false,
  huntStats,
  onToggleAutoStopOnTarget,
  onToggleStopTarget,
  onStartTargetHunt,
  onStopTargetHunt,
  revealTarget,
  onToggleRevealTarget,
  isLiveCheckOpen,
  liveMain,
  liveEuro,
  livePasteText,
  liveViewFilter,
  onChangeLiveCheckOpen,
  onChangeLiveMain,
  onChangeLiveEuro,
  onChangeLivePasteText,
  onChangeLiveViewFilter,
  verifyView: verifyViewProp,
  onChangeVerifyView,
  samplingStats = null,
  backtestResult = null,
  isCalibratingBacktest = false,
  onCalibrateFromBacktest,
  onOpenComparatie,
  onOpenBacktest,
  savedJournalEntryForTarget = null,
  onSaveSimulationStep,
}) => {
  const [copied, setCopied] = useState(false);
  const [stepSavedFlash, setStepSavedFlash] = useState(false);
  const stepSavedTimerRef = useRef<number | null>(null);
  const [copiedCardIdx, setCopiedCardIdx] = useState<number | null>(null);
  const [genFeedbackFlash, setGenFeedbackFlash] = useState(false);
  const genFeedbackTimerRef = useRef<number | null>(null);
  const [exportFormat, setExportFormat] = useState<ComboExportFormat>('detailed');
  const [isControlsCollapsed, setIsControlsCollapsed] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmQuickResetOpen, setConfirmQuickResetOpen] = useState(false);
  const [showBatchDetails, setShowBatchDetails] = useState(false);
  const [isLivePaneCollapsed, setIsLivePaneCollapsed] = useState(false);
  const [isVerifyPanelCollapsed, setIsVerifyPanelCollapsed] = useState(false);
  const [infoModalPayload, setInfoModalPayload] = useState<DrawLabelInfoPayload | null>(null);
  const [localVerifyView, setLocalVerifyView] = useState<'live' | 'target' | 'both'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? 'both' : 'live'
  );
  const verifyView = verifyViewProp ?? localVerifyView;
  const setVerifyView = onChangeVerifyView ?? setLocalVerifyView;
  const [selectedVerifyPanel, setSelectedVerifyPanel] = useState<'live' | 'target'>(() =>
    nextTargetDraw ? 'target' : 'live'
  );
  const [sortSource, setSortSource] = useState<'live' | 'target'>(() =>
    nextTargetDraw ? 'target' : 'live'
  );
  const [liveSortMode, setLiveSortMode] = useState<'default' | 'best' | 'winners'>(
    liveViewFilter
  );
  const [targetSortMode, setTargetSortMode] = useState<'default' | 'best' | 'winners'>(
    nextTargetDraw ? liveViewFilter : 'default'
  );
  const hasTargetDraw = Boolean(nextTargetDraw);
  const prevHasTargetRef = useRef<boolean>(hasTargetDraw);
  useEffect(() => {
    if (hasTargetDraw && !prevHasTargetRef.current) {
      setSelectedVerifyPanel('target');
      setSortSource('target');
      onChangeLiveViewFilter(targetSortMode);
    } else if (!hasTargetDraw && prevHasTargetRef.current) {
      setSelectedVerifyPanel('live');
      setSortSource('live');
      onChangeLiveViewFilter(liveSortMode);
    }
    prevHasTargetRef.current = hasTargetDraw;
  }, [hasTargetDraw, liveSortMode, targetSortMode, onChangeLiveViewFilter]);
  const [importFeedback, setImportFeedback] = useState<'idle' | 'imported' | 'empty'>('idle');
  const importTimerRef = useRef<number | null>(null);
  const copyCardTimerRef = useRef<number | null>(null);
  const rememberedPosRef = useRef<PositionalFilters>(
    normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS)
  );
  const variantsTopRef = useRef<HTMLDivElement | null>(null);
  const varScrollRef = useRef<HTMLDivElement | null>(null);
  const [varScrollEdges, setVarScrollEdges] = useState({ left: false, right: false });
  const liveModalBodyRef = useRef<HTMLDivElement | null>(null);
  const liveMainSectionRef = useRef<HTMLDivElement | null>(null);
  const liveEuroSectionRef = useRef<HTMLDivElement | null>(null);
  const pendingLiveScrollRef = useRef<'main' | 'euro' | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const handleChangePage = (nextPage: number) => {
    setCurrentPage(nextPage);
    if (variantsTopRef.current) {
      const rect = variantsTopRef.current.getBoundingClientRect();
      const minTop =
        window.innerWidth >= 1024 ? 130 : window.innerWidth >= 768 ? 256 : 234;
      if (rect.top < minTop || rect.top > window.innerHeight * 0.6) {
        variantsTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  // Reset to page 1 when generated batch or active panel's sort filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [generatedCombos, sortSource, liveSortMode, targetSortMode]);

  useEffect(() => {
    return () => {
      if (stepSavedTimerRef.current !== null) {
        window.clearTimeout(stepSavedTimerRef.current);
      }
    };
  }, []);

  const updateVarScrollEdges = useCallback(() => {
    const el = varScrollRef.current;
    if (!el) return;
    setVarScrollEdges({
      left: el.scrollLeft > 2,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
    });
  }, []);

  const ensureActiveVarVisible = useCallback(() => {
    const container = varScrollRef.current;
    if (!container) return;
    const activeBtn = container.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!activeBtn) {
      updateVarScrollEdges();
      return;
    }
    const cRect = container.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    const pad = 4;
    if (bRect.left < cRect.left + pad) {
      container.scrollLeft -= cRect.left + pad - bRect.left;
    } else if (bRect.right > cRect.right - pad) {
      container.scrollLeft += bRect.right - (cRect.right - pad);
    }
    updateVarScrollEdges();
  }, [updateVarScrollEdges]);

  const isSimActive = Boolean(nextTargetDraw);
  const lastVarWidthRef = useRef<number>(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(ensureActiveVarVisible);
    return () => window.cancelAnimationFrame(raf);
  }, [ensureActiveVarVisible, config.generateMode, config.count, isSimActive]);

  useEffect(() => {
    const el = varScrollRef.current;
    if (!el) return;
    lastVarWidthRef.current = el.clientWidth;
    const onResize = () => {
      if (el.clientWidth !== lastVarWidthRef.current) {
        lastVarWidthRef.current = el.clientWidth;
        ensureActiveVarVisible();
      } else {
        updateVarScrollEdges();
      }
    };
    window.addEventListener('resize', onResize);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    observer?.observe(el);
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [ensureActiveVarVisible, updateVarScrollEdges]);

  const formatLiveText = (mains: number[], euros: number[]): string => {
    const left = mains.join(' ');
    const right = euros.join(' ');
    if (left && right) return `${left} + ${right}`;
    if (left) return left;
    return right ? `+ ${right}` : '';
  };

  const handleToggleLiveMain = (num: number) => {
    const next = liveMain.includes(num)
      ? liveMain.filter((x) => x !== num)
      : liveMain.length < 5
        ? [...liveMain, num].sort((a, b) => a - b)
        : liveMain;
    if (next !== liveMain) {
      onChangeLiveMain(next);
      onChangeLivePasteText(formatLiveText(next, liveEuro));
    }
  };

  const handleToggleLiveEuro = (num: number) => {
    const next = liveEuro.includes(num)
      ? liveEuro.filter((x) => x !== num)
      : liveEuro.length < 2
        ? [...liveEuro, num].sort((a, b) => a - b)
        : liveEuro;
    if (next !== liveEuro) {
      onChangeLiveEuro(next);
      onChangeLivePasteText(formatLiveText(liveMain, next));
    }
  };

  const handleLivePasteChange = (raw: string) => {
    onChangeLivePasteText(raw);
    const parsed = parseLiveDrawInput(raw);
    onChangeLiveMain(parsed.main);
    onChangeLiveEuro(parsed.euro);
  };

  const handleClearLive = () => {
    onChangeLiveMain([]);
    onChangeLiveEuro([]);
    onChangeLivePasteText('');
    setLiveSortMode('default');
    onChangeLiveViewFilter('default');
    setIsLivePaneCollapsed(false);
    setIsVerifyPanelCollapsed(false);
    setSortSource(nextTargetDraw ? 'target' : 'live');
  };

  const latestDrawForLive = allDraws[0] ?? null;
  const matchedLiveDrawIndex = useMemo(() => {
    if (liveMain.length !== 5 || liveEuro.length !== 2) return -1;
    const sortedMain = [...liveMain].sort((a, b) => a - b);
    const sortedEuro = [...liveEuro].sort((a, b) => a - b);
    return allDraws.findIndex((d) => {
      const dm = [...d.mainNumbers].sort((a, b) => a - b);
      const de = [...d.euroNumbers].sort((a, b) => a - b);
      return (
        dm.length === 5 &&
        de.length === 2 &&
        sortedMain.every((n, i) => n === dm[i]) &&
        sortedEuro.every((n, i) => n === de[i])
      );
    });
  }, [allDraws, liveMain, liveEuro]);

  const matchedLiveDraw =
    matchedLiveDrawIndex >= 0 ? allDraws[matchedLiveDrawIndex] ?? null : null;
  const isLatestLoadedInLive = matchedLiveDrawIndex === 0;

  const handleSelectLiveDraw = useCallback(
    (draw: Draw) => {
      const nextMain = [...draw.mainNumbers].sort((a, b) => a - b);
      const nextEuro = [...draw.euroNumbers].sort((a, b) => a - b);
      onChangeLiveMain(nextMain);
      onChangeLiveEuro(nextEuro);
      onChangeLivePasteText(formatLiveText(nextMain, nextEuro));
    },
    [onChangeLiveMain, onChangeLiveEuro, onChangeLivePasteText]
  );

  const handleImportLatestToLive = () => {
    if (!latestDrawForLive) return;
    handleSelectLiveDraw(latestDrawForLive);
  };

  const handleSelectLiveDrawByValue = (rawVal: string) => {
    if (!rawVal || rawVal === '__custom__') return;
    const idx = Number(rawVal);
    if (!Number.isInteger(idx) || idx < 0 || idx >= allDraws.length) return;
    handleSelectLiveDraw(allDraws[idx]);
  };

  const handleStepLiveDraw = (direction: 'older' | 'newer') => {
    if (allDraws.length === 0) return;
    if (direction === 'older') {
      const nextIdx =
        matchedLiveDrawIndex < 0
          ? 0
          : Math.min(allDraws.length - 1, matchedLiveDrawIndex + 1);
      if (nextIdx !== matchedLiveDrawIndex) {
        handleSelectLiveDraw(allDraws[nextIdx]);
      }
      return;
    }
    if (matchedLiveDrawIndex <= 0) return;
    handleSelectLiveDraw(allDraws[matchedLiveDrawIndex - 1]);
  };

  const liveDrawObject: Draw | null = useMemo(() => {
    if (liveMain.length !== 5 || liveEuro.length !== 2) return null;
    if (matchedLiveDraw) {
      return matchedLiveDraw;
    }
    return {
      date: 'Live',
      year: latestDrawForLive?.year ?? new Date().getFullYear(),
      mainNumbers: [...liveMain].sort((a, b) => a - b),
      euroNumbers: [...liveEuro].sort((a, b) => a - b),
    };
  }, [liveMain, liveEuro, matchedLiveDraw, latestDrawForLive]);

  const liveDrawNumber =
    matchedLiveDrawIndex >= 0
      ? allDraws.length - matchedLiveDrawIndex
      : undefined;

  const renderLiveDrawPicker = (compact = false) => {
    if (allDraws.length === 0) return null;
    const isMatched = matchedLiveDrawIndex >= 0;
    const hasCustom =
      !isMatched && (liveMain.length > 0 || liveEuro.length > 0);
    const selectValue = isMatched
      ? String(matchedLiveDrawIndex)
      : hasCustom
        ? '__custom__'
        : '';
    const disableOlder =
      isMatched && matchedLiveDrawIndex >= allDraws.length - 1;
    const disableNewer = !isMatched || matchedLiveDrawIndex <= 0;
    const controlHeight = compact ? 'h-[34px] sm:h-[32px]' : 'h-[40px]';
    const stepSize = compact ? 'w-[34px] sm:w-[32px]' : 'w-[40px]';

    const btnBase = `${controlHeight} ${stepSize} rounded-xl border inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2`;
    const btnTone = isMatched
      ? 'border-emerald-500/45 bg-emerald-50/80 hover:bg-emerald-100/90 dark:border-emerald-400/40 dark:bg-emerald-950/35 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 focus-visible:ring-emerald-500'
      : 'border-slate-300 dark:border-[#2a3b58] bg-white/90 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 focus-visible:ring-sky-500';

    return (
      <div
        className="flex items-center gap-1.5 min-w-0 w-full"
        aria-label="Selector extragere din istoric pentru verificare live"
      >
        <button
          type="button"
          disabled={disableOlder}
          onClick={() => handleStepLiveDraw('older')}
          title={
            isMatched
              ? 'Extragerea anterioară (mai veche)'
              : 'Încarcă ultima extragere din istoric'
          }
          aria-label={
            isMatched
              ? 'Extragerea anterioară (mai veche)'
              : 'Încarcă ultima extragere din istoric'
          }
          className={`${btnBase} ${btnTone}`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="relative flex-1 min-w-0">
          <select
            aria-label="Alege extragerea din istoric pentru verificare live"
            value={selectValue}
            onChange={(e) => handleSelectLiveDrawByValue(e.target.value)}
            className={`w-full ${controlHeight} appearance-none rounded-xl border pl-2.5 sm:pl-3 pr-8 text-[12px] sm:text-[13px] font-mono-num font-semibold focus-visible:outline-none focus-visible:ring-2 truncate cursor-pointer transition-colors ${
              isMatched
                ? 'border-emerald-500/50 dark:border-emerald-400/45 bg-emerald-50/75 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-100 focus-visible:ring-emerald-500'
                : 'border-slate-300 dark:border-[#2a3b58] bg-slate-50/90 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100 focus-visible:ring-sky-500'
            }`}
          >
            {!isMatched && !hasCustom && (
              <option
                value=""
                className="bg-white text-slate-900 dark:bg-[#131c2e] dark:text-slate-100"
              >
                Alege din istoric ({allDraws.length})…
              </option>
            )}
            {hasCustom && (
              <option
                value="__custom__"
                className="bg-white text-slate-900 dark:bg-[#131c2e] dark:text-slate-100"
              >
                Selecție manuală (Live)
              </option>
            )}
            {allDraws.map((d, idx) => {
              const drawNo = allDraws.length - idx;
              const suffix =
                idx === 0 ? ' · Ultima' : idx === 1 ? ' · Penultima' : '';
              return (
                <option
                  key={`${drawNo}-${d.date}`}
                  value={String(idx)}
                  className="bg-white text-slate-900 dark:bg-[#131c2e] dark:text-slate-100"
                >
                  #{drawNo} · {d.date}
                  {suffix}
                </option>
              );
            })}
          </select>
          <ChevronDown
            aria-hidden="true"
            className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 ${
              isMatched
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          />
        </div>

        <button
          type="button"
          disabled={disableNewer}
          onClick={() => handleStepLiveDraw('newer')}
          title="Extragerea următoare (mai nouă)"
          aria-label="Extragerea următoare (mai nouă)"
          className={`${btnBase} ${btnTone}`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const scrollToLiveSection = (section: 'main' | 'euro') => {
    const container = liveModalBodyRef.current;
    const target =
      section === 'main' ? liveMainSectionRef.current : liveEuroSectionRef.current;
    if (!container || !target) return;
    const top =
      target.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      10;
    container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const openLiveModalAt = (section?: 'main' | 'euro') => {
    if (section) {
      pendingLiveScrollRef.current = section;
    }
    onChangeLiveCheckOpen(true);
  };

  useEffect(() => {
    if (!isLiveCheckOpen || !pendingLiveScrollRef.current) return;
    const targetSection = pendingLiveScrollRef.current;
    pendingLiveScrollRef.current = null;
    const raf = window.requestAnimationFrame(() => {
      scrollToLiveSection(targetSection);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isLiveCheckOpen]);

  const targetCompatibility = useMemo(() => {
    if (!nextTargetDraw) return null;
    return checkSimulationTargetCompatibility(
      config,
      allDraws,
      nextTargetDraw,
      stopTargets
    );
  }, [config, allDraws, nextTargetDraw, stopTargets]);

  const historicalMatches = useMemo(
    () => countGenerator2HistoricalMatches(config, allDraws),
    [config, allDraws]
  );

  const historicalPercent =
    allDraws.length > 0
      ? ((historicalMatches / allDraws.length) * 100).toFixed(1)
      : '0.0';

  const perCardOverlaps = useMemo(
    () => getCombosMaxHistoricalOverlaps(generatedCombos, allDraws),
    [generatedCombos, allDraws]
  );

  const batchSummary = useMemo(() => {
    const mainSet = new Set<number>();
    const euroSet = new Set<number>();
    for (const c of generatedCombos) {
      for (const n of c.mainNumbers) mainSet.add(n);
      for (const e of c.euroNumbers) euroSet.add(e);
    }
    let maxHistOverlap = 0;
    let maxHistOverlapCount = 0;
    for (const ov of perCardOverlaps) {
      if (ov > maxHistOverlap) {
        maxHistOverlap = ov;
        maxHistOverlapCount = 1;
      } else if (ov === maxHistOverlap && ov > 0) {
        maxHistOverlapCount++;
      }
    }
    return {
      uniqueMainCount: mainSet.size,
      uniqueEuroCount: euroSet.size,
      maxHistOverlap,
      maxHistOverlapCount,
    };
  }, [generatedCombos, perCardOverlaps]);

  const hasLiveSelection = liveMain.length > 0 || liveEuro.length > 0;
  const showLiveControls = !nextTargetDraw || hasLiveSelection || isLiveCheckOpen;
  const hasUnifiedVerifyPanel = hasLiveSelection && Boolean(nextTargetDraw);
  const effectiveVerifyView: 'live' | 'target' | 'both' = hasUnifiedVerifyPanel
    ? verifyView
    : hasLiveSelection
      ? 'live'
      : 'target';
  const activeGeneratePanel: 'live' | 'target' | 'default' = hasUnifiedVerifyPanel
    ? effectiveVerifyView === 'live'
      ? 'live'
      : effectiveVerifyView === 'target'
        ? 'target'
        : selectedVerifyPanel
    : nextTargetDraw && autoStopOnTarget
      ? 'target'
      : hasLiveSelection
        ? 'live'
        : 'default';
  const isTargetGenerateMode = activeGeneratePanel === 'target' && Boolean(nextTargetDraw);
  const isLiveGenerateMode = activeGeneratePanel === 'live';

  const handleSelectVerifyPanel = useCallback(
    (panel: 'live' | 'target') => {
      setSelectedVerifyPanel(panel);
      const nextSortSource: 'live' | 'target' =
        panel === 'target' && !nextTargetDraw ? 'live' : panel;
      if (sortSource !== nextSortSource) {
        setSortSource(nextSortSource);
        onChangeLiveViewFilter(nextSortSource === 'target' ? targetSortMode : liveSortMode);
      }
      if (panel === 'target' && nextTargetDraw) {
        if (!isHuntingTarget && !autoStopOnTarget && onToggleAutoStopOnTarget) {
          onToggleAutoStopOnTarget(true);
        }
      } else if (panel === 'live') {
        if (!isHuntingTarget && autoStopOnTarget && onToggleAutoStopOnTarget) {
          onToggleAutoStopOnTarget(false);
        }
      }
    },
    [
      sortSource,
      targetSortMode,
      liveSortMode,
      onChangeLiveViewFilter,
      nextTargetDraw,
      autoStopOnTarget,
      onToggleAutoStopOnTarget,
      isHuntingTarget,
    ]
  );

  useEffect(() => {
    return () => {
      if (genFeedbackTimerRef.current !== null) {
        window.clearTimeout(genFeedbackTimerRef.current);
      }
    };
  }, []);

  const handlePrimaryGenerate = useCallback(() => {
    const wasHunting = isHuntingTarget;
    if (isHuntingTarget) {
      onGenerate();
    } else if (isTargetGenerateMode) {
      onGenerate('target');
    } else {
      onGenerate('normal');
    }
    if (!wasHunting) {
      setGenFeedbackFlash(true);
      if (genFeedbackTimerRef.current !== null) {
        window.clearTimeout(genFeedbackTimerRef.current);
      }
      genFeedbackTimerRef.current = window.setTimeout(() => {
        setGenFeedbackFlash(false);
      }, 3600);
    }
  }, [isHuntingTarget, isTargetGenerateMode, onGenerate]);

  const handleScrollToVariants = useCallback(() => {
    variantsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSendTargetToLive = useCallback(() => {
    if (!nextTargetDraw) return;
    const mains = [...nextTargetDraw.mainNumbers].sort((a, b) => a - b);
    const euros = [...nextTargetDraw.euroNumbers].sort((a, b) => a - b);
    onChangeLiveMain(mains);
    onChangeLiveEuro(euros);
    onChangeLivePasteText(formatLiveText(mains, euros));
    setLiveSortMode('default');
    setSortSource(nextTargetDraw ? 'target' : 'live');
    onChangeLiveViewFilter(nextTargetDraw ? targetSortMode : 'default');
    setVerifyView((prev) => (prev === 'both' ? 'both' : 'live'));
    setSelectedVerifyPanel('live');
    onChangeLiveCheckOpen(true);
  }, [
    nextTargetDraw,
    onChangeLiveMain,
    onChangeLiveEuro,
    onChangeLivePasteText,
    onChangeLiveViewFilter,
    onChangeLiveCheckOpen,
    targetSortMode,
  ]);

  const liveMatrixStats = useMemo(() => {
    const freq = Array<number>(51).fill(0);
    const lastSeen = Array<number>(51).fill(Infinity);
    const euroFreq = Array<number>(13).fill(0);
    const euroLastSeen = Array<number>(13).fill(Infinity);
    allDraws.forEach((d, idx) => {
      d.mainNumbers.forEach((n) => {
        if (n >= 1 && n <= 50) {
          freq[n]++;
          if (lastSeen[n] === Infinity) lastSeen[n] = idx;
        }
      });
      d.euroNumbers.forEach((e) => {
        if (e >= 1 && e <= 12) {
          euroFreq[e]++;
          if (euroLastSeen[e] === Infinity) euroLastSeen[e] = idx;
        }
      });
    });
    return { freq, lastSeen, euroFreq, euroLastSeen };
  }, [allDraws]);

  const liveEvalResult = useMemo(() => {
    if (!hasLiveSelection || generatedCombos.length === 0) return null;
    return evaluateLiveSelectionAgainstCombos(generatedCombos, liveMain, liveEuro);
  }, [hasLiveSelection, generatedCombos, liveMain, liveEuro]);

  const targetEvalResult = useMemo(() => {
    if (!nextTargetDraw || generatedCombos.length === 0) return null;
    return evaluateLiveSelectionAgainstCombos(
      generatedCombos,
      nextTargetDraw.mainNumbers,
      nextTargetDraw.euroNumbers
    );
  }, [nextTargetDraw, generatedCombos]);

  const effectiveSortSource: 'live' | 'target' =
    sortSource === 'live' && hasLiveSelection && liveEvalResult
      ? 'live'
      : nextTargetDraw && targetEvalResult
        ? 'target'
        : hasLiveSelection && liveEvalResult
          ? 'live'
          : nextTargetDraw
            ? 'target'
            : 'live';

  const activeViewFilter: 'default' | 'best' | 'winners' =
    effectiveSortSource === 'target' ? targetSortMode : liveSortMode;

  const getSortBtnClass = (
    panel: 'live' | 'target',
    mode: 'default' | 'best' | 'winners',
    size: 'sm' | 'md' = 'sm'
  ) => {
    const savedMode = panel === 'target' ? targetSortMode : liveSortMode;
    const isSelected = savedMode === mode;
    const isPanelActive = effectiveSortSource === panel;
    const base =
      size === 'sm'
        ? 'min-h-[28px] px-2 rounded-lg text-[11px] min-[390px]:text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer'
        : 'min-h-[30px] px-1 min-[390px]:px-2 rounded-lg text-[11px] min-[390px]:text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer';
    if (!isSelected) {
      return `${base} text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200`;
    }
    if (isPanelActive) {
      return panel === 'target'
        ? `${base} bg-amber-600 text-white shadow-xs`
        : `${base} bg-emerald-600 text-white shadow-xs`;
    }
    return panel === 'target'
      ? `${base} border border-amber-500/55 bg-amber-500/15 text-amber-800 dark:text-amber-300`
      : `${base} border border-emerald-500/55 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300`;
  };

  const handleSelectSort = (
    source: 'live' | 'target',
    mode: 'default' | 'best' | 'winners'
  ) => {
    if (source === 'target') {
      setTargetSortMode(mode);
    } else {
      setLiveSortMode(mode);
    }
    setSortSource(source);
    setSelectedVerifyPanel(source);
    if (source === 'live') {
      if (!isHuntingTarget && autoStopOnTarget && onToggleAutoStopOnTarget) {
        onToggleAutoStopOnTarget(false);
      }
    }
    onChangeLiveViewFilter(mode);
  };

  const displayItems = useMemo(() => {
    const base = generatedCombos.map((combo, originalIdx) => ({
      combo,
      originalIdx,
      liveEval: liveEvalResult ? liveEvalResult.evaluations[originalIdx] : null,
      targetEval: targetEvalResult ? targetEvalResult.evaluations[originalIdx] : null,
    }));
    const activeResult =
      effectiveSortSource === 'target' ? targetEvalResult : liveEvalResult;
    if (!activeResult || activeViewFilter === 'default') {
      return base;
    }
    const getEval = (item: (typeof base)[number]) =>
      effectiveSortSource === 'target' ? item.targetEval : item.liveEval;
    const filtered =
      activeViewFilter === 'winners'
        ? base.filter((item) => {
            const ev = getEval(item);
            if (!ev) return false;
            if (activeResult.isCompleteDraw) return ev.tier !== null;
            return ev.mainMatches + ev.euroMatches >= 1;
          })
        : base;
    return [...filtered].sort((a, b) => {
      const ea = getEval(a);
      const eb = getEval(b);
      const sa = ea ? ea.mainMatches * 10 + ea.euroMatches : 0;
      const sb = eb ? eb.mainMatches * 10 + eb.euroMatches : 0;
      return sb - sa || a.originalIdx - b.originalIdx;
    });
  }, [generatedCombos, liveEvalResult, targetEvalResult, effectiveSortSource, activeViewFilter]);

  const totalPages = Math.max(1, Math.ceil(displayItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const visibleItems = useMemo(
    () => displayItems.slice(pageStart, pageStart + PAGE_SIZE),
    [displayItems, pageStart]
  );

  const targetEvals = useMemo(() => {
    if (!nextTargetDraw) return [];
    return generatedCombos.map((c) => evaluateComboAgainstTarget(c, nextTargetDraw));
  }, [generatedCombos, nextTargetDraw]);

  const bestTargetEval = useMemo(() => {
    if (targetEvals.length === 0) return null;
    let best = targetEvals[0];
    for (let i = 1; i < targetEvals.length; i++) {
      const cur = targetEvals[i];
      if (
        cur.mainMatches * 10 + cur.euroMatches >
        best.mainMatches * 10 + best.euroMatches
      ) {
        best = cur;
      }
    }
    return best;
  }, [targetEvals]);

  const activeChips = useMemo(
    () => getGenerator2ActiveChips(config),
    [config]
  );

  const handleSaveCurrentSimulationStep = useCallback(() => {
    if (!onSaveSimulationStep || !cutoffDraw || !nextTargetDraw) return;
    const filterMatchedTarget =
      countGenerator2HistoricalMatches(config, [nextTargetDraw]) > 0;
    const cutoffDrawNo = allDraws.length;
    const targetDrawNo = cutoffDrawNo + 1;
    const rulesSummary =
      activeChips.length > 0
        ? activeChips
            .slice(0, 6)
            .map((c) => c.label)
            .join(' · ') + (activeChips.length > 6 ? ` (+${activeChips.length - 6})` : '')
        : 'Fără filtre active';

    const entry: SimulationJournalEntry = {
      id: `sim-${nextTargetDraw.date}`,
      cutoffDate: cutoffDraw.date,
      cutoffDrawNo,
      targetDate: nextTargetDraw.date,
      targetDrawNo,
      variantCount: generatedCombos.length,
      filterMatchedTarget,
      bestPattern: targetEvalResult ? targetEvalResult.bestPattern : null,
      bestTier: targetEvalResult ? targetEvalResult.bestTier : null,
      bestCount: targetEvalResult ? targetEvalResult.bestCount : 0,
      prizesCount: targetEvalResult ? targetEvalResult.winningCount : 0,
      rulesSummary,
      savedAt: new Date().toISOString(),
    };

    onSaveSimulationStep(entry);
    setStepSavedFlash(true);
    if (stepSavedTimerRef.current !== null) {
      window.clearTimeout(stepSavedTimerRef.current);
    }
    stepSavedTimerRef.current = window.setTimeout(() => {
      setStepSavedFlash(false);
    }, 2200);
  }, [
    activeChips,
    allDraws.length,
    config,
    cutoffDraw,
    generatedCombos.length,
    nextTargetDraw,
    onSaveSimulationStep,
    targetEvalResult,
  ]);

  const canInlineToggleLine4Exact = useMemo(
    () => parseDigitDiffs(config.searchLine4).length >= 2,
    [config.searchLine4]
  );
  const canInlineToggleAbsExact = useMemo(
    () => parseAbsValues(config.searchAbs ?? '').length >= 2,
    [config.searchAbs]
  );

  const hasSyncableToExtrageri = useMemo(
    () => hasGenerator2ExtrageriSyncableRules(config),
    [config]
  );

  const currentSummarySignature = useMemo(
    () => summarizeGenerator2Config(config),
    [config]
  );

  const advancedActiveCount = useMemo(
    () => getActiveRuleEntries(config.advancedRules).length,
    [config.advancedRules]
  );

  const selectorActiveCount = useMemo(() => {
    let count = 0;
    if (parsePoolNumbers(config.searchNumber).length > 0) count++;
    if (parseEuroNumbers(config.searchEuro).length > 0) count++;
    if (parseDigitDiffs(config.searchLine1).length > 0) count++;
    if (parseDigitDiffs(config.searchEuroLine1).length > 0) count++;
    if (parseLine2MainDiffs(config.searchLine2).length > 0) count++;
    if (parseLine2EuroDiffs(config.searchEuroLine2).length > 0) count++;
    if (parseDigitDiffs(config.searchLine3).length > 0) count++;
    if (parseDigitDiffs(config.searchLine4).length > 0) count++;
    if (parseAbsValues(config.searchAbs ?? '').length > 0) count++;
    if (hasActiveHeaderQuickFilters(config.headerFilters)) {
      const hf = config.headerFilters;
      if (hf.piEvenCounts.length > 0) count++;
      if (hf.halvesLowCounts.length > 0) count++;
      if (hf.culoriCounts.length > 0) count++;
      if (hf.ppCounts.length > 0) count++;
      if (hf.piCounts.length > 0) count++;
      if (hf.ipCounts.length > 0) count++;
      if (hf.iiCounts.length > 0) count++;
      if (hf.l1Sums.length > 0) count++;
      if (hf.l2Sums.length > 0) count++;
      if (hf.l3Sums.length > 0) count++;
      if (hf.l1Uniques.length > 0) count++;
      if (hf.l2Uniques.length > 0) count++;
      if (hf.l3Uniques.length > 0) count++;
      if (hf.bDigitSums.length > 0) count++;
    }
    if (hasActivePositionalFilters(config.posFilters)) {
      const pf = config.posFilters;
      if (pf.main.some((v) => v !== null)) count++;
      if (pf.euro.some((v) => v !== null)) count++;
      if (pf.line1.some((v) => v !== null)) count++;
      if (pf.euroLine1.some((v) => v !== null)) count++;
      if (pf.line2.some((v) => v !== null)) count++;
      if (pf.euroLine2.some((v) => v !== null)) count++;
      if (pf.line3.some((v) => v !== null)) count++;
    }
    return count;
  }, [config]);

  const targetSearchedNums = useMemo(
    () => parsePoolNumbers(config.searchNumber),
    [config.searchNumber]
  );
  const targetSearchedEuros = useMemo(
    () => parseEuroNumbers(config.searchEuro),
    [config.searchEuro]
  );
  const targetSearchedLine1 = useMemo(
    () => parseDigitDiffs(config.searchLine1),
    [config.searchLine1]
  );
  const targetSearchedEuroLine1 = useMemo(
    () => parseDigitDiffs(config.searchEuroLine1),
    [config.searchEuroLine1]
  );
  const targetSearchedLine2 = useMemo(
    () => parseLine2MainDiffs(config.searchLine2),
    [config.searchLine2]
  );
  const targetSearchedEuroLine2 = useMemo(
    () => parseLine2EuroDiffs(config.searchEuroLine2),
    [config.searchEuroLine2]
  );
  const targetSearchedLine3 = useMemo(
    () => parseDigitDiffs(config.searchLine3),
    [config.searchLine3]
  );
  const targetSearchedLine4 = useMemo(
    () => parseDigitDiffs(config.searchLine4),
    [config.searchLine4]
  );
  const targetSearchedAbs = useMemo(
    () => parseAbsValues(config.searchAbs ?? ''),
    [config.searchAbs]
  );

  const targetParityCategoryCounts = useMemo<Partial<Record<ParityCategory, number[]>>>(
    () => ({
      PP: config.headerFilters.ppCounts,
      PI: config.headerFilters.piCounts,
      IP: config.headerFilters.ipCounts,
      II: config.headerFilters.iiCounts,
    }),
    [
      config.headerFilters.ppCounts,
      config.headerFilters.piCounts,
      config.headerFilters.ipCounts,
      config.headerFilters.iiCounts,
    ]
  );

  const updateTargetFieldMemory = useCallback(
    (
      field: keyof PositionalFilters,
      nextValues: number[],
      index: number,
      value: number,
      added: boolean
    ) => {
      const cur = rememberedPosRef.current[field];
      const nextSlots = updateClickedPositionalSlot(
        cur,
        index,
        value,
        added,
        nextValues
      );
      rememberedPosRef.current = {
        ...rememberedPosRef.current,
        [field]: nextSlots,
      };
    },
    []
  );

  const toggleTargetFixSlot = useCallback(
    (field: keyof PositionalFilters, index: number, value: number) => {
      const arr = [...config.posFilters[field]];
      if (index < 0 || index >= arr.length) return;
      arr[index] = arr[index] === value ? null : value;
      const nextPos = normalizePositionalFilters({ ...config.posFilters, [field]: arr });
      rememberedPosRef.current = {
        ...rememberedPosRef.current,
        [field]: nextPos[field],
      };
      onChangeConfig({ ...config, posFilters: nextPos });
    },
    [config, onChangeConfig]
  );

  const handleTargetSelectNumber = useCallback(
    (num: number, idx: number) => {
      const hasPos = config.posFilters.main.some((v) => v !== null);
      if (hasPos || (targetSearchedNums.length === 0 && fixMode)) {
        toggleTargetFixSlot('main', idx, num);
        return;
      }
      const already = targetSearchedNums.includes(num);
      const next = already
        ? targetSearchedNums.filter((n) => n !== num)
        : [...targetSearchedNums, num].sort((a, b) => a - b);
      updateTargetFieldMemory('main', next, idx, num, !already);
      onChangeConfig({
        ...config,
        searchNumber: next.join(', '),
        searchMatchMode: adjustMainModeForCount(next.length, config.searchMatchMode),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedNums, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectEuroNumber = useCallback(
    (num: number, idx: number) => {
      const hasPos = config.posFilters.euro.some((v) => v !== null);
      if (hasPos || (targetSearchedEuros.length === 0 && fixMode)) {
        toggleTargetFixSlot('euro', idx, num);
        return;
      }
      const already = targetSearchedEuros.includes(num);
      const next = already
        ? targetSearchedEuros.filter((n) => n !== num)
        : [...targetSearchedEuros, num].sort((a, b) => a - b);
      updateTargetFieldMemory('euro', next, idx, num, !already);
      onChangeConfig({
        ...config,
        searchEuro: next.join(', '),
        euroMatchMode: adjustEuroModeForCount(next.length, config.euroMatchMode),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedEuros, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectLine1Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.line1.some((v) => v !== null);
      if (hasPos || (targetSearchedLine1.length === 0 && fixMode)) {
        toggleTargetFixSlot('line1', idx, diff);
        return;
      }
      const already = targetSearchedLine1.includes(diff);
      const next = already
        ? targetSearchedLine1.filter((d) => d !== diff)
        : [...targetSearchedLine1, diff].sort((a, b) => a - b);
      updateTargetFieldMemory('line1', next, idx, diff, !already);
      onChangeConfig({
        ...config,
        searchLine1: next.join(', '),
        line1MatchMode: adjustMainModeForCount(next.length, config.line1MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedLine1, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectEuroLine1Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.euroLine1.some((v) => v !== null);
      if (hasPos || (targetSearchedEuroLine1.length === 0 && fixMode)) {
        toggleTargetFixSlot('euroLine1', idx, diff);
        return;
      }
      const already = targetSearchedEuroLine1.includes(diff);
      const next = already
        ? targetSearchedEuroLine1.filter((d) => d !== diff)
        : [...targetSearchedEuroLine1, diff].sort((a, b) => a - b);
      updateTargetFieldMemory('euroLine1', next, idx, diff, !already);
      onChangeConfig({
        ...config,
        searchEuroLine1: next.join(', '),
        euroLine1MatchMode: adjustEuroModeForCount(next.length, config.euroLine1MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedEuroLine1, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectLine2Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.line2.some((v) => v !== null);
      if (hasPos || (targetSearchedLine2.length === 0 && fixMode)) {
        toggleTargetFixSlot('line2', idx, diff);
        return;
      }
      const already = targetSearchedLine2.includes(diff);
      const next = already
        ? targetSearchedLine2.filter((d) => d !== diff)
        : [...targetSearchedLine2, diff].sort((a, b) => a - b);
      updateTargetFieldMemory('line2', next, idx, diff, !already);
      onChangeConfig({
        ...config,
        searchLine2: next.join(', '),
        line2MatchMode: adjustLine2MainModeForCount(next.length, config.line2MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedLine2, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectEuroLine2Diff = useCallback(
    (diff: number) => {
      const hasPos = config.posFilters.euroLine2.some((v) => v !== null);
      if (hasPos || (targetSearchedEuroLine2.length === 0 && fixMode)) {
        toggleTargetFixSlot('euroLine2', 0, diff);
        return;
      }
      const already = targetSearchedEuroLine2.includes(diff);
      const next = already
        ? targetSearchedEuroLine2.filter((d) => d !== diff)
        : [...targetSearchedEuroLine2, diff].sort((a, b) => a - b);
      updateTargetFieldMemory('euroLine2', next, 0, diff, !already);
      onChangeConfig({
        ...config,
        searchEuroLine2: next.join(', '),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedEuroLine2, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectLine3Diff = useCallback(
    (diff: number, idx: number) => {
      const hasPos = config.posFilters.line3.some((v) => v !== null);
      if (hasPos || (targetSearchedLine3.length === 0 && fixMode)) {
        toggleTargetFixSlot('line3', idx, diff);
        return;
      }
      const already = targetSearchedLine3.includes(diff);
      const next = already
        ? targetSearchedLine3.filter((d) => d !== diff)
        : [...targetSearchedLine3, diff].sort((a, b) => a - b);
      updateTargetFieldMemory('line3', next, idx, diff, !already);
      onChangeConfig({
        ...config,
        searchLine3: next.join(', '),
        line3MatchMode: adjustLine2MainModeForCount(next.length, config.line3MatchMode),
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedLine3, toggleTargetFixSlot, updateTargetFieldMemory]
  );

  const handleTargetSelectLine4Digit = useCallback(
    (digit: number, drawPresentDigits?: number[]) => {
      const next = targetSearchedLine4.includes(digit)
        ? targetSearchedLine4.filter((d) => d !== digit)
        : [...targetSearchedLine4, digit].sort((a, b) => a - b);
      const nextExact =
        next.length === 0
          ? false
          : fixMode
            ? shouldAutoEnableLine4Exact(next, drawPresentDigits)
            : next.length >= 2 && config.line4Exact;
      onChangeConfig({
        ...config,
        searchLine4: next.join(', '),
        line4MatchMode: adjustLine4ModeForCount(next.length, config.line4MatchMode),
        line4Exact: nextExact,
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedLine4]
  );

  const handleTargetSelectAbsValue = useCallback(
    (val: number, drawPresentValues?: number[]) => {
      const next = targetSearchedAbs.includes(val)
        ? targetSearchedAbs.filter((v) => v !== val)
        : [...targetSearchedAbs, val].sort((a, b) => a - b);
      const nextExact =
        next.length === 0
          ? false
          : fixMode
            ? shouldAutoEnableLine4Exact(next, drawPresentValues)
            : next.length >= 2 && Boolean(config.absExact);
      onChangeConfig({
        ...config,
        searchAbs: next.join(', '),
        absMatchMode: adjustLine4ModeForCount(next.length, config.absMatchMode ?? 'all'),
        absExact: nextExact,
      });
    },
    [config, fixMode, onChangeConfig, targetSearchedAbs]
  );

  const toggleTargetHeaderCount = useCallback(
    (key: keyof HeaderQuickFilters, value: number) => {
      const cur = config.headerFilters[key];
      const next = cur.includes(value)
        ? cur.filter((v) => v !== value)
        : [...cur, value].sort((a, b) => a - b);
      onChangeConfig({
        ...config,
        headerFilters: { ...config.headerFilters, [key]: next },
      });
    },
    [config, onChangeConfig]
  );

  const handleTargetSelectPIEvenCount = useCallback(
    (p: number) => toggleTargetHeaderCount('piEvenCounts', p),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectHalvesLowCount = useCallback(
    (l: number) => toggleTargetHeaderCount('halvesLowCounts', l),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectCuloriCount = useCallback(
    (c: number) => toggleTargetHeaderCount('culoriCounts', c),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectParityCategoryCount = useCallback(
    (cat: ParityCategory, count: number) => {
      const keyMap: Record<ParityCategory, keyof HeaderQuickFilters> = {
        PP: 'ppCounts',
        PI: 'piCounts',
        IP: 'ipCounts',
        II: 'iiCounts',
      };
      toggleTargetHeaderCount(keyMap[cat], count);
    },
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectL1Sum = useCallback(
    (s: number) => toggleTargetHeaderCount('l1Sums', s),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectL2Sum = useCallback(
    (s: number) => toggleTargetHeaderCount('l2Sums', s),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectL3Sum = useCallback(
    (s: number) => toggleTargetHeaderCount('l3Sums', s),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectL1Unique = useCallback(
    (u: number) => toggleTargetHeaderCount('l1Uniques', u),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectL2Unique = useCallback(
    (u: number) => toggleTargetHeaderCount('l2Uniques', u),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectL3Unique = useCallback(
    (u: number) => toggleTargetHeaderCount('l3Uniques', u),
    [toggleTargetHeaderCount]
  );
  const handleTargetSelectBDigitSum = useCallback(
    (s: number) => toggleTargetHeaderCount('bDigitSums', s),
    [toggleTargetHeaderCount]
  );
  const handleTargetToggleAdvancedExactRule = useCallback(
    (key: AdvancedFilterRuleKey, value: number) => {
      const cur = config.advancedRules[key];
      const strVal = String(value);
      const nextRule =
        cur && cur.op === '=' && cur.val.trim() === strVal
          ? { ...DEFAULT_ADVANCED_RULES[key] }
          : { ...DEFAULT_ADVANCED_RULES[key], op: '=' as const, val: strVal };
      onChangeConfig({
        ...config,
        advancedRules: {
          ...config.advancedRules,
          [key]: nextRule,
        },
      });
    },
    [config, onChangeConfig]
  );

  const lockedCount = Object.keys(lockedIndices).length;
  const isModified = useMemo(() => isGenerator2Modified(config), [config]);
  const canResetRules = isModified || lockedCount > 0;
  const showConfirmReset = confirmResetOpen && canResetRules;
  const hasAnyLiveData =
    liveMain.length > 0 ||
    liveEuro.length > 0 ||
    livePasteText.trim() !== '' ||
    liveSortMode !== 'default' ||
    targetSortMode !== 'default';
  const hasCustomStopTargets =
    stopTargets.length !== DEFAULT_SIMULATION_STOP_TARGETS.length ||
    stopTargets.some((t) => !DEFAULT_SIMULATION_STOP_TARGETS.includes(t));
  const hasNonDefaultBatch =
    config.generateMode === 'all' ||
    config.count !== DEFAULT_GENERATOR2_CONFIG.count ||
    (config.maxAllVariants ?? 1000) !== 1000;
  const hasHuntActivity =
    isHuntingTarget ||
    Boolean(huntStats && (huntStats.attempts > 0 || huntStats.statusNote));
  const hasGeneratedOutput =
    generatedCombos.length > 0 || isImpossible || statusMessage.trim() !== '';
  const hasSimulationState =
    autoStopOnTarget || hasCustomStopTargets || hasHuntActivity;
  const canQuickReset =
    isModified ||
    hasAnyLiveData ||
    lockedCount > 0 ||
    hasNonDefaultBatch ||
    hasGeneratedOutput ||
    hasSimulationState;
  const showConfirmQuickReset = confirmQuickResetOpen && canQuickReset;
  const handleQuickResetAll = () => {
    setConfirmQuickResetOpen(false);
    setConfirmResetOpen(false);
    setShowBatchDetails(false);
    rememberedPosRef.current = normalizePositionalFilters(null);
    if (onResetAll) {
      onResetAll();
    } else {
      handleClearLive();
      onClearLocks?.();
      onChangeConfig(createDefaultGenerator2Config());
    }
  };
  const handleClearGeneratedList = () => {
    setCurrentPage(1);
    setShowBatchDetails(false);
    if (onClearCombos) {
      onClearCombos();
    } else {
      onClearLocks?.();
    }
  };

  const formattedExportText = useMemo(
    () => formatCombosExportText(generatedCombos, exportFormat),
    [generatedCombos, exportFormat]
  );

  const handleCopy = async () => {
    if (!generatedCombos.length) return;
    try {
      await navigator.clipboard.writeText(formattedExportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExportTxt = () => {
    if (!generatedCombos.length) return;
    const blob = new Blob([formattedExportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eurojackpot-generator-${exportFormat === 'simple' ? 'simplu-' : ''}${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyOne = async (idx: number, combo: Draw) => {
    try {
      const text = formatCombosExportText([combo], exportFormat);
      await navigator.clipboard.writeText(text);
      if (copyCardTimerRef.current !== null) {
        window.clearTimeout(copyCardTimerRef.current);
      }
      setCopiedCardIdx(idx);
      copyCardTimerRef.current = window.setTimeout(() => {
        setCopiedCardIdx(null);
        copyCardTimerRef.current = null;
      }, 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  useEffect(() => {
    return () => {
      if (importTimerRef.current !== null) {
        window.clearTimeout(importTimerRef.current);
      }
      if (copyCardTimerRef.current !== null) {
        window.clearTimeout(copyCardTimerRef.current);
      }
    };
  }, []);

  const handleImportClick = () => {
    if (importTimerRef.current !== null) {
      window.clearTimeout(importTimerRef.current);
    }
    if (hasActiveExtrageriFilters) {
      onImportFromExtrageri();
      setImportFeedback('imported');
      importTimerRef.current = window.setTimeout(() => {
        setImportFeedback('idle');
        importTimerRef.current = null;
      }, 1800);
    } else {
      setImportFeedback('empty');
      importTimerRef.current = window.setTimeout(() => {
        setImportFeedback('idle');
        importTimerRef.current = null;
      }, 2800);
    }
  };

  const totalActiveFilterCount = advancedActiveCount + selectorActiveCount;

  const renderInteractiveDrawCard = (
    draw: Draw,
    drawNumber?: number,
    accentTheme: 'default' | 'emerald' | 'amber' = 'default',
    isPanelActive = false
  ) => (
    <DrawCard
      draw={draw}
      drawNumber={drawNumber}
      accentTheme={accentTheme}
      isActive={isPanelActive}
      highlightedNumbers={targetSearchedNums}
      highlightedEuroNumbers={targetSearchedEuros}
      highlightedLine1Diffs={targetSearchedLine1}
      highlightedEuroLine1Diffs={targetSearchedEuroLine1}
      highlightedLine2Diffs={targetSearchedLine2}
      highlightedEuroLine2Diffs={targetSearchedEuroLine2}
      highlightedLine3Diffs={targetSearchedLine3}
      highlightedLine4Digits={targetSearchedLine4}
      highlightedAbsValues={targetSearchedAbs}
      highlightedMainPositions={config.posFilters.main}
      highlightedEuroPositions={config.posFilters.euro}
      highlightedLine1Positions={config.posFilters.line1}
      highlightedEuroLine1Positions={config.posFilters.euroLine1}
      highlightedLine2Positions={config.posFilters.line2}
      highlightedEuroLine2Positions={config.posFilters.euroLine2}
      highlightedLine3Positions={config.posFilters.line3}
      highlightedPIEvenCounts={config.headerFilters.piEvenCounts}
      highlightedHalvesLowCounts={config.headerFilters.halvesLowCounts}
      highlightedCuloriCounts={config.headerFilters.culoriCounts}
      highlightedParityCategoryCounts={targetParityCategoryCounts}
      highlightedL1Sums={config.headerFilters.l1Sums}
      highlightedL2Sums={config.headerFilters.l2Sums}
      highlightedL3Sums={config.headerFilters.l3Sums}
      highlightedL1Uniques={config.headerFilters.l1Uniques}
      highlightedL2Uniques={config.headerFilters.l2Uniques}
      highlightedL3Uniques={config.headerFilters.l3Uniques}
      highlightedBDigitSums={config.headerFilters.bDigitSums}
      highlightedAdvancedRules={config.advancedRules}
      onSelectNumber={handleTargetSelectNumber}
      onSelectEuroNumber={handleTargetSelectEuroNumber}
      onSelectLine1Diff={handleTargetSelectLine1Diff}
      onSelectEuroLine1Diff={handleTargetSelectEuroLine1Diff}
      onSelectLine2Diff={handleTargetSelectLine2Diff}
      onSelectEuroLine2Diff={handleTargetSelectEuroLine2Diff}
      onSelectLine3Diff={handleTargetSelectLine3Diff}
      onSelectLine4Digit={handleTargetSelectLine4Digit}
      onSelectAbsValue={handleTargetSelectAbsValue}
      onSelectPIEvenCount={handleTargetSelectPIEvenCount}
      onSelectHalvesLowCount={handleTargetSelectHalvesLowCount}
      onSelectCuloriCount={handleTargetSelectCuloriCount}
      onSelectParityCategoryCount={handleTargetSelectParityCategoryCount}
      onSelectL1Sum={handleTargetSelectL1Sum}
      onSelectL2Sum={handleTargetSelectL2Sum}
      onSelectL3Sum={handleTargetSelectL3Sum}
      onSelectL1Unique={handleTargetSelectL1Unique}
      onSelectL2Unique={handleTargetSelectL2Unique}
      onSelectL3Unique={handleTargetSelectL3Unique}
      onSelectBDigitSum={handleTargetSelectBDigitSum}
      onToggleAdvancedExactRule={handleTargetToggleAdvancedExactRule}
      onLongPressInfo={setInfoModalPayload}
    />
  );

  const handleResetAllRules = () => {
    rememberedPosRef.current = normalizePositionalFilters(null);
    onClearLocks?.();
    onChangeConfig(
      createDefaultGenerator2Config({
        count: config.count,
        generateMode: config.generateMode ?? 'batch',
        maxAllVariants: config.maxAllVariants ?? 1000,
      })
    );
  };

  const generatorFilterBody = (
    <>
      <div className="space-y-3.5">
        {/* 1. Active Rules Chips (shown first when at least one rule is active) */}
        {activeChips.length > 0 && (
          <div className="rounded-xl border border-sky-500/25 bg-sky-50/45 dark:bg-sky-950/20 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                Reguli active ({activeChips.length})
              </span>
              <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Apasă pe o etichetă pentru ștergere
              </span>
            </div>
            {(() => {
              type GenLineGroupId = 'L1' | 'L2' | 'L3';
              const getChipLineGroup = (id: string): GenLineGroupId | null => {
                if (
                  id === 'pos_line1' ||
                  id === 'searchLine1' ||
                  id === 'pos_euroLine1' ||
                  id === 'searchEuroLine1' ||
                  id === 'hf_l1Sums' ||
                  id === 'hf_l1Uniques' ||
                  id === 'adv_l1' ||
                  id === 'adv_euroL1' ||
                  id === 'adv_l1Sum' ||
                  id === 'adv_l1Distinct'
                ) {
                  return 'L1';
                }
                if (
                  id === 'pos_line2' ||
                  id === 'searchLine2' ||
                  id === 'pos_euroLine2' ||
                  id === 'searchEuroLine2' ||
                  id === 'hf_l2Sums' ||
                  id === 'hf_l2Uniques' ||
                  id === 'adv_l2' ||
                  id === 'adv_euroL2' ||
                  id === 'adv_l2Sum' ||
                  id === 'adv_l2Distinct' ||
                  id === 'adv_l2Min' ||
                  id === 'adv_l2Max' ||
                  id === 'adv_consecutivePairs' ||
                  id === 'adv_leftGap' ||
                  id === 'adv_rightGap' ||
                  id === 'adv_marginBalance'
                ) {
                  return 'L2';
                }
                if (
                  id === 'pos_line3' ||
                  id === 'searchLine3' ||
                  id === 'hf_l3Sums' ||
                  id === 'hf_l3Uniques' ||
                  id === 'adv_l3' ||
                  id === 'adv_euroL3' ||
                  id === 'adv_l3Sum' ||
                  id === 'adv_l3Distinct'
                ) {
                  return 'L3';
                }
                return null;
              };
              const lineMeta: Record<
                GenLineGroupId,
                { badge: string; chip: string; box: string }
              > = {
                L1: {
                  badge: 'bg-violet-600 text-white',
                  chip: 'border-violet-500/35 bg-violet-50 dark:bg-violet-950/45 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/55',
                  box: 'border-violet-500/25 bg-violet-50/45 dark:bg-violet-950/15',
                },
                L2: {
                  badge: 'bg-blue-600 text-white',
                  chip: 'border-blue-500/35 bg-blue-50 dark:bg-blue-950/45 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/55',
                  box: 'border-blue-500/25 bg-blue-50/45 dark:bg-blue-950/15',
                },
                L3: {
                  badge: 'bg-orange-600 text-white',
                  chip: 'border-orange-500/35 bg-orange-50 dark:bg-orange-950/45 text-orange-800 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-orange-900/55',
                  box: 'border-orange-500/25 bg-orange-50/45 dark:bg-orange-950/15',
                },
              };

              const renderChipNode = (chip: (typeof activeChips)[number]) => {
                const lineGroup = getChipLineGroup(chip.id);
                let inlineToggleSpec:
                  | {
                      isFixOn: boolean;
                      ariaLabel: string;
                      onSelect: (nextFix: boolean) => void;
                    }
                  | null = null;

                const togglePosField = (
                  field: keyof PositionalFilters,
                  nextFix: boolean
                ) => {
                  const res = convertSingleFieldForFixMode(
                    config,
                    field,
                    nextFix,
                    rememberedPosRef.current,
                    allDraws[0] ?? null
                  );
                  rememberedPosRef.current = res.rememberedPosSlots;
                  onChangeConfig({
                    ...config,
                    ...res.state,
                  });
                };

                if (chip.id === 'pos_main') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Numere principale',
                    onSelect: (nextFix) => togglePosField('main', nextFix),
                  };
                } else if (
                  chip.id === 'searchNumber' &&
                  !config.posFilters.main.some((v) => v !== null) &&
                  parsePoolNumbers(config.searchNumber).length <= 5
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Numere principale',
                    onSelect: (nextFix) => togglePosField('main', nextFix),
                  };
                } else if (chip.id === 'pos_euro') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Numere Euro',
                    onSelect: (nextFix) => togglePosField('euro', nextFix),
                  };
                } else if (
                  chip.id === 'searchEuro' &&
                  !config.posFilters.euro.some((v) => v !== null) &&
                  parseEuroNumbers(config.searchEuro).length <= 2
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Numere Euro',
                    onSelect: (nextFix) => togglePosField('euro', nextFix),
                  };
                } else if (chip.id === 'pos_line1') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Linia 1',
                    onSelect: (nextFix) => togglePosField('line1', nextFix),
                  };
                } else if (
                  chip.id === 'searchLine1' &&
                  !config.posFilters.line1.some((v) => v !== null) &&
                  parseDigitDiffs(config.searchLine1).length <= 5
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Linia 1',
                    onSelect: (nextFix) => togglePosField('line1', nextFix),
                  };
                } else if (chip.id === 'pos_euroLine1') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Linia 1 Euro',
                    onSelect: (nextFix) => togglePosField('euroLine1', nextFix),
                  };
                } else if (
                  chip.id === 'searchEuroLine1' &&
                  !config.posFilters.euroLine1.some((v) => v !== null) &&
                  parseDigitDiffs(config.searchEuroLine1).length <= 2
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Linia 1 Euro',
                    onSelect: (nextFix) => togglePosField('euroLine1', nextFix),
                  };
                } else if (chip.id === 'pos_line2') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Linia 2',
                    onSelect: (nextFix) => togglePosField('line2', nextFix),
                  };
                } else if (
                  chip.id === 'searchLine2' &&
                  !config.posFilters.line2.some((v) => v !== null) &&
                  parseLine2MainDiffs(config.searchLine2).length <= 4
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Linia 2',
                    onSelect: (nextFix) => togglePosField('line2', nextFix),
                  };
                } else if (chip.id === 'pos_euroLine2') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Linia 2 Euro',
                    onSelect: (nextFix) => togglePosField('euroLine2', nextFix),
                  };
                } else if (
                  chip.id === 'searchEuroLine2' &&
                  !config.posFilters.euroLine2.some((v) => v !== null) &&
                  parseLine2EuroDiffs(config.searchEuroLine2).length <= 1
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Linia 2 Euro',
                    onSelect: (nextFix) => togglePosField('euroLine2', nextFix),
                  };
                } else if (chip.id === 'pos_line3') {
                  inlineToggleSpec = {
                    isFixOn: true,
                    ariaLabel: 'Mod potrivire Linia 3',
                    onSelect: (nextFix) => togglePosField('line3', nextFix),
                  };
                } else if (
                  chip.id === 'searchLine3' &&
                  !config.posFilters.line3.some((v) => v !== null) &&
                  parseDigitDiffs(config.searchLine3).length <= 4
                ) {
                  inlineToggleSpec = {
                    isFixOn: false,
                    ariaLabel: 'Mod potrivire Linia 3',
                    onSelect: (nextFix) => togglePosField('line3', nextFix),
                  };
                } else if (chip.id === 'searchLine4' && canInlineToggleLine4Exact) {
                  inlineToggleSpec = {
                    isFixOn: config.line4Exact,
                    ariaLabel: 'Mod potrivire Linia 4',
                    onSelect: (nextFix) =>
                      onChangeConfig({ ...config, line4Exact: nextFix }),
                  };
                } else if (chip.id === 'searchAbs' && canInlineToggleAbsExact) {
                  inlineToggleSpec = {
                    isFixOn: Boolean(config.absExact),
                    ariaLabel: 'Mod potrivire Valoare absolută',
                    onSelect: (nextFix) =>
                      onChangeConfig({ ...config, absExact: nextFix }),
                  };
                }

                const isFixChip =
                  chip.id.startsWith('pos_') ||
                  (chip.id === 'searchLine4' && config.line4Exact) ||
                  (chip.id === 'searchAbs' && Boolean(config.absExact));
                const displayLabel =
                  chip.id === 'searchLine4' && config.line4Exact
                    ? chip.label.replace(' (Fix exact)', '').replace(/^L4:\s*/, 'L4 Fix: ')
                    : chip.id === 'searchAbs' && config.absExact
                      ? chip.label.replace(' (Fix exact)', '').replace(/^VA:\s*/, 'VA Fix: ')
                      : chip.label;

                const chipColorCls = isFixChip
                  ? 'border-indigo-500/45 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/70'
                  : lineGroup
                    ? lineMeta[lineGroup].chip
                    : 'border-sky-500/35 bg-white dark:bg-sky-950/55 text-sky-700 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60';

                if (inlineToggleSpec) {
                  const toggleSpec = inlineToggleSpec;
                  return (
                    <div
                      key={chip.id}
                      className="w-full flex items-center justify-between gap-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeConfig(chip.clear(config))}
                        title="Elimină această regulă singulară"
                        className={`min-w-0 min-h-[30px] px-2.5 rounded-lg border text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-[background-color,border-color,color] duration-[160ms] ease-out truncate cursor-pointer ${chipColorCls}`}
                      >
                        <span className="truncate">{displayLabel}</span>
                        <X className="w-3.5 h-3.5 opacity-75 shrink-0" />
                      </button>

                      <button
                        type="button"
                        aria-pressed={toggleSpec.isFixOn}
                        aria-label={toggleSpec.ariaLabel}
                        onClick={() => toggleSpec.onSelect(!toggleSpec.isFixOn)}
                        title={
                          toggleSpec.isFixOn
                            ? 'Fix ON (poziții / valori exacte) — apasă pentru Fix OFF'
                            : 'Fix OFF (orice poziție / ordine) — apasă pentru Fix ON'
                        }
                        className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[11px] font-mono-num font-bold inline-flex items-center justify-center gap-1 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer ${
                          toggleSpec.isFixOn
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/80 dark:bg-indigo-950/70 dark:text-indigo-200 dark:hover:bg-indigo-950/90'
                            : 'border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {toggleSpec.isFixOn ? (
                          <Pin className="w-3 h-3 shrink-0" />
                        ) : (
                          <PinOff className="w-3 h-3 shrink-0" />
                        )}
                        <span>
                          Fix{' '}
                          <span className="inline-block w-[3ch] text-center">
                            {toggleSpec.isFixOn ? 'ON' : 'OFF'}
                          </span>
                        </span>
                      </button>
                    </div>
                  );
                }

                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => onChangeConfig(chip.clear(config))}
                    title="Elimină această regulă singulară"
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[12px] font-mono-num font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${chipColorCls}`}
                  >
                    <span>{displayLabel}</span>
                    <X className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>
                );
              };

              const otherChips: typeof activeChips = [];
              const lineBuckets: Record<GenLineGroupId, typeof activeChips> = {
                L1: [],
                L2: [],
                L3: [],
              };
              for (const chip of activeChips) {
                const g = getChipLineGroup(chip.id);
                if (g) lineBuckets[g].push(chip);
                else otherChips.push(chip);
              }
              const activeLines = (['L1', 'L2', 'L3'] as GenLineGroupId[]).filter(
                (l) => lineBuckets[l].length > 0
              );

              return (
                <div className="space-y-2">
                  {otherChips.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {otherChips.map(renderChipNode)}
                    </div>
                  )}
                  {activeLines.map((line) => (
                    <div
                      key={line}
                      className={`rounded-xl border p-2 flex flex-wrap items-center gap-1.5 ${lineMeta[line].box}`}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-mono-num font-bold leading-none shrink-0 ${lineMeta[line].badge}`}
                      >
                        {line}
                      </span>
                      {lineBuckets[line].map(renderChipNode)}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* 2. Primary Action Cards: Reguli & Filtre + Liste & Selecție */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenAdvancedModal}
            className={`group text-left p-2.5 rounded-xl border transition-colors flex flex-col gap-1.5 cursor-pointer ${
              advancedActiveCount > 0
                ? 'border-sky-500/70 bg-sky-50/90 dark:bg-sky-950/45 dark:border-sky-400/60'
                : 'border-slate-200/90 dark:border-[#2a3b58] bg-slate-50/90 dark:bg-[#182338] hover:border-sky-400/60 hover:bg-slate-100/90 dark:hover:bg-[#1f2e48]'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 w-full">
              <span
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                  advancedActiveCount > 0
                    ? 'bg-sky-600 text-white'
                    : 'bg-blue-600/10 text-blue-600 dark:bg-sky-500/15 dark:text-sky-400'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </span>
              {advancedActiveCount > 0 ? (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-sky-600 text-white">
                  {advancedActiveCount}
                </span>
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-sky-500 transition-colors" />
              )}
            </div>
            <div className="min-w-0">
              <span
                className={`block text-[13px] font-bold leading-tight truncate ${
                  advancedActiveCount > 0
                    ? 'text-sky-900 dark:text-sky-100'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                Reguli & Filtre
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
                {advancedActiveCount > 0
                  ? `${advancedActiveCount} ${advancedActiveCount === 1 ? 'regulă activă' : 'reguli active'}`
                  : 'P·I, culori, L1–L4, Σ/U'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenNumbersModal}
            className={`group text-left p-2.5 rounded-xl border transition-colors flex flex-col gap-1.5 cursor-pointer ${
              selectorActiveCount > 0
                ? 'border-sky-500/70 bg-sky-50/90 dark:bg-sky-950/45 dark:border-sky-400/60'
                : 'border-slate-200/90 dark:border-[#2a3b58] bg-slate-50/90 dark:bg-[#182338] hover:border-sky-400/60 hover:bg-slate-100/90 dark:hover:bg-[#1f2e48]'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 w-full">
              <span
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                  selectorActiveCount > 0
                    ? 'bg-sky-600 text-white'
                    : 'bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
              </span>
              {selectorActiveCount > 0 ? (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-sky-600 text-white">
                  {selectorActiveCount}
                </span>
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-sky-500 transition-colors" />
              )}
            </div>
            <div className="min-w-0">
              <span
                className={`block text-[13px] font-bold leading-tight truncate ${
                  selectorActiveCount > 0
                    ? 'text-sky-900 dark:text-sky-100'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                Liste & Selecție
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
                {selectorActiveCount > 0
                  ? `${selectorActiveCount} ${selectorActiveCount === 1 ? 'selecție activă' : 'selecții active'}`
                  : 'Nr. 1–50, Euro, liste'}
              </span>
            </div>
          </button>
        </div>

        {/* 3. Variant Count (segmented control + inline cap toggle for "Toate") */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 whitespace-nowrap">
              Cantitate variante
            </span>
            {config.generateMode === 'all' ? (
              <div
                role="group"
                aria-label="Limită maximă pentru toate variantele"
                className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100/80 dark:bg-[#182338] gap-0.5 shrink-0"
              >
                {[1000, 2000].map((cap) => {
                  const isCapActive = (config.maxAllVariants ?? 1000) === cap;
                  return (
                    <button
                      key={cap}
                      type="button"
                      aria-pressed={isCapActive}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          generateMode: 'all',
                          maxAllVariants: cap,
                        })
                      }
                      className={`h-[24px] px-2 rounded-md text-[11px] font-mono-num font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        isCapActive
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Max {cap.toLocaleString('ro-RO')}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="text-[11.5px] font-mono-num font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {config.count === 1 ? '1 variantă' : `${config.count} variante`}
              </span>
            )}
          </div>
          <div
            role="group"
            aria-label="Număr de variante Generator"
            className="flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100/80 dark:bg-[#182338] gap-0.5"
          >
            {[1, 3, 5, 10, 15, 20].map((qty) => {
              const isActive =
                config.generateMode !== 'all' && config.count === qty;
              return (
                <button
                  key={qty}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    onChangeConfig({
                      ...config,
                      generateMode: 'batch',
                      count: qty,
                    })
                  }
                  className={`flex-1 min-w-0 h-[32px] px-1 rounded-lg font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {qty}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={config.generateMode === 'all'}
              onClick={() => {
                if (config.generateMode === 'all') {
                  handlePrimaryGenerate();
                } else {
                  onChangeConfig({
                    ...config,
                    generateMode: 'all',
                    maxAllVariants: config.maxAllVariants ?? 1000,
                  });
                }
              }}
              title={
                config.generateMode === 'all'
                  ? 'Apasă din nou pentru a regenera toate variantele'
                  : 'Comută pe enumerare completă (Toate)'
              }
              className={`h-[32px] px-2.5 rounded-lg text-[11.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.generateMode === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Toate
            </button>
          </div>
        </div>

        {/* 4. Quick Presets (full-width list with concise descriptions) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Preseturi rapide
            </span>
            {onOpenAdvisor && (
              <button
                type="button"
                onClick={onOpenAdvisor}
                className="min-h-[26px] px-2 py-0.5 rounded-lg border border-blue-500/35 bg-blue-50 dark:bg-sky-950/40 text-blue-700 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-900/50 text-[11.5px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>Optimizator local</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {GENERATOR2_QUICK_PRESETS.map((preset) => {
              const presetConfig: Generator2Config = {
                ...applyGenerator2QuickPreset(preset, config.count),
                generateMode: config.generateMode ?? 'batch',
                maxAllVariants: config.maxAllVariants ?? 1000,
              };
              const isActive =
                summarizeGenerator2Config(presetConfig) === currentSummarySignature;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    onChangeConfig(
                      isActive
                        ? {
                            ...DEFAULT_GENERATOR2_CONFIG,
                            count: config.count,
                            generateMode: config.generateMode ?? 'batch',
                            maxAllVariants: config.maxAllVariants ?? 1000,
                          }
                        : presetConfig
                    )
                  }
                  className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-sky-500/75 bg-sky-50/90 dark:bg-sky-950/45 dark:border-sky-400/65'
                      : 'border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338] hover:bg-slate-100 dark:hover:bg-[#1f2e48]'
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[12.5px] font-semibold leading-snug truncate ${
                        isActive
                          ? 'text-sky-800 dark:text-sky-200'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {preset.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {preset.description}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white/60 dark:bg-[#11192a]'
                    }`}
                  >
                    {isActive && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Solver Options (full-width switch rows — zero truncation) */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Opțiuni generare
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            <label className="px-3 py-2 rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338] flex items-center justify-between gap-3 cursor-pointer select-none">
              <div className="min-w-0">
                <span className="block text-[12.5px] font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  Fără ultima extragere
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {allDraws[0]?.date
                    ? `Exclude bilele extrase pe ${allDraws[0].date}`
                    : 'Exclude bilele de la cea mai recentă extragere'}
                </span>
              </div>
              <span className="relative inline-flex items-center shrink-0">
                <input
                  type="checkbox"
                  checked={config.excludeLatest}
                  onChange={(e) =>
                    onChangeConfig({ ...config, excludeLatest: e.target.checked })
                  }
                  className="peer sr-only"
                />
                <span className="w-9 h-5 rounded-full bg-slate-300 dark:bg-slate-600 peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 transition-colors" />
                <span className="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
              </span>
            </label>

            <label className="px-3 py-2 rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338] flex items-center justify-between gap-3 cursor-pointer select-none">
              <div className="min-w-0">
                <span className="block text-[12.5px] font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  Diversitate maximă
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {config.generateMode === 'all'
                    ? 'Folosită la loturi fixe (1–20 variante)'
                    : 'Reduce suprapunerea dintre variantele generate'}
                </span>
              </div>
              <span className="relative inline-flex items-center shrink-0">
                <input
                  type="checkbox"
                  checked={config.diverseSpread}
                  onChange={(e) =>
                    onChangeConfig({ ...config, diverseSpread: e.target.checked })
                  }
                  className="peer sr-only"
                />
                <span className="w-9 h-5 rounded-full bg-slate-300 dark:bg-slate-600 peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 transition-colors" />
                <span className="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
              </span>
            </label>
          </div>
        </div>

        {/* 6. Bi-directional Extrageri Sync */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#22304a]">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Sincronizare Extrageri
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleImportClick}
              title={
                hasActiveExtrageriFilters
                  ? 'Importă în Generator toate filtrele și selecțiile active din tab-ul Extrageri'
                  : 'Nu există filtre active în tab-ul Extrageri'
              }
              className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                importFeedback === 'imported'
                  ? 'border-emerald-500/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : importFeedback === 'empty'
                    ? 'border-rose-500/45 bg-rose-50 text-rose-800 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200'
                    : hasActiveExtrageriFilters
                      ? 'border-sky-500/55 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-500/55 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-950/60'
                      : 'border-slate-200/90 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#182338] hover:bg-slate-100 dark:hover:bg-[#1f2e48] text-slate-700 dark:text-slate-200'
              }`}
            >
              {importFeedback === 'imported' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Preluat</span>
                </>
              ) : importFeedback === 'empty' ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Fără filtre</span>
                </>
              ) : (
                <>
                  <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Preia din Extrageri</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!hasSyncableToExtrageri}
              onClick={onSendToExtrageri}
              title={
                hasSyncableToExtrageri
                  ? 'Trimite regulile active din Generator în tab-ul Extrageri pentru a vedea extragerile istorice potrivite'
                  : 'Adaugă cel puțin un filtru pentru a-l testa în Extrageri'
              }
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#182338] hover:bg-slate-100 dark:hover:bg-[#1f2e48] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
              <span className="truncate">Trimite în Extrageri</span>
            </button>
          </div>

          {importFeedback === 'empty' && (
            <p
              role="status"
              className="text-[11.5px] font-medium text-rose-700 dark:text-rose-300"
            >
              Nu există filtre active în tab-ul Extrageri. Alege cel puțin unul acolo ca să îl preiei aici.
            </p>
          )}
        </div>

        {/* 7. Compact Empty-Rules Hint */}
        {activeChips.length === 0 && (
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 text-center">
            Nicio regulă activă — toate filtrele sunt libere (Oricare).
          </p>
        )}

        {/* 8. Statistical L2 Filters (min/max/lipite) */}
        <GeneratorL2ToolsPanel
          config={config}
          generatedCombos={generatedCombos}
          samplingStats={samplingStats}
          onChangeConfig={onChangeConfig}
          onCopyOne={handleCopyOne}
          onCopyAll={handleCopy}
        />
      </div>

      {/* Simulation Auto-Stop Controls (only when Simulare istorică is active) */}
      {nextTargetDraw && onToggleAutoStopOnTarget && onToggleStopTarget && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-50/75 dark:bg-amber-950/20 p-2.5 space-y-2">
          <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
            <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-amber-900 dark:text-amber-200">
              <Target className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Oprește automat la țintă ({nextTargetDraw.date})</span>
            </span>
            <input
              type="checkbox"
              checked={autoStopOnTarget}
              onChange={(e) => {
                const enabled = e.target.checked;
                onToggleAutoStopOnTarget(enabled);
                if (enabled) {
                  setSelectedVerifyPanel('target');
                  setSortSource('target');
                  onChangeLiveViewFilter(targetSortMode);
                  if (hasUnifiedVerifyPanel && verifyView === 'live') {
                    setVerifyView('target');
                  }
                } else if (hasLiveSelection) {
                  setSelectedVerifyPanel('live');
                  setSortSource(nextTargetDraw ? 'target' : 'live');
                  onChangeLiveViewFilter(nextTargetDraw ? targetSortMode : liveSortMode);
                  if (hasUnifiedVerifyPanel && verifyView === 'target') {
                    setVerifyView('live');
                  }
                }
              }}
              className="w-4 h-4 shrink-0 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
            />
          </label>

          {autoStopOnTarget && (
            <div className="space-y-1.5 pt-1 border-t border-amber-500/20">
              <div className="grid grid-cols-3 gap-1.5">
                {ALL_SIMULATION_STOP_TARGETS.map((pattern) => {
                  const checked = stopTargets.includes(pattern);
                  const blocked = targetCompatibility?.blockedTargets.includes(pattern);
                  return (
                    <button
                      key={pattern}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => onToggleStopTarget(pattern)}
                      title={
                        blocked
                          ? `Exclus de regulile curente față de ${nextTargetDraw.date}`
                          : `Oprește dacă o variantă atinge ${pattern}`
                      }
                      className={`min-h-[30px] px-2 rounded-lg border text-xs font-mono-num font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        checked
                          ? blocked
                            ? 'border-amber-500/50 bg-amber-100/70 text-amber-800/80 line-through dark:bg-amber-950/50 dark:text-amber-300/70'
                            : 'border-emerald-500 bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                          : 'border-slate-300 dark:border-[#2a3b58] bg-white/80 dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1b273d]'
                      }`}
                    >
                      {pattern === '5+0' ? '5 (5+0)' : pattern}
                    </button>
                  );
                })}
              </div>

              {targetCompatibility && targetCompatibility.reasons.length > 0 && (
                <p className="text-[11.5px] text-amber-800 dark:text-amber-300 leading-snug">
                  {targetCompatibility.reasons[0]}{' '}
                  {targetCompatibility.reachableTargets.length > 0
                    ? `Se poate atinge: ${targetCompatibility.reachableTargets.join(', ')}.`
                    : 'Debifează regula sau alege o țintă posibilă (ex. 4+2).'}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-3 sm:gap-4 lg:gap-5 items-start">
      {/* Desktop Left Column: Cutoff + Filter & Selection Controls */}
      <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-[136px] lg:max-h-[calc(100vh-158px)]">
        <div
          className={`flex flex-col min-h-0 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs overflow-hidden ${
            isControlsCollapsed ? 'px-3.5 sm:px-4 py-2.5 gap-2' : 'p-3.5 sm:p-4 gap-3'
          }`}
        >
        {/* Header: Tipar istoric + Reset + Collapse */}
        <div className="shrink-0 flex items-center justify-between gap-2 flex-nowrap">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-1 text-xs min-[360px]:text-[13px] sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">
              Tipar istoric:
            </span>
            <span
              className={`tabular-nums font-bold whitespace-nowrap ${
                isImpossible || historicalMatches === 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {allDraws.length > 0
                ? `${historicalMatches}/${allDraws.length} (${historicalPercent}%)`
                : '—'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!canResetRules}
              onClick={() => setConfirmResetOpen((v) => !v)}
              aria-expanded={showConfirmReset}
              title={
                canResetRules
                  ? 'Resetează toate regulile la Oricare (libere)'
                  : 'Toate regulile sunt deja libere'
              }
              className="min-h-[34px] px-2.5 py-1.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setIsControlsCollapsed((v) => !v)}
              aria-expanded={!isControlsCollapsed}
              aria-label={
                isControlsCollapsed
                  ? 'Extinde panoul Generator'
                  : 'Pliază panoul Generator'
              }
              title={isControlsCollapsed ? 'Extinde panoul' : 'Pliază panoul'}
              className="min-h-[34px] min-w-[34px] px-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {isControlsCollapsed ? (
                <ChevronDown className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <ChevronUp className="w-[18px] h-[18px] shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Inline Reset Confirmation */}
        {showConfirmReset && (
          <div
            role="alertdialog"
            aria-label="Confirmare resetare reguli Generator"
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rose-500/25 text-[13px]"
          >
            <span className="font-medium text-rose-800 dark:text-rose-200">
              Eliberezi toate regulile (Oricare)?
            </span>
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nu
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  handleResetAllRules();
                }}
                className="min-h-[34px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white dark:text-slate-950 font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Da, resetează
              </button>
            </div>
          </div>
        )}

        {/* Collapsed 1-line Summary */}
        {isControlsCollapsed && (
          <button
            type="button"
            onClick={() => setIsControlsCollapsed(false)}
            className="w-full text-left text-[13px] font-mono-num text-sky-700 dark:text-sky-400 hover:underline truncate cursor-pointer"
          >
            Activ: {currentSummarySignature}
          </button>
        )}

        {/* Scrollable Controls Body (keeps header & primary Generate CTA pinned) */}
        {!isControlsCollapsed && (
          <div className="flex-1 min-h-0 overflow-y-auto thin-scrollbar pr-1 -mr-1 space-y-3 pt-3 border-t border-slate-100 dark:border-[#22304a]">
            {generatorFilterBody}

            {(onOpenBacktest || onCalibrateFromBacktest) && (
              <div className="space-y-1.5">
                <div className={`grid gap-1.5 ${onOpenBacktest && onCalibrateFromBacktest ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {onOpenBacktest && (
                    <button
                      type="button"
                      onClick={onOpenBacktest}
                      className="w-full min-h-[38px] px-2.5 rounded-xl border border-sky-500/35 bg-sky-50/70 hover:bg-sky-100/80 dark:border-sky-500/40 dark:bg-sky-950/35 dark:hover:bg-sky-950/60 text-sky-800 dark:text-sky-300 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Backtest</span>
                    </button>
                  )}
                  {onCalibrateFromBacktest && (
                    <button
                      type="button"
                      disabled={allDraws.length === 0 || isCalibratingBacktest}
                      onClick={onCalibrateFromBacktest}
                      title={`Ajustează acoperirea / strictețea filtrelor pe baza ferestrei istorice (reper aleator Cat. 1–12: ~${EUROJACKPOT_RANDOM_BASELINE_PCT}%)`}
                      className="w-full min-h-[38px] px-2.5 rounded-xl border border-emerald-500/40 bg-emerald-50/75 hover:bg-emerald-100/85 dark:border-emerald-500/45 dark:bg-emerald-950/35 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isCalibratingBacktest ? 'Calibrare...' : 'Calibrează'}
                      </span>
                    </button>
                  )}
                </div>
                {onCalibrateFromBacktest && (
                  <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                    Calibrează acoperirea istorică{backtestResult ? ` (${backtestResult.filterMatchDraws}/${backtestResult.drawsTested} ext.)` : ''} · șansa aleatorie rămâne ~{EUROJACKPOT_RANDOM_BASELINE_PCT}% Cat. 1–12.
                  </p>
                )}
              </div>
            )}

            {(isImpossible || unfilledCount > 0) && (
              <div
                role="status"
                className="rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-950/35 px-3 py-2 text-[13px] text-rose-800 dark:text-rose-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isImpossible
                    ? 'Combinația de reguli este matematic imposibilă (0 variante valide). Elimină una dintre reguli.'
                    : `S-au putut construi strict doar ${generatedCombos.length} din ${config.count} variante unice fără a încălca regulile.`}
                </span>
              </div>
            )}

            {statusMessage && !isImpossible && unfilledCount === 0 && (
              <p
                role="status"
                className={`text-[13px] font-medium ${
                  config.generateMode === 'all' && generatedCombos.length > 0
                    ? 'rounded-xl border border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/30 px-3 py-2 text-sky-900 dark:text-sky-200'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {statusMessage}
              </p>
            )}
          </div>
        )}

        </div>
      </aside>

      {/* Right Column: Compact Mobile Action Bar + Batch Coverage + Generated Variant Cards */}
      <div className="space-y-3 sm:space-y-4 min-w-0">
        {/* Sticky Mobile Action Bar + Quick Variant Count Selector */}
        <div className="lg:hidden sticky top-[94px] md:top-[116px] z-[15] -mx-3 sm:-mx-6 px-3 sm:px-6 py-1.5 bg-[#eef2f7]/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#1c2940]">
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs px-2.5 py-2 space-y-1.5">
            <div className="flex items-center gap-1 min-[390px]:gap-1.5">
              <button
                type="button"
                disabled={
                  !isHuntingTarget &&
                  isTargetGenerateMode &&
                  targetCompatibility?.reachableTargets.length === 0
                }
                onClick={handlePrimaryGenerate}
                className={`min-h-[40px] flex-1 min-w-0 px-2 min-[390px]:px-2.5 sm:px-3 rounded-xl text-[12.5px] min-[390px]:text-[13px] font-bold inline-flex items-center justify-center gap-1 min-[390px]:gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                  isHuntingTarget
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : isTargetGenerateMode
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : isLiveGenerateMode
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isHuntingTarget ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span className="truncate">Oprește</span>
                  </>
                ) : (
                  <>
                    {isTargetGenerateMode ? (
                      <Target className="w-4 h-4 shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {isTargetGenerateMode ? (
                        'Generează'
                      ) : config.generateMode === 'all' ? (
                        <>
                          <span className="min-[400px]:hidden">Gen. toate</span>
                          <span className="hidden min-[400px]:inline">Generează toate</span>
                        </>
                      ) : lockedCount > 0 ? (
                        `Regen. (${config.count - lockedCount})`
                      ) : (
                        'Generează'
                      )}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(true)}
                className={`min-h-[40px] px-2 min-[390px]:px-2.5 sm:px-3 rounded-xl border text-[12px] min-[390px]:text-[13px] font-bold inline-flex items-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  totalActiveFilterCount > 0
                    ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/60'
                    : 'border-slate-300 dark:border-[#2a3b58] bg-slate-100/80 dark:bg-[#1b273d] text-slate-800 dark:text-slate-100'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 min-[390px]:w-4 min-[390px]:h-4 shrink-0" />
                <span>FILTRE</span>
                {totalActiveFilterCount > 0 && (
                  <span className="font-mono-num tabular-nums text-[10.5px] min-[390px]:text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-blue-600 text-white">
                    {totalActiveFilterCount}
                  </span>
                )}
              </button>

              {onOpenBacktest && (
                <button
                  type="button"
                  onClick={onOpenBacktest}
                  aria-label="Testează regulile în Backtest"
                  title="Testează regulile în Backtest"
                  className="min-h-[40px] min-w-[38px] min-[390px]:min-w-[40px] sm:px-2.5 rounded-xl border border-sky-500/45 bg-sky-50 hover:bg-sky-100 text-sky-800 dark:border-sky-500/50 dark:bg-sky-950/45 dark:hover:bg-sky-950/70 dark:text-sky-300 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <FlaskConical className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Backtest</span>
                </button>
              )}

              {onCalibrateFromBacktest && (
                <button
                  type="button"
                  disabled={allDraws.length === 0 || isCalibratingBacktest}
                  onClick={onCalibrateFromBacktest}
                  aria-label="Calibrează din Backtest"
                  title={`Calibrează din Backtest (acoperire istorică · reper ~${EUROJACKPOT_RANDOM_BASELINE_PCT}% aleator Cat. 1–12)`}
                  className="min-h-[40px] min-w-[38px] min-[390px]:min-w-[40px] sm:px-2.5 rounded-xl border border-emerald-500/45 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-950/45 dark:hover:bg-emerald-950/70 dark:text-emerald-300 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {isCalibratingBacktest ? 'Calibrare...' : 'Calibrează'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopy}
                disabled={generatedCombos.length === 0}
                aria-label="Copiază toate variantele"
                title="Copiază toate variantele"
                className="min-h-[40px] min-w-[38px] min-[390px]:min-w-[40px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-40 shrink-0 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1 min-[390px]:gap-1.5">
              <span className="text-[10.5px] min-[390px]:text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
                Var:
              </span>
              <div className="relative flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100/80 dark:bg-[#182338] overflow-hidden">
                <div
                  ref={varScrollRef}
                  role="group"
                  aria-label="Număr rapid de variante"
                  onScroll={updateVarScrollEdges}
                  className="flex items-center gap-0.5 p-0.5 overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain"
                >
                  {[1, 3, 5, 10, 15, 20].map((qty) => {
                    const isActive =
                      config.generateMode !== 'all' && config.count === qty;
                    return (
                      <button
                        key={qty}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            generateMode: 'batch',
                            count: qty,
                          })
                        }
                        className={`shrink-0 min-w-[30px] sm:min-w-[34px] min-h-[28px] px-1.5 sm:px-2 rounded-lg font-mono-num text-[11px] min-[390px]:text-[11.5px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {qty}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={config.generateMode === 'all'}
                    onClick={() => {
                      if (config.generateMode === 'all') {
                        handlePrimaryGenerate();
                      } else {
                        onChangeConfig({
                          ...config,
                          generateMode: 'all',
                          maxAllVariants: config.maxAllVariants ?? 1000,
                        });
                      }
                    }}
                    className={`shrink-0 min-h-[28px] px-2 sm:px-2.5 rounded-lg text-[10.5px] min-[390px]:text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      config.generateMode === 'all'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Toate
                  </button>
                </div>
                {varScrollEdges.left && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-slate-100 dark:from-[#182338] to-transparent"
                  />
                )}
                {varScrollEdges.right && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-slate-100 dark:from-[#182338] to-transparent"
                  />
                )}
              </div>

              <button
                type="button"
                disabled={!canQuickReset}
                aria-expanded={showConfirmQuickReset}
                aria-label="Resetare Filtre și Verificare live"
                title="Resetează Filtre & Reguli Generator și Verificare extragere în direct"
                onClick={() => setConfirmQuickResetOpen((prev) => !prev)}
                className="min-h-[32px] px-2 sm:px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>

              {showLiveControls && (
                <button
                  type="button"
                  onClick={() => onChangeLiveCheckOpen(true)}
                  aria-label="Verificare extragere în direct"
                  title="Verificare extragere în direct"
                  className={`min-h-[32px] px-2 sm:px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    hasLiveSelection
                      ? 'border-emerald-500/60 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/55 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950/75'
                      : 'border-sky-500/40 bg-sky-50/75 text-sky-800 hover:bg-sky-100 dark:border-sky-500/45 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-950/65'
                  }`}
                >
                  <Radio
                    className={`w-3.5 h-3.5 shrink-0 ${
                      hasLiveSelection ? 'text-emerald-500 animate-pulse' : ''
                    }`}
                  />
                  <span className="sm:hidden font-mono-num tabular-nums">
                    {hasLiveSelection ? `${liveMain.length}+${liveEuro.length}` : 'Live'}
                  </span>
                  <span className="hidden sm:inline md:hidden">
                    Verificare live
                    {hasLiveSelection ? ` (${liveMain.length}+${liveEuro.length})` : ''}
                  </span>
                  <span className="hidden md:inline">
                    Verificare extragere în direct
                    {hasLiveSelection ? ` (${liveMain.length}+${liveEuro.length})` : ''}
                  </span>
                </button>
              )}
            </div>

            {showConfirmQuickReset && (
              <div
                role="alertdialog"
                aria-label="Confirmare resetare Generator și Verificare live"
                className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-rose-500/25 text-xs"
              >
                <span className="font-medium text-rose-800 dark:text-rose-200 leading-snug">
                  {hasAnyLiveData && !isModified && !hasGeneratedOutput && !hasNonDefaultBatch && !hasSimulationState && lockedCount === 0
                    ? 'Ștergi numerele din Verificarea live?'
                    : 'Resetezi tot din Generator (reguli, variante, Live și setări)?'}
                </span>
                <div className="flex items-center gap-1.5 ml-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmQuickResetOpen(false)}
                    className="min-h-[28px] px-2.5 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Nu
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickResetAll}
                    className="min-h-[28px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white dark:text-slate-950 font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Da, resetează
                  </button>
                </div>
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-[#22304a]">
                <div className="min-w-0 flex items-baseline gap-1.5 whitespace-nowrap">
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    Pag.{' '}
                    <strong className="font-mono-num tabular-nums text-slate-900 dark:text-white">
                      {safePage}
                    </strong>
                    /
                    <strong className="font-mono-num tabular-nums text-slate-900 dark:text-white">
                      {totalPages}
                    </strong>
                  </span>
                  <span className="text-[11px] font-mono-num tabular-nums text-slate-400 dark:text-slate-500">
                    ({pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, displayItems.length)}
                    <span className="hidden min-[410px]:inline">
                      {' '}
                      / {displayItems.length.toLocaleString('ro-RO')}
                    </span>
                    )
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {totalPages > 2 && (
                    <div className="relative shrink-0">
                      <select
                        aria-label="Sari la pagina"
                        value={safePage}
                        onChange={(e) => handleChangePage(Number(e.target.value))}
                        className="h-[30px] appearance-none rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] pl-2 pr-6 text-[11.5px] font-mono-num font-semibold text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
                      >
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                          <option key={`mob-pg-${p}`} value={p}>
                            Pag. {p}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label="Pagina anterioară"
                    disabled={safePage <= 1}
                    onClick={() => handleChangePage(Math.max(1, safePage - 1))}
                    className="h-[30px] w-[32px] sm:w-auto sm:px-2 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Înapoi</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Pagina următoare"
                    disabled={safePage >= totalPages}
                    onClick={() => handleChangePage(Math.min(totalPages, safePage + 1))}
                    className="h-[30px] w-[32px] sm:w-auto sm:px-2 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <span className="hidden sm:inline">Înainte</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  {onClearCombos && (
                    <button
                      type="button"
                      onClick={handleClearGeneratedList}
                      aria-label="Resetează variantele din pagini"
                      title="Golește variantele generate (păstrează filtrele)"
                      className="h-[30px] px-2 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {(isImpossible || unfilledCount > 0) && (
          <div
            role="status"
            className="lg:hidden rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-950/35 px-3 py-2 text-[12.5px] font-medium text-rose-800 dark:text-rose-200 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {isImpossible
                ? 'Combinație imposibilă (0 variante). Deschide FILTRE și apasă Reset sau elimină o regulă.'
                : `S-au putut construi ${generatedCombos.length} din ${config.count} variante.`}
            </span>
          </div>
        )}

        {/* Mobile Batch Tipar & Acoperire Lot Card (crisp KPI strip; overlap & export in Detalii) */}
        {(() => {
          const tiparPct =
            allDraws.length > 0
              ? Math.min(100, (historicalMatches / allDraws.length) * 100)
              : 0;
          const mainPct = Math.round((batchSummary.uniqueMainCount / 50) * 100);
          const euroPct = Math.round((batchSummary.uniqueEuroCount / 12) * 100);
          const isTiparAlert = isImpossible || historicalMatches === 0;

          return (
            <div className="lg:hidden rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs overflow-hidden">
              <div className="p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5">
                    <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                      Tipar &amp; Acoperire lot
                    </span>
                    {generatedCombos.length > 0 && (
                      <span className="font-mono-num tabular-nums text-[10.5px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1b273d] border border-slate-200/80 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
                        {generatedCombos.length} var.
                      </span>
                    )}
                  </div>

                  {generatedCombos.length > 0 ? (
                    <button
                      type="button"
                      aria-expanded={showBatchDetails}
                      onClick={() => setShowBatchDetails((v) => !v)}
                      className="min-h-[28px] min-w-[84px] px-2.5 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <span>{showBatchDetails ? 'Ascunde' : 'Detalii'}</span>
                      {showBatchDetails ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  ) : (
                    <span className="text-[12px] font-mono-num tabular-nums whitespace-nowrap shrink-0">
                      <strong
                        className={
                          isTiparAlert
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {allDraws.length > 0
                          ? `${historicalMatches}/${allDraws.length} (${historicalPercent}%)`
                          : '—'}
                      </strong>
                    </span>
                  )}
                </div>

                {generatedCombos.length > 0 && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="rounded-xl bg-slate-50/90 dark:bg-[#182338] border border-slate-200/75 dark:border-[#243450] px-2 py-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        <span>Tipar</span>
                        <span
                          className={`font-mono-num tabular-nums ${
                            isTiparAlert
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {allDraws.length > 0 ? `${historicalPercent}%` : '—'}
                        </span>
                      </div>
                      <div
                        className={`font-mono-num tabular-nums text-[12px] min-[390px]:text-[13px] font-bold leading-tight mt-0.5 truncate ${
                          isTiparAlert
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {allDraws.length > 0
                          ? `${historicalMatches}/${allDraws.length}`
                          : '—'}
                      </div>
                      <svg
                        viewBox="0 0 100 4"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="w-full h-1 rounded-full overflow-hidden mt-1.5"
                      >
                        <rect
                          x="0"
                          y="0"
                          width="100"
                          height="4"
                          className="fill-slate-200 dark:fill-[#26354f]"
                        />
                        <rect
                          x="0"
                          y="0"
                          width={historicalMatches > 0 ? Math.max(3, tiparPct) : 0}
                          height="4"
                          className={
                            isTiparAlert ? 'fill-rose-500' : 'fill-emerald-500'
                          }
                        />
                      </svg>
                    </div>

                    <div className="rounded-xl bg-slate-50/90 dark:bg-[#182338] border border-slate-200/75 dark:border-[#243450] px-2 py-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        <span>1–50</span>
                        <span className="font-mono-num tabular-nums text-sky-600 dark:text-sky-400">
                          {mainPct}%
                        </span>
                      </div>
                      <div className="font-mono-num tabular-nums text-[12px] min-[390px]:text-[13px] font-bold text-slate-900 dark:text-white leading-tight mt-0.5 truncate">
                        {batchSummary.uniqueMainCount}
                        <span className="text-slate-400 dark:text-slate-500 font-semibold">
                          /50
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 100 4"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="w-full h-1 rounded-full overflow-hidden mt-1.5"
                      >
                        <rect
                          x="0"
                          y="0"
                          width="100"
                          height="4"
                          className="fill-slate-200 dark:fill-[#26354f]"
                        />
                        <rect
                          x="0"
                          y="0"
                          width={mainPct}
                          height="4"
                          className="fill-sky-500"
                        />
                      </svg>
                    </div>

                    <div className="rounded-xl bg-slate-50/90 dark:bg-[#182338] border border-slate-200/75 dark:border-[#243450] px-2 py-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        <span>Euro</span>
                        <span className="font-mono-num tabular-nums text-amber-600 dark:text-amber-400">
                          {euroPct}%
                        </span>
                      </div>
                      <div className="font-mono-num tabular-nums text-[12px] min-[390px]:text-[13px] font-bold text-slate-900 dark:text-white leading-tight mt-0.5 truncate">
                        {batchSummary.uniqueEuroCount}
                        <span className="text-slate-400 dark:text-slate-500 font-semibold">
                          /12
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 100 4"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="w-full h-1 rounded-full overflow-hidden mt-1.5"
                      >
                        <rect
                          x="0"
                          y="0"
                          width="100"
                          height="4"
                          className="fill-slate-200 dark:fill-[#26354f]"
                        />
                        <rect
                          x="0"
                          y="0"
                          width={euroPct}
                          height="4"
                          className="fill-amber-500"
                        />
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              {showBatchDetails && generatedCombos.length > 0 && (
                <div className="px-3 pb-3 pt-2.5 border-t border-slate-100 dark:border-[#22304a] bg-slate-50/50 dark:bg-[#101829]/45 space-y-2.5">
                  {allDraws.length > 0 && (
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        Max potrivire istoric
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-num tabular-nums whitespace-nowrap">
                        <strong
                          className={`px-1.5 py-0.5 rounded-md border text-[11.5px] font-bold ${
                            batchSummary.maxHistOverlap >= 4
                              ? 'border-rose-500/40 bg-rose-50/80 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400'
                              : 'border-emerald-500/35 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {batchSummary.maxHistOverlap}/5
                        </strong>
                        {batchSummary.maxHistOverlapCount > 0 && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            ({batchSummary.maxHistOverlapCount} var.)
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  <div
                    className={`flex items-center justify-between gap-2 ${
                      allDraws.length > 0
                        ? 'pt-2 border-t border-slate-200/70 dark:border-[#22304a]'
                        : ''
                    }`}
                  >
                    <div
                      role="group"
                      aria-label="Format copiere și export"
                      className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100/90 dark:bg-[#182338]"
                    >
                      <button
                        type="button"
                        onClick={() => setExportFormat('detailed')}
                        className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          exportFormat === 'detailed'
                            ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Detaliat
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportFormat('simple')}
                        className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          exportFormat === 'simple'
                            ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Doar nr.
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportTxt}
                      className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export .txt</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Desktop Batch Coverage & Export Panel (always visible, zero extra click) */}
        {generatedCombos.length > 0 && (
          <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] shadow-xs px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                Acoperire lot:{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {batchSummary.uniqueMainCount}/50
                </strong>{' '}
                nr. ·{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {batchSummary.uniqueEuroCount}/12
                </strong>{' '}
                Euro
              </span>
              {allDraws.length > 0 && (
                <span className="text-slate-500 dark:text-slate-400">
                  Max potrivire istoric:{' '}
                  <strong
                    className={`font-mono-num ${
                      batchSummary.maxHistOverlap >= 4
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {batchSummary.maxHistOverlap}/5
                  </strong>
                </span>
              )}
              <button
                type="button"
                onClick={handleScrollToVariants}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[12px] font-semibold font-mono-num tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  genFeedbackFlash
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{generatedCombos.length.toLocaleString('ro-RO')} var.</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-auto shrink-0">
              <div
                role="group"
                aria-label="Format copiere și export"
                className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100/80 dark:bg-[#182338]"
              >
                <button
                  type="button"
                  onClick={() => setExportFormat('detailed')}
                  className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    exportFormat === 'detailed'
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Detaliat
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat('simple')}
                  className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    exportFormat === 'simple'
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Doar nr.
                </button>
              </div>

              <button
                type="button"
                onClick={handleExportTxt}
                className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export .txt</span>
              </button>
            </div>
          </div>
        )}

        {/* Unified Live & Simulation Verification Panel (always visible between Acoperire lot and Pag.) */}
        {(() => {
          const showLivePane =
            hasLiveSelection &&
            (effectiveVerifyView === 'live' || effectiveVerifyView === 'both');
          const showTargetPane =
            Boolean(nextTargetDraw) &&
            (effectiveVerifyView === 'target' || effectiveVerifyView === 'both');
          const isBothLayout = hasUnifiedVerifyPanel && effectiveVerifyView === 'both';

          const liveShortDate = matchedLiveDraw
            ? matchedLiveDraw.date.slice(0, 5)
            : null;
          const targetShortDate = nextTargetDraw
            ? nextTargetDraw.date.slice(0, 5)
            : null;
          const hasCompleteLiveDraw = liveDrawObject !== null;
          const showLiveSlotStrip = hasLiveSelection && !hasCompleteLiveDraw;

          const isLiveCardActive = activeGeneratePanel === 'live';
          const isTargetCardActive = activeGeneratePanel === 'target';

          const livePaneContent = showLivePane ? (
            <div
              data-panel-active={isLiveCardActive ? 'true' : 'false'}
              onPointerDownCapture={() => handleSelectVerifyPanel('live')}
              onFocusCapture={() => handleSelectVerifyPanel('live')}
              className={`flex flex-col gap-2.5 h-full rounded-2xl border p-2 sm:p-2.5 transition-all ${
                !hasUnifiedVerifyPanel || isLiveCardActive
                  ? 'border-emerald-500/60 bg-emerald-500/[0.045] dark:bg-emerald-500/[0.04] ring-1 ring-emerald-500/20 shadow-[0_0_20px_-4px_rgba(16,185,129,0.22)]'
                  : 'border-emerald-500/25 bg-emerald-500/[0.015] dark:bg-emerald-500/[0.012] opacity-95 hover:border-emerald-500/45'
              }`}
            >
              {/* Row 1 (Selector + Buttons): In Ambele mode, split into 2 crisp fixed lines matching Țintă */}
              {isBothLayout ? (
                <div className="space-y-2">
                  <div className="min-h-[34px] flex items-center">
                    {allDraws.length > 0 && (
                      <div className="w-full min-w-0">{renderLiveDrawPicker(true)}</div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 min-h-[32px]">
                    {latestDrawForLive && !isLatestLoadedInLive && (
                      <button
                        type="button"
                        onClick={handleImportLatestToLive}
                        aria-label={`Importă ultima extragere (${latestDrawForLive.date})`}
                        title={`Importă ultima extragere (${latestDrawForLive.date}): ${formatLiveText(
                          [...latestDrawForLive.mainNumbers].sort((a, b) => a - b),
                          [...latestDrawForLive.euroNumbers].sort((a, b) => a - b)
                        )}`}
                        className="h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/45 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/65 text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                        <span>Ultima</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsLivePaneCollapsed((v) => !v)}
                      aria-expanded={!isLivePaneCollapsed}
                      aria-label={isLivePaneCollapsed ? 'Arată cardul live' : 'Ascunde cardul live'}
                      title={isLivePaneCollapsed ? 'Arată cardul live' : 'Ascunde cardul live'}
                      className="h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-white/90 dark:bg-[#131c2e] text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {isLivePaneCollapsed ? (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Arată</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Ascunde</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openLiveModalAt()}
                      className="h-[32px] px-2.5 rounded-lg border border-sky-500/45 bg-white/90 dark:bg-[#131c2e] text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/60 text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Editează
                    </button>
                    <button
                      type="button"
                      onClick={handleClearLive}
                      aria-label="Resetează numerele live selectate"
                      title="Resetează numerele live selectate"
                      className="h-[32px] px-2.5 rounded-lg border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 min-h-[34px]">
                  {allDraws.length > 0 && (
                    <div className="min-w-0 flex-1 basis-[215px]">
                      {renderLiveDrawPicker(true)}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {latestDrawForLive && !isLatestLoadedInLive && (
                      <button
                        type="button"
                        onClick={handleImportLatestToLive}
                        aria-label={`Importă ultima extragere (${latestDrawForLive.date})`}
                        title={`Importă ultima extragere (${latestDrawForLive.date}): ${formatLiveText(
                          [...latestDrawForLive.mainNumbers].sort((a, b) => a - b),
                          [...latestDrawForLive.euroNumbers].sort((a, b) => a - b)
                        )}`}
                        className="h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/45 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/65 text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                        <span>Ultima</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsLivePaneCollapsed((v) => !v)}
                      aria-expanded={!isLivePaneCollapsed}
                      aria-label={isLivePaneCollapsed ? 'Arată cardul live' : 'Ascunde cardul live'}
                      title={isLivePaneCollapsed ? 'Arată cardul live' : 'Ascunde cardul live'}
                      className="h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-white/90 dark:bg-[#131c2e] text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {isLivePaneCollapsed ? (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Arată</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Ascunde</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openLiveModalAt()}
                      className="h-[32px] px-2.5 rounded-lg border border-sky-500/45 bg-white/90 dark:bg-[#131c2e] text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/60 text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Editează
                    </button>
                    <button
                      type="button"
                      onClick={handleClearLive}
                      aria-label="Resetează numerele live selectate"
                      title="Resetează numerele live selectate"
                      className="h-[32px] px-2.5 rounded-lg border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Standalone label row (hidden when unified tab bar already shows "Live XX.XX") */}
              {!hasUnifiedVerifyPanel && !isLivePaneCollapsed && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] sm:text-[13px]">
                  <span className="inline-flex items-center gap-1.5 font-mono-num tabular-nums font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                    <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse shrink-0" />
                    <span>
                      {hasCompleteLiveDraw
                        ? `Live${liveShortDate ? ` ${liveShortDate}` : ''}`
                        : `Live: ${liveMain.length}/5 nr. · ${liveEuro.length}/2 E`}
                    </span>
                  </span>
                  {hasCompleteLiveDraw && (
                    <button
                      type="button"
                      onClick={onOpenNumbersModal}
                      className="lg:hidden min-h-[30px] px-2.5 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white/90 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#1b273d] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span>Liste &amp; Selecție</span>
                      {selectorActiveCount > 0 && (
                        <span className="font-mono-num text-[11px] font-bold text-sky-600 dark:text-sky-400">
                          ({selectorActiveCount})
                        </span>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Partial selection slots ONLY when < 5+2 numbers are entered and pane is expanded */}
              {showLiveSlotStrip && !isLivePaneCollapsed && (
                <div
                  className="flex flex-nowrap items-center justify-between sm:justify-start gap-1 min-[390px]:gap-1.5 sm:gap-2"
                  aria-label="Completează numerele live rămase"
                >
                  {Array.from({ length: 5 }, (_, idx) => {
                    const n = liveMain[idx];
                    if (n !== undefined) {
                      const { category } = analyzeNumber(n);
                      return (
                        <button
                          key={`inline-live-m-${idx}`}
                          type="button"
                          onClick={() => openLiveModalAt('main')}
                          aria-label={`Numărul ${idx + 1}: ${n}. Editează numerele 1–50`}
                          className={`w-[34px] h-[34px] sm:w-9 sm:h-9 shrink-0 rounded-full font-mono-num tabular-nums text-[13px] sm:text-sm font-bold inline-flex items-center justify-center ring-2 ring-blue-500/55 transition-transform hover:scale-105 active:scale-95 cursor-pointer ${PARITY_META[category].bgClass}`}
                        >
                          {n}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={`inline-live-m-${idx}`}
                        type="button"
                        onClick={() => openLiveModalAt('main')}
                        aria-label={`Poziția ${idx + 1} liberă. Alege din 1–50`}
                        className="w-[34px] h-[34px] sm:w-9 sm:h-9 shrink-0 rounded-full border border-dashed border-slate-300 dark:border-[#334666] bg-white/40 dark:bg-[#131c2e]/50 text-slate-500 dark:text-slate-400 hover:border-sky-500 font-mono-num text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                  <span
                    aria-hidden="true"
                    className="px-0.5 text-xs sm:text-sm font-bold text-slate-400 dark:text-slate-500 select-none shrink-0"
                  >
                    +
                  </span>
                  {Array.from({ length: 2 }, (_, idx) => {
                    const e = liveEuro[idx];
                    if (e !== undefined) {
                      const { category } = analyzeNumber(e);
                      return (
                        <button
                          key={`inline-live-e-${idx}`}
                          type="button"
                          onClick={() => openLiveModalAt('euro')}
                          aria-label={`Euro ${idx + 1}: ${e}. Editează numerele Euro 1–12`}
                          className={`w-[34px] h-[34px] sm:w-9 sm:h-9 shrink-0 rounded-full font-mono-num tabular-nums text-[13px] sm:text-sm font-bold inline-flex items-center justify-center ring-2 ring-amber-500/70 transition-transform hover:scale-105 active:scale-95 cursor-pointer ${PARITY_META[category].bgClass}`}
                        >
                          {e}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={`inline-live-e-${idx}`}
                        type="button"
                        onClick={() => openLiveModalAt('euro')}
                        aria-label={`Euro ${idx + 1} liber. Alege din 1–12`}
                        className="w-[34px] h-[34px] sm:w-9 sm:h-9 shrink-0 rounded-full border border-dashed border-amber-400/60 bg-white/40 dark:bg-[#131c2e]/50 text-amber-600/80 dark:text-amber-400/80 hover:border-amber-500 font-mono-num text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                      >
                        E{idx + 1}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Row 2 + 3: Collapsed thin strip OR full layout */}
              {isLivePaneCollapsed ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-slate-700 dark:text-slate-200">
                  {generatedCombos.length > 0 && liveEvalResult ? (
                    <>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>
                          Cel mai bun:{' '}
                          <strong
                            className={`font-mono-num tabular-nums ${
                              liveEvalResult.bestTier !== null
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-sky-600 dark:text-sky-400'
                            }`}
                          >
                            {liveEvalResult.bestPattern}
                            {liveEvalResult.isCompleteDraw && liveEvalResult.bestTier !== null
                              ? ` · Cat. ${liveEvalResult.bestTier}`
                              : ''}
                          </strong>{' '}
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({liveEvalResult.bestCount} var.)
                          </span>
                        </span>
                        {liveEvalResult.isCompleteDraw && (
                          <span className="text-slate-600 dark:text-slate-300 font-mono-num tabular-nums whitespace-nowrap">
                            Premii:{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {liveEvalResult.winningCount}
                            </strong>
                            /{generatedCombos.length}
                          </span>
                        )}
                      </div>
                      <div
                        role="group"
                        aria-label="Sortare și filtrare după verificare live"
                        className="inline-grid grid-cols-3 p-0.5 rounded-xl border border-emerald-500/25 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e] w-full sm:w-auto sm:min-w-[270px]"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'default')}
                          className={getSortBtnClass('live', 'default', 'sm')}
                        >
                          Ordine
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'best')}
                          className={getSortBtnClass('live', 'best', 'sm')}
                        >
                          Cele mai bune
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'winners')}
                          className={getSortBtnClass('live', 'winners', 'sm')}
                        >
                          {liveEvalResult.isCompleteDraw ? 'Doar premii' : 'Cu potriviri'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                      {hasCompleteLiveDraw
                        ? `Live${liveShortDate ? ` ${liveShortDate}` : ''} activ · Generează variante pentru scor`
                        : `Selectate: ${liveMain.length}/5 · ${liveEuro.length}/2 E`}
                    </span>
                  )}
                </div>
              ) : isBothLayout ? (
                <div className="flex flex-col flex-1 gap-2.5">
                  <div className="min-h-[24px] flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[12.5px] text-slate-700 dark:text-slate-200">
                    {generatedCombos.length > 0 && liveEvalResult ? (
                      <>
                        <span>
                          Cel mai bun:{' '}
                          <strong
                            className={`font-mono-num tabular-nums ${
                              liveEvalResult.bestTier !== null
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-sky-600 dark:text-sky-400'
                            }`}
                          >
                            {liveEvalResult.bestPattern}
                            {liveEvalResult.isCompleteDraw && liveEvalResult.bestTier !== null
                              ? ` · Cat. ${liveEvalResult.bestTier}`
                              : ''}
                          </strong>{' '}
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({liveEvalResult.bestCount} var.)
                          </span>
                        </span>
                        {liveEvalResult.isCompleteDraw && (
                          <span className="text-slate-600 dark:text-slate-300 font-mono-num tabular-nums whitespace-nowrap">
                            Premii:{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {liveEvalResult.winningCount}
                            </strong>
                            /{generatedCombos.length}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                        {hasCompleteLiveDraw
                          ? 'Generează variante pentru scor'
                          : `Selectate: ${liveMain.length}/5 · ${liveEuro.length}/2 E`}
                      </span>
                    )}
                  </div>

                  {liveDrawObject && (
                    <div className="max-w-[440px] w-full">
                      {renderInteractiveDrawCard(
                        liveDrawObject,
                        liveDrawNumber,
                        'emerald',
                        hasUnifiedVerifyPanel && isLiveCardActive
                      )}
                    </div>
                  )}

                  {generatedCombos.length > 0 && liveEvalResult && (
                    <div className="mt-auto pt-1 space-y-2">
                      {liveEvalResult.isCompleteDraw &&
                        liveEvalResult.tierBreakdown.length > 0 && (
                          <p className="text-xs font-mono-num tabular-nums text-slate-600 dark:text-slate-400">
                            Categorii:{' '}
                            {liveEvalResult.tierBreakdown
                              .map((tb) => `${tb.pattern} (${tb.count})`)
                              .join(' · ')}
                          </p>
                        )}
                      <div
                        role="group"
                        aria-label="Sortare și filtrare după verificare live"
                        className="grid grid-cols-3 p-1 rounded-xl border border-emerald-500/25 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e] w-full"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'default')}
                          className={getSortBtnClass('live', 'default', 'md')}
                        >
                          Ordine
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'best')}
                          className={getSortBtnClass('live', 'best', 'md')}
                        >
                          Cele mai bune
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'winners')}
                          className={getSortBtnClass('live', 'winners', 'md')}
                        >
                          {liveEvalResult.isCompleteDraw ? 'Doar premii' : 'Cu potriviri'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className={
                    hasCompleteLiveDraw
                      ? 'grid grid-cols-1 xl:grid-cols-[minmax(0,410px)_1fr] gap-3 items-start'
                      : 'space-y-2.5'
                  }
                >
                  {liveDrawObject && (
                    <div className="max-w-[440px] w-full">
                      {renderInteractiveDrawCard(
                        liveDrawObject,
                        liveDrawNumber,
                        'emerald',
                        hasUnifiedVerifyPanel && isLiveCardActive
                      )}
                    </div>
                  )}

                  {generatedCombos.length > 0 && liveEvalResult && (
                    <div
                      className={`space-y-2 ${
                        hasCompleteLiveDraw
                          ? 'rounded-xl border border-emerald-500/25 bg-white/75 dark:bg-[#111a2c]/80 p-3'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] sm:text-[13px] text-slate-700 dark:text-slate-200">
                        <span>
                          Cel mai bun:{' '}
                          <strong
                            className={`font-mono-num tabular-nums ${
                              liveEvalResult.bestTier !== null
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-sky-600 dark:text-sky-400'
                            }`}
                          >
                            {liveEvalResult.bestPattern}
                            {liveEvalResult.isCompleteDraw && liveEvalResult.bestTier !== null
                              ? ` · Cat. ${liveEvalResult.bestTier}`
                              : ''}
                          </strong>{' '}
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({liveEvalResult.bestCount} var.)
                          </span>
                        </span>
                        {liveEvalResult.isCompleteDraw && (
                          <span className="text-slate-600 dark:text-slate-300 font-mono-num tabular-nums whitespace-nowrap">
                            Premii:{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {liveEvalResult.winningCount}
                            </strong>
                            /{generatedCombos.length}
                          </span>
                        )}
                      </div>

                      {liveEvalResult.isCompleteDraw &&
                        liveEvalResult.tierBreakdown.length > 0 && (
                          <p className="text-xs font-mono-num tabular-nums text-slate-600 dark:text-slate-400">
                            Categorii:{' '}
                            {liveEvalResult.tierBreakdown
                              .map((tb) => `${tb.pattern} (${tb.count})`)
                              .join(' · ')}
                          </p>
                        )}

                      <div
                        role="group"
                        aria-label="Sortare și filtrare după verificare live"
                        className="grid grid-cols-3 p-1 rounded-xl border border-emerald-500/25 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e] w-full"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'default')}
                          className={getSortBtnClass('live', 'default', 'md')}
                        >
                          Ordine
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'best')}
                          className={getSortBtnClass('live', 'best', 'md')}
                        >
                          Cele mai bune
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSort('live', 'winners')}
                          className={getSortBtnClass('live', 'winners', 'md')}
                        >
                          {liveEvalResult.isCompleteDraw ? 'Doar premii' : 'Cu potriviri'}
                        </button>
                      </div>

                      {!hasUnifiedVerifyPanel && hasCompleteLiveDraw && (
                        <p className="text-xs text-emerald-900/75 dark:text-emerald-200/70 leading-snug pt-0.5">
                          Click pe bile, L1–L4, Σ/U sau etichete pentru reguli ({fixMode ? 'Fix ON' : 'Fix OFF'}).
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null;

          const targetPaneContent =
            showTargetPane && nextTargetDraw ? (
              <div
                data-panel-active={isTargetCardActive ? 'true' : 'false'}
                onPointerDownCapture={() => handleSelectVerifyPanel('target')}
                onFocusCapture={() => handleSelectVerifyPanel('target')}
                className={`flex flex-col gap-2.5 h-full rounded-2xl border p-2 sm:p-2.5 transition-all ${
                  !hasUnifiedVerifyPanel || isTargetCardActive
                    ? 'border-amber-500/60 bg-amber-500/[0.045] dark:bg-amber-500/[0.04] ring-1 ring-amber-500/20 shadow-[0_0_20px_-4px_rgba(245,158,11,0.22)]'
                    : 'border-amber-500/25 bg-amber-500/[0.015] dark:bg-amber-500/[0.012] opacity-95 hover:border-amber-500/45'
                }`}
              >
                {/* Row 1 (Identity + Action Buttons): In Ambele mode, mirror Live's exact 2-line toolbar */}
                {isBothLayout ? (
                  <div className="space-y-2">
                    <div className="min-h-[34px] px-3 rounded-xl border border-amber-500/40 bg-white/80 dark:bg-[#131c2e]/90 flex items-center justify-between gap-2 text-[12.5px] font-bold text-amber-900 dark:text-amber-200">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Target className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span className="font-mono-num truncate">
                          Țintă reală · {nextTargetDraw.date}
                        </span>
                      </span>
                      <span className="text-[11px] font-semibold text-amber-700/80 dark:text-amber-300/80 whitespace-nowrap shrink-0">
                        Simulare
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 min-h-[32px]">
                      <button
                        type="button"
                        onClick={onToggleRevealTarget}
                        aria-expanded={revealTarget}
                        aria-label={revealTarget ? 'Ascunde numerele țintei' : 'Arată numerele țintei'}
                        title={revealTarget ? 'Ascunde numerele țintei' : 'Arată numerele țintei și compară'}
                        className="h-[32px] px-2.5 rounded-lg border border-amber-500/50 bg-white/90 dark:bg-[#131c2e] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        {revealTarget ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 shrink-0" />
                            <span>Ascunde</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Arată</span>
                          </>
                        )}
                      </button>
                      {onSaveSimulationStep && cutoffDraw && (
                        <button
                          type="button"
                          onClick={handleSaveCurrentSimulationStep}
                          title={
                            savedJournalEntryForTarget
                              ? 'Actualizează acest pas în Jurnalul de simulare'
                              : 'Salvează rezultatul acestui pas în Jurnalul de simulare'
                          }
                          className={`h-[32px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            stepSavedFlash || savedJournalEntryForTarget
                              ? 'border-emerald-500/55 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300'
                              : 'border-amber-500/50 bg-white/90 dark:bg-[#131c2e] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60'
                          }`}
                        >
                          {stepSavedFlash || savedJournalEntryForTarget ? (
                            <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {stepSavedFlash
                              ? 'Salvat!'
                              : savedJournalEntryForTarget
                                ? 'Actualizează'
                                : 'Salvează pasul'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 min-h-[34px]">
                    <div className="flex items-center gap-1.5 text-[13px] sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                      <Target className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>
                        Țintă reală:{' '}
                        <span className="font-mono-num">{nextTargetDraw.date}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!hasUnifiedVerifyPanel && (
                        <button
                          type="button"
                          onClick={() => openLiveModalAt()}
                          aria-label="Verificare extragere în direct"
                          title="Deschide Verificare extragere în direct"
                          className="h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-50/90 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-xs font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Verificare live</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onToggleRevealTarget}
                        aria-expanded={revealTarget}
                        aria-label={revealTarget ? 'Ascunde numerele țintei' : 'Arată numerele țintei'}
                        title={revealTarget ? 'Ascunde numerele țintei' : 'Arată numerele țintei și compară'}
                        className="h-[32px] px-2.5 rounded-lg border border-amber-500/50 bg-white/90 dark:bg-[#131c2e] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        {revealTarget ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 shrink-0" />
                            <span>Ascunde</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Arată</span>
                          </>
                        )}
                      </button>
                      {onSaveSimulationStep && cutoffDraw && (
                        <button
                          type="button"
                          onClick={handleSaveCurrentSimulationStep}
                          title={
                            savedJournalEntryForTarget
                              ? 'Actualizează acest pas în Jurnalul de simulare'
                              : 'Salvează rezultatul acestui pas în Jurnalul de simulare'
                          }
                          className={`h-[32px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            stepSavedFlash || savedJournalEntryForTarget
                              ? 'border-emerald-500/55 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300'
                              : 'border-amber-500/50 bg-white/90 dark:bg-[#131c2e] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60'
                          }`}
                        >
                          {stepSavedFlash || savedJournalEntryForTarget ? (
                            <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {stepSavedFlash
                              ? 'Salvat!'
                              : savedJournalEntryForTarget
                                ? 'Actualizează'
                                : 'Salvează pasul'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!revealTarget ? (
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[12.5px] sm:text-[13px] text-slate-700 dark:text-slate-200">
                    {generatedCombos.length > 0 && targetEvalResult ? (
                      <>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>
                            Cel mai bun:{' '}
                            <strong
                              className={`font-mono-num tabular-nums ${
                                targetEvalResult.bestTier !== null
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-sky-600 dark:text-sky-400'
                              }`}
                            >
                              {targetEvalResult.bestPattern}
                              {targetEvalResult.isCompleteDraw && targetEvalResult.bestTier !== null
                                ? ` · Cat. ${targetEvalResult.bestTier}`
                                : ''}
                            </strong>{' '}
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              ({targetEvalResult.bestCount} var.)
                            </span>
                          </span>
                          {targetEvalResult.isCompleteDraw && (
                            <span className="text-slate-600 dark:text-slate-300 font-mono-num tabular-nums whitespace-nowrap">
                              Premii:{' '}
                              <strong className="text-slate-900 dark:text-white">
                                {targetEvalResult.winningCount}
                              </strong>
                              /{generatedCombos.length}
                            </span>
                          )}
                        </div>
                        <div
                          role="group"
                          aria-label="Sortare și filtrare după extragerea țintă"
                          className="inline-grid grid-cols-3 p-0.5 rounded-xl border border-amber-500/25 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e] w-full sm:w-auto sm:min-w-[270px]"
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectSort('target', 'default')}
                            className={getSortBtnClass('target', 'default', 'sm')}
                          >
                            Ordine
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectSort('target', 'best')}
                            className={getSortBtnClass('target', 'best', 'sm')}
                          >
                            Cele mai bune
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectSort('target', 'winners')}
                            className={getSortBtnClass('target', 'winners', 'sm')}
                          >
                            Doar premii
                          </button>
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                        {`Țintă${targetShortDate ? ` ${targetShortDate}` : ''} activă · Generează variante pentru scor`}
                      </span>
                    )}
                  </div>
                ) : isBothLayout ? (
                    <div className="flex flex-col flex-1 gap-2.5">
                      {/* Row 3: Identical summary format to Live ("Cel mai bun: ... · Premii: X/Y") */}
                      <div className="min-h-[24px] flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[12.5px] text-slate-700 dark:text-slate-200">
                        {generatedCombos.length > 0 && targetEvalResult ? (
                          <>
                            <span>
                              Cel mai bun:{' '}
                              <strong
                                className={`font-mono-num tabular-nums ${
                                  targetEvalResult.bestTier !== null
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-sky-600 dark:text-sky-400'
                                }`}
                              >
                                {targetEvalResult.bestPattern}
                                {targetEvalResult.isCompleteDraw && targetEvalResult.bestTier !== null
                                  ? ` · Cat. ${targetEvalResult.bestTier}`
                                  : ''}
                              </strong>{' '}
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                ({targetEvalResult.bestCount} var.)
                              </span>
                            </span>
                            {targetEvalResult.isCompleteDraw && (
                              <span className="text-slate-600 dark:text-slate-300 font-mono-num tabular-nums whitespace-nowrap">
                                Premii:{' '}
                                <strong className="text-slate-900 dark:text-white">
                                  {targetEvalResult.winningCount}
                                </strong>
                                /{generatedCombos.length}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                            Generează variante pentru scor
                          </span>
                        )}
                      </div>

                      {/* Row 4: Target DrawCard (aligned horizontally with Live DrawCard) */}
                      <div className="max-w-[440px] w-full">
                        {renderInteractiveDrawCard(
                          nextTargetDraw,
                          undefined,
                          'amber',
                          hasUnifiedVerifyPanel && isTargetCardActive
                        )}
                      </div>

                      {/* Row 5 + 6: Identical Categorii + Sort bar pinned to bottom flush with Live */}
                      {generatedCombos.length > 0 && targetEvalResult && (
                        <div className="mt-auto pt-1 space-y-2">
                          {targetEvalResult.isCompleteDraw &&
                            targetEvalResult.tierBreakdown.length > 0 && (
                              <p className="text-xs font-mono-num tabular-nums text-slate-600 dark:text-slate-400">
                                Categorii:{' '}
                                {targetEvalResult.tierBreakdown
                                  .map((tb) => `${tb.pattern} (${tb.count})`)
                                  .join(' · ')}
                              </p>
                            )}
                          <div
                            role="group"
                            aria-label="Sortare și filtrare după extragerea țintă"
                            className="grid grid-cols-3 p-1 rounded-xl border border-amber-500/25 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e] w-full"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectSort('target', 'default')}
                              className={getSortBtnClass('target', 'default', 'md')}
                            >
                              Ordine
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectSort('target', 'best')}
                              className={getSortBtnClass('target', 'best', 'md')}
                            >
                              Cele mai bune
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectSort('target', 'winners')}
                              className={getSortBtnClass('target', 'winners', 'md')}
                            >
                              Doar premii
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-amber-400/30 grid grid-cols-1 xl:grid-cols-[minmax(0,410px)_1fr] gap-3 items-start">
                      <div className="max-w-[440px] w-full">
                        {renderInteractiveDrawCard(
                          nextTargetDraw,
                          undefined,
                          'amber',
                          hasUnifiedVerifyPanel && isTargetCardActive
                        )}
                      </div>
                      <div className="rounded-xl border border-amber-400/35 bg-white/75 dark:bg-[#131c2e]/85 p-3 space-y-2.5">
                        {generatedCombos.length > 0 && targetEvalResult && (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] sm:text-[13px] text-slate-700 dark:text-slate-200">
                              <span>
                                Cel mai bun:{' '}
                                <strong
                                  className={`font-mono-num tabular-nums ${
                                    targetEvalResult.bestTier !== null
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-sky-600 dark:text-sky-400'
                                  }`}
                                >
                                  {targetEvalResult.bestPattern}
                                  {targetEvalResult.isCompleteDraw && targetEvalResult.bestTier !== null
                                    ? ` · Cat. ${targetEvalResult.bestTier}`
                                    : ''}
                                </strong>{' '}
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  ({targetEvalResult.bestCount} var.)
                                </span>
                              </span>
                              {targetEvalResult.isCompleteDraw && (
                                <span className="text-slate-600 dark:text-slate-300 font-mono-num tabular-nums whitespace-nowrap">
                                  Premii:{' '}
                                  <strong className="text-slate-900 dark:text-white">
                                    {targetEvalResult.winningCount}
                                  </strong>
                                  /{generatedCombos.length}
                                </span>
                              )}
                            </div>

                            {targetEvalResult.isCompleteDraw &&
                              targetEvalResult.tierBreakdown.length > 0 && (
                                <p className="text-xs font-mono-num tabular-nums text-slate-600 dark:text-slate-400">
                                  Categorii:{' '}
                                  {targetEvalResult.tierBreakdown
                                    .map((tb) => `${tb.pattern} (${tb.count})`)
                                    .join(' · ')}
                                </p>
                              )}

                            <div
                              role="group"
                              aria-label="Sortare și filtrare după extragerea țintă"
                              className="grid grid-cols-3 p-1 rounded-xl border border-amber-500/25 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e] w-full"
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectSort('target', 'default')}
                                className={getSortBtnClass('target', 'default', 'md')}
                              >
                                Ordine
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectSort('target', 'best')}
                                className={getSortBtnClass('target', 'best', 'md')}
                              >
                                Cele mai bune
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectSort('target', 'winners')}
                                className={getSortBtnClass('target', 'winners', 'md')}
                              >
                                Doar premii
                              </button>
                            </div>
                          </>
                        )}
                        {!hasUnifiedVerifyPanel && (
                          <>
                            <p className="text-xs text-amber-900/80 dark:text-amber-200/75 leading-snug">
                              Click pe bile, L1–L4, Σ/U sau etichete pentru reguli ({fixMode ? 'Fix ON' : 'Fix OFF'}).
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={onOpenNumbersModal}
                                className="lg:hidden min-h-[32px] px-2.5 rounded-lg border border-amber-500/40 bg-white/90 dark:bg-[#131c2e] hover:bg-amber-100 dark:hover:bg-amber-950/60 text-xs font-semibold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Wand2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                                <span>Liste &amp; Selecție</span>
                                {selectorActiveCount > 0 && (
                                  <span className="font-mono-num text-[11px] font-bold text-sky-600 dark:text-sky-400">
                                    ({selectorActiveCount})
                                  </span>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={handleSendTargetToLive}
                                title={`Trimite ${nextTargetDraw.mainNumbers.join(', ')} + ${nextTargetDraw.euroNumbers.join(', ')} în Panoul live`}
                                className="min-h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-50/90 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                              >
                                <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>Trimite în Live</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
              </div>
            ) : null;

          if (hasUnifiedVerifyPanel) {
            return (
              <section
                aria-label="Panou unificat de verificare Live și Simulare"
                className="rounded-2xl border border-slate-200/90 dark:border-[#26354f] bg-white/85 dark:bg-[#0f172a]/90 shadow-xs overflow-hidden"
              >
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-3.5 py-2 bg-slate-50/90 dark:bg-[#101829] ${
                    !isVerifyPanelCollapsed
                      ? 'border-b border-slate-200/80 dark:border-[#22304a]'
                      : ''
                  }`}
                >
                  <div
                    role="tablist"
                    aria-label="Alege ce panou de verificare afișezi"
                    className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-white dark:bg-[#131c2e]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveVerifyView === 'live'}
                      onClick={() => {
                        setVerifyView('live');
                        handleSelectVerifyPanel('live');
                        setIsVerifyPanelCollapsed(false);
                      }}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        effectiveVerifyView === 'live'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
                      }`}
                    >
                      <Radio className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Live{liveShortDate ? ` ${liveShortDate}` : ''}
                      </span>
                      {generatedCombos.length > 0 && liveEvalResult && (
                        <span
                          className={`font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md leading-none ${
                            effectiveVerifyView === 'live'
                              ? 'bg-white/20 text-white'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {liveEvalResult.bestPattern}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveVerifyView === 'target'}
                      onClick={() => {
                        setVerifyView('target');
                        handleSelectVerifyPanel('target');
                        setIsVerifyPanelCollapsed(false);
                      }}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        effectiveVerifyView === 'target'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300'
                      }`}
                    >
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Țintă{targetShortDate ? ` ${targetShortDate}` : ''}
                      </span>
                      {bestTargetEval && (
                        <span
                          className={`font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md leading-none ${
                            effectiveVerifyView === 'target'
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {bestTargetEval.pattern}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveVerifyView === 'both'}
                      onClick={() => {
                        setVerifyView('both');
                        setIsVerifyPanelCollapsed(false);
                      }}
                      className={`hidden md:inline-flex min-h-[32px] px-2.5 rounded-lg text-xs font-bold items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        effectiveVerifyView === 'both'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300'
                      }`}
                    >
                      <span>Ambele</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-auto">
                    <button
                      type="button"
                      disabled={
                        !isHuntingTarget &&
                        isTargetGenerateMode &&
                        targetCompatibility?.reachableTargets.length === 0
                      }
                      onClick={handlePrimaryGenerate}
                      className={`hidden lg:inline-flex h-[34px] px-4 rounded-xl text-[13px] font-bold items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                        isHuntingTarget
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : isTargetGenerateMode
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : isLiveGenerateMode
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {isHuntingTarget ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                          <span>Oprește</span>
                        </>
                      ) : (
                        <>
                          {isTargetGenerateMode ? (
                            <Target className="w-4 h-4 shrink-0" />
                          ) : (
                            <Sparkles className="w-4 h-4 shrink-0" />
                          )}
                          <span>
                            {genFeedbackFlash && generatedCombos.length > 0
                              ? `✓ ${generatedCombos.length.toLocaleString('ro-RO')} generate`
                              : isTargetGenerateMode
                                ? 'Generează'
                                : config.generateMode === 'all'
                                  ? 'Generează toate'
                                  : lockedCount > 0
                                    ? `Regenerează (${config.count - lockedCount} libere)`
                                    : 'Generează'}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopy}
                      disabled={generatedCombos.length === 0}
                      title={
                        exportFormat === 'simple'
                          ? 'Copiază variantele în format simplu (doar numere)'
                          : 'Copiază variantele în format detaliat'
                      }
                      className="hidden lg:inline-flex h-[34px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] font-semibold text-slate-800 dark:text-slate-100 items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Copiat</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 shrink-0" />
                          <span>Copiază</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsVerifyPanelCollapsed((v) => !v)}
                      aria-expanded={!isVerifyPanelCollapsed}
                      aria-label={
                        isVerifyPanelCollapsed
                          ? 'Arată panoul de verificare'
                          : 'Ascunde panoul de verificare'
                      }
                      title={
                        isVerifyPanelCollapsed
                          ? 'Arată panourile Live și Țintă'
                          : 'Restrânge panourile Live și Țintă'
                      }
                      className="h-[34px] w-[34px] rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#1b273d] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      {isVerifyPanelCollapsed ? (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                {!isVerifyPanelCollapsed && (
                  <div
                    className={
                      isBothLayout
                        ? 'p-2 sm:p-3 grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4'
                        : 'p-2 sm:p-3'
                    }
                  >
                    {livePaneContent}
                    {targetPaneContent}
                  </div>
                )}
              </section>
            );
          }

          if (hasLiveSelection) {
            return (
              <section
                aria-label="Rezumat verificare extragere în direct"
                className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-500/35 dark:border-emerald-500/30 px-3 sm:px-4 py-2.5 shadow-xs"
              >
                {livePaneContent}
              </section>
            );
          }

          if (nextTargetDraw) {
            return (
              <section
                aria-label="Panou verificare extragere țintă (Simulare)"
                className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-400/65 dark:border-amber-500/55 px-3.5 sm:px-4 py-3 shadow-xs"
              >
                {targetPaneContent}
              </section>
            );
          }

          return (
            <section
              aria-label="Verificare extragere în direct"
              className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-500/35 dark:border-emerald-500/30 px-3 sm:px-4 py-2.5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-bold text-emerald-800 dark:text-emerald-200 whitespace-nowrap shrink-0">
                  <Radio className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Verificare extragere în direct</span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 flex-1 sm:flex-initial min-w-0">
                  {allDraws.length > 0 && (
                    <div className="min-w-0 w-full sm:w-[250px]">
                      {renderLiveDrawPicker(true)}
                    </div>
                  )}
                  {latestDrawForLive && (
                    <button
                      type="button"
                      onClick={handleImportLatestToLive}
                      aria-label={`Importă ultima extragere (${latestDrawForLive.date})`}
                      title={`Importă ultima extragere (${latestDrawForLive.date}): ${formatLiveText(
                        [...latestDrawForLive.mainNumbers].sort((a, b) => a - b),
                        [...latestDrawForLive.euroNumbers].sort((a, b) => a - b)
                      )}`}
                      className="h-[32px] px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/45 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/65 text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                      <span>Ultima ({latestDrawForLive.date.slice(0, 5)})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openLiveModalAt()}
                    className="h-[32px] px-2.5 rounded-lg border border-sky-500/45 bg-white/90 dark:bg-[#131c2e] text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/60 text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Alege numere
                  </button>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Standalone Target Hunt Status Panel (separated above Generate / Copy bar) */}
        {huntStats &&
          (isHuntingTarget ||
            (isTargetGenerateMode &&
              (huntStats.attempts > 0 || Boolean(huntStats.statusNote)))) && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-amber-400/50 dark:border-amber-400/40 bg-amber-50/75 dark:bg-[#131c2e] px-3.5 py-2.5 text-xs space-y-1 shadow-xs"
            >
              {huntStats.attempts > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-slate-700 dark:text-slate-200">
                  <span>
                    Încercări:{' '}
                    <strong>{huntStats.attempts.toLocaleString('ro-RO')}</strong>
                  </span>
                  <span>
                    Variante:{' '}
                    <strong>
                      {huntStats.variantsChecked.toLocaleString('ro-RO')}
                    </strong>
                  </span>
                  {huntStats.bestPattern && (
                    <span>
                      Cel mai bun:{' '}
                      <strong
                        className={
                          huntStats.matchedPattern
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-sky-600 dark:text-sky-400'
                        }
                      >
                        {huntStats.bestPattern}
                        {huntStats.bestTier !== null
                          ? ` (Cat. ${huntStats.bestTier})`
                          : ''}
                      </strong>
                    </span>
                  )}
                </div>
              )}
              {huntStats.matchedPattern && (
                <p className="font-bold text-emerald-700 dark:text-emerald-300">
                  Țintă atinsă: {huntStats.matchedPattern}
                  {huntStats.matchedTier !== null
                    ? ` · Cat. ${huntStats.matchedTier}`
                    : ''}{' '}
                  — căutarea s-a oprit automat.
                </p>
              )}
              {huntStats.statusNote && (
                <p className="text-amber-800 dark:text-amber-300 leading-snug">
                  {huntStats.statusNote}
                </p>
              )}
            </div>
          )}

        {/* Standalone Desktop Primary Actions Panel (shown only when unified Live/Țintă header is absent) */}
        {!hasUnifiedVerifyPanel && (
          <div className="hidden lg:flex rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] px-3.5 py-2.5 shadow-xs items-center gap-2.5">
            <button
              type="button"
              disabled={
                !isHuntingTarget &&
                isTargetGenerateMode &&
                targetCompatibility?.reachableTargets.length === 0
              }
              onClick={handlePrimaryGenerate}
              className={`min-h-[42px] flex-1 px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                isHuntingTarget
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : isTargetGenerateMode
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : isLiveGenerateMode
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isHuntingTarget ? (
                <>
                  <Square className="w-4 h-4 fill-current shrink-0" />
                  <span>Oprește</span>
                </>
              ) : (
                <>
                  {isTargetGenerateMode ? (
                    <Target className="w-[18px] h-[18px] shrink-0" />
                  ) : (
                    <Sparkles className="w-[18px] h-[18px] shrink-0" />
                  )}
                  <span>
                    {genFeedbackFlash && generatedCombos.length > 0
                      ? `✓ ${generatedCombos.length.toLocaleString('ro-RO')} variante generate`
                      : isTargetGenerateMode
                        ? 'Generează'
                        : config.generateMode === 'all'
                          ? 'Generează toate'
                          : lockedCount > 0
                            ? `Regenerează (${config.count - lockedCount} libere)`
                            : 'Generează'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={generatedCombos.length === 0}
              title={
                exportFormat === 'simple'
                  ? 'Copiază variantele în format simplu (doar numere)'
                  : 'Copiază variantele în format detaliat'
              }
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-[18px] h-[18px] text-emerald-500 shrink-0" />
                  <span>Copiat</span>
                </>
              ) : (
                <>
                  <Copy className="w-[18px] h-[18px] shrink-0" />
                  <span>Copiază</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Clear visible confirmation directly beneath Generate + 1-click scroll to list */}
        {!isImpossible && generatedCombos.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px] transition-all ${
              genFeedbackFlash
                ? 'border-emerald-500/65 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200 shadow-sm'
                : 'border-slate-200/90 dark:border-[#26354f] bg-white/80 dark:bg-[#131c2e]/85 text-slate-700 dark:text-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <Check
                className={`w-4 h-4 shrink-0 ${
                  genFeedbackFlash
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-emerald-500/80 dark:text-emerald-400/80'
                }`}
              />
              <span className="font-semibold">
                <span className="font-mono-num tabular-nums">
                  {generatedCombos.length.toLocaleString('ro-RO')}
                </span>{' '}
                {generatedCombos.length === 1 ? 'variantă generată' : 'variante generate'}
              </span>
              {statusMessage && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  · {statusMessage}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleScrollToVariants}
                className="h-[28px] px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Vezi lista</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
              {onClearCombos && (
                <button
                  type="button"
                  onClick={handleClearGeneratedList}
                  title="Golește variantele generate (păstrează filtrele)"
                  className="h-[28px] px-2.5 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop Sticky Pagination (Pag.) + Variant Cards */}
        <div
          ref={variantsTopRef}
          className="lg:space-y-4 scroll-mt-[238px] md:scroll-mt-[260px] lg:scroll-mt-[136px]"
        >
          {generatedCombos.length > 0 && displayItems.length > 0 && totalPages > 1 && (
            <div className="hidden lg:flex lg:sticky lg:top-[136px] z-[12] rounded-2xl bg-white/95 dark:bg-[#131c2e]/95 backdrop-blur-md border border-slate-200/90 dark:border-[#26354f] px-3.5 py-2 shadow-sm items-center justify-between gap-2">
              <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                  Pag.{' '}
                  <strong className="font-mono-num text-slate-900 dark:text-white">
                    {safePage}
                  </strong>
                  /
                  <strong className="font-mono-num text-slate-900 dark:text-white">
                    {totalPages}
                  </strong>
                </span>
                <span className="text-xs font-mono-num text-slate-400 dark:text-slate-500 whitespace-nowrap">
                  ({pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, displayItems.length)} /{' '}
                  {displayItems.length.toLocaleString('ro-RO')})
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                {totalPages > 2 && (
                  <div className="relative shrink-0">
                    <select
                      aria-label="Sari la pagina"
                      value={safePage}
                      onChange={(e) => handleChangePage(Number(e.target.value))}
                      className="min-h-[34px] appearance-none rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] pl-2.5 pr-7 text-xs font-mono-num font-semibold text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
                    >
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <option key={`top-pg-${p}`} value={p}>
                          Pag. {p}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                    />
                  </div>
                )}
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => handleChangePage(Math.max(1, safePage - 1))}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden min-[390px]:inline">Înapoi</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => handleChangePage(Math.min(totalPages, safePage + 1))}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                  <span className="hidden min-[390px]:inline">Înainte</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                {onClearCombos && (
                  <button
                    type="button"
                    onClick={handleClearGeneratedList}
                    aria-label="Resetează variantele din pagini"
                    title="Golește variantele generate (păstrează filtrele)"
                    className="min-h-[34px] px-2.5 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-[13px] font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          )}

        {generatedCombos.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-6 text-center space-y-2 shadow-xs">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              {isImpossible
                ? 'Nicio variantă validă pentru regulile curente'
                : 'Nicio variantă generată momentan'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isImpossible
                ? 'Generatorul nu relaxează regulile strict incompatibile. Elimină un cip activ din panoul stâng și apasă Generează.'
                : 'Apasă Generează pentru a construi variante noi pe regulile selectate.'}
            </p>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-6 text-center space-y-3 shadow-xs">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              {effectiveSortSource === 'target'
                ? 'Nicio variantă câștigătoare în lot pentru extragerea țintă'
                : 'Nicio variantă câștigătoare în lot pentru numerele live selectate'}
            </p>
            <button
              type="button"
              onClick={() => handleSelectSort(effectiveSortSource, 'best')}
              className="min-h-[38px] px-4 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              Arată cele mai apropiate variante
            </button>
          </div>
        ) : (
          <div className="space-y-4">

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
              {visibleItems.map((item) => {
                const idx = item.originalIdx;
                const combo = item.combo;
                const isLocked = Boolean(lockedIndices[idx]);
                const isCardCopied = copiedCardIdx === idx;
                const histOverlap = perCardOverlaps[idx] ?? 0;
                const liveEval = item.liveEval;
                const targetEval =
                  revealTarget && nextTargetDraw ? targetEvals[idx] : null;
                const liveShortDate = matchedLiveDraw
                  ? matchedLiveDraw.date.slice(0, 5)
                  : null;
                const showTargetAlongsideLive =
                  Boolean(liveEval && targetEval) &&
                  !(
                    liveShortDate &&
                    nextTargetDraw &&
                    liveShortDate === nextTargetDraw.date.slice(0, 5)
                  );
                return (
                  <div key={`${combo.date}-${idx}`} className="space-y-1.5">
                    <DrawCard
                      draw={combo}
                      highlightedNumbers={
                        nextTargetDraw
                          ? revealTarget
                            ? nextTargetDraw.mainNumbers
                            : undefined
                          : hasLiveSelection
                            ? liveMain
                            : undefined
                      }
                      highlightedEuroNumbers={
                        nextTargetDraw
                          ? revealTarget
                            ? nextTargetDraw.euroNumbers
                            : undefined
                          : hasLiveSelection
                            ? liveEuro
                            : undefined
                      }
                      highlightedL1Sums={config.headerFilters.l1Sums}
                      highlightedL2Sums={config.headerFilters.l2Sums}
                      highlightedL3Sums={config.headerFilters.l3Sums}
                      highlightedL1Uniques={config.headerFilters.l1Uniques}
                      highlightedL2Uniques={config.headerFilters.l2Uniques}
                      highlightedL3Uniques={config.headerFilters.l3Uniques}
                      highlightedBDigitSums={config.headerFilters.bDigitSums}
                      highlightedAdvancedRules={config.advancedRules}
                    />
                    <div className="px-1.5 flex flex-wrap items-center justify-between gap-1 text-[12.5px] sm:text-[13px]">
                      <button
                        type="button"
                        onClick={() => onToggleLock(idx)}
                        className={`min-h-[32px] px-2 rounded-lg inline-flex items-center gap-1 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isLocked
                            ? 'border border-indigo-500/35 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {isLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Păstrată</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Păstrează</span>
                          </>
                        )}
                      </button>

                      {liveEval || targetEval ? (
                        <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
                          {targetEval && (
                            <span
                              title={`Potrivire față de extragerea următoare (${nextTargetDraw?.date})`}
                              className={`font-mono-num tabular-nums text-xs font-bold whitespace-nowrap ${
                                targetEval.mainMatches === 5
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : targetEval.tier !== null
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              Țintă: {targetEval.pattern}
                              {targetEval.tier !== null ? ` (Cat. ${targetEval.tier})` : ''}
                            </span>
                          )}
                          {liveEval && (!targetEval || showTargetAlongsideLive) && (
                            <span
                              title={
                                matchedLiveDraw
                                  ? `Potrivire față de extragerea ${matchedLiveDraw.date}`
                                  : 'Potrivire față de numerele alese în direct'
                              }
                              className={`font-mono-num tabular-nums text-xs font-bold whitespace-nowrap ${
                                liveEval.mainMatches === 5
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : liveEval.tier !== null
                                    ? 'text-sky-600 dark:text-sky-400'
                                    : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              Live{liveShortDate ? ` ${liveShortDate}` : ''}: {liveEval.pattern}
                              {liveEvalResult?.isCompleteDraw && liveEval.tier !== null
                                ? ` (Cat. ${liveEval.tier})`
                                : ''}
                            </span>
                          )}
                        </div>
                      ) : (
                        allDraws.length > 0 && (
                          <span
                            title="Cea mai mare suprapunere pe numerele principale față de o singură extragere din istoric"
                            className={`font-mono-num text-xs font-semibold whitespace-nowrap ${
                              histOverlap >= 4
                                ? 'text-rose-600 dark:text-rose-400'
                                : histOverlap === 3
                                  ? 'text-sky-600 dark:text-sky-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            Max istoric: {histOverlap}/5
                          </span>
                        )
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyOne(idx, combo)}
                          aria-label="Copiază varianta"
                          title="Copiază această variantă"
                          className={`min-h-[32px] px-2 rounded-lg border inline-flex items-center gap-1 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isCardCopied
                              ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-slate-200/80 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isCardCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="hidden min-[440px]:inline text-xs">
                            {isCardCopied ? 'Copiat' : 'Copiază'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => onRegenerateOne(idx)}
                          className="min-h-[32px] px-2 rounded-lg inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Regenerează</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Full-screen/Centered Modal for Generator Filters (matches Extrageri Filtre modal) */}
      <MobileFilterSheet
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        title="Filtre & Reguli Generator"
        subtitle={
          allDraws.length > 0
            ? `Tipar istoric: ${historicalMatches}/${allDraws.length} (${historicalPercent}%)`
            : undefined
        }
        subtitleClassName={
          isImpossible || historicalMatches === 0
            ? 'font-mono-num tabular-nums font-bold text-rose-600 dark:text-rose-400'
            : 'font-mono-num tabular-nums font-bold text-emerald-600 dark:text-emerald-400'
        }
        activeCount={totalActiveFilterCount}
        canReset={canResetRules}
        resetLabel="Reset"
        resetIcon={<RotateCcw className="w-4 h-4 shrink-0" />}
        onReset={handleResetAllRules}
        primaryActionIcon={
          !isHuntingTarget ? (
            isTargetGenerateMode ? (
              <Target className="w-4 h-4 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0" />
            )
          ) : undefined
        }
        primaryActionClassName={
          isHuntingTarget
            ? 'bg-rose-600 hover:bg-rose-700'
            : isTargetGenerateMode
              ? 'bg-amber-600 hover:bg-amber-700'
              : isLiveGenerateMode
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-blue-600 hover:bg-blue-700'
        }
        primaryActionLabel={
          isHuntingTarget
            ? 'Închide'
            : isTargetGenerateMode
              ? 'Generează & Vezi variante'
              : config.generateMode === 'all'
                ? 'Generează toate'
                : 'Generează & Vezi variante'
        }
        onPrimaryAction={() => {
          setIsMobileFiltersOpen(false);
          if (!isHuntingTarget) {
            handlePrimaryGenerate();
          }
        }}
      >
        <div className="space-y-3">
          {generatorFilterBody}

          {(onOpenBacktest || onCalibrateFromBacktest) && (
            <div className="pt-2 border-t border-slate-200/80 dark:border-[#22304a] space-y-1.5">
              <div className={`grid gap-2 ${onOpenBacktest && onCalibrateFromBacktest ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {onOpenBacktest && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileFiltersOpen(false);
                      onOpenBacktest();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-sky-500/40 bg-sky-50/75 hover:bg-sky-100/85 dark:border-sky-500/45 dark:bg-sky-950/40 dark:hover:bg-sky-950/65 text-sky-800 dark:text-sky-300 text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FlaskConical className="w-4 h-4 shrink-0" />
                    <span className="truncate">Backtest</span>
                  </button>
                )}
                {onCalibrateFromBacktest && (
                  <button
                    type="button"
                    disabled={allDraws.length === 0 || isCalibratingBacktest}
                    onClick={() => {
                      setIsMobileFiltersOpen(false);
                      onCalibrateFromBacktest();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-emerald-500/45 bg-emerald-50/75 hover:bg-emerald-100/85 dark:border-emerald-500/45 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/65 text-emerald-800 dark:text-emerald-300 text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isCalibratingBacktest ? 'Calibrare...' : 'Calibrează din Backtest'}
                    </span>
                  </button>
                )}
              </div>
              {onCalibrateFromBacktest && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  Optimizează acoperirea istorică (reper aleator ~{EUROJACKPOT_RANDOM_BASELINE_PCT}% Cat. 1–12).
                </p>
              )}
            </div>
          )}
        </div>
      </MobileFilterSheet>

      {/* Full-screen/Centered Modal for Live Draw Checker (matches Extrageri Filtre modal) */}
      {showLiveControls && (
        <MobileFilterSheet
          isOpen={isLiveCheckOpen}
          onClose={() => onChangeLiveCheckOpen(false)}
          mobileOnly={false}
          maxWidthClass="sm:max-w-2xl"
          zIndexClass="z-50"
          icon={
            <Radio
              className={`w-4 h-4 shrink-0 ${
                hasLiveSelection
                  ? 'text-emerald-500 animate-pulse'
                  : 'text-blue-600 dark:text-sky-400'
              }`}
            />
          }
          title="Verificare extragere în direct"
          subtitle={
            hasLiveSelection
              ? `${liveMain.length}/5 nr. · ${liveEuro.length}/2 E${
                  liveEvalResult && generatedCombos.length > 0
                    ? ` · Max: ${liveEvalResult.bestPattern}${
                        liveEvalResult.isCompleteDraw && liveEvalResult.bestTier !== null
                          ? ` (Cat. ${liveEvalResult.bestTier})`
                          : ''
                      }`
                    : ''
                }`
              : 'Selectează 5 numere + 2 Euro'
          }
          subtitleClassName={
            hasLiveSelection
              ? 'font-mono-num tabular-nums font-bold text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }
          bodyRef={liveModalBodyRef}
          stickySubHeader={
            <div
              className="flex flex-nowrap items-center justify-between sm:justify-center gap-1 min-[390px]:gap-1.5 sm:gap-2.5"
              aria-label="Numere live selectate — apasă pentru a sări la matrice"
            >
              {Array.from({ length: 5 }, (_, idx) => {
                const n = liveMain[idx];
                if (n !== undefined) {
                  const { category } = analyzeNumber(n);
                  return (
                    <button
                      key={`live-slot-m-${idx}`}
                      type="button"
                      onClick={() => scrollToLiveSection('main')}
                      aria-label={`Numărul ${idx + 1}: ${n}. Mergi la matricea 1–50`}
                      title={`Numărul ${n} (${category}) · Mergi la matricea 1–50`}
                      className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full font-mono-num tabular-nums text-[13px] sm:text-sm font-bold inline-flex items-center justify-center ring-2 ring-blue-500/55 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer ${PARITY_META[category].bgClass}`}
                    >
                      {n}
                    </button>
                  );
                }
                return (
                  <button
                    key={`live-slot-m-${idx}`}
                    type="button"
                    onClick={() => scrollToLiveSection('main')}
                    aria-label={`Poziția ${idx + 1} liberă. Mergi la matricea 1–50`}
                    title="Mergi la matricea 1–50"
                    className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full border border-dashed border-slate-300 dark:border-[#334666] text-slate-500 dark:text-slate-400 hover:border-sky-500 hover:text-sky-600 dark:hover:border-sky-400 dark:hover:text-sky-300 font-mono-num text-xs font-semibold inline-flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
                  >
                    {idx + 1}
                  </button>
                );
              })}
              <span
                aria-hidden="true"
                className="px-0.5 text-xs sm:text-sm font-bold text-slate-400 dark:text-slate-500 select-none shrink-0"
              >
                +
              </span>
              {Array.from({ length: 2 }, (_, idx) => {
                const e = liveEuro[idx];
                if (e !== undefined) {
                  const { category } = analyzeNumber(e);
                  return (
                    <button
                      key={`live-slot-e-${idx}`}
                      type="button"
                      onClick={() => scrollToLiveSection('euro')}
                      aria-label={`Euro ${idx + 1}: ${e}. Mergi la matricea Euro 1–12`}
                      title={`Euro ${e} (${category}) · Mergi la matricea Euro 1–12`}
                      className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full font-mono-num tabular-nums text-[13px] sm:text-sm font-bold inline-flex items-center justify-center ring-2 ring-amber-500/70 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${PARITY_META[category].bgClass}`}
                    >
                      {e}
                    </button>
                  );
                }
                return (
                  <button
                    key={`live-slot-e-${idx}`}
                    type="button"
                    onClick={() => scrollToLiveSection('euro')}
                    aria-label={`Euro ${idx + 1} liber. Mergi la matricea Euro 1–12`}
                    title="Mergi la matricea Euro 1–12"
                    className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full border border-dashed border-amber-400/60 text-amber-600/80 dark:text-amber-400/80 hover:border-amber-500 hover:text-amber-600 dark:hover:border-amber-400 dark:hover:text-amber-300 font-mono-num text-xs font-semibold inline-flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
                  >
                    E{idx + 1}
                  </button>
                );
              })}
            </div>
          }
          canReset={hasLiveSelection}
          resetLabel="Reset"
          resetIcon={<RotateCcw className="w-4 h-4 shrink-0" />}
          onReset={handleClearLive}
          primaryActionLabel={
            hasLiveSelection && generatedCombos.length > 0
              ? `Aplică (${displayItems.length})`
              : 'Închide'
          }
          onPrimaryAction={() => onChangeLiveCheckOpen(false)}
        >
          <div className="space-y-3.5">
            {!hasLiveSelection && (
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                Apasă pe 1–5 sau E1–E2 pentru a sări rapid la matrice. Selecția nu modifică arhiva.
              </p>
            )}

            {/* Quick paste input + Historical draw dropdown */}
            <div className="space-y-2">
              <input
                type="text"
                value={livePasteText}
                onChange={(e) => handleLivePasteChange(e.target.value)}
                aria-label="Introdu rapid numere live (ex. 1 21 22 27 43 + 1 2)"
                placeholder="Rapid: 1 21 22 27 43 + 1 2"
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-[13px] font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              {renderLiveDrawPicker(false)}
            </div>

            {/* Matrice-identical 50-Number Grid (selection-only for Live Check) */}
            <div
              ref={liveMainSectionRef}
              className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Matrice 50 Numere (1–50) · Selecție directă
                </span>
                <span className="font-mono-num tabular-nums whitespace-nowrap shrink-0">
                  Selectate: {liveMain.length}/5
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
                {Array.from({ length: 50 }, (_, idx) => idx + 1).map((n) => {
                  const { category } = analyzeNumber(n);
                  const count = liveMatrixStats.freq[n];
                  const gap = liveMatrixStats.lastSeen[n];
                  const isSelected = liveMain.includes(n);
                  const isDisabled = !isSelected && liveMain.length >= 5;
                  const isLatest = gap === 0;
                  const gapText =
                    gap === Infinity ? '—' : gap === 0 ? 'Acum' : `−${gap}`;

                  return (
                    <button
                      key={`live-m-${n}`}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={isDisabled}
                      onClick={() => handleToggleLiveMain(n)}
                      title={`Numărul ${n} (${category}) · ${count} apariții · ${
                        gap === 0
                          ? 'apărut în ultima extragere'
                          : gap === Infinity
                            ? 'neextras'
                            : `absent de ${gap} extrageri`
                      }`}
                      className={`relative rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-40 disabled:pointer-events-none ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/40'
                          : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                      }`}
                    >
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
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Matrice-identical 12-Euro Grid (selection-only for Live Check) */}
            <div
              ref={liveEuroSectionRef}
              className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#22304a]"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Matrice Euro (1–12) · Selecție directă
                </span>
                <span className="font-mono-num tabular-nums whitespace-nowrap shrink-0">
                  Selectate: {liveEuro.length}/2
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2">
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((e) => {
                  const { category } = analyzeNumber(e);
                  const count = liveMatrixStats.euroFreq[e];
                  const gap = liveMatrixStats.euroLastSeen[e];
                  const isSelected = liveEuro.includes(e);
                  const isDisabled = !isSelected && liveEuro.length >= 2;
                  const gapText =
                    gap === Infinity ? '—' : gap === 0 ? 'Acum' : `−${gap}`;

                  return (
                    <button
                      key={`live-e-${e}`}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={isDisabled}
                      onClick={() => handleToggleLiveEuro(e)}
                      title={`Euro ${e} (${category}) · ${count} apariții · ${
                        gap === 0
                          ? 'apărut în ultima extragere'
                          : gap === Infinity
                            ? 'neextras'
                            : `absent de ${gap} extrageri`
                      }`}
                      className={`relative rounded-xl border p-2 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-40 disabled:pointer-events-none ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/40'
                          : 'bg-slate-50 dark:bg-[#1b273d] border-slate-200 dark:border-[#26354f] hover:-translate-y-0.5'
                      }`}
                    >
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
                          gap === 0
                            ? 'font-bold text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {gapText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </MobileFilterSheet>
      )}

      <DrawLabelInfoModal
        payload={infoModalPayload}
        onClose={() => setInfoModalPayload(null)}
      />
    </div>
  );
};
