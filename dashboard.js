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
    const cost = calculateTripCost(flights, hotels);
    if (cost) {
      const money = value => `${new Intl.NumberFormat('he-IL').format(value)} ₪`;
      const checkedDate = value => value.split('-').reverse().join('/');
      setText('budget-hotels', money(cost.current.hotelTotal));
      setText('budget-flight', money(cost.current.flightTotal));
      setText('budget-total', money(cost.current.total));
      if (cost.previous) {
        document.getElementById('budget-change-row').hidden = false;
        setText('budget-previous-label', `בהשוואה ל־${checkedDate(cost.previous.checkedAt)} (${money(cost.previous.total)})`);
        const change = cost.difference;
        setText('budget-change', change === 0 ? 'ללא שינוי' : `${change > 0 ? 'עלייה' : 'ירידה'} של ${money(Math.abs(change))}`);
      }
      const twinRoom = cost.current.cheapest.some(hotel => hotel.roomDescription?.includes('שתי מיטות יחיד'));
      setText('budget-note', `מחירי המלונות נבדקו ב־${checkedDate(cost.current.hotelCheckedAt)} והטיסות ב־${checkedDate(cost.current.flightCheckedAt)}. המחירים אינם חיים ויכולים להשתנות. המחיר כולל ארוחת בוקר וביטול חינם במלונות ומזוודה בטיסה; אינו כולל רכבות, אוכל ואטרקציות. ${twinRoom ? 'החדר הזול בקומו כולל שתי מיטות יחיד. ' : ''}ההשוואה בשקלים מושפעת גם משער הדולר; סוג החדר בבדיקה הקודמת לא אומת.`);
    } else {
      setText('budget-note', 'אין מספיק נתוני מחיר מאומתים כדי לחשב אומדן.');
    }
  } catch (error) {
    console.error('Unable to load trip data', error);
    document.getElementById('trip-stays').textContent = 'לא ניתן לטעון את פרטי המסלול. כדאי לרענן את העמוד.';

  }
}
loadDashboardData();
