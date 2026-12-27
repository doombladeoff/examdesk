import { expect, it } from "vitest";
import { monthGrid, shiftDays, shiftMonths } from "./calendar";
import { completeTime, typeTime } from "./time-input";

it("shows six weeks from Monday that cover the month", () => {
    const days = monthGrid("2027-02-10"); // 1 февраля 2027 года понедельник
    expect(days).toHaveLength(42);
    expect(days[0]).toBe("2027-02-01");
    expect(monthGrid("2027-08-31")[0]).toBe("2027-07-26"); // 1 августа воскресенье
    expect(monthGrid("2027-08-31")).toContain("2027-08-31");
});

it("moves by days and months", () => {
    expect(shiftDays("2027-03-27", 2)).toBe("2027-03-29"); // переход на летнее время
    expect(shiftMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(shiftMonths("2027-01-31", -2)).toBe("2026-11-30");
});

it("adds the colon and the zeros to typed time", () => {
    expect(["1", "10", "103", "10:30", "930", "9:3", "10.30", "10:"].map(typeTime)).toEqual(["1", "10", "10:3", "10:30", "9:30", "9:3", "10:30", "10:"]);
    expect(["", "9", "9:30", "10:"].map(completeTime)).toEqual(["", "09:00", "09:30", "10:00"]);
});
