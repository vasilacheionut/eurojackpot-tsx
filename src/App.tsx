import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import type {
  AdvancedFilterRules,
  Draw,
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
  DEFAULT_HEADER_QUICK_FILTERS,
  formatPresetDefaultName,
  generateCombinations,
  hasActiveHeaderQuickFilters,
  matchesAdvancedRules,
  matchesEuroLine1Diffs,
  matchesEuroLine2Diffs,
  matchesEuroSearchNumbers,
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
  normalizeSearchMatchMode,
  parseDigitDiffs,
  parseEuroNumbers,
  parseLine2EuroDiffs,
  parseLine2MainDiffs,
  parsePoolNumbers,
  type EuroSearchMatchMode,
  type SearchMatchMode,
} from './utils/eurojackpotMath';
import { ExtrageriTab } from './components/ExtrageriTab';
import { GeneratorTab } from './components/GeneratorTab';
import { MatriceTab } from './components/MatriceTab';
import { DespreTab } from './components/DespreTab';
import { JsonTab } from './components/JsonTab';
import { AdvancedFiltersModal } from './components/AdvancedFiltersModal';
import { NumbersSelectorModal } from './components/NumbersSelectorModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY_DRAWS = 'ej_draws_cache_v14';
const STORAGE_KEY_DRAWS_CUSTOM = 'ej_draws_custom_v14';
const STORAGE_KEY_THEME = 'ej_theme_v14';
const STORAGE_KEY_ZOOM = 'ej_zoom_v14';
const STORAGE_KEY_FILTERS = 'ej_filters_state_v14';
const STORAGE_KEY_GENERATOR = 'ej_generator_state_v14';
const STORAGE_KEY_GENERATOR_FILTER_PRESETS = 'ej_generator_filter_presets_v14';
const STORAGE_KEY_NUMBER_PRESETS = 'ej_number_presets_v14';
const STORAGE_KEY_FILTER_PRESETS = 'ej_filter_presets_v14';
const DRAWS_URL = `${import.meta.env.BASE_URL}draws.json`;
const FALLBACK_DRAWS_URL = `${import.meta.env.BASE_URL}assets/aistudio/draws_f5e0ca9e.json`;

function parseDrawTimestamp(dateStr: string): number {
  const [dd, mm, yyyy] = dateStr.split('.').map(Number);
  return Date.UTC(yyyy, mm - 1, dd);
}

