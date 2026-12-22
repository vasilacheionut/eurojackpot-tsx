# Lotto 5/50 Eurojackpot

**Lotto 5/50 Eurojackpot** este o aplicație web progresivă (**PWA**) cu suport **offline-first**, construită cu **React 19**, **TypeScript 7**, **Vite 8** și **Tailwind CSS v4**, dedicată analizei statistice a istoricului complet Eurojackpot (**1.014 extrageri**, `23.03.2012 – 18.12.2026`), filtrării multi-criteriu (**47 de filtre avansate**, inclusiv `Σ/U`, `Pași & Riglă 1–50`, `Euro L3` și poziții fixe `Fix ON / OFF`), vizualizării prin matrice de paritate pe cifre și distribuții de tipare 1:1 cu cardul, generării combinatorice exacte (CSP), backtest-ului *walk-forward* și unui optimizator statistic care rulează 100% local în browser.

---

## Funcționalități principale

### 1. Bară Globală, Simulare în Timp (`Sim. ON / OFF`) & Mod `Fix ON / OFF`
- **`Sim. ON / OFF` & bara `Istoric:`**: butonul `Sim.` comută rapid între simularea pe ultima extragere anterioară (`ON`) și `Prezent` (`OFF`), iar selectorul cronologic fixat permanent sub antet (`◀ / ▶`, `−10 / +10` pe desktop — ascunse pe mobil pentru spațiu —, `Prezent / Prez.` când simularea este activă și listă completă de la `#1 · 23.03.2012` până la prezent) îți permite să alegi orice dată. Când te oprești la o dată din trecut, toate secțiunile (**Extrageri**, **Compară**, **Generator**, **Matrice**, **Backtest**, **Optimizator local**, modalele de selecție/filtre și **Despre**) lucrează strict pe extragerile de până la data selectată, ascunzând complet extragerile viitoare (fără *look-ahead bias*).
- **Comutator global `Fix ON / OFF`** în antet (sincronizat și în fereastra de selecție și pe cipurile active din Generator):
  - **`Fix OFF` (Aleator)**: caută și potrivește numerele sau diferențele în orice poziție/ordine (`All / ≥5 / ≥4 / ≥3 / ≥2 / ≥1`).
  - **`Fix ON` (Pozițional pe coloane)**: blochează exact pe coloana selectată (`Poz 1–5` pe bilele principale și `L1`, `Poz 1–2` pe Euro și `Euro L1`, `Poz 1–4` pe `L2` și `L3`, `Euro L2`), iar pe **Linia 4** permite activarea modului **`Fix exact`** (doar cifrele selectate, fără cifre suplimentare în cele 5 numere principale).
  - La comutarea bidirecțională `Fix ON ↔ Fix OFF`, selecțiile active se convertesc automat și își păstrează coloanele memorate.
- **Navigare adaptivă**:
  - **Desktop (`md+`)**: 7 tab-uri în antet — `Extrageri`, `Compară`, `Generator`, `Matrice`, `Backtest`, `Despre`, `Arhivă`.
  - **Mobil (`< md`)**: bară fixă în zona de jos (6 tab-uri: `Extrageri`, `Compară`, `Generator`, `Matrice`, `Despre`, `Arhivă`), iar `Backtest` este accesibil direct din Generator.
  - **Antet compact**: buton **Acasă**, **Optimizator local** (pictograma robot), `Sim. ON / OFF`, `Fix ON / OFF`, `Zoom ON / OFF` (revine automat la scara `1.0` pe `OFF`), **Instalare PWA**, indicator **Offline** și temă **Luminos / Întunecat**.

