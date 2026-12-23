import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { appStorage, type KeyValueStore } from '../../../shared/pwa/app-storage.ts';
import {
  addPerson,
  addRow,
  calculationFromDraft,
  clearSplit,
  deleteRow,
  MAX_NEXT_ID,
  MAX_PEOPLE,
  removePerson,
  renamePerson,
  setRowPeople,
  shareAllWithEveryone,
  togglePersonOnRow,
  updateRow,
  type Calculation,
} from '../state/calculation.ts';
import { draft, draftRow } from '../state/test-helpers.ts';
import { CALCULATION_KEY, CLOCK_TOLERANCE_MS, clearCalculation, loadCalculation, MAX_AGE_MS, saveCalculation } from './calculation-store.ts';

const CREATED = new Date('2026-12-03T12:00:00Z');
const later = (ms: number) => new Date(CREATED.getTime() + ms);

function memory() {
  const data = new Map<string, string>();
  const raw: KeyValueStore = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  return { data, store: appStorage(raw, 'receipt-calculator') };
}

function memoryWith(stored: unknown) {
  const { store } = memory();
  store.setItem(CALCULATION_KEY, JSON.stringify(stored));
  return store;
}

function sample() {
  let calc = calculationFromDraft(
    draft([draftRow({ name: 'TUOTE', totalCents: 250, flags: ['low-confidence'] }), draftRow({ name: 'TOINEN', totalCents: 120 })], {
      groupDiscounts: [{ rowIndexes: [0, 1], discountCents: -20 }],
      printedTotalCents: 350,
    }),
    'image',
    CREATED,
  );
  // r1, r2, g3, p4 (Minä)
  calc = updateRow(calc, 'r2', { name: 'KORJATTU' });
  calc = addPerson(calc, 'Mika').calc; // p5
  calc = setRowPeople(calc, 'r1', ['p4', 'p5']);
  calc = setRowPeople(calc, 'r2', ['p5']);
  return addRow(calc, { name: 'LISÄTTY', totalCents: 10 }).calc;
}

