import { describe, expect, it } from 'vitest';
import {
  addPerson,
  addRow,
  calculationFromDraft,
  emptyCalculation,
  markRowChecked,
  setPurchaseDiscount,
  setRowPeople,
  type Calculation,
} from '../state/calculation.ts';
import { summarize } from '../state/summary.ts';
import { draft, draftRow } from '../state/test-helpers.ts';
import {
  calculationTitle,
  differenceNote,
  groupLine,
  issueCountText,
  issueText,
  personNameProblem,
  personRowCount,
  readTime,
  resumeText,
  rowDiscountText,
  rowName,
  rowPeopleText,
  selectionText,
  summarySheet,
  totalStatus,
} from './calculation-texts.ts';

/** Invented values only (never real receipt content). */
function sample(printedTotalCents: number | null): Calculation {
  return calculationFromDraft(
    draft(
      [
        draftRow({ name: 'OMENA', quantity: 0.456, unit: 'kg', unitPriceCents: 199, totalCents: 91, flags: ['low-confidence'] }),
        draftRow({ name: 'MEHU', totalCents: 249, depositCents: 10, discountCents: -50 }),
        draftRow({ type: 'bottle-return', name: 'PALAUTUS', totalCents: -15 }),
        draftRow({ name: '', totalCents: 100 }),
      ],
      { groupDiscounts: [{ rowIndexes: [0, 1], discountCents: -20 }], purchaseDiscountCents: -5, printedTotalCents, chain: 'Testikauppa' },
    ),
    'image',
    new Date(2026, 11, 18, 14, 3),
  );
}

/**
 * A calculation entered by hand with the given people after "Minä" (person 0); each row
 * is [cents, person indexes, type].
 */
function manual(names: string[], rows: [number, number[], ('item' | 'bottle-return')?][], purchaseDiscountCents = 0): Calculation {
  let calc = emptyCalculation(new Date(2026, 11, 18, 9, 30));
  for (const name of names) calc = addPerson(calc, name).calc;
  for (const [cents, people, type] of rows) {
    const added = addRow(calc, { name: 'RIVI', totalCents: cents, type });
    calc = setRowPeople(added.calc, added.id, people.map((i) => calc.people[i]!.id));
  }
  return setPurchaseDiscount(calc, purchaseDiscountCents);
}

