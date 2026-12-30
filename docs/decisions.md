# Decisions

## Product

- **Name:** Makan Lah, 吃啦 in Chinese (chosen 25 December 2026; it was "Eat what today? 今天吃什么？", which stays as the question on the home screen). A small Singapore web app for groups is also called MakanLah, so check again before sharing beyond family and friends. The link, the project folder and the key for saved data keep the old name.
- **Promise:** tap once, get one lunch you can get to, never something you can't or don't want to eat.
- **For:** one person, weekday lunch out, in Kuala Lumpur, Selangor, Negeri Sembilan, Melaka, Johor, Perak and Penang (Klang Valley only until 30 December 2026). Delivery is a small extra.
- **Seven states** (30 December 2026). We added areas across every district of Selangor first, then Melaka and Johor, then Negeri Sembilan, Perak and Penang: 202 areas in all, positions typed by hand. A spot counts as covered when it's within 25 km of one of them, so the edge follows the towns, not a 60 km circle round KL. It reaches a little into Kedah and up to the Singapore border, which does no harm. Forest and sea between towns, such as the Titiwangsa range, Endau-Rompin and the hills along the Pahang border, are left out. Tests try 40 random spots round each state's areas. Our station list has MRT and LRT only in Klang Valley, so "MRT or LRT" is off everywhere else; KTM Komuter and Penang's ferry aren't in the list. The data check was only done around Kajang, so shop data in the new places hasn't been checked. People in more places share the same daily search limit. We compared the positions with OpenStreetMap and moved 21 that were off, by up to 11 km, because walking only looks 1 km around; 22 couldn't be compared. Typing JB, KL, PJ, BM, KKB or PD works. Someone who goes by train and opens the app where there's no station, such as on a trip to Ipoh, is asked how they're going first, so no searches are wasted.
- **Focus:** choosing the food. The shop part only has to be good enough.
- **Dai chow (煮炒) is in the list** even though it suits a group better (agreed 23 December 2026). The app is still for one person, so its price is for one. We search Google for "煮炒": around Sepang that found 9 shops within 10 km, and "Chinese dai chow restaurant" found 2.
- **26 more dishes** (agreed 25 December 2026), mostly everyday lunches, so 71 in all. If mostly Chinese shops sell a dish, we take it that there's pork, as with mixed rice, curry mee and porridge. If it's mostly Malay or mamak shops, as with nasi campur, we take it that there's none. Beef noodles have no pork in them, but most of those shops are Chinese, so "No pork" hides them the same way as chicken rice. Thai boat noodles and sandwiches do show with "No pork" on, because the biggest chains here are reported to be halal, though some smaller shops use pork. Kimbap usually has ham, so it stays hidden. Ayam penyet and ayam gepuk keep their Malay names in Chinese. We tried each one with a real Google search around Kajang, within 10 km. "Maggi goreng" found nothing, so we search for "mamak restaurant" (19 shops). "Kuey teow soup" found mostly Malay soup stalls, so we search for "fish ball noodles" (13 shops, all fish ball noodle shops). Few shops there sell duck rice (4) or Thai boat noodles (2).
- **14 more dishes** (agreed 30 December 2026), so 85 in all: nasi dagang, Roti John, mee bandung Muar, lontong, murtabak, Sarawak laksa, kolo mee, Ipoh chicken hor fun, braised pork rice (lu rou fan), xiao long bao, jajangmyeon, banh mi, nasi mandi and carbonara. Malay and mamak dishes keep their Malay names in Chinese, as ayam penyet does. Sarawak laksa and Ipoh chicken hor fun have no pork in them, but most of those shops are Chinese, so "No pork" hides them, as with chicken rice. Roti John, mee bandung and murtabak are often made with beef, so "No beef" hides them. Carbonara is taken to have bacon, so "No pork" hides it, though halal cafés use beef or chicken bacon. Nasi mandi is an Arab dish; it sits under Malay food because that's where people here look for it. Banh mi joins pho under Vietnamese. We tried each one with a real Google search around Kajang, within 10 km, and most find the right shops. "Lu rou fan" found 3, so we search for "卤肉饭" (9 shops). "Kolo mee" put general Chinese restaurants first, so we search for "Sarawak kolo mee" (6 shops, 5 of them Sarawak ones). Only two shops there are clearly for Ipoh chicken hor fun, so the rest of that list says "May have". For allergies we added what each dish often has: peanuts for Sarawak laksa (two of three recipes we read put them in the paste) and lontong (often served with peanut sauce), almonds counted as peanuts for nasi mandi, soy for lontong and mee bandung, gluten for the soy sauce in chicken hor fun, dairy for Roti John and banh mi. A town's name isn't in the `signs`, because "Ipoh" or "Muar" says where a shop is, not what it sells.
- **"No pork" also hides Chinese restaurants** when the dish isn't Chinese, unless Google tags them halal (25 December 2026). The top shop for nasi campur in Kajang was a Chinese mixed rice shop. This goes by what Google calls the shop, so it misses the ones Google only calls "restaurant". Vietnamese food has its own button, with only pho behind it for now. All 26 have a photo (see [real photos](#idea-real-photos-instead-of-the-drawings)).
- **"How are you going?"** replaces the distance question: walk (1 km), MRT/LRT (shops near a station, up to 10 km), drive (5, 10, 20 km or further).
- **Nothing close:** search only the ticked dishes, then show the nearest shop honestly. "Just pick for me" tries up to 4 dishes.
- **"Did you eat it?"** is asked once, from an hour to a week later. A dish rests for a week, or a month after a thumbs down. "Just pick for me" also skips that shop from then on.
- **"Because you liked..."** shows under a dish only when a past thumbs up moved it up: the same dish, or another of the same cuisine. It uses what's saved on the phone, so it costs no searches. We leave out the cuisine reason when they chose the cuisine or typed the dish themselves.
- **Where they are is checked again** (agreed 24 December 2026). A location from the phone is trusted for 10 minutes. After that we ask the phone again before looking for shops, and if it can't say, they choose a place. We never search near the old one. Moving less than 200 m counts as the same spot, so it doesn't use another search. Areas chosen by hand stay.
- **Shops they liked come first** (agreed 24 December 2026) for the dish they liked there, if the shop is open for at least 45 more minutes and within reach. A later thumbs down there ends it. It only works when Google lists that shop again: we don't use an extra lookup to add it.
- **The look, tidied up** (31 December 2026). The background had faint lines meant as marble veins, but they looked like stray hair, so it's plain now. The peeking dish from the logo is on the "Just pick for me" button and on the waiting screen, and its cover lifts off to show the picked dish on a plate. The shop list says first whether you can eat there now (hours and distance), then price and rating. No wording changed.
- **Home screen icon tip** (agreed 24 December 2026): shown on phones after the first choice, until they put it away. Settings always has it. On iPhone the icon keeps its own data, so allergies and other food settings must be set again there, and the tip says so. Safari can delete a site's saved data after 7 days of use without a visit.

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
5. Sister's check: pork and allergies are done for the first 45 dishes (25 December 2026). Where she chose OK next to a suggestion such as "Add seafood?", we took it as yes, because hiding a dish is safer than showing one someone is allergic to. Salad bowl was a choice of two, so we stopped counting poke shops, which keeps it vegetarian. She noted that pork varies from shop to shop, so dishes that may have pork still count as pork. Chicken rice has no pork in it, but she said most stalls sell both, so "No pork" hides it too, with its own message saying why. Duck rice works the same way. The 26 new dishes were decided by the rule in "26 more dishes" above, not looked at one by one (25 December 2026). For allergies we added whatever the dish often has: peanuts for mixed rice, nasi campur, porridge and maggi goreng, seafood for pork noodles and ayam gepuk, egg for nasi briyani. Cashews count as peanuts in ayam gepuk and nasi briyani, because the app has no other nut setting. Still to do: the other dish details, the `signs` words, the wording in both languages, including the privacy and terms page. The list is ready: https://claude.ai/artifact/6Eow7czJAzPvtnhPpPn7ui
6. Someone who knows Kajang tries it and says which shops are wrong.
7. ~~Put it on Vercel, with the key added there by hand and `NEXT_PUBLIC_SAMPLE_SHOPS` left out.~~ Done 23 December 2026: https://eat-what-today-six.vercel.app. Real shops load, and the key isn't in anything the site sends out. Merging into `main` puts a new version online.
8. Test on real phones before sending the link. "Use my location" only works once the app has an https address.

