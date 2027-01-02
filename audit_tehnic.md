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

| `TabId` | Etichetă | Componentă | Desktop (`DESKTOP_NAV_ITEMS`) | Mobil (`BOTTOM_NAV_ITEMS`, scroll orizontal `62px`) |
|---|---|---|---|---|
| `extrageri` | Extrageri | `src/components/ExtrageriTab.tsx` | Da | Da |
| `comparatie` | Compară | `src/components/ComparatieTab.tsx` | Da | Da |
| `reconstructie` | Reconstrucție | `src/components/ReconstructieTab.tsx` | Da | Da |
| `generator` | Generator | `src/components/Generator2Tab.tsx` | Da | Da |
| `matrice` | Matrice | `src/components/MatriceTab.tsx` | Da | Da |
| `backtest` | Backtest | `src/components/BacktestTab.tsx` | Da | Da |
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

### Stare actuală (actualizată — `Calibrează` și `Reconstrucție` implementate)
1. **Stare & rulare (`src/App.tsx`):**
   - `btWindow` (implicit `100`), `btTicketsPerDraw` (implicit `5`), `backtestResult`, `isBacktesting`.
   - `handleRunBacktest()` apelează `runHistoricalBacktestV2(generator2Config, scopedDraws, { windowSize: btWindow, ticketsPerDraw: btTicketsPerDraw })`.
   - `handleCalibrateFromBacktest` ajustează acoperirea/strictețea regulilor în `generator2Config` (optimizare acoperire istorică; șansa per bilet rămâne ~`2.85%` aleator Cat. 1–12).
   - `handleClearGeneratedCombos` golește strict variantele generate (păstrând filtrele), legat de singurul buton **`Reset var.`** lângă `Vezi lista`.
2. **Motor walk-forward (`src/utils/generator2Solver.ts`):**
   - Fără *look-ahead bias*: iterează cronologic din trecut spre prezent, adăugând în `priorKeys` doar extragerile strict anterioare.
   - Reutilizează exact `matchesGenerator2Draw` (pt. `filterMatchDraws`) și `generateCombinationsV2` (pt. biletele simulate și `unfilledTickets`).
3. **Generator & Reconstrucție:**
   - `GeneratorL2ToolsPanel.tsx` găzduiește exclusiv **`Filtre L2 (min / max / lipite)`**; reconstructorul invers a fost mutat în tab-ul dedicat `ReconstructieTab.tsx` (`id: 'reconstructie'`, înainte de `Generator`).
   - Butoanele duplicate `Reset` din barele `Pag.` (mobil + desktop) au fost eliminate; a rămas **`Reset`** global în bara `VAR:` și **`Reset var.`** (doar variante) lângă `Vezi lista`.
   - `JsonTab.tsx` include linkul direct **`Actualizează pe Registru`** către `https://eurojackpot-registru.ai.studio/`.

---

## 7. Note & Constrângeri Confirmate

- **Grupare cronologică în `src/components/DrawCard.tsx`:** după matricea `B / L1 / L2 / L3`:
  1. **Grup `L1` (bara violet):** `[L1]`, `Σ`, `U`, divider, `dP`, `dI`.
  2. **Grup `L2` (panoul albastru `Riglă 1–50`):** antet cu `Σ`, `U`, `±`, margini `←`/`→`, riglă și `min/max/lipite`.
  3. **Grup `L3` (bara portocalie):** `[L3]`, `Σ`, `U`, divider, `B Σ`, teal `Σ [absRoot]` (păstrat imediat după `B Σ`).
  4. **`L4` (`0–9`)** → **`VA` (`1–9`)** (antet simetric cu `L4`) → **`ML`**.
- **Contururi `Compară` pe mobil:** grosime și offset compacte fără inel dublu `ring-2 ring-amber-400` suprapus peste `matchTone`.
- **Navigare mobilă & toggle-uri `Extrageri`:** bara de jos (`landscape-slim-nav`) păstrează exact `62px` pe portrait cu scroll orizontal pentru toate cele **8 tab-uri**; butoanele `Istoric` și `Filtre` din antetul mobil stau ascunse implicit, cu stare activă/albastră **doar când bara lor este afișată**; cardurile `html.extrageri-snap [data-draw-date]` au `max-height` + `overflow-y: auto` pe ecrane scurte.
- **Test preexistent de avut în vedere:** `tests/eurojackpotMath.test.ts` nu se modifică fără cerere explicită.
- **Principiu general:** păstrează `localStorage` fallback-urile compatibile cu versiuni vechi (prin `normalizeAdvancedRules` / `normalizeGenerator2Config`) și nu adăuga date mock.
