import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { FULL_IMAGE_QUAD, isValidCropQuad, mapPoint, squareToQuad } from '../../../shared/receipt-core/preprocess/perspective.ts';
import { cornerAt, initialCrop, isAdjusted, moveCorner, sourceToView, turnClockwise, turnedAspect, viewCorners, viewToSource, type CropState, type Turns } from './crop.ts';

const TURNS: Turns[] = [0, 1, 2, 3];
const SCREEN_ORDER = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

describe('crop state', () => {
  it('starts with the whole image, unturned (user decision 23.12.2026)', () => {
    expect(initialCrop()).toEqual({ turns: 0, quad: FULL_IMAGE_QUAD });
    expect(isAdjusted(initialCrop())).toBe(false);
  });

  it('view and source coordinates are inverses for every turn', () => {
    fc.assert(
      fc.property(fc.constantFrom(...TURNS), fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (turns, x, y) => {
        const back = sourceToView(viewToSource({ x, y }, turns), turns);
        expect(back.x).toBeCloseTo(x, 12);
        expect(back.y).toBeCloseTo(y, 12);
      }),
      { seed: 20261223 },
    );
  });

  it('a clockwise turn puts the source bottom-left at the top-left of the screen', () => {
    expect(viewToSource({ x: 0, y: 0 }, 1)).toEqual({ x: 0, y: 1 });
    expect(viewToSource({ x: 0, y: 0 }, 2)).toEqual({ x: 1, y: 1 });
    expect(viewToSource({ x: 0, y: 0 }, 3)).toEqual({ x: 1, y: 0 });
  });

  it('turning keeps the corners on the receipt and in screen order', () => {
    let state = initialCrop();
    for (let i = 0; i < 4; i++) {
      state = turnClockwise(state);
      expect(viewCorners(state)).toEqual(SCREEN_ORDER);
      expect(isValidCropQuad(state.quad)).toBe(true);
    }
    expect(state).toEqual(initialCrop());
  });

  it('a turned crop is the same receipt area', () => {
    const moved = moveCorner(moveCorner(initialCrop(), 0, { x: 0.2, y: 0.1 }), 2, { x: 0.9, y: 0.8 });
    const turned = turnClockwise(moved);
    expect(new Set(turned.quad.map((p) => `${p.x},${p.y}`))).toEqual(new Set(moved.quad.map((p) => `${p.x},${p.y}`)));
    // The corner dragged to the top-left is now at the top-right of the screen.
    expect(viewCorners(turned)[1]!.x).toBeCloseTo(0.9);
    expect(viewCorners(turned)[1]!.y).toBeCloseTo(0.2);
  });

  it('turnedAspect swaps the sides on a quarter turn', () => {
    expect(turnedAspect(initialCrop(), 400, 300)).toBeCloseTo(4 / 3);
    expect(turnedAspect(turnClockwise(initialCrop()), 400, 300)).toBeCloseTo(3 / 4);
  });

  it('isAdjusted after a turn or a moved corner', () => {
    expect(isAdjusted(turnClockwise(initialCrop()))).toBe(true);
    expect(isAdjusted(moveCorner(initialCrop(), 1, { x: 0.9, y: 0 }))).toBe(true);
  });
});

describe('moveCorner', () => {
  it('moves a corner on a turned image to the point on screen', () => {
    const state = moveCorner(turnClockwise(initialCrop()), 0, { x: 0.1, y: 0.2 });
    expect(viewCorners(state)[0]!.x).toBeCloseTo(0.1, 12);
    expect(viewCorners(state)[0]!.y).toBeCloseTo(0.2, 12);
    expect(state.quad[0]).toEqual(viewToSource({ x: 0.1, y: 0.2 }, 1));
  });

  it('holds a corner dragged outside the image at its edge', () => {
    const state = moveCorner(initialCrop(), 2, { x: 1.4, y: -0.2 + 1 });
    expect(state.quad[2]).toEqual({ x: 1, y: 0.8 });
  });

  it('refuses a move that would cross or fold the corners', () => {
    const start = initialCrop();
    expect(moveCorner(start, 0, { x: 1, y: 1 })).toBe(start); // onto the opposite corner
    expect(moveCorner(start, 0, { x: 0.9, y: 0.95 })).toBe(start); // past the diagonal: concave
    expect(moveCorner(start, 1, { x: 0, y: 0.5 })).toBe(start); // onto the left edge
  });

  it('ignores an unknown corner or a point that is not a number', () => {
    const start = initialCrop();
    expect(moveCorner(start, 4, { x: 0.5, y: 0.5 })).toBe(start);
    expect(moveCorner(start, 0, { x: Number.NaN, y: 0.5 })).toBe(start);
  });

  it('every accepted move leaves a crop the worker accepts', () => {
    const point = fc.record({ x: fc.double({ min: -0.5, max: 1.5, noNaN: true }), y: fc.double({ min: -0.5, max: 1.5, noNaN: true }) });
    const step = fc.oneof(fc.constant<'turn'>('turn'), fc.tuple(fc.integer({ min: 0, max: 3 }), point));
    fc.assert(
      fc.property(fc.array(step, { maxLength: 30 }), (steps) => {
        let state: CropState = initialCrop();
        for (const s of steps) state = s === 'turn' ? turnClockwise(state) : moveCorner(state, s[0], s[1]);
        expect(isValidCropQuad(state.quad)).toBe(true);
        // Corner 0 is the corrected image's top-left: the map from the unit square starts there.
        const origin = mapPoint(squareToQuad(state.quad), 0, 0);
        expect(origin.x).toBeCloseTo(state.quad[0].x, 9);
      }),
      { seed: 20261223, numRuns: 300 },
    );
  });
});

describe('cornerAt', () => {
  it('finds the nearest corner within reach, in screen pixels', () => {
    const state = initialCrop();
    expect(cornerAt(state, { x: 10, y: 12 }, 300, 400, 44)).toBe(0);
    expect(cornerAt(state, { x: 290, y: 395 }, 300, 400, 44)).toBe(2);
    expect(cornerAt(state, { x: 150, y: 200 }, 300, 400, 44)).toBeNull();
  });

  it('reaches a corner from outside the image (the corners sit on its edges)', () => {
    expect(cornerAt(initialCrop(), { x: 310, y: -8 }, 300, 400, 44)).toBe(1);
  });
});
