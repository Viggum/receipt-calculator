/**
 * The crop view before recognition (C4 "Rajaus", VR-02, VR-03): the image, always on a
 * dark background, with four corners to drag onto the receipt's corners, a 90° turn and
 * two-finger zoom. The state lives in state/crop.ts and state/zoom.ts; this view only draws
 * it and passes on the fingers.
 *
 * Memory (U4: a 12 Mpx photo must not crash the app): the image is decoded once, drawn
 * into a preview of at most PREVIEW_MAX_PIXELS and the full-size bitmap is closed at
 * once. The canvases are emptied when the view closes, before recognition starts. The
 * image is never stored (TS-03).
 */
import type { Point } from '../../../shared/receipt-core/types.ts';
import { cornerAt, moveCorner, turnClockwise, turnedAspect, viewCorners, type CropState } from '../state/crop.ts';
import { areaToImage, clampZoom, imageToArea, NO_ZOOM, pan, pinch, type Zoom, type ZoomArea } from '../state/zoom.ts';
import { byId } from './dom.ts';

/**
 * Size of the preview, by area and not by the longer side: a long receipt's screenshot would
 * otherwise be too narrow to zoom into. 6 Mpx (24 MB) gives about one pixel for each CSS
 * pixel of a photo at the closest zoom (MAX_ZOOM); the full image is only in memory while it
 * is drawn here.
 */
const PREVIEW_MAX_PIXELS = 6_000_000;
/** Distance in CSS pixels within which a touch takes a corner (A3: 44 pt touch targets). */
const CORNER_REACH = 44;
/** Radius of a drawn corner, as in the U0 mockup. */
const HANDLE_RADIUS = 9;
/** A corner moved less than this (CSS pixels) before a second finger lands was not meant to move. */
const PINCH_SLOP = 12;

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface CropViewOptions {
  /** Tunnista with the corners and turn chosen. */
  onRecognize: (state: CropState) => void;
  /** Peruuta. */
  onCancel: () => void;
  /** The image could not be opened (e.g. a format the browser cannot decode). */
  onError: (error: unknown) => void;
}

export interface CropView {
  /** Opens the view on an image with the given corners. */
  open(file: File, state: CropState): void;
  /** Frees the preview; call when leaving the view. */
  close(): void;
}

