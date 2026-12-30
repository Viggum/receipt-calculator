/**
 * Everything the views show that is derived from the calculation: each person's share
 * and the unassigned rows (always from the A5 calculation core, never computed here),
 * the difference to the printed total and which rows still need checking (VR-08,
 * VR-13, VR-14).
 */
import { splitAmongPeople, type PeopleSplitResult } from '../../../shared/receipt-core/calc/split-people.ts';
import { hasQuantityMismatch } from '../../../shared/receipt-core/validate/validate-draft.ts';
import type { Calculation, CalcRow } from './calculation.ts';

/** Why a row should be looked at. */
export type RowIssue =
  /** Recognition was uncertain and the user has not checked the row yet. */
  | 'unchecked'
  /** Quantity × unit price does not match the price (also after an edit), and the user has not said it is right. */
  | 'quantity-mismatch'
  /** An item row with no name. */
  | 'no-name';

export function rowIssues(row: CalcRow): RowIssue[] {
  const issues: RowIssue[] = [];
  if (!row.checked && row.recognitionFlags.length > 0) issues.push('unchecked');
  if (!row.checked && hasQuantityMismatch(row)) issues.push('quantity-mismatch');
  if (row.type === 'item' && row.name.trim() === '') issues.push('no-name');
  return issues;
}

/** The user can say that the row is right as it is; a missing name has to be typed. */
export const canConfirm = (row: CalcRow): boolean => {
  const issues = rowIssues(row);
  return issues.length > 0 && !issues.includes('no-name');
};

/**
 * The next row to check after the given one, going round from the end to the start; from
 * the first row without one. The given row itself only when no other is left.
 */
export function nextToCheck(rows: readonly CalcRow[], afterId: string | null): CalcRow | null {
  const from = rows.findIndex((row) => row.id === afterId) + 1;
  return [...rows.slice(from), ...rows.slice(0, from)].find((row) => rowIssues(row).length > 0) ?? null;
}

/**
 * Why the rows cannot be split; the UI shows a Finnish text for each.
 * - purchase-discount: the whole-purchase discount is larger than the eligible rows
 * - group-discount: a group discount is larger than its rows (or its rows are not positive)
 * - rows: something else in the rows (should not happen with checked input)
 */
export type SplitProblem = 'purchase-discount' | 'group-discount' | 'rows';

export interface PersonSummary {
  personId: string;
  /** What the person pays; negative means they get money back (A5). */
  cents: number;
  /** Rows chosen for the person (the person row shows it, C4). */
  rowCount: number;
}

export interface CalculationSummary {
  /** T: rows + group discounts + D (A5). */
  totalCents: number;
  printedTotalCents: number | null;
  /** T − printed total; null when the printed total is not known. */
  differenceCents: number | null;
  /** Each person's share in the order of the people list; null when the rows cannot be split (see splitProblem). */
  people: PersonSummary[] | null;
  /** ⌊U⌋: the Jakamatta row; null when the rows cannot be split. */
  unassignedCents: number | null;
  /** Rows chosen for nobody (VR-13: Jakamatta shows the count, only when there are some). */
  unassignedRowCount: number;
  splitProblem: SplitProblem | null;
  /** Rows that have at least one issue. */
  rowsWithIssues: number;
}

function trySplit(calc: Calculation, withGroups: boolean, withPurchaseDiscount: boolean): PeopleSplitResult | null {
  const index = new Map(calc.rows.map((row, i) => [row.id, i]));
  const personIndex = new Map(calc.people.map((person, i) => [person.id, i]));
  try {
    return splitAmongPeople({
      personCount: calc.people.length,
      rows: calc.rows.map((row) => ({
        kind: row.type,
        amountCents: row.totalCents,
        people: row.people.map((id) => personIndex.get(id)!),
      })),
      groupDiscounts: withGroups
        ? calc.groupDiscounts.map((g) => ({ rowIndexes: g.rowIds.map((id) => index.get(id)!), discountCents: g.discountCents }))
        : [],
      purchaseDiscountCents: withPurchaseDiscount ? calc.purchaseDiscountCents : 0,
    });
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

export function summarize(calc: Calculation): CalculationSummary {
  const split = trySplit(calc, true, true);
  let splitProblem: SplitProblem | null = null;
  if (split === null) {
    // Find the part the calculation core refused by leaving the discounts out one at a time.
    if (trySplit(calc, true, false) !== null) splitProblem = 'purchase-discount';
    else if (trySplit(calc, false, false) !== null) splitProblem = 'group-discount';
    else splitProblem = 'rows';
  }
  // T comes from the calculation core; the plain sum is only for showing a total while the split is not possible.
  let plainTotal = calc.purchaseDiscountCents;
  for (const row of calc.rows) plainTotal += row.totalCents;
  for (const group of calc.groupDiscounts) plainTotal += group.discountCents;
  const totalCents = split?.totalCents ?? plainTotal;
  return {
    totalCents,
    printedTotalCents: calc.printedTotalCents,
    differenceCents: calc.printedTotalCents === null ? null : totalCents - calc.printedTotalCents,
    people:
      split === null
        ? null
        : calc.people.map((person, i) => ({
            personId: person.id,
            cents: split.sharesCents[i]!,
            rowCount: calc.rows.filter((row) => row.people.includes(person.id)).length,
          })),
    unassignedCents: split?.unassignedCents ?? null,
    unassignedRowCount: calc.rows.filter((row) => row.people.length === 0).length,
    splitProblem,
    rowsWithIssues: calc.rows.filter((row) => rowIssues(row).length > 0).length,
  };
}
