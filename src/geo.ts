import type { LatLng } from './types.ts';

const EARTH_RADIUS_MILES = 3958.8;
const rad = (deg: number) => (deg * Math.PI) / 180;

export function milesBetween(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}

/** Closed ring of [lng, lat] points approximating a circle on the ground. */
export function circleRing(centre: LatLng, miles: number, steps = 96): [number, number][] {
  const dLat = (miles / EARTH_RADIUS_MILES) * (180 / Math.PI);
  const dLng = dLat / Math.cos(rad(centre.lat));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((i % steps) / steps) * 2 * Math.PI;
    return [centre.lng + dLng * Math.cos(t), centre.lat + dLat * Math.sin(t)];
  });
}
