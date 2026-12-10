# Lotto 5/50 Eurojackpot

**Lotto 5/50 Eurojackpot** este o aplicație web progresivă (**PWA**) cu suport **offline-first**, construită în React, TypeScript și Tailwind CSS, dedicată analizei statistice a istoricului extragerilor Eurojackpot (`2012–2026`), filtrării multi-criteriu, vizualizării prin matrice de paritate pe cifre și generării de variante combinatorice calibrate pe date istorice.

---

## Funcționalități principale

### 1. Extrageri & Filtre Avansate
- Consultarea completă a istoricului extragerilor (`draws.json`) sortat cronologic descrescător, cu panou de control **pliat implicit la pornire/reîncărcare** (afișând un rezumat pe o linie când există filtre active), grupat (**Filtre** → **Căutare numere**), cu buton de **pliere/extindere (`▲ / ▼`)** și **Reset** protejat prin confirmare inline (`Nu / Da, resetează`).
- Căutare și testare **multi-valoare** separate prin virgulă pentru bilele principale `1–50` (`≥5`, `≥4`, `≥3`, `≥2`, `≥1` / `Toate`), **numerele Euro `1–12`** (`Toate` / `≥2` / `≥1`), **distanțele dintre cifre `|c1 − c2|` (`Linia 1`, `0–9`)** (principale + Euro), **distanțele alăturate `|nᵢ₊₁ − nᵢ|` (`Linia 2`, `1–49` / Euro `1–11`)** (`≥4`, `≥3`, `≥2`, `≥1` / `Toate`) și **tranzițiile marginale `|c2ᵢ − c1ᵢ₊₁|` (`Linia 3`, `0–9`)** (`≥4`, `≥3`, `≥2`, `≥1` / `Toate`), cu panouri rapide de selecție, apăsare directă pe bilele și diferențele de pe card și evidențiere vizuală pe elementele găsite.
- **Liste numere salvate** (fereastră pe tot ecranul ca la **Filtre**, cu previzualizare live `Se potrivesc: X din Y`, panouri `1–50`, `1–12`, `0–9` pentru `L1`, `1–49` / `1–11` pentru `L2 Principale / Euro` și `0–9` pentru `L3`, moduri `Testare`, casete de căutare și secțiunea **Implicit / Salvează**) și **Liste filtre salvate** (în fereastra **Filtre Avansate**): salvare cu nume implicit `[Data și Ora]` sau nume personalizat, încărcare instant, redenumire și ștergere cu persistență în `localStorage`.
- Modal de **Filtre Avansate** cu previzualizare în timp real a numărului de extrageri potrivite și operatori (`=`, `<=`, `>=`) pe grupuri aliniate cu structura cardului:
  - **Paritate & Jumătăți**: `Pare (P)` / `Impare (I)` și `1–25` / `26–50`;
  - **Culori & Clase 2D**: acoperire `Culori (1–4)` și clasele `PP`, `PI`, `IP`, `II`;
  - **Poziția bilelor**: limite pe fiecare bilă sortată (`Bila 1–5`, `Euro 1–2`) și `Euro Pare (0–2)`;
  - **Liniile de distanțe (`Linia 1–3`)**: distanța internă `|c1 − c2|`, pasul între numere `|nᵢ₊₁ − nᵢ|` și tranziția marginală `|c2ᵢ − c1ᵢ₊₁|` în mod `Măcar 1` sau `Toate`;
  - **Linia 4 · Cifre 0–9**: număr de cifre distincte (`1–10`) și condiții individuale pe repetările fiecărei cifre `0–9` (`>=`, `<=`, `=`, `0–10` apariții, strict pe cele 5 numere principale, fără zero în față).

