# CONSTRUIESTE_PARTEA_2.md — Extinderea proiectului spre versiunea completă

Acest ghid continuă direct proiectul din **`CONSTRUIESTE.md`**. După ce ai nucleul funcțional (carduri 2D, `L1–L4`, `Cutoff`, `Matrice`, `Generator` CSP), aici adăugăm piesele de nivel profesionist:

1. **Etapa 11:** Tipurile complete pentru filtre poziționale (`Fix ON/OFF`), reguli avansate și Backtest (`src/types/eurojackpot.ts`)
2. **Etapa 12:** Parserele, matcherele, `formatPositionalSlotsLabel`, conversia `Fix ON <-> Fix OFF` și validatorul de import JSON (`src/utils/eurojackpotMath.ts`)
3. **Etapa 13:** Persistență sigură în `localStorage` și Hook-ul de filtrare (`src/utils/presetStorage.ts`, `src/hooks/useExtrageriFilters.ts`)
4. **Etapa 14:** Motorul de **Walk-Forward Backtest** fără *look-ahead bias* + diversitate în `src/utils/generator2Solver.ts`
5. **Etapa 15:** Componentele noi (`BacktestPanel.tsx`, `JsonTab.tsx`) + legarea `Fix ON/OFF` și a tab-ului `Arhivă` în `App.tsx` și `GeneratorTab.tsx`
6. **Etapa 16:** Automatizarea GitHub Actions (`.github/workflows/eurojackpot.yml` și `deploy.yml` cu `VITE_BASE_PATH` și `workflow_run`)
7. **Etapa 17:** Teste automate extinse pentru `Fix ON/OFF`, `formatPositionalSlotsLabel`, `Backtest` și `validateDrawsPayload`

> **Notă vs. proiectul real:** în aplicația completă (**34 fișiere / 37.817 linii**), `DrawCard` afișează etichetele scurte aliniate **`B / L1 / L2 / L3 / L4`**, evidențiază cardul activ (**`Activ`**) și fixează rândul **`B (5+2)`** (*sticky*) pe mobil/tabletă, panoul albastru în 3 rânduri **`[L2] Riglă 1–50 · B1–B5`** (`↔ anvergură · ±echilibru`, `← stânga / dreapta →`, `(1) · min · max · lipite [N] · (50)` — cu capetele `1`/`50` ca mini-bile neutre conturate și `lipite` numărând pașii `L2 = 1`, mereu vizibil și clicabil, inclusiv la `0`), `AdvancedFilterRuleKey` include toate cele **47 de reguli** (cu **6 butoane independente `Tipare · Bile · L1 · L2 · L3 · L4`** și contor colorat per linie, incluzând `euroL1`, `euroL2`, `euroL3`, `l2Min`, `l2Max`, `consecutivePairs`, `leftGap`, `rightGap`, `marginBalance`, `l1Sum`, `l2Sum`, `l3Sum`, `l1Distinct`, `l2Distinct`, `l3Distinct`), `PositionalFilters` acoperă și `euro` / `euroLine1` / `euroLine2`, `TabId` include și `'backtest'` (cu atenționare `Simulare activă` + **`Include ținta`**, delta **`±pp vs ~2.85%`** și **`SimulationJournalPanel`**), `CutoffSelectorBar` include **`−10 / +10 / Prezent`**, `HeaderQuickFilters` include și `l1Sums..l3Sums` / `l1Uniques..l3Uniques`, iar `Generator2Config` adaugă `generateMode: 'batch' | 'all'`, `maxAllVariants` (`1.000 / 2.000`) și `createDefaultGenerator2Config(keep?)` pentru `Reset` complet. Pe desktop (`lg+`), panourile din `Extrageri` (cu cipuri active grupate pe linii **`L1 violet · L2 albastru · L3 portocaliu`**, sincronizate și în sertarul mobil), `Generator` (cu `Generează toate / Copiază` deasupra barei sticky `Pag.`, `Reguli active` grupate **`L1/L2/L3`**, panoul unificat `Live | Țintă | Ambele` și butonul **`Salvează pasul`**), `Matrice` (bandă sticky rotunjită `Extrageri / Secțiuni`, *scroll-spy* corect pe `Paritate` & `L1` și riglele grafice `Margini & Anvergură 1–50` + `Euro · Distanța L1 & Punte L3`), `Asistent` (panou pliabil **`Comenzi rapide (19)`** pe 3 categorii, filtru `/`, `Curăță` și citire live **`Jurnalul meu`**), `Despre` (**16 secțiuni**, **9 butoane sticky**, **3 exemple interactive**) și previzualizarea compactă `Arhivă` se deschid implicit, cu aliniere sticky stabilă (`lg:top-[136px]`, `lg:max-h-[calc(100vh-158px)]`), `.thin-scrollbar` sincronizat cu tema, dropdown-uri `<select>` cu săgeată `ChevronDown` uniformă, `registerSW` exclusiv în producție și sincronizare automată `Live` la schimbarea istoricului (când Live deține o extragere reală completă 5+2). Restul straturilor continuă în **`CONSTRUIESTE_PARTEA_3.md`**.

---

## Etapa 11 — Extinderea tipurilor (`src/types/eurojackpot.ts`)

Deschide `src/types/eurojackpot.ts` și actualizează-l cu tipurile complete:

```ts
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

export interface CutoffSliceResult {
  scopedDraws: Draw[];
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  cutoffIndex: number;
  cutoffDrawNumber: number;
}

export type FilterOperator = '>=' | '<=' | '=';

export type AdvancedFilterRuleKey =
  | 'culori'
  | 'p'
  | 'i'
  | 'low'
  | 'high'
  | 'bila1'
  | 'bila5'
  | 'distinctDigits';

export interface FilterRule {
  op: FilterOperator;
  val: string;
}

export type AdvancedFilterRules = Record<AdvancedFilterRuleKey, FilterRule>;

export type SearchMatchMode = 'all' | 'min5' | 'min4' | 'min3' | 'min2' | 'any';

export interface PositionalFilters {
  main: Array<number | null>; // 5 poziții (1..50)
  line1: Array<number | null>; // 5 poziții (0..9)
  line2: Array<number | null>; // 4 poziții (1..49)
  line3: Array<number | null>; // 4 poziții (0..9)
}

export interface SavedNumberListPreset {
  id: string;
  name: string;
  createdAt: string;
  numbers: number[];
  matchMode: SearchMatchMode;
  line4Digits: number[];
  line4Exact: boolean;
  posFilters: PositionalFilters;
}

export interface GeneratorConfig {
  count: number;
  culoriMin: number;
  diverseSpread: boolean;
  fixedMain: Array<number | null>;
  fixedLine3: Array<number | null>;
  requiredDigitsL4: number[];
  line4Exact: boolean;
  excludeLatest: boolean;
}

export type TabId = 'extrageri' | 'generator' | 'matrice' | 'despre' | 'json';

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
  tierCounts: BacktestTierCount[];
  bestHit: BacktestHit | null;
  topHits: BacktestHit[];
  windowStartDate: string;
  windowEndDate: string;
}
```

