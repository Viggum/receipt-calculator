// Kuittilaskuri v2 – ulkoasumalli (U0). Kiinteä esimerkkidata, ei tunnistusta eikä tallennusta.
// Laskenta (versio 2): muiden osuus = ⌊Σ aᵢ/nᵢ⌋; listan ensimmäinen saa jaettujen rivien summasta loput
// (ylimääräiset sentit). Jakamattomat rivit ovat oma summansa: osuudet + jakamatta = T.

const $ = (id) => document.getElementById(id);
const ME = 'p0'; // vain esimerkkidatassa: oletushenkilö "Minä"
const COLORS = 6; // --p0 … --p5

const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const ICON_TRASH =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
const ICON_WARN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/></svg>';

function example() {
  return {
    people: [
      { id: ME, name: 'Minä', color: 0 },
      { id: 'p1', name: 'Mika', color: 1 },
      { id: 'p2', name: 'Jenna', color: 2 },
    ],
    nextPerson: 3,
    nextRow: 20,
    printedTotal: 1822,
    rows: [
      row(1, 'Maito 1 l', 1, 'kpl', 119, 119, [ME]),
      row(2, 'Ruisleipä', 1, 'kpl', 179, 179, [ME, 'p1']),
      row(3, 'Kananfilee 600 g', 1, 'kpl', 549, 549, ['p1', 'p2']),
      row(4, 'Banaani', 0.456, 'kg', 219, 100, ['p2']),
      row(5, 'Juusto 300 g', 1, 'kpl', 289, 289, [ME, 'p2'], 'Hinta tunnistettiin epävarmasti. Tarkista kuitista.'),
      row(6, 'Tomaatti 500 g', 1, 'kpl', 199, 199, []),
      row(7, 'Jogurtti', 2, 'kpl', 99, 198, [ME, 'p1', 'p2']),
      row(8, 'Suklaa', 1, 'kpl', 229, 229, ['p1'], 'Nimi tunnistettiin epävarmasti.'),
      { ...row(9, 'Pullonpalautus', null, null, null, -40, [ME]), kind: 'return' },
    ],
  };
}

function row(id, name, qty, unit, unitPrice, total, who, flag = null) {
  return { id: 'r' + id, kind: 'item', name, qty, unit, unitPrice, discount: 0, deposit: 0, total, who, flag };
}

let state = example();
const ui = { view: 'start', expanded: null, selecting: null, compact: false, adding: false, toast: null };

// ---------- Rahat ----------

function eur(cents, withUnit = true) {
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(cents);
  const text = `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
  return withUnit ? `${text} €` : text;
}

function parseCents(text) {
  const clean = String(text).trim().replace('−', '-').replace(/\s|€/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{0,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function split() {
  const ids = state.people.map((p) => p.id);
  const first = ids[0];
  let L = 1;
  for (let n = 2; n <= ids.length; n++) L = (L * n) / gcd(L, n);
  const exact = Object.fromEntries(ids.map((id) => [id, 0])); // yksikkö 1/L senttiä
  let total = 0;
  let assigned = 0;
  let unassignedCents = 0;
  let unassigned = 0;
  for (const r of state.rows) {
    total += r.total;
    const who = r.who.filter((id) => ids.includes(id));
    if (who.length === 0) {
      unassigned++;
      unassignedCents += r.total;
      continue;
    }
    assigned += r.total;
    for (const id of who) exact[id] += (r.total * L) / who.length;
  }
  const shares = {};
  let rest = 0;
  for (const id of ids) {
    if (id === first) continue;
    shares[id] = Math.floor(exact[id] / L);
    rest += shares[id];
  }
  shares[first] = assigned - rest;
  return { total, shares, unassigned, unassignedCents };
}

// ---------- Apu ----------

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const person = (id) => state.people.find((p) => p.id === id);
const colorVar = (p) => `var(--p${p.color})`;
const snapshot = () => structuredClone(state);

function showToast(text, undo) {
  ui.toast = { text, undo };
  const el = $('toast');
  el.innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button" id="toast-undo">Kumoa</button>' : ''}`;
  el.hidden = false;
  el.style.bottom = `${$('sheet').offsetHeight + 12}px`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => (el.hidden = true), 5000);
  if (undo) {
    $('toast-undo').onclick = () => {
      state = undo;
      el.hidden = true;
      renderCalc();
    };
  }
}

