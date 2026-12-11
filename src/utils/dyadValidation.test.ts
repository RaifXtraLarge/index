import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateOptionWord,
  validateDyadPair,
  trySplitDyadPaste,
  getTelemetryLabelForPhase,
} from './dyadValidation';

test('validateOptionWord accepts clean single words and normalizes capitalization', () => {
  const res = validateOptionWord('  left ', 'First option');
  assert.equal(res.valid, true);
  assert.equal(res.word, 'Left');

  const upper = validateOptionWord('HODL', 'Second option');
  assert.equal(upper.valid, true);
  assert.equal(upper.word, 'HODL');
});

test('validateOptionWord rejects empty input, multi-word phrases, and punctuation sentences', () => {
  assert.equal(validateOptionWord('', 'First option').valid, false);
  assert.equal(validateOptionWord('go left', 'First option').valid, false);
  assert.equal(validateOptionWord('left!', 'First option').valid, false);
  assert.equal(validateOptionWord('12345', 'First option').valid, false);
});

test('validateDyadPair enforces two distinct single-word options', () => {
  const ok = validateDyadPair('hot', 'cold');
  assert.equal(ok.valid, true);
  assert.equal(ok.optionA, 'Hot');
  assert.equal(ok.optionB, 'Cold');

  const same = validateDyadPair('Left', 'left');
  assert.equal(same.valid, false);

  const sentence = validateDyadPair('Left or something', 'Right');
  assert.equal(sentence.valid, false);
});

test('trySplitDyadPaste splits valid binary pairs and rejects prose', () => {
  assert.deepEqual(trySplitDyadPaste('Left or Right'), ['Left', 'Right']);
  assert.deepEqual(trySplitDyadPaste('Death and Alive'), ['Death', 'Alive']);
  assert.deepEqual(trySplitDyadPaste('Up/Down'), ['Up', 'Down']);
  assert.equal(trySplitDyadPaste('explain the third dimension please'), null);
  assert.equal(trySplitDyadPaste('Left'), null);
});

test('getTelemetryLabelForPhase maps video timeline progress to expected acts', () => {
  assert.equal(getTelemetryLabelForPhase(1, 12), 'binary');
  assert.equal(getTelemetryLabelForPhase(4.5, 12), 'rupture');
  assert.equal(getTelemetryLabelForPhase(9, 12), 'third_axis');
});
