# FareSeekr search site

Hotel and rental car search for US travelers. No framework, no packages to install. Runs on Vercel.

## Publish
Vercel builds the site from this folder; `vercel.json` holds the settings. Variables are listed in `.env.example`.
With a sandbox `LITEAPI_KEY` (starts with `sand`), visitors see a "Test rates" note and hotel rate pages stay out of Google. Both end when you add the production key and redeploy.

## Cloudflare (free plan, allows business sites)
Import this repository in Workers & Pages. Build command `npm run build:cloudflare`, deploy command `npx wrangler deploy`. Add `LITEAPI_KEY` as a secret under Settings > Variables and Secrets.

## Content
- `content/1` to `content/4`: the 100 blog posts, in plain text. Edit, save and redeploy.
- `content/pages.txt`: about, contact, FAQs, refund, terms and privacy pages, at the same addresses as the old site.

## Rental cars
Set `CAR_PARTNER_URL` to an affiliate deep link, with placeholders `{place} {iata} {pickup} {dropoff}`.
Until then the car page helps people choose a class and call. It never shows invented prices.

## Tracking
`GTAG_ID` turns on the Google tag. Events: `search`, `view_item`, `phone_click`, `book_click`. `CALL_CONVERSION` and `BOOK_CONVERSION` report conversions to Google Ads. Phone clicks are not calls: also turn on Google's website call tracking and count calls by length.

## Commands
`npm run build` builds `dist/`. `npm test` checks price totals and the search endpoint.
Not yet tested against the live supplier: the API code follows the published docs and was tested with mocked replies.

## Keeping the hotel API free
Only call Nuitee's rates and hotel-data endpoints. Its Places ($0.01) and Price index ($0.05) endpoints are billed per request, so city search uses `src/cities.json` (GeoNames, CC BY 4.0) instead.

## Missing hotel fees
`api/_fees.js` hides rates that leave out a mandatory hotel fee. Rescan the city pages every few months: any hotel whose `/api/hotel` answer has `fees` text while its cheapest offer lists under $8 a night belongs in that list.
