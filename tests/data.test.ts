import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import area from '../config/area.json' with { type: 'json' };
import { prepare } from '../scripts/normalise.ts';
import { mock } from '../scripts/providers/mock.ts';
import { circleRing, milesBetween } from '../src/geo.ts';
import { facts, isNew, isReduced, matches, NO_FILTERS, safeLink, shortPrice } from '../src/listing.ts';
import type { Listing } from '../src/types.ts';

const base: Listing = {
  id: 'a', price: 300000, beds: 3, baths: 1, type: 'Terraced', displayAddress: 'X', lat: 51.45, lng: -2.54,
  summary: 'text', imageUrl: 'x.svg', sourceUrl: null, agent: null, firstSeen: '2026-01-01', previousPrice: null,
};
const demo = await mock.fetchListings(area);

test('every mock home is inside the area, with a unique id and a real placeholder', () => {
  assert.ok(demo.length >= 30);
  assert.equal(prepare(demo, area, true).length, demo.length);
  for (const l of demo) if (l.imageUrl) assert.ok(existsSync(new URL(`../public/${l.imageUrl}`, import.meta.url)), l.imageUrl);
});

test('prepare drops duplicates and distant homes, keeps homes with no location', () => {
  const out = prepare([base, base, { ...base, id: 'far', lat: 52 }, { ...base, id: 'none', lat: null, lng: null }], area, true);
  assert.deepEqual(out.map((l) => l.id), ['a', 'none']);
});

test('photos and summaries are removed from the data when not allowed', () => {
  for (const l of prepare(demo, area, false)) {
    assert.equal(l.summary, null);
    assert.equal(l.imageUrl, null);
  }
});

test('filters are inclusive, and unknown values only fail filters in use', () => {
  assert.ok(matches(base, { minPrice: 300000, maxPrice: 300000, minBeds: 3, type: 'Terraced' }));
  assert.ok(!matches(base, { ...NO_FILTERS, minBeds: 4 }));
  assert.ok(!matches(base, { ...NO_FILTERS, maxPrice: 299999 }));
  assert.ok(!matches(base, { ...NO_FILTERS, type: 'Flat' }));
  const gaps = { ...base, price: null, beds: null, type: null };
  assert.ok(matches(gaps, NO_FILTERS));
  assert.ok(!matches(gaps, { ...NO_FILTERS, maxPrice: 1e9 }));
  assert.ok(!matches(gaps, { ...NO_FILTERS, minBeds: 1 }));
});

test('badges', () => {
  assert.ok(isNew(base, '2026-01-07T23:00:00Z'));
  assert.ok(!isNew(base, '2026-01-08T00:00:00Z'));
  assert.ok(!isNew({ ...base, firstSeen: null }, '2026-01-01T00:00:00Z'));
  assert.ok(isReduced({ ...base, previousPrice: 310000 }));
  assert.ok(!isReduced({ ...base, previousPrice: 290000 }));
  assert.ok(!isReduced({ ...base, price: null, previousPrice: 290000 }));
});

test('labels', () => {
  assert.deepEqual([null, 950, 325000, 999600, 1000000, 1250000].map(shortPrice), ['POA', '£950', '£325k', '£1m', '£1m', '£1.25m']);
  assert.equal(facts({ ...base, beds: 0, baths: 2 }), 'Studio · 2 baths · Terraced');
  assert.equal(facts({ ...base, beds: null, baths: null, type: null }), '');
});

test('only web links are allowed', () => {
  assert.equal(safeLink('javascript:alert(1)'), null);
  assert.equal(safeLink('data:text/html,x'), null);
  assert.equal(safeLink('nonsense'), null);
  assert.equal(safeLink('https://example.com/a'), 'https://example.com/a');
});

test('the boundary ring is closed and at the right distance', () => {
  const ring = circleRing(area.centre, 3);
  assert.deepEqual(ring[0], ring.at(-1));
  for (const [lng, lat] of ring) assert.ok(Math.abs(milesBetween(area.centre, { lat, lng }) - 3) < 0.02);
});