export function createCropView({ onRecognize, onCancel, onError }: CropViewOptions): CropView {
  const ui = {
    stage: byId('crop-stage'),
    frame: byId('crop-frame'),
    canvas: byId<HTMLCanvasElement>('crop-canvas'),
    overlay: byId('crop-overlay') as unknown as SVGSVGElement,
    shade: byId('crop-shade') as unknown as SVGPathElement,
    outline: byId('crop-outline') as unknown as SVGPolygonElement,
    handles: byId('crop-handles') as unknown as SVGGElement,
    loading: byId('crop-loading'),
    rotate: byId<HTMLButtonElement>('crop-rotate'),
    go: byId<HTMLButtonElement>('crop-go'),
    cancel: byId<HTMLButtonElement>('crop-cancel'),
  };

  let state: CropState | null = null;
  /** The upright image, downscaled; null while loading or closed. */
  let preview: HTMLCanvasElement | null = null;
  let sourceSize = { width: 1, height: 1 };
  /** The turned image in the stage without zoom; null until it is laid out. */
  let area: ZoomArea | null = null;
  let zoom: Zoom = NO_ZOOM;
  /** Each open gets a new number, so a preview that finishes late for an earlier image is dropped. */
  let generation = 0;
  /** The fingers on the stage (at most two) and where they were last, from the middle of the stage. */
  const fingers = new Map<number, Point>();
  /** The corner being dragged with one finger, and the state it can go back to. */
  let drag: { corner: number; offset: Point; start: Point; before: CropState } | null = null;
  /** The image was last drawn fast, for a moving finger. */
  let rough = false;
  let frame = 0;

  const handleCircles = Array.from({ length: 4 }, () => {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('r', String(HANDLE_RADIUS));
    circle.setAttribute('class', 'crop-handle');
    ui.handles.append(circle);
    return circle;
  });

  function setReady(ready: boolean): void {
    ui.go.disabled = !ready;
    ui.rotate.disabled = !ready;
    ui.loading.hidden = ready;
    ui.frame.hidden = !ready;
  }

  async function loadPreview(file: File, token: number): Promise<void> {
    // createImageBitmap applies the EXIF orientation, as the recognition worker's decode does,
    // so the corners refer to the same upright image there.
    const bitmap = await createImageBitmap(file);
    try {
      if (token !== generation) return;
      const scale = Math.min(1, Math.sqrt(PREVIEW_MAX_PIXELS / (bitmap.width * bitmap.height)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (context === null) throw new Error('Canvas 2D context is not available.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      sourceSize = { width: bitmap.width, height: bitmap.height };
      preview = canvas;
    } finally {
      bitmap.close(); // the full-size pixels go now, not at collection
    }
  }

  /** The image in the stage without zoom; null while the stage has no size. The middle of the stage is the origin. */
  function measure(): ZoomArea | null {
    if (state === null || preview === null) return null;
    const style = getComputedStyle(ui.stage); // the padding is the same on every side
    const areaWidth = ui.stage.clientWidth - 2 * parseFloat(style.paddingLeft);
    const areaHeight = ui.stage.clientHeight - 2 * parseFloat(style.paddingTop);
    if (areaWidth <= 0 || areaHeight <= 0) return null;
    const aspect = turnedAspect(state, sourceSize.width, sourceSize.height);
    const width = Math.min(areaWidth, areaHeight * aspect);
    return { width, height: width / aspect, areaWidth, areaHeight };
  }

  /** Fits the turned image into the stage, keeping the zoom, and draws it. */
  function layout(): void {
    area = measure();
    if (area === null) return;
    zoom = clampZoom(zoom, area);
    const { clientWidth, clientHeight } = ui.stage;
    // As large as the stage, not the zoomed image: the memory does not grow with the zoom.
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    ui.canvas.width = Math.round(clientWidth * ratio);
    ui.canvas.height = Math.round(clientHeight * ratio);
    ui.overlay.setAttribute('viewBox', `${-clientWidth / 2} ${-clientHeight / 2} ${clientWidth} ${clientHeight}`);
    drawImage();
    drawCorners();
  }

  function drawImage(): void {
    const context = ui.canvas.getContext('2d');
    if (state === null || preview === null || area === null || context === null) return;
    const { width, height } = ui.canvas;
    const ratio = width / ui.stage.clientWidth;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    context.setTransform(ratio * zoom.scale, 0, 0, ratio * zoom.scale, width / 2 + zoom.x * ratio, height / 2 + zoom.y * ratio);
    // Drawn turned: before a quarter turn the image's sides are the shown sides swapped.
    const odd = state.turns % 2 === 1;
    const w = odd ? area.height : area.width;
    const h = odd ? area.width : area.height;
    context.rotate((state.turns * Math.PI) / 2);
    rough = fingers.size > 0;
    context.imageSmoothingQuality = rough ? 'low' : 'high';
    context.drawImage(preview, -w / 2, -h / 2, w, h);
  }

  function drawCorners(): void {
    if (state === null || area === null) return;
    const shown = area;
    const points = viewCorners(state).map((p) => imageToArea(p, zoom, shown));
    const list = points.map((p) => `${p.x},${p.y}`).join(' ');
    ui.outline.setAttribute('points', list);
    // Darkens the image outside the crop (even-odd: the crop is a hole in the image).
    const start = imageToArea({ x: 0, y: 0 }, zoom, shown);
    const end = imageToArea({ x: 1, y: 1 }, zoom, shown);
    ui.shade.setAttribute('d', `M${start.x} ${start.y}H${end.x}V${end.y}H${start.x}Z M${points.map((p) => `${p.x} ${p.y}`).join(' L')}Z`);
    points.forEach((p, i) => {
      const circle = handleCircles[i]!;
      circle.setAttribute('cx', String(p.x));
      circle.setAttribute('cy', String(p.y));
      circle.classList.toggle('active', drag?.corner === i);
    });
  }

  /** Draws the zoomed image once per frame, however many fingers moved. */
  function redraw(): void {
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      drawImage();
      drawCorners();
    });
  }

  /** A pointer position in CSS pixels from the middle of the stage. */
  function stagePoint(event: PointerEvent): Point {
    const rect = ui.stage.getBoundingClientRect();
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
  }

  /** The corner under the finger, in screen pixels, so the reach is the same at every zoom. */
  function cornerUnder(point: Point): number | null {
    if (state === null || area === null) return null;
    const width = area.width * zoom.scale;
    const height = area.height * zoom.scale;
    const p = areaToImage(point, zoom, area);
    return cornerAt(state, { x: p.x * width, y: p.y * height }, width, height, CORNER_REACH);
  }

  // One finger drags the corner under it, elsewhere the zoomed image; two fingers zoom.

  function forgetFingers(): void {
    fingers.clear();
    drag = null;
  }

  ui.stage.addEventListener('pointerdown', (event) => {
    // The first finger of a new touch: one whose lifting was never reported is not there any more.
    if (event.isPrimary) forgetFingers();
    if (state === null || area === null || fingers.size >= 2) return;
    event.preventDefault();
    const [first] = fingers.values();
    const point = stagePoint(event);
    fingers.set(event.pointerId, point);
    ui.stage.setPointerCapture(event.pointerId);
    if (first !== undefined) {
      // The first finger of a pinch may have landed on a corner: a corner barely moved goes back.
      if (drag !== null && Math.hypot(first.x - drag.start.x, first.y - drag.start.y) < PINCH_SLOP) state = drag.before;
      drag = null;
    } else {
      const corner = cornerUnder(point);
      if (corner === null) return;
      const c = imageToArea(viewCorners(state)[corner]!, zoom, area);
      // The corner keeps its distance from the finger, so it does not jump under it and stays visible.
      drag = { corner, offset: { x: c.x - point.x, y: c.y - point.y }, start: point, before: state };
    }
    drawCorners();
  });
  ui.stage.addEventListener('pointermove', (event) => {
    const last = fingers.get(event.pointerId);
    if (last === undefined || state === null || area === null) return;
    const point = stagePoint(event);
    const before = [...fingers.values()];
    fingers.set(event.pointerId, point);
    if (drag !== null) {
      state = moveCorner(state, drag.corner, areaToImage({ x: point.x + drag.offset.x, y: point.y + drag.offset.y }, zoom, area));
      drawCorners();
      return;
    }
    const after = [...fingers.values()];
    zoom = before.length === 2 ? pinch(zoom, [before[0]!, before[1]!], [after[0]!, after[1]!], area) : pan(zoom, point.x - last.x, point.y - last.y, area);
    redraw();
  });
  const liftFinger = (event: PointerEvent): void => {
    if (!fingers.delete(event.pointerId)) return;
    drag = null;
    if (rough) redraw(); // sharp again
    else drawCorners();
  };
  ui.stage.addEventListener('pointerup', liftFinger);
  ui.stage.addEventListener('pointercancel', liftFinger);
  new ResizeObserver(() => layout()).observe(ui.stage);

  ui.rotate.addEventListener('click', () => {
    if (state === null || preview === null) return;
    forgetFingers(); // a corner held during the turn is another corner after it
    state = turnClockwise(state);
    zoom = NO_ZOOM;
    layout();
  });
  ui.go.addEventListener('click', () => {
    if (state !== null && preview !== null) onRecognize(state);
  });
  ui.cancel.addEventListener('click', () => onCancel());

  function release(): void {
    generation++;
    cancelAnimationFrame(frame);
    frame = 0;
    forgetFingers();
    area = null;
    zoom = NO_ZOOM;
    if (preview !== null) {
      preview.width = 0; // frees the backing store now (iOS limits the total canvas memory)
      preview.height = 0;
      preview = null;
    }
    ui.canvas.width = 0;
    ui.canvas.height = 0;
  }

  return {
    open(file, initial) {
      release();
      state = initial;
      setReady(false);
      const token = generation;
      loadPreview(file, token).then(
        () => {
          if (token !== generation) return;
          setReady(true);
          layout();
        },
        (error: unknown) => {
          if (token === generation) onError(error);
        },
      );
    },
    close() {
      release();
      state = null;
    },
  };
}