/** The U0 mockup receipt (REQUIREMENTS A5, several people). */
const MOCKUP = manual(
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

describe('rows (C4, VR-08, VR-09a)', () => {
  it('names a row and who it is for, or that it is unassigned', () => {
    const calc = sample(400);
    expect(rowName(calc.rows[3]!)).toBe('(nimetön rivi)');
    expect(rowPeopleText(MOCKUP, MOCKUP.rows[2]!)).toBe('Mika, Jenna');
    expect(rowPeopleText(MOCKUP, MOCKUP.rows[5]!)).toBe('Jakamatta');
  });

  it("shows the row's own discount, and nothing without one", () => {
    const calc = sample(400);
    expect(rowDiscountText(calc.rows[1]!)).toBe('alennus -0,50 €');
    expect(rowDiscountText(calc.rows[0]!)).toBe(''); // in a group discount, which has a row of its own
  });

  it('counts the rows to check and tells in the editor why', () => {
    const calc = sample(400);
    expect(issueCountText(summarize(calc).rowsWithIssues)).toBe('2 tarkistettavaa');
    expect(issueCountText(summarize(markRowChecked(calc, 'r1')).rowsWithIssues)).toBe('1 tarkistettava');
    expect(issueCountText(0)).toBe('');
    expect(issueText(calc.rows[0]!)).toBe('Tarkista: tunnistus epävarma.');
    expect(issueText(calc.rows[3]!)).toBe('Tarkista: nimi puuttuu.');
    expect(issueText(calc.rows[1]!)).toBe('');
  });

  it('names the rows of a group discount', () => {
    const calc = sample(400);
    expect(groupLine(calc, calc.groupDiscounts[0]!.rowIds)).toBe('koskee rivejä: OMENA, MEHU');
  });
});

describe('top bar and the continue offer (C4)', () => {
  it('shows the shop and when the receipt was read', () => {
    const calc = sample(400);
    expect(calculationTitle(calc)).toBe('Testikauppa');
    expect(readTime(calc.createdAt)).toBe('18.12. klo 14.03');
    expect(resumeText(calc)).toBe('Testikauppa, 4 riviä, luettu 18.12. klo 14.03');
  });

  it('names a receipt without a shop by how it came in', () => {
    expect(calculationTitle(emptyCalculation())).toBe('Käsin syötetty kuitti');
    expect(calculationTitle({ ...sample(null), chain: null })).toBe('Kuitti');
    expect(resumeText(manual([], [[100, []]]))).toBe('Käsin syötetty kuitti, 1 rivi, aloitettu 18.12. klo 09.30');
  });
});

describe('the rows against the printed total, never changed to match (A5, VR-08, TV-08)', () => {
  // Rows 91 + 249 − 15 + 100 = 425, group −20, purchase −5 → 400.
  it.each<[number | null, string, string, RegExp]>([
    [400, 'ok', 'Täsmää kuitin summaan 4,00 €', /täsmäävät/],
    [450, 'off', 'Erotus -0,50 € kuitin summaan', /Riveiltä puuttuu 0,50 €/],
    [390, 'off', 'Erotus +0,10 € kuitin summaan', /Riveillä on 0,10 € liikaa/],
    [null, 'unknown', 'Kuitin summa puuttuu', /Lisää loppusumma/],
  ])('printed total %s', (printed, state, text, note) => {
    const summary = summarize(sample(printed));
    expect(totalStatus(summary)).toEqual({ state, text });
    expect(differenceNote(summary)).toMatch(note);
    expect(sample(printed).rows.map((r) => r.totalCents)).toEqual([91, 249, -15, 100]);
  });
});

describe('the fixed summary (VR-13, VR-14)', () => {
  it('shows every share, Jakamatta and the total of the U0 mockup receipt (A5)', () => {
    const sheet = summarySheet(MOCKUP, summarize(MOCKUP));
    expect(sheet.people.map((p) => [p.name, p.amount, p.negative])).toEqual([
      ['Minä', '3,79 €', false],
      ['Mika', '6,59 €', false],
      ['Jenna', '5,85 €', false],
    ]);
    expect(sheet.unassigned).toEqual({ amount: '1,99 €', count: '1 tuote' });
    expect(sheet.total).toBe('18,22 €');
    expect(sheet.problem).toBeNull();
    expect(sheet.bar).toEqual([
      { color: 0, cents: 379 },
      { color: 1, cents: 659 },
      { color: 2, cents: 585 },
      { color: null, cents: 199 },
    ]);
  });

  it.each<[string, Calculation, string[]]>([
    // A5's two-person examples as people (Kokonaan = [Kaveri], Puoliksi = [Minä, Kaveri], Poista = [Minä]).
    ['3,49 Kokonaan + 1,99 Puoliksi', manual(['Kaveri'], [[349, [1]], [199, [0, 1]]]), ['1,00 €', '4,48 €']],
    ['1,99 + 2,00 Puoliksi', manual(['Kaveri'], [[199, [0, 1]], [200, [0, 1]]]), ['2,00 €', '1,99 €']],
    ['pullonpalautus −0,15 Puoliksi', manual(['Kaveri'], [[-15, [0, 1], 'bottle-return']]), ['-0,07 €', '-0,08 €']],
    ['5,00 + palautus −1,20 Kokonaan', manual(['Kaveri'], [[500, [1]], [-120, [1], 'bottle-return']]), ['0,00 €', '3,80 €']],
    ['3,33 Kokonaan + 6,67 Poista, alennus −1,00', manual(['Kaveri'], [[333, [1]], [667, [0]]], -100), ['6,01 €', '2,99 €']],
    // A5's several-person examples.
    ['1,00 kaikki kolme', manual(['Mika', 'Jenna'], [[100, [0, 1, 2]]]), ['0,34 €', '0,33 €', '0,33 €']],
    ['1,99 Mika ja Jenna', manual(['Mika', 'Jenna'], [[199, [1, 2]]]), ['0,01 €', '0,99 €', '0,99 €']],
    ['palautus −0,20 kaikki kolme', manual(['Mika', 'Jenna'], [[-20, [0, 1, 2], 'bottle-return']]), ['-0,06 €', '-0,07 €', '-0,07 €']],
  ])('%s (A5)', (_label, calc, amounts) => {
    const sheet = summarySheet(calc, summarize(calc));
    expect(sheet.people.map((p) => p.amount)).toEqual(amounts);
    expect(sheet.people.map((p) => p.negative)).toEqual(amounts.map((a) => a.startsWith('-')));
    expect(sheet.unassigned).toBeNull();
  });

  it('shows Jakamatta with the count only when rows are unassigned', () => {
    const calc = manual(['Mika'], [[333, [1]], [667, []], [100, []]], -100);
    // 3,33 Mika + 6,67 and 1,00 unassigned, −1,00 over 11,00: Mika ⌊302,7…⌋ = 3,02, Jakamatta ⌊697,2…⌋ = 6,97.
    expect(summarySheet(calc, summarize(calc))).toMatchObject({ unassigned: { amount: '6,97 €', count: '2 tuotetta' }, total: '10,00 €' });
    const none = manual(['Mika'], [[100, [1]]]);
    expect(summarySheet(none, summarize(none)).unassigned).toBeNull();
  });

  it('leaves negative and zero shares out of the bar', () => {
    const calc = manual(['Mika'], [[-20, [0], 'bottle-return'], [100, [1]]]);
    expect(summarySheet(calc, summarize(calc)).bar).toEqual([{ color: 1, cents: 100 }]);
  });

  it('explains instead of showing a wrong amount when the split is impossible', () => {
    const calc = manual([], [[100, [0]]], -200);
    expect(summarySheet(calc, summarize(calc))).toMatchObject({
      people: [],
      unassigned: null,
      problem: 'Koko ostoksen alennus on suurempi kuin tuoterivit. Tarkista alennus.',
      bar: [],
    });
  });
});

describe('people (VR-09, VR-09a)', () => {
  it('shows the rows and the share of the person being chosen for', () => {
    const mika = MOCKUP.people[1]!.id;
    expect(personRowCount(MOCKUP, mika)).toBe(4);
    expect(selectionText(MOCKUP, summarize(MOCKUP), mika)).toBe('Napauta tuotteet · 4 valittu · 6,59 €');
    // Without a possible split the count still shows.
    const broken = setPurchaseDiscount(MOCKUP, -5000);
    expect(selectionText(broken, summarize(broken), mika)).toBe('Napauta tuotteet · 4 valittu');
  });

  it('tells in Finnish why a name cannot be used', () => {
    const people = MOCKUP.people;
    expect(personNameProblem(people, 'Pekka')).toBeNull();
    expect(personNameProblem(people, '  ')).toBe('Anna nimi.');
    expect(personNameProblem(people, 'x'.repeat(31))).toBe('Nimi on liian pitkä (enintään 30 merkkiä).');
    expect(personNameProblem(people, 'mika')).toBe('Nimi on jo käytössä.');
    expect(personNameProblem(people, 'MIKA', people[1]!.id)).toBeNull(); // the person's own name
  });
});
