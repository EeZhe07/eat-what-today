export type Cuisine = "chinese" | "malay" | "indian" | "western" | "japanese" | "korean" | "thai" | "vietnamese";
export type Flavour = "spicy" | "sour" | "sweet" | "light" | "soupy" | "rich";
export type Kind = "rice" | "noodles" | "soup" | "grill" | "bread" | "bites" | "plate" | "salad";
export type Ingredient = "pork" | "beef" | "seafood" | "peanut" | "egg" | "dairy" | "gluten" | "soy" | "alcohol";
export type Meal = "breakfast" | "lunch" | "dinner" | "supper";
export type Allergy = Extract<Ingredient, "peanut" | "seafood" | "egg" | "dairy" | "gluten" | "soy">;

export interface Dish {
  id: string;
  en: string;
  zh: string;
  ms: string;
  /** What to ask Google for, when the English name finds the wrong shops. */
  search?: string;
  cuisine: Cuisine | "other";
  kind: Kind;
  flavours: Flavour[];
  /** Typical price per person, RM. */
  price: [number, number];
  meals: Meal[];
  /** Ingredients this dish usually has. Not a guarantee either way. */
  contains: Ingredient[];
  /** No pork in the dish itself, but most places that sell it also sell pork. "No pork" hides it too. */
  soldWithPork?: boolean;
  vegetarian: boolean;
  line: string;
  lineZh: string;
  /** Words in a shop's name or type that suggest it really sells this. */
  signs: string[];
  /** True when the person typed it and it isn't in our list. */
  custom?: boolean;
}

export type BudgetId = "u15" | "15-30" | "30-60" | "60-100" | "o100" | "any" | "custom";
export interface Budget {
  id: BudgetId;
  min: number;
  max: number;
}

/** Things a person can rule out for today. `dish:<id>` rules out one dish. */
export type Avoid = "rice" | "noodles" | "spicy" | "soupy" | "seafood" | "beef" | "rich" | `dish:${string}`;

export interface Diet {
  noPork: boolean;
  vegetarian: boolean;
  halal: boolean;
  allergies: Allergy[];
}

export type Lang = "en" | "zh";

/** How the person gets to lunch. `driveKm` is kept even while another way is chosen. */
export type Way = "walk" | "train" | "drive";
export interface Travel {
  way: Way;
  driveKm: number;
}

export type Verdict = "good" | "bad";

export interface LatLng {
  lat: number;
  lng: number;
}

/** Minutes from midnight. A close later than 1440 means it closes after midnight. */
export interface Period {
  open: number;
  close: number;
}

export interface Restaurant {
  id: string;
  dishId: string;
  name: string;
  address: string;
  location: LatLng;
  /** Infinity when we don't know where the person is. */
  distanceKm: number;
  station: { name: string; metres: number } | null;
  /** 0 when nobody has reviewed it. */
  rating: number;
  reviews: number;
  /** Per person, RM. Null when not listed. No second number means "and up". */
  price: [number, number | null] | null;
  phone: string | null;
  /** Index 0 is Sunday. An empty day means closed. Null when not listed. */
  hours: Period[][] | null;
  website: string | null;
  mapsUrl: string | null;
  /** Other companies Google says to credit. Rare. */
  credits: { name: string; url: string | null }[];
  halalTagged: boolean;
  /** A Chinese restaurant that came up for a dish that isn't Chinese. "No pork" hides it. */
  likelyPork?: boolean;
  /** True when the shop's own name or type says it sells the dish. */
  named: boolean;
  /** Place in the search results, 0 first. Lower means a closer match to the dish. */
  order: number;
  sample: boolean;
}
