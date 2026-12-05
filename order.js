{
  // The thank-you page shows the sample order until the payment providers send the real one. It leaves the cart alone, because only the payment providers can say that an order was paid.
  document.querySelector('main > section').append(orderPage(sampleOrder, sampleStock, sampleDelivery));
  paperRail(document.querySelector('.top-rail'), sampleStock, sampleDelivery);
}
