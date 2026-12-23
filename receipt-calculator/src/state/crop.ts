/**
 * The crop view's state (VR-02, VR-03): the four corners and the quarter turns. Pure; the
 * view only draws it and passes on the user's drags.
 *
 * The corners are kept as the recognition worker takes them (CropQuad): fractions 0–1 of
 * the upright source image, in the order of the corrected image (top-left, top-right,
 * bottom-right, bottom-left). That order is also their order on screen, since the screen
 * shows the image turned as it will be read. They start on the image's edges, so a plain
 * Tunnista reads the whole image as before (user's decision 23.12.2026).
 */
import { FULL_IMAGE_QUAD, isValidCropQuad, type CropQuad } from '../../../shared/receipt-core/preprocess/perspective.ts';
import type { Point } from '../../../shared/receipt-core/types.ts';

/** Quarter turns clockwise: 0–3. */
export type Turns = 0 | 1 | 2 | 3;

export interface CropState {
  turns: Turns;
  /** Source fractions, in screen order. */
  quad: CropQuad;
}

export const initialCrop = (): CropState => ({ turns: 0, quad: FULL_IMAGE_QUAD });

/** Source fractions of a point given as fractions of the turned image on screen. */
export function viewToSource({ x, y }: Point, turns: Turns): Point {
  switch (turns) {
    case 0:
      return { x, y };
    case 1:
      return { x: y, y: 1 - x };
    case 2:
      return { x: 1 - x, y: 1 - y };
    default:
      return { x: 1 - y, y: x };
  }
}

/** Fractions of the turned image on screen of a source point (inverse of viewToSource). */
export function sourceToView({ x, y }: Point, turns: Turns): Point {
  switch (turns) {
    case 0:
      return { x, y };
    case 1:
      return { x: 1 - y, y: x };
    case 2:
      return { x: 1 - x, y: 1 - y };
    default:
      return { x: y, y: 1 - x };
  }
}

/** The corners in fractions of the turned image on screen, in screen order. */
export const viewCorners = (state: CropState): Point[] => state.quad.map((p) => sourceToView(p, state.turns));

/** Width / height of the image as turned on screen. */
export const turnedAspect = (state: CropState, sourceWidth: number, sourceHeight: number): number =>
  state.turns % 2 === 0 ? sourceWidth / sourceHeight : sourceHeight / sourceWidth;

/**
 * Turns the image and the corners 90° clockwise: the corners stay on the same spots of the
 * receipt, and the one now at the top left comes first.
 */
export function turnClockwise(state: CropState): CropState {
  const [a, b, c, d] = state.quad;
  return { turns: ((state.turns + 1) % 4) as Turns, quad: [d, a, b, c] };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/**
 * Moves one corner to a point on screen (fractions of the turned image; outside is held
 * at the edge). A move that would cross the corners or fold the crop is refused, and the
 * state is returned unchanged.
 */
export function moveCorner(state: CropState, index: number, viewPoint: Point): CropState {
  if (!Number.isInteger(index) || index < 0 || index > 3 || !Number.isFinite(viewPoint.x) || !Number.isFinite(viewPoint.y)) return state;
  const moved = viewToSource({ x: clamp01(viewPoint.x), y: clamp01(viewPoint.y) }, state.turns);
  const quad = state.quad.map((p, i) => (i === index ? moved : p)) as unknown as CropQuad;
  return isValidCropQuad(quad) ? { turns: state.turns, quad } : state;
}

/**
 * The corner within `reach` of a point on screen, nearest first; null if none. Coordinates
 * in screen pixels of the shown image (`width` × `height`), so the reach is the same on
 * every image.
 */
export function cornerAt(state: CropState, point: Point, width: number, height: number, reach: number): number | null {
  let best: number | null = null;
  let bestDistance = reach;
  viewCorners(state).forEach((c, i) => {
    const distance = Math.hypot(c.x * width - point.x, c.y * height - point.y);
    if (distance <= bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

/** The corners were moved or the image turned (for the log; no image content). */
export const isAdjusted = (state: CropState): boolean => state.turns !== 0 || state.quad.some((p, i) => p.x !== FULL_IMAGE_QUAD[i]!.x || p.y !== FULL_IMAGE_QUAD[i]!.y);
