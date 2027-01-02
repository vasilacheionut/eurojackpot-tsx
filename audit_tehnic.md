# Audit Tehnic — `eurojackpot-tsx`

Document de referință strict verificat pe codul sursă (fără presupuneri), gândit pentru onboarding rapid într-o sesiune nouă Gemini / inginerie.

---

## 1. Stack & Comenzi

- **Frontend:** React 19 + TypeScript 7 + Vite 8 + Tailwind CSS 4 + `lucide-react` + `motion` + `vite-plugin-pwa`
- **Scripturi (`package.json`):**
  - `npm run dev` — `vite --port=3000 --host=0.0.0.0`
  - `npm run build` — `vite build`
  - `npm run lint` — `tsc --noEmit`
  - `npm run test` — `tsx --test tests/*.test.ts`
- **Surse de date `draws.json` (`src/App.tsx:142–146`, `1646–1806`):**
  1. Primar (remote): `https://eurojackpot-registru.ai.studio/api/draws.json` (`REGISTRU_DRAWS_URL`)
  2. Secundar (remote): `https://raw.githubusercontent.com/vasilacheionut/eurojackpot-tsx/main/public/draws.json` (`GITHUB_DRAWS_URL`)
  3. Local bundle: `${BASE_URL}draws.json` (`DRAWS_URL`), fallback `${BASE_URL}assets/aistudio/draws_f5e0ca9e.json` (`FALLBACK_DRAWS_URL`) + cache offline `localStorage` (`ej_draws_cache_v14`).
  - Structură JSON validată prin `validateDrawsPayload` (`src/utils/eurojackpotMath.ts:1345–1411`): `{ "draws": Draw[] }`, sortat descrescător (`[0]` = cea mai nouă extragere, `[N-1]` = cea mai veche).

---

## 2. Tab-uri Active

Definite în `TabId` (`src/types/eurojackpot.ts:215–222`) și randate condițional în `src/App.tsx:2512–2778`:

| `TabId` | Etichetă | Componentă | Desktop (`DESKTOP_NAV_ITEMS`, `App.tsx:205–217`) | Mobil (`BOTTOM_NAV_ITEMS`, `App.tsx:219–230`) |
|---|---|---|---|---|
| `extrageri` | Extrageri | `src/components/ExtrageriTab.tsx` | Da | Da |
| `comparatie` | Compară | `src/components/ComparatieTab.tsx` | Da | Da |
| `generator` | Generator | `src/components/Generator2Tab.tsx` | Da | Da |
| `matrice` | Matrice | `src/components/MatriceTab.tsx` | Da | Da |
| `backtest` | Backtest | `src/components/BacktestTab.tsx` | Da | **Nu** (accesibil prin `onOpenBacktest` din `Generator2Tab.tsx:2581–2590`, `2696–2707`, `5043–5054`) |
| `despre` | Despre | `src/components/DespreTab.tsx` | Da | Da |
| `json` | Arhivă | `src/components/JsonTab.tsx` | Da | Da |

---

## 3. Sursa Unică de Adevăr pentru Filtre și Reguli

### A. Logică & Tipuri (unică în tot proiectul)
- **Tipuri:** `src/types/eurojackpot.ts`
  - `AdvancedFilterRuleKey` (linii `53–108`) — include și cheile recente: `l1P`, `l1I`, `distinctAbs`, `absRoot`
  - `HeaderQuickFilters` (linii `122–137`) — `piEvenCounts`, `halvesLowCounts`, `culoriCounts`, `ppCounts`, `piCounts`, `ipCounts`, `iiCounts`, `l1Sums`, `l2Sums`, `l3Sums`, `l1Uniques`, `l2Uniques`, `l3Uniques`, `bDigitSums`
  - `PositionalFilters` (linii `139–147`) — `main[5]`, `euro[2]`, `line1[5]`, `euroLine1[2]`, `line2[4]`, `euroLine2[1]`, `line3[4]`
  - `Generator2Config` (linii `185–213`) — reunește toate căutările rapide (`search*`), `posFilters`, `headerFilters`, `advancedRules`, `excludeLatest`, `diverseSpread`, `generateMode` (`'batch' | 'all'`).
