/**
 * The receipt itself below the rows, opened from the ⋯ menu ("Näytä kuitti", C4, C5): the
 * picture from a blob: URL or the PDF pages drawn on canvases. In memory only while the
 * app is open, never stored (TS-03); freed as soon as it is hidden.
 */
import { isPdf } from '../../../shared/receipt-browser/recognition/pdf.ts';
import { releaseCanvas, renderPdfPages } from '../../../shared/receipt-browser/view/pdf-pages.ts';
import { byId, element, scrollBehavior } from './dom.ts';

export interface ReceiptViewer {
  readonly isOpen: boolean;
  show(file: File): void;
  hide(): void;
}

export function createReceiptViewer(log: (level: 'warn', message: string) => void): ReceiptViewer {
  const ui = {
    panel: byId('receipt-panel'),
    status: byId('receipt-status'),
    pages: byId('receipt-pages'),
    zoom: byId<HTMLButtonElement>('receipt-zoom'),
    hide: byId<HTMLButtonElement>('receipt-hide'),
  };
  let url: string | null = null;
  let abort: AbortController | null = null;

  function release(): void {
    abort?.abort();
    abort = null;
    for (const canvas of ui.pages.querySelectorAll('canvas')) releaseCanvas(canvas);
    ui.pages.replaceChildren();
    if (url !== null) URL.revokeObjectURL(url);
    url = null;
  }

  function hide(): void {
    release();
    ui.panel.hidden = true;
  }

  async function show(file: File): Promise<void> {
    release();
    ui.panel.hidden = false;
    ui.pages.classList.remove('zoomed');
    ui.zoom.textContent = 'Suurenna';
    ui.status.textContent = '';
    if (!isPdf(file)) {
      url = URL.createObjectURL(file);
      const image = element('img');
      image.alt = 'Kuitin kuva';
      image.addEventListener('error', () => {
        ui.status.textContent = 'Kuvaa ei voitu näyttää.';
      });
      image.src = url;
      ui.pages.append(image);
      return;
    }
    ui.status.textContent = 'Avataan PDF:ää…';
    const controller = new AbortController();
    abort = controller;
    try {
      // Drawn at 1.5 × the screen width, so "Suurenna" stays readable; capped for the phone's memory.
      const width = Math.min(1600, Math.max(600, ui.pages.clientWidth * (window.devicePixelRatio || 1) * 1.5));
      const { canvases, pageCount } = await renderPdfPages(file, { width, signal: controller.signal });
      if (controller.signal.aborted) {
        for (const canvas of canvases) releaseCanvas(canvas);
        return;
      }
      ui.pages.append(...canvases);
      ui.status.textContent = canvases.length < pageCount ? `Näytetään ${canvases.length}/${pageCount} sivua.` : '';
    } catch (error) {
      if (controller.signal.aborted) return;
      ui.status.textContent = 'PDF:ää ei voitu näyttää.';
      log('warn', `Kuitin näyttö epäonnistui: ${error instanceof Error ? error.name : String(error)}`);
    }
  }

  ui.zoom.addEventListener('click', () => {
    const zoomed = ui.pages.classList.toggle('zoomed');
    ui.zoom.textContent = zoomed ? 'Pienennä' : 'Suurenna';
  });
  ui.hide.addEventListener('click', hide);

  return {
    get isOpen() {
      return !ui.panel.hidden;
    },
    show(file) {
      void show(file);
      ui.panel.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    },
    hide,
  };
}
