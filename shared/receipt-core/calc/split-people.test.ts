/** Examples and input rules for the split among people (REQUIREMENTS A5), calculated by hand. */
import { describe, expect, it } from 'vitest';
import { splitAmongPeople, type Fraction, type PeopleSplitInput, type PeopleSplitRow } from './split-people.ts';

const item = (amountCents: number, people: number[]): PeopleSplitRow => ({ kind: 'item', amountCents, people });
const bottle = (amountCents: number, people: number[]): PeopleSplitRow => ({
  kind: 'bottle-return',
  amountCents,
  people,
});

/** Exact comparison of a fraction with num/den (den > 0) by cross multiplication. */
function expectFraction(actual: Fraction, num: bigint, den: bigint): void {
  expect(actual.denominator > 0n).toBe(true);
  expect(actual.numerator * den).toBe(num * actual.denominator);
}

// People in the examples: 0 = Minä (first), 1 = Mika, 2 = Jenna.
const MINA = 0;
const MIKA = 1;
const JENNA = 2;

describe('A5 examples, several people', () => {
  const cases: {
    name: string;
    input: PeopleSplitInput;
    total: number;
    shares: number[];
    unassigned: number;
    /** Exact shares as [numerator, denominator] cents, in list order. */
    exact: [bigint, bigint][];
    exactUnassigned: [bigint, bigint];
  }[] = [
    {
      // The U0 mockup receipt. Mika = 89,5 + 274,5 + 66 + 229 = 659;
      // Jenna = 274,5 + 100 + 144,5 + 66 = 585; Minä = 119 + 89,5 + 144,5 + 66 − 40 = 379.
      name: 'U0 mockup: three people, shared rows, an unassigned row and a bottle return',
      input: {
        personCount: 3,
        rows: [
          item(119, [MINA]),
          item(179, [MINA, MIKA]),
          item(549, [MIKA, JENNA]),
          item(100, [JENNA]),
          item(289, [MINA, JENNA]),
          item(199, []),
          item(198, [MINA, MIKA, JENNA]),
          item(229, [MIKA]),
          bottle(-40, [MINA]),
        ],
        purchaseDiscountCents: 0,
      },
      total: 1822,
      shares: [379, 659, 585],
      unassigned: 199,
      exact: [
        [379n, 1n],
        [659n, 1n],
        [585n, 1n],
      ],
      exactUnassigned: [199n, 1n],
    },
    {
      name: '1,00 € for all three: Mika and Jenna 0,33 €, Minä 0,34 €',
      input: { personCount: 3, rows: [item(100, [MINA, MIKA, JENNA])], purchaseDiscountCents: 0 },
      total: 100,
      shares: [34, 33, 33],
      unassigned: 0,
      exact: [
        [100n, 3n],
        [100n, 3n],
        [100n, 3n],
      ],
      exactUnassigned: [0n, 1n],
    },
    {
      name: '1,99 € for Mika and Jenna: the extra cent is Minä\'s although the row is not',
      input: { personCount: 3, rows: [item(199, [MIKA, JENNA])], purchaseDiscountCents: 0 },
      total: 199,
      shares: [1, 99, 99],
      unassigned: 0,
      exact: [
        [0n, 1n],
        [199n, 2n],
        [199n, 2n],
      ],
      exactUnassigned: [0n, 1n],
    },
    {
      name: 'bottle return −0,20 € for all three: rounding towards −∞',
      input: { personCount: 3, rows: [bottle(-20, [MINA, MIKA, JENNA])], purchaseDiscountCents: 0 },
      total: -20,
      shares: [-6, -7, -7],
      unassigned: 0,
      exact: [
        [-20n, 3n],
        [-20n, 3n],
        [-20n, 3n],
      ],
      exactUnassigned: [0n, 1n],
    },
    {
      // d = −100 · a / 1000: Mika 333 − 33,3 = 299,7; unassigned 667 − 66,7 = 600,3.
      name: '3,33 € Mika + 6,67 € unassigned, purchase discount −1,00 €',
      input: { personCount: 2, rows: [item(333, [MIKA]), item(667, [])], purchaseDiscountCents: -100 },
      total: 900,
      shares: [1, 299],
      unassigned: 600,
      exact: [
        [0n, 1n],
        [2997n, 10n],
      ],
      exactUnassigned: [6003n, 10n],
    },
    {
      // A = 500, g = −60 and −40: rows 240 (Minä, Mika) and 160 (Jenna).
      name: 'group discount on rows of different people',
      input: {
        personCount: 3,
        rows: [item(300, [MINA, MIKA]), item(200, [JENNA])],
        groupDiscounts: [{ rowIndexes: [0, 1], discountCents: -100 }],
        purchaseDiscountCents: 0,
      },
      total: 400,
      shares: [120, 120, 160],
      unassigned: 0,
      exact: [
        [120n, 1n],
        [120n, 1n],
        [160n, 1n],
      ],
      exactUnassigned: [0n, 1n],
    },
    {
      name: 'one person: unassigned rows are not theirs',
      input: { personCount: 1, rows: [item(300, [MINA]), item(200, [])], purchaseDiscountCents: 0 },
      total: 500,
      shares: [300],
      unassigned: 200,
      exact: [[300n, 1n]],
      exactUnassigned: [200n, 1n],
    },
  ];

  for (const c of cases) {
    it(c.name, () => {
      const r = splitAmongPeople(c.input);
      expect(r.totalCents).toBe(c.total);
      expect(r.sharesCents).toEqual(c.shares);
      expect(r.unassignedCents).toBe(c.unassigned);
      expect(r.exactSharesCents).toHaveLength(c.exact.length);
      c.exact.forEach(([n, d], p) => expectFraction(r.exactSharesCents[p]!, n, d));
      expectFraction(r.unassignedExactCents, ...c.exactUnassigned);
      expect(r.sharesCents.reduce((s, x) => s + x, 0) + r.unassignedCents).toBe(r.totalCents);
    });
  }
});

