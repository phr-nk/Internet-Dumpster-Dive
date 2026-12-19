const images = new Map();
const pending = new Map();
const TTL = 60 * 60 * 1000;
let active = 0;
const waiting = [];

async function acquire() {
  if (active < 3) { active++; return; }
  await new Promise(resolve => waiting.push(resolve));
}
function release() {
  const next = waiting.shift();
  if (next) next();
  else active--;
}

export function listingUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !/(^|\.)craigslist\.org$/.test(url.hostname)) return null;
    if (!/^\/view\/d\/[a-z0-9-]+\/[a-z0-9]+\/?$/i.test(url.pathname)) return null;
    return url.origin + url.pathname;
  } catch { return null; }
}

export function parseListingImage(html) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (!/\b(?:property|name)=["']og:image["']/i.test(tag)) continue;
    const value = tag.match(/\bcontent=["']([^"']+)["']/i)?.[1];
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && url.hostname === 'images.craigslist.org') return url.href;
    } catch { /* This post has no usable photo. */ }
  }
  return null;
}

export function parseListingDescription(html) {
  const section = html.match(/<section\b[^>]*\bid=["']postingbody["'][^>]*>([\s\S]*?)<\/section>/i)?.[1];
  if (!section) return null;
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
  const text = section
    .replace(/<div\s+class=["']print-information[^>]*>[\s\S]*?<\/div>\s*<\/div>/gi, '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/(?:p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
      if (entity[0] !== '#') return entities[entity.toLowerCase()] ?? match;
      const hex = entity[1]?.toLowerCase() === 'x';
      const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text ? text.slice(0, 12000) : null;
}

export async function getListingDetails(value) {
  const url = listingUrl(value);
  if (!url) return null;
  const cached = images.get(url);
  if (cached && Date.now() - cached.at < TTL) return cached.details;
  if (pending.has(url)) return pending.get(url);
  const task = (async () => {
    await acquire();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { Accept: 'text/html', 'User-Agent': 'InternetDumpsterDive/1.0' } });
      if (!response.ok) return null;
      const html = await response.text();
      const details = { image: parseListingImage(html), description: parseListingDescription(html) };
      if (images.size >= 500) images.delete(images.keys().next().value);
      images.set(url, { at: Date.now(), details });
      return details;
    } catch { return null; }
    finally { release(); }
  })();
  pending.set(url, task);
  try { return await task; } finally { pending.delete(url); }
}

export async function getListingImage(value) {
  return (await getListingDetails(value))?.image || null;
}

export async function imageMiddleware(req, res, next) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname !== '/api/listing-image') return next();
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'GET') { res.statusCode = 405; res.end('{}'); return; }
  const listing = listingUrl(url.searchParams.get('url'));
  if (!listing) { res.statusCode = 400; res.end(JSON.stringify({ image: null })); return; }
  const details = await getListingDetails(listing);
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.end(JSON.stringify(details || { image: null, description: null }));
}
