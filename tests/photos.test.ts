import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { getDish } from "@/lib/dishes";
import { CUISINE_DISHES, PHOTOS } from "@/lib/photos";

it("every photo is our own copy, belongs to a dish, and has its credit", () => {
  for (const [id, p] of Object.entries(PHOTOS)) {
    expect(getDish(id), id).toBeDefined();
    expect(p.src, id).toMatch(/^\/dishes\/[\w-]+\.(jpg|webp)$/);
    expect(existsSync(`public${p.src}`), p.src).toBe(true);
    expect(p.title && p.by && p.licence, id).toBeTruthy();
    expect(p.source.startsWith("https://") && p.licenceUrl.startsWith("https://"), id).toBe(true);
  }
});

it("every kind of food has a photo, of a dish that really is that kind", () => {
  for (const [cuisine, ids] of Object.entries(CUISINE_DISHES)) {
    expect(ids.length, cuisine).toBeGreaterThan(0);
    for (const id of ids) {
      expect(PHOTOS[id], id).toBeDefined();
      if (cuisine !== "any") expect(getDish(id)?.cuisine, id).toBe(cuisine);
    }
  }
});
