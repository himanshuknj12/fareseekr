// Cloudflare entry point. Ordinary pages are served as free static files; only the paths in run_worker_first reach this code.
import places from './api/places.js';
import hotels from './api/hotels.js';
import hotel from './api/hotel.js';
const API = { '/api/places': places, '/api/hotels': hotels, '/api/hotel': hotel };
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
      const cache = caches.default, hit = await cache.match(request); if (hit) return hit;
      let out; const head = {}, res = { setHeader: (k, v) => { head[k] = v; }, status: s => (head.s = s, res), json: b => { const { s, ...h } = head; out = json(b, s, h); } };
      await run({ query: Object.fromEntries(url.searchParams) }, res);
      if (out.status === 200 && out.headers.has('cache-control')) ctx.waitUntil(cache.put(request, out.clone()));
      return out;
    }
    // Hotel city pages stay out of Google until a production key is in place.
    const page = await env.ASSETS.fetch(request);
    if (/^prod/i.test(key)) return page;
    const copy = new Response(page.body, page); copy.headers.set('X-Robots-Tag', 'noindex, follow'); return copy;
  }
};