- **Calcul & evaluare reguli:** `src/utils/eurojackpotMath.ts`
  - `DEFAULT_ADVANCED_RULES` (linii `79–135`), `DEFAULT_HEADER_QUICK_FILTERS` (`1123–1138`), `DEFAULT_POSITIONAL_FILTERS` (`1000–1008`)
  - `getDrawMetrics(draw)` (`253–356`, cu cache `WeakMap`)
  - `matchesAdvancedRules` (`540–648`), `matchesHeaderQuickFilters` (`1213–1270`), `matchesPositionalFilters` (`1072–1121`)
  - `matchesSearchNumbers` / `matchesEuroSearchNumbers` / `matchesMainLine1Diffs` / `matchesEuroLine1Diffs` / `matchesMainLine2Diffs` / `matchesEuroLine2Diffs` / `matchesMainLine3Diffs` / `matchesMainLine4Digits` / `matchesMainAbsValues` (`807–998`)
- **Solver & agregator unificat:** `src/utils/generator2Solver.ts`
  - `DEFAULT_GENERATOR2_CONFIG` (`63–91`), `normalizeGenerator2Config` (`107–169`)
  - `matchesGenerator2Draw` (`195–239`) — evaluare unificată a tuturor filtrelor dintr-un `Generator2Config`
  - `compileMainSolverSpec` (`487–915`) — compilare cu arc-consistency și pruning DFS
  - `generateCombinationsV2` (`1759+`), `enumerateAllCombinationsV2` (`1989+`)

### B. Stare Runtime (două instanțe separate!)
Nu presupune că **Extrageri** și **Generator** împart automat aceeași stare live:
1. **`useExtrageriFilters(scopedDraws)`** (`src/hooks/useExtrageriFilters.ts:245`, apelat în `src/App.tsx:430–480`) — stare independentă pentru tab-ul **Extrageri**.
2. **`generator2Config`** (`src/App.tsx:493–500`, persistat în `localStorage` sub cheia `ej_generator2_state_v14`) — **sursa unică partajată** între:
   - **Generator** (`Generator2Tab`)
   - **Compară** (`ComparatieTab`)
   - **Backtest** (`BacktestTab` → `runHistoricalBacktestV2`)
   - **Optimizatorul Local** (`LocalAdvisorModal`)
- Transferul între `Extrageri` și `Generator` se face explicit prin `onImportFromExtrageri` / `onSendToExtrageri` (`src/App.tsx:2603–2604`).

---

## 4. Formule Matematice Confirmate (`src/utils/eurojackpotMath.ts`)

| Indicator | Câmp `DrawMetrics` | Formulă exactă | Detalii critice |
|---|---|---|---|
| **`B Σ`** | `bDigitSum` (linii `294–298`) | Suma cifrelor individuale din `mainNumbers` via `getSingularDigitCounts(main)` | Fără zero în față pentru `1–9` (ex. `6` contribuie `6`, `21` contribuie `2+1=3`). |
| **`VA` (1–9)** | `absValues` (`175–179`, `300`) | `getAbsoluteValue(n) = ((n - 1) % 9) + 1` (pt. `n > 0`) | Rădăcină digitală 1–9 (ex. `10→1`, `35→8`, `47→2`). |
| **`VA Σ` (intern)** | `absSum` (`303–309`) | Suma valorilor absolute individuale `sum(absValues)` | **Atenție:** calculat și stocat în `DrawMetrics`, **neafișat** în `DrawCard.tsx`. |
| **`VA Σ` (afișat ca `Σ [N]`)** | `absRoot` (`314`) | `getAbsoluteValue(main.reduce((a, n) => a + n, 0))` | Matematic egală cu rădăcina digitală a lui `B Σ` și `absSum`. Afișat ca buton selectabil `Σ [N]` **imediat după `B Σ`**, pe bara `L1 dP/dI` (`DrawCard.tsx:1657–1687`). |
| **`L1`** | `line1` (`144–155`, `283`) | `|c1 - c2|`, unde `c1 = floor(n/10)`, `c2 = n % 10` | **Păstrează zero în față** pt. `1–9` (`06 → |0-6| = 6`). |
| **`L1 Σ`** | calculat la nevoie (`DrawCard.tsx:1387`, `math.ts:562`) | `sum(m.line1)` | Pare/impare: `l1EvenCount` (`dP`), `l1OddCount` (`dI`). |
| **`L2 [d1,d2,d3,d4]`** | `line2` (`289–292`) | `d_k = |main[k+1] - main[k]|` pt. `k = 0..3` | `mainNumbers` sunt sortate crescător. |
| **`L2 Σ`** | calculat (`DrawCard.tsx:1388`, `math.ts:565`) | `sum(m.line2)` (= `main[4] - main[0]`, optimizat așa în `solver.ts:1087`) | Numit și **Anvergură**. |
| **`min / max / lipite`** | evaluat din `line2` (`math.ts:580–588`, `DrawCard.tsx:1297–1388`) | `l2Min = min(line2)`, `l2Max = max(line2)`, `lipite = line2.filter(g => g === 1).length` | `lipite` = număr perechi consecutive (`d_k === 1`). |
| **`L3`** | `line3` (`207–217`, `291`) | `|(left % 10) - getMarginalStartDigit(right)|` | **Fără zero în față** pt. `right < 10` (`getMarginalStartDigit(n) = n < 10 ? n : floor(n/10)`). |
| **`L3 Σ`** | calculat (`DrawCard.tsx:1389`, `math.ts:568`) | `sum(m.line3)` | Diferă conceptual de `L1` la numere de o cifră. |