// ---------- Näkymät ----------

function go(view) {
  ui.view = view;
  for (const v of ['start', 'crop', 'reading', 'calc']) $(`view-${v}`).hidden = v !== view;
  $('mock-panel').hidden = true;
  $('mock-toggle').setAttribute('aria-expanded', 'false');
  if (view === 'crop') renderCrop();
  if (view === 'calc') renderCalc();
  if (view === 'reading') runReading();
  window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-goto]');
  if (target) go(target.dataset.goto);
  const themeBtn = e.target.closest('[data-theme-set]');
  if (themeBtn) {
    if (themeBtn.dataset.themeSet) document.documentElement.dataset.theme = themeBtn.dataset.themeSet;
    else delete document.documentElement.dataset.theme;
  }
  if (!e.target.closest('#menu') && !e.target.closest('#menu-btn')) closeMenu();
});

$('mock-toggle').onclick = () => {
  const panel = $('mock-panel');
  panel.hidden = !panel.hidden;
  $('mock-toggle').setAttribute('aria-expanded', String(!panel.hidden));
};

$('mock-reset').onclick = () => {
  state = example();
  ui.expanded = null;
  ui.selecting = null;
  go('calc');
};

// ---------- Tunnistus (näennäinen) ----------

function runReading() {
  const steps = ['Luetaan kuittia', 'Etsitään tekstirivejä', 'Tunnistetaan tuotteet'];
  let i = 0;
  $('reading-fill').style.width = '0';
  $('reading-step').textContent = steps[0];
  clearInterval(runReading.timer);
  runReading.timer = setInterval(() => {
    i++;
    $('reading-fill').style.width = `${Math.min(100, i * 34)}%`;
    if (i < steps.length) $('reading-step').textContent = steps[i];
    if (i > steps.length) {
      clearInterval(runReading.timer);
      if (ui.view === 'reading') go('calc');
    }
  }, 550);
}

// ---------- Rajaus ----------

const crop = { rotation: 0, corners: null, active: null };

function cropBounds() {
  // Kuvan ala viewBoxissa (300 × 400) käännön jälkeen.
  if (crop.rotation % 180 === 0) return { x: 0, y: 0, w: 300, h: 400 };
  const w = 300;
  const h = (300 * 300) / 400;
  return { x: 0, y: (400 - h) / 2, w, h };
}

function resetCorners() {
  const b = cropBounds();
  const ix = b.w * 0.08;
  const iy = b.h * 0.06;
  crop.corners = [
    [b.x + ix, b.y + iy],
    [b.x + b.w - ix, b.y + iy],
    [b.x + b.w - ix, b.y + b.h - iy],
    [b.x + ix, b.y + b.h - iy],
  ];
}

function renderCrop() {
  if (!crop.corners) resetCorners();
  const photo = $('photo');
  if (crop.rotation % 180 === 0) {
    photo.setAttribute('transform', `rotate(${crop.rotation} 150 200)`);
  } else {
    const s = 300 / 400;
    photo.setAttribute('transform', `translate(150 200) rotate(${crop.rotation}) scale(${s}) translate(-150 -200)`);
  }
  const pts = crop.corners.map((c) => c.join(',')).join(' ');
  $('crop-outline').setAttribute('points', pts);
  const [a, b, c, d] = crop.corners;
  $('crop-shade').setAttribute('d', `M0 0H300V400H0Z M${a} L${b} L${c} L${d} Z`);
  $('crop-handles').innerHTML = crop.corners
    .map(
      ([x, y], i) =>
        `<circle class="crop-handle-hit" data-corner="${i}" cx="${x}" cy="${y}" r="24"/>` +
        `<circle class="crop-handle${crop.active === i ? ' active' : ''}" cx="${x}" cy="${y}" r="9"/>`,
    )
    .join('');
}

function svgPoint(svg, e) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

