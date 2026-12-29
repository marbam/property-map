# CLAUDE.md

Guidance for Claude Code (and anyone else) working on this repo.

## Project

**Property map** is a public, static portfolio piece: homes for sale around one fixed area, on a 3D map. Vite and TypeScript, no framework. Hosted on GitHub Pages; pushing to `main` deploys.

## Testing

`npm test` runs everything. `npm run test:unit` and `npm run test:smoke` are independent, but smoke tests the built `dist/`, so build first. `node tests/smoke.js mobile` runs one scenario; `SITE_URL=...` points it at the live site. Look at `tests/shots/` after visual changes.

## Rules

- No visitor-facing location search, and visitors never trigger a listings API call.
- Never commit `public/listings.json` or put an API key in the client, logs or JSON.
- Listing text is untrusted: build DOM with `el()` in `src/dom.ts`, never `innerHTML`.
- Any listing field except `id` can be null.
- Photos and summaries are stripped from the JSON itself when `showMedia` is off (off for live data).
- No Rightmove or Zoopla scraper.
- This repo is public. Centre on the neighbourhood, never on a home postcode.

## Design decisions

- Markers are HTML buttons rather than map symbols, so they work with a keyboard. The list also covers everything the map does, and works without WebGL.
- Clustering continues past the closest zoom, so homes on one point stay grouped and open a chooser.
- "New" is measured from when the data was built, not the visitor's clock.

## Plan

1. Done: mock data site.
2. Next: real sold prices from HM Land Registry, prefiltered at build time, with the required attribution. Check the address-data terms first.
3. Live listings only if a provider's terms clearly allow public display and republishing. Needs a daily schedule (GitHub can disable these after 60 days without activity; say so in the README), a request cap, and `firstSeen`/`previousPrice` carried over from the deployed file. Treat the first run as a baseline, and remember homes that drop out for a while, so neither shows as "New".

## Git

Don't add a `Co-Authored-By` or other Claude attribution lines to commits.
