import { el } from './dom.ts';
import { isNew, isReduced } from './listing.ts';
import type { Listing } from './types.ts';

export function badges(l: Listing, generatedAt: string): HTMLElement[] {
  return [
    isNew(l, generatedAt) && el('span', { className: 'badge new' }, 'New'),
    isReduced(l) && el('span', { className: 'badge reduced' }, 'Reduced'),
  ].filter((b) => b !== false);
}