const cropSvg = $('crop-svg');
cropSvg.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest('[data-corner]');
  if (!hit) return;
  crop.active = Number(hit.dataset.corner);
  cropSvg.setPointerCapture(e.pointerId);
  renderCrop();
});
cropSvg.addEventListener('pointermove', (e) => {
  if (crop.active === null) return;
  const b = cropBounds();
  const p = svgPoint(cropSvg, e);
  crop.corners[crop.active] = [
    Math.max(b.x, Math.min(b.x + b.w, p.x)),
    Math.max(b.y, Math.min(b.y + b.h, p.y)),
  ];
  renderCrop();
});
const endDrag = () => {
  crop.active = null;
  renderCrop();
};
cropSvg.addEventListener('pointerup', endDrag);
cropSvg.addEventListener('pointercancel', endDrag);

$('crop-rotate').onclick = () => {
  crop.rotation = (crop.rotation + 90) % 360;
  resetCorners();
  renderCrop();
};
$('crop-go').onclick = () => go('reading');

// ---------- Laskelma ----------

function renderCalc() {
  const selecting = ui.selecting && person(ui.selecting);
  if (ui.selecting && !selecting) ui.selecting = null;
  $('view-calc').classList.toggle('selecting', Boolean(selecting));
  $('topbar').hidden = Boolean(selecting);
  $('selectbar').hidden = !selecting;
  if (selecting) renderSelectbar(selecting);
  renderStatus();
  renderPeople();
  renderItems();
  renderSheet();
}

