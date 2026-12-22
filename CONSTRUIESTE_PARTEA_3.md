# CONSTRUIESTE_PARTEA_3.md — Finalizarea proiectului (Scraper Playwright, Modale, Mobil UX, Tipare, Optimizator Local, PWA & Despre)

Acesta este ultimul volum al ghidului de construire de la 0 (`CONSTRUIESTE.md` → `CONSTRUIESTE_PARTEA_2.md` → **`CONSTRUIESTE_PARTEA_3.md`**). La finalul acestor etape acoperi toate straturile aplicației reale (**34 de fișiere / 37.817 de linii de cod**, **1.014 extrageri** din `23.03.2012 – 18.12.2026`):

1. **Etapa 18:** Scraper-ul real cu **Python + Playwright** (`scraper.py`)
2. **Etapa 19:** Ferestrele modale (`AdvancedFiltersModal.tsx` și `NumbersSelectorModal.tsx`)
3. **Etapa 20:** **Experiență Mobilă, Sertar Filtre & Tab Dedicat Backtest** (`MobileFilterSheet.tsx`, paginare mobilă fixă `Pag.`, `BacktestTab.tsx`)
4. **Etapa 21:** **Distribuția Tiparelor 1:1** (`MatricePatternDistributions.tsx`) și **Optimizatorul Local** (`localAdvisor.ts`)
5. **Etapa 22:** **PWA Offline + Instalare nativă** (`useOnlineStatus.ts`, `usePWAInstall.ts`, `OfflineIndicator.tsx`, `PWAInstallButton.tsx`, `main.tsx`) și **Code Splitting** cu `React.lazy`
6. **Etapa 23:** Ghidul live interactiv **`DespreTab.tsx`** (sincronizat în timp real cu `DrawCard`)
7. **Etapa 24:** Verificarea finală, harta completă a proiectului și lansarea pe **GitHub Pages**

---

## Etapa 18 — Scraper-ul real cu Python + Playwright (`scraper.py`)

Creează `scraper.py` în rădăcina proiectului. Observă detaliile tehnice reale:
* site-ul `eurojackpot.com` folosește Angular (`select[formcontrolname="jahr"]` și `select[formcontrolname="datum"]`);
* după schimbarea dropdown-ului, trebuie declanșate evenimentele `input` și `change` și așteptată actualizarea `.winning-number`;
* actualizarea este **incrementală**: dacă o dată există deja în `public/draws.json`, o sare instant!

```python
import argparse
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = "https://www.eurojackpot.com/"
DATA_DIR = Path("public") if Path("public").is_dir() else Path(".")
YEARS_DATES_FILE = DATA_DIR / "years-dates.json"
DRAWS_FILE = DATA_DIR / "draws.json"


def parse_dmy_to_num(date_str: str) -> int:
    m = re.match(r"^(\d{2})\.(\d{2})\.(\d{4})$", str(date_str or "").strip())
    if not m:
        return 0
    return int(f"{m.group(3)}{m.group(2)}{m.group(1)}")


def infer_year(date_str: str, fallback_year: int | None = None) -> int | None:
    m = re.match(r"^(\d{2})\.(\d{2})\.(\d{4})$", str(date_str or "").strip())
    if m:
        return int(m.group(3))
    return int(fallback_year) if fallback_year else None


def is_valid_draw(d: dict) -> bool:
    if not d or not re.match(r"^\d{2}\.\d{2}\.\d{4}$", str(d.get("date", ""))):
        return False
    year = infer_year(d.get("date"), d.get("year"))
    if not year:
        return False

    main_nums = d.get("mainNumbers")
    euro_nums = d.get("euroNumbers")
    if not isinstance(main_nums, list) or len(main_nums) != 5:
        return False
    if not isinstance(euro_nums, list) or len(euro_nums) != 2:
        return False
    if len(set(main_nums)) != 5 or any(
        not isinstance(n, int) or isinstance(n, bool) or n < 1 or n > 50 for n in main_nums
    ):
        return False
    if len(set(euro_nums)) != 2 or any(
        not isinstance(n, int) or isinstance(n, bool) or n < 1 or n > 12 for n in euro_nums
    ):
        return False
    return True


def load_years_dates() -> dict[int, set[str]]:
    data: dict[int, set[str]] = {}
    if YEARS_DATES_FILE.exists():
        raw = json.loads(YEARS_DATES_FILE.read_text(encoding="utf-8"))
        for item in raw.get("years", []):
            if isinstance(item, dict) and item.get("year") and isinstance(item.get("dates"), list):
                data[int(item["year"])] = set(str(x).strip() for x in item["dates"] if str(x).strip())
    return data


def save_years_dates(data: dict[int, set[str]]) -> None:
    years_list = [
        {"year": yr, "dates": sorted(data[yr], key=parse_dmy_to_num)}
        for yr in sorted(data.keys())
    ]
    YEARS_DATES_FILE.parent.mkdir(parents=True, exist_ok=True)
    YEARS_DATES_FILE.write_text(
        json.dumps({"years": years_list}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def load_draws() -> dict[str, dict]:
    draws_map: dict[str, dict] = {}
    if DRAWS_FILE.exists():
        raw = json.loads(DRAWS_FILE.read_text(encoding="utf-8"))
        for item in raw.get("draws", []):
            if is_valid_draw(item):
                dt = item["date"]
                draws_map[dt] = {
                    "year": infer_year(dt, item.get("year")),
                    "date": dt,
                    "mainNumbers": sorted(item["mainNumbers"]),
                    "euroNumbers": sorted(item["euroNumbers"]),
                }
    return draws_map


def save_draws(draws_map: dict[str, dict]) -> int:
    ordered = sorted(draws_map.values(), key=lambda x: parse_dmy_to_num(x["date"]), reverse=True)
    DRAWS_FILE.parent.mkdir(parents=True, exist_ok=True)
    DRAWS_FILE.write_text(
        json.dumps({"draws": ordered}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return len(ordered)


def parse_years_filter(range_str: str, available_years_desc: list[int]) -> list[int]:
    raw = str(range_str or "").strip()
    if not raw:
        return available_years_desc
    selected: set[int] = set()
    for part in [p.strip() for p in raw.split(",") if p.strip()]:
        m_range = re.match(r"^(\d{4})\s*-\s*(\d{4})$", part)
        if m_range:
            a, b = int(m_range.group(1)), int(m_range.group(2))
            for y in range(max(a, b), min(a, b) - 1, -1):
                selected.add(y)
        elif re.match(r"^\d{4}$", part):
            selected.add(int(part))
    return sorted(selected, reverse=True)


def select_option_by_text(page, selector: str, target_text: str) -> bool:
    locator = page.locator(selector).first
    info = locator.evaluate(
        """(el, txt) => {
            const idx = Array.from(el.options).findIndex((o) => {
                const t = (o.textContent || "").trim();
                const v = (o.value || "").trim();
                return t === txt || t.includes(txt) || v === txt || v.includes(txt);
            });
            if (idx === -1) return null;
            return { index: idx, value: el.options[idx].value };
        }""",
        target_text,
    )
    if not info:
        return False
    try:
        locator.select_option(index=info["index"], timeout=5000)
    except Exception:
        pass
    locator.evaluate(
        """(el, idx) => {
            el.selectedIndex = idx;
            if (el.options[idx]) el.value = el.options[idx].value;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
        }""",
        info["index"],
    )
    return True


def read_winning_numbers(page) -> dict:
    return page.evaluate(
        """() => {
            const host = document.querySelector("app-winning-numbers") || document.body;
            const els = Array.from(host.querySelectorAll(".winning-number"));
            const nums = els
                .map((el) => Number((el.textContent || "").trim()))
                .filter((n) => Number.isInteger(n));
            return {
                mainNumbers: nums.slice(0, 5),
                euroNumbers: nums.slice(5, 7)
            };
        }"""
    )


def run(years_range: str = "") -> None:
    years_dates = load_years_dates()
    draws_map = load_draws()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 800})
        page = context.new_page()

        try:
            page.goto(URL, wait_until="domcontentloaded", timeout=45000)
            page.wait_for_selector('select[formcontrolname="jahr"]', timeout=30000)
            page.wait_for_timeout(1500)

            for btn_text in ["Accept", "Agree", "Akzeptieren", "Alle akzeptieren"]:
                btn = page.locator(f'button:has-text("{btn_text}")').first
                if btn.is_visible(timeout=800):
                    btn.click(force=True)
                    page.wait_for_timeout(1000)
                    break

            dropdown_years = page.locator('select[formcontrolname="jahr"] option').evaluate_all(
                """(opts) => opts
                    .map((o) => Number(((o.textContent || o.value || "").trim().match(/\\b(20\\d{2})\\b/) || [])[1]))
                    .filter((y) => Number.isInteger(y))"""
            )
            all_years_desc = sorted(set(dropdown_years) | set(years_dates.keys()), reverse=True)
            years_to_process = parse_years_filter(years_range, all_years_desc)

            init_nums = read_winning_numbers(page)
            last_key = f"{init_nums['mainNumbers']}|{init_nums['euroNumbers']}"

            for yr in years_to_process:
                if not select_option_by_text(page, 'select[formcontrolname="jahr"]', str(yr)):
                    continue
                page.wait_for_timeout(600)

                site_dates = page.locator('select[formcontrolname="datum"] option').evaluate_all(
                    """(opts) => opts
                        .map((o) => {
                            const m = (o.textContent || "").trim().match(/\\b(\\d{2}\\.\\d{2}\\.\\d{4})\\b/);
                            return m ? m[1] : null;
                        })
                        .filter(Boolean)"""
                )
                yr_dates_set = years_dates.get(yr, set())
                for d_str in site_dates:
                    if infer_year(d_str) == yr:
                        yr_dates_set.add(d_str)
                years_dates[yr] = yr_dates_set
                save_years_dates(years_dates)

                for dt in sorted(yr_dates_set, key=parse_dmy_to_num, reverse=True):
                    if dt in draws_map:
                        continue
                    if not select_option_by_text(page, 'select[formcontrolname="datum"]', dt):
                        continue

                    parsed = None
                    for _ in range(25):
                        page.wait_for_timeout(200)
                        cur = read_winning_numbers(page)
                        key = f"{cur['mainNumbers']}|{cur['euroNumbers']}"
                        if len(cur["mainNumbers"]) == 5 and len(cur["euroNumbers"]) == 2 and key != last_key:
                            last_key = key
                            parsed = cur
                            break

                    if parsed:
                        candidate = {
                            "year": infer_year(dt, yr),
                            "date": dt,
                            "mainNumbers": sorted(parsed["mainNumbers"]),
                            "euroNumbers": sorted(parsed["euroNumbers"]),
                        }
                        if is_valid_draw(candidate):
                            draws_map[dt] = candidate

                save_draws(draws_map)
        finally:
            browser.close()

    print(f"Done. Total draws saved: {save_draws(draws_map)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fetch Eurojackpot draws.")
    parser.add_argument("--years", default=os.environ.get("YEARS_RANGE", ""))
    args = parser.parse_args()
    run(years_range=args.years)
```

