{
  // The valve page shows the valve named in ?v=, for example valve/?v=XX02, until each valve has an address of its own.
  // The page is paper from top to bottom, so the rail stays light, and the lens stays under Valves.
  const section = document.querySelector('main > section');
  const name = new URLSearchParams(location.search).get('v')?.toUpperCase();
  const valve = sampleStock.find((v) => v.name === name);
  if (valve) {
    section.append(valvePage(valve));
    document.title = `${valve.name} | Valves and tubes | Tesla Valves`;
  } else {
    const none = document.createElement('p');
    none.className = 'no-results';
    none.textContent = 'No valve found';
    section.append(none);
  }

  const rail = document.querySelector('.top-rail');
  railSearch(rail, document.querySelector('.search-results'), sampleStock);
  cartDrawer(rail, sampleStock, sampleDelivery, true);
  rail.classList.add('tracking', 'on-light');
  const placeDesktopLens = () => moveLens(rail, 0);
  document.fonts.ready.then(placeDesktopLens);
  addEventListener('resize', placeDesktopLens);

  // On phones the rail starts with the logo and the shop name and opens the list of sections, as on the store page.
  const lens = rail.querySelector('.lens');
  const menu = document.querySelector('.menu');
  menuLenses(menu);
  sectionMenu(rail, menu);
  placeValvesLens(rail);
  lens.classList.add('armed');
  const tx = lens.querySelector('.tx');
  new ResizeObserver(() => fitLabel(tx)).observe(lens);
  document.fonts.ready.then(() => fitLabel(tx));

  addEventListener('scroll', () => rail.classList.toggle('scrolled', scrollY > 8), { passive: true });
}
