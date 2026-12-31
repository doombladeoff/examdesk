import { expect, it } from "vitest";
import { initialWeights, matchStudents, readTableSheet, totalCell } from "./grade-table";

const summary = readTableSheet("KB-4", [
    ["№", "Студент", "ІДЗ1", "Тест 1", "Сума", "Сума × 0,6", "Примітка", null, "ЕКЗ", null],
    [null, "Максимум", 20, 10, 100, 60],
    [null, "Мінімум", 12, 6, 60, 36],
    [1, "Коваль Анна", 20, "9,5", 74, 44.4, "Перескладання.", null, 28, 72],
    [2, "Бойко Денис", null, null, null, null, null, null, "-"],
    [null, "Сума × 0,6 - внесок семестру."],
])!;

it("finds students and skips limits, footnotes and empty columns", () => {
    expect(summary.columns).toEqual(["ІДЗ1", "Тест 1", "Сума", "Сума × 0,6", "Примітка", "J"]);
    expect(summary.rows.map(row => row.name)).toEqual(["Коваль Анна", "Бойко Денис"]);
    expect(summary.rows[1].cells).toEqual([null, null, null, null, null, null]);
    expect(summary.rows.map(row => row.exam)).toEqual([28, "-"]);
});

it("reads a journal with a note above the header and a name in two columns", () => {
    const journal = readTableSheet("Журнал", [
        [null, null, "МІН 36"],
        ["Прізвище", "Ім'я", "ІДЗ 1", "РАЗОМ", "*0,6"],
        ["Дерев'янко", "Марія-Анна", 18, 79.5, 47.699999999999996],
        [null, null, null],
    ])!;
    const filled = readTableSheet("Журнал", [["Прізвище", "Ім'я", "№", "Тест"], [null], ["Коваль", "Анна", 1, 5]], (row, column) => row === 2 && column !== 1 ? "#ff0000" : null)!;
    expect(filled.colors).toEqual({ "0:name": "#ff0000", "0:0": "#ff0000" });
    expect(journal.rows).toEqual([{ name: "Дерев'янко Марія-Анна", email: null, cells: [18, 79.5, 47.7] }]);
    expect(initialWeights(journal)).toEqual({ columns: [null, null, 1], exam: 1 });
    expect(readTableSheet("Порожній", [["a", "b"], [1, 2]])).toBeNull();
});

it("moves the exam and the total of the file to the columns of the site", () => {
    const file = readTableSheet("Журнал", [
        ["Студент", "ІДЗ1", "РАЗОМ", "РАЗОМ*0,6", "Екз", "Разом"],
        ["Коваль Анна", 5, 80, 48, 24, 72],
        ["Бойко Денис", 6, 70, 42, null, null],
    ], (row, column) => row === 1 && column > 3 ? "#ff0000" : null)!;
    expect(file.columns).toEqual(["ІДЗ1", "РАЗОМ", "РАЗОМ*0,6"]);
    expect(file.rows).toEqual([{ name: "Коваль Анна", email: null, cells: [5, 80, 48], exam: 24, total: 72 }, { name: "Бойко Денис", email: null, cells: [6, 70, 42] }]);
    expect(file.colors).toEqual({ "0:exam": "#ff0000", "0:total": "#ff0000" });
    // Общего балла после экзамена нет: «Разом» это сумма за семестр
    expect(readTableSheet("Журнал", [["Студент", "Разом", "Іспит"], ["Коваль Анна", 80, 90]])).toMatchObject({ columns: ["Разом"], rows: [{ cells: [80], exam: 90 }] });
    expect(readTableSheet("Журнал", [["Студент", "Разом"], ["Коваль Анна", 80]])).toMatchObject({ columns: [], rows: [{ cells: [], total: 80 }] });
});

it("takes the formula of the total from the file when it gives the same number", () => {
    // Лист начинается со второй строки: студенты в строках 3-7. Кавычки, другой результат и чужая ячейка: остаётся значение
    const formulas: Record<number, string> = { 1: "C3+D3", 2: "ROUND(SUM(B4:D4),1)", 3: "IF(D5=\"\",C5,C5+D5)", 4: "C6+D6+1", 5: "C7+Z1" };
    const file = readTableSheet("Журнал", [
        ["Студент", "ІДЗ1", "*0,6", "Екз", "Разом"],
        ["Коваль Анна", 5, 48, 24, 72],
        ["Бойко Денис", 6, 42, null, 48],
        ["Мороз Іван", 7, 40, null, 40],
        ["Кравець Ольга", 8, 30, null, 30],
        ["Лис Петро", 9, 20, null, 20],
    ], undefined, { start: { r: 1, c: 0 }, at: (row, column) => column === 4 ? formulas[row] : undefined })!;
    expect(file.rows.map(({ total }) => total)).toEqual(["=[1:0]+[exam:0]", "=ROUND(SUM([0:1];[1:1];[exam:1]);1)", 40, 30, 20]);
});

