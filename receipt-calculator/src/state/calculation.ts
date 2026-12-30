/**
 * The calculation being worked on (APP_IMPLEMENTATION_PLAN C3, version 2): the
 * recognised receipt as a draft the user checks and corrects, the people in the
 * calculation and the people chosen for each row (VR-09–VR-12). Plain data,
 * changed only by the pure functions below; each returns a new calculation and leaves
 * the old one untouched (so undo can keep it).
 *
 * Amounts are integer cents and are never recomputed: when the user changes a quantity
 * or unit price, the row total stays as it is and the mismatch is shown (A5, "Hintoja ei
 * koskaan muuteta automaattisesti"). Invalid input throws RangeError; the UI validates
 * fields before calling.
 */
import { hasQuantityMismatch } from '../../../shared/receipt-core/validate/validate-draft.ts';
import type { QuantityUnit, ReceiptDraft, RowType } from '../../../shared/receipt-core/types.ts';

/** Where the rows came from. */
export type CalculationSource = 'image' | 'pdf' | 'manual';

export interface CalcRow {
  /** Stable id within the calculation (undo, list keys). */
  id: string;
  type: RowType;
  name: string;
  quantity: number | null;
  unit: QuantityUnit | null;
  unitPriceCents: number | null;
  /** Item-specific discount, ≤ 0, included in totalCents. */
  discountCents: number;
  /** Deposit, ≥ 0, included in totalCents. */
  depositCents: number;
  /** aᵢ: the row total incl. discount and deposit; ≤ 0 for bottle returns. */
  totalCents: number;
  /** Uncertainty flags from recognition (validate/flags.ts); cleared when the user edits or checks the row. */
  recognitionFlags: string[];
  /** The user has edited, added or checked the row, and nothing was left to check (TV-09). */
  checked: boolean;
  /** Added by the user, not recognised. */
  added: boolean;
  /** Ids of the people the row is chosen for, in the order of the people list; empty = unassigned (VR-09a). */
  people: string[];
}

export interface Person {
  /** Stable id within the calculation. */
  id: string;
  /** Trimmed, 1–MAX_PERSON_NAME_LENGTH characters, unique in the calculation ignoring case (VR-09). */
  name: string;
  /** Index into the person colours (C4), 0 … PERSON_COLORS − 1; kept when others are removed. */
  color: number;
}

export interface CalcGroupDiscount {
  id: string;
  /** Item rows sharing the discount. */
  rowIds: string[];
  /** G, ≤ 0. */
  discountCents: number;
}

export interface Calculation {
  /** ISO time the receipt was read; the calculation is kept at most 24 hours from this (VR-15, VR-18). */
  createdAt: string;
  source: CalculationSource;
  chain: string | null;
  rows: CalcRow[];
  groupDiscounts: CalcGroupDiscount[];
  /** D, ≤ 0. */
  purchaseDiscountCents: number;
  /** The total printed on the receipt; null when not found. */
  printedTotalCents: number | null;
  /** Receipt-level warning codes from recognition (validate/flags.ts). */
  warnings: string[];
  /** The people, at least one; the first pays the extra cents (A5). Names are kept only with the calculation. */
  people: Person[];
  /** Next number for row, group and person ids. */
  nextId: number;
}

/** Fields of a row the user can change (VR-06). */
export type RowPatch = Partial<
  Pick<CalcRow, 'type' | 'name' | 'quantity' | 'unit' | 'unitPriceCents' | 'discountCents' | 'depositCents' | 'totalCents'>
>;

export const MAX_NAME_LENGTH = 200;
/** 1 000 000 € in cents: far above any receipt, keeps every sum a safe integer. */
export const MAX_ABS_CENTS = 100_000_000;
/** Keeps quantity × unit price (in thousandths) within safe integers. */
export const MAX_QUANTITY = 10_000;
/** At most 20 people in a calculation (user's decision 23.12.2026, VR-09). */
export const MAX_PEOPLE = 20;
/** A person's name is at most 30 characters (user's decision 23.12.2026, VR-09). */
export const MAX_PERSON_NAME_LENGTH = 30;
/** Number of person colours (C4: green, blue, violet, rose, teal, slate). */
export const PERSON_COLORS = 6;
/** The calculation starts with this person (VR-09). */
export const FIRST_PERSON_NAME = 'Minä';
/**
 * Ids are made from nextId, one per added row, group or person. A technical bound far
 * above any real use keeps them safe integers (a stored nextId above it is refused).
 */
export const MAX_NEXT_ID = 2 ** 31;

function checkCents(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || Math.abs(value) > MAX_ABS_CENTS) throw new RangeError(`${field} must be whole cents within ±${MAX_ABS_CENTS}`);
}

