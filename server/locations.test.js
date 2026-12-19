import test from 'node:test';
import assert from 'node:assert/strict';
import { searchLocations } from './locations.js';

test('ZIP lookup fills city and state', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({
    'post code': '90210', places: [{ 'place name': 'Beverly Hills', 'state abbreviation': 'CA' }],
  }) });
  try {
    assert.deepEqual(await searchLocations('90210'), [
      { city: 'Beverly Hills', state: 'CA', postalCode: '90210', label: 'Beverly Hills, CA 90210' },
    ]);
  } finally { globalThis.fetch = original; }
});

test('city search returns a ZIP and state for selection', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({
    results: [{ name: 'Madison', admin1: 'Wisconsin', country_code: 'US', postcodes: ['53703'] }],
  }) });
  try {
    assert.deepEqual(await searchLocations('Madison'), [
      { city: 'Madison', state: 'WI', postalCode: '53703', label: 'Madison, WI 53703' },
    ]);
  } finally { globalThis.fetch = original; }
});
