{
  // The store catalogue shows every valve in stock as a card. A plain click on a card opens it larger, as in the store preview.
  const main = document.querySelector('main');
  const catalogue = main.querySelector('.catalogue');
  valveCatalogue(catalogue, sampleStock);
  valveSheet(main, sampleStock, true);

  const rail = document.querySelector('.top-rail');
  railSearch(rail, document.querySelector('.search-results'), sampleStock);
  main.addEventListener('click', (e) => {
    if (e.target.closest('.card .add')) addToCart(rail);
  });

  // The whole page is the Valves section, so its link stays lit and the lens stays under it.
  rail.classList.add('tracking');
  const placeDesktopLens = () => moveLens(rail, 0);
  document.fonts.ready.then(placeDesktopLens);
  addEventListener('resize', placeDesktopLens);

  // On phones the lens reads Valves and opens the list of sections. Its arrow always shows, because the list is the way back to the landing page.
  const lens = rail.querySelector('.lens');
  const menu = document.querySelector('.menu');
  menuLenses(menu);
  sectionMenu(rail, menu);
  placePhoneLens(rail, 0, null);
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
    const b = catalogue.getBoundingClientRect();
    rail.classList.toggle('on-light', b.top <= 40 && b.bottom > 40);
    rail.classList.toggle('scrolled', scrollY > 8);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
}
