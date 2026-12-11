import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ThirdAxisTheory } from '../types/axis';
import { getTelemetryLabelForPhase } from '../utils/dyadValidation';

export type RevealStage = 'idle' | 'binary_only' | 'video_intro';

interface ObservatoryStageProps {
  pendingDyad: { optionA: string; optionB: string } | null;
  activeTheory: ThirdAxisTheory | null;
  revealStage: RevealStage;
  isDiscovering: boolean;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function ObservatoryStage({
  pendingDyad,
  activeTheory,
  revealStage,
  isDiscovering,
}: ObservatoryStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const elapsedRef = useRef(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // Optional Gemini Omni Flash video state
  const [aiVideoUrl, setAiVideoUrl] = useState<string | null>(null);
  const [isGeneratingAiVideo, setIsGeneratingAiVideo] = useState(false);
  const [aiVideoError, setAiVideoError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const triggeredChimeRef = useRef<{ rupture: boolean; lock: boolean }>({
    rupture: false,
    lock: false,
  });

  const durationSec = activeTheory?.videoStoryboard?.durationSec || 12;

  // Reset playback state whenever a new theory finishes revealing
  useEffect(() => {
    setAiVideoUrl(null);
    setAiVideoError(null);
    setExportStatus(null);
    if (revealStage === 'video_intro' && activeTheory) {
      elapsedRef.current = 0;
      setElapsedSec(0);
      setIsPlaying(true);
      triggeredChimeRef.current = { rupture: false, lock: false };
    }
  }, [activeTheory?.id, revealStage]);

  const playCosmicTone = useCallback(
    (freq: number, duration = 0.6) => {
      if (!soundEnabled) return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // Audio optional
      }
    },
    [soundEnabled]
  );

  // Advance documentary playback timer without 60Hz React re-renders
  useEffect(() => {
    if (revealStage !== 'video_intro' || !activeTheory || !isPlaying || aiVideoUrl) {
      return;
    }

    let last = performance.now();
    let lastDraw = 0;
    let lastUiSync = 0;
    let raf = 0;

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      let next = elapsedRef.current + dt;
      if (next >= 3 && !triggeredChimeRef.current.rupture) {
        triggeredChimeRef.current.rupture = true;
        playCosmicTone(220, 0.7);
      }
      if (next >= 7 && !triggeredChimeRef.current.lock) {
        triggeredChimeRef.current.lock = true;
        playCosmicTone(329.63, 0.9);
      }
      if (next >= durationSec) {
        next = 0;
        triggeredChimeRef.current = { rupture: false, lock: false };
      }
      elapsedRef.current = next;

      // Render canvas at ~24fps for smooth motion without choking software compositors
      if (now - lastDraw >= 42) {
        lastDraw = now;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          drawFrame(ctx, next, activeTheory);
        }
      }

      // Sync scrubber & chapter indicator at ~4Hz
      if (now - lastUiSync >= 250) {
        lastUiSync = now;
        setElapsedSec(next);
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [revealStage, activeTheory, isPlaying, durationSec, aiVideoUrl, playCosmicTone]);

  // Draw 16:9 HD Documentary Frame onto Canvas
  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, tSec: number, theory: ThirdAxisTheory) => {
      const W = 1280;
      const H = 720;
      const cx = W / 2;
      const cy = H * 0.44;
      const axisSpan = 340;

      // Deep space background
      ctx.fillStyle = '#050811';
      ctx.fillRect(0, 0, W, H);

      const nebula = ctx.createRadialGradient(cx, cy, 20, cx, cy, 520);
      nebula.addColorStop(0, 'rgba(30, 48, 92, 0.38)');
      nebula.addColorStop(0.6, 'rgba(10, 16, 32, 0.2)');
      nebula.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, W, H);

      // Subtle star grid
      for (let i = 0; i < 65; i++) {
        const sx = ((Math.sin(i * 19.31) * 43758.5) % 1 + 1) % 1;
        const sy = ((Math.sin(i * 73.17) * 29183.1) % 1 + 1) % 1;
        const twinkle = 0.25 + 0.35 * Math.sin(tSec * 1.4 + i);
        ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx * W, sy * H, (i % 3 === 0 ? 1.5 : 0.9), 0, Math.PI * 2);
        ctx.fill();
      }

      // Concentric celestial coordinate rings
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      [110, 210, 310].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      const phase = getTelemetryLabelForPhase(tSec, durationSec);
      const act1Progress = easeOutCubic(tSec / 1.4);
      const ruptureProgress = easeOutCubic((tSec - 3) / 2.2);
      const thirdLockProgress = easeOutCubic((tSec - 7) / 1.8);

      // Horizontal Binary Axis (Option A <-> Option B)
      const leftX = cx - axisSpan * act1Progress;
      const rightX = cx + axisSpan * act1Progress;

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, cy);
      ctx.lineTo(rightX, cy);
      ctx.stroke();

