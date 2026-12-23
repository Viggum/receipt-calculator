import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point, Quad } from '../types.ts';
import { applyOrientation, createRaster, resizeArea, type RasterImage } from './image.ts';
import {
  correctedSize,
  cropToQuad,
  FULL_IMAGE_QUAD,
  isConvexClockwise,
  isValidCropQuad,
  mapPoint,
  squareToQuad,
  warpPerspective,
  type CropQuad,
  type Homography,
} from './perspective.ts';

const quad = (...xy: number[]): Quad => [0, 2, 4, 6].map((i) => ({ x: xy[i]!, y: xy[i + 1]! })) as unknown as Quad;

/** Red channel = pixel number, so positions can be followed. */
function numbered(width: number, height: number): RasterImage {
  const img = createRaster(width, height);
  for (let i = 0; i < width * height; i++) {
    img.data[i * 4] = i % 256;
    img.data[i * 4 + 1] = (i * 7) % 256;
    img.data[i * 4 + 2] = (i * 13) % 256;
    img.data[i * 4 + 3] = 255;
  }
  return img;
}

/** Inverse of the projective map (adjugate of the 3 × 3 matrix): source point → (u, v). */
function invert(m: Homography): (p: Point) => { u: number; v: number } {
  const A = [m.a, m.b, m.c, m.d, m.e, m.f, m.g, m.h, 1];
  const [a, b, c, d, e, f, g, h, i] = A as [number, number, number, number, number, number, number, number, number];
  const inv = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  return ({ x, y }) => {
    const w = inv[6]! * x + inv[7]! * y + inv[8]!;
    return { u: (inv[0]! * x + inv[1]! * y + inv[2]!) / w, v: (inv[3]! * x + inv[4]! * y + inv[5]!) / w };
  };
}

describe('squareToQuad', () => {
  const quads: Quad[] = [
    quad(0, 0, 10, 0, 10, 20, 0, 20), // rectangle (affine branch)
    quad(30, 40, 370, 10, 390, 560, 5, 520), // photo taken at an angle
    quad(100, 50, 300, 120, 260, 400, 40, 330), // rotated and tilted
  ];

  it.each(quads)('maps the unit square corners onto the corners (%#)', (...corners) => {
    const q = corners as unknown as Quad;
    const m = squareToQuad(q);
    const mapped = [mapPoint(m, 0, 0), mapPoint(m, 1, 0), mapPoint(m, 1, 1), mapPoint(m, 0, 1)];
    mapped.forEach((p, i) => {
      expect(p.x).toBeCloseTo(q[i]!.x, 9);
      expect(p.y).toBeCloseTo(q[i]!.y, 9);
    });
  });

  it('keeps straight lines straight (points on an edge stay on it)', () => {
    const q = quads[1]!;
    const m = squareToQuad(q);
    for (const t of [0.1, 0.37, 0.8]) {
      const p = mapPoint(m, t, 1); // bottom edge, quad[3] → quad[2]
      const cross = (q[2]!.x - q[3]!.x) * (p.y - q[3]!.y) - (q[2]!.y - q[3]!.y) * (p.x - q[3]!.x);
      expect(Math.abs(cross)).toBeLessThan(1e-6);
    }
  });

  it('rejects a degenerate quadrilateral', () => {
    expect(() => squareToQuad(quad(0, 0, 10, 0, 20, 0, 30, 0))).toThrow(RangeError);
    expect(() => squareToQuad(quad(0, 0, 0, 0, 0, 0, 0, 0))).toThrow(RangeError);
  });
});

