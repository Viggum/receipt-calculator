import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../shared/receipt-core/types.ts';
import { areaToImage, clampZoom, imageToArea, MAX_ZOOM, NO_ZOOM, pan, pinch, type Zoom, type ZoomArea } from './zoom.ts';

/** A long receipt on a phone: as high as the area, much narrower. */
const LONG: ZoomArea = { width: 90, height: 600, areaWidth: 360, areaHeight: 600 };
const PHOTO: ZoomArea = { width: 360, height: 480, areaWidth: 360, areaHeight: 600 };

const coordinate = fc.double({ min: -300, max: 300, noNaN: true });
const point = fc.record({ x: coordinate, y: coordinate });
const area = fc.constantFrom(LONG, PHOTO);
/** Any zoom the view can be in. */
const zoomed = (a: ZoomArea) => fc.record({ scale: fc.double({ min: 1, max: MAX_ZOOM, noNaN: true }), x: coordinate, y: coordinate }).map((z) => clampZoom(z, a));

const pair = (a: Point, b: Point): [Point, Point] => [a, b];
const expectPoint = (actual: Point, expected: Point, digits = 6): void => {
  expect(actual.x).toBeCloseTo(expected.x, digits);
  expect(actual.y).toBeCloseTo(expected.y, digits);
};

describe('zoom of the crop view', () => {
  it('without zoom the image fits in the middle of the area', () => {
    expectPoint(imageToArea({ x: 0, y: 0 }, NO_ZOOM, LONG), { x: -45, y: -300 });
    expectPoint(imageToArea({ x: 1, y: 1 }, NO_ZOOM, LONG), { x: 45, y: 300 });
  });

  it('image and area coordinates are inverses at every zoom', () => {
    fc.assert(
      fc.property(area.chain((a) => fc.tuple(fc.constant(a), zoomed(a), point)), ([a, zoom, p]) => {
        expectPoint(imageToArea(areaToImage(p, zoom, a), zoom, a), p);
      }),
      { seed: 20261227 },
    );
  });

  it('spreading two fingers zooms by as much as they spread', () => {
    const zoom = pinch(NO_ZOOM, pair({ x: -50, y: 0 }, { x: 50, y: 0 }), pair({ x: -100, y: 0 }, { x: 100, y: 0 }), PHOTO);
    expect(zoom.scale).toBeCloseTo(2);
    expectPoint(zoom, { x: 0, y: 0 });
  });

  it('the spot between the fingers stays between them, also when they move together', () => {
    // Zoomed in the middle of a large image, so that the edges do not hold it back.
    const start: Zoom = { scale: 3, x: 40, y: -60 };
    const from = pair({ x: 20, y: 100 }, { x: 80, y: 160 });
    const to = pair({ x: -10, y: 60 }, { x: 80, y: 150 });
    const spot = areaToImage({ x: 50, y: 130 }, start, PHOTO);
    const next = pinch(start, from, to, PHOTO);
    expect(next.scale).toBeCloseTo(4.5);
    expectPoint(imageToArea(spot, next, PHOTO), { x: 35, y: 105 });
  });

  it('at the closest zoom the fingers still move the image', () => {
    const start: Zoom = { scale: MAX_ZOOM, x: 0, y: 0 };
    const next = pinch(start, pair({ x: -30, y: 0 }, { x: 70, y: 0 }), pair({ x: -60, y: 30 }, { x: 120, y: 30 }), PHOTO);
    expect(next.scale).toBe(MAX_ZOOM);
    expectPoint(next, { x: 10, y: 30 });
  });

  it('one finger moves a zoomed image, up to its edge, and never an unzoomed one', () => {
    expectPoint(pan(NO_ZOOM, 50, -50, PHOTO), { x: 0, y: 0 });
    const zoom: Zoom = { scale: 2, x: 0, y: 0 };
    expectPoint(pan(zoom, 30, -40, PHOTO), { x: 30, y: -40 });
    const atEdge = pan(zoom, 5000, 5000, PHOTO);
    // The image's top left corner is at the area's top left corner, where it can be grabbed.
    expectPoint(imageToArea({ x: 0, y: 0 }, atEdge, PHOTO), { x: -180, y: -300 });
  });

  it('a direction in which the image fits stays centred', () => {
    const zoom = pan({ scale: 3, x: 0, y: 0 }, 100, 100, LONG); // 270 px wide in a 360 px area
    expectPoint(zoom, { x: 0, y: 100 });
  });

  it('every gesture leaves the image over the area and the zoom within its limits', () => {
    fc.assert(
      fc.property(area.chain((a) => fc.tuple(fc.constant(a), zoomed(a), point, point, point, point)), ([a, zoom, p, q, r, s]) => {
        const next = pinch(zoom, [p, q], [r, s], a);
        expect(next.scale).toBeGreaterThanOrEqual(1);
        expect(next.scale).toBeLessThanOrEqual(MAX_ZOOM);
        for (const [size, room, middle] of [
          [a.width * next.scale, a.areaWidth, next.x],
          [a.height * next.scale, a.areaHeight, next.y],
        ] as const) {
          // Covers the area from edge to edge, or is in its middle when it fits.
          if (size >= room) expect(Math.abs(middle)).toBeLessThanOrEqual((size - room) / 2 + 1e-9);
          else expect(middle).toBeCloseTo(0);
        }
      }),
      { seed: 20261227 },
    );
  });

  it('two fingers on one spot do not break the zoom', () => {
    const same = { x: 10, y: 10 };
    const next = pinch({ scale: 2, x: 0, y: 0 }, [same, same], [same, { x: 60, y: 10 }], PHOTO);
    expect(next.scale).toBe(2);
    expect(Number.isFinite(next.x) && Number.isFinite(next.y)).toBe(true);
  });
});