---

## Etapa 12 — Parsere, Matchere, `Fix ON/OFF` și Validator JSON (`src/utils/eurojackpotMath.ts`)

Adaugă aceste funcții și constante la finalul fișierului `src/utils/eurojackpotMath.ts` (și importă tipurile noi de sus din `../types/eurojackpot`):

```ts
// Adaugă în importul de sus din src/utils/eurojackpotMath.ts:
// AdvancedFilterRuleKey, AdvancedFilterRules, BacktestTier, FilterOperator,
// PositionalFilters, SearchMatchMode

export const DEFAULT_ADVANCED_RULES: AdvancedFilterRules = {
  culori: { op: '>=', val: '' },
  p: { op: '>=', val: '' },
  i: { op: '>=', val: '' },
  low: { op: '>=', val: '' },
  high: { op: '>=', val: '' },
  bila1: { op: '>=', val: '' },
  bila5: { op: '>=', val: '' },
  distinctDigits: { op: '>=', val: '' },
};

export const DEFAULT_POSITIONAL_FILTERS: PositionalFilters = {
  main: [null, null, null, null, null],
  line1: [null, null, null, null, null],
  line2: [null, null, null, null],
  line3: [null, null, null, null],
};

export function parseIntList(raw: string, min: number, max: number): number[] {
  const seen = new Set<number>();
  for (const part of raw.split(/[^0-9]+/)) {
    if (!part) continue;
    const n = Number(part);
    if (Number.isInteger(n) && n >= min && n <= max) {
      seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function normalizePositionalFilters(
  raw?: Partial<PositionalFilters> | null
): PositionalFilters {
  const fit = (arr: unknown, len: number, min: number, max: number) => {
    const out: Array<number | null> = Array(len).fill(null);
    if (!Array.isArray(arr)) return out;
    for (let i = 0; i < len; i++) {
      const v = arr[i];
      if (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max) {
        out[i] = v;
      }
    }
    return out;
  };
  return {
    main: fit(raw?.main, 5, 1, 50),
    line1: fit(raw?.line1, 5, 0, 9),
    line2: fit(raw?.line2, 4, 1, 49),
    line3: fit(raw?.line3, 4, 0, 9),
  };
}

export function hasActivePositionalFilters(pos: PositionalFilters): boolean {
  return [pos.main, pos.line1, pos.line2, pos.line3].some((arr) =>
    arr.some((v) => v !== null)
  );
}

/**
 * Formatează sloturile poziționale pentru afișare (ex: "1, _, _, 24, _").
 */
export function formatPositionalSlotsLabel(slots: Array<number | null>): string {
  return slots.map((v) => (v === null ? '_' : String(v))).join(', ');
}

export function matchesSearchList(
  targetValues: number[],
  queryValues: number[],
  mode: SearchMatchMode
): boolean {
  if (queryValues.length === 0) return true;
  const targetSet = new Set(targetValues);
  let hits = 0;
  for (const q of queryValues) {
    if (targetSet.has(q)) hits++;
  }
  const required =
    mode === 'all'
      ? queryValues.length
      : mode === 'min5'
        ? Math.min(5, queryValues.length)
        : mode === 'min4'
          ? Math.min(4, queryValues.length)
          : mode === 'min3'
            ? Math.min(3, queryValues.length)
            : mode === 'min2'
              ? Math.min(2, queryValues.length)
              : 1;
  return hits >= required;
}

export function matchesMainLine4Digits(
  draw: Draw,
  digits: number[],
  exact = false
): boolean {
  if (digits.length === 0) return true;
  const { digitCounts } = getSingularDigitCounts(draw.mainNumbers);
  for (const d of digits) {
    if ((digitCounts[d] ?? 0) === 0) return false;
  }
  if (exact) {
    const allowed = new Set(digits);
    for (let d = 0; d <= 9; d++) {
      if ((digitCounts[d] ?? 0) > 0 && !allowed.has(d)) return false;
    }
  }
  return true;
}

export function matchesPositionalFilters(
  draw: Draw,
  pos: PositionalFilters
): boolean {
  for (let i = 0; i < 5; i++) {
    if (pos.main[i] !== null && draw.mainNumbers[i] !== pos.main[i]) return false;
  }
  const m = getDrawMetrics(draw);
  for (let i = 0; i < 5; i++) {
    if (pos.line1[i] !== null && m.line1[i] !== pos.line1[i]) return false;
  }
  for (let i = 0; i < 4; i++) {
    if (pos.line2[i] !== null && m.line2[i] !== pos.line2[i]) return false;
    if (pos.line3[i] !== null && m.line3[i] !== pos.line3[i]) return false;
  }
  return true;
}

function compareRule(actual: number, op: FilterOperator, target: number): boolean {
  if (op === '=') return actual === target;
  if (op === '<=') return actual <= target;
  return actual >= target;
}

export function matchesAdvancedRules(draw: Draw, rules: AdvancedFilterRules): boolean {
  const m = getDrawMetrics(draw);
  const entries = Object.entries(rules) as Array<
    [AdvancedFilterRuleKey, { op: FilterOperator; val: string }]
  >;

  for (const [key, rule] of entries) {
    const trimmed = rule.val.trim();
    if (!trimmed) continue;
    const target = Number(trimmed);
    if (!Number.isFinite(target)) continue;

    let actual = 0;
    if (key === 'culori') actual = m.culori;
    else if (key === 'p') actual = m.p;
    else if (key === 'i') actual = m.i;
    else if (key === 'low') actual = m.lowCount;
    else if (key === 'high') actual = m.highCount;
    else if (key === 'bila1') actual = draw.mainNumbers[0];
    else if (key === 'bila5') actual = draw.mainNumbers[4];
    else if (key === 'distinctDigits') actual = m.distinctDigits;

    if (!compareRule(actual, rule.op, target)) return false;
  }
  return true;
}

/**
 * Conversie bidirecțională Fix OFF <-> Fix ON păstrând numerele selectate.
 */
export function convertFiltersForFixMode(
  searchNumber: string,
  posFilters: PositionalFilters,
  targetFixMode: boolean,
  rememberedMainSlots: Array<number | null>,
  referenceDraw?: Draw | null
): {
  searchNumber: string;
  posFilters: PositionalFilters;
  rememberedMainSlots: Array<number | null>;
} {
  if (!targetFixMode) {
    // Fix ON -> Fix OFF: salvăm sloturile în memorie și unim valorile în șir neordonat
    const nextRemembered = posFilters.main.some((v) => v !== null)
      ? [...posFilters.main]
      : [...rememberedMainSlots];
    const merged = Array.from(
      new Set([
        ...parseIntList(searchNumber, 1, 50),
        ...posFilters.main.filter((v): v is number => v !== null),
      ])
    ).sort((a, b) => a - b);

    return {
      searchNumber: merged.join(', '),
      posFilters: normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS),
      rememberedMainSlots: nextRemembered,
    };
  }

  // Fix OFF -> Fix ON: plasăm numerele selectate în sloturile lor reale (sau memorate)
  const unordered = parseIntList(searchNumber, 1, 50);
  if (unordered.length > 5) {
    return { searchNumber, posFilters, rememberedMainSlots };
  }
  const nextSlots = [...posFilters.main];
  const validSet = new Set(unordered);

  for (let i = 0; i < 5; i++) {
    const rem = rememberedMainSlots[i];
    if (nextSlots[i] === null && rem !== null && validSet.has(rem)) {
      nextSlots[i] = rem;
    }
  }
  for (const val of unordered) {
    if (nextSlots.includes(val)) continue;
    const refIdx = referenceDraw ? referenceDraw.mainNumbers.indexOf(val) : -1;
    if (refIdx !== -1 && nextSlots[refIdx] === null) {
      nextSlots[refIdx] = val;
    } else {
      const empty = nextSlots.indexOf(null);
      if (empty !== -1) nextSlots[empty] = val;
    }
  }

  return {
    searchNumber: '',
    posFilters: { ...posFilters, main: nextSlots },
    rememberedMainSlots: nextSlots,
  };
}

export const EUROJACKPOT_PRIZE_TIERS: Array<{
  tier: BacktestTier;
  label: string;
  pattern: string;
}> = [
  { tier: 1, label: 'Cat. 1', pattern: '5 + 2' },
  { tier: 2, label: 'Cat. 2', pattern: '5 + 1' },
  { tier: 3, label: 'Cat. 3', pattern: '5 + 0' },
  { tier: 4, label: 'Cat. 4', pattern: '4 + 2' },
  { tier: 5, label: 'Cat. 5', pattern: '4 + 1' },
  { tier: 6, label: 'Cat. 6', pattern: '3 + 2' },
  { tier: 7, label: 'Cat. 7', pattern: '4 + 0' },
  { tier: 8, label: 'Cat. 8', pattern: '2 + 2' },
  { tier: 9, label: 'Cat. 9', pattern: '3 + 1' },
  { tier: 10, label: 'Cat. 10', pattern: '3 + 0' },
  { tier: 11, label: 'Cat. 11', pattern: '1 + 2' },
  { tier: 12, label: 'Cat. 12', pattern: '2 + 1' },
];

export function validateDrawsPayload(payload: unknown): {
  valid: boolean;
  draws: Draw[];
  error?: string;
} {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, draws: [], error: 'Fișier JSON invalid.' };
  }
  const rawList = Array.isArray(payload)
    ? payload
    : (payload as { draws?: unknown }).draws;
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return { valid: false, draws: [], error: 'Lipsește lista "draws".' };
  }

  const seenDates = new Set<string>();
  const validDraws: Draw[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<Draw>;
    const dt = String(rec.date ?? '').trim();
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dt) || seenDates.has(dt)) {
      return { valid: false, draws: [], error: `Dată invalidă sau duplicată: ${dt}` };
    }
    if (
      !Array.isArray(rec.mainNumbers) ||
      rec.mainNumbers.length !== 5 ||
      new Set(rec.mainNumbers).size !== 5 ||
      rec.mainNumbers.some((n) => !Number.isInteger(n) || n < 1 || n > 50)
    ) {
      return { valid: false, draws: [], error: `Numere principale invalide la ${dt}` };
    }
    if (
      !Array.isArray(rec.euroNumbers) ||
      rec.euroNumbers.length !== 2 ||
      new Set(rec.euroNumbers).size !== 2 ||
      rec.euroNumbers.some((n) => !Number.isInteger(n) || n < 1 || n > 12)
    ) {
      return { valid: false, draws: [], error: `Numere Euro invalide la ${dt}` };
    }
    seenDates.add(dt);
    validDraws.push({
      year: Number(dt.slice(-4)),
      date: dt,
      mainNumbers: [...rec.mainNumbers].sort((a, b) => a - b),
      euroNumbers: [...rec.euroNumbers].sort((a, b) => a - b),
    });
  }

  return { valid: true, draws: validDraws };
}
```

