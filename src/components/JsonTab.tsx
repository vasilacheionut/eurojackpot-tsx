import React, { useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  ExternalLink,
} from 'lucide-react';
import type { Draw } from '../types/eurojackpot';
import { getDrawMetrics, validateDrawsPayload } from '../utils/eurojackpotMath';
import { DrawCard } from './DrawCard';

interface JsonTabProps {
  allDraws: Draw[];
  sourceLabel: string;
  onReloadNetwork: () => Promise<'registru' | 'github' | 'local' | void>;
  onImportDraws: (draws: Draw[], fileName: string) => void;
  onAddDraw: (draw: Draw) => void;
  onSelectYear: (year: string) => void;
}

function getTodayFormatted(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dateStr)) return false;
  const [dd, mm, yyyy] = dateStr.split('.').map(Number);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 2012 || yyyy > 2100) {
    return false;
  }
  const probe = new Date(Date.UTC(yyyy, mm - 1, dd));
  return (
    probe.getUTCFullYear() === yyyy &&
    probe.getUTCMonth() === mm - 1 &&
    probe.getUTCDate() === dd
  );
}

export const JsonTab: React.FC<JsonTabProps> = ({
  allDraws,
  sourceLabel,
  onReloadNetwork,
  onImportDraws,
  onAddDraw,
  onSelectYear,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isReloading, setIsReloading] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [showJsonPreview, setShowJsonPreview] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(min-width: 1024px)').matches
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Manual new draw form state
  const [newDate, setNewDate] = useState(getTodayFormatted);
  const [mainInputs, setMainInputs] = useState<string[]>(['', '', '', '', '']);
  const [euroInputs, setEuroInputs] = useState<string[]>(['', '']);
  const [addFeedback, setAddFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const dbStats = useMemo(() => {
    const yearCounts: Record<number, number> = {};
    const seenDates = new Set<string>();
    let duplicates = 0;
    for (const d of allDraws) {
      yearCounts[d.year] = (yearCounts[d.year] || 0) + 1;
      if (seenDates.has(d.date)) duplicates++;
      seenDates.add(d.date);
    }
    const sortedYears = Object.keys(yearCounts)
      .map(Number)
      .sort((a, b) => b - a);
    const approxKb = Math.round(
      new Blob([JSON.stringify({ draws: allDraws })]).size / 1024
    );
    return {
      yearCounts,
      sortedYears,
      duplicates,
      approxKb,
      newest: allDraws[0]?.date ?? '—',
      oldest: allDraws[allDraws.length - 1]?.date ?? '—',
    };
  }, [allDraws]);

  const previewDraw = useMemo<Draw | null>(() => {
    const dt = newDate.trim();
    if (!isValidCalendarDate(dt)) return null;
    const mains = mainInputs.map((v) => Number(v.trim()));
    const euros = euroInputs.map((v) => Number(v.trim()));
    if (
      mains.some((n) => !Number.isInteger(n) || n < 1 || n > 50) ||
      new Set(mains).size !== 5
    ) {
      return null;
    }
    if (
      euros.some((n) => !Number.isInteger(n) || n < 1 || n > 12) ||
      new Set(euros).size !== 2
    ) {
      return null;
    }
    return {
      year: parseInt(dt.slice(-4), 10),
      date: dt,
      mainNumbers: [...mains].sort((a, b) => a - b),
      euroNumbers: [...euros].sort((a, b) => a - b),
    };
  }, [newDate, mainInputs, euroInputs]);

  const jsonSnippet = useMemo(() => {
    const rows = allDraws
      .slice(0, 3)
      .map(
        (d) =>
          `    { "year": ${d.year}, "date": "${d.date}", "mainNumbers": [${d.mainNumbers.join(', ')}], "euroNumbers": [${d.euroNumbers.join(', ')}] }`
      )
      .join(',\n');
    return `{\n  "draws": [\n${rows}\n  ]\n}`;
  }, [allDraws]);

  const handleReload = async () => {
    setIsReloading(true);
    setFeedback(null);
    try {
      const source = await onReloadNetwork();
      setFeedback({
        type: 'success',
        message:
          source === 'registru'
            ? 'Baza de date draws.json a fost descărcată de pe eurojackpot-registru.ai.studio și salvată offline.'
            : source === 'github'
              ? 'Baza de date draws.json a fost descărcată de pe GitHub (rezervă) și salvată offline.'
              : 'Nu s-au putut contacta sursele online; s-a reîncărcat copia locală draws.json.',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Nu s-a putut reîncărca din rețea; se păstrează datele locale.',
      });
    } finally {
      setIsReloading(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ draws: allDraws }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'draws.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const header =
      'Data,An,N1,N2,N3,N4,N5,E1,E2,Culori,P,I,PP,PI,IP,II,L1,L2,L3';
    const rows = allDraws.map((d) => {
      const m = getDrawMetrics(d);
      return [
        d.date,
        d.year,
        ...d.mainNumbers,
        ...d.euroNumbers,
        `${m.culori}/4`,
        m.p,
        m.i,
        m.pp,
        m.pi,
        m.ip,
        m.ii,
        `"${m.line1.join(' ')}"`,
        `"${m.line2.join(' ')}"`,
        `"${m.line3.join(' ')}"`,
      ].join(',');
    });
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eurojackpot-istoric-${allDraws.length}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    if (!allDraws.length) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify({ draws: allDraws }, null, 2)
      );
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result ?? ''));
        const result = validateDrawsPayload(parsed);
        if (!result.valid) {
          setFeedback({
            type: 'error',
            message: result.error || 'Fișier JSON invalid.',
          });
          return;
        }
        onImportDraws(result.draws, file.name);
        setFeedback({
          type: 'success',
          message: `Import validat: ${result.draws.length} extrageri din ${file.name}.`,
        });
      } catch {
        setFeedback({
          type: 'error',
          message: 'Fișierul selectat nu este un JSON valid.',
        });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddFeedback(null);

    const dt = newDate.trim();
    if (!isValidCalendarDate(dt)) {
      setAddFeedback({
        type: 'error',
        message: 'Data trebuie să fie validă în formatul ZZ.LL.AAAA (ex. 08.12.2026).',
      });
      return;
    }

    if (allDraws.some((d) => d.date === dt)) {
      setAddFeedback({
        type: 'error',
        message: `Există deja o extragere salvată la data ${dt}.`,
      });
      return;
    }

    const mains = mainInputs.map((v) => Number(v.trim()));
    if (
      mains.some((n) => !Number.isInteger(n) || n < 1 || n > 50) ||
      new Set(mains).size !== 5
    ) {
      setAddFeedback({
        type: 'error',
        message: 'Introdu 5 numere principale distincte între 1 și 50.',
      });
      return;
    }

    const euros = euroInputs.map((v) => Number(v.trim()));
    if (
      euros.some((n) => !Number.isInteger(n) || n < 1 || n > 12) ||
      new Set(euros).size !== 2
    ) {
      setAddFeedback({
        type: 'error',
        message: 'Introdu 2 numere Euro distincte între 1 și 12.',
      });
      return;
    }

    const created: Draw = {
      year: parseInt(dt.slice(-4), 10),
      date: dt,
      mainNumbers: [...mains].sort((a, b) => a - b),
      euroNumbers: [...euros].sort((a, b) => a - b),
    };

    onAddDraw(created);
    setMainInputs(['', '', '', '', '']);
    setEuroInputs(['', '']);
    setAddFeedback({
      type: 'success',
      message: `Extragerea din ${dt} a fost adăugată și salvată offline (poți descărca draws.json actualizat).`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: JSON Storage, Export, Import & Preview */}
        <section className="min-w-0 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Date JSON &amp; Export Bază
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {sourceLabel}
            </p>
          </div>

          {/* Integrity Metrics */}
          <div className="pt-2 border-t border-slate-100 dark:border-[#22304a] grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[13px]">
            <div>
              <div className="text-[13px] text-slate-500 dark:text-slate-400">
                Extrageri
              </div>
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                {allDraws.length}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-slate-500 dark:text-slate-400">
                Ultima dată
              </div>
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                {dbStats.newest}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-slate-500 dark:text-slate-400">
                Dimensiune
              </div>
              <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                ~{dbStats.approxKb} KB
              </div>
            </div>
            <div>
              <div className="text-[13px] text-slate-500 dark:text-slate-400">
                Integritate
              </div>
              <div
                className={`font-mono-num font-bold ${
                  dbStats.duplicates === 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {dbStats.duplicates === 0
                  ? 'Valid (0 dupl.)'
                  : `${dbStats.duplicates} dupl.`}
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleReload}
                disabled={isReloading}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${isReloading ? 'animate-spin' : ''}`} />
                <span>Reîncarcă draws.json</span>
              </button>

              <a
                href="https://eurojackpot-registru.ai.studio/"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-500/50 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/35 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>Actualizează pe Registru</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                disabled={allDraws.length === 0}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Descarcă JSON</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={allDraws.length === 0}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>Export CSV (Excel)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyJson}
                disabled={allDraws.length === 0}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#233350] text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {copiedJson ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>JSON copiat</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>Copiază JSON</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Local JSON Upload */}
          <div className="pt-3 border-t border-slate-100 dark:border-[#22304a] space-y-2">
            <label className="block text-[13px] sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
              Importă fișier <code className="font-mono-num text-[13px]">.json</code> local (cu validare completă)
            </label>
            <label className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-[#364b70] bg-slate-50 dark:bg-[#1b273d]/50 hover:bg-slate-100 dark:hover:bg-[#1b273d] flex items-center justify-center gap-2 text-[13px] sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
              <span>Selectează fișier .json</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-[13px] sm:text-sm font-medium flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
                  : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Collapsible JSON Structure Preview */}
          <div className="pt-2 border-t border-slate-100 dark:border-[#22304a]">
            <button
              type="button"
              onClick={() => setShowJsonPreview((v) => !v)}
              className="w-full min-h-[38px] flex items-center justify-between gap-2 text-[13px] font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
            >
              <span>Inspectează structura JSON (ultimele 3 extrageri)</span>
              {showJsonPreview ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {showJsonPreview && (
              <pre className="mt-2 max-h-[220px] rounded-xl bg-slate-950 text-slate-100 p-3 text-xs font-mono-num overflow-auto thin-scrollbar leading-relaxed">
                {jsonSnippet}
              </pre>
            )}
          </div>
        </section>

        {/* Right: Quick Add New Draw Form + Live Card Preview */}
        <section className="min-w-0 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Adaugă Extragere Nouă
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Actualizează istoricul imediat după extragerea de marți sau vineri; datele se salvează local și actualizează toate statisticile.
            </p>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-3.5">
            <div className="grid grid-cols-[minmax(0,1fr)_60px_60px] sm:grid-cols-[minmax(0,1fr)_72px_72px] gap-2">
              <label className="min-w-0 flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="truncate">Data (ZZ.LL.AAAA)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="08.12.2026"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full min-w-0 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-2.5 sm:px-3 text-[13px] sm:text-sm font-mono-num text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </label>

              {euroInputs.map((val, idx) => (
                <label
                  key={idx}
                  className="min-w-0 flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  <span className="text-center whitespace-nowrap">Euro {idx + 1}</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    placeholder={idx === 0 ? '1' : '12'}
                    value={val}
                    onChange={(e) => {
                      const next = [...euroInputs];
                      next[idx] = e.target.value;
                      setEuroInputs(next);
                    }}
                    className="w-full min-w-0 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-amber-400/60 dark:border-amber-500/40 px-1 text-center text-[13px] sm:text-sm font-mono-num font-bold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  />
                </label>
              ))}
            </div>

            <div className="space-y-1.5">
              <span className="block text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                Cele 5 numere principale (1–50)
              </span>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {mainInputs.map((val, idx) => (
                  <input
                    key={idx}
                    type="number"
                    min={1}
                    max={50}
                    aria-label={`Număr principal ${idx + 1}`}
                    placeholder={`N${idx + 1}`}
                    value={val}
                    onChange={(e) => {
                      const next = [...mainInputs];
                      next[idx] = e.target.value;
                      setMainInputs(next);
                    }}
                    className="w-full min-w-0 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-1 text-center text-[13px] sm:text-sm font-mono-num font-bold text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                ))}
              </div>
            </div>

            {previewDraw && (
              <div className="space-y-1.5 pt-1">
                <span className="block text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Previzualizare card 2D
                </span>
                <DrawCard draw={previewDraw} />
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Salvează</span>
            </button>
          </form>

          {addFeedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-[13px] sm:text-sm font-medium flex items-center gap-2 ${
                addFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
                  : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60'
              }`}
            >
              {addFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{addFeedback.message}</span>
            </div>
          )}
        </section>
      </div>

      {/* Interactive Year Breakdown */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200/90 dark:border-[#26354f] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Distribuție istorică pe ani
            </h2>
            <p className="text-[13px] text-slate-500 dark:text-slate-400">
              Apasă un an pentru a deschide direct extragerile din anul respectiv ({dbStats.oldest} → {dbStats.newest}).
            </p>
          </div>
          <span className="font-mono-num text-[13px] font-semibold text-slate-500 dark:text-slate-400">
            Total: {allDraws.length}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-2">
          {dbStats.sortedYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => onSelectYear(String(yr))}
              className="rounded-xl bg-slate-50 dark:bg-[#1b273d] border border-slate-200 dark:border-[#26354f] hover:border-sky-500 dark:hover:border-sky-400 hover:-translate-y-0.5 px-3 py-2 text-center transition-all cursor-pointer"
            >
              <div className="font-mono-num font-bold text-sm text-slate-900 dark:text-white">
                {yr}
              </div>
              <div className="font-mono-num text-[13px] text-slate-500 dark:text-slate-400">
                {dbStats.yearCounts[yr]} extr.
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
