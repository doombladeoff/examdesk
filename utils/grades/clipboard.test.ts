import { expect, it } from "vitest";
import type { ColumnPlace } from "@/types/grade-table";
import { pasteCells, toClipboard } from "./clipboard";

const order: ColumnPlace[] = [1, 0, "exam", "total"];

it("copies cells the way Excel does", () => {
    const cells = [{ row: 2, place: 0 }, { row: 0, place: 1 }, { row: 0, place: 0 }] as const;
    expect(toClipboard(cells, order, ({ row, place }) => `${row}\t${place}`)).toBe("0 1\t0 0\n\t2 0");
});

it("pastes one value everywhere and a table from its corner", () => {
    expect(pasteCells(" 5 \n", [{ row: 0, place: 0 }, { row: 1, place: "exam" }, { row: 2, place: "total" }], order, 3)).toEqual({ "0:0": "5", "2:total": "5" });
    // Оценка за экзамен и всё, что не помещается, пропускаются
    expect(pasteCells("1\t\t3\t4\t5\r\n6\t7\t8\t9\r\n10\r\n", [{ row: 1, place: 1 }], order, 3)).toEqual({ "1:1": "1", "1:0": null, "1:total": "4", "2:1": "6", "2:0": "7", "2:total": "9" });
    expect(pasteCells("", [{ row: 0, place: "name" }, { row: 0, place: 0 }], order, 3)).toEqual({ "0:0": null });
});
