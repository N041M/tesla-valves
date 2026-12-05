{
  // Store preview: the first eight valves in a carousel. On phones the first valve on sale leads it, because the hero has no room beside its text for the sale card.
  const carousel = document.querySelector('.preview .carousel');
  valveCarousel(carousel, sampleStock.slice(0, 8));
  // On wider screens the first valve on sale peeks in from the right edge of the hero instead, in a lane of its own at the top of main.
  const onSale = sampleStock.filter((valve) => valve.was);
  if (onSale.length) {
    const first = valveCard(onSale[0], 'beside');
    first.classList.add('sale-first');
    carousel.querySelector('.track').prepend(first);
    const lane = document.createElement('div');
    lane.className = 'peek-lane';
    lane.innerHTML = '<div class="peek"></div>';
    lane.firstElementChild.append(valveCard(onSale[0], onSale.length > 1 ? 'above-more' : 'above'));
    document.querySelector('main').prepend(lane);
    saleHoverIntent(lane.firstElementChild);
  }

  valveSheet(document.querySelector('main'), sampleStock);

  const rail = document.querySelector('.top-rail');
  railSearch(rail, document.querySelector('.search-results'), sampleStock);

  // Add to cart on any card, the sale card's round cart button included, puts the valve in the cart and changes the rail's button.
  document.querySelector('main').addEventListener('click', (e) => {
    if (e.target.closest('.card .add')) addToCart(rail);
  });

  // The rail shows which section is in view. The lens jumps to the next link as the scroll passes from one section to the next, and to the nearest section's link when the scroll stops.
  const sections = ['valves', 'about', 'contact'].map((id) => document.getElementById(id));

  // Returns -1 at the top of the hero, 0 at the store preview, 1 at About and 2 at Contact.
  function scrollPosition() {
    const y = scrollY + innerHeight * 0.4;
    const tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    // Between the hero and the store preview the position runs from -1 to 0 over the last half screen before the reading line reaches the preview. That stretch starts no earlier than the top of the page, because the preview starts less than half a screen below the reading line there. The lens appears halfway through it.
    const fadeIn = Math.max(tops[0] - innerHeight * 0.5, innerHeight * 0.4);
    if (y < tops[0]) return -1 + Math.max(0, (y - fadeIn) / (tops[0] - fadeIn));
    for (let i = 0; i < tops.length - 1; i++) {
      // Stay on a section for most of its length and move over during its last 30%.
      if (y < tops[i + 1]) return i + Math.max(0, ((y - tops[i]) / (tops[i + 1] - tops[i]) - 0.7) / 0.3);
    }
    return tops.length - 1;
  }

  // The rail search appears together with the section name. On phones that is when the lens leaves the shop name, so the name never shares the rail with the search. On wider screens it is when the glass lens lights up a section link.
  const phone = matchMedia('(max-width: 760px)');
  function tuckSearch() {
    rail.querySelector('.search').classList.toggle('tucked', !rail.classList.contains(phone.matches ? 'logo-off' : 'tracking'));
  }

  // The top rail switches to its light style while paper, the Contact section or a card in the store preview, is under the middle of the rail. The sale card in the hero covers only the rail's right end, so it leaves the rail dark.
  const paper = [...document.querySelectorAll('.contact, .track .card')];

  // A click on a section link sends the lens straight to that link, so it does not stop at the sections the page scrolls past. The scroll takes the lens back once the page reaches that section or stops scrolling.
  const links = [...rail.querySelectorAll('.section-links a')];
  let heading = null;
  rail.querySelector('.section-links').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    heading = links.indexOf(a);
    // A click on the first screen shows the lens at once. Its 300 ms fade is for the lens appearing while the visitor scrolls, and a smooth scroll to a section takes about as long, so a faded lens would only show once the page had arrived.
    const shape = rail.querySelector('.lens-shape');
    shape.style.transition = 'none';
    moveLens(rail, heading);
    // Reading the opacity makes the browser apply it before the transition comes back.
    getComputedStyle(shape).opacity;
    shape.style.transition = '';
    tuckSearch();
  });

  let settle;
  function place(p) {
    if (heading !== null && (p <= -0.5 || Math.round(p) !== heading)) return;
    heading = null;
    placeLens(rail, p);
    tuckSearch();
  }
  function onScroll() {
    rail.classList.toggle('on-light', paper.some((el) => {
      const b = el.getBoundingClientRect();
      return b.width && b.top <= 40 && b.bottom > 40;
    }));
    rail.classList.toggle('scrolled', scrollY > 8);
    place(scrollPosition());
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!('onscrollend' in window)) heading = null;
      place(Math.round(scrollPosition()));
    }, 140);
  }
  // A smooth scroll can pause for longer than the settle timer, so browsers with the scrollend event wait for it before the scroll takes the lens back.
  addEventListener('scrollend', () => {
    heading = null;
    place(Math.round(scrollPosition()));
  });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // On phones the lens shows the section in view and opens the list of sections.
  const lens = rail.querySelector('.lens');
  const menu = document.querySelector('.menu');
  menuLenses(menu);
  let last = null;
  let picking = false;

  // Returns -1 on the first screen and 0 to 2 for the sections. The label only moves on once the section edge is 24 px past the reading line, so a slow scroll across an edge does not make it flicker.
  // The scroll after a pick from the list skips that margin, because a pick lands on the section's top, and About is short enough on phones that its top falls inside that margin.
  function phonePlace() {
    const y = scrollY + innerHeight * 0.4;
    const tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    const p = tops.reduce((at, top, k) => (top <= y ? k : at), -1);
    if (last === null || p === last || picking) return p;
    // Within the margin the label keeps the place on the near side of the edge the reader just crossed, which is not always the last place when one scroll jumps several.
    const down = p > last;
    return Math.abs(y - tops[down ? p : p + 1]) >= 24 ? p : down ? p - 1 : p + 1;
  }

  function showPhone() {
    const p = phonePlace();
    if (p === last) return;
    placePhoneLens(rail, p, last);
    menu.querySelectorAll('a').forEach((a, k) => a.toggleAttribute('aria-current', k === p));
    if (p < 0) setMenu(false);
    last = p;
    tuckSearch();
  }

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

  // Picking a section closes the list, and the link scrolls there.
  menu.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    setMenu(false);
    const target = document.querySelector(a.hash);
    picking = Math.abs(target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)) > 1;
  });

  // The arrow shows only when the reader seems to want the sections. Scrolling up by more than 24 px shows it at the next stop, once the reader has been at least one screen below the place where the arrow last went away. A tap on the page while it rests shows it at once, and a second tap hides it. Scrolling 24 px down hides it too. The scroll after a pick from the list does not count.
  // A small scroll, such as trackpad momentum, leaves the list open. It closes once the page has moved 48 px.
  // Browsers without the scrollend event use a 150 ms pause to find the stop.
  let restTimer;
  let lastTop = scrollY;
  let moved = 0;
  let from = scrollY;
  let deepest = from;
  let wanted = false;
  function rest() {
    if (picking) showPhone();
    lens.classList.add('resting');
    if (wanted) lens.classList.add('armed');
    wanted = false;
    picking = false;
  }

  let queued = false;
  addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(() => { queued = false; showPhone(); });
    queued = true;
    if (menu.classList.contains('open') && Math.abs(scrollY - openedAt) > 48) setMenu(false);

    lens.classList.remove('resting');
    if (!('onscrollend' in window)) {
      clearTimeout(restTimer);
      restTimer = setTimeout(rest, 150);
    }
    const dy = scrollY - lastTop;
    lastTop = scrollY;
    if (!dy || picking) {
      moved = 0;
      return;
    }
    moved = Math.sign(dy) === Math.sign(moved) ? moved + dy : dy;
    deepest = Math.max(deepest, scrollY);
    if (moved <= -24 && deepest - from >= innerHeight) wanted = true;
    if (moved >= 24) {
      wanted = false;
      if (lens.classList.contains('armed')) {
        lens.classList.remove('armed');
        from = deepest = scrollY;
      }
    }
  }, { passive: true });
  if ('onscrollend' in window) addEventListener('scrollend', rest);
  rest();

  // A tap counts when it moves less than 10 px, lasts under 500 ms, misses every link and control, and starts while the page rests, so a tap that stops a flick does nothing.
  let press = null;
  document.addEventListener('pointerdown', (e) => {
    press = { x: e.clientX, y: e.clientY, t: e.timeStamp, still: lens.classList.contains('resting') };
  });
  document.addEventListener('pointerup', (e) => {
    if (!press || !press.still || !lens.classList.contains('glassy') || menu.classList.contains('open')) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) >= 10 || e.timeStamp - press.t > 500) return;
    if (e.target.closest('a, button, input, textarea, label, .top-rail, .menu, .search-results')) return;
    lens.classList.toggle('armed');
  });

  // The label is measured again whenever the lens changes size, because a label set on a wider screen, where the lens is not shown, measures 0.
  const tx = lens.querySelector('.tx');
  new ResizeObserver(() => fitLabel(tx)).observe(lens);
  addEventListener('resize', showPhone);
  document.fonts.ready.then(() => fitLabel(tx));
  showPhone();

  // The form has nowhere to send yet.
  document.querySelector('.contact-form').addEventListener('submit', (e) => e.preventDefault());
}
