import { expect, it } from "vitest";
import { readConditionalFills, readThemeColors, textOnFill, toFill } from "./sheet-colors";

const styles = "<dxfs count=\"2\"><dxf><fill><patternFill><bgColor rgb=\"FFF8CBAD\"/></patternFill></fill></dxf><dxf><fill><patternFill><bgColor theme=\"4\"/></patternFill></fill></dxf></dxfs>";
const theme = ["FFFFFF", "000000", "EEECE1", "1F497D", "4F81BD"];
const rule = (sqref: string, attributes: string, ...formulas: string[]) =>
    `<conditionalFormatting sqref="${sqref}"><cfRule ${attributes}>${formulas.map(item => `<formula>${item}</formula>`).join("")}</cfRule></conditionalFormatting>`;

it("reads fills with theme colors and shades", () => {
    expect(readThemeColors("<a:clrScheme><a:dk1><a:sysClr val=\"windowText\" lastClr=\"000000\"/></a:dk1><a:lt1><a:sysClr lastClr=\"FFFFFF\"/></a:lt1><a:lt2><a:srgbClr val=\"EEECE1\"/></a:lt2></a:clrScheme>").slice(0, 3))
        .toEqual(["FFFFFF", "000000", "EEECE1"]);
    expect(toFill({ rgb: "FFFF0000" }, theme)).toBe("#ff0000");
    expect(toFill({ theme: 0, tint: -0.15 }, theme)).toBe("#d9d9d9");
    // Белый это просто фон листа
    expect(toFill({ theme: 0 }, theme)).toBeNull();
    expect(toFill(undefined, theme)).toBeNull();
});

it("follows a rule that compares every cell with the minimum in row 3", () => {
    // Строка 3: минимум 12 и 6. Ниже: меньше минимума, пусто, прочерк, ровно минимум
    const values: Record<string, number | string> = { "2:2": 12, "2:3": 6, "3:2": 11.5, "4:3": "-", "5:2": 12, "5:3": 9 };
    const fill = readConditionalFills(rule("C4:D6", "type=\"expression\" dxfId=\"0\" priority=\"2\"", "C4&lt;C$3"), styles, theme, (row, column) => values[`${row}:${column}`] ?? null);
    expect([fill(3, 2), fill(3, 3), fill(4, 2)]).toEqual(["#f8cbad", "#f8cbad", "#f8cbad"]);
    expect([fill(4, 3), fill(5, 2), fill(5, 3), fill(2, 2), fill(6, 2)]).toEqual([null, null, null, null, null]);
});

it("supports comparisons with numbers and ignores other rules", () => {
    const xml = rule("A1:A9", "type=\"cellIs\" dxfId=\"1\" priority=\"5\" operator=\"lessThan\"", "60")
        + rule("A1:A9", "type=\"cellIs\" dxfId=\"0\" priority=\"1\" operator=\"between\"", "0", "35")
        + rule("A1:A9", "type=\"expression\" dxfId=\"0\" priority=\"0\"", "ISBLANK(A1)")
        + rule("A1:A9", "type=\"colorScale\" priority=\"0\"");
    const fill = readConditionalFills(xml, styles, theme, row => [30, 50, 60][row]);
    expect([fill(0, 0), fill(1, 0), fill(2, 0)]).toEqual(["#f8cbad", "#4f81bd", null]);
});

it("keeps text readable on any fill", () => {
    expect(["#f8cbad", "#ffff00", "#ff0000", "#000080"].map(textOnFill)).toEqual(["#1d1d1f", "#1d1d1f", "#1d1d1f", "#ffffff"]);
});
