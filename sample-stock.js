// Placeholder stock until the admin page and its database exist. Designations, specs, prices and counts are not real.
// The values differ from valve to valve so the store's filters have something to sort out.
// shape picks one of the envelope outlines in components.js. A valve with a was price is on sale.
const sampleStock = [
  { name: 'XX01', type: 'Lorem ipsum', price: '£12.00', heater: 'X.X V', base: 'XX', equiv: 'XX00', stock: '12 in stock', shape: 'tall' },
  { name: 'XX02', type: 'Dolor sit', price: '£8.50', heater: 'X.X V', base: 'XY', equiv: 'XX00', stock: '4 in stock', shape: 'mini' },
  { name: 'XX03', type: 'Amet consectetur', price: '£24.00', heater: 'XX.X V', base: 'XX', equiv: 'XX00', stock: '2 in stock', shape: 'bulb' },
  { name: 'XX04', type: 'Dolor sit', price: '£9.00', heater: 'X.X V', base: 'XY', equiv: 'XX00', stock: '20 in stock', shape: 'mini' },
  { name: 'XY05', type: 'Lorem ipsum', price: '£18.00', was: '£22.00', heater: 'XX V', base: 'XZ', equiv: 'XX00', stock: '6 in stock', shape: 'bulb' },
  { name: 'XY06', type: 'Amet consectetur', price: '£30.00', was: '£36.00', heater: 'XX.X V', base: 'XX', equiv: 'XX00', stock: '3 in stock', shape: 'tall' },
  { name: 'XY07', type: 'Dolor sit', price: '£6.50', heater: 'X.X V', base: 'XZ', equiv: 'XX00', stock: '9 in stock', shape: 'mini' },
  { name: 'XY08', type: 'Lorem ipsum', price: '£15.00', heater: 'XX V', base: 'XX', equiv: 'XX00', stock: '1 in stock', shape: 'tall' },
];

// Placeholder valve page values until the valve data exists. Each valve in stock gets a made-up Orange tester result: Good, Worn or Fail with a value from 1 to 15.
const sampleTests = [['Good', 13], ['Good', 12], ['Worn', 7], ['Good', 11], ['Good', 14], ['Worn', 6], ['Good', 10], ['Fail', 3]];
for (const valve of sampleStock) {
  Object.assign(valve, { anode: 'XXX V', current: 'XX mA', dissipation: 'X.X W' });
  valve.tests = Array.from({ length: parseInt(valve.stock, 10) }, (_, i) => sampleTests[i % sampleTests.length]);
}

// Placeholder order for the thank-you page until the payment providers send the real one.
const sampleOrder = { number: 'TV-0000', name: 'Jane Doe', address: '1 Lorem Street, Edinburgh EH1 1AA', country: 'United Kingdom', method: 'Tracked', lines: [{ name: 'XX02', qty: 2 }, { name: 'XY05', qty: 1 }] };

// Placeholder destinations, delivery methods and prices until delivery is decided. Prices are in pounds.
const sampleDelivery = [
  { country: 'United Kingdom', methods: [{ name: 'Standard', time: '3 to 5 working days', price: 4 }, { name: 'Tracked', time: '1 to 2 working days', price: 7.5 }] },
  { country: 'Ireland', methods: [{ name: 'Standard', time: '5 to 7 working days', price: 9 }, { name: 'Tracked', time: '3 to 5 working days', price: 14 }] },
  { country: 'Germany', methods: [{ name: 'Standard', time: '5 to 7 working days', price: 10 }, { name: 'Tracked', time: '3 to 5 working days', price: 15 }] },
  { country: 'United States', methods: [{ name: 'Standard', time: '7 to 10 working days', price: 16 }, { name: 'Tracked', time: '5 to 7 working days', price: 24 }] },
];
