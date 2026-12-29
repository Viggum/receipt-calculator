import { describe, expect, it } from 'vitest';
import {
  addPerson,
  addRow,
  calculationFromDraft,
  clearSplit,
  deleteGroupDiscount,
  deleteRow,
  emptyCalculation,
  markRowChecked,
  MAX_PEOPLE,
  MAX_PERSON_NAME_LENGTH,
  PERSON_COLORS,
  removePerson,
  renamePerson,
  setGroupDiscount,
  setPrintedTotal,
  setPurchaseDiscount,
  setRowPeople,
  shareAllWithEveryone,
  togglePersonOnRow,
  updateRow,
  withPeopleOf,
} from './calculation.ts';
import { parseStoredCalculation } from '../storage/calculation-store.ts';
import { draft, draftRow } from './test-helpers.ts';

const NOW = new Date('2026-12-03T12:00:00Z');

function sample() {
  return calculationFromDraft(
    draft(
      [
        draftRow({ name: 'OMENAMEHU', totalCents: 249, flags: ['low-confidence'], confidence: 0.5 }),
        draftRow({ name: 'KAURAKEKSI', totalCents: 180 }),
        draftRow({ name: 'NAPPULA', quantity: 2, unit: 'pcs', unitPriceCents: 75, totalCents: 150 }),
        draftRow({ type: 'bottle-return', name: 'PULLOPALAUTUS', totalCents: -40 }),
      ],
      { groupDiscounts: [{ rowIndexes: [0, 1], discountCents: -29 }], purchaseDiscountCents: -10, printedTotalCents: 500, chain: 'Testikauppa' },
    ),
    'image',
    NOW,
  );
}

describe('calculationFromDraft', () => {
  it('takes the rows as recognised, all unassigned, with stable ids and the recognition flags', () => {
    const calc = sample();
    expect(calc.createdAt).toBe(NOW.toISOString());
    expect(calc.rows.map((r) => [r.id, r.name, r.totalCents, r.people, r.checked])).toEqual([
      ['r1', 'OMENAMEHU', 249, [], false],
      ['r2', 'KAURAKEKSI', 180, [], false],
      ['r3', 'NAPPULA', 150, [], false],
      ['r4', 'PULLOPALAUTUS', -40, [], false],
    ]);
    expect(calc.rows[0]!.recognitionFlags).toEqual(['low-confidence']);
    expect(calc.groupDiscounts).toEqual([{ id: 'g5', rowIds: ['r1', 'r2'], discountCents: -29 }]);
    expect(calc.purchaseDiscountCents).toBe(-10);
    expect(calc.people).toEqual([{ id: 'p6', name: 'Minä', color: 0 }]);
    expect(calc.nextId).toBe(7);
  });

  it('keeps no recognition internals (boxes, confidence)', () => {
    const row = sample().rows[0]!;
    expect(row).not.toHaveProperty('sourceBoxes');
    expect(row).not.toHaveProperty('confidence');
  });

  it('drops the recognised total difference, which goes stale once rows are corrected', () => {
    const calc = calculationFromDraft(draft([draftRow({ name: 'A', totalCents: 1 })], { warnings: ['total-difference:-5', 'total-not-found'] }), 'image');
    expect(calc.warnings).toEqual(['total-not-found']);
  });

  it('keeps each row in at most one group discount, once', () => {
    const rows = [draftRow({ name: 'A', totalCents: 100 }), draftRow({ name: 'B', totalCents: 100 })];
    const calc = calculationFromDraft(
      draft(rows, {
        groupDiscounts: [
          { rowIndexes: [0, 0], discountCents: -10 },
          { rowIndexes: [0, 1], discountCents: -20 },
          { rowIndexes: [0], discountCents: -30 },
        ],
      }),
      'image',
    );
    expect(calc.groupDiscounts.map((g) => [g.id, g.rowIds])).toEqual([
      ['g3', ['r1']],
      ['g4', ['r2']],
    ]);
  });

  it('rejects impossible input from recognition', () => {
    expect(() => calculationFromDraft(draft([draftRow({ name: 'X', totalCents: 1.5 })]), 'image')).toThrow(RangeError);
    expect(() => calculationFromDraft(draft([], { purchaseDiscountCents: 5 }), 'image')).toThrow(RangeError);
  });
});

