import './receipt-calculator.css';
import { setupServiceWorker } from '../shared/pwa/service-worker-client.ts';
import { renderStorageDiagnostics } from '../shared/pwa/storage-diagnostics.ts';
import { appendLog, appStorage, clearLog, markRunEnded, markRunHidden, markRunStarted, readLog, takeInterruptedRun } from '../shared/receipt-browser/diagnostics/log.ts';
import { browserModelEnv, deleteModels, downloadModels, loadModels, MODEL_TOTAL_BYTES, modelStatus } from '../shared/receipt-browser/models/model-store.ts';
import { recognizeReceipt } from '../shared/receipt-browser/recognition/client.ts';
import { isPdf, recognizePdf } from '../shared/receipt-browser/recognition/pdf.ts';
import { formatBytes } from '../shared/ui/format.ts';
import { APP_VERSION } from './src/app-version.ts';
import { receiptFromClipboard } from './src/clipboard.ts';
import { readLogText, readStats, readStatsText } from './src/diagnostics/read-log.ts';
import { canRetry, classifyReadError, failureText, progressView, type ReadFailure } from './src/recognition/read-messages.ts';
import { readReceipt, type ReadDeps } from './src/recognition/read-receipt.ts';
import { calculationFromDraft, emptyCalculation, withPeopleOf, type Calculation } from './src/state/calculation.ts';
import { initialCrop, isAdjusted, type CropState } from './src/state/crop.ts';
import { summarize } from './src/state/summary.ts';
import { loadCalculation } from './src/storage/calculation-store.ts';
import { resumeText } from './src/views/calculation-texts.ts';
import { createCalculationView, type CalculationSnapshot } from './src/views/calculation-view.ts';
import { createCropView } from './src/views/crop-view.ts';
import { byId, element } from './src/views/dom.ts';
import { slideDetails } from './src/views/motion.ts';
import { createReceiptViewer } from './src/views/receipt-viewer.ts';
import { createToast } from './src/views/toast.ts';

/** Prefix for every cache name and storage key of this app (TS-04). Must match sw.js. */
const APP_ID = 'receipt-calculator';

const errorText = (error: unknown): string => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

const ui = {
  file: byId<HTMLInputElement>('file'),
  paste: byId<HTMLButtonElement>('paste'),
  crash: byId('crash'),
  views: {
    start: byId('view-start'),
    reading: byId('view-reading'),
    crop: byId('view-crop'),
    error: byId('view-error'),
    calc: byId('view-calc'),
  },
  resumeText: byId('resume-text'),
  resumeButton: byId<HTMLButtonElement>('resume-button'),
  readingLabel: byId('reading-label'),
  readingProgress: byId<HTMLProgressElement>('reading-progress'),
  readingNote: byId('reading-note'),
  cancel: byId<HTMLButtonElement>('cancel'),
  errorText: byId('error-text'),
  retry: byId<HTMLButtonElement>('retry'),
  errorCrop: byId<HTMLButtonElement>('error-crop'),
  errorBack: byId<HTMLButtonElement>('error-back'),
  errorManual: byId<HTMLButtonElement>('error-manual'),
  manual: byId<HTMLButtonElement>('manual'),
  modelStatus: byId('model-status'),
  modelProgress: byId<HTMLProgressElement>('model-progress'),
  modelDownload: byId<HTMLButtonElement>('model-download'),
  modelDelete: byId<HTMLButtonElement>('model-delete'),
  version: byId('version'),
  update: byId<HTMLButtonElement>('update'),
  storage: byId('storage'),
  log: byId('log'),
  clearLog: byId<HTMLButtonElement>('clear-log'),
  readStats: byId('read-stats'),
};

/** The log, the run marker and the calculation, all under this app's prefix (TS-04). */
const store = appStorage(localStorage, APP_ID);
const modelEnv = browserModelEnv(APP_ID);
const deps: ReadDeps = {
  isPdf,
  recognizePdf,
  modelStatus: () => modelStatus(modelEnv),
  downloadModels: (options) => downloadModels(options, modelEnv),
  loadModels: () => loadModels(modelEnv),
  recognizeReceipt,
};

let busy = false;
let controller: AbortController | null = null;

/**
 * A receipt on its way to be read: the file (in memory only, TS-03), its crop for an image
 * (VR-03) and, when it is read again from the calculation ("Rajaa kuva uudelleen"), the
 * calculation it will replace. Kept for the crop view, "Yritä uudelleen" and Keskeytä.
 */
interface PendingRead {
  file: File;
  crop: CropState | null;
  replacing: CalculationSnapshot | null;
}
let pending: PendingRead | null = null;

/**
 * The file of the last read receipt and its crop, in memory only while the app is open, so
 * the user can look at it ("Näytä kuitti", user's decision 3.12.2026) and crop it again
 * (VR-03). Never stored (TS-03).
 */
