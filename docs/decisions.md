# Decisions

## Product

- **Promise:** tap once, get one lunch you can get to, never something you can't or don't want to eat.
- **For:** one person, weekday lunch out, Klang Valley. Delivery is a small extra.
- **Focus:** choosing the food. The shop part only has to be good enough.
- **"How are you going?"** replaces the distance question: walk (1 km), MRT/LRT (shops near a station, up to 10 km), drive (5, 10, 20 km or further).
- **Nothing close:** search only the ticked dishes, then show the nearest shop honestly. "Just pick for me" tries up to 4 dishes.
- **"Did you eat it?"** is asked once, from an hour to a week later. A dish rests for a week, or a month after a thumbs down. "Just pick for me" also skips that shop from then on.

## Testing

- **Round A:** a small group, two weeks, each on their own weekday lunches. Pass: at least half still use it on 2 or more days in week two without reminders.
- **Round B:** about 20 other people, only if round A passes. Stop or rethink if fewer than 6 come back in week two.

## Data and cost

- **Data check first:** about 30 real Google searches. If fewer than 80% of shops have opening hours and a phone number, find another source.
- Stay inside Google's free searches (1,000 a month), with a hard limit of 32 a day set before anyone gets the link.
- Before round B, compare Google's halal tags with about 20 shops known to be certified. If fewer than half are tagged, remove the halal switch. Hide it in round A if nobody needs it.

### Result, 23 December 2026

- **Passed.** 30 searches around Kajang: 90% of 523 shops had both hours and a phone number.
- **Halal tag: 2%.** The halal switch is off in `lib/config.ts`. Google's tag alone can't support it.
- **Does the shop sell the dish?** Google can't promise it. Shops whose name or type mentions the dish rank higher; the rest say "May have" and ask people to check the menu.
- **"Just pick for me"** skips doubtful shops and ones with fewer than 10 reviews while it has tries left (4 searches at most).

## Before anyone gets the link

1. Full Google account with billing. The current key is Google's demo key, for testing only.
2. Daily limits in Google Cloud: 32 for Text Search, and a separate one for Place Details, which is used when a saved shop is reopened.
3. Show the official Google Maps logo instead of the words, as Google prefers, and read its terms on privacy and terms-of-use pages.
4. Sister's check: 44 dishes, the `signs` words, the Chinese wording.
5. Someone who knows Kajang tries it and says which shops are wrong.
6. Test on real phones. "Use my location" only works once the app has an https address.

## Later or not now

- Before round B: random phone ID to count returning people, final name.
- Not now: notifications, accounts, two-person mode, any way to earn money.