---

## 5. Teste Verificate Direct (`npx tsx` pe `getDrawMetrics`)

| Extragere | `mainNumbers` | `B Σ` | `VA` / `absSum` / **`absRoot`** | `L1` / `L1 Σ` | `L2 [d1,d2,d3,d4]` / `L2 Σ` | `min` / `max` / `lipite` | `L3` / `L3 Σ` |
|---|---|---:|---|---|---|---|---|
| **#1020** (`29.12.2026`) | `[6, 7, 21, 35, 47]` | **35** | `[6, 7, 3, 8, 2]` / `26` / **8** | `[6, 7, 1, 2, 3]` / **19** | `[1, 14, 14, 12]` / **41** | `1` / `14` / `1` | `[1, 5, 2, 1]` / **9** |
| **#1021** (`01.01.2027`) | `[11, 20, 24, 40, 49]` | **27** | `[2, 2, 6, 4, 4]` / `18` / **9** | `[0, 2, 2, 4, 5]` / **13** | `[9, 4, 16, 9]` / **38** | `4` / `16` / `0` | `[1, 2, 0, 4]` / **7** |

> **Notă strictă de date:** În `public/draws.json` local există `1017` extrageri (ultima este `29.12.2026: [6, 7, 21, 35, 47] + [4, 12]`, index `#1017`; `01.01.2027` lipsește). Numerotarea `#1020` / `#1021` corespunde arhivei primare remote (`REGISTRU_DRAWS_URL`).

---

## 6. Legătura Backtest ↔ Generator

### Stare actuală (unidirecțională)
1. **Stare & rulare (`src/App.tsx:507–510`, `1182–1199`):**
   - `btWindow` (implicit `100`), `btTicketsPerDraw` (implicit `5`), `backtestResult`, `isBacktesting`.
   - `handleRunBacktest()` apelează `runHistoricalBacktestV2(generator2Config, scopedDraws, { windowSize: btWindow, ticketsPerDraw: btTicketsPerDraw })`.
   - `useEffect` la `App.tsx:1182–1184` invalidează automat `backtestResult` (`setBacktestResult(null)`) ori de câte ori se schimbă `generator2Config` sau `scopedDraws`.
2. **Motor walk-forward (`src/utils/generator2Solver.ts:2602–2757`):**
   - Fără *look-ahead bias*: iterează cronologic din trecut spre prezent, adăugând în `priorKeys` doar extragerile strict anterioare.
   - Reutilizează exact `matchesGenerator2Draw` (pt. `filterMatchDraws`) și `generateCombinationsV2` (pt. biletele simulate și `unfilledTickets`).
   - Întoarce `BacktestResult` (`drawsTested`, `ticketsPerDraw`, `totalTickets`, `winningTickets`, `drawsWithAnyPrize`, `filterMatchDraws`, `relaxedTickets`, `unfilledTickets`, `tierCounts[12]`, `bestHit`, `topHits`, `windowStartDate`, `windowEndDate`).