Done: a privacy and terms page with the notices Google asks for, a location notice next to "Use my location", and "Forget my location" in Settings. Written in plain words, not checked by a lawyer.

## Later or not now

- Before round B: random phone ID to count returning people, final name.
- Not now: notifications, accounts, any way to earn money.

### Future plan: eating with other people

Added 23 December 2026, no date yet. It replaces "two-person mode", which was on the not-now list. The app stays for one person until then.

- An option to say how many people are eating. Food made for sharing, such as dai chow, steamboat and dim sum, could then come up more.
- To settle first: whether one person answers for everyone or each person does, and how to handle different diets and allergies. Nobody should be shown something they can't eat.

### Idea: real photos instead of the drawings

From the sister, 23 December 2026: the drawings aren't attractive enough, so use real photos, maybe the restaurants' own. We tried the 5 Thai dishes first, then did the rest the same day: 43 of the first 45 dishes got a free-licence photo from Flickr. Vegetarian mixed rice kept its drawing until 30 December 2026, because no free photo showed the right dish well. `data/photos.json` says which dishes have a photo and who took it. The sister hasn't looked through them yet; to drop one, delete its line and its file in `public/dishes`, and the drawing comes back.

- **Photos everywhere, drawings only as a fallback** (agreed 30 December 2026). The pick slip, the shop list, the shop page and the done screen showed the drawing, so our photo wouldn't be mistaken for that shop's plate. They now show the photo too, because the drawings looked like cartoons next to everything else. A dish typed by hand, or one with no photo, still shows its drawing. The 14 new dishes got photos the same day, from Pexels and Wikimedia Commons. Vegetarian mixed rice got one too: rice with tofu and vegetables. The first photo picked for it looked like it had chicken in it, so look closely before changing it. Several Commons photos are CC BY-SA 4.0, which asks for a credit and that our cropped copy keeps the same licence; `data/photos.json` records both.
- **Pick photos for looks, not just accuracy** (25 December 2026). The first picks for the 26 new dishes looked crooked, so we chose again: the tastiest free photo that shows the right dish, cropped around the plate and brightened. 17 come from Unsplash and Pexels, whose licences are free for any use and don't need a credit; we credit them anyway. The other 9 come from Flickr, which is better for very local dishes.
- **Better photos for the first dishes** (25 December 2026). We went through the first 43 again and changed the 21 that had a tastier free photo, mostly from Unsplash and Pexels. Claypot chicken rice got its first photo. The new pan mee photo is the dry chilli kind, while our line for the dish describes the soup.
- **The food kind buttons stay text only.** We tried photos on them on 23 December 2026 and didn't like the look.
- **Dishes need our own photos.** That screen comes before we look for shops, and Google doesn't let us keep its photos. Photos the family takes, or free-licence ones, cost nothing to show.
- **Shops can use Google's photos.** The first 1,000 a month are free, counted apart from searches, then US$7 for each extra 1,000. A photo on each of 5 shops would use that up after 200 lists, so show one or two at most, and set a daily limit when the trial ends.
- Google wants the photographer's name and a link to the photo on Google Maps. We also can't tell whether a photo shows the food, the menu or the shop front.
