/** Property tests for the split among people (REQUIREMENTS A5, "Pakolliset ominaisuustestit"). */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  splitAmongPeople,
  type Fraction,
  type PeopleSplitInput,
  type PeopleSplitRow,
  type SplitGroupDiscount,
} from './split-people.ts';

/** Fixed seed for reproducibility; fast-check also prints the seed and path on failure. */
const SEED = 20261223;
const params = { seed: SEED, numRuns: 500 };
const MAX_ROW = 160_000;
const MAX_PEOPLE = 6;

/** A row with a bit mask of its people; the mask is cut to the person count later. */
type RawRow = { kind: 'item' | 'bottle-return'; amountCents: number; mask: number };

const itemRow: fc.Arbitrary<RawRow> = fc.record({
  kind: fc.constant('item' as const),
  amountCents: fc.oneof(
    { weight: 8, arbitrary: fc.integer({ min: 0, max: MAX_ROW }) },
    { weight: 1, arbitrary: fc.integer({ min: -MAX_ROW, max: 0 }) },
    { weight: 1, arbitrary: fc.integer({ min: 0, max: 5 }) },
  ),
  mask: fc.nat({ max: (1 << MAX_PEOPLE) - 1 }),
});
const bottleRow: fc.Arbitrary<RawRow> = fc.record({
  kind: fc.constant('bottle-return' as const),
  amountCents: fc.oneof(
    { weight: 4, arbitrary: fc.integer({ min: -50, max: 0 }) },
    { weight: 1, arbitrary: fc.integer({ min: -MAX_ROW, max: 0 }) },
  ),
  mask: fc.nat({ max: (1 << MAX_PEOPLE) - 1 }),
});

const peopleOf = (mask: number, personCount: number): number[] =>
  Array.from({ length: personCount }, (_, p) => p).filter((p) => (mask >> p) & 1);

/**
 * A valid input: 1–6 people, rows with random people (also none), group labels
 * 0..3 (0 = no group; groups with a non-positive sum are dropped) and a purchase
 * discount within [−B, 0] when B > 0.
 */
const inputArb: fc.Arbitrary<PeopleSplitInput> = fc
  .tuple(
    fc.integer({ min: 1, max: MAX_PEOPLE }),
    fc.array(
      fc.tuple(fc.oneof({ weight: 3, arbitrary: itemRow }, { weight: 1, arbitrary: bottleRow }), fc.integer({ min: 0, max: 3 })),
      { minLength: 0, maxLength: 40 },
    ),
  )
  .chain(([personCount, pairs]) => {
    const rows: PeopleSplitRow[] = pairs.map(([r]) => ({
      kind: r.kind,
      amountCents: r.amountCents,
      people: peopleOf(r.mask, personCount),
    }));
    const members = new Map<number, number[]>();
    pairs.forEach(([r, label], i) => {
      if (r.kind === 'item' && label > 0) members.set(label, [...(members.get(label) ?? []), i]);
    });
    const groups = [...members.values()]
      .map((idx) => ({ idx, sum: idx.reduce((s, i) => s + rows[i]!.amountCents, 0) }))
      .filter((g) => g.sum > 0);
    return fc.tuple(...groups.map((g) => fc.integer({ min: -g.sum, max: 0 })), fc.nat()).chain((rest) => {
      const gs = rest.slice(0, groups.length) as number[];
      const groupDiscounts: SplitGroupDiscount[] = groups.map((g, k) => ({ rowIndexes: g.idx, discountCents: gs[k]! }));
      const B = rows.reduce((s, r) => (r.kind === 'item' ? s + r.amountCents : s), 0) + gs.reduce((s, g) => s + g, 0);
      const discount =
        B > 0
          ? fc.oneof({ weight: 1, arbitrary: fc.constant(0) }, { weight: 2, arbitrary: fc.integer({ min: -B, max: 0 }) })
          : fc.constant(0);
      return discount.map((purchaseDiscountCents): PeopleSplitInput => ({
        personCount,
        rows,
        groupDiscounts,
        purchaseDiscountCents,
      }));
    });
  });

/** Exact rationals on bigint (normalised, denominator > 0), independent of rational.ts. */
type Q = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
};
const q = (n: bigint, d: bigint = 1n): Q => {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
};
const qAdd = (x: Q, y: Q): Q => q(x.n * y.d + y.n * x.d, x.d * y.d);
const qMul = (x: Q, y: Q): Q => q(x.n * y.n, x.d * y.d);
/** ⌊x⌋ towards −∞. */
const qFloor = (x: Q): bigint => {
  const t = x.n / x.d;
  return x.n % x.d !== 0n && x.n < 0n ? t - 1n : t;
};
const same = (f: Fraction, x: Q) => f.denominator > 0n && f.numerator * x.d === x.n * f.denominator;

