/**
 * The calculation on one page (C4, VR-06–VR-14): the people, the rows with their split bars,
 * each row's drop-down editor, the discounts and the printed total as rows of their own,
 * the person's selection mode and the fixed summary at the bottom. Every change goes
 * through the pure state functions and is saved at once (C5); deleting a row or a person
 * and the quick actions can be undone from the toast (VR-12). Amounts are only ever what
 * the user typed; nothing is recomputed to match the total.
 *
 * Lists are updated in place (syncChildren), so the open editor is never moved while the
 * user types in it.
 */
import type { AppStore } from '../../../shared/pwa/app-storage.ts';
import {
  addPerson,
  addRow,
  clearSplit,
  deleteGroupDiscount,
  deleteRow,
  markRowChecked,
  MAX_PEOPLE,
  nextPersonColor,
  removePerson,
  renamePerson,
  setGroupDiscount,
  setPrintedTotal,
  setPurchaseDiscount,
  setRowPeople,
  shareAllWithEveryone,
  togglePersonOnRow,
  updateRow,
  type Calculation,
  type CalcRow,
} from '../state/calculation.ts';
import { canUndo, commit, startHistory, undo, type History } from '../state/history.ts';
import { canConfirm, nextToCheck, rowIssues, summarize, type CalculationSummary } from '../state/summary.ts';
import { clearCalculation, saveCalculation } from '../storage/calculation-store.ts';
import {
  calculationTitle,
  differenceNote,
  euros,
  groupLine,
  issueCountText,
  issueText,
  personNameProblem,
  personRowCount,
  readTime,
  rowCountText,
  rowDiscountText,
  rowName,
  rowPeopleText,
  selectionText,
  summarySheet,
  totalStatus,
} from './calculation-texts.ts';
import { button, byId, dashedRing, element, focusInPlace, icon, keepFocusedFieldVisible, syncChildren } from './dom.ts';
import { centsInput, parseEuroCents } from './input-parse.ts';
import { endAllSlides, heightOf, leaveCopy, slideHeight, slideIntoView } from './motion.ts';
import type { ReceiptViewer } from './receipt-viewer.ts';
import { changesRow, emptyRowForm, ITEM_ONLY_FIELDS, parseRowForm, quantityHint, looksLikeReturn, rowFormValues, rowTypeFor, type RowField, type RowFormValues } from './row-form.ts';
import type { Toast } from './toast.ts';

/**
 * The calculation as it was, so it can be put back: Kumoa after "Poista kuitti" or after
 * reading the receipt again, and Peruuta in the crop view (user's decisions 23.12.2026).
 */
export interface CalculationSnapshot {
  history: History<Calculation>;
  file: File | null;
  /** It was in storage (a receipt typed by hand is stored only from its first change). */
  stored: boolean;
}

export interface CalculationViewOptions {
  store: AppStore;
  log: (level: 'info' | 'warn' | 'error', message: string) => void;
  toast: Toast;
  receipt: ReceiptViewer;
  /** ‹: back to the start. */
  onBack: () => void;
  /** After "Poista kuitti": the calculation and its saved data are gone (VR-17). */
  onCleared: (cleared: CalculationSnapshot) => void;
  /** "Rajaa kuva uudelleen": the image's crop view; the calculation stays until a new reading replaces it (VR-03). */
  onRecrop: (current: CalculationSnapshot) => void;
  /** The file can be cropped and read again (an image, not a PDF). */
  canRecrop: (file: File) => boolean;
}

type AmountTarget = { kind: 'printed' } | { kind: 'purchase' } | { kind: 'group'; id: string };

/** The one drop-down editor that is open. */
type Editing = { kind: 'row'; id: string } | { kind: 'new-row'; people: string[] } | { kind: 'amount'; target: AmountTarget };

const NEW_ROW = 'new';
const EMPTY = 'empty';
const ADD_DISCOUNT = 'add-discount';

const classes = (...names: (string | false)[]): string => names.filter(Boolean).join(' ');

/** A discount reduces, whichever sign was typed (as in the row editor); 0 stays 0. */
const asDiscount = (cents: number): number => (cents === 0 ? 0 : -Math.abs(cents));

