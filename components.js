// Components shared by the landing page and the stylebook. Each function takes the elements it works on, so both pages run the same code.

const storeLink = (q) => `store/?q=${encodeURIComponent(q)}`;

// A valve card and a search result row have the same parts: designation, type and price.
function valveRow(valve, className) {
  const a = document.createElement('a');
  a.className = className;
  a.href = storeLink(valve.name);
  for (const [cls, text] of [['valve-name', valve.name], ['valve-type', valve.type], ['valve-price', valve.price]]) {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    a.append(span);
  }
  return a;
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

// While the rail search is open, the Shop button reads Search and opens the store with the search term.
function setSearchOpen(rail, open) {
  rail.querySelector('.search').classList.toggle('open', open);
  rail.querySelector('.search-toggle').setAttribute('aria-expanded', open);
  const shop = rail.querySelector('.rail-end .pill');
  shop.textContent = open ? 'Search' : 'Shop';
  const q = open ? rail.querySelector('.search input').value.trim() : '';
  shop.href = q ? storeLink(q) : 'store/';
}

// The rail search expands on click and lists matching valves in the results panel as you type.
function railSearch(rail, results, stock) {
  const search = rail.querySelector('.search');
  const toggle = search.querySelector('.search-toggle');
  const input = search.querySelector('input');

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

  input.addEventListener('input', () => {
    place();
    setSearchOpen(rail, true);
    const q = input.value.trim();
    results.hidden = !q;
    if (q) showResults(results, findValves(stock, q));
  });

  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  // A click on the Search button leaves the search open, so the button still carries the search term when the click lands.
  document.addEventListener('pointerdown', (e) => {
    if (!search.parentElement.contains(e.target) && !results.contains(e.target)) close();
  });
}

// Shows where the visitor is: -1 is the first screen and 0, 1, 2 are the sections of the links in order.
// Between whole numbers the lens is on its way from one link to the next and stretches a little.
function placeLens(rail, p) {
  const links = [...rail.querySelectorAll('.section-links a')];
  const lens = rail.querySelector('.rail-lens');
  const i = Math.max(0, Math.min(links.length - 1, Math.floor(p)));
  const j = Math.min(links.length - 1, i + 1);
  const t = Math.max(0, p - i);
  const a = links[i], b = links[j];
  const width = a.offsetWidth + (b.offsetWidth - a.offsetWidth) * t + Math.sin(Math.PI * t) * 16;
  const centre = a.offsetLeft + a.offsetWidth / 2 + (b.offsetLeft + b.offsetWidth / 2 - a.offsetLeft - a.offsetWidth / 2) * t;
  lens.style.width = `${width}px`;
  lens.style.transform = `translateX(${centre - width / 2}px)`;
  lens.style.opacity = Math.max(0, Math.min(1, p + 1));
  rail.classList.toggle('tracking', p > -0.5);
  links.forEach((link, k) => link.classList.toggle('current', p > -0.5 && k === Math.round(p)));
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

// Shows where the visitor is on the phone rail: -1 is the first screen, where the lens shows the shop name, and 0, 1, 2 are the sections of the links in order.
// From the first section on, the lens turns to glass and the logo folds away. last is the place shown before, or null the first time.
function placePhoneLens(rail, p, last) {
  const lens = rail.querySelector('.lens');
  const glass = p >= 0;
  lens.classList.toggle('glassy', glass);
  rail.classList.toggle('logo-off', glass);
  const html = glass ? rail.querySelectorAll('.section-links a')[p].textContent : `<span class="name">${rail.querySelector('.mark-name').textContent}</span>`;
  rollLabel(lens.querySelector('.tx'), html, last === null || p > last ? 1 : -1, p < 0 || last < 0);
}