describe('editing (VR-06, VR-07)', () => {
  it('updates a row, never recomputing its total', () => {
    const before = sample();
    const after = updateRow(before, 'r3', { quantity: 3 });
    const row = after.rows[2]!;
    expect(row.quantity).toBe(3);
    expect(row.totalCents).toBe(150); // not changed to 3 × 75
    expect(row.checked).toBe(false); // 3 × 75 does not match: still to be checked (TV-09)
    expect(updateRow(before, 'r3', { name: 'UUSI' }).rows[2]!.checked).toBe(true);
    expect(before.rows[2]!.quantity).toBe(2); // the old state is untouched
  });

  it('clears recognition flags when the row is edited or checked', () => {
    expect(updateRow(sample(), 'r1', { name: 'OMENAMEHU 1L' }).rows[0]!.recognitionFlags).toEqual([]);
    expect(markRowChecked(sample(), 'r1').rows[0]).toMatchObject({ recognitionFlags: [], checked: true, totalCents: 249 });
  });

  it('rejects invalid values', () => {
    const calc = sample();
    expect(() => updateRow(calc, 'r1', { totalCents: 2.5 })).toThrow(RangeError);
    expect(() => updateRow(calc, 'r1', { discountCents: 10 })).toThrow(RangeError);
    expect(() => updateRow(calc, 'r1', { depositCents: -10 })).toThrow(RangeError);
    expect(() => updateRow(calc, 'r1', { quantity: 0 })).toThrow(RangeError);
    expect(() => updateRow(calc, 'r4', { totalCents: 40 })).toThrow(RangeError); // bottle return must be ≤ 0
    expect(() => updateRow(calc, 'r9', { name: 'x' })).toThrow(RangeError);
  });

  it('deletes a row and removes it from its group discount; an empty group is dropped', () => {
    const one = deleteRow(sample(), 'r1');
    expect(one.rows.map((r) => r.id)).toEqual(['r2', 'r3', 'r4']);
    expect(one.groupDiscounts).toEqual([{ id: 'g5', rowIds: ['r2'], discountCents: -29 }]);
    expect(deleteRow(one, 'r2').groupDiscounts).toEqual([]);
  });

  it('drops a row from its group when it becomes a bottle return', () => {
    expect(updateRow(sample(), 'r1', { type: 'bottle-return', totalCents: -10 }).groupDiscounts[0]!.rowIds).toEqual(['r2']);
  });

  it('adds a row at the end or after a given row, with a new id', () => {
    const { calc, id } = addRow(sample(), { name: 'LISÄTTY', totalCents: 99 });
    expect(id).toBe('r7');
    expect(calc.rows.at(-1)).toMatchObject({ id: 'r7', name: 'LISÄTTY', totalCents: 99, added: true, checked: true, people: [] });
    const second = addRow(calc, { name: 'TOINEN', totalCents: 10 }, 'r1');
    expect(second.calc.rows.map((r) => r.id)).toEqual(['r1', 'r8', 'r2', 'r3', 'r4', 'r7']);
    expect(() => addRow(calc, { name: 'X', totalCents: 1 }, 'r99')).toThrow(RangeError);
  });

  it('edits the purchase discount, group discounts and printed total', () => {
    let calc = setPurchaseDiscount(sample(), -50);
    expect(calc.purchaseDiscountCents).toBe(-50);
    expect(() => setPurchaseDiscount(calc, 1)).toThrow(RangeError);
    calc = setGroupDiscount(calc, 'g5', -30);
    expect(calc.groupDiscounts[0]!.discountCents).toBe(-30);
    expect(() => setGroupDiscount(calc, 'g5', 30)).toThrow(RangeError);
    expect(deleteGroupDiscount(calc, 'g5').groupDiscounts).toEqual([]);
    expect(setPrintedTotal(calc, null).printedTotalCents).toBeNull();
    expect(setPrintedTotal(calc, 777).printedTotalCents).toBe(777);
  });
});

