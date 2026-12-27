import { expect, it } from "vitest";
import { formatNearDay } from "./near-day";

it("names today and tomorrow and dates the other days", () => {
    const day = (date: string) => formatNearDay(date, "2026-12-31", "uk", { today: "T", tomorrow: "N" });
    expect([day("2026-12-31"), day("2027-01-01")]).toEqual(["T", "N"]);
    expect(day("2027-01-12")).toContain("12 січня");
});
