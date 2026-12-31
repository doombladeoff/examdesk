import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({ store: new Map<string, Record<string, unknown>>(), state: { admin: true, students: [] as { name: string; email: string }[] } }));

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
        return { uid: "olena" };
    },
}));
vi.mock("@/lib/exams/exam-runs", () => ({ findExamRun: async (id: string) => id === "run1" ? { run: {}, examId: "math" } : null }));
vi.mock("@/lib/exams/run-report", () => ({ getRunReport: async () => ({ students: state.students }) }));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => ({
        collection: () => ({ doc: (id: string) => ({ id, get: async () => ({ data: () => store.get(id) }) }) }),
        runTransaction: (run: (tx: unknown) => Promise<unknown>) => run({
            get: async (ref: { id: string }) => ({ data: () => store.get(ref.id) }),
            set: (ref: { id: string }, data: Data) => void store.set(ref.id, data),
            delete: (ref: { id: string }) => void store.delete(ref.id),
            update: (ref: { id: string }, patch: Data) => void store.set(ref.id, { ...store.get(ref.id), ...patch }),
        }),
    }),
}));

import { getRosterTable } from "@/lib/grades/grade-tables";
import { addTableColumn, deleteGradeTable, deleteTableColumn, linkTableStudent, renameTableColumn, saveGradeTable, setCellColors, setColumnWidths, setTableCells } from "./grade-tables";

const sheet = {
    sheet: "KB",
    columns: ["ІДЗ1", "Сума"],
    rows: [{ name: "Коваль Анна", email: "anna@example.com", cells: [20, 80] }, { name: "Бойко Денис", email: null, cells: [null, "-"] }],
    colors: {},
};

beforeEach(() => {
    store.clear();
    state.students = [{ name: "Коваль Анна", email: "anna@example.com" }, { name: "", email: "x@example.com" }, { name: "Бойко Денис", email: "" }];
    state.admin = true;
});

/** Коэффициенты, выбранные раньше, когда их ещё задавали на странице. */
const keepWeights = (columns: (number | null)[], exam: number | null) => store.set("run1", { ...store.get("run1"), weights: { columns, exam } });

it("keeps the chosen weights when the same table is loaded again", async () => {
    const first = await saveGradeTable("run1", sheet);
    expect(first.weights).toEqual({ columns: [null, 0.6], exam: 0.4 });
    keepWeights([1, 0.5], null);
    const second = await saveGradeTable("run1", { ...sheet, columns: ["Сума", "Новий"] });
    expect(second.weights).toEqual({ columns: [0.5, null], exam: null });
    // Окно со старым файлом не меняет новый
    await expect(setTableCells("run1", first.version, { "0:total": "1" })).rejects.toThrow("replaced");
});

it("links a row to a student only once", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    await expect(linkTableStudent("run1", version, 1, "Anna@example.com")).rejects.toThrow("repeated");
    await linkTableStudent("run1", version, 1, "Denys@Example.com");
    expect((store.get("run1")!.rows as { email: string }[])[1].email).toBe("denys@example.com");
    await expect(linkTableStudent("run1", version, 5, "x@example.com")).rejects.toThrow("Invalid row");
});

it("colors cells and keeps the colors when the file is loaded again", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    // Таблицы, сохранённые раньше цветов, их не содержат
    delete store.get("run1")!.colors;
    await setCellColors("run1", version, { "0:1": "red", "1:exam": "green" });
    await setCellColors("run1", version, { "1:exam": null, "0:name": "blue" });
    expect(store.get("run1")!.colors).toEqual({ "0:1": "red", "0:name": "blue" });
    expect((await saveGradeTable("run1", sheet)).colors).toEqual({ "0:1": "red", "0:name": "blue" });
    // Цвет из нового файла виден, но выбранный на сайте важнее
    expect((await saveGradeTable("run1", { ...sheet, colors: { "0:1": "#f8cbad", "1:0": "#ffff00" } })).colors).toEqual({ "0:1": "red", "1:0": "#ffff00", "0:name": "blue" });
    // Прежние цвета файла уходят вместе с ним
    expect((await saveGradeTable("run1", sheet)).colors).toEqual({ "0:1": "red", "0:name": "blue" });
    await expect(saveGradeTable("run1", { ...sheet, colors: { "0:1": "#fff;x" } })).rejects.toThrow("Invalid colors");
    await expect(setCellColors("run1", version, { "0:1": "red" })).rejects.toThrow("replaced");
    const next = store.get("run1")!.version as string;
    for (const changes of [{}, { "9:0": "red" }, { "0:0": "url(x)" }]) await expect(setCellColors("run1", next, changes as never)).rejects.toThrow("Invalid colors");
});

