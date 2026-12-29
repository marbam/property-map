import type { LatLng, Listing } from '../../src/types.ts';

export interface Area {
  name: string;
  centre: LatLng;
  radiusMiles: number;
}

export interface Provider {
  /** True when the listings are invented. The site then shows a "Demo data" label. */
  demo: boolean;
  fetchListings(area: Area): Promise<Listing[]>;
}
