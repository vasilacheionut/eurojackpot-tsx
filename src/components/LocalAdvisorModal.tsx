import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FlaskConical,
  Pin,
  Send,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { BacktestResult, Draw, Generator2Config, TabId } from '../types/eurojackpot';
import {
  analyzeScopedHistory,
  answerAdvisorPrompt,
  buildAdvisorStrategies,
  buildShortFixCodes,
  diagnoseGeneratorConfig,
  evaluateQuickBacktestSummary,
} from '../utils/localAdvisor';

interface LocalAdvisorModalProps {
  isOpen: boolean;
  activeTab: TabId;
  scopedDraws: Draw[];
  currentConfig: Generator2Config;
  isImpossible: boolean;
  cutoffDraw: Draw | null;
  nextTargetDraw: Draw | null;
  onClose: () => void;
  onApplyConfig: (nextCfg: Generator2Config) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedConfig?: Generator2Config;
  actionLabel?: string;
  statsLine?: string;
}

const TAB_LABELS: Record<TabId, string> = {
  extrageri: 'Extrageri',
  generator: 'Generator',
  matrice: 'Matrice',
  despre: 'Despre',
  json: 'JSON',
};

const QUICK_PROMPTS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Ghid în 4 pași',
    prompt: 'Cum folosesc aplicația pas cu pas pentru a juca mai eficient?',
  },
  {
    label: 'Verifică regulile',
    prompt: 'Analizează configurația mea curentă din Generator',
  },
  {
    label: 'Strategie echilibrată',
    prompt: 'Propune o strategie echilibrată din Matrice pentru Generator',
  },
  {
    label: 'Cum cresc șansele?',
    prompt: 'Cum pot avea șanse mai mari cu Generatorul?',
  },
  {
    label: 'Regula L3 (1–9)',
    prompt: 'Explică pe scurt regula L3 și de ce diferă de L1',
  },
  {
    label: 'Simulare Cutoff',
    prompt: 'Cum verific eficiența în trecut cu Istoric până la?',
  },
  {
    label: 'Cod Fix scurt',
    prompt: 'Generează un cod Fix scurt și realist din istoric',
  },
];

