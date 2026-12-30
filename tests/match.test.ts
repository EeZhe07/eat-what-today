import { describe, expect, it } from "vitest";
import { DISHES, getDish } from "@/lib/dishes";
import { ANY_BUDGET, BUDGETS, dietProblem, findByText, isAvoided, LIST_SIZE, matchDishes, pickOne, type DishQuery } from "@/lib/matchDishes";
import { seeded } from "@/lib/random";
import { STRINGS } from "@/lib/strings";
import type { Allergy, Avoid, Diet } from "@/lib/types";

const free: Diet = { noPork: false, vegetarian: false, halal: false, allergies: [] };
const base: DishQuery = { cuisine: "any", budget: ANY_BUDGET, want: [], avoid: [], diet: free, meal: "lunch", random: seeded("t") };

describe("dish list", () => {
  it("has clean, unique entries", () => {
    expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length);
    for (const d of DISHES) {
      expect(d.price[0], d.id).toBeLessThan(d.price[1]);
      expect(d.zh && d.ms && d.line && d.meals.length, d.id).toBeTruthy();
      expect(d.flavours.length, d.id).toBeGreaterThan(0);
    }
  });
  it("has a dish behind every kind of food button", () => {
    for (const c of Object.keys(STRINGS.en.cuisine.names).filter((x) => x !== "any")) expect(DISHES.some((d) => d.cuisine === c), c).toBe(true);
  });
  it("counts dishes that may have pork as pork", () => {
    const unsure = ["mixed-rice", "curry-mee", "yong-tau-foo", "mala-xiang-guo", "kuey-teow-soup", "fish-head-noodles", "porridge", "kimbap"];
    for (const id of unsure) expect(dietProblem(getDish(id)!, { ...free, noPork: true }), id).toBe("pork");
  });
  it("shows dishes from mostly pork-free shops to people who don't eat pork", () => {
    for (const id of ["nasi-campur", "nasi-kandar", "nasi-goreng", "ayam-gepuk", "maggi-goreng", "nasi-briyani", "gyudon", "pho", "sandwich", "boat-noodles"])
      expect(dietProblem(getDish(id)!, { ...free, noPork: true }), id).toBeNull();
  });
  it("never calls a dish with meat or fish vegetarian", () => {
    for (const d of DISHES.filter((x) => x.vegetarian))
      expect(d.contains.some((c) => ["pork", "beef", "seafood"].includes(c)), d.id).toBe(false);
  });
});

