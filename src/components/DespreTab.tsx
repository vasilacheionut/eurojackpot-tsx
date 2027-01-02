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
  MousePointerClick,
  Ruler,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
import {
  DEMO_DRAW,
  getDrawMetrics,
  getLine3Transition,
  getMarginalStartDigit,
  PARITY_META,
} from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface DespreTabProps {
  allDraws: Draw[];
}

const CATEGORIES: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

const GUIDE_SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'despre-card', label: 'Anatomie card' },
  { id: 'despre-interactiv', label: 'Cum apeși' },
  { id: 'despre-bara', label: 'Bara & Fix/Sim' },
  { id: 'despre-extrageri', label: 'Extrageri' },
  { id: 'despre-compara', label: 'Compară' },
  { id: 'despre-reconstructie', label: 'Reconstrucție' },
  { id: 'despre-matrice', label: 'Matrice & Tipare' },
  { id: 'despre-generator', label: 'Generator & Live' },
  { id: 'despre-backtest', label: 'Backtest' },
  { id: 'despre-advisor', label: 'Optimizator local' },
  { id: 'despre-json', label: 'Arhivă & PWA' },
];

function formatTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parityWord(digit: number): 'Par' | 'Impar' {
  return digit % 2 === 0 ? 'Par' : 'Impar';
}

function getMainDigitsNoLeadingZero(nums: number[]): string[] {
  return nums.flatMap((n) => String(n).split(''));
}

