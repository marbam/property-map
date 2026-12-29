import { badges } from './badges.ts';
import { byId, el } from './dom.ts';
import { facts, fullPrice, isReduced, safeLink } from './listing.ts';
import type { Listing } from './types.ts';

// <dialog> gives us the focus trap, Escape to close and returning focus afterwards.
const dialog = byId<HTMLDialogElement>('modal');
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const closeButton = () => el('button', { type: 'button', className: 'close', ariaLabel: 'Close', onclick: () => dialog.close() }, '×');

function show(...content: (Node | false | null)[]): void {
  dialog.replaceChildren(closeButton(), el('div', { className: 'sheet' }, ...content));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

export function showListing(l: Listing, generatedAt: string): void {
  const link = safeLink(l.sourceUrl);
  const photo = l.imageUrl ? el('img', { src: l.imageUrl, alt: '', width: 600, height: 400 }) : null;
  photo?.addEventListener('error', () => photo.remove());

  show(
    photo,
    el('div', { className: 'body' },
      el('div', { className: 'badges' }, ...badges(l, generatedAt)),
      el('p', { className: 'price' }, fullPrice(l.price), isReduced(l) && el('s', { ariaLabel: `Was ${fullPrice(l.previousPrice)}` }, fullPrice(l.previousPrice))),
      el('h2', { id: 'modal-title' }, l.displayAddress ?? 'Address not given'),
      el('p', { className: 'facts' }, facts(l) || 'No room details given'),
      l.summary ? el('p', { className: 'text' }, l.summary) : null,
      l.lat === null ? el('p', { className: 'note' }, 'No location given, so this home isn’t on the map.') : null,
      el('p', { className: 'note' }, [l.agent && `Listed by ${l.agent}`, l.firstSeen && `first seen ${date(l.firstSeen)}`].filter(Boolean).join(', ')),
      link ? el('a', { href: link, target: '_blank', rel: 'noopener noreferrer', className: 'cta' }, 'View original listing') : null,
    ),
  );
}

/** For homes sharing one point, such as flats in the same building. */
export function showChooser(listings: Listing[], onPick: (l: Listing) => void): void {
  show(
    el('div', { className: 'body' },
      el('h2', { id: 'modal-title' }, `${listings.length} homes here`),
      el('ul', { className: 'chooser' }, ...listings.map((l) =>
        el('li', {}, el('button', { type: 'button', onclick: () => onPick(l) },
          el('strong', {}, fullPrice(l.price)), el('span', {}, facts(l) || 'No room details given'), el('span', {}, l.displayAddress ?? ''))))),
    ),
  );
}
