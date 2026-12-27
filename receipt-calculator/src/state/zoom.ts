/**
 * Zooming and panning the image in the crop view (user's request 27.12.2026: the corners of
 * a long receipt are hard to place without it). Pure: the view passes on the fingers and
 * draws the result. Coordinates are CSS pixels from the middle of the image area.
 *
 * The crop itself is not touched: its corners are fractions of the image (crop.ts), so they
 * stay on the same spots of the receipt at every zoom.
 */
import type { Point } from '../../../shared/receipt-core/types.ts';

export interface Zoom {
  /** 1 = the whole image fits in the area. */
  scale: number;
  /** The middle of the image. */
  x: number;
  y: number;
}

/** The image as it fits in the area without zoom, and the area. */
export interface ZoomArea {
  width: number;
  height: number;
  areaWidth: number;
  areaHeight: number;
}

/**
 * The closest zoom. A technical limit: the preview (crop-view.ts) then has about one pixel
 * for each CSS pixel, so going closer would only show a blur.
 */
export const MAX_ZOOM = 6;

export const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/** Keeps the image over the area: its edge comes at most to the area's edge, and what fits is centred. */
export function clampZoom({ scale, x, y }: Zoom, area: ZoomArea): Zoom {
  const s = clamp(scale, 1, MAX_ZOOM);
  const roomX = Math.max(0, (area.width * s - area.areaWidth) / 2);
  const roomY = Math.max(0, (area.height * s - area.areaHeight) / 2);
  return { scale: s, x: clamp(x, -roomX, roomX), y: clamp(y, -roomY, roomY) };
}

export const pan = (zoom: Zoom, dx: number, dy: number, area: ZoomArea): Zoom => clampZoom({ scale: zoom.scale, x: zoom.x + dx, y: zoom.y + dy }, area);

/** Two fingers moved: the spot of the image between them stays between them. */
export function pinch(zoom: Zoom, from: readonly [Point, Point], to: readonly [Point, Point], area: ZoomArea): Zoom {
  const distance = ([a, b]: readonly [Point, Point]): number => Math.hypot(b.x - a.x, b.y - a.y);
  const middle = ([a, b]: readonly [Point, Point]): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const before = distance(from);
  const scale = clamp(before > 0 ? (zoom.scale * distance(to)) / before : zoom.scale, 1, MAX_ZOOM);
  const factor = scale / zoom.scale;
  const a = middle(from);
  const b = middle(to);
  return clampZoom({ scale, x: b.x - (a.x - zoom.x) * factor, y: b.y - (a.y - zoom.y) * factor }, area);
}

/** Fractions of the image → pixels in the area. */
export const imageToArea = (p: Point, zoom: Zoom, area: ZoomArea): Point => ({
  x: zoom.x + (p.x - 0.5) * area.width * zoom.scale,
  y: zoom.y + (p.y - 0.5) * area.height * zoom.scale,
});

/** Pixels in the area → fractions of the image (outside 0–1 when outside the image). */
export const areaToImage = (p: Point, zoom: Zoom, area: ZoomArea): Point => ({
  x: (p.x - zoom.x) / (area.width * zoom.scale) + 0.5,
  y: (p.y - zoom.y) / (area.height * zoom.scale) + 0.5,
});