export const DespreTab: React.FC<DespreTabProps> = ({ allDraws }) => {
  const latestDraw = allDraws[0] ?? DEMO_DRAW;
  const oldestDraw = allDraws[allDraws.length - 1] ?? latestDraw;
  const classicDraw = useMemo(
    () => allDraws.find((d) => d.date === '12.12.2025') ?? DEMO_DRAW,
    [allDraws]
  );

  // Pick a real draw that showcases both consecutive balls (L2 = 1) and Euro L3 bridge (L3 ≠ L2)
  const specialDraw = useMemo(() => {
    const both = allDraws.find((d) => {
      const m = getDrawMetrics(d);
      const hasConsec = m.line2.some((g) => g === 1);
      const eL2 = Math.abs(d.euroNumbers[1] - d.euroNumbers[0]);
      const eL3 = getLine3Transition(d.euroNumbers[0], d.euroNumbers[1]);
      return hasConsec && eL3 !== eL2;
    });
    if (both) return both;
    const onlyConsec = allDraws.find((d) => getDrawMetrics(d).line2.some((g) => g === 1));
    return onlyConsec ?? classicDraw;
  }, [allDraws, classicDraw]);

  const [exampleMode, setExampleMode] = useState<'latest' | 'classic' | 'special'>('latest');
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

  const activeDraw =
    exampleMode === 'latest'
      ? latestDraw
      : exampleMode === 'classic'
        ? classicDraw
        : specialDraw;

  // Match DrawCard's chronological #drawNumber as shown in Extrageri
  const activeDrawNumber = useMemo(() => {
    const idx = allDraws.findIndex(
      (d) =>
        d.date === activeDraw.date &&
        d.mainNumbers.join(',') === activeDraw.mainNumbers.join(',')
    );
    return idx >= 0 ? allDraws.length - idx : undefined;
  }, [allDraws, activeDraw]);

  const m = getDrawMetrics(activeDraw);
  const l1Sum = m.line1.reduce((acc, v) => acc + v, 0);
  const l2Sum = m.line2.reduce((acc, v) => acc + v, 0);
  const l3Sum = m.line3.reduce((acc, v) => acc + v, 0);
  const l1UniqueVals = Array.from(new Set(m.line1)).sort((a, b) => a - b);
  const l2UniqueVals = Array.from(new Set(m.line2)).sort((a, b) => a - b);
  const l3UniqueVals = Array.from(new Set(m.line3)).sort((a, b) => a - b);
  const l1Unique = l1UniqueVals.length;
  const l2Unique = l2UniqueVals.length;
  const l3Unique = l3UniqueVals.length;

  const sortedMain = [...activeDraw.mainNumbers].sort((a, b) => a - b);
  const leftGap = sortedMain[0] - 1;
  const rightGap = 50 - sortedMain[4];
  const marginBalance = Math.abs(leftGap - rightGap);
  const l2Min = Math.min(...m.line2);
  const l2Max = Math.max(...m.line2);
  const consecPairs = m.line2.filter((g) => g === 1).length;

  const e1 = activeDraw.euroNumbers[0];
  const e2 = activeDraw.euroNumbers[1];
  const euroL2 = Math.abs(e2 - e1);
  const euroL3 = getLine3Transition(e1, e2);
  const hasEuroBridge = euroL3 !== euroL2;

  const presentCategories = CATEGORIES.filter(
    (c) => m[c.toLowerCase() as 'pp' | 'pi' | 'ip' | 'ii'] > 0
  );

  const rawDigitsCount = getMainDigitsNoLeadingZero(activeDraw.mainNumbers).length;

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
    const targetLeft =
      nav.scrollLeft + (btnRect.left - navRect.left) - nav.clientWidth / 2 + btnRect.width / 2;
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
    const targetTop =
      el.getBoundingClientRect().top + window.scrollY - (headerBottom + navHeight + 4);
    window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 items-start">
      {/* Left column: live example card + quick legend */}
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-[136px] lg:max-h-[calc(100vh-158px)] lg:overflow-y-auto thin-scrollbar">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Exemplu interactiv
            </span>
            {activeDrawNumber !== undefined && (
              <span className="font-mono-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Extragerea #{activeDrawNumber}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#1b273d]">
            <button
              type="button"
              onClick={() => setExampleMode('latest')}
              className={`px-2 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap truncate text-center cursor-pointer ${
                exampleMode === 'latest'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={`Ultima extragere (${latestDraw.date})`}
            >
              Ultima
            </button>
            <button
              type="button"
              onClick={() => setExampleMode('classic')}
              className={`px-2 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap truncate text-center cursor-pointer ${
                exampleMode === 'classic'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={`Exemplu clasic (${classicDraw.date})`}
            >
              Clasic
            </button>
            <button
              type="button"
              onClick={() => setExampleMode('special')}
              className={`px-2 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap truncate text-center cursor-pointer ${
                exampleMode === 'special'
                  ? 'bg-white dark:bg-[#131c2e] text-emerald-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={`Exemplu cu bile lipite (L2=1) și punte L3 Euro (${specialDraw.date})`}
            >
              Lipite + L3€
            </button>
          </div>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">
            Schimbă exemplul de sus ca să vezi imediat cum se modifică toate cifrele și culorile din ghidul de alături. Alege <strong className="text-emerald-700 dark:text-emerald-300">Lipite + L3€</strong> ca să vezi bilele verzi (<code className="font-mono-num">L2 = 1</code>) și puntea portocalie Euro.
          </p>
        </div>

        <DrawCard draw={activeDraw} drawNumber={activeDrawNumber} />

        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Pe scurt — Ideea aplicației
            </h3>
            {allDraws.length > 0 && (
              <span className="font-mono-num tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-500/25 whitespace-nowrap">
                {allDraws.length.toLocaleString('ro-RO')} extrageri
              </span>
            )}
          </div>
          <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            În loc să privești numerele doar ca valori separate, fiecare extragere este desenată ca o{' '}
            <strong className="text-slate-900 dark:text-white">hartă vizuală pe culori, distanțe și cifre</strong>. Astfel vezi într-o secundă echilibrul ei, o compari cu istoricul, simulezi în trecut fără acces la viitor și generezi variante exacte.
          </p>
          {allDraws.length > 0 && (
            <p className="text-[12px] font-mono-num text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-100 dark:border-[#22304a]">
              Interval activ: {oldestDraw.date} → {latestDraw.date}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Layers className="w-3.5 h-3.5 text-sky-500" />
            <span>Harta rapidă a cardului (de sus în jos)</span>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-[12.5px] items-start">
            <dt className="font-mono-num font-bold text-slate-800 dark:text-slate-100">Antet</dt>
            <dd className="text-slate-600 dark:text-slate-300">Data, #nr, Pare/Impare, Jumătăți &amp; Culori X/4</dd>
            <dt className="font-mono-num font-bold text-slate-800 dark:text-slate-100">Rând 1</dt>
            <dd className="text-slate-600 dark:text-slate-300">Bilele 5+2 colorate după ambele cifre (PP, PI, IP, II)</dd>
            <dt className="font-mono-num font-bold text-violet-600 dark:text-violet-300">Rând 2</dt>
            <dd className="text-slate-600 dark:text-slate-300"><strong>L1</strong> violet/teal — diferența dintre cifrele aceluiași număr</dd>
            <dt className="font-mono-num font-bold text-blue-600 dark:text-blue-300">Rând 3</dt>
            <dd className="text-slate-600 dark:text-slate-300"><strong>L2</strong> albastru/auriu — pasul între bile vecine (<span className="text-emerald-600 dark:text-emerald-400 font-semibold">verde</span> la 1)</dd>
            <dt className="font-mono-num font-bold text-orange-600 dark:text-orange-300">Rând 4</dt>
            <dd className="text-slate-600 dark:text-slate-300"><strong>L3</strong> portocaliu — legătura între cifrele de margine (fără 0)</dd>
            <dt className="font-mono-num font-bold text-sky-600 dark:text-sky-300">Riglă</dt>
            <dd className="text-slate-600 dark:text-slate-300">Poziția reală pe 1–50, goluri ← / → &amp; L2 min–max</dd>
            <dt className="font-mono-num font-bold text-amber-600 dark:text-amber-300">Σ · U</dt>
            <dd className="text-slate-600 dark:text-slate-300">Suma (Σ) și câte valori diferite (U) are L1, L2, L3</dd>
            <dt className="font-mono-num font-bold text-emerald-600 dark:text-emerald-300">Linia 4</dt>
            <dd className="text-slate-600 dark:text-slate-300">De câte ori apare fiecare cifră 0–9 (doar bilele 1–50)</dd>
          </dl>
        </div>
      </aside>

      {/* Right column: synchronized step-by-step guide */}
      <section className="min-w-0 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-6 shadow-xs divide-y divide-slate-100 dark:divide-[#22304a]">
        <div className="pb-3 space-y-1.5">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Ghid complet — Cum funcționează cardul și întreaga aplicație
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400">
            Fiecare calcul de mai jos este actualizat automat pentru extragerea{' '}
            <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
              {activeDraw.date}
              {activeDrawNumber !== undefined ? ` (#${activeDrawNumber})` : ''}
            </span>{' '}
            afișată pe cardul din stânga.
          </p>
        </div>

        {/* Sticky compact section navigation */}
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

        {/* Start-here 30-second orientation */}
        <div
          id="despre-card"
          className="py-5 space-y-3 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <div className="space-y-1">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Cum citești un card în 30 de secunde
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Cardul este proiectat să se citească natural, de sus în jos, în 4 etape simple. Primele 5 bile mari sunt numerele principale (<code className="font-mono-num">1–50</code>), iar după semnul <code className="font-mono-num font-bold">+</code> sunt cele 2 bile Euro (<code className="font-mono-num">1–12</code>). Tot ce apare sub ele este calculat automat din aceste 7 numere.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px]">
            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/80 p-3 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">Pasul 1 · Echilibrul (Antetul)</div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Vezi dintr-o privire câte bile sunt pare/impare, câte sunt mici (<code className="font-mono-num">1–25</code>) vs. mari (<code className="font-mono-num">26–50</code>) și câte culori diferite apar (<code className="font-mono-num">Culori X/4</code>).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/80 p-3 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">Pasul 2 · Cele 4 straturi (etichete B, L1, L2, L3, VA)</div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Fiecare rând începe la stânga cu o etichetă scurtă aliniată vertical (fără două puncte): <strong className="font-mono-num">B</strong> (bilele 5+2), <strong className="font-mono-num text-violet-700 dark:text-violet-300">L1</strong> (violet — diferența internă a cifrelor), <strong className="font-mono-num text-blue-700 dark:text-sky-300">L2</strong> (albastru — pasul între bile vecine), <strong className="font-mono-num text-orange-700 dark:text-orange-300">L3</strong> (portocaliu — legătura cifrelor de margine), iar jos <strong className="font-mono-num text-emerald-700 dark:text-emerald-300">L4</strong> (cifre 0–9) și <strong className="font-mono-num text-teal-700 dark:text-teal-300">VA</strong> (valoare absolută 1–9).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/80 p-3 space-y-2 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-900 dark:text-white">
                  Pasul 3 · Panoul [L2] Riglă 1–50, casetele Σ / U, L4 (Cifre 0–9) și VA (1–9)
                </div>
                <button
                  type="button"
                  onClick={() => jumpTo('despre-rigla')}
                  className="text-[11.5px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Vezi cu scheme &amp; exemple ↓
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[12.5px]">
                <div className="rounded-lg bg-white dark:bg-[#131c2e] border border-blue-200/90 dark:border-blue-800/60 p-2.5 space-y-1">
                  <div className="font-bold text-sky-700 dark:text-sky-300">
                    1) [L2] Riglă 1–50 · B1–B5
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-snug">
                    Chenarul albastru aparține liniei <strong>L2</strong> și așază bilele principale pe <strong>1–50</strong> în 3 rânduri clare: antet (<strong>↔ {l2Sum} · ±{marginBalance}</strong>), rigla cu <strong>bile numerotate nesuprapuse</strong> legate prin linii fine de pozițiile lor exacte și marcatorul central de jumătate <strong>1–25 | 26–50</strong> (<strong>2px</strong>), plus subsolul (<strong>min [{l2Min}] · max [{l2Max}] · lipite [{consecPairs}]</strong>).
                  </p>
                </div>
                <div className="rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200/80 dark:border-[#26354f] p-2.5 space-y-1">
                  <div className="font-bold text-violet-700 dark:text-violet-300">
                    2) Casetele Σ și U (total &amp; varietate)
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-snug">
                    Pentru fiecare rând (<strong>L1, L2, L3</strong>), <strong>Σ</strong> este <em>suma numerelor adunate</em>, iar <strong>U</strong> spune <em>câte valori diferite</em> apar (dacă o valoare se repetă, o numărăm o singură dată). Pe cardul curent: <strong>L2 Σ{l2Sum} · U{l2Unique}</strong>.
                  </p>
                </div>
                <div className="rounded-lg bg-white dark:bg-[#131c2e] border border-emerald-200/90 dark:border-emerald-800/60 p-2.5 space-y-1">
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    3) [L4] Cifre 0–9 &amp; [VA] 1–9
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-snug">
                    <strong>L4</strong> numără cifrele din cele 5 bile principale (<strong>fără Euro / fără 0 în față</strong>): aici <strong>{m.distinctDigits}/10 prezente</strong>. Sub ea, rândul teal <strong>VA (Valoare absolută 1–9)</strong> arată reducerea teosofică pentru <strong>B1–B5 + E1–E2</strong>, plus <code className="font-mono-num">Prezente/9 · Lipsă · Răd. Σ</code>.
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-sky-300/70 dark:border-sky-500/35 bg-sky-50/70 dark:bg-sky-950/25 p-3 space-y-1 sm:col-span-2">
              <div className="font-bold text-sky-900 dark:text-sky-200">Pasul 4 · Orice element este buton &amp; evidențiere clară</div>
              <p className="text-sky-900/85 dark:text-sky-100/85 leading-snug">
                În tab-urile <strong>Extrageri</strong>, <strong>Compară</strong> (și pe cardul țintă din <strong>Generator</strong>), un click scurt pe orice bilă, etichetă, margine, cifră sau valoare <strong>VA</strong> activează filtrul / regula exactă instant! Apăsarea lungă (~0,5 s) pe orice etichetă (<code className="font-mono-num text-[11.5px]">P/I</code>, <code className="font-mono-num text-[11.5px]">1–25/26–50</code>, <code className="font-mono-num text-[11.5px]">Culori</code>, <code className="font-mono-num text-[11.5px]">PP/PI/IP/II</code>, <code className="font-mono-num text-[11.5px]">L1–L4</code>, <code className="font-mono-num text-[11.5px]">VA</code>, <code className="font-mono-num text-[11.5px]">Riglă 1–50</code>, <code className="font-mono-num text-[11.5px]">Σ/U</code>) deschide explicația locală cu calculul exact. Numerele marcate cu <strong>Selectează Acum</strong> primesc contur gros <strong>galben</strong> și insignă <strong>★ X/5</strong> pe card, iar valorile din ultima extragere (<strong>Acum</strong>) apar cu contur gros <strong>alb / închis</strong> (stil Compară).
              </p>
            </div>
          </div>
        </div>

        {/* 1. Card Header */}
        <div className="py-5 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            1. Antetul cardului — Cele 2 rânduri de rezumat din partea de sus
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Înainte să citești bilele, antetul îți dă radiografia rapidă a celor <strong>5 numere principale</strong> (fără numerele Euro).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/60 dark:bg-[#182338]/70 p-3.5 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rândul 1 din antet
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-xs">
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] font-bold text-slate-900 dark:text-white">
                  {activeDraw.date}
                </span>
                {activeDrawNumber !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-[#1a253a] text-slate-600 dark:text-slate-300 font-semibold">
                    #{activeDrawNumber}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200 font-semibold">
                  {m.p}P · {m.i}I
                </span>
                <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200 font-semibold">
                  1–25:{m.lowCount} · 26–50:{m.highCount}
                </span>
              </div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 leading-snug">
                <li><strong>Data &amp; #nr:</strong> data oficială și numărul cronologic al extragerii în arhivă.</li>
                <li><strong>{m.p}P · {m.i}I:</strong> câte numere principale sunt <strong>P</strong>are ({m.p}) și câte <strong>I</strong>mpare ({m.i}).</li>
                <li><strong>1–25:{m.lowCount} · 26–50:{m.highCount}:</strong> câte bile cad în prima jumătate (mici) și câte în a doua jumătate (mari).</li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/60 dark:bg-[#182338]/70 p-3.5 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rândul 2 din antet (Culori &amp; Clase)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-xs">
                <span
                  className={`px-2 py-0.5 rounded-md font-bold border border-slate-200/80 dark:border-[#26354f] bg-white dark:bg-[#131c2e] ${
                    m.culori === 1
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : m.culori === 2
                        ? 'text-amber-600 dark:text-amber-400'
                        : m.culori === 3
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  Culori {m.culori}/4
                </span>
                {presentCategories.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white dark:bg-[#131c2e] border border-slate-200/80 dark:border-[#26354f] text-slate-800 dark:text-slate-100 font-semibold"
                  >
                    <span className={`w-2 h-2 rounded-[2px] ${PARITY_META[c].dotBgClass}`} />
                    {m[c.toLowerCase() as 'pp' | 'pi' | 'ip' | 'ii']}
                    {c}
                  </span>
                ))}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Arată câte dintre cele 4 culori (<code className="font-mono-num">PP, PI, IP, II</code>) sunt prezente în bilele mari:
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] font-mono-num">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">1/4 = o singură culoare (rar)</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">2/4 = concentrat</span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold">3/4 = echilibrat</span>
                <span className="text-red-600 dark:text-red-400 font-semibold">4/4 = toate culorile</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Row 1 - Big balls 2D Parity */}
        <div className="py-5 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            2. Rândul 1 (Bilele mari 5+2) — De ce au 4 culori diferite?
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            La loto clasic ne uităm doar dacă un număr e par sau impar. Aici privim fiecare număr ca o <strong>pereche de 2 cifre</strong>: cifra zecilor (<code className="font-mono-num">c1</code>) și cifra unităților (<code className="font-mono-num">c2</code>). Pentru numerele de o singură cifră (<code className="font-mono-num">1–9</code>), punem temporar un <strong className="text-slate-900 dark:text-white">0 în față</strong> (care este cifră <strong>pară</strong>): ex. <code className="font-mono-num">2</code> devine <code className="font-mono-num font-bold">02</code> → <em>0 (par) + 2 (par)</em> → <strong>PP (bleumarin)</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px]">
            {CATEGORIES.map((cat) => {
              const meta = PARITY_META[cat];
              return (
                <div
                  key={cat}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/50 dark:bg-[#182338]/60 p-2.5"
                >
                  <span
                    className={`w-9 h-7 rounded-lg font-mono-num text-[12.5px] font-bold inline-flex items-center justify-center shrink-0 ${meta.bgClass}`}
                  >
                    {cat}
                  </span>
                  <div className="text-slate-600 dark:text-slate-300 leading-snug">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {meta.colorName} ({meta.label})
                    </span>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400">
                      {meta.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#0f172a]/50 p-3 space-y-2">
            <div className="text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pe cardul {activeDraw.date} — cum s-a ales culoarea fiecărei bile:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-7 gap-2">
              {activeDraw.mainNumbers.map((n, idx) => {
                const info = m.mainInfo[idx];
                const meta = PARITY_META[info.category];
                return (
                  <div
                    key={`ex-m-${idx}`}
                    className="rounded-lg border border-slate-200/80 dark:border-[#26354f] bg-white dark:bg-[#131c2e] p-2 text-center space-y-1"
                  >
                    <span className={`w-7 h-7 rounded-full font-mono-num text-xs font-bold inline-flex items-center justify-center ${meta.bgClass}`}>
                      {n}
                    </span>
                    <div className="font-mono-num text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      {formatTwoDigits(n)} → {info.category}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">
                      {info.c1} {parityWord(info.c1)[0]} · {info.c2} {parityWord(info.c2)[0]}
                    </div>
                  </div>
                );
              })}
              {activeDraw.euroNumbers.map((n, idx) => {
                const info = m.euroInfo[idx];
                const meta = PARITY_META[info.category];
                return (
                  <div
                    key={`ex-e-${idx}`}
                    className="rounded-lg border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/40 dark:bg-amber-950/15 p-2 text-center space-y-1"
                  >
                    <span className={`w-7 h-7 rounded-full font-mono-num text-xs font-bold inline-flex items-center justify-center ${meta.bgClass}`}>
                      {n}
                    </span>
                    <div className="font-mono-num text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      E{idx + 1}: {info.category}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">
                      {formatTwoDigits(n)} ({info.c1}·{info.c2})
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            Notație: bilele Euro primesc și ele culoarea 2D (PP/PI/IP/II) după aceeași regulă cu <code className="font-mono-num">0</code> în față pentru <code className="font-mono-num">1–9</code>, dar nu se adună la <code className="font-mono-num">P/I</code>, <code className="font-mono-num">1–25/26–50</code> sau <code className="font-mono-num">Culori X/4</code> din antet.
          </p>
        </div>

        {/* 3. Row 2 - Line 1 (Digit diff) */}
        <div className="py-5 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            3. Rândul 2 (Bilele violet &amp; teal) — Linia 1 (<code className="font-mono-num">L1</code>): distanța dintre cifrele aceluiași număr
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Fiecare bilă mică <strong>violet</strong> stă fix sub o bilă mare și răspunde la o întrebare simplă: <em>„Cât de depărtate sunt cele două cifre din interiorul acestui număr?”</em> (cu <code className="font-mono-num">0</code> în față pentru <code className="font-mono-num">1–9</code>). Valoarea poate fi între <code className="font-mono-num font-semibold">0</code> (pentru duble precum <code className="font-mono-num">11, 22, 33, 44</code>) și <code className="font-mono-num font-semibold">9</code> (doar pentru <code className="font-mono-num">09</code>). Sub bilele Euro apare același calcul în bile <strong>teal (verde-albăstrui)</strong>.
          </p>

          <div className="rounded-xl border border-violet-200/90 dark:border-violet-800/70 bg-violet-50/60 dark:bg-[#1e1f38]/80 p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-[12.5px]">
              {activeDraw.mainNumbers.map((n, idx) => {
                const info = m.mainInfo[idx];
                return (
                  <div
                    key={`l1-ex-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#131c2e] border border-violet-200/80 dark:border-violet-800/60 px-2 py-1"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-200">{formatTwoDigits(n)}</span>
                    <span className="text-slate-400">→</span>
                    <span className="text-slate-600 dark:text-slate-300">|{info.c1}−{info.c2}|=</span>
                    <span className="w-5 h-5 rounded-full bg-violet-100 text-violet-900 border border-violet-300 dark:bg-[#27293d] dark:text-violet-300 dark:border-violet-700 text-[11px] font-bold inline-flex items-center justify-center">
                      {info.digitDiff}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-violet-200/60 dark:border-violet-800/50 font-mono-num text-[12px] text-violet-900 dark:text-violet-200">
              <span className="font-semibold text-teal-700 dark:text-teal-300">Euro (teal):</span>
              {activeDraw.euroNumbers.map((n, idx) => {
                const info = m.euroInfo[idx];
                return (
                  <span key={`el1-ex-${idx}`} className="inline-flex items-center gap-1">
                    {formatTwoDigits(n)}→|{info.c1}−{info.c2}|=
                    <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-900 border border-teal-300 dark:bg-[#0c383a] dark:text-teal-300 dark:border-teal-700 text-[11px] font-bold inline-flex items-center justify-center">
                      {info.digitDiff}
                    </span>
                  </span>
                );
              })}
              <span className="ml-auto font-bold">
                Σ{l1Sum} · U{l1Unique}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Row 3 - Line 2 (Adjacent gaps) */}
        <div className="py-5 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            4. Rândul 3 (Bilele albastre, verzi &amp; aurie) — Linia 2 (<code className="font-mono-num">L2</code>): pasul între bile vecine
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Bilele mici <strong>albastre</strong> stau intenționat <strong>între</strong> două bile mari alăturate și arată simplu <em>„cu cât este mai mare următorul număr față de cel anterior?”</em>. Cu 5 numere principale ai <strong>4 pași</strong>. Sub bilele Euro apare bila <strong>aurie</strong> — distanța dintre cele 2 numere Euro.
          </p>
          <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-400/90 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/55 font-mono-num text-[12px] font-bold mr-1.5">
              1
            </span>
            <strong>Culoare specială verde = bile lipite (consecutive)!</strong> Ori de câte ori diferența este <code className="font-mono-num">1</code> (ex. <code className="font-mono-num">24 → 25</code>), bila L2 se colorează verde ca să vezi imediat numerele lipite pe card.
          </p>

          <div className="rounded-xl border border-blue-200/90 dark:border-blue-800/70 bg-blue-50/60 dark:bg-[#122244]/80 p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[12.5px]">
              {activeDraw.mainNumbers.map((n, idx) => (
                <React.Fragment key={`l2-chain-${idx}`}>
                  <span className="font-bold text-slate-900 dark:text-white px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f]">
                    {n}
                  </span>
                  {idx < 4 && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border text-[11px] font-bold ${
                        m.line2[idx] === 1
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/60'
                          : 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-[#172554] dark:text-blue-300 dark:border-blue-700'
                      }`}
                    >
                      +{m.line2[idx]}
                    </span>
                  )}
                </React.Fragment>
              ))}
              <span className="ml-auto font-bold text-blue-900 dark:text-blue-200">
                Σ{l2Sum} = {sortedMain[4]}−{sortedMain[0]}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-blue-200/60 dark:border-blue-800/50 font-mono-num text-[12px] text-amber-800 dark:text-amber-300">
              <span className="font-semibold">Euro (auriu):</span>
              <span>|{e2} − {e1}| =</span>
              <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-900 border border-amber-400/80 dark:bg-[#3b2608] dark:text-amber-300 dark:border-amber-700 text-[11px] font-bold inline-flex items-center justify-center">
                {euroL2}
              </span>
              <span className="ml-auto text-slate-500 dark:text-slate-400">
                {consecPairs > 0
                  ? `${consecPairs} ${consecPairs === 1 ? 'pereche lipită' : 'perechi lipite'} (L2 = 1)`
                  : '0 bile lipite pe acest card'}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Row 4 - Line 3 (Marginal digit transition + Euro L3 bridge) */}
        <div className="py-5 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            5. Rândul 4 (Bilele portocalii) — Linia 3 (<code className="font-mono-num">L3</code>): legătura dintre cifrele de margine
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Imaginează-ți bilele scrise una lângă alta: bila portocalie măsoară diferența dintre <strong>ultima cifră a unui număr</strong> și <strong>prima cifră reală a numărului următor</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
            <div className="rounded-xl border border-violet-200/80 dark:border-violet-800/60 bg-violet-50/50 dark:bg-[#1e1f38]/60 p-3">
              <div className="font-bold text-violet-900 dark:text-violet-200 mb-1">
                CU 0 în față (ex. 02, 09)
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Folosit <strong>doar</strong> pentru culorile <code className="font-mono-num">PP / PI / IP / II</code> și pentru <code className="font-mono-num">Linia 1</code>.
              </p>
            </div>
            <div className="rounded-xl border border-orange-300/80 dark:border-orange-700/60 bg-orange-50/60 dark:bg-[#2f1a0d]/60 p-3">
              <div className="font-bold text-orange-900 dark:text-orange-200 mb-1">
                FĂRĂ 0 în față (ex. 2, 9)
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Folosit pentru <code className="font-mono-num">Linia 3</code> și <code className="font-mono-num">Linia 4</code>. Ex.: între <code className="font-mono-num">2</code> și <code className="font-mono-num">17</code> se ia ultima cifră a lui <code className="font-mono-num">2</code> (<code className="font-mono-num">2</code>) și prima cifră a lui <code className="font-mono-num">17</code> (<code className="font-mono-num">1</code>) → <code className="font-mono-num font-bold">|2−1| = 1</code>.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-orange-200/90 dark:border-orange-800/70 bg-orange-50/55 dark:bg-[#2f1a0d]/70 p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-[12px]">
              {m.line3.map((edge, idx) => {
                const n1 = activeDraw.mainNumbers[idx];
                const n2 = activeDraw.mainNumbers[idx + 1];
                const leftD = m.mainInfo[idx].c2;
                const rightD = getMarginalStartDigit(n2);
                return (
                  <div
                    key={`l3-ex-${idx}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#131c2e] border border-orange-200/80 dark:border-orange-800/60 px-2 py-1"
                  >
                    <span className="text-slate-500 dark:text-slate-400">
                      {n1}→{n2}:
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">|{leftD}−{rightD}|=</span>
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-900 border border-orange-300 dark:bg-[#3a1f0d] dark:text-orange-300 dark:border-orange-700 text-[11px] font-bold inline-flex items-center justify-center">
                      {edge}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="pt-1.5 border-t border-orange-200/60 dark:border-orange-800/50 text-[12px] text-slate-700 dark:text-slate-300 leading-snug">
              <strong className="text-orange-800 dark:text-orange-300">Puntea Euro L3 (sub bila aurie):</strong> apare <em>doar atunci când</em> al doilea număr Euro este <code className="font-mono-num">10, 11</code> sau <code className="font-mono-num">12</code> și rezultatul <code className="font-mono-num">L3</code> diferă de <code className="font-mono-num">L2</code> (ex.: <code className="font-mono-num">4 → 12</code> are <code className="font-mono-num">L2 = 8</code>, dar <code className="font-mono-num">L3 = |4−1| = 3</code>).{' '}
              <span className="font-mono-num font-semibold text-orange-800 dark:text-orange-300">
                Pe cardul {activeDraw.date}: {e1}→{e2} are L2={euroL2} și L3=|{m.euroInfo[0].c2}−{getMarginalStartDigit(e2)}|={euroL3}{' '}
                {hasEuroBridge ? '(apare bila portocalie!)' : '(egale → ascunsă ca să nu dubleze).'}
              </span>
            </div>
          </div>
        </div>

        {/* 6. Mini-ruler 1-50 */}
        <div
          id="despre-rigla"
          className="py-5 space-y-3.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Ruler className="w-4 h-4 text-sky-500 shrink-0" />
            <span>6. Panoul [L2] Riglă 1–50 · B1–B5 — Explicat pas cu pas pe cardul {activeDraw.date}</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Chenarul albastru de sub rândul <strong className="font-mono-num">L3</strong> <strong>aparține liniei <code className="font-mono-num">L2</code></strong> — el nu este o listă separată de filtre, ci reprezentarea vizuală a celor <strong>5 bile principale (<code className="font-mono-num">B1–B5</code>)</strong> și a pașilor <code className="font-mono-num">L2</code> pe o riglă de la <strong>1</strong> la <strong>50</strong>. Așa vezi dintr-o privire dacă bilele sunt <em>înghesuite</em> într-un colț, <em>răspândite</em>, <em>centrate</em> sau <em>lipite</em> una de alta.
          </p>

          {/* 3-row structure of the card's [L2] Riglă 1-50 panel */}
          <div className="rounded-xl border border-blue-200/90 dark:border-blue-800/70 bg-blue-50/45 dark:bg-[#0f1c30]/75 p-3 space-y-2 text-[12.5px]">
            <div className="font-bold text-blue-900 dark:text-sky-200">
              Structura exactă a panoului de pe card (3 rânduri clare)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <div className="rounded-lg bg-white/90 dark:bg-[#131c2e] border border-blue-200/75 dark:border-[#26354f] p-2.5 space-y-0.5">
                <div className="font-mono-num font-bold text-blue-800 dark:text-sky-300 text-[11.5px]">
                  1. Antet · [L2] Riglă 1–50 · B1–B5
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-snug">
                  Identifică explicit panoul în stânga, iar în dreapta afișează butoanele clicabile <strong>↔ {l2Sum}</strong> (anvergură <code className="font-mono-num">B5−B1</code>) și <strong>±{marginBalance}</strong> (echilibru margini).
                </p>
              </div>
              <div className="rounded-lg bg-white/90 dark:bg-[#131c2e] border border-blue-200/75 dark:border-[#26354f] p-2.5 space-y-0.5">
                <div className="font-mono-num font-bold text-blue-800 dark:text-sky-300 text-[11.5px]">
                  2. Rigla · ← {leftGap} ·━━●━━· {rightGap} →
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-snug">
                  Centrat curat pe aceeași axă: golul din stânga, linia <code className="font-mono-num">1–50</code> cu marcator uniform de jumătate (<code className="font-mono-num">2px</code> la <code className="font-mono-num">1–25 | 26–50</code>), <strong>bile numerotate nesuprapuse</strong> deasupra barei legate prin linii fine SVG de pozițiile lor exacte și golul din dreapta (bilele și ambele margini sunt clicabile).
                </p>
              </div>
              <div className="rounded-lg bg-white/90 dark:bg-[#131c2e] border border-blue-200/75 dark:border-[#26354f] p-2.5 space-y-0.5">
                <div className="font-mono-num font-bold text-blue-800 dark:text-sky-300 text-[11.5px]">
                  3. Subsol · (1) · min · max · lipite · (50)
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-snug">
                  Afișează capetele <code className="font-mono-num">1</code> și <code className="font-mono-num">50</code> ca <strong>mini-bile neutre conturate</strong> (fără culoare, ca să nu se confunde cu bilele extrase sau cu butoanele de filtrare) și trei butoane clicabile identice: <strong>min [{l2Min}]</strong>, <strong>max [{l2Max}]</strong> și <strong>lipite [{consecPairs}]</strong> (vizibil și când e <code className="font-mono-num">0</code>).
                </p>
              </div>
            </div>
          </div>

          {/* Visual annotated ruler for activeDraw */}
          {(() => {
            const toPct = (v: number) => Math.max(0, Math.min(100, ((v - 1) / 49) * 100));
            const spanLeft = toPct(sortedMain[0]);
            const spanWidth = Math.max(0, toPct(sortedMain[4]) - spanLeft);
            const verdict =
              l2Sum <= 22
                ? 'Foarte înghesuite (ocupă mai puțin de jumătate din bilet)'
                : l2Sum >= 39
                  ? 'Foarte răspândite (acoperă aproape tot intervalul 1–50)'
                  : 'Deschidere echilibrată pe intervalul 1–50';
            const balanceVerdict =
              marginBalance <= 2
                ? 'aproape perfect centrate'
                : leftGap < rightGap
                  ? `deplasate spre stânga (spre 1)`
                  : `deplasate spre dreapta (spre 50)`;

            return (
              <div className="rounded-xl border border-sky-200/90 dark:border-sky-800/70 bg-sky-50/50 dark:bg-[#0f1c30]/80 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-num">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    ← Gol stânga: <strong className="text-slate-900 dark:text-white">{leftGap}</strong> ({sortedMain[0]}−1)
                  </span>
                  <span className="font-bold text-blue-700 dark:text-sky-300">
                    Segment albastru (Anvergură): {sortedMain[4]}−{sortedMain[0]} = {l2Sum}
                  </span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Gol dreapta: <strong className="text-slate-900 dark:text-white">{rightGap}</strong> (50−{sortedMain[4]}) →
                  </span>
                </div>

                {/* Scaled ruler bar with labels */}
                <div className="space-y-1">
                  <div className="relative h-6 flex items-center">
                    <span
                      aria-hidden="true"
                      title="Jumătate: 1–25 | 26–50"
                      style={{ left: 'calc(50% - 1px)' }}
                      className="pointer-events-none absolute -top-1 -bottom-1 w-[2px] rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] dark:shadow-[0_0_0_1px_rgba(15,28,48,0.95)] z-[2]"
                    />
                    <div className="relative w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700/80 overflow-hidden z-[1]">
                      <div
                        className="absolute top-0 bottom-0 bg-blue-500/85 dark:bg-sky-400/85 rounded-full"
                        style={{ left: `${spanLeft}%`, width: `${spanWidth}%` }}
                      />
                    </div>
                    {sortedMain.map((n, idx) => {
                      const origIdx = activeDraw.mainNumbers.indexOf(n);
                      const info = origIdx >= 0 ? m.mainInfo[origIdx] : m.mainInfo[idx];
                      const meta = PARITY_META[info.category];
                      return (
                        <span
                          key={`desc-ruler-${n}-${idx}`}
                          title={`Bila ${n} (${info.category})`}
                          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-[9.5px] font-mono-num font-bold inline-flex items-center justify-center ring-2 ring-white dark:ring-[#0f1c30] shadow-xs ${meta.bgClass}`}
                          style={{ left: `${toPct(n)}%`, zIndex: idx + 1 }}
                        >
                          {n}
                        </span>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-500 dark:text-slate-400">
                    <span>1 (început)</span>
                    <span>25 (mijloc)</span>
                    <span>50 (sfârșit)</span>
                  </div>
                </div>

                <div className="rounded-lg bg-white/90 dark:bg-[#131c2e] border border-sky-200/70 dark:border-[#26354f] px-3 py-2 text-[12px] text-slate-700 dark:text-slate-200 leading-snug">
                  <strong>Cum citim acest card:</strong> {verdict}, iar față de capete sunt <strong>{balanceVerdict}</strong> (<code className="font-mono-num">|{leftGap} − {rightGap}| = {marginBalance}</code>).
                  Cel mai apropiat pas între două bile vecine este <strong>{l2Min}</strong>, iar cel mai mare gol dintre două bile vecine este <strong>{l2Max}</strong>.
                  {consecPairs > 0 ? (
                    <> Are <strong className="text-emerald-700 dark:text-emerald-300">lipite [{consecPairs}]</strong> (numără pașii <code className="font-mono-num">L2 = 1</code>, evidențiat verde).</>
                  ) : (
                    <> Nu are bile lipite (butonul <em>lipite</em> rămâne vizibil cu <code className="font-mono-num">0</code> și poate fi apăsat pentru a filtra extragerile fără pași <code className="font-mono-num">L2 = 1</code>).</>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[12px]">
            <div className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/70 p-2.5">
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                ← {leftGap} · Gol stânga
              </div>
              <div className="text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                Câte numere nu au fost alese înainte de prima bilă (<code className="font-mono-num">{sortedMain[0]} − 1</code>). Dacă prima bilă e <strong>1</strong>, golul e <strong>0</strong>.
              </div>
            </div>
            <div className="rounded-xl border border-blue-200/80 dark:border-blue-800/60 bg-blue-50/60 dark:bg-[#122244]/70 p-2.5">
              <div className="font-mono-num font-bold text-blue-900 dark:text-blue-200">
                ↔ {l2Sum} · Anvergură
              </div>
              <div className="text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                Lungimea barei albastre: <strong>ultima bilă minus prima bilă</strong> (<code className="font-mono-num">{sortedMain[4]} − {sortedMain[0]}</code> = <code className="font-mono-num">ΣL2</code>).
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/70 p-2.5">
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                {rightGap} → · Gol dreapta
              </div>
              <div className="text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                Câte numere rămân libere după ultima bilă (<code className="font-mono-num">50 − {sortedMain[4]}</code>). Dacă ultima bilă e <strong>50</strong>, golul e <strong>0</strong>.
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/70 p-2.5">
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                min [{l2Min}] · Pas minim
              </div>
              <div className="text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                Cel mai mic dintre cei 4 pași de pe <strong>L2</strong>. Dacă apare <strong>1</strong>, ai două numere consecutive (ex. 24 și 25).
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/70 p-2.5">
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                max [{l2Max}] · Gol maxim
              </div>
              <div className="text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                Cel mai mare dintre cei 4 pași de pe <strong>L2</strong> — cea mai mare „săritură” între două bile vecine.
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5">
              <div className="font-mono-num font-bold text-emerald-800 dark:text-emerald-300">
                ±{marginBalance} · lipite [{consecPairs}]
              </div>
              <div className="text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                <strong>±0</strong> = bile centrate perfect între 1 și 50. <strong>lipite</strong> = câți pași <code className="font-mono-num">L2 = 1</code> există (rămâne mereu vizibil și clicabil, inclusiv la <code className="font-mono-num">0</code>).
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/20 p-3 text-[12px] text-slate-700 dark:text-slate-200 leading-snug">
            <strong className="text-emerald-800 dark:text-emerald-300">Atenție la „lipite = N”:</strong> numărul <strong>N</strong> nu înseamnă neapărat <em>N</em> bile diferite, ci <strong>de câte ori apare pasul <code className="font-mono-num">L2 = 1</code></strong> (legătură directă între două bile vecine). Exemplu concret: în <code className="font-mono-num">9, 31, 32, 33, 34</code> pașii L2 sunt <code className="font-mono-num">22, 1, 1, 1</code> — deci ai <strong>3 pași de 1</strong> (<strong className="font-mono-num">lipite [3]</strong>). La fel, două grupuri separate precum <code className="font-mono-num">4, 5</code> + <code className="font-mono-num">20, 21, 22</code> dau tot <code className="font-mono-num">1 + 2 = 3</code> pași de 1 (tot <strong className="font-mono-num">lipite [3]</strong>).
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/60 dark:bg-[#182338]/60 p-3 text-[12px] text-slate-600 dark:text-slate-300 leading-snug">
            <strong className="text-slate-900 dark:text-white">Exemplu rapid de comparație:</strong> biletul <code className="font-mono-num">2, 5, 8, 11, 14</code> are gol stânga <strong>1</strong>, anvergură doar <strong>12</strong> și gol dreapta <strong>36</strong> (toate bilele sunt înghesuite în stânga). Biletul <code className="font-mono-num">6, 17, 25, 34, 45</code> are gol stânga <strong>5</strong>, anvergură <strong>39</strong> și gol dreapta <strong>5</strong> (<strong>|5−5| = 0</strong>, perfect centrat pe toată rigla!).
          </div>
        </div>

        {/* 7. Σ and U summary pills */}
        <div className="py-5 space-y-3.5">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            7. Cele 3 casete <code className="font-mono-num">L1 / L2 / L3</code> — Ce înseamnă <code className="font-mono-num">Σ</code> (Sumă) și <code className="font-mono-num">U</code> (Unice)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Aceste trei casete colorate sunt <strong>rezumatul rapid al celor 3 linii de bile mici</strong> (calculat strict pe cele 5 bile principale, fără Euro). Fiecare casetă are doar 2 numere:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/70 p-3 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                <span className="font-mono-num px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-[#131c2e] mr-1.5">Σ</span>
                Sigma = Suma totală
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Adună pur și simplu toate numerele de pe acea linie. Îți arată <em>cât de mari sau mici</em> sunt distanțele la un loc. La <strong>L2</strong>, <code className="font-mono-num">Σ</code> este întotdeauna egal cu <strong>anvergura (ultima bilă − prima bilă)</strong>!
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/85 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#182338]/70 p-3 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                <span className="font-mono-num px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-[#131c2e] mr-1.5">U</span>
                Unice = Câte valori diferite apar
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">
                Nu numără câte bile sunt, ci <strong>câte numere distincte (fără dubluri)</strong> apar. Exemplu: dacă linia are valorile <code className="font-mono-num">4, 4, 2, 2, 6</code>, sunt 5 bile, dar numai <strong>3</strong> valori diferite (<code className="font-mono-num">2, 4, 6</code>) → <strong>U3</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono-num text-[12px]">
            <div className="rounded-xl border border-violet-300/90 dark:border-violet-700/70 bg-violet-50/70 dark:bg-[#1e1f38] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-violet-900 dark:text-violet-200 text-sm">L1</span>
                <div className="flex items-center gap-1">
                  <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-900 border border-violet-300 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/45 font-bold">
                    Σ{l1Sum}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-900 border border-violet-300 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/45 font-bold">
                    U{l1Unique}
                  </span>
                </div>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Σ: {m.line1.join('+')} = <strong>{l1Sum}</strong>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                U: din {m.line1.length} bile → {`{${l1UniqueVals.join(', ')}}`} = <strong>{l1Unique}</strong> {l1Unique === 5 ? '(toate diferite!)' : `(${m.line1.length - l1Unique} ${m.line1.length - l1Unique === 1 ? 'repetată' : 'repetate'})`}
              </div>
            </div>

            <div className="rounded-xl border border-blue-300/90 dark:border-blue-700/70 bg-blue-50/70 dark:bg-[#122244] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-blue-900 dark:text-blue-200 text-sm">L2</span>
                <div className="flex items-center gap-1">
                  <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 border border-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-500/45 font-bold">
                    Σ{l2Sum}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 border border-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-500/45 font-bold">
                    U{l2Unique}
                  </span>
                </div>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Σ: {m.line2.join('+')} = <strong>{l2Sum}</strong>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                U: din {m.line2.length} pași → {`{${l2UniqueVals.join(', ')}}`} = <strong>{l2Unique}</strong> {l2Unique === 4 ? '(toți diferiți!)' : `(${m.line2.length - l2Unique} ${m.line2.length - l2Unique === 1 ? 'repetat' : 'repetați'})`}
              </div>
            </div>

            <div className="rounded-xl border border-orange-300/90 dark:border-orange-700/70 bg-orange-50/70 dark:bg-[#2f1a0d] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-orange-900 dark:text-orange-200 text-sm">L3</span>
                <div className="flex items-center gap-1">
                  <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-900 border border-orange-300 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/45 font-bold">
                    Σ{l3Sum}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-900 border border-orange-300 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/45 font-bold">
                    U{l3Unique}
                  </span>
                </div>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Σ: {m.line3.join('+')} = <strong>{l3Sum}</strong>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                U: din {m.line3.length} punți → {`{${l3UniqueVals.join(', ')}}`} = <strong>{l3Unique}</strong> {l3Unique === 4 ? '(toate diferite!)' : `(${m.line3.length - l3Unique} ${m.line3.length - l3Unique === 1 ? 'repetată' : 'repetate'})`}
              </div>
            </div>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            <strong>La ce ajută?</strong> Pe un singur card vezi imediat dacă distanțele sunt <em>variate</em> (ex. <code className="font-mono-num">U4</code> din 4 pe L2/L3 sau <code className="font-mono-num">U5</code> din 5 pe L1) sau dacă au <em>repetări</em> (ex. <code className="font-mono-num">U2</code> înseamnă că aceleași distanțe s-au repetat des).
          </p>
        </div>

        {/* 8. Line 4 - Digits 0-9 */}
        <div className="py-5 space-y-3.5">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            8. Linia 4 (<code className="font-mono-num">L4</code>) — Grila Cifrelor 0–9 explicată pe cardul {activeDraw.date}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Gândește-te la ea ca la un <strong>tabel de prezență</strong> pentru toate cifrele posibile (<code className="font-mono-num">0, 1, 2, 3, 4, 5, 6, 7, 8, 9</code>). Aplicația ia doar cele <strong>5 numere principale</strong>, le descompune în cifrele lor reale (<strong>fără 0 în față</strong> la <code className="font-mono-num">1–9</code> și <strong>fără numerele Euro</strong>) și numără de câte ori apare fiecare cifră.
          </p>

          {/* Visual 10-tile mini mirror of the card's bottom strip */}
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/20 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="text-slate-700 dark:text-slate-200">
                Pasul A · Descompunem bilele{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {activeDraw.mainNumbers.join(', ')}
                </strong>{' '}
                în{' '}
                <strong className="font-mono-num">{rawDigitsCount}</strong> cifre:
              </span>
              <span className="font-mono-num font-bold text-emerald-800 dark:text-emerald-300 bg-white/90 dark:bg-[#131c2e] px-2 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-700/60">
                {getMainDigitsNoLeadingZero(activeDraw.mainNumbers).join(' · ')}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
                Pasul B · Punem fiecare cifră în căsuța ei (sus = cifra, jos = de câte ori apare):
              </div>
              <div className="grid grid-cols-10 gap-1 text-center font-mono-num">
                {m.digitCounts.map((count, digit) => {
                  const isPresent = count > 0;
                  return (
                    <div
                      key={`desc-l4-${digit}`}
                      className={`rounded-lg py-1.5 border ${
                        isPresent
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-500/50 dark:text-emerald-200'
                          : 'bg-white/70 border-slate-200 text-slate-400 dark:bg-[#1a253a]/80 dark:border-[#24324c] dark:text-slate-500'
                      }`}
                    >
                      <div className="text-[10.5px] leading-none opacity-80">{digit}</div>
                      <div className="text-sm font-bold leading-tight mt-0.5">{count}×</div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-600 dark:text-slate-300 pt-0.5">
                <span>
                  <strong className="text-emerald-700 dark:text-emerald-300">Verde</strong> = prezentă (apare cel puțin o dată) · <strong>Gri (0×)</strong> = absentă
                </span>
                <span className="font-mono-num">
                  <strong>Prezente: {m.distinctDigits}/10</strong> · <strong>Lipsă: {10 - m.distinctDigits}</strong>
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-white/90 dark:bg-[#131c2e] border border-emerald-200/70 dark:border-[#26354f] px-3 py-2 text-[12px] text-slate-700 dark:text-slate-200 leading-snug">
              <strong>Reține 2 reguli simple:</strong>
              <br />
              1. <strong>Nu punem 0 în față la 1–9:</strong> numărul <code className="font-mono-num">2</code> adaugă o singură apariție la cifra <strong>2</strong> (nu și la 0!). Cifra <strong>0</strong> crește doar când apare un număr rotund: <code className="font-mono-num">10, 20, 30, 40</code> sau <code className="font-mono-num">50</code>.
              <br />
              2. <strong>Totalul aparițiilor</strong> (dacă aduni toate numerele de jos) este egal cu <strong>{rawDigitsCount}</strong> — între <strong>5</strong> (când toate bilele au o cifră) și <strong>10</strong> (când toate 5 au două cifre).
            </div>
          </div>
        </div>

        {/* Interactive card click guide */}
        <div
          id="despre-interactiv"
          className="py-5 space-y-3 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <MousePointerClick className="w-4 h-4 text-amber-500 shrink-0" />
            <span>9. Cardul este interactiv — Ce se întâmplă când apeși pe el?</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            În tab-ul <strong>Extrageri</strong> (și pe cardul țintă/live din <strong>Generator</strong>), nu ai nevoie să deschizi mereu ferestrele de filtre. Orice element apăsat se aprinde cu un <strong>contur galben-chihlimbar</strong>, iar lista se filtrează pe loc. Un al doilea click pe același element scoate filtrul. (În pagina <em>Despre</em>, cardul din stânga este doar demonstrativ.)
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12.5px]">
            {[
              ['Eticheta P / I (ex. 4P · 1I)', 'Filtrează toate extragerile cu același raport par/impar.'],
              ['Jumătăți (1–25 / 26–50)', 'Caută același echilibru între numere mici și mari.'],
              ['Culori X/4 · 4PP / 1II', 'Filtrează după numărul de culori sau cantitatea exactă dintr-o clasă.'],
              ['Bilele mari (1–50 & Euro)', 'Adaugă numărul în selecție (respectând modul Fix ON/OFF).'],
              ['Bilele L1, L2, L3 (+ Euro)', 'Filtrează după distanța sau tranziția apăsată (exactă pe poziție în Fix ON).'],
              ['Puntea portocalie L3 Euro', 'Activează/dezactivează filtrul exact „L3 Euro = valoare”.'],
              ['Bara L1: Σ · U | dP · dI', 'Toate controalele liniei L1 grupate pe o singură bară violet: suma, unicele și paritatea distanțelor L1.'],
              ['[L2] Riglă: Σ · U · ±echilibru', 'În antetul panoului [L2] Riglă 1–50: filtrează după ΣL2 (B5−B1), Unice L2 (U) sau Echilibru margini (|st−dr|).'],
              ['[L2] Riglă: ← stânga / dreapta →', 'Pe rândul riglei: activează filtrul exact „Gol stânga” sau „Gol dreapta”.'],
              ['[L2] Riglă: min · max · lipite [N]', 'În subsolul riglei: filtrează exact după pasul minim, golul maxim sau numărul de pași L2 = 1 (inclusiv 0).'],
              ['Bara L3: Σ · U | B Σ · Σ[N]', 'Toate controalele liniei L3 grupate pe bara portocalie, urmate de suma cifrelor B Σ și rădăcina digitală Σ [N].'],
              ['Căsuțele 0–9 (eticheta L4)', 'Filtrează extragerile care conțin cifra apăsată (sau exact în Fix/L4).'],
              ['Rândul VA (Valoare absolută 1–9)', 'Afișează reducerea teosofică (ex. 19 → 1+9=10 → 1) pentru B1–B5 + E1–E2, Prezente/9 și Lipsă (simetric cu L4); click filtrează instant după valoarea aleasă.'],
              ['Contur alb/închis vs. galben (Marcate)', 'Stil uniform tip Compară: contur gros alb/închis = valoare din ultima extragere (Acum), contur gros galben + ★ X/5 = număr marcat persistent de tine.'],
            ].map(([what, effect]) => (
              <div
                key={what}
                className="rounded-xl border border-slate-200/80 dark:border-[#26354f] bg-slate-50/60 dark:bg-[#182338]/70 px-3 py-2 flex flex-col gap-0.5"
              >
                <span className="font-mono-num font-bold text-slate-900 dark:text-white text-[12px]">
                  {what}
                </span>
                <span className="text-slate-600 dark:text-slate-300 leading-snug">{effect}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Step 10: Global Header, Sim & Fix */}
        <div
          id="despre-bara"
          className="py-5 space-y-2.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-500 shrink-0" />
            <span>10. Bara de sus, Simulare în timp (Sim.) și modul Fix ON / OFF</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Sim. ON / OFF („Istoric”):</strong> comută rapid între simularea pe ultima extragere anterioară (<code className="font-mono-num text-[12.5px]">ON</code>) și <code className="font-mono-num text-[12.5px]">Prezent</code> (<code className="font-mono-num text-[12.5px]">OFF</code>), iar bara cronologică fixată permanent sub antet (<code className="font-mono-num text-[12.5px]">◀ / ▶</code>, plus <code className="font-mono-num text-[12.5px]">−10 / +10</code> pe desktop, ascunse pe mobil pentru spațiu, și <code className="font-mono-num text-[12.5px]">Prezent / Prez.</code> când simularea este activă) îți permite să alegi orice dată. Când te oprești la o dată din trecut, toate secțiunile folosesc strict datele de până la acea extragere, ascunzând complet viitorul.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Fix ON / OFF (Aleator vs. Pozițional):</strong> în <code className="font-mono-num text-[12.5px]">Fix OFF</code> valorile sunt căutate în orice ordine (<code className="font-mono-num text-[12.5px]">All / ≥5 / ≥4 / ≥3 / ≥2 / ≥1</code>). În <code className="font-mono-num text-[12.5px]">Fix ON</code>, selecțiile se blochează exact pe coloane (<code className="font-mono-num text-[12.5px]">Poz 1–5</code> pe Nr./L1, <code className="font-mono-num text-[12.5px]">Poz 1–2</code> pe Euro/Euro L1, <code className="font-mono-num text-[12.5px]">Poz 1–4</code> pe L2/L3, <code className="font-mono-num text-[12.5px]">Euro L2</code>), iar <code className="font-mono-num text-[12.5px]">Linia 4</code> poate activa modul <code className="font-mono-num text-[12.5px]">Fix exact</code> (fără alte cifre). La comutarea <code className="font-mono-num text-[12.5px]">Fix ON ↔ OFF</code>, sloturile memorate se convertesc automat fără pierdere.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Controale rapide, Mobil vertical &amp; Bară jos glisabilă:</strong> antetul include <strong className="text-slate-900 dark:text-white">Acasă</strong>, <strong className="text-slate-900 dark:text-white">Optimizatorul local</strong>, <code className="font-mono-num text-[12.5px]">Sim. ON / OFF</code>, <code className="font-mono-num text-[12.5px]">Fix ON / OFF</code>, <code className="font-mono-num text-[12.5px]">Zoom ON / OFF</code> și butoanele fixe din dreapta (<strong className="text-slate-900 dark:text-white">Temă</strong>, butoanele independente <strong className="text-slate-900 dark:text-white">Arată / Ascunde Istoric</strong> și <strong className="text-slate-900 dark:text-white">Arată / Ascunde Filtre</strong> — ambele <em>ascunse implicit</em> pe mobil vertical, cu aspect neutru când sunt ascunse și albastru activ <strong>doar când bara respectivă este afișată</strong> —, <strong className="text-slate-900 dark:text-white">Doar riglă</strong> și <strong className="text-slate-900 dark:text-white">Setări</strong>). Atât pe desktop cât și pe mobil (bara de jos de <code className="font-mono-num text-[12.5px]">62px</code> cu scroll orizontal) ai toate cele <strong className="text-slate-900 dark:text-white">8 tab-uri</strong> (<code className="font-mono-num text-[12.5px]">Extrageri, Compară, Reconstrucție, Generator, Matrice, Backtest, Despre, Arhivă</code>). Pe ecrane scurte de telefon, cardul de extragere permite și scroll vertical intern ca să nu se taie niciun rând.
            </li>
          </ul>
        </div>

        {/* Step 11: Extrageri */}
        <div
          id="despre-extrageri"
          className="py-5 space-y-2.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>11. Extrageri, 47 de Filtre Avansate &amp; Liste Salvate</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Ordine grupată pe linii &amp; explorare rapidă:</strong> fiecare card grupează acum toate selecțiile cronologic pe linia lor: <strong className="text-violet-700 dark:text-violet-300">L1 (violet)</strong> (<code className="font-mono-num text-[12.5px]">Σ, U | dP, dI</code>) → <strong className="text-blue-700 dark:text-sky-300">L2 (Riglă 1–50)</strong> (<code className="font-mono-num text-[12.5px]">Σ, U, ±</code>, margini și <code className="font-mono-num text-[12.5px]">min/max/lipite</code>) → <strong className="text-orange-700 dark:text-orange-300">L3 (portocaliu)</strong> (<code className="font-mono-num text-[12.5px]">Σ, U | B Σ, Σ[N]</code>) → <strong className="text-emerald-700 dark:text-emerald-300">L4</strong> → <strong className="text-teal-700 dark:text-teal-300">VA 1–9</strong> → <strong className="text-slate-700 dark:text-slate-200">ML</strong>. Cipurile active din <em>Filtre</em> și <em>Liste &amp; Selecție</em> sunt grupate identic pe culori fără duplicate.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Liste &amp; Selecție (fereastră pe tot ecranul):</strong> grilă interactivă <code className="font-mono-num text-[12.5px]">1–50</code>, <code className="font-mono-num text-[12.5px]">Euro 1–12</code>, <code className="font-mono-num text-[12.5px]">L1–L4</code>, selecție directă de <code className="font-mono-num text-[12.5px]">Σ</code> (valoare exactă sau interval, ex. <code className="font-mono-num text-[12.5px]">15-25</code>) și <code className="font-mono-num text-[12.5px]">U</code> (valori unice) în fiecare secțiune <code className="font-mono-num text-[12.5px]">L1 / L2 / L3</code>, sloturi poziționale <code className="font-mono-num text-[12.5px]">Fix ON/OFF</code>, badge-uri rapide de antet și previzualizare live (<code className="font-mono-num text-[12.5px]">Se potrivesc: X din Y</code>). Poți salva, încărca, redenumi și șterge liste în memoria locală.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">47 de Filtre Avansate:</strong> bară de salt rapid cu <strong className="text-slate-900 dark:text-white">6 butoane independente</strong> (identic cu fereastra <em>Liste &amp; Selecție</em>): <code className="font-mono-num text-[12.5px]">Tipare · Bile · L1 · L2 · L3 · L4</code>, fiecare cu bulină și contor propriu colorat + <em>scroll-spy</em> automat direct pe cardul liniei. Operatori <code className="font-mono-num text-[12.5px]">=</code>, <code className="font-mono-num text-[12.5px]">&lt;=</code>, <code className="font-mono-num text-[12.5px]">&gt;=</code> pentru <code className="font-mono-num text-[12.5px]">Culori</code>, <code className="font-mono-num text-[12.5px]">P/I</code>, jumătăți, <code className="font-mono-num text-[12.5px]">Euro Pare</code>, clase <code className="font-mono-num text-[12.5px]">PP/PI/IP/II</code>, limite pe fiecare bilă sortată (<code className="font-mono-num text-[12.5px]">Bila 1–5</code>, <code className="font-mono-num text-[12.5px]">Euro 1–2</code>), cardurile colorate <code className="font-mono-num text-[12.5px]">L1 (violet) · L2 (albastru) · L3 (portocaliu)</code> (cu <code className="font-mono-num text-[12.5px]">L1/L2/L3 Euro</code>, prag <code className="font-mono-num text-[12.5px]">≥1..Toate</code>, <code className="font-mono-num text-[12.5px]">Σ</code>, <code className="font-mono-num text-[12.5px]">U</code> și <code className="font-mono-num text-[12.5px]">Preseturi rapide</code> deasupra lui L1), două grupuri separate clar în <strong>L2</strong> — <strong className="text-slate-900 dark:text-white">Pași între bile (L2)</strong> (<code className="font-mono-num text-[12.5px]">Pas min L2, Gol max L2, Bile lipite, U Unice L2</code>) și <strong className="text-slate-900 dark:text-white">Rigla 1–50 · Margini &amp; Anvergură</strong> (<code className="font-mono-num text-[12.5px]">← Gol stânga, ↔ Anvergură ΣL2, Gol dreapta →, Echilibru |st−dr|</code>), scurtăturile rapide <strong className="text-slate-900 dark:text-white">0 bile lipite</strong> și <strong className="text-slate-900 dark:text-white">Centrate ±5</strong>, plus <code className="font-mono-num text-[12.5px]">Linia 4</code> (cifre distincte, conține cifra, repetări individuale <code className="font-mono-num text-[12.5px]">0–9</code>) și <strong className="text-slate-900 dark:text-white">Liste filtre salvate</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Mod Doar riglă, Matrice −40 &amp; liste G3/G5:</strong> butonul <code className="font-mono-num text-[12.5px]">Doar riglă</code> din dreapta barei de sus funcționează ca switch direct și transformă întreaga bară într-o zonă glisabilă orizontal cu <strong className="text-slate-900 dark:text-white">Tip riglă</strong> (<code className="font-mono-num text-[12.5px]">Standard 1–50</code> sau <code className="font-mono-num text-[12.5px]">2 grupe 1–25 | 26–50</code> implicit) și toate cele <code className="font-mono-num text-[12.5px]">9</code> moduri de afișare a numerelor — inclusiv <code className="font-mono-num text-[12.5px]">Matrice −40</code> (cele 10 centre + <code className="font-mono-num text-[12.5px]">G3/G5</code>). Poți păstra <strong className="text-slate-900 dark:text-white">listele complete G3/G5 mereu afișate</strong> (sau la click) și activa/dezactiva rândul <code className="font-mono-num text-[12.5px]">B</code> sticky din <strong>Setări</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Marcaje persistente &amp; explicații locale:</strong> când marchezi numere (ex. prin <strong className="text-slate-900 dark:text-white">Selectează Acum</strong> în Matrice), bara <code className="font-mono-num text-[12.5px]">Marcate (X)</code> + butonul <code className="font-mono-num text-[12.5px]">Șterge</code> rămân afișate persistent în Extrageri și Compară, iar cardurile evidențiază fiecare potrivire cu <strong>contur gros galben</strong> și insigna <code className="font-mono-num text-[12.5px]">★ X/5</code>. Apăsarea lungă (~0,5 s) pe orice etichetă sau linie (<code className="font-mono-num text-[12.5px]">P/I</code>, <code className="font-mono-num text-[12.5px]">1–25/26–50</code>, <code className="font-mono-num text-[12.5px]">Culori</code>, <code className="font-mono-num text-[12.5px]">PP/PI/IP/II</code>, <code className="font-mono-num text-[12.5px]">L1–L4</code>, <code className="font-mono-num text-[12.5px]">VA</code>, <code className="font-mono-num text-[12.5px]">Riglă 1–50</code>, <code className="font-mono-num text-[12.5px]">Σ/U</code>) deschide formula și calculul exact pe extragerea respectivă.
            </li>
          </ul>
        </div>

        {/* Compară (Side-by-side Istoric & Viitor) */}
        <div
          id="despre-compara"
          className="py-5 space-y-2.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Compară — Istoric &amp; Viitor față în față</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Așezată imediat după <strong>Extrageri</strong> și înainte de <strong>Generator</strong>, pagina <strong>Compară</strong> afișează într-o formă simplificată cele două panouri cronologice: <strong className="text-emerald-700 dark:text-emerald-400">Istoric</strong> (stânga, extragerea mai veche) și <strong className="text-amber-700 dark:text-amber-400">Viitor</strong> (dreapta, extragerea următoare).
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Ordine cronologică garantată:</strong> condusă exclusiv de bara globală <code className="font-mono-num text-[12.5px]">Istoric</code> (fără liste derulante interne care să încurce datele). Chiar și cu <code className="font-mono-num text-[12.5px]">Simulare OFF</code>, panoul verde arată penultima extragere, iar cel galben ultima extragere — de aceea în <code className="font-mono-num text-[12.5px]">Simulare OFF</code> selecțiile din <strong>Compară</strong> pot să nu se aprindă pe panoul <code className="font-mono-num text-[12.5px]">Live</code> din <strong>Generator</strong> (care urmărește ultima extragere), dar se aliniază exact 1:1 imediat ce activezi <code className="font-mono-num text-[12.5px]">Simulare ON</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Panouri complet interactive pentru Generator:</strong> click scurt pe bile, <code className="font-mono-num text-[12.5px]">L1–L4</code>, antet, <code className="font-mono-num text-[12.5px]">Riglă 1–50</code> sau <code className="font-mono-num text-[12.5px]">Σ/U</code> adaugă sau scoate regula direct în <strong>Generator</strong> (respectând <code className="font-mono-num text-[12.5px]">Fix ON/OFF</code>). Când un rând nu are nicio regulă activă, cardurile evidențiază automat potrivirile comune între <code className="font-mono-num text-[12.5px]">Istoric</code> și <code className="font-mono-num text-[12.5px]">Viitor</code>. Apăsarea lungă (~0,5 s) deschide explicația locală exact ca în <strong>Extrageri</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Culori direct pe card, mod Ambele pe tabletă &amp; Statistică repetări:</strong> conturul și efectul luminos (<strong className="text-emerald-700 dark:text-emerald-400">verde Istoric</strong> / <strong className="text-amber-700 dark:text-amber-400">auriu Viitor</strong>) stau direct pe cardurile cu numere (fără rame duble exterioare), iar modul <strong className="text-slate-900 dark:text-white">Ambele</strong> este disponibil și implicit de la <strong className="text-slate-900 dark:text-white">tabletă (≥768px)</strong>. Butonul <strong className="text-slate-900 dark:text-white">Repetări</strong> deschide analiza celor <code className="font-mono-num text-[12.5px]">28</code> de filtre între extrageri consecutive (respectând limita din <em>Istoric / Simulare</em>), cu filtre <code className="font-mono-num text-[12.5px]">Toate / Acum / ≥40% / &lt;15%</code>, diferența <code className="font-mono-num text-[12.5px]">Δ bază</code> față de perechi la distanță, eticheta <code className="font-mono-num text-[12.5px]">Acum</code> și butonul rapid <strong className="text-slate-900 dark:text-white">Generează cu ancore</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Amprente istorice &amp; Excludere 25 din 50:</strong> secțiunea dedicată <strong className="text-slate-900 dark:text-white">Amprente</strong> (disponibilă și în Optimizatorul Local) caută strict în trecutul anterior extragerii sursă (test orb real: <code className="font-mono-num text-[12.5px]">Top-5 frecvente</code>, <code className="font-mono-num text-[12.5px]">Top-5 tranziții</code>, <code className="font-mono-num text-[12.5px]">χ²</code>). Modul <strong className="text-slate-900 dark:text-white">Excludere 25 din 50</strong> grupează numerele în <code className="font-mono-num text-[12.5px]">25 calde / 25 reci / 25 întârziate</code>, separate în <strong className="text-rose-600 dark:text-rose-400">Excluse (25)</strong> și <strong className="text-emerald-700 dark:text-emerald-400">Păstrate (25)</strong> pe <code className="font-mono-num text-[12.5px]">1–25 / 26–50</code> și <code className="font-mono-num text-[12.5px]">Pare (P) / Impare (I)</code>, colorând bilele apărute în <strong>Viitor</strong> în stilul standard <code className="font-mono-num text-[12.5px]">PP/PI/IP/II</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Antet compact, Contururi curate pe mobil &amp; Reset rapid:</strong> tab-urile <code className="font-mono-num text-[12.5px]">Istoric / Viitor / Ambele</code>, butonul <strong className="text-slate-900 dark:text-white">Repetări</strong>, butonul roșu <strong className="text-rose-600 dark:text-rose-400">Reset</strong>, copierea și restrângerea încap pe un singur rând (doar pictograme sub <code className="font-mono-num text-[12.5px]">sm</code>). Contururile de selecție pe mobil au grosime și offset reduse (fără inel dublu suprapus), astfel încât <code className="font-mono-num text-[12.5px]">Culori</code>, <code className="font-mono-num text-[12.5px]">PP/PI/IP/II</code>, <code className="font-mono-num text-[12.5px]">L1–L3</code> și <code className="font-mono-num text-[12.5px]">Σ/U</code> rămân clare și separate pe ecrane înguste.
            </li>
          </ul>
        </div>

        {/* Reconstrucție L2 → Variante */}
        <div
          id="despre-reconstructie"
          className="py-5 space-y-2.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-500 shrink-0" />
            <span>Reconstrucție L2 → Variante (Pagină dedicată)</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Așezată înainte de <strong>Generator</strong> atât pe desktop cât și în bara glisabilă de jos de pe mobil, pagina <strong>Reconstrucție</strong> transformă invers orice vector pozitiv de <code className="font-mono-num text-[12.5px]">4</code> distanțe <code className="font-mono-num text-[12.5px]">L2</code> (<code className="font-mono-num text-[12.5px]">d1 d2 d3 d4</code>, sumă <code className="font-mono-num text-[12.5px]">S ≤ 49</code>) în toate variantele exacte <code className="font-mono-num text-[12.5px]">5/50</code> posibile.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Filtre opționale exacte:</strong> poți filtra instant rezultatele după <code className="font-mono-num text-[12.5px]">B Σ</code> (suma cifrelor bilelor), <code className="font-mono-num text-[12.5px]">VA Σ</code> (rădăcina digitală 1–9), <code className="font-mono-num text-[12.5px]">L1 Σ</code> (cu zero în față la 1–9) și <code className="font-mono-num text-[12.5px]">L3 Σ</code> (fără zero în față).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Statistici &amp; integrare rapidă:</strong> afișează 5 indicatori aliniați (<code className="font-mono-num text-[12.5px]">Suma, Max teoretic, Min/Max, Lipite, Potrivite</code>), preseturi rapide, copiere/descărcare <code className="font-mono-num text-[12.5px]">.txt</code>, <strong className="text-slate-900 dark:text-white">În Generator</strong> (trimite selecția exactă în Generator) și <strong className="text-slate-900 dark:text-white">Compară #1</strong>.
            </li>
          </ul>
        </div>

        {/* Step 12: Matrice & Pattern Distributions */}
        <div
          id="despre-matrice"
          className="py-5 space-y-2.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Grid3X3 className="w-4 h-4 text-sky-500 shrink-0" />
            <span>12. Matrice &amp; Distribuția Tiparelor în Istoric</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Bară fixă rotunjită (<code className="font-mono-num text-[12.5px]">Extrageri</code> &amp; <code className="font-mono-num text-[12.5px]">Secțiuni</code>):</strong> schimbă imediat fereastra de analiză (<code className="font-mono-num text-[12.5px]">Toate / 100 / 50 / 25 / 10</code>) și sare direct la oricare dintre cele 6 secțiuni (<code className="font-mono-num text-[12.5px]">1–50, L4, Euro, Tipare, Paritate, L1</code>). Când ai un filtru activ în Extrageri, poți comuta între <strong className="text-slate-900 dark:text-white">Tot istoricul</strong> și <strong className="text-slate-900 dark:text-white">Filtrat Extrageri</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Grile, 1–25 / 26–50 &amp; Pare / Impare, VA 1–9 și Marcaje:</strong> frecvență (<code className="font-mono-num text-[12.5px]">×</code>), absență reală (<code className="font-mono-num text-[12.5px]">-N</code> / <strong className="text-emerald-700 dark:text-emerald-300">Acum</strong> verde), <strong className="text-slate-900 dark:text-white">Top 10 Fierbinți / Absente</strong> și butonul <strong className="text-slate-900 dark:text-white">Selectează Acum</strong> care marchează ultima extragere în Extrageri &amp; Compară. Peste tot se folosește conturul gros offset tip Compară: <strong>alb / închis = Acum</strong>, <strong>galben = Marcat</strong>. Găsești și secțiunile dedicate <strong className="text-slate-900 dark:text-white">1–25 / 26–50 &amp; Pare / Impare</strong> (comutator instant cu bile colorate <code className="font-mono-num text-[12.5px]">PP/PI/IP/II</code>) și <strong className="text-slate-900 dark:text-white">Valoare absolută (VA 1–9)</strong> cu lider, cea mai absentă, medie prezente și filtrare sau trimitere directă în Generator.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Distribuția Tiparelor în Istoric (ordine 1:1 cu cardul):</strong> acoperă toți indicatorii unui card, în exact aceeași ordine — <code className="font-mono-num text-[12.5px]">Paritate (P · I)</code>, <code className="font-mono-num text-[12.5px]">Jumătăți (1–25 · 26–50)</code>, <code className="font-mono-num text-[12.5px]">Culori distincte (X/4)</code>, tabelul <strong className="text-slate-900 dark:text-white">Clase PP / PI / IP / II pe extragere (0×–5×)</strong> (procentele pe fiecare rând însumează <code className="font-mono-num text-[12.5px]">100%</code>) și combinațiile exacte, sumarul bilelor <code className="font-mono-num text-[12.5px]">5+2</code>, <code className="font-mono-num text-[12.5px]">Linia 1</code>, <code className="font-mono-num text-[12.5px]">Linia 2</code>, <code className="font-mono-num text-[12.5px]">Linia 3</code> (cu <code className="font-mono-num text-[12.5px]">Σ/U</code>) și <code className="font-mono-num text-[12.5px]">Linia 4</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Margini &amp; Anvergură (1–50) + Euro L1/L3:</strong> două rigle grafice aliniate compară pozițiile medii <code className="font-mono-num text-[12.5px]">B1–B5</code> cu ultima extragere vizibilă — acum cu <strong>numere vizibile nesuprapuse</strong> legate de pozițiile lor exacte și <strong>marcatorul central uniform de 2px</strong> la <code className="font-mono-num text-[12.5px]">1–25 | 26–50</code> —, arătând gol stânga/dreapta, lățimea ocupată <code className="font-mono-num text-[12.5px]">B5 − B1</code>, pașii reali <code className="font-mono-num text-[12.5px]">L2</code>, rata de <strong className="text-slate-900 dark:text-white">bile lipite</strong>, cel mai mic pas și cel mai mare gol, urmate de analiza <strong className="text-slate-900 dark:text-white">Euro · Distanța L1 &amp; Punte L3</strong> pentru bilele <code className="font-mono-num text-[12.5px]">1–12</code>.
            </li>
          </ul>
        </div>

        {/* Step 13: Generator */}
        <div
          id="despre-generator"
          className="py-5 space-y-3 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
            <span>13. Generator exact, Paginare, Verificare Live &amp; Auto-Stop</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Pornește curat cu toate regulile libere (<strong className="text-slate-900 dark:text-white">Oricare</strong>) și afișează în timp real rata <strong className="text-slate-900 dark:text-white">Tipar istoric</strong> (<code className="font-mono-num text-[12.5px]">X/Y · %</code>), colorată verde când există potriviri și roșu la <code className="font-mono-num text-[12.5px]">0</code> sau când o combinație de reguli devine matematic imposibilă.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Bară fixă, Filtre L2, Calibrare &amp; Reset clar (<code className="font-mono-num text-[12.5px]">Reset var.</code>):</strong> pe mobil, un singur panou fix sus reunește butonul principal (<code className="font-mono-num text-[12.5px]">Generează</code> / <code className="font-mono-num text-[12.5px]">Generează toate</code> / <code className="font-mono-num text-[12.5px]">Caută țintă</code>), <code className="font-mono-num text-[12.5px]">FILTRE</code>, <code className="font-mono-num text-[12.5px]">Backtest</code>, <code className="font-mono-num text-[12.5px]">Calibrează</code>, copierea rapidă, selectorul <code className="font-mono-num text-[12.5px]">Var: 10 · 15 · 20 · Toate</code> cu butonul global <code className="font-mono-num text-[12.5px]">Reset</code> (filtre + variante) și, peste <code className="font-mono-num text-[12.5px]">20</code> de variante, bara compactă <code className="font-mono-num text-[12.5px]">Pag.</code> (fără <code className="font-mono-num text-[12.5px]">Reset</code> duplicat). Pentru a goli <strong>doar variantele generate</strong> păstrând filtrele, folosește singurul buton <code className="font-mono-num text-[12.5px]">Reset var.</code> de lângă <code className="font-mono-num text-[12.5px]">Vezi lista</code>. Panoul <strong className="text-slate-900 dark:text-white">Filtre L2</strong> (min / max / lipite) stă direct în Generator.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Panoul / sertarul <code className="font-mono-num text-[12.5px]">FILTRE</code>:</strong> afișează sus <strong className="text-slate-900 dark:text-white">Tiparul istoric</strong> și cipurile de <strong className="text-slate-900 dark:text-white">Reguli active</strong> grupate pe rânduri colorate după linie (<strong className="text-violet-700 dark:text-violet-300">L1 violet</strong>, <strong className="text-blue-700 dark:text-sky-300">L2 albastru</strong>, <strong className="text-orange-700 dark:text-orange-300">L3 portocaliu</strong>, cu ștergere dintr-o atingere, comutator inline <code className="font-mono-num text-[12.5px]">Fix ON/OFF</code> și <code className="font-mono-num text-[12.5px]">L4 Exact</code>), apoi cele două carduri principale <strong className="text-slate-900 dark:text-white">Reguli &amp; Filtre</strong> (toate cele <code className="font-mono-num text-[12.5px]">47</code> de reguli) și <strong className="text-slate-900 dark:text-white">Liste &amp; Selecție</strong>. Sub ele ai cantitatea de variante (cu comutatorul <code className="font-mono-num text-[12.5px]">Max 1.000 / Max 2.000</code> pentru modul <em>Toate</em>), <strong className="text-slate-900 dark:text-white">Preseturi rapide</strong> (<code className="font-mono-num text-[12.5px]">Echilibrat</code>, <code className="font-mono-num text-[12.5px]">Fără ultima + 4/4 culori</code>, <code className="font-mono-num text-[12.5px]">Pas ≥ 4 + 2–3P</code>), scurtătura către <strong className="text-slate-900 dark:text-white">Optimizator local</strong>, comutatoarele <strong className="text-slate-900 dark:text-white">Fără ultima extragere</strong> (afișează data tragerii excluse) și <strong className="text-slate-900 dark:text-white">Diversitate maximă</strong>, precum și <strong className="text-slate-900 dark:text-white">Sincronizare Extrageri</strong> (<code className="font-mono-num text-[12.5px]">Preia din Extrageri</code> / <code className="font-mono-num text-[12.5px]">Trimite în Extrageri</code>).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Solver combinatoric strict (CSP) &amp; enumerare completă:</strong> folosește backtracking cu propagare de constrângeri (<em>Arc Consistency</em>) și heuristică MRV, fără a relaxa regulile pe ascuns — inclusiv pentru cele <code className="font-mono-num text-[12.5px]">7</code> reguli noi de distanțe, margini <code className="font-mono-num text-[12.5px]">1–50</code> și <code className="font-mono-num text-[12.5px]">Euro L3</code>. Modul <em>Toate</em> apelează enumerarea exactă (<code className="font-mono-num text-[12.5px]">enumerateAllCombinationsV2</code>). Exclude automat combinațiile identice din istoricul vizibil, evidențiază regulile și filtrele <code className="font-mono-num text-[12.5px]">Σ/U</code> active direct pe cardurile generate, afișează <code className="font-mono-num text-[12.5px]">Max istoric: X/5</code>, permite <strong className="text-slate-900 dark:text-white">Păstrează / Regenerează / Copiază</strong> pe fiecare variantă, calculează acoperirea lotului (<code className="font-mono-num text-[12.5px]">X/50</code> · <code className="font-mono-num text-[12.5px]">Y/12</code>) și exportă <code className="font-mono-num text-[12.5px]">.txt</code> în format <code className="font-mono-num text-[12.5px]">Detaliat</code> sau <code className="font-mono-num text-[12.5px]">Doar nr.</code>
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Panou unificat <code className="font-mono-num text-[12.5px]">Live | Țintă | Ambele</code>:</strong> când <code className="font-mono-num text-[12.5px]">Simulare OFF</code> și Live este gol, între <code className="font-mono-num text-[12.5px]">Acoperire lot</code> și <code className="font-mono-num text-[12.5px]">Pag.</code> apare bara compactă <strong className="text-slate-900 dark:text-white">Verificare extragere în direct</strong> (dropdown cu istoricul, <code className="font-mono-num text-[12.5px]">Ultima (ZZ.LL)</code>, <code className="font-mono-num text-[12.5px]">Alege numere</code>). Odată completat <code className="font-mono-num text-[12.5px]">5+2</code>, panoul <strong className="text-emerald-600 dark:text-emerald-400">Live</strong> (bordură și sortare <strong>verde emerald</strong>) stă direct în pagină cu <code className="font-mono-num text-[12.5px]">Ascunde / Arată</code>, <code className="font-mono-num text-[12.5px]">Editează</code> și modal curățat dedicat exclusiv selecției numerelor (text rapid <code className="font-mono-num text-[12.5px]">5 + 2</code>, listă istoric și grilele <code className="font-mono-num text-[12.5px]">1–50</code> / <code className="font-mono-num text-[12.5px]">1–12</code>). Cardul Live rămâne interactiv (click pe bile, <code className="font-mono-num text-[12.5px]">L1–L4</code>, mini-rigla <code className="font-mono-num text-[12.5px]">1–50</code> și puntea <code className="font-mono-num text-[12.5px]">Euro L3</code>) și se sincronizează automat la schimbarea istoricului dacă deține deja o extragere reală completă.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Simulare în trecut (<code className="font-mono-num text-[12.5px]">Țintă</code>, <code className="font-mono-num text-[12.5px]">Ambele</code> &amp; <code className="font-mono-num text-[12.5px]">Auto-Stop</code>):</strong> în <code className="font-mono-num text-[12.5px]">Simulare ON</code>, Generatorul pornește implicit pe <strong className="text-slate-900 dark:text-white">Ambele</strong> încă de la <strong className="text-slate-900 dark:text-white">tabletă (≥768px)</strong> și păstrează <strong>ținta ascunsă implicit</strong> până o dezvălui manual (sau se atinge ținta la căutare). Culorile și efectul luminos (<strong className="text-emerald-600 dark:text-emerald-400">verde Live</strong> / <strong className="text-amber-600 dark:text-amber-400">auriu Țintă</strong>) sunt aplicate direct pe cardurile cu numere, iar sortarea (<code className="font-mono-num text-[12.5px]">Ordine / Cele mai bune / Doar premii</code>) funcționează <strong className="text-slate-900 dark:text-white">independent</strong> pe ambele panouri chiar și în <code className="font-mono-num text-[12.5px]">Simulare ON</code>.
            </li>
          </ul>
        </div>

        {/* Step 14: Backtest */}
        <div
          id="despre-backtest"
          className="py-5 space-y-2.5 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>14. Backtest pe Istoric (Simulare Premii Cat. 1–12)</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Disponibil ca tab dedicat pe desktop (și direct din Generator pe mobil), Backtest-ul răspunde riguros la întrebarea: <em>„Ce rezultate ar fi obținut regulile mele curente dacă le-aș fi jucat constant în trecut?”</em>
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Simulare strictă walk-forward (fără acces la viitor):</strong> rulează cronologic spre prezent pe fereastra aleasă (<code className="font-mono-num text-[12.5px]">50 / 100 / 250 / Tot istoricul</code> vizibil până la data din bara <code className="font-mono-num text-[12.5px]">Istoric</code>). La fiecare pas <code className="font-mono-num text-[12.5px]">t</code>, solver-ul cunoaște exclusiv extragerile anterioare (<code className="font-mono-num text-[12.5px]">t−1</code> și mai vechi), eliminând orice <em>look-ahead bias</em>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Parametri &amp; categorii oficiale:</strong> simulează <code className="font-mono-num text-[12.5px]">1, 3, 5, 10</code> sau <code className="font-mono-num text-[12.5px]">20</code> variante / extragere și clasifică fiecare bilet pe toate cele <code className="font-mono-num text-[12.5px]">12</code> categorii oficiale Eurojackpot (<code className="font-mono-num text-[12.5px]">Cat. 1–12</code>).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Comparare onestă cu șansa aleatorie:</strong> raportează <code className="font-mono-num text-[12.5px]">Bilete simulate</code>, <code className="font-mono-num text-[12.5px]">Bilete premiate</code>, rata reală de premiu comparată direct cu reperul pur aleatoriu (~<code className="font-mono-num text-[12.5px]">2.85%</code>) prin diferența <code className="font-mono-num text-[12.5px]">+ / − pp</code>, <code className="font-mono-num text-[12.5px]">Extrageri prinse</code>, rata de potrivire a tiparului și cele mai bune scoruri obținute.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Jurnal de simulare pas-cu-pas &amp; navigare rapidă:</strong> bara <strong className="text-slate-900 dark:text-white">Istoric</strong> oferă săgeți <code className="font-mono-num text-[12.5px]">−10 / &lt; / &gt; / +10</code> și butonul rapid <code className="font-mono-num text-[12.5px]">Prezent</code>. Când <strong className="text-slate-900 dark:text-white">Simulare ON</strong> este activă, <strong className="text-slate-900 dark:text-white">Backtest</strong> afișează un avertisment clar că ținta nu intră în fereastra testată și butonul <strong className="text-slate-900 dark:text-white">Include ținta</strong>; iar din panoul <strong className="text-slate-900 dark:text-white">Țintă reală</strong> al Generatorului, <strong className="text-slate-900 dark:text-white">Salvează pasul</strong> înregistrează local fiecare extragere (<code className="font-mono-num text-[12.5px]">Tipar DA/NU</code>, variante, premii și cel mai bun scor) într-un jurnal afișat sub Backtest, cu totaluri vs. ~<code className="font-mono-num text-[12.5px]">2.85%</code> aleator și salt direct înapoi la orice dată.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Resetare automată &amp; legătură cu Asistentul:</strong> rezultatul se invalidează imediat la orice modificare de reguli sau dată limită ca să nu vezi cifre învechite. Pentru testare rapidă comparativă între strategii, poți folosi și mini-backtestul din <strong className="text-slate-900 dark:text-white">Optimizatorul Local</strong>; pentru extragerea viitoare, revino pe <strong className="text-slate-900 dark:text-white">Prezent</strong> și apasă <strong className="text-slate-900 dark:text-white">Generează</strong> în Generator.
            </li>
          </ul>
        </div>

        {/* Step 15: Local Advisor */}
        <div
          id="despre-advisor"
          className="py-5 space-y-3 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Bot className="w-4 h-4 text-sky-500 shrink-0" />
            <span>15. Optimizator Local &amp; Amprenta L1 (5+2) — 100% în browser</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Se deschide din antet (pictograma robot) sau direct din panoul <strong className="text-slate-900 dark:text-white">FILTRE</strong> al Generatorului. Rulează complet local și offline (fără API-uri externe), analizând exclusiv istoricul vizibil până la data activă, organizat în <strong className="text-slate-900 dark:text-white">5 sub-tab-uri</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">1. Ghid (flux pas-cu-pas):</strong> asistent ghidat interactiv (<code className="font-mono-num text-[12.5px]">AdvisorGuidedFlow.tsx</code>) care te conduce din analiza trecutului până la construirea și verificarea regulilor în Generator.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">2. Strategii &amp; Diagnostic:</strong> afișează sfaturi adaptate tab-ului deschis (incl. statistici live pentru <code className="font-mono-num text-[12.5px]">[L2] Riglă 1–50</code>, <code className="font-mono-num text-[12.5px]">lipite</code>, <code className="font-mono-num text-[12.5px]">Centrate ±5</code> și <code className="font-mono-num text-[12.5px]">VA 1–9</code>), diagnostichează regulile curente și <strong className="text-slate-900 dark:text-white">lotul activ</strong> (acoperire <code className="font-mono-num text-[12.5px]">X/50 · Y/12</code>, scor <strong>Live</strong> / <strong>Țintă</strong> și avertisment de trunchiere), propune <strong className="text-slate-900 dark:text-white">strângeri automate spre ≤ 1.000 / 2.000 variante</strong>, intervale <code className="font-mono-num text-[12.5px]">Σ &amp; U</code> pe <code className="font-mono-num text-[12.5px]">L1–L3</code> (~70% din istoric) și compară <strong className="text-slate-900 dark:text-white">Top 3 strategii față-n față</strong> pe <code className="font-mono-num text-[12.5px]">50 / 100</code> extrageri vs. pragul aleatoriu (~<code className="font-mono-num text-[12.5px]">2.85%</code>).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">3. Coduri Fix &amp; Amprenta L1 (5+2):</strong> constructor interactiv pentru <strong className="text-slate-900 dark:text-white">Amprenta L1</strong> (toate cele <code className="font-mono-num text-[12.5px]">5</code> poziții <code className="font-mono-num text-[12.5px]">L1 · P1..P5</code> + <code className="font-mono-num text-[12.5px]">E1/E2</code> fixe), volum rezultat și reducere față de <code className="font-mono-num text-[12.5px]">139.838.160</code> combinații. În arhiva completă (<code className="font-mono-num text-[12.5px]">1.016</code> extrageri, <code className="font-mono-num text-[12.5px]">23.03.2012 – 25.12.2026</code>) există <code className="font-mono-num text-[12.5px]">996</code> amprente principale <code className="font-mono-num text-[12.5px]">L1</code> (cu <code className="font-mono-num text-[12.5px]">20</code> repetate), preseturi istorice, coduri scurte pe <code className="font-mono-num text-[12.5px]">4</code> niveluri de risc și relaxare automată din <code className="font-mono-num text-[12.5px]">0%</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">4. Amprente (test orb &amp; Excludere 25 din 50):</strong> sincronizat cu <strong>Compară → Amprente</strong> (<code className="font-mono-num text-[12.5px]">fingerprintStats.ts</code> + <code className="font-mono-num text-[12.5px]">FingerprintPanel.tsx</code>): analizează strict trecutul dinaintea extragerii sursă (<code className="font-mono-num text-[12.5px]">Top-5 frecvente</code>, <code className="font-mono-num text-[12.5px]">Top-5 tranziții</code>, <code className="font-mono-num text-[12.5px]">χ²</code>) și oferă <strong>Excludere 25 din 50</strong> (<code className="font-mono-num text-[12.5px]">25 calde / 25 reci / 25 întârziate</code>) împărțite pe <code className="font-mono-num text-[12.5px]">1–25 / 26–50</code> și <code className="font-mono-num text-[12.5px]">Pare / Impare</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">5. Întreabă Asistentul:</strong> interfață de întrebări locale în limba română cu panoul pliabil <strong className="text-slate-900 dark:text-white">Comenzi rapide (23)</strong> grupate în <code className="font-mono-num text-[12.5px]">3</code> categorii colorate (<code className="font-mono-num text-[12.5px]">Analiză &amp; Strategii</code>, <code className="font-mono-num text-[12.5px]">Filtre &amp; Riglă L1–L4</code>, <code className="font-mono-num text-[12.5px]">Simulare &amp; Backtest</code> — incl. <code className="font-mono-num text-[12.5px]">VA 1–9</code>, <code className="font-mono-num text-[12.5px]">Excludere 25/50</code>, <code className="font-mono-num text-[12.5px]">Marcate &amp; Acum</code>, <code className="font-mono-num text-[12.5px]">Repetări &amp; ancore</code>, <code className="font-mono-num text-[12.5px]">Simulare pas-cu-pas</code>, <code className="font-mono-num text-[12.5px]">Jurnalul meu</code>, <code className="font-mono-num text-[12.5px]">Backtest vs. ~2.85%</code>, <code className="font-mono-num text-[12.5px]">Lipite (L2 = 1)</code> și <code className="font-mono-num text-[12.5px]">Rigla L2 &amp; Centrate</code>), filtrare rapidă cu <code className="font-mono-num text-[12.5px]">/</code>, buton <code className="font-mono-num text-[12.5px]">Curăță</code> și aplicare într-un click în Generator.
            </li>
          </ul>
        </div>

        {/* Step 16: Arhivă, PWA & Disclaimer */}
        <div
          id="despre-json"
          className="pt-5 space-y-3 scroll-mt-[146px] md:scroll-mt-[168px] lg:scroll-mt-[204px] 2xl:scroll-mt-[168px]"
        >
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Database className="w-4 h-4 text-amber-500 shrink-0" />
            <span>16. Arhivă, PWA Offline, Confort Vizual &amp; Notă statistică</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Tab-ul Arhivă (<code className="font-mono-num text-[12.5px]">JsonTab.tsx</code>) &amp; Sursă date:</strong> citește prioritar din <code className="font-mono-num text-[12.5px]">eurojackpot-registru.ai.studio/api/draws.json</code> (cu fallback automat pe GitHub și pe <code className="font-mono-num text-[12.5px]">/draws.json</code> local + cache offline). Include butonul <strong className="text-slate-900 dark:text-white">Actualizează pe Registru</strong> (link direct către pagina unde adaugi extragerile noi), adăugare manuală cu previzualizare card, statistici integritate și detecție duplicate, import <code className="font-mono-num text-[12.5px]">.json</code> validat, export <code className="font-mono-num text-[12.5px]">JSON</code> / <code className="font-mono-num text-[12.5px]">CSV (Excel)</code>, copiere și previzualizare compactă JSON.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Confort vizual cross-device:</strong> toate selecțiile native păstrează meniul sistemului cu săgeată <code className="font-mono-num text-[12.5px]">ChevronDown</code> uniformă și spațiere echilibrată, panourile sticky pe desktop sunt aliniate stabil la <code className="font-mono-num text-[12.5px]">lg:top-[136px]</code>, iar barele de scroll <code className="font-mono-num text-[12.5px]">.thin-scrollbar</code> se sincronizează automat cu tema deschisă sau întunecată.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">PWA Offline-First (<code className="font-mono-num text-[12.5px]">vite-plugin-pwa</code> + Workbox):</strong> aplicația poate fi instalată nativ pe telefon sau desktop și funcționează fără conexiune (extragerile, filtrele, Generatorul, listele salvate și tema rămân în memoria locală). Service Worker-ul se înregistrează automat <strong>exclusiv în build-ul de producție</strong> (<code className="font-mono-num text-[12.5px]">devOptions: enabled: false</code>), iar în dezvoltare eventualii worker-i vechi sunt eliminați automat pentru a preveni cache-ul învechit.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Actualizare automată a arhivei:</strong> istoricul inclus este validat prin <code className="font-mono-num text-[12.5px]">validate_draws.py</code>, actualizat manual prin <strong>eurojackpot-registru.ai.studio</strong> și periodic din <code className="font-mono-num text-[12.5px]">eurojackpot.com</code> prin <code className="font-mono-num text-[12.5px]">scraper.py</code> (Playwright) și GitHub Actions (marți și vineri), urmat de publicare automată pe GitHub Pages.
            </li>
          </ul>
          <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-amber-900 dark:text-amber-200 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Notă statistică:</strong> analizele din această aplicație au scop strict statistic și explorator. Extragerile Eurojackpot sunt evenimente aleatorii independente, șansa fiecărui bilet individual rămâne <strong className="font-mono-num">1 / 139.838.160</strong> pentru marele premiu, iar tiparele istorice sau amprentele <code className="font-mono-num">L1</code> nu garantează rezultate viitoare.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
