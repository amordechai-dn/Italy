async function loadDashboardData() {
  try {
    const response = await fetch('data/flights.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    };
    const date = value => {
      const parsed = new Date(`${value}T00:00:00Z`);
      return `${parsed.getUTCDate()}/${parsed.getUTCMonth() + 1}`;
    };
    const latestByDates = new Map();
    for (const check of data.priceChecks) {
      const key = `${check.departure}/${check.return}`;
      const previous = latestByDates.get(key);
      if (!previous || (check.checkedAt || '') > (previous.checkedAt || '')) latestByDates.set(key, check);
    }
    const verifiedChecks = [...latestByDates.values()].filter(check => check.status === 'verified' && check.priceForTwoILS);
    const lowestCurrent = verifiedChecks.reduce((best, check) => !best || check.priceForTwoILS < best.priceForTwoILS ? check : best, null);
    const preferred = data.recommendations.find(recommendation => recommendation.isBestChoice);

    setText('dashboard-passenger-count', data.passengers);
    setText('dashboard-night-count', data.nights);
    setText('dashboard-route', `${data.routes.outbound} · ${data.routes.return}`);
    setText('dashboard-flight-count', data.flights.length);
    setText('dashboard-current-low', lowestCurrent ? `${new Intl.NumberFormat('he-IL').format(lowestCurrent.priceForTwoILS)} ₪` : '—');
    if (preferred) setText('dashboard-preferred-dates', `${date(preferred.departure)}–${date(preferred.return)}`);
  } catch (error) {
    console.error('Unable to load dashboard data', error);
  }
}

loadDashboardData();
