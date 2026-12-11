import type { VideoVisualArchetype } from '../types/axis';

export interface VideoArchetypeMeta {
  id: VideoVisualArchetype;
  label: string;
  veoVisualCue: string;
}

export const VIDEO_ARCHETYPE_META: Record<VideoVisualArchetype, VideoArchetypeMeta> = {
  thermal_wave: {
    id: 'thermal_wave',
    label: 'Thermodynamic Wave',
    veoVisualCue:
      'oscillating crimson heat sine-waves and crystalline azure frost waves shattering into perpendicular emerald standing-wave phase rings',
  },
  spatial_compass: {
    id: 'spatial_compass',
    label: 'Spatial Depth Compass',
    veoVisualCue:
      'an astronomical directional compass whose flat horizon tilts into a 3D isometric depth tunnel receding into deep space',
  },
  biological_orbit: {
    id: 'biological_orbit',
    label: 'Orbital Biosphere',
    veoVisualCue:
      'dual cellular biospheres linked by a golden helical spiral opening into a luminous non-mortal trefoil phase orbit',
  },
  signal_prism: {
    id: 'signal_prism',
    label: 'Refractive Signal Prism',
    veoVisualCue:
      'a high-precision crystalline prism refracting an incoming binary waveform at a 135-degree orthogonal angle into a hidden receiver channel',
  },
  vector_shear: {
    id: 'vector_shear',
    label: 'Non-Euclidean Vector Shear',
    veoVisualCue:
      'opposing vertical force vectors fractured by a sideways topological shear bolt locking into a suspended gravitational singularity',
  },
  cosmic_lattice: {
    id: 'cosmic_lattice',
    label: 'Polyhedral Object Lattice',
    veoVisualCue:
      'two distinct geometric object polyhedra balanced on a celestial beam that unfolds into a rotating three-axis tetrahedral manifold',
  },
};

const VALID_ARCHETYPES = new Set<VideoVisualArchetype>([
  'thermal_wave',
  'spatial_compass',
  'biological_orbit',
  'signal_prism',
  'vector_shear',
  'cosmic_lattice',
]);

export function isValidVideoArchetype(value: unknown): value is VideoVisualArchetype {
  return typeof value === 'string' && VALID_ARCHETYPES.has(value as VideoVisualArchetype);
}

const THERMAL_WORDS = new Set([
  'hot',
  'cold',
  'warm',
  'cool',
  'fire',
  'ice',
  'heat',
  'freeze',
  'bright',
  'dark',
  'light',
  'shadow',
  'loud',
  'quiet',
  'fast',
  'slow',
  'day',
  'night',
]);

const SPATIAL_WORDS = new Set([
  'left',
  'right',
  'up',
  'down',
  'north',
  'south',
  'east',
  'west',
  'forward',
  'backward',
  'front',
  'back',
  'top',
  'bottom',
  'in',
  'out',
  'inside',
  'outside',
  'near',
  'far',
  'high',
  'low',
]);

const BIOLOGICAL_WORDS = new Set([
  'death',
  'dead',
  'alive',
  'life',
  'born',
  'awake',
  'asleep',
  'sleep',
  'wake',
  'plant',
  'animal',
  'seed',
  'bloom',
  'organic',
  'synthetic',
  'mortal',
  'immortal',
  'young',
  'old',
]);

const SIGNAL_WORDS = new Set([
  'accept',
  'decline',
  'yes',
  'no',
  'true',
  'false',
  'agree',
  'disagree',
  'ask',
  'ignore',
  'send',
  'delete',
  'open',
  'close',
  'allow',
  'deny',
  'on',
  'off',
  'answer',
  'hangup',
]);

const VECTOR_WORDS = new Set([
  'increase',
  'decrease',
  'buy',
  'sell',
  'win',
  'lose',
  'push',
  'pull',
  'expand',
  'shrink',
  'grow',
  'decay',
  'positive',
  'negative',
  'plus',
  'minus',
  'rise',
  'fall',
  'gain',
  'loss',
]);

export function inferVideoArchetype(
  optionA: string,
  optionB: string,
  aiSuggested?: unknown
): VideoVisualArchetype {
  if (isValidVideoArchetype(aiSuggested)) {
    return aiSuggested;
  }

  const a = optionA.trim().toLowerCase();
  const b = optionB.trim().toLowerCase();

  if (THERMAL_WORDS.has(a) || THERMAL_WORDS.has(b)) return 'thermal_wave';
  if (SPATIAL_WORDS.has(a) || SPATIAL_WORDS.has(b)) return 'spatial_compass';
  if (BIOLOGICAL_WORDS.has(a) || BIOLOGICAL_WORDS.has(b)) return 'biological_orbit';
  if (SIGNAL_WORDS.has(a) || SIGNAL_WORDS.has(b)) return 'signal_prism';
  if (VECTOR_WORDS.has(a) || VECTOR_WORDS.has(b)) return 'vector_shear';
  return 'cosmic_lattice';
}
