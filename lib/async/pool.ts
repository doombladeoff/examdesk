/**
 * Выполняет task для каждого элемента, но не больше `concurrency` одновременно.
 * Общий пул для серверных экшенов массовой записи в Firestore.
 */
export async function runPool<T>(
    items: readonly T[],
    concurrency: number,
    task: (item: T, index: number) => Promise<void>,
): Promise<void> {
    let cursor = 0;

    const worker = async () => {
        while (true) {
            const index = cursor++;
            if (index >= items.length) return;
            await task(items[index], index);
        }
    };

    await Promise.all(
        Array.from({ length: Math.min(concurrency, items.length) }, worker),
    );
}

/** Код ошибки Firestore для статуса строки: "unknown", если его нет. */
export function errorCode(err: unknown): string {
    return (err as { code?: string | number }).code?.toString() ?? "unknown";
}