const NAV_ITEMS: Array<{ id: TabId; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'extrageri', label: 'Extrageri', Icon: CalendarDays },
  { id: 'generator', label: 'Generator', Icon: Sparkles },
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

  const [selectedYear, setSelectedYear] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.year === 'string' ? saved.year : 'all';
    } catch {
      return 'all';
    }
  });
  const [searchNumber, setSearchNumber] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.number === 'string' ? saved.number : '';
    } catch {
      return '';
    }
  });
  const [searchMatchMode, setSearchMatchMode] = useState<SearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeSearchMatchMode(saved.matchMode);
    } catch {
      return 'all';
    }
  });
  const [searchEuro, setSearchEuro] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.euro === 'string' ? saved.euro : '';
    } catch {
      return '';
    }
  });
  const [euroMatchMode, setEuroMatchMode] = useState<EuroSearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeEuroSearchMatchMode(saved.euroMatchMode);
    } catch {
      return 'all';
    }
  });
  const [searchLine1, setSearchLine1] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.line1 === 'string' ? saved.line1 : '';
    } catch {
      return '';
    }
  });
  const [line1MatchMode, setLine1MatchMode] = useState<SearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeSearchMatchMode(saved.line1MatchMode);
    } catch {
      return 'all';
    }
  });
  const [searchEuroLine1, setSearchEuroLine1] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.euroLine1 === 'string' ? saved.euroLine1 : '';
    } catch {
      return '';
    }
  });
  const [euroLine1MatchMode, setEuroLine1MatchMode] = useState<EuroSearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeEuroSearchMatchMode(saved.euroLine1MatchMode);
    } catch {
      return 'all';
    }
  });
  const [searchLine2, setSearchLine2] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.line2 === 'string' ? saved.line2 : '';
    } catch {
      return '';
    }
  });
  const [line2MatchMode, setLine2MatchMode] = useState<SearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeSearchMatchMode(saved.line2MatchMode);
    } catch {
      return 'all';
    }
  });
  const [searchEuroLine2, setSearchEuroLine2] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.euroLine2 === 'string' ? saved.euroLine2 : '';
    } catch {
      return '';
    }
  });
  const [searchLine3, setSearchLine3] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.line3 === 'string' ? saved.line3 : '';
    } catch {
      return '';
    }
  });
  const [line3MatchMode, setLine3MatchMode] = useState<SearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeSearchMatchMode(saved.line3MatchMode);
    } catch {
      return 'all';
    }
  });
  const [searchLine4, setSearchLine4] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return typeof saved.line4 === 'string' ? saved.line4 : '';
    } catch {
      return '';
    }
  });
  const [line4MatchMode, setLine4MatchMode] = useState<SearchMatchMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeSearchMatchMode(saved.line4MatchMode);
    } catch {
      return 'all';
    }
  });
  const [headerFilters, setHeaderFilters] = useState<HeaderQuickFilters>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      return normalizeHeaderQuickFilters(saved.headerFilters);
    } catch {
      return DEFAULT_HEADER_QUICK_FILTERS;
    }
  });
  const [advancedRules, setAdvancedRules] = useState<AdvancedFilterRules>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      if (saved.modalRules && typeof saved.modalRules === 'object') {
        return normalizeAdvancedRules(saved.modalRules);
      }
    } catch {
      // ignore
    }
    return DEFAULT_ADVANCED_RULES;
  });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isNumbersModalOpen, setIsNumbersModalOpen] = useState(false);

  const [savedNumberPresets, setSavedNumberPresets] = useState<SavedNumberListPreset[]>(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem(STORAGE_KEY_NUMBER_PRESETS) || '[]'
      );
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(
          (item): item is SavedNumberListPreset =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            Array.isArray(item.numbers)
        )
        .map((item) => ({
          id: item.id,
          name: item.name,
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
          numbers: Array.from(
            new Set(
              item.numbers.filter(
                (n: unknown): n is number =>
                  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 50
              )
            )
          ).sort((a, b) => a - b),
          matchMode: normalizeSearchMatchMode(item.matchMode),
          euroNumbers: Array.isArray(item.euroNumbers)
            ? Array.from(
                new Set(
                  item.euroNumbers.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 1 &&
                      n <= 12
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          euroMatchMode: normalizeEuroSearchMatchMode(item.euroMatchMode),
          line1Diffs: Array.isArray(item.line1Diffs)
            ? Array.from(
                new Set(
                  item.line1Diffs.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 0 &&
                      n <= 9
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          line1MatchMode: normalizeSearchMatchMode(item.line1MatchMode),
          euroLine1Diffs: Array.isArray(item.euroLine1Diffs)
            ? Array.from(
                new Set(
                  item.euroLine1Diffs.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 0 &&
                      n <= 9
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          euroLine1MatchMode: normalizeEuroSearchMatchMode(item.euroLine1MatchMode),
          line2Diffs: Array.isArray(item.line2Diffs)
            ? Array.from(
                new Set(
                  item.line2Diffs.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 1 &&
                      n <= 49
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          line2MatchMode: normalizeSearchMatchMode(item.line2MatchMode),
          euroLine2Diffs: Array.isArray(item.euroLine2Diffs)
            ? Array.from(
                new Set(
                  item.euroLine2Diffs.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 1 &&
                      n <= 11
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          line3Diffs: Array.isArray(item.line3Diffs)
            ? Array.from(
                new Set(
                  item.line3Diffs.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 0 &&
                      n <= 9
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          line3MatchMode: normalizeSearchMatchMode(item.line3MatchMode),
          line4Digits: Array.isArray(item.line4Digits)
            ? Array.from(
                new Set(
                  item.line4Digits.filter(
                    (n: unknown): n is number =>
                      typeof n === 'number' &&
                      Number.isInteger(n) &&
                      n >= 0 &&
                      n <= 9
                  )
                )
              ).sort((a, b) => a - b)
            : [],
          line4MatchMode: normalizeSearchMatchMode(item.line4MatchMode),
          headerFilters: normalizeHeaderQuickFilters(item.headerFilters),
        }))
        .filter(
          (item) =>
            item.numbers.length > 0 ||
            (item.euroNumbers?.length ?? 0) > 0 ||
            (item.line1Diffs?.length ?? 0) > 0 ||
            (item.euroLine1Diffs?.length ?? 0) > 0 ||
            (item.line2Diffs?.length ?? 0) > 0 ||
            (item.euroLine2Diffs?.length ?? 0) > 0 ||
            (item.line3Diffs?.length ?? 0) > 0 ||
            (item.line4Digits?.length ?? 0) > 0 ||
            hasActiveHeaderQuickFilters(item.headerFilters)
        );
    } catch {
      return [];
    }
  });

  const [savedFilterPresets, setSavedFilterPresets] = useState<SavedFilterPreset[]>(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem(STORAGE_KEY_FILTER_PRESETS) || '[]'
      );
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(
          (item): item is SavedFilterPreset =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.rules === 'object'
        )
        .map((item) => ({
          id: item.id,
          name: item.name,
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
          rules: normalizeAdvancedRules(item.rules),
        }));
    } catch {
      return [];
    }
  });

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
  >(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem(STORAGE_KEY_GENERATOR_FILTER_PRESETS) || '[]'
      );
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(
          (item): item is SavedGeneratorFilterPreset =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.config === 'object'
        )
        .map((item) => ({
          id: item.id,
          name: item.name,
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
          config: applyGeneratorFilterRules(
            DEFAULT_GENERATOR_CONFIG,
            normalizeGeneratorConfig(item.config)
          ),
        }));
    } catch {
      return [];
    }
  });
  const [generatedCombos, setGeneratedCombos] = useState<Draw[]>([]);
  const [lockedCombos, setLockedCombos] = useState<Record<number, Draw>>({});
  const [genStatusMessage, setGenStatusMessage] = useState('');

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

  // Persist filters
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_FILTERS,
        JSON.stringify({
          year: selectedYear,
          number: searchNumber,
          matchMode: searchMatchMode,
          euro: searchEuro,
          euroMatchMode,
          line1: searchLine1,
          line1MatchMode,
          euroLine1: searchEuroLine1,
          euroLine1MatchMode,
          line2: searchLine2,
          line2MatchMode,
          euroLine2: searchEuroLine2,
          line3: searchLine3,
          line3MatchMode,
          line4: searchLine4,
          line4MatchMode,
          headerFilters,
          modalRules: advancedRules,
        })
      );
    } catch {
      // ignore
    }
  }, [
    selectedYear,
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
  ]);

  // Persist generator config
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GENERATOR, JSON.stringify(generatorConfig));
    } catch {
      // ignore
    }
  }, [generatorConfig]);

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

  const handleApplyNumbersSelection = useCallback(
    (
      nextNumber: string,
      nextMatchMode: SearchMatchMode,
      nextEuro: string,
      nextEuroMatchMode: EuroSearchMatchMode,
      nextLine1: string,
      nextLine1MatchMode: SearchMatchMode,
      nextEuroLine1: string,
      nextEuroLine1MatchMode: EuroSearchMatchMode,
      nextLine2: string,
      nextLine2MatchMode: SearchMatchMode,
      nextEuroLine2: string,
      nextLine3: string,
      nextLine3MatchMode: SearchMatchMode,
      nextLine4: string,
      nextLine4MatchMode: SearchMatchMode,
      nextHeaderFilters: HeaderQuickFilters
    ) => {
      setSearchNumber(nextNumber);
      setSearchMatchMode(nextMatchMode);
      setSearchEuro(nextEuro);
      setEuroMatchMode(nextEuroMatchMode);
      setSearchLine1(nextLine1);
      setLine1MatchMode(nextLine1MatchMode);
      setSearchEuroLine1(nextEuroLine1);
      setEuroLine1MatchMode(nextEuroLine1MatchMode);
      setSearchLine2(nextLine2);
      setLine2MatchMode(nextLine2MatchMode);
      setSearchEuroLine2(nextEuroLine2);
      setSearchLine3(nextLine3);
      setLine3MatchMode(nextLine3MatchMode);
      setSearchLine4(nextLine4);
      setLine4MatchMode(nextLine4MatchMode);
      setHeaderFilters(normalizeHeaderQuickFilters(nextHeaderFilters));
    },
    []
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

  const handleNumberChange = useCallback(
    (nextVal: string) => {
      setSearchNumber(nextVal);
      const count = parsePoolNumbers(nextVal).length;
      if (count > 5 && searchMatchMode === 'all') {
        setSearchMatchMode('min2');
      } else if (count === 5 && searchMatchMode === 'all') {
        setSearchMatchMode('min5');
      } else if (
        (count < 5 && searchMatchMode === 'min5') ||
        (count <= 4 && searchMatchMode === 'min4') ||
        (count <= 3 && searchMatchMode === 'min3') ||
        (count <= 2 && searchMatchMode === 'min2')
      ) {
        setSearchMatchMode('all');
      }
    },
    [searchMatchMode]
  );

  const handleEuroChange = useCallback(
    (nextVal: string) => {
      setSearchEuro(nextVal);
      const count = parseEuroNumbers(nextVal).length;
      if (count > 2 && euroMatchMode === 'all') {
        setEuroMatchMode('min2');
      } else if (count <= 2 && euroMatchMode === 'min2') {
        setEuroMatchMode('all');
      }
    },
    [euroMatchMode]
  );

  const handleLine1Change = useCallback(
    (nextVal: string) => {
      setSearchLine1(nextVal);
      const count = parseDigitDiffs(nextVal).length;
      if (count > 5 && line1MatchMode === 'all') {
        setLine1MatchMode('min2');
      } else if (count === 5 && line1MatchMode === 'all') {
        setLine1MatchMode('min5');
      } else if (
        (count < 5 && line1MatchMode === 'min5') ||
        (count <= 4 && line1MatchMode === 'min4') ||
        (count <= 3 && line1MatchMode === 'min3') ||
        (count <= 2 && line1MatchMode === 'min2')
      ) {
        setLine1MatchMode('all');
      }
    },
    [line1MatchMode]
  );

  const handleEuroLine1Change = useCallback(
    (nextVal: string) => {
      setSearchEuroLine1(nextVal);
      const count = parseDigitDiffs(nextVal).length;
      if (count > 2 && euroLine1MatchMode === 'all') {
        setEuroLine1MatchMode('min2');
      } else if (count <= 2 && euroLine1MatchMode === 'min2') {
        setEuroLine1MatchMode('all');
      }
    },
    [euroLine1MatchMode]
  );

  const handleLine2Change = useCallback(
    (nextVal: string) => {
      setSearchLine2(nextVal);
      const count = parseLine2MainDiffs(nextVal).length;
      if (count > 4 && line2MatchMode === 'all') {
        setLine2MatchMode('min2');
      } else if (count === 4 && line2MatchMode === 'all') {
        setLine2MatchMode('min4');
      } else if (
        (count < 4 && (line2MatchMode === 'min4' || line2MatchMode === 'min5')) ||
        (count <= 3 && line2MatchMode === 'min3') ||
        (count <= 2 && line2MatchMode === 'min2')
      ) {
        setLine2MatchMode('all');
      }
    },
    [line2MatchMode]
  );

  const handleEuroLine2Change = useCallback((nextVal: string) => {
    setSearchEuroLine2(nextVal);
  }, []);

  const handleLine3Change = useCallback(
    (nextVal: string) => {
      setSearchLine3(nextVal);
      const count = parseDigitDiffs(nextVal).length;
      if (count > 4 && line3MatchMode === 'all') {
        setLine3MatchMode('min2');
      } else if (count === 4 && line3MatchMode === 'all') {
        setLine3MatchMode('min4');
      } else if (
        (count < 4 && (line3MatchMode === 'min4' || line3MatchMode === 'min5')) ||
        (count <= 3 && line3MatchMode === 'min3') ||
        (count <= 2 && line3MatchMode === 'min2')
      ) {
        setLine3MatchMode('all');
      }
    },
    [line3MatchMode]
  );

  const handleLine4Change = useCallback(
    (nextVal: string) => {
      setSearchLine4(nextVal);
      const count = parseDigitDiffs(nextVal).length;
      if (count === 5 && line4MatchMode === 'min5') {
        setLine4MatchMode('all');
      } else if (
        (count < 5 && line4MatchMode === 'min5') ||
        (count <= 4 && line4MatchMode === 'min4') ||
        (count <= 3 && line4MatchMode === 'min3') ||
        (count <= 2 && line4MatchMode === 'min2')
      ) {
        setLine4MatchMode('all');
      }
    },
    [line4MatchMode]
  );

  const filteredDraws = useMemo(() => {
    const searchNums = parsePoolNumbers(searchNumber);
    const searchEuros = parseEuroNumbers(searchEuro);
    const searchL1 = parseDigitDiffs(searchLine1);
    const searchEuroL1 = parseDigitDiffs(searchEuroLine1);
    const searchL2 = parseLine2MainDiffs(searchLine2);
    const searchEuroL2 = parseLine2EuroDiffs(searchEuroLine2);
    const searchL3 = parseDigitDiffs(searchLine3);
    const searchL4 = parseDigitDiffs(searchLine4);
    return allDraws.filter((draw) => {
      const matchYear =
        selectedYear === 'all' || String(draw.year) === selectedYear;
      const matchNum = matchesSearchNumbers(draw, searchNums, searchMatchMode);
      const matchEuro = matchesEuroSearchNumbers(draw, searchEuros, euroMatchMode);
      const matchL1 = matchesMainLine1Diffs(draw, searchL1, line1MatchMode);
      const matchEuroL1 = matchesEuroLine1Diffs(draw, searchEuroL1, euroLine1MatchMode);
      const matchL2 = matchesMainLine2Diffs(draw, searchL2, line2MatchMode);
      const matchEuroL2 = matchesEuroLine2Diffs(draw, searchEuroL2);
      const matchL3 = matchesMainLine3Diffs(draw, searchL3, line3MatchMode);
      const matchL4 = matchesMainLine4Digits(draw, searchL4, line4MatchMode);
      const matchHeader = matchesHeaderQuickFilters(draw, headerFilters);
      const matchAdv = matchesAdvancedRules(draw, advancedRules);
      return (
        matchYear &&
        matchNum &&
        matchEuro &&
        matchL1 &&
        matchEuroL1 &&
        matchL2 &&
        matchEuroL2 &&
        matchL3 &&
        matchL4 &&
        matchHeader &&
        matchAdv
      );
    });
  }, [
    allDraws,
    selectedYear,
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
  ]);

  const handleResetFilters = () => {
    setSelectedYear('all');
    setSearchNumber('');
    setSearchMatchMode('all');
    setSearchEuro('');
    setEuroMatchMode('all');
    setSearchLine1('');
    setLine1MatchMode('all');
    setSearchEuroLine1('');
    setEuroLine1MatchMode('all');
    setSearchLine2('');
    setLine2MatchMode('all');
    setSearchEuroLine2('');
    setSearchLine3('');
    setLine3MatchMode('all');
    setSearchLine4('');
    setLine4MatchMode('all');
    setHeaderFilters(DEFAULT_HEADER_QUICK_FILTERS);
    setAdvancedRules(DEFAULT_ADVANCED_RULES);
    try {
      localStorage.removeItem(STORAGE_KEY_FILTERS);
    } catch {
      // ignore
    }
  };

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
            onOpenNumbersModal={() => setIsNumbersModalOpen(true)}
            onOpenAdvancedModal={() => setIsFilterModalOpen(true)}
            onRemoveAdvancedRule={(key) =>
              setAdvancedRules((prev) => ({
                ...prev,
                [key]: { ...DEFAULT_ADVANCED_RULES[key] },
              }))
            }
            onResetFilters={handleResetFilters}
          />
        )}

        {activeTab === 'generator' && (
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
        )}

        {activeTab === 'matrice' && (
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
        )}

        {activeTab === 'despre' && <DespreTab allDraws={allDraws} />}

        {activeTab === 'json' && (
          <JsonTab
            allDraws={allDraws}
            sourceLabel={sourceLabel}
            onReloadNetwork={() => loadDraws(true)}
            onImportDraws={handleImportDraws}
            onAddDraw={handleAddDraw}
            onSelectYear={handleSelectYearFromJson}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Meniu mobil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-white/95 dark:bg-[#0b1220]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-[#26354f] shadow-[0_-2px_10px_rgba(15,23,42,0.05)] dark:shadow-none grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTabChange(id)}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'text-blue-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <AdvancedFiltersModal
        isOpen={isFilterModalOpen}
        initialRules={advancedRules}
        allDraws={allDraws}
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
        savedFilterPresets={savedFilterPresets}
        onSaveFilterPreset={handleSaveFilterPreset}
        onDeleteFilterPreset={handleDeleteFilterPreset}
        onRenameFilterPreset={handleRenameFilterPreset}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(rules) => setAdvancedRules(rules)}
      />

      <NumbersSelectorModal
        isOpen={isNumbersModalOpen}
        allDraws={allDraws}
        selectedYear={selectedYear}
        advancedRules={advancedRules}
        initialSearchNumber={searchNumber}
        initialSearchMatchMode={searchMatchMode}
        initialSearchEuro={searchEuro}
        initialEuroMatchMode={euroMatchMode}
        initialSearchLine1={searchLine1}
        initialLine1MatchMode={line1MatchMode}
        initialSearchEuroLine1={searchEuroLine1}
        initialEuroLine1MatchMode={euroLine1MatchMode}
        initialSearchLine2={searchLine2}
        initialLine2MatchMode={line2MatchMode}
        initialSearchEuroLine2={searchEuroLine2}
        initialSearchLine3={searchLine3}
        initialLine3MatchMode={line3MatchMode}
        initialSearchLine4={searchLine4}
        initialLine4MatchMode={line4MatchMode}
        initialHeaderFilters={headerFilters}
        savedNumberPresets={savedNumberPresets}
        onSaveNumberPreset={handleSaveNumberPreset}
        onDeleteNumberPreset={handleDeleteNumberPreset}
        onRenameNumberPreset={handleRenameNumberPreset}
        onClose={() => setIsNumbersModalOpen(false)}
        onApply={handleApplyNumbersSelection}
      />
    </div>
  );
}
