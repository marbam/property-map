# Property map

A 3D map of homes for sale around St Anne's Park, Bristol: https://marbam.github.io/property-map/

**The homes shown are invented.** This version runs on demo data, with illustrations for photos.

![The map](docs/map.png)

## Running it

Needs Node 24 or later.

```
npm install
npm run dev
```

`npm test` runs the type check, unit tests, a build, and a browser test in installed Chrome (set `CHROME_PATH` if it isn't found). Screenshots go to `tests/shots/`.

## How it works

- `config/area.json` sets the area, radius, data provider, and whether photos and summaries may be shown.
- `scripts/build-listings.ts` asks the provider for listings, tidies them, and writes `public/listings.json`. That file is never committed.
- The site is static and only reads `listings.json`. Visitors never trigger a call to a listings service.
- Pushing to `main` tests, builds and deploys to GitHub Pages. If anything fails, the existing site stays up.

To add a provider, implement `Provider` in `scripts/providers/` and register it in `scripts/build-listings.ts`.

## Credits

Map tiles from [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://www.openmaptiles.org/), data from [OpenStreetMap](https://www.openstreetmap.org/copyright). Drawn with [MapLibre GL JS](https://maplibre.org). Set in Bricolage Grotesque. Full licence texts are in [third-party-licences.txt](public/third-party-licences.txt).