### 2. Extrageri, Pagina `Compară`, Filtre Avansate & Liste Salvate
- Consultarea completă a istoricului (`public/draws.json`) sortat cronologic descrescător, cu **bară mobilă fixă** sub antet (selector de an, filtre, reset, panou pliabil `Filtre active`) și panou desktop **deschis implicit** (pliabil manual, fixat stabil cu `lg:top-[136px]`, rezumat pe o linie când există filtre active și `Reset` protejat prin confirmare inline). Atât pe desktop cât și pe mobil, cipurile active de pe linii (din *Filtre* și *Liste & Selecție*, incl. `Σ/U`) sunt grupate clar pe culori: **`L1` (violet)**, **`L2` (albastru)** și **`L3` (portocaliu)**, fără duplicate.
- **Interacțiune directă cu cardul (`DrawCard`) & explicații la apăsare lungă (`DrawLabelInfoModal`)**: fiecare rând începe la stânga cu eticheta aliniată **`B` / `L1` / `L2` / `L3` / `L4`** (fără două puncte). Click scurt pe orice card îl evidențiază curat doar prin **contur albastru** (fără etichetă scrisă, păstrând formatul standard pe un singur rând), iar pe mobil/tabletă rândul **`B (5 + 2)`** rămâne fix (*sticky*) în timp ce derulezi prin card până la extragerea următoare. În **Extrageri**, **Compară** și pe panourile **Live / Țintă** din **Generator**, **apăsarea lungă (~0,5 s)** pe orice etichetă sau linie (`P/I`, `1–25 / 26–50`, `Culori`, `PP/PI/IP/II`, `L1`–`L4`, `Riglă 1–50`, `Σ`, `U`) deschide un dialog local cu explicația metodologiei (inclusiv nota de zero în față pentru `L1` și fără zero în față pentru `L3/L4`) și calculul exact pe extragerea curentă. Click scurt pe bilele principale (`1–50`), bilele Euro (`1–12`), **`L1` (`|c1 − c2|` cu `01–09`)**, **`L2` (`|nᵢ₊₁ − nᵢ|`, evidențiat verde la `L2 = 1` bile lipite)**, **`L3`** (tranziția între ultima cifră a unui număr și prima cifră reală a următorului, **fără `0` în față pentru `1–9`**, plus puntea portocalie **`L3 Euro`** sub `L2 Euro` când `E2 ∈ {10, 11, 12}` și diferă de `L2`), panoul albastru **`[L2] Riglă 1–50 · B1–B5`** structurat în 3 rânduri (`↔ anvergură` / `±echilibru`, `← B1−1` / `50−B5 →`, `(1) · min [X] · max [Y] · lipite [Z] · (50)`), pastilele **`Σ` (Sumă)** & **`U` (Valori unice)** de pe **`L1 / L2 / L3`**, **`L4` (`0–9`, fără `0` în față)** sau badge-urile din antet (`P/I`, `1–25 / 26–50`, `Culori`, `PP/PI/IP/II`).
- **Pagina `Compară` (`ComparatieTab.tsx`)**: amplasată între **Extrageri** și **Generator**, afișează simplificat și față în față panourile **`Istoric`** (stânga, verde, extragerea mai veche) și **`Viitor`** (dreapta, galben/chihlimbar, extragerea mai nouă), conduse exclusiv de bara globală `Istoric:` (fără dropdown-uri interne per card). Menține ordinea cronologică și cu `Simulare OFF` (penultima vs. ultima extragere), are antet compact pe un singur rând pe mobil (butoanele **`Reset`** și **`Copiază`** devin doar pictograme sub `sm`), buton roșu **`Reset`** pentru curățarea rapidă a selecțiilor active și ambele carduri **complet interactive**, legate direct la regulile din **Generator** (respectând `Fix ON / OFF` și evidențiind automat potrivirile comune pe rândurile fără regulă activă) + apăsare lungă pentru explicații.
- **Liste & Selecție (`NumbersSelectorModal`)**: fereastră pe tot ecranul cu previzualizare live `Se potrivesc: X din Y`, grilă `1–50`, `Euro 1–12`, `L1–L4`, selecție directă **`Σ` / `U`** pe fiecare linie, sloturi poziționale `Fix ON / OFF`, badge-uri rapide de antet și **Liste numere salvate** (salvare, încărcare instant, redenumire, ștergere în `localStorage`).
- **47 de Filtre Avansate (`AdvancedFiltersModal`)** cu **6 butoane independente de salt rapid** (`Tipare · Bile · L1 · L2 · L3 · L4`, contor propriu colorat & *scroll-spy* direct pe fiecare linie, ca în `Selecție`), previzualizare în timp real, operatori (`=`, `<=`, `>=`) cu săgeată `ChevronDown` uniformă și **Liste filtre salvate**:
  - **Paritate & Jumătăți**: `Pare (P)` / `Impare (I)`, `1–25` / `26–50`, `Euro Pare (0–2)`;
  - **Culori & Clase 2D**: acoperire `Culori (1–4)` și clasele `PP`, `PI`, `IP`, `II`;
  - **Poziția bilelor**: limite pe fiecare bilă sortată (`Bila 1–5`, `Euro 1–2`);
  - **Liniile de distanțe (`L1–L3`)**: organizate pe linii (`L1 violet · L2 albastru · L3 portocaliu`), cu `L1/L2/L3 Euro`, prag `≥1..Toate`, **`Σ` (Sumă)**, **`U` (Valori unice)** și sub-secțiunea **`Pași & Riglă (1–50)`** (`Pas min L2`, `Gol max L2`, `Bile lipite`, `Gol stânga`, `Gol dreapta`, `Echilibru |st−dr|`, plus preseturi `0 bile lipite` / `Centrate ±5`);
  - **Linia 4 · Cifre 0–9**: cifre distincte (`1–10`), `Conține cifra` și limite individuale pe repetările fiecărei cifre `0–9` (`digit0–digit9`, strict pe cele 5 numere principale).

