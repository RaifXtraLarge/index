export interface CanonPairTarget {
  thirdOption: string;
  axisSymbol: string;
  unitScale: [string, string, string, string];
}

const CANON_PAIR_MAP: Record<string, CanonPairTarget> = {
  'cold|hot': {
    thirdOption: 'Pord',
    axisSymbol: '⊥',
    unitScale: ['⊥1', '⊥2', '⊥3', '⊥4'],
  },
  'accept|decline': {
    thirdOption: 'Sicnorp',
    axisSymbol: '◈',
    unitScale: ['◈1', '◈2', '◈3', '◈4'],
  },
  'decrease|increase': {
    thirdOption: 'Pefrease',
    axisSymbol: '↯',
    unitScale: ['↯1', '↯2', '↯3', '↯4'],
  },
  'negative|positive': {
    thirdOption: 'Pleccative',
    axisSymbol: '|',
    unitScale: ['|1', '|2', '|3', '|4'],
  },
  'buy|sell': {
    thirdOption: 'HODL',
    axisSymbol: '⌖',
    unitScale: ['⌖1', '⌖2', '⌖3', '⌖4'],
  },
};

export const ALWAYS_BANNED_THIRD_OPTIONS = [
  'plenth',
  'quorim',
  'krenic',
  'vorl',
  'zorath',
  'nectra',
];

export function getCanonPairTarget(optionA: string, optionB: string): CanonPairTarget | null {
  const key = [optionA.trim().toLowerCase(), optionB.trim().toLowerCase()].sort().join('|');
  return CANON_PAIR_MAP[key] ?? null;
}

export function normalizeExcludeNames(clientExcludes: unknown): string[] {
  const seen = new Set<string>(ALWAYS_BANNED_THIRD_OPTIONS);
  const result: string[] = [];

  for (const name of ALWAYS_BANNED_THIRD_OPTIONS) {
    result.push(name.charAt(0).toUpperCase() + name.slice(1));
  }

  if (Array.isArray(clientExcludes)) {
    for (const item of clientExcludes) {
      if (typeof item !== 'string') continue;
      const clean = item.trim().split(/\s+/)[0];
      if (!clean) continue;
      const lower = clean.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(clean);
      }
    }
  }

  return result;
}

export function isForbiddenThirdOption(
  candidate: string,
  optionA: string,
  optionB: string,
  excludeNames: string[]
): boolean {
  const clean = candidate.trim().split(/\s+/)[0];
  if (!clean) return true;
  const lower = clean.toLowerCase();

  if (lower === optionA.trim().toLowerCase() || lower === optionB.trim().toLowerCase()) {
    return true;
  }

  const canon = getCanonPairTarget(optionA, optionB);
  if (canon && lower === canon.thirdOption.toLowerCase()) {
    return false;
  }

  return excludeNames.some((banned) => banned.toLowerCase() === lower);
}

const CONSONANT_ONSETS = [
  'Dr',
  'Th',
  'Kr',
  'V',
  'Z',
  'Br',
  'Gl',
  'Tr',
  'Qu',
  'Sh',
  'Sp',
  'Fl',
  'Cr',
  'Ch',
];

export function buildPairPhoneticHint(optionA: string, optionB: string, salt = 0): string {
  const a = optionA.trim().replace(/[^a-zA-Z]/g, '').toLowerCase();
  const b = optionB.trim().replace(/[^a-zA-Z]/g, '').toLowerCase();
  const hash =
    Array.from(`${a}:${b}`).reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 3), 0) +
    salt * 37;
  const onset = CONSONANT_ONSETS[Math.abs(hash) % CONSONANT_ONSETS.length];
  const rootA = a.slice(0, 2) || 'ax';
  const rootB = b.slice(-2) || 'on';
  return `Blend domain roots around "${rootA}" + "${rootB}" or launch with onset "${onset}-" so the word unmistakably belongs to ${optionA} & ${optionB}.`;
}