interface ReadReceiptFile {
  file: File;
  createdAt: string;
  crop: CropState | null;
}
let readReceiptFile: ReadReceiptFile | null = null;

// ---- Log and busy state ----

function log(level: 'info' | 'warn' | 'error', message: string): void {
  appendLog(store, level, message);
  renderLog();
}

function renderLog(): void {
  const entries = readLog(store);
  ui.readStats.textContent = readStatsText(readStats(entries));
  ui.log.replaceChildren(
    ...(entries.length === 0
      ? [element('li', 'Loki on tyhjä.')]
      : entries
          .slice()
          .reverse()
          .map((e) => element('li', `${e.at.slice(5, 19).replace('T', ' ')} ${e.message}`, e.level === 'info' ? '' : e.level))),
  );
}

function setBusy(value: boolean): void {
  busy = value;
  document.body.classList.toggle('busy', value);
  ui.file.disabled = value;
  ui.cancel.disabled = false;
  // The update button reloads the page, which crash detection would report as a crash.
  for (const button of [ui.modelDownload, ui.modelDelete, ui.update, ui.resumeButton, ui.retry, ui.errorCrop, ui.manual, ui.errorManual, ui.paste]) button.disabled = value;
}

// iOS may close a home-screen app in the background; such an interruption is not a crash.
document.addEventListener('visibilitychange', () => {
  if (busy && document.hidden) markRunHidden(store);
});

// ---- Views ----

type View = keyof typeof ui.views;

const toast = createToast();
slideDetails(byId<HTMLDetailsElement>('settings'));

function show(view: View): void {
  for (const [name, section] of Object.entries(ui.views)) section.hidden = name !== view;
  // The preview's memory is freed before recognition starts (U4: 12 Mpx photos).
  if (view !== 'crop') cropView.close();
  toast.hide();
  window.scrollTo(0, 0);
}

const calculation = createCalculationView({
  store,
  log,
  toast,
  receipt: createReceiptViewer(log),
  onBack: () => showStart(),
  canRecrop: (file) => !isPdf(file),
  onRecrop: (current) => {
    if (busy || readReceiptFile === null || current.file !== readReceiptFile.file) return;
    showCrop({ file: readReceiptFile.file, crop: readReceiptFile.crop ?? initialCrop(), replacing: current });
  },
  onCleared: (cleared) => {
    // Kumoa brings the calculation back, with its file (user's decision 23.12.2026, VR-12).
    const file = readReceiptFile;
    readReceiptFile = null;
    showStart();
    toast.show('Kuitti poistettu.', () => {
      readReceiptFile = file;
      show('calc');
      calculation.restore(cleared);
      log('info', 'Poisto kumottu.');
    });
  },
});

const cropView = createCropView({
  onRecognize: (crop) => {
    if (pending !== null) void read({ ...pending, crop });
  },
  onCancel: () => {
    const replacing = pending?.replacing ?? null;
    if (replacing === null) {
      showStart();
      return;
    }
    // Back to the calculation as it was: nothing was read.
    pending = null;
    show('calc');
    calculation.restore(replacing);
  },
  onError: (error) => {
    log('error', readLogText.failed('image', `Esikatselu: ${errorText(error)}`));
    showError('image');
  },
});

/** The crop view for an image (VR-02), with the corners it had. */
function showCrop(read: PendingRead): void {
  pending = read;
  show('crop');
  cropView.open(read.file, read.crop ?? initialCrop());
}

function showStart(): void {
  pending = null;
  calculation.close();
  const calc = loadCalculation(store);
  // The file belongs to one calculation; once that is replaced or gone, let it go (C5).
  if (readReceiptFile !== null && readReceiptFile.createdAt !== calc?.createdAt) readReceiptFile = null;
  ui.resumeButton.hidden = calc === null;
  if (calc !== null) ui.resumeText.textContent = resumeText(calc);
  show('start');
}

function showError(failure: ReadFailure): void {
  ui.retry.hidden = !canRetry(failure) || pending === null;
  // A crop helps only when the image was read but no rows were found.
  ui.errorCrop.hidden = pending === null || pending.crop === null || failure !== 'no-rows';
  show('error');
  // The text is set after the view is shown, so VoiceOver announces the alert.
  ui.errorText.textContent = failureText(failure);
}

function showCalculation(calc: Calculation, options: { newRow?: boolean; saveNow?: boolean } = {}): void {
  show('calc');
  const file = readReceiptFile !== null && readReceiptFile.createdAt === calc.createdAt ? readReceiptFile.file : null;
  calculation.open(calc, { ...options, file });
}

// ---- Reading a receipt ----

