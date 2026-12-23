/**
 * Receipt split among one or more people (REQUIREMENTS A5, version 2).
 *
 * All money is in integer cents. Each row is shared equally by the people chosen
 * for it (Sᵢ, nᵢ = |Sᵢ|); a row chosen for nobody is unassigned. Shares are exact
 * fractions and each is rounded once, at the end, towards −∞:
 *   person p ≠ first = ⌊Fₚ⌋, unassigned = ⌊U⌋, first = T − ⌊U⌋ − Σ ⌊Fₚ⌋.
 * The first person in the list therefore pays the extra cents. No floating point
 * is used for money.
 */
import type { GroupDiscount, RowType } from '../types.ts';
import { add, compare, divide, floor, fromInteger, multiply, ZERO, type Fraction } from './rational.ts';

export type { Fraction } from './rational.ts';

/** 'item' rows are eligible for discounts; 'bottle-return' rows are not (same as RowType). */
export type RowKind = RowType;

/** A discount shared by several item rows, allocated in proportion to their amounts (A5). */
export type SplitGroupDiscount = Readonly<GroupDiscount>;

/** A row's kind and amount; the part of a row the discounts and the total depend on. */
export interface AmountRow {
  kind: RowKind;
  /**
   * aᵢ: the row total in cents, including item-specific discounts and the
   * item's deposit (e.g. 0,95 € + 0,15 € deposit = 110), but not its share of a
   * group discount. Bottle returns are negative.
   */
  amountCents: number;
}

export interface PeopleSplitRow extends AmountRow {
  /** Sᵢ: indexes of the people the row is chosen for (0 = first in the list); empty = unassigned. */
  people: readonly number[];
}

export interface PeopleSplitInput {
  /** Number of people in the calculation, ≥ 1. Index 0 is the first in the list. */
  personCount: number;
  rows: readonly PeopleSplitRow[];
  /** Group discounts; omitted or empty when none. */
  groupDiscounts?: readonly SplitGroupDiscount[];
  /** D: the whole-purchase discount in cents, ≤ 0 (0 = no discount). */
  purchaseDiscountCents: number;
}

export interface PeopleSplitResult {
  /** T: sum of all row amounts plus the group discounts and D. */
  totalCents: number;
  /** What each person pays, in list order; negative means the person gets money back. */
  sharesCents: number[];
  /** Fₚ: each person's exact share in cents, in list order. */
  exactSharesCents: Fraction[];
  /** ⌊U⌋: the unassigned rows (chosen for nobody). */
  unassignedCents: number;
  /** U: the exact sum of the unassigned rows in cents. */
  unassignedExactCents: Fraction;
}

/**
 * Splits a receipt among the people chosen for each row (A5).
 *
 * Throws RangeError for invalid input:
 * - a person count that is not a positive safe integer (there is no upper limit;
 *   TODO(decision): a huge count allocates a huge array before any error)
 * - a row person index that is not an integer in [0, personCount), or appears twice on a row
 * - everything valueRows rejects (amounts, row kinds, discounts)
 * - a result outside the safe integer range.
 */
export function splitAmongPeople(input: PeopleSplitInput): PeopleSplitResult {
  const personCount = input.personCount;
  if (!Number.isSafeInteger(personCount) || personCount < 1) {
    throw new RangeError('personCount must be a positive integer');
  }
  input.rows.forEach((row, index) => {
    const seen = new Set<number>();
    for (const person of row.people) {
      if (!Number.isInteger(person) || person < 0 || person >= personCount) {
        throw new RangeError(`rows[${index}].people has an invalid person ${person}`);
      }
      if (seen.has(person)) throw new RangeError(`rows[${index}].people has person ${person} twice`);
      seen.add(person);
    }
  });

  const { values, total } = valueRows(input.rows, input.groupDiscounts, input.purchaseDiscountCents);

  // Fₚ = Σ (aᵢ + dᵢ)/nᵢ over the rows chosen for p; U = Σ (aᵢ + dᵢ) over the unassigned rows.
  const exact: Fraction[] = Array.from({ length: personCount }, () => ZERO);
  let unassignedExact = ZERO;
  input.rows.forEach((row, index) => {
    const value = values[index]!;
    if (row.people.length === 0) {
      unassignedExact = add(unassignedExact, value);
      return;
    }
    const part = divide(value, fromInteger(BigInt(row.people.length)));
    for (const person of row.people) exact[person] = add(exact[person]!, part);
  });

  const unassigned = floor(unassignedExact);
  const shares = exact.map((share) => floor(share));
  shares[0] = total - unassigned - shares.slice(1).reduce((sum, share) => sum + share, 0n);
  return {
    totalCents: toSafeNumber(total),
    sharesCents: shares.map(toSafeNumber),
    exactSharesCents: exact,
    unassignedCents: toSafeNumber(unassigned),
    unassignedExactCents: unassignedExact,
  };
}

