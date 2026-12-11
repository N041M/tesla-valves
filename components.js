// Components shared by the landing page and the stylebook. Each function takes the elements it works on, so both pages run the same code.

const storeLink = (q) => `store/?q=${encodeURIComponent(q)}`;
const valveLink = (name) => `valve/?v=${encodeURIComponent(name)}`;

// Changes that happen without a page load are read out from one status line that is not drawn.
const statusLine = document.createElement('p');
statusLine.className = 'visually-hidden';
statusLine.setAttribute('role', 'status');
document.body.append(statusLine);
let statusTimer = 0;

// An open modal dialog makes the rest of the page inert, so the line moves into the dialog before it speaks. The line is emptied and filled a moment later, so a message that repeats is read again.
function announce(text) {
  const host = document.querySelector('dialog:modal') ?? document.body;
  if (statusLine.parentElement !== host) host.append(statusLine);
  statusLine.textContent = '';
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { statusLine.textContent = text; }, 100);
}

const found = (n) => (n ? `${n} ${n === 1 ? 'valve' : 'valves'} found` : 'No valves found');

// A search result row shows the designation, type and price, and links to the valve's page.
function valveRow(valve, className) {
  const a = document.createElement('a');
  a.className = className;
  a.href = valveLink(valve.name);
  for (const [cls, text] of [['valve-name', valve.name], ['valve-type', valve.type], ['valve-price', valve.price]]) {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    a.append(span);
  }
  return a;
}

// Generic envelope outlines with orange dimension lines for height and width. Each is a drawing of a kind of valve, not a measured one.
const valveOutlines = {
  tall: '<path d="M15 82V30Q15 8 30 8Q45 8 45 30V82Z"/><path d="M28 8V3h4v5"/><rect x="22" y="34" width="16" height="30"/><rect x="13" y="82" width="34" height="14"/><path d="M20 96v12M27 96v12M33 96v12M40 96v12"/><path class="dim" d="M55 3V108M52 3h6M52 108h6M15 115H45M15 112v6M45 112v6"/>',
  mini: '<path d="M21 90V22Q21 10 30 10Q39 10 39 22V90Z"/><path d="M29 10V4h2v6"/><rect x="25" y="30" width="10" height="26"/><path d="M23 90v18M26.5 90v18M30 90v18M33.5 90v18M37 90v18"/><path class="dim" d="M55 4V108M52 4h6M52 108h6M21 115H39M21 112v6M39 112v6"/>',
  bulb: '<path d="M19 82V72Q8 60 8 40Q8 9 30 9Q52 9 52 40Q52 60 41 72V82Z"/><path d="M28 9V3h4v6"/><rect x="22" y="26" width="16" height="34"/><rect x="15" y="82" width="30" height="14"/><path d="M20 96v12M27 96v12M33 96v12M40 96v12"/><path class="dim" d="M57 3V108M54 3h6M54 108h6M8 115H52M8 112v6M52 112v6"/>',
};

// Returns a valve card: a paper sheet with the designation and stock count, the type, the outline beside the spec rows, and the price with Add to cart.
// The designation links to the valve's page and its link covers the card, while Add to cart stays a separate control on top.
// For a valve on sale, sale is 'beside', which puts the On sale tag beside the designation, or 'above' or 'above-more', which put it above the designation. Each shows the old price struck through.
// 'above-more' is for the sale card in the hero when more than one valve is on sale: a round cart button adds the valve shown, and See more opens the valves on sale.
// The designation is a heading at the level given by heading, so the cards are listed in the page's outline.
function valveCard(valve, sale, heading = 'h3') {
  const card = document.createElement('article');
  card.className = `card paper${sale ? ` sale ${sale.startsWith('above') ? 'tag-above' : ''}` : ''}`;
  const tag = sale ? '<span class="tag">On sale</span>' : '';
  const was = sale ? `<span class="was">${valve.was}</span>` : '';
  const add = sale === 'above-more'
    ? `<button class="pill pill-orange pill-small add cart-button" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.3 11h10.3L20 8H6.4"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg></button><a class="pill pill-small pill-line" href="store/?sale" aria-label="See more valves on sale">See more</a>`
    : '<button class="pill pill-orange pill-small add" type="button">Add to cart</button>';
  card.innerHTML = `
    <div class="head"><div class="who"><${heading} class="card-title"><a class="valve-name" href="${valveLink(valve.name)}"></a></${heading}>${tag}</div><span class="stock"></span></div>
    <span class="valve-type"></span>
    <svg class="outline" viewBox="0 0 62 120" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${valveOutlines[valve.shape]}</svg>
    <dl class="spec"><dt>Heater</dt><dd></dd><dt>Base</dt><dd></dd><dt>Equivalent</dt><dd></dd></dl>
    <div class="foot"><span class="valve-price">${was}<span></span></span>${add}</div>`;
  card.querySelector('.valve-name').textContent = valve.name;
  card.querySelector('.stock').textContent = valve.stock;
  card.querySelector('.valve-type').textContent = valve.type;
  card.querySelectorAll('.spec dd').forEach((dd, i) => { dd.textContent = [valve.heater, valve.base, valve.equiv][i]; });
  card.querySelector('.valve-price > span:last-child').textContent = valve.price;
  card.querySelector('.cart-button')?.setAttribute('aria-label', `Add ${valve.name} to cart`);
  return card;
}

