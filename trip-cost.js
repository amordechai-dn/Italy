// The comparison is calculated from saved snapshots, not live prices.
function calculateTripCost(flights, hotels) {
  const preferred = flights.recommendations.find(item => item.isBestChoice);
  if (!preferred || !hotels.destinations.length) return null;
  const checks = flights.priceChecks.filter(check =>
    check.departure === preferred.departure && check.return === preferred.return &&
    check.status === 'verified' && check.fareFamily === 'Classic' &&
    check.passengers === 2 && check.baggageIncluded && Number.isFinite(check.priceForTwoILS)
  );
  const flight = checks.sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))[0];
  const cheapest = hotels.destinations.map(destination => {
    const options = destination.hotels.filter(hotel =>
      hotel.breakfastIncluded && hotel.freeCancellation &&
      Number.isFinite(hotel.priceForTwoILS) && hotel.priceForTwoILS > 0
    );
    return options.sort((a, b) => a.priceForTwoILS - b.priceForTwoILS)[0];
  });
  if (!flight || cheapest.some(hotel => !hotel)) return null;

  const hotelTotal = cheapest.reduce((sum, hotel) => sum + hotel.priceForTwoILS, 0);
  const current = { hotelTotal, flightTotal: flight.priceForTwoILS, total: hotelTotal + flight.priceForTwoILS,
    hotelCheckedAt: hotels.checkedAt, flightCheckedAt: flight.checkedAt, cheapest };

  // Compare a common dated snapshot, not an unrelated earlier flight fare.
  const history = [...(hotels.priceHistory || [])]
    .filter(snapshot => snapshot.checkedAt < hotels.checkedAt)
    .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
  for (const snapshot of history) {
    const previousFlight = checks.find(check => check.checkedAt === snapshot.checkedAt);
    const previousHotelPrices = hotels.destinations.map(destination => {
      const prices = destination.hotels.map(hotel => snapshot.pricesForTwoILS[hotel.name])
        .filter(price => Number.isFinite(price) && price > 0);
      return prices.length ? Math.min(...prices) : null;
    });
    if (!previousFlight || previousHotelPrices.some(price => price === null)) continue;
    const previousHotelTotal = previousHotelPrices.reduce((sum, price) => sum + price, 0);
    const previousTotal = previousHotelTotal + previousFlight.priceForTwoILS;
    return { current, previous: { checkedAt: snapshot.checkedAt, hotelTotal: previousHotelTotal,
      flightTotal: previousFlight.priceForTwoILS, total: previousTotal }, difference: current.total - previousTotal };
  }
  return { current, previous: null, difference: null };
}

if (typeof module !== 'undefined') module.exports = { calculateTripCost };
