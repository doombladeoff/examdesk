import { expect, it } from "vitest";
import { listRunEvents } from "./run-events";

const run = {
    id: "run",
    name: "Math",
    startedAt: "2026-12-29T08:00:00.000Z",
    finishedAt: "2026-12-29T10:00:00.000Z",
    startedBy: { uid: "a", name: "", email: "a@example.com" },
    finishedBy: null,
    students: 2,
};
const student = { name: "Test One", email: "one@example.com", group: "", ticketNumber: 1, enteredAt: null, openedAt: null, devices: [] };

it("puts everything in order, from the start to the finish", () => {
    const events = listRunEvents(run, [
        { ...student, enteredAt: "2026-12-29T08:05:00.000Z", openedAt: "2026-12-29T08:05:00.000Z" },
        { ...student, name: "", email: "two@example.com", enteredAt: "2026-12-29T08:01:00.000Z" },
        student,
    ]);
    expect(events.map(({ type, name }) => [type, name])).toEqual([
        ["start", "a@example.com"],
        ["enter", "two@example.com"],
        ["enter", "Test One"],
        ["open", "Test One"],
        ["finish", null],
    ]);
});

it("shows only the finish when nothing else is known", () => {
    expect(listRunEvents({ ...run, startedAt: null }, []).map(event => event.type)).toEqual(["finish"]);
});
