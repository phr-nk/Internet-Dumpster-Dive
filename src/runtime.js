import { huntLocations } from './usLocations';

const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
export const staticHost = import.meta.env.VITE_STATIC_HOST === 'true' && !apiBase;
export const apiUrl = path => apiBase + path;
export const assetUrl = path => import.meta.env.BASE_URL + path.replace(/^\/+/, '');

export async function requestLocations(query, state = '', signal) {
  if (!staticHost) {
    const response = await fetch(apiUrl('/api/locations?' + new URLSearchParams({ query, ...(state ? { state } : {}) })), { signal });
    return response.ok ? (await response.json()).items || [] : [];
  }
  const q = query.trim();
  const local = huntLocations.filter(item => (item.label + ' ' + item.postalCode).toLowerCase().includes(q.toLowerCase()));
  try {
    if (state && /^[A-Z]{2}$/.test(state)) {
      const response = await fetch('https://api.zippopotam.us/us/' + state.toLowerCase() + '/' + encodeURIComponent(q.toLowerCase()), { signal });
      if (!response.ok) return local;
      const data = await response.json();
      const place = data.places?.find(p => p['place name']?.toLowerCase() === q.toLowerCase());
      return place ? [{ city: q, state, postalCode: place['post code'], label: q + ', ' + state + ' ' + place['post code'] }] : local;
    }
    if (/^\d{5}$/.test(q)) {
      const response = await fetch('https://api.zippopotam.us/us/' + q, { signal });
      if (!response.ok) return local;
      const data = await response.json();
      return (data.places || []).map(p => ({
        city: p['place name'], state: p['state abbreviation'], postalCode: q,
        label: p['place name'] + ', ' + p['state abbreviation'] + ' ' + q,
      }));
    }
    if (q.length >= 3 && !/^\d/.test(q)) {
      const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name: q, countryCode: 'US', count: '8', language: 'en' }), { signal });
      if (response.ok) {
        const data = await response.json();
        const remote = (data.results || []).filter(p => p.country_code === 'US').map(p => ({
          city: p.name, state: p.admin1 || '', postalCode: p.postcodes?.[0] || '',
          label: [p.name, p.admin1, p.postcodes?.[0]].filter(Boolean).join(' '),
        }));
        return [...new Map([...local, ...remote].map(p => [p.city + ':' + p.postalCode, p])).values()].slice(0, 8);
      }
    }
  } catch (error) { if (error.name === 'AbortError') throw error; }
  return local.slice(0, 8);
}