### 2. Generator Combinatoric Exact
- Panou de control **pliat implicit la pornire/reîncărcare** (cu butoanele **Generează** / **Copiază** mereu vizibile, buton **Reset** cu confirmare inline și pornire curată fără filtre prestabilite — toate regulile pe `Orice`).
- Solver exact prin backtracking care respectă simultan toate constrângerile selectate din fereastra **Filtre Generator Combinații** (paritate, jumătăți, `Culori`, `PP/PI/IP/II`, `Linia 1–3`, paritate Euro și **Linia 4 · cifre distincte `Min–Max` plus repetări individuale pe cifrele `0–9` (`>=`, `<=`, `=`, `0–10`)**).
- Excluderea automată a duplicatelor identice din întregul istoric și opțiune de excludere a ultimei extrageri (`excludeLatest`).
- Suport pentru **numere fixe (1–4)** sau **bază / schemă redusă (5+ numere)** cu sugestii rapide (`Top 15 global`, `Fierbinți`, `Absente`) și selecție vizuală din panoul `1–50`, plus **Euro fixe (1) sau bază Euro (2+)** cu panou vizual `1–12`.
- **Liste filtre salvate** în fereastra **Filtre Generator Combinații** (salvează și încarcă doar regulile statistice, fără a suprascrie numerele fixe/bază sau numărul de variante) și **Liste numere salvate** partajate cu Extrageri (ce stochează atât numerele principale, cât și numerele Euro), cu rată de acoperire istorică live, blocare/regenerare individuală pe variantă și export `.txt`.
- **Backtest pe Istoric (Simulare Premii)**: simulare walk-forward fără acces la extragerile viitoare (pe ultimele `50`, `100`, `250` extrageri sau tot istoricul), cu distribuție completă pe toate cele **12 categorii oficiale de premii Eurojackpot (`Cat. 1–12`)** și cele mai bune potriviri simulate.

### 3. Matrice 50 Numere, Euro (1–12) & Cifre 0–9
- Hartă completă `1–50` și `Euro 1–12` cu frecvența aparițiilor (`×`) și absența curentă (`-N` extrageri de la ultima apariție), plus evidențiere pentru **Top 10 Fierbinți** și **Top 10 Absente**.
- **Matrice Cifre 0–9 (Linia 4)**: frecvența și prezența în extrageri pentru cifrele singulare `0–9` (din cele 5 numere principale, fără zero în față), distribuția numărului de cifre distincte (`≤4` … `≥8`) și trimitere directă în **Extrageri** sau ca **cifre obligatorii/excluse în Generator**.
- Două moduri de interacțiune pentru `1–50`, **`Euro 1–12`** și `Cifre 0–9`:
  - **Filtrează**: deschide direct istoricul filtrat pentru numărul principal, numărul Euro sau cifra selectată;
  - **Pt. Generator**: selectare multiplă și trimitere directă în Generator.
- Distribuție empirică pentru acoperirea culorilor (`X/4`) și prezența pe `Linia 1–3`.

### 4. JSON & Administrare Bază de Date
- Adăugare manuală a unei extrageri noi cu previzualizare instant a cardului și inserare cronologică automată.
- Statistici de integritate a bazei de date (număr total de extrageri, ultima dată, dimensiune, detecție duplicate).
- Import `.json` local cu validare completă a schemei, export `JSON`, export `CSV (Excel)`, copiere în clipboard, previzualizare JSON și reîncărcare forțată din `/draws.json`.

### 5. PWA & Experiență Mobilă
- Instalabilă ca aplicație nativă pe desktop și mobil (`vite-plugin-pwa` + Workbox caching).
- Antet compact cu buton **Acasă** (reîncarcă pagina păstrând filtrele și listele salvate), comutator temă **Luminos / Întunecat** și buton **Zoom ON / OFF** (în poziția `OFF` revine automat la scara minimă `1.0`).
- Persistență offline în `localStorage` pentru extrageri, filtre, liste salvate (numere partajate Extrageri/Generator, filtre extrageri, filtre generator) și configurări.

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
│   └── eurojackpot.yml      # Pipeline GitHub Actions (Marți & Vineri)
├── public/
│   ├── draws.json           # Baza de date cu extrageri Eurojackpot
│   ├── years-dates.json     # Index ani și date disponibile
│   └── pwa-*.png            # Iconițe PWA
├── src/
│   ├── components/          # Tab-uri UI (Extrageri, Generator, Matrice, Despre, JSON)
│   ├── types/               # Tipuri TypeScript
│   ├── utils/               # Matematică combinatorică și statistici
│   └── App.tsx              # State global, persistență și navigare
├── tests/
│   └── eurojackpotMath.test.ts  # Teste automate pentru reguli, Linia 4 și generator
├── scraper.py               # Scraper Playwright pentru eurojackpot.com
├── validate_draws.py        # Script de validare integritate draws.json
├── vite.config.ts           # Configurare Vite + VitePWA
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
