import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const data = JSON.parse(await readFile(join(root, 'data', 'flights.json'), 'utf8'));
const html = await readFile(join(root, 'flights', 'index.html'), 'utf8');
const dashboardHtml = await readFile(join(root, 'index.html'), 'utf8');
const errors = [];
const key = (flight) => `${flight.departure}/${flight.return}`;
const flightKeys = new Set(data.flights.map(key));

if (data.schemaVersion !== 1) errors.push('גרסת מבנה נתוני הטיסות אינה נתמכת');
if (data.flights.length !== 38) errors.push(`ציפינו ל־38 רשומות טיסה, נמצאו ${data.flights.length}`);
if (new Set(data.flights.map(key)).size !== data.flights.length) errors.push('נמצאו תאריכי טיסה כפולים');
if (data.priceChecks.length < 1) errors.push('יומן בדיקות המחיר ריק');

for (const flight of data.flights) {
  const nights = (Date.parse(`${flight.return}T00:00:00Z`) - Date.parse(`${flight.departure}T00:00:00Z`)) / 86_400_000;
  if (nights !== 7) errors.push(`${key(flight)}: משך הנסיעה אינו שבעה לילות`);
  const departureWeekday = new Date(`${flight.departure}T00:00:00Z`).getUTCDay();
  const weekdayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const expectedPattern = `${weekdayNames[departureWeekday]} עד ${weekdayNames[(departureWeekday + 7) % 7]}`;
  if (flight.dayPattern !== expectedPattern) errors.push(`${key(flight)}: יום הנסיעה לא תואם לתאריך (${flight.dayPattern})`);
}

for (const check of data.priceChecks) {
  const matchingFlight = data.flights.find((flight) => key(flight) === key(check));
  if (!matchingFlight) errors.push(`${key(check)}: בדיקת מחיר ללא שורת טיסה תואמת`);
  const segmentSum = check.outbound.pricePerAdultUSD + check.returnFlight.pricePerAdultUSD;
  const segmentDisplayRounding = check.segmentPricesRounded ? 1.5 : 0.01;
  if (Math.abs(segmentSum - check.pricePerAdultUSD) > segmentDisplayRounding) {
    errors.push(`${key(check)}: סכום מקטעי המחיר אינו תואם למחיר לאדם`);
  }
  if (check.pricePerAdultUSD * check.passengers !== check.priceForTwoUSD) {
    errors.push(`${key(check)}: מחיר הזוג אינו תואם למחיר לאדם`);
  }
  if (matchingFlight && ['priceForTwoILS', 'priceForTwoUSD'].some((field) => field in matchingFlight)) {
    errors.push(`${key(check)}: המחיר הוזן פעמיים — גם בשורת הטיסה וגם ביומן הבדיקות`);
  }
}

for (const recommendation of data.recommendations) {
  if (!flightKeys.has(key(recommendation))) errors.push(`${key(recommendation)}: המלצה ללא שורת טיסה`);
  if (!recommendation.title || !recommendation.reason || !recommendation.weather) {
    errors.push(`${key(recommendation)}: פרטי ההמלצה אינם שלמים`);
  }
}
const recommendationDates = data.recommendations.map((recommendation) => recommendation.departure);
if (recommendationDates.some((date, index) => index > 0 && date < recommendationDates[index - 1])) {
  errors.push('ההמלצות אינן מסודרות לפי תאריך');
}
if (data.recommendations.filter((recommendation) => recommendation.isBestChoice).length !== 1) {
  errors.push('צריכה להיות המלצה מועדפת אחת, שאינה תלויה בסדר הכרונולוגי');
}

if ((html.match(/<table\b/g) ?? []).length !== 1) errors.push('בעמוד הטיסות צריכה להופיע טבלה אחת בלבד');
if (!html.includes('<tbody id="all-flights-body"></tbody>')) errors.push('גוף הטבלה אינו נטען ממקור הנתונים');
if (/<tbody[^>]*>\s*<tr/.test(html)) errors.push('נשארו נתוני טיסה כפולים בתוך ה־HTML');
if (!html.includes('id="recommendation-list"')) errors.push('אזור ההמלצות אינו מחובר למקור הנתונים');
if (!html.includes('id="flight-passenger-count"') || !html.includes('id="flight-night-count"')) errors.push('פרטי הנסיעה בעמוד הטיסות אינם מחוברים למקור הנתונים');
if (!dashboardHtml.includes('dashboard.js?v=')) errors.push('עמוד המרכז אינו נטען ממקור הנתונים');
if (!dashboardHtml.includes('id="dashboard-flight-count"') || !dashboardHtml.includes('id="dashboard-current-low"')) errors.push('נתוני סיכום הטיסות בעמוד המרכז אינם דינמיים');

if (errors.length) {
  console.error(errors.map((error) => `✗ ${error}`).join('\n'));
  process.exit(1);
}

console.log(`✓ אומתו ${data.flights.length} טיסות, ${data.priceChecks.length} בדיקות מחיר ו־${data.recommendations.length} המלצות; אין רשומות כפולות ב־HTML`);
