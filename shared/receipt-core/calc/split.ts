/**
 * Receipt split between me and one friend (REQUIREMENTS A5, "Kaksi henkeä (versio 1)").
 *
 * The version 1 rule as a special case of splitAmongPeople: me is the first person
 * and the friend the second; Kokonaan = friend only, Puoliksi = both, Poista = me
 * only. Nothing is unassigned, so friend = ⌊F⌋ and me = T − ⌊F⌋. All money is in
 * integer cents; no floating point is used for money.
 */
import type { Fraction } from './rational.ts';
import { splitAmongPeople, type AmountRow, type RowKind, type SplitGroupDiscount } from './split-people.ts';

export type { Fraction } from './rational.ts';
export type { RowKind, SplitGroupDiscount } from './split-people.ts';

/** Split choice of a row (version 1): Kokonaan = 'full', Puoliksi = 'half', Poista = 'none'. */
export type Share = 'full' | 'half' | 'none';

export interface SplitRow extends AmountRow {
  share: Share;
}

export interface SplitInput {
  rows: readonly SplitRow[];
  /** Group discounts; omitted or empty when none. */
  groupDiscounts?: readonly SplitGroupDiscount[];
  /** D: the whole-purchase discount in cents, ≤ 0 (0 = no discount). */
  purchaseDiscountCents: number;
}

export interface SplitResult {
  /** T: sum of all row amounts plus the group discounts and D. */
  totalCents: number;
  /** ⌊F⌋: what the friend pays; negative means "Maksat kaverille". */
  friendCents: number;
  /** T − ⌊F⌋. */
  myCents: number;
  /** F: the friend's exact share in cents. */
  friendExactCents: Fraction;
}

const ME = 0;
const FRIEND = 1;

/** The people each version 1 choice stands for. */
const SHARE_PEOPLE: Record<Share, readonly number[]> = {
  full: [FRIEND],
  half: [ME, FRIEND],
  none: [ME],
};

/**
 * Splits a receipt between me and the friend (A5).
 *
 * Throws RangeError for an unknown share and for everything splitAmongPeople
 * rejects (amounts, row kinds, bottle returns, group and purchase discounts, the
 * result range).
 */
export function splitReceipt(input: SplitInput): SplitResult {
  const rows = input.rows.map((row, index) => {
    if (!Object.hasOwn(SHARE_PEOPLE, row.share)) throw new RangeError(`rows[${index}].share is invalid`);
    return { kind: row.kind, amountCents: row.amountCents, people: SHARE_PEOPLE[row.share] };
  });
  const result = splitAmongPeople({
    personCount: 2,
    rows,
    groupDiscounts: input.groupDiscounts,
    purchaseDiscountCents: input.purchaseDiscountCents,
  });
  return {
    totalCents: result.totalCents,
    friendCents: result.sharesCents[FRIEND]!,
    myCents: result.sharesCents[ME]!,
    friendExactCents: result.exactSharesCents[FRIEND]!,
  };
}
