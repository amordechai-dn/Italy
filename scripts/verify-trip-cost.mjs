import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculateTripCost } = require('../trip-cost.js');
const flights = JSON.parse(await readFile(new URL('../data/flights.json', import.meta.url)));
const hotels = JSON.parse(await readFile(new URL('../data/hotels.json', import.meta.url)));
const cost = calculateTripCost(flights, hotels);
assert.equal(cost.current.hotelTotal, 4382);
assert.equal(cost.current.flightTotal, 4292);
assert.equal(cost.current.total, 8674);
assert.equal(cost.previous.checkedAt, '2026-10-07');
assert.equal(cost.previous.total, 7537);
assert.equal(cost.difference, 1137);

const modifiedHotels = structuredClone(hotels);
modifiedHotels.destinations[0].hotels[1].priceForTwoILS = 1000;
assert.equal(calculateTripCost(flights, modifiedHotels).current.total, 7669);
modifiedHotels.priceHistory = [];
assert.equal(calculateTripCost(flights, modifiedHotels).previous, null);
console.log('✓ אומת חישוב עלות הטיול וההשוואה לבדיקה הקודמת');
