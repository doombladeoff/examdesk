import { describe, expect, it } from "vitest";
import { parseAnswerRows } from "./answers";

describe("parseAnswerRows", () => {
    it("reads the expected columns and takes the ticket number from the choice", () => {
        expect(parseAnswerRows([{
            "Прізвище": "Шевченко",
            "Ім'я": "Олена",
            "Електронна пошта": "olena@example.com",
            "Група": "КН-21",
            "Вибір": "Квиток 7",
        }])).toEqual([{
            name: "Шевченко Олена",
            email: "olena@example.com",
            group: "КН-21",
            choice: "Квиток 7",
            ticketNumber: 7,
        }]);
    });

    it("ignores case, repeated spaces and the apostrophe variant in headers", () => {
        const [row] = parseAnswerRows([{ " прізвище ": "Коваль", "Ім’я": " Іван ", "електронна  пошта": "i@example.com" }]);
        expect(row).toMatchObject({ name: "Коваль Іван", email: "i@example.com", ticketNumber: null });
    });

    it("drops rows with neither a name nor an email", () => {
        expect(parseAnswerRows([{ "Вибір": "3" }, {}])).toEqual([]);
    });
});
