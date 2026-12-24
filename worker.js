// Cloudflare entry point. Ordinary pages are served as free static files; only the paths in run_worker_first reach this code.
import hotels from './api/hotels.js';
import hotel from './api/hotel.js';
import { KEEP, keyFor, worthKeeping, left } from './api/_store.js';
const API = { '/api/hotels': hotels, '/api/hotel': hotel };
const json = (b, s = 200, h = {}) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', ...h } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), key = env.LITEAPI_KEY || '';
    if (url.pathname === '/config.js') {
      const cfg = { demo: !key, test: /^sand/i.test(key), phone: env.PHONE || '+1-833-708-4599', wl: env.WHITELABEL_URL || '', car: env.CAR_PARTNER_URL || '', gtag: env.GTAG_ID || '', callConv: env.CALL_CONVERSION || '', bookConv: env.BOOK_CONVERSION || '' };
      return new Response('window.CFG=' + JSON.stringify(cfg) + ';', { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    }
    const run = API[url.pathname];
    if (run) {
      if (request.method !== 'GET') return json({ error: 'Not allowed.' }, 405);
      const q = Object.fromEntries(url.searchParams), id = keyFor(url.pathname, q, key), cache = caches.default, local = id && new Request(`${url.origin}/saved/${encodeURIComponent(id)}`);
      const send = (text, from) => new Response(text, { headers: { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', 'x-saved': from } });
      const near = (text, ttl) => ttl > 60 && ctx.waitUntil(cache.put(local, new Response(text, { headers: { 'cache-control': `public, s-maxage=${ttl}` } })));
      if (id) {
        const hit = await cache.match(local); if (hit) return send(hit.body, 'near');
        const kept = await env.PRICES?.getWithMetadata(id).catch(() => null);
        if (kept?.value && left(kept.metadata?.at) > 0) { near(kept.value, left(kept.metadata.at)); return send(kept.value, 'store'); }
      }
      let status = 200, body; const res = { setHeader() {}, status: s => (status = s, res), json: b => { body = b; } };
      await run({ query: q }, res);
      if (status !== 200) return json(body, status, { 'cache-control': 'no-store' });
      const at = new Date().toISOString(), text = JSON.stringify({ ...body, at });
      if (id && worthKeeping(url.pathname, body)) {
        near(text, KEEP);
        if (env.PRICES) ctx.waitUntil(env.PRICES.put(id, text, { expirationTtl: KEEP, metadata: { at } }).catch(e => console.error('Not saved:', e.message))); // over the daily limit: the search still works
      }
      return send(text, 'new');
    }
    // Hotel city pages stay out of Google until a production key is in place.
    const page = await env.ASSETS.fetch(request);
    if (/^prod/i.test(key)) return page;
    const copy = new Response(page.body, page); copy.headers.set('X-Robots-Tag', 'noindex, follow'); return copy;
  }
};
