/**
 * Undo (VR-12): every change keeps the previous calculation, so a deletion, a split
 * choice or an edit can be taken back. Kept in memory only; a restored calculation
 * starts with an empty history. Generic over the calculation type (version 1 views
 * use it until U3).
 */

export const MAX_UNDO = 50;

export interface History<T> {
  present: T;
  /** Earlier states, oldest first. */
  past: T[];
}

export const startHistory = <T>(calc: T): History<T> => ({ present: calc, past: [] });

/** Records a change. A change to an identical object (no-op) is not recorded. */
export function commit<T>(history: History<T>, next: T): History<T> {
  if (next === history.present) return history;
  return { present: next, past: [...history.past, history.present].slice(-MAX_UNDO) };
}

export const canUndo = <T>(history: History<T>): boolean => history.past.length > 0;

export function undo<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1);
  return previous === undefined ? history : { present: previous, past: history.past.slice(0, -1) };
}
