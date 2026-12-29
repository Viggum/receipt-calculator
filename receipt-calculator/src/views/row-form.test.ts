import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { calculationFromDraft } from '../state/calculation.ts';
import { draft, draftRow } from '../state/test-helpers.ts';
import { centsInput, parseEuroCents, parseQuantity, quantityInput } from './input-parse.ts';
import { changesRow, emptyRowForm, looksLikeReturn, parseRowForm, quantityHint, rowFormValues, rowTypeFor, type RowFormValues } from './row-form.ts';

describe('parseEuroCents', () => {
  it.each<[string, number | null]>([
    ['1,99', 199],
    ['1.99', 199],
    ['2', 200],
    ['2,5', 250],
    ['0,05', 5],
    ['-0,50', -50],
    ['−1,20', -120], // minus sign from the iOS keyboard
    ['1 234,00 €', 123_400],
    ['  ', null],
    ['-0', 0],
    ['3,', 300],
  ])('%s → %s', (text, cents) => {
    expect(parseEuroCents(text)).toEqual({ ok: true, value: cents });
  });

  it.each(['1,999', 'abc', '1,2,3', '--1', '1e3', '0x10', '12345678'])('rejects %s', (text) => {
    expect(parseEuroCents(text).ok).toBe(false);
  });

  it('round-trips every amount through the input text', () => {
    fc.assert(
      fc.property(fc.integer({ min: -9_999_999, max: 9_999_999 }), (cents) => {
        expect(parseEuroCents(centsInput(cents))).toEqual({ ok: true, value: cents });
      }),
    );
  });
});

describe('parseQuantity', () => {
  it('reads pieces and grams', () => {
    expect(parseQuantity('2')).toEqual({ ok: true, value: 2 });
    expect(parseQuantity('0,456')).toEqual({ ok: true, value: 0.456 });
    expect(parseQuantity('')).toEqual({ ok: true, value: null });
    expect(quantityInput(0.456)).toBe('0,456');
  });

  it.each(['0', '-1', '0,0001', 'kaksi', '100000'])('rejects %s', (text) => {
    expect(parseQuantity(text).ok).toBe(false);
  });
});

const ROW = calculationFromDraft(
  draft([draftRow({ name: 'OMENA', quantity: 0.456, unit: 'kg', unitPriceCents: 199, totalCents: 91, discountCents: 0 })]),
  'image',
).rows[0]!;

