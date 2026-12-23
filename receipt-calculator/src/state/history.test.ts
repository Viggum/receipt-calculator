import { expect, it } from 'vitest';
import { addPerson, addRow, clearSplit, deleteRow, emptyCalculation, removePerson, setRowPeople, shareAllWithEveryone } from './calculation.ts';
import { canUndo, commit, MAX_UNDO, startHistory, undo } from './history.ts';

it('undoes a deletion and a split choice, one step at a time', () => {
  const { calc, id } = addRow(emptyCalculation(), { name: 'RIVI', totalCents: 100 });
  let history = startHistory(calc);
  expect(canUndo(history)).toBe(false);
  history = commit(history, setRowPeople(history.present, id, ['p1']));
  history = commit(history, deleteRow(history.present, id));
  expect(history.present.rows).toEqual([]);
  history = undo(history);
  expect(history.present.rows[0]!.people).toEqual(['p1']);
  history = undo(history);
  expect(history.present).toBe(calc);
  expect(undo(history)).toBe(history);
});

it('undoes removing a person: they come back to their rows (VR-12)', () => {
  let calc = addRow(emptyCalculation(), { name: 'RIVI', totalCents: 100 }).calc; // r2
  calc = addPerson(calc, 'Mika').calc; // p3
  calc = setRowPeople(calc, 'r2', ['p1', 'p3']);
  let history = commit(startHistory(calc), removePerson(calc, 'p3'));
  expect(history.present.rows[0]!.people).toEqual(['p1']);
  history = undo(history);
  expect(history.present).toBe(calc);
});

it('undoes the quick actions (VR-10, VR-12)', () => {
  let calc = addRow(emptyCalculation(), { name: 'RIVI', totalCents: 100 }).calc;
  calc = addPerson(calc, 'Mika').calc;
  let history = commit(startHistory(calc), shareAllWithEveryone(calc));
  history = commit(history, clearSplit(history.present));
  expect(undo(history).present.rows[0]!.people).toEqual(['p1', 'p3']);
  expect(undo(undo(history)).present).toBe(calc);
});

it('does not record a no-op and keeps at most MAX_UNDO steps', () => {
  let history = startHistory(emptyCalculation());
  expect(commit(history, history.present)).toBe(history);
  expect(commit(history, clearSplit(history.present))).toBe(history);
  for (let i = 0; i < MAX_UNDO + 10; i++) history = commit(history, addRow(history.present, { name: 'R', totalCents: i }).calc);
  expect(history.past).toHaveLength(MAX_UNDO);
});
