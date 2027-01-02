# Ghid complet de studiu și reproducere de la 0 — **Lotto 5/50 Eurojackpot**

Acest document este manualul tău complet pentru a înțelege din temelii cum funcționează aplicația, cum o poți reconstrui singur de la zero și cum să o prezinți convingător la un interviu tehnic în IT.

---

## Cuprins

1. [Ce este proiectul și ce problemă rezolvă (Pe scurt)](#1-ce-este-proiectul-și-ce-problemă-rezolvă-pe-scurt)
2. [Tehnologii și unelte folosite (De ce fiecare)](#2-tehnologii-și-unelte-folosite-de-ce-fiecare)
3. [Structura completă a proiectului: Ce e STANDARD vs. Ce e CODUL NOSTRU](#3-structura-completă-a-proiectului-ce-e-standard-vs-ce-e-codul-nostru)
4. [Inima proiectului: Ideea matematică și amprenta 2D](#4-inima-proiectului-ideea-matematică-și-amprenta-2d)
5. [Arhitectura și fluxul de date (Cum comunică fișierele între ele)](#5-arhitectura-și-fluxul-de-date-cum-comunică-fișierele-între-ele)
6. [Motoarele din spate (Algoritmi de nivel de interviu)](#6-motoarele-din-spate-algoritmi-de-nivel-de-interviu)
7. [Automatizarea datelor și publicarea (Python + CI/CD)](#7-automatizarea-datelor-și-publicarea-python--cicd)
8. [Cum reproducem proiectul de la ZERO, pas cu pas](#8-cum-reproducem-proiectul-de-la-zero-pas-cu-pas)
9. [Cum prezinți proiectul la un interviu IT (+ Întrebări și răspunsuri)](#9-cum-prezinți-proiectul-la-un-interviu-it--întrebări-și-răspunsuri)
10. [Cheat Sheet final de memorat înainte de interviu](#10-cheat-sheet-final-de-memorat-înainte-de-interviu)

---

## 1. Ce este proiectul și ce problemă rezolvă (Pe scurt)

**Lotto 5/50 Eurojackpot** este o aplicație web **PWA (Progressive Web App)**, 100% client-side (rulează direct în browser și funcționează și offline), care analizează istoricul complet al extragerilor Eurojackpot (**1.017 extrageri locale**, `23.03.2012 – 29.12.2026`, sursă primară remote `https://eurojackpot-registru.ai.studio/api/draws.json` + fallback GitHub / local).

În loc să privească numerele doar ca valori izolate (`1..50` și `Euro 1..12`), aplicația transformă fiecare extragere într-o **amprentă geometrică multi-strat** grupată cronologic pe card (**L1** violet `Σ/U | dP/dI` → **L2** `Riglă 1–50` `Σ/U/±` și `min/max/lipite` → **L3** portocaliu `Σ/U | B Σ/Σ[N]` → **L4** `0–9` → **VA** `1–9` → **ML**) și oferă:
1. **Explorare și filtrare în timp real** (`Extrageri`), căutare `Fix OFF / ON`, `Marcate (X)` (`★ X/5`), toggle-uri mobile independente **Istoric** și **Filtre** (ascunse implicit, active/albastre doar când sunt afișate) și scroll vertical pe cardurile înalte pe ecrane scurte.
2. **Comparație & Reconstrucție inversă**: `Compară` (contururi mobile curate fără suprapunere) și pagina dedicată **`Reconstrucție`** (`d1 d2 d3 d4` → variante `5/50` exacte, înainte de `Generator`).
3. **Generator combinatoric bazat pe constrângeri (CSP Solver)** cu **`Filtre L2`**, **`Calibrează din Backtest`**, un singur buton **`Reset var.`** lângă `Vezi lista` și Backtesting cronologic *walk-forward* fără scurgere de informații din viitor.
4. **Analiză statistică** (`Matrice`: `1–50`, `1–25 / 26–50 & Pare / Impare`, `VA 1–9`, `Margini & Anvergură` cu bile nesuprapuse și marcator `2px`) și **Amprente istorice / Excludere 25 din 50**.
5. **Simulare temporală globală („Istoric până la”)** și **8 tab-uri** disponibile atât pe desktop cât și pe bara fixă de jos de pe mobil (`62px`, scroll orizontal).
6. **Actualizare date** prin **`eurojackpot-registru.ai.studio`** (link direct **`Actualizează pe Registru`** în `Arhivă`), scraper Python + validare automată + publicare pe GitHub Pages.

---

## 2. Tehnologii și unelte folosite (De ce fiecare)

### Stack-ul principal (Frontend & Logică)
| Tehnologie | Rol în proiect | De ce a fost aleasă (de spus la interviu) |
| :--- | :--- | :--- |
| **React 19** (`react`, `react-dom`) | Construirea interfeței din componente reactive | Separare clară pe componente și hook-uri; `React.memo` și `React.lazy` pentru performanță pe 1000+ carduri. |
| **TypeScript** (`typescript`, `tsx`) | Tipizare statică peste JavaScript | Previne bug-uri de date (ex. confuzia între indici `0..4`, cifre `0..9`, bile `1..50`, moduri `Fix ON/OFF`) înainte de rulare. |
| **Vite 8** (`vite`, `@vitejs/plugin-react`) | Build tool și server de dezvoltare rapid | Pornire instantanee, împărțire automată pe chunk-uri (code splitting) și build optimizat în `dist/`. |
| **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/vite`) | Stilizare utility-first + Dark/Light mode | Design responsive rapid (1 coloană pe mobil, 2–3 coloane + sidebar sticky pe desktop), zero CSS mort în producție. |
| **Lucide React** (`lucide-react`) | Iconițe SVG ușoare | Tree-shaking bun (se includ în bundle doar iconițele importate). |
| **Vite PWA + Workbox** (`vite-plugin-pwa`) | Instalare pe telefon/desktop + mod Offline | Cache automat al fișierelor și al lui `draws.json`, astfel încât aplicația merge și fără internet. |
| **Node Test Runner + `tsx`** (`node --test`) | Teste unitare automate (`npm test`) | Rulează fișiere `.test.ts` direct fără configurări greoaie (40 teste automate). |

### Stack-ul de automatizare a datelor (Backend / CI-CD)
| Tehnologie | Rol în proiect | De ce a fost aleasă |
| :--- | :--- | :--- |
| **Python 3.12 + Playwright** (`scraper.py`) | Colectare automată a extragerilor noi de pe `eurojackpot.com` | Site-ul oficial încarcă datele dinamic cu Angular/JS; Playwright controlează un browser Chromium headless real. |
| **Script de validare Python** (`validate_draws.py`) | Verifică integritatea `public/draws.json` | Asigură sortare descrescătoare, unicitate date, limite `1–50` / `1–12` și detectează date blocate/duplicate. |
| **GitHub Actions** (`.github/workflows/`) | Rulează scraper-ul marți și vineri + face deploy automat | Automatizare completă: extrage datele -> validează -> face commit -> reconstruiește -> publică pe GitHub Pages. |

> **Notă sinceră importantă pentru interviu:** În `package.json` există și câteva pachete din șablonul de pornire (`express`, `dotenv`, `@google/genai`, `motion`) care **nu sunt importate în codul din `src/`**, deoarece aplicația finală este o aplicație **100% statică / client-side SPA** (Single Page Application) fără server Node necesar în producție. Să știi asta demonstrează că îți cunoști propriul `package.json` și nu pretinzi lucruri false!

---

## 3. Structura completă a proiectului: Ce e STANDARD vs. Ce e CODUL NOSTRU

Când deschizi folderul proiectului, trebuie să știi imediat să separi **scheletul standard** (configurări pe care le are aproape orice proiect React + Vite) de **fișierele scrise special pentru ideea acestui proiect**.

```text
proiect/
├── index.html                        # [STANDARD + EDITAT] Punctul de intrare HTML, fonturi, meta PWA
├── package.json                      # [STANDARD + EDITAT] Dependențe și scripturi (dev, build, lint, test)
├── tsconfig.json                     # [STANDARD] Configurare compilator TypeScript
├── vite.config.ts                    # [STANDARD + PWA] Configurare Vite, Tailwind, PWA Workbox
├── metadata.json                     # [PLATFORMĂ] Nume și descriere aplicație
├── public/
│   ├── draws.json                    # [DATE PROIECT] Baza completă cu 1.016 extrageri Eurojackpot
│   ├── years-dates.json              # [DATE PROIECT] Evidența datelor extragerilor pe ani (pt. scraper)
│   ├── pwa-192x192.png               # [ASSET PWA] Iconițe aplicație instalabilă
│   ├── pwa-512x512.png               # [ASSET PWA]
│   ├── pwa-maskable-512x512.png      # [ASSET PWA]
│   └── apple-touch-icon.png          # [ASSET PWA]
├── scraper.py                        # [COD PROIECT - DATA] Scraper Playwright pentru eurojackpot.com
├── validate_draws.py                 # [COD PROIECT - DATA] Validator strict pentru public/draws.json
├── .github/workflows/
│   ├── eurojackpot.yml               # [CI/CD PROIECT] Cron marți & vineri pentru scraper + commit
│   └── deploy.yml                    # [CI/CD PROIECT] Build Vite + Deploy pe GitHub Pages
├── tests/
│   └── eurojackpotMath.test.ts       # [COD PROIECT - TESTE] 40 teste automate (math, filtre, solver, cutoff)
└── src/
    ├── main.tsx                      # [STANDARD + PWA] Montează <App /> și înregistrează Service Worker
    ├── index.css                     # [STANDARD + TEMĂ] Tailwind v4, fonturi, dark mode, scrollbar custom
    ├── App.tsx                       # [CREIERUL UI] Starea globală, tab-urile, cutoff-ul, sincronizările
    ├── types/
    │   └── eurojackpot.ts            # [COD PROIECT] Toate interfețele și tipurile TypeScript
    ├── utils/
    │   ├── eurojackpotMath.ts        # [INIMA MATEMATICĂ] Calcule 2D, L1–L4, VA 1–9, filtre, Fix ON/OFF, cutoff
    │   ├── fingerprintStats.ts       # [ANALIZĂ ORB] Amprente istorice (χ²) & Excludere 25 din 50
    │   ├── generator2Solver.ts       # [MOTORUL ALGORITMIC] CSP Solver, Backtracking MRV, Backtest
    │   ├── localAdvisor.ts           # [ASISTENT LOCAL] 5 sub-tab-uri, Amprenta L1 (5+2), coduri Fix, chat (23 prompturi)
    │   ├── repeatStats.ts            # [STATISTICĂ] Repetări consecutive (28 filtre vs. bază) & ancore stabile
    │   └── presetStorage.ts          # [COD PROIECT] Citire/sanitizare liste salvate din localStorage
    ├── hooks/
    │   ├── useExtrageriFilters.ts    # [COD PROIECT] Starea tuturor filtrelor + conversie Fix ON/OFF
    │   ├── useOnlineStatus.ts        # [COD PROIECT] Detectează online/offline în browser
    │   └── usePWAInstall.ts          # [COD PROIECT] Gestionează butonul de instalare PWA
    └── components/
        ├── AdvisorGuidedFlow.tsx     # [UI PROIECT] Flux ghidat pas-cu-pas în Optimizatorul Local
        ├── CutoffSelectorBar.tsx     # [UI PROIECT] Bara globală „Istoric” (păstrată și cu filtre ascunse pe mobil)
        ├── ComparatieTab.tsx         # [UI PROIECT] Pagina Compară (Istoric vs Viitor, Repetări & Amprente)
        ├── DrawCard.tsx              # [UI PROIECT] Card 5+2 (B/L1–L4, VA 1–9, riglă anti-suprapunere, ★ X/5)
        ├── DrawLabelInfoModal.tsx    # [UI PROIECT] Dialog explicații locale la apăsare lungă (~0,5 s)
        ├── DrawRulerRow.tsx          # [UI PROIECT] Mod Doar riglă (Matrice −40, liste G3/G5)
        ├── ExtrageriTab.tsx          # [UI PROIECT] Tab Extrageri (bară Marcate, filtre, grilă carduri)
        ├── FingerprintPanel.tsx      # [UI PROIECT] Panou Amprente istorice & Excludere 25 din 50
        ├── Generator2Tab.tsx         # [UI PROIECT] Tab Generator (sortare independentă Live/Țintă, huntStats)
        ├── BacktestPanel.tsx         # [UI PROIECT] Panoul de simulare premii Cat. 1–12 pe istoric
        ├── MatriceHalvesAndAbsSection.tsx # [UI PROIECT] 1–25/26–50 & Pare/Impare + Valoare absolută (VA 1–9)
        ├── MatriceTab.tsx            # [UI PROIECT] Matrice 1–50, L4, Euro, Selectează Acum, Margini 2px
        ├── LocalAdvisorModal.tsx     # [UI PROIECT] Optimizator local (5 sub-tab-uri incl. Ghid & Amprente)
        ├── DespreTab.tsx             # [UI PROIECT] Ghid interactiv (cuprins sticky 10 capitole, incl. Compară)
        ├── JsonTab.tsx               # [UI PROIECT] Tab Arhivă: Import/Export JSON/CSV, adăugare manuală
        ├── AdvancedFiltersModal.tsx  # [UI PROIECT] Fereastră filtre avansate (47 reguli)
        ├── NumbersSelectorModal.tsx  # [UI PROIECT] Fereastră selecție vizuală bile, L1–L4, VA 1–9, Fix
        ├── SettingsModal.tsx         # [UI PROIECT] Setări pe tab-uri glisabile orizontal
        ├── OfflineIndicator.tsx      # [UI PROIECT] Indicator stare offline
        └── PWAInstallButton.tsx      # [UI PROIECT] Buton instalare aplicație
```

### Cum deosebești rapid la un interviu:
* **Fișierele standard (configurație/infrastructură):** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/index.css`. Acestea pregătesc mediul (React, TypeScript, Tailwind, PWA).
* **Fișierele unde stă „ideea” noastră:**
  1. **Matematica pură (fără React):** `src/types/eurojackpot.ts` + `src/utils/eurojackpotMath.ts`.
  2. **Algoritmii de căutare & simulare (fără React):** `src/utils/generator2Solver.ts`.
  3. **Managementul stării & filtrării:** `src/hooks/useExtrageriFilters.ts` + `src/App.tsx`.
  4. **Interfața vizuală:** `src/components/*`.

> **Principiu arhitectural excelent de menționat la interviu:** **Separarea logicii de UI (Separation of Concerns).** Tot calculul matematic (`eurojackpotMath.ts`) și tot solver-ul (`generator2Solver.ts`) sunt scrise în **TypeScript pur**, fără niciun import din React. De aceea le putem testa în 2 secunde direct din terminal cu `npm test`, fără browser!

---

## 4. Inima proiectului: Ideea matematică și amprenta 2D

Orice extragere din `draws.json` are forma:
```json
{
  "year": 2026,
  "date": "08.12.2026",
  "mainNumbers": [1, 4, 17, 24, 47],
  "euroNumbers": [7, 8]
}
```
Funcția `getDrawMetrics(draw)` din `src/utils/eurojackpotMath.ts` calculează pentru acest obiect **6 straturi de informație**:

### Stratul 0 — Antetul cardului (Statistici clasice + Diversitate cromatică)
* **Par / Impar:** numărul de valori pare (`p`) și impare (`i`) din `mainNumbers`. Pe exemplu `[1, 4, 17, 24, 47]`: `2P · 3I`.
* **Jumătăți (`lowCount` / `highCount`):** câte numere sunt în `1–25` și câte în `26–50`. Pe exemplu: `1–25: 4 · 26–50: 1`.
* **Culori `X/4`:** câte dintre cele 4 clase de paritate 2D (`PP`, `PI`, `IP`, `II`) sunt prezente în cele 5 bile principale.

### Stratul 1 — Paritatea 2D pe ambele cifre (`PP`, `PI`, `IP`, `II`)
Aici, fiecare număr din `1..50` este văzut ca pereche de două cifre `(c1, c2)`, unde pentru numerele `1–9` se pune **`0` în față** (`c1 = 0`, cifră pară!):
* `c1 = Math.floor(n / 10)` (zecile)
* `c2 = n % 10` (unitățile)
* **PP (Bleumarin):** `c1` par, `c2` par (ex: `02, 04, 20, 24, 48`)
* **PI (Verde):** `c1` par, `c2` impar (ex: `01, 25, 47`)
* **IP (Violet):** `c1` impar, `c2` par (ex: `12, 34, 50`)
* **II (Roșu):** `c1` impar, `c2` impar (ex: `11, 17, 37`)

Pe `[1, 4, 17, 24, 47]` -> `01(PI), 04(PP), 17(II), 24(PP), 47(PI)` -> `Culori 3/4` (`2PP · 2PI · 1II`).

### Stratul 2 — Linia 1 (`L1`): Distanța internă `|c1 - c2|`
Se calculează tot cu `0` în față pentru `1–9`:
$$\text{L1}(n) = |c_1 - c_2|$$
* Pentru `1` (`01`): `|0 - 1| = 1`
* Pentru `4` (`04`): `|0 - 4| = 4`
* Pentru `17`: `|1 - 7| = 6`
* Pentru `24`: `|2 - 4| = 2`
* Pentru `47`: `|4 - 7| = 3`
Rezultat pe exemplu: `L1 = [1, 4, 6, 2, 3]` (și pentru Euro `7, 8`: `[7, 8]`).

### Stratul 3 — Linia 2 (`L2`): Pasul dintre numere alăturate
Diferența absolută dintre două bile consecutive sortate:
$$\text{L2}_i = |n_{i+1} - n_i| = n_{i+1} - n_i$$
Pe `[1, 4, 17, 24, 47]`:
* `4 - 1 = 3`
* `17 - 4 = 13`
* `24 - 17 = 7`
* `47 - 24 = 23`
Rezultat: `L2 = [3, 13, 7, 23]` (4 valori, plasate între bile; când `L2 = 1`, bila se evidențiază cu verde pe `DrawCard`). La Euro: `|8 - 7| = 1`. Pe card apare direct panoul albastru **`[L2] Riglă 1–50 · B1–B5`** structurat în 3 rânduri: antet (`↔ anvergură · ±echilibru`), rigla (`← B1−1` / `50−B5 →`) și subsolul (`(1) · min [X] · max [Y] · lipite [Z] · (50)`, cu capetele `1` și `50` reprezentate ca mini-bile neutre conturate și `lipite` numărând pașii `L2 = 1`, mereu vizibil și clicabil, inclusiv la `0`).

### Stratul 4 — Linia 3 (`L3`): Tranziția între cifrele marginale (**fără `0` în față pentru `1–9`**)
Aici leagă **ultima cifră** a numărului din stânga cu **prima cifră reală** a numărului din dreapta:
$$\text{L3}(a, b) = |(a \bmod 10) - \text{getMarginalStartDigit}(b)|$$
unde:
$$\text{getMarginalStartDigit}(b) = \begin{cases} b, & \text{dacă } b < 10 \\ \lfloor b / 10 \rfloor, & \text{dacă } b \ge 10 \end{cases}$$

**De ce e crucial acest detaliu (caz real rezolvat în proiect):**
Inițial, programul folosea `c1 = 0` și pentru `L3`, așa că între `1` și `4` calcula `|1 - 0| = 1` (pentru `01 -> 04`), ceea ce era greșit față de diferența reală `|1 - 4| = 3`. Acum:
* `1 → 4`: `|1 - 4| = 3`
* `4 → 17`: `|4 - 1| = 3`
* `17 → 24`: `|7 - 2| = 5`
* `24 → 47`: `|4 - 4| = 0`
Rezultat: `L3 = [3, 3, 5, 0]`, în timp ce `01–09` rămâne intact pentru culorile `PP/PI/IP/II` și `L1`! Pe `DrawCard`, aceeași regulă afișează și **puntea portocalie `L3 Euro`** sub `L2 Euro` ori de câte ori `E2 ∈ {10, 11, 12}` și valoarea diferă de `L2` (ex. `4 → 12`: `L2 = 8`, dar `L3 = |4 - 1| = 3`).

### Stratul 5 — Linia 4 (`L4`): Spectrul cifrelor singulare `0–9`
Numără de câte ori apare fiecare cifră `0..9` în **cele 5 numere principale**, tot fără `0` în față pentru `1–9` (și fără numerele Euro).
Pe `[1, 4, 17, 24, 47]`: cifrele extrase sunt `1`, `4`, `1`, `7`, `2`, `4`, `4`, `7` -> `1(2×), 2(1×), 4(3×), 7(2×)` -> `Prezente: 4/10 · Lipsă: 6`.

### Stratul 6 — Valoare absolută (`VA 1–9`, reducere teosofică)
Reduce fiecare număr la o singură cifră `1–9` prin adunarea repetată a cifrelor (ex. `19 → 1+9=10 → 1`, `38 → 3+8=11 → 2`). Afișat pe card în rândul teal `VA` (`B1–B5 + E1–E2`, spectru `1–9`, `Prezente/9`, `Lipsă`, `Răd. Σ`) și agregat în `Matrice → VA 1–9` (`MatriceHalvesAndAbsSection.tsx`).

### Optimizări de performanță în `eurojackpotMath.ts`
1. **Lookup Table (`NUMBER_ANALYSIS_LUT`):** Valorile `c1`, `c2`, `category`, `digitDiff` pentru numerele `0..50` se calculează o singură dată la pornirea aplicației. `analyzeNumber(n)` face o citire dintr-un array în timp $O(1)$.
2. **`WeakMap` Cache (`DRAW_METRICS_CACHE`):** Când filtrăm sau randăm **1.016** carduri, `getDrawMetrics(draw)` returnează rezultatul calculat din `WeakMap` dacă referințele `mainNumbers` și `euroNumbers` nu s-au schimbat — zero recalculări inutile și zero *memory leaks*.

---

## 5. Arhitectura și fluxul de date (Cum comunică fișierele între ele)

### 1. Unde locuiește starea globală? (**Single Source of Truth**)
Componenta rădăcină `src/App.tsx` coordonează toată aplicația:
* Încarcă `draws.json` (cu fallback local și cache în `localStorage` sub cheia `ej_draws_cache_v14`).
* Ține starea globală pentru:
  * **Tab-ul activ** (`extrageri | generator | matrice | despre | json`)
  * **Tema** (`dark` / `light`), **Zoom**, **Mod Fix (`fixMode`)**
  * **Data limită globală (`cutoffDate`)** — cheia `ej_cutoff_date_v14`
  * **Starea Generatorului (`generator2Config`)** — cheia `ej_generator2_state_v14`
  * **Listele salvate** (`savedNumberPresets`, `savedFilterPresets`)
* Delegează toate filtrele din Extrageri către custom hook-ul `useExtrageriFilters(scopedDraws)`.

### 2. Fluxul cronologic al „Simulării în timp” (`Istoric până la`)
Acesta este unul dintre cele mai curate fluxuri din aplicație:
```text
allDraws (1.016 extrageri, sortate descrescător [0]=cea mai nouă ... [1015]=cea mai veche)
   │
   ▼  sliceDrawsUpToCutoff(allDraws, cutoffDate)
   │
   ├──► scopedDraws     = allDraws.slice(idx)        // strict extragerile <= cutoffDate
   ├──► cutoffDraw      = allDraws[idx]              // ex. #1000
   └──► nextTargetDraw  = allDraws[idx - 1] ?? null  // ex. #1001 (ascunsă până la "Arată & Compară")
```
* Dacă utilizatorul alege `#1000`, atunci **Extrageri**, **Generator**, **Backtest**, **Matrice** și **Despre** primesc **doar `scopedDraws`** (de la `#1` la `#1000`).
* Nicio componentă de calcul nu are acces la `#1001..#1016`, cu excepția verificării finale (`nextTargetDraw`) atunci când apeși explicit **Arată**.

### 3. Performanța UI (Lazy Loading & Memoization)
* Doar `ExtrageriTab` (tab-ul de start) se încarcă imediat.
* `Generator2Tab`, `MatriceTab`, `DespreTab`, `JsonTab`, `AdvancedFiltersModal` și `NumbersSelectorModal` sunt încărcate cu **`React.lazy()` + `<Suspense>`** abia când utilizatorul le deschide.
* `ExtrageriTab` folosește paginare incrementală (`PAGE_SIZE = 60` carduri randate inițial + buton de încărcare) și `React.memo`, astfel încât scroll-ul rămâne fluid și pe telefon.

### 4. Sincronizarea bidirecțională între tab-uri
* Din **Matrice** poți da click pe un număr / Euro / cifră și sari direct în **Extrageri** cu filtrul aplicat, sau poți trimite selecții direct în **Generator** (`handleSendToGenerator`).
* Din **Extrageri** poți importa toate regulile în **Generator** (`Preia din Extrageri`) și invers (`Trimite în Extrageri`), cu activare automată `Fix ON` dacă există sloturi poziționale sau `L4 Exact`.

---

## 6. Motoarele din spate (Algoritmi de nivel de interviu)

### A. Filtrarea și modul `Fix ON / OFF` (`useExtrageriFilters.ts` + `eurojackpotMath.ts`)
Aplicația suportă simultan două moduri:
1. **Modul Aleator (`Fix OFF`):** cauți numere sau valori pe `L1..L4` oriunde apar în extragere, cu praguri configurabile (`Toate`, `Min 5`, `Min 4`, `Min 3`, `Min 2`, `Măcar 1`).
2. **Modul Pozițional (`Fix ON`):** dai click direct pe o bilă dintr-un card (ex. bila 1 sau săgeata 1 de pe L3) și filtrezi strict pe coloana aceea (`posFilters.main[0] = 1`, `posFilters.line3[0] = 3`), iar pe Linia 4 poți activa **`L4 Exact`** (extragerea are *doar* cifrele selectate, fără alte cifre în plus).
* **Detaliu inteligent (`convertFiltersForFixMode`):** când comuți între `Fix ON` și `Fix OFF`, aplicația păstrează selecțiile și memorează pozițiile anterioare în `rememberedPosRef` ca să nu pierzi coloana aleasă.

### B. Motorul Generatorului (`generator2Solver.ts`) — Constraint Satisfaction Problem (CSP)
De ce nu poți genera combinații doar cu „alege 5 numere la întâmplare până se potrivesc”?
Pentru că dacă utilizatorul pune reguli stricte (ex: `Bila 1 = 1`, `L3[0] = 3`, `Culori = 4/4`, `L4 Exact = {1,2,4,7}`), probabilitatea aleatorie scade sub 1 din milioane și browserul s-ar bloca!

De aceea, `generateCombinationsV2()` folosește o arhitectură în **3 faze**:

#### Faza 1: Compilarea constrângerilor & Reducerea domeniilor (`compileMainSolverSpec`)
* Construiește 5 domenii posibile `posDomains[0..4]` (ce numere sunt permise pe fiecare poziție `Bila 1 .. Bila 5`).
* Elimină din start valorile imposibile după: regulile `bila1..bila5`, jumătăți (`1–25` / `26–50`), paritate, `L1`, clase `PP/PI/IP/II` interzise, cifre interzise (`digitX = 0`) și „Fără ultima extragere”.
* **Arc Consistency pe muchiile adiacente (`0↔1↔2↔3↔4`):** propagă constrângerile în buclă `while (changed)` — un număr `y` rămâne în `posDomains[edge]` doar dacă există măcar un `x > y` în `posDomains[edge+1]` care respectă `L2` (`x - y`) și `L3` (`getLine3Transition(y, x)`). Dacă vreun domeniu ajunge vid, știe instantaneu că **combinația de reguli este imposibilă**, fără să piardă timp!

#### Faza 2: Selectarea căii de rezolvare
* **Random Fast-Path** (`pickRandomMainSample`): când *nu* există constrângeri poziționale/adiacente stricte (`posFilters`, `L2`, `L3`, `L4 Exact`), eșantionează rapid din domeniile pre-filtrate și verifică prin `matchesGenerator2Draw`.
* **Backtracking cu Forward Checking & MRV** (`runBacktrackPass`): când regulile sunt strânse/poziționale:
  * **MRV (Minimum Remaining Values):** la fiecare pas, algoritmul nu merge orb de la stânga la dreapta, ci alege **poziția liberă cu cele mai puține numere valide rămase**! Asta detectează fundăturile imediat și taie exponențial spațiul de căutare.
  * **Forward Checking + Pruning:** verifică în timp real dacă mai pot fi satisfăcute cotele rămase (`P/I`, `low/high`, `PP/PI/IP/II`, cifrele necesare și interzise, `L1..L4`, `Culori`), apoi continuă recursiv cu limită de pași (`maxBacktrackSteps`) ca să nu înghețe UI-ul.

#### Faza 3: Diversitate și unicitate istorică
* Construiește un `Set<string>` cu toate combinațiile istorice din `historicalDraws` (`"1,4,17,24,47"`): verificarea de duplicat istoric durează **$O(1)$**.
* Dacă **`Diversitate maximă`** este bifat, scorizează candidații în funcție de cât de des au fost deja folosite numerele în variantele anterioare ale lotului curent (`usedFreq`), împrăștiind bilele pe tot spectrul disponibil.

### C. Walk-Forward Backtest (`runHistoricalBacktestV2`)
Simulează ce ar fi produs regulile curente pe ultimele `50 / 100 / 250 / Toate` extrageri:
* Pornește cronologic de la cea mai veche extragere din fereastră spre cea mai nouă.
* **Regulă anti-trișare (zero *look-ahead bias*):** când simulează biletele pentru extragerea de la data $t$, solver-ul vede **strict istoricul anterior** ($t-1$ și mai vechi). Astfel, combinația reală de la data $t$ nu este exclusă artificial ca „duplicat istoric”.
* Evaluează fiecare bilet generat față de extragerea reală de la $t$ folosind tabelul oficial cu cele **12 categorii de premii Eurojackpot** (`5+2` = Cat. 1 până la `2+1` = Cat. 12).

### D. Matricea și evaluarea retrospectivă (`MatriceTab.tsx` + `evaluateMatrixAgainstTarget`)
Calculează într-o singură trecere pe `activeDraws`:
* Frecvența (`freq`) și întârzierea / absența (`lastSeen`, adică câte extrageri au trecut de la ultima apariție) pentru `1–50`, `Euro 1–12`, cifrele `0–9` (`L4`), `L1`, `L2` și `L3`.
* Dacă istoricul e oprit în trecut (`nextTargetDraw !== null`), la apăsarea **Arată & Compară** calculează automat câte bile reale au fost în **Top 10 Fierbinți**, **Top 10 Absente** și **Top 3 Cifre**.

---

## 7. Automatizarea datelor și publicarea (Python + CI/CD)

Proiectul are un flux complet automatizat în `.github/workflows/`:

1. **`scraper.py`** (rulează prin `eurojackpot.yml` în fiecare **marți și vineri** la `21:18` și `22:18` UTC):
   * Deschide `https://www.eurojackpot.com/` cu **Playwright Chromium**.
   * Acceptă eventualul banner de cookie-uri, citește anii (`select[formcontrolname="jahr"]`) și datele (`select[formcontrolname="datum"]`).
   * Sare peste datele deja salvate în `public/draws.json` (actualizare incrementală rapidă!) și extrage doar extragerile noi din `.winning-number`.
   * Sortează descrescător după dată și salvează `public/draws.json` și `public/years-dates.json`.
2. **`validate_draws.py`**:
   * Verifică formatul `DD.MM.YYYY`, să nu existe date duplicate, să fie strict ordonate descrescător, `year` să corespundă cu anul din dată, `mainNumbers` (5 unice în `1..50`), `euroNumbers` (2 unice în `1..12`) și ca scraper-ul să nu fi citit același rezultat blocat de 3 ori la rând.
3. **Commit & Deploy (`deploy.yml`)**:
   * Dacă sunt extrageri noi, GitHub Actions face commit automat; la finalizarea workflow-ului, `deploy.yml` setează automat `VITE_BASE_PATH` pentru GitHub Pages, rulează `npm run build` și publică folderul `dist/`.

---

## 8. Cum reproducem proiectul de la ZERO, pas cu pas

Dacă vrei să refaci aplicația cu mâna ta într-un folder gol, aceasta este ordinea exactă de lucru:

### Pasul 0 — Cerințe pe calculator
* **Node.js 22+** (include `npm`)
* **Python 3.12+** (doar dacă vrei să rulezi și `scraper.py`)
* Un editor (VS Code) + Git

### Pasul 1 — Creezi scheletul React + TypeScript + Vite
```bash
npm create vite@latest eurojackpot-app -- --template react-ts
cd eurojackpot-app
npm install
```

### Pasul 2 — Instalezi pachetele necesare
```bash
npm install lucide-react
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa tsx
```
*(Exact acestea sunt dependențele reale folosite în aplicație!)*

### Pasul 3 — Configurezi Vite, Tailwind CSS v4, fonturile și PWA
1. În **`src/index.css`**, pui la început:
   ```css
   @import "tailwindcss";
   @custom-variant dark (&:where(.dark, .dark *));
   ```
   Apoi definești variabilele de fonturi (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono` cu `tabular-nums`), `scrollbar-gutter: stable` și clasele `.zoom-on` / `.zoom-off`.
2. În **`index.html`**, setezi `<html lang="ro" class="dark">`, meta-tagurile PWA/OG, iconițele și link-ul Google Fonts.
3. În **`vite.config.ts`**, adaugi pluginurile `react()`, `tailwindcss()` și `VitePWA({ registerType: 'autoUpdate', ... })` care precachează `draws.json` și resursele statice în Workbox.
4. În **`src/main.tsx`**, apelezi `registerSW({ immediate: true })` din `virtual:pwa-register`.
5. În **`package.json`**, adaugi scripturile:
   `"lint": "tsc --noEmit"` și `"test": "tsx --test tests/*.test.ts"`.

### Pasul 4 — Pregătești baza de date și scripturile Python
1. Creezi **`scraper.py`** (cu Playwright) și **`validate_draws.py`**.
2. Rulezi local o dată pentru a genera `public/draws.json` și `public/years-dates.json`:
   ```bash
   pip install playwright
   playwright install chromium
   python scraper.py --years 2026-2012
   python validate_draws.py
   ```
3. Pui iconițele PWA în `public/` (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`).

### Pasul 5 — Scrii „Fundamentul”: Tipuri + Matematică + Teste (TDD)
1. **`src/types/eurojackpot.ts`**: definești `Draw`, `ParityCategory`, `NumberAnalysis`, `DrawMetrics`, `AdvancedFilterRules`, `PositionalFilters`, `HeaderQuickFilters`, `Generator2Config`, `BacktestResult`.
2. **`src/utils/eurojackpotMath.ts`**:
   * `analyzeNumber()` + LUT `0..50` (păstrează `0` în față la `1–9`)
   * `getMarginalStartDigit()` & `getLine3Transition()` (**fără `0` în față la `1–9`**)
   * `getSingularDigitCounts()` (spectrul `0–9` pentru `L4`)
   * `getDrawMetrics()` + `WeakMap` cache
   * funcțiile `matches*` (caută numere, `L1–L4`, sloturi `Fix`, header, reguli avansate)
   * `convertFiltersForFixMode()` (comutare `Fix OFF <-> Fix ON`)
   * `sliceDrawsUpToCutoff()`, `evaluateComboAgainstTarget()`, `evaluateMatrixAgainstTarget()`
   * `evaluateEurojackpotTier()` (cele 12 categorii oficiale)
3. **`tests/eurojackpotMath.test.ts`**: scrii teste unitare pentru fiecare funcție de mai sus și verifici cu `npm test`.

### Pasul 6 — Scrii motorul combinatoric (`src/utils/generator2Solver.ts`)
1. `getValidEuroPairsV2()` — generează toate perechile Euro valide din `(1..12)` (maxim $\binom{12}{2} = 66$ perechi).
2. `compileMainSolverSpec()` — construiește domeniile pe poziții + *Arc Consistency* pe `L2` și `L3`.
3. `pickRandomMainSample()` (Fast-Path) și `runBacktrackPass()` (Backtracking cu Forward Checking & MRV).
4. `generateCombinationsV2()` + `runHistoricalBacktestV2()` + preseturi rapide.
5. Adaugi teste în `tests/eurojackpotMath.test.ts` pentru solver și backtest.

### Pasul 7 — Scrii hook-urile și storage-ul (`src/hooks/`, `src/utils/presetStorage.ts`)
1. `presetStorage.ts` — citire/validare sigură din `localStorage` (ca aplicația să nu crape nici dacă datele salvate sunt corupte).
2. `useExtrageriFilters.ts` — centralizează toate filtrele tab-ului Extrageri, persistența lor în `localStorage` și `rememberedPosRef` pentru `Fix ON/OFF`.
3. `useOnlineStatus.ts` și `usePWAInstall.ts` — evenimentele browserului `online`, `offline`, `beforeinstallprompt`, `appinstalled`.

### Pasul 8 — Construiești interfața modulară (`src/components/` și `src/App.tsx`)
Ordinea logică de construcție a componentelor:
1. **`DrawCard.tsx`** — celula vizuală de bază (bile colorate + L1, L2, L3, L4 + click pe orice element pentru filtrare rapidă).
2. **`CutoffSelectorBar.tsx`** — bara de simulare temporală (`< [dropdown] >` + `Prezent`).
3. **`NumbersSelectorModal.tsx` & `AdvancedFiltersModal.tsx`** — ferestrele de selecție + management liste salvate.
4. **`ExtrageriTab.tsx`** — sidebar sticky stânga (84px offset pe desktop) + grilă responsive (1/2/3 carduri pe rând).
5. **`BacktestPanel.tsx` & `Generator2Tab.tsx`** — configurator + rezultate generate + panou unificat **`Live | Țintă | Ambele`** (coloane paralele, borduri/sortare emerald pentru Live și amber pentru Țintă; în `Simulare ON` pe desktop pornește și rămâne pe **`Ambele`** la navigarea între pagini, sincronizând 1:1 `Live`/`Țintă` cu **`Compară`** — care în `Simulare OFF` arată `penultima → ultima` în timp ce `Live` din Generator urmărește ultima extragere).
6. **`MatriceTab.tsx`** — tabele/grile pentru `1–50`, `Euro 1–12`, `0–9`, distribuții `L1–L3`, riglele grafice **`Margini & Anvergură (1–50)`** + **`Euro · Distanța L1 & Punte L3`**, comutator `Tot istoricul` vs. `Filtrat`.
7. **`DespreTab.tsx`, `LocalAdvisorModal.tsx` & `JsonTab.tsx`** — ghidul interactiv (**16 secțiuni**, **3 exemple live**), optimizatorul local cu **Amprenta L1 (`5+2`)** + tab-ul **Arhivă** (management bază de date locală/import CSV/JSON).
8. **`App.tsx`** — leagă totul: fetch inițial `draws.json`, lazy-loading tab-uri (`React.lazy`), bară de navigare sus pe desktop / jos pe mobil, comunicare între tab-uri.

### Pasul 9 — Verificare și automatizare GitHub
1. Rulezi local verificările complete:
   ```bash
   npm run lint    # 0 erori TypeScript
   npm test        # 40/40 teste trecute
   npm run build   # generează dist/ + Service Worker PWA
   ```
2. Adaugi `.github/workflows/eurojackpot.yml` și `.github/workflows/deploy.yml` și urci codul pe GitHub.

---

## 9. Cum prezinți proiectul la un interviu IT (+ Întrebări și răspunsuri)

### A. Discursul de 60 de secunde (Structura: Context → Arhitectură → Provocare tehnică → Rezultat)
> *"Am construit **Lotto 5/50 Eurojackpot**, o aplicație web PWA în React 19, TypeScript și Tailwind CSS v4, care analizează statistic peste 1000 de extrageri reale și generează combinații respectând constrângeri complexe.*
> *Arhitectural, am separat complet logica de matematică și algoritmi în module TypeScript pure față de stratul de UI. Motorul de generare nu face brute-force aleator: compilează regulile utilizatorului într-un Constraint Satisfaction Problem, reduce domeniile prin Arc Consistency și folosește Backtracking cu Forward Checking și heuristică MRV, evitând totodată duplicatele istorice în $O(1)$ cu `Set`.*
> *Pe partea de date, am automatizat colectarea extragerilor cu un scraper Python + Playwright în GitHub Actions, urmat de validare automată și deploy continuu pe GitHub Pages, iar aplicația funcționează și offline ca PWA. Tot nucleul algoritmic este acoperit de o suită de 29 de teste automate."*

---

### B. Întrebări grele pe care ți le poate pune un Senior / Tech Lead (și răspunsurile exacte)

#### 1. „De ce ai folosit un solver CSP cu Backtracking + MRV și nu ai ales pur și simplu numere aleatorii până se potrivesc?”
> *Răspuns:* Când sunt active filtre multi-strat (poziții fixe `Bila 1..5`, tranziții adiacente `L2`/`L3`, set exact de cifre `L4`), probabilitatea ca un bilet pur aleator să respecte toate regulile poate fi sub $0.0001\%$ sau chiar $0\%$ (reguli contradictorii). Solver-ul din `generator2Solver.ts` reduce mai întâi domeniile per poziție, aplică **Arc Consistency** pe perechile adiacente pentru a detecta imediat imposibilitățile, apoi alege în backtracking poziția cea mai constrânsă (**MRV**), tăind ramurile invalide din fașă. Păstrez un *Random Fast-Path* doar când nu există constrângeri poziționale/adiacente stricte.

#### 2. „Cum te asiguri că Backtest-ul pe istoric nu trișează (nu are *look-ahead bias*)?”
> *Răspuns:* În `runHistoricalBacktestV2`, simularea este strict cronologică (*walk-forward*): la evaluarea extragerii de la momentul $t$, motorul primește exclusiv felia de istoric anterioară ($t-1$ și mai veche). În plus, avem o funcție globală `sliceDrawsUpToCutoff` care taie întreg istoricul aplicației la orice dată aleasă de utilizator (`#1..#1016`), astfel încât nici Matricea, nici Generatorul nu văd extragerile viitoare până când utilizatorul nu apasă explicit *Arată*.

#### 3. „Ai avut probleme de performanță randând și recalculând metrici pe 1.016 extrageri?”
> *Răspuns:* Da, calculul repetat al metricilor 2D (`L1..L4`, parități) la fiecare filtrare ar fi încetinit interfața. Am rezolvat asta în două locuri:
> 1. Un **Lookup Table static** (`NUMBER_ANALYSIS_LUT`) pentru numerele `0..50`, care transformă analiza cifrelor în acces $O(1)$.
> 2. Un cache bazat pe **`WeakMap`** (`DRAW_METRICS_CACHE`) indexat pe obiectul `Draw`, care previne recalcularea metricilor fără să rețină obiecte inutile în memorie.
> În UI, am folosit `React.lazy` pentru tab-urile secundare/modale și paginare incrementală (`60` de carduri odată) în `ExtrageriTab`.

#### 4. „Povestește-mi despre un bug real greu pe care l-ai depistat și cum l-ai rezolvat.”
> *Răspuns (ai două exemple reale din acest proiect!):*
> * **Exemplul 1 (Domeniu / Matematică):** La tranziția `L3` (cifre marginale), pentru extragerea `1, 4, 17, 24, 47`, aplicația calcula inițial `1 → 4` ca `01 → 04` și obținea `|1 - 0| = 1` în loc de `|1 - 4| = 3`, pentru că refolosea funcția de paritate 2D (care pune `0` în față la `1–9`). Am izolat un helper dedicat `getMarginalStartDigit` și `getLine3Transition`, păstrând `01–09` doar pentru paritatea `PP/PI/IP/II` și `L1`, am actualizat atât filtrele cât și *Arc Consistency* și backtracking-ul din solver, și am adăugat teste unitare dedicate.
> * **Exemplul 2 (State / Data Scope):** Tab-ul `Matrice` folosea inițial filtrul de an/extrageri din `Extrageri` peste `cutoff`, ceea ce amesteca comparația istorică atunci când voiai să verifici Top 10 Fierbinți/Absente strict până la o extragere din trecut (`#1000` vs `#1001`). Am separat sursa de date implicită pe `scopedDraws` cu un comutator explicit (`Tot istoricul` vs `Filtrat`) și o funcție pură `evaluateMatrixAgainstTarget` testată automat.

#### 5. „De ce ai ales Playwright în Python pentru scraping în loc de un simplu `requests` / `fetch`?”
> *Răspuns:* Pagina sursă (`eurojackpot.com`) este o aplicație SPA în Angular unde dropdown-urile de an și dată declanșează cereri asincrone și actualizează DOM-ul dinamic. Cu `requests` primeam doar HTML-ul gol inițial. Playwright controlează un browser headless real, așteaptă actualizarea elementelor `.winning-number`, face actualizare incrementală (sare peste datele deja existente în `draws.json`), iar apoi `validate_draws.py` blochează orice anomalie (date duplicate, sortare greșită sau citiri blocate pe același set de numere).

#### 6. „Cum funcționează aplicația offline ca PWA?”
> *Răspuns:* Folosesc `vite-plugin-pwa` cu strategie `autoUpdate` și Workbox pentru precaching-ul bundle-ului JS/CSS, iconițelor și fișierului `public/draws.json`. În plus, la prima încărcare cu succes, `App.tsx` salvează `draws.json` și în `localStorage`, având un lanț complet de fallback: `custom/network -> localStorage -> offline indicator`, iar `usePWAInstall` gestionează evenimentul `beforeinstallprompt` pentru instalare nativă.

#### 7. „Cum gestionezi Dark / Light mode în Tailwind CSS v4?”
> *Răspuns:* În Tailwind v4, clasele `dark:*` urmăresc implicit preferința sistemului de operare (`prefers-color-scheme`). Pentru ca comutatorul manual de temă (care adaugă/scoate clasa `.dark` pe `<html>`) să funcționeze, am configurat `@custom-variant dark (&:where(.dark, .dark *));` în `src/index.css` și am sincronizat `<meta name="theme-color">` și `localStorage`.

#### 8. „De ce ai folosit `tsx --test` în loc de Jest?”
> *Răspuns:* Node.js modern are un test runner nativ (`node:test` + `node:assert/strict`), iar combinat cu `tsx` rulează direct fișiere `.test.ts` în ~2 secunde, fără configurări suplimentare de Babel/Jest. Testăm funcțiile pure de matematică, solver-ul, filtrele și cut-off-ul temporal.

#### 9. „Cum ai prevenit layout jump-ul sau overflow-ul pe desktop vs mobil?”
> *Răspuns:* Am folosit o grilă CSS adaptivă (`grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr]`) cu sidebar `sticky` aliniat matematic cu înălțimea header-ului plus padding-ul containerului (`top-[84px]`, limitat la `max-h-[calc(100vh-6.25rem)] overflow-y-auto`), `scrollbar-gutter: stable` pe `html` ca apariția scrollbar-ului să nu deplaseze pagina și `tabular-nums` (`JetBrains Mono`) pe cifre ca lățimea numerică să nu sară.

#### 10. „Ce ai îmbunătăți dacă proiectul ar crește la nivel de produs multi-utilizator?”
> *Răspuns (gândire de Senior):*
> 1. Mutarea calculului greu de Backtest (`20 variante × 1000 extrageri`) într-un **Web Worker**, ca thread-ul principal de UI să rămână la 60fps în timpul simulărilor lungi.
> 2. Adăugarea sincronizării opționale în cloud (ex: Firebase Auth + Firestore) pentru listele de numere și filtrele salvate între dispozitive.
> 3. Adăugarea de teste End-to-End (Playwright) și pentru fluxurile principale din UI, nu doar teste unitare pe algoritmi.

---

## 10. Cheat Sheet final de memorat înainte de interviu

| Întrebare rapidă | Răspuns într-o frază |
| :--- | :--- |
| **Ce tip de aplicație e?** | React 19 + TypeScript + Vite 8 + Tailwind v4 PWA (offline-first). |
| **Unde e logica de business?** | `src/utils/eurojackpotMath.ts` (matematică & filtre), `src/utils/generator2Solver.ts` (CSP + Backtest) și `src/utils/repeatStats.ts` (repetări consecutive vs. bază). |
| **Ce structuri de date optimizează viteza?** | Lookup Table static (`0..50`), `WeakMap` pentru cache pe `Draw`, `Set<string>` pentru duplicate istorice în $O(1)$. |
| **Ce algoritm folosește Generatorul?** | Compilare domenii + Arc Consistency pe `L2`/`L3` + Backtracking cu Forward Checking și MRV (plus Fast-Path aleator). |
| **Cum se actualizează datele?** | GitHub Actions rulează `scraper.py` (Playwright) marți/vineri -> `validate_draws.py` -> commit -> deploy pe GitHub Pages (`1.016` extrageri, `23.03.2012 – 25.12.2026`). |
| **Cum verifici că nu ai stricat nimic?** | `npm run lint` (TypeScript strict), `npm test` (teste unitare), `npm run build` (bundle producție + PWA). |

> **Actualizare recentă (UI & analiză):** **Valoare absolută (`VA 1–9`)** pe card & Matrice; **`1–25 / 26–50 & Pare / Impare`** (`MatriceHalvesAndAbsSection.tsx`); **`Selectează Acum`**, bară persistentă **`Marcate (X)`**, insignă **`★ X/5`** și contur gros offset tip Compară (**alb / închis = `Acum`**, **galben = `Marcat`**); **`Amprente istorice` & `Excludere 25 din 50`** (`fingerprintStats.ts` + `FingerprintPanel.tsx`); **`L2 Riglă 1–50`** cu bile numerotate nesuprapuse + **marcator central uniform de `2px` (`1–25 | 26–50`)** pe toate riglele; **mobil vertical (`< 768px`)** pornește implicit cu filtrele ascunse (`hideBarsPortrait = true`), păstrând bara **`Istoric`** și subțiind meniul de jos la `46px` cu bordura completă vizibilă; **Optimizator Local** extins la **5 sub-tab-uri** și **23 de comenzi rapide**.
