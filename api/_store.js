// Saved results: every search and hotel page is kept for 15 days and reused, instead of asking the supplier again.
// Two layers: Cloudflare's local cache (free, per location), then KV (shared by all visitors, 1,000 writes a day on the free plan).
import { FEE } from './_service.js';
import { MIN_FEE } from './_fees.js';
export const DAYS = 15, KEEP = DAYS * 86400;
const RULES = 2; // raise this after changing how prices or hotel text are prepared, so old saved copies are not reused
const rules = [RULES, FEE.rate, FEE.min, FEE.max, Object.values(MIN_FEE).reduce((a, b) => a + b, 0)].join('-'); // changing our fee or the fee rules starts a fresh store
export function keyFor(path, q, apiKey = '') {
  const mode = /^sand/i.test(apiKey) ? 'test' : 'live', n = (v, d = 0) => (Number(v) || 0).toFixed(d);
  if (path === '/api/hotel') return /^[\w-]{1,40}$/.test(q.id || '') ? `${mode}/hotel/${RULES}/${q.id}` : '';
  const ages = String(q.ages || '').split(',').map(s => s.trim()).filter(Boolean).map(Number).sort((a, b) => a - b).join('.');
  if (!/^\d{4}-\d\d-\d\d$/.test(q.checkin || '') || !/^\d{4}-\d\d-\d\d$/.test(q.checkout || '')) return '';
  return `${mode}/search/${rules}/${n(q.lat, 2)},${n(q.lng, 2)},${n(q.r) === '0' ? 15 : n(q.r)}/${q.checkin}/${q.checkout}/${parseInt(q.rooms) || 1}r${parseInt(q.adults) || 2}a${ages ? 'c' + ages : ''}`.slice(0, 400);
}
export const worthKeeping = (path, body) => path === '/api/hotel' || body.hotels?.length > 0; // never save "no rooms" for 15 days
export const left = (at, now = Date.now()) => Math.floor(KEEP - (now - Date.parse(at)) / 1000);