// Fills a store preview carousel with cards. It moves only when the visitor moves it: by swiping or scrolling the row, or with the arrows, which move it one card at a time and go round at the ends.
function valveCarousel(carousel, valves) {
  const track = carousel.querySelector('.track');
  track.append(...valves.map((valve) => valveCard(valve)));
  const step = () => track.lastElementChild.offsetWidth + parseFloat(getComputedStyle(track).columnGap);
  function go(dir) {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    const atStart = track.scrollLeft <= 2;
    const behavior = calmMotion() ? 'auto' : 'smooth';
    if (dir > 0 && atEnd) track.scrollTo({ left: 0, behavior });
    else if (dir < 0 && atStart) track.scrollTo({ left: track.scrollWidth, behavior });
    else track.scrollBy({ left: dir * step(), behavior });
  }
  carousel.querySelector('.prev').addEventListener('click', () => go(-1));
  carousel.querySelector('.next').addEventListener('click', () => go(1));
  // The browser does not scroll the row when focus lands in a card that is already partly on screen, so the row brings that card fully into view.
  track.addEventListener('focusin', (e) => {
    const card = e.target.closest('.card');
    const r = card.getBoundingClientRect();
    const row = track.getBoundingClientRect();
    if (r.left < row.left || r.right > row.right) card.scrollIntoView({ inline: 'start', block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
  });
}

// Fills the store catalogue with a card for each valve, or says that none matched. A valve on sale has the On sale tag beside its designation.
// The first fill comes with the page. Each later fill follows a change the visitor made, so it reads out how many valves are shown.
function valveCatalogue(catalogue, valves) {
  if (catalogue.hasChildNodes()) announce(found(valves.length));
  catalogue.replaceChildren(...valves.map((valve) => valveCard(valve, valve.was ? 'beside' : undefined, 'h2')));
  if (valves.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'no-results';
    empty.textContent = 'No valves found';
    catalogue.append(empty);
  }
}

// The number of pins on the base of each outline in valveOutlines.
const outlinePins = { tall: 4, mini: 5, bulb: 4 };

// Draws a base seen from below, with its pins spread round a ring and numbered in order. Like the outlines, it is a drawing of a kind of base, not a measured one.
function baseDrawing(pins) {
  const ring = Array.from({ length: pins }, (_, i) => {
    const a = ((-120 + (i * 240) / (pins - 1)) * Math.PI) / 180;
    const x = (50 + 28 * Math.sin(a)).toFixed(1);
    const y = (50 - 28 * Math.cos(a)).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="6.5"/><text x="${x}" y="${(+y + 2.2).toFixed(1)}" text-anchor="middle">${i + 1}</text>`;
  }).join('');
  return `<svg class="base" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="M50 6v8"/>${ring}</svg>`;
}

// Returns the content of a valve's page: the outline and base on the left, and the designation, type, price, stock, Add to cart and specifications on the right.
// Under them a table gives the test result of each valve in stock. The measurements on the outline read XX mm until the valve data exists.
function valvePage(valve) {
  const page = document.createElement('div');
  page.className = 'valve-page';
  page.innerHTML = `
    <div class="valve-art">
      <figure><svg class="outline" viewBox="0 0 84 126" aria-hidden="true">${valveOutlines[valve.shape]}<text x="59" y="58">XX mm</text><text x="30" y="124" text-anchor="middle">XX mm</text></svg><figcaption>Outline</figcaption></figure>
      <figure>${baseDrawing(outlinePins[valve.shape])}<figcaption>Base from below</figcaption></figure>
    </div>
    <div class="valve-info">
      <div class="valve-title"><h1 class="valve-name"></h1><p class="valve-type"></p></div>
      <div class="valve-buy"><span class="valve-price">${valve.was ? '<span class="was"></span>' : ''}<span></span></span><span class="stock"></span><button class="pill pill-orange add" type="button">Add to cart</button></div>
      <div class="valve-specs"><h2>Specifications</h2><dl class="spec"></dl></div>
    </div>
    <div class="valve-tests"><h2>Test results</h2><p>Orange Valve Tester MKII, values from 1 to 15</p><table><thead><tr><th>Valve</th><th>Result</th><th>Value</th></tr></thead><tbody></tbody></table></div>`;
  page.querySelector('.valve-name').textContent = valve.name;
  page.querySelector('.valve-type').textContent = valve.type;
  page.querySelector('.valve-price > span:last-child').textContent = valve.price;
  if (valve.was) page.querySelector('.was').textContent = valve.was;
  page.querySelector('.stock').textContent = valve.stock;
  const rows = [['Heater', valve.heater], ['Anode voltage', valve.anode], ['Anode current', valve.current], ['Dissipation', valve.dissipation], ['Base', valve.base], ['Equivalents', valve.equiv]];
  page.querySelector('.spec').append(...rows.flatMap(([term, value]) => {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = term;
    dd.textContent = value;
    return [dt, dd];
  }));
  page.querySelector('tbody').append(...valve.tests.map((test, i) => {
    const tr = document.createElement('tr');
    for (const text of [i + 1, ...test]) tr.insertCell().textContent = text;
    return tr;
  }));
  return page;
}

// The store's filter groups and the valve field each one reads. The groups are placeholders until the valve data is settled.
const filterGroups = [['Type', 'type'], ['Base', 'base'], ['Heater', 'heater']];

function filterBox(name, value, text) {
  const label = document.createElement('label');
  label.className = 'check';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.name = name;
  box.value = value;
  label.append(box, text);
  return label;
}

// Fills the filter column with a checkbox for each value the stock holds, in the order the values first appear, so new stock brings its own values. The Stock group comes last.
function valveFilters(form, stock) {
  form.replaceChildren();
  for (const [legend, field] of [...filterGroups, ['Stock']]) {
    const set = document.createElement('fieldset');
    set.innerHTML = '<legend></legend>';
    set.firstChild.textContent = legend;
    if (field) for (const value of new Set(stock.map((v) => v[field]))) set.append(filterBox(field, value, value));
    else set.append(filterBox('in-stock', 'yes', 'In stock only'), filterBox('sale', 'yes', 'On sale'));
    form.append(set);
  }
}

// Returns the valves that match the search term and the ticked filters. A valve has to match one ticked value in each group that has any ticked.
function filterValves(stock, form, q) {
  const ticked = (name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].map((box) => box.value);
  return findValves(stock, q).filter((v) =>
    filterGroups.every(([, field]) => { const values = ticked(field); return values.length === 0 || values.includes(v[field]); })
    && (ticked('in-stock').length === 0 || parseInt(v.stock, 10) > 0)
    && (ticked('sale').length === 0 || v.was));
}

// The store's sort orders. They are placeholders until the valve data is settled.
const valvePrice = (v) => parseFloat(v.price.replace('£', ''));
const sortOrders = [
  ['Designation', (a, b) => a.name.localeCompare(b.name)],
  ['Price, low to high', (a, b) => valvePrice(a) - valvePrice(b)],
  ['Price, high to low', (a, b) => valvePrice(b) - valvePrice(a)],
];

// Fills a sort list with a row for each sort order. The current order has the lens glass, as the current section has in the phone section list.
function sortList(menu, current) {
  menu.replaceChildren(...sortOrders.map(([name], i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.textContent = name;
    row.setAttribute('aria-pressed', i === current);
    return row;
  }));
  menuLenses(menu);
}

// A list that opens under a button but sits elsewhere in the page takes keyboard focus as if it came right after its button. opener returns that button.
// Tab from the list's last control and Shift+Tab from its first close it and go on from the button. Focus that moves anywhere else outside the list closes it too.
function listFocus(menu, opener, close) {
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const stops = [...menu.querySelectorAll('button, input')];
    if (document.activeElement !== (e.shiftKey ? stops[0] : stops.at(-1))) return;
    const button = opener();
    close();
    button.focus();
    // Shift+Tab stops on the button. Tab carries on from the button to the control after it.
    if (e.shiftKey) e.preventDefault();
  });
  // Safari does not focus a button on click, so focus that goes nowhere does not close the list.
  menu.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== opener()) close();
  });
}

// Runs a store catalogue: fills its filters from the stock and shows the valves that match its search field and ticked filters, in the chosen sort order, again whenever one of them changes.
// The search field filters as you type, so the search form does not leave the page. Returns the function that shows the matches, which calls onChange after each change.
// The sort list opens under the Sort button that was pressed, with its right edge under the button's, and scrolls with the page. Opened from the rail it stays under the rail and closes once the page has moved 48 px. A pick, Esc and a click elsewhere close it.
// Opening it puts focus on the current order, and a pick or Esc puts focus back on the Sort button.
function storeCatalogue(root, stock, menu, onChange) {
  const filters = root.querySelector('.filters');
  const search = root.querySelector('.store-head .hero-search');
  const catalogue = root.querySelector('.catalogue');
  const sorts = [...root.querySelectorAll('.sort')];
  let order = 0;
  let from = null;
  let openedAt = 0;
  valveFilters(filters, stock);
  sortList(menu, order);

  function update() {
    valveCatalogue(catalogue, filterValves(stock, filters, search.elements.q.value.trim()).sort(sortOrders[order][1]));
    onChange?.();
  }

  function openSort(button) {
    from = button;
    menu.classList.toggle('open', Boolean(button));
    for (const b of sorts) b.setAttribute('aria-expanded', b === button);
    if (!button) return;
    openedAt = scrollY;
    const pinned = Boolean(button.closest('.top-rail'));
    menu.classList.toggle('pinned', pinned);
    const r = button.getBoundingClientRect();
    const p = pinned ? { top: 0, left: 0 } : menu.offsetParent.getBoundingClientRect();
    menu.style.top = `${(pinned ? button.closest('.top-rail') : button).getBoundingClientRect().bottom + 8 - p.top}px`;
    menu.style.left = `${Math.max(16, r.right - menu.offsetWidth) - p.left}px`;
    menu.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }

  for (const b of sorts) b.addEventListener('click', () => openSort(from === b ? null : b));
  listFocus(menu, () => from, () => openSort(null));
  menu.addEventListener('click', (e) => {
    const row = e.target.closest('button');
    if (!row) return;
    const rows = [...menu.children];
    order = rows.indexOf(row);
    for (const r of rows) r.setAttribute('aria-pressed', r === row);
    for (const name of root.querySelectorAll('.sort-name')) name.textContent = `: ${sortOrders[order][0]}`;
    const button = from;
    openSort(null);
    button.focus();
    update();
  });
  document.addEventListener('click', (e) => { if (from && !from.contains(e.target) && !menu.contains(e.target)) openSort(null); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !from) return;
    const button = from;
    openSort(null);
    button.focus();
  });
  addEventListener('resize', () => openSort(null));
  // A list that holds keyboard focus stays open while the page scrolls.
  addEventListener('scroll', () => { if (menu.classList.contains('pinned') && from && Math.abs(scrollY - openedAt) > 48 && !menu.querySelector(':focus-visible')) openSort(null); }, { passive: true });

  filters.addEventListener('change', update);
  search.addEventListener('input', update);
  search.addEventListener('submit', (e) => { e.preventDefault(); search.elements.q.blur(); });
  return update;
}

// Opens a dialog as a sheet that slides in from off screen over the darkened page, and slides it back out to close it. offscreen returns the transform it slides in from.
// The close button, Esc and a click on the dark page close it, and afterClose runs once it has gone. afterClose is told whether the keyboard closed it, by Esc or by Enter or Space on the close button. With reduced motion it only fades.
function slidingSheet(sheet, offscreen, afterClose) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let closing = false;

  function slide(back) {
    const opts = back
      ? { duration: still.matches ? 150 : 240, easing: 'cubic-bezier(0.3, 0, 0.8, 0.15)', direction: 'reverse', fill: 'forwards' }
      : { duration: still.matches ? 150 : 320, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)' };
    const frames = still.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: offscreen() }, { transform: 'none' }];
    return [sheet.animate(frames, opts), sheet.animate([{ opacity: 0 }, { opacity: 1 }], { ...opts, pseudoElement: '::backdrop' })];
  }

  async function close(keyed = false) {
    if (!sheet.open || closing) return;
    closing = true;
    const run = slide(true);
    await run[1].finished;
    sheet.close();
    run.forEach((a) => a.cancel());
    afterClose?.(keyed);
    closing = false;
  }

  // A click that the keyboard made has a detail of 0.
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('.close')) close(e.detail === 0); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); close(true); });
  return { open() { sheet.showModal(); slide(false); }, close: () => close() };
}

// On phones the Filters button opens the filter column in a sheet along the bottom edge. The column moves into the sheet while it is open and back beside the cards when it closes.
// Show valves closes it too. Clear unticks every filter. update shows the matching valves.
function filterSheet(root, update) {
  const sheet = root.querySelector('.filter-sheet');
  const filters = root.querySelector('.filters');
  const home = root.querySelector('.catalogue');
  const motion = slidingSheet(sheet, () => 'translateY(100%)', () => home.before(filters));
  root.querySelector('.store-tools .open-filters').addEventListener('click', () => {
    sheet.querySelector('.filter-head').after(filters);
    motion.open();
  });
  sheet.querySelector('.show').addEventListener('click', motion.close);
  sheet.querySelector('.clear').addEventListener('click', () => { filters.reset(); update(); });
}

// The rail's Filters button opens the filter column in a list under the button. A blank box of the column's height keeps the cards in place while the column is in the list.
// The list hangs 8 px under the rail and closes once the page has moved 48 px. A tick can shorten the page and so move it, which does not count. Esc and a click elsewhere close the list too. Returns setOpen(open).
// Opening the list puts focus on its first box. Closing it while focus is inside puts focus back on the button, or on the same box back in the column when the button has gone from the rail.
function filterList(button, menu, root) {
  const filters = root.querySelector('.filters');
  const slot = document.createElement('div');
  let openedAt = 0;
  function setOpen(open) {
    const inside = !open && menu.contains(document.activeElement) ? document.activeElement : null;
    button.setAttribute('aria-expanded', open);
    menu.classList.toggle('open', open);
    if (open) {
      openedAt = scrollY;
      slot.style.height = `${filters.offsetHeight}px`;
      filters.replaceWith(slot);
      menu.append(filters);
      menu.style.top = `${button.closest('.top-rail').getBoundingClientRect().bottom + 8}px`;
      menu.style.left = `${button.getBoundingClientRect().left}px`;
      filters.querySelector('input').focus({ preventScroll: true });
    } else if (menu.contains(filters)) slot.replaceWith(filters);
    if (inside) (button.checkVisibility({ visibilityProperty: true }) ? button : inside).focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => { if (!button.contains(e.target) && !menu.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  addEventListener('resize', () => setOpen(false));
  listFocus(menu, () => button, () => setOpen(false));
  filters.addEventListener('change', () => { openedAt = scrollY; });
  // A list that holds keyboard focus stays open while the page scrolls.
  addEventListener('scroll', () => { if (menu.classList.contains('open') && Math.abs(scrollY - openedAt) > 48 && !menu.querySelector(':focus-visible')) setOpen(false); }, { passive: true });
  return setOpen;
}

const closeButton = '<button class="close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg></button>';

// Returns the open form of a valve card. It is larger, shows every spec row and has a close button.
// Full details leads to the valve's page, because a plain click on a card opens this form instead of following the designation's link.
function openValveCard(valve, sale) {
  const card = valveCard(valve, sale);
  card.classList.add('open');
  const link = document.createElement('a');
  link.className = 'pill pill-small pill-line';
  link.href = valveLink(valve.name);
  link.textContent = 'Full details';
  link.setAttribute('aria-label', `Full details of ${valve.name}`);
  card.querySelector('.add').before(link);
  card.insertAdjacentHTML('afterbegin', closeButton);
  return card;
}

// A plain click on a card in a carousel or in the store catalogue opens the card in a dialog over the darkened page. A click with Cmd, Ctrl, Shift or Alt still follows the designation's link to the valve's page.
// The dialog sits inside the container, so a click on its Add to cart reaches the container's click handler.
function valveSheet(container, stock) {
  const sheet = document.createElement('dialog');
  sheet.className = 'valve-sheet';
  sheet.setAttribute('aria-label', 'Valve');
  container.append(sheet);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let from = null;
  let closing = false;

  // Grows the open card out of the closed card's place and size, or shrinks it back, and fades the dark page with it. It settles without overshoot.
  function grow(back) {
    const a = from.getBoundingClientRect();
    const b = sheet.getBoundingClientRect();
    const opts = { duration: still.matches ? 150 : 320, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)', direction: back ? 'reverse' : 'normal', fill: back ? 'forwards' : 'none' };
    const frames = still.matches
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 0.6 }, { transform: 'none', opacity: 1 }];
    sheet.style.transformOrigin = 'top left';
    return [sheet.animate(frames, opts), sheet.animate([{ opacity: 0 }, { opacity: 1 }], { ...opts, pseudoElement: '::backdrop' })];
  }

  function open(card) {
    const valve = stock.find((v) => v.name === card.querySelector('.valve-name').textContent);
    sheet.replaceChildren(openValveCard(valve, card.classList.contains('sale') ? 'beside' : undefined));
    sheet.setAttribute('aria-label', valve.name);
    from = card;
    sheet.showModal();
    card.style.visibility = 'hidden';
    grow(false);
  }

  async function close() {
    if (!sheet.open || closing) return;
    closing = true;
    const run = grow(true);
    await run[1].finished;
    sheet.close();
    run.forEach((a) => a.cancel());
    from.style.visibility = '';
    from.querySelector('.valve-name').focus({ preventScroll: true });
    closing = false;
  }

  container.addEventListener('click', (e) => {
    const card = e.target.closest('.track .card, .catalogue .card');
    if (!card || !e.target.closest('.valve-name') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(card);
  });
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('.close')) close(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
}

// Opens the sale card in the hero when the pointer slows to under 6 px in 100 ms over it, so a pointer passing on its way elsewhere leaves it alone. It closes 400 ms after the pointer leaves. Keyboard focus inside it opens it through CSS.
function saleHoverIntent(peek) {
  let x = 0, y = 0, lastX = 0, lastY = 0, poll = null, close = null;
  peek.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(close);
    x = lastX = e.clientX;
    y = lastY = e.clientY;
    poll = setInterval(() => {
      if (Math.abs(x - lastX) + Math.abs(y - lastY) < 6) {
        peek.classList.add('open');
        clearInterval(poll);
      }
      lastX = x;
      lastY = y;
    }, 100);
  });
  peek.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; });
  peek.addEventListener('pointerleave', () => {
    clearInterval(poll);
    close = setTimeout(() => peek.classList.remove('open'), 400);
  });
}

// Finds valves whose designation or type contains the search term, ignoring case.
function findValves(stock, q) {
  return stock.filter((v) => `${v.name} ${v.type}`.toLowerCase().includes(q.toLowerCase()));
}

// Fills the results panel with up to five valves, or says that none matched.
function showResults(results, matches) {
  results.replaceChildren();
  if (matches.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'no-results';
    empty.textContent = 'No valves found';
    results.append(empty);
  }
  for (const valve of matches.slice(0, 5)) results.append(valveRow(valve, 'result'));
}

// The rail's button reads Shop, or Cart on the store page, where its data-idle sets the word. It shows a cart icon with the number of valves in the cart once something is in it. While the rail search is open it reads Search and opens the store with the search term.
const cartFace = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.3 11h10.3L20 8H6.4"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg><span class="count"><span>${n}</span></span>`;
const cartLabel = (n) => `Cart, ${n} ${n === 1 ? 'valve' : 'valves'}`;

// Shows on an Add to cart button whether every valve of its kind in stock is already in the cart. The round cart button keeps its icon.
function setAllInCart(add, all) {
  add.setAttribute('aria-disabled', all);
  if (!add.classList.contains('cart-button')) add.textContent = all ? 'All in cart' : 'Add to cart';
}

// The closed search field has no width, so it leaves the Tab order until the search opens.
function setSearchOpen(rail, open) {
  rail.querySelector('.search').classList.toggle('open', open);
  rail.querySelector('.search input').tabIndex = open ? 0 : -1;
  rail.querySelector('.search-toggle').setAttribute('aria-expanded', open);
  const shop = rail.querySelector('.rail-end .pill');
  const n = Number(shop.dataset.count || 0);
  const idle = shop.dataset.idle || 'Shop';
  const face = open ? 'Search' : n ? cartFace(n) : idle;
  if (open || !n) shop.removeAttribute('aria-label');
  else shop.setAttribute('aria-label', cartLabel(n));
  if ((shop.dataset.face || idle) !== face) changeFace(shop, face);
  const q = open ? rail.querySelector('.search input').value.trim() : '';
  shop.href = q ? storeLink(q) : 'store/';
}

// Shows n valves on the rail's button. The first valve turns Shop into the cart, each later change rolls the count, and an empty cart turns the cart back. While the search is open the button keeps reading Search.
function showCount(rail, n) {
  const shop = rail.querySelector('.rail-end .pill');
  const was = Number(shop.dataset.count || 0);
  shop.dataset.count = n;
  if (rail.querySelector('.search').classList.contains('open') || n === was) return;
  if (n) shop.setAttribute('aria-label', cartLabel(n));
  else shop.removeAttribute('aria-label');
  if (!n) changeFace(shop, shop.dataset.idle || 'Shop');
  else if (!was) changeFace(shop, cartFace(n));
  else rollCount(shop, n);
}

// Puts html on the button at once, without the stretch.
function setFace(shop, html) {
  shop.innerHTML = `<span class="face">${html}</span>`;
  shop.dataset.face = html;
  shop.classList.toggle('is-cart', html.startsWith('<svg'));
}

// Changes what the button shows. The button stretches 22 px past its new width while it thins to 86% of its height, then snaps back to the new width in 520 ms. The old content blurs out as the new one blurs in.
function changeFace(shop, html) {
  const w0 = shop.offsetWidth;
  const old = shop.querySelector('.face:not(.leaving)')?.innerHTML ?? shop.innerHTML;
  setFace(shop, html);
  if (calmMotion() || !shop.isConnected) return;
  const w1 = shop.offsetWidth;
  const face = shop.firstElementChild;
  const leaving = document.createElement('span');
  leaving.className = 'face leaving';
  leaving.innerHTML = old;
  shop.append(leaving);
  shop.classList.add('morphing');
  const over = w1 > w0 ? 22 : -14;
  shop.animate([
    { width: `${w0}px`, transform: 'scale(1, 1)' },
    { width: `${w1 + over}px`, transform: 'scale(1, 0.86)', offset: 0.45 },
    { width: `${w1 - over / 5}px`, transform: 'scale(1, 1.04)', offset: 0.75 },
    { width: `${w1}px`, transform: 'scale(1, 1)' },
  ], { duration: 520, easing: 'ease-out' }).finished.then(() => {
    leaving.remove();
    shop.classList.remove('morphing');
  }, () => {});
  leaving.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(4px)' }], { duration: 200, fill: 'forwards' });
  face.animate([{ opacity: 0, filter: 'blur(4px)', transform: 'scale(0.7)' }, { opacity: 1, filter: 'blur(0)', transform: 'scale(1)' }], { duration: 320, delay: 160, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)', fill: 'backwards' });
}

// Rolls the cart count on to n. The old number leaves upwards as the new one comes up from below, and the button swells a little.
function rollCount(shop, n) {
  shop.dataset.face = cartFace(n);
  const count = shop.querySelector('.count');
  const old = count.firstElementChild;
  const next = document.createElement('span');
  next.textContent = n;
  count.append(next);
  if (calmMotion() || !shop.isConnected) return old.remove();
  const decel = 'cubic-bezier(0.05, 0.7, 0.1, 1)';
  old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 300, easing: decel, fill: 'forwards' }).finished.then(() => old.remove());
  next.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 300, easing: decel });
  shop.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
}

// The cart is kept on this device as a list of designations with a quantity each, so valves added on the landing page are still in it on the store page.
// The browser refuses storage when site data is blocked. The cart then lasts until the page is left, instead of stopping every script on the page.
const cartKey = 'tesla-valves-cart';
function readCart() {
  try { return JSON.parse(localStorage.getItem(cartKey)) ?? []; } catch { return []; }
}
function saveCart(cart) {
  try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch { /* See readCart. */ }
}

// The chosen destination and delivery method are kept the same way, by name. A name that is no longer offered falls back to the first destination or method.
const shipKey = 'tesla-valves-delivery';
function readShip(delivery) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(shipKey)); } catch { /* See readCart. */ }
  return pickShip(delivery, saved?.country, saved?.method);
}
function pickShip(delivery, country, method) {
  const zone = delivery.find((d) => d.country === country) ?? delivery[0];
  return { zone, method: zone.methods.find((m) => m.name === method) ?? zone.methods[0] };
}
function saveShip(ship) {
  try { localStorage.setItem(shipKey, JSON.stringify({ country: ship.zone.country, method: ship.method.name })); } catch { /* See readCart. */ }
}
const money = (x) => `£${x.toFixed(2)}`;

