import { expect, it } from "vitest";
import { applyWidths, carryWidths, clampWidth, excelWidth, moveWidths } from "./column-widths";

it("keeps a width within the limits", () => {
    expect([clampWidth(-5), clampWidth(120.6), clampWidth(9999)]).toEqual([80, 121, 1200]);
    expect(excelWidth(145)).toBe(20);
});

it("sets and resets widths", () => {
    expect(applyWidths({ 0: 100, name: 200 }, { 0: null, total: 90 })).toEqual({ name: 200, total: 90 });
});

it("moves widths together with the columns", () => {
    expect(moveWidths({ 0: 100, 1: 110, 2: 120, exam: 90 }, column => column === 1 ? null : column > 1 ? column - 1 : column)).toEqual({ 0: 100, 1: 120, exam: 90 });
    expect(carryWidths({ columns: ["A", "B"], widths: { 0: 100, 1: 110, name: 200 } }, ["X", "B"])).toEqual({ 1: 110, name: 200 });
});
