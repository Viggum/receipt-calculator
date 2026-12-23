/**
 * The crop view before recognition (C4 "Rajaus", VR-02, VR-03): the image, always on a
 * dark background, with four corners to drag onto the receipt's corners and a 90° turn.
 * The state lives in state/crop.ts; this view only draws it and passes on the drags.
 *
 * Memory (U4: a 12 Mpx photo must not crash the app): the image is decoded once, drawn
 * into a preview of at most PREVIEW_MAX_SIDE pixels and the full-size bitmap is closed at
 * once. The canvases are emptied when the view closes, before recognition starts. The
 * image is never stored (TS-03).
 */
import type { Point } from '../../../shared/receipt-core/types.ts';
import { cornerAt, moveCorner, turnClockwise, turnedAspect, viewCorners, type CropState } from '../state/crop.ts';
import { byId } from './dom.ts';

/** Longer side of the preview in pixels: the full width of a phone screen at 3× (1242 px) and some to spare. */
const PREVIEW_MAX_SIDE = 2048;
/** Distance in CSS pixels within which a touch takes a corner (A3: 44 pt touch targets). */
const CORNER_REACH = 44;
/** Radius of a drawn corner, as in the U0 mockup. */
const HANDLE_RADIUS = 9;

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
  /** Shown size of the turned image in CSS pixels. */
  let shown = { width: 0, height: 0 };
  /** Each open gets a new number, so a preview that finishes late for an earlier image is dropped. */
  let generation = 0;
  let drag: { pointerId: number; corner: number; offset: Point } | null = null;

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
      const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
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

  /** Fits the turned image into the stage and draws it. */
  function layout(): void {
    if (state === null || preview === null) return;
    const style = getComputedStyle(ui.stage);
    const availableWidth = ui.stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const availableHeight = ui.stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    if (availableWidth <= 0 || availableHeight <= 0) return;
    const aspect = turnedAspect(state, sourceSize.width, sourceSize.height);
    const width = Math.min(availableWidth, availableHeight * aspect);
    shown = { width, height: width / aspect };
    ui.frame.style.width = `${shown.width}px`;
    ui.frame.style.height = `${shown.height}px`;

    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const canvasWidth = Math.max(1, Math.round(shown.width * ratio));
    const canvasHeight = Math.max(1, Math.round(shown.height * ratio));
    ui.canvas.width = canvasWidth;
    ui.canvas.height = canvasHeight;
    const context = ui.canvas.getContext('2d');
    if (context !== null) {
      // Drawn turned: before a quarter turn the image's sides are the canvas's sides swapped.
      const odd = state.turns % 2 === 1;
      context.setTransform(1, 0, 0, 1, canvasWidth / 2, canvasHeight / 2);
      context.rotate((state.turns * Math.PI) / 2);
      const w = odd ? canvasHeight : canvasWidth;
      const h = odd ? canvasWidth : canvasHeight;
      context.imageSmoothingQuality = 'high';
      context.drawImage(preview, -w / 2, -h / 2, w, h);
      context.setTransform(1, 0, 0, 1, 0, 0);
    }
    ui.overlay.setAttribute('viewBox', `0 0 ${shown.width} ${shown.height}`);
    drawCorners();
  }

  function drawCorners(): void {
    if (state === null) return;
    const points = viewCorners(state).map((p) => ({ x: p.x * shown.width, y: p.y * shown.height }));
    const list = points.map((p) => `${p.x},${p.y}`).join(' ');
    ui.outline.setAttribute('points', list);
    // Darkens the image outside the crop (even-odd: the crop is a hole in the image).
    ui.shade.setAttribute('d', `M0 0H${shown.width}V${shown.height}H0Z M${points.map((p) => `${p.x} ${p.y}`).join(' L')}Z`);
    points.forEach((p, i) => {
      const circle = handleCircles[i]!;
      circle.setAttribute('cx', String(p.x));
      circle.setAttribute('cy', String(p.y));
      circle.classList.toggle('active', drag?.corner === i);
    });
  }

  /** A pointer position in CSS pixels of the shown image (may lie outside it). */
  function framePoint(event: PointerEvent): Point {
    const rect = ui.frame.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  ui.stage.addEventListener('pointerdown', (event) => {
    if (state === null || preview === null || drag !== null) return;
    const point = framePoint(event);
    const corner = cornerAt(state, point, shown.width, shown.height, CORNER_REACH);
    if (corner === null) return;
    event.preventDefault();
    const c = viewCorners(state)[corner]!;
    // The corner keeps its distance from the finger, so it does not jump under it and stays visible.
    drag = { pointerId: event.pointerId, corner, offset: { x: c.x * shown.width - point.x, y: c.y * shown.height - point.y } };
    ui.stage.setPointerCapture(event.pointerId);
    drawCorners();
  });
  ui.stage.addEventListener('pointermove', (event) => {
    if (state === null || drag === null || event.pointerId !== drag.pointerId) return;
    const point = framePoint(event);
    state = moveCorner(state, drag.corner, { x: (point.x + drag.offset.x) / shown.width, y: (point.y + drag.offset.y) / shown.height });
    drawCorners();
  });
  const endDrag = (event: PointerEvent): void => {
    if (drag === null || event.pointerId !== drag.pointerId) return;
    drag = null;
    drawCorners();
  };
  ui.stage.addEventListener('pointerup', endDrag);
  ui.stage.addEventListener('pointercancel', endDrag);
  new ResizeObserver(() => layout()).observe(ui.stage);

  ui.rotate.addEventListener('click', () => {
    if (state === null || preview === null) return;
    state = turnClockwise(state);
    layout();
  });
  ui.go.addEventListener('click', () => {
    if (state !== null && preview !== null) onRecognize(state);
  });
  ui.cancel.addEventListener('click', () => onCancel());

  function release(): void {
    generation++;
    drag = null;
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
