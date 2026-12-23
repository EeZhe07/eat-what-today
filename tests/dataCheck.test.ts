import { describe, expect, it } from "vitest";
import { measure, summarise, type CheckPlace, type CheckResult } from "@/lib/dataCheck";

const area = { name: "Kajang", lat: 2.993, lng: 101.787 };
const shop = (id: string, extra: Partial<CheckPlace> = {}): CheckPlace => ({
  id, location: { latitude: 2.995, longitude: 101.787 }, regularOpeningHours: {}, nationalPhoneNumber: "03", ...extra,
});
const run = (places: CheckPlace[], dish = "Pan mee"): CheckResult => ({ dish, area, places });

describe("data check", () => {
  it("counts a shop once and ignores ones that closed for good", () => {
    const m = measure([run([shop("a"), shop("b")]), run([shop("a"), shop("c", { businessStatus: "CLOSED_PERMANENTLY" })])]);
    expect(m.shops).toBe(2);
    expect(m.both).toBe(1);
  });
  it("needs hours and phone together, at 80% or more", () => {
    const good = Array.from({ length: 8 }, (_, i) => shop(`g${i}`));
    const half = [shop("x", { nationalPhoneNumber: undefined }), shop("y", { regularOpeningHours: undefined })];
    expect(measure([run([...good, ...half])])).toMatchObject({ both: 0.8, hours: 0.9, phone: 0.9, pass: true });
    expect(measure([run([...good.slice(1), ...half])]).pass).toBe(false);
  });
  it("measures walking distance per dish, and never passes on nothing", () => {
    const far = shop("far", { location: { latitude: 3.02, longitude: 101.787 } });
    const m = measure([run([shop("a")]), run([far], "Sushi"), run([], "Udon")]);
    expect(m).toMatchObject({ walkable: 1, near: 2, empty: ["Udon"] });
    expect(measure([]).pass).toBe(false);
    expect(summarise([run([shop("a")])])).toContain("The key works");
  });
});