export const LocalAdvisorModal: React.FC<LocalAdvisorModalProps> = ({
  isOpen,
  activeTab,
  scopedDraws,
  currentConfig,
  isImpossible,
  cutoffDraw,
  nextTargetDraw,
  onClose,
  onApplyConfig,
}) => {
  const [subTab, setSubTab] = useState<'strategies' | 'fixcodes' | 'chat'>('strategies');
  const [promptInput, setPromptInput] = useState('');
  const [quickBacktests, setQuickBacktests] = useState<
    Record<string, { bt: BacktestResult; winRate: string }>
  >({});
  const [runningBtId, setRunningBtId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const historySummary = useMemo(
    () => analyzeScopedHistory(scopedDraws),
    [scopedDraws]
  );

  const diagnosis = useMemo(
    () => diagnoseGeneratorConfig(currentConfig, scopedDraws, isImpossible),
    [currentConfig, scopedDraws, isImpossible]
  );

  const strategies = useMemo(
    () => buildAdvisorStrategies(scopedDraws, currentConfig.count),
    [scopedDraws, currentConfig.count]
  );

  const fixCodes = useMemo(
    () => buildShortFixCodes(scopedDraws, currentConfig.count),
    [scopedDraws, currentConfig.count]
  );

  const initialAssistantMessage = useMemo<ChatMessage>(() => {
    const scopeText = cutoffDraw
      ? `până la ${cutoffDraw.date} (${scopedDraws.length} extrageri)`
      : `complet (${scopedDraws.length} extrageri)`;
    return {
      id: 'welcome',
      role: 'assistant',
      text: `Salut! Lucrez 100% local și offline pe istoricul ${scopeText}. Poți să mă întrebi cum funcționează orice regulă (L1–L4, Fix ON/OFF, Cutoff, Backtest) sau să îmi ceri o configurație (ex: „Fă-mi 8 variante cu culori 4/4 și fără ultima extragere”).`,
      statsLine:
        scopedDraws.length > 0
          ? `Fierbinți: ${historySummary.top10Hot.slice(0, 5).join(', ')} · Absente: ${historySummary.top10Due.slice(0, 5).join(', ')}`
          : undefined,
    };
  }, [cutoffDraw, scopedDraws.length, historySummary.top10Hot, historySummary.top10Due]);

  const [messages, setMessages] = useState<ChatMessage[]>([initialAssistantMessage]);

  useEffect(() => {
    setQuickBacktests({});
  }, [scopedDraws, currentConfig.count]);

  useEffect(() => {
    if (!isOpen) return;
    setMessages((prev) => (prev.length <= 1 ? [initialAssistantMessage] : prev));
  }, [isOpen, initialAssistantMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (subTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, subTab]);

  if (!isOpen) return null;

  const handleRunStrategyBacktest = (strategyId: string, cfg: Generator2Config) => {
    if (scopedDraws.length < 2) return;
    setRunningBtId(strategyId);
    window.setTimeout(() => {
      const res = evaluateQuickBacktestSummary(cfg, scopedDraws, 50);
      setQuickBacktests((prev) => ({ ...prev, [strategyId]: res }));
      setRunningBtId(null);
    }, 10);
  };

  const handleSubmitPrompt = (textToSend?: string) => {
    const raw = (textToSend ?? promptInput).trim();
    if (!raw) return;

    const reply = answerAdvisorPrompt(raw, {
      activeTab,
      scopedDraws,
      currentConfig,
      isImpossible,
      cutoffDraw,
      nextTargetDraw,
    });

    const ts = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const userMsg: ChatMessage = { id: `u-${ts}`, role: 'user', text: raw };
    const botMsg: ChatMessage = {
      id: `a-${ts}`,
      role: 'assistant',
      text: reply.text,
      recommendedConfig: reply.recommendedConfig,
      actionLabel: reply.actionLabel,
      statsLine: reply.statsLine,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!textToSend) {
      setPromptInput('');
    }
    setSubTab('chat');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="local-advisor-title"
        className="w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#26354f] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-[#22304a] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
              <h2
                id="local-advisor-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate"
              >
                Asistent & Optimizator Local
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>{scopedDraws.length} extrageri</span>
              <span aria-hidden="true">·</span>
              <span>Cutoff: {cutoffDraw?.date ?? 'Prezent'}</span>
              <span aria-hidden="true">·</span>
              <span>Tab: {TAB_LABELS[activeTab]}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide Asistentul Local"
            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tab Switcher */}
        <div className="px-3 sm:px-5 py-2.5 border-b border-slate-100 dark:border-[#22304a] bg-slate-50/70 dark:bg-[#101827] grid grid-cols-3 sm:flex sm:items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('strategies')}
            className={`min-h-[36px] min-w-0 px-2 sm:px-3 rounded-xl text-[12.5px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'strategies'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">
              Strategii<span className="hidden sm:inline"> & Diagnostic</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('fixcodes')}
            className={`min-h-[36px] min-w-0 px-2 sm:px-3 rounded-xl text-[12.5px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'fixcodes'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Pin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">Coduri Fix</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('chat')}
            className={`min-h-[36px] min-w-0 px-2 sm:px-3 rounded-xl text-[12.5px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'chat'
                ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#1b273d] border border-slate-200 dark:border-[#2a3b58] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#233350]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">
              <span className="sm:hidden">Întreabă</span>
              <span className="hidden sm:inline">Întreabă Asistentul</span>
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-4">
          {subTab === 'strategies' ? (
            <>
              {/* Current Config Diagnosis */}
              <section className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#182338] p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {diagnosis.status === 'ok' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Diagnostic configurație curentă Generator
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {diagnosis.headline}
                      </p>
                    </div>
                  </div>
                </div>

                <ul className="space-y-1 text-[13px] text-slate-600 dark:text-slate-300 pl-7 list-disc">
                  {diagnosis.details.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>

                {diagnosis.suggestedConfig && diagnosis.suggestedLabel && (
                  <div className="pt-1 pl-0 sm:pl-7">
                    <button
                      type="button"
                      onClick={() => onApplyConfig(diagnosis.suggestedConfig!)}
                      className="w-full sm:w-auto min-h-[38px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors text-center leading-snug cursor-pointer"
                    >
                      <Wrench className="w-4 h-4 shrink-0" />
                      <span>{diagnosis.suggestedLabel}</span>
                    </button>
                  </div>
                )}
              </section>

              {/* Scoped Stats Strip */}
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#101827] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                <span>
                  Culori 3–4/4: <strong className="text-slate-900 dark:text-slate-100">{historySummary.pctCulori34}%</strong>
                </span>
                <span>
                  2–3 Pare: <strong className="text-slate-900 dark:text-slate-100">{historySummary.pctBalancedPI}%</strong>
                </span>
                <span>
                  Medie L4: <strong className="text-slate-900 dark:text-slate-100">{historySummary.avgDistinctDigits} cifre</strong>
                </span>
                <span>
                  Medie pas L2: <strong className="text-slate-900 dark:text-slate-100">{historySummary.avgL2}</strong>
                </span>
              </div>

              {/* Recommended Strategies */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Strategii calculate din istoricul curent ({currentConfig.count}{' '}
                  {currentConfig.count === 1 ? 'variantă' : 'variante'})
                </h3>

                <div className="grid grid-cols-1 gap-3">
                  {strategies.map((strat) => {
                    const btSummary = quickBacktests[strat.id];
                    const isRunning = runningBtId === strat.id;
                    return (
                      <div
                        key={strat.id}
                        className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-[14.5px] font-bold text-slate-900 dark:text-slate-100">
                            {strat.title}
                          </h4>
                          <span className="text-xs font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            Istoric: {strat.historicalMatches}/{scopedDraws.length} ·{' '}
                            {strat.historicalPercent}%
                          </span>
                        </div>

                        <p className="text-xs font-mono-num text-sky-700 dark:text-sky-400">
                          {strat.tagline}
                        </p>

                        <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {strat.explanation}
                        </p>

                        {btSummary && (
                          <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] px-3 py-2 text-xs font-mono-num text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>
                              Backtest {btSummary.bt.drawsTested} ext.:{' '}
                              <strong>
                                {btSummary.bt.winningTickets}/{btSummary.bt.totalTickets}
                              </strong>{' '}
                              bilete premiate ({btSummary.winRate}%)
                            </span>
                            <span>
                              Extrageri prinse:{' '}
                              <strong>
                                {btSummary.bt.drawsWithAnyPrize}/{btSummary.bt.drawsTested}
                              </strong>
                            </span>
                            {btSummary.bt.bestHit && (
                              <span>
                                Cel mai bun:{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">
                                  Cat. {btSummary.bt.bestHit.tier} ({btSummary.bt.bestHit.pattern})
                                </strong>
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onApplyConfig(strat.config)}
                            className="flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 shrink-0" />
                            <span>Aplică în Generator</span>
                          </button>

                          <button
                            type="button"
                            disabled={scopedDraws.length < 2 || isRunning}
                            onClick={() => handleRunStrategyBacktest(strat.id, strat.config)}
                            className="flex-1 sm:flex-none min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FlaskConical className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                            <span>
                              {isRunning ? 'Se simulează...' : 'Test Backtest (50)'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : subTab === 'fixcodes' ? (
            <section className="space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-slate-50 dark:bg-[#182338] p-3.5 text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-900 dark:text-slate-100">
                  Coduri Fix scurte (2–3 poziții active)
                </strong>{' '}
                extrase automat din istoricul curent: spre deosebire de codurile cu{' '}
                <code className="font-mono-num">0/{scopedDraws.length}</code> potriviri, fiecare cod de mai jos a apărut real în istoric și comprimă căutarea păstrând o rată reală de apariție.
              </div>

              <div className="grid grid-cols-1 gap-3">
                {fixCodes.map((fc) => {
                  const btSummary = quickBacktests[fc.id];
                  const isRunning = runningBtId === fc.id;
                  return (
                    <div
                      key={fc.id}
                      className="rounded-xl border border-slate-200 dark:border-[#26354f] bg-white dark:bg-[#182338] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-[14.5px] font-bold text-slate-900 dark:text-slate-100">
                          {fc.title}
                        </h4>
                        <span className="text-xs font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          Istoric: {fc.historicalMatches}/{scopedDraws.length} ·{' '}
                          {fc.historicalPercent}%
                        </span>
                      </div>

                      <div className="rounded-lg border border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/35 px-2.5 py-1.5 text-xs font-mono-num font-semibold text-sky-800 dark:text-sky-300 break-words">
                        {fc.codeSignature}
                      </div>

                      <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {fc.explanation}
                      </p>

                      {btSummary && (
                        <div className="rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] px-3 py-2 text-xs font-mono-num text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>
                            Backtest {btSummary.bt.drawsTested} ext.:{' '}
                            <strong>
                              {btSummary.bt.winningTickets}/{btSummary.bt.totalTickets}
                            </strong>{' '}
                            bilete premiate ({btSummary.winRate}%)
                          </span>
                          <span>
                            Extrageri prinse:{' '}
                            <strong>
                              {btSummary.bt.drawsWithAnyPrize}/{btSummary.bt.drawsTested}
                            </strong>
                          </span>
                          {btSummary.bt.bestHit && (
                            <span>
                              Cel mai bun:{' '}
                              <strong className="text-emerald-700 dark:text-emerald-400">
                                Cat. {btSummary.bt.bestHit.tier} ({btSummary.bt.bestHit.pattern})
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onApplyConfig(fc.config)}
                          className="flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Pin className="w-4 h-4 shrink-0" />
                          <span>Aplică cod Fix</span>
                        </button>

                        <button
                          type="button"
                          disabled={scopedDraws.length < 2 || isRunning}
                          onClick={() => handleRunStrategyBacktest(fc.id, fc.config)}
                          className="flex-1 sm:flex-none min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-[#233350] text-slate-700 dark:text-slate-200 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FlaskConical className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                          <span>
                            {isRunning ? 'Se simulează...' : 'Test Backtest (50)'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Quick Prompts */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => handleSubmitPrompt(qp.prompt)}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2a3b58] bg-slate-50 dark:bg-[#1b273d] hover:bg-slate-100 dark:hover:bg-[#243451] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>

              {/* Conversation */}
              <div className="space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-3.5 py-2.5 text-[13.5px] leading-relaxed space-y-2 ${
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950 font-medium'
                          : 'bg-slate-50 dark:bg-[#182338] border border-slate-200 dark:border-[#26354f] text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <p>{msg.text}</p>
                      {msg.statsLine && (
                        <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                          {msg.statsLine}
                        </p>
                      )}
                      {msg.recommendedConfig && (
                        <div>
                          <button
                            type="button"
                            onClick={() => onApplyConfig(msg.recommendedConfig!)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors text-left leading-snug cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {msg.actionLabel ?? 'Aplică în Generator'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </div>
          )}
        </div>

        {/* Chat Input + Honest Offline Footer */}
        <div className="border-t border-slate-200 dark:border-[#22304a] bg-slate-50/80 dark:bg-[#101827] px-4 sm:px-5 py-3 space-y-2 shrink-0">
          {subTab === 'chat' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmitPrompt();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Ex: Fă-mi 10 variante cu culori 4/4 · sau întreabă de L3, Matrice, Cutoff..."
                aria-label="Întrebare sau comandă pentru Asistentul Local"
                className="flex-1 min-w-0 min-h-[42px] rounded-xl bg-white dark:bg-[#1b273d] border border-slate-300 dark:border-[#2a3b58] px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <button
                type="submit"
                disabled={!promptInput.trim()}
                className="min-h-[42px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>Trimite</span>
              </button>
            </form>
          )}
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">
            Rulează 100% local și offline (compatibil GitHub Pages, fără server sau API extern). Loteria este aleatorie; optimizarea vizează echilibrul structural și acoperirea.
          </p>
        </div>
      </div>
    </div>
  );
};
