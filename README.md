# Lotto 5/50 Eurojackpot

**Lotto 5/50 Eurojackpot** este o aplicație web progresivă (**PWA**) cu suport **offline-first**, construită cu **React 19**, **TypeScript 7**, **Vite 8** și **Tailwind CSS v4**, dedicată analizei statistice a istoricului complet Eurojackpot (**1.017 extrageri locale**, `23.03.2012 – 29.12.2026`, cu sursă primară remote `eurojackpot-registru.ai.studio/api/draws.json`), filtrării multi-criteriu (**47 de filtre avansate**, inclusiv `VA 1–9`, `Σ/U`, `Pași & Riglă 1–50`, `Euro L3` și poziții fixe `Fix ON / OFF`), analizei de **Amprente istorice & Excludere 25 din 50** + repetări consecutive (**28 de filtre** vs. bază aleatorie), reconstrucției inverse **`Reconstrucție L2 → Variante`**, modului **`Doar riglă`** (inclusiv **`Matrice −40`** și liste permanente `G3/G5`), vizualizării prin matrice (`1–50`, `1–25 / 26–50 & Pare / Impare`, `VA 1–9`) și distribuții de tipare 1:1 cu cardul, generării combinatorice exacte (CSP) cu **`Filtre L2`**, backtest-ului *walk-forward* cu **`Calibrează`** și unui optimizator statistic care rulează 100% local în browser.

---

## Funcționalități principale

### 1. Bară Globală, Simulare în Timp (`Sim. ON / OFF`) & Mod `Fix ON / OFF`
- **`Sim. ON / OFF` & bara `Istoric:`**: butonul `Sim.` comută rapid între simularea pe ultima extragere anterioară (`ON`) și `Prezent` (`OFF`), iar selectorul cronologic fixat permanent sub antet (`◀ / ▶`, `−10 / +10` pe desktop — ascunse pe mobil pentru spațiu —, `Prezent / Prez.` când simularea este activă și listă completă de la `#1 · 23.03.2012` până la prezent) îți permite să alegi orice dată. Când te oprești la o dată din trecut, toate secțiunile (**Extrageri**, **Compară**, **Reconstrucție**, **Generator**, **Matrice**, **Backtest**, **Optimizator local**, modalele de selecție/filtre și **Despre**) lucrează strict pe extragerile de până la data selectată, ascunzând complet extragerile viitoare (fără *look-ahead bias*).
- **Comutator global `Fix ON / OFF`** în antet (sincronizat și în fereastra de selecție și pe cipurile active din Generator):
  - **`Fix OFF` (Aleator)**: caută și potrivește numerele sau diferențele în orice poziție/ordine (`All / ≥5 / ≥4 / ≥3 / ≥2 / ≥1`).
  - **`Fix ON` (Pozițional pe coloane)**: blochează exact pe coloana selectată (`Poz 1–5` pe bilele principale și `L1`, `Poz 1–2` pe Euro și `Euro L1`, `Poz 1–4` pe `L2` și `L3`, `Euro L2`), iar pe **Linia 4** permite activarea modului **`Fix exact`** (doar cifrele selectate, fără cifre suplimentare în cele 5 numere principale).
  - La comutarea bidirecțională `Fix ON ↔ Fix OFF`, selecțiile active se convertesc automat și își păstrează coloanele memorate.
