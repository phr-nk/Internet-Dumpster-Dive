import { apiUrl, staticHost } from './runtime';
const requests = new Map();

export function isCraigslistListing(find) {
  return typeof find.id === 'string' && find.id.startsWith('live:Craigslist:') && !!find.url;
}

export function fetchListingDetails(url) {
  if (staticHost) return Promise.resolve(null);
  if (!requests.has(url)) {
    const request = fetch(apiUrl('/api/listing-image?' + new URLSearchParams({ url })))
      .then(response => response.ok ? response.json() : null)
      .catch(() => null)
      .then(data => {
        if (!data) requests.delete(url);
        return data;
      });
    requests.set(url, request);
  }
  return requests.get(url);
}
