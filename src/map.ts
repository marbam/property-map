import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { el, reducedMotion } from './dom.ts';
import { circleRing } from './geo.ts';
import { facts, fullPrice, isNew, isReduced, shortPrice } from './listing.ts';
import type { Listing, ListingsFile } from './types.ts';

maplibregl.setWorkerUrl(workerUrl);

const STYLE = 'https://tiles.openfreemap.org/styles/dark';
const MAX_ZOOM = 18;
const MARKER_LAYER = 'home-points';

export interface HomeMap {
  setListings(listings: Listing[]): void;
  /** Eases to a home, then resolves. */
  focus(l: Listing): Promise<void>;
  select(id: string | null): void;
}

type Located = Listing & { lat: number; lng: number };
const located = (l: Listing): l is Located => l.lat !== null && l.lng !== null;

export function createMap(
  container: HTMLElement,
  data: ListingsFile,
  onPick: (l: Listing) => void,
  onSharedPoint: (l: Listing[]) => void,
): HomeMap {
  const { centre, radiusMiles } = data.area;
  const byListingId = new Map(data.listings.map((l) => [l.id, l]));
  let current = data.listings.filter(located);
  let selected: string | null = null;

  const ring = circleRing(centre, radiusMiles);
  const wide = matchMedia('(min-width: 800px)');
  const padding = () => (wide.matches ? { left: 380, right: 0, top: 0, bottom: 0 } : { left: 0, right: 0, top: 0, bottom: 60 });

  const map = new maplibregl.Map({
    container,
    style: STYLE,
    center: centre,
    zoom: wide.matches ? 12.25 : 11.5,
    pitch: 48,
    bearing: -14,
    maxPitch: 65,
    minZoom: 10,
    maxZoom: MAX_ZOOM,
    maxBounds: [[centre.lng - 0.35, centre.lat - 0.22], [centre.lng + 0.35, centre.lat + 0.22]],
    attributionControl: { compact: false },
  });
  map.setPadding(padding());
  wide.addEventListener('change', () => map.setPadding(padding()));
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

  const collection = (): GeoJSON.FeatureCollection<GeoJSON.Point> => ({
    type: 'FeatureCollection',
    features: current.map((l) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [l.lng, l.lat] },
      properties: { id: l.id },
    })),
  });

  map.on('load', () => {
    recolour(map);
    map.addSource('area', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring } } });
    map.addLayer({ id: 'area-line', type: 'line', source: 'area', paint: { 'line-color': '#f4c95d', 'line-opacity': 0.45, 'line-width': 1.5, 'line-dasharray': [2, 3] } });
    // Clustering goes past the closest zoom, so homes on one point always stay grouped.
    map.addSource('homes', { type: 'geojson', data: collection(), cluster: true, clusterRadius: 48, clusterMaxZoom: MAX_ZOOM + 1, maxzoom: MAX_ZOOM + 2 });
    map.addLayer({ id: MARKER_LAYER, type: 'circle', source: 'homes', paint: { 'circle-radius': 1, 'circle-opacity': 0 } });
    map.on('render', () => {
      if (map.isSourceLoaded('homes')) syncMarkers();
    });
  });

  // Markers are real buttons, so they work with a keyboard and screen reader.
  const markers = new Map<string, maplibregl.Marker>();

  function syncMarkers(): void {
    const wanted = new Set<string>();
    // Off-screen markers are dropped, so the Tab key never lands on something out of sight.
    const { clientWidth, clientHeight } = container;
    const onScreen = (at: [number, number]) => {
      const { x, y } = map.project(at);
      return x > -30 && x < clientWidth + 30 && y > -10 && y < clientHeight + 40;
    };
    for (const feature of map.querySourceFeatures('homes')) {
      const p = feature.properties;
      const at = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
      if (!onScreen(at)) continue;
      const key = p.cluster ? `c${p.cluster_id}-${p.point_count}` : String(p.id);
      if (wanted.has(key)) continue;
      wanted.add(key);
      if (markers.has(key)) continue;
      const home = byListingId.get(key);
      const element = p.cluster ? clusterButton(p.cluster_id, p.point_count, at) : home && pill(home);
      if (element) markers.set(key, new maplibregl.Marker({ element, anchor: p.cluster ? 'center' : 'bottom' }).setLngLat(at).addTo(map));
    }
    for (const [key, marker] of markers) {
      if (wanted.has(key)) continue;
      marker.remove();
      markers.delete(key);
    }
  }

  function pill(l: Listing): HTMLElement {
    const fresh = isNew(l, data.generatedAt), reduced = isReduced(l);
    const button = el('button', {
      type: 'button',
      className: `pill${fresh ? ' new' : ''}${reduced ? ' reduced' : ''}${l.id === selected ? ' selected' : ''}`,
      ariaLabel: [fullPrice(l.price), facts(l), l.displayAddress, fresh && 'new', reduced && 'reduced'].filter(Boolean).join(', '),
      onclick: () => onPick(l),
    }, shortPrice(l.price));
    button.dataset.id = l.id;
    return el('div', { className: 'marker' }, button);
  }

  function clusterButton(id: number, count: number, at: [number, number]): HTMLElement {
    const button = el('button', { type: 'button', className: 'cluster', ariaLabel: `${count} homes, zoom in` }, String(count));
    button.addEventListener('click', async () => {
      const source = map.getSource('homes') as maplibregl.GeoJSONSource;
      const zoom = await source.getClusterExpansionZoom(id);
      if (zoom <= MAX_ZOOM) return void move({ center: at, zoom: zoom + 0.2 });
      const leaves = await source.getClusterLeaves(id, count, 0);
      onSharedPoint(leaves.map((f) => byListingId.get(f.properties?.id)).filter((l) => l !== undefined));
    });
    return el('div', { className: 'marker' }, button);
  }

  function move(options: maplibregl.CameraOptions): Promise<void> {
    if (reducedMotion()) {
      map.jumpTo(options);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const done = () => resolve();
      map.easeTo({ duration: 850, ...options });
      map.once('moveend', done);
      // A hidden tab can pause the animation, and the details must still open.
      setTimeout(done, 1400);
    });
  }

  return {
    setListings(listings) {
      current = listings.filter(located);
      (map.getSource('homes') as maplibregl.GeoJSONSource | undefined)?.setData(collection());
    },
    focus: (l) => (located(l) ? move({ center: l, zoom: Math.max(map.getZoom(), 15.6), pitch: 58 }) : Promise.resolve()),
    select(id) {
      selected = id;
      for (const b of container.querySelectorAll<HTMLElement>('.pill')) b.classList.toggle('selected', b.dataset.id === id);
    },
  };
}

