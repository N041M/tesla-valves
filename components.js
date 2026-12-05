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
// The phone lens does not travel. When it changes from one section to another, its glass stretches 18 px past the new name and pinches in, comes back narrower and taller, and settles.
function placePhoneLens(rail, p, last) {
  const lens = rail.querySelector('.lens');
  if (!lensStates.has(lens)) {
    const shape = lensShape(lens);
    // now is the glass as drawn: its right edge, height and neck. A jump starts from it, so a jump that interrupts another does not snap back to a pill first.
    const state = { jumping: false, stop: () => {}, now: null };
    state.draw = (L, R, cy, h, neck) => {
      state.now = { R, h, neck };
      shape(L, R, cy, h, neck);
    };
    lensStates.set(lens, state);
    // The lens also changes width when its padding springs open and when its arrow shows or hides, so its glass follows whenever no jump is playing. The padding changes only the border box.
    new lens.ownerDocument.defaultView.ResizeObserver(() => {
      if (!state.jumping) state.draw(0, lens.offsetWidth, LENS_HEIGHT / 2, LENS_HEIGHT, LENS_HEIGHT);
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
  // During a jump the label's width changes at once and the glass alone carries the stretch.
  tx.classList.toggle('jumping', jump);
  rollLabel(tx, html, last === null || p > last ? 1 : -1, p < 0 || last < 0);
  const w1 = lens.offsetWidth;
  const H = LENS_HEIGHT;
  state.stop();
  state.jumping = jump;
  if (!jump) return state.draw(0, w1, H / 2, H, H);
  const from = state.now ?? { R: w0, h: H, neck: H };
  state.stop = playFrames([
    [0, from.R, from.h, from.neck], [0.4, w1 + 18, 0.92 * H, 0.55 * H], [0.7, w1 - 4, 1.1 * H, 1.08 * H], [0.88, w1 + 1, 0.97 * H, 0.99 * H], [1, w1, H, H],
  ], LENS_JUMP, (R, h, neck, t) => {
    // The arrow may have shown or hidden during the jump, so the last frame takes the lens's width as it is then.
    state.draw(0, t === 1 ? lens.offsetWidth : R, H / 2, h, neck);
    if (t === 1) state.jumping = false;
  });
}
