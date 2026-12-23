import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { getDish } from "@/lib/dishes";
import { PHOTOS } from "@/lib/photos";

it("every photo is our own copy, belongs to a dish, and has its credit", () => {
  for (const [id, p] of Object.entries(PHOTOS)) {
    expect(getDish(id), id).toBeDefined();
    expect(p.src, id).toMatch(/^\/dishes\/[\w-]+\.(jpg|webp)$/);
    expect(existsSync(`public${p.src}`), p.src).toBe(true);
    expect(p.title && p.by && p.licence, id).toBeTruthy();
    expect(p.source.startsWith("https://") && p.licenceUrl.startsWith("https://"), id).toBe(true);
  }
});
