/** Only `id` is guaranteed. Providers leave gaps, so everything else may be null. */
export interface Listing {
  id: string;
  price: number | null;
  beds: number | null;
  baths: number | null;
  type: string | null;
  displayAddress: string | null;
  lat: number | null;
  lng: number | null;
  summary: string | null;
  imageUrl: string | null;
  sourceUrl: string | null;
  agent: string | null;
  /** ISO date, YYYY-MM-DD */
  firstSeen: string | null;
  previousPrice: number | null;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ListingsFile {
  generatedAt: string;
  demo: boolean;
  area: { name: string; centre: LatLng; radiusMiles: number };
  listings: Listing[];
}
