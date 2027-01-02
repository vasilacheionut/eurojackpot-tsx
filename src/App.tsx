import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  Grid3X3,
  BookOpen,
  Database,
  FlaskConical,
  Sun,
  Moon,
  ZoomIn,
  ZoomOut,
  Home,
  Pin,
  PinOff,
  Bot,
  Clock,
  Columns2,
  Settings,
  SlidersHorizontal,
  History,
  Rows3,
  Ruler,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  AdvancedFilterRules,
  BacktestResult,
  Draw,
  Generator2Config,
  HeaderQuickFilters,
  PositionalFilters,
  SavedFilterPreset,
  SavedNumberListPreset,
  SimulationJournalEntry,
  TabId,
} from './types/eurojackpot';
import {
  DEFAULT_ADVANCED_RULES,
  evaluateComboAgainstTarget,
  formatPresetDefaultName,
  getActiveRuleEntries,
  hasActiveHeaderQuickFilters,
  hasActivePositionalFilters,
  normalizeAdvancedRules,
  normalizeHeaderQuickFilters,
  normalizePositionalFilters,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  sliceDrawsUpToCutoff,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from './utils/eurojackpotMath';
import {
  calibrateConfigFromBacktest,
  checkSimulationTargetCompatibility,
  createDefaultGenerator2Config,
  DEFAULT_GENERATOR2_CONFIG,
  DEFAULT_SIMULATION_STOP_TARGETS,
  enumerateAllCombinationsV2,
  generateCombinationsV2,
  matchesSimulationStopTargets,
  normalizeGenerator2Config,
  prepareSimulationHuntContext,
  runHistoricalBacktestV2,
  type SimulationTargetPattern,
} from './utils/generator2Solver';
import {
  EUROJACKPOT_RANDOM_BASELINE_PCT,
  evaluateQuickBacktestSummary,
} from './utils/localAdvisor';
import {
  loadSavedFilterPresets,
  loadSavedNumberPresets,
} from './utils/presetStorage';
import { useExtrageriFilters } from './hooks/useExtrageriFilters';
import { ExtrageriTab } from './components/ExtrageriTab';
import { CutoffSelectorBar } from './components/CutoffSelectorBar';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  SettingsModal,
  type ExtrageriViewMode,
  type RulerEliminatedMode,
  type RulerMatrixCells,
  type RulerNumbersMode,
  type RulerType,
} from './components/SettingsModal';

const ReconstructieTab = React.lazy(() =>
  import('./components/ReconstructieTab').then((m) => ({ default: m.ReconstructieTab }))
);
const Generator2Tab = React.lazy(() =>
  import('./components/Generator2Tab').then((m) => ({ default: m.Generator2Tab }))
);
const ComparatieTab = React.lazy(() =>
  import('./components/ComparatieTab').then((m) => ({ default: m.ComparatieTab }))
);
const MatriceTab = React.lazy(() =>
  import('./components/MatriceTab').then((m) => ({ default: m.MatriceTab }))
);
const BacktestTab = React.lazy(() =>
  import('./components/BacktestTab').then((m) => ({ default: m.BacktestTab }))
);
const DespreTab = React.lazy(() =>
  import('./components/DespreTab').then((m) => ({ default: m.DespreTab }))
);
const JsonTab = React.lazy(() =>
  import('./components/JsonTab').then((m) => ({ default: m.JsonTab }))
);
const AdvancedFiltersModal = React.lazy(() =>
  import('./components/AdvancedFiltersModal').then((m) => ({
    default: m.AdvancedFiltersModal,
  }))
);
const NumbersSelectorModal = React.lazy(() =>
  import('./components/NumbersSelectorModal').then((m) => ({
    default: m.NumbersSelectorModal,
  }))
);
const LocalAdvisorModal = React.lazy(() =>
  import('./components/LocalAdvisorModal').then((m) => ({
    default: m.LocalAdvisorModal,
  }))
);

const STORAGE_KEY_DRAWS = 'ej_draws_cache_v14';
const STORAGE_KEY_DRAWS_CUSTOM = 'ej_draws_custom_v14';
const STORAGE_KEY_THEME = 'ej_theme_v14';
const STORAGE_KEY_ZOOM = 'ej_zoom_v15';
const STORAGE_KEY_FIX_MODE = 'ej_fix_mode_v15';
const STORAGE_KEY_EXTRAGERI_VIEW = 'ej_extrageri_view_v15';
const STORAGE_KEY_MOBILE_SNAP = 'ej_mobile_snap_v15';
const STORAGE_KEY_RULER_TYPE = 'ej_ruler_type_v15';
const STORAGE_KEY_RULER_MIDLINE = 'ej_ruler_midline_v15';
const STORAGE_KEY_RULER_NUMBERS = 'ej_ruler_numbers_v15';
const STORAGE_KEY_RULER_MATRIX_CELLS = 'ej_ruler_matrix_cells_v15';
const STORAGE_KEY_RULER_ELIMINATED = 'ej_ruler_eliminated_v15';
const STORAGE_KEY_RULER_PI = 'ej_ruler_pi_v15';
const STORAGE_KEY_STICKY_MAIN_NUMBERS = 'ej_sticky_main_numbers_v15';
const STORAGE_KEY_HIDE_BARS_LANDSCAPE = 'ej_hide_bars_landscape_v15';
const STORAGE_KEY_GENERATOR2 = 'ej_generator2_state_v14';
const STORAGE_KEY_NUMBER_PRESETS = 'ej_number_presets_v14';
const STORAGE_KEY_FILTER_PRESETS = 'ej_filter_presets_v14';
const STORAGE_KEY_CUTOFF = 'ej_cutoff_date_v14';
const STORAGE_KEY_LIVE_CHECK = 'ej_live_draw_check_v14';
const STORAGE_KEY_REVEAL_TARGET = 'ej_reveal_target_v14';
const STORAGE_KEY_SIM_JOURNAL = 'ej_simulation_journal_v14';
const REGISTRU_DRAWS_URL = 'https://eurojackpot-registru.ai.studio/api/draws.json';
const GITHUB_DRAWS_URL =
  'https://raw.githubusercontent.com/vasilacheionut/eurojackpot-tsx/main/public/draws.json';
const DRAWS_URL = `${import.meta.env.BASE_URL}draws.json`;
const FALLBACK_DRAWS_URL = `${import.meta.env.BASE_URL}assets/aistudio/draws_f5e0ca9e.json`;

function parseDrawTimestamp(dateStr: string): number {
  const [dd, mm, yyyy] = dateStr.split('.').map(Number);
  return Date.UTC(yyyy, mm - 1, dd);
}

const RULER_NUMBER_BAR_OPTIONS: Array<{
  mode: RulerNumbersMode;
  label: string;
  title: string;
}> = [
  {
    mode: 'off',
    label: 'Oprit',
    title: 'Afișează doar riglele. (Tap pe #ID-ul activ sau dublu-click deschide biletul complet.)',
  },
  {
    mode: 'compact',
    label: 'Compact',
    title: 'Afișează toate bilele 5+2 centrate sub fiecare riglă.',
  },
  {
    mode: 'halves',
    label: 'Pe jumătăți',
    title: 'Împarte numerele exact de o parte și de alta a liniei de mijloc (1–25 | 26–50), cu e1 e2 în dreapta.',
  },
  {
    mode: 'halves_pi',
    label: 'Jum. + P/I',
    title: 'Respectă jumătățile 1–25 | 26–50 și separă fiecare jumătate pe două rânduri: P (Pare) și I (Impare).',
  },
  {
    mode: 'matrix_ip',
    label: 'Matrice I/P',
    title: 'Grilă fixă 1–50 pe 2 rânduri consecutive (I sus, P jos): fiecare bilă stă exact în coloana ei.',
  },
  {
    mode: 'matrix_ip_gaps',
    label: 'Matrice + Goluri',
    title: 'Matricea I/P completă + rândul G cu golurile marginale și pașii dintre bile consecutive.',
  },
  {
    mode: 'matrix_ip_g5',
    label: 'Matrice + G5',
    title: 'Matricea I/P + rândul G5 cu distanțele la fiecare separator de 5.',
  },
  {
    mode: 'matrix_ip_g5_mid',
    label: 'Matrice −20',
    title: 'Ascunde cele 20 de numere de pe separatoare și repartizează aerisit cele 30 rămase.',
  },
  {
    mode: 'matrix_ip_g5_mid40',
    label: 'Matrice −40 (doar cele 10 centre + G3/G5)',
    title: 'Ascunde încă 20 de numere (40 total) și păstrează doar cele 10 centre (3, 8, 13, 18, 23 | 28, 33, 38, 43, 48).',
  },
];

const DESKTOP_NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'extrageri', label: 'Extrageri', Icon: CalendarDays },
  { id: 'comparatie', label: 'Compară', Icon: Columns2 },
  { id: 'reconstructie', label: 'Reconstrucție', Icon: Ruler },
  { id: 'generator', label: 'Generator', Icon: Sparkles },
  { id: 'matrice', label: 'Matrice', Icon: Grid3X3 },
  { id: 'backtest', label: 'Backtest', Icon: FlaskConical },
  { id: 'despre', label: 'Despre', Icon: BookOpen },
  { id: 'json', label: 'Arhivă', Icon: Database },
];