/**
 * Oracle written straight from A5, row by row: eᵢ = aᵢ + G·aᵢ/A, dᵢ = D·eᵢ/B for
 * items (0 for bottle returns), Fₚ = Σ (eᵢ + dᵢ)/nᵢ over p's rows, U = Σ over the
 * unassigned rows, T = Σ aᵢ + Σ G + D.
 */
function oracle(input: PeopleSplitInput): { total: bigint; f: Q[]; u: Q } {
  const rows = input.rows;
  const D = BigInt(input.purchaseDiscountCents);
  const e: Q[] = rows.map((r) => q(BigInt(r.amountCents)));
  let total = D;
  for (const r of rows) total += BigInt(r.amountCents);
  for (const g of input.groupDiscounts ?? []) {
    const G = BigInt(g.discountCents);
    const A = g.rowIndexes.reduce((s, i) => s + BigInt(rows[i]!.amountCents), 0n);
    total += G;
    for (const i of g.rowIndexes) e[i] = qAdd(e[i]!, q(G * BigInt(rows[i]!.amountCents), A));
  }
  let B = q(0n);
  rows.forEach((r, i) => {
    if (r.kind === 'item') B = qAdd(B, e[i]!);
  });
  const f: Q[] = Array.from({ length: input.personCount }, () => q(0n));
  let u = q(0n);
  rows.forEach((r, i) => {
    let v = e[i]!;
    if (r.kind === 'item' && D !== 0n) v = qAdd(v, qMul(q(D), q(v.n * B.d, v.d * B.n)));
    if (r.people.length === 0) u = qAdd(u, v);
    for (const p of r.people) f[p] = qAdd(f[p]!, q(v.n, v.d * BigInt(r.people.length)));
  });
  return { total, f, u };
}

const withPeople = (input: PeopleSplitInput, people: (row: PeopleSplitRow) => number[]): PeopleSplitInput => ({
  ...input,
  rows: input.rows.map((r) => ({ ...r, people: people(r) })),
});
const everyone = (n: number) => Array.from({ length: n }, (_, p) => p);

