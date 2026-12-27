/**
 * Finnish texts of the calculation page (C4, VR-08, VR-13, VR-14) and the "continue"
 * offer. No DOM, so they can be tested in Node. Amounts come from the state and the
 * calculation core and are only formatted here (A5). Names are never inflected (C4).
 */
import { formatCents } from '../../../shared/ui/format.ts';
import { checkPersonName, MAX_PERSON_NAME_LENGTH, type Calculation, type CalcRow, type Person } from '../state/calculation.ts';
import { rowIssues, type CalculationSummary, type RowIssue, type SplitProblem } from '../state/summary.ts';

const ISSUE_TEXTS: Record<RowIssue, string> = {
  unchecked: 'tunnistus epävarma',
  'quantity-mismatch': 'määrä × hinta ei täsmää',
  'no-name': 'nimi puuttuu',
};

export const euros = (cents: number): string => `${formatCents(cents)} €`;

export const rowName = (row: CalcRow): string => (row.name.trim() === '' ? '(nimetön rivi)' : row.name);

/** Under the row's name: who it is for, or that it is unassigned (VR-09a). */
export function rowPeopleText(calc: Calculation, row: CalcRow): string {
  if (row.people.length === 0) return 'Jakamatta';
  const names = new Map(calc.people.map((p) => [p.id, p.name]));
  return row.people.map((id) => names.get(id) ?? '').join(', ');
}

/** Under the row's price: its own discount, which the price already includes; '' when there is none. */
export const rowDiscountText = (row: CalcRow): string => (row.discountCents === 0 ? '' : `alennus ${euros(row.discountCents)}`);

/** Next to the status (VR-08): how many rows are marked to check; '' when none. */
export function issueCountText(count: number): string {
  return count === 0 ? '' : count === 1 ? '1 tarkistettava' : `${count} tarkistettavaa`;
}

/** Why the row should be checked, at the top of its editor; '' when nothing. */
export function issueText(row: CalcRow): string {
  const issues = rowIssues(row);
  return issues.length === 0 ? '' : `Tarkista: ${issues.map((i) => ISSUE_TEXTS[i]).join(', ')}.`;
}

export function groupLine(calc: Calculation, rowIds: readonly string[]): string {
  const names = rowIds.map((id) => calc.rows.find((r) => r.id === id)).filter((r) => r !== undefined).map(rowName);
  return `koskee rivejä: ${names.join(', ')}`;
}

