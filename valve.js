{
  // The valve page shows the valve named in ?v=, for example valve/?v=XX02, until each valve has an address of its own.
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

  paperRail(document.querySelector('.top-rail'), sampleStock, sampleDelivery);
}
