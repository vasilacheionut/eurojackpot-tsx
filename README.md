# Lotto 5/50 Eurojackpot

**Lotto 5/50 Eurojackpot** este o aplicație web progresivă (**PWA**) cu suport **offline-first**, construită în React, TypeScript și Tailwind CSS, dedicată analizei statistice a istoricului extragerilor Eurojackpot (`2012–2026`), filtrării multi-criteriu, vizualizării prin matrice de paritate pe cifre și generării de variante combinatorice calibrate pe date istorice.

---

## Funcționalități principale

### 1. Extrageri & Filtre Avansate
- Consultarea completă a istoricului extragerilor (`draws.json`) sortat cronologic descrescător.
- Filtrare rapidă după an și după număr principal, plus modal de **Filtre Avansate** cu operatori (`=`, `<=`, `>=`) pe:
  - paritate globală (`Pare` / `Impare`) și jumătăți (`1–25` / `26–50`);
  - paritate pe cifre (`PP`, `PI`, `IP`, `II`);
  - distribuție pe linii de bilet (`Linia 1: 1–17`, `Linia 2: 18–34`, `Linia 3: 35–50`) cu mod `Măcar 1` sau `Toate`;
  - paritate pentru numerele Euro (`1–12`).
- Preseturi rapide, previzualizare în timp real a numărului de extrageri potrivite și etichete active ce pot fi eliminate individual.

### 2. Generator Combinatoric Exact
- Solver exact prin backtracking care respectă simultan toate constrângerile selectate (paritate, jumătăți, număr de culori `PP/PI/IP/II`, limite pe linii, paritate Euro).
- Excluderea automată a duplicatelor identice din întregul istoric și opțiune de excludere a ultimei extrageri (`excludeLatest`).
- Suport pentru **numere fixe (1–4)** sau **bază / schemă redusă (5+ numere)** cu distribuție diversificată între variante.
- Preseturi rapide (`Echilibrat`, `Calibrat istoric`, `4/4 Culori`, `Compact`, `Tipar ultima`), rată de acoperire istorică live, blocare/regenerare individuală pe variantă și export `.txt`.
- **Backtest pe Istoric (Simulare Premii)**: simulare walk-forward fără acces la extragerile viitoare (pe ultimele `50`, `100`, `250` extrageri sau tot istoricul), cu distribuție completă pe toate cele **12 categorii oficiale de premii Eurojackpot (`Cat. 1–12`)** și cele mai bune potriviri simulate.

### 3. Matrice 50 Numere & Euro (1–12)
- Hartă completă `1–50` și `Euro 1–12` cu frecvența aparițiilor (`×`) și absența curentă (`-N` extrageri de la ultima apariție).
- Evidențiere rapidă pentru **Top 10 Fierbinți** și **Top 10 Absente**.
- Două moduri de interacțiune:
  - **Filtrează**: deschide direct istoricul filtrat pentru numărul selectat;
  - **Pt. Generator**: selectare multiplă a numerelor și trimitere directă în Generator ca numere fixe sau bază.
- Distribuție empirică pentru acoperirea culorilor (`X/4`) și prezența pe `Linia 1–3`.

### 4. JSON & Administrare Bază de Date
- Adăugare manuală a unei extrageri noi cu previzualizare instant a cardului și inserare cronologică automată.
- Statistici de integritate a bazei de date (număr total de extrageri, ultima dată, dimensiune, detecție duplicate).
- Import `.json` local cu validare completă a schemei, export `JSON`, export `CSV (Excel)`, copiere în clipboard, previzualizare JSON și reîncărcare forțată din `/draws.json`.

### 5. PWA & Experiență Mobilă
- Instalabilă ca aplicație nativă pe desktop și mobil (`vite-plugin-pwa` + Workbox caching).
- Comutator temă **Luminos / Întunecat** și buton rapid **Zoom ON / OFF** în bara de sus pentru confort pe telefon.
- Persistență offline în `localStorage` pentru extrageri, filtre și configurările generatorului.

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
