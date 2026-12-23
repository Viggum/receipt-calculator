/**
 * Perspective correction of a hand-cropped receipt (VR-03, APP_IMPLEMENTATION_PLAN C10 U4).
 * The user places four corners on the receipt; the quadrilateral is mapped onto an upright
 * rectangle. The 90° turn is part of the same mapping: the corners are given in the order
 * of the corrected image (its top-left, top-right, bottom-right, bottom-left), wherever
 * they lie in the source.
 *
 * Geometry is floating point: these are pixel positions, not money. Pure functions; the
 * input image is never modified and nothing is stored (TS-03).
 */
import type { Point, Quad } from '../types.ts';
import { createRaster, type RasterImage } from './image.ts';
import { fitSize, type PrepareOptions } from './prepare.ts';

/**
 * Crop corners as fractions 0–1 of the upright source image's width and height, in the
 * order of the corrected image: top-left, top-right, bottom-right, bottom-left.
 */
export type CropQuad = Quad;

/** The whole image, unturned: cropping with it changes nothing. */
export const FULL_IMAGE_QUAD: CropQuad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

/**
 * Technical limits that keep the mapping well defined (not a choice of the user), measured
 * in fractions of the image, so on a non-square image the pixel values differ by axis: the
 * crop covers at least 0.05 % of the image, every side is at least 0.02 (about 60–80 px of
 * a 12 Mpx photo) and every corner turns by an angle whose sine is at least 0.05 (about 3°
 * on a square image).
 */
export const MIN_CROP_AREA = 0.0005;
export const MIN_CROP_EDGE = 0.02;
export const MIN_CORNER_SINE = 0.05;

/** Projective map from the unit square (u, v ∈ 0…1) to the source: x = (a u + b v + c) / (g u + h v + 1), y likewise. */
export interface Homography {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  g: number;
  h: number;
}

const distance = (p: Point, q: Point): number => Math.hypot(q.x - p.x, q.y - p.y);
const cross = (o: Point, p: Point, q: Point): number => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);

/** Signed area (positive when the corners run clockwise on screen, y down). */
export function quadArea(quad: Quad): number {
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const p = quad[i]!;
    const q = quad[(i + 1) % 4]!;
    sum += p.x * q.y - q.x * p.y;
  }
  return sum / 2;
}

/**
 * Strictly convex and clockwise on screen (y down): every corner turns the same way, by
 * at least the angle whose sine is `minSine`.
 */
export function isConvexClockwise(quad: Quad, minSine = 0): boolean {
  for (let i = 0; i < 4; i++) {
    const o = quad[i]!;
    const p = quad[(i + 1) % 4]!;
    const q = quad[(i + 2) % 4]!;
    const turn = cross(o, p, q);
    if (!(turn > 0) || !(turn >= minSine * distance(o, p) * distance(p, q))) return false;
  }
  return true;
}

/**
 * A crop the worker accepts: four finite corners within the image (0–1), convex, clockwise
 * in the corrected image's order (a turned crop is still clockwise), within the limits above.
 */
