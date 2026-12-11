import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import type { ChatMessage, ThirdAxisTheory } from '../types/axis';
import { PRESET_DYADS } from '../utils/canonAxes';
import { trySplitDyadPaste, validateDyadPair } from '../utils/dyadValidation';

interface JudoChatPanelProps {
  messages: ChatMessage[];
  activeTheory: ThirdAxisTheory | null;
  isDiscovering: boolean;
  isChatting: boolean;
  onSubmitDyad: (optionA: string, optionB: string) => void;
  onSendFollowUp: (question: string) => void;
  focusTrigger: number;
}

type ComposerMode = 'dyad' | 'followup';

export function JudoChatPanel({
  messages,
  activeTheory,
  isDiscovering,
  isChatting,
  onSubmitDyad,
  onSendFollowUp,
  focusTrigger,
}: JudoChatPanelProps) {
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [composerMode, setComposerMode] = useState<ComposerMode>('dyad');
  const [followUpText, setFollowUpText] = useState('');

  const optionARef = useRef<HTMLInputElement | null>(null);
  const optionBRef = useRef<HTMLInputElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isDiscovering, isChatting]);

  useEffect(() => {
    if (focusTrigger > 0) {
      setComposerMode('dyad');
      setOptionA('');
      setOptionB('');
      setValidationError(null);
      optionARef.current?.focus();
    }
  }, [focusTrigger]);

  const handleOptionAChange = (val: string) => {
    setValidationError(null);
    const split = trySplitDyadPaste(val);
    if (split) {
      setOptionA(split[0]);
      setOptionB(split[1]);
      return;
    }
    setOptionA(val);
  };

  const handleOptionBChange = (val: string) => {
    setValidationError(null);
    const split = trySplitDyadPaste(val);
    if (split) {
      setOptionA(split[0]);
      setOptionB(split[1]);
      return;
    }
    setOptionB(val);
  };

  const handleDyadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDiscovering) return;

    const check = validateDyadPair(optionA, optionB);
    if (!check.valid || !check.optionA || !check.optionB) {
      setValidationError(check.error ?? 'Enter exactly two single-word options.');
      return;
    }

    setValidationError(null);
    onSubmitDyad(check.optionA, check.optionB);
    setOptionA('');
    setOptionB('');
  };

  const handlePresetClick = (a: string, b: string) => {
    if (isDiscovering) return;
    setValidationError(null);
    setComposerMode('dyad');
    setOptionA(a);
    setOptionB(b);
    onSubmitDyad(a, b);
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isChatting || !followUpText.trim()) return;
    onSendFollowUp(followUpText.trim());
    setFollowUpText('');
  };

  return (
    <section
      aria-label="Judo Chatbot Console"
      className="flex h-full min-h-[560px] flex-col rounded-xl border border-slate-800/90 bg-[#0A0F1D]/95"
    >
      {/* Judo Persona Header */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5B869]/40 bg-[#12192E]">
            <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="11" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.2" />
              <line x1="5" y1="16" x2="27" y2="16" stroke="#94A3B8" strokeWidth="1.2" />
              <line x1="16" y1="16" x2="16" y2="29" stroke="#E5B869" strokeWidth="1.6" />
              <circle cx="16" cy="16" r="2.2" fill="#E5B869" />
            </svg>
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold leading-none text-slate-100">
              Judo
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Orthogonal Cartographer · Two-Word Dyad Protocol
            </p>
          </div>
        </div>

        <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {activeTheory ? `Active: ${activeTheory.thirdOption}` : 'Awaiting Pair'}
        </span>
      </div>

      {/* Scrollable Conversation Thread */}
      <div
        data-testid="judo-chat-thread"
        className="flex-1 space-y-4 overflow-y-auto px-5 py-5 max-h-[420px] lg:max-h-[460px]"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <span className="mb-1 font-mono text-[11px] text-slate-400">
              {msg.role === 'user' ? 'Observer' : 'Judo'}
            </span>

            {msg.kind === 'dyad' && msg.dyad ? (
              <div className="rounded-lg border border-sky-400/30 bg-sky-400/10 px-4 py-2.5 text-sm text-sky-100">
                <span className="font-mono text-xs text-sky-300">Binary Pair: </span>
                <span className="font-semibold">{msg.dyad.optionA}</span>
                <span className="mx-2 text-slate-400">/</span>
                <span className="font-semibold">{msg.dyad.optionB}</span>
              </div>
            ) : msg.kind === 'error' ? (
              <div
                role="alert"
                className="max-w-[92%] rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200"
              >
                {msg.content}
              </div>
            ) : msg.kind === 'discovery' && msg.theory ? (
              <div className="w-full space-y-2.5 rounded-lg border border-slate-700/80 bg-[#10172A] px-4 py-3.5 text-sm text-slate-200">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-2xl font-semibold text-[#E5B869]">
                    {msg.theory.thirdOption}
                  </span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    Axis {msg.theory.unitScale.join(' · ')}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-200">{msg.theory.dimensionalTagline}</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  {msg.theory.notMiddleGroundReason}
                </p>
              </div>
            ) : (
              <div className="max-w-[92%] rounded-lg border border-slate-800 bg-[#0F1526] px-4 py-3 text-sm leading-relaxed text-slate-200">
                {msg.content}
              </div>
            )}
          </div>
        ))}

        {(isDiscovering || isChatting) && (
          <div className="flex flex-col items-start">
            <span className="mb-1 font-mono text-[11px] text-slate-400">Judo</span>
            <div className="rounded-lg border border-slate-800 bg-[#0F1526] px-4 py-3 text-sm text-sky-200">
              {isDiscovering
                ? 'Fracturing binary plane and calculating orthogonal axis…'
                : 'Synthesizing celestial proof…'}
            </div>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Preset Two-Word Dyads */}
      <div id="preset-dyads" className="border-t border-slate-800/80 px-5 py-3">
        <p className="mb-2 text-xs text-slate-400">
          Select a classic two-word pair or enter your own below:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_DYADS.map((pair) => (
            <button
              key={pair.id}
              type="button"
              disabled={isDiscovering}
              onClick={() => handlePresetClick(pair.optionA, pair.optionB)}
              className="rounded-md border border-slate-700/80 bg-[#10172A] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#E5B869]/60 hover:text-[#E5B869] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {pair.optionA} {pair.connector} {pair.optionB}
            </button>
          ))}
        </div>
      </div>

      {/* Composer Area */}
      <div className="border-t border-slate-800/90 bg-[#080C17] px-5 py-4 rounded-b-xl">
        {activeTheory && (
          <div className="mb-3 flex items-center gap-1 rounded-lg bg-[#10172A] p-1">
            <button
              type="button"
              onClick={() => setComposerMode('dyad')}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                composerMode === 'dyad'
                  ? 'bg-[#19233D] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Two-Word Dyad Input
            </button>
            <button
              type="button"
              onClick={() => setComposerMode('followup')}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                composerMode === 'followup'
                  ? 'bg-[#19233D] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Question {activeTheory.thirdOption}
            </button>
          </div>
        )}

        {composerMode === 'dyad' || !activeTheory ? (
          <form onSubmit={handleDyadSubmit} className="space-y-2.5" noValidate>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex-1">
                <label htmlFor="option-a-input" className="sr-only">
                  First option word
                </label>
                <input
                  ref={optionARef}
                  id="option-a-input"
                  data-testid="option-a-input"
                  type="text"
                  value={optionA}
                  onChange={(e) => handleOptionAChange(e.target.value)}
                  placeholder="Option 1 (e.g. Left)"
                  autoComplete="off"
                  maxLength={48}
                  className="w-full min-h-[42px] rounded-lg border border-slate-700 bg-[#0E1426] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <span className="text-center font-mono text-xs text-slate-400 shrink-0">or / and</span>

              <div className="flex-1">
                <label htmlFor="option-b-input" className="sr-only">
                  Second option word
                </label>
                <input
                  ref={optionBRef}
                  id="option-b-input"
                  data-testid="option-b-input"
                  type="text"
                  value={optionB}
                  onChange={(e) => handleOptionBChange(e.target.value)}
                  placeholder="Option 2 (e.g. Right)"
                  autoComplete="off"
                  maxLength={48}
                  className="w-full min-h-[42px] rounded-lg border border-slate-700 bg-[#0E1426] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isDiscovering}
                data-testid="summon-third-axis-btn"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#E5B869] px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-[#efc67d] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Reveal Axis</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {validationError ? (
              <p role="alert" data-testid="dyad-validation-error" className="text-xs text-rose-300">
                {validationError}
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Strictly two single-word options allowed (tip: pasting &ldquo;Hot and Cold&rdquo; splits automatically).
              </p>
            )}
          </form>
        ) : (
          <form onSubmit={handleFollowUpSubmit} className="flex items-center gap-2">
            <label htmlFor="followup-input" className="sr-only">
              Ask Judo about {activeTheory.thirdOption}
            </label>
            <input
              id="followup-input"
              type="text"
              value={followUpText}
              onChange={(e) => setFollowUpText(e.target.value)}
              placeholder={`Ask Judo about the physics of ${activeTheory.thirdOption}…`}
              className="flex-1 min-h-[42px] rounded-lg border border-slate-700 bg-[#0E1426] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isChatting || !followUpText.trim()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-sky-400/40 bg-sky-400/15 px-4 py-2 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-400/25 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Ask Judo</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