/** Checks a row's invariants; throws RangeError. */
export function checkRow(row: Omit<CalcRow, 'id' | 'recognitionFlags' | 'checked' | 'added' | 'people'>): void {
  if (row.type !== 'item' && row.type !== 'bottle-return') throw new RangeError('type is invalid');
  if (typeof row.name !== 'string' || row.name.length > MAX_NAME_LENGTH) throw new RangeError('name is invalid');
  if (row.quantity !== null && !(Number.isFinite(row.quantity) && row.quantity > 0 && row.quantity <= MAX_QUANTITY)) {
    throw new RangeError('quantity must be positive');
  }
  if (row.unit !== null && row.unit !== 'pcs' && row.unit !== 'kg') throw new RangeError('unit is invalid');
  if (row.unitPriceCents !== null) {
    checkCents(row.unitPriceCents, 'unitPriceCents');
    if (row.unitPriceCents < 0) throw new RangeError('unitPriceCents must be ≥ 0');
  }
  checkCents(row.discountCents, 'discountCents');
  if (row.discountCents > 0) throw new RangeError('discountCents must be ≤ 0');
  checkCents(row.depositCents, 'depositCents');
  if (row.depositCents < 0) throw new RangeError('depositCents must be ≥ 0');
  checkCents(row.totalCents, 'totalCents');
  if (row.type === 'bottle-return' && row.totalCents > 0) throw new RangeError('a bottle return must be ≤ 0');
}

function checkDiscount(cents: number, field: string): void {
  checkCents(cents, field);
  if (cents > 0) throw new RangeError(`${field} must be ≤ 0`);
}

function rowById(calc: Calculation, id: string): CalcRow {
  const row = calc.rows.find((r) => r.id === id);
  if (!row) throw new RangeError(`no row ${id}`);
  return row;
}

/**
 * Group discounts may only hold item rows that still exist, each row once and in at most
 * one group (A5; the first group keeps it); empty groups are dropped. The stored form is
 * checked by the same rules (calculation-store.ts).
 */
function cleanGroups(rows: readonly CalcRow[], groups: readonly CalcGroupDiscount[]): CalcGroupDiscount[] {
  const items = new Set(rows.filter((r) => r.type === 'item').map((r) => r.id));
  const grouped = new Set<string>();
  return groups
    .map((g) => ({
      ...g,
      rowIds: g.rowIds.filter((id) => {
        if (!items.has(id) || grouped.has(id)) return false;
        grouped.add(id);
        return true;
      }),
    }))
    .filter((g) => g.rowIds.length > 0);
}

/** A new calculation from the recognised draft: one person "Minä", every row unassigned (VR-09, VR-09a). */
export function calculationFromDraft(draft: ReceiptDraft, source: CalculationSource, now: Date = new Date()): Calculation {
  let nextId = 1;
  const rows: CalcRow[] = draft.rows.map((r) => {
    const row: CalcRow = {
      id: `r${nextId++}`,
      type: r.type,
      name: r.name.slice(0, MAX_NAME_LENGTH),
      quantity: r.quantity,
      unit: r.unit,
      unitPriceCents: r.unitPriceCents,
      discountCents: r.discountCents,
      depositCents: r.depositCents,
      totalCents: r.totalCents,
      recognitionFlags: [...r.flags],
      checked: false,
      added: false,
      people: [],
    };
    checkRow(row);
    return row;
  });
  const groupDiscounts: CalcGroupDiscount[] = draft.groupDiscounts.map((g) => {
    checkDiscount(g.discountCents, 'group discountCents');
    return { id: `g${nextId++}`, rowIds: g.rowIndexes.flatMap((i) => (rows[i] ? [rows[i].id] : [])), discountCents: g.discountCents };
  });
  checkDiscount(draft.purchaseDiscountCents, 'purchaseDiscountCents');
  if (draft.printedTotalCents !== null) checkCents(draft.printedTotalCents, 'printedTotalCents');
  return {
    createdAt: now.toISOString(),
    source,
    chain: draft.chain,
    rows,
    groupDiscounts: cleanGroups(rows, groupDiscounts),
    purchaseDiscountCents: draft.purchaseDiscountCents,
    printedTotalCents: draft.printedTotalCents,
    // The recognised total difference goes stale as soon as rows are corrected; the views use summarize().
    warnings: draft.warnings.filter((w) => !w.startsWith('total-difference')),
    people: [{ id: `p${nextId}`, name: FIRST_PERSON_NAME, color: 0 }],
    nextId: nextId + 1,
  };
}

/**
 * A receipt read again after "Rajaa kuva uudelleen" keeps the people of the calculation it
 * replaces, with their names and colours; its new rows start unassigned, since they do not
 * match the old ones (user's decision 23.12.2026, VR-03).
 */
export function withPeopleOf(calc: Calculation, previous: Calculation): Calculation {
  return { ...calc, people: previous.people.map((p) => ({ ...p })), nextId: Math.max(calc.nextId, previous.nextId) };
}

