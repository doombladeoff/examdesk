import type { Firestore, Query } from "firebase-admin/firestore";
import { describe, expect, it } from "vitest";
import { BATCH_SIZE, deleteByQuery, writeInBatches } from "./batch";

function fakeDb(onDelete: (ref: number) => void = () => {}) {
    const commits: number[] = [];
    const db = {
        batch() {
            const refs: number[] = [];
            return {
                delete: (ref: number) => refs.push(ref),
                commit: async () => {
                    commits.push(refs.length);
                    refs.forEach(onDelete);
                },
            };
        },
    };
    return { db: db as unknown as Firestore, commits };
}

describe("writeInBatches", () => {
    it("splits the work and writes nothing for an empty list", async () => {
        const { db, commits } = fakeDb();
        await writeInBatches(db, Array.from({ length: BATCH_SIZE + 1 }, (_, i) => i), (batch, i) => batch.delete(i as never));
        expect(commits).toEqual([BATCH_SIZE, 1]);
        await writeInBatches(db, [], () => {});
        expect(commits).toHaveLength(2);
    });
});

describe("deleteByQuery", () => {
    it.each([0, 3, BATCH_SIZE, BATCH_SIZE * 2 + 5])("deletes all %i documents", async (total) => {
        const left = new Set(Array.from({ length: total }, (_, i) => i));
        const { db } = fakeDb(ref => left.delete(ref));
        const query = {
            limit: (n: number) => ({
                get: async () => {
                    const docs = [...left].slice(0, n).map(ref => ({ ref }));
                    return { docs, size: docs.length, empty: !docs.length };
                },
            }),
        };
        await deleteByQuery(db, query as unknown as Query);
        expect(left.size).toBe(0);
    });
});
