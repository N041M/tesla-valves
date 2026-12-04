// Components shared by the landing page and the stylebook. Each function takes the elements it works on, so both pages run the same code.

const storeLink = (valve) => `store/?q=${encodeURIComponent(valve.name)}`;

// A valve card and a search result row have the same parts: designation, type and price.
function valveRow(valve, className) {
  const a = document.createElement('a');
  a.className = className;
  a.href = storeLink(valve);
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

// The rail search expands on click and lists matching valves in the results panel as you type.
function railSearch(rail, results, stock) {
  const search = rail.querySelector('.search');
  const toggle = search.querySelector('.search-toggle');
  const input = search.querySelector('input');

  function close() {
    search.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    input.value = '';
    results.hidden = true;
  }

  toggle.addEventListener('click', () => {
    if (search.classList.contains('open')) return close();
    search.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true');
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
    const q = input.value.trim();
    results.hidden = !q;
    if (q) showResults(results, findValves(stock, q));
  });

  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.addEventListener('pointerdown', (e) => {
    if (!search.contains(e.target) && !results.contains(e.target)) close();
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
