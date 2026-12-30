import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  addPerson,
  addRow,
  calculationFromDraft,
  clearSplit,
  deleteRow,
  emptyCalculation,
  markRowChecked,
  removePerson,
  setGroupDiscount,
  setPurchaseDiscount,
  setRowPeople,
  shareAllWithEveryone,
  updateRow,
  type Calculation,
} from './calculation.ts';
import { canConfirm, nextToCheck, rowIssues, summarize } from './summary.ts';
import { draft, draftRow } from './test-helpers.ts';

/** Reorders rows (as a later UI might) to check that groups follow ids, not positions. */
const moveFirstToEnd = (calc: Calculation): Calculation => ({ ...calc, rows: [...calc.rows.slice(1), calc.rows[0]!] });

/**
 * A calculation entered by hand with the given people after "Minä" (person 0); each row
 * is [cents, person indexes, type].
 */
function manual(
  names: string[],
  rows: [number, number[], ('item' | 'bottle-return')?][],
  purchaseDiscountCents = 0,
): Calculation {
  let calc = emptyCalculation();
  for (const name of names) calc = addPerson(calc, name).calc;
  for (const [cents, people, type] of rows) {
    const added = addRow(calc, { name: 'RIVI', totalCents: cents, type });
    calc = setRowPeople(added.calc, added.id, people.map((i) => calc.people[i]!.id));
  }
  return setPurchaseDiscount(calc, purchaseDiscountCents);
}

const shares = (calc: Calculation) => summarize(calc).people!.map((p) => p.cents);

describe('A5 examples through the state (REQUIREMENTS A5)', () => {
  // Version 1 choices as people: Kokonaan = [friend], Puoliksi = [me, friend], Poista = [me].
  const FULL = [1];
  const HALF = [0, 1];
  const NONE = [0];
  it.each<[string, Calculation, number]>([
    ['3,49 Kokonaan + 1,99 Puoliksi', manual(['Kaveri'], [[349, FULL], [199, HALF]]), 448],
    ['1,99 Puoliksi + 2,00 Puoliksi', manual(['Kaveri'], [[199, HALF], [200, HALF]]), 199],
    ['pullonpalautus −0,15 Puoliksi', manual(['Kaveri'], [[-15, HALF, 'bottle-return']]), -8],
    ['5,00 Kokonaan + palautus −1,20 Kokonaan', manual(['Kaveri'], [[500, FULL], [-120, FULL, 'bottle-return']]), 380],
    ['3,33 Kokonaan + 6,67 Poista, alennus −1,00', manual(['Kaveri'], [[333, FULL], [667, NONE]], -100), 299],
  ])('two people: %s', (_label, calc, friend) => {
    const summary = summarize(calc);
    expect(summary.splitProblem).toBeNull();
    expect(summary.people![1]!.cents).toBe(friend);
    expect(summary.people![0]!.cents + friend).toBe(summary.totalCents);
    expect(summary.unassignedCents).toBe(0);
  });

  it('several people: the U0 mockup receipt', () => {
    const calc = manual(
      ['Mika', 'Jenna'],
      [
        [119, [0]],
        [179, [0, 1]],
        [549, [1, 2]],
        [100, [2]],
        [289, [0, 2]],
        [199, []],
        [198, [0, 1, 2]],
        [229, [1]],
        [-40, [0], 'bottle-return'],
      ],
    );
    const summary = summarize(calc);
    expect(summary.totalCents).toBe(1822);
    expect(summary.people).toEqual([
      { personId: 'p1', cents: 379, rowCount: 5 },
      { personId: 'p2', cents: 659, rowCount: 4 },
      { personId: 'p3', cents: 585, rowCount: 4 },
    ]);
    expect(summary.unassignedCents).toBe(199);
    expect(summary.unassignedRowCount).toBe(1);
  });

  it('several people: 1,99 € for Mika and Jenna, the first pays the extra cent', () => {
    expect(shares(manual(['Mika', 'Jenna'], [[199, [1, 2]]]))).toEqual([1, 99, 99]);
  });

  it('several people: 3,33 € Mika + 6,67 € unassigned, discount −1,00 €', () => {
    const summary = summarize(manual(['Mika'], [[333, [1]], [667, []]], -100));
    expect(summary.people!.map((p) => p.cents)).toEqual([1, 299]);
    expect(summary.unassignedCents).toBe(600);
  });
});

