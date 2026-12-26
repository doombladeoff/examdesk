import { describe, expect, it } from "vitest";
import { distributeTickets, findRepeatedTicket, hasSeveralGroups } from "./distribute-tickets";

const row = (group: string, ticketNumber: number | null = null) => ({ group, ticketNumber });
const rows = (group: string, count: number) => Array.from({ length: count }, () => row(group));

function numbers(result: ReturnType<typeof distributeTickets>) {
    if (!result.ok) throw new Error("Distribution failed");
    return result.students.map(s => s.ticketNumber);
}

describe("distributeTickets", () => {
    it("never repeats a ticket inside a group", () => {
        for (let run = 0; run < 50; run++) {
            const result = distributeTickets([...rows("A", 10), ...rows("B", 7)], 10);
            const given = numbers(result);
            expect(new Set(given.slice(0, 10)).size).toBe(10);
            expect(new Set(given.slice(10)).size).toBe(7);
            expect(given.every(n => n !== null && n >= 1 && n <= 10)).toBe(true);
        }
    });

    it("treats differently typed names and missing groups as one group each", () => {
        const given = numbers(distributeTickets([row("КН-21"), row(" кн-21 "), row(""), row(" ")], 2));
        expect(given[0]).not.toBe(given[1]);
        expect(given[2]).not.toBe(given[3]);
    });

    it("keeps assigned tickets and avoids them when asked to", () => {
        const result = distributeTickets([row("A", 2), row("A"), row("A")], 3, { keep: true });
        expect(numbers(result)[0]).toBe(2);
        expect(numbers(result).slice(1).toSorted()).toEqual([1, 3]);
        expect(result).toMatchObject({ assigned: 2 });
    });

    it("replaces every ticket by default and does not change the input", () => {
        const input = [row("A", 99), row("A", 99)];
        expect(numbers(distributeTickets(input, 2)).toSorted()).toEqual([1, 2]);
        expect(input[0].ticketNumber).toBe(99);
    });

    it("names the group that has more students than tickets", () => {
        expect(distributeTickets([...rows("A", 2), ...rows("B", 4)], 3)).toEqual({ ok: false, group: "B", students: 4, tickets: 3 });
        expect(distributeTickets([row("A", 1), ...rows("A", 3)], 3, { keep: true })).toEqual({ ok: false, group: "A", students: 3, tickets: 2 });
    });

    it("never repeats a ticket in the whole list when asked to", () => {
        for (let run = 0; run < 50; run++) {
            const given = numbers(distributeTickets([...rows("A", 9), ...rows("B", 8)], 17, { together: true }));
            expect(new Set(given).size).toBe(17);
        }
        const kept = numbers(distributeTickets([row("A", 1), row("B")], 2, { keep: true, together: true }));
        expect(kept).toEqual([1, 2]);
        expect(distributeTickets([...rows("A", 2), ...rows("B", 2)], 3, { together: true })).toMatchObject({ ok: false, students: 4, tickets: 3 });
    });

    it("can give out every ticket", () => {
        const first = new Set<number | null>();
        for (let i = 0; i < 4; i++) first.add(numbers(distributeTickets([row("A")], 4, { randomInt: () => i }))[0]);
        expect(first).toEqual(new Set([1, 2, 3, 4]));
    });
});

it("finds repeated tickets only inside one group", () => {
    expect(findRepeatedTicket([row("A", 1), row("B", 1), row("A"), row("A")])).toBeNull();
    expect(findRepeatedTicket([row("A", 1), row("B", 1)], true)).toMatchObject({ ticketNumber: 1 });
    expect(findRepeatedTicket([row("A", 1), row("a", 1)])).toEqual({ group: "a", ticketNumber: 1 });
});

it("tells one group from several", () => {
    expect(hasSeveralGroups([row("A"), row(" a ")])).toBe(false);
    expect(hasSeveralGroups([row("A"), row("B")])).toBe(true);
});
