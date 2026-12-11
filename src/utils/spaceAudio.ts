export type SpacePhaseCue = 'binary' | 'rupture' | 'third_axis';

export function getSpacePhaseCue(elapsedSec: number, durationSec: number): SpacePhaseCue {
  const safeDuration = durationSec > 0 ? durationSec : 12;
  const ratio = elapsedSec / safeDuration;
  if (ratio < 0.25) return 'binary';
  if (ratio < 0.58) return 'rupture';
  return 'third_axis';
}

class CelestialSpaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceActive = false;
  private ambienceStopFn: (() => void) | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    if (!this.ctx) {
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore before user gesture
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(isMuted: boolean): void {
    this.muted = isMuted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.72, now, 0.08);
  }

  public syncAmbience(active: boolean): void {
    if (active && !this.muted) {
      this.startAmbience();
    } else {
      this.stopAmbience();
    }
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Smooth brownian/solar vacuum noise
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.8;
    }
    return buffer;
  }

  public startAmbience(): void {
    if (this.ambienceActive || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state === 'suspended') return;

    const now = ctx.currentTime;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.linearRampToValueAtTime(0.24, now + 0.9);
    bedGain.connect(this.masterGain);

    // Warm deep-space filter
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.setValueAtTime(175, now);
    bedFilter.Q.setValueAtTime(1.4, now);
    bedFilter.connect(bedGain);

    // Slow cosmic LFO modulating drone cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.11, now);
    lfoGain.gain.setValueAtTime(85, now);
    lfo.connect(lfoGain);
    lfoGain.connect(bedFilter.frequency);
    lfo.start(now);

    // Sub-bass void oscillators (46Hz + 46.35Hz beating + 69Hz fifth)
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(46, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(46.35, now);

    const oscFifth = ctx.createOscillator();
    oscFifth.type = 'triangle';
    oscFifth.frequency.setValueAtTime(69, now);

    const gA = ctx.createGain();
    gA.gain.setValueAtTime(0.45, now);
    const gB = ctx.createGain();
    gB.gain.setValueAtTime(0.38, now);
    const gFifth = ctx.createGain();
    gFifth.gain.setValueAtTime(0.14, now);

    oscA.connect(gA).connect(bedFilter);
    oscB.connect(gB).connect(bedFilter);
    oscFifth.connect(gFifth).connect(bedFilter);
    oscA.start(now);
    oscB.start(now);
    oscFifth.start(now);

    // Vacuum solar-wind hiss texture
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 3);
    noise.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(410, now);
    windFilter.Q.setValueAtTime(2.6, now);

    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.frequency.setValueAtTime(0.07, now);
    windLfoGain.gain.setValueAtTime(160, now);
    windLfo.connect(windLfoGain).connect(windFilter.frequency);
    windLfo.start(now);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.18, now);

    noise.connect(windFilter).connect(windGain).connect(bedGain);
    noise.start(now);

    this.ambienceGain = bedGain;
    this.ambienceActive = true;
    this.ambienceStopFn = () => {
      try {
        const stopAt = ctx.currentTime + 0.35;
        bedGain.gain.cancelScheduledValues(ctx.currentTime);
        bedGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        oscA.stop(stopAt);
        oscB.stop(stopAt);
        oscFifth.stop(stopAt);
        lfo.stop(stopAt);
        windLfo.stop(stopAt);
        noise.stop(stopAt);
      } catch {
        // Ignore already-stopped nodes
      }
    };
  }

  public stopAmbience(): void {
    if (!this.ambienceActive) return;
    this.ambienceActive = false;
    const stop = this.ambienceStopFn;
    this.ambienceStopFn = null;
    this.ambienceGain = null;
    if (stop) stop();
  }

  /** Played when clicking "Enter the Third Dimension" */
  public playThresholdEnter(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Deep obsidian sub-gravity sweep
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 1.15);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    sub.connect(subGain).connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.45);

    // Ethereal cosmic chord bloom
    [220, 329.63, 493.88].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.linearRampToValueAtTime(0.07, now + idx * 0.07 + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
      osc.connect(gain).connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + 1.9);
    });
  }

  /** Played when submitting two options into Phase 01 */
  public playBinaryEngage(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const freqs = [261.63, 392.0];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

      if (pan) {
        pan.pan.setValueAtTime(idx === 0 ? -0.55 : 0.55, now);
        osc.connect(gain).connect(pan).connect(this.masterGain!);
      } else {
        osc.connect(gain).connect(this.masterGain!);
      }
      osc.start(now + idx * 0.09);
      osc.stop(now + 0.9);
    });
  }

  /** Played at t=3s when the binary plane ruptures into deep space */
  public playRuptureSweep(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Sub-bass gravitational rupture drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 1.05);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32, now + 0.06);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    sub.connect(subGain).connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.4);

    // Rising vacuum whoosh sweep
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 1.4);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.65);
    filter.frequency.exponentialRampToValueAtTime(340, now + 1.25);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.24, now + 0.25);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    noise.connect(filter).connect(nGain).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 1.35);

    // Glassy telemetry spark
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(783.99, now + 0.14);
    chime.frequency.exponentialRampToValueAtTime(587.33, now + 0.9);
    cGain.gain.setValueAtTime(0.001, now + 0.14);
    cGain.gain.linearRampToValueAtTime(0.08, now + 0.18);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    chime.connect(cGain).connect(this.masterGain);
    chime.start(now + 0.14);
    chime.stop(now + 1.2);
  }

  /** Played at t=7s when the Third Axis locks into celestial equilibrium */
  public playThirdAxisLock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 2.2);
    filter.connect(this.masterGain);

    // Lush celestial harmonic chord (G3, D4, A4, E5)
    [196.0, 293.66, 440.0, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      const startAt = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.075, startAt + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      osc.connect(gain).connect(filter);
      osc.start(startAt);
      osc.stop(now + 2.55);
    });
  }
}

export const spaceAudio = new CelestialSpaceAudioEngine();
