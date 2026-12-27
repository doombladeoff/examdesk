import { expect, it } from "vitest";
import { readAnswersFile } from "@/utils/answers/read-answers-file";
import { areValidGroupStudents, groupToAnswers, mergeGroups, resolveGroup, splitByGroup } from "./groups";

const row = (cells: string[]) => `<tr>${cells.map(cell => `<td>${cell}</td>`).join("")}</tr>`;
/** Так Moodle выгружает участников курса. */
const moodle = (rows: string[][], head = ["Ім'я", "Прізвище", "Електронна пошта", "Групи"]) => new File([
    `<!DOCTYPE html><html><head><meta charset="UTF-8" /><title>courseid_1_participants</title><style>td { border: 1px }</style></head>
<body><table border=1><tr>${head.map(cell => `<th>${cell}</th>`).join("")}</tr>${rows.map(row).join("")}</table></body></html>`,
], "courseid_1_participants.html", { type: "text/html" });

it("reads a Moodle participants page", async () => {
    const rows = await readAnswersFile(moodle([["Єва", "Тестова", "Eva.Test@example.com", "КБ-26-1"], ["Лук&#039;ян", "Їжак", "l@example.com", "КБ-26-1"]]));
    expect(splitByGroup(rows)).toEqual([{
        name: "КБ-26-1",
        students: [{ name: "Тестова Єва", email: "eva.test@example.com" }, { name: "Їжак Лук'ян", email: "l@example.com" }],
    }]);
});

it("does not turn a group name into a date or a number", async () => {
    const rows = await readAnswersFile(moodle([["A", "B", "a@example.com", "26-1"], ["C", "D", "c@example.com", "007"]]));
    expect(rows.map(item => item.group)).toEqual(["26-1", "007"]);
});

it("understands Russian and English headers", async () => {
    for (const head of [["Имя", "Фамилия", "Адрес электронной почты", "Группы"], ["First name", "Last name", "Email address", "Groups"]]) {
        const rows = await readAnswersFile(moodle([["A", "B", "a@example.com", "G"]], head));
        expect(rows).toMatchObject([{ name: "B A", email: "a@example.com", group: "G" }]);
    }
});

it("rejects a page without a list of participants", async () => {
    await expect(readAnswersFile(new File(["<html><body>Hello</body></html>"], "page.html"))).rejects.toThrow();
});

const answer = (name: string, email: string, group: string) => ({ name, email, group, choice: "", ticketNumber: null });

it("puts a student into every group and drops repeats", () => {
    expect(splitByGroup([answer("A", "a@x.com", "G1, G2"), answer("A", "A@x.com", "G1"), answer("B", "b@x.com", "")])).toEqual([
        { name: "G1", students: [{ name: "A", email: "a@x.com" }] },
        { name: "G2", students: [{ name: "A", email: "a@x.com" }] },
        { name: "", students: [{ name: "B", email: "b@x.com" }] },
    ]);
});

it("merges groups in alphabetical order without repeats", () => {
    const [a, b, c] = ["Їжак", "Бук", "Іва"].map((name, i) => ({ name, email: `${i}@x.com` }));
    expect(mergeGroups([{ name: "G1 ", students: [a, b] }, { name: "", students: [c] }, { name: "G2", students: [b] }])).toEqual({ name: "G1, G2", students: [{ ...b, group: "G1, G2" }, c, { ...a, group: "G1" }] });
    expect(mergeGroups([{ name: "x".repeat(60), students: [a] }, { name: "y".repeat(60), students: [b] }]).name).toBe("");
});

it("turns a group into exam rows", () => {
    expect(groupToAnswers({ name: "G", students: [{ name: "A", email: "a@x.com" }] })).toEqual([answer("A", "a@x.com", "G")]);
    expect(groupToAnswers({ name: "G1, G2", students: [{ name: "A", email: "a@x.com", group: "G2" }] })).toEqual([answer("A", "a@x.com", "G2")]);
});

it("checks students", () => {
    expect(areValidGroupStudents([{ name: "A", email: "a@x.com" }])).toBe(true);
    for (const bad of [null, [], [{ name: "", email: "" }], [{ name: "A" }], [null], [{ name: "A", email: "nope" }], [{ name: "A", email: "a@x.com", group: 1 }]]) expect(areValidGroupStudents(bad)).toBe(false);
});

it("prefers the group from the profile", () => {
    const groups = [{ id: "1", version: "1.0", name: "G", students: [{ name: "A", email: "a@x.com" }] }];
    expect(resolveGroup({ group: "Own", email: "a@x.com" }, groups)).toBe("Own");
    expect(resolveGroup({ group: "", email: "A@x.com" }, groups)).toBe("G");
    expect(resolveGroup({ group: "", email: "" }, groups)).toBe("");
    expect(resolveGroup({ group: "", email: "a@x.com" }, [{ ...groups[0], students: [{ name: "A", email: "a@x.com", group: "G2" }] }])).toBe("G2");
});
