# Lotto 5/50 Eurojackpot

**Lotto 5/50 Eurojackpot** este o aplicație web progresivă (**PWA**) cu suport **offline-first**, construită în React, TypeScript și Tailwind CSS, dedicată analizei statistice a istoricului extragerilor Eurojackpot (`2012–2026`), filtrării multi-criteriu (inclusiv pe poziții fixe de coloane `Fix ON / OFF`), vizualizării prin matrice de paritate pe cifre și generării combinatorice exacte calibrate pe date istorice.

---

## Funcționalități principale

### 1. Simulare în Timp („Istoric până la”), Extrageri, Mod Fix ON / OFF & Filtre Avansate
- **Selector global `Istoric până la` / `Simulare în timp`**: permite alegerea oricărei extrageri din istoric (de la `#1 · 23.03.2012` până la prezent, cu pas înapoi/înainte `◀ / ▶` și buton rapid `Prezent`). Restricționează global **Extrageri**, **Matrice**, **Generator**, **Backtest**, modalele de selecție/filtre și **Despre** strict la extragerile de până la data selectată, ascunzând extragerile viitoare (de ex. oprirea la `08.12.2026` ascunde extragerea `11.12.2026`).
- Consultarea completă a istoricului extragerilor (`draws.json`) sortat cronologic descrescător, cu panou de control **pliat implicit la pornire/reîncărcare** (afișând un rezumat pe o linie când există filtre active), grupat (**An** / **Filtre** / **Liste numere salvate**), cu buton de **pliere/extindere (`▲ / ▼`)** și **Reset** protejat prin confirmare inline (`Nu / Da, resetează`).
- **Comutator global `Fix ON / OFF`** în antet (sincronizat și în fereastra de selecție):
  - **`Fix OFF` (Aleator)**: caută și potrivește numerele sau diferențele în orice poziție/ordine (`All / ≥5 / ≥4 / ≥3 / ≥2 / ≥1`).
  - **`Fix ON` (Pozițional pe coloane)**: blochează exact pe coloana apăsată de pe card (`Poz 1–5` pe bilele principale și `L1`, `Poz 1–2` pe Euro și `Euro L1`, `Poz 1–4` pe `L2` și `L3`, `Euro L2`), iar pe **Linia 4** permite activarea modului **`Fix exact`** (doar cifrele selectate, fără cifre suplimentare în cele 5 numere principale).
  - La comutarea bidirecțională `Fix ON ↔ Fix OFF`, selecțiile active se convertesc automat și își păstrează coloanele memorate.
- Interacțiune directă cu cardul de extragere: click pe bilele principale (`1–50`), bilele Euro (`1–12`), diferențele **`L1` (`|c1 − c2|`)**, **`L2` (`|nᵢ₊₁ − nᵢ|`)**, **`L3`** (tranziția între ultima cifră a unui număr și prima cifră reală a următorului, fără `0` în față la `1–9`, de ex. `1 → 4` = `|1 − 4| = 3`; formatul `01–09` cu `0` în față rămâne valabil pentru culorile `PP/PI/IP/II` și `L1`), cifrele **`L4` (`0–9`)** sau badge-urile din antet (`P/I`, `1–25 / 26–50`, `Culori`, `PP/PI/IP/II`).
- **Liste numere salvate** (fereastră pe tot ecranul cu previzualizare live `Se potrivesc: X din Y`, moduri `Fix ON / OFF`, șablon vizual complet pe `1–50`, `1–12`, `L1–L4`, sloturi poziționale `Poz 1–5` / `Poz 1–4`, badge-uri rapide de antet) și **Liste filtre salvate** (în **Filtre Avansate**): salvare cu nume implicit `[Data și Ora]` sau nume personalizat, încărcare instant, redenumire și ștergere cu persistență în `localStorage`.
- Modal de **Filtre Avansate** cu previzualizare în timp real și operatori (`=`, `<=`, `>=`):
  - **Paritate & Jumătăți**: `Pare (P)` / `Impare (I)` și `1–25` / `26–50`;
  - **Culori & Clase 2D**: acoperire `Culori (1–4)` și clasele `PP`, `PI`, `IP`, `II`;
  - **Poziția bilelor**: limite pe fiecare bilă sortată (`Bila 1–5`, `Euro 1–2`) și `Euro Pare (0–2)`;
  - **Liniile de distanțe (`Linia 1–3`)**: `L1`, `L2` și `L3` în mod `Măcar 1` sau `Toate`;
  - **Linia 4 · Cifre 0–9**: număr de cifre distincte (`1–10`), `Conține cifra` și limite individuale pe repetările fiecărei cifre `0–9` (`0–10` apariții, strict pe cele 5 numere principale).