---

## Etapa 13 — Storage sigur și Custom Hook-ul `useExtrageriFilters`

Creează folderele necesare în terminal:
```bash
mkdir -p src/hooks
```

### 13.1. `src/utils/presetStorage.ts`
Citire protejată din `localStorage` pentru listele de numere salvate:

```ts
import type { SavedNumberListPreset } from '../types/eurojackpot';
import { normalizePositionalFilters } from './eurojackpotMath';

export function loadSavedNumberPresets(key: string): SavedNumberListPreset[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
      .map((x) => ({
        id: x.id,
        name: x.name,
        createdAt: typeof x.createdAt === 'string' ? x.createdAt : new Date().toISOString(),
        numbers: Array.isArray(x.numbers) ? x.numbers : [],
        matchMode: x.matchMode ?? 'all',
        line4Digits: Array.isArray(x.line4Digits) ? x.line4Digits : [],
        line4Exact: Boolean(x.line4Exact),
        posFilters: normalizePositionalFilters(x.posFilters),
      }));
  } catch {
    return [];
  }
}
```

### 13.2. `src/hooks/useExtrageriFilters.ts`
Centralizează starea filtrelor, persistența în `localStorage` și comutarea `Fix ON/OFF`:

```ts
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AdvancedFilterRules,
  Draw,
  PositionalFilters,
  SearchMatchMode,
} from '../types/eurojackpot';
import {
  convertFiltersForFixMode,
  DEFAULT_ADVANCED_RULES,
  DEFAULT_POSITIONAL_FILTERS,
  matchesAdvancedRules,
  matchesMainLine4Digits,
  matchesPositionalFilters,
  matchesSearchList,
  normalizePositionalFilters,
  parseIntList,
} from '../utils/eurojackpotMath';

const STORAGE_KEY_FILTERS = 'ej_filters_atelier_v1';

export function useExtrageriFilters(scopedDraws: Draw[]) {
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [searchNumber, setSearchNumber] = useState<string>('');
  const [searchMatchMode, setSearchMatchMode] = useState<SearchMatchMode>('all');
  const [searchLine4, setSearchLine4] = useState<string>('');
  const [line4Exact, setLine4Exact] = useState<boolean>(false);
  const [posFilters, setPosFilters] = useState<PositionalFilters>(() =>
    normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS)
  );
  const [advancedRules, setAdvancedRules] = useState<AdvancedFilterRules>(
    DEFAULT_ADVANCED_RULES
  );

  const rememberedMainRef = useRef<Array<number | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FILTERS) || '{}');
      if (saved && typeof saved === 'object') {
        if (typeof saved.selectedYear === 'string') setSelectedYear(saved.selectedYear);
        if (typeof saved.searchNumber === 'string') setSearchNumber(saved.searchNumber);
        if (typeof saved.searchLine4 === 'string') setSearchLine4(saved.searchLine4);
        if (typeof saved.line4Exact === 'boolean') setLine4Exact(saved.line4Exact);
        if (saved.posFilters) {
          setPosFilters(normalizePositionalFilters(saved.posFilters));
        }
      }
    } catch {
      // ignoră JSON corupt
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_FILTERS,
        JSON.stringify({
          selectedYear,
          searchNumber,
          searchLine4,
          line4Exact,
          posFilters,
        })
      );
    } catch {
      // ignoră
    }
  }, [selectedYear, searchNumber, searchLine4, line4Exact, posFilters]);

  const togglePositionalSlot = useCallback(
    (field: keyof PositionalFilters, index: number, value: number) => {
      setPosFilters((prev) => {
        const nextArr = [...prev[field]];
        nextArr[index] = nextArr[index] === value ? null : value;
        if (field === 'main') rememberedMainRef.current = nextArr;
        return { ...prev, [field]: nextArr };
      });
    },
    []
  );

  const applyFixModeTransition = useCallback(
    (targetFix: boolean, referenceDraw?: Draw | null) => {
      const res = convertFiltersForFixMode(
        searchNumber,
        posFilters,
        targetFix,
        rememberedMainRef.current,
        referenceDraw
      );
      setSearchNumber(res.searchNumber);
      setPosFilters(res.posFilters);
      rememberedMainRef.current = res.rememberedMainSlots;
    },
    [searchNumber, posFilters]
  );

  const handleResetFilters = useCallback(() => {
    setSelectedYear('all');
    setSearchNumber('');
    setSearchMatchMode('all');
    setSearchLine4('');
    setLine4Exact(false);
    setPosFilters(normalizePositionalFilters(DEFAULT_POSITIONAL_FILTERS));
    setAdvancedRules(DEFAULT_ADVANCED_RULES);
    rememberedMainRef.current = [null, null, null, null, null];
  }, []);

  const filteredDraws = useMemo(() => {
    const nums = parseIntList(searchNumber, 1, 50);
    const l4Digits = parseIntList(searchLine4, 0, 9);

    return scopedDraws.filter((draw) => {
      if (selectedYear !== 'all' && draw.year !== Number(selectedYear)) return false;
      if (!matchesSearchList(draw.mainNumbers, nums, searchMatchMode)) return false;
      if (!matchesMainLine4Digits(draw, l4Digits, line4Exact)) return false;
      if (!matchesPositionalFilters(draw, posFilters)) return false;
      if (!matchesAdvancedRules(draw, advancedRules)) return false;
      return true;
    });
  }, [
    scopedDraws,
    selectedYear,
    searchNumber,
    searchMatchMode,
    searchLine4,
    line4Exact,
    posFilters,
    advancedRules,
  ]);

  return {
    selectedYear,
    setSelectedYear,
    searchNumber,
    setSearchNumber,
    searchMatchMode,
    setSearchMatchMode,
    searchLine4,
    setSearchLine4,
    line4Exact,
    setLine4Exact,
    posFilters,
    setPosFilters,
    advancedRules,
    setAdvancedRules,
    filteredDraws,
    togglePositionalSlot,
    applyFixModeTransition,
    handleResetFilters,
  };
}
```

