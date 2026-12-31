import { expect, it } from "vitest";
import type { ColumnPlace, TableRow } from "@/types/grade-table";
import { buildWorkbook, exportTable, sheetTitle } from "./export-table";
import { toFileFormula } from "./file-formula";
import { evaluateTable, toShown } from "./formula";
import { totalCell } from "./grade-table";
import { readTableFile } from "./read-table-file";

const order: ColumnPlace[] = [1, 0, "exam", "total"];
const rows: TableRow[] = [
    { name: "Коваль Анна", email: null, cells: ["2,5", 10], total: "=[1:0]*0,6+[exam:0]" },
    { name: "Бойко <Денис> & Ко", email: null, cells: ["-", 20], total: "=СУММ([1:1]:[0:1])" },
    { name: "Мороз Іван", email: null, cells: ["=1+", null] },
];
const weights = { columns: [null, 0.6], exam: 0.4 };
const table = () => {
    const result = evaluateTable({ rows, weights, order }, row => row ? null : 90);
    return {
        sheet: "KB/4",
        student: "Студент",
        order,
        names: rows.map(({ name }) => name),
        title: (place: ColumnPlace) => ({ 0: "ІДЗ1", 1: "Сума", exam: "Іспит", total: "Разом" })[place as 0],
        cell: (row: number, place: ColumnPlace) => place === "exam" ? result(row, place).value : place === "total" ? totalCell({ rows, weights }, row) : rows[row].cells[place],
        result,
        colors: { "0:1": "red", "1:total": "#112233", "0:name": "#ffff00" } as const,
        widths: { 0: 145 },
    };
};

it("writes values, formulas and colors", () => {
    const parts = buildWorkbook(table());
    const sheet = parts["xl/worksheets/sheet1.xml"];
    expect(sheet).toContain("<f>B2*0.6+D2</f><v>96</v>");
    expect(sheet).toContain("<f>SUM(B3:C3)</f><v>20</v>");
    expect(sheet).toContain("<col min=\"3\" max=\"3\" width=\"20\"");
    expect(sheet).toContain("Бойко &lt;Денис&gt; &amp; Ко");
    // Ошибочная формула остаётся текстом
    expect(sheet).toMatch(/<c r="C4" s="\d+" t="inlineStr"><is><t xml:space="preserve">=1\+<\/t>/);
    expect(parts["xl/workbook.xml"]).toContain("name=\"KB 4\"");
    expect(sheetTitle("[]")).toBe("Sheet1");
});

it("writes a formula the way Excel reads it", () => {
    const write = (formula: string) => toFileFormula(formula, (place, row) => ({ column: place === "exam" ? "D" : "C", row: row + 2 }), place => place === 0);
    expect(write("=ОКРУГЛ([exam:0]*0,4;1)+[#]")).toBe("=ROUND(D2*0.4,1)+#REF!");
    // Прочерк: SUM его пропускает, а сложение без N() дало бы ошибку
    expect(write("=SUM([0:0];[exam:$0])+[0:0]")).toBe("=SUM(C2,D$2)+N(C2)");
    expect(write("=IF([0:0]>=1;ROUND([0:0];0);0)")).toBe("=IF(N(C2)>=1,ROUND(N(C2),0),0)");
});

it("creates a file that can be imported again", async () => {
    const [sheet] = await readTableFile(new File([await exportTable(table())], "table.xlsx"));
    expect(sheet.columns).toEqual(["Сума", "ІДЗ1"]);
    expect(sheet.rows.map(({ exam }) => exam)).toEqual([90, undefined]);
    expect(toShown(String(sheet.rows[0].total), [0, 1, "exam", "total"])).toBe("=A1*0.6+C1");
    expect(sheet.colors).toEqual({ "0:0": "#ffc7c4", "0:name": "#ffff00" });
});
