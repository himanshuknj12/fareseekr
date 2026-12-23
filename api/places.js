import { lite, ready } from './_lib.js';
export default async function (req, res) {
  if (!ready(res)) return;
  const q = String(req.query.q || '').slice(0, 80);
  if (q.length < 3) return res.status(200).json([]);
  try {
    const r = await lite('/data/places?textQuery=' + encodeURIComponent(q));
    res.setHeader('Cache-Control', 's-maxage=604800');
    res.status(200).json((r.data || []).slice(0, 6).map(p => ({ id: p.placeId, name: p.displayName, sub: p.formattedAddress })));
  } catch (e) { console.error(e); res.status(502).json({ error: 'Place search is unavailable.' }); }
}