// Returns one row of the cart: the outline, designation, type and Remove, the quantity, and the price for that quantity. The quantity runs from 1 to the number in stock.
function cartLine(valve, qty) {
  const line = document.createElement('li');
  line.className = 'cart-line';
  line.dataset.name = valve.name;
  const most = parseInt(valve.stock, 10);
  line.innerHTML = `
    <svg class="outline" viewBox="0 0 62 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${valveOutlines[valve.shape]}</svg>
    <div class="cart-who"><a class="valve-name" href="${valveLink(valve.name)}"></a><span class="valve-type"></span><button class="remove" type="button">Remove</button></div>
    <div class="qty"><button class="less" type="button" aria-disabled="${qty <= 1}">−</button><span></span><button class="more" type="button" aria-disabled="${qty >= most}">+</button></div>
    <span class="valve-price">${valve.was ? '<span class="was"></span>' : ''}<span></span></span>`;
  line.querySelector('.valve-name').textContent = valve.name;
  line.querySelector('.valve-type').textContent = valve.type;
  line.querySelector('.qty span').textContent = qty;
  for (const [cls, words] of [['remove', 'Remove'], ['less', 'One fewer'], ['more', 'One more']]) line.querySelector(`.${cls}`).setAttribute('aria-label', `${words} ${valve.name}`);
  line.querySelector('.valve-price > span:last-child').textContent = money(valvePrice(valve) * qty);
  if (valve.was) line.querySelector('.was').textContent = money(parseFloat(valve.was.replace('£', '')) * qty);
  return line;
}

