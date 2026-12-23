import { lite, ready } from './_lib.js';
const text = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cut = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
export default async function (req, res) {
  if (!ready(res)) return;
  try {
    const d = (await lite('/data/hotel?timeout=4&hotelId=' + encodeURIComponent(req.query.id || ''))).data || {};
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.status(200).json({ about: cut(text(d.hotelDescription), 900), notes: cut(text(d.hotelImportantInformation), 700),
      photos: (d.hotelImages || []).slice(0, 8).map(i => i.url), facilities: (d.hotelFacilities || []).slice(0, 14) });
  } catch (e) { console.error(e); res.status(502).json({ error: 'Hotel details did not load.' }); }
}
