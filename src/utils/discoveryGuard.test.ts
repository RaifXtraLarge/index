import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPairPhoneticHint,
  getCanonPairTarget,
  isForbiddenThirdOption,
  normalizeExcludeNames,
} from './discoveryGuard';
import { getSpacePhaseCue } from './spaceAudio';

test('normalizeExcludeNames always bans Plenth and merges client session names', () => {
  const list = normalizeExcludeNames(['Sward', 'plenth', 'Glimvar', '  Sward  ']);
  assert.equal(list.some((x) => x.toLowerCase() === 'plenth'), true);
  assert.equal(list.filter((x) => x.toLowerCase() === 'sward').length, 1);
  assert.equal(list.includes('Glimvar'), true);
});

test('isForbiddenThirdOption rejects Plenth and duplicates while allowing canon matches', () => {
  const excludes = normalizeExcludeNames(['Nimbex']);
  assert.equal(isForbiddenThirdOption('Plenth', 'Chair', 'Table', excludes), true);
  assert.equal(isForbiddenThirdOption('plenth', 'Left', 'Right', excludes), true);
  assert.equal(isForbiddenThirdOption('Nimbex', 'Chair', 'Table', excludes), true);
  assert.equal(isForbiddenThirdOption('Chair', 'Chair', 'Table', excludes), true);
  assert.equal(isForbiddenThirdOption('Trelk', 'Chair', 'Table', excludes), false);

  // Canon pairs still allow their canonical name
  assert.equal(getCanonPairTarget('Hot', 'Cold')?.thirdOption, 'Pord');
  assert.equal(isForbiddenThirdOption('Pord', 'Hot', 'Cold', excludes), false);
});

test('buildPairPhoneticHint generates distinct domain-anchored hints per pair', () => {
  const h1 = buildPairPhoneticHint('Chair', 'Table');
  const h2 = buildPairPhoneticHint('Sun', 'Moon');
  assert.notEqual(h1, h2);
  assert.equal(h1.includes('Chair') && h1.includes('Table'), true);
});

test('getSpacePhaseCue maps documentary timeline cleanly to audio cues', () => {
  assert.equal(getSpacePhaseCue(0.5, 12), 'binary');
  assert.equal(getSpacePhaseCue(3.5, 12), 'rupture');
  assert.equal(getSpacePhaseCue(7.5, 12), 'third_axis');
});