---

## Etapa 14 — Walk-Forward Backtest + Diversitate (`src/utils/generator2Solver.ts`)

În `src/utils/generator2Solver.ts`, actualizează `solveOneMainCombo` pentru `line4Exact` + `diverseSpread`, și adaugă funcția `runHistoricalBacktestV2`:

```ts
// Adaugă aceste importuri în src/utils/generator2Solver.ts:
import type {
  BacktestHit,
  BacktestResult,
  BacktestTier,
  BacktestTierCount,
  Draw,
  GeneratorConfig,
} from '../types/eurojackpot';
import {
  EUROJACKPOT_PRIZE_TIERS,
  evaluateEurojackpotTier,
  getDrawMetrics,
  getLine3Transition,
} from './eurojackpotMath';
```

Înlocuiește `generateCombinations` și adaugă `runHistoricalBacktestV2` în `src/utils/generator2Solver.ts`:

```ts
function solveOneMainCombo(
  cfg: GeneratorConfig,
  domains: number[][],
  historicalKeys: Set<string>,
  generatedKeys: Set<string>,
  usedFreq: Map<number, number>,
  maxSteps = 9000
): number[] | null {
  const chosen = Array<number>(5).fill(0);
  let steps = 0;

  function backtrack(pos: number): number[] | null {
    if (++steps > maxSteps) return null;
    if (pos === 5) {
      const key = chosen.join(',');
      if (historicalKeys.has(key) || generatedKeys.has(key)) return null;

      const tempDraw: Draw = {
        year: 2026,
        date: 'temp',
        mainNumbers: [...chosen],
        euroNumbers: [1, 2],
      };
      const m = getDrawMetrics(tempDraw);
      if (cfg.culoriMin > 0 && m.culori < cfg.culoriMin) return null;
      for (const reqDig of cfg.requiredDigitsL4) {
        if (m.digitCounts[reqDig] === 0) return null;
      }
      if (cfg.line4Exact && cfg.requiredDigitsL4.length > 0) {
        const allowed = new Set(cfg.requiredDigitsL4);
        for (let d = 0; d <= 9; d++) {
          if (m.digitCounts[d] > 0 && !allowed.has(d)) return null;
        }
      }
      return [...chosen];
    }

    const prev = pos > 0 ? chosen[pos - 1] : 0;
    const fixedL3 = pos > 0 ? cfg.fixedLine3[pos - 1] : null;
    let candidates = shuffle(
      domains[pos].filter(
        (n) =>
          n > prev &&
          (pos === 0 || fixedL3 === null || getLine3Transition(prev, n) === fixedL3)
      )
    );

    if (cfg.diverseSpread) {
      candidates = candidates.sort(
        (a, b) => (usedFreq.get(a) ?? 0) - (usedFreq.get(b) ?? 0)
      );
    }

    for (const val of candidates) {
      chosen[pos] = val;
      const found = backtrack(pos + 1);
      if (found) return found;
    }
    return null;
  }

  return backtrack(0);
}

export function generateCombinations(
  cfg: GeneratorConfig,
  historicalDraws: Draw[],
  precomputedHistoricalKeys?: Set<string>
): { combos: Draw[]; impossible: boolean } {
  const latestMainSet = new Set(historicalDraws[0]?.mainNumbers ?? []);
  const { domains, impossible } = buildDomains(cfg, latestMainSet);
  if (impossible) return { combos: [], impossible: true };

  const historicalKeys =
    precomputedHistoricalKeys ??
    new Set(
      historicalDraws.map((d) => [...d.mainNumbers].sort((a, b) => a - b).join(','))
    );
  const generatedKeys = new Set<string>();
  const usedFreq = new Map<number, number>();
  const combos: Draw[] = [];

  for (let i = 0; i < cfg.count; i++) {
    const main = solveOneMainCombo(
      cfg,
      domains,
      historicalKeys,
      generatedKeys,
      usedFreq
    );
    if (!main) break;

    generatedKeys.add(main.join(','));
    for (const n of main) usedFreq.set(n, (usedFreq.get(n) ?? 0) + 1);

    const e1 = 1 + Math.floor(Math.random() * 11);
    const e2 = e1 + 1 + Math.floor(Math.random() * (12 - e1));

    combos.push({
      year: new Date().getFullYear(),
      date: `Varianta #${i + 1}`,
      mainNumbers: main,
      euroNumbers: [e1, e2],
    });
  }

  return { combos, impossible: combos.length === 0 };
}

