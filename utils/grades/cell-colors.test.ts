import { expect, it } from "vitest";
import { applyColors, carryColors, cellKey, isCellKey } from "./cell-colors";

const row = (name: string, email: string | null = null) => ({ name, email, cells: [1, 2] });
const table = { sheet: "KB", columns: ["ІДЗ1", "Сума"], rows: [row("Анна", "anna@example.com"), row("Денис")], colors: {} };

it("accepts only cells of the table", () => {
    expect([cellKey(0, 1), cellKey(1, "name"), "0:exam", "1:total"].every(key => isCellKey(key, table))).toBe(true);
    expect(["2:0", "0:2", "0:other", "01:0", "0:01", "-1:0", "0", "a.b", "0:__pro"].some(key => isCellKey(key, table))).toBe(false);
});

it("adds, changes and removes colors", () => {
    expect(applyColors({ "0:0": "red", "0:1": "blue" }, { "0:0": null, "0:1": "green", "1:exam": "red" })).toEqual({ "0:1": "green", "1:exam": "red" });
});

it("keeps colors of the same student and column in a new file", () => {
    const next = { sheet: "KB", columns: ["Сума", "Новий"], rows: [row("Денис"), row("Анна К.", "anna@example.com")], colors: { "0:1": "#f8cbad", "1:0": "#ff0000" } as const };
    expect(carryColors({ ...table, colors: { "0:0": "red", "0:1": "blue", "1:name": "green", "1:1": "#ffff00" } }, next)).toEqual({ "0:1": "#f8cbad", "1:0": "blue", "0:name": "green" });
});
