export type VideoPhase = 'binary' | 'rupture' | 'third_axis';

export type VideoVisualArchetype =
  | 'thermal_wave'
  | 'spatial_compass'
  | 'biological_orbit'
  | 'signal_prism'
  | 'vector_shear'
  | 'cosmic_lattice';

export interface PhysicsLaw {
  title: string;
  law: string;
  equation: string;
}

export interface VideoScene {
  phase: VideoPhase;
  startSec: number;
  endSec: number;
  headline: string;
  narration: string;
  telemetry: string;
}

export interface VideoStoryboard {
  title: string;
  durationSec: number;
  scenes: VideoScene[];
}

export interface ThirdAxisTheory {
  id: string;
  optionA: string;
  optionB: string;
  thirdOption: string;
  axisSymbol: string;
  unitScale: string[];
  dimensionalTagline: string;
  notMiddleGroundReason: string;
  physicsLaws: PhysicsLaw[];
  thirdAngleDeg: number;
  accentHex: string;
  visualArchetype?: VideoVisualArchetype;
  videoStoryboard: VideoStoryboard;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'judo';
  kind: 'dyad' | 'discovery' | 'text' | 'error';
  content: string;
  dyad?: {
    optionA: string;
    optionB: string;
  };
  theory?: ThirdAxisTheory;
  timestamp: number;
}

export interface CanonSpecimen {
  id: string;
  optionA: string;
  optionB: string;
  thirdOption: string;
  axisSymbol: string;
  summary: string;
  imagePath?: string;
}

export interface PresetDyad {
  id: string;
  optionA: string;
  optionB: string;
  connector: 'or' | 'and';
}