describe(`split among people: properties (seed ${SEED})`, () => {
  it('generator covers several people, shared, unassigned and grouped rows and discounts', () => {
    const samples = fc.sample(inputArb, { seed: SEED, numRuns: 300 });
    expect(samples.some((s) => s.personCount >= 3)).toBe(true);
    expect(samples.some((s) => s.rows.some((r) => r.people.length >= 3))).toBe(true);
    expect(samples.some((s) => s.rows.some((r) => r.people.length === 0))).toBe(true);
    expect(samples.some((s) => (s.groupDiscounts?.length ?? 0) > 0)).toBe(true);
    expect(samples.some((s) => s.purchaseDiscountCents < 0)).toBe(true);
  });

  it('T, every exact share and U equal the independent oracle', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = splitAmongPeople(input);
        const o = oracle(input);
        return (
          BigInt(r.totalCents) === o.total &&
          r.exactSharesCents.length === input.personCount &&
          r.exactSharesCents.every((f, p) => same(f, o.f[p]!)) &&
          same(r.unassignedExactCents, o.u)
        );
      }),
      params,
    );
  });

  it('the shares and the unassigned row add up to T', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = splitAmongPeople(input);
        return r.sharesCents.reduce((s, x) => s + x, 0) + r.unassignedCents === r.totalCents;
      }),
      params,
    );
  });

  it('everyone but the first pays ⌊Fₚ⌋, the unassigned row is ⌊U⌋ (Fₚ − 1 < share ≤ Fₚ)', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = splitAmongPeople(input);
        const o = oracle(input);
        return (
          r.sharesCents.every((share, p) => p === 0 || BigInt(share) === qFloor(o.f[p]!)) &&
          BigInt(r.unassignedCents) === qFloor(o.u)
        );
      }),
      params,
    );
  });

  it('the first pays the extra cents: 0 ≤ share − F₀ < number of people', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = splitAmongPeople(input);
        const f = r.exactSharesCents[0]!;
        const over = BigInt(r.sharesCents[0]!) * f.denominator - f.numerator; // (share − F₀)·den
        return over >= 0n && over < BigInt(input.personCount) * f.denominator;
      }),
      params,
    );
  });

  it('without discounts U is a whole number of cents', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = splitAmongPeople({ ...input, groupDiscounts: [], purchaseDiscountCents: 0 });
        const u = r.unassignedExactCents;
        return u.numerator === BigInt(r.unassignedCents) * u.denominator;
      }),
      params,
    );
  });

  it('nothing assigned: the unassigned row is T and everyone pays 0', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = splitAmongPeople(withPeople(input, () => []));
        return r.unassignedCents === r.totalCents && r.sharesCents.every((x) => x === 0);
      }),
      params,
    );
  });

  it('all rows for one person: they pay T, the others 0', () => {
    fc.assert(
      fc.property(inputArb, fc.nat(), (input, k) => {
        const who = k % input.personCount;
        const r = splitAmongPeople(withPeople(input, () => [who]));
        return (
          r.unassignedCents === 0 && r.sharesCents.every((x, p) => x === (p === who ? r.totalCents : 0))
        );
      }),
      params,
    );
  });

  it('all rows for all n: everyone but the first pays ⌊T/n⌋', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const n = input.personCount;
        const r = splitAmongPeople(withPeople(input, () => everyone(n)));
        const each = qFloor(q(BigInt(r.totalCents), BigInt(n)));
        return (
          r.unassignedCents === 0 &&
          r.sharesCents.every((x, p) => p === 0 || BigInt(x) === each) &&
          BigInt(r.sharesCents[0]!) === BigInt(r.totalCents) - BigInt(n - 1) * each
        );
      }),
      params,
    );
  });

  it('two people give the version 1 result: friend = ⌊Σ Kokonaan + ½ Σ Puoliksi⌋', () => {
    // Version 1 as A5 states it, without the people rule: Kokonaan = [friend], Puoliksi = [me, friend], Poista = [me].
    const choices = [[1], [0, 1], [0]] as const;
    const weights = [q(1n), q(1n, 2n), q(0n)];
    fc.assert(
      fc.property(inputArb, fc.array(fc.nat({ max: 2 }), { minLength: 40, maxLength: 40 }), (base, picks) => {
        const input = { ...withPeople(base, () => []), personCount: 2 };
        input.rows = input.rows.map((row, i) => ({ ...row, people: [...choices[picks[i]!]!] }));
        // Row values from the oracle with everything given to the friend alone.
        const values = input.rows.map((_, i) => {
          const single = { ...input, rows: input.rows.map((row, j) => ({ ...row, people: j === i ? [1] : [] })) };
          return oracle(single).f[1]!;
        });
        const f = values.reduce((sum, v, i) => qAdd(sum, qMul(weights[picks[i]!]!, v)), q(0n));
        const r = splitAmongPeople(input);
        const friend = qFloor(f);
        return (
          r.unassignedCents === 0 &&
          BigInt(r.sharesCents[1]!) === friend &&
          BigInt(r.sharesCents[0]!) === BigInt(r.totalCents) - friend
        );
      }),
      { ...params, numRuns: 200 },
    );
  });

  it('row order and the order of people on a row do not change the result', () => {
    fc.assert(
      fc.property(inputArb, fc.infiniteStream(fc.nat()), (input, stream) => {
        const next = stream[Symbol.iterator]();
        const shuffle = <T>(items: T[]): T[] => {
          for (let i = items.length - 1; i > 0; i--) {
            const j = next.next().value! % (i + 1);
            [items[i], items[j]] = [items[j]!, items[i]!];
          }
          return items;
        };
        // Shuffle the rows and remap the group discounts' row indexes to match.
        const order = shuffle(input.rows.map((_, i) => i));
        const position = new Map(order.map((from, to) => [from, to]));
        const shuffled: PeopleSplitInput = {
          ...input,
          rows: order.map((i) => ({ ...input.rows[i]!, people: shuffle([...input.rows[i]!.people]) })),
          groupDiscounts: input.groupDiscounts?.map((g) => ({
            ...g,
            rowIndexes: g.rowIndexes.map((i) => position.get(i)!),
          })),
        };
        const a = splitAmongPeople(input);
        const b = splitAmongPeople(shuffled);
        return (
          a.totalCents === b.totalCents &&
          a.unassignedCents === b.unassignedCents &&
          a.sharesCents.every((x, p) => x === b.sharesCents[p])
        );
      }),
      params,
    );
  });

  it('a person added at the end with no rows changes nothing and pays 0', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const a = splitAmongPeople(input);
        const b = splitAmongPeople({ ...input, personCount: input.personCount + 1 });
        return (
          b.sharesCents.at(-1) === 0 &&
          a.unassignedCents === b.unassignedCents &&
          a.sharesCents.every((x, p) => x === b.sharesCents[p])
        );
      }),
      params,
    );
  });

  it('large totals up to ±10 000 000 cents stay exact', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -10_000_000, max: 10_000_000 }),
        fc.integer({ min: 1, max: MAX_PEOPLE }),
        (a, n) => {
          const rows: PeopleSplitRow[] = [{ kind: 'item', amountCents: a, people: everyone(n) }];
          const r = splitAmongPeople({ personCount: n, rows, purchaseDiscountCents: 0 });
          const each = Math.floor(a / n);
          return r.sharesCents.every((x, p) => x === (p === 0 ? a - (n - 1) * each : each));
        },
      ),
      params,
    );
  });
});