// Each cart sheet's delivery methods get a radio group name of their own, because the stylebook shows several sheets on one page.
let shipGroups = 0;

// Returns the cart's paper sheet with nothing in it yet. Under the valves the buyer picks where to send them and how, from delivery, and the address is given on the payment provider's page.
// Outside the store the foot has Browse the valves, because the rail's button leads to the cart instead of the store once something is in it.
// The pay buttons do nothing until the payment providers are connected.
function cartPanel(inStore, delivery) {
  const panel = document.createElement('div');
  panel.className = 'cart paper';
  panel.innerHTML = `
    <div class="cart-head"><h2>Cart</h2><span class="cart-count"></span>${closeButton}</div>
    <p class="cart-note" hidden>Payment cancelled. Nothing was paid, and your cart is as you left it.</p>
    <ul class="cart-lines"></ul>
    <p class="cart-empty">Your cart is empty</p>
    <div class="cart-delivery">
      <h3>Delivery</h3>
      <label class="send-to"><span>Send to</span><select></select></label>
      <p class="cart-hint">You give the address when you pay.</p>
      <div class="ship-methods" role="radiogroup" aria-label="Delivery method" data-group="ship-${++shipGroups}"></div>
    </div>
    <div class="cart-sums"><div><span>Valves</span><span class="valves-sum"></span></div><div><span>Delivery</span><span class="ship-sum"></span></div></div>
    <div class="cart-foot">
      <div class="cart-total"><span>Total</span><span></span></div>
      <button class="pill pill-orange" type="button">Pay by card</button>
      <button class="pill pill-line" type="button">Pay with PayPal</button>
      ${inStore ? '' : '<a class="pill pill-orange browse" href="store/">Browse the valves</a>'}
    </div>`;
  panel.querySelector('.send-to select').append(...delivery.map((d) => new Option(d.country, d.country)));
  return panel;
}