- **Navigare adaptivă (8 tab-uri desktop & mobil)**:
  - **Desktop (`md+`)**: 8 tab-uri în antet — `Extrageri`, `Compară`, `Reconstrucție`, `Generator`, `Matrice`, `Backtest`, `Despre`, `Arhivă`.
  - **Mobil (`< md`)**: bară fixă în zona de jos (`62px`) **glisabilă orizontal**, cu toate cele 8 tab-uri (`Extrageri`, `Compară`, `Reconstrucție`, `Generator`, `Matrice`, `Backtest`, `Despre`, `Arhivă`), indicatoare discrete `‹ / ›` și suport wheel.
  - **Antet compact, Mobil vertical & Setări pe tab-uri**: buton **Acasă**, **Optimizator local**, `Sim. ON / OFF`, `Fix ON / OFF`, `Zoom ON / OFF`, plus gruparea fixă din dreapta (**Temă**, butoanele independente **`Arată / Ascunde Istoric`** și **`Arată / Ascunde Filtre`** — ambele ascunse implicit pe **mobil vertical `< 768px`**, cu aspect neutru când sunt ascunse și evidențiate albastru **doar când bara respectivă este afișată** —, switch-ul direct **Doar riglă** și **Setări**). Pe ecrane scurte de telefon, cardul din `Extrageri` permite și scroll vertical intern. Fereastra **Setări** (`SettingsModal.tsx`) este organizată pe **tab-uri glisabile orizontal** (`Ecran` + fiecare tab din aplicație).

### 2. Extrageri, Mod `Doar riglă`, Pagina `Compară`, `Reconstrucție L2`, Filtre Avansate & Liste Salvate
- Consultarea completă a istoricului (`public/draws.json` / sursă remote) sortat cronologic descrescător, cu **bară mobilă fixă** sub antet (ascunsă implicit pe mobil vertical prin `Arată / Ascunde Filtre`), panou desktop **deschis implicit** și bară persistentă **`Marcate (X)` + `Șterge`** pentru numerele marcate cu **`Selectează Acum`** (contur gros **galben** și insignă **`★ X/5`** pe card). Include **modul `Doar riglă`** (`Tip riglă`: `Standard 1–50` / **`2 grupe 1–25 | 26–50`** implicit + toate cele **9 moduri de numere**, inclusiv **`Matrice −40`**), liste complete **`G3/G5`** și comutator **`stickyMainNumbers`**.
- **Interacțiune directă cu cardul (`DrawCard`) — grupat cronologic pe linii**: după matricea `B / L1 / L2 / L3`, fiecare card grupează toate selecțiile liniei la locul lor: **L1 (violet)** (`Σ, U | dP, dI`) → **L2 (albastru `Riglă 1–50`)** (`Σ, U, ±`, margini, bile nesuprapuse, marcator central `2px` și `min/max/lipite`) → **L3 (portocaliu)** (`Σ, U | B Σ, Σ[N]`) → **L4 (`0–9`)** → **VA (`1–9`)** → **ML**. Apăsarea lungă (~0,5 s) deschide explicația locală cu calculul exact pe extragere.
- **Pagina `Compară` (`ComparatieTab.tsx`)**: amplasată între **Extrageri** și **Reconstrucție**, afișează față în față **`Istoric`** (verde) și **`Viitor`** (auriu) cu culorile direct pe cardurile `DrawCard` (contururi rafinate pe mobil fără inele duble suprapuse), mod **`Ambele`** implicit de la tabletă (`≥768px`), panoul **`Repetări`** (`src/utils/repeatStats.ts` — 28 de filtre + **`Generează cu ancore`**) și panoul **`Amprente` & `Excludere 25 din 50`**.
- **Pagina `Reconstrucție` (`ReconstructieTab.tsx`)**: amplasată înainte de **Generator**, transformă invers orice 4 distanțe pozitive `L2` (`d1 d2 d3 d4`, sumă `S ≤ 49`) în toate variantele exacte `5/50` posibile, cu filtre opționale exacte (`B Σ`, `VA Σ`, `L1 Σ`, `L3 Σ`), 5 carduri de statistici (`Suma, Max teo., Min/Max, Lipite, Potrivite`), preseturi, export `.txt`, **`În Generator`** și **`Compară #1`**.
- **Liste & Selecție (`NumbersSelectorModal`)**: fereastră pe tot ecranul cu previzualizare live `Se potrivesc: X din Y`, grilă `1–50`, `Euro 1–12`, `L1–L4`, selecție directă **`Σ` / `U`** pe fiecare linie, sloturi poziționale `Fix ON / OFF`, badge-uri rapide de antet și **Liste numere salvate** (salvare, încărcare instant, redenumire, ștergere în `localStorage`).
- **47 de Filtre Avansate (`AdvancedFiltersModal`)** cu **6 butoane independente de salt rapid** (`Tipare · Bile · L1 · L2 · L3 · L4`, contor propriu colorat & *scroll-spy* direct pe fiecare linie, ca în `Selecție`), previzualizare în timp real, operatori (`=`, `<=`, `>=`) cu săgeată `ChevronDown` uniformă și **Liste filtre salvate**:
  - **Paritate & Jumătăți**: `Pare (P)` / `Impare (I)`, `1–25` / `26–50`, `Euro Pare (0–2)`;
  - **Culori & Clase 2D**: acoperire `Culori (1–4)` și clasele `PP`, `PI`, `IP`, `II`;
  - **Poziția bilelor**: limite pe fiecare bilă sortată (`Bila 1–5`, `Euro 1–2`);
  - **Liniile de distanțe (`L1–L3`)**: organizate pe linii (`L1 violet · L2 albastru · L3 portocaliu`), cu `L1/L2/L3 Euro`, prag `≥1..Toate`, **`Σ` (Sumă)**, **`U` (Valori unice)** și sub-secțiunea **`Pași & Riglă (1–50)`** (`Pas min L2`, `Gol max L2`, `Bile lipite`, `Gol stânga`, `Gol dreapta`, `Echilibru |st−dr|`, plus preseturi `0 bile lipite` / `Centrate ±5`);
  - **Linia 4 · Cifre 0–9**: cifre distincte (`1–10`), `Conține cifra` și limite individuale pe repetările fiecărei cifre `0–9` (`digit0–digit9`, strict pe cele 5 numere principale).

