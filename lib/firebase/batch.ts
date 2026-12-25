import type { Firestore, Query, WriteBatch } from "firebase-admin/firestore";

/** Запас до лимита Firestore: 500 операций в одном пакете. */
export const BATCH_SIZE = 400;

/** Записывает элементы пакетами по очереди. */
export async function writeInBatches<T>(
    db: Pick<Firestore, "batch">,
    items: readonly T[],
    write: (batch: WriteBatch, item: T) => void,
) {
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
        const batch = db.batch();
        for (const item of items.slice(i, i + BATCH_SIZE)) write(batch, item);
        await batch.commit();
    }
}

/** Удаляет всё, что находит запрос, не загружая всю коллекцию в память. */
export async function deleteByQuery(db: Pick<Firestore, "batch">, query: Query) {
    while (true) {
        const page = await query.limit(BATCH_SIZE).get();
        if (page.empty) return;
        await writeInBatches(db, page.docs, (batch, doc) => batch.delete(doc.ref));
        if (page.size < BATCH_SIZE) return;
    }
}