/** Reads a PDF at once (VR-02: no crop) or an image with its crop. */
async function read(request: PendingRead): Promise<void> {
  if (busy) return;
  pending = request;
  const { file, crop, replacing } = request;
  const pdf = isPdf(file);
  setBusy(true);
  controller = new AbortController();
  const { signal } = controller;
  try {
    ui.crash.hidden = true;
    ui.readingLabel.textContent = 'Luetaan kuittia…';
    ui.readingProgress.value = 0;
    ui.readingNote.textContent = '';
    show('reading');
    markRunStarted(store, pdf ? 'pdf' : 'image');
    log('info', readLogText.start(pdf, file.type, file.size, pdf || crop === null ? undefined : { adjusted: isAdjusted(crop), turns: crop.turns }));
    const started = performance.now();
    let lastLabel = '';
    const result = await readReceipt(file, deps, {
      signal,
      ...(pdf || crop === null || !isAdjusted(crop) ? {} : { crop: crop.quad }),
      onProgress: (phase, fraction) => {
        const view = progressView(phase, fraction, MODEL_TOTAL_BYTES);
        // Only when the phase changes: the label is a live region for VoiceOver.
        if (view.label !== lastLabel) {
          lastLabel = view.label;
          ui.readingLabel.textContent = `${view.label}…`;
        }
        ui.readingProgress.value = view.value;
        ui.readingNote.textContent = view.note;
      },
    });
    // What the user waited (models, worker, recognition), without the first model download (EV-05, EV-06).
    const totalMs = performance.now() - started - (result.timings.modelDownloadMs ?? 0);
    if (result.modelsDownloaded) {
      log('info', readLogText.modelsDownloaded(result.timings.modelDownloadMs ?? 0));
      void renderModelStatus();
    }
    if (result.draft.rows.length === 0) {
      log('warn', readLogText.noRows(totalMs));
      showError(pdf ? 'pdf' : 'no-rows');
      return;
    }
    let calc = calculationFromDraft(result.draft, result.source, new Date());
    // Read again from the calculation: the people stay (user's decision 23.12.2026).
    if (replacing !== null) calc = withPeopleOf(calc, replacing.history.present);
    log('info', readLogText.done(pdf, calc.rows.length, summarize(calc).rowsWithIssues, totalMs));
    const replacedFile = readReceiptFile;
    readReceiptFile = { file, createdAt: calc.createdAt, crop: pdf ? null : crop };
    pending = null;
    showCalculation(calc); // saves it, replacing the previous receipt (VR-17)
    if (replacing !== null) {
      toast.show('Kuitti luettu uudelleen.', () => {
        readReceiptFile = replacedFile;
        show('calc');
        calculation.restore(replacing);
        log('info', 'Uudelleenluku kumottu.');
      });
    }
  } catch (error) {
    const failure = classifyReadError(error, { aborted: signal.aborted, pdf });
    log(failure === 'cancelled' ? 'info' : 'error', failure === 'cancelled' ? readLogText.cancelled() : readLogText.failed(failure, errorText(error)));
    // Keskeytä on an image goes back to its crop (U0 mockup); a PDF has none.
    if (failure === 'cancelled' && !pdf) showCrop(request);
    else showError(failure);
    void renderModelStatus();
  } finally {
    markRunEnded(store);
    controller = null;
    setBusy(false);
  }
}

ui.file.addEventListener('change', () => {
  const file = ui.file.files?.[0];
  ui.file.value = ''; // the same file can be chosen again
  if (file) receiptChosen(file);
});

function receiptChosen(file: File): void {
  if (busy) return;
  // A chosen file is always a new receipt (VR-17), also from "Vaihda kuva" while cropping again:
  // the people stay only when the same image is read again (user's decision 23.12.2026).
  if (isPdf(file)) void read({ file, crop: null, replacing: null });
  else showCrop({ file, crop: initialCrop(), replacing: null });
}

// A copied screenshot or photo (VR-01). A PDF is taken too where the browser gives it, but iOS gives a page
// only images (WebKit's source, read 1.1.2027), so the message tells where to choose one. iOS asks with its own "Paste" bubble; the read must start in the tap.
ui.paste.hidden = typeof navigator.clipboard?.read !== 'function';
ui.paste.addEventListener('click', async () => {
  try {
    const file = await receiptFromClipboard(await navigator.clipboard.read());
    if (ui.views.start.hidden) return; // the user has gone on meanwhile
    if (file === null) toast.show('Ei liitettävää kuvaa. Valitse PDF kohdasta Kuvaa tai valitse kuitti.');
    else receiptChosen(file);
  } catch (error) {
    // Also when the user does not accept the paste.
    log('warn', `Liittäminen ei onnistunut: ${errorText(error)}`);
    toast.show('Kuvaa ei liitetty.');
  }
});
ui.cancel.addEventListener('click', () => {
  // Reading the models or opening a PDF stops only at the next step, which can take a moment on a phone.
  ui.cancel.disabled = true;
  ui.readingLabel.textContent = 'Keskeytetään…';
  controller?.abort();
});
ui.retry.addEventListener('click', () => {
  if (pending !== null) void read(pending);
});
ui.errorCrop.addEventListener('click', () => {
  if (pending !== null && !busy) showCrop(pending);
});
ui.errorBack.addEventListener('click', showStart);
ui.resumeButton.addEventListener('click', () => {
  const calc = loadCalculation(store);
  if (calc === null) showStart();
  else showCalculation(calc);
});
// Entering a receipt by hand (VR-07), e.g. when it cannot be read; replaces the previous one at its first row.
const enterByHand = (): void => {
  if (busy) return;
  pending = null;
  log('info', 'Kuitti syötetään käsin.');
  showCalculation(emptyCalculation(), { newRow: true, saveNow: false });
};
ui.manual.addEventListener('click', enterByHand);
ui.errorManual.addEventListener('click', enterByHand);