### 3. Generator Combinatoric Exact, Paginare, Verificare Live & Auto-Stop
- Pornește curat cu toate regulile libere (**`Oricare`**) și afișează în timp real rata **`Tipar istoric`** (`X/Y`, `%`, evidențiată verde când există potriviri sau roșu la `0` / configurație imposibilă).
- **Bară fixă, `Filtre L2`, `Calibrează` & paginare (`Pag.`)**:
  - Pe mobil, un singur panou fix reunește butonul principal (`Generează` / `Generează toate` / `Caută țintă`), **`FILTRE`**, **`Backtest`**, **`Calibrează`**, copierea rapidă, selectorul **`VAR: 10 · 15 · 20 · Toate`** + **`Reset`** global și — peste `20` de variante (`PAGE_SIZE = 20`) — bara compactă **`Pag.`** (fără `Reset` duplicat). Un singur buton **`Reset var.`** lângă `Vezi lista` golește doar variantele generate păstrând filtrele.
  - Panoul **`GeneratorL2ToolsPanel.tsx`** reunește filtrele **`L2 (min / max / lipite)`**, eșantionarea rapidă și copierea.
  - Pe desktop, panoul stâng rămâne fixat stabil la `lg:top-[136px]` cu scroll intern sincronizat cu tema, butoanele **`Generează toate / Copiază`** stau într-un panou propriu separat direct deasupra barei sticky **`Pag.`**, iar paginarea apare exclusiv în zona de sus (fără bară duplicat în josul listei).
- **Panoul / sertarul `FILTRE` (`MobileFilterSheet` pe mobil, coloană stângă pe desktop)**:
  1. **Reguli active** afișate primele (când există cel puțin o regulă), grupate pe rânduri colorate după linie (**`L1` violet · `L2` albastru · `L3` portocaliu**), cu ștergere dintr-o atingere și comutator inline `Fix ON / OFF` / `L4 Exact`;
  2. Două carduri principale **Reguli & Filtre** și **Liste & Selecție** (cu contor activ);
  3. **Cantitate variante** segmentată (`1 · 3 · 5 · 10 · 15 · 20 · Toate`) + comutator inline **`Max 1.000 / Max 2.000`** pentru modul *Toate posibile*;
  4. **Preseturi rapide** (`Echilibrat (2–3P · Culori 3–4)`, `Fără ultima + 4/4 culori`, `Pas ≥ 4 + 2–3P`) pe toată lățimea cu descrieri + buton rapid **Optimizator local**;
  5. **Opțiuni generare** cu comutatoare pe toată lățimea (**Fără ultima extragere** cu data ultimei trageri, **Diversitate maximă**);
  6. **Sincronizare Extrageri** (`Preia din Extrageri` / `Trimite în Extrageri`) și **`Reset` complet** (curăță și `L4 Exact`, sloturile `Fix`, variantele blocate și starea căutării).
