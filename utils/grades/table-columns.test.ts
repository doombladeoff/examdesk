import { expect, it } from "vitest";
import type { GradeTable } from "@/types/grade-table";
import { addColumn, carryColumns, carryNames, carryOrder, countBroken, isFreeName, isOrder, isOwnColumn, moveColumn, removeColumn, renameColumn } from "./table-columns";

const table: GradeTable = {
    sheet: "KB",
    columns: ["Сума", "Бали", "Усно"],
    rows: [{ name: "Анна", email: "anna@example.com", cells: [80, "5", "3,5"] }, { name: "Денис", email: null, cells: [60, null, "1"] }],
    weights: { columns: [0.6, 1, 2], exam: 0.4 },
    colors: { "0:0": "red", "0:1": "blue", "1:2": "green", "1:exam": "yellow" },
    version: "v",
    added: 2,
    order: ["total", 2, 0, "exam", 1],
    source: ["Сума", "Бали", "Усно"],
    labels: {},
    widths: {},
};

it("moves columns and keeps every one of them", () => {
    expect(moveColumn([0, 1, "exam", "total"], "total", 0)).toEqual(["total", 0, 1, "exam"]);
    expect(moveColumn([0, 1, "exam", "total"], 0, 3)).toEqual([1, "exam", 0, "total"]);
    expect(moveColumn([0, 1, "exam", "total"], 1, 1)).toEqual([0, 1, "exam", "total"]);
    expect(moveColumn([0, 1, "exam", "total"], 0, -1)).toEqual([0, 1, "exam", "total"]);
    expect(moveColumn([0, 1, "exam", "total"], "total", 9)).toEqual([0, 1, "exam", "total"]);
    expect([isOrder(["total", 1, 0, "exam"], 2), isOrder([0, 0, "exam", "total"], 2), isOrder([0, "exam", "total"], 2), isOrder(null, 0)]).toEqual([true, false, false, false]);
    expect(addColumn(table, "Ще").order).toEqual(["total", 2, 0, 3, "exam", 1]);
    expect(removeColumn(table, 1).order).toEqual(["total", 1, 0, "exam"]);
    // Новый столбец файла стоит после своего соседа
    expect(carryOrder(table, ["Сума", "Тест", "Усно"])).toEqual(["total", 2, 0, 1, "exam"]);
});

it("adds an empty column that is not counted yet", () => {
    const next = addColumn(table, "Ще");
    expect([next.columns.at(-1), next.rows[0].cells.at(-1), next.weights.columns.at(-1), next.added]).toEqual(["Ще", null, null, 3]);
    expect([isOwnColumn(next, 0), isOwnColumn(next, 1), isOwnColumn(next, 3), isOwnColumn(next, 4)]).toEqual([false, true, true, false]);
    expect([isFreeName(table.columns, "сума"), isFreeName(table.columns, "Сума", 0), isFreeName(table.columns, "Нова")]).toEqual([false, true, true]);
});

it("removes a column together with its values, weight and colors", () => {
    expect(removeColumn(table, 1)).toMatchObject({
        columns: ["Сума", "Усно"],
        rows: [{ cells: [80, "3,5"] }, { cells: [60, "1"] }],
        weights: { columns: [0.6, 2], exam: 0.4 },
        added: 1,
    });
    expect(removeColumn(table, 1).colors).toEqual({ "0:0": "red", "1:1": "green", "1:exam": "yellow" });
});

it("removes a column of the file and never changes a total silently", () => {
    const left = removeColumn(table, 0);
    expect([left.columns, left.added]).toEqual([["Бали", "Усно"], 2]);
    expect(left.rows[1].total).toBe("=[#]*0,6+[0:1]+[1:1]*2+[exam:1]*0,4");
    expect(countBroken(table, 0)).toBe(2);
    // На удаляемый столбец никто не ссылается
    const plain = { ...table, weights: { columns: [null, null, 1], exam: 1 } };
    expect([countBroken(plain, 0), removeColumn(plain, 0).rows[0].total]).toEqual([0, undefined]);
    // Диапазон сужается, как в Excel, и пропадает вместе с последним столбцом
    const ranges = { ...plain, order: [0, 1, 2, "exam", "total"] as GradeTable["order"], rows: [{ ...table.rows[0], total: "=SUM([0:0]:[2:0])" }, { ...table.rows[1], total: "=SUM([0:0]:[0:1])" }] };
    expect(removeColumn(ranges, 0).rows.map(row => row.total)).toEqual(["=SUM([0:0]:[1:0])", "=SUM([#]:[#])"]);
    expect(countBroken(ranges, 0)).toBe(1);
});