// Returns one delivery method as a radio row with its name, delivery time and price.
function shipOption(method, group, checked) {
  const row = document.createElement('label');
  row.className = 'ship';
  row.innerHTML = '<input type="radio"><span class="ship-name"><small></small></span><span class="ship-price"></span>';
  Object.assign(row.querySelector('input'), { name: group, value: method.name, checked });
  row.querySelector('.ship-name').prepend(method.name);
  row.querySelector('small').textContent = method.time;
  row.querySelector('.ship-price').textContent = money(method.price);
  return row;
}

// Fills a cart sheet with a row for each valve in the cart, the number of valves, the chosen delivery and the totals. find returns the stock entry for a designation, and ship is the chosen destination and method from pickShip.
function fillCart(panel, cart, find, ship) {
  const n = cart.reduce((sum, line) => sum + line.qty, 0);
  const valves = cart.reduce((sum, line) => sum + valvePrice(find(line.name)) * line.qty, 0);
  panel.querySelector('.cart-lines').replaceChildren(...cart.map((line) => cartLine(find(line.name), line.qty)));
  panel.querySelector('.cart-count').textContent = `${n} ${n === 1 ? 'valve' : 'valves'}`;
  panel.querySelector('.send-to select').value = ship.zone.country;
  const methods = panel.querySelector('.ship-methods');
  methods.replaceChildren(...ship.zone.methods.map((m) => shipOption(m, methods.dataset.group, m === ship.method)));
  panel.querySelector('.valves-sum').textContent = money(valves);
  panel.querySelector('.ship-sum').textContent = money(ship.method.price);
  panel.querySelector('.cart-total span:last-child').textContent = money(valves + ship.method.price);
  panel.classList.toggle('empty', n === 0);
  return n;
}

// Returns one row of an order: the cart's row without Remove and the quantity buttons, with the quantity as text.
function orderLine(valve, qty) {
  const line = cartLine(valve, qty);
  line.querySelector('.remove').remove();
  const fixed = document.createElement('span');
  fixed.className = 'qty-fixed';
  fixed.textContent = `× ${qty}`;
  line.querySelector('.qty').replaceWith(fixed);
  return line;
}

// Returns the Delivery page's table: each destination with its delivery methods, times and prices, from the same data as the cart.
function ratesTable(delivery) {
  const table = document.createElement('table');
  table.className = 'rates';
  table.innerHTML = '<thead><tr><th>Method</th><th>Time</th><th>Price</th></tr></thead>';
  for (const zone of delivery) {
    const body = table.createTBody();
    const country = body.insertRow();
    country.className = 'country';
    const head = document.createElement('th');
    head.colSpan = 3;
    head.scope = 'rowgroup';
    head.textContent = zone.country;
    country.append(head);
    for (const method of zone.methods) {
      const row = body.insertRow();
      for (const text of [method.name, method.time, money(method.price)]) row.insertCell().textContent = text;
    }
  }
  return table;
}

// Returns the thank-you page for a paid order: its number, where it goes, and a sheet with the valves, the delivery and the total.
// order holds the number, the name and address, the destination and method by name, and the lines of the cart.
function orderPage(order, stock, delivery) {
  const find = (name) => stock.find((v) => v.name === name);
  const ship = pickShip(delivery, order.country, order.method);
  const valves = order.lines.reduce((sum, line) => sum + valvePrice(find(line.name)) * line.qty, 0);
  const page = document.createElement('div');
  page.className = 'order-page';
  page.innerHTML = `
    <h1>Thank you</h1>
    <p>Your order is paid.</p>
    <p class="order-number"></p>
    <p class="order-address"><b></b><br><span></span></p>
    <div class="cart paper">
      <h2>Your order</h2>
      <ul class="cart-lines"></ul>
      <div class="cart-sums"><div><span>Valves</span><span></span></div><div><span>Delivery</span><span></span></div></div>
      <div class="cart-total"><span>Total</span><span></span></div>
    </div>
    <a class="pill pill-orange" href="store/">Back to the valves</a>`;
  page.querySelector('.order-number').textContent = `Order ${order.number}`;
  page.querySelector('.order-address b').textContent = `${ship.method.name} delivery to`;
  page.querySelector('.order-address span').textContent = `${order.name}, ${order.address}, ${ship.zone.country}`;
  page.querySelector('.cart-lines').append(...order.lines.map((line) => orderLine(find(line.name), line.qty)));
  const [valvesSum, shipSum] = page.querySelectorAll('.cart-sums span:last-child');
  valvesSum.textContent = money(valves);
  shipSum.textContent = money(ship.method.price);
  page.querySelector('.cart-total span:last-child').textContent = money(valves + ship.method.price);
  return page;
}