- **Solver combinatoric strict CSP (`generator2Solver.ts`)**: backtracking + *Arc Consistency* fără relaxare silențioasă (raportează clar combinațiile matematic imposibile), plus **enumerare completă** (`enumerateAllCombinationsV2`) pentru modul `Toate posibile`. Exclude automat combinațiile identice din istoricul vizibil, evidențiază filtrele active **`Σ/U`** pe variantele generate, afișează **`Max istoric: X/5`**, oferă **Păstrează / Regenerează / Copiază** individual, acoperire lot (`X/50` · `Y/12`) și export `.txt` (`Detaliat` / `Doar nr.`).
- **Panou unificat `Live | Țintă | Ambele` & sincronizare cu Istoricul**: bară compactă `Verificare extragere în direct` între `Acoperire lot` și `Pag.` când `Simulare OFF` și Live este gol (dropdown cu istoricul, **`Ultima (ZZ.LL)`**, `Alege numere`). Cu `5+2` selectate, cardul interactiv **Live** (bordură și sortare **verde**) se afișează direct în pagină cu **`Ascunde / Arată`**, `Editează` și **`Reset`** roșu uniform, iar fereastra modală rămâne dedicată strict selecției numerelor (text rapid `5 + 2`, dropdown istoric și matricile `1–50` / `1–12`). Numerele **Live** se sincronizează automat la schimbarea `Istoric` / `Simulare ON / OFF` dacă aveau deja o extragere reală completă (în `Simulare OFF`, `Live` arată **ultima** extragere, în timp ce pagina **`Compară`** afișează perechea `penultima → ultima`; la activarea **`Simulare ON`**, ambele se aliniază 1:1).
- **Simulare în trecut (`Țintă`, `Ambele` & `Oprește automat la țintă`)**: în **`Simulare ON`**, Generatorul pornește automat pe modul **`Ambele`** încă de la **tabletă (`md`, ≥768px)**, păstrează **ținta ascunsă implicit** până o dezvălui manual (sau se atinge ținta la căutare) și afișează culorile/efectul luminos **direct pe cardurile `DrawCard`** (**verde Live / auriu Țintă**). Sortarea (**`Ordine / Cele mai bune / Doar premii`**) funcționează **independent** pe ambele panouri chiar și în `Simulare ON`, cu butoanele `Generează / Copiază` integrate în bara superioară și `Oprește automat la țintă` (`5+2`, `5+1`, `5+0`, `4+2`, `4+1`, `4+0`).

### 4. Backtest pe Istoric (Tab dedicat `BacktestTab`)
- **Simulare cronologică *walk-forward* fără acces la viitor**: rulează pe `50`, `100`, `250` sau `Tot istoricul` vizibil până la data activă din *Istoric până la*. La fiecare pas `t`, folosește strict doar extragerile anterioare (`t−1` și mai vechi).
- **Configurare (`1`, `3`, `5`, `10` sau `20` variante / extragere)**: construiește variante strict conform regulilor active și evaluează toate cele **12 categorii oficiale Eurojackpot (`Cat. 1–12`)**.
- Afișează `Bilete simulate`, `Bilete premiate`, rata de premiu cu diferență **`+ / − pp`** față de reperul aleatoriu (`~2.85%`), `Extrageri prinse`, `Tipar potrivit` și `Cele mai bune potriviri simulate`. Se resetează automat la orice modificare de reguli sau dată limită.
- **Jurnal de simulare pas-cu-pas (`SimulationJournalPanel`) & navigare rapidă**: bara `Istoric` oferă **`−10 / < / > / +10`** și **`Prezent`**; când `Simulare ON` este activă, Backtest afișează atenționarea că ținta nu intră în fereastra testată + butonul **`Include ținta`**; din Generator, **`Salvează pasul`** salvează local fiecare extragere (`Tipar DA/NU`, variante, premii, cel mai bun scor) și afișează totalurile vs. `~2.85%` aleator sub Backtest, cu salt direct înapoi la orice dată.

