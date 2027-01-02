import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronDown,
  Compass,
  Fingerprint,
  FlaskConical,
  Layers,
  Pin,
  RefreshCw,
  Repeat2,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BacktestResult,
  Draw,
  Generator2Config,
  SimulationJournalEntry,
  TabId,
} from '../types/eurojackpot';
import {
  analyzeBatchContext,
  analyzeScopedHistory,
  answerAdvisorPrompt,
  buildAdvisorStrategies,
  buildL1Fingerprints,
  buildShortFixCodes,
  buildTabContextualInsight,
  buildTightenToLimitSuggestions,
  compareTopStrategies,
  compareUserFixWithGenerated,
  computeSumUniqueRecommendations,
  diagnoseGeneratorConfig,
  EUROJACKPOT_RANDOM_BASELINE_PCT,
  EUROJACKPOT_TOTAL_COMBINATIONS,
  evaluateL1Fingerprint,
  evaluateQuickBacktestSummary,
  type EuroL1Tuple2,
  type FixRiskLevel,
  type L1Tuple5,
  type StrategyComparisonRow,
  type TightenAnalysisResult,
} from '../utils/localAdvisor';
import {
  buildRepeatAnchorProfiles,
  computeRepeatStats,
} from '../utils/repeatStats';
import {
  loadFingerprintState,
  saveFingerprintState,
  type FingerprintKey,
  type FingerprintSourceRole,
} from '../utils/fingerprintStats';
import { AdvisorGuidedFlow } from './AdvisorGuidedFlow';
import { FingerprintPanel } from './FingerprintPanel';

interface LocalAdvisorModalProps {
  isOpen: boolean;
  activeTab: TabId;
  scopedDraws: Draw[];
  currentConfig: Generator2Config;
  isImpossible: boolean;
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  generatedCombos?: Draw[];
  liveMain?: number[];
  liveEuro?: number[];
  revealTarget?: boolean;
  filteredDrawsCount?: number;
  gen2StatusMessage?: string;
  simulationJournal?: SimulationJournalEntry[];
  onClose: () => void;
  onApplyConfig: (nextCfg: Generator2Config) => void;
  allDraws?: Draw[];
  cutoffIndex?: number;
  onSelectCutoffDate?: (nextDate: string) => void;
  onNavigateTab?: (tab: TabId) => void;
  onOpenGeneratorFilters?: () => void;
  onOpenGeneratorNumbers?: () => void;
  onUpdateConfigKeepOpen?: (nextCfg: Generator2Config) => void;
  onSaveSimulationStep?: (entry: SimulationJournalEntry) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedConfig?: Generator2Config;
  actionLabel?: string;
  statsLine?: string;
}

const TAB_LABELS: Record<TabId, string> = {
  extrageri: 'Extrageri',
  reconstructie: 'Reconstrucție',
  generator: 'Generator',
  comparatie: 'Compară',
  matrice: 'Matrice',
  backtest: 'Backtest',
  despre: 'Despre',
  json: 'Arhivă',
};

interface QuickPromptGroup {
  id: 'analysis' | 'filters' | 'simulation';
  title: string;
  badgeClass: string;
  prompts: Array<{ label: string; prompt: string }>;
}

const QUICK_PROMPT_GROUPS: QuickPromptGroup[] = [
  {
    id: 'analysis',
    title: 'Analiză & Strategii',
    badgeClass:
      'border-sky-500/35 bg-sky-50/70 dark:bg-sky-950/35 hover:bg-sky-100/80 dark:hover:bg-sky-950/60 text-sky-800 dark:text-sky-200',
    prompts: [
      {
        label: 'Ghid în 4 pași',
        prompt: 'Cum folosesc aplicația pas cu pas pentru a juca mai eficient?',
      },
      {
        label: 'Verifică regulile',
        prompt: 'Analizează configurația mea curentă din Generator',
      },
      {
        label: 'Strategie echilibrată',
        prompt: 'Propune o strategie echilibrată din Matrice pentru Generator',
      },
      {
        label: 'Compară Top 3',
        prompt: 'Compară Top 3 strategii pe ultimele 50 de extrageri',
      },
      {
        label: 'Analiză lot',
        prompt: 'Analizează lotul meu generat și scorul față de Live/Țintă',
      },
      {
        label: 'Cum cresc șansele?',
        prompt: 'Cum pot avea șanse mai mari cu Generatorul?',
      },
    ],
  },
  {
    id: 'filters',
    title: 'Filtre & Riglă L1–L4',
    badgeClass:
      'border-violet-500/35 bg-violet-50/70 dark:bg-violet-950/35 hover:bg-violet-100/80 dark:hover:bg-violet-950/60 text-violet-800 dark:text-violet-200',
    prompts: [
      {
        label: 'Lipite (L2 = 1)',
        prompt: 'Ce înseamnă lipite [N] și câte extrageri au 0, 1 sau 2+ bile lipite?',
      },
      {
        label: 'Rigla L2 & Centrate',
        prompt: 'Explică panoul [L2] Riglă 1–50 · B1–B5 și recomandă filtrul Centrate ±5',
      },
      {
        label: 'Regula L3 (1–9)',
        prompt: 'Explică pe scurt regula L3 și de ce diferă de L1',
      },
      {
        label: 'Σ/U L1–L3',
        prompt: 'Recomandă intervalele Σ și U optime pentru L1–L3',
      },
      {
        label: 'Sub 2.000 var.',
        prompt: 'Strânge regulile automat spre ≤ 2.000 variante pentru Toate',
      },
      {
        label: 'Amprentă L1 (5+2)',
        prompt: 'Arată o Amprentă L1 cu toate 5 pozițiile și E1/E2 fixe din istoric',
      },
      {
        label: 'Cod Fix scurt',
        prompt: 'Generează un cod Fix scurt și realist din istoric',
      },
      {
        label: 'Coș hibrid B5 ≥ 40',
        prompt: 'Generează un cod Fix hibrid cu Bila 5 >= 40 din istoric',
      },
      {
        label: 'Relaxează coșul 0%',
        prompt: 'Relaxează coșul meu activ din 0% păstrând ancorele principale',
      },
      {
        label: 'VA 1–9',
        prompt: 'Ce este Valoarea absolută (VA 1–9) și cum o folosesc pe card și în Matrice?',
      },
      {
        label: 'Marcate & Acum',
        prompt: 'Ce înseamnă conturul alb vs. galben, Selectează Acum și Ascunde Filtre pe mobil?',
      },
    ],
  },
  {
    id: 'simulation',
    title: 'Simulare & Backtest',
    badgeClass:
      'border-amber-500/40 bg-amber-50/75 dark:bg-amber-950/35 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 text-amber-900 dark:text-amber-200',
    prompts: [
      {
        label: 'Simulare pas-cu-pas',
        prompt: 'Explică simularea pas-cu-pas spre Prezent cu −10/+10 și Salvează pasul',
      },
      {
        label: 'Jurnalul meu',
        prompt: 'Rezumatul din Jurnalul meu de simulare pas-cu-pas',
      },
      {
        label: 'Backtest vs. ~2.85%',
        prompt: 'Cum interpretez Backtest-ul comparat cu ~2.85% aleator?',
      },
      {
        label: 'Simulare Cutoff',
        prompt: 'Cum verific eficiența în trecut cu Istoric până la?',
      },
      {
        label: 'Repetări & ancore',
        prompt: 'Ce filtre se repetă cel mai des în comparația extragerilor și propune ancore stabile?',
      },
      {
        label: 'Excludere 25/50',
        prompt: 'Cum funcționează Amprente istorice și Excludere 25 din 50 (calde / reci / întârziate)?',
      },
    ],
  },
];