// Runs the cart. Add to cart on any card or valve page adds one more of that valve, up to the number in stock.
// Once something is in the cart the rail's button opens it in a drawer along the right edge, or a sheet from the bottom on phones. On the store page the button opens it even when the cart is empty.
function cartDrawer(rail, stock, delivery, inStore) {
  const find = (name) => stock.find((v) => v.name === name);
  let cart = readCart().filter((line) => find(line.name));
  let ship = readShip(delivery);
  const shop = rail.querySelector('.rail-end .pill');
  const drawer = document.createElement('dialog');
  drawer.className = 'cart-drawer';
  drawer.setAttribute('aria-label', 'Cart');
  const panel = cartPanel(inStore, delivery);
  // Chrome gives the opening dialog's focus to the sheet itself once the sheet scrolls, so the close button asks for it.
  panel.querySelector('.close').autofocus = true;
  drawer.append(panel);
  document.body.append(drawer);
  const phone = matchMedia('(max-width: 760px)');
  const note = panel.querySelector('.cart-note');
  // The drawer opened by ?cancelled has no button that opened it, so focus goes to the rail's button when it is closed from the keyboard.
  const motion = slidingSheet(drawer, () => (phone.matches ? 'translateY(100%)' : 'translateX(calc(100% + 16px))'), (keyed) => {
    if (!note.hidden && keyed) shop.focus();
    note.hidden = true;
  });

  // The rail's button opens the drawer unless the search is open, or outside the store while the cart is empty. Otherwise it is a link to the store.
  // Its role follows what it does, and Space presses it as Space presses a button.
  const opensDrawer = () => !rail.querySelector('.search').classList.contains('open') && (inStore || cart.length > 0);
  const markOpener = () => (opensDrawer() ? shop.setAttribute('role', 'button') : shop.removeAttribute('role'));
  new MutationObserver(markOpener).observe(rail.querySelector('.search'), { attributeFilter: ['class'] });
  shop.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || !opensDrawer()) return;
    e.preventDefault();
    shop.click();
  });

  // Cards are drawn by several components after the cart is set up, and the store draws them again after each filter, so every change to the page checks the buttons again.
  function markAllInCart() {
    for (const add of document.querySelectorAll('.card .add, .valve-page .add')) {
      const name = add.closest('.card, .valve-page').querySelector('.valve-name').textContent;
      const line = cart.find((l) => l.name === name);
      const all = Boolean(line) && line.qty >= parseInt(find(name).stock, 10);
      if ((add.getAttribute('aria-disabled') === 'true') !== all) setAllInCart(add, all);
    }
  }
  new MutationObserver(markAllInCart).observe(document.body, { childList: true, subtree: true });

  function render() {
    const count = fillCart(panel, cart, find, ship);
    showCount(rail, count);
    saveCart(cart);
    markAllInCart();
    markOpener();
    return count;
  }

  // A stored cart shows on the rail's button as the page opens, without the stretch.
  const n = cart.reduce((sum, line) => sum + line.qty, 0);
  if (n) {
    shop.dataset.count = n;
    shop.setAttribute('aria-label', cartLabel(n));
    setFace(shop, cartFace(n));
  }
  render();

  // A buyer who leaves the payment page without paying comes back with ?cancelled. The cart opens with a line saying nothing was paid, and the address drops the flag so a reload does not show the line again.
  const params = new URLSearchParams(location.search);
  if (params.has('cancelled')) {
    params.delete('cancelled');
    const query = params.toString();
    history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
    note.hidden = false;
    motion.open();
    announce(note.textContent);
  }

  document.addEventListener('click', (e) => {
    const add = e.target.closest('.card .add, .valve-page .add');
    if (!add || add.getAttribute('aria-disabled') === 'true') return;
    const name = add.closest('.card, .valve-page').querySelector('.valve-name').textContent;
    const line = cart.find((l) => l.name === name);
    if (!line) cart.push({ name, qty: 1 });
    else if (line.qty < parseInt(find(name).stock, 10)) line.qty += 1;
    const count = render();
    const all = cart.find((l) => l.name === name).qty >= parseInt(find(name).stock, 10);
    announce(`${name} added. ${all ? 'All in cart. ' : ''}${count} ${count === 1 ? 'valve' : 'valves'} in the cart.`);
  });

  shop.addEventListener('click', (e) => {
    if (!opensDrawer()) return;
    e.preventDefault();
    motion.open();
  });

  // The rows are drawn again after each change, so focus goes back to the control that was used, or to the close button once its row is gone.
  drawer.addEventListener('click', (e) => {
    const row = e.target.closest('.cart-line');
    const control = e.target.closest('.remove, .less, .more');
    if (!row || !control || control.getAttribute('aria-disabled') === 'true') return;
    const line = cart.find((l) => l.name === row.dataset.name);
    if (control.matches('.remove')) cart = cart.filter((l) => l !== line);
    else line.qty += control.matches('.more') ? 1 : -1;
    render();
    const same = [...drawer.querySelectorAll('.cart-line')].find((r) => r.dataset.name === line.name);
    (same?.querySelector(`.${control.classList[0]}`) ?? drawer.querySelector('.close')).focus();
  });

  // A new destination keeps the method of the same name where it offers one. The method rows are drawn again, so focus goes back to the chosen method.
  drawer.addEventListener('change', (e) => {
    const radio = e.target.matches('.ship input');
    ship = pickShip(delivery, e.target.matches('.send-to select') ? e.target.value : ship.zone.country, radio ? e.target.value : ship.method.name);
    saveShip(ship);
    render();
    if (radio) drawer.querySelector('.ship input:checked').focus();
  });
}

// Sets up the rail of a page that is paper from top to bottom, as the valve, thank-you and footer pages are. The rail stays light, and the search and the cart work as in the store.
// On the valve and thank-you pages the lens stays under Valves, and on phones the rail starts with the logo and the shop name and opens the list of sections, as on the store page.
// A footer page passes its name as page, because it is none of the sections. No rail link is marked there, and the phone lens shows the page's name and opens the list of sections.
function paperRail(rail, stock, delivery, page) {
  railSearch(rail, document.querySelector('.search-results'), stock);
  cartDrawer(rail, stock, delivery, true);
  rail.classList.add('tracking', 'on-light');

  const lens = rail.querySelector('.lens');
  const menu = document.querySelector('.menu');
  menuLenses(menu);
  sectionMenu(rail, menu);
  if (page) {
    placePhoneLens(rail, page, null);
  } else {
    const placeDesktopLens = () => moveLens(rail, 0);
    document.fonts.ready.then(placeDesktopLens);
    addEventListener('resize', placeDesktopLens);
    placeValvesLens(rail);
  }
  lens.classList.add('armed');
  const tx = lens.querySelector('.tx');
  new ResizeObserver(() => fitLabel(tx)).observe(lens);
  document.fonts.ready.then(() => fitLabel(tx));

  addEventListener('scroll', () => rail.classList.toggle('scrolled', scrollY > 8), { passive: true });
}

