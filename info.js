{
  // The footer pages show placeholder text until it is written. The Delivery page fills its table from the cart's delivery data.
  paperRail(document.querySelector('.top-rail'), sampleStock, sampleDelivery, document.querySelector('main h1').textContent);
  document.querySelector('.rates')?.replaceWith(ratesTable(sampleDelivery));
}
