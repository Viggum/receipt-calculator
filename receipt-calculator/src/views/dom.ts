/** The small DOM helpers of the views. Text is always set as text, never as HTML (TS-02). */

export function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text; // recognised text is untrusted (TS-02): text only, never HTML
  if (className) node.className = className;
  return node;
}

export function button(text: string, className = ''): HTMLButtonElement {
  const node = element('button', text, className);
  node.type = 'button';
  return node;
}

/** The user has asked for reduced motion (A3). */
export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const scrollBehavior = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth');

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Line icons drawn with DOM calls (no markup strings); paths in a 24 × 24 box. */
export const ICONS = {
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  chevron: ['M6 9l6 6 6-6'],
  plus: ['M12 5v14M5 12h14'],
  trash: ['M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12'],
  warn: ['M12 8v5M12 16.5v.5', 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'],
} satisfies Record<string, string[]>;

export function icon(name: keyof typeof ICONS, className = ''): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.setAttribute('class', className);
  for (const d of ICONS[name]) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** The dashed ring of what belongs to nobody (Jakamatta). */
export function dashedRing(className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  const circle = document.createElementNS(SVG_NS, 'circle');
  for (const [name, value] of [['cx', '12'], ['cy', '12'], ['r', '10']] as const) circle.setAttribute(name, value);
  svg.append(circle);
  return svg;
}

/**
 * Makes `nodes` the children of `parent`, in order, without moving a node that is already
 * in its place: a moved element loses the focus, and iOS then closes the keyboard of the
 * row being edited. Other children are removed.
 */
export function syncChildren(parent: Element, nodes: readonly Element[]): void {
  // Removing first keeps the remaining nodes in place when only some are dropped.
  const wanted = new Set(nodes);
  for (const child of [...parent.children]) if (!wanted.has(child)) child.remove();
  nodes.forEach((node, i) => {
    const current = parent.children[i];
    if (current !== node) parent.insertBefore(node, current ?? null);
  });
}

/** The lower edge of what is seen of the page: the top of the keyboard while a text field has focus. */
export function visibleBottom(): number {
  const viewport = window.visualViewport;
  if (viewport === null || !(document.activeElement instanceof HTMLInputElement)) return document.documentElement.clientHeight;
  return viewport.offsetTop + viewport.height;
}

/**
 * Focuses a field without moving the page. Otherwise iOS scrolls so that the field comes to
 * the middle of what the keyboard leaves visible, also when it was in view already (WebKit,
 * _zoomToFocusRect with forceScroll): a field in a bar at the top of the page threw the page.
 */
export function focusInPlace(field: HTMLInputElement): void {
  field.focus({ preventScroll: true });
}

/**
 * iOS does not always lift a focused field above the keyboard, least of all near the end
 * of the page. When the keyboard opens (the visual viewport shrinks) or the focus moves,
 * scroll the field into the part of the page left visible.
 */
export function keepFocusedFieldVisible(root: HTMLElement): void {
  const viewport = window.visualViewport;
  if (viewport === null) return;
  const reveal = (): void => {
    const field = document.activeElement;
    if (!(field instanceof HTMLInputElement) || !root.contains(field)) return;
    const hidden = field.getBoundingClientRect().bottom + 16 - visibleBottom();
    // Neither under what stays at the top of the page (the field's scroll margin in the CSS).
    const above = field.getBoundingClientRect().top - (parseFloat(getComputedStyle(field).scrollMarginTop) || 0);
    if (above < 0) window.scrollBy({ top: above, behavior: scrollBehavior() });
    else if (hidden > 0) window.scrollBy({ top: hidden, behavior: scrollBehavior() });
  };
  viewport.addEventListener('resize', reveal);
  root.addEventListener('focusin', () => requestAnimationFrame(reveal));
}