describe('isValidCropQuad', () => {
  it('accepts the whole image and its turned versions', () => {
    expect(isValidCropQuad(FULL_IMAGE_QUAD)).toBe(true);
    // Turned 90° clockwise: the corrected image's top-left is the source's bottom-left.
    expect(isValidCropQuad(quad(0, 1, 0, 0, 1, 0, 1, 1))).toBe(true);
    expect(isValidCropQuad(quad(1, 1, 0, 1, 0, 0, 1, 0))).toBe(true);
  });

  it('accepts a tilted receipt', () => {
    expect(isValidCropQuad(quad(0.1, 0.05, 0.85, 0.1, 0.9, 0.95, 0.05, 0.9))).toBe(true);
  });

  it.each([
    ['counter-clockwise (mirrored)', quad(0, 0, 0, 1, 1, 1, 1, 0)],
    ['crossed (bow tie)', quad(0, 0, 1, 1, 1, 0, 0, 1)],
    ['concave', quad(0, 0, 1, 0, 0.3, 0.3, 0, 1)],
    ['outside the image', quad(-0.1, 0, 1, 0, 1, 1, 0, 1)],
    ['beyond the image', quad(0, 0, 1.01, 0, 1, 1, 0, 1)],
    ['NaN', quad(0, 0, 1, Number.NaN, 1, 1, 0, 1)],
    ['tiny', quad(0.5, 0.5, 0.51, 0.5, 0.51, 0.51, 0.5, 0.51)],
    ['two corners together', quad(0, 0, 5e-324, 0, 1, 1, 0, 1)],
    ['a side shorter than 2 %', quad(0, 0, 0.015, 0, 1, 1, 0, 1)],
    ['a corner of almost 180°', quad(0, 0, 1, 0, 1, 1, 0.5, 0.52)],
  ])('rejects %s', (_, q) => {
    expect(isValidCropQuad(q)).toBe(false);
  });

  it('rejects malformed values', () => {
    expect(isValidCropQuad(null)).toBe(false);
    expect(isValidCropQuad([{ x: 0, y: 0 }])).toBe(false);
    expect(isValidCropQuad([{ x: '0', y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }])).toBe(false);
  });

  it('isConvexClockwise sees a straight angle as not convex', () => {
    expect(isConvexClockwise(quad(0, 0, 1, 0, 2, 0, 0, 1))).toBe(false);
  });

  it('every accepted quad has a well-defined mapping that stays inside it', () => {
    // One corner in each quarter of the image (mostly convex), in any of the four turns;
    // the edges of the range include near-degenerate shapes.
    const coordinate = (from: number) => fc.oneof(fc.double({ min: from, max: from + 0.5, noNaN: true }), fc.constantFrom(from, from + 0.5, 0.5 - 1e-9));
    const point = (x: number, y: number) => fc.record({ x: coordinate(x), y: coordinate(y) });
    fc.assert(
      fc.property(fc.tuple(point(0, 0), point(0.5, 0), point(0.5, 0.5), point(0, 0.5)), fc.integer({ min: 0, max: 3 }), (corners, turn) => {
        const q = [...corners.slice(turn), ...corners.slice(0, turn)] as unknown as Quad;
        fc.pre(isValidCropQuad(q));
        const m = squareToQuad(q);
        const p = mapPoint(m, 0.5, 0.5);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(1);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(1);
      }),
      { seed: 20261223, numRuns: 2000 },
    );
  });
});

describe('correctedSize', () => {
  it('takes the longer of the opposite edges', () => {
    expect(correctedSize(quad(0, 0, 100, 0, 120, 300, -10, 300))).toEqual({ width: 130, height: 301 });
  });
});

