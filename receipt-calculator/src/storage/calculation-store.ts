/**
 * Keeps the one unfinished calculation on the device (VR-15–VR-18): only the recognised
 * and corrected data, the people's names and the split choices, never the image or PDF
 * (VR-16, TS-03).
 * Kept at most 24 hours from when the receipt was read; an older, unreadable or
 * future-dated calculation is deleted on load. A new receipt replaces the old one, and
 * clearing removes it (VR-17). The key is "receipt-calculator:calculation" (TS-04).
 *
 * Format version 2 (people). A version 1 calculation (two people, U1 and earlier) is not
 * converted but deleted like any unreadable one: it is at most 24 hours old (C10, U2).
 */
import type { AppStore } from '../../../shared/pwa/app-storage.ts';
import {
  checkPersonName,
  checkRow,
  MAX_ABS_CENTS,
  MAX_NEXT_ID,
  MAX_PEOPLE,
  PERSON_COLORS,
  type CalcGroupDiscount,
  type CalcRow,
  type Calculation,
  type Person,
} from '../state/calculation.ts';

export const CALCULATION_KEY = 'calculation';
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** A calculation stamped a little in the future (the clock was adjusted) is still restored. */
export const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;
const FORMAT = 'receipt-calculator-calculation';
const VERSION = 2;

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isCents = (x: unknown): x is number => Number.isSafeInteger(x) && Math.abs(x as number) <= MAX_ABS_CENTS;
const isStringArray = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string');

/** A row; its people must be known, not repeated and in the order of the people list. */
function parseRow(x: unknown, people: readonly Person[]): CalcRow | null {
  if (!isObject(x)) return null;
  const { id, type, name, quantity, unit, unitPriceCents, discountCents, depositCents, totalCents, recognitionFlags, checked, added } = x;
  if (typeof id !== 'string' || typeof checked !== 'boolean' || typeof added !== 'boolean' || !isStringArray(recognitionFlags)) return null;
  if (!isStringArray(x.people)) return null;
  const chosen = new Set(x.people);
  const ordered = people.filter((p) => chosen.has(p.id)).map((p) => p.id);
  if (ordered.length !== x.people.length || ordered.some((p, i) => p !== (x.people as string[])[i])) return null;
  const row = { id, type, name, quantity, unit, unitPriceCents, discountCents, depositCents, totalCents, recognitionFlags, checked, added, people: ordered } as CalcRow;
  try {
    checkRow(row);
  } catch {
    return null;
  }
  return row;
}

/** The people: 1–MAX_PEOPLE, valid unique names, known colours. */
function parsePeople(x: unknown): Person[] | null {
  if (!Array.isArray(x) || x.length < 1 || x.length > MAX_PEOPLE) return null;
  const people: Person[] = [];
  for (const p of x) {
    if (!isObject(p) || typeof p.id !== 'string' || typeof p.name !== 'string') return null;
    if (!Number.isInteger(p.color) || (p.color as number) < 0 || (p.color as number) >= PERSON_COLORS) return null;
    try {
      if (checkPersonName(people, p.name) !== p.name) return null; // stored names are trimmed NFC
    } catch {
      return null;
    }
    people.push({ id: p.id, name: p.name, color: p.color as number });
  }
  return people;
}

function parseGroup(x: unknown, rowIds: Set<string>): CalcGroupDiscount | null {
  if (!isObject(x) || typeof x.id !== 'string' || !isStringArray(x.rowIds) || !isCents(x.discountCents) || x.discountCents > 0) return null;
  if (x.rowIds.length === 0 || !x.rowIds.every((id) => rowIds.has(id))) return null;
  return { id: x.id, rowIds: [...x.rowIds], discountCents: x.discountCents };
}

/** The stored calculation, or null when it is missing, unreadable, from the future or older than 24 hours. */
export function parseStoredCalculation(raw: string, now: Date): Calculation | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(data) || data.format !== FORMAT || data.version !== VERSION || !isObject(data.calculation)) return null;
  const c = data.calculation;
  const created = typeof c.createdAt === 'string' ? Date.parse(c.createdAt) : NaN;
  if (!Number.isFinite(created) || created > now.getTime() + CLOCK_TOLERANCE_MS || now.getTime() - created > MAX_AGE_MS) return null;
  if (c.source !== 'image' && c.source !== 'pdf' && c.source !== 'manual') return null;
  if (!(c.chain === null || typeof c.chain === 'string') || !isStringArray(c.warnings)) return null;
  if (!isCents(c.purchaseDiscountCents) || c.purchaseDiscountCents > 0) return null;
  if (!(c.printedTotalCents === null || isCents(c.printedTotalCents))) return null;
  if (!Number.isSafeInteger(c.nextId) || (c.nextId as number) < 1 || (c.nextId as number) > MAX_NEXT_ID) return null;
  if (!Array.isArray(c.rows) || !Array.isArray(c.groupDiscounts)) return null;
  const people = parsePeople(c.people);
  if (!people) return null;
  const rows: CalcRow[] = [];
  for (const x of c.rows) {
    const row = parseRow(x, people);
    if (!row) return null;
    rows.push(row);
  }
  const ids = new Set([...rows.map((r) => r.id), ...people.map((p) => p.id)]);
  if (ids.size !== rows.length + people.length) return null;
  const itemIds = new Set(rows.filter((r) => r.type === 'item').map((r) => r.id));
  const groupDiscounts: CalcGroupDiscount[] = [];
  const grouped = new Set<string>();
  for (const x of c.groupDiscounts) {
    const group = parseGroup(x, itemIds);
    if (!group || ids.has(group.id)) return null;
    ids.add(group.id);
    for (const id of group.rowIds) {
      if (grouped.has(id)) return null; // a row is in at most one group (A5)
      grouped.add(id);
    }
    groupDiscounts.push(group);
  }
  // New ids are made from nextId, so every stored id must be below it (no duplicates later).
  for (const id of ids) {
    const n = /^[rgp](\d+)$/.exec(id);
    if (!n || Number(n[1]) >= (c.nextId as number)) return null;
  }
  return {
    createdAt: c.createdAt as string,
    source: c.source,
    chain: c.chain as string | null,
    rows,
    groupDiscounts,
    purchaseDiscountCents: c.purchaseDiscountCents,
    printedTotalCents: c.printedTotalCents as number | null,
    warnings: [...c.warnings],
    people,
    nextId: c.nextId as number,
  };
}

/** Saves the calculation; returns false when storage refused (e.g. full). */
export function saveCalculation(store: AppStore, calc: Calculation): boolean {
  try {
    store.setItem(CALCULATION_KEY, JSON.stringify({ format: FORMAT, version: VERSION, calculation: calc }));
    return true;
  } catch {
    return false;
  }
}

/** Loads the unfinished calculation; anything not restorable is deleted (VR-18). */
export function loadCalculation(store: AppStore, now: Date = new Date()): Calculation | null {
  let raw: string | null;
  try {
    raw = store.getItem(CALCULATION_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  const calc = parseStoredCalculation(raw, now);
  if (calc === null) clearCalculation(store);
  return calc;
}

/** Tyhjennä laskelma: removes the calculation and its stored data (VR-17). */
export function clearCalculation(store: AppStore): void {
  try {
    store.removeItem(CALCULATION_KEY);
  } catch {
    // Nothing stored or storage unavailable.
  }
}
