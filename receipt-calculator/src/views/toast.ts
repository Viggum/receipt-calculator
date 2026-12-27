/** The one toast of the app, with an optional Kumoa button (VR-12). */
import { byId } from './dom.ts';
import { leaveCopy } from './motion.ts';

const TOAST_MS = 6000;

export interface Toast {
  /** Shows the text; with `onUndo`, a Kumoa button that calls it once. */
  show(text: string, onUndo?: () => void): void;
  hide(): void;
}

export function createToast(): Toast {
  const box = byId('toast');
  const text = byId('toast-text');
  const undo = byId<HTMLButtonElement>('toast-undo');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onUndo: (() => void) | null = null;

  function hide(): void {
    clearTimeout(timer);
    onUndo = null;
    if (box.hidden) return;
    leaveCopy(box);
    box.hidden = true;
  }

  undo.addEventListener('click', () => {
    const action = onUndo;
    hide();
    action?.();
  });

  return {
    show(message, action) {
      text.textContent = message;
      onUndo = action ?? null;
      undo.hidden = action === undefined;
      box.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(hide, TOAST_MS);
    },
    hide,
  };
}