it("renames any column and recognizes it in the next file", () => {
    const renamed = renameColumn(renameColumn(table, 0, "Семестр"), 1, "Додаткові");
    expect([renamed.columns, renamed.source]).toEqual([["Семестр", "Додаткові", "Усно"], ["Сума", "Додаткові", "Усно"]]);
    expect(renameColumn(table, "total", "Підсумок").labels).toEqual({ total: "Підсумок" });
    expect(carryNames(renamed, ["Тест", "Сума", "Сума", "Додаткові"])).toEqual(["Тест", "Семестр", "Сума", "Додаткові"]);
});

it("keeps formulas on the same columns and students", () => {
    const rows = [{ ...table.rows[0], cells: [80, "5", "=[0:0]+[1:0]+[2:1]"] }, table.rows[1]];
    expect(removeColumn({ ...table, rows }, 1).rows[0].cells[1]).toBe("=[0:0]+[#]+[1:1]");
    const file = { sheet: "KB", columns: ["Нове", "Сума"], rows: [{ name: "Денис", email: null, cells: [1, 2] }, { name: "Анна", email: "anna@example.com", cells: [3, 4] }], colors: {} };
    expect(carryColumns({ ...table, rows }, file).rows[1].cells).toEqual([3, 4, "5", "=[1:1]+[2:1]+[3:0]"]);
    expect(carryColumns({ ...table, rows }, { ...file, rows: [file.rows[1]] }).rows[0].cells[3]).toBe("=[1:0]+[2:0]+[#]");
});

it("carries own columns to a new file by student", () => {
    const file = { sheet: "KB", columns: ["Сума", "Усно"], rows: [{ name: "Новий", email: null, cells: [1, 2] }, { name: "Анна К.", email: "anna@example.com", cells: [90, 4] }], colors: {} };
    expect(carryColumns(table, file)).toMatchObject({ columns: ["Сума", "Усно", "Бали"], rows: [{ cells: [1, 2, null] }, { cells: [90, 4, "5"] }], added: 1 });
});

it("keeps the edited total and counts a new student the same way", () => {
    const totals = table.rows.map((item, index) => ({ ...item, total: `=[0:${index}]+[1:${index}]` }));
    expect(removeColumn({ ...table, rows: totals }, 1).rows[1].total).toBe("=[0:1]+[#]");
    const file = { sheet: "KB", columns: ["Нове", "Сума"], rows: [{ name: "Новий", email: null, cells: [1, 2] }, { name: "Денис", email: null, cells: [3, 4] }], colors: {} };
    expect(carryColumns({ ...table, rows: totals }, file).rows.map(({ total }) => total)).toEqual(["=[1:0]+[2:0]", "=[1:1]+[2:1]"]);
    // У каждого свой балл: у нового студента остаётся расчёт по коэффициентам
    expect(carryColumns({ ...table, rows: [table.rows[0], { ...table.rows[1], total: "90" }] }, file).rows.map(({ total }) => total)).toEqual([undefined, "90"]);
});

it("takes the total from the new file and keeps formulas on merged columns", () => {
    const previous = { ...table, columns: ["Екз", "Бали", "Разом"], added: 0, rows: [{ ...table.rows[0], total: "=[0:0]+[2:0]" }, { ...table.rows[1], total: "50" }] };
    const file = { sheet: "KB", columns: ["Бали"], rows: [{ name: "Анна", email: "anna@example.com", cells: [1] }, { name: "Денис", email: null, cells: [2], total: 72 }], colors: {} };
    expect(carryColumns(previous, file).rows.map(({ total }) => total)).toEqual(["=[exam:0]+[total:0]", 72]);
});
