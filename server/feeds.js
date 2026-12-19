// Server-side marketplace adapters. Credentials never enter the browser bundle.
import { craigslistFeed } from './craigslist.js';
import { readSnapshot } from './snapshots.js';
const allowedSources = new Set(['Facebook', 'Craigslist', 'eBay', 'Other', 'Trash Nothing']);

function normalize(item, source) {
  if (!item || typeof item.title !== 'string' || typeof item.url !== 'string') return null;
  let url;
  try { url = new URL(item.url); } catch { return null; }
  if (!['https:', 'http:'].includes(url.protocol)) return null;
  if (Number(item.price) !== 0 || item.price == null) return null;
  const distance = Number(item.distance);
  if (item.distance == null || !Number.isFinite(distance) || distance < 0) return null;
  const age = item.listedAt ? Math.max(0, (Date.now() - Date.parse(item.listedAt)) / 3600000) : 24;
  return {
    id: 'live:' + source + ':' + url.href,
    name: item.title.slice(0, 140), source, url: url.href,
    image: typeof item.image === 'string' && /^https:\/\//i.test(item.image) ? item.image : null,
    distance, age: Number.isFinite(age) ? age : 24,
    time: age < 1 ? 'Just listed' : age < 24 ? `${Math.floor(age)} hours ago` : `${Math.floor((Number.isFinite(age) ? age : 24) / 24)} days ago`,
    points: 25, description: 'Confirm availability, price, and pickup details with the seller.',
  };
}

async function ebayFeed(env, postalCode, radius) {
  if (!env.EBAY_CLIENT_ID || !env.EBAY_CLIENT_SECRET || !/^\d{5}$/.test(postalCode)) return [];
  const tokenResponse = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST', signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: 'Basic ' + Buffer.from(env.EBAY_CLIENT_ID + ':' + env.EBAY_CLIENT_SECRET).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'https://api.ebay.com/oauth/api_scope' }),
  });
  if (!tokenResponse.ok) throw new Error('eBay authentication unavailable');
  const { access_token } = await tokenResponse.json();
  const params = new URLSearchParams({
    q: 'free', limit: '50',
    filter: `deliveryOptions:{SELLER_ARRANGED_LOCAL_PICKUP},pickupCountry:US,pickupPostalCode:${postalCode},pickupRadius:${radius},pickupRadiusUnit:mi,price:[0..0],priceCurrency:USD`,
  });
  const response = await fetch('https://api.ebay.com/buy/browse/v1/item_summary/search?' + params, {
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + access_token, 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US', 'X-EBAY-C-ENDUSERCTX': 'contextualLocation=country=US,zip=' + postalCode },
  });
  if (!response.ok) throw new Error('eBay search unavailable');
  const data = await response.json();
  // The pickup search limits results to the requested radius. eBay may omit
  // a distance, so keep it unknown rather than inventing a measurement.
  return (data.itemSummaries || []).filter(item => Number(item.price?.value) === 0 && item.price?.value != null)
    .map(item => ({
      id: 'live:eBay:' + item.itemId, name: item.title, source: 'eBay',
      url: item.itemWebUrl, image: item.image?.imageUrl || null,
      distance: null, age: 24, time: 'Recent listing', points: 25,
      description: 'Confirm availability, price, and local pickup details with the seller.',
    })).filter(item => item.url?.startsWith('https://'));
}

export async function getFinds(env, { city, postalCode, radius }) {
  const jobs = [];
  if (/^\d{5}$/.test(postalCode) && env.CRAIGSLIST_ENABLED !== 'false') jobs.push((async () => {
    try { return await craigslistFeed(postalCode, radius); }
    catch (error) {
      const snapshot = await readSnapshot(postalCode, radius);
      if (!snapshot) throw error;
      return snapshot.items.map(item => ({ ...item, cachedAt: snapshot.fetchedAt }));
    }
  })());
  if (env.EBAY_CLIENT_ID && env.EBAY_CLIENT_SECRET && postalCode) jobs.push(ebayFeed(env, postalCode, radius));
  // An authorized provider can expose a JSON feed for any supported source.
  // It receives city, postalCode and radius and returns an array of listings.
  if (env.MARKETPLACE_FEED_URL) jobs.push((async () => {
    const url = new URL(env.MARKETPLACE_FEED_URL);
    url.searchParams.set('city', city);
    url.searchParams.set('postalCode', postalCode);
    url.searchParams.set('radius', String(radius));
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10000),
      headers: env.MARKETPLACE_FEED_TOKEN ? { Authorization: 'Bearer ' + env.MARKETPLACE_FEED_TOKEN } : {},
    });
    if (!response.ok) throw new Error('Marketplace feed unavailable');
    const data = await response.json();
    return (Array.isArray(data) ? data : data.items || []).slice(0, 200)
      .filter(item => allowedSources.has(item.source))
      .map(item => normalize(item, item.source)).filter(Boolean)
      .filter(item => item.distance <= radius);
  })());
  const results = await Promise.allSettled(jobs);
  const items = results.filter(r => r.status === 'fulfilled').flatMap(r => r.value);
  return {
    configured: jobs.length > 0,
    items,
    unavailable: results.some(r => r.status === 'rejected'),
    cachedAt: items.find(item => item.cachedAt)?.cachedAt || null,
  };
}

export function feedMiddleware(env) {
  return async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/api/finds') return next();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') { res.statusCode = 405; res.end(JSON.stringify({ error: 'Method not allowed' })); return; }
    const city = (url.searchParams.get('city') || '').slice(0, 100);
    const postalCode = (url.searchParams.get('postalCode') || '').slice(0, 12);
    const radius = Math.min(50, Math.max(1, Number(url.searchParams.get('radius')) || 10));
    try { res.end(JSON.stringify(await getFinds(env, { city, postalCode, radius }))); }
    catch { res.statusCode = 502; res.end(JSON.stringify({ error: 'Feed unavailable' })); }
  };
}
