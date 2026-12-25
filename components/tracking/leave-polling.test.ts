import { afterEach, beforeEach, expect, it, vi } from "vitest";

let active = false;
let urls: string[] = [];
let stop = () => {};
let store: typeof import("./leave-store");

beforeEach(async () => {
    vi.useFakeTimers();
    vi.resetModules();
    active = false;
    urls = [];
    vi.stubGlobal("document", { visibilityState: "visible", addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
        urls.push(url);
        return Response.json({ active, events: [] });
    }));
    store = await import("./leave-store");
});

afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

const start = async () => {
    stop = store.startLeavePolling();
    await vi.advanceTimersByTimeAsync(0);
};

it("only checks once a minute while no exam is running", async () => {
    await start();
    expect(urls).toEqual(["/api/exam/leave-events"]);
    await vi.advanceTimersByTimeAsync(59_000);
    expect(urls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(urls).toHaveLength(2);
    expect(urls[1]).toContain("since=1970-01-01");
    expect(urls[1]).toContain("idle=1");
});

it("polls every ten seconds during an exam and reads the log once more after it", async () => {
    active = true;
    await start();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(urls).toHaveLength(3);

    active = false;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(urls).toHaveLength(4);
    expect(urls.some(url => url.includes("idle"))).toBe(false);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(urls).toHaveLength(5);
    expect(urls[4]).toContain("idle=1");
});

it("switches to fast polling at once when an exam is started here", async () => {
    await start();
    active = true;
    store.pollLeavesNow();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(urls).toHaveLength(3);
});

it("repeats a request that was already running and keeps a single timer", async () => {
    stop = store.startLeavePolling();
    store.pollLeavesNow();
    active = true;
    await vi.advanceTimersByTimeAsync(0);
    expect(urls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(urls).toHaveLength(3);
});
