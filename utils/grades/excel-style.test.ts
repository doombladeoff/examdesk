import { expect, it } from "vitest";
import { borderPatches, readFormat } from "./excel-style";

it("reads a plain cell without a style", () => {
    expect(readFormat(null)).toMatchObject({ bold: false, font: "Calibri", size: 11, vertical: "bottom", number: "general" });
});

it("reads the font, alignment and number format", () => {
    const style = { font: { bold: true, name: "Arial", size: 14, underline: "none" }, alignment: { horizontal: "center", wrapText: true }, numberFormat: { formatType: "builtin", id: 9 } };
    expect(readFormat(style)).toMatchObject({ bold: true, underline: false, font: "Arial", size: 14, horizontal: "center", wrap: true, number: "percent" });
    expect(readFormat({ numberFormat: { formatString: "0.000" } }).number).toBeNull();
});

it("draws the outside border along the edges of a selection made backwards", () => {
    const patches = borderPatches({ start: { row: 3, col: 2 }, end: { row: 1, col: 0 } }, "outside");
    expect(patches.map(({ range, style }) => [Object.keys(style.border!)[0], range.start, range.end])).toEqual([
        ["top", { row: 1, col: 0 }, { row: 1, col: 2 }],
        ["bottom", { row: 3, col: 0 }, { row: 3, col: 2 }],
        ["left", { row: 1, col: 0 }, { row: 3, col: 0 }],
        ["right", { row: 1, col: 2 }, { row: 3, col: 2 }],
    ]);
});

it("covers the whole selection with inner borders and removes them", () => {
    const range = { start: { row: 0, col: 0 }, end: { row: 1, col: 1 } };
    expect(borderPatches(range, "all")).toHaveLength(1);
    expect(borderPatches(range, "none")[0].style.border?.left).toEqual({ style: "none" });
});
