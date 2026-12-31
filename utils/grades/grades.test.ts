import { expect, it } from "vitest";
import { parseGrade, summarizeGrades } from "./grades";

it("reads whole grades from 0 to 100", () => {
    expect(["0", " 85 ", "100", "007"].map(parseGrade)).toEqual([0, 85, 100, 7]);
    expect(parseGrade("  ")).toBeNull();
    expect(["101", "-1", "8.5", "1e1", "abc"].map(parseGrade)).toEqual(Array(5).fill(undefined));
});

it("counts zero as a grade", () => {
    const grade = (value: number | null, published = false) => ({ email: "a", value, published });
    expect(summarizeGrades([grade(0, true), grade(75), grade(null), undefined])).toEqual({ graded: 2, hidden: 1, average: 37.5 });
    expect(summarizeGrades([])).toEqual({ graded: 0, hidden: 0, average: null });
});
