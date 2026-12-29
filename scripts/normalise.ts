import { milesBetween } from '../src/geo.ts';
import type { Listing } from '../src/types.ts';
import type { Area } from './providers/types.ts';

/**
 * Drops duplicates and homes outside the area, and removes photos and summaries
 * from the published file itself unless they're allowed. Homes with no location
 * are kept: the site lists them without a marker.
 */
export function prepare(listings: Listing[], area: Area, showMedia: boolean): Listing[] {
  const seen = new Set<string>();
  return listings
    .filter((l) => {
      if (!l.id || seen.has(l.id)) return false;
      seen.add(l.id);
      if (l.lat === null || l.lng === null) return true;
      return milesBetween(area.centre, { lat: l.lat, lng: l.lng }) <= area.radiusMiles;
    })
    .map((l) => (showMedia ? l : { ...l, summary: null, imageUrl: null }));
}
