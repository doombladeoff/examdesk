import { describe, expect, it, vi } from "vitest";
import { createTtlCache } from "./ttl-cache";

function setup(maxEntries?: number) {
    let time = 0;
    const cache = createTtlCache<string>({ ttlMs: 100, maxEntries, now: () => time });
    return { cache, advance: (ms: number) => (time += ms) };
}

describe("createTtlCache", () => {
    it("shares one load between parallel readers and reloads after the ttl", async () => {
        const { cache, advance } = setup();
        const load = vi.fn(async () => "a");
        expect(await Promise.all([cache.get("k", load), cache.get("k", load)])).toEqual(["a", "a"]);
        expect(load).toHaveBeenCalledTimes(1);
        advance(100);
        await cache.get("k", load);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it("does not remember missing values or failures", async () => {
        const { cache } = setup();
        expect(await cache.get("k", async () => null)).toBeNull();
        await expect(cache.get("k", () => Promise.reject(new Error("down")))).rejects.toThrow("down");
        expect(await cache.get("k", async () => "b")).toBe("b");
    });

    it("reads fresh data after a delete, even if an old load is still running", async () => {
        const { cache } = setup();
        const { promise, resolve } = Promise.withResolvers<string>();
        const old = cache.get("k", () => promise);
        cache.delete("k");
        expect(await cache.get("k", async () => "new")).toBe("new");
        resolve("old");
        await old;
        expect(await cache.get("k", async () => "unused")).toBe("new");
    });

    it("drops the oldest entry when full", async () => {
        const { cache } = setup(2);
        for (const key of ["a", "b", "c"]) await cache.get(key, async () => key);
        expect(await cache.get("c", async () => "reloaded")).toBe("c");
        expect(await cache.get("a", async () => "reloaded")).toBe("reloaded");
    });
});
