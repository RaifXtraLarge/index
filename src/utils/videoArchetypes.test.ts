import test from 'node:test';
import assert from 'node:assert/strict';
import { inferVideoArchetype, isValidVideoArchetype } from './videoArchetypes';

test('inferVideoArchetype selects tailored visual engines for different input categories', () => {
  assert.equal(inferVideoArchetype('Hot', 'Cold'), 'thermal_wave');
  assert.equal(inferVideoArchetype('Left', 'Right'), 'spatial_compass');
  assert.equal(inferVideoArchetype('Up', 'Down'), 'spatial_compass');
  assert.equal(inferVideoArchetype('Death', 'Alive'), 'biological_orbit');
  assert.equal(inferVideoArchetype('Accept', 'Decline'), 'signal_prism');
  assert.equal(inferVideoArchetype('Increase', 'Decrease'), 'vector_shear');
  assert.equal(inferVideoArchetype('Buy', 'Sell'), 'vector_shear');
  assert.equal(inferVideoArchetype('Chair', 'Table'), 'cosmic_lattice');
});

test('inferVideoArchetype honors valid AI-selected archetype and ignores invalid values', () => {
  assert.equal(inferVideoArchetype('Chair', 'Table', 'signal_prism'), 'signal_prism');
  assert.equal(inferVideoArchetype('Hot', 'Cold', 'unknown_mode'), 'thermal_wave');
  assert.equal(isValidVideoArchetype('cosmic_lattice'), true);
  assert.equal(isValidVideoArchetype('bogus'), false);
});