it("fills an own column and keeps it when the file is loaded again", async () => {
    const { version: first } = await saveGradeTable("run1", sheet);
    const { version, columns, added } = await addTableColumn("run1", first, " Додаткові  бали ");
    expect([columns, added]).toEqual([["ІДЗ1", "Сума", "Додаткові бали"], 1]);
    // Окно с прежними столбцами уже не пишет
    await expect(setTableCells("run1", first, { "0:2": "5" })).rejects.toThrow("replaced");
    await setTableCells("run1", version, { "0:2": " 5 ", "1:2": "1" });
    await setTableCells("run1", version, { "1:2": null });
    for (const changes of [{}, { "9:total": "5" }, { "0:name": " " }, { "0:name": null }, { "0:exam": "5" }, { "9:2": "5" }, { "0:2": 5 }]) {
        await expect(setTableCells("run1", version, changes as never)).rejects.toThrow("Invalid cells");
    }
    keepWeights([null, 0.6, 1], 0.4);
    const again = await saveGradeTable("run1", { ...sheet, columns: ["Сума", "ІДЗ1"] });
    expect(again).toMatchObject({ columns: ["Сума", "ІДЗ1", "Додаткові бали"], rows: [{ cells: [20, 80, "5"] }, { cells: [null, "-", null] }], weights: { columns: [0.6, null, 1] }, added: 1 });

    await expect(addTableColumn("run1", again.version, "сума")).rejects.toThrow("Invalid column name");
    for (const column of [-1, 3, 0.5, "exam"]) await expect(deleteTableColumn("run1", again.version, column as never)).rejects.toThrow("Invalid column");
    const renamed = await renameTableColumn("run1", again.version, 2, "Бали");
    const left = await deleteTableColumn("run1", renamed.version, 2);
    expect([renamed.columns[2], left.columns, left.added]).toEqual(["Бали", ["Сума", "ІДЗ1"], 0]);
    state.admin = false;
    await expect(addTableColumn("run1", left.version, "X")).rejects.toThrow("Unauthorized");
    await expect(setTableCells("run1", left.version, { "0:0": "1" })).rejects.toThrow("Unauthorized");
});

it("renames a column from the file and keeps the name after a new import", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    const renamed = await renameTableColumn("run1", version, 1, "Семестр");
    expect([renamed.columns, renamed.version]).toEqual([["ІДЗ1", "Семестр"], version]);
    await renameTableColumn("run1", version, "total", "Підсумок");
    await expect(renameTableColumn("run1", version, 0, "семестр")).rejects.toThrow("Invalid column name");
    await expect(renameTableColumn("run1", version, 7, "X")).rejects.toThrow("Invalid column");
    // Коэффициент 0,6 тоже остаётся у «Сума», хотя теперь она называется иначе
    expect(await saveGradeTable("run1", { ...sheet, columns: ["Сума", "ІДЗ1"] })).toMatchObject({
        columns: ["Семестр", "ІДЗ1"],
        source: ["Сума", "ІДЗ1"],
        labels: { total: "Підсумок" },
        weights: { columns: [0.6, null] },
    });
});

it("edits values and names that came from the file", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    await setTableCells("run1", version, { "0:1": "75,5", "1:name": " Бойко Д. " });
    expect(store.get("run1")!.rows).toEqual([{ name: "Коваль Анна", email: "anna@example.com", cells: [20, "75,5"] }, { name: "Бойко Д.", email: null, cells: [null, "-"] }]);
});

it("edits the total like any other cell", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    await setTableCells("run1", version, { "0:total": " =[1:0]+5 ", "1:total": "90" });
    await setTableCells("run1", version, { "1:total": null, "0:0": "1" });
    const totals = (table: unknown) => (table as { rows: { total?: unknown }[] }).rows.map(({ total }) => total);
    expect(totals(store.get("run1"))).toEqual(["=[1:0]+5", null]);
    expect(totals(await saveGradeTable("run1", { ...sheet, columns: ["Сума", "ІДЗ1"] }))).toEqual(["=[0:0]+5", null]);
});

