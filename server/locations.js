const popular = [
  ['Chicago', 'IL', '60601'], ['Portland', 'OR', '97201'], ['Seattle', 'WA', '98101'],
  ['New York', 'NY', '10001'], ['Los Angeles', 'CA', '90001'], ['San Francisco', 'CA', '94102'],
  ['Austin', 'TX', '78701'], ['Denver', 'CO', '80202'], ['Boston', 'MA', '02108'],
];
const stateCodes = {
  Alabama:'AL', Alaska:'AK', Arizona:'AZ', Arkansas:'AR', California:'CA', Colorado:'CO', Connecticut:'CT',
  Delaware:'DE', 'District of Columbia':'DC', Florida:'FL', Georgia:'GA', Hawaii:'HI', Idaho:'ID',
  Illinois:'IL', Indiana:'IN', Iowa:'IA', Kansas:'KS', Kentucky:'KY', Louisiana:'LA', Maine:'ME',
  Maryland:'MD', Massachusetts:'MA', Michigan:'MI', Minnesota:'MN', Mississippi:'MS', Missouri:'MO',
  Montana:'MT', Nebraska:'NE', Nevada:'NV', 'New Hampshire':'NH', 'New Jersey':'NJ', 'New Mexico':'NM',
  'New York':'NY', 'North Carolina':'NC', 'North Dakota':'ND', Ohio:'OH', Oklahoma:'OK', Oregon:'OR',
  Pennsylvania:'PA', 'Rhode Island':'RI', 'South Carolina':'SC', 'South Dakota':'SD', Tennessee:'TN',
  Texas:'TX', Utah:'UT', Vermont:'VT', Virginia:'VA', Washington:'WA', 'West Virginia':'WV',
  Wisconsin:'WI', Wyoming:'WY',
};
const cache = new Map();
const location = (city, state, postalCode) => ({
  city, state, postalCode: postalCode || '',
  label: [city, state].filter(Boolean).join(', ') + (postalCode ? ' ' + postalCode : ''),
});

export async function searchLocations(query, env = {}) {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const key = q.toLowerCase();
  const saved = cache.get(key);
  if (saved && Date.now() - saved.at < 600000) return saved.items;
  const local = popular.filter(([city, state, zip]) => (city + ', ' + state).toLowerCase().includes(key) || zip.startsWith(key))
    .map(([city, state, zip]) => location(city, state, zip));
  let items = [];
  try {
    if (/^\d{5}$/.test(q)) {
      const response = await fetch('https://api.zippopotam.us/us/' + q, { signal: AbortSignal.timeout(6000) });
      if (response.ok) {
        const data = await response.json();
        items = (data.places || []).map(p => location(p['place name'], p['state abbreviation'], data['post code']));
      }
    } else if (!/^\d/.test(q) && q.length >= 3) {
      const url = new URL(env.LOCATION_GEOCODING_URL || 'https://geocoding-api.open-meteo.com/v1/search');
      url.searchParams.set('name', q);
      url.searchParams.set('countryCode', 'US');
      url.searchParams.set('count', '8');
      url.searchParams.set('language', 'en');
      if (env.LOCATION_GEOCODING_KEY) url.searchParams.set('apikey', env.LOCATION_GEOCODING_KEY);
      const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (response.ok) {
        const data = await response.json();
        items = (data.results || []).filter(p => p.country_code === 'US').map(p =>
          location(p.name, stateCodes[p.admin1] || p.admin1 || '', p.postcodes?.[0] || ''));
      }
    }
  } catch { /* Local suggestions remain available when lookup is offline. */ }
  const unique = [...new Map([...local, ...items].map(p => [p.city + ':' + p.state + ':' + p.postalCode, p])).values()].slice(0, 8);
  if (cache.size >= 200) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), items: unique });
  return unique;
}

async function cityPostalCode(city, state) {
  if (!/^[A-Z]{2}$/.test(state) || !/^[a-zA-Z .'-]{2,60}$/.test(city)) return null;
  try {
    const response = await fetch('https://api.zippopotam.us/us/' + state.toLowerCase() + '/' + encodeURIComponent(city.toLowerCase()), { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return null;
    const data = await response.json();
    const place = data.places?.find(p => p['place name']?.toLowerCase() === city.toLowerCase());
    return place ? location(city, state, place['post code']) : null;
  } catch { return null; }
}

export function locationMiddleware(env) {
  return async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/api/locations') return next();
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'GET') { res.statusCode = 405; res.end('{}'); return; }
    const query = url.searchParams.get('query') || '';
    const state = url.searchParams.get('state') || '';
    const resolved = state ? await cityPostalCode(query, state) : null;
    const items = state ? (resolved ? [resolved] : []) : await searchLocations(query, env);
    res.end(JSON.stringify({ items }));
  };
}
