import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Columns2,
  Database,
  FlaskConical,
  Grid3X3,
  LayoutGrid,
  Monitor,
  Moon,
  Pin,
  PinOff,
  Rows3,
  Settings,
  Sparkles,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { TabId } from '../types/eurojackpot';

export type ExtrageriViewMode = 'full' | 'ruler';
export type RulerType = 'standard' | 'split';
export type RulerNumbersMode =
  | 'off'
  | 'compact'
  | 'halves'
  | 'halves_pi'
  | 'matrix_ip'
  | 'matrix_ip_gaps'
  | 'matrix_ip_g5'
  | 'matrix_ip_g5_mid'
  | 'matrix_ip_g5_mid40';
export type RulerMatrixCells = 'dots' | 'numbers';
export type RulerEliminatedMode = 'click' | 'always';

type SettingsTabId = 'ecran' | TabId;

interface SettingsTabDef {
  id: SettingsTabId;
  label: string;
  title: string;
  description: string;
  Icon: React.FC<{ className?: string }>;
}

const SETTINGS_TABS: SettingsTabDef[] = [
  {
    id: 'ecran',
    label: 'Ecran',
    title: 'Setări globale · Ecran',
    description: 'Tema vizuală și controalele rapide din bara de sus, valabile în toată aplicația.',
    Icon: Monitor,
  },
  {
    id: 'extrageri',
    label: 'Extrageri',
    title: 'Setări tab · Extrageri',
    description: 'Mod de afișare (Complet / Riglă), rând sticky, bare pe orizontală și snap pe mobil.',
    Icon: CalendarDays,
  },
  {
    id: 'comparatie',
    label: 'Compară',
    title: 'Setări tab · Compară',
    description: 'Comparația extragerilor și regulilor aplicate direct în pagină.',
    Icon: Columns2,
  },
  {
    id: 'generator',
    label: 'Generator',
    title: 'Setări tab · Generator',
    description: 'Generare de variante, reguli active, verificare live și jurnal de simulare.',
    Icon: Sparkles,
  },
  {
    id: 'matrice',
    label: 'Matrice',
    title: 'Setări tab · Matrice',
    description: 'Hartă de frecvențe, selecții pentru numere, Euro și cifre L4.',
    Icon: Grid3X3,
  },
  {
    id: 'backtest',
    label: 'Backtest',
    title: 'Setări tab · Backtest',
    description: 'Testare istorică a regulilor și jurnalul pașilor de simulare.',
    Icon: FlaskConical,
  },
  {
    id: 'despre',
    label: 'Despre',
    title: 'Setări tab · Despre',
    description: 'Ghid de utilizare, reguli și explicații despre indicatori.',
    Icon: BookOpen,
  },
  {
    id: 'json',
    label: 'Arhivă',
    title: 'Setări tab · Arhivă',
    description: 'Administrarea bazei de date locale, import, export și actualizare.',
    Icon: Database,
  },
];