describe('summary', () => {
  it('a new receipt: everything is unassigned until it is shared (VR-09a, VR-13)', () => {
    const calc = calculationFromDraft(draft([draftRow({ name: 'A', totalCents: 300 }), draftRow({ name: 'B', totalCents: 150 })]), 'image');
    const summary = summarize(calc);
    expect(summary.people).toEqual([{ personId: calc.people[0]!.id, cents: 0, rowCount: 0 }]);
    expect(summary.unassignedCents).toBe(450);
    expect(summary.unassignedRowCount).toBe(2);
  });

  it('a removed person\'s own rows become unassigned, shared rows go to the rest (VR-12)', () => {
    let calc = manual(['Mika'], [[300, [1]], [200, [0, 1]]]);
    calc = removePerson(calc, 'p2');
    const summary = summarize(calc);
    expect(summary.people).toEqual([{ personId: 'p1', cents: 200, rowCount: 1 }]);
    expect(summary.unassignedCents).toBe(300);
    expect(summary.unassignedRowCount).toBe(1);
  });

  it('shows the difference to the printed total and never changes amounts to match it', () => {
    const calc = calculationFromDraft(draft([draftRow({ name: 'A', totalCents: 300 }), draftRow({ name: 'B', totalCents: 150 })], { printedTotalCents: 500 }), 'image');
    const summary = summarize(calc);
    expect(summary.totalCents).toBe(450);
    expect(summary.differenceCents).toBe(-50);
    expect(calc.rows.map((r) => r.totalCents)).toEqual([300, 150]);
    expect(summarize({ ...calc, printedTotalCents: null }).differenceCents).toBeNull();
  });

  it('includes group discounts in T and allocates them to their rows (A5)', () => {
    let calc = calculationFromDraft(
      draft([draftRow({ name: 'A', totalCents: 300 }), draftRow({ name: 'B', totalCents: 100 })], { groupDiscounts: [{ rowIndexes: [0, 1], discountCents: -40 }] }),
      'image',
    );
    calc = addPerson(calc, 'Mika').calc; // p5
    calc = setRowPeople(calc, 'r1', ['p5']);
    const summary = summarize(calc);
    expect(summary.totalCents).toBe(360);
    expect(summary.people!.map((p) => p.cents)).toEqual([0, 270]); // 300 − 40 × 300/400
    expect(summary.unassignedCents).toBe(90);
  });

  it('reports instead of throwing when the rows cannot be split', () => {
    const summary = summarize(manual([], [[100, [0]]], -200)); // discount larger than the rows
    expect(summary.people).toBeNull();
    expect(summary.unassignedCents).toBeNull();
    expect(summary.splitProblem).toBe('purchase-discount');
    expect(summary.totalCents).toBe(-100);
  });

  it('names a group discount larger than its rows as the problem', () => {
    const calc = calculationFromDraft(
      draft([draftRow({ name: 'A', totalCents: 100 }), draftRow({ name: 'B', totalCents: 50 })], { groupDiscounts: [{ rowIndexes: [0, 1], discountCents: -40 }] }),
      'image',
    );
    expect(summarize(setGroupDiscount(calc, 'g3', -200)).splitProblem).toBe('group-discount');
  });

  it('keeps a group discount on the right rows after rows before them are deleted or added', () => {
    let calc = calculationFromDraft(
      draft([draftRow({ name: 'A', totalCents: 500 }), draftRow({ name: 'B', totalCents: 300 }), draftRow({ name: 'C', totalCents: 100 })], {
        groupDiscounts: [{ rowIndexes: [1, 2], discountCents: -40 }],
      }),
      'image',
    );
    calc = addPerson(calc, 'Mika').calc; // p6
    calc = setRowPeople(calc, 'r2', ['p6']);
    calc = deleteRow(calc, 'r1');
    calc = addRow(calc, { name: 'D', totalCents: 70 }).calc;
    calc = moveFirstToEnd(calc);
    // Only B is Mika's: 300 − 40 × 300/400 = 270.
    expect(summarize(calc).people![1]!.cents).toBe(270);
    expect(summarize(calc).totalCents).toBe(430);
  });

  it('lists rows to check (VR-08)', () => {
    const calc = calculationFromDraft(
      draft([
        draftRow({ name: 'EPÄVARMA', totalCents: 100, flags: ['low-confidence'] }),
        draftRow({ name: 'RISTIRIITA', quantity: 3, unit: 'pcs', unitPriceCents: 50, totalCents: 100 }),
        draftRow({ name: '', totalCents: 100 }),
        draftRow({ name: 'KUNNOSSA', totalCents: 100 }),
      ]),
      'image',
    );
    expect(calc.rows.map(rowIssues)).toEqual([['unchecked'], ['quantity-mismatch'], ['no-name'], []]);
    expect(summarize(calc).rowsWithIssues).toBe(3);
    // Editing does not hide a mismatch the user introduces.
    const edited = updateRow(calc, 'r4', { quantity: 2, unitPriceCents: 60 });
    expect(rowIssues(edited.rows[3]!)).toEqual(['quantity-mismatch']);
    // The user can say that a row is right as it is, but a missing name has to be typed.
    expect(calc.rows.map(canConfirm)).toEqual([true, true, false, false]);
    expect(rowIssues(markRowChecked(edited, 'r4').rows[3]!)).toEqual([]);
    expect(rowIssues(markRowChecked(calc, 'r3').rows[2]!)).toEqual(['no-name']);
  });
});

