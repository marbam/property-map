import { writeFile } from 'node:fs/promises';
import area from '../config/area.json' with { type: 'json' };
import type { ListingsFile } from '../src/types.ts';
import { prepare } from './normalise.ts';
import { mock } from './providers/mock.ts';
import type { Provider } from './providers/types.ts';

const providers: Record<string, Provider> = { mock };

const provider = providers[area.provider];
if (!provider) throw new Error(`Unknown provider "${area.provider}" in config/area.json`);

const { name, centre, radiusMiles } = area;
const showMedia = provider.demo ? area.showMedia.mock : area.showMedia.live;
const listings = prepare(await provider.fetchListings({ name, centre, radiusMiles }), { name, centre, radiusMiles }, showMedia);

// Failing here stops the deploy, which leaves the current site up.
if (listings.length === 0) throw new Error('No listings returned, so not publishing an empty map');

const file: ListingsFile = {
  generatedAt: new Date().toISOString(),
  demo: provider.demo,
  area: { name, centre, radiusMiles },
  listings,
};
await writeFile(new URL('../public/listings.json', import.meta.url), JSON.stringify(file));
console.log(`Wrote ${listings.length} listings from "${area.provider}"`);