const ALL_QUICK_PROMPTS = QUICK_PROMPT_GROUPS.flatMap((g) => g.prompts);

export const LocalAdvisorModal: React.FC<LocalAdvisorModalProps> = ({
  isOpen,
  activeTab,
  scopedDraws,
  currentConfig,
  isImpossible,
  cutoffDraw,
  nextTargetDraw,
  generatedCombos = [],
  liveMain = [],
  liveEuro = [],
  revealTarget = false,
  filteredDrawsCount,
  gen2StatusMessage = '',
  simulationJournal = [],
  onClose,
  onApplyConfig,
  allDraws,
  cutoffIndex = 0,
  onSelectCutoffDate,
  onNavigateTab,
  onOpenGeneratorFilters,
  onOpenGeneratorNumbers,
  onUpdateConfigKeepOpen,
  onSaveSimulationStep,
}) => {
  const [subTab, setSubTab] = useState<
    'guide' | 'strategies' | 'fixcodes' | 'fingerprints' | 'chat'
  >('guide');
  const [fpSourceRole, setFpSourceRole] = useState<FingerprintSourceRole>(
    () => loadFingerprintState().source
  );
  const [fpSelectedKeys, setFpSelectedKeys] = useState<FingerprintKey[]>(
    () => loadFingerprintState().keys
  );
  const [promptInput, setPromptInput] = useState('');
  const [showQuickCommands, setShowQuickCommands] = useState(true);
  const [fixBatchIndex, setFixBatchIndex] = useState(0);
  const [anchorB1Input, setAnchorB1Input] = useState('');
  const [anchorB5Input, setAnchorB5Input] = useState('');
  const [anchorEDInput, setAnchorEDInput] = useState('');
  const [minB5Input, setMinB5Input] = useState('');
  const [quickBacktests, setQuickBacktests] = useState<
    Record<string, { bt: BacktestResult; winRate: string }>
  >({});
  const [runningBtId, setRunningBtId] = useState<string | null>(null);
  const [tightenLimit, setTightenLimit] = useState<1000 | 2000>(
    (currentConfig.maxAllVariants ?? 2000) <= 1000 ? 1000 : 2000
  );
  const [tightenResult, setTightenResult] = useState<TightenAnalysisResult | null>(null);
  const [isComputingTighten, setIsComputingTighten] = useState(false);
  const [compareWindow, setCompareWindow] = useState<50 | 100>(50);
  const [comparisonRows, setComparisonRows] = useState<StrategyComparisonRow[] | null>(null);
  const [isComparingTop3, setIsComparingTop3] = useState(false);
  const [ampBatchIndex, setAmpBatchIndex] = useState(0);
  const [customL1, setCustomL1] = useState<L1Tuple5>([3, 1, 2, 4, 5]);
  const [customEL1, setCustomEL1] = useState<EuroL1Tuple2>([5, 1]);
  const [showRareRepeats, setShowRareRepeats] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const parseOptInt = (raw: string, min: number, max: number): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };

  const parsedAnchorB1 = parseOptInt(anchorB1Input, 1, 46);
  const parsedAnchorB5 = parseOptInt(anchorB5Input, 5, 50);
  const parsedAnchorED = parseOptInt(anchorEDInput, 1, 11);
  const parsedMinB5 = parseOptInt(minB5Input, 20, 49);

  useEffect(() => {
    if (!isOpen) return;
    const saved = loadFingerprintState();
    setFpSourceRole(saved.source);
    setFpSelectedKeys(saved.keys);
  }, [isOpen]);

  const handleFpSourceChange = (nextRole: FingerprintSourceRole) => {
    setFpSourceRole(nextRole);
    const current = loadFingerprintState();
    saveFingerprintState({ open: current.open, source: nextRole, keys: fpSelectedKeys });
  };

  const handleFpKeysChange = (nextKeys: FingerprintKey[]) => {
    setFpSelectedKeys(nextKeys);
    const current = loadFingerprintState();
    saveFingerprintState({ open: current.open, source: fpSourceRole, keys: nextKeys });
  };

  const fpAllDraws = allDraws ?? scopedDraws;
  const { fpAnteriorDraw, fpIstoricDraw, fpViitorDraw } = useMemo(() => {
    if (fpAllDraws.length === 0) {
      return {
        fpAnteriorDraw: null as Draw | null,
        fpIstoricDraw: null as Draw | null,
        fpViitorDraw: null as Draw | null,
      };
    }
    if (nextTargetDraw && cutoffDraw) {
      const cutoffIdx = fpAllDraws.findIndex((d) => d.date === cutoffDraw.date);
      return {
        fpAnteriorDraw:
          cutoffIdx >= 0 && cutoffIdx + 1 < fpAllDraws.length ? fpAllDraws[cutoffIdx + 1] : null,
        fpIstoricDraw: cutoffDraw,
        fpViitorDraw: nextTargetDraw,
      };
    }
    const baseDraw = cutoffDraw ?? fpAllDraws[0];
    const baseIdx = fpAllDraws.findIndex((d) => d.date === baseDraw.date);
    return {
      fpAnteriorDraw:
        baseIdx >= 0 && baseIdx + 2 < fpAllDraws.length ? fpAllDraws[baseIdx + 2] : null,
      fpIstoricDraw:
        baseIdx >= 0 && baseIdx + 1 < fpAllDraws.length ? fpAllDraws[baseIdx + 1] : null,
      fpViitorDraw: baseDraw,
    };
  }, [fpAllDraws, cutoffDraw, nextTargetDraw]);

  const fpAnteriorIndex = useMemo(
    () => (fpAnteriorDraw ? fpAllDraws.findIndex((d) => d.date === fpAnteriorDraw.date) : -1),
    [fpAllDraws, fpAnteriorDraw]
  );
  const fpIstoricIndex = useMemo(
    () => (fpIstoricDraw ? fpAllDraws.findIndex((d) => d.date === fpIstoricDraw.date) : -1),
    [fpAllDraws, fpIstoricDraw]
  );
  const fpViitorIndex = useMemo(
    () => (fpViitorDraw ? fpAllDraws.findIndex((d) => d.date === fpViitorDraw.date) : -1),
    [fpAllDraws, fpViitorDraw]
  );

  const historySummary = useMemo(
    () => analyzeScopedHistory(scopedDraws),
    [scopedDraws]
  );

  const diagnosis = useMemo(
    () => diagnoseGeneratorConfig(currentConfig, scopedDraws, isImpossible),
    [currentConfig, scopedDraws, isImpossible]
  );

  const strategies = useMemo(
    () => buildAdvisorStrategies(scopedDraws, currentConfig.count),
    [scopedDraws, currentConfig.count]
  );

  const repeatPairInfo = useMemo(() => {
    if (cutoffDraw && nextTargetDraw && revealTarget) {
      return {
        istoric: cutoffDraw,
        viitor: nextTargetDraw,
        badgeLabel: 'Acum',
      };
    }
    if (scopedDraws.length >= 2) {
      return {
        istoric: scopedDraws[1],
        viitor: scopedDraws[0],
        badgeLabel: 'Ultima pereche',
      };
    }
    return {
      istoric: null,
      viitor: null,
      badgeLabel: '',
    };
  }, [cutoffDraw, nextTargetDraw, revealTarget, scopedDraws]);

  const repeatStats = useMemo(
    () =>
      isOpen
        ? computeRepeatStats(scopedDraws, {
            istoric: repeatPairInfo.istoric,
            viitor: repeatPairInfo.viitor,
          })
        : null,
    [isOpen, scopedDraws, repeatPairInfo.istoric, repeatPairInfo.viitor]
  );

  const repeatProfiles = useMemo(
    () => (isOpen ? buildRepeatAnchorProfiles(scopedDraws, currentConfig) : []),
    [isOpen, scopedDraws, currentConfig]
  );

  const fixCodes = useMemo(
    () =>
      buildShortFixCodes(scopedDraws, currentConfig.count, {
        batchIndex: fixBatchIndex,
        anchorMainB1: parsedAnchorB1,
        anchorMainB5: parsedAnchorB5,
        anchorEuroDiff: parsedAnchorED,
        minB5: parsedMinB5,
      }),
    [
      scopedDraws,
      currentConfig.count,
      fixBatchIndex,
      parsedAnchorB1,
      parsedAnchorB5,
      parsedAnchorED,
      parsedMinB5,
    ]
  );

  const userFixComparison = useMemo(
    () => compareUserFixWithGenerated(currentConfig, scopedDraws),
    [currentConfig, scopedDraws]
  );

  const sumUniqueRec = useMemo(
    () => computeSumUniqueRecommendations(scopedDraws, currentConfig),
    [scopedDraws, currentConfig]
  );

  const l1Fingerprints = useMemo(
    () => buildL1Fingerprints(scopedDraws, currentConfig, ampBatchIndex),
    [scopedDraws, currentConfig, ampBatchIndex]
  );

  const customFingerprintEval = useMemo(
    () =>
      evaluateL1Fingerprint(customL1, customEL1, scopedDraws, currentConfig, {
        id: 'amp-custom',
        title: 'Amprenta ta L1 (5+2)',
      }),
    [customL1, customEL1, scopedDraws, currentConfig]
  );

  const batchDiagnosis = useMemo(
    () =>
      analyzeBatchContext({
        generatedCombos,
        currentConfig,
        liveMain,
        liveEuro,
        revealTarget,
        nextTargetDraw,
        statusMessage: gen2StatusMessage,
      }),
    [
      generatedCombos,
      currentConfig,
      liveMain,
      liveEuro,
      revealTarget,
      nextTargetDraw,
      gen2StatusMessage,
    ]
  );

  const tabInsight = useMemo(
    () =>
      buildTabContextualInsight(activeTab, scopedDraws, {
        currentConfig,
        generatedCombos,
        filteredDrawsCount,
        cutoffDraw,
        nextTargetDraw,
        revealTarget,
      }),
    [
      activeTab,
      scopedDraws,
      currentConfig,
      generatedCombos,
      filteredDrawsCount,
      cutoffDraw,
      nextTargetDraw,
      revealTarget,
    ]
  );

  const initialAssistantMessage = useMemo<ChatMessage>(() => {
    const scopeText = cutoffDraw
      ? `până la ${cutoffDraw.date} (${scopedDraws.length} extrageri)`
      : `complet (${scopedDraws.length} extrageri)`;
    return {
      id: 'welcome',
      role: 'assistant',
      text: `Salut! Lucrez 100% local și offline pe istoricul ${scopeText}. Poți să mă întrebi despre reguli (L1–L4, Fix ON/OFF, Cutoff, Backtest) sau să îmi ceri acțiuni rapide: „Σ/U L1–L3”, „strânge sub 2.000”, „compară Top 3” sau „analizează lotul”.`,
      statsLine:
        scopedDraws.length > 0
          ? `Fierbinți: ${historySummary.top10Hot.slice(0, 5).join(', ')} · Absente: ${historySummary.top10Due.slice(0, 5).join(', ')}`
          : undefined,
    };
  }, [cutoffDraw, scopedDraws.length, historySummary.top10Hot, historySummary.top10Due]);

  const [messages, setMessages] = useState<ChatMessage[]>([initialAssistantMessage]);

  useEffect(() => {
    setQuickBacktests({});
    setComparisonRows(null);
  }, [
    scopedDraws,
    currentConfig.count,
    fixBatchIndex,
    parsedAnchorB1,
    parsedAnchorB5,
    parsedAnchorED,
    parsedMinB5,
  ]);

  useEffect(() => {
    setTightenResult(null);
  }, [scopedDraws, currentConfig, tightenLimit]);

  useEffect(() => {
    if (!isOpen) return;
    if (!batchDiagnosis?.isTruncated || tightenResult || isComputingTighten) return;
    const t = window.setTimeout(() => {
      setIsComputingTighten(true);
      const res = buildTightenToLimitSuggestions(currentConfig, scopedDraws, tightenLimit);
      setTightenResult(res);
      setIsComputingTighten(false);
    }, 20);
    return () => window.clearTimeout(t);
  }, [
    isOpen,
    batchDiagnosis?.isTruncated,
    tightenResult,
    isComputingTighten,
    currentConfig,
    scopedDraws,
    tightenLimit,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    setMessages((prev) => (prev.length <= 1 ? [initialAssistantMessage] : prev));
  }, [isOpen, initialAssistantMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (subTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, subTab]);

  if (!isOpen) return null;

  const handleRunStrategyBacktest = (
    strategyId: string,
    cfg: Generator2Config,
    windowSize = 50
  ) => {
    if (scopedDraws.length < 2) return;
    setRunningBtId(strategyId);
    window.setTimeout(() => {
      const res = evaluateQuickBacktestSummary(cfg, scopedDraws, windowSize);
      setQuickBacktests((prev) => ({ ...prev, [strategyId]: res }));
      setRunningBtId(null);
    }, 10);
  };

  const handleComputeTighten = (limitOverride?: 1000 | 2000) => {
    const target = limitOverride ?? tightenLimit;
    if (limitOverride) setTightenLimit(limitOverride);
    if (scopedDraws.length === 0) return;
    setIsComputingTighten(true);
    window.setTimeout(() => {
      const res = buildTightenToLimitSuggestions(currentConfig, scopedDraws, target);
      setTightenResult(res);
      setIsComputingTighten(false);
    }, 10);
  };

  const handleCompareTop3 = (winOverride?: 50 | 100) => {
    const win = winOverride ?? compareWindow;
    if (winOverride) setCompareWindow(winOverride);
    if (scopedDraws.length < 2) return;
    setIsComparingTop3(true);
    window.setTimeout(() => {
      const rows = compareTopStrategies(strategies, scopedDraws, win);
      setComparisonRows(rows);
      setIsComparingTop3(false);
    }, 10);
  };

  const handleSubmitPrompt = (textToSend?: string) => {
    const raw = (textToSend ?? promptInput).trim();
    if (!raw) return;

    const reply = answerAdvisorPrompt(raw, {
      activeTab,
      scopedDraws,
      currentConfig,
      isImpossible,
      cutoffDraw,
      nextTargetDraw,
      generatedCombos,
      liveMain,
      liveEuro,
      revealTarget,
      statusMessage: gen2StatusMessage,
      simulationJournal,
    });

    const ts = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const userMsg: ChatMessage = { id: `u-${ts}`, role: 'user', text: raw };
    const botMsg: ChatMessage = {
      id: `a-${ts}`,
      role: 'assistant',
      text: reply.text,
      recommendedConfig: reply.recommendedConfig,
      actionLabel: reply.actionLabel,
      statsLine: reply.statsLine,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!textToSend) {
      setPromptInput('');
    }
    setSubTab('chat');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="local-advisor-title"
        className="w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-[#22304a] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
              <h2
                id="local-advisor-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate"
              >
                Asistent & Optimizator Local
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>{scopedDraws.length} extrageri</span>
              <span aria-hidden="true">·</span>
              <span>Cutoff: {cutoffDraw?.date ?? 'Prezent'}</span>
              <span aria-hidden="true">·</span>
              <span>Tab: {TAB_LABELS[activeTab]}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide Asistentul Local"
            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tab Switcher */}
        <div className="px-2.5 sm:px-5 py-2.5 border-b border-slate-100 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#101827] flex items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('guide')}
            className={`min-h-[36px] shrink-0 px-2.5 sm:px-3 rounded-xl text-[12px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'guide'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Ghid</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('strategies')}
            className={`min-h-[36px] shrink-0 px-2.5 sm:px-3 rounded-xl text-[12px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'strategies'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>
              Strategii<span className="hidden sm:inline"> & Diagnostic</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('fixcodes')}
            className={`min-h-[36px] shrink-0 px-2.5 sm:px-3 rounded-xl text-[12px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'fixcodes'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Pin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Coduri Fix</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('fingerprints')}
            className={`min-h-[36px] shrink-0 px-2.5 sm:px-3 rounded-xl text-[12px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'fingerprints'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Amprente</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('chat')}
            className={`min-h-[36px] shrink-0 px-2.5 sm:px-3 rounded-xl text-[12px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'chat'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>
              <span className="sm:hidden">Întreabă</span>
              <span className="hidden sm:inline">Întreabă Asistentul</span>
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-4">
          {subTab === 'guide' ? (
            <AdvisorGuidedFlow
              allDraws={allDraws ?? scopedDraws}
              scopedDraws={scopedDraws}
              cutoffIndex={cutoffIndex}
              cutoffDraw={cutoffDraw}
              nextTargetDraw={nextTargetDraw}
              currentConfig={currentConfig}
              isImpossible={isImpossible}
              generatedCombos={generatedCombos}
              historySummary={historySummary}
              diagnosis={diagnosis}
              strategies={strategies}
              sumUniqueRec={sumUniqueRec}
              userFixComparison={userFixComparison}
              simulationJournal={simulationJournal}
              onSelectCutoffDate={onSelectCutoffDate}
              onNavigateTab={
                onNavigateTab
                  ? (tab) => {
                      onNavigateTab(tab);
                      onClose();
                    }
                  : undefined
              }
              onOpenGeneratorFilters={
                onOpenGeneratorFilters
                  ? () => {
                      onClose();
                      onOpenGeneratorFilters();
                    }
                  : undefined
              }
              onOpenGeneratorNumbers={
                onOpenGeneratorNumbers
                  ? () => {
                      onClose();
                      onOpenGeneratorNumbers();
                    }
                  : undefined
              }
              onUpdateConfigKeepOpen={onUpdateConfigKeepOpen ?? onApplyConfig}
              onSaveSimulationStep={onSaveSimulationStep}
              onGenerateAndClose={(cfg) => onApplyConfig(cfg ?? currentConfig)}
            />
          ) : subTab === 'strategies' ? (
            <>
              {/* Tab Contextual Insight Banner */}
              <section className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/80 dark:bg-sky-950/25 px-3.5 py-2.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{tabInsight.title}</span>
                  </div>
                  {tabInsight.badge && (
                    <span className="text-[11px] font-mono-num font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      {tabInsight.badge}
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                  {tabInsight.summary}
                </p>
              </section>

              {/* Current Config Diagnosis */}
              <section className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#182338] p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {diagnosis.status === 'ok' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Diagnostic configurație curentă Generator
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {diagnosis.headline}
                      </p>
                    </div>
                  </div>
                </div>

                <ul className="space-y-1 text-[13px] text-slate-600 dark:text-slate-300 pl-7 list-disc">
                  {diagnosis.details.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>

                {diagnosis.suggestedConfig && diagnosis.suggestedLabel && (
                  <div className="pt-1 pl-0 sm:pl-7">
                    <button
                      type="button"
                      onClick={() => onApplyConfig(diagnosis.suggestedConfig!)}
                      className="w-full sm:w-auto min-h-[38px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors text-center leading-snug cursor-pointer"
                    >
                      <Wrench className="w-4 h-4 shrink-0" />
                      <span>{diagnosis.suggestedLabel}</span>
                    </button>
                  </div>
                )}
              </section>

              {/* Active Batch / Live / Target Diagnosis */}
              {batchDiagnosis && (
                <section
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    batchDiagnosis.isTruncated
                      ? 'border-amber-300 dark:border-amber-500/45 bg-amber-50/60 dark:bg-amber-950/20'
                      : 'border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/50 dark:bg-emerald-950/15'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Diagnostic lot activ &amp; Live / Țintă</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num">
                      <span className="text-slate-700 dark:text-slate-200">
                        <strong>{batchDiagnosis.count.toLocaleString('ro-RO')}</strong> var.
                      </span>
                      <span className="text-slate-700 dark:text-slate-200">
                        Acop: <strong>{batchDiagnosis.mainCovered}/50</strong> ·{' '}
                        <strong>{batchDiagnosis.euroCovered}/12</strong>
                      </span>
                      {batchDiagnosis.liveBest && (
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Live: {batchDiagnosis.liveBest.pattern}
                          {batchDiagnosis.liveBest.isComplete
                            ? ` (${batchDiagnosis.liveBest.winningCount} prem.)`
                            : ''}
                        </span>
                      )}
                      {batchDiagnosis.targetBest && (
                        <span className="font-semibold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                          <Target className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Țintă {batchDiagnosis.targetBest.date.slice(0, 5)}:{' '}
                            {batchDiagnosis.targetBest.pattern} (
                            {batchDiagnosis.targetBest.winningCount} prem.)
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-1 text-[12.5px] text-slate-700 dark:text-slate-300 pl-5 list-disc">
                    {batchDiagnosis.hints.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Tighten toward ≤ 1.000 / 2.000 (Toate posibile) */}
              <section className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Strânge automat spre ≤ {tightenLimit.toLocaleString('ro-RO')} variante
                      </h3>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        Pentru modul „Toate” (fără trunchiere), păstrând acoperire istorică bună.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#101827] p-0.5 text-[11.5px] font-mono-num">
                      {([1000, 2000] as const).map((lim) => (
                        <button
                          key={lim}
                          type="button"
                          onClick={() => handleComputeTighten(lim)}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            tightenLimit === lim
                              ? 'bg-amber-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1d2b45]'
                          }`}
                        >
                          {lim.toLocaleString('ro-RO')}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={isComputingTighten || scopedDraws.length === 0}
                      onClick={() => handleComputeTighten()}
                      className="min-h-[32px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isComputingTighten ? 'Calculez...' : 'Calculează'}
                      </span>
                    </button>
                  </div>
                </div>

                {tightenResult && (
                  tightenResult.currentFitsLimit ? (
                    <p className="text-[12.5px] font-medium text-emerald-700 dark:text-emerald-400">
                      Configurația curentă încape deja complet în limita de{' '}
                      {tightenResult.targetLimit.toLocaleString('ro-RO')} variante (
                      {tightenResult.currentCount.toLocaleString('ro-RO')} variante unice posibile).
                    </p>
                  ) : (
                    <div className="space-y-2 pt-0.5">
                      {tightenResult.suggestions.map((sg) => (
                        <div
                          key={sg.id}
                          className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                                {sg.title}
                              </span>
                              <span
                                className={`text-[11px] font-mono-num font-semibold ${
                                  sg.fitsTargetLimit
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {sg.fitsTargetLimit
                                  ? `✓ ${sg.estimatedCount.toLocaleString('ro-RO')} var. (complet)`
                                  : `≈ ${sg.estimatedCount.toLocaleString('ro-RO')}+ var.`}
                              </span>
                              <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                                Istoric: {sg.historicalMatches}/{scopedDraws.length} ({sg.historicalPercent}%)
                              </span>
                            </div>
                            <p className="text-[12px] text-slate-600 dark:text-slate-300">
                              {sg.addedRulesLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onApplyConfig(sg.config)}
                            className="min-h-[34px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0 whitespace-nowrap cursor-pointer"
                          >
                            Aplică
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </section>

              {/* Recommended Σ & U for L1–L3 */}
              <section className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Recomandări Σ &amp; U pe L1–L3
                    </h3>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      Intervale centrale cu ~70% acoperire istorică per linie.
                    </p>
                  </div>
                  <span className="text-xs font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    Combinat: {sumUniqueRec.combinedMatches}/{scopedDraws.length} ({sumUniqueRec.combinedPercent}%)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {sumUniqueRec.lines.map((ln) => (
                    <div
                      key={ln.line}
                      className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] px-3 py-2 text-xs font-mono-num space-y-0.5"
                    >
                      <div className="font-sans font-bold text-slate-800 dark:text-slate-100">
                        {ln.label}
                      </div>
                      <div className="text-slate-700 dark:text-slate-200">
                        Σ <strong>{ln.sumMin}–{ln.sumMax}</strong>{' '}
                        <span className="text-slate-500 dark:text-slate-400">
                          ({ln.sumCoveragePct}%)
                        </span>
                      </div>
                      <div className="text-slate-700 dark:text-slate-200">
                        U <strong>{ln.uniques.join('/')}</strong>{' '}
                        <span className="text-slate-500 dark:text-slate-400">
                          ({ln.uniqueCoveragePct}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApplyConfig(sumUniqueRec.combinedConfig)}
                    className="min-h-[34px] px-3 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Aplică Σ + U L1–L3 ({sumUniqueRec.combinedPercent}%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyConfig(sumUniqueRec.sumsOnlyConfig)}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Doar Σ L1–L3 ({sumUniqueRec.sumsOnlyPercent}%)
                  </button>
                </div>
              </section>

              {/* Top 3 Strategies Comparison */}
              <section className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Compară Top 3 strategii (față-n față)
                      </h3>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        Walk-forward fără viitor vs. repere aleatoare ~{EUROJACKPOT_RANDOM_BASELINE_PCT}% premiu/bilet.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#101827] p-0.5 text-[11.5px] font-mono-num">
                      {([50, 100] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => handleCompareTop3(w)}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            compareWindow === w
                              ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1d2b45]'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={isComparingTop3 || scopedDraws.length < 2}
                      onClick={() => handleCompareTop3()}
                      className="min-h-[32px] px-3 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isComparingTop3 ? 'Rulez...' : `Compară (${compareWindow})`}
                      </span>
                    </button>
                  </div>
                </div>

                {comparisonRows && comparisonRows.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-[#2a3b58] text-slate-500 dark:text-slate-400">
                          <th className="py-1.5 pr-2 font-semibold">#</th>
                          <th className="py-1.5 pr-2 font-semibold">Strategie</th>
                          <th className="py-1.5 pr-2 font-semibold font-mono-num">Rată (vs {EUROJACKPOT_RANDOM_BASELINE_PCT}%)</th>
                          <th className="py-1.5 pr-2 font-semibold font-mono-num hidden sm:table-cell">Ext. prinse</th>
                          <th className="py-1.5 pr-2 font-semibold font-mono-num hidden sm:table-cell">Istoric</th>
                          <th className="py-1.5 text-right font-semibold">Acțiune</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#22304a]">
                        {comparisonRows.map((row, idx) => (
                          <tr key={row.strategy.id}>
                            <td className="py-2 pr-2 font-mono-num font-bold text-slate-700 dark:text-slate-200">
                              {idx + 1}
                            </td>
                            <td className="py-2 pr-2 font-semibold text-slate-900 dark:text-slate-100">
                              {row.strategy.title}
                              <div className="sm:hidden text-[11px] font-mono-num font-normal text-slate-500 dark:text-slate-400">
                                {row.drawsWithAnyPrize}/{row.drawsTested} ext. · {row.strategy.historicalPercent}%
                              </div>
                            </td>
                            <td className="py-2 pr-2 font-mono-num whitespace-nowrap">
                              <strong className="text-slate-900 dark:text-slate-100">
                                {row.winRateText}%
                              </strong>{' '}
                              <span
                                className={
                                  row.winRateNum >= EUROJACKPOT_RANDOM_BASELINE_PCT
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                ({row.deltaVsBaselineText})
                              </span>
                            </td>
                            <td className="py-2 pr-2 font-mono-num text-slate-700 dark:text-slate-200 hidden sm:table-cell whitespace-nowrap">
                              {row.drawsWithAnyPrize}/{row.drawsTested}
                            </td>
                            <td className="py-2 pr-2 font-mono-num text-slate-700 dark:text-slate-200 hidden sm:table-cell whitespace-nowrap">
                              {row.strategy.historicalPercent}%
                            </td>
                            <td className="py-2 text-right">
                              <button
                                type="button"
                                onClick={() => onApplyConfig(row.strategy.config)}
                                className="min-h-[30px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11.5px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                Aplică
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Scoped Stats Strip */}
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#101827] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                <span>
                  Culori 3–4/4: <strong className="text-slate-900 dark:text-slate-100">{historySummary.pctCulori34}%</strong>
                </span>
                <span>
                  2–3 Pare: <strong className="text-slate-900 dark:text-slate-100">{historySummary.pctBalancedPI}%</strong>
                </span>
                <span>
                  Medie L4: <strong className="text-slate-900 dark:text-slate-100">{historySummary.avgDistinctDigits} cifre</strong>
                </span>
                <span>
                  Medie pas L2: <strong className="text-slate-900 dark:text-slate-100">{historySummary.avgL2}</strong>
                </span>
              </div>

              {/* Statistică repetări & Ancore (from Compară) */}
              {repeatStats && repeatStats.totalPairs > 0 && repeatProfiles.length > 0 && (
                <section className="rounded-xl border border-emerald-500/30 dark:border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/15 p-3.5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <Repeat2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                            Statistică repetări &amp; Ancore ({repeatStats.totalPairs.toLocaleString('ro-RO')} perechi)
                          </h3>
                          {repeatPairInfo.badgeLabel && (
                            <span className="text-[11px] font-mono-num font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                              {repeatPairInfo.badgeLabel}: {repeatStats.currentHitCount}/28
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                          Δ max față de perechi aleatorii la distanță: ±{repeatStats.maxAbsDiffPct}% — valori stabile pentru structură, nu copiere oarbă.
                          {onNavigateTab && activeTab !== 'comparatie' && (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigateTab('comparatie');
                                onClose();
                              }}
                              className="ml-1.5 font-semibold text-emerald-700 dark:text-emerald-400 underline underline-offset-2 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer whitespace-nowrap"
                            >
                              Vezi toate 28 în Compară
                            </button>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="inline-flex self-start rounded-lg border border-emerald-500/30 bg-white/80 dark:bg-[#101827] p-0.5 text-[11px] font-semibold shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowRareRepeats(false)}
                        className={`px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          !showRareRepeats
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-500/10'
                        }`}
                      >
                        Top 6 ({repeatStats.frequentCount} ≥40%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRareRepeats(true)}
                        className={`px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          showRareRepeats
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-rose-500/10'
                        }`}
                      >
                        Rare ({repeatStats.rareCount} &lt;15%)
                      </button>
                    </div>
                  </div>

                  {/* Compact repeat bars */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {(showRareRepeats
                      ? repeatStats.rareItems.slice(0, 6)
                      : repeatStats.items.slice(0, 6)
                    ).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200/80 dark:border-[#2a3b58] bg-white/85 dark:bg-[#111a2c] px-2.5 py-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2.5 text-[11.5px]">
                          <span
                            title={item.label}
                            className="font-semibold text-slate-800 dark:text-slate-100 truncate min-w-0"
                          >
                            {item.label}
                          </span>
                          <span className="font-mono-num font-bold text-slate-900 dark:text-white shrink-0">
                            {item.pct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              showRareRepeats
                                ? 'bg-rose-500'
                                : item.pct >= 50
                                  ? 'bg-emerald-500'
                                  : 'bg-sky-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(4, item.pct))}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-500 dark:text-slate-400">
                          <span>
                            {item.consecHits}/{item.totalPairs}
                            {item.currentHit ? (
                              <strong className="ml-1.5 text-emerald-700 dark:text-emerald-400">
                                · {repeatPairInfo.badgeLabel}
                              </strong>
                            ) : null}
                          </span>
                          <span>
                            Δ {item.diffPct >= 0 ? '+' : ''}
                            {item.diffPct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 3 Actionable Anchor Profiles */}
                  <div className="grid grid-cols-1 gap-2 pt-0.5">
                    {repeatProfiles.map((prof) => {
                      const btSummary = quickBacktests[prof.id];
                      const isRunning = runningBtId === prof.id;
                      return (
                        <div
                          key={prof.id}
                          className="rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] p-3 space-y-2"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="text-[13.5px] font-bold text-slate-900 dark:text-slate-100">
                                {prof.title}
                              </h4>
                              <span
                                className={`text-[10.5px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                  prof.id === 'ancore_stabile'
                                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                    : prof.id === 'ancore_stranse'
                                      ? 'bg-sky-500/15 text-sky-800 dark:text-sky-300'
                                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                }`}
                              >
                                {prof.badge}
                              </span>
                            </div>
                            <span className="text-xs font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              {prof.metricLabel}: {prof.metricValue}
                            </span>
                          </div>
                          <p className="text-[11.5px] font-mono-num text-sky-700 dark:text-sky-400">
                            {prof.tagline}
                          </p>
                          <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            {prof.explanation}
                          </p>

                          {btSummary && (
                            <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#101827] px-2.5 py-1.5 text-[11.5px] font-mono-num text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                              <span>
                                Backtest {btSummary.bt.drawsTested} ext.:{' '}
                                <strong>
                                  {btSummary.bt.winningTickets}/{btSummary.bt.totalTickets}
                                </strong>{' '}
                                ({btSummary.winRate}%)
                              </span>
                              <span>
                                Prinse:{' '}
                                <strong>
                                  {btSummary.bt.drawsWithAnyPrize}/{btSummary.bt.drawsTested}
                                </strong>
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => onApplyConfig(prof.config)}
                              className="flex-1 sm:flex-none min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>Aplică în Generator</span>
                            </button>
                            {prof.supportsStaticBacktest ? (
                              <button
                                type="button"
                                disabled={scopedDraws.length < 2 || isRunning}
                                onClick={() => handleRunStrategyBacktest(prof.id, prof.config)}
                                className="flex-1 sm:flex-none min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#182338] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 whitespace-nowrap cursor-pointer"
                              >
                                <FlaskConical className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                                <span>
                                  {isRunning ? 'Se simulează...' : 'Test Backtest (50)'}
                                </span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                                Exclusiv pt. extragerea următoare (fără backtest static)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Recommended Strategies */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Strategii calculate din istoricul curent ({currentConfig.count}{' '}
                  {currentConfig.count === 1 ? 'variantă' : 'variante'})
                </h3>

                <div className="grid grid-cols-1 gap-3">
                  {strategies.map((strat) => {
                    const btSummary = quickBacktests[strat.id];
                    const isRunning = runningBtId === strat.id;
                    return (
                      <div
                        key={strat.id}
                        className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-[14.5px] font-bold text-slate-900 dark:text-slate-100">
                            {strat.title}
                          </h4>
                          <span className="text-xs font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            Istoric: {strat.historicalMatches}/{scopedDraws.length} ·{' '}
                            {strat.historicalPercent}%
                          </span>
                        </div>

                        <p className="text-xs font-mono-num text-sky-700 dark:text-sky-400">
                          {strat.tagline}
                        </p>

                        <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {strat.explanation}
                        </p>

                        {btSummary && (
                          <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] px-3 py-2 text-xs font-mono-num text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>
                              Backtest {btSummary.bt.drawsTested} ext.:{' '}
                              <strong>
                                {btSummary.bt.winningTickets}/{btSummary.bt.totalTickets}
                              </strong>{' '}
                              bilete premiate ({btSummary.winRate}%)
                            </span>
                            <span>
                              Extrageri prinse:{' '}
                              <strong>
                                {btSummary.bt.drawsWithAnyPrize}/{btSummary.bt.drawsTested}
                              </strong>
                            </span>
                            {btSummary.bt.bestHit && (
                              <span>
                                Cel mai bun:{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">
                                  Cat. {btSummary.bt.bestHit.tier} ({btSummary.bt.bestHit.pattern})
                                </strong>
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onApplyConfig(strat.config)}
                            className="flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 shrink-0" />
                            <span>Aplică în Generator</span>
                          </button>

                          <button
                            type="button"
                            disabled={scopedDraws.length < 2 || isRunning}
                            onClick={() => handleRunStrategyBacktest(strat.id, strat.config)}
                            className="flex-1 sm:flex-none min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FlaskConical className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                            <span>
                              {isRunning ? 'Se simulează...' : 'Test Backtest (50)'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : subTab === 'fixcodes' ? (
            <section className="space-y-3">
              {/* Amprenta L1 (5 fixed positions + E1/E2 fixed) */}
              <div className="rounded-xl border border-violet-300/70 dark:border-violet-500/40 bg-violet-50/55 dark:bg-violet-950/20 p-3.5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Fingerprint className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-violet-800 dark:text-violet-300">
                        Amprenta L1 (5 poziții fixe + E1/E2 fix)
                      </h3>
                      <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        Pe <strong>{l1Fingerprints.stats.totalDraws}</strong> extrageri:{' '}
                        <strong className="font-mono-num">
                          {l1Fingerprints.stats.uniqueL1Count}
                        </strong>{' '}
                        L1 unice ({l1Fingerprints.stats.repeatedL1Count} repetate) ·{' '}
                        <strong className="font-mono-num">
                          {l1Fingerprints.stats.uniqueEuroL1Count}
                        </strong>{' '}
                        Euro L1 ·{' '}
                        <strong className="font-mono-num">
                          {l1Fingerprints.stats.uniqueFullCount}
                        </strong>{' '}
                        amprente 5+2 ({l1Fingerprints.stats.repeatedFullCount} repetate).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAmpBatchIndex((v) => v + 1)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-violet-400/50 bg-white dark:bg-[#131c2e] hover:bg-violet-100/70 dark:hover:bg-violet-950/50 text-violet-700 dark:text-violet-300 text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>Alte amprente</span>
                  </button>
                </div>

                {/* Interactive 5+2 L1 Builder */}
                <div className="rounded-lg border border-violet-200 dark:border-violet-500/30 bg-white dark:bg-[#131c2e] p-3 space-y-2.5">
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {([0, 1, 2, 3, 4] as const).map((idx) => (
                      <label key={`l1-${idx}`} className="block">
                        <span className="block text-[10.5px] font-bold text-violet-700 dark:text-violet-300 mb-1">
                          L1 · P{idx + 1}
                        </span>
                        <div className="relative">
                          <select
                            value={customL1[idx]}
                            onChange={(e) => {
                              const nextVal = Number(e.target.value);
                              setCustomL1((prev) => {
                                const copy = [...prev] as L1Tuple5;
                                copy[idx] = nextVal;
                                return copy;
                              });
                            }}
                            aria-label={`L1 Poziția ${idx + 1}`}
                            className="w-full min-h-[34px] appearance-none rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] pl-2.5 pr-6 text-xs font-mono-num font-bold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                          >
                            {Array.from({ length: 10 }, (_, d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        </div>
                      </label>
                    ))}
                    {([0, 1] as const).map((idx) => (
                      <label key={`el1-${idx}`} className="block">
                        <span className="block text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                          E{idx + 1} L1
                        </span>
                        <div className="relative">
                          <select
                            value={customEL1[idx]}
                            onChange={(e) => {
                              const nextVal = Number(e.target.value);
                              setCustomEL1((prev) => {
                                const copy = [...prev] as EuroL1Tuple2;
                                copy[idx] = nextVal;
                                return copy;
                              });
                            }}
                            aria-label={`Euro L1 Poziția ${idx + 1}`}
                            className="w-full min-h-[34px] appearance-none rounded-lg border border-emerald-300/80 dark:border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/25 pl-2.5 pr-6 text-xs font-mono-num font-bold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                          >
                            {Array.from({ length: 10 }, (_, d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-mono-num text-slate-700 dark:text-slate-200">
                    <span>
                      Principale: <strong>{customFingerprintEval.mainComboCount.toLocaleString('ro-RO')}</strong>
                    </span>
                    <span>
                      Euro: <strong>{customFingerprintEval.euroPairCount}</strong>
                    </span>
                    <span
                      className={
                        customFingerprintEval.totalVariants === 0
                          ? 'text-rose-600 dark:text-rose-400 font-bold'
                          : customFingerprintEval.fitsMax2000
                            ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                            : 'text-amber-700 dark:text-amber-400 font-bold'
                      }
                    >
                      Total: {customFingerprintEval.totalVariants.toLocaleString('ro-RO')} var.
                      {customFingerprintEval.fitsMax2000 && ' (complet în Toate)'}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      −{customFingerprintEval.reductionPctText}% din{' '}
                      {EUROJACKPOT_TOTAL_COMBINATIONS.toLocaleString('ro-RO')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-num text-slate-500 dark:text-slate-400">
                    <span>
                      Istoric: L1 <strong>{customFingerprintEval.l1HistMatches}×</strong> · E L1{' '}
                      <strong>{customFingerprintEval.euroL1HistMatches}×</strong> · Complet 5+2{' '}
                      <strong>{customFingerprintEval.fullHistMatches}×</strong>
                      {customFingerprintEval.lastSeenFullDate
                        ? ` (ultima: ${customFingerprintEval.lastSeenFullDate})`
                        : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={customFingerprintEval.totalVariants === 0}
                      onClick={() => onApplyConfig(customFingerprintEval.fullConfig)}
                      className="flex-1 sm:flex-none min-h-[36px] px-3.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      <Fingerprint className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Aplică 5+2 în Generator (Toate)
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={customFingerprintEval.mainComboCount === 0}
                      onClick={() => onApplyConfig(customFingerprintEval.mainOnlyConfig)}
                      className="flex-1 sm:flex-none min-h-[36px] px-3 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      Doar L1 (Euro liber)
                    </button>
                  </div>
                </div>

                {/* Curated Historical L1 (5+2) Fingerprints */}
                {l1Fingerprints.presets.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {l1Fingerprints.presets.map((fp) => (
                      <div
                        key={fp.id}
                        className="rounded-lg border border-violet-200/80 dark:border-violet-500/30 bg-white dark:bg-[#131c2e] p-2.5 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold text-slate-900 dark:text-slate-100 truncate">
                              {fp.title}
                            </span>
                            <span className="text-[10.5px] font-mono-num font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0">
                              {fp.badge}
                            </span>
                          </div>
                          <div className="text-[12px] font-mono-num font-bold text-sky-700 dark:text-sky-400">
                            {fp.codeSignature}
                          </div>
                          <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                            {fp.mainComboCount} × {fp.euroPairCount} ={' '}
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              {fp.totalVariants.toLocaleString('ro-RO')} var.
                            </strong>{' '}
                            · 5+2: {fp.fullHistMatches}×
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onApplyConfig(fp.fullConfig)}
                            className="flex-1 min-h-[30px] px-2.5 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-[11.5px] font-bold whitespace-nowrap cursor-pointer"
                          >
                            Aplică (Toate)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCustomL1(fp.l1);
                              setCustomEL1(fp.el1);
                            }}
                            className="min-h-[30px] px-2.5 rounded-md border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                          >
                            Editează
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                  <strong>Notă onestă:</strong> Amprenta L1 (5+2) reduce dramatic volumul (de la 139,8M la zeci–sute de variante complete în <em>Toate</em>), dar matematic nu crește șansa per bilet la Cat. 1 (rămâne 1/139.838.160) — funcționează ca o partiție compactă ușor de testat în Backtest și Simulare.
                </p>
              </div>

              {/* Controls: Risk intro + Optional user anchor + Rotate button */}
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#182338] p-3.5 space-y-3">
                <div className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong className="text-slate-900 dark:text-slate-100">
                    Coduri Fix (Lejer · Hibrid B5 ≥ · Mediu · Sniper)
                  </strong>{' '}
                  calculate din istoricul curent: fiecare are apariție reală {'>'} 0%, acoperă atât începutul cât și finalul biletului (B5, L1–L4) și nu repetă aceleași ancore.
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="block">
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Ancoră B1 (1–46)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={46}
                      inputMode="numeric"
                      value={anchorB1Input}
                      onChange={(e) => {
                        setAnchorB1Input(e.target.value);
                        setFixBatchIndex(0);
                      }}
                      placeholder="Auto"
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] px-2.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Ancoră B5 (5–50)
                    </span>
                    <input
                      type="number"
                      min={5}
                      max={50}
                      inputMode="numeric"
                      value={anchorB5Input}
                      onChange={(e) => {
                        setAnchorB5Input(e.target.value);
                        setFixBatchIndex(0);
                      }}
                      placeholder="Auto"
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] px-2.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Bila 5 ≥ (20–49)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={49}
                      inputMode="numeric"
                      value={minB5Input}
                      onChange={(e) => {
                        setMinB5Input(e.target.value);
                        setFixBatchIndex(0);
                      }}
                      placeholder="40 / 35"
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] px-2.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      L2 Euro (1–11)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={11}
                      inputMode="numeric"
                      value={anchorEDInput}
                      onChange={(e) => {
                        setAnchorEDInput(e.target.value);
                        setFixBatchIndex(0);
                      }}
                      placeholder="Auto"
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] px-2.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFixBatchIndex((v) => v + 1)}
                    className="flex-1 sm:flex-none min-h-[36px] px-3 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>Generează alte coduri (Lot #{fixBatchIndex + 1})</span>
                  </button>

                  {(anchorB1Input ||
                    anchorB5Input ||
                    anchorEDInput ||
                    minB5Input ||
                    fixBatchIndex > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnchorB1Input('');
                        setAnchorB5Input('');
                        setAnchorEDInput('');
                        setMinB5Input('');
                        setFixBatchIndex(0);
                      }}
                      className="min-h-[36px] px-3 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/65 text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Active user Fix diagnostic + 1-click 0%-relaxation if active */}
              {userFixComparison.hasUserFix && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed space-y-2 ${
                    userFixComparison.verdict === 'balanced'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {userFixComparison.verdict === 'balanced' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{userFixComparison.message}</span>
                  </div>

                  {userFixComparison.relaxedSuggestion && (
                    <div className="pl-0 sm:pl-6 space-y-1.5">
                      <p className="text-[11.5px] font-mono-num opacity-95">
                        {userFixComparison.relaxedSuggestion.summary}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onApplyConfig(userFixComparison.relaxedSuggestion!.config)
                        }
                        className="w-full sm:w-auto min-h-[34px] px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Relaxează automat din 0% ({userFixComparison.relaxedSuggestion.matches}/
                          {scopedDraws.length} · {userFixComparison.relaxedSuggestion.percent}%)
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                {fixCodes.map((fc) => {
                  const btSummary = quickBacktests[fc.id];
                  const isRunning = runningBtId === fc.id;
                  const btWindow = Math.min(200, scopedDraws.length);
                  const riskBadgeStyle: Record<FixRiskLevel, string> = {
                    lejer:
                      'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                    hibrid:
                      'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
                    mediu:
                      'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
                    sniper:
                      'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
                  };
                  return (
                    <div
                      key={`${fc.id}-${fixBatchIndex}`}
                      className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-[14.5px] font-bold text-slate-900 dark:text-slate-100">
                          {fc.title}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${riskBadgeStyle[fc.riskLevel]}`}
                        >
                          {fc.riskLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono-num">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Istoric: {fc.historicalMatches}/{scopedDraws.length} ·{' '}
                          {fc.historicalPercent}%
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {fc.compressionText}
                        </span>
                      </div>

                      <div className="rounded-lg border border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/35 px-2.5 py-1.5 text-xs font-mono-num font-semibold text-sky-800 dark:text-sky-300 break-words">
                        {fc.codeSignature}
                      </div>

                      <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {fc.explanation}
                      </p>

                      {btSummary && (
                        <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] px-3 py-2 text-xs font-mono-num text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>
                            Backtest {btSummary.bt.drawsTested} ext.:{' '}
                            <strong>
                              {btSummary.bt.winningTickets}/{btSummary.bt.totalTickets}
                            </strong>{' '}
                            bilete premiate ({btSummary.winRate}%)
                          </span>
                          <span>
                            Extrageri prinse:{' '}
                            <strong>
                              {btSummary.bt.drawsWithAnyPrize}/{btSummary.bt.drawsTested}
                            </strong>
                          </span>
                          {btSummary.bt.bestHit && (
                            <span>
                              Cel mai bun:{' '}
                              <strong className="text-emerald-700 dark:text-emerald-400">
                                Cat. {btSummary.bt.bestHit.tier} ({btSummary.bt.bestHit.pattern})
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onApplyConfig(fc.config)}
                          className="flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Pin className="w-4 h-4 shrink-0" />
                          <span>Aplică cod Fix</span>
                        </button>

                        <button
                          type="button"
                          disabled={scopedDraws.length < 2 || isRunning}
                          onClick={() =>
                            handleRunStrategyBacktest(fc.id, fc.config, btWindow)
                          }
                          className="flex-1 sm:flex-none min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FlaskConical className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                          <span>
                            {isRunning
                              ? 'Se simulează...'
                              : `Test Backtest (${btWindow})`}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : subTab === 'fingerprints' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sincronizat cu <strong>Compară → Amprente</strong> și cu modul{' '}
                <strong>{nextTargetDraw ? 'Simulare ON' : 'Simulare OFF'}</strong>. Selecțiile de
                amprentă se păstrează automat între pagini.
              </p>
              <FingerprintPanel
                allDraws={fpAllDraws}
                anteriorDraw={fpAnteriorDraw}
                istoricDraw={fpIstoricDraw}
                viitorDraw={fpViitorDraw}
                anteriorIndex={fpAnteriorIndex}
                istoricIndex={fpIstoricIndex}
                viitorIndex={fpViitorIndex}
                sourceRole={fpSourceRole}
                onChangeSourceRole={handleFpSourceChange}
                selectedKeys={fpSelectedKeys}
                onChangeSelectedKeys={handleFpKeysChange}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Grouped Quick Commands */}
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#141e31] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickCommands((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span>Comenzi rapide ({ALL_QUICK_PROMPTS.length})</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                        showQuickCommands ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMessages([initialAssistantMessage])}
                      title="Curăță conversația"
                      className="min-h-[26px] px-2 rounded-lg border border-slate-300 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-[11px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3 shrink-0" />
                      <span>Curăță</span>
                    </button>
                  )}
                </div>

                {showQuickCommands && (
                  <div className="space-y-2 pt-1 border-t border-slate-200/70 dark:border-[#22304a]">
                    {QUICK_PROMPT_GROUPS.map((group) => (
                      <div key={group.id} className="space-y-1">
                        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {group.title}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {group.prompts.map((qp) => (
                            <button
                              key={qp.label}
                              type="button"
                              onClick={() => handleSubmitPrompt(qp.prompt)}
                              className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${group.badgeClass}`}
                            >
                              {qp.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Conversation */}
              <div className="space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-3.5 py-2.5 text-[13.5px] leading-relaxed space-y-2 ${
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950 font-medium'
                          : 'bg-slate-50 dark:bg-[#182338] border border-slate-200 dark:border-[#26354f] text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <p>{msg.text}</p>
                      {msg.statsLine && (
                        <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                          {msg.statsLine}
                        </p>
                      )}
                      {msg.recommendedConfig && (
                        <div>
                          <button
                            type="button"
                            onClick={() => onApplyConfig(msg.recommendedConfig!)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors text-left leading-snug cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {msg.actionLabel ?? 'Aplică în Generator'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </div>
          )}
        </div>

        {/* Chat Input + Honest Offline Footer */}
        <div className="border-t border-slate-200 dark:border-[#22304a] bg-slate-50/80 dark:bg-[#101827] px-4 sm:px-5 py-3 space-y-2 shrink-0">
          {subTab === 'chat' && (
            <div className="space-y-1.5">
              {promptInput.trim().startsWith('/') && (
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {ALL_QUICK_PROMPTS.filter((qp) => {
                    const q = promptInput.trim().slice(1).toLowerCase();
                    if (!q) return true;
                    return (
                      qp.label.toLowerCase().includes(q) ||
                      qp.prompt.toLowerCase().includes(q)
                    );
                  })
                    .slice(0, 6)
                    .map((qp) => (
                      <button
                        key={`slash-${qp.label}`}
                        type="button"
                        onClick={() => {
                          setPromptInput('');
                          handleSubmitPrompt(qp.prompt);
                        }}
                        className="min-h-[28px] px-2 py-0.5 rounded-lg border border-sky-500/40 bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-200 text-xs font-semibold cursor-pointer"
                      >
                        /{qp.label}
                      </button>
                    ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmitPrompt();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Scrie / pentru comenzi rapide · sau întreabă de L3, Rigla L2, Jurnal..."
                  aria-label="Întrebare sau comandă pentru Asistentul Local"
                  className="flex-1 min-w-0 min-h-[42px] rounded-xl bg-white dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              <button
                type="submit"
                disabled={!promptInput.trim()}
                className="min-h-[42px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>Trimite</span>
              </button>
              </form>
            </div>
          )}
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">
            Rulează 100% local și offline (compatibil GitHub Pages, fără server sau API extern). Loteria este aleatorie; optimizarea vizează echilibrul structural și acoperirea.
          </p>
        </div>
      </div>
    </div>
  );
};