### 3. Generator Combinatoric Exact, Paginare, Verificare Live & Auto-Stop
- Pornește curat cu toate regulile libere (**`Oricare`**) și afișează în timp real rata **`Tipar istoric`** (`X/Y`, `%`, evidențiată verde când există potriviri sau roșu la `0` / configurație imposibilă).
- **Bară fixă & paginare (`Pag.`)**:
  - Pe mobil, un singur panou fix reunește butonul principal (`Generează` / `Generează toate` / `Caută țintă`), **`FILTRE`**, copierea rapidă, selectorul rapid **`Var: 1 · 3 · 5 · 10 · 15 · 20 · Toate`** și — atunci când există peste `20` de variante (`PAGE_SIZE = 20`) — o **bară compactă `Pag.` pe un singur rând** cu selector de pagină și butoane `◀ / ▶`.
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
- **Simulare în trecut (`Țintă`, `Ambele` & `Oprește automat la țintă`)**: în **`Simulare ON`**, pe desktop Generatorul pornește automat pe modul **`Ambele`** și îl păstrează activ la navigarea între pagini. Panoul **Țintă reală** are bordură și sortare independentă **galben/chihlimbar** (`Ordine / Cele mai bune / Doar premii` — fiecare panou își păstrează propria selecție), **`Ascunde / Arată`**, acces rapid **`Verificare live`** și **`Trimite în Live`** (când Live este gol), plus `Auto-Stop` (`5+2`, `5+1`, `5+0`, `4+2`, `4+1`, `4+0`). Statisticile de căutare apar într-un card dedicat separat doar când se caută o țintă, iar pe desktop butoanele **`Generează / Copiază`** sunt integrate în bara **`Live | Țintă | Ambele`**, cu bordura și butonul colorate după panoul activ (verde pentru `Live`, galben pentru `Țintă`). În modul **`Ambele`**, cele două panouri sunt aliniate paralel pe 6 rânduri, cu restrângere rapidă din antet.

### 4. Backtest pe Istoric (Tab dedicat `BacktestTab`)
- **Simulare cronologică *walk-forward* fără acces la viitor**: rulează pe `50`, `100`, `250` sau `Tot istoricul` vizibil până la data activă din *Istoric până la*. La fiecare pas `t`, folosește strict doar extragerile anterioare (`t−1` și mai vechi).
- **Configurare (`1`, `3`, `5`, `10` sau `20` variante / extragere)**: construiește variante strict conform regulilor active și evaluează toate cele **12 categorii oficiale Eurojackpot (`Cat. 1–12`)**.
- Afișează `Bilete simulate`, `Bilete premiate`, rata de premiu cu diferență **`+ / − pp`** față de reperul aleatoriu (`~2.85%`), `Extrageri prinse`, `Tipar potrivit` și `Cele mai bune potriviri simulate`. Se resetează automat la orice modificare de reguli sau dată limită.
- **Jurnal de simulare pas-cu-pas (`SimulationJournalPanel`) & navigare rapidă**: bara `Istoric` oferă **`−10 / < / > / +10`** și **`Prezent`**; când `Simulare ON` este activă, Backtest afișează atenționarea că ținta nu intră în fereastra testată + butonul **`Include ținta`**; din Generator, **`Salvează pasul`** salvează local fiecare extragere (`Tipar DA/NU`, variante, premii, cel mai bun scor) și afișează totalurile vs. `~2.85%` aleator sub Backtest, cu salt direct înapoi la orice dată.