3. **Generator (`src/components/Generator2Tab.tsx`):**
   - Primește doar `onOpenBacktest={() => handleTabChange('backtest')}` (`App.tsx:2652`).
   - Butoane existente în `Generator2Tab.tsx`: sidebar desktop (`2581–2590`), bara mobilă (`2696–2707`), footer (`5043–5054`).
   - **Nu primește** `backtestResult` și nu poate aplica calibrări înapoi.
4. **Helper secundar existent (`src/utils/localAdvisor.ts:1946`, `2480–2494`):**
   - `EUROJACKPOT_RANDOM_BASELINE_PCT = 2.85` (rata aleatorie de bază pt. orice premiu Cat. 1–12).
   - `evaluateQuickBacktestSummary(cfg, draws, windowSize = 50)` — apelat în prezent doar din `LocalAdvisorModal.tsx:283`, `601`.

### Propunere minimă pentru butonul „Calibrează din Backtest” (3 modificări punctuale)
1. **Funcție pură nouă** în `src/utils/generator2Solver.ts` (sau `src/utils/localAdvisor.ts`):
   - `calibrateConfigFromBacktest(config: Generator2Config, result: BacktestResult, scopedDraws: Draw[], windowSize: number)`
   - Folosește exclusiv fereastra `scopedDraws.slice(0, windowSize)` și metricile din `result` (`unfilledTickets`, `filterMatchDraws / drawsTested`):
     - Dacă `unfilledTickets > 0` sau rata `filterMatchDraws` e prea mică → relaxează progresiv regulile cele mai restrictive.
     - Dacă rata de acoperire e prea largă → restrânge spre valorile/intervalele dominante din fereastra istorică analizată.
2. **Wiring în `src/App.tsx` (lângă linia `2652`):**
   - Adaugă `handleCalibrateFromBacktest`: dacă `backtestResult === null`, rulează întâi rapid `evaluateQuickBacktestSummary(generator2Config, scopedDraws, btWindow)`, aplică `setGenerator2Config(next)`, golește `lockedCombos2`, și afișează un rezumat clar în `gen2StatusMessage`.
   - Pasează `backtestResult` și `onCalibrateFromBacktest` în `<Generator2Tab />`.
3. **UI minim în `src/components/Generator2Tab.tsx`:**
   - Adaugă butonul compact **„Calibrează din Backtest”** lângă `Testează regulile în Backtest` (sidebar desktop ~`2590` și bara mobilă ~`2707`).
   - Etichetare onestă obligatorie: ajustarea optimizează **acoperirea / strictețea filtrului pe trecut**, nu modifică probabilitatea matematică intrinsecă per bilet (~`2.85%` aleator pt. Cat. 1–12).

---

## 7. Note & Constrângeri pentru Modificări Viitoare

- **UI recent confirmat în `src/components/DrawCard.tsx`:** butonul selectabil `Σ [N]` (`absRoot`) a fost mutat din antetul `VA 1–9` imediat după `B Σ` pe bara `L1 dP/dI`; antetul `VA 1–9` rămâne simetric cu `L4` (`Prezente: X/9 · Lipsă [Y]`).
- **Navigare mobilă:** bara de jos (`landscape-slim-nav`) păstrează înălțimea standard `62px` pe portrait în toate tab-urile (inclusiv `Extrageri`); stilurile slim rămân doar pentru compact landscape.
- **Test preexistent de avut în vedere:** `tests/eurojackpotMath.test.ts` avea o neconcordanță cunoscută legată de câmpul `bDigitSums` într-un obiect așteptat; nu modifica decât dacă se cere explicit.
- **Principiu general:** păstrează `localStorage` fallback-urile compatibile cu versiuni vechi (prin `normalizeAdvancedRules` / `normalizeGenerator2Config`) și nu adăuga date mock.