it("builds the total from the weights until it is edited", () => {
    const rows = [{ name: "Анна", email: null, cells: [1, 2] }, { name: "Денис", email: null, cells: [1, 2], total: null }];
    expect(totalCell({ rows, weights: { columns: [null, 0.6], exam: 1 } }, 0)).toBe("=[1:0]*0,6+[exam:0]");
    expect(totalCell({ rows, weights: { columns: [null, null], exam: null } }, 0)).toBe("=0");
    expect(totalCell({ rows, weights: { columns: [1, 1], exam: 1 } }, 1)).toBeNull();
});

it("keeps the weights of columns that are still in the new file", () => {
    const previous = { columns: ["Сума", "Старий"], weights: { columns: [0.5, 1], exam: 0.3 } };
    expect(initialWeights(summary, previous)).toEqual({ columns: [null, null, 0.5, null, null, null], exam: 0.3 });
});

it("matches students by name and leaves doubtful ones to the teacher", () => {
    const row = (name: string) => ({ name, email: null, cells: [] });
    const students = [
        { name: "Анна Сергіївна Коваль", email: "anna@example.com" },
        { name: "Деревʼянко Руслан", email: "ruslan@example.com" },
        { name: "Бойко Денис Іванович", email: "d1@example.com" },
        { name: "Бойко Денис Петрович", email: "d2@example.com" },
        { name: "Без Пошти", email: "" },
    ];
    const match = (...names: string[]) => matchStudents(names.map(row), students).map(item => item.email);
    expect(match("Коваль Анна", "Дерев'янко Руслан", "Бойко Денис", "Без Пошти", "Коваль", "Інший Студент"))
        .toEqual(["anna@example.com", "ruslan@example.com", null, null, null, null]);
    // Две строки на одного студента: какая его, решает преподаватель
    expect(match("Коваль Анна", "Анна Коваль")).toEqual([null, null]);
});

it("keeps the formulas of every cell when they give the same number", () => {
    const formulas: Record<string, string> = { C2: "A2+B2", D2: "C2*0.6", C3: "A3+B3", D3: "VLOOKUP(A3,Z1:Z9,1)", C4: "A4+B4+Z99", D4: "C4*0.6", E2: "D2+1" };
    const file = readTableSheet("Журнал", [
        ["Бал", "Тест", "Сума", "Сума × 0,6", "Усно", "Студент"],
        [10, 20, 30, 18, 19, "Коваль Анна"],
        [1, 2, 3, 1.8, null, "Бойко Денис"],
        [1, 2, 5, 3, null, "Мороз Іван"],
    ], undefined, { start: { r: 0, c: 0 }, at: (row, column) => formulas["ABCDEF"[column] + (row + 1)] })!;
    expect(file.rows.map(row => row.cells)).toEqual([
        [10, 20, "=[0:0]+[1:0]", "=[2:0]*0.6", "=[3:0]+1"],
        [1, 2, "=[0:1]+[1:1]", 1.8, null],
        [1, 2, 5, "=[2:2]*0.6", null],
    ]);
    // Столбец с формулами остаётся числовым
    expect(initialWeights(file)).toEqual({ columns: [null, null, null, 1, null], exam: 1 });
});

it("adds the exam to a sum that the file has already multiplied", () => {
    const rows = [{ name: "a", email: null, cells: [65, 39, null] }];
    for (const name of ["*0,6", "Сума × 0,6"]) {
        const weights = initialWeights({ columns: ["РАЗОМ", name, "E"], rows });
        expect(weights).toEqual({ columns: [null, 1, null], exam: 1 });
        expect(totalCell({ rows, weights }, 0)).toBe("=[1:0]+[exam:0]");
    }
    expect(initialWeights({ columns: ["РАЗОМ", "E"], rows })).toEqual({ columns: [0.6, null], exam: 0.4 });
});
