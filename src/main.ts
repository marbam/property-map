import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import { badges } from './badges.ts';
import { byId, el } from './dom.ts';
import { facts, type Filters, fullPrice, matches, NO_FILTERS, shortPrice } from './listing.ts';
import type { HomeMap } from './map.ts';
import { showChooser, showListing } from './modal.ts';
import type { Listing, ListingsFile } from './types.ts';

const panel = byId('panel');
const toggle = byId<HTMLButtonElement>('toggle');
const form = byId<HTMLFormElement>('filters');
const results = byId('results');
const count = byId('count');
const reset = byId('reset');

function setPanel(open: boolean): void {
  panel.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Show map' : 'List and filters';
}
toggle.addEventListener('click', () => setPanel(!panel.classList.contains('open')));

function fillSelect(name: string, options: [value: string, label: string][]): void {
  (form.elements.namedItem(name) as HTMLSelectElement).replaceChildren(...options.map(([value, label]) => el('option', { value }, label)));
}

function readFilters(): Filters {
  const f = new FormData(form);
  const num = (name: string) => (f.get(name) ? Number(f.get(name)) : null);
  return { minPrice: num('minPrice'), maxPrice: num('maxPrice'), minBeds: num('minBeds') ?? 0, type: String(f.get('type') ?? '') };
}

async function start(): Promise<void> {
  const response = await fetch('./listings.json');
  if (!response.ok) throw new Error(`listings.json: ${response.status}`);
  const data = (await response.json()) as ListingsFile;
  data.listings.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0);

  byId('title').textContent = `Homes around ${data.area.name}`;
  byId('demo').hidden = !data.demo;
  byId('updated').textContent = `Within ${data.area.radiusMiles} miles. Last updated ${new Date(data.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  const prices = [200, 250, 300, 350, 400, 450, 500, 600, 750, 1000].map((k): [string, string] => [String(k * 1000), shortPrice(k * 1000)]);
  fillSelect('minPrice', [['', 'Any'], ...prices]);
  fillSelect('maxPrice', [['', 'Any'], ...prices]);
  fillSelect('minBeds', [['', 'Any'], ...[1, 2, 3, 4, 5].map((n): [string, string] => [String(n), `${n} or more`])]);
  const types = [...new Set(data.listings.map((l) => l.type).filter((t) => t !== null))].sort();
  fillSelect('type', [['', 'Any'], ...types.map((t): [string, string] => [t, t])]);

  let map: HomeMap | null = null;

  async function open(l: Listing): Promise<void> {
    setPanel(false);
    map?.select(l.id);
    await map?.focus(l);
    showListing(l, data.generatedAt);
  }

  function update(): void {
    const filters = readFilters();
    const shown = data.listings.filter((l) => matches(l, filters));
    const total = data.listings.length;
    count.textContent = shown.length === total ? `${total} homes` : shown.length ? `${shown.length} of ${total} homes` : 'No homes match. Try a wider price range or fewer bedrooms.';
    reset.hidden = JSON.stringify(filters) === JSON.stringify(NO_FILTERS);
    results.replaceChildren(...shown.map((l) =>
      el('li', {}, el('button', { type: 'button', onclick: () => void open(l) },
        el('span', { className: 'row' }, el('strong', {}, fullPrice(l.price)), ...badges(l, data.generatedAt)),
        el('span', {}, l.displayAddress ?? 'Address not given'),
        el('span', { className: 'facts' }, facts(l) || 'No room details given')))));
    map?.setListings(shown);
  }

  form.addEventListener('change', (e) => {
    // Keep the range the right way round by moving the end the visitor didn't touch.
    const min = form.elements.namedItem('minPrice') as HTMLSelectElement;
    const max = form.elements.namedItem('maxPrice') as HTMLSelectElement;
    if (min.value && max.value && Number(min.value) > Number(max.value)) (e.target === min ? max : min).value = '';
    update();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  reset.addEventListener('click', () => {
    form.reset();
    update();
    form.querySelector('select')?.focus();
  });
  update();

  // Loaded separately, so the list appears first and still works if the map can't start.
  try {
    const { createMap } = await import('./map.ts');
    map = createMap(byId('map'), data, (l) => void open(l), (homes) => showChooser(homes, (l) => void showListing(l, data.generatedAt)));
    map.setListings(data.listings.filter((l) => matches(l, readFilters())));
  } catch (error) {
    console.error(error);
    byId('map').replaceChildren(el('p', { className: 'map-error' }, 'The map couldn’t start in this browser. You can still browse the list.'));
    setPanel(true);
  }
}

start().catch((error) => {
  console.error(error);
  count.textContent = 'The listings couldn’t be loaded. Please try again later.';
  setPanel(true);
});