/**
 * Simulare strict cronologică (walk-forward):
 * la extragerea t cunoaște DOAR istoricul t-1 și mai vechi (fără look-ahead bias).
 */
export function runHistoricalBacktestV2(
  config: GeneratorConfig,
  historicalDraws: Draw[],
  options?: { windowSize?: number; ticketsPerDraw?: number }
): BacktestResult {
  const totalAvailable = historicalDraws.length;
  const reqWindow = options?.windowSize ?? 50;
  const drawsTested =
    reqWindow <= 0 ? totalAvailable : Math.min(totalAvailable, reqWindow);
  const ticketsPerDraw = Math.max(
    1,
    Math.min(20, options?.ticketsPerDraw ?? config.count)
  );

  const tierMap = new Map<BacktestTier, BacktestTierCount>();
  for (const def of EUROJACKPOT_PRIZE_TIERS) {
    tierMap.set(def.tier, { ...def, count: 0 });
  }

  if (drawsTested === 0) {
    return {
      drawsTested: 0,
      ticketsPerDraw,
      totalTickets: 0,
      winningTickets: 0,
      drawsWithAnyPrize: 0,
      filterMatchDraws: 0,
      tierCounts: Array.from(tierMap.values()),
      bestHit: null,
      topHits: [],
      windowStartDate: '',
      windowEndDate: '',
    };
  }

  const priorKeys = new Set<string>();
  for (let i = totalAvailable - 1; i >= drawsTested; i--) {
    priorKeys.add(
      [...historicalDraws[i].mainNumbers].sort((a, b) => a - b).join(',')
    );
  }

  const simConfig: GeneratorConfig = { ...config, count: ticketsPerDraw };
  let totalTickets = 0;
  let winningTickets = 0;
  let drawsWithAnyPrize = 0;
  let filterMatchDraws = 0;
  const allHits: BacktestHit[] = [];

  for (let idx = drawsTested - 1; idx >= 0; idx--) {
    const draw = historicalDraws[idx];
    const prevDraw = idx + 1 < totalAvailable ? historicalDraws[idx + 1] : undefined;

    const mDraw = getDrawMetrics(draw);
    if (simConfig.culoriMin === 0 || mDraw.culori >= simConfig.culoriMin) {
      filterMatchDraws++;
    }

    const { combos } = generateCombinations(
      simConfig,
      prevDraw ? [prevDraw] : [],
      priorKeys
    );

    totalTickets += combos.length;
    const actualMainSet = new Set(draw.mainNumbers);
    const actualEuroSet = new Set(draw.euroNumbers);
    let drawWon = false;

    for (const ticket of combos) {
      const mainMatches = ticket.mainNumbers.filter((n) => actualMainSet.has(n)).length;
      const euroMatches = ticket.euroNumbers.filter((e) => actualEuroSet.has(e)).length;
      const tier = evaluateEurojackpotTier(mainMatches, euroMatches) as BacktestTier | null;

      if (tier !== null) {
        winningTickets++;
        drawWon = true;
        tierMap.get(tier)!.count++;
        const def = EUROJACKPOT_PRIZE_TIERS.find((t) => t.tier === tier)!;
        allHits.push({
          date: draw.date,
          tier,
          pattern: def.pattern,
          mainMatches,
          euroMatches,
          ticketMain: ticket.mainNumbers,
          ticketEuro: ticket.euroNumbers,
          actualMain: draw.mainNumbers,
          actualEuro: draw.euroNumbers,
        });
      }
    }

    if (drawWon) drawsWithAnyPrize++;
    priorKeys.add([...draw.mainNumbers].sort((a, b) => a - b).join(','));
  }

  allHits.sort((a, b) => a.tier - b.tier);

  return {
    drawsTested,
    ticketsPerDraw,
    totalTickets,
    winningTickets,
    drawsWithAnyPrize,
    filterMatchDraws,
    tierCounts: Array.from(tierMap.values()),
    bestHit: allHits[0] ?? null,
    topHits: allHits.slice(0, 8),
    windowStartDate: historicalDraws[drawsTested - 1]?.date ?? '',
    windowEndDate: historicalDraws[0]?.date ?? '',
  };
}
```

---

## Etapa 15 — Panourile `BacktestPanel`, `JsonTab` și Integrarea în UI

### 15.1. `src/components/BacktestPanel.tsx`
```tsx
import React from 'react';
import { History } from 'lucide-react';
import type { BacktestResult } from '../types/eurojackpot';

