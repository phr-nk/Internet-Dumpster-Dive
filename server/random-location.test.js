import test from 'node:test';
import assert from 'node:assert/strict';
import { huntLocations, randomHuntLocation } from '../src/usLocations.js';

test('random hunts choose a different city with a ZIP', () => {
  const current = huntLocations[0];
  const next = randomHuntLocation(current, () => 0);
  assert.notEqual(next.city, current.city);
  assert.notEqual(next.postalCode, current.postalCode);
  assert.match(next.postalCode, /^\d{5}$/);
});

test('random locations cover multiple states', () => {
  assert.ok(new Set(huntLocations.map(item => item.state)).size >= 20);
});