### 5. Optimizator Local (`LocalAdvisorModal` + `localAdvisor.ts`)
- Rulează **100% local și offline** (fără apeluri externe), strict pe istoricul vizibil până la data activă, în **5 sub-tab-uri**:
  - **Ghid (`AdvisorGuidedFlow.tsx`)**: flux pas-cu-pas interactiv de la analiza istoricului la configurarea Generatorului.
  - **Strategii & Diagnostic**: sfaturi adaptate tab-ului deschis (incl. `VA 1–9`, `[L2] Riglă 1–50`, `lipite`, `Centrate ±5`, `Amprente` și `Excludere 25 din 50`), diagnostic lot activ, **strângeri automate spre `≤ 1.000 / 2.000`**, intervale `Σ & U` pe `L1–L3` și **Top 3 strategii față-n față** (`50 / 100` extrageri vs. `~2.85%` aleator).
  - **Coduri Fix & Amprenta L1 (5+2)**: constructor interactiv (`5` poziții `L1` + `E1/E2` fixe; **996** amprente principale L1 unice și **20** repetate în cele **1.016** extrageri), reducere procentuală din `139.838.160`, coduri scurte pe **4 niveluri de risc** și **relaxare automată** din `0%`.
  - **Amprente (`FingerprintPanel.tsx` + `fingerprintStats.ts`)**: sincronizat cu **Compară → Amprente**, cu test orb strict pe trecut (`Top-5 frecvente`, `Top-5 tranziții`, `χ²`) și **`Excludere 25 din 50`**.
  - **Întreabă Asistentul**: răspunsuri deterministe în română și panou pliabil **`Comenzi rapide (23)`** grupate în 3 categorii (`Analiză & Strategii`, `Filtre & Riglă L1–L4`, `Simulare & Backtest` — incl. **`VA 1–9`**, **`Excludere 25/50`**, **`Marcate & Acum`**, **`Repetări & ancore`**, **`Simulare pas-cu-pas`**, **`Jurnalul meu`**, **`Backtest vs. ~2.85%`**, **`Lipite (L2 = 1)`** și **`Rigla L2 & Centrate`**), filtru **`/`**, **`Curăță`** și aplicare 1-click.

### 6. Matrice & Distribuția Tiparelor în Istoric
- **Bară fixă rotunjită** cu **Extrageri** (`Toate / 100 / 50 / 25 / 10`), **Secțiuni** (`1–50`, `L4`, `Euro`, `Tipare`, `Paritate`, `L1`) și comutator **Tot istoricul / Filtrat Extrageri**.
- Grile **`1–50`**, **`Cifre 0–9 (L4)`** și **`Euro 1–12`** cu frecvență (`×`), absență reală (`-N` / **`Acum`** verde), **Top 10 Fierbinți / Absente**, buton **`Selectează Acum`** și evidențiere unitară tip Compară (**contur gros alb/închis = `Acum`**, **galben = `Marcat`**).
- **`1–25 / 26–50 & Pare / Impare`** și **`Valoare absolută (VA 1–9)` (`MatriceHalvesAndAbsSection.tsx`)**: comutator instant cu bile colorate `PP/PI/IP/II`, respectiv grupuri `VA 1–9` cu lider, cea mai absentă, medie prezente și filtrare / trimitere directă în Generator.
- **`Margini & Anvergură (1–50)` & `Euro · Distanța L1 & Punte L3`**: două rigle grafice aliniate cu **numere vizibile nesuprapuse** legate de pozițiile exacte și **marcator central uniform de `2px` (`1–25 | 26–50`)**, comparând pozițiile medii **`B1–B5`** cu ultima extragere vizibilă, urmate de distribuția `Euro L1 / L3`.
- **`Distribuția Tiparelor în Istoric` (`MatricePatternDistributions.tsx`)** — ordonată 1:1 cu cardul de extragere:
  1. `Paritate (P · I)` și `Jumătăți (1–25 · 26–50)`;
  2. `Culori distincte (X/4)`, matricea **`Clase PP / PI / IP / II pe extragere (0×–5×)`** (`% din extrageri`, fiecare rând însumând `100%`) și combinațiile exacte;
  3. Sumar bile `5 + 2`;
  4. `Linia 1` (principale, Euro & `Σ/U`);
  5. `Linia 2` (principale, Euro & `Σ/U`);
  6. `Linia 3` (cu `Σ/U`);
  7. `Linia 4` (cifre distincte și distribuția `0–9`).