const EMPTY_TAB_NOTES: Record<Exclude<TabId, 'extrageri'>, string> = {
  comparatie:
    'Tabul Compară nu are momentan opțiuni suplimentare aici. Controalele de selecție și regulile Fix se ajustează direct în pagină.',
  reconstructie:
    'Tabul Reconstrucție nu are momentan opțiuni suplimentare aici. Distanțele L2, preseturile și filtrele opționale (B Σ, VA Σ, L1 Σ, L3 Σ) se setează direct în pagină.',
  generator:
    'Tabul Generator nu are momentan opțiuni suplimentare aici. Filtrele, modul de afișare (Detaliat / Doar nr.) și ținta de simulare sunt direct în tab.',
  matrice:
    'Tabul Matrice nu are momentan opțiuni suplimentare aici. Selecțiile de numere, Euro și cifre L4 se fac direct din grilă.',
  backtest:
    'Tabul Backtest nu are momentan opțiuni suplimentare aici. Fereastra istorică, biletele pe extragere și jurnalul se setează direct în tab.',
  despre:
    'Tabul Despre conține ghidul și explicațiile aplicației și nu necesită setări separate de afișare.',
  json:
    'Tabul Arhivă nu are momentan opțiuni suplimentare aici. Reîncărcarea, importul și adăugarea de extrageri se fac direct în pagină.',
};

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeAppTab?: TabId;
  extrageriViewMode: ExtrageriViewMode;
  onChangeExtrageriViewMode: (mode: ExtrageriViewMode) => void;
  rulerType: RulerType;
  onChangeRulerType: (type: RulerType) => void;
  rulerShowMidline: boolean;
  onToggleRulerMidline: () => void;
  rulerNumbersMode: RulerNumbersMode;
  onChangeRulerNumbersMode: (mode: RulerNumbersMode) => void;
  rulerMatrixCells: RulerMatrixCells;
  onChangeRulerMatrixCells: (mode: RulerMatrixCells) => void;
  rulerEliminatedMode: RulerEliminatedMode;
  onChangeRulerEliminatedMode: (mode: RulerEliminatedMode) => void;
  rulerShowPI: boolean;
  onToggleRulerPI: () => void;
  stickyMainNumbers: boolean;
  onToggleStickyMainNumbers: () => void;
  hideBarsLandscape: boolean;
  onToggleHideBarsLandscape: () => void;
  mobileSnap: boolean;
  onToggleMobileSnap: () => void;
  theme: 'dark' | 'light';
  onChangeTheme: (theme: 'dark' | 'light') => void;
  fixMode: boolean;
  onToggleFixMode: () => void;
  zoomOn: boolean;
  onToggleZoom: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  activeAppTab,
  extrageriViewMode,
  onChangeExtrageriViewMode,
  rulerType,
  onChangeRulerType,
  rulerShowMidline,
  onToggleRulerMidline,
  rulerNumbersMode,
  onChangeRulerNumbersMode,
  rulerMatrixCells,
  onChangeRulerMatrixCells,
  rulerEliminatedMode,
  onChangeRulerEliminatedMode,
  rulerShowPI,
  onToggleRulerPI,
  stickyMainNumbers,
  onToggleStickyMainNumbers,
  hideBarsLandscape,
  onToggleHideBarsLandscape,
  mobileSnap,
  onToggleMobileSnap,
  theme,
  onChangeTheme,
  fixMode,
  onToggleFixMode,
  zoomOn,
  onToggleZoom,
}) => {
  const [selectedTab, setSelectedTab] = useState<SettingsTabId>(activeAppTab ?? 'ecran');
  const tabBtnRefs = useRef<Partial<Record<SettingsTabId, HTMLButtonElement | null>>>({});
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const prevIsOpenRef = useRef(false);

  // Sync to the currently active app tab each time the modal opens
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      const initialTab: SettingsTabId = activeAppTab ?? 'ecran';
      setSelectedTab(initialTab);
      requestAnimationFrame(() => {
        tabBtnRefs.current[initialTab]?.scrollIntoView({
          behavior: 'auto',
          inline: 'center',
          block: 'nearest',
        });
      });
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, activeAppTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSelectSettingsTab = (tabId: SettingsTabId) => {
    setSelectedTab(tabId);
    bodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    tabBtnRefs.current[tabId]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  if (!isOpen) return null;

  const isRulerMode = extrageriViewMode === 'ruler';
  const currentTabDef =
    SETTINGS_TABS.find((t) => t.id === selectedTab) ?? SETTINGS_TABS[0];
  const CurrentTabIcon = currentTabDef.Icon;

  const segBtnCls = (active: boolean) =>
    `flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
      active
        ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-200'
        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-[#26354f] dark:bg-[#1a253a] dark:text-slate-300 dark:hover:bg-[#22304a]'
    }`;

  const switchTrackCls = (on: boolean) =>
    `relative inline-flex h-[26px] w-[48px] shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
      on
        ? 'border-sky-500 bg-sky-500 dark:border-sky-400 dark:bg-sky-400'
        : 'border-slate-300 bg-slate-200 dark:border-[#334669] dark:bg-[#1b273d]'
    }`;

  const switchThumbCls = (on: boolean) =>
    `inline-block h-[20px] w-[20px] rounded-full bg-white shadow-xs transition-transform ${
      on ? 'translate-x-[24px]' : 'translate-x-[2px]'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[88vh] min-h-[420px] flex flex-col rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#22304a] flex items-center justify-between gap-2 shrink-0">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] inline-flex items-center justify-center text-blue-600 dark:text-sky-400 shrink-0">
              <Settings className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="settings-modal-title"
                className="font-display font-bold text-base leading-tight text-slate-900 dark:text-white truncate"
              >
                Setări aplicație
              </h2>
              <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Modifici tabul: <span className="font-semibold text-sky-700 dark:text-sky-300">{currentTabDef.label}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide setările"
            className="min-h-[34px] min-w-[34px] rounded-lg inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 dark:bg-[#1b273d] dark:hover:bg-[#243451] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Horizontal Scrollable Tab Bar */}
        <div className="border-b border-slate-200 dark:border-[#22304a] bg-slate-50/80 dark:bg-[#0f1729]/80 shrink-0">
          <div
            role="tablist"
            aria-label="Taburi setări"
            className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar touch-scroll-x overscroll-x-contain"
          >
            {SETTINGS_TABS.map(({ id, label, Icon }) => {
              const isSelected = selectedTab === id;
              const isCurrentAppTab = activeAppTab === id;
              const hasConfigurableOptions = id === 'ecran' || id === 'extrageri';
              return (
                <button
                  key={id}
                  ref={(el) => {
                    tabBtnRefs.current[id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`settings-tab-${id}`}
                  aria-selected={isSelected}
                  aria-controls={`settings-panel-${id}`}
                  onClick={() => handleSelectSettingsTab(id)}
                  className={`relative min-h-[34px] px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50 text-sky-800 shadow-xs dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-200'
                      : hasConfigurableOptions
                        ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#26354f] dark:bg-[#1a253a] dark:text-slate-200 dark:hover:bg-[#22304a]'
                        : 'border-slate-200/80 bg-white/60 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:border-[#22304a] dark:bg-[#141f33] dark:text-slate-400 dark:hover:bg-[#1f2d47] dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {isCurrentAppTab && (
                    <span
                      title="Tabul deschis acum în aplicație"
                      aria-label="(tabul activ)"
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          role="tabpanel"
          id={`settings-panel-${selectedTab}`}
          aria-labelledby={`settings-tab-${selectedTab}`}
          className="flex-1 p-4 space-y-4 overflow-y-auto thin-scrollbar"
        >
          {/* Active Settings Tab Context Banner */}
          <div className="rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/75 dark:bg-[#0f1729]/65 px-3 py-2.5 flex items-start gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-white dark:bg-[#1a253a] border border-slate-200 dark:border-[#26354f] inline-flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 mt-0.5">
              <CurrentTabIcon className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                  {currentTabDef.title}
                </p>
                {activeAppTab === selectedTab && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    Activ acum
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {currentTabDef.description}
              </p>
            </div>
          </div>

          {/* ECRAN TAB (Global Theme + Top Bar Buttons) */}
          {selectedTab === 'ecran' && (
            <div className="space-y-4">
              {/* Theme */}
              <div className="space-y-2">
                <div>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Temă aspect
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Sincronizată cu butonul Lună/Soare din bara de sus.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={theme === 'dark'}
                    onClick={() => onChangeTheme('dark')}
                    className={segBtnCls(theme === 'dark')}
                  >
                    <Moon className="w-3.5 h-3.5 shrink-0" />
                    <span>Întunecat</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={theme === 'light'}
                    onClick={() => onChangeTheme('light')}
                    className={segBtnCls(theme === 'light')}
                  >
                    <Sun className="w-3.5 h-3.5 shrink-0" />
                    <span>Luminos</span>
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-200/80 dark:border-[#22304a]" />

              {/* Fix Mode */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 inline-flex items-start gap-2.5">
                  <span className="mt-0.5 shrink-0">
                    {fixMode ? (
                      <Pin className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <PinOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                      Mod Fix (coloane &amp; L4 exact)
                    </p>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {fixMode
                        ? 'Activ — filtrează exact pe poziție (butonul Fix ON din antet).'
                        : 'Oprit — căutare aleatorie (butonul Fix OFF din antet).'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fixMode}
                  aria-label="Mod Fix"
                  onClick={onToggleFixMode}
                  className={switchTrackCls(fixMode)}
                >
                  <span className={switchThumbCls(fixMode)} />
                </button>
              </div>

              <div className="border-t border-slate-200/80 dark:border-[#22304a]" />

              {/* Zoom Mode */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 inline-flex items-start gap-2.5">
                  <span className="mt-0.5 shrink-0">
                    {zoomOn ? (
                      <ZoomIn className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    ) : (
                      <ZoomOut className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                      Zoom pe mobil
                    </p>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {zoomOn
                        ? 'Activ — permite mărirea cu două degete.'
                        : 'Blocat la scara minimă (1.0).'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={zoomOn}
                  aria-label="Zoom pe mobil"
                  onClick={onToggleZoom}
                  className={switchTrackCls(zoomOn)}
                >
                  <span className={switchThumbCls(zoomOn)} />
                </button>
              </div>
            </div>
          )}

          {/* EXTRAGERI TAB */}
          {selectedTab === 'extrageri' && (
            <div className="space-y-4">
              {/* Extrageri View Mode */}
              <div className="space-y-2">
                <div>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Afișare panou Extrageri
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Alege între biletele complete sau doar riglele 1–50 aliniate una sub alta.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={extrageriViewMode === 'full'}
                    onClick={() => onChangeExtrageriViewMode('full')}
                    className={segBtnCls(extrageriViewMode === 'full')}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span>Complet</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={extrageriViewMode === 'ruler'}
                    onClick={() => onChangeExtrageriViewMode('ruler')}
                    className={segBtnCls(extrageriViewMode === 'ruler')}
                  >
                    <Rows3 className="w-3.5 h-3.5 shrink-0" />
                    <span>Doar riglă</span>
                  </button>
                </div>
              </div>

              {/* Full Mode Options */}
              {!isRulerMode && (
                <div className="rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#0f1729]/65 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                        Numere extragere sticky (5 + E1 E2)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {stickyMainNumbers
                          ? 'Activ — rândul B rămâne fixat sus când derulezi biletul.'
                          : 'Oprit — rândul B derulează normal împreună cu restul biletului.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={stickyMainNumbers}
                      aria-label="Numere extragere sticky"
                      onClick={onToggleStickyMainNumbers}
                      className={switchTrackCls(stickyMainNumbers)}
                    >
                      <span className={switchThumbCls(stickyMainNumbers)} />
                    </button>
                  </div>
                </div>
              )}

              {/* Ruler Mode Options */}
              {isRulerMode && (
                <div className="rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/70 dark:bg-[#0f1729]/65 p-3 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Opțiuni mod „Doar riglă”
                  </p>

                  <div className="space-y-2">
                    <div>
                      <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                        Tip riglă
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rulerType === 'split'
                          ? 'Două rigle pe același rând (1–25 | 26–50), cu golurile interne la mijloc (ex. 3│6).'
                          : 'O singură riglă 1–50 cu golurile stânga/dreapta pe margini.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={rulerType === 'standard'}
                        onClick={() => onChangeRulerType('standard')}
                        className={`${segBtnCls(rulerType === 'standard')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Standard (1–50)
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerType === 'split'}
                        onClick={() => onChangeRulerType('split')}
                        className={`${segBtnCls(rulerType === 'split')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        2 grupe (1–25 | 26–50)
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-slate-200/75 dark:border-[#22304a]" />

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                        Linie mijloc (1–25 | 26–50)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Marcaj vertical discret la jumătatea riglei.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={rulerShowMidline}
                      aria-label="Linie mijloc pe riglă"
                      onClick={onToggleRulerMidline}
                      className={switchTrackCls(rulerShowMidline)}
                    >
                      <span className={switchThumbCls(rulerShowMidline)} />
                    </button>
                  </div>

                  <div className="border-t border-slate-200/75 dark:border-[#22304a]" />

                  <div className="space-y-2">
                    <div>
                      <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                        Numere afișate la rigle
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rulerNumbersMode === 'matrix_ip_g5_mid40'
                          ? 'Ascunde încă 20 de numere (40 total) și păstrează doar cele 10 centre (3, 8, 13, 18, 23 | 28, 33, 38, 43, 48). Rândurile G3 și G5 aprind ca pătrățel 0 orice bilă ascunsă.'
                          : rulerNumbersMode === 'matrix_ip_g5_mid'
                            ? 'Ascunde cele 20 de numere de pe separatoare (1, 5, 6, 10…50) și repartizează aerisit cele 30 rămase. Bilele de pe separatoare apar evidențiate ca pătrățel 0 în G5.'
                            : rulerNumbersMode === 'matrix_ip_g5'
                              ? 'Matricea I/P + rândul G5 cu distanțele la fiecare separator de 5 (exact ca la 1, 25|26 și 50). Valorile 0 sunt marcate în pătrățel luminos.'
                              : rulerNumbersMode === 'matrix_ip_gaps'
                                ? 'Matricea I/P completă + rândul G cu golurile marginale (←X, până la 25, de la 26, Y→) și pașii dintre bile consecutive.'
                                : rulerNumbersMode === 'matrix_ip'
                                  ? 'Grilă fixă 1–50 pe 2 rânduri consecutive (I sus, P jos): fiecare bilă stă exact în coloana ei. Ideal pe telefon rotit.'
                                  : rulerNumbersMode === 'halves_pi'
                                    ? 'Respectă jumătățile 1–25 | 26–50 și separă fiecare jumătate pe două rânduri: P (Pare) și I (Impare).'
                                    : rulerNumbersMode === 'halves'
                                      ? 'Împarte numerele exact de o parte și de alta a liniei de mijloc (1–25 | 26–50), cu e1 e2 în dreapta.'
                                      : rulerNumbersMode === 'compact'
                                        ? 'Afișează toate bilele 5+2 centrate sub fiecare riglă.'
                                        : 'Afișează doar riglele. (Tap pe #ID-ul activ sau dublu-click deschide biletul complet.)'}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'off'}
                        onClick={() => onChangeRulerNumbersMode('off')}
                        className={`${segBtnCls(rulerNumbersMode === 'off')} px-2 text-[11.5px]`}
                      >
                        Oprit
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'compact'}
                        onClick={() => onChangeRulerNumbersMode('compact')}
                        className={`${segBtnCls(rulerNumbersMode === 'compact')} px-2 text-[11.5px]`}
                      >
                        Compact
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'halves'}
                        onClick={() => onChangeRulerNumbersMode('halves')}
                        className={`${segBtnCls(rulerNumbersMode === 'halves')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Pe jumătăți
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'halves_pi'}
                        onClick={() => onChangeRulerNumbersMode('halves_pi')}
                        className={`${segBtnCls(rulerNumbersMode === 'halves_pi')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Jum. + P/I
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'matrix_ip'}
                        onClick={() => onChangeRulerNumbersMode('matrix_ip')}
                        className={`${segBtnCls(rulerNumbersMode === 'matrix_ip')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Matrice I/P
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'matrix_ip_gaps'}
                        onClick={() => onChangeRulerNumbersMode('matrix_ip_gaps')}
                        className={`${segBtnCls(rulerNumbersMode === 'matrix_ip_gaps')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Matrice + Goluri
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'matrix_ip_g5'}
                        onClick={() => onChangeRulerNumbersMode('matrix_ip_g5')}
                        className={`${segBtnCls(rulerNumbersMode === 'matrix_ip_g5')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Matrice + G5
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'matrix_ip_g5_mid'}
                        onClick={() => onChangeRulerNumbersMode('matrix_ip_g5_mid')}
                        className={`${segBtnCls(rulerNumbersMode === 'matrix_ip_g5_mid')} px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Matrice −20
                      </button>
                      <button
                        type="button"
                        aria-pressed={rulerNumbersMode === 'matrix_ip_g5_mid40'}
                        onClick={() => onChangeRulerNumbersMode('matrix_ip_g5_mid40')}
                        className={`${segBtnCls(rulerNumbersMode === 'matrix_ip_g5_mid40')} col-span-2 px-2 text-[11.5px] whitespace-nowrap`}
                      >
                        Matrice −40 (doar cele 10 centre + G3/G5)
                      </button>
                    </div>
                  </div>

                  {(rulerNumbersMode === 'matrix_ip' ||
                    rulerNumbersMode === 'matrix_ip_gaps' ||
                    rulerNumbersMode === 'matrix_ip_g5' ||
                    rulerNumbersMode === 'matrix_ip_g5_mid' ||
                    rulerNumbersMode === 'matrix_ip_g5_mid40') && (
                    <>
                      <div className="border-t border-slate-200/75 dark:border-[#22304a]" />
                      <div className="space-y-2">
                        <div>
                          <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                            Celule goale în matrice
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {rulerMatrixCells === 'numbers'
                              ? 'Afișează discret toate numerele (I sus, P jos) pe poziția lor și evidențiază doar bilele ieșite.'
                              : 'Afișează puncte discrete în locurile goale pentru citire rapidă a tiparelor.'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-pressed={rulerMatrixCells === 'dots'}
                            onClick={() => onChangeRulerMatrixCells('dots')}
                            className={`${segBtnCls(rulerMatrixCells === 'dots')} px-2 text-[11.5px] whitespace-nowrap`}
                          >
                            Puncte
                          </button>
                          <button
                            type="button"
                            aria-pressed={rulerMatrixCells === 'numbers'}
                            onClick={() => onChangeRulerMatrixCells('numbers')}
                            className={`${segBtnCls(rulerMatrixCells === 'numbers')} px-2 text-[11.5px] whitespace-nowrap`}
                          >
                            Toate numerele
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {(rulerNumbersMode === 'matrix_ip_g5' ||
                    rulerNumbersMode === 'matrix_ip_g5_mid' ||
                    rulerNumbersMode === 'matrix_ip_g5_mid40') && (
                    <>
                      <div className="border-t border-slate-200/75 dark:border-[#22304a]" />
                      <div className="space-y-2">
                        <div>
                          <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                            Liste eliminate (G3 / G5)
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {rulerEliminatedMode === 'always'
                              ? 'Afișează permanent pe fiecare extragere lista completă de 20 (G5) sau 40 (G3 + G5) numere eliminate.'
                              : 'Rânduri compacte: deschizi lista completă doar când apeși pe G3 sau G5.'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-pressed={rulerEliminatedMode === 'click'}
                            onClick={() => onChangeRulerEliminatedMode('click')}
                            className={`${segBtnCls(rulerEliminatedMode === 'click')} px-2 text-[11.5px] whitespace-nowrap`}
                          >
                            La click
                          </button>
                          <button
                            type="button"
                            aria-pressed={rulerEliminatedMode === 'always'}
                            onClick={() => onChangeRulerEliminatedMode('always')}
                            className={`${segBtnCls(rulerEliminatedMode === 'always')} px-2 text-[11.5px] whitespace-nowrap`}
                          >
                            Mereu afișate
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {rulerNumbersMode !== 'off' && (
                    <>
                      <div className="border-t border-slate-200/75 dark:border-[#22304a]" />
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                            Arată raportul P/I (ex. 4P·1I)
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Afișat compact sub marginea stângă, clicabil pentru filtrare.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={rulerShowPI}
                          aria-label="Arată raportul pare impare la rigle"
                          onClick={onToggleRulerPI}
                          className={switchTrackCls(rulerShowPI)}
                        >
                          <span className={switchThumbCls(rulerShowPI)} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="border-t border-slate-200/80 dark:border-[#22304a]" />

              {/* Landscape Hide Bars */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Ascunde barele pe orizontală
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Când rotești telefonul, ascunde barele Istoric și Filtre/Selecție pentru mai multe extrageri pe ecran.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hideBarsLandscape}
                  aria-label="Ascunde barele pe telefon rotit"
                  onClick={onToggleHideBarsLandscape}
                  className={switchTrackCls(hideBarsLandscape)}
                >
                  <span className={switchThumbCls(hideBarsLandscape)} />
                </button>
              </div>

              <div className="border-t border-slate-200/80 dark:border-[#22304a]" />

              {/* Mobile Scroll Snap */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Snap automat pe mobil
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {isRulerMode
                      ? 'Snap fin: lipește rândul cel mai apropiat exact sub bara de filtre, fără să blocheze derularea.'
                      : 'Aliniază fiecare bilet complet exact sub bara de filtre la oprirea derulării.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mobileSnap}
                  aria-label="Snap automat pe mobil"
                  onClick={onToggleMobileSnap}
                  className={switchTrackCls(mobileSnap)}
                >
                  <span className={switchThumbCls(mobileSnap)} />
                </button>
              </div>
            </div>
          )}

          {/* OTHER TABS (Clean informational panel) */}
          {selectedTab !== 'ecran' && selectedTab !== 'extrageri' && (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#2c3d5c] bg-slate-50/50 dark:bg-[#0f1729]/45 p-5 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1a253a] border border-slate-200 dark:border-[#26354f] inline-flex items-center justify-center text-slate-400 dark:text-slate-500 mx-auto">
                <CurrentTabIcon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                  Nicio setare separată încă
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  {EMPTY_TAB_NOTES[selectedTab]}
                </p>
              </div>
              <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSelectSettingsTab('ecran')}
                  className="min-h-[34px] px-3 rounded-lg border border-sky-500/40 bg-sky-50 hover:bg-sky-100 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 dark:text-sky-200 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Setări Ecran</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSettingsTab('extrageri')}
                  className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 dark:border-[#26354f] dark:bg-[#1a253a] dark:hover:bg-[#22304a] dark:text-slate-200 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Setări Extrageri</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#0f1729]/70 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Preferințele se salvează automat local.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[12.5px] font-bold transition-colors cursor-pointer shrink-0"
          >
            Gata
          </button>
        </div>
      </div>
    </div>
  );
};
