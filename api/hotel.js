import { lite, ready } from './_lib.js';
const text = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&(?:apos|rsquo);/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cut = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
// Mandatory fees the hotel describes in its own text. Suppliers sometimes leave them out of the rate.
const FEE = /\b(resort|destination|amenit(?:y|ies)|facilit(?:y|ies)|urban|hotel services?|property services?|mandatory|hospitality|daily service)\b[^.;]{0,40}\b(fee|charge|surcharge)s?\b/i;
export const fees = d => [d.hotelImportantInformation, ...(d.policies || []).map(p => `${p.name || ''}: ${p.description || ''}`)]
  .flatMap(t => text(t).split(/(?<=[a-z)%]\.)\s+|\s[-•]\s/)).filter(t => FEE.test(t) && !/\b(pet|dog|cat|parking|clean)/i.test(t)).slice(0, 4).map(t => cut(t.trim(), 260));
export default async function (req, res) {
  if (!ready(res)) return;
  try {
    const d = (await lite('/data/hotel?timeout=4&hotelId=' + encodeURIComponent(req.query.id || ''))).data || {};
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.status(200).json({ about: cut(text(d.hotelDescription), 900), notes: cut(text(d.hotelImportantInformation), 700),
      photos: (d.hotelImages || []).slice(0, 8).map(i => i.url), facilities: (d.hotelFacilities || []).slice(0, 14), fees: fees(d) });
  } catch (e) { console.error(e); res.status(502).json({ error: 'Hotel details did not load.' }); }
}