### 7. Despre, Arhivă, PWA & Confort Vizual
- **Despre (`DespreTab.tsx`)**: ghid complet actualizat cu bară **sticky** de cuprins (**11 capitole**, incl. **`Compară`** și **`Reconstrucție`**) cu *scroll-spy* și centrare automată — pe un singur rând glisabil orizontal sub `lg` și pe rânduri complete pe desktop — plus legendă vizuală a cardului, explicație pentru apăsarea lungă (`~0,5 s`), statistici live ale intervalului activ și **3 exemple interactive sincronizate** (`Ultima` / `Clasic 12.12.2025` / `Lipite + L3€`).
- **Arhivă (`JsonTab.tsx`)**: sursă primară remote `https://eurojackpot-registru.ai.studio/api/draws.json` (fallback GitHub → `/draws.json` local + cache offline), buton **`Actualizează pe Registru`** către `https://eurojackpot-registru.ai.studio/`, adăugare manuală cu previzualizare card și inserare cronologică automată, statistici integritate și detecție duplicate, import `.json` validat, export `JSON` și `CSV (Excel)`, copiere, previzualizare compactă JSON și reîncărcare din `draws.json`.
- **Confort vizual cross-device**: dropdown-urile native `<select>` păstrează meniul sistemului pe mobil/desktop cu săgeată `ChevronDown` uniformă și spațiere echilibrată, panourile sticky desktop sunt aliniate stabil la `lg:top-[136px]`, iar barele de scroll `.thin-scrollbar` respectă automat tema deschisă/întunecată.
- **PWA (`vite-plugin-pwa` 2 + Workbox)**: instalabilă pe mobil și desktop, precaching complet pentru asset-uri și `draws.json`, caching `CacheFirst` pentru fonturile Google și persistență offline în `localStorage`. Înregistrarea `registerSW({ immediate: true })` din `src/main.tsx` rulează **exclusiv în producție** (`import.meta.env.PROD`, `devOptions: { enabled: false }` în `vite.config.ts`), iar în modul de dezvoltare elimină automat eventualii worker-i vechi.

---

## Automatizare Date & Deploy (GitHub Actions + Python)

- **`scraper.py`** — Playwright (Chromium headless) pentru extragerea incrementală de pe `eurojackpot.com` și actualizarea `public/draws.json` + `public/years-dates.json`.
- **`validate_draws.py`** — verifică integritatea `public/draws.json` (format `ZZ.LL.AAAA`, sortare descrescătoare, lipsa duplicatelor, intervale `1–50` / `1–12`, consistența anului).
- **`.github/workflows/eurojackpot.yml`** — rulează automat **marți și vineri** (`18 21,22 * * 2,5` UTC) plus pornire manuală `workflow_dispatch` (cu input opțional `years`), validează și face commit/push automat dacă apar extrageri noi.
- **`.github/workflows/deploy.yml`** — publică automat aplicația pe **GitHub Pages** la push pe `main`/`master`, manual (`workflow_dispatch`) sau automat după finalizarea workflow-ului `Update Eurojackpot Draws` (`workflow_run`), configurând dinamic `VITE_BASE_PATH`.

