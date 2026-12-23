import { describe, expect, it } from 'vitest';
import type { EngineCallOptions, OcrEngine } from '../../receipt-core/engines/engine.ts';
import { DEFAULT_PADDLE_OPTIONS } from '../../receipt-core/engines/paddle-ocr.ts';
import { createRaster, type RasterImage } from '../../receipt-core/preprocess/image.ts';
import type { CropQuad } from '../../receipt-core/preprocess/perspective.ts';
import { DEFAULT_PREPARE_OPTIONS } from '../../receipt-core/preprocess/prepare.ts';
import type { Quad, TextBox } from '../../receipt-core/types.ts';
import { prepareInput, recognizePrepared, resolveSettings, StageClock } from './pipeline.ts';
import type { Stage } from './protocol.ts';

/** Clock that advances by the given steps (ms) on each reading. */
function steppingClock(steps: number[]): () => number {
  let t = 0;
  let i = 0;
  return () => {
    const now = t;
    t += steps[i++] ?? 0;
    return now;
  };
}

const quad = (x: number, y: number, w: number): Quad => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + 20 },
  { x, y: y + 20 },
];
const box = (text: string, x: number, y: number, w: number): TextBox => ({ text, quad: quad(x, y, w), confidence: 0.99, source: 'M1' });

/** Invented receipt: one item and its total. */
const BOXES: TextBox[] = [
  box('KUVITELTU TUOTE', 10, 10, 200),
  box('7,13', 400, 10, 60),
  box('YHTEENSÄ', 10, 60, 120),
  box('7,13', 400, 60, 60),
];

function fakeEngine(options: { fail?: boolean; seen?: RasterImage[] } = {}): OcrEngine & { released: number } {
  const engine = {
    method: 'M1' as const,
    released: 0,
    async load(call?: EngineCallOptions) {
      call?.onProgress?.({ stage: 'load', fraction: 1 });
    },
    async recognize(image: RasterImage, call?: EngineCallOptions) {
      options.seen?.push(image);
      if (options.fail) throw new Error('engine failed');
      call?.onProgress?.({ stage: 'detect', fraction: 0.5 });
      call?.onProgress?.({ stage: 'detect', fraction: 1 });
      call?.onProgress?.({ stage: 'recognize', fraction: 1 });
      return { boxes: BOXES, warnings: ['too-many-text-regions'] };
    },
    async release() {
      engine.released++;
    },
  };
  return engine;
}

const noHooks = { onProgress: () => {}, wasmMemoryBytes: () => null };

describe('resolveSettings', () => {
  it('returns the decision 0007 defaults without overrides', () => {
    const s = resolveSettings();
    expect(s.prepare).toEqual(DEFAULT_PREPARE_OPTIONS);
    expect(s.paddle).toEqual(DEFAULT_PADDLE_OPTIONS);
    expect(s.prepare.maxSide).toBe(2400);
    expect(s.paddle.detMaxWidth).toBe(768);
    expect(s.paddle.boxConfidence).toBe('min');
    expect(s.paddle.numThreads).toBe(1);
  });

  it('merges overrides, including the nested DB options, without changing the defaults', () => {
    const s = resolveSettings({ prepare: { maxSide: 1800 }, paddle: { detStripHeight: 512, db: { thresh: 0.25 } } });
    expect(s.prepare.maxSide).toBe(1800);
    expect(s.prepare.stretchContrast).toBe(DEFAULT_PREPARE_OPTIONS.stretchContrast);
    expect(s.paddle.detStripHeight).toBe(512);
    expect(s.paddle.db).toEqual({ ...DEFAULT_PADDLE_OPTIONS.db, thresh: 0.25 });
    expect(DEFAULT_PADDLE_OPTIONS.db.thresh).toBe(0.3);
    expect(DEFAULT_PREPARE_OPTIONS.maxSide).toBe(2400);
  });
});