function renderStatus() {
  const { total } = split();
  const diff = total - state.printedTotal;
  const flagged = state.rows.filter((r) => r.flag).length;
  const parts = [];
  if (diff === 0) {
    parts.push(`<span class="pill">${ICON_CHECK}Täsmää kuitin summaan ${eur(state.printedTotal)}</span>`);
  } else {
    parts.push(
      `<span class="pill warn">${ICON_WARN}Erotus ${diff > 0 ? '+' : ''}${eur(diff)} kuitin summaan ${eur(state.printedTotal)}</span>`,
    );
  }
  if (flagged > 0) {
    parts.push(`<button type="button" class="pill warn" id="next-flag">${flagged} tarkistettavaa</button>`);
  }
  $('status').innerHTML = parts.join('');
  const next = $('next-flag');
  if (next) {
    next.onclick = () => {
      const first = state.rows.find((r) => r.flag);
      ui.expanded = first.id;
      renderItems();
      document.querySelector(`[data-row="${first.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
  }
}

function renderPeople() {
  const counts = Object.fromEntries(state.people.map((p) => [p.id, 0]));
  for (const r of state.rows) for (const id of r.who) if (id in counts) counts[id]++;
  const chips = state.people.map(
    (p) =>
      `<button type="button" class="person" data-person="${p.id}" style="--c:${colorVar(p)}" aria-pressed="${ui.selecting === p.id}">` +
      `<span class="dot"></span>${esc(p.name)}<span class="count">${counts[p.id]}</span></button>`,
  );
  chips.push(
    ui.adding
      ? `<input class="person-input" id="person-input" placeholder="Nimi" maxlength="40" autocomplete="off" enterkeyhint="done" />`
      : `<button type="button" class="person-add" id="person-add">${ICON_PLUS}Lisää henkilö</button>`,
  );
  $('people').innerHTML = chips.join('');

  for (const btn of $('people').querySelectorAll('[data-person]')) {
    btn.onclick = () => {
      ui.selecting = ui.selecting === btn.dataset.person ? null : btn.dataset.person;
      ui.expanded = null;
      renderCalc();
    };
  }
  const add = $('person-add');
  if (add) {
    add.onclick = () => {
      ui.adding = true;
      renderPeople();
      $('person-input').focus();
    };
  }
  const input = $('person-input');
  if (input) {
    const commit = () => {
      const name = input.value.trim();
      if (name === '') {
        ui.adding = false;
        renderPeople();
        return;
      }
      if (nameTaken(name)) {
        input.classList.add('invalid');
        return;
      }
      const id = 'p' + state.nextPerson++;
      const color = state.people.length % COLORS;
      state.people.push({ id, name, color });
      ui.adding = false;
      ui.selecting = id; // uusi henkilö: valitaan heti hänen tuotteensa
      renderCalc();
    };
    input.onkeydown = (e) => {
      input.classList.remove('invalid');
      if (e.key === 'Enter') commit();
      if (e.key === 'Escape') {
        ui.adding = false;
        renderPeople();
      }
    };
    input.onblur = () => {
      if (ui.adding) commit();
    };
  }
}

function nameTaken(name, exceptId = null) {
  const key = name.trim().toLocaleLowerCase('fi');
  return state.people.some((p) => p.id !== exceptId && p.name.toLocaleLowerCase('fi') === key);
}

function whoText(r) {
  const names = r.who.map(person).filter(Boolean);
  if (names.length === 0) return '<span class="unassigned">Jakamatta</span>';
  return names.map((p) => esc(p.name)).join(', ');
}

function splitBar(r) {
  const names = r.who.map(person).filter(Boolean);
  if (names.length === 0) return '<span class="split-bar empty"><span></span></span>';
  return `<span class="split-bar">${names.map((p) => `<span style="--c:${colorVar(p)}"></span>`).join('')}</span>`;
}

function renderItems() {
  const sel = ui.selecting;
  $('items').innerHTML = state.rows
    .map((r) => {
      const open = !sel && ui.expanded === r.id;
      const picked = sel && r.who.includes(sel);
      const trailing = sel ? `<span class="check">${ICON_CHECK}</span>` : ICON_CHEV;
      return (
        `<li class="item${open ? ' open' : ''}${picked ? ' picked' : ''}" data-row="${r.id}">` +
        `<button type="button" class="item-head" aria-expanded="${open}"${sel ? ` aria-pressed="${Boolean(picked)}"` : ''}>` +
        splitBar(r) +
        `<span><span class="item-name">${esc(r.name || 'Nimetön tuote')}</span><span class="item-who">${whoText(r)}</span></span>` +
        `<span class="item-price">${r.flag ? '<span class="flag-dot" aria-label="Tarkistettava"></span>' : ''}${eur(r.total, false)}</span>` +
        trailing +
        `</button>` +
        (open ? editPanel(r) : '') +
        `</li>`
      );
    })
    .join('');

  for (const li of $('items').children) {
    const id = li.dataset.row;
    li.querySelector('.item-head').onclick = () => {
      if (ui.selecting) togglePick(id);
      else {
        ui.expanded = ui.expanded === id ? null : id;
        renderItems();
      }
    };
    if (ui.expanded === id && !ui.selecting) wireEdit(li, id);
  }
}

function togglePick(id) {
  const r = state.rows.find((x) => x.id === id);
  r.who = r.who.includes(ui.selecting) ? r.who.filter((w) => w !== ui.selecting) : [...r.who, ui.selecting];
  renderCalc();
}

function qtyText(r) {
  if (r.qty === null) return '';
  return String(r.qty).replace('.', ',');
}

function editPanel(r) {
  const flag = r.flag ? `<p class="flag-note">${esc(r.flag)}</p>` : '';
  const toggles = state.people
    .map(
      (p) =>
        `<button type="button" class="person" data-toggle="${p.id}" style="--c:${colorVar(p)}" aria-pressed="${r.who.includes(p.id)}">` +
        `<span class="dot"></span>${esc(p.name)}</button>`,
    )
    .join('');
  const isReturn = r.kind === 'return';
  return (
    `<div class="item-edit">${flag}` +
    `<div class="fields">` +
    `<label class="field wide">Nimi<input data-f="name" value="${esc(r.name)}" autocomplete="off" /></label>` +
    (isReturn
      ? ''
      : `<label class="field">Määrä${r.unit ? ` (${esc(r.unit)})` : ''}<input class="num-input" data-f="qty" inputmode="decimal" value="${qtyText(r)}" /></label>` +
        `<label class="field">Yksikköhinta<input class="num-input" data-f="unitPrice" inputmode="decimal" value="${r.unitPrice === null ? '' : eur(r.unitPrice, false)}" /></label>` +
        `<label class="field">Alennus<input class="num-input" data-f="discount" inputmode="decimal" value="${eur(r.discount, false)}" /></label>` +
        `<label class="field">Pantti<input class="num-input" data-f="deposit" inputmode="decimal" value="${eur(r.deposit, false)}" /></label>`) +
    `<label class="field wide">Rivin summa<input class="num-input" data-f="total" inputmode="decimal" value="${eur(r.total, false)}" /></label>` +
    `</div>` +
    `<p class="edit-label">Kenelle</p><div class="who-toggles">${toggles}</div>` +
    `<div class="edit-foot"><button type="button" class="row-delete" data-delete>Poista rivi</button>` +
    `<button type="button" class="row-close" data-close>Valmis</button></div>` +
    `</div>`
  );
}

function wireEdit(li, id) {
  const r = state.rows.find((x) => x.id === id);
  for (const input of li.querySelectorAll('[data-f]')) {
    input.oninput = () => {
      const f = input.dataset.f;
      if (f === 'name') r.name = input.value;
      else if (f === 'qty') r.qty = Number(input.value.replace(',', '.')) || null;
      else {
        const cents = parseCents(input.value);
        if (cents === null) return;
        r[f] = cents;
      }
      r.flag = null; // käyttäjä tarkisti rivin
      const head = li.querySelector('.item-head');
      head.querySelector('.item-name').textContent = r.name || 'Nimetön tuote';
      head.querySelector('.item-price').innerHTML = eur(r.total, false);
      li.querySelector('.flag-note')?.remove();
      renderStatus();
      renderSheet();
    };
  }
  for (const btn of li.querySelectorAll('[data-toggle]')) {
    btn.onclick = () => {
      const pid = btn.dataset.toggle;
      r.who = r.who.includes(pid) ? r.who.filter((w) => w !== pid) : [...r.who, pid];
      btn.setAttribute('aria-pressed', String(r.who.includes(pid)));
      li.querySelector('.split-bar').outerHTML = splitBar(r);
      li.querySelector('.item-who').innerHTML = whoText(r);
      renderPeople();
      renderSheet();
    };
  }
  li.querySelector('[data-delete]').onclick = () => {
    const before = snapshot();
    state.rows = state.rows.filter((x) => x.id !== id);
    ui.expanded = null;
    renderCalc();
    showToast(`${r.name || 'Rivi'} poistettu`, before);
  };
  li.querySelector('[data-close]').onclick = () => {
    ui.expanded = null;
    renderItems();
  };
}

function renderSelectbar(p) {
  const picked = state.rows.filter((r) => r.who.includes(p.id));
  const { shares } = split();
  const bar = $('selectbar');
  bar.style.setProperty('--sel', colorVar(p));
  $('view-calc').style.setProperty('--sel', colorVar(p));
  const nameField = `<input class="sel-name" id="sel-name" value="${esc(p.name)}" aria-label="Nimi" maxlength="40" autocomplete="off" />`;
  bar.innerHTML =
    `<div class="sel-who"><span class="sel-dot"></span><div class="sel-text">${nameField}` +
    `<span class="sel-meta">Napauta tuotteet · ${picked.length} valittu · ${eur(shares[p.id])}</span></div></div>` +
    (state.people.length < 2 ? '<span></span>' : `<button type="button" class="sel-remove" id="sel-remove" aria-label="Poista henkilö">${ICON_TRASH}</button>`) +
    `<button type="button" class="sel-done" id="sel-done">Valmis</button>`;

  $('sel-done').onclick = () => {
    ui.selecting = null;
    renderCalc();
  };
  const remove = $('sel-remove');
  if (remove) {
    remove.onclick = () => {
      const before = snapshot();
      state.people = state.people.filter((x) => x.id !== p.id);
      for (const r of state.rows) r.who = r.who.filter((w) => w !== p.id);
        ui.selecting = null;
      renderCalc();
      showToast(`${p.name} poistettu`, before);
    };
  }
  const name = $('sel-name');
  if (name) {
    name.oninput = () => {
      const value = name.value.trim();
      const ok = value !== '' && !nameTaken(value, p.id);
      name.classList.toggle('invalid', !ok);
      if (ok) {
        p.name = value;
        renderPeople();
        renderItemsWhoOnly();
        renderSheet();
      }
    };
  }
}

function renderItemsWhoOnly() {
  for (const li of $('items').children) {
    const r = state.rows.find((x) => x.id === li.dataset.row);
    li.querySelector('.item-who').innerHTML = whoText(r);
  }
}

function renderSheet() {
  const { total, shares, unassigned, unassignedCents } = split();
  const parts = state.people.map((p) => ({ c: `var(--p${p.color})`, v: Math.max(0, shares[p.id]) }));
  if (unassignedCents > 0) parts.push({ c: 'var(--line)', v: unassignedCents });
  const sum = parts.reduce((a, b) => a + b.v, 0) || 1;
  const bar = parts.map((x) => `<span style="--c:${x.c};flex-grow:${x.v / sum}"></span>`).join('');

  const rows = state.people.map(
    (p) =>
      `<li class="owe${shares[p.id] < 0 ? ' negative' : ''}" style="--c:${colorVar(p)}"><span class="dot"></span>` +
      `<span class="owe-name">${esc(p.name)}</span><span class="owe-amount">${eur(shares[p.id])}</span></li>`,
  );
  if (unassigned > 0) {
    rows.push(
      `<li class="owe unassigned-row"><span class="dot"></span>` +
        `<span class="owe-name">Jakamatta<span class="owe-verb">${unassigned} ${unassigned === 1 ? 'tuote' : 'tuotetta'}</span></span>` +
        `<span class="owe-amount">${eur(unassignedCents)}</span></li>`,
    );
  }

  const sheet = $('sheet');
  sheet.classList.toggle('compact', ui.compact);
  sheet.innerHTML =
    `<button type="button" class="sheet-handle" id="sheet-handle" aria-label="${ui.compact ? 'Näytä yhteenveto' : 'Pienennä yhteenveto'}" aria-expanded="${!ui.compact}"></button>` +
    `<div class="total-bar">${bar}</div>` +
    `<ul class="owes">${rows.join('')}</ul>` +
    `<div class="sheet-meta"><span>Kuitti yhteensä</span><strong>${eur(total)}</strong></div>`;
  $('sheet-handle').onclick = () => {
    ui.compact = !ui.compact;
    renderSheet();
  };
  // Lista ei jää yhteenvedon alle.
  $('calc-body').style.paddingBottom = `${sheet.offsetHeight + 24}px`;
}

// ---------- Valikko ----------

function closeMenu() {
  $('menu').hidden = true;
  $('menu-btn').setAttribute('aria-expanded', 'false');
}

$('menu-btn').onclick = () => {
  const menu = $('menu');
  menu.hidden = !menu.hidden;
  $('menu-btn').setAttribute('aria-expanded', String(!menu.hidden));
};

$('menu').onclick = (e) => {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  closeMenu();
  const before = snapshot();
  if (action === 'all-equal') {
    const ids = state.people.map((p) => p.id);
    for (const r of state.rows) r.who = [...ids];
    renderCalc();
    showToast('Kaikki jaettu kaikille tasan', before);
  } else if (action === 'clear-split') {
    for (const r of state.rows) r.who = [];
    renderCalc();
    showToast('Jako tyhjennetty', before);
  } else if (action === 'recrop') {
    go('crop');
  } else if (action === 'show-receipt') {
    showToast('Mallissa kuitti ei avaudu', null);
  } else if (action === 'clear-all') {
    state = example();
    go('start');
  }
};

$('add-row').onclick = () => {
  const id = 'r' + state.nextRow++;
  state.rows.push({ id, kind: 'item', name: '', qty: 1, unit: 'kpl', unitPrice: 0, discount: 0, deposit: 0, total: 0, who: [], flag: null });
  ui.selecting = null;
  ui.expanded = id;
  renderCalc();
  const li = document.querySelector(`[data-row="${id}"]`);
  li?.scrollIntoView({ block: 'center' });
  li?.querySelector('[data-f="name"]')?.focus();
};

window.addEventListener('resize', () => {
  if (ui.view === 'calc') renderSheet();
});

const params = new URLSearchParams(location.search);
if (params.get('theme')) document.documentElement.dataset.theme = params.get('theme');
if (params.get('select')) ui.selecting = params.get('select');
if (params.get('open')) ui.expanded = params.get('open');
go(params.get('view') ?? 'start');
