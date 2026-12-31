import { expect, it } from "vitest";
import { findHint, placeForCell } from "./formula-hints";

/** Знак | показывает, где стоит курсор. */
const hint = (text: string) => findHint(text.replace("|", ""), text.indexOf("|"));

it("suggests functions by the letters typed so far", () => {
    expect(hint("=|")).toEqual({ kind: "start" });
    expect(hint("=m|")).toEqual({ kind: "functions", names: ["MIN", "MAX"], start: 1, end: 2 });
    expect(hint("=A1+су|")).toEqual({ kind: "functions", names: ["SUM"], start: 4, end: 6 });
    expect(hint("=SUM(av|)")).toMatchObject({ kind: "functions", names: ["AVERAGE"], start: 5 });
    for (const text of ["5|", "=A1|", "=B|", "=A1+|", "=S|UM(", "=SUM|(A1)", "=SUM(A1)|", "=(A1+|"]) expect(hint(text)).toBeNull();
});

it("tells which value of the function is being typed", () => {
    expect(hint("=SUM(|")).toEqual({ kind: "arguments", name: "SUM", index: 0 });
    expect(hint("=ROUND(A1*0,6;|)")).toEqual({ kind: "arguments", name: "ROUND", index: 1 });
    expect(hint("=если(SUM(A1;B1)>5;(1+|")).toEqual({ kind: "arguments", name: "IF", index: 1 });
    expect(hint("=IF(SUM(A1;|")).toEqual({ kind: "arguments", name: "SUM", index: 1 });
});

it("takes a clicked cell only where the formula lacks one", () => {
    const place = (text: string) => placeForCell(...text.split("|") as [string, string]);
    for (const text of ["=|", "=A1+|", "=SUM(|)", "=SUM(|;B1)"]) expect(place(text)).toBe("empty");
    for (const text of ["=J1+|M1", "=|J1+M1", "=2*|(A1+B1)", "=J|1"]) expect(place(text)).toBeNull();
    expect(place("=A1|")).toBe("after");
});