Testare manuală (opțional, când vrei date noi):
```bash
pip install playwright
playwright install chromium
python3 scraper.py --years 2026
python3 validate_draws.py
```

---

## Etapa 19 — Ferestrele Modale Interactive

### 19.1. `src/components/AdvancedFiltersModal.tsx`
Modal pentru regulile structurale (`culori`, `p`, `i`, `low`, `high`, `bila1`, `bila5`, `distinctDigits`) cu operator (`>=`, `<=`, `=`):

> **Notă (repository-ul complet):** în proiectul real (`src/components/AdvancedFiltersModal.tsx`, **1.636 linii**), același tipar de modal gestionează toate cele **47 de reguli avansate** (`culori`, `p`, `i`, `low`, `high`, `euroP`, `pp`, `pi`, `ip`, `ii`, `bila1..5`, `euro1..2`, `l1`, `l2`, `l3`, `euroL1`, `euroL2`, `euroL3`, `l2Min`, `l2Max`, `consecutivePairs`, `leftGap`, `rightGap`, `marginBalance`, `l1Sum`, `l2Sum`, `l3Sum`, `l1Distinct`, `l2Distinct`, `l3Distinct`, `distinctDigits`, `containsDigit`, `digit0..9`), cu **6 butoane independente de salt (`Tipare · Bile · L1 · L2 · L3 · L4`)** fiecare cu contor colorat și *scroll-spy* direct pe cardul liniei (`Preseturi rapide` păstrat deasupra lui `L1`), grupate pe linii (`L1 violet · L2 albastru · L3 portocaliu`) cu prag `≥1..Toate`, sub-secțiunile **`Pași între bile (L2)`** și **`Rigla 1–50 · Margini & Anvergură`**, scurtăturile rapide **`0 bile lipite`** și **`Centrate ±5`**, previzualizare live a numărului de extrageri potrivite, dropdown-uri `>= / <= / =` cu săgeată `ChevronDown` uniformă și liste de filtre salvate.

```tsx
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  AdvancedFilterRuleKey,
  AdvancedFilterRules,
  FilterOperator,
} from '../types/eurojackpot';
import { DEFAULT_ADVANCED_RULES } from '../utils/eurojackpotMath';

interface AdvancedFiltersModalProps {
  isOpen: boolean;
  initialRules: AdvancedFilterRules;
  onClose: () => void;
  onApply: (rules: AdvancedFilterRules) => void;
}

const RULE_FIELDS: Array<{ key: AdvancedFilterRuleKey; label: string; hint: string }> = [
  { key: 'culori', label: 'Culori (1–4)', hint: 'Câte clase PP/PI/IP/II apar' },
  { key: 'p', label: 'Numere Pare (0–5)', hint: 'Cate bile principale sunt pare' },
  { key: 'i', label: 'Numere Impare (0–5)', hint: 'Câte bile principale sunt impare' },
  { key: 'low', label: 'Mici 1–25 (0–5)', hint: 'Bile în prima jumătate' },
  { key: 'high', label: 'Mari 26–50 (0–5)', hint: 'Bile în a doua jumătate' },
  { key: 'bila1', label: 'Bila 1 (1–46)', hint: 'Cel mai mic număr extras' },
  { key: 'bila5', label: 'Bila 5 (5–50)', hint: 'Cel mai mare număr extras' },
  { key: 'distinctDigits', label: 'Cifre distincte L4', hint: 'Câte cifre 0–9 apar (2–10)' },
];

export const AdvancedFiltersModal: React.FC<AdvancedFiltersModalProps> = ({
  isOpen,
  initialRules,
  onClose,
  onApply,
}) => {
  const [draft, setDraft] = useState<AdvancedFilterRules>(initialRules);

  useEffect(() => {
    if (isOpen) setDraft(initialRules);
  }, [isOpen, initialRules]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg">Filtre Avansate</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-100 dark:bg-[#1b273d] cursor-pointer"
            aria-label="Închide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
          {RULE_FIELDS.map(({ key, label, hint }) => (
            <div
              key={key}
              className="rounded-xl border border-slate-200 dark:border-[#26354f] p-3 space-y-1.5"
            >
              <div className="text-xs font-bold">{label}</div>
              <div className="text-[11px] text-slate-400">{hint}</div>
              <div className="flex items-center gap-2">
                <select
                  value={draft[key].op}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      [key]: { ...draft[key], op: e.target.value as FilterOperator },
                    })
                  }
                  className="h-9 rounded-lg bg-slate-100 dark:bg-[#1b273d] px-2 text-xs font-mono-num"
                >
                  <option value=">=">&gt;=</option>
                  <option value="=">=</option>
                  <option value="<=">&lt;=</option>
                </select>
                <input
                  type="number"
                  value={draft[key].val}
                  placeholder="Oricare"
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      [key]: { ...draft[key], val: e.target.value },
                    })
                  }
                  className="flex-1 h-9 rounded-lg bg-slate-100 dark:bg-[#1b273d] px-2.5 text-sm font-mono-num"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-[#26354f]">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_ADVANCED_RULES)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] text-xs font-semibold cursor-pointer"
          >
            Resetează tot
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] text-xs font-semibold cursor-pointer"
            >
              Anulează
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Aplică filtrele
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
```

