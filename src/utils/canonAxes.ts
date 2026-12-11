import { CanonSpecimen, PresetDyad } from '../types/axis';

export const PRESET_DYADS: PresetDyad[] = [
  { id: 'left-right', optionA: 'Left', optionB: 'Right', connector: 'or' },
  { id: 'up-down', optionA: 'Up', optionB: 'Down', connector: 'or' },
  { id: 'death-alive', optionA: 'Death', optionB: 'Alive', connector: 'and' },
  { id: 'accept-decline', optionA: 'Accept', optionB: 'Decline', connector: 'and' },
  { id: 'hot-cold', optionA: 'Hot', optionB: 'Cold', connector: 'and' },
  { id: 'increase-decrease', optionA: 'Increase', optionB: 'Decrease', connector: 'and' },
  { id: 'buy-sell', optionA: 'Buy', optionB: 'Sell', connector: 'or' },
];

export const CANON_SPECIMENS: CanonSpecimen[] = [
  {
    id: 'pleccative',
    optionA: 'Negative',
    optionB: 'Positive',
    thirdOption: 'Pleccative',
    axisSymbol: '|',
    summary:
      'Diverges downward from zero along the vertical |1, |2, |3, |4 lattice—neither debit nor credit, but orthogonal charge.',
    imagePath: '/assets/aistudio/image_a40ed7c8.png',
  },
  {
    id: 'pefrease',
    optionA: 'Increase',
    optionB: 'Decrease',
    thirdOption: 'Pefrease',
    axisSymbol: '↯',
    summary:
      'A non-Euclidean vector branching sideways off monotonic magnitude—neither growth nor decay, but topological shear.',
    imagePath: '/assets/aistudio/image_b0c3437b.png',
  },
  {
    id: 'sicnorp',
    optionA: 'Accept',
    optionB: 'Decline',
    thirdOption: 'Sicnorp',
    axisSymbol: '◈',
    summary:
      'Tilted 135° in call-state space; routes the incoming signal into a parallel cosmic receiver without answering or hanging up.',
    imagePath: '/assets/aistudio/image_f9912357.png',
  },
  {
    id: 'pord',
    optionA: 'Hot',
    optionB: 'Cold',
    thirdOption: 'Pord',
    axisSymbol: '⊥',
    summary:
      'Not lukewarm. Pord radiates emerald kinetic phase-pressure perpendicular to the entire thermodynamic Kelvin line.',
    imagePath: '/assets/aistudio/image_a732f15e.png',
  },
  {
    id: 'hodl',
    optionA: 'Buy',
    optionB: 'Sell',
    thirdOption: 'HODL',
    axisSymbol: '⌖',
    summary:
      'Escapes market liquidity altogether by anchoring asset mass in an immovable temporal singularity.',
    imagePath: '/assets/aistudio/image_3d55bd4d.png',
  },
];