### 2. Generator Combinatoric Exact, Comparare Țintă & Backtest
- Pornește curat cu toate regulile libere (**`Oricare`**) și afișează în timp real rata **`Tipar istoric`** (câte extrageri din istoricul selectat până la data activă respectă regulile curente).
- Folosește exact aceleași ferestre **`Filtre`** și **`Liste & Selecție`** ca tab-ul **Extrageri** — permițând atât reguli singulare (`Nr.`, `Euro`, `L1–L4`, `Fix ON` pe coloane, `P/I`, `Culori`, clase `PP/PI/IP/II`, cifre `0–9`), cât și combinații multi-strat complexe.
- **Sincronizare bidirecțională cu Extrageri**:
  - **`Preia din Extrageri`**: importă instant toate filtrele, selecțiile poziționale și regulile avansate active din **Extrageri**.
  - **`Trimite în Extrageri`**: transferă regulile curente din **Generator** direct în **Extrageri** pentru inspectarea vizuală a extragerilor istorice potrivite.
- **Preseturi rapide** (`Echilibrat (2–3P · Culori 3–4)`, `Fără ultima + 4/4 culori`, `Pas ≥ 4 + 2–3P`), comutare inline **`L4 Exact`** direct pe cipul activ, opțiuni **`Fără ultima extragere`** și **`Diversitate maximă`**, plus excluderea automată a combinațiilor identice din istoricul vizibil până la data de simulare.
- **Comparare cu extragerea următoare reală (`Arată & Compară`)**: când istoricul este oprit la o dată din trecut, Generatorul permite dezvăluirea extragerii următoare ascunse (fără scurgere de informație la generare), evidențiază numerele principale și Euro nimerite direct pe cardurile generate și calculează categoria de câștig (`Cat. 1–12`).
- Solver combinatoric strict prin backtracking (nu relaxează constrângerile; raportează clar combinațiile matematic imposibile), indicator **`Max istoric: X/5`** pe fiecare variantă generată, blocare/regenerare individuală (**Păstrează** / **Regenerează**), acoperire lot (`X/50` nr. · `Y/12` Euro) și copiere / export `.txt` în format **`Detaliat`** sau **`Doar nr.`** (gata de bilet).
- **Backtest pe Istoric (Simulare Premii)**:
  - **Simulare cronologică walk-forward fără acces la viitor**: pornește de la cea mai veche extragere din fereastra aleasă (`50`, `100`, `250` sau `Tot istoricul` vizibil până la data activă din *Istoric până la*) și avansează pas cu pas spre prezent; la fiecare pas `t`, sistemul cunoaște doar extragerile anterioare (`t−1` și mai vechi) pentru blocarea duplicatelor și regula `Fără ultima extragere`, fără a folosi extragerile viitoare.
  - **Configurare flexibilă (`1`, `3`, `5`, `10` sau `20 variante / extragere`)**: construiește variante noi strict conform regulilor active (fără relaxare; eventualele sloturi imposibile sunt raportate separat) — motiv pentru care rezultatele variază realist de la o simulare la alta.
  - **Indicatori și categorii oficiale (`Cat. 1–12`)**: afișează `Bilete simulate`, `Bilete premiate` și `rată premiu` (vs. media aleatorie de ~`2.8%`), `Extrageri prinse` vs. `Tipar potrivit` (câte extrageri reale au îndeplinit integral regulile curente), distribuția pe toate cele `12` categorii și `Cele mai bune potriviri simulate`.
  - Testarea pe **numere fixe** măsoară frecvența acelor numere în trecut, pe când testarea pe **reguli structurale** (`P/I`, `Culori`, `L1–L4`) evaluează eficiența strategiei pe termen lung; Backtest-ul se resetează automat la orice modificare de reguli sau dată limită.
  - **Validare vs. bilete pentru viitor**: Backtest-ul verifică doar filtrul pe extrageri trecute (variantele din `Cele mai bune potriviri simulate` sunt exemple istorice vechi, nu bilete de jucat); pentru extragerea viitoare, setează selectorul global pe **Prezent** și folosește butonul **`Generează`** din panoul principal al Generatorului.

### 3. Matrice 50 Numere, Euro (1–12) & Cifre 0–9
- Hartă completă `1–50`, `Euro 1–12` și **Matrice Cifre 0–9 (Linia 4)** calculată implicit pe **tot istoricul disponibil până la data selectată în `Istoric până la`** (cu comutator explicit **Tot istoricul / Filtrat Extrageri** atunci când în Extrageri există un filtru activ, fără etichete înșelătoare), afișând frecvența aparițiilor (`×`), absența curentă (`-N` extrageri de la ultima apariție) și evidențiere **Top 10 Fierbinți** / **Top 10 Absente**.
- **Comparare cu extragerea următoare (`Arată & Compară`)**: când istoricul este oprit în trecut (de ex. `#1000`), poți dezvălui următoarea extragere (`#1001`) direct în Matrice pentru a vedea pe grilele `1–50`, `0–9` și `Euro 1–12` numerele extrase și câte dintre ele s-au aflat în **Top 10 Fierbinți**, **Top 10 Absente** și **Top 3 Cifre**.
- Două moduri de interacțiune:
  - **Filtrează**: deschide istoricul filtrat pentru numărul principal, numărul Euro sau cifra selectată;
  - **Pt. Generator**: selecție multiplă și trimitere directă în **Generator** (inclusiv cifre obligatorii/excluse din `Linia 4`).
