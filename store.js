{
  // The store catalogue shows every valve in stock as a card. A plain click on a card opens it larger, as in the store preview.
  // Links from the landing page open it with a search term in ?q=, or with ?sale to show only the valves on sale.
  // After each change the page under the rail is different, so the rail's lit state and its rim are worked out again.
  const main = document.querySelector('main');
  const catalogue = main.querySelector('.catalogue');
  const params = new URLSearchParams(location.search);
  main.querySelector('.store-head .hero-search').elements.q.value = params.get('q') ?? '';
  // The catalogue runs from the body, so the rail's Sort opens the same sort list as the page's.
  const update = storeCatalogue(document.body, sampleStock, document.getElementById('sort-menu'), () => {
    onScroll();
    dispatchEvent(new Event('pagechange'));
  });
  main.querySelector('.filters').elements.sale.checked = params.has('sale');
  filterSheet(main, update);
  valveSheet(main, sampleStock);

  const rail = document.querySelector('.top-rail');
  railSearch(rail, document.querySelector('.search-results'), sampleStock);
  cartDrawer(rail, sampleStock, sampleDelivery, true);

  // The whole page is the Valves section, so its link stays lit and the lens stays under it.
  rail.classList.add('tracking');
  const placeDesktopLens = () => moveLens(rail, 0);
  document.fonts.ready.then(placeDesktopLens);
  addEventListener('resize', placeDesktopLens);

  // On phones the rail shows the logo and the shop name until the tools take their place.
  const lens = rail.querySelector('.lens');
  const tx = lens.querySelector('.tx');
  placePhoneLens(rail, -1, null);
  new ResizeObserver(() => fitLabel(tx)).observe(lens);
  document.fonts.ready.then(() => fitLabel(tx));

  // Once the page's own search and Sort have passed under the rail, or its Filters and Sort on phones, the rail shows its search, Filters and Sort in their place.
  // The rail's Filters opens the filter column in a list under it on desktop, and the Filters sheet on phones.
  const search = rail.querySelector('.search');
  const phone = matchMedia('(max-width: 760px)');
  const pageTools = () => main.querySelector(phone.matches ? '.store-tools' : '.store-head .hero-search');
  function placeTools() {
    const passed = pageTools().getBoundingClientRect().bottom < 80;
    search.classList.toggle('tucked', !passed);
    rail.classList.toggle('tools-on', passed);
    rail.classList.toggle('logo-off', passed && phone.matches);
    if (!passed) setFilterList(false);
  }
  menuLenses(rail.querySelector('.rail-tools'));
  const railFilters = rail.querySelector('.rail-filters');
  const setFilterList = filterList(railFilters, document.getElementById('filter-menu'), main);
  railFilters.addEventListener('click', () => {
    if (phone.matches) main.querySelector('.store-tools .open-filters').click();
    else setFilterList(railFilters.getAttribute('aria-expanded') !== 'true');
  });
  addEventListener('scroll', placeTools, { passive: true });
  addEventListener('resize', placeTools);
  placeTools();

  // The rail blurs once the page scrolls, and turns light while the cards are under its middle.
  function onScroll() {
    const cards = catalogue.querySelectorAll('.card');
    const under = cards.length > 0 && cards[0].getBoundingClientRect().top <= 40 && cards[cards.length - 1].getBoundingClientRect().bottom > 40;
    rail.classList.toggle('on-light', under);
    rail.classList.toggle('scrolled', scrollY > 8);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}