/** "18.12. klo 14.23" in local time: when the receipt was read. */
export function readTime(createdAt: string): string {
  const at = new Date(createdAt);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${at.getDate()}.${at.getMonth() + 1}. klo ${two(at.getHours())}.${two(at.getMinutes())}`;
}

/** The top bar: the shop, or what kind of receipt it is. */
export function calculationTitle(calc: Calculation): string {
  if (calc.chain !== null && calc.chain.trim() !== '') return calc.chain;
  return calc.source === 'manual' ? 'Käsin syötetty kuitti' : 'Kuitti';
}

/** Under "Jatka edellistä" (C4): shop, rows and when it was read. */
export function resumeText(calc: Calculation): string {
  const rows = calc.rows.length === 1 ? '1 rivi' : `${calc.rows.length} riviä`;
  return `${calculationTitle(calc)}, ${rows}, ${calc.source === 'manual' ? 'aloitettu' : 'luettu'} ${readTime(calc.createdAt)}`;
}

/** The status pill (C4, VR-08): the rows against the printed total. */
export interface TotalStatus {
  text: string;
  /** ok: matches; off: differs; unknown: no printed total. */
  state: 'ok' | 'off' | 'unknown';
}

export function totalStatus(summary: CalculationSummary): TotalStatus {
  if (summary.printedTotalCents === null || summary.differenceCents === null) return { text: 'Kuitin summa puuttuu', state: 'unknown' };
  const d = summary.differenceCents;
  if (d === 0) return { text: `Täsmää kuitin summaan ${euros(summary.printedTotalCents)}`, state: 'ok' };
  return { text: `Erotus ${d > 0 ? '+' : ''}${euros(d)} kuitin summaan`, state: 'off' };
}

/** Under the printed total row: what a difference means; nothing is changed to match (A5, TV-08). */
export function differenceNote(summary: CalculationSummary): string {
  if (summary.printedTotalCents === null || summary.differenceCents === null) {
    return 'Lisää loppusumma kuitilta, niin näet, täsmäävätkö rivit.';
  }
  const d = summary.differenceCents;
  if (d === 0) return 'Rivit ja alennukset täsmäävät kuitin summaan.';
  const rows = `Rivit ja alennukset yhteensä ${euros(summary.totalCents)}.`;
  return d < 0
    ? `${rows} Riveiltä puuttuu ${euros(-d)}: jokin rivi puuttuu tai on luettu liian pieneksi.`
    : `${rows} Riveillä on ${euros(d)} liikaa: jokin rivi on ylimääräinen tai luettu liian suureksi.`;
}

export const SPLIT_PROBLEM_TEXTS: Record<SplitProblem, string> = {
  'purchase-discount': 'Koko ostoksen alennus on suurempi kuin tuoterivit. Tarkista alennus.',
  'group-discount': 'Ryhmäalennus on suurempi kuin sen rivit. Tarkista alennus.',
  rows: 'Rivien summia ei voi jakaa. Tarkista rivit.',
};

export const unassignedCountText = (count: number): string => (count === 1 ? '1 tuote' : `${count} tuotetta`);

/** The fixed summary at the bottom (VR-13, VR-14): each person's share, Jakamatta and the receipt total. */
export interface SummarySheet {
  people: { personId: string; name: string; color: number; amount: string; negative: boolean }[];
  /** Only when some rows are unassigned (VR-13). */
  unassigned: { amount: string; count: string } | null;
  total: string;
  /** Instead of the shares when the rows cannot be split. */
  problem: string | null;
  /** The bar over the whole receipt: positive parts only, in list order; color null = Jakamatta. */
  bar: { color: number | null; cents: number }[];
}

export function summarySheet(calc: Calculation, summary: CalculationSummary): SummarySheet {
  const total = euros(summary.totalCents);
  if (summary.people === null || summary.unassignedCents === null) {
    return { people: [], unassigned: null, total, problem: SPLIT_PROBLEM_TEXTS[summary.splitProblem ?? 'rows'], bar: [] };
  }
  const people = calc.people.map((person, i) => {
    const cents = summary.people![i]!.cents;
    return { personId: person.id, name: person.name, color: person.color, amount: euros(cents), negative: cents < 0 };
  });
  const bar = calc.people.map((person, i) => ({ color: person.color as number | null, cents: summary.people![i]!.cents }));
  bar.push({ color: null, cents: summary.unassignedRowCount > 0 ? summary.unassignedCents : 0 });
  return {
    people,
    unassigned: summary.unassignedRowCount === 0 ? null : { amount: euros(summary.unassignedCents), count: unassignedCountText(summary.unassignedRowCount) },
    total,
    problem: null,
    bar: bar.filter((part) => part.cents > 0),
  };
}

/** Under the name in the selection mode (C4): "Napauta tuotteet · 3 valittu · 3,79 €". */
export function selectionText(calc: Calculation, summary: CalculationSummary, personId: string): string {
  const share = summary.people?.find((p) => p.personId === personId);
  return `Napauta tuotteet · ${personRowCount(calc, personId)} valittu${share === undefined ? '' : ` · ${euros(share.cents)}`}`;
}

/** Rows chosen for the person (the person chip shows it, C4); also when the split is not possible. */
export const personRowCount = (calc: Calculation, personId: string): number => calc.rows.filter((r) => r.people.includes(personId)).length;

/** Why a person's name cannot be used (VR-09), in Finnish; null when it can. */
export function personNameProblem(people: readonly Person[], name: string, exceptId?: string): string | null {
  try {
    checkPersonName(people, name, exceptId);
    return null;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    if (error.message === 'name is already in use') return 'Nimi on jo käytössä.';
    if (error.message.startsWith('name is longer')) return `Nimi on liian pitkä (enintään ${MAX_PERSON_NAME_LENGTH} merkkiä).`;
    return 'Anna nimi.';
  }
}
