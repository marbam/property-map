import type { Listing } from '../../src/types.ts';
import type { Provider } from './types.ts';

/** Invented homes on invented streets. Locations are approximate neighbourhood points. */
interface Row {
  at: [lat: number, lng: number] | null;
  street: string;
  place: string;
  price: number | null;
  was?: number;
  beds: number | null;
  baths: number | null;
  type: string | null;
  /** Days since first listed */
  age: number;
  text: string | null;
  agent?: string | null;
  photo?: false;
}

const T = 'Terraced', S = 'Semi-detached', D = 'Detached', F = 'Flat', B = 'Bungalow';

const rows: Row[] = [
  { at: [51.4509, -2.5432], street: 'Larkspur Rise', place: "St Anne's Park", price: 365000, beds: 3, baths: 1, type: S, age: 2, text: 'A bay-fronted 1930s semi with a long, level garden and a side path wide enough for bikes. The kitchen was opened up to the dining room last year.' },
  { at: [51.4491, -2.5398], street: 'Tern Close', place: "St Anne's Park", price: 340000, was: 355000, beds: 3, baths: 1, type: T, age: 41, text: 'Mid-terrace house backing on to trees, with a loft room currently used as a study.' },
  { at: [51.4522, -2.5449], street: 'Weir House, Millrace Way', place: "St Anne's", price: 215000, beds: 1, baths: 1, type: F, age: 5, text: 'First-floor flat with a balcony facing the river path. Lift, bike store and one parking space.' },
  { at: [51.4522, -2.5449], street: 'Weir House, Millrace Way', place: "St Anne's", price: 285000, beds: 2, baths: 2, type: F, age: 19, text: 'Two-bedroom corner flat on the third floor, with windows on two sides of the living room.' },
  { at: [51.4522, -2.5449], street: 'Weir House, Millrace Way', place: "St Anne's", price: 270000, was: 280000, beds: 2, baths: 1, type: F, age: 63, text: 'Ground-floor flat with its own terrace and a door straight out to the garden.' },
  { at: [51.4474, -2.5361], street: 'Orchard Bank', place: 'Broomhill', price: 385000, beds: 3, baths: 2, type: S, age: 12, text: 'Extended semi with a ground-floor shower room, a utility and a garage at the end of the drive.' },
  { at: [51.4438, -2.5296], street: 'Fallow Drive', place: 'Broomhill', price: 330000, beds: 2, baths: 1, type: B, age: 28, text: 'Detached-feeling bungalow on a corner plot. Everything on one level, with a south-facing patio.' },
  { at: [51.4356, -2.5452], street: 'Copperfield Road', place: 'Brislington', price: 425000, beds: 4, baths: 2, type: T, age: 3, text: 'Victorian terrace over three floors, with original fireplaces and a loft bedroom looking south.' },
  { at: [51.4338, -2.5411], street: 'Wickham Lane', place: 'Brislington', price: 595000, beds: 4, baths: 2, type: D, age: 34, text: 'Detached house set back from the lane, with a walled garden and a separate workshop.' },
  { at: [51.4371, -2.5509], street: 'Sable Street', place: 'Brislington', price: 395000, was: 410000, beds: 3, baths: 1, type: T, age: 52, text: 'Double-bay terrace a short walk from the shops, with a new boiler and a sunny yard.' },
  { at: [51.4324, -2.5698], street: 'Juniper Avenue', place: 'Knowle', price: 450000, beds: 3, baths: 1, type: S, age: 9, text: 'Edwardian semi with a wide hallway, stained glass in the front door and a mature garden.' },
  { at: [51.4299, -2.5747], street: 'Beacon Crescent', place: 'Knowle', price: 375000, beds: 3, baths: 1, type: T, age: 1, text: 'Terraced house with views across the city from the back bedrooms.' },
  { at: [51.4421, -2.5757], street: 'Kite Hill', place: 'Totterdown', price: 525000, beds: 3, baths: 2, type: T, age: 4, text: 'Brightly painted terrace on one of the steep streets, with a roof terrace and a view that explains the climb.' },
  { at: [51.4409, -2.5731], street: 'Halyard Terrace', place: 'Totterdown', price: 310000, beds: 2, baths: 1, type: F, age: 22, text: 'Hall-floor flat in a converted townhouse, with tall sash windows and a shared garden.' },
  { at: [51.4433, -2.5779], street: 'Signal Row', place: 'Totterdown', price: 485000, was: 500000, beds: 3, baths: 1, type: T, age: 47, text: null },
  { at: [51.4387, -2.5868], street: 'Tannery Street', place: 'Windmill Hill', price: 460000, beds: 3, baths: 1, type: T, age: 15, text: 'Victorian terrace near the city farm, with a knocked-through living room and a cellar.' },
  { at: [51.4406, -2.5952], street: 'Sailcloth Yard', place: 'Bedminster', price: 295000, beds: 2, baths: 1, type: F, age: 6, text: 'Top-floor flat in a former warehouse, with exposed brick and a shared roof garden.' },
  { at: [51.4488, -2.5789], street: 'The Sidings', place: 'Temple Quarter', price: 245000, beds: 0, baths: 1, type: F, age: 30, text: 'Studio with a separate kitchen, a few minutes on foot from the station.' },
  { at: [51.4562, -2.5795], street: 'Chandler Court', place: 'Old Market', price: 260000, beds: 1, baths: 1, type: F, age: 11, text: 'One-bedroom flat on a quiet courtyard behind the main street.' },
  { at: [51.4551, -2.5641], street: 'Foundry Walk', place: 'Barton Hill', price: 235000, was: 250000, beds: 2, baths: 1, type: F, age: 71, text: 'Two-bedroom maisonette with its own front door and a small balcony.' },
  { at: [51.4598, -2.5597], street: 'Pippin Street', place: 'Redfield', price: 390000, beds: 3, baths: 1, type: T, age: 2, text: 'Terraced house with a side return kitchen and a garden laid out in raised beds.' },
  { at: [51.4586, -2.5552], street: 'Quarry Steps', place: 'Redfield', price: 350000, beds: 2, baths: 1, type: T, age: 26, text: 'Two double bedrooms, stripped floors and a compact courtyard garden.' },
  { at: [51.4613, -2.5381], street: 'Bellflower Road', place: 'St George', price: 375000, beds: 3, baths: 1, type: S, age: 17, text: 'Semi-detached house close to the park, with off-street parking and a large shed.' },
  { at: [51.4629, -2.5432], street: 'Lantern Lane', place: 'St George', price: null, beds: 5, baths: 3, type: D, age: 8, text: 'Double-fronted Victorian villa with a coach house. Price on application.' },
  { at: [51.4561, -2.5318], street: 'Kingfisher Wharf', place: 'Crews Hole', price: 415000, beds: 3, baths: 2, type: T, age: 13, text: 'Modern townhouse above the river, with a first-floor living room and a balcony.' },
  { at: [51.4659, -2.5641], street: 'Marigold Street', place: 'Easton', price: 405000, was: 420000, beds: 3, baths: 1, type: T, age: 38, text: 'Colourful terrace with a kitchen extension and a garden studio.' },
  { at: [51.4644, -2.5679], street: 'Tamarind Place', place: 'Easton', price: 275000, beds: 2, baths: 1, type: F, age: 0, text: 'Garden flat with a private entrance and a working fireplace.' },
  { at: [51.4718, -2.5588], street: 'Frome View', place: 'Eastville', price: 335000, beds: 3, baths: 1, type: T, age: 21, text: 'Three-bedroom terrace looking over the park from the front.', photo: false },
  { at: [51.4692, -2.5268], street: 'Collier Close', place: 'Speedwell', price: 320000, beds: 3, baths: 1, type: S, age: 44, text: 'Semi with a generous rear garden and scope to extend, subject to consent.', agent: null },
  { at: [51.4789, -2.5287], street: 'Thistle Grove', place: 'Fishponds', price: 445000, beds: 4, baths: 2, type: S, age: 5, text: 'Four-bedroom semi with a loft conversion and a log burner in the front room.' },
  { at: [51.4624, -2.5069], street: 'Hopewell Gardens', place: 'Kingswood', price: 355000, beds: 3, baths: 2, type: D, age: 16, text: 'Link-detached house on a cul-de-sac, with a conservatory and a garage.' },
  { at: [51.4463, -2.5123], street: 'Riverside Paddock', place: 'Hanham', price: 725000, was: 750000, beds: 5, baths: 3, type: D, age: 58, text: 'Large detached house on a third of an acre, with an annexe above the double garage.' },
  { at: [51.4449, -2.5167], street: 'Woodlark Way', place: 'Hanham', price: 310000, beds: 2, baths: 1, type: B, age: 24, text: 'Semi-detached bungalow with a wet room and a level, low-maintenance garden.' },
  { at: [51.4141, -2.5447], street: 'Ridgeway Court', place: 'Stockwood', price: 300000, beds: 3, baths: 1, type: T, age: 33, text: 'End-of-terrace house on the edge of open space, with a garage in a block.' },
  // Deliberately sparse, so gaps in real data are always being exercised.
  { at: [51.4178, -2.5779], street: 'Aviation Way', place: 'Hengrove', price: 265000, beds: null, baths: null, type: null, age: 10, text: null, agent: null, photo: false },
  { at: null, street: 'Address on request', place: 'Bristol', price: 550000, beds: 4, baths: 2, type: D, age: 7, text: 'Private sale. The location is shared with buyers on enquiry.' },
];

const agents = ['Harbour & Hill (demo)', 'Penrose Lane (demo)', 'Avon Row (demo)'];

export const mock: Provider = {
  demo: true,
  async fetchListings() {
    return rows.map((r, i): Listing => ({
      id: `demo-${i + 1}`,
      price: r.price,
      beds: r.beds,
      baths: r.baths,
      type: r.type,
      displayAddress: `${r.street}, ${r.place}`,
      lat: r.at?.[0] ?? null,
      lng: r.at?.[1] ?? null,
      summary: r.text,
      imageUrl: r.photo === false || !r.type ? null : `placeholders/${r.type.toLowerCase()}-${(i % 3) + 1}.svg`,
      sourceUrl: i % 9 === 8 ? null : 'https://example.com/',
      agent: r.agent === undefined ? agents[i % agents.length]! : r.agent,
      firstSeen: new Date(Date.now() - r.age * 86_400_000).toISOString().slice(0, 10),
      previousPrice: r.was ?? null,
    }));
  },
};
