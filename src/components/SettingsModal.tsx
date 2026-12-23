import React, { useEffect } from 'react';
import {
  LayoutGrid,
  Moon,
  Pin,
  PinOff,
  Rows3,
  Settings,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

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

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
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
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isRulerMode = extrageriViewMode === 'ruler';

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
      <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#22304a] flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] inline-flex items-center justify-center text-blue-600 dark:text-sky-400 shrink-0">
              <Settings className="w-4 h-4" />
            </span>
            <h2
              id="settings-modal-title"
              className="font-display font-bold text-base text-slate-900 dark:text-white truncate"
            >
              Setări aplicație
            </h2>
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

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto thin-scrollbar">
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

          <div className="border-t border-slate-200/80 dark:border-[#22304a]" />

          {/* Theme */}
          <div className="space-y-2">
            <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
              Temă aspect
            </p>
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
            <div className="min-w-0 inline-flex items-center gap-2">
              {fixMode ? (
                <Pin className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              ) : (
                <PinOff className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              )}
              <div>
                <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                  Mod Fix (coloane &amp; L4 exact)
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  {fixMode ? 'Activ — filtrează exact pe poziție.' : 'Oprit — căutare aleatorie.'}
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

          {/* Zoom Mode */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 inline-flex items-center gap-2">
              {zoomOn ? (
                <ZoomIn className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              ) : (
                <ZoomOut className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              )}
              <div>
                <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                  Zoom pe mobil
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  {zoomOn ? 'Activ — permite mărirea cu două degete.' : 'Blocat la scara minimă (1.0).'}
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

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#0f1729]/70 flex items-center justify-between gap-3">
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