/** An empty calculation for entering rows by hand, with one person "Minä". */
export function emptyCalculation(now: Date = new Date()): Calculation {
  return {
    createdAt: now.toISOString(),
    source: 'manual',
    chain: null,
    rows: [],
    groupDiscounts: [],
    purchaseDiscountCents: 0,
    printedTotalCents: null,
    warnings: [],
    people: [{ id: 'p1', name: FIRST_PERSON_NAME, color: 0 }],
    nextId: 2,
  };
}

/**
 * Changes row fields (VR-06). The row counts as checked and its recognition flags are
 * cleared, but a quantity × unit price that does not match stays to be checked. Amounts
 * are taken as given.
 */
export function updateRow(calc: Calculation, id: string, patch: RowPatch): Calculation {
  const old = rowById(calc, id);
  const next: CalcRow = { ...old, ...patch, recognitionFlags: [] };
  next.checked = !hasQuantityMismatch(next);
  checkRow(next);
  const rows = calc.rows.map((r) => (r.id === id ? next : r));
  return { ...calc, rows, groupDiscounts: cleanGroups(rows, calc.groupDiscounts) };
}

/** Marks a row as checked without changes: the user says it is right, also when quantity × unit price does not match. */
export function markRowChecked(calc: Calculation, id: string): Calculation {
  rowById(calc, id);
  return { ...calc, rows: calc.rows.map((r) => (r.id === id ? { ...r, recognitionFlags: [], checked: true } : r)) };
}

/** Removes a row (VR-07); it also leaves its group discount. */
export function deleteRow(calc: Calculation, id: string): Calculation {
  rowById(calc, id);
  const rows = calc.rows.filter((r) => r.id !== id);
  return { ...calc, rows, groupDiscounts: cleanGroups(rows, calc.groupDiscounts) };
}

export interface NewRow {
  type?: RowType;
  name: string;
  totalCents: number;
  quantity?: number | null;
  unit?: QuantityUnit | null;
  unitPriceCents?: number | null;
  discountCents?: number;
  depositCents?: number;
}

/** Adds a row by hand (VR-07), unassigned, after the row `afterId` or at the end. Returns the calculation and the new row's id. */
export function addRow(calc: Calculation, fields: NewRow, afterId?: string): { calc: Calculation; id: string } {
  const row: CalcRow = {
    id: `r${calc.nextId}`,
    type: fields.type ?? 'item',
    name: fields.name,
    quantity: fields.quantity ?? null,
    unit: fields.unit ?? null,
    unitPriceCents: fields.unitPriceCents ?? null,
    discountCents: fields.discountCents ?? 0,
    depositCents: fields.depositCents ?? 0,
    totalCents: fields.totalCents,
    recognitionFlags: [],
    checked: true,
    added: true,
    people: [],
  };
  row.checked = !hasQuantityMismatch(row);
  checkRow(row);
  const rows = [...calc.rows];
  let at = rows.length;
  if (afterId !== undefined) {
    const index = rows.findIndex((r) => r.id === afterId);
    if (index < 0) throw new RangeError(`no row ${afterId}`);
    at = index + 1;
  }
  rows.splice(at, 0, row);
  return { calc: { ...calc, rows, nextId: calc.nextId + 1 }, id: row.id };
}

/** Sets the whole-purchase discount D (VR-06). */
export function setPurchaseDiscount(calc: Calculation, cents: number): Calculation {
  checkDiscount(cents, 'purchaseDiscountCents');
  return { ...calc, purchaseDiscountCents: cents };
}

/** Changes a group discount G (VR-06). */
export function setGroupDiscount(calc: Calculation, id: string, cents: number): Calculation {
  checkDiscount(cents, 'group discountCents');
  if (!calc.groupDiscounts.some((g) => g.id === id)) throw new RangeError(`no group discount ${id}`);
  return { ...calc, groupDiscounts: calc.groupDiscounts.map((g) => (g.id === id ? { ...g, discountCents: cents } : g)) };
}

export function deleteGroupDiscount(calc: Calculation, id: string): Calculation {
  if (!calc.groupDiscounts.some((g) => g.id === id)) throw new RangeError(`no group discount ${id}`);
  return { ...calc, groupDiscounts: calc.groupDiscounts.filter((g) => g.id !== id) };
}

/** Corrects the printed total, e.g. when it was misread; null = not known. */
export function setPrintedTotal(calc: Calculation, cents: number | null): Calculation {
  if (cents !== null) checkCents(cents, 'printedTotalCents');
  return { ...calc, printedTotalCents: cents };
}

function personById(calc: Calculation, id: string): Person {
  const person = calc.people.find((p) => p.id === id);
  if (!person) throw new RangeError(`no person ${id}`);
  return person;
}