### 5. Optimizator Local (`LocalAdvisorModal` + `localAdvisor.ts`)
- Rulează **100% local și offline** (fără apeluri externe), strict pe istoricul vizibil până la data activă:
  - **Strategii & Diagnostic**: afișează **sfaturi adaptate tab-ului deschis** (`Matrice`, `Extrageri`, `Backtest`, `Generator`, `Arhivă`, `Despre`, incl. statistici live pentru `[L2] Riglă 1–50`, `lipite` și `Centrate ±5`), analizează regulile (avertizând la praguri rare precum `lipite ≥ 2` sau `±echilibru ≤ 1`) și **lotul activ** (acoperire `X/50 · Y/12`, scor **Live** și **Țintă**), propune **strângeri automate spre `≤ 1.000 / 2.000`** variante pentru modul *Toate*, recomandă **intervale `Σ & U` pe `L1–L3`**, compară **Top 3 strategii față-n față** (`50 / 100` extrageri vs. `~2.85%` aleator) și oferă mini-backtest rapid cu aplicare dintr-un click.
  - **Coduri Fix & Amprenta L1 (5+2)**: constructor interactiv pentru **Amprenta L1** (toate 5 pozițiile `L1` + `E1/E2` fixe), cu calcul exact al volumului (`principale × perechi Euro`), reducere procentuală din `139.838.160`, frecvență istorică, preseturi repetate din arhivă și aplicare directă în modul *Toate* (sau *Doar L1*). Include și codurile scurte pe **4 niveluri de risc** (`Lejer`, `Hibrid`, `Mediu`, `Sniper`), comparația cu codul utilizatorului și **relaxarea automată** din `0%`.
  - **Întreabă Asistentul**: răspunsuri deterministe în română și panou pliabil **`Comenzi rapide (19)`** grupate în 3 categorii (`Analiză & Strategii`, `Filtre & Riglă L1–L4`, `Simulare & Backtest` — incl. **`Simulare pas-cu-pas`**, **`Jurnalul meu`** live, **`Backtest vs. ~2.85%`**, **`Lipite (L2 = 1)`** și **`Rigla L2 & Centrate`**), filtrare rapidă cu **`/`**, buton **`Curăță`** și aplicare directă într-un click (`0 bile lipite`, `Centrate ±5` sau strategia recomandată).

### 6. Matrice & Distribuția Tiparelor în Istoric
- **Bară fixă rotunjită** (card aliniat exact la lățimea cardurilor de sus și de jos, fără linie de separație) cu două benzi segmentate:
  - **Extrageri**: `Toate / 100 / 50 / 25 / 10`;
  - **Secțiuni**: `1–50`, `L4`, `Euro`, `Tipare`, `Paritate`, `L1` — *scroll-spy* adaptat pentru desktop (`xl+`), care evidențiază întâi **`Paritate`**, apoi **`Linia 1 (L1)`** la derularea în jos și păstrează selecția la click.
- Comutator explicit **Tot istoricul / Filtrat Extrageri** când există filtre active în Extrageri.
- Grile **`1–50`**, **`Cifre 0–9 (Linia 4)`** și **`Euro 1–12`** cu frecvență (`×`), absență reală (`-N`), evidențiere **Top 10 Fierbinți** / **Top 10 Absente**, panou **`Extragerea următoare reală`** strâns implicit în simulare în trecut (la **`Arată & Compară`** afișează cardul și cele 3 casete alăturate pe desktop, incluzând potrivirile în Top 10 / Top 3 Cifre) și modurile **Filtrează** / **Pt. Generator**.
- **`Margini & Anvergură (1–50)` & `Euro · Distanța L1 & Punte L3`**: sub `Clase Paritate Cifre`, două rigle grafice aliniate compară pozițiile medii **`B1–B5`** cu ultima extragere vizibilă (gol stânga/dreapta, lățimea `B5 − B1`, lanțul real de pași `L2` și 3 indicatori simpli: bile lipite `L2=1`, cel mai mic pas și cel mai mare gol), urmate de distribuția distanței `L1` și a punții `L3` pentru bilele **Euro 1–12**.
- **`Distribuția Tiparelor în Istoric` (`MatricePatternDistributions.tsx`)** — ordonată 1:1 cu cardul de extragere:
  1. `Paritate (P · I)` și `Jumătăți (1–25 · 26–50)`;
  2. `Culori distincte (X/4)`, matricea **`Clase PP / PI / IP / II pe extragere (0×–5×)`** (`% din extrageri`, fiecare rând însumând `100%`) și combinațiile exacte;
  3. Sumar bile `5 + 2`;
  4. `Linia 1` (principale, Euro & `Σ/U`);
  5. `Linia 2` (principale, Euro & `Σ/U`);
  6. `Linia 3` (cu `Σ/U`);
  7. `Linia 4` (cifre distincte și distribuția `0–9`).

