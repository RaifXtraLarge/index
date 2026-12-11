import { ArrowRight } from 'lucide-react';
import type { ThirdAxisTheory } from '../types/axis';
import { CANON_SPECIMENS } from '../utils/canonAxes';

interface AxisCodexViewProps {
  savedTheories: ThirdAxisTheory[];
  onLoadSavedTheory: (theory: ThirdAxisTheory) => void;
  onSummonPair: (optionA: string, optionB: string) => void;
}

export function AxisCodexView({
  savedTheories,
  onLoadSavedTheory,
  onSummonPair,
}: AxisCodexViewProps) {
  return (
    <section aria-label="Axis Codex Archive" className="space-y-10">
      {/* User's Discovered Axes */}
      <div>
        <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="font-display text-3xl font-semibold text-slate-100">
              Your Discovered Axes
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Third dimensions charted with Judo in this observatory.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {savedTheories.length} recorded
          </span>
        </div>

        {savedTheories.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0A0F1D]/80 p-8 text-center">
            <p className="text-sm text-slate-400">
              No personal third axes recorded yet. Ask Judo about any two-word pair or summon one of
              the canonical specimens below.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedTheories.map((theory) => (
              <article
                key={theory.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0A0F1D] p-5 space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {theory.optionA} / {theory.optionB}
                    </span>
                    <span className="font-mono tabular-nums">{theory.axisSymbol}</span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-[#E5B869]">
                    {theory.thirdOption}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {theory.dimensionalTagline}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadSavedTheory(theory)}
                  className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#10172A] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-[#E5B869]/60 hover:text-[#E5B869] cursor-pointer"
                >
                  <span>Replay Documentary</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Canonical Field Specimens (attached meme archive) */}
      <div>
        <div className="mb-4 border-b border-slate-800/80 pb-3">
          <h2 className="font-display text-3xl font-semibold text-slate-100">
            Canonical Third Option Specimens
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Historical field diagrams documenting orthogonal axes discovered across internet
            worldbuilding.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CANON_SPECIMENS.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0A0F1D]"
            >
              {item.imagePath && (
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-800 bg-[#060913]">
                  <img
                    src={item.imagePath}
                    alt={`${item.optionA}, ${item.optionB}, and ${item.thirdOption} Third Option Theory diagram`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain p-2"
                  />
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {item.optionA} / {item.optionB}
                    </span>
                    <span className="font-mono">{item.axisSymbol}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#E5B869]">
                    {item.thirdOption}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onSummonPair(item.optionA, item.optionB)}
                  className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border border-sky-400/35 bg-sky-400/10 px-3 py-1.5 text-xs font-medium text-sky-100 hover:bg-sky-400/20 cursor-pointer"
                >
                  <span>Summon with Judo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