// The rail search expands on click and lists matching valves in the results panel as you type.
function railSearch(rail, results, stock) {
  const search = rail.querySelector('.search');
  const toggle = search.querySelector('.search-toggle');
  const input = search.querySelector('input');
  input.tabIndex = -1;

  function close() {
    input.value = '';
    setSearchOpen(rail, false);
    results.hidden = true;
  }

  toggle.addEventListener('click', () => {
    if (search.classList.contains('open')) return close();
    setSearchOpen(rail, true);
    input.focus();
  });

  // The results panel sits right under the capsule that holds the open search field and the Shop button, at its width.
  function place() {
    const box = search.parentElement.getBoundingClientRect();
    results.style.left = `${box.left}px`;
    results.style.width = `${box.width}px`;
  }
  search.addEventListener('transitionend', place);
  addEventListener('resize', place);

  // Over paper the rail is light, and the panel turns light with it, as the phone list of sections does.
  input.addEventListener('input', () => {
    place();
    results.classList.toggle('light', rail.classList.contains('on-light'));
    setSearchOpen(rail, true);
    const q = input.value.trim();
    results.hidden = !q;
    if (!q) return;
    const matches = findValves(stock, q);
    showResults(results, matches);
    announce(found(matches.length));
  });

  // Esc in the field or on a result closes the search and puts focus on the search button.
  for (const el of [input, results]) {
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      close();
      toggle.focus();
    });
  }
  // A click on the Search button leaves the search open, so the button still carries the search term when the click lands.
  document.addEventListener('pointerdown', (e) => {
    if (!search.parentElement.contains(e.target) && !results.contains(e.target)) close();
  });
}

// The rail's lens is an SVG shape, so it can pinch in at the middle while it jumps. Its rim, highlight and fringes follow the outline, and style.css sets their colours.
// Adds the shape as the first child of host and returns draw(left, right, centreY, height, neck), where neck is the thickness at the middle. With neck equal to height the shape is a plain pill.
let lensShapes = 0;
function lensShape(host) {
  const id = `lens-shape-${lensShapes++}`;
  host.insertAdjacentHTML('afterbegin', `
    <svg class="lens-shape" aria-hidden="true">
      <defs>
        <clipPath id="${id}-clip"><path class="outline"/></clipPath>
        <radialGradient id="${id}-shine" cx="0.28" cy="-0.25" r="1.1"><stop offset="0" class="shine"/><stop offset="0.6" class="clear"/></radialGradient>
        <linearGradient id="${id}-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="rim-lit"/><stop offset="0.45" class="clear"/><stop offset="1" class="rim-dim"/></linearGradient>
        <linearGradient id="${id}-fringe" x1="0" x2="1"><stop offset="0" class="red"/><stop offset="0.12" class="clear"/><stop offset="0.88" class="clear"/><stop offset="1" class="blue"/></linearGradient>
      </defs>
      <g clip-path="url(#${id}-clip)">
        <path class="outline body"/>
        <path class="outline" fill="url(#${id}-shine)"/>
        <path class="outline" fill="none" stroke="url(#${id}-fringe)" stroke-width="6"/>
        <path class="outline" fill="none" stroke="url(#${id}-rim)" stroke-width="3"/>
        <path class="outline ring" fill="none" stroke-width="2"/>
      </g>
    </svg>`);
  const outlines = host.firstElementChild.querySelectorAll('.outline');
  return (L, R, cy, h, neck) => {
    const rx = Math.min(h / 2, (R - L) / 2);
    const top = cy - h / 2, bottom = cy + h / 2;
    const a = L + rx, b = R - rx, mid = (a + b) / 2, d = (mid - a) * 0.55;
    const nt = cy - neck / 2, nb = cy + neck / 2;
    // Each long edge is two curves that leave the caps level and meet level at the neck, so the outline has no corners.
    const path = `M${a} ${top}C${a + d} ${top} ${mid - d} ${nt} ${mid} ${nt}C${mid + d} ${nt} ${b - d} ${top} ${b} ${top}`
      + `A${rx} ${h / 2} 0 0 1 ${b} ${bottom}`
      + `C${b - d} ${bottom} ${mid + d} ${nb} ${mid} ${nb}C${mid - d} ${nb} ${a + d} ${bottom} ${a} ${bottom}`
      + `A${rx} ${h / 2} 0 0 1 ${a} ${top}Z`;
    outlines.forEach((o) => o.setAttribute('d', path));
  };
}

