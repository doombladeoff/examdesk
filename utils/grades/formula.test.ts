import { expect, it } from "vitest";
import type { ColumnPlace, TableCell } from "@/types/grade-table";
import { closeBrackets, evaluateTable, keepRanges, moveRefs, referencedCells, shiftRows, splitRefs, toShown, toStored } from "./formula";

const order: ColumnPlace[] = [0, 1, 2, "exam", "total"];
const row = (cells: TableCell[]) => ({ name: "Анна", email: null, cells });

/** Формула стоит в C1. A1 = 10, B1 = «2,5», A2 = 4, B2 = «-». Экзамен 80, общий балл: столбец A и половина экзамена. */
function run(text: string, places = order) {
    const rows = [row([10, "2,5", toStored(text, places)]), row([4, "-", null])];
    const { value, error } = evaluateTable({ rows, order: places, weights: { columns: [1, null, null], exam: 0.5 } }, index => index ? null : 80)(0, 2);
    return error ?? value;
}

it.each([
    ["=A1+B1*2", 15],
    ["=(A1+B1)*2", 25],
    ["=-A1^2", 100],
    ["=2^3^2", 64],
    ["=A1*60%", 6],
    ["=A1*0,6 + 1.5", 7.5],
    ["=0,1+0,2", 0.3],
    ["=SUM(A1:B2)", 16.5],
    ["=сумм(A1;B1;5)", 17.5],
    ["=SUM(A1,B1)", 12.5],
    ["=AVERAGE(A1:B2)", 5.5],
    ["=MIN(A1:B2)", 2.5],
    ["=MAX(A1:A2;20)", 20],
    ["=COUNT(A1:B2)", 3],
    ["=ROUND(B1)", 3],
    ["=ROUND(-B1;0)", -3],
    ["=ROUND(A1/3;2)", 3.33],
    ["=B2+1", 1],
    ["=IF(A1>=10;1;1/0)", 1],
    ["=IF(B2=0;0;A1/B2)", 0],
    ["=D1", 80],
    ["=E1+1", 51],
    ["=SUM(A1:E1)-C1", "cycle"],
    ["=а1+В1", 12.5],
    ["=$A$1", 10],
])("counts %s", (text, value) => expect(run(text)).toBe(value));

it.each([
    ["=", "syntax"],
    ["=A1+", "syntax"],
    ["=SUM(A1", "syntax"],
    ["=A1:B1", "syntax"],
    ["=A1 B1", "syntax"],
    ["=constructor(1)", "syntax"],
    ["=FOO(1)", "syntax"],
    ["=\"x\"", "syntax"],
    ["=Z1", "syntax"],
    ["=A9", "ref"],
    ["=SUM(A1:A9)", "ref"],
    ["=#REF!+1", "ref"],
    ["=A1/0", "zero"],
    ["=AVERAGE(B2)", "zero"],
    ["=C1", "cycle"],
])("reports a mistake in %s", (text, error) => expect(run(text)).toBe(error));

it("does not break the total by an own mistake, but passes it to dependent cells", () => {
    const rows = [row(["=[1:0]", "=[0:0]", 5]), row(["=[total:1]", 1, 2])];
    const get = evaluateTable({ rows, order, weights: { columns: [1, null, 1], exam: null } }, () => null);
    expect([get(0, 0), get(0, 1), get(0, "total"), get(1, "total"), get(0, 2)].map(item => item.error ?? item.value)).toEqual(["cycle", "cycle", "cycle", "cycle", 5]);
});

it("counts the same cells in a range after columns are moved", () => {
    const keep = (formula: string, after: ColumnPlace[]) => toShown(keepRanges(toStored(formula, order), order, after), after);
    expect(keep("=SUM(A1:C1)*2", [1, 2, 0, "exam", "total"])).toBe("=SUM(A1:C1)*2");
    expect(keep("=SUM(A1:C$2)", [0, 1, "exam", 2, "total"])).toBe("=SUM(A1:B$2;D1:D$2)");
    expect(keep("=SUM(B1:A1)", ["total", 1, 2, "exam", 0])).toBe("=SUM(B1;E1)");
    expect(keep("=SUM(A1:B1)+C1", ["exam", 0, 1, "total", 2])).toBe("=SUM(B1:C1)+E1");
    expect(keepRanges("=SUM([#]:[0:0])", order, order)).toBe("=SUM([#]:[0:0])");
});

it("closes brackets left open", () => {
    expect([closeBrackets("=SUM(A1:B1"), closeBrackets("=ROUND(SUM(A1;B1 "), closeBrackets("=A1)")]).toEqual(["=SUM(A1:B1)", "=ROUND(SUM(A1;B1))", "=A1)"]);
});

it("keeps links to the same cells when columns move", () => {
    const stored = toStored("=SUM(A1:B1)+D$2", order);
    expect(stored).toBe("=SUM([0:0]:[1:0])+[exam:$1]");
    expect(toShown(stored, order)).toBe("=SUM(A1:B1)+D$2");
    expect(toShown(stored, ["exam", 1, 0, 2, "total"])).toBe("=SUM(C1:B1)+A$2");
    expect(shiftRows(stored, 3)).toBe("=SUM([0:3]:[1:3])+[exam:$1]");
    expect(shiftRows("=[0:1]", -2)).toBe("=[#]");
    expect(toShown(moveRefs("=[0:0]+[2:0]+[1:0]", index => index === 1 ? null : index > 1 ? index - 1 : index), order)).toBe("=A1+B1+#REF!");
    expect([...referencedCells("=SUM([0:0]:[1:1])+[exam:0]+[0:9]", order, 2)]).toEqual(["0:0", "0:1", "1:0", "1:1", "0:exam"]);
});

it("counts the total by weights, by its own formula or shows the typed value", () => {
    const weights = { columns: [1, null, -0.5], exam: 0.5 };
    const rows = [row([10, 3, null]), { ...row([10, 3, "-"]), total: "=[1:1]*2" }, { ...row([4, 3, 2]), total: "95" }, row([4, 3, 2])];
    const get = evaluateTable({ rows, order, weights }, index => index ? null : 80);
    // Прочерк, пустая ячейка и отсутствие оценки: ноль
    expect(rows.map((_, index) => get(index, "total").value)).toEqual([50, 6, "95", 3]);
});

it("counts the exam from the file until there is a grade", () => {
    const rows = [{ ...row([]), exam: 24 }, { ...row([]), exam: "28,5" }, { ...row([]), exam: "-" }];
    const get = evaluateTable({ rows, order: ["exam", "total"], weights: { columns: [], exam: 1 } }, index => index ? null : 90);
    expect(rows.map((_, index) => get(index, "total").value)).toEqual([90, 28.5, 0]);
});

it("finds the references to color in a typed formula", () => {
    expect(splitRefs("=B1+sum(а2:$C$3;Z9)*0,6", 3)).toEqual([
        { text: "=", column: null },
        { text: "B1", column: 1 },
        { text: "+sum(", column: null },
        { text: "а2", column: 0 },
        { text: ":", column: null },
        { text: "$C$3", column: 2 },
        { text: ";Z9)*0,6", column: null },
    ]);
    expect(splitRefs("=A0+ROUND(1)", 3)).toEqual([{ text: "=A0+ROUND(1)", column: null }]);
    expect(splitRefs("=A1", 1).map(part => part.text).join("")).toBe("=A1");
});
