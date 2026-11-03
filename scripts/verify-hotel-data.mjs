import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const data = JSON.parse(await readFile(join(root, 'data', 'hotels.json'), 'utf8'));
const html = await readFile(join(root, 'hotels', 'index.html'), 'utf8');
const errors = [];

if (data.schemaVersion !== 1) errors.push('גרסת מבנה נתוני המלונות אינה נתמכת');
if (data.source !== 'Booking.com') errors.push('מקור נתוני המלונות אינו Booking.com');
if (!/^\d{4}-\d{2}-\d{2}$/.test(data.checkedAt)) errors.push('חסר תאריך בדיקת מלונות תקין');
if (data.party?.adults !== 2) errors.push('החיפוש צריך להיות עבור שני מבוגרים');
if (data.destinations.length !== 3) errors.push(`נדרשים שלושה יעדים, נמצאו ${data.destinations.length}`);

let hotelCount = 0;
for (const destination of data.destinations) {
  if (destination.hotels.length !== 3) errors.push(`${destination.name}: נדרשות שלוש אפשרויות מלון`);
  const nights = (Date.parse(`${destination.departure}T00:00:00Z`) - Date.parse(`${destination.arrival}T00:00:00Z`)) / 86_400_000;
  if (nights !== destination.nights) errors.push(`${destination.name}: מספר הלילות לא תואם לתאריכים`);
  for (const hotel of destination.hotels) {
    hotelCount += 1;
    if (!(hotel.rating > 8)) errors.push(`${hotel.name}: הדירוג אינו מעל 8`);
    if (!hotel.breakfastIncluded) errors.push(`${hotel.name}: ארוחת הבוקר אינה מסומנת ככלולה בתעריף`);
    if (!hotel.freeCancellation) errors.push(`${hotel.name}: אין ביטול חינם בתעריף המסומן`);
    if (!(hotel.priceForTwoILS > 0) || !(hotel.reviewCount > 0) || !(hotel.distanceFromCenterKm >= 0)) errors.push(`${hotel.name}: חסר מחיר, מספר חוות דעת או מרחק מהמרכז`);
    const url = new URL(hotel.bookingUrl);
    if (url.hostname !== 'www.booking.com') errors.push(`${hotel.name}: הקישור אינו ל־Booking.com`);
    if (url.searchParams.get('checkin') !== destination.arrival || url.searchParams.get('checkout') !== destination.departure) {
      errors.push(`${hotel.name}: קישור Booking אינו תואם לתאריכי היעד`);
    }
  }
}

if (hotelCount !== 9) errors.push(`נדרשות תשע אפשרויות מלון, נמצאו ${hotelCount}`);
if (!html.includes('../data/hotels.json') && !html.includes('hotels.js')) errors.push('עמוד המלונות אינו מחובר למקור הנתונים');
if (!html.includes('id="hotel-table-body"')) errors.push('טבלת המלונות אינה נטענת ממקור הנתונים');
if (!html.includes('מחיר ללילה')) errors.push('חסרה עמודת מחיר ללילה');

if (errors.length) {
  console.error(errors.map((error) => `✗ ${error}`).join('\n'));
  process.exit(1);
}

console.log(`✓ אומתו ${hotelCount} אפשרויות מלון בשלושה יעדים; לכל אחת דירוג מעל 8, ארוחת בוקר וביטול חינם`);