describe('row form (VR-06, VR-07)', () => {
  it('shows a row as text and reads it back unchanged', () => {
    const values = rowFormValues(ROW);
    expect(values).toMatchObject({ name: 'OMENA', quantity: '0,456', unit: 'kg', unitPrice: '1,99', total: '0,91', discount: '', deposit: '' });
    const parsed = parseRowForm(values);
    expect(parsed).toEqual({
      ok: true,
      fields: { type: 'item', name: 'OMENA', quantity: 0.456, unit: 'kg', unitPriceCents: 199, discountCents: 0, depositCents: 0, totalCents: 91 },
    });
  });

  it('takes a discount and a bottle return as reductions whichever sign is typed', () => {
    const item: RowFormValues = { ...emptyRowForm(), name: 'MEHU', total: '2,49', discount: '0,50', deposit: '0,10' };
    expect(parseRowForm(item)).toMatchObject({ ok: true, fields: { discountCents: -50, depositCents: 10, totalCents: 249 } });
    const bottle: RowFormValues = { ...emptyRowForm(), type: 'bottle-return', total: '0,15' };
    expect(parseRowForm(bottle)).toMatchObject({ ok: true, fields: { type: 'bottle-return', name: '', totalCents: -15 } });
    const zero = parseRowForm({ ...bottle, total: '0' });
    expect(zero.ok && Object.is(zero.fields.totalCents, 0) && Object.is(zero.fields.discountCents, 0)).toBe(true); // not −0
  });

  it('never computes the total from quantity × price', () => {
    const values: RowFormValues = { ...emptyRowForm(), name: 'X', quantity: '3', unitPrice: '1,00', total: '2,00' };
    expect(parseRowForm(values)).toMatchObject({ ok: true, fields: { totalCents: 200 } });
    expect(quantityHint(values)).toBe('Määrä × hinta = 3,00 €, mutta rivin hinta on 2,00 €. Tarkista kuitilta; summaa ei muuteta itsestään.');
    expect(quantityHint({ ...values, total: '3,00' })).toBe('Määrä × hinta = 3,00 € täsmää.');
    expect(quantityHint({ ...values, total: '2,50', discount: '0,50' })).toBe('Määrä × hinta = 3,00 € täsmää.');
    expect(quantityHint({ ...values, quantity: '' })).toBe('');
    // Without quantity × price: the price before discount and deposit, which the receipt prints apart.
    expect(quantityHint({ ...emptyRowForm(), name: 'TÖLKKI', total: '1,10', deposit: '0,15' })).toBe('Rivin hinta ennen alennusta ja panttia: 0,95 €.');
  });

  it('drops the unit when there is no quantity', () => {
    expect(parseRowForm({ ...emptyRowForm(), name: 'X', unit: 'kg', total: '1' })).toMatchObject({ ok: true, fields: { quantity: null, unit: null } });
  });

  it('ignores the item fields a bottle return does not show (C4)', () => {
    const values: RowFormValues = { ...emptyRowForm(), type: 'bottle-return', name: 'PALAUTUS', quantity: 'x', unitPrice: '1,00', discount: '0,10', deposit: '0,15', total: '0,40' };
    expect(parseRowForm(values)).toEqual({
      ok: true,
      fields: { type: 'bottle-return', name: 'PALAUTUS', quantity: null, unit: null, unitPriceCents: null, discountCents: 0, depositCents: 0, totalCents: -40 },
    });
    expect(quantityHint(values)).toBe('');
  });

  it('tells whether the form changes the row (Valmis without changes is no undo step)', () => {
    const parsed = parseRowForm(rowFormValues(ROW));
    expect(parsed.ok && changesRow(ROW, parsed.fields)).toBe(false);
    const edited = parseRowForm({ ...rowFormValues(ROW), total: '0,92' });
    expect(edited.ok && changesRow(ROW, edited.fields)).toBe(true);
  });

  it('needs only a name and a total', () => {
    const simple = { ...emptyRowForm(), name: 'MAITO', total: '1,19' };
    expect(parseRowForm(simple)).toEqual({
      ok: true,
      fields: { type: 'item', name: 'MAITO', quantity: null, unit: null, unitPriceCents: null, discountCents: 0, depositCents: 0, totalCents: 119 },
    });
  });

  it('tells a bottle return from the name', () => {
    expect(rowTypeFor('Pullonpalautus', '0,40', null)).toBe('bottle-return');
    expect(rowTypeFor('MAITO', '-1,00', null)).toBe('item');
    // A misread name corrected by hand.
    expect(rowTypeFor('PULLONPALAUTUS', '-0,40', { ...ROW, name: 'PULL0NPAL' })).toBe('bottle-return');
    // An unchanged name keeps what was read.
    const deposit = { ...ROW, type: 'bottle-return' as const, name: 'PANTTI', totalCents: -40 };
    expect(rowTypeFor(' PANTTI ', '0,40', deposit)).toBe('bottle-return');
    expect(rowTypeFor('PALAUTUSPULLO', '1,00', { ...ROW, name: 'PALAUTUSPULLO' })).toBe('item');
    // Read without its minus sign: a return once the sign is put right.
    const misread = { ...ROW, name: 'PULLONPALAUTUS', totalCents: 400 };
    expect(rowTypeFor('PULLONPALAUTUS', '4,00', misread)).toBe('item');
    expect(looksLikeReturn(rowFormValues(misread))).toBe(true);
    expect(looksLikeReturn(rowFormValues(ROW))).toBe(false);
    expect(rowTypeFor('PULLONPALAUTUS', '-4,00', misread)).toBe('bottle-return');
    // Another name: a return while the price is negative.
    expect(rowTypeFor('Tölkit', '-0,40', deposit)).toBe('bottle-return');
    expect(rowTypeFor('Tölkit', '0,40', deposit)).toBe('item');
  });

  it('names every field that is wrong, in Finnish', () => {
    const result = parseRowForm({ ...emptyRowForm(), quantity: 'x', unitPrice: '-1', deposit: '-0,10', total: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['deposit', 'name', 'quantity', 'total', 'unitPrice']);
  });
});