/** Names are compared trimmed and ignoring case; both are already in Unicode NFC (checkPersonName). */
const nameKey = (name: string): string => name.trim().toLocaleLowerCase('fi');

/** The trimmed name in Unicode NFC (a decomposed "ä" becomes "ä"); throws RangeError when it is empty, too long or already used by another person (VR-09). */
export function checkPersonName(people: readonly Person[], name: string, exceptId?: string): string {
  if (typeof name !== 'string') throw new RangeError('name is invalid');
  const trimmed = name.trim().normalize('NFC');
  if (trimmed === '') throw new RangeError('name is empty');
  if ([...trimmed].length > MAX_PERSON_NAME_LENGTH) throw new RangeError(`name is longer than ${MAX_PERSON_NAME_LENGTH} characters`);
  const key = nameKey(trimmed);
  if (people.some((p) => p.id !== exceptId && nameKey(p.name) === key)) throw new RangeError('name is already in use');
  return trimmed;
}

/** The colour the next added person gets: the first one nobody has; when all are taken they repeat in turn. */
export function nextPersonColor(calc: Calculation): number {
  const used = new Set(calc.people.map((p) => p.color));
  const free = Array.from({ length: PERSON_COLORS }, (_, i) => i).find((i) => !used.has(i));
  return free ?? calc.people.length % PERSON_COLORS;
}

/** Adds a person at the end of the list (VR-09). Returns the calculation and the new person's id. */
export function addPerson(calc: Calculation, name: string): { calc: Calculation; id: string } {
  if (calc.people.length >= MAX_PEOPLE) throw new RangeError(`at most ${MAX_PEOPLE} people`);
  const trimmed = checkPersonName(calc.people, name);
  const person: Person = { id: `p${calc.nextId}`, name: trimmed, color: nextPersonColor(calc) };
  return { calc: { ...calc, people: [...calc.people, person], nextId: calc.nextId + 1 }, id: person.id };
}

/** Renames a person (VR-09); the same name again changes nothing. */
export function renamePerson(calc: Calculation, id: string, name: string): Calculation {
  const person = personById(calc, id);
  const trimmed = checkPersonName(calc.people, name, id);
  if (trimmed === person.name) return calc;
  return { ...calc, people: calc.people.map((p) => (p.id === id ? { ...p, name: trimmed } : p)) };
}

/** Removes a person and takes them off their rows (VR-09, VR-12); at least one person stays. */
export function removePerson(calc: Calculation, id: string): Calculation {
  personById(calc, id);
  if (calc.people.length <= 1) throw new RangeError('at least one person must stay');
  return {
    ...calc,
    people: calc.people.filter((p) => p.id !== id),
    rows: calc.rows.map((r) => (r.people.includes(id) ? { ...r, people: r.people.filter((p) => p !== id) } : r)),
  };
}

/** The given people in the order of the people list; throws for an unknown or repeated id. */
function orderedPeople(calc: Calculation, ids: readonly string[]): string[] {
  const wanted = new Set(ids);
  if (wanted.size !== ids.length) throw new RangeError('a person is chosen twice');
  for (const id of wanted) personById(calc, id);
  return calc.people.filter((p) => wanted.has(p.id)).map((p) => p.id);
}

const samePeople = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

/** Chooses the people for a row (VR-09a); the row is shared equally among them, none = unassigned. */
export function setRowPeople(calc: Calculation, rowId: string, personIds: readonly string[]): Calculation {
  const row = rowById(calc, rowId);
  const people = orderedPeople(calc, personIds);
  // Nothing to change gives the same object, so it is no undo step and no save.
  if (samePeople(row.people, people)) return calc;
  return { ...calc, rows: calc.rows.map((r) => (r.id === rowId ? { ...r, people } : r)) };
}

/** Chooses or unchooses one person for a row: a tap in the selection mode or the row's Kenelle choice (VR-09a). */
export function togglePersonOnRow(calc: Calculation, rowId: string, personId: string): Calculation {
  const row = rowById(calc, rowId);
  personById(calc, personId);
  const people = row.people.includes(personId) ? row.people.filter((p) => p !== personId) : [...row.people, personId];
  return setRowPeople(calc, rowId, people);
}

function setEveryRow(calc: Calculation, people: string[]): Calculation {
  if (calc.rows.every((r) => samePeople(r.people, people))) return calc;
  return { ...calc, rows: calc.rows.map((r) => ({ ...r, people: [...people] })) };
}

/** Jaa kaikki kaikille tasan: every row for every person (VR-10). Only the split changes (VR-11). */
export function shareAllWithEveryone(calc: Calculation): Calculation {
  return setEveryRow(calc, calc.people.map((p) => p.id));
}

/** Tyhjennä jako: every row unassigned (VR-10). Only the split changes (VR-11). */
export function clearSplit(calc: Calculation): Calculation {
  return setEveryRow(calc, []);
}
