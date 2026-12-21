import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Database,
  FlaskConical,
  Grid3X3,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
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

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

const GUIDE_SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'despre-card', label: 'Card & L1–L4' },
  { id: 'despre-bara', label: 'Bara & Fix/Sim' },
  { id: 'despre-extrageri', label: 'Extrageri' },
  { id: 'despre-matrice', label: 'Matrice & Tipare' },
  { id: 'despre-generator', label: 'Generator & Live' },
  { id: 'despre-backtest', label: 'Backtest' },
  { id: 'despre-advisor', label: 'Optimizator local' },
  { id: 'despre-json', label: 'Arhivă & PWA' },
];

function formatTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export const DespreTab: React.FC<DespreTabProps> = ({ allDraws }) => {
  const latestDraw = allDraws[0] ?? DEMO_DRAW;
  const oldestDraw = allDraws[allDraws.length - 1] ?? latestDraw;
  const classicDraw = useMemo(
    () => allDraws.find((d) => d.date === '12.12.2025') ?? DEMO_DRAW,
    [allDraws]
  );

  const [exampleMode, setExampleMode] = useState<'latest' | 'classic'>('latest');
  const [activeSection, setActiveSection] = useState<string>(GUIDE_SECTIONS[0].id);
  const [isPinned, setIsPinned] = useState(false);
  const [isDraggingNav, setIsDraggingNav] = useState(false);
  const [navFade, setNavFade] = useState({ left: false, right: false });

  const stickyNavRef = useRef<HTMLDivElement | null>(null);
  const navListRef = useRef<HTMLElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lockSpyUntilRef = useRef<number>(0);
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    didDrag: false,
    captured: false,
  });

  const activeDraw = exampleMode === 'latest' ? latestDraw : classicDraw;
  const m = getDrawMetrics(activeDraw);
  const l1Sum = m.line1.reduce((acc, v) => acc + v, 0);
  const l2Sum = m.line2.reduce((acc, v) => acc + v, 0);
  const l3Sum = m.line3.reduce((acc, v) => acc + v, 0);
  const l1Unique = new Set(m.line1).size;
  const l2Unique = new Set(m.line2).size;
  const l3Unique = new Set(m.line3).size;

  const updateNavFade = useCallback(() => {
    const el = navListRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = Math.ceil(el.scrollLeft + el.clientWidth) < el.scrollWidth - 4;
    setNavFade((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    let rafId = 0;
    const syncScrollState = () => {
      rafId = 0;
      const headerBottom = window.innerWidth >= 768 ? 116 : 94;
      const navRect = stickyNavRef.current?.getBoundingClientRect();
      const navHeight = navRect?.height ?? 48;
      const pinned = navRect ? navRect.top <= headerBottom + 1 : false;
      setIsPinned((prev) => (prev === pinned ? prev : pinned));

      if (Date.now() < lockSpyUntilRef.current) return;

      const threshold = headerBottom + navHeight + 28;
      let current = GUIDE_SECTIONS[0].id;
      for (const sec of GUIDE_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = sec.id;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const onScrollOrResize = () => {
      updateNavFade();
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncScrollState);
      }
    };

    updateNavFade();
    syncScrollState();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [updateNavFade]);

  useEffect(() => {
    const nav = navListRef.current;
    if (!nav) return;

    const onWheel = (e: WheelEvent) => {
      if (nav.scrollWidth <= nav.clientWidth + 2) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const canLeft = nav.scrollLeft > 1;
      const canRight = Math.ceil(nav.scrollLeft + nav.clientWidth) < nav.scrollWidth - 1;
      if ((e.deltaY > 0 && canRight) || (e.deltaY < 0 && canLeft)) {
        e.preventDefault();
        nav.scrollLeft += e.deltaY;
        updateNavFade();
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateNavFade) : null;
    ro?.observe(nav);
    nav.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      ro?.disconnect();
      nav.removeEventListener('wheel', onWheel);
    };
  }, [updateNavFade]);

  useEffect(() => {
    const nav = navListRef.current;
    const btn = btnRefs.current[activeSection];
    if (!nav || !btn || nav.scrollWidth <= nav.clientWidth + 2) return;
    const navRect = nav.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const targetLeft = nav.scrollLeft + (btnRect.left - navRect.left) - nav.clientWidth / 2 + btnRect.width / 2;
    nav.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activeSection]);

  const scrollNavBy = (dir: -1 | 1) => {
    const nav = navListRef.current;
    if (!nav) return;
    const step = Math.max(140, Math.round(nav.clientWidth * 0.68));
    nav.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const handleNavPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    dragStateRef.current.didDrag = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const nav = navListRef.current;
    if (!nav || nav.scrollWidth <= nav.clientWidth + 2) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: nav.scrollLeft,
      didDrag: false,
      captured: false,
    };
  };

  const handleNavPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = dragStateRef.current;
    const nav = navListRef.current;
    if (!st.active || !nav) return;
    const dx = e.clientX - st.startX;
    if (!st.didDrag && Math.abs(dx) > 5) {
      st.didDrag = true;
      setIsDraggingNav(true);
      if (!st.captured) {
        try {
          nav.setPointerCapture(st.pointerId);
          st.captured = true;
        } catch {
          // Ignore if pointer capture is unavailable
        }
      }
    }
    if (st.didDrag) {
      nav.scrollLeft = st.startScrollLeft - dx;
      updateNavFade();
    }
  };

  const endNavDrag = () => {
    const st = dragStateRef.current;
    const nav = navListRef.current;
    if (st.captured && nav) {
      try {
        nav.releasePointerCapture(st.pointerId);
      } catch {
        // Ignore if already released
      }
    }
    st.active = false;
    st.captured = false;
    setIsDraggingNav(false);
  };

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    lockSpyUntilRef.current = Date.now() + 650;
    setActiveSection(id);
    const headerBottom = window.innerWidth >= 768 ? 116 : 94;
    const navHeight = stickyNavRef.current?.getBoundingClientRect().height ?? 48;
    const targetTop = el.getBoundingClientRect().top + window.scrollY - (headerBottom + navHeight + 4);
    window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 items-start">
      {/* Left column: live example card + quick legend */}
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-[136px] lg:max-h-[calc(100vh-158px)] lg:overflow-y-auto thin-scrollbar">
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

        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Ideea sistemului
            </h3>
            {allDraws.length > 0 && (
              <span className="font-mono-num tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-500/25 whitespace-nowrap">
                {allDraws.length.toLocaleString('ro-RO')} extrageri
              </span>
            )}
          </div>
          <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            În loc să privești numerele doar ca valori izolate, metoda transformă fiecare extragere într-o{' '}
            <strong className="text-slate-900 dark:text-white">
              amprentă geometrică pe cifre și distanțe
            </strong>
            . Combinând paritatea pe ambele cifre cu cele trei straturi de distanțe și spectrul cifrelor{' '}
            <code className="font-mono-num text-[12px]">0–9</code>, poți explora tipare recurente, filtra istoricul, simula în timp fără acces la viitor și genera variante exacte.
          </p>
          {allDraws.length > 0 && (
            <p className="text-[12px] font-mono-num text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-[#22304a]">
              Interval activ: {oldestDraw.date} → {latestDraw.date}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Layers className="w-3.5 h-3.5 text-sky-500" />
            <span>Legendă rapidă card (5+2)</span>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[12.5px]">
            <dt className="font-mono-num font-bold text-slate-800 dark:text-slate-100">Rând 1</dt>
            <dd className="text-slate-600 dark:text-slate-300">Bile 5+2 colorate 2D (PP, PI, IP, II)</dd>
            <dt className="font-mono-num font-bold text-violet-600 dark:text-violet-300">Linia 1</dt>
            <dd className="text-slate-600 dark:text-slate-300">Diferență internă |c1 − c2| (cu 0 la 1–9)</dd>
            <dt className="font-mono-num font-bold text-blue-600 dark:text-blue-300">Linia 2</dt>
            <dd className="text-slate-600 dark:text-slate-300">Pas între bile |nᵢ₊₁ − nᵢ| (verde la L2 = 1)</dd>
            <dt className="font-mono-num font-bold text-orange-600 dark:text-orange-300">Linia 3</dt>
            <dd className="text-slate-600 dark:text-slate-300">Tranziție marginală (fără 0 la 1–9, incl. Euro)</dd>
            <dt className="font-mono-num font-bold text-sky-600 dark:text-sky-300">Riglă</dt>
            <dd className="text-slate-600 dark:text-slate-300">Mini-riglă 1–50, capete ← / → &amp; L2 min–max</dd>
            <dt className="font-mono-num font-bold text-amber-600 dark:text-amber-300">Σ · U</dt>
            <dd className="text-slate-600 dark:text-slate-300">Sumă &amp; valori unice pe L1, L2, L3 (interactive)</dd>
            <dt className="font-mono-num font-bold text-emerald-600 dark:text-emerald-300">Linia 4</dt>
            <dd className="text-slate-600 dark:text-slate-300">Frecvența cifrelor 0–9 (doar 5 principale)</dd>
          </dl>
        </div>
      </aside>

      {/* Right column: synchronized step-by-step guide */}
      <section className="min-w-0 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-6 shadow-xs divide-y divide-slate-100 dark:divide-[#22304a]">
        <div className="pb-3 space-y-1">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Ghid complet — Metoda și funcțiile aplicației
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400">
            Exemplele numerice din pașii 1–6 sunt calculate în timp real pentru cardul{' '}
            <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
              {activeDraw.date}
            </span>
            .
          </p>
        </div>

        {/* Sticky compact section navigation (single-row swipe on mobile, wrapped on desktop) */}
        <div
          ref={stickyNavRef}
          className={`sticky top-[94px] md:top-[116px] z-[15] -mx-4 sm:-mx-6 px-4 sm:px-6 py-2 bg-white/95 dark:bg-[#131c2e]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#22304a] transition-shadow duration-150 ${
            isPinned
              ? 'shadow-[0_8px_18px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_8px_18px_-8px_rgba(2,6,23,0.75)]'
              : ''
          }`}
        >
          <div className="relative">
            {navFade.left && (
              <div className="lg:hidden absolute inset-y-0 left-0 z-10 flex items-center pr-3 bg-gradient-to-r from-white via-white/95 dark:from-[#131c2e] dark:via-[#131c2e]/95 to-transparent">
                <button
                  type="button"
                  onClick={() => scrollNavBy(-1)}
                  aria-label="Derulează cuprinsul la stânga"
                  className="h-7 w-7 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100/95 dark:bg-[#1b273d]/95 hover:bg-slate-200 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shadow-xs cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
            <nav
              ref={navListRef}
              aria-label="Cuprins ghid Despre"
              onScroll={updateNavFade}
              onPointerDown={handleNavPointerDown}
              onPointerMove={handleNavPointerMove}
              onPointerUp={endNavDrag}
              onPointerCancel={endNavDrag}
              onLostPointerCapture={endNavDrag}
              onClickCapture={(e) => {
                if (dragStateRef.current.didDrag) {
                  e.preventDefault();
                  e.stopPropagation();
                  dragStateRef.current.didDrag = false;
                }
              }}
              className={`flex flex-nowrap lg:flex-wrap items-center gap-1.5 overflow-x-auto lg:overflow-visible no-scrollbar touch-scroll-x overscroll-x-contain select-none ${
                isDraggingNav ? 'cursor-grabbing' : 'cursor-grab lg:cursor-default'
              }`}
            >
              {GUIDE_SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    ref={(node) => {
                      btnRefs.current[sec.id] = node;
                    }}
                    type="button"
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => jumpTo(sec.id)}
                    className={`h-[30px] px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center transition-colors ${
                      isDraggingNav ? 'cursor-grabbing' : 'cursor-pointer'
                    } ${
                      isActive
                        ? 'bg-blue-600 border-blue-600 text-white dark:bg-sky-500/20 dark:border-sky-400/60 dark:text-sky-200 shadow-2xs'
                        : 'border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#182338] hover:border-sky-400/70 hover:text-sky-700 dark:hover:text-sky-300 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </nav>
            {navFade.right && (
              <div className="lg:hidden absolute inset-y-0 right-0 z-10 flex items-center pl-3 bg-gradient-to-l from-white via-white/95 dark:from-[#131c2e] dark:via-[#131c2e]/95 to-transparent">
                <button
                  type="button"
                  onClick={() => scrollNavBy(1)}
                  aria-label="Derulează cuprinsul la dreapta"
                  className="h-7 w-7 rounded-lg border border-slate-200 dark:border-[#26354f] bg-slate-100/95 dark:bg-[#1b273d]/95 hover:bg-slate-200 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shadow-xs cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Step 1: Card Header */}
        <div id="despre-card" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            1. Antetul cardului — Echilibrul și diversitatea cromatică
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Prima linie sintetizează echilibrul clasic al celor 5 numere principale: data extragerii, numărul cronologic, raportul par/impar (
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
            ) și numărul exact de bile din fiecare clasă prezentă (ex.{' '}
            <code className="font-mono-num text-[12.5px]">
              {CATEGORIES.filter((c) => m[c.toLowerCase() as 'pp' | 'pi' | 'ip' | 'ii'] > 0)
                .map((c) => `${m[c.toLowerCase() as 'pp' | 'pi' | 'ip' | 'ii']}${c}`)
                .join(' · ')}
            </code>
            ). În tab-ul <strong className="text-slate-900 dark:text-white">Extrageri</strong>, orice etichetă sau bilă de pe card poate fi apăsată direct pentru filtrare instantanee.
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
            Bila violet de sub fiecare număr principal (și bila teal pentru numerele Euro) măsoară diferența absolută dintre cele două cifre ale numărului respectiv — un indicator al „deschiderii” interne (de la <code className="font-mono-num text-[13px]">0</code> pentru duble precum <code className="font-mono-num text-[13px]">22</code> până la <code className="font-mono-num text-[13px]">9</code> pentru <code className="font-mono-num text-[13px]">09</code>).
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
              .join(' · ')}{' '}
            | Σ{l1Sum} · U{l1Unique}
          </div>
        </div>

        {/* Step 4: Row 3 - Adjacent Diff */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            4. Rândul 3 — Pasul între numere alăturate |nᵢ₊₁ − nᵢ| (Linia 2 în filtre)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Bilele albastre plasate între numerele principale consecutive (și bila aurie între cele două numere Euro) arată distanța numerică pe șirul sortat, evidențiind cu <strong className="font-semibold text-emerald-700 dark:text-emerald-300">verde</strong> perechile de bile lipite (<code className="font-mono-num text-[13px]">L2 = 1</code>). Direct sub matrice apare <strong className="font-semibold text-slate-900 dark:text-white">mini-rigla 1–50</strong> cu poziția reală a celor 5 bile, golurile de la capete (<code className="font-mono-num text-[13px]">← B1−1</code> și <code className="font-mono-num text-[13px]">50−B5 →</code>) și intervalul rapid <code className="font-mono-num text-[13px]">L2: min · max</code>.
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
            {Math.abs(activeDraw.euroNumbers[1] - activeDraw.euroNumbers[0])} | Σ{l2Sum} (b5−b1) · U{l2Unique}
          </div>
        </div>

        {/* Step 5: Row 4 - Marginal Digit Transition */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            5. Rândul 4 — Tranziția între cifrele marginale (Linia 3 în filtre)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Bilele portocalii leagă ultima cifră a unui număr de prima cifră reală a numărului următor,{' '}
            <strong className="font-semibold text-slate-800 dark:text-slate-100">
              fără <code className="font-mono-num text-[13px]">0</code> în față pentru numerele <code className="font-mono-num text-[13px]">1–9</code>
            </strong>{' '}
            (de ex. pentru <code className="font-mono-num text-[13px]">1 → 4</code>, diferența este <code className="font-mono-num text-[13px]">|1 − 4| = 3</code>). Scrierea cu <code className="font-mono-num text-[13px]">0</code> în față (<code className="font-mono-num text-[13px]">01–09</code>) rămâne valabilă doar pentru culorile <code className="font-mono-num text-[13px]">PP/PI/IP/II</code> și pentru <code className="font-mono-num text-[13px]">Linia 1</code>. La bilele Euro, puntea portocalie <code className="font-mono-num text-[13px]">L3</code> apare automat sub <code className="font-mono-num text-[13px]">L2 Euro</code> când al doilea număr este <code className="font-mono-num text-[13px]">10–12</code> și valoarea diferă (ex. <code className="font-mono-num text-[13px]">4 → 12</code>: <code className="font-mono-num text-[13px]">L2 = 8</code>, dar <code className="font-mono-num text-[13px]">L3 = |4 − 1| = 3</code>).
          </p>
          <div className="text-[13px] font-mono-num text-orange-700 dark:text-orange-300 leading-relaxed">
            Tranziții:{' '}
            {m.line3
              .map(
                (edge, idx) =>
                  `${activeDraw.mainNumbers[idx]}→${activeDraw.mainNumbers[idx + 1]}: |${m.mainInfo[idx].c2}−${getMarginalStartDigit(activeDraw.mainNumbers[idx + 1])}|=${edge}`
              )
              .join(' · ')} | Σ{l3Sum} · U{l3Unique}
          </div>
        </div>

        {/* Step 6: Row 5 - Line 4 Singular Digits 0-9 */}
        <div className="py-4 space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            6. Linia 4 — Spectrul cifrelor singulare 0–9 (strict pe cele 5 principale)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Sub fiecare variantă apare inventarul complet al cifrelor de la <code className="font-mono-num text-[13px]">0</code> la <code className="font-mono-num text-[13px]">9</code> extrase din cele 5 numere principale (fără <code className="font-mono-num text-[13px]">0</code> în față pentru numerele <code className="font-mono-num text-[13px]">1–9</code> și fără numerele Euro). Sub fiecare cifră vezi exact de câte ori apare, iar <code className="font-mono-num text-[13px]">0</code> indică cifrele absente din variantă.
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

        {/* Step 7: Global Header, Sim & Fix */}
        <div id="despre-bara" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-500 shrink-0" />
            <span>7. Bara de sus, Simulare în timp (Sim.) și modul Fix ON / OFF</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Sim. ON / OFF („Istoric”):</strong> comută rapid între simularea pe ultima extragere anterioară (<code className="font-mono-num text-[12.5px]">ON</code>) și <code className="font-mono-num text-[12.5px]">Prezent</code> (<code className="font-mono-num text-[12.5px]">OFF</code>), iar bara cronologică fixată permanent sub antet (<code className="font-mono-num text-[12.5px]">◀ / ▶</code> și lista de la <code className="font-mono-num text-[12.5px]">#1</code> până la prezent) îți permite să alegi orice dată. Când te oprești la o dată din trecut, toate secțiunile (<strong className="text-slate-900 dark:text-white">Extrageri</strong>, <strong className="text-slate-900 dark:text-white">Generator</strong>, <strong className="text-slate-900 dark:text-white">Matrice</strong>, <strong className="text-slate-900 dark:text-white">Backtest</strong>, <strong className="text-slate-900 dark:text-white">Optimizator local</strong> și <strong className="text-slate-900 dark:text-white">Despre</strong>) folosesc strict datele de până la acea extragere, ascunzând complet viitorul.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Fix ON / OFF (Aleator vs. Pozițional):</strong> în <code className="font-mono-num text-[12.5px]">Fix OFF</code> valorile sunt căutate în orice ordine (<code className="font-mono-num text-[12.5px]">All / ≥5 / ≥4 / ≥3 / ≥2 / ≥1</code>). În <code className="font-mono-num text-[12.5px]">Fix ON</code>, selecțiile se blochează exact pe coloane (<code className="font-mono-num text-[12.5px]">Poz 1–5</code> pe Nr./L1, <code className="font-mono-num text-[12.5px]">Poz 1–2</code> pe Euro/Euro L1, <code className="font-mono-num text-[12.5px]">Poz 1–4</code> pe L2/L3, <code className="font-mono-num text-[12.5px]">Euro L2</code>), iar <code className="font-mono-num text-[12.5px]">Linia 4</code> poate activa modul <code className="font-mono-num text-[12.5px]">Fix exact</code> (fără alte cifre). La comutarea <code className="font-mono-num text-[12.5px]">Fix ON ↔ OFF</code>, sloturile memorate se convertesc automat fără pierdere.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Controale rapide &amp; navigare:</strong> antetul include butonul <strong className="text-slate-900 dark:text-white">Acasă</strong>, acces rapid la <strong className="text-slate-900 dark:text-white">Optimizatorul local</strong> (pictograma robot), <code className="font-mono-num text-[12.5px]">Zoom ON / OFF</code> (revine automat la scara <code className="font-mono-num text-[12.5px]">1.0</code> pe <code className="font-mono-num text-[12.5px]">OFF</code>), butonul de instalare PWA, indicatorul offline și tema <strong className="text-slate-900 dark:text-white">Luminos / Întunecat</strong>. Pe desktop ai toate cele 6 tab-uri sus (<code className="font-mono-num text-[12.5px]">Extrageri, Generator, Matrice, Backtest, Despre, Arhivă</code>), iar pe mobil bara fixă de jos oferă 5 tab-uri (cu <strong className="text-slate-900 dark:text-white">Backtest</strong> accesibil direct din Generator).
            </li>
          </ul>
        </div>

        {/* Step 8: Extrageri */}
        <div id="despre-extrageri" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>8. Extrageri, Filtre Avansate &amp; Liste Salvate</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Explorare rapidă:</strong> istoricul este sortat descrescător. Pe mobil ai o bară fixă compactă sub antet (selector de an, filtre rapide, resetare), iar pe desktop coloana stângă (deschisă implicit, pliabilă manual) afișează rezumatul regulilor active, intervalul de date, selectorul de an, <code className="font-mono-num text-[12.5px]">Filtre</code>, <code className="font-mono-num text-[12.5px]">Liste &amp; Selecție</code> și butonul <code className="font-mono-num text-[12.5px]">Reset</code> protejat prin confirmare inline.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Liste &amp; Selecție (fereastră pe tot ecranul):</strong> grilă interactivă <code className="font-mono-num text-[12.5px]">1–50</code>, <code className="font-mono-num text-[12.5px]">Euro 1–12</code>, <code className="font-mono-num text-[12.5px]">L1–L4</code>, selecție directă de <code className="font-mono-num text-[12.5px]">Σ</code> (valoare exactă sau interval, ex. <code className="font-mono-num text-[12.5px]">15-25</code>) și <code className="font-mono-num text-[12.5px]">U</code> (valori unice) în fiecare secțiune <code className="font-mono-num text-[12.5px]">L1 / L2 / L3</code>, sloturi poziționale <code className="font-mono-num text-[12.5px]">Fix ON/OFF</code>, badge-uri rapide de antet și previzualizare live (<code className="font-mono-num text-[12.5px]">Se potrivesc: X din Y</code>). Poți salva, încărca, redenumi și șterge liste în memoria locală.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">47 de Filtre Avansate:</strong> operatori <code className="font-mono-num text-[12.5px]">=</code>, <code className="font-mono-num text-[12.5px]">&lt;=</code>, <code className="font-mono-num text-[12.5px]">&gt;=</code> pentru <code className="font-mono-num text-[12.5px]">Culori</code>, <code className="font-mono-num text-[12.5px]">P/I</code>, jumătăți, <code className="font-mono-num text-[12.5px]">Euro Pare</code>, clase <code className="font-mono-num text-[12.5px]">PP/PI/IP/II</code>, limite pe fiecare bilă sortată (<code className="font-mono-num text-[12.5px]">Bila 1–5</code>, <code className="font-mono-num text-[12.5px]">Euro 1–2</code>), panoul <code className="font-mono-num text-[12.5px]">L1–L3</code> organizat pe linii (<code className="font-mono-num text-[12.5px]">L1 violet · L2 albastru · L3 portocaliu</code>) cu <code className="font-mono-num text-[12.5px]">L1/L2/L3 Euro</code>, prag <code className="font-mono-num text-[12.5px]">≥1..Toate</code>, <code className="font-mono-num text-[12.5px]">Σ</code> (Sumă), <code className="font-mono-num text-[12.5px]">U</code> (Valori unice), sub-secțiunea <strong className="text-slate-900 dark:text-white">Pași &amp; Riglă (1–50)</strong> (<code className="font-mono-num text-[12.5px]">Pas min L2, Gol max L2, Bile lipite, Gol stânga, Gol dreapta, Echilibru |st−dr|</code> — clickabile direct și pe mini-rigla cardului), plus <code className="font-mono-num text-[12.5px]">Linia 4</code> (cifre distincte, conține cifra, repetări individuale <code className="font-mono-num text-[12.5px]">0–9</code>) și <strong className="text-slate-900 dark:text-white">Liste filtre salvate</strong>.
            </li>
          </ul>
        </div>

        {/* Step 9: Matrice & Pattern Distributions */}
        <div id="despre-matrice" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Grid3X3 className="w-4 h-4 text-sky-500 shrink-0" />
            <span>9. Matrice &amp; Distribuția Tiparelor în Istoric</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Bară fixă rotunjită (<code className="font-mono-num text-[12.5px]">Extrageri</code> &amp; <code className="font-mono-num text-[12.5px]">Secțiuni</code>):</strong> afișată ca un card aliniat cu grila de sus și de jos (fără linie de separație), îți permite să schimbi imediat fereastra de analiză (<code className="font-mono-num text-[12.5px]">Toate / 100 / 50 / 25 / 10</code>) și să sari direct la oricare dintre cele 6 secțiuni (<code className="font-mono-num text-[12.5px]">1–50, L4, Euro, Tipare, Paritate, L1</code>). La derulare pe desktop, când <strong className="text-slate-900 dark:text-white">Paritate</strong> și <strong className="text-slate-900 dark:text-white">Linia 1 (L1)</strong> stau alături, evidențiază mai întâi <code className="font-mono-num text-[12.5px]">Paritate</code> și trece pe <code className="font-mono-num text-[12.5px]">Linia 1 (L1)</code> mai jos, respectând selecția la clic. Când ai un filtru activ în Extrageri, poți comuta între <strong className="text-slate-900 dark:text-white">Tot istoricul</strong> și <strong className="text-slate-900 dark:text-white">Filtrat Extrageri</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Grile &amp; acțiuni directe:</strong> frecvență (<code className="font-mono-num text-[12.5px]">×</code>), absență reală (<code className="font-mono-num text-[12.5px]">-N</code> extrageri de la ultima apariție) și evidențiere <strong className="text-slate-900 dark:text-white">Top 10 Fierbinți</strong> / <strong className="text-slate-900 dark:text-white">Top 10 Absente</strong> pentru <code className="font-mono-num text-[12.5px]">1–50</code>, <code className="font-mono-num text-[12.5px]">Euro 1–12</code> și <code className="font-mono-num text-[12.5px]">Cifre 0–9</code>. În modul <strong className="text-slate-900 dark:text-white">Filtrează</strong> deschizi direct istoricul filtrat; în <strong className="text-slate-900 dark:text-white">Pt. Generator</strong> aduni selecții multiple (inclusiv cifre obligatorii sau excluse din L4) și le trimiți în Generator. În simulare în trecut, panoul <strong className="text-slate-900 dark:text-white">Extragerea următoare reală</strong> pornește strâns implicit, iar la <strong className="text-slate-900 dark:text-white">Arată &amp; Compară</strong> afișează cardul și cele 3 casete alăturate pe desktop cu potrivirile din Top 10 / Top 3 Cifre.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Distribuția Tiparelor în Istoric (ordine 1:1 cu cardul):</strong> acoperă toți indicatorii unui card, în exact aceeași ordine de sus în jos — <code className="font-mono-num text-[12.5px]">Paritate (P · I)</code> și <code className="font-mono-num text-[12.5px]">Jumătăți (1–25 · 26–50)</code>, <code className="font-mono-num text-[12.5px]">Culori distincte (X/4)</code>, tabelul <strong className="text-slate-900 dark:text-white">Clase PP / PI / IP / II pe extragere (0×–5×)</strong> (arată în câte extrageri au apărut exact <code className="font-mono-num text-[12.5px]">0, 1, 2, 3, 4</code> sau <code className="font-mono-num text-[12.5px]">5</code> bile dintr-o clasă de culoare; procentele pe fiecare rând însumează <code className="font-mono-num text-[12.5px]">100%</code>) împreună cu combinațiile exacte, sumarul bilelor <code className="font-mono-num text-[12.5px]">5+2</code>, <code className="font-mono-num text-[12.5px]">Linia 1</code> (principale, Euro &amp; <code className="font-mono-num text-[12.5px]">Σ/U</code>), <code className="font-mono-num text-[12.5px]">Linia 2</code> (principale, Euro &amp; <code className="font-mono-num text-[12.5px]">Σ/U</code>), <code className="font-mono-num text-[12.5px]">Linia 3</code> (cu <code className="font-mono-num text-[12.5px]">Σ/U</code>) și <code className="font-mono-num text-[12.5px]">Linia 4</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Margini &amp; Anvergură (1–50) + Euro L1/L3:</strong> direct sub <code className="font-mono-num text-[12.5px]">Clase Paritate Cifre</code>, două rigle grafice aliniate compară pozițiile medii <code className="font-mono-num text-[12.5px]">B1–B5</code> cu ultima extragere vizibilă (gol stânga/dreapta, lățimea ocupată <code className="font-mono-num text-[12.5px]">B5 − B1</code>, pașii reali <code className="font-mono-num text-[12.5px]">L2</code>, rata de <strong className="text-slate-900 dark:text-white">bile lipite</strong>, cel mai mic pas și cel mai mare gol), urmate de analiza <strong className="text-slate-900 dark:text-white">Euro · Distanța L1 &amp; Punte L3</strong> pentru bilele <code className="font-mono-num text-[12.5px]">1–12</code>.
            </li>
          </ul>
        </div>

        {/* Step 10: Generator, Pagination, Live Check & Auto-Stop */}
        <div id="despre-generator" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
            <span>10. Generator exact, Paginare, Verificare Live &amp; Auto-Stop</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Bară fixă &amp; paginare (<code className="font-mono-num text-[12.5px]">Pag.</code>):</strong> pe mobil ai sus într-un singur panou fix butonul principal (<code className="font-mono-num text-[12.5px]">Generează</code> / <code className="font-mono-num text-[12.5px]">Generează toate</code> / <code className="font-mono-num text-[12.5px]">Caută țintă</code>), <code className="font-mono-num text-[12.5px]">FILTRE</code>, copierea rapidă, banda <code className="font-mono-num text-[12.5px]">Var: 1 · 3 · 5 · 10 · 15 · 20 · Toate</code> și, când sunt peste 20 de variante, bara compactă <code className="font-mono-num text-[12.5px]">Pag.</code> pe un singur rând. Pe desktop, panoul stâng rămâne fixat stabil la derulare, butoanele <code className="font-mono-num text-[12.5px]">Generează toate / Copiază</code> stau într-un panou propriu separat chiar deasupra barei sticky <code className="font-mono-num text-[12.5px]">Pag.</code>, iar paginarea apare exclusiv în zona de sus (fără duplicat jos).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Panoul / sertarul <code className="font-mono-num text-[12.5px]">FILTRE</code>:</strong> afișează mai întâi <strong className="text-slate-900 dark:text-white">Tiparul istoric</strong> în antet (verde când există potriviri, roșu la <code className="font-mono-num text-[12.5px]">0</code> sau reguli imposibile) și <strong className="text-slate-900 dark:text-white">Regulile active</strong> (cu ștergere dintr-o atingere și comutator inline <code className="font-mono-num text-[12.5px]">Fix ON/OFF</code> / <code className="font-mono-num text-[12.5px]">L4 Exact</code>), urmate de cardurile <strong className="text-slate-900 dark:text-white">Reguli &amp; Filtre</strong> și <strong className="text-slate-900 dark:text-white">Liste &amp; Selecție</strong>, selectorul de cantitate (cu limită <code className="font-mono-num text-[12.5px]">Max 1.000 / Max 2.000</code> pentru modul <em>Toate</em>), <strong className="text-slate-900 dark:text-white">Preseturi rapide</strong> cu descrieri, comutatoarele <strong className="text-slate-900 dark:text-white">Fără ultima extragere</strong> și <strong className="text-slate-900 dark:text-white">Diversitate maximă</strong>, și <strong className="text-slate-900 dark:text-white">Sincronizare Extrageri</strong> (<code className="font-mono-num text-[12.5px]">Preia din Extrageri</code> / <code className="font-mono-num text-[12.5px]">Trimite în Extrageri</code>). Butonul <code className="font-mono-num text-[12.5px]">Reset</code> curăță complet și <code className="font-mono-num text-[12.5px]">L4 Exact</code>, sloturile <code className="font-mono-num text-[12.5px]">Fix</code> memorate, variantele blocate și starea căutării.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Solver combinatoric strict (CSP):</strong> folosește backtracking cu propagare de constrângeri (<em>Arc Consistency</em>) fără a relaxa regulile pe ascuns — dacă o combinație este matematic imposibilă, o raportează clar. Exclude automat combinațiile identice din istoricul vizibil, evidențiază inclusiv filtrele active <code className="font-mono-num text-[12.5px]">Σ/U</code> pe cardurile variantelor generate, afișează <code className="font-mono-num text-[12.5px]">Max istoric: X/5</code>, permite <strong className="text-slate-900 dark:text-white">Păstrează / Regenerează / Copiază</strong> per variantă, calculează acoperirea lotului (<code className="font-mono-num text-[12.5px]">X/50</code> · <code className="font-mono-num text-[12.5px]">Y/12</code>) și exportă <code className="font-mono-num text-[12.5px]">.txt</code> în format <code className="font-mono-num text-[12.5px]">Detaliat</code> sau <code className="font-mono-num text-[12.5px]">Doar nr.</code>
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Panou unificat <code className="font-mono-num text-[12.5px]">Live | Țintă | Ambele</code> &amp; sincronizare cu Istoricul:</strong> când <strong className="text-slate-900 dark:text-white">Simulare OFF</strong> și Live este gol, o bară compactă apare direct între <code className="font-mono-num text-[12.5px]">Acoperire lot</code> și <code className="font-mono-num text-[12.5px]">Pag.</code> (lista cu istoricul extragerilor, <code className="font-mono-num text-[12.5px]">Ultima (ZZ.LL)</code> și <code className="font-mono-num text-[12.5px]">Alege numere</code>). Odată selectate <code className="font-mono-num text-[12.5px]">5+2</code> numere, cardul interactiv <strong className="text-slate-900 dark:text-white">Live</strong> (bordură și sortare <strong className="text-emerald-600 dark:text-emerald-400">verde</strong>) stă direct în pagină cu butoanele <code className="font-mono-num text-[12.5px]">Ascunde / Arată</code>, <code className="font-mono-num text-[12.5px]">Editează</code> și <code className="font-mono-num text-[12.5px]">Reset</code> roșu. Fereastra <strong className="text-slate-900 dark:text-white">Verificare extragere în direct</strong> rămâne dedicată strict alegerii numerelor (introducere rapidă <code className="font-mono-num text-[12.5px]">5 + 2</code>, dropdown cu toate extragerile și matricile <code className="font-mono-num text-[12.5px]">1–50</code> / <code className="font-mono-num text-[12.5px]">1–12</code>). Când navighezi în <strong className="text-slate-900 dark:text-white">Istoric</strong> sau comuți <strong className="text-slate-900 dark:text-white">Simulare ON / OFF</strong>, numerele <strong>Live</strong> se actualizează automat la ultima extragere vizibilă dacă aveai deja încărcată o extragere reală completă.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Simulare în trecut (<code className="font-mono-num text-[12.5px]">Țintă</code>, <code className="font-mono-num text-[12.5px]">Ambele</code> &amp; <code className="font-mono-num text-[12.5px]">Auto-Stop</code>):</strong> panoul <strong className="text-slate-900 dark:text-white">Țintă reală</strong> are bordură și butoane de sortare <strong className="text-amber-600 dark:text-amber-400">galben/chihlimbar</strong> (<code className="font-mono-num text-[12.5px]">Ordine / Cele mai bune / Doar premii</code>), buton compact <code className="font-mono-num text-[12.5px]">Ascunde / Arată</code>, acces rapid <code className="font-mono-num text-[12.5px]">Verificare live</code> și <code className="font-mono-num text-[12.5px]">Trimite în Live</code> (cât timp Live este gol), plus <strong className="text-slate-900 dark:text-white">Oprește automat la țintă</strong> (<code className="font-mono-num text-[12.5px]">5+2, 5+1, 5+0, 4+2, 4+1, 4+0</code>). Când atât Live cât și Simulare sunt active, modul <strong className="text-slate-900 dark:text-white">Ambele</strong> aliniază paralel pe desktop cele două carduri, rezumatul identic (<code className="font-mono-num text-[12.5px]">Cel mai bun</code>, <code className="font-mono-num text-[12.5px]">Premii</code>, <code className="font-mono-num text-[12.5px]">Categorii</code>) și barele independente de sortare/evidențiere, cu buton de restrângere rapidă sus. Toate butoanele <code className="font-mono-num text-[12.5px]">Reset</code> din aplicație folosesc stil roșu uniform.
            </li>
          </ul>
        </div>

        {/* Step 11: Backtest */}
        <div id="despre-backtest" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>11. Backtest pe Istoric (Simulare Premii Cat. 1–12)</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Disponibil ca tab dedicat pe desktop (și accesibil direct din Generator pe mobil), Backtest-ul răspunde la întrebarea: <em>„Ce rezultate ar fi obținut regulile mele curente dacă le-aș fi jucat constant în trecut?”</em>
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Walk-forward fără acces la viitor:</strong> pornește de la cea mai veche extragere din fereastra aleasă (<code className="font-mono-num text-[12.5px]">50</code>, <code className="font-mono-num text-[12.5px]">100</code>, <code className="font-mono-num text-[12.5px]">250</code> sau <code className="font-mono-num text-[12.5px]">Tot istoricul</code> vizibil până la data din <em>Istoric până la</em>) și avansează spre prezent. La fiecare extragere <code className="font-mono-num text-[12.5px]">t</code>, cunoaște strict doar extragerile anterioare (<code className="font-mono-num text-[12.5px]">t−1</code> și mai vechi).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Generare strictă &amp; indicatori:</strong> simulează <code className="font-mono-num text-[12.5px]">1, 3, 5, 10</code> sau <code className="font-mono-num text-[12.5px]">20</code> variante / extragere și evaluează toate cele <code className="font-mono-num text-[12.5px]">12</code> categorii oficiale (<code className="font-mono-num text-[12.5px]">Cat. 1–12</code>). Afișează <strong className="text-slate-900 dark:text-white">Bilete premiate</strong> și rata de premiu (vs. media aleatorie de ~<code className="font-mono-num text-[12.5px]">2.8%</code>), <strong className="text-slate-900 dark:text-white">Extrageri prinse</strong>, <strong className="text-slate-900 dark:text-white">Tipar potrivit</strong> și <strong className="text-slate-900 dark:text-white">Cele mai bune potriviri simulate</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Validare vs. joc real:</strong> testarea pe reguli structurale (<code className="font-mono-num text-[12.5px]">P/I, Culori, L1–L4</code>) evaluează strategia mai realist decât blocarea unor numere fixe. Rezultatul se resetează automat la orice modificare de reguli sau dată limită. Pentru extragerea viitoare, revino pe <strong className="text-slate-900 dark:text-white">Prezent</strong> și apasă <strong className="text-slate-900 dark:text-white">Generează</strong> în Generator (nu copia variantele vechi din Backtest).
            </li>
          </ul>
        </div>

        {/* Step 12: Local Advisor */}
        <div id="despre-advisor" className="py-4 space-y-2 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Bot className="w-4 h-4 text-sky-500 shrink-0" />
            <span>12. Optimizator Local (100% în browser)</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Se deschide din antet (pictograma robot) sau din panoul <strong className="text-slate-900 dark:text-white">FILTRE</strong> al Generatorului. Rulează complet local și offline, fără servere externe, analizând strict istoricul vizibil până la data activă:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Strategii &amp; Diagnostic:</strong> afișează sfaturi adaptate tab-ului deschis (anomalii din Matrice, filtru activ în Extrageri, repere Backtest, integritate Arhivă), diagnostichează regulile și lotul generat (acoperire <code className="font-mono-num text-[12.5px]">X/50 · Y/12</code>, scor <strong className="text-emerald-600 dark:text-emerald-400">Live</strong> și <strong className="text-amber-600 dark:text-amber-400">Țintă</strong>), propune strângeri automate spre <code className="font-mono-num text-[12.5px]">≤ 1.000 / 2.000</code> variante pentru modul <em>Toate</em>, recomandă intervale optime <code className="font-mono-num text-[12.5px]">Σ &amp; U</code> pe <code className="font-mono-num text-[12.5px]">L1–L3</code> și compară <strong>Top 3 strategii</strong> față-n față pe <code className="font-mono-num text-[12.5px]">50 / 100</code> extrageri (raportat la reperele aleatoare <code className="font-mono-num text-[12.5px]">~2.85%</code> premiu/bilet).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Coduri Fix &amp; Amprenta L1 (5+2):</strong> include constructorul interactiv pentru <strong>Amprenta L1</strong> (toate 5 pozițiile <code className="font-mono-num text-[12.5px]">L1</code> + <code className="font-mono-num text-[12.5px]">E1/E2</code> fixe), cu calcul exact al combinațiilor principale, perechilor Euro, procentului de reducere față de <code className="font-mono-num text-[12.5px]">139.838.160</code>, frecvenței istorice și aplicare directă în modul <em>Toate</em> (sau <em>Doar L1</em>), alături de amprentele repetate din istoric și codurile scurte pe 4 niveluri de risc (<code className="font-mono-num text-[12.5px]">Lejer, Hibrid, Mediu, Sniper</code>) cu relaxare automată din <code className="font-mono-num text-[12.5px]">0%</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Întreabă Asistentul:</strong> comenzi rapide în limba română (<code className="font-mono-num text-[12.5px]">Amprentă L1 (5+2)</code>, <code className="font-mono-num text-[12.5px]">Σ/U L1–L3</code>, <code className="font-mono-num text-[12.5px]">Sub 2.000 var.</code>, <code className="font-mono-num text-[12.5px]">Compară Top 3</code>, <code className="font-mono-num text-[12.5px]">Analiză lot</code>, regula L3, simulare Cutoff) cu butoane directe de aplicare a configurației recomandate.
            </li>
          </ul>
        </div>

        {/* Step 13: JSON, PWA & Disclaimer */}
        <div id="despre-json" className="pt-4 space-y-3 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Database className="w-4 h-4 text-amber-500 shrink-0" />
            <span>13. Arhivă, PWA Offline &amp; Notă statistică</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Tab-ul Arhivă:</strong> adăugare manuală a unei extrageri noi cu previzualizare card și inserare cronologică automată, statistici de integritate și detecție duplicate, import <code className="font-mono-num text-[12.5px]">.json</code> validat, export <code className="font-mono-num text-[12.5px]">JSON</code> / <code className="font-mono-num text-[12.5px]">CSV (Excel)</code>, copiere, previzualizare compactă JSON (ultimele 3 extrageri — deschisă implicit pe desktop) și reîncărcare din fișierul inclus.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">PWA, offline &amp; confort vizual:</strong> aplicația poate fi instalată pe telefon sau desktop și funcționează fără conexiune (extragerile, filtrele, Generatorul, listele și tema sunt păstrate local). Pe toate dispozitivele, listele derulante păstrează meniul nativ cu săgeată uniformă și spațiere echilibrată, iar barele de scroll interne respectă automat tema deschisă/întunecată.
            </li>
          </ul>
          <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-amber-900 dark:text-amber-200 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Notă statistică:</strong> analizele din această aplicație au scop strict statistic și explorator. Extragerile Eurojackpot sunt evenimente aleatorii independente, iar tiparele istorice nu garantează rezultate viitoare.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
