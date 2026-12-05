// Components shared by the landing page and the stylebook. Each function takes the elements it works on, so both pages run the same code.

const storeLink = (q) => `store/?q=${encodeURIComponent(q)}`;

// A search result row shows the designation, type and price, and links to the valve in the store.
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

// Generic envelope outlines with orange dimension lines for height and width. Each is a drawing of a kind of valve, not a measured one.
const valveOutlines = {
  tall: '<path d="M15 82V30Q15 8 30 8Q45 8 45 30V82Z"/><path d="M28 8V3h4v5"/><rect x="22" y="34" width="16" height="30"/><rect x="13" y="82" width="34" height="14"/><path d="M20 96v12M27 96v12M33 96v12M40 96v12"/><path class="dim" d="M55 3V108M52 3h6M52 108h6M15 115H45M15 112v6M45 112v6"/>',
  mini: '<path d="M21 90V22Q21 10 30 10Q39 10 39 22V90Z"/><path d="M29 10V4h2v6"/><rect x="25" y="30" width="10" height="26"/><path d="M23 90v18M26.5 90v18M30 90v18M33.5 90v18M37 90v18"/><path class="dim" d="M55 4V108M52 4h6M52 108h6M21 115H39M21 112v6M39 112v6"/>',
  bulb: '<path d="M19 82V72Q8 60 8 40Q8 9 30 9Q52 9 52 40Q52 60 41 72V82Z"/><path d="M28 9V3h4v6"/><rect x="22" y="26" width="16" height="34"/><rect x="15" y="82" width="30" height="14"/><path d="M20 96v12M27 96v12M33 96v12M40 96v12"/><path class="dim" d="M57 3V108M54 3h6M54 108h6M8 115H52M8 112v6M52 112v6"/>',
};

// Returns a valve card: a paper sheet with the designation and stock count, the type, the outline beside the spec rows, and the price with Add to cart.
// The designation links to the valve in the store and its link covers the card, while Add to cart stays a separate control on top.
// For a valve on sale, sale is 'beside', which puts the On sale tag beside the designation, or 'above' or 'above-more', which put it above the designation. Each shows the old price struck through.
// 'above-more' is for the sale card in the hero when more than one valve is on sale: a round cart button adds the valve shown, and See more opens the valves on sale.
function valveCard(valve, sale) {
  const card = document.createElement('article');
  card.className = `card paper${sale ? ` sale ${sale.startsWith('above') ? 'tag-above' : ''}` : ''}`;
  const tag = sale ? '<span class="tag">On sale</span>' : '';
  const was = sale ? `<span class="was">${valve.was}</span>` : '';
  const add = sale === 'above-more'
    ? `<button class="pill pill-orange pill-small add cart-button" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.3 11h10.3L20 8H6.4"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg></button><a class="pill pill-small pill-line" href="store/?sale">See more</a>`
    : '<button class="pill pill-orange pill-small add" type="button">Add to cart</button>';
  card.innerHTML = `
    <div class="head"><span class="who"><a class="valve-name" href="${storeLink(valve.name)}"></a>${tag}</span><span class="stock"></span></div>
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
    if (dir > 0 && atEnd) track.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && atStart) track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
    else track.scrollBy({ left: dir * step(), behavior: 'smooth' });
  }
  carousel.querySelector('.prev').addEventListener('click', () => go(-1));
  carousel.querySelector('.next').addEventListener('click', () => go(1));
}

// Fills the store catalogue with a card for each valve. A valve on sale has the On sale tag beside its designation.
function valveCatalogue(catalogue, valves) {
  catalogue.append(...valves.map((valve) => valveCard(valve, valve.was ? 'beside' : undefined)));
}

// Returns the open form of a valve card. It is larger, shows every spec row and has a close button.
// Outside the store it has its own link to the valve in the store, because a click on a card opens this form instead of the store. In the store it has none until the datasheet pages exist.
function openValveCard(valve, sale, inStore) {
  const card = valveCard(valve, sale);
  card.classList.add('open');
  if (!inStore) {
    const link = document.createElement('a');
    link.className = 'pill pill-small pill-line';
    link.href = storeLink(valve.name);
    link.textContent = 'Open in the store';
    card.querySelector('.add').before(link);
  }
  card.insertAdjacentHTML('afterbegin', '<button class="close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg></button>');
  return card;
}

// A plain click on a card in a carousel or in the store catalogue opens the card in a dialog over the darkened page. A click with Cmd, Ctrl, Shift or Alt still follows the designation's link to the store.
// The dialog sits inside the container, so a click on its Add to cart reaches the container's click handler. inStore is true on the store page.
function valveSheet(container, stock, inStore) {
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
    sheet.replaceChildren(openValveCard(valve, card.classList.contains('sale') ? 'beside' : undefined, inStore));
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

function setSearchOpen(rail, open) {
  rail.querySelector('.search').classList.toggle('open', open);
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

// Adds one valve to the cart. The first turns Shop into the cart, and each later one rolls the count on. While the search is open the button keeps reading Search.
function addToCart(rail) {
  const shop = rail.querySelector('.rail-end .pill');
  const n = Number(shop.dataset.count || 0) + 1;
  shop.dataset.count = n;
  if (rail.querySelector('.search').classList.contains('open')) return;
  shop.setAttribute('aria-label', cartLabel(n));
  if (n === 1) changeFace(shop, cartFace(1));
  else rollCount(shop, n);
}

// Changes what the button shows. The button stretches 22 px past its new width while it thins to 86% of its height, then snaps back to the new width in 520 ms. The old content blurs out as the new one blurs in.
function changeFace(shop, html) {
  const w0 = shop.offsetWidth;
  const old = shop.querySelector('.face:not(.leaving)')?.innerHTML ?? shop.innerHTML;
  shop.innerHTML = `<span class="face">${html}</span>`;
  shop.dataset.face = html;
  shop.classList.toggle('is-cart', html.startsWith('<svg'));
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

// Shows where the visitor is on the phone rail: -1 is the first screen, where the lens shows the shop name, and 0, 1, 2 are the sections of the links in order.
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
  const glass = p >= 0;
  const html = glass ? rail.querySelectorAll('.section-links a')[p].textContent : `<span class="name">${rail.querySelector('.mark-name').textContent}</span>`;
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('scroll', () => { if (menu.classList.contains('open') && Math.abs(scrollY - openedAt) > 48) setMenu(false); }, { passive: true });
  return setMenu;
}

// Gives each row of the phone section list its own lens glass, which style.css shows under the current row only.
// The list is not laid out on wide screens, so each glass is drawn again whenever its row changes size.
function menuLenses(menu) {
  for (const a of menu.querySelectorAll('a')) {
    const draw = lensShape(a);
    new a.ownerDocument.defaultView.ResizeObserver(() => {
      draw(0, a.offsetWidth, a.offsetHeight / 2, a.offsetHeight, a.offsetHeight);
    }).observe(a, { box: 'border-box' });
  }
}
