import { describe, expect, it } from "vitest";
import { utils, write } from "xlsx";
import { readAnswersFile } from "./read-answers-file";

function excel(rows: Record<string, unknown>[], name = "answers.xlsx") {
    const book = utils.book_new();
    utils.book_append_sheet(book, utils.json_to_sheet(rows), "Sheet1");
    return new File([write(book, { type: "array", bookType: "xlsx" })], name);
}

const row = { "Прізвище": "Шевченко", "Ім'я": "Олена", "Електронна пошта": "olena@example.com", "Група": "КН-21", "Вибір": "7" };

describe("readAnswersFile", () => {
    it("reads students from a real workbook", async () => {
        expect(await readAnswersFile(excel([row]))).toEqual([
            { name: "Шевченко Олена", email: "olena@example.com", group: "КН-21", choice: "7", ticketNumber: 7 },
        ]);
    });

    it("rejects other file types and sheets without students", async () => {
        await expect(readAnswersFile(new File(["a,b"], "answers.csv"))).rejects.toThrow();
        await expect(readAnswersFile(excel([{ Foo: "bar" }]))).rejects.toThrow();
    });
});
