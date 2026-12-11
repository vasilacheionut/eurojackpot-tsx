import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  Grid3X3,
  BookOpen,
  Database,
  Sun,
  Moon,
  ZoomIn,
  ZoomOut,
  Home,
  Wand2,
} from 'lucide-react';
import type {
  AdvancedFilterRules,
  Draw,
  Generator2Config,
  GeneratorConfig,
  HeaderQuickFilters,
  SavedFilterPreset,
  SavedGeneratorFilterPreset,
  SavedNumberListPreset,
  TabId,
} from './types/eurojackpot';
import {
  applyGeneratorFilterRules,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_GENERATOR_CONFIG,
  formatPresetDefaultName,
  generateCombinations,
  getActiveRuleEntries,
  hasActiveHeaderQuickFilters,
  normalizeAdvancedRules,
  normalizeGeneratorConfig,
  normalizeHeaderQuickFilters,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from './utils/eurojackpotMath';
import {
  DEFAULT_GENERATOR2_CONFIG,
  generateCombinationsV2,
  normalizeGenerator2Config,
} from './utils/generator2Solver';
import {
  loadSavedFilterPresets,
  loadSavedGeneratorFilterPresets,
  loadSavedNumberPresets,
} from './utils/presetStorage';
import { useExtrageriFilters } from './hooks/useExtrageriFilters';
import { ExtrageriTab } from './components/ExtrageriTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const GeneratorTab = React.lazy(() =>
  import('./components/GeneratorTab').then((m) => ({ default: m.GeneratorTab }))
);
const Generator2Tab = React.lazy(() =>
  import('./components/Generator2Tab').then((m) => ({ default: m.Generator2Tab }))
);
const MatriceTab = React.lazy(() =>
  import('./components/MatriceTab').then((m) => ({ default: m.MatriceTab }))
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

const STORAGE_KEY_DRAWS = 'ej_draws_cache_v14';
const STORAGE_KEY_DRAWS_CUSTOM = 'ej_draws_custom_v14';
const STORAGE_KEY_THEME = 'ej_theme_v14';
const STORAGE_KEY_ZOOM = 'ej_zoom_v14';
const STORAGE_KEY_GENERATOR = 'ej_generator_state_v14';
const STORAGE_KEY_GENERATOR2 = 'ej_generator2_state_v14';
const STORAGE_KEY_GENERATOR_FILTER_PRESETS = 'ej_generator_filter_presets_v14';
const STORAGE_KEY_NUMBER_PRESETS = 'ej_number_presets_v14';
const STORAGE_KEY_FILTER_PRESETS = 'ej_filter_presets_v14';
const DRAWS_URL = `${import.meta.env.BASE_URL}draws.json`;
const FALLBACK_DRAWS_URL = `${import.meta.env.BASE_URL}assets/aistudio/draws_f5e0ca9e.json`;

function parseDrawTimestamp(dateStr: string): number {
  const [dd, mm, yyyy] = dateStr.split('.').map(Number);
  return Date.UTC(yyyy, mm - 1, dd);
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel?: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'extrageri', label: 'Extrageri', Icon: CalendarDays },
  { id: 'generator', label: 'Generator', Icon: Sparkles },
  { id: 'generator2', label: 'Generator 2', mobileLabel: 'Gen 2', Icon: Wand2 },
  { id: 'matrice', label: 'Matrice', Icon: Grid3X3 },
  { id: 'despre', label: 'Despre', Icon: BookOpen },
  { id: 'json', label: 'JSON', Icon: Database },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('extrageri');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [zoomOn, setZoomOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_ZOOM) === 'on';
    } catch {
      return false;
    }
  });

  const [allDraws, setAllDraws] = useState<Draw[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sourceLabel, setSourceLabel] = useState('Se încarcă draws.json...');

  const {
    selectedYear,
    setSelectedYear,
    searchNumber,
    setSearchNumber,
    searchMatchMode,
    searchEuro,
    setSearchEuro,
    euroMatchMode,
    setEuroMatchMode,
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
    headerFilters,
    setHeaderFilters,
    advancedRules,
    setAdvancedRules,
    filteredDraws,
    handleNumberChange,
    handleEuroChange,
    handleLine1Change,
    handleEuroLine1Change,
    handleLine2Change,
    handleEuroLine2Change,
    handleLine3Change,
    handleLine4Change,
    handleApplyNumbersSelection,
    handleResetFilters,
  } = useExtrageriFilters(allDraws);

  const [filterModalTarget, setFilterModalTarget] = useState<'extrageri' | 'generator2' | null>(null);
  const [numbersModalTarget, setNumbersModalTarget] = useState<'extrageri' | 'generator2' | null>(null);

  const [savedNumberPresets, setSavedNumberPresets] = useState<SavedNumberListPreset[]>(
    () => loadSavedNumberPresets(STORAGE_KEY_NUMBER_PRESETS)
  );
  const [savedFilterPresets, setSavedFilterPresets] = useState<SavedFilterPreset[]>(
    () => loadSavedFilterPresets(STORAGE_KEY_FILTER_PRESETS)
  );

  const [generatorConfig, setGeneratorConfig] = useState<GeneratorConfig>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_GENERATOR) || '{}');
      return normalizeGeneratorConfig(saved);
    } catch {
      return DEFAULT_GENERATOR_CONFIG;
    }
  });
  const [savedGeneratorFilterPresets, setSavedGeneratorFilterPresets] = useState<
    SavedGeneratorFilterPreset[]
  >(() => loadSavedGeneratorFilterPresets(STORAGE_KEY_GENERATOR_FILTER_PRESETS));
  const [generatedCombos, setGeneratedCombos] = useState<Draw[]>([]);
  const [lockedCombos, setLockedCombos] = useState<Record<number, Draw>>({});
  const [genStatusMessage, setGenStatusMessage] = useState('');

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

  // Persist generator configs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GENERATOR, JSON.stringify(generatorConfig));
    } catch {
      // ignore
    }
  }, [generatorConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GENERATOR2, JSON.stringify(generator2Config));
    } catch {
      // ignore
    }
  }, [generator2Config]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_GENERATOR_FILTER_PRESETS,
        JSON.stringify(savedGeneratorFilterPresets)
      );
    } catch {
      // ignore
    }
  }, [savedGeneratorFilterPresets]);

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



  const handleSaveGeneratorFilterPreset = useCallback(
    (rawName: string, cfg: GeneratorConfig) => {
      const now = new Date();
      const trimmed = rawName.trim();
      const name = trimmed || formatPresetDefaultName(now);
      const entry: SavedGeneratorFilterPreset = {
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        createdAt: now.toISOString(),
        config: applyGeneratorFilterRules(
          DEFAULT_GENERATOR_CONFIG,
          normalizeGeneratorConfig(cfg)
        ),
      };
      setSavedGeneratorFilterPresets((prev) => [entry, ...prev]);
    },
    []
  );

  const handleDeleteGeneratorFilterPreset = useCallback((id: string) => {
    setSavedGeneratorFilterPresets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleRenameGeneratorFilterPreset = useCallback(
    (id: string, rawName: string) => {
      const trimmed = rawName.trim();
      const nextName = trimmed || formatPresetDefaultName();
      setSavedGeneratorFilterPresets((prev) =>
        prev.map((item) => (item.id === id ? { ...item, name: nextName } : item))
      );
    },
    []
  );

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
      overrideHeaderFilters?: HeaderQuickFilters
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
      if (
        numbers.length === 0 &&
        euroNumbers.length === 0 &&
        line1Diffs.length === 0 &&
        euroLine1Diffs.length === 0 &&
        line2Diffs.length === 0 &&
        euroLine2Diffs.length === 0 &&
        line3Diffs.length === 0 &&
        line4Digits.length === 0 &&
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
      headerFilters,
    ]
  );

  const handleLoadGeneratorNumberPreset = useCallback(
    (preset: SavedNumberListPreset) => {
      setGeneratorConfig((prev) => ({
        ...prev,
        poolText: preset.numbers.join(', '),
        euroPoolText: (preset.euroNumbers ?? []).join(', '),
      }));
    },
    []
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

  const runGeneratorWithDraws = useCallback(
    (cfg: GeneratorConfig, drawsData: Draw[], lockedMap?: Record<number, Draw>) => {
      const {
        combos,
        poolCount,
        fixedCount,
        euroPoolCount,
        euroFixedCount,
        relaxedCount,
      } = generateCombinations(cfg, drawsData, lockedMap);
      setGeneratedCombos(combos);
      const poolNote =
        poolCount > 0
          ? ` · Bază: ${poolCount} nr.`
          : fixedCount > 0
          ? ` · Fixe: ${fixedCount} nr.`
          : '';
      const euroNote =
        euroPoolCount > 0
          ? ` · Bază Euro: ${euroPoolCount}`
          : euroFixedCount > 0
          ? ` · Euro fix: ${euroFixedCount}`
          : '';
      const relaxedNote =
        relaxedCount > 0
          ? ` · ${relaxedCount} variantă relaxată (tipar imposibil strict)`
          : '';
      setGenStatusMessage(
        `${combos.length} variante${poolNote}${euroNote} · Fără duplicate din istoric${relaxedNote}`
      );
    },
    []
  );

  const runGenerator2WithDraws = useCallback(
    (cfg: Generator2Config, drawsData: Draw[], lockedMap?: Record<number, Draw>) => {
      const { combos, impossible, unfilledCount } = generateCombinationsV2(
        cfg,
        drawsData,
        lockedMap
      );
      setGeneratedCombos2(combos);
      setGen2Impossible(impossible);
      setGen2UnfilledCount(unfilledCount);
      setGen2StatusMessage(
        `${combos.length} variante · Fără duplicate din istoric · Reguli respectate strict`
      );
    },
    []
  );

  const handleChangeGenerator2Config = useCallback((next: Generator2Config) => {
    setGenerator2Config(next);
    setLockedCombos2((prev) => {
      const pruned: Record<number, Draw> = {};
      for (const [k, v] of Object.entries(prev)) {
        const idx = Number(k);
        if (idx < next.count) pruned[idx] = v;
      }
      return pruned;
    });
  }, []);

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

  const handleRegenerateOne2 = useCallback(
    (index: number) => {
      if (lockedCombos2[index]) return;
      const keepMap: Record<number, Draw> = {};
      generatedCombos2.forEach((combo, idx) => {
        if (idx !== index) keepMap[idx] = combo;
      });
      runGenerator2WithDraws(generator2Config, allDraws, keepMap);
    },
    [lockedCombos2, generatedCombos2, generator2Config, allDraws, runGenerator2WithDraws]
  );

  const hasActiveExtrageriFilters = useMemo(
    () =>
      searchNumber.trim() !== '' ||
      searchEuro.trim() !== '' ||
      searchLine1.trim() !== '' ||
      searchEuroLine1.trim() !== '' ||
      searchLine2.trim() !== '' ||
      searchEuroLine2.trim() !== '' ||
      searchLine3.trim() !== '' ||
      searchLine4.trim() !== '' ||
      hasActiveHeaderQuickFilters(headerFilters) ||
      getActiveRuleEntries(advancedRules).length > 0,
    [
      searchNumber,
      searchEuro,
      searchLine1,
      searchEuroLine1,
      searchLine2,
      searchEuroLine2,
      searchLine3,
      searchLine4,
      headerFilters,
      advancedRules,
    ]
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
      headerFilters,
      advancedRules,
    });
    setGenerator2Config(nextCfg);
    setLockedCombos2({});
    runGenerator2WithDraws(nextCfg, allDraws);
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
    headerFilters,
    advancedRules,
    allDraws,
    runGenerator2WithDraws,
  ]);

  const handleChangeGeneratorConfig = useCallback((next: GeneratorConfig) => {
    setGeneratorConfig(next);
    setLockedCombos((prev) => {
      const pruned: Record<number, Draw> = {};
      for (const [k, v] of Object.entries(prev)) {
        const idx = Number(k);
        if (idx < next.count) pruned[idx] = v;
      }
      return pruned;
    });
  }, []);

  const handleToggleLock = useCallback(
    (index: number) => {
      setLockedCombos((prev) => {
        const next = { ...prev };
        if (next[index]) {
          delete next[index];
        } else if (generatedCombos[index]) {
          next[index] = generatedCombos[index];
        }
        return next;
      });
    },
    [generatedCombos]
  );

  const handleRegenerateOne = useCallback(
    (index: number) => {
      if (lockedCombos[index]) return;
      const keepMap: Record<number, Draw> = {};
      generatedCombos.forEach((combo, idx) => {
        if (idx !== index) keepMap[idx] = combo;
      });
      runGeneratorWithDraws(generatorConfig, allDraws, keepMap);
    },
    [lockedCombos, generatedCombos, generatorConfig, allDraws, runGeneratorWithDraws]
  );

  const loadDraws = useCallback(
    async (forceNetwork = false) => {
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
                runGeneratorWithDraws(generatorConfig, draws);
                runGenerator2WithDraws(generator2Config, draws);
                return;
              }
            }
          } catch {
            // ignore and fall back to network fetch
          }
        }

        const fetchOpts = forceNetwork ? { cache: 'reload' as RequestCache } : undefined;
        let res = await fetch(DRAWS_URL, fetchOpts);
        if (!res.ok) {
          res = await fetch(FALLBACK_DRAWS_URL, fetchOpts);
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const draws: Draw[] = Array.isArray(data.draws) ? data.draws : [];
        setAllDraws(draws);
        setSourceLabel(
          `Sursă activă: draws.json (${draws.length} extrageri salvate offline în localStorage)`
        );
        try {
          localStorage.setItem(STORAGE_KEY_DRAWS, JSON.stringify(draws));
          localStorage.removeItem(STORAGE_KEY_DRAWS_CUSTOM);
        } catch {
          // ignore quota error
        }
        runGeneratorWithDraws(generatorConfig, draws);
        runGenerator2WithDraws(generator2Config, draws);
      } catch (err) {
        try {
          const cached = localStorage.getItem(STORAGE_KEY_DRAWS);
          if (cached) {
            const draws: Draw[] = JSON.parse(cached);
            setAllDraws(draws);
            setSourceLabel(
              `Mod offline: încărcat din localStorage (${draws.length} extrageri)`
            );
            runGeneratorWithDraws(generatorConfig, draws);
            runGenerator2WithDraws(generator2Config, draws);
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
    return Array.from(new Set(allDraws.map((d) => d.year))).sort((a, b) => b - a);
  }, [allDraws]);

  const handleOpenNumbersModal = useCallback(() => setNumbersModalTarget('extrageri'), []);
  const handleOpenAdvancedModal = useCallback(() => setFilterModalTarget('extrageri'), []);
  const handleOpenGen2NumbersModal = useCallback(() => setNumbersModalTarget('generator2'), []);
  const handleOpenGen2AdvancedModal = useCallback(() => setFilterModalTarget('generator2'), []);
  const handleRemoveAdvancedRule = useCallback(
    (key: keyof AdvancedFilterRules) =>
      setAdvancedRules((prev) => ({
        ...prev,
        [key]: { ...DEFAULT_ADVANCED_RULES[key] },
      })),
    [setAdvancedRules]
  );

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    window.location.reload();
  };

  const handleFilterFromMatrix = (num: number) => {
    setSearchNumber(String(num));
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterEuroFromMatrix = (num: number) => {
    setSearchEuro(String(num));
    setEuroMatchMode('all');
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterByDigit = (digit: number) => {
    setAdvancedRules((prev) => ({
      ...prev,
      containsDigit: { op: '=', val: String(digit) },
    }));
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToGenerator = (nums: number[]) => {
    const nextConfig: GeneratorConfig = {
      ...generatorConfig,
      poolText: [...nums].sort((a, b) => a - b).join(', '),
    };
    setGeneratorConfig(nextConfig);
    setLockedCombos({});
    runGeneratorWithDraws(nextConfig, allDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendEurosToGenerator = (euros: number[]) => {
    const nextConfig: GeneratorConfig = {
      ...generatorConfig,
      euroPoolText: [...euros].sort((a, b) => a - b).join(', '),
    };
    setGeneratorConfig(nextConfig);
    setLockedCombos({});
    runGeneratorWithDraws(nextConfig, allDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendDigitsToGenerator = (
    requiredDigits: number[],
    excludedDigits: number[]
  ) => {
    const nextConfig: GeneratorConfig = {
      ...generatorConfig,
      requiredDigits: [...requiredDigits].sort((a, b) => a - b),
      excludedDigits: [...excludedDigits].sort((a, b) => a - b),
      digitRules: {},
    };
    setGeneratorConfig(nextConfig);
    setLockedCombos({});
    runGeneratorWithDraws(nextConfig, allDraws);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportDraws = (draws: Draw[], fileName: string) => {
    setAllDraws(draws);
    setSourceLabel(`Importat local: ${draws.length} extrageri (${fileName})`);
    try {
      localStorage.setItem(STORAGE_KEY_DRAWS, JSON.stringify(draws));
      localStorage.setItem(STORAGE_KEY_DRAWS_CUSTOM, '1');
    } catch {
      // ignore
    }
    runGeneratorWithDraws(generatorConfig, draws);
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
    runGeneratorWithDraws(generatorConfig, nextDraws, lockedCombos);
    runGenerator2WithDraws(generator2Config, nextDraws, lockedCombos2);
  };

  const handleSelectYearFromJson = (year: string) => {
    setSelectedYear(year);
    setActiveTab('extrageri');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const matrixScopeLabel =
    selectedYear === 'all'
      ? `Toate (${filteredDraws.length})`
      : `Anul ${selectedYear} (${filteredDraws.length})`;

  return (
    <div className="min-h-screen flex flex-col bg-[#eef2f7] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
      {/* Top Bar (3-zone contract: Wordmark — Single-line Nav — Primary utility action) */}
      <header className="sticky top-0 z-30 h-[48px] md:h-16 bg-white/95 dark:bg-[#0b1220]/90 border-b border-slate-200/80 dark:border-transparent backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3 md:gap-8">
          <button
            type="button"
            onClick={handleGoHome}
            aria-label="Acasă — Reîncarcă pagina"
            title="Acasă — Reîncarcă pagina"
            className="h-[34px] w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-blue-600 dark:text-sky-400 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>

          <nav
            aria-label="Navigație principală"
            className="hidden md:flex items-center gap-6 h-full"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabChange(id)}
                  className={`h-full inline-flex items-center text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton />
            <OfflineIndicator />
            <button
              type="button"
              onClick={() => setZoomOn((z) => !z)}
              aria-label={zoomOn ? 'Dezactivează zoom și revino la minim' : 'Activează zoom pe mobil'}
              title={zoomOn ? 'Zoom: ON (gesturi active)' : 'Zoom: OFF (minim 1×)'}
              className={`h-[34px] px-2.5 md:h-auto md:min-h-[38px] md:px-2.5 md:py-1.5 rounded-lg md:rounded-xl border text-[13px] font-mono-num font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                zoomOn
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                  : 'border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200'
              }`}
            >
              {zoomOn ? (
                <ZoomIn className="w-4 h-4 shrink-0" />
              ) : (
                <ZoomOut className="w-4 h-4 shrink-0" />
              )}
              <span className="inline-block w-[3ch] text-center">
                {zoomOn ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Comută la tema luminoasă' : 'Comută la tema întunecată'}
              title={theme === 'dark' ? 'Tema luminoasă' : 'Tema întunecată'}
              className="h-[34px] w-[34px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#243451] text-slate-800 dark:text-slate-100 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5 pb-24 md:pb-10">
        {activeTab === 'extrageri' && (
          <ExtrageriTab
            allDraws={allDraws}
            filteredDraws={filteredDraws}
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
            headerFilters={headerFilters}
            advancedRules={advancedRules}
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
            onHeaderFiltersChange={setHeaderFilters}
            onOpenNumbersModal={handleOpenNumbersModal}
            onOpenAdvancedModal={handleOpenAdvancedModal}
            onRemoveAdvancedRule={handleRemoveAdvancedRule}
            onResetFilters={handleResetFilters}
          />
        )}

        {activeTab === 'generator' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <GeneratorTab
              allDraws={allDraws}
              config={generatorConfig}
              savedNumberPresets={savedNumberPresets}
              savedFilterPresets={savedGeneratorFilterPresets}
              generatedCombos={generatedCombos}
              lockedIndices={lockedCombos}
              statusMessage={genStatusMessage}
              onChangeConfig={handleChangeGeneratorConfig}
              onSaveNumberPreset={handleSaveNumberPreset}
              onLoadNumberPreset={handleLoadGeneratorNumberPreset}
              onDeleteNumberPreset={handleDeleteNumberPreset}
              onRenameNumberPreset={handleRenameNumberPreset}
              onSaveFilterPreset={handleSaveGeneratorFilterPreset}
              onDeleteFilterPreset={handleDeleteGeneratorFilterPreset}
              onRenameFilterPreset={handleRenameGeneratorFilterPreset}
              onGenerate={() =>
                runGeneratorWithDraws(generatorConfig, allDraws, lockedCombos)
              }
              onToggleLock={handleToggleLock}
              onRegenerateOne={handleRegenerateOne}
            />
          </Suspense>
        )}

        {activeTab === 'generator2' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <Generator2Tab
              allDraws={allDraws}
              config={generator2Config}
              generatedCombos={generatedCombos2}
              lockedIndices={lockedCombos2}
              statusMessage={gen2StatusMessage}
              isImpossible={gen2Impossible}
              unfilledCount={gen2UnfilledCount}
              hasActiveExtrageriFilters={hasActiveExtrageriFilters}
              onChangeConfig={handleChangeGenerator2Config}
              onOpenNumbersModal={handleOpenGen2NumbersModal}
              onOpenAdvancedModal={handleOpenGen2AdvancedModal}
              onImportFromExtrageri={handleImportExtrageriToGen2}
              onGenerate={() =>
                runGenerator2WithDraws(generator2Config, allDraws, lockedCombos2)
              }
              onToggleLock={handleToggleLock2}
              onRegenerateOne={handleRegenerateOne2}
            />
          </Suspense>
        )}

        {activeTab === 'matrice' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <MatriceTab
              filteredDraws={filteredDraws}
              scopeLabel={matrixScopeLabel}
              onFilterByNumber={handleFilterFromMatrix}
              onSendToGenerator={handleSendToGenerator}
              onFilterByEuroNumber={handleFilterEuroFromMatrix}
              onSendEurosToGenerator={handleSendEurosToGenerator}
              onFilterByDigit={handleFilterByDigit}
              onSendDigitsToGenerator={handleSendDigitsToGenerator}
            />
          </Suspense>
        )}

        {activeTab === 'despre' && (
          <Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>
            <DespreTab allDraws={allDraws} />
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

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Meniu mobil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-white/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-[#26354f] shadow-[0_-2px_10px_rgba(15,23,42,0.05)] dark:shadow-none grid grid-cols-6 items-center"
      >
        {NAV_ITEMS.map(({ id, label, mobileLabel, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTabChange(id)}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-[11px] min-[375px]:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'text-blue-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" />
              <span>{mobileLabel ?? label}</span>
            </button>
          );
        })}
      </nav>

      {filterModalTarget !== null && (
        <Suspense fallback={null}>
          <AdvancedFiltersModal
            isOpen={filterModalTarget !== null}
            initialRules={
              filterModalTarget === 'generator2'
                ? generator2Config.advancedRules
                : advancedRules
            }
            allDraws={allDraws}
            selectedYear={filterModalTarget === 'generator2' ? 'all' : selectedYear}
            searchNumber={
              filterModalTarget === 'generator2'
                ? generator2Config.searchNumber
                : searchNumber
            }
            searchMatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.searchMatchMode
                : searchMatchMode
            }
            searchEuro={
              filterModalTarget === 'generator2'
                ? generator2Config.searchEuro
                : searchEuro
            }
            euroMatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.euroMatchMode
                : euroMatchMode
            }
            searchLine1={
              filterModalTarget === 'generator2'
                ? generator2Config.searchLine1
                : searchLine1
            }
            line1MatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.line1MatchMode
                : line1MatchMode
            }
            searchEuroLine1={
              filterModalTarget === 'generator2'
                ? generator2Config.searchEuroLine1
                : searchEuroLine1
            }
            euroLine1MatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.euroLine1MatchMode
                : euroLine1MatchMode
            }
            searchLine2={
              filterModalTarget === 'generator2'
                ? generator2Config.searchLine2
                : searchLine2
            }
            line2MatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.line2MatchMode
                : line2MatchMode
            }
            searchEuroLine2={
              filterModalTarget === 'generator2'
                ? generator2Config.searchEuroLine2
                : searchEuroLine2
            }
            searchLine3={
              filterModalTarget === 'generator2'
                ? generator2Config.searchLine3
                : searchLine3
            }
            line3MatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.line3MatchMode
                : line3MatchMode
            }
            searchLine4={
              filterModalTarget === 'generator2'
                ? generator2Config.searchLine4
                : searchLine4
            }
            line4MatchMode={
              filterModalTarget === 'generator2'
                ? generator2Config.line4MatchMode
                : line4MatchMode
            }
            headerFilters={
              filterModalTarget === 'generator2'
                ? generator2Config.headerFilters
                : headerFilters
            }
            savedFilterPresets={savedFilterPresets}
            onSaveFilterPreset={handleSaveFilterPreset}
            onDeleteFilterPreset={handleDeleteFilterPreset}
            onRenameFilterPreset={handleRenameFilterPreset}
            onClose={() => setFilterModalTarget(null)}
            onApply={(rules) => {
              if (filterModalTarget === 'generator2') {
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

      {numbersModalTarget !== null && (
        <Suspense fallback={null}>
          <NumbersSelectorModal
            isOpen={numbersModalTarget !== null}
            allDraws={allDraws}
            selectedYear={numbersModalTarget === 'generator2' ? 'all' : selectedYear}
            advancedRules={
              numbersModalTarget === 'generator2'
                ? generator2Config.advancedRules
                : advancedRules
            }
            initialSearchNumber={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchNumber
                : searchNumber
            }
            initialSearchMatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchMatchMode
                : searchMatchMode
            }
            initialSearchEuro={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchEuro
                : searchEuro
            }
            initialEuroMatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.euroMatchMode
                : euroMatchMode
            }
            initialSearchLine1={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchLine1
                : searchLine1
            }
            initialLine1MatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.line1MatchMode
                : line1MatchMode
            }
            initialSearchEuroLine1={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchEuroLine1
                : searchEuroLine1
            }
            initialEuroLine1MatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.euroLine1MatchMode
                : euroLine1MatchMode
            }
            initialSearchLine2={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchLine2
                : searchLine2
            }
            initialLine2MatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.line2MatchMode
                : line2MatchMode
            }
            initialSearchEuroLine2={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchEuroLine2
                : searchEuroLine2
            }
            initialSearchLine3={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchLine3
                : searchLine3
            }
            initialLine3MatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.line3MatchMode
                : line3MatchMode
            }
            initialSearchLine4={
              numbersModalTarget === 'generator2'
                ? generator2Config.searchLine4
                : searchLine4
            }
            initialLine4MatchMode={
              numbersModalTarget === 'generator2'
                ? generator2Config.line4MatchMode
                : line4MatchMode
            }
            initialHeaderFilters={
              numbersModalTarget === 'generator2'
                ? generator2Config.headerFilters
                : headerFilters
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
              nextHeader
            ) => {
              if (numbersModalTarget === 'generator2') {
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
                  nextHeader
                );
              }
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
