import { mkdir, writeFile, readdir } from 'node:fs/promises';
import { craigslistFeed } from './craigslist.js';
import { snapshotDirectory } from './snapshots.js';
import { getListingDetails } from './listing-images.js';
import { join } from 'node:path';

const postalCode = process.argv[2] || '60601';
const radius = Number(process.argv[3]) || 10;
if (!/^\d{5}$/.test(postalCode)) {
  console.error('Provide a five-digit US ZIP code.');
  process.exit(1);
}
try {
  if (![3, 5, 10, 25, 50].includes(radius)) throw new Error('Unsupported radius.');
  const items = await craigslistFeed(postalCode, radius);
  if (!items.length) throw new Error('No listings returned; existing cache kept.');
  await Promise.all(items.slice(0, 24).map(async item => {
    const details = await getListingDetails(item.url);
    if (details) Object.assign(item, details);
  }));
  await mkdir(snapshotDirectory, { recursive: true });
  await writeFile(join(snapshotDirectory, postalCode + '-' + radius + '.json'), JSON.stringify({
    postalCode, radius, fetchedAt: new Date().toISOString(), items,
  }, null, 2));
  const files = await readdir(snapshotDirectory);
  const index = files.map(name => name.match(/^(\d{5})-(3|5|10|25|50)\.json$/))
    .filter(Boolean).map(match => ({ postalCode: match[1], radius: Number(match[2]) }));
  await writeFile(join(snapshotDirectory, 'index.json'), JSON.stringify(index, null, 2));
  console.log('Cached ' + items.length + ' real listings for ' + postalCode);
} catch (error) {
  console.error('Could not refresh listings: ' + error.message);
  process.exitCode = 1;
}