/** Gives the near-black base style some colour and legible labels, and adds 3D buildings. */
function recolour(map: maplibregl.Map): void {
  const paint: [string, string, string][] = [
    ['background', 'background-color', '#101a20'],
    ['water', 'fill-color', '#1d4a58'],
    ['waterway', 'line-color', '#1d4a58'],
    ['landuse_residential', 'fill-color', '#15222a'],
    ['building', 'fill-color', '#1c2c35'],
    ['building', 'fill-outline-color', '#2a3e49'],
    ['landuse_park', 'fill-color', '#1a3a31'],
    ['landcover_wood', 'fill-color', '#1a362e'],
    ['highway_path', 'line-color', '#2b3d46'],
    ['highway_minor', 'line-color', '#25353e'],
    ['highway_major_inner', 'line-color', '#34464f'],
    ['highway_major_subtle', 'line-color', '#34464f'],
    ['highway_motorway_inner', 'line-color', '#40535c'],
    ['highway_motorway_subtle', 'line-color', '#40535c'],
    ['highway_name_other', 'text-color', '#8ea1aa'],
    ['highway_name_motorway', 'text-color', '#8ea1aa'],
    ['water_name', 'text-color', '#8cc3d0'],
    ['water_name', 'text-halo-color', '#143642'],
    ...['place_other', 'place_suburb', 'place_village', 'place_town', 'place_city', 'place_city_large']
      .map((id): [string, string, string] => [id, 'text-color', '#b4c3ca']),
  ];
  // The style is hosted elsewhere and could change, so skip any layer that has gone.
  for (const [layer, property, value] of paint) if (map.getLayer(layer)) map.setPaintProperty(layer, property as 'fill-color', value);

  if (!map.getSource('openmaptiles')) return;
  // Above the roads and the style's own flat buildings, below the street names.
  const { layers } = map.getStyle();
  const flat = layers.findIndex((l) => l.id === 'building');
  const firstLabel = layers.find((l, i) => i > flat && l.type === 'symbol')?.id;
  map.addLayer({
    id: 'buildings-3d',
    type: 'fill-extrusion',
    source: 'openmaptiles',
    'source-layer': 'building',
    minzoom: 14,
    paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#2a3e49', 20, '#3b5563', 60, '#547485'],
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', 'render_height'], 6]],
      'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', 'render_min_height'], 0]],
      'fill-extrusion-opacity': 0.85,
    },
  }, firstLabel);
}