describe('A5 additional rules, several people', () => {
  it('no rows: everyone pays 0', () => {
    const r = splitAmongPeople({ personCount: 3, rows: [], purchaseDiscountCents: 0 });
    expect(r).toMatchObject({ totalCents: 0, sharesCents: [0, 0, 0], unassignedCents: 0 });
  });

  it('nothing assigned: unassigned is T, everyone pays 0', () => {
    const r = splitAmongPeople({
      personCount: 3,
      rows: [item(333, []), item(667, []), bottle(-15, [])],
      purchaseDiscountCents: -100,
    });
    expect(r.totalCents).toBe(885);
    expect(r.unassignedCents).toBe(885);
    expect(r.sharesCents).toEqual([0, 0, 0]);
  });

  it('a person with no rows pays 0, also after the first', () => {
    const r = splitAmongPeople({ personCount: 4, rows: [item(101, [MINA, JENNA])], purchaseDiscountCents: 0 });
    expect(r.sharesCents).toEqual([51, 0, 50, 0]);
  });

  it('the order of the people on a row does not matter', () => {
    const rows = [item(199, [JENNA, MIKA]), item(100, [JENNA, MINA, MIKA])];
    const a = splitAmongPeople({ personCount: 3, rows, purchaseDiscountCents: 0 });
    const b = splitAmongPeople({
      personCount: 3,
      rows: rows.map((r) => ({ ...r, people: [...r.people].sort() })),
      purchaseDiscountCents: 0,
    });
    expect(a).toEqual(b);
  });

  it('the first person pays the extra cents of everyone else', () => {
    // Five people share 4 cents: others ⌊0,8⌋ = 0, the first pays all 4.
    const r = splitAmongPeople({ personCount: 5, rows: [item(4, [0, 1, 2, 3, 4])], purchaseDiscountCents: 0 });
    expect(r.sharesCents).toEqual([4, 0, 0, 0, 0]);
  });

  it('the unassigned row is rounded down; the first person pays the cent', () => {
    // 1 cent unassigned with D: U = 1 · 99/100 = 0,99 → 0; Mika 99 · 0,99 = 98,01 → 98.
    const r = splitAmongPeople({ personCount: 2, rows: [item(99, [MIKA]), item(1, [])], purchaseDiscountCents: -1 });
    expect(r.totalCents).toBe(99);
    expect(r.unassignedCents).toBe(0);
    expect(r.sharesCents).toEqual([1, 98]);
  });
});

describe('input errors', () => {
  const run = (input: Partial<PeopleSplitInput>) => () =>
    splitAmongPeople({ personCount: 2, rows: [], purchaseDiscountCents: 0, ...input });

  it('rejects a person count that is not a positive integer', () => {
    for (const personCount of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(run({ personCount }), String(personCount)).toThrow(RangeError);
    }
  });

  it('rejects a person index outside the list or not an integer', () => {
    for (const person of [2, -1, 0.5, Number.NaN]) {
      expect(run({ rows: [item(100, [person])] }), String(person)).toThrow(RangeError);
    }
  });

  it('rejects the same person twice on a row', () => {
    expect(run({ rows: [item(100, [1, 1])] })).toThrow(RangeError);
  });

  it('rejects an unknown row kind and a positive bottle return', () => {
    expect(run({ rows: [{ kind: 'gift' as 'item', amountCents: 100, people: [0] }] })).toThrow(RangeError);
    expect(run({ rows: [bottle(15, [0])] })).toThrow(RangeError);
  });

  it('rejects amounts that are not safe integers', () => {
    expect(run({ rows: [item(1.5, [0])] })).toThrow(RangeError);
    expect(run({ rows: [item(Number.MAX_SAFE_INTEGER + 1, [0])] })).toThrow(RangeError);
  });

  it('applies the discount rules also to unassigned rows', () => {
    expect(run({ rows: [item(100, [])], purchaseDiscountCents: -101 })).toThrow(RangeError);
    expect(run({ rows: [item(100, [])], purchaseDiscountCents: 1 })).toThrow(RangeError);
    expect(run({ rows: [item(100, [])], groupDiscounts: [{ rowIndexes: [0], discountCents: -101 }] })).toThrow(
      RangeError,
    );
    expect(run({ rows: [item(100, [])], purchaseDiscountCents: -100 })().totalCents).toBe(0);
  });

  it('rejects a result outside the safe integer range', () => {
    const big = Number.MAX_SAFE_INTEGER;
    expect(run({ rows: [item(big, [0]), item(big, [1])] })).toThrow(RangeError);
    // T = 0 is in range, but Mika's share 2 · MAX is not.
    const rows = [item(big, [1]), item(big, [1]), bottle(-big, [0]), bottle(-big, [0])];
    expect(run({ rows })).toThrow(RangeError);
  });
});
