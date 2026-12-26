import React, { useEffect } from 'react';
import { Info, X } from 'lucide-react';
import type { Draw, ParityCategory } from '../types/eurojackpot';
import {
  getDrawMetrics,
  getLine3Transition,
  getMarginalStartDigit,
  PARITY_META,
} from '../utils/eurojackpotMath';

export type DrawLabelInfoTopic =
  | 'pi'
  | 'halves'
  | 'culori'
  | 'category'
  | 'l1'
  | 'l2'
  | 'l3'
  | 'ruler'
  | 'sum'
  | 'unique'
  | 'l4'
  | 'bDigitSum';

export interface DrawLabelInfoPayload {
  topic: DrawLabelInfoTopic;
  draw: Draw;
  drawNumber?: number;
  category?: ParityCategory;
  line?: 'L1' | 'L2' | 'L3';
}

interface DrawLabelInfoModalProps {
  payload: DrawLabelInfoPayload | null;
  onClose: () => void;
}

const CATEGORY_ORDER: ParityCategory[] = ['PP', 'PI', 'IP', 'II'];

const CATEGORY_EXPLAIN: Record<ParityCategory, { title: string; rule: string; example: string }> = {
  PP: {
    title: 'PP — Par–Par (Albastru)',
    rule: 'Ambele cifre (cu 0 în față pentru 1–9) sunt pare.',
    example: '02, 04, 20, 26, 40, 48',
  },
  PI: {
    title: 'PI — Par–Impar (Verde)',
    rule: 'Prima cifră este pară, a doua cifră este impară.',
    example: '01, 07, 23, 27, 45, 49',
  },
  IP: {
    title: 'IP — Impar–Par (Mov)',
    rule: 'Prima cifră este impară, a doua cifră este pară.',
    example: '10, 14, 30, 36, 50',
  },
  II: {
    title: 'II — Impar–Impar (Roșu)',
    rule: 'Ambele cifre sunt impare.',
    example: '11, 15, 17, 33, 39',
  },
};

function fmtTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export const DrawLabelInfoModal: React.FC<DrawLabelInfoModalProps> = ({
  payload,
  onClose,
}) => {
  useEffect(() => {
    if (!payload) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, onClose]);

  if (!payload) return null;

  const { topic, draw, drawNumber, category, line = 'L1' } = payload;
  const m = getDrawMetrics(draw);
  const sortedMain = [...draw.mainNumbers].sort((a, b) => a - b);
  const leftGap = sortedMain.length > 0 ? sortedMain[0] - 1 : 0;
  const rightGap = sortedMain.length === 5 ? 50 - sortedMain[4] : 0;
  const marginBalance = Math.abs(leftGap - rightGap);
  const span = sortedMain.length === 5 ? sortedMain[4] - sortedMain[0] : 0;
  const gaps = sortedMain.slice(1).map((n, i) => n - sortedMain[i]);
  const l2Min = gaps.length > 0 ? Math.min(...gaps) : 0;
  const l2Max = gaps.length > 0 ? Math.max(...gaps) : 0;
  const consecPairs = gaps.filter((g) => g === 1).length;

  const euroL2 =
    draw.euroNumbers.length === 2
      ? Math.abs(draw.euroNumbers[1] - draw.euroNumbers[0])
      : null;
  const euroL3 =
    draw.euroNumbers.length === 2
      ? getLine3Transition(draw.euroNumbers[0], draw.euroNumbers[1])
      : null;

  const lineValues = line === 'L1' ? m.line1 : line === 'L2' ? m.line2 : m.line3;
  const lineSum = lineValues.reduce((acc, v) => acc + v, 0);
  const lineUniqVals = Array.from(new Set(lineValues)).sort((a, b) => a - b);
  const lineTone =
    line === 'L1'
      ? {
          badge: 'bg-violet-600 text-white',
          panel:
            'border-violet-300/80 bg-violet-50/70 dark:border-violet-700/60 dark:bg-violet-950/30',
        }
      : line === 'L2'
        ? {
            badge: 'bg-blue-600 text-white',
            panel:
              'border-blue-300/80 bg-blue-50/70 dark:border-blue-700/60 dark:bg-blue-950/30',
          }
        : {
            badge: 'bg-orange-600 text-white',
            panel:
              'border-orange-300/80 bg-orange-50/70 dark:border-orange-700/60 dark:bg-orange-950/30',
          };

  const renderContent = () => {
    switch (topic) {
      case 'pi': {
        const evenNums = sortedMain.filter((n) => n % 2 === 0);
        const oddNums = sortedMain.filter((n) => n % 2 !== 0);
        return {
          title: 'Paritate P / I',
          badge: `${m.p}P · ${m.i}I`,
          badgeCls: 'bg-sky-600 text-white',
          summary:
            'Arată câte dintre cele 5 numere principale sunt pare (P) și câte sunt impare (I). Este un indicator de echilibru: combinațiile frecvente sunt de regulă 2P·3I sau 3P·2I.',
          formula: 'P = numere divizibile cu 2 · I = numere impare (P + I = 5)',
          details: (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-semibold text-slate-500 dark:text-slate-400">
                  Pare (P): <strong className="text-slate-900 dark:text-white">{m.p}</strong>
                </div>
                <div className="mt-1 font-mono-num font-bold text-sky-700 dark:text-sky-300">
                  {evenNums.length > 0 ? evenNums.join(', ') : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-semibold text-slate-500 dark:text-slate-400">
                  Impare (I): <strong className="text-slate-900 dark:text-white">{m.i}</strong>
                </div>
                <div className="mt-1 font-mono-num font-bold text-indigo-700 dark:text-indigo-300">
                  {oddNums.length > 0 ? oddNums.join(', ') : '—'}
                </div>
              </div>
            </div>
          ),
        };
      }

      case 'halves': {
        const lowNums = sortedMain.filter((n) => n <= 25);
        const highNums = sortedMain.filter((n) => n > 25);
        return {
          title: 'Jumătăți 1–25 / 26–50',
          badge: `1–25:${m.lowCount} · 26–50:${m.highCount}`,
          badgeCls: 'bg-indigo-600 text-white',
          summary:
            'Împarte cele 50 de bile în două zone egale: zona joasă (1–25) și zona înaltă (26–50). Arată cum s-a distribuit extragerea pe întreg intervalul.',
          formula: 'Joase = bile ∈ [1, 25] · Înalte = bile ∈ [26, 50]',
          details: (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-semibold text-slate-500 dark:text-slate-400">
                  Zona 1–25: <strong className="text-slate-900 dark:text-white">{m.lowCount}</strong>
                </div>
                <div className="mt-1 font-mono-num font-bold text-indigo-700 dark:text-indigo-300">
                  {lowNums.length > 0 ? lowNums.join(', ') : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-semibold text-slate-500 dark:text-slate-400">
                  Zona 26–50: <strong className="text-slate-900 dark:text-white">{m.highCount}</strong>
                </div>
                <div className="mt-1 font-mono-num font-bold text-blue-700 dark:text-blue-300">
                  {highNums.length > 0 ? highNums.join(', ') : '—'}
                </div>
              </div>
            </div>
          ),
        };
      }

      case 'culori': {
        const countsMap: Record<ParityCategory, number> = {
          PP: m.pp,
          PI: m.pi,
          IP: m.ip,
          II: m.ii,
        };
        return {
          title: 'Diversitate cromatică (Culori)',
          badge: `Culori ${m.culori}/4`,
          badgeCls: 'bg-blue-600 text-white',
          summary:
            'Numără câte tipuri distincte de paritate a cifrelor (PP, PI, IP, II) apar în cele 5 numere principale. Valoarea poate fi între 1/4 (toate numerele au aceeași culoare) și 4/4 (toate cele patru culori sunt prezente).',
          formula: 'Culori = număr de categorii distincte din {PP, PI, IP, II} prezente în B1–B5',
          details: (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {CATEGORY_ORDER.map((cat) => {
                const nums = m.mainInfo
                  .map((info, idx) => (info.category === cat ? draw.mainNumbers[idx] : null))
                  .filter((v): v is number => v !== null);
                const cnt = countsMap[cat];
                return (
                  <div
                    key={cat}
                    className={`rounded-xl border p-2.5 ${
                      cnt > 0
                        ? 'border-slate-300 dark:border-[#304364] bg-white dark:bg-[#0f172a]'
                        : 'border-slate-200/70 dark:border-[#22304a] bg-slate-50/60 dark:bg-[#0f172a]/50 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${PARITY_META[cat].dotBgClass}`}
                      />
                      <span>
                        {cnt}
                        {cat}
                      </span>
                    </div>
                    <div className="mt-1 font-mono-num text-slate-600 dark:text-slate-300">
                      {nums.length > 0 ? nums.join(', ') : 'absentă'}
                    </div>
                  </div>
                );
              })}
            </div>
          ),
        };
      }

      case 'category': {
        const cat = category ?? 'PP';
        const meta = CATEGORY_EXPLAIN[cat];
        const matchingNums = m.mainInfo
          .map((info, idx) => (info.category === cat ? draw.mainNumbers[idx] : null))
          .filter((v): v is number => v !== null);
        return {
          title: meta.title,
          badge: `${matchingNums.length}${cat}`,
          badgeCls: PARITY_META[cat].bgClass,
          summary: `${meta.rule} Numerele de o singură cifră (1–9) se citesc cu zero în față (ex.: 2 → 02, 7 → 07).`,
          formula: `Exemple tipice: ${meta.example}`,
          details: (
            <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-3 text-xs space-y-1.5">
              <div className="font-semibold text-slate-600 dark:text-slate-300">
                Bile {cat} în această extragere ({matchingNums.length}):
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono-num">
                {matchingNums.length > 0 ? (
                  matchingNums.map((n) => (
                    <span
                      key={n}
                      className={`px-2 py-0.5 rounded-full font-bold text-[12px] ${PARITY_META[cat].bgClass}`}
                    >
                      {fmtTwoDigits(n)} ({n})
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500">Niciuna</span>
                )}
              </div>
            </div>
          ),
        };
      }

      case 'l1': {
        return {
          title: 'Linia L1 — Diferența dintre cifre',
          badge: 'L1',
          badgeCls: 'bg-violet-600 text-white',
          summary:
            'Pentru fiecare număr se scade a doua cifră din prima (în valoare absolută). Important: numerele de o singură cifră (1–9) păstrează zero în față (ex.: 2 se citește 02, deci |0 − 2| = 2).',
          formula: 'L1 = |c1 − c2| (cu zero în față pentru 1–9)',
          details: (
            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-violet-300/75 dark:border-violet-700/60 bg-violet-50/70 dark:bg-violet-950/30 p-2.5">
                <div className="font-semibold text-violet-900 dark:text-violet-200 mb-1.5">
                  Calcul pentru bilele principale:
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono-num">
                  {m.mainInfo.map((info, idx) => (
                    <span
                      key={`l1m-${idx}`}
                      className="px-2 py-1 rounded-lg bg-white/90 dark:bg-[#131c2e] border border-violet-200 dark:border-violet-800/80 text-slate-800 dark:text-slate-200"
                    >
                      <strong>{fmtTwoDigits(draw.mainNumbers[idx])}</strong>: |{info.c1} − {info.c2}| ={' '}
                      <strong className="text-violet-700 dark:text-violet-300">{info.digitDiff}</strong>
                    </span>
                  ))}
                </div>
              </div>
              {m.euroInfo.length > 0 && (
                <div className="rounded-xl border border-teal-300/75 dark:border-teal-700/60 bg-teal-50/70 dark:bg-teal-950/30 p-2.5">
                  <div className="font-semibold text-teal-900 dark:text-teal-200 mb-1.5">
                    Calcul pentru bilele Euro:
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono-num">
                    {m.euroInfo.map((info, idx) => (
                      <span
                        key={`l1e-${idx}`}
                        className="px-2 py-1 rounded-lg bg-white/90 dark:bg-[#131c2e] border border-teal-200 dark:border-teal-800/80 text-slate-800 dark:text-slate-200"
                      >
                        <strong>{fmtTwoDigits(draw.euroNumbers[idx])}</strong>: |{info.c1} − {info.c2}| ={' '}
                        <strong className="text-teal-700 dark:text-teal-300">{info.digitDiff}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ),
        };
      }

      case 'l2': {
        return {
          title: 'Linia L2 — Distanțe între bile alăturate',
          badge: 'L2',
          badgeCls: 'bg-blue-600 text-white',
          summary:
            'Măsoară pasul numeric dintre fiecare două bile vecine din șirul sortat. Valoarea 1 indică bile consecutive („lipite”, evidențiate cu verde). Suma celor 4 valori L2 este egală cu anvergura B5 − B1.',
          formula: 'L2ᵢ = |nᵢ₊₁ − nᵢ| (pentru 4 perechi principale + 1 pereche Euro)',
          details: (
            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-blue-300/75 dark:border-blue-700/60 bg-blue-50/70 dark:bg-blue-950/30 p-2.5">
                <div className="font-semibold text-blue-900 dark:text-blue-200 mb-1.5">
                  Calcul pentru bilele principale:
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono-num">
                  {m.line2.map((diff, idx) => (
                    <span
                      key={`l2m-${idx}`}
                      className={`px-2 py-1 rounded-lg border ${
                        diff === 1
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-200'
                          : 'bg-white/90 border-blue-200 text-slate-800 dark:bg-[#131c2e] dark:border-blue-800/80 dark:text-slate-200'
                      }`}
                    >
                      |{draw.mainNumbers[idx + 1]} − {draw.mainNumbers[idx]}| ={' '}
                      <strong>{diff}</strong>
                      {diff === 1 ? ' (lipite)' : ''}
                    </span>
                  ))}
                </div>
              </div>
              {euroL2 !== null && (
                <div className="rounded-xl border border-amber-300/75 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 font-mono-num text-amber-900 dark:text-amber-200">
                  Euro: |{draw.euroNumbers[1]} − {draw.euroNumbers[0]}| = <strong>{euroL2}</strong>
                </div>
              )}
            </div>
          ),
        };
      }

      case 'l3': {
        return {
          title: 'Linia L3 — Tranziții între cifre marginale',
          badge: 'L3',
          badgeCls: 'bg-orange-600 text-white',
          summary:
            'Diferența dintre ultima cifră a bilei din stânga și prima cifră a bilei din dreapta. Important: la bila din dreapta NU se pune zero în față (pentru 1–9 se folosește chiar cifra ei, de ex. pentru 9 → 9, iar pentru 15 → 1).',
          formula: 'L3ᵢ = |ultima_cifră(nᵢ) − prima_cifră_fără_zero(nᵢ₊₁)|',
          details: (
            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-orange-300/75 dark:border-orange-700/60 bg-orange-50/70 dark:bg-orange-950/30 p-2.5">
                <div className="font-semibold text-orange-900 dark:text-orange-200 mb-1.5">
                  Calcul pentru bilele principale:
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono-num">
                  {m.line3.map((edge, idx) => {
                    const leftDigit = m.mainInfo[idx].c2;
                    const rightDigit = getMarginalStartDigit(draw.mainNumbers[idx + 1]);
                    return (
                      <span
                        key={`l3m-${idx}`}
                        className="px-2 py-1 rounded-lg bg-white/90 dark:bg-[#131c2e] border border-orange-200 dark:border-orange-800/80 text-slate-800 dark:text-slate-200"
                      >
                        {draw.mainNumbers[idx]} → {draw.mainNumbers[idx + 1]}: |{leftDigit} − {rightDigit}| ={' '}
                        <strong className="text-orange-700 dark:text-orange-300">{edge}</strong>
                      </span>
                    );
                  })}
                </div>
              </div>
              {euroL3 !== null && euroL2 !== null && (
                <div className="rounded-xl border border-amber-300/75 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 font-mono-num text-amber-900 dark:text-amber-200">
                  Euro: |{m.euroInfo[0].c2} − {getMarginalStartDigit(draw.euroNumbers[1])}| ={' '}
                  <strong>{euroL3}</strong>
                  {euroL3 === euroL2
                    ? ' (identic cu L2, nu se afișează duplicat)'
                    : ` (diferă de L2 = ${euroL2}, afișat sub bila Euro)`}
                </div>
              )}
            </div>
          ),
        };
      }

      case 'ruler': {
        return {
          title: 'Riglă 1–50 (Geometria L2)',
          badge: 'L2',
          badgeCls: 'bg-blue-600 text-white',
          summary:
            'Vizualizează poziția celor 5 bile pe intervalul 1–50, golurile lăsate la margini și cel mai mic / mare pas L2 dintre bile.',
          formula: 'Anvergură = B5 − B1 (= ΣL2) · Echilibru = |Gol stânga − Gol dreapta|',
          details: (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-num">
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Anvergură ↔</div>
                <div className="font-bold text-blue-700 dark:text-sky-300 text-sm">{span}</div>
                <div className="text-[10.5px] text-slate-500">
                  {sortedMain[4]} − {sortedMain[0]}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Gol stânga ←</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">{leftGap}</div>
                <div className="text-[10.5px] text-slate-500">{sortedMain[0]} − 1</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Gol dreapta →</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">{rightGap}</div>
                <div className="text-[10.5px] text-slate-500">50 − {sortedMain[4]}</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Echilibru ±</div>
                <div className="font-bold text-sky-700 dark:text-sky-300 text-sm">±{marginBalance}</div>
                <div className="text-[10.5px] text-slate-500">
                  |{leftGap} − {rightGap}|
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Pas min / max</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {l2Min} / {l2Max}
                </div>
                <div className="text-[10.5px] text-slate-500">distanțe L2</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5">
                <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">Bile lipite</div>
                <div className="font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                  {consecPairs}
                </div>
                <div className="text-[10.5px] text-slate-500">perechi cu pas 1</div>
              </div>
            </div>
          ),
        };
      }

      case 'sum': {
        return {
          title: `Suma Σ (${line})`,
          badge: `${line} Σ${lineSum}`,
          badgeCls: lineTone.badge,
          summary: `Reprezintă totalul adunat al tuturor valorilor de pe linia ${line} (doar bilele principale).${
            line === 'L2' ? ' Pentru L2, suma este întotdeauna egală cu anvergura B5 − B1.' : ''
          }`,
          formula: `Σ${line} = ${lineValues.join(' + ')} = ${lineSum}`,
          details: (
            <div className={`rounded-xl border p-3 text-xs font-mono-num ${lineTone.panel}`}>
              <div>
                Valori {line}: <strong>[{lineValues.join(', ')}]</strong>
              </div>
              <div className="mt-1">
                Suma totală: <strong>{lineSum}</strong>
              </div>
            </div>
          ),
        };
      }

      case 'unique': {
        return {
          title: `Valori unice U (${line})`,
          badge: `${line} U${lineUniqVals.length}`,
          badgeCls: lineTone.badge,
          summary: `Indică câte valori diferite (fără dubluri) apar pe linia ${line}. Un U mic arată repetiții în structura liniei, iar un U maxim arată varietate completă.`,
          formula: `U${line} = număr de elemente distincte din [${lineValues.join(', ')}]`,
          details: (
            <div className={`rounded-xl border p-3 text-xs font-mono-num ${lineTone.panel}`}>
              <div>
                Toate valorile {line}: <strong>[{lineValues.join(', ')}]</strong>
              </div>
              <div className="mt-1">
                Distincte ({lineUniqVals.length}/{lineValues.length}):{' '}
                <strong>[{lineUniqVals.join(', ')}]</strong>
              </div>
            </div>
          ),
        };
      }

      case 'l4': {
        const present = m.digitCounts
          .map((cnt, d) => ({ d, cnt }))
          .filter((x) => x.cnt > 0);
        const missing = m.digitCounts
          .map((cnt, d) => (cnt === 0 ? d : -1))
          .filter((d) => d >= 0);
        return {
          title: 'Linia L4 — Spectrul cifrelor 0–9',
          badge: 'L4',
          badgeCls: 'bg-emerald-600 text-white',
          summary:
            'Numără de câte ori apare fiecare cifră singulară (0–9) în cele 5 numere principale. Important: pentru L4 NU se adaugă zero în față la numerele 1–9 (ex.: 2 contribuie doar cu cifra 2, nu și cu 0).',
          formula: `Total cifre analizate: ${m.totalDigits} · Prezente: ${m.distinctDigits}/10 · Lipsă: ${10 - m.distinctDigits}`,
          details: (
            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-emerald-300/75 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-2.5">
                <div className="font-semibold text-emerald-900 dark:text-emerald-200 mb-1.5">
                  Prezente ({present.length}/10):
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono-num">
                  {present.map(({ d, cnt }) => (
                    <span
                      key={d}
                      className="px-2 py-0.5 rounded-lg bg-white/90 dark:bg-[#131c2e] border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {d} ×{cnt}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5 text-slate-600 dark:text-slate-300 font-mono-num">
                Lipsă ({missing.length}):{' '}
                <strong>{missing.length > 0 ? missing.join(', ') : 'nicio cifră lipsă'}</strong>
              </div>
            </div>
          ),
        };
      }

      case 'bDigitSum': {
        const perBall = draw.mainNumbers.map((num) => {
          const digits =
            num < 10 ? [num] : [Math.floor(num / 10), num % 10];
          const sum = digits.reduce((acc, d) => acc + d, 0);
          return { num, digits, sum };
        });
        const l4Terms = m.digitCounts
          .map((cnt, d) => ({ d, cnt }))
          .filter((x) => x.cnt > 0);
        return {
          title: 'Suma cifrelor extragerii (B Σ)',
          badge: `B Σ${m.bDigitSum}`,
          badgeCls: 'bg-slate-700 text-white dark:bg-sky-600',
          summary:
            'Adună toate cifrele singulare din cele 5 bile principale (B), fără zero în față la numerele 1–9. Este identică cu suma ponderată a cifrelor din L4 (Cifre 0–9).',
          formula: `Σ = ${perBall.map((b) => b.sum).join(' + ')} = ${m.bDigitSum}`,
          details: (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-5 gap-1.5 font-mono-num">
                {perBall.map((b, idx) => (
                  <div
                    key={`${b.num}-${idx}`}
                    className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2 text-center"
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{b.num}</div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {b.digits.length === 1 ? b.digits[0] : b.digits.join('+')}
                    </div>
                    <div className="font-bold text-sky-700 dark:text-sky-300 mt-0.5">
                      {b.sum}
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#0f172a] p-2.5 text-slate-600 dark:text-slate-300 font-mono-num">
                Verificare L4:{' '}
                {l4Terms.map((x) => `${x.d}×${x.cnt}`).join(' + ')} ={' '}
                <strong className="text-slate-900 dark:text-white">{m.bDigitSum}</strong>
              </div>
            </div>
          ),
        };
      }
    }
  };

  const content = renderContent();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="draw-label-info-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#2a3b58] bg-white dark:bg-[#131c2e] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-slate-200/85 dark:border-[#22304a] bg-slate-50/90 dark:bg-[#101829]">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-md font-mono-num text-xs font-bold leading-tight ${content.badgeCls}`}
              >
                {content.badge}
              </span>
              <h2
                id="draw-label-info-title"
                className="font-display font-bold text-base text-slate-900 dark:text-slate-100 leading-snug"
              >
                {content.title}
              </h2>
            </div>
            <p className="font-mono-num text-[11.5px] text-slate-500 dark:text-slate-400">
              Extragerea {drawNumber !== undefined ? `#${drawNumber} · ` : ''}
              {draw.date} · {draw.mainNumbers.join(', ')} + {draw.euroNumbers.join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide explicația"
            className="h-8 w-8 rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-white dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <p className="text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-200">
            {content.summary}
          </p>

          <div className="rounded-xl border border-slate-200/90 dark:border-[#26354f] bg-slate-50/90 dark:bg-[#0e1729] px-3 py-2 font-mono-num text-xs font-semibold text-slate-700 dark:text-sky-200">
            {content.formula}
          </div>

          {content.details}

          <div className="pt-2 border-t border-slate-200/75 dark:border-[#22304a] flex items-start gap-2 text-[11.5px] text-slate-500 dark:text-slate-400">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-500" />
            <span>
              Apasă scurt pe etichetă pentru filtrare · Ține apăsat (~0,5 s) pentru explicații.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
