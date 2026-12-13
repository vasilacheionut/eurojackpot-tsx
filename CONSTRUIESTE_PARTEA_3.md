# CONSTRUIESTE_PARTEA_3.md — Finalizarea proiectului (Scraper Playwright, Modale, PWA, Code Splitting & Despre)

Acesta este ultimul volum al ghidului de construire de la 0 (`CONSTRUIESTE.md` → `CONSTRUIESTE_PARTEA_2.md` → **`CONSTRUIESTE_PARTEA_3.md`**). La finalul acestor etape ai absolut toate straturile aplicației reale:

1. **Etapa 18:** Scraper-ul real cu **Python + Playwright** (`scraper.py`)
2. **Etapa 19:** Ferestrele modale (`AdvancedFiltersModal.tsx` și `NumbersSelectorModal.tsx`)
3. **Etapa 20:** **PWA Offline + Instalare nativă** (`useOnlineStatus.ts`, `usePWAInstall.ts`, `OfflineIndicator.tsx`, `PWAInstallButton.tsx`, `main.tsx`) și **Code Splitting** cu `React.lazy`
4. **Etapa 21:** Ghidul live interactiv **`DespreTab.tsx`** (sincronizat în timp real cu `DrawCard`)
5. **Etapa 22:** Verificarea finală și lansarea pe **GitHub Pages**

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
python scraper.py --years 2026
python validate_draws.py
```

---

## Etapa 19 — Ferestrele Modale Interactive

### 19.1. `src/components/AdvancedFiltersModal.tsx`
Modal pentru regulile structurale (`culori`, `p`, `i`, `low`, `high`, `bila1`, `bila5`, `distinctDigits`) cu operator (`>=`, `<=`, `=`):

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

## Etapa 20 — PWA Offline, Instalare și Code Splitting (`React.lazy`)

### 20.1. Hook-urile `src/hooks/useOnlineStatus.ts` și `src/hooks/usePWAInstall.ts`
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

### 20.2. `src/components/OfflineIndicator.tsx` și `src/components/PWAInstallButton.tsx`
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

### 20.3. Înregistrare Service Worker în `src/main.tsx`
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

### 20.4. Code Splitting (`React.lazy`) în `src/App.tsx`
În locul importurilor statice pentru tab-urile secundare și modale, folosești:
```tsx
import React, { Suspense } from 'react';

const MatriceTab = React.lazy(() =>
  import('./components/MatriceTab').then((m) => ({ default: m.MatriceTab }))
);
const GeneratorTab = React.lazy(() =>
  import('./components/GeneratorTab').then((m) => ({ default: m.GeneratorTab }))
);
const DespreTab = React.lazy(() =>
  import('./components/DespreTab').then((m) => ({ default: m.DespreTab }))
);
const JsonTab = React.lazy(() =>
  import('./components/JsonTab').then((m) => ({ default: m.JsonTab }))
);
```
Și le învelești în `<Suspense fallback={<div className="h-48 rounded-2xl bg-white dark:bg-[#131c2e] animate-pulse" />}>...</Suspense>`. Vite va crea automat fișiere `.js` separate pentru fiecare tab!

---

## Etapa 21 — Pagina live `src/components/DespreTab.tsx`

Creează `src/components/DespreTab.tsx` cu exemplu interactiv sincronizat în timp real cu `DrawCard`:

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
  const classicDraw = allDraws.find((d) => d.date === '12.12.2025') ?? DEMO_DRAW;
  const [mode, setMode] = useState<'latest' | 'classic'>('latest');

  const activeDraw = mode === 'latest' ? latestDraw : classicDraw;
  const m = getDrawMetrics(activeDraw);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 items-start">
      <aside className="space-y-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-6.25rem)] lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Exemplu interactiv
          </span>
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
        <div className="pb-4">
          <h2 className="font-display font-bold text-xl">
            Explicație în timp real pentru {activeDraw.date}
          </h2>
        </div>
        <div className="py-4 space-y-1">
          <h3 className="font-bold">1. Paritate 2D (cu 0 în față pentru 1–9)</h3>
          <p className="font-mono-num text-xs text-slate-400">
            {activeDraw.mainNumbers
              .map((n, idx) => `${n < 10 ? `0${n}` : n}→${m.mainInfo[idx].category} (${PARITY_META[m.mainInfo[idx].category].colorName})`)
              .join(' · ')}
          </p>
        </div>
        <div className="py-4 space-y-1">
          <h3 className="font-bold">2. Linia 1 |c1 − c2| &amp; Linia 2 |nᵢ₊₁ − nᵢ|</h3>
          <p className="font-mono-num text-xs text-violet-400">
            L1: {m.line1.join(', ')} | L2: {m.line2.join(', ')}
          </p>
        </div>
        <div className="pt-4 space-y-1">
          <h3 className="font-bold">3. Linia 3 (fără 0 în față pentru 1–9) &amp; Linia 4</h3>
          <p className="font-mono-num text-xs text-orange-400">
            {m.line3
              .map(
                (edge, idx) =>
                  `${activeDraw.mainNumbers[idx]}→${activeDraw.mainNumbers[idx + 1]}: |${m.mainInfo[idx].c2}−${getMarginalStartDigit(activeDraw.mainNumbers[idx + 1])}|=${edge}`
              )
              .join(' · ')}
          </p>
        </div>
      </section>
    </div>
  );
};
```

---

## Etapa 22 — Checklist final de producție

Ai parcurs tot drumul de la un folder gol până la sistemul complet. Verifică în terminal:

```bash
# 1. Validare tipuri TypeScript (0 erori)
npm run lint

# 2. Suită de teste unitare automate (matematică, L3, Fix ON/OFF, CSP, Backtest)
npm test

# 3. Validare bază de date JSON
python validate_draws.py

# 4. Build final de producție + PWA Workbox în dist/
npm run build
```

### Cum urci pe GitHub și îl publici live gratuit:
```bash
git init
git add .
git commit -m "feat: complete Eurojackpot 2D analyzer, CSP solver, backtest, PWA and scraper"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
```
În setările repository-ului de pe GitHub (**Settings → Pages → Source: GitHub Actions**), workflow-ul `deploy.yml` va publica automat site-ul, iar `eurojackpot.yml` îl va actualiza automat în fiecare marți și vineri seara.

---

### Ai acum seria completă de studiu și execuție:
1. **`STUDIAZA.md`** — teoria, arhitectura, algoritmii și 10 întrebări de interviu IT cu răspunsuri;
2. **`CONSTRUIESTE.md`** — fundația completă de la 0 (Vite, Tailwind v4, Tipuri, Matematică 2D, Teste, Solver CSP, `DrawCard`, `Cutoff`, `Matrice`, `Generator`);
3. **`CONSTRUIESTE_PARTEA_2.md`** — extensia de nivel avansat (`Fix ON/OFF`, `useExtrageriFilters`, `Walk-Forward Backtest`, `JsonTab`, GitHub Actions);
4. **`CONSTRUIESTE_PARTEA_3.md`** — finalizarea completă (`scraper.py` Playwright, Modale, PWA Offline, `React.lazy`, `DespreTab`).
