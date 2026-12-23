export type Cuisine = "chinese" | "malay" | "indian" | "western" | "japanese" | "korean" | "thai";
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
  cuisine: Cuisine | "other";
  kind: Kind;
  flavours: Flavour[];
  /** Typical price per person, RM. */
  price: [number, number];
  meals: Meal[];
  /** Ingredients this dish usually has. Not a guarantee either way. */
  contains: Ingredient[];
  vegetarian: boolean;
  line: string;
  lineZh: string;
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
  location: LatLng;
  distanceKm: number;
  station: { name: string; metres: number } | null;
  rating: number;
  reviews: number;
  /** Per person, RM. Null when the source doesn't have it. */
  price: [number, number] | null;
  phone: string | null;
  /** Index 0 is Sunday. Empty means closed that day. */
  hours: Period[][];
  halalTagged: boolean;
  sample: boolean;
}
