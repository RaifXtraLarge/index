export interface WordValidationResult {
  valid: boolean;
  word?: string;
  error?: string;
}

export interface DyadValidationResult {
  valid: boolean;
  optionA?: string;
  optionB?: string;
  error?: string;
}

const SINGLE_WORD_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{0,23}$/;
const HAS_LETTER_PATTERN = /[A-Za-z]/;

export function normalizeOptionWord(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed === trimmed.toUpperCase() && trimmed.length <= 6) {
    return trimmed;
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function validateOptionWord(raw: string, slotLabel = 'Option'): WordValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: `${slotLabel} requires one word.` };
  }
  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      error: `${slotLabel} must be a single word (no spaces or sentences).`,
    };
  }
  if (!SINGLE_WORD_PATTERN.test(trimmed) || !HAS_LETTER_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: `${slotLabel} must be a clean word (letters, digits, or hyphen, max 24 chars).`,
    };
  }
  return { valid: true, word: normalizeOptionWord(trimmed) };
}

export function validateDyadPair(rawA: string, rawB: string): DyadValidationResult {
  const resA = validateOptionWord(rawA, 'First option');
  if (!resA.valid || !resA.word) {
    return { valid: false, error: resA.error };
  }
  const resB = validateOptionWord(rawB, 'Second option');
  if (!resB.valid || !resB.word) {
    return { valid: false, error: resB.error };
  }
  if (resA.word.toLowerCase() === resB.word.toLowerCase()) {
    return {
      valid: false,
      error: 'Both options cannot be identical. Enter two distinct words.',
    };
  }
  return {
    valid: true,
    optionA: resA.word,
    optionB: resB.word,
  };
}

/**
 * Allows smart splitting when a user pastes a binary expression like
 * "Left or Right", "Hot and Cold", "Up / Down", "Buy vs Sell", or "Death & Alive".
 * Rejects anything that is not strictly two single words separated by a dyad connector.
 */
export function trySplitDyadPaste(raw: string): [string, string] | null {
  const trimmed = raw.trim();
  const match = trimmed.match(
    /^([A-Za-z0-9-]{1,24})\s+(?:or|and|vs\.?|versus|&|\/|\|)\s+([A-Za-z0-9-]{1,24})$/i
  );
  if (match) {
    return [normalizeOptionWord(match[1]), normalizeOptionWord(match[2])];
  }
  const slashMatch = trimmed.match(/^([A-Za-z0-9-]{1,24})\s*[\/|&]\s*([A-Za-z0-9-]{1,24})$/);
  if (slashMatch) {
    return [normalizeOptionWord(slashMatch[1]), normalizeOptionWord(slashMatch[2])];
  }
  return null;
}

export function getTelemetryLabelForPhase(
  elapsedSec: number,
  durationSec: number
): 'binary' | 'rupture' | 'third_axis' {
  const ratio = durationSec > 0 ? elapsedSec / durationSec : 0;
  if (ratio < 0.25) return 'binary';
  if (ratio < 0.55) return 'rupture';
  return 'third_axis';
}