### 7. Despre, Arhivă, PWA & Confort Vizual
- **Despre (`DespreTab.tsx`)**: ghid complet actualizat cu bară **sticky** de cuprins (**10 capitole**, incl. **`Compară`**) cu *scroll-spy* și centrare automată — pe un singur rând glisabil orizontal sub `lg` și pe rânduri complete pe desktop — plus legendă vizuală a cardului, explicație pentru apăsarea lungă (`~0,5 s`), statistici live ale intervalului activ și **3 exemple interactive sincronizate** (`Ultima` / `Clasic 12.12.2025` / `Lipite + L3€`).
- **Arhivă (`JsonTab.tsx`)**: adăugare manuală cu previzualizare card și inserare cronologică automată, statistici integritate și detecție duplicate, import `.json` validat, export `JSON` și `CSV (Excel)`, copiere, previzualizare compactă JSON (ultimele 3 extrageri — **deschisă implicit pe desktop**) și reîncărcare din `/draws.json`.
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
│   ├── draws.json                           # Baza de date (1.014 extrageri, 23.03.2012–18.12.2026)
│   ├── years-dates.json                     # Index ani și date disponibile
│   ├── apple-touch-icon.png                 # Iconiță iOS
│   └── pwa-*.png                            # Iconițe PWA (192, 512, maskable)
├── src/
│   ├── components/
│   │   ├── AdvancedFiltersModal.tsx         # Cele 47 de filtre avansate + liste filtre salvate
│   │   ├── BacktestPanel.tsx                # Panou rezultate & categorii Cat. 1–12
│   │   ├── BacktestTab.tsx                  # Tab dedicat Backtest walk-forward
│   │   ├── CutoffSelectorBar.tsx            # Bara globală „Istoric” (Sim. ON/OFF; −10/+10 desktop, Prezent)
│   │   ├── ComparatieTab.tsx                # Pagina Compară: Istoric vs Viitor cronologic, interactive pt Generator
│   │   ├── DespreTab.tsx                    # Ghid interactiv complet (cuprins sticky 10 capitole, incl. Compară)
│   │   ├── DrawCard.tsx                     # Card interactiv 2D (contur activ, apăsare lungă, B/L1–L4, Riglă, Σ/U)
│   │   ├── DrawLabelInfoModal.tsx           # Dialog local cu explicații și formule pe extragere (apăsare lungă 0,5 s)
│   │   ├── ExtrageriTab.tsx                 # Istoric filtrabil + cipuri grupate L1/L2/L3 + dialog explicații
│   │   ├── Generator2Tab.tsx                # Generator CSP, sortare independentă Live/Țintă, huntStats separat
│   │   ├── JsonTab.tsx                      # Tab Arhivă: administrare JSON/CSV & previzualizare compactă
│   │   ├── LocalAdvisorModal.tsx            # Interfață Optimizator Local (3 sub-tab-uri incl. Amprenta L1 5+2)
│   │   ├── MatricePatternDistributions.tsx  # Distribuția Tiparelor în Istoric (1:1 cu cardul)
│   │   ├── MatriceTab.tsx                   # Grile 1–50, L4, Euro 1–12, Margini grafice & bandă sticky
│   │   ├── MobileFilterSheet.tsx            # Sertar mobil reutilizabil pentru filtre (90dvh)
│   │   ├── NumbersSelectorModal.tsx         # Selector vizual full-screen + liste salvate
│   │   ├── OfflineIndicator.tsx             # Indicator stare offline
│   │   └── PWAInstallButton.tsx             # Buton instalare nativă PWA
│   ├── hooks/
│   │   ├── useExtrageriFilters.ts           # Stare filtre, persistență și conversie Fix ON/OFF
│   │   ├── useOnlineStatus.ts               # Detecție conectivitate
│   │   └── usePWAInstall.ts                 # Gestionare beforeinstallprompt / appinstalled
│   ├── types/
│   │   └── eurojackpot.ts                   # Tipuri TypeScript (Draw, metrics, filtre, backtest)
│   ├── utils/
│   │   ├── eurojackpotMath.ts               # Nucleu matematic 2D (LUT, WeakMap), matchere, live eval
│   │   ├── generator2Solver.ts              # Solver CSP, enumerare Toate, backtest, auto-stop
│   │   ├── localAdvisor.ts                  # Motor statistic local (strategii, Amprenta L1 5+2, coduri Fix, chat)
│   │   └── presetStorage.ts                 # Persistență sigură în localStorage
│   ├── App.tsx                              # State global, navigare desktop/mobil, lazy loading
│   ├── index.css                            # Tailwind CSS v4, @custom-variant dark, .thin-scrollbar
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

*(Baza de cod numără **34 de fișiere** sursă, configurare, Python și teste — **37.817 de linii de cod**, plus 3 workflow-uri GitHub Actions.)*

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
