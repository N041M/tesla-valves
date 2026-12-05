{
  // The store catalogue shows every valve in stock as a card. A plain click on a card opens it larger, as in the store preview.
  // Links from the landing page open it with a search term in ?q=, or with ?sale to show only the valves on sale.
  // After each change the page under the rail is different, so the rail's lit state and its rim are worked out again.
  const main = document.querySelector('main');
  const catalogue = main.querySelector('.catalogue');
  const params = new URLSearchParams(location.search);
  main.querySelector('.store-head .hero-search').elements.q.value = params.get('q') ?? '';
  const update = storeCatalogue(main, sampleStock, document.getElementById('sort-menu'), () => {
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

  // On phones the lens reads Valves once the page has scrolled, and it opens the list of sections. Its arrow always shows on the Valves lens, because the list is the way back to the landing page.
  const lens = rail.querySelector('.lens');
  const menu = document.querySelector('.menu');
  menuLenses(menu);
  sectionMenu(rail, menu);
  placeValvesLens(rail);
  lens.classList.add('armed');
  const tx = lens.querySelector('.tx');
  new ResizeObserver(() => fitLabel(tx)).observe(lens);
  document.fonts.ready.then(() => fitLabel(tx));

  // The rail's search appears once the page's own search field has passed under the rail.
  const search = rail.querySelector('.search');
  const pageSearch = main.querySelector('.store-head .hero-search');
  new IntersectionObserver(([entry]) => search.classList.toggle('tucked', entry.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(pageSearch);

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
