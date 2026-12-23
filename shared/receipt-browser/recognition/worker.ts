/**
 * Recognition worker (V6, module worker). Handles exactly one request and is then
 * terminated by the client (decision 0007): WebAssembly memory never shrinks, and the
 * preprocessing cannot be interrupted midway, so a fresh worker per receipt keeps the
 * memory bounded and cancelling is immediate.
 *
 * Same core as the Node bench: decode → (crop, VR-03) → prepareImage → M1 (onnxruntime-web, WebAssembly,
 * one thread, no proxy worker) → draftFromBoxes. The WebAssembly file is served from this
 * site (Vite asset URL); nothing is fetched from elsewhere. Images and model bytes live
 * in this worker's memory only (TS-03). Every failure is reported as an `error` message.
 */
import { watchWasmMemory } from '../../receipt-core/engines/wasm-memory.ts';
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { createPaddleEngine } from '../../receipt-core/engines/paddle-ocr.ts';
import { parseCharacterDict } from '../../receipt-core/engines/paddle-rec.ts';
import type { RasterImage } from '../../receipt-core/preprocess/image.ts';
import { decodeImage } from './decode.ts';
import { prepareInput, recognizePrepared, resolveSettings, StageClock, type ResolvedSettings } from './pipeline.ts';
import { isRecognizeRequest, type RecognizeRequest, type Stage, type WorkerResponse } from './protocol.ts';

// Installed before the first session instantiates the WebAssembly module.
const wasmMemoryBytes = watchWasmMemory();

ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;

const post = (message: WorkerResponse): void => self.postMessage(message);

/**
 * Decodes and prepares the image (with the user's crop, VR-03). A function of its own, so
 * the full-size decoded pixels (48 MB for a 12 Mpx photo) are unreachable once it returns
 * and can be freed before the models start.
 */
async function decodeAndPrepare(
  request: RecognizeRequest,
  settings: ResolvedSettings,
  clock: StageClock,
  onProgress: (stage: Stage, fraction: number) => void,
): Promise<{ image: RasterImage; warnings: string[] }> {
  onProgress('decode', 0);
  const file = request.image instanceof Blob ? request.image : new Blob([request.image]);
  const decoded = await decodeImage(file);
  clock.end('decode');

  onProgress('prepare', 0);
  const image = prepareInput(decoded.image, decoded.orientation, settings.prepare, request.crop ?? null);
  clock.end('prepare');
  return { image, warnings: decoded.warnings };
}

async function run(request: RecognizeRequest): Promise<void> {
  const clock = new StageClock(() => performance.now());
  const onProgress = (stage: Stage, fraction: number): void =>
    post({ type: 'progress', stage, fraction: Math.min(1, Math.max(0, fraction)) });

  const settings = resolveSettings(request.settings);
  const prepared = await decodeAndPrepare(request, settings, clock, onProgress);

  let models: RecognizeRequest['models'] | null = request.models;
  const engine = createPaddleEngine(
    ort,
    async () => {
      if (models === null) throw new Error('Models were already used.');
      const bytes = { det: new Uint8Array(models.det), rec: new Uint8Array(models.rec), dictionary: parseCharacterDict(models.dict) };
      models = null; // the engine drops the bytes once its sessions exist
      return bytes;
    },
    settings.paddle,
  );
  const result = await recognizePrepared(prepared.image, engine, settings, clock, { onProgress, wasmMemoryBytes });
  post({ type: 'result', result: { ...result, warnings: [...prepared.warnings, ...result.warnings] } });
}

let started = false;

self.addEventListener('message', (event: MessageEvent<unknown>) => {
  if (started) return; // one request per worker
  started = true;
  if (!isRecognizeRequest(event.data)) {
    post({ type: 'error', name: 'TypeError', message: 'Invalid recognition request.' });
    return;
  }
  run(event.data).catch((error: unknown) => {
    const e = error instanceof Error ? error : new Error(String(error));
    post({ type: 'error', name: e.name, message: e.message });
  });
});