export function createCalculationView({ store, log, toast, receipt, onBack, onCleared, onRecrop, canRecrop }: CalculationViewOptions) {
  const ui = {
    view: byId('view-calc'),
    topbar: byId('topbar'),
    title: byId('calc-title'),
    time: byId('calc-time'),
    back: byId<HTMLButtonElement>('calc-back'),
    menuButton: byId<HTMLButtonElement>('calc-menu'),
    selectbar: byId('selectbar'),
    selName: byId<HTMLInputElement>('sel-name'),
    selMeta: byId('sel-meta'),
    selRemove: byId<HTMLButtonElement>('sel-remove'),
    selDone: byId<HTMLButtonElement>('sel-done'),
    statusTotal: byId<HTMLButtonElement>('status-total'),
    statusIssues: byId<HTMLButtonElement>('status-issues'),
    peopleBar: byId('people-bar'),
    people: byId('people'),
    shares: byId('shares'),
    unassigned: byId('unassigned'),
    personAdd: byId<HTMLButtonElement>('person-add'),
    personField: byId('person-field'),
    personName: byId<HTMLInputElement>('person-name'),
    personError: byId('person-error'),
    items: byId('items'),
    addRow: byId<HTMLButtonElement>('add-row'),
    totals: byId('totals'),
    saved: byId('calc-saved'),
    sheet: byId('sheet'),
    sheetHandle: byId<HTMLButtonElement>('sheet-handle'),
    totalBar: byId('total-bar'),
    sheetProblem: byId('sheet-problem'),
    sheetTotal: byId('sheet-total'),
    editorStore: byId('editor-store'),
    rowForm: byId<HTMLFormElement>('row-form'),
    rowIssue: byId('row-issue'),
    rowName: byId<HTMLInputElement>('row-name'),
    rowQuantity: byId<HTMLInputElement>('row-quantity'),
    rowUnit: byId<HTMLSelectElement>('row-unit'),
    rowUnitPrice: byId<HTMLInputElement>('row-unit-price'),
    rowDiscount: byId<HTMLInputElement>('row-discount'),
    rowDeposit: byId<HTMLInputElement>('row-deposit'),
    rowTotal: byId<HTMLInputElement>('row-total'),
    rowHint: byId('row-hint'),
    rowMore: byId<HTMLButtonElement>('row-more'),
    rowDetails: byId('row-details'),
    rowReturn: byId<HTMLButtonElement>('row-return'),
    rowPeople: byId('row-people'),
    rowDelete: byId<HTMLButtonElement>('row-delete'),
    amountForm: byId<HTMLFormElement>('amount-form'),
    amountInfo: byId('amount-info'),
    amountLabel: byId('amount-label'),
    amountInput: byId<HTMLInputElement>('amount-input'),
    amountError: byId('amount-error'),
    amountRemove: byId<HTMLButtonElement>('amount-remove'),
    menu: byId('menu'),
    shareAll: byId<HTMLButtonElement>('share-all'),
    clearSplitButton: byId<HTMLButtonElement>('clear-split'),
    toggleReceipt: byId<HTMLButtonElement>('toggle-receipt'),
    recrop: byId<HTMLButtonElement>('recrop'),
    clearCalculation: byId<HTMLButtonElement>('clear-calculation'),
  };

  let history: History<Calculation> | null = null;
  let saved = true;
  /** The calculation shown is the one in storage (false for a receipt typed by hand until its first change). */
  let stored = false;
  /** The receipt as chosen, in memory only while the app is open (TS-03); null when not available. */
  let receiptFile: File | null = null;
  let editing: Editing | null = null;
  /** The person whose rows are being chosen (selection mode, VR-09a). */
  let selecting: string | null = null;
  /** A new person's name is being typed in the row of people, where they will be; added once it can be used. */
  let addingPerson = false;
  /** The row whose reason to check is shown under it, with its button; one at a time (VR-08). */
  let checking: string | null = null;
  let nameProblem: string | null = null;
  /** Small whenever a calculation is shown (user's request 30.12.2026); larger from the handle. */
  let compact = true;

  const present = (): Calculation => history!.present;
  const inSelection = (): boolean => selecting !== null || addingPerson;

  // ---- State changes ----

  /** Applies a change and saves it; the caller renders. A new change ends the previous toast's undo. */
  function tryApply(change: () => Calculation): boolean {
    let next: Calculation;
    try {
      next = change();
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      log('warn', `Muutos hylättiin: ${error.message}`);
      return false;
    }
    if (next === present()) return true;
    history = commit(history!, next);
    toast.hide();
    persist();
    return true;
  }

  function persist(): void {
    stored = true;
    const ok = saveCalculation(store, present());
    if (!ok && saved) log('warn', 'Laskelman tallennus epäonnistui.');
    saved = ok;
  }

  function undoLast(): void {
    if (history === null || !canUndo(history)) return;
    history = undo(history);
    persist();
    // An editor might show a row as it was before; it is closed without saving.
    closeEditor();
    render();
  }

  // ---- Rendering ----

  function render(): void {
    const calc = present();
    const summary = summarize(calc);
    if (selecting !== null && !calc.people.some((p) => p.id === selecting)) selecting = null;
    if (editing?.kind === 'row' && !calc.rows.some((r) => r.id === (editing as { id: string }).id)) closeEditor();
    if (checking !== null && !calc.rows.some((r) => r.id === checking && rowIssues(r).length > 0)) checking = null;
    const target = editing?.kind === 'amount' ? editing.target : null;
    if (target?.kind === 'group' && !calc.groupDiscounts.some((g) => g.id === target.id)) closeEditor();

    ui.title.textContent = calculationTitle(calc);
    ui.time.textContent = readTime(calc.createdAt);
    renderSelectbar(calc);
    renderStatus(summary);
    renderPeople(calc);
    renderItems(calc);
    ui.addRow.hidden = editing?.kind === 'new-row';
    renderTotals(calc, summary);
    startSlides();
    renderSheet(calc, summary);
    ui.saved.textContent = saved
      ? 'Laskelma säilyy tällä laitteella 24 tuntia kuitin lukemisesta. Kuvaa ei tallenneta.'
      : 'Laskelmaa ei voitu tallentaa (tallennustila täynnä?). Se katoaa, jos sovellus suljetaan.';
  }

  function renderStatus(summary: CalculationSummary): void {
    const status = totalStatus(summary);
    ui.statusTotal.className = classes('pill', status.state !== 'ok' && 'warn');
    ui.statusTotal.replaceChildren(icon(status.state === 'ok' ? 'check' : 'warn'), status.text);
    ui.statusIssues.replaceChildren(icon('warn'), issueCountText(summary.rowsWithIssues));
    ui.statusIssues.hidden = summary.rowsWithIssues === 0 || inSelection();
  }

  function colorDot(color: number | null): Element {
    return color === null ? dashedRing('dot unassigned') : element('span', '', `dot pc${color}`);
  }

  // ---- People and the selection mode (VR-09, VR-09a, VR-12) ----

  const chipNodes = new Map<string, HTMLButtonElement>();

  function renderPeople(calc: Calculation): void {
    const chips: HTMLElement[] = calc.people.map((person) => {
      let chip = chipNodes.get(person.id);
      if (chip === undefined) {
        chip = button('');
        chip.addEventListener('click', () => toggleSelecting(person.id));
        chipNodes.set(person.id, chip);
      }
      chip.className = `chip pc${person.color}`;
      chip.replaceChildren(colorDot(person.color), element('span', person.name, 'chip-name'));
      chip.setAttribute('aria-label', `${person.name}, ${rowCountText(personRowCount(calc, person.id))}`);
      chip.setAttribute('aria-pressed', String(selecting === person.id));
      return chip;
    });
    for (const id of chipNodes.keys()) if (!calc.people.some((p) => p.id === id)) chipNodes.delete(id);
    syncChildren(ui.people, addingPerson ? [...chips, ui.personField] : chips);
    ui.personAdd.hidden = calc.people.length >= MAX_PEOPLE;
    renderNaming(calc);
  }

  /** The field for a new person's name, in the place and colour they will have. */
  function renderNaming(calc: Calculation): void {
    ui.view.classList.toggle('naming', addingPerson);
    ui.personField.className = classes('person-field', `pc${nextPersonColor(calc)}`, nameProblem !== null && 'invalid');
    ui.personError.textContent = addingPerson ? (nameProblem ?? '') : '';
    ui.personAdd.setAttribute('aria-label', addingPerson ? 'Peruuta' : 'Lisää henkilö');
  }

  function renderSelectbar(calc: Calculation): void {
    const person = calc.people.find((p) => p.id === selecting);
    // The rows look the same from the first letter of a new person's name to choosing their rows.
    ui.view.classList.toggle('selecting', inSelection());
    ui.topbar.hidden = person !== undefined;
    ui.selectbar.hidden = person === undefined;
    if (person === undefined) return;
    ui.view.dataset.sel = String(person.color);
    ui.selRemove.hidden = calc.people.length < 2;
    ui.selName.classList.toggle('invalid', nameProblem !== null);
    ui.selMeta.classList.toggle('invalid', nameProblem !== null);
    ui.selMeta.textContent = nameProblem ?? selectionText(calc, person.id);
  }

  /** Into a person's selection mode, or out of it (null); a person still without a name is dropped. */
  function enterSelecting(id: string | null): void {
    selecting = id;
    addingPerson = false;
    nameProblem = null;
    const person = id === null ? undefined : present().people.find((p) => p.id === id);
    if (person === undefined) return;
    ui.selName.value = person.name;
    endCheck();
  }

  /** The rows are chosen beside the small summary; a large one would cover them. */
  function renderSelection(): void {
    const from = heightOf(ui.sheet);
    const resizes = !compact && inSelection();
    if (resizes) compact = true;
    render();
    if (resizes) slideHeight(ui.sheet, from);
    revealSelected();
  }

  function toggleSelecting(id: string): void {
    const again = selecting === id;
    if (!leaveEditor() || !leaveSelection()) return;
    enterSelecting(again ? null : id);
    renderSelection();
  }

  /**
   * Takes the name into use on Enter or when the field is left: renames the person, or adds
   * the new one and goes on to choosing their rows (C4); with nothing typed nobody is added.
   * An unusable name stays shown with the reason (VR-09).
   */
  function commitName(): boolean {
    const id = selecting;
    if (id === null && !addingPerson) return true;
    const name = (addingPerson ? ui.personName : ui.selName).value;
    if (addingPerson && name.trim() === '') {
      stopAdding();
      return true;
    }
    nameProblem = personNameProblem(present().people, name, id ?? undefined);
    if (nameProblem === null && id !== null) {
      tryApply(() => renamePerson(present(), id, name));
      ui.selName.value = present().people.find((p) => p.id === id)?.name ?? name;
    } else if (nameProblem === null) {
      let added: string | null = null;
      tryApply(() => {
        const result = addPerson(present(), name);
        added = result.id;
        return result.calc;
      });
      enterSelecting(added);
      ui.personName.blur(); // closes the keyboard
    }
    render();
    revealSelected();
    return nameProblem === null;
  }

  function stopAdding(): void {
    enterSelecting(null);
    ui.personName.blur();
    render();
  }

  /**
   * Out of the selection mode, with the typed name taken into use first: iOS leaves the focus
   * in the field when a button is tapped. A new person's name that cannot be used stays to be
   * corrected (false); an existing person keeps their earlier name. The caller renders.
   */
  function leaveSelection(): boolean {
    if (!inSelection()) return true;
    ui.selName.blur(); // the summary is hidden while the field has the focus
    if (!commitName() && addingPerson) return false;
    enterSelecting(null);
    return true;
  }

  // A tap would focus the field in the iOS way, which moves the page (focusInPlace).
  ui.selName.addEventListener('mousedown', (event) => {
    if (document.activeElement === ui.selName) return;
    event.preventDefault();
    focusInPlace(ui.selName);
    ui.selName.setSelectionRange(ui.selName.value.length, ui.selName.value.length);
  });
  ui.selName.addEventListener('change', commitName);
  ui.selName.addEventListener('input', () => {
    nameProblem = null;
    renderSelectbar(present());
  });
  ui.selName.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') ui.selName.blur();
  });
  ui.selDone.addEventListener('click', () => {
    if (leaveSelection()) render();
  });
  ui.selRemove.addEventListener('click', () => {
    const person = present().people.find((p) => p.id === selecting);
    if (person === undefined || !tryApply(() => removePerson(present(), person.id))) return;
    enterSelecting(null);
    render();
    toast.show(`Poistettu: ${person.name}`, undoLast);
  });

  // The name is typed where the person will be, beside the button (user's request 30.12.2026).
  ui.personAdd.addEventListener('click', () => {
    if (addingPerson) {
      stopAdding(); // the button is ✕ meanwhile
      return;
    }
    if (!leaveEditor() || !leaveSelection()) return;
    toast.hide();
    endCheck();
    addingPerson = true;
    ui.personName.value = '';
    renderSelection();
    focusInPlace(ui.personName);
  });
  // ✕ must not take the focus first: leaving the field would add the person.
  ui.personAdd.addEventListener('mousedown', (event) => {
    if (addingPerson) event.preventDefault();
  });
  ui.personName.addEventListener('blur', () => {
    if (addingPerson) commitName();
  });
  ui.personName.addEventListener('input', () => {
    nameProblem = null;
    renderNaming(present());
  });
  ui.personName.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitName(); // the field keeps the focus when the name has to be corrected
    } else if (event.key === 'Escape') stopAdding();
  });

  // ---- Rows ----

  /** A list item kept by key between renders: its head button and, when open, the editor. */
  function keyedNode(nodes: Map<string, HTMLLIElement>, key: string, onTap: () => void): HTMLLIElement {
    let li = nodes.get(key);
    if (li === undefined) {
      li = element('li', '', 'item');
      li.append(button('', 'item-head'));
      nodes.set(key, li);
    }
    (li.firstElementChild as HTMLButtonElement).onclick = onTap; // set anew: the node may have got another key
    return li;
  }

  /** The node goes on as another row (a new row becomes a real one), so it slides instead of being replaced. */
  function rekey(nodes: Map<string, HTMLLIElement>, from: string, to: string): void {
    const li = nodes.get(from);
    if (li === undefined || nodes.has(to)) return;
    nodes.delete(from);
    nodes.set(to, li);
    li.firstElementChild!.removeAttribute('aria-expanded'); // set again by a row that opens
  }

  /** The row's arrow is kept, not redrawn, so that it turns smoothly both ways. */
  const chevron = (head: Element): Element => head.querySelector('.chev') ?? icon('chevron', 'chev');

  /** Forgets the nodes that are no longer shown. */
  function prune(nodes: Map<string, HTMLLIElement>, shown: readonly HTMLLIElement[]): void {
    const keep = new Set(shown);
    for (const [key, li] of nodes) if (!keep.has(li)) nodes.delete(key);
  }

  const itemNodes = new Map<string, HTMLLIElement>();

  // Opening and closing a drop-down (motion.ts). The row slides from its height before the
  // change; the editor itself moves at once, so nothing the user does waits for the motion.

  /** Rows whose editor was opened or closed since the last render, with their height before it. */
  const resized = new Map<HTMLLIElement, number>();
  /** Rows no longer in the calculation, still shown while they close. */
  const leaving = new Set<HTMLLIElement>();

  /** Where the page was before the first of those changes. */
  let scrollBefore = 0;

  function noteResize(li: HTMLLIElement, from: number): void {
    if (resized.has(li)) return;
    if (resized.size === 0) scrollBefore = window.scrollY;
    resized.set(li, from);
  }

  /** Puts the editor in the open row; elsewhere it waits, hidden, in its store (closeEditor). */
  function placeEditor(li: HTMLLIElement, editor: HTMLFormElement, open: boolean): void {
    if (!open || editor.parentElement === li) return;
    noteResize(li, li.isConnected ? heightOf(li) : 0);
    li.append(editor);
  }

  /** The nodes to show, with removed rows that are still closing at their old places. */
  function withLeaving(parent: Element, nodes: readonly HTMLLIElement[]): HTMLLIElement[] {
    const all = [...nodes];
    for (const child of [...parent.children] as HTMLLIElement[]) {
      if (all.includes(child) || !(leaving.has(child) || resized.has(child))) continue;
      leaving.add(child);
      child.inert = true;
      let previous = child.previousElementSibling as HTMLLIElement | null;
      while (previous !== null && !all.includes(previous)) previous = previous.previousElementSibling as HTMLLIElement | null;
      all.splice(previous === null ? 0 : all.indexOf(previous) + 1, 0, child);
    }
    return all;
  }

  /** After a render: every row whose editor opened or closed slides to its new height. */
  function startSlides(): void {
    for (const [li, from] of resized) {
      if (!leaving.has(li)) slideHeight(li, from);
      else {
        slideHeight(li, from, {
          to: 0,
          onEnd: () => {
            leaving.delete(li);
            li.remove();
          },
        });
      }
    }
    // Between the changes the page was for a moment shorter, and near its end the browser
    // moved it. Every row now has its earlier height, so the earlier place is there again.
    if (resized.size > 0 && window.scrollY !== scrollBefore) window.scrollTo(0, scrollBefore);
    resized.clear();
  }

  function splitBar(calc: Calculation, row: CalcRow): HTMLSpanElement {
    const bar = element('span', '', row.people.length === 0 ? 'split-bar empty' : 'split-bar');
    const colors = new Map(calc.people.map((p) => [p.id, p.color]));
    if (row.people.length === 0) bar.append(element('span'));
    for (const id of row.people) bar.append(element('span', '', `pc${colors.get(id) ?? 0}`));
    return bar;
  }

  function drawRow(calc: Calculation, row: CalcRow): HTMLLIElement {
    const li = keyedNode(itemNodes, row.id, () => tapRow(row.id));
    const open = !inSelection() && editing?.kind === 'row' && editing.id === row.id;
    const picked = selecting !== null && row.people.includes(selecting);
    const issue = rowIssues(row).length > 0;
    // On a receipt typed by hand every row is added; the mark only helps on a read one.
    li.className = classes('item', open && 'open', picked && 'picked', checking === row.id && 'checking', row.added && calc.source !== 'manual' && 'added');
    const head = li.firstElementChild as HTMLButtonElement;
    const text = element('span', '', 'item-text');
    text.append(element('span', rowName(row), 'item-name'), element('span', rowPeopleText(calc, row), row.people.length === 0 ? 'item-who unassigned' : 'item-who'));
    const price = element('span', '', 'item-price');
    if (issue && !open) price.append(element('span', '', 'flag-dot'), element('span', 'tarkistettava', 'visually-hidden'));
    price.append(euros(row.totalCents));
    const cost = element('span', '', 'item-cost');
    cost.append(price);
    const discount = rowDiscountText(row);
    if (discount !== '') cost.append(element('span', discount, 'item-discount'));
    const trailing = inSelection() ? element('span', '', 'check') : chevron(head);
    if (inSelection()) trailing.append(icon('check'));
    syncChildren(head, [splitBar(calc, row), text, cost, trailing]);
    if (inSelection()) {
      head.setAttribute('aria-pressed', String(picked));
      head.removeAttribute('aria-expanded');
    } else {
      head.setAttribute('aria-expanded', String(open));
      head.removeAttribute('aria-pressed');
    }
    placeEditor(li, ui.rowForm, open);
    drawRowCheck(li, row, !open && checking === row.id);
    if (open) renderToggles(calc, row.people);
    return li;
  }

  /**
   * Under the row being checked: why, and a button to say it is right as it is (VR-08). A row
   * without a name has to be opened instead. The other rows to check have only their mark.
   */
  function drawRowCheck(li: HTMLLIElement, row: CalcRow, shown: boolean): void {
    let strip = li.querySelector<HTMLElement>('.row-check');
    if (!shown) {
      strip?.remove();
      return;
    }
    const action = canConfirm(row) ? 'Oikein' : 'Avaa';
    // Kept between renders, so that a tap is never lost to a render in the middle of it.
    if (strip === null || strip.dataset.action !== action) {
      strip?.remove();
      strip = element('div', '', 'row-check');
      strip.dataset.action = action;
      const ok = button('');
      if (action === 'Oikein') ok.append(icon('check'));
      ok.append(action);
      strip.append(element('span'), ok);
      li.firstElementChild!.after(strip);
    }
    strip.firstElementChild!.textContent = issueText(row);
    const ok = strip.lastElementChild as HTMLButtonElement;
    ok.setAttribute('aria-label', `${action}: ${rowName(row)}, ${euros(row.totalCents)}`);
    ok.onclick = () => (action === 'Oikein' ? confirmRow(row.id) : openRow(row.id));
  }

  /** The caller renders; the row then slides to its height without the reason. */
  function endCheck(): void {
    const li = checking === null ? undefined : itemNodes.get(checking);
    if (li !== undefined) noteResize(li, heightOf(li));
    checking = null;
  }

  /** Shows the reason under this row and hides the previous one; the focus goes along (VoiceOver). */
  function showCheck(row: CalcRow | null): void {
    endCheck();
    const li = row === null ? undefined : itemNodes.get(row.id);
    if (row !== null && li !== undefined) {
      noteResize(li, heightOf(li));
      checking = row.id;
    }
    render();
    slideIntoView(li);
    li?.querySelector<HTMLElement>('.row-check button')?.focus({ preventScroll: true });
  }

  /** Oikein: the row is right as it is, and the next one to check follows. */
  function confirmRow(id: string): void {
    if (!leaveEditor()) return;
    const row = present().rows.find((r) => r.id === id);
    if (row === undefined || !tryApply(() => markRowChecked(present(), id))) return;
    const next = nextToCheck(present().rows, id);
    showCheck(next);
    // The button that had the focus is gone.
    if (next === null) (itemNodes.get(id)?.firstElementChild as HTMLElement | undefined)?.focus({ preventScroll: true });
    toast.show(`Tarkistettu: ${rowName(row)}`, () => {
      undoLast();
      if (!inSelection()) showCheck(present().rows.find((r) => r.id === id) ?? null);
    });
  }

  function drawNewRow(calc: Calculation, people: string[]): HTMLLIElement {
    if (calc.rows.length === 0) rekey(itemNodes, EMPTY, NEW_ROW);
    const li = keyedNode(itemNodes, NEW_ROW, () => collapse(submitRow));
    li.className = 'item open new';
    const head = li.firstElementChild as HTMLButtonElement;
    head.setAttribute('aria-expanded', 'true');
    const text = element('span', '', 'item-text');
    text.append(element('span', 'Uusi tuote', 'item-name'));
    syncChildren(head, [element('span', '', 'split-bar empty'), text, element('span', '', 'item-price'), chevron(head)]);
    placeEditor(li, ui.rowForm, true);
    renderToggles(calc, people);
    return li;
  }

  function renderItems(calc: Calculation): void {
    const nodes = calc.rows.map((row) => drawRow(calc, row));
    if (editing?.kind === 'new-row') nodes.push(drawNewRow(calc, editing.people));
    if (nodes.length === 0) {
      // The last row (or a cancelled new one) closes into the empty list's row.
      const closing = [...itemNodes].find(([, li]) => resized.has(li));
      if (closing !== undefined) rekey(itemNodes, closing[0], EMPTY);
      const empty = keyedNode(itemNodes, EMPTY, () => openNewRow());
      empty.className = 'item empty';
      empty.firstElementChild!.replaceChildren(element('span', 'Ei tuotteita. Lisää tuotteet kuitilta.'));
      nodes.push(empty);
    }
    prune(itemNodes, nodes);
    syncChildren(ui.items, withLeaving(ui.items, nodes));
  }

  function tapRow(id: string): void {
    if (inSelection()) {
      ui.selName.blur(); // iOS leaves the keyboard open when a row is tapped
      if (addingPerson && !commitName()) {
        focusInPlace(ui.personName);
        return;
      }
      const person = selecting;
      if (person === null) return; // nothing was typed: the tap only closed the field
      tryApply(() => togglePersonOnRow(present(), id, person));
      render();
      return;
    }
    if (editing?.kind === 'row' && editing.id === id) {
      collapse(finishRow);
      return;
    }
    openRow(id);
  }

  function openRow(id: string): void {
    if (!leaveEditor()) return;
    const row = present().rows.find((r) => r.id === id); // as saved just now
    if (row === undefined) return;
    toast.hide(); // Kumoa never meets an open editor's unsaved fields
    if (checking !== id) endCheck();
    editing = { kind: 'row', id };
    fillRowForm(rowFormValues(row), row);
    render();
    slideIntoView(itemNodes.get(id));
  }

  function openNewRow(): void {
    if (!leaveEditor() || !leaveSelection()) return;
    toast.hide();
    endCheck();
    editing = { kind: 'new-row', people: [] };
    fillRowForm(emptyRowForm(), null);
    render();
    focusInPlace(ui.rowName); // the page moves with the slide, not ahead of it
    slideIntoView(itemNodes.get(NEW_ROW));
  }

  // ---- The row editor (VR-06, VR-07, VR-09a) ----

  const toggleNodes = new Map<string, HTMLButtonElement>();

  /** The Kenelle choices in the open editor. */
  function renderToggles(calc: Calculation, chosen: readonly string[]): void {
    const nodes = calc.people.map((person) => {
      let toggle = toggleNodes.get(person.id);
      if (toggle === undefined) {
        toggle = button('', 'person');
        toggle.addEventListener('click', () => toggleEditorPerson(person.id));
        toggleNodes.set(person.id, toggle);
      }
      toggle.className = `person pc${person.color}`;
      toggle.replaceChildren(colorDot(person.color), person.name);
      toggle.setAttribute('aria-pressed', String(chosen.includes(person.id)));
      return toggle;
    });
    for (const id of toggleNodes.keys()) if (!calc.people.some((p) => p.id === id)) toggleNodes.delete(id);
    syncChildren(ui.rowPeople, nodes);
  }

  /** Who the row is for changes at once (as in the selection mode); for a new row when it is added. */
  function toggleEditorPerson(personId: string): void {
    const e = editing;
    if (e?.kind === 'row') tryApply(() => togglePersonOnRow(present(), e.id, personId));
    else if (e?.kind === 'new-row') {
      const people = e.people.includes(personId) ? e.people.filter((p) => p !== personId) : [...e.people, personId];
      editing = { kind: 'new-row', people: present().people.filter((p) => people.includes(p.id)).map((p) => p.id) };
    }
    render();
  }

  /** The row being edited; null for a new one. */
  function editedRow(): CalcRow | null {
    const e = editing;
    return e?.kind === 'row' ? (present().rows.find((r) => r.id === e.id) ?? null) : null;
  }

  let detailsOpen = false;

  function showDetails(open: boolean): void {
    detailsOpen = open;
    ui.rowMore.setAttribute('aria-expanded', String(open));
    ui.rowDetails.hidden = !open;
  }

  function rowFormFromUi(): RowFormValues {
    return {
      type: rowTypeFor(ui.rowName.value, ui.rowTotal.value, editedRow()),
      name: ui.rowName.value,
      quantity: ui.rowQuantity.value,
      unit: ui.rowUnit.value === 'kg' ? 'kg' : 'pcs',
      unitPrice: ui.rowUnitPrice.value,
      discount: ui.rowDiscount.value,
      deposit: ui.rowDeposit.value,
      total: ui.rowTotal.value,
    };
  }

  function fillRowForm(values: RowFormValues, row: CalcRow | null): void {
    ui.rowName.value = values.name;
    ui.rowQuantity.value = values.quantity;
    ui.rowUnit.value = values.unit;
    ui.rowUnitPrice.value = values.unitPrice;
    ui.rowDiscount.value = values.discount;
    ui.rowDeposit.value = values.deposit;
    ui.rowTotal.value = values.total;
    // Open by itself only when the reason to check the row is there.
    showDetails(row !== null && rowIssues(row).includes('quantity-mismatch'));
    ui.rowIssue.textContent = row === null ? '' : issueText(row);
    ui.rowDelete.textContent = row === null ? 'Peruuta' : 'Poista rivi';
    showRowErrors({});
    updateHint();
  }

  function showRowErrors(errors: Partial<Record<RowField, string>>): void {
    for (const span of ui.rowForm.querySelectorAll<HTMLElement>('[data-error]')) {
      span.textContent = errors[span.dataset.error as RowField] ?? '';
    }
    if (ITEM_ONLY_FIELDS.some((field) => errors[field] !== undefined)) showDetails(true);
  }

  function updateHint(): void {
    const values = rowFormFromUi();
    ui.rowForm.dataset.type = values.type;
    ui.rowReturn.hidden = !looksLikeReturn(values);
    ui.rowHint.textContent = quantityHint(values);
  }

  const groupedRows = (calc: Calculation): number => calc.groupDiscounts.reduce((n, g) => n + g.rowIds.length, 0);

  /**
   * Valmis: saves the fields as one undo step. A row looked at without changes counts as
   * checked. Returns false, with the reasons shown, when the fields are not valid.
   */
  function submitRow(): boolean {
    const e = editing;
    if (e === null || e.kind === 'amount') return true;
    const values = rowFormFromUi();
    // A new row left empty is simply dropped.
    if (e.kind === 'new-row' && e.people.length === 0 && JSON.stringify(values) === JSON.stringify(emptyRowForm())) {
      closeEditor();
      render();
      return true;
    }
    const parsed = parseRowForm(values);
    if (!parsed.ok) {
      showRowErrors(parsed.errors);
      return false;
    }
    const groupedBefore = groupedRows(present());
    let ok = true;
    if (e.kind === 'new-row') {
      ok = tryApply(() => {
        const added = addRow(present(), parsed.fields);
        const next = setRowPeople(added.calc, added.id, e.people);
        rekey(itemNodes, NEW_ROW, added.id); // the row being typed becomes the added one
        return next;
      });
    } else {
      const row = present().rows.find((r) => r.id === e.id);
      if (row !== undefined && changesRow(row, parsed.fields)) ok = tryApply(() => updateRow(present(), e.id, parsed.fields));
      else if (row !== undefined && rowIssues(row).length > 0 && !row.checked) ok = tryApply(() => markRowChecked(present(), e.id));
    }
    if (!ok) {
      showRowErrors({ total: 'Rivin tiedot eivät kelpaa.' });
      return false;
    }
    closeEditor();
    render();
    if (groupedRows(present()) < groupedBefore) toast.show('Rivi poistui ryhmäalennuksesta, koska pullonpalautukselle ei jaeta alennusta.');
    return true;
  }

  /** Valmis on the row being checked goes on to the next one, as Oikein does. */
  function finishRow(): boolean {
    const id = editing?.kind === 'row' ? editing.id : null;
    const inCheck = id !== null && id === checking;
    if (!submitRow()) return false;
    if (inCheck && checking === null) {
      const next = nextToCheck(present().rows, id);
      if (next !== null) showCheck(next);
    }
    return true;
  }

  ui.rowForm.addEventListener('submit', (event) => {
    event.preventDefault(); // never submitted anywhere
    finishRow();
  });
  ui.rowMore.addEventListener('click', () => {
    const from = detailsOpen ? heightOf(ui.rowDetails) : 0;
    showDetails(!detailsOpen);
    if (detailsOpen) {
      slideHeight(ui.rowDetails, from);
      slideIntoView(ui.rowDetails);
    } else {
      ui.rowDetails.hidden = false; // until it has slid closed
      slideHeight(ui.rowDetails, from, { to: 0, onEnd: () => (ui.rowDetails.hidden = !detailsOpen) });
    }
  });
  ui.rowReturn.addEventListener('click', () => {
    ui.rowTotal.value = `-${ui.rowTotal.value.trim()}`;
    updateHint();
  });
  ui.rowForm.addEventListener('input', updateHint);
  ui.rowForm.addEventListener('change', updateHint);
  ui.rowDelete.addEventListener('click', () => {
    const e = editing;
    if (e?.kind === 'new-row') {
      closeEditor();
      render();
      return;
    }
    if (e?.kind !== 'row') return;
    const row = present().rows.find((r) => r.id === e.id);
    if (row === undefined || !tryApply(() => deleteRow(present(), e.id))) return;
    closeEditor();
    render();
    toast.show(`Poistettu: ${rowName(row)}`, undoLast);
  });
  ui.addRow.addEventListener('click', openNewRow);

  // ---- Discounts and the printed total, as rows of their own (VR-06, VR-08) ----

  const totalNodes = new Map<string, HTMLLIElement>();
  const amountKey = (target: AmountTarget): string => (target.kind === 'group' ? `group:${target.id}` : target.kind);

  function drawTotal(target: AmountTarget, name: string, detail: string, amount: string, extra = ''): HTMLLIElement {
    const key = amountKey(target);
    const li = keyedNode(totalNodes, key, () => tapAmount(target));
    const open = editing?.kind === 'amount' && amountKey(editing.target) === key;
    li.className = classes('item total-row', open && 'open', extra);
    const head = li.firstElementChild as HTMLButtonElement;
    const text = element('span', '', 'item-text');
    text.append(element('span', name, 'item-name'), element('span', detail, 'item-who'));
    syncChildren(head, [text, element('span', amount, 'item-price'), chevron(head)]);
    head.setAttribute('aria-expanded', String(open));
    placeEditor(li, ui.amountForm, open);
    return li;
  }

  function renderTotals(calc: Calculation, summary: CalculationSummary): void {
    const nodes: HTMLLIElement[] = [];
    for (const group of calc.groupDiscounts) {
      nodes.push(drawTotal({ kind: 'group', id: group.id }, 'Ryhmäalennus', groupLine(calc, group.rowIds), euros(group.discountCents)));
    }
    const editingPurchase = editing?.kind === 'amount' && editing.target.kind === 'purchase';
    if (calc.purchaseDiscountCents !== 0 || editingPurchase) {
      rekey(totalNodes, ADD_DISCOUNT, 'purchase');
      nodes.push(drawTotal({ kind: 'purchase' }, 'Koko ostoksen alennus', 'jaetaan tuotteille hintojen suhteessa, ei pullonpalautuksille', euros(calc.purchaseDiscountCents)));
    }
    if (!editingPurchase && calc.purchaseDiscountCents === 0) {
      // In the place of the discount's own row, which it turns into when tapped.
      rekey(totalNodes, 'purchase', ADD_DISCOUNT);
      const add = keyedNode(totalNodes, ADD_DISCOUNT, () => openAmount({ kind: 'purchase' }));
      add.className = 'item add-discount';
      add.firstElementChild!.replaceChildren(icon('plus'), element('span', 'Lisää koko ostoksen alennus'));
      nodes.push(add);
    }
    const status = totalStatus(summary);
    nodes.push(
      drawTotal(
        { kind: 'printed' },
        'Kuitin loppusumma',
        differenceNote(summary),
        summary.printedTotalCents === null ? 'ei tiedossa' : euros(summary.printedTotalCents),
        `status-${status.state}`,
      ),
    );
    prune(totalNodes, nodes);
    syncChildren(ui.totals, withLeaving(ui.totals, nodes));
  }

  function tapAmount(target: AmountTarget): void {
    if (editing?.kind === 'amount' && amountKey(editing.target) === amountKey(target)) {
      collapse(submitAmount);
      return;
    }
    openAmount(target);
  }

  function openAmount(target: AmountTarget): void {
    if (!leaveEditor() || !leaveSelection()) return;
    toast.hide();
    endCheck();
    const calc = present();
    const group = target.kind === 'group' ? calc.groupDiscounts.find((g) => g.id === target.id) : undefined;
    const texts =
      target.kind === 'printed'
        ? { info: 'Kuitin YHTEENSÄ-summa. Rivejä ei muuteta sen mukaan; erotus näytetään.', label: 'Loppusumma €', remove: 'Ei tiedossa', value: calc.printedTotalCents }
        : target.kind === 'purchase'
          ? { info: 'Esim. bonus tai kupongit, jotka koskevat koko ostosta. Jaetaan tuotteille niiden hintojen suhteessa.', label: 'Alennus €', remove: 'Poista alennus', value: calc.purchaseDiscountCents === 0 ? null : calc.purchaseDiscountCents }
          : { info: 'Usean rivin yhteinen alennus. Jaetaan ryhmän riveille niiden hintojen suhteessa.', label: 'Alennus €', remove: 'Poista alennus', value: group?.discountCents ?? null };
    editing = { kind: 'amount', target };
    ui.amountInfo.textContent = texts.info;
    ui.amountLabel.textContent = texts.label;
    ui.amountRemove.textContent = texts.remove;
    ui.amountRemove.hidden = texts.value === null;
    ui.amountInput.value = centsInput(texts.value);
    ui.amountError.textContent = '';
    render();
    // Opening an amount to look at it does not raise the keyboard; a new discount is typed at once (as a new row).
    if (target.kind === 'purchase' && texts.value === null) focusInPlace(ui.amountInput);
    slideIntoView(totalNodes.get(amountKey(target)));
  }

  function submitAmount(): boolean {
    const e = editing;
    if (e?.kind !== 'amount') return true;
    const target = e.target;
    const parsed = parseEuroCents(ui.amountInput.value);
    if (!parsed.ok) {
      ui.amountError.textContent = parsed.error;
      return false;
    }
    const cents = parsed.value;
    if (target.kind === 'printed' && cents !== null && cents < 0) {
      ui.amountError.textContent = 'Loppusumma ei voi olla negatiivinen.';
      return false;
    }
    const ok = tryApply(() => {
      if (target.kind === 'printed') return setPrintedTotal(present(), cents);
      if (target.kind === 'purchase') return setPurchaseDiscount(present(), asDiscount(cents ?? 0));
      return cents === null || cents === 0 ? deleteGroupDiscount(present(), target.id) : setGroupDiscount(present(), target.id, asDiscount(cents));
    });
    if (!ok) {
      ui.amountError.textContent = 'Summa ei kelpaa.';
      return false;
    }
    closeEditor();
    render();
    if (target.kind === 'group' && !present().groupDiscounts.some((g) => g.id === target.id)) toast.show('Alennus poistettu.', undoLast);
    return true;
  }

  ui.amountForm.addEventListener('submit', (event) => {
    event.preventDefault();
    submitAmount();
  });
  ui.amountRemove.addEventListener('click', () => {
    const e = editing;
    if (e?.kind !== 'amount') return;
    const target = e.target;
    const ok = tryApply(() =>
      target.kind === 'printed'
        ? setPrintedTotal(present(), null)
        : target.kind === 'purchase'
          ? setPurchaseDiscount(present(), 0)
          : deleteGroupDiscount(present(), target.id),
    );
    if (!ok) return;
    closeEditor();
    render();
    if (target.kind !== 'printed') toast.show('Alennus poistettu.', undoLast);
  });

  // ---- Editors in general ----

  /** The form is free at once; a copy of it closes in the row (the next render starts the slide). */
  function closeEditor(): void {
    editing = null;
    for (const form of [ui.rowForm, ui.amountForm]) {
      if (form.parentElement === ui.editorStore) continue;
      const li = form.parentElement as HTMLLIElement;
      noteResize(li, heightOf(li));
      leaveCopy(form);
      ui.editorStore.append(form);
    }
  }

  /**
   * A tap on the open row's head folds it: valid fields are saved like Valmis, and fields
   * that cannot be saved are given up (the row stays as it was), so there is always a way out.
   */
  function collapse(submit: () => boolean): void {
    if (submit()) return;
    closeEditor();
    render();
  }

  /** Before another action: the open editor is saved, or stays open with its errors (false). */
  function leaveEditor(): boolean {
    if (editing === null) return true;
    return editing.kind === 'amount' ? submitAmount() : submitRow();
  }

  // ---- Status pills ----

  ui.statusTotal.addEventListener('click', () => openAmount({ kind: 'printed' }));
  ui.statusIssues.addEventListener('click', () => {
    const from = checking; // saving the open row may end its check
    if (!leaveEditor()) return;
    // Again: the next one, or closed when there is no other.
    const next = nextToCheck(present().rows, from);
    showCheck(next?.id === checking ? null : next);
  });

  // ---- The fixed summary (VR-13, VR-14) ----

  /** A person's or Jakamatta's name and share; the CSS lays them out for the small and the large summary. */
  function shareParts(mark: Element, name: string, count: string, amount: string): Element[] {
    return [mark, element('span', name, 'share-name'), element('span', count, 'share-count'), element('span', amount, 'share-amount')];
  }

  function renderSheet(calc: Calculation, summary: CalculationSummary): void {
    const sheet = summarySheet(calc, summary);
    ui.sheet.classList.toggle('compact', compact);
    ui.sheetHandle.setAttribute('aria-expanded', String(!compact));
    ui.sheetHandle.setAttribute('aria-label', compact ? 'Suurenna yhteenveto' : 'Pienennä yhteenveto');
    ui.totalBar.replaceChildren(
      ...sheet.bar.map((part) => {
        const span = element('span', '', part.color === null ? 'unassigned' : `pc${part.color}`);
        span.style.flexGrow = String(part.cents); // CSSOM, allowed by the CSP (no inline style attribute)
        return span;
      }),
    );
    ui.shares.replaceChildren(
      ...calc.people.map((person) => {
        const share = sheet.people.find((p) => p.personId === person.id);
        const li = element('li', '', classes('share', `pc${person.color}`, share?.negative === true && 'negative', selecting === person.id && 'selected'));
        // Without an amount the reason is shown with the problem.
        li.append(...shareParts(colorDot(person.color), person.name, rowCountText(personRowCount(calc, person.id)), share?.amount ?? '–'));
        return li;
      }),
    );
    ui.unassigned.hidden = sheet.unassigned === null;
    if (sheet.unassigned !== null) ui.unassigned.replaceChildren(...shareParts(colorDot(null), 'Jakamatta', sheet.unassigned.count, sheet.unassigned.amount));
    ui.sheetProblem.hidden = sheet.problem === null;
    ui.sheetProblem.textContent = sheet.problem ?? '';
    ui.sheetTotal.textContent = sheet.total;
  }

  /** Scrolls a list that scrolls by itself, not the page, so that the node is seen. */
  function revealIn(list: HTMLElement, node: Element | null | undefined): void {
    if (node === null || node === undefined) return;
    const box = list.getBoundingClientRect();
    const own = node.getBoundingClientRect();
    if (own.left < box.left) list.scrollLeft -= box.left - own.left;
    else if (own.right > box.right) list.scrollLeft += own.right - box.right;
    if (own.top < box.top) list.scrollTop -= box.top - own.top;
    else if (own.bottom > box.bottom) list.scrollTop += own.bottom - box.bottom;
  }

  /** With many people: the chosen one, or the name being typed, and their share. */
  function revealSelected(): void {
    revealIn(ui.people, addingPerson ? ui.personField : selecting === null ? null : chipNodes.get(selecting));
    revealIn(ui.shares, ui.shares.querySelector('.selected'));
  }

  // Nothing in the summary does anything else, so all of it is the button; the handle is for the keyboard and VoiceOver.
  ui.sheet.addEventListener('click', () => {
    const from = heightOf(ui.sheet);
    compact = !compact;
    renderSheet(present(), summarize(present()));
    slideHeight(ui.sheet, from);
    revealSelected();
  });
  // The list scrolls clear of the fixed summary, and the toast sits above it.
  let sheetHeight = 0;
  new ResizeObserver(() => {
    const height = Math.ceil(heightOf(ui.sheet));
    document.documentElement.style.setProperty('--sheet-h', `${height}px`);
    // Kept while the summary is hidden, or the page would be shorter for a moment when typing ends, and jump near its end.
    if (height > 0) document.documentElement.style.setProperty('--sheet-space', `${height}px`);
    // Hidden while a name was typed: only now can the person's share be scrolled to.
    if (sheetHeight === 0 && height > 0) revealSelected();
    sheetHeight = height;
  }).observe(ui.sheet);
  // The people stay under the bar at the top, and an opened row comes into view under both.
  const topHeights = new ResizeObserver(() => {
    const style = document.documentElement.style;
    style.setProperty('--top-h', `${Math.max(heightOf(ui.topbar), heightOf(ui.selectbar))}px`);
    style.setProperty('--people-h', `${heightOf(ui.peopleBar)}px`);
  });
  for (const node of [ui.topbar, ui.selectbar, ui.peopleBar]) topHeights.observe(node);
  keepFocusedFieldVisible(ui.view);

  // ---- Top bar and the ⋯ menu (VR-10, VR-11, VR-17) ----

  const menuOpen = (): boolean => ui.menu.matches(':popover-open');

  function closeMenu(): void {
    if (menuOpen()) ui.menu.hidePopover();
  }

  /** A quick action; a toast with Kumoa only when something changed. */
  function quickAction(change: (calc: Calculation) => Calculation, message: string): void {
    closeMenu();
    if (!leaveEditor() || !leaveSelection()) return;
    const before = present();
    if (change(before) === before || !tryApply(() => change(before))) return;
    render();
    toast.show(message, undoLast);
  }

  ui.shareAll.addEventListener('click', () => quickAction(shareAllWithEveryone, 'Kaikki jaettu kaikille tasan.'));
  ui.clearSplitButton.addEventListener('click', () => quickAction(clearSplit, 'Jako tyhjennetty.'));
  ui.toggleReceipt.addEventListener('click', () => {
    closeMenu();
    if (receipt.isOpen) receipt.hide();
    else if (receiptFile !== null) receipt.show(receiptFile);
  });
  ui.clearCalculation.addEventListener('click', () => {
    closeMenu();
    const cleared: CalculationSnapshot = { history: history!, file: receiptFile, stored };
    // A receipt typed by hand and not yet saved leaves the earlier saved calculation alone.
    if (stored) clearCalculation(store);
    log('info', 'Kuitti poistettu.');
    onCleared(cleared);
  });

  ui.recrop.addEventListener('click', () => {
    closeMenu();
    // Valid edits are kept; anything else in an open editor is dropped (as with ‹).
    leaveEditor();
    // The receipt shown below the rows would keep the full-size image in memory during recognition.
    receipt.hide();
    if (receiptFile !== null) onRecrop({ history: history!, file: receiptFile, stored });
  });

  // The menu opens under the ⋯ button (popovertarget); placed here, since it lives in the top layer.
  ui.menu.addEventListener('beforetoggle', (event) => {
    if ((event as ToggleEvent).newState !== 'open') {
      leaveCopy(ui.menu);
      return;
    }
    // A new person's name is taken into use, or dropped when it cannot be.
    if (addingPerson) {
      if (!leaveSelection()) stopAdding();
      render();
    }
    ui.toggleReceipt.hidden = receiptFile === null;
    ui.recrop.hidden = receiptFile === null || !canRecrop(receiptFile);
    ui.toggleReceipt.textContent = receipt.isOpen ? 'Piilota kuitti' : 'Näytä kuitti';
    const anchor = ui.menuButton.getBoundingClientRect();
    ui.menu.style.top = `${Math.round(anchor.bottom + 4)}px`;
    ui.menu.style.right = `${Math.round(document.documentElement.clientWidth - anchor.right)}px`;
  });
  // No closing on scroll: the top bar is sticky, so the ⋯ button stays put (and on iOS the
  // keyboard closing scrolls the page, which would close the menu at once).

  ui.back.addEventListener('click', () => {
    // Valid edits are kept; anything else in an open editor is dropped.
    leaveEditor();
    leaveSelection();
    onBack();
  });

  function reset(): void {
    closeEditor();
    resized.clear(); // another calculation or view comes at once: nothing slides
    endAllSlides();
    closeMenu();
    enterSelecting(null);
    checking = null;
    receipt.hide();
    compact = true;
  }

  return {
    /**
     * Shows a calculation with a fresh undo history. A read receipt is saved at once
     * (it replaces the previous one, VR-17); an empty one started by hand only at its
     * first change, so a stray tap does not delete the saved calculation.
     */
    open(calc: Calculation, options: { newRow?: boolean; saveNow?: boolean; file?: File | null } = {}): void {
      reset();
      history = startHistory(calc);
      receiptFile = options.file ?? null;
      saved = true;
      stored = false;
      if (options.saveNow ?? true) persist();
      render();
      if (options.newRow) openNewRow();
    },
    /** Puts a snapshot back: the calculation, its undo history and its file, saved again if they were. */
    restore(cleared: CalculationSnapshot): void {
      reset();
      history = cleared.history;
      receiptFile = cleared.file;
      saved = true;
      stored = false;
      if (cleared.stored) persist();
      render();
    },
    /** When leaving the view: closes everything and lets the calculation go. */
    close(): void {
      reset();
      history = null;
      receiptFile = null;
    },
  };
}
