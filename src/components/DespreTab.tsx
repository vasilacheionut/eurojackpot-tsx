import React, { useState } from 'react';
import type { Draw } from '../types/eurojackpot';
import {
  DEMO_DRAW,
  getDrawMetrics,
  getMarginalStartDigit,
  PARITY_META,
} from '../utils/eurojackpotMath';
import type { ParityCategory } from '../types/eurojackpot';
import { DrawCard } from './DrawCard';

interface DespreTabProps {
  allDraws: Draw[];
}

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

function formatTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export const DespreTab: React.FC<DespreTabProps> = ({ allDraws }) => {
  const latestDraw = allDraws[0] ?? DEMO_DRAW;
  const classicDraw =
    allDraws.find((d) => d.date === '12.12.2025') ?? DEMO_DRAW;

  const [exampleMode, setExampleMode] = useState<'latest' | 'classic'>('latest');
  const activeDraw = exampleMode === 'latest' ? latestDraw : classicDraw;
  const m = getDrawMetrics(activeDraw);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 items-start">
      {/* Left column: live example card + philosophy */}
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-6.25rem)] lg:overflow-y-auto">
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Exemplu interactiv
          </span>
          <div className="grid grid-cols-2 min-[480px]:inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-[#1b273d] w-full min-[480px]:w-auto">
            <button
              type="button"
              onClick={() => setExampleMode('latest')}
              className={`px-2 min-[380px]:px-2.5 py-1.5 min-[480px]:py-1 rounded-lg text-[12px] min-[380px]:text-[13px] font-semibold transition-colors whitespace-nowrap truncate text-center cursor-pointer ${
                exampleMode === 'latest'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Ultima ({latestDraw.date})
            </button>
            <button
              type="button"
              onClick={() => setExampleMode('classic')}
              className={`px-2 min-[380px]:px-2.5 py-1.5 min-[480px]:py-1 rounded-lg text-[12px] min-[380px]:text-[13px] font-semibold transition-colors whitespace-nowrap truncate text-center cursor-pointer ${
                exampleMode === 'classic'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Clasic (12.12.2025)
            </button>
          </div>
        </div>

        <DrawCard draw={activeDraw} />

        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            Ideea sistemului
          </h3>
          <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            În loc să privești numerele doar ca valori izolate, metoda transformă fiecare extragere într-o{' '}
            <strong className="text-slate-900 dark:text-white">
              amprentă geometrică pe cifre și distanțe
            </strong>
            . Combinând paritatea pe ambele cifre cu cele trei straturi de distanțe, poți identifica tipare structurale recurente și poți filtra sau genera variante echilibrate.
          </p>
        </div>
      </aside>

      {/* Right column: synchronized step-by-step guide */}
      <section className="min-w-0 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-6 shadow-xs divide-y divide-slate-100 dark:divide-[#22304a]">
        <div className="pb-4 space-y-1">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Cum se citește cardul și cum funcționează metoda
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400">
            Explicațiile de mai jos sunt calculate în timp real pentru cardul{' '}
            <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
              {activeDraw.date}
            </span>
            .
          </p>
        </div>

        {/* Step 1: Card Header */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            1. Antetul cardului — Echilibrul și diversitatea cromatică
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Prima linie sintetizează echilibrul clasic al celor 5 numere principale: data extragerii, raportul par/impar (
            <code className="font-mono-num text-[13px] font-semibold text-slate-800 dark:text-slate-200">
              {m.p}P · {m.i}I
            </code>
            ) și distribuția pe cele două jumătăți ale grilei 1–50 (
            <code className="font-mono-num text-[13px] font-semibold text-slate-800 dark:text-slate-200">
              1–25: {m.lowCount} · 26–50: {m.highCount}
            </code>
            ).
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            A doua linie arată câte dintre cele 4 clase de paritate pe cifre apar în extragere (
            <code className="font-mono-num text-[13px] font-semibold text-slate-800 dark:text-slate-200">
              Culori {m.culori}/4
            </code>
            ) și numărul exact de bile din fiecare clasă prezentă.
          </p>
        </div>

        {/* Step 2: Row 1 - 2D Digit Parity */}
        <div className="py-4 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            2. Rândul 1 — Paritatea 2D pe ambele cifre (PP, PI, IP, II)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Fiecare număr este privit ca pereche de două cifre (<code className="font-mono-num text-[13px]">c1</code> zecile, <code className="font-mono-num text-[13px]">c2</code> unitățile; pentru <code className="font-mono-num text-[13px]">1–9</code> se consideră <code className="font-mono-num text-[13px]">c1 = 0</code>, cifră pară). Astfel rezultă patru culori structurale:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px] sm:text-sm">
            {CATEGORIES.map((cat) => {
              const meta = PARITY_META[cat];
              return (
                <div
                  key={cat}
                  className="flex items-start gap-2.5 py-1"
                >
                  <span
                    className={`px-2 py-0.5 rounded font-mono-num text-[13px] font-bold shrink-0 ${meta.bgClass}`}
                  >
                    {cat}
                  </span>
                  <div className="text-slate-600 dark:text-slate-300 leading-snug">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {meta.colorName} ({meta.label}):
                    </span>{' '}
                    {meta.description}.
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-[13px] font-mono-num text-slate-600 dark:text-slate-300 pt-1">
            Pe exemplul {activeDraw.date}:{' '}
            {activeDraw.mainNumbers
              .map(
                (n, idx) =>
                  `${formatTwoDigits(n)} → ${m.mainInfo[idx].category}`
              )
              .join('  ·  ')}
          </div>
        </div>

        {/* Step 3: Row 2 - Digit Diff */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            3. Rândul 2 — Distanța internă |c1 − c2| (Linia 1 în filtre)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Bila violet de sub fiecare număr principal (și bila teal pentru numerele Euro) măsoară diferența absolută dintre cele două cifre ale numărului respectiv — un indicator al „deschiderii” interne a numărului (de la <code className="font-mono-num text-[13px]">0</code> pentru duble precum <code className="font-mono-num text-[13px]">22</code> până la <code className="font-mono-num text-[13px]">9</code> pentru <code className="font-mono-num text-[13px]">09</code>).
          </p>
          <div className="text-[13px] font-mono-num text-violet-700 dark:text-violet-300 leading-relaxed">
            Principale:{' '}
            {activeDraw.mainNumbers
              .map(
                (n, idx) =>
                  `${formatTwoDigits(n)}→|${m.mainInfo[idx].c1}−${m.mainInfo[idx].c2}|=${m.mainInfo[idx].digitDiff}`
              )
              .join(' · ')}{' '}
            | Euro:{' '}
            {activeDraw.euroNumbers
              .map(
                (n, idx) =>
                  `${formatTwoDigits(n)}→|${m.euroInfo[idx].c1}−${m.euroInfo[idx].c2}|=${m.euroInfo[idx].digitDiff}`
              )
              .join(' · ')}
          </div>
        </div>

        {/* Step 4: Row 3 - Adjacent Diff */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            4. Rândul 3 — Pasul între numere alăturate |nᵢ₊₁ − nᵢ| (Linia 2 în filtre)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Bilele albastre plasate între numerele principale consecutive (și bila aurie între cele două numere Euro) arată distanța numerică pe șirul sortat, evidențiind zonele compacte (<code className="font-mono-num text-[13px]">1–3</code>) față de salturile mari.
          </p>
          <div className="text-[13px] font-mono-num text-blue-700 dark:text-blue-300 leading-relaxed">
            Principale:{' '}
            {m.line2
              .map(
                (diff, idx) =>
                  `|${activeDraw.mainNumbers[idx + 1]}−${activeDraw.mainNumbers[idx]}|=${diff}`
              )
              .join(' · ')}{' '}
            | Euro: |{activeDraw.euroNumbers[1]}−{activeDraw.euroNumbers[0]}|=
            {Math.abs(activeDraw.euroNumbers[1] - activeDraw.euroNumbers[0])}
          </div>
        </div>

        {/* Step 5: Row 4 - Marginal Digit Transition */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            5. Rândul 4 — Tranziția între cifrele marginale (Linia 3 în filtre)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Bilele portocalii leagă ultima cifră a unui număr de prima cifră reală a numărului următor, <strong className="font-semibold text-slate-800 dark:text-slate-100">fără <code className="font-mono-num text-[13px]">0</code> în față pentru numerele <code className="font-mono-num text-[13px]">1–9</code></strong> (de ex. pentru <code className="font-mono-num text-[13px]">1 → 4</code>, diferența este <code className="font-mono-num text-[13px]">|1 − 4| = 3</code>). Scrierea cu <code className="font-mono-num text-[13px]">0</code> în față (<code className="font-mono-num text-[13px]">01–09</code>) rămâne valabilă doar pentru culorile <code className="font-mono-num text-[13px]">PP/PI/IP/II</code> și pentru <code className="font-mono-num text-[13px]">Linia 1</code>.
          </p>
          <div className="text-[13px] font-mono-num text-orange-700 dark:text-orange-300 leading-relaxed">
            Tranziții:{' '}
            {m.line3
              .map(
                (edge, idx) =>
                  `${activeDraw.mainNumbers[idx]}→${activeDraw.mainNumbers[idx + 1]}: |${m.mainInfo[idx].c2}−${getMarginalStartDigit(activeDraw.mainNumbers[idx + 1])}|=${edge}`
              )
              .join(' · ')}
          </div>
        </div>

        {/* Step 6: Row 5 - Line 4 Singular Digits 0-9 */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            6. Linia 4 — Spectrul cifrelor singulare 0–9 (strict pe cele 5 principale)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Sub fiecare variantă apare inventarul complet al cifrelor de la <code className="font-mono-num text-[13px]">0</code> la <code className="font-mono-num text-[13px]">9</code> extrase din cele 5 numere principale (fără <code className="font-mono-num text-[13px]">0</code> în față pentru numerele <code className="font-mono-num text-[13px]">1–9</code> și fără numerele Euro). Sub fiecare cifră vezi exact de câte ori apare în extragere, iar cifrele cu <code className="font-mono-num text-[13px]">0</code> indică cifrele absente din variantă.
          </p>
          <div className="text-[13px] font-mono-num text-emerald-700 dark:text-emerald-300 leading-relaxed">
            Prezente ({m.distinctDigits}/10):{' '}
            {m.digitCounts
              .map((cnt, d) => (cnt > 0 ? `${d}(${cnt}×)` : null))
              .filter(Boolean)
              .join(' · ')}{' '}
            | Lipsesc:{' '}
            {m.digitCounts
              .map((cnt, d) => (cnt === 0 ? String(d) : null))
              .filter(Boolean)
              .join(', ') || 'niciuna'}
          </div>
        </div>

        {/* Step 7: Workflow in App */}
        <div className="pt-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            7. Cum aplici metoda în celelalte secțiuni
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Simulare în timp („Istoric până la”):</strong> bara globală din partea de sus (<code className="font-mono-num text-[13px]">◀ / ▶</code>, listă cronologică de la <code className="font-mono-num text-[13px]">#1</code> până la prezent și buton rapid <code className="font-mono-num text-[13px]">Prezent</code>) restrânge simultan <strong className="text-slate-900 dark:text-white">Extrageri</strong>, <strong className="text-slate-900 dark:text-white">Generator</strong>, <strong className="text-slate-900 dark:text-white">Matrice</strong>, ferestrele de selecție/filtre și <strong className="font-mono-num text-[13px]">Despre</strong> strict la istoricul de până la data aleasă, fără acces la extragerile viitoare.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Extrageri &amp; Filtre:</strong> panoul pornește pliat (cu rezumat <code className="font-mono-num text-[13px]">Activ</code> și buton <code className="font-mono-num text-[13px]">Reset</code> protejat prin confirmare). Folosește butonul <code className="font-mono-num text-[13px]">Fix ON / OFF</code> din antet (sau direct din fereastra de selecție) pentru a comuta între filtrare <em>Aleator</em> (orice ordine) și filtrare strictă pe coloane (<code className="font-mono-num text-[13px]">Poz 1–5</code> pe Nr./L1, <code className="font-mono-num text-[13px]">Poz 1–4</code> pe L2/L3, plus mulțime exactă fără alte cifre pe <code className="font-mono-num text-[13px]">Linia 4</code>), păstrând automat coloanele selectate la comutare. Poți restrânge istoricul după an, poți selecta direct prin click pe card (antet, bile, <code className="font-mono-num text-[13px]">L1–L4</code>) sau din fereastra pe tot ecranul <strong className="text-slate-900 dark:text-white">Liste numere salvate</strong> și <strong className="text-slate-900 dark:text-white">Liste filtre salvate</strong>, cu previzualizare live în timp real.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Matrice:</strong> analizezi frecvența și absența pentru <code className="font-mono-num text-[13px]">1–50</code>, <code className="font-mono-num text-[13px]">Euro 1–12</code> și <strong className="text-slate-900 dark:text-white">Matrice Cifre 0–9 (Linia 4)</strong> implicit pe întregul istoric disponibil până la data de simulare (iar dacă ai un filtru activ în Extrageri, poți comuta cu un click între <strong className="text-slate-900 dark:text-white">Tot istoricul</strong> și <strong className="text-slate-900 dark:text-white">Filtrat Extrageri</strong>). Când istoricul este oprit în trecut (de ex. <code className="font-mono-num text-[13px]">#1000</code>), butonul <strong className="text-slate-900 dark:text-white">Arată &amp; Compară</strong> evidențiază direct pe grile numerele extragerii următoare și arată câte au fost în <strong className="text-slate-900 dark:text-white">Top 10 Fierbinți</strong>, <strong className="text-slate-900 dark:text-white">Top 10 Absente</strong> și <strong className="text-slate-900 dark:text-white">Top 3 Cifre</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Generator &amp; Backtest:</strong> pornește cu toate regulile libere (<code className="font-mono-num text-[13px]">Oricare</code>), folosește exact aceleași ferestre <strong className="text-slate-900 dark:text-white">Filtre</strong> și <strong className="text-slate-900 dark:text-white">Liste &amp; Selecție</strong> din Extrageri și oferă sincronizare bidirecțională (<code className="font-mono-num text-[13px]">Preia din Extrageri</code> și <code className="font-mono-num text-[13px]">Trimite în Extrageri</code>), <strong className="text-slate-900 dark:text-white">Preseturi rapide</strong>, comutare inline <code className="font-mono-num text-[13px]">L4 Exact</code>, excluderea automată a duplicatelor istorice și a ultimei extrageri, indicator <code className="font-mono-num text-[13px]">Max istoric: X/5</code>, blocare/regenerare individuală și export <code className="font-mono-num text-[13px]">Detaliat</code> / <code className="font-mono-num text-[13px]">Doar nr.</code> Când istoricul este oprit în trecut, poți apăsa <strong className="text-slate-900 dark:text-white">Arată &amp; Compară</strong> pentru a dezvălui următoarea extragere reală ascunsă și scorul exact <code className="font-mono-num text-[13px]">Cat. 1–12</code> pe variantele generate.
            </li>
          </ul>
        </div>

        {/* Step 8: How Backtest Works */}
        <div className="pt-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            8. Cum funcționează Backtest pe Istoric (Simulare Premii)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Backtest-ul răspunde la întrebarea: <em>„Ce rezultate ar fi obținut regulile mele curente din Generator dacă le-aș fi jucat constant în trecut?”</em>
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Simulare cronologică fără acces la viitor (walk-forward):</strong> pornește de la cea mai veche extragere din fereastra aleasă (<code className="font-mono-num text-[13px]">50</code>, <code className="font-mono-num text-[13px]">100</code>, <code className="font-mono-num text-[13px]">250</code> sau <code className="font-mono-num text-[13px]">Tot istoricul</code> vizibil până la data din <em>Istoric până la</em>) și avansează pas cu pas spre prezent. La fiecare extragere <code className="font-mono-num text-[13px]">t</code>, cunoaște strict doar extragerile anterioare (<code className="font-mono-num text-[13px]">t−1</code> și mai vechi) — astfel încât o combinație care avea să fie extrasă la <code className="font-mono-num text-[13px]">t</code> nu este blocată înainte de a se produce.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Generare strictă pe <code className="font-mono-num text-[13px]">1–20</code> variante / extragere:</strong> pentru fiecare tragere istorică, construiește aleator numărul ales de bilete respectând exact regulile din Generator (fără relaxare), apoi evaluează premiile pe cele <code className="font-mono-num text-[13px]">12</code> categorii oficiale (<code className="font-mono-num text-[13px]">Cat. 1–12</code>). Pentru că biletele sunt regenerate la fiecare rulare, scorul variază realist de la o simulare la alta.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Interpretarea indicatorilor:</strong> <strong className="text-slate-900 dark:text-white">Bilete premiate</strong> și <em>rată premiu</em> arată procentul de bilete câștigătoare (media pe bilete aleatorii la Eurojackpot este ~<code className="font-mono-num text-[13px]">2.8%</code>); <strong className="text-slate-900 dark:text-white">Extrageri prinse</strong> arată în câte extrageri s-a luat cel puțin un premiu; <strong className="text-slate-900 dark:text-white">Tipar potrivit</strong> arată câte extrageri reale au îndeplinit integral regulile selectate.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Numere fixe vs. reguli structurale:</strong> testarea cu numere fixe blocate pe tot istoricul măsoară cât de des au ieșit acele numere în trecut, pe când testarea fără numere fixe — folosind reguli structurale (<code className="font-mono-num text-[13px]">P/I</code>, <code className="font-mono-num text-[13px]">Culori 3–4</code>, <code className="font-mono-num text-[13px]">L1–L3</code>, <code className="font-mono-num text-[13px]">Linia 4</code>) — evaluează cel mai realist eficiența metodei pe termen lung. Rezultatul se resetează automat la orice modificare de reguli sau dată limită.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Ce variante joci în viitor:</strong> Backtest-ul este exclusiv pentru <em>validarea filtrului pe trecut</em> — nu lua variantele din <strong className="text-slate-900 dark:text-white">Cele mai bune potriviri simulate</strong> pentru a le juca în viitor (acelea corespund unor trageri vechi). După ce verifici că filtrul dă rezultate bune, pune bara globală pe <strong className="text-slate-900 dark:text-white">Prezent</strong> și apasă <strong className="text-slate-900 dark:text-white">Generează</strong> în panoul principal de deasupra pentru a obține variantele noi pentru următoarea extragere.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
};