// ---- Settings: models (VR-20), version, storage, log ----

async function renderModelStatus(): Promise<void> {
  try {
    const status = await modelStatus(modelEnv);
    ui.modelStatus.textContent = status.complete
      ? `Mallit ovat tällä laitteella (${formatBytes(status.storedBytes)}).`
      : status.storedFiles === 0
        ? `Malleja ei ole ladattu (${formatBytes(MODEL_TOTAL_BYTES)}). Ne ladataan tältä sivustolta, kun kuvaat ensimmäisen kuitin. PDF-kuitti ei tarvitse malleja.`
        : `Mallit ovat vajaat (${status.storedFiles}/3 tiedostoa). Lataa ne uudelleen.`;
    ui.modelDownload.textContent = status.complete ? 'Lataa mallit uudelleen' : 'Lataa mallit';
    ui.modelDelete.hidden = status.storedFiles === 0;
  } catch (error) {
    ui.modelStatus.textContent = `Mallien tilaa ei voitu lukea: ${errorText(error)}`;
  } finally {
    void renderStorageDiagnostics(APP_ID, ui.storage);
  }
}

ui.modelDownload.addEventListener('click', async () => {
  if (busy) return;
  setBusy(true);
  ui.modelProgress.hidden = false;
  ui.modelProgress.value = 0;
  try {
    await downloadModels(
      {
        force: true,
        onProgress: ({ loadedBytes, totalBytes }) => {
          ui.modelProgress.value = totalBytes === 0 ? 1 : loadedBytes / totalBytes;
          ui.modelStatus.textContent = `Ladataan malleja… ${formatBytes(loadedBytes)} / ${formatBytes(totalBytes)}`;
        },
      },
      modelEnv,
    );
    log('info', 'Mallit ladattu uudelleen.');
  } catch (error) {
    log('error', `Mallien lataus epäonnistui: ${errorText(error)}`);
  } finally {
    ui.modelProgress.hidden = true;
    setBusy(false);
    await renderModelStatus();
  }
});

ui.modelDelete.addEventListener('click', async () => {
  if (busy || !confirm('Poistetaanko tunnistusmallit tältä laitteelta? Ne ladataan uudelleen, kun kuvaat seuraavan kuitin.')) return;
  setBusy(true);
  try {
    await deleteModels(modelEnv);
    log('info', 'Mallit poistettu.');
  } catch (error) {
    log('error', `Mallien poisto epäonnistui: ${errorText(error)}`);
  } finally {
    setBusy(false);
    await renderModelStatus();
  }
});

ui.clearLog.addEventListener('click', () => {
  clearLog(store);
  renderLog();
});

// ---- Start ----

const interrupted = takeInterruptedRun(store);
if (interrupted !== null) {
  ui.crash.textContent = interrupted.hidden
    ? 'Edellinen kuitin luku jäi kesken, kun sovellus oli taustalla. Valitse kuitti uudelleen.'
    : 'Edellinen kuitin luku keskeytyi, koska sovellus sulkeutui kesken (ehkä muisti loppui). Yritä uudelleen; jos sama toistuu, sulje muita sovelluksia tai käytä sähköisen kuitin PDF:ää.';
  ui.crash.hidden = false;
  appendLog(store, 'warn', readLogText.interrupted(interrupted.receiptId, interrupted.startedAt, interrupted.hidden === true));
}

ui.version.textContent = `Versio ${APP_VERSION}`;
renderLog();
showStart();
void renderModelStatus();
// The update reloads the page once the new worker takes over; no reading may start before that,
// or the reload would be reported as a crash on the next start.
ui.update.addEventListener('click', () => setBusy(true));
setupServiceWorker({
  appDir: `${APP_ID}/`,
  status: byId('sw-status'),
  updateButton: ui.update,
  checkButton: byId<HTMLButtonElement>('update-check'),
});