interface BacktestPanelProps {
  allDrawsLength: number;
  btWindow: number;
  btTicketsPerDraw: number;
  isBacktesting: boolean;
  backtestResult: BacktestResult | null;
  onWindowChange: (next: number) => void;
  onTicketsPerDrawChange: (next: number) => void;
  onRunBacktest: () => void;
}

export const BacktestPanel: React.FC<BacktestPanelProps> = ({
  allDrawsLength,
  btWindow,
  btTicketsPerDraw,
  isBacktesting,
  backtestResult,
  onWindowChange,
  onTicketsPerDrawChange,
  onRunBacktest,
}) => {
  return (
    <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 space-y-4">
      <h3 className="font-display font-bold text-base sm:text-lg">
        Backtest pe Istoric (Simulare Premii Cat. 1–12)
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
        <label className="flex flex-col gap-1 text-xs font-semibold">
          <span>Fereastră istoric</span>
          <select
            value={btWindow}
            onChange={(e) => onWindowChange(Number(e.target.value))}
            className="h-10 rounded-xl bg-slate-100 dark:bg-[#1b273d] px-3 text-sm"
          >
            <option value={50}>Ultimele 50 extrageri</option>
            <option value={100}>Ultimele 100 extrageri</option>
            <option value={250}>Ultimele 250 extrageri</option>
            <option value={0}>Tot istoricul ({allDrawsLength})</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold">
          <span>Variante / extragere</span>
          <select
            value={btTicketsPerDraw}
            onChange={(e) => onTicketsPerDrawChange(Number(e.target.value))}
            className="h-10 rounded-xl bg-slate-100 dark:bg-[#1b273d] px-3 text-sm font-mono-num"
          >
            {[1, 3, 5, 10, 20].map((v) => (
              <option key={v} value={v}>
                {v} var.
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={allDrawsLength === 0 || isBacktesting}
          onClick={onRunBacktest}
          className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <History className="w-4 h-4" />
          <span>{isBacktesting ? 'Se simulează...' : 'Simulează Backtest'}</span>
        </button>
      </div>

      {backtestResult && (
        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#22304a]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num">
            <div>
              <span className="block text-slate-400">Bilete simulate</span>
              <strong className="text-base">{backtestResult.totalTickets}</strong>
            </div>
            <div>
              <span className="block text-slate-400">Bilete premiate</span>
              <strong className="text-base text-emerald-400">
                {backtestResult.winningTickets}
              </strong>
            </div>
            <div>
              <span className="block text-slate-400">Extrageri prinse</span>
              <strong className="text-base text-sky-400">
                {backtestResult.drawsWithAnyPrize} / {backtestResult.drawsTested}
              </strong>
            </div>
            <div>
              <span className="block text-slate-400">Cel mai bun scor</span>
              <strong className="text-base text-amber-400">
                {backtestResult.bestHit
                  ? `Cat. ${backtestResult.bestHit.tier} (${backtestResult.bestHit.pattern})`
                  : '—'}
              </strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
```

### 15.2. `src/components/JsonTab.tsx`
Import / Export sigur al bazei de date `draws.json`:

```tsx
import React, { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import type { Draw } from '../types/eurojackpot';
import { validateDrawsPayload } from '../utils/eurojackpotMath';

interface JsonTabProps {
  allDraws: Draw[];
  onImportDraws: (draws: Draw[]) => void;
}

export const JsonTab: React.FC<JsonTabProps> = ({ allDraws, onImportDraws }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [msg, setMsg] = useState<string>('');

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ draws: allDraws }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'draws.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const check = validateDrawsPayload(parsed);
      if (!check.valid) {
        setMsg(check.error ?? 'Format invalid.');
      } else {
        onImportDraws(check.draws);
        setMsg(`Importat cu succes: ${check.draws.length} extrageri.`);
      }
    } catch {
      setMsg('Fișier JSON corupt.');
    }
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-5 space-y-4">
      <h2 className="font-display font-bold text-lg">
        Baza de date locală ({allDraws.length} extrageri)
      </h2>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleExport}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export draws.json
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Import draws.json
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".json"
          onChange={handleFile}
          className="hidden"
        />
      </div>
      {msg && <p className="text-sm font-mono-num text-emerald-400">{msg}</p>}
    </section>
  );
};
```

### 15.3. Actualizează `src/components/GeneratorTab.tsx` (conectează BacktestPanel)
Adaugă `BacktestPanel` dedesubtul grilei de carduri din `GeneratorTab.tsx`:

```tsx
// Adaugă importurile în GeneratorTab.tsx:
import type { BacktestResult, Draw, GeneratorConfig } from '../types/eurojackpot';
import { generateCombinations, runHistoricalBacktestV2 } from '../utils/generator2Solver';
import { BacktestPanel } from './BacktestPanel';

// În interiorul componentei GeneratorTab (adaugă state-urile):
// diverseSpread: true, line4Exact: false în config-ul inițial
  const [btWindow, setBtWindow] = useState(50);
  const [btTicketsPerDraw, setBtTicketsPerDraw] = useState(5);
  const [isBacktesting, setIsBacktesting] = useState(false);
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);

  const handleRunBacktest = () => {
    setIsBacktesting(true);
    setTimeout(() => {
      setBacktestResult(
        runHistoricalBacktestV2(config, scopedDraws, {
          windowSize: btWindow,
          ticketsPerDraw: btTicketsPerDraw,
        })
      );
      setIsBacktesting(false);
    }, 10);
  };

// Și în JSX, sub <div className="grid ...">{combos.map(...)}</div>:
        <BacktestPanel
          allDrawsLength={scopedDraws.length}
          btWindow={btWindow}
          btTicketsPerDraw={btTicketsPerDraw}
          isBacktesting={isBacktesting}
          backtestResult={backtestResult}
          onWindowChange={setBtWindow}
          onTicketsPerDrawChange={setBtTicketsPerDraw}
          onRunBacktest={handleRunBacktest}
        />
```

### 15.4. Actualizează `src/App.tsx` (conectează `useExtrageriFilters`, `Fix ON/OFF` și `JsonTab`)
Înlocuiește `src/App.tsx` cu versiunea legată complet:

```tsx
import { useEffect, useMemo, useState } from 'react';
import { Moon, Pin, PinOff, RotateCcw, Sun } from 'lucide-react';
import type { Draw, TabId } from './types/eurojackpot';
import { formatPositionalSlotsLabel, sliceDrawsUpToCutoff } from './utils/eurojackpotMath';
import { useExtrageriFilters } from './hooks/useExtrageriFilters';
import { CutoffSelectorBar } from './components/CutoffSelectorBar';
import { DrawCard } from './components/DrawCard';
import { MatriceTab } from './components/MatriceTab';
import { GeneratorTab } from './components/GeneratorTab';
import { JsonTab } from './components/JsonTab';

export default function App() {
  const [tab, setTab] = useState<TabId>('extrageri');
  const [dark, setDark] = useState(true);
  const [fixMode, setFixMode] = useState(false);
  const [allDraws, setAllDraws] = useState<Draw[]>([]);
  const [cutoffDate, setCutoffDate] = useState<string>('latest');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}draws.json`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.draws)) setAllDraws(data.draws);
      })
      .catch(() => {});
  }, []);

  const cutoffSlice = useMemo(
    () => sliceDrawsUpToCutoff(allDraws, cutoffDate),
    [allDraws, cutoffDate]
  );

  const {
    selectedYear,
    setSelectedYear,
    searchNumber,
    setSearchNumber,
    searchLine4,
    setSearchLine4,
    line4Exact,
    setLine4Exact,
    posFilters,
    filteredDraws,
    togglePositionalSlot,
    applyFixModeTransition,
    handleResetFilters,
  } = useExtrageriFilters(cutoffSlice.scopedDraws);

  const years = useMemo(
    () => Array.from(new Set(cutoffSlice.scopedDraws.map((d) => d.year))).sort((a, b) => b - a),
    [cutoffSlice.scopedDraws]
  );

  const handleToggleFix = () => {
    const next = !fixMode;
    setFixMode(next);
    applyFixModeTransition(next, filteredDraws[0] ?? cutoffSlice.scopedDraws[0]);
  };

  const cutoffBar = (
    <CutoffSelectorBar
      allDraws={allDraws}
      cutoffIndex={cutoffSlice.cutoffIndex}
      scopedCount={cutoffSlice.scopedDraws.length}
      onSelectCutoffDate={setCutoffDate}
    />
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#eef2f7] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0b1220]/90 border-b border-slate-200/80 dark:border-[#1e2c44] backdrop-blur-md">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <span className="font-display font-bold text-base">Eurojackpot 2D</span>

          <nav className="flex items-center gap-5 text-sm font-semibold">
            {(['extrageri', 'generator', 'matrice', 'despre', 'json'] as TabId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`capitalize cursor-pointer ${
                  tab === id
                    ? 'text-blue-600 dark:text-sky-400'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {id === 'json' ? 'Arhivă' : id}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleFix}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono-num font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                fixMode
                  ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                  : 'border-slate-200 dark:border-[#26354f]'
              }`}
            >
              {fixMode ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
              Fix {fixMode ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="p-2 rounded-xl border border-slate-200 dark:border-[#26354f] cursor-pointer"
              aria-label="Comută tema"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 py-5">
        {tab === 'extrageri' && (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 items-start">
            <aside className="space-y-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-6.25rem)] lg:overflow-y-auto">
              {cutoffBar}
              <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-emerald-400">
                    Afișate: {filteredDraws.length} din {cutoffSlice.scopedDraws.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-[#2a3b58] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>

                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-100 dark:bg-[#1b273d] px-3 text-sm"
                >
                  <option value="all">Toți anii</option>
                  {years.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={searchNumber}
                  onChange={(e) => setSearchNumber(e.target.value)}
                  placeholder="Numere principale (ex: 1, 4, 17)..."
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-100 dark:bg-[#1b273d] px-3 text-sm"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={searchLine4}
                    onChange={(e) => setSearchLine4(e.target.value)}
                    placeholder="Cifre L4 (ex: 1, 2, 4, 7)..."
                    className="flex-1 h-10 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-100 dark:bg-[#1b273d] px-3 text-sm"
                  />
                  <label className="text-xs flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={line4Exact}
                      onChange={(e) => setLine4Exact(e.target.checked)}
                    />
                    Exact
                  </label>
                </div>

                {posFilters.main.some((v) => v !== null) && (
                  <div className="text-xs font-mono-num text-amber-400">
                    Nr. Fix: {formatPositionalSlotsLabel(posFilters.main)}
                  </div>
                )}
              </div>
            </aside>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredDraws.map((draw) => (
                <DrawCard
                  key={draw.date}
                  draw={draw}
                  onBallClick={(num, idx) => {
                    if (fixMode) {
                      togglePositionalSlot('main', idx, num);
                    } else {
                      setSearchNumber(String(num));
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {tab === 'generator' && (
          <GeneratorTab cutoffBar={cutoffBar} scopedDraws={cutoffSlice.scopedDraws} />
        )}

        {tab === 'matrice' && (
          <MatriceTab
            cutoffBar={cutoffBar}
            scopedDraws={cutoffSlice.scopedDraws}
            nextTargetDraw={cutoffSlice.nextTargetDraw}
            onSelectNumber={(num) => {
              setSearchNumber(String(num));
              setTab('extrageri');
            }}
          />
        )}

        {tab === 'despre' && (
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-6 space-y-2 text-sm">
            <h2 className="font-display font-bold text-xl">Metoda geometrică 2D</h2>
            <p>PP/PI/IP/II și L1 folosesc 0 în față pentru 1–9.</p>
            <p>Linia 3 (L3) și Linia 4 (L4) folosesc cifrele reale fără 0 în față.</p>
          </div>
        )}

        {tab === 'json' && (
          <JsonTab allDraws={allDraws} onImportDraws={(draws) => setAllDraws(draws)} />
        )}
      </main>
    </div>
  );
}
```

---

## Etapa 16 — Automatizarea datelor cu Python + GitHub Actions

Creează `.github/workflows/`:
```bash
mkdir -p .github/workflows
```

### 16.1. `.github/workflows/eurojackpot.yml`
```yaml
name: Update Eurojackpot Draws

on:
  schedule:
    # Ruleaza marti si vineri seara dupa extragere (UTC)
    - cron: '18 21,22 * * 2,5'
  workflow_dispatch:
    inputs:
      years:
        description: 'Ani de verificat (ex: 2026 sau 2026-2024; gol = anul curent)'
        required: false
        default: ''

permissions:
  contents: write

jobs:
  scrape-and-validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: |
          python -m pip install --upgrade pip
          pip install playwright
          playwright install chromium --with-deps
      - env:
          YEARS_RANGE: ${{ github.event.inputs.years }}
        run: |
          if [ -z "$YEARS_RANGE" ]; then
            YEARS_RANGE="$(date +%Y)"
          fi
          python scraper.py --years "$YEARS_RANGE"
      - run: python validate_draws.py
      - run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add public/draws.json public/years-dates.json
          if git diff --staged --quiet; then
            echo "No new draws found."
          else
            git commit -m "chore: update Eurojackpot draws ($(date +%Y-%m-%d))"
            git push
          fi
```

### 16.2. `.github/workflows/deploy.yml`
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main, master]
  workflow_dispatch:
  workflow_run:
    workflows:
      - Update Eurojackpot Draws
    types:
      - completed

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm install --no-audit --no-fund --legacy-peer-deps
      - name: Configure base path for GitHub Pages
        run: |
          if [ "${{ github.event.repository.name }}" = "${{ github.repository_owner }}.github.io" ]; then
            echo "VITE_BASE_PATH=/" >> "$GITHUB_ENV"
          else
            echo "VITE_BASE_PATH=/${{ github.event.repository.name }}/" >> "$GITHUB_ENV"
          fi
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

---

## Etapa 17 — Teste pentru `Fix ON/OFF`, `Backtest` și `validateDrawsPayload`

Adaugă acest bloc de teste în `tests/eurojackpotMath.test.ts`:

```ts
import {
  convertFiltersForFixMode,
  DEFAULT_POSITIONAL_FILTERS,
  formatPositionalSlotsLabel,
  validateDrawsPayload,
} from '../src/utils/eurojackpotMath';
import { runHistoricalBacktestV2 } from '../src/utils/generator2Solver';

describe('Extensii Partea 2: Fix ON/OFF, Validator & Backtest', () => {
  it('convertește bidirecțional Fix OFF <-> Fix ON fără pierdere de sloturi', () => {
    const toFix = convertFiltersForFixMode(
      '1, 24',
      DEFAULT_POSITIONAL_FILTERS,
      true,
      [null, null, null, null, null],
      { year: 2026, date: '08.12.2026', mainNumbers: [1, 4, 17, 24, 47], euroNumbers: [7, 8] }
    );
    assert.deepEqual(toFix.posFilters.main, [1, null, null, 24, null]);
    assert.equal(formatPositionalSlotsLabel(toFix.posFilters.main), '1, _, _, 24, _');

    const backOff = convertFiltersForFixMode(
      '',
      toFix.posFilters,
      false,
      toFix.rememberedMainSlots
    );
    assert.equal(backOff.searchNumber, '1, 24');
  });

  it('respinge date duplicate în validateDrawsPayload', () => {
    const res = validateDrawsPayload({
      draws: [
        { year: 2026, date: '15.12.2026', mainNumbers: [2, 15, 17, 27, 33], euroNumbers: [2, 9] },
        { year: 2026, date: '15.12.2026', mainNumbers: [1, 4, 17, 24, 47], euroNumbers: [7, 8] },
      ],
    });
    assert.equal(res.valid, false);
  });

  it('rulează Backtest walk-forward fără crash și calculează totalTickets', () => {
    const bt = runHistoricalBacktestV2(
      {
        count: 3,
        culoriMin: 0,
        diverseSpread: true,
        fixedMain: [null, null, null, null, null],
        fixedLine3: [null, null, null, null],
        requiredDigitsL4: [],
        line4Exact: false,
        excludeLatest: false,
      },
      [
        { year: 2026, date: '15.12.2026', mainNumbers: [2, 15, 17, 27, 33], euroNumbers: [2, 9] },
        { year: 2026, date: '11.12.2026', mainNumbers: [1, 21, 22, 27, 43], euroNumbers: [1, 2] },
      ],
      { windowSize: 2, ticketsPerDraw: 2 }
    );
    assert.equal(bt.drawsTested, 2);
    assert.equal(bt.totalTickets, 4);
  });
});
```

Rulează verificarea finală în terminal:
```bash
npm run lint
npm test
npm run build
```

> **Următorul pas:** continuă cu **`CONSTRUIESTE_PARTEA_3.md`** (Etapele 18–24) pentru a adăuga scraper-ul real Playwright (`scraper.py`), modalele interactive, sertarul mobil `MobileFilterSheet`, tab-ul `BacktestTab`, `MatricePatternDistributions`, `Optimizatorul local`, PWA Offline, `React.lazy`, `DespreTab` și checklist-ul final de publicare.
