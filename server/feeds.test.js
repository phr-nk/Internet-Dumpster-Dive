import test from 'node:test';
import assert from 'node:assert/strict';
import { getFinds } from './feeds.js';
import { parseCraigslist } from './craigslist.js';
import { parseListingImage, parseListingDescription, listingUrl } from './listing-images.js';

test('unconfigured feeds return a demo-ready status', async () => {
  assert.deepEqual(await getFinds({ CRAIGSLIST_ENABLED: 'false' }, { city: 'Portland', postalCode: '97201', radius: 10 }), {
    configured: false, items: [], unavailable: false, cachedAt: null,
  });
});

test('authorized feeds return only free listings within the radius', async () => {
  const original = globalThis.fetch;
  let requested;
  globalThis.fetch = async url => {
    requested = new URL(url);
    return { ok: true, json: async () => [
      { title: 'Chair', source: 'Facebook', url: 'https://example.com/1', price: 0, distance: 2 },
      { title: 'Desk', source: 'Craigslist', url: 'https://example.com/2', price: 20, distance: 1 },
      { title: 'Lamp', source: 'eBay', url: 'https://example.com/3', price: 0, distance: 15 },
      { title: 'Shelf', source: 'Craigslist', url: 'https://example.com/4', price: 0, distance: 4 },
    ] };
  };
  try {
    const result = await getFinds({ CRAIGSLIST_ENABLED: 'false', MARKETPLACE_FEED_URL: 'https://example.com/feed' }, { city: 'Portland', postalCode: '97201', radius: 5 });
    assert.equal(requested.searchParams.get('city'), 'Portland');
    assert.equal(requested.searchParams.get('radius'), '5');
    assert.deepEqual(result.items.map(item => item.name), ['Chair', 'Shelf']);
    assert.equal(result.unavailable, false);
  } finally { globalThis.fetch = original; }
});

test('a failed provider returns an unavailable status', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  try {
    const result = await getFinds({ CRAIGSLIST_ENABLED: 'false', MARKETPLACE_FEED_URL: 'https://example.com/feed' }, { city: 'Portland', postalCode: '', radius: 10 });
    assert.equal(result.configured, true);
    assert.equal(result.unavailable, true);
    assert.deepEqual(result.items, []);
  } finally { globalThis.fetch = original; }
});

test('Craigslist parser extracts free listings and decodes text', () => {
  const html = `<li class="cl-static-search-result" title="Chair">
    <a href="https://www.craigslist.org/view/d/portland-chair/123">
      <div class="title">Chair &amp; table</div>
      <div class="details"><div class="price">$0</div><div class="location">Portland</div></div>
    </a></li>
    <li class="cl-static-search-result"><a href="https://www.craigslist.org/view/d/456">
      <div class="title">Desk</div><div class="price">$20</div>
    </a></li>`;
  const items = parseCraigslist(html);
  assert.equal(items.length, 1);
  assert.equal(items[0].name, 'Chair & table');
  assert.equal(items[0].locationName, 'Portland');
  assert.equal(items[0].source, 'Craigslist');
});

test('listing photo metadata is read from Craigslist pages', () => {
  assert.equal(parseListingImage('<meta content="https://images.craigslist.org/photo_600x450.jpg" property="og:image">'), 'https://images.craigslist.org/photo_600x450.jpg');
  assert.equal(parseListingImage('<meta property="og:image" content="https://example.com/photo.jpg">'), null);
  assert.equal(listingUrl('https://www.craigslist.org/view/d/chicago-chair/abc123'), 'https://www.craigslist.org/view/d/chicago-chair/abc123');
  assert.equal(listingUrl('https://example.com/view/d/chicago-chair/abc123'), null);
});

test('listing descriptions preserve paragraphs as plain text', () => {
  const html = `<section id="postingbody">
    <div class="print-information"><p>QR Code Link to This Post</p><div></div></div>
    A chair &amp; table.<br><br>Pickup near the station.<script>ignored()</script>
  </section>`;
  assert.equal(parseListingDescription(html), 'A chair & table.\n\nPickup near the station.');
  assert.equal(parseListingDescription('<p>No posting body</p>'), null);
});