describe('StageClock', () => {
  it('times each stage from the previous end and sums repeated stages', () => {
    const clock = new StageClock(steppingClock([5, 7, 11, 13]));
    clock.end('decode'); // 5
    clock.end('prepare'); // 7
    clock.end('prepare'); // 11
    clock.end('parse'); // 13
    expect(clock.timings()).toEqual({ decodeMs: 5, prepareMs: 18, loadMs: 0, detectMs: 0, recognizeMs: 0, parseMs: 13, totalMs: 36 });
  });
});

describe('prepareInput', () => {
  const prepare = { ...DEFAULT_PREPARE_OPTIONS, minShortSide: 0 };
  const quad = (...xy: number[]): CropQuad => [0, 2, 4, 6].map((i) => ({ x: xy[i]!, y: xy[i + 1]! })) as unknown as CropQuad;

  it('without a crop is the plain preparation', () => {
    const out = prepareInput(createRaster(40, 30), 6, prepare, null);
    expect(out).toMatchObject({ width: 30, height: 40 });
  });

  it('applies the orientation before the crop, so the corners refer to the upright image', () => {
    // Upright the image is 30 × 40; the left half of it is 15 × 40.
    const out = prepareInput(createRaster(40, 30), 6, prepare, quad(0, 0, 0.5, 0, 0.5, 1, 0, 1));
    expect(out).toMatchObject({ width: 15, height: 40 });
  });

  it('turns by the crop corners', () => {
    const out = prepareInput(createRaster(40, 30), 1, prepare, quad(0, 1, 0, 0, 1, 0, 1, 1));
    expect(out).toMatchObject({ width: 30, height: 40 });
  });

  it('downscales a cropped photo to the recognition size', () => {
    const out = prepareInput(createRaster(4000, 3000), 1, DEFAULT_PREPARE_OPTIONS, quad(0.1, 0.1, 0.9, 0.1, 0.9, 0.9, 0.1, 0.9));
    expect(Math.max(out.width, out.height)).toBe(DEFAULT_PREPARE_OPTIONS.maxSide);
  });
});

describe('recognizePrepared', () => {
  it('recognises and parses, reporting stages and timings', async () => {
    const seen: RasterImage[] = [];
    const engine = fakeEngine({ seen });
    const progress: Stage[] = [];
    const clock = new StageClock(steppingClock([1, 2, 3, 4, 5, 6, 7, 8]));
    clock.end('decode');
    clock.end('prepare');
    const result = await recognizePrepared(createRaster(40, 30), engine, resolveSettings(), clock, {
      onProgress: (stage) => progress.push(stage),
      wasmMemoryBytes: () => 2048,
    });

    expect(result.draft.rows.map((r) => r.totalCents)).toEqual([713]);
    expect(result.draft.printedTotalCents).toBe(713);
    expect(result.draft.warnings).toContain('too-many-text-regions');
    expect(result.warnings).toEqual(['too-many-text-regions']);
    expect(result.boxes).toEqual(BOXES);
    expect(result.imageSize).toEqual({ width: 40, height: 30 });
    expect(seen[0]?.width).toBe(40);
    expect(result.wasmMemoryBytes).toBe(2048);
    expect(new Set(progress)).toEqual(new Set(['load', 'detect', 'recognize', 'parse']));
    const t = result.timings;
    expect(t.decodeMs + t.prepareMs + t.loadMs + t.detectMs + t.recognizeMs + t.parseMs).toBe(t.totalMs);
    expect(t.prepareMs).toBeGreaterThan(0);
    expect(t.detectMs).toBeGreaterThan(0);
    expect(t.recognizeMs).toBeGreaterThan(0);
    expect(engine.released).toBe(1);
  });

  it('releases the engine when recognition fails', async () => {
    const engine = fakeEngine({ fail: true });
    await expect(recognizePrepared(createRaster(8, 8), engine, resolveSettings(), new StageClock(() => 0), noHooks)).rejects.toThrow('engine failed');
    expect(engine.released).toBe(1);
  });
});