      // Binary tick marks
      for (let k = 1; k <= 3; k++) {
        const offset = (axisSpan * 0.72 * k) / 3;
        if (act1Progress > k / 4) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.beginPath();
          ctx.moveTo(cx - offset, cy - 6);
          ctx.lineTo(cx - offset, cy + 6);
          ctx.moveTo(cx + offset, cy - 6);
          ctx.lineTo(cx + offset, cy + 6);
          ctx.stroke();
        }
      }

      // Option A Node (Left)
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(leftX, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E0F2FE';
      ctx.fillText(theory.optionA, leftX, cy - 26);

      // Option B Node (Right)
      ctx.fillStyle = '#F87171';
      ctx.beginPath();
      ctx.arc(rightX, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEE2E2';
      ctx.fillText(theory.optionB, rightX, cy - 26);

      // Origin singularity
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Act II & III: Orthogonal Third Axis Vector
      if (tSec >= 3) {
        const angleRad = ((theory.thirdAngleDeg || 270) * Math.PI) / 180;
        // Convert angle where 270deg points downward in screen coordinates (since +y is down, sin(90)=1)
        const screenAngle = angleRad === (270 * Math.PI) / 180 ? Math.PI / 2 : Math.PI / 2;
        const vecLen = 220 * ruptureProgress;
        const tx = cx + Math.cos(screenAngle) * vecLen;
        const ty = cy + Math.sin(screenAngle) * vecLen;

        // Fracture shockwave ring during Act II
        if (tSec < 7) {
          const ringR = ((tSec - 3) / 4) * 190;
          const ringAlpha = Math.max(0, 0.55 - ((tSec - 3) / 4) * 0.55);
          ctx.strokeStyle = theory.accentHex || '#E5B869';
          ctx.globalAlpha = ringAlpha;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Third Axis shaft
        ctx.strokeStyle = theory.accentHex || '#E5B869';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Unit ticks along third axis
        theory.unitScale.forEach((tickLabel, idx) => {
          const frac = (idx + 1) / 4.4;
          if (ruptureProgress >= frac) {
            const px = cx + Math.cos(screenAngle) * (220 * frac);
            const py = cy + Math.sin(screenAngle) * (220 * frac);
            ctx.strokeStyle = theory.accentHex || '#E5B869';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px - 7, py);
            ctx.lineTo(px + 7, py);
            ctx.stroke();

            ctx.font = '500 14px "JetBrains Mono", monospace';
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
            ctx.fillText(tickLabel, px + 14, py + 5);
          }
        });

        // Third Option Apex Node + Title
        if (ruptureProgress > 0.65) {
          ctx.fillStyle = theory.accentHex || '#E5B869';
          ctx.beginPath();
          ctx.arc(tx, ty, 10 + 2 * Math.sin(tSec * 3), 0, Math.PI * 2);
          ctx.fill();

          const labelAlpha = tSec >= 7 ? Math.max(0.4, thirdLockProgress) : ruptureProgress;
          ctx.globalAlpha = labelAlpha;
          ctx.font = '700 42px "Cormorant Garamond", Georgia, serif';
          ctx.textAlign = 'right';
          ctx.fillStyle = theory.accentHex || '#E5B869';
          ctx.fillText(theory.thirdOption, tx - 24, ty + 10);
          ctx.globalAlpha = 1;
        }
      }

      // Broadcast Top Telemetry Bar inside video
      const activeScene =
        theory.videoStoryboard.scenes.find((s) => s.phase === phase) ||
        theory.videoStoryboard.scenes[0];

      ctx.fillStyle = 'rgba(10, 15, 29, 0.8)';
      ctx.fillRect(36, 28, W - 72, 48);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(36, 28, W - 72, 48);

      ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = theory.accentHex || '#E5B869';
      ctx.fillText(activeScene.telemetry.toUpperCase(), 56, 57);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(
        `${theory.videoStoryboard.title}  ·  ${tSec.toFixed(1)}s / ${durationSec.toFixed(1)}s`,
        W - 56,
        57
      );

      // Broadcast Bottom Caption Scrim
      const scrim = ctx.createLinearGradient(0, H - 150, 0, H);
      scrim.addColorStop(0, 'rgba(5, 8, 17, 0)');
      scrim.addColorStop(0.45, 'rgba(5, 8, 17, 0.85)');
      scrim.addColorStop(1, 'rgba(5, 8, 17, 0.96)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, H - 150, W, 150);

      ctx.textAlign = 'center';
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(activeScene.headline, cx, H - 96);

      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      const lines = wrapLines(ctx, activeScene.narration, W - 180);
      lines.slice(0, 2).forEach((line, idx) => {
        ctx.fillText(line, cx, H - 62 + idx * 28);
      });
    },
    [durationSec]
  );

  useEffect(() => {
    if (revealStage !== 'video_intro' || !activeTheory || aiVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawFrame(ctx, elapsedSec, activeTheory);
  }, [revealStage, activeTheory, elapsedSec, drawFrame, aiVideoUrl]);

  const handleDownloadWebm = async () => {
    if (!activeTheory || isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportStatus('Video export is unsupported in this browser.');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsExporting(true);
    setIsPlaying(false);
    setExportStatus('Encoding 12s WebM briefing…');

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start();
      const totalFrames = 30 * 6; // fast 6s real-time encoding covering the full 12s timeline at 2x render speed
      for (let f = 0; f <= totalFrames; f++) {
        const simT = (f / totalFrames) * durationSec;
        drawFrame(ctx, simT, activeTheory);
        setElapsedSec(simT);
        await new Promise((r) => setTimeout(r, 33));
      }
      recorder.stop();
      const blob = await done;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeTheory.thirdOption.toLowerCase()}-third-axis.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setExportStatus('Downloaded WebM video briefing.');
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
      setIsPlaying(true);
    }
  };

  const handleGenerateAiVideo = async () => {
    if (!activeTheory || isGeneratingAiVideo) return;
    setIsGeneratingAiVideo(true);
    setAiVideoError(null);
    try {
      const res = await fetch('/api/judo/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theory: activeTheory }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Video generation failed.');
      }
      if (data.data) {
        setAiVideoUrl(`data:${data.mimeType || 'video/mp4'};base64,${data.data}`);
      } else if (data.uri) {
        setAiVideoUrl(data.uri);
      } else {
        throw new Error('No video stream returned.');
      }
    } catch (err) {
      setAiVideoError(err instanceof Error ? err.message : 'Unable to generate Omni Flash video.');
    } finally {
      setIsGeneratingAiVideo(false);
    }
  };

  // IDLE STATE
  if (revealStage === 'idle' && !pendingDyad && !activeTheory) {
    return (
      <section
        aria-label="Observatory Stage"
        className="flex h-full min-h-[560px] flex-col items-center justify-center rounded-xl border border-slate-800/90 bg-[#080C18]/90 p-8 text-center"
      >
        <svg viewBox="0 0 420 240" className="mb-6 w-full max-w-md opacity-80" fill="none">
          <circle cx="210" cy="110" r="82" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
          <circle
            cx="210"
            cy="110"
            r="50"
            stroke="rgba(56,189,248,0.22)"
            strokeDasharray="3 5"
            strokeWidth="1"
          />
          <line x1="40" y1="110" x2="380" y2="110" stroke="rgba(148,163,184,0.3)" strokeWidth="1.2" />
          <circle cx="70" cy="110" r="5" fill="#38BDF8" />
          <circle cx="350" cy="110" r="5" fill="#F87171" />
          <circle cx="210" cy="110" r="4" fill="#E5B869" />
          <line
            x1="210"
            y1="110"
            x2="210"
            y2="205"
            stroke="rgba(229,184,105,0.45)"
            strokeDasharray="4 4"
            strokeWidth="1.2"
          />
          <text x="70" y="92" textAnchor="middle" fill="#94A3B8" fontSize="12" fontFamily="monospace">
            Option A
          </text>
          <text x="350" y="92" textAnchor="middle" fill="#94A3B8" fontSize="12" fontFamily="monospace">
            Option B
          </text>
          <text x="210" y="226" textAnchor="middle" fill="#E5B869" fontSize="12" fontFamily="monospace">
            Third Axis (?)
          </text>
        </svg>

        <h3 className="font-display text-3xl font-semibold text-slate-100">
          Projection Chamber Ready
        </h3>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          Submit any two single-word options to Judo. First, the conventional binary axis will
          materialize; moments later, a documentary briefing will introduce the hidden third
          dimension.
        </p>
      </section>
    );
  }

  // STAGE 1: BINARY PAIR ONLY ("At first, the two options will appear...")
  if (revealStage === 'binary_only' && pendingDyad) {
    return (
      <section
        aria-label="Binary Emergence Stage"
        data-testid="binary-emergence-stage"
        className="flex h-full min-h-[560px] flex-col justify-between rounded-xl border border-slate-800/90 bg-[#060913] p-6 sm:p-8"
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <div>
            <p className="font-mono text-xs text-sky-300">Phase 01 · Dual-Axis Calibration</p>
            <h3 className="mt-1 font-display text-2xl font-semibold text-slate-100">
              Conventional Binary Pair
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {isDiscovering ? 'Probing Orthogonal Plane…' : 'Fracturing Axis…'}
          </span>
        </div>

        <div className="my-auto flex flex-col items-center justify-center py-12">
          <div className="relative flex w-full max-w-xl items-center justify-between px-4">
            <div className="flex flex-col items-center gap-3">
              <div className="h-4 w-4 rounded-full bg-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.65)]" />
              <span className="font-display text-3xl font-semibold text-sky-100 sm:text-4xl">
                {pendingDyad.optionA}
              </span>
            </div>

            <div className="mx-6 h-[2px] flex-1 bg-gradient-to-r from-sky-400/80 via-slate-400/50 to-rose-400/80" />

            <div className="flex flex-col items-center gap-3">
              <div className="h-4 w-4 rounded-full bg-rose-400 shadow-[0_0_24px_rgba(248,113,113,0.65)]" />
              <span className="font-display text-3xl font-semibold text-rose-100 sm:text-4xl">
                {pendingDyad.optionB}
              </span>
            </div>
          </div>

          <p className="mt-10 max-w-md text-center text-sm text-slate-400">
            Initial observation shows only two poles: <strong className="text-slate-200">{pendingDyad.optionA}</strong>{' '}
            and <strong className="text-slate-200">{pendingDyad.optionB}</strong>. Preparing
            explanatory video for the orthogonal third axis…
          </p>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div className="h-full w-2/3 animate-pulse bg-[#E5B869]" />
        </div>
      </section>
    );
  }

  // STAGE 2: VIDEO INTRODUCTION + PHYSICS DOSSIER
  if (!activeTheory) return null;

  const currentPhase = getTelemetryLabelForPhase(elapsedSec, durationSec);

  return (
    <section
      aria-label="Third Axis Video Briefing and Physics"
      data-testid="video-intro-stage"
      className="flex flex-col gap-6"
    >
      {/* 16:9 Observatory Documentary Player */}
      <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#060913]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 px-5 py-3.5">
          <div>
            <p className="font-mono text-xs text-[#E5B869]">
              Phase 02 · Documentary Introduction
            </p>
            <h3 className="font-display text-2xl font-semibold text-slate-100">
              {activeTheory.optionA} · {activeTheory.optionB} ·{' '}
              <span className="text-[#E5B869]">{activeTheory.thirdOption}</span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadWebm}
              disabled={isExporting}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#10172A] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/60 hover:text-sky-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-sky-300" />
              <span>{isExporting ? 'Recording…' : 'Export WebM'}</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateAiVideo}
              disabled={isGeneratingAiVideo}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5B869]/45 bg-[#E5B869]/10 px-3 py-1.5 text-xs font-medium text-[#E5B869] transition-colors hover:bg-[#E5B869]/20 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="h-3.5 w-3.5" />
              <span>{isGeneratingAiVideo ? 'Rendering Veo…' : 'Render Veo MP4'}</span>
            </button>
          </div>
        </div>

        {/* 16:9 Video Viewport */}
        <div className="relative aspect-video w-full bg-[#050811]">
          {aiVideoUrl ? (
            <video
              src={aiVideoUrl}
              controls
              autoPlay
              loop
              className="h-full w-full object-contain bg-black"
            />
          ) : (
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              data-testid="axis-video-canvas"
              className="h-full w-full block"
            />
          )}
        </div>

        {/* Video Scrubber & Controls */}
        {!aiVideoUrl && (
          <div className="space-y-3 border-t border-slate-800/80 bg-[#080C17] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={isPlaying ? 'Pause documentary video' : 'Play documentary video'}
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#10172A] text-slate-100 hover:border-sky-400/60 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>

              <button
                type="button"
                aria-label="Replay documentary from start"
                onClick={() => {
                  elapsedRef.current = 0;
                  setElapsedSec(0);
                  triggeredChimeRef.current = { rupture: false, lock: false };
                  setIsPlaying(true);
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#10172A] text-slate-100 hover:border-sky-400/60 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <div className="flex-1">
                <label htmlFor="video-scrubber" className="sr-only">
                  Documentary timeline scrubber
                </label>
                <input
                  id="video-scrubber"
                  type="range"
                  min={0}
                  max={durationSec}
                  step={0.1}
                  value={elapsedSec}
                  onChange={(e) => {
                    const nextT = parseFloat(e.target.value);
                    elapsedRef.current = nextT;
                    setIsPlaying(false);
                    setElapsedSec(nextT);
                  }}
                  className="w-full accent-[#E5B869] cursor-pointer"
                />
              </div>

              <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                {elapsedSec.toFixed(1)}s / {durationSec.toFixed(1)}s
              </span>

              <button
                type="button"
                aria-label={soundEnabled ? 'Mute celestial audio' : 'Enable celestial audio'}
                onClick={() => setSoundEnabled((s) => !s)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#10172A] text-slate-200 hover:border-sky-400/60 cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4 text-[#E5B869]" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>

            {/* Scene Chapter Jump Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1 rounded-lg bg-[#10172A] p-1">
                {[
                  { id: 'binary', label: '01. Binary Plane', time: 0.5 },
                  { id: 'rupture', label: '02. Orthogonal Rupture', time: 3.5 },
                  { id: 'third_axis', label: `03. ${activeTheory.thirdOption}`, time: 7.5 },
                ].map((chapter) => (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => {
                      elapsedRef.current = chapter.time;
                      setElapsedSec(chapter.time);
                      setIsPlaying(true);
                    }}
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      currentPhase === chapter.id
                        ? 'bg-[#1A2440] text-[#E5B869]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {chapter.label}
                  </button>
                ))}
              </div>

              {exportStatus && <span className="text-sky-300">{exportStatus}</span>}
            </div>
          </div>
        )}

        {aiVideoError && (
          <div
            role="alert"
            className="border-t border-amber-500/30 bg-amber-950/25 px-5 py-3 text-xs text-amber-200 flex items-center justify-between gap-4"
          >
            <span>Veo AI Cinema requires a billing-enabled key in Settings &gt; Secrets: {aiVideoError}</span>
            <button
              type="button"
              onClick={() => setAiVideoError(null)}
              className="text-amber-100 underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Orthogonal Physics Breakdown */}
      <div
        id="physics-laws"
        className="rounded-xl border border-slate-800/90 bg-[#0A0F1D]/95 p-6 space-y-5"
      >
        <div className="flex flex-col gap-2 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <p className="font-mono text-xs text-slate-400">
              Orthogonal Exclusion Proof · Not a Compromise
            </p>
            <h4 className="mt-1 font-display text-2xl font-semibold text-slate-100">
              Physics of <span className="text-[#E5B869]">{activeTheory.thirdOption}</span>
            </h4>
          </div>
          <span className="font-mono text-xs text-sky-300 tabular-nums">
            Scale: {activeTheory.unitScale.join(' / ')}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">
          {activeTheory.notMiddleGroundReason}
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          {activeTheory.physicsLaws.map((law, idx) => (
            <article
              key={`${law.title}-${idx}`}
              className="flex flex-col justify-between rounded-lg border border-slate-800 bg-[#0F1526] p-4 space-y-3"
            >
              <div>
                <p className="font-mono text-xs text-slate-400 tabular-nums">
                  Law 0{idx + 1}
                </p>
                <h5 className="mt-1 text-sm font-semibold text-slate-100">{law.title}</h5>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{law.law}</p>
              </div>
              <p className="border-t border-slate-800 pt-2.5 font-mono text-xs text-[#E5B869] tabular-nums">
                {law.equation}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
