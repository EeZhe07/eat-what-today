# Makan Lah 吃啦

For people who can't decide what to eat. Tap once and get one lunch you can get to, or answer a few quick questions and choose from a short list. English and 中文.

**Status: online with real shops, not shared yet:** https://eat-what-today-six.vercel.app. Shops come live from Google Maps. See "Before anyone gets the link" in `docs/decisions.md`.

## Run it

```
npm install
npm run dev
```

It needs a Google key: create `.env.local` with the line `GOOGLE_MAPS_API_KEY=your-key`. That file never goes to GitHub, and the key never reaches the browser.

Then open http://localhost:3000. Other commands: `npm test`, `npm run typecheck`, `npm run build`.

To work on the screens without using up searches, add the line `NEXT_PUBLIC_SAMPLE_SHOPS=1` to `.env.local` and restart. Shops are then made up and marked "Sample". Tests always use made-up shops.

To check how good Google's shop data is, run `npm run data-check -- --one` (1 search) and `npm run data-check` (30 searches). It prints totals only and saves nothing.

## Where things are

| | |
|---|---|
| `data/dishes.json` | The 85 dishes: names, prices, flavours, usual ingredients. `signs` are words in a shop's name that suggest it really sells the dish. `search` is what we ask Google for, when the English name finds the wrong shops. `soldWithPork` is for dishes with no pork in them, sold mostly at places that also sell pork |
| `data/photos.json` | Which dishes have a real photo, who took it and its licence. The files are in `public/dishes`. The other dishes show a drawing |
| `data/areas.json` | The 202 areas people can pick, in Kuala Lumpur, Putrajaya, Selangor, Negeri Sembilan, Melaka, Johor, Perak and Penang. Anywhere within 25 km of one of them is covered (`lib/geo.ts`) |
| `app/opengraph-image.png` | The picture people see when the link is shared, made from `scripts/link-picture.svg` |
| `app/apple-icon.png`, `public/icon-*.png` | Home screen icons, made from `app/icon.svg` |
| `lib/strings/en.ts`, `zh.ts` | Every word the app shows |
| `lib/matchDishes.ts` | Which dishes get suggested. Diet and allergy rules always win |
| `lib/taste.ts` | What "Did you eat it?" changes |
| `lib/locate.ts` | Asking the phone where they are, and when to ask again |
| `lib/homeIcon.ts` | Which phones get the home screen icon tip |
| `lib/travel.ts` | Walk, MRT/LRT and drive distances |
| `lib/places.ts` | Where shops come from, and remembering answers during one visit |
| `lib/google.ts` | Turning Google's answer into our shops: hours, prices, holidays |
| `app/api/shops/` | Our server's part. The only place that uses the Google key |
| `lib/config.ts` | Switches: made-up shops, halal |
| `lib/rankRestaurants.ts` | Filtering and ordering shops |
| `docs/decisions.md` | What we agreed and why |

Ingredient, pork and allergy information is general knowledge. A family member looked through the first 45 dishes on 25 December 2026. The 26 dishes added that day went by a rule instead (see `docs/decisions.md`): pork if mostly Chinese shops sell it, no pork if mostly Malay or mamak shops do. The 14 dishes added on 30 December 2026 went by the same rule. Nobody has checked any of it with the shops, and recipes differ from shop to shop.

Stations come from data.gov.my (Prasarana GTFS, CC BY 4.0), so there are none outside Klang Valley and "MRT or LRT" is off there. Area positions are approximate and typed by hand; some were corrected with OpenStreetMap (© OpenStreetMap contributors, ODbL).