export function isValidCropQuad(quad: unknown): quad is CropQuad {
  if (!Array.isArray(quad) || quad.length !== 4) return false;
  for (const p of quad as unknown[]) {
    if (typeof p !== 'object' || p === null) return false;
    const { x, y } = p as Record<string, unknown>;
    if (typeof x !== 'number' || typeof y !== 'number' || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return false;
  }
  const q = quad as unknown as CropQuad;
  return q.every((p, i) => distance(p, q[(i + 1) % 4]!) >= MIN_CROP_EDGE) && isConvexClockwise(q, MIN_CORNER_SINE) && quadArea(q) >= MIN_CROP_AREA;
}

/** Exactly the whole image, unturned. */
export function isFullImage(quad: CropQuad): boolean {
  return quad.every((p, i) => p.x === FULL_IMAGE_QUAD[i]!.x && p.y === FULL_IMAGE_QUAD[i]!.y);
}

/**
 * The map from the unit square to the quadrilateral: (0,0) → quad[0], (1,0) → quad[1],
 * (1,1) → quad[2], (0,1) → quad[3] (Heckbert's closed form, Fundamentals of Texture
 * Mapping 1989, 2.2.3). Throws RangeError for a degenerate quadrilateral.
 */
export function squareToQuad(quad: Quad): Homography {
  const [p0, p1, p2, p3] = quad;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;
  let g = 0;
  let h = 0;
  if (dx3 !== 0 || dy3 !== 0) {
    const den = dx1 * dy2 - dx2 * dy1;
    if (den === 0 || !Number.isFinite(den)) throw new RangeError('Degenerate quadrilateral.');
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
  }
  const m = {
    a: p1.x - p0.x + g * p1.x,
    b: p3.x - p0.x + h * p3.x,
    c: p0.x,
    d: p1.y - p0.y + g * p1.y,
    e: p3.y - p0.y + h * p3.y,
    f: p0.y,
    g,
    h,
  };
  // Determinant of the 3 × 3 matrix [a b c; d e f; g h 1]: zero folds the square onto a line.
  const det = m.a * (m.e - m.f * m.h) - m.b * (m.d - m.f * m.g) + m.c * (m.d * m.h - m.e * m.g);
  if (det === 0 || !Number.isFinite(det)) throw new RangeError('Degenerate quadrilateral.');
  return m;
}

/** Source position of the unit-square point (u, v). */
export function mapPoint(m: Homography, u: number, v: number): Point {
  const w = m.g * u + m.h * v + 1;
  return { x: (m.a * u + m.b * v + m.c) / w, y: (m.d * u + m.e * v + m.f) / w };
}

/**
 * Size of the corrected image in source pixels: the longer of the two opposite edges in
 * each direction, so no part of the receipt is shrunk.
 */
export function correctedSize(quad: Quad): { width: number; height: number } {
  const [p0, p1, p2, p3] = quad;
  return {
    width: Math.max(1, Math.round(Math.max(distance(p0, p1), distance(p3, p2)))),
    height: Math.max(1, Math.round(Math.max(distance(p0, p3), distance(p1, p2)))),
  };
}

/** Most samples per axis when the corrected image is smaller than its source area. */
const MAX_SUPERSAMPLE = 4;

/**
 * Maps the quadrilateral `quad` (source pixels, corrected image's order) onto a
 * `width` × `height` image. Bilinear sampling, with up to 4 × 4 samples per pixel when the
 * output is smaller than the source area, so thin strokes of small text are averaged
 * rather than skipped (like resizeArea). Outside the source the border pixels repeat.
 */
export function warpPerspective(image: RasterImage, quad: Quad, width: number, height: number): RasterImage {
  const m = squareToQuad(quad);
  const out = createRaster(width, height);
  const natural = correctedSize(quad);
  const stepsX = Math.min(MAX_SUPERSAMPLE, Math.max(1, Math.ceil(natural.width / width - 1e-9)));
  const stepsY = Math.min(MAX_SUPERSAMPLE, Math.max(1, Math.ceil(natural.height / height - 1e-9)));
  const n = stepsX * stepsY;
  const src = image.data;
  const w = image.width;
  const h = image.height;
  const dst = out.data;
  let r = 0;
  let gr = 0;
  let b = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      r = gr = b = 0;
      for (let sy = 0; sy < stepsY; sy++) {
        const v = (y + (sy + 0.5) / stepsY) / height;
        for (let sx = 0; sx < stepsX; sx++) {
          const u = (x + (sx + 0.5) / stepsX) / width;
          const den = m.g * u + m.h * v + 1;
          // Continuous source position → pixel-centre coordinates, clamped to the image.
          const fx = Math.min(Math.max((m.a * u + m.b * v + m.c) / den - 0.5, 0), w - 1);
          const fy = Math.min(Math.max((m.d * u + m.e * v + m.f) / den - 0.5, 0), h - 1);
          const x0 = Math.floor(fx);
          const y0 = Math.floor(fy);
          const x1 = Math.min(x0 + 1, w - 1);
          const y1 = Math.min(y0 + 1, h - 1);
          const wx = fx - x0;
          const wy = fy - y0;
          const w00 = (1 - wx) * (1 - wy);
          const w10 = wx * (1 - wy);
          const w01 = (1 - wx) * wy;
          const w11 = wx * wy;
          const i00 = (y0 * w + x0) * 4;
          const i10 = (y0 * w + x1) * 4;
          const i01 = (y1 * w + x0) * 4;
          const i11 = (y1 * w + x1) * 4;
          r += src[i00]! * w00 + src[i10]! * w10 + src[i01]! * w01 + src[i11]! * w11;
          gr += src[i00 + 1]! * w00 + src[i10 + 1]! * w10 + src[i01 + 1]! * w01 + src[i11 + 1]! * w11;
          b += src[i00 + 2]! * w00 + src[i10 + 2]! * w10 + src[i01 + 2]! * w01 + src[i11 + 2]! * w11;
        }
      }
      const t = (y * width + x) * 4;
      dst[t] = r / n;
      dst[t + 1] = gr / n;
      dst[t + 2] = b / n;
      dst[t + 3] = 255;
    }
  }
  return out;
}

/**
 * Crops an upright image to the user's corners and corrects the perspective, straight to
 * the size recognition uses (fitSize with the preparation limits), so a 12 Mpx photo is
 * never copied at full size. The whole image unturned is returned as it is.
 */
export function cropToQuad(
  image: RasterImage,
  crop: CropQuad,
  limits: Pick<PrepareOptions, 'maxSide' | 'minShortSide' | 'maxPixels'>,
): RasterImage {
  if (!isValidCropQuad(crop)) throw new RangeError('Invalid crop corners.');
  if (isFullImage(crop)) return image;
  const quad = crop.map((p) => ({ x: p.x * image.width, y: p.y * image.height })) as unknown as Quad;
  const natural = correctedSize(quad);
  const size = fitSize(natural.width, natural.height, limits);
  return warpPerspective(image, quad, size.width, size.height);
}