- Distribuție empirică pentru acoperirea culorilor (`1/4`–`4/4`), cifrele distincte și prezența pe `Linia 1–3`.

### 4. Despre & Explicație Interactivă a Metodei
- Ghid pas cu pas sincronizat în timp real cu ultima extragere vizibilă până la data aleasă (sau cu exemplul clasic `12.12.2025`), explicând antetul cardului, paritatea 2D (`PP`, `PI`, `IP`, `II` cu `01–09`), straturile de distanțe (`L1` cu `01–09`, `L2`, `L3` fără `0` în față pentru `1–9`), spectrul cifrelor (`Linia 4`), simularea în timp și fluxul complet de lucru între tab-uri.

### 5. JSON & Administrare Bază de Date
- Adăugare manuală a unei extrageri noi cu previzualizare instant a cardului și inserare cronologică automată.
- Statistici de integritate a bazei de date (număr total de extrageri, ultima dată, dimensiune, detecție duplicate).
- Import `.json` local cu validare completă a schemei, export `JSON`, export `CSV (Excel)`, copiere în clipboard, previzualizare JSON și reîncărcare forțată din `/draws.json`.

### 6. PWA & Experiență Mobilă
- Instalabilă ca aplicație nativă pe desktop și mobil (`vite-plugin-pwa` + Workbox caching).
- Antet compact cu buton **Acasă**, **Instalare PWA**, indicator **Offline**, comutator **`Fix ON / OFF`**, buton **`Zoom ON / OFF`** (revine automat la scara minimă `1.0` pe `OFF`) și temă **Luminos / Întunecat**.
- Persistență offline în `localStorage` pentru extrageri, filtre, configurarea Generatorului și listele salvate partajate.

---

## Automatizare Date (GitHub Actions + Python)

Proiectul include un pipeline automatizat pentru colectarea și validarea extragerilor oficiale Eurojackpot:

- **`scraper.py`** — folosește Playwright (Chromium headless) pentru a prelua extragerile de pe `eurojackpot.com` și actualizează `public/draws.json` și `public/years-dates.json`.
- **`validate_draws.py`** — verifică integritatea fișierului `public/draws.json` (formatul datelor `ZZ.LL.AAAA`, sortare descrescătoare, lipsa duplicatelor, intervalele `1–50` și `1–12`, consistența anului și lipsa datelor blocate/repetate).
- **`.github/workflows/eurojackpot.yml`** — rulează automat în fiecare **marți și vineri** (plus pornire manuală `workflow_dispatch` cu parametru opțional `years`), execută `scraper.py` + `validate_draws.py` și face commit/push automat dacă apar extrageri noi.

---

## Structura proiectului

```text
├── .github/workflows/
│   └── eurojackpot.yml        # Pipeline GitHub Actions (Marți & Vineri)
├── public/
│   ├── draws.json             # Baza de date cu extrageri Eurojackpot
│   ├── years-dates.json       # Index ani și date disponibile
│   └── pwa-*.png              # Iconițe PWA
├── src/
│   ├── components/            # Tab-uri UI (Extrageri, Generator, Matrice, Despre, JSON) și modale
│   ├── hooks/                 # State și logică de filtrare (useExtrageriFilters)
│   ├── types/                 # Tipuri TypeScript
│   ├── utils/                 # Matematică, solver combinatoric exact și stocare preseturi
│   └── App.tsx                # State global, persistență, mod Fix și navigare
├── tests/
│   └── eurojackpotMath.test.ts  # Teste automate pentru reguli, Fix ON/OFF, Linia 4 și generator
├── scraper.py                 # Scraper Playwright pentru eurojackpot.com
├── validate_draws.py          # Script de validare integritate draws.json
├── vite.config.ts             # Configurare Vite + VitePWA
└── package.json
```

---

## Dezvoltare locală

### Cerințe
- Node.js 20+ și npm
- Python 3.11+ (opțional, pentru rularea scripturilor de scraping/validare)

### Pornire aplicație web

```bash
npm install
npm run dev
```

Aplicația va fi disponibilă la `http://localhost:3000`.

### Verificare, teste automate și build producție

```bash
npm test
npm run lint
npm run build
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
