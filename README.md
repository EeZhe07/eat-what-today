# Eat what today? 今天吃什么？

For people who can't decide what to eat. Tap once and get one lunch you can get to, or answer a few quick questions and choose from a short list. English and 中文.

**Status: prototype.** All restaurants are made up and marked "Sample". Nothing is connected to Google yet.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000. Other commands: `npm test`, `npm run typecheck`, `npm run build`.

## Where things are

| | |
|---|---|
| `data/dishes.json` | The 44 dishes: names, prices, flavours, usual ingredients |
| `lib/strings/en.ts`, `zh.ts` | Every word the app shows |
| `lib/matchDishes.ts` | Which dishes get suggested. Diet and allergy rules always win |
| `lib/taste.ts` | What "Did you eat it?" changes |
| `lib/travel.ts` | Walk, MRT/LRT and drive distances |
| `lib/places.ts` | Where shops come from. Sample shops now, Google later |
| `lib/rankRestaurants.ts` | Filtering and ordering shops |
| `docs/decisions.md` | What we agreed and why |

Ingredient, pork and allergy information is general knowledge and has **not** been checked yet. Check all 44 dishes before anyone relies on it.

Station and area positions are approximate and typed by hand, for the prototype only.
