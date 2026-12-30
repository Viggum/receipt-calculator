/**
 * Opening and closing with one motion (A3; user's request 27.12.2026: things that open
 * smoothly must close smoothly too). Three parts, used together or alone:
 *
 * - slideHeight: a box slides from its earlier height to its new one.
 * - slideIntoView: the page scrolls along with that slide, so that the opening box pushes
 *   the page (user's request 28.12.2026) instead of the page moving after it.
 * - leaveCopy: what is closed stays for the moment of the motion as an inert picture, so
 *   the real element is free at once (the one row editor may already be opening in the
 *   next row, and nothing waits for an animation).
 *
 * Done here and not with CSS transitions of `display`: Safari 27 turns those off for
 * popovers (MDN compatibility data, checked 27.12.2026), and Safari cannot animate to an
 * automatic height. With reduced motion everything changes at once.
 */
import { reducedMotion, scrollBehavior, visibleBottom } from './dom.ts';

/** The same time and curve as in the CSS (--motion, --ease). */
const MOTION_MS = 250;
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

export const heightOf = (node: Element): number => node.getBoundingClientRect().height;

interface Slide {
  /** The height at the end. */
  target: number;
  end: () => void;
  /** Runs when the node has slid to its place; not at all if the slide is cut short. */
  onFinish?: () => void;
}

const running = new Map<HTMLElement, Slide>();

/** Ends a slide at once, in its final state. */
function endSlide(node: HTMLElement): void {
  running.get(node)?.end();
}

export function endAllSlides(): void {
  for (const slide of [...running.values()]) slide.end();
}

/**
 * Slides the node from the height `from` (measured before the change, also in the middle
 * of an earlier slide) to its present natural height, or to `to`. `onEnd` runs when the
 * slide ends or is cut short; at once when there is nothing to animate.
 */
export function slideHeight(node: HTMLElement, from: number, { to, onEnd }: { to?: number; onEnd?: () => void } = {}): void {
  endSlide(node);
  const target = to ?? heightOf(node);
  if (reducedMotion() || Math.abs(target - from) < 1) {
    onEnd?.();
    return;
  }
  node.style.overflow = 'clip';
  const animation = node.animate([{ height: `${from}px` }, { height: `${target}px` }], { duration: MOTION_MS, easing: EASE, fill: 'forwards' });
  const slide: Slide = {
    target,
    end() {
      running.delete(node);
      onEnd?.();
      animation.cancel(); // back to the automatic height
      node.style.overflow = '';
    },
  };
  running.set(node, slide);
  animation.onfinish = () => {
    slide.end();
    slide.onFinish?.();
  };
}

export interface Span {
  top: number;
  bottom: number;
}

/**
 * How far to scroll to show the box in the view: the least that shows all of it, or its
 * top when it is taller than the view. The same rule as scrollIntoView with 'nearest'.
 */
export function scrollToShow(box: Span, view: Span): number {
  const top = box.top - view.top;
  const bottom = box.bottom - view.bottom;
  if (top > 0 && bottom > 0) return Math.min(top, bottom);
  if (top < 0 && bottom < 0) return Math.max(top, bottom);
  return 0;
}

/** How far the page is from showing the node as it will be when every slide has ended. */
function scrollLeft(node: HTMLElement): number {
  let top = node.getBoundingClientRect().top;
  for (const [other, slide] of running) {
    if (other.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) top += slide.target - heightOf(other);
  }
  const height = running.get(node)?.target ?? heightOf(node);
  const { scrollMarginTop, scrollMarginBottom } = getComputedStyle(node);
  return scrollToShow({ top, bottom: top + height }, { top: parseFloat(scrollMarginTop), bottom: visibleBottom() - parseFloat(scrollMarginBottom) });
}

/**
 * Brings the node into view while it slides open: in every frame the page moves the same
 * share of its way as the node grows of its own, so the two start and end together.
 * The way is measured again in every frame, since the keyboard may open in the middle.
 * Stops if the node is closed before it is open; nothing happens without a node (saving
 * the previous editor may have removed the group discount that was tapped).
 */
export function slideIntoView(node: HTMLElement | undefined): void {
  if (node === undefined) return;
  const slide = running.get(node);
  if (slide === undefined) {
    node.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
    return;
  }
  let height = heightOf(node);
  const step = (): void => {
    if (running.get(node) !== slide) return;
    const now = heightOf(node);
    const share = height === slide.target ? 1 : (now - height) / (slide.target - height);
    window.scrollBy(0, scrollLeft(node) * share);
    height = now;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  slide.onFinish = () => window.scrollBy(0, scrollLeft(node));
}

/**
 * Leaves an inert copy right after the node, fading out as the node faded in (CSS class
 * "closing"), and removes it when done. Call before hiding or moving the node.
 */
export function leaveCopy(node: HTMLElement): void {
  if (reducedMotion()) return;
  const copy = node.cloneNode(true) as HTMLElement;
  // Cloning does not copy what is chosen in a select.
  const chosen = node.querySelectorAll('select');
  copy.querySelectorAll('select').forEach((select, i) => {
    select.value = chosen[i]!.value;
  });
  for (const part of [copy, ...copy.querySelectorAll('[id]')]) part.removeAttribute('id');
  copy.removeAttribute('popover');
  copy.removeAttribute('role'); // a copied live region must not be read out again
  copy.style.cssText = node.style.cssText;
  copy.inert = true;
  copy.classList.add('closing');
  node.after(copy);
  // Also when the view is hidden in the middle: the animation is then cancelled.
  void Promise.allSettled(copy.getAnimations().map((animation) => animation.finished)).then(() => copy.remove());
}

/** A <details> that slides open and closed. */
export function slideDetails(details: HTMLDetailsElement): void {
  const summary = details.querySelector('summary')!;
  let open = details.open;
  summary.addEventListener('click', (event) => {
    event.preventDefault();
    const from = heightOf(details);
    endSlide(details);
    open = !open;
    details.classList.toggle('opened', open); // at once, unlike the attribute: the arrow turns with the slide
    if (open) {
      details.open = true;
      slideHeight(details, from);
    } else {
      slideHeight(details, from, { to: heightOf(summary), onEnd: () => (details.open = false) });
    }
  });
}
