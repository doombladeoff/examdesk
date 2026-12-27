import { expect, it } from "vitest";
import { EMPTY_SCHEDULE, findScheduleError, formatSchedule, readSchedule } from "./schedule";

const full = { date: "2027-01-12", start: "10:00", end: "12:00" };

it("lets the date and the time be set separately or not at all", () => {
    for (const schedule of [EMPTY_SCHEDULE, full, { ...full, date: null }, { ...EMPTY_SCHEDULE, date: "2027-01-12" }]) {
        expect(findScheduleError(schedule)).toBeNull();
    }
});

it("finds what is wrong", () => {
    expect(findScheduleError({ ...full, date: "2027-02-30" })).toBe("date");
    expect(findScheduleError({ ...full, end: "24:00" })).toBe("time");
    expect(findScheduleError({ ...full, end: null })).toBe("incomplete");
    expect(findScheduleError({ ...full, end: "10:00" })).toBe("order");
});

it("ignores broken data from the database", () => {
    expect(readSchedule(undefined)).toEqual(EMPTY_SCHEDULE);
    expect(readSchedule({ date: "2027-01-12", start: "10:00", end: 5 })).toEqual({ date: "2027-01-12", start: null, end: null });
});

it("shows only what was set", () => {
    expect(formatSchedule(EMPTY_SCHEDULE, "en")).toBeNull();
    expect(formatSchedule(full, "en")).toBe("12 January 2027, 10:00–12:00");
    expect(formatSchedule({ ...full, date: null }, "en")).toBe("10:00–12:00");
});