---

## Structura proiectului

```text
├── .github/workflows/
│   ├── deploy.yml                           # Build & Deploy automat pe GitHub Pages
│   ├── eurojackpot.yml                      # Pipeline scraping & validare (Marți & Vineri)
│   └── generate-icons.yaml                  # Generare automată iconițe PWA
├── public/
│   ├── draws.json                           # Baza de date (1.016 extrageri, 23.03.2012–25.12.2026)
│   ├── years-dates.json                     # Index ani și date disponibile
│   ├── apple-touch-icon.png                 # Iconiță iOS
│   └── pwa-*.png                            # Iconițe PWA (192, 512, maskable)
├── src/
│   ├── components/
│   │   ├── AdvancedFiltersModal.tsx         # Cele 47 de filtre avansate + liste filtre salvate
│   │   ├── AdvisorGuidedFlow.tsx            # Flux ghidat pas-cu-pas în Optimizatorul Local
│   │   ├── BacktestPanel.tsx                # Panou rezultate & categorii Cat. 1–12
│   │   ├── BacktestTab.tsx                  # Tab dedicat Backtest walk-forward
│   │   ├── CutoffSelectorBar.tsx            # Bara globală „Istoric” (Sim. ON/OFF; −10/+10 desktop, Prezent)
│   │   ├── ComparatieTab.tsx                # Pagina Compară: Istoric vs Viitor, Repetări & Amprente
│   │   ├── DespreTab.tsx                    # Ghid interactiv complet (cuprins sticky 10 capitole, incl. Compară)
│   │   ├── DrawCard.tsx                     # Card interactiv 2D (B/L1–L4, VA 1–9, Riglă anti-suprapunere, ★ X/5)
│   │   ├── DrawLabelInfoModal.tsx           # Dialog local cu explicații și formule pe extragere (apăsare lungă 0,5 s)
│   │   ├── DrawRulerRow.tsx                 # Mod Doar riglă (Standard / 2 grupe, Matrice −40, liste G3/G5)
│   │   ├── ExtrageriTab.tsx                 # Istoric filtrabil + bară Marcate + cipuri grupate L1/L2/L3
│   │   ├── FingerprintPanel.tsx             # Panou Amprente istorice & Excludere 25 din 50
│   │   ├── Generator2Tab.tsx                # Generator CSP, Filtre L2, Calibrează, single Reset var.
│   │   ├── GeneratorL2ToolsPanel.tsx        # Panou dedicat Filtre L2 (min / max / lipite)
│   │   ├── JsonTab.tsx                      # Tab Arhivă: JSON/CSV, sursă Registru + link extern
│   │   ├── LocalAdvisorModal.tsx            # Interfață Optimizator Local (5 sub-tab-uri incl. Ghid & Amprente)
│   │   ├── MatriceHalvesAndAbsSection.tsx   # Secțiunile 1–25/26–50 & Pare/Impare și Valoare absolută (VA 1–9)
│   │   ├── MatricePatternDistributions.tsx  # Distribuția Tiparelor în Istoric (1:1 cu cardul)
│   │   ├── MatriceTab.tsx                   # Grile 1–50, L4, Euro, Selectează Acum, Margini 2px & bandă sticky
│   │   ├── MobileFilterSheet.tsx            # Sertar mobil reutilizabil pentru filtre (90dvh)
│   │   ├── NumbersSelectorModal.tsx         # Selector vizual full-screen + VA 1–9 + liste salvate
│   │   ├── OfflineIndicator.tsx             # Indicator stare offline
│   │   ├── PWAInstallButton.tsx             # Buton instalare nativă PWA
│   │   ├── ReconstructieTab.tsx             # Tab dedicat Reconstrucție L2 → Variante
│   │   ├── SettingsModal.tsx                # Fereastră Setări pe tab-uri glisabile orizontal
│   │   └── SimulationJournalPanel.tsx       # Jurnal local simulare pas-cu-pas vs ~2.85%
│   ├── hooks/
│   │   ├── useExtrageriFilters.ts           # Stare filtre, persistență, VA 1–9 și conversie Fix ON/OFF
│   │   ├── useOnlineStatus.ts               # Detecție conectivitate
│   │   └── usePWAInstall.ts                 # Gestionare beforeinstallprompt / appinstalled
│   ├── types/
│   │   └── eurojackpot.ts                   # Tipuri TypeScript (Draw, metrics, VA, filtre, backtest)
│   ├── utils/
│   │   ├── eurojackpotMath.ts               # Nucleu matematic 2D (LUT, WeakMap, VA 1–9), matchere, live eval
│   │   ├── fingerprintStats.ts              # Analiză amprente istorice (test orb, χ²) & Excludere 25 din 50
│   │   ├── generator2Solver.ts              # Solver CSP, enumerare Toate, backtest, auto-stop
│   │   ├── localAdvisor.ts                  # Motor statistic local (5 sub-tab-uri, Amprenta L1 5+2, chat 23 prompturi)
│   │   ├── presetStorage.ts                 # Persistență sigură în localStorage
│   │   └── repeatStats.ts                   # Statistică repetări consecutive (28 filtre vs. bază) & ancore stabile
│   ├── App.tsx                              # State global, hideBarsPortrait implicit, lazy loading
│   ├── index.css                            # Tailwind CSS v4, .portrait-hide-bars, .thin-scrollbar
│   └── main.tsx                             # Intrare React + registerSW PWA (exclusiv producție)
├── tests/
│   └── eurojackpotMath.test.ts              # Suită de teste automate (42 teste cu node:test)
├── .env.example                             # Variabile opționale (VITE_BASE_PATH, GEMINI_API_KEY)
├── metadata.json                            # Metadate aplicație
├── generate_icons.py                        # Generator iconițe PWA
├── scraper.py                               # Scraper Playwright pentru eurojackpot.com
├── validate_draws.py                        # Validator integritate public/draws.json
├── vite.config.ts                           # Configurare Vite 8 + VitePWA + server port 3000
├── tsconfig.json
├── package.json
├── STUDIAZA.md                              # Teorie, arhitectură și întrebări de studiu
├── CONSTRUIESTE.md                          # Ghid pas cu pas de la 0 (Partea 1)
├── CONSTRUIESTE_PARTEA_2.md                 # Extensii avansate & Backtest (Partea 2)
└── CONSTRUIESTE_PARTEA_3.md                 # Modale, Mobil, Tipare, Advisor & PWA (Partea 3)
```