describe('warpPerspective', () => {
  it('reproduces the image pixel for pixel when the quad is the whole image', () => {
    const img = numbered(7, 5);
    const out = warpPerspective(img, quad(0, 0, 7, 0, 7, 5, 0, 5), 7, 5);
    expect(Array.from(out.data)).toEqual(Array.from(img.data));
  });

  it('turns the image 90° clockwise by the corner order (same as EXIF orientation 6)', () => {
    const img = numbered(7, 5);
    const out = warpPerspective(img, quad(0, 5, 0, 0, 7, 0, 7, 5), 5, 7);
    expect(Array.from(out.data)).toEqual(Array.from(applyOrientation(img, 6).data));
  });

  it('turns 180° and 270° too', () => {
    const img = numbered(7, 5);
    expect(Array.from(warpPerspective(img, quad(7, 5, 0, 5, 0, 0, 7, 0), 7, 5).data)).toEqual(Array.from(applyOrientation(img, 3).data));
    expect(Array.from(warpPerspective(img, quad(7, 0, 7, 5, 0, 5, 0, 0), 5, 7).data)).toEqual(Array.from(applyOrientation(img, 8).data));
  });

  it('straightens a receipt photographed at an angle', () => {
    // A 400 × 600 "photo" in which the receipt is the quadrilateral below; inside it the
    // green channel grows left to right and blue top to bottom of the receipt itself.
    const q = quad(60, 40, 330, 80, 370, 560, 20, 500);
    const toReceipt = invert(squareToQuad(q));
    const photo = createRaster(400, 600);
    for (let y = 0; y < 600; y++) {
      for (let x = 0; x < 400; x++) {
        const { u, v } = toReceipt({ x: x + 0.5, y: y + 0.5 });
        const t = (y * 400 + x) * 4;
        photo.data[t + 1] = Math.round(Math.min(1, Math.max(0, u)) * 255);
        photo.data[t + 2] = Math.round(Math.min(1, Math.max(0, v)) * 255);
        photo.data[t + 3] = 255;
      }
    }
    const out = warpPerspective(photo, q, 100, 150);
    let worst = 0;
    for (let y = 0; y < 150; y++) {
      for (let x = 0; x < 100; x++) {
        const t = (y * 100 + x) * 4;
        worst = Math.max(worst, Math.abs(out.data[t + 1]! - ((x + 0.5) / 100) * 255), Math.abs(out.data[t + 2]! - ((y + 0.5) / 150) * 255));
      }
    }
    expect(worst).toBeLessThan(3);
  });

  it('averages fine detail when shrinking instead of skipping it (like resizeArea)', () => {
    // 1-pixel black and white columns shrunk to a third: point sampling would hit single
    // columns and give pure black and white; averaging gives what resizeArea gives.
    const img = createRaster(48, 6);
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 48; x++) {
        const t = (y * 48 + x) * 4;
        img.data[t] = img.data[t + 1] = img.data[t + 2] = x % 2 === 0 ? 0 : 255;
        img.data[t + 3] = 255;
      }
    }
    const out = warpPerspective(img, quad(0, 0, 48, 0, 48, 6, 0, 6), 16, 2);
    const area = resizeArea(img, 16, 2);
    for (let i = 0; i < out.data.length; i += 4) expect(Math.abs(out.data[i]! - area.data[i]!)).toBeLessThanOrEqual(1);
  });

  it('repeats the border outside the source', () => {
    const img = numbered(4, 4);
    const out = warpPerspective(img, quad(-4, -4, 8, -4, 8, 8, -4, 8), 3, 3);
    // Top-left output pixel lies outside, above-left: the corner pixel repeats.
    expect(out.data[0]).toBe(img.data[0]);
  });
});

describe('cropToQuad', () => {
  const limits = { maxSide: 200, minShortSide: 0, maxPixels: 0 };

  it('returns the image itself for the whole image unturned', () => {
    const img = numbered(10, 10);
    expect(cropToQuad(img, FULL_IMAGE_QUAD, limits)).toBe(img);
  });

  it('refuses invalid corners', () => {
    expect(() => cropToQuad(numbered(10, 10), quad(0, 0, 1, 1, 1, 0, 0, 1) as CropQuad, limits)).toThrow(RangeError);
  });

  it('produces the recognition size directly, turned when asked', () => {
    const img = createRaster(800, 600);
    // Turned 90°: the corrected image is 600 wide and 800 high, then fitted to 200.
    const out = cropToQuad(img, quad(0, 1, 0, 0, 1, 0, 1, 1), limits);
    expect([out.width, out.height]).toEqual([150, 200]);
    const half = cropToQuad(img, quad(0.25, 0, 0.75, 0, 0.75, 1, 0.25, 1), { maxSide: 2400, minShortSide: 0, maxPixels: 0 });
    expect([half.width, half.height]).toEqual([400, 600]);
  });

  it('never copies a 12 Mpx photo at full size', () => {
    const photo = createRaster(4032, 3024);
    const out = cropToQuad(photo, quad(0.1, 0.05, 0.9, 0.1, 0.95, 0.95, 0.05, 0.9), { maxSide: 2400, minShortSide: 1080, maxPixels: 10_000_000 });
    expect(Math.max(out.width, out.height)).toBeLessThanOrEqual(2400);
  });
});