describe('going through the rows to check (VR-08)', () => {
  // r2 and r4 to check, r1 and r3 fine.
  const calc = calculationFromDraft(
    draft([[], ['low-confidence'], [], ['low-confidence']].map((flags, i) => draftRow({ name: `RIVI ${i + 1}`, totalCents: 100, flags: flags as 'low-confidence'[] }))),
    'image',
  );
  const next = (rows: Calculation, after: string | null) => nextToCheck(rows.rows, after)?.id ?? null;

  it('starts from the first, goes on in order and round to the start', () => {
    expect(next(calc, null)).toBe('r2');
    expect(next(calc, 'r2')).toBe('r4');
    expect(next(calc, 'r3')).toBe('r4');
    expect(next(calc, 'r4')).toBe('r2');
  });

  it('gives the same row only when it is the last one left, and none when all are checked', () => {
    const one = markRowChecked(calc, 'r2');
    expect(next(one, 'r2')).toBe('r4');
    expect(next(one, 'r4')).toBe('r4');
    expect(next(markRowChecked(one, 'r4'), 'r4')).toBeNull();
  });
});

describe('A5 properties through the state', () => {
  const peopleArb = fc.nat({ max: 63 }); // bit mask over up to 6 people
  const calcArb = fc
    .record({
      personCount: fc.integer({ min: 1, max: 6 }),
      rows: fc.array(fc.tuple(fc.integer({ min: 1, max: 20_000 }), peopleArb), { minLength: 1, maxLength: 15 }),
      returns: fc.array(fc.tuple(fc.integer({ min: -500, max: 0 }), peopleArb), { maxLength: 3 }),
      discountShare: fc.integer({ min: 0, max: 50 }),
      groupSize: fc.integer({ min: 0, max: 4 }),
      groupShare: fc.integer({ min: 0, max: 50 }),
    })
    .map(({ personCount, rows, returns, discountShare, groupSize, groupShare }) => {
      const pick = (mask: number) => Array.from({ length: personCount }, (_, i) => i).filter((i) => (mask >> i) & 1);
      const items = rows.reduce((sum, [cents]) => sum + cents, 0);
      const calc = manual(
        Array.from({ length: personCount - 1 }, (_, i) => `H${i + 1}`),
        [
          ...rows.map(([c, m]): [number, number[]] => [c, pick(m)]),
          ...returns.map(([c, m]): [number, number[], 'bottle-return'] => [c, pick(m), 'bottle-return']),
        ],
        -Math.floor((items * discountShare) / 100),
      );
      // A group discount over the first rows, at most half of their sum (so D still fits).
      const members = calc.rows.slice(0, Math.min(groupSize, rows.length));
      if (members.length === 0) return calc;
      const memberSum = members.reduce((sum, r) => sum + r.totalCents, 0);
      const groupCents = -Math.floor((memberSum * groupShare) / 100);
      return { ...calc, groupDiscounts: [{ id: 'g999', rowIds: members.map((r) => r.id), discountCents: groupCents }], nextId: 1000 };
    });

  it('the shares and Jakamatta add up to T; the counts match the rows', () => {
    fc.assert(
      fc.property(calcArb, (calc) => {
        const summary = summarize(calc);
        expect(summary.people).not.toBeNull();
        expect(summary.people!.reduce((sum, p) => sum + p.cents, 0) + summary.unassignedCents!).toBe(summary.totalCents);
        expect(summary.unassignedRowCount).toBe(calc.rows.filter((r) => r.people.length === 0).length);
        expect(summary.people!.map((p) => p.personId)).toEqual(calc.people.map((p) => p.id));
      }),
    );
  });

  it('Jaa kaikki kaikille tasan: everyone but the first pays ⌊T/n⌋; Tyhjennä jako: Jakamatta = T', () => {
    fc.assert(
      fc.property(calcArb, (calc) => {
        const n = calc.people.length;
        const all = summarize(shareAllWithEveryone(calc));
        const each = Math.floor(all.totalCents / n);
        expect(all.people!.slice(1).every((p) => p.cents === each)).toBe(true);
        expect(all.unassignedCents).toBe(0);
        const cleared = summarize(clearSplit(calc));
        expect(cleared.unassignedCents).toBe(cleared.totalCents);
        expect(cleared.people!.every((p) => p.cents === 0 && p.rowCount === 0)).toBe(true);
      }),
    );
  });
});