/**
 * The exact value aᵢ + gᵢ + dᵢ of every row after the group discounts and the
 * purchase discount (A5), and the total T.
 *
 * Throws RangeError for invalid input:
 * - an amount that is not a safe integer
 * - an unknown row kind
 * - a positive bottle return (returns are always ≤ 0)
 * - an invalid group discount: positive, empty, a row index out of range, not an
 *   item row or already in another group, rows whose sum A is not positive, or
 *   a discount larger than A
 * - a positive purchase discount
 * - a non-zero purchase discount when the sum B of the eligible ('item') rows,
 *   including their group discount shares, is not positive (nothing to allocate it to)
 * - a purchase discount larger than B (|D| > B: an impossible receipt, most
 *   likely a recognition error).
 */
function valueRows(
  inputRows: readonly AmountRow[],
  groupDiscounts: readonly SplitGroupDiscount[] | undefined,
  purchaseDiscountCents: number,
): { values: Fraction[]; total: bigint } {
  const discount = toBigCents(purchaseDiscountCents, 'purchaseDiscountCents');
  if (discount > 0n) throw new RangeError('purchaseDiscountCents must be ≤ 0');

  const rows = inputRows.map((row, index) => {
    if (row.kind !== 'item' && row.kind !== 'bottle-return') throw new RangeError(`rows[${index}].kind is invalid`);
    const amount = toBigCents(row.amountCents, `rows[${index}].amountCents`);
    if (row.kind === 'bottle-return' && amount > 0n) throw new RangeError(`rows[${index}] bottle return must be ≤ 0`);
    return { kind: row.kind, amount };
  });

  // eᵢ = aᵢ + gᵢ: each row with its exact share of a group discount (gᵢ = G·aᵢ/A).
  const effective = rows.map((row) => fromInteger(row.amount));
  let groupTotal = 0n;
  const grouped = new Set<number>();
  (groupDiscounts ?? []).forEach((group, groupIndex) => {
    const name = `groupDiscounts[${groupIndex}]`;
    const groupDiscount = toBigCents(group.discountCents, `${name}.discountCents`);
    if (groupDiscount > 0n) throw new RangeError(`${name}.discountCents must be ≤ 0`);
    if (group.rowIndexes.length === 0) throw new RangeError(`${name} has no rows`);
    let groupSum = 0n;
    for (const index of group.rowIndexes) {
      const row = Number.isInteger(index) ? rows[index] : undefined;
      if (!row || row.kind !== 'item') throw new RangeError(`${name}: row ${index} is not an item row`);
      if (grouped.has(index)) throw new RangeError(`${name}: row ${index} is already in a group`);
      grouped.add(index);
      groupSum += row.amount;
    }
    if (groupSum <= 0n) throw new RangeError(`${name}: the rows must have a positive sum`);
    if (-groupDiscount > groupSum) throw new RangeError(`${name}: the discount cannot exceed the rows' sum`);
    for (const index of group.rowIndexes) {
      const share = divide(fromInteger(groupDiscount * rows[index]!.amount), fromInteger(groupSum));
      effective[index] = add(effective[index]!, share);
    }
    groupTotal += groupDiscount;
  });

  // B: the purchase discount basis, Σ eᵢ over the eligible (item) rows (bᵢ = eᵢ).
  const basis = rows.reduce((sum, row, index) => (row.kind === 'item' ? add(sum, effective[index]!) : sum), ZERO);
  if (discount !== 0n && compare(basis, ZERO) <= 0) {
    throw new RangeError('A purchase discount needs eligible item rows with a positive sum');
  }
  if (discount !== 0n && compare(fromInteger(-discount), basis) > 0) {
    throw new RangeError('The purchase discount cannot exceed the sum of the eligible rows');
  }

  // Item rows: eᵢ + dᵢ = eᵢ·(B + D)/B; bottle returns take no discount.
  const itemFactor = discount === 0n ? fromInteger(1n) : divide(add(basis, fromInteger(discount)), basis);
  const values = rows.map((row, index) =>
    row.kind === 'item' ? multiply(effective[index]!, itemFactor) : effective[index]!,
  );
  const total = rows.reduce((sum, row) => sum + row.amount, 0n) + groupTotal + discount;
  return { values, total };
}

function toBigCents(value: number, name: string): bigint {
  if (!Number.isSafeInteger(value)) throw new RangeError(`${name} must be a safe integer number of cents`);
  return BigInt(value);
}

function toSafeNumber(value: bigint): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('Result is outside the safe integer range');
  }
  return Number(value);
}