describe('people (VR-09)', () => {
  it('starts with one person "Minä", the first colour', () => {
    expect(sample().people).toEqual([{ id: 'p6', name: 'Minä', color: 0 }]);
    expect(emptyCalculation().people).toEqual([{ id: 'p1', name: 'Minä', color: 0 }]);
  });

  it('adds people at the end with new ids and the next free colour', () => {
    let calc = sample();
    const mika = addPerson(calc, '  Mika ');
    expect(mika.id).toBe('p7');
    calc = addPerson(mika.calc, 'Jenna').calc;
    expect(calc.people).toEqual([
      { id: 'p6', name: 'Minä', color: 0 },
      { id: 'p7', name: 'Mika', color: 1 },
      { id: 'p8', name: 'Jenna', color: 2 },
    ]);
    expect(calc.nextId).toBe(9);
    // A removed person's colour is free again; the others keep theirs.
    calc = addPerson(removePerson(calc, 'p7'), 'Sami').calc;
    expect(calc.people.map((p) => [p.name, p.color])).toEqual([
      ['Minä', 0],
      ['Jenna', 2],
      ['Sami', 1],
    ]);
  });

  it('repeats the colours in turn when all are taken', () => {
    let calc = emptyCalculation();
    for (let i = 1; i < PERSON_COLORS + 2; i++) calc = addPerson(calc, `H${i}`).calc;
    expect(calc.people.map((p) => p.color)).toEqual([0, 1, 2, 3, 4, 5, 0, 1]);
  });

  it('rejects an empty, too long or already used name (case and spaces ignored)', () => {
    const calc = addPerson(emptyCalculation(), 'Mika').calc;
    expect(() => addPerson(calc, '   ')).toThrow(RangeError);
    expect(() => addPerson(calc, 'x'.repeat(MAX_PERSON_NAME_LENGTH + 1))).toThrow(RangeError);
    expect(addPerson(calc, 'ä'.repeat(MAX_PERSON_NAME_LENGTH)).calc.people).toHaveLength(3);
    expect(() => addPerson(calc, ' MIKA')).toThrow(RangeError);
    expect(() => addPerson(calc, 'minä')).toThrow(RangeError);
    expect(() => addPerson(calc, 'Mina\u0308')).toThrow(RangeError); // decomposed "ä"
  });

  it('keeps names in Unicode NFC', () => {
    const name = addPerson(emptyCalculation(), ' Jo\u0308rn ').calc.people[1]!.name;
    expect(name).toBe('J\u00f6rn');
    expect(name).toHaveLength(4);
  });

  it(`allows at most ${MAX_PEOPLE} people`, () => {
    let calc = emptyCalculation();
    for (let i = 1; i < MAX_PEOPLE; i++) calc = addPerson(calc, `H${i}`).calc;
    expect(calc.people).toHaveLength(MAX_PEOPLE);
    expect(() => addPerson(calc, 'Liikaa')).toThrow(RangeError);
  });

  it('renames a person; the same name changes nothing, another person\'s name is refused', () => {
    let calc = addPerson(emptyCalculation(), 'Mika').calc;
    calc = renamePerson(calc, 'p1', ' Vikke ');
    expect(calc.people[0]!.name).toBe('Vikke');
    expect(renamePerson(calc, 'p1', 'Vikke')).toBe(calc);
    expect(renamePerson(calc, 'p2', 'MIKA').people[1]!.name).toBe('MIKA'); // own name in other case is fine
    expect(() => renamePerson(calc, 'p2', 'vikke')).toThrow(RangeError);
    expect(() => renamePerson(calc, 'p9', 'X')).toThrow(RangeError);
  });

  it('removes a person from the list and from their rows; the last person stays (VR-12)', () => {
    let calc = addPerson(sample(), 'Mika').calc;
    calc = setRowPeople(calc, 'r1', ['p6', 'p7']);
    calc = setRowPeople(calc, 'r2', ['p7']);
    const removed = removePerson(calc, 'p7');
    expect(removed.people.map((p) => p.id)).toEqual(['p6']);
    expect(removed.rows.map((r) => r.people)).toEqual([['p6'], [], [], []]);
    expect(() => removePerson(removed, 'p6')).toThrow(RangeError);
    expect(() => removePerson(calc, 'p9')).toThrow(RangeError);
  });

  it('removing the first makes the next one first', () => {
    const calc = addPerson(emptyCalculation(), 'Mika').calc;
    expect(removePerson(calc, 'p1').people.map((p) => p.name)).toEqual(['Mika']);
  });
});

describe('choosing people for rows (VR-09a)', () => {
  function three() {
    let calc = addPerson(sample(), 'Mika').calc; // p7
    calc = addPerson(calc, 'Jenna').calc; // p8
    return calc;
  }

  it('sets the people of a row in the order of the people list', () => {
    const calc = setRowPeople(three(), 'r1', ['p8', 'p6']);
    expect(calc.rows[0]!.people).toEqual(['p6', 'p8']);
    expect(setRowPeople(calc, 'r1', ['p6', 'p8'])).toBe(calc); // no change, same object
    expect(setRowPeople(calc, 'r1', []).rows[0]!.people).toEqual([]);
  });

  it('rejects an unknown row or person and a person chosen twice', () => {
    const calc = three();
    expect(() => setRowPeople(calc, 'r9', ['p6'])).toThrow(RangeError);
    expect(() => setRowPeople(calc, 'r1', ['p9'])).toThrow(RangeError);
    expect(() => setRowPeople(calc, 'r1', ['p6', 'p6'])).toThrow(RangeError);
    expect(() => togglePersonOnRow(calc, 'r1', 'p9')).toThrow(RangeError);
  });

  it('toggles one person on a row (selection mode and Kenelle)', () => {
    let calc = togglePersonOnRow(three(), 'r2', 'p8');
    calc = togglePersonOnRow(calc, 'r2', 'p6');
    expect(calc.rows[1]!.people).toEqual(['p6', 'p8']);
    calc = togglePersonOnRow(calc, 'r2', 'p8');
    expect(calc.rows[1]!.people).toEqual(['p6']);
  });

  it('bottle returns are chosen like items', () => {
    expect(togglePersonOnRow(three(), 'r4', 'p7').rows[3]!.people).toEqual(['p7']);
  });
});

