import { lite, ready, readTrip, merge } from './_lib.js';
export default async function (req, res) {
  if (!ready(res)) return;
  const q = req.query, trip = readTrip(q);
  if (trip.error) return res.status(400).json(trip);
  try {
    // Search by coordinates from our own city list. Nuitee's place lookups cost $0.01 each, so never call /data/places here.
    const lat = Number(q.lat), lng = Number(q.lng), radius = Math.min(25, Math.max(5, Number(q.r) || 15)) * 1000;
    if (!q.lat || !q.lng || !(lat > 17 && lat < 72 && lng > -180 && lng < -64)) return res.status(400).json({ error: 'Choose a US city.' });
    const max = Number(process.env.HOTEL_LIMIT) || 150; // Cloudflare's free plan has a small processing budget per search
    const [rates, stat] = await Promise.all([
      lite('/hotels/rates', { latitude: lat, longitude: lng, radius, checkin: trip.checkin, checkout: trip.checkout, occupancies: trip.occupancies,
        currency: 'USD', guestNationality: 'US', maxRatesPerHotel: max < 150 ? 3 : 6, includeHotelData: true, limit: max, timeout: 10 }),
      lite('/data/hotels?limit=' + Math.round(max * 1.3) + `&latitude=${lat}&longitude=${lng}&radius=${radius}`).catch(() => ({ data: [] })) // stars and review counts only
    ]);
    res.setHeader('Cache-Control', 's-maxage=300'); // worker.js keeps results for 15 days; this line only matters on Vercel
    res.status(200).json({ nights: trip.nights, occupancies: trip.occupancies, hotels: merge(rates, stat.data, { nights: trip.nights, rooms: trip.occupancies.length }) });
  } catch (e) { console.error(e); res.status(502).json({ error: 'Live rates did not load. Try again, or call us.' }); }
}
