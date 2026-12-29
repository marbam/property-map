type Child = Node | string | null | false;

/** Builds elements with text nodes only, so listing text can never become HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Omit<HTMLElementTagNameMap[K], 'style'>> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c): c is Node | string => c !== null && c !== false && c !== ''));
  return node;
}

export const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
