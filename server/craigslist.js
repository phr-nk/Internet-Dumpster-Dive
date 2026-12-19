// Parse the public free-stuff search page. No login or challenge bypass is used.
const cache = new Map();
const CACHE_MS = 5 * 60 * 1000;
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };

function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] !== '#') return entities[entity.toLowerCase()] ?? match;
    const hex = entity[1]?.toLowerCase() === 'x';
    const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  }).replace(/\s+/g, ' ').trim();
}

export function parseCraigslist(html) {
  const results = [];
  for (const match of html.matchAll(/<li\s+class="cl-static-search-result"[^>]*>([\s\S]*?)<\/li>/gi)) {
    const block = match[1];
    const link = block.match(/<a\s+href="([^"]+)"/i)?.[1];
    const title = block.match(/<div\s+class="title">([\s\S]*?)<\/div>/i)?.[1];
    const price = block.match(/<div\s+class="price">([\s\S]*?)<\/div>/i)?.[1];
    const location = block.match(/<div\s+class="location">([\s\S]*?)<\/div>/i)?.[1];
    if (!link || !title || (price && decode(price) !== '$0')) continue;
    let url;
    try { url = new URL(decode(link), 'https://www.craigslist.org'); } catch { continue; }
    if (url.protocol !== 'https:' || !/(^|\.)craigslist\.org$/.test(url.hostname)) continue;
    const id = url.pathname.split('/').filter(Boolean).at(-1);
    if (!id) continue;
    results.push({
      id: 'live:Craigslist:' + id, name: decode(title), source: 'Craigslist',
      url: url.href, image: null, distance: null, locationName: location ? decode(location) : '',
      age: 24, time: 'Recent listing', points: 25,
      description: null,
    });
    if (results.length >= 60) break;
  }
  return results;
}

export async function craigslistFeed(postalCode, radius) {
  if (!/^\d{5}$/.test(postalCode)) return [];
  const key = postalCode + ':' + radius;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.items;
  const params = new URLSearchParams({ postal: postalCode, search_distance: String(radius), cat: 'zip' });
  const response = await fetch('https://www.craigslist.org/search/zip?' + params, {
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'InternetDumpsterDive/1.0 (local free-listing reader)', Accept: 'text/html' },
  });
  if (!response.ok) throw new Error('Craigslist returned ' + response.status);
  const html = await response.text();
  if (!html.includes('Free Stuff')) throw new Error('Unexpected Craigslist search response');
  const items = parseCraigslist(html);
  if (!items.length && !/no (?:results|listings|matches) (?:found|for)/i.test(html)) {
    throw new Error('Craigslist listing format changed or results are unavailable');
  }
  if (cache.size >= 100) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), items });
  return items;
}