describe("exclusions always win", () => {
  const diets: Diet[] = [
    { ...free, noPork: true },
    { ...free, halal: true },
    { ...free, vegetarian: true },
    ...(["peanut", "seafood", "egg", "dairy", "gluten", "soy"] as Allergy[]).map((a) => ({ ...free, allergies: [a] })),
  ];
  const avoids: Avoid[][] = [["noodles"], ["rice"], ["spicy"], ["soupy"], ["seafood", "beef"], ["dish:chicken-rice"]];

  it("across every budget, cuisine, diet and 'not today' choice", () => {
    for (const diet of diets)
      for (const avoid of avoids)
        for (const budget of BUDGETS)
          for (const cuisine of ["any", "chinese", "western", "japanese"] as const)
            for (const { dish } of matchDishes({ ...base, diet, avoid, budget, cuisine })) {
              expect(dietProblem(dish, diet), dish.id).toBeNull();
              expect(isAvoided(dish, avoid), dish.id).toBe(false);
            }
  });
  it("no pork and halal both remove bak kut teh; halal also removes omakase", () => {
    expect(dietProblem(getDish("bak-kut-teh")!, { ...free, noPork: true })).toBe("pork");
    expect(dietProblem(getDish("omakase")!, { ...free, noPork: true })).toBeNull();
    expect(dietProblem(getDish("omakase")!, { ...free, halal: true })).toBe("alcohol");
  });
  it("knows the allergies added after the sister's check", () => {
    const added: Record<string, Allergy[]> = {
      "bak-kut-teh": ["seafood"], "veg-mixed-rice": ["egg", "dairy"], "dai-chow": ["peanut"], satay: ["soy", "gluten"],
      "soto-ayam": ["egg", "soy", "gluten"], "ikan-bakar": ["soy", "gluten"], "roti-canai": ["egg"], "nasi-kandar": ["egg", "soy", "gluten"],
      steak: ["soy", "gluten"], "korean-bbq": ["seafood"], bibimbap: ["seafood"], "tom-yum": ["dairy"], "pad-thai": ["gluten"],
    };
    for (const [id, list] of Object.entries(added))
      for (const a of list) expect(dietProblem(getDish(id)!, { ...free, allergies: [a] }), `${id} ${a}`).toBe(a);
  });
  it("knows the allergies decided for the 26 new dishes", () => {
    const added: Record<string, Allergy[]> = {
      "mixed-rice": ["peanut"], "nasi-campur": ["peanut"], "pork-noodles": ["seafood"], porridge: ["peanut"],
      "ayam-gepuk": ["seafood", "peanut"], "maggi-goreng": ["peanut"], "nasi-briyani": ["egg", "peanut"], "mee-rebus": ["peanut"], "fish-head-noodles": ["dairy"],
      "sarawak-laksa": ["peanut"], lontong: ["peanut", "soy"], "nasi-mandi": ["peanut"], "mee-bandung": ["soy"], "roti-john": ["dairy"], "chicken-hor-fun": ["gluten"], "banh-mi": ["dairy"],
    };
    for (const [id, list] of Object.entries(added))
      for (const a of list) expect(dietProblem(getDish(id)!, { ...free, allergies: [a] }), `${id} ${a}`).toBe(a);
  });
  it("hides chicken rice, duck rice and beef noodles from people who don't eat pork, because most shops are Chinese and sell pork too", () => {
    for (const id of ["chicken-rice", "duck-rice", "beef-noodles"]) {
      expect(dietProblem(getDish(id)!, { ...free, noPork: true }), id).toBe("pork");
      expect(dietProblem(getDish(id)!, free), id).toBeNull();
    }
  });
  it("beats a craving", () => {
    const out = matchDishes({ ...base, want: ["spicy"], avoid: ["spicy"] });
    expect(out.every((m) => !m.dish.flavours.includes("spicy"))).toBe(true);
  });
});

describe("matching", () => {
  it("returns 6 to 8 dishes for every normal budget", () => {
    for (const budget of BUDGETS) {
      const n = matchDishes({ ...base, budget }).length;
      expect(n, budget.id).toBeGreaterThanOrEqual(6);
      expect(n, budget.id).toBeLessThanOrEqual(LIST_SIZE);
    }
  });
  it("puts cravings first", () => {
    const out = matchDishes({ ...base, want: ["sour"] });
    expect(out.slice(0, 5).every((m) => m.dish.flavours.includes("sour"))).toBe(true);
  });
  it("labels dishes outside the budget", () => {
    const out = matchDishes({ ...base, cuisine: "thai", budget: BUDGETS[4] });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((m) => m.offBudget === "cheaper")).toBe(true);
  });
  it("mixes cuisines when the answer was anything", () => {
    const out = matchDishes(base);
    expect(new Set(out.map((m) => m.dish.cuisine)).size).toBeGreaterThanOrEqual(4);
  });
});

describe("typed text and just pick", () => {
  it("finds dishes in three languages", () => {
    expect(findByText("板面")[0].id).toBe("pan-mee");
    expect(findByText(" Tom Yam ")[0].id).toBe("tom-yum");
    for (const name of ["煮炒", "dai chow", "Tai Chow"]) expect(findByText(name).map((d) => d.id)).toEqual(["dai-chow"]);
    expect(findByText("chicken").length).toBeGreaterThan(3);
    expect(findByText("cendol")).toEqual([]);
    for (const [name, id] of [["杂饭", "mixed-rice"], ["nasi campur", "nasi-campur"], ["Pho", "pho"], ["gyudon", "gyudon"], ["ayam gepuk", "ayam-gepuk"], ["beef noodles", "beef-noodles"]]) expect(findByText(name)[0].id, name).toBe(id);
  });
  it("just pick avoids recent dishes and stays in budget", () => {
    const recent = ["nasi-lemak", "roti-canai", "thosai"];
    for (let i = 0; i < 200; i++) {
      const d = pickOne({ ...base, budget: BUDGETS[0], recent, random: seeded("p" + i) })!;
      expect(recent).not.toContain(d.id);
      expect(d.price[0]).toBeLessThan(15);
    }
  });
});