describe('calculation store (VR-15–VR-18)', () => {
  it('saves under the app prefix and restores the data, corrections, people and choices', () => {
    const { data, store } = memory();
    const calc = sample();
    expect(saveCalculation(store, calc)).toBe(true);
    expect([...data.keys()]).toEqual([`receipt-calculator:${CALCULATION_KEY}`]);
    expect(loadCalculation(store, later(60_000))).toEqual(calc);
  });

  it('stores no image, PDF or recognition internals (VR-16)', () => {
    const { data, store } = memory();
    saveCalculation(store, sample());
    const raw = [...data.values()][0]!;
    expect(raw).not.toMatch(/"sourceBoxes"|"confidence"|data:|blob:|base64/);
  });

  it('restores up to 24 hours from reading the receipt, then deletes it', () => {
    const { data, store } = memory();
    saveCalculation(store, sample());
    expect(loadCalculation(store, later(MAX_AGE_MS))).not.toBeNull();
    expect(loadCalculation(store, later(MAX_AGE_MS + 1))).toBeNull();
    expect(data.size).toBe(0);
  });

  it('deletes a calculation from the future or an unreadable one', () => {
    const { data, store } = memory();
    saveCalculation(store, sample());
    expect(loadCalculation(store, later(-60_000))).not.toBeNull(); // clock moved back a little
    expect(loadCalculation(store, later(-CLOCK_TOLERANCE_MS - 1))).toBeNull();
    expect(data.size).toBe(0);
    for (const bad of ['{not json', '{}', JSON.stringify({ format: 'receipt-calculator-calculation', version: 3, calculation: {} })]) {
      store.setItem(CALCULATION_KEY, bad);
      expect(loadCalculation(store, CREATED)).toBeNull();
      expect(data.size).toBe(0);
    }
  });

  it.each([
    ['a fractional amount', (c: any) => (c.rows[0].totalCents = 1.5)],
    ['a positive discount', (c: any) => (c.purchaseDiscountCents = 5)],
    ['a row without people', (c: any) => delete c.rows[0].people],
    ['a row with an unknown person', (c: any) => (c.rows[0].people = ['p9'])],
    ['a row with a person twice', (c: any) => (c.rows[0].people = ['p5', 'p5'])],
    ['a row with people out of list order', (c: any) => (c.rows[0].people = ['p5', 'p4'])],
    ['no people', (c: any) => (c.people = [])],
    ['too many people', (c: any) => (c.people = Array.from({ length: MAX_PEOPLE + 1 }, (_, i) => ({ id: `p${i + 10}`, name: `H${i}`, color: 0 })))],
    ['an empty name', (c: any) => (c.people[1].name = '')],
    ['an untrimmed name', (c: any) => (c.people[1].name = ' Mika')],
    ['a too long name', (c: any) => (c.people[1].name = 'x'.repeat(31))],
    ['the same name twice', (c: any) => (c.people[1].name = 'MINÄ')],
    ['an unknown colour', (c: any) => (c.people[1].color = 6)],
    ['a person id equal to a row id', (c: any) => (c.people[1].id = 'r1')],
    ['a person id not below nextId', (c: any) => (c.people[1].id = 'p99')],
    ['a group with an unknown row', (c: any) => (c.groupDiscounts[0].rowIds = ['r99'])],
    ['duplicate row ids', (c: any) => (c.rows[1].id = c.rows[0].id)],
    ['a missing field', (c: any) => delete c.rows[0].checked],
    ['an id not below nextId', (c: any) => (c.nextId = 2)],
    ['a nextId above the bound', (c: any) => (c.nextId = MAX_NEXT_ID + 1)],
    ['a name not in NFC', (c: any) => (c.people[1].name = 'Mina\u0308ka')],
    ['a group id equal to a row id', (c: any) => (c.groupDiscounts[0].id = 'r1')],
    ['a row in two groups', (c: any) => c.groupDiscounts.push({ id: 'g1', rowIds: ['r1'], discountCents: -1 })],
    ['an id of another form', (c: any) => (c.rows[0].id = 'x1')],
  ])('rejects a stored calculation with %s', (_label, corrupt) => {
    const { store } = memory();
    const stored = { format: 'receipt-calculator-calculation', version: 2, calculation: JSON.parse(JSON.stringify(sample())) };
    expect(loadCalculation(memoryWith(stored), CREATED)).not.toBeNull(); // the uncorrupted copy is valid
    corrupt(stored.calculation);
    store.setItem(CALCULATION_KEY, JSON.stringify(stored));
    expect(loadCalculation(store, CREATED)).toBeNull();
  });

  it('deletes a version 1 calculation instead of converting it (C10, U2)', () => {
    const { data, store } = memory();
    const v1 = { ...JSON.parse(JSON.stringify(sample())), people: undefined };
    v1.rows = v1.rows.map((r: any) => ({ ...r, people: undefined, share: 'full' }));
    store.setItem(CALCULATION_KEY, JSON.stringify({ format: 'receipt-calculator-calculation', version: 1, calculation: v1 }));
    expect(loadCalculation(store, CREATED)).toBeNull();
    expect(data.size).toBe(0);
  });

  it('a new receipt replaces the old one, and clearing removes it (VR-17)', () => {
    const { data, store } = memory();
    saveCalculation(store, sample());
    const next = calculationFromDraft(draft([draftRow({ name: 'UUSI', totalCents: 5 })]), 'pdf', later(1000));
    saveCalculation(store, next);
    expect(loadCalculation(store, later(2000))!.rows.map((r) => r.name)).toEqual(['UUSI']);
    clearCalculation(store);
    expect(data.size).toBe(0);
    expect(loadCalculation(store, later(2000))).toBeNull();
  });

  it('any calculation the state functions make is restored as it was (seed 20261223)', () => {
    // A random sequence of changes; a change the state refuses (RangeError) is skipped.
    const step = fc.oneof(
      fc.record({ op: fc.constant('add-person' as const), name: fc.string({ maxLength: 8 }) }),
      fc.record({ op: fc.constant('rename' as const), who: fc.nat(), name: fc.string({ maxLength: 8 }) }),
      fc.record({ op: fc.constant('remove-person' as const), who: fc.nat() }),
      fc.record({ op: fc.constant('add-row' as const), cents: fc.integer({ min: -500, max: 5000 }) }),
      fc.record({ op: fc.constant('delete-row' as const), row: fc.nat() }),
      fc.record({ op: fc.constant('toggle' as const), row: fc.nat(), who: fc.nat() }),
      fc.record({ op: fc.constant('set-people' as const), row: fc.nat(), mask: fc.nat({ max: 63 }) }),
      fc.constant({ op: 'share-all' as const }),
      fc.constant({ op: 'clear-split' as const }),
    );
    type Step = typeof step extends fc.Arbitrary<infer T> ? T : never;
    const apply = (calc: Calculation, s: Step): Calculation => {
      const person = (i: number) => calc.people[i % calc.people.length]!.id;
      const row = (i: number) => calc.rows[i % Math.max(calc.rows.length, 1)]?.id ?? 'none';
      switch (s.op) {
        case 'add-person': return addPerson(calc, s.name).calc;
        case 'rename': return renamePerson(calc, person(s.who), s.name);
        case 'remove-person': return removePerson(calc, person(s.who));
        case 'add-row': return addRow(calc, { name: 'RIVI', totalCents: s.cents, type: s.cents < 0 ? 'bottle-return' : 'item' }).calc;
        case 'delete-row': return deleteRow(calc, row(s.row));
        case 'toggle': return togglePersonOnRow(calc, row(s.row), person(s.who));
        case 'set-people': return setRowPeople(calc, row(s.row), calc.people.filter((_, i) => (s.mask >> i) & 1).map((p) => p.id));
        case 'share-all': return shareAllWithEveryone(calc);
        case 'clear-split': return clearSplit(calc);
      }
      return calc;
    };
    fc.assert(
      fc.property(fc.array(step, { maxLength: 40 }), (steps) => {
        let calc = sample();
        for (const s of steps) {
          try {
            calc = apply(calc, s);
          } catch (error) {
            if (!(error instanceof RangeError)) throw error;
          }
        }
        const { store } = memory();
        expect(saveCalculation(store, calc)).toBe(true);
        expect(loadCalculation(store, later(1000))).toEqual(calc);
      }),
      { seed: 20261223, numRuns: 300 },
    );
  });

  it('reports a full storage instead of throwing', () => {
    const raw: KeyValueStore = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }, removeItem: () => undefined };
    expect(saveCalculation(appStorage(raw, 'receipt-calculator'), sample())).toBe(false);
  });
});
