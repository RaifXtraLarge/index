import { ArrowRight } from 'lucide-react';

interface CelestialThresholdProps {
  onEnter: () => void;
}

export function CelestialThreshold({ onEnter }: CelestialThresholdProps) {
  return (
    <main
      data-testid="welcome-threshold"
      className="relative z-10 flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
    >
      {/* Subtle astronomical orbital geometry behind the central invitation */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <svg
          viewBox="0 0 800 800"
          className="h-[680px] w-[680px] max-w-[92vw] opacity-70"
          fill="none"
        >
          <circle
            cx="400"
            cy="400"
            r="340"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1"
            strokeDasharray="3 8"
            className="origin-center animate-orbit-slow"
          />
          <circle
            cx="400"
            cy="400"
            r="250"
            stroke="rgba(56,189,248,0.28)"
            strokeWidth="1"
            className="origin-center animate-orbit-reverse"
          />
          <circle cx="400" cy="400" r="160" stroke="rgba(229,184,105,0.28)" strokeWidth="1" />
          {/* Orthogonal 3-axis crosshair */}
          <line x1="120" y1="400" x2="680" y2="400" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
          <line x1="400" y1="400" x2="400" y2="740" stroke="rgba(229,184,105,0.48)" strokeWidth="1.25" />
          <circle cx="400" cy="400" r="4.5" fill="#E5B869" />
        </svg>
      </div>

      <div className="relative z-10 flex max-w-2xl flex-col items-center">
        <p className="mb-5 font-mono text-xs tracking-[0.22em] text-sky-300/80 uppercase">
          Observatory of Orthogonal Dimensions
        </p>

        <h1 className="font-display text-4xl font-semibold tracking-tight text-slate-50 sm:text-6xl leading-[1.08]">
          Welcome, user. Want to know the third axis?
        </h1>

        <p className="mt-6 max-w-lg text-balance text-base leading-relaxed text-slate-300 sm:text-lg">
          Every obvious pair—left and right, hot and cold, accept and decline—conceals a
          perpendicular dimension that is never a compromise. Enter the observatory and ask{' '}
          <span className="font-semibold text-[#E5B869]">Judo</span> to reveal the hidden third
          option.
        </p>

        {/* Central primary button */}
        <div className="mt-10 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={onEnter}
            data-testid="enter-observatory-btn"
            className="group inline-flex min-h-[48px] items-center gap-3 rounded-lg border border-[#E5B869]/55 bg-[#111728]/90 px-8 py-3.5 text-base font-medium text-slate-50 shadow-[0_0_40px_rgba(229,184,105,0.14)] transition-all duration-200 hover:border-[#E5B869] hover:bg-[#162038] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Enter the Third Dimension</span>
            <ArrowRight className="h-4 w-4 text-[#E5B869] transition-transform duration-200 group-hover:translate-x-1" />
          </button>

          <p className="text-xs text-slate-400">
            Consult Judo · Strict two-option dyad protocol · Documentary briefing included
          </p>
        </div>
      </div>
    </main>
  );
}
