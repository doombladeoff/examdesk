import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSaveQueue, type SaveState } from "./save-queue";

type Change = Record<string, number>;

function setup(save: (value: Change) => Promise<void>) {
    const states: SaveState[] = [];
    let unsaved = false;
    const queue = createSaveQueue<Change>({
        save,
        merge: (older, newer) => ({ ...older, ...newer }),
        onState: state => states.push(state),
        onUnsaved: (value) => {
            unsaved = value;
        },
    });
    return { queue, states, isUnsaved: () => unsaved };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("joins changes made before the pause", async () => {
    const save = vi.fn(async () => {});
    const { queue, isUnsaved } = setup(save);
    queue.add({ a: 1 });
    queue.add({ a: 2, b: 1 });
    expect(isUnsaved()).toBe(true);
    await vi.advanceTimersByTimeAsync(600);
    expect(save.mock.calls).toEqual([[{ a: 2, b: 1 }]]);
    expect(isUnsaved()).toBe(false);
});

it("keeps a failed change and sends it with the next one", async () => {
    const save = vi.fn<(value: Change) => Promise<void>>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue();
    const { queue, states, isUnsaved } = setup(save);
    queue.add({ a: 1, b: 1 });
    await vi.advanceTimersByTimeAsync(600);
    expect(states.at(-1)).toBe("failed");
    expect(isUnsaved()).toBe(true);
    queue.add({ b: 2 });
    await vi.advanceTimersByTimeAsync(600);
    expect(save).toHaveBeenLastCalledWith({ a: 1, b: 2 });
    expect(states.at(-1)).toBe("saved");
    expect(isUnsaved()).toBe(false);
});

it("tries again by itself while the page is open", async () => {
    const save = vi.fn<(value: Change) => Promise<void>>().mockRejectedValue(new Error("offline"));
    const { queue, isUnsaved } = setup(save);
    queue.add({ a: 1 });
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(save.mock.calls.length).toBeGreaterThan(10);
    save.mockResolvedValue();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(isUnsaved()).toBe(false);
});

it("sends a change made during saving after it, never at the same time", async () => {
    let finish = () => {};
    const save = vi.fn((value: Change) => value.a === 1 ? new Promise<void>(resolve => finish = resolve) : Promise.resolve());
    const { queue } = setup(save);
    queue.add({ a: 1 });
    const first = queue.flush();
    queue.add({ a: 2 });
    const second = queue.flush();
    expect(save).toHaveBeenCalledTimes(1);
    finish();
    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(save.mock.calls).toEqual([[{ a: 1 }], [{ a: 2 }]]);
});

it("reports an unsaved change to the one who waits and gives up after leaving", async () => {
    const save = vi.fn<(value: Change) => Promise<void>>().mockRejectedValue(new Error("replaced"));
    const { queue, isUnsaved } = setup(save);
    queue.add({ a: 1 });
    expect(await queue.flush()).toBe(false);
    queue.setOpen(false);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(save.mock.calls.length).toBeLessThan(6);
    expect(isUnsaved()).toBe(false);
});