### 19.2. `src/components/NumbersSelectorModal.tsx`
Modal vizual pentru grila `1–50` (cu culori `PP/PI/IP/II`), selecție `L4 (0–9)` + `Exact` și salvare liste în `localStorage`:

> **Notă (repository-ul complet):** versiunea din producție (`src/components/NumbersSelectorModal.tsx`, **3.709 linii**) adaugă grila **Euro 1–12**, sloturile poziționale **`Fix ON/OFF`** pentru toate liniile (`main`, `euro`, `line1`, `line2`, `line3`, `euroLine1`, `euroLine2`), selecția directă de **`Σ` (Sumă) și `U` (Valori unice)** pe **`L1 / L2 / L3`** (inclusiv chip-uri `L1 Σ · L1 U · L2 Σ · L2 U · L3 Σ · L3 U` în listele salvate), filtrele rapide din antet (`HeaderQuickFilters`), filtrele de **excludere** și manager complet de liste salvate pentru **Extrageri** și **Generator**.

```tsx
import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Trash2, X } from 'lucide-react';
import type { SavedNumberListPreset, SearchMatchMode } from '../types/eurojackpot';
import { analyzeNumber, PARITY_META, parseIntList } from '../utils/eurojackpotMath';

interface NumbersSelectorModalProps {
  isOpen: boolean;
  initialNumbers: string;
  initialMatchMode: SearchMatchMode;
  initialLine4: string;
  initialLine4Exact: boolean;
  savedPresets: SavedNumberListPreset[];
  onSavePreset: (name: string, nums: number[], mode: SearchMatchMode, l4: number[], l4Exact: boolean) => void;
  onDeletePreset: (id: string) => void;
  onApply: (nums: string, mode: SearchMatchMode, l4: string, l4Exact: boolean) => void;
  onClose: () => void;
}

export const NumbersSelectorModal: React.FC<NumbersSelectorModalProps> = ({
  isOpen,
  initialNumbers,
  initialMatchMode,
  initialLine4,
  initialLine4Exact,
  savedPresets,
  onSavePreset,
  onDeletePreset,
  onApply,
  onClose,
}) => {
  const [selectedNums, setSelectedNums] = useState<number[]>([]);
  const [matchMode, setMatchMode] = useState<SearchMatchMode>('all');
  const [selectedL4, setSelectedL4] = useState<number[]>([]);
  const [l4Exact, setL4Exact] = useState(false);
  const [presetName, setPresetName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedNums(parseIntList(initialNumbers, 1, 50));
      setMatchMode(initialMatchMode);
      setSelectedL4(parseIntList(initialLine4, 0, 9));
      setL4Exact(initialLine4Exact);
    }
  }, [isOpen, initialNumbers, initialMatchMode, initialLine4, initialLine4Exact]);

  if (!isOpen) return null;

  const toggleNum = (n: number) =>
    setSelectedNums((prev) =>
      prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n].sort((a, b) => a - b)
    );

  const toggleDigit = (d: number) =>
    setSelectedL4((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] p-5 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg">Selecție Numere &amp; Liste Salvate</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-100 dark:bg-[#1b273d] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grila 1-50 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Numere Principale ({selectedNums.length} alese)</span>
            <select
              value={matchMode}
              onChange={(e) => setMatchMode(e.target.value as SearchMatchMode)}
              className="rounded-lg bg-slate-100 dark:bg-[#1b273d] px-2 py-1"
            >
              <option value="all">Toate</option>
              <option value="min5">Minim 5</option>
              <option value="min4">Minim 4</option>
              <option value="min3">Minim 3</option>
              <option value="min2">Minim 2</option>
              <option value="any">Măcar 1</option>
            </select>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {Array.from({ length: 50 }, (_, idx) => idx + 1).map((n) => {
              const active = selectedNums.includes(n);
              const cat = analyzeNumber(n).category;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggleNum(n)}
                  className={`h-9 rounded-lg font-mono-num text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? `${PARITY_META[cat].bgClass} border-transparent ring-2 ring-sky-400`
                      : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cifre L4 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Cifre Linia 4 (0–9)</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={l4Exact}
                onChange={(e) => setL4Exact(e.target.checked)}
              />
              Potrivire exactă (fără alte cifre)
            </label>
          </div>
          <div className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: 10 }, (_, d) => d).map((d) => {
              const active = selectedL4.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDigit(d)}
                  className={`h-9 rounded-lg font-mono-num text-xs font-bold border cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#1b273d]'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        {/* Salvare și liste salvate */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#26354f]">
          <div className="flex gap-2">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Nume listă de salvat..."
              className="flex-1 h-9 rounded-xl bg-slate-100 dark:bg-[#1b273d] px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                onSavePreset(presetName || 'Listă rapidă', selectedNums, matchMode, selectedL4, l4Exact);
                setPresetName('');
              }}
              className="px-3 h-9 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Salvează
            </button>
          </div>

          {savedPresets.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {savedPresets.map((p) => (
                <div
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#26354f] px-2.5 py-1 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNums(p.numbers);
                      setMatchMode(p.matchMode);
                      setSelectedL4(p.line4Digits);
                      setL4Exact(p.line4Exact);
                    }}
                    className="font-semibold hover:text-sky-400 cursor-pointer"
                  >
                    {p.name} ({p.numbers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(p.id)}
                    className="text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-[#26354f]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] text-xs font-semibold cursor-pointer"
          >
            Închide
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(selectedNums.join(', '), matchMode, selectedL4.join(', '), l4Exact);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Aplică selecția
          </button>
        </div>
      </div>
    </div>
  );
};
```

---

## Etapa 20 — Experiență Mobilă, Sertar Filtre & Tab Dedicat Backtest

Pe telefoane și tablete înguste (`< lg`), filtrele dense din bara laterală sunt mutate într-un **bottom sheet** reutilizabil, paginarea devine compactă și andocată în bara fixă de acțiune, butoanele `−10 / +10` din bara `Istoric` se ascund sub `sm` (păstrând `Prezent / Prez.`), iar navigarea folosește o bară inferioară cu **6 tab-uri** (inclusiv **`Compară`**; desktop-ul expune **7 tab-uri**, incluzând și `Backtest`).

### 20.1. `src/components/MobileFilterSheet.tsx`
Aceasta este componenta de bază (**174 linii** în repository-ul complet), folosită atât de `ExtrageriTab`, cât și de `Generator2Tab`. Suportă `subtitleClassName` (de ex. emerald/rose pentru numărul de potriviri istorice), `primaryActionIcon` (de ex. `Sparkles`), `max-h-[90dvh]`, scrollbar subțire (`thin-scrollbar`), închidere pe `Escape` și spațiere `env(safe-area-inset-bottom)` pentru barele iOS/Android:

```tsx
import React, { useEffect } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';

interface MobileFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  subtitleClassName?: string;
  activeCount?: number;
  canReset?: boolean;
  onReset?: () => void;
  primaryActionLabel?: string;
  primaryActionIcon?: React.ReactNode;
  onPrimaryAction?: () => void;
  children: React.ReactNode;
}

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  subtitleClassName,
  activeCount = 0,
  canReset = false,
  onReset,
  primaryActionLabel = 'Vezi rezultate',
  primaryActionIcon,
  onPrimaryAction,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[45] lg:hidden flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Închide panoul de filtre"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs cursor-pointer"
      />

      {/* Slide-up Bottom Sheet */}
      <div className="relative z-10 w-full max-h-[90dvh] rounded-t-3xl bg-white dark:bg-[#131c2e] border-t border-slate-200 dark:border-[#26354f] shadow-2xl flex flex-col overflow-hidden">
        {/* Drag Handle */}
        <div className="flex justify-center pt-2 pb-1 shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600"
          />
        </div>

        {/* Sheet Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 pb-2.5 pt-0.5 border-b border-slate-200/80 dark:border-[#22304a]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-blue-600 dark:text-sky-400" />
              <h2 className="font-display font-bold text-[15px] sm:text-base text-slate-900 dark:text-white truncate">
                {title}
              </h2>
              {activeCount > 0 && (
                <span className="font-mono-num tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                  {activeCount}
                </span>
              )}
            </div>
            {subtitle && (
              <p
                className={`text-xs mt-0.5 truncate ${
                  subtitleClassName ?? 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canReset && onReset && (
              <button
                type="button"
                onClick={onReset}
                className="min-h-[36px] px-2.5 rounded-xl border border-rose-500/45 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/45 dark:bg-rose-950/40 dark:text-rose-200 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Închide"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Filter Controls */}
        <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-3 space-y-3.5 overscroll-contain">
          {children}
        </div>

        {/* Fixed Bottom Action */}
        <div className="shrink-0 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200/80 dark:border-[#22304a] bg-slate-50/95 dark:bg-[#0f172a]/95 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => {
              if (onPrimaryAction) {
                onPrimaryAction();
              } else {
                onClose();
              }
            }}
            className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            {primaryActionIcon}
            <span>{primaryActionLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
```

### 20.2. Bara mobilă fixă cu paginare pe un singur rând (`Pag.`) & navigare adaptivă
În `Generator2Tab.tsx` (**4.708 linii**), când modul **`Toate posibile`** (`Max 1.000` / `Max 2.000`) generează mai mult de o pagină (`PAGE_SIZE = 20`), banda compactă `Pag.` este **andocată direct în cardul sticky de sus** (fără bară duplicat în partea de jos a listei). Pe desktop (`lg:`), toate panourile laterale (`Extrageri`, `Generator` — cu scroll intern `thin-scrollbar` adaptat temei și butoanele **`Generează toate / Copiază`** mutate într-un panou propriu separat chiar deasupra barei sticky `Pag.` —, `Matrice` cu bandă sticky rotunjită `Extrageri / Secțiuni`, panou **`Extragerea următoare reală`** strâns implicit, riglele grafice **`Margini & Anvergură (1–50)`**, **`Euro · Distanța L1 & Punte L3`** și *scroll-spy* corect pe `Paritate` & `L1`, previzualizarea compactă `Arhivă`) pornesc **deschise implicit** și aliniate stabil la `lg:top-[136px]` (`lg:max-h-[calc(100vh-158px)]`). Între `Acoperire lot` și `Pag.` stă panoul unificat **`Live | Țintă | Ambele`** (cu bordură și sortare **emerald** pentru Live și **amber** pentru Țintă, coloane paralele pe 6 rânduri în `Ambele`, pornit și păstrat automat pe **`Ambele`** în `Simulare ON` pe desktop inclusiv la navigarea între pagini, `Ascunde / Arată` pe ambele, bară compactă `Verificare extragere în direct` când `Simulare OFF` și Live e gol, și modal Live curățat dedicat selecției), plus **sincronizarea automată** cu `Istoric` / `Simulare ON / OFF` (în `Simulare OFF`, `Live` din Generator urmărește ultima extragere în timp ce `Compară` afișează perechea `penultima → ultima`; în `Simulare ON`, cele două pagini coincid 1:1). Bara de sus desktop rămâne `hidden lg:flex lg:sticky lg:top-[136px]`:

```tsx
import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CompactPaginationStripProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  onChangePage: (nextPage: number) => void;
}

export const CompactPaginationStrip: React.FC<CompactPaginationStripProps> = ({
  page,
  totalPages,
  totalItems,
  pageSize = 20,
  onChangePage,
}) => {
  if (totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-nowrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-[#22304a] text-xs">
      <span className="font-mono-num tabular-nums text-slate-500 dark:text-slate-400 truncate">
        Pag. <strong className="text-slate-900 dark:text-white">{page}</strong>/{totalPages} · {start}–{end}/{totalItems.toLocaleString('ro-RO')}
      </span>
      <div className="inline-flex items-center gap-1 shrink-0">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChangePage(page - 1)}
          aria-label="Pagina anterioară"
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChangePage(page + 1)}
          aria-label="Pagina următoare"
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
```

> **Convenții de UX din aplicația reală (`App.tsx`, `MatriceTab.tsx`, `Generator2Tab.tsx`):**
> * **Navigare adaptivă:** pe desktop apar **7 tab-uri** (`Extrageri`, `Compară`, `Generator`, `Matrice`, `Backtest`, `Despre`, `Arhivă`); pe mobil bara inferioară fixă afișează **6 tab-uri** (`Extrageri`, `Compară`, `Generator`, `Matrice`, `Despre`, `Arhivă`; `Backtest` se deschide direct din `Generator`).
> * **Controale globale în antet:** **`Sim. ON/OFF`** (comută rapid între ultima extragere anterioară și `Prezent`, alături de bara `Istoric:` fixată permanent fără `look-ahead`), **`Fix ON/OFF`** (activează regulile poziționale stricte pe sloturi) și **`Zoom ON/OFF`** (activează/blochează gestul de pinch-zoom pe mobil, revenind la scara `1.0` pe `OFF`).
> * **Aliniere segmentată în `MatriceTab.tsx`:** rândurile `Extrageri:` (`Toate / 100 / 50 / 25 / 10`) și `Secțiuni:` (`1–50 / L4 / Euro / Tipare / Paritate / L1`) împart aceeași înălțime și pistă segmentată (`h-[30px]`, `grid-cols-6 lg:flex`).
> * **Sertarul `FILTRE` din `Generator2Tab.tsx`:** chip-uri active sus → 2 carduri (`Reguli & Filtre`, `Liste & Selecție`) → selector segmentat `1 3 5 10 15 20 Toate` + comutator `Max 1.000 / Max 2.000` → preseturi rapide → comutatoare `Fără ultima extragere` și `Diversitate maximă` → sincronizare cu `Extrageri` → blocul de simulare cu **`Oprește automat la țintă`** (`5+2` până la `4+0`).

### 20.3. `src/components/BacktestTab.tsx`
În aplicația completă, **`TabId`** include `'backtest'` (`'extrageri' | 'generator' | 'matrice' | 'backtest' | 'despre' | 'json'`). Componenta `BacktestTab` oferă un tab dedicat pe desktop (și un ecran dedicat accesibil din `Generator` pe mobil) în jurul `BacktestPanel`:

```tsx
import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { BacktestResult } from '../types/eurojackpot';
import { BacktestPanel } from './BacktestPanel';

interface BacktestTabProps {
  cutoffBar?: React.ReactNode;
  activeRulesSummary?: string;
  allDrawsLength: number;
  btWindow: number;
  btTicketsPerDraw: number;
  isBacktesting: boolean;
  backtestResult: BacktestResult | null;
  onWindowChange: (next: number) => void;
  onTicketsPerDrawChange: (next: number) => void;
  onRunBacktest: () => void;
  onOpenGenerator?: () => void;
}

export const BacktestTab: React.FC<BacktestTabProps> = ({
  cutoffBar,
  activeRulesSummary,
  allDrawsLength,
  btWindow,
  btTicketsPerDraw,
  isBacktesting,
  backtestResult,
  onWindowChange,
  onTicketsPerDrawChange,
  onRunBacktest,
  onOpenGenerator,
}) => {
  return (
    <div className="space-y-4">
      {cutoffBar}

      <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Validare Walk-Forward · Fără Look-Ahead</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            La fiecare pas, solver-ul vede strict extragerile anterioare și generează bilete
            evaluate apoi pe extragerea imediat următoare (Cat. 1–12).
          </p>
          {activeRulesSummary && (
            <p className="text-xs font-mono-num text-sky-600 dark:text-sky-300">
              Reguli active: {activeRulesSummary}
            </p>
          )}
        </div>

        {onOpenGenerator && (
          <button
            type="button"
            onClick={onOpenGenerator}
            className="shrink-0 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-100 dark:bg-[#1b273d] hover:bg-slate-200 dark:hover:bg-[#233350] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Înapoi la Generator</span>
          </button>
        )}
      </div>

      <BacktestPanel
        allDrawsLength={allDrawsLength}
        btWindow={btWindow}
        btTicketsPerDraw={btTicketsPerDraw}
        isBacktesting={isBacktesting}
        backtestResult={backtestResult}
        onWindowChange={onWindowChange}
        onTicketsPerDrawChange={onTicketsPerDrawChange}
        onRunBacktest={onRunBacktest}
      />
    </div>
  );
};
```

*(În repo-ul complet, `src/components/BacktestTab.tsx` — **301 linii** — afișează și rezumatul detaliat al filtrelor active din `Generator2Tab` și exportul rapid al rezultatelor.)*

---

## Etapa 21 — Distribuția Tiparelor 1:1 & Optimizatorul Local

### 21.1. `src/components/MatricePatternDistributions.tsx`
În tab-ul **Matrice**, secțiunea **Tipare** oglindește **rând cu rând** structura unui card `DrawCard`: `P · I`, `1–25 : 26–50`, `Culori (X/4)`, matricea **`Clase PP / PI / IP / II pe extragere (0×–5×)`** (unde procentele reprezintă **% din extrageri** în care o clasă apare de `0..5` ori — fiecare rând însumează `100%`), plus rezumatele pentru `L1`, `L2`, `L3` și `L4`:

```tsx
import React, { useMemo } from 'react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
import { getDrawMetrics, PARITY_META } from '../utils/eurojackpotMath';

interface Bucket {
  label: string;
  count: number;
  pct: number;
}

export interface PatternDistributionSummary {
  total: number;
  parity: Bucket[];
  halfSplit: Bucket[];
  colors: Bucket[];
  classCounts: Record<ParityCategory, number[]>;
  distinctL4: Bucket[];
  avgL1: number;
  avgL2: number;
  avgL3: number;
}

function toBuckets(map: Map<string, number>, total: number, order?: string[]): Bucket[] {
  const keys = order ?? Array.from(map.keys()).sort((a, b) => (map.get(b) ?? 0) - (map.get(a) ?? 0));
  return keys.map((label) => {
    const count = map.get(label) ?? 0;
    return { label, count, pct: total > 0 ? (count / total) * 100 : 0 };
  });
}

export function computePatternDistributions(draws: Draw[]): PatternDistributionSummary {
  const parityMap = new Map<string, number>();
  const halfMap = new Map<string, number>();
  const colorMap = new Map<string, number>();
  const l4Map = new Map<string, number>();
  const classCounts: Record<ParityCategory, number[]> = {
    PP: [0, 0, 0, 0, 0, 0],
    PI: [0, 0, 0, 0, 0, 0],
    IP: [0, 0, 0, 0, 0, 0],
    II: [0, 0, 0, 0, 0, 0],
  };

  let sumL1 = 0;
  let sumL2 = 0;
  let sumL3 = 0;

  for (const draw of draws) {
    const m = getDrawMetrics(draw);
    const pKey = `${m.p}P · ${m.i}I`;
    const hKey = `${m.lowCount} mici · ${m.highCount} mari`;
    const cKey = `${m.culori}/4`;
    const dKey = `${m.distinctDigits} cifre`;

    parityMap.set(pKey, (parityMap.get(pKey) ?? 0) + 1);
    halfMap.set(hKey, (halfMap.get(hKey) ?? 0) + 1);
    colorMap.set(cKey, (colorMap.get(cKey) ?? 0) + 1);
    l4Map.set(dKey, (l4Map.get(dKey) ?? 0) + 1);

    classCounts.PP[m.pp] += 1;
    classCounts.PI[m.pi] += 1;
    classCounts.IP[m.ip] += 1;
    classCounts.II[m.ii] += 1;

    sumL1 += m.line1.reduce((acc, v) => acc + v, 0);
    sumL2 += m.line2.reduce((acc, v) => acc + v, 0);
    sumL3 += m.line3.reduce((acc, v) => acc + v, 0);
  }

  const total = draws.length;
  return {
    total,
    parity: toBuckets(parityMap, total, ['0P · 5I', '1P · 4I', '2P · 3I', '3P · 2I', '4P · 1I', '5P · 0I']),
    halfSplit: toBuckets(halfMap, total, [
      '0 mici · 5 mari',
      '1 mici · 4 mari',
      '2 mici · 3 mari',
      '3 mici · 2 mari',
      '4 mici · 1 mari',
      '5 mici · 0 mari',
    ]),
    colors: toBuckets(colorMap, total, ['1/4', '2/4', '3/4', '4/4']),
    classCounts,
    distinctL4: toBuckets(l4Map, total).slice(0, 6),
    avgL1: total > 0 ? sumL1 / (total * 5) : 0,
    avgL2: total > 0 ? sumL2 / (total * 4) : 0,
    avgL3: total > 0 ? sumL3 / (total * 4) : 0,
  };
}

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

const BucketList: React.FC<{ title: string; items: Bucket[] }> = ({ title, items }) => (
  <div className="rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#0f172a]/60 p-3 space-y-2">
    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
      {title}
    </h4>
    <div className="space-y-1.5">
      {items.map((item) => (
        <div key={item.label} className="space-y-0.5 text-xs">
          <div className="flex justify-between font-mono-num tabular-nums">
            <span>{item.label}</span>
            <span className="text-slate-500 dark:text-slate-400">
              {item.count} ({item.pct.toFixed(1)}%)
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#1e2d47] overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500 dark:bg-sky-400"
              style={{ width: `${Math.min(100, item.pct)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const MatricePatternDistributions: React.FC<{ draws: Draw[] }> = ({ draws }) => {
  const summary = useMemo(() => computePatternDistributions(draws), [draws]);

  if (summary.total === 0) return null;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display font-bold text-base sm:text-lg">
          Distribuția Tiparelor în Istoric
        </h3>
        <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
          {summary.total.toLocaleString('ro-RO')} extrageri analizate
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <BucketList title="Par / Impar (P · I)" items={summary.parity} />
        <BucketList title="1–25 : 26–50" items={summary.halfSplit} />
        <BucketList title="Culori distincte (X/4)" items={summary.colors} />
        <BucketList title="Cifre distincte L4" items={summary.distinctL4} />
      </div>

      {/* Matrice Clase PP / PI / IP / II (0×–5×) */}
      <div className="rounded-xl border border-slate-200/90 dark:border-[#26354f] p-3 overflow-x-auto">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Clase PP / PI / IP / II pe extragere (0×–5×)
          </h4>
          <span className="text-[11px] text-slate-400">% din extrageri</span>
        </div>
        <table className="w-full text-xs font-mono-num tabular-nums">
          <thead>
            <tr className="text-slate-400 border-b border-slate-200 dark:border-[#22304a]">
              <th className="text-left py-1.5 pr-2">Clasă</th>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <th key={k} className="text-right py-1.5 px-1.5">
                  {k}×
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((cat) => (
              <tr key={cat} className="border-b last:border-b-0 border-slate-100 dark:border-[#1c2840]">
                <td className="py-1.5 pr-2">
                  <span className={`inline-block px-2 py-0.5 rounded-md font-bold ${PARITY_META[cat].bgClass}`}>
                    {cat}
                  </span>
                </td>
                {summary.classCounts[cat].map((count, k) => (
                  <td key={k} className="text-right py-1.5 px-1.5">
                    {((count / summary.total) * 100).toFixed(1)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Medii rapide L1 / L2 / L3 */}
      <div className="grid grid-cols-3 gap-2.5 text-center font-mono-num text-xs">
        <div className="rounded-xl bg-violet-500/10 border border-violet-500/25 py-2.5">
          <div className="text-[11px] text-violet-400">Medie L1</div>
          <div className="font-bold text-sm">{summary.avgL1.toFixed(2)}</div>
        </div>
        <div className="rounded-xl bg-sky-500/10 border border-sky-500/25 py-2.5">
          <div className="text-[11px] text-sky-400">Medie L2</div>
          <div className="font-bold text-sm">{summary.avgL2.toFixed(2)}</div>
        </div>
        <div className="rounded-xl bg-orange-500/10 border border-orange-500/25 py-2.5">
          <div className="text-[11px] text-orange-400">Medie L3</div>
          <div className="font-bold text-sm">{summary.avgL3.toFixed(2)}</div>
        </div>
      </div>
    </section>
  );
};
```

> **Notă (repository-ul complet):** versiunea din producție (`src/components/MatricePatternDistributions.tsx`, **1.611 linii**) include toate blocurile unui `DrawCard` în exact aceeași ordine vizuală — inclusiv rezumatele **Euro (2/12)**, **Euro L1/L2**, **Σ (min / med / max) și distribuția U** pentru **`Linia 1`, `Linia 2`, `Linia 3`** (cu evidențiere emerald pentru țintă la `Arată & Compară`), tuplurile exacte de **pași L2**, **tranziții L3**, **frecvențe cifre L4 (`0–9`)** și butoane de comutare compactă pe mobil.

### 21.2. `src/utils/localAdvisor.ts` — Optimizatorul Local (100% offline, fără AI extern)
Optimizatorul rulează **exclusiv în browser**, pe fereastra activă `scopedDraws` (fără chei API și fără `look-ahead`). Iată nucleul compilabil pentru diagnostic și analiză:

```ts
import type { Draw, GeneratorConfig } from '../types/eurojackpot';
import { getDrawMetrics } from './eurojackpotMath';

export interface HistorySnapshot {
  total: number;
  pctColors3Plus: number;
  topParity: string;
  topParityPct: number;
  topHalfSplit: string;
  hottestDigitsL4: number[];
}

export interface ConfigDiagnosis {
  matchingDraws: number;
  totalDraws: number;
  coveragePct: number;
  severity: 'ok' | 'tight' | 'zero';
  warnings: string[];
}

export function analyzeScopedHistory(draws: Draw[]): HistorySnapshot {
  const total = draws.length;
  if (total === 0) {
    return {
      total: 0,
      pctColors3Plus: 0,
      topParity: '—',
      topParityPct: 0,
      topHalfSplit: '—',
      hottestDigitsL4: [],
    };
  }

  let colors3Plus = 0;
  const parityFreq = new Map<string, number>();
  const halfFreq = new Map<string, number>();
  const digitFreq = new Array<number>(10).fill(0);

  for (const draw of draws) {
    const m = getDrawMetrics(draw);
    if (m.culori >= 3) colors3Plus += 1;
    const pKey = `${m.p}P · ${m.i}I`;
    const hKey = `${m.lowCount}:${m.highCount}`;
    parityFreq.set(pKey, (parityFreq.get(pKey) ?? 0) + 1);
    halfFreq.set(hKey, (halfFreq.get(hKey) ?? 0) + 1);
    for (let d = 0; d < 10; d += 1) {
      if (m.digitCounts[d] > 0) digitFreq[d] += 1;
    }
  }

  const [topParity, topParityCount] = Array.from(parityFreq.entries()).sort((a, b) => b[1] - a[1])[0];
  const [topHalfSplit] = Array.from(halfFreq.entries()).sort((a, b) => b[1] - a[1])[0];
  const hottestDigitsL4 = digitFreq
    .map((count, digit) => ({ digit, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((x) => x.digit);

  return {
    total,
    pctColors3Plus: (colors3Plus / total) * 100,
    topParity,
    topParityPct: (topParityCount / total) * 100,
    topHalfSplit,
    hottestDigitsL4,
  };
}

export function diagnoseGeneratorConfig(draws: Draw[], config: GeneratorConfig): ConfigDiagnosis {
  const totalDraws = draws.length;
  const latestSet = new Set(draws[0]?.mainNumbers ?? []);
  const warnings: string[] = [];

  if (config.line4Exact && config.requiredDigitsL4.length > 0 && config.requiredDigitsL4.length < 3) {
    warnings.push('L4 Exact cu mai puțin de 3 cifre este extrem de restrictiv.');
  }
  const fixedCount = config.fixedMain.filter((v) => v !== null).length;
  if (fixedCount >= 4) {
    warnings.push(`Ai fixat ${fixedCount}/5 bile principale — spațiul de combinare este foarte mic.`);
  }

  let matchingDraws = 0;
  for (const draw of draws) {
    const m = getDrawMetrics(draw);
    if (m.culori < config.culoriMin) continue;
    if (config.excludeLatest && draw !== draws[0] && draw.mainNumbers.some((n) => latestSet.has(n))) {
      continue;
    }
    const fixedOk = config.fixedMain.every((val, idx) => val === null || draw.mainNumbers[idx] === val);
    if (!fixedOk) continue;
    const l3Ok = config.fixedLine3.every((val, idx) => val === null || m.line3[idx] === val);
    if (!l3Ok) continue;
    if (config.requiredDigitsL4.length > 0) {
      const hasAll = config.requiredDigitsL4.every((d) => m.digitCounts[d] > 0);
      if (!hasAll) continue;
      if (config.line4Exact && m.distinctDigits !== config.requiredDigitsL4.length) continue;
    }
    matchingDraws += 1;
  }

  const coveragePct = totalDraws > 0 ? (matchingDraws / totalDraws) * 100 : 0;
  const severity = matchingDraws === 0 ? 'zero' : coveragePct < 2 ? 'tight' : 'ok';
  if (severity === 'zero') {
    warnings.push('Nicio extragere istorică nu respectă simultan regulile curente (0%).');
  }

  return { matchingDraws, totalDraws, coveragePct, severity, warnings };
}
```

> **Notă (repository-ul complet):** `src/utils/localAdvisor.ts` (**2.902 linii**) și interfața sa `src/components/LocalAdvisorModal.tsx` (**1.734 linii**) oferă **3 sub-tab-uri** complete:
> 1. **`Strategii & Diagnostic`** — sfaturi adaptate tab-ului deschis, diagnostic reguli + **lot activ & Live / Țintă**, **strângere automată spre `≤ 1.000 / 2.000` variante**, recomandări **`Σ & U` pe `L1–L3`**, **comparare Top 3 strategii** (`50 / 100` extrageri vs. `~2.85%` aleator), profiluri presetate (cu aplicare 1-click în `Generator`) și scor de acoperire istorică;
> 2. **`Coduri Fix`** — **Amprenta L1 (`5+2` poziții fixe + `E1/E2` fixe)** cu constructor interactiv, calcul exact al reducerii din `139.838.160`, amprente repetate din istoric și aplicare în modul *Toate* (sau *Doar L1*), plus propuneri de sloturi fixe pe **4 niveluri de risc** (`lejer`, `hibrid`, `mediu`, `sniper`) și **auto-relaxare** din `0%`;
> 3. **`Întreabă Asistentul`** — motor local de întrebări/răspunsuri determinist pe statisticile ferestrei active, cu panou pliabil **`Comenzi rapide (19)`** grupate în 3 categorii (`Analiză & Strategii`, `Filtre & Riglă L1–L4`, `Simulare & Backtest` — incl. **`Simulare pas-cu-pas`**, **`Jurnalul meu`** live, **`Backtest vs. ~2.85%`**, **`Lipite (L2 = 1)`** și **`Rigla L2 & Centrate`**), filtru **`/`**, buton **`Curăță`** și aplicare 1-click (`0 bile lipite` / `Centrate ±5`, fără server și fără model extern).

---

## Etapa 22 — PWA Offline, Instalare și Code Splitting (`React.lazy`)

### 22.1. Hook-urile `src/hooks/useOnlineStatus.ts` și `src/hooks/usePWAInstall.ts`
```ts
// src/hooks/useOnlineStatus.ts
import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return isOnline;
}
```

```ts
// src/hooks/usePWAInstall.ts
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    setIsInstalled(standalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, install };
}
```

### 22.2. `src/components/OfflineIndicator.tsx` și `src/components/PWAInstallButton.tsx`
```tsx
// src/components/OfflineIndicator.tsx
import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <span
      role="status"
      title="Mod offline — date salvate local"
      className="p-2 rounded-xl border border-amber-500/40 bg-amber-950/50 text-amber-300 inline-flex items-center"
    >
      <WifiOff className="w-4 h-4" />
    </span>
  );
};
```

```tsx
// src/components/PWAInstallButton.tsx
import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  if (isInstalled || !isInstallable) return null;
  return (
    <button
      type="button"
      onClick={install}
      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
    >
      <Download className="w-3.5 h-3.5" />
      Instalează PWA
    </button>
  );
};
```

### 22.3. Înregistrare Service Worker în `src/main.tsx`
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```
*(Dacă TypeScript cere tipurile PWA în `tsconfig.app.json`, adaugă `"vite-plugin-pwa/client"` în `"types"`.)*

### 22.4. Code Splitting (`React.lazy`) în `src/App.tsx`
În locul importurilor statice pentru tab-urile secundare și ferestrele modale grele, folosești:
```tsx
import React, { Suspense } from 'react';

const MatriceTab = React.lazy(() =>
  import('./components/MatriceTab').then((m) => ({ default: m.MatriceTab }))
);
const GeneratorTab = React.lazy(() =>
  import('./components/GeneratorTab').then((m) => ({ default: m.GeneratorTab }))
);
const BacktestTab = React.lazy(() =>
  import('./components/BacktestTab').then((m) => ({ default: m.BacktestTab }))
);
const DespreTab = React.lazy(() =>
  import('./components/DespreTab').then((m) => ({ default: m.DespreTab }))
);
const JsonTab = React.lazy(() =>
  import('./components/JsonTab').then((m) => ({ default: m.JsonTab }))
);
const AdvancedFiltersModal = React.lazy(() =>
  import('./components/AdvancedFiltersModal').then((m) => ({ default: m.AdvancedFiltersModal }))
);
const NumbersSelectorModal = React.lazy(() =>
  import('./components/NumbersSelectorModal').then((m) => ({ default: m.NumbersSelectorModal }))
);
const LocalAdvisorModal = React.lazy(() =>
  import('./components/LocalAdvisorModal').then((m) => ({ default: m.LocalAdvisorModal }))
);
```
Și le învelești în `<Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>...</Suspense>`. Vite va genera automat chunk-uri `.js` separate pentru fiecare tab și modal (în repository-ul real, `GeneratorTab` se numește `Generator2Tab.tsx`, iar lista de extrageri este izolată în `ExtrageriTab.tsx`).

---

## Etapa 23 — Pagina live `src/components/DespreTab.tsx`

Creează `src/components/DespreTab.tsx` cu exemplu interactiv sincronizat în timp real cu `DrawCard`, indicator live al bazei de date și aliniere sticky stabilă `lg:top-[136px]` / `lg:max-h-[calc(100vh-158px)]` cu `.thin-scrollbar` sincronizat cu tema:

```tsx
import React, { useState } from 'react';
import type { Draw } from '../types/eurojackpot';
import {
  DEMO_DRAW,
  getDrawMetrics,
  getMarginalStartDigit,
  PARITY_META,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface DespreTabProps {
  allDraws: Draw[];
}

export const DespreTab: React.FC<DespreTabProps> = ({ allDraws }) => {
  const latestDraw = allDraws[0] ?? DEMO_DRAW;
  const oldestDraw = allDraws[allDraws.length - 1] ?? latestDraw;
  const classicDraw = allDraws.find((d) => d.date === '12.12.2025') ?? DEMO_DRAW;
  const [mode, setMode] = useState<'latest' | 'classic'>('latest');

  const activeDraw = mode === 'latest' ? latestDraw : classicDraw;
  const m = getDrawMetrics(activeDraw);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 items-start">
      <aside className="space-y-4 lg:sticky lg:top-[136px] lg:max-h-[calc(100vh-158px)] lg:overflow-y-auto thin-scrollbar">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Exemplu interactiv
            </span>
            <p className="text-[11px] font-mono-num text-slate-400">
              {allDraws.length.toLocaleString('ro-RO')} extrageri · {oldestDraw.date} → {latestDraw.date}
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-200 dark:bg-[#1b273d] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('latest')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                mode === 'latest' ? 'bg-white dark:bg-[#131c2e]' : 'text-slate-400'
              }`}
            >
              Ultima ({latestDraw.date})
            </button>
            <button
              type="button"
              onClick={() => setMode('classic')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                mode === 'classic' ? 'bg-white dark:bg-[#131c2e]' : 'text-slate-400'
              }`}
            >
              Clasic (12.12.2025)
            </button>
          </div>
        </div>

        <DrawCard draw={activeDraw} />
      </aside>

      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-5 sm:p-6 divide-y divide-slate-100 dark:divide-[#22304a] text-sm">
        <div className="pb-4 space-y-1">
          <h2 className="font-display font-bold text-xl">
            Explicație în timp real pentru {activeDraw.date}
          </h2>
          <p className="text-xs text-slate-400">
            Instrument exclusiv de analiză statistică și combinatorică; extragerile Eurojackpot
            sunt independente și nu garantează câștiguri.
          </p>
        </div>
        <div className="py-4 space-y-1">
          <h3 className="font-bold">1. Paritate 2D (cu 0 în față pentru 1–9)</h3>
          <p className="font-mono-num text-xs text-slate-400">
            {activeDraw.mainNumbers
              .map(
                (n, idx) =>
                  `${n < 10 ? `0${n}` : n}→${m.mainInfo[idx].category} (${PARITY_META[m.mainInfo[idx].category].colorName})`
              )
              .join(' · ')}
          </p>
        </div>
        <div className="py-4 space-y-1">
          <h3 className="font-bold">2. Linia 1 |c1 − c2| &amp; Linia 2 |nᵢ₊₁ − nᵢ|</h3>
          <p className="font-mono-num text-xs text-violet-400">
            L1: {m.line1.join(', ')} | L2: {m.line2.join(', ')}
          </p>
        </div>
        <div className="py-4 space-y-1">
          <h3 className="font-bold">3. Linia 3 (fără 0 în față pentru 1–9) &amp; Linia 4</h3>
          <p className="font-mono-num text-xs text-orange-400">
            {m.line3
              .map(
                (edge, idx) =>
                  `${activeDraw.mainNumbers[idx]}→${activeDraw.mainNumbers[idx + 1]}: |${m.mainInfo[idx].c2}−${getMarginalStartDigit(activeDraw.mainNumbers[idx + 1])}|=${edge}`
              )
              .join(' · ')}
          </p>
          <p className="font-mono-num text-xs text-emerald-400">
            L4 cifre distincte: {m.distinctDigits} / 10 (total apariții: {m.totalDigits})
          </p>
        </div>
        <div className="pt-4 space-y-1">
          <h3 className="font-bold">4. Modulele aplicației</h3>
          <p className="text-xs text-slate-400">
            Extrageri · Matrice &amp; Tipare (inclusiv matricea PP/PI/IP/II 0×–5×) · Generator CSP
            &amp; Toate posibile · Backtest walk-forward (Cat. 1–12) · Optimizator local · Arhivă
            &amp; PWA offline.
          </p>
        </div>
      </section>
    </div>
  );
};
```

> **Notă (repository-ul complet):** `src/components/DespreTab.tsx` (**1.488 linii**) extinde acest șablon la **16 secțiuni numerotate** și card `Legendă rapidă card (5+2)` (inclusiv etichetele **`B / L1–L4`**, panoul **`[L2] Riglă 1–50 · B1–B5`** cu mini-bilele neutre **`(1)` / `(50)`** și **`lipite [N]`**, **`Euro L3`** și **`Σ · U`**), cu **3 exemple interactive sincronizate** (`Ultima`, `Clasic 12.12.2025`, `Lipite + L3€`) și o **bară sticky de cuprins** (**9 butoane**) fixată imediat sub `CutoffSelectorBar` (`top-[94px] md:top-[116px]`) în timp ce titlul și subtitlul derulează normal. Bara include *scroll-spy* cu centrare automată a butonului activ, salt cu offset calculat dinamic, rânduri complete pe desktop (`lg:`) și un singur rând glisabil orizontal pe ecrane înguste (touch swipe cu `touch-scroll-x`, click-and-drag cu mouse-ul, rotița mouse-ului convertită în scroll orizontal și săgeți compacte `<` / `>` afișate automat la margini). Acoperă detaliat anatomia cardului (`Antet`, `PP/PI/IP/II`, etichetele aliniate `B / L1–L4` fără două puncte, panoul albastru în 3 rânduri **`[L2] Riglă 1–50 · B1–B5`** cu `↔ anvergură · ±echilibru`, capete `← / →`, mini-bile neutre **`(1)` / `(50)`**, `min · max · lipite [N]` mereu vizibil și clicabil — cu clarificarea că `lipite = N` numără pașii `L2 = 1`, ex. `31·32·33·34` = `3` —, puntea `Euro L3`, `Σ/U`), controalele globale (`Sim. ON/OFF`, `Fix ON/OFF`, `Zoom ON/OFF`, navigare desktop 6 tab-uri vs. mobil 5 tab-uri, `−10 / < / > / +10 / Prezent`), panourile deschise implicit pe desktop (`Extrageri`, `Generator`, `Matrice`, `Arhivă`), cipurile active **grupate pe culori `L1 (violet) · L2 (albastru) · L3 (portocaliu)`** în `Extrageri` (desktop + mobil) și `Generator` (`Reguli active`), cele **47 de filtre** din `Extrageri`, `Matrice` (`Extragerea următoare reală` strâns implicit, riglele grafice **`Margini & Anvergură (1–50)`**, **`Euro · Distanța L1 & Punte L3`** și `Distribuția Tiparelor în Istoric`), `Generator` (`Generează toate / Copiază` deasupra `Pag.`, `FILTRE`, `Reset` roșu complet, `Toate posibile`, evidențiere `Σ/U`, panoul unificat **`Live | Țintă | Ambele`** aliniat paralel pe 6 rânduri cu borduri și sortare emerald/amber, **`Salvează pasul`**, `Ascunde / Arată` și modal Live dedicat selecției, `Oprește automat la țintă`), `Backtest` (`Cat. 1–12` cu delta **`±pp vs. ~2.85%`** + **`Jurnal de simulare pas-cu-pas`**), `Optimizator local` (toate cele 3 sub-tab-uri: `Strategii & Diagnostic` cu strângeri `≤ 1.000/2.000`, `Σ/U` și Top 3; `Coduri Fix & Amprenta L1 (5+2)` cu constructor interactiv, statistici arhivă `994 / 20`, `55`, `1.013 / 1` și 4 niveluri de risc; `Întreabă Asistentul` cu **19 comenzi rapide** grupate în 3 categorii, filtru `/`, `Curăță` și `Jurnalul meu` live), `Arhivă`, comfort vizual, PWA (`registerSW` exclusiv în producție, `devOptions: { enabled: false }`) și nota statistică (`1 / 139.838.160`).

---

## Etapa 24 — Checklist final, harta fișierelor și publicarea pe GitHub Pages

Ai parcurs tot drumul de la un folder gol până la sistemul complet. Verifică în terminal:

```bash
# 1. Validare tipuri TypeScript (0 erori)
npm run lint

# 2. Suită de teste unitare automate (42 teste în repo-ul complet)
npm test

# 3. Validare bază de date JSON (1.014 extrageri în repo-ul complet)
python3 validate_draws.py

# 4. Build final de producție + PWA Workbox în dist/
npm run build
```

*(Dacă configurezi aplicația pentru un subpath diferit de `/`, setează `VITE_BASE_PATH` folosind `.env.example` ca model.)*

### Harta completă a celor 34 de fișiere din repository (37.817 linii)

| Categorie | Fișiere (linii) |
| :--- | :--- |
| **Core & Config** | `vite.config.ts` (143), `src/index.css` (172), `index.html` (28), `src/main.tsx` (21), `src/App.tsx` (2.412) |
| **Tipuri & Hook-uri** | `src/types/eurojackpot.ts` (247), `src/hooks/useExtrageriFilters.ts` (698), `src/hooks/usePWAInstall.ts` (59), `src/hooks/useOnlineStatus.ts` (22) |
| **Matematică, Solver & Optimizator Local** | `src/utils/generator2Solver.ts` (2.686), `src/utils/eurojackpotMath.ts` (2.315), `src/utils/localAdvisor.ts` (2.902), `src/utils/presetStorage.ts` (109) |
| **Tab-uri principale** | `src/components/Generator2Tab.tsx` (5.134), `src/components/MatriceTab.tsx`, `src/components/ExtrageriTab.tsx` (2.157), `src/components/DespreTab.tsx`, `src/components/ComparatieTab.tsx` (725), `src/components/JsonTab.tsx`, `src/components/BacktestTab.tsx` |
| **Componente & Modale** | `src/components/NumbersSelectorModal.tsx`, `src/components/MatricePatternDistributions.tsx`, `src/components/AdvancedFiltersModal.tsx`, `src/components/LocalAdvisorModal.tsx` (1.811), `src/components/DrawCard.tsx` (1.322), `src/components/DrawLabelInfoModal.tsx` (615), `src/components/BacktestPanel.tsx`, `src/components/SimulationJournalPanel.tsx`, `src/components/CutoffSelectorBar.tsx` (270), `src/components/MobileFilterSheet.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/OfflineIndicator.tsx` |
| **Python & Teste** | `scraper.py`, `validate_draws.py`, `generate_icons.py`, `tests/eurojackpotMath.test.ts` |

*(Include datele din `public/draws.json` — **1.014 extrageri**, `23.03.2012 – 18.12.2026` — și workflow-urile `.github/workflows/eurojackpot.yml`, `deploy.yml` și `generate-icons.yaml`.)*

### Cum urci pe GitHub și îl publici live gratuit:
```bash
git init
git add .
git commit -m "feat: complete Eurojackpot 2D analyzer, CSP solver, backtest, advisor, PWA and scraper"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
```
În setările repository-ului de pe GitHub (**Settings → Pages → Source: GitHub Actions**):
* `eurojackpot.yml` actualizează automat `public/draws.json` (programat marți și vineri seara, plus manual prin `workflow_dispatch` cu parametrul opțional `years`);
* `deploy.yml` construiește cu `VITE_BASE_PATH` calculat dinamic și publică automat pe GitHub Pages la `push` pe `main`, la rulare manuală (`workflow_dispatch`) și automat prin **`workflow_run`** imediat după finalizarea cu succes a `Update Eurojackpot Draws`.

---

### Ai acum seria completă de studiu și execuție:
1. **`STUDIAZA.md`** — teoria, arhitectura, algoritmii și 10 întrebări de interviu IT cu răspunsuri;
2. **`CONSTRUIESTE.md`** — fundația completă de la 0 (Etapele 1–10: Vite 8, Tailwind v4, Tipuri, Matematică 2D, Teste, Solver CSP, `DrawCard`, `Cutoff`, `Matrice`, `Generator`);
3. **`CONSTRUIESTE_PARTEA_2.md`** — extensia de nivel avansat (Etapele 11–17: `Fix ON/OFF`, `useExtrageriFilters`, `Walk-Forward Backtest`, `JsonTab`, GitHub Actions);
4. **`CONSTRUIESTE_PARTEA_3.md`** — finalizarea completă (Etapele 18–24: `scraper.py` Playwright, Modale cu **47 de reguli**, **`Tipare · Bile · L1 · L2 · L3 · L4`** & `Σ/U`, pagina **`Compară`** (`ComparatieTab.tsx`: `Istoric` vs. `Viitor` cronologic — `penultima → ultima` în `Simulare OFF`, aliniat 1:1 cu Generator în `Simulare ON`, antet compact pe mobil cu copiere doar pictogramă, carduri interactive legate la **Generator**), **`DrawLabelInfoModal.tsx`** (apăsare lungă ~0,5 s), `DrawCard` evidențiat curat doar prin **contur albastru** (fără eticheta scrisă `Activ`), `CutoffSelectorBar` cu **`−10 / +10`** doar pe desktop (`sm+`) și `Prezent / Prez.`, `Generator2Tab` cu mod **`Ambele`** implicit și persistent în `Simulare ON` pe desktop, sortare independentă `Live`/`Țintă`, `Generează`/`Copiază` integrate și card `huntStats` separat, `BacktestTab` + **`SimulationJournalPanel`**, `MatricePatternDistributions`, `localAdvisor` cu **Amprenta L1 (5+2)** + **19 comenzi rapide**, PWA Offline `registerSW` exclusiv în producție, `React.lazy`, `DespreTab` actualizat cu **10 capitole sticky**).
