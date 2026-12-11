import { RotateCcw } from 'lucide-react';

export type ObservatoryTab = 'observatory' | 'codex';

interface TopNavProps {
  activeTab: ObservatoryTab;
  onSelectTab: (tab: ObservatoryTab) => void;
  onNewDyad: () => void;
  onReturnWelcome: () => void;
  archiveCount: number;
}

export function TopNav({
  activeTab,
  onSelectTab,
  onNewDyad,
  onReturnWelcome,
  archiveCount,
}: TopNavProps) {
  return (
    <header className="relative z-20 border-b border-slate-800/80 bg-[#070A14]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={onReturnWelcome}
          className="font-display text-xl font-semibold tracking-wide text-slate-100 hover:text-[#E5B869] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          Third Axis Observatory
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Observatory sections" className="hidden md:flex items-center gap-7 text-sm">
          <button
            type="button"
            onClick={() => onSelectTab('observatory')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
              activeTab === 'observatory'
                ? 'border-[#E5B869] text-slate-100 font-medium'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Ask Judo
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('codex')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
              activeTab === 'codex'
                ? 'border-[#E5B869] text-slate-100 font-medium'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Axis Codex ({archiveCount})
          </button>
          <a
            href="#preset-dyads"
            onClick={() => onSelectTab('observatory')}
            className="py-1 text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Preset Dyads
          </a>
          <a
            href="#physics-laws"
            onClick={() => onSelectTab('observatory')}
            className="py-1 text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Axis Physics
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNewDyad}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-400/35 bg-sky-400/10 px-4 py-2 text-xs font-medium text-sky-100 transition-colors hover:border-sky-400/70 hover:bg-sky-400/20 focus-visible:outline-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-sky-300" />
            <span>New Dyad</span>
          </button>
        </div>
      </div>

      {/* Mobile compact section switcher */}
      <div className="flex md:hidden items-center justify-center gap-6 border-t border-slate-800/70 px-4 py-2 text-xs">
        <button
          type="button"
          onClick={() => onSelectTab('observatory')}
          className={`py-1 whitespace-nowrap shrink-0 ${
            activeTab === 'observatory' ? 'text-[#E5B869] font-medium' : 'text-slate-400'
          }`}
        >
          Ask Judo
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('codex')}
          className={`py-1 whitespace-nowrap shrink-0 ${
            activeTab === 'codex' ? 'text-[#E5B869] font-medium' : 'text-slate-400'
          }`}
        >
          Axis Codex ({archiveCount})
        </button>
      </div>
    </header>
  );
}
