import { lite, ready, readTrip, merge } from './_lib.js';
export default async function (req, res) {
  if (!ready(res)) return;
  const q = req.query, trip = readTrip(q);
  if (trip.error) return res.status(400).json(trip);
  try {
    let placeId = q.placeId;
    if (!placeId) {
      if (!q.place) return res.status(400).json({ error: 'Enter a destination.' });
      placeId = (await lite('/data/places?textQuery=' + encodeURIComponent(String(q.place).slice(0, 80)))).data?.[0]?.placeId;
      if (!placeId) return res.status(404).json({ error: 'We could not find that destination.' });
    }
    const [rates, stat] = await Promise.all([
      lite('/hotels/rates', { placeId, checkin: trip.checkin, checkout: trip.checkout, occupancies: trip.occupancies,
        currency: 'USD', guestNationality: 'US', maxRatesPerHotel: 6, includeHotelData: true, limit: 150, timeout: 10 }),
      lite('/data/hotels?limit=200&placeId=' + encodeURIComponent(placeId)).catch(() => ({ data: [] })) // stars and review counts only
    ]);
    res.setHeader('Cache-Control', 's-maxage=300'); // repeat ad clicks on one search reuse one supplier call
    res.status(200).json({ placeId, nights: trip.nights, occupancies: trip.occupancies, hotels: merge(rates, stat.data) });
  } catch (e) { console.error(e); res.status(502).json({ error: 'Live rates did not load. Try again, or call us.' }); }
}
