# Decisions

## Product

- **Promise:** tap once, get one lunch you can get to, never something you can't or don't want to eat.
- **For:** one person, weekday lunch out, Klang Valley. Delivery is a small extra.
- **Focus:** choosing the food. The shop part only has to be good enough.
- **Dai chow (煮炒) is in the list** even though it suits a group better (agreed 23 December 2026). The app is still for one person, so its price is for one. We search Google for "煮炒": around Sepang that found 9 shops within 10 km, and "Chinese dai chow restaurant" found 2.
- **"How are you going?"** replaces the distance question: walk (1 km), MRT/LRT (shops near a station, up to 10 km), drive (5, 10, 20 km or further).
- **Nothing close:** search only the ticked dishes, then show the nearest shop honestly. "Just pick for me" tries up to 4 dishes.
- **"Did you eat it?"** is asked once, from an hour to a week later. A dish rests for a week, or a month after a thumbs down. "Just pick for me" also skips that shop from then on.
- **"Because you liked..."** shows under a dish only when a past thumbs up moved it up: the same dish, or another of the same cuisine. It uses what's saved on the phone, so it costs no searches. We leave out the cuisine reason when they chose the cuisine or typed the dish themselves.

## Testing

- **Round A:** a small group, two weeks, each on their own weekday lunches. Pass: at least half still use it on 2 or more days in week two without reminders.
- **Round B:** about 20 other people, only if round A passes. Stop or rethink if fewer than 6 come back in week two.

## Data and cost

- **Data check first:** about 30 real Google searches. If fewer than 80% of shops have opening hours and a phone number, find another source.
- Stay inside Google's free searches (1,000 a month), with a hard limit of 30 a day once the free trial ends. 32 would just fit, but Google's count can be slightly off.
- Before round B, compare Google's halal tags with about 20 shops known to be certified. If fewer than half are tagged, remove the halal switch. Hide it in round A if nobody needs it.

### Result, 23 December 2026

- **Passed.** 30 searches around Kajang: 90% of 523 shops had both hours and a phone number.
- **Halal tag: 2%.** The halal switch is off in `lib/config.ts`. Google's tag alone can't support it.
- **Does the shop sell the dish?** Google can't promise it. Shops whose name or type mentions the dish rank higher; the rest say "May have" and ask people to check the menu.
- **"Just pick for me"** skips doubtful shops and ones with fewer than 10 reviews while it has tries left (4 searches at most).

## Launch: free to run

Agreed 23 December 2026. The app should cost nothing to run, so it doesn't need to earn anything.

- **Choosing the dish is free**, for any number of people. Only the shop list uses Google searches.
- **When the day's searches run out,** people still get their dish, with a button that finds it on Google Maps. Those links are free. This already works.
- **During the free trial** there are no daily limits, and Google can't charge anything. See "When the trial ends".
- **After the trial, the daily limits stay on.** More users means more people sent to Google Maps, not a bigger bill. Raise a limit only after agreeing what it may cost: about US$35 for each extra 1,000 searches.
- **Room for about 60 regular users** before the searches run short. This is a guess: 2 lunches a week each, 2 searches a lunch.
- **Hosting:** Vercel's free plan, which is for personal or non-commercial use. Earning anything probably means the paid plan, about US$20 a month.
- **Earning money:** look again only after round B passes. Try tips first. Ads would bring in far less than the searches cost. Don't sell shops a higher place: Google doesn't allow its shop data in a directory or an advertising product.

How the app acts around the limit:

- **Going to Google Maps counts as choosing.** The dish rests and "Did you eat it?" is asked later. If they look up a few dishes within an hour, only the last one counts.
- **Saved shops open in Google Maps** once their limit is reached. They show as "A place for satay", because Google doesn't let us keep shop names.
- **The Saved screen looks up 3 shops at a time,** newest first, with a button for more. It used to look up all of them.

### When the trial ends

The trial started on 23 December 2026: US$300 of credit for 90 days, so until about 23 March 2027, or sooner if the credit runs out. Nothing is charged unless we upgrade or prepay. We couldn't set daily limits, and the trial seems to block it.

When it ends, the shop list stops and the app sends people to Google Maps. To keep the shop list going, in this order:

1. Take the key out of Vercel and deploy again.
2. Upgrade the Google account.
3. Set the daily limits: 30 for `SearchTextRequest per day`, 30 for `GetPlaceRequest per day`. They start at 75,000 and 125,000.
4. Put the key back and deploy again.

Until then, don't press "Upgrade" or "Activate full account".

## Before anyone gets the link

The first version online has real shops. We're not putting a made-up-shops version online first (agreed 23 December 2026).

1. ~~Full Google account with billing.~~ Done: on the free trial, with the same key. One real search worked afterwards.
2. ~~Daily limits in Google Cloud.~~ Moved to when the trial ends.
3. ~~Limit the key to Places API (New) only.~~ Done.
4. ~~Show the official Google Maps logo instead of the words.~~ Done, with Google's own file, unchanged. The words stay when a shop's details also come from someone else, as Google asks.
5. Sister's check: 45 dishes (the list below has 44, dai chow is missing), the `signs` words, the wording in both languages, including the privacy and terms page. The list is ready: https://claude.ai/artifact/6Eow7czJAzPvtnhPpPn7ui
6. Someone who knows Kajang tries it and says which shops are wrong.
7. ~~Put it on Vercel, with the key added there by hand and `NEXT_PUBLIC_SAMPLE_SHOPS` left out.~~ Done 23 December 2026: https://eat-what-today-six.vercel.app. Real shops load, and the key isn't in anything the site sends out. Merging into `main` puts a new version online.
8. Test on real phones before sending the link. "Use my location" only works once the app has an https address.

Done: a privacy and terms page with the notices Google asks for, a location notice next to "Use my location", and "Forget my location" in Settings. Written in plain words, not checked by a lawyer.

## Later or not now

- Before round B: random phone ID to count returning people, final name.
- Not now: notifications, accounts, two-person mode, any way to earn money.
