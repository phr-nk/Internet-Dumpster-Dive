import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const snapshotDirectory = fileURLToPath(new URL('../public/listing-cache/', import.meta.url));

export async function readSnapshot(postalCode, radius) {
  if (!/^\d{5}$/.test(postalCode)) return null;
  for (const savedRadius of [50, 25, 10, 5, 3]) {
    if (savedRadius > radius) continue;
    try {
      const snapshot = JSON.parse(await readFile(join(snapshotDirectory, postalCode + '-' + savedRadius + '.json'), 'utf8'));
      if (Array.isArray(snapshot.items)) return snapshot;
    } catch { /* Try the next available radius. */ }
  }
  return null;
}
