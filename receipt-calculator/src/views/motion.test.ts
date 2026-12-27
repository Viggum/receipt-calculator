import { describe, expect, it } from 'vitest';
import { scrollToShow } from './motion.ts';

describe('scrollToShow', () => {
  const view = { top: 72, bottom: 680 };

  it('does not move the page when the box is already in view', () => {
    expect(scrollToShow({ top: 72, bottom: 680 }, view)).toBe(0);
    expect(scrollToShow({ top: 200, bottom: 500 }, view)).toBe(0);
  });

  it('scrolls down just enough to show a box that goes below the view', () => {
    expect(scrollToShow({ top: 580, bottom: 1000 }, view)).toBe(320);
  });

  it('scrolls up just enough to show a box that starts above the view', () => {
    expect(scrollToShow({ top: -300, bottom: 120 }, view)).toBe(-372);
  });

  it('shows the top of a box taller than the view', () => {
    expect(scrollToShow({ top: 100, bottom: 900 }, view)).toBe(28);
    // From above only its lower edge is out of place, so that is the shorter way.
    expect(scrollToShow({ top: -500, bottom: 300 }, view)).toBe(-380);
  });

  it('leaves a box that fills the whole view where it is', () => {
    expect(scrollToShow({ top: 0, bottom: 900 }, view)).toBe(0);
  });
});