*(Baza de cod numără **43 de fișiere** sursă, configurare, Python și teste — **50.313 de linii de cod**, plus 3 workflow-uri GitHub Actions.)*

---

## Dezvoltare locală

### Cerințe
- **Node.js 20+** (recomandat `22+`) și `npm`
- **Python 3.11+** (opțional, pentru scripturile de scraping și validare)

### Configurare opțională
Copiază `.env.example` în `.env` dacă ai nevoie de un `VITE_BASE_PATH` personalizat (implicit `/`).

### Pornire aplicație web

```bash
npm install
npm run dev
```

Aplicația pornește pe `http://localhost:3000` (`0.0.0.0:3000`).

### Verificare, teste automate și build producție

```bash
npm run lint   # Verificare tipuri TypeScript (tsc --noEmit)
npm test       # Suită teste unitare (tsx --test tests/*.test.ts)
npm run build  # Build producție + Service Worker PWA în dist/
```

### Validare și actualizare extrageri (Python)

```bash
# Validare fișier public/draws.json
python3 validate_draws.py

# Actualizare extrageri pentru anul curent (necesită playwright + chromium)
pip install playwright
playwright install chromium
python3 scraper.py --years 2026
```

---

## Notă statistică

Analizele din această aplicație au scop strict statistic și explorator. Extragerile loto sunt evenimente aleatorii independente, iar tiparele istorice nu garantează rezultate viitoare.
