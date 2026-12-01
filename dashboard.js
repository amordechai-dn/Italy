async function loadDashboardData() {
  try {
    const [flightResponse, hotelResponse] = await Promise.all([
      fetch('data/flights.json', { cache: 'no-cache' }),
      fetch('data/hotels.json', { cache: 'no-cache' })
    ]);
    if (!flightResponse.ok || !hotelResponse.ok) throw new Error('Unable to load trip data');
    const [flights, hotels] = await Promise.all([flightResponse.json(), hotelResponse.json()]);
    const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value; };
    const date = value => { const [, month, day] = value.split('-').map(Number); return `${day}/${month}`; };
    const preferred = flights.recommendations.find(item => item.isBestChoice);
    setText('dashboard-passenger-count', flights.passengers);
    setText('dashboard-night-count', flights.nights);
    if (preferred) setText('dashboard-preferred-dates', `${date(preferred.departure)}–${date(preferred.return)}/${preferred.return.slice(0, 4)}`);
    const list = document.getElementById('trip-stays');
    hotels.destinations.forEach(destination => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = destination.name === 'קומו' ? 'אגם קומו' : destination.name;
      const details = document.createElement('span');
      const dates = document.createElement('bdi');
      dates.dir = 'ltr';
      dates.textContent = `${date(destination.arrival)}–${date(destination.departure)}`;
      details.append(dates, document.createTextNode(` · ${destination.nights} לילות`));
      item.append(title, details);
      list.append(item);
    });
    const check = preferred && flights.priceChecks
      .filter(item => item.departure === preferred.departure && item.return === preferred.return && item.checkedAt && item.status === 'verified')
      .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))[0];
    if (check) {
      setText('dashboard-outbound', check.outbound.time);
      setText('dashboard-return', check.returnFlight.time.replace('+1', '') + (check.returnFlight.time.includes('+1') ? ' (+1)' : ''));
      setText('dashboard-price', `₪${new Intl.NumberFormat('he-IL').format(check.pricePerAdultILS)}`);
      setText('dashboard-price-note', `בדיקה מ־${check.checkedAt.split('-').reverse().join('/')} · המחיר בשקלים הוא אומדן לפי השער במועד הבדיקה. המחיר והזמינות עשויים להשתנות.`);
    } else {
      setText('dashboard-price-note', 'אין בדיקת מחיר מאומתת לתאריכים המועדפים.');
    }
  } catch (error) {
    console.error('Unable to load trip data', error);
    document.getElementById('trip-stays').textContent = 'לא ניתן לטעון את פרטי המסלול. כדאי לרענן את העמוד.';
    document.getElementById('dashboard-price-note').textContent = 'לא ניתן לטעון את בדיקת המחיר.';
  }
}
loadDashboardData();