const BOTTOM_NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'extrageri', label: 'Extrageri', Icon: CalendarDays },
  { id: 'comparatie', label: 'Compară', Icon: Columns2 },
  { id: 'reconstructie', label: 'Reconstrucție', Icon: Ruler },
  { id: 'generator', label: 'Generator', Icon: Sparkles },
  { id: 'matrice', label: 'Matrice', Icon: Grid3X3 },
  { id: 'backtest', label: 'Backtest', Icon: FlaskConical },
  { id: 'despre', label: 'Despre', Icon: BookOpen },
  { id: 'json', label: 'Arhivă', Icon: Database },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('extrageri');
  const bottomNavScrollRef = useRef<HTMLDivElement | null>(null);
  const bottomNavRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const [bottomNavCanScrollLeft, setBottomNavCanScrollLeft] = useState(false);
  const [bottomNavCanScrollRight, setBottomNavCanScrollRight] = useState(false);
  const tabScrollPositionsRef = useRef<Partial<Record<TabId, number>>>({});
  const pendingScrollRestoreRef = useRef<TabId | null>(null);
  const lastActiveTabTapRef = useRef<{ tab: TabId; time: number } | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [zoomOn, setZoomOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_ZOOM) !== 'off';
    } catch {
      return true;
    }
  });
  const [fixMode, setFixMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_FIX_MODE) !== 'off';
    } catch {
      return true;
    }
  });
  const [extrageriViewMode, setExtrageriViewMode] = useState<ExtrageriViewMode>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_EXTRAGERI_VIEW) === 'ruler' ? 'ruler' : 'full';
    } catch {
      return 'full';
    }
  });
  const [mobileSnap, setMobileSnap] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_MOBILE_SNAP) !== 'off';
    } catch {
      return true;
    }
  });
  const [rulerType, setRulerType] = useState<RulerType>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_RULER_TYPE) === 'standard'
        ? 'standard'
        : 'split';
    } catch {
      return 'split';
    }
  });
  const [rulerShowMidline, setRulerShowMidline] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_RULER_MIDLINE) !== 'off';
    } catch {
      return true;
    }
  });
  const [rulerNumbersMode, setRulerNumbersMode] = useState<RulerNumbersMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RULER_NUMBERS);
      if (saved === 'matrix_ip_g5_mid40') return 'matrix_ip_g5_mid40';
      if (saved === 'matrix_ip_g5_mid') return 'matrix_ip_g5_mid';
      if (saved === 'matrix_ip_g5') return 'matrix_ip_g5';
      if (saved === 'matrix_ip_gaps') return 'matrix_ip_gaps';
      if (saved === 'matrix_ip') return 'matrix_ip';
      if (saved === 'halves') return 'halves';
      if (saved === 'halves_pi' || saved === 'parity') return 'halves_pi';
      if (saved === 'compact' || saved === 'on') return 'compact';
      return 'off';
    } catch {
      return 'off';
    }
  });
  const [rulerMatrixCells, setRulerMatrixCells] = useState<RulerMatrixCells>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_RULER_MATRIX_CELLS) === 'numbers'
        ? 'numbers'
        : 'dots';
    } catch {
      return 'dots';
    }
  });
  const [rulerEliminatedMode, setRulerEliminatedMode] = useState<RulerEliminatedMode>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_RULER_ELIMINATED) === 'click'
        ? 'click'
        : 'always';
    } catch {
      return 'always';
    }
  });
  const [rulerShowPI, setRulerShowPI] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_RULER_PI) !== 'off';
    } catch {
      return true;
    }
  });
  const [stickyMainNumbers, setStickyMainNumbers] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_STICKY_MAIN_NUMBERS) !== 'off';
    } catch {
      return true;
    }
  });
  const [hideBarsLandscape, setHideBarsLandscape] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_HIDE_BARS_LANDSCAPE) !== 'off';
    } catch {
      return true;
    }
  });
  const [showLandscapeBarsTemp, setShowLandscapeBarsTemp] = useState(false);
  const [hideBarsPortrait, setHideBarsPortrait] = useState(true);
  const [hideHistoryBarPortrait, setHideHistoryBarPortrait] = useState(true);
  const [isCompactLandscape, setIsCompactLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [allDraws, setAllDraws] = useState<Draw[]>([]);
  const [cutoffDate, setCutoffDate] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_CUTOFF) || 'latest';
    } catch {
      return 'latest';
    }
  });
  const [genVerifyView, setGenVerifyView] = useState<'live' | 'target' | 'both'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? 'both' : 'live'
  );
  const [simulationJournal, setSimulationJournal] = useState<SimulationJournalEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SIM_JOURNAL);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState(true);
  const [sourceLabel, setSourceLabel] = useState('Se încarcă draws.json...');

  const cutoffSlice = useMemo(
    () => sliceDrawsUpToCutoff(allDraws, cutoffDate),
    [allDraws, cutoffDate]
  );
  const scopedDraws = cutoffSlice.scopedDraws;

  const [markedNumbers, setMarkedNumbers] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('eurojackpot_marked_numbers_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return Array.from(
            new Set(
              parsed.filter(
                (n): n is number =>
                  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 50
              )
            )
          ).sort((a, b) => a - b);
        }
      }
      const matRaw = localStorage.getItem('ej_matrice_state_v14');
      if (matRaw) {
        const matParsed = JSON.parse(matRaw);
        if (Array.isArray(matParsed?.selectedForGen)) {
          const valid = matParsed.selectedForGen.filter(
            (n: unknown): n is number =>
              typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 50
          );
          return Array.from(new Set<number>(valid)).sort((a, b) => a - b);
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      if (markedNumbers.length === 0) {
        localStorage.removeItem('eurojackpot_marked_numbers_v1');
      } else {
        localStorage.setItem(
          'eurojackpot_marked_numbers_v1',
          JSON.stringify(markedNumbers)
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [markedNumbers]);

  const {
    selectedYear,
    setSelectedYear,
    searchNumber,
    searchMatchMode,
    searchEuro,
    euroMatchMode,
    searchLine1,
    line1MatchMode,
    searchEuroLine1,
    euroLine1MatchMode,
    searchLine2,
    line2MatchMode,
    searchEuroLine2,
    searchLine3,
    line3MatchMode,
    searchLine4,
    line4MatchMode,
    line4Exact,
    setLine4Exact,
    searchAbs,
    setSearchAbs,
    absMatchMode,
    setAbsMatchMode,
    absExact,
    setAbsExact,
    posFilters,
    headerFilters,
    setHeaderFilters,
    advancedRules,
    setAdvancedRules,
    blockGapFilters,
    toggleBlockGapFilter,
    clearBlockGapFilters,
    filteredDraws,
    handleNumberChange,
    handleEuroChange,
    handleLine1Change,
    handleEuroLine1Change,
    handleLine2Change,
    handleEuroLine2Change,
    handleLine3Change,
    handleLine4Change,
    handleAbsChange,
    togglePositionalSlot,
    clearPositionalField,
    applyFixModeTransition,
    togglePositionalFieldExact,
    handleApplyNumbersSelection,
    handleResetFilters,
  } = useExtrageriFilters(scopedDraws);

  const [filterModalTarget, setFilterModalTarget] = useState<'extrageri' | 'generator' | null>(null);
  const [numbersModalTarget, setNumbersModalTarget] = useState<'extrageri' | 'generator' | null>(null);
  const [isAdvisorOpen, setIsAdvisorOpen] = useState(false);

  const [savedNumberPresets, setSavedNumberPresets] = useState<SavedNumberListPreset[]>(
    () => loadSavedNumberPresets(STORAGE_KEY_NUMBER_PRESETS)
  );
  const [savedFilterPresets, setSavedFilterPresets] = useState<SavedFilterPreset[]>(
    () => loadSavedFilterPresets(STORAGE_KEY_FILTER_PRESETS)
  );

  const [generator2Config, setGenerator2Config] = useState<Generator2Config>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_GENERATOR2) || '{}');
      return normalizeGenerator2Config(saved);
    } catch {
      return DEFAULT_GENERATOR2_CONFIG;
    }
  });
  const [generatedCombos2, setGeneratedCombos2] = useState<Draw[]>([]);
  const [lockedCombos2, setLockedCombos2] = useState<Record<number, Draw>>({});
  const [gen2StatusMessage, setGen2StatusMessage] = useState('');
  const [gen2Impossible, setGen2Impossible] = useState(false);
  const [gen2UnfilledCount, setGen2UnfilledCount] = useState(0);
  const [gen2SamplingStats, setGen2SamplingStats] = useState<{
    attempts: number;
    accepted: number;
    acceptRatePct: number;
  } | null>(null);

  const [btWindow, setBtWindow] = useState<number>(100);
  const [btTicketsPerDraw, setBtTicketsPerDraw] = useState<number>(5);
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [isBacktesting, setIsBacktesting] = useState(false);
  const [isCalibratingBacktest, setIsCalibratingBacktest] = useState(false);

  const [isLiveCheckOpen, setIsLiveCheckOpen] = useState(false);
  const [liveMain, setLiveMain] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_LIVE_CHECK) || '{}');
      return Array.isArray(saved.main)
        ? saved.main
            .filter((n: unknown) => typeof n === 'number' && n >= 1 && n <= 50)
            .slice(0, 5)
            .sort((a: number, b: number) => a - b)
        : [];
    } catch {
      return [];
    }
  });
  const [liveEuro, setLiveEuro] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_LIVE_CHECK) || '{}');
      return Array.isArray(saved.euro)
        ? saved.euro
            .filter((n: unknown) => typeof n === 'number' && n >= 1 && n <= 12)
            .slice(0, 2)
            .sort((a: number, b: number) => a - b)
        : [];
    } catch {
      return [];
    }
  });
  const [livePasteText, setLivePasteText] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_LIVE_CHECK) || '{}');
      const m = Array.isArray(saved.main)
        ? saved.main
            .filter((n: unknown) => typeof n === 'number' && n >= 1 && n <= 50)
            .slice(0, 5)
            .sort((a: number, b: number) => a - b)
        : [];
      const e = Array.isArray(saved.euro)
        ? saved.euro
            .filter((n: unknown) => typeof n === 'number' && n >= 1 && n <= 12)
            .slice(0, 2)
            .sort((a: number, b: number) => a - b)
        : [];
      if (m.length && e.length) return `${m.join(' ')} + ${e.join(' ')}`;
      if (m.length) return m.join(' ');
      return e.length ? `+ ${e.join(' ')}` : '';
    } catch {
      return '';
    }
  });
  const [liveViewFilter, setLiveViewFilter] = useState<'default' | 'best' | 'winners'>('default');

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_LIVE_CHECK,
        JSON.stringify({ main: liveMain, euro: liveEuro })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [liveMain, liveEuro]);

  const [genRevealTarget, setGenRevealTarget] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_REVEAL_TARGET) || '{}');
      return saved.generator !== false;
    } catch {
      return true;
    }
  });
  const [matriceRevealTarget, setMatriceRevealTarget] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_REVEAL_TARGET,
        JSON.stringify({ generator: genRevealTarget, matrice: false })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [genRevealTarget]);

  const [autoStopOnTarget, setAutoStopOnTarget] = useState(false);
  const [stopTargets, setStopTargets] = useState<SimulationTargetPattern[]>(
    DEFAULT_SIMULATION_STOP_TARGETS
  );
  const [isHuntingTarget, setIsHuntingTarget] = useState(false);
  const [huntStats, setHuntStats] = useState<{
    attempts: number;
    variantsChecked: number;
    bestScore: number;
    bestPattern: string;
    bestTier: number | null;
    matchedPattern: string | null;
    matchedTier: number | null;
    statusNote: string | null;
  }>({
    attempts: 0,
    variantsChecked: 0,
    bestScore: -1,
    bestPattern: '',
    bestTier: null,
    matchedPattern: null,
    matchedTier: null,
    statusNote: null,
  });

  const huntCancelRef = useRef(false);
  const huntTimerRef = useRef<number | null>(null);
  const huntBestRef = useRef<{
    combos: Draw[];
    score: number;
    pattern: string;
    tier: number | null;
  }>({ combos: [], score: -1, pattern: '', tier: null });

  // Sync theme on <html> and meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b1220' : '#eef2f7');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const prevZoomRef = useRef(zoomOn);

  // Sync zoom gesture mode on <body> and viewport meta; reset to minimum scale (1.0) when OFF
  useEffect(() => {
    document.body.classList.toggle('zoom-on', zoomOn);
    document.body.classList.toggle('zoom-off', !zoomOn);
    const metaViewport = document.getElementById('viewport-meta');
    let rafId = 0;

    if (metaViewport) {
      if (zoomOn) {
        metaViewport.setAttribute(
          'content',
          'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=5.0, user-scalable=yes'
        );
      } else {
        const wasOn = prevZoomRef.current;
        if (wasOn) {
          // Briefly allow scale update so mobile browsers snap active pinch-zoom back down to 1.0 (minim)
          metaViewport.setAttribute(
            'content',
            'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0001, user-scalable=yes'
          );
          rafId = window.requestAnimationFrame(() => {
            metaViewport.setAttribute(
              'content',
              'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no'
            );
            if (window.scrollX !== 0) {
              window.scrollTo({ left: 0 });
            }
          });
        } else {
          metaViewport.setAttribute(
            'content',
            'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no'
          );
        }
      }
    }

    prevZoomRef.current = zoomOn;

    try {
      localStorage.setItem(STORAGE_KEY_ZOOM, zoomOn ? 'on' : 'off');
    } catch {
      // ignore
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [zoomOn]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FIX_MODE, fixMode ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [fixMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EXTRAGERI_VIEW, extrageriViewMode);
    } catch {
      // ignore
    }
  }, [extrageriViewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MOBILE_SNAP, mobileSnap ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [mobileSnap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RULER_TYPE, rulerType);
    } catch {
      // ignore
    }
  }, [rulerType]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RULER_MIDLINE, rulerShowMidline ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [rulerShowMidline]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RULER_NUMBERS, rulerNumbersMode);
    } catch {
      // ignore
    }
  }, [rulerNumbersMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RULER_MATRIX_CELLS, rulerMatrixCells);
    } catch {
      // ignore
    }
  }, [rulerMatrixCells]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RULER_ELIMINATED, rulerEliminatedMode);
    } catch {
      // ignore
    }
  }, [rulerEliminatedMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RULER_PI, rulerShowPI ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [rulerShowPI]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_STICKY_MAIN_NUMBERS,
        stickyMainNumbers ? 'on' : 'off'
      );
    } catch {
      // ignore
    }
  }, [stickyMainNumbers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HIDE_BARS_LANDSCAPE, hideBarsLandscape ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [hideBarsLandscape]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
    const onChange = () => setIsCompactLandscape(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const shouldHideLandscape =
      activeTab === 'extrageri' && hideBarsLandscape && !showLandscapeBarsTemp;
    const shouldHidePortrait =
      activeTab === 'extrageri' && hideBarsPortrait && !isCompactLandscape;
    const shouldHideHistoryPortrait =
      activeTab === 'extrageri' && hideHistoryBarPortrait && !isCompactLandscape;
    root.classList.toggle('landscape-hide-bars', shouldHideLandscape);
    root.classList.toggle('portrait-hide-bars', shouldHidePortrait);
    root.classList.toggle('portrait-hide-history', shouldHideHistoryPortrait);
    return () => {
      root.classList.remove('landscape-hide-bars');
      root.classList.remove('portrait-hide-bars');
      root.classList.remove('portrait-hide-history');
    };
  }, [
    activeTab,
    hideBarsLandscape,
    showLandscapeBarsTemp,
    hideBarsPortrait,
    hideHistoryBarPortrait,
    isCompactLandscape,
  ]);

  const handleToggleFixMode = useCallback(() => {
    const next = !fixMode;
    setFixMode(next);
    applyFixModeTransition(next, filteredDraws[0] ?? scopedDraws[0] ?? null);
  }, [fixMode, applyFixModeTransition, filteredDraws, scopedDraws]);

  const handleToggleFieldExact = useCallback(
    (field: keyof PositionalFilters, exact: boolean) => {
      togglePositionalFieldExact(
        field,
        exact,
        filteredDraws[0] ?? scopedDraws[0] ?? null
      );
    },
    [togglePositionalFieldExact, filteredDraws, scopedDraws]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CUTOFF, cutoffDate);
    } catch {
      // ignore
    }
  }, [cutoffDate]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_SIM_JOURNAL,
        JSON.stringify(simulationJournal)
      );
    } catch {
      // ignore
    }
  }, [simulationJournal]);

  const handleSaveSimulationStep = useCallback((entry: SimulationJournalEntry) => {
    setSimulationJournal((prev) => {
      const filtered = prev.filter((item) => item.targetDate !== entry.targetDate);
      return [entry, ...filtered].sort((a, b) => b.targetDrawNo - a.targetDrawNo);
    });
  }, []);

  const handleDeleteJournalEntry = useCallback((id: string) => {
    setSimulationJournal((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearSimulationJournal = useCallback(() => {
    setSimulationJournal([]);
  }, []);

  // Persist generator config
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GENERATOR2, JSON.stringify(generator2Config));
    } catch {
      // ignore
    }
  }, [generator2Config]);

  // Persist saved number lists & saved filter lists
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_NUMBER_PRESETS,
        JSON.stringify(savedNumberPresets)
      );
    } catch {
      // ignore
    }
  }, [savedNumberPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_FILTER_PRESETS,
        JSON.stringify(savedFilterPresets)
      );
    } catch {
      // ignore
    }
  }, [savedFilterPresets]);

  const handleSaveNumberPreset = useCallback(
    (
      rawName: string,
      overrideNumbers?: number[],
      overrideEuros?: number[],
      overrideMatchMode?: SearchMatchMode,
      overrideEuroMatchMode?: EuroSearchMatchMode,
      overrideLine1Diffs?: number[],
      overrideLine1MatchMode?: SearchMatchMode,
      overrideEuroLine1Diffs?: number[],
      overrideEuroLine1MatchMode?: EuroSearchMatchMode,
      overrideLine2Diffs?: number[],
      overrideLine2MatchMode?: SearchMatchMode,
      overrideEuroLine2Diffs?: number[],
      overrideLine3Diffs?: number[],
      overrideLine3MatchMode?: SearchMatchMode,
      overrideLine4Digits?: number[],
      overrideLine4MatchMode?: SearchMatchMode,
      overrideHeaderFilters?: HeaderQuickFilters,
      overridePosFilters?: PositionalFilters,
      overrideLine4Exact?: boolean
    ) => {
      const numbers = overrideNumbers ?? parsePoolNumbers(searchNumber);
      const euroNumbers = overrideEuros ?? parseEuroNumbers(searchEuro);
      const line1Diffs = overrideLine1Diffs ?? parseDigitDiffs(searchLine1);
      const euroLine1Diffs =
        overrideEuroLine1Diffs ?? parseDigitDiffs(searchEuroLine1);
      const line2Diffs = overrideLine2Diffs ?? parseLine2MainDiffs(searchLine2);
      const euroLine2Diffs =
        overrideEuroLine2Diffs ?? parseLine2EuroDiffs(searchEuroLine2);
      const line3Diffs = overrideLine3Diffs ?? parseDigitDiffs(searchLine3);
      const line4Digits = overrideLine4Digits ?? parseDigitDiffs(searchLine4);
      const resolvedHeaderFilters = normalizeHeaderQuickFilters(
        overrideHeaderFilters ?? headerFilters
      );
      const resolvedPosFilters = normalizePositionalFilters(
        overridePosFilters ?? posFilters
      );
      const resolvedLine4Exact =
        (overrideLine4Exact ?? line4Exact) && line4Digits.length > 0;
      if (
        numbers.length === 0 &&
        euroNumbers.length === 0 &&
        line1Diffs.length === 0 &&
        euroLine1Diffs.length === 0 &&
        line2Diffs.length === 0 &&
        euroLine2Diffs.length === 0 &&
        line3Diffs.length === 0 &&
        line4Digits.length === 0 &&
        !hasActivePositionalFilters(resolvedPosFilters) &&
        !hasActiveHeaderQuickFilters(resolvedHeaderFilters)
      ) {
        return;
      }
      const now = new Date();
      const trimmed = rawName.trim();
      const name = trimmed || formatPresetDefaultName(now);
      const entry: SavedNumberListPreset = {
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        createdAt: now.toISOString(),
        numbers,
        matchMode:
          overrideMatchMode ?? (overrideNumbers ? 'all' : searchMatchMode),
        euroNumbers,
        euroMatchMode:
          overrideEuroMatchMode ?? (overrideEuros ? 'all' : euroMatchMode),
        line1Diffs,
        line1MatchMode:
          overrideLine1MatchMode ?? (overrideLine1Diffs ? 'all' : line1MatchMode),
        euroLine1Diffs,
        euroLine1MatchMode:
          overrideEuroLine1MatchMode ??
          (overrideEuroLine1Diffs ? 'all' : euroLine1MatchMode),
        line2Diffs,
        line2MatchMode:
          overrideLine2MatchMode ?? (overrideLine2Diffs ? 'all' : line2MatchMode),
        euroLine2Diffs,
        line3Diffs,
        line3MatchMode:
          overrideLine3MatchMode ?? (overrideLine3Diffs ? 'all' : line3MatchMode),
        line4Digits,
        line4MatchMode:
          overrideLine4MatchMode ?? (overrideLine4Digits ? 'all' : line4MatchMode),
        line4Exact: resolvedLine4Exact,
        posFilters: resolvedPosFilters,
        headerFilters: resolvedHeaderFilters,
      };
      setSavedNumberPresets((prev) => [entry, ...prev]);
    },
    [
      searchNumber,
      searchMatchMode,
      searchEuro,
      euroMatchMode,
      searchLine1,
      line1MatchMode,
      searchEuroLine1,
      euroLine1MatchMode,
      searchLine2,
      line2MatchMode,
      searchEuroLine2,
      searchLine3,
      line3MatchMode,
      searchLine4,
      line4MatchMode,
      line4Exact,
      posFilters,
      headerFilters,
    ]
  );

  const handleDeleteNumberPreset = useCallback((id: string) => {
    setSavedNumberPresets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleRenameNumberPreset = useCallback(
    (id: string, rawName: string) => {
      const trimmed = rawName.trim();
      const nextName = trimmed || formatPresetDefaultName();
      setSavedNumberPresets((prev) =>
        prev.map((item) => (item.id === id ? { ...item, name: nextName } : item))
      );
    },
    []
  );

  const handleSaveFilterPreset = useCallback(
    (rawName: string, rules: AdvancedFilterRules) => {
      const now = new Date();
      const trimmed = rawName.trim();
      const name = trimmed || formatPresetDefaultName(now);
      const entry: SavedFilterPreset = {
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        createdAt: now.toISOString(),
        rules: normalizeAdvancedRules(rules),
      };
      setSavedFilterPresets((prev) => [entry, ...prev]);
    },
    []
  );

  const handleDeleteFilterPreset = useCallback((id: string) => {
    setSavedFilterPresets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleRenameFilterPreset = useCallback(
    (id: string, rawName: string) => {
      const trimmed = rawName.trim();
      const nextName = trimmed || formatPresetDefaultName();
      setSavedFilterPresets((prev) =>
        prev.map((item) => (item.id === id ? { ...item, name: nextName } : item))
      );
    },
    []
  );

  const runGenerator2WithDraws = useCallback(
    (cfg: Generator2Config, drawsData: Draw[], lockedMap?: Record<number, Draw>) => {
      const hasLocks = Boolean(lockedMap && Object.keys(lockedMap).length > 0);
      if (cfg.generateMode === 'all' && !hasLocks) {
        const res = enumerateAllCombinationsV2(cfg, drawsData, {
          maxCountLimit: 100000,
          maxBacktrackSteps: 1500000,
        });
        setGeneratedCombos2(res.combos);
        setGen2Impossible(res.impossible);
        setGen2UnfilledCount(0);
        if (res.combos.length === 0) {
          setGen2StatusMessage(
            res.hitStepCap
              ? 'Căutarea exhaustivă a atins pragul maxim de pași fără variante valide — mai relaxează sau ajustează un filtru.'
              : '0 variante valide pentru regulile curente.'
          );
        } else if (res.isComplete) {
          setGen2StatusMessage(
            `Enumerare completă: toate ${res.combos.length.toLocaleString('ro-RO')} variantele posibile găsite (${res.exactTotalMains.toLocaleString('ro-RO')} combinații 5/50 × ${res.euroPairsCount} Euro) · Fără duplicate din istoric`
          );
        } else if (!res.countTruncated && !res.hitStepCap) {
          setGen2StatusMessage(
            `Au rămas exact ${res.totalPossibleEstimate.toLocaleString('ro-RO')} variante noi (${res.exactTotalMains.toLocaleString('ro-RO')} principale × ${res.euroPairsCount} Euro · afișate primele ${res.combos.length.toLocaleString('ro-RO')} · fără istoric)`
          );
        } else {
          setGen2StatusMessage(
            `Peste ${res.totalPossibleEstimate.toLocaleString('ro-RO')}+ variante valide noi (spațiu larg · afișate primele ${res.combos.length.toLocaleString('ro-RO')} · mai strânge un filtru pentru total exact)`
          );
        }
        return;
      }

      const effectiveCfg =
        cfg.generateMode === 'all' && hasLocks
          ? {
              ...cfg,
              count: Math.max(
                cfg.count,
                Math.max(...Object.keys(lockedMap!).map(Number)) + 1
              ),
            }
          : cfg;

      const { combos, impossible, unfilledCount, samplingStats } = generateCombinationsV2(
        effectiveCfg,
        drawsData,
        lockedMap
      );
      setGeneratedCombos2(combos);
      setGen2Impossible(impossible);
      setGen2UnfilledCount(unfilledCount);
      setGen2SamplingStats(samplingStats);
      setGen2StatusMessage(
        `${combos.length} variante · Fără duplicate din istoric · Reguli respectate strict`
      );
    },
    []
  );

  const handleChangeGenerator2Config = useCallback(
    (next: Generator2Config) => {
      setGenerator2Config(next);
      setLockedCombos2((prev) => {
        if (next.generateMode === 'all' && generator2Config.generateMode !== 'all') {
          return {};
        }
        const maxIndex =
          next.generateMode === 'all'
            ? (next.maxAllVariants ?? 1000)
            : next.count;
        const pruned: Record<number, Draw> = {};
        for (const [k, v] of Object.entries(prev)) {
          const idx = Number(k);
          if (idx < maxIndex) pruned[idx] = v;
        }
        return pruned;
      });
    },
    [generator2Config.generateMode]
  );

  const handleClearGeneratorLocks = useCallback(() => {
    setLockedCombos2({});
  }, []);

  const handleClearGeneratedCombos = useCallback(() => {
    setLockedCombos2({});
    setGeneratedCombos2([]);
    setGen2StatusMessage('');
    setGen2Impossible(false);
    setGen2UnfilledCount(0);
    setGen2SamplingStats(null);
  }, []);

  const handleResetGeneratorAll = useCallback(() => {
    huntCancelRef.current = true;
    if (huntTimerRef.current !== null) {
      window.clearTimeout(huntTimerRef.current);
      huntTimerRef.current = null;
    }
    setIsHuntingTarget(false);
    huntBestRef.current = { combos: [], score: -1, pattern: '', tier: null };
    setHuntStats({
      attempts: 0,
      variantsChecked: 0,
      bestScore: -1,
      bestPattern: '',
      bestTier: null,
      matchedPattern: null,
      matchedTier: null,
      statusNote: null,
    });
    setAutoStopOnTarget(false);
    setStopTargets(DEFAULT_SIMULATION_STOP_TARGETS);
    setGenRevealTarget(true);
    setLockedCombos2({});
    setGeneratedCombos2([]);
    setGen2StatusMessage('');
    setGen2Impossible(false);
    setGen2UnfilledCount(0);
    setGen2SamplingStats(null);
    setGenerator2Config(createDefaultGenerator2Config());
    setLiveMain([]);
    setLiveEuro([]);
    setLivePasteText('');
    setLiveViewFilter('default');
  }, []);

  useEffect(() => {
    setBacktestResult(null);
  }, [generator2Config, scopedDraws]);

  const handleRunBacktest = useCallback(() => {
    setIsBacktesting(true);
    window.setTimeout(() => {
      try {
        const res = runHistoricalBacktestV2(generator2Config, scopedDraws, {
          windowSize: btWindow,
          ticketsPerDraw: btTicketsPerDraw,
        });
        setBacktestResult(res);
      } finally {
        setIsBacktesting(false);
      }
    }, 15);
  }, [generator2Config, scopedDraws, btWindow, btTicketsPerDraw]);

  const handleCalibrateFromBacktest = useCallback(() => {
    if (scopedDraws.length === 0) return;
    setIsCalibratingBacktest(true);
    window.setTimeout(() => {
      try {
        const effectiveWindow = btWindow > 0 ? btWindow : Math.min(100, scopedDraws.length);
        const effectiveResult =
          backtestResult ??
          evaluateQuickBacktestSummary(generator2Config, scopedDraws, effectiveWindow).bt;
        const cal = calibrateConfigFromBacktest(
          generator2Config,
          effectiveResult,
          scopedDraws,
          btWindow > 0 ? btWindow : undefined
        );
        if (cal.action !== 'balanced') {
          setLockedCombos2({});
          setGenerator2Config(cal.config);
        }
        setGen2StatusMessage(
          `${cal.summary} (Reper aleator Cat. 1–12: ~${EUROJACKPOT_RANDOM_BASELINE_PCT}%.)`
        );
      } finally {
        setIsCalibratingBacktest(false);
      }
    }, 15);
  }, [backtestResult, btWindow, generator2Config, scopedDraws]);

  const handleApplyAdvisorConfig = useCallback(
    (nextCfg: Generator2Config) => {
      const normalized = normalizeGenerator2Config(nextCfg);
      if (hasActivePositionalFilters(normalized.posFilters)) {
        setFixMode(true);
      }
      setGenerator2Config(normalized);
      setLockedCombos2({});
      runGenerator2WithDraws(normalized, scopedDraws);
      setIsAdvisorOpen(false);
      setActiveTab('generator');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [scopedDraws, runGenerator2WithDraws]
  );

  const handleToggleLock2 = useCallback(
    (index: number) => {
      setLockedCombos2((prev) => {
        const next = { ...prev };
        if (next[index]) {
          delete next[index];
        } else if (generatedCombos2[index]) {
          next[index] = generatedCombos2[index];
        }
        return next;
      });
    },
    [generatedCombos2]
  );

  const stopTargetHunt = useCallback((commitBest = true) => {
    huntCancelRef.current = true;
    if (huntTimerRef.current !== null) {
      window.clearTimeout(huntTimerRef.current);
      huntTimerRef.current = null;
    }
    setIsHuntingTarget(false);
    if (commitBest && huntBestRef.current.combos.length > 0) {
      setGeneratedCombos2(huntBestRef.current.combos);
      setGen2Impossible(false);
      setGen2UnfilledCount(0);
      setGen2StatusMessage(
        `Oprit manual · Cel mai bun scor găsit: ${huntBestRef.current.pattern}${
          huntBestRef.current.tier !== null ? ` (Cat. ${huntBestRef.current.tier})` : ''
        }`
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      huntCancelRef.current = true;
      if (huntTimerRef.current !== null) {
        window.clearTimeout(huntTimerRef.current);
      }
    };
  }, []);

  // Reset hunt state cleanly when cutoff date, config, or draws change
  useEffect(() => {
    huntCancelRef.current = true;
    if (huntTimerRef.current !== null) {
      window.clearTimeout(huntTimerRef.current);
      huntTimerRef.current = null;
    }
    setIsHuntingTarget(false);
    huntBestRef.current = { combos: [], score: -1, pattern: '', tier: null };
    setHuntStats({
      attempts: 0,
      variantsChecked: 0,
      bestScore: -1,
      bestPattern: '',
      bestTier: null,
      matchedPattern: null,
      matchedTier: null,
      statusNote: null,
    });
  }, [cutoffDate, generator2Config, allDraws]);

  const startTargetHunt = useCallback(() => {
    const targetDraw = cutoffSlice.nextTargetDraw;
    if (!targetDraw) return;

    if (huntTimerRef.current !== null) {
      window.clearTimeout(huntTimerRef.current);
      huntTimerRef.current = null;
    }

    const activeTargets =
      stopTargets.length > 0 ? stopTargets : DEFAULT_SIMULATION_STOP_TARGETS;
    const compat = checkSimulationTargetCompatibility(
      generator2Config,
      scopedDraws,
      targetDraw,
      activeTargets
    );

    if (compat.solverImpossible) {
      setGen2Impossible(true);
      setHuntStats({
        attempts: 0,
        variantsChecked: 0,
        bestScore: -1,
        bestPattern: '',
        bestTier: null,
        matchedPattern: null,
        matchedTier: null,
        statusNote: compat.reasons[0] ?? 'Regulile curente sunt imposibile.',
      });
      return;
    }

    if (compat.reachableTargets.length === 0) {
      setHuntStats({
        attempts: 0,
        variantsChecked: 0,
        bestScore: -1,
        bestPattern: '',
        bestTier: null,
        matchedPattern: null,
        matchedTier: null,
        statusNote: `Nicio țintă bifată (${activeTargets.join(', ')}) nu poate fi atinsă cu regulile curente. ${compat.reasons.join(' ')}`,
      });
      return;
    }

    const ctx = prepareSimulationHuntContext(generator2Config, scopedDraws);
    huntCancelRef.current = false;
    huntBestRef.current = { combos: [], score: -1, pattern: '', tier: null };
    setIsHuntingTarget(true);

    const skippedNote =
      compat.blockedTargets.length > 0
        ? `Ținte posibile: ${compat.reachableTargets.join(', ')} (excluse de reguli: ${compat.blockedTargets.join(', ')}).`
        : null;

    setHuntStats({
      attempts: 0,
      variantsChecked: 0,
      bestScore: -1,
      bestPattern: '',
      bestTier: null,
      matchedPattern: null,
      matchedTier: null,
      statusNote: skippedNote,
    });

    let attempts = 0;
    let variantsChecked = 0;
    const MAX_HUNT_BATCHES = 250000;

    const stepFrame = () => {
      if (huntCancelRef.current) return;
      const frameStart = performance.now();

      while (
        !huntCancelRef.current &&
        attempts < MAX_HUNT_BATCHES &&
        performance.now() - frameStart < 24
      ) {
        attempts++;
        const res = generateCombinationsV2(ctx.norm, [], lockedCombos2, {
          precomputedHistoricalKeys: ctx.historicalKeys,
          latestMainNumbers: ctx.latestMainNumbers,
          precomputedValidEuroPairs: ctx.validEuroPairs,
          precomputedSpec: ctx.spec,
          sampleLimit: 120,
          maxBacktrackSteps: 10000,
        });

        if (res.combos.length === 0) {
          huntCancelRef.current = true;
          setIsHuntingTarget(false);
          setGen2Impossible(true);
          setHuntStats((prev) => ({
            ...prev,
            attempts,
            variantsChecked,
            statusNote: 'Nu s-au putut construi variante valide pe aceste reguli.',
          }));
          return;
        }

        variantsChecked += res.combos.length;

        for (const combo of res.combos) {
          const ev = evaluateComboAgainstTarget(combo, targetDraw);
          const score = ev.mainMatches * 10 + ev.euroMatches;
          if (score > huntBestRef.current.score) {
            huntBestRef.current = {
              combos: res.combos,
              score,
              pattern: ev.pattern,
              tier: ev.tier,
            };
          }

          if (
            matchesSimulationStopTargets(
              ev.mainMatches,
              ev.euroMatches,
              compat.reachableTargets
            )
          ) {
            huntCancelRef.current = true;
            huntTimerRef.current = null;
            setIsHuntingTarget(false);
            setGeneratedCombos2(res.combos);
            setGen2Impossible(false);
            setGen2UnfilledCount(res.unfilledCount);
            setGen2StatusMessage(
              `Țintă atinsă: ${ev.pattern}${
                ev.tier !== null ? ` (Cat. ${ev.tier})` : ''
              } după ${attempts.toLocaleString('ro-RO')} încercări (${variantsChecked.toLocaleString('ro-RO')} variante)`
            );
            setHuntStats({
              attempts,
              variantsChecked,
              bestScore: huntBestRef.current.score,
              bestPattern: huntBestRef.current.pattern,
              bestTier: huntBestRef.current.tier,
              matchedPattern: ev.pattern,
              matchedTier: ev.tier,
              statusNote: null,
            });
            setGenRevealTarget(true);
            return;
          }
        }
      }

      if (huntCancelRef.current) return;

      if (attempts >= MAX_HUNT_BATCHES) {
        huntCancelRef.current = true;
        huntTimerRef.current = null;
        setIsHuntingTarget(false);
        if (huntBestRef.current.combos.length > 0) {
          setGeneratedCombos2(huntBestRef.current.combos);
        }
        setHuntStats({
          attempts,
          variantsChecked,
          bestScore: huntBestRef.current.score,
          bestPattern: huntBestRef.current.pattern,
          bestTier: huntBestRef.current.tier,
          matchedPattern: null,
          matchedTier: null,
          statusNote: `Pauză automată la ${MAX_HUNT_BATCHES.toLocaleString('ro-RO')} încercări fără potrivire exactă. Poți continua căutarea sau relaxa un filtru.`,
        });
        return;
      }

      setHuntStats((prev) => ({
        ...prev,
        attempts,
        variantsChecked,
        bestScore: huntBestRef.current.score,
        bestPattern: huntBestRef.current.pattern,
        bestTier: huntBestRef.current.tier,
      }));

      huntTimerRef.current = window.setTimeout(stepFrame, 0);
    };

    huntTimerRef.current = window.setTimeout(stepFrame, 0);
  }, [
    cutoffSlice.nextTargetDraw,
    stopTargets,
    generator2Config,
    scopedDraws,
    lockedCombos2,
  ]);

  const handleToggleHuntTarget = useCallback((pattern: SimulationTargetPattern) => {
    setStopTargets((prev) => {
      if (prev.includes(pattern)) {
        return prev.length > 1 ? prev.filter((p) => p !== pattern) : prev;
      }
      return [...prev, pattern];
    });
  }, []);

  const handleRegenerateOne2 = useCallback(
    (index: number) => {
      if (lockedCombos2[index]) return;
      const keepMap: Record<number, Draw> = {};
      generatedCombos2.forEach((combo, idx) => {
        if (idx !== index) keepMap[idx] = combo;
      });
      runGenerator2WithDraws(generator2Config, scopedDraws, keepMap);
    },
    [lockedCombos2, generatedCombos2, generator2Config, scopedDraws, runGenerator2WithDraws]
  );

  const hasExtrageriSelectorFilters = useMemo(
    () =>
      searchNumber.trim() !== '' ||
      searchEuro.trim() !== '' ||
      searchLine1.trim() !== '' ||
      searchEuroLine1.trim() !== '' ||
      searchLine2.trim() !== '' ||
      searchEuroLine2.trim() !== '' ||
      searchLine3.trim() !== '' ||
      searchLine4.trim() !== '' ||
      searchAbs.trim() !== '' ||
      hasActivePositionalFilters(posFilters) ||
      hasActiveHeaderQuickFilters(headerFilters),
    [
      searchNumber,
      searchEuro,
      searchLine1,
      searchEuroLine1,
      searchLine2,
      searchEuroLine2,
      searchLine3,
      searchLine4,
      searchAbs,
      posFilters,
      headerFilters,
    ]
  );

  const hasGen2SelectorFilters = useMemo(
    () =>
      generator2Config.searchNumber.trim() !== '' ||
      generator2Config.searchEuro.trim() !== '' ||
      generator2Config.searchLine1.trim() !== '' ||
      generator2Config.searchEuroLine1.trim() !== '' ||
      generator2Config.searchLine2.trim() !== '' ||
      generator2Config.searchEuroLine2.trim() !== '' ||
      generator2Config.searchLine3.trim() !== '' ||
      generator2Config.searchLine4.trim() !== '' ||
      (generator2Config.searchAbs ?? '').trim() !== '' ||
      hasActivePositionalFilters(generator2Config.posFilters) ||
      hasActiveHeaderQuickFilters(generator2Config.headerFilters),
    [generator2Config]
  );

  const hasActiveExtrageriFilters = useMemo(
    () =>
      hasExtrageriSelectorFilters || getActiveRuleEntries(advancedRules).length > 0,
    [hasExtrageriSelectorFilters, advancedRules]
  );

  const handleImportExtrageriToGen2 = useCallback(() => {
    const nextCfg: Generator2Config = normalizeGenerator2Config({
      ...generator2Config,
      searchNumber,
      searchMatchMode,
      searchEuro,
      euroMatchMode,
      searchLine1,
      line1MatchMode,
      searchEuroLine1,
      euroLine1MatchMode,
      searchLine2,
      line2MatchMode,
      searchEuroLine2,
      searchLine3,
      line3MatchMode,
      searchLine4,
      line4MatchMode,
      line4Exact,
      searchAbs,
      absMatchMode,
      absExact,
      posFilters,
      headerFilters,
      advancedRules,
    });
    setGenerator2Config(nextCfg);
    setLockedCombos2({});
    runGenerator2WithDraws(nextCfg, scopedDraws);
  }, [
    generator2Config,
    searchNumber,
    searchMatchMode,
    searchEuro,
    euroMatchMode,
    searchLine1,
    line1MatchMode,
    searchEuroLine1,
    euroLine1MatchMode,
    searchLine2,
    line2MatchMode,
    searchEuroLine2,
    searchLine3,
    line3MatchMode,
    searchLine4,
    line4MatchMode,
    line4Exact,
    searchAbs,
    absMatchMode,
    absExact,
    posFilters,
    headerFilters,
    advancedRules,
    scopedDraws,
    runGenerator2WithDraws,
  ]);

  const handleSendGen2ToExtrageri = useCallback(() => {
    handleApplyNumbersSelection(
      generator2Config.searchNumber,
      generator2Config.searchMatchMode,
      generator2Config.searchEuro,
      generator2Config.euroMatchMode,
      generator2Config.searchLine1,
      generator2Config.line1MatchMode,
      generator2Config.searchEuroLine1,
      generator2Config.euroLine1MatchMode,
      generator2Config.searchLine2,
      generator2Config.line2MatchMode,
      generator2Config.searchEuroLine2,
      generator2Config.searchLine3,
      generator2Config.line3MatchMode,
      generator2Config.searchLine4,
      generator2Config.line4MatchMode,
      generator2Config.headerFilters,
      generator2Config.posFilters,
      generator2Config.line4Exact
    );
    setAdvancedRules(normalizeAdvancedRules(generator2Config.advancedRules));
    setSearchAbs(generator2Config.searchAbs ?? '');
    setAbsMatchMode(generator2Config.absMatchMode ?? 'all');
    setAbsExact(Boolean(generator2Config.absExact));
    setSelectedYear('all');
    if (
      hasActivePositionalFilters(generator2Config.posFilters) ||
      generator2Config.line4Exact ||
      generator2Config.absExact
    ) {
      setFixMode(true);
    }
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [
    generator2Config,
    handleApplyNumbersSelection,
    setAdvancedRules,
    setSelectedYear,
  ]);

  const loadDraws = useCallback(
    async (forceNetwork = false): Promise<'registru' | 'github' | 'local' | void> => {
      setIsLoading(true);
      try {
        if (!forceNetwork) {
          try {
            const isCustom =
              localStorage.getItem(STORAGE_KEY_DRAWS_CUSTOM) === '1';
            const cached = localStorage.getItem(STORAGE_KEY_DRAWS);
            if (isCustom && cached) {
              const draws: Draw[] = JSON.parse(cached);
              if (Array.isArray(draws) && draws.length > 0) {
                setAllDraws(draws);
                setSourceLabel(
                  `Bază personalizată local (${draws.length} extrageri salvate offline)`
                );
                runGenerator2WithDraws(
                  generator2Config,
                  sliceDrawsUpToCutoff(draws, cutoffDate).scopedDraws
                );
                return 'local';
              }
            }
          } catch {
            // ignore and fall back to network fetch
          }
        }

        const isValidDrawsList = (value: unknown): value is Draw[] => {
          if (!Array.isArray(value) || value.length === 0) return false;
          const first = value[0] as Partial<Draw> | undefined;
          return Boolean(
            first &&
              typeof first.date === 'string' &&
              Array.isArray(first.mainNumbers) &&
              first.mainNumbers.length === 5 &&
              Array.isArray(first.euroNumbers) &&
              first.euroNumbers.length === 2
          );
        };

        const fetchOpts: RequestInit = {
          cache: forceNetwork ? 'reload' : 'no-cache',
        };

        let draws: Draw[] | null = null;
        let source: 'registru' | 'github' | 'local' = 'local';

        const fetchRemoteDraws = async (baseUrl: string): Promise<Draw[] | null> => {
          try {
            const controller = new AbortController();
            const timer = window.setTimeout(() => controller.abort(), 6000);
            try {
              const remoteUrl = forceNetwork ? `${baseUrl}?t=${Date.now()}` : baseUrl;
              const res = await fetch(remoteUrl, {
                ...fetchOpts,
                signal: controller.signal,
              });
              if (res.ok) {
                const data = await res.json();
                if (isValidDrawsList(data?.draws)) {
                  return data.draws;
                }
              }
            } finally {
              window.clearTimeout(timer);
            }
          } catch {
            // ignore and try next source
          }
          return null;
        };

        // 1. Try primary API from eurojackpot-registru.ai.studio
        const registruDraws = await fetchRemoteDraws(REGISTRU_DRAWS_URL);
        if (registruDraws) {
          draws = registruDraws;
          source = 'registru';
        }

        // 2. Fallback to GitHub raw draws.json
        if (!draws) {
          const ghDraws = await fetchRemoteDraws(GITHUB_DRAWS_URL);
          if (ghDraws) {
            draws = ghDraws;
            source = 'github';
          }
        }

        // 3. Fallback to bundled local draws.json
        if (!draws) {
          let res = await fetch(DRAWS_URL, fetchOpts);
          if (!res.ok) {
            res = await fetch(FALLBACK_DRAWS_URL, fetchOpts);
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const localDraws = data?.draws;
          if (!isValidDrawsList(localDraws)) {
            throw new Error('Invalid draws.json format');
          }
          draws = localDraws;
          source = 'local';
        }

        if (!draws) {
          throw new Error('Invalid draws.json format');
        }

        setAllDraws(draws);
        setSourceLabel(
          source === 'registru'
            ? `Sursă activă: Registru (${draws.length} extrageri salvate offline în localStorage)`
            : source === 'github'
              ? `Sursă activă: GitHub (${draws.length} extrageri salvate offline în localStorage)`
              : `Sursă activă: draws.json (${draws.length} extrageri salvate offline în localStorage)`
        );
        try {
          localStorage.setItem(STORAGE_KEY_DRAWS, JSON.stringify(draws));
          localStorage.removeItem(STORAGE_KEY_DRAWS_CUSTOM);
        } catch {
          // ignore quota error
        }
        runGenerator2WithDraws(
          generator2Config,
          sliceDrawsUpToCutoff(draws, cutoffDate).scopedDraws
        );
        return source;
      } catch (err) {
        try {
          const cached = localStorage.getItem(STORAGE_KEY_DRAWS);
          if (cached) {
            const draws: Draw[] = JSON.parse(cached);
            setAllDraws(draws);
            setSourceLabel(
              `Mod offline: încărcat din localStorage (${draws.length} extrageri)`
            );
            runGenerator2WithDraws(
              generator2Config,
              sliceDrawsUpToCutoff(draws, cutoffDate).scopedDraws
            );
            return 'local';
          } else {
            setSourceLabel('Eroare la încărcarea draws.json.');
            if (forceNetwork) throw err;
          }
        } catch {
          setSourceLabel('Eroare la încărcarea draws.json.');
          if (forceNetwork) throw err;
        }
      } finally {
        setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    loadDraws(false);
  }, [loadDraws]);

  const availableYears = useMemo(() => {
    return Array.from(new Set(scopedDraws.map((d) => d.year))).sort((a, b) => b - a);
  }, [scopedDraws]);

  useEffect(() => {
    if (
      selectedYear !== 'all' &&
      availableYears.length > 0 &&
      !availableYears.includes(Number(selectedYear))
    ) {
      setSelectedYear('all');
    }
  }, [selectedYear, availableYears, setSelectedYear]);

  const syncLiveToLatestVisibleDraw = useCallback(
    (nextScopedDraws: Draw[]) => {
      if (liveMain.length !== 5 || liveEuro.length !== 2 || nextScopedDraws.length === 0) {
        return;
      }
      const curMain = [...liveMain].sort((a, b) => a - b);
      const curEuro = [...liveEuro].sort((a, b) => a - b);
      const matchesRealDraw = allDraws.some((d) => {
        if (d.mainNumbers.length !== 5 || d.euroNumbers.length !== 2) return false;
        const dm = [...d.mainNumbers].sort((a, b) => a - b);
        const de = [...d.euroNumbers].sort((a, b) => a - b);
        return (
          dm.every((n, i) => n === curMain[i]) &&
          de.every((n, i) => n === curEuro[i])
        );
      });
      if (!matchesRealDraw) return;

      const nextLatest = nextScopedDraws[0];
      const nextMain = [...nextLatest.mainNumbers].sort((a, b) => a - b);
      const nextEuro = [...nextLatest.euroNumbers].sort((a, b) => a - b);
      if (
        nextMain.every((n, i) => n === curMain[i]) &&
        nextEuro.every((n, i) => n === curEuro[i])
      ) {
        return;
      }
      setLiveMain(nextMain);
      setLiveEuro(nextEuro);
      setLivePasteText(`${nextMain.join(' ')} + ${nextEuro.join(' ')}`);
      setLiveViewFilter('default');
    },
    [allDraws, liveMain, liveEuro]
  );

  const handleSelectCutoffDate = useCallback(
    (nextDate: string) => {
      setCutoffDate(nextDate);
      setLockedCombos2({});
      const nextSlice = sliceDrawsUpToCutoff(allDraws, nextDate);
      const wasSimulating = cutoffSlice.cutoffIndex > 0 && cutoffSlice.nextTargetDraw !== null;
      const isNowSimulating = nextSlice.cutoffIndex > 0 && nextSlice.nextTargetDraw !== null;
      if (!wasSimulating && isNowSimulating) {
        setGenVerifyView(
          typeof window !== 'undefined' && window.innerWidth >= 768 ? 'both' : 'target'
        );
        setGenRevealTarget(false);
      }
      syncLiveToLatestVisibleDraw(nextSlice.scopedDraws);
      runGenerator2WithDraws(generator2Config, nextSlice.scopedDraws);
    },
    [
      allDraws,
      cutoffSlice.cutoffIndex,
      cutoffSlice.nextTargetDraw,
      generator2Config,
      runGenerator2WithDraws,
      syncLiveToLatestVisibleDraw,
    ]
  );

  const handleOpenNumbersModal = useCallback(() => setNumbersModalTarget('extrageri'), []);
  const handleOpenAdvancedModal = useCallback(() => setFilterModalTarget('extrageri'), []);
  const handleOpenGen2NumbersModal = useCallback(() => setNumbersModalTarget('generator'), []);
  const handleOpenGen2AdvancedModal = useCallback(() => setFilterModalTarget('generator'), []);
  const handleRemoveAdvancedRule = useCallback(
    (key: keyof AdvancedFilterRules) =>
      setAdvancedRules((prev) => ({
        ...prev,
        [key]: { ...DEFAULT_ADVANCED_RULES[key] },
      })),
    [setAdvancedRules]
  );
  const handleToggleAdvancedExactRule = useCallback(
    (key: keyof AdvancedFilterRules, value: number) =>
      setAdvancedRules((prev) => {
        const cur = prev[key];
        const strVal = String(value);
        if (cur && cur.op === '=' && cur.val.trim() === strVal) {
          return { ...prev, [key]: { ...DEFAULT_ADVANCED_RULES[key] } };
        }
        return { ...prev, [key]: { ...DEFAULT_ADVANCED_RULES[key], op: '=', val: strVal } };
      }),
    [setAdvancedRules]
  );

  useEffect(() => {
    if (pendingScrollRestoreRef.current !== activeTab) return;
    pendingScrollRestoreRef.current = null;
    const targetY = tabScrollPositionsRef.current[activeTab] ?? 0;

    let cancelled = false;
    let rafId: number | null = null;
    let attempts = 0;
    const cancel = () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };

    const tryRestore = () => {
      if (cancelled) return;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      window.scrollTo({ top: Math.min(targetY, maxScroll), behavior: 'auto' });
      attempts += 1;
      if (targetY > 0 && maxScroll < targetY && attempts < 14) {
        rafId = window.requestAnimationFrame(tryRestore);
      }
    };

    window.addEventListener('wheel', cancel, { passive: true, once: true });
    window.addEventListener('touchstart', cancel, { passive: true, once: true });
    rafId = window.requestAnimationFrame(tryRestore);

    return () => {
      cancel();
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
    };
  }, [activeTab]);

  const updateBottomNavScrollState = useCallback(() => {
    const el = bottomNavScrollRef.current;
    if (!el) return;
    setBottomNavCanScrollLeft(el.scrollLeft > 4);
    setBottomNavCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateBottomNavScrollState();
    const handleResize = () => updateBottomNavScrollState();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [updateBottomNavScrollState]);

  useEffect(() => {
    const btn = bottomNavRefs.current[activeTab];
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      window.setTimeout(updateBottomNavScrollState, 220);
    }
  }, [activeTab, updateBottomNavScrollState]);

  const handleTabChange = (tab: TabId) => {
    if (tab === activeTab) {
      const now = Date.now();
      const prev = lastActiveTabTapRef.current;
      if (prev && prev.tab === tab && now - prev.time < 450) {
        lastActiveTabTapRef.current = null;
        tabScrollPositionsRef.current[tab] = 0;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        lastActiveTabTapRef.current = { tab, time: now };
      }
      return;
    }
    tabScrollPositionsRef.current[activeTab] = window.scrollY;
    lastActiveTabTapRef.current = null;
    pendingScrollRestoreRef.current = tab;
    setActiveTab(tab);
  };

  const handleGoHome = () => {
    window.location.reload();
  };

  const handleFilterFromMatrix = (num: number) => {
    handleNumberChange(String(num));
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterEuroFromMatrix = (num: number) => {
    handleEuroChange(String(num));
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterByDigit = (digit: number) => {
    handleLine4Change(String(digit));
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToGenerator = (nums: number[]) => {
    const sorted = [...nums].sort((a, b) => a - b);
    const nextConfig: Generator2Config = normalizeGenerator2Config({
      ...generator2Config,
      searchNumber: sorted.join(', '),
      searchMatchMode: sorted.length < 5 ? 'all' : 'min5',
    });
    setGenerator2Config(nextConfig);
    setLockedCombos2({});
    runGenerator2WithDraws(nextConfig, scopedDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendEurosToGenerator = (euros: number[]) => {
    const sorted = [...euros].sort((a, b) => a - b);
    const nextConfig: Generator2Config = normalizeGenerator2Config({
      ...generator2Config,
      searchEuro: sorted.join(', '),
      euroMatchMode: sorted.length < 2 ? 'all' : 'min2',
    });
    setGenerator2Config(nextConfig);
    setLockedCombos2({});
    runGenerator2WithDraws(nextConfig, scopedDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendDigitsToGenerator = (
    requiredDigits: number[],
    excludedDigits: number[]
  ) => {
    const reqSorted = [...requiredDigits].sort((a, b) => a - b);
    const excSet = new Set(excludedDigits);
    const nextAdvancedRules: AdvancedFilterRules = {
      ...generator2Config.advancedRules,
    };
    for (let d = 0; d <= 9; d++) {
      const key = `digit${d}` as keyof AdvancedFilterRules;
      if (excSet.has(d)) {
        nextAdvancedRules[key] = { op: '=', val: '0' };
      } else if (
        nextAdvancedRules[key].op === '=' &&
        nextAdvancedRules[key].val.trim() === '0'
      ) {
        nextAdvancedRules[key] = { ...DEFAULT_ADVANCED_RULES[key] };
      }
    }
    const nextConfig: Generator2Config = normalizeGenerator2Config({
      ...generator2Config,
      searchLine4: reqSorted.join(', '),
      line4MatchMode: 'all',
      advancedRules: nextAdvancedRules,
    });
    setGenerator2Config(nextConfig);
    setLockedCombos2({});
    runGenerator2WithDraws(nextConfig, scopedDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendBundleToGenerator = (bundle: {
    mainNumbers: number[];
    euroNumbers: number[];
    requiredDigits: number[];
    excludedDigits: number[];
  }) => {
    const mainSorted = [...bundle.mainNumbers].sort((a, b) => a - b);
    const euroSorted = [...bundle.euroNumbers].sort((a, b) => a - b);
    const reqSorted = [...bundle.requiredDigits].sort((a, b) => a - b);
    const excSet = new Set(bundle.excludedDigits);

    const hasMain = mainSorted.length > 0;
    const hasEuro = euroSorted.length > 0;
    const hasDigits = reqSorted.length > 0 || excSet.size > 0;

    if (!hasMain && !hasEuro && !hasDigits) return;

    const nextAdvancedRules: AdvancedFilterRules = {
      ...generator2Config.advancedRules,
    };

    if (hasDigits) {
      for (let d = 0; d <= 9; d++) {
        const key = `digit${d}` as keyof AdvancedFilterRules;
        if (excSet.has(d)) {
          nextAdvancedRules[key] = { op: '=', val: '0' };
        } else if (
          nextAdvancedRules[key].op === '=' &&
          nextAdvancedRules[key].val.trim() === '0'
        ) {
          nextAdvancedRules[key] = { ...DEFAULT_ADVANCED_RULES[key] };
        }
      }
    }

    const nextConfig: Generator2Config = normalizeGenerator2Config({
      ...generator2Config,
      ...(hasMain
        ? {
            searchNumber: mainSorted.join(', '),
            searchMatchMode: mainSorted.length < 5 ? 'all' : 'min5',
          }
        : {}),
      ...(hasEuro
        ? {
            searchEuro: euroSorted.join(', '),
            euroMatchMode: euroSorted.length < 2 ? 'all' : 'min2',
          }
        : {}),
      ...(hasDigits
        ? {
            searchLine4: reqSorted.join(', '),
            line4MatchMode: 'all',
            advancedRules: nextAdvancedRules,
          }
        : {}),
    });

    setGenerator2Config(nextConfig);
    setLockedCombos2({});
    runGenerator2WithDraws(nextConfig, scopedDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportDraws = (draws: Draw[], fileName: string) => {
    setAllDraws(draws);
    setCutoffDate('latest');
    setGenRevealTarget(true);
    setMatriceRevealTarget(false);
    syncLiveToLatestVisibleDraw(draws);
    setSourceLabel(`Importat local: ${draws.length} extrageri (${fileName})`);
    try {
      localStorage.setItem(STORAGE_KEY_DRAWS, JSON.stringify(draws));
      localStorage.setItem(STORAGE_KEY_DRAWS_CUSTOM, '1');
    } catch {
      // ignore
    }
    runGenerator2WithDraws(generator2Config, draws);
  };

  const handleAddDraw = (draw: Draw) => {
    const nextDraws = [draw, ...allDraws].sort(
      (a, b) => parseDrawTimestamp(b.date) - parseDrawTimestamp(a.date)
    );
    setAllDraws(nextDraws);
    setSourceLabel(
      `Bază actualizată local (${nextDraws.length} extrageri · ultima: ${nextDraws[0]?.date})`
    );
    try {
      localStorage.setItem(STORAGE_KEY_DRAWS, JSON.stringify(nextDraws));
      localStorage.setItem(STORAGE_KEY_DRAWS_CUSTOM, '1');
    } catch {
      // ignore
    }
    runGenerator2WithDraws(
      generator2Config,
      sliceDrawsUpToCutoff(nextDraws, cutoffDate).scopedDraws,
      lockedCombos2
    );
  };

  const handleSelectYearFromJson = (year: string) => {
    if (
      year !== 'all' &&
      cutoffSlice.cutoffIndex > 0 &&
      !availableYears.includes(Number(year))
    ) {
      setCutoffDate('latest');
      syncLiveToLatestVisibleDraw(allDraws);
    }
    setSelectedYear(year);
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isRulerModeActive = activeTab === 'extrageri' && extrageriViewMode === 'ruler';

  const headerRightActions = (
    <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 shrink-0">
      <button
        type="button"
        onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        aria-label={theme === 'dark' ? 'Comută la tema luminoasă' : 'Comută la tema întunecată'}
        title={theme === 'dark' ? 'Temă luminoasă' : 'Temă întunecată'}
        className="h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-800 dark:text-slate-100 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        {theme === 'dark' ? (
          <Sun className="w-4 h-4 text-amber-400" />
        ) : (
          <Moon className="w-4 h-4 text-slate-700" />
        )}
      </button>
      {activeTab === 'extrageri' && !isCompactLandscape && (
        <button
          type="button"
          onClick={() => setHideHistoryBarPortrait((v) => !v)}
          aria-pressed={hideHistoryBarPortrait}
          aria-label={
            hideHistoryBarPortrait
              ? 'Arată bara cu extragerile din Istoric'
              : 'Ascunde bara cu extragerile din Istoric'
          }
          title={hideHistoryBarPortrait ? 'Arată Istoric' : 'Ascunde Istoric'}
          className={`inline-flex md:hidden h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-[34px] rounded-lg border items-center justify-center transition-colors shrink-0 cursor-pointer ${
            hideHistoryBarPortrait
              ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300'
              : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
        </button>
      )}
      {activeTab === 'extrageri' && (!isCompactLandscape || hideBarsLandscape) && (() => {
        const isActive = isCompactLandscape ? showLandscapeBarsTemp : hideBarsPortrait;
        const barsCurrentlyHidden = isCompactLandscape
          ? hideBarsLandscape && !showLandscapeBarsTemp
          : hideBarsPortrait;
        return (
          <button
            type="button"
            onClick={() => {
              if (isCompactLandscape) {
                setShowLandscapeBarsTemp((v) => !v);
              } else {
                setHideBarsPortrait((v) => !v);
              }
            }}
            aria-pressed={isActive}
            aria-label={
              isCompactLandscape
                ? barsCurrentlyHidden
                  ? 'Arată barele Istoric și Filtre'
                  : 'Ascunde barele Istoric și Filtre'
                : barsCurrentlyHidden
                  ? 'Arată bara de Filtre'
                  : 'Ascunde bara de Filtre (păstrează Istoricul)'
            }
            title={
              isCompactLandscape
                ? barsCurrentlyHidden
                  ? 'Arată barele'
                  : 'Ascunde barele'
                : barsCurrentlyHidden
                  ? 'Arată Filtre'
                  : 'Ascunde Filtre'
            }
            className={`mobile-bars-toggle-btn h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isActive
                ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300'
                : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        );
      })()}
      {activeTab === 'extrageri' && (
        <button
          type="button"
          onClick={() => setExtrageriViewMode(isRulerModeActive ? 'full' : 'ruler')}
          aria-pressed={isRulerModeActive}
          aria-label={
            isRulerModeActive
              ? 'Dezactivează modul Doar riglă și revino la Complet'
              : 'Activează modul Doar riglă'
          }
          title={
            isRulerModeActive
              ? 'Mod Doar riglă activ — apasă pentru Complet'
              : 'Comută la Doar riglă'
          }
          className={`h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
            isRulerModeActive
              ? 'border-sky-500 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30'
              : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
          }`}
        >
          <Rows3 className="w-4 h-4" />
        </button>
      )}
      <button
        type="button"
        onClick={() => setIsSettingsOpen(true)}
        aria-label="Deschide setările aplicației"
        title="Setări"
        className="h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Settings className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#eef2f7] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full h-[48px] md:h-16 overflow-x-clip bg-white/95 dark:bg-[#0b1220]/90 border-b border-slate-200/80 dark:border-slate-800/70 backdrop-blur-md">
        {activeTab === 'extrageri' && extrageriViewMode === 'ruler' ? (
          <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto h-full px-1.5 min-[390px]:px-2 sm:px-6 flex items-center gap-1.5 sm:gap-2">
            {/* Horizontally scrollable ruler controls */}
            <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain">
              <div className="flex items-center gap-1.5 w-max py-1">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500 pl-0.5 pr-0.5 whitespace-nowrap shrink-0">
                  Tip riglă
                </span>
                <button
                  type="button"
                  aria-pressed={rulerType === 'standard'}
                  onClick={() => setRulerType('standard')}
                  title="O singură riglă 1–50 cu golurile stânga/dreapta pe margini."
                  className={`h-[30px] md:h-[34px] px-2.5 rounded-lg border text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    rulerType === 'standard'
                      ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-[#26354f] dark:bg-[#1a253a] dark:text-slate-300 dark:hover:bg-[#22304a]'
                  }`}
                >
                  Standard (1–50)
                </button>
                <button
                  type="button"
                  aria-pressed={rulerType === 'split'}
                  onClick={() => setRulerType('split')}
                  title="Două rigle pe același rând (1–25 | 26–50), cu golurile interne la mijloc."
                  className={`h-[30px] md:h-[34px] px-2.5 rounded-lg border text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    rulerType === 'split'
                      ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-[#26354f] dark:bg-[#1a253a] dark:text-slate-300 dark:hover:bg-[#22304a]'
                  }`}
                >
                  2 grupe (1–25 | 26–50)
                </button>

                <span
                  aria-hidden="true"
                  className="w-[1px] h-5 bg-slate-300/90 dark:bg-[#2c3d5c] mx-0.5 shrink-0"
                />

                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500 pr-0.5 whitespace-nowrap shrink-0">
                  Numere
                </span>
                {RULER_NUMBER_BAR_OPTIONS.map(({ mode, label, title }) => {
                  const isActive = rulerNumbersMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={isActive}
                      title={title}
                      onClick={() => setRulerNumbersMode(mode)}
                      className={`h-[30px] md:h-[34px] px-2.5 rounded-lg border text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isActive
                          ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-[#26354f] dark:bg-[#1a253a] dark:text-slate-300 dark:hover:bg-[#22304a]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shared 4-button group pinned right, identical to the normal header bar */}
            {headerRightActions}
          </div>
        ) : (
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto h-full px-1.5 min-[390px]:px-2 sm:px-6 flex items-center justify-between gap-1 min-[390px]:gap-1.5 sm:gap-3 md:gap-4 lg:gap-8">
          <button
            type="button"
            onClick={handleGoHome}
            aria-label="Acasă — Reîncarcă pagina"
            title="Acasă"
            className="h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-blue-600 dark:text-sky-400 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>

          <nav
            aria-label="Navigație principală"
            className="hidden md:flex items-center gap-2.5 lg:gap-4 h-full min-w-0 overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain"
          >
            {DESKTOP_NAV_ITEMS.map(({ id, label }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabChange(id)}
                  className={`h-full inline-flex items-center text-[13px] lg:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-blue-600 dark:border-sky-400 dark:text-sky-400'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0 md:flex-initial flex items-center gap-1 sm:gap-1.5 md:gap-2">
            <div className="flex-1 min-w-0 md:flex-initial overflow-x-auto no-scrollbar touch-scroll-x">
              <div className="flex items-center gap-0.5 min-[390px]:gap-1 sm:gap-1.5 md:gap-2 w-max ml-auto">
                <PWAInstallButton />
                <OfflineIndicator />
                <button
                  type="button"
                  onClick={() => setIsAdvisorOpen(true)}
                  aria-label="Deschide Asistentul & Optimizatorul Local"
                  title="Asistent local"
                  className="h-[32px] w-[30px] min-[390px]:h-[34px] min-[390px]:w-[32px] sm:w-auto sm:px-2 md:w-[38px] md:px-0 lg:w-auto lg:px-2.5 md:h-auto md:min-h-[38px] md:py-1.5 rounded-lg md:rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-blue-600 dark:text-sky-400 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline md:hidden lg:inline text-slate-800 dark:text-slate-100">
                    Asistent
                  </span>
                </button>
                {(() => {
                  const isSimulating =
                    cutoffSlice.cutoffIndex > 0 && cutoffSlice.nextTargetDraw !== null;
                  const canSimulate = allDraws.length >= 2;
                  return (
                    <button
                      type="button"
                      disabled={!canSimulate}
                      onClick={() =>
                        handleSelectCutoffDate(isSimulating ? 'latest' : allDraws[1].date)
                      }
                      aria-pressed={isSimulating}
                      aria-label={
                        isSimulating
                          ? 'Dezactivează Simulare istorică și revino la Prezent'
                          : 'Activează Simulare istorică pe ultima extragere anterioară'
                      }
                      title={isSimulating ? 'Simulare ON' : 'Simulare OFF'}
                      className={`h-[32px] min-[390px]:h-[34px] px-1 min-[390px]:px-1.5 sm:px-2.5 md:h-auto md:min-h-[38px] md:px-2.5 md:py-1.5 rounded-lg md:rounded-xl border text-[10px] min-[390px]:text-[12px] sm:text-[13px] font-mono-num font-bold inline-flex items-center justify-center gap-0.5 min-[390px]:gap-1 sm:gap-1.5 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                        isSimulating
                          ? 'border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400/85 dark:bg-amber-950/55 dark:text-amber-300 dark:hover:bg-amber-950/75'
                          : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Clock className="w-3 h-3 min-[390px]:w-3.5 min-[390px]:h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      <span>
                        <span className="sm:hidden">Sim.</span>
                        <span className="hidden sm:inline">Simulare</span>{' '}
                        <span className="inline-block w-[3ch] text-center">
                          {isSimulating ? 'ON' : 'OFF'}
                        </span>
                      </span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={handleToggleFixMode}
                  aria-pressed={fixMode}
                  aria-label={
                    fixMode
                      ? 'Dezactivează modul Fix pe coloane și revino la Aleator'
                      : 'Activează modul Fix pe coloane și cifre exacte L4'
                  }
                  title={fixMode ? 'Fix ON (coloane)' : 'Fix OFF (aleator)'}
                  className={`h-[32px] min-[390px]:h-[34px] px-1 min-[390px]:px-1.5 sm:px-2.5 md:h-auto md:min-h-[38px] md:px-2.5 md:py-1.5 rounded-lg md:rounded-xl border text-[10px] min-[390px]:text-[12px] sm:text-[13px] font-mono-num font-bold inline-flex items-center justify-center gap-0.5 min-[390px]:gap-1 sm:gap-1.5 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer ${
                    fixMode
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950/80'
                      : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {fixMode ? (
                    <Pin className="w-3 h-3 min-[390px]:w-3.5 min-[390px]:h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  ) : (
                    <PinOff className="w-3 h-3 min-[390px]:w-3.5 min-[390px]:h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  )}
                  <span>
                    Fix{' '}
                    <span className="inline-block w-[3ch] text-center">
                      {fixMode ? 'ON' : 'OFF'}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomOn((z) => !z)}
                  aria-label={zoomOn ? 'Dezactivează zoom și revino la minimum' : 'Activează zoom pe mobil'}
                  title={zoomOn ? 'Zoom ON' : 'Zoom OFF'}
                  className={`h-[32px] min-[390px]:h-[34px] px-1 min-[390px]:px-1.5 sm:px-2.5 md:h-auto md:min-h-[38px] md:px-2.5 md:py-1.5 rounded-lg md:rounded-xl border text-[10px] min-[390px]:text-[12px] sm:text-[13px] font-mono-num font-bold inline-flex items-center justify-center gap-0.5 min-[390px]:gap-1 sm:gap-1.5 transition-[background-color,border-color,color] duration-[160ms] ease-out whitespace-nowrap shrink-0 cursor-pointer ${
                    zoomOn
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                      : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {zoomOn ? (
                    <ZoomIn className="w-3 h-3 min-[390px]:w-3.5 min-[390px]:h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  ) : (
                    <ZoomOut className="w-3 h-3 min-[390px]:w-3.5 min-[390px]:h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  )}
                  <span className="inline-block w-[3ch] text-center">
                    {zoomOn ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>
            {headerRightActions}
          </div>
        </div>
        )}
      </header>

      {/* Permanently Fixed History Selector Bar below Top Menu */}
      <CutoffSelectorBar
        allDraws={allDraws}
        cutoffIndex={cutoffSlice.cutoffIndex}
        cutoffDraw={cutoffSlice.cutoffDraw}
        nextTargetDraw={cutoffSlice.nextTargetDraw}
        scopedCount={scopedDraws.length}
        displayedStats={
          activeTab === 'extrageri'
            ? { shown: filteredDraws.length, total: scopedDraws.length }
            : null
        }
        onSelectCutoffDate={handleSelectCutoffDate}
      />

      {/* Main Content */}
      <main className="landscape-main-pad flex-1 w-full overflow-x-clip max-w-7xl 2xl:max-w-[1600px] mx-auto px-3 sm:px-6 pt-1 sm:pt-5 pb-24 md:pb-5">
        {activeTab === 'extrageri' && (
          <ExtrageriTab
            allDraws={scopedDraws}
            filteredDraws={filteredDraws}
            markedNumbers={markedNumbers}
            onClearMarkedNumbers={() => setMarkedNumbers([])}
            availableYears={availableYears}
            selectedYear={selectedYear}
            searchNumber={searchNumber}
            searchMatchMode={searchMatchMode}
            searchEuro={searchEuro}
            euroMatchMode={euroMatchMode}
            searchLine1={searchLine1}
            line1MatchMode={line1MatchMode}
            searchEuroLine1={searchEuroLine1}
            euroLine1MatchMode={euroLine1MatchMode}
            searchLine2={searchLine2}
            line2MatchMode={line2MatchMode}
            searchEuroLine2={searchEuroLine2}
            searchLine3={searchLine3}
            line3MatchMode={line3MatchMode}
            searchLine4={searchLine4}
            line4MatchMode={line4MatchMode}
            line4Exact={line4Exact}
            fixMode={fixMode}
            viewMode={extrageriViewMode}
            mobileSnap={mobileSnap}
            rulerType={rulerType}
            rulerShowMidline={rulerShowMidline}
            rulerNumbersMode={rulerNumbersMode}
            rulerMatrixCells={rulerMatrixCells}
            rulerEliminatedMode={rulerEliminatedMode}
            onChangeRulerEliminatedMode={setRulerEliminatedMode}
            rulerShowPI={rulerShowPI}
            stickyMainNumbers={stickyMainNumbers}
            posFilters={posFilters}
            headerFilters={headerFilters}
            advancedRules={advancedRules}
            blockGapFilters={blockGapFilters}
            savedNumberPresets={savedNumberPresets}
            isLoading={isLoading}
            onYearChange={setSelectedYear}
            onNumberChange={handleNumberChange}
            onEuroChange={handleEuroChange}
            onLine1Change={handleLine1Change}
            onEuroLine1Change={handleEuroLine1Change}
            onLine2Change={handleLine2Change}
            onEuroLine2Change={handleEuroLine2Change}
            onLine3Change={handleLine3Change}
            onLine4Change={handleLine4Change}
            onLine4ExactChange={setLine4Exact}
            searchAbs={searchAbs}
            absMatchMode={absMatchMode}
            absExact={absExact}
            onAbsChange={handleAbsChange}
            onAbsExactChange={setAbsExact}
            onToggleFixSlot={togglePositionalSlot}
            onClearPositionalField={clearPositionalField}
            onToggleFieldExact={handleToggleFieldExact}
            onHeaderFiltersChange={setHeaderFilters}
            onOpenNumbersModal={handleOpenNumbersModal}
            onOpenAdvancedModal={handleOpenAdvancedModal}
            onRemoveAdvancedRule={handleRemoveAdvancedRule}
            onToggleAdvancedExactRule={handleToggleAdvancedExactRule}
            onToggleBlockGapFilter={toggleBlockGapFilter}
            onClearBlockGapFilters={clearBlockGapFilters}
            onResetFilters={handleResetFilters}
          />
        )}

        {activeTab === 'reconstructie' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <ReconstructieTab
              config={generator2Config}
              onChangeConfig={handleChangeGenerator2Config}
              onOpenGenerator={() => handleTabChange('generator')}
              onOpenComparatie={() => handleTabChange('comparatie')}
            />
          </Suspense>
        )}

        {activeTab === 'generator' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <Generator2Tab
              allDraws={scopedDraws}
              cutoffDraw={cutoffSlice.cutoffDraw}
              nextTargetDraw={cutoffSlice.nextTargetDraw}
              totalDrawsCount={allDraws.length}
              config={generator2Config}
              generatedCombos={generatedCombos2}
              lockedIndices={lockedCombos2}
              statusMessage={gen2StatusMessage}
              isImpossible={gen2Impossible}
              unfilledCount={gen2UnfilledCount}
              hasActiveExtrageriFilters={hasActiveExtrageriFilters}
              onChangeConfig={handleChangeGenerator2Config}
              onClearLocks={handleClearGeneratorLocks}
              onClearCombos={handleClearGeneratedCombos}
              onResetAll={handleResetGeneratorAll}
              fixMode={fixMode}
              onOpenNumbersModal={handleOpenGen2NumbersModal}
              onOpenAdvancedModal={handleOpenGen2AdvancedModal}
              onOpenAdvisor={() => setIsAdvisorOpen(true)}
              onImportFromExtrageri={handleImportExtrageriToGen2}
              onSendToExtrageri={handleSendGen2ToExtrageri}
              onGenerate={(forceMode) => {
                if (isHuntingTarget) {
                  stopTargetHunt(true);
                } else if (
                  forceMode === 'target' ||
                  (forceMode !== 'normal' &&
                    autoStopOnTarget &&
                    cutoffSlice.nextTargetDraw)
                ) {
                  if (cutoffSlice.nextTargetDraw) {
                    if (!autoStopOnTarget) setAutoStopOnTarget(true);
                    startTargetHunt();
                  }
                } else if (generator2Config.generateMode === 'all') {
                  setLockedCombos2({});
                  runGenerator2WithDraws(generator2Config, scopedDraws);
                } else {
                  runGenerator2WithDraws(generator2Config, scopedDraws, lockedCombos2);
                }
              }}
              onToggleLock={handleToggleLock2}
              onRegenerateOne={handleRegenerateOne2}
              autoStopOnTarget={autoStopOnTarget}
              stopTargets={stopTargets}
              isHuntingTarget={isHuntingTarget}
              huntStats={huntStats}
              onToggleAutoStopOnTarget={(enabled) => {
                if (!enabled && isHuntingTarget) stopTargetHunt(true);
                setAutoStopOnTarget(enabled);
              }}
              onToggleStopTarget={handleToggleHuntTarget}
              onStartTargetHunt={startTargetHunt}
              onStopTargetHunt={() => stopTargetHunt(true)}
              revealTarget={genRevealTarget}
              onToggleRevealTarget={() => setGenRevealTarget((v) => !v)}
              isLiveCheckOpen={isLiveCheckOpen}
              liveMain={liveMain}
              liveEuro={liveEuro}
              livePasteText={livePasteText}
              liveViewFilter={liveViewFilter}
              onChangeLiveCheckOpen={setIsLiveCheckOpen}
              onChangeLiveMain={setLiveMain}
              onChangeLiveEuro={setLiveEuro}
              onChangeLivePasteText={setLivePasteText}
              onChangeLiveViewFilter={setLiveViewFilter}
              verifyView={genVerifyView}
              onChangeVerifyView={setGenVerifyView}
              samplingStats={gen2SamplingStats}
              backtestResult={backtestResult}
              isCalibratingBacktest={isCalibratingBacktest}
              onCalibrateFromBacktest={handleCalibrateFromBacktest}
              onOpenComparatie={() => handleTabChange('comparatie')}
              onOpenBacktest={() => handleTabChange('backtest')}
              savedJournalEntryForTarget={
                cutoffSlice.nextTargetDraw
                  ? simulationJournal.find(
                      (e) => e.targetDate === cutoffSlice.nextTargetDraw?.date
                    ) ?? null
                  : null
              }
              onSaveSimulationStep={handleSaveSimulationStep}
            />
          </Suspense>
        )}

        {activeTab === 'comparatie' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <ComparatieTab
              allDraws={allDraws}
              cutoffDraw={cutoffSlice.cutoffDraw}
              nextTargetDraw={cutoffSlice.nextTargetDraw}
              config={generator2Config}
              fixMode={fixMode}
              onChangeConfig={handleChangeGenerator2Config}
              onApplyRepeatAnchors={handleApplyAdvisorConfig}
              markedNumbers={markedNumbers}
              onClearMarkedNumbers={() => setMarkedNumbers([])}
            />
          </Suspense>
        )}

        {activeTab === 'matrice' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <MatriceTab
              scopedDraws={scopedDraws}
              cutoffDraw={cutoffSlice.cutoffDraw}
              nextTargetDraw={cutoffSlice.nextTargetDraw}
              totalDrawsCount={allDraws.length}
              revealTarget={matriceRevealTarget}
              onToggleRevealTarget={() => setMatriceRevealTarget((v) => !v)}
              onFilterByNumber={handleFilterFromMatrix}
              onSendToGenerator={handleSendToGenerator}
              onFilterByEuroNumber={handleFilterEuroFromMatrix}
              onSendEurosToGenerator={handleSendEurosToGenerator}
              onFilterByDigit={handleFilterByDigit}
              onSendDigitsToGenerator={handleSendDigitsToGenerator}
              onFilterByAbsValue={(va) => {
                setSearchAbs(String(va));
                setAbsMatchMode('all');
                setAbsExact(false);
                setActiveTab('extrageri');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSendAbsToGenerator={(absValues) => {
                const nextCfg = normalizeGenerator2Config({
                  ...generator2Config,
                  searchAbs: [...absValues].sort((a, b) => a - b).join(', '),
                  absMatchMode: 'all',
                  absExact: false,
                });
                setGenerator2Config(nextCfg);
                setLockedCombos2({});
                runGenerator2WithDraws(nextCfg, scopedDraws);
                setActiveTab('generator');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSendBundleToGenerator={handleSendBundleToGenerator}
              markedNumbers={markedNumbers}
              onMarkedNumbersChange={setMarkedNumbers}
            />
          </Suspense>
        )}

        {activeTab === 'backtest' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <BacktestTab
              allDraws={scopedDraws}
              cutoffDraw={cutoffSlice.cutoffDraw}
              nextTargetDraw={cutoffSlice.nextTargetDraw}
              config={generator2Config}
              isImpossible={gen2Impossible}
              btWindow={btWindow}
              btTicketsPerDraw={btTicketsPerDraw}
              isBacktesting={isBacktesting}
              backtestResult={backtestResult}
              onWindowChange={setBtWindow}
              onTicketsPerDrawChange={setBtTicketsPerDraw}
              onRunBacktest={handleRunBacktest}
              onChangeConfig={handleChangeGenerator2Config}
              onOpenNumbersModal={handleOpenGen2NumbersModal}
              onOpenAdvancedModal={handleOpenGen2AdvancedModal}
              onOpenGuide={() => handleTabChange('despre')}
              onOpenGenerator={() => handleTabChange('generator')}
              simulationJournal={simulationJournal}
              onJumpToCutoffDate={handleSelectCutoffDate}
              onDeleteJournalEntry={handleDeleteJournalEntry}
              onClearSimulationJournal={handleClearSimulationJournal}
              onIncludeNextTarget={
                cutoffSlice.nextTargetDraw
                  ? () =>
                      handleSelectCutoffDate(
                        cutoffSlice.cutoffIndex <= 1
                          ? 'latest'
                          : cutoffSlice.nextTargetDraw!.date
                      )
                  : undefined
              }
            />
          </Suspense>
        )}

        {activeTab === 'despre' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <DespreTab allDraws={scopedDraws} />
          </Suspense>
        )}

        {activeTab === 'json' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <JsonTab
              allDraws={allDraws}
              sourceLabel={sourceLabel}
              onReloadNetwork={() => loadDraws(true)}
              onImportDraws={handleImportDraws}
              onAddDraw={handleAddDraw}
              onSelectYear={handleSelectYearFromJson}
            />
          </Suspense>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone, horizontal scroll with all tabs) */}
      <nav
        aria-label="Meniu mobil"
        className="landscape-slim-nav md:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-white/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-[#26354f] shadow-[0_-2px_10px_rgba(15,23,42,0.05)] dark:shadow-none"
      >
        <div
          ref={bottomNavScrollRef}
          onScroll={updateBottomNavScrollState}
          onWheel={(e) => {
            const el = bottomNavScrollRef.current;
            if (!el || el.scrollWidth <= el.clientWidth) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              el.scrollLeft += e.deltaY;
            }
          }}
          className="w-full h-full flex flex-nowrap items-center overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain px-2"
        >
          {BOTTOM_NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  bottomNavRefs.current[id] = el;
                }}
                type="button"
                onClick={() => handleTabChange(id)}
                className={`min-h-[50px] flex-grow shrink-0 min-w-[64px] px-2.5 flex flex-col items-center justify-center gap-0.5 text-[10px] min-[390px]:text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-[20px] h-[20px]" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {bottomNavCanScrollLeft && (
          <button
            type="button"
            aria-label="Derulează meniul la stânga"
            onClick={() =>
              bottomNavScrollRef.current?.scrollBy({ left: -160, behavior: 'smooth' })
            }
            className="absolute left-0 top-0 bottom-0 w-7 bg-gradient-to-r from-white via-white/90 to-transparent dark:from-[#0b1220] dark:via-[#0b1220]/90 dark:to-transparent flex items-center justify-start pl-0.5 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
          </button>
        )}

        {bottomNavCanScrollRight && (
          <button
            type="button"
            aria-label="Derulează meniul la dreapta"
            onClick={() =>
              bottomNavScrollRef.current?.scrollBy({ left: 160, behavior: 'smooth' })
            }
            className="absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-white via-white/90 to-transparent dark:from-[#0b1220] dark:via-[#0b1220]/90 dark:to-transparent flex items-center justify-end pr-0.5 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </nav>

      {filterModalTarget !== null && (
        <Suspense fallback={null}>
          <AdvancedFiltersModal
            isOpen={filterModalTarget !== null}
            title={
              filterModalTarget === 'generator'
                ? 'Filtre Avansate Generator'
                : 'Filtre Avansate Extrageri'
            }
            initialRules={
              filterModalTarget === 'generator'
                ? generator2Config.advancedRules
                : advancedRules
            }
            allDraws={scopedDraws}
            selectedYear={filterModalTarget === 'generator' ? 'all' : selectedYear}
            searchNumber={
              filterModalTarget === 'generator'
                ? generator2Config.searchNumber
                : searchNumber
            }
            searchMatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.searchMatchMode
                : searchMatchMode
            }
            searchEuro={
              filterModalTarget === 'generator'
                ? generator2Config.searchEuro
                : searchEuro
            }
            euroMatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.euroMatchMode
                : euroMatchMode
            }
            searchLine1={
              filterModalTarget === 'generator'
                ? generator2Config.searchLine1
                : searchLine1
            }
            line1MatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.line1MatchMode
                : line1MatchMode
            }
            searchEuroLine1={
              filterModalTarget === 'generator'
                ? generator2Config.searchEuroLine1
                : searchEuroLine1
            }
            euroLine1MatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.euroLine1MatchMode
                : euroLine1MatchMode
            }
            searchLine2={
              filterModalTarget === 'generator'
                ? generator2Config.searchLine2
                : searchLine2
            }
            line2MatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.line2MatchMode
                : line2MatchMode
            }
            searchEuroLine2={
              filterModalTarget === 'generator'
                ? generator2Config.searchEuroLine2
                : searchEuroLine2
            }
            searchLine3={
              filterModalTarget === 'generator'
                ? generator2Config.searchLine3
                : searchLine3
            }
            line3MatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.line3MatchMode
                : line3MatchMode
            }
            searchLine4={
              filterModalTarget === 'generator'
                ? generator2Config.searchLine4
                : searchLine4
            }
            line4MatchMode={
              filterModalTarget === 'generator'
                ? generator2Config.line4MatchMode
                : line4MatchMode
            }
            line4Exact={
              filterModalTarget === 'generator'
                ? generator2Config.line4Exact
                : line4Exact
            }
            posFilters={
              filterModalTarget === 'generator'
                ? generator2Config.posFilters
                : posFilters
            }
            headerFilters={
              filterModalTarget === 'generator'
                ? generator2Config.headerFilters
                : headerFilters
            }
            savedFilterPresets={savedFilterPresets}
            onSaveFilterPreset={handleSaveFilterPreset}
            onDeleteFilterPreset={handleDeleteFilterPreset}
            onRenameFilterPreset={handleRenameFilterPreset}
            onClose={() => setFilterModalTarget(null)}
            onApply={(rules) => {
              if (filterModalTarget === 'generator') {
                handleChangeGenerator2Config({
                  ...generator2Config,
                  advancedRules: rules,
                });
              } else {
                setAdvancedRules(rules);
              }
            }}
          />
        </Suspense>
      )}

      {numbersModalTarget !== null && (() => {
        const isGeneratorNumbersModal = numbersModalTarget === 'generator';
        const seedFromExtrageri =
          isGeneratorNumbersModal && !hasGen2SelectorFilters && hasExtrageriSelectorFilters;
        const extrageriAdvCount = getActiveRuleEntries(advancedRules).length;
        const hasExtraExtrageriAdv =
          extrageriAdvCount > 0 &&
          JSON.stringify(normalizeAdvancedRules(advancedRules)) !==
            JSON.stringify(normalizeAdvancedRules(generator2Config.advancedRules));

        return (
          <Suspense fallback={null}>
            <NumbersSelectorModal
              isOpen={numbersModalTarget !== null}
              allDraws={scopedDraws}
              selectedYear={isGeneratorNumbersModal ? 'all' : selectedYear}
              fixMode={fixMode}
              onToggleFixMode={handleToggleFixMode}
              advancedRules={
                isGeneratorNumbersModal ? generator2Config.advancedRules : advancedRules
              }
              initialSearchNumber={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchNumber
                  : searchNumber
              }
              initialSearchMatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchMatchMode
                  : searchMatchMode
              }
              initialSearchEuro={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchEuro
                  : searchEuro
              }
              initialEuroMatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.euroMatchMode
                  : euroMatchMode
              }
              initialSearchLine1={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchLine1
                  : searchLine1
              }
              initialLine1MatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.line1MatchMode
                  : line1MatchMode
              }
              initialSearchEuroLine1={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchEuroLine1
                  : searchEuroLine1
              }
              initialEuroLine1MatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.euroLine1MatchMode
                  : euroLine1MatchMode
              }
              initialSearchLine2={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchLine2
                  : searchLine2
              }
              initialLine2MatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.line2MatchMode
                  : line2MatchMode
              }
              initialSearchEuroLine2={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchEuroLine2
                  : searchEuroLine2
              }
              initialSearchLine3={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchLine3
                  : searchLine3
              }
              initialLine3MatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.line3MatchMode
                  : line3MatchMode
              }
              initialSearchLine4={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.searchLine4
                  : searchLine4
              }
              initialLine4MatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.line4MatchMode
                  : line4MatchMode
              }
              initialLine4Exact={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.line4Exact
                  : line4Exact
              }
              initialSearchAbs={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? (generator2Config.searchAbs ?? '')
                  : searchAbs
              }
              initialAbsMatchMode={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? (generator2Config.absMatchMode ?? 'all')
                  : absMatchMode
              }
              initialAbsExact={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? Boolean(generator2Config.absExact)
                  : absExact
              }
              initialPosFilters={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.posFilters
                  : posFilters
              }
              initialHeaderFilters={
                isGeneratorNumbersModal && !seedFromExtrageri
                  ? generator2Config.headerFilters
                  : headerFilters
              }
              extrageriSync={
                isGeneratorNumbersModal && hasActiveExtrageriFilters
                  ? {
                      searchNumber,
                      searchMatchMode,
                      searchEuro,
                      euroMatchMode,
                      searchLine1,
                      line1MatchMode,
                      searchEuroLine1,
                      euroLine1MatchMode,
                      searchLine2,
                      line2MatchMode,
                      searchEuroLine2,
                      searchLine3,
                      line3MatchMode,
                      searchLine4,
                      line4MatchMode,
                      line4Exact,
                      searchAbs,
                      absMatchMode,
                      absExact,
                      posFilters,
                      headerFilters,
                      isPrepopulated: seedFromExtrageri,
                      hasExtraAdvancedRules: hasExtraExtrageriAdv,
                      onSyncAdvancedRulesFromExtrageri: hasExtraExtrageriAdv
                        ? () =>
                            handleChangeGenerator2Config({
                              ...generator2Config,
                              advancedRules: normalizeAdvancedRules(advancedRules),
                            })
                        : undefined,
                    }
                  : null
              }
              savedNumberPresets={savedNumberPresets}
              onSaveNumberPreset={handleSaveNumberPreset}
              onDeleteNumberPreset={handleDeleteNumberPreset}
              onRenameNumberPreset={handleRenameNumberPreset}
              onClose={() => setNumbersModalTarget(null)}
              onApply={(
                nextNum,
                nextNumMode,
                nextEuro,
                nextEuroMode,
                nextL1,
                nextL1Mode,
                nextEuroL1,
                nextEuroL1Mode,
                nextL2,
                nextL2Mode,
                nextEuroL2,
                nextL3,
                nextL3Mode,
                nextL4,
                nextL4Mode,
                nextHeader,
                nextPosFilters,
                nextL4Exact,
                nextAbsState
              ) => {
                if (isGeneratorNumbersModal) {
                  handleChangeGenerator2Config({
                    ...generator2Config,
                    searchNumber: nextNum,
                    searchMatchMode: nextNumMode,
                    searchEuro: nextEuro,
                    euroMatchMode: nextEuroMode,
                    searchLine1: nextL1,
                    line1MatchMode: nextL1Mode,
                    searchEuroLine1: nextEuroL1,
                    euroLine1MatchMode: nextEuroL1Mode,
                    searchLine2: nextL2,
                    line2MatchMode: nextL2Mode,
                    searchEuroLine2: nextEuroL2,
                    searchLine3: nextL3,
                    line3MatchMode: nextL3Mode,
                    searchLine4: nextL4,
                    line4MatchMode: nextL4Mode,
                    line4Exact: nextL4Exact,
                    ...(nextAbsState
                      ? {
                          searchAbs: nextAbsState.searchAbs,
                          absMatchMode: nextAbsState.absMatchMode,
                          absExact: nextAbsState.absExact,
                        }
                      : {}),
                    posFilters: normalizePositionalFilters(nextPosFilters),
                    headerFilters: nextHeader,
                  });
                } else {
                  handleApplyNumbersSelection(
                    nextNum,
                    nextNumMode,
                    nextEuro,
                    nextEuroMode,
                    nextL1,
                    nextL1Mode,
                    nextEuroL1,
                    nextEuroL1Mode,
                    nextL2,
                    nextL2Mode,
                    nextEuroL2,
                    nextL3,
                    nextL3Mode,
                    nextL4,
                    nextL4Mode,
                    nextHeader,
                    nextPosFilters,
                    nextL4Exact
                  );
                  if (nextAbsState) {
                    setSearchAbs(nextAbsState.searchAbs);
                    setAbsMatchMode(nextAbsState.absMatchMode);
                    setAbsExact(nextAbsState.absExact);
                  }
                }
              }}
            />
          </Suspense>
        );
      })()}
      {isAdvisorOpen && (
        <Suspense fallback={null}>
          <LocalAdvisorModal
            isOpen={isAdvisorOpen}
            activeTab={activeTab}
            allDraws={allDraws}
            cutoffIndex={cutoffSlice.cutoffIndex}
            scopedDraws={scopedDraws}
            currentConfig={generator2Config}
            isImpossible={gen2Impossible}
            cutoffDraw={cutoffSlice.cutoffDraw}
            nextTargetDraw={cutoffSlice.nextTargetDraw}
            generatedCombos={generatedCombos2}
            liveMain={liveMain}
            liveEuro={liveEuro}
            revealTarget={genRevealTarget}
            filteredDrawsCount={filteredDraws.length}
            gen2StatusMessage={gen2StatusMessage}
            simulationJournal={simulationJournal}
            onClose={() => setIsAdvisorOpen(false)}
            onApplyConfig={handleApplyAdvisorConfig}
            onSelectCutoffDate={handleSelectCutoffDate}
            onNavigateTab={handleTabChange}
            onOpenGeneratorFilters={handleOpenGen2AdvancedModal}
            onOpenGeneratorNumbers={handleOpenGen2NumbersModal}
            onUpdateConfigKeepOpen={(nextCfg) => {
              const normalized = normalizeGenerator2Config(nextCfg);
              if (hasActivePositionalFilters(normalized.posFilters)) {
                setFixMode(true);
              }
              setGenerator2Config(normalized);
              setLockedCombos2({});
              setGen2Impossible(false);
            }}
            onSaveSimulationStep={handleSaveSimulationStep}
          />
        </Suspense>
      )}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        activeAppTab={activeTab}
        extrageriViewMode={extrageriViewMode}
        onChangeExtrageriViewMode={setExtrageriViewMode}
        rulerType={rulerType}
        onChangeRulerType={setRulerType}
        rulerShowMidline={rulerShowMidline}
        onToggleRulerMidline={() => setRulerShowMidline((v) => !v)}
        rulerNumbersMode={rulerNumbersMode}
        onChangeRulerNumbersMode={setRulerNumbersMode}
        rulerMatrixCells={rulerMatrixCells}
        onChangeRulerMatrixCells={setRulerMatrixCells}
        rulerEliminatedMode={rulerEliminatedMode}
        onChangeRulerEliminatedMode={setRulerEliminatedMode}
        rulerShowPI={rulerShowPI}
        onToggleRulerPI={() => setRulerShowPI((v) => !v)}
        stickyMainNumbers={stickyMainNumbers}
        onToggleStickyMainNumbers={() => setStickyMainNumbers((v) => !v)}
        hideBarsLandscape={hideBarsLandscape}
        onToggleHideBarsLandscape={() => {
          setHideBarsLandscape((v) => !v);
          setShowLandscapeBarsTemp(false);
        }}
        mobileSnap={mobileSnap}
        onToggleMobileSnap={() => setMobileSnap((v) => !v)}
        theme={theme}
        onChangeTheme={setTheme}
        fixMode={fixMode}
        onToggleFixMode={handleToggleFixMode}
        zoomOn={zoomOn}
        onToggleZoom={() => setZoomOn((z) => !z)}
      />
    </div>
  );
}
