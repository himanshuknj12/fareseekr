import fs from 'node:fs';
import './src/places.js';
import { parse, esc, strip, inline } from './src/content.mjs';
import { FEE, serviceFee } from './api/_service.js';
const env = process.env, preview = process.argv.includes('--preview');
const cf = process.argv.includes('--cloudflare'); // Cloudflare: worker.js supplies config.js and the test-key rules
const out = preview ? 'preview' : 'dist', demo = preview || (!cf && !env.LITEAPI_KEY);
const test = !cf && !demo && /^sand/i.test(env.LITEAPI_KEY); // sandbox key: rates are for testing, so rate pages stay out of Google
const site = (env.SITE_URL || 'https://fareseekr.com').replace(/\/$/, ''), phone = env.PHONE || '+1-833-708-4599', tel = phone.replace(/[^\d+]/g, '');
const cfg = { demo, test, phone, wl: env.WHITELABEL_URL || '', car: env.CAR_PARTNER_URL || '', gtag: env.GTAG_ID || '', callConv: env.CALL_CONVERSION || '', bookConv: env.BOOK_CONVERSION || '' };
const POSTED = '2026-12-23';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
for (const f of ['app.css', 'app.js', 'places.js', 'track.js', 'reservations.js', 'cities.json', 'favicon.ico', 'favicon.svg', 'icon-192.png', 'apple-touch-icon.png']) fs.copyFileSync('src/' + f, `${out}/${f}`);
if (!preview) fs.cpSync('src/og', out + '/og', { recursive: true });
if (!cf) fs.writeFileSync(out + '/config.js', 'window.CFG=' + JSON.stringify(cfg) + ';\n');
const read = f => fs.readFileSync('src/' + f, 'utf8'), home = read('index.html'), page = read('page.html'), footer = read('footer.html');
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const PLACES = globalThis.PLACES, LP = new Set(PLACES.filter(p => p[3]).map(p => p[0])), urls = [];
const org = { '@type': 'TravelAgency', '@id': site + '/#org', name: 'FareSeekr', url: site + '/', telephone: phone, email: 'support@fareseekr.com', logo: site + '/icon-192.png', legalName: 'ThirstyCamel Tours and Travel Private Limited', parentOrganization: { '@type': 'Organization', name: 'ThirstyCamel Tours and Travel Private Limited' } };
const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + path })) });
const lpCity = PLACES.filter(p => p[3]).map(p => p[0]);
const cityNav = `<div class="fc"><p><b>Hotels:</b> ${lpCity.map(n => `<a class="in" href="/hotels/${slug(n)}">${n}</a>`).join(' ')}</p><p><b>Car rentals:</b> ${lpCity.map(n => `<a class="in" href="/car-rentals/${slug(n)}">${n}</a>`).join(' ')}</p></div>`;
const cityList = PLACES.filter(p => p[3]).map(p => `<div><a href="/hotels/${slug(p[0])}">${p[0]}</a><a href="/car-rentals/${slug(p[0])}">Cars</a></div>`).join('');
const fill = (t, v) => { for (const k in v) t = t.replaceAll(`{{${k}}}`, () => v[k]); return t; };
function write(path, tpl, v, { index = true, ld = [], type = 'website', date } = {}) {
  const url = site + path, show = index && !demo, pic = `/og/${path === '/' ? 'home' : path.slice(1).replace(/\//g, '-')}.png`, og = site + (fs.existsSync('src' + pic) ? pic : '/og/home.png');
  const head = (show ? '' : '<meta name="robots" content="noindex,follow">') + (preview ? '' : `<link rel="canonical" href="${url}"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#1555b8">`)
    + (path === '/' && !preview ? `<meta name="google-site-verification" content="${env.GOOGLE_VERIFY || '-7gZ7ANXYvwodRcPfO9kIyJafWGTgnMEoM7jxvi5dzE'}"><meta name="msvalidate.01" content="9363BDA85BF154374ED34D0C46FDFCF1">` : '')
    + `<meta property="og:type" content="${type}"><meta property="og:site_name" content="FareSeekr"><meta property="og:title" content="${v.title}"><meta property="og:description" content="${v.desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`
    + (ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : '');
  const html = fill(fill(tpl, { footer, ...v, head }), { base: preview ? '' : '/', phone, tel, year: new Date().getUTCFullYear(), citynav: preview ? '' : cityNav, citylist: preview ? '' : cityList });
  const dir = out + path; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(dir + '/index.html', html);
  if (show) urls.push([url, date]);
}
// Longer sections for the most searched guides: content/expand.txt, same slugs, added before the common questions
const EXTRA = Object.fromEntries(parse('content/expand.txt').map(p => [p.slug, p]));
const posts = fs.readdirSync('content').filter(f => /^\d/.test(f)).sort().flatMap(f => parse('content/' + f)).map(p => EXTRA[p.slug] ? { ...p, html: p.html + EXTRA[p.slug].html, words: p.words + EXTRA[p.slug].words } : p);
const FAQ = Object.fromEntries(parse('content/faqs.txt').map(p => [p.slug, p.faq]));
const faq = k => (FAQ[k] || []).map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${preview ? esc(strip(a)) : inline(a)}</p></details>`).join('');
const faqLd = list => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) });
const card = p => `<a href="/blog/${p.slug}"><b>${esc(p.title)}</b><span>${esc(p.desc)}</span></a>`;
const pick = ['hotel-prices-2027', 'hotel-resort-fees-explained', 'where-to-stay-in-las-vegas', 'renting-a-car-under-25', 'rental-car-insurance-explained', 'how-much-does-it-cost-to-rent-a-car'].map(s => posts.find(p => p.slug === s));
const guides = preview ? '' : `<section class="band bl"><h2>Travel guides</h2><div class="posts">${pick.map(card).join('')}</div><a class="more" href="/blog">See all ${posts.length} guides</a></section>`;
write('/', home, { title: preview ? 'FareSeekr travel search' : 'FareSeekr: compare US hotels and rental cars', desc: 'Compare hotels and rental cars across the US. Hotel prices cover the full stay, including our service fee and the taxes and fees the supplier lists.', h1: 'Find a hotel or rental car, anywhere in the US', sub: 'Hotel prices cover the full stay, including our service fee and the taxes and fees the supplier lists.', tab: 'hotels', city: '', guides, faqh: 'Hotel and car rental questions', faq: faq('home') }, { ld: [org, faqLd(FAQ.home), { '@type': 'WebSite', url: site + '/', name: 'FareSeekr', publisher: { '@id': org['@id'] } }] });
if (!preview) {
  for (const [n, st, , lp] of PLACES) if (lp) {
    const c = `${n}, ${st}`, about = type => { const l = posts.filter(p => p.city === n && p.type === type); return l.length ? `<section class="band bl"><h2>Plan your ${n} trip</h2><div class="posts">${[...l, ...posts.filter(p => p.type === type && !p.city).slice(0, 3 - l.length)].map(card).join('')}</div></section>` : ''; };
    write('/hotels/' + slug(n), home, { title: `Hotels in ${c}: compare total prices | FareSeekr`, desc: `Compare ${n} hotels by full stay price, guest rating and cancellation terms.`, h1: `Hotels in ${c}`, sub: 'Compare the full stay price, guest rating and cancellation terms.', tab: 'hotels', city: c, guides: about('H'), faqh: `${n} hotel questions`, faq: faq('hotels/' + slug(n)) }, { index: !test, ld: [org, faqLd(FAQ['hotels/' + slug(n)]), crumbs([['Home', '/'], [`Hotels in ${n}`, '/hotels/' + slug(n)]])] });
    write('/car-rentals/' + slug(n), home, { title: `Car rentals in ${c} | FareSeekr`, desc: `Pick the right rental car for your ${n} trip by seats, bags and fuel use.`, h1: `Car rentals in ${c}`, sub: 'Choose by seats, bags and fuel use, then check prices for your dates.', tab: 'cars', city: c, guides: about('C'), faqh: `${n} car rental questions`, faq: faq('car-rentals/' + slug(n)) }, { ld: [org, faqLd(FAQ['car-rentals/' + slug(n)]), crumbs([['Home', '/'], [`Car rentals in ${n}`, '/car-rentals/' + slug(n)]])] });
  }
  const pages = parse('content/pages.txt', { phone, tel }), rv = pages.find(p => p.slug === 'reservations');
  const items = list => list.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${inline(a)}</p></details>`).join('');
  write('/reservations', page, { title: esc(rv.title), desc: esc(rv.desc), body: fill(read('reservations.html'), { info: rv.html.replace(/<h2>/g, '</div><div><h2>').replace('</div>', '') + '</div>', faq: items(rv.faq) }) }, { ld: [org, faqLd(rv.faq), crumbs([['Home', '/'], ['Reservations', '/reservations']])] });
  const money = n => '$' + n.toLocaleString('en-US');
  const feeTable = '<div class="scroll"><table><tr><th>Hotel total before our fee</th><th>Our fee</th><th>Total you see</th></tr>' + [100, 200, 350, 500, 990, 2000].map(n => `<tr><td>${money(n)}</td><td>${money(serviceFee(n))}</td><td>${money(n + serviceFee(n))}</td></tr>`).join('') + '</table></div>';
  for (const p of pages) p.html = p.html.replace('<p>[fee table]</p>', feeTable);
  for (const p of pages.filter(p => p !== rv)) write('/' + p.slug, page, { title: esc(p.title) + (/FareSeekr/.test(p.title) ? '' : ' | FareSeekr'), desc: esc(p.desc), body: `<div class="band post"><article><p class="crumb"><a href="/">Home</a></p><h1>${esc(p.title)}</h1>${p.html}${p.faqHtml}</article></div>` }, { ld: [org] });
  for (const p of posts) {
    const hotel = p.type === 'H', kind = hotel ? 'hotels' : 'car-rentals', pl = PLACES.find(x => x[0] === p.city), where = pl ? `${pl[0]}, ${pl[1]}` : '';
    const link = pl ? (LP.has(p.city) ? `/${kind}/${slug(p.city)}` : `/?t=${hotel ? 'hotels' : 'cars'}&amp;place=${encodeURIComponent(where)}#search`) : `/?t=${hotel ? 'hotels' : 'cars'}#search`;
    const same = posts.filter(x => x !== p && x.city && x.city === p.city), kin = posts.filter(x => x !== p && x.type === p.type && !!x.city === !!p.city), at = posts.indexOf(p);
    const rel = [...same, ...[...kin].sort((a, b) => ((posts.indexOf(a) - at + 100) % 100) - ((posts.indexOf(b) - at + 100) % 100))].slice(0, 5);
    const path = '/blog/' + p.slug, sec = hotel ? 'Hotels' : 'Rental cars';
    const body = `<div class="band post"><article><p class="crumb"><a href="/">Home</a> / <a href="/blog">Blog</a> / <a href="/blog#${hotel ? 'hotels' : 'cars'}">${sec}</a></p><h1>${esc(p.title)}</h1><p class="by">By FareSeekr. Published December 23, 2026. ${Math.max(1, Math.round(p.words / 220))} min read</p>${p.html}<h2>Common questions</h2>${p.faqHtml}<p class="by">Prices, fees and rules change. Confirm the details with the hotel or rental company before you book.</p></article><aside class="side"><div class="cta"><h3>${hotel ? 'Compare hotels' : 'Compare rental cars'}${where ? ' in ' + p.city : ''}</h3><p>${hotel ? 'See full stay prices, guest ratings and cancellation terms side by side.' : 'Find the class that fits your group and bags, then check prices.'}</p><a class="btn" href="${link}">${hotel ? 'Search hotels' : 'Search cars'}</a></div><div><h3>Read next</h3><ul>${rel.map(r => `<li><a href="/blog/${r.slug}">${esc(r.title)}</a></li>`).join('')}</ul></div>${pl ? '' : `<div><h3>${sec} by city</h3><ul>${lpCity.slice(0, 8).map(n => `<li><a href="/${kind}/${slug(n)}">${hotel ? 'Hotels' : 'Car rentals'} in ${n}</a></li>`).join('')}</ul></div>`}</aside></div>`;
    write(path, page, { title: esc(p.title), desc: esc(p.desc), body }, { type: 'article', date: POSTED, ld: [org, { '@type': 'BlogPosting', headline: p.title, image: `${site}/og/blog-${p.slug}.png`, description: p.desc, datePublished: POSTED, dateModified: POSTED, mainEntityOfPage: site + path, author: { '@id': org['@id'] }, publisher: { '@id': org['@id'] }, articleSection: sec, keywords: p.keyword, wordCount: p.words }, crumbs([['Home', '/'], ['Blog', '/blog'], [p.title, path]]), faqLd(p.faq)] });
  }
  const group = (id, h, f) => `<section class="band bl" id="${id}"><h2>${h}</h2><div class="posts">${posts.filter(f).map(card).join('')}</div></section>`;
  write('/blog', page, { title: 'Hotel and car rental guides | FareSeekr blog', desc: `${posts.length} practical guides to US hotels and rental cars: where to stay, what fees mean, insurance, tolls, age rules and how to pay less.`, body: `<div class="bh"><div class="band"><h1>Hotel and rental car guides</h1><p>${posts.length} short, practical guides to choosing where to stay, understanding the fees and renting the right car in the US.</p></div></div>` + group('hotels', 'Hotel advice', p => p.type === 'H' && !p.city) + group('stay', 'Where to stay, city by city', p => p.type === 'H' && p.city) + group('cars', 'Rental car advice', p => p.type === 'C' && !p.city) + group('car-cities', 'Renting a car, city by city', p => p.type === 'C' && p.city) }, { date: POSTED, ld: [org, crumbs([['Home', '/'], ['Blog', '/blog']])] });
  const lost = fill(page, { title: 'Page not found | FareSeekr', desc: 'This page does not exist.', head: '<meta name="robots" content="noindex"><link rel="icon" href="/favicon.ico">', body: '<div class="band post"><article><h1>We could not find that page</h1><p>It may have moved. Try a <a href="/#search">hotel or car search</a>, or read our <a href="/blog">travel guides</a>.</p></article></div>', footer });
  fs.writeFileSync(out + '/404.html', fill(lost, { phone, tel, year: new Date().getUTCFullYear(), citynav: cityNav }));
  if (cf) {
    const v = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
    fs.writeFileSync(out + '/_redirects', v.redirects.flatMap(r => { const p = r.source.replace('/:p*', '/*'); return (/[*.]/.test(p) ? [p] : [p, p + '/']).map(x => `${x} ${r.destination} 301`); }).join('\n') + '\n');
    fs.writeFileSync(out + '/_headers', '/*\n' + v.headers[0].headers.map(h => `  ${h.key}: ${h.value}`).join('\n') + '\n\nhttps://:worker.:account.workers.dev/*\n  X-Robots-Tag: noindex\n'); // test address stays out of Google
  }
  // IndexNow tells Bing and other search engines about new and changed pages. The key is public by design.
  const key = 'a88a68c085b2bfcbb0554b1b352b7e0e'; fs.writeFileSync(`${out}/${key}.txt`, key);
  const live = cf && env.WORKERS_CI && await fetch(`${site}/${key}.txt`, { signal: AbortSignal.timeout(8000) }).then(async r => r.ok && (await r.text()).trim() === key, () => false); // a check before the file is live makes Bing reject the key
  if (live) await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: urls.map(u => u[0]) }), signal: AbortSignal.timeout(15000) }).then(r => console.log('IndexNow', r.status), e => console.log('IndexNow skipped:', e.message));
  fs.writeFileSync(out + '/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${site}/sitemap.xml\n`);
  fs.writeFileSync(out + '/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(([u, d]) => `<url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('') + '</urlset>');
}
console.log(`${posts.length} posts, ${urls.length} indexable page(s) in ${out}/, ${cf ? 'Cloudflare build' : demo ? 'SAMPLE DATA' : test ? 'TEST RATES (sandbox key)' : 'live rates'}`);
