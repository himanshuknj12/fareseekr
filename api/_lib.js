import { serviceFee } from './_service.js';
import { honest } from './_fees.js';

export async function lite(path, body, tries = 3) {
  const r = await fetch((process.env.LITEAPI_BASE || 'https://api.liteapi.travel/v3.0') + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'X-API-Key': process.env.LITEAPI_KEY, accept: 'application/json', 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000)
  });
  if (r.status === 204) return { data: [] };
  // Test keys allow 5 requests a second, production keys 250: wait briefly and try again.
  if (r.status === 429 && tries > 0) { await new Promise(f => setTimeout(f, (4 - tries) * 700 + Math.random() * 900)); return lite(path, body, tries - 1); }
  if (!r.ok) throw new Error('Supplier returned ' + r.status);
  return r.json();
}

export const ready = res => process.env.LITEAPI_KEY ? true : (res.status(503).json({ error: 'Live rates are not switched on yet.' }), false);

const DAY = 864e5, isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s));

export function readTrip(q) {
  const { checkin, checkout } = q;
  if (!isDate(checkin) || !isDate(checkout)) return { error: 'Choose check-in and check-out dates.' };
  const nights = Math.round((Date.parse(checkout) - Date.parse(checkin)) / DAY);
  if (nights < 1 || nights > 30) return { error: 'Stays can be 1 to 30 nights.' };
  if (Date.parse(checkin) < Date.now() - 2 * DAY) return { error: 'Check-in is in the past.' };
  const rooms = Math.min(5, Math.max(1, parseInt(q.rooms) || 1));
  const adults = Math.min(20, Math.max(rooms, parseInt(q.adults) || 2));
  const ages = String(q.ages || '').split(',').map(s => s.trim()).filter(Boolean).map(Number).filter(n => n >= 0 && n < 18).slice(0, 6);
  return { checkin, checkout, nights, occupancies: occupancies(rooms, adults, ages) };
}

export function occupancies(rooms, adults, ages) {
  const o = Array.from({ length: rooms }, (_, i) => ({ adults: Math.floor(adults / rooms) + (i < adults % rooms ? 1 : 0) }));
  if (ages.length) o[0].children = ages;
  return o;
}

// One offer can hold a rate per room. Price = whole stay, every room, plus any mandatory fee the supplier lists as not included.
export function offer(rt) {
  const rates = rt.rates || [];
  if (!rates.length) return null;
  const perRoom = new Map();
  rates.forEach((r, i) => { const k = r.occupancyNumber ?? i; if (!perRoom.has(k)) perRoom.set(k, r); });
  const list = [...perRoom.values()];
  const base = list.reduce((s, r) => s + (Number(r.retailRate?.total?.[0]?.amount) || 0), 0);
  if (!base) return null;
  let later = 0, unknown = false, listed = false;
  for (const r of list) for (const t of r.retailRate?.taxesAndFees || []) {
    listed = true;
    if (t.included === false) { if (Number(t.amount) > 0) later += Number(t.amount); else unknown = true; }
  }
  const c = list[0].cancellationPolicies || {};
  return {
    room: list[0].name || 'Room', board: list[0].boardName || '',
    refundable: list.every(r => r.cancellationPolicies?.refundableTag === 'RFN'),
    cancelBy: c.cancelPolicyInfos?.[0]?.cancelTime || null,
    total: +(base + later).toFixed(2), later: +later.toFixed(2), taxUnknown: unknown || !listed
  };
}

// The supplier can list one room twice with the same terms; keep the cheapest.
const unique = () => { const seen = new Set(); return o => { const k = [o.room.trim().toLowerCase(), o.board.toLowerCase(), o.refundable].join('|'); return !seen.has(k) && seen.add(k); }; };

export function merge(rates, statics, { nights = 1, rooms = 1 } = {}) {
  const info = new Map();
  for (const h of [...(statics || []), ...(rates.hotels || [])]) info.set(h.id, { ...info.get(h.id), ...h });
  return (rates.data || []).map(d => {
    const h = info.get(d.hotelId); if (!h?.name) return null;
    const offers = honest(d.hotelId, (d.roomTypes || []).map(offer).filter(Boolean), nights, rooms).sort((a, b) => a.total - b.total).filter(unique()).slice(0, 6)
      .map(o => { const service = serviceFee(o.total); return { ...o, service, total: +(o.total + service).toFixed(2) }; }); // our fee is mandatory, so it belongs in the total
    if (!offers.length) return null;
    return { id: d.hotelId, name: h.name, addr: h.address || '', photo: h.main_photo || h.thumbnail || '',
      stars: Number(h.stars ?? h.starRating) || 0, rating: Number(h.rating) || 0, reviews: Number(h.reviewCount) || 0, offers };
  }).filter(Boolean);
}