// Plays frames of numbers over duration ms, easing in and out between frames. draw gets the values of each screen frame, then the time from 0 to 1. Each frame is [offset, ...values]. Returns a function that stops it.
function playFrames(frames, duration, draw) {
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  let start = null;
  let id = 0;
  function step(now) {
    start ??= now;
    const t = Math.min(1, (now - start) / duration);
    let i = 1;
    while (frames[i][0] < t) i++;
    const [o0, ...v0] = frames[i - 1];
    const [o1, ...v1] = frames[i];
    const u = ease((t - o0) / (o1 - o0));
    draw(...v0.map((v, k) => v + (v1[k] - v) * u), t);
    if (t < 1) id = requestAnimationFrame(step);
  }
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

// The lens is as tall as the links and jumps in 500 ms, after Chris Gannon's Stretchy Toggle. With reduced motion it moves at once.
const LENS_HEIGHT = 40;
const LENS_JUMP = 500;
const lensStates = new WeakMap();
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Gives the frames of a jump from place a to place b as [offset, left, right, height, neck]. dir is 1 for a jump to the right.
// The leading edge leaves first while the trailing edge holds. The lens pinches in at the middle as it crosses, arrives narrower and taller than at rest, and settles.
function lensJump(a, b, dir) {
  const H = LENS_HEIGHT;
  const [aBack, aFront] = dir > 0 ? [a.L, a.R] : [a.R, a.L];
  const [bBack, bFront] = dir > 0 ? [b.L, b.R] : [b.R, b.L];
  const back = (t, nudge = 0) => aBack + (bBack - aBack) * t + nudge * dir;
  const front = (t, nudge = 0) => aFront + (bFront - aFront) * t + nudge * dir;
  return [
    [0, back(0), front(0), a.h, a.neck],
    [0.18, back(0), front(0.25), 0.94 * H, 0.8 * H],
    [0.45, back(0.45), front(0.9), 0.84 * H, 0.42 * H],
    [0.65, back(0.85), front(1, 3), 0.92 * H, 0.72 * H],
    [0.8, back(1, 3), front(1, -1), 1.1 * H, 1.08 * H],
    [0.92, back(1, -1), front(1), 0.97 * H, 0.99 * H],
    [1, back(1), front(1), H, H],
  ].map(([o, e1, e2, h, neck]) => [o, Math.min(e1, e2), Math.max(e1, e2), h, neck]);
}

// Moves the lens to the link of section k, or hides it on the first screen when k is -1. Once the lens shows, a change of section plays the jump.
function moveLens(rail, k) {
  const nav = rail.querySelector('.section-links');
  const links = [...nav.querySelectorAll('a')];
  if (!lensStates.has(nav)) lensStates.set(nav, { shown: -1, now: null, jumping: false, stop: () => {}, draw: lensShape(nav) });
  const state = lensStates.get(nav);
  rail.classList.toggle('tracking', k >= 0);
  links.forEach((link, i) => link.classList.toggle('current', i === k));
  nav.querySelector('.lens-shape').style.opacity = k < 0 ? 0 : 1;
  if (k < 0 || (k === state.shown && state.jumping)) {
    if (k < 0) state.shown = -1;
    return;
  }
  const link = links[k];
  const cy = link.offsetTop + link.offsetHeight / 2;
  const target = { L: link.offsetLeft, R: link.offsetLeft + link.offsetWidth };
  const jump = state.shown >= 0 && k !== state.shown && state.now && !calmMotion();
  state.shown = k;
  state.stop();
  const draw = (L, R, h, neck) => {
    state.now = { L, R, h, neck };
    state.draw(L, R, cy, h, neck);
  };
  if (!jump) {
    state.jumping = false;
    return draw(target.L, target.R, LENS_HEIGHT, LENS_HEIGHT);
  }
  // The lens never leaves the row of links. Where a stretch would pass the row's end, the lens is pushed back, so it stretches behind itself.
  const min = links[0].offsetLeft;
  const max = links.at(-1).offsetLeft + links.at(-1).offsetWidth;
  const frames = lensJump(state.now, target, target.L > state.now.L ? 1 : -1).map(([o, L, R, h, neck]) => {
    const shift = Math.max(min - L, Math.min(0, max - R));
    return [o, L + shift, R + shift, h, neck];
  });
  state.jumping = true;
  state.stop = playFrames(frames, LENS_JUMP, (L, R, h, neck, t) => {
    draw(L, R, h, neck);
    if (t === 1) state.jumping = false;
  });
}

// Shows where the visitor is: -1 is the first screen and 0, 1, 2 are the sections of the links in order. Between whole numbers the page is scrolling from one section to the next.
// The lens moves on once the scroll is 60% of the way to the next section, so a pause near the middle does not make it flicker.
function placeLens(rail, p) {
  const state = lensStates.get(rail.querySelector('.section-links'));
  const shown = state ? state.shown : -1;
  moveLens(rail, p <= -0.5 ? -1 : shown < 0 || Math.abs(p - shown) >= 0.6 ? Math.round(p) : shown);
}

// Rolls the phone lens's label to new text. The old text leaves fast and the new text arrives slower and slightly later. Text that is still leaving is dropped at once when a newer change comes in.
// dir is 1 when the reader moves down the page and -1 when they move up. With inPlace the texts swap where they stand.
function rollLabel(tx, html, dir, inPlace) {
  if (tx.dataset.html === html) return;
  tx.dataset.html = html;
  tx.querySelectorAll('.to-above, .to-below, .to-here').forEach((el) => el.remove());
  const old = tx.querySelector('.cur');
  const item = document.createElement('span');
  item.innerHTML = html;
  item.className = !old ? 'cur' : inPlace ? 'from-here' : dir > 0 ? 'from-below' : 'from-above';
  tx.append(item);
  tx.style.width = `${item.offsetWidth}px`;
  if (!old) return;
  item.getBoundingClientRect();
  item.className = 'cur';
  old.className = inPlace ? 'to-here' : dir > 0 ? 'to-above' : 'to-below';
  setTimeout(() => old.remove(), 180);
}

// Sets the lens label's width from the text it shows. The width is measured again once Archivo has loaded, because the first width was measured in the fallback font.
function fitLabel(tx) {
  tx.style.width = `${tx.querySelector('.cur').offsetWidth}px`;
}

// On the store and valve pages the phone rail shows the logo and the shop name at the top of the page, as the landing page's first screen does. Once the page has scrolled 40 px the lens reads Valves.
function placeValvesLens(rail) {
  let last = null;
  const place = () => {
    const p = scrollY > 40 ? 0 : -1;
    if (p !== last) placePhoneLens(rail, p, last);
    last = p;
  };
  place();
  addEventListener('scroll', place, { passive: true });
}

// Shows where the visitor is on the phone rail: -1 is the first screen, where the lens shows the shop name, and 0, 1, 2 are the sections of the links in order. On a footer page p is the page's name.
// From the first section on, the lens turns to glass and the logo folds away. last is the place shown before, or null the first time.
// The phone lens does not travel. When it changes from one section to another, its glass eases to the new name's width in 300 ms and keeps its pill shape.
function placePhoneLens(rail, p, last) {
  const lens = rail.querySelector('.lens');
  if (!lensStates.has(lens)) {
    const shape = lensShape(lens);
    // now is the glass's right edge as drawn. A change starts from it, so a change that interrupts another does not jump to the old width first.
    const state = { jumping: false, stop: () => {}, now: null };
    state.draw = (R) => {
      state.now = R;
      shape(0, R, LENS_HEIGHT / 2, LENS_HEIGHT, LENS_HEIGHT);
    };
    lensStates.set(lens, state);
    // The lens also changes width when its padding springs open and when its arrow shows or hides, so its glass follows whenever no jump is playing. The padding changes only the border box.
    new lens.ownerDocument.defaultView.ResizeObserver(() => {
      if (!state.jumping) state.draw(lens.offsetWidth);
    }).observe(lens, { box: 'border-box' });
  }
  const state = lensStates.get(lens);
  const tx = lens.querySelector('.tx');
  const named = typeof p === 'string';
  const glass = named || p >= 0;
  const html = named ? p : glass ? rail.querySelectorAll('.section-links a')[p].textContent : `<span class="name">${rail.querySelector('.mark-name').textContent}</span>`;
  const w0 = lens.offsetWidth;
  const jump = glass && lens.classList.contains('glassy') && tx.dataset.html !== html && !calmMotion();
  lens.classList.toggle('glassy', glass);
  rail.classList.toggle('logo-off', glass);
  // During a change the label's width changes at once and the glass alone eases to it.
  tx.classList.toggle('jumping', jump);
  rollLabel(tx, html, last === null || p > last ? 1 : -1, p < 0 || last < 0);
  const w1 = lens.offsetWidth;
  state.stop();
  state.jumping = jump;
  if (!jump) return state.draw(w1);
  state.stop = playFrames([[0, state.now ?? w0], [1, w1]], 300, (R, t) => {
    // The arrow may have shown or hidden during the change, so the last frame takes the lens's width as it is then.
    state.draw(t === 1 ? lens.offsetWidth : R);
    if (t === 1) state.jumping = false;
  });
}

// Opens and closes the phone list of sections from the rail's lens. A tap outside the lens and the list closes it, and so does Esc.
// A small scroll, such as trackpad momentum, leaves the list open. It closes once the page has moved 48 px. Returns setMenu(open).
function sectionMenu(rail, menu) {
  const lens = rail.querySelector('.lens');
  let openedAt = 0;
  function setMenu(open) {
    if (open) {
      openedAt = scrollY;
      menu.classList.toggle('light', rail.classList.contains('on-light'));
    }
    menu.classList.toggle('open', open);
    lens.classList.toggle('open', open);
    lens.setAttribute('aria-expanded', open);
  }
  lens.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  document.addEventListener('click', (e) => { if (!lens.contains(e.target) && !menu.contains(e.target)) setMenu(false); });
  // Esc from a row of the list puts focus back on the lens.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (menu.classList.contains('open') && menu.contains(document.activeElement)) lens.focus();
    setMenu(false);
  });
  addEventListener('scroll', () => { if (menu.classList.contains('open') && Math.abs(scrollY - openedAt) > 48) setMenu(false); }, { passive: true });
  return setMenu;
}

// Gives each row of the phone section list its own lens glass, which style.css shows under the current row only.
// The list is not laid out on wide screens, so each glass is drawn again whenever its row changes size.
function menuLenses(menu) {
  for (const a of menu.querySelectorAll('a, button')) {
    const draw = lensShape(a);
    new a.ownerDocument.defaultView.ResizeObserver(() => {
      draw(0, a.offsetWidth, a.offsetHeight / 2, a.offsetHeight, a.offsetHeight);
    }).observe(a, { box: 'border-box' });
  }
}
