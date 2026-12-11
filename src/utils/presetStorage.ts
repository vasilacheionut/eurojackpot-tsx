import type {
  SavedFilterPreset,
  SavedGeneratorFilterPreset,
  SavedNumberListPreset,
} from '../types/eurojackpot';
import {
  applyGeneratorFilterRules,
  DEFAULT_GENERATOR_CONFIG,
  hasActiveHeaderQuickFilters,
  normalizeAdvancedRules,
  normalizeEuroSearchMatchMode,
  normalizeGeneratorConfig,
  normalizeHeaderQuickFilters,
  normalizeSearchMatchMode,
} from './eurojackpotMath';

function sanitizeIntSet(raw: unknown, min: number, max: number): number[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (n: unknown): n is number =>
          typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
      )
    )
  ).sort((a, b) => a - b);
}

export function loadSavedNumberPresets(storageKey: string): SavedNumberListPreset[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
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
        numbers: sanitizeIntSet(item.numbers, 1, 50),
        matchMode: normalizeSearchMatchMode(item.matchMode),
        euroNumbers: sanitizeIntSet(item.euroNumbers, 1, 12),
        euroMatchMode: normalizeEuroSearchMatchMode(item.euroMatchMode),
        line1Diffs: sanitizeIntSet(item.line1Diffs, 0, 9),
        line1MatchMode: normalizeSearchMatchMode(item.line1MatchMode),
        euroLine1Diffs: sanitizeIntSet(item.euroLine1Diffs, 0, 9),
        euroLine1MatchMode: normalizeEuroSearchMatchMode(item.euroLine1MatchMode),
        line2Diffs: sanitizeIntSet(item.line2Diffs, 1, 49),
        line2MatchMode: normalizeSearchMatchMode(item.line2MatchMode),
        euroLine2Diffs: sanitizeIntSet(item.euroLine2Diffs, 1, 11),
        line3Diffs: sanitizeIntSet(item.line3Diffs, 0, 9),
        line3MatchMode: normalizeSearchMatchMode(item.line3MatchMode),
        line4Digits: sanitizeIntSet(item.line4Digits, 0, 9),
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
}

export function loadSavedFilterPresets(storageKey: string): SavedFilterPreset[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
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
}

export function loadSavedGeneratorFilterPresets(
  storageKey: string
): SavedGeneratorFilterPreset[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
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
}