it("stores formulas", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    const long = `=${"[exam:0]+".repeat(100)}1`;
    await setTableCells("run1", version, { "0:0": long, "1:0": "=[1:0]*2" });
    expect((store.get("run1")!.rows as { cells: unknown[] }[]).map(({ cells }) => cells[0])).toEqual([long, "=[1:0]*2"]);
    for (const text of [`=${"1".repeat(1500)}`, "1".repeat(301)]) await expect(setTableCells("run1", version, { "0:0": text })).rejects.toThrow("Invalid cells");
});

it("starts from the students of the exam when there is no file", async () => {
    const roster = (await getRosterTable("run1"))!;
    expect(roster).toMatchObject({ sheet: "", columns: [], rows: [{ name: "Коваль Анна" }, { name: "x@example.com" }, { name: "Бойко Денис", email: null }], weights: { columns: [], exam: 1 } });
    // Без правок в базе ничего нет, а по другому списку правка не пишется
    expect(store.size).toBe(0);
    await expect(setCellColors("run1", "roster-old", { "0:name": "red" })).rejects.toThrow("replaced");
    await setCellColors("run1", roster.version, { "0:name": "red" });
    expect(store.get("run1")).toMatchObject({ runId: "run1", version: roster.version, colors: { "0:name": "red" } });
    const { version } = await addTableColumn("run1", roster.version, "Бали");
    await setTableCells("run1", version, { "0:0": "5" });
    keepWeights([2], 1);
    // Первый файл поверх списка: свой столбец остаётся, расчёт начинается как обычно
    expect(await saveGradeTable("run1", sheet)).toMatchObject({ columns: ["ІДЗ1", "Сума", "Бали"], rows: [{ cells: [20, 80, "5"] }, {}], weights: { columns: [null, 0.6, 2], exam: 0.4 }, colors: { "0:name": "red" } });
});

it("keeps the chosen order of columns", async () => {
    const { version, order } = await saveGradeTable("run1", sheet);
    expect(order).toEqual([0, 1, "exam", "total"]);
    await expect(setTableCells("run1", version, {}, [0, "exam", "total"])).rejects.toThrow("Invalid order");
    await setTableCells("run1", version, {}, ["total", 1, 0, "exam"]);
    expect((await saveGradeTable("run1", { ...sheet, columns: ["Сума", "ІДЗ1"] })).order).toEqual(["total", 0, 1, "exam"]);
    state.admin = false;
    await expect(setTableCells("run1", version, {}, [0, 1, "exam", "total"])).rejects.toThrow("Unauthorized");
});

it("deletes the table but not a newer one", async () => {
    const old = await saveGradeTable("run1", sheet);
    const { version } = await saveGradeTable("run1", sheet);
    await expect(deleteGradeTable("run1", old.version)).rejects.toThrow("replaced");
    state.admin = false;
    await expect(deleteGradeTable("run1", version)).rejects.toThrow("Unauthorized");
    expect(store.size).toBe(1);
    state.admin = true;
    await deleteGradeTable("run1", version);
    expect(store.size).toBe(0);
});

it("rejects broken data, unknown runs and people without rights", async () => {
    await expect(saveGradeTable("other", sheet)).rejects.toThrow("Run not found");
    await expect(saveGradeTable("run1", { ...sheet, columns: ["ІДЗ1"] })).rejects.toThrow("Invalid table");
    await expect(saveGradeTable("run1", { ...sheet, rows: [sheet.rows[0], sheet.rows[0]] })).rejects.toThrow("repeated");
    const { version } = await saveGradeTable("run1", sheet);
    state.admin = false;
    await expect(saveGradeTable("run1", sheet)).rejects.toThrow("Unauthorized");
    await expect(linkTableStudent("run1", version, 1, "x@example.com")).rejects.toThrow("Unauthorized");
});

it("saves column widths and carries them to the next file", async () => {
    const { version } = await saveGradeTable("run1", sheet);
    // Таблицы, сохранённые раньше, ширины не содержат
    delete store.get("run1")!.widths;
    await setColumnWidths("run1", version, { 1: 150, 0: 90, name: 240 });
    await setColumnWidths("run1", version, { 0: null });
    expect(store.get("run1")!.widths).toEqual({ 1: 150, name: 240 });
    await expect(setColumnWidths("run1", version, { 7: 150 })).rejects.toThrow("Invalid widths");
    await expect(setColumnWidths("run1", version, { 0: 5 })).rejects.toThrow("Invalid widths");
    expect((await saveGradeTable("run1", { ...sheet, columns: ["Сума", "Новий"] })).widths).toEqual({ 0: 150, name: 240 });
    state.admin = false;
    await expect(setColumnWidths("run1", version, { 0: 100 })).rejects.toThrow("Unauthorized");
});
