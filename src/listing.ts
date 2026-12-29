import type { Listing } from './types.ts';

export const NEW_FOR_DAYS = 7;

export interface Filters {
  minPrice: number | null;
  maxPrice: number | null;
  minBeds: number;
  type: string;
}

export const NO_FILTERS: Filters = { minPrice: null, maxPrice: null, minBeds: 0, type: '' };

/** Homes missing a value are hidden only while the filter that needs it is in use. */
export function matches(l: Listing, f: Filters): boolean {
  if (f.minPrice !== null && (l.price === null || l.price < f.minPrice)) return false;
  if (f.maxPrice !== null && (l.price === null || l.price > f.maxPrice)) return false;
  if (f.minBeds > 0 && (l.beds === null || l.beds < f.minBeds)) return false;
  if (f.type && l.type !== f.type) return false;
  return true;
}

/** Measured against when the data was built, so badges don't depend on the visitor's clock. */
export function isNew(l: Listing, generatedAt: string): boolean {
  if (!l.firstSeen) return false;
  const age = Date.parse(generatedAt.slice(0, 10)) - Date.parse(l.firstSeen);
  return age >= 0 && age < NEW_FOR_DAYS * 86_400_000;
}

export function isReduced(l: Listing): boolean {
  return l.price !== null && l.previousPrice !== null && l.previousPrice > l.price;
}

export function shortPrice(price: number | null): string {
  if (price === null) return 'POA';
  const thousands = Math.round(price / 1000);
  if (thousands >= 1000) return `£${(price / 1e6).toFixed(2).replace(/\.?0+$/, '')}m`;
  return price < 1000 ? `£${price}` : `£${thousands}k`;
}

export function fullPrice(price: number | null): string {
  return price === null ? 'Price on request' : `£${price.toLocaleString('en-GB')}`;
}

export function facts(l: Listing): string {
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
  return [
    l.beds === null ? null : l.beds === 0 ? 'Studio' : n(l.beds, 'bed'),
    l.baths === null ? null : n(l.baths, 'bath'),
    l.type,
  ].filter(Boolean).join(' · ');
}

/** Listing links come from outside, so allow nothing but web addresses. */
export function safeLink(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}
