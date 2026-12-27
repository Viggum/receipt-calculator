/**
 * Opening and closing with one motion (A3; user's request 27.12.2026: things that open
 * smoothly must close smoothly too). Two parts, used together or alone:
 *
 * - slideHeight: a box slides from its earlier height to its new one.
 * - leaveCopy: what is closed stays for the moment of the motion as an inert picture, so
 *   the real element is free at once (the one row editor may already be opening in the
 *   next row, and nothing waits for an animation).
 *
 * Done here and not with CSS transitions of `display`: Safari 27 turns those off for
 * popovers (MDN compatibility data, checked 27.12.2026), and Safari cannot animate to an
 * automatic height. With reduced motion everything changes at once.
 */
import { reducedMotion } from './dom.ts';

/** The same time and curve as in the CSS (--motion, --ease). */
const MOTION_MS = 200;
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

export const heightOf = (node: Element): number => node.getBoundingClientRect().height;

interface Slide {
  end: () => void;
  after: (() => void)[];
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
    end() {
      running.delete(node);
      onEnd?.();
      animation.cancel(); // back to the automatic height
      node.style.overflow = '';
    },
    after: [],
  };
  running.set(node, slide);
  animation.onfinish = () => {
    slide.end();
    for (const action of slide.after) action();
  };
}

/** Runs the action when the node has slid to its place; not at all if the slide is cut short. */
export function afterSlide(node: HTMLElement, action: () => void): void {
  const slide = running.get(node);
  if (slide === undefined) action();
  else slide.after.push(action);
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
    if (open) {
      details.open = true;
      slideHeight(details, from);
    } else {
      slideHeight(details, from, { to: heightOf(summary), onEnd: () => (details.open = false) });
    }
  });
}