describe('quick actions (VR-10, VR-11)', () => {
  it('share all with everyone and clear the split, keeping corrections and added rows', () => {
    let calc = addPerson(sample(), 'Mika').calc;
    calc = updateRow(calc, 'r2', { name: 'KORJATTU' });
    calc = addRow(calc, { name: 'LISÄTTY', totalCents: 99 }).calc;
    calc = setRowPeople(calc, 'r1', ['p7']);
    const all = shareAllWithEveryone(calc);
    expect(all.rows.every((r) => r.people.join() === 'p6,p7')).toBe(true);
    expect(all.rows.map((r) => r.name)).toEqual(calc.rows.map((r) => r.name));
    expect(all.rows.map((r) => r.totalCents)).toEqual(calc.rows.map((r) => r.totalCents));
    expect(all.people).toBe(calc.people);
    const cleared = clearSplit(all);
    expect(cleared.rows.every((r) => r.people.length === 0)).toBe(true);
    expect(cleared.rows[1]!.name).toBe('KORJATTU');
    expect(cleared.rows.at(-1)!.name).toBe('LISÄTTY');
    // No change: the same object, so history and storage see nothing.
    expect(shareAllWithEveryone(all)).toBe(all);
    expect(clearSplit(cleared)).toBe(cleared);
    const empty = emptyCalculation();
    expect(clearSplit(empty)).toBe(empty);
  });
});

it('starts an empty calculation for manual entry', () => {
  expect(emptyCalculation(NOW)).toMatchObject({ source: 'manual', rows: [], nextId: 2, createdAt: NOW.toISOString() });
});

describe('reading the receipt again (VR-03, user decision 23.12.2026)', () => {
  function previous() {
    // Ids reach past the new reading's, so a collision would show.
    let calc = sample();
    for (let i = 0; i < 6; i++) calc = addRow(calc, { type: 'item', name: `LISÄ ${i}`, totalCents: 100 }).calc;
    calc = addPerson(calc, 'Mika').calc;
    calc = addPerson(calc, 'Sanna').calc;
    calc = renamePerson(calc, calc.people[0]!.id, 'Aino');
    return shareAllWithEveryone(calc);
  }
  const reread = () => calculationFromDraft(draft([draftRow({ name: 'UUSI', totalCents: 300 }), draftRow({ name: 'TOINEN', totalCents: 120 })]), 'image', NOW);

  it('keeps the people with their names and colours; the new rows are unassigned', () => {
    const old = previous();
    const calc = withPeopleOf(reread(), old);
    expect(calc.people).toEqual(old.people);
    expect(calc.rows.map((r) => r.name)).toEqual(['UUSI', 'TOINEN']);
    expect(calc.rows.every((r) => r.people.length === 0)).toBe(true);
  });

  it('new ids do not collide with the kept people', () => {
    const old = previous();
    let calc = withPeopleOf(reread(), old);
    const added = addPerson(calc, 'Uusi');
    calc = addRow(added.calc, { type: 'item', name: 'X', totalCents: 1 }).calc;
    const ids = [...calc.people.map((p) => p.id), ...calc.rows.map((r) => r.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(old.people.map((p) => p.id)).not.toContain(added.id);
  });

  it('is accepted by the storage check', () => {
    const calc = withPeopleOf(reread(), previous());
    const raw = JSON.stringify({ format: 'receipt-calculator-calculation', version: 2, calculation: calc });
    expect(parseStoredCalculation(raw, NOW)).toEqual(calc);
  });

  it('leaves both calculations untouched', () => {
    const old = previous();
    const fresh = reread();
    const before = [JSON.stringify(old), JSON.stringify(fresh)];
    withPeopleOf(fresh, old).people[0]!.name = 'muutettu';
    expect([JSON.stringify(old), JSON.stringify(fresh)]).toEqual(before);
  });
});
